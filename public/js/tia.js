/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Longitudinal TIA Tracker
   Digital diary of transient neurological anomalies + exportable
   clinician PDF report (jsPDF, generated fully on-device; optional
   Claude-written clinical narrative when online).
   ═══════════════════════════════════════════════════════════════ */

import { t, tIn, getLang, locale } from './i18n.js';
import { $, openSheet, toast, svgIcon } from './ui.js';
import {
  getDiary, addDiaryEntry, updateDiaryEntry, deleteDiaryEntry, getSettings,
  getVitals, addVital, deleteVital, bpCategory,
} from './store.js';
import { getCapabilities, tiaReport, diaryPushSilent, transcribe, extractEpisode, bpInsights } from './api.js';

export const SYMPTOMS = ['numb', 'vision', 'speech', 'balance', 'confusion', 'headache', 'face'];
const WHEN_OFFSET = { now: 0, today: 3 * 3600e3, yesterday: 24 * 3600e3, week: 4 * 24 * 3600e3, older: 14 * 24 * 3600e3 };
const DUR = ['1_5', '5_30', '30_60', 'gt60', 'ongoing'];

/* ── red-flag logic: TIAs cluster before major strokes ── */
export function redFlag(entries) {
  const now = Date.now();
  const in7d = entries.filter((e) => now - e.ts < 7 * 24 * 3600e3).length;
  const in48h = entries.filter((e) => now - e.ts < 48 * 3600e3).length;
  return in48h >= 1 || in7d >= 2;
}

function fmtDate(ts) {
  return new Date(ts).toLocaleString(locale(), {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

/* ── list rendering ── */
export function renderDiary() {
  const entries = getDiary();
  const list = $('#diaryList');
  const empty = $('#diaryEmpty');
  const flag = $('#diaryRedFlag');

  $('#statTotal').textContent = entries.length;
  $('#stat30').textContent = entries.filter((e) => Date.now() - e.ts < 30 * 24 * 3600e3).length;

  const counts = {};
  for (const e of entries) for (const s of e.symptoms) counts[s] = (counts[s] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  $('#statCommon').textContent = top ? t('sym.' + top[0]).split('/')[0].trim().split(' ')[0] : '—';

  flag.hidden = !redFlag(entries);
  empty.hidden = entries.length > 0;
  renderTrend(entries);
  renderVitals();
  document.dispatchEvent(new CustomEvent('ca:data-changed'));

  list.querySelectorAll('.entry').forEach((n) => n.remove());
  for (const e of entries) {
    const row = document.createElement('div');
    row.className = 'entry';

    const ic = document.createElement('div');
    ic.className = 'eic';
    ic.appendChild(svgIcon('i-pulse', 22));

    const txt = document.createElement('div');
    txt.className = 'etxt';
    const title = document.createElement('b');
    title.textContent = e.symptoms.map((s) => t('sym.' + s)).join(' · ');
    const tags = document.createElement('div');
    tags.className = 'tags';
    const mk = (label) => {
      const sp = document.createElement('span');
      sp.className = 'tag'; sp.textContent = label; return sp;
    };
    if (e.side && e.side !== 'na') tags.appendChild(mk(t('side.' + e.side)));
    if (e.duration) tags.appendChild(mk(t('dur.' + e.duration)));
    tags.appendChild(mk(e.resolved ? '✓ ' + t('common.yes') : t('dur.ongoing')));
    if (e.notes) {
      const note = mk(e.notes.length > 34 ? e.notes.slice(0, 34) + '…' : e.notes);
      note.style.fontStyle = 'italic';
      tags.appendChild(note);
    }
    txt.append(title, tags);

    const right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:6px';
    const when = document.createElement('span');
    when.className = 'when'; when.textContent = fmtDate(e.ts);
    const del = document.createElement('button');
    del.className = 'del'; del.setAttribute('aria-label', 'Delete');
    del.appendChild(svgIcon('i-trash', 19));
    del.addEventListener('click', () => {
      const next = deleteDiaryEntry(e.id);
      toast(t('diary.deleted'));
      renderDiary();
      diaryPushSilent(next);
    });
    right.append(when, del);

    txt.style.cursor = 'pointer';
    txt.addEventListener('click', () => openAddSheet(e));
    row.append(ic, txt, right);
    list.appendChild(row);
  }
}

/* ── 8-week trend: single-series bars, brand hue, selective labels ── */
function renderTrend(entries) {
  const card = $('#trendCard');
  const host = $('#trendHost');
  if (!card || !host) return;
  card.hidden = entries.length === 0;
  if (entries.length === 0) { host.innerHTML = ''; return; }

  const WEEK = 7 * 24 * 3600e3;
  const now = Date.now();
  const counts = new Array(8).fill(0);
  for (const e of entries) {
    const ago = now - e.ts;
    if (ago < 0 || ago >= 8 * WEEK) continue;
    counts[7 - Math.floor(ago / WEEK)] += 1;
  }
  const maxV = Math.max(3, ...counts);
  const W = 320, H = 96, plotH = 64, baseY = 78, gap = 8;
  const bw = (W - gap * 7) / 8;
  const fmt = (ts) => new Date(ts).toLocaleDateString(locale(), { month: 'numeric', day: 'numeric' });
  const TODAY = { en: 'today', es: 'hoy', fr: "aujourd'hui" }[getLang()] || 'today';
  const maxIdx = counts.indexOf(Math.max(...counts));

  let bars = '';
  for (let i = 0; i < 8; i++) {
    const x = i * (bw + gap);
    const h = Math.round((counts[i] / maxV) * plotH);
    const weekStart = now - (8 - i) * WEEK;
    const label = `${fmt(weekStart)}–${fmt(weekStart + WEEK - 1)}: ${counts[i]}`;
    bars += `<rect x="${x}" y="${baseY - plotH}" width="${bw}" height="${plotH}" rx="4" fill="var(--surface-2)"><title>${label}</title></rect>`;
    if (h > 0) {
      bars += `<rect x="${x}" y="${baseY - h}" width="${bw}" height="${h}" rx="4" fill="#4F46E5"><title>${label}</title></rect>`;
    }
    if (i === maxIdx && counts[i] > 0) {
      bars += `<text x="${x + bw / 2}" y="${baseY - h - 6}" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink)">${counts[i]}</text>`;
    }
  }
  const total8w = counts.reduce((a, b) => a + b, 0);
  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"
         role="img" aria-label="${t('diary.trend')}: ${total8w}">
      ${bars}
      <line x1="0" y1="${baseY}" x2="${W}" y2="${baseY}" stroke="var(--line)" stroke-width="1"/>
      <text x="0" y="${H - 2}" font-size="10" fill="var(--ink-3)" font-weight="600">${fmt(now - 8 * WEEK)}</text>
      <text x="${W}" y="${H - 2}" text-anchor="end" font-size="10" fill="var(--ink-3)" font-weight="600">${TODAY}</text>
    </svg>`;
}

/* ═══════════════ blood-pressure log (hypertension = #1 risk) ═══════════════
   Chart: two-series line (systolic above diastolic by definition), dataviz-
   validated pair #6E7BF2 / #0F9DB8 (passes light+dark surfaces); diastolic
   dashed + both direct-labeled so identity never rides on color alone. */

const BP_COLORS = { sys: '#6E7BF2', dia: '#0F9DB8' };

export function renderVitals() {
  const card = $('#bpCard');
  if (!card) return;
  const list = getVitals();
  const latest = list[0];
  const latestBox = $('#bpLatest');
  const crisis = $('#bpCrisis');
  const host = $('#bpTrendHost');

  crisis.hidden = !(latest && bpCategory(latest.sys, latest.dia) === 'crisis');

  if (!latest) {
    latestBox.hidden = true;
    host.innerHTML = '';
    return;
  }

  const cat = bpCategory(latest.sys, latest.dia);
  latestBox.hidden = false;
  latestBox.innerHTML = `
    <div class="bp-num"><b>${latest.sys}<span>/</span>${latest.dia}</b>
      <span class="bp-unit">mmHg${latest.pulse ? ` · ♥ ${latest.pulse}` : ''}</span></div>
    <span class="bp-cat ${cat}">${t('bp.cat.' + cat)}</span>
    <button class="del" id="bpDelLast" aria-label="Delete" style="min-width:44px;min-height:44px;display:grid;place-items:center;color:var(--ink-3)"></button>`;
  const delBtn = latestBox.querySelector('#bpDelLast');
  delBtn.appendChild(svgIcon('i-trash', 18));
  delBtn.addEventListener('click', () => {
    deleteVital(latest.id);
    toast(t('bp.deleted'));
    renderVitals();
  });

  /* chart needs ≥ 2 readings to be a trend */
  const pts = list.slice(0, 14).reverse();
  if (pts.length < 2) { host.innerHTML = ''; return; }

  const W = 320, H = 110, padL = 6, padR = 34, topY = 12, baseY = 88;
  const lo = Math.min(60, ...pts.map((p) => p.dia)) - 6;
  const hi = Math.max(150, ...pts.map((p) => p.sys)) + 6;
  const x = (i) => padL + (i / (pts.length - 1)) * (W - padL - padR);
  const y = (v) => baseY - ((v - lo) / (hi - lo)) * (baseY - topY);
  const path = (key) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const fmt = (ts) => new Date(ts).toLocaleDateString(locale(), { month: 'numeric', day: 'numeric' });
  const TODAY = { en: 'today', es: 'hoy', fr: "aujourd'hui" }[getLang()] || 'today';
  const dots = (key) => pts.map((p, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${y(p[key]).toFixed(1)}" r="3.4" fill="${BP_COLORS[key]}" stroke="var(--surface)" stroke-width="2"><title>${fmt(p.ts)}: ${p.sys}/${p.dia}</title></circle>`).join('');

  paintBpAi(list);
  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img"
         aria-label="${t('bp.chart.aria', { n: pts.length })}">
      <line x1="0" y1="${y(140).toFixed(1)}" x2="${W - padR}" y2="${y(140).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 4" stroke-width="1"/>
      <text x="${W - padR + 4}" y="${(y(140) + 3).toFixed(1)}" font-size="9" fill="var(--ink-3)" font-weight="600">140</text>
      <line x1="0" y1="${baseY}" x2="${W - padR}" y2="${baseY}" stroke="var(--line)" stroke-width="1"/>
      <path d="${path('sys')}" fill="none" stroke="${BP_COLORS.sys}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${path('dia')}" fill="none" stroke="${BP_COLORS.dia}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots('sys')}${dots('dia')}
      <text x="${W - padR + 4}" y="${(y(last.sys) + 3).toFixed(1)}" font-size="10" font-weight="800" fill="var(--ink)">${last.sys}</text>
      <text x="${W - padR + 4}" y="${(y(last.dia) + 3).toFixed(1)}" font-size="10" font-weight="800" fill="var(--ink)">${last.dia}</text>
      <text x="0" y="${H - 2}" font-size="10" fill="var(--ink-3)" font-weight="600">${fmt(pts[0].ts)}</text>
      <text x="${W - padR}" y="${H - 2}" text-anchor="end" font-size="10" fill="var(--ink-3)" font-weight="600">${TODAY}</text>
    </svg>
    <div class="bp-legend">
      <span><i style="background:${BP_COLORS.sys}"></i>${t('bp.sys')}</span>
      <span><i class="dash" style="background:${BP_COLORS.dia}"></i>${t('bp.dia')}</span>
    </div>`;
}

/* Claude reads the trend — shown only when online + key + ≥3 readings */
let bpAiBusy = false;
function paintBpAi(list) {
  const wrap = $('#bpAiWrap');
  if (!wrap) return;
  const caps = getCapabilities();
  const ok = caps.online && caps.claude && list.length >= 3;
  wrap.hidden = !ok;
}

export function wireBpAi() {
  const btn = $('#btnBpAi');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (bpAiBusy) return;
    bpAiBusy = true;
    const out = $('#bpAiOut');
    out.hidden = false;
    out.innerHTML = '<div class="skel" style="height:13px;width:86%"></div><div class="skel mt8" style="height:13px;width:70%"></div>';
    try {
      const r = await bpInsights(getVitals().slice(0, 30));
      const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      out.innerHTML = r.insights.map((i) => `<p class="bp-ai-line">${esc(i)}</p>`).join('')
        + (r.encouragement ? `<p class="bp-ai-line enc">${esc(r.encouragement)}</p>` : '');
    } catch {
      out.innerHTML = `<p class="muted small">${t('ai.fail')}</p>`;
    }
    bpAiBusy = false;
  });
}

export function openBpSheet() {
  const sheet = openSheet(`
    <h2>${t('bp.sh.title')}</h2>
    <p class="muted small mt8">${t('bp.sh.sub')}</p>
    <div class="bp-inputs mt16">
      <div><label class="f-label mt0" for="bpSys">${t('bp.sys')}</label>
        <input class="input" id="bpSys" inputmode="numeric" maxlength="3" placeholder="120" style="margin-top:6px"></div>
      <div><label class="f-label mt0" for="bpDia">${t('bp.dia')}</label>
        <input class="input" id="bpDia" inputmode="numeric" maxlength="3" placeholder="80" style="margin-top:6px"></div>
      <div><label class="f-label mt0" for="bpPulse">${t('bp.pulse')}</label>
        <input class="input" id="bpPulse" inputmode="numeric" maxlength="3" data-i18n-ph="bp.opt" placeholder="${t('bp.opt')}" style="margin-top:6px"></div>
    </div>
    <button class="btn btn-primary mt24" id="bpSave">${t('bp.save')}</button>
    <button class="btn btn-ghost" id="bpCancel">${t('common.cancel')}</button>
  `);
  const root = sheet.root;
  const num = (sel) => Number(String(root.querySelector(sel).value).replace(/\D/g, ''));
  root.querySelector('#bpCancel').addEventListener('click', sheet.close);
  root.querySelector('#bpSys').focus();
  root.querySelector('#bpSave').addEventListener('click', () => {
    const sys = num('#bpSys'), dia = num('#bpDia'), pulse = num('#bpPulse');
    if (!(sys >= 60 && sys <= 260) || !(dia >= 30 && dia <= 200) || dia >= sys) {
      toast(t('bp.invalid')); return;
    }
    addVital({ sys, dia, pulse: pulse >= 25 && pulse <= 250 ? pulse : null });
    sheet.close();
    renderVitals();
    document.dispatchEvent(new CustomEvent('ca:data-changed'));
    const cat = bpCategory(sys, dia);
    toast(cat === 'crisis' ? t('bp.crisis.t') : t('bp.saved'), cat === 'crisis' ? 5200 : 2600);
  });
}

/* ── add-entry bottom sheet ── */
export function openAddSheet(editEntry = null) {
  const isEdit = !!(editEntry && editEntry.id);
  const symChips = SYMPTOMS.map((s) =>
    `<button class="chip-opt ${isEdit && editEntry.symptoms.includes(s) ? 'sel' : ''}" data-sym="${s}">${t('sym.' + s)}</button>`).join('');
  const whenChips = Object.keys(WHEN_OFFSET).map((w, i) =>
    `<button class="chip-opt ${!isEdit && i === 0 ? 'sel' : ''}" data-when="${w}">${t('when.' + w)}</button>`).join('');
  const durChips = DUR.map((d, i) =>
    `<button class="chip-opt ${isEdit ? (editEntry.duration === d ? 'sel' : '') : (i === 0 ? 'sel' : '')}" data-dur="${d}">${t('dur.' + d)}</button>`).join('');

  const caps = getCapabilities();
  const voiceReady = !isEdit && caps.online && caps.whisper && caps.claude
    && navigator.mediaDevices && window.MediaRecorder;
  const sheet = openSheet(`
    <h2>${t(isEdit ? 'diary.sh.edit' : 'diary.sh.title')}</h2>
    ${voiceReady ? `<button type="button" class="btn btn-secondary mt16" id="shVoice">
      <svg><use href="#i-mic"/></svg><span id="shVoiceLabel">${t('voice.btn')}</span>
    </button>` : ''}
    <div ${isEdit ? 'hidden' : ''}>
      <label class="f-label">${t('diary.sh.when')}</label>
      <div class="chip-select" id="shWhen">${whenChips}</div>
    </div>
    <label class="f-label">${t('diary.sh.sym')}</label>
    <div class="chip-select" id="shSym">${symChips}</div>
    <label class="f-label">${t('diary.sh.side')}</label>
    <div class="seg" id="shSide">
      <button ${isEdit && editEntry.side === 'left' ? 'class="sel"' : ''} data-side="left">${t('side.left')}</button>
      <button ${isEdit && editEntry.side === 'right' ? 'class="sel"' : ''} data-side="right">${t('side.right')}</button>
      <button ${isEdit && editEntry.side === 'both' ? 'class="sel"' : ''} data-side="both">${t('side.both')}</button>
      <button ${!isEdit || editEntry.side === 'na' ? 'class="sel"' : ''} data-side="na">${t('side.na')}</button>
    </div>
    <label class="f-label">${t('diary.sh.dur')}</label>
    <div class="chip-select" id="shDur">${durChips}</div>
    <div class="row mt16">
      <label class="f-label mt0 grow">${t('diary.sh.resolved')}</label>
      <label class="switch"><input type="checkbox" id="shResolved" ${!isEdit || editEntry.resolved ? 'checked' : ''}><span class="trk"></span></label>
    </div>
    <label class="f-label">${t('diary.sh.notes')}</label>
    <textarea class="input" id="shNotes" placeholder="${t('diary.sh.notes.ph')}">${isEdit ? (editEntry.notes || '').replace(/</g, '&lt;') : ''}</textarea>
    <button class="btn btn-primary mt24" id="shSave">${t('diary.sh.save')}</button>
    <button class="btn btn-ghost" id="shCancel">${t('common.cancel')}</button>
  `);
  const root = sheet.root;

  root.querySelector('#shSym').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sym]');
    if (b) b.classList.toggle('sel');
  });
  const single = (host, attr) => {
    root.querySelector(host).addEventListener('click', (e) => {
      const b = e.target.closest(`[${attr}]`);
      if (!b) return;
      root.querySelectorAll(`${host === '#shSide' ? '#shSide button' : host + ' .chip-opt'}`)
        .forEach((n) => n.classList.remove('sel'));
      b.classList.add('sel');
    });
  };
  single('#shWhen', 'data-when');
  single('#shDur', 'data-dur');
  single('#shSide', 'data-side');

  /* ── voice-described episode: record → Whisper → Claude → prefill ── */
  if (voiceReady) {
    const vBtn = root.querySelector('#shVoice');
    const vLabel = root.querySelector('#shVoiceLabel');
    let vRec = null, vChunks = [], vStream = null, vTimer = null, vBusy = false;

    const applyExtract = (ex) => {
      root.querySelectorAll('#shSym .chip-opt').forEach((b) =>
        b.classList.toggle('sel', ex.symptoms.includes(b.dataset.sym)));
      root.querySelectorAll('#shSide button').forEach((b) =>
        b.classList.toggle('sel', b.dataset.side === ex.side));
      root.querySelectorAll('#shDur .chip-opt').forEach((b) =>
        b.classList.toggle('sel', b.dataset.dur === ex.duration));
      root.querySelector('#shResolved').checked = !!ex.resolved;
      if (ex.notes) root.querySelector('#shNotes').value = ex.notes;
    };

    const stopVoice = () => {
      clearTimeout(vTimer);
      try { vRec && vRec.state !== 'inactive' && vRec.stop(); } catch { /* done */ }
    };

    vBtn.addEventListener('click', async () => {
      if (vBusy) return;
      if (vRec && vRec.state === 'recording') { stopVoice(); return; }
      try {
        vStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch { toast(t('sp.err.mic')); return; }
      vChunks = [];
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', '']
        .find((m) => m === '' || MediaRecorder.isTypeSupported(m));
      vRec = new MediaRecorder(vStream, mime ? { mimeType: mime } : undefined);
      vRec.ondataavailable = (e) => { if (e.data.size) vChunks.push(e.data); };
      vRec.onstop = async () => {
        vStream.getTracks().forEach((tr) => tr.stop());
        vBusy = true;
        vBtn.classList.remove('btn-danger'); vBtn.classList.add('btn-secondary');
        vLabel.textContent = t('voice.working');
        try {
          const blob = new Blob(vChunks, { type: vRec.mimeType || 'audio/webm' });
          if (blob.size < 3000) throw new Error('too short');
          const tr = await transcribe(blob, blob.type);
          if (!tr.text || tr.text.trim().length < 5) throw new Error('empty');
          const ex = await extractEpisode(tr.text);
          if (!ex.symptoms || !ex.symptoms.length) throw new Error('nothing');
          applyExtract(ex);
          vLabel.textContent = t('voice.done');
          toast(t('voice.done'));
        } catch {
          vLabel.textContent = t('voice.btn');
          toast(t('voice.fail'));
        }
        vBusy = false;
      };
      vRec.start(250);
      vBtn.classList.remove('btn-secondary'); vBtn.classList.add('btn-danger');
      vLabel.textContent = t('voice.rec');
      vTimer = setTimeout(stopVoice, 20000);
    });
  }

  root.querySelector('#shCancel').addEventListener('click', sheet.close);
  root.querySelector('#shSave').addEventListener('click', () => {
    const symptoms = [...root.querySelectorAll('#shSym .sel')].map((b) => b.dataset.sym);
    if (!symptoms.length) { toast(t('diary.sh.sym')); return; }
    const whenKey = root.querySelector('#shWhen .sel')?.dataset.when || 'now';
    const duration = root.querySelector('#shDur .sel')?.dataset.dur || '1_5';
    const side = root.querySelector('#shSide .sel')?.dataset.side || 'na';

    if (whenKey === 'now' && duration === 'ongoing') toast(t('diary.needNow'), 4200);

    const fields = {
      symptoms, side, duration,
      resolved: root.querySelector('#shResolved').checked,
      notes: root.querySelector('#shNotes').value.trim().slice(0, 400),
      lang: getLang(),
    };
    const next = isEdit
      ? updateDiaryEntry(editEntry.id, fields)
      : addDiaryEntry({ ts: Date.now() - WHEN_OFFSET[whenKey], ...fields });
    sheet.close();
    toast(t(isEdit ? 'diary.updated' : 'diary.saved'));
    renderDiary();
    diaryPushSilent(next);
  });
}

/* ── clinician PDF (jsPDF UMD, bundled locally) ── */
let jsPdfLoaded = false;
export async function ensureJsPdf() {
  if (jsPdfLoaded && window.jspdf) return;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/jspdf.umd.min.js';
    s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  jsPdfLoaded = true;
}

export async function exportPdf() {
  const entries = getDiary();
  if (!entries.length) { toast(t('diary.pdf.none')); return; }
  toast(t('diary.pdf.working'), 6000);

  /* optional Claude narrative (server-side, only when online + key present) */
  let narrative = null;
  const caps = getCapabilities();
  if (caps.online && caps.claude) {
    try {
      const settings = getSettings();
      const rep = await tiaReport({
        lang: getLang(),
        profile: { name: settings.name || null, yob: settings.yob || null },
        entries: entries.map((e) => ({
          when: new Date(e.ts).toISOString(),
          symptoms: e.symptoms, side: e.side,
          duration: e.duration, resolved: e.resolved, notes: e.notes || '',
        })),
      });
      narrative = getLang() === 'es' ? (rep.narrative_es || rep.narrative_en) : rep.narrative_en;
    } catch { narrative = null; }
  }

  await ensureJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const M = 54;
  const es = getLang() === 'es';
  const L2 = (k, v) => tIn(es ? 'es' : 'en', k, v);
  let y = 0;

  const header = () => {
    doc.setFillColor(30, 27, 75);
    doc.rect(0, 0, W, 86, 'F');
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 82, W, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
    doc.text('CerebroAegis', M, 40);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.setTextColor(190, 200, 255);
    doc.text(es ? 'Informe del Diario de AIT — para revisión clínica'
                : 'TIA Diary Report — for clinical review', M, 60);
    y = 116;
  };
  const footer = () => {
    const n = doc.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFontSize(8.5); doc.setTextColor(130, 138, 160);
      doc.setFont('helvetica', 'normal');
      doc.text(
        es ? 'Generado por CerebroAegis — ayuda de detección, no un diagnóstico. En emergencia llame al 911.'
           : 'Generated by CerebroAegis — a screening aid, not a diagnosis. In an emergency call 911.',
        M, 758);
      doc.text(`${i} / ${n}`, W - M, 758, { align: 'right' });
    }
  };
  const ensureSpace = (need) => {
    if (y + need > 730) { doc.addPage(); y = 60; }
  };

  header();

  /* patient block */
  const s = getSettings();
  doc.setTextColor(10, 20, 40);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text(es ? 'Paciente' : 'Patient', M, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  const now = new Date().toLocaleString(es ? 'es-US' : 'en-US');
  const medLine = (label, val) => `${label}: ${(val || '').trim() || '—'}`;
  const riskKeys = ['age', 'bp', 'diabetes', 'prior', 'smoke', 'afib'];
  const riskOn = riskKeys.filter((k) => s.risk && s.risk[k]);
  const riskLabel = riskOn.length
    ? riskOn.map((k) => L2('risk.' + k)).join(', ')
    : (es ? 'ninguno registrado' : 'none on file');
  const patientLines = [
    `${es ? 'Nombre' : 'Name'}: ${s.name || '—'}    ${es ? 'Año de nacimiento' : 'Year of birth'}: ${s.yob || '—'}`,
    medLine(es ? 'Condiciones' : 'Conditions', s.conditions),
    medLine(es ? 'Medicamentos' : 'Medications', s.meds),
    medLine(es ? 'Alergias' : 'Allergies', s.allergies),
    `${es ? 'Factores de riesgo' : 'Risk factors'}: ${riskLabel}`,
    `${es ? 'Informe generado' : 'Report generated'}: ${now}`,
    `${es ? 'Episodios registrados' : 'Episodes logged'}: ${entries.length}`,
  ].flatMap((l) => doc.splitTextToSize(l, W - 2 * M));
  doc.text(patientLines, M, y + 18);
  y += 30 + patientLines.length * 13;

  /* red flag box */
  if (redFlag(entries)) {
    doc.setFillColor(254, 236, 236);
    doc.setDrawColor(220, 38, 38);
    doc.roundedRect(M - 8, y - 6, W - 2 * M + 16, 46, 6, 6, 'FD');
    doc.setTextColor(153, 27, 27);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(es ? 'PATRÓN DE ALTO RIESGO' : 'HIGH-RISK PATTERN', M + 4, y + 12);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text(es
      ? 'Episodios múltiples/recientes. Un AIT confiere riesgo elevado de derrame en 48–90 días. Se sugiere evaluación urgente.'
      : 'Multiple/recent episodes. A TIA confers elevated stroke risk within 48–90 days. Urgent evaluation suggested.',
      M + 4, y + 28, { maxWidth: W - 2 * M });
    y += 62;
  }

  /* Claude narrative */
  if (narrative) {
    ensureSpace(80);
    doc.setTextColor(79, 70, 229);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    doc.text(es ? 'Resumen clínico (generado por Claude AI)' : 'Clinical summary (generated by Claude AI)', M, y);
    doc.setTextColor(40, 50, 70);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    const lines = doc.splitTextToSize(narrative, W - 2 * M);
    ensureSpace(lines.length * 14 + 30);
    doc.text(lines, M, y + 18);
    y += lines.length * 14 + 40;
  }

  /* episode table */
  ensureSpace(60);
  doc.setTextColor(10, 20, 40);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text(es ? 'Registro de episodios' : 'Episode log', M, y);
  y += 14;

  const cols = es
    ? ['Fecha', 'Síntomas', 'Lado', 'Duración', 'Resuelto']
    : ['Date', 'Symptoms', 'Side', 'Duration', 'Resolved'];
  const colX = [M, M + 108, M + 300, M + 360, M + 448];

  const drawTableHead = () => {
    doc.setFillColor(237, 242, 249);
    doc.rect(M - 8, y, W - 2 * M + 16, 22, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.setTextColor(62, 78, 102);
    cols.forEach((c, i) => doc.text(c, colX[i], y + 15));
    y += 30;
  };
  drawTableHead();

  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  for (const e of entries) {
    const sym = e.symptoms.map((k) => L2('sym.' + k)).join(', ');
    const symLines = doc.splitTextToSize(sym + (e.notes ? ` — “${e.notes}”` : ''), 182);
    const rowH = Math.max(18, symLines.length * 12 + 6);
    ensureSpace(rowH + 6);
    if (y === 60) drawTableHead();

    doc.setTextColor(10, 20, 40);
    doc.text(new Date(e.ts).toLocaleString(es ? 'es-US' : 'en-US',
      { month: 'short', day: 'numeric', year: '2-digit', hour: 'numeric', minute: '2-digit' }), colX[0], y + 4, { maxWidth: 100 });
    doc.text(symLines, colX[1], y + 4);
    doc.text(e.side && e.side !== 'na' ? L2('side.' + e.side) : '—', colX[2], y + 4);
    doc.text(L2('dur.' + e.duration), colX[3], y + 4, { maxWidth: 80 });
    doc.text(e.resolved ? (es ? 'Sí' : 'Yes') : (es ? 'No' : 'No'), colX[4], y + 4);

    y += rowH;
    doc.setDrawColor(225, 232, 242);
    doc.line(M - 8, y - 4, W - M + 8, y - 4);
  }

  /* blood-pressure log — context clinicians ask for first */
  const vitals = getVitals();
  if (vitals.length) {
    ensureSpace(70);
    y += 16;
    doc.setTextColor(10, 20, 40);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    doc.text(es ? 'Registro de presión arterial (autoreportado)' : 'Blood-pressure log (self-reported)', M, y);
    y += 18;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    for (const v of vitals.slice(0, 10)) {
      ensureSpace(16);
      const crisis = v.sys >= 180 || v.dia >= 120;
      doc.setTextColor(crisis ? 185 : 10, crisis ? 28 : 20, crisis ? 28 : 40);
      doc.text(
        `${new Date(v.ts).toLocaleString(es ? 'es-US' : 'en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
        + `   ${v.sys}/${v.dia} mmHg${v.pulse ? `   ${es ? 'pulso' : 'pulse'} ${v.pulse}` : ''}${crisis ? (es ? '   ← CRISIS' : '   ← CRISIS') : ''}`,
        M, y);
      y += 14;
    }
  }

  footer();
  doc.save(`CerebroAegis-TIA-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
  toast(t('diary.pdf.done'));
}
