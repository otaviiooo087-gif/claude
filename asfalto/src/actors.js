// Veículos e pessoas: modelos simples feitos de caixas e física de arcade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solids } from './world.js';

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

export function makePerson(shirt, pants = '#2b2d42', skin = '#c68863') {
  const g = new THREE.Group();
  const limb = (x, y, geo, mat) => { const p = new THREE.Group(); p.position.set(x, y, 0); part(p, geo, mat); g.add(p); return p; };
  const legs = [-0.17, 0.17].map((x) => limb(x, 0.92, capsule(0.13, 0.66, 0.46), std(pants)));
  const arms = [-0.43, 0.43].map((x) => limb(x, 1.55, capsule(0.09, 0.55, 0.34), std(skin)));
  part(g, capsule(0.28, 0.38), std(shirt), 0, 1.3, 0).scale.z = 0.75;
  part(g, sphere(0.22), std(skin, 0.7), 0, 1.9, 0);
  part(g, sphere(0.23), std('#2b1d14'), 0, 1.97, -0.04).scale.y = 0.75;
  bake(g);
  g.userData = { legs, arms };
  return g;
}
export function walk(g, phase) {
  const { legs, arms } = g.userData;
  legs.forEach((l, i) => (l.rotation.x = Math.sin(phase + i * Math.PI) * 0.7));
  arms.forEach((a, i) => (a.rotation.x = -Math.sin(phase + i * Math.PI) * 0.5));
}

export const KINDS = {
  car: { top: 30, acc: 14, turn: 2.0, r: 1.5 },
  taxi: { top: 30, acc: 14, turn: 2.0, r: 1.5 },
  moto: { top: 38, acc: 20, turn: 2.6, r: 0.8 },
  police: { top: 27, acc: 14, turn: 2.4, r: 1.5 },
};

export class Vehicle {
  constructor(scene, kind, x, z, h = 0, color = '#c1121f') {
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
    } else {
      const body = paint(kind === 'taxi' ? '#f6bd16' : kind === 'police' ? '#e9ecef' : color);
      part(g, profile('body', [[-2.2, 0.42], [2.2, 0.42], [2.22, 0.85], [1.9, 1.02], [0.95, 1.13], [-1.75, 1.15], [-2.2, 1.02]], 2.1), body);
      part(g, profile('glass', [[-1.55, 1.12], [0.95, 1.1], [0.3, 1.75], [-1.05, 1.77]], 1.84), GLASS());
      part(g, rbox(1.82, 0.12, 1.5, 0.05), body, 0, 1.82, -0.38);
      part(g, rbox(1.9, 0.62, 0.12, 0.04), body, 0, 1.45, -0.4);        // coluna central
      for (const x2 of [-0.98, 0.98]) {
        for (const z2 of [-1.45, 1.45]) wheel(g, x2, 0.45, z2, 0.45, 0.34);
        part(g, rbox(0.28, 0.16, 0.16), body, x2 * 1.16, 1.2, 0.75);    // retrovisor
      }
      part(g, rbox(2.14, 0.22, 0.2), RUBBER(), 0, 0.52, 2.2);
      part(g, rbox(2.14, 0.22, 0.2), RUBBER(), 0, 0.52, -2.2);
      part(g, rbox(0.8, 0.16, 0.06), CHROME(), 0, 0.82, 2.33);
      for (const x2 of [-0.7, 0.7]) {
        part(g, rbox(0.42, 0.18, 0.08), std('#fffbe0', 0.1, 0.3), x2, 0.86, 2.31);
        part(g, rbox(0.42, 0.18, 0.08), std('#c1121f', 0.2, 0.3), x2, 0.9, -2.31);
      }
      if (kind === 'taxi') part(g, rbox(0.55, 0.22, 0.3), std('#fff', 0.4), 0, 1.98, -0.3);
      if (kind === 'police') {
        for (const x2 of [-1.06, 1.06]) part(g, rbox(0.04, 0.28, 3.6, 0.02), std('#1d3557', 0.4, 0.4), x2, 0.8, 0);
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
    const hit = collide(this.pos, s.r);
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
  p.z = Math.max(-175, Math.min(p.z, p.x < 500 ? 160 : 218));
  return hit;
}
