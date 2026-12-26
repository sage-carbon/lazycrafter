// HiDPI Canvas 2D Cozy Handcrafted (Stardew Valley x Animal Crossing) Tower & Trend Renderer.

export function waitColor(sec) {
  if (sec >= 75) return "#cf463e";
  if (sec >= 30) return "#cf7a1b";
  return "#3a8b5c";
}

export function waitClass(sec) {
  if (sec >= 75) return "bad";
  if (sec >= 35) return "warn";
  return "good";
}

const HAIR_COLORS = ["#4a3222", "#2f241f", "#7a4d2b", "#b87a3d", "#3d4856"];
const SKIN_COLORS = ["#f9d7b6", "#f4c8a0", "#ffe0c2", "#e8b48a"];

function fitCanvas(canvas) {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(100, Math.floor(rect.width));
  const h = Math.max(100, Math.floor(rect.height));
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawCloud(ctx, x, y, scale = 1) {
  ctx.fillStyle = "rgba(255, 253, 245, 0.92)";
  ctx.beginPath();
  ctx.arc(x, y, 7 * scale, 0, Math.PI * 2);
  ctx.arc(x + 8 * scale, y - 2 * scale, 8.5 * scale, 0, Math.PI * 2);
  ctx.arc(x + 17 * scale, y, 6.5 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawPottedPlant(ctx, x, bottomY, s = 1) {
  ctx.fillStyle = "#c96240";
  ctx.fillRect(x - 4 * s, bottomY - 6 * s, 8 * s, 6 * s);
  ctx.fillStyle = "#a74a2c";
  ctx.fillRect(x - 5 * s, bottomY - 7 * s, 10 * s, 2 * s);
  ctx.fillStyle = "#3f965f";
  ctx.beginPath();
  ctx.arc(x - 3 * s, bottomY - 10 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.arc(x + 3 * s, bottomY - 10 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.arc(x, bottomY - 12.5 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#68b878";
  ctx.beginPath();
  ctx.arc(x - 1 * s, bottomY - 13 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawMiniVillager(ctx, x, floorBottomY, floorH, passenger, waitSec, animT) {
  const pid = passenger.id || 1;
  const bob = Math.sin(animT * 0.005 + pid * 1.7) * 0.9;
  const s = Math.max(0.72, Math.min(1.08, floorH / 16.5));
  const y = floorBottomY - 1 + bob;

  const shirt = waitColor(waitSec);
  const hair = HAIR_COLORS[pid % HAIR_COLORS.length];
  const skin = SKIN_COLORS[(pid * 3) % SKIN_COLORS.length];

  ctx.fillStyle = "rgba(74, 50, 34, 0.16)";
  ctx.beginPath();
  ctx.ellipse(x, floorBottomY - 0.8, 3.8 * s, 1.3 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(x - 3.3 * s, y - 6.6 * s, 6.6 * s, 5.4 * s, 2.4 * s);
  ctx.fill();
  ctx.strokeStyle = "#472f1e";
  ctx.lineWidth = 0.85;
  ctx.stroke();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, y - 9.4 * s, 3.3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(x, y - 10.1 * s, 3.3 * s, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  if (waitSec >= 75) {
    ctx.fillStyle = "#cf463e";
    ctx.beginPath();
    ctx.arc(x + 2.8 * s, y - 13.8 * s, 2.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fffef9";
    ctx.fillRect(x + 2.4 * s, y - 15.0 * s, 0.9 * s, 2.0 * s);
  } else if (waitSec >= 35) {
    ctx.fillStyle = "#4da3d9";
    ctx.beginPath();
    ctx.arc(x + 3.0 * s, y - 12.6 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderTower(canvas, sim, accentColor, pulses = []) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const nowMs = performance.now();
  const padTop = 40;
  const padBottom = 16;
  const labelW = 40;
  const queueW = Math.max(96, Math.min(162, w * 0.29));
  const shaftAreaX = labelW + 4;
  const shaftAreaW = Math.max(124, w - shaftAreaX - queueW - 10);
  const usableH = h - padTop - padBottom;
  const floorH = usableH / sim.floors;
  const floorToY = (f) => padTop + (sim.floors - f) * floorH;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, padTop);
  skyGrad.addColorStop(0, "#bfe3f7");
  skyGrad.addColorStop(1, "#e5f4fb");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, padTop);

  const cloudShift = (nowMs * 0.008) % (w + 80);
  drawCloud(ctx, cloudShift - 40, 13, 0.9);
  drawCloud(ctx, ((cloudShift + w * 0.55) % (w + 80)) - 40, 17, 0.72);

  ctx.fillStyle = "#c96240";
  ctx.fillRect(labelW - 4, padTop - 10, w - labelW - 2, 10);
  ctx.fillStyle = "#a34628";
  ctx.fillRect(labelW - 4, padTop - 3, w - labelW - 2, 3);
  ctx.fillStyle = "#df7f5b";
  for (let rx = labelW; rx < w - 12; rx += 14) {
    ctx.fillRect(rx, padTop - 9, 8, 3);
  }

  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, padTop, w, usableH + padBottom);

  for (let f = 1; f <= sim.floors; f++) {
    const y = floorToY(f);
    if (f === 1) {
      ctx.fillStyle = "#f6e3be";
      ctx.fillRect(0, y, w, floorH);
      ctx.fillStyle = "#e8cb96";
      ctx.fillRect(0, y + floorH - 3, w, 3);
    } else if (f % 5 === 0) {
      ctx.fillStyle = "#f9f1de";
      ctx.fillRect(0, y, w, floorH);
    } else if (f % 2 === 0) {
      ctx.fillStyle = "#fffcf3";
      ctx.fillRect(0, y, w, floorH);
    }

    ctx.strokeStyle = f === 1 || f % 10 === 0 ? "#c9a87c" : "#eadcc3";
    ctx.lineWidth = f === 1 || f % 10 === 0 ? 1.2 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y + floorH);
    ctx.lineTo(w, y + floorH);
    ctx.stroke();

    if (f === 1 || f === sim.floors || f % 5 === 0 || floorH >= 15) {
      ctx.fillStyle = f === 1 ? "#6b4125" : f % 5 === 0 ? "#7a5335" : "#a88b6d";
      ctx.font = f === 1 || f % 5 === 0 ? "700 10.5px -apple-system, sans-serif" : "500 9.5px -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(f === 1 ? "1F厅" : `${f}F`, labelW - 2, y + floorH * 0.5);
    }
  }

  ctx.fillStyle = "#76b065";
  ctx.fillRect(0, padTop + usableH, w, padBottom);
  ctx.fillStyle = "#5c944d";
  ctx.fillRect(0, padTop + usableH, w, 3);
  drawPottedPlant(ctx, w - 16, padTop - 9, 0.85);
  drawPottedPlant(ctx, 14, padTop - 9, 0.8);

  for (const pulse of pulses) {
    const age = (nowMs - pulse.t) / 700;
    if (age >= 0 && age < 1) {
      ctx.fillStyle = `rgba(243, 190, 75, ${(1 - age) * 0.38})`;
      ctx.fillRect(0, floorToY(pulse.floor), w, floorH);
    }
  }

  const gap = 6;
  const shaftW = Math.max(18, (shaftAreaW - gap * (sim.shaftCount - 1)) / sim.shaftCount);

  for (let i = 0; i < sim.cars.length; i++) {
    const car = sim.cars[i];
    const sx = shaftAreaX + i * (shaftW + gap);

    const headerLabel = sim.algorithm === "zoned" ? `${car.name}·${car.zone.label}` : `${car.name}梯`;
    ctx.fillStyle = "#fff8e8";
    ctx.strokeStyle = "#8f5b38";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(sx, 11, shaftW, 17, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#4a2f1b";
    ctx.font = "700 10px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(headerLabel, sx + shaftW * 0.5, 20);

    ctx.fillStyle = "#efe4ce";
    ctx.fillRect(sx, padTop, shaftW, usableH);

    if (sim.algorithm === "zoned") {
      const topY = floorToY(car.zone.maxFloor);
      const botY = floorToY(car.zone.minFloor) + floorH;
      ctx.fillStyle = "rgba(62, 148, 96, 0.14)";
      ctx.fillRect(sx, topY, shaftW, botY - topY);
    }

    ctx.strokeStyle = "#cbb28b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + shaftW * 0.42, padTop);
    ctx.lineTo(sx + shaftW * 0.42, padTop + usableH);
    ctx.moveTo(sx + shaftW * 0.58, padTop);
    ctx.lineTo(sx + shaftW * 0.58, padTop + usableH);
    ctx.stroke();

    const carY = floorToY(car.floorPos) + 1;
    const carH = Math.max(14, floorH - 1.5);
    const loadRatio = car.passengers.length / sim.capacity;
    const carFill =
      car.passengers.length >= sim.capacity
        ? "#cf463e"
        : loadRatio >= 0.65
          ? "#d68421"
          : car.passengers.length > 0
            ? accentColor
            : "#78624f";

    ctx.fillStyle = carFill;
    ctx.beginPath();
    ctx.roundRect(sx + 1.2, carY, shaftW - 2.4, carH, 4.5);
    ctx.fill();
    ctx.strokeStyle = "#4d311d";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#f3be4b";
    ctx.fillRect(sx + 4, carY + 1, Math.max(4, shaftW - 8), 2);

    if (car.doorOpenRatio > 0.05) {
      const openW = (shaftW - 6) * 0.44 * car.doorOpenRatio;
      ctx.fillStyle = "#fff1be";
      ctx.fillRect(sx + shaftW * 0.5 - openW, carY + 3, openW * 2, carH - 5);
    }

    ctx.fillStyle = car.doorOpenRatio > 0.15 ? "#4a2f1b" : "#fffef9";
    ctx.font = "700 10px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const dirGlyph = car.dir > 0 ? "▲" : car.dir < 0 ? "▼" : "";
    const labelTxt = shaftW >= 34 ? `${car.passengers.length}${dirGlyph}` : `${car.passengers.length}`;
    ctx.fillText(labelTxt, sx + shaftW * 0.5, carY + carH * 0.5 + 1);
  }

  const qStartX = shaftAreaX + shaftAreaW + 8;
  ctx.fillStyle = "#6b4125";
  ctx.font = "700 10.5px -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("候梯小人", qStartX, 20);

  const spriteStep = Math.max(9.5, Math.min(12.5, floorH * 0.68));
  const maxSprites = Math.max(4, Math.floor((queueW - 36) / spriteStep));

  for (let f = 1; f <= sim.floors; f++) {
    const q = sim.waitingByFloor.get(f);
    if (!q.length) continue;
    const floorBottomY = floorToY(f) + floorH;
    const showN = Math.min(q.length, maxSprites);
    for (let k = 0; k < showN; k++) {
      const wSec = sim.time - q[k].spawnTime;
      drawMiniVillager(ctx, qStartX + 4 + k * spriteStep, floorBottomY, floorH, q[k], wSec, nowMs);
    }
    const worstWait = sim.time - q[0].spawnTime;
    ctx.fillStyle = waitColor(worstWait);
    ctx.font = "800 10px -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      q.length > maxSprites ? `${q.length}人` : `${q.length}`,
      qStartX + showN * spriteStep + 4,
      floorToY(f) + floorH * 0.5 + 0.5
    );
  }
}

export function renderTrendChart(canvas, simA, simB, isPk) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const padL = 36;
  const padR = 12;
  const padT = 10;
  const padB = 20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.fillStyle = "#fffdf6";
  ctx.fillRect(padL, padT, plotW, plotH);

  const histA = simA.history;
  const histB = isPk ? simB.history : [];
  let maxY = 40;
  for (const pt of histA) maxY = Math.max(maxY, pt.avgWait * 1.18);
  for (const pt of histB) maxY = Math.max(maxY, pt.avgWait * 1.18);
  maxY = Math.ceil(maxY / 20) * 20;

  ctx.strokeStyle = "#eadcc3";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#765c47";
  ctx.font = "600 10px -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 3; i++) {
    const val = Math.round((maxY * (3 - i)) / 3);
    const y = padT + (plotH * i) / 3;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillText(`${val}s`, padL - 6, y);
  }

  const drawSeries = (hist, color) => {
    if (hist.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    const maxLen = Math.max(histA.length, histB.length, 2);
    let lx = padL;
    let ly = padT + plotH;
    for (let i = 0; i < hist.length; i++) {
      lx = padL + (i / (maxLen - 1)) * plotW;
      ly = padT + plotH - (Math.min(hist[i].avgWait, maxY) / maxY) * plotH;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
    ctx.fill();
  };

  drawSeries(histA, "#cf7a1b");
  if (isPk) drawSeries(histB, "#3a8b5c");

  ctx.fillStyle = "#8f755d";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("起步", padL, padT + plotH + 5);
  ctx.textAlign = "right";
  ctx.fillText(`当前 (${(simA.time / 60).toFixed(1)} min)`, padL + plotW, padT + plotH + 5);
}
