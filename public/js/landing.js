/* CerebroAegis — landing page behavior: i18n + scroll reveals */
import { initLang, setLang, getLang, t, applyI18n } from './i18n.js';
import { getSettings, saveSettings } from './store.js';

initLang(getSettings().lang);

function syncLangLabel() {
  const el = document.getElementById('langLabel');
  if (el) el.textContent = getLang() === 'en' ? 'ES' : 'EN';
}

document.addEventListener('DOMContentLoaded', () => {
  applyI18n();
  syncLangLabel();

  document.getElementById('langBtn').addEventListener('click', () => {
    const next = getLang() === 'en' ? 'es' : 'en';
    saveSettings({ lang: next });
    setLang(next);
    syncLangLabel();
  });

  /* scroll-triggered reveals (respects prefers-reduced-motion via CSS) */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }
  }, { threshold: 0.14 });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));

  renderHeroQr();
  initReviews();
});

/* ── real reviews: fetch approved, submit new (moderated server-side) ── */
async function initReviews() {
  const grid = document.getElementById('revGrid');
  const empty = document.getElementById('revEmpty');
  if (!grid) return;
  try {
    const res = await fetch('/api/reviews');
    const data = await res.json();
    const list = (data.reviews || []);
    if (list.length) {
      grid.hidden = false;
      empty.hidden = true;
      grid.innerHTML = list.map((r) => `
        <div class="rev-card rv in">
          <div class="stars" aria-label="${r.rating}/5">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
          <p>“${escapeText(r.text)}”</p>
          <div class="who">${escapeText(r.name) || t('ld.rev.anon')}${r.location ? ' · ' + escapeText(r.location) : ''}</div>
        </div>`).join('');
    }
  } catch { /* offline — leave empty state */ }

  const openBtn = document.getElementById('revOpenBtn');
  const form = document.getElementById('revForm');
  let rating = 5;
  const stars = document.getElementById('revStars');
  const paintStars = () => stars.querySelectorAll('button').forEach((b) =>
    b.classList.toggle('on', Number(b.dataset.star) <= rating));
  paintStars();
  stars.addEventListener('click', (e) => {
    const b = e.target.closest('[data-star]');
    if (!b) return;
    rating = Number(b.dataset.star);
    paintStars();
  });
  openBtn.addEventListener('click', () => { form.hidden = false; openBtn.hidden = true; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const note = document.getElementById('revNote');
    const text = document.getElementById('revText').value.trim();
    if (text.length < 10) {
      note.hidden = false; note.classList.add('err'); note.textContent = t('ld.rev.err');
      return;
    }
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('revName').value,
          location: document.getElementById('revLoc').value,
          rating, text, lang: getLang(),
        }),
      });
      if (!res.ok) throw new Error('bad');
      note.hidden = false; note.classList.remove('err'); note.textContent = t('ld.rev.thanks');
      form.querySelectorAll('input, textarea, button[type="submit"]').forEach((el) => { el.disabled = true; });
    } catch {
      note.hidden = false; note.classList.add('err'); note.textContent = t('au.err.net');
    }
  });
}

function escapeText(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/* "Try it on your phone" QR — uses the server-detected LAN address when the
   page is opened on localhost, or the real domain once deployed */
async function renderHeroQr() {
  const wrap = document.getElementById('heroQr');
  const box = document.getElementById('heroQrBox');
  if (!wrap || !box || typeof window.qrcode !== 'function') return;
  let base = location.origin;
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (isLocal) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch('/api/health', { signal: ctrl.signal });
      clearTimeout(timer);
      const data = await res.json();
      base = data.networkUrl || null;
    } catch { base = null; }
  }
  if (!base) return; /* no LAN address to offer — keep the chip hidden */
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(base);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    wrap.hidden = false;
  } catch { /* keep hidden */ }
}
