// Quadra piloto: orla inspirada em Ipanema (escala em metros). Prédios, calçada e mobiliário.
import * as THREE from 'three';

export const PILOT = { x: -37.5, z: 75, w: 75, d: 70 };

export function buildPilot({ box, add, solid, rnd, tree }) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const glass = () => pick(['#1c2b33', '#24343c', '#2d3f46', '#16222a']);
  const curtain = () => pick(['#d9d2c3', '#b9c4c6', '#8e7f6c', '#e8e4da']);
  const F = 3.1;

  // fachada voltada para o sul (praia): esquadrias recuadas, sacadas e ar-condicionado
  function residential(x, front, w, floors, depth, wall, trim, balcony) {
    const h = 3.6 + floors * F, z = front - depth / 2;
    solid(x, z, w, depth);
    box(x, z - 0.2, w, h, depth - 0.4, wall, 0, 'plain');
    // térreo: granito, vidro da portaria e marquise
    box(x, front - 0.15, w, 3.4, 0.1, '#6e665c', 0, 'tile');
    box(x, front - 0.08, w * 0.34, 2.7, 0.06, '#10181c', 0.25, 'glass');
    for (let k = -2; k <= 2; k++) box(x + k * w * 0.085, front - 0.04, 0.07, 2.7, 0.05, '#4a3b28', 0.25, 'metal');
    box(x, front + 0.5, w * 0.5, 0.18, 1.5, trim, 3.0, 'concrete');
    for (const s of [-1, 1]) {
      box(x + s * w * 0.34, front - 0.08, w * 0.2, 1.7, 0.06, '#1b262c', 1, 'glass');
      box(x + s * w * 0.34, front - 0.02, w * 0.22, 0.09, 0.2, trim, 0.95, 'concrete');
    }
    const bays = Math.max(3, Math.round(w / 3.4)), bw = w / bays;
    for (let f = 0; f < floors; f++) {
      const y = 3.6 + f * F;
      box(x, front - 0.05, w + 0.1, 0.22, 0.34, trim, y, 'concrete');                       // viga da laje
      for (let b = 0; b <= bays; b++) box(x - w / 2 + b * bw, front - 0.1, 0.45, F, 0.22, wall, y, 'tile');
      for (let b = 0; b < bays; b++) {
        const cx = x - w / 2 + (b + 0.5) * bw, gw = bw - 0.55;
        box(cx, front - 0.19, gw, 2.25, 0.03, glass(), y + 0.45, 'glass');
        if (rnd() < 0.5) box(cx + (rnd() - 0.5) * gw * 0.4, front - 0.172, gw * (0.2 + rnd() * 0.3), 2.2, 0.005, curtain(), y + 0.47);
        for (const k of [-0.5, -0.17, 0.17, 0.5]) box(cx + k * gw, front - 0.15, 0.05, 2.25, 0.04, '#d7d9d8', y + 0.45, 'metal');
        for (const k of [0.45, 2.65]) box(cx, front - 0.15, gw, 0.05, 0.04, '#d7d9d8', y + k, 'metal');
        if (!balcony && rnd() < 0.22) {
          box(cx + gw * 0.25, front + 0.08, 0.75, 0.46, 0.34, '#dfe1de', y + 0.02, 'metal');
          for (let g = 0; g < 4; g++) box(cx + gw * 0.25, front + 0.26, 0.68, 0.025, 0.01, '#8b9092', y + 0.08 + g * 0.09, 'metal');
        }
        if (balcony) {
          box(cx, front + 0.5, bw - 0.12, 0.16, 1.15, trim, y - 0.02, 'concrete');
          box(cx, front + 1.02, bw - 0.2, 0.86, 0.035, '#5c7880', y + 0.14, 'glass');
          box(cx, front + 1.02, bw - 0.12, 0.06, 0.09, '#2e3234', y + 1.02, 'metal');
          for (const k of [-0.5, 0.5]) box(cx + k * (bw - 0.2), front + 1.02, 0.05, 1, 0.05, '#2e3234', y + 0.1, 'metal');
          if (rnd() < 0.35) {
            box(cx - gw * 0.3, front + 0.75, 0.34, 0.36, 0.34, '#a65a3a', y + 0.14);
            foliage(cx - gw * 0.3, y + 0.8, front + 0.75, 0.55, 3);
          }
        }
      }
    }
    box(x, front - 0.05, w + 0.4, 0.3, 0.6, trim, h, 'concrete');
    box(x, z, w * 0.92, 0.9, depth * 0.9, wall, h, 'plain');                 // platibanda
    box(x - w * 0.2, z - 2, 4, 2.6, 4, trim, h + 0.9, 'concrete');          // casa de máquinas e caixa d'água
    add(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 20), '#8f969a', x + w * 0.22, h + 1.7, z, 'metal');
  }
  function foliage(x, y, z, s, n) {
    for (let i = 0; i < n; i++) {
      const q = new THREE.PlaneGeometry(s, s).rotateX((rnd() - 0.5) * 1.6).rotateY((i / n) * Math.PI);
      add(q, '#ffffff', x + (rnd() - 0.5) * s * 0.3, y + (rnd() - 0.5) * s * 0.3, z, 'leaves', true);
    }
  }

  // calçada e jardins da quadra
  box(PILOT.x, 99, 61, 0.2, 8, '#f4f1ea', 0, 'walk');
  box(PILOT.x, 103.05, 61, 0.26, 0.35, '#b5b1a8', 0, 'concrete');            // meio-fio
  box(PILOT.x, 72, 61, 0.19, 46, '#c3beb2', 0, 'concrete');

  const front = 93.5;
  residential(-59.5, front, 17, 8, 22, '#e9e2d3', '#cfc8b8', true);
  residential(-41, front - 1.2, 16, 10, 22, '#d8c3a5', '#efe9dc', false);
  residential(-23.5, front, 15, 7, 22, '#f0ece4', '#b7bdbb', true);
  residential(-11.5, front - 0.6, 7, 9, 20, '#b98a6a', '#e4dccb', false);
  residential(-55, 67, 24, 11, 18, '#d9d6cf', '#bfbab0', false);
  residential(-22, 67, 26, 6, 18, '#cbb8a0', '#e8e2d5', true);

  // gradil e jardim na frente dos prédios, como nas ruas da Zona Sul
  for (let x = -68; x <= -8; x += 0.22) {
    if (Math.abs(x + 59.5) < 3 || Math.abs(x + 41) < 3 || Math.abs(x + 23.5) < 3 || Math.abs(x + 11.5) < 1.5) continue;
    box(x, 94.7, 0.035, 1.9, 0.035, '#24282a', 0.45, 'metal');
  }
  for (let x = -67; x <= -9; x += 2.4) {
    if (Math.abs(x + 59.5) < 3.4 || Math.abs(x + 41) < 3.4 || Math.abs(x + 23.5) < 3.4 || Math.abs(x + 11.5) < 1.9) continue;
    box(x, 94.7, 2.4, 0.45, 0.3, '#8d857a', 0, 'tile');
    box(x, 94.7, 2.4, 0.05, 0.06, '#24282a', 2.2, 'metal');
    foliage(x, 0.6, 94.1, 1.1, 3);
  }

  // postes, bancos, lixeiras, balizadores e amendoeiras
  for (let x = -62; x <= -12; x += 16.6) {
    tree(x + 6, 100.6, false);
    add(new THREE.CylinderGeometry(0.07, 0.11, 7, 10), '#3f474b', x, 3.5, 101.8, 'metal');
    box(x, 101.2, 0.08, 0.08, 1.3, '#3f474b', 6.95, 'metal');
    box(x, 100.55, 0.34, 0.16, 0.6, '#d9d9d2', 6.82, 'metal');
    for (let k = 0; k < 3; k++) box(x + 9.5, 96.6 + k * 0.17, 1.8, 0.06, 0.13, '#8a5a36', 0.62);
    for (let k = 0; k < 2; k++) box(x + 9.5, 96.45, 1.8, 0.12, 0.05, '#8a5a36', 0.8 + k * 0.17);
    for (const s of [-0.8, 0.8]) box(x + 9.5 + s, 96.7, 0.08, 0.62, 0.5, '#2b2f31', 0.2, 'metal');
    add(new THREE.CylinderGeometry(0.24, 0.2, 0.75, 14), '#c8641e', x + 3, 1.0, 101.9, 'metal');
  }
  for (let x = -68; x <= -8; x += 2) add(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 8), '#2b2f31', x, 0.6, 102.6, 'metal');
}
