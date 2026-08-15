/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — application shell & screening flow controller
   ═══════════════════════════════════════════════════════════════ */

import { initLang, setLang, getLang, t, tIn, applyI18n, locale, LANGS } from './i18n.js';
import { $, $$, toast, openModal, svgIcon, badgeFor, speakForce } from './ui.js';
import {
  getSettings, saveSettings, disclaimerAccepted, acceptDisclaimer, saveLastScreening,
} from './store.js';
import {
  watchConnectivity, onCapabilityChange, getCapabilities, interpretScreening,
  authMe, authLogout, getUser, diaryPull, diaryPush, getNetworkUrl,
  reportScreeningDone, flushScreeningQueue,
} from './api.js';
import { getDiary, mergeDiary, getScreenings, addScreeningRecord } from './store.js';
import { createFaceTest, prewarmFaceModel } from './face.js';
import { createArmTest, needsPermission, requestSensorPermission } from './arm.js';
import { createSpeechTest, pickPhrase } from './speech.js';
import { createBalanceTest, needsMotionPermission, requestMotionPermission } from './balance.js';
import { createEyesTest } from './eyes.js';
import { openCommsBoard } from './board.js';
import { composeRisk, shortSummary, TEST_KEYS, tlkwEstimate, symptomClock } from './risk.js';
import {
  acquireGps, renderSmsButtons, wireEmergencyStatic, toggleAlarm, stopAlarm,
  smsHref, getLastFix, render911Script,
} from './emergency.js';
import { renderDiary, openAddSheet, exportPdf, ensureJsPdf, openBpSheet, wireBpAi } from './tia.js';
import { exportWalletCard } from './wallet.js';
import { askStroke, preventCoach } from './api.js';
import { getVitals, getTally, addTallyRecord } from './store.js';

/* ────────────────────────── boot ────────────────────────── */
let darkMq = null;
const settings = getSettings();
initLang(settings.lang);
applyBigText(settings.bigText);
applyAppearance(settings.appearance || 'light');

document.addEventListener('DOMContentLoaded', () => {
  applyI18n();
  syncLangUI();
  renderGreeting();
  flushScreeningQueue(); // send any screenings counted while offline
  wireTabs();
  wireHome();
  wireScreening();
  wireDiary();
  renderLearn();
  wireLearnExtras();
  wireSettings();
  wireEmergency();
  registerSW();
  watchConnectivity();
  onCapabilityChange((caps) => { renderCapChips(caps); renderRailQr(); });
  if (!disclaimerAccepted()) showDisclaimer();
  /* pre-warm the on-device face model so the test starts instantly */
  if (navigator.onLine) setTimeout(() => { prewarmFaceModel(); }, 2500);
  initAccount();
  handleShortcutAction();
});

/* PWA home-screen shortcuts: /app?action=screen|emergency|diary */
function handleShortcutAction() {
  const action = new URLSearchParams(location.search).get('action');
  if (!action) return;
  history.replaceState({ tab: 'home' }, '', '/app');
  if (action === 'screen' && disclaimerAccepted()) startScreening();
  else if (action === 'emergency') openEmergency();
  else if (action === 'diary') switchTab('diary');
}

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
  return new Date(ts).toLocaleString(locale(),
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
const LANG_ORDER = LANGS.map((l) => l.code);
const nextLang = () => LANG_ORDER[(LANG_ORDER.indexOf(getLang()) + 1) % LANG_ORDER.length];

function syncLangUI() {
  const lang = getLang();
  $('#langLabel').textContent = nextLang().toUpperCase();
  $('#segEn').classList.toggle('sel', lang === 'en');
  $('#segEs').classList.toggle('sel', lang === 'es');
  $('#segFr') && $('#segFr').classList.toggle('sel', lang === 'fr');
}

function switchLang(l) {
  saveSettings({ lang: l });
  setLang(l);
  syncLangUI();
  renderDiary();
  renderLearn();
  renderCapChips(getCapabilities());
  renderAccountCard();
  renderGreeting();
  renderHistory();
  paintEmergencyNumber();
  speechTest && speechTest.reset();
}

/* time-of-day greeting — small, human */
function renderGreeting() {
  const el = $('#greetLine');
  if (!el) return;
  const h = new Date().getHours();
  const key = h < 12 ? 'home.greet.m' : h < 18 ? 'home.greet.a' : 'home.greet.e';
  const first = (getSettings().name || '').trim().split(/\s+/)[0];
  el.textContent = t(key) + (first ? `, ${first}` : '') + '.';
}

$('#langBtn').addEventListener('click', () => switchLang(nextLang()));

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
  if (name === 'home') { renderHomeBadges(); renderReadiness(); }
  if (name === 'diary') { renderDiary(); renderHistory(); }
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
const READY_ITEMS = [
  { key: 'contact', done: () => (getSettings().contacts || []).length > 0 },
  { key: 'medid', done: () => { const s = getSettings(); return !!((s.conditions || s.meds || s.allergies || '').trim()); } },
  { key: 'risk', done: () => !!(getSettings().name || '').trim() },
  { key: 'screen', done: () => getScreenings().length > 0 },
  { key: 'practice', done: () => localStorage.getItem('ca.practiceDone.v1') === '1' },
  { key: 'quiz', done: () => localStorage.getItem('ca.quizBest.v1') === '3' },
];

function renderReadiness() {
  const ring = $('#readyRing');
  if (!ring) return;
  const done = READY_ITEMS.filter((i) => i.done());
  const pct = Math.round((done.length / READY_ITEMS.length) * 100);
  ring.style.setProperty('--p', String(pct));
  $('#readyPct').textContent = pct + '%';
  const next = READY_ITEMS.find((i) => !i.done());
  $('#readyNext').innerHTML = next
    ? `${escapeHtml(t('ready.next'))} <b>${escapeHtml(t('ready.i.' + next.key))}</b>`
    : escapeHtml(t('ready.done'));
}
document.addEventListener('ca:data-changed', renderReadiness);

function renderHomeBadges() {
  const d = $('#badgeDiary');
  const c = $('#badgeContacts');
  if (!d || !c) return;
  const n = getDiary().length;
  d.hidden = n === 0;
  d.textContent = n;
  const cn = getSettings().contacts.length;
  c.hidden = cn === 0;
  c.textContent = cn;
}
document.addEventListener('ca:data-changed', renderHomeBadges);

function wireHome() {
  renderHomeBadges();
  renderReadiness();
  renderInstallCard();
  $('#btnPracticeReminder').addEventListener('click', downloadPracticeReminder);
  $('#btnWhatIs').addEventListener('click', () => showDisclaimer(true));
  $('#btnFamSetup').addEventListener('click', openFamilySetup);
  $('#btnFridge') && $('#btnFridge').addEventListener('click', downloadFridgeCard);
  $('#btnInstall').addEventListener('click', async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    await deferredInstall.userChoice.catch(() => {});
    deferredInstall = null;
    renderInstallCard();
  });
  $('#btnStartScreen').addEventListener('click', startScreening);
  $('#btnEmergencyNow').addEventListener('click', () => openEmergency());
  $('#featDiary').addEventListener('click', () => switchTab('diary'));
  $('#featLearn').addEventListener('click', () => switchTab('learn'));
  $('#featBoard').addEventListener('click', () => openCommsBoard());
  $('#featSettings').addEventListener('click', () => switchTab('settings'));
}

/* ────────────────── screening flow controller ───────────── */
const session = {
  tlkw: null, tlkwAt: null, mode: 'self', practice: false, guest: false,
  face: null, arm: null, speech: null, balance: null, eyes: null,
};
let faceTest = null, armTest = null, speechTest = null, balanceTest = null, eyesTest = null;
let currentStep = 0;

function startScreening() {
  Object.assign(session, {
    tlkw: null, tlkwAt: null, mode: 'self', practice: false, guest: false,
    face: null, arm: null, speech: null, balance: null, eyes: null,
    counted: false,
  });
  $$('#whoSeg button').forEach((b) => b.classList.toggle('sel', b.dataset.who === 'self'));
  $('#swPractice').checked = false;
  $('#swGuest').checked = false;
  $('#guestRow').hidden = true;
  $$('#tlkwGrid .chip-opt').forEach((b) => b.classList.remove('sel'));
  stopClockTick();
  for (const sel of Object.values(VIEWS)) $(sel).hidden = true;
  $('#view-screen').hidden = false;
  goStep(0);
  history.pushState({ screen: true }, '');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function exitScreening(push = true) {
  stopAllTests();
  stopClockTick();
  $('#view-screen').hidden = true;
  switchTab(currentTab, push);
}

function stopAllTests() {
  faceTest && faceTest.stop();
  armTest && armTest.stop();
  speechTest && speechTest.stop();
  balanceTest && balanceTest.stop();
  eyesTest && eyesTest.stop();
}

const STAGES = ['#st-intro', '#st-face', '#st-arm', '#st-speech', '#st-balance', '#st-eyes', '#st-results'];
const RESULTS_STEP = STAGES.length - 1;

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
  if (i === 4) prepBalance();
  if (i === 5) prepEyes();
  if (i === RESULTS_STEP) renderResults();
}

function wireScreening() {
  $('#btnScreenBack').addEventListener('click', () => exitScreening());
  $('#btnScreenSkip').addEventListener('click', () => openEmergency());

  /* intro */
  $('#whoSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-who]');
    if (!b) return;
    $$('#whoSeg button').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel');
    session.mode = b.dataset.who;
    /* screening someone else? offer to keep it off this phone's history */
    const other = session.mode === 'other';
    $('#guestRow').hidden = !other;
    if (!other) $('#swGuest').checked = false;
  });

  $('#tlkwGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tlkw]');
    if (!b) return;
    $$('#tlkwGrid .chip-opt').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel');
    session.tlkw = b.dataset.tlkw;
    session.tlkwAt = Date.now();
  });
  $('#btnBeginTests').addEventListener('click', () => {
    session.practice = $('#swPractice').checked;
    session.guest = !$('#guestRow').hidden && $('#swGuest').checked;
    goStep(1);
  });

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
  $('#btnSpRetry').addEventListener('click', () => speechTest.reset());
  $('#btnSpSkip').addEventListener('click', () => { $('#spObserverPanel').hidden = false; });
  $('#spObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sp-obs]');
    if (b) speechTest.observerAnswer(b.dataset.spObs);
  });

  /* balance */
  $('#btnBalStart').addEventListener('click', async () => {
    if (needsMotionPermission()) {
      const ok = await requestMotionPermission();
      if (!ok) { $('#balObserverPanel').hidden = false; $('#balTitle').textContent = t('bal.err'); return; }
    }
    $('#balObserverPanel').hidden = true;
    balanceTest.begin();
  });
  $('#btnBalObserver').addEventListener('click', () => { $('#balObserverPanel').hidden = false; });
  $('#btnBalCant').addEventListener('click', () => balanceTest.cannotStand());
  $('#btnBalSkip').addEventListener('click', () => {
    balanceTest && balanceTest.stop();
    session.balance = null;
    goStep(5);
  });
  $('#balObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bal-obs]');
    if (b) balanceTest.observerAnswer(b.dataset.balObs);
  });

  /* eyes */
  $('#btnEyeStart').addEventListener('click', () => {
    $('#eyeObserverPanel').hidden = true;
    eyesTest.begin();
  });
  $('#btnEyeObserver').addEventListener('click', () => { $('#eyeObserverPanel').hidden = false; });
  $('#btnEyeSkip').addEventListener('click', () => {
    eyesTest && eyesTest.stop();
    session.eyes = null;
    goStep(RESULTS_STEP);
  });
  $('#eyeObserverPanel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-eye-obs]');
    if (b) eyesTest.observerAnswer(b.dataset.eyeObs);
  });
  $('#eyeDoubleVision').addEventListener('click', (e) => {
    const b = e.target.closest('[data-eye-dv]');
    if (b) eyesTest.doubleVisionAnswer(b.dataset.eyeDv);
  });

  /* results */
  $('#btnResultsEmergency').addEventListener('click', () => openEmergency());
  $('#btnResultsPdf').addEventListener('click', downloadResultsPdf);
  $('#btnResultsCal').addEventListener('click', downloadDoctorReminder);
  $('#btnResultsRedo').addEventListener('click', () => { stopAllTests(); startScreening(); });
  $('#btnNextPerson').addEventListener('click', () => { stopAllTests(); startScreening(); });
  $('#btnResultsSpeak').addEventListener('click', () => {
    const risk = lastRisk || composeRisk(session);
    const bits = [t(`res.v.${risk.level}.t`), t(`res.v.${risk.level}.s`)];
    if (risk.level === 'critical' || risk.level === 'urgent') {
      bits.push(t('res.next.1', { num: getSettings().emNumber || '911' }), t('res.next.2'), t('res.next.3'));
    }
    speakForce(bits.join('. '));
  });
  $('#btnResultsHome').addEventListener('click', () => exitScreening());
}

let caregiverHintShown = false;
function caregiverPrep(panelSel) {
  if (session.mode !== 'other') return;
  $(panelSel).hidden = false;
  if (!caregiverHintShown) { caregiverHintShown = true; toast(t('scr.other.hint'), 3600); }
}

function prepFace() {
  $('#faceObserverPanel').hidden = true;
  $('#faceMeter').hidden = true;
  caregiverPrep('#faceObserverPanel');
  faceTest = faceTest || createFaceTest({
    onResult(r) {
      session.face = r;
      setTimeout(() => goStep(2), 1100);
    },
  });
}

function prepArm() {
  $('#armObserverPanel').hidden = true;
  caregiverPrep('#armObserverPanel');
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
  caregiverPrep('#spObserverPanel'); /* after reset(), which re-hides panels */
}

function prepBalance() {
  $('#balObserverPanel').hidden = true;
  balanceTest = balanceTest || createBalanceTest({
    onDone(r) {
      session.balance = r;
      setTimeout(() => goStep(5), 1100);
    },
  });
  balanceTest.reset();
  caregiverPrep('#balObserverPanel');
}

function prepEyes() {
  $('#eyeObserverPanel').hidden = true;
  $('#eyeDoubleVision').hidden = true;
  eyesTest = eyesTest || createEyesTest({
    onDone(r) {
      session.eyes = r;
      setTimeout(() => goStep(RESULTS_STEP), 1100);
    },
  });
  eyesTest.reset();
  caregiverPrep('#eyeObserverPanel');
}

/* ─────────────────────── results view ───────────────────── */
const TEST_META = {
  face: { icon: 'i-face', label: 'res.line.face' },
  arm: { icon: 'i-arm', label: 'res.line.arm' },
  speech: { icon: 'i-mic', label: 'res.line.speech' },
  balance: { icon: 'i-balance', label: 'res.line.balance' },
  eyes: { icon: 'i-eye', label: 'res.line.eyes' },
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
  if (key === 'balance' && r.detail && r.detail.sway != null) {
    return `${t('res.m.sensor')} · ${t('res.d.sway')} ${r.detail.sway}`;
  }
  if (key === 'eyes' && r.detail && r.detail.missLeft != null) {
    const missed = r.detail.missLeft + r.detail.missRight;
    return `${t('res.m.sensor')} · ${missed ? t('res.d.missed', { n: missed }) : t('res.d.allseen')}`;
  }
  return t('res.m.sensor');
}

/* ── live symptom clock (results + emergency) ── */
let clockTimer = null;
function stopClockTick() { clearInterval(clockTimer); clockTimer = null; }

function paintClock() {
  const est = tlkwEstimate(session.tlkw, session.tlkwAt);
  const card = $('#clockCard');
  const emRow = $('#emClockRow');
  if (!est) {
    if (card) card.hidden = true;
    if (emRow) emRow.hidden = session.tlkw !== 'unknown';
    if (emRow && session.tlkw === 'unknown') $('#emClockVal').textContent = t('clock.unknown');
    return;
  }
  const c = symptomClock(est.onsetTs);
  const txt = `~${c.label} ${t('clock.elapsed')}`;
  if (card && currentStep === RESULTS_STEP && !$('#view-screen').hidden) {
    card.hidden = false;
    $('#clockVal').textContent = txt;
    const pill = $('#clockPill');
    pill.textContent = t(c.inWindow ? 'clock.inwin' : 'clock.outwin');
    pill.className = 'clock-pill ' + (c.inWindow ? (c.nearEdge ? 'edge' : 'in') : 'out');
  }
  if (emRow && !$('#view-emergency').hidden) {
    emRow.hidden = false;
    $('#emClockVal').textContent = txt + ' · ' + t(c.inWindow ? 'clock.inwin' : 'clock.outwin');
  }
}

function startClockTick() {
  stopClockTick();
  paintClock();
  clockTimer = setInterval(paintClock, 30_000);
}

function renderResults() {
  const risk = composeRisk(session);
  if (!session.counted && !session.practice) {
    session.counted = true;
    reportScreeningDone(); // anonymous global counter; fire-and-forget
  }
  const card = $('#verdictCard');
  card.className = 'verdict ' + risk.level;
  $('#verdictIcon').setAttribute('href', risk.level === 'clear' ? '#i-shield-ok' : '#i-alert');
  $('#verdictTitle').textContent = t(`res.v.${risk.level}.t`);
  $('#verdictSub').textContent = t(`res.v.${risk.level}.s`);

  const lines = $('#resultLines');
  lines.innerHTML = '';
  for (const key of TEST_KEYS) {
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

  startClockTick();

  $('#practiceTag').hidden = !session.practice;
  if (session.practice) { try { localStorage.setItem('ca.practiceDone.v1', '1'); } catch {} }
  $('#wakeCard').hidden = session.tlkw !== 'unknown';
  renderNextSteps(risk.level);
  configureCareButtons(risk);
  renderReadiness();
  $('#btnResultsEmergency').hidden = !(risk.level === 'critical' || risk.level === 'urgent');

  const community = !!getSettings().community;
  $('#btnNextPerson').hidden = !community;
  const testStatuses = {
    face: session.face ? session.face.status : 'skipped',
    arm: session.arm ? session.arm.status : 'skipped',
    speech: session.speech ? session.speech.status : 'skipped',
    balance: session.balance ? session.balance.status : 'skipped',
    eyes: session.eyes ? session.eyes.status : 'skipped',
  };
  if (community && !session.practice) {
    /* anonymous tally only — a health-fair phone never keeps personal history */
    addTallyRecord({ ts: Date.now(), level: risk.level, tlkw: session.tlkw, tests: testStatuses });
    document.dispatchEvent(new CustomEvent('ca:comm-changed'));
  } else if (!session.practice && !session.guest) {
    saveLastScreening({ ts: Date.now(), session: JSON.parse(JSON.stringify(session)), risk });
    addScreeningRecord({ ts: Date.now(), level: risk.level, mode: session.mode, tlkw: session.tlkw, tests: testStatuses });
  }
  if (session.guest && !community) toast(t('scr.guest.note'), 3600);

  /* ≥2 positive markers → immediately surface the One-Touch Emergency Relay */
  if (risk.level === 'critical' && !session.practice) setTimeout(() => openEmergency(), 1400);

  fetchAiInterpretation(risk);
}

let lastRisk = null;

function configureCareButtons(risk) {
  lastRisk = risk;
  const contacts = getSettings().contacts || [];
  const sms = $('#btnResultsSms');
  const bad = risk.level === 'critical' || risk.level === 'urgent';
  if (contacts.length) {
    const name = (getSettings().name || '').trim() || (getLang() === 'es' ? 'Alguien' : 'Someone');
    const body = t(bad ? 'res.sms.body.bad' : 'res.sms.body.clear', {
      name, summary: shortSummary(session, getLang()),
    });
    sms.href = smsHref(contacts[0].phone, body);
    sms.hidden = false;
  } else {
    sms.hidden = true;
  }
  $('#btnResultsCal').hidden = !(bad || risk.level === 'caution');
}

/* one-page screening-results PDF for ER / clinic handoff */
async function downloadResultsPdf() {
  await ensureJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const M = 54;
  const es = getLang() === 'es';
  const L2 = (k, v) => tIn(es ? 'es' : 'en', k, v);
  const s = getSettings();
  const risk = lastRisk || composeRisk(session);

  doc.setFillColor(30, 27, 75); doc.rect(0, 0, W, 86, 'F');
  doc.setFillColor(79, 70, 229); doc.rect(0, 82, W, 4, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
  doc.text('CerebroAegis', M, 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(190, 200, 255);
  doc.text(es ? 'Resultado de evaluación BE-FAST' : 'BE-FAST Screening Result', M, 60);

  let y = 120;
  const LV = { critical: es ? 'CRÍTICO' : 'CRITICAL', urgent: es ? 'URGENTE' : 'URGENT',
    caution: es ? 'DUDOSO' : 'BORDERLINE', clear: es ? 'SIN SEÑALES' : 'NO SIGNS DETECTED' };
  doc.setTextColor(risk.level === 'clear' ? 4 : 185, risk.level === 'clear' ? 120 : 28, risk.level === 'clear' ? 87 : 28);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(LV[risk.level] + (session.practice ? (es ? '  (SIMULACRO)' : '  (PRACTICE DRILL)') : ''), M, y);
  y += 30;

  doc.setTextColor(10, 20, 40); doc.setFontSize(10.5); doc.setFont('helvetica', 'normal');
  const line = (label, val) => { doc.text(`${label}: ${val}`, M, y); y += 16; };
  line(es ? 'Fecha' : 'Date', new Date().toLocaleString(es ? 'es-US' : 'en-US'));
  line(es ? 'Nombre' : 'Name', s.name || '—');
  line(es ? 'Última vez visto bien' : 'Last seen well', session.tlkw ? L2('scr.tlkw.' + session.tlkw) : '—');
  {
    const est = tlkwEstimate(session.tlkw, session.tlkwAt);
    if (est) {
      const c = symptomClock(est.onsetTs);
      line(es ? 'Reloj de síntomas (estimado)' : 'Symptom clock (estimated)',
        `~${c.label} — ${c.inWindow ? (es ? 'dentro de la ventana de 4.5 h' : 'inside the 4.5 h window')
                                    : (es ? 'fuera de la ventana de 4.5 h' : 'outside the 4.5 h window')}`);
    }
  }
  line(es ? 'Modo' : 'Mode', session.mode === 'other' ? (es ? 'Evaluado por cuidador' : 'Caregiver-observed') : (es ? 'Autoevaluación' : 'Self-test'));
  y += 8;

  doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text(es ? 'Pruebas BE-FAST' : 'BE-FAST tests', M, y); y += 18;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  for (const k of TEST_KEYS) {
    const r = session[k];
    const st = r ? r.status : 'skipped';
    line(L2('res.line.' + k), `${L2('res.b.' + st)}  (${r ? L2('res.m.' + (r.method === 'ai' ? 'ai' : r.method)) : '—'})`);
  }
  y += 8;

  const riskKeys = ['age', 'bp', 'diabetes', 'prior', 'smoke', 'afib'];
  const on = riskKeys.filter((k) => s.risk && s.risk[k]).map((k) => L2('risk.' + k));
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text(es ? 'Contexto médico' : 'Medical context', M, y); y += 18;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  line(es ? 'Factores de riesgo' : 'Risk factors', on.length ? on.join(', ') : (es ? 'ninguno registrado' : 'none on file'));
  line(es ? 'Condiciones' : 'Conditions', s.conditions || '—');
  line(es ? 'Medicamentos' : 'Medications', s.meds || '—');
  line(es ? 'Alergias' : 'Allergies', s.allergies || '—');
  if ((s.contacts || []).length) line(es ? 'Contactos' : 'Contacts', s.contacts.map((c) => `${c.name} ${c.phone}`).join(' · '));

  doc.setFontSize(8.5); doc.setTextColor(130, 138, 160);
  doc.text(es
    ? 'Generado por CerebroAegis — ayuda de detección, no un diagnóstico. En emergencia llame al 911.'
    : 'Generated by CerebroAegis — a screening aid, not a diagnosis. In an emergency call 911.', M, 758);
  doc.save(`CerebroAegis-Screening-${new Date().toISOString().slice(0, 16).replace(':', '')}.pdf`);
  toast(t('res.pdf.done'));
}

function buildIcsDownload({ start, summary, description, rrule, filename }) {
  const fmt = (d) => d.getFullYear()
    + String(d.getMonth() + 1).padStart(2, '0')
    + String(d.getDate()).padStart(2, '0') + 'T'
    + String(d.getHours()).padStart(2, '0')
    + String(d.getMinutes()).padStart(2, '0') + '00';
  const end = new Date(start.getTime() + 3600e3);
  const esc = (x) => x.replace(/([,;\\])/g, '\\$1');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CerebroAegis//EN',
    'BEGIN:VEVENT',
    'UID:ca-' + Date.now() + '@cerebroaegis',
    'DTSTAMP:' + fmt(new Date()),
    'DTSTART:' + fmt(start),
    'DTEND:' + fmt(end),
  ];
  if (rrule) lines.push('RRULE:' + rrule);
  lines.push(
    'SUMMARY:' + esc(summary),
    'DESCRIPTION:' + esc(description),
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY',
    'DESCRIPTION:' + esc(summary), 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  );
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* monthly family practice drill (recurring) */
function downloadPracticeReminder() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 7);
  dt.setHours(18, 0, 0, 0);
  buildIcsDownload({
    start: dt,
    summary: t('cal.practice.t'),
    description: t('cal.practice.d'),
    rrule: 'FREQ=MONTHLY',
    filename: 'CerebroAegis-practice-drill.ics',
  });
  toast(t('ready.remind.done'), 4200);
}

/* big-letter BE-FAST fridge card */
async function downloadFridgeCard() {
  await ensureJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const es = getLang() === 'es';
  const s = getSettings();

  doc.setFillColor(185, 28, 28);
  doc.rect(0, 0, W, 110, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(34);
  doc.text(es ? 'SEÑALES DE DERRAME' : 'STROKE WARNING SIGNS', W / 2, 52, { align: 'center' });
  doc.setFontSize(16); doc.setFont('helvetica', 'normal');
  doc.text(es ? 'Actúe RÁPIDO — cada minuto cuenta' : 'Act FAST — every minute counts', W / 2, 84, { align: 'center' });

  const rows = es ? [
    ['B', 'Balance', 'Pérdida súbita de equilibrio'],
    ['E', 'Ojos', 'Pérdida súbita de visión'],
    ['F', 'Cara', 'Un lado de la cara caído'],
    ['A', 'Brazos', 'Un brazo se cae al levantarlo'],
    ['S', 'Habla', 'Palabras arrastradas o extrañas'],
    ['T', 'Tiempo', '¡LLAME AL 911 DE INMEDIATO!'],
  ] : [
    ['B', 'Balance', 'Sudden loss of balance'],
    ['E', 'Eyes', 'Sudden vision loss'],
    ['F', 'Face', 'One side of the face droops'],
    ['A', 'Arms', 'One arm drifts down when raised'],
    ['S', 'Speech', 'Slurred or strange words'],
    ['T', 'Time', 'CALL 911 IMMEDIATELY!'],
  ];
  let y = 150;
  for (const [letter, word, desc] of rows) {
    doc.setFillColor(letter === 'T' ? 185 : 30, letter === 'T' ? 28 : 27, letter === 'T' ? 28 : 75);
    doc.roundedRect(54, y - 26, 44, 44, 10, 10, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(26);
    doc.text(letter, 76, y + 5, { align: 'center' });
    doc.setTextColor(10, 20, 40); doc.setFontSize(20);
    doc.text(word, 116, y - 2);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(15);
    doc.setTextColor(62, 78, 102);
    doc.text(desc, 116, y + 18);
    y += 62;
  }

  y += 10;
  doc.setDrawColor(225, 232, 242);
  doc.line(54, y, W - 54, y);
  y += 30;
  doc.setTextColor(10, 20, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text(es ? 'NUESTRO PLAN' : 'OUR PLAN', 54, y);
  y += 24;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(13);
  const contacts = (s.contacts || []).map((c) => `${c.name}: ${c.phone}`).join('    ');
  doc.text([
    (es ? '1. Llame al 911 — diga "posible derrame"' : '1. Call 911 — say "possible stroke"'),
    (es ? '2. Anote la hora en que empezó' : '2. Note the time it started'),
    (es ? '3. Abra CerebroAegis para la evaluación y la identificación médica' : '3. Open CerebroAegis for the screening & Medical ID'),
    contacts ? (es ? '4. Familia: ' : '4. Family: ') + contacts : '',
  ].filter(Boolean), 54, y);

  doc.setFontSize(9); doc.setTextColor(130, 138, 160);
  doc.text('CerebroAegis · cerebroaegis — ' + (es ? 'gratis, sin internet' : 'free, works offline'), 54, 758);
  doc.save('CerebroAegis-fridge-card.pdf');
  toast(t('fridge.done'));
}

/* .ics "see a doctor within 48h" reminder — works with every calendar app */
function downloadDoctorReminder() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  dt.setHours(9, 0, 0, 0);
  buildIcsDownload({
    start: dt,
    summary: t('cal.title'),
    description: t('cal.desc'),
    filename: 'CerebroAegis-doctor-reminder.ics',
  });
  toast(t('res.cal.done'), 4200);
}

function renderNextSteps(level) {
  const card = $('#nextSteps');
  const list = $('#nextList');
  const show = level === 'critical' || level === 'urgent';
  card.hidden = !show;
  if (!show) return;
  list.innerHTML = '';
  const emNum = getSettings().emNumber || '911';
  ['res.next.1', 'res.next.2', 'res.next.3', 'res.next.4'].forEach((key, i) => {
    const row = document.createElement('div');
    row.className = 'next-row';
    row.innerHTML = `<span class="n-num">${i + 1}</span><span class="nc"><svg><use href="#i-check"/></svg></span><span class="txt">${escapeHtml(t(key, { num: emNum }))}</span>`;
    row.addEventListener('click', () => row.classList.toggle('done'));
    list.appendChild(row);
  });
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
      riskFactors: Object.entries(getSettings().risk || {})
        .filter(([, v]) => v).map(([k]) => k),
      risk: { level: risk.level, abnormalCount: risk.abnormalCount },
      results: {
        face: strip(session.face), arm: strip(session.arm), speech: strip(session.speech),
        balance: strip(session.balance), eyes: strip(session.eyes),
      },
      detail: {
        face: session.face && session.face.detail,
        arm: session.arm && session.arm.detail,
        speech: session.speech && session.speech.detail
          && { engine: session.speech.detail.engine, wer: session.speech.detail.wer, syllRate: session.speech.detail.syllRate },
        balance: session.balance && session.balance.detail,
        eyes: session.eyes && session.eyes.detail,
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

/* platform-aware "nearest ER" maps deep-link (planning aid — 911 comes first) */
function erMapsHref() {
  const fix = getLastFix();
  const q = encodeURIComponent(getLang() === 'es' ? 'sala de emergencias' : 'emergency room');
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (isIOS) return `https://maps.apple.com/?q=${q}${fix ? `&sll=${fix.lat},${fix.lon}` : ''}`;
  return `https://www.google.com/maps/search/${q}/${fix ? `@${fix.lat},${fix.lon},13z` : ''}`;
}

function clockShortText() {
  const est = tlkwEstimate(session.tlkw, session.tlkwAt);
  if (!est) return '';
  const c = symptomClock(est.onsetTs);
  return `~${c.label}`;
}

function openEmergency() {
  const view = $('#view-emergency');
  view.hidden = false;
  document.body.style.overflow = 'hidden';
  history.pushState({ em: true }, '');

  const hasTests = session.face || session.arm || session.speech || session.balance || session.eyes;
  $('#emTlkwCard').hidden = !session.tlkw;
  $('#emTlkwVal').textContent = tlkwLabel();
  $('#btnNearestEr').href = erMapsHref();
  startClockTick();
  const paintRelay = () => {
    renderSmsButtons(hasTests ? session : null, tlkwLabel());
    render911Script(hasTests ? session : null, session.tlkw ? tlkwLabel() : null, clockShortText());
    $('#btnNearestEr').href = erMapsHref();
  };
  acquireGps({ onFix: paintRelay });
  paintRelay();
}

function closeEmergency(push = true) {
  stopAlarm();
  $('#alarmLabel').textContent = t('em.alarm.on');
  $('#view-emergency').hidden = true;
  document.body.style.overflow = '';
  if (push && history.state && history.state.em) history.back();
}

function paintEmergencyNumber() {
  const num = getSettings().emNumber || '911';
  const btn = $('#btnCall911');
  btn.href = 'tel:' + num;
  $('#emCallLabel').textContent = t('em.call', { num });
  $$('#segEmNum button').forEach((b) => b.classList.toggle('sel', b.dataset.emnum === num));
}

function wireEmergency() {
  wireEmergencyStatic();
  paintEmergencyNumber();
  $('#segEmNum').addEventListener('click', (e) => {
    const b = e.target.closest('[data-emnum]');
    if (!b) return;
    saveSettings({ emNumber: b.dataset.emnum });
    paintEmergencyNumber();
    toast(t('set.saved'));
  });
  $('#btnEmExit').addEventListener('click', () => closeEmergency());
  $('#btnMedId').addEventListener('click', openMedicalId);
  $('#btnBoardEm').addEventListener('click', () => openCommsBoard());
  $('#btnWallet').addEventListener('click', () => exportWalletCard());
  $('#btnScriptSpeak').addEventListener('click', () => speakForce($('#emScriptText').textContent));
  $('#btnAlarm').addEventListener('click', () => {
    const on = toggleAlarm();
    $('#alarmLabel').textContent = t(on ? 'em.alarm.off' : 'em.alarm.on');
  });
}

/* full-screen bilingual Medical ID card — hand it to EMS */
function openMedicalId() {
  const s = getSettings();
  const line = (label, val) => `
    <div class="mid-row"><span>${escapeHtml(label)}</span><b>${escapeHtml(val && val.trim() ? val : '—')}</b></div>`;
  const contacts = s.contacts.length
    ? s.contacts.map((c) => `${c.name} · ${c.phone}`).join('<br>') : '—';
  const m = openModal(`
    <div class="medid">
      <div class="mid-banner"><svg width="20" height="20"><use href="#i-alert"/></svg>${t('medid.banner')}</div>
      <div class="mid-head">
        <svg width="30" height="30"><use href="#i-logo"/></svg>
        <b>${t('medid.title')}</b>
      </div>
      ${line(t('medid.name'), s.name)}
      ${line(t('medid.yob'), s.yob)}
      ${line(t('medid.cond'), s.conditions)}
      ${line(t('medid.meds'), s.meds)}
      ${line(t('medid.allergy'), s.allergies)}
      <div class="mid-row"><span>${t('medid.contacts')}</span><b>${contacts}</b></div>
      <button class="btn btn-ghost mt16" id="midWallet">${t('medid.wallet')}</button>
      <button class="btn btn-primary mt8" id="midClose">${t('medid.close')}</button>
    </div>`);
  m.root.querySelector('#midWallet').addEventListener('click', () => exportWalletCard());
  m.root.querySelector('#midClose').addEventListener('click', m.close);
}

/* ─────────────────────────── diary ──────────────────────── */
function wireDiary() {
  $('#btnAddEntry').addEventListener('click', openAddSheet);
  $('#btnExportPdf').addEventListener('click', exportPdf);
  $('#btnAddBp').addEventListener('click', openBpSheet);
  wireBpAi();
  renderDiary();
  renderHistory();
}

const HIST_BADGE = { clear: 'normal', caution: 'borderline', urgent: 'abnormal', critical: 'abnormal' };

function renderHistory() {
  const host = $('#histList');
  const empty = $('#histEmpty');
  if (!host) return;
  const list = getScreenings();
  empty.hidden = list.length > 0;
  host.innerHTML = '';
  for (const r of list.slice(0, 12)) {
    const row = document.createElement('div');
    row.className = 'hist-row';
    const when = new Date(r.ts).toLocaleString(locale(),
      { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const marks = TEST_KEYS.map((k) => {
      const st = (r.tests && r.tests[k]) || 'skipped';
      const cls = st === 'abnormal' ? 'bad' : st === 'borderline' ? 'mid' : st === 'skipped' ? 'skip' : 'ok';
      return `<i class="hm ${cls}" title="${t('res.line.' + k)}: ${t('res.b.' + st)}"></i>`;
    }).join('');
    row.innerHTML = `
      <div class="htxt"><b>${when}</b><span class="hmarks">${marks}</span></div>
      <span class="badge ${HIST_BADGE[r.level] || 'skipped'}">${t('hist.lv.' + r.level)}</span>`;
    host.appendChild(row);
  }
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

const QUIZ = [
  { q: 'quiz.q1', opts: ['quiz.q1.a', 'quiz.q1.b', 'quiz.q1.c'], correct: 1, why: 'quiz.q1.why' },
  { q: 'quiz.q2', opts: ['quiz.q2.a', 'quiz.q2.b', 'quiz.q2.c'], correct: 2, why: 'quiz.q2.why' },
  { q: 'quiz.q3', opts: ['quiz.q3.a', 'quiz.q3.b', 'quiz.q3.c'], correct: 0, why: 'quiz.q3.why' },
];

function renderQuiz() {
  const card = $('#quizCard');
  if (!card) return;
  let idx = -1;        /* -1 = intro, 0..2 = questions, 3 = score */
  let score = 0;
  let answered = false;

  const progress = () => `<div class="quiz-progress">${QUIZ.map((_, i) =>
    `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>`;

  const render = () => {
    if (idx === -1) {
      card.innerHTML = `
        <h3>${escapeHtml(t('quiz.title'))}</h3>
        <p class="muted small mt8">${escapeHtml(t('quiz.sub'))}</p>
        <button class="btn btn-primary mt16" id="quizStart"><svg><use href="#i-spark"/></svg><span>${escapeHtml(t('quiz.start'))}</span></button>`;
      card.querySelector('#quizStart').addEventListener('click', () => { idx = 0; score = 0; render(); });
      return;
    }
    if (idx >= QUIZ.length) {
      if (score === 3) { try { localStorage.setItem('ca.quizBest.v1', '3'); } catch {} renderReadiness(); }
      card.innerHTML = `
        <h3>${escapeHtml(t('quiz.title'))}</h3>
        <div class="quiz-score">${escapeHtml(t('quiz.score', { n: score }))}</div>
        ${score === 3 ? `<p class="center muted small mt8">${escapeHtml(t('quiz.perfect'))}</p>` : ''}
        <button class="btn btn-secondary mt16" id="quizRetry">${escapeHtml(t('quiz.retry'))}</button>`;
      card.querySelector('#quizRetry').addEventListener('click', () => { idx = -1; render(); });
      return;
    }
    const item = QUIZ[idx];
    answered = false;
    card.innerHTML = `
      <h3 style="font-size:1.02rem;line-height:1.45">${escapeHtml(t(item.q))}</h3>
      <div id="quizOpts">${item.opts.map((k, i) =>
        `<button class="quiz-opt" data-i="${i}">${escapeHtml(t(k))}</button>`).join('')}</div>
      <div id="quizWhy"></div>
      ${progress()}`;
    card.querySelector('#quizOpts').addEventListener('click', (e) => {
      const b = e.target.closest('.quiz-opt');
      if (!b || answered) return;
      answered = true;
      const i = Number(b.dataset.i);
      const right = i === item.correct;
      if (right) score += 1;
      b.classList.add(right ? 'right' : 'wrong');
      card.querySelectorAll('.quiz-opt')[item.correct].classList.add('right');
      card.querySelector('#quizWhy').innerHTML = `
        <div class="quiz-why"><b>${escapeHtml(t(right ? 'quiz.right' : 'quiz.wrong'))}</b> — ${escapeHtml(t(item.why))}</div>
        <button class="btn btn-primary mt16" id="quizNext">${escapeHtml(t(idx === QUIZ.length - 1 ? 'quiz.done' : 'quiz.next'))}</button>`;
      card.querySelector('#quizNext').addEventListener('click', () => { idx += 1; render(); });
    });
  };
  render();
}

function renderLearn() {
  renderQuiz();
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

/* ── Ask Claude (guarded stroke education) + prevention plan + board ── */
function wireLearnExtras() {
  $('#btnBoardLearn').addEventListener('click', () => openCommsBoard());
  $('#btnPrevent').addEventListener('click', downloadPreventionPlan);

  const card = $('#askCard');
  onCapabilityChange((caps) => { card.hidden = !(caps.online && caps.claude); });

  const input = $('#askInput');
  const answerBox = $('#askAnswer');
  let busy = false;

  async function ask(q) {
    if (busy || !q || q.trim().length < 3) return;
    busy = true;
    answerBox.hidden = false;
    answerBox.innerHTML = '<div class="skel" style="height:14px;width:88%"></div><div class="skel mt8" style="height:14px;width:72%"></div>';
    try {
      const res = await askStroke(q.trim());
      answerBox.innerHTML = `<p>${escapeHtml(res.answer)}</p>`;
    } catch {
      answerBox.innerHTML = `<p class="muted">${escapeHtml(t('ai.fail'))}</p>`;
    }
    busy = false;
  }

  $('#btnAsk').addEventListener('click', () => ask(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(input.value); } });
  $('#askQuick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ask-q]');
    if (!b) return;
    input.value = t('ask.' + b.dataset.askQ);
    ask(input.value);
  });
}

/* one-page personalized prevention plan — built from risk chips + BP log */
async function downloadPreventionPlan() {
  await ensureJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const M = 54;
  const es = getLang() === 'es';
  const s = getSettings();
  const vitals = getVitals();

  /* optional Claude coaching (online + key) — plan still builds fully offline */
  let coach = null;
  const capsNow = getCapabilities();
  if (capsNow.online && capsNow.claude) {
    try {
      coach = await preventCoach(
        Object.entries(s.risk || {}).filter(([, v]) => v).map(([k]) => k),
        vitals.slice(0, 20).map((v) => ({ ts: v.ts, sys: v.sys, dia: v.dia })),
      );
    } catch { coach = null; }
  }

  doc.setFillColor(6, 78, 59); doc.rect(0, 0, W, 86, 'F');
  doc.setFillColor(4, 120, 87); doc.rect(0, 82, W, 4, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
  doc.text('CerebroAegis', M, 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(190, 240, 220);
  doc.text(es ? 'Mi plan de prevención de derrame' : 'My stroke prevention plan', M, 60);

  let y = 118;
  doc.setTextColor(10, 20, 40); doc.setFontSize(10.5); doc.setFont('helvetica', 'normal');
  doc.text(`${es ? 'Nombre' : 'Name'}: ${s.name || '—'}    ${es ? 'Generado' : 'Generated'}: ${new Date().toLocaleDateString(es ? 'es-US' : 'en-US')}`, M, y);
  y += 26;

  const active = ['bp', 'diabetes', 'smoke', 'afib', 'prior', 'age'].filter((k) => s.risk && s.risk[k]);
  const PLAN = {
    bp: es ? ['Presión alta', 'Mídala 2 veces por semana y anótela en la app. Menos sal, más caminatas. Meta usual: por debajo de 130/80 — confírmela con su clínica.']
           : ['High blood pressure', 'Check it twice a week and log it in the app. Less salt, more walking. Usual goal: under 130/80 — confirm yours with your clinic.'],
    diabetes: es ? ['Diabetes', 'El azúcar alta daña los vasos del cerebro. Tome sus medicinas con constancia y pida una prueba A1c al menos 2 veces al año.']
                 : ['Diabetes', 'High sugar damages brain vessels. Take your medication consistently and get an A1c test at least twice a year.'],
    smoke: es ? ['Fumar', 'Dejar de fumar recorta el riesgo de derrame a la mitad en pocos años. Llame gratis al 1-800-QUIT-NOW (hay línea en español).']
              : ['Smoking', 'Quitting cuts stroke risk roughly in half within a few years. Free help: 1-800-QUIT-NOW.'],
    afib: es ? ['Fibrilación auricular', 'La FibA forma coágulos que viajan al cerebro. Si le recetaron anticoagulantes, no salte NINGUNA dosis sin hablar con su médico.']
             : ['AFib', 'AFib forms clots that travel to the brain. If you were prescribed blood thinners, never skip a dose without talking to your clinician.'],
    prior: es ? ['Derrame o AIT previo', 'Su mayor factor de riesgo. Tenga un plan BE-FAST en el refrigerador, contactos de emergencia en la app y controles médicos regulares.']
              : ['Prior stroke or TIA', 'Your single biggest risk factor. Keep the BE-FAST fridge card up, emergency contacts in the app, and regular follow-ups.'],
    age: es ? ['60+ años', 'El riesgo sube con la edad — la preparación pesa más: simulacros familiares, contactos cargados y la tarjeta del refrigerador impresa.']
            : ['Age 60+', 'Risk rises with age — preparation matters more: family practice drills, contacts saved, fridge card printed.'],
  };

  if (coach) {
    doc.setFillColor(224, 242, 254);
    const whyLines = doc.splitTextToSize(coach.why, W - 2 * M - 24);
    const stepLines = coach.steps.map((st, i) => `${i + 1}. ${st}`);
    const h = 44 + (whyLines.length + stepLines.length) * 13;
    doc.roundedRect(M - 8, y - 12, W - 2 * M + 16, h, 8, 8, 'F');
    doc.setTextColor(12, 74, 110); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
    doc.text((es ? 'Enfoque del mes (Claude): ' : "This month's focus (Claude): ") + coach.focus, M + 4, y + 4);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.setTextColor(30, 58, 76);
    doc.text(whyLines, M + 4, y + 20);
    doc.text(stepLines, M + 4, y + 24 + whyLines.length * 13);
    y += h + 12;
  }

  doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.setTextColor(10, 20, 40);
  doc.text(es ? 'Sus factores de riesgo, con pasos concretos' : 'Your risk factors, with concrete steps', M, y);
  y += 20;

  if (!active.length) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    doc.text(es ? 'Sin factores marcados en Ajustes. Marque los suyos para personalizar este plan.'
                : 'No risk factors selected in Settings. Tap yours to personalize this plan.', M, y);
    y += 24;
  }
  for (const k of active) {
    const [title, body] = PLAN[k];
    doc.setFillColor(231, 246, 240);
    const lines = doc.splitTextToSize(body, W - 2 * M - 24);
    const h = 30 + lines.length * 13;
    doc.roundedRect(M - 8, y - 12, W - 2 * M + 16, h, 8, 8, 'F');
    doc.setTextColor(6, 78, 59); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
    doc.text(title, M + 4, y + 4);
    doc.setTextColor(30, 45, 60); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text(lines, M + 4, y + 20);
    y += h + 10;
    if (y > 640) { doc.addPage(); y = 60; }
  }

  /* BP snapshot from the log */
  if (vitals.length) {
    y += 6;
    doc.setTextColor(10, 20, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text(es ? 'Presión arterial reciente (de su registro)' : 'Recent blood pressure (from your log)', M, y);
    y += 18;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    for (const v of vitals.slice(0, 5)) {
      doc.text(`${new Date(v.ts).toLocaleDateString(es ? 'es-US' : 'en-US')}   ${v.sys}/${v.dia}${v.pulse ? `   ${es ? 'pulso' : 'pulse'} ${v.pulse}` : ''}`, M, y);
      y += 15;
    }
  }

  /* universal habits */
  y += 10;
  doc.setTextColor(10, 20, 40); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(es ? 'Para todos' : 'For everyone', M, y);
  y += 18;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  const habits = es
    ? ['Camine 30 minutos casi todos los días', 'Conozca BE-FAST — haga el quiz en la app con su familia', 'Un simulacro de práctica al mes (2 minutos)', 'Las clínicas comunitarias gratuitas miden la presión — lleve este plan']
    : ['Walk 30 minutes most days', 'Know BE-FAST — take the in-app quiz with your family', 'One 2-minute practice drill a month', 'Free community clinics check blood pressure — bring this plan'];
  for (const hLine of habits) { doc.text('•  ' + hLine, M, y); y += 15; }

  doc.setFontSize(8.5); doc.setTextColor(130, 138, 160);
  doc.text(es
    ? 'Generado por CerebroAegis — educación, no consejo médico. Confirme metas y medicinas con su clínica. En emergencia: 911.'
    : 'Generated by CerebroAegis — education, not medical advice. Confirm targets and medications with your clinic. Emergency: 911.', M, 758);
  doc.save('CerebroAegis-prevention-plan.pdf');
  toast(t('prev.done'));
}

/* ───────────────────────── settings ─────────────────────── */
function applyAppearance(mode) {
  const resolve = () => mode === 'dark'
    || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = resolve() ? 'dark' : 'light';
  if (darkMq) { darkMq.onchange = null; darkMq = null; }
  if (mode === 'auto') {
    darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    darkMq.onchange = () => {
      document.documentElement.dataset.theme = darkMq.matches ? 'dark' : 'light';
    };
  }
}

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
  $('#segFr').addEventListener('click', () => switchLang('fr'));

  const swBig = $('#swBigText');
  swBig.checked = !!getSettings().bigText;
  swBig.addEventListener('change', () => {
    saveSettings({ bigText: swBig.checked });
    applyBigText(swBig.checked);
  });

  const riskChips = $('#riskChips');
  const paintRisk = () => {
    const r = getSettings().risk || {};
    $$('#riskChips .chip-opt').forEach((b) => b.classList.toggle('sel', !!r[b.dataset.risk]));
  };
  paintRisk();
  riskChips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-risk]');
    if (!b) return;
    const r = { ...(getSettings().risk || {}) };
    r[b.dataset.risk] = !r[b.dataset.risk];
    saveSettings({ risk: r });
    paintRisk();
    const n = Object.values(r).filter(Boolean).length;
    toast(n ? t('risk.n', { n }) : t('risk.none'));
  });

  const segTheme = $('#segTheme');
  const themeNow = getSettings().appearance || 'light';
  $$('#segTheme button').forEach((b) => b.classList.toggle('sel', b.dataset.theme === themeNow));
  segTheme.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    $$('#segTheme button').forEach((x) => x.classList.remove('sel'));
    b.classList.add('sel');
    saveSettings({ appearance: b.dataset.theme });
    applyAppearance(b.dataset.theme);
  });

  /* data portability — everything stays yours */
  $('#btnExportData').addEventListener('click', () => {
    const payload = {
      app: 'cerebroaegis-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: getSettings(),
      diary: getDiary(),
      screenings: getScreenings(),
      vitals: getVitals(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `CerebroAegis-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(t('set.exported'));
  });
  $('#btnImportData').addEventListener('click', () => $('#inpImportFile').click());
  $('#inpImportFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'cerebroaegis-backup' || !Array.isArray(data.diary)) throw new Error('bad');
      localStorage.setItem('ca.diary.v1', JSON.stringify(data.diary.slice(0, 500)));
      if (Array.isArray(data.screenings)) {
        localStorage.setItem('ca.screenings.v1', JSON.stringify(data.screenings.slice(0, 50)));
      }
      if (Array.isArray(data.vitals)) {
        localStorage.setItem('ca.vitals.v1', JSON.stringify(data.vitals.slice(0, 200)));
      }
      if (data.settings && typeof data.settings === 'object') {
        const { lang, voice, bigText, appearance, name, yob, conditions, meds, allergies, contacts } = data.settings;
        saveSettings({ lang, voice, bigText, appearance, name, yob, conditions, meds, allergies,
          contacts: Array.isArray(contacts) ? contacts.slice(0, 3) : [] });
      }
      toast(t('set.imported'));
      location.reload();
    } catch {
      toast(t('set.importErr'));
    }
  });

  const swVoice = $('#swVoice');
  swVoice.checked = getSettings().voice !== false;
  swVoice.addEventListener('change', () => saveSettings({ voice: swVoice.checked }));

  /* community screening mode (health fairs / clinic kiosks) */
  const swComm = $('#swCommunity');
  const commPanel = $('#commPanel');
  const paintComm = () => {
    swComm.checked = !!getSettings().community;
    commPanel.hidden = !swComm.checked;
    $('#commTallyLine').textContent = t('comm.tally', { n: getTally().length });
  };
  paintComm();
  document.addEventListener('ca:comm-changed', paintComm);
  swComm.addEventListener('change', () => {
    saveSettings({ community: swComm.checked });
    paintComm();
    toast(t(swComm.checked ? 'comm.on' : 'comm.off'), 3400);
  });
  $('#btnTallyCsv').addEventListener('click', () => {
    const rows = getTally();
    if (!rows.length) { toast(t('comm.csv.none')); return; }
    const head = 'timestamp,level,last_seen_well,face,arm,speech,balance,eyes';
    const csv = [head, ...rows.map((r) => [
      new Date(r.ts).toISOString(), r.level, r.tlkw || '',
      r.tests.face, r.tests.arm, r.tests.speech, r.tests.balance, r.tests.eyes,
    ].join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `CerebroAegis-community-tally-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(t('comm.csv.done'));
  });

  /* daily medication reminder (.ics) — adherence is stroke prevention */
  $('#btnMedReminder').addEventListener('click', () => {
    const meds = (getSettings().meds || '').trim();
    if (!meds) { toast(t('med.remind.none'), 3800); return; }
    const dt = new Date();
    dt.setDate(dt.getDate() + 1);
    dt.setHours(9, 0, 0, 0);
    buildIcsDownload({
      start: dt,
      summary: t('cal.med.t'),
      description: t('cal.med.d', { meds }),
      rrule: 'FREQ=DAILY',
      filename: 'CerebroAegis-medication-reminder.ics',
    });
    toast(t('med.remind.done'), 4200);
  });

  for (const [id, key] of [['#inpConditions', 'conditions'], ['#inpMeds', 'meds'], ['#inpAllergies', 'allergies']]) {
    const inp = $(id);
    inp.value = getSettings()[key] || '';
    inp.addEventListener('change', () => {
      saveSettings({ [key]: inp.value.trim().slice(0, 200) });
      toast(t('set.saved'));
    });
  }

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

/* ── PWA install prompt ── */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
  renderInstallCard();
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  const card = $('#installCard');
  if (card) card.hidden = true;
});

function renderInstallCard() {
  const card = $('#installCard');
  if (!card) return;
  const standalone = window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
  if (standalone) { card.hidden = true; return; }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (deferredInstall) {
    card.hidden = false;
    $('#btnInstall').hidden = false;
    $('#iosInstallHint').hidden = true;
  } else if (isIOS) {
    card.hidden = false;
    $('#btnInstall').hidden = true;
    $('#iosInstallHint').hidden = false;
  } else {
    card.hidden = true;
  }
}

/* ── "Protect a parent": the caregiver's 5-step guided setup ──
   The person most motivated to install this app is the worried family
   member. Each step deep-links to the real action; checkmarks persist. */
const FAM_KEY = 'ca.famSetup.v1';
const FAM_STEPS = [
  { key: 'step1', icon: 'i-phone' },
  { key: 'step2', icon: 'i-sms' },
  { key: 'step3', icon: 'i-info' },
  { key: 'step4', icon: 'i-pdf' },
  { key: 'step5', icon: 'i-activity' },
];

function famState() {
  try { return JSON.parse(localStorage.getItem(FAM_KEY) || '{}'); } catch { return {}; }
}

function openFamilySetup() {
  const m = openModal('');
  const render = () => {
    const st = famState();
    const doneN = FAM_STEPS.filter((s2) => st[s2.key]).length;
    m.root.innerHTML = `
      <div class="m-ic"><svg width="32" height="32"><use href="#i-users"/></svg></div>
      <h2 class="center">${escapeHtml(t('fam.t'))}</h2>
      <p class="center muted small mt8">${escapeHtml(t('fam.progress', { n: doneN }))}</p>
      ${doneN === 5 ? `<p class="center mt8" style="color:var(--ok);font-weight:800">${escapeHtml(t('fam.done'))}</p>` : ''}
      <div class="fam-steps mt16">
        ${FAM_STEPS.map((s2, i) => `
          <div class="fam-step ${st[s2.key] ? 'done' : ''}" data-fam="${s2.key}">
            <button class="fam-check" data-fam-check="${s2.key}" aria-label="Mark done">
              <svg width="17" height="17"><use href="#i-check"/></svg>
            </button>
            <div class="fam-txt">
              <b>${i + 1}. ${escapeHtml(t('fam.' + s2.key + '.t'))}</b>
              <span>${escapeHtml(t('fam.' + s2.key + '.s'))}</span>
              <button class="fam-go" data-fam-go="${s2.key}">${escapeHtml(t('fam.go'))} →</button>
            </div>
          </div>`).join('')}
      </div>
      <button class="btn btn-ghost mt16" id="famClose">${escapeHtml(t('medid.close'))}</button>`;

    m.root.querySelector('#famClose').addEventListener('click', m.close);
    m.root.querySelectorAll('[data-fam-check]').forEach((b) => b.addEventListener('click', () => {
      const st2 = famState();
      st2[b.dataset.famCheck] = !st2[b.dataset.famCheck];
      try { localStorage.setItem(FAM_KEY, JSON.stringify(st2)); } catch { /* full */ }
      render();
    }));
    m.root.querySelectorAll('[data-fam-go]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.famGo;
      const mark = () => {
        const st2 = famState();
        st2[k] = true;
        try { localStorage.setItem(FAM_KEY, JSON.stringify(st2)); } catch { /* full */ }
      };
      if (k === 'step1') { m.close(); renderInstallCard(); switchTab('home'); renderRailQr(); toast(t('inst.ios'), 5200); }
      else if (k === 'step2' || k === 'step3') { m.close(); switchTab('settings'); }
      else if (k === 'step4') { mark(); downloadFridgeCard(); render(); }
      else if (k === 'step5') { mark(); m.close(); startScreening(); $('#swPractice').checked = true; session.practice = true; }
    }));
  };
  render();
  return m;
}

/* ─────────────── first-run onboarding (3 gentle steps) ────────────
   tourMode = replay from the "see how it works" link: dismissible, and the
   last button just closes instead of re-accepting the disclaimer. */
function showDisclaimer(tourMode = false) {
  const steps = [
    `<div class="m-ic"><svg width="32" height="32"><use href="#i-logo"/></svg></div>
     <h2 class="center">${t('ob.1.t')}</h2>
     <p class="mt16 center" style="color:var(--ink-2);font-size:.97rem">${t('ob.1.s')}</p>
     <div class="ob-steps center mt16">
       <span class="ob-chip"><svg width="17" height="17"><use href="#i-face"/></svg> ${t('scr.step.face')}</span>
       <span class="ob-chip"><svg width="17" height="17"><use href="#i-arm"/></svg> ${t('scr.step.arms')}</span>
       <span class="ob-chip"><svg width="17" height="17"><use href="#i-mic"/></svg> ${t('scr.step.speech')}</span>
       <span class="ob-chip"><svg width="17" height="17"><use href="#i-balance"/></svg> ${t('scr.step.balance')}</span>
       <span class="ob-chip"><svg width="17" height="17"><use href="#i-eye"/></svg> ${t('scr.step.eyes')}</span>
     </div>
     <button class="btn btn-primary mt24" id="obNext">${t('ob.next')}</button>`,
    `<div class="m-ic"><svg width="32" height="32"><use href="#i-shield-ok"/></svg></div>
     <h2 class="center">${t('ob.2.t')}</h2>
     <div class="ob-list mt16">
       <div class="ob-row"><svg width="20" height="20"><use href="#i-check"/></svg><span>${t('ob.2.a')}</span></div>
       <div class="ob-row"><svg width="20" height="20"><use href="#i-check"/></svg><span>${t('ob.2.b')}</span></div>
       <div class="ob-row"><svg width="20" height="20"><use href="#i-check"/></svg><span>${t('ob.2.c')}</span></div>
     </div>
     <button class="btn btn-primary mt24" id="obNext">${t('ob.next')}</button>`,
    `<div class="m-ic" style="background:var(--warn-soft);color:var(--warn)"><svg width="32" height="32"><use href="#i-alert"/></svg></div>
     <h2 class="center">${t('dm.title')}</h2>
     <p class="mt16" style="color:var(--ink-2);font-size:.95rem">${t('dm.body')}</p>
     <button class="btn btn-primary mt24" id="dmAccept">${t('dm.accept')}</button>`,
  ];
  let idx = 0;
  const m = openModal('', { dismissible: tourMode });
  const render = () => {
    const dots = steps.map((_, i) =>
      `<span class="ob-dot ${i === idx ? 'on' : ''}"></span>`).join('');
    m.root.innerHTML = `${steps[idx]}<div class="ob-dots">${dots}</div>`;
    const next = m.root.querySelector('#obNext');
    if (next) next.addEventListener('click', () => { idx += 1; render(); });
    const accept = m.root.querySelector('#dmAccept');
    if (accept) {
      if (tourMode) accept.textContent = t('tour.close');
      accept.addEventListener('click', () => { if (!tourMode) acceptDisclaimer(); m.close(); });
    }
  };
  render();
}
