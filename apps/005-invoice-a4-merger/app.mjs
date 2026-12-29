import {
  CATEGORY_META,
  DEFAULT_COMPANY_PROFILE,
  LAYOUT_PRESETS,
  MM_TO_PT,
  auditInvoices,
  buildReimbursementCsv,
  buildSamplePresets,
  computeA4ImpositionPlan,
  detectContentBoundsFromLuma,
  formatYuan,
  parseChineseInvoiceText,
  validateUnifiedSocialCreditCode,
} from './engine.mjs';
import {
  renderDeskPreviewCanvas,
  renderReimbursementReportCardCanvas,
  renderSampleInvoiceCanvas,
} from './renderer.mjs';

const PRESETS = buildSamplePresets();
let pdfjsPromise = null;

function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('./vendor/pdf.min.mjs').then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
      return mod;
    });
  }
  return pdfjsPromise;
}

const state = {
  activePresetId: 'year_end_trip',
  invoices: [],
  previewMap: new Map(), // id -> HTMLCanvasElement
  rawFileMap: new Map(), // id -> { kind: 'pdf', bytes: Uint8Array, pageIndex: number } | { kind: 'image', dataUrl: string }
  layoutMode: '4up',
  orientation: 'landscape',
  autoCrop: true,
  showCutLines: true,
  bindingMargin: true,
  includeCover: true,
  pageIndex: 0,
  profile: { ...DEFAULT_COMPANY_PROFILE },
  plan: null,
  audit: null,
};

const els = {
  deskCanvas: document.getElementById('deskCanvas'),
  presetButtons: document.getElementById('presetButtons'),
  layoutSeg: document.getElementById('layoutSeg'),
  orientSeg: document.getElementById('orientSeg'),
  chkAutoCrop: document.getElementById('chkAutoCrop'),
  chkCutLines: document.getElementById('chkCutLines'),
  chkBinding: document.getElementById('chkBinding'),
  chkIncludeCover: document.getElementById('chkIncludeCover'),
  btnPrevPage: document.getElementById('btnPrevPage'),
  btnNextPage: document.getElementById('btnNextPage'),
  pageIndicator: document.getElementById('pageIndicator'),
  auditBanner: document.getElementById('auditBanner'),
  auditBannerTitle: document.getElementById('auditBannerTitle'),
  auditBannerSub: document.getElementById('auditBannerSub'),
  btnFixIssues: document.getElementById('btnFixIssues'),
  kpiTotal: document.getElementById('kpiTotal'),
  kpiTotalSub: document.getElementById('kpiTotalSub'),
  kpiDeduct: document.getElementById('kpiDeduct'),
  kpiTaxSub: document.getElementById('kpiTaxSub'),
  kpiPaper: document.getElementById('kpiPaper'),
  kpiPaperSub: document.getElementById('kpiPaperSub'),
  kpiRiskCard: document.getElementById('kpiRiskCard'),
  kpiRiskLabel: document.getElementById('kpiRiskLabel'),
  kpiRisk: document.getElementById('kpiRisk'),
  kpiRiskSub: document.getElementById('kpiRiskSub'),
  inputBuyerName: document.getElementById('inputBuyerName'),
  inputBuyerTax: document.getElementById('inputBuyerTax'),
  usccStatus: document.getElementById('usccStatus'),
  dropzone: document.getElementById('dropzone'),
  fileInput: document.getElementById('fileInput'),
  btnPickFiles: document.getElementById('btnPickFiles'),
  btnExportPdf: document.getElementById('btnExportPdf'),
  btnExportPng: document.getElementById('btnExportPng'),
  btnExportCsv: document.getElementById('btnExportCsv'),
  btnClearAll: document.getElementById('btnClearAll'),
  btnSelectAll: document.getElementById('btnSelectAll'),
  listHeaderTitle: document.getElementById('listHeaderTitle'),
  invoiceList: document.getElementById('invoiceList'),
  catBarStrip: document.getElementById('catBarStrip'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function extractLumaFromCanvas(canvas) {
  const maxDim = 220;
  const scale = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  const w = Math.max(16, Math.round(canvas.width * scale));
  const h = Math.max(16, Math.round(canvas.height * scale));
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.fillStyle = '#ffffff';
  tctx.fillRect(0, 0, w, h);
  tctx.drawImage(canvas, 0, 0, w, h);
  const data = tctx.getImageData(0, 0, w, h).data;
  const luma = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < luma.length; i += 1, p += 4) {
    luma[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
  }
  return { luma, w, h };
}

function loadPreset(presetId) {
  const preset = PRESETS[presetId];
  if (!preset) return;
  state.activePresetId = presetId;
  state.invoices = preset.invoices.map((item) => ({
    ...item,
    cropBounds: item.cropBounds ? { ...item.cropBounds } : null,
  }));
  state.previewMap.clear();
  state.rawFileMap.clear();
  for (const inv of state.invoices) {
    state.previewMap.set(inv.id, renderSampleInvoiceCanvas(inv));
  }
  state.pageIndex = 0;
  if (presetId === 'daily_commute') {
    state.layoutMode = '2up';
    state.orientation = 'portrait';
  } else {
    state.layoutMode = '4up';
    state.orientation = 'landscape';
  }
  syncControlButtons();
  recomputeAndRender();
}

function syncControlButtons() {
  els.layoutSeg.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.layout === state.layoutMode);
  });
  els.orientSeg.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.orient === state.orientation);
  });
  els.presetButtons.querySelectorAll('.chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === state.activePresetId);
  });
  els.chkAutoCrop.checked = state.autoCrop;
  els.chkCutLines.checked = state.showCutLines;
  els.chkBinding.checked = state.bindingMargin;
  els.chkIncludeCover.checked = state.includeCover;
}

function recomputeAndRender() {
  state.audit = auditInvoices(state.invoices, state.profile);
  state.plan = computeA4ImpositionPlan(state.invoices, {
    layoutMode: state.layoutMode,
    orientation: state.orientation,
    bindingMargin: state.bindingMargin,
    autoCrop: state.autoCrop,
    autoRotate: true,
  });
  const totalPages = Math.max(1, state.plan.pages.length);
  if (state.pageIndex >= totalPages) state.pageIndex = totalPages - 1;
  if (state.pageIndex < 0) state.pageIndex = 0;

  renderAuditAndKpis();
  renderInvoiceList();
  renderCanvasNow();
}

function renderCanvasNow() {
  const invoiceMap = new Map(state.invoices.map((inv) => [inv.id, inv]));
  renderDeskPreviewCanvas(els.deskCanvas, {
    plan: state.plan,
    audit: state.audit,
    pageIndex: state.pageIndex,
    showCutLines: state.showCutLines,
    autoCrop: state.autoCrop,
    invoiceMap,
    previewMap: state.previewMap,
  });
  const totalPages = Math.max(1, state.plan.pages.length);
  els.pageIndicator.textContent = `第 ${state.plan.pages.length ? state.pageIndex + 1 : 0} / ${state.plan.pages.length} 页`;
  els.btnPrevPage.disabled = state.pageIndex <= 0;
  els.btnNextPage.disabled = state.pageIndex >= totalPages - 1;
}

function renderAuditAndKpis() {
  const { audit, plan } = state;
  const hasErr = audit.errorCount > 0;

  els.auditBanner.classList.toggle('has-errors', hasErr);
  if (hasErr) {
    els.auditBannerTitle.textContent = `揪出 ${audit.errorCount} 处报销雷区（涉及 ${formatYuan(audit.riskyAmount)}）`;
    const brief = audit.issues
      .filter((x) => x.severity === 'error')
      .slice(0, 2)
      .map((x) => `${x.label}`)
      .join(' + ');
    els.auditBannerSub.textContent = `拦截项：${brief}；剔除后合规总额应为 ${formatYuan(audit.cleanTotalAmount)}`;
    els.btnFixIssues.hidden = false;
    els.btnFixIssues.textContent = `一键剔除异常票`;
  } else if (audit.activeCount === 0) {
    els.auditBannerTitle.textContent = '当前未勾选任何发票';
    els.auditBannerSub.textContent = '拖入本地 PDF/图片或点上方「一键试玩样票」开始拼版。';
    els.btnFixIssues.hidden = true;
  } else {
    els.auditBannerTitle.textContent = `全部 ${audit.activeCount} 张核对通过 · 0 重复 · 抬头全一致`;
    els.auditBannerSub.textContent = `已省下 ${plan.savedSheets} 张 A4 纸（省纸 ${plan.savedPercent}%），可直接导出打印级 PDF`;
    els.btnFixIssues.hidden = true;
  }

  els.kpiTotal.textContent = formatYuan(audit.totalAmount);
  els.kpiTotalSub.textContent = `不含税 ${formatYuan(audit.preTaxAmount)} · 勾选 ${audit.activeCount} 张`;

  els.kpiDeduct.textContent = formatYuan(audit.deductibleTaxAmount);
  els.kpiTaxSub.textContent = `票面总税额 ${formatYuan(audit.taxAmount)}`;

  els.kpiPaper.textContent = `${plan.rawSheets}张 → ${plan.packedSheets}页`;
  const shortLayout = plan.layoutLabel.replace(/^A4\s*/, '').replace(/[（(][^）)]+[）)]/, '');
  els.kpiPaperSub.textContent = `${shortLayout} · 省纸 ${plan.savedPercent}%`;

  if (hasErr) {
    els.kpiRiskCard.className = 'kpi-card red';
    els.kpiRiskLabel.textContent = '待排雷异常金额';
    els.kpiRisk.textContent = formatYuan(audit.riskyAmount);
    els.kpiRiskSub.textContent = `${audit.errorCount} 处重复或错抬头待剔除`;
  } else {
    els.kpiRiskCard.className = 'kpi-card green';
    els.kpiRiskLabel.textContent = '已拦截剔除异常';
    els.kpiRisk.textContent = `${audit.excludedCount} 张`;
    els.kpiRiskSub.textContent = audit.excludedCount > 0 ? '问题票已安全移出打印队列' : '全部发票均合规';
  }

  const uscc = validateUnifiedSocialCreditCode(state.profile.buyerTaxId);
  els.usccStatus.textContent = uscc.valid ? 'GB 32100 校验通过' : uscc.reason;
  els.usccStatus.className = `uscc-pill ${uscc.valid ? 'ok' : 'bad'}`;
}

function renderInvoiceList() {
  const { audit, plan } = state;
  els.listHeaderTitle.textContent = `发票明细与自动核对台账（勾选 ${audit.activeCount} / 共 ${state.invoices.length} 张）`;
  els.invoiceList.innerHTML = '';

  if (state.invoices.length === 0) {
    const empty = document.createElement('div');
    empty.style.padding = '22px 14px';
    empty.style.textAlign = 'center';
    empty.style.color = '#765c47';
    empty.textContent = '还没有发票，把电脑或手机里的电子发票 PDF 拖进来吧。';
    els.invoiceList.appendChild(empty);
  } else {
    state.invoices.forEach((inv, idx) => {
      const findings = audit.findingsById[inv.id] || [];
      const err = findings.find((f) => f.severity === 'error');
      const warn = findings.find((f) => f.severity === 'warn');
      const row = document.createElement('div');
      row.className = `inv-row${inv.included === false ? ' excluded' : ''}${err ? ' has-error' : ''}`;

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'inv-check';
      chk.checked = inv.included !== false;
      chk.setAttribute('aria-label', `勾选 ${inv.shortTitle || inv.sellerName}`);
      chk.addEventListener('change', () => {
        inv.included = chk.checked;
        recomputeAndRender();
      });

      const main = document.createElement('div');
      main.className = 'inv-main';
      main.addEventListener('click', () => {
        // 点击跳到该发票所在的 A4 拼版页
        const pIdx = plan.pages.findIndex((pg) => pg.placements.some((pl) => pl.invoiceId === inv.id));
        if (pIdx >= 0 && pIdx !== state.pageIndex) {
          state.pageIndex = pIdx;
          renderCanvasNow();
        }
      });

      const top = document.createElement('div');
      top.className = 'inv-top';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'inv-name';
      nameSpan.textContent = inv.shortTitle || inv.sellerName || inv.filename;
      top.appendChild(nameSpan);

      const statusTag = document.createElement('span');
      if (inv.included === false) {
        statusTag.className = 'tag-pill';
        statusTag.style.background = '#e8dec9';
        statusTag.style.color = '#6e5744';
        statusTag.textContent = '已剔除';
      } else if (err) {
        statusTag.className = 'tag-pill tag-err';
        statusTag.textContent = err.label;
      } else if (warn) {
        statusTag.className = 'tag-pill tag-warn';
        statusTag.textContent = warn.label;
      } else {
        statusTag.className = 'tag-pill tag-ok';
        statusTag.textContent = '合规';
      }
      top.appendChild(statusTag);

      if (inv.cropBounds && inv.cropBounds.trimmedAreaRatio >= 0.3) {
        const cropTag = document.createElement('span');
        cropTag.className = 'tag-pill tag-crop';
        cropTag.textContent = `去白边 ${Math.round(inv.cropBounds.trimmedAreaRatio * 100)}%`;
        top.appendChild(cropTag);
      }

      const meta = document.createElement('div');
      meta.className = 'inv-meta';
      const catLabel = CATEGORY_META[inv.category]?.label || '其他';
      const tail = inv.invoiceNumber ? `票号…${inv.invoiceNumber.slice(-8)}` : '无票号';
      meta.textContent = `${inv.issueDate || '未知日期'} · ${catLabel} · ${tail} · 税 ${formatYuan(inv.tax || 0)}`;
      main.appendChild(top);
      main.appendChild(meta);

      if (inv.included !== false && (err || warn)) {
        const issueLine = document.createElement('div');
        issueLine.className = 'inv-issue-line';
        issueLine.textContent = (err || warn).message;
        main.appendChild(issueLine);
      }

      const right = document.createElement('div');
      right.className = 'inv-right';
      const amt = document.createElement('div');
      amt.className = 'inv-amount';
      amt.textContent = formatYuan(inv.amount || 0);

      const acts = document.createElement('div');
      acts.className = 'inv-row-actions';
      const btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'icon-btn';
      btnUp.title = '上移一位';
      btnUp.textContent = '↑';
      btnUp.disabled = idx === 0;
      btnUp.addEventListener('click', (e) => {
        e.stopPropagation();
        if (idx > 0) {
          [state.invoices[idx - 1], state.invoices[idx]] = [state.invoices[idx], state.invoices[idx - 1]];
          recomputeAndRender();
        }
      });
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'icon-btn';
      btnDel.title = '从列表中删除';
      btnDel.textContent = '×';
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        state.invoices.splice(idx, 1);
        state.previewMap.delete(inv.id);
        state.rawFileMap.delete(inv.id);
        recomputeAndRender();
      });
      acts.appendChild(btnUp);
      acts.appendChild(btnDel);
      right.appendChild(amt);
      right.appendChild(acts);

      row.appendChild(chk);
      row.appendChild(main);
      row.appendChild(right);
      els.invoiceList.appendChild(row);
    });
  }

  // 底部科目汇总胶囊条
  els.catBarStrip.innerHTML = '';
  for (const cat of audit.categories) {
    const pill = document.createElement('span');
    pill.className = 'cat-pill';
    pill.innerHTML = `<span class="cat-dot" style="background:${cat.color}"></span><span>${cat.label} ${formatYuan(cat.amount)}</span>`;
    els.catBarStrip.appendChild(pill);
  }
}

async function ingestRealPdfFile(file) {
  const pdfjs = await loadPdfJs();
  const buf = await file.arrayBuffer();
  const rawBytes = new Uint8Array(buf);
  const cMapUrl = new URL('./vendor/cmaps/', import.meta.url).href;
  const doc = await pdfjs.getDocument({
    data: rawBytes.slice(),
    cMapUrl,
    cMapPacked: true,
  }).promise;

  const added = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const vp1 = page.getViewport({ scale: 1 });
    const pageWidthMm = Number((vp1.width / MM_TO_PT).toFixed(1));
    const pageHeightMm = Number((vp1.height / MM_TO_PT).toFixed(1));

    const renderVp = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(renderVp.width);
    canvas.height = Math.round(renderVp.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

    const { luma, w, h } = extractLumaFromCanvas(canvas);
    const cropBounds = detectContentBoundsFromLuma(luma, w, h);

    let rawText = '';
    try {
      const tc = await page.getTextContent();
      rawText = tc.items.map((it) => it.str || '').join(' ');
    } catch {
      rawText = '';
    }
    const parsed = parseChineseInvoiceText(rawText, file.name);
    const id = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-p${p}`;
    const item = {
      id,
      sourceType: 'pdf',
      filename: doc.numPages > 1 ? `${file.name} (第${p}页)` : file.name,
      shortTitle: parsed.sellerName || file.name.replace(/\.pdf$/i, ''),
      ...parsed,
      pageWidthMm,
      pageHeightMm,
      cropBounds,
      hasBottomWhitespace: cropBounds.trimmedAreaRatio >= 0.3,
      included: true,
    };
    state.previewMap.set(id, canvas);
    state.rawFileMap.set(id, { kind: 'pdf', bytes: rawBytes, pageIndex: p - 1 });
    added.push(item);
  }
  return added;
}

async function ingestRealImageFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  const { luma, w, h } = extractLumaFromCanvas(canvas);
  const cropBounds = detectContentBoundsFromLuma(luma, w, h);
  const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const ratio = canvas.height / Math.max(1, canvas.width);
  const pageWidthMm = 210;
  const pageHeightMm = Number((210 * ratio).toFixed(1));
  const item = {
    id,
    sourceType: 'image',
    filename: file.name,
    shortTitle: file.name.replace(/\.[^.]+$/, ''),
    sellerName: file.name.replace(/\.[^.]+$/, ''),
    invoiceType: '图片发票截图',
    isSpecialVat: false,
    invoiceCode: '',
    invoiceNumber: '',
    issueDate: state.profile.referenceDate,
    buyerName: state.profile.buyerName,
    buyerTaxId: state.profile.buyerTaxId,
    amount: 0,
    tax: 0,
    category: 'other',
    pageWidthMm,
    pageHeightMm,
    cropBounds,
    hasBottomWhitespace: cropBounds.trimmedAreaRatio >= 0.3,
    included: true,
  };
  state.previewMap.set(id, canvas);
  state.rawFileMap.set(id, { kind: 'image', dataUrl });
  return [item];
}

async function handleSelectedFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  showToast(`正在本地解析 ${files.length} 个文件…`);
  const imported = [];
  for (const file of files) {
    try {
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        imported.push(...(await ingestRealPdfFile(file)));
      } else if (file.type.startsWith('image/')) {
        imported.push(...(await ingestRealImageFile(file)));
      }
    } catch (err) {
      console.error('解析失败:', file.name, err);
      showToast(`文件 ${file.name} 解析失败`);
    }
  }
  if (imported.length > 0) {
    // 如果当前是示例数据，先询问式自动替换成用户真实发票；否则追加
    const onlySamples = state.invoices.every((x) => x.sourceType === 'sample');
    if (onlySamples) {
      state.invoices = imported;
      state.activePresetId = '';
    } else {
      state.invoices.push(...imported);
    }
    state.pageIndex = 0;
    syncControlButtons();
    recomputeAndRender();
    showToast(`已本地导入 ${imported.length} 页发票，零上传！`);
  }
}

function canvasCropToPngBytes(sourceCanvas, crop) {
  const sx = Math.floor(sourceCanvas.width * crop.x0);
  const sy = Math.floor(sourceCanvas.height * crop.y0);
  const sw = Math.max(1, Math.round(sourceCanvas.width * (crop.x1 - crop.x0)));
  const sh = Math.max(1, Math.round(sourceCanvas.height * (crop.y1 - crop.y0)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const dataUrl = out.toDataURL('image/png');
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function buildMergedPdfBytes() {
  const { PDFDocument, degrees, rgb } = window.PDFLib;
  const outDoc = await PDFDocument.create();
  outDoc.setTitle('报销电子发票 A4 拼版打印件 · 懒人手工 #005');
  outDoc.setProducer('懒人手工日志 · 本地纯浏览器矢量拼版内核');

  const { plan, audit, autoCrop, showCutLines, includeCover } = state;
  if (includeCover && audit.activeCount > 0) {
    const reportCanvas = renderReimbursementReportCardCanvas(state);
    const pngBytes = canvasCropToPngBytes(reportCanvas, { x0: 0, y0: 0, x1: 1, y1: 1 });
    const coverImg = await outDoc.embedPng(pngBytes);
    const a4W = 210 * MM_TO_PT;
    const a4H = 297 * MM_TO_PT;
    const coverPage = outDoc.addPage([a4W, a4H]);
    const scale = Math.min((a4W - 24) / coverImg.width, (a4H - 24) / coverImg.height);
    const dw = coverImg.width * scale;
    const dh = coverImg.height * scale;
    coverPage.drawImage(coverImg, {
      x: (a4W - dw) / 2,
      y: (a4H - dh) / 2,
      width: dw,
      height: dh,
    });
  }

  const pdfCache = new Map();
  for (const pg of plan.pages) {
    const outPage = outDoc.addPage([plan.pagePt.w, plan.pagePt.h]);

    for (const pl of pg.placements) {
      const raw = state.rawFileMap.get(pl.invoiceId);
      const crop = autoCrop ? pl.crop : { x0: 0, y0: 0, x1: 1, y1: 1 };

      if (raw && raw.kind === 'pdf') {
        let srcDoc = pdfCache.get(raw.bytes);
        if (!srcDoc) {
          srcDoc = await PDFDocument.load(raw.bytes, { ignoreEncryption: true });
          pdfCache.set(raw.bytes, srcDoc);
        }
        const srcPage = srcDoc.getPage(raw.pageIndex);
        const { width: sw, height: sh } = srcPage.getSize();
        // pdf-lib 裁剪框原点在左下角，需将 Canvas 顶左归一化坐标翻转 y 轴
        const bbox = {
          left: crop.x0 * sw,
          right: crop.x1 * sw,
          top: (1 - crop.y0) * sh,
          bottom: (1 - crop.y1) * sh,
        };
        const embedded = await outDoc.embedPage(srcPage, bbox);
        if (pl.rotated) {
          outPage.drawPage(embedded, {
            x: pl.drawPt.x,
            y: pl.drawPt.y + pl.drawPt.h,
            width: pl.drawPt.h,
            height: pl.drawPt.w,
            rotate: degrees(-90),
          });
        } else {
          outPage.drawPage(embedded, {
            x: pl.drawPt.x,
            y: pl.drawPt.y,
            width: pl.drawPt.w,
            height: pl.drawPt.h,
          });
        }
      } else {
        const canvas = state.previewMap.get(pl.invoiceId);
        if (!canvas) continue;
        const pngBytes = canvasCropToPngBytes(canvas, crop);
        const embeddedImg = await outDoc.embedPng(pngBytes);
        if (pl.rotated) {
          outPage.drawImage(embeddedImg, {
            x: pl.drawPt.x,
            y: pl.drawPt.y + pl.drawPt.h,
            width: pl.drawPt.h,
            height: pl.drawPt.w,
            rotate: degrees(-90),
          });
        } else {
          outPage.drawImage(embeddedImg, {
            x: pl.drawPt.x,
            y: pl.drawPt.y,
            width: pl.drawPt.w,
            height: pl.drawPt.h,
          });
        }
      }
    }

    if (showCutLines) {
      for (const ln of pg.cutLines) {
        outPage.drawLine({
          start: { x: ln.x1Pt, y: ln.y1Pt },
          end: { x: ln.x2Pt, y: ln.y2Pt },
          thickness: 0.75,
          color: rgb(0.65, 0.45, 0.2),
          dashArray: [5, 4],
        });
      }
    }
  }

  return outDoc.save();
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function bindEvents() {
  // 生成一键示例场景按钮
  Object.values(PRESETS).forEach((preset) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.preset = preset.id;
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      loadPreset(preset.id);
      showToast(`已装入「${preset.label}」`);
    });
    els.presetButtons.appendChild(btn);
  });

  els.layoutSeg.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layout = btn.dataset.layout;
      state.layoutMode = layout;
      if (LAYOUT_PRESETS[layout]) {
        state.orientation = LAYOUT_PRESETS[layout].defaultOrientation;
      }
      state.pageIndex = 0;
      syncControlButtons();
      recomputeAndRender();
    });
  });

  els.orientSeg.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.orientation = btn.dataset.orient;
      syncControlButtons();
      recomputeAndRender();
    });
  });

  els.chkAutoCrop.addEventListener('change', () => {
    state.autoCrop = els.chkAutoCrop.checked;
    recomputeAndRender();
  });
  els.chkCutLines.addEventListener('change', () => {
    state.showCutLines = els.chkCutLines.checked;
    renderCanvasNow();
  });
  els.chkBinding.addEventListener('change', () => {
    state.bindingMargin = els.chkBinding.checked;
    recomputeAndRender();
  });
  els.chkIncludeCover.addEventListener('change', () => {
    state.includeCover = els.chkIncludeCover.checked;
  });

  els.btnPrevPage.addEventListener('click', () => {
    if (state.pageIndex > 0) {
      state.pageIndex -= 1;
      renderCanvasNow();
    }
  });
  els.btnNextPage.addEventListener('click', () => {
    if (state.pageIndex < state.plan.pages.length - 1) {
      state.pageIndex += 1;
      renderCanvasNow();
    }
  });

  els.btnFixIssues.addEventListener('click', () => {
    let removed = 0;
    for (const inv of state.invoices) {
      const errs = (state.audit.findingsById[inv.id] || []).filter((f) => f.severity === 'error');
      if (errs.length > 0 && inv.included !== false) {
        inv.included = false;
        removed += 1;
      }
    }
    state.pageIndex = 0;
    recomputeAndRender();
    showToast(`已一键剔除 ${removed} 张问题发票，合规总额 ${formatYuan(state.audit.totalAmount)}`);
  });

  els.btnSelectAll.addEventListener('click', () => {
    state.invoices.forEach((inv) => { inv.included = true; });
    recomputeAndRender();
  });

  els.btnClearAll.addEventListener('click', () => {
    state.invoices = [];
    state.previewMap.clear();
    state.rawFileMap.clear();
    state.activePresetId = '';
    syncControlButtons();
    recomputeAndRender();
    showToast('已清空队列，可拖入自己的电子发票');
  });

  els.inputBuyerName.value = state.profile.buyerName;
  els.inputBuyerTax.value = state.profile.buyerTaxId;
  els.inputBuyerName.addEventListener('input', () => {
    state.profile.buyerName = els.inputBuyerName.value.trim();
    recomputeAndRender();
  });
  els.inputBuyerTax.addEventListener('input', () => {
    state.profile.buyerTaxId = els.inputBuyerTax.value.trim().toUpperCase();
    recomputeAndRender();
  });

  els.btnPickFiles.addEventListener('click', () => els.fileInput.click());
  els.dropzone.addEventListener('click', () => els.fileInput.click());
  els.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });
  els.fileInput.addEventListener('change', () => {
    handleSelectedFiles(els.fileInput.files);
    els.fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((ev) => {
    els.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      els.dropzone.classList.add('dragover');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    els.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      els.dropzone.classList.remove('dragover');
    });
  });
  els.dropzone.addEventListener('drop', (e) => {
    handleSelectedFiles(e.dataTransfer?.files);
  });

  els.btnExportPdf.addEventListener('click', async () => {
    if (state.plan.packedSheets === 0) {
      showToast('请先至少勾选 1 张发票再导出 PDF');
      return;
    }
    els.btnExportPdf.disabled = true;
    els.btnExportPdf.textContent = '正在本地生成 PDF…';
    try {
      const bytes = await buildMergedPdfBytes();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      triggerDownload(blob, `报销发票A4拼版_${state.plan.layoutMode}_${state.profile.referenceDate}.pdf`);
      showToast(`已生成 ${state.plan.packedSheets + (state.includeCover ? 1 : 0)} 页打印级 A4 PDF（${Math.round(bytes.length / 1024)} KB）`);
    } catch (err) {
      console.error(err);
      showToast('PDF 导出失败，请查看控制台');
    } finally {
      els.btnExportPdf.disabled = false;
      els.btnExportPdf.textContent = '导出打印级 A4 PDF';
    }
  });

  els.btnExportPng.addEventListener('click', () => {
    const reportCanvas = renderReimbursementReportCardCanvas(state);
    reportCanvas.toBlob((blob) => {
      if (blob) {
        triggerDownload(blob, `报销核对单_${state.profile.referenceDate}.png`);
        showToast('已本地导出高清报销核对单 PNG');
      }
    }, 'image/png');
  });

  els.btnExportCsv.addEventListener('click', () => {
    const csv = buildReimbursementCsv(state.invoices, state.audit);
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `报销明细台账_${state.profile.referenceDate}.csv`);
    showToast('已导出 UTF-8 BOM 报销明细 CSV（Excel 直开不乱码）');
  });

  window.addEventListener('resize', () => {
    renderCanvasNow();
  });
}

// 供实机验收与截图测试钩子使用（只读/本地离线调用）
window.__LAZYCRAFT_APP__ = {
  getStateSnapshot: () => ({
    activePresetId: state.activePresetId,
    layoutMode: state.layoutMode,
    orientation: state.orientation,
    autoCrop: state.autoCrop,
    audit: state.audit,
    planSummary: {
      rawSheets: state.plan.rawSheets,
      packedSheets: state.plan.packedSheets,
      savedSheets: state.plan.savedSheets,
      savedPercent: state.plan.savedPercent,
    },
  }),
  renderReportCardDataUrl: () => renderReimbursementReportCardCanvas(state).toDataURL('image/png'),
  exportPdfBytesLength: async () => (await buildMergedPdfBytes()).length,
};

bindEvents();
loadPreset('year_end_trip');
