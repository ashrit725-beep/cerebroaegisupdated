/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — real account system (optional; powers TIA-diary
   cloud backup). Design principles:
   · Screening NEVER requires an account.
   · bcrypt password hashing, HMAC-signed httpOnly session cookies.
   · Zero external services: a JSON file store with atomic writes —
     right-sized for a zero-cost nonprofit deployment. Swap for a
     database by reimplementing load/persist only.
   ═══════════════════════════════════════════════════════════════ */

import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const COOKIE = 'ca_sess';
const SESSION_DAYS = 30;
const MAX_DIARY = 500;

export function registerAuth(app, ROOT) {
  const DATA_DIR = path.join(ROOT, 'data');
  const DB_FILE = path.join(DATA_DIR, 'users.json');
  const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
  fs.mkdirSync(DATA_DIR, { recursive: true });

  /* session secret: env override, else generated once and persisted */
  let SECRET = (process.env.SESSION_SECRET || '').trim();
  if (!SECRET) {
    try { SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim(); } catch { /* first boot */ }
    if (!SECRET) {
      SECRET = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(SECRET_FILE, SECRET, { mode: 0o600 });
    }
  }

  /* ── store ── */
  let db = { users: [] };
  try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { /* fresh install */ }
  if (!Array.isArray(db.users)) db = { users: [] };

  let writing = Promise.resolve();
  function persist() {
    /* serialize writes; atomic tmp+rename so a crash never corrupts the store */
    writing = writing.then(() => new Promise((resolve) => {
      const tmp = DB_FILE + '.tmp';
      fs.writeFile(tmp, JSON.stringify(db, null, 2), (err) => {
        if (!err) fs.rename(tmp, DB_FILE, () => resolve());
        else resolve();
      });
    }));
    return writing;
  }

  const findUser = (email) => db.users.find((u) => u.email === email);
  const findById = (id) => db.users.find((u) => u.id === id);
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

  /* ── sessions ── */
  const sign = (payload) =>
    crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');

  function setSession(res, req, userId) {
    const exp = Date.now() + SESSION_DAYS * 24 * 3600e3;
    const payload = `${userId}.${exp}`;
    const token = `${payload}.${sign(payload)}`;
    const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie',
      `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`);
  }

  function clearSession(res) {
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  }

  function readSession(req) {
    const raw = req.headers.cookie || '';
    const m = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
    if (!m) return null;
    const parts = m[1].split('.');
    if (parts.length !== 3) return null;
    const [uid, exp, sig] = parts;
    const payload = `${uid}.${exp}`;
    try {
      if (!crypto.timingSafeEqual(Buffer.from(sign(payload)), Buffer.from(sig))) return null;
    } catch { return null; }
    if (Number(exp) < Date.now()) return null;
    return findById(uid) || null;
  }

  const requireAuth = (req, res, next) => {
    const user = readSession(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    req.user = user;
    next();
  };

  /* ── stricter limiter for credential endpoints (10/min/IP) ── */
  const authHits = new Map();
  const authLimit = (req, res, next) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const list = (authHits.get(key) || []).filter((x) => now - x < 60_000);
    if (list.length >= 10) return res.status(429).json({ error: 'Too many attempts — wait a minute.' });
    list.push(now);
    authHits.set(key, list);
    next();
  };

  const validEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;

  /* ── endpoints ── */
  app.post('/api/auth/signup', authLimit, async (req, res) => {
    const { name, email, password } = req.body || {};
    const mail = String(email || '').trim().toLowerCase();
    if (!validEmail(mail)) return res.status(400).json({ error: 'Invalid email address.' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be 8–128 characters.' });
    }
    if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ error: 'Name is required.' });
    if (findUser(mail)) return res.status(409).json({ error: 'An account with this email already exists — sign in instead.' });

    const user = {
      id: 'u_' + crypto.randomBytes(9).toString('base64url'),
      name: name.trim().slice(0, 80),
      email: mail,
      hash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString(),
      diary: [],
    };
    db.users.push(user);
    await persist();
    setSession(res, req, user.id);
    res.status(201).json({ user: publicUser(user) });
  });

  app.post('/api/auth/login', authLimit, async (req, res) => {
    const { email, password } = req.body || {};
    const mail = String(email || '').trim().toLowerCase();
    const user = validEmail(mail) ? findUser(mail) : null;
    const ok = user && typeof password === 'string' && await bcrypt.compare(password, user.hash);
    if (!ok) return res.status(401).json({ error: 'Wrong email or password.' });
    setSession(res, req, user.id);
    res.json({ user: publicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });

  /* 200 with user:null when anonymous — a signed-out visitor is not an error,
     and this keeps the browser console clean on every boot */
  app.get('/api/auth/me', (req, res) => {
    const user = readSession(req);
    res.json({ user: user ? publicUser(user) : null });
  });

  /* ── TIA diary cloud backup ── */
  app.get('/api/diary', requireAuth, (req, res) => {
    res.json({ entries: req.user.diary || [] });
  });

  app.put('/api/diary', requireAuth, async (req, res) => {
    const { entries } = req.body || {};
    if (!Array.isArray(entries)) return res.status(400).json({ error: 'entries must be an array.' });
    /* sanitize: keep only expected fields, cap sizes */
    req.user.diary = entries.slice(0, MAX_DIARY).map((e) => ({
      id: String(e.id || '').slice(0, 40),
      ts: Number(e.ts) || Date.now(),
      symptoms: Array.isArray(e.symptoms) ? e.symptoms.slice(0, 10).map((s) => String(s).slice(0, 20)) : [],
      side: String(e.side || 'na').slice(0, 8),
      duration: String(e.duration || '').slice(0, 12),
      resolved: !!e.resolved,
      notes: String(e.notes || '').slice(0, 400),
      lang: String(e.lang || 'en').slice(0, 4),
    })).filter((e) => e.id);
    await persist();
    res.json({ ok: true, count: req.user.diary.length });
  });
}
