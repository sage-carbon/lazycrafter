import test from "node:test";
import assert from "node:assert/strict";
import {
  CafeSimulation,
  PRESETS,
  calcOpeningBreakdown,
  calcUnitEconomics,
  getRentCashOutflowForMonth,
  runAllPresetsBenchmark,
  DAYS_PER_MONTH,
  TOTAL_DAYS,
} from "./engine.mjs";

test("Day 0 opening breakdown reflects real Chinese 40m2 sunk cash burn", () => {
  const open = calcOpeningBreakdown(PRESETS.community_30w.params);
  // 300k - 60k transfer - 130k gear/reno - 48k (deposit3+pay1 @ 12k) - 8k stock = 54k
  assert.equal(open.rentDeposit, 36000);
  assert.equal(open.upfrontRent, 12000);
  assert.equal(open.totalOpeningOutflow, 246000);
  assert.equal(open.workingCashDay0, 54000);
  assert.ok(open.burnedPct > 0.81 && open.burnedPct < 0.83);
});

test("Quarterly rent (deposit2_pay3) triggers 3-month cash pulses on Months 4, 7, 10", () => {
  const rent = 22000;
  const schedule = [];
  for (let m = 1; m <= 12; m++) {
    schedule.push(getRentCashOutflowForMonth(m, rent, "deposit2_pay3"));
  }
  // M1-M3 prepaid at Day 0; M4/M7/M10 each pay 3 months = 66,000
  assert.deepEqual(schedule, [0, 0, 0, 66000, 0, 0, 66000, 0, 0, 66000, 0, 0]);
  const totalPaid = rent * 3 + schedule.reduce((a, b) => a + b, 0);
  assert.equal(totalPaid, rent * 12);
});

test("Unit economics separates cash breakeven from true 3-year depreciation breakeven", () => {
  const econ = calcUnitEconomics(PRESETS.community_30w.params);
  assert.ok(econ.dineInNet > econ.deliveryNet + 6, "Dine-in margin must significantly beat 22%-commission delivery");
  assert.ok(econ.trueBreakevenDaily > econ.cashBreakevenDaily, "Depreciation must raise true breakeven cups/day");
  assert.equal(econ.cashBreakevenDaily, 46);
  assert.equal(econ.trueBreakevenDaily, 58);
});

test("Deterministic seeded simulation reproduces identical cash trajectories", () => {
  const simA = new CafeSimulation(PRESETS.community_30w.params);
  const simB = new CafeSimulation(PRESETS.community_30w.params);
  const snapA = simA.runFullYear();
  const snapB = simB.runFullYear();
  assert.equal(Math.round(snapA.cash), Math.round(snapB.cash));
  assert.equal(snapA.totalCups, snapB.totalCups);
  assert.deepEqual(snapA.dailyHistory, snapB.dailyHistory);
});

test("Cash vs accrual accounting identity holds across full 360-day simulation", () => {
  const sim = new CafeSimulation(PRESETS.solo_low_cost.params);
  const snap = sim.runFullYear();
  assert.equal(snap.bankrupt, false);
  assert.equal(snap.day, TOTAL_DAYS);
  // Exact financial reconciliation:
  // endCash - workingCashDay0 === cumOperatingProfit + upfrontRentPaidAtDay0 - pendingDeliveryReceivables - repairShocks
  const cashChange = snap.cash - snap.opening.workingCashDay0;
  const reconciled =
    snap.cumOperatingProfit +
    snap.opening.upfrontRent -
    snap.pendingReceivables -
    snap.totalRepairShockCost;
  assert.ok(Math.abs(cashChange - reconciled) < 2, `Mismatch: cashChange=${cashChange} vs reconciled=${reconciled}`);
});

test("Rainy week shock + machine breakdown degrade cashflow measurably", () => {
  const clean = new CafeSimulation(PRESETS.community_30w.params);
  clean.runDays(120);
  const shocked = new CafeSimulation(PRESETS.community_30w.params);
  shocked.runDays(45);
  shocked.triggerShock("rain_week");
  shocked.runDays(15);
  shocked.triggerShock("machine_break");
  shocked.runDays(60);
  assert.ok(shocked.cash < clean.cash - 10000, "Rain week + 8.5k breakdown should cut cash by >10k");
  assert.ok(shocked.totalCups < clean.totalCups, "Shocked store should sell fewer cups");
});

test("Solo operator (0 staff) hits daily capacity cap during viral surge", () => {
  const sim = new CafeSimulation({
    ...PRESETS.solo_low_cost.params,
    baseDailyDemand: 100,
    staffCount: 0,
  });
  sim.runDays(150);
  sim.triggerShock("viral_post");
  sim.runDays(14);
  assert.ok(sim.totalOverflowLostCups > 100, "Solo owner should lose overflow cups when viral demand exceeds 105/day");
});

test("4-preset benchmark produces realistic survival & bankruptcy ordering", () => {
  const rows = runAllPresetsBenchmark(202602);
  assert.equal(rows.length, 4);
  const byId = Object.fromEntries(rows.map((r) => [r.presetId, r]));
  // CBD high-rent quarterly trap crashes on Month 4 quarterly rent cliff
  assert.equal(byId.cbd_trap.bankrupt, true);
  assert.equal(byId.cbd_trap.bankruptMonth, 4);
  // 9.9 yuan price war bleeds out before month 8
  assert.equal(byId.price_war_99.bankrupt, true);
  assert.ok(byId.price_war_99.bankruptMonth <= 7);
  // Low-cost solo model survives all 12 months with positive accounting profit
  assert.equal(byId.solo_low_cost.bankrupt, false);
  assert.ok(byId.solo_low_cost.cumAccountingProfit > 50000);
  assert.ok(byId.solo_low_cost.endCash > byId.community_30w.endCash);
});

test("T+7 platform settlement lag traps cash in pendingReceivables", () => {
  const sim = new CafeSimulation(PRESETS.cbd_trap.params);
  sim.runDays(DAYS_PER_MONTH);
  assert.ok(sim.pendingReceivables > 3000, "Month-1 ramp delivery shop must carry >3k unpaid T+7 platform receivables");
  sim.runDays(DAYS_PER_MONTH * 2);
  assert.ok(sim.pendingReceivables > 5500, "By Day 90 pre-rent cliff, T+7 platform receivables exceed 5.5k");
});
