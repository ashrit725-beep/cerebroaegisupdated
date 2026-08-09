/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — application shell & screening flow controller
   ═══════════════════════════════════════════════════════════════ */

import { initLang, setLang, getLang, t, applyI18n } from './i18n.js';
import { $, $$, toast, openModal, svgIcon, badgeFor } from './ui.js';
import {
  getSettings, saveSettings, disclaimerAccepted, acceptDisclaimer, saveLastScreening,
} from './store.js';
import {
  watchConnectivity, onCapabilityChange, getCapabilities, interpretScreening,
  authMe, authLogout, getUser, diaryPull, diaryPush, getNetworkUrl,
} from './api.js';
import { getDiary, mergeDiary } from './store.js';
import { createFaceTest, prewarmFaceModel } from './face.js';
import { createArmTest, needsPermission, requestSensorPermission } from './arm.js';
import { createSpeechTest, pickPhrase } from './speech.js';
import { composeRisk } from './risk.js';
import { acquireGps, renderSmsButtons, wireEmergencyStatic } from './emergency.js';
import { renderDiary, openAddSheet, exportPdf } from './tia.js';

/* ────────────────────────── boot ────────────────────────── */
const settings = getSettings();
initLang(settings.lang);
applyBigText(settings.bigText);

document.addEventListener('DOMContentLoaded', () => {
  applyI18n();
  syncLangUI();
  wireTabs();
  wireHome();
  wireScreening();
  wireDiary();
  renderLearn();
  wireSettings();
  wireEmergency();
  registerSW();
  watchConnectivity();
  onCapabilityChange((caps) => { renderCapChips(caps); renderRailQr(); });
  if (!disclaimerAccepted()) showDisclaimer();
  /* pre-warm the on-device face model so the test starts instantly */
  if (navigator.onLine) setTimeout(() => { prewarmFaceModel(); }, 2500);
  initAccount();
});

/* ─────────────── account & diary cloud backup ───────────── */
async function initAccount() {
  renderAccountCard();
  const user = await authMe();
  renderAccountCard();
  if (!user) return;
  /* restore + merge + push back (union by id) */
  try {
    const server = await diaryPull();
    const localCount = getDiary().length;
    const merged = mergeDiary(server);
    const restored = merged.length - localCount;
    await diaryPush(merged);
    localStorage.setItem('ca.lastSync.v1', String(Date.now()));
    if (restored > 0) {
      toast(t('acct.restored', { n: restored }));
      if (currentTab === 'diary') renderDiary();
    }
    renderAccountCard();
  } catch { /* offline — sync next time */ }
}

function lastSyncLabel() {
  const ts = Number(localStorage.getItem('ca.lastSync.v1') || 0);
  if (!ts) return t('acct.never');
  return new Date(ts).toLocaleString(getLang() === 'es' ? 'es-US' : 'en-US',
    { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function renderAccountCard() {
  const card = $('#accountCard');
  if (!card) return;
  const user = getUser();
  card.innerHTML = '';

  const h = document.createElement('h3');
  h.textContent = t('acct.title');
  card.appendChild(h);

  if (!user) {
    const p = document.createElement('p');
    p.className = 'muted small mt8';
    p.textContent = t('acct.sub.out');
    const a = document.createElement('a');
    a.className = 'btn btn-secondary mt16';
    a.href = '/auth';
    a.appendChild(svgIcon('i-shield-ok'));
    const sp = document.createElement('span');
    sp.textContent = t('acct.signin');
    a.appendChild(sp);
    card.append(p, a);
    return;
  }

  const who = document.createElement('p');
  who.className = 'muted small mt8';
  who.innerHTML = `${escapeHtml(t('acct.signedin'))} <b style="color:var(--ink)">${escapeHtml(user.email)}</b><br>${escapeHtml(t('acct.lastsync'))} ${escapeHtml(lastSyncLabel())}`;
  const back = document.createElement('button');
  back.className = 'btn btn-primary mt16';
  back.appendChild(svgIcon('i-refresh'));
  const bl = document.createElement('span');
  bl.textContent = t('acct.backup');
  back.appendChild(bl);
  back.addEventListener('click', async () => {
    back.disabled = true;
    try {
      await diaryPush(getDiary());
      localStorage.setItem('ca.lastSync.v1', String(Date.now()));
      toast(t('acct.synced'));
    } catch {
      toast(t('acct.syncfail'));
    }
    back.disabled = false;
    renderAccountCard();
  });
  const out = document.createElement('button');
  out.className = 'btn btn-ghost';
  out.textContent = t('acct.signout');
  out.addEventListener('click', async () => {
    await authLogout();
    renderAccountCard();
  });
  card.append(who, back, out);
}

/* ─────────────────────── language ───────────────────────── */
function syncLangUI() {
  const lang = getLang();
  $('#langLabel').textContent = lang === 'en' ? 'ES' : 'EN';
  $('#segEn').classList.toggle('sel', lang === 'en');
  $('#segEs').classList.toggle('sel', lang === 'es');
}

function switchLang(l) {
  saveSettings({ lang: l });
  setLang(l);
  syncLangUI();
  renderDiary();
  renderLearn();
  renderCapChips(getCapabilities());
  renderAccountCard();
  speechTest && speechTest.reset();
}

$('#langBtn').addEventListener('click', () => switchLang(getLang() === 'en' ? 'es' : 'en'));

/* ───────────────────── capability chips ─────────────────── */
function renderCapChips(caps) {
  const ai = $('#chipAI');
  const aiOn = caps.online && (caps.claude || caps.whisper);
  ai.classList.toggle('on', aiOn);
  ai.classList.toggle('off', !aiOn);
  ai.querySelector('span:last-child').textContent = t(aiOn ? 'chip.ai.on' : 'chip.ai.off');
}

function markOfflineReady() {
  const chip = $('#chipOffline');
  chip.classList.add('on');
  chip.querySelector('span:last-child').textContent = t('chip.offline.yes');
  if (!sessionStorage.getItem('ca.offlineToast')) {
    sessionStorage.setItem('ca.offlineToast', '1');
    toast(t('toast.offline'));
  }
}

/* ── desktop rail QR: hand the session to a phone ── */
export function shareBase() {
  const here = location.hostname;
  const isLocal = here === 'localhost' || here === '127.0.0.1' || here === '[::1]';
  if (isLocal) return getNetworkUrl();      /* LAN address from the server */
  return location.origin;                    /* deployed: current domain */
}

function renderRailQr() {
  const wrap = $('#railQr');
  const box = $('#railQrBox');
  if (!wrap || !box || typeof window.qrcode !== 'function') return;
  const base = shareBase();
  if (!base) { wrap.hidden = true; return; }
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(base + '/app');
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    wrap.hidden = false;
  } catch { wrap.hidden = true; }
}

/* ─────────────────────── service worker ─────────────────── */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => markOfflineReady())
    .catch(() => { /* SW unavailable (e.g., http on LAN) — app still works */ });
}

/* ─────────────────────────── tabs ───────────────────────── */
const VIEWS = { home: '#view-home', diary: '#view-diary', learn: '#view-learn', settings: '#view-settings' };
let currentTab = 'home';

function switchTab(name, push = true) {
  currentTab = name;
  for (const [key, sel] of Object.entries(VIEWS)) $(sel).hidden = key !== name;
  $('#view-screen').hidden = true;
  $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (name === 'diary') renderDiary();
  if (push) history.pushState({ tab: name }, '');
}

function wireTabs() {
  $$('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  history.replaceState({ tab: 'home' }, '');
  window.addEventListener('popstate', (e) => {
    if (!$('#view-emergency').hidden) { closeEmergency(false); return; }
    if (!$('#view-screen').hidden) { exitScreening(false); return; }
    const tab = (e.state && e.state.tab) || 'home';
    switchTab(tab, false);
  });
}

/* ─────────────────────────── home ───────────────────────── */
function wireHome() {
  $('#btnStartScreen').addEventListener('click', startScreening);
  $('#btnEmergencyNow').addEventListener('click', () => openEmergency());
  $('#featDiary').addEventListener('click', () => switchTab('diary'));
  $('#featLearn').addEventListener('click', () => switchTab('learn'));
  $('#featOffline').addEventListener('click', () => switchTab('learn'));
  $('#featSettings').addEventListener('click', () => switchTab('settings'));
}

/* ────────────────── screening flow controller ───────────── */
const session = { tlkw: null, face: null, arm: null, speech: null };
let faceTest = null, armTest = null, speechTest = null;
let currentStep = 0;

function startScreening() {
  Object.assign(session, { tlkw: null, face: null, arm: null, speech: null });
  $$('#tlkwGrid .chip-opt').forEach((b) => b.classList.remove('sel'));
  for (const sel of Object.values(VIEWS)) $(sel).hidden = true;
  $('#view-screen').hidden = false;
  goStep(0);
  history.pushState({ screen: true }, '');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function exitScreening(push = true) {
  stopAllTests();
  $('#view-screen').hidden = true;
  switchTab(currentTab, push);
}

function stopAllTests() {
  faceTest && faceTest.stop();
  armTest && armTest.stop();
  speechTest && speechTest.stop();
}

const STAGES = ['#st-intro', '#st-face', '#st-arm', '#st-speech', '#st-results'];

function goStep(i) {
  currentStep = i;
  STAGES.forEach((sel, idx) => { $(sel).hidden = idx !== i; });
  $$('#stepper .step-dot').forEach((d, idx) => {
    d.classList.toggle('done', idx < i);
    d.classList.toggle('active', idx === i);
  });
  $$('.step-label span').forEach((sp, idx) => sp.classList.toggle('on', idx === i));
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (i === 1) prepFace();
  if (i === 2) prepArm();
  if (i === 3) prepSpeech();
  if (i === 4) renderResults();
}

function wireScreening() {
  $('#btnScreenBack').addEventListener('click', () => exitScreening());
  $('#btnScreenSkip').addEventListener('click', () => openEmergency());

  /* intro */
  $('#tlkwGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tlkw]');
    if (!b) return;
    $$('#tlkwGrid .chip-opt').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel');
    session.tlkw = b.dataset.tlkw;
  });
  $('#btnBeginTests').addEventListener('click', () => goStep(1));

  /* face */
  $('#btnFaceStart').addEventListener('click', () => { $('#faceObserverPanel').hidden = true; faceTest.start(); });
  $('#btnFaceObserver').addEventListener('click', () => { $('#faceObserverPanel').hidden = false; });
  $('#faceObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-face-obs]');
    if (b) faceTest.observerAnswer(b.dataset.faceObs);
  });

  /* arm */
  $('#btnArmStart').addEventListener('click', async () => {
    if (needsPermission()) {
      const ok = await requestSensorPermission();
      if (!ok) { $('#armObserverPanel').hidden = false; $('#armTitle').textContent = t('arm.err'); return; }
    }
    $('#armObserverPanel').hidden = true;
    armTest.beginHold();
  });
  $('#btnArmObserver').addEventListener('click', () => { $('#armObserverPanel').hidden = false; });
  $('#btnArmObsTimer').addEventListener('click', () => armTest.runObserverTimer());
  $('#armObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-arm-obs]');
    if (b) armTest.observerAnswer(b.dataset.armObs);
  });

  /* speech */
  $('#btnSpRecord').addEventListener('click', () => speechTest.toggleRecord());
  $('#btnSpSkip').addEventListener('click', () => { $('#spObserverPanel').hidden = false; });
  $('#spObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sp-obs]');
    if (b) speechTest.observerAnswer(b.dataset.spObs);
  });

  /* results */
  $('#btnResultsEmergency').addEventListener('click', () => openEmergency());
  $('#btnResultsRedo').addEventListener('click', () => { stopAllTests(); startScreening(); });
  $('#btnResultsHome').addEventListener('click', () => exitScreening());
}

function prepFace() {
  $('#faceObserverPanel').hidden = true;
  $('#faceMeter').hidden = true;
  faceTest = faceTest || createFaceTest({
    onResult(r) {
      session.face = r;
      setTimeout(() => goStep(2), 1100);
    },
  });
}

function prepArm() {
  $('#armObserverPanel').hidden = true;
  armTest = armTest || createArmTest({
    onArmDone() { /* per-arm hook (reserved for UI) */ },
    onAllDone(r) {
      session.arm = r;
      setTimeout(() => goStep(3), 1100);
    },
  });
  armTest.reset();
}

function prepSpeech() {
  speechTest = speechTest || createSpeechTest({
    onResult(r) {
      session.speech = r;
      setTimeout(() => goStep(4), r.method === 'ai' ? 2600 : 1400);
    },
  });
  speechTest.reset();
}

/* ─────────────────────── results view ───────────────────── */
const TEST_META = {
  face: { icon: 'i-face', label: 'res.line.face' },
  arm: { icon: 'i-arm', label: 'res.line.arm' },
  speech: { icon: 'i-mic', label: 'res.line.speech' },
};

function describeDetail(key, r) {
  if (!r) return '';
  if (r.method === 'observer') return t('res.m.observer');
  if (r.method === 'ai') return `${t('res.m.ai')} · WER ${(r.detail.wer * 100).toFixed(0)}%`;
  if (key === 'face' && r.detail && r.detail.blendAsym != null) {
    return `${t('res.m.sensor')} · asym ${(r.detail.blendAsym * 100).toFixed(0)}%`;
  }
  if (key === 'arm' && r.detail && r.detail.asym != null) {
    return `${t('res.m.sensor')} · Δ ${r.detail.asym}°`;
  }
  if (key === 'speech' && r.detail && r.detail.syllRate != null) {
    return `${t('res.m.sensor')} · ${r.detail.syllRate} syl/s`;
  }
  return t('res.m.sensor');
}

function renderResults() {
  const risk = composeRisk(session);
  const card = $('#verdictCard');
  card.className = 'verdict ' + risk.level;
  $('#verdictIcon').setAttribute('href', risk.level === 'clear' ? '#i-shield-ok' : '#i-alert');
  $('#verdictTitle').textContent = t(`res.v.${risk.level}.t`);
  $('#verdictSub').textContent = t(`res.v.${risk.level}.s`);

  const lines = $('#resultLines');
  lines.innerHTML = '';
  for (const key of ['face', 'arm', 'speech']) {
    const r = session[key];
    const status = r ? r.status : 'skipped';
    const row = document.createElement('div');
    row.className = 'result-line';
    const ic = document.createElement('div');
    ic.className = 'ric ' + status;
    ic.appendChild(svgIcon(TEST_META[key].icon, 23));
    const txt = document.createElement('div');
    txt.className = 'rtxt';
    txt.innerHTML = `<b>${t(TEST_META[key].label)}</b><span>${describeDetail(key, r)}</span>`;
    row.append(ic, txt);
    row.insertAdjacentHTML('beforeend', badgeFor(status));
    lines.appendChild(row);
  }

  $('#btnResultsEmergency').hidden = !(risk.level === 'critical' || risk.level === 'urgent');
  saveLastScreening({ ts: Date.now(), session: JSON.parse(JSON.stringify(session)), risk });

  /* ≥2 positive markers → immediately surface the One-Touch Emergency Relay */
  if (risk.level === 'critical') setTimeout(() => openEmergency(), 1400);

  fetchAiInterpretation(risk);
}

async function fetchAiInterpretation(risk) {
  const box = $('#aiBox');
  const body = $('#aiBoxBody');
  const caps = getCapabilities();
  if (!(caps.online && caps.claude)) { box.hidden = true; return; }
  box.hidden = false;
  body.innerHTML = '<div class="skel" style="height:14px;width:90%"></div><div class="skel mt8" style="height:14px;width:75%"></div><div class="skel mt8" style="height:14px;width:82%"></div>';
  try {
    const strip = (r) => r && { status: r.status, score: r.score, method: r.method };
    const res = await interpretScreening({
      lang: getLang(),
      tlkw: session.tlkw,
      risk: { level: risk.level, abnormalCount: risk.abnormalCount },
      results: { face: strip(session.face), arm: strip(session.arm), speech: strip(session.speech) },
      detail: {
        face: session.face && session.face.detail,
        arm: session.arm && session.arm.detail,
        speech: session.speech && session.speech.detail
          && { engine: session.speech.detail.engine, wer: session.speech.detail.wer, syllRate: session.speech.detail.syllRate },
      },
    });
    const L = res[getLang()] || res.en;
    if (!L) throw new Error('empty');
    body.innerHTML = `<p style="font-weight:800">${escapeHtml(L.headline || '')}</p>
      <p class="mt8" style="font-size:.95rem;color:var(--ink-2)">${escapeHtml(L.explanation || '')}</p>
      <p class="mt8" style="font-size:.95rem;font-weight:700">${escapeHtml(L.advice || '')}</p>`;
  } catch {
    box.hidden = true;
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/* ───────────────────── emergency overlay ────────────────── */
function tlkwLabel() {
  return session.tlkw ? t('scr.tlkw.' + session.tlkw) : '—';
}

function openEmergency() {
  const view = $('#view-emergency');
  view.hidden = false;
  document.body.style.overflow = 'hidden';
  history.pushState({ em: true }, '');

  const hasTests = session.face || session.arm || session.speech;
  $('#emTlkwCard').hidden = !session.tlkw;
  $('#emTlkwVal').textContent = tlkwLabel();
  acquireGps({ onFix: () => renderSmsButtons(hasTests ? session : null, tlkwLabel()) });
  renderSmsButtons(hasTests ? session : null, tlkwLabel());
}

function closeEmergency(push = true) {
  $('#view-emergency').hidden = true;
  document.body.style.overflow = '';
  if (push && history.state && history.state.em) history.back();
}

function wireEmergency() {
  wireEmergencyStatic();
  $('#btnEmExit').addEventListener('click', () => closeEmergency());
}

/* ─────────────────────────── diary ──────────────────────── */
function wireDiary() {
  $('#btnAddEntry').addEventListener('click', openAddSheet);
  $('#btnExportPdf').addEventListener('click', exportPdf);
  renderDiary();
}

/* ─────────────────────────── learn ──────────────────────── */
const LEARN_ITEMS = [
  { key: 'befast', icon: 'i-alert' },
  { key: 'what', icon: 'i-info' },
  { key: 'tia', icon: 'i-pulse' },
  { key: 'window', icon: 'i-clock' },
  { key: 'prevent', icon: 'i-shield-ok' },
  { key: '911', icon: 'i-phone' },
];

function renderLearn() {
  const host = $('#learnList');
  host.innerHTML = '';
  for (const item of LEARN_ITEMS) {
    const d = document.createElement('details');
    d.className = 'learn-item';
    d.innerHTML = `
      <summary>
        <span class="lic"></span>
        <span>${t(`learn.${item.key}.t`)}</span>
        <svg class="chev" width="22" height="22"><use href="#i-chev"/></svg>
      </summary>
      <div class="l-body">${t(`learn.${item.key}.b`)}</div>`;
    d.querySelector('.lic').appendChild(svgIcon(item.icon, 22));
    host.appendChild(d);
  }
}

/* ───────────────────────── settings ─────────────────────── */
function applyBigText(on) {
  document.documentElement.style.fontSize = on ? '112.5%' : '';
  document.body && (document.body.style.fontSize = on ? '19px' : '');
}

function renderContacts() {
  const host = $('#contactList');
  host.innerHTML = '';
  const { contacts } = getSettings();
  contacts.forEach((c, i) => {
    const row = document.createElement('div');
    row.className = 'set-row';
    const ic = document.createElement('span');
    ic.className = 'sic';
    ic.appendChild(svgIcon('i-phone', 20));
    const txt = document.createElement('div');
    txt.className = 'stxt';
    txt.innerHTML = `<b>${escapeHtml(c.name)}</b><span>${escapeHtml(c.phone)}</span>`;
    const del = document.createElement('button');
    del.className = 'del';
    del.style.cssText = 'min-width:44px;min-height:44px;display:grid;place-items:center;color:var(--ink-3)';
    del.appendChild(svgIcon('i-trash', 19));
    del.addEventListener('click', () => {
      const next = getSettings().contacts.filter((_, j) => j !== i);
      saveSettings({ contacts: next });
      renderContacts();
      toast(t('set.contact.removed'));
    });
    row.append(ic, txt, del);
    host.appendChild(row);
  });
}

function wireSettings() {
  $('#segEn').addEventListener('click', () => switchLang('en'));
  $('#segEs').addEventListener('click', () => switchLang('es'));

  const swBig = $('#swBigText');
  swBig.checked = !!getSettings().bigText;
  swBig.addEventListener('change', () => {
    saveSettings({ bigText: swBig.checked });
    applyBigText(swBig.checked);
  });

  const swVoice = $('#swVoice');
  swVoice.checked = getSettings().voice !== false;
  swVoice.addEventListener('change', () => saveSettings({ voice: swVoice.checked }));

  const inpName = $('#inpName');
  const inpYob = $('#inpYob');
  inpName.value = getSettings().name || '';
  inpYob.value = getSettings().yob || '';
  inpName.addEventListener('change', () => { saveSettings({ name: inpName.value.trim().slice(0, 80) }); toast(t('set.saved')); });
  inpYob.addEventListener('change', () => {
    const v = inpYob.value.replace(/\D/g, '').slice(0, 4);
    inpYob.value = v;
    saveSettings({ yob: v });
    toast(t('set.saved'));
  });

  $('#btnAddContact').addEventListener('click', () => {
    const name = $('#inpContactName').value.trim();
    const phone = $('#inpContactPhone').value.trim();
    if (!name || !/^[+]?[\d\s\-().]{7,}$/.test(phone)) { toast(t('set.contact.invalid')); return; }
    const contacts = [...getSettings().contacts, { name: name.slice(0, 60), phone }].slice(0, 3);
    saveSettings({ contacts });
    $('#inpContactName').value = '';
    $('#inpContactPhone').value = '';
    renderContacts();
    toast(t('set.contact.added'));
  });

  renderContacts();
}

/* ─────────────────── first-run disclaimer ───────────────── */
function showDisclaimer() {
  const m = openModal(`
    <div class="m-ic"><svg width="32" height="32"><use href="#i-logo"/></svg></div>
    <h2 class="center">${t('dm.title')}</h2>
    <p class="mt16" style="color:var(--ink-2);font-size:.97rem">${t('dm.body')}</p>
    <button class="btn btn-primary mt24" id="dmAccept">${t('dm.accept')}</button>
  `, { dismissible: false });
  m.root.querySelector('#dmAccept').addEventListener('click', () => {
    acceptDisclaimer();
    m.close();
  });
}
