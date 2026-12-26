import {
  CafeSimulation,
  PRESETS,
  getDailyCapacity,
  runAllPresetsBenchmark,
} from "./engine.mjs";
import { drawCafeDiorama, drawCashflowChart } from "./renderer.mjs";

const $ = (id) => document.getElementById(id);

const els = {
  verdictBadge: $("verdictBadge"),
  presetGroup: $("presetGroup"),
  presetTagline: $("presetTagline"),
  btnPlay: $("btnPlay"),
  btnSpeed: $("btnSpeed"),
  btnFastYear: $("btnFastYear"),
  btnReset: $("btnReset"),
  capacityHint: $("capacityHint"),
  dioramaCanvas: $("dioramaCanvas"),
  cashChartCanvas: $("cashChartCanvas"),
  chkCompare: $("chkCompare"),
  kpiCash: $("kpiCash"),
  kpiCashMeta: $("kpiCashMeta"),
  kpiCups: $("kpiCups"),
  kpiCupsMeta: $("kpiCupsMeta"),
  kpiRev: $("kpiRev"),
  kpiRevMeta: $("kpiRevMeta"),
  kpiProfit: $("kpiProfit"),
  kpiProfitMeta: $("kpiProfitMeta"),
  day0Summary: $("day0Summary"),
  day0Bar: $("day0Bar"),
  day0Legend: $("day0Legend"),
  cupNetSummary: $("cupNetSummary"),
  cupBar: $("cupBar"),
  cupLegend: $("cupLegend"),
  rngStartup: $("rngStartup"),
  valStartup: $("valStartup"),
  rngTransfer: $("rngTransfer"),
  valTransfer: $("valTransfer"),
  rngGear: $("rngGear"),
  valGear: $("valGear"),
  rngRent: $("rngRent"),
  valRent: $("valRent"),
  rngPrice: $("rngPrice"),
  valPrice: $("valPrice"),
  rngDelivery: $("rngDelivery"),
  valDelivery: $("valDelivery"),
  lblDelivery: $("lblDelivery"),
  rngDemand: $("rngDemand"),
  valDemand: $("valDemand"),
  rngStaff: $("rngStaff"),
  valStaff: $("valStaff"),
  rentModeGroup: $("rentModeGroup"),
  chkOwnerSalary: $("chkOwnerSalary"),
  benchBody: $("benchBody"),
  eventLogList: $("eventLogList"),
  logDayHint: $("logDayHint"),
};

let activePresetId = "community_30w";
let sim = new CafeSimulation(PRESETS[activePresetId].params);
const benchmarkRows = runAllPresetsBenchmark(202602);

const SPEEDS = [
  { label: "倍速 1×", daysPerTick: 1, ms: 160 },
  { label: "倍速 4×", daysPerTick: 2, ms: 75 },
  { label: "倍速 12×", daysPerTick: 5, ms: 55 },
];
let speedIdx = 1;
let isPlaying = false;
let lastStepTime = 0;

function fmtYen(v) {
  const sign = v < 0 ? "-" : "";
  return `${sign}¥${Math.abs(Math.round(v)).toLocaleString("zh-CN")}`;
}

function fmtWan(v) {
  const sign = v < 0 ? "-" : "";
  const a = Math.abs(v);
  if (a >= 10000) {
    return `${sign}¥${(a / 10000).toFixed(1).replace(/\.0$/, "")}万`;
  }
  return `${sign}¥${Math.round(a).toLocaleString("zh-CN")}`;
}

function syncSlidersFromParams(p) {
  els.rngStartup.value = p.startupCapital;
  els.valStartup.textContent = fmtWan(p.startupCapital);

  els.rngTransfer.value = p.transferFee;
  els.valTransfer.textContent = fmtWan(p.transferFee);

  els.rngGear.value = p.renovationAndGear;
  els.valGear.textContent = fmtWan(p.renovationAndGear);

  els.rngRent.value = p.monthlyRent;
  els.valRent.textContent = fmtYen(p.monthlyRent);

  els.rngPrice.value = p.avgPrice;
  els.valPrice.textContent = `¥${p.avgPrice}`;

  els.rngDelivery.value = Math.round(p.deliveryRatio * 100);
  els.valDelivery.textContent = `${Math.round(p.deliveryRatio * 100)}%`;
  if (els.lblDelivery) {
    els.lblDelivery.textContent = `外卖占比（扣点${Math.round(p.platformCommission * 100)}%）`;
  }

  els.rngDemand.value = p.baseDailyDemand;
  els.valDemand.textContent = `${p.baseDailyDemand} 杯`;

  els.rngStaff.value = p.staffCount;
  els.valStaff.textContent = `${p.staffCount} 人`;

  els.chkOwnerSalary.checked = p.ownerSalary > 0;

  for (const btn of els.rentModeGroup.querySelectorAll(".seg-btn")) {
    btn.classList.toggle("active", btn.dataset.rent === p.rentMode);
  }
}

function readParamsFromUI() {
  const activeRentBtn = els.rentModeGroup.querySelector(".seg-btn.active");
  const base = PRESETS[activePresetId]?.params || PRESETS.community_30w.params;
  return {
    ...base,
    startupCapital: Number(els.rngStartup.value),
    transferFee: Number(els.rngTransfer.value),
    renovationAndGear: Number(els.rngGear.value),
    monthlyRent: Number(els.rngRent.value),
    rentMode: activeRentBtn ? activeRentBtn.dataset.rent : "deposit3_pay1",
    avgPrice: Number(els.rngPrice.value),
    deliveryRatio: Number(els.rngDelivery.value) / 100,
    baseDailyDemand: Number(els.rngDemand.value),
    staffCount: Number(els.rngStaff.value),
    ownerSalary: els.chkOwnerSalary.checked ? 6000 : 0,
  };
}

function renderStackedBar(barEl, legendEl, segments) {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  barEl.innerHTML = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const pct = (s.value / total) * 100;
      return `<div class="stacked-seg" style="width:${pct.toFixed(2)}%;background:${s.color}" title="${s.label}"></div>`;
    })
    .join("");
  legendEl.innerHTML = segments
    .map(
      (s) =>
        `<span class="legend-item"><span class="swatch" style="background:${s.color}"></span>${s.label} ${s.display}</span>`
    )
    .join("");
}

function renderBenchmarkTable() {
  els.benchBody.innerHTML = benchmarkRows
    .map((r) => {
      const tone = r.verdictTone;
      const profitCls = r.cumAccountingProfit >= 0 ? "good" : "danger";
      const activeCls = r.presetId === activePresetId ? "is-active" : "";
      return `<tr class="${activeCls}" data-preset-row="${r.presetId}" style="cursor:pointer;">
        <td><strong>${r.name}</strong></td>
        <td>${fmtWan(r.startupCapital)} / ${fmtWan(r.workingCashDay0)}</td>
        <td>${r.cashBreakevenDaily} / ${r.trueBreakevenDaily} 杯</td>
        <td>${r.avgDailyCups} 杯</td>
        <td>${fmtYen(r.totalPlatformFees)}</td>
        <td style="color:${r.endCash < 0 ? "#cf463e" : "#25613e"};font-weight:800;">${fmtYen(r.endCash)}</td>
        <td style="color:${profitCls === "good" ? "#25613e" : "#cf463e"};font-weight:800;">${fmtYen(r.cumAccountingProfit)}</td>
        <td><span class="pill ${tone}">${r.verdict}</span></td>
      </tr>`;
    })
    .join("");

  for (const tr of els.benchBody.querySelectorAll("tr[data-preset-row]")) {
    tr.addEventListener("click", () => {
      selectPreset(tr.dataset.presetRow, true);
    });
  }
}

function renderUI(snap) {
  // Verdict badge
  els.verdictBadge.className = `verdict-badge ${snap.verdictTone}`;
  els.verdictBadge.textContent =
    snap.day === 0
      ? `待开业 · 开业活钱 ${fmtYen(snap.cash)}`
      : snap.bankrupt
        ? snap.verdict
        : `第 ${snap.lastDayState.monthIndex} 月 · ${snap.verdict}`;

  // Play button text
  if (snap.finished) {
    isPlaying = false;
    els.btnPlay.textContent = snap.bankrupt ? "↺ 换参数重开" : "↺ 再跑一年";
  } else {
    els.btnPlay.textContent = isPlaying ? "⏸ 暂停推演" : snap.day === 0 ? "▶ 开业跑 12 个月" : "▶ 继续营业";
  }

  const cap = getDailyCapacity(snap.params.staffCount);
  const staffNote = snap.params.staffCount === 0 ? "老板独自站吧台" : `${snap.params.staffCount} 名咖啡师`;
  els.capacityHint.textContent = `产能上限 ${cap} 杯/天 · ${staffNote}`;

  // KPI Cards
  els.kpiCash.textContent = fmtYen(snap.cash);
  els.kpiCash.className = `kpi-value ${snap.cash < 0 ? "danger" : snap.cash < 15000 ? "warn" : "good"}`;
  els.kpiCashMeta.textContent = `最低 ${fmtYen(snap.minCash)} · 外卖T+7在途 ${fmtYen(snap.pendingReceivables)}`;

  const avgCups = snap.day > 0 ? snap.avgDailyCups.toFixed(1) : "0";
  els.kpiCups.textContent = `${avgCups} / ${snap.unitEcon.cashBreakevenDaily} / ${snap.unitEcon.trueBreakevenDaily}`;
  els.kpiCups.className = `kpi-value ${
    snap.day === 0
      ? ""
      : snap.avgDailyCups >= snap.unitEcon.trueBreakevenDaily
        ? "good"
        : snap.avgDailyCups >= snap.unitEcon.cashBreakevenDaily
          ? "warn"
          : "danger"
  }`;
  els.kpiCupsMeta.textContent = `日均实卖 / 现金保命 / 含折旧回本（杯/天）`;

  els.kpiRev.textContent = fmtYen(snap.totalRevenue);
  els.kpiRevMeta.textContent = `外卖抽走 ${fmtYen(snap.totalPlatformFees)} · 累计 ${snap.totalCups.toLocaleString()} 杯`;

  els.kpiProfit.textContent = fmtYen(snap.cumAccountingProfit);
  els.kpiProfit.className = `kpi-value ${snap.cumAccountingProfit >= 0 ? "good" : "danger"}`;
  els.kpiProfitMeta.textContent = `经营现金利 ${fmtYen(snap.cumOperatingProfit)} · 折旧 ${fmtYen(snap.unitEcon.monthlyDepreciation)}/月`;

  // Day 0 Opening Burn Breakdown
  const op = snap.opening;
  const burnPct = Math.round(op.burnedPct * 100);
  els.day0Summary.textContent =
    op.workingCashDay0 >= 0
      ? `开业当天先烧 ${burnPct}% · 活钱仅剩 ${fmtWan(op.workingCashDay0)}`
      : `启动资金缺口 ${fmtWan(Math.abs(op.workingCashDay0))}！`;
  renderStackedBar(els.day0Bar, els.day0Legend, [
    { label: "转让费", value: op.transferFee, color: "#cf463e", display: fmtWan(op.transferFee) },
    { label: "装设", value: op.renovationAndGear, color: "#cf7a1b", display: fmtWan(op.renovationAndGear) },
    { label: op.rentSpec.shortLabel, value: op.openingRentTotal, color: "#f3be4b", display: fmtWan(op.openingRentTotal) },
    { label: "备货", value: op.initialStock, color: "#8f5b38", display: fmtWan(op.initialStock) },
    { label: "开业活钱", value: Math.max(0, op.workingCashDay0), color: "#3a8b5c", display: fmtWan(op.workingCashDay0) },
  ]);

  // Per-Cup Unit Economics Breakdown
  const u = snap.unitEcon;
  const netPerCup = u.netAccountingPerCupNominal;
  els.cupNetSummary.textContent = `毛利 ¥${u.blendedContribution.toFixed(1)} · 含折旧净剩 ${netPerCup >= 0 ? "+" : "-"}¥${Math.abs(netPerCup).toFixed(1)}`;
  renderStackedBar(els.cupBar, els.cupLegend, [
    { label: "豆奶包材", value: u.rawMaterial + u.avgPkgCost, color: "#8f5b38", display: `¥${(u.rawMaterial + u.avgPkgCost).toFixed(1)}` },
    { label: "损耗", value: u.wasteCost, color: "#b6783b", display: `¥${u.wasteCost.toFixed(1)}` },
    { label: "外卖抽成", value: u.platformFee, color: "#cf463e", display: `¥${u.platformFee.toFixed(1)}` },
    { label: "房租摊销", value: u.rentPerCup, color: "#cf7a1b", display: `¥${u.rentPerCup.toFixed(1)}` },
    { label: "人工水电", value: u.laborUtilityPerCup, color: "#5596c7", display: `¥${u.laborUtilityPerCup.toFixed(1)}` },
    { label: "折旧", value: u.depPerCup, color: "#9c8875", display: `¥${u.depPerCup.toFixed(1)}` },
    { label: netPerCup >= 0 ? "净赚" : "倒贴", value: Math.max(0, netPerCup), color: netPerCup >= 0 ? "#3a8b5c" : "#cf463e", display: `${netPerCup >= 0 ? "+" : "-"}¥${Math.abs(netPerCup).toFixed(1)}` },
  ]);

  // Event log
  els.logDayHint.textContent = `第 ${snap.day} / 360 天`;
  els.eventLogList.innerHTML = snap.eventLog
    .slice(0, 10)
    .map((e) => {
      const tag = e.day === 0 ? "开业前" : `D${e.day}·M${e.month}`;
      return `<li class="log-item ${e.type}"><span class="log-tag">[${tag}]</span>${e.text}</li>`;
    })
    .join("");

  drawCashflowChart(els.cashChartCanvas, snap, benchmarkRows, els.chkCompare.checked);
}

function selectPreset(presetId, autoRunFullYear = false) {
  if (!PRESETS[presetId]) return;
  activePresetId = presetId;
  isPlaying = false;
  const preset = PRESETS[presetId];
  els.presetTagline.textContent = preset.tagline;
  for (const btn of els.presetGroup.querySelectorAll("button[data-preset]")) {
    btn.classList.toggle("active", btn.dataset.preset === presetId);
  }
  syncSlidersFromParams(preset.params);
  sim.reset(preset.params);
  if (autoRunFullYear) {
    sim.runFullYear();
  }
  renderBenchmarkTable();
  renderUI(sim.getSnapshot());
}

function onParamChanged() {
  isPlaying = false;
  const nextParams = readParamsFromUI();
  syncSlidersFromParams(nextParams);
  els.presetTagline.textContent = "自定义开店参数：点「开业跑 12 个月」或「瞬算 12 个月」实测这套账能不能活过一年";
  sim.reset(nextParams);
  renderUI(sim.getSnapshot());
}

// Wire Events
els.presetGroup.addEventListener("click", (ev) => {
  const btn = ev.target.closest("button[data-preset]");
  if (!btn) return;
  selectPreset(btn.dataset.preset, false);
});

els.btnPlay.addEventListener("click", () => {
  const snap = sim.getSnapshot();
  if (snap.finished) {
    sim.reset(readParamsFromUI());
    isPlaying = true;
  } else {
    isPlaying = !isPlaying;
  }
  renderUI(sim.getSnapshot());
});

els.btnSpeed.addEventListener("click", () => {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  els.btnSpeed.textContent = SPEEDS[speedIdx].label;
});

els.btnFastYear.addEventListener("click", () => {
  isPlaying = false;
  if (sim.getSnapshot().finished) {
    sim.reset(readParamsFromUI());
  }
  sim.runFullYear();
  renderUI(sim.getSnapshot());
});

els.btnReset.addEventListener("click", () => {
  isPlaying = false;
  sim.reset(readParamsFromUI());
  renderUI(sim.getSnapshot());
});

for (const btn of document.querySelectorAll("button[data-shock]")) {
  btn.addEventListener("click", () => {
    const shockId = btn.dataset.shock;
    if (sim.day === 0) {
      sim.runDays(15);
    }
    sim.triggerShock(shockId);
    if (!sim.bankrupt) {
      sim.runDays(7);
    }
    renderUI(sim.getSnapshot());
  });
}

const sliderIds = [
  els.rngStartup,
  els.rngTransfer,
  els.rngGear,
  els.rngRent,
  els.rngPrice,
  els.rngDelivery,
  els.rngDemand,
  els.rngStaff,
];
for (const input of sliderIds) {
  input.addEventListener("input", onParamChanged);
}

els.rentModeGroup.addEventListener("click", (ev) => {
  const btn = ev.target.closest(".seg-btn");
  if (!btn) return;
  for (const b of els.rentModeGroup.querySelectorAll(".seg-btn")) {
    b.classList.toggle("active", b === btn);
  }
  onParamChanged();
});

els.chkOwnerSalary.addEventListener("change", onParamChanged);
els.chkCompare.addEventListener("change", () => renderUI(sim.getSnapshot()));

// Animation Loop (keeps Stardew x ACNH cafe diorama alive + steps sim when playing)
function tick(ts) {
  if (isPlaying) {
    const sp = SPEEDS[speedIdx];
    if (ts - lastStepTime >= sp.ms) {
      lastStepTime = ts;
      sim.runDays(sp.daysPerTick);
      const snap = sim.getSnapshot();
      if (snap.finished) isPlaying = false;
      renderUI(snap);
    }
  }
  drawCafeDiorama(els.dioramaCanvas, sim.getSnapshot(), ts);
  requestAnimationFrame(tick);
}

window.addEventListener("resize", () => {
  const snap = sim.getSnapshot();
  drawCafeDiorama(els.dioramaCanvas, snap, performance.now());
  drawCashflowChart(els.cashChartCanvas, snap, benchmarkRows, els.chkCompare.checked);
});

// Boot cleanly on preset 1
syncSlidersFromParams(PRESETS[activePresetId].params);
renderBenchmarkTable();
renderUI(sim.getSnapshot());
requestAnimationFrame(tick);
