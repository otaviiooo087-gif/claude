// Cenário: Rio (x ≈ 0), rodovia e São Paulo (x ≈ 900). Unidades em metros, +z é o sul.
import { PAO, CORCOVADO } from './relevo.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ground } from './terrain.js';
import { buildBeach, animatedSea } from './beach.js';
import { makeMaterials, waterNormals } from './textures.js';
import { makeSea } from './mar.js';
import { skyUniforms } from './sky.js';
import { buildPilot, PILOT } from './pilot.js';
import { buildVila, VILA } from './vila.js';
import { buildTowns, TOWNS } from './cidades.js';
import { dressStreets, shopSigns, addStreetMeshes } from './street.js';

export const ROAD = 14;
export const RIO_X = [-300, -225, -150, -75, 0, 75, 150], RIO_Z = [-120, -40, 40, 110];
export const SP_X = [2950, 3025, 3100, 3175, 3250, 3325, 3400], SP_Z = [-120, -40, 40, 120, 200];
export const solids = [];   // caixas com colisão
export const roads = [];    // retângulos de asfalto (para o minimapa)
export const nodes = [];    // cruzamentos: {x, z, next:[nós]}
export const gpsNodes = [];   // ruas fora das cidades: só o GPS usa
// liga uma sequência de pontos ao cruzamento mais próximo do primeiro
export function gpsLink(points) {
  const all = [...nodes, ...gpsNodes], near = (x, z) => all.reduce((a, n) => (Math.hypot(n.x - x, n.z - z) < Math.hypot(a.x - x, a.z - z) ? n : a));
  let last = near(...points[0]);
  for (const [x, z] of points) {
    const n = { x, z, next: [], gps: [last] };
    (last.gps ||= []).push(n); gpsNodes.push(n); last = n;
  }
}

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const parts = {};
function add(geo, color, x, y, z, tex = 'plain', keepUV = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.translate(x, y, z);
  const c = new THREE.Color(color), pos = g.attributes.position, nor = g.attributes.normal, own = g.attributes.color;
  const col = new Float32Array(pos.count * 3), uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    col.set(own ? [own.getX(i), own.getY(i), own.getZ(i)] : [c.r, c.g, c.b], i * 3);
    // projeta a textura pelo lado dominante da face, em metros
    const top = Math.abs(nor.getY(i)) > 0.6, side = Math.abs(nor.getX(i)) > Math.abs(nor.getZ(i));
    uv.set([top || !side ? pos.getX(i) : pos.getZ(i), top ? pos.getZ(i) : pos.getY(i)], i * 2);
    if (keepUV) uv.set([g.attributes.uv.getX(i), g.attributes.uv.getY(i)], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  (parts[tex] ||= []).push(g);
}
const box = (x, z, w, h, d, color, y = 0, tex) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2 + lift, z, tex);
let lift = 0;   // altura do terreno sob a casa que está sendo montada

function slope(x0, x1, z0, z1) {
  const w = x1 - x0 + 24, d = z1 - z0 + 14;
  const geo = new THREE.PlaneGeometry(w, d, Math.ceil(w / 4), Math.ceil(d / 4)).rotateX(-Math.PI / 2);
  const cx = (x0 + x1) / 2, cz = z1 - d / 2, p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i) + cx, p.getZ(i) + cz) + 0.12);
  geo.computeVertexNormals();
  add(geo, '#77685a', cx, 0, cz, 'sand');
  for (let i = 0; i < (w * d) / 30; i++) {                              // mato rasteiro
    const x = cx + (rnd() - 0.5) * w, z = cz + (rnd() - 0.5) * d;
    if (z > z1 - 3) continue;
    for (let k = 0; k < 3; k++)
      add(new THREE.PlaneGeometry(1.1, 0.8).rotateY(rnd() * 6.3), pick(['#cdd8b0', '#9db080']), x + rnd(), ground(x, z) + 0.3, z + rnd(), 'leaves', true);
  }
}
// morro de granito com mata nas encostas, no perfil dos morros cariocas
// morro com o relevo de verdade: grade de alturas 97×97, `size` de lado e `h` no pico
function landmark(data, x, z, size, h, island) {
  const q = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), n = 97;
  const geo = new THREE.PlaneGeometry(size, size, n - 1, n - 1).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let v = q[i] / 255;
    // nas bordas o terreno desce até o chão, para não sobrar um degrau
    const edge = Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) / (size / 2), round = Math.hypot(p.getX(i), p.getZ(i)) / (size / 2);
    v *= 1 - THREE.MathUtils.smoothstep(island ? edge : round, island ? 0.86 : 0.45, 1);
    p.setY(i, v < 0.012 ? -6 : v * h);
  }
  geo.computeVertexNormals();
  const nn = geo.attributes.normal, col = new Float32Array(p.count * 3);
  const rock = new THREE.Color('#77716a'), dark = new THREE.Color('#4c4844'), green = new THREE.Color('#2f482a'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const streak = Math.sin(p.getX(i) * 0.7 + p.getY(i) * 0.05) * 0.5 + Math.sin(p.getZ(i) * 0.23 + p.getX(i) * 0.31) * 0.5;
    c.copy(rock).lerp(dark, THREE.MathUtils.clamp(streak, 0, 1));
    c.lerp(green, THREE.MathUtils.smoothstep(nn.getY(i) + streak * 0.08, island ? 0.42 : 0.32, island ? 0.66 : 0.5));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  add(geo, '#ffffff', x, -3, z, 'rock');
  for (let i = 0; i < size * 9; i++) {                        // mata nas partes menos íngremes
    const k = Math.floor(rnd() * p.count);
    if (p.getY(i % p.count) === undefined || p.getY(k) < 1 || nn.getY(k) < 0.7) continue;
    const s = 3 + rnd() * 4;
    add(new THREE.PlaneGeometry(s, s).rotateY(rnd() * 3.14), '#b9c9a8', x + p.getX(k) + rnd() - 0.5, p.getY(k) - 3 + 1, z + p.getZ(k) + rnd() - 0.5, 'leaves', true);
  }
}

export function mountain(x, z, r, h, y = -4) {
  const geo = new THREE.SphereGeometry(1, 72, 44, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = geo.attributes.position, seedA = rnd() * 9, seedB = rnd() * 9;
  const bump = (a, t) => Math.sin(a * 3 + seedA + t * 5) * 0.5 + Math.sin(a * 7 - t * 11 + seedB) * 0.28 + Math.sin(a * 17 + t * 23) * 0.12;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), a = Math.atan2(vz, vx), k = 1 + bump(a, vy) * 0.16 * (1 - vy * 0.7);
    p.setXYZ(i, vx * r * k, Math.pow(vy, 1.15) * h * (1 + bump(a, vy * 2) * 0.05), vz * r * k);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal, col = new Float32Array(p.count * 3);
  const rock = new THREE.Color('#77716a'), dark = new THREE.Color('#4f4b47'), green = new THREE.Color('#33492c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), up = p.getY(i) / h, streak = bump(a * 2.3, up * 0.4);
    c.copy(rock).lerp(dark, THREE.MathUtils.clamp(streak + 0.3, 0, 1));
    c.lerp(green, THREE.MathUtils.smoothstep(n.getY(i) - up * 0.25 + bump(a * 1.7, up) * 0.25 + (up > 0.9 ? 0.3 : 0), 0.18, 0.42));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  add(geo, '#ffffff', x, y, z, 'rock');
  for (let i = 0; i < r * 24; i++) {                       // copas das árvores na base e no topo
    const a = rnd() * Math.PI * 2, t = rnd() < 0.85 ? rnd() * 0.42 : 0.93 + rnd() * 0.07;
    const rr = r * Math.sqrt(1 - Math.min(1, t * t)) * (1 + bump(a, t) * 0.16 * (1 - t * 0.7)) + 0.5, s = 4 + rnd() * 5;
    const card = new THREE.PlaneGeometry(s, s).rotateX((rnd() - 0.5) * 0.9).rotateY(Math.PI / 2 - a + (rnd() - 0.5));
    add(card, '#b9c9a8', x + Math.cos(a) * rr, y + Math.pow(t, 1.15) * h + 1.5, z + Math.sin(a) * rr, 'leaves', true);
  }
}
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

// fachada com vãos de verdade: vidro, caixilho, peitoril, vigas, sacadas e aparelhos de ar
function facade(x, z, len, depth, h, turn, s, style, wall) {
  // u corre ao longo da fachada; out sai da parede
  const put = (u, out, y, uw, hh, od, color, tex) => (turn
    ? box(x + s * (depth / 2 + out), z + u, od, hh, uw, color, y, tex)
    : box(x + u, z + s * (depth / 2 + out), uw, hh, od, color, y, tex));
  const bays = Math.max(2, Math.floor((len - 0.8) / 3.1)), bw = (len - 0.6) / bays;
  for (let y = 3.6; y < h - 1; y += 3.6) {
    put(0, 0.06, y - 0.12, len + 0.1, 0.26, 0.16, '#cfcac0', 'concrete');
    for (let i = 0; i < bays; i++) {
      const u = -len / 2 + 0.3 + bw * (i + 0.5), gw = style === 1 ? bw - 0.14 : Math.min(1.9, bw - 0.9);
      const balcony = style === 0 && !turn, base = balcony ? y + 0.15 : y + 1.0, gh = balcony ? 2.35 : 1.55;
      put(u, 0.02, base, gw, gh, 0.05, pick(['#1c2b33', '#24343c', '#2d3f46', '#16222a']), 'glass');
      if (rnd() < 0.4) put(u + (rnd() - 0.5) * gw * 0.4, 0.052, base + 0.05, gw * (0.25 + rnd() * 0.3), gh - 0.1, 0.01, pick(['#d9d2c3', '#b9c4c6', '#8e7f6c', '#e8e4da', '#7b3f38']));
      put(u, 0.075, base + gh, gw + 0.14, 0.09, 0.09, '#e3e4e1', 'metal');
      put(u, 0.075, base, 0.06, gh, 0.05, '#e3e4e1', 'metal');
      for (const k of [-0.5, 0.5]) put(u + k * gw, 0.075, base, 0.08, gh, 0.07, '#e3e4e1', 'metal');
      if (!balcony) put(u, 0.13, base - 0.09, gw + 0.24, 0.09, 0.24, '#bdb8ad', 'concrete');
      else {
        put(u, 0.55, y - 0.02, bw - 0.16, 0.15, 1.05, '#d9d5cb', 'concrete');
        put(u, 1.05, y + 0.13, bw - 0.26, 0.82, 0.035, '#5c7880', 'glass');
        put(u, 1.05, y + 1.0, bw - 0.16, 0.07, 0.08, '#33383d', 'metal');
        if (rnd() < 0.25) put(u - gw * 0.25, 0.75, y + 0.13, 0.36, 0.5, 0.36, pick(['#3f6b34', '#a65a3a']));
      }
      if (style !== 1 && !balcony && rnd() < 0.2) put(u + gw * 0.2, 0.2, base - 0.55, 0.72, 0.42, 0.36, '#dfe1de', 'metal');
    }
    if (style === 2 && !turn) for (let i = 0; i <= bays; i++) put(-len / 2 + 0.3 + bw * i, 0.07, y, 0.3, 3.5, 0.14, wall, 'tile');
  }
}

// térreo: cada vão é uma porta de aço, uma loja aberta, uma vitrine ou a entrada do prédio
function groundFloor(x, face, w, s) {
  const n = Math.max(2, Math.round((w - 1) / 2.9)), bw = (w - 1) / n;
  const put = (u, out, y, uw, hh, od, color, tex) => box(x + u, face + s * out, uw, hh, od, color, y, tex);
  const door = Math.floor(rnd() * n);
  for (let i = 0; i < n; i++) {
    const u = -w / 2 + 0.5 + bw * (i + 0.5), ow = bw - 0.32, kind = i === door ? 3 : Math.floor(rnd() * 3);
    put(u - bw / 2 + 0.05, 0.08, 0.2, 0.26, 2.95, 0.2, '#b3ada2', 'concrete');
    put(u, 0.1, 2.9, bw, 0.26, 0.22, '#9d978c', 'concrete');
    if (kind === 0) {                                                   // porta de aço abaixada
      const c = pick(['#8d949a', '#747c82', '#a7a39a', '#5d6b73']);
      put(u, 0.02, 0.25, ow, 2.65, 0.04, c, 'metal');
      for (let y = 0.42; y < 2.8; y += 0.17) put(u, 0.055, y, ow, 0.045, 0.035, c, 'metal');
      put(u, 0.08, 0.45, 0.28, 0.07, 0.04, '#2c2f31', 'metal');
    } else if (kind === 1) {                                            // loja aberta, iluminada, com mercadoria
      put(u, 0.005, 0.25, ow, 2.65, 0.02, pick(['#d9c9a3', '#c9d3cf', '#e2d5c0']));
      for (let y = 0.95; y < 2.3; y += 0.55) {
        put(u, 0.11, y, ow - 0.15, 0.05, 0.2, '#7a5a3c');
        for (let k = -ow / 2 + 0.22; k < ow / 2 - 0.2; k += 0.24)
          if (rnd() < 0.85) put(u + k, 0.11, y + 0.05, 0.15, 0.16 + rnd() * 0.22, 0.12, pick(['#b5382f', '#2f6d9e', '#d9a62e', '#3c7d52', '#e7e2d6', '#7b4a8c']));
      }
      put(u, 0.2, 0.25, ow - 0.1, 0.6, 0.3, pick(['#6b4a33', '#3d5a6c', '#8a8f93']));
      put(u, 0.14, 2.45, ow, 0.45, 0.12, '#8d949a', 'metal');                                          // porta recolhida
    } else if (kind === 2) {                                            // vitrine com caixilho
      put(u, 0.005, 0.25, ow, 2.65, 0.02, '#3b4a50');
      for (let k = 0; k < 3; k++) put(u + (k - 1) * ow * 0.28, 0.02, 0.55, 0.3, 0.5 + rnd() * 0.9, 0.04, pick(['#c9c2b2', '#9b4a42', '#40648a', '#d3b25c']));
      put(u, 0.07, 0.55, ow, 2.3, 0.015, '#7fa4b3', 'glass');
      put(u, 0.08, 0.25, ow, 0.32, 0.1, '#5f6468', 'tile');
      for (const k of [-0.5, 0, 0.5]) put(u + k * ow, 0.09, 0.55, 0.07, 2.35, 0.06, '#cfd2d4', 'metal');
      put(u, 0.09, 2.3, ow, 0.07, 0.06, '#cfd2d4', 'metal');
    } else {                                                            // portaria
      put(u, 0.005, 0.25, ow, 2.65, 0.02, '#24282b');
      put(u, 0.04, 0.25, Math.min(1.5, ow - 0.2), 2.35, 0.05, pick(['#5b3a29', '#24405c', '#4a4d50']), 'metal');
      for (let k = -0.55; k <= 0.56; k += 0.22) put(u + k, 0.085, 0.35, 0.035, 2.15, 0.035, '#b79a5a', 'metal');
      put(u, 0.35, 0.2, ow, 0.12, 0.6, '#aaa49a', 'concrete');
      put(u + ow / 2 - 0.2, 0.09, 1.3, 0.16, 0.3, 0.05, '#cfd2d4', 'metal');        // interfone
    }
  }
}

// decalque: um pedaço da textura colado na parede (nx/nz dizem para onde ela olha)
function decal(tex, x, y, z, w, h, nx, nz, u0 = 0, v0 = 0, du = 1, dv = 1) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  g.rotateY(Math.atan2(nx, nz));
  add(g, '#ffffff', x, y, z, tex, true);
}

// acabamento: marcas do tempo, pichação, cobertura, caixas-d'água, casa de máquinas e heliponto
function details(x, z, w, h, d, color, tower) {
  const sides = [[0, 1, w, d], [0, -1, w, d], [1, 0, d, w], [-1, 0, d, w]];
  if (!tower) {
    for (const [nx, nz, len, dep] of sides) {
      const out = dep / 2 + 0.2, px = x + nx * out, pz = z + nz * out;
      decal('grime', px, h - 1.3, pz, len, 2.6, nx, nz, rnd(), 0, len / 9, 1);             // escorrido sob o beiral
      decal('grime', px, 0.9, pz, len, 1.4, nx, nz, rnd(), 1, len / 9, -1);                 // sujeira da calçada
      if (nx && rnd() < 0.4) decal('picho', px + nx * 0.03, 1.5, pz + (rnd() - 0.5) * len * 0.3, 3, 1.6, nx, nz, rnd() < 0.5 ? 0 : 0.5, [0.67, 0.34, 0.01][Math.floor(rnd() * 3)], 0.5, 0.32);
    }
    if (rnd() < 0.55) {                                                                  // faixa vertical de pastilha
      const tint = pick(['#9c4a34', '#2f5d73', '#c8a24a', '#4a6b4f', '#e9e4d8', '#6b4a6e']), px = x + (rnd() - 0.5) * w * 0.4;
      for (const s of [-1, 1]) box(px, z + s * (d / 2 + 0.035), 1.1, h - 3.6, 0.04, tint, 3.55, 'tile');
    }
  }
  const top = h + 0.35;
  if (!tower && h <= 11 && rnd() < 0.55) {                                                // prédio baixo com telhado de barro
    const rise = 1.7, half = d / 2 + 0.3, len = Math.hypot(half, rise), tint = pick(['#d8714a', '#b85a38', '#c4664a']);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(w + 0.6, 0.14, len).rotateX(s * Math.atan2(rise, half)), tint, x, top + 0.75 + rise / 2 + lift, z + (s * half) / 2, 'telha');
    for (const s of [-1, 1]) box(x + s * (w / 2 - 0.1), z, 0.2, 1.1, d * 0.6, color, top + 0.5);
    return;
  }
  box(x, z, w - 0.5, 0.08, d - 0.5, pick(['#6d6f72', '#77736c', '#8a5b48', '#5b6166']), h + 0.36, 'concrete');   // laje
  for (let i = 0; i < 2 + (w > 14 ? 3 : 0); i++) {                                        // caixas-d'água e condensadoras
    const px = x + (rnd() - 0.5) * w * 0.7, pz = z + (rnd() - 0.5) * d * 0.7;
    if (rnd() < 0.5) add(new THREE.CylinderGeometry(0.55, 0.48, 0.9, 10), '#2a6fc4', px, top + 0.45 + lift, pz);
    else { box(px, pz, 1.1, 0.7, 0.6, '#d9dcda', top, 'metal'); box(px, pz + 0.31, 0.5, 0.5, 0.03, '#3a4046', top + 0.1, 'metal'); }
  }
  if (h >= 14 && rnd() < 0.6) {                                                           // cobertura recuada com guarda-corpo
    const cw = w * 0.55, cd = d * 0.55;
    box(x - w * 0.12, z, cw, 3, cd, color, top);
    box(x - w * 0.12, z + cd / 2 + 0.03, cw - 0.8, 1.9, 0.05, '#22323a', top + 0.4, 'glass');
    box(x - w * 0.12, z, cw + 0.6, 0.25, cd + 0.6, '#cfcac0', top + 3, 'concrete');
    for (const s of [-1, 1]) box(x, z + s * (d / 2 - 0.2), w - 0.5, 0.06, 0.06, '#33383d', top + 1.5, 'metal');
  }
  if (tower && h > 30) {
    if (rnd() < 0.4) {                                                                   // heliponto
      box(x, z, w * 0.55, 0.3, d * 0.55, '#4b5157', h + 2.3, 'concrete');
      add(new THREE.TorusGeometry(Math.min(w, d) * 0.2, 0.18, 6, 24).rotateX(Math.PI / 2), '#f2c200', x, h + 2.65, z);
      for (const s of [-1, 1]) box(x + s * 0.9, z, 0.35, 0.04, 2.6, '#f4f4f0', h + 2.6);
      box(x, z, 1.8, 0.04, 0.35, '#f4f4f0', h + 2.6);
    } else {                                                                             // coroamento e antena com luz vermelha
      box(x, z, w * 0.7, 2.4, d * 0.7, '#9aa4ac', h + 0.35, 'metal');
      box(x, z, 0.25, 8, 0.25, '#777f86', h + 2.7, 'metal');
      box(x, z, 0.45, 0.45, 0.45, '#ff3b30', h + 10.7);
    }
  }
}

function building(x, z, w, h, d, color, tex) {
  h = Math.round(h / 3.6) * 3.6;                        // andares inteiros
  const tower = tex === 'tower', style = Math.floor(rnd() * 3);
  // muitas fachadas brasileiras são coloridas; as claras continuam na mistura
  if (!tower && rnd() < 0.6) color = pick(['#d98a5f', '#e3b65b', '#8fb3a0', '#7fa3bf', '#c9786a', '#e8d9a8', '#b7c78a', '#c7a6c2', '#cf6f4a']);
  box(x, z, w, h, d, color, 0, tower ? tex : 'plain');
  if (!tower) box(x, z, w + 0.04, 3.5, d + 0.04, pick(['#8a8076', '#6e665c', '#a39a8c', '#5f6468']), 0, 'tile');   // térreo revestido
  box(x, z, w + 0.5, 0.35, d + 0.5, '#cfcac0', h);        // beiral
  box(x, z, w + 0.2, 0.5, d + 0.2, '#6d6a66', 0.2);       // rodapé
  box(x, z - d * 0.5 + 0.15, w, 0.9, 0.3, color, h + 0.3); box(x, z + d * 0.5 - 0.15, w, 0.9, 0.3, color, h + 0.3);   // platibanda
  for (const s of [-1, 1]) box(x + s * (w / 2 - 0.15), z, 0.3, 0.9, d, color, h + 0.3);
  box(x - w * 0.18, z, w * 0.3, 1.8, d * 0.3, '#8a8f94', h + 0.35);
  add(new THREE.CylinderGeometry(1, 1, 1.8, 12), tex === 'home' ? '#3a6ea5' : '#9aa0a6', x + w * 0.22, h + 1.3, z - d * 0.15);
  for (const s of [-1, 1]) {
    const face = z + s * (d / 2 + 0.04);
    groundFloor(x, face, w, s);
    if (tex !== 'home') box(x, face + s * 0.9, w * 0.45, 0.18, 1.8, '#40464d', 3.1);
    else box(x + w * 0.1, z + s * (d / 2 + 0.6), w * 0.55, 0.16, 1.2, pick(['#b23a48', '#2a6f4f', '#e09f3e']), 2.95);
    if (tower) {                                                     // prumadas e lajes das torres
      for (let y = 3.6; y < h; y += 3.6) box(x, face + s * 0.04, w + 0.12, 0.2, 0.12, '#aab2b8', y, 'metal');
      for (let px = -w / 2; px <= w / 2 + 0.1; px += 3.2) box(x + px, face + s * 0.07, 0.12, h - 3.6, 0.14, '#8d979e', 3.6, 'metal');
    } else {
      facade(x, z, w, d, h, false, s, style, color);
      facade(x, z, d, w, h, true, s, style, color);
    }
  }
  if (tex === 'home' && w > 6) shopSigns(x, z, w, d, rnd);
  details(x, z, w, h, d, color, tower);
  if (rnd() < 0.5) box(x + w * 0.1, z + d * 0.2, 0.12, 6, 0.12, '#444', h + 0.35);   // antena
  solid(x, z, w, d);
}

function tree(x, z, palm) {
  if (palm) {                                        // coqueiro: tronco curvo anelado e folhas recortadas
    const lean = (rnd() - 0.5) * 1.6, h = 7 + rnd() * 2.2;
    const at = (t) => new THREE.Vector3(lean * t * t, h * t, 0);
    for (let i = 0; i < 14; i++) {
      const a = at(i / 14), b = at((i + 1) / 14), r = 0.24 - i * 0.008;
      const seg = new THREE.CylinderGeometry(r - 0.015, r + 0.02, a.distanceTo(b) + 0.02, 10, 1, true);
      seg.rotateZ(-Math.atan2(b.x - a.x, b.y - a.y));
      add(seg, '#9a8a72', x + (a.x + b.x) / 2, (a.y + b.y) / 2, z, 'bark');
    }
    const top = at(1), turn = rnd() * 6.3;
    for (let i = 0; i < 13; i++) {
      const len = 3.4 + rnd() * 1.2, rise = 1.1 - (i % 3) * 0.55 + rnd() * 0.3;
      const leaf = new THREE.PlaneGeometry(len, 1.5, 10, 2);
      const p = leaf.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) / len + 0.5, side = Math.abs(p.getY(k)) / 0.75;
        p.setXYZ(k, u * len, rise * len * 0.5 * u - 1.9 * u * u - side * side * 0.35, p.getY(k));
      }
      leaf.computeVertexNormals();
      leaf.rotateY(turn + (i * Math.PI * 2) / 13);
      add(leaf, i % 4 === 3 ? '#d9c98a' : '#ffffff', x + top.x, h, z, 'frond', true);
    }
    for (let i = 0; i < 4; i++)
      add(new THREE.SphereGeometry(0.17, 10, 8), '#7d8a3a', x + top.x + Math.cos(i * 1.6) * 0.3, h - 0.35, z + Math.sin(i * 1.6) * 0.3);
  } else {                                           // árvore de rua: galhos e centenas de folhas
    add(new THREE.CylinderGeometry(0.17, 0.3, 3, 10), '#8a7358', x, 1.5, z, 'bark');
    for (const [dx, dy, dz] of [[0.9, 3.6, 0.3], [-0.8, 3.7, -0.4], [0.1, 4, -0.8]]) {
      const branch = new THREE.CylinderGeometry(0.06, 0.13, 1.7, 7).rotateZ(-dx * 0.6).rotateX(dz * 0.6);
      add(branch, '#8a7358', x + dx / 2, dy - 0.4, z + dz / 2, 'bark');
    }
    const tint = pick(['#ffffff', '#e4f0c8', '#cfe6c0']);
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.3, v = rnd() * 2 - 1, d = Math.sqrt(1 - v * v) * (0.5 + rnd() * 1.7);
      const card = new THREE.PlaneGeometry(1.5, 1.5).rotateX((rnd() - 0.5) * 2.2).rotateY(rnd() * 6.3);
      add(card, tint, x + Math.cos(a) * d, 4.6 + v * 1.3, z + Math.sin(a) * d, 'leaves', true);
    }
  }}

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
    for (let y = 0; y < tall; y++) {
      const c = pick(['#8f3a2e', '#2d5f86', '#2f6e47', '#a86f20', '#6b6f73']), base = y * 2.65 + 0.2;
      box(px, pz, 5.3, 2.6, 10.9, c, base, 'metal');
      for (let v = -5; v <= 5; v += 0.55) for (const s of [-1, 1]) box(px + s * 2.68, pz + v, 0.07, 2.35, 0.2, c, base + 0.12, 'metal');
      for (let v = -2.4; v <= 2.4; v += 0.55) for (const s of [-1, 1]) box(px + v, pz + s * 5.48, 0.2, 2.35, 0.07, c, base + 0.12, 'metal');
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(px + sx * 2.66, pz + sz * 5.45, 0.18, 2.62, 0.18, '#3a3d40', base, 'metal');
    }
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
    if (x === PILOT.x && z === PILOT.z) return buildPilot({ box, add, solid, rnd, tree });
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      building(x + sx * w / 4, z + sz * d / 4, w / 2 - 6, 6 + rnd() * (j === 2 ? 22 : 10), d / 2 - 6,
        pick(['#d9b877', '#c2806a', '#93a893', '#e6e0d0', '#8fabbd', '#c4a0ac', '#cfc6b4', '#b9a48c']), 'home');
  });
  // calçadão de ondas, areia e mar
  for (let x = -350; x < 200; x += 2.5) {
    const o = Math.sin(x / 6) * 2;
    box(x, 121, 2.5, 0.22, 8, '#f3efe4', 0, 'walk');
    box(x, 121 + o, 2.5, 0.24, 2.2, '#2b2b2b');
  }
  box(-75, 147, 570, 0.15, 44, '#ecd59f', 0, 'sand');
  box(-75, 167, 570, 0.155, 4, '#c2a878', 0, 'sand');                 // areia molhada
  buildBeach({ box, add, solid, rnd, mountain });
  for (let x = -324; x <= 170; x += 22) tree(x, 128, true);
  // morros com casinhas e o rochedo na baía
  favela(-290, -90, -222, -136);
  for (const [x, z, r, h] of [[-190, -330, 100, 90], [-30, -300, 100, 105], [110, -250, 75, 62], [-430, -40, 80, 85], [-360, -290, 90, 90]]) {
    if (x === -30) landmark(CORCOVADO, x, z - 20, 280, 135, false); else mountain(x, z, r, h, -2);
    for (let k = 0; k < 130; k++) {                              // casario distante subindo a encosta
      const a = rnd() * Math.PI * 2, t = rnd() * 0.4, rr = r * (1 - t * t * 0.55) + 1;
      const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, hh = 2.6 + rnd() * 2.4, w = 3 + rnd() * 2, by = h * t * 0.9;
      const raw = rnd() < 0.6;
      box(px, pz, w, hh, w, raw ? '#ffffff' : pick(['#c79a5e', '#6e9593', '#cfc3a4', '#d8d2c4', '#a8554a']), by, raw ? 'brick' : 'plain');
      box(px, pz, w + 0.3, 0.25, w + 0.3, '#9b968d', by + hh);
      for (const s of [-1, 1]) box(px + s * w * 0.22, pz + w / 2 + 0.03, 0.8, 0.8, 0.05, '#17202a', by + 1);
      if (rnd() < 0.5) box(px, pz, 1.2, 0.8, 1.2, '#2673c4', by + hh + 0.25);
    }
  }
  landmark(PAO, 270, 290, 200, 92, true);                  // Pão de Açúcar e Morro da Urca
}

function buildHighway() {
  road(150, -40, 2950, -40);
  const a = nodes.find((n) => n.x === 150 && n.z === -40), b = nodes.find((n) => n.x === 2950 && n.z === -40);
  a.next.push(b); b.next.push(a);
  for (let x = 190; x < 2920; x += 14) for (const s of [-1, 1]) {
    const z = -40 + s * (14 + rnd() * 30);
    const used = (z > 0 && ((x > 180 && x < 430) || (x > 2650 && x < 2900))) || (x > 2755 && x < 2900 && z < -55) || Math.abs(x - 240) < 9 || Math.abs(x - 2710) < 9
      || TOWNS.some((t) => x > t.x0 - 10 && x < t.x1 + 10);
    if (rnd() > 0.35 && !used) tree(x, z, false);
  }
  favela(2770, 2890, -142, -58);
  airport(200, '#1b7f3b');
  airport(2670, '#c0392b');
  for (let x = 250; x < 2900; x += 190) {                 // serra dos dois lados, com mata
    mountain(x, -250 - rnd() * 60, 75 + rnd() * 30, 40 + rnd() * 35, -3);
    mountain(x + 90, 265 + rnd() * 50, 65 + rnd() * 25, 30 + rnd() * 25, -3);
  }
  for (let x = 420; x < 2640; x += 3.2) for (const s of [-1, 1]) {     // capim e arbustos na beira da pista
    if (TOWNS.some((t) => x > t.x0 - 12 && x < t.x1 + 12)) continue;
    const z = -40 + s * (8.6 + rnd() * rnd() * 26), h = 0.5 + rnd() * 1.1;
    for (let k = 0; k < 2; k++) add(new THREE.PlaneGeometry(h * 1.5, h).rotateY(rnd() * 3.1), pick(['#dbe6b4', '#b9cf8a', '#ffffff']), x + rnd() * 2, h / 2, z, 'leaves', true);
    if (rnd() < 0.015) box(x, -40 + s * 8, 0.12, 1.1, 0.12, '#e8e8e2');
  }
  for (let x = 420; x < 2640; x += 26) {                              // postes e fios ao longo da estrada
    if (TOWNS.some((t) => x > t.x0 - 12 && x < t.x1 + 12)) continue;
    add(new THREE.CylinderGeometry(0.13, 0.2, 9, 8), '#aaa69c', x, 4.5, -51, 'concrete'); solid(x, -51, 0.4, 0.4);
    for (const y of [8.8, 8.2]) box(x + 13, -51, 26, 0.025, 0.025, '#17181a', y);
    box(x, -51, 0.1, 0.1, 1.4, '#5b4a3a', 8.7);
  }
  for (const [x, c] of [[195, '#1b7f3b'], [2905, '#1b7f3b']]) {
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
  for (let x = 2920; x <= 3420; x += 40) for (const z of [-148, 228]) {
    const h = 21.6 + rnd() * 45;
    if (z < 0 || (Math.abs(x - 3175) > 30 && Math.abs(x - 2960) > 30)) box(x, z, 30, h, 14, '#9aa3ad', 0, 'tower');
  }
  solid(3175, -148, 540, 14);
  for (const [x0, x1] of [[2905, 2945], [2975, 3145], [3205, 3445]]) solid((x0 + x1) / 2, 228, x1 - x0, 14);      // saídas para Santos
  solid(3428, -62, 6, 186); solid(3428, 142, 6, 186);                                                             // saída para o oeste
  gate(3325, -110); gate(3325, -10);
}

// touceira de mato, bananeira ou árvore pequena entre as casas
function bush(x, y, z, size) {
  for (let i = 0; i < 9; i++) {
    const card = new THREE.PlaneGeometry(size, size).rotateX((rnd() - 0.5) * 1.6).rotateY(rnd() * 6.3);
    const up = card.attributes.normal;                            // luz como se viesse de cima: sem folha preta
    for (let k = 0; k < up.count; k++) up.setXYZ(k, 0, 1, 0);
    add(card, pick(['#ffffff', '#dfe8c4', '#b9c9a0']), x + (rnd() - 0.5) * size, y + rnd() * size * 0.7, z + (rnd() - 0.5) * size, 'leaves', true);
  }
}
// fio bambo entre dois pontos
function wire(a, b, sag) {
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag;
  for (const [p, q] of [[a, mid], [mid, b]]) {
    const d = q.clone().sub(p), seg = new THREE.BoxGeometry(0.025, 0.025, d.length());
    seg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
    add(seg, '#17181a', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  }
}

// janela de alumínio, veneziana de madeira ou vitrô basculante
function windowAt(x, y, z) {
  const kind = rnd(), w = 0.9 + rnd() * 0.5, h = 0.8 + rnd() * 0.4;
  box(x, z, w + 0.16, h + 0.16, 0.08, '#b9bdbf', y - 0.08);
  box(x, z + 0.04, w, h, 0.04, '#141b22', y);
  if (kind < 0.35) {                                                  // grade
    for (let g = -w / 2 + 0.15; g < w / 2; g += 0.24) box(x + g, z + 0.11, 0.035, h, 0.035, '#3a3d40', y);
    box(x, z + 0.11, w, 0.035, 0.035, '#3a3d40', y + h / 2);
  } else if (kind < 0.6) {                                            // veneziana aberta
    const c = pick(['#2f5d50', '#31517a', '#6e3b2c', '#5f6a6e']);
    for (const s of [-1, 1]) box(x + s * (w / 2 + 0.24), z + 0.05, 0.46, h, 0.06, c, y);
  } else {                                                            // caixilho
    box(x, z + 0.07, 0.05, h, 0.03, '#d5d8da', y);
    box(x, z + 0.07, w, 0.05, 0.03, '#d5d8da', y + h * 0.62);
    if (rnd() < 0.5) box(x - w / 4, z + 0.06, w / 2 - 0.08, h * 0.55, 0.02, pick(['#c9b28a', '#8a3b3b', '#d9d6cf']), y + 0.02);  // cortina
  }
  box(x, z + 0.08, w + 0.3, 0.08, 0.16, '#a8a39a', y - 0.14);          // peitoril
}

function waterTank(x, y, z) {
  const c = rnd() < 0.82 ? '#2673c4' : '#b9bfc4';
  for (const s of [-0.5, 0.5]) box(x + s, z, 0.18, 0.35, 1.4, '#9a958c', y);
  add(new THREE.CylinderGeometry(0.82, 0.68, 1.05, 16), c, x, y + lift + 0.88, z);
  add(new THREE.CylinderGeometry(0.86, 0.86, 0.1, 16), c, x, y + lift + 1.45, z);
  add(new THREE.CylinderGeometry(0.22, 0.3, 0.12, 10), c, x, y + lift + 1.55, z);
  box(x + 0.95, z, 0.07, 1.2, 0.07, '#d8d4c8', y);                     // cano
}

// morro: casas coladas, tijolo com estrutura de concreto, lajes, caixas-d'água, fios e mato
function favela(x0, x1, z0, z1) {
  const paints = ['#b9694f', '#c79a5e', '#6e9593', '#cfc3a4', '#86a06f', '#a2708c', '#6c84a8', '#c9c6bd', '#d8d2c4', '#a8554a'];
  const cloth = ['#c8404a', '#e8e6df', '#44708f', '#d9b23c', '#3a8a7f', '#2b2f36'];
  const stairs = [];
  for (let x = x0 + 9; x < x1 - 6; x += 31) stairs.push(x);
  const posts = [];
  let row = 0;
  for (let z = z0 + 4; z <= z1 - 4; z += 9.5, row++) {
    const back = (z1 - z) / (z1 - z0);
    let x = x0 + 1 + rnd() * 2;
    while (x < x1 - 5) {
      let w = 4.8 + rnd() * 3, d = 5.8 + rnd() * 1.4;
      const stair = stairs.find((sx) => x < sx + 1.5 && x + w > sx - 1.5);
      if (stair) { x = stair + 1.55; continue; }
      const hx = x + w / 2, hz = z + (rnd() - 0.5) * 0.9;
      x += w + 0.15 + (rnd() < 0.2 ? 1.4 + rnd() * 1.6 : rnd() * 0.3);
      lift = 0;
      const gy = ground(hx, hz);
      if (rnd() < 0.07) { bush(hx, gy + 0.8, hz, 2.6); bush(hx + 1, gy + 2, hz - 1, 2.2); continue; }  // terreno vazio
      solid(hx, hz, w, d);
      lift = gy;
      box(hx, hz, w + 0.1, 3, d + 0.1, '#6f6960', -2.9);                 // baldrame / arrimo
      const floors = 1 + Math.floor(rnd() * 1.7 + back * 2.6);
      const skin = pick(paints);
      let y = 0.1, cx = hx, cz = hz;
      for (let f = 0; f < floors; f++) {
        const raw = rnd() < (f === 0 ? 0.45 : 0.68), hf = 2.7 + rnd() * 0.25, front = cz + d / 2;
        box(cx, cz, w, hf, d, raw ? pick(['#ffffff', '#e8d5c8', '#f4e6d0']) : skin, y, raw ? 'brick' : 'plain');
        box(cx, cz, w + 0.22, 0.2, d + 0.22, '#a29d93', y + hf, 'concrete');   // laje
        if (raw) for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]])  // pilares
          box(cx + sx * (w / 2 - 0.1), cz + sz * (d / 2 - 0.1), 0.26, hf, 0.26, '#a8a298', y, 'concrete');
        const door = f === 0 ? -w / 2 + 0.9 + rnd() * (w - 1.8) : null;
        if (door !== null) {
          box(cx + door, front + 0.04, 1.02, 2.14, 0.06, '#8d8981', y);
          box(cx + door, front + 0.08, 0.86, 2.04, 0.05, pick(['#5b3a29', '#1f5f7b', '#6e1f1f', '#2f4a2f', '#7d8085']), y);
          box(cx + door + 0.3, front + 0.13, 0.06, 0.06, 0.05, '#d0b060', y + 1);
          box(cx + door, front + 0.35, 1.3, 0.14, 0.55, '#8b867d', y - 0.1);     // degrau
          box(cx + door, front + 0.4, 1.4, 0.08, 0.75, pick(['#8f979c', '#9c4527', '#2f5d50']), y + 2.25);  // toldo
        }
        for (const k of w > 6 ? [-w * 0.3, 0.05, w * 0.3] : [-w * 0.24, w * 0.24])
          if ((door === null || Math.abs(k - door) > 1.35) && rnd() < 0.82) windowAt(cx + k, y + 1.05, front + 0.04);
        for (const s of [-1, 1]) if (rnd() < 0.55) {                             // janelas laterais
          box(cx + s * (w / 2 + 0.02), cz + (rnd() - 0.5) * 2, 0.05, 0.9, 1, '#141b22', y + 1.1);
        }
        if (f > 0 && rnd() < 0.3) {                                              // varanda com roupa
          box(cx, front + 0.45, w * 0.8, 0.14, 0.9, '#a29d93', y - 0.04, 'concrete');
          for (let k = -w * 0.38; k <= w * 0.39; k += 0.42) box(cx + k, front + 0.86, 0.035, 0.95, 0.035, '#43474a', y + 0.1);
          box(cx, front + 0.86, w * 0.8, 0.06, 0.05, '#43474a', y + 1.05);
          for (let k = -w * 0.3; k <= w * 0.3; k += 0.6) if (rnd() < 0.7) box(cx + k, front + 0.92, 0.42, 0.55 + rnd() * 0.35, 0.03, pick(cloth), y + 0.45);
        }
        if (rnd() < 0.16) box(cx + w * 0.32, front + 0.2, 0.75, 0.45, 0.35, '#d9dbd9', y + 2.05);   // ar-condicionado
        if (rnd() < 0.3) box(cx - w / 2 + 0.3, front + 0.08, 0.09, hf, 0.09, '#d6d2c6', y);          // cano
        y += hf + 0.2; cx += (rnd() - 0.5) * 0.5; cz += (rnd() - 0.5) * 0.4; w *= 0.95 + rnd() * 0.04; d *= 0.95 + rnd() * 0.04;
      }
      const roof = rnd();
      if (roof < 0.14) {                                               // telha de barro
        for (const s of [-1, 1])
          add(new THREE.BoxGeometry(w + 0.5, 0.12, d * 0.62).rotateX(s * 0.42), pick(['#d8714a', '#b85a38']), cx, y + lift + 0.65, cz + s * d * 0.26, 'telha');
      } else if (roof < 0.34) {                                        // telha de fibrocimento com tijolos em cima
        add(new THREE.BoxGeometry(w + 0.5, 0.07, d + 0.5).rotateX(0.12), pick(['#aeb3b2', '#9ca1a4', '#b3a695']), cx, y + lift + 0.4, cz, 'zinco');
        for (let k = 0; k < 4; k++) box(cx + (rnd() - 0.5) * w * 0.8, cz + (rnd() - 0.5) * d * 0.7, 0.45, 0.2, 0.25, '#8d5a45', y + 0.45);
      } else {                                                         // laje aberta
        if (rnd() < 0.5) {                                             // mureta
          for (const s of [-1, 1]) box(cx, cz + s * (d / 2 - 0.08), w, 0.75, 0.16, '#ffffff', y, 'brick');
          for (const s of [-1, 1]) box(cx + s * (w / 2 - 0.08), cz, 0.16, 0.75, d, '#ffffff', y, 'brick');
        }
        waterTank(cx + (rnd() - 0.5) * (w - 2.4), y, cz - d / 2 + 1.1);
        if (rnd() < 0.45) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])   // vergalhão esperando mais um andar
          for (const k of [0, 0.09]) box(cx + sx * (w / 2 - 0.12) + k, cz + sz * (d / 2 - 0.12), 0.03, 0.9 + rnd() * 0.5, 0.03, '#6e3f26', y);
        if (rnd() < 0.35) add(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3).rotateX(1.1), '#c9ccce', cx - w / 3, y + lift + 0.5, cz + 1);
        if (rnd() < 0.25) { box(cx + w / 4, cz, 0.05, 2.2, 0.05, '#555', y); for (let k = 0; k < 3; k++) box(cx + w / 4, cz, 0.9 - k * 0.2, 0.03, 0.03, '#555', y + 1.6 + k * 0.25); }
        if (rnd() < 0.2) { box(cx - 1, cz + 1.2, 0.5, 0.08, 0.5, '#f0f0ea', y + 0.45); box(cx - 1, cz + 1.45, 0.5, 0.5, 0.07, '#f0f0ea', y + 0.45); }  // cadeira de plástico
      }
      if (rnd() < 0.28) { lift = 0; bush(cx + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 0.3), gy + 0.5, hz + d / 2 - 1, 1.6); }
    }
    for (let px = x0 + 6 + (row % 2) * 9; px < x1; px += 22) posts.push({ row, x: px, z: z + 4.6 });
  }
  lift = 0;
  for (const p of posts) {
    const y = ground(p.x, p.z);
    box(p.x, p.z, 0.22, 7.5, 0.22, '#7d776c', y, 'concrete');
    box(p.x, p.z, 1.3, 0.1, 0.1, '#4c4a46', y + 7.1);
    box(p.x + 0.1, p.z, 0.5, 0.45, 0.4, '#3c4043', y + 5.6);              // caixa de luz
    const top = new THREE.Vector3(p.x, y + 7.1, p.z);
    for (const q of posts) if (q !== p && q.row === p.row && q.x > p.x && q.x - p.x < 23)
      for (let k = -1; k <= 1; k++) wire(top.clone().add(new THREE.Vector3(k * 0.4, k * 0.12, 0)), new THREE.Vector3(q.x + k * 0.4, ground(q.x, q.z) + 7.1, q.z), 0.4 + rnd() * 0.7);
    for (let k = 0; k < 4; k++) {                                        // gatos descendo para as casas
      const to = new THREE.Vector3(p.x + (rnd() - 0.5) * 16, y + 3 + rnd() * 3, p.z - 1.5 - rnd() * 1.5);
      wire(top, to, 0.3 + rnd() * 0.5);
    }
  }
  slope(x0, x1, z0, z1);
  // escadarias de concreto com corrimão
  for (const x of stairs)
    for (let z = z1 + 1; z > z0; z -= 0.55) {
      const y = ground(x, z);
      box(x, z, 2.1, 0.3, 0.56, '#aaa499', y - 0.06, 'concrete');
      for (const s of [-1, 1]) {
        box(x + s * 1.22, z, 0.22, 0.5, 0.56, '#8d877d', y - 0.05, 'concrete');
        if (Math.round(z / 0.55) % 4 === 0) box(x + s * 1.22, z, 0.06, 0.9, 0.06, s < 0 ? '#c9a227' : '#c9a227', y + 0.4);
        box(x + s * 1.22, z, 0.05, 0.05, 0.56, '#c9a227', y + 1.28);
      }
    }
  // pé do morro: calçada de cimento, barraco de bar e mesas
  box((x0 + x1) / 2, z1 + 5.5, x1 - x0 + 24, 0.07, 11, '#85776a', 0.01, 'sand');   // terra batida até a rua
  box((x0 + x1) / 2, z1 + 1.2, x1 - x0 + 16, 0.14, 4.6, '#9d978c', 0, 'concrete');
  for (let x = x0 + 24; x < x1 - 10; x += 62) {
    const z = z1 + 1.6;
    box(x, z - 1.6, 4.2, 2.6, 0.2, pick(['#a8554a', '#31517a', '#2f5d50']), 0.1);
    for (const s of [-2, 2]) box(x + s, z + 0.4, 0.1, 2.6, 0.1, '#55585b', 0.1);
    add(new THREE.BoxGeometry(4.6, 0.08, 2.8).rotateX(0.14), '#8b8f8e', x, 2.85, z - 0.4);
    box(x, z - 0.7, 3.2, 1, 0.5, '#8a5a3a', 0.1);
    for (const k of [-2.9, 3]) {
      add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), '#d7392f', x + k, 0.85, z + 0.2);
      box(x + k, z + 0.2, 0.07, 0.72, 0.07, '#bbb', 0.12);
      for (const c of [-0.65, 0.65]) { box(x + k + c, z + 0.2, 0.42, 0.06, 0.42, '#eeeee8', 0.55); box(x + k + c * 1.3, z + 0.2, 0.06, 0.5, 0.42, '#eeeee8', 0.58); box(x + k + c, z + 0.2, 0.3, 0.45, 0.3, '#eeeee8', 0.12); }
    }
  }
  // mata no alto do morro
  for (let x = x0 - 8; x < x1 + 8; x += 2.6) for (const dz of [-1, -5]) {
    const px = x + rnd() * 2, pz = z0 + dz - rnd() * 3;
    bush(px, ground(px, Math.max(pz, z0 - 9)) + 1 + rnd() * 1.5, pz, 3 + rnd() * 2);
  }
}

export function plane(color, scale = 1) {
  const list = [];
  const piece = (geo, c, x, y, z) => list.push({ geo: geo.scale(scale, scale, scale), c, x: x * scale, y: y * scale, z: z * scale });
  piece(new THREE.CylinderGeometry(2, 2, 24, 16).rotateZ(Math.PI / 2), '#f2f4f6', 0, 4, 0);
  piece(new THREE.SphereGeometry(2, 16, 10).scale(1.8, 1, 1), '#f2f4f6', 12, 4, 0);
  piece(new THREE.ConeGeometry(2, 8, 16).rotateZ(Math.PI / 2), '#f2f4f6', -16, 4, 0);
  piece(new THREE.BoxGeometry(5, 0.4, 30), '#cfd6dd', 0, 3.4, 0);
  piece(new THREE.BoxGeometry(3, 0.3, 11), '#cfd6dd', -15, 4.4, 0);
  piece(new THREE.BoxGeometry(4, 6, 0.4).rotateZ(0.35), color, -16, 7.5, 0);
  piece(new THREE.BoxGeometry(22, 0.5, 4.06), color, 0, 4, 0);
  piece(new THREE.BoxGeometry(1.2, 0.8, 3.9), '#1d2c3a', 13, 4.9, 0);
  for (const s of [-1, 1]) piece(new THREE.CylinderGeometry(1, 1, 3.5, 12).rotateZ(Math.PI / 2), '#8a929a', 1, 2.4, s * 7);
  for (const [x, z] of [[9, 0], [-2, 2], [-2, -2]]) piece(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 10).rotateX(Math.PI / 2), '#111', x, 0.6, z);
  return list;
}

export const AIRPORTS = [{ name: 'Aeroporto do Rio', x: 260, z: 35 }, { name: 'Aeroporto de São Paulo', x: 2760, z: 35 }];

function airport(x0, color) {
  const cx = x0 + 100;
  box(cx, 75, 220, 0.14, 120, '#9aa0a6', 0, 'walk');
  box(cx + 5, 105, 250, 0.18, 26, '#3b3e43', 0, 'asphalt');            // pista
  for (let x = x0 - 10; x < x0 + 220; x += 14) box(x, 105, 7, 0.02, 0.8, '#fff', 0.19);
  road(x0 + 40, -40, x0 + 40, 30);
  building(x0 + 90, 40, 52, 10.8, 16, '#e4e8ec', 'tower');              // terminal
  box(x0 + 90, 30, 40, 0.3, 5, '#2f6f9f', 3.4);
  add(new THREE.CylinderGeometry(2.2, 3, 26, 14), '#d9dde1', x0 + 150, 13, 40);
  add(new THREE.CylinderGeometry(5, 3.5, 4, 8), '#24405c', x0 + 150, 28, 40);
  solid(x0 + 150, 40, 6, 6);
  for (const [px, pz] of [[x0 + 60, 72], [x0 + 140, 72]]) {
    solid(px, pz, 30, 4.5);
  }
}

export const RIO_NAMES = ['R. das Palmeiras', 'Av. Atlântida', 'R. do Samba', 'R. da Lapinha', 'Trav. do Chorinho', 'Av. Guanabara'];
export const SP_NAMES = ['Av. Paulicéia', 'R. da Garoa', 'R. Ipê Amarelo', 'Av. dos Bandeiras', 'R. Augustina', 'R. do Comércio'];

export function buildWorld(scene) {
  box(1500, -87.5, 4400, 1, 505, '#6f8f5a', -1.02, 'grass');
  box(1950, 240, 3500, 1, 150, '#6f8f5a', -1.02, 'grass');
  buildRio(); buildSP(); buildHighway();
  // a vila: uma rua nova ao norte, ligada às duas avenidas
  {
    const { x0, x1, z } = VILA, end = RIO_Z[0];
    road(x0, z, x1, z); road(x0, z, x0, end); road(x1, z, x1, end);
    const at = (x, zz) => nodes.find((n) => n.x === x && n.z === zz);
    const a = { x: x0, z, next: [] }, b = { x: x1, z, next: [] }, link = (p, q) => { p.next.push(q); q.next.push(p); };
    nodes.push(a, b); link(a, b); link(a, at(x0, end)); link(b, at(x1, end));
    for (const m of buildVila({ box, add, solid, rnd })) scene.add(m);
    for (const m of buildTowns({ scene, box, add, solid, rnd, building })) scene.add(m);
  }
  const tools = { box, add, solid, rnd, road: ROAD };
  dressStreets({ ...tools, xs: RIO_X, zs: RIO_Z, names: RIO_NAMES });
  dressStreets({ ...tools, xs: SP_X, zs: SP_Z, names: SP_NAMES });
  addStreetMeshes(scene);
  const materials = makeMaterials();
  // o cenário é dividido em blocos, para desenhar só o que está ao alcance da câmera
  for (const [name, list] of Object.entries(parts)) {
    const { mat, u, v } = materials[name], cells = new Map();
    for (const g of list) {
      const uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / u, uv.getY(i) / v);
      g.computeBoundingBox();
      const c = g.boundingBox, big = c.max.x - c.min.x > 300 || c.max.z - c.min.z > 300;
      const key = big ? 'tudo' : `${Math.floor((c.min.x + c.max.x) / 240)},${Math.floor((c.min.z + c.max.z) / 240)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(g);
    }
    for (const bunch of cells.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(bunch), mat);
      mesh.castShadow = !mat.transparent && name !== 'picho'; mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
  const tide = animatedSea(scene);
  scene.add(makeSea(waterNormals()));
  return (dt) => {
    tide(dt);
    skyUniforms().time.value += dt;
  };
}
