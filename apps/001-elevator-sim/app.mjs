import {
  ALGORITHMS,
  FLOORS,
  SCENARIOS,
  ElevatorTowerSim,
  formatSimClock,
} from "./engine.mjs";
import { renderTower, renderTrendChart, waitClass } from "./renderer.mjs";

const state = {
  mode: "pk",
  scenario: "morning",
  speed: 6,
  paused: false,
  ratePerMin: SCENARIOS.morning.defaultRatePerMin,
  shaftCount: 6,
  algoA: "scan",
  algoB: "dcs",
  seed: 20261225,
  pulses: [],
};

const simA = new ElevatorTowerSim({
  algorithm: state.algoA,
  scenario: state.scenario,
  shaftCount: state.shaftCount,
  ratePerMin: state.ratePerMin,
  seed: state.seed,
});

const simB = new ElevatorTowerSim({
  algorithm: state.algoB,
  scenario: state.scenario,
  shaftCount: state.shaftCount,
  ratePerMin: state.ratePerMin,
  seed: state.seed,
});

// Pre-warm 60 simulated seconds so first paint immediately shows meaningful queues and live PK delta.
simA.step(60);
simB.step(60);

const $ = (id) => document.getElementById(id);
const canvasA = $("canvasA");
const canvasB = $("canvasB");
const trendCanvas = $("trendCanvas");

function updateTelemetryDOM() {
  const mA = simA.getMetrics();
  const mB = simB.getMetrics();

  $("simClock").textContent = formatSimClock(state.scenario, simA.time);
  const mins = Math.floor(simA.time / 60);
  const secs = Math.floor(simA.time % 60);
  $("simElapsed").textContent = `已运行 ${mins}m ${String(secs).padStart(2, "0")}s`;

  $("kAvgA").textContent = `${mA.avgWait.toFixed(1)}s`;
  $("kAvgA").className = `kpi-v ${waitClass(mA.avgWait)}`;
  $("kP90A").textContent = `${mA.p90Wait.toFixed(0)}s`;
  $("kP90A").className = `kpi-v ${waitClass(mA.p90Wait * 0.7)}`;
  $("kBypA").textContent = `${mA.bypassCount}`;
  $("kTptA").textContent = `${mA.throughputPerHour}`;

  if (state.mode === "pk") {
    $("kAvgB").textContent = `${mB.avgWait.toFixed(1)}s`;
    $("kAvgB").className = `kpi-v ${waitClass(mB.avgWait)}`;
    $("kP90B").textContent = `${mB.p90Wait.toFixed(0)}s`;
    $("kP90B").className = `kpi-v ${waitClass(mB.p90Wait * 0.7)}`;
    $("kBypB").textContent = `${mB.bypassCount}`;
    $("kTptB").textContent = `${mB.throughputPerHour}`;

    const nameA = ALGORITHMS[state.algoA].shortName;
    const nameB = ALGORITHMS[state.algoB].shortName;
    if (mA.avgWait > 1 && mB.avgWait > 1) {
      const diff = mA.avgWait - mB.avgWait;
      if (Math.abs(diff) < 1.5) {
        $("verdictText").textContent = `同源 ${mA.totalSpawned} 人：${nameA} 与 ${nameB} 暂时持平`;
        $("verdictDelta").textContent = `差值 ${Math.abs(diff).toFixed(1)}s`;
        $("verdictDelta").className = "verdict-pill";
      } else if (diff > 0) {
        const pct = Math.round((diff / mA.avgWait) * 100);
        $("verdictText").textContent = `同源 ${mA.totalSpawned} 人：B 塔「${nameB}」1F 积压 ${mB.lobbyWaiting} 人 vs A 塔 ${mA.lobbyWaiting} 人`;
        $("verdictDelta").textContent = `B 塔平均快 ${pct}%（省 ${diff.toFixed(1)}s）`;
        $("verdictDelta").className = "verdict-pill";
      } else {
        const pct = Math.round((-diff / mB.avgWait) * 100);
        $("verdictText").textContent = `同源 ${mA.totalSpawned} 人：A 塔「${nameA}」1F 积压 ${mA.lobbyWaiting} 人 vs B 塔 ${mB.lobbyWaiting} 人`;
        $("verdictDelta").textContent = `A 塔平均快 ${pct}%（省 ${(-diff).toFixed(1)}s）`;
        $("verdictDelta").className = "verdict-pill warn";
      }
    }
  } else {
    const rows = simA.cars
      .map((car) => {
        const pct = Math.round((car.passengers.length / simA.capacity) * 100);
        const barCol = pct >= 95 ? "#c82829" : pct >= 65 ? "#c26a08" : "#0f766e";
        const dir = car.dir > 0 ? "▲" : car.dir < 0 ? "▼" : "·";
        const zoneTag = simA.algorithm === "zoned" ? ` (${car.zone.label})` : "";
        return `<tr>
          <td><strong>${car.name}梯</strong>${zoneTag}</td>
          <td>${Math.round(car.floorPos)}F ${dir}</td>
          <td><span class="load-bar-bg"><span class="load-bar-fill" style="width:${pct}%;background:${barCol}"></span></span>${car.passengers.length}/${simA.capacity}</td>
          <td>${car.stopsCount}次</td>
        </tr>`;
      })
      .join("");
    $("carTableBody").innerHTML = rows;
    $("algoSummaryBox").textContent = `${ALGORITHMS[state.algoA].name}：${ALGORITHMS[state.algoA].tagline}。累计送达 ${mA.totalCompleted} 人，全楼候梯 ${mA.waitingNow} 人，总停靠 ${mA.totalStops} 次。`;
  }
}

function syncLabels() {
  $("legA").textContent = `A 塔：${ALGORITHMS[state.algoA].shortName}`;
  $("legB").textContent = `B 塔：${ALGORITHMS[state.algoB].shortName}`;
  $("subA").textContent = ALGORITHMS[state.algoA].tagline;
  $("subB").textContent = ALGORITHMS[state.algoB].tagline;
  $("rateSlider").value = String(state.ratePerMin);
  $("rateVal").textContent = `${state.ratePerMin}人/分`;
  $("shaftSlider").value = String(state.shaftCount);
  $("shaftVal").textContent = `${state.shaftCount} 台`;
}

function resetBoth(newSeed = false) {
  if (newSeed) state.seed = (state.seed + 9973) >>> 0;
  simA.reset({
    algorithm: state.algoA,
    scenario: state.scenario,
    shaftCount: state.shaftCount,
    ratePerMin: state.ratePerMin,
    seed: state.seed,
  });
  simB.reset({
    algorithm: state.algoB,
    scenario: state.scenario,
    shaftCount: state.shaftCount,
    ratePerMin: state.ratePerMin,
    seed: state.seed,
  });
  simA.step(40);
  simB.step(40);
  syncLabels();
}

function applyModeLayout() {
  const isPk = state.mode === "pk";
  $("towersGrid").className = isPk ? "towers-grid" : "towers-grid single";
  $("panelB").style.display = isPk ? "flex" : "none";
  $("pkVerdictBar").classList.toggle("hidden", !isPk);
  $("singleInspector").classList.toggle("hidden", isPk);
  $("legBWrap").style.display = isPk ? "inline-flex" : "none";
}

$("modeSeg").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mode]");
  if (!btn) return;
  state.mode = btn.dataset.mode;
  for (const b of $("modeSeg").querySelectorAll("button")) b.classList.toggle("active", b === btn);
  applyModeLayout();
});

$("scenarioSeg").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-scenario]");
  if (!btn) return;
  state.scenario = btn.dataset.scenario;
  state.ratePerMin = SCENARIOS[state.scenario].defaultRatePerMin;
  for (const b of $("scenarioSeg").querySelectorAll("button")) b.classList.toggle("active", b === btn);
  resetBoth(false);
});

$("speedSeg").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-speed]");
  if (!btn) return;
  state.speed = Number(btn.dataset.speed);
  for (const b of $("speedSeg").querySelectorAll("button")) b.classList.toggle("active", b === btn);
});

$("playPauseBtn").addEventListener("click", () => {
  state.paused = !state.paused;
  $("pauseIcon").style.display = state.paused ? "none" : "block";
  $("playIcon").style.display = state.paused ? "block" : "none";
  $("clockDot").classList.toggle("paused", state.paused);
});

$("resetBtn").addEventListener("click", () => resetBoth(true));

$("algoSelectA").addEventListener("change", (e) => {
  state.algoA = e.target.value;
  resetBoth(false);
});

$("algoSelectB").addEventListener("change", (e) => {
  state.algoB = e.target.value;
  resetBoth(false);
});

$("rateSlider").addEventListener("input", (e) => {
  state.ratePerMin = Number(e.target.value);
  simA.ratePerMin = state.ratePerMin;
  simB.ratePerMin = state.ratePerMin;
  $("rateVal").textContent = `${state.ratePerMin}人/分`;
});

$("shaftSlider").addEventListener("input", (e) => {
  state.shaftCount = Number(e.target.value);
  resetBoth(false);
});

$("burstBtn").addEventListener("click", () => {
  simA.spawnBurst(1, 15);
  simB.spawnBurst(1, 15);
  state.pulses.push({ floor: 1, t: performance.now() });
});

function bindFloorClick(canvas) {
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const usableH = rect.height - 56;
    const frac = (y - 40) / usableH;
    const floor = Math.max(1, Math.min(FLOORS, FLOORS - Math.floor(frac * FLOORS)));
    simA.spawnBurst(floor, 5);
    simB.spawnBurst(floor, 5);
    state.pulses.push({ floor, t: performance.now() });
  });
}
bindFloorClick(canvasA);
bindFloorClick(canvasB);

let lastFrame = performance.now();
let uiTick = 0;

function frame(now) {
  const realDt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (!state.paused) {
    const simDt = realDt * state.speed;
    simA.step(simDt);
    if (state.mode === "pk") simB.step(simDt);
  }

  if (state.pulses.length > 0) {
    state.pulses = state.pulses.filter((p) => now - p.t < 750);
  }

  renderTower(canvasA, simA, "#cf7a1b", state.pulses);
  if (state.mode === "pk") renderTower(canvasB, simB, "#3a8b5c", state.pulses);

  uiTick++;
  if (uiTick % 6 === 0) {
    updateTelemetryDOM();
    renderTrendChart(trendCanvas, simA, simB, state.mode === "pk");
  }

  requestAnimationFrame(frame);
}

syncLabels();
applyModeLayout();
updateTelemetryDOM();
renderTrendChart(trendCanvas, simA, simB, state.mode === "pk");
requestAnimationFrame(frame);
