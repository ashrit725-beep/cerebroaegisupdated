/* CerebroAegis — landing page behavior: i18n + scroll reveals */
import { initLang, setLang, getLang, applyI18n } from './i18n.js';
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
});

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
