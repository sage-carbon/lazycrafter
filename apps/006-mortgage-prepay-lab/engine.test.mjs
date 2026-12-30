import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS,
  runSimulation,
  simulateLoanPath,
  buildScheduleCsv,
  wanToCents,
  formatWan,
  formatMonthsSpan,
} from './engine.mjs';

test('1. 本金守恒与零负余额不变量：三条路径在等额本息与等额本金下均精确还清本金', () => {
  for (const repaymentType of ['equal_payment', 'equal_principal']) {
    for (const preset of PRESETS) {
      const params = { ...preset.params, repaymentType };
      const expectedPrincipal = wanToCents(params.commercialWan) + wanToCents(params.providentWan);
      for (const mode of ['baseline', 'shorten_term', 'reduce_payment']) {
        const res = simulateLoanPath(params, mode);
        assert.equal(res.totalPrincipalCents, expectedPrincipal, `${preset.id}/${repaymentType}/${mode} 本金必须分毫不差`);
        const last = res.schedule[res.schedule.length - 1];
        assert.equal(last.remainingBalanceCents, 0, '期末余额必须严格归零');
        for (const row of res.schedule) {
          assert.ok(row.remainingBalanceCents >= 0, '任意月份剩余本金不得为负');
          assert.ok(row.interestCents >= 0, '任意月份利息不得为负');
        }
      }
    }
  }
});

test('2. 缩年限银行实操不变量：提前还贷后常规月供绝不反涨，且尾期自动结清残余分', () => {
  const res = simulateLoanPath(PRESETS[0].params, 'shorten_term');
  const baseline = simulateLoanPath(PRESETS[0].params, 'baseline');
  const prepayMonth = PRESETS[0].params.prepayEvents[0].month;
  const basePay = baseline.schedule[prepayMonth - 1].regularPaymentCents;
  // 提前还贷后每一个月的常规月供不得超过原计划月供（允许 2 分四舍五入容差）
  for (let i = prepayMonth; i < res.schedule.length; i++) {
    assert.ok(
      res.schedule[i].regularPaymentCents <= basePay + 2,
      `第 ${i + 1} 期月供 ${res.schedule[i].regularPaymentCents} 不应超过原月供 ${basePay}`,
    );
  }
  assert.ok(res.commPayoffMonth < baseline.commPayoffMonth, '组合贷优先还商贷应显著提前清零商贷');
  assert.ok(res.totalInterestCents < baseline.totalInterestCents, '提前还贷必须减少总利息');
});

test('3. 同口径等现金流终值守恒：单轨无违约金且理财年化严格等于房贷利率时，缩年限/减月供定投/留钱理财净资产几乎相等', () => {
  const singleTrackParams = {
    commercialWan: 150,
    commercialRate: 3.85,
    providentWan: 0,
    providentRate: 0,
    termYears: 30,
    repaymentType: 'equal_payment',
    elapsedMonths: 36,
    prepayEvents: [{ month: 36, amountWan: 20 }],
    allocationStrategy: 'commercial_first',
    penaltyRatePct: 0,
    investRate: 3.85,
    lprChangeMonth: 48,
    lprDeltaBps: 0,
    reduceSpendMode: 'reinvest',
  };
  const sim = runSimulation(singleTrackParams);
  // 仅允许按月取分带来的极小舍入差（< 200 元，即 20000 分，相对于数百万总现金流 < 0.01%）
  assert.ok(Math.abs(sim.kpis.shortenNetAdvCents) < 20000, `盈亏平衡点缩年限净差应趋近0，实际=${sim.kpis.shortenNetAdvCents}`);
  assert.ok(Math.abs(sim.kpis.reduceReinvestNetAdvCents) < 20000, `盈亏平衡点减月供定投净差应趋近0，实际=${sim.kpis.reduceReinvestNetAdvCents}`);
  assert.ok(Math.abs(sim.kpis.breakEvenInvestRate - 3.85) <= 0.03, `临界收益率应等于贷款利率3.85%，实际=${sim.kpis.breakEvenInvestRate}`);
});

test('4. 戳穿“已还10年利息还完不划算”谣言：无违约金时已还10年的提前还贷等效无风险年化仍严格等于当前贷款利率', () => {
  const sim = runSimulation(PRESETS[2].params);
  assert.ok(sim.kpis.paidInterestRatioPct > 45, '第10年应已还掉近一半总利息');
  assert.ok(
    Math.abs(sim.kpis.breakEvenInvestRate - 4.15) <= 0.03,
    `已还10年等效无风险年化仍应为4.15%，实际=${sim.kpis.breakEvenInvestRate}`,
  );
  assert.equal(sim.verdictCode, 'prepay_shorten');
  assert.ok(sim.kpis.shortenNetAdvCents > 0);
});

test('5. 组合贷还款顺序套利：优先还高息商贷严格优于先还低息公积金', () => {
  const sim = runSimulation(PRESETS[0].params);
  assert.equal(sim.comboAudit.hasCombo, true);
  assert.ok(
    sim.comboAudit.commercialFirstSavedInterestCents > sim.comboAudit.providentFirstSavedInterestCents,
    '优先还商贷省息必须高于先还公积金',
  );
  assert.ok(sim.comboAudit.wrongOrderLossCents > 3000000, '还错顺序20万至少白亏3万以上利息');
});

test('6. LPR 降息反转场景：当商贷 LPR 下调至 3.1% 且理财收益 3.8% 时，留钱理财反超胜出', () => {
  const sim = runSimulation(PRESETS[1].params);
  assert.equal(sim.verdictCode, 'invest_wins');
  assert.equal(sim.winner.key, 'invest_instead');
  assert.ok(sim.kpis.shortenNetAdvCents < 0, '留钱理财反超时缩年限相对优势应为负');
  assert.ok(sim.kpis.breakEvenInvestRate < 3.8, 'LPR降息后临界收益率应低于3.8%');
});

test('7. 分次滚雪球 5 次提前还贷：累计提前还本精确等于 40 万，且显著缩短商贷年限', () => {
  const sim = runSimulation(PRESETS[3].params);
  assert.equal(sim.kpis.totalPrepaidCents, wanToCents(40));
  assert.ok(sim.kpis.commMonthsSaved >= 70, `5年滚雪球还40万商贷应至少缩短70个月，实际=${sim.kpis.commMonthsSaved}`);
  assert.ok(sim.kpis.shortenInterestSavedCents > sim.kpis.reduceInterestSavedCents);
});

test('8. 违约金对临界收益率的拉低效应 & 减月供“省下花掉”与“省下定投”差异', () => {
  const noPen = runSimulation({ ...PRESETS[0].params, penaltyRatePct: 0 });
  const withPen = runSimulation({ ...PRESETS[0].params, penaltyRatePct: 2.0 });
  assert.ok(withPen.kpis.breakEvenInvestRate < noPen.kpis.breakEvenInvestRate, '收取2%违约金应拉低盈亏临界收益率');
  assert.ok(
    noPen.kpis.reduceReinvestNetAdvCents > noPen.kpis.reduceSpendNetAdvCents,
    '省下月供定投必须优于日常花掉',
  );
  assert.ok(noPen.kpis.spendLeakTotalCents > 0);
});

test('9. CSV 导出带 UTF-8 BOM 与完整 360 期数据行', () => {
  const sim = runSimulation(PRESETS[0].params);
  const csv = buildScheduleCsv(sim);
  assert.equal(csv.startsWith('\uFEFF'), true, 'CSV必须含UTF-8 BOM防止Excel中文乱码');
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 361, '30年贷款应输出1行表头+360行月度明细');
  assert.ok(lines[0].includes('缩年限相对净资产'));
});
