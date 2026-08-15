/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — server
   · Serves the offline-first PWA
   · Proxies OpenAI Whisper (speech transcription) and the Claude
     API (bilingual clinical summaries) so API keys never reach
     the browser. Both endpoints are optional: without keys the
     app runs 100% on-device.
   ═══════════════════════════════════════════════════════════════ */

import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import https from 'node:https';
import { fileURLToPath } from 'node:url';
import qrTerminal from 'qrcode-terminal';
import { registerAuth } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });

const PORT = Number(process.env.PORT) || 3000;
const USE_HTTPS = process.argv.includes('--https') || /^(1|true|yes)$/i.test(process.env.HTTPS || '');

/* first non-internal IPv4 → the "open this on your phone" address */
function lanIp() {
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const i of ifaces || []) {
      if (i.family === 'IPv4' && !i.internal) return i.address;
    }
  }
  return null;
}
const LAN_IP = lanIp();
const PROTO = USE_HTTPS ? 'https' : 'http';
const NETWORK_URL = LAN_IP ? `${PROTO}://${LAN_IP}:${PORT}` : null;
const OPENAI_KEY = (process.env.OPENAI_API_KEY || '').trim();
const ANTHROPIC_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const CLAUDE_MODEL = (process.env.CLAUDE_MODEL || 'claude-haiku-4-5').trim();
const WHISPER_MODEL = (process.env.OPENAI_TRANSCRIBE_MODEL || 'whisper-1').trim();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); /* correct req.secure + req.ip behind Render/Railway/Fly proxies */

/* ── tiny in-memory rate limiter for /api/* (30 req/min/IP) ── */
const hits = new Map();
app.use('/api/', (req, res, next) => {
  const now = Date.now();
  const key = req.ip || 'unknown';
  const list = (hits.get(key) || []).filter((t) => now - t < 60_000);
  if (list.length >= 30) return res.status(429).json({ error: 'Too many requests — slow down.' });
  list.push(now);
  hits.set(key, list);
  next();
});

app.use(express.json({ limit: '1mb' }));

/* accounts + TIA diary cloud backup (optional feature; app works without) */
registerAuth(app, ROOT);

/* ── health / capability discovery (booleans only — never the keys) ── */
let probeCache = { at: 0, result: null };
app.get('/api/health', async (req, res) => {
  const base = {
    ok: true,
    whisper: OPENAI_KEY.length > 0,
    claude: ANTHROPIC_KEY.length > 0,
    networkUrl: NETWORK_URL,
    /* a vendored face model (offline kiosk installs) — lets the client skip probing */
    localModel: fs.existsSync(path.join(ROOT, 'public', 'vendor', 'mediapipe', 'face_landmarker.task')),
    models: {
      claude: ANTHROPIC_KEY ? CLAUDE_MODEL : null,
      transcribe: OPENAI_KEY ? WHISPER_MODEL : null,
    },
  };
  /* /api/health?probe=1 → makes one tiny live call to each provider to prove the
     keys actually work (cached 5 min). Visit it once after setup or deploy. */
  if (req.query.probe !== '1') return res.json(base);
  if (Date.now() - probeCache.at < 300_000 && probeCache.result) {
    return res.json({ ...base, ...probeCache.result, probedAt: new Date(probeCache.at).toISOString(), cached: true });
  }
  const probe = { claudeLive: false, whisperLive: false, claudeError: null, whisperError: null };
  if (ANTHROPIC_KEY) {
    try {
      const txt = await askClaude('Reply with exactly: ok', 'ping', 8);
      probe.claudeLive = typeof txt === 'string' && txt.length > 0;
    } catch (e) { probe.claudeError = String(e.message || e).slice(0, 200); }
  }
  if (OPENAI_KEY) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10_000);
      const r = await fetch('https://api.openai.com/v1/models/' + encodeURIComponent(WHISPER_MODEL), {
        headers: { Authorization: `Bearer ${OPENAI_KEY}` }, signal: ctrl.signal,
      });
      clearTimeout(timer);
      probe.whisperLive = r.ok;
      if (!r.ok) probe.whisperError = `OpenAI responded ${r.status}`;
    } catch (e) { probe.whisperError = String(e.message || e).slice(0, 200); }
  }
  probeCache = { at: Date.now(), result: probe };
  res.json({ ...base, ...probe, probedAt: new Date(probeCache.at).toISOString(), cached: false });
});

/* ═══ OpenAI Whisper — speech transcription ═══ */
const AUDIO_EXT = {
  'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
};

app.post(
  '/api/transcribe',
  express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '25mb' }),
  async (req, res) => {
    if (!OPENAI_KEY) return res.status(503).json({ error: 'OpenAI key not configured on server.' });
    if (!req.body || !req.body.length || req.body.length < 2000) {
      return res.status(400).json({ error: 'Audio payload missing or too small.' });
    }

    const mime = (req.headers['content-type'] || 'audio/webm').split(';')[0];
    const ext = AUDIO_EXT[mime] || 'webm';

    const form = new FormData();
    form.append('file', new Blob([req.body], { type: mime }), `speech.${ext}`);
    form.append('model', WHISPER_MODEL);
    form.append('response_format', 'verbose_json');
    form.append('temperature', '0');

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60_000);
    try {
      const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${OPENAI_KEY}` },
        body: form,
        signal: ctrl.signal,
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = data?.error?.message || `OpenAI error (${r.status})`;
        return res.status(502).json({ error: msg });
      }
      res.json({
        text: data.text || '',
        duration: data.duration ?? null,
        language: data.language ?? null,
        segments: (data.segments || []).map((s) => ({
          start: s.start, end: s.end, text: s.text,
          avg_logprob: s.avg_logprob, no_speech_prob: s.no_speech_prob,
        })),
      });
    } catch (e) {
      const aborted = e && e.name === 'AbortError';
      res.status(504).json({ error: aborted ? 'Transcription timed out.' : 'Could not reach OpenAI.' });
    } finally {
      clearTimeout(timer);
    }
  },
);

/* ═══ Claude — shared caller ═══ */
async function askClaude(system, userContent, maxTokens = 900) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45_000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: userContent }],
      }),
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = data?.error?.message || `Claude API error (${r.status})`;
      const err = new Error(msg);
      err.status = 502;
      throw err;
    }
    return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  } finally {
    clearTimeout(timer);
  }
}

/* Robust JSON extraction from a model reply */
function extractJson(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, '```').replace(/```/g, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

/* ═══ Claude — screening interpretation (bilingual) ═══ */
const INTERPRET_SYSTEM = `You are the clinical-communication engine inside CerebroAegis, a free stroke-screening app used by people with low health literacy, often in underserved communities. You receive raw F.A.S.T. screening data (face symmetry, arm drift, speech clarity) and must explain it in plain, calm, non-alarmist but action-oriented language at a 6th-grade reading level.

Hard rules:
- You are NOT a doctor and this is NOT a diagnosis. Never diagnose. Never tell the user they definitely had or did not have a stroke.
- If risk level is "critical" or "urgent": the advice MUST lead with calling 911 (or local emergency services) immediately. Never soften this.
- If risk level is "caution" or "clear": remind them a screening cannot rule out a stroke and to call 911 if any symptom appears, worsens, or returns.
- Never suggest medications, home remedies, driving oneself to hospital, or "sleeping it off".
- Be concise: headline ≤ 10 words; explanation ≤ 60 words; advice ≤ 45 words.

Respond with ONLY valid JSON, no markdown, exactly this shape:
{"en":{"headline":"...","explanation":"...","advice":"..."},"es":{"headline":"...","explanation":"...","advice":"..."}}
The "es" object must be natural Latin-American Spanish, not a literal translation.`;

app.post('/api/interpret', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { risk, results, detail, tlkw } = req.body || {};
  if (!risk || !results) return res.status(400).json({ error: 'Missing screening payload.' });

  try {
    const text = await askClaude(
      INTERPRET_SYSTEM,
      JSON.stringify({ risk, results, detail: detail || null, timeLastKnownWell: tlkw || null }),
      800,
    );
    const json = extractJson(text);
    if (!json || !json.en || !json.es) return res.status(502).json({ error: 'Bad AI response shape.' });
    res.json({ en: json.en, es: json.es });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Claude — voice-described episode → structured diary fields ═══ */
const EXTRACT_SYSTEM = `You convert a patient's spoken description of a transient neurological episode into structured fields for a TIA diary. The speaker may be elderly, speaking casually, in English or Spanish.

Fields:
- symptoms: array from EXACTLY this set: "numb" (numbness/weakness/tingling/heaviness), "vision" (vision loss, blur, double vision, spots), "speech" (slurred/garbled/word-finding trouble), "balance" (dizziness, vertigo, falls, coordination), "confusion" (confusion, memory gap, disorientation), "headache" (sudden severe headache), "face" (face drooping/numbness). Include every symptom mentioned; at least one if anything neurological is described.
- side: "left" | "right" | "both" | "na" (body side affected, if stated)
- duration: "1_5" | "5_30" | "30_60" | "gt60" | "ongoing" (best fit; "ongoing" if still happening)
- resolved: boolean (false if still happening or unclear)
- notes: one short sentence in the speaker's language capturing specifics (max 120 chars)

Respond with ONLY valid JSON: {"symptoms":[...],"side":"...","duration":"...","resolved":true,"notes":"..."}
If the description contains nothing neurological, respond {"symptoms":[]}.`;

app.post('/api/extract-episode', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { text } = req.body || {};
  if (typeof text !== 'string' || text.trim().length < 5) {
    return res.status(400).json({ error: 'No description text provided.' });
  }
  try {
    const out = await askClaude(EXTRACT_SYSTEM, text.trim().slice(0, 1200), 400);
    const json = extractJson(out);
    if (!json || !Array.isArray(json.symptoms)) return res.status(502).json({ error: 'Bad AI response shape.' });
    const SYMS = ['numb', 'vision', 'speech', 'balance', 'confusion', 'headache', 'face'];
    const DURS = ['1_5', '5_30', '30_60', 'gt60', 'ongoing'];
    const SIDES = ['left', 'right', 'both', 'na'];
    res.json({
      symptoms: json.symptoms.filter((x) => SYMS.includes(x)).slice(0, 7),
      side: SIDES.includes(json.side) ? json.side : 'na',
      duration: DURS.includes(json.duration) ? json.duration : '1_5',
      resolved: typeof json.resolved === 'boolean' ? json.resolved : true,
      notes: String(json.notes || '').slice(0, 120),
    });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Claude — TIA diary clinician narrative ═══ */
const TIA_SYSTEM = `You are the clinical-documentation engine inside CerebroAegis, a free stroke/TIA screening app. You receive a patient-kept diary of transient neurological episodes and write a factual summary a busy clinician at a free community clinic can scan in 20 seconds.

Hard rules:
- Purely descriptive: frequencies, dates, laterality, durations, symptom clusters, and temporal trends (e.g., accelerating frequency). No diagnosis, no treatment recommendations, no medication suggestions.
- You may note objectively when a pattern is generally considered high-priority (e.g., multiple episodes within 7 days, speech or motor involvement) using cautious language ("patterns often treated as urgent").
- Write in third person. 90-130 words per language. No markdown.

Respond with ONLY valid JSON, exactly:
{"narrative_en":"...","narrative_es":"...","patterns":["...","..."]}
"patterns" = up to 4 short factual pattern strings in English.`;

app.post('/api/tia-report', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { entries, profile, lang } = req.body || {};
  if (!Array.isArray(entries) || !entries.length) {
    return res.status(400).json({ error: 'No diary entries provided.' });
  }

  try {
    const text = await askClaude(
      TIA_SYSTEM,
      JSON.stringify({ profile: profile || null, preferredLang: lang || 'en', episodes: entries.slice(0, 100) }),
      1000,
    );
    const json = extractJson(text);
    if (!json || !json.narrative_en) return res.status(502).json({ error: 'Bad AI response shape.' });
    res.json({
      narrative_en: json.narrative_en,
      narrative_es: json.narrative_es || json.narrative_en,
      patterns: Array.isArray(json.patterns) ? json.patterns.slice(0, 4) : [],
    });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Claude — guarded stroke-education Q&A ═══ */
const ASK_SYSTEM = `You are the stroke-education assistant inside CerebroAegis, a free stroke-screening app used by people with low health literacy. Answer ONLY questions about stroke, TIA, BE-FAST warning signs, stroke risk factors, prevention, treatment windows, recovery, and how to respond to a suspected stroke.

Hard rules:
- You are NOT a doctor. Never diagnose the person, never assess whether THEIR symptoms are a stroke, never recommend medications or doses.
- If the question describes CURRENT symptoms in themselves or someone present (e.g., "my arm is numb right now"), do not analyze — tell them to call 911 (or local emergency services) immediately, in one short sentence, and stop.
- If the question is not about stroke/TIA/cardiovascular risk, reply in one sentence that you can only answer stroke-related questions.
- Plain language, 6th-grade reading level, warm but direct. 2-5 sentences, max 90 words. No markdown, no lists.
- Answer in the language of the "lang" field: "en" English, "es" Latin-American Spanish, "fr" French.
- End answers about warning signs or emergencies with a reminder that calling 911 fast is what saves brain.`;

app.post('/api/ask', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { question, lang } = req.body || {};
  const q = String(question || '').trim();
  if (q.length < 3) return res.status(400).json({ error: 'Ask a question first.' });
  try {
    const answer = await askClaude(
      ASK_SYSTEM,
      JSON.stringify({ lang: ['es', 'fr'].includes(lang) ? lang : 'en', question: q.slice(0, 400) }),
      300,
    );
    if (!answer || !answer.trim()) return res.status(502).json({ error: 'Empty AI response.' });
    res.json({ answer: answer.trim().slice(0, 900) });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Claude — blood-pressure trend insights (descriptive, never prescriptive) ═══ */
const BP_SYSTEM = `You are the blood-pressure insight engine inside CerebroAegis, a free stroke-prevention app. You receive a person's self-logged BP readings and describe the trend in plain, warm, 6th-grade language.

Hard rules:
- Purely descriptive + motivational. NEVER diagnose, never mention medications or doses, never set personal targets — say "your clinic can confirm your goal".
- If any reading is ≥180 systolic or ≥120 diastolic, the first insight must say a reading that high needs emergency care the moment it happens.
- 2-3 short insights (≤ 22 words each) + 1 encouragement line (≤ 18 words).
- Respond in the language of "lang": en / es / fr.

Respond ONLY valid JSON: {"insights":["...","..."],"encouragement":"..."}`;

app.post('/api/bp-insights', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { readings, lang } = req.body || {};
  if (!Array.isArray(readings) || readings.length < 3) {
    return res.status(400).json({ error: 'Need at least 3 readings.' });
  }
  try {
    const text = await askClaude(
      BP_SYSTEM,
      JSON.stringify({
        lang: ['es', 'fr'].includes(lang) ? lang : 'en',
        readings: readings.slice(0, 60).map((r) => ({
          date: Number.isFinite(+new Date(r.ts)) ? new Date(r.ts).toISOString().slice(0, 10) : null,
          sys: Number(r.sys) || null, dia: Number(r.dia) || null, pulse: Number(r.pulse) || null,
        })),
      }),
      400,
    );
    const json = extractJson(text);
    if (!json || !Array.isArray(json.insights)) return res.status(502).json({ error: 'Bad AI response shape.' });
    res.json({
      insights: json.insights.slice(0, 3).map((s) => String(s).slice(0, 200)),
      encouragement: String(json.encouragement || '').slice(0, 160),
    });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Claude — prevention coach (one focus, embedded in the prevention PDF) ═══ */
const COACH_SYSTEM = `You are the prevention coach inside CerebroAegis, a free stroke-prevention app. From a person's risk factors and recent BP readings, choose the SINGLE highest-impact focus for the next month.

Hard rules:
- Lifestyle and adherence focus only. Never name medications or doses; "take prescribed medication consistently" is allowed. Never diagnose.
- steps = exactly 3 concrete, free, doable-this-week actions (≤ 14 words each).
- Respond in the language of "lang": en / es / fr.

Respond ONLY valid JSON: {"focus":"...","why":"...","steps":["...","...","..."]}
focus ≤ 8 words; why ≤ 30 words.`;

app.post('/api/prevent-coach', async (req, res) => {
  if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'Claude key not configured on server.' });
  const { riskFactors, readings, lang } = req.body || {};
  try {
    const text = await askClaude(
      COACH_SYSTEM,
      JSON.stringify({
        lang: ['es', 'fr'].includes(lang) ? lang : 'en',
        riskFactors: Array.isArray(riskFactors) ? riskFactors.slice(0, 8) : [],
        readings: Array.isArray(readings) ? readings.slice(0, 20) : [],
      }),
      400,
    );
    const json = extractJson(text);
    if (!json || !json.focus || !Array.isArray(json.steps)) return res.status(502).json({ error: 'Bad AI response shape.' });
    res.json({
      focus: String(json.focus).slice(0, 80),
      why: String(json.why || '').slice(0, 240),
      steps: json.steps.slice(0, 3).map((s) => String(s).slice(0, 120)),
    });
  } catch (e) {
    res.status(e.status || 504).json({ error: e.message || 'Claude request failed.' });
  }
});

/* ═══ Reviews — real testimonials only ═══
   Visitors submit; entries sit in data/reviews.json as pending until a founder
   flips "pending": false. The landing shows approved ones. No fabricated quotes. */
{
  const fsr = fs;
  const REV_FILE = path.join(ROOT, 'data', 'reviews.json');
  let rev = { reviews: [] };
  try { rev = JSON.parse(fsr.readFileSync(REV_FILE, 'utf8')); } catch { /* fresh */ }
  if (!Array.isArray(rev.reviews)) rev = { reviews: [] };
  const persistRev = () => {
    try {
      fsr.mkdirSync(path.dirname(REV_FILE), { recursive: true });
      fsr.writeFileSync(REV_FILE + '.tmp', JSON.stringify(rev, null, 2));
      fsr.renameSync(REV_FILE + '.tmp', REV_FILE);
    } catch { /* disk issue — reviews are non-critical */ }
  };

  const revHits = new Map();
  app.get('/api/reviews', (_req, res) => {
    res.json({
      reviews: rev.reviews
        .filter((r) => r.pending === false)
        .slice(-12)
        .reverse()
        .map((r) => ({ name: r.name, location: r.location, rating: r.rating, text: r.text, lang: r.lang })),
    });
  });

  app.post('/api/reviews', (req, res) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const list = (revHits.get(key) || []).filter((x) => now - x < 60_000);
    if (list.length >= 5) return res.status(429).json({ error: 'Too many submissions.' });
    list.push(now);
    revHits.set(key, list);

    const { name, location, rating, text, lang } = req.body || {};
    const clean = String(text || '').trim();
    if (clean.length < 10 || clean.length > 280) {
      return res.status(400).json({ error: 'Review text must be 10–280 characters.' });
    }
    const r = Math.round(Number(rating));
    rev.reviews.push({
      id: 'r' + now.toString(36),
      name: String(name || '').trim().slice(0, 40),
      location: String(location || '').trim().slice(0, 40),
      rating: r >= 1 && r <= 5 ? r : 5,
      text: clean,
      lang: lang === 'es' ? 'es' : 'en',
      pending: true,
      ts: new Date().toISOString(),
    });
    if (rev.reviews.length > 500) rev.reviews = rev.reviews.slice(-500);
    persistRev();
    res.status(201).json({ ok: true, pending: true });
  });
}

/* ═══ Anonymous screenings counter ═══
   A single global integer: how many screenings have been completed, ever.
   Deliberately collects NOTHING else — no IDs, no results, no timestamps per
   event, no IP stored on disk. The in-memory throttle map exists only to slow
   abuse and is lost on restart. This is the app's one honest traction number. */
{
  const CNT_FILE = path.join(ROOT, 'data', 'stats.json');
  let stats = { screenings: 0 };
  try {
    const loaded = JSON.parse(fs.readFileSync(CNT_FILE, 'utf8'));
    if (Number.isInteger(loaded.screenings) && loaded.screenings >= 0) stats = loaded;
  } catch { /* fresh */ }
  const persistStats = () => {
    try {
      fs.mkdirSync(path.dirname(CNT_FILE), { recursive: true });
      fs.writeFileSync(CNT_FILE + '.tmp', JSON.stringify(stats));
      fs.renameSync(CNT_FILE + '.tmp', CNT_FILE);
    } catch { /* non-critical */ }
  };

  const cntHits = new Map(); // ip → last-accepted ts (memory only, abuse brake)
  app.post('/api/screening-done', (req, res) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    if (now - (cntHits.get(key) || 0) < 20_000) {
      return res.status(429).json({ error: 'Too fast.', screenings: stats.screenings });
    }
    cntHits.set(key, now);
    if (cntHits.size > 5000) cntHits.clear();
    /* count = queued offline screenings being flushed; clamped hard */
    const n = Math.min(3, Math.max(1, Math.round(Number(req.body?.count)) || 1));
    stats.screenings += n;
    persistStats();
    res.json({ ok: true, screenings: stats.screenings });
  });

  app.get('/api/stats', (_req, res) => {
    res.json({ screenings: stats.screenings });
  });
}

/* ── static site: marketing landing at /, PWA app at /app, auth at /auth ── */
const PUB = path.join(ROOT, 'public');
app.get('/', (_req, res) => res.sendFile(path.join(PUB, 'landing.html')));
app.get(['/app', '/app/'], (_req, res) => res.sendFile(path.join(PUB, 'index.html')));
app.get(['/auth', '/auth/'], (_req, res) => res.sendFile(path.join(PUB, 'auth.html')));

app.use(express.static(PUB, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('sw.js') || filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (filePath.includes(`${path.sep}vendor${path.sep}`) || filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    }
  },
}));
app.get('*', (req, res) => {
  /* requests for files (anything with an extension) that static didn't find are
     real 404s — serving HTML here poisons model/asset existence checks */
  if (/\.[a-z0-9]{2,8}$/i.test(req.path)) return res.status(404).type('text/plain').send('Not found');
  res.sendFile(path.join(PUB, 'landing.html'));
});

/* ── HTTPS (optional): `npm run start:https` generates a local certificate so
   cameras, microphones, and motion sensors work on PHONES over your Wi-Fi.
   (Browsers only unlock those APIs on https or localhost.) ── */
async function makeServer() {
  if (!USE_HTTPS) return http.createServer(app);
  const CERT_FILE = path.join(ROOT, 'data', 'dev-cert.json');
  let pems = null;
  try {
    pems = JSON.parse(fs.readFileSync(CERT_FILE, 'utf8'));
  } catch { /* generate below */ }
  if (!pems || !pems.cert || !pems.private) {
    const { default: selfsigned } = await import('selfsigned');
    const altNames = [
      { type: 2, value: 'localhost' },
      { type: 7, ip: '127.0.0.1' },
      ...(LAN_IP ? [{ type: 7, ip: LAN_IP }] : []),
    ];
    /* selfsigned v5 returns a Promise */
    pems = await selfsigned.generate(
      [{ name: 'commonName', value: LAN_IP || 'localhost' }],
      { days: 825, keySize: 2048, extensions: [{ name: 'subjectAltName', altNames }] },
    );
    fs.mkdirSync(path.dirname(CERT_FILE), { recursive: true });
    fs.writeFileSync(CERT_FILE, JSON.stringify(pems), { mode: 0o600 });
  }
  return https.createServer({ key: pems.private, cert: pems.cert }, app);
}

const server = await makeServer();
server.listen(PORT, '0.0.0.0', () => {
  /* eslint-disable no-console */
  const local = `${PROTO}://localhost:${PORT}`;
  const pad = (s) => `│  ${s}`.padEnd(59) + '│';
  console.log('┌──────────────────────────────────────────────────────────┐');
  console.log(pad('CerebroAegis is running'));
  console.log(pad(''));
  console.log(pad(`Local:    ${local}`));
  console.log(pad(NETWORK_URL ? `Network:  ${NETWORK_URL}` : 'Network:  (no LAN address found)'));
  console.log(pad(''));
  console.log(pad(`Whisper (OpenAI):  ${OPENAI_KEY ? '✓ ' + WHISPER_MODEL : '✗ no key yet'}`));
  console.log(pad(`Claude:            ${ANTHROPIC_KEY ? '✓ ' + CLAUDE_MODEL : '✗ no key yet'}`));
  console.log(pad(`Accounts + backup: ✓ enabled`));
  console.log('└──────────────────────────────────────────────────────────┘');
  if (NETWORK_URL) {
    console.log('\n  Scan to open on your phone (same Wi-Fi):\n');
    qrTerminal.generate(NETWORK_URL, { small: true }, (q) =>
      console.log(q.split('\n').map((l) => '   ' + l).join('\n')));
    if (!USE_HTTPS) {
      console.log('  Tip: the camera, microphone, and motion sensors need HTTPS on');
      console.log('  phones — run `npm run start:https` to test those over Wi-Fi.\n');
    } else {
      console.log('  Your phone will warn about the self-signed certificate once —');
      console.log('  tap Advanced → Continue. (Deployed sites get real HTTPS.)\n');
    }
  }
});
