// Carrocerias em superfícies curvas (seções transversais ao longo do comprimento),
// com caixas de roda, vidros, colunas, rodas de liga, placas e pintura de viatura e táxi.
// Modelos originais, sem marcas reais.
import { attachSupercar, CARS3D } from './supercarro.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const mats = {}, geos = {};
const std = (c, roughness = 0.6, metalness = 0) => (mats[c + roughness + metalness] ||= new THREE.MeshStandardMaterial({ color: c, roughness, metalness }));
const paint = (c) => (mats['p' + c] ||= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06 }));
const cached = (k, f) => (geos[k] ||= f());
const rbox = (w, h, d, r = 0.02) => cached(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
export const glass = () => (mats.glass ||= new THREE.MeshPhysicalMaterial({ color: '#1d2d38', roughness: 0.03, metalness: 0.45, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1.6 })), black = () => std('#121315', 0.75), chrome = () => std('#d5d9dd', 0.18, 0.95);
const lamp = (c, glow) => (mats['l' + c] ||= new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: glow, roughness: 0.15, metalness: 0.2 }));

function add(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; g.add(m);
  return m;
}

// ---------- medidas: [z, altura, meia largura]; z cresce para a frente ----------
export const MODELS = {
  sedan: { axles: [-1.45, 1.45], floor: 0.34,
    body: [[-2.3, 0.82, 0.84], [-2.18, 1.0, 0.95], [-1.5, 1.07, 1.02], [0, 1.04, 1.03], [1.05, 1.02, 1.02], [1.7, 0.93, 0.99], [2.15, 0.8, 0.92], [2.32, 0.62, 0.8]],
    cab: [[-1.7, 1.06], [-1.0, 1.55], [-0.45, 1.66], [0.15, 1.62], [1.15, 1.02]], roof: [-1.0, 0.2], pillars: [-0.3] },
  hatch: { axles: [-1.38, 1.45], floor: 0.34,
    body: [[-2.08, 0.9, 0.86], [-1.95, 1.08, 0.97], [-1.2, 1.1, 1.02], [0, 1.05, 1.02], [0.95, 1.02, 1.01], [1.65, 0.92, 0.98], [2.1, 0.79, 0.91], [2.27, 0.6, 0.79]],
    cab: [[-2.0, 1.08], [-1.7, 1.62], [-0.7, 1.72], [0.05, 1.66], [1.1, 1.02]], roof: [-1.7, 0.1], pillars: [-0.35, -1.45] },
  suv: { axles: [-1.45, 1.45], floor: 0.46,
    body: [[-2.28, 0.95, 0.92], [-2.18, 1.22, 1.02], [-1.3, 1.28, 1.07], [0, 1.24, 1.07], [1.1, 1.22, 1.06], [1.8, 1.13, 1.03], [2.2, 0.98, 0.96], [2.34, 0.72, 0.84]],
    cab: [[-2.22, 1.24], [-2.02, 1.92], [-0.8, 2.02], [0.3, 1.94], [1.2, 1.22]], roof: [-2.02, 0.35], pillars: [-0.3, -1.45] },
  popular: { axles: [-1.22, 1.3], floor: 0.34,
    body: [[-1.84, 0.88, 0.82], [-1.72, 1.08, 0.93], [-1.0, 1.1, 0.97], [0, 1.06, 0.97], [0.85, 1.04, 0.96], [1.5, 0.93, 0.94], [1.88, 0.8, 0.87], [2.03, 0.6, 0.76]],
    cab: [[-1.78, 1.08], [-1.55, 1.66], [-0.55, 1.77], [0.1, 1.7], [1.0, 1.04]], roof: [-1.55, 0.15], pillars: [-0.3, -1.3] },
  pickup: { axles: [-1.6, 1.45], floor: 0.48,
    body: [[-2.48, 0.9, 0.95], [-2.4, 1.14, 1.03], [-1.2, 1.16, 1.05], [0, 1.16, 1.05], [1.05, 1.16, 1.04], [1.75, 1.08, 1.01], [2.18, 0.94, 0.95], [2.32, 0.68, 0.84]],
    cab: [[-0.72, 1.14], [-0.58, 1.8], [0.2, 1.86], [0.6, 1.8], [1.2, 1.14]], roof: [-0.58, 0.6], pillars: [0] },
  perua: { axles: [-1.4, 1.42], floor: 0.42,
    body: [[-2.24, 0.9, 0.92], [-2.16, 1.2, 1.0], [-1, 1.22, 1.02], [1, 1.22, 1.02], [1.9, 1.2, 1.01], [2.18, 1.05, 0.95], [2.26, 0.72, 0.86]],
    cab: [[-2.18, 1.2], [-2.08, 2.1], [-1, 2.2], [1.4, 2.16], [1.85, 1.9], [2.14, 1.2]], roof: [-2.08, 1.6], pillars: [-1.0, 0.15, 1.2] },
  // utilitário grande e quadrado (viaturas e quem gosta de carrão)
  serrano: { axles: [-1.55, 1.55], floor: 0.5,
    body: [[-2.5, 1.0, 0.98], [-2.4, 1.28, 1.07], [-1.3, 1.32, 1.1], [1.1, 1.3, 1.1], [1.55, 1.24, 1.09], [2.35, 1.16, 1.04], [2.46, 0.78, 0.96]],
    cab: [[-2.44, 1.3], [-2.34, 2.08], [-0.8, 2.12], [0.55, 2.06], [1.15, 1.29]], roof: [-2.34, 0.6], pillars: [-0.25, -1.3] },
  // sedã de luxo comprido, frente alta e reta, pintura em dois tons
  imperial: { axles: [-1.85, 1.9], floor: 0.36,
    body: [[-2.85, 0.86, 0.9], [-2.72, 1.1, 1.01], [-1.6, 1.16, 1.06], [0, 1.14, 1.07], [1.1, 1.16, 1.07], [2.5, 1.12, 1.03], [2.8, 1.08, 0.98], [2.86, 0.66, 0.92]],
    cab: [[-1.95, 1.14], [-1.45, 1.68], [-0.4, 1.76], [0.45, 1.72], [1.1, 1.14]], roof: [-1.45, 0.45], pillars: [-0.2] },
  // a limusine do Chefão: mais comprida que o Imperial, detalhes dourados
  soberano: { axles: [-2.25, 2.25], floor: 0.36,
    body: [[-3.35, 0.86, 0.9], [-3.2, 1.12, 1.02], [-2, 1.18, 1.08], [0, 1.16, 1.09], [1.45, 1.18, 1.09], [3.0, 1.14, 1.05], [3.3, 1.1, 1.0], [3.37, 0.66, 0.93]],
    cab: [[-2.4, 1.16], [-1.9, 1.74], [-0.4, 1.82], [0.85, 1.78], [1.5, 1.16]], roof: [-1.9, 0.85], pillars: [-0.9, 0.05] },
  // clássico arredondado de para-lamas saltados
  besouro: { axles: [-1.2, 1.22], floor: 0.4,
    body: [[-1.92, 0.6, 0.6], [-1.72, 0.88, 0.76], [-1.2, 1.04, 0.84], [0, 1.0, 0.83], [0.85, 1.0, 0.82], [1.4, 0.93, 0.76], [1.75, 0.76, 0.66], [1.94, 0.55, 0.5]],
    cab: [[-1.6, 0.98], [-1.25, 1.44], [-0.65, 1.72], [0.1, 1.73], [0.55, 1.55], [0.82, 0.99]], roof: [-1.25, 0.5], pillars: [-0.3] },
  // popular quadradinho dos anos 90
  quadrado: { axles: [-1.2, 1.3], floor: 0.36,
    body: [[-1.86, 0.92, 0.85], [-1.8, 1.05, 0.9], [-0.5, 1.05, 0.92], [0.85, 1.03, 0.92], [1.9, 0.9, 0.9], [1.98, 0.64, 0.84]],
    cab: [[-1.82, 1.05], [-1.7, 1.66], [-0.6, 1.69], [0.15, 1.64], [0.82, 1.03]], roof: [-1.7, 0.15], pillars: [-0.3, -1.25] },
  // picape compacta, derivada de popular
  picapinha: { axles: [-1.45, 1.32], floor: 0.38,
    body: [[-2.26, 0.9, 0.88], [-2.18, 1.08, 0.95], [-0.6, 1.09, 0.97], [0.9, 1.05, 0.96], [1.55, 0.94, 0.94], [1.92, 0.8, 0.87], [2.07, 0.6, 0.76]],
    cab: [[-0.6, 1.08], [-0.48, 1.68], [0.18, 1.74], [0.55, 1.68], [1.08, 1.04]], roof: [-0.48, 0.55], pillars: [0.02] },
};
// esportivo com modelo 3D pronto (supercarro.js); as medidas servem para o motorista
MODELS.conceito = { axles: [-1.4, 1.4], floor: 0.3,
  body: [[-2.1, 0.46, 0.9], [-1, 0.52, 1.0], [1, 0.5, 1.0], [2.1, 0.4, 0.9]],
  cab: [[-1.3, 0.55], [-0.6, 1.1], [0.2, 1.14], [1.0, 0.5]], roof: [-0.6, 0.2], pillars: [] };
// SUVs grandes: Brasão (utilitário), Andino 4x4 e Colosso (o maior, de chefe)
MODELS.brasao = { axles: [-1.5, 1.5], floor: 0.5,
  body: [[-2.4, 0.95, 0.94], [-2.3, 1.2, 1.04], [-1.2, 1.24, 1.08], [0.6, 1.22, 1.08], [1.4, 1.14, 1.06], [2.2, 1.04, 1.0], [2.38, 0.74, 0.9]],
  cab: [[-2.34, 1.22], [-2.16, 1.98], [-0.8, 2.06], [0.3, 1.98], [1.15, 1.2]], roof: [-2.16, 0.35], pillars: [-0.3, -1.4] };
MODELS.andino = { axles: [-1.52, 1.52], floor: 0.52,
  body: [[-2.45, 1.0, 0.95], [-2.3, 1.28, 1.05], [-1.3, 1.34, 1.11], [0.2, 1.24, 1.08], [1.4, 1.22, 1.08], [2.15, 1.12, 1.04], [2.45, 0.8, 0.9]],
  cab: [[-2.36, 1.32], [-2.0, 1.98], [-0.6, 2.08], [0.35, 1.98], [1.2, 1.22]], roof: [-2.0, 0.4], pillars: [-0.2, -1.35] };
MODELS.colosso = { axles: [-1.85, 1.75], floor: 0.55,
  body: [[-2.85, 1.05, 1.02], [-2.78, 1.4, 1.11], [-1.5, 1.44, 1.14], [1.0, 1.42, 1.14], [1.8, 1.36, 1.13], [2.6, 1.3, 1.09], [2.72, 0.82, 1.02]],
  cab: [[-2.8, 1.42], [-2.72, 2.3], [-0.9, 2.34], [0.65, 2.28], [1.3, 1.41]], roof: [-2.72, 0.7], pillars: [-0.3, -1.6] };
// populares do dia a dia
MODELS.pingo = { axles: [-1.1, 1.18], floor: 0.34,
  body: [[-1.62, 0.9, 0.8], [-1.52, 1.1, 0.9], [-0.9, 1.1, 0.94], [0.7, 1.06, 0.94], [1.35, 0.95, 0.91], [1.72, 0.8, 0.84], [1.84, 0.6, 0.74]],
  cab: [[-1.6, 1.1], [-1.42, 1.72], [-0.45, 1.82], [0.15, 1.74], [0.95, 1.05]], roof: [-1.42, 0.2], pillars: [-0.25, -1.15] };
MODELS.pratico = { axles: [-1.42, 1.38], floor: 0.34,
  body: [[-2.3, 0.9, 0.82], [-2.18, 1.14, 0.95], [-1.4, 1.14, 0.99], [0, 1.06, 0.99], [0.95, 1.02, 0.98], [1.6, 0.92, 0.95], [2.0, 0.78, 0.88], [2.15, 0.6, 0.78]],
  cab: [[-1.55, 1.12], [-0.95, 1.6], [-0.4, 1.7], [0.15, 1.64], [1.05, 1.02]], roof: [-0.95, 0.2], pillars: [-0.3] };
export const STYLE_NAMES = ['popular', 'quadrado', 'pingo', 'sedan', 'pratico', 'picapinha', 'hatch', 'popular', 'besouro', 'suv', 'perua', 'pingo', 'pickup', 'pratico'];
const R = 0.37, ARCH = 0.45;

function at(table, z, k) {
  if (z <= table[0][0]) return table[0][k];
  for (let i = 1; i < table.length; i++)
    if (z <= table[i][0]) {
      const a = table[i - 1], b = table[i], t = (z - a[0]) / (b[0] - a[0]);
      return a[k] + (b[k] - a[k]) * t;
    }
  return table.at(-1)[k];
}

// costura anéis (mesmo número de pontos) numa superfície fechada
function loft(rings, caps = true) {
  const n = rings[0].length, pos = rings.flat(2), index = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n;
      index.push(a, b, c, b, d, c);
    }
  if (caps)
    for (const [i, flip] of [[0, true], [rings.length - 1, false]]) {
      const ring = rings[i], mid = ring.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, p[2]], [0, 0, 0]);
      const c = pos.length / 3; pos.push(...mid);
      const base = pos.length / 3; pos.push(...ring.flat());
      for (let k = 0; k < n; k++) {
        const a = base + k, b = base + ((k + 1) % n);
        index.push(c, flip ? b : a, flip ? a : b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index); g.computeVertexNormals();
  return toCreasedNormals(g, 0.6);
}
const mirror = (half, z) => [...half.map(([x, y]) => [x, y, z]), ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y, z])];

function stations(a, b, extra, step) {
  const zs = new Set(extra.filter((z) => z >= a && z <= b));
  for (let z = a; z < b; z += step) zs.add(+z.toFixed(3));
  zs.add(a); zs.add(b);
  return [...zs].sort((p, q) => p - q);
}

function bodyGeo(m) {
  const z0 = m.body[0][0], z1 = m.body.at(-1)[0];
  const arches = m.axles.flatMap((a) => Array.from({ length: 13 }, (_, i) => +(a - ARCH + (i / 12) * ARCH * 2).toFixed(3)));
  return loft(stations(z0, z1, [...m.body.map((p) => p[0]), ...arches], 0.2).map((z) => {
    const top = at(m.body, z, 1), w = at(m.body, z, 2);
    let low = m.floor + Math.max(0, Math.abs(z) - 1.9) * 0.35;
    for (const a of m.axles) if (Math.abs(z - a) < ARCH) low = Math.max(low, R + Math.sqrt(ARCH * ARCH - (z - a) ** 2) * 0.98);
    low = Math.min(low, top - 0.12);
    const mid = low + (top - low) * 0.55;
    return mirror([[0, low], [w * 0.82, low], [w * 0.93, low + 0.025], [w * 0.985, low + 0.11], [w, mid], [w * 0.99, top - 0.17], [w * 0.965, top - 0.085], [w * 0.91, top - 0.025], [w * 0.8, top + 0.012], [w * 0.45, top + 0.045], [0, top + 0.058]], z);
  }));
}

function cabinGeo(m, from, to, lift, inset, baseAt) {
  return loft(stations(from, to, m.cab.map((p) => p[0]), 0.18).map((z) => {
    const belt = at(m.body, z, 1), w = at(m.body, z, 2), top = Math.max(belt + 0.02, at(m.cab, z, 1));
    const h = top - belt, narrow = Math.min(1, h / 0.55);
    const wb = w * 0.9 - inset, wt = w * (0.9 - 0.17 * narrow) - inset;
    const base = baseAt ? baseAt(belt, top) : belt - 0.03;
    return mirror([[0, base], [wb + (wt - wb) * ((base - belt) / Math.max(h, 0.05)), base], [wt + 0.03, top - 0.07 + lift], [wt - 0.09, top + lift], [0, top + 0.045 + lift]], z);
  }));
}

// barra entre dois pontos (colunas, frisos)
function bar(a, b, w, d) {
  const dir = b.clone().sub(a), g = new THREE.BoxGeometry(w, d, dir.length());
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

function pillarsGeo(m) {
  const list = [];
  const side = (z, s) => {
    const belt = at(m.body, z, 1), w = at(m.body, z, 2), top = Math.max(belt + 0.02, at(m.cab, z, 1));
    return new THREE.Vector3(s * (w * (0.9 - 0.17 * Math.min(1, (top - belt) / 0.55)) + 0.035), top - 0.05, z);
  };
  const base = (z, s) => new THREE.Vector3(s * (at(m.body, z, 2) * 0.9 + 0.008), at(m.body, z, 1), z);
  for (const s of [-1, 1]) {
    const tops = m.cab.slice(0, -1).filter((p, i) => i > 0).map((p) => p[0]);
    const line = [m.cab[0][0], ...tops, m.cab.at(-1)[0]];
    for (let i = 0; i < line.length - 1; i++) list.push(bar(side(line[i], s), side(line[i + 1], s), 0.075, 0.07));
    for (const z of m.pillars) list.push(bar(base(z, s), side(z, s), 0.05, 0.1));
    list.push(bar(base(m.cab[0][0] + 0.05, s), base(m.cab.at(-1)[0] - 0.02, s), 0.05, 0.035));
  }
  return mergeGeometries(list);
}

export function wheel(g, x, y, z, r, w) {
  const tyre = cached(`t${r},${w}`, () => new THREE.LatheGeometry([[r * 0.62, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.9, w / 2], [r * 0.62, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 22).rotateZ(Math.PI / 2));
  const dish = cached(`d${r},${w}`, () => new THREE.CylinderGeometry(r * 0.63, r * 0.63, w * 0.72, 22).rotateZ(Math.PI / 2));
  const alloy = cached(`a${r},${w}`, () => {
    const list = [new THREE.TorusGeometry(r * 0.58, r * 0.055, 6, 24).rotateY(Math.PI / 2).translate(w * 0.42, 0, 0),
      new THREE.CylinderGeometry(r * 0.17, r * 0.17, 0.05, 12).rotateZ(Math.PI / 2).translate(w * 0.43, 0, 0)];
    for (let k = 0; k < 5; k++) list.push(new THREE.BoxGeometry(0.035, r * 0.48, r * 0.14).translate(w * 0.41, r * 0.34, 0).rotateX((k / 5) * Math.PI * 2));
    const one = mergeGeometries(list.map((q) => q.toNonIndexed()));
    return mergeGeometries([one, one.clone().rotateY(Math.PI)]);
  });
  add(g, tyre, black(), x, y, z);
  add(g, dish, std('#2b2e32', 0.45, 0.8), x, y, z);
  add(g, cached(`disc${r},${w}`, () => new THREE.CylinderGeometry(r * 0.42, r * 0.42, w * 0.78, 20).rotateZ(Math.PI / 2)), std('#7d8288', 0.35, 0.9), x, y, z);
  add(g, rbox(w * 0.8, r * 0.2, r * 0.3, 0.02), std('#b02a22', 0.5, 0.3), x, y + r * 0.14, z - r * 0.34);
  add(g, alloy, chrome(), x, y, z);
}

function textMat(key, w, h, draw) {
  return (mats[key] ||= (() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, transparent: true, alphaTest: 0.05 });
  })());
}
const PLATES = ['RIO2A19', 'SPX7B42', 'ASF1C07', 'BRA4E88'];
const plate = (i) => textMat('plate' + i, 256, 88, (g) => {
  g.fillStyle = '#f2f4f5'; g.fillRect(0, 0, 256, 88);
  g.fillStyle = '#10409c'; g.fillRect(0, 0, 256, 24);
  g.fillStyle = '#fff'; g.font = '700 18px system-ui'; g.textAlign = 'center'; g.fillText('BRASIL', 128, 18);
  g.fillStyle = '#111'; g.font = '800 50px monospace'; g.fillText(PLATES[i], 128, 73);
});
const word = (text, color) => textMat('w' + text + color, 512, 128, (g) => {
  g.fillStyle = color; g.font = '800 92px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 500);
});
let made = 0;

// monta um carro em g; devolve as luzes da viatura (ou undefined)
export function buildCar(g, kind, style, color) {
  const name = kind === 'police' ? 'serrano' : kind === 'taxi' ? 'sedan' : style, m = MODELS[name];
  if (CARS3D[name]) { attachSupercar(g, name, color); return undefined; }
  const body = paint(kind === 'taxi' ? '#f2b705' : kind === 'police' ? '#101215' : color);
  const roofPaint = kind === 'police' ? paint('#eef0f2') : body;
  add(g, cached('body' + name, () => bodyGeo(m)), body);
  add(g, cached('glass' + name, () => cabinGeo(m, m.cab[0][0], m.cab.at(-1)[0], 0, 0)), glass());
  add(g, cached('roof' + name, () => cabinGeo(m, m.roof[0], m.roof[1], 0.018, -0.012, (belt, top) => top - 0.085)), roofPaint);
  add(g, cached('pil' + name, () => pillarsGeo(m)), body);
  const rear = m.body[0][0], front = m.body.at(-1)[0], wAt = (z) => at(m.body, z, 2);
  if (name === 'pickup') add(g, rbox(1.66, 0.04, 1.5), black(), 0, at(m.body, -1.5, 1) + 0.055, -1.55);
  if (name === 'picapinha') {                                                       // caçamba com santantônio
    add(g, rbox(1.56, 0.04, 1.4), black(), 0, at(m.body, -1.4, 1) + 0.055, -1.42);
    for (const s of [-1, 1]) add(g, rbox(0.07, 0.42, 0.07, 0.025), black(), s * 0.68, 1.3, -0.82);
    add(g, rbox(1.43, 0.07, 0.07, 0.025), black(), 0, 1.51, -0.82);
  }
  const classic = name === 'besouro';
  const arch = cached('arch', () => new THREE.TorusGeometry(ARCH, 0.035, 6, 20, Math.PI).rotateY(Math.PI / 2));
  const fender = cached('fender', () => new THREE.TorusGeometry(ARCH - 0.01, 0.13, 10, 24, Math.PI).rotateY(Math.PI / 2).scale(1.5, 1, 1));
  for (const z of m.axles) {
    for (const s of [-1, 1]) {
      wheel(g, s * (wAt(z) - (classic ? 0.02 : 0.165)), R, z, R, classic ? 0.24 : 0.3);
      if (classic) add(g, fender, body, s * wAt(z), R, z);
      else add(g, cached(`arch${name}${z}${s}`, () => {                              // acompanha o contorno da lataria
        const t = arch.clone(), p = t.attributes.position;
        for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 0.6 + s * (wAt(z + p.getZ(i)) - 0.014));
        return t;
      }), black(), 0, R, z);
    }
    add(g, rbox(wAt(z) * 1.55, 0.42, 0.9), black(), 0, R + 0.1, z);                    // fundo da caixa de roda
  }
  if (name === 'imperial' || name === 'soberano') {                                 // grade alta e friso lateral
    const king = name === 'soberano', trim = king ? paint('#c9a227') : chrome();
    add(g, rbox(0.84, 0.46, 0.08, 0.03), trim, 0, 0.86, front + 0.01);
    for (let k = -5; k <= 5; k++) add(g, rbox(0.02, 0.38, 0.03, 0.006), black(), k * 0.07, 0.85, front + 0.055);
    add(g, rbox(0.05, 0.14, 0.05, 0.02), trim, 0, 1.16, front - 0.05);
    for (const s of [-1, 1]) add(g, rbox(0.02, 0.035, king ? 5.6 : 4.6, 0.008), trim, s * (king ? 1.095 : 1.075), 0.93, 0);
    add(g, rbox(1.7, 0.02, 1.5, 0.008), king ? trim : paint('#b9bec4'), 0, king ? 1.192 : 1.172, king ? 2.35 : 1.95);
    if (king) for (const s of [-1, 1]) add(g, rbox(0.03, 0.22, 0.03, 0.008), trim, s * 0.95, 1.28, front - 0.25);
  }
  if (name === 'brasao' || name === 'andino' || name === 'colosso') {               // SUV: estribos, rack e grade própria
    const top = at(m.cab, -0.8, 1), wide = wAt(0);
    for (const s of [-1, 1]) { add(g, rbox(0.24, 0.07, m.axles[1] - m.axles[0] - 0.8, 0.02), black(), s * (wide + 0.03), m.floor - 0.03, 0); add(g, rbox(0.06, 0.06, 2.4, 0.02), chrome(), s * 0.78, top + 0.08, -0.85); }
    if (name === 'colosso') {
      add(g, rbox(1.15, 0.62, 0.07, 0.03), chrome(), 0, 0.98, front + 0.01);
      for (let k = -3; k <= 3; k++) add(g, rbox(1.05, 0.035, 0.03, 0.006), black(), 0, 0.98 + k * 0.08, front + 0.055);
      for (const s of [-1, 1]) { add(g, rbox(0.1, 0.5, 0.06, 0.03), lamp('#f4f1dc', 0.4), s * 0.82, 0.98, front + 0.02); add(g, rbox(0.02, 0.05, 4.8, 0.008), chrome(), s * (wide + 0.005), 0.78, 0); add(g, rbox(0.09, 0.9, 0.05, 0.02), lamp('#b3101a', 0.4), s * 0.98, 1.5, rear - 0.02); }
    } else if (name === 'andino') {
      for (let k = -1; k <= 1; k++) add(g, rbox(0.95, 0.04, 0.03, 0.006), chrome(), 0, 0.86 + k * 0.09, front + 0.03);
      add(g, rbox(1.3, 0.16, 0.08, 0.05), chrome(), 0, 0.42, front + 0.03);
    } else add(g, rbox(1.5, 0.14, 0.09, 0.04), black(), 0, 0.96, front + 0.01);
  }
  if (name === 'serrano') {                                                         // bagageiro e estribos
    for (const s of [-1, 1]) { add(g, rbox(0.06, 0.06, 2.6, 0.02), black(), s * 0.8, 2.17, -0.9); add(g, rbox(0.24, 0.07, 1.9, 0.02), black(), s * 1.13, 0.46, 0); }
    for (const z of [-1.9, -0.9, 0.1]) add(g, rbox(1.64, 0.04, 0.06, 0.015), black(), 0, 2.2, z);
  }
  // saias, para-choques, grade, faróis, lanternas
  for (const s of [-1, 1]) add(g, rbox(0.07, 0.13, m.axles[1] - m.axles[0] - ARCH * 2), black(), s * (wAt(0) - 0.02), m.floor + 0.05, (m.axles[0] + m.axles[1]) / 2);
  const bumper = classic ? chrome() : black();
  add(g, rbox(wAt(front) * 2 + (classic ? 0.3 : -0.04), classic ? 0.1 : 0.2, 0.14, classic ? 0.045 : 0.06), bumper, 0, 0.5, front + (classic ? 0.06 : -0.02));
  add(g, rbox(wAt(rear) * 2 + (classic ? 0.3 : -0.04), classic ? 0.1 : 0.22, 0.14, classic ? 0.045 : 0.06), bumper, 0, 0.53, rear - (classic ? 0.06 : -0.02));
  if (!classic) {
    add(g, rbox(0.78, 0.18, 0.05), black(), 0, 0.72, front + 0.01);
    for (const y of [0.68, 0.73, 0.78]) add(g, rbox(0.74, 0.016, 0.02, 0.006), chrome(), 0, y, front + 0.045);
  } else {
    for (const s of [-1, 1]) add(g, rbox(0.22, 0.05, 1.3, 0.02), black(), s * (wAt(0) + 0.1), 0.42, 0);   // estribos
    add(g, rbox(0.03, 0.02, 1.0, 0.008), chrome(), 0, 1.02, 1.3).rotation.x = 0.17;
  }
  for (const s of [-1, 1]) {
    const fx = s * (wAt(front) - 0.19), rx = s * (wAt(rear) - 0.17);
    if (classic) {                                                                  // faróis redondos nos para-lamas
      const ring = cached('hl', () => new THREE.CylinderGeometry(0.15, 0.13, 0.16, 20).rotateX(Math.PI / 2));
      const lens = cached('hll', () => new THREE.SphereGeometry(0.125, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4).rotateX(Math.PI / 2));
      add(g, ring, chrome(), s * 0.7, 0.86, 1.62); add(g, lens, lamp('#f4f1dc', 0.3), s * 0.7, 0.86, 1.64);
      add(g, rbox(0.14, 0.2, 0.08, 0.05), lamp('#b3101a', 0.35), s * 0.66, 0.82, rear + 0.16);
    } else {
      add(g, rbox(0.38, 0.19, 0.06, 0.03), chrome(), fx, 0.74, front - 0.03);
      add(g, rbox(0.34, 0.15, 0.08, 0.04), lamp('#f4f1dc', 0.35), fx, 0.74, front - 0.012);
      add(g, rbox(0.2, 0.06, 0.05), lamp('#ff9d1c', 0.15), s * (wAt(front) - 0.12), 0.63, front + 0.01);
      add(g, rbox(0.3, 0.19, 0.08, 0.04), lamp('#b3101a', 0.35), rx, m.body[0][1] - 0.02, rear + 0.01);
    }
    // retrovisor, maçanetas e vão das portas
    const mz = m.cab.at(-1)[0] - 0.22, belt = at(m.body, mz, 1);
    add(g, rbox(0.16, 0.035, 0.06), black(), s * (wAt(mz) + 0.04), belt + 0.06, mz);
    add(g, rbox(0.11, 0.14, 0.22, 0.04), body, s * (wAt(mz) + 0.14), belt + 0.11, mz);
    for (const z of [-0.62, 0.34]) add(g, rbox(0.03, 0.045, 0.19, 0.012), chrome(), s * (wAt(z) + 0.004), at(m.body, z, 1) - 0.17, z);
    for (const z of [-0.95, -0.02, 0.98]) add(g, rbox(0.012, at(m.body, z, 1) - m.floor - 0.2, 0.012, 0.004), black(), s * (wAt(z) + 0.002), (at(m.body, z, 1) + m.floor) / 2, z);
  }
  const n = made++ % 4;
  add(g, cached('plate', () => new THREE.PlaneGeometry(0.46, 0.158)), plate(n), 0, 0.5, front + 0.056);
  add(g, cached('plate', () => new THREE.PlaneGeometry(0.46, 0.158)), plate(n), 0, 0.77, rear - 0.052).rotation.y = Math.PI;
  // interior visto pelos vidros
  const seatZ = m.cab.at(-1)[0] - 1.25, belt = at(m.body, seatZ, 1), trim = std('#2a2c30', 0.85), cloth = std('#3b3f46', 0.95);
  add(g, rbox(wAt(seatZ) * 1.68, 0.14, 0.34, 0.05), trim, 0, at(m.body, seatZ + 0.82, 1) + 0.09, seatZ + 0.82);          // painel
  add(g, cached('steer', () => new THREE.TorusGeometry(0.16, 0.022, 8, 20)), black(), -0.37, belt + 0.17, seatZ + 0.62).rotation.x = -0.45;
  for (const sx of [-0.37, 0.37]) {
    add(g, rbox(0.46, 0.46, 0.13, 0.06), cloth, sx, belt + 0.17, seatZ - 0.17);
    add(g, rbox(0.22, 0.15, 0.09, 0.04), cloth, sx, belt + 0.47, seatZ - 0.19);
  }
  if (name !== 'pickup' && name !== 'picapinha') add(g, rbox(wAt(seatZ) * 1.6, 0.34, 0.14, 0.06), cloth, 0, belt + 0.13, seatZ - 0.95);   // banco de trás
  add(g, rbox(0.2, 0.05, 0.05), chrome(), 0, at(m.cab, seatZ + 0.55, 1) - 0.13, seatZ + 0.55);                          // retrovisor interno
  // limpadores e antena
  const wz = m.cab.at(-1)[0];
  for (const sx of [-0.35, 0.22]) add(g, rbox(0.46, 0.018, 0.022, 0.008), black(), sx, at(m.body, wz - 0.06, 1) + 0.075, wz - 0.06).rotation.y = 0.18;
  if (!classic) add(g, rbox(0.012, 0.3, 0.012, 0.004), black(), 0.4, at(m.cab, m.roof[0] + 0.15, 1) + 0.17, m.roof[0] + 0.15).rotation.x = -0.5;
  add(g, cached('exhaust', () => new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10).rotateX(Math.PI / 2)), chrome(), 0.55, 0.42, rear + 0.04);

  const doors = (mat, w, h, y, z = -0.02, out = 0.014) => {
    for (const s of [-1, 1]) add(g, cached(`pl${w},${h}`, () => new THREE.PlaneGeometry(w, h)), mat, s * (wAt(z) + out), y, z).rotation.y = (s * Math.PI) / 2;
  };
  if (kind === 'taxi') {
    add(g, rbox(0.56, 0.2, 0.26, 0.05), lamp('#f6f6f0', 0.25), 0, at(m.cab, -0.4, 1) + 0.17, -0.4);
    for (const s of [-1, 1]) add(g, rbox(0.012, 0.09, m.axles[1] - m.axles[0] - ARCH * 2, 0.004), std('#14306e', 0.4), s * (wAt(0) + 0.004), 0.68, 0);
    doors(word('TÁXI', '#14306e'), 0.7, 0.18, 0.87);
  }
  if (kind !== 'police') return undefined;
  // viatura: portas brancas, nome e número fictícios, giroflex e quebra-mato
  for (const s of [-1, 1]) add(g, rbox(0.02, 0.56, 1.86, 0.008), paint('#eef0f2'), s * (wAt(0) + 0.003), 0.84, 0);
  doors(word('POLÍCIA', '#101215'), 1.3, 0.34, 0.92, 0.0, 0.018);
  doors(word('RJ-07  ·  190', '#101215'), 0.9, 0.22, 0.68, 0.0, 0.018);
  add(g, cached('pl1.2,0.3', () => new THREE.PlaneGeometry(1.2, 0.3)), word('POLÍCIA', '#ffffff'), 0, 1.02, rear - 0.045).rotation.y = Math.PI;
  add(g, rbox(1.5, 0.07, 0.3), black(), 0, at(m.cab, -0.35, 1) + 0.09, -0.35);
  for (const s of [-1, 1]) add(g, rbox(0.06, 0.34, 0.08), black(), s * 0.55, 0.62, front + 0.09);
  add(g, rbox(1.3, 0.06, 0.07), black(), 0, 0.76, front + 0.09);
  return [-0.42, 0.42].map((x, i) => add(g, rbox(0.62, 0.14, 0.26, 0.05), lamp(i ? '#2f6bff' : '#ff2035', 1.4), x, at(m.cab, -0.35, 1) + 0.19, -0.35));
}

// moto de rua 150: tanque, banco, para-lamas, garfo, motor, escapamento e bagageiro
export function buildBike(g, color) {
  const body = paint(color);
  const tube = (a, b, r, mat) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const geo = new THREE.CylinderGeometry(r, r, d.length(), 10);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    add(g, geo, mat, (va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  };
  for (const z of [-0.72, 0.76]) {
    wheel(g, 0, 0.36, z, 0.36, 0.13);
    add(g, cached('mud', () => new THREE.TorusGeometry(0.4, 0.045, 8, 18, Math.PI * 0.62).rotateY(Math.PI / 2).rotateX(-Math.PI * 0.19).scale(1.8, 1, 1)), body, 0, 0.36, z);
  }
  add(g, cached('tank', () => new THREE.SphereGeometry(0.2, 18, 12).scale(1, 0.85, 1.75)), body, 0, 0.9, 0.17);
  add(g, rbox(0.3, 0.1, 0.78, 0.045), black(), 0, 0.88, -0.36);
  add(g, rbox(0.3, 0.2, 0.34, 0.09), body, 0, 0.77, -0.62);
  add(g, rbox(0.26, 0.3, 0.38, 0.08), std('#34373b', 0.4, 0.8), 0, 0.46, 0.08);
  for (let k = 0; k < 5; k++) add(g, rbox(0.3, 0.018, 0.22, 0.008), chrome(), 0, 0.5 + k * 0.045, 0.2);
  for (const s of [-1, 1]) {
    tube([s * 0.09, 0.36, 0.76], [s * 0.09, 1.07, 0.52], 0.032, chrome());
    tube([s * 0.09, 0.36, -0.72], [s * 0.1, 0.55, -0.02], 0.028, black());
    tube([s * 0.12, 0.42, -0.66], [s * 0.12, 0.82, -0.55], 0.03, chrome());
    tube([s * 0.12, 1.14, 0.5], [s * 0.36, 1.16, 0.4], 0.02, black());
    add(g, rbox(0.11, 0.07, 0.04, 0.02), black(), s * 0.34, 1.28, 0.42);
    tube([s * 0.3, 1.16, 0.43], [s * 0.34, 1.27, 0.42], 0.008, black());
    add(g, rbox(0.07, 0.06, 0.08, 0.025), lamp('#ff9d1c', 0.2), s * 0.17, 0.99, 0.62);
  }
  tube([0, 1.0, 0.45], [0, 0.55, 0.3], 0.04, black());
  add(g, rbox(0.22, 0.1, 0.13, 0.04), black(), 0, 1.17, 0.52).rotation.x = -0.5;
  add(g, rbox(0.15, 0.012, 0.085, 0.004), lamp('#57c7ff', 0.5), 0, 1.222, 0.505).rotation.x = -0.5;
  for (const s of [-1, 1]) {
    add(g, cached('grip', () => new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12).rotateZ(Math.PI / 2)), black(), s * 0.34, 1.16, 0.405);
    add(g, rbox(0.06, 0.06, 0.06, 0.02), std('#b02a22', 0.5, 0.2), s * 0.24, 1.165, 0.43);
  }
  tube([0.15, 0.4, 0.15], [0.17, 0.46, -0.95], 0.05, chrome());
  add(g, rbox(0.24, 0.22, 0.16, 0.08), body, 0, 1.02, 0.6);
  add(g, cached('mhl', () => new THREE.CylinderGeometry(0.085, 0.085, 0.04, 18).rotateX(Math.PI / 2)), lamp('#f4f1dc', 0.35), 0, 1.02, 0.69);
  add(g, rbox(0.14, 0.08, 0.05), lamp('#b3101a', 0.35), 0, 0.8, -0.8);
  tube([-0.16, 0.95, -0.82], [0.16, 0.95, -0.82], 0.015, chrome());
  for (const s of [-1, 1]) tube([s * 0.16, 0.95, -0.82], [s * 0.13, 0.86, -0.55], 0.015, chrome());
  add(g, cached('plate', () => new THREE.PlaneGeometry(0.46, 0.158)), plate(made++ % 4), 0, 0.64, -0.93).rotation.y = Math.PI;
}

// motorista sentado (volante à esquerda)
const SKIN = ['#c68a63', '#8d5a3b', '#e0ac86', '#6b4330'], SHIRT = ['#2f4a6b', '#e6e4de', '#7a2e2e', '#2e3033', '#3f6b4a'];
let drivers = 0;
export function driverEye(kind, style) {
  const m = MODELS[kind === 'police' ? 'suv' : kind === 'taxi' ? 'sedan' : style], z = m.cab.at(-1)[0] - 1.23;
  return new THREE.Vector3(-0.37, at(m.body, z, 1) + 0.45, z + 0.18);
}

export function buildDriver(g, kind, style, me = false, head = g) {
  const name = kind === 'police' ? 'suv' : kind === 'taxi' ? 'sedan' : style, m = MODELS[name], n = drivers++;
  const z = m.cab.at(-1)[0] - 1.23, belt = at(m.body, z, 1);
  if (me) drivers = n;
  const skin = std(SKIN[me ? 1 : n % 4], 0.6), shirt = std(me ? '#17181a' : kind === 'police' ? '#15171b' : SHIRT[n % 5], 0.85);
  add(g, rbox(0.42, 0.34, 0.22, 0.1), shirt, -0.37, belt + 0.15, z - 0.02);
  add(head, cached('head', () => new THREE.SphereGeometry(0.125, 16, 12).scale(0.92, 1.12, 1)), skin, -0.37, belt + 0.43, z + 0.02);
  add(head, cached('hair', () => new THREE.SphereGeometry(0.133, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.94, 1.12, 1.02)), std(n % 3 ? '#1d1612' : '#4a3322', 0.9), -0.37, belt + 0.445, z + 0.005);
  for (const s of [-1, 1]) add(g, rbox(0.09, 0.09, 0.5, 0.04), shirt, -0.37 + s * 0.19, belt + 0.14, z + 0.27).rotation.x = -0.12;
  for (const s of [-1, 1]) add(g, rbox(0.075, 0.065, 0.1, 0.03), skin, -0.37 + s * 0.15, belt + 0.19, z + 0.56);
}
