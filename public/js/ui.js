/* CerebroAegis — small UI toolkit: toasts, sheets, modals, speech cues */

import { t, getLang, locale } from './i18n.js';
import { getSettings } from './store.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ── toast ── */
let toastTimer = null;
export function toast(msg, ms = 2600) {
  const host = $('#toastHost');
  host.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = msg;
  host.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.remove(); }, ms);
}

/* ── bottom sheet ── */
export function openSheet(innerHTML) {
  const host = $('#sheetHost');
  host.innerHTML = `
    <div class="sheet-back" data-close></div>
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="grab"></div>
      ${innerHTML}
    </div>`;
  const close = () => { host.innerHTML = ''; };
  host.querySelector('[data-close]').addEventListener('click', close);
  return { root: host.querySelector('.sheet'), close };
}

/* ── modal ── */
export function openModal(innerHTML, { dismissible = true } = {}) {
  const host = $('#modalHost');
  host.innerHTML = `
    <div class="modal-back">
      <div class="modal" role="dialog" aria-modal="true">${innerHTML}</div>
    </div>`;
  const close = () => { host.innerHTML = ''; };
  if (dismissible) {
    host.querySelector('.modal-back').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) close();
    });
  }
  return { root: host.querySelector('.modal'), close };
}

/* ── voice cues (Web Speech Synthesis — fully on-device on most platforms) ── */
export function speak(text) {
  try {
    if (!getSettings().voice) return;
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale();
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch { /* non-fatal */ }
}

/* explicit user tap → always speak, regardless of the voice-guidance setting */
export function speakForce(text) {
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

export function vibrate(pattern) {
  try { navigator.vibrate && navigator.vibrate(pattern); } catch { /* non-fatal */ }
}

/* ── tiny DOM helper ── */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

export function svgIcon(id, size = 24) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#${id}`);
  svg.appendChild(use);
  return svg;
}

/* status badge helper for results */
export function badgeFor(status) {
  return `<span class="badge ${status}">${t('res.b.' + status)}</span>`;
}
