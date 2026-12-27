// Cenário: Rio (x ≈ 0), rodovia e São Paulo (x ≈ 900). Unidades em metros, +z é o sul.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROAD = 14;
export const RIO_X = [-150, -75, 0, 75, 150], RIO_Z = [-120, -40, 40, 110];
export const SP_X = [750, 825, 900, 975, 1050], SP_Z = [-120, -40, 40, 120];
export const solids = [];   // caixas com colisão
export const roads = [];    // retângulos de asfalto (para o minimapa)
export const nodes = [];    // cruzamentos: {x, z, next:[nós]}

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const parts = [];
function add(geo, color, x, y, z) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  parts.push(g);
}
const box = (x, z, w, h, d, color, y = 0) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z);
function solid(x, z, w, d) { solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }

function road(x0, z0, x1, z1) {
  const w = Math.abs(x1 - x0) + ROAD, d = Math.abs(z1 - z0) + ROAD;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, horiz = z0 === z1;
  box(cx, cz, w, horiz ? 0.12 : 0.1, d, '#33363b');
  roads.push({ x: cx - w / 2, z: cz - d / 2, w, d });
  const len = horiz ? w : d;
  for (let s = -len / 2 + 6; s < len / 2 - 4; s += 9)
    box(horiz ? cx + s : cx, horiz ? cz : cz + s, horiz ? 4 : 0.35, 0.02, horiz ? 0.35 : 4, '#f4d35e', 0.13);
}

function grid(xs, zs) {
  const g = xs.map((x) => zs.map((z) => { const n = { x, z, next: [] }; nodes.push(n); return n; }));
  const link = (a, b) => { a.next.push(b); b.next.push(a); };
  g.forEach((col, i) => col.forEach((n, j) => {
    if (i) link(n, g[i - 1][j]);
    if (j) link(n, col[j - 1]);
  }));
  for (const x of xs) road(x, zs[0], x, zs.at(-1));
  for (const z of zs) road(xs[0], z, xs.at(-1), z);
  return g;
}

function building(x, z, w, h, d, color, windows) {
  box(x, z, w, h, d, color);
  for (let y = 3; y < h - 2; y += 3.6) box(x, z, w + 0.15, 1.3, d + 0.15, windows, y);
  box(x, z, w * 0.4, 1.6, d * 0.4, '#777', h);
  solid(x, z, w, d);
}

function tree(x, z, palm) {
  if (palm) {
    box(x, z, 0.6, 7, 0.6, '#8d6b45');
    for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]])
      box(x + dx, z + dz, dx ? 3.2 : 0.9, 0.3, dz ? 3.2 : 0.9, '#2f8f4e', 6.9);
  } else {
    box(x, z, 0.5, 2.5, 0.5, '#6b4f35');
    add(new THREE.IcosahedronGeometry(2, 0), '#3f7d46', x, 3.8, z);
  }
  solid(x, z, 0.6, 0.6);
}

// Percorre os quarteirões entre as ruas e entrega o centro e o tamanho útil.
function blocks(xs, zs, fn) {
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const w = xs[i + 1] - xs[i] - ROAD, d = zs[j + 1] - zs[j] - ROAD;
      const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
      box(x, z, w, 0.2, d, '#a9a49a');
      fn(i, j, x, z, w, d);
    }
}

function buildRio() {
  grid(RIO_X, RIO_Z);
  blocks(RIO_X, RIO_Z, (i, j, x, z, w, d) => {
    if (i === 1 && j === 1) {          // praça dos arcos
      for (let k = -4; k <= 4; k++) { box(x + k * 6, z, 1.8, 9, 3, '#f5f1e6'); solid(x + k * 6, z, 1.8, 3); }
      box(x, z, 52, 2.4, 3.4, '#f5f1e6', 9);
      for (let k = -4; k < 4; k++)
        add(new THREE.TorusGeometry(2.2, 0.5, 6, 10, Math.PI), '#f5f1e6', x + k * 6 + 3, 6.8, z);
      for (let k = -2; k <= 2; k++) tree(x + k * 12, z + d / 2 - 4, true);
      return;
    }
    if (i === 2 && j === 0) {          // campinho
      box(x, z, w - 8, 0.1, d - 8, '#4c9a52', 0.2);
      box(x, z, 0.4, 0.05, d - 8, '#fff', 0.3);
      for (const s of [-1, 1]) box(x + s * (w / 2 - 6), z, 0.4, 3, 9, '#fff', 0.2);
      return;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      building(x + sx * w / 4, z + sz * d / 4, w / 2 - 6, 6 + rnd() * (j === 2 ? 22 : 10), d / 2 - 6,
        pick(['#f2c14e', '#e07a5f', '#81b29a', '#f4f1de', '#7fb7d9', '#d98cb3']), '#4a6d8c');
  });
  // calçadão de ondas, areia e mar
  for (let x = -200; x < 200; x += 2.5) {
    const o = Math.sin(x / 6) * 2;
    box(x, 121, 2.5, 0.22, 8, '#f3efe4');
    box(x, 121 + o, 2.5, 0.24, 2.2, '#2b2b2b');
  }
  box(0, 145, 420, 0.15, 40, '#ecd59f');
  box(0, 290, 1000, 0.05, 250, '#1d86b5');
  for (let x = -170; x <= 170; x += 22) tree(x, 128, true);
  for (let i = 0; i < 40; i++) {
    const x = -180 + rnd() * 360, z = 134 + rnd() * 24, c = pick(['#e63946', '#ffd23f', '#2a9d8f', '#457b9d']);
    box(x, z, 0.15, 2.2, 0.15, '#eee');
    add(new THREE.ConeGeometry(1.8, 0.8, 8), c, x, 2.5, z);
  }
  // morros com casinhas e o rochedo na baía
  for (const [x, z, r, h] of [[-160, -240, 80, 75], [-30, -265, 100, 105], [110, -235, 75, 62], [-280, -40, 70, 80]]) {
    add(new THREE.ConeGeometry(r, h, 9), '#3c7a47', x, h / 2, z);
    for (let k = 0; k < 70; k++) {
      const a = rnd() * Math.PI * 2, t = rnd() * 0.45, rr = r * (1 - t);
      box(x + Math.cos(a) * rr, z + Math.sin(a) * rr, 4, 3.5, 4,
        pick(['#e76f51', '#f4a261', '#e9c46a', '#8ecae6', '#ffffff']), h * t);
    }
  }
  add(new THREE.SphereGeometry(34, 9, 7).scale(1, 1.9, 1), '#6b6257', 235, 0, 240);
  for (let z = -150; z <= 115; z += 30) solid(-207, z, 6, 30);
}

function buildHighway() {
  road(150, -40, 750, -40);
  const a = nodes.find((n) => n.x === 150 && n.z === -40), b = nodes.find((n) => n.x === 750 && n.z === -40);
  a.next.push(b); b.next.push(a);
  for (let x = 190; x < 720; x += 14) for (const s of [-1, 1]) if (rnd() > 0.35) tree(x, -40 + s * (14 + rnd() * 30), false);
  for (let x = 250; x < 700; x += 160) {
    add(new THREE.ConeGeometry(70, 45 + rnd() * 30, 8), '#587f4a', x, 25, -190);
    add(new THREE.ConeGeometry(60, 35 + rnd() * 30, 8), '#6b8f58', x + 60, 20, 130);
  }
  for (const [x, c] of [[195, '#1b7f3b'], [705, '#1b7f3b']]) {
    for (const s of [-1, 1]) { box(x, -40 + s * 9, 0.6, 7, 0.6, '#999'); solid(x, -40 + s * 9, 0.6, 0.6); }
    box(x, -40, 0.4, 2.6, 19, c, 6);
  }
}

function buildSP() {
  grid(SP_X, SP_Z);
  blocks(SP_X, SP_Z, (i, j, x, z, w, d) => {
    if (i === 1 && j === 1) {          // museu suspenso
      box(x, z, w - 14, 7, d - 30, '#3b4a54', 6);
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const px = x + s * (w / 2 - 8), pz = z + t * (d / 2 - 17);
        box(px, pz, 3, 14, 3, '#c0392b'); solid(px, pz, 3, 3);
      }
      return;
    }
    if (i === 2 && j === 2) {          // parque
      box(x, z, w - 4, 0.1, d - 4, '#4c8a4e', 0.2);
      for (let k = 0; k < 14; k++) tree(x + (rnd() - 0.5) * (w - 8), z + (rnd() - 0.5) * (d - 8), false);
      return;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      building(x + sx * w / 4, z + sz * d / 4, w / 2 - 5, 18 + rnd() * (j === 1 ? 60 : 34), d / 2 - 5,
        pick(['#8d99ae', '#adb5bd', '#6c757d', '#b08968', '#dee2e6']), pick(['#22333b', '#34526f', '#1b263b']));
  });
  for (let x = 720; x <= 1080; x += 40) { box(x, -148, 30, 20 + rnd() * 45, 14, '#565d66'); box(x, 150, 30, 20 + rnd() * 45, 14, '#565d66'); }
  solid(900, -148, 380, 14); solid(900, 150, 380, 14); solid(1078, 0, 6, 300);
}

export function buildWorld(scene) {
  box(400, 0, 2200, 1, 700, '#6f8f5a', -1.02);
  buildRio(); buildSP(); buildHighway();
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(mesh);
}
