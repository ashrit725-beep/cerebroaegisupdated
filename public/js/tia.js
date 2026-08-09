/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Longitudinal TIA Tracker
   Digital diary of transient neurological anomalies + exportable
   clinician PDF report (jsPDF, generated fully on-device; optional
   Claude-written clinical narrative when online).
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang } from './i18n.js';
import { $, openSheet, toast, svgIcon } from './ui.js';
import { getDiary, addDiaryEntry, deleteDiaryEntry, getSettings } from './store.js';
import { getCapabilities, tiaReport, diaryPushSilent } from './api.js';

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
  return new Date(ts).toLocaleString(getLang() === 'es' ? 'es-US' : 'en-US', {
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

    row.append(ic, txt, right);
    list.appendChild(row);
  }
}

/* ── add-entry bottom sheet ── */
export function openAddSheet() {
  const symChips = SYMPTOMS.map((s) =>
    `<button class="chip-opt" data-sym="${s}">${t('sym.' + s)}</button>`).join('');
  const whenChips = Object.keys(WHEN_OFFSET).map((w, i) =>
    `<button class="chip-opt ${i === 0 ? 'sel' : ''}" data-when="${w}">${t('when.' + w)}</button>`).join('');
  const durChips = DUR.map((d, i) =>
    `<button class="chip-opt ${i === 0 ? 'sel' : ''}" data-dur="${d}">${t('dur.' + d)}</button>`).join('');

  const sheet = openSheet(`
    <h2>${t('diary.sh.title')}</h2>
    <label class="f-label">${t('diary.sh.when')}</label>
    <div class="chip-select" id="shWhen">${whenChips}</div>
    <label class="f-label">${t('diary.sh.sym')}</label>
    <div class="chip-select" id="shSym">${symChips}</div>
    <label class="f-label">${t('diary.sh.side')}</label>
    <div class="seg" id="shSide">
      <button data-side="left">${t('side.left')}</button>
      <button data-side="right">${t('side.right')}</button>
      <button data-side="both">${t('side.both')}</button>
      <button class="sel" data-side="na">${t('side.na')}</button>
    </div>
    <label class="f-label">${t('diary.sh.dur')}</label>
    <div class="chip-select" id="shDur">${durChips}</div>
    <div class="row mt16">
      <label class="f-label mt0 grow">${t('diary.sh.resolved')}</label>
      <label class="switch"><input type="checkbox" id="shResolved" checked><span class="trk"></span></label>
    </div>
    <label class="f-label">${t('diary.sh.notes')}</label>
    <textarea class="input" id="shNotes" placeholder="${t('diary.sh.notes.ph')}"></textarea>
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

  root.querySelector('#shCancel').addEventListener('click', sheet.close);
  root.querySelector('#shSave').addEventListener('click', () => {
    const symptoms = [...root.querySelectorAll('#shSym .sel')].map((b) => b.dataset.sym);
    if (!symptoms.length) { toast(t('diary.sh.sym')); return; }
    const whenKey = root.querySelector('#shWhen .sel')?.dataset.when || 'now';
    const duration = root.querySelector('#shDur .sel')?.dataset.dur || '1_5';
    const side = root.querySelector('#shSide .sel')?.dataset.side || 'na';

    if (whenKey === 'now' && duration === 'ongoing') toast(t('diary.needNow'), 4200);

    const next = addDiaryEntry({
      ts: Date.now() - WHEN_OFFSET[whenKey],
      symptoms, side, duration,
      resolved: root.querySelector('#shResolved').checked,
      notes: root.querySelector('#shNotes').value.trim().slice(0, 400),
      lang: getLang(),
    });
    sheet.close();
    toast(t('diary.saved'));
    renderDiary();
    diaryPushSilent(next);
  });
}

/* ── clinician PDF (jsPDF UMD, bundled locally) ── */
let jsPdfLoaded = false;
async function ensureJsPdf() {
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
  doc.text([
    `${es ? 'Nombre' : 'Name'}: ${s.name || '—'}    ${es ? 'Año de nacimiento' : 'Year of birth'}: ${s.yob || '—'}`,
    `${es ? 'Informe generado' : 'Report generated'}: ${now}`,
    `${es ? 'Episodios registrados' : 'Episodes logged'}: ${entries.length}`,
  ], M, y + 18);
  y += 66;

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
    const sym = e.symptoms.map((k) => t('sym.' + k)).join(', ');
    const symLines = doc.splitTextToSize(sym + (e.notes ? ` — “${e.notes}”` : ''), 182);
    const rowH = Math.max(18, symLines.length * 12 + 6);
    ensureSpace(rowH + 6);
    if (y === 60) drawTableHead();

    doc.setTextColor(10, 20, 40);
    doc.text(new Date(e.ts).toLocaleString(es ? 'es-US' : 'en-US',
      { month: 'short', day: 'numeric', year: '2-digit', hour: 'numeric', minute: '2-digit' }), colX[0], y + 4, { maxWidth: 100 });
    doc.text(symLines, colX[1], y + 4);
    doc.text(e.side && e.side !== 'na' ? t('side.' + e.side) : '—', colX[2], y + 4);
    doc.text(t('dur.' + e.duration), colX[3], y + 4, { maxWidth: 80 });
    doc.text(e.resolved ? (es ? 'Sí' : 'Yes') : (es ? 'No' : 'No'), colX[4], y + 4);

    y += rowH;
    doc.setDrawColor(225, 232, 242);
    doc.line(M - 8, y - 4, W - M + 8, y - 4);
  }

  /* last screening result, if stored */
  footer();
  doc.save(`CerebroAegis-TIA-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
  toast(t('diary.pdf.done'));
}
