// Veículos e pessoas: modelos simples feitos de caixas e física de arcade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solids } from './world.js';
import { PIER } from './beach.js';
import { register } from './skins.js';

const mats = {};
const std = (c, roughness = 0.8, metalness = 0) =>
  (mats[c + roughness + metalness] ||= new THREE.MeshStandardMaterial({ color: c, roughness, metalness }));
const paint = (c) => (mats['p' + c] ||= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.1 }));
const GLASS = () => std('#1a2a36', 0.05, 0.9), RUBBER = () => std('#111214', 0.9), CHROME = () => std('#cfd4d8', 0.2, 0.9);

const geos = {};
const cached = (key, make) => (geos[key] ||= make());
function part(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; g.add(m);
  return m;
}
// junta as peças de mesmo material para desenhar menos vezes
function bake(g, keep = []) {
  const byMat = new Map();
  for (const m of [...g.children]) {
    if (!m.isMesh || keep.includes(m)) continue;
    m.updateMatrix();
    const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
    if (!byMat.has(m.material)) byMat.set(m.material, []);
    byMat.get(m.material).push(geo);
    g.remove(m);
  }
  for (const [mat, list] of byMat) part(g, mergeGeometries(list), mat);
}
const rbox = (w, h, d, r = 0.08) => cached(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
const capsule = (r, len, drop = 0) => cached(`c${r},${len},${drop}`, () => new THREE.CapsuleGeometry(r, len, 4, 8).translate(0, -drop, 0));
const sphere = (r) => cached(`s${r}`, () => new THREE.SphereGeometry(r, 14, 10));
// perfil lateral (z, y) extrudado na largura do carro
function profile(key, points, width) {
  return cached(key, () => {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    return new THREE.ExtrudeGeometry(shape, { depth: width - 0.24, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3 })
      .translate(0, 0, -(width - 0.24) / 2).rotateY(-Math.PI / 2);
  });
}
function wheel(g, x, y, z, r, w) {
  part(g, cached(`w${r},${w}`, () => new THREE.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2)), RUBBER(), x, y, z);
  part(g, cached(`h${r},${w}`, () => new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.03, 10).rotateZ(Math.PI / 2)), CHROME(), x, y, z);
}

const HAIR = ['#2b1d14', '#111111', '#6b4423', '#a67b3d', '#444444'];
let looks = 0;
export function makePerson(shirt, pants = '#2b2d42', skin = '#c68863', { female = false, beach = false } = {}) {
  const g = new THREE.Group(), n = looks++;
  const joint = (parent, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); parent.add(p); return p; };
  const hipY = 0.95;
  const knees = [];
  const legs = [-0.13, 0.13].map((x) => {
    const thigh = beach || (female && n % 3 === 0) ? skin : pants;
    const hip = joint(g, x, hipY);
    part(hip, capsule(female ? 0.105 : 0.11, 0.3, 0.22), std(thigh));
    if (thigh === skin) part(hip, capsule(0.118, 0.08, 0.1), std(pants));
    const knee = joint(hip, 0, -0.45); knees.push(knee);
    part(knee, capsule(female ? 0.072 : 0.085, 0.32, 0.2), std(thigh));
    part(knee, rbox(0.17, 0.11, 0.32, 0.05), std('#1b1b1f', 0.5), 0, -0.44, 0.06);
    bake(knee);
    return hip;
  });
  const elbows = [];
  const arms = [female ? -0.29 : -0.34, female ? 0.29 : 0.34].map((x) => {
    const shoulder = joint(g, x, 1.52);
    part(shoulder, capsule(female ? 0.065 : 0.085, 0.2, 0.14), std(beach ? skin : shirt));
    const elbow = joint(shoulder, 0, -0.32); elbows.push(elbow);
    part(elbow, capsule(0.062, 0.22, 0.13), std(skin));
    part(elbow, sphere(0.07), std(skin), 0, -0.33, 0);
    bake(elbow);
    return shoulder;
  });
  const shape = female
    ? [[0, 0], [0.2, 0], [0.155, 0.2], [0.21, 0.44], [0.22, 0.54], [0.17, 0.63], [0.07, 0.68], [0, 0.68]]
    : [[0, 0], [0.2, 0], [0.19, 0.18], [0.25, 0.42], [0.27, 0.55], [0.2, 0.64], [0.08, 0.68], [0, 0.68]];
  const torso = cached(female ? 'torsoF' : 'torso', () => new THREE.LatheGeometry(shape.map(([x, y]) => new THREE.Vector2(x, y)), 14));
  // na praia: homens sem camisa, mulheres de maiô
  part(g, torso, std(beach && !female ? skin : shirt), 0, 0.99, 0).scale.z = female ? 0.72 : 0.68;
  part(g, rbox(female ? 0.4 : 0.38, 0.15, 0.25, 0.07), std(pants), 0, 0.97, 0);
  part(g, capsule(0.065, 0.08), std(skin), 0, 1.7, 0);
  part(g, sphere(0.16), std(skin, 0.6), 0, 1.86, 0).scale.set(0.92, 1.12, 1);
  part(g, sphere(0.168), std(HAIR[n % 5]), 0, 1.93, -0.025).scale.set(0.96, 0.82, 1.02);
  if (female) {
    const hair = std(HAIR[n % 5]);
    if (n % 4 === 0) part(g, sphere(0.1), hair, 0, 2.04, -0.14);                        // coque
    else if (n % 4 === 1) part(g, sphere(0.2), hair, 0, 1.89, -0.08);                   // cacheado
    else part(g, capsule(0.13, 0.28), hair, 0, 1.7, -0.11).scale.z = 0.6;               // comprido
    part(g, rbox(0.08, 0.022, 0.02, 0.009), std('#b0303a'), 0, 1.78, 0.148);
  }
  for (const x of [-0.055, 0.055]) part(g, sphere(0.02), std('#1a1410', 0.3), x, 1.88, 0.148);
  part(g, sphere(0.03), std(skin), 0, 1.83, 0.158);
  part(g, rbox(0.08, 0.018, 0.02, 0.008), std('#7a3b34'), 0, 1.78, 0.145);
  bake(g);
  g.userData = { legs, arms, knees, elbows };
  register(g, { female, beach });
  return g;
}
export function walk(g, phase) {
  const { legs, arms, knees, elbows } = g.userData;
  legs.forEach((l, i) => {
    const a = phase + i * Math.PI;
    l.rotation.x = Math.sin(a) * 0.6;
    knees[i].rotation.x = phase ? Math.max(0, Math.cos(a)) * 0.9 : 0;
  });
  arms.forEach((arm, i) => {
    arm.rotation.x = -Math.sin(phase + i * Math.PI) * 0.45;
    elbows[i].rotation.x = -0.15 - (phase ? 0.3 : 0);
  });
}

export const KINDS = {
  car: { top: 30, acc: 14, turn: 2.0, r: 1.5 },
  taxi: { top: 30, acc: 14, turn: 2.0, r: 1.5 },
  moto: { top: 38, acc: 20, turn: 2.6, r: 0.8 },
  police: { top: 27, acc: 14, turn: 2.4, r: 1.5 },
  bus: { top: 18, acc: 7, turn: 1.3, r: 2.2 },
  boat: { top: 22, acc: 9, turn: 1.6, r: 1.5 },
};

const STYLES = [
  { name: 'sedan', body: [[-2.2, 0.42], [2.2, 0.42], [2.22, 0.85], [1.9, 1.02], [0.95, 1.13], [-1.75, 1.15], [-2.2, 1.02]],
    glass: [[-1.55, 1.12], [0.95, 1.1], [0.3, 1.75], [-1.05, 1.77]], roof: [-1.13, 0.37, 1.82] },
  { name: 'hatch', body: [[-2.0, 0.42], [2.2, 0.42], [2.22, 0.82], [1.85, 0.98], [0.9, 1.12], [-2.1, 1.18]],
    glass: [[-2.05, 1.14], [0.9, 1.1], [0.15, 1.78], [-1.8, 1.8]], roof: [-1.85, 0.25, 1.86] },
  { name: 'suv', body: [[-2.2, 0.46], [2.2, 0.46], [2.24, 1.05], [2.0, 1.2], [1.05, 1.3], [-2.22, 1.3]],
    glass: [[-2.1, 1.28], [1.05, 1.27], [0.5, 2.0], [-2.0, 2.02]], roof: [-2.05, 0.55, 2.08] },
  { name: 'popular', body: [[-1.75, 0.42], [1.95, 0.42], [1.98, 0.85], [1.6, 1.02], [0.85, 1.14], [-1.85, 1.2]],
    glass: [[-1.82, 1.16], [0.85, 1.12], [0.2, 1.82], [-1.6, 1.84]], roof: [-1.65, 0.3, 1.9] },
  { name: 'perua', body: [[-2.2, 0.46], [2.15, 0.46], [2.2, 1.15], [2.0, 1.35], [-2.2, 1.35]],
    glass: [[-2.14, 1.33], [2.0, 1.33], [1.65, 2.2], [-2.1, 2.22]], roof: [-2.15, 1.7, 2.28] },
  { name: 'pickup', body: [[-2.4, 0.46], [2.2, 0.46], [2.22, 0.95], [1.9, 1.12], [1.0, 1.22], [-2.4, 1.2]],
    glass: [[-0.55, 1.2], [1.0, 1.2], [0.4, 1.86], [-0.5, 1.88]], roof: [-0.55, 0.47, 1.93] },
];
let cars = 0;

export class Vehicle {
  constructor(scene, kind, x, z, h = 0, color = '#c1121f', styleName) {
    this.kind = kind; this.spec = KINDS[kind]; this.h = h; this.v = 0;
    const g = (this.mesh = new THREE.Group());
    if (kind === 'moto') {
      for (const z2 of [-0.75, 0.75]) wheel(g, 0, 0.38, z2, 0.38, 0.2);
      part(g, rbox(0.3, 0.35, 0.9), std('#2a2d30', 0.4, 0.7), 0, 0.55, 0);
      part(g, rbox(0.44, 0.36, 0.75, 0.16), paint(color), 0, 0.92, 0.25);
      part(g, rbox(0.34, 0.16, 0.8), RUBBER(), 0, 0.93, -0.45);
      for (const x2 of [-0.14, 0.14]) part(g, capsule(0.04, 0.85), CHROME(), x2, 0.78, 0.66).rotation.x = -0.35;
      part(g, capsule(0.035, 0.75), RUBBER(), 0, 1.25, 0.5).rotation.z = Math.PI / 2;
      part(g, sphere(0.13), std('#fff6bf', 0.2), 0, 1.08, 0.7);
      part(g, capsule(0.07, 0.8), CHROME(), 0.22, 0.45, -0.35).rotation.x = Math.PI / 2;
      const r = (this.rider = new THREE.Group());
      part(r, capsule(0.26, 0.42), std('#23262b'), 0, 1.5, -0.15).rotation.x = 0.3;
      part(r, sphere(0.26), paint(color), 0, 2.05, 0.02);
      part(r, rbox(0.36, 0.14, 0.12), GLASS(), 0, 2.06, 0.23);
      for (const x2 of [-0.22, 0.22]) {
        part(r, capsule(0.11, 0.45), std('#2b2d42'), x2, 1.02, 0).rotation.x = -1.1;
        part(r, capsule(0.08, 0.55), std('#23262b'), x2 * 1.4, 1.48, 0.22).rotation.x = -1.15;
      }
      part(r, rbox(0.72, 0.62, 0.6, 0.06), std('#e85d04', 0.6), 0, 1.45, -0.75);  // baú de entrega
      bake(r);
      r.visible = false; g.add(r);
    } else if (kind === 'boat') {
      part(g, rbox(2, 0.7, 4.6, 0.3), paint(color), 0, 0.45, 0);
      part(g, cached('bow', () => new THREE.ConeGeometry(1, 1.8, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(1, 0.5, 1)), paint(color), 0, 0.45, 3.1);
      part(g, rbox(1.6, 0.12, 3.6, 0.04), std('#e9dfc9', 0.7), 0, 0.85, -0.2);
      part(g, rbox(1.4, 0.5, 0.1, 0.03), GLASS(), 0, 1.15, 0.9).rotation.x = -0.4;
      part(g, rbox(0.5, 0.7, 0.4, 0.1), RUBBER(), 0, 0.9, -2.5);
    } else if (kind === 'bus') {
      const body = paint(color);
      part(g, rbox(2.6, 1.2, 9, 0.2), body, 0, 1.15, 0);
      part(g, rbox(2.5, 1.05, 8.7, 0.1), GLASS(), 0, 2.25, 0);
      part(g, rbox(2.6, 0.35, 9, 0.15), std('#f1f1ee', 0.4), 0, 2.93, 0);
      for (let z2 = -4.3; z2 <= 4.3; z2 += 1.43) part(g, rbox(2.56, 1.1, 0.14, 0.02), body, 0, 2.25, z2);
      for (const x2 of [-1.2, 1.2]) for (const z2 of [-3, 2.9]) wheel(g, x2, 0.55, z2, 0.55, 0.4);
      for (const x2 of [-0.85, 0.85]) {
        part(g, rbox(0.4, 0.2, 0.06), std('#fffbe0', 0.1, 0.3), x2, 0.95, 4.52);
        part(g, rbox(0.3, 0.3, 0.06), std('#c1121f', 0.2, 0.3), x2, 0.95, -4.52);
      }
      part(g, rbox(1.8, 0.35, 0.05), std('#111', 0.3), 0, 2.9, 4.52);
    } else {
      const body = paint(kind === 'taxi' ? '#f6bd16' : kind === 'police' ? '#15171b' : color);
      const style = STYLES.find((t) => t.name === styleName) || (kind === 'car' ? STYLES[cars++ % STYLES.length] : STYLES[0]);
      part(g, profile(`body-${style.name}`, style.body, 2.1), body);
      part(g, profile(`glass-${style.name}`, style.glass, 1.84), GLASS());
      const [r0, r1, ry] = style.roof;
      part(g, rbox(1.82, 0.1, r1 - r0, 0.04), body, 0, ry, (r0 + r1) / 2);
      for (const x2 of [-0.93, 0.93]) part(g, rbox(0.06, ry - 1.1, 0.12, 0.02), body, x2, (ry + 1.1) / 2, (r0 + r1) / 2 - 0.05);
      for (const x2 of [-0.98, 0.98]) {
        for (const z2 of [-1.45, 1.45]) {
          wheel(g, x2, 0.45, z2, 0.45, 0.34);
          part(g, cached('arch', () => new THREE.TorusGeometry(0.53, 0.07, 6, 16, Math.PI).rotateY(Math.PI / 2)), RUBBER(), x2 * 1.07, 0.47, z2);
          for (let k = 0; k < 3; k++) part(g, rbox(0.03, 0.06, 0.46, 0.01), RUBBER(), x2 * 1.2, 0.45, z2).rotation.x = (k * Math.PI) / 3;
        }
        part(g, rbox(0.28, 0.16, 0.16), body, x2 * 1.16, 1.2, 0.75);    // retrovisor
        for (const z2 of [0.15, -0.75]) part(g, rbox(0.03, 0.06, 0.2, 0.01), CHROME(), x2 * 1.075, 0.98, z2);  // maçanetas
        part(g, rbox(0.02, 0.62, 0.02, 0.005), RUBBER(), x2 * 1.073, 0.8, -0.2);  // vão das portas
      }
      part(g, rbox(2.14, 0.24, 0.22), RUBBER(), 0, 0.52, 2.2);
      part(g, rbox(2.14, 0.24, 0.22), RUBBER(), 0, 0.52, -2.2);
      for (let k = 0; k < 3; k++) part(g, rbox(0.8, 0.035, 0.05, 0.01), CHROME(), 0, 0.74 + k * 0.08, 2.33);   // grade
      for (const z2 of [2.34, -2.34]) part(g, rbox(0.52, 0.15, 0.03, 0.01), std('#eef2f5', 0.4), 0, z2 > 0 ? 0.52 : 0.72, z2);  // placa
      for (const x2 of [-0.72, 0.72]) {
        part(g, rbox(0.46, 0.2, 0.08), std('#fffbe0', 0.08, 0.4), x2, 0.86, 2.31);
        part(g, rbox(0.42, 0.18, 0.08), std('#c1121f', 0.2, 0.3), x2, 0.9, -2.31);
      }
      part(g, capsule(0.06, 0.2), CHROME(), 0.6, 0.42, -2.3).rotation.x = Math.PI / 2;
      if (kind === 'taxi') part(g, rbox(0.55, 0.22, 0.3), std('#fff', 0.4), 0, 1.98, -0.3);
      if (kind === 'police') {
        for (const x2 of [-1.06, 1.06]) part(g, rbox(0.04, 0.28, 3.6, 0.02), std('#e9ecef', 0.4, 0.4), x2, 0.8, 0);
        this.lights = [-0.42, 0.42].map((x2, i) => part(g, rbox(0.7, 0.2, 0.35), std(i ? '#2f6bff' : '#ff3040', 0.2), x2, 1.98, -0.38));
      }
    }
    bake(g, this.lights);
    g.position.set(x, 0, z); g.rotation.y = h; scene.add(g);
  }
  get pos() { return this.mesh.position; }
  drive(dt, gas, steer, brake) {
    const s = this.spec;
    if (gas > 0) this.v += s.acc * dt * (this.v < 0 ? 2 : 1);
    else if (gas < 0) this.v -= s.acc * dt * (this.v > 0 ? 2 : 0.6);
    this.v *= Math.exp(-dt * (brake ? 3.5 : gas ? 0.15 : 0.8));
    this.v = THREE.MathUtils.clamp(this.v, -10, s.top);
    this.h -= steer * s.turn * dt * THREE.MathUtils.clamp(this.v / 9, -1, 1) * (brake ? 1.5 : 1);
    this.pos.x += Math.sin(this.h) * this.v * dt;
    this.pos.z += Math.cos(this.h) * this.v * dt;
    this.mesh.rotation.y = this.h;
    this.mesh.rotation.z = this.kind === 'moto' ? steer * this.v / s.top * 0.4 : 0;
    let hit = false;
    if (this.kind === 'boat') {                       // barco só anda na água
      const x = Math.max(-340, Math.min(this.pos.x, 190)), z = Math.max(171, Math.min(this.pos.z, 330));
      const pier = Math.abs(x - PIER.x) < PIER.half + 1.1 && z < PIER.end + 1.5;
      hit = x !== this.pos.x || z !== this.pos.z || pier;
      if (pier) this.pos.x = PIER.x + Math.sign(x - PIER.x || 1) * (PIER.half + 1.12);
      else this.pos.x = x;
      this.pos.z = z;
    } else hit = collide(this.pos, s.r);
    const impact = hit ? Math.abs(this.v) : 0;
    if (hit) this.v *= 0.9 - Math.min(0.9, Math.abs(this.v) / 30);
    return impact;
  }
}

// Empurra um círculo para fora das construções.
export function collide(p, r) {
  let hit = false;
  for (const b of solids) {
    if (p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue;
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-4) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
    else {
      const out = [[b.x0 - r - p.x, 0], [b.x1 + r - p.x, 0], [0, b.z0 - r - p.z], [0, b.z1 + r - p.z]]
        .sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0];
      p.x += out[0]; p.z += out[1];
    }
    hit = true;
  }
  p.x = Math.max(-345, Math.min(p.x, 1220));
  const onPier = Math.abs(p.x - PIER.x) < PIER.half;
  p.z = Math.max(-232, Math.min(p.z, p.x >= 200 ? 218 : onPier ? PIER.end : 168));
  return hit;
}
