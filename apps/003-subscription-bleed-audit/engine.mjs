/**
 * 懒人手工 · #003 隐形自动续费“吸血”体检表 — 零 DOM 纯计算核心
 */

export const LEDGER_SCHEMA_VERSION = 'lazycraft-sub-ledger-v1';

export const CATEGORY_META = {
  video_music: { id: 'video_music', label: '影音娱乐', color: '#cf463e', soft: '#fde7e4' },
  cloud_storage: { id: 'cloud_storage', label: '网盘存储', color: '#5596c7', soft: '#e3f1fa' },
  ai_office: { id: 'ai_office', label: 'AI 与效率', color: '#3a8b5c', soft: '#dff3e4' },
  shopping_life: { id: 'shopping_life', label: '电商生活', color: '#cf7a1b', soft: '#fff0cb' },
  photo_learn: { id: 'photo_learn', label: '修图学习', color: '#8f5b38', soft: '#f3e8d2' },
  device_game: { id: 'device_game', label: '游戏设备', color: '#6b659e', soft: '#ecebf7' },
};

export const CHANNEL_CANCEL_HINTS = {
  微信免密: '微信 → 我 → 服务 → 钱包 → 支付设置 → 自动续费',
  支付宝免密: '支付宝 → 我的 → 设置(右上角) → 支付设置 → 免密支付/自动扣款',
  苹果订阅: 'iPhone 设置 → 顶部 Apple ID → 订阅 → 选对应 App 取消',
  银行卡代扣: '对应 App 账户账单页关闭续费，或手机银行锁停外币/小额免密',
};

export const CYCLE_LABELS = {
  weekly: '连续包周',
  monthly: '连续包月',
  quarterly: '连续包季',
  yearly: '连续包年',
};

/** 34 项国内常见自动续费订阅预设库（2026 年主流连续包月/季/年价位参考） */
export const SUBSCRIPTION_CATALOG = [
  { id: 'tencent_vip', name: '腾讯视频 VIP', category: 'video_music', cycle: 'monthly', price: 25, firstPeriodPrice: 12, channel: '微信免密', appleTaxDiff: 5, defaultUsesPerYear: 18, billingDay: 5, billingMonth: 1 },
  { id: 'iqiyi_vip', name: '爱奇艺黄金 VIP', category: 'video_music', cycle: 'monthly', price: 25, firstPeriodPrice: 9.9, channel: '支付宝免密', appleTaxDiff: 5, defaultUsesPerYear: 6, billingDay: 14, billingMonth: 1 },
  { id: 'youku_vip', name: '优酷 VIP', category: 'video_music', cycle: 'monthly', price: 25, firstPeriodPrice: 9, channel: '支付宝免密', appleTaxDiff: 5, defaultUsesPerYear: 3, billingDay: 22, billingMonth: 1 },
  { id: 'bilibili_vip', name: 'B 站大会员', category: 'video_music', cycle: 'monthly', price: 25, firstPeriodPrice: 15, channel: '苹果订阅', appleTaxDiff: 6, defaultUsesPerYear: 40, billingDay: 8, billingMonth: 1 },
  { id: 'mango_vip', name: '芒果 TV 会员', category: 'video_music', cycle: 'monthly', price: 22, firstPeriodPrice: 8, channel: '微信免密', appleTaxDiff: 4, defaultUsesPerYear: 4, billingDay: 19, billingMonth: 1 },
  { id: 'qq_music', name: 'QQ 音乐绿钻', category: 'video_music', cycle: 'monthly', price: 18, firstPeriodPrice: 8, channel: '微信免密', appleTaxDiff: 3, defaultUsesPerYear: 220, billingDay: 3, billingMonth: 1 },
  { id: 'netease_music', name: '网易云黑胶 VIP', category: 'video_music', cycle: 'monthly', price: 18, firstPeriodPrice: 5, channel: '支付宝免密', appleTaxDiff: 3, defaultUsesPerYear: 35, billingDay: 27, billingMonth: 1 },

  { id: 'baidu_svip', name: '百度网盘 SVIP', category: 'cloud_storage', cycle: 'monthly', price: 30, firstPeriodPrice: 18, channel: '苹果订阅', appleTaxDiff: 8, defaultUsesPerYear: 10, billingDay: 31, billingMonth: 1 },
  { id: 'quark_svip', name: '夸克网盘 SVIP', category: 'cloud_storage', cycle: 'monthly', price: 20, firstPeriodPrice: 9.9, channel: '支付宝免密', appleTaxDiff: 4, defaultUsesPerYear: 5, billingDay: 12, billingMonth: 1 },
  { id: 'aliyun_drive', name: '阿里云盘超级会员', category: 'cloud_storage', cycle: 'monthly', price: 25, firstPeriodPrice: 12, channel: '支付宝免密', appleTaxDiff: 5, defaultUsesPerYear: 6, billingDay: 18, billingMonth: 1 },
  { id: 'icloud_200', name: 'iCloud+ 200GB', category: 'cloud_storage', cycle: 'monthly', price: 21, firstPeriodPrice: null, channel: '苹果订阅', appleTaxDiff: 0, defaultUsesPerYear: 365, billingDay: 11, billingMonth: 1 },
  { id: 'icloud_2t', name: 'iCloud+ 2TB', category: 'cloud_storage', cycle: 'monthly', price: 68, firstPeriodPrice: null, channel: '苹果订阅', appleTaxDiff: 0, defaultUsesPerYear: 365, billingDay: 11, billingMonth: 1 },

  { id: 'chatgpt_plus', name: 'ChatGPT Plus', category: 'ai_office', cycle: 'monthly', price: 145, firstPeriodPrice: null, channel: '银行卡代扣', appleTaxDiff: 0, defaultUsesPerYear: 260, billingDay: 16, billingMonth: 1 },
  { id: 'claude_pro', name: 'Claude Pro', category: 'ai_office', cycle: 'monthly', price: 145, firstPeriodPrice: null, channel: '银行卡代扣', appleTaxDiff: 0, defaultUsesPerYear: 180, billingDay: 24, billingMonth: 1 },
  { id: 'cursor_pro', name: 'Cursor Pro', category: 'ai_office', cycle: 'monthly', price: 145, firstPeriodPrice: null, channel: '银行卡代扣', appleTaxDiff: 0, defaultUsesPerYear: 210, billingDay: 6, billingMonth: 1 },
  { id: 'wps_svip', name: 'WPS 超级会员', category: 'ai_office', cycle: 'monthly', price: 25, firstPeriodPrice: 9.9, channel: '微信免密', appleTaxDiff: 5, defaultUsesPerYear: 14, billingDay: 28, billingMonth: 1 },
  { id: 'jianying_vip', name: '剪映 VIP', category: 'ai_office', cycle: 'monthly', price: 39, firstPeriodPrice: 12, channel: '苹果订阅', appleTaxDiff: 9, defaultUsesPerYear: 5, billingDay: 30, billingMonth: 1 },
  { id: 'camscanner', name: '扫描全能王高级版', category: 'ai_office', cycle: 'yearly', price: 168, firstPeriodPrice: null, channel: '苹果订阅', appleTaxDiff: 30, defaultUsesPerYear: 4, billingDay: 15, billingMonth: 3 },
  { id: 'notion_plus', name: 'Notion / 印象笔记会员', category: 'ai_office', cycle: 'yearly', price: 218, firstPeriodPrice: null, channel: '支付宝免密', appleTaxDiff: 0, defaultUsesPerYear: 24, billingDay: 9, billingMonth: 6 },

  { id: 'taobao_88vip', name: '淘宝 88VIP', category: 'shopping_life', cycle: 'yearly', price: 88, firstPeriodPrice: null, channel: '支付宝免密', appleTaxDiff: 0, defaultUsesPerYear: 110, billingDay: 11, billingMonth: 11 },
  { id: 'jd_plus', name: '京东 PLUS 会员', category: 'shopping_life', cycle: 'yearly', price: 99, firstPeriodPrice: null, channel: '微信免密', appleTaxDiff: 0, defaultUsesPerYear: 65, billingDay: 18, billingMonth: 6 },
  { id: 'meituan_vip', name: '美团神会员', category: 'shopping_life', cycle: 'monthly', price: 15, firstPeriodPrice: 4.9, channel: '微信免密', appleTaxDiff: 0, defaultUsesPerYear: 80, billingDay: 2, billingMonth: 1 },
  { id: 'eleme_vip', name: '饿了么吃货卡', category: 'shopping_life', cycle: 'monthly', price: 15, firstPeriodPrice: 5, channel: '支付宝免密', appleTaxDiff: 0, defaultUsesPerYear: 12, billingDay: 20, billingMonth: 1 },
  { id: 'hema_x', name: '盒马 X 会员', category: 'shopping_life', cycle: 'yearly', price: 258, firstPeriodPrice: null, channel: '支付宝免密', appleTaxDiff: 0, defaultUsesPerYear: 28, billingDay: 10, billingMonth: 1 },
  { id: 'sams_club', name: '山姆普通会员', category: 'shopping_life', cycle: 'yearly', price: 260, firstPeriodPrice: null, channel: '微信免密', appleTaxDiff: 0, defaultUsesPerYear: 18, billingDay: 1, billingMonth: 10 },

  { id: 'xingtu_vip', name: '醒图 / 美图 VIP', category: 'photo_learn', cycle: 'monthly', price: 28, firstPeriodPrice: 1, channel: '苹果订阅', appleTaxDiff: 6, defaultUsesPerYear: 3, billingDay: 29, billingMonth: 1 },
  { id: 'weread_vip', name: '微信读书无限卡', category: 'photo_learn', cycle: 'monthly', price: 19, firstPeriodPrice: 9, channel: '微信免密', appleTaxDiff: 6, defaultUsesPerYear: 45, billingDay: 7, billingMonth: 1 },
  { id: 'dedao_ebook', name: '得到电子书会员', category: 'photo_learn', cycle: 'yearly', price: 148, firstPeriodPrice: null, channel: '微信免密', appleTaxDiff: 20, defaultUsesPerYear: 8, billingDay: 21, billingMonth: 4 },
  { id: 'duolingo_super', name: '多邻国 Super', category: 'photo_learn', cycle: 'yearly', price: 298, firstPeriodPrice: null, channel: '苹果订阅', appleTaxDiff: 0, defaultUsesPerYear: 15, billingDay: 4, billingMonth: 9 },
  { id: 'keep_vip', name: 'Keep 会员', category: 'photo_learn', cycle: 'monthly', price: 19, firstPeriodPrice: 6, channel: '微信免密', appleTaxDiff: 4, defaultUsesPerYear: 2, billingDay: 25, billingMonth: 1 },

  { id: 'applecare_plus', name: 'AppleCare+ 碎屏险', category: 'device_game', cycle: 'monthly', price: 58, firstPeriodPrice: null, channel: '苹果订阅', appleTaxDiff: 0, defaultUsesPerYear: 1, billingDay: 17, billingMonth: 1 },
  { id: 'xbox_gp', name: 'Xbox Game Pass / PS+', category: 'device_game', cycle: 'quarterly', price: 148, firstPeriodPrice: null, channel: '银行卡代扣', appleTaxDiff: 0, defaultUsesPerYear: 30, billingDay: 13, billingMonth: 2 },
  { id: 'switch_online', name: 'Switch Online 会员', category: 'device_game', cycle: 'yearly', price: 120, firstPeriodPrice: null, channel: '银行卡代扣', appleTaxDiff: 0, defaultUsesPerYear: 20, billingDay: 26, billingMonth: 8 },
  { id: 'pdf_tool_week', name: '某扫描/PDF 连续包周', category: 'ai_office', cycle: 'weekly', price: 18, firstPeriodPrice: 1, channel: '苹果订阅', appleTaxDiff: 0, defaultUsesPerYear: 2, billingDay: 5, billingMonth: 1 },
];

export const CATALOG_MAP = Object.fromEntries(SUBSCRIPTION_CATALOG.map((item) => [item.id, item]));

export const EQUIVALENT_BENCHMARKS = [
  { id: 'coffee', name: '瑞幸生椰拿铁', unit: '杯', unitPrice: 15 },
  { id: 'hotpot', name: '双人川味火锅', unit: '顿', unitPrice: 240 },
  { id: 'airpods', name: '降噪无线耳机', unit: '副', unitPrice: 1299 },
  { id: 'japan_flight', name: '往返日本机票', unit: '张', unitPrice: 2800 },
  { id: 'mac_mini', name: 'Mac mini M4', unit: '台', unitPrice: 4499 },
  { id: 'iphone', name: '新款旗舰手机', unit: '台', unitPrice: 5999 },
];

export const PERSONA_PRESETS = {
  default_worker: {
    id: 'default_worker',
    name: '打工人标准账单',
    tagline: '每月看着都是十几二十块的小钱：影音+网盘+剪辑+修图+电商凑满 14 项，年底一加悄悄流走 ¥3,595',
    items: [
      { id: 'tencent_vip', usesPerYear: 18, cut: false },
      { id: 'iqiyi_vip', usesPerYear: 3, cut: false },
      { id: 'bilibili_vip', usesPerYear: 48, cut: false },
      { id: 'qq_music', usesPerYear: 240, cut: false },
      { id: 'baidu_svip', usesPerYear: 6, cut: false },
      { id: 'icloud_200', usesPerYear: 365, cut: false },
      { id: 'wps_svip', usesPerYear: 8, cut: false },
      { id: 'jianying_vip', usesPerYear: 3, cut: false },
      { id: 'xingtu_vip', usesPerYear: 2, cut: false },
      { id: 'keep_vip', usesPerYear: 2, cut: false },
      { id: 'camscanner', usesPerYear: 2, cut: false },
      { id: 'meituan_vip', usesPerYear: 90, cut: false },
      { id: 'taobao_88vip', usesPerYear: 120, cut: false },
      { id: 'jd_plus', usesPerYear: 50, cut: false },
    ],
  },
  ai_heavy: {
    id: 'ai_heavy',
    name: 'AI 效率重度党',
    tagline: '三大海外 AI 工具全开 + 2TB 云盘 + 连续包周暗坑，一年悄无声息扣走 ¥8,468.57',
    items: [
      { id: 'chatgpt_plus', usesPerYear: 260, cut: false },
      { id: 'claude_pro', usesPerYear: 160, cut: false },
      { id: 'cursor_pro', usesPerYear: 220, cut: false },
      { id: 'icloud_2t', usesPerYear: 365, cut: false },
      { id: 'baidu_svip', usesPerYear: 5, cut: false },
      { id: 'wps_svip', usesPerYear: 10, cut: false },
      { id: 'notion_plus', usesPerYear: 12, cut: false },
      { id: 'pdf_tool_week', usesPerYear: 2, cut: false },
      { id: 'bilibili_vip', usesPerYear: 40, cut: false },
      { id: 'weread_vip', usesPerYear: 30, cut: false },
      { id: 'taobao_88vip', usesPerYear: 80, cut: false },
    ],
  },
  video_hoarder: {
    id: 'video_hoarder',
    name: '追剧追综全家桶',
    tagline: '每追一部剧开一个首月 9.9 元连续包月，剧追完了免密扣费还在默默吸血一整年',
    items: [
      { id: 'tencent_vip', usesPerYear: 16, cut: false },
      { id: 'iqiyi_vip', usesPerYear: 4, cut: false },
      { id: 'youku_vip', usesPerYear: 2, cut: false },
      { id: 'mango_vip', usesPerYear: 3, cut: false },
      { id: 'bilibili_vip', usesPerYear: 35, cut: false },
      { id: 'qq_music', usesPerYear: 180, cut: false },
      { id: 'netease_music', usesPerYear: 8, cut: false },
      { id: 'baidu_svip', usesPerYear: 6, cut: false },
      { id: 'quark_svip', usesPerYear: 3, cut: false },
      { id: 'xingtu_vip', usesPerYear: 2, cut: false },
      { id: 'jianying_vip', usesPerYear: 3, cut: false },
      { id: 'meituan_vip', usesPerYear: 70, cut: false },
      { id: 'eleme_vip', usesPerYear: 5, cut: false },
    ],
  },
  minimal_clean: {
    id: 'minimal_clean',
    name: '断舍离清醒版',
    tagline: '只保留每天高频刚需的 3 项核心会员，其余临时需要按单次拼单或即开即关',
    items: [
      { id: 'qq_music', usesPerYear: 260, cut: false },
      { id: 'icloud_200', usesPerYear: 365, cut: false },
      { id: 'taobao_88vip', usesPerYear: 120, cut: false },
    ],
  },
};

export function round2(v) {
  return Math.round((Number(v) + Number.EPSILON) * 100) / 100;
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

export function clampBillingDay(year, month, billingDay) {
  const maxDay = daysInMonth(year, month);
  const raw = Math.max(1, Math.min(31, Math.round(Number(billingDay) || 1)));
  return Math.min(raw, maxDay);
}

export function annualizeCost(price, cycle) {
  const p = Math.max(0, Number(price) || 0);
  switch (cycle) {
    case 'weekly':
      return round2((p * 365) / 7);
    case 'monthly':
      return round2(p * 12);
    case 'quarterly':
      return round2(p * 4);
    case 'yearly':
      return round2(p);
    default:
      return round2(p * 12);
  }
}

export function monthlyEquivalent(price, cycle) {
  return round2(annualizeCost(price, cycle) / 12);
}

export function createSubscriptionItem(raw) {
  const preset = raw.id && CATALOG_MAP[raw.id] ? CATALOG_MAP[raw.id] : null;
  const base = preset ? { ...preset } : {};
  const id = String(raw.id || `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const cycle = CYCLE_LABELS[raw.cycle || base.cycle] ? (raw.cycle || base.cycle) : 'monthly';
  const category = CATEGORY_META[raw.category || base.category] ? (raw.category || base.category) : 'ai_office';
  const channel = CHANNEL_CANCEL_HINTS[raw.channel || base.channel] ? (raw.channel || base.channel) : '微信免密';
  const price = Math.max(0, Number(raw.price ?? base.price ?? 15));
  const usesPerYear = Math.max(0, Math.round(Number(raw.usesPerYear ?? base.defaultUsesPerYear ?? 12)));
  const billingDay = Math.max(1, Math.min(31, Math.round(Number(raw.billingDay ?? base.billingDay ?? 10))));
  const billingMonth = Math.max(1, Math.min(12, Math.round(Number(raw.billingMonth ?? base.billingMonth ?? 1))));
  const appleTaxDiff = Math.max(0, Number(raw.appleTaxDiff ?? base.appleTaxDiff ?? 0));
  const firstPeriodPrice =
    raw.firstPeriodPrice !== undefined
      ? raw.firstPeriodPrice
      : base.firstPeriodPrice !== undefined
      ? base.firstPeriodPrice
      : null;

  return {
    id,
    name: String(raw.name || base.name || '自定义订阅').trim(),
    category,
    cycle,
    price: round2(price),
    firstPeriodPrice: firstPeriodPrice === null ? null : round2(Math.max(0, Number(firstPeriodPrice))),
    channel,
    appleTaxDiff: round2(appleTaxDiff),
    usesPerYear,
    billingDay,
    billingMonth,
    cut: Boolean(raw.cut),
  };
}

export function buildPresetLedger(presetId) {
  const preset = PERSONA_PRESETS[presetId] || PERSONA_PRESETS.default_worker;
  return preset.items.map((entry) => createSubscriptionItem(entry));
}

export function auditSubscription(item) {
  const annualCost = annualizeCost(item.price, item.cycle);
  const monthlyAvg = round2(annualCost / 12);
  const uses = Math.max(0, Math.round(Number(item.usesPerYear) || 0));
  const costPerUse = uses > 0 ? round2(annualCost / uses) : Infinity;

  let appleTaxAnnual = 0;
  if (item.channel === '苹果订阅' && item.appleTaxDiff > 0) {
    appleTaxAnnual = annualizeCost(item.appleTaxDiff, item.cycle);
  }

  let level = 'worth';
  let levelLabel = '高频刚需';
  let reason = `每次仅 ¥${costPerUse.toFixed(1)}，物有所值`;

  if (uses === 0) {
    level = 'zombie';
    levelLabel = '僵尸吸血';
    reason = '全年 0 次打开，100% 白送钱';
  } else if (uses <= 4 || costPerUse >= 40) {
    level = 'zombie';
    levelLabel = '僵尸吸血';
    reason = `年仅用 ${uses} 次，单次高达 ¥${costPerUse.toFixed(0)}`;
  } else if (costPerUse >= 15 || (annualCost >= 1000 && uses < 80)) {
    level = 'bleed';
    levelLabel = '重度流血';
    reason = `单次成本 ¥${costPerUse.toFixed(1)}，建议改按需单开`;
  } else if (costPerUse >= 5) {
    level = 'watch';
    levelLabel = '中度可省';
    reason = `单次约 ¥${costPerUse.toFixed(1)}，可降级或拼车`;
  }

  const baitMultiplier =
    item.firstPeriodPrice && item.firstPeriodPrice > 0 && item.price > item.firstPeriodPrice
      ? round2(item.price / item.firstPeriodPrice)
      : null;

  return {
    ...item,
    annualCost,
    monthlyAvg,
    costPerUse,
    appleTaxAnnual,
    level,
    levelLabel,
    reason,
    baitMultiplier,
    cancelHint: CHANNEL_CANCEL_HINTS[item.channel] || CHANNEL_CANCEL_HINTS['微信免密'],
  };
}

export function build12MonthCalendar(auditedItems, startYear = 2027, startMonth = 1, includeCut = false) {
  const months = [];
  const dayHeatmap = new Array(32).fill(0);
  const dayCounts = new Array(32).fill(0);
  const events = [];

  for (let offset = 0; offset < 12; offset += 1) {
    const absMonth = startMonth - 1 + offset;
    const year = startYear + Math.floor(absMonth / 12);
    const month = (absMonth % 12) + 1;
    const dim = daysInMonth(year, month);
    months.push({
      index: offset,
      year,
      month,
      label: `${month}月`,
      daysInMonth: dim,
      total: 0,
      count: 0,
      events: [],
    });
  }

  const activeItems = includeCut ? auditedItems : auditedItems.filter((it) => !it.cut);

  for (const item of activeItems) {
    if (item.cycle === 'weekly') {
      const startDay = clampBillingDay(startYear, startMonth, item.billingDay);
      let cursorOffset = 0;
      let cursorDay = startDay;
      while (cursorOffset < 12) {
        const mObj = months[cursorOffset];
        if (cursorDay <= mObj.daysInMonth) {
          const ev = {
            year: mObj.year,
            month: mObj.month,
            day: cursorDay,
            itemId: item.id,
            name: item.name,
            amount: item.price,
            channel: item.channel,
            cycle: item.cycle,
            clamped: false,
          };
          mObj.events.push(ev);
          mObj.total = round2(mObj.total + item.price);
          mObj.count += 1;
          dayHeatmap[cursorDay] = round2(dayHeatmap[cursorDay] + item.price);
          dayCounts[cursorDay] += 1;
          events.push(ev);
          cursorDay += 7;
        } else {
          cursorDay -= mObj.daysInMonth;
          cursorOffset += 1;
        }
      }
      continue;
    }

    for (let offset = 0; offset < 12; offset += 1) {
      const mObj = months[offset];
      let shouldBill = false;
      if (item.cycle === 'monthly') {
        shouldBill = true;
      } else if (item.cycle === 'quarterly') {
        const diff = (mObj.month - item.billingMonth + 12) % 12;
        shouldBill = diff % 3 === 0;
      } else if (item.cycle === 'yearly') {
        shouldBill = mObj.month === item.billingMonth;
      }

      if (shouldBill) {
        const clampedDay = clampBillingDay(mObj.year, mObj.month, item.billingDay);
        const ev = {
          year: mObj.year,
          month: mObj.month,
          day: clampedDay,
          itemId: item.id,
          name: item.name,
          amount: item.price,
          channel: item.channel,
          cycle: item.cycle,
          clamped: clampedDay !== item.billingDay,
        };
        mObj.events.push(ev);
        mObj.total = round2(mObj.total + item.price);
        mObj.count += 1;
        dayHeatmap[clampedDay] = round2(dayHeatmap[clampedDay] + item.price);
        dayCounts[clampedDay] += 1;
        events.push(ev);
      }
    }
  }

  let peakMonth = months[0];
  let totalScheduled12m = 0;
  for (const m of months) {
    totalScheduled12m = round2(totalScheduled12m + m.total);
    if (m.total > peakMonth.total) peakMonth = m;
  }

  let peakDay = 1;
  for (let d = 2; d <= 31; d += 1) {
    if (dayHeatmap[d] > dayHeatmap[peakDay]) peakDay = d;
  }

  return {
    startYear,
    startMonth,
    months,
    events,
    dayHeatmap,
    dayCounts,
    totalScheduled12m,
    peakMonth: {
      label: peakMonth.label,
      year: peakMonth.year,
      month: peakMonth.month,
      total: peakMonth.total,
      count: peakMonth.count,
    },
    peakDay: {
      day: peakDay,
      total: dayHeatmap[peakDay],
      count: dayCounts[peakDay],
    },
  };
}

export function computeOpportunityCost(monthlyTotals12, years = 5, annualReturnPct = 3.0) {
  const rMonth = Math.max(0, Number(annualReturnPct) || 0) / 100 / 12;
  const totalMonths = Math.max(1, Math.round(years * 12));
  let principal = 0;
  let futureValue = 0;

  for (let m = 0; m < totalMonths; m += 1) {
    const cf = Math.max(0, Number(monthlyTotals12[m % 12]) || 0);
    principal += cf;
    const monthsCompounded = totalMonths - 1 - m;
    futureValue += cf * Math.pow(1 + rMonth, monthsCompounded);
  }

  principal = round2(principal);
  futureValue = round2(futureValue);
  const interest = round2(Math.max(0, futureValue - principal));

  return {
    years,
    annualReturnPct: round2(annualReturnPct),
    principal,
    futureValue,
    interest,
  };
}

export function buildEquivalents(amountRmb) {
  const val = Math.max(0, Number(amountRmb) || 0);
  return EQUIVALENT_BENCHMARKS.map((b) => ({
    ...b,
    count: round2(val / b.unitPrice),
    display:
      val / b.unitPrice >= 10
        ? `${Math.round(val / b.unitPrice)} ${b.unit}`
        : `${(val / b.unitPrice).toFixed(1)} ${b.unit}`,
  }));
}

export function evaluateLedger(rawItems, options = {}) {
  const startYear = options.startYear || 2027;
  const startMonth = options.startMonth || 1;
  const annualReturnPct = options.annualReturnPct ?? 3.0;

  const audited = rawItems.map((raw) => auditSubscription(createSubscriptionItem(raw)));
  const active = audited.filter((it) => !it.cut);
  const cutItems = audited.filter((it) => it.cut);

  const grossAnnual = round2(audited.reduce((s, it) => s + it.annualCost, 0));
  const activeAnnual = round2(active.reduce((s, it) => s + it.annualCost, 0));
  const savedAnnual = round2(Math.max(0, grossAnnual - activeAnnual));

  const activeMonthlyAvg = round2(activeAnnual / 12);
  const grossMonthlyAvg = round2(grossAnnual / 12);
  const savedMonthlyAvg = round2(savedAnnual / 12);

  const activeAppleTaxAnnual = round2(active.reduce((s, it) => s + it.appleTaxAnnual, 0));
  const zombiesActive = active.filter((it) => it.level === 'zombie');
  const bleedActive = active.filter((it) => it.level === 'bleed');
  const zombieAnnualBleed = round2(zombiesActive.reduce((s, it) => s + it.annualCost, 0));
  const zombieAndBleedAnnual = round2(
    [...zombiesActive, ...bleedActive].reduce((s, it) => s + it.annualCost, 0)
  );

  const byCategory = {};
  const byChannel = {};
  for (const it of active) {
    byCategory[it.category] = round2((byCategory[it.category] || 0) + it.annualCost);
    byChannel[it.channel] = round2((byChannel[it.channel] || 0) + it.annualCost);
  }

  const calendarActive = build12MonthCalendar(audited, startYear, startMonth, false);
  const calendarGross = build12MonthCalendar(audited, startYear, startMonth, true);

  const monthlyActiveArr = calendarActive.months.map((m) => m.total);
  const monthlyGrossArr = calendarGross.months.map((m) => m.total);
  const monthlySavedArr = monthlyGrossArr.map((g, i) => round2(Math.max(0, g - monthlyActiveArr[i])));

  const opp5yActive = computeOpportunityCost(monthlyActiveArr, 5, annualReturnPct);
  const opp10yActive = computeOpportunityCost(monthlyActiveArr, 10, annualReturnPct);
  const opp5yGross = computeOpportunityCost(monthlyGrossArr, 5, annualReturnPct);
  const opp5ySaved = computeOpportunityCost(monthlySavedArr, 5, annualReturnPct);

  const worstVampire =
    [...active].sort((a, b) => {
      if (a.costPerUse === b.costPerUse) return b.annualCost - a.annualCost;
      return b.costPerUse - a.costPerUse;
    })[0] || null;

  const zombieShare = activeAnnual > 0 ? zombieAndBleedAnnual / activeAnnual : 0;
  const rawScore = 100 - zombieShare * 58 - Math.min(32, activeAnnual / 220);
  const healthScore = Math.max(8, Math.min(100, Math.round(rawScore)));

  let verdict = '荷包清爽 · 几乎零浪费';
  let verdictTone = 'good';
  if (zombiesActive.length >= 3 || activeAnnual >= 4500) {
    verdict = `重度失血 · 藏着 ${zombiesActive.length} 个僵尸会员`;
    verdictTone = 'danger';
  } else if (zombiesActive.length >= 1 || bleedActive.length >= 2 || activeAnnual >= 2200) {
    verdict = `轻度漏水 · 可立即砍掉 ${zombiesActive.length + bleedActive.length} 项止血`;
    verdictTone = 'warn';
  }

  return {
    items: audited,
    activeCount: active.length,
    cutCount: cutItems.length,
    grossAnnual,
    activeAnnual,
    savedAnnual,
    grossMonthlyAvg,
    activeMonthlyAvg,
    savedMonthlyAvg,
    activeAppleTaxAnnual,
    zombieCount: zombiesActive.length,
    bleedCount: bleedActive.length,
    zombieAnnualBleed,
    zombieAndBleedAnnual,
    zombieShare: round2(zombieShare * 100),
    worstVampire,
    byCategory,
    byChannel,
    calendar: calendarActive,
    calendarGross,
    opp5yActive,
    opp10yActive,
    opp5yGross,
    opp5ySaved,
    equivalentsActive: buildEquivalents(activeAnnual),
    equivalentsSaved: buildEquivalents(savedAnnual),
    equivalentsOpp5y: buildEquivalents(opp5yActive.futureValue),
    healthScore,
    verdict,
    verdictTone,
  };
}

export function markZombiesCut(rawItems, includeBleed = false) {
  return rawItems.map((raw) => {
    const item = createSubscriptionItem(raw);
    const audited = auditSubscription(item);
    const shouldCut = audited.level === 'zombie' || (includeBleed && audited.level === 'bleed');
    return shouldCut ? { ...item, cut: true } : item;
  });
}

export function serializeLedger(items, meta = {}) {
  return JSON.stringify(
    {
      schema: LEDGER_SCHEMA_VERSION,
      exportedAt: meta.exportedAt || new Date().toISOString(),
      annualReturnPct: Number(meta.annualReturnPct ?? 3.0),
      items: items.map((raw) => createSubscriptionItem(raw)),
    },
    null,
    2
  );
}

export function parseLedger(jsonText) {
  let obj;
  try {
    obj = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  } catch {
    throw new Error('JSON 格式损坏，无法解析账本文件');
  }
  if (!obj || typeof obj !== 'object') {
    throw new Error('账本内容必须是有效的 JSON 对象');
  }
  if (obj.schema !== LEDGER_SCHEMA_VERSION) {
    throw new Error(`不支持的账本版本：${String(obj.schema || '未知')}`);
  }
  if (!Array.isArray(obj.items)) {
    throw new Error('账本缺少 items 订阅数组');
  }
  return {
    schema: obj.schema,
    exportedAt: String(obj.exportedAt || ''),
    annualReturnPct: Math.max(0, Math.min(15, Number(obj.annualReturnPct ?? 3.0))),
    items: obj.items.map((it) => createSubscriptionItem(it)),
  };
}
