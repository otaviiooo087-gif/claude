// Cenário: Rio (x ≈ 0), rodovia e São Paulo (x ≈ 900). Unidades em metros, +z é o sul.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeMaterials, waterNormals } from './textures.js';

export const ROAD = 14;
export const RIO_X = [-300, -225, -150, -75, 0, 75, 150], RIO_Z = [-120, -40, 40, 110];
export const SP_X = [750, 825, 900, 975, 1050, 1125, 1200], SP_Z = [-120, -40, 40, 120, 200];
export const solids = [];   // caixas com colisão
export const roads = [];    // retângulos de asfalto (para o minimapa)
export const nodes = [];    // cruzamentos: {x, z, next:[nós]}

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const parts = {};
function add(geo, color, x, y, z, tex = 'plain') {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.translate(x, y, z);
  const c = new THREE.Color(color), pos = g.attributes.position, nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3), uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    col.set([c.r, c.g, c.b], i * 3);
    // projeta a textura pelo lado dominante da face, em metros
    const top = Math.abs(nor.getY(i)) > 0.6, side = Math.abs(nor.getX(i)) > Math.abs(nor.getZ(i));
    uv.set([top || !side ? pos.getX(i) : pos.getZ(i), top ? pos.getZ(i) : pos.getY(i)], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  (parts[tex] ||= []).push(g);
}
const box = (x, z, w, h, d, color, y = 0, tex) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, tex);
function solid(x, z, w, d) { solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }

function road(x0, z0, x1, z1) {
  const w = Math.abs(x1 - x0) + ROAD, d = Math.abs(z1 - z0) + ROAD;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, horiz = z0 === z1;
  box(cx, cz, w, horiz ? 0.12 : 0.1, d, '#4a4d52', 0, 'asphalt');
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

function building(x, z, w, h, d, color, tex) {
  h = Math.round(h / 3.6) * 3.6;                        // andares inteiros
  box(x, z, w, h, d, color, 0, tex);
  box(x, z, w + 0.5, 0.35, d + 0.5, '#cfcac0', h);        // beiral
  box(x, z, w + 0.2, 0.5, d + 0.2, '#6d6a66', 0.2);       // rodapé
  box(x - w * 0.18, z, w * 0.3, 1.8, d * 0.3, '#8a8f94', h + 0.35);
  add(new THREE.CylinderGeometry(1, 1, 1.8, 12), tex === 'home' ? '#3a6ea5' : '#9aa0a6', x + w * 0.22, h + 1.3, z - d * 0.15);
  if (tex === 'home')                                     // toldo nas lojas
    for (const s of [-1, 1]) box(x, z + s * (d / 2 + 0.6), w * 0.7, 0.2, 1.2, pick(['#b23a48', '#2a6f4f', '#e09f3e']), 2.9);
  solid(x, z, w, d);
}

function tree(x, z, palm) {
  if (palm) {
    for (let i = 0; i < 6; i++)
      add(new THREE.CylinderGeometry(0.24 - i * 0.015, 0.28 - i * 0.015, 1.25, 8), i % 2 ? '#8d6b45' : '#7d5e3c',
        x + i * i * 0.025, 0.6 + i * 1.2, z);
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.ConeGeometry(0.6, 4.2, 4).scale(1, 1, 0.12).rotateZ(-Math.PI / 2).translate(2, 0, 0)
        .rotateZ(-0.15 - (i % 3) * 0.18).rotateY((i * Math.PI * 2) / 9);
      add(leaf, i % 2 ? '#2f8f4e' : '#3da35d', x + 0.62, 7.4, z);
    }
  } else {
    add(new THREE.CylinderGeometry(0.22, 0.35, 3, 8), '#6b4f35', x, 1.5, z);
    for (const [dx, dy, dz, r] of [[0, 4.2, 0, 1.9], [1.1, 3.5, 0.4, 1.3], [-1, 3.6, -0.5, 1.4], [0.2, 5.3, -0.2, 1.2]])
      add(new THREE.IcosahedronGeometry(r, 1), pick(['#3f7d46', '#4f8f4a', '#356b3c']), x + dx, dy, z + dz);
  }
  solid(x, z, 0.6, 0.6);
}

// poste de luz
function lamp(x, z) {
  add(new THREE.CylinderGeometry(0.1, 0.15, 6, 8), '#3d4247', x, 3, z);
  box(x, z, 0.8, 0.2, 0.4, '#3d4247', 6);
  box(x, z, 0.5, 0.08, 0.3, '#fff3c4', 5.92);
  solid(x, z, 0.3, 0.3);
}

function stadium(x, z, rx, rz, color) {
  box(x, z, rx * 1.3, 0.1, rz * 1.2, '#4c9a52', 0.2, 'grass');
  box(x, z, 0.4, 0.05, rz * 1.2, '#fff', 0.3);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    if (i % 8 === 0) continue;                             // portões
    const px = x + Math.cos(a) * rx, pz = z + Math.sin(a) * rz;
    for (const [r, h] of [[0.86, 3], [0.93, 6], [1, 10]])
      box(x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r, 4.6, h, 4.6, r === 1 ? color : '#c9c6bf');
    solid(px, pz, 4.6, 4.6);
    if (i % 8 === 4) { box(px, pz, 0.6, 14, 0.6, '#555', 10); box(px, pz, 4, 2, 1, '#fff7d0', 24); }
  }
}

function docks(x, z, w, d) {
  building(x - w / 4, z, w / 2 - 8, 7.2, d - 14, '#b9aa96', 'home');
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    const px = x + 6 + k * 7, pz = z - d / 2 + 9 + i * 13, tall = 1 + Math.floor(rnd() * 3);
    for (let y = 0; y < tall; y++) box(px, pz, 5.4, 2.6, 11, pick(['#c0392b', '#2874a6', '#1e8449', '#d68910']), y * 2.65 + 0.2);
    solid(px, pz, 5.4, 11);
  }
}

// portal vermelho atravessando a rua
function gate(x, z) {
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.45, 0.55, 8, 10), '#c0392b', x + s * 8, 4, z); solid(x + s * 8, z, 1, 1); }
  box(x, z, 19, 0.6, 1, '#c0392b', 6.6);
  box(x, z, 22, 0.8, 1.4, '#22262b', 8);
}

// Percorre os quarteirões entre as ruas e entrega o centro e o tamanho útil.
function blocks(xs, zs, fn) {
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      const w = xs[i + 1] - xs[i] - ROAD, d = zs[j + 1] - zs[j] - ROAD;
      const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
      box(x, z, w, 0.2, d, '#bdb8ae', 0, 'walk');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(x + sx * (w / 2 - 0.8), z + sz * (d / 2 - 0.8));
      fn(i, j, x, z, w, d);
    }
}

function buildRio() {
  grid(RIO_X, RIO_Z);
  blocks(RIO_X, RIO_Z, (i, j, x, z, w, d) => {
    if (i === 0 && j === 1) return stadium(x, z, 27, 29, '#e8e2d0');
    if (i <= 1 && j !== 1) return docks(x, z, w, d);
    if (i === 3 && j === 1) {          // praça dos arcos
      for (let k = -4; k <= 4; k++) { box(x + k * 6, z, 1.8, 9, 3, '#f5f1e6'); solid(x + k * 6, z, 1.8, 3); }
      box(x, z, 52, 2.4, 3.4, '#f5f1e6', 9);
      for (let k = -4; k < 4; k++)
        add(new THREE.TorusGeometry(2.2, 0.5, 6, 10, Math.PI), '#f5f1e6', x + k * 6 + 3, 6.8, z);
      for (let k = -2; k <= 2; k++) tree(x + k * 12, z + d / 2 - 4, true);
      return;
    }
    if (i === 4 && j === 0) {          // campinho
      box(x, z, w - 8, 0.1, d - 8, '#4c9a52', 0.2, 'grass');
      box(x, z, 0.4, 0.05, d - 8, '#fff', 0.3);
      for (const s of [-1, 1]) box(x + s * (w / 2 - 6), z, 0.4, 3, 9, '#fff', 0.2);
      return;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      building(x + sx * w / 4, z + sz * d / 4, w / 2 - 6, 6 + rnd() * (j === 2 ? 22 : 10), d / 2 - 6,
        pick(['#f2c14e', '#e07a5f', '#81b29a', '#f4f1de', '#7fb7d9', '#d98cb3']), 'home');
  });
  // calçadão de ondas, areia e mar
  for (let x = -350; x < 200; x += 2.5) {
    const o = Math.sin(x / 6) * 2;
    box(x, 121, 2.5, 0.22, 8, '#f3efe4', 0, 'walk');
    box(x, 121 + o, 2.5, 0.24, 2.2, '#2b2b2b');
  }
  box(-75, 145, 570, 0.15, 40, '#ecd59f', 0, 'sand');
  for (let x = -324; x <= 170; x += 22) tree(x, 128, true);
  for (let i = 0; i < 65; i++) {
    const x = -330 + rnd() * 510, z = 134 + rnd() * 24, c = pick(['#e63946', '#ffd23f', '#2a9d8f', '#457b9d']);
    box(x, z, 0.15, 2.2, 0.15, '#eee');
    add(new THREE.ConeGeometry(1.8, 0.8, 8), c, x, 2.5, z);
  }
  // morros com casinhas e o rochedo na baía
  for (const [x, z, r, h] of [[-160, -240, 80, 75], [-30, -265, 100, 105], [110, -235, 75, 62], [-420, -40, 80, 85], [-330, -250, 90, 90]]) {
    add(new THREE.ConeGeometry(r, h, 9), '#3c7a47', x, h / 2, z, 'grass');
    for (let k = 0; k < 70; k++) {
      const a = rnd() * Math.PI * 2, t = rnd() * 0.45, rr = r * (1 - t);
      box(x + Math.cos(a) * rr, z + Math.sin(a) * rr, 4, 3.5, 4,
        pick(['#e76f51', '#f4a261', '#e9c46a', '#8ecae6', '#ffffff']), h * t);
    }
  }
  add(new THREE.SphereGeometry(34, 32, 24).scale(1, 1.9, 1), '#9a8c7c', 235, 0, 240);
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
    if (i === 2 && j === 3) return stadium(x, z, 26, 30, '#8d2f39');
    if (i >= 4 && j <= 1) {            // bairro oriental
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        building(x + sx * w / 4, z + sz * d / 4, w / 2 - 6, 7.2 + rnd() * 8, d / 2 - 6, pick(['#f4f1de', '#e8c9a0', '#d9d9d9']), 'home');
        box(x + sx * w / 4, z + sz * (d / 2 - 1.5), w / 2 - 8, 0.5, 2, '#a52a2a', 3.4);
      }
      for (let k = -2; k <= 2; k++) {   // lanternas
        lamp(x + k * 11, z - d / 2 + 1.5);
        add(new THREE.SphereGeometry(0.55, 10, 8), '#e63946', x + k * 11, 5.2, z - d / 2 + 1.5);
      }
      return;
    }
    if (i === 2 && j === 2) {          // parque
      box(x, z, w - 4, 0.1, d - 4, '#4c8a4e', 0.2, 'grass');
      for (let k = 0; k < 14; k++) tree(x + (rnd() - 0.5) * (w - 8), z + (rnd() - 0.5) * (d - 8), false);
      return;
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      building(x + sx * w / 4, z + sz * d / 4, w / 2 - 5, 18 + rnd() * (j === 1 ? 60 : 34), d / 2 - 5,
        pick(['#c3cbd9', '#e4e8ec', '#9aa3ab', '#d6b59a', '#ffffff']), 'tower');
  });
  for (let x = 720; x <= 1220; x += 40) for (const z of [-148, 228]) box(x, z, 30, 21.6 + rnd() * 45, 14, '#9aa3ad', 0, 'tower');
  solid(975, -148, 540, 14); solid(975, 228, 540, 14); solid(1228, 40, 6, 390);
  gate(1125, -110); gate(1125, -10);
}

export function buildWorld(scene) {
  box(400, -92.5, 2200, 1, 515, '#6f8f5a', -1.02, 'grass');
  box(850, 240, 1300, 1, 150, '#6f8f5a', -1.02, 'grass');
  buildRio(); buildSP(); buildHighway();
  const materials = makeMaterials();
  for (const [name, list] of Object.entries(parts)) {
    const { mat, u, v } = materials[name];
    const geo = mergeGeometries(list), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / u, uv.getY(i) / v);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const normals = waterNormals();
  normals.repeat.set(60, 16);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1000, 260).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#0e6b86', roughness: 0.12, metalness: 0.35, normalMap: normals }));
  sea.position.set(-100, -0.2, 294);
  scene.add(sea);
  return (dt) => { normals.offset.x += dt * 0.02; normals.offset.y += dt * 0.035; };
}
