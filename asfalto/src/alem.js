// Além do eixo Rio–São Paulo: o Porto de Santos, a rodovia do oeste, a fronteira e a Bolívia. Tudo fictício.
import * as THREE from 'three';
import { roads, gpsLink as link, mountain } from './world.js';
import { batch, block, mat, sign } from './imoveis.js';
import { makeSea } from './mar.js';
import { waterNormals } from './textures.js';

// pistas: x0..x1 na altura z; board = balcão de embarque
export const AIRPORTS = [
  { id: 'rio', name: 'Rio de Janeiro', x0: 200, x1: 420, z: 105, board: [290, 27] },
  { id: 'sp', name: 'São Paulo', x0: 2660, x1: 2890, z: 105, board: [2760, 27] },
  { id: 'sjc', name: 'São José dos Campos', x0: 2080, x1: 2300, z: 150, board: [2130, 126] },
  { id: 'santos', name: 'Santos', x0: 2900, x1: 3060, z: 300, board: [2960, 274] },
  { id: 'bolivia', name: 'Bolívia', x0: 4520, x1: 4800, z: 160, board: [4620, 134] },
  { id: 'cgr', name: 'Campo Grande', x0: 3560, x1: 3790, z: 190, board: [3640, 166] },
  { id: 'paraguai', name: 'Paraguai', x0: 4050, x1: 4290, z: 196, board: [4180, 172] },
  { id: 'cayman', name: 'Ilhas Cayman', x0: 5180, x1: 5460, z: 130, board: [5250, 104], private: true },  // só de jatinho
];

// chão com grão, manchas e pedrinhas, para não ficar uma cor chapada
function soil(scene, color, x, y, z, w, d, stones) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), base = new THREE.Color(color);
  g.fillStyle = color; g.fillRect(0, 0, 512, 512);
  let seed = 9;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,20' : '255,245,225'},${0.02 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 50, 5 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.22).getStyle(); const k = r() < stones ? 3 : 1.5; g.fillRect(r() * 512, r() * 512, k, k); }
  if (!stones) { g.strokeStyle = '#00000030'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / 16, d / 16); map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  mesh.position.set(x, y, z); mesh.receiveShadow = true; scene.add(mesh);
}

// fachada com janelas desenhadas; repete por andar
const facades = new Map();
function facade(color) {
  if (facades.has(color)) return facades.get(color);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#00000018'; g.fillRect(0, 0, 256, 14);
  for (const x of [22, 150]) {
    g.fillStyle = '#e9e6de'; g.fillRect(x, 70, 86, 118);
    const sky = g.createLinearGradient(x, 76, x + 74, 182); sky.addColorStop(0, '#8fb6cf'); sky.addColorStop(1, '#23384a');
    g.fillStyle = sky; g.fillRect(x + 6, 76, 74, 106);
    g.fillStyle = '#e9e6de'; g.fillRect(x + 41, 76, 4, 106);
    g.fillStyle = '#00000035'; g.fillRect(x - 6, 190, 98, 8);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75 });
  facades.set(color, m);
  return m;
}
function tower(scene, x, z, w, h, d, color) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  for (let face = 0; face < 6; face++) {
    const width = face < 2 ? d : w, ru = Math.max(1, Math.round(width / 5)), rv = face === 2 || face === 3 ? 0 : Math.max(1, Math.round(h / 3.2));
    for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  }
  const mesh = new THREE.Mesh(g, facade(color)); mesh.position.set(x, h / 2, z); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  block(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
}

export function buildBeyond(scene) {
  const b = batch();
  soil(scene, '#85878a', 3150, 0.006, 370, 640, 130, 0);
  soil(scene, '#a9895c', 4640, 0.056, 30, 380, 260, 0.14);
  soil(scene, '#8b7a4a', 4175, -0.02, 30, 1550, 700, 0.06);
  const lay = (ax, az, bx, bz, w = 10, color = '#3b3e43') => {
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, sx = Math.abs(bx - ax) || w, sz = Math.abs(bz - az) || w;
    b.box(cx, 0.06, cz, sx, 0.1, sz, color); roads.push({ x: cx - sx / 2, z: cz - sz / 2, w: sx, d: sz });
  };
  const solidBox = (x, z, w, h, d, color) => { b.box(x, h / 2, z, w, h, d, color); block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
  const house = (x, z, w, h, d, color, i, face) => {
    solidBox(x, z, w, h, d, color);
    b.box(x, h + 0.18, z, w + 0.8, 0.36, d + 0.8, '#a3482f');
    b.box(x, 1.1, z + face * (d / 2 + 0.03), 1.3, 2.2, 0.08, ['#2f5d50', '#5b3a22', '#1f4e79'][i % 3]);
    for (const s of [-0.3, 0.3]) b.box(x + w * s, 1.7, z + face * (d / 2 + 0.03), 1.1, 1, 0.06, '#253544', { roughness: 0.15, metalness: 0.5 });
  };
  const strip = (a) => {
    const cx = (a.x0 + a.x1) / 2, w = a.x1 - a.x0;
    b.box(cx, 0.08, a.z, w, 0.12, 22, '#3b3e43');
    for (let x = a.x0 + 8; x < a.x1; x += 14) b.box(x, 0.15, a.z, 7, 0.02, 0.8, '#ffffff');
    const [bx, bz] = a.board;
    b.box(bx, 0.07, (bz + a.z) / 2, 34, 0.1, Math.abs(a.z - bz) + 6, '#8d929a');
    solidBox(bx - 11, bz - 3, 12, 4.5, 7, '#e4e8ec'); b.box(bx - 11, 4.7, bz - 3, 13, 0.4, 8, '#2f6f9f');
    const s = sign(`AEROPORTO · ${a.name.toUpperCase()}`, 'embarque'); s.scale.set(7, 2, 1); s.position.set(bx, 6, bz); scene.add(s);
  };
  for (const a of AIRPORTS.slice(2)) strip(a);

  // ---------- cidades: ruas em grade, quarteirões com prédios de janelas, praça e placa ----------
  const city = (name, sub, x0, x1, z0, z1, colors, tall, from) => {
    const zm = (z0 + z1) / 2;
    soil(scene, '#9b968c', (x0 + x1) / 2, 0.058, zm, x1 - x0 + 30, z1 - z0 + 30, 0);
    const xs = [], zs = [z0, zm, z1];
    for (let x = x0; x <= x1 + 1; x += (x1 - x0) / 4) xs.push(x);
    for (const z of zs) lay(x0 - 4, z, x1 + 4, z, 10);
    for (const x of xs) lay(x, z0 - 4, x, z1 + 4, 10);
    link([from, [xs[2], zm]]);
    let k = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const bx = (xs[i] + xs[i + 1]) / 2, bz = (zs[j] + zs[j + 1]) / 2, w = xs[i + 1] - xs[i] - 16, d = zs[j + 1] - zs[j] - 16;
      if (i === 1 && j === 0) {                                    // praça
        b.box(bx, 0.13, bz, w, 0.12, d, '#5f8f45');
        for (let t = 0; t < 8; t++) { const tx = bx + ((t % 4) - 1.5) * w / 4.5, tz = bz + (t > 3 ? d / 4 : -d / 4); b.box(tx, 1.6, tz, 0.35, 3.2, 0.35, '#6b5236'); b.box(tx, 3.9, tz, 3, 2.6, 3, '#3f6b2a', null, 1.2); }
        b.box(bx, 0.5, bz, 4, 0.8, 4, '#c9c4ba', null, 0.3); b.box(bx, 1.8, bz, 0.7, 2.4, 0.7, '#8a8a86');
        continue;
      }
      for (const s of [-1, 1]) { k++; tower(scene, bx + s * w / 4, bz, w / 2 - 2, 3.2 * (1 + ((k * 5) % tall)), d - 2, colors[k % colors.length]); }
    }
    const s = sign(name, sub); s.scale.set(9, 2.5, 1); s.position.set(xs[2], 8, zm); scene.add(s);
    for (let i = 0; i < 3; i++) { b.box(xs[i] + 6, 3.4, zm - 6, 0.2, 6.8, 0.2, '#6a6f76'); b.box(xs[i] + 6, 6.8, zm - 5.2, 0.2, 0.2, 1.8, '#6a6f76'); b.box(xs[i] + 6, 6.65, zm - 4.4, 0.5, 0.18, 0.5, '#fff3d6', { emissive: '#ffd9a0', emissiveIntensity: 0.8 }); }
  };
  city('TAUBATÉ', 'Vale do Paraíba', 1040, 1280, 20, 150, ['#d9c8a4', '#b98a6a', '#a9bfc9', '#e4ded0'], 4, [1160, -40]);
  city('CAMPO GRANDE', 'Mato Grosso do Sul', 3580, 3860, 60, 150, ['#c9a27a', '#d8d2c4', '#8fa3b0', '#c47a5a'], 6, [3720, 40]);
  city('CIUDAD GUARANÍ', 'Paraguai', 4080, 4320, 65, 160, ['#e0b25c', '#cf6f5a', '#7fa9a0', '#e8dcc0', '#8a9ad0'], 5, [4200, 40]);

  // ---------- Santos ----------
  b.box(3150, -0.5, 370, 640, 1, 130, '#8c8d8f');                                  // cais de concreto
  lay(3175, 200, 3175, 380, 14); lay(2900, 360, 3440, 360, 14); lay(2960, 274, 2960, 360, 10);
  link([[3175, 360], [2960, 360], [2960, 280]]);
  const boxes = ['#b3402f', '#2f6fb5', '#e0962f', '#3f7a4a', '#7a3f7a', '#c9ced3'];
  let k = 0;
  for (let x = 3200; x < 3420; x += 15) for (const z of [385, 397, 409]) {
    const high = 1 + ((k * 7) % 3);
    for (let y = 0; y < high; y++) { const c = boxes[(k + y * 2) % boxes.length]; b.box(x, 1.3 + y * 2.6, z, 12, 2.5, 5, c); for (let r = -5; r <= 5; r += 1.25) b.box(x + r, 1.3 + y * 2.6, z, 0.25, 2.4, 5.1, c); }
    block(x - 6, z - 2.5, x + 6, z + 2.5); k++;
  }
  for (const x of [3000, 3070, 3140]) {                                           // guindastes do cais
    for (const s of [-7, 7]) for (const t of [405, 428]) solidBox(x + s, t, 1.2, 22, 1.2, '#e8b21a');
    b.box(x, 22.6, 416, 16, 1.4, 26, '#e8b21a'); b.box(x, 24, 436, 2, 1.6, 44, '#e8b21a'); b.box(x, 14, 444, 0.15, 19, 0.15, '#222222'); b.box(x, 5, 444, 6, 2.4, 3, boxes[x % 5]);
  }
  for (let i = 0; i < 4; i++) { solidBox(3240 + i * 48, 335, 36, 8, 22, ['#b8b2a5', '#a9b4bd', '#c4a884', '#b8b2a5'][i]); b.box(3240 + i * 48, 8.3, 335, 37, 0.6, 23, '#5a6068'); b.box(3240 + i * 48, 2.6, 346.1, 8, 5, 0.2, '#3d4248'); for (let j = -16; j <= 16; j += 2) b.box(3240 + i * 48 + j, 4, 346.05, 0.3, 8, 0.12, '#7d858d'); for (const s of [-13, -8, 8, 13]) b.box(3240 + i * 48 + s, 5.6, 346.15, 3, 1.4, 0.1, '#253544', { roughness: 0.15, metalness: 0.5 }); b.box(3240 + i * 48, 1.3, 346.2, 7.4, 0.25, 0.12, '#e8b21a'); }
  for (let i = 0; i < 8; i++) house(2990 + i * 22 + (i > 6 ? 50 : i > 2 ? 30 : 0), 335, 13, 5 + (i % 3) * 2, 12, ['#d9c27a', '#7fa39a', '#c9764f', '#cfc6b4'][i % 4], i, 1);
  // navio cargueiro atracado
  b.box(3300, 3, 462, 150, 9, 30, '#27303a'); b.box(3300, 8.2, 462, 152, 1.4, 31, '#8f2a22'); b.box(3240, 16, 462, 16, 15, 22, '#eceff2'); b.box(3240, 24.6, 462, 4, 3, 4, '#b3402f');
  for (let x = 3265; x < 3370; x += 13) for (const z of [453, 462, 471]) b.box(x, 11, z, 12, 4, 7.5, boxes[(x + z) % 6]);
  const sea = makeSea(waterNormals(), { shore: 437, x: 3200, z0: 435, width: 1400, depth: 240 });
  scene.add(sea);
  const port = sign('PORTO DE SANTOS', 'cais · armazéns'); port.scale.set(10, 2.8, 1); port.position.set(3175, 9, 320); scene.add(port);

  // ---------- rodovia do oeste e fronteira ----------
  b.box(4450, -0.53, 30, 2100, 1, 700, '#8d8a55');
  lay(3400, 40, 4700, 40, 14);
  for (let x = 3410; x < 4690; x += 8) b.box(x, 0.13, 40, 3.5, 0.02, 0.22, '#f2c230');
  link([[3900, 40], [4600, 40], [4620, 134]]);
  lay(4620, 40, 4620, 134, 10);
  const trunk = new THREE.CylinderGeometry(0.25, 0.4, 3, 7), crown = new THREE.IcosahedronGeometry(2, 1);
  for (let i = 0; i < 260; i++) {
    const x = 3480 + ((i * 397) % 1000) + (i % 7), z = (i % 2 ? 62 : 18) + (i % 2 ? 1 : -1) * ((i * 131) % 150);
    const t = new THREE.Mesh(trunk, mat('#6b5236')), c = new THREE.Mesh(crown, mat(i % 3 ? '#4f6f2c' : '#72833a', { flatShading: true }));
    t.position.set(x, 1.5, z); c.position.set(x, 3.8, z); c.scale.setScalar(0.7 + (i % 5) * 0.15); scene.add(t, c);
  }
  // posto de fronteira
  for (const s of [-1, 1]) { solidBox(3950, 40 + s * 12, 8, 4, 6, '#e9e6df'); b.box(3950, 4.2, 40 + s * 12, 9, 0.4, 7, '#2f4f6f'); }
  b.box(3950, 5.6, 40, 1.2, 0.6, 19, '#c8102e'); b.box(3950.2, 5.0, 40, 1.2, 0.6, 19, '#f4c300'); b.box(3950.4, 4.4, 40, 1.2, 0.6, 19, '#1b7f3b');
  const border = sign('FRONTEIRA', 'Brasil ⇄ Bolívia'); border.scale.set(7, 2, 1); border.position.set(3950, 8.5, 40); scene.add(border);

  // ---------- Bolívia: vila de Santa Rosa (fictícia) ----------
  b.box(4640, 0.03, 30, 380, 0.04, 260, '#b9a276');
  lay(4460, -20, 4800, -20, 10, '#7a6a52'); lay(4700, -20, 4700, 100, 10, '#7a6a52'); lay(4540, -20, 4540, 100, 10, '#7a6a52');
  const adobe = ['#d9a066', '#e9d8b4', '#c96f4a', '#8fb3a8', '#e6c34a', '#b9d0e0', '#d98c8c'];
  for (let i = 0; i < 14; i++) { const x = 4470 + i * 24; if (Math.abs(x - 4620) > 16 && Math.abs(x - 4700) > 18 && Math.abs(x + 3 - 4540) > 18) { house(x, -36, 15, 4 + (i % 3), 10, adobe[i % 7], i, 1); house(x + 6, -4 - (i % 2), 13, 3.6 + ((i + 1) % 3), 9, adobe[(i + 3) % 7], i + 1, -1); } }
  // praça, igreja e feira
  b.box(4620, 0.12, 84, 80, 0.1, 56, '#a9967a');
  solidBox(4680, 84, 16, 11, 22, '#f1ead8'); b.box(4680, 11.4, 84, 17, 0.8, 23, '#a3482f'); solidBox(4668, 96, 6, 18, 6, '#f1ead8'); b.box(4668, 19, 96, 7, 2, 7, '#a3482f'); b.box(4668, 21.5, 96, 0.2, 3, 0.2, '#333333'); b.box(4668, 22, 96, 1.4, 0.2, 0.2, '#333333');
  for (let i = 0; i < 10; i++) {
    const x = [4572, 4586, 4600, 4642, 4656][i % 5], z = 72 + Math.floor(i / 5) * 18, c = ['#c8102e', '#f4c300', '#1b7f3b', '#7a3f7a', '#e0762f'][i % 5];
    b.box(x, 0.9, z, 3, 0.12, 1.6, '#7b5433'); for (const s of [-1.4, 1.4]) b.box(x + s, 1.3, z, 0.08, 2.6, 0.08, '#5b3a22');
    b.box(x, 2.7, z, 3.4, 0.14, 2.4, c); for (let j = -1; j <= 1; j++) b.box(x + j, 1.1, z, 0.7, 0.3, 1.1, ['#d98c2b', '#8a3b3b', '#5f8f3a'][(i + j + 3) % 3], null, 0.12);
    block(x - 1.5, z - 0.8, x + 1.5, z + 0.8);
  }
  for (let x = 4466; x < 4800; x += 26) { b.box(x, 3.2, -13.6, 0.2, 6.4, 0.2, '#6b5236'); b.box(x + 13, 6, -13.6, 26, 0.03, 0.03, '#111111'); }
  for (const [x, z, r, h] of [[760, -330, 130, 70], [1000, -360, 160, 105], [1280, -320, 110, 65], [1650, -350, 170, 120], [1960, -310, 100, 70], [2300, -370, 180, 100],
    [900, 280, 120, 60], [1350, 320, 150, 85], [1800, 300, 110, 55], [3500, -330, 140, 90], [3850, -360, 160, 80], [-460, -300, 150, 130], [5650, -250, 120, 70], [4560, -260, 130, 110], [4760, -240, 100, 85], [4950, 30, 110, 120], [4350, 290, 90, 60], [4880, 270, 120, 90]]) mountain(x, z, r, h, -3);
  const town = sign('SANTA ROSA', 'Bolívia'); town.scale.set(8, 2.3, 1); town.position.set(4500, 7, -20); scene.add(town);
  scene.add(b.into(new THREE.Group()));
}
