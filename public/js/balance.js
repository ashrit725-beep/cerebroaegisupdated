/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Balance Test (BE-FAST "B")
   Real postural-sway measurement: the user stands still holding the
   phone flat against their chest for 10 seconds. The accelerometer
   (devicemotion) streams total acceleration; excessive sway or a
   sudden stumble is the marker. Sudden loss of balance accompanies
   posterior-circulation strokes that classic F.A.S.T. misses.

   Thresholds are engineering defaults chosen from posturography
   conventions — NOT clinically validated. Kept as named constants
   for tuning during validation studies.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang, VOICE } from './i18n.js';
import { $, speak, vibrate } from './ui.js';

const CFG = {
  holdMs: 10000,
  settleMs: 1500,      // ignore the settle-in period
  smoothN: 10,         // rolling window (~0.17 s at 60 Hz)
  swayAbn: 1.6,        // sustained deviation of |a| from baseline (m/s²) → clearly unstable
  swayBorder: 0.85,
  minSamples: 40,      // fewer → sensor produced no usable data
};

const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

export function hasMotionSensors() {
  return 'DeviceMotionEvent' in window;
}

export function needsMotionPermission() {
  return typeof DeviceMotionEvent !== 'undefined'
      && typeof DeviceMotionEvent.requestPermission === 'function';
}

export async function requestMotionPermission() {
  try {
    const r = await DeviceMotionEvent.requestPermission();
    return r === 'granted';
  } catch { return false; }
}

export function createBalanceTest({ onDone }) {
  const title = $('#balTitle');
  const instr = $('#balInstr');
  const startBtn = $('#btnBalStart');
  const liveVal = $('#balSensorVal');
  const countEl = $('#balCountdown');
  const obsPanel = $('#balObserverPanel');

  let samples = [];      // {t, mag}
  let listening = false;
  let timer = null, tickTimer = null;
  let gotSample = false;

  function onMotion(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    gotSample = true;
    const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    samples.push({ t: performance.now(), mag });
    if (samples.length % 6 === 0) {
      const disp = mean(samples.slice(-CFG.smoothN).map((s) => s.mag));
      liveVal.hidden = false;
      liveVal.textContent = disp.toFixed(1) + ' m/s²';
    }
  }

  function analyze() {
    const t0 = samples.length ? samples[0].t : 0;
    const settled = samples.filter((s) => s.t - t0 > CFG.settleMs);
    if (settled.length < CFG.minSamples) return null;
    const base = mean(settled.slice(0, CFG.smoothN * 2).map((s) => s.mag));
    let maxDev = 0;
    const devs = [];
    for (let i = CFG.smoothN; i <= settled.length; i++) {
      const win = settled.slice(i - CFG.smoothN, i);
      const dev = Math.abs(mean(win.map((s) => s.mag)) - base);
      devs.push(dev);
      if (dev > maxDev) maxDev = dev;
    }
    /* rms sway: overall unsteadiness; maxDev: single stumble/lurch */
    const rms = Math.sqrt(mean(devs.map((d) => d * d)));
    return { sway: +maxDev.toFixed(2), rms: +rms.toFixed(2), n: settled.length };
  }

  function begin() {
    samples = [];
    gotSample = false;
    listening = true;
    window.addEventListener('devicemotion', onMotion);

    speak(VOICE[getLang()].balStart);
    title.textContent = t('bal.get');
    instr.textContent = t('bal.hold');
    startBtn.disabled = true;

    let remain = Math.round(CFG.holdMs / 1000);
    setTimeout(() => {
      if (!gotSample) {
        stop();
        startBtn.disabled = false;
        title.textContent = t('bal.err');
        obsPanel.hidden = false;
        return;
      }
      samples = [];             // discard get-ready motion
      vibrate(120);
      countEl.hidden = false;
      countEl.textContent = remain + t('arm.secs');
      tickTimer = setInterval(() => {
        remain -= 1;
        countEl.textContent = Math.max(0, remain) + t('arm.secs');
        countEl.style.setProperty('--p', String(1 - remain / (CFG.holdMs / 1000)));
        if (remain > 0 && remain <= 3) vibrate(40);
      }, 1000);
      timer = setTimeout(finish, CFG.holdMs);
    }, 3000);
  }

  function stop() {
    listening = false;
    window.removeEventListener('devicemotion', onMotion);
    clearTimeout(timer); clearInterval(tickTimer);
  }

  function finish() {
    stop();
    vibrate([70, 60, 70]);
    speak(VOICE[getLang()].balDone);
    liveVal.hidden = true;
    countEl.hidden = true;
    countEl.style.removeProperty('--p');
    title.textContent = t('bal.done');

    const a = analyze();
    let status = 'borderline';
    const detail = a || { note: 'incomplete-sensor-data' };
    if (a) {
      if (a.sway >= CFG.swayAbn) status = 'abnormal';
      else if (a.sway >= CFG.swayBorder) status = 'borderline';
      else status = 'normal';
    }
    onDone({ status, score: a ? a.sway : null, method: 'sensor', detail });
  }

  /* observer fallback — the bedside balance check */
  function observerAnswer(ans) {
    stop();
    onDone({
      status: ans === 'yes' ? 'abnormal' : ans === 'no' ? 'normal' : 'borderline',
      score: null,
      method: 'observer',
      detail: { answer: ans },
    });
  }

  /* "cannot stand safely" is itself the finding */
  function cannotStand() {
    stop();
    onDone({ status: 'abnormal', score: null, method: 'observer', detail: { answer: 'cannot-stand' } });
  }

  function reset() {
    stop();
    startBtn.disabled = false;
    title.textContent = t('bal.intro.title');
    instr.textContent = t('bal.intro.body');
    liveVal.hidden = true;
    countEl.hidden = true;
  }

  return { begin, observerAnswer, cannotStand, reset, stop };
}
