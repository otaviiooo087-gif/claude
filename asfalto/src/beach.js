// Orla inspirada em Ipanema: quiosques, ambulantes, postos, barcos, píer e os morros gêmeos.
import * as THREE from 'three';
import { spots } from './street.js';

export const PIER = { x: -60, half: 2.6, end: 178 };

export function buildBeach({ box, add, solid, rnd, mountain }) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const cyl = (r0, r1, h, c, x, y, z, n = 10) => add(new THREE.CylinderGeometry(r0, r1, h, n), c, x, y, z);
  const umbrella = (x, z, c1) => {
    cyl(0.05, 0.05, 2.3, '#e8e8e8', x, 1.25, z, 6);
    add(new THREE.ConeGeometry(1.5, 0.6, 12), c1, x, 2.55, z);
    add(new THREE.ConeGeometry(0.75, 0.32, 12), '#ffffff', x, 2.75, z);
  };
  const chair = (x, z, c) => {                                   // cadeira de praia: lona e tubos de alumínio
    add(new THREE.BoxGeometry(0.52, 0.025, 0.55).rotateX(-0.1), c, x, 0.43, z);
    add(new THREE.BoxGeometry(0.52, 0.72, 0.025).rotateX(-0.5), c, x, 0.74, z - 0.43);
    for (const s of [-0.29, 0.29]) {
      add(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 5).rotateX(-0.5), '#c9ced3', x + s, 0.6, z - 0.3);
      add(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 5).rotateX(0.35), '#c9ced3', x + s, 0.3, z + 0.2);
      box(x + s, z, 0.05, 0.03, 0.6, '#c9ced3', 0.52);
    }
  };

  // fileiras de guarda-sóis com cadeiras, uma cor por barraca, e cangas soltas na frente
  const tents = ['#e8503c', '#f08a24', '#2f74c0', '#e8503c', '#f2b632'];
  for (const [row, z] of [153.5, 157.8, 162].entries())
    for (let x = -330 + row * 1.6; x < 176; x += 4.6) {
      if (Math.abs(x - PIER.x) < 7 || rnd() < 0.08) continue;
      const c = tents[Math.floor((x + 330) / 38) % tents.length], px = x + (rnd() - 0.5) * 0.8, pz = z + (rnd() - 0.5) * 0.9;
      umbrella(px, pz, c);
      chair(px - 0.75, pz + 0.3, c); chair(px + 0.75, pz + 0.1, c);
    }
  for (let i = 0; i < 70; i++) {
    const x = -335 + rnd() * 515, z = 133 + rnd() * 9, c = pick(['#e63946', '#ffd23f', '#2a9d8f', '#457b9d', '#ff8fab', '#80ed99']);
    if (Math.abs(x - PIER.x) < 6) continue;
    box(x, z, 1.1, 0.04, 2.1, c, 0.16); box(x, z, 1.1, 0.045, 0.35, '#fff', 0.16);
  }
  // quiosques no calçadão
  for (const x of [-290, -205, -120, -20, 80, 150]) {
    cyl(1.9, 1.9, 2.4, '#f1f1ec', x, 1.35, 127.5, 12);
    cyl(1.95, 1.95, 0.25, '#1d6f8f', x, 1.6, 127.5, 12);
    add(new THREE.ConeGeometry(3.1, 1.1, 14), '#2b4c5c', x, 3.1, 127.5);
    box(x, 125.55, 2, 0.9, 0.15, '#20303a', 1.4);
    for (let k = -1; k <= 1; k++) add(new THREE.SphereGeometry(0.2, 8, 6), '#5a9e3a', x + k * 0.5, 1.5, 125.4);
    for (const s of [-1, 1]) { cyl(0.55, 0.55, 0.06, '#ddd', x + s * 3.4, 0.9, 128, 12); cyl(0.05, 0.05, 0.75, '#888', x + s * 3.4, 0.55, 128, 6); }
    solid(x, 127.5, 3.4, 3.4);
    spots.push({ type: 'QUIOSQUE', x, z: 124.2 });
  }
  // ambulantes na areia
  const stalls = [['MATE E BISCOITO', '#f4a300'], ['ÁGUA DE COCO', '#3a9d3a'], ['QUEIJO COALHO', '#c0392b'], ['AÇAÍ E PICOLÉ', '#6b2d8a'], ['CANGAS E ÓCULOS', '#0077b6']];
  [-260, -165, -90, 25, 115].forEach((x, i) => {
    const [name, color] = stalls[i], z = 137;
    box(x, z, 2, 0.8, 1, '#eee', 0.45);
    for (const s of [-0.8, 0.8]) add(new THREE.TorusGeometry(0.32, 0.08, 6, 14), '#222', x + s, 0.42, z + 0.56);
    umbrella(x, z, color);
    if (i === 1) for (let k = 0; k < 8; k++) add(new THREE.SphereGeometry(0.2, 8, 6), '#5a9e3a', x - 0.7 + (k % 4) * 0.45, 1.4 + (k > 3 ? 0.3 : 0), z);
    else if (i === 4) for (let k = -2; k <= 2; k++) box(x + k * 0.42, z, 0.36, 0.9, 0.05, pick(['#e63946', '#ffd23f', '#2a9d8f']), 1.3);
    else for (let k = -2; k <= 2; k++) cyl(0.14, 0.12, 0.45, color, x + k * 0.35, 1.48, z, 8);
    solid(x, z, 2, 1.1);
    spots.push({ type: name, x, z: z - 1.6 });
  });
  // postos de salva-vidas e redes de vôlei
  for (const x of [-230, -10, 140]) {
    cyl(1.1, 1.4, 3.6, '#e9e6df', x, 1.8, 141);
    box(x, 141, 3.6, 2, 3, '#f7f5ef', 3.6);
    box(x, 141, 3.8, 0.3, 3.2, '#d62828', 5.6);
    box(x, 142.55, 2.6, 0.9, 0.1, '#24405c', 4.2);
    solid(x, 141, 2.8, 2.8);
  }
  for (const x of [-190, -135, 60]) {
    for (const s of [-4.5, 4.5]) cyl(0.08, 0.08, 2.6, '#ffd23f', x + s, 1.4, 149, 8);
    for (let y = 1.7; y <= 2.6; y += 0.18) box(x, 149, 9, 0.02, 0.02, '#f4f4f4', y);
    for (let k = -4.5; k <= 4.5; k += 0.45) box(x + k, 149, 0.02, 0.9, 0.02, '#f4f4f4', 1.7);
    for (const s of [-4.6, 4.6]) box(x + s, 149, 0.12, 0.03, 9, '#1d4ed8', 0.16);
    add(new THREE.SphereGeometry(0.25, 10, 8), '#fff', x + 1.5, 0.4, 152);
  }
  // píer de madeira
  for (let z = 157; z <= PIER.end; z += 1) box(PIER.x, z, PIER.half * 2, 0.16, 0.9, rnd() < 0.5 ? '#8a6a48' : '#7a5c3e', 0.14);
  for (let z = 160; z <= PIER.end; z += 6) for (const s of [-1, 1]) cyl(0.18, 0.18, 2.2, '#5a4330', PIER.x + s * PIER.half, 0, z, 8);
  // morros gêmeos no fim da orla e ilhas no horizonte
  for (const [x, z, r, sy] of [[-440, 170, 55, 1.55], [-485, 100, 70, 1.15]]) {
    mountain(x, z, r * 0.92, r * sy, -6);
  }
  for (const [x, z, r] of [[-140, 390, 26], [-95, 405, 16], [130, 380, 20]])
    mountain(x, z, r * 1.3, r * 0.55, -2);
}

// barcos ancorados que balançam e linhas de espuma que avançam na areia
export function animatedSea(scene) {
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const boats = [[-260, 195, '#d62828'], [-175, 230, '#1d4ed8'], [-20, 205, '#2a9d8f'], [70, 260, '#f4a300'], [150, 200, '#6b2d8a'], [-110, 300, '#ffffff']]
    .map(([x, z, color], i) => {
      const g = new THREE.Group();
      const part = (geo, c, px, py, pz) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(px, py, pz); g.add(m); };
      part(new THREE.CylinderGeometry(1.3, 0.8, 7, 10, 1).rotateZ(Math.PI / 2).scale(1, 0.7, 1), color, 0, 0.3, 0);
      part(new THREE.BoxGeometry(6.6, 0.15, 2.2), '#e9dfc9', 0, 0.95, 0);
      if (i % 2) {
        part(new THREE.CylinderGeometry(0.08, 0.1, 7, 8), '#8a6a48', 0, 4.4, 0);
        part(new THREE.ConeGeometry(2.3, 5.5, 3).scale(1, 1, 0.05), '#f6f3ea', 1.2, 4.6, 0);
      } else part(new THREE.BoxGeometry(2.2, 1.4, 1.7), '#f4f1de', -1, 1.7, 0);
      g.position.set(x, 0, z); g.rotation.y = i * 1.3; scene.add(g);
      return g;
    });
  let t = 0;
  return (dt) => {
    t += dt;
    boats.forEach((b, i) => { b.position.y = Math.sin(t * 1.3 + i) * 0.18; b.rotation.z = Math.sin(t + i * 2) * 0.05; });
  };
}
