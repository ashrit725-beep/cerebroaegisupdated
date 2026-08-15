/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Composite BE-FAST Risk Engine
   Five biometric markers: Balance, Eyes, Face, Arms, Speech.
   Clinical rule: ≥2 positive markers → treat as an acute
   neurological emergency (matches the app's One-Touch Relay spec).
   Balance & Eyes extend classic F.A.S.T. to catch posterior-
   circulation strokes; both are optional and weigh in only when run.
   ═══════════════════════════════════════════════════════════════ */

const WEIGHT = { abnormal: 1, borderline: 0.5, normal: 0, skipped: 0 };

export const TEST_KEYS = ['face', 'arm', 'speech', 'balance', 'eyes'];

/**
 * results = { face:{status,...}, arm:{...}, speech:{...}, balance:{...}, eyes:{...}, tlkw }
 * → { level: 'critical'|'urgent'|'caution'|'clear', abnormalCount, positives:[] }
 */
export function composeRisk(results) {
  let abnormalCount = 0;
  let borderlineCount = 0;
  let skippedCount = 0;
  const positives = [];

  for (const k of TEST_KEYS) {
    const r = results[k];
    const st = r ? r.status : 'skipped';
    if (st === 'abnormal') { abnormalCount += 1; positives.push(k); }
    else if (st === 'borderline') borderlineCount += 1;
    else if (st === 'skipped' || !r) skippedCount += 1;
  }

  const weighted = TEST_KEYS.reduce(
    (s, k) => s + WEIGHT[(results[k] && results[k].status) || 'skipped'], 0);

  let level;
  if (abnormalCount >= 2 || (abnormalCount >= 1 && borderlineCount >= 2)) level = 'critical';
  else if (abnormalCount === 1) level = 'urgent';
  else if (borderlineCount >= 1) level = 'caution';
  else level = 'clear';

  return { level, abnormalCount, borderlineCount, skippedCount, weighted, positives };
}

/* Short machine summary used in the emergency SMS ("Face+ Arm- Speech- Bal x Eyes-").
   Balance/Eyes are appended only when they were actually run — the SMS stays short. */
export function shortSummary(results, lang) {
  const mark = (r) => {
    const st = r ? r.status : 'skipped';
    return st === 'abnormal' ? '+' : st === 'borderline' ? '?' : st === 'skipped' ? 'x' : '-';
  };
  const L = lang === 'es'
    ? { face: 'Cara', arm: 'Brazo', speech: 'Habla', balance: 'Equil', eyes: 'Ojos' }
    : { face: 'Face', arm: 'Arm', speech: 'Speech', balance: 'Bal', eyes: 'Eyes' };
  const parts = [`${L.face}${mark(results.face)}`, `${L.arm}${mark(results.arm)}`, `${L.speech}${mark(results.speech)}`];
  for (const k of ['balance', 'eyes']) {
    if (results[k] && results[k].status !== 'skipped') parts.push(`${L[k]}${mark(results[k])}`);
  }
  return parts.join(' ');
}

/* ── Last-Known-Well symptom clock ──
   tlkw answer → estimated minutes since onset (midpoint of the bracket).
   Honest engineering estimates: shown as "~" and labeled estimated. */
const TLKW_EST_MIN = { now: 5, lt1h: 30, '1to3h': 120, '3to45h': 225, gt45h: 360, unknown: null };

export function tlkwEstimate(tlkw, answeredAt) {
  const est = TLKW_EST_MIN[tlkw];
  if (est == null || !answeredAt) return null;
  return { onsetTs: answeredAt - est * 60_000, estimated: true };
}

/* elapsed minutes → { label:"1h 24m", inWindow:boolean|null }
   4.5 h = the classic IV-thrombolysis decision window ("time is brain"). */
export function symptomClock(onsetTs, now = Date.now()) {
  if (!onsetTs) return null;
  const mins = Math.max(0, Math.round((now - onsetTs) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return {
    mins,
    label: h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`,
    inWindow: mins <= 270,               // ≤ 4.5 h
    nearEdge: mins > 210 && mins <= 270, // last hour of the window
  };
}
