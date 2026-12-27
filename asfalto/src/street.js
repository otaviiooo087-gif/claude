// Detalhes de rua brasileira: letreiros, placas, postes com fios, faixas, barracas e orelhões.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SHOPS = [
  ['BAR DO ZÉ', '#b3151b', '#fff'], ['PADARIA PÃO QUENTE', '#f2b705', '#5a2500'], ['FARMÁCIA POPULAR', '#fff', '#c1121f'],
  ['AÇAÍ DA PRAIA', '#4b1d6b', '#fff'], ['MERCADINHO SÃO JORGE', '#14532d', '#fff'], ['LANCHES & PASTEL', '#e85d04', '#fff'],
  ['BORRACHARIA 24H', '#111', '#ffd23f'], ['SALÃO DA CIDA', '#d6336c', '#fff'], ['CALDO DE CANA', '#2b9348', '#fdf0d5'],
  ['LOTÉRICA', '#1d4ed8', '#fff'],
];

export const spots = [];   // onde dá para interagir: {type, x, z}
export const bumps = [];   // lombadas

const flat = new Map();   // material -> geometrias
function sign(text, bg, fg, x, y, z, w, h, turn) {
  const key = `${text}|${bg}`;
  if (!flat.has(key)) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 96);
    g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(6, 6, 500, 84);
    g.fillStyle = fg; g.font = '800 52px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 52, 470);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    flat.set(key, { mat: new THREE.MeshStandardMaterial({ map, roughness: 0.7 }), list: [] });
  }
  flat.get(key).list.push(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z));
}

// letreiro nas duas frentes de um prédio
export function shopSigns(x, z, w, d, pick) {
  for (const s of [-1, 1]) {
    const [text, bg, fg] = SHOPS[Math.floor(pick() * SHOPS.length)];
    spots.push({ type: text, x: x + w * 0.1, z: z + s * (d / 2 + 1.3) });
    sign(text, bg, fg, x + w * 0.1, 3.42, z + s * (d / 2 + 0.2), Math.min(7, w * 0.7), 0.85, s > 0 ? 0 : Math.PI);
  }
}

const wires = [];
function wire(a, b, y, sag) {
  let prev = new THREE.Vector3(a.x, y, a.z);
  for (let i = 1; i <= 8; i++) {
    const t = i / 8, p = new THREE.Vector3(a.x + (b.x - a.x) * t, y - Math.sin(t * Math.PI) * sag, a.z + (b.z - a.z) * t);
    wires.push(prev, p); prev = p;
  }
}

export function dressStreets({ xs, zs, names, box, add, solid, rnd, road }) {
  const half = road / 2;
  // faixas de pedestre nos cruzamentos
  for (const x of xs) for (const z of zs)
    for (let k = -half + 1; k < half; k += 1.5) {
      for (const s of [-1, 1]) {
        if (x + s * 10 > xs[0] && x + s * 10 < xs.at(-1)) box(x + s * (half + 2), z + k, 3, 0.02, 0.7, '#e9e9e4', 0.14);
        if (z + s * 10 > zs[0] && z + s * 10 < zs.at(-1)) box(x + k, z + s * (half + 2), 0.7, 0.02, 3, '#e9e9e4', 0.14);
      }
    }
  // postes de concreto com transformador e fios embolados
  for (const z of zs) {
    let last = null;
    for (let x = xs[0] + 12; x < xs.at(-1) - 6; x += 25) {
      if (xs.some((r) => Math.abs(r - x) < half + 2)) continue;
      const p = { x, z: z - half - 0.7 };
      add(new THREE.CylinderGeometry(0.16, 0.24, 9, 8), '#a7a39a', p.x, 4.5, p.z);
      box(p.x, p.z, 1.8, 0.12, 0.12, '#5b4a3a', 8.3);
      if (rnd() < 0.3) add(new THREE.CylinderGeometry(0.45, 0.45, 1, 10), '#6d7378', p.x, 7, p.z + 0.4);
      solid(p.x, p.z, 0.4, 0.4);
      if (last && x - last.x < 60) for (const [y, sag] of [[8.4, 0.5], [8.1, 0.8], [7.4, 1.1], [6.8, 0.7]]) wire(last, p, y, sag + rnd() * 0.3);
      last = p;
    }
  }
  // placas azuis com o nome da rua
  xs.forEach((x, i) => zs.forEach((z, j) => {
    const px = x + half + 0.6, pz = z - half - 0.6;
    add(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), '#6b7075', px, 1.6, pz);
    const name = names[(i * 3 + j) % names.length];
    for (const turn of [0, Math.PI]) sign(name, '#15458a', '#fff', px, 3.4, pz + (turn ? -0.02 : 0.02), 2.6, 0.5, turn);
  }));
  // lombadas, barracas e orelhões
  for (let i = 0; i < xs.length - 1; i++) {
    const x = (xs[i] + xs[i + 1]) / 2;
    zs.forEach((z, j) => {
      if ((i + j) % 4 === 1) bumps.push({ x: x + 14, z });
      if ((i + j) % 4 === 1)
        for (let k = -half + 0.5; k < half; k += 1)
          add(new THREE.CylinderGeometry(0.75, 0.75, 1, 20, 1, false).rotateX(Math.PI / 2).scale(1, 0.3, 1), (Math.floor(k + half) & 1) ? '#f2c400' : '#26272b', x + 14, 0.08, z + k);
      const side = z + half + 1.3;
      if ((i + 2 * j) % 5 === 0) {                 // barraca de pastel
        box(x - 14, side, 2.4, 1.1, 1.2, '#f1f1ee', 0.2);
        for (const s of [-1.1, 1.1]) box(x - 14 + s, side, 0.08, 2.4, 0.08, '#888', 0.2);
        for (let k = -3; k <= 2; k++) box(x - 14 + k * 0.45 + 0.22, side, 0.45, 0.12, 1.7, k & 1 ? '#fff' : '#d62828', 2.6);
        sign('PASTEL', '#ffd23f', '#7a1f00', x - 14, 1, side - 0.62, 1.8, 0.45, Math.PI);
        solid(x - 14, side, 2.4, 1.2);
        spots.push({ type: 'PASTEL', x: x - 14, z: side - 1.3 });
      } else if ((i + 2 * j) % 5 === 3) {          // orelhão
        add(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 6), '#555', x - 14, 0.9, side);
        add(new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(1, 1.25, 1), '#f7a400', x - 14, 2, side);
        solid(x - 14, side, 0.4, 0.4);
        spots.push({ type: 'ORELHÃO', x: x - 14, z: side - 0.8 });
      }
    });
  }
}

export function addStreetMeshes(scene) {
  for (const { mat, list } of flat.values()) scene.add(new THREE.Mesh(mergeGeometries(list), mat));
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: '#17181a' }));
  scene.add(lines);
}
