/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Composite F.A.S.T. Risk Engine
   Clinical rule: ≥2 positive biometric markers → treat as an acute
   neurological emergency (matches the app's One-Touch Relay spec).
   ═══════════════════════════════════════════════════════════════ */

const WEIGHT = { abnormal: 1, borderline: 0.5, normal: 0, skipped: 0 };

/**
 * results = { face:{status,...}, arm:{status,...}, speech:{status,...}, tlkw }
 * → { level: 'critical'|'urgent'|'caution'|'clear', abnormalCount, positives:[] }
 */
export function composeRisk(results) {
  const tests = ['face', 'arm', 'speech'];
  let abnormalCount = 0;
  let borderlineCount = 0;
  let skippedCount = 0;
  const positives = [];

  for (const k of tests) {
    const r = results[k];
    const st = r ? r.status : 'skipped';
    if (st === 'abnormal') { abnormalCount += 1; positives.push(k); }
    else if (st === 'borderline') borderlineCount += 1;
    else if (st === 'skipped' || !r) skippedCount += 1;
  }

  const weighted = tests.reduce(
    (s, k) => s + WEIGHT[(results[k] && results[k].status) || 'skipped'], 0);

  let level;
  if (abnormalCount >= 2 || (abnormalCount >= 1 && borderlineCount >= 2)) level = 'critical';
  else if (abnormalCount === 1) level = 'urgent';
  else if (borderlineCount >= 1) level = 'caution';
  else level = 'clear';

  return { level, abnormalCount, borderlineCount, skippedCount, weighted, positives };
}

/* Short machine summary used in the emergency SMS ("F+ A+ S-") */
export function shortSummary(results, lang) {
  const mark = (r) => {
    const st = r ? r.status : 'skipped';
    return st === 'abnormal' ? '+' : st === 'borderline' ? '?' : st === 'skipped' ? 'x' : '-';
  };
  const L = lang === 'es'
    ? { f: 'Cara', a: 'Brazo', s: 'Habla' }
    : { f: 'Face', a: 'Arm', s: 'Speech' };
  return `${L.f}${mark(results.face)} ${L.a}${mark(results.arm)} ${L.s}${mark(results.speech)}`;
}
