/**
 * 懒人手工 · #003 暖木手作绘本风渲染器（星露谷 × 动森风格）
 * 1. drawWalletDiorama: 荷包失血小屋（储蓄小猪罐 + 扣费小怪 + 手账小人 + 黑板零遮挡布局）
 * 2. drawCalendarHeatmap: 未来 12 个月扣费脉冲柱状图 + 12×31 扣费日热力矩阵
 * 3. renderCutReceiptCanvas: 一键导出高清「订阅断舍离省钱体检单」PNG 卡片
 */

import { CATEGORY_META } from './engine.mjs';

function setupCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(280, Math.round(rect.width));
  const h = Math.max(180, Math.round(rect.height));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fmtRmb(v) {
  const num = Number(v) || 0;
  if (Math.abs(num - Math.round(num)) < 0.01) {
    return `¥${Math.round(num).toLocaleString('zh-CN')}`;
  }
  return `¥${num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 1. 荷包体检小屋互动画布（严格分区防遮挡） */
export function drawWalletDiorama(canvas, report, tick = 0) {
  const { ctx, w, h } = setupCanvas(canvas);
  const isCompact = w < 460;
  const statusH = 26;
  const stageH = h - statusH;
  const deskY = stageH - (isCompact ? 34 : 48);

  const heavyBleed = report.zombieCount >= 3 || report.activeAnnual >= 4200;
  const healthy = report.zombieCount === 0 && report.activeAnnual < 2200;

  // Warm cottage wall background
  const wallGrad = ctx.createLinearGradient(0, 0, 0, deskY);
  wallGrad.addColorStop(0, '#fdf5e2');
  wallGrad.addColorStop(1, '#f4e6ca');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, stageH);

  // Subtle wood wall planks
  ctx.strokeStyle = 'rgba(143, 91, 56, 0.12)';
  ctx.lineWidth = 1;
  for (let px = 36; px < w; px += 36) {
    ctx.beginPath();
    ctx.moveTo(px, 18);
    ctx.lineTo(px, deskY);
    ctx.stroke();
  }

  // Top cozy scalloped awning (forest green + warm cream)
  const segW = isCompact ? 28 : 38;
  const awningH = isCompact ? 14 : 17;
  for (let sx = 0, idx = 0; sx < w + segW; sx += segW, idx += 1) {
    ctx.fillStyle = idx % 2 === 0 ? '#3a8b5c' : '#fff8e7';
    ctx.fillRect(sx, 0, segW, awningH - 4);
    ctx.beginPath();
    ctx.arc(sx + segW / 2, awningH - 4, segW / 2, 0, Math.PI);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, awningH + 3);
  ctx.lineTo(w, awningH + 3);
  ctx.stroke();

  // === ZONE A: Left Chalkboard (strict exclusion box) ===
  const boardX = 12;
  const boardY = awningH + 9;
  const boardW = isCompact ? 126 : 162;
  const boardH = isCompact ? 74 : 92;

  roundRect(ctx, boardX, boardY, boardW, boardH, 9);
  ctx.fillStyle = '#254233';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8f5b38';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f3be4b';
  ctx.font = `800 ${isCompact ? 12 : 14}px "PingFang SC", sans-serif`;
  ctx.fillText(`年流血 ${fmtRmb(report.activeAnnual)}`, boardX + 10, boardY + (isCompact ? 9 : 12));

  ctx.fillStyle = report.zombieCount > 0 ? '#ffb7ad' : '#b7ebc8';
  ctx.font = `700 ${isCompact ? 11 : 12.5}px "PingFang SC", sans-serif`;
  ctx.fillText(
    report.zombieCount > 0 ? `僵尸会员 ${report.zombieCount} 项` : '僵尸会员 已清空',
    boardX + 10,
    boardY + (isCompact ? 29 : 36)
  );

  ctx.fillStyle = '#fff8e7';
  ctx.font = `700 ${isCompact ? 11 : 12.5}px "PingFang SC", sans-serif`;
  ctx.fillText(`荷包健康 ${report.healthScore} 分`, boardX + 10, boardY + (isCompact ? 48 : 60));

  // === ZONE B: Right Sunlit Window (strictly right of chalkboard) ===
  const winX = boardX + boardW + (isCompact ? 14 : 26);
  const winY = awningH + 10;
  const winW = Math.max(110, w - winX - 16);
  const winH = Math.max(54, deskY - winY - (isCompact ? 34 : 52));

  roundRect(ctx, winX, winY, winW, winH, 8);
  const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
  if (healthy) {
    skyGrad.addColorStop(0, '#78bce6');
    skyGrad.addColorStop(1, '#daf1ff');
  } else if (heavyBleed) {
    skyGrad.addColorStop(0, '#a3b5c4');
    skyGrad.addColorStop(1, '#dfe6ec');
  } else {
    skyGrad.addColorStop(0, '#96c5e0');
    skyGrad.addColorStop(1, '#e8f4fa');
  }
  ctx.fillStyle = skyGrad;
  ctx.fill();
  ctx.strokeStyle = '#8f5b38';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Sun + drifting cloud inside window
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, winX + 2, winY + 2, winW - 4, winH - 4, 6);
  ctx.clip();
  ctx.fillStyle = heavyBleed ? 'rgba(243, 190, 75, 0.5)' : '#f6ca54';
  ctx.beginPath();
  ctx.arc(winX + winW - 22, winY + 18, isCompact ? 9 : 12, 0, Math.PI * 2);
  ctx.fill();

  const cloudShift = ((tick * 0.25) % (winW + 40)) - 20;
  ctx.fillStyle = 'rgba(255, 253, 245, 0.85)';
  ctx.beginPath();
  ctx.arc(winX + cloudShift, winY + 22, 10, 0, Math.PI * 2);
  ctx.arc(winX + cloudShift + 11, winY + 20, 12, 0, Math.PI * 2);
  ctx.arc(winX + cloudShift + 22, winY + 23, 9, 0, Math.PI * 2);
  ctx.fill();

  // Distant green meadow hills
  ctx.fillStyle = '#7bb87e';
  ctx.beginPath();
  ctx.ellipse(winX + winW * 0.35, winY + winH + 6, winW * 0.45, 22, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5fa168';
  ctx.beginPath();
  ctx.ellipse(winX + winW * 0.78, winY + winH + 8, winW * 0.38, 19, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Window muntin bar
  ctx.strokeStyle = '#8f5b38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.stroke();

  // === ZONE C: Wooden Desk Surface ===
  ctx.fillStyle = '#c88c56';
  ctx.fillRect(0, deskY, w, stageH - deskY);
  ctx.fillStyle = '#dfad79';
  ctx.fillRect(0, deskY, w, 6);
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, deskY);
  ctx.lineTo(w, deskY);
  ctx.stroke();

  // Potted cozy plant on far left of desk (safely below chalkboard)
  // === ZONE D: Handcrafted Ceramic Piggy Bank (Center Desk) ===
  const pigX = isCompact ? Math.max(boardX + boardW + 58, w * 0.56) : w * 0.50;
  const pigY = deskY - (isCompact ? 10 : 14);
  const pigR = isCompact ? 24 : 32;
  const breathe = Math.sin(tick * 0.08) * 1.4;

  // Potted cozy plant neatly placed on desk to the right of piggy bank (zero collision with left stamp)
  const potX = isCompact ? w - 88 : pigX + pigR + 46;
  const potY = deskY + 4;
  ctx.fillStyle = '#c4633e';
  roundRect(ctx, potX, potY - 13, 20, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#6b4125';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#3a8b5c';
  ctx.beginPath();
  ctx.ellipse(potX + 5, potY - 19, 6, 10, -0.45, 0, Math.PI * 2);
  ctx.ellipse(potX + 15, potY - 19, 6, 10, 0.45, 0, Math.PI * 2);
  ctx.ellipse(potX + 10, potY - 23, 5.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stacked gold coins next to piggy bank (grows taller when healthier / saved!)
  const coinStacks = healthy ? 5 : report.savedAnnual > 1000 ? 4 : 2;
  for (let c = 0; c < coinStacks; c += 1) {
    const cx = pigX - pigR - (isCompact ? 14 : 22);
    const cy = deskY + 2 - c * 4.5;
    ctx.fillStyle = '#f3be4b';
    ctx.beginPath();
    ctx.ellipse(cx, cy, isCompact ? 8 : 10, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c5a0a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Piggy feet
  ctx.fillStyle = '#d9836a';
  roundRect(ctx, pigX - pigR * 0.55, pigY + pigR * 0.55, 10, 12, 3);
  ctx.fill();
  roundRect(ctx, pigX + pigR * 0.25, pigY + pigR * 0.55, 10, 12, 3);
  ctx.fill();

  // Piggy body
  ctx.fillStyle = heavyBleed ? '#e9a295' : '#f2ae99';
  ctx.beginPath();
  ctx.ellipse(pigX, pigY + breathe, pigR * 1.12, pigR * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#733e2b';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Piggy ear + coin slot
  ctx.fillStyle = '#e5927c';
  ctx.beginPath();
  ctx.ellipse(pigX - pigR * 0.45, pigY - pigR * 0.72 + breathe, 7, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4f2a1d';
  roundRect(ctx, pigX - 8, pigY - pigR * 0.68 + breathe, 16, 3.5, 2);
  ctx.fill();

  // Piggy snout (left-facing)
  ctx.fillStyle = '#f8c3b3';
  ctx.beginPath();
  ctx.ellipse(pigX - pigR * 1.05, pigY + 2 + breathe, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#733e2b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#733e2b';
  ctx.beginPath();
  ctx.arc(pigX - pigR * 1.08, pigY + breathe, 1.8, 0, Math.PI * 2);
  ctx.arc(pigX - pigR * 0.96, pigY + breathe, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Piggy eye (worried X/curve when heavy bleed, happy arc when healthy)
  ctx.strokeStyle = '#3b2719';
  ctx.lineWidth = 2;
  if (healthy) {
    ctx.beginPath();
    ctx.arc(pigX - pigR * 0.55, pigY - 3 + breathe, 4, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#3b2719';
    ctx.beginPath();
    ctx.arc(pigX - pigR * 0.55, pigY - 4 + breathe, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Cute band-aid when zombie subs exist
    if (report.zombieCount > 0) {
      ctx.save();
      ctx.translate(pigX + pigR * 0.35, pigY - 4 + breathe);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#fff5df';
      roundRect(ctx, -10, -4.5, 20, 9, 3);
      ctx.fill();
      ctx.strokeStyle = '#b57b52';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // === ZONE E: Active Bleeding Tags (Strictly inside window sky, max 3 slots, ZERO chalkboard overlap) ===
  const activeBleeders = report.items
    .filter((it) => !it.cut && (it.level === 'zombie' || it.level === 'bleed'))
    .sort((a, b) => b.annualCost - a.annualCost)
    .slice(0, 3);

  if (activeBleeders.length > 0) {
    const slotSpan = Math.max(44, (winW - 16) / activeBleeders.length);
    activeBleeders.forEach((sub, idx) => {
      const bob = Math.sin(tick * 0.1 + idx * 1.9) * 3.5;
      const bx = winX + 8 + slotSpan * idx + slotSpan * 0.5;
      const by = winY + winH * 0.52 + bob;

      // Tiny bat wings
      ctx.fillStyle = '#733834';
      ctx.beginPath();
      ctx.ellipse(bx - 16, by - 2, 7, 4, -0.35, 0, Math.PI * 2);
      ctx.ellipse(bx + 16, by - 2, 7, 4, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Crisp price pill
      const tagText = `-${fmtRmb(sub.price)}`;
      ctx.font = `800 ${isCompact ? 10 : 11.5}px "PingFang SC", sans-serif`;
      const tw = ctx.measureText(tagText).width + 12;
      const th = isCompact ? 17 : 20;
      roundRect(ctx, bx - tw / 2, by - th / 2, tw, th, 99);
      ctx.fillStyle = '#cf463e';
      ctx.fill();
      ctx.strokeStyle = '#fff5ee';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fffdf7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, bx, by + 0.5);
    });
  } else if (report.savedAnnual > 0 || healthy) {
    // Cheerful floating golden sparkles inside window sky
    for (let s = 0; s < 4; s += 1) {
      const sx = winX + 26 + ((winW - 52) * s) / 3;
      const sy = winY + 20 + Math.sin(tick * 0.09 + s * 1.6) * 8;
      ctx.fillStyle = s % 2 === 0 ? '#f3be4b' : '#3a8b5c';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === ZONE F: Chibi Owner on Right Desk ===
  const ownerX = w - (isCompact ? 38 : 68);
  const ownerY = deskY - (isCompact ? 12 : 16);

  // Body sweater
  ctx.fillStyle = '#3a8b5c';
  roundRect(ctx, ownerX - 14, ownerY - 2, 28, 22, 8);
  ctx.fill();
  ctx.strokeStyle = '#254233';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head
  ctx.fillStyle = '#fce0c4';
  ctx.beginPath();
  ctx.arc(ownerX, ownerY - 12, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c3923';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cozy brown hair cap
  ctx.fillStyle = '#5c3923';
  ctx.beginPath();
  ctx.arc(ownerX, ownerY - 15, 13, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  // Face expression
  ctx.fillStyle = '#3b2719';
  ctx.beginPath();
  ctx.arc(ownerX - 4.5, ownerY - 11, 1.8, 0, Math.PI * 2);
  ctx.arc(ownerX + 4.5, ownerY - 11, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3b2719';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (healthy || report.savedAnnual > 0) {
    ctx.arc(ownerX, ownerY - 7, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
  } else {
    ctx.arc(ownerX, ownerY - 4, 3.5, 1.15 * Math.PI, 1.85 * Math.PI);
  }
  ctx.stroke();

  // Sweat drop when heavy bleed (tiny, strictly right of head)
  if (heavyBleed) {
    ctx.fillStyle = '#5596c7';
    ctx.beginPath();
    ctx.arc(ownerX + 15, ownerY - 16 + Math.sin(tick * 0.15) * 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // === ZONE G: Savings Seal Stamp (Strictly below chalkboard, left open wall strip, ZERO collision) ===
  if (report.savedAnnual > 0) {
    const stampX = boardX;
    const stampY = boardY + boardH + 8;
    const stampText = `已止血 +${fmtRmb(report.savedAnnual)}/年`;
    ctx.font = `800 ${isCompact ? 10.5 : 12}px "PingFang SC", sans-serif`;
    const sw = Math.min(boardW + 14, ctx.measureText(stampText).width + 16);
    const sh = isCompact ? 22 : 26;
    if (stampY + sh < deskY - 2) {
      roundRect(ctx, stampX, stampY, sw, sh, 7);
      ctx.fillStyle = '#dff3e4';
      ctx.fill();
      ctx.strokeStyle = '#25613e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#25613e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, stampX + sw / 2, stampY + sh / 2 + 0.5);
    }
  }

  // === Bottom Wood Status Bar ===
  ctx.fillStyle = '#6b4125';
  ctx.fillRect(0, stageH, w, statusH);
  ctx.fillStyle = '#fff8e7';
  ctx.font = `700 ${isCompact ? 10.5 : 12}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const leftMsg = report.worstVampire
    ? `头号吸血：${report.worstVampire.name}（${
        Number.isFinite(report.worstVampire.costPerUse)
          ? `单次 ${fmtRmb(report.worstVampire.costPerUse)}`
          : '全年0次使用'
      }）`
    : '当前账本为空，请在右侧勾选订阅';
  ctx.fillText(leftMsg, 10, stageH + statusH / 2 + 0.5, w - (isCompact ? 96 : 136));

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f3be4b';
  ctx.fillText(
    `在扣 ${report.activeCount} 项 · 已砍 ${report.cutCount} 项`,
    w - 10,
    stageH + statusH / 2 + 0.5
  );
}

/** 2. 未来 12 个月扣费脉冲柱状图 + 12×31 扣费日热力矩阵 */
export function drawCalendarHeatmap(canvas, report) {
  const { ctx, w, h } = setupCanvas(canvas);
  const isCompact = w < 460;

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, w, h);

  const padL = isCompact ? 34 : 44;
  const padR = 14;
  const padT = 26;
  const splitY = Math.round(h * 0.47);
  const plotW = w - padL - padR;

  const activeMonths = report.calendar.months;
  const grossMonths = report.calendarGross.months;
  const maxMonthVal = Math.max(
    100,
    ...activeMonths.map((m) => m.total),
    ...grossMonths.map((m) => m.total)
  );

  // Top title row
  ctx.font = `700 ${isCompact ? 10 : 11.5}px "PingFang SC", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#765c47';
  ctx.fillText(
    isCompact
      ? `12月脉冲（峰 ${report.calendar.peakMonth.label} ${fmtRmb(report.calendar.peakMonth.total)}）`
      : `12 个月实扣脉冲（峰值 ${report.calendar.peakMonth.label} ${fmtRmb(report.calendar.peakMonth.total)}）`,
    padL,
    6
  );
  if (report.cutCount > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#3a8b5c';
    ctx.fillText(isCompact ? `虚=砍前 实=砍后` : `虚框=砍前原扣 · 实柱=砍后实扣`, w - padR, 6);
  }

  // Bar chart region [padT .. splitY - 18]
  const barTop = padT + 4;
  const barBot = splitY - 18;
  const barH = Math.max(46, barBot - barTop);

  // Horizontal guide lines
  ctx.strokeStyle = '#efe3cb';
  ctx.lineWidth = 1;
  for (let g = 0; g <= 2; g += 1) {
    const gy = barBot - (barH * g) / 2;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(w - padR, gy);
    ctx.stroke();
    const tickVal = Math.round((maxMonthVal * g) / 2);
    ctx.fillStyle = '#8b725b';
    ctx.font = `600 ${isCompact ? 9.5 : 10.5}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : `${tickVal}`, padL - 5, gy);
  }

  const colW = plotW / 12;
  const barW = Math.max(10, Math.min(28, colW * 0.62));
  const peakIdx = report.calendar.peakMonth.month - 1;

  for (let i = 0; i < 12; i += 1) {
    const mAct = activeMonths[i];
    const mGro = grossMonths[i];
    const cx = padL + colW * i + colW / 2;

    // Gross dashed outline bar when cutCount > 0
    if (report.cutCount > 0 && mGro.total > mAct.total) {
      const gh = Math.max(2, (mGro.total / maxMonthVal) * barH);
      ctx.save();
      ctx.setLineDash([3, 2]);
      roundRect(ctx, cx - barW / 2, barBot - gh, barW, gh, 4);
      ctx.fillStyle = 'rgba(207, 70, 62, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(207, 70, 62, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Active solid bar
    const ah = mAct.total > 0 ? Math.max(3, (mAct.total / maxMonthVal) * barH) : 0;
    if (ah > 0) {
      roundRect(ctx, cx - barW / 2, barBot - ah, barW, ah, 4);
      const isPeak = mAct.month === report.calendar.peakMonth.month && mAct.total > 0;
      ctx.fillStyle = isPeak ? '#cf463e' : report.cutCount > 0 ? '#3a8b5c' : '#d98a2b';
      ctx.fill();
      if (isPeak) {
        ctx.fillStyle = '#972822';
        ctx.font = `800 ${isCompact ? 9.5 : 10.5}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`¥${Math.round(mAct.total)}`, cx, barBot - ah - 2);
      }
    }

    // Month label
    ctx.fillStyle = i === peakIdx && mAct.total > 0 ? '#972822' : '#765c47';
    ctx.font = `700 ${isCompact ? 9.5 : 10.5}px "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${mAct.month}月`, cx, barBot + 3);
  }

  // === Bottom Half: 12×31 Renewal Heatmap Matrix ===
  const hmTop = splitY + 22;
  const hmBot = h - 22;
  const hmH = Math.max(66, hmBot - hmTop);

  ctx.fillStyle = '#765c47';
  ctx.font = `700 ${isCompact ? 10 : 11}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    `扣费日热力阵（1–31号 · 最扎堆：每月 ${report.calendar.peakDay.day} 号，年扣 ${fmtRmb(report.calendar.peakDay.total)}）`,
    padL,
    hmTop - 3
  );

  // Build per-(month,day) amount lookup
  const cellGrid = Array.from({ length: 12 }, () => new Array(32).fill(0));
  const clampedGrid = Array.from({ length: 12 }, () => new Array(32).fill(false));
  let maxCellAmt = 30;
  for (let mi = 0; mi < 12; mi += 1) {
    for (const ev of activeMonths[mi].events) {
      cellGrid[mi][ev.day] += ev.amount;
      if (ev.clamped) clampedGrid[mi][ev.day] = true;
      if (cellGrid[mi][ev.day] > maxCellAmt) maxCellAmt = cellGrid[mi][ev.day];
    }
  }

  const cellW = plotW / 31;
  const cellH = hmH / 12;

  for (let mi = 0; mi < 12; mi += 1) {
    const mObj = activeMonths[mi];
    const ry = hmTop + mi * cellH;
    if (mi % 2 === 0) {
      ctx.fillStyle = '#8b725b';
      ctx.font = `600 ${isCompact ? 8.5 : 9.5}px "PingFang SC", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${mObj.month}月`, padL - 5, ry + cellH / 2);
    }

    for (let d = 1; d <= 31; d += 1) {
      const rx = padL + (d - 1) * cellW;
      if (d > mObj.daysInMonth) {
        ctx.fillStyle = '#f3ebdc';
        ctx.fillRect(rx + 0.8, ry + 0.8, Math.max(1, cellW - 1.6), Math.max(1, cellH - 1.6));
        continue;
      }
      const amt = cellGrid[mi][d];
      if (amt <= 0) {
        ctx.fillStyle = '#f8f2e4';
      } else {
        const ratio = Math.min(1, amt / maxCellAmt);
        if (ratio > 0.65) ctx.fillStyle = '#cf463e';
        else if (ratio > 0.3) ctx.fillStyle = '#e08d2d';
        else ctx.fillStyle = '#f3be4b';
      }
      roundRect(ctx, rx + 0.9, ry + 0.8, Math.max(1.5, cellW - 1.8), Math.max(1.5, cellH - 1.6), 2);
      ctx.fill();
      if (clampedGrid[mi][d]) {
        ctx.strokeStyle = '#25613e';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
  }

  // Day axis ticks (1, 5, 10, 15, 20, 25, 31)
  ctx.fillStyle = '#8b725b';
  ctx.font = `600 ${isCompact ? 9 : 10}px "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const d of [1, 5, 10, 15, 20, 25, 31]) {
    const dx = padL + (d - 0.5) * cellW;
    ctx.fillText(`${d}号`, dx, hmBot + 4);
  }
}

/** 3. 一键生成高清「订阅断舍离省钱体检单」可保存 PNG 卡片 */
export function renderCutReceiptCanvas(report, presetName = '我的离线账本') {
  const W = 760;
  const cutList = report.items.filter((it) => it.cut).sort((a, b) => b.annualCost - a.annualCost);
  const topBleeders = report.items
    .filter((it) => !it.cut)
    .sort((a, b) => b.annualCost - a.annualCost)
    .slice(0, 5);
  const listRows = cutList.length > 0 ? cutList.slice(0, 7) : topBleeders;
  const H = 610 + listRows.length * 46;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Meadow background + dots
  ctx.fillStyle = '#e7f1e3';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(82, 130, 88, 0.16)';
  for (let gx = 14; gx < W; gx += 20) {
    for (let gy = 14; gy < H; gy += 20) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer warm wood card
  roundRect(ctx, 26, 26, W - 52, H - 52, 22);
  ctx.fillStyle = '#fffbf0';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#8f5b38';
  ctx.stroke();

  // Top header pill & title
  roundRect(ctx, 56, 54, 152, 34, 17);
  ctx.fillStyle = '#f3be4b';
  ctx.fill();
  ctx.strokeStyle = '#b56c10';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#46260b';
  ctx.font = '800 15px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('懒人手工 · #003', 56 + 76, 54 + 17);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#3b2719';
  ctx.font = '900 30px "PingFang SC", sans-serif';
  ctx.fillText('自动续费“吸血”体检单', 56, 120);

  ctx.fillStyle = '#765c47';
  ctx.font = '600 15px "PingFang SC", sans-serif';
  ctx.fillText(`账本画像：${presetName} ｜ 荷包健康分：${report.healthScore} / 100`, 56, 156);

  // 3-column summary boxes
  const boxes = [
    {
      label: '原账单年流血',
      val: fmtRmb(report.grossAnnual),
      sub: `等效 ${fmtRmb(report.grossMonthlyAvg)}/月`,
      bg: '#fff5f3',
      bd: '#df8c86',
      ink: '#cf463e',
    },
    {
      label: report.savedAnnual > 0 ? '断舍离年立省' : '僵尸白送钱',
      val: report.savedAnnual > 0 ? `+${fmtRmb(report.savedAnnual)}` : fmtRmb(report.zombieAnnualBleed),
      sub:
        report.savedAnnual > 0
          ? `已砍 ${report.cutCount} 项 · 剩 ${fmtRmb(report.activeAnnual)}/年`
          : `${report.zombieCount} 项僵尸会员可立砍`,
      bg: '#edf9f0',
      bd: '#6ab285',
      ink: '#25613e',
    },
    {
      label: `5 年复利(${report.opp5yActive.annualReturnPct}%)`,
      val: fmtRmb(report.savedAnnual > 0 ? report.opp5ySaved.futureValue : report.opp5yActive.futureValue),
      sub: report.savedAnnual > 0 ? '5 年真实复利止血' : '5 年总机会成本',
      bg: '#fff8e3',
      bd: '#dfb061',
      ink: '#9c5a0a',
    },
  ];

  const boxW = (W - 112 - 24) / 3;
  boxes.forEach((b, i) => {
    const bx = 56 + i * (boxW + 12);
    const by = 186;
    roundRect(ctx, bx, by, boxW, 108, 14);
    ctx.fillStyle = b.bg;
    ctx.fill();
    ctx.strokeStyle = b.bd;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#765c47';
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(b.label, bx + 14, by + 26);

    ctx.fillStyle = b.ink;
    ctx.font = '900 28px "PingFang SC", sans-serif';
    ctx.fillText(b.val, bx + 14, by + 62);

    ctx.fillStyle = '#765c47';
    ctx.font = '600 12.5px "PingFang SC", sans-serif';
    ctx.fillText(b.sub, bx + 14, by + 91);
  });

  // Equivalents highlight bar
  const eqSource = report.savedAnnual > 0 ? report.equivalentsSaved : report.equivalentsActive;
  const eqTitle = report.savedAnnual > 0 ? '这笔省下来的钱，每年白赚：' : '每年悄悄流走的钱，等于白送：';
  roundRect(ctx, 56, 314, W - 112, 66, 12);
  ctx.fillStyle = '#f8f0df';
  ctx.fill();
  ctx.strokeStyle = '#d9c29f';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#5b3e26';
  ctx.font = '700 14px "PingFang SC", sans-serif';
  ctx.fillText(eqTitle, 74, 336);
  ctx.fillStyle = '#25613e';
  ctx.font = '800 16.5px "PingFang SC", sans-serif';
  ctx.fillText(
    `${eqSource[0].display} ${eqSource[0].name}  ｜  ${eqSource[1].display} ${eqSource[1].name}  ｜  ${eqSource[3].display} ${eqSource[3].name}`,
    74,
    361
  );

  // List heading
  ctx.fillStyle = '#3b2719';
  ctx.font = '800 17px "PingFang SC", sans-serif';
  ctx.fillText(
    cutList.length > 0 ? `✂ 本次断舍离清单（共砍掉 ${cutList.length} 项）` : '🩸 头号扣费排行榜（建议优先复查）',
    56,
    414
  );

  let curY = 440;
  for (const item of listRows) {
    roundRect(ctx, 56, curY, W - 112, 38, 9);
    ctx.fillStyle = item.cut ? '#edf8f0' : '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = item.cut ? '#8bc9a1' : '#e2cfa8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cat = CATEGORY_META[item.category] || CATEGORY_META.ai_office;
    ctx.fillStyle = cat.color;
    ctx.beginPath();
    ctx.arc(74, curY + 19, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3b2719';
    ctx.font = '800 14.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.name}（${item.channel}）`, 88, curY + 20);

    ctx.fillStyle = '#765c47';
    ctx.font = '600 13px "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    const cpu = Number.isFinite(item.costPerUse) ? `单次 ¥${item.costPerUse.toFixed(0)}` : '年用0次';
    ctx.fillText(`${cpu}  ·  ${fmtRmb(item.annualCost)}/年`, W - 74, curY + 20);
    curY += 46;
  }

  // Footer note
  ctx.textAlign = 'left';
  ctx.fillStyle = '#765c47';
  ctx.font = '600 13px "PingFang SC", sans-serif';
  ctx.fillText('纯本地离线计算 · 零上传零云端 · 微信/支付宝免密退订路径已在工具内附齐', 56, H - 72);
  ctx.fillStyle = '#3a8b5c';
  ctx.font = '700 13px "PingFang SC", sans-serif';
  ctx.fillText('https://sage-carbon.github.io/lazycrafter/apps/003-subscription-bleed-audit/', 56, H - 48);

  return canvas;
}
