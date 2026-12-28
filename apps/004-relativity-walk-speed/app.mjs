import {
  DEFAULT_SLOW_LIGHT_KMH,
  SPEED_OF_LIGHT_REAL_KMH,
  WALK_PRESETS,
  buildCozyTownScene,
  buildPresetComparisonTable,
  computeCommuteMetrics,
} from "./engine.mjs";
import {
  renderExperimentCardCanvas,
  renderSpacetimeMinimap,
  renderStreetView,
} from "./renderer.mjs";

const scene = buildCozyTownScene();

// Start directly at the iconic 0.90c brisk walk (4.5 km/h when c = 5 km/h) so first screen has immediate visual wow!
const state = {
  presetId: "brisk",
  vKmh: 4.5,
  cKmh: DEFAULT_SLOW_LIGHT_KMH,
  beta: 0.9,
  metrics: computeCommuteMetrics(4.5, DEFAULT_SLOW_LIGHT_KMH, 100),
  walkerZ: 19.0,
  walking: true,
  splitMode: false,
  lookBack: false,
  animTick: 0,
  effects: {
    aberration: true,
    doppler: true,
    beaming: true,
    includeIrUv: true,
  },
};

const els = {
  streetCanvas: document.getElementById("streetCanvas"),
  minimapCanvas: document.getElementById("minimapCanvas"),
  presetStrip: document.getElementById("presetStrip"),
  speedSlider: document.getElementById("speedSlider"),
  speedReadout: document.getElementById("speedReadout"),
  cLabel: document.getElementById("cLabel"),
  statusNote: document.getElementById("statusNote"),
  kpiBetaGamma: document.getElementById("kpiBetaGamma"),
  kpiSideAngle: document.getElementById("kpiSideAngle"),
  kpiLength: document.getElementById("kpiLength"),
  kpiLengthSub: document.getElementById("kpiLengthSub"),
  kpiTimeSaved: document.getElementById("kpiTimeSaved"),
  kpiClocks: document.getElementById("kpiClocks"),
  kpiDoppler: document.getElementById("kpiDoppler"),
  kpiHeadlight: document.getElementById("kpiHeadlight"),
  btnSplit: document.getElementById("btnSplit"),
  btnLookBack: document.getElementById("btnLookBack"),
  btnExport: document.getElementById("btnExport"),
  btnWalkToggle: document.getElementById("btnWalkToggle"),
  btnResetPos: document.getElementById("btnResetPos"),
  benchBody: document.getElementById("benchBody"),
};

function formatHeadlight(ratio) {
  if (ratio >= 1e6) return `${(ratio / 1e4).toFixed(1)} 万倍`;
  if (ratio >= 1000) return `${Math.round(ratio).toLocaleString("en-US")}×`;
  if (ratio >= 10) return `${ratio.toFixed(0)}×`;
  return `${ratio.toFixed(2)}×`;
}

function describeCurrentState() {
  const preset = WALK_PRESETS.find((p) => p.id === state.presetId);
  if (preset) return preset.desc;
  const m = state.metrics;
  if (m.beta < 0.01) return "当前接近日常低速状态，街道保持笔直、颜色几乎零偏移。";
  return `步行 ${m.vKmh.toFixed(2)} km/h（${m.beta.toFixed(2)}c）：正侧方商店被甩到前方 ${m.sidePerceivedDeg.toFixed(1)}°，背后 ${m.forwardSweepDeg.toFixed(1)}° 街景涌入视野。`;
}

function syncMetricsAndUi() {
  state.metrics = computeCommuteMetrics(state.vKmh, state.cKmh, 100);
  state.beta = state.metrics.beta;
  const m = state.metrics;

  els.speedSlider.value = String(m.vKmh.toFixed(2));
  els.speedReadout.textContent = `${m.vKmh.toFixed(2)} km/h`;
  els.cLabel.textContent = m.cKmh > 1000 ? "30万 km/s" : `${m.cKmh.toFixed(1)} km/h`;
  els.statusNote.textContent = describeCurrentState();

  const betaStr = m.beta > 0 && m.beta < 0.001 ? `${m.beta.toExponential(2)}c` : `${m.beta.toFixed(2)}c`;
  els.kpiBetaGamma.textContent = `${betaStr} · ${m.gamma.toFixed(2)}×`;
  els.kpiSideAngle.textContent = `正侧方缩至前方 ${m.sidePerceivedDeg.toFixed(1)}°`;

  els.kpiLength.textContent = `${m.contractedLengthM.toFixed(1)} m`;
  const shrink = 100 - m.contractedLengthM;
  els.kpiLengthSub.textContent = shrink >= 0.05 ? `洛伦兹收缩掉 ${shrink.toFixed(1)} 米` : "与日常 100.0 米一致";

  els.kpiTimeSaved.textContent = m.timeSavedSec >= 0.05 ? `${m.timeSavedSec.toFixed(1)} 秒` : "0.0 秒";
  els.kpiClocks.textContent =
    m.streetClockSec !== null
      ? `路人 ${m.streetClockSec.toFixed(1)}s vs 你 ${m.walkerClockSec.toFixed(1)}s`
      : "原地站立 · 时钟同步";

  els.kpiDoppler.textContent = `${m.dopplerFront.toFixed(2)}×`;
  els.kpiHeadlight.textContent = `前后探照灯亮度比 ${formatHeadlight(m.headlightRatio)}`;

  // Active state on buttons
  els.btnSplit.classList.toggle("btn-active", state.splitMode);
  els.btnSplit.classList.toggle("btn-honey", !state.splitMode);
  els.btnSplit.textContent = state.splitMode ? "退出分屏对照" : "双眼分屏对照";

  els.btnLookBack.classList.toggle("btn-active", state.lookBack);
  els.btnLookBack.textContent = state.lookBack ? "转回向前看" : "回头向后看";

  els.btnWalkToggle.textContent = state.walking ? "暂停漫步" : "继续漫步";

  for (const btn of els.presetStrip.querySelectorAll(".preset-btn")) {
    btn.classList.toggle("is-active", btn.dataset.preset === state.presetId);
  }
  for (const tr of els.benchBody.querySelectorAll("tr")) {
    tr.classList.toggle("row-active", tr.dataset.preset === state.presetId);
  }
}

function applyPreset(presetId) {
  const p = WALK_PRESETS.find((x) => x.id === presetId);
  if (!p) return;
  state.presetId = p.id;
  state.vKmh = p.vKmh;
  state.cKmh = p.cKmh;
  syncMetricsAndUi();
  renderFrame();
}

function buildPresets() {
  els.presetStrip.innerHTML = "";
  for (const p of WALK_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn";
    btn.dataset.preset = p.id;
    btn.innerHTML = `
      <div class="preset-top">
        <span class="preset-name">${p.name}</span>
        <span class="preset-badge">${p.badge}</span>
      </div>
      <span class="preset-sub">${p.vKmh.toFixed(p.vKmh % 1 === 0 ? 1 : 2)} km/h · ${p.bubble}</span>
    `;
    btn.addEventListener("click", () => applyPreset(p.id));
    els.presetStrip.appendChild(btn);
  }
}

function buildBenchTable() {
  const rows = buildPresetComparisonTable(100);
  els.benchBody.innerHTML = "";
  for (const r of rows) {
    const m = r.metrics;
    const tr = document.createElement("tr");
    tr.dataset.preset = r.id;
    const betaText = m.beta > 0 && m.beta < 0.001 ? "4.17×10⁻⁹c" : `${m.beta.toFixed(2)}c`;
    const clkText =
      m.streetClockSec !== null
        ? `${m.streetClockSec.toFixed(1)}s → ${m.walkerClockSec.toFixed(1)}s`
        : "静止同步";
    const savedText = m.timeSavedSec >= 0.05 ? `-${m.timeSavedSec.toFixed(1)}s` : "0.0s";
    tr.innerHTML = `
      <td><strong>${r.name}</strong> (${r.vKmh} km/h)</td>
      <td>${betaText}</td>
      <td>${m.gamma.toFixed(2)}×</td>
      <td>${m.contractedLengthM.toFixed(1)} m</td>
      <td>${clkText}</td>
      <td>${savedText}</td>
      <td>${m.dopplerFront.toFixed(2)}×</td>
      <td>${m.forwardSweepDeg.toFixed(1)}°</td>
    `;
    tr.addEventListener("click", () => applyPreset(r.id));
    els.benchBody.appendChild(tr);
  }
}

function renderFrame() {
  renderStreetView(els.streetCanvas, state, scene);
  renderSpacetimeMinimap(els.minimapCanvas, state, scene);
}

// Wire controls
els.speedSlider.addEventListener("input", () => {
  state.cKmh = DEFAULT_SLOW_LIGHT_KMH;
  state.vKmh = Number(els.speedSlider.value);
  const match = WALK_PRESETS.find(
    (p) => p.cKmh === DEFAULT_SLOW_LIGHT_KMH && Math.abs(p.vKmh - state.vKmh) < 0.02
  );
  state.presetId = match ? match.id : "custom";
  syncMetricsAndUi();
  renderFrame();
});

els.btnSplit.addEventListener("click", () => {
  state.splitMode = !state.splitMode;
  syncMetricsAndUi();
  renderFrame();
});

els.btnLookBack.addEventListener("click", () => {
  state.lookBack = !state.lookBack;
  syncMetricsAndUi();
  renderFrame();
});

els.btnWalkToggle.addEventListener("click", () => {
  state.walking = !state.walking;
  syncMetricsAndUi();
});

els.btnResetPos.addEventListener("click", () => {
  state.walkerZ = 19.0;
  renderFrame();
});

for (const chip of document.querySelectorAll(".chip-toggle")) {
  chip.addEventListener("click", () => {
    const key = chip.dataset.effect;
    if (!(key in state.effects)) return;
    state.effects[key] = !state.effects[key];
    chip.classList.toggle("is-on", state.effects[key]);
    renderFrame();
  });
}

els.btnExport.addEventListener("click", () => {
  const cardCvs = renderExperimentCardCanvas(state, scene);
  const url = cardCvs.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `lazycraft-004-relativity-${state.beta.toFixed(2)}c.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
});

// Expose deterministic hooks for automated Playwright testing & capture
window.__relativityLab = {
  state,
  applyPreset,
  setState(patch) {
    Object.assign(state, patch);
    if (patch.effects) Object.assign(state.effects, patch.effects);
    for (const chip of document.querySelectorAll(".chip-toggle")) {
      chip.classList.toggle("is-on", !!state.effects[chip.dataset.effect]);
    }
    syncMetricsAndUi();
    renderFrame();
  },
  exportCardDataUrl() {
    return renderExperimentCardCanvas(state, scene).toDataURL("image/png");
  },
};

buildPresets();
buildBenchTable();
syncMetricsAndUi();
renderFrame();

// Smooth 60fps stroll loop
let lastTs = performance.now();
function tick(now) {
  const dt = Math.min(0.08, Math.max(0, (now - lastTs) / 1000));
  lastTs = now;
  state.animTick += dt * 60;
  if (state.walking && state.vKmh > 0.01) {
    // Visual stroll speed scaled smoothly so 100m loop is fun to watch
    const visualMs = (state.vKmh / 3.6) * 2.4;
    state.walkerZ += visualMs * dt;
    if (state.walkerZ > 72) {
      state.walkerZ = -2;
    }
  }
  renderFrame();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.addEventListener("resize", renderFrame);
