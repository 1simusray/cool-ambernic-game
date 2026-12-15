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
// ── Generative soundtrack: HURDY-GURDY ───────────────────────────────────
// (Hurdy-gurdy, cranked hard.) No audio files — the instrument is faked
// with oscillators: detuned sawtooth drone strings bowed by the wheel
// (root/fifth/octave, gain pumping on every crank beat), a buzzing
// trompette bridge that rattles on syncopated coup-de-poignet accents, a
// frame-drum thump, shaker ticks, and a nasal chanterelle melody (paired
// detuned saws, pitch scoop + vibrato) driving over Am–F–Dm–E. Depth and
// bosses crank it faster and denser, and every 5 floors the whole
// progression creeps down a semitone.
let musicGain = null, echoSend = null, musicTimer = null;
let nextStep = 0, stepIdx = 0, melodyIdx = 7, moodDepth = 1, bossMood = false;
const CHORDS = [110, 87.31, 73.42, 82.41]; // Am – F – Dm – E (Hz)
const SCALE = [0, 2, 3, 5, 7, 8, 10];      // A natural minor degrees (semitones)
function bpmNow() { return bossMood ? 114 : moodDepth >= 5 ? 106 : 98; }
function stepDur() { return 60 / bpmNow() / 2; } // eighth notes
export function setMusicDepth(depth, boss = false) { moodDepth = Math.max(1, depth || 1); bossMood = !!boss; }
function ensureMusicBus() {
  if (musicGain || !ctx) return;
  musicGain = ctx.createGain(); musicGain.gain.value = muted ? 0 : 0.85;
  const delay = ctx.createDelay(1); delay.delayTime.value = stepDur() * 0.75;
  const fb = ctx.createGain(); fb.gain.value = 0.28;
  const wet = ctx.createGain(); wet.gain.value = 0.16;
  const comp = ctx.createDynamicsCompressor(); // glue the buzz/drums, no clipping
  comp.threshold.value = -16; comp.ratio.value = 5;
  musicGain.connect(comp).connect(ctx.destination);
  echoSend = ctx.createGain();
  echoSend.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(musicGain);
}
function mNoise(t, dur, vol, cutoff = 3000, type = 'highpass') {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(musicGain); s.start(t);
}
// Wheel-bowed drone strings: root/fifth/octave/trompette, detuned pairs,
// gain pumping with the crank on every beat.
function hgDrone(root, t, dur) {
  for (const [mult, vol] of [[1, 0.05], [1.5, 0.03], [2, 0.022], [3, 0.009]]) {
    for (const det of [-4, 4]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = root * mult; o.detune.value = det;
      f.type = 'lowpass'; f.frequency.value = 1050;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.07);
      for (let b = 1; b < 4; b++) { const bt = t + dur * b / 4; g.gain.setTargetAtTime(vol * 1.3, bt, 0.03); g.gain.setTargetAtTime(vol * 0.75, bt + dur / 8, 0.05); }
      g.gain.setTargetAtTime(0.0001, t + dur - 0.06, 0.04);
      o.connect(f).connect(g).connect(musicGain);
      o.start(t); o.stop(t + dur + 0.15);
    }
  }
}
// Chanterelle melody string: paired detuned saws, pitch scoop into the note,
// vibrato creeping in. Angry and nasal through a 1700 Hz lowpass.
function hgChanter(freq, t, dur) {
  for (const det of [-5, 5]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.detune.value = det;
    o.frequency.setValueAtTime(freq * 0.96, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.type = 'sine'; lfo.frequency.value = 5.6; lg.gain.value = freq * 0.005;
    lfo.connect(lg).connect(o.frequency); lfo.start(t + 0.08); lfo.stop(t + dur);
    f.type = 'lowpass'; f.frequency.value = 1700;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.025);
    g.gain.setTargetAtTime(0.0001, t + dur - 0.05, 0.02);
    o.connect(f).connect(g).connect(musicGain); g.connect(echoSend);
    o.start(t); o.stop(t + dur + 0.1);
  }
}
// Trompette: the buzzing bridge. A wrist-jerk makes it rattle — rapid gain
// pulses on detuned saws plus a skin of noise.
function hgBuzz(root, t, vol = 0.085) {
  const dur = 0.22;
  for (const det of [-6, 6]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = root * 3; o.detune.value = det;
    f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    for (let i = 1; i <= 5; i++) g.gain.setTargetAtTime(i % 2 ? vol * 0.22 : vol, t + dur * i / 6, 0.008);
    g.gain.setTargetAtTime(0.0001, t + dur - 0.03, 0.015);
    o.connect(f).connect(g).connect(musicGain);
    o.start(t); o.stop(t + dur + 0.05);
  }
  mNoise(t, 0.16, vol * 0.5, 2400, 'bandpass');
}
// Frame-drum thump carrying the crank.
function hgDrum(t, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(musicGain); o.start(t); o.stop(t + 0.2);
  mNoise(t, 0.05, vol * 0.35, 1800, 'highpass');
}
function scheduleStep(s, t, d) {
  if (muted) return;
  const shift = -Math.min(4, Math.floor((moodDepth - 1) / 5)); // creep down per 5 floors
  const root = CHORDS[Math.floor(s / 8) % 4] * Math.pow(2, shift / 12);
  const barPos = s % 8;
  if (barPos === 0) hgDrone(root, t, d * 8);
  if (barPos === 0 || barPos === 4) hgDrum(t, bossMood ? 0.2 : 0.16);
  else if (bossMood && barPos % 2 === 0) hgDrum(t, 0.12);
  const buzzSteps = bossMood ? [0, 2, 3, 4, 6, 7] : [0, 3, 4, 6]; // crank rhythm
  if (buzzSteps.includes(barPos)) hgBuzz(root, t, bossMood ? 0.11 : 0.085);
  if (barPos % 2 === 1) mNoise(t, 0.035, 0.012, 4200, 'highpass'); // shaker offbeats
  const density = bossMood ? 0.85 : moodDepth >= 5 ? 0.78 : 0.7;
  if (Math.random() < density) {
    let move = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
    if (melodyIdx <= 0) move = Math.abs(move); else if (melodyIdx >= 13) move = -Math.abs(move);
    melodyIdx = Math.max(0, Math.min(13, melodyIdx + move));
    const semi = SCALE[melodyIdx % 7] + 12 * Math.floor(melodyIdx / 7);
    const freq = root * 4 * Math.pow(2, semi / 12);
    hgChanter(freq, t, d * (Math.random() < 0.18 ? 2 : 1.05));
  }
}
function startMusic() {
  if (!ctx || musicTimer) return;
  ensureMusicBus();
  nextStep = ctx.currentTime + 0.08; stepIdx = 0;
  musicTimer = setInterval(() => {
    if (!ctx) return;
    if (nextStep < ctx.currentTime - 0.1) nextStep = ctx.currentTime + 0.05; // tab was hidden: skip the backlog
    while (nextStep < ctx.currentTime + 0.35) { const d = stepDur(); scheduleStep(stepIdx, nextStep, d); stepIdx++; nextStep += d; }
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
