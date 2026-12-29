import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_MM,
  MM_TO_PT,
  DEFAULT_COMPANY_PROFILE,
  computeUsccCheckChar,
  validateUnifiedSocialCreditCode,
  parseChineseInvoiceText,
  detectContentBoundsFromLuma,
  computeA4ImpositionPlan,
  auditInvoices,
  buildReimbursementCsv,
  buildSamplePresets,
} from './engine.mjs';

test('GB 32100-2015 统一社会信用代码校验位算法可准确识别合法与篡改税号', () => {
  const prefix = '91310115MA1K8X923';
  const check = computeUsccCheckChar(prefix);
  assert.equal(check.length, 1);
  assert.equal(validateUnifiedSocialCreditCode(`${prefix}${check}`).valid, true);

  // 篡改最后一位应稳定拦截
  const badLast = check === '0' ? '1' : '0';
  const badRes = validateUnifiedSocialCreditCode(`${prefix}${badLast}`);
  assert.equal(badRes.valid, false);
  assert.match(badRes.reason, /校验位/);

  // 含非法字符 I/O 应拦截
  assert.equal(validateUnifiedSocialCreditCode('91310115MA1K8X92IO').valid, false);
});

test('parseChineseInvoiceText 能从真实数电票与老版增值税发票文本中精准提取关键字段', () => {
  const rawSd = `
    电子发票（增值税专用发票）
    发票号码：26332000000184920317
    开票日期：2026年12月19日
    购买方信息 名称：上海星露手作科技有限公司 纳税人识别号：${DEFAULT_COMPANY_PROFILE.buyerTaxId}
    销售方信息 名称：杭州西湖全季酒店管理有限公司 纳税人识别号：91330106MA27X12345
    合 计 ¥649.06 ¥38.94
    价税合计（大写）陆佰捌拾捌圆整 （小写）¥688.00
  `;
  const parsed = parseChineseInvoiceText(rawSd, 'hotel.pdf');
  assert.equal(parsed.invoiceNumber, '26332000000184920317');
  assert.equal(parsed.issueDate, '2026-12-19');
  assert.equal(parsed.isSpecialVat, true);
  assert.equal(parsed.amount, 688);
  assert.equal(parsed.tax, 38.94);
  assert.equal(parsed.buyerName, '上海星露手作科技有限公司');
  assert.equal(parsed.buyerTaxId, DEFAULT_COMPANY_PROFILE.buyerTaxId);
  assert.equal(parsed.category, 'hotel');

  const rawLegacy = `
    上海增值税电子普通发票
    发票代码：031002200311
    发票号码：84920135
    开票日期：2026-12-20
    购买方 名称：个人
    销售方 名称：上海统一星巴克咖啡有限公司
    价税合计（小写）￥84.00
    税额：4.75
  `;
  const p2 = parseChineseInvoiceText(rawLegacy, 'coffee.pdf');
  assert.equal(p2.invoiceCode, '031002200311');
  assert.equal(p2.invoiceNumber, '84920135');
  assert.equal(p2.buyerName, '个人');
  assert.equal(p2.buyerTaxId, '');
  assert.equal(p2.amount, 84);
  assert.equal(p2.category, 'dining');
});

test('detectContentBoundsFromLuma 自动裁掉 A4 竖版发票下方 48% 空白且保留安全边距', () => {
  const w = 100;
  const h = 140;
  const grid = new Uint8Array(w * h).fill(255);
  // 模拟上半部分 [6..94] x [8..70] 有票面文字，下半部分全白
  for (let y = 8; y <= 70; y += 1) {
    for (let x = 6; x <= 94; x += 1) {
      grid[y * w + x] = 60;
    }
  }
  const bounds = detectContentBoundsFromLuma(grid, w, h);
  assert.ok(bounds.y1 < 0.56, `预期裁掉下半空白，实际 y1=${bounds.y1}`);
  assert.ok(bounds.trimmedAreaRatio > 0.4, `预期裁掉 >40% 空白，实际 ${bounds.trimmedAreaRatio}`);

  // 极端全白画布应安全退回整页不崩溃
  const empty = new Uint8Array(w * h).fill(255);
  const full = detectContentBoundsFromLuma(empty, w, h);
  assert.deepEqual(full, { x0: 0, y0: 0, x1: 1, y1: 1, trimmedAreaRatio: 0 });
});

test('computeA4ImpositionPlan 精确求解二合一与四合一坐标、防重叠且 PDF 底左原点换算无误', () => {
  const presets = buildSamplePresets();
  const clean5 = presets.year_end_trip.invoices.slice(0, 5);

  const plan4 = computeA4ImpositionPlan(clean5, {
    layoutMode: '4up',
    orientation: 'landscape',
    bindingMargin: true,
    autoCrop: true,
    autoRotate: true,
  });
  assert.equal(plan4.rawSheets, 5);
  assert.equal(plan4.packedSheets, 2);
  assert.equal(plan4.savedSheets, 3);
  assert.equal(plan4.savedPercent, 60);
  assert.equal(plan4.pages[0].placements.length, 4);
  assert.equal(plan4.pages[1].placements.length, 1);
  assert.equal(plan4.pages[0].cutLines.length, 2); // 1 条竖虚线 + 1 条横虚线

  // 严检：所有格位均落在 A4 装订线右侧与边距内，且同页四张票互不重叠
  const p0 = plan4.pages[0].placements;
  for (const pl of p0) {
    assert.ok(pl.drawMm.x >= plan4.marginMm + plan4.bindingMarginMm - 1e-6);
    assert.ok(pl.drawMm.x + pl.drawMm.w <= A4_MM.landscape.w - plan4.marginMm + 1e-6);
    assert.ok(pl.drawMm.y >= plan4.marginMm - 1e-6);
    assert.ok(pl.drawMm.y + pl.drawMm.h <= A4_MM.landscape.h - plan4.marginMm + 1e-6);
    // 校验 PDF 底部原点 yPt 换算公式
    const expectedPdfY = (A4_MM.landscape.h - (pl.drawMm.y + pl.drawMm.h)) * MM_TO_PT;
    assert.ok(Math.abs(pl.drawPt.y - expectedPdfY) < 1e-6);
  }
  for (let i = 0; i < p0.length; i += 1) {
    for (let j = i + 1; j < p0.length; j += 1) {
      const a = p0[i].drawMm;
      const b = p0[j].drawMm;
      const overlapX = a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5;
      const overlapY = a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5;
      assert.equal(overlapX && overlapY, false, `格位 ${i} 与 ${j} 不得重叠`);
    }
  }
});

test('智能去白边开关可显著放大带 48% 空白的滴滴 A4 竖版发票在格位中的面积利用率', () => {
  const didi = buildSamplePresets().year_end_trip.invoices[2];
  const planUncropped = computeA4ImpositionPlan([didi], { layoutMode: '2up', orientation: 'portrait', autoCrop: false, autoRotate: false });
  const planCropped = computeA4ImpositionPlan([didi], { layoutMode: '2up', orientation: 'portrait', autoCrop: true, autoRotate: false });
  const fillBefore = planUncropped.pages[0].placements[0].fillRatio;
  const fillAfter = planCropped.pages[0].placements[0].fillRatio;
  assert.ok(fillAfter > fillBefore * 1.5, `去白边后格位利用率应大幅提升（前 ${fillBefore} -> 后 ${fillAfter}）`);
});

test('auditInvoices 精准揪出重复报销票、错开个人抬头票与跨年票，且整数分汇总零浮点漂移', () => {
  const trip = buildSamplePresets().year_end_trip.invoices;
  const audit = auditInvoices(trip, DEFAULT_COMPANY_PROFILE);
  assert.equal(audit.activeCount, 7);
  assert.equal(audit.totalAmount, 2358.50);
  assert.equal(audit.riskyAmount, 772.00); // 688 重复 + 84 个人抬头
  assert.equal(audit.cleanTotalAmount, 1586.50);
  assert.equal(audit.passed, false);

  const codes = audit.issues.map((i) => i.code);
  assert.ok(codes.includes('DUPLICATE_NUMBER'));
  assert.ok(codes.includes('WRONG_BUYER_NAME'));

  // 剔除两张问题票后，余额精确为 1586.50 且 0 异常、可抵扣专票税额精确为 72.47
  const cleaned = trip.map((inv) => {
    const errs = (audit.findingsById[inv.id] || []).filter((f) => f.severity === 'error');
    return { ...inv, included: errs.length === 0 };
  });
  const cleanAudit = auditInvoices(cleaned, DEFAULT_COMPANY_PROFILE);
  assert.equal(cleanAudit.activeCount, 5);
  assert.equal(cleanAudit.excludedCount, 2);
  assert.equal(cleanAudit.totalAmount, 1586.50);
  assert.equal(cleanAudit.taxAmount, 102.19);
  assert.equal(cleanAudit.preTaxAmount, 1484.31);
  assert.equal(cleanAudit.deductibleTaxAmount, 72.47);
  assert.equal(cleanAudit.passed, true);

  // 跨年旧票预警验证
  const oldInv = [{ ...cleaned[0], id: 'old-1', issueDate: '2025-11-28' }];
  const oldAudit = auditInvoices(oldInv, DEFAULT_COMPANY_PROFILE);
  assert.ok(oldAudit.issues.some((x) => x.code === 'CROSS_YEAR'));
});

test('浮点数经典 0.1+0.2 金额相加在整数分引擎下零精度误差', () => {
  const co = DEFAULT_COMPANY_PROFILE;
  const list = [
    { id: 'a', included: true, amount: 0.1, tax: 0.01, isSpecialVat: true, invoiceNumber: '26310000000000000001', issueDate: '2026-12-20', buyerName: co.buyerName, buyerTaxId: co.buyerTaxId, category: 'other' },
    { id: 'b', included: true, amount: 0.2, tax: 0.02, isSpecialVat: true, invoiceNumber: '26310000000000000002', issueDate: '2026-12-20', buyerName: co.buyerName, buyerTaxId: co.buyerTaxId, category: 'other' },
  ];
  const res = auditInvoices(list, co);
  assert.equal(res.totalAmount, 0.3);
  assert.equal(res.taxAmount, 0.03);
  assert.equal(res.preTaxAmount, 0.27);
});

test('buildReimbursementCsv 导出 UTF-8 BOM 并防 Excel 公式注入', () => {
  const co = DEFAULT_COMPANY_PROFILE;
  const list = [
    { id: 'x', included: true, sellerName: '=CMD()恶意商户', amount: 120, tax: 6.79, isSpecialVat: false, invoiceNumber: '26310000000000000099', issueDate: '2026-12-20', buyerName: co.buyerName, buyerTaxId: co.buyerTaxId, category: 'dining' },
  ];
  const audit = auditInvoices(list, co);
  const csv = buildReimbursementCsv(list, audit);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.includes("'=CMD()恶意商户"), '公式开头字符必须被单引号转义');
  assert.ok(csv.includes('120.00'));
});
