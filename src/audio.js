// Tiny WebAudio synth — no assets, all bleeps generated. Safe before unlock.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ } }
  if (ctx?.state === 'suspended') ctx.resume();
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
