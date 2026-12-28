// Prédios públicos em que se entra: delegacias e saguões de aeroporto.
import * as THREE from 'three';
import { batch, block, mat, sign } from './imoveis.js';
import { AIRPORTS } from './alem.js';

export function buildPublic(scene) {
  const list = [];
  const shell = (kind, name, x, z, w, d, face, wallColor, trim) => {
    const H = 4, T = 0.25, door = 3, b = batch(), roof = batch(), group = new THREE.Group(), top = new THREE.Group();
    const x0 = x - w / 2, x1 = x + w / 2, zf = z + face * d / 2, zb = z - face * d / 2, back = (k) => zb + face * k;
    b.box(x, 0.1, z, w, 0.2, d, '#b9bcc0', { roughness: 0.35 });
    for (let k = x0 + 2; k < x1; k += 2) b.box(k, 0.205, z, 0.03, 0.006, d, '#8c9096');
    for (let k = -d / 2 + 2; k < d / 2; k += 2) b.box(x, 0.205, z + k, w, 0.006, 0.03, '#8c9096');
    const wall = (cx, cz, ww, dd) => { b.box(cx, H / 2, cz, ww, H, dd, wallColor); b.box(cx, 1, cz, ww + 0.04, 0.35, dd + 0.04, trim); block(cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2); };
    wall(x, zb, w + T, T); wall(x0, z, T, d); wall(x1, z, T, d);
    const side = (w - door) / 2;
    wall(x0 + side / 2, zf, side, T); wall(x1 - side / 2, zf, side, T);
    b.box(x, H - 0.4, zf, door, 0.8, T, trim);
    for (const s of [-1, 1]) for (let k = 0; k < Math.floor(side / 3); k++) {
      const wx = x + s * (door / 2 + 1.6 + k * 3);
      b.box(wx, 2.1, zf + face * 0.14, 2.3, 1.7, 0.04, '#e9e9e4'); b.box(wx, 2.1, zf + face * 0.17, 2.1, 1.5, 0.03, '#6f9cb8', { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.6 });
    }
    roof.box(x, H + 0.2, z, w + 0.8, 0.4, d + 0.8, '#d5d8db'); roof.box(x, H + 0.55, zf, w + 0.8, 0.5, 0.4, trim);
    const counter = (cx, cz, ww) => { b.box(cx, 0.75, cz, ww, 1.1, 0.7, '#6b5236'); b.box(cx, 1.33, cz, ww + 0.15, 0.08, 0.85, '#2f3338'); block(cx - ww / 2, cz - 0.35, cx + ww / 2, cz + 0.35); };
    const bench = (cx, cz) => { for (let k = -1; k <= 1; k++) { b.box(cx + k * 0.65, 0.65, cz, 0.6, 0.08, 0.55, trim, null, 0.03); b.box(cx + k * 0.65, 1, cz - face * 0.27, 0.6, 0.6, 0.07, trim, null, 0.03); } b.box(cx, 0.4, cz, 2, 0.5, 0.08, '#555a60'); };
    if (kind === 'policia') {
      counter(x + w * 0.18, back(d * 0.5), 4);
      b.box(x + w * 0.18, 1.6, back(d * 0.5), 0.6, 0.4, 0.06, '#10141a');
      for (let k = x0 + 0.3; k <= x0 + w * 0.42; k += 0.22) b.box(k, 1.5, back(3), 0.05, 2.6, 0.05, '#4a4f56');   // cela
      b.box(x0 + w * 0.21, 2.85, back(3), w * 0.42, 0.1, 0.1, '#4a4f56'); b.box(x0 + w * 0.2, 0.55, back(0.7), 2.4, 0.15, 0.8, '#7a7f86');
      block(x0, Math.min(back(2.9), back(3.1)), x0 + w * 0.42, Math.max(back(2.9), back(3.1)));
      bench(x - w * 0.25, back(d - 2)); bench(x + w * 0.3, back(d - 2));
      for (const s of [0, 1, 2]) b.box(x1 - 0.35, 1.2, back(1.2 + s * 0.9), 0.5, 2, 0.8, '#8e949c');
    } else if (kind === 'familia') {
      b.box(x, 0.215, z - 1, 16, 0.01, 8, '#6e1f24');                                              // tapete
      b.box(x, 0.95, z - 1, 11, 0.14, 2.6, '#4a2a16', { roughness: 0.3 }); for (const s of [-5, 5]) b.box(x + s, 0.5, z - 1, 0.3, 0.85, 1.8, '#33190c');
      block(x - 5.5, z - 2.3, x + 5.5, z + 0.3);
      b.box(x, 0.06, zf + 13, 46, 0.1, 25, '#a8a29a');                                            // pátio de entrada
      for (let k = -4; k <= 4; k += 2) { b.box(x + k, 1.08, z - 1, 0.45, 0.04, 0.45, '#e9e5da'); b.box(x + k + 0.45, 1.2, z - 1.3, 0.1, 0.3, 0.1, '#7a0f1c'); }
      for (const k of [-4, 0, 4]) { b.box(x + k, 2.5, back(0.2), 1.6, 2, 0.08, '#c9a227'); b.box(x + k, 2.5, back(0.26), 1.3, 1.7, 0.04, '#2a2018'); }
      for (const s of [-1, 1]) { b.box(x + s * (w / 2 - 1.2), 0.7, back(1.4), 1.4, 1, 1.4, '#4a2a16'); b.box(x + s * (w / 2 - 1.2), 1.7, back(1.4), 1.1, 1.1, 1.1, '#2f6b35'); }
    } else {
      for (const s of [-1, 0, 1]) { counter(x + s * w * 0.27, back(2), w * 0.18); b.box(x + s * w * 0.27, 1.65, back(2), 0.6, 0.45, 0.06, '#0b2a3c', { emissive: '#1f7fae', emissiveIntensity: 0.8 }); b.box(x + s * w * 0.27 + 1.6, 0.6, back(2.9), 0.5, 0.9, 0.35, ['#c8102e', '#1f4e79', '#2b2b2b'][s + 1], null, 0.08); }
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) bench(x + s * w * 0.28, back(d * 0.55 + k * 2.4));
      b.box(x, 3, back(0.2), w * 0.5, 1.2, 0.06, '#0d1520', { emissive: '#14385a', emissiveIntensity: 0.9 });
      for (let k = 0; k < 5; k++) b.box(x, 3.4 - k * 0.2, back(0.25), w * 0.42, 0.06, 0.02, '#ffd23f', { emissive: '#ffd23f', emissiveIntensity: 0.6 });
    }
    b.into(group); roof.into(top); scene.add(group, top);
    const plate = sign(name, kind === 'policia' ? '24 horas' : kind === 'familia' ? 'entrada só para a Família' : 'check-in e embarque'); plate.scale.set(6, 1.7, 1); plate.position.set(x, H + 1.9, zf + face * 0.5); scene.add(plate);
    list.push({ kind, name, x, z, H, group, roof: top, plate, door: { x, z: zf + face * 1.5 }, inside: (px, pz) => px > x0 && px < x1 && pz > z - d / 2 && pz < z + d / 2 });
  };
  shell('policia', '1ª DELEGACIA · RIO', 190, -124, 16, 11, 1, '#dfe4ea', '#1f3a5f');
  shell('policia', 'DELEGACIA · SÃO PAULO', 2882, -84, 16, 11, 1, '#d9d9d4', '#2b3440');
  shell('aero', 'SAGUÃO · AEROPORTO DO RIO', 355, 34, 24, 13, -1, '#eceff2', '#2f6f9f');
  list.at(-1).airport = 0;
  shell('aero', 'SAGUÃO · AEROPORTO DE SP', 2826, 34, 24, 13, -1, '#eceff2', '#8f2a3a');
  list.at(-1).airport = 1;
  shell('familia', 'CASA DA FAMÍLIA MONTENEGRO', 560, -80, 30, 18, 1, '#efe3c8', '#5b1a1a');
  const trims = ['#2f7d4f', '#1f4e79', '#b3542f', '#7a3f7a', '#8a6d1f'];
  AIRPORTS.forEach((a, i) => {
    if (i < 2) return;
    const [bx, bz] = a.board;
    shell('aero', `SAGUÃO · ${a.name.toUpperCase()}`, bx + 27, bz, 24, 13, -1, '#e8eaed', trims[(i - 2) % trims.length]);
    list.at(-1).airport = i;
  });
  return list;
}
