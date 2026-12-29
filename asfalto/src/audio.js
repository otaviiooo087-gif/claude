// Efeitos sonoros sintetizados (sem música): tiros, motor, sirene, rua e mar.
let ctx, out, verb, noise, engine, siren, city, sea, muted = false;

const node = (type, set) => { const n = ctx[type](); for (const k in set) { if (n[k]?.value !== undefined) n[k].value = set[k]; else n[k] = set[k]; } return n; };
const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
function loop(filterType, freq, q) {
  const src = node('createBufferSource', { buffer: noise, loop: true }), f = node('createBiquadFilter', { type: filterType, frequency: freq, Q: q }), g = node('createGain', { gain: 0 });
  chain(src, f, g, out); src.start(0, Math.random());
  return { f, g };
}
export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  // depois de uma atualização o jogo volta sozinho: o som liga no primeiro toque
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { if (ctx.state === 'suspended') ctx.resume(); });
  out = node('createDynamicsCompressor', { threshold: -14, ratio: 6 });
  out.connect(ctx.destination);
  const rate = ctx.sampleRate;
  noise = ctx.createBuffer(1, rate * 3, rate);
  noise.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
  // eco de rua para os tiros
  const ir = ctx.createBuffer(2, rate * 1.1, rate);
  for (let c = 0; c < 2; c++) ir.getChannelData(c).forEach((_, i, d) => (d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4)));
  verb = node('createConvolver', { buffer: ir });
  chain(verb, node('createGain', { gain: 0.35 }), out);
  // motor: duas ondas graves + falha de cilindro, abafadas por um filtro
  const lp = node('createBiquadFilter', { type: 'lowpass', frequency: 500, Q: 4 }), eg = node('createGain', { gain: 0 });
  const am = node('createGain', { gain: 0.7 }), lfo = node('createOscillator', { frequency: 20 });
  chain(lfo, node('createGain', { gain: 0.3 }), am.gain); lfo.start();
  const oscs = [['sawtooth', 1], ['square', 0.5]].map(([type, mul]) => { const o = node('createOscillator', { type }); chain(o, am); o.start(); return [o, mul]; });
  chain(am, lp, eg, out);
  engine = { oscs, lfo, lp, g: eg };
  // sirene
  const so = node('createOscillator', { type: 'sawtooth' }), sf = node('createBiquadFilter', { type: 'bandpass', frequency: 1100, Q: 1.2 }), sg = node('createGain', { gain: 0 });
  chain(so, sf, sg, out); so.start();
  siren = { o: so, g: sg };
  city = loop('lowpass', 420, 0.5);
  sea = loop('lowpass', 700, 0.3);
}
export function toggleMute() {
  if (!ctx) return;
  muted = !muted; out.disconnect(); if (!muted) out.connect(ctx.destination);
}
function tone(freq, t, len, vol, type = 'sine', slide = 0, dest = out) {
  const o = node('createOscillator', { type }), g = ctx.createGain();
  o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  chain(o, g, dest); o.start(t); o.stop(t + len);
}
function burst(t, len, vol, type, freq, echo) {
  const src = node('createBufferSource', { buffer: noise }), f = node('createBiquadFilter', { type, frequency: freq }), g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  chain(src, f, g, out); if (echo) g.connect(verb);
  src.start(t, Math.random() * 2); src.stop(t + len);
}
let nextHorn = 8;
export function updateAudio(speed, driving, police, x = 0, z = 0) {
  if (!ctx) return;
  const t = ctx.currentTime, v = Math.abs(speed);
  const gear = 1 + Math.min(4, Math.floor(v / 9)), rpm = 38 + ((v % 9) / 9) * 40 + gear * 6;
  for (const [o, mul] of engine.oscs) o.frequency.setTargetAtTime(rpm * mul, t, 0.08);
  engine.lfo.frequency.setTargetAtTime(rpm / 2, t, 0.1);
  engine.lp.frequency.setTargetAtTime(260 + v * 22, t, 0.1);
  engine.g.gain.setTargetAtTime(driving ? 0.07 : 0, t, 0.1);
  siren.o.frequency.value = 900 + Math.sin(t * 1.6 * Math.PI) * 320;
  siren.g.gain.setTargetAtTime(police ? 0.03 : 0, t, 0.3);
  const beach = x < 200 ? Math.max(0, Math.min(1, (z - 90) / 90)) : 0;
  city.g.gain.setTargetAtTime(0.05 * (1 - beach * 0.7), t, 0.5);
  sea.g.gain.setTargetAtTime(beach * (0.1 + 0.08 * Math.sin(t * 0.9) ** 2), t, 0.4);
  sea.f.frequency.setTargetAtTime(500 + 600 * Math.sin(t * 0.9) ** 2, t, 0.4);
  if (t > nextHorn) {              // buzina distante de vez em quando
    nextHorn = t + 7 + Math.random() * 14;
    if (beach < 0.6) for (const f of [392, 494]) tone(f, t, 0.3, 0.012, 'square');
  }
}
// 0 pistola, 1 submetralhadora, 2 escopeta, 3 fuzil
const GUNS = [[0.9, 150, 3200, 0.22], [0.6, 180, 4200, 0.12], [1.3, 90, 1800, 0.45], [1.1, 120, 2600, 0.3], [1.15, 130, 2600, 0.3], [1.5, 80, 2000, 0.6], [1.2, 100, 2200, 0.22]];
let lastShot = 0;
export function shotSound(kind = 0, vol = 1) {
  if (!ctx || ctx.currentTime - lastShot < 0.05) return;
  const t = (lastShot = ctx.currentTime), [power, thump, bright, len] = GUNS[kind] || GUNS[0];
  burst(t, 0.025, 0.7 * vol * power, 'highpass', 1800);           // estalo
  burst(t, len, 0.55 * vol * power, 'lowpass', bright, true);     // estouro e eco
  tone(thump, t, len * 0.8, 0.5 * vol * power, 'sine', 40);       // pancada grave
}
// lataria amassando e vidro
export function crashSound(vol = 1) {
  if (!ctx) return;
  const t = ctx.currentTime;
  burst(t, 0.35, 0.7 * vol, 'lowpass', 900, true);
  burst(t + 0.02, 0.18, 0.45 * vol, 'highpass', 3200);
  tone(70, t, 0.3, 0.6 * vol, 'sine', 35);
}
export function thudSound(vol = 1) {
  if (!ctx) return;
  const t = ctx.currentTime;
  burst(t, 0.12, 0.3 * vol, 'lowpass', 350);
  tone(90, t, 0.18, 0.5 * vol, 'sine', 40);
}
export function beep(freq = 880) { if (ctx) tone(freq, ctx.currentTime, 0.25, 0.1, 'triangle'); }
