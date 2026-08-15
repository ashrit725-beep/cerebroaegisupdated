/* CerebroAegis — client for the CerebroAegis server AI endpoints.
   All endpoints degrade gracefully: if the server or keys are missing,
   callers fall back to fully on-device analysis. */

const TIMEOUTS = { health: 5000, transcribe: 45000, summary: 40000 };

let capabilities = { online: false, whisper: false, claude: false, localModel: false };
let networkUrl = null;
let listeners = new Set();

/* LAN address the server detected (e.g. http://192.168.1.20:3000) — lets the
   desktop UI show a "scan to open on your phone" QR code */
export function getNetworkUrl() { return networkUrl; }

export function onCapabilityChange(fn) { listeners.add(fn); fn(capabilities); }
function emit() { listeners.forEach((fn) => fn(capabilities)); }

async function fetchT(url, opts = {}, ms = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally { clearTimeout(timer); }
}

export function getCapabilities() { return capabilities; }

export async function refreshHealth() {
  try {
    const res = await fetchT('/api/health', {}, TIMEOUTS.health);
    if (!res.ok) throw new Error('bad status');
    const data = await res.json();
    capabilities = { online: true, whisper: !!data.whisper, claude: !!data.claude, localModel: data.localModel === true };
    networkUrl = data.networkUrl || null;
  } catch {
    capabilities = { online: false, whisper: false, claude: false, localModel: false };
  }
  emit();
  return capabilities;
}

/* Wire browser online/offline events */
export function watchConnectivity() {
  window.addEventListener('online', refreshHealth);
  window.addEventListener('offline', refreshHealth);
  refreshHealth();
}

/* ── Whisper transcription (OpenAI, proxied server-side) ── */
export async function transcribe(blob, mimeType) {
  const res = await fetchT('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': mimeType || 'application/octet-stream' },
    body: blob,
  }, TIMEOUTS.transcribe);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `transcribe failed (${res.status})`);
  }
  return res.json(); // { text, duration, language, segments:[{start,end,text,avg_logprob,no_speech_prob}] }
}

/* ── Claude: interpret screening results (bilingual) ── */
export async function interpretScreening(payload) {
  const res = await fetchT('/api/interpret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, TIMEOUTS.summary);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `interpret failed (${res.status})`);
  }
  return res.json(); // { en:{headline,explanation,advice}, es:{...} }
}

/* ── Accounts & diary cloud backup (optional) ── */
let currentUser = null;
export function getUser() { return currentUser; }

export async function authMe() {
  try {
    const res = await fetchT('/api/auth/me', { credentials: 'same-origin' }, 6000);
    if (!res.ok) { currentUser = null; return null; }
    const data = await res.json();
    currentUser = data.user || null;
    return currentUser;
  } catch { currentUser = null; return null; }
}

export async function authLogout() {
  try {
    await fetchT('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }, 6000);
  } finally { currentUser = null; }
}

export async function diaryPull() {
  const res = await fetchT('/api/diary', { credentials: 'same-origin' }, 10000);
  if (!res.ok) throw new Error('pull failed');
  return (await res.json()).entries || [];
}

export async function diaryPush(entries) {
  const res = await fetchT('/api/diary', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entries }),
  }, 12000);
  if (!res.ok) throw new Error('push failed');
  return res.json();
}

/* fire-and-forget backup used after diary edits */
export function diaryPushSilent(entries) {
  if (!currentUser) return;
  diaryPush(entries).then(() => {
    try { localStorage.setItem('ca.lastSync.v1', String(Date.now())); } catch { /* ignore */ }
  }).catch(() => { /* offline — will sync next time */ });
}

/* ── Claude: spoken episode description → structured fields ── */
export async function extractEpisode(text) {
  const res = await fetchT('/api/extract-episode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  }, 30000);
  if (!res.ok) throw new Error('extract failed');
  return res.json();
}

/* ── Claude: guarded stroke-education Q&A ── */
export async function askStroke(question) {
  const res = await fetchT('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, lang: document.documentElement.lang || 'en' }),
  }, 30000);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `ask failed (${res.status})`);
  }
  return res.json(); // { answer }
}

/* ── Claude: BP trend insights (descriptive only) ── */
export async function bpInsights(readings) {
  const res = await fetchT('/api/bp-insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ readings, lang: document.documentElement.lang || 'en' }),
  }, 30000);
  if (!res.ok) throw new Error('bp-insights failed');
  return res.json(); // { insights:[], encouragement }
}

/* ── Claude: monthly prevention focus for the plan PDF ── */
export async function preventCoach(riskFactors, readings) {
  const res = await fetchT('/api/prevent-coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ riskFactors, readings, lang: document.documentElement.lang || 'en' }),
  }, 30000);
  if (!res.ok) throw new Error('prevent-coach failed');
  return res.json(); // { focus, why, steps:[] }
}

/* ── Claude: TIA diary narrative for clinician PDF ── */
export async function tiaReport(payload) {
  const res = await fetchT('/api/tia-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, TIMEOUTS.summary);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `tia-report failed (${res.status})`);
  }
  return res.json(); // { narrative_en, narrative_es, patterns:[] }
}

/* ── Anonymous screenings counter ──
   One global number, nothing else. Never blocks the UI, never throws.
   Offline screenings queue locally and flush on the next online boot. */
const CNT_Q = 'ca.cnt.queue';
const qGet = () => { try { return Number(localStorage.getItem(CNT_Q)) || 0; } catch { return 0; } };
const qSet = (n) => { try { n > 0 ? localStorage.setItem(CNT_Q, String(Math.min(9, n))) : localStorage.removeItem(CNT_Q); } catch { /* private mode */ } };

async function pingCounter(count) {
  const res = await fetch('/api/screening-done', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count }),
  });
  return res.ok; // 429 → server did not count; caller re-queues
}

export async function reportScreeningDone() {
  const queued = Math.min(2, qGet());
  try {
    if (await pingCounter(1 + queued)) { if (queued) qSet(qGet() - queued); return; }
    throw new Error('not counted');
  } catch {
    qSet(qGet() + 1); // count this one later instead
  }
}

export async function flushScreeningQueue() {
  const q = qGet();
  if (!q || !navigator.onLine) return;
  try {
    if (await pingCounter(Math.min(3, q))) qSet(0);
  } catch { /* stay queued */ }
}
