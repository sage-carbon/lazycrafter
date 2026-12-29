/**
 * 懒人手工 · #005 报销电子发票本地极速拼版与自动核对台
 * 零 DOM 纯计算内核：中国发票文本解析、GB 32100 税号校验、白边检测、A4 毫米/点位拼版求解与报销雷区审计。
 */

export const MM_TO_PT = 72 / 25.4;

export const A4_MM = {
  portrait: { w: 210, h: 297 },
  landscape: { w: 297, h: 210 },
};

export const LAYOUT_PRESETS = {
  '2up': { id: '2up', label: 'A4 二合一（1×2）', cols: 1, rows: 2, defaultOrientation: 'portrait' },
  '4up': { id: '4up', label: 'A4 四合一（2×2）', cols: 2, rows: 2, defaultOrientation: 'landscape' },
  '3up': { id: '3up', label: 'A4 三连排（1×3）', cols: 1, rows: 3, defaultOrientation: 'portrait' },
  '1up': { id: '1up', label: '一票一页（1×1）', cols: 1, rows: 1, defaultOrientation: 'landscape' },
};

export const CATEGORY_META = {
  transport: { id: 'transport', label: '交通出行', color: '#3a8b5c', soft: '#dff3e4' },
  hotel: { id: 'hotel', label: '差旅住宿', color: '#5596c7', soft: '#e3f1fa' },
  dining: { id: 'dining', label: '餐饮招待', color: '#cf7a1b', soft: '#fff0cb' },
  office: { id: 'office', label: '办公耗材', color: '#8f5b38', soft: '#f3e8d2' },
  other: { id: 'other', label: '其他费用', color: '#765c47', soft: '#efe5d6' },
};

const USCC_CHARS = '0123456789ABCDEFGHJKLMNPQRTUWXY';
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];

export function computeUsccCheckChar(prefix17) {
  const clean = String(prefix17 || '').trim().toUpperCase();
  if (clean.length !== 17) return null;
  let sum = 0;
  for (let i = 0; i < 17; i += 1) {
    const idx = USCC_CHARS.indexOf(clean[i]);
    if (idx < 0) return null;
    sum += idx * USCC_WEIGHTS[i];
  }
  const checkIdx = (31 - (sum % 31)) % 31;
  return USCC_CHARS[checkIdx];
}

export function validateUnifiedSocialCreditCode(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (clean.length !== 18) return { valid: false, reason: '长度非18位' };
  const expected = computeUsccCheckChar(clean.slice(0, 17));
  if (!expected) return { valid: false, reason: '含非法字符' };
  if (clean[17] !== expected) {
    return { valid: false, reason: `校验位应为 ${expected}` };
  }
  return { valid: true, reason: 'OK' };
}

export const DEFAULT_COMPANY_PROFILE = {
  buyerName: '上海星露手作科技有限公司',
  buyerTaxId: `91310115MA1K8X923${computeUsccCheckChar('91310115MA1K8X923')}`,
  referenceDate: '2026-12-30',
  maxInvoiceAgeDays: 90,
  disallowCrossYear: true,
};

export function toCents(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function centsToYuan(cents) {
  return Number(((cents || 0) / 100).toFixed(2));
}

export function formatYuan(amount) {
  const n = Number(amount) || 0;
  return `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function inferCategory(text) {
  const s = String(text || '');
  if (/(高铁|铁路|12306|滴滴|出租|出行|客运|网约车|地铁|航空|机票|加油|通行费|ETC)/i.test(s)) return 'transport';
  if (/(酒店|宾馆|住宿|旅馆|民宿|全季|亚朵|汉庭|希尔顿|万豪)/i.test(s)) return 'hotel';
  if (/(餐饮|饭店|咖啡|茶饮|星巴克|瑞幸|楼外楼|美食|火锅|食堂|外卖)/i.test(s)) return 'dining';
  if (/(文具|办公|耗材|打印|得力|京东|电脑|配件|快递|顺丰|图书|软件|云服务)/i.test(s)) return 'office';
  return 'other';
}

export function normalizeInvoiceKey(item) {
  const num = String(item?.invoiceNumber || '').replace(/\D+/g, '');
  const code = String(item?.invoiceCode || '').replace(/\D+/g, '');
  if (num.length >= 20) return `SD:${num.slice(0, 20)}`;
  if (code.length >= 10 && num.length >= 8) return `VAT:${code}-${num}`;
  if (num.length >= 8) return `NUM:${num}`;
  return '';
}

function parseAmountCandidate(raw) {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[,，\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : 0;
}

export function parseChineseInvoiceText(rawText, filename = '') {
  const text = String(rawText || '').replace(/\u3000/g, ' ').replace(/\r/g, '\n');
  const flat = text.replace(/\s+/g, ' ');

  // 1. 发票号码（优先匹配20位数电票号码，再匹配老版12位代码+8位号码）
  let invoiceCode = '';
  let invoiceNumber = '';
  const sdMatch = flat.match(/(?:发票号码|票号)\s*[:：]?\s*(\d{20})/) || flat.match(/\b(2[0-9]{19})\b/);
  if (sdMatch) {
    invoiceNumber = sdMatch[1];
  } else {
    const codeMatch = flat.match(/发票代码\s*[:：]?\s*(\d{10,12})/);
    const numMatch = flat.match(/发票号码\s*[:：]?\s*(\d{8})/);
    if (codeMatch) invoiceCode = codeMatch[1];
    if (numMatch) invoiceNumber = numMatch[1];
  }

  // 2. 开票日期
  let issueDate = '';
  const cnDate = flat.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  const isoDate = flat.match(/(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (cnDate) {
    issueDate = `${cnDate[1]}-${cnDate[2].padStart(2, '0')}-${cnDate[3].padStart(2, '0')}`;
  } else if (isoDate) {
    issueDate = `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}`;
  }

  // 3. 发票类型与可抵扣属性
  const isSpecialVat = /专用发票|增值税专票|铁路电子客票|航空运输电子客票/.test(flat);
  const invoiceType = /铁路电子客票/.test(flat)
    ? '铁路电子客票'
    : isSpecialVat
      ? '电子发票（增值税专用发票）'
      : '电子发票（普通发票）';

  // 4. 价税合计金额与税额
  let amount = 0;
  const totalMatches = [
    flat.match(/(?:小写|价税合计)[^0-9¥￥]{0,16}[¥￥]\s*([0-9][0-9,，]*\.\d{2})/),
    flat.match(/(?:小写|价税合计)[^0-9]{0,12}([0-9][0-9,，]*\.\d{2})/),
    flat.match(/票价\s*[:：]?\s*[¥￥]?\s*([0-9][0-9,，]*\.\d{2})/),
  ];
  for (const m of totalMatches) {
    if (m && m[1]) {
      amount = parseAmountCandidate(m[1]);
      break;
    }
  }
  if (amount <= 0) {
    const yenAll = [...flat.matchAll(/[¥￥]\s*([0-9][0-9,，]*\.\d{2})/g)].map((m) => parseAmountCandidate(m[1]));
    if (yenAll.length > 0) amount = Math.max(...yenAll);
  }

  let tax = 0;
  const taxMatch = flat.match(/(?:合\s*计[^0-9¥￥]{0,30}[¥￥]?\s*[0-9,]+\.\d{2}\s+[¥￥]?\s*([0-9,]+\.\d{2}))|(?:税\s*额\s*[:：]?\s*[¥￥]?\s*([0-9,]+\.\d{2}))/);
  if (taxMatch) {
    tax = parseAmountCandidate(taxMatch[1] || taxMatch[2]);
    if (tax >= amount && amount > 0) tax = 0;
  }

  // 5. 购买方名称与统一社会信用代码（18位）
  let buyerName = '';
  const buyerMatch = flat.match(/购(?:买方|方)[^名\n]{0,8}名\s*称\s*[:：]?\s*([^\s销纳]{2,36})/);
  if (buyerMatch) buyerName = buyerMatch[1].trim();

  let sellerName = '';
  const sellerMatch = flat.match(/销(?:售方|方)[^名\n]{0,8}名\s*称\s*[:：]?\s*([^\s购纳]{2,36})/);
  if (sellerMatch) sellerName = sellerMatch[1].trim();

  const usccAll = [...flat.matchAll(/\b([0-9A-HJ-NPQRTUWXY]{18})\b/g)].map((m) => m[1]);
  let buyerTaxId = '';
  if (buyerName === '个人') {
    buyerTaxId = '';
  } else if (usccAll.length >= 1) {
    buyerTaxId = usccAll[0];
  }

  const category = inferCategory(`${sellerName} ${flat} ${filename}`);
  return {
    invoiceCode,
    invoiceNumber,
    issueDate,
    invoiceType,
    isSpecialVat,
    amount,
    tax,
    buyerName,
    buyerTaxId,
    sellerName: sellerName || filename.replace(/\.[^.]+$/, ''),
    category,
  };
}

/**
 * 基于灰度矩阵检测发票有效内容边界（自动裁掉 A4 竖版发票下方大块空白，避免拼版缩成蚂蚁字）。
 * lumaGrid 为长度 width*height 的 0..255 亮度数组。
 */
export function detectContentBoundsFromLuma(lumaGrid, width, height, options = {}) {
  const whiteThreshold = options.whiteThreshold ?? 245;
  const minRowInkRatio = options.minRowInkRatio ?? 0.004;
  const minColInkRatio = options.minColInkRatio ?? 0.004;
  const padRatio = options.padRatio ?? 0.018;

  if (!lumaGrid || width <= 0 || height <= 0 || lumaGrid.length < width * height) {
    return { x0: 0, y0: 0, x1: 1, y1: 1, trimmedAreaRatio: 0 };
  }

  const minRowPixels = Math.max(2, Math.floor(width * minRowInkRatio));
  const minColPixels = Math.max(2, Math.floor(height * minColInkRatio));

  let top = 0;
  while (top < height) {
    let ink = 0;
    const offset = top * width;
    for (let x = 0; x < width; x += 1) {
      if (lumaGrid[offset + x] < whiteThreshold) ink += 1;
    }
    if (ink >= minRowPixels) break;
    top += 1;
  }

  let bottom = height - 1;
  while (bottom > top) {
    let ink = 0;
    const offset = bottom * width;
    for (let x = 0; x < width; x += 1) {
      if (lumaGrid[offset + x] < whiteThreshold) ink += 1;
    }
    if (ink >= minRowPixels) break;
    bottom -= 1;
  }

  let left = 0;
  while (left < width) {
    let ink = 0;
    for (let y = top; y <= bottom; y += 1) {
      if (lumaGrid[y * width + left] < whiteThreshold) ink += 1;
    }
    if (ink >= minColPixels) break;
    left += 1;
  }

  let right = width - 1;
  while (right > left) {
    let ink = 0;
    for (let y = top; y <= bottom; y += 1) {
      if (lumaGrid[y * width + right] < whiteThreshold) ink += 1;
    }
    if (ink >= minColPixels) break;
    right -= 1;
  }

  // 若整张图几乎空白或过窄，安全退回整页不误裁
  if (right - left < width * 0.15 || bottom - top < height * 0.15) {
    return { x0: 0, y0: 0, x1: 1, y1: 1, trimmedAreaRatio: 0 };
  }

  const padX = Math.round(width * padRatio);
  const padY = Math.round(height * padRatio);
  const x0 = Math.max(0, left - padX) / width;
  const y0 = Math.max(0, top - padY) / height;
  const x1 = Math.min(width, right + 1 + padX) / width;
  const y1 = Math.min(height, bottom + 1 + padY) / height;
  const keptArea = (x1 - x0) * (y1 - y0);
  const trimmedAreaRatio = Math.max(0, Number((1 - keptArea).toFixed(3)));
  return { x0, y0, x1, y1, trimmedAreaRatio };
}

function fitBox(srcW, srcH, slotW, slotH, allowRotate) {
  const safeSrcW = Math.max(1, Number(srcW) || 210);
  const safeSrcH = Math.max(1, Number(srcH) || 140);
  const scale0 = Math.min(slotW / safeSrcW, slotH / safeSrcH);
  const area0 = (safeSrcW * scale0) * (safeSrcH * scale0);

  if (!allowRotate) {
    return {
      rotated: false,
      drawW: safeSrcW * scale0,
      drawH: safeSrcH * scale0,
      scale: scale0,
    };
  }

  const scale90 = Math.min(slotW / safeSrcH, slotH / safeSrcW);
  const area90 = (safeSrcH * scale90) * (safeSrcW * scale90);
  // 只有旋转后面积利用率明显提升（> 12%）才旋转，避免标准横票无谓翻转
  if (area90 > area0 * 1.12) {
    return {
      rotated: true,
      drawW: safeSrcH * scale90,
      drawH: safeSrcW * scale90,
      scale: scale90,
    };
  }
  return {
    rotated: false,
    drawW: safeSrcW * scale0,
    drawH: safeSrcH * scale0,
    scale: scale0,
  };
}

/**
 * 精确计算 A4 拼版方案：同时输出毫米坐标（Canvas 顶左原点）与 PDF 点位坐标（底左原点），以及剪刀裁切虚线。
 */
export function computeA4ImpositionPlan(invoices, options = {}) {
  const preset = LAYOUT_PRESETS[options.layoutMode] || LAYOUT_PRESETS['2up'];
  const orientation = options.orientation === 'landscape' || options.orientation === 'portrait'
    ? options.orientation
    : preset.defaultOrientation;
  const page = A4_MM[orientation];
  const marginMm = Number.isFinite(options.marginMm) ? Math.max(4, options.marginMm) : 8;
  const bindingMarginMm = options.bindingMargin ? 15 : 0;
  const gapMm = Number.isFinite(options.gapMm) ? Math.max(2, options.gapMm) : 6;
  const autoCrop = options.autoCrop !== false;
  const autoRotate = options.autoRotate !== false;

  const activeList = (invoices || []).filter((inv) => inv.included !== false);
  const perPage = preset.cols * preset.rows;
  const leftStart = marginMm + bindingMarginMm;
  const usableW = page.w - leftStart - marginMm;
  const usableH = page.h - marginMm * 2;
  const slotW = (usableW - gapMm * (preset.cols - 1)) / preset.cols;
  const slotH = (usableH - gapMm * (preset.rows - 1)) / preset.rows;

  const cutLines = [];
  for (let c = 1; c < preset.cols; c += 1) {
    const x = leftStart + c * slotW + (c - 0.5) * gapMm;
    cutLines.push({
      axis: 'v',
      x1Mm: x,
      y1Mm: marginMm - 2,
      x2Mm: x,
      y2Mm: page.h - marginMm + 2,
      x1Pt: x * MM_TO_PT,
      y1Pt: (marginMm - 2) * MM_TO_PT,
      x2Pt: x * MM_TO_PT,
      y2Pt: (page.h - marginMm + 2) * MM_TO_PT,
    });
  }
  for (let r = 1; r < preset.rows; r += 1) {
    const y = marginMm + r * slotH + (r - 0.5) * gapMm;
    cutLines.push({
      axis: 'h',
      x1Mm: leftStart - 2,
      y1Mm: y,
      x2Mm: page.w - marginMm + 2,
      y2Mm: y,
      x1Pt: (leftStart - 2) * MM_TO_PT,
      y1Pt: (page.h - y) * MM_TO_PT,
      x2Pt: (page.w - marginMm + 2) * MM_TO_PT,
      y2Pt: (page.h - y) * MM_TO_PT,
    });
  }

  const pages = [];
  for (let p = 0; p < activeList.length; p += perPage) {
    const chunk = activeList.slice(p, p + perPage);
    const placements = chunk.map((inv, idx) => {
      const col = idx % preset.cols;
      const row = Math.floor(idx / preset.cols);
      const slotX = leftStart + col * (slotW + gapMm);
      const slotY = marginMm + row * (slotH + gapMm);

      const crop = autoCrop && inv.cropBounds
        ? inv.cropBounds
        : { x0: 0, y0: 0, x1: 1, y1: 1, trimmedAreaRatio: 0 };
      const baseW = Number(inv.pageWidthMm) || 210;
      const baseH = Number(inv.pageHeightMm) || 140;
      const effSrcW = baseW * (crop.x1 - crop.x0);
      const effSrcH = baseH * (crop.y1 - crop.y0);

      const fit = fitBox(effSrcW, effSrcH, slotW, slotH, autoRotate);
      const drawX = slotX + (slotW - fit.drawW) / 2;
      const drawY = slotY + (slotH - fit.drawH) / 2;

      // PDF 坐标系原点在左下角：pdfY = page.h - (drawY + drawH)
      const pdfXPt = drawX * MM_TO_PT;
      const pdfYPt = (page.h - (drawY + fit.drawH)) * MM_TO_PT;

      return {
        invoiceId: inv.id,
        slotIndex: idx,
        col,
        row,
        slotMm: { x: slotX, y: slotY, w: slotW, h: slotH },
        drawMm: { x: drawX, y: drawY, w: fit.drawW, h: fit.drawH },
        drawPt: {
          x: pdfXPt,
          y: pdfYPt,
          w: fit.drawW * MM_TO_PT,
          h: fit.drawH * MM_TO_PT,
        },
        rotated: fit.rotated,
        crop,
        fillRatio: Number(((fit.drawW * fit.drawH) / (slotW * slotH)).toFixed(3)),
      };
    });
    pages.push({
      pageNumber: pages.length + 1,
      placements,
      cutLines,
    });
  }

  const rawSheets = activeList.length;
  const packedSheets = pages.length;
  const savedSheets = Math.max(0, rawSheets - packedSheets);
  const savedPercent = rawSheets > 0 ? Math.round((savedSheets / rawSheets) * 100) : 0;

  return {
    layoutMode: preset.id,
    layoutLabel: preset.label,
    orientation,
    pageMm: { w: page.w, h: page.h },
    pagePt: { w: page.w * MM_TO_PT, h: page.h * MM_TO_PT },
    bindingMarginMm,
    marginMm,
    gapMm,
    cols: preset.cols,
    rows: preset.rows,
    perPage,
    pages,
    rawSheets,
    packedSheets,
    savedSheets,
    savedPercent,
  };
}

function parseIsoDays(isoStr) {
  const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.floor(utc / 86400000);
}

/**
 * 报销自动核对排雷引擎：整数分精确算账 + 重复号码查重 + 购买方抬头/税号核验 + 跨年/超期预警。
 */
export function auditInvoices(invoices, profile = DEFAULT_COMPANY_PROFILE) {
  const cfg = { ...DEFAULT_COMPANY_PROFILE, ...(profile || {}) };
  const targetName = String(cfg.buyerName || '').trim();
  const targetTaxId = String(cfg.buyerTaxId || '').trim().toUpperCase();
  const refDays = parseIsoDays(cfg.referenceDate || '2026-12-30');
  const refYear = String(cfg.referenceDate || '2026-12-30').slice(0, 4);

  const seenKeys = new Map();
  const seenFuzzy = new Map();
  const findingsById = {};
  const issues = [];

  let activeCount = 0;
  let excludedCount = 0;
  let totalCents = 0;
  let taxCents = 0;
  let deductibleTaxCents = 0;
  let riskyCents = 0;
  const categoryCents = { transport: 0, hotel: 0, dining: 0, office: 0, other: 0 };

  for (const inv of invoices || []) {
    const list = [];
    const isIncluded = inv.included !== false;
    const cents = toCents(inv.amount);
    const tCents = Math.min(cents, Math.max(0, toCents(inv.tax)));

    if (!isIncluded) {
      excludedCount += 1;
      findingsById[inv.id] = list;
      continue;
    }

    activeCount += 1;
    totalCents += cents;
    taxCents += tCents;
    if (inv.isSpecialVat) deductibleTaxCents += tCents;
    const cat = CATEGORY_META[inv.category] ? inv.category : 'other';
    categoryCents[cat] += cents;

    // 1. 重复报销查重（精确号码优先，无号码时走日期+销方+金额模糊碰撞）
    const key = normalizeInvoiceKey(inv);
    let isDup = false;
    if (key) {
      if (seenKeys.has(key)) {
        const first = seenKeys.get(key);
        isDup = true;
        const finding = {
          code: 'DUPLICATE_NUMBER',
          severity: 'error',
          invoiceId: inv.id,
          label: '重复发票',
          message: `与「${first.shortTitle || first.sellerName}」发票号码完全相同（${inv.invoiceNumber}），重复报销会被财务打回`,
        };
        list.push(finding);
        issues.push(finding);
      } else {
        seenKeys.set(key, inv);
      }
    } else if (inv.issueDate && inv.sellerName && cents > 0) {
      const fuzzy = `${inv.issueDate}|${inv.sellerName.trim()}|${cents}`;
      if (seenFuzzy.has(fuzzy)) {
        const first = seenFuzzy.get(fuzzy);
        isDup = true;
        const finding = {
          code: 'DUPLICATE_FUZZY',
          severity: 'warn',
          invoiceId: inv.id,
          label: '疑似重复',
          message: `与「${first.shortTitle || first.sellerName}」同日同商户同金额，请核对是否重复导入`,
        };
        list.push(finding);
        issues.push(finding);
      } else {
        seenFuzzy.set(fuzzy, inv);
      }
    }

    // 2. 抬头与税号核对
    let isTitleMismatch = false;
    const bName = String(inv.buyerName || '').trim();
    const bTax = String(inv.buyerTaxId || '').trim().toUpperCase();
    if (targetName && bName && bName !== targetName) {
      isTitleMismatch = true;
      const finding = {
        code: 'WRONG_BUYER_NAME',
        severity: 'error',
        invoiceId: inv.id,
        label: '抬头不符',
        message: `票面抬头为「${bName}」，与公司抬头「${targetName}」不符`,
      };
      list.push(finding);
      issues.push(finding);
    } else if (targetTaxId && bTax && bTax !== targetTaxId) {
      isTitleMismatch = true;
      const finding = {
        code: 'WRONG_TAX_ID',
        severity: 'error',
        invoiceId: inv.id,
        label: '税号不符',
        message: `票面税号 ${bTax} 与公司税号 ${targetTaxId} 不一致`,
      };
      list.push(finding);
      issues.push(finding);
    } else if (targetTaxId && !bTax) {
      isTitleMismatch = true;
      const finding = {
        code: 'MISSING_TAX_ID',
        severity: 'error',
        invoiceId: inv.id,
        label: '缺税号',
        message: '未识别到购买方税号（疑似开成个人抬头）',
      };
      list.push(finding);
      issues.push(finding);
    }

    if (bTax) {
      const check = validateUnifiedSocialCreditCode(bTax);
      if (!check.valid) {
        const finding = {
          code: 'INVALID_USCC_CHECKSUM',
          severity: 'warn',
          invoiceId: inv.id,
          label: '税号校验异常',
          message: `税号 ${bTax} 未通过 GB 32100 校验（${check.reason}）`,
        };
        list.push(finding);
        issues.push(finding);
      }
    }

    // 3. 跨年 / 超期发票检测
    const invDays = parseIsoDays(inv.issueDate);
    if (invDays !== null && refDays !== null) {
      const ageDays = refDays - invDays;
      const invYear = String(inv.issueDate).slice(0, 4);
      if (cfg.disallowCrossYear && invYear < refYear) {
        const finding = {
          code: 'CROSS_YEAR',
          severity: 'warn',
          invoiceId: inv.id,
          label: '跨年旧票',
          message: `开票日期 ${inv.issueDate} 属于跨年发票，多数公司年底关账后拒收`,
        };
        list.push(finding);
        issues.push(finding);
      } else if (ageDays > (cfg.maxInvoiceAgeDays || 90)) {
        const finding = {
          code: 'EXPIRED_INVOICE',
          severity: 'warn',
          invoiceId: inv.id,
          label: '超期预警',
          message: `开票已满 ${ageDays} 天（超过 ${cfg.maxInvoiceAgeDays || 90} 天报销窗口）`,
        };
        list.push(finding);
        issues.push(finding);
      }
    }

    if (isDup || isTitleMismatch) {
      riskyCents += cents;
    }
    findingsById[inv.id] = list;
  }

  const errorCount = issues.filter((x) => x.severity === 'error').length;
  const warnCount = issues.filter((x) => x.severity === 'warn').length;
  const preTaxCents = Math.max(0, totalCents - taxCents);
  const cleanTotalCents = Math.max(0, totalCents - riskyCents);

  const categories = Object.keys(CATEGORY_META).map((id) => ({
    ...CATEGORY_META[id],
    amount: centsToYuan(categoryCents[id]),
    cents: categoryCents[id],
    ratio: totalCents > 0 ? Number((categoryCents[id] / totalCents).toFixed(4)) : 0,
  })).filter((c) => c.cents > 0);

  return {
    activeCount,
    excludedCount,
    totalAmount: centsToYuan(totalCents),
    preTaxAmount: centsToYuan(preTaxCents),
    taxAmount: centsToYuan(taxCents),
    deductibleTaxAmount: centsToYuan(deductibleTaxCents),
    riskyAmount: centsToYuan(riskyCents),
    cleanTotalAmount: centsToYuan(cleanTotalCents),
    errorCount,
    warnCount,
    issues,
    findingsById,
    categories,
    passed: errorCount === 0 && warnCount === 0,
  };
}

function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildReimbursementCsv(invoices, audit) {
  const headers = ['序号', '状态', '开票日期', '费用分类', '销售方/项目', '发票类型', '发票号码', '购买方抬头', '购买方税号', '价税合计(元)', '税额(元)', '核对备注'];
  const rows = [headers.map(csvCell).join(',')];
  let seq = 0;
  for (const inv of invoices || []) {
    if (inv.included === false) continue;
    seq += 1;
    const list = audit?.findingsById?.[inv.id] || [];
    const status = list.some((f) => f.severity === 'error')
      ? '异常'
      : list.length > 0
        ? '预警'
        : '合规';
    const note = list.map((f) => f.label).join(' / ') || '核对通过';
    rows.push([
      seq,
      status,
      inv.issueDate || '',
      CATEGORY_META[inv.category]?.label || '其他费用',
      inv.sellerName || inv.filename || '',
      inv.invoiceType || '',
      inv.invoiceNumber || '',
      inv.buyerName || '',
      inv.buyerTaxId || '',
      Number(inv.amount || 0).toFixed(2),
      Number(inv.tax || 0).toFixed(2),
      note,
    ].map(csvCell).join(','));
  }
  rows.push([
    '合计',
    `${audit?.activeCount || seq}张`,
    '',
    '',
    '报销总额（不含税 ' + Number(audit?.preTaxAmount || 0).toFixed(2) + '）',
    '可抵扣专票税额 ' + Number(audit?.deductibleTaxAmount || 0).toFixed(2),
    '',
    '',
    '',
    Number(audit?.totalAmount || 0).toFixed(2),
    Number(audit?.taxAmount || 0).toFixed(2),
    audit?.errorCount ? `存在 ${audit.errorCount} 项报错` : '全部通过',
  ].map(csvCell).join(','));
  return `\uFEFF${rows.join('\r\n')}\r\n`;
}

export function buildSamplePresets() {
  const coName = DEFAULT_COMPANY_PROFILE.buyerName;
  const coTax = DEFAULT_COMPANY_PROFILE.buyerTaxId;

  return {
    year_end_trip: {
      id: 'year_end_trip',
      label: '年底差旅报销包（7张含2处雷区）',
      description: '模拟真实 12 月杭沪差旅报销：含 1 张重复酒店票、1 张误开个人抬头咖啡票，以及 1 张带 48% 底部空白的 A4 竖版网约车票。',
      invoices: [
        {
          id: 'sample-hsr-01',
          sourceType: 'sample',
          filename: '01_高铁电子客票_上海虹桥-杭州东.pdf',
          shortTitle: '高铁电子客票（沪→杭）',
          sellerName: '中国铁路上海局集团有限公司',
          itemSummary: '*运输服务* 铁路旅客运输 G7305 二等座',
          invoiceType: '铁路电子客票',
          isSpecialVat: true,
          invoiceCode: '',
          invoiceNumber: '26312000000918472011',
          issueDate: '2026-12-18',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 73.00,
          tax: 6.03,
          category: 'transport',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
        {
          id: 'sample-hotel-02',
          sourceType: 'sample',
          filename: '02_全季酒店_西湖湖滨店.pdf',
          shortTitle: '全季酒店（西湖湖滨店）',
          sellerName: '杭州西湖全季酒店管理有限公司',
          itemSummary: '*住宿服务* 商务大床房 2晚',
          invoiceType: '电子发票（增值税专用发票）',
          isSpecialVat: true,
          invoiceCode: '',
          invoiceNumber: '26332000000184920317',
          issueDate: '2026-12-19',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 688.00,
          tax: 38.94,
          category: 'hotel',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
        {
          id: 'sample-didi-03',
          sourceType: 'sample',
          filename: '03_滴滴出行_A4半页空白票.pdf',
          shortTitle: '滴滴出行（A4半页空白票）',
          sellerName: '滴滴出行科技有限公司',
          itemSummary: '*运输服务* 客运服务费（含行程单）',
          invoiceType: '电子发票（普通发票）',
          isSpecialVat: false,
          invoiceCode: '',
          invoiceNumber: '26122000000553190482',
          issueDate: '2026-12-19',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 126.50,
          tax: 3.68,
          category: 'transport',
          pageWidthMm: 210,
          pageHeightMm: 297,
          cropBounds: { x0: 0.03, y0: 0.02, x1: 0.97, y1: 0.53, trimmedAreaRatio: 0.521 },
          hasBottomWhitespace: true,
          included: true,
        },
        {
          id: 'sample-dining-04',
          sourceType: 'sample',
          filename: '04_楼外楼商务餐饮_发票.pdf',
          shortTitle: '楼外楼商务餐饮',
          sellerName: '杭州楼外楼实业集团股份有限公司',
          itemSummary: '*餐饮服务* 客户午宴餐费',
          invoiceType: '电子发票（普通发票）',
          isSpecialVat: false,
          invoiceCode: '',
          invoiceNumber: '26332000000720194815',
          issueDate: '2026-12-20',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 460.00,
          tax: 26.04,
          category: 'dining',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
        {
          id: 'sample-office-05',
          sourceType: 'sample',
          filename: '05_得力办公耗材_年底采购.pdf',
          shortTitle: '得力办公耗材采购',
          sellerName: '上海得力办公用品有限公司',
          itemSummary: '*文具* A4打印纸、文件夹、碳粉盒',
          invoiceType: '电子发票（增值税专用发票）',
          isSpecialVat: true,
          invoiceCode: '',
          invoiceNumber: '26312000000834129004',
          issueDate: '2026-12-22',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 239.00,
          tax: 27.50,
          category: 'office',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
        {
          id: 'sample-dup-06',
          sourceType: 'sample',
          filename: '06_全季酒店_西湖湖滨店_重复副本.pdf',
          shortTitle: '全季酒店（重复导入副本）',
          sellerName: '杭州西湖全季酒店管理有限公司',
          itemSummary: '*住宿服务* 商务大床房 2晚',
          invoiceType: '电子发票（增值税专用发票）',
          isSpecialVat: true,
          invoiceCode: '',
          invoiceNumber: '26332000000184920317',
          issueDate: '2026-12-19',
          buyerName: coName,
          buyerTaxId: coTax,
          amount: 688.00,
          tax: 38.94,
          category: 'hotel',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
        {
          id: 'sample-wrong-07',
          sourceType: 'sample',
          filename: '07_星巴克咖啡_抬头错开个人.pdf',
          shortTitle: '星巴克咖啡（误开个人抬头）',
          sellerName: '上海统一星巴克咖啡有限公司',
          itemSummary: '*餐饮服务* 拿铁咖啡、美式咖啡',
          invoiceType: '电子发票（普通发票）',
          isSpecialVat: false,
          invoiceCode: '',
          invoiceNumber: '26312000000419820355',
          issueDate: '2026-12-23',
          buyerName: '个人',
          buyerTaxId: '',
          amount: 84.00,
          tax: 4.75,
          category: 'dining',
          pageWidthMm: 210,
          pageHeightMm: 140,
          cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 },
          hasBottomWhitespace: false,
          included: true,
        },
      ],
    },
    team_building: {
      id: 'team_building',
      label: '部门 8 张合规票（四合一 2 页打完）',
      description: '8 张合规差旅与团建发票，直接体验 A4 四合一从 8 张纸压到 2 张纸、省纸 75% 的爽感。',
      invoices: [
        { id: 'tb-1', sourceType: 'sample', filename: '01_高铁去程.pdf', shortTitle: '高铁上海→南京', sellerName: '中国铁路上海局集团有限公司', itemSummary: '*运输服务* G7006 二等座', invoiceType: '铁路电子客票', isSpecialVat: true, invoiceNumber: '26312000000101010001', issueDate: '2026-12-10', buyerName: coName, buyerTaxId: coTax, amount: 139.50, tax: 11.52, category: 'transport', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-2', sourceType: 'sample', filename: '02_高铁返程.pdf', shortTitle: '高铁南京→上海', sellerName: '中国铁路上海局集团有限公司', itemSummary: '*运输服务* G7021 二等座', invoiceType: '铁路电子客票', isSpecialVat: true, invoiceNumber: '26312000000101010002', issueDate: '2026-12-12', buyerName: coName, buyerTaxId: coTax, amount: 139.50, tax: 11.52, category: 'transport', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-3', sourceType: 'sample', filename: '03_亚朵酒店.pdf', shortTitle: '亚朵酒店（新街口店）', sellerName: '南京新街口亚朵酒店有限公司', itemSummary: '*住宿服务* 行政双床房 2晚', invoiceType: '电子发票（增值税专用发票）', isSpecialVat: true, invoiceNumber: '26322000000202020003', issueDate: '2026-12-12', buyerName: coName, buyerTaxId: coTax, amount: 920.00, tax: 52.08, category: 'hotel', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-4', sourceType: 'sample', filename: '04_团建晚餐.pdf', shortTitle: '南京大牌档团建聚餐', sellerName: '南京大惠企业发展有限公司', itemSummary: '*餐饮服务* 团队聚餐', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26322000000303030004', issueDate: '2026-12-11', buyerName: coName, buyerTaxId: coTax, amount: 860.00, tax: 48.68, category: 'dining', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-5', sourceType: 'sample', filename: '05_滴滴打车.pdf', shortTitle: '滴滴网约车汇总', sellerName: '滴滴出行科技有限公司', itemSummary: '*运输服务* 市内通勤车费', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26122000000404040005', issueDate: '2026-12-12', buyerName: coName, buyerTaxId: coTax, amount: 98.40, tax: 2.87, category: 'transport', pageWidthMm: 210, pageHeightMm: 297, cropBounds: { x0: 0.03, y0: 0.02, x1: 0.97, y1: 0.53, trimmedAreaRatio: 0.521 }, hasBottomWhitespace: true, included: true },
        { id: 'tb-6', sourceType: 'sample', filename: '06_顺丰快递.pdf', shortTitle: '顺丰寄送合同样品', sellerName: '上海顺丰速运有限公司', itemSummary: '*物流辅助服务* 快递费', invoiceType: '电子发票（增值税专用发票）', isSpecialVat: true, invoiceNumber: '26312000000505050006', issueDate: '2026-12-14', buyerName: coName, buyerTaxId: coTax, amount: 46.00, tax: 2.60, category: 'office', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-7', sourceType: 'sample', filename: '07_京东办公采购.pdf', shortTitle: '京东采购扩展坞与线材', sellerName: '上海京东才奥电子商务有限公司', itemSummary: '*计算机配件* Type-C扩展坞', invoiceType: '电子发票（增值税专用发票）', isSpecialVat: true, invoiceNumber: '26312000000606060007', issueDate: '2026-12-15', buyerName: coName, buyerTaxId: coTax, amount: 318.00, tax: 36.58, category: 'office', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'tb-8', sourceType: 'sample', filename: '08_瑞幸会议咖啡.pdf', shortTitle: '瑞幸客户会议茶歇', sellerName: '瑞幸咖啡（上海）有限公司', itemSummary: '*餐饮服务* 会议咖啡茶歇', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26312000000707070008', issueDate: '2026-12-16', buyerName: coName, buyerTaxId: coTax, amount: 112.00, tax: 6.34, category: 'dining', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
      ],
    },
    daily_commute: {
      id: 'daily_commute',
      label: '极简加班报销（4张二合一）',
      description: '日常 4 张加班打车与餐补电子发票，A4 纵向二合一刚好 2 张纸居中带裁剪线。',
      invoices: [
        { id: 'dc-1', sourceType: 'sample', filename: '01_滴滴加班打车.pdf', shortTitle: '滴滴加班打车（12月上半月）', sellerName: '滴滴出行科技有限公司', itemSummary: '*运输服务* 客运服务费', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26122000000900110001', issueDate: '2026-12-15', buyerName: coName, buyerTaxId: coTax, amount: 164.20, tax: 4.78, category: 'transport', pageWidthMm: 210, pageHeightMm: 297, cropBounds: { x0: 0.03, y0: 0.02, x1: 0.97, y1: 0.53, trimmedAreaRatio: 0.521 }, hasBottomWhitespace: true, included: true },
        { id: 'dc-2', sourceType: 'sample', filename: '02_滴滴加班打车2.pdf', shortTitle: '滴滴加班打车（12月下半月）', sellerName: '滴滴出行科技有限公司', itemSummary: '*运输服务* 客运服务费', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26122000000900110002', issueDate: '2026-12-28', buyerName: coName, buyerTaxId: coTax, amount: 142.80, tax: 4.16, category: 'transport', pageWidthMm: 210, pageHeightMm: 297, cropBounds: { x0: 0.03, y0: 0.02, x1: 0.97, y1: 0.53, trimmedAreaRatio: 0.521 }, hasBottomWhitespace: true, included: true },
        { id: 'dc-3', sourceType: 'sample', filename: '03_加班晚餐.pdf', shortTitle: '项目上线加班餐', sellerName: '上海老乡鸡餐饮有限公司', itemSummary: '*餐饮服务* 加班餐费', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26312000000900110003', issueDate: '2026-12-19', buyerName: coName, buyerTaxId: coTax, amount: 78.00, tax: 4.42, category: 'dining', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
        { id: 'dc-4', sourceType: 'sample', filename: '04_高德打车.pdf', shortTitle: '高德打车机场接送', sellerName: '北京高德云图科技有限公司', itemSummary: '*运输服务* 客运服务费', invoiceType: '电子发票（普通发票）', isSpecialVat: false, invoiceNumber: '26112000000900110004', issueDate: '2026-12-26', buyerName: coName, buyerTaxId: coTax, amount: 115.00, tax: 3.35, category: 'transport', pageWidthMm: 210, pageHeightMm: 140, cropBounds: { x0: 0.02, y0: 0.03, x1: 0.98, y1: 0.97, trimmedAreaRatio: 0.097 }, hasBottomWhitespace: false, included: true },
      ],
    },
  };
}
