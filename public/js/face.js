/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Face Symmetry Screener
   Real-time MediaPipe FaceLandmarker (478 3-D landmarks + blendshapes)
   running fully on-device (WASM). Measures unilateral droop of the
   oral commissures (mouth corners) and palpebral fissures (eye
   openings) during a forced smile, exactly per the F.A.S.T. "F".
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang, VOICE } from './i18n.js';
import { $, speak, vibrate } from './ui.js';
import { getCapabilities } from './api.js';

/* MediaPipe canonical FaceMesh indices */
const IDX = {
  mouthR: 61, mouthL: 291,                 // oral commissures
  eyeR_outer: 33, eyeR_inner: 133,         // right palpebral fissure corners
  eyeL_inner: 362, eyeL_outer: 263,
  eyeR_up: 159, eyeR_lo: 145,              // right fissure vertical
  eyeL_up: 386, eyeL_lo: 374,              // left fissure vertical
  noseTip: 1,
};

/* Scoring thresholds — engineering defaults; tune with clinical data */
const TH = {
  abnormal: 0.40,
  borderline: 0.24,
  smileEngage: 0.25,     // min blendshape activation that counts as "smiling"
  positionFrames: 18,    // consecutive frames of stable detection to lock on
  baselineMs: 3000,
  smileMs: 6000,
};

const MODEL_LOCAL = 'vendor/mediapipe/face_landmarker.task';
const MODEL_CDN =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const dist = (a, b, w, h) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);

let landmarker = null;
let visionModule = null;

async function resolveModelUrl() {
  /* The server advertises whether a vendored model file exists (health.localModel),
     so the common case never fires a probing request (→ no 404 console noise).
     If the flag says yes — or we can't reach the server — verify with a HEAD
     check and only trust a real binary (the SPA catch-all serves HTML). */
  const caps = getCapabilities();
  if (caps.online && caps.localModel !== true) return MODEL_CDN;
  try {
    const head = await fetch(MODEL_LOCAL, { method: 'HEAD' });
    const type = (head.headers.get('content-type') || '').toLowerCase();
    if (head.ok && !type.includes('text/html')) return MODEL_LOCAL;
  } catch { /* not bundled */ }
  return MODEL_CDN;
}

/* Load the on-device model once; reuse across runs */
async function ensureLandmarker() {
  if (landmarker) return landmarker;
  visionModule = visionModule || (await import('../vendor/mediapipe/vision_bundle.mjs'));
  const { FaceLandmarker, FilesetResolver } = visionModule;
  const fileset = await FilesetResolver.forVisionTasks('vendor/mediapipe/wasm');
  const modelAssetPath = await resolveModelUrl();
  const base = {
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: false,
    runningMode: 'VIDEO',
    numFaces: 1,
  };
  try {
    landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath, delegate: 'GPU' }, ...base,
    });
  } catch {
    landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath, delegate: 'CPU' }, ...base,
    });
  }
  return landmarker;
}

export function createFaceTest({ onResult }) {
  const video = $('#faceVideo');
  const overlay = $('#faceOverlay');
  const ctx = overlay.getContext('2d');
  const msg = $('#faceMsg');
  const pill = $('#facePhasePill');
  const fpsPill = $('#faceFpsPill');
  const meter = $('#faceMeter');
  const needle = $('#faceNeedle');
  const ringWrap = $('#faceRingWrap');
  const ringBar = $('#faceRingBar');
  const ringNum = $('#faceRingNum');
  const obsPanel = $('#faceObserverPanel');

  const CIRC = 2 * Math.PI * 52;
  ringBar.style.strokeDasharray = CIRC;

  let stream = null;
  let raf = 0;
  let running = false;
  let phase = 'idle';
  let phaseStart = 0;
  let stableFrames = 0;
  let lastVideoTime = -1;
  let frames = { rest: [], smile: [] };
  let fpsTimes = [];
  let lastCoach = 0;

  /* live capture-quality coaching: luma + face size, sampled during positioning */
  const lumaCanvas = document.createElement('canvas');
  lumaCanvas.width = 32; lumaCanvas.height = 24;
  const lumaCtx = lumaCanvas.getContext('2d', { willReadFrequently: true });

  function coach(m) {
    const now = performance.now();
    if (now - lastCoach < 900) return null;   /* don't flicker hints */
    lastCoach = now;
    try {
      lumaCtx.drawImage(video, 0, 0, 32, 24);
      const px = lumaCtx.getImageData(0, 0, 32, 24).data;
      let sum = 0;
      for (let i = 0; i < px.length; i += 4) {
        sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      }
      const luma = sum / (px.length / 4);
      if (luma < 46) return 'face.hint.dark';
    } catch { /* canvas blocked — skip */ }
    if (m) {
      const rel = m.inter / video.videoWidth;   /* inter-ocular vs frame width */
      if (rel < 0.11) return 'face.hint.close';
      if (rel > 0.34) return 'face.hint.far';
    }
    return null;
  }

  function setMsg(key) { msg.textContent = t(key); }
  function setPill(key) { pill.textContent = t(key); }

  function setRing(remainMs, totalMs) {
    ringWrap.hidden = false;
    const p = Math.max(0, remainMs / totalMs);
    ringBar.style.strokeDashoffset = CIRC * (1 - p);
    ringNum.textContent = Math.ceil(remainMs / 1000);
  }

  /* ── per-frame geometry ── */
  function measure(lm, blend, w, h) {
    const eyeRc = {
      x: (lm[IDX.eyeR_outer].x + lm[IDX.eyeR_inner].x) / 2,
      y: (lm[IDX.eyeR_outer].y + lm[IDX.eyeR_inner].y) / 2,
    };
    const eyeLc = {
      x: (lm[IDX.eyeL_outer].x + lm[IDX.eyeL_inner].x) / 2,
      y: (lm[IDX.eyeL_outer].y + lm[IDX.eyeL_inner].y) / 2,
    };
    const inter = dist(eyeRc, eyeLc, w, h);
    if (inter < 1) return null;

    /* roll-correct: rotate space so the inter-eye line is horizontal */
    const ang = Math.atan2((eyeLc.y - eyeRc.y) * h, (eyeLc.x - eyeRc.x) * w);
    const cos = Math.cos(-ang), sin = Math.sin(-ang);
    const midX = ((eyeRc.x + eyeLc.x) / 2) * w, midY = ((eyeRc.y + eyeLc.y) / 2) * h;
    const rotY = (p) => {
      const dx = p.x * w - midX, dy = p.y * h - midY;
      return dx * sin + dy * cos; // rotated vertical coordinate
    };

    /* signed mouth-corner droop: + = left corner lower than right */
    const mouthAsym = (rotY(lm[IDX.mouthL]) - rotY(lm[IDX.mouthR])) / inter;

    /* palpebral fissure openness, normalized by inter-ocular distance */
    const fisR = dist(lm[IDX.eyeR_up], lm[IDX.eyeR_lo], w, h) / inter;
    const fisL = dist(lm[IDX.eyeL_up], lm[IDX.eyeL_lo], w, h) / inter;
    const eyeAsym = Math.abs(fisL - fisR) / Math.max((fisL + fisR) / 2, 1e-4);

    /* blendshape smile activation (anatomical L/R) */
    let smileL = 0, smileR = 0;
    if (blend) {
      for (const c of blend.categories) {
        if (c.categoryName === 'mouthSmileLeft') smileL = c.score;
        else if (c.categoryName === 'mouthSmileRight') smileR = c.score;
      }
    }
    const smileMax = Math.max(smileL, smileR);
    const blendAsym = smileMax > 0.05 ? Math.abs(smileL - smileR) / Math.max(smileMax, 0.15) : 0;
    const blendSigned = smileR - smileL; // + = left side weaker

    return { mouthAsym, eyeAsym, blendAsym, blendSigned, smileMax, inter };
  }

  /* ── overlay drawing ── */
  function draw(lm, w, h, m) {
    overlay.width = w; overlay.height = h;
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;

    /* landmark glow dots on clinical points */
    const pts = [IDX.mouthR, IDX.mouthL, IDX.eyeR_outer, IDX.eyeR_inner, IDX.eyeL_inner, IDX.eyeL_outer];
    for (const i of pts) {
      const p = lm[i];
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34,211,238,.95)';
      ctx.shadowColor = 'rgba(34,211,238,.9)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    /* mouth line */
    ctx.beginPath();
    ctx.moveTo(lm[IDX.mouthR].x * w, lm[IDX.mouthR].y * h);
    ctx.lineTo(lm[IDX.mouthL].x * w, lm[IDX.mouthL].y * h);
    ctx.strokeStyle = 'rgba(129,140,248,.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    /* midline */
    const nose = lm[IDX.noseTip];
    ctx.beginPath();
    ctx.setLineDash([6, 6]);
    ctx.moveTo(nose.x * w, (nose.y - 0.28) * h);
    ctx.lineTo(nose.x * w, (nose.y + 0.28) * h);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    /* live needle */
    if (m) {
      const signed = m.smileMax > TH.smileEngage ? -m.blendSigned * 1.6 : m.mouthAsym * 10;
      const pct = 50 + Math.max(-44, Math.min(44, signed * 44));
      needle.style.left = pct + '%';
    }
  }

  /* ── main loop ── */
  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    const now = performance.now();
    fpsTimes.push(now);
    fpsTimes = fpsTimes.filter((x) => now - x < 1000);
    fpsPill.hidden = false;
    fpsPill.textContent = fpsTimes.length + ' fps';

    let res;
    try { res = landmarker.detectForVideo(video, now); }
    catch { return; }

    const w = video.videoWidth, h = video.videoHeight;
    const lm = res.faceLandmarks && res.faceLandmarks[0];
    const blend = res.faceBlendshapes && res.faceBlendshapes[0];
    const m = lm ? measure(lm, blend, w, h) : null;
    draw(lm, w, h, m);

    if (phase === 'position') {
      const hint = coach(m);
      if (hint) setMsg(hint);
      else if (performance.now() - lastCoach > 850) setMsg('face.msg.position');
      if (m) {
        const nose = lm[IDX.noseTip];
        const centered = nose.x > 0.3 && nose.x < 0.7 && nose.y > 0.25 && nose.y < 0.75;
        stableFrames = (centered && !hint) ? stableFrames + 1 : 0;
        if (stableFrames >= TH.positionFrames) {
          phase = 'baseline'; phaseStart = now;
          setPill('face.pill.baseline'); setMsg('face.msg.baseline');
          speak(VOICE[getLang()].relax);
        }
      } else stableFrames = 0;
      return;
    }

    if (phase === 'baseline') {
      const left = TH.baselineMs - (now - phaseStart);
      setRing(left, TH.baselineMs);
      if (m) frames.rest.push(m);
      if (left <= 0) {
        phase = 'smile'; phaseStart = now;
        setPill('face.pill.smile'); setMsg('face.msg.smile');
        speak(VOICE[getLang()].smile);
        vibrate(80);
      }
      return;
    }

    if (phase === 'smile') {
      const left = TH.smileMs - (now - phaseStart);
      setRing(left, TH.smileMs);
      if (m) frames.smile.push(m);
      if (left <= 0) finish();
    }
  }

  /* ── scoring ── */
  function finish() {
    phase = 'done';
    ringWrap.hidden = true;
    setPill('face.pill.done'); setMsg('face.msg.done');
    vibrate([60, 60, 60]);

    const rest = frames.rest, smile = frames.smile;
    const engaged = smile.filter((f) => f.smileMax > TH.smileEngage);

    const restMouth = median(rest.map((f) => f.mouthAsym));
    const smileMouth = median((engaged.length ? engaged : smile).map((f) => f.mouthAsym));
    const deltaDroop = Math.abs(smileMouth - restMouth);
    const blendAsym = engaged.length ? median(engaged.map((f) => f.blendAsym)) : null;
    const eyeAsym = median(rest.map((f) => f.eyeAsym));
    const signed = engaged.length ? median(engaged.map((f) => f.blendSigned)) : (smileMouth - restMouth);

    /* composite droop score 0..1 */
    let score;
    if (blendAsym != null) {
      score = 0.55 * Math.min(1, blendAsym)
            + 0.30 * Math.min(1, deltaDroop * 25)
            + 0.15 * Math.min(1, eyeAsym * 3);
    } else {
      /* user never smiled hard enough — rely on geometry alone */
      score = 0.70 * Math.min(1, deltaDroop * 25) + 0.30 * Math.min(1, eyeAsym * 3);
    }

    const status = score >= TH.abnormal ? 'abnormal'
                 : score >= TH.borderline ? 'borderline' : 'normal';

    stop(false);
    onResult({
      status,
      score: Math.round(score * 100) / 100,
      method: 'sensor',
      detail: {
        blendAsym: blendAsym != null ? +blendAsym.toFixed(3) : null,
        deltaDroop: +deltaDroop.toFixed(4),
        eyeAsym: +eyeAsym.toFixed(3),
        weakerSide: signed > 0.02 ? 'left' : signed < -0.02 ? 'right' : 'none',
        framesRest: rest.length,
        framesSmile: smile.length,
        smileEngaged: engaged.length,
      },
    });
  }

  /* ── lifecycle ── */
  async function start() {
    if (running) return;
    frames = { rest: [], smile: [] };
    stableFrames = 0;
    setPill('face.pill.setup');
    try {
      setMsg('face.msg.allow');
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch {
      setMsg('face.err.cam');
      obsPanel.hidden = false;
      return;
    }
    video.srcObject = stream;
    await video.play().catch(() => {});
    try {
      setMsg('face.msg.loading');
      await ensureLandmarker();
    } catch {
      setMsg('face.err.model');
      obsPanel.hidden = false;
      stopStream();
      return;
    }
    running = true;
    phase = 'position';
    setPill('face.pill.position'); setMsg('face.msg.position');
    meter.hidden = false;
    loop();
  }

  function stopStream() {
    if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
    video.srcObject = null;
  }

  function stop(clear = true) {
    running = false;
    cancelAnimationFrame(raf);
    stopStream();
    if (clear) {
      ringWrap.hidden = true;
      fpsPill.hidden = true;
      ctx.clearRect(0, 0, overlay.width, overlay.height);
    }
  }

  /* observer fallback: caregiver's visual judgement (clinically valid FAST check) */
  function observerAnswer(ans) {
    stop();
    onResult({
      status: ans === 'yes' ? 'abnormal' : ans === 'no' ? 'normal' : 'borderline',
      score: null,
      method: 'observer',
      detail: { answer: ans },
    });
  }

  return { start, stop, observerAnswer };
}

/* Pre-warm the model in the background (called on app boot when online) */
export async function prewarmFaceModel() {
  try { await ensureLandmarker(); return true; } catch { return false; }
}
