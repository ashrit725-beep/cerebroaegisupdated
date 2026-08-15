/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Tap-to-Speak Communication Board
   Sudden aphasia and dysarthria steal speech while understanding is
   often intact. Twelve giant tiles say the essentials out loud
   (speechSynthesis, fully on-device) and show them in huge letters
   for the person to point at. Works offline, both languages.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang, locale } from './i18n.js';
import { $, openModal, vibrate } from './ui.js';
import { getSettings } from './store.js';

/* tile key → i18n key ('board.p.*'); tone: 'urgent' tiles render red */
const TILES = [
  { key: 'stroke', urgent: true },
  { key: 'call911', urgent: true },
  { key: 'understand' },
  { key: 'cantspeak' },
  { key: 'family', urgent: true },
  { key: 'pain' },
  { key: 'dizzy' },
  { key: 'help' },
  { key: 'yes' },
  { key: 'no' },
  { key: 'meds' },
  { key: 'thanks' },
];

function speakLoud(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale();
    u.rate = 0.92;
    u.volume = 1;
    window.speechSynthesis.speak(u);
  } catch { /* non-fatal */ }
}

export function openCommsBoard() {
  const tiles = TILES.map((tile) => `
    <button class="board-tile ${tile.urgent ? 'urgent' : ''}" data-say="${tile.key}">
      ${t('board.p.' + tile.key)}
    </button>`).join('');

  const m = openModal(`
    <div class="board">
      <h2 class="center">${t('board.title')}</h2>
      <p class="center muted small mt8">${t('board.sub')}</p>
      <div class="board-grid mt16">${tiles}</div>
      <div class="board-big" id="boardBig" hidden>
        <p id="boardBigText"></p>
        <button class="btn btn-secondary" id="boardBigBack">${t('board.back')}</button>
      </div>
      <button class="btn btn-ghost mt16" id="boardClose">${t('medid.close')}</button>
    </div>`);

  const big = m.root.querySelector('#boardBig');
  const bigText = m.root.querySelector('#boardBigText');

  m.root.querySelector('.board-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (!b) return;
    let phrase = t('board.p.' + b.dataset.say);
    /* personalize the family tile with the saved contact's name */
    if (b.dataset.say === 'family') {
      const c = (getSettings().contacts || [])[0];
      if (c) phrase = t('board.p.family.named', { name: c.name });
    }
    vibrate(40);
    bigText.textContent = phrase;
    big.hidden = false;
    m.root.querySelector('.board-grid').hidden = true;
    speakLoud(phrase);
  });

  m.root.querySelector('#boardBigBack').addEventListener('click', () => {
    big.hidden = true;
    m.root.querySelector('.board-grid').hidden = false;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { /* ok */ }
  });
  m.root.querySelector('#boardClose').addEventListener('click', () => {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { /* ok */ }
    m.close();
  });
  return m;
}
