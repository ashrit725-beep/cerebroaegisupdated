/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Arm Drift Test (pronator drift, F.A.S.T. "A")
   Uses real device inertial sensors: the phone rests flat on the
   outstretched palm; deviceorientation gives pitch (beta) and roll
   (gamma). A weak arm sinks (pitch grows) and pronates (roll grows).
   Both arms are tested; unilateral asymmetry is the clinical marker.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang, VOICE } from './i18n.js';
import { $, speak, vibrate } from './ui.js';

const CFG = {
  holdMs: 10000,
  settleMs: 1500,       // ignore the first moments while the arm settles
  smoothN: 12,          // rolling-average window (~0.2 s at 60 Hz)
  driftAbn: 14,         // degrees of sustained pitch drop → clearly weak
  driftBorder: 8,
  asymAbn: 8,           // between-arm difference in degrees
  asymBorder: 5,
  pronAbn: 20,          // roll change (palm turning) in degrees
};

const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

export function hasMotionSensors() {
  return 'DeviceOrientationEvent' in window;
}

export function needsPermission() {
  return typeof DeviceOrientationEvent !== 'undefined'
      && typeof DeviceOrientationEvent.requestPermission === 'function';
}

export async function requestSensorPermission() {
  try {
    const r = await DeviceOrientationEvent.requestPermission();
    return r === 'granted';
  } catch { return false; }
}

export function createArmTest({ onArmDone, onAllDone }) {
  const title = $('#armTitle');
  const instr = $('#armInstr');
  const startBtn = $('#btnArmStart');
  const startLabel = $('#btnArmStartLabel');
  const liveVal = $('#armSensorVal');
  const obsPanel = $('#armObserverPanel');
  const countEl = $('#armCountdown');

  let currentArm = 'left';
  let samples = [];          // {t, beta, gamma}
  let listening = false;
  let timer = null;
  let tickTimer = null;
  let results = {};          // {left:{...}, right:{...}}
  let gotSample = false;

  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    gotSample = true;
    samples.push({ t: performance.now(), beta: e.beta, gamma: e.gamma });
    const disp = samples.length > CFG.smoothN
      ? mean(samples.slice(-CFG.smoothN).map((s) => s.beta))
      : e.beta;
    liveVal.hidden = false;
    liveVal.textContent = disp.toFixed(1) + '°';
  }

  function analyzeArm() {
    /* baseline = smoothed orientation after settling */
    const t0 = samples.length ? samples[0].t : 0;
    const settled = samples.filter((s) => s.t - t0 > CFG.settleMs);
    if (settled.length < 20) return null; // sensor produced no usable data

    const base = settled.slice(0, CFG.smoothN * 2);
    const baseBeta = mean(base.map((s) => s.beta));
    const baseGamma = mean(base.map((s) => s.gamma));

    /* rolling mean series → max sustained deviation (not single-frame spikes) */
    let maxDrop = 0, maxPron = 0;
    for (let i = CFG.smoothN; i <= settled.length; i++) {
      const win = settled.slice(i - CFG.smoothN, i);
      const dBeta = Math.abs(mean(win.map((s) => s.beta)) - baseBeta);
      const dGamma = Math.abs(mean(win.map((s) => s.gamma)) - baseGamma);
      if (dBeta > maxDrop) maxDrop = dBeta;
      if (dGamma > maxPron) maxPron = dGamma;
    }
    return { drift: +maxDrop.toFixed(1), pronation: +maxPron.toFixed(1), n: settled.length };
  }

  function beginHold() {
    samples = [];
    gotSample = false;
    listening = true;
    window.addEventListener('deviceorientation', onOrient);

    speak(currentArm === 'left' ? VOICE[getLang()].armLeft : VOICE[getLang()].armRight);
    title.textContent = t(currentArm === 'left' ? 'arm.get.left' : 'arm.get.right');
    instr.textContent = t('arm.hold');
    startBtn.disabled = true;

    /* 3-second get-ready, then the 10-second hold with per-second haptic+count */
    let remain = Math.round(CFG.holdMs / 1000);
    setTimeout(() => {
      /* verify sensors actually fire (desktop browsers expose the API but send nothing) */
      if (!gotSample) {
        stopListening();
        startBtn.disabled = false;
        title.textContent = t('arm.err');
        obsPanel.hidden = false;
        return;
      }
      samples = []; // discard get-ready motion; hold starts now
      vibrate(120);
      speak(VOICE[getLang()].armHold);
      liveVal.style.color = 'var(--brand)';

      countEl.hidden = false;
      countEl.textContent = remain + t('arm.secs');
      tickTimer = setInterval(() => {
        remain -= 1;
        countEl.textContent = Math.max(0, remain) + t('arm.secs');
        countEl.style.setProperty('--p', String(1 - remain / (CFG.holdMs / 1000)));
        if (remain > 0 && remain <= 3) vibrate(40);
      }, 1000);

      timer = setTimeout(() => finishArm(), CFG.holdMs);
    }, 3000);
  }

  function stopListening() {
    listening = false;
    window.removeEventListener('deviceorientation', onOrient);
    clearTimeout(timer); clearInterval(tickTimer);
  }

  function finishArm() {
    stopListening();
    vibrate([70, 60, 70]);
    speak(VOICE[getLang()].armDone);
    liveVal.hidden = true;
    countEl.hidden = true;
    countEl.style.removeProperty('--p');

    const a = analyzeArm();
    results[currentArm] = a || { drift: null, pronation: null, n: 0 };
    onArmDone && onArmDone(currentArm, results[currentArm]);

    if (currentArm === 'left') {
      currentArm = 'right';
      title.textContent = t('arm.done.one');
      instr.textContent = t('arm.intro.body');
      startLabel.textContent = t('arm.start.right');
      startBtn.disabled = false;
    } else {
      title.textContent = t('arm.done.all');
      startBtn.disabled = true;
      finishAll();
    }
  }

  function finishAll() {
    const L = results.left, R = results.right;
    const valid = L && R && L.drift != null && R.drift != null;
    let status = 'normal', detail = { left: L, right: R };

    if (!valid) {
      status = 'borderline';
      detail.note = 'incomplete-sensor-data';
    } else {
      const asym = Math.abs(L.drift - R.drift);
      const worst = Math.max(L.drift, R.drift);
      const pronAsym = Math.abs((L.pronation || 0) - (R.pronation || 0));
      detail.asym = +asym.toFixed(1);
      detail.pronAsym = +pronAsym.toFixed(1);

      if (asym >= CFG.asymAbn || (worst >= CFG.driftAbn && asym >= CFG.asymBorder) || pronAsym >= CFG.pronAbn) {
        status = 'abnormal';
      } else if (asym >= CFG.asymBorder || worst >= CFG.driftAbn) {
        status = 'borderline';
      }
      detail.weakerSide = L.drift > R.drift ? 'left' : R.drift > L.drift ? 'right' : 'none';
    }

    onAllDone({
      status,
      score: valid ? detail.asym : null,
      method: 'sensor',
      detail,
    });
  }

  /* observer fallback — the classic bedside pronator-drift check */
  let obsTimerId = null;
  function runObserverTimer() {
    const cd = $('#armObsCountdown');
    cd.hidden = false;
    let n = 10;
    cd.textContent = n;
    speak(VOICE[getLang()].armHold);
    clearInterval(obsTimerId);
    obsTimerId = setInterval(() => {
      n -= 1;
      cd.textContent = n;
      if (n <= 0) {
        clearInterval(obsTimerId);
        cd.textContent = '✓';
        vibrate([70, 60, 70]);
        speak(VOICE[getLang()].armDone);
      }
    }, 1000);
  }

  function observerAnswer(ans) {
    stopListening();
    clearInterval(obsTimerId);
    onAllDone({
      status: ans === 'yes' ? 'abnormal' : ans === 'no' ? 'normal' : 'borderline',
      score: null,
      method: 'observer',
      detail: { answer: ans },
    });
  }

  function reset() {
    stopListening();
    clearInterval(obsTimerId);
    currentArm = 'left';
    results = {};
    startBtn.disabled = false;
    startLabel.textContent = t('arm.start.left');
    title.textContent = t('arm.intro.title');
    instr.textContent = t('arm.intro.body');
    liveVal.hidden = true;
    liveVal.style.color = '';
    countEl.hidden = true;
  }

  return { beginHold, observerAnswer, runObserverTimer, reset, stop: stopListening };
}
