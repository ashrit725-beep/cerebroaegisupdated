/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Eyes Test (BE-FAST "E")
   A guided gross visual-field self-check. The user fixates on a
   center cross while bright dots flash briefly in the four corners
   of the stage in random order; they tap the screen the moment they
   see one. Repeated misses concentrated on ONE side are the classic
   pattern of homonymous hemianopia — the sudden one-sided visual
   field loss of posterior-circulation strokes that F.A.S.T. misses.

   This is a screening aid — a gross check, not perimetry. Thresholds
   are engineering defaults, kept as named constants for tuning.
   ═══════════════════════════════════════════════════════════════ */

import { t } from './i18n.js';
import { $, vibrate } from './ui.js';

const CFG = {
  trials: 8,            // 2 per quadrant
  dotMs: 1000,          // dot visible this long
  graceMs: 380,         // taps shortly after disappearance still count
  gapMinMs: 700,        // randomized inter-trial pause
  gapMaxMs: 1400,
  missAbnSameSide: 2,   // ≥2 misses on the same side → abnormal
};

const QUADS = ['tl', 'tr', 'bl', 'br'];   // left side = tl+bl, right = tr+br

export function createEyesTest({ onDone }) {
  const stage = $('#eyeStage');
  const dot = $('#eyeDot');
  const msg = $('#eyeMsg');
  const startBtn = $('#btnEyeStart');
  const progress = $('#eyeProgress');
  const dvPanel = $('#eyeDoubleVision');
  const obsPanel = $('#eyeObserverPanel');

  let running = false;
  let order = [];
  let idx = 0;
  let dotShownAt = 0;
  let dotVisible = false;
  let awaitingTap = false;
  let hits = [];         // {quad, seen, rt}
  let timers = [];

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function shuffledOrder() {
    const seq = [...QUADS, ...QUADS];
    for (let i = seq.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [seq[i], seq[j]] = [seq[j], seq[i]];
    }
    /* never the same quadrant twice in a row (predictability) */
    for (let i = 1; i < seq.length; i++) {
      if (seq[i] === seq[i - 1]) {
        const k = seq.findIndex((q, x) => x > i && q !== seq[i]);
        if (k > 0) [seq[i], seq[k]] = [seq[k], seq[i]];
      }
    }
    return seq;
  }

  function paintProgress() {
    progress.textContent = `${Math.min(idx + 1, CFG.trials)} / ${CFG.trials}`;
  }

  function begin() {
    running = true;
    order = shuffledOrder();
    idx = 0;
    hits = [];
    startBtn.disabled = true;
    stage.classList.add('live');
    msg.textContent = t('eye.fixate');
    progress.hidden = false;
    later(nextTrial, 1600);
  }

  /* each trial gets a token — a tap invalidates that trial's pending timers,
     so a stale grace-window callback can never double-advance the sequence */
  let trialId = 0;

  function nextTrial() {
    if (!running) return;
    if (idx >= CFG.trials) { finishTrials(); return; }
    paintProgress();
    const myId = ++trialId;
    const quad = order[idx];
    dot.className = 'eye-dot ' + quad;
    dot.hidden = false;
    dotVisible = true;
    awaitingTap = true;
    dotShownAt = performance.now();

    later(() => {
      if (trialId !== myId) return;            // trial already resolved by a tap
      dot.hidden = true;
      dotVisible = false;
      /* grace window: a slightly late tap still counts as seen */
      later(() => {
        if (trialId !== myId || !awaitingTap) return;
        awaitingTap = false;                   // no tap arrived → miss
        hits.push({ quad, seen: false, rt: null });
        idx += 1;
        later(nextTrial, rand(CFG.gapMinMs, CFG.gapMaxMs));
      }, CFG.graceMs);
    }, CFG.dotMs);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function onTap() {
    if (!running || !awaitingTap) return;
    awaitingTap = false;
    trialId += 1;                              // invalidate this trial's timers
    const rt = Math.round(performance.now() - dotShownAt);
    hits.push({ quad: order[idx], seen: true, rt });
    dot.hidden = true;
    dotVisible = false;
    vibrate(30);
    idx += 1;
    later(nextTrial, rand(CFG.gapMinMs, CFG.gapMaxMs));
  }

  function finishTrials() {
    running = false;
    clearTimers();
    stage.classList.remove('live');
    progress.hidden = true;
    const missL = hits.filter((h) => !h.seen && (h.quad === 'tl' || h.quad === 'bl')).length;
    const missR = hits.filter((h) => !h.seen && (h.quad === 'tr' || h.quad === 'br')).length;
    const rts = hits.filter((h) => h.rt != null).map((h) => h.rt);
    const detail = {
      missLeft: missL,
      missRight: missR,
      medianRt: rts.length ? rts.sort((a, b) => a - b)[Math.floor(rts.length / 2)] : null,
    };

    if (missL >= CFG.missAbnSameSide || missR >= CFG.missAbnSameSide) {
      detail.weakerField = missL > missR ? 'left' : 'right';
      msg.textContent = t('eye.done');
      onDone({ status: 'abnormal', score: Math.max(missL, missR), method: 'sensor', detail });
      return;
    }
    if (missL + missR >= 1) {
      /* an isolated lapse can be attention — flag as borderline, not alarm */
      msg.textContent = t('eye.done');
      onDone({ status: 'borderline', score: missL + missR, method: 'sensor', detail });
      return;
    }
    /* all dots seen → one last self-report: sudden double vision / blur? */
    msg.textContent = t('eye.done');
    dvPanel.hidden = false;
    pendingDetail = detail;
  }

  let pendingDetail = null;
  function doubleVisionAnswer(ans) {
    dvPanel.hidden = true;
    const detail = { ...(pendingDetail || {}), doubleVision: ans };
    onDone({
      status: ans === 'yes' ? 'abnormal' : 'normal',
      score: 0,
      method: 'sensor',
      detail,
    });
  }

  /* observer / no-screen fallback */
  function observerAnswer(ans) {
    running = false;
    clearTimers();
    onDone({
      status: ans === 'yes' ? 'abnormal' : ans === 'no' ? 'normal' : 'borderline',
      score: null,
      method: 'observer',
      detail: { answer: ans },
    });
  }

  function stop() {
    running = false;
    clearTimers();
    stage.classList.remove('live');
    dot.hidden = true;
  }

  function reset() {
    stop();
    startBtn.disabled = false;
    msg.textContent = t('eye.intro.body');
    progress.hidden = true;
    dvPanel.hidden = true;
    hits = [];
    idx = 0;
  }

  stage.addEventListener('pointerdown', onTap);

  return { begin, observerAnswer, doubleVisionAnswer, reset, stop };
}
