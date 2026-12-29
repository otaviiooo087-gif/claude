// Veículos e pessoas: modelos simples feitos de caixas e física de arcade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solids } from './world.js';
import { PIER } from './beach.js';
import { register } from './skins.js';
import { CARS3D } from './supercarro.js';
import { buildCar, buildBike, buildDriver, driverEye, wheel, STYLE_NAMES, MODELS } from './carros.js';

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

let cars = 0;

export class Vehicle {
  constructor(scene, kind, x, z, h = 0, color = '#c1121f', styleName) {
    this.kind = kind; this.spec = KINDS[kind]; this.h = h; this.v = 0;
    const g = (this.mesh = new THREE.Group());
    if (kind === 'moto') {
      buildBike(g, color);
      const r = (this.rider = makePerson('#23262b'));      // personagem de verdade, sentado, com capacete
      r.userData.look = color === '#0b0c0e' || color === '#0d0e10' ? 'M08' : 'Delivery';
      r.userData.ride = r.userData.nested = true;
      r.userData.legs.forEach((l, i) => { l.rotation.x = -1.35; l.rotation.z = i ? 0.16 : -0.16; r.userData.knees[i].rotation.x = 1.4; });   // de longe também vai sentado
      r.userData.arms.forEach((arm, i) => { arm.rotation.x = -1; r.userData.elbows[i].rotation.x = -0.3; });
      r.position.set(0, 0, -0.27);
      if (color !== '#0b0c0e' && color !== '#0d0e10') part(g, rbox(0.5, 0.45, 0.42, 0.06), std('#e85d04', 0.6), 0, 1.18, -0.86);  // baú de entrega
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
      const mix = MODELS[styleName] ? styleName : kind === 'car' ? STYLE_NAMES[cars++ % STYLE_NAMES.length] : 'sedan';
      this.lights = buildCar(g, kind, mix, color);
      const r = (this.rider = new THREE.Group());
      buildDriver(r, kind, mix);
      bake(r);
      const me = (this.me = new THREE.Group());           // o protagonista ao volante
      const head = (this.head = new THREE.Group());
      buildDriver(me, kind, mix, true, head);
      bake(me); bake(head); me.add(head);
      this.eye = driverEye(kind, mix);
      if (CARS3D[mix] && kind === 'car') {                                    // interior do próprio modelo
        const eye = CARS3D[mix].eye;
        if (eye) { this.eye.set(...eye); this.interior = true; r.scale.setScalar(0.001); me.scale.setScalar(0.001); }
      }
      me.visible = false; g.add(me);
      r.visible = kind === 'police'; g.add(r);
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
    } else hit = this.kind === 'moto' || this.kind === 'bus' ? collide(this.pos, s.r) : collideCar(this.pos, this.h);
    const impact = hit ? Math.abs(this.v) : 0;
    if (hit) this.v *= 0.9 - Math.min(0.9, Math.abs(this.v) / 30);
    return impact;
  }
}

// carro é comprido: confere o nariz, o meio e a traseira, senão o para-choque entra na parede
const probe = new THREE.Vector3();
export function collideCar(p, h, r = 1.05) {
  const fx = Math.sin(h), fz = Math.cos(h);
  let hit = false;
  for (const k of [1.45, -1.45, 0]) {
    probe.set(p.x + fx * k, p.y, p.z + fz * k);
    const x = probe.x, z = probe.z;
    if (collide(probe, r)) hit = true;
    p.x += probe.x - x; p.z += probe.z - z;
  }
  return hit;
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
  p.x = Math.max(-345, Math.min(p.x, 5600));
  const onPier = Math.abs(p.x - PIER.x) < PIER.half;
  p.z = Math.max(-232, Math.min(p.z, p.x > 2890 && p.x < 3450 ? 430 : p.x >= 200 ? 218 : onPier ? PIER.end : 168));
  return hit;
}
