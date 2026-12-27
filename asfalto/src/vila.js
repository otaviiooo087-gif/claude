// Vila do interior: casas baixas com telha, fachadas coloridas, letreiros pintados, fios, árvores e calçadas altas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const VILA = { z: -165, x0: -75, x1: 150 };   // bairro do Rio
export const sitters = [];   // onde há gente sentada: {x, z, turn}

const SIGNS = [
  { t: 'MERCADINHO', s: 'Seu Toinho', bg: '#f2a51a', fg: '#6b1606', icon: '$' },
  { t: 'AÇAÍ DO PONTO', s: 'com acompanhamentos', bg: '#3f1d63', fg: '#e8ff9a', icon: '◒' },
  { t: 'ESPETINHO DA HORA', s: 'carne · frango · queijo', bg: '#8b8f93', fg: '#111317', icon: '♨' },
  { t: 'BOA SORTE', s: 'LOTERIAS · desde 1994', bg: '#f4f0e6', fg: '#b3151b', icon: '✶' },
  { t: 'FARMÁCIA VIDA', s: 'qualidade e economia', bg: '#12763c', fg: '#ffffff', icon: '✚' },
  { t: 'CASA DE CARNES', s: 'Boi Bom · qualidade e preço', bg: '#26282b', fg: '#f3f0e8', icon: '♉' },
  { t: 'QUITANDA', s: 'DONA ZEFA SERVE BEM', bg: '#e7d3a8', fg: '#5a2b17', icon: '❦' },
  { t: 'SORVETES NEVADA', s: 'picolé · casquinha', bg: '#b3173a', fg: '#ffffff', icon: '❄' },
  { t: 'OFICINA 2 IRMÃOS', s: 'motos e bicicletas', bg: '#14418a', fg: '#ffd23f', icon: '⚙' },
  { t: 'ARMARINHO LUZ', s: 'papelaria e xerox', bg: '#d6336c', fg: '#fff7e0', icon: '✎' },
];
const WALLS = ['#e9e3d3', '#c9534a', '#e2b23f', '#4f9a74', '#7fa9c9', '#d98a5f', '#b9bcbf', '#8d6aa8', '#f1efe8', '#3f8f9c', '#e8c8b0', '#a7b86a'];
const DOORS = ['#e8e8e4', '#d5d7d8', '#2f5f9e', '#6b3f28', '#3d7a5a', '#8a2f2a'];

export function buildVila({ box, add, solid, rnd }, place = VILA) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const meshes = [], wires = [], signs = new Map();
  const { x0: X0, x1: X1, z: Z } = place, len = X1 - X0, cx = (X0 + X1) / 2;

  // asfalto claro e gasto, faixa amarela dupla, remendos e faixas de pedestre
  box(cx, Z, len - 14, 0.02, 14, '#c6c2b8', 0.11, 'asphalt');
  for (const s of [-0.17, 0.17]) for (let x = X0 + 9; x < X1 - 9; x += 3) box(x + 1.5, Z + s, rnd() < 0.12 ? 2.2 : 3, 0.012, 0.11, '#c99a1f', 0.135);
  for (const s of [-6.2, 6.2]) for (let x = X0 + 9; x < X1 - 12; x += 3.4) if (rnd() < 0.75) box(x + 1.5, Z + s, 2 + rnd(), 0.012, 0.1, '#d8d5cc', 0.135);
  for (const x of [X0 + 11, cx, X1 - 11]) for (let k = -5.8; k < 6; k += 1.3) box(x, Z + k, 3, 0.013, 0.6, '#dcd9d0', 0.137);
  for (let i = 0; i < 70; i++) box(X0 + 10 + rnd() * (len - 20), Z + (rnd() - 0.5) * 12, 0.6 + rnd() * 2.4, 0.008, 0.4 + rnd() * 1.6, pick(['#b2aea4', '#d3cec2', '#a5a298', '#c9b99a']), 0.129, 'asphalt');

  function sign(spec, x, y, z, w, h, turn) {
    if (!signs.has(spec.t)) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 192;
      const g = c.getContext('2d');
      g.fillStyle = spec.bg; g.fillRect(0, 0, 512, 192);
      g.strokeStyle = spec.fg; g.lineWidth = 6; g.strokeRect(9, 9, 494, 174);
      g.fillStyle = spec.fg; g.beginPath(); g.arc(78, 96, 52, 0, Math.PI * 2); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = spec.bg; g.font = '800 68px system-ui'; g.fillText(spec.icon, 78, 100);
      g.fillStyle = spec.fg; g.font = 'italic 900 58px Georgia, serif'; g.fillText(spec.t, 320, 76, 340);
      g.font = '600 27px system-ui'; g.fillText(spec.s, 320, 137, 330);
      g.globalAlpha = 0.16; g.fillStyle = '#6b5a44';                        // desbotado e sujo
      for (let i = 0; i < 260; i++) g.fillRect(rnd() * 512, rnd() * 192, 2 + rnd() * 22, 1 + rnd() * 4);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      signs.set(spec.t, { mat: new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), list: [] });
    }
    signs.get(spec.t).list.push(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z));
  }

  // telhado cerâmico: fileiras de telha canal descendo até o beiral
  function roof(x, front, s, w, depth, h, rise) {
    const run = depth / 2 + 0.55, slope = Math.hypot(run, rise), a = Math.atan2(rise, run);
    const tone = pick([['#a9543a', '#b8664a', '#8f4632'], ['#b4603f', '#c47552', '#985038'], ['#8e5848', '#9d6a58', '#774a3e']]);
    for (const side of [1, -1]) {
      const zc = front - s * depth / 2 + s * side * run / 2, yc = h + rise / 2;
      add(new THREE.BoxGeometry(w, 0.07, slope).rotateX(s * side * a), '#6d3b2c', x, yc, zc, 'concrete');
      for (let u = -w / 2 + 0.11; u < w / 2; u += 0.23)
        add(new THREE.CylinderGeometry(0.075, 0.095, slope + 0.06, 7, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI).rotateX(s * side * a), pick(tone), x + u, yc + 0.045, zc, 'concrete');
      for (let t = 0.12; t < 1; t += 0.16) add(new THREE.BoxGeometry(w, 0.025, 0.03), '#5e3226', x, h + rise * t + 0.1, front - s * depth / 2 + s * side * run * (1 - t));
    }
    add(new THREE.CylinderGeometry(0.13, 0.13, w, 8).rotateZ(Math.PI / 2), tone[2], x, h + rise + 0.08, front - s * depth / 2, 'concrete');
  }

  function rollDoor(x, front, s, w, h, color) {
    box(x, front + s * 0.02, w, h, 0.04, color, 0.35, 'metal');
    for (let y = 0.5; y < h + 0.25; y += 0.14) box(x, front + s * 0.055, w, 0.035, 0.03, color, y, 'metal');
    for (const k of [-0.5, 0.5]) box(x + k * w, front + s * 0.07, 0.09, h + 0.08, 0.07, '#6c7074', 0.35, 'metal');
    box(x, front + s * 0.09, w + 0.2, 0.24, 0.14, '#7e8286', h + 0.35, 'metal');
    for (let i = 0; i < 9; i++) box(x + (rnd() - 0.5) * w * 0.9, front + s * 0.072, 0.03 + rnd() * 0.05, 0.05 + rnd() * 0.18, 0.004, '#8a5a3c', 0.4 + rnd() * 1.2);
  }
  function barGate(x, front, s, w, h, color) {
    box(x, front + s * 0.015, w, h, 0.03, '#2a2d30', 0.35);
    for (let u = -w / 2 + 0.05; u <= w / 2; u += 0.13) box(x + u, front + s * 0.07, 0.035, h, 0.035, color, 0.35, 'metal');
    for (const y of [0.45, h * 0.55, h + 0.28]) box(x, front + s * 0.075, w + 0.05, 0.06, 0.05, color, y, 'metal');
  }
  function window_(x, front, s, w, y, trim) {
    box(x, front + s * 0.02, w, 1.1, 0.04, '#1d2a31', y, 'glass');
    for (const k of [-0.5, 0, 0.5]) box(x + k * w, front + s * 0.06, 0.07, 1.14, 0.06, trim, y - 0.02);
    for (const k of [0, 1.1]) box(x, front + s * 0.06, w + 0.08, 0.07, 0.06, trim, y + k - 0.02);
    for (let u = -w / 2 + 0.1; u < w / 2; u += 0.16) box(x + u, front + s * 0.1, 0.018, 1.1, 0.018, '#d9dbd8', y, 'metal');
    box(x, front + s * 0.12, w + 0.3, 0.08, 0.2, '#b9b2a4', y - 0.11, 'concrete');
  }

  function chair(x, z, turn, color) {
    const fx = Math.sin(turn), fz = Math.cos(turn);
    box(x, z, 0.46, 0.05, 0.46, color, 0.78);
    add(new THREE.BoxGeometry(0.44, 0.5, 0.05).rotateX(-0.16).rotateY(turn), color, x - fx * 0.23, 1.08, z - fz * 0.23);
    for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) box(x + a, z + b, 0.045, 0.46, 0.045, color, 0.33);
  }

  function house(x0, w, s, front, i) {
    const x = x0 + w / 2, depth = 7.6, two = i % 7 === 3, h = two ? 6.1 : 3.5 + rnd() * 0.7;
    const wall = pick(WALLS), trim = pick(['#f4f2ec', '#e2ddd0', '#7a4a2c', '#2f4a63']);
    box(x, front - s * depth / 2, w, h, depth, wall, 0, 'plain');
    solid(x, front - s * depth / 2, w, depth);
    box(x, front + s * 0.012, w, 0.75, 0.025, pick(['#8b857a', '#6e4a3a', wall, '#575c60']), 0.3, 'tile');     // barrado
    if (rnd() < 0.3) for (let u = -w / 2 + 0.3; u < w / 2; u += 0.45) for (let y = 1.1; y < 2.9; y += 0.45) box(x + u, front + s * 0.008, 0.42, 0.42, 0.012, '#ecebe4', y, 'tile');
    if (i % 4 === 1) { box(x, front + s * 0.05, w + 0.06, 0.75, 0.3, wall, h - 0.1, 'plain'); box(x, front + s * 0.1, w + 0.16, 0.12, 0.42, trim, h + 0.65, 'concrete'); }  // platibanda
    roof(x, front - (i % 4 === 1 ? s * 0.45 : 0), s, w - 0.05, depth, h, 1.25 + rnd() * 0.5);
    for (const u of [-w / 2, w / 2]) box(x + u * 0.99, front - s * depth / 2, 0.14, h + 0.25, depth + 0.06, wall, 0);

    const kind = i % 5, sh = 2.45;
    if (kind === 0) {                                                                  // loja aberta
      box(x, front + s * 0.01, w * 0.62, 2.55, 0.02, '#2b2520', 0.35);
      for (let y = 0.9; y < 2.6; y += 0.5) {
        box(x, front + s * 0.1, w * 0.56, 0.045, 0.2, '#8a6a48', y);
        for (let u = -w * 0.26; u < w * 0.27; u += 0.23) if (rnd() < 0.85) box(x + u, front + s * 0.1, 0.14, 0.15 + rnd() * 0.2, 0.12, pick(['#c0392b', '#2874a6', '#f1c40f', '#2e8b57', '#eee', '#8e44ad']), y + 0.05);
      }
      box(x - w * 0.08, front + s * 0.45, w * 0.36, 0.85, 0.4, '#d9d6cd', 0.35, 'tile');
      box(x - w * 0.08, front + s * 0.45, w * 0.38, 0.05, 0.48, '#6e5b45', 1.2);
    } else if (kind === 1 || kind === 3) {
      rollDoor(x - w * 0.14, front, s, w * 0.5, sh, pick(DOORS));
      barGate(x + w * 0.3, front, s, Math.min(1.1, w * 0.18), sh, '#e6e6e2');
    } else {
      const door = pick(DOORS);
      box(x - w * 0.22, front + s * 0.03, 1.05, 2.25, 0.05, door, 0.35);
      for (let y = 0.6; y < 2.4; y += 0.55) box(x - w * 0.22, front + s * 0.065, 0.8, 0.36, 0.015, door, y);
      box(x - w * 0.22 + 0.38, front + s * 0.085, 0.06, 0.14, 0.04, '#c9a54a', 1.35, 'metal');
      window_(x + w * 0.18, front, s, Math.min(1.7, w * 0.3), 1.25, trim);
      if (two) for (const k of [-0.25, 0.22]) window_(x + w * k, front, s, 1.3, 4.1, trim);
    }
    if (two) {                                                                         // varanda
      box(x, front + s * 0.5, w - 0.3, 0.16, 1.0, '#d5d0c3', 3.35, 'concrete');
      for (let u = -w / 2 + 0.3; u < w / 2 - 0.2; u += 0.16) box(x + u, front + s * 0.96, 0.03, 0.9, 0.03, '#e8e8e4', 3.5, 'metal');
      box(x, front + s * 0.96, w - 0.4, 0.07, 0.08, '#e8e8e4', 4.4, 'metal');
    }
    if (kind < 2 || kind === 4) sign(SIGNS[(i * 3 + (s > 0 ? 0 : 5)) % SIGNS.length], x, h - 0.38, front + s * (i % 4 === 1 ? 0.22 : 0.09), Math.min(w * 0.82, 5.4), 1.05, s > 0 ? 0 : Math.PI);
    // padrão de luz, hidrômetro, antena e parabólica
    box(x + w * 0.45, front + s * 0.1, 0.22, 0.32, 0.12, pick(['#d96a1f', '#c9ccce', '#23262a']), 1.5);
    box(x + w * 0.45, front + s * 0.06, 0.035, h - 1.2, 0.035, '#33363a', 1.82, 'metal');
    if (rnd() < 0.35) add(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.3).rotateX(-s * 1.1), '#d8dade', x + w * 0.2, h + 1.5, front - s * 1.6, 'metal');
    if (rnd() < 0.4) { box(x - w * 0.3, front - s * 1.2, 0.04, 1.6, 0.04, '#55585c', h + 0.6); for (let k = 0; k < 3; k++) box(x - w * 0.3, front - s * 1.2, 0.6 - k * 0.12, 0.03, 0.03, '#55585c', h + 1.6 + k * 0.22); }
    return x;
  }

  function sidewalk(x0, w, s, front) {
    const x = x0 + w / 2, deep = 3.5, zc = front + s * deep / 2, style = Math.floor(rnd() * 4);
    box(x, zc, w, 0.33, deep, pick(['#c9c3b6', '#d6d0c2', '#b8b2a6', '#cdbba6']), 0, 'concrete');
    box(x, front + s * (deep - 0.08), w, 0.35, 0.16, '#a8a296', 0, 'concrete');                 // meio-fio
    if (style === 0)                                                                          // ladrilho ondulado preto e branco
      for (let u = -w / 2 + 0.25; u < w / 2 - 0.1; u += 0.5) for (let v = 0.3; v < deep - 0.3; v += 0.34)
        add(new THREE.BoxGeometry(0.42, 0.012, 0.15).rotateY((Math.floor((v + 0.01) / 0.34) % 2 ? 1 : -1) * 0.45), '#3a3c40', x + u, 0.338, front + s * v);
    else if (style === 1)
      for (let u = -w / 2 + 0.3; u < w / 2 - 0.2; u += 0.6) for (let v = 0.35; v < deep - 0.35; v += 0.6) box(x + u, front + s * v, 0.56, 0.012, 0.56, '#e3ddd0', 0.33, 'tile');
    if (rnd() < 0.5) add(new THREE.BoxGeometry(1.6, 0.1, 1.0).rotateX(s * 0.34), '#bdb7aa', x - w * 0.14, 0.17, front + s * (deep + 0.35), 'concrete');   // rampa de garagem
  }

  function tree(x, z) {
    add(new THREE.CylinderGeometry(0.62, 0.55, 0.5, 20), '#e9e6dc', x, 0.55, z, 'concrete');
    add(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 20), '#5a4332', x, 0.81, z);
    add(new THREE.CylinderGeometry(0.1, 0.17, 2.2, 8), '#6a5140', x, 1.9, z, 'bark');
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.04, 0.08, 1.5, 6).translate(0, 0.75, 0).rotateZ(0.85).rotateY(k * 1.6), '#6a5140', x, 2.7, z, 'bark');
    for (let k = 0; k < 230; k++) {                       // copa podada, larga e densa
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 2.5, y = (rnd() - 0.5) * 1.5 * Math.sqrt(1 - (r / 2.7) ** 2);
      const q = new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2 + (rnd() - 0.5) * 1.7).rotateY(rnd() * 6.3);
      const n = q.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 1, 0);
      add(q, pick(['#e6f2c8', '#c9e0a0', '#ffffff', '#a9c884']), x + Math.cos(a) * r, 3.75 + y, z + Math.sin(a) * r, 'leaves', true);
    }
    solid(x, z, 0.9, 0.9);
  }

  // casas dos dois lados, parede com parede
  for (const s of [1, -1]) {
    const front = Z - s * 10.5;                           // s = 1: lado norte, voltado para +z
    let x = X0 + 9, i = s > 0 ? 0 : 2;
    while (x < X1 - 14) {
      const w = Math.min(5.6 + rnd() * 3.6, X1 - 9 - x);
      sidewalk(x, w, s, front);
      const mid = house(x, w, s, front, i);
      if (i % 3 === 0) tree(mid + w * 0.36, front + s * 2.6);
      if (i % 4 === 2) {                                  // cadeiras na calçada
        const turn = s > 0 ? 0.25 : Math.PI - 0.25;
        for (let k = 0; k < 3; k++) {
          const px = mid - 1.3 + k * 0.95, pz = front + s * 0.85;
          chair(px, pz, turn, k === 1 ? '#e9e9e6' : pick(['#2b58a8', '#d9b21f', '#b32d26']));
          if (k < 2) sitters.push({ x: px, z: pz, turn });
        }
      }
      if (i % 9 === 4) {                                  // engradados de água e tambor
        for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) add(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 10), '#8fc4e8', mid - 1 + a * 0.32, 0.5 + b * 0.32, front + s * 0.55, 'glass');
        add(new THREE.CylinderGeometry(0.36, 0.36, 0.85, 16), '#1f5fa8', mid + 0.45, 0.76, front + s * 0.7);
        solid(mid - 0.3, front + s * 0.6, 2, 0.7);
      }
      if (rnd() < 0.3) for (let k = 0; k < 2; k++) {      // vaso com planta
        const px = mid + w * 0.3 + k * 0.5, pz = front + s * 0.45;
        add(new THREE.CylinderGeometry(0.2, 0.14, 0.34, 10), '#a85a38', px, 0.5, pz);
        for (let j = 0; j < 9; j++) add(new THREE.PlaneGeometry(0.1, 0.7).translate(0, 0.3, 0).rotateZ((rnd() - 0.5) * 1.2).rotateY(rnd() * 3.1), '#4f8a3c', px, 0.62, pz);
      }
      x += w; i++;
    }
  }

  // carroça de entrega e cachorro caramelo
  const cz = Z + 5.6, gx = X0 + 137;
  box(gx, cz, 2.2, 0.12, 1.3, '#c8601f', 0.8);
  for (const v of [-0.62, 0.62]) for (const y of [1.0, 1.25]) box(gx, cz + v, 2.2, 0.18, 0.07, '#d96f26', y);
  for (const u of [-1.07, 1.07]) box(gx + u, cz, 0.07, 0.45, 1.3, '#d96f26', 0.9);
  for (const v of [-0.78, 0.78]) add(new THREE.TorusGeometry(0.42, 0.09, 8, 20), '#1b1c1e', gx, 0.62, cz + v);
  box(gx + 1.8, cz, 1.6, 0.07, 0.09, '#5b4030', 0.75);
  solid(gx, cz, 2.4, 1.6);
  const dog = (x, z) => {
    add(new THREE.CapsuleGeometry(0.16, 0.45, 4, 10).rotateZ(Math.PI / 2), '#c58a45', x, 0.5, z);
    add(new THREE.SphereGeometry(0.14, 12, 10), '#c58a45', x + 0.42, 0.68, z);
    add(new THREE.ConeGeometry(0.07, 0.16, 8).rotateZ(-Math.PI / 2), '#9a6a34', x + 0.58, 0.65, z);
    for (const a of [-0.22, 0.22]) for (const b of [-0.1, 0.1]) box(x + a, z + b, 0.07, 0.36, 0.07, '#b57c3c', 0.12);
    add(new THREE.CylinderGeometry(0.02, 0.035, 0.4, 6).rotateZ(0.8), '#c58a45', x - 0.46, 0.68, z);
  };
  dog(X0 + 79, Z - 6); dog(X0 + 163, Z + 8.6);

  // postes com transformador, braço de luz e muitos fios
  let last = null;
  for (let x = X0 + 16; x < X1 - 8; x += 24) {
    const p = { x, z: Z - 7.4 };
    add(new THREE.CylinderGeometry(0.13, 0.22, 9.4, 10), '#aaa69c', p.x, 4.7, p.z, 'concrete');
    for (const y of [8.9, 8.2]) box(p.x, p.z, 0.1, 0.09, 1.7, '#5b4a3a', y);
    if (rnd() < 0.4) add(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 14), '#71787d', p.x + 0.45, 7.1, p.z, 'metal');
    add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6).rotateX(Math.PI / 2 - 0.2), '#8a8f94', p.x, 7.9, p.z + 1.2, 'metal');
    box(p.x, p.z + 2.4, 0.3, 0.14, 0.55, '#dcdcd4', 8.05);
    solid(p.x, p.z, 0.4, 0.4);
    const cable = (a, b, ya, yb, sag) => {
      let prev = new THREE.Vector3(a.x, ya, a.z);
      for (let k = 1; k <= 10; k++) { const t = k / 10, q = new THREE.Vector3(a.x + (b.x - a.x) * t, ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag, a.z + (b.z - a.z) * t); wires.push(prev, q); prev = q; }
    };
    if (last) for (const [y, v] of [[9, -0.75], [9, 0.75], [8.3, -0.75], [8.3, 0], [8.3, 0.75], [7.5, 0], [6.9, 0.1], [6.6, -0.1]]) cable({ x: last.x, z: last.z + v }, { x: p.x, z: p.z + v }, y, y, 0.3 + rnd() * 0.7);
    for (let k = 0; k < 5; k++) { const s = k % 2 ? 1 : -1; cable(p, { x: p.x + (rnd() - 0.5) * 20, z: Z + s * 10.4 }, 7 + rnd(), 3.6 + rnd() * 0.6, 0.25); }   // ligações das casas
    last = p;
  }

  for (const { mat, list } of signs.values()) meshes.push(new THREE.Mesh(mergeGeometries(list), mat));
  meshes.push(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: '#141517' })));
  return meshes;
}
