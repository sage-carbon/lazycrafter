import { formatWan, formatYuan, formatMonthsSpan } from './engine.mjs';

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

function drawPill(ctx, x, y, text, bg, border, ink, font = '800 12px "PingFang SC", sans-serif', padX = 10, h = 24) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const w = tw + padX * 2;
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h / 2 + 0.5);
  ctx.restore();
  return w;
}

function drawCloud(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 253, 245, 0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy, 13 * scale, 0, Math.PI * 2);
  ctx.arc(cx + 12 * scale, cy - 4 * scale, 15 * scale, 0, Math.PI * 2);
  ctx.arc(cx + 26 * scale, cy, 12 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCottage(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#b45c3c';
  ctx.strokeStyle = '#5c361e';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 64, 4, 14, 26, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 250, 236, 0.85)';
  ctx.beginPath();
  ctx.arc(73, -4, 5, 0, Math.PI * 2);
  ctx.arc(80, -13, 6.5, 0, Math.PI * 2);
  ctx.fill();

  roundRectPath(ctx, 12, 34, 78, 56, 6);
  ctx.fillStyle = '#fff3d6';
  ctx.fill();
  ctx.strokeStyle = '#6f4326';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#d7ab76';
  ctx.fillRect(14, 72, 74, 16);

  ctx.beginPath();
  ctx.moveTo(2, 38);
  ctx.lineTo(51, 4);
  ctx.lineTo(100, 38);
  ctx.closePath();
  ctx.fillStyle = '#c85a3a';
  ctx.fill();
  ctx.strokeStyle = '#5c361e';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.strokeStyle = '#f4c17a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(10, 37);
  ctx.lineTo(51, 9);
  ctx.lineTo(92, 37);
  ctx.stroke();

  roundRectPath(ctx, 24, 54, 22, 36, 11);
  ctx.fillStyle = '#8f5b38';
  ctx.fill();
  ctx.strokeStyle = '#4e2e19';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f5cb5c';
  ctx.beginPath();
  ctx.arc(40, 73, 2.3, 0, Math.PI * 2);
  ctx.fill();

  roundRectPath(ctx, 56, 48, 24, 22, 4);
  ctx.fillStyle = '#ffe588';
  ctx.fill();
  ctx.strokeStyle = '#6f4326';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(68, 48);
  ctx.lineTo(68, 70);
  ctx.moveTo(56, 59);
  ctx.lineTo(80, 59);
  ctx.stroke();

  ctx.fillStyle = '#c66d42';
  ctx.beginPath();
  ctx.moveTo(92, 78);
  ctx.lineTo(104, 78);
  ctx.lineTo(102, 90);
  ctx.lineTo(94, 90);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5c361e';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#3f965f';
  ctx.beginPath();
  ctx.arc(98, 73, 7, 0, Math.PI * 2);
  ctx.arc(93, 75, 5, 0, Math.PI * 2);
  ctx.arc(103, 75, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawChibiOwner(ctx, cx, cy, verdictCode, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 39, 25, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  roundRectPath(ctx, -14, 6, 28, 26, 10);
  ctx.fillStyle = verdictCode === 'invest_wins' ? '#4a8ec2' : '#3a8b5c';
  ctx.fill();
  ctx.strokeStyle = '#3b2719';
  ctx.lineWidth = 2;
  ctx.stroke();

  roundRectPath(ctx, -12, 5, 24, 7, 4);
  ctx.fillStyle = '#f3be4b';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -10, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe1be';
  ctx.fill();
  ctx.strokeStyle = '#3b2719';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -13, 17, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(14, -13);
  ctx.quadraticCurveTo(6, -20, 0, -14);
  ctx.quadraticCurveTo(-7, -20, -15, -13);
  ctx.closePath();
  ctx.fillStyle = '#5c3a23';
  ctx.fill();

  ctx.fillStyle = 'rgba(235, 118, 104, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-9, -6, 3.4, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -6, 3.4, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b2719';
  ctx.fillStyle = '#3b2719';
  ctx.lineWidth = 2;
  if (verdictCode === 'close_call') {
    ctx.beginPath();
    ctx.arc(-6, -10, 2, 0, Math.PI * 2);
    ctx.arc(6, -10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(4, -3);
    ctx.stroke();
    ctx.fillStyle = '#5eb6e8';
    ctx.beginPath();
    ctx.moveTo(15, -22);
    ctx.quadraticCurveTo(19, -16, 15, -14);
    ctx.quadraticCurveTo(11, -16, 15, -22);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-6, -10, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -10, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  if (verdictCode === 'invest_wins') {
    ctx.fillStyle = '#f5c242';
    ctx.strokeStyle = '#9c6510';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(20, 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6b3e06';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', 20, 12.5);
  } else {
    roundRectPath(ctx, 13, 8, 13, 16, 3);
    ctx.fillStyle = '#fff9e6';
    ctx.fill();
    ctx.strokeStyle = '#3a8b5c';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#3a8b5c';
    ctx.fillRect(16, 13, 7, 2);
    ctx.fillRect(16, 17, 5, 2);
  }
  ctx.restore();
}

function drawSpeechBubble(ctx, x, y, w, h, text, accentColor) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y + h - 1);
  ctx.lineTo(x + w * 0.5, y + h + 7);
  ctx.lineTo(x + w * 0.56, y + h - 1);
  ctx.closePath();
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#3b2719';
  ctx.font = '800 12px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  ctx.restore();
}

function drawChalkboard(ctx, x, y, w, h, result, compact = false) {
  const { kpis, params, verdictCode } = result;
  ctx.save();

  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#8f5b38';
  ctx.fill();
  roundRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.fillStyle = '#1f4031';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 245, 218, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const innerX = x + 16;
  const innerW = w - 32;
  const badgeBg = verdictCode === 'invest_wins' ? '#5596c7' : verdictCode === 'close_call' ? '#f3be4b' : '#3a8b5c';
  const badgeInk = verdictCode === 'close_call' ? '#3b2719' : '#fffdf6';
  const badgeLabel = verdictCode === 'invest_wins' ? '留钱理财反超' : verdictCode === 'close_call' ? '临界胶着区间' : '缩年限稳赢理财';

  drawPill(ctx, innerX, y + 13, badgeLabel, badgeBg, null, badgeInk, '800 11.5px "PingFang SC", sans-serif', 10, 22);

  const beText = `临界年化 ${kpis.breakEvenInvestRate.toFixed(2)}%`;
  ctx.font = '700 11.5px "PingFang SC", sans-serif';
  const beW = ctx.measureText(beText).width + 16;
  drawPill(ctx, x + w - 16 - beW, y + 13, beText, 'rgba(255,248,225,0.14)', 'rgba(243,190,75,0.65)', '#f7dc8d', '700 11.5px "PingFang SC", sans-serif', 8, 22);

  const heroNum = verdictCode === 'invest_wins'
    ? `留钱多赚 ${formatWan(Math.abs(kpis.shortenNetAdvCents))}`
    : `同口径多赚 ${formatWan(Math.max(0, kpis.shortenNetAdvCents))}`;
  ctx.fillStyle = '#fff9ea';
  ctx.font = compact ? '800 22px "PingFang SC", sans-serif' : '800 26px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(heroNum, innerX, y + 43);

  ctx.fillStyle = '#cbe7d4';
  ctx.font = compact ? '600 12px "PingFang SC", sans-serif' : '600 13px "PingFang SC", sans-serif';
  ctx.fillText(`省息 ${formatWan(kpis.shortenInterestSavedCents)}  ·  ${kpis.effectiveShortenLabel}`, innerX, y + (compact ? 72 : 79));

  const barY = y + h - (compact ? 36 : 44);
  const barH = 12;
  const origInt = Math.max(1, result.baseline.totalInterestCents);
  const remainRatio = Math.max(0.08, Math.min(1, result.shorten.totalInterestCents / origInt));

  ctx.fillStyle = 'rgba(255, 250, 236, 0.14)';
  roundRectPath(ctx, innerX, barY, innerW, barH, 6);
  ctx.fill();

  const keptW = Math.round(innerW * remainRatio);
  roundRectPath(ctx, innerX, barY, keptW, barH, 6);
  ctx.fillStyle = '#e07256';
  ctx.fill();
  if (innerW - keptW > 6) {
    roundRectPath(ctx, innerX + keptW + 2, barY, Math.max(4, innerW - keptW - 2), barH, 5);
    ctx.fillStyle = '#5ac486';
    ctx.fill();
  }

  ctx.fillStyle = '#f3e7ce';
  ctx.font = '600 11px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`原定总息 ${formatWan(origInt)}`, innerX, barY + 15);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8ce3ae';
  ctx.fillText(`当前理财 ${params.investRate.toFixed(2)}%`, innerX + innerW, barY + 15);
  ctx.restore();
}

export function renderDiorama(canvas, result) {
  if (!canvas || !result) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = Math.max(300, Math.round(canvas.clientWidth || 720));
  const isMobile = cssW < 520;
  const cssH = isMobile ? 292 : 212;

  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, cssH);
  skyGrad.addColorStop(0, '#cfeaf7');
  skyGrad.addColorStop(0.55, '#e7f5e8');
  skyGrad.addColorStop(1, '#d3e9c8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, cssW, cssH);

  drawCloud(ctx, cssW * 0.12, 28, 0.9);
  drawCloud(ctx, cssW * 0.35, 20, 0.72);
  if (isMobile) drawCloud(ctx, cssW * 0.75, 26, 0.82);

  const hillY = isMobile ? 104 : 146;
  ctx.fillStyle = '#9fd18d';
  ctx.beginPath();
  ctx.moveTo(0, hillY);
  ctx.quadraticCurveTo(cssW * 0.25, hillY - 18, cssW * 0.52, hillY - 2);
  ctx.quadraticCurveTo(cssW * 0.8, hillY + 12, cssW, hillY - 10);
  ctx.lineTo(cssW, cssH);
  ctx.lineTo(0, cssH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e7d2a8';
  ctx.beginPath();
  ctx.ellipse(isMobile ? 86 : 112, hillY + 34, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const { verdictCode, kpis } = result;
  const bubbleText = verdictCode === 'invest_wins'
    ? '留钱买理财更赚!'
    : verdictCode === 'close_call'
      ? '收益打平先留现'
      : `省息${formatWan(kpis.shortenInterestSavedCents, 1)}!`;

  if (isMobile) {
    drawCottage(ctx, 14, 34, 0.96);
    const chibiX = Math.min(cssW - 76, Math.max(190, cssW * 0.69));
    drawChibiOwner(ctx, chibiX, 92, verdictCode, 0.96);
    const bw = Math.min(138, cssW - 168);
    const bx = Math.min(cssW - bw - 12, Math.max(142, chibiX - bw / 2));
    drawSpeechBubble(ctx, bx, 18, bw, 28, bubbleText, verdictCode === 'invest_wins' ? '#5596c7' : '#3a8b5c');
    drawChalkboard(ctx, 12, 144, cssW - 24, 136, result, true);
  } else {
    const leftW = Math.round(cssW * 0.44);
    const cottageScale = Math.min(1.16, Math.max(0.92, leftW / 280));
    drawCottage(ctx, 20, 62, cottageScale);
    const chibiX = Math.min(leftW - 58, Math.max(166, leftW * 0.72));
    drawChibiOwner(ctx, chibiX, 138, verdictCode, 1.05);
    const bw = 136;
    const bx = Math.min(leftW - bw - 8, Math.max(122, chibiX - bw / 2));
    drawSpeechBubble(ctx, bx, 56, bw, 30, bubbleText, verdictCode === 'invest_wins' ? '#5596c7' : '#3a8b5c');
    const boardX = Math.round(cssW * 0.46);
    drawChalkboard(ctx, boardX, 16, cssW - boardX - 16, cssH - 32, result, false);
  }
}

function spreadLabelYs(items, minY, maxY, minGap = 20) {
  const sorted = items.map((it, idx) => ({ ...it, idx })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y - sorted[i - 1].y < minGap) sorted[i].y = sorted[i - 1].y + minGap;
  }
  if (sorted.length > 0 && sorted[sorted.length - 1].y > maxY) {
    sorted[sorted.length - 1].y = maxY;
    for (let i = sorted.length - 2; i >= 0; i--) {
      if (sorted[i + 1].y - sorted[i].y < minGap) sorted[i].y = sorted[i + 1].y - minGap;
    }
  }
  for (const it of sorted) it.y = Math.max(minY, Math.min(maxY, it.y));
  return sorted;
}

function drawGridY(ctx, padL, padT, plotW, plotH, minVal, maxVal, fmtFn) {
  ctx.save();
  ctx.font = '600 11px "PingFang SC", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const val = maxVal - (maxVal - minVal) * t;
    const y = padT + plotH * t;
    ctx.strokeStyle = 'rgba(143, 91, 56, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillStyle = '#765c47';
    ctx.fillText(fmtFn(val), padL - 8, y);
  }
  ctx.restore();
}

function drawYearAxis(ctx, padL, axisY, plotW, termYears) {
  ctx.save();
  ctx.fillStyle = '#765c47';
  ctx.font = '600 11px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const step = termYears <= 15 ? 3 : 5;
  for (let yr = 0; yr <= termYears; yr += step) {
    const x = padL + (yr / termYears) * plotW;
    ctx.fillText(yr === 0 ? '起点' : `第${yr}年`, x, axisY + 8);
  }
  ctx.restore();
}

export function renderChart(canvas, result, chartMode = 'networth') {
  if (!canvas || !result) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = Math.max(300, Math.round(canvas.clientWidth || 720));
  const isMobile = cssW < 520;
  const cssH = isMobile ? 286 : 316;

  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, cssW, cssH);

  const padL = isMobile ? 48 : 60;
  const padR = isMobile ? 96 : 138;
  const padT = 36;
  const padB = 34;
  const plotW = Math.max(120, cssW - padL - padR);
  const plotH = Math.max(120, cssH - padT - padB);

  if (chartMode === 'sweep') {
    drawSweepChart(ctx, result, padL, padT, plotW, plotH, isMobile);
    return;
  }
  if (chartMode === 'balance') {
    drawBalanceChart(ctx, result, padL, padT, plotW, plotH, isMobile);
    return;
  }
  drawNetWorthChart(ctx, result, padL, padT, plotW, plotH, isMobile);
}

function drawNetWorthChart(ctx, result, padL, padT, plotW, plotH, isMobile) {
  const series = result.netWorth.series;
  const totalMonths = series.length;
  const allVals = [];
  for (const pt of series) {
    allVals.push(pt.nwShortenCents, pt.nwReduceReinvestCents, pt.nwBaselineCents, pt.nwReduceSpendCents);
  }
  let minV = Math.min(...allVals);
  let maxV = Math.max(...allVals);
  const span = Math.max(1000000, maxV - minV);
  minV -= span * 0.08;
  maxV += span * 0.1;

  const toX = (m) => padL + ((m - 1) / Math.max(1, totalMonths - 1)) * plotW;
  const toY = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;

  drawGridY(ctx, padL, padT, plotW, plotH, minV, maxV, (v) => `${(v / 1000000).toFixed(0)}万`);

  if (minV < 0 && maxV > 0) {
    const y0 = toY(0);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(111, 67, 38, 0.35)';
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(padL + plotW, y0);
    ctx.stroke();
    ctx.restore();
  }

  if (result.params.prepayEvents.length > 0) {
    const ev0 = result.params.prepayEvents[0];
    const x0 = toX(ev0.month);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#cf7a1b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, padT);
    ctx.lineTo(x0, padT + plotH);
    ctx.stroke();
    ctx.restore();
    const tag = result.params.prepayEvents.length > 1
      ? `共${result.params.prepayEvents.length}次还${formatWan(result.kpis.totalPrepaidCents, 0)}`
      : `第${ev0.month}期还${ev0.amountWan}万`;
    const tx = Math.min(padL + plotW - 96, Math.max(padL, x0 - 40));
    drawPill(ctx, tx, 6, tag, '#fff0cb', '#cf7a1b', '#7b4308', '800 11px "PingFang SC", sans-serif', 8, 22);
  }

  const lines = [
    { key: 'nwReduceSpendCents', label: '减月供·花掉', short: '花掉', color: '#cf463e', width: 2, dash: [6, 4] },
    { key: 'nwBaselineCents', label: '留钱理财', short: '理财', color: '#3f84bd', width: 2.6, dash: [] },
    { key: 'nwReduceReinvestCents', label: '减月供·定投', short: '定投', color: '#d98a1a', width: 2.4, dash: [] },
    { key: 'nwShortenCents', label: '缩年限', short: '缩年', color: '#2f8252', width: 3.2, dash: [] },
  ];

  for (const ln of lines) {
    ctx.save();
    ctx.strokeStyle = ln.color;
    ctx.lineWidth = ln.width;
    if (ln.dash.length) ctx.setLineDash(ln.dash);
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = toX(pt.month);
      const y = toY(pt[ln.key]);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  const last = series[series.length - 1];
  const rawLabels = lines.map((ln) => ({
    label: isMobile ? ln.short : ln.label,
    val: formatWan(last[ln.key], 1),
    color: ln.color,
    y: toY(last[ln.key]),
  }));
  const placed = spreadLabelYs(rawLabels, padT + 10, padT + plotH - 8, isMobile ? 22 : 24);
  for (const item of placed) {
    const endX = padL + plotW;
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(endX, toY(last[lines[item.idx].key]), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = isMobile ? '800 10.5px "PingFang SC", sans-serif' : '800 11.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${item.label} ${item.val}`, endX + 8, item.y);
  }

  drawYearAxis(ctx, padL, padT + plotH, plotW, result.params.termYears);
}

function drawBalanceChart(ctx, result, padL, padT, plotW, plotH, isMobile) {
  const series = result.netWorth.series;
  const totalMonths = series.length;
  const maxV = Math.max(1000000, result.baseline.initialPrincipalCents * 1.05);
  const toX = (m) => padL + ((m - 1) / Math.max(1, totalMonths - 1)) * plotW;
  const toY = (v) => padT + ((maxV - v) / maxV) * plotH;

  drawGridY(ctx, padL, padT, plotW, plotH, 0, maxV, (v) => `${(v / 1000000).toFixed(0)}万`);

  ctx.save();
  ctx.beginPath();
  series.forEach((pt, idx) => {
    const x = toX(pt.month);
    const y = toY(pt.balBaselineCents);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  for (let i = series.length - 1; i >= 0; i--) {
    ctx.lineTo(toX(series[i].month), toY(series[i].balShortenCents));
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(58, 139, 92, 0.14)';
  ctx.fill();
  ctx.restore();

  const curves = [
    { key: 'balBaselineCents', label: '原计划本金', color: '#8f5b38', width: 2.2, dash: [6, 4] },
    { key: 'balReduceCents', label: '减月供本金', color: '#d98a1a', width: 2.4, dash: [] },
    { key: 'balShortenCents', label: '缩年限本金', color: '#2f8252', width: 3.2, dash: [] },
  ];
  for (const c of curves) {
    ctx.save();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = c.width;
    if (c.dash.length) ctx.setLineDash(c.dash);
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = toX(pt.month);
      const y = toY(pt[c.key]);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  drawPill(ctx, padL, 6, result.kpis.effectiveShortenLabel, '#dff3e4', '#3a8b5c', '#1f5a38', '800 11.5px "PingFang SC", sans-serif', 10, 22);

  const rx = padL + plotW + 10;
  ctx.font = isMobile ? '700 10.5px "PingFang SC", sans-serif' : '700 11.5px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  curves.forEach((c, idx) => {
    const yy = padT + 26 + idx * 26;
    ctx.fillStyle = c.color;
    ctx.fillRect(rx, yy - 2, 12, 4);
    ctx.fillText(isMobile ? c.label.slice(0, 3) : c.label, rx + 16, yy);
  });
  drawYearAxis(ctx, padL, padT + plotH, plotW, result.params.termYears);
}

function drawSweepChart(ctx, result, padL, padT, plotW, plotH, isMobile) {
  const pts = result.yieldSweep;
  const vals = pts.flatMap((p) => [p.shortenAdvCents, p.reduceReinvestAdvCents]);
  let minV = Math.min(0, ...vals);
  let maxV = Math.max(0, ...vals);
  const span = Math.max(1000000, maxV - minV);
  minV -= span * 0.1;
  maxV += span * 0.12;

  const toX = (r) => padL + (r / 6.0) * plotW;
  const toY = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;
  const be = Math.min(6, Math.max(0, result.kpis.breakEvenInvestRate));
  const beX = toX(be);

  ctx.fillStyle = 'rgba(58, 139, 92, 0.09)';
  ctx.fillRect(padL, padT, Math.max(0, beX - padL), plotH);
  ctx.fillStyle = 'rgba(85, 150, 199, 0.09)';
  ctx.fillRect(beX, padT, Math.max(0, padL + plotW - beX), plotH);

  drawGridY(ctx, padL, padT, plotW, plotH, minV, maxV, (v) => `${v >= 0 ? '+' : ''}${(v / 1000000).toFixed(0)}万`);

  const y0 = toY(0);
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(padL, y0);
  ctx.lineTo(padL + plotW, y0);
  ctx.stroke();
  ctx.restore();

  const drawLine = (key, color, w) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = toX(p.ratePct);
      const y = toY(p[key]);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  };
  drawLine('reduceReinvestAdvCents', '#d98a1a', 2.4);
  drawLine('shortenAdvCents', '#2f8252', 3.2);

  ctx.fillStyle = '#f3be4b';
  ctx.strokeStyle = '#3b2719';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(beX, y0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const curR = Math.min(6, Math.max(0, result.params.investRate));
  const curX = toX(curR);
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = '#cf463e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(curX, padT);
  ctx.lineTo(curX, padT + plotH);
  ctx.stroke();
  ctx.restore();

  drawPill(ctx, padL, 6, `盈亏临界年化 ${result.kpis.breakEvenInvestRate.toFixed(2)}%`, '#fff0cb', '#b56c10', '#46260b', '800 11px "PingFang SC", sans-serif', 8, 22);

  const rx = padL + plotW + 10;
  ctx.font = isMobile ? '700 10.5px "PingFang SC", sans-serif' : '700 11.5px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2f8252';
  ctx.fillText(isMobile ? '— 缩年限' : '— 缩年限净差', rx, padT + 26);
  ctx.fillStyle = '#d98a1a';
  ctx.fillText(isMobile ? '— 减月供' : '— 减月供净差', rx, padT + 50);
  ctx.fillStyle = '#cf463e';
  ctx.fillText(isMobile ? `¦ 现${curR.toFixed(1)}%` : `¦ 当前理财 ${curR.toFixed(1)}%`, rx, padT + 74);

  ctx.fillStyle = '#765c47';
  ctx.font = '600 11px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let r = 0; r <= 6; r += 1) {
    ctx.fillText(`${r}%`, toX(r), padT + plotH + 8);
  }
}

/**
 * 离屏渲染高清晰度「房贷提前还贷体检成绩单」PNG DataURL（960x1040，零列碰撞）
 */
export function renderScorecardPng(result) {
  const W = 960;
  const H = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 草地米纸底色 + 顶边遮阳篷
  ctx.fillStyle = '#e7f1e3';
  ctx.fillRect(0, 0, W, H);
  const seg = 48;
  for (let x = 0; x < W; x += seg) {
    ctx.fillStyle = (x / seg) % 2 === 0 ? '#3a8b5c' : '#f3be4b';
    ctx.fillRect(x, 0, seg, 16);
  }

  // 暖木主卡片
  roundRectPath(ctx, 36, 36, W - 72, H - 72, 20);
  ctx.fillStyle = '#fffbf0';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#8f5b38';
  ctx.stroke();

  drawPill(ctx, 68, 66, '懒人手工 · #006 房贷提前还贷体检单', '#f3be4b', '#b56c10', '#46260b', '800 18px "PingFang SC", sans-serif', 16, 36);

  const { params, kpis, verdictHeadline, verdictDetail, strategies, comboAudit } = result;
  ctx.fillStyle = '#3b2719';
  ctx.font = '800 36px "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(verdictHeadline, 68, 120);

  ctx.fillStyle = '#6f5540';
  ctx.font = '600 18px "PingFang SC", sans-serif';
  ctx.fillText(verdictDetail.slice(0, 44), 68, 172);
  if (verdictDetail.length > 44) {
    ctx.fillText(verdictDetail.slice(44), 68, 200);
  }

  // 贷款条件摘要胶囊带
  roundRectPath(ctx, 68, 240, W - 136, 68, 12);
  ctx.fillStyle = '#f3e8d2';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c8ab82';
  ctx.stroke();
  ctx.fillStyle = '#3b2719';
  ctx.font = '700 17px "PingFang SC", sans-serif';
  const loanLine = `商贷 ${params.commercialWan}万(${params.commercialRate}%) + 公积金 ${params.providentWan}万(${params.providentRate}%) · ${params.termYears}年 · 累计提前还 ${formatWan(kpis.totalPrepaidCents, 1)} · 理财 ${params.investRate.toFixed(2)}%`;
  ctx.fillText(loanLine, 88, 263);

  // 4项核心大数卡
  const shortSub = kpis.allMonthsSaved > 0 ? '全部提前结清' : kpis.commMonthsSaved > 0 ? '商贷提前清零' : '期限不变';
  const cards = [
    { label: '缩年限少付利息', val: formatWan(kpis.shortenInterestSavedCents), sub: '总利息显著减少', tone: '#25613e', bg: '#dff3e4' },
    { label: '缩短还款期限', val: formatMonthsSpan(kpis.effectiveMonthsSaved), sub: shortSub, tone: '#8c530b', bg: '#fff0cb' },
    { label: '盈亏临界理财年化', val: `${kpis.breakEvenInvestRate.toFixed(2)}%`, sub: `当前理财 ${params.investRate.toFixed(2)}%`, tone: '#275c85', bg: '#e3f1fa' },
    { label: '减月供首月降幅', val: `-¥${formatYuan(kpis.monthlyPaymentDropCents)}/月`, sub: `省息 ${formatWan(kpis.reduceInterestSavedCents)}`, tone: '#972822', bg: '#fde7e4' },
  ];
  const cw = (W - 136 - 36) / 4;
  cards.forEach((c, idx) => {
    const cx = 68 + idx * (cw + 12);
    roundRectPath(ctx, cx, 326, cw, 114, 14);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.strokeStyle = '#b48a5e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6b4f3a';
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.fillText(c.label, cx + 14, 342);
    ctx.fillStyle = c.tone;
    let fz = 23;
    while (fz > 16) {
      ctx.font = `800 ${fz}px "PingFang SC", sans-serif`;
      if (ctx.measureText(c.val).width <= cw - 26) break;
      fz -= 1;
    }
    ctx.fillText(c.val, cx + 14, 372);
    ctx.fillStyle = '#765c47';
    ctx.font = '600 13px "PingFang SC", sans-serif';
    ctx.fillText(c.sub, cx + 14, 410);
  });

  // 4条路线同口径PK成绩表
  ctx.fillStyle = '#3b2719';
  ctx.font = '800 21px "PingFang SC", sans-serif';
  ctx.fillText('四条路线 · 30 年同口径等现金流账单', 68, 464);

  const cols = [68, 318, 462, 606, 750];
  const headers = ['路线策略', '累计总利息', '相对省息', '后月供', '同口径净胜负'];
  roundRectPath(ctx, 68, 502, W - 136, 44, 10);
  ctx.fillStyle = '#244636';
  ctx.fill();
  ctx.fillStyle = '#fff9ea';
  ctx.font = '800 16px "PingFang SC", sans-serif';
  headers.forEach((h, i) => ctx.fillText(h, cols[i] + 12, 515));

  strategies.forEach((st, idx) => {
    const ry = 556 + idx * 62;
    roundRectPath(ctx, 68, ry, W - 136, 54, 10);
    ctx.fillStyle = st.isWinner ? '#dff3e4' : idx % 2 === 0 ? '#faf2e1' : '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = st.isWinner ? '#3a8b5c' : '#d9c29f';
    ctx.lineWidth = st.isWinner ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#3b2719';
    ctx.font = st.isWinner ? '800 17px "PingFang SC", sans-serif' : '700 16px "PingFang SC", sans-serif';
    ctx.fillText(`${st.isWinner ? '★ ' : ''}${st.name}`, cols[0] + 12, ry + 18);
    ctx.fillText(formatWan(st.totalInterestCents), cols[1] + 12, ry + 18);
    ctx.fillStyle = st.interestSavedCents > 0 ? '#25613e' : '#765c47';
    ctx.fillText(st.interestSavedCents > 0 ? `省 ${formatWan(st.interestSavedCents)}` : '基准 0', cols[2] + 12, ry + 18);
    ctx.fillStyle = '#3b2719';
    ctx.fillText(`¥${formatYuan(st.monthlyPaymentAfterCents)}`, cols[3] + 12, ry + 18);
    ctx.fillStyle = st.netAdvVsBaselineCents > 0 ? '#25613e' : st.netAdvVsBaselineCents < 0 ? '#b3322a' : '#275c85';
    const advStr = st.netAdvVsBaselineCents === 0 ? '基准 0' : `${st.netAdvVsBaselineCents > 0 ? '+' : ''}${formatWan(st.netAdvVsBaselineCents)}`;
    ctx.fillText(advStr, cols[4] + 12, ry + 18);
  });

  // 防坑提示框
  roundRectPath(ctx, 68, 822, W - 136, 118, 14);
  ctx.fillStyle = '#fff0cb';
  ctx.fill();
  ctx.strokeStyle = '#cf7a1b';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#7b4308';
  ctx.font = '800 18px "PingFang SC", sans-serif';
  ctx.fillText('算账照妖镜 · 本次测算避坑提醒', 88, 840);
  ctx.fillStyle = '#4e3118';
  ctx.font = '600 16px "PingFang SC", sans-serif';
  const tip1 = `1. 表面利息差 ${formatWan(kpis.nominalInterestGapShortenVsReduce)}，同口径定投真实差距 ${formatWan(kpis.trueWealthGapShortenVsReduceReinvest)}；但减月供若花掉将漏出 ${formatWan(kpis.spendLeakTotalCents)}。`;
  const tip2 = comboAudit.hasCombo
    ? `2. 组合贷务必先还高息商贷！若错选先还低息公积金，光利息就白亏 ${formatWan(comboAudit.wrongOrderLossCents)}。`
    : `2. 第 ${params.prepayEvents[0]?.month || params.elapsedMonths} 期已还总息 ${kpis.paidInterestRatioPct}%，但无违约金时提前还贷等效年化仍是 ${kpis.breakEvenInvestRate.toFixed(2)}%。`;
  ctx.fillText(tip1, 88, 874);
  ctx.fillText(tip2, 88, 904);

  ctx.fillStyle = '#765c47';
  ctx.font = '600 15px "PingFang SC", sans-serif';
  ctx.fillText('纯前端本地整数分推演 · 零上传免注册 · 懒人手工日志', 68, 962);
  return canvas.toDataURL('image/png');
}
