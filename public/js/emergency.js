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

/* Render one-tap SMS buttons for each saved contact */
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
    const a = document.createElement('a');
    a.className = 'btn btn-sms';
    a.style.marginTop = '12px';
    a.href = smsHref(c.phone, body);
    a.appendChild(svgIcon('i-sms'));
    const span = document.createElement('span');
    span.textContent = t('em.sms.contact', { name: c.name });
    a.appendChild(span);
    host.appendChild(a);
  }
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
