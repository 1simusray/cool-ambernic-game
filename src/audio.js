// Tiny WebAudio synth — no assets, all bleeps generated. Safe before unlock.
let ctx = null, muted = false;
export function setMuted(m) {
  muted = m;
  if (ctx && musicGain) musicGain.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.06);
}
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ } }
  if (!ctx) return;
  const p = ctx.resume();
  if (p?.then) p.then(() => startMusic()).catch(() => {});
  else if (ctx.state === 'running') startMusic();
}
function tone(freq, dur = 0.12, type = 'square', vol = 0.08, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function noise(dur = 0.18, vol = 0.1) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(g).connect(ctx.destination); s.start(t);
}
// ── Generative soundtrack ────────────────────────────────────────────────
// A slow, dark, endless loop — no audio files. A wandering A-minor
// pentatonic pluck melody drifts over an Am–F–Dm–E pad progression with a
// dotted-eighth cave echo, a heartbeat sub pulse, and the odd distant
// bell. Depth and bosses thicken it: denser melody, extra pulse, and the
// whole progression creeps down a semitone every 5 floors.
let musicGain = null, echoSend = null, musicTimer = null;
let nextStep = 0, stepIdx = 0, melodyIdx = 4, moodDepth = 1, bossMood = false;
const BPM = 76, STEP = 60 / BPM / 2, BAR = STEP * 8;
const CHORDS = [110, 87.31, 73.42, 82.41]; // Am – F – Dm – E (Hz)
const SCALE = [0, 3, 5, 7, 10];            // A minor pentatonic (semitones)
export function setMusicDepth(depth, boss = false) { moodDepth = Math.max(1, depth || 1); bossMood = !!boss; }
function ensureMusicBus() {
  if (musicGain || !ctx) return;
  musicGain = ctx.createGain(); musicGain.gain.value = muted ? 0 : 0.85; musicGain.connect(ctx.destination);
  const delay = ctx.createDelay(1); delay.delayTime.value = STEP * 0.75;
  const fb = ctx.createGain(); fb.gain.value = 0.34;
  const wet = ctx.createGain(); wet.gain.value = 0.3;
  echoSend = ctx.createGain();
  echoSend.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(musicGain);
}
function mTone(freq, t, dur, type, vol, { echo = false, cutoff = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  let node = o;
  if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); node = f; }
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(g).connect(musicGain);
  if (echo) g.connect(echoSend);
  o.start(t); o.stop(t + dur + 0.05);
}
function mPad(root, t, vol) {
  for (const [mult, det] of [[2, -5], [2, 4], [3, 0]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = root * mult; o.detune.value = det;
    f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 1.1);
    g.gain.setValueAtTime(vol, t + BAR - 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + BAR + 0.4);
    o.connect(f).connect(g).connect(musicGain);
    o.start(t); o.stop(t + BAR + 0.5);
  }
}
function scheduleStep(s, t) {
  if (muted) return;
  const shift = -Math.min(4, Math.floor((moodDepth - 1) / 5)); // creep down per 5 floors
  const root = CHORDS[Math.floor(s / 8) % 4] * Math.pow(2, shift / 12);
  const barPos = s % 8;
  if (barPos === 0) mPad(root, t, bossMood ? 0.032 : 0.024);
  if (barPos === 0 || barPos === 4 || (bossMood && barPos % 2 === 0) || (moodDepth >= 5 && barPos === 6))
    mTone(root / 2, t, 0.3, 'sine', bossMood ? 0.11 : 0.08); // heartbeat pulse
  const density = bossMood ? 0.62 : moodDepth >= 5 ? 0.5 : 0.38;
  if (Math.random() < density) {
    let move = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
    if (melodyIdx <= 0) move = Math.abs(move); else if (melodyIdx >= 9) move = -Math.abs(move);
    melodyIdx = Math.max(0, Math.min(9, melodyIdx + move));
    const semi = SCALE[melodyIdx % 5] + 12 * Math.floor(melodyIdx / 5);
    const freq = root * 4 * Math.pow(2, semi / 12);
    mTone(freq, t, 0.42, 'triangle', 0.08, { echo: true, cutoff: 2400 });
    mTone(freq * 2, t, 0.16, 'sine', 0.018, { echo: true });
  }
  if ((barPos === 0 || barPos === 4) && Math.random() < 0.09) { // distant bell
    const bell = root * 8 * Math.pow(2, SCALE[Math.floor(Math.random() * 5)] / 12);
    mTone(bell, t, 1.9, 'sine', 0.04, { echo: true });
    mTone(bell * 2.4, t, 0.7, 'sine', 0.012, { echo: true });
  }
}
function startMusic() {
  if (!ctx || musicTimer) return;
  ensureMusicBus();
  nextStep = ctx.currentTime + 0.08; stepIdx = 0;
  musicTimer = setInterval(() => {
    if (!ctx) return;
    if (nextStep < ctx.currentTime - 0.1) nextStep = ctx.currentTime + 0.05; // tab was hidden: skip the backlog
    while (nextStep < ctx.currentTime + 0.35) { scheduleStep(stepIdx, nextStep); stepIdx++; nextStep += STEP; }
  }, 90);
}

export const sfx = {
  jump:   () => tone(320, 0.12, 'square', 0.05, 240),
  dash:   () => noise(0.16, 0.07),
  cast:   () => tone(720, 0.09, 'square', 0.045, -380),
  fire:   () => { tone(180, 0.2, 'sawtooth', 0.07, -80); noise(0.15, 0.05); },
  zap:    () => tone(1200, 0.12, 'sawtooth', 0.06, -900),
  hit:    () => noise(0.08, 0.08),
  hurt:   () => tone(140, 0.18, 'sawtooth', 0.09, -60),
  boom:   () => { noise(0.35, 0.16); tone(70, 0.3, 'sine', 0.16, -30); },
  pickup: () => { tone(880, 0.08, 'sine', 0.07); setTimeout(() => tone(1320, 0.1, 'sine', 0.07), 60); },
  coin:   () => tone(1560, 0.06, 'square', 0.035),
  buy:    () => { tone(660, 0.09, 'sine', 0.08); setTimeout(() => tone(990, 0.14, 'sine', 0.08), 80); },
  potion: () => tone(440, 0.2, 'sine', 0.08, 260),
  portal: () => tone(392, 0.35, 'sine', 0.09, 392),
  die:    () => tone(220, 0.7, 'sawtooth', 0.1, -160),
  swing:  () => noise(0.09, 0.05),
  swap:   () => tone(540, 0.07, 'triangle', 0.06, 180),
};
