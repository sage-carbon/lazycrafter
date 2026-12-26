// Pure zero-DOM simulation engine for 40m^2 Community Cafe Cashflow Survival Sandbox.
// Deterministic seeded RNG (Mulberry32), 360-day (12-month) discrete daily cashflow & P&L model.

export const DAYS_PER_MONTH = 30;
export const TOTAL_MONTHS = 12;
export const TOTAL_DAYS = DAYS_PER_MONTH * TOTAL_MONTHS;
export const INITIAL_STOCK_COST = 8000;
export const DEPRECIATION_MONTHS = 36;
export const STAFF_SALARY_PER_PERSON = 6500;
export const DELIVERY_SETTLEMENT_LAG_DAYS = 7;

// Calendar starts in March (Spring opening, most common real cafe opening window)
export const MONTH_META = [
  { monthIndex: 1, label: "第1月·3月", short: "3月", season: "春季试营业", demandFactor: 0.98, rainProb: 0.22, utilityDelta: 0 },
  { monthIndex: 2, label: "第2月·4月", short: "4月", season: "春暖花开", demandFactor: 1.06, rainProb: 0.24, utilityDelta: 0 },
  { monthIndex: 3, label: "第3月·5月", short: "5月", season: "初夏回暖", demandFactor: 1.10, rainProb: 0.25, utilityDelta: 200 },
  { monthIndex: 4, label: "第4月·6月", short: "6月", season: "梅雨连阴", demandFactor: 0.84, rainProb: 0.56, utilityDelta: 450 },
  { monthIndex: 5, label: "第5月·7月", short: "7月", season: "伏天酷暑", demandFactor: 1.04, rainProb: 0.30, utilityDelta: 850 },
  { monthIndex: 6, label: "第6月·8月", short: "8月", season: "冷饮旺季", demandFactor: 1.08, rainProb: 0.28, utilityDelta: 900 },
  { monthIndex: 7, label: "第7月·9月", short: "9月", season: "金秋返工", demandFactor: 1.12, rainProb: 0.22, utilityDelta: 300 },
  { monthIndex: 8, label: "第8月·10月", short: "10月", season: "国庆出游", demandFactor: 1.02, rainProb: 0.18, utilityDelta: 0 },
  { monthIndex: 9, label: "第9月·11月", short: "11月", season: "降温转淡", demandFactor: 0.92, rainProb: 0.20, utilityDelta: 200 },
  { monthIndex: 10, label: "第10月·12月", short: "12月", season: "寒冬热饮", demandFactor: 0.88, rainProb: 0.18, utilityDelta: 700 },
  { monthIndex: 11, label: "第11月·1月", short: "1月", season: "年前冷清", demandFactor: 0.78, rainProb: 0.22, utilityDelta: 850 },
  { monthIndex: 12, label: "第12月·2月", short: "2月", season: "春节空城", demandFactor: 0.62, rainProb: 0.26, utilityDelta: 650 },
];

export const RAMP_FACTORS = [
  0.60, 0.74, 0.86, 0.94, 1.00, 1.06, 1.10, 1.14, 1.16, 1.18, 1.20, 1.22,
];

export const WEATHER_TYPES = {
  sunny: { id: "sunny", label: "晴天", demandMult: 1.08, deliveryShift: -0.04, wasteMult: 0.92 },
  cloudy: { id: "cloudy", label: "多云", demandMult: 1.00, deliveryShift: 0.00, wasteMult: 1.00 },
  rain: { id: "rain", label: "小雨", demandMult: 0.78, deliveryShift: 0.10, wasteMult: 1.22 },
  storm: { id: "storm", label: "暴雨天", demandMult: 0.56, deliveryShift: 0.18, wasteMult: 1.55 },
};

export const RENT_MODES = {
  deposit3_pay1: {
    id: "deposit3_pay1",
    label: "押三付一（月付）",
    shortLabel: "押三付一",
    depositMonths: 3,
    upfrontRentMonths: 1,
    cycleMonths: 1,
  },
  deposit2_pay3: {
    id: "deposit2_pay3",
    label: "押二付三（季付脉冲）",
    shortLabel: "押二付三",
    depositMonths: 2,
    upfrontRentMonths: 3,
    cycleMonths: 3,
  },
  deposit2_pay1: {
    id: "deposit2_pay1",
    label: "押二付一（月付）",
    shortLabel: "押二付一",
    depositMonths: 2,
    upfrontRentMonths: 1,
    cycleMonths: 1,
  },
};

export const PRESETS = {
  community_30w: {
    id: "community_30w",
    name: "30万辞职梦 · 社区40㎡",
    shortName: "30万辞职梦",
    tagline: "攒30万临街开店：转让6万+装设13万+押三付一4.8万，开业当天活钱只剩5.4万",
    params: {
      startupCapital: 300000,
      transferFee: 60000,
      renovationAndGear: 130000,
      monthlyRent: 12000,
      rentMode: "deposit3_pay1",
      avgPrice: 26,
      directCupCost: 6.8,
      deliveryPkgCost: 1.8,
      wasteRate: 0.08,
      deliveryRatio: 0.42,
      platformCommission: 0.22,
      staffCount: 1,
      utilitiesMonthly: 2800,
      ownerSalary: 0,
      baseDailyDemand: 52,
      seed: 202602,
    },
  },
  cbd_trap: {
    id: "cbd_trap",
    name: "网红商圈高租陷阱 · 季付",
    shortName: "商圈高租陷阱",
    tagline: "月租2.2万押二付三+转让10万，前3月热闹红火，第4月季付房租日直接断链",
    params: {
      startupCapital: 400000,
      transferFee: 100000,
      renovationAndGear: 160000,
      monthlyRent: 22000,
      rentMode: "deposit2_pay3",
      avgPrice: 30,
      directCupCost: 7.4,
      deliveryPkgCost: 2.0,
      wasteRate: 0.09,
      deliveryRatio: 0.54,
      platformCommission: 0.24,
      staffCount: 2,
      utilitiesMonthly: 3800,
      ownerSalary: 0,
      baseDailyDemand: 86,
      seed: 202602,
    },
  },
  price_war_99: {
    id: "price_war_99",
    name: "隔壁开出9.9元连锁贴脸战",
    shortName: "9.9元贴脸战",
    tagline: "被迫降到19元+外卖占65%（扣点25%），每天忙到飞起但越卖越亏",
    params: {
      startupCapital: 300000,
      transferFee: 60000,
      renovationAndGear: 130000,
      monthlyRent: 12000,
      rentMode: "deposit3_pay1",
      avgPrice: 19,
      directCupCost: 6.4,
      deliveryPkgCost: 1.8,
      wasteRate: 0.09,
      deliveryRatio: 0.65,
      platformCommission: 0.25,
      staffCount: 1,
      utilitiesMonthly: 2800,
      ownerSalary: 0,
      baseDailyDemand: 68,
      seed: 202602,
    },
  },
  solo_low_cost: {
    id: "solo_low_cost",
    name: "极致抠门自救版 · 0转让费",
    shortName: "抠门自救版",
    tagline: "0转让费+二手设备7.5万+老板亲自站吧台，熬过前3月真正跑出正现金流",
    params: {
      startupCapital: 160000,
      transferFee: 0,
      renovationAndGear: 75000,
      monthlyRent: 6800,
      rentMode: "deposit2_pay1",
      avgPrice: 22,
      directCupCost: 6.0,
      deliveryPkgCost: 1.6,
      wasteRate: 0.06,
      deliveryRatio: 0.22,
      platformCommission: 0.20,
      staffCount: 0,
      utilitiesMonthly: 1800,
      ownerSalary: 0,
      baseDailyDemand: 46,
      seed: 202602,
    },
  },
};

export function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampNum(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

export function normalizeParams(raw = {}) {
  const base = PRESETS.community_30w.params;
  const p = { ...base, ...raw };
  p.startupCapital = clampNum(p.startupCapital, 80000, 800000);
  p.transferFee = clampNum(p.transferFee, 0, 220000);
  p.renovationAndGear = clampNum(p.renovationAndGear, 40000, 320000);
  p.monthlyRent = clampNum(p.monthlyRent, 3500, 35000);
  p.rentMode = RENT_MODES[p.rentMode] ? p.rentMode : "deposit3_pay1";
  p.avgPrice = clampNum(p.avgPrice, 12, 52);
  p.directCupCost = clampNum(p.directCupCost, 3.5, 16);
  p.deliveryPkgCost = clampNum(p.deliveryPkgCost, 0.8, 4.0);
  p.wasteRate = clampNum(p.wasteRate, 0.02, 0.25);
  p.deliveryRatio = clampNum(p.deliveryRatio, 0, 0.88);
  p.platformCommission = clampNum(p.platformCommission, 0.08, 0.35);
  p.staffCount = Math.round(clampNum(p.staffCount, 0, 3));
  p.utilitiesMonthly = clampNum(p.utilitiesMonthly, 1000, 8000);
  p.ownerSalary = clampNum(p.ownerSalary, 0, 15000);
  p.baseDailyDemand = clampNum(p.baseDailyDemand, 25, 180);
  p.seed = Math.round(Number(p.seed) || 202602);
  return p;
}

export function getDailyCapacity(staffCount) {
  if (staffCount <= 0) return 105;
  if (staffCount === 1) return 185;
  if (staffCount === 2) return 275;
  return 360;
}

export function calcOpeningBreakdown(rawParams) {
  const p = normalizeParams(rawParams);
  const rentSpec = RENT_MODES[p.rentMode];
  const rentDeposit = p.monthlyRent * rentSpec.depositMonths;
  const upfrontRent = p.monthlyRent * rentSpec.upfrontRentMonths;
  const openingRentTotal = rentDeposit + upfrontRent;
  const totalOpeningOutflow =
    p.transferFee + p.renovationAndGear + openingRentTotal + INITIAL_STOCK_COST;
  const workingCashDay0 = p.startupCapital - totalOpeningOutflow;
  const burnedPct = p.startupCapital > 0 ? totalOpeningOutflow / p.startupCapital : 1;

  return {
    startupCapital: p.startupCapital,
    transferFee: p.transferFee,
    renovationAndGear: p.renovationAndGear,
    rentDeposit,
    upfrontRent,
    openingRentTotal,
    initialStock: INITIAL_STOCK_COST,
    totalOpeningOutflow,
    workingCashDay0,
    burnedPct,
    rentSpec,
  };
}

export function calcUnitEconomics(rawParams) {
  const p = normalizeParams(rawParams);
  const rawMaterial = p.directCupCost;
  const avgPkgCost = p.deliveryRatio * p.deliveryPkgCost;
  const wasteCost = (rawMaterial + avgPkgCost) * p.wasteRate;
  const platformFee = p.deliveryRatio * p.avgPrice * p.platformCommission;

  const dineInNet = p.avgPrice - p.directCupCost * (1 + p.wasteRate);
  const deliveryNet =
    p.avgPrice * (1 - p.platformCommission) -
    (p.directCupCost + p.deliveryPkgCost) * (1 + p.wasteRate);
  const blendedContribution =
    (1 - p.deliveryRatio) * dineInNet + p.deliveryRatio * deliveryNet;

  const staffPayroll = p.staffCount * STAFF_SALARY_PER_PERSON;
  const monthlyCashFixed = p.monthlyRent + staffPayroll + p.utilitiesMonthly + p.ownerSalary;
  const monthlyDepreciation = (p.renovationAndGear + p.transferFee) / DEPRECIATION_MONTHS;
  const monthlyAccountingFixed = monthlyCashFixed + monthlyDepreciation;

  const cashBreakevenDaily =
    blendedContribution > 0.2
      ? Math.ceil(monthlyCashFixed / (DAYS_PER_MONTH * blendedContribution))
      : Infinity;
  const trueBreakevenDaily =
    blendedContribution > 0.2
      ? Math.ceil(monthlyAccountingFixed / (DAYS_PER_MONTH * blendedContribution))
      : Infinity;

  const monthlyCupsNominal = Math.max(1, p.baseDailyDemand * DAYS_PER_MONTH);
  const rentPerCup = p.monthlyRent / monthlyCupsNominal;
  const laborUtilityPerCup = (staffPayroll + p.utilitiesMonthly + p.ownerSalary) / monthlyCupsNominal;
  const depPerCup = monthlyDepreciation / monthlyCupsNominal;
  const netCashPerCupNominal = blendedContribution - rentPerCup - laborUtilityPerCup;
  const netAccountingPerCupNominal = netCashPerCupNominal - depPerCup;

  return {
    avgPrice: p.avgPrice,
    rawMaterial,
    avgPkgCost,
    wasteCost,
    platformFee,
    dineInNet,
    deliveryNet,
    blendedContribution,
    grossMarginRate: p.avgPrice > 0 ? blendedContribution / p.avgPrice : 0,
    staffPayroll,
    monthlyCashFixed,
    monthlyDepreciation,
    monthlyAccountingFixed,
    cashBreakevenDaily,
    trueBreakevenDaily,
    rentPerCup,
    laborUtilityPerCup,
    depPerCup,
    netCashPerCupNominal,
    netAccountingPerCupNominal,
  };
}

export function getRentCashOutflowForMonth(monthIndex, monthlyRent, rentMode) {
  const spec = RENT_MODES[rentMode] || RENT_MODES.deposit3_pay1;
  if (monthIndex <= spec.upfrontRentMonths) {
    return 0;
  }
  if (spec.cycleMonths === 1) {
    return monthlyRent;
  }
  if ((monthIndex - 1) % spec.cycleMonths === 0) {
    const remainingMonths = Math.min(spec.cycleMonths, TOTAL_MONTHS - monthIndex + 1);
    return monthlyRent * remainingMonths;
  }
  return 0;
}

function fmtK(v) {
  if (v >= 10000) return `${(v / 10000).toFixed(1).replace(/\.0$/, "")}万`;
  return `${Math.round(v).toLocaleString()}`;
}

export class CafeSimulation {
  constructor(rawParams = {}) {
    this.params = normalizeParams(rawParams);
    this.reset(this.params);
  }

  reset(newParams = null) {
    if (newParams) {
      this.params = normalizeParams(newParams);
    }
    const p = this.params;
    this.rng = createRng(p.seed);
    this.opening = calcOpeningBreakdown(p);
    this.unitEcon = calcUnitEconomics(p);

    this.day = 0;
    this.cash = this.opening.workingCashDay0;
    this.minCash = this.cash;
    this.minCashDay = 0;
    this.peakCash = this.cash;

    this.pendingPayouts = [];
    this.pendingReceivables = 0;

    this.totalCups = 0;
    this.totalDineInCups = 0;
    this.totalDeliveryCups = 0;
    this.totalOverflowLostCups = 0;
    this.totalRevenue = 0;
    this.totalPlatformFees = 0;
    this.totalMaterialAndWaste = 0;
    this.totalRentPaidCash = this.opening.upfrontRent;
    this.totalPayrollPaid = 0;
    this.totalUtilitiesPaid = 0;
    this.totalRepairShockCost = 0;
    this.cumOperatingProfit = 0;
    this.cumAccountingProfit = 0;

    this.bankrupt = this.cash < 0;
    this.bankruptDay = this.bankrupt ? 0 : null;
    this.bankruptMonth = this.bankrupt ? 0 : null;
    this.bankruptReason = this.bankrupt
      ? "启动资金连转让费、装设与押金都不够，开业当天即告断链"
      : "";
    this.paybackDay = null;

    this.activeShocks = {
      rainDaysLeft: 0,
      priceWarActive: false,
      viralDaysLeft: 0,
      machineDownDaysLeft: 0,
    };

    this.monthlyHistory = [];
    this.dailyHistory = [];
    this.eventLog = [
      {
        day: 0,
        month: 0,
        type: this.cash < 0 ? "danger" : "info",
        text: `开业前夕：掏出转让费¥${fmtK(p.transferFee)} + 装设¥${fmtK(p.renovationAndGear)} + ${this.opening.rentSpec.shortLabel}¥${fmtK(this.opening.openingRentTotal)} + 首批备货¥8千，活钱剩 ¥${Math.round(this.cash).toLocaleString()}`,
      },
    ];
    this.lastDayState = {
      day: 0,
      monthIndex: 1,
      dayOfMonth: 0,
      monthShort: MONTH_META[0].short,
      season: MONTH_META[0].season,
      weather: "sunny",
      weatherLabel: WEATHER_TYPES.sunny.label,
      cupsSold: 0,
      dineInCups: 0,
      deliveryCups: 0,
      overflowCups: 0,
      revenue: 0,
      cashDelta: 0,
      cashAfter: this.cash,
      mood: this.cash < 0 ? "bankrupt" : "calm",
      shockBanner: "",
    };

    this._monthAcc = this._newMonthAcc(1);
    return this.getSnapshot();
  }

  _newMonthAcc(monthIndex) {
    return {
      monthIndex,
      label: MONTH_META[monthIndex - 1].label,
      short: MONTH_META[monthIndex - 1].short,
      season: MONTH_META[monthIndex - 1].season,
      cups: 0,
      dineInCups: 0,
      deliveryCups: 0,
      overflowCups: 0,
      revenue: 0,
      platformFees: 0,
      materialAndWaste: 0,
      rentPaidCash: 0,
      rentAccrual: this.params.monthlyRent,
      payrollPaid: 0,
      utilitiesPaid: 0,
      repairPaid: 0,
      cashInflow: 0,
      cashOutflow: 0,
      rainyDays: 0,
      accrualOperatingProfit: 0,
      accrualNetProfit: 0,
      cashStart: this.cash,
      cashEnd: this.cash,
      minCashInMonth: this.cash,
      pendingAtEnd: this.pendingReceivables,
      bankruptInMonth: false,
    };
  }

  triggerShock(shockId) {
    const curMonth = Math.min(TOTAL_MONTHS, Math.floor(this.day / DAYS_PER_MONTH) + 1);
    if (shockId === "rain_week") {
      this.activeShocks.rainDaysLeft = Math.max(this.activeShocks.rainDaysLeft, 7);
      this._pushEvent(curMonth, "warn", "突发连续 7 天梅雨暴雨！堂食腰斩，外卖暴增，鲜奶与烘焙损耗飙升");
    } else if (shockId === "price_war") {
      if (!this.activeShocks.priceWarActive) {
        this.activeShocks.priceWarActive = true;
        this._pushEvent(curMonth, "danger", "隔壁 50 米开出 9.9 元连锁咖啡！自然客流跌 22%，客单被迫降 15%");
      }
    } else if (shockId === "machine_break") {
      const repairCost = 8500;
      this.cash -= repairCost;
      this.totalRepairShockCost += repairCost;
      this.activeShocks.machineDownDaysLeft = 2;
      this._monthAcc.repairPaid += repairCost;
      this._monthAcc.cashOutflow += repairCost;
      if (this.cash < this.minCash) {
        this.minCash = this.cash;
        this.minCashDay = this.day;
      }
      this._pushEvent(curMonth, "danger", "双头意式机主板+水泵突发大修：立掏 ¥8,500 维修费并停机 2 天！");
      this._checkBankruptcy(curMonth, "意式机突发大修砸穿最后现金防线");
    } else if (shockId === "viral_post") {
      this.activeShocks.viralDaysLeft = Math.max(this.activeShocks.viralDaysLeft, 14);
      this._pushEvent(curMonth, "good", "小红书社区探店笔记小爆！未来 14 天自然客流 +38%（注意产能上限）");
    }
    return this.getSnapshot();
  }

  _pushEvent(monthIndex, type, text) {
    this.eventLog.unshift({ day: this.day, month: monthIndex, type, text });
    if (this.eventLog.length > 24) this.eventLog.pop();
  }

  _checkBankruptcy(monthIndex, fallbackReason) {
    if (!this.bankrupt && this.cash < 0) {
      this.bankrupt = true;
      this.bankruptDay = this.day;
      this.bankruptMonth = monthIndex;
      this._monthAcc.bankruptInMonth = true;
      if (this.cumOperatingProfit > 0 && this.pendingReceivables > Math.abs(this.cash)) {
        this.bankruptReason = `典型「盈利性破产」：账面经营微利，但外卖 T+7 未结算款 ¥${Math.round(this.pendingReceivables).toLocaleString()} 卡在平台，遇房租/固定支出直接断链`;
      } else {
        this.bankruptReason = fallbackReason;
      }
      this._pushEvent(monthIndex, "danger", `第 ${monthIndex} 月第 ${((this.day - 1) % DAYS_PER_MONTH) + 1} 天现金击穿 ¥0 红线！${this.bankruptReason}`);
    }
  }

  stepDay() {
    if (this.day >= TOTAL_DAYS || this.bankrupt) {
      return this.getSnapshot();
    }
    this.day += 1;
    const monthIndex = Math.floor((this.day - 1) / DAYS_PER_MONTH) + 1;
    const dayOfMonth = ((this.day - 1) % DAYS_PER_MONTH) + 1;
    const meta = MONTH_META[monthIndex - 1];
    const p = this.params;

    if (dayOfMonth === 1) {
      this._monthAcc = this._newMonthAcc(monthIndex);
    }

    let dayCashIn = 0;
    let dayCashOut = 0;
    let shockBanner = "";

    if (this.pendingPayouts.length > 0) {
      const stillPending = [];
      for (const item of this.pendingPayouts) {
        if (item.dueDay <= this.day) {
          dayCashIn += item.amount;
        } else {
          stillPending.push(item);
        }
      }
      this.pendingPayouts = stillPending;
    }

    if (dayOfMonth === 1) {
      const rentOut = getRentCashOutflowForMonth(monthIndex, p.monthlyRent, p.rentMode);
      if (rentOut > 0) {
        dayCashOut += rentOut;
        this.totalRentPaidCash += rentOut;
        this._monthAcc.rentPaidCash += rentOut;
        if (rentOut >= p.monthlyRent * 3) {
          shockBanner = `季付房租日 -¥${rentOut.toLocaleString()}`;
          this._pushEvent(monthIndex, "warn", `${meta.short} 迎来季付房租日，一次性划走 ¥${rentOut.toLocaleString()}！`);
        }
      }
    }

    let weatherKey = "cloudy";
    if (this.activeShocks.rainDaysLeft > 0) {
      weatherKey = "storm";
      this.activeShocks.rainDaysLeft -= 1;
      shockBanner = shockBanner || "梅雨暴雨连袭";
    } else {
      const r = this.rng();
      if (r < meta.rainProb * 0.36) weatherKey = "storm";
      else if (r < meta.rainProb) weatherKey = "rain";
      else if (r < meta.rainProb + 0.34) weatherKey = "cloudy";
      else weatherKey = "sunny";
    }
    const weather = WEATHER_TYPES[weatherKey];
    if (weatherKey === "rain" || weatherKey === "storm") {
      this._monthAcc.rainyDays += 1;
    }

    const isWeekend = dayOfMonth % 7 === 6 || dayOfMonth % 7 === 0;
    const weekendBoost = isWeekend ? 1.16 : 0.94;
    const ramp = RAMP_FACTORS[monthIndex - 1];
    const noise = 0.88 + this.rng() * 0.24;

    let priceWarDemandMult = 1.0;
    let effectivePrice = p.avgPrice;
    if (this.activeShocks.priceWarActive) {
      priceWarDemandMult = 0.78;
      effectivePrice = Math.max(12, p.avgPrice * 0.85);
      shockBanner = shockBanner || "9.9元贴脸价格战";
    }

    let viralMult = 1.0;
    if (this.activeShocks.viralDaysLeft > 0) {
      viralMult = 1.38;
      this.activeShocks.viralDaysLeft -= 1;
      shockBanner = shockBanner || "小红书打卡小爆火";
    }

    let rawDemand =
      p.baseDailyDemand *
      meta.demandFactor *
      ramp *
      weather.demandMult *
      weekendBoost *
      priceWarDemandMult *
      viralMult *
      noise;

    let cupsSold = 0;
    let overflowCups = 0;
    if (this.activeShocks.machineDownDaysLeft > 0) {
      this.activeShocks.machineDownDaysLeft -= 1;
      rawDemand = 0;
      shockBanner = "意式机大修停业";
    } else {
      const cap = getDailyCapacity(p.staffCount);
      const wanted = Math.max(0, Math.round(rawDemand));
      cupsSold = Math.min(wanted, cap);
      overflowCups = Math.max(0, wanted - cap);
    }

    const effDeliveryRatio = clampNum(
      p.deliveryRatio + weather.deliveryShift + (this.activeShocks.priceWarActive ? 0.08 : 0),
      0,
      0.90
    );
    const deliveryCups = Math.round(cupsSold * effDeliveryRatio);
    const dineInCups = Math.max(0, cupsSold - deliveryCups);

    const dineInRev = dineInCups * effectivePrice;
    const deliveryGrossRev = deliveryCups * effectivePrice;
    const platformFee = deliveryGrossRev * p.platformCommission;
    const deliveryNetPayout = deliveryGrossRev - platformFee;

    const effWasteRate = p.wasteRate * weather.wasteMult;
    const baseMaterial = dineInCups * p.directCupCost + deliveryCups * (p.directCupCost + p.deliveryPkgCost);
    const slowDaySpoilageFloor = (weatherKey === "storm" || weatherKey === "rain") ? 65 : 22;
    const materialAndWaste = baseMaterial * (1 + effWasteRate) + slowDaySpoilageFloor;

    dayCashIn += dineInRev;
    if (deliveryNetPayout > 0) {
      this.pendingPayouts.push({
        dueDay: this.day + DELIVERY_SETTLEMENT_LAG_DAYS,
        amount: deliveryNetPayout,
      });
    }
    dayCashOut += materialAndWaste;

    if (dayOfMonth === DAYS_PER_MONTH) {
      const payroll = p.staffCount * STAFF_SALARY_PER_PERSON + p.ownerSalary;
      const utilities = p.utilitiesMonthly + meta.utilityDelta;
      dayCashOut += payroll + utilities;
      this.totalPayrollPaid += payroll;
      this.totalUtilitiesPaid += utilities;
      this._monthAcc.payrollPaid += payroll;
      this._monthAcc.utilitiesPaid += utilities;
    }

    const netCashDelta = dayCashIn - dayCashOut;
    this.cash += netCashDelta;
    this.pendingReceivables = this.pendingPayouts.reduce((s, x) => s + x.amount, 0);

    if (this.cash < this.minCash) {
      this.minCash = this.cash;
      this.minCashDay = this.day;
    }
    if (this.cash > this.peakCash) {
      this.peakCash = this.cash;
    }

    const totalRev = dineInRev + deliveryGrossRev;
    const dailyRentAccrual = p.monthlyRent / DAYS_PER_MONTH;
    const dailyPayrollUtilityAccrual =
      (p.staffCount * STAFF_SALARY_PER_PERSON + p.ownerSalary + p.utilitiesMonthly + meta.utilityDelta) /
      DAYS_PER_MONTH;
    const dailyDepreciation = (p.renovationAndGear + p.transferFee) / (DEPRECIATION_MONTHS * DAYS_PER_MONTH);
    const dayOperatingProfit = totalRev - platformFee - materialAndWaste - dailyRentAccrual - dailyPayrollUtilityAccrual;
    const dayAccountingProfit = dayOperatingProfit - dailyDepreciation;

    this.totalCups += cupsSold;
    this.totalDineInCups += dineInCups;
    this.totalDeliveryCups += deliveryCups;
    this.totalOverflowLostCups += overflowCups;
    this.totalRevenue += totalRev;
    this.totalPlatformFees += platformFee;
    this.totalMaterialAndWaste += materialAndWaste;
    this.cumOperatingProfit += dayOperatingProfit;
    this.cumAccountingProfit += dayAccountingProfit;

    this._monthAcc.cups += cupsSold;
    this._monthAcc.dineInCups += dineInCups;
    this._monthAcc.deliveryCups += deliveryCups;
    this._monthAcc.overflowCups += overflowCups;
    this._monthAcc.revenue += totalRev;
    this._monthAcc.platformFees += platformFee;
    this._monthAcc.materialAndWaste += materialAndWaste;
    this._monthAcc.cashInflow += dayCashIn;
    this._monthAcc.cashOutflow += dayCashOut;
    this._monthAcc.accrualOperatingProfit += dayOperatingProfit;
    this._monthAcc.accrualNetProfit += dayAccountingProfit;
    this._monthAcc.cashEnd = this.cash;
    this._monthAcc.pendingAtEnd = this.pendingReceivables;
    if (this.cash < this._monthAcc.minCashInMonth) {
      this._monthAcc.minCashInMonth = this.cash;
    }

    const liquidValue = this.cash + this.opening.rentDeposit + this.pendingReceivables;
    if (this.paybackDay === null && liquidValue >= p.startupCapital && this.day > 30) {
      this.paybackDay = this.day;
      this._pushEvent(monthIndex, "good", `第 ${monthIndex} 月现金+押金重回启动资金 ¥${p.startupCapital.toLocaleString()}，达成回本！`);
    }

    if (this.cash < 0) {
      let reason = `现金流持续失血，在${meta.short}击穿 ¥0 断链`;
      if (dayOfMonth === 1 && this._monthAcc.rentPaidCash >= p.monthlyRent * 3) {
        reason = `${meta.short} 季付房租一次性划走 ¥${this._monthAcc.rentPaidCash.toLocaleString()}，直接击穿现金储备`;
      } else if (dayOfMonth === DAYS_PER_MONTH) {
        reason = `${meta.short} 月底发薪+商水商电结算日，账上现金归零断链`;
      } else if (weatherKey === "storm") {
        reason = `${meta.short} 暴雨天客流腰斩+鲜奶损耗飙升，现金流撑不住断链`;
      }
      this._checkBankruptcy(monthIndex, reason);
    }

    let mood = "calm";
    if (this.bankrupt) mood = "bankrupt";
    else if (this.cash < 15000) mood = "danger";
    else if (overflowCups > 12) mood = "busy";
    else if (cupsSold >= this.unitEcon.trueBreakevenDaily) mood = "happy";
    else if (weatherKey === "storm" || weatherKey === "rain") mood = "gloomy";

    this.lastDayState = {
      day: this.day,
      monthIndex,
      dayOfMonth,
      monthShort: meta.short,
      season: meta.season,
      weather: weatherKey,
      weatherLabel: weather.label,
      cupsSold,
      dineInCups,
      deliveryCups,
      overflowCups,
      revenue: totalRev,
      cashDelta: netCashDelta,
      cashAfter: this.cash,
      mood,
      shockBanner,
    };

    this.dailyHistory.push({
      day: this.day,
      monthIndex,
      cash: Math.round(this.cash),
      cupsSold,
      weather: weatherKey,
    });

    if (dayOfMonth === DAYS_PER_MONTH || this.bankrupt) {
      const mRecord = { ...this._monthAcc };
      mRecord.avgDailyCups = Number((mRecord.cups / dayOfMonth).toFixed(1));
      this.monthlyHistory.push(mRecord);
    }

    return this.getSnapshot();
  }

  runDays(count) {
    for (let i = 0; i < count; i++) {
      if (this.day >= TOTAL_DAYS || this.bankrupt) break;
      this.stepDay();
    }
    return this.getSnapshot();
  }

  runFullYear() {
    return this.runDays(TOTAL_DAYS - this.day);
  }

  getSnapshot() {
    const p = this.params;
    const elapsedDays = Math.max(1, this.day);
    const avgDailyCups = this.day > 0 ? this.totalCups / this.day : 0;
    const netCashChangeSinceOpening = this.cash - this.opening.workingCashDay0;
    const paybackProgress = Math.max(
      0,
      Math.min(
        2,
        (this.cash + this.opening.rentDeposit + this.pendingReceivables) / p.startupCapital
      )
    );
    const estimatedPaybackMonths =
      !this.bankrupt && this.day >= 60 && this.cumOperatingProfit > 0
        ? Number(
            (
              (p.transferFee + p.renovationAndGear + INITIAL_STOCK_COST) /
              ((this.cumOperatingProfit / this.day) * DAYS_PER_MONTH)
            ).toFixed(1)
          )
        : null;

    let verdict = "等待开业";
    let verdictTone = "info";
    if (this.bankrupt) {
      verdict =
        this.bankruptMonth === 0
          ? "开业即破产（资金不足）"
          : `第 ${this.bankruptMonth} 个月断链倒闭`;
      verdictTone = "danger";
    } else if (this.day >= TOTAL_DAYS) {
      if (this.cumAccountingProfit > 0 && this.cash > this.opening.workingCashDay0) {
        verdict = `活过 12 个月 · 预计 ${estimatedPaybackMonths || "—"} 个月回本`;
        verdictTone = "good";
      } else if (this.cash > 20000) {
        verdict = "勉强活过 1 年 · 赚个辛苦钱";
        verdictTone = "warn";
      } else {
        verdict = "濒临断链 · 靠押金吊命";
        verdictTone = "danger";
      }
    } else if (this.day > 0) {
      if (this.cash < 15000) {
        verdict = "现金告急（不足 1.5 万）";
        verdictTone = "danger";
      } else if (avgDailyCups >= this.unitEcon.trueBreakevenDaily) {
        verdict = "站上回本线 · 稳步爬坡";
        verdictTone = "good";
      } else if (avgDailyCups >= this.unitEcon.cashBreakevenDaily) {
        verdict = "现金打平 · 尚未覆盖折旧";
        verdictTone = "warn";
      } else {
        verdict = "低于保命出杯线 · 持续失血";
        verdictTone = "warn";
      }
    }

    return {
      params: { ...p },
      opening: this.opening,
      unitEcon: this.unitEcon,
      day: this.day,
      totalDays: TOTAL_DAYS,
      finished: this.day >= TOTAL_DAYS || this.bankrupt,
      cash: this.cash,
      minCash: this.minCash,
      minCashDay: this.minCashDay,
      peakCash: this.peakCash,
      pendingReceivables: this.pendingReceivables,
      totalCups: this.totalCups,
      totalDineInCups: this.totalDineInCups,
      totalDeliveryCups: this.totalDeliveryCups,
      totalOverflowLostCups: this.totalOverflowLostCups,
      avgDailyCups,
      totalRevenue: this.totalRevenue,
      totalPlatformFees: this.totalPlatformFees,
      totalMaterialAndWaste: this.totalMaterialAndWaste,
      totalRentPaidCash: this.totalRentPaidCash,
      totalPayrollPaid: this.totalPayrollPaid,
      totalUtilitiesPaid: this.totalUtilitiesPaid,
      totalRepairShockCost: this.totalRepairShockCost,
      cumOperatingProfit: this.cumOperatingProfit,
      cumAccountingProfit: this.cumAccountingProfit,
      netCashChangeSinceOpening: netCashChangeSinceOpening,
      paybackProgress,
      paybackDay: this.paybackDay,
      estimatedPaybackMonths,
      bankrupt: this.bankrupt,
      bankruptDay: this.bankruptDay,
      bankruptMonth: this.bankruptMonth,
      bankruptReason: this.bankruptReason,
      verdict,
      verdictTone,
      activeShocks: { ...this.activeShocks },
      lastDayState: { ...this.lastDayState },
      monthlyHistory: this.monthlyHistory.slice(),
      dailyHistory: this.dailyHistory.slice(),
      eventLog: this.eventLog.slice(),
      elapsedDays,
    };
  }
}

export function runAllPresetsBenchmark(seedOverride = 202602) {
  const order = ["community_30w", "cbd_trap", "price_war_99", "solo_low_cost"];
  return order.map((key) => {
    const preset = PRESETS[key];
    const sim = new CafeSimulation({ ...preset.params, seed: seedOverride });
    const snap = sim.runFullYear();
    return {
      presetId: key,
      name: preset.shortName,
      fullName: preset.name,
      startupCapital: preset.params.startupCapital,
      workingCashDay0: snap.opening.workingCashDay0,
      cashBreakevenDaily: snap.unitEcon.cashBreakevenDaily,
      trueBreakevenDaily: snap.unitEcon.trueBreakevenDaily,
      avgDailyCups: Number(snap.avgDailyCups.toFixed(1)),
      totalCups: snap.totalCups,
      totalRevenue: Math.round(snap.totalRevenue),
      totalPlatformFees: Math.round(snap.totalPlatformFees),
      endCash: Math.round(snap.cash),
      minCash: Math.round(snap.minCash),
      cumOperatingProfit: Math.round(snap.cumOperatingProfit),
      cumAccountingProfit: Math.round(snap.cumAccountingProfit),
      survivedMonths: snap.bankrupt ? snap.bankruptMonth : 12,
      bankrupt: snap.bankrupt,
      bankruptDay: snap.bankruptDay,
      bankruptMonth: snap.bankruptMonth,
      bankruptReason: snap.bankruptReason,
      estimatedPaybackMonths: snap.estimatedPaybackMonths,
      verdict: snap.verdict,
      verdictTone: snap.verdictTone,
      monthlyEndCash: snap.monthlyHistory.map((m) => Math.round(m.cashEnd)),
    };
  });
}
