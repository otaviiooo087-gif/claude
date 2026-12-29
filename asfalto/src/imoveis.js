// Vida civil: casas que existem no mapa (com interior), compra, aluguel, venda, sono, calendário e contas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { solids, roads, gpsLink } from './world.js';

const DAY_SECONDS = 720, WEEK = 7;
// style: cor das paredes, do piso e do telhado; bills = água + luz + internet por semana
export const PROPERTIES = [
  { id: 'IMV-001', name: 'Casa da Vila (onde tudo começou)', x: 232, z: -96, w: 9, d: 8, face: 1, price: 6000, rent: 0, bills: 90, start: true, wall: '#c9764f', floor: '#8d8578', roof: '#9a4a32' },
  { id: 'IMV-002', name: 'Casa no Morro da Esperança', x: 262, z: -96, w: 9, d: 8, face: 1, price: 24000, rent: 320, bills: 140, wall: '#d9c27a', floor: '#b08a63', roof: '#9a4a32' },
  { id: 'IMV-003', name: 'Sítio em Resende', x: 790, z: 90, w: 13, d: 10, face: -1, price: 70000, rent: 800, bills: 260, pool: true, wall: '#e8e1d0', floor: '#9b6b45', roof: '#8f3b28' },
  { id: 'IMV-004', name: 'Casa em São Paulo', x: 2905, z: 70, w: 11, d: 9, face: -1, price: 85000, rent: 950, bills: 320, wall: '#8c949c', floor: '#6e6258', roof: '#34383d' },
  { id: 'IMV-005', name: 'Mansão Jardim Montenegro 1', x: 505, z: 102, w: 17, d: 12, face: -1, price: 160000, rent: 2200, bills: 600, fee: 900, pool: true, mansion: true, wall: '#f1eee6', floor: '#cdbfa6', roof: '#3b3f45' },
  { id: 'IMV-006', name: 'Mansão Jardim Montenegro 2', x: 575, z: 106, w: 19, d: 13, face: -1, price: 240000, rent: 3000, bills: 800, fee: 900, pool: true, mansion: true, wall: '#e9d9bd', floor: '#d8cdb8', roof: '#7a3b2a' },
  { id: 'IMV-007', name: 'Mansão Jardim Montenegro 3', x: 646, z: 102, w: 17, d: 12, face: -1, price: 320000, rent: 3800, bills: 950, fee: 900, pool: true, mansion: true, wall: '#dfe3e6', floor: '#b9b2a6', roof: '#22262b' },
];
export const CONDO = { x0: 470, x1: 680, z0: 14, z1: 134, gate: 575 };

const mats = new Map();
export const mat = (color, o) => {
  const key = color + JSON.stringify(o || '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return mats.get(key);
};
// caixas agrupadas por material, para poucos desenhos por casa
export function batch() {
  const lists = new Map();
  return {
    box(x, y, z, w, h, d, color, o, r = 0) {
      const m = mat(color, o), g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      if (!lists.has(m)) lists.set(m, []);
      lists.get(m).push(g.index ? g.toNonIndexed() : g);
    },
    into(group) {
      for (const [m, list] of lists) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); }
      return group;
    },
  };
}
export const block = (x0, z0, x1, z1) => { const s = { x0, x1, z0, z1 }; solids.push(s); return s; };
const glass = { transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.6 }, shine = { emissive: '#ffd9a0', emissiveIntensity: 0.5 };

function floorMat(color, w, d) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), base = new THREE.Color(color);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = base.clone().offsetHSL(0, 0, (((i * 7 + j * 3) % 5) - 2) * 0.012).getStyle(); g.fillRect(i * 64, j * 64, 64, 64);
    g.strokeStyle = '#00000030'; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64);
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#00000014'; g.fillRect((i * 97) % 256, (i * 53 + i * i) % 256, 2, 2); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / 2.4, d / 2.4);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.45 });
}

export function sign(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 144;
  const g = c.getContext('2d');
  g.fillStyle = '#10161de6'; g.fillRect(0, 0, 512, 144); g.fillStyle = '#ffd23f'; g.textAlign = 'center';
  g.font = '800 40px system-ui'; g.fillText(text, 256, 60, 490); g.font = '600 30px system-ui'; g.fillStyle = '#fff'; g.fillText(sub, 256, 112, 490);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map })); s.scale.set(4.2, 1.18, 1); return s;
}

function buildHouse(scene, p) {
  const { x, z, w, d, face } = p, H = p.mansion ? 4.2 : 3, T = 0.22;
  const group = new THREE.Group(), roof = new THREE.Group(), b = batch(), r = batch();
  const x0 = x - w / 2, x1 = x + w / 2, zf = z + face * d / 2, zb = z - face * d / 2, door = p.mansion ? 2.2 : 1.5;
  b.box(x, 0.1, z, w, 0.2, d, p.floor);
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floorMat(p.floor, w, d));
  slab.position.set(x, 0.205, z); slab.receiveShadow = true; group.add(slab);
  const wall = (cx, cz, ww, dd) => { b.box(cx, H / 2, cz, ww, H, dd, p.wall); block(cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2); };
  wall(x, zb, w + T, T); wall(x0, z, T, d); wall(x1, z, T, d);
  const side = (w - door) / 2;
  wall(x0 + side / 2, zf, side, T); wall(x1 - side / 2, zf, side, T);
  b.box(x, H - 0.3, zf, door, 0.6, T, p.wall);
  // janelas, rodapé e batente
  for (const s of [-1, 1]) {
    const wx = x + s * (door / 2 + side / 2), ww = Math.min(side * 0.6, 3.2);
    for (const out of [face * (T / 2 + 0.015)]) {
      b.box(wx, 1.65, zf + out, ww + 0.16, 1.36, 0.04, '#f4f1ea');
      b.box(wx, 1.65, zf + out * 1.3, ww, 1.2, 0.03, '#7fa6bd', glass);
      b.box(wx, 1.65, zf + out * 1.45, 0.05, 1.2, 0.03, '#f4f1ea');
    }
    b.box(x + s * (w / 2 + 0.13), 1.7, z, 0.04, 1.3, Math.min(d * 0.4, 3), '#7fa6bd', glass);
  }
  b.box(x + door / 2 + 0.05, 1.2, zf, 0.1, 2.4, T + 0.08, '#5b3a22'); b.box(x - door / 2 - 0.05, 1.2, zf, 0.1, 2.4, T + 0.08, '#5b3a22');
  // cama com travesseiros (fundo esquerdo), guarda-roupa
  const back = (dist) => zb + face * dist;
  const bx = x0 + 1.6;
  b.box(bx, 0.42, back(1.35), 1.9, 0.3, 2.2, '#5b3a22', null, 0.05);
  b.box(bx, 0.66, back(1.35), 1.8, 0.22, 2.1, '#f2efe8', null, 0.09);
  b.box(bx, 0.79, back(1.75), 1.84, 0.1, 1.3, p.mansion ? '#1f3a5f' : '#8a3b3b', null, 0.04);
  for (const s of [-0.45, 0.45]) b.box(bx + s, 0.84, back(0.55), 0.62, 0.16, 0.4, '#ffffff', null, 0.07);
  b.box(bx, 0.95, back(0.2), 1.95, 0.9, 0.12, '#5b3a22', null, 0.04);
  b.box(x0 + 0.45, 1.15, back(3.5), 0.6, 2.1, 1.4, '#7b5433', null, 0.03);
  // cozinha no fundo direito: geladeira, fogão e pia
  b.box(x1 - 0.55, 1.05, back(0.55), 0.8, 1.9, 0.75, '#dfe3e6', { metalness: 0.5, roughness: 0.3 }, 0.05);
  b.box(x1 - 1.45, 0.65, back(0.5), 0.8, 0.9, 0.65, '#cfd3d6', null, 0.03);
  for (const s of [-0.18, 0.18]) for (const t of [-0.14, 0.14]) b.box(x1 - 1.45 + s, 1.12, back(0.5) + t, 0.18, 0.04, 0.18, '#17181b');
  b.box(x1 - 2.55, 0.65, back(0.5), 1.3, 0.9, 0.65, '#8a6a48', null, 0.02); b.box(x1 - 2.55, 1.12, back(0.5), 1.34, 0.06, 0.68, '#2f3338');
  // sala: sofá, mesa de centro, tapete, televisão
  const sx = x1 - 2, sz = zf - face * 1.3;
  b.box(sx, 0.22, sz - face * 1.0, 2.8, 0.03, 1.8, p.mansion ? '#b9a88c' : '#6b4f7a');
  b.box(sx, 0.48, sz, 2.1, 0.35, 0.85, '#3d4a5c', null, 0.12); b.box(sx, 0.85, sz + face * 0.33, 2.1, 0.6, 0.22, '#3d4a5c', null, 0.1);
  for (const s of [-1.1, 1.1]) b.box(sx + s, 0.66, sz, 0.22, 0.45, 0.85, '#33404f', null, 0.08);
  b.box(sx, 0.52, sz - face * 1.05, 1.1, 0.08, 0.55, '#5b3a22', null, 0.03);
  b.box(sx, 0.5, sz - face * 2.3, 1.7, 0.55, 0.4, '#2b2f36'); b.box(sx, 1.3, sz - face * 2.32, 1.5, 0.85, 0.07, '#05070a', { roughness: 0.1, metalness: 0.7 }, 0.02);
  if (p.mansion) {
    b.box(x, 0.95, z, 2.4, 0.09, 1.2, '#4a2f1c', null, 0.02); b.box(x, 0.55, z, 0.18, 0.75, 0.18, '#4a2f1c');
    for (const s of [-0.8, 0, 0.8]) for (const t of [-0.95, 0.95]) { b.box(x + s, 0.62, z + t, 0.45, 0.08, 0.45, '#e6dccb'); b.box(x + s, 0.95, z + t * 1.22, 0.45, 0.6, 0.06, '#e6dccb'); }
  }
  // quintal: muro baixo nas laterais, vasos e, se tiver, piscina
  for (const s of [-1, 1]) { b.box(x + s * (door / 2 + 1), 0.35, zf + face * 0.9, 0.55, 0.45, 0.55, '#8c5a3c'); b.box(x + s * (door / 2 + 1), 0.82, zf + face * 0.9, 0.6, 0.6, 0.6, '#3f6b2a', null, 0.28); }
  b.box(x, 0.06, zf + face * 2.2, door + 0.6, 0.12, 4.2, '#b9b4aa');
  if (p.pool) {
    const px = x1 + 4.4;
    b.box(px, 0.1, z, 6.4, 0.2, 9.4, '#d9d4c8'); b.box(px, 0.22, z, 4.6, 0.06, 7.6, '#2bb6d6', { roughness: 0.05, metalness: 0.3, emissive: '#0a5566', emissiveIntensity: 0.4 });
    for (const s of [-2.4, 0, 2.4]) { b.box(px + 2.75, 0.42, z + s, 0.55, 0.1, 1.5, '#f4f1ea', null, 0.04); b.box(px + 2.75, 0.62, z + s - 0.7, 0.55, 0.45, 0.1, '#f4f1ea', null, 0.04); }
  }
  // telhado em duas águas (casas) ou laje com platibanda (mansões)
  if (p.mansion) {
    r.box(x, H + 0.15, z, w + 1, 0.3, d + 1, '#e9e6df'); r.box(x, H + 0.45, z, w + 0.2, 0.3, d + 0.2, p.roof);
    for (const s of [-1, 1]) b.box(x + s * (door / 2 + 0.7), H / 2, zf + face * 1.6, 0.35, H, 0.35, '#f4f1ea');
    r.box(x, H + 0.12, zf + face * 1.3, door + 2.6, 0.24, 2.8, '#e9e6df');
  }
  r.into(roof);
  if (!p.mansion) {
    const rise = 1.5, half = d / 2 + 0.5, len = Math.hypot(half, rise), tile = mat(p.roof);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.14, len), tile);
      m.position.set(x, H + rise / 2 + 0.05, z + s * half / 2); m.rotation.x = s * Math.atan2(rise, half); m.castShadow = true; roof.add(m);
    }
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(gable), mat(p.wall, { side: THREE.DoubleSide }));
      m.position.set(x + s * w / 2, H, z); m.rotation.y = Math.PI / 2; roof.add(m);
    }
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat('#fff3d6', shine)); lamp.position.set(x, H - 0.35, z); group.add(lamp);
  b.into(group); scene.add(group, roof);
  const plate = sign(p.name, p.id); plate.position.set(x, H + 2.4, zf + face * 0.6); scene.add(plate);
  return { p, group, roof, plate, H, door: { x, z: zf + face * 1.4 }, inside: (px, pz) => px > x0 && px < x1 && pz > z - d / 2 && pz < z + d / 2,
    lock: { x0: x - door / 2, x1: x + door / 2, z0: zf - T / 2, z1: zf + T / 2 } };
}

// a periferia onde tudo começou: rua de terra, vizinhos de reboco e tijolo, caixas-d'água e poste
function buildSuburb(scene) {
  const b = batch(), colors = ['#b9573c', '#c9764f', '#d9c27a', '#7fa39a', '#b9573c', '#cfc6b4', '#8f9fc0'];
  const lay = (x, z, w, d) => { b.box(x, 0.05, z, w, 0.08, d, '#9a7a55'); roads.push({ x: x - w / 2, z: z - d / 2, w, d }); };
  lay(290, -80, 150, 7); lay(212, -60, 7, 47);
  const house = (x, z, w, d, h, i, face) => {
    b.box(x, h / 2, z, w, h, d, colors[i % colors.length]);
    b.box(x, h + 0.12, z, w + 0.4, 0.24, d + 0.4, i % 3 ? '#8a8d90' : '#9a4a32');
    b.box(x - w / 4, 1.05, z + face * (d / 2 + 0.02), 1, 2.1, 0.08, '#4a3324');
    for (const s of [0.18, -0.02]) b.box(x + w * s + 0.6, 1.6, z + face * (d / 2 + 0.02), 0.9, 0.9, 0.06, '#253544', { roughness: 0.15, metalness: 0.5 });
    if (i % 2) b.box(x + w / 4, h + 0.75, z, 1.3, 1, 1.3, '#2f6fb5', null, 0.3);
    if (i % 3 === 1) for (const s of [-1, 1]) b.box(x + s * (w / 2 - 0.2), h + 0.9, z + d / 2 - 0.2, 0.25, 1.4, 0.25, '#b9573c');     // obra por terminar
    block(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  };
  [247, 277, 292, 307, 322, 338, 354].forEach((x, i) => house(x, -96 - (i % 3), 10, 8, 3 + (i % 3) * 1.4, i, 1));
  [228, 242, 256, 270, 284, 298, 312, 326, 340, 354].forEach((x, i) => house(x, -66 + (i % 2), 9, 7, 3 + ((i + 1) % 3) * 1.2, i + 3, -1));
  for (let x = 222; x < 364; x += 24) { b.box(x, 3.4, -84.2, 0.22, 6.8, 0.22, '#8f8a80'); b.box(x + 12, 6.3, -84.2, 24, 0.03, 0.03, '#111111'); }
  const name = sign('MORRO DA ESPERANÇA', 'onde tudo começou'); name.scale.set(7, 2, 1); name.position.set(216, 6, -78); scene.add(name);
  scene.add(b.into(new THREE.Group()));
  gpsLink([[212, -40], [212, -80], [340, -80]]);
}

// condomínio fechado: muro, portaria, rua interna e arborização
function buildCondo(scene) {
  const { x0, x1, z0, z1, gate } = CONDO, b = batch();
  const wall = (cx, cz, w, d) => { b.box(cx, 1.5, cz, w, 3, d, '#d8d2c4'); b.box(cx, 3.1, cz, w + 0.1, 0.2, d + 0.1, '#8c5a3c'); block(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2); };
  wall((x0 + gate - 8) / 2, z0, gate - 8 - x0, 0.5); wall((gate + 8 + x1) / 2, z0, x1 - gate - 8, 0.5);
  wall((x0 + x1) / 2, z1, x1 - x0, 0.5); wall(x0, (z0 + z1) / 2, 0.5, z1 - z0); wall(x1, (z0 + z1) / 2, 0.5, z1 - z0);
  // portaria e cancela
  b.box(gate - 10.5, 1.6, z0 + 3, 4, 3.2, 3.6, '#f1eee6'); b.box(gate - 10.5, 3.3, z0 + 3, 4.6, 0.25, 4.2, '#34383d');
  b.box(gate - 8.45, 1.9, z0 + 3, 0.05, 1, 2.4, '#7fa6bd', glass); block(gate - 12.5, z0 + 1.2, gate - 8.5, z0 + 4.8);
  b.box(gate - 3.5, 1.1, z0, 7, 0.12, 0.12, '#f4f1ea'); for (let k = 0; k < 6; k++) b.box(gate - 6.2 + k * 1.1, 1.1, z0, 0.5, 0.14, 0.14, '#d62828');
  for (const s of [-8, 8]) b.box(gate + s, 2, z0, 1, 4, 1, '#34383d');
  const lay = (ax, az, w, d) => { b.box(ax, 0.07, az, w, 0.1, d, '#3b3e43'); roads.push({ x: ax - w / 2, z: az - d / 2, w, d }); };
  lay(gate, (-33 + 70) / 2, 10, 103); lay((x0 + x1) / 2, 70, x1 - x0 - 12, 10);
  for (let k = x0 + 12; k < x1 - 8; k += 6) b.box(k, 0.13, 70, 2.6, 0.02, 0.18, '#f2c230');
  b.box((x0 + x1) / 2, 0.04, 105, x1 - x0 - 2, 0.06, 54, '#5f8f45');
  // palmeiras ao longo da rua interna
  const trunk = new THREE.CylinderGeometry(0.18, 0.28, 6, 8), leaf = new THREE.ConeGeometry(0.35, 3, 5).rotateX(Math.PI / 2).translate(0, 0, 1.5);
  for (let k = x0 + 16; k < x1 - 10; k += 22) for (const tz of [61, 79]) {
    if (Math.abs(k - gate) < 8) continue;
    const t = new THREE.Mesh(trunk, mat('#8a7257')); t.position.set(k, 3, tz); t.castShadow = true; scene.add(t);
    for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(leaf, mat('#3f7a2e')); l.position.set(k, 6, tz); l.rotation.set(0.35, (i / 8) * Math.PI * 2, 0, 'YXZ'); l.scale.set(1.6, 0.25, 1); scene.add(l); }
    block(k - 0.3, tz - 0.3, k + 0.3, tz + 0.3);
  }
  const name = sign('CONDOMÍNIO JARDIM MONTENEGRO', 'portaria 24 h'); name.scale.set(9, 2.5, 1); name.position.set(gate, 6, z0); scene.add(name);
  scene.add(b.into(new THREE.Group()));
  // entrada no traçado das ruas, para o GPS
  gpsLink([[gate, -40], [gate, 70]]);
}

export function createHomes({ scene, player, say, beep, closeMenu, api, extra = [] }) {
  buildCondo(scene);
  buildSuburb(scene);
  PROPERTIES.push(...extra);                                  // residências que vêm com a patente
  const houses = PROPERTIES.map((p) => buildHouse(scene, p));
  const s = { day: 1, hour: 9, owned: { 'IMV-001': 'own' }, home: 'IMV-001', debt: 0, caretaker: {}, value: 1, history: [], tier: null, seen: null };
  let current = null;
  const log = (text) => { s.history.unshift(`Dia ${s.day}: ${text}`); s.history.length = Math.min(s.history.length, 40); };
  const worth = (p) => Math.round(p.price * s.value);
  const weekly = () => Object.entries(s.owned).reduce((sum, [id, how]) => {
    const p = PROPERTIES.find((q) => q.id === id);
    return sum + p.bills + (p.fee || 0) + (how === 'rent' ? p.rent : Math.round(p.price * 0.0015)) + (s.caretaker[id] ? 450 : 0);
  }, 0);
  // portas trancadas nas casas que não são suas
  function locks() {
    for (const h of houses) {
      const open = !!s.owned[h.p.id], i = solids.indexOf(h.lock);
      if (open && i >= 0) solids.splice(i, 1);
      if (!open && i < 0) solids.push(h.lock);
    }
  }
  function newDay() {
    s.day++;
    s.value = Math.min(1.6, s.value * 1.0008);                       // imóveis valorizam devagar
    if (s.day % WEEK) return;
    const bill = weekly() + s.debt, paid = Math.min(bill, api.money());
    api.pay(-paid); s.debt = bill - paid;
    log(`contas da semana R$ ${bill}${s.debt ? `, ficou devendo R$ ${s.debt}` : ' pagas'}`);
    say(s.debt ? `Contas atrasadas: você deve R$ ${s.debt}` : `Contas da semana pagas: R$ ${bill}`, 4);
  }
  function sleep(h) {
    api.blackout(`<b style="color:#ffd23f">Dormindo…</b><span>${h.p.name}</span>`, () => {
      if (s.hour >= 7) newDay();
      s.hour = 7; s.home = h.p.id; api.rest();
      say(`Dia ${s.day}, 07h. Você descansou.`, 3); api.save();
    });
    closeMenu();
  }
  function houseMenu(h) {
    const p = h.p, how = s.owned[p.id], options = [];
    if (how) {
      options.push(['Dormir até de manhã', () => sleep(h)]);
      if (s.home !== p.id) options.push(['Morar aqui (começo o jogo nesta casa)', () => { s.home = p.id; api.save(); say('Endereço atualizado', 1.5); }]);
      options.push(['Trocar de roupa', () => setTimeout(api.wardrobe)]);
      options.push([s.caretaker[p.id] ? 'Dispensar o caseiro (R$ 450/semana)' : 'Contratar caseiro — R$ 450/semana', () => { s.caretaker[p.id] = !s.caretaker[p.id]; api.save(); }]);
      if (s.debt) options.push([`Pagar contas atrasadas — R$ ${s.debt}`, () => { if (api.money() < s.debt) return say('Dinheiro insuficiente', 1.5); api.pay(-s.debt); s.debt = 0; api.save(); }]);
      if (how === 'own' && !p.start && !p.rank) options.push([`Vender — R$ ${Math.round(worth(p) * 0.85)}`, () => { api.pay(Math.round(worth(p) * 0.85)); delete s.owned[p.id]; if (s.home === p.id) s.home = 'IMV-001'; log(`vendeu ${p.name}`); locks(); closeMenu(); api.save(); }]);
      if (how === 'rent') options.push(['Entregar o aluguel', () => { delete s.owned[p.id]; if (s.home === p.id) s.home = 'IMV-001'; locks(); closeMenu(); api.save(); }]);
    } else if (p.rank) {
      options.push(['Exclusiva da patente: chega com a promoção', () => say('Suba de cargo para morar aqui', 2)]);
    } else {
      options.push([`Comprar — R$ ${worth(p)}`, () => {
        if (s.debt) return say('Pague as contas atrasadas primeiro', 2);
        if (api.money() < worth(p)) return say('Dinheiro insuficiente', 1.5);
        api.pay(-worth(p)); s.owned[p.id] = 'own'; log(`comprou ${p.name}`); beep(900); locks(); say(`${p.name} é sua`, 2.5); closeMenu(); api.save();
      }]);
      if (p.rent) options.push([`Alugar — R$ ${p.rent}/semana`, () => {
        if (api.money() < p.rent) return say('Dinheiro insuficiente', 1.5);
        api.pay(-p.rent); s.owned[p.id] = 'rent'; log(`alugou ${p.name}`); beep(700); locks(); closeMenu(); api.save();
      }]);
    }
    const info = how ? (how === 'rent' ? 'alugada' : 'sua') : p.rank ? 'da patente' : 'à venda';
    return [`${p.name} · ${info} · contas R$ ${p.bills + (p.fee || 0)}/semana`, options];
  }

  locks();
  return {
    state: s, houses, weekly, worth, sleep,
    get current() { return current; },
    estate: () => Object.entries(s.owned).filter(([, how]) => how === 'own').reduce((sum, [id]) => sum + worth(PROPERTIES.find((p) => p.id === id)), 0),
    // entrega as casas até a patente atual; quando chega uma melhor, o protagonista se muda para ela
    grant(rank) {
      const mine = extra.filter((p) => p.rank <= rank), best = mine.at(-1);
      for (const p of mine) s.owned[p.id] = 'own';
      locks();
      if (!best || (s.tier ?? 0) >= best.rank) return null;
      s.tier = best.rank; s.home = best.id;
      return best;
    },
    home: () => houses.find((h) => h.p.id === s.home) || houses[0],
    menu() {
      if (player.car) return null;
      const at = player.mesh.position;
      const h = current || houses.find((h) => Math.hypot(at.x - h.door.x, at.z - h.door.z) < 2.6);
      return h ? houseMenu(h) : null;
    },
    update(dt, pos) {
      s.hour += (dt * 24) / DAY_SECONDS;
      if (s.hour >= 24) { s.hour -= 24; newDay(); }
      current = houses.find((h) => h.inside(pos.x, pos.z)) || null;
      for (const h of houses) {
        h.roof.visible = h !== current;
        const d = Math.hypot(pos.x - h.p.x, pos.z - h.p.z);
        h.group.visible = d < 200; h.plate.visible = d < 60 && h !== current;
      }
    },
    clock: () => `Dia ${s.day} · ${String(Math.floor(s.hour)).padStart(2, '0')}h`,
    data: () => ({ ...s }),
    restore(d = {}) {
      Object.assign(s, { day: d.day || 1, hour: d.hour ?? 9, owned: { 'IMV-001': 'own', ...d.owned }, home: d.home || 'IMV-001', tier: d.tier ?? null, seen: d.seen ?? null, debt: d.debt || 0, caretaker: { ...d.caretaker }, value: d.value || 1, history: [...(d.history || [])] });
      locks();
    },
  };
}
