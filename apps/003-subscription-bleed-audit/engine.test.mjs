import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBSCRIPTION_CATALOG,
  PERSONA_PRESETS,
  CATEGORY_META,
  CHANNEL_CANCEL_HINTS,
  LEDGER_SCHEMA_VERSION,
  isLeapYear,
  daysInMonth,
  clampBillingDay,
  annualizeCost,
  createSubscriptionItem,
  buildPresetLedger,
  auditSubscription,
  build12MonthCalendar,
  computeOpportunityCost,
  evaluateLedger,
  markZombiesCut,
  serializeLedger,
  parseLedger,
} from './engine.mjs';

test('catalog contains 30+ unique realistic domestic subscriptions with valid metadata', () => {
  assert.ok(SUBSCRIPTION_CATALOG.length >= 30, `expected >= 30 presets, got ${SUBSCRIPTION_CATALOG.length}`);
  const seen = new Set();
  for (const item of SUBSCRIPTION_CATALOG) {
    assert.ok(!seen.has(item.id), `duplicate catalog id: ${item.id}`);
    seen.add(item.id);
    assert.ok(CATEGORY_META[item.category], `invalid category: ${item.category}`);
    assert.ok(CHANNEL_CANCEL_HINTS[item.channel], `invalid channel: ${item.channel}`);
    assert.ok(item.price > 0, `price must be > 0 for ${item.id}`);
  }
});

test('billing day clamping handles non-leap Feb 28, leap Feb 29, and 30-day months without skipping or double-billing', () => {
  assert.equal(isLeapYear(2027), false);
  assert.equal(isLeapYear(2028), true);
  assert.equal(daysInMonth(2027, 2), 28);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(clampBillingDay(2027, 2, 31), 28);
  assert.equal(clampBillingDay(2028, 2, 31), 29);
  assert.equal(clampBillingDay(2027, 4, 31), 30);

  const sub31 = auditSubscription(createSubscriptionItem({ id: 'baidu_svip', billingDay: 31, price: 30, cycle: 'monthly' }));
  const cal2027 = build12MonthCalendar([sub31], 2027, 1, false);
  assert.equal(cal2027.events.length, 12);
  assert.equal(cal2027.totalScheduled12m, 360);
  // Every single month has exactly 1 charge (no Feb skip, no Mar double-charge)
  for (const m of cal2027.months) {
    assert.equal(m.count, 1, `month ${m.month} should have 1 event`);
  }
  assert.equal(cal2027.months[1].events[0].day, 28);
  assert.equal(cal2027.months[1].events[0].clamped, true);

  const cal2028 = build12MonthCalendar([sub31], 2028, 1, false);
  assert.equal(cal2028.months[1].events[0].day, 29);
});

test('weekly subscription uses exact 365/7 annualization and schedules 52-53 natural-day occurrences', () => {
  const weeklyAnnual = annualizeCost(18, 'weekly');
  const naive48 = 18 * 48;
  assert.equal(weeklyAnnual, 938.57);
  assert.ok(weeklyAnnual - naive48 > 74, 'exact weekly annualization must exceed naive 48-week estimate by > 74 RMB');

  const subW = auditSubscription(createSubscriptionItem({ id: 'pdf_tool_week', price: 18, cycle: 'weekly', billingDay: 1 }));
  const cal = build12MonthCalendar([subW], 2027, 1, false);
  assert.ok(cal.events.length === 52 || cal.events.length === 53, `expected 52 or 53 weekly charges, got ${cal.events.length}`);
  assert.equal(cal.totalScheduled12m, cal.events.length * 18);
});

test('5-year opportunity cost obeys compounding invariants and before/after additive conservation', () => {
  const flat100 = new Array(12).fill(100);
  const zeroRate = computeOpportunityCost(flat100, 5, 0);
  assert.equal(zeroRate.principal, 6000);
  assert.equal(zeroRate.futureValue, 6000);
  assert.equal(zeroRate.interest, 0);

  const rate3 = computeOpportunityCost(flat100, 5, 3.0);
  assert.equal(rate3.principal, 6000);
  assert.ok(rate3.futureValue > 6450 && rate3.futureValue < 6490, `unexpected 3% 5y FV: ${rate3.futureValue}`);
  assert.equal(Math.round((rate3.futureValue - rate3.principal - rate3.interest) * 100), 0);

  // Early-year lump sum compounds strictly more than late-year lump sum
  const janSpike = [1200, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const decSpike = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1200];
  assert.ok(computeOpportunityCost(janSpike, 5, 4.0).futureValue > computeOpportunityCost(decSpike, 5, 4.0).futureValue);

  // Additive conservation across gross = active + saved after cutting zombies
  const items = markZombiesCut(buildPresetLedger('default_worker'), false);
  const report = evaluateLedger(items, { annualReturnPct: 3.0 });
  assert.ok(Math.abs(report.grossAnnual - (report.activeAnnual + report.savedAnnual)) < 0.02);
  assert.ok(
    Math.abs(report.opp5yGross.futureValue - (report.opp5yActive.futureValue + report.opp5ySaved.futureValue)) < 0.1,
    '5y compounded FV must conserve gross = active + saved'
  );
});

test('auditSubscription diagnoses zero-use zombies, low-use bleeders, and Apple IAP tax accurately', () => {
  const zeroUse = auditSubscription(createSubscriptionItem({ id: 'keep_vip', usesPerYear: 0, channel: '微信免密' }));
  assert.equal(zeroUse.level, 'zombie');
  assert.equal(zeroUse.costPerUse, Infinity);
  assert.equal(zeroUse.appleTaxAnnual, 0);

  const appleSub = auditSubscription(createSubscriptionItem({ id: 'jianying_vip', usesPerYear: 3, channel: '苹果订阅' }));
  assert.equal(appleSub.level, 'zombie');
  assert.equal(appleSub.annualCost, 468);
  assert.equal(appleSub.costPerUse, 156);
  assert.equal(appleSub.appleTaxAnnual, 108);

  const directSub = auditSubscription(createSubscriptionItem({ id: 'jianying_vip', usesPerYear: 3, channel: '微信免密' }));
  assert.equal(directSub.appleTaxAnnual, 0);
});

test('markZombiesCut is pure (no mutation) and slashes annual bleed sharply on default persona', () => {
  const original = buildPresetLedger('default_worker');
  const snapshot = JSON.stringify(original);
  const afterCut = markZombiesCut(original, false);
  assert.equal(JSON.stringify(original), snapshot, 'original array must not be mutated');

  const before = evaluateLedger(original);
  const after = evaluateLedger(afterCut);
  assert.ok(before.zombieCount >= 4);
  assert.equal(after.zombieCount, 0);
  assert.ok(after.savedAnnual > 1200, `expected > 1200 RMB annual savings, got ${after.savedAnnual}`);
  assert.ok(after.healthScore > before.healthScore);
});

test('offline ledger serializer round-trips cleanly and rejects invalid schema or malformed JSON', () => {
  const original = markZombiesCut(buildPresetLedger('video_hoarder'), false);
  const text = serializeLedger(original, { annualReturnPct: 4.5, exportedAt: '2026-12-28T07:00:00Z' });
  const parsed = parseLedger(text);
  assert.equal(parsed.schema, LEDGER_SCHEMA_VERSION);
  assert.equal(parsed.annualReturnPct, 4.5);
  assert.equal(parsed.items.length, original.length);
  assert.deepEqual(parsed.items, original);

  assert.throws(() => parseLedger('{not valid json'), /JSON 格式损坏/);
  assert.throws(() => parseLedger(JSON.stringify({ schema: 'wrong-v9', items: [] })), /不支持的账本版本/);
  assert.throws(() => parseLedger(JSON.stringify({ schema: LEDGER_SCHEMA_VERSION })), /缺少 items/);
});

test('all 4 persona presets evaluate deterministically with realistic ordering', () => {
  const results = {};
  for (const key of Object.keys(PERSONA_PRESETS)) {
    results[key] = evaluateLedger(buildPresetLedger(key), { startYear: 2027, startMonth: 1, annualReturnPct: 3.0 });
  }
  assert.ok(results.ai_heavy.activeAnnual > results.default_worker.activeAnnual);
  assert.ok(results.default_worker.activeAnnual > results.minimal_clean.activeAnnual);
  assert.ok(results.minimal_clean.healthScore > results.video_hoarder.healthScore);
});
