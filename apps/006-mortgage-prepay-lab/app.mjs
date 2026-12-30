import {
  PRESETS,
  runSimulation,
  buildScheduleCsv,
  formatWan,
  formatYuan,
} from './engine.mjs';
import { renderDiorama, renderChart, renderScorecardPng } from './renderer.mjs';

const state = {
  presetId: PRESETS[0].id,
  params: structuredClone(PRESETS[0].params),
  chartMode: 'networth',
  lastResult: null,
};

const $ = (id) => document.getElementById(id);

function renderPresets() {
  const bar = $('presetBar');
  bar.innerHTML = PRESETS.map((p) => `
    <button type="button" class="preset-btn ${p.id === state.presetId ? 'active' : ''}" data-preset="${p.id}">
      <span class="preset-tag">${p.badge}</span>
      <span class="preset-name">${p.shortLabel}</span>
    </button>
  `).join('');
  bar.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = PRESETS.find((x) => x.id === btn.dataset.preset);
      if (!found) return;
      state.presetId = found.id;
      state.params = structuredClone(found.params);
      syncControlsFromState();
      recomputeAndRender();
    });
  });
}

function syncControlsFromState() {
  const p = state.params;
  $('commercialWan').value = p.commercialWan;
  $('commercialRate').value = p.commercialRate;
  $('providentWan').value = p.providentWan;
  $('providentRate').value = p.providentRate;
  $('termYears').value = String(p.termYears);
  $('investRate').value = p.investRate;
  $('investRateVal').textContent = `${Number(p.investRate).toFixed(2)}%`;
  $('lprDeltaBps').value = p.lprDeltaBps;
  $('lprDeltaVal').textContent = `${p.lprDeltaBps > 0 ? '+' : ''}${p.lprDeltaBps} bp`;
  $('penaltyRatePct').value = String(p.penaltyRatePct);
  $('reduceSpendMode').value = p.reduceSpendMode;
  $('loanTotalTag').textContent = `共 ${Number(p.commercialWan) + Number(p.providentWan)} 万`;

  document.querySelectorAll('#repayTypeGroup .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === p.repaymentType);
  });
  document.querySelectorAll('#allocGroup .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === p.allocationStrategy);
  });
  document.querySelectorAll('#presetBar .preset-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === state.presetId);
  });

  const ev0 = p.prepayEvents[0] || { month: 36, amountWan: 20 };
  const maxMonth = Math.max(12, p.termYears * 12 - 12);
  $('quickMonthSlider').max = String(maxMonth);
  $('quickMonthSlider').value = String(Math.min(maxMonth, ev0.month));
  const yrText = (ev0.month / 12).toFixed(1).replace(/\.0$/, '');
  $('quickMonthVal').textContent = `第 ${ev0.month} 期 (${yrText}年)`;
  $('quickPrepaySlider').value = String(Math.min(120, Math.max(5, ev0.amountWan)));
  $('quickPrepayVal').textContent = `${ev0.amountWan} 万`;

  renderEventList();
}

function renderEventList() {
  const list = $('eventList');
  const events = state.params.prepayEvents;
  if (events.length <= 1) {
    list.innerHTML = '';
    return;
  }
  list.innerHTML = events.map((ev, idx) => `
    <div class="event-row" data-idx="${idx}">
      <input type="number" class="ev-month" min="1" max="359" value="${ev.month}" title="期数(月)" />
      <input type="number" class="ev-amt" min="1" max="500" step="1" value="${ev.amountWan}" title="金额(万)" />
      <button type="button" class="mini-btn del ev-del">删</button>
    </div>
  `).join('');

  list.querySelectorAll('.event-row').forEach((row) => {
    const idx = Number(row.dataset.idx);
    row.querySelector('.ev-month').addEventListener('change', (e) => {
      state.params.prepayEvents[idx].month = Math.max(1, Math.min(state.params.termYears * 12 - 1, Number(e.target.value) || 12));
      if (idx === 0) state.params.elapsedMonths = state.params.prepayEvents[0].month;
      syncControlsFromState();
      recomputeAndRender();
    });
    row.querySelector('.ev-amt').addEventListener('change', (e) => {
      state.params.prepayEvents[idx].amountWan = Math.max(1, Math.min(500, Number(e.target.value) || 5));
      syncControlsFromState();
      recomputeAndRender();
    });
    row.querySelector('.ev-del').addEventListener('click', () => {
      if (state.params.prepayEvents.length <= 1) return;
      state.params.prepayEvents.splice(idx, 1);
      syncControlsFromState();
      recomputeAndRender();
    });
  });
}

function bindInputs() {
  const bindNum = (id, key) => {
    $(id).addEventListener('input', (e) => {
      state.params[key] = Number(e.target.value) || 0;
      $('loanTotalTag').textContent = `共 ${Number(state.params.commercialWan) + Number(state.params.providentWan)} 万`;
      recomputeAndRender();
    });
  };
  bindNum('commercialWan', 'commercialWan');
  bindNum('commercialRate', 'commercialRate');
  bindNum('providentWan', 'providentWan');
  bindNum('providentRate', 'providentRate');

  $('termYears').addEventListener('change', (e) => {
    state.params.termYears = Number(e.target.value) || 30;
    syncControlsFromState();
    recomputeAndRender();
  });
  $('penaltyRatePct').addEventListener('change', (e) => {
    state.params.penaltyRatePct = Number(e.target.value) || 0;
    recomputeAndRender();
  });
  $('reduceSpendMode').addEventListener('change', (e) => {
    state.params.reduceSpendMode = e.target.value === 'spend' ? 'spend' : 'reinvest';
    recomputeAndRender();
  });

  $('investRate').addEventListener('input', (e) => {
    state.params.investRate = Number(e.target.value);
    $('investRateVal').textContent = `${state.params.investRate.toFixed(2)}%`;
    recomputeAndRender();
  });
  $('lprDeltaBps').addEventListener('input', (e) => {
    state.params.lprDeltaBps = Number(e.target.value);
    $('lprDeltaVal').textContent = `${state.params.lprDeltaBps > 0 ? '+' : ''}${state.params.lprDeltaBps} bp`;
    recomputeAndRender();
  });

  $('quickPrepaySlider').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    if (!state.params.prepayEvents.length) state.params.prepayEvents.push({ month: 36, amountWan: v });
    else state.params.prepayEvents[0].amountWan = v;
    $('quickPrepayVal').textContent = `${v} 万`;
    renderEventList();
    recomputeAndRender();
  });
  $('quickMonthSlider').addEventListener('input', (e) => {
    const m = Number(e.target.value);
    if (!state.params.prepayEvents.length) state.params.prepayEvents.push({ month: m, amountWan: 20 });
    else state.params.prepayEvents[0].month = m;
    state.params.elapsedMonths = m;
    state.params.lprChangeMonth = Math.min(state.params.termYears * 12, m + 12);
    const yrText = (m / 12).toFixed(1).replace(/\.0$/, '');
    $('quickMonthVal').textContent = `第 ${m} 期 (${yrText}年)`;
    renderEventList();
    recomputeAndRender();
  });

  $('addEventBtn').addEventListener('click', () => {
    if (state.params.prepayEvents.length >= 6) return;
    const last = state.params.prepayEvents[state.params.prepayEvents.length - 1] || { month: 24, amountWan: 10 };
    const nextMonth = Math.min(state.params.termYears * 12 - 1, last.month + 12);
    state.params.prepayEvents.push({ month: nextMonth, amountWan: 10 });
    syncControlsFromState();
    recomputeAndRender();
  });

  $('resetPresetBtn').addEventListener('click', () => {
    const found = PRESETS.find((x) => x.id === state.presetId) || PRESETS[0];
    state.params = structuredClone(found.params);
    syncControlsFromState();
    recomputeAndRender();
  });

  document.querySelectorAll('#repayTypeGroup .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.params.repaymentType = btn.dataset.val;
      syncControlsFromState();
      recomputeAndRender();
    });
  });
  document.querySelectorAll('#allocGroup .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.params.allocationStrategy = btn.dataset.val;
      syncControlsFromState();
      recomputeAndRender();
    });
  });
  document.querySelectorAll('#chartTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chartMode = btn.dataset.mode;
      document.querySelectorAll('#chartTabs .tab-btn').forEach((x) => x.classList.toggle('active', x === btn));
      if (state.lastResult) renderChart($('chartCanvas'), state.lastResult, state.chartMode);
    });
  });

  $('exportCsvBtn').addEventListener('click', () => {
    if (!state.lastResult) return;
    const csv = buildScheduleCsv(state.lastResult);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '房贷提前还贷逐月明细_懒人手工006.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('exportPngBtn').addEventListener('click', () => {
    if (!state.lastResult) return;
    const dataUrl = renderScorecardPng(state.lastResult);
    $('scorecardPreviewImg').src = dataUrl;
    $('downloadPngLink').href = dataUrl;
    $('scorecardModal').hidden = false;
  });

  $('closeModalBtn').addEventListener('click', () => {
    $('scorecardModal').hidden = true;
  });
  $('scorecardModal').addEventListener('click', (e) => {
    if (e.target === $('scorecardModal')) $('scorecardModal').hidden = true;
  });
}

function recomputeAndRender() {
  const res = runSimulation(state.params);
  state.lastResult = res;
  const { kpis, verdictCode, verdictHeadline, strategies, comboAudit, params } = res;

  const badge = $('topVerdictBadge');
  badge.textContent = verdictHeadline;
  badge.className = `verdict-badge ${verdictCode === 'invest_wins' ? 'invest' : verdictCode === 'close_call' ? 'close' : ''}`;

  renderDiorama($('dioramaCanvas'), res);
  renderChart($('chartCanvas'), res, state.chartMode);

  const kpiCards = [
    {
      cls: 'green',
      label: '缩年限少付利息',
      val: formatWan(kpis.shortenInterestSavedCents),
      sub: kpis.effectiveShortenLabel,
    },
    {
      cls: 'amber',
      label: '减月供首月降幅',
      val: `-¥${formatYuan(kpis.monthlyPaymentDropCents)}/月`,
      sub: `省息 ${formatWan(kpis.reduceInterestSavedCents)}`,
    },
    {
      cls: 'sky',
      label: '盈亏临界理财年化',
      val: `${kpis.breakEvenInvestRate.toFixed(2)}%`,
      sub: `当前理财 ${params.investRate.toFixed(2)}%`,
    },
    {
      cls: kpis.shortenNetAdvCents >= 0 ? 'green' : 'red',
      label: '缩年限 vs 留钱理财',
      val: `${kpis.shortenNetAdvCents >= 0 ? '+' : ''}${formatWan(kpis.shortenNetAdvCents)}`,
      sub: '30年同口径净资产差',
    },
  ];
  $('kpiGrid').innerHTML = kpiCards.map((c) => `
    <div class="kpi-card ${c.cls}">
      <span class="kpi-label">${c.label}</span>
      <span class="kpi-value">${c.val}</span>
      <span class="kpi-sub">${c.sub}</span>
    </div>
  `).join('');

  const alerts = [
    {
      cls: '',
      title: '同口径照妖镜：拆穿“缩年限白多省息”错觉',
      body: `账面看缩年限比减月供多省息 ${formatWan(kpis.nominalInterestGapShortenVsReduce)}，但把减月供每月省下的 ¥${formatYuan(kpis.monthlyPaymentDropCents)} 拿去定投 ${params.investRate.toFixed(2)}% 理财后，两者真实净资产差缩小到 ${formatWan(kpis.trueWealthGapShortenVsReduceReinvest)}；不过若把省下的月供日常花掉，累计会漏出 ${formatWan(kpis.spendLeakTotalCents)}。`,
    },
    comboAudit.hasCombo
      ? {
          cls: 'danger',
          title: `组合贷防坑提醒：千万先还高息商贷（错选白亏 ${formatWan(comboAudit.wrongOrderLossCents)}）`,
          body: `同一笔 ${formatWan(kpis.totalPrepaidCents, 1)} 优先还 ${params.commercialRate}% 商贷可省息 ${formatWan(comboAudit.commercialFirstSavedInterestCents)}；若误选先还 ${params.providentRate}% 公积金只省 ${formatWan(comboAudit.providentFirstSavedInterestCents)}。`,
        }
      : {
          cls: '',
          title: `辟谣检验：第 ${params.prepayEvents[0]?.month || params.elapsedMonths} 期已还总息 ${kpis.paidInterestRatioPct}%，仍划算吗？`,
          body: `只要贷款利率高于你手头稳健理财，无违约金提前还贷的等效无风险年化依然是 ${kpis.breakEvenInvestRate.toFixed(2)}%，绝不存在“还完前期利息就不划算”。`,
        },
  ];
  $('alertStrip').innerHTML = alerts.map((a) => `
    <div class="alert-card ${a.cls}">
      <strong>${a.title}</strong>
      <span>${a.body}</span>
    </div>
  `).join('');

  $('scoreTableBody').innerHTML = strategies.map((st) => {
    const advCls = st.netAdvVsBaselineCents > 0 ? 'pos' : st.netAdvVsBaselineCents < 0 ? 'neg' : 'neu';
    const advText = st.netAdvVsBaselineCents === 0
      ? '基准 0'
      : `${st.netAdvVsBaselineCents > 0 ? '+' : ''}${formatWan(st.netAdvVsBaselineCents)}`;
    return `
      <tr class="${st.isWinner ? 'winner-row' : ''}">
        <td>${st.isWinner ? '★ ' : ''}${st.name}</td>
        <td>${formatWan(st.totalInterestCents)}</td>
        <td>${st.interestSavedCents > 0 ? `省 ${formatWan(st.interestSavedCents)}` : '—'}</td>
        <td>${st.shortenNote}</td>
        <td>¥${formatYuan(st.monthlyPaymentAfterCents)}</td>
        <td class="${advCls}">${advText}</td>
      </tr>
    `;
  }).join('');
}

renderPresets();
syncControlsFromState();
bindInputs();
recomputeAndRender();

window.addEventListener('resize', () => {
  if (!state.lastResult) return;
  renderDiorama($('dioramaCanvas'), state.lastResult);
  renderChart($('chartCanvas'), state.lastResult, state.chartMode);
});
