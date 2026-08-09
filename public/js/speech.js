/* ═══════════════════════════════════════════════════════════════
   CerebroAegis — Speech Slur Diagnostic (F.A.S.T. "S")
   The user reads a randomized standardized phrase.
   · Online + OpenAI key → server-proxied Whisper transcription:
     word-error-rate vs the target phrase + segment confidences.
   · Offline → real on-device acoustic analysis via WebAudio:
     syllable rate, pause structure, voiced ratio.
   ═══════════════════════════════════════════════════════════════ */

import { t, getLang, PHRASES } from './i18n.js';
import { $, vibrate } from './ui.js';
import { getCapabilities, transcribe } from './api.js';

const CFG = {
  maxMs: 12000,
  minMs: 2500,
  /* offline acoustic thresholds */
  minSyllRate: 2.1,      // syllables/sec of voiced time; dysarthric speech is slower
  maxLongPauses: 3,      // >400 ms gaps inside the utterance
  minVoicedRatio: 0.42,
  /* online (Whisper) thresholds */
  werAbn: 0.45,
  werBorder: 0.22,
  logProbPoor: -0.9,
};

export function pickPhrase() {
  const bank = PHRASES[getLang()] || PHRASES.en;
  return bank[Math.floor(Math.random() * bank.length)];
}

/* ── word-error-rate (Levenshtein over normalized words) ── */
function normWords(s) {
  return s.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zñ0-9' ]+/gi, ' ')
    .split(/\s+/).filter(Boolean);
}

export function wordErrorRate(target, heard) {
  const a = normWords(target), b = normWords(heard);
  if (!a.length) return 1;
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return Math.min(1, dp[a.length][b.length] / a.length);
}

/* per-word alignment for the diff chips UI */
export function alignWords(target, heard) {
  const a = normWords(target), b = normWords(heard);
  const bSet = new Set(b);
  return a.map((w) => ({ word: w, hit: bSet.has(w) }));
}

/* ── offline acoustic analysis (real DSP, fully on-device) ── */
async function analyzeAcoustics(blob) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const buf = await ac.decodeAudioData(await blob.arrayBuffer());
    const data = buf.getChannelData(0);
    const sr = buf.sampleRate;
    const hop = Math.round(sr * 0.03);           // 30 ms frames
    const rms = [];
    for (let i = 0; i + hop <= data.length; i += hop) {
      let s = 0;
      for (let j = i; j < i + hop; j++) s += data[j] * data[j];
      rms.push(Math.sqrt(s / hop));
    }
    if (rms.length < 10) return null;

    const sorted = [...rms].sort((x, y) => x - y);
    const p90 = sorted[Math.floor(sorted.length * 0.9)];
    const noise = sorted[Math.floor(sorted.length * 0.1)];
    const thr = Math.max(noise * 2.5, p90 * 0.22);
    const voiced = rms.map((v) => v > thr);

    /* trim leading/trailing silence */
    let first = voiced.indexOf(true), last = voiced.lastIndexOf(true);
    if (first < 0 || last - first < 8) return null;
    const core = voiced.slice(first, last + 1);
    const coreRms = rms.slice(first, last + 1);

    const frameMs = 30;
    const voicedFrames = core.filter(Boolean).length;
    const voicedRatio = voicedFrames / core.length;

    /* internal pauses > 400 ms */
    let pauses = 0, run = 0;
    for (const v of core) {
      if (!v) { run += 1; }
      else { if (run * frameMs > 400) pauses += 1; run = 0; }
    }

    /* syllable-ish energy peaks: local maxima above threshold, ≥120 ms apart */
    let peaks = 0, lastPeak = -10;
    for (let i = 1; i < coreRms.length - 1; i++) {
      if (core[i] && coreRms[i] > coreRms[i - 1] && coreRms[i] >= coreRms[i + 1]
          && (i - lastPeak) * frameMs >= 120) {
        peaks += 1; lastPeak = i;
      }
    }
    const voicedSec = (voicedFrames * frameMs) / 1000;
    const syllRate = voicedSec > 0.3 ? peaks / voicedSec : 0;

    return {
      durationSec: +((core.length * frameMs) / 1000).toFixed(2),
      voicedRatio: +voicedRatio.toFixed(2),
      longPauses: pauses,
      syllablePeaks: peaks,
      syllRate: +syllRate.toFixed(2),
    };
  } catch {
    return null;
  } finally {
    ac.close().catch(() => {});
  }
}

/* ── recorder with live waveform ── */
export function createSpeechTest({ onResult }) {
  const waveCanvas = $('#spWave');
  const wctx = waveCanvas.getContext('2d');
  const recordBtn = $('#btnSpRecord');
  const recordLabel = recordBtn.querySelector('span');
  const analysisCard = $('#spAnalysis');
  const analysisTitle = $('#spAnalysisTitle');
  const spin = $('#spSpin');
  const transcriptBox = $('#spTranscriptBox');
  const transcriptEl = $('#spTranscript');
  const chipsEl = $('#spWordChips');
  const obsPanel = $('#spObserverPanel');

  let phrase = '';
  let lastBlobUrl = null;
  let stream = null, rec = null, chunks = [];
  let analyser = null, audioCtx = null, raf = 0;
  let startedAt = 0, maxTimer = null;
  let recording = false;

  function setPhrase(p) { phrase = p; $('#spPhrase').textContent = p; }

  function drawWave() {
    if (!analyser) return;
    raf = requestAnimationFrame(drawWave);
    const w = waveCanvas.width = waveCanvas.clientWidth * (window.devicePixelRatio || 1);
    const h = waveCanvas.height;
    const arr = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(arr);
    wctx.clearRect(0, 0, w, h);
    const bars = 48, step = Math.floor(arr.length / bars);
    const bw = w / bars;
    for (let i = 0; i < bars; i++) {
      const v = arr[i * step] / 255;
      const bh = Math.max(3, v * (h - 12));
      const grad = wctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, '#4F46E5');
      grad.addColorStop(1, '#22D3EE');
      wctx.fillStyle = recording ? grad : 'rgba(255,255,255,.18)';
      const x = i * bw + bw * 0.18;
      wctx.beginPath();
      wctx.roundRect(x, (h - bh) / 2, bw * 0.64, bh, 4);
      wctx.fill();
    }
  }

  async function toggleRecord() {
    if (recording) { stopRecording(); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: true, noiseSuppression: true, autoGainControl: true,
      } });
    } catch {
      analysisCard.hidden = true;
      obsPanel.hidden = false;
      recordLabel.textContent = t('sp.err.mic');
      return;
    }

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    drawWave();

    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', '']
      .find((m) => m === '' || MediaRecorder.isTypeSupported(m));
    chunks = [];
    rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = handleStop;
    rec.start(250);
    startedAt = performance.now();
    recording = true;
    vibrate(60);
    recordBtn.classList.remove('btn-primary');
    recordBtn.classList.add('btn-danger');
    recordLabel.textContent = t('sp.stop');
    maxTimer = setTimeout(() => stopRecording(), CFG.maxMs);
  }

  function stopRecording() {
    if (!recording) return;
    recording = false;
    clearTimeout(maxTimer);
    try { rec.state !== 'inactive' && rec.stop(); } catch { /* already stopped */ }
  }

  function releaseAudio() {
    cancelAnimationFrame(raf);
    analyser = null;
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
  }

  async function handleStop() {
    releaseAudio();
    recordBtn.classList.add('btn-primary');
    recordBtn.classList.remove('btn-danger');
    recordLabel.textContent = t('sp.record');

    const elapsed = performance.now() - startedAt;
    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
    if (elapsed < CFG.minMs || blob.size < 4000) {
      analysisCard.hidden = false;
      spin.hidden = true;
      transcriptBox.hidden = true;
      analysisTitle.textContent = t('sp.tooShort');
      return;
    }

    analysisCard.hidden = false;
    spin.hidden = false;
    transcriptBox.hidden = true;
    analysisTitle.textContent = t('sp.analyzing');
    vibrate(40);

    /* keep the recording for listen-back */
    if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    lastBlobUrl = URL.createObjectURL(blob);
    const pbRow = $('#spPlaybackRow');
    const player = $('#spPlayer');
    if (pbRow && player) { player.src = lastBlobUrl; pbRow.hidden = false; }

    const caps = getCapabilities();
    let result = null;

    if (caps.online && caps.whisper) {
      try { result = await analyzeOnline(blob); }
      catch { result = null; }
    }
    if (!result) result = await analyzeOffline(blob);

    spin.hidden = true;
    onResult(result);
  }

  async function analyzeOnline(blob) {
    const tr = await transcribe(blob, blob.type);
    const heard = (tr.text || '').trim();
    const wer = wordErrorRate(phrase, heard);
    const segs = tr.segments || [];
    const avgLogProb = segs.length
      ? segs.reduce((s, x) => s + (x.avg_logprob ?? 0), 0) / segs.length : 0;
    const durSec = tr.duration || 0;
    const words = normWords(heard).length;
    const wpm = durSec > 0.5 ? Math.round((words / durSec) * 60) : null;

    let score = wer;
    if (avgLogProb < CFG.logProbPoor) score = Math.min(1, score + 0.15);

    const status = heard.length === 0 ? 'abnormal'
      : score >= CFG.werAbn ? 'abnormal'
      : score >= CFG.werBorder ? 'borderline' : 'normal';

    /* transcript diff UI */
    analysisTitle.textContent = t('sp.onlineNote');
    transcriptBox.hidden = false;
    transcriptEl.textContent = heard || '—';
    chipsEl.innerHTML = alignWords(phrase, heard)
      .map((w) => `<span class="chip-opt ${w.hit ? 'sel' : ''}" style="min-height:40px;padding:7px 12px;${w.hit ? '' : 'border-color:var(--danger);color:var(--danger);background:var(--danger-soft)'}">${w.word}</span>`)
      .join('');

    return {
      status,
      score: +wer.toFixed(2),
      method: 'ai',
      detail: {
        engine: 'whisper', phrase, heard, wer: +wer.toFixed(2),
        avgLogProb: +avgLogProb.toFixed(2), wpm,
      },
    };
  }

  async function analyzeOffline(blob) {
    const ac = await analyzeAcoustics(blob);
    analysisTitle.textContent = t('sp.offlineNote');
    if (!ac) {
      obsPanel.hidden = false;
      return { status: 'borderline', score: null, method: 'sensor',
               detail: { engine: 'acoustic', phrase, note: 'analysis-failed' } };
    }
    let flags = 0;
    if (ac.syllRate < CFG.minSyllRate) flags += 1;
    if (ac.longPauses > CFG.maxLongPauses) flags += 1;
    if (ac.voicedRatio < CFG.minVoicedRatio) flags += 1;

    const status = flags >= 2 ? 'abnormal' : flags === 1 ? 'borderline' : 'normal';
    return {
      status,
      score: flags,
      method: 'sensor',
      detail: { engine: 'acoustic', phrase, ...ac, flags },
    };
  }

  function observerAnswer(ans) {
    stopRecording();
    releaseAudio();
    onResult({
      status: ans === 'yes' ? 'abnormal' : ans === 'no' ? 'normal' : 'borderline',
      score: null,
      method: 'observer',
      detail: { answer: ans },
    });
  }

  function reset() {
    stopRecording();
    releaseAudio();
    setPhrase(pickPhrase());
    const pbRow = $('#spPlaybackRow');
    if (pbRow) pbRow.hidden = true;
    if (lastBlobUrl) { URL.revokeObjectURL(lastBlobUrl); lastBlobUrl = null; }
    analysisCard.hidden = true;
    obsPanel.hidden = true;
    transcriptBox.hidden = true;
    recordBtn.classList.add('btn-primary');
    recordBtn.classList.remove('btn-danger');
    recordLabel.textContent = t('sp.record');
    wctx.clearRect(0, 0, waveCanvas.width, waveCanvas.height);
  }

  return { toggleRecord, observerAnswer, reset, stop: () => { stopRecording(); releaseAudio(); } };
}
