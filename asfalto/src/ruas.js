// Semáforos (o trânsito obedece), canteiros centrais, faixas de borda e cercas dos aeroportos.
import * as THREE from 'three';
import { RIO_X, RIO_Z, SP_X, SP_Z, ROAD } from './world.js';
import { batch, block, mat } from './imoveis.js';

const CYCLE = 20, GREEN = 8;
let clock = 0;
const crossings = new Set();
// luzes: uma família para quem vai no eixo x e outra para o eixo z
const lampMat = (c) => new THREE.MeshStandardMaterial({ color: '#141414', emissive: c, emissiveIntensity: 0 });
const lamps = { x: ['#ff2a1f', '#ffc400', '#2bff5e'].map(lampMat), z: ['#ff2a1f', '#ffc400', '#2bff5e'].map(lampMat) };
const phase = (axis) => {                                  // 0 vermelho, 1 amarelo, 2 verde
  const t = (clock + (axis === 'z' ? CYCLE / 2 : 0)) % CYCLE;
  return t < GREEN ? 2 : t < GREEN + 2 ? 1 : 0;
};
// o carro c deve esperar? (chegando num cruzamento com farol vermelho)
export function mustStop(c, ux, uz) {
  if (!crossings.has(`${c.to.x},${c.to.z}`)) return false;
  const gap = (c.to.x - c.pos.x) * ux + (c.to.z - c.pos.z) * uz;
  return gap > ROAD / 2 + 1 && gap < ROAD / 2 + 7 && phase(Math.abs(ux) > Math.abs(uz) ? 'x' : 'z') === 0;
}

export function buildStreets(scene) {
  const b = batch(), head = new THREE.SphereGeometry(0.13, 10, 8);
  const light = (x, z, axis, fx, fz) => {                  // fx,fz: para onde a luz aponta
    b.box(x, 2.6, z, 0.18, 5.2, 0.18, '#3a3f45'); b.box(x, 5.2, z, 0.42, 1.25, 0.42, '#17191c');
    lamps[axis].forEach((m, i) => { const s = new THREE.Mesh(head, m); s.position.set(x + fx * 0.22, 5.6 - i * 0.38, z + fz * 0.22); scene.add(s); });
    block(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
  };
  for (const [xs, zs] of [[RIO_X, RIO_Z], [SP_X, SP_Z]]) {
    xs.forEach((x, i) => zs.forEach((z, j) => {
      if (i === 0 || j === 0 || i === xs.length - 1 || j === zs.length - 1 || (i + j) % 2) return;
      crossings.add(`${x},${z}`);
      const o = ROAD / 2 + 0.8;
      light(x - o, z + o, 'x', -1, 0); light(x + o, z - o, 'x', 1, 0); light(x - o, z - o, 'z', 0, -1); light(x + o, z + o, 'z', 0, 1);
    }));
  }
  // canteiros com grama e arbustos no meio das avenidas principais
  const median = (along, fixed, from, to) => {
    const len = to - from, mid = (from + to) / 2;
    const at = (a, y, w, h, l, color, r) => (along === 'x' ? b.box(a, y, fixed, l, h, w, color, null, r) : b.box(fixed, y, a, w, h, l, color, null, r));
    at(mid, 0.2, 1.5, 0.22, len, '#bfbab0'); at(mid, 0.32, 1.1, 0.06, len - 0.4, '#4f7f37');
    for (let a = from + 3; a < to - 2; a += 6) at(a, 0.46, 0.5, 0.26, 0.9, '#3c6b2a', 0.12);
  };
  const avenue = (along, fixed, stops) => { for (let i = 0; i < stops.length - 1; i++) median(along, fixed, stops[i] + ROAD / 2 + 4, stops[i + 1] - ROAD / 2 - 4); };
  avenue('x', 40, RIO_X); avenue('z', -75, RIO_Z); avenue('x', 40, SP_X); avenue('z', 3175, SP_Z);
  // faixa branca nas bordas e amarela dupla nas avenidas
  const edges = (xs, zs) => {
    for (const z of zs) for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i] + ROAD / 2 + 1, c = xs[i + 1] - ROAD / 2 - 1;
      for (const s of [-1, 1]) b.box((a + c) / 2, 0.135, z + s * (ROAD / 2 - 0.5), c - a, 0.012, 0.14, '#d9d9d2');
    }
    for (const x of xs) for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i] + ROAD / 2 + 1, c = zs[i + 1] - ROAD / 2 - 1;
      for (const s of [-1, 1]) b.box(x + s * (ROAD / 2 - 0.5), 0.135, (a + c) / 2, 0.14, 0.012, c - a, '#d9d9d2');
    }
  };
  edges(RIO_X, RIO_Z); edges(SP_X, SP_Z);

  // ---------- cercas dos aeroportos, com portão do lado do embarque ----------
  const fence = (x0, z0, x1, z1) => {
    const flat = z0 === z1, len = Math.abs(flat ? x1 - x0 : z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const y of [0.5, 1.2, 1.9]) b.box(cx, y, cz, flat ? len : 0.05, 0.05, flat ? 0.05 : len, '#a9b0b7');
    for (let d = 0; d <= len; d += 3) b.box(flat ? x0 + d : x0, 1.1, flat ? z0 : z0 + d, 0.09, 2.2, 0.09, '#8b9299');
    for (let d = 0.5; d < len; d += 0.5) b.box(flat ? x0 + d : x0, 1.2, flat ? z0 : z0 + d, 0.02, 1.5, 0.02, '#99a1a9');
    block(cx - (flat ? len : 0.2) / 2, cz - (flat ? 0.2 : len) / 2, cx + (flat ? len : 0.2) / 2, cz + (flat ? 0.2 : len) / 2);
  };
  const yard = (x0, x1, z0, z1, gate) => {
    fence(x0, z0, gate - 9, z0); fence(gate + 9, z0, x1, z0); fence(x0, z1, x1, z1); fence(x0, z0, x0, z1); fence(x1, z0, x1, z1);
    b.box(gate - 9, 1.6, z0, 0.6, 3.2, 0.6, '#f2c230'); b.box(gate + 9, 1.6, z0, 0.6, 3.2, 0.6, '#f2c230');
  };
  yard(180, 445, 14, 136, 240); yard(2646, 2902, 14, 136, 2710);
  scene.add(b.into(new THREE.Group()));
  return (dt) => {
    clock = (clock + dt) % CYCLE;
    for (const axis of ['x', 'z']) { const on = phase(axis); lamps[axis].forEach((m, i) => (m.emissiveIntensity = i === on ? 2.4 : 0)); }
  };
}
