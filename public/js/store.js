/* CerebroAegis — persistent local store (privacy-first: data never leaves the device
   unless the user explicitly triggers an AI summary or SMS). */

const K = {
  settings: 'ca.settings.v1',
  diary: 'ca.diary.v1',
  disclaimer: 'ca.disclaimer.v1',
  lastScreen: 'ca.lastScreen.v1',
};

const DEFAULT_SETTINGS = {
  lang: null,          // null = auto-detect
  voice: true,
  bigText: false,
  name: '',
  yob: '',
  contacts: [],        // [{name, phone}]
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
