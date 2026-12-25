// HiDPI Canvas 2D architectural tower & sparkline renderer.

export function waitColor(sec) {
  if (sec >= 75) return "#c82829";
  if (sec >= 30) return "#c26a08";
  return "#0f766e";
}

export function waitClass(sec) {
  if (sec >= 75) return "bad";
  if (sec >= 35) return "warn";
  return "good";
}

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

export function renderTower(canvas, sim, accentColor, pulses = []) {
  const { ctx, w, h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const padTop = 26;
  const padBottom = 14;
  const labelW = 38;
  const queueW = Math.max(88, Math.min(148, w * 0.27));
  const shaftAreaX = labelW + 4;
  const shaftAreaW = Math.max(120, w - shaftAreaX - queueW - 10);
  const usableH = h - padTop - padBottom;
  const floorH = usableH / sim.floors;
  const floorToY = (f) => padTop + (sim.floors - f) * floorH;

  for (let f = 1; f <= sim.floors; f++) {
    const y = floorToY(f);
    if (f === 1) {
      ctx.fillStyle = "#efeae0";
      ctx.fillRect(0, y, w, floorH);
    } else if (f % 5 === 0) {
      ctx.fillStyle = "#f7f5f0";
      ctx.fillRect(0, y, w, floorH);
    }

    ctx.strokeStyle = f === 1 || f % 10 === 0 ? "#cfc8ba" : "#ebe7de";
    ctx.lineWidth = f === 1 || f % 10 === 0 ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y + floorH);
    ctx.lineTo(w, y + floorH);
    ctx.stroke();

    if (f === 1 || f === sim.floors || f % 5 === 0 || floorH >= 15) {
      ctx.fillStyle = f === 1 ? "#17202a" : f % 5 === 0 ? "#334155" : "#8b96a3";
      ctx.font = f === 1 || f % 5 === 0 ? "700 10.5px -apple-system, sans-serif" : "500 9.5px -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(f === 1 ? "1F厅" : `${f}F`, labelW - 2, y + floorH * 0.5);
    }
  }

  const nowMs = performance.now();
  for (const pulse of pulses) {
    const age = (nowMs - pulse.t) / 700;
    if (age >= 0 && age < 1) {
      ctx.fillStyle = `rgba(217, 119, 6, ${(1 - age) * 0.25})`;
      ctx.fillRect(0, floorToY(pulse.floor), w, floorH);
    }
  }

  const gap = 6;
  const shaftW = Math.max(18, (shaftAreaW - gap * (sim.shaftCount - 1)) / sim.shaftCount);

  for (let i = 0; i < sim.cars.length; i++) {
    const car = sim.cars[i];
    const sx = shaftAreaX + i * (shaftW + gap);

    ctx.fillStyle = "#475569";
    ctx.font = "700 10.5px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const headerLabel = sim.algorithm === "zoned" ? `${car.name}·${car.zone.label}` : `${car.name}梯`;
    ctx.fillText(headerLabel, sx + shaftW * 0.5, 13);

    ctx.fillStyle = "#f1efe9";
    ctx.fillRect(sx, padTop, shaftW, usableH);

    if (sim.algorithm === "zoned") {
      const topY = floorToY(car.zone.maxFloor);
      const botY = floorToY(car.zone.minFloor) + floorH;
      ctx.fillStyle = "rgba(15, 118, 110, 0.08)";
      ctx.fillRect(sx, topY, shaftW, botY - topY);
    }

    ctx.strokeStyle = "#d8d2c6";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + shaftW * 0.5, padTop);
    ctx.lineTo(sx + shaftW * 0.5, padTop + usableH);
    ctx.stroke();

    const carY = floorToY(car.floorPos) + 1;
    const carH = Math.max(13, floorH - 2);
    const loadRatio = car.passengers.length / sim.capacity;
    const carFill =
      car.passengers.length >= sim.capacity
        ? "#c82829"
        : loadRatio >= 0.65
          ? "#c26a08"
          : car.passengers.length > 0
            ? accentColor
            : "#475569";

    ctx.fillStyle = carFill;
    ctx.beginPath();
    ctx.roundRect(sx + 1.5, carY, shaftW - 3, carH, 3);
    ctx.fill();

    if (car.doorOpenRatio > 0.05) {
      const openW = (shaftW - 6) * 0.45 * car.doorOpenRatio;
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(sx + shaftW * 0.5 - openW, carY + 2, openW * 2, carH - 4);
    }

    ctx.fillStyle = car.doorOpenRatio > 0.15 ? "#17202a" : "#ffffff";
    ctx.font = "700 10px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const dirGlyph = car.dir > 0 ? "▲" : car.dir < 0 ? "▼" : "";
    const labelTxt = shaftW >= 34 ? `${car.passengers.length}${dirGlyph}` : `${car.passengers.length}`;
    ctx.fillText(labelTxt, sx + shaftW * 0.5, carY + carH * 0.5 + 0.5);
  }

  const qStartX = shaftAreaX + shaftAreaW + 8;
  ctx.fillStyle = "#64748b";
  ctx.font = "600 10px -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("候梯人群", qStartX, 13);

  const dotR = Math.max(2.6, Math.min(3.8, floorH * 0.24));
  const dotStep = dotR * 2 + 2.2;
  const maxDots = Math.max(5, Math.floor((queueW - 34) / dotStep));

  for (let f = 1; f <= sim.floors; f++) {
    const q = sim.waitingByFloor.get(f);
    if (!q.length) continue;
    const cy = floorToY(f) + floorH * 0.5;
    const showN = Math.min(q.length, maxDots);
    for (let k = 0; k < showN; k++) {
      const wSec = sim.time - q[k].spawnTime;
      ctx.fillStyle = waitColor(wSec);
      ctx.beginPath();
      ctx.arc(qStartX + dotR + k * dotStep, cy, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
    const worstWait = sim.time - q[0].spawnTime;
    ctx.fillStyle = waitColor(worstWait);
    ctx.font = "700 10px -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(q.length > maxDots ? `${q.length}人` : `${q.length}`, qStartX + showN * dotStep + 3, cy + 0.5);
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

  const histA = simA.history;
  const histB = isPk ? simB.history : [];
  let maxY = 40;
  for (const pt of histA) maxY = Math.max(maxY, pt.avgWait * 1.18);
  for (const pt of histB) maxY = Math.max(maxY, pt.avgWait * 1.18);
  maxY = Math.ceil(maxY / 20) * 20;

  ctx.strokeStyle = "#ebe7de";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#64748b";
  ctx.font = "500 10px -apple-system, sans-serif";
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
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const maxLen = Math.max(histA.length, histB.length, 2);
    for (let i = 0; i < hist.length; i++) {
      const x = padL + (i / (maxLen - 1)) * plotW;
      const y = padT + plotH - (Math.min(hist[i].avgWait, maxY) / maxY) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };

  drawSeries(histA, "#c26a08");
  if (isPk) drawSeries(histB, "#0f766e");

  ctx.fillStyle = "#8b96a3";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("起步", padL, padT + plotH + 5);
  ctx.textAlign = "right";
  ctx.fillText(`当前 (${(simA.time / 60).toFixed(1)} min)`, padL + plotW, padT + plotH + 5);
}
