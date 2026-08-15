/* CerebroAegis — persistent local store (privacy-first: data never leaves the device
   unless the user explicitly triggers an AI summary or SMS). */

const K = {
  settings: 'ca.settings.v1',
  diary: 'ca.diary.v1',
  disclaimer: 'ca.disclaimer.v1',
  lastScreen: 'ca.lastScreen.v1',
  screenings: 'ca.screenings.v1',
  vitals: 'ca.vitals.v1',
};

const DEFAULT_SETTINGS = {
  lang: null,          // null = auto-detect
  voice: true,
  bigText: false,
  name: '',
  yob: '',
  conditions: '',
  meds: '',
  allergies: '',
  risk: { age: false, bp: false, diabetes: false, prior: false, smoke: false, afib: false },
  contacts: [],        // [{name, phone}]
  emNumber: '911',     // local emergency number: 911 Americas · 112 EU/GSM · 999 UK · 000 AU
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch { return fallback; }
}

function write(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage full/blocked */ }
}

/* ── settings ── */
let settings = { ...DEFAULT_SETTINGS, ...read(K.settings, {}) };

export function getSettings() { return settings; }

export function saveSettings(patch) {
  settings = { ...settings, ...patch };
  write(K.settings, settings);
  return settings;
}

/* ── diary ── */
export function getDiary() {
  const list = read(K.diary, []);
  return Array.isArray(list) ? list : [];
}

export function addDiaryEntry(entry) {
  const list = getDiary();
  list.unshift({ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...entry });
  write(K.diary, list);
  return list;
}

export function updateDiaryEntry(id, patch) {
  const list = getDiary().map((e) => (e.id === id ? { ...e, ...patch, id } : e));
  write(K.diary, list);
  return list;
}

export function deleteDiaryEntry(id) {
  const list = getDiary().filter((e) => e.id !== id);
  write(K.diary, list);
  return list;
}

/* merge server backup with local entries (union by id, newest first) */
export function mergeDiary(serverEntries) {
  const local = getDiary();
  const seen = new Set(local.map((e) => e.id));
  const merged = [...local];
  for (const e of serverEntries || []) {
    if (e && e.id && !seen.has(e.id)) { merged.push(e); seen.add(e.id); }
  }
  merged.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  write(K.diary, merged);
  return merged;
}

/* ── disclaimer ── */
export function disclaimerAccepted() { return read(K.disclaimer, false) === true; }
export function acceptDisclaimer() { write(K.disclaimer, true); }

/* ── last screening (for reference / PDF) ── */
export function saveLastScreening(data) { write(K.lastScreen, data); }
export function getLastScreening() { return read(K.lastScreen, null); }

/* ── screening history (every completed screening, capped at 50) ── */
export function getScreenings() {
  const list = read(K.screenings, []);
  return Array.isArray(list) ? list : [];
}

export function addScreeningRecord(rec) {
  const list = getScreenings();
  list.unshift(rec);
  write(K.screenings, list.slice(0, 50));
  return list;
}

/* ── blood-pressure & pulse log (hypertension = #1 modifiable stroke risk) ── */
export function getVitals() {
  const list = read(K.vitals, []);
  return Array.isArray(list) ? list : [];
}

export function addVital({ sys, dia, pulse }) {
  const list = getVitals();
  list.unshift({
    id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ts: Date.now(),
    sys: Math.round(sys),
    dia: Math.round(dia),
    pulse: pulse ? Math.round(pulse) : null,
  });
  write(K.vitals, list.slice(0, 200));
  return list;
}

export function deleteVital(id) {
  const list = getVitals().filter((v) => v.id !== id);
  write(K.vitals, list);
  return list;
}

/* ── anonymous community-screening tally (health fairs / clinic kiosks) ──
   No names, no PII: timestamp, verdict level, per-test statuses only. */
const K_TALLY = 'ca.tally.v1';

export function getTally() {
  try {
    const list = JSON.parse(localStorage.getItem(K_TALLY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

export function addTallyRecord(rec) {
  const list = getTally();
  list.unshift(rec);
  try { localStorage.setItem(K_TALLY, JSON.stringify(list.slice(0, 500))); } catch { /* full */ }
  return list;
}

/* AHA-style categories. ≥180/120 = hypertensive crisis → urgent banner. */
export function bpCategory(sys, dia) {
  if (sys >= 180 || dia >= 120) return 'crisis';
  if (sys >= 140 || dia >= 90) return 'high2';
  if (sys >= 130 || dia >= 80) return 'high1';
  if (sys >= 120) return 'elevated';
  return 'normal';
}
