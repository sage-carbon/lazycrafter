// HiDPI Canvas 2D Renderer: Stardew Valley x Animal Crossing 40m^2 Community Cafe Diorama
// + Handcrafted Parchment Cashflow Death-Line Chart.

const HAIR_COLORS = ["#4a3222", "#2d231e", "#7a4c2a", "#b6783b", "#3d4a58", "#65392a"];
const SKIN_COLORS = ["#f9d8b8", "#f3c59c", "#ffe2c6", "#e8b389"];
const SHIRT_COLORS = ["#3a8b5c", "#5596c7", "#d67b3c", "#cf463e", "#8f5b38", "#6a8e4e", "#c98b2c"];

function fitCanvas(canvas) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(260, Math.floor(rect.width));
  const h = Math.max(180, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawCloud(ctx, x, y, s = 1, alpha = 0.92) {
  ctx.fillStyle = `rgba(255, 253, 245, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
  ctx.arc(x + 9 * s, y - 3 * s, 10 * s, 0, Math.PI * 2);
  ctx.arc(x + 20 * s, y, 8 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawPottedPlant(ctx, x, bottomY, s = 1) {
  ctx.fillStyle = "#c96240";
  ctx.beginPath();
  ctx.roundRect(x - 6 * s, bottomY - 9 * s, 12 * s, 9 * s, 2 * s);
  ctx.fill();
  ctx.strokeStyle = "#5c331e";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = "#df7a56";
  ctx.fillRect(x - 7.5 * s, bottomY - 11.5 * s, 15 * s, 3 * s);
  ctx.strokeRect(x - 7.5 * s, bottomY - 11.5 * s, 15 * s, 3 * s);

  ctx.fillStyle = "#3a8b5c";
  ctx.beginPath();
  ctx.arc(x - 5 * s, bottomY - 16 * s, 5.2 * s, 0, Math.PI * 2);
  ctx.arc(x + 5 * s, bottomY - 16 * s, 5.2 * s, 0, Math.PI * 2);
  ctx.arc(x, bottomY - 21 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#265c3c";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = "#6bc07f";
  ctx.beginPath();
  ctx.arc(x - 1.5 * s, bottomY - 22.5 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawVillager(ctx, x, y, opts = {}) {
  const {
    seed = 1,
    scale = 1,
    apron = false,
    rider = false,
    seated = false,
    animT = 0,
    bubble = "",
  } = opts;
  const bob = seated ? Math.sin(animT * 0.004 + seed) * 0.8 : Math.sin(animT * 0.007 + seed * 1.9) * 1.5;
  const yy = y + bob;
  const s = scale;

  if (!seated) {
    ctx.fillStyle = "rgba(66, 42, 24, 0.18)";
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 7 * s, 2.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const shirt = rider ? "#f3be4b" : apron ? "#fff7e6" : SHIRT_COLORS[seed % SHIRT_COLORS.length];
  const hair = HAIR_COLORS[(seed * 2) % HAIR_COLORS.length];
  const skin = SKIN_COLORS[(seed * 3) % SKIN_COLORS.length];

  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(x - 6.5 * s, yy - 13 * s, 13 * s, 11.5 * s, 4 * s);
  ctx.fill();
  ctx.strokeStyle = "#462e1d";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (apron) {
    ctx.fillStyle = "#3a8b5c";
    ctx.beginPath();
    ctx.roundRect(x - 4.8 * s, yy - 10 * s, 9.6 * s, 8.5 * s, 2 * s);
    ctx.fill();
    ctx.strokeStyle = "#245739";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, yy - 18.5 * s, 6.4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#462e1d";
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (rider) {
    ctx.fillStyle = "#f3be4b";
    ctx.beginPath();
    ctx.arc(x, yy - 20.5 * s, 6.9 * s, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    ctx.strokeStyle = "#8a5a12";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#d98d1f";
    ctx.fillRect(x - 4.5 * s, yy - 28 * s, 2.5 * s, 3 * s);
    ctx.fillRect(x + 2 * s, yy - 28 * s, 2.5 * s, 3 * s);
  } else {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(x, yy - 19.8 * s, 6.5 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
  }

  ctx.fillStyle = "#3b2719";
  ctx.beginPath();
  ctx.arc(x - 2.1 * s, yy - 18.2 * s, 0.95 * s, 0, Math.PI * 2);
  ctx.arc(x + 2.1 * s, yy - 18.2 * s, 0.95 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(222, 114, 102, 0.48)";
  ctx.beginPath();
  ctx.arc(x - 3.6 * s, yy - 16.8 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.arc(x + 3.6 * s, yy - 16.8 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.fill();

  if (bubble) {
    const bx = x;
    const by = yy - 33 * s + Math.sin(animT * 0.008 + seed) * 1.8;
    ctx.fillStyle = "#fffdf6";
    ctx.strokeStyle = bubble === "!" || bubble === "-22%" ? "#cf463e" : "#8f5b38";
    ctx.lineWidth = 1.3;
    const bw = bubble.length >= 3 ? 28 * s : 20 * s;
    ctx.beginPath();
    ctx.roundRect(bx - bw / 2, by - 7.5 * s, bw, 14 * s, 6 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bubble === "!" || bubble === "-22%" ? "#cf463e" : bubble === "♥" ? "#d95b52" : "#3a8b5c";
    ctx.font = `800 ${Math.round(9 * s)}px "PingFang SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bubble, bx, by - 0.2 * s);
  }
}

function drawPendantLamp(ctx, x, topY, lit, dim) {
  ctx.strokeStyle = "#5c3b23";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, topY + 18);
  ctx.stroke();

  if (lit && !dim) {
    const glow = ctx.createRadialGradient(x, topY + 28, 3, x, topY + 34, 46);
    glow.addColorStop(0, "rgba(255, 224, 130, 0.45)");
    glow.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, topY + 34, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = dim ? "#7e6b5b" : "#f3be4b";
  ctx.strokeStyle = "#5c3b23";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 10, topY + 26);
  ctx.lineTo(x + 10, topY + 26);
  ctx.lineTo(x + 6, topY + 17);
  ctx.lineTo(x - 6, topY + 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawCafeDiorama(canvas, snap, animT = 0) {
  const { ctx, w, h } = fitCanvas(canvas);
  const st = snap.lastDayState || {};
  const weather = st.weather || "sunny";
  const isRain = weather === "rain" || weather === "storm";
  const isBankrupt = snap.bankrupt;
  const isDanger = !isBankrupt && snap.cash < 15000;
  const compact = w < 460;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  if (isBankrupt) {
    skyGrad.addColorStop(0, "#9ca6ad");
    skyGrad.addColorStop(1, "#cfd4d2");
  } else if (weather === "storm") {
    skyGrad.addColorStop(0, "#7594a8");
    skyGrad.addColorStop(1, "#b1c6cf");
  } else if (weather === "rain") {
    skyGrad.addColorStop(0, "#98b8ca");
    skyGrad.addColorStop(1, "#d3e4e8");
  } else if (weather === "cloudy") {
    skyGrad.addColorStop(0, "#bdd8e6");
    skyGrad.addColorStop(1, "#e8f2e4");
  } else {
    skyGrad.addColorStop(0, "#9cd3f0");
    skyGrad.addColorStop(1, "#e5f5dd");
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  if (!isRain && !isBankrupt) {
    const sunX = w - 42;
    const sunY = 30;
    ctx.fillStyle = "rgba(255, 224, 118, 0.35)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f9d667";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  const cloudShift = (animT * 0.012) % (w + 90);
  drawCloud(ctx, (cloudShift % (w + 80)) - 40, 26, 0.9, isRain ? 0.55 : 0.9);
  drawCloud(ctx, ((cloudShift + w * 0.45) % (w + 80)) - 40, 38, 0.72, isRain ? 0.45 : 0.85);

  const floorY = h - 40;
  ctx.fillStyle = isRain ? "#b5c4ab" : "#c7ddb8";
  ctx.fillRect(0, floorY, w, h - floorY);

  const padX = compact ? 10 : 22;
  const shopX = padX;
  const shopW = w - padX * 2;
  const roofY = 44;
  const interiorTop = roofY + 26;
  const interiorH = floorY - interiorTop;

  ctx.fillStyle = isBankrupt ? "#dfd8cc" : isDanger ? "#fff3e6" : "#fff9ec";
  ctx.fillRect(shopX, interiorTop, shopW, interiorH);

  const wainscotY = floorY - Math.round(interiorH * 0.34);
  ctx.fillStyle = "#e8d2af";
  ctx.fillRect(shopX, wainscotY, shopW, floorY - wainscotY);
  ctx.strokeStyle = "#c9a87c";
  ctx.lineWidth = 1;
  for (let vx = shopX + 18; vx < shopX + shopW; vx += 20) {
    ctx.beginPath();
    ctx.moveTo(vx, wainscotY);
    ctx.lineTo(vx, floorY);
    ctx.stroke();
  }
  ctx.fillStyle = "#b88652";
  ctx.fillRect(shopX, wainscotY - 3, shopW, 4);

  ctx.fillStyle = "#c79663";
  ctx.fillRect(shopX, floorY - 6, shopW, 7);

  const winX = shopX + Math.round(shopW * 0.44);
  const winW = Math.round(shopW * 0.30);
  const winY = interiorTop + 16;
  const winH = Math.min(70, Math.round(interiorH * 0.44));
  ctx.fillStyle = isRain ? "#8fafc2" : isBankrupt ? "#b7c0c4" : "#bfe3f5";
  ctx.fillRect(winX, winY, winW, winH);
  ctx.fillStyle = isRain ? "#4e7c5a" : "#5aa469";
  ctx.beginPath();
  ctx.arc(winX + winW * 0.25, winY + winH, 18, Math.PI, 0);
  ctx.arc(winX + winW * 0.65, winY + winH, 22, Math.PI, 0);
  ctx.fill();
  if (isRain) {
    ctx.strokeStyle = "rgba(235, 248, 255, 0.75)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      const rx = winX + ((i * 19 + animT * 0.05) % winW);
      const ry = winY + ((i * 13 + animT * 0.14) % winH);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 2.6;
  ctx.strokeRect(winX, winY, winW, winH);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.stroke();

  const boardX = shopX + 12;
  const boardW = Math.min(118, Math.round(shopW * 0.30));
  const boardY = interiorTop + 14;
  const boardH = Math.min(56, Math.round(interiorH * 0.36));
  ctx.fillStyle = "#2f4739";
  ctx.beginPath();
  ctx.roundRect(boardX, boardY, boardW, boardH, 5);
  ctx.fill();
  ctx.strokeStyle = "#8f5b38";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = "#f9efc7";
  ctx.font = `700 ${compact ? 9.5 : 10.5}px "PingFang SC", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`均价 ¥${snap.params.avgPrice}`, boardX + 8, boardY + 6);
  ctx.fillStyle = "#9de0b0";
  ctx.font = `600 ${compact ? 8.5 : 9.5}px "PingFang SC", sans-serif`;
  ctx.fillText(`保命 ${snap.unitEcon.cashBreakevenDaily}杯/天`, boardX + 8, boardY + 22);
  ctx.fillStyle = "#f3be4b";
  ctx.fillText(`回本 ${snap.unitEcon.trueBreakevenDaily}杯/天`, boardX + 8, boardY + 37);

  drawPendantLamp(ctx, shopX + shopW * 0.22, interiorTop, true, isBankrupt);
  drawPendantLamp(ctx, shopX + shopW * 0.58, interiorTop, true, isBankrupt);
  drawPendantLamp(ctx, shopX + shopW * 0.84, interiorTop, true, isBankrupt);

  const counterX = shopX + 12;
  const counterW = Math.round(shopW * 0.36);
  const counterTopY = floorY - 34;

  const baristaBusy = (st.overflowCups || 0) > 8;
  const baristaBubble = isBankrupt
    ? "!"
    : snap.activeShocks?.machineDownDaysLeft > 0
      ? "修!"
      : baristaBusy
        ? "忙!"
        : st.mood === "happy"
          ? "♥"
          : "";
  drawVillager(ctx, counterX + counterW * 0.34, counterTopY + 4, {
    seed: 2,
    scale: compact ? 0.88 : 1.0,
    apron: true,
    seated: true,
    animT,
    bubble: baristaBubble,
  });
  if (snap.params.staffCount >= 1 && !compact) {
    drawVillager(ctx, counterX + counterW * 0.72, counterTopY + 4, {
      seed: 5,
      scale: 0.94,
      apron: true,
      seated: true,
      animT,
    });
  }

  ctx.fillStyle = "#a66c41";
  ctx.beginPath();
  ctx.roundRect(counterX, counterTopY, counterW, 30, 4);
  ctx.fill();
  ctx.strokeStyle = "#5c371d";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#dfbe93";
  ctx.fillRect(counterX - 3, counterTopY - 4, counterW + 6, 7);
  ctx.strokeRect(counterX - 3, counterTopY - 4, counterW + 6, 7);

  const machX = counterX + 10;
  const machY = counterTopY - 22;
  ctx.fillStyle = snap.activeShocks?.machineDownDaysLeft > 0 ? "#cf463e" : "#d9e2e6";
  ctx.beginPath();
  ctx.roundRect(machX, machY, 26, 18, 3);
  ctx.fill();
  ctx.strokeStyle = "#4c5a63";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#8f5b38";
  ctx.fillRect(machX + 4, machY + 3, 18, 4);
  if (!isBankrupt && snap.day > 0 && !(snap.activeShocks?.machineDownDaysLeft > 0)) {
    for (let s = 0; s < 3; s++) {
      const phase = (animT * 0.002 + s * 0.33) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.7})`;
      ctx.beginPath();
      ctx.arc(machX + 10 + s * 4, machY - 3 - phase * 16, 2.5 + phase * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "rgba(255, 252, 240, 0.7)";
  ctx.strokeStyle = "#7a5b40";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(counterX + counterW - 18, counterTopY - 4, 11, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#d9923b";
  ctx.beginPath();
  ctx.ellipse(counterX + counterW - 18, counterTopY - 6, 6, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  drawPottedPlant(ctx, shopX + shopW - 16, floorY - 5, compact ? 0.85 : 1.0);
  drawPottedPlant(ctx, counterX + counterW + 14, floorY - 5, compact ? 0.78 : 0.9);

  const dineCups = snap.day === 0 ? 22 : (st.dineInCups || 0);
  const customerSlots = compact ? 2 : 3;
  const activeCustomers = isBankrupt ? 0 : Math.min(customerSlots, Math.max(0, Math.round(dineCups / 14)));
  const seatBaseX = counterX + counterW + (compact ? 26 : 38);
  const seatSpacing = Math.min(68, (shopW * 0.36) / Math.max(1, customerSlots));

  for (let i = 0; i < customerSlots; i++) {
    const tx = seatBaseX + i * seatSpacing;
    ctx.fillStyle = "#8f5b38";
    ctx.fillRect(tx - 2, floorY - 22, 4, 17);
    ctx.fillStyle = "#dfbe93";
    ctx.beginPath();
    ctx.roundRect(tx - 15, floorY - 25, 30, 6, 3);
    ctx.fill();
    ctx.strokeStyle = "#6b4125";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (i < activeCustomers) {
      drawVillager(ctx, tx, floorY - 24, {
        seed: i + 11 + (snap.day % 5),
        scale: compact ? 0.85 : 0.95,
        seated: true,
        animT,
        bubble: i === 0 && st.mood === "happy" ? "☕" : i === 0 && isRain ? "☂" : "",
      });
      ctx.fillStyle = "#fffef9";
      ctx.fillRect(tx + 4, floorY - 30, 5, 5);
      ctx.strokeStyle = "#6b4125";
      ctx.strokeRect(tx + 4, floorY - 30, 5, 5);
    }
  }

  const delCups = snap.day === 0 ? 16 : (st.deliveryCups || 0);
  const shelfX = shopX + shopW - (compact ? 56 : 78);
  ctx.fillStyle = "#b88652";
  ctx.fillRect(shelfX, floorY - 34, 28, 29);
  ctx.strokeStyle = "#5c371d";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(shelfX, floorY - 34, 28, 29);
  const bags = isBankrupt ? 0 : Math.min(4, Math.max(0, Math.round(delCups / 12)));
  for (let b = 0; b < bags; b++) {
    ctx.fillStyle = "#e6be8a";
    ctx.fillRect(shelfX + 3 + (b % 2) * 12, floorY - 31 + Math.floor(b / 2) * 13, 9, 10);
    ctx.strokeStyle = "#7a522a";
    ctx.lineWidth = 1;
    ctx.strokeRect(shelfX + 3 + (b % 2) * 12, floorY - 31 + Math.floor(b / 2) * 13, 9, 10);
  }
  if (!isBankrupt && delCups >= 10) {
    drawVillager(ctx, shelfX - 16, floorY - 6, {
      seed: 9,
      scale: compact ? 0.85 : 0.96,
      rider: true,
      animT,
      bubble: snap.params.deliveryRatio >= 0.50 ? `-${Math.round(snap.params.platformCommission * 100)}%` : "",
    });
  }

  ctx.strokeStyle = "#6b4125";
  ctx.lineWidth = 3;
  ctx.strokeRect(shopX, interiorTop, shopW, interiorH);

  const stripeCount = Math.max(8, Math.floor(shopW / 32));
  const stripeW = shopW / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? (isBankrupt ? "#7d8882" : "#3a8b5c") : "#fff8e8";
    ctx.fillRect(shopX + i * stripeW, roofY, stripeW + 0.5, 22);
    ctx.beginPath();
    ctx.arc(shopX + (i + 0.5) * stripeW, roofY + 22, stripeW * 0.5, 0, Math.PI);
    ctx.fill();
  }
  ctx.strokeStyle = "#5c371d";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(shopX, roofY, shopW, 22);

  const signW = compact ? 156 : 196;
  const signX = w / 2 - signW / 2;
  ctx.fillStyle = "#8f5b38";
  ctx.beginPath();
  ctx.roundRect(signX, 12, signW, 28, 8);
  ctx.fill();
  ctx.strokeStyle = "#4d2d16";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = "#fff8e4";
  ctx.font = `800 ${compact ? 11.5 : 13}px "PingFang SC", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(isBankrupt ? "旺铺转让 · 现金断链" : "40㎡ 社区咖啡馆沙盘", w / 2, 26);

  if (isRain && !isBankrupt) {
    ctx.strokeStyle = "rgba(180, 220, 240, 0.45)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      const rx = ((i * 47 + animT * 0.08) % (w + 40)) - 20;
      const ry = (i * 31 + animT * 0.22) % floorY;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 13);
      ctx.stroke();
    }
  }

  if (isBankrupt) {
    ctx.save();
    const stampX = compact ? w * 0.61 : w * 0.56;
    const stampY = compact ? interiorTop + interiorH * 0.62 : interiorTop + interiorH * 0.48;
    const sw = compact ? 182 : 228;
    const sh = compact ? 46 : 54;
    ctx.translate(stampX, stampY);
    ctx.rotate(-0.07);
    ctx.fillStyle = "#fde7e4";
    ctx.strokeStyle = "#cf463e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-sw / 2, -sh / 2, sw, sh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b52f28";
    ctx.font = `900 ${compact ? 14 : 18}px "PingFang SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`第 ${snap.bankruptMonth} 个月现金断链`, 0, compact ? -7 : -6);
    ctx.font = `700 ${compact ? 9.5 : 11}px "PingFang SC", sans-serif`;
    ctx.fillText("旺铺转让 · 装修与转让费成沉没成本", 0, compact ? 11 : 14);
    ctx.restore();
  }

  if (st.shockBanner && !isBankrupt) {
    const isGood = st.shockBanner.includes("爆火");
    ctx.fillStyle = isGood ? "#dff3e4" : "#fde7e4";
    ctx.strokeStyle = isGood ? "#3a8b5c" : "#cf463e";
    ctx.lineWidth = 1.6;
    const bw = Math.min(shopW - 20, 168);
    ctx.beginPath();
    ctx.roundRect(shopX + 10, roofY + 30, bw, 22, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isGood ? "#245c3b" : "#a82d26";
    ctx.font = `800 11px "PingFang SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(st.shockBanner, shopX + 10 + bw / 2, roofY + 41);
  }

  ctx.fillStyle = "#fffbf0";
  ctx.fillRect(0, floorY + 2, w, h - floorY - 2);
  ctx.strokeStyle = "#d9c29f";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, floorY + 2);
  ctx.lineTo(w, floorY + 2);
  ctx.stroke();

  const hudY = floorY + (h - floorY) / 2 + 1;
  ctx.textBaseline = "middle";
  ctx.font = `800 ${compact ? 11 : 12.5}px "PingFang SC", sans-serif`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#3b2719";
  const dayLabel =
    snap.day === 0
      ? "待开业 · 第0天（已掏开业费）"
      : `第${st.monthIndex}月·${st.monthShort} 第${st.dayOfMonth}天 · ${st.weatherLabel}`;
  ctx.fillText(dayLabel, 12, hudY);

  ctx.textAlign = "right";
  const rightText =
    snap.day === 0
      ? `开业活钱 ¥${Math.round(snap.cash).toLocaleString()}`
      : `今日 ${st.cupsSold}杯（堂${st.dineInCups}/外${st.deliveryCups}）`;
  ctx.fillStyle = isBankrupt ? "#cf463e" : "#3a8b5c";
  ctx.fillText(rightText, w - 12, hudY);
}

export function drawCashflowChart(canvas, snap, benchmarkRows = [], showCompare = false) {
  const { ctx, w, h } = fitCanvas(canvas);
  const compact = w < 440;

  ctx.fillStyle = "#fffdf6";
  ctx.fillRect(0, 0, w, h);

  const padL = compact ? 46 : 56;
  const padR = 16;
  const padT = 26;
  const padB = 30;
  const plotW = Math.max(80, w - padL - padR);
  const plotH = Math.max(80, h - padT - padB);

  // Build daily points starting at Day 0
  const pts = [{ day: 0, cash: snap.opening.workingCashDay0 }];
  for (const d of snap.dailyHistory) {
    pts.push({ day: d.day, cash: d.cash });
  }

  // Compute Y bounds across current line (and optional compare lines)
  let minVal = Math.min(-18000, snap.opening.workingCashDay0, snap.minCash);
  let maxVal = Math.max(90000, snap.opening.workingCashDay0 * 1.25, snap.peakCash);
  if (showCompare && benchmarkRows.length > 0) {
    for (const r of benchmarkRows) {
      minVal = Math.min(minVal, r.minCash, r.endCash);
      maxVal = Math.max(maxVal, r.workingCashDay0, r.endCash, ...r.monthlyEndCash);
    }
  }
  const span = Math.max(40000, maxVal - minVal);
  const yMin = Math.floor((minVal - span * 0.08) / 10000) * 10000;
  const yMax = Math.ceil((maxVal + span * 0.10) / 10000) * 10000;

  const xOfDay = (day) => padL + (day / 360) * plotW;
  const yOfVal = (val) => padT + ((yMax - val) / (yMax - yMin)) * plotH;

  const yZero = yOfVal(0);

  // Red danger zone below ¥0
  if (yZero < padT + plotH) {
    ctx.fillStyle = "rgba(207, 70, 62, 0.10)";
    ctx.fillRect(padL, Math.max(padT, yZero), plotW, padT + plotH - Math.max(padT, yZero));
  }

  // Horizontal grid lines & Y axis labels
  const ticks = 4;
  ctx.font = `700 ${compact ? 10 : 11}px "PingFang SC", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= ticks; i++) {
    const v = yMin + ((yMax - yMin) * i) / ticks;
    const y = yOfVal(v);
    ctx.strokeStyle = "rgba(143, 91, 56, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();

    ctx.fillStyle = v < 0 ? "#cf463e" : "#765c47";
    const k = (v / 10000).toFixed(v % 10000 === 0 ? 0 : 1);
    ctx.fillText(`${k}万`, padL - 6, y);
  }

  // Month vertical guides & X labels
  const monthLabels = ["开业", "1M", "2M", "3M", "4M", "5M", "6M", "7M", "8M", "9M", "10M", "11M", "12M"];
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let m = 0; m <= 12; m++) {
    const x = xOfDay(m * 30);
    ctx.strokeStyle = m % 3 === 0 ? "rgba(143, 91, 56, 0.16)" : "rgba(143, 91, 56, 0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();
    if (!compact || m % 2 === 0) {
      ctx.fillStyle = "#765c47";
      ctx.fillText(monthLabels[m], x, padT + plotH + 6);
    }
  }

  // Quarterly rent pulse guides when deposit2_pay3
  if (snap.params.rentMode === "deposit2_pay3") {
    for (const qm of [4, 7, 10]) {
      const qx = xOfDay((qm - 1) * 30 + 1);
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(207, 122, 27, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(qx, padT);
      ctx.lineTo(qx, padT + plotH);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#b56513";
      ctx.font = `700 9.5px "PingFang SC", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("季付房租", qx, padT + 4);
    }
  }

  // Bold ¥0 Death Red Line
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "#cf463e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padL, yZero);
  ctx.lineTo(padL + plotW, yZero);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#cf463e";
  ctx.font = `800 10.5px "PingFang SC", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText("¥0 断链死亡红线", padL + plotW - 6, yZero - 4);

  // Optional 4-preset comparison overlay lines
  if (showCompare && benchmarkRows.length > 0) {
    const palette = {
      community_30w: "#8f5b38",
      cbd_trap: "#cf7a1b",
      price_war_99: "#cf463e",
      solo_low_cost: "#3a8b5c",
    };
    for (const r of benchmarkRows) {
      ctx.save();
      ctx.strokeStyle = palette[r.presetId] || "#5596c7";
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xOfDay(0), yOfVal(r.workingCashDay0));
      r.monthlyEndCash.forEach((v, idx) => {
        ctx.lineTo(xOfDay((idx + 1) * 30), yOfVal(v));
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  // Primary live cashflow line + area fill
  const lineColor = snap.bankrupt ? "#cf463e" : snap.cash < 15000 ? "#cf7a1b" : "#3a8b5c";
  if (pts.length >= 2) {
    ctx.beginPath();
    ctx.moveTo(xOfDay(pts[0].day), yOfVal(pts[0].cash));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(xOfDay(pts[i].day), yOfVal(pts[i].cash));
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Subtle area fill under curve down to yZero
    ctx.lineTo(xOfDay(pts[pts.length - 1].day), yZero);
    ctx.lineTo(xOfDay(pts[0].day), yZero);
    ctx.closePath();
    ctx.fillStyle = snap.bankrupt
      ? "rgba(207, 70, 62, 0.14)"
      : "rgba(58, 139, 92, 0.12)";
    ctx.fill();
  }

  // Current end dot + callout
  const last = pts[pts.length - 1];
  const lx = xOfDay(last.day);
  const ly = yOfVal(last.cash);
  ctx.fillStyle = lineColor;
  ctx.beginPath();
  ctx.arc(lx, ly, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fffdf6";
  ctx.lineWidth = 2;
  ctx.stroke();

  const tagText = snap.bankrupt
    ? `第${snap.bankruptMonth}月断链 ${last.cash < 0 ? "-" : ""}¥${Math.abs(Math.round(last.cash)).toLocaleString()}`
    : `${last.cash < 0 ? "-" : ""}¥${Math.abs(Math.round(last.cash)).toLocaleString()}`;
  ctx.font = `800 ${compact ? 10.5 : 11.5}px "PingFang SC", sans-serif`;
  const tw = ctx.measureText(tagText).width + 14;
  const tagX = Math.max(padL + 4, Math.min(padL + plotW - tw - 4, lx - tw / 2));
  const tagY = snap.bankrupt ? Math.min(padT + plotH - 22, ly + 8) : ly < padT + 28 ? ly + 10 : ly - 26;
  ctx.fillStyle = snap.bankrupt ? "#cf463e" : "#3b2719";
  ctx.beginPath();
  ctx.roundRect(tagX, tagY, tw, 20, 6);
  ctx.fill();
  ctx.fillStyle = "#fffdf6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tagText, tagX + tw / 2, tagY + 10);

  // Top-right mini legend
  ctx.font = `700 10.5px "PingFang SC", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#765c47";
  const curCashStr = `${snap.cash < 0 ? "-" : ""}¥${Math.abs(Math.round(snap.cash)).toLocaleString()}`;
  const openCashStr = `${snap.opening.workingCashDay0 < 0 ? "-" : ""}¥${Math.abs(Math.round(snap.opening.workingCashDay0)).toLocaleString()}`;
  ctx.fillText(
    `开业活钱 ${openCashStr} → 当前 ${curCashStr}`,
    padL + plotW,
    6
  );
}
