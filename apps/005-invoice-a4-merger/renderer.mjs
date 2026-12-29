import { CATEGORY_META, formatYuan } from './engine.mjs';

const FONT_SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, sans-serif';
const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawMiniQr(ctx, x, y, size, seedStr) {
  const cells = 9;
  const cell = size / cells;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#2d231b';
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const inCorner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= cells - 3) ||
        (r >= cells - 3 && c < 3);
      let fill = false;
      if (inCorner) {
        const lr = r < 3 ? r : r - (cells - 3);
        const lc = c < 3 ? c : c - (cells - 3);
        fill = lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1);
      } else {
        hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
        fill = (hash & 1) === 1;
      }
      if (fill) {
        ctx.fillRect(x + c * cell, y + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

function drawTaxSeal(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.strokeStyle = 'rgba(207, 58, 46, 0.82)';
  ctx.fillStyle = 'rgba(207, 58, 46, 0.82)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('全国统一发票监制章', cx, cy - 7);
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText('国家税务总局监制', cx, cy + 9);
  ctx.restore();
}

/**
 * 生成逼真的国产电子发票 / 铁路电子客票矢量画布（带监制红章、二维码、购销方税号、价税合计）。
 * 若 hasBottomWhitespace=true，则模拟常见「A4 竖版下半截 48% 空白」的真实痛点票面。
 */
export function renderSampleInvoiceCanvas(inv) {
  const isTall = Boolean(inv.hasBottomWhitespace);
  const W = 840;
  const H = isTall ? 1188 : 560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const bodyH = isTall ? 590 : H;
  const pad = 26;
  const red = inv.invoiceType === '铁路电子客票' ? '#2c6aa0' : '#b83d2e';
  const redSoft = inv.invoiceType === '铁路电子客票' ? '#eef6fc' : '#fdf6f0';

  // 票面淡淡底纹
  ctx.fillStyle = redSoft;
  ctx.fillRect(pad, pad, W - pad * 2, bodyH - pad * 2);

  // 外框线
  ctx.strokeStyle = red;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(pad, pad, W - pad * 2, bodyH - pad * 2);

  // 左上二维码
  drawMiniQr(ctx, pad + 18, pad + 16, 68, `${inv.invoiceNumber}-${inv.amount}`);

  // 中央标题与双横线
  ctx.fillStyle = red;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 24px ${FONT_SANS}`;
  ctx.fillText(inv.invoiceType || '电子发票（普通发票）', W / 2, pad + 42);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, pad + 62);
  ctx.lineTo(W / 2 + 150, pad + 62);
  ctx.moveTo(W / 2 - 150, pad + 67);
  ctx.lineTo(W / 2 + 150, pad + 67);
  ctx.stroke();

  // 国家税务总局椭圆形红章
  drawTaxSeal(ctx, W / 2, pad + 44, 66, 30);

  // 右上号码与开票日期
  ctx.textAlign = 'right';
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillStyle = '#3b2719';
  ctx.fillText(`发票号码：${inv.invoiceNumber || '—'}`, W - pad - 18, pad + 34);
  ctx.fillText(`开票日期：${inv.issueDate || '—'}`, W - pad - 18, pad + 58);
  if (inv.isSpecialVat) {
    ctx.fillStyle = '#25613e';
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.fillText('可抵扣进项税额', W - pad - 18, pad + 80);
  }

  // 购销方信息框
  const boxY = pad + 98;
  const boxH = 110;
  const innerW = W - pad * 2 - 28;
  const boxX = pad + 14;
  ctx.strokeStyle = red;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(boxX, boxY, innerW, boxH);
  ctx.beginPath();
  ctx.moveTo(boxX + innerW / 2, boxY);
  ctx.lineTo(boxX + innerW / 2, boxY + boxH);
  ctx.stroke();

  // 购买方
  ctx.textAlign = 'left';
  ctx.fillStyle = red;
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText('购买方信息', boxX + 12, boxY + 22);
  ctx.fillStyle = inv.buyerName === '个人' ? '#cf463e' : '#261a12';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(`名称：${inv.buyerName || '未填写'}`, boxX + 12, boxY + 52);
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillStyle = inv.buyerTaxId ? '#4a3525' : '#cf463e';
  ctx.fillText(`税号：${inv.buyerTaxId || '（无税号 · 个人抬头）'}`, boxX + 12, boxY + 82);

  // 销售方
  const rightX = boxX + innerW / 2 + 12;
  ctx.fillStyle = red;
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText('销售方信息', rightX, boxY + 22);
  ctx.fillStyle = '#261a12';
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText(`名称：${inv.sellerName || ''}`, rightX, boxY + 52);
  ctx.font = `600 13px ${FONT_SANS}`;
  ctx.fillStyle = '#5e4634';
  ctx.fillText(`分类：${CATEGORY_META[inv.category]?.label || '其他费用'}`, rightX, boxY + 82);

  // 项目明细表格
  const tblY = boxY + boxH + 10;
  const tblH = 166;
  ctx.strokeStyle = red;
  ctx.strokeRect(boxX, tblY, innerW, tblH);
  ctx.beginPath();
  ctx.moveTo(boxX, tblY + 36);
  ctx.lineTo(boxX + innerW, tblY + 36);
  ctx.moveTo(boxX, tblY + 122);
  ctx.lineTo(boxX + innerW, tblY + 122);
  ctx.stroke();

  ctx.fillStyle = red;
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText('项目名称', boxX + 14, tblY + 18);
  ctx.textAlign = 'right';
  ctx.fillText('不含税金额', boxX + innerW - 148, tblY + 18);
  ctx.fillText('税额', boxX + innerW - 16, tblY + 18);

  const preTax = Math.max(0, Number(inv.amount || 0) - Number(inv.tax || 0));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#261a12';
  ctx.font = `600 15px ${FONT_SANS}`;
  ctx.fillText(inv.itemSummary || inv.shortTitle || '报销项目明细', boxX + 14, tblY + 76);
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.fillText(formatYuan(preTax), boxX + innerW - 148, tblY + 76);
  ctx.fillText(formatYuan(inv.tax || 0), boxX + innerW - 16, tblY + 76);

  // 价税合计栏
  ctx.textAlign = 'left';
  ctx.fillStyle = red;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText('价税合计（小写）', boxX + 14, tblY + 144);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1e140c';
  ctx.font = `800 22px ${FONT_MONO}`;
  ctx.fillText(formatYuan(inv.amount || 0), boxX + innerW - 16, tblY + 144);

  // 底部备注与开票人
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6f5845';
  ctx.font = `600 12px ${FONT_SANS}`;
  ctx.fillText(`本地离线样票 · ${inv.filename}`, boxX + 4, bodyH - pad - 18);

  // 若为 A4 半页空白票，下半截故意留白并加极淡折痕提示（关闭「智能去白边」时视觉反差立现）
  if (isTall) {
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = '#e5ddd0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, bodyH + 18);
    ctx.lineTo(W - pad, bodyH + 18);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#d4c9b8';
    ctx.textAlign = 'center';
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText('（A4 竖版原文件下半截空白浪费区）', W / 2, bodyH + (H - bodyH) / 2);
  }

  return canvas;
}

function drawCozyCrafterMascot(ctx, cx, cy, scale, mood) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // 暖绿报销贝雷帽
  ctx.fillStyle = '#3a8b5c';
  ctx.strokeStyle = '#25613e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -13, 16, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 蜂蜜黄小帽檐点缀
  ctx.fillStyle = '#f3be4b';
  ctx.beginPath();
  ctx.arc(0, -21, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 圆脸蛋
  ctx.fillStyle = '#ffe5c4';
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 腮红
  ctx.fillStyle = 'rgba(229, 118, 95, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-7.5, 3, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, 3, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛与表情
  ctx.fillStyle = '#3b2719';
  if (mood === 'alert') {
    // 惊讶圆眼 + 小汗滴
    ctx.beginPath();
    ctx.arc(-4.8, -1.5, 2.2, 0, Math.PI * 2);
    ctx.arc(4.8, -1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cf463e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 5.5, 3, Math.PI, 0, false);
    ctx.stroke();
    // 蓝汗滴
    ctx.fillStyle = '#5596c7';
    ctx.beginPath();
    ctx.moveTo(15, -10);
    ctx.quadraticCurveTo(19, -4, 15, -2);
    ctx.quadraticCurveTo(11, -4, 15, -10);
    ctx.fill();
  } else {
    // 治愈弯弯笑眼
    ctx.strokeStyle = '#3b2719';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-5, -1, 2.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, -1, 2.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 3.2, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPottedPlant(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // 暖陶小花盆
  ctx.fillStyle = '#c86c43';
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.lineTo(8, 16);
  ctx.lineTo(-8, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -13, -4, 26, 6, 3);
  ctx.fillStyle = '#d98156';
  ctx.fill();
  ctx.stroke();
  // 多肉绿叶
  ctx.fillStyle = '#62b371';
  ctx.strokeStyle = '#25613e';
  ctx.beginPath();
  ctx.ellipse(-6, -11, 6, 9, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(6, -11, 6, 9, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7ed18b';
  ctx.beginPath();
  ctx.ellipse(0, -14, 5.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * 渲染「星露谷 × 动森」暖木报销切割垫 & A4 拼版预览台。
 * 严格划分顶部暖木条（小人与气泡专用通道）与下方绿切割垫（A4 纸张专用区），确保 390px 竖屏零遮挡。
 */
export function renderDeskPreviewCanvas(canvas, state) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(300, Math.floor(canvas.clientWidth || 720));
  const isCompact = cssW < 460;
  const headerH = isCompact ? 58 : 64;

  const { plan, audit, pageIndex, showCutLines, autoCrop, invoiceMap, previewMap } = state;
  const pageMm = plan.pageMm;
  const matPadX = isCompact ? 18 : 34;
  const matPadTop = isCompact ? 18 : 26;
  const matPadBot = isCompact ? 28 : 34;

  // 根据横竖 A4 比例动态匹配理想画布高度
  const availW = cssW - matPadX * 2;
  const desiredMatH = Math.round(availW * (pageMm.h / pageMm.w)) + matPadTop + matPadBot;
  const cssH = headerH + Math.max(isCompact ? 290 : 380, Math.min(isCompact ? 450 : 488, desiredMatH));

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. 顶部暖木遮阳篷条 + 状态胶囊 + 右侧小人气泡（独立泳道，绝不侵入下方 A4 纸）
  ctx.fillStyle = '#8f5b38';
  ctx.fillRect(0, 0, cssW, headerH);
  // 绿黄遮阳篷顶边
  const stripeW = isCompact ? 22 : 28;
  for (let sx = 0; sx < cssW; sx += stripeW) {
    ctx.fillStyle = (Math.floor(sx / stripeW) % 2 === 0) ? '#3a8b5c' : '#f3be4b';
    ctx.fillRect(sx, 0, stripeW, 7);
  }
  ctx.fillStyle = '#6b4125';
  ctx.fillRect(0, headerH - 3, cssW, 3);

  // 左侧省纸徽章
  const leftText = plan.rawSheets > 0
    ? (isCompact
      ? `${plan.rawSheets}张→${plan.packedSheets}页 · 省${plan.savedPercent}%`
      : `原需 ${plan.rawSheets} 张 A4 → 拼完 ${plan.packedSheets} 页（省纸 ${plan.savedPercent}%）`)
    : '请拖入电子发票 PDF / 图片';
  ctx.font = `800 ${isCompact ? 12 : 13.5}px ${FONT_SANS}`;
  const leftMetrics = ctx.measureText(leftText);
  const pillW = leftMetrics.width + (isCompact ? 18 : 24);
  const pillH = isCompact ? 28 : 30;
  const pillX = isCompact ? 10 : 14;
  const pillY = Math.round((headerH + 4 - pillH) / 2);
  roundRectPath(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fillStyle = '#fffbf0';
  ctx.fill();
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#3b2719';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(leftText, pillX + (isCompact ? 9 : 12), pillY + pillH / 2 + 0.5);

  // 右侧治愈手作小人 + 防碰撞气泡
  const mascotX = cssW - (isCompact ? 24 : 30);
  const mascotY = Math.round((headerH + 7) / 2) + 2;
  const hasAlert = audit.errorCount > 0;
  drawCozyCrafterMascot(ctx, mascotX, mascotY, isCompact ? 0.72 : 0.84, hasAlert ? 'alert' : 'happy');

  const bubbleText = hasAlert
    ? (isCompact ? `揪出${audit.errorCount}雷!` : `揪出 ${audit.errorCount} 处报销雷区！`)
    : (plan.rawSheets > 0
      ? (isCompact ? '核对通过!' : `全部通过 · 省下 ${plan.savedSheets} 张纸`)
      : '拖票进来拼版');
  ctx.font = `800 ${isCompact ? 11.5 : 12.5}px ${FONT_SANS}`;
  const bTxtW = ctx.measureText(bubbleText).width;
  const bubPadX = isCompact ? 8 : 11;
  const bubW = bTxtW + bubPadX * 2;
  const bubH = isCompact ? 24 : 26;
  const bubRight = mascotX - (isCompact ? 18 : 22);
  const bubX = bubRight - bubW;
  const bubY = Math.round((headerH + 4 - bubH) / 2);

  // 只有当气泡左边缘与左侧徽章保有至少 8px 安全间距时才绘制，确保 100% 零碰撞
  if (bubX >= pillX + pillW + 8) {
    roundRectPath(ctx, bubX, bubY, bubW, bubH, 10);
    ctx.fillStyle = hasAlert ? '#fde7e4' : '#dff3e4';
    ctx.fill();
    ctx.strokeStyle = hasAlert ? '#cf463e' : '#25613e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 指向小人的小三角
    ctx.beginPath();
    ctx.moveTo(bubRight - 1, bubY + bubH / 2 - 4);
    ctx.lineTo(bubRight + 5, bubY + bubH / 2);
    ctx.lineTo(bubRight - 1, bubY + bubH / 2 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hasAlert ? '#972822' : '#25613e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bubbleText, bubX + bubW / 2, bubY + bubH / 2 + 0.5);
  }

  // 2. 下方森林绿手工切割垫区域
  const matY = headerH;
  const matH = cssH - headerH;
  ctx.fillStyle = '#487458';
  ctx.fillRect(0, matY, cssW, matH);

  // 切割垫网格线
  ctx.strokeStyle = 'rgba(255, 251, 240, 0.14)';
  ctx.lineWidth = 1;
  const step = 24;
  for (let gx = step; gx < cssW; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, matY);
    ctx.lineTo(gx, cssH);
    ctx.stroke();
  }
  for (let gy = matY + step; gy < cssH; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(cssW, gy);
    ctx.stroke();
  }
  // 切割垫顶部标尺刻度
  ctx.fillStyle = 'rgba(255, 251, 240, 0.45)';
  ctx.font = `600 9px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  for (let gx = 48; gx < cssW - 24; gx += 48) {
    ctx.fillRect(gx, matY + 2, 1, 6);
    if (!isCompact || gx % 96 === 0) {
      ctx.fillText(`${Math.round(gx / 12)}cm`, gx, matY + 13);
    }
  }

  // 桌面右下角小盆栽装饰（仅在非窄屏或足够留白时绘制）
  if (!isCompact) {
    drawPottedPlant(ctx, cssW - 24, cssH - 24);
  }

  // 3. 居中绘制真实的 A4 奶油纸张
  const innerW = cssW - matPadX * 2;
  const innerH = matH - matPadTop - matPadBot;
  const scale = Math.min(innerW / pageMm.w, innerH / pageMm.h);
  const paperW = Math.round(pageMm.w * scale);
  const paperH = Math.round(pageMm.h * scale);
  const paperX = Math.round((cssW - paperW) / 2);
  const paperY = Math.round(matY + matPadTop + (innerH - paperH) / 2);

  // 纸张立体阴影
  ctx.fillStyle = 'rgba(20, 40, 28, 0.34)';
  roundRectPath(ctx, paperX + 4, paperY + 6, paperW, paperH, 4);
  ctx.fill();

  // 奶油 A4 纸底
  ctx.fillStyle = '#fffdf8';
  roundRectPath(ctx, paperX, paperY, paperW, paperH, 3);
  ctx.fill();
  ctx.strokeStyle = '#d9c29f';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 左侧 15mm 装订留白与打孔圆点
  if (plan.bindingMarginMm > 0) {
    const bindW = plan.bindingMarginMm * scale;
    ctx.fillStyle = 'rgba(243, 190, 75, 0.14)';
    ctx.fillRect(paperX, paperY, bindW, paperH);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#c49964';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paperX + bindW, paperY + 4);
    ctx.lineTo(paperX + bindW, paperY + paperH - 4);
    ctx.stroke();
    ctx.restore();

    // 两个逼真的装订打孔圈
    const holeX = paperX + bindW * 0.45;
    for (const frac of [0.33, 0.67]) {
      ctx.beginPath();
      ctx.arc(holeX, paperY + paperH * frac, Math.max(2.6, 2.2 * scale), 0, Math.PI * 2);
      ctx.fillStyle = '#487458';
      ctx.fill();
      ctx.strokeStyle = '#b48a5e';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const activePage = plan.pages[Math.min(pageIndex, Math.max(0, plan.pages.length - 1))];
  if (!activePage) {
    ctx.fillStyle = '#765c47';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('暂无已勾选的发票，点击上方按钮装入样票或上传本地 PDF', paperX + paperW / 2, paperY + paperH / 2);
    return;
  }

  // 4. 精确渲染当前页每一张发票缩略图
  for (const pl of activePage.placements) {
    const inv = invoiceMap.get(pl.invoiceId);
    const img = previewMap.get(pl.invoiceId);
    const dx = paperX + pl.drawMm.x * scale;
    const dy = paperY + pl.drawMm.y * scale;
    const dw = pl.drawMm.w * scale;
    const dh = pl.drawMm.h * scale;

    // 槽位参考淡框
    const sxSlot = paperX + pl.slotMm.x * scale;
    const sySlot = paperY + pl.slotMm.y * scale;
    ctx.strokeStyle = 'rgba(180, 138, 94, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sxSlot, sySlot, pl.slotMm.w * scale, pl.slotMm.h * scale);

    if (img) {
      const crop = autoCrop ? pl.crop : { x0: 0, y0: 0, x1: 1, y1: 1 };
      const srcX = img.width * crop.x0;
      const srcY = img.height * crop.y0;
      const srcW = Math.max(1, img.width * (crop.x1 - crop.x0));
      const srcH = Math.max(1, img.height * (crop.y1 - crop.y0));

      ctx.save();
      if (pl.rotated) {
        ctx.translate(dx + dw / 2, dy + dh / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, srcX, srcY, srcW, srcH, -dh / 2, -dw / 2, dh, dw);
      } else {
        ctx.drawImage(img, srcX, srcY, srcW, srcH, dx, dy, dw, dh);
      }
      ctx.restore();
    }

    // 异常票据红框醒目提醒（放在右上角小角标，绝不挡金额）
    // 状态角标严格放置在票面底部居中偏下（压在底边外框上），100% 避开票头、红章、票号、日期与金额
    const findings = audit.findingsById[pl.invoiceId] || [];
    const err = findings.find((f) => f.severity === 'error');
    const warn = findings.find((f) => f.severity === 'warn');
    if (err || warn) {
      ctx.save();
      ctx.strokeStyle = err ? '#cf463e' : '#cf7a1b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(dx + 1, dy + 1, dw - 2, dh - 2);
      ctx.restore();

      const tagLabel = err ? `⚠ ${err.label}` : `△ ${warn.label}`;
      ctx.font = `800 ${isCompact ? 9.5 : 11}px ${FONT_SANS}`;
      const tw = ctx.measureText(tagLabel).width + (isCompact ? 10 : 14);
      const th = isCompact ? 16 : 19;
      const tx = Math.round(dx + (dw - tw) / 2);
      const ty = Math.min(paperY + paperH - th - 2, Math.round(dy + dh - th * 0.72));
      roundRectPath(ctx, tx, ty, tw, th, 9);
      ctx.fillStyle = err ? '#cf463e' : '#cf7a1b';
      ctx.fill();
      ctx.strokeStyle = '#fffbf0';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fffbf0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagLabel, tx + tw / 2, ty + th / 2 + 0.5);
    } else if (inv?.hasBottomWhitespace && autoCrop) {
      // 已自动去白边的绿色小标
      const pct = Math.round((inv.cropBounds?.trimmedAreaRatio || 0.5) * 100);
      const tagLabel = `已去${pct}%白边`;
      ctx.font = `800 ${isCompact ? 9.5 : 10.5}px ${FONT_SANS}`;
      const tw = ctx.measureText(tagLabel).width + 12;
      const th = isCompact ? 16 : 18;
      const tx = Math.round(dx + (dw - tw) / 2);
      const ty = Math.min(paperY + paperH - th - 2, Math.round(dy + dh - th * 0.72));
      roundRectPath(ctx, tx, ty, tw, th, 8);
      ctx.fillStyle = '#3a8b5c';
      ctx.fill();
      ctx.strokeStyle = '#fffbf0';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fffbf0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagLabel, tx + tw / 2, ty + th / 2 + 0.5);
    }
  }

  // 5. 剪刀裁剪虚线
  if (showCutLines && activePage.cutLines.length > 0) {
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#cf7a1b';
    ctx.lineWidth = 1.4;
    for (const ln of activePage.cutLines) {
      const x1 = paperX + ln.x1Mm * scale;
      const y1 = paperY + ln.y1Mm * scale;
      const x2 = paperX + ln.x2Mm * scale;
      const y2 = paperY + ln.y2Mm * scale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // 剪刀图标标记
      ctx.fillStyle = '#cf7a1b';
      ctx.font = `700 ${isCompact ? 10 : 12}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (ln.axis === 'h') {
        ctx.fillText('✂', x1 + 9, y1 - 1);
      } else {
        ctx.fillText('✂', x1, y1 + 10);
      }
    }
    ctx.restore();
  }

  // 6. 纸张下方切割垫页码尺标注（处于纸张外侧，绝不遮挡发票）
  ctx.fillStyle = 'rgba(255, 251, 240, 0.92)';
  ctx.font = `700 ${isCompact ? 11 : 12}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const orientLabel = plan.orientation === 'landscape' ? 'A4 横向 297×210mm' : 'A4 纵向 210×297mm';
  ctx.fillText(
    `第 ${activePage.pageNumber} / ${plan.pages.length} 页 · ${orientLabel} · ${plan.layoutLabel}`,
    cssW / 2,
    paperY + paperH + Math.round(matPadBot / 2) + 1
  );
}

/**
 * 渲染可下载/可放进 PDF 第 1 页的高清「报销电子发票核对单 & 汇总清单」画布（1080×1420）。
 */
export function renderReimbursementReportCardCanvas(state) {
  const W = 1080;
  const activeInvoices = state.invoices.filter((x) => x.included !== false);
  const rowH = 54;
  const tableH = 56 + Math.max(1, Math.min(12, activeInvoices.length)) * rowH;
  const H = 740 + tableH + 94;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 暖草地波点底
  ctx.fillStyle = '#e7f1e3';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(82, 130, 88, 0.16)';
  for (let gx = 16; gx < W; gx += 24) {
    for (let gy = 16; gy < H; gy += 24) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 奶油主手账框
  const pad = 34;
  roundRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 22);
  ctx.fillStyle = '#fffbf0';
  ctx.fill();
  ctx.strokeStyle = '#8f5b38';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 顶栏木纹条
  const innerX = pad + 32;
  const innerW = W - (pad + 32) * 2;
  let curY = pad + 36;

  // 胶囊期号
  roundRectPath(ctx, innerX, curY, 174, 34, 17);
  ctx.fillStyle = '#f3be4b';
  ctx.fill();
  ctx.strokeStyle = '#b56c10';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#46260b';
  ctx.font = `800 16px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('懒人手工 · #005', innerX + 87, curY + 17);

  // 右上审核印章
  const passed = state.audit.errorCount === 0;
  roundRectPath(ctx, innerX + innerW - 210, curY - 2, 210, 40, 10);
  ctx.fillStyle = passed ? '#dff3e4' : '#fde7e4';
  ctx.fill();
  ctx.strokeStyle = passed ? '#3a8b5c' : '#cf463e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = passed ? '#25613e' : '#972822';
  ctx.font = `800 17px ${FONT_SANS}`;
  ctx.fillText(passed ? '✓ 核对全部通过' : `⚠ 拦截 ${state.audit.errorCount} 处雷区`, innerX + innerW - 105, curY + 18);

  curY += 54;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2719';
  ctx.font = `800 34px ${FONT_SANS}`;
  ctx.fillText('电子发票 A4 拼版与报销核对清单', innerX, curY);

  curY += 34;
  ctx.fillStyle = '#765c47';
  ctx.font = `600 16px ${FONT_SANS}`;
  ctx.fillText(
    `抬头：${state.profile.buyerName}   |   税号：${state.profile.buyerTaxId}   |   日期：${state.profile.referenceDate}`,
    innerX,
    curY
  );

  // 4 宫格关键数据卡
  curY += 30;
  const kpis = [
    {
      label: '报销总金额（含税）',
      val: formatYuan(state.audit.totalAmount),
      sub: `不含税 ${formatYuan(state.audit.preTaxAmount)} · 有效 ${state.audit.activeCount} 张`,
      bg: '#dff3e4',
      border: '#3a8b5c',
      ink: '#25613e',
    },
    {
      label: '可抵扣专票进项税',
      val: formatYuan(state.audit.deductibleTaxAmount),
      sub: `票面总税额 ${formatYuan(state.audit.taxAmount)}`,
      bg: '#e3f1fa',
      border: '#5596c7',
      ink: '#2f6996',
    },
    {
      label: 'A4 拼版省纸战绩',
      val: `${state.plan.rawSheets}张 → ${state.plan.packedSheets}页`,
      sub: `${state.plan.layoutLabel} · 省纸 ${state.plan.savedPercent}%`,
      bg: '#fff0cb',
      border: '#cf7a1b',
      ink: '#8a4a05',
    },
    {
      label: state.audit.errorCount > 0 ? '高危异常金额' : '异常票据剔除',
      val: state.audit.errorCount > 0 ? formatYuan(state.audit.riskyAmount) : `已剔除 ${state.audit.excludedCount} 张`,
      sub: state.audit.errorCount > 0 ? `${state.audit.errorCount} 处重复/错抬头待处理` : '0 重复 · 抬头税号全一致',
      bg: state.audit.errorCount > 0 ? '#fde7e4' : '#f3e8d2',
      border: state.audit.errorCount > 0 ? '#cf463e' : '#8f5b38',
      ink: state.audit.errorCount > 0 ? '#972822' : '#3b2719',
    },
  ];

  const cardGap = 14;
  const cardW = (innerW - cardGap * 3) / 4;
  const cardH = 114;
  kpis.forEach((k, idx) => {
    const cx = innerX + idx * (cardW + cardGap);
    roundRectPath(ctx, cx, curY, cardW, cardH, 14);
    ctx.fillStyle = k.bg;
    ctx.fill();
    ctx.strokeStyle = k.border;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#5e4634';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(k.label, cx + 14, curY + 26);

    ctx.fillStyle = k.ink;
    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.fillText(k.val, cx + 14, curY + 62);

    ctx.fillStyle = '#5e4634';
    ctx.font = `600 12.5px ${FONT_SANS}`;
    ctx.fillText(k.sub, cx + 14, curY + 94);
  });

  // 中段：左 A4 拼版预览缩图 + 右 费用分类占比条
  curY += cardH + 26;
  const midH = 290;
  const leftW = 490;
  const rightW = innerW - leftW - 24;

  // 左侧迷你 A4 切割垫展示
  roundRectPath(ctx, innerX, curY, leftW, midH, 14);
  ctx.fillStyle = '#487458';
  ctx.fill();
  ctx.strokeStyle = '#8f5b38';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const pm = state.plan.pageMm;
  const pScale = Math.min((leftW - 44) / pm.w, (midH - 52) / pm.h);
  const pw = pm.w * pScale;
  const ph = pm.h * pScale;
  const px = innerX + (leftW - pw) / 2;
  const py = curY + 18 + (midH - 46 - ph) / 2;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(px, py, pw, ph);
  const page0 = state.plan.pages[0];
  if (page0) {
    for (const pl of page0.placements) {
      const img = state.previewMap.get(pl.invoiceId);
      const dx = px + pl.drawMm.x * pScale;
      const dy = py + pl.drawMm.y * pScale;
      const dw = pl.drawMm.w * pScale;
      const dh = pl.drawMm.h * pScale;
      if (img) {
        const crop = state.autoCrop ? pl.crop : { x0: 0, y0: 0, x1: 1, y1: 1 };
        const sx = img.width * crop.x0;
        const sy = img.height * crop.y0;
        const sw = Math.max(1, img.width * (crop.x1 - crop.x0));
        const sh = Math.max(1, img.height * (crop.y1 - crop.y0));
        ctx.save();
        if (pl.rotated) {
          ctx.translate(dx + dw / 2, dy + dh / 2);
          ctx.rotate(Math.PI / 2);
          ctx.drawImage(img, sx, sy, sw, sh, -dh / 2, -dw / 2, dh, dw);
        } else {
          ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        }
        ctx.restore();
      }
    }
    if (state.showCutLines) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#cf7a1b';
      ctx.lineWidth = 1.4;
      for (const ln of page0.cutLines) {
        ctx.beginPath();
        ctx.moveTo(px + ln.x1Mm * pScale, py + ln.y1Mm * pScale);
        ctx.lineTo(px + ln.x2Mm * pScale, py + ln.y2Mm * pScale);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.fillStyle = '#fffbf0';
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(`第 1 页拼版示意（共 ${state.plan.packedSheets} 页 · ${state.plan.layoutLabel}）`, innerX + leftW / 2, curY + midH - 15);

  // 右侧费用分类汇总卡
  const rx = innerX + leftW + 24;
  roundRectPath(ctx, rx, curY, rightW, midH, 14);
  ctx.fillStyle = '#f8f0df';
  ctx.fill();
  ctx.strokeStyle = '#d9c29f';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2719';
  ctx.font = `800 18px ${FONT_SANS}`;
  ctx.fillText('按费用科目分类汇总', rx + 20, curY + 34);

  let barY = curY + 66;
  for (const cat of state.audit.categories) {
    const pct = Math.round(cat.ratio * 100);
    ctx.fillStyle = '#3b2719';
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(cat.label, rx + 20, barY);
    ctx.textAlign = 'right';
    ctx.font = `800 15px ${FONT_MONO}`;
    ctx.fillText(`${formatYuan(cat.amount)} (${pct}%)`, rx + rightW - 20, barY);

    const trackW = rightW - 40;
    roundRectPath(ctx, rx + 20, barY + 12, trackW, 14, 7);
    ctx.fillStyle = '#e7dbc6';
    ctx.fill();
    roundRectPath(ctx, rx + 20, barY + 12, Math.max(12, trackW * cat.ratio), 14, 7);
    ctx.fillStyle = cat.color;
    ctx.fill();
    barY += 50;
  }

  // 底部明细核对表
  curY += midH + 28;
  roundRectPath(ctx, innerX, curY, innerW, tableH, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d9c29f';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 表头
  roundRectPath(ctx, innerX, curY, innerW, 50, 14);
  ctx.fillStyle = '#f3e8d2';
  ctx.fill();
  const cols = [
    { x: innerX + 16, align: 'left', label: '#' },
    { x: innerX + 54, align: 'left', label: '核对状态' },
    { x: innerX + 164, align: 'left', label: '开票日期' },
    { x: innerX + 292, align: 'left', label: '商户与报销项目' },
    { x: innerX + 604, align: 'left', label: '票号后8位' },
    { x: innerX + 802, align: 'right', label: '税额' },
    { x: innerX + innerW - 18, align: 'right', label: '价税合计' },
  ];
  ctx.fillStyle = '#5e4634';
  ctx.font = `800 14px ${FONT_SANS}`;
  cols.forEach((c) => {
    ctx.textAlign = c.align;
    ctx.fillText(c.label, c.x, curY + 26);
  });

  const showList = activeInvoices.slice(0, 12);
  showList.forEach((inv, idx) => {
    const ry = curY + 52 + idx * rowH;
    if (idx > 0) {
      ctx.strokeStyle = '#eee3cf';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX + 10, ry);
      ctx.lineTo(innerX + innerW - 10, ry);
      ctx.stroke();
    }
    const findings = state.audit.findingsById[inv.id] || [];
    const err = findings.find((f) => f.severity === 'error');
    const midY = ry + rowH / 2;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#765c47';
    ctx.font = `700 14px ${FONT_MONO}`;
    ctx.fillText(String(idx + 1).padStart(2, '0'), cols[0].x, midY);

    // 状态胶囊
    const badgeW = 86;
    roundRectPath(ctx, cols[1].x, midY - 13, badgeW, 26, 13);
    ctx.fillStyle = err ? '#fde7e4' : '#dff3e4';
    ctx.fill();
    ctx.fillStyle = err ? '#972822' : '#25613e';
    ctx.font = `800 13px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(err ? err.label : '核对通过', cols[1].x + badgeW / 2, midY + 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#4a3525';
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(inv.issueDate || '—', cols[2].x, midY);

    ctx.fillStyle = '#2b2119';
    ctx.font = `700 15px ${FONT_SANS}`;
    const titleText = (inv.shortTitle || inv.sellerName || inv.filename).slice(0, 20);
    ctx.fillText(titleText, cols[3].x, midY);

    ctx.fillStyle = '#765c47';
    ctx.font = `600 13.5px ${FONT_MONO}`;
    const tail = inv.invoiceNumber ? `…${inv.invoiceNumber.slice(-8)}` : '手工录入';
    ctx.fillText(tail, cols[4].x, midY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#765c47';
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(formatYuan(inv.tax || 0), cols[5].x, midY);

    ctx.fillStyle = err ? '#cf463e' : '#25613e';
    ctx.font = `800 16px ${FONT_MONO}`;
    ctx.fillText(formatYuan(inv.amount || 0), cols[6].x, midY);
  });

  // 页脚声明
  ctx.textAlign = 'center';
  ctx.fillStyle = '#765c47';
  ctx.font = `600 13.5px ${FONT_SANS}`;
  ctx.fillText(
    '懒人手工日志 · 纯浏览器离线本地算账与 PDF 拼版（零上传服务器 · 数据不离机）',
    W / 2,
    H - pad - 24
  );

  return canvas;
}
