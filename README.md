# CerebroAegis

**Free stroke & TIA screening for every community.**
Built by Ashrit Talluri, Aditya Mirchandani & Angad Singh · Contact: 770-649-3107

Every minute a stroke goes untreated, ~1.9 million neurons die. CerebroAegis is a
zero-cost web app that puts a rapid, localized **BE-FAST** screening (Balance,
Eyes, Face, Arms, Speech — Time), a live symptom clock, a one-touch emergency
relay with a spoken **911 script** and SMS/WhatsApp family alerts, a tap-to-speak
aphasia board, a **community screening mode** for health fairs, and a
longitudinal TIA + blood-pressure diary in anyone's pocket — trilingual
(English/Español/Français), built for low digital literacy, WCAG-audited, and
engineered to run **fully offline** in deep rural zones. Layouts stay usable
down to watch-class 240-px browsers, with native Apple Watch / Wear OS
companions on the public roadmap.

Adding a language is one overlay file (`public/js/lang/*.js`) — missing keys
fall back to English so a partial translation can never break the UI. New
languages ship only after native-speaker review.

> **Medical disclaimer:** CerebroAegis is a screening and educational aid. It is
> not a medical device, provides no diagnosis, and can never rule out a stroke.
> If a stroke is suspected, call 911 immediately — do not wait for app results.

---

## Quick start

```bash
npm install
cp .env.example .env     # then paste your API keys into .env (optional)
npm start                # → http://localhost:3000
```

That's it. The app is served by a single small Express server that also proxies
the AI endpoints so **your API keys never reach the browser**.

## Open it on your phone (network link)

When the server starts it prints two addresses and a scannable QR code:

```
Local:    http://localhost:3000     ← this computer
Network:  http://192.168.1.20:3000  ← any phone on the same Wi-Fi
```

Scan the QR in the terminal — or the "Try it on your phone" code shown right
on the landing page — and CerebroAegis opens on your phone. One catch: phone
browsers only unlock the **camera, microphone, and motion sensors on HTTPS**,
so to test the actual screening over Wi-Fi run:

```bash
npm run start:https
```

This auto-generates a local certificate (stored in `data/`); your phone will
ask once to trust it (Advanced → Continue). Deployed sites (Render, Railway…)
get real HTTPS automatically, so this is only for local phone testing.

### API keys (`.env`)

| Variable | Powers | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude bilingual clinical summaries (screening interpretation + TIA-report narrative) | console.anthropic.com |
| `OPENAI_API_KEY` | Whisper transcription for the speech-slur diagnostic | platform.openai.com |

After adding keys, prove they actually work with one visit to
`http://localhost:3000/api/health?probe=1` (or the same path on your live
domain) — it makes one tiny call to each provider and reports
`claudeLive` / `whisperLive` with the exact error if something's wrong.

**Keys are optional.** With no keys (or no internet) every core feature still
works — screening runs 100% on-device and speech falls back to real on-device
acoustic analysis (syllable rate, pause structure, voiced ratio). When keys are
present the app automatically upgrades: Whisper word-error-rate scoring and
Claude plain-language explanations light up, indicated by the "AI connected"
chip.

---

## What's inside (feature → implementation)

**1. Real-Time Emergency Screener (full BE-FAST)**
- **Balance** — real postural-sway measurement: phone held to the chest,
  `devicemotion` acceleration variance over a guided 10-second stand, with a
  "suddenly can't stand" fast-path and observer fallback. Catches the
  posterior-circulation strokes classic F.A.S.T. misses. (`public/js/balance.js`)
- **Eyes** — gross visual-field self-check: fixation cross + eight timed corner
  flashes; repeated misses concentrated on one side (the hemianopia pattern)
  flag abnormal, then a double-vision self-report. (`public/js/eyes.js`)
- **Face symmetry** — Google MediaPipe FaceLandmarker (478 3-D landmarks +
  blendshapes) running on-device via WASM. Measures oral-commissure droop and
  palpebral-fissure asymmetry during a guided rest → forced-smile sequence,
  with roll-corrected geometry, a live landmark overlay, and a real-time
  symmetry meter. (`public/js/face.js`)
- **Arm drift** — real inertial tracking: phone rests on the outstretched palm;
  `deviceorientation` pitch/roll streams are smoothed and compared across arms
  for sustained unilateral drop or pronation, with voice cues (eyes closed, per
  clinical pronator-drift protocol). (`public/js/arm.js`)
- **Speech slur** — randomized standardized phrase, MediaRecorder capture with
  live spectrum visualization; Whisper WER + confidence when online, on-device
  DSP otherwise. (`public/js/speech.js`)
- Every test has a clinically-valid **observer mode** fallback (a caregiver's
  yes/no judgement — the same bedside F.A.S.T. check EMS teaches) for devices
  missing a camera, sensors, or a microphone.

**2. Low-resource infrastructure & fail-safes**
- **Offline-first:** service worker precaches the entire app shell, fonts, and
  the MediaPipe WASM runtime (all vendored locally — no CDN dependency). The
  ~4 MB face model is fetched once and pinned to cache; from then on the full
  screener runs with no internet, cellular, or Wi-Fi. (`public/sw.js`)
- **One-touch relay:** if ≥2 biometric markers are positive the emergency
  screen opens automatically with offline GPS coordinates, one-tap 911 calling,
  and prefilled SMS (risk profile + coordinates + maps link + time-last-known-
  well) to saved emergency contacts. (`public/js/emergency.js`, `risk.js`)

**3. Longitudinal public-health portal**
- **TIA Tracker:** fast episode logging (symptoms, laterality, duration,
  resolution), red-flag pattern detection (episode clustering), and a clean
  clinician PDF generated on-device with jsPDF — with an optional Claude-written
  clinical narrative when online. (`public/js/tia.js`)
- **Blood-pressure log:** hypertension is the #1 controllable stroke risk —
  readings from any cuff, AHA-style categories, an instant ≥180/120
  hypertensive-crisis banner, and a validated two-series trend chart. Included
  in the clinician PDF and local backups.
- **Bilingual & accessible:** every string in English + Latin-American Spanish,
  64 px+ tap targets, WCAG-strong contrast, optional extra-large text, voice
  guidance, and an installable PWA (Add to Home Screen on any phone).

**4. Crisis & prevention toolkit**
- **Symptom clock** — time-last-seen-well tracked live against the 4.5-hour
  thrombolysis window: on the results screen, the emergency screen, the SMS,
  and the PDF. (`public/js/risk.js`)
- **Tap-to-speak board** — twelve giant bilingual tiles that speak out loud
  (on-device speechSynthesis) for sudden aphasia: "CALL 911", "I understand
  you", "Call my family" (auto-personalized). (`public/js/board.js`)
- **Nearest-ER map link**, **guest screening** (screen someone else without
  touching your history), a personalized **prevention-plan PDF** built from the
  user's risk factors + BP log, and **Ask Claude** — a hard-guarded,
  education-only stroke Q&A (`POST /api/ask`).

---

**5. Landing page & optional accounts**
- **Marketing landing** at `/` — dark, modern, bilingual, with a live phone
  mockup, bento feature grid, and scroll-reveal animations. The app itself
  lives at `/app`, sign-in at `/auth`.
- **Real accounts (optional):** bcrypt-hashed passwords, HMAC-signed httpOnly
  session cookies, and a JSON-file user store with atomic writes — zero
  external services, right-sized for a free nonprofit deployment. Accounts do
  exactly one thing: **cloud-backup the TIA diary** (restore on any device).
  Screening never requires sign-in — a stroke can't wait for a password.

---

## Architecture

```
cerebroaegis/
├── server/server.js      Express: pages + static + AI proxy
│     GET  /                  landing page
│     GET  /app               the PWA
│     GET  /auth              sign in / create account
│     GET  /api/health        capability discovery (booleans only)
│     POST /api/transcribe    → OpenAI Whisper (verbose_json)
│     POST /api/interpret     → Claude: bilingual screening explanation (strict JSON)
│     POST /api/tia-report    → Claude: clinician narrative for the PDF
│     POST /api/ask           → Claude: guarded education-only stroke Q&A
├── server/auth.js        accounts + TIA-diary cloud backup
│     POST /api/auth/signup · login · logout   GET /api/auth/me
│     GET/PUT /api/diary      per-user diary backup (auth required)
├── public/               no build step — plain ES modules
│   ├── landing.html / auth.html / index.html (the app)
│   ├── js/               app, i18n, face, arm, speech, risk, emergency, tia…
│   ├── vendor/           MediaPipe WASM, Manrope font, jsPDF (all local)
│   └── sw.js             offline-first service worker
├── data/                 user store (auto-created, gitignored)
└── .env                  your keys (never committed, never sent to clients)
```

No frontend framework, no build step, no external database — health data stays
on the user's device (localStorage) unless they explicitly back it up, trigger
an AI summary, or send an SMS. Rate limiting guards all API endpoints
(30 req/min/IP; 10/min for credentials).

## Reviews (real testimonials only)

The landing page shows visitor reviews — but only after **you** approve them.
Submissions land in `data/reviews.json` with `"pending": true`; open that file,
read the review, and change it to `"pending": false` to publish. Nothing is
ever auto-published and nothing is invented.

## Deploying (free tiers work)

Any Node host works — Render, Railway, Fly.io, a clinic's spare laptop:

1. Push this folder to GitHub.
2. On Render/Railway: new Web Service → `npm install` / `npm start`.
3. Add `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, and (recommended) a long random
   `SESSION_SECRET` as environment variables.

Note: the JSON user store lives on the server's disk (`data/`). On hosts with
ephemeral filesystems, attach a persistent disk (Render/Railway/Fly all offer
one) or swap `server/auth.js`'s load/persist functions for a database.

**HTTPS is required in production** for camera, motion sensors, microphone,
GPS, and the service worker — every major host above provides it automatically.
(`localhost` is exempt during development.)

To ship a **fully offline installation** (e.g., preloaded tablets for a rural
clinic), download the face model once and drop it at
`public/vendor/mediapipe/face_landmarker.task` — the app prefers the local copy.

## Browser support

Chrome/Edge/Samsung Internet, Safari/iOS 16.4+, Firefox. iOS asks one extra
permission tap for motion sensors (handled in-app). On sensor-less desktops the
arm test automatically offers observer mode.

## Calibration honesty

Screening thresholds (face-asymmetry score, arm-drift degrees, WER cutoffs)
are engineering defaults chosen from clinical literature conventions — they are
**not clinically validated**. They live as named constants at the top of
`face.js`, `arm.js`, and `speech.js` for easy tuning during validation studies.
This transparency is deliberate: CerebroAegis is a bridge to care, not a
diagnosis.

## License

See `LICENSE`.
