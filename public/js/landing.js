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
  initLiveStat();

  document.getElementById('langBtn').addEventListener('click', () => {
    const next = getLang() === 'en' ? 'es' : 'en';
    saveSettings({ lang: next });
    setLang(next);
    syncLangLabel();
  });

  /* scroll-triggered reveals with per-row stagger (reduced-motion safe via CSS) */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }
  }, { threshold: 0.14 });
  document.querySelectorAll('.bento, .steps, .bf-row, .shots-row, .road-grid, .founders, .faq-list').forEach((grid) => {
    [...grid.children].forEach((el, i) => { el.style.transitionDelay = `${Math.min(i * 70, 420)}ms`; });
  });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));

  /* thin scroll-progress bar */
  const prog = document.createElement('div');
  prog.className = 'scroll-progress';
  document.body.appendChild(prog);
  const paintProg = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    prog.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
  };
  window.addEventListener('scroll', paintProg, { passive: true });
  paintProg();

  /* stat numerals count up the first time they scroll into view */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const statIo = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      statIo.unobserve(e.target);
      const b = e.target;
      const final = b.textContent;
      const m = final.match(/^([$]?)(\d+(?:\.\d+)?)(.*)$/);
      if (!m || reduce) continue;
      const [, pre, numStr, suf] = m;
      const target = parseFloat(numStr);
      const dec = numStr.includes('.') ? 1 : 0;
      const t0 = performance.now();
      const DUR = 900;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / DUR);
        const eased = 1 - Math.pow(1 - p, 3);
        b.textContent = pre + (target * eased).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(tick);
        else b.textContent = final;
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('.stat-l b:not(#statLiveNum)').forEach((b) => statIo.observe(b));

  /* gentle pointer parallax on the hero phone (desktop, fine pointers only) */
  const phone = document.querySelector('.phone');
  if (phone && matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) {
    const hero = document.querySelector('.hero');
    let raf = null;
    hero.addEventListener('mousemove', (ev) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const r = hero.getBoundingClientRect();
        const dx = (ev.clientX - r.left) / r.width - 0.5;
        const dy = (ev.clientY - r.top) / r.height - 0.5;
        phone.style.setProperty('--px', (dx * 7).toFixed(2) + 'deg');
        phone.style.setProperty('--py', (dy * -5).toFixed(2) + 'deg');
      });
    });
    hero.addEventListener('mouseleave', () => {
      phone.style.setProperty('--px', '0deg');
      phone.style.setProperty('--py', '0deg');
    });
  }

  renderHeroQr();
  initReviews();

  /* sticky CTA appears once the hero's own buttons scroll away */
  const sticky = document.getElementById('stickyCta');
  if (sticky) {
    let shown = false;
    const onScroll = () => {
      const show = window.scrollY > 640;
      if (show !== shown) { shown = show; sticky.hidden = !show; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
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

/* ── Live anonymous screenings counter ──
   Shows the real global count once it clears a small floor; the number is
   never invented and never shown before it exists. */
async function initLiveStat() {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch('/api/stats', { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return;
    const { screenings } = await res.json();
    if (Number.isInteger(screenings) && screenings >= 100) {
      const el = document.getElementById('statLiveNum');
      el.textContent = screenings.toLocaleString(getLang() === 'es' ? 'es-US' : 'en-US');
      document.getElementById('statLive').hidden = false;
    }
  } catch { /* offline / server down — tile stays hidden */ }
}
