/**
 * 懒人手工日志 · #006 房贷提前还贷真实推演沙盘 — 纯核心引擎 (Zero-DOM, ES Module)
 *
 * 工程与财务核心不变量：
 * 1. 全程以整数分（cents）记账，杜绝浮点累乘漂移；每笔贷款结清时累计已还本金严格等于初始贷款本金。
 * 2. 支持国内真实「商贷 + 公积金」双轨组合贷、等额本息 / 等额本金、LPR 阶梯重定价与分次滚雪球提前还贷。
 * 3. 缩年限严格按国内银行实操“保持原月供上限、自然缩短剩余期数、尾期精准结清残余分”，避免 Math.round 期数导致月供反涨或负本金。
 * 4. 同口径等现金流终值法：所有路线站在同一初始资金池与同一逐月家庭现金预算下对比净资产，支持切换减月供省下现金的去向（定投理财 vs 日常花掉）。
 */

export const MAX_MONTHS = 360;

export const PRESETS = [
  {
    id: 'bonus_20w_combo',
    name: '年终奖 20 万 · 纠结缩年限还是减月供',
    shortLabel: '20万组合贷纠结',
    badge: '最常见场景',
    summary: '商贷150万(3.85%) + 公积金60万(2.85%)，已还3年，第36期提前还20万对比2.4%理财',
    params: {
      commercialWan: 150,
      commercialRate: 3.85,
      providentWan: 60,
      providentRate: 2.85,
      termYears: 30,
      repaymentType: 'equal_payment',
      elapsedMonths: 36,
      prepayEvents: [{ month: 36, amountWan: 20 }],
      allocationStrategy: 'commercial_first',
      penaltyRatePct: 0,
      investRate: 2.4,
      lprChangeMonth: 48,
      lprDeltaBps: 0,
      reduceSpendMode: 'reinvest',
    },
  },
  {
    id: 'lpr_drop_invest_wins',
    name: 'LPR 降息至 3.1% · 留钱理财 3.8% 反超',
    shortLabel: '低利率理财反超',
    badge: '反转拐点',
    summary: '商贷120万(第48期LPR降40bp至3.1%) + 公积金50万(2.6%)，25万买3.8%红利/债基',
    params: {
      commercialWan: 120,
      commercialRate: 3.5,
      providentWan: 50,
      providentRate: 2.6,
      termYears: 30,
      repaymentType: 'equal_payment',
      elapsedMonths: 36,
      prepayEvents: [{ month: 36, amountWan: 25 }],
      allocationStrategy: 'commercial_first',
      penaltyRatePct: 0,
      investRate: 3.8,
      lprChangeMonth: 48,
      lprDeltaBps: -40,
      reduceSpendMode: 'reinvest',
    },
  },
  {
    id: 'year10_myth_buster',
    name: '已还 10 年老房奴 · 戳穿“还完利息不划算”谣言',
    shortLabel: '已还10年辟谣',
    badge: '谣言粉碎',
    summary: '商贷140万(4.15%)已还整整10年，手头20万对比2.2%存款：真实等效年化仍是4.15%',
    params: {
      commercialWan: 140,
      commercialRate: 4.15,
      providentWan: 0,
      providentRate: 2.85,
      termYears: 30,
      repaymentType: 'equal_payment',
      elapsedMonths: 120,
      prepayEvents: [{ month: 120, amountWan: 20 }],
      allocationStrategy: 'commercial_first',
      penaltyRatePct: 0,
      investRate: 2.2,
      lprChangeMonth: 132,
      lprDeltaBps: 0,
      reduceSpendMode: 'reinvest',
    },
  },
  {
    id: 'snowball_5yr',
    name: '分次滚雪球 · 每年年终奖提前还 8 万（连还 5 年）',
    shortLabel: '5年滚雪球还40万',
    badge: '分次压测',
    summary: '商贷180万(3.85%)+公积金60万(2.85%)，第2年起连还5次8万，观察复利减负威力',
    params: {
      commercialWan: 180,
      commercialRate: 3.85,
      providentWan: 60,
      providentRate: 2.85,
      termYears: 30,
      repaymentType: 'equal_payment',
      elapsedMonths: 24,
      prepayEvents: [
        { month: 24, amountWan: 8 },
        { month: 36, amountWan: 8 },
        { month: 48, amountWan: 8 },
        { month: 60, amountWan: 8 },
        { month: 72, amountWan: 8 },
      ],
      allocationStrategy: 'commercial_first',
      penaltyRatePct: 0,
      investRate: 2.5,
      lprChangeMonth: 36,
      lprDeltaBps: 0,
      reduceSpendMode: 'reinvest',
    },
  },
];

export function wanToCents(wan) {
  return Math.max(0, Math.round(Number(wan || 0) * 10000 * 100));
}

export function centsToYuan(cents) {
  return Number(cents || 0) / 100;
}

export function centsToWan(cents) {
  return Number(cents || 0) / 1000000;
}

export function formatYuan(cents, digits = 0) {
  const v = centsToYuan(cents);
  return v.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatWan(cents, digits = 2) {
  const v = centsToWan(cents);
  const sign = v < 0 ? '-' : '';
  return `${sign}${Math.abs(v).toFixed(digits)}万`;
}

export function formatMonthsSpan(months) {
  const m = Math.max(0, Math.round(months));
  const y = Math.floor(m / 12);
  const rem = m % 12;
  if (y === 0) return `${rem}个月`;
  if (rem === 0) return `${y}年`;
  return `${y}年${rem}个月`;
}

export function calcEqualPaymentCents(principalCents, monthlyRate, months) {
  if (principalCents <= 0 || months <= 0) return 0;
  if (monthlyRate <= 1e-12) {
    return Math.round(principalCents / months);
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principalCents * monthlyRate * factor) / (factor - 1));
}

export function normalizeParams(raw = {}) {
  const base = PRESETS[0].params;
  const termYears = Math.min(30, Math.max(5, Math.round(Number(raw.termYears ?? base.termYears))));
  const totalMonths = termYears * 12;
  const commercialWan = Math.min(1000, Math.max(0, Number(raw.commercialWan ?? base.commercialWan)));
  const providentWan = Math.min(500, Math.max(0, Number(raw.providentWan ?? base.providentWan)));
  const commercialRate = Math.min(9.0, Math.max(0, Number(raw.commercialRate ?? base.commercialRate)));
  const providentRate = Math.min(6.0, Math.max(0, Number(raw.providentRate ?? base.providentRate)));
  const repaymentType = raw.repaymentType === 'equal_principal' ? 'equal_principal' : 'equal_payment';
  const elapsedMonths = Math.min(totalMonths - 1, Math.max(1, Math.round(Number(raw.elapsedMonths ?? base.elapsedMonths))));
  const allocationStrategy = ['commercial_first', 'proportional', 'provident_first'].includes(raw.allocationStrategy)
    ? raw.allocationStrategy
    : 'commercial_first';
  const penaltyRatePct = Math.min(5, Math.max(0, Number(raw.penaltyRatePct ?? base.penaltyRatePct)));
  const investRate = Math.min(12, Math.max(0, Number(raw.investRate ?? base.investRate)));
  const lprChangeMonth = Math.min(totalMonths, Math.max(1, Math.round(Number(raw.lprChangeMonth ?? base.lprChangeMonth))));
  const lprDeltaBps = Math.min(200, Math.max(-200, Math.round(Number(raw.lprDeltaBps ?? base.lprDeltaBps))));
  const reduceSpendMode = raw.reduceSpendMode === 'spend' ? 'spend' : 'reinvest';

  const rawEvents = Array.isArray(raw.prepayEvents) && raw.prepayEvents.length > 0
    ? raw.prepayEvents
    : [{ month: elapsedMonths, amountWan: 20 }];

  const mergedMap = new Map();
  for (const ev of rawEvents) {
    const m = Math.min(totalMonths - 1, Math.max(1, Math.round(Number(ev.month ?? elapsedMonths))));
    const amt = Math.min(1000, Math.max(0, Number(ev.amountWan ?? 0)));
    if (amt <= 0) continue;
    mergedMap.set(m, Number(((mergedMap.get(m) || 0) + amt).toFixed(4)));
  }
  const prepayEvents = Array.from(mergedMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([month, amountWan]) => ({ month, amountWan }));

  return {
    commercialWan,
    commercialRate,
    providentWan,
    providentRate,
    termYears,
    totalMonths,
    repaymentType,
    elapsedMonths,
    prepayEvents,
    allocationStrategy,
    penaltyRatePct,
    investRate,
    lprChangeMonth,
    lprDeltaBps,
    reduceSpendMode,
  };
}

function createTrackState(principalCents, annualRatePct, totalMonths, repaymentType) {
  const monthlyRate = annualRatePct / 100 / 12;
  const equalPaymentTarget = repaymentType === 'equal_payment'
    ? calcEqualPaymentCents(principalCents, monthlyRate, totalMonths)
    : 0;
  const equalPrincipalTarget = repaymentType === 'equal_principal' && totalMonths > 0
    ? Math.round(principalCents / totalMonths)
    : 0;
  return {
    initialCents: principalCents,
    balanceCents: principalCents,
    annualRatePct,
    monthlyRate,
    repaymentType,
    remainingScheduledMonths: totalMonths,
    equalPaymentTarget,
    equalPrincipalTarget,
    paidPrincipalCents: 0,
    paidInterestCents: 0,
    prepaidPrincipalCents: 0,
    payoffMonth: principalCents <= 0 ? 0 : totalMonths,
  };
}

function recalcTrackForRemainingTerm(track, remainingMonths) {
  if (track.balanceCents <= 0 || remainingMonths <= 0) {
    track.equalPaymentTarget = 0;
    track.equalPrincipalTarget = 0;
    track.remainingScheduledMonths = 0;
    return;
  }
  track.remainingScheduledMonths = remainingMonths;
  if (track.repaymentType === 'equal_payment') {
    track.equalPaymentTarget = calcEqualPaymentCents(track.balanceCents, track.monthlyRate, remainingMonths);
  } else {
    track.equalPrincipalTarget = Math.round(track.balanceCents / remainingMonths);
  }
}

function applyTrackRateChange(track, newAnnualRatePct, remainingMonthsOriginal, mode) {
  track.annualRatePct = Math.max(0, newAnnualRatePct);
  track.monthlyRate = track.annualRatePct / 100 / 12;
  if (track.balanceCents <= 0) return;

  if (mode === 'shorten_term' && track.repaymentType === 'equal_payment') {
    const minNeededForOrigTerm = calcEqualPaymentCents(track.balanceCents, track.monthlyRate, remainingMonthsOriginal);
    if (track.equalPaymentTarget < minNeededForOrigTerm) {
      track.equalPaymentTarget = minNeededForOrigTerm;
    }
    return;
  }
  if (mode === 'shorten_term' && track.repaymentType === 'equal_principal') {
    return;
  }
  recalcTrackForRemainingTerm(track, remainingMonthsOriginal);
}

function allocatePrepayment(commBal, provBal, prepayCents, strategy) {
  const totalBal = commBal + provBal;
  const usable = Math.min(prepayCents, totalBal);
  if (usable <= 0) return { commPrepay: 0, provPrepay: 0 };

  if (strategy === 'commercial_first') {
    const commPrepay = Math.min(commBal, usable);
    return { commPrepay, provPrepay: Math.min(provBal, usable - commPrepay) };
  }
  if (strategy === 'provident_first') {
    const provPrepay = Math.min(provBal, usable);
    return { commPrepay: Math.min(commBal, usable - provPrepay), provPrepay };
  }
  const commShare = Math.min(commBal, Math.round((usable * commBal) / totalBal));
  const provShare = Math.min(provBal, usable - commShare);
  const leftover = usable - commShare - provShare;
  const commFinal = commShare + Math.min(commBal - commShare, leftover);
  return { commPrepay: commFinal, provPrepay: usable - commFinal };
}

function stepTrackOneMonth(track, monthIndex, totalMonths, isLastScheduledMonth) {
  if (track.balanceCents <= 0) {
    return { paymentCents: 0, principalCents: 0, interestCents: 0 };
  }
  const interestCents = Math.round(track.balanceCents * track.monthlyRate);
  let principalCents = 0;

  if (isLastScheduledMonth || monthIndex >= totalMonths) {
    principalCents = track.balanceCents;
  } else if (track.repaymentType === 'equal_payment') {
    let targetPay = track.equalPaymentTarget;
    if (targetPay <= interestCents) targetPay = interestCents + 1;
    principalCents = Math.min(track.balanceCents, targetPay - interestCents);
  } else {
    principalCents = Math.min(track.balanceCents, Math.max(1, track.equalPrincipalTarget));
  }

  track.balanceCents -= principalCents;
  track.paidPrincipalCents += principalCents;
  track.paidInterestCents += interestCents;
  if (track.balanceCents <= 0) {
    track.balanceCents = 0;
    track.payoffMonth = monthIndex;
  }
  return { paymentCents: principalCents + interestCents, principalCents, interestCents };
}

export function simulateLoanPath(rawParams, mode = 'baseline') {
  const p = normalizeParams(rawParams);
  const commInit = wanToCents(p.commercialWan);
  const provInit = wanToCents(p.providentWan);
  const comm = createTrackState(commInit, p.commercialRate, p.totalMonths, p.repaymentType);
  const prov = createTrackState(provInit, p.providentRate, p.totalMonths, p.repaymentType);

  const eventMap = new Map();
  if (mode !== 'baseline') {
    for (const ev of p.prepayEvents) {
      eventMap.set(ev.month, wanToCents(ev.amountWan));
    }
  }

  const schedule = [];
  let totalPrepaidCents = 0;
  let totalPenaltyCents = 0;
  let payoffMonth = commInit + provInit <= 0 ? 0 : p.totalMonths;
  let paidOffRecorded = commInit + provInit <= 0;
  let paymentBeforeFirstPrepay = 0;
  let paymentAfterFirstPrepay = 0;
  const firstPrepayMonth = p.prepayEvents.length > 0 ? p.prepayEvents[0].month : p.elapsedMonths;

  for (let m = 1; m <= p.totalMonths; m++) {
    if (p.lprDeltaBps !== 0 && m === p.lprChangeMonth && comm.balanceCents > 0) {
      const remOrig = p.totalMonths - m + 1;
      const newRate = Math.max(0.1, Number((comm.annualRatePct + p.lprDeltaBps / 100).toFixed(4)));
      applyTrackRateChange(comm, newRate, remOrig, mode);
    }

    const isLast = m === p.totalMonths;
    const cStep = stepTrackOneMonth(comm, m, p.totalMonths, isLast);
    const pStep = stepTrackOneMonth(prov, m, p.totalMonths, isLast);

    const regularPaymentCents = cStep.paymentCents + pStep.paymentCents;
    const regularPrincipalCents = cStep.principalCents + pStep.principalCents;
    const interestCents = cStep.interestCents + pStep.interestCents;

    if (m === firstPrepayMonth) {
      paymentBeforeFirstPrepay = regularPaymentCents;
    }

    let prepayAppliedCents = 0;
    let penaltyCents = 0;
    let commPrepayCents = 0;
    let provPrepayCents = 0;

    if (eventMap.has(m) && (comm.balanceCents + prov.balanceCents > 0)) {
      const alloc = allocatePrepayment(comm.balanceCents, prov.balanceCents, eventMap.get(m), p.allocationStrategy);
      commPrepayCents = alloc.commPrepay;
      provPrepayCents = alloc.provPrepay;
      prepayAppliedCents = commPrepayCents + provPrepayCents;
      penaltyCents = Math.round(prepayAppliedCents * (p.penaltyRatePct / 100));

      comm.balanceCents -= commPrepayCents;
      comm.paidPrincipalCents += commPrepayCents;
      comm.prepaidPrincipalCents += commPrepayCents;
      prov.balanceCents -= provPrepayCents;
      prov.paidPrincipalCents += provPrepayCents;
      prov.prepaidPrincipalCents += provPrepayCents;

      if (comm.balanceCents === 0 && commPrepayCents > 0) comm.payoffMonth = m;
      if (prov.balanceCents === 0 && provPrepayCents > 0) prov.payoffMonth = m;

      totalPrepaidCents += prepayAppliedCents;
      totalPenaltyCents += penaltyCents;

      const remMonthsAfter = p.totalMonths - m;
      if (mode === 'reduce_payment' && remMonthsAfter > 0) {
        if (commPrepayCents > 0) recalcTrackForRemainingTerm(comm, remMonthsAfter);
        if (provPrepayCents > 0) recalcTrackForRemainingTerm(prov, remMonthsAfter);
      }
    }

    const remainingBalanceCents = comm.balanceCents + prov.balanceCents;
    if (!paidOffRecorded && remainingBalanceCents === 0) {
      payoffMonth = m;
      paidOffRecorded = true;
    }
    if (m === firstPrepayMonth + 1) {
      paymentAfterFirstPrepay = regularPaymentCents;
    }

    schedule.push({
      month: m,
      regularPaymentCents,
      regularPrincipalCents,
      interestCents,
      prepayAppliedCents,
      commPrepayCents,
      provPrepayCents,
      penaltyCents,
      totalCashOutCents: regularPaymentCents + prepayAppliedCents + penaltyCents,
      commBalanceCents: comm.balanceCents,
      provBalanceCents: prov.balanceCents,
      remainingBalanceCents,
      cumInterestCents: comm.paidInterestCents + prov.paidInterestCents,
    });
  }

  const totalInterestCents = comm.paidInterestCents + prov.paidInterestCents;
  const totalPrincipalCents = comm.paidPrincipalCents + prov.paidPrincipalCents;
  return {
    mode,
    initialPrincipalCents: commInit + provInit,
    totalPrincipalCents,
    totalInterestCents,
    totalPrepaidCents,
    totalPenaltyCents,
    totalOutflowCents: totalPrincipalCents + totalInterestCents + totalPenaltyCents,
    payoffMonth,
    firstMonthPaymentCents: schedule.length > 0 ? schedule[0].regularPaymentCents : 0,
    paymentBeforeFirstPrepay,
    paymentAfterFirstPrepay,
    commPaidInterestCents: comm.paidInterestCents,
    provPaidInterestCents: prov.paidInterestCents,
    commPayoffMonth: comm.payoffMonth,
    provPayoffMonth: prov.payoffMonth,
    schedule,
  };
}

function buildNetWorthCurves(p, baseline, shorten, reduce) {
  const rMonth = p.investRate / 100 / 12;
  let invBaseline = 0;
  let invShorten = 0;
  let invReduceReinvest = 0;
  let invReduceSpend = 0;
  let spendLeakTotalCents = 0;
  const series = [];

  for (let i = 0; i < p.totalMonths; i++) {
    const bRow = baseline.schedule[i];
    const sRow = shorten.schedule[i];
    const rRow = reduce.schedule[i];

    invBaseline = Math.round(invBaseline * (1 + rMonth));
    invShorten = Math.round(invShorten * (1 + rMonth));
    invReduceReinvest = Math.round(invReduceReinvest * (1 + rMonth));
    invReduceSpend = Math.round(invReduceSpend * (1 + rMonth));

    const budgetCents = Math.max(bRow.totalCashOutCents, sRow.totalCashOutCents, rRow.totalCashOutCents);

    invBaseline += Math.max(0, budgetCents - bRow.totalCashOutCents);
    invShorten += Math.max(0, budgetCents - sRow.totalCashOutCents);
    invReduceReinvest += Math.max(0, budgetCents - rRow.totalCashOutCents);

    const monthlySavedFromReduce = Math.max(0, bRow.regularPaymentCents - rRow.regularPaymentCents);
    const reduceRawSurplus = Math.max(0, budgetCents - rRow.totalCashOutCents);
    const spentThisMonth = Math.min(reduceRawSurplus, monthlySavedFromReduce);
    spendLeakTotalCents += spentThisMonth;
    invReduceSpend += reduceRawSurplus - spentThisMonth;

    series.push({
      month: i + 1,
      year: Number(((i + 1) / 12).toFixed(2)),
      nwBaselineCents: invBaseline - bRow.remainingBalanceCents,
      nwShortenCents: invShorten - sRow.remainingBalanceCents,
      nwReduceReinvestCents: invReduceReinvest - rRow.remainingBalanceCents,
      nwReduceSpendCents: invReduceSpend - rRow.remainingBalanceCents,
      balBaselineCents: bRow.remainingBalanceCents,
      balShortenCents: sRow.remainingBalanceCents,
      balReduceCents: rRow.remainingBalanceCents,
      invBaselineCents: invBaseline,
      invShortenCents: invShorten,
    });
  }

  const last = series[series.length - 1] || {
    nwBaselineCents: 0,
    nwShortenCents: 0,
    nwReduceReinvestCents: 0,
    nwReduceSpendCents: 0,
  };

  return {
    series,
    spendLeakTotalCents,
    finalNwBaselineCents: last.nwBaselineCents,
    finalNwShortenCents: last.nwShortenCents,
    finalNwReduceReinvestCents: last.nwReduceReinvestCents,
    finalNwReduceSpendCents: last.nwReduceSpendCents,
  };
}

export function solveBreakEvenInvestRate(rawParams, baseline, shorten) {
  const p = normalizeParams(rawParams);
  if (shorten.totalPrepaidCents <= 0) return 0;

  const evalDiff = (ratePct) => {
    const nw = buildNetWorthCurves({ ...p, investRate: ratePct }, baseline, shorten, baseline);
    return nw.finalNwShortenCents - nw.finalNwBaselineCents;
  };

  let lo = 0.0;
  let hi = 10.0;
  if (evalDiff(lo) <= 0) return 0.0;
  if (evalDiff(hi) >= 0) return hi;

  for (let iter = 0; iter < 26; iter++) {
    const mid = (lo + hi) / 2;
    if (evalDiff(mid) > 0) lo = mid;
    else hi = mid;
  }
  return Number(((lo + hi) / 2).toFixed(2));
}

export function buildYieldSweep(rawParams, baseline, shorten, reduce) {
  const p = normalizeParams(rawParams);
  const points = [];
  for (let step = 0; step <= 24; step++) {
    const ratePct = Number((step * 0.25).toFixed(2));
    const nw = buildNetWorthCurves({ ...p, investRate: ratePct }, baseline, shorten, reduce);
    points.push({
      ratePct,
      shortenAdvCents: nw.finalNwShortenCents - nw.finalNwBaselineCents,
      reduceReinvestAdvCents: nw.finalNwReduceReinvestCents - nw.finalNwBaselineCents,
      reduceSpendAdvCents: nw.finalNwReduceSpendCents - nw.finalNwBaselineCents,
    });
  }
  return points;
}

function calcAllocationPenaltyComparison(p, baseline, shortenCurrent) {
  if (p.commercialWan <= 0 || p.providentWan <= 0 || p.prepayEvents.length === 0) {
    return {
      hasCombo: false,
      commercialFirstSavedInterestCents: 0,
      providentFirstSavedInterestCents: 0,
      wrongOrderLossCents: 0,
    };
  }
  const commFirst = p.allocationStrategy === 'commercial_first'
    ? shortenCurrent
    : simulateLoanPath({ ...p, allocationStrategy: 'commercial_first' }, 'shorten_term');
  const provFirst = p.allocationStrategy === 'provident_first'
    ? shortenCurrent
    : simulateLoanPath({ ...p, allocationStrategy: 'provident_first' }, 'shorten_term');

  const cfSaved = baseline.totalInterestCents - commFirst.totalInterestCents;
  const pfSaved = baseline.totalInterestCents - provFirst.totalInterestCents;
  return {
    hasCombo: true,
    commercialFirstSavedInterestCents: cfSaved,
    providentFirstSavedInterestCents: pfSaved,
    wrongOrderLossCents: Math.max(0, cfSaved - pfSaved),
  };
}

export function runSimulation(rawParams) {
  const params = normalizeParams(rawParams);
  const baseline = simulateLoanPath(params, 'baseline');
  const shorten = simulateLoanPath(params, 'shorten_term');
  const reduce = simulateLoanPath(params, 'reduce_payment');

  const netWorth = buildNetWorthCurves(params, baseline, shorten, reduce);
  const breakEvenInvestRate = solveBreakEvenInvestRate(params, baseline, shorten);
  const yieldSweep = buildYieldSweep(params, baseline, shorten, reduce);
  const comboAudit = calcAllocationPenaltyComparison(params, baseline, shorten);

  const shortenInterestSavedCents = baseline.totalInterestCents - shorten.totalInterestCents;
  const reduceInterestSavedCents = baseline.totalInterestCents - reduce.totalInterestCents;
  const allMonthsSaved = Math.max(0, baseline.payoffMonth - shorten.payoffMonth);
  const commMonthsSaved = params.commercialWan > 0
    ? Math.max(0, baseline.commPayoffMonth - shorten.commPayoffMonth)
    : 0;
  const provMonthsSaved = params.providentWan > 0
    ? Math.max(0, baseline.provPayoffMonth - shorten.provPayoffMonth)
    : 0;
  // 组合贷只提前还商贷时，商贷可提前多年清零（月供骤降），有效缩短月数优先展示主缩短期限
  const effectiveMonthsSaved = allMonthsSaved > 0 ? allMonthsSaved : Math.max(commMonthsSaved, provMonthsSaved);
  const effectiveShortenLabel = allMonthsSaved > 0
    ? `全部贷款提前 ${formatMonthsSpan(allMonthsSaved)} 结清`
    : commMonthsSaved > 0
      ? `商贷提前 ${formatMonthsSpan(commMonthsSaved)} 清零`
      : provMonthsSaved > 0
        ? `公积金提前 ${formatMonthsSpan(provMonthsSaved)} 清零`
        : '期限不变';

  const monthlyPaymentDropCents = Math.max(0, reduce.paymentBeforeFirstPrepay - reduce.paymentAfterFirstPrepay);
  const shortenNetAdvCents = netWorth.finalNwShortenCents - netWorth.finalNwBaselineCents;
  const reduceReinvestNetAdvCents = netWorth.finalNwReduceReinvestCents - netWorth.finalNwBaselineCents;
  const reduceSpendNetAdvCents = netWorth.finalNwReduceSpendCents - netWorth.finalNwBaselineCents;

  const activeReduceAdv = params.reduceSpendMode === 'spend' ? reduceSpendNetAdvCents : reduceReinvestNetAdvCents;
  const candidates = [
    { key: 'shorten_term', label: '提前还贷·缩短年限', advCents: shortenNetAdvCents },
    { key: 'invest_instead', label: '不提前还·留钱理财', advCents: 0 },
    {
      key: params.reduceSpendMode === 'spend' ? 'reduce_payment_spend' : 'reduce_payment_reinvest',
      label: params.reduceSpendMode === 'spend' ? '提前还贷·减月供(花掉)' : '提前还贷·减月供(定投)',
      advCents: activeReduceAdv,
    },
  ];
  candidates.sort((a, b) => b.advCents - a.advCents);
  const winner = candidates[0];

  let verdictCode = 'prepay_shorten';
  let verdictHeadline = '';
  let verdictDetail = '';
  if (shorten.totalPrepaidCents <= 0) {
    verdictCode = 'no_prepay';
    verdictHeadline = '尚未设置提前还贷金额';
    verdictDetail = '请拖动或添加提前还贷金额以对比四条路线。';
  } else if (winner.key === 'invest_instead') {
    verdictCode = 'invest_wins';
    const gainVsShorten = netWorth.finalNwBaselineCents - netWorth.finalNwShortenCents;
    verdictHeadline = `留钱理财反超 ${formatWan(gainVsShorten)}`;
    verdictDetail = `当前理财年化 ${params.investRate.toFixed(2)}% 高于盈亏临界点 ${breakEvenInvestRate.toFixed(2)}%，不提前还贷更划算。`;
  } else if (Math.abs(shortenNetAdvCents) < 500000) {
    verdictCode = 'close_call';
    verdictHeadline = `临界胶着 · 缩年限微赢 ${formatWan(Math.max(0, shortenNetAdvCents))}`;
    verdictDetail = `理财收益率紧贴盈亏临界线 ${breakEvenInvestRate.toFixed(2)}%，优先留足应急备用金再决定。`;
  } else {
    verdictCode = 'prepay_shorten';
    verdictHeadline = `缩年限稳赢 · 多赚 ${formatWan(shortenNetAdvCents)}`;
    verdictDetail = `少付利息 ${formatWan(shortenInterestSavedCents)}，${effectiveShortenLabel}；等效无风险年化 ${breakEvenInvestRate.toFixed(2)}%，跑赢 ${params.investRate.toFixed(2)}% 理财。`;
  }

  const strategies = [
    {
      key: 'shorten_term',
      name: '提前还·缩年限',
      tag: '月供不变',
      totalInterestCents: shorten.totalInterestCents,
      interestSavedCents: shortenInterestSavedCents,
      payoffMonth: shorten.payoffMonth,
      commPayoffMonth: shorten.commPayoffMonth,
      monthsSaved: effectiveMonthsSaved,
      shortenNote: effectiveShortenLabel,
      monthlyPaymentAfterCents: shorten.paymentAfterFirstPrepay || shorten.paymentBeforeFirstPrepay,
      monthlyDropCents: 0,
      finalNetWorthCents: netWorth.finalNwShortenCents,
      netAdvVsBaselineCents: shortenNetAdvCents,
      isWinner: winner.key === 'shorten_term',
    },
    {
      key: 'reduce_payment_reinvest',
      name: '提前还·减月供(定投)',
      tag: '省下月供复利',
      totalInterestCents: reduce.totalInterestCents,
      interestSavedCents: reduceInterestSavedCents,
      payoffMonth: reduce.payoffMonth,
      commPayoffMonth: reduce.commPayoffMonth,
      monthsSaved: 0,
      shortenNote: '年限不变',
      monthlyPaymentAfterCents: reduce.paymentAfterFirstPrepay,
      monthlyDropCents: monthlyPaymentDropCents,
      finalNetWorthCents: netWorth.finalNwReduceReinvestCents,
      netAdvVsBaselineCents: reduceReinvestNetAdvCents,
      isWinner: winner.key === 'reduce_payment_reinvest',
    },
    {
      key: 'reduce_payment_spend',
      name: '提前还·减月供(花掉)',
      tag: '省下月供改善生活',
      totalInterestCents: reduce.totalInterestCents,
      interestSavedCents: reduceInterestSavedCents,
      payoffMonth: reduce.payoffMonth,
      commPayoffMonth: reduce.commPayoffMonth,
      monthsSaved: 0,
      shortenNote: '年限不变',
      monthlyPaymentAfterCents: reduce.paymentAfterFirstPrepay,
      monthlyDropCents: monthlyPaymentDropCents,
      finalNetWorthCents: netWorth.finalNwReduceSpendCents,
      netAdvVsBaselineCents: reduceSpendNetAdvCents,
      isWinner: winner.key === 'reduce_payment_spend',
    },
    {
      key: 'invest_instead',
      name: '不提前还·留钱理财',
      tag: `年化 ${params.investRate.toFixed(2)}% 复利`,
      totalInterestCents: baseline.totalInterestCents,
      interestSavedCents: 0,
      payoffMonth: baseline.payoffMonth,
      commPayoffMonth: baseline.commPayoffMonth,
      monthsSaved: 0,
      shortenNote: '原计划结清',
      monthlyPaymentAfterCents: baseline.paymentAfterFirstPrepay || baseline.paymentBeforeFirstPrepay,
      monthlyDropCents: 0,
      finalNetWorthCents: netWorth.finalNwBaselineCents,
      netAdvVsBaselineCents: 0,
      isWinner: winner.key === 'invest_instead',
    },
  ];

  const firstEvMonth = params.prepayEvents.length > 0 ? params.prepayEvents[0].month : params.elapsedMonths;
  const rowAtPrepay = baseline.schedule[Math.min(baseline.schedule.length - 1, firstEvMonth - 1)];
  const paidInterestRatioPct = baseline.totalInterestCents > 0 && rowAtPrepay
    ? Number(((rowAtPrepay.cumInterestCents / baseline.totalInterestCents) * 100).toFixed(1))
    : 0;

  return {
    params,
    baseline,
    shorten,
    reduce,
    netWorth,
    strategies,
    winner,
    verdictCode,
    verdictHeadline,
    verdictDetail,
    kpis: {
      totalPrepaidCents: shorten.totalPrepaidCents,
      totalPenaltyCents: shorten.totalPenaltyCents,
      shortenInterestSavedCents,
      reduceInterestSavedCents,
      allMonthsSaved,
      commMonthsSaved,
      provMonthsSaved,
      effectiveMonthsSaved,
      effectiveShortenLabel,
      monthlyPaymentBeforeCents: baseline.paymentBeforeFirstPrepay,
      monthlyPaymentDropCents,
      breakEvenInvestRate,
      shortenNetAdvCents,
      reduceReinvestNetAdvCents,
      reduceSpendNetAdvCents,
      paidInterestRatioPct,
      remainingBalanceAtPrepayCents: rowAtPrepay ? rowAtPrepay.remainingBalanceCents : 0,
      nominalInterestGapShortenVsReduce: shortenInterestSavedCents - reduceInterestSavedCents,
      trueWealthGapShortenVsReduceReinvest: netWorth.finalNwShortenCents - netWorth.finalNwReduceReinvestCents,
      spendLeakTotalCents: netWorth.spendLeakTotalCents,
    },
    comboAudit,
    yieldSweep,
  };
}

export function buildScheduleCsv(result) {
  const headers = [
    '期数(月)',
    '原计划月供(元)',
    '原计划剩余本金(元)',
    '缩年限月供(元)',
    '缩年限提前还本(元)',
    '缩年限剩余本金(元)',
    '减月供月供(元)',
    '减月供剩余本金(元)',
    '缩年限相对净资产(元)',
    '减月供定投相对净资产(元)',
    '留钱理财相对净资产(元)',
  ];
  const lines = [headers.join(',')];
  for (let i = 0; i < result.baseline.schedule.length; i++) {
    const b = result.baseline.schedule[i];
    const s = result.shorten.schedule[i];
    const r = result.reduce.schedule[i];
    const w = result.netWorth.series[i];
    lines.push([
      b.month,
      centsToYuan(b.regularPaymentCents).toFixed(2),
      centsToYuan(b.remainingBalanceCents).toFixed(2),
      centsToYuan(s.regularPaymentCents).toFixed(2),
      centsToYuan(s.prepayAppliedCents).toFixed(2),
      centsToYuan(s.remainingBalanceCents).toFixed(2),
      centsToYuan(r.regularPaymentCents).toFixed(2),
      centsToYuan(r.remainingBalanceCents).toFixed(2),
      centsToYuan(w.nwShortenCents).toFixed(2),
      centsToYuan(w.nwReduceReinvestCents).toFixed(2),
      centsToYuan(w.nwBaselineCents).toFixed(2),
    ].join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
