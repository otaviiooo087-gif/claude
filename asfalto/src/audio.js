// Sons gerados na hora: motor, sirene e uma batida original.
let ctx, engine, engineGain, siren, sirenGain, beat;

function osc(type, gain) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; g.gain.value = gain; o.connect(g).connect(ctx.destination); o.start();
  return [o, g];
}
export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  [engine, engineGain] = osc('sawtooth', 0);
  [siren, sirenGain] = osc('square', 0);
}
function note(freq, t, len, vol, type = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export function toggleMusic() {
  if (!ctx) return;
  if (beat) { clearInterval(beat); beat = null; return; }
  let step = 0;
  const bass = [55, 55, 65.4, 49];
  beat = setInterval(() => {
    const t = ctx.currentTime, i = step++ % 16;
    if (i % 4 === 0) note(90, t, 0.18, 0.18, 'sine');
    if ([3, 6, 10, 13, 14].includes(i)) note(320, t, 0.06, 0.05, 'square');
    if (i % 2 === 0) note(bass[Math.floor(step / 16) % 4] * (i % 8 === 6 ? 2 : 1), t, 0.2, 0.09);
  }, 150);
}
export function updateAudio(speed, driving, police) {
  if (!ctx) return;
  engine.frequency.value = 45 + Math.abs(speed) * 4;
  engineGain.gain.value = driving ? 0.025 : 0;
  siren.frequency.value = 650 + Math.sin(ctx.currentTime * 7) * 180;
  sirenGain.gain.value = police ? 0.02 : 0;
}
let lastShot = 0;
export function shotSound(kind = 0, vol = 1) {
  if (!ctx || ctx.currentTime - lastShot < 0.05) return;
  lastShot = ctx.currentTime;
  const len = kind === 2 ? 0.35 : kind === 3 ? 0.2 : 0.12, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = kind === 2 ? 900 : 2500; g.gain.value = 0.25 * vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export function beep(freq = 880) { if (ctx) note(freq, ctx.currentTime, 0.25, 0.12); }
