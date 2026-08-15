/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — One-Touch Emergency Relay
   Offline GPS fix → one-tap 911 call + prefilled SMS carrying the
   clinical risk profile and coordinates to EMS / family contacts.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang } from './i18n.js';
import { $, toast, svgIcon } from './ui.js';
import { getSettings } from './store.js';
import { shortSummary } from './risk.js';

let lastFix = null; // {lat, lon, accuracy, ts}

export function getLastFix() { return lastFix; }

export function acquireGps({ onFix, onError } = {}) {
  const coordsEl = $('#emCoords');
  if (!('geolocation' in navigator)) {
    coordsEl.textContent = t('em.loc.fail');
    onError && onError();
    return;
  }
  coordsEl.textContent = t('em.loc.wait');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      lastFix = {
        lat: +pos.coords.latitude.toFixed(6),
        lon: +pos.coords.longitude.toFixed(6),
        accuracy: Math.round(pos.coords.accuracy),
        ts: Date.now(),
      };
      coordsEl.textContent =
        `${lastFix.lat}, ${lastFix.lon}  (±${lastFix.accuracy} m)`;
      onFix && onFix(lastFix);
    },
    () => {
      coordsEl.textContent = t('em.loc.fail');
      onError && onError();
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
  );
}

function mapsLink(fix) {
  return fix ? `https://maps.google.com/?q=${fix.lat},${fix.lon}` : '';
}

export function buildSmsBody(results, tlkwLabel) {
  const fix = lastFix;
  return t('em.sms.body', {
    results: results ? shortSummary(results, getLang()) : '—',
    tlkw: tlkwLabel || '—',
    loc: fix ? `${fix.lat}, ${fix.lon}` : '—',
    map: fix ? mapsLink(fix) : '',
  }).replace(/\s+/g, ' ').trim();
}

/* sms: URI — iOS uses "&body", Android uses "?body" */
export function smsHref(phone, body) {
  const enc = encodeURIComponent(body);
  const num = (phone || '').replace(/[^\d+]/g, '');
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return isIOS ? `sms:${num}&body=${enc}` : `sms:${num}?body=${enc}`;
}

/* WhatsApp deep link — the alert channel many families actually check.
   wa.me wants an international number with no "+"; bare 10-digit numbers
   are treated as US/CA. */
export function whatsappHref(phone, body) {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = '1' + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

/* Render one-tap SMS + WhatsApp buttons for each saved contact */
export function renderSmsButtons(results, tlkwLabel) {
  const host = $('#emSmsButtons');
  host.innerHTML = '';
  const { contacts } = getSettings();

  if (!contacts.length) {
    const note = document.createElement('div');
    note.className = 'em-card';
    note.innerHTML = `<p style="font-size:.95rem">${t('em.sms.none')}</p>`;
    host.appendChild(note);
    return;
  }

  const body = buildSmsBody(results, tlkwLabel);
  for (const c of contacts) {
    const row = document.createElement('div');
    row.className = 'em-alert-row';

    const a = document.createElement('a');
    a.className = 'btn btn-sms grow-alert';
    a.href = smsHref(c.phone, body);
    a.appendChild(svgIcon('i-sms'));
    const span = document.createElement('span');
    span.textContent = t('em.sms.contact', { name: c.name });
    a.appendChild(span);

    const w = document.createElement('a');
    w.className = 'btn btn-sms wa-btn';
    w.href = whatsappHref(c.phone, body);
    w.target = '_blank';
    w.rel = 'noopener';
    w.setAttribute('aria-label', 'WhatsApp ' + c.name);
    w.appendChild(svgIcon('i-wa'));
    const wl = document.createElement('span');
    wl.textContent = 'WhatsApp';
    w.appendChild(wl);

    row.append(a, w);
    host.appendChild(row);
  }
}

/* ── the 911 script: the exact words to say, assembled from real data ──
   Panic erases language. EMS needs four things: location, what's wrong,
   time last known well, and the door. We pre-write it and can read it out. */
export function build911Script(results, tlkwLabel, clockText) {
  const fix = lastFix;
  const parts = [t('script.l1')];
  if (fix) parts.push(t('script.loc', { loc: `${fix.lat}, ${fix.lon}` }));
  if (results) parts.push(t('script.screen', { summary: shortSummary(results, getLang()) }));
  if (tlkwLabel && tlkwLabel !== '—') {
    parts.push(t('script.tlkw', { tlkw: tlkwLabel + (clockText ? ` (${clockText})` : '') }));
  }
  parts.push(t('script.door'));
  return parts.join(' ');
}

export function render911Script(results, tlkwLabel, clockText) {
  const box = $('#emScriptText');
  if (!box) return;
  box.textContent = build911Script(results, tlkwLabel, clockText);
}

/* ── attention alarm: loud siren sweep + screen strobe + vibration ──
   For someone alone and weakening: attracts neighbors/passers-by. */
let alarmCtx = null, alarmNodes = null, alarmVib = null;

export function alarmActive() { return !!alarmNodes; }

export function toggleAlarm() {
  if (alarmNodes) { stopAlarm(); return false; }
  try {
    alarmCtx = alarmCtx || new (window.AudioContext || window.webkitAudioContext)();
    alarmCtx.resume && alarmCtx.resume();
    const osc = alarmCtx.createOscillator();
    const gain = alarmCtx.createGain();
    const lfo = alarmCtx.createOscillator();
    const lfoGain = alarmCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = 1050;      /* center pitch */
    lfo.type = 'triangle';
    lfo.frequency.value = 3.2;       /* sweep rate */
    lfoGain.gain.value = 420;        /* sweep depth → 630–1470 Hz */
    lfo.connect(lfoGain).connect(osc.frequency);
    gain.gain.value = 0.6;
    osc.connect(gain).connect(alarmCtx.destination);
    osc.start(); lfo.start();
    alarmNodes = { osc, lfo, gain };
  } catch { alarmNodes = null; return false; }
  document.getElementById('view-emergency').classList.add('strobing');
  alarmVib = setInterval(() => { try { navigator.vibrate && navigator.vibrate([420, 140]); } catch {} }, 600);
  return true;
}

export function stopAlarm() {
  if (alarmNodes) {
    try { alarmNodes.osc.stop(); alarmNodes.lfo.stop(); } catch { /* already stopped */ }
    alarmNodes = null;
  }
  clearInterval(alarmVib); alarmVib = null;
  try { navigator.vibrate && navigator.vibrate(0); } catch {}
  const v = document.getElementById('view-emergency');
  v && v.classList.remove('strobing');
}

export function wireEmergencyStatic() {
  $('#btnCopyCoords').addEventListener('click', async () => {
    const fix = lastFix;
    const text = fix
      ? `${fix.lat}, ${fix.lon} ${mapsLink(fix)}`
      : $('#emCoords').textContent;
    try {
      await navigator.clipboard.writeText(text);
      toast(t('em.copied'));
    } catch {
      /* clipboard blocked — show the text for manual copy */
      toast(text);
    }
  });
  $('#btnRefreshGps').addEventListener('click', () => acquireGps({}));
}
