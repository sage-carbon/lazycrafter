import {
  SUBSCRIPTION_CATALOG,
  CATALOG_MAP,
  CATEGORY_META,
  CYCLE_LABELS,
  PERSONA_PRESETS,
  buildPresetLedger,
  createSubscriptionItem,
  evaluateLedger,
  markZombiesCut,
  serializeLedger,
  parseLedger,
  round2,
} from './engine.mjs';
import { drawWalletDiorama, drawCalendarHeatmap, renderCutReceiptCanvas } from './renderer.mjs';

const STORAGE_KEY = 'lazycraft_003_sub_ledger_v1';
const ENCRYPTED_SCHEMA = 'lazycraft-sub-ledger-aesgcm-v1';

const state = {
  presetId: 'default_worker',
  categoryFilter: 'all',
  annualReturnPct: 3.0,
  items: buildPresetLedger('default_worker'),
  expandedHintId: null,
  tick: 0,
  report: null,
};

const $ = (id) => document.getElementById(id);

function fmtRmb(v, keepDecimals = false) {
  const num = Number(v) || 0;
  if (!keepDecimals && Math.abs(num - Math.round(num)) < 0.01) {
    return `¥${Math.round(num).toLocaleString('zh-CN')}`;
  }
  return `¥${num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function saveLocal() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        presetId: state.presetId,
        annualReturnPct: state.annualReturnPct,
        items: state.items,
      })
    );
  } catch {
    // ignore restricted storage
  }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && Array.isArray(saved.items) && saved.items.length > 0) {
      state.presetId = saved.presetId || 'default_worker';
      state.annualReturnPct = Number(saved.annualReturnPct ?? 3.0);
      state.items = saved.items.map((it) => createSubscriptionItem(it));
    }
  } catch {
    // ignore invalid local cache
  }
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
  return arr;
}

async function deriveAesKey(passphrase, salt) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptText(plainText, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plainText));
  return JSON.stringify(
    {
      schema: ENCRYPTED_SCHEMA,
      kdf: 'PBKDF2-SHA256-120000',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
    },
    null,
    2
  );
}

async function decryptText(wrapperObj, passphrase) {
  const salt = base64ToBytes(wrapperObj.salt);
  const iv = base64ToBytes(wrapperObj.iv);
  const data = base64ToBytes(wrapperObj.ciphertext);
  const key = await deriveAesKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return new TextDecoder().decode(plainBuf);
}

function renderCompareTable() {
  const tbody = $('compareBody');
  tbody.innerHTML = '';
  for (const key of Object.keys(PERSONA_PRESETS)) {
    const p = PERSONA_PRESETS[key];
    const items = buildPresetLedger(key);
    const base = evaluateLedger(items, { startYear: 2027, startMonth: 1, annualReturnPct: state.annualReturnPct });
    const afterCut = evaluateLedger(markZombiesCut(items, false), {
      startYear: 2027,
      startMonth: 1,
      annualReturnPct: state.annualReturnPct,
    });
    const tr = document.createElement('tr');
    if (state.presetId === key) tr.className = 'active-row';
    tr.innerHTML = `
      <td>${p.name}</td>
      <td><strong>${fmtRmb(base.activeAnnual)}</strong></td>
      <td>${fmtRmb(base.opp5yActive.futureValue)}</td>
      <td>${base.zombieCount} 项</td>
      <td style="color:#25613e;font-weight:800;">${afterCut.savedAnnual > 0 ? `+${fmtRmb(afterCut.savedAnnual)}` : '已最优'}</td>
    `;
    tbody.appendChild(tr);
  }
}

function renderCatalog() {
  const filtersEl = $('catalogFilters');
  const cats = [{ id: 'all', label: `全部(${SUBSCRIPTION_CATALOG.length})` }, ...Object.values(CATEGORY_META)];
  filtersEl.innerHTML = '';
  for (const c of cats) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip${state.categoryFilter === c.id ? ' active' : ''}`;
    btn.textContent = c.label;
    btn.addEventListener('click', () => {
      state.categoryFilter = c.id;
      renderCatalog();
    });
    filtersEl.appendChild(btn);
  }

  const gridEl = $('catalogGrid');
  gridEl.innerHTML = '';
  const activeIds = new Set(state.items.map((it) => it.id));
  const list =
    state.categoryFilter === 'all'
      ? SUBSCRIPTION_CATALOG
      : SUBSCRIPTION_CATALOG.filter((it) => it.category === state.categoryFilter);

  for (const sub of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isIn = activeIds.has(sub.id);
    btn.className = `cat-item${isIn ? ' selected' : ''}`;
    btn.innerHTML = `
      <span class="cat-item-name">${isIn ? '✓ ' : '+ '}${sub.name}</span>
      <span class="cat-item-price">${fmtRmb(sub.price)}/${CYCLE_LABELS[sub.cycle].replace('连续包', '')} · ${sub.channel}</span>
    `;
    btn.addEventListener('click', () => {
      if (isIn) {
        state.items = state.items.filter((it) => it.id !== sub.id);
        showToast(`已从账本移除 ${sub.name}`);
      } else {
        state.items = [createSubscriptionItem({ id: sub.id }), ...state.items];
        showToast(`已加入 ${sub.name}（${fmtRmb(sub.price)}/${CYCLE_LABELS[sub.cycle].replace('连续包', '')}）`);
      }
      updateAll();
    });
    gridEl.appendChild(btn);
  }
}

function renderLedgerList(report) {
  const listEl = $('ledgerList');
  listEl.innerHTML = '';
  $('ledgerCountSub').textContent = `共 ${report.items.length} 项 · 在扣 ${report.activeCount} / 已砍 ${report.cutCount}`;

  const order = { zombie: 0, bleed: 1, watch: 2, worth: 3 };
  const sorted = [...report.items].sort((a, b) => {
    if (a.cut !== b.cut) return a.cut ? 1 : -1;
    if (order[a.level] !== order[b.level]) return order[a.level] - order[b.level];
    return b.annualCost - a.annualCost;
  });

  for (const item of sorted) {
    const row = document.createElement('div');
    row.className = `sub-row level-${item.level}${item.cut ? ' is-cut' : ''}`;
    const cpuText = Number.isFinite(item.costPerUse) ? `单次 ${fmtRmb(item.costPerUse)}` : '全年0次';
    const baitTag =
      item.baitMultiplier && item.baitMultiplier >= 2
        ? `<span class="pill pill-bleed">${item.cycle === 'weekly' ? '首周' : '首月'}¥${item.firstPeriodPrice}→涨${item.baitMultiplier}倍</span>`
        : '';
    const appleTag =
      item.appleTaxAnnual > 0
        ? `<span class="pill pill-apple">苹果溢价 +${fmtRmb(item.appleTaxAnnual)}/年</span>`
        : '';
    const hintOpen = state.expandedHintId === item.id;

    row.innerHTML = `
      <div class="sub-top">
        <div class="sub-title-wrap">
          <span class="sub-name">${item.name}</span>
          <span class="pill pill-${item.level}">${item.levelLabel}</span>
          <span class="pill pill-channel">${item.channel} · ${item.billingDay}号扣</span>
          ${baitTag}
          ${appleTag}
        </div>
        <div class="sub-cost-box">
          <span class="sub-annual${item.level === 'zombie' && !item.cut ? ' danger' : ''}">${fmtRmb(item.annualCost)}/年</span>
          <button type="button" class="btn btn-sm ${item.cut ? 'btn-primary' : 'btn-danger'}" data-action="toggle-cut">
            ${item.cut ? '恢复' : '✂ 砍掉'}
          </button>
        </div>
      </div>
      <div class="sub-controls">
        <label class="uses-control">
          <span>年用</span>
          <input type="range" min="0" max="120" step="1" value="${Math.min(120, item.usesPerYear)}" data-action="uses" />
          <strong>${item.usesPerYear} 次</strong>
          <span>（${cpuText}）</span>
        </label>
        <div style="display:flex;gap:6px;align-items:center;">
          <button type="button" class="btn btn-sm" data-action="toggle-hint">${hintOpen ? '收起退订路径' : '怎么退订？'}</button>
          <button type="button" class="btn btn-sm" data-action="remove" title="删除此条">✕</button>
        </div>
      </div>
      ${hintOpen ? `<div class="cancel-hint">退订路径：${item.cancelHint}</div>` : ''}
    `;

    row.querySelector('[data-action="toggle-cut"]').addEventListener('click', () => {
      state.items = state.items.map((it) => (it.id === item.id ? { ...it, cut: !it.cut } : it));
      updateAll();
    });

    row.querySelector('[data-action="uses"]').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      state.items = state.items.map((it) => (it.id === item.id ? { ...it, usesPerYear: val } : it));
      updateAll();
    });

    row.querySelector('[data-action="toggle-hint"]').addEventListener('click', () => {
      state.expandedHintId = state.expandedHintId === item.id ? null : item.id;
      renderLedgerList(state.report);
    });

    row.querySelector('[data-action="remove"]').addEventListener('click', () => {
      state.items = state.items.filter((it) => it.id !== item.id);
      updateAll();
    });

    listEl.appendChild(row);
  }
}

function renderCategoryBreakdown(report) {
  const bar = $('catBar');
  const legend = $('catLegend');
  bar.innerHTML = '';
  legend.innerHTML = '';

  const entries = Object.entries(report.byCategory).sort((a, b) => b[1] - a[1]);
  const total = report.activeAnnual || 1;

  for (const [catId, amt] of entries) {
    const meta = CATEGORY_META[catId] || CATEGORY_META.ai_office;
    const pct = (amt / total) * 100;
    const seg = document.createElement('div');
    seg.className = 'bar-seg';
    seg.style.width = `${pct}%`;
    seg.style.background = meta.color;
    bar.appendChild(seg);

    const item = document.createElement('span');
    item.innerHTML = `<span class="legend-dot" style="background:${meta.color}"></span>${meta.label} ${fmtRmb(amt)} (${pct.toFixed(0)}%)`;
    legend.appendChild(item);
  }

  const chEntries = Object.entries(report.byChannel)
    .sort((a, b) => b[1] - a[1])
    .map(([ch, amt]) => `${ch} ${fmtRmb(amt)}`);
  $('channelSplitSub').textContent = chEntries.join(' · ') || '暂无在扣项';
}

function updateAll() {
  const report = evaluateLedger(state.items, {
    startYear: 2027,
    startMonth: 1,
    annualReturnPct: state.annualReturnPct,
  });
  state.report = report;

  // Top verdict badge
  const badge = $('verdictBadge');
  badge.className = `verdict-badge ${report.verdictTone}`;
  badge.textContent = `${report.verdict} · 健康分 ${report.healthScore}`;

  // Tagline
  const preset = PERSONA_PRESETS[state.presetId];
  $('presetTagline').textContent =
    report.savedAnnual > 0
      ? `已标记砍掉 ${report.cutCount} 项会员：年度支出从 ${fmtRmb(report.grossAnnual)} 降至 ${fmtRmb(report.activeAnnual)}，每年立省 ${fmtRmb(report.savedAnnual)}（按 ${state.annualReturnPct.toFixed(1)}% 复利 5 年多攒 ${fmtRmb(report.opp5ySaved.futureValue)}）`
      : preset
      ? preset.tagline
      : `当前共勾选 ${report.activeCount} 项订阅，年度流血 ${fmtRmb(report.activeAnnual)}，5 年复利机会成本 ${fmtRmb(report.opp5yActive.futureValue)}`;

  // KPI cards
  $('kpiAnnual').textContent = fmtRmb(report.activeAnnual);
  $('kpiAnnual').className = `kpi-value ${report.activeAnnual >= 2400 ? 'danger' : 'good'}`;
  $('kpiAnnualCard').className = `kpi-card ${report.activeAnnual >= 2400 ? 'highlight-danger' : 'highlight-good'}`;
  $('kpiAnnualNote').textContent = `月均 ${fmtRmb(report.activeMonthlyAvg, true)} · 原账单 ${fmtRmb(report.grossAnnual)}`;

  $('kpiOpp5y').textContent = fmtRmb(report.opp5yActive.futureValue);
  $('kpiOppNote').textContent = `本金 ${fmtRmb(report.opp5yActive.principal)} + 复利 ${fmtRmb(report.opp5yActive.interest)}（10年 ${fmtRmb(report.opp10yActive.futureValue)}）`;

  $('kpiZombie').textContent =
    report.zombieCount > 0 ? `${report.zombieCount} 项 · ${fmtRmb(report.zombieAnnualBleed)}` : '0 项 · 已清空';
  $('kpiZombie').className = `kpi-value ${report.zombieCount > 0 ? 'danger' : 'good'}`;
  $('kpiAppleNote').textContent =
    report.activeAppleTaxAnnual > 0
      ? `另有苹果内购溢价 ${fmtRmb(report.activeAppleTaxAnnual)}/年`
      : '当前无明显苹果内购溢价';

  $('kpiSaved').textContent = report.savedAnnual > 0 ? `+${fmtRmb(report.savedAnnual)}` : '¥0';
  $('kpiSavedNote').textContent =
    report.savedAnnual > 0
      ? `5 年复利多攒 ${fmtRmb(report.opp5ySaved.futureValue)}（砍 ${report.cutCount} 项）`
      : '点「✂ 一键砍僵尸」立即测算止血';

  // Equivalents strip
  const showSavedEq = report.savedAnnual > 0;
  $('equivTitle').textContent = showSavedEq ? '每年止血省下的钱，够买：' : '每年悄悄流走的钱，等价于：';
  const eqList = showSavedEq ? report.equivalentsSaved : report.equivalentsActive;
  $('equivStrip').innerHTML = eqList
    .slice(0, 6)
    .map(
      (eq) => `
      <div class="equiv-pill">
        <span class="equiv-name">${eq.name}</span>
        <span class="equiv-num">${eq.display}</span>
      </div>`
    )
    .join('');

  $('yieldLabel').textContent = `${state.annualReturnPct.toFixed(1)}%`;
  $('yieldSlider').value = String(state.annualReturnPct);

  $('calendarSub').textContent = `年排程 ${report.calendar.events.length} 笔 · 峰值 ${report.calendar.peakMonth.label} ${fmtRmb(report.calendar.peakMonth.total)}`;

  // Update active preset button highlight
  document.querySelectorAll('#presetGroup [data-preset]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === state.presetId);
  });

  renderCategoryBreakdown(report);
  renderCatalog();
  renderLedgerList(report);
  renderCompareTable();
  drawWalletDiorama($('walletCanvas'), report, state.tick);
  drawCalendarHeatmap($('calendarCanvas'), report);
  saveLocal();
}

function bindEvents() {
  document.querySelectorAll('#presetGroup [data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.presetId = btn.dataset.preset;
      state.items = buildPresetLedger(state.presetId);
      state.expandedHintId = null;
      updateAll();
      showToast(`已切换至「${PERSONA_PRESETS[state.presetId].name}」`);
    });
  });

  const doCutZombies = () => {
    state.items = markZombiesCut(state.items, false);
    updateAll();
    showToast(`已一键砍掉僵尸会员，年省 ${fmtRmb(state.report.savedAnnual)}！`);
  };
  $('btnCutZombies').addEventListener('click', doCutZombies);
  $('btnCutZombieAction').addEventListener('click', doCutZombies);

  $('btnCutBleedAction').addEventListener('click', () => {
    state.items = markZombiesCut(state.items, true);
    updateAll();
    showToast(`僵尸+重度流血全部止血，年省 ${fmtRmb(state.report.savedAnnual)}！`);
  });

  $('btnSwitchDirect').addEventListener('click', () => {
    let count = 0;
    state.items = state.items.map((it) => {
      if (!it.cut && it.channel === '苹果订阅' && it.appleTaxDiff > 0) {
        count += 1;
        return {
          ...it,
          channel: '微信免密',
          price: round2(Math.max(1, it.price - it.appleTaxDiff)),
          appleTaxDiff: 0,
        };
      }
      return it;
    });
    updateAll();
    showToast(count > 0 ? `已将 ${count} 项苹果内购改为官渠直充，省下苹果税！` : '当前没有含溢价的苹果内购项');
  });

  $('btnRestoreAll').addEventListener('click', () => {
    state.items = buildPresetLedger(state.presetId);
    updateAll();
    showToast('已恢复当前画像原始账单');
  });

  $('yieldSlider').addEventListener('input', (e) => {
    state.annualReturnPct = Number(e.target.value);
    updateAll();
  });

  $('btnToggleCustom').addEventListener('click', () => {
    $('customForm').classList.toggle('hidden');
  });

  $('customForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('cfName').value.trim();
    const price = Number($('cfPrice').value);
    if (!name || !(price > 0)) return;
    const item = createSubscriptionItem({
      id: `custom_${Date.now()}`,
      name,
      price,
      cycle: $('cfCycle').value,
      channel: $('cfChannel').value,
      usesPerYear: Number($('cfUses').value || 0),
      billingDay: 15,
    });
    state.items = [item, ...state.items];
    $('cfName').value = '';
    $('customForm').classList.add('hidden');
    updateAll();
    showToast(`已加入自定义订阅「${name}」`);
  });

  $('btnExportCard').addEventListener('click', () => {
    const presetName = PERSONA_PRESETS[state.presetId]?.name || '我的离线账本';
    const cardCanvas = renderCutReceiptCanvas(state.report, presetName);
    const a = document.createElement('a');
    a.href = cardCanvas.toDataURL('image/png');
    a.download = `lazycraft-003-断舍离体检单.png`;
    a.click();
    showToast('已生成并导出高清省钱体检单 PNG');
  });

  $('btnExportJson').addEventListener('click', async () => {
    const pass = $('backupPass').value.trim();
    const plain = serializeLedger(state.items, { annualReturnPct: state.annualReturnPct });
    let payload = plain;
    let filename = 'lazycraft-003-ledger.json';
    if (pass) {
      if (!window.crypto || !window.crypto.subtle) {
        showToast('当前环境不支持 Web Crypto，请留空口令导出明文');
        return;
      }
      payload = await encryptText(plain, pass);
      filename = 'lazycraft-003-ledger.encrypted.json';
    }
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(pass ? '已导出 AES-256 加密离线账本 JSON' : '已导出本地离线账本 JSON');
  });

  $('btnImportJson').addEventListener('click', () => $('importFileInput').click());
  $('importFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      let text = await file.text();
      const probe = JSON.parse(text);
      if (probe && probe.schema === ENCRYPTED_SCHEMA) {
        const pass = $('backupPass').value.trim() || window.prompt('该账本已加密，请输入解密口令：') || '';
        if (!pass) return;
        text = await decryptText(probe, pass);
      }
      const parsed = parseLedger(text);
      state.items = parsed.items;
      state.annualReturnPct = parsed.annualReturnPct;
      updateAll();
      showToast(`已成功恢复 ${parsed.items.length} 条离线订阅记录`);
    } catch (err) {
      showToast(`导入失败：${err.message || '口令错误或文件损坏'}`);
    } finally {
      e.target.value = '';
    }
  });

  window.addEventListener('resize', () => {
    if (state.report) {
      drawWalletDiorama($('walletCanvas'), state.report, state.tick);
      drawCalendarHeatmap($('calendarCanvas'), state.report);
    }
  });
}

function animate() {
  state.tick += 1;
  if (state.report) {
    drawWalletDiorama($('walletCanvas'), state.report, state.tick);
  }
  requestAnimationFrame(animate);
}

loadLocal();
bindEvents();
updateAll();
requestAnimationFrame(animate);
