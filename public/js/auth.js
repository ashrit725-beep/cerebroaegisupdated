/* CerebroAegis — auth page: real signup/login against the server */
import { initLang, setLang, getLang, t, applyI18n } from './i18n.js';
import { getSettings, saveSettings } from './store.js';

initLang(getSettings().lang);

let mode = new URLSearchParams(location.search).get('mode') === 'signup' ? 'up' : 'in';

const $ = (s) => document.querySelector(s);

function render() {
  $('#tabIn').classList.toggle('sel', mode === 'in');
  $('#tabUp').classList.toggle('sel', mode === 'up');
  $('#fieldName').hidden = mode === 'in';
  $('#authTitle').setAttribute('data-i18n', mode === 'in' ? 'au.t.in' : 'au.t.up');
  $('#authSub').setAttribute('data-i18n', mode === 'in' ? 'au.s.in' : 'au.s.up');
  $('#authSubmitLabel').setAttribute('data-i18n', mode === 'in' ? 'au.go.in' : 'au.go.up');
  $('#altText').setAttribute('data-i18n', mode === 'in' ? 'au.alt.in' : 'au.alt.up');
  $('#altLink').setAttribute('data-i18n', mode === 'in' ? 'au.alt.in.a' : 'au.alt.up.a');
  $('#inPass').setAttribute('autocomplete', mode === 'in' ? 'current-password' : 'new-password');
  hideErr();
  applyI18n();
  $('#langLabel').textContent = getLang() === 'en' ? 'ES' : 'EN';
}

function showErr(msg) {
  $('#authErrText').textContent = msg;
  $('#authErr').hidden = false;
}
function hideErr() { $('#authErr').hidden = true; }

function setLoading(on) {
  $('#authSubmit').disabled = on;
  $('#authSpin').hidden = !on;
}

async function submit(e) {
  e.preventDefault();
  hideErr();
  const email = $('#inEmail').value.trim().toLowerCase();
  const password = $('#inPass').value;
  const name = $('#inName').value.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showErr(t('au.err.email'));
  if (password.length < 8) return showErr(t('au.err.pass'));
  if (mode === 'up' && !name) return showErr(t('au.err.name'));

  setLoading(true);
  try {
    const res = await fetch(`/api/auth/${mode === 'in' ? 'login' : 'signup'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(mode === 'in' ? { email, password } : { name, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { showErr(data.error || `Error ${res.status}`); setLoading(false); return; }
    /* store profile name locally for the clinician PDF */
    if (data.user && data.user.name && !getSettings().name) saveSettings({ name: data.user.name });
    location.href = '/app';
  } catch {
    showErr(t('au.err.net'));
    setLoading(false);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  render();
  $('#tabIn').addEventListener('click', () => { mode = 'in'; render(); });
  $('#tabUp').addEventListener('click', () => { mode = 'up'; render(); });
  $('#altLink').addEventListener('click', (e) => { e.preventDefault(); mode = mode === 'in' ? 'up' : 'in'; render(); });
  $('#authForm').addEventListener('submit', submit);
  $('#eyeBtn').addEventListener('click', () => {
    const inp = $('#inPass');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('#eyeIcon').setAttribute('href', show ? '#i-eye-off' : '#i-eye');
  });
  $('#langBtn').addEventListener('click', () => {
    const next = getLang() === 'en' ? 'es' : 'en';
    saveSettings({ lang: next });
    setLang(next);
    render();
  });
});
