// Veículos e pessoas: modelos simples feitos de caixas e física de arcade.
import * as THREE from 'three';
import { solids } from './world.js';

const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
const unit = new THREE.BoxGeometry(1, 1, 1);
function cube(g, w, h, d, c, x, y, z) {
  const m = new THREE.Mesh(unit, mat(c));
  m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m);
  return m;
}

export function makePerson(shirt, pants = '#2b2d42', skin = '#c68863') {
  const g = new THREE.Group();
  const legs = [-0.2, 0.2].map((x) => cube(g, 0.28, 0.85, 0.3, pants, x, 0.43, 0));
  cube(g, 0.75, 0.8, 0.4, shirt, 0, 1.25, 0);
  cube(g, 0.42, 0.42, 0.42, skin, 0, 1.88, 0);
  cube(g, 0.46, 0.14, 0.46, '#2b1d14', 0, 2.14, 0);
  g.userData.legs = legs;
  return g;
}
export function walk(g, phase) {
  g.userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(phase + i * Math.PI) * 0.7));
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
      for (const z2 of [-0.8, 0.8]) cube(g, 0.25, 0.7, 0.7, '#111', 0, 0.35, z2);
      cube(g, 0.45, 0.45, 1.5, color, 0, 0.8, 0);
      cube(g, 0.9, 0.1, 0.1, '#bbb', 0, 1.25, 0.6);
      this.rider = new THREE.Group();
      cube(this.rider, 0.6, 0.75, 0.4, '#222', 0, 1.45, -0.2);
      cube(this.rider, 0.45, 0.45, 0.45, color, 0, 2.05, -0.1);
      cube(this.rider, 0.7, 0.6, 0.6, '#e85d04', 0, 1.5, -0.75);  // baú de entrega
      this.rider.visible = false; g.add(this.rider);
    } else {
      const body = kind === 'taxi' ? '#f6bd16' : kind === 'police' ? '#f1f3f5' : color;
      cube(g, 2.2, 0.75, 4.4, body, 0, 0.8, 0);
      cube(g, 2.0, 0.75, 2.2, '#1f2f3f', 0, 1.5, -0.25);
      cube(g, 2.05, 0.12, 2.0, body, 0, 1.93, -0.25);
      for (const x2 of [-1.1, 1.1]) for (const z2 of [-1.4, 1.4]) cube(g, 0.35, 0.8, 0.8, '#111', x2, 0.4, z2);
      for (const x2 of [-0.7, 0.7]) {
        cube(g, 0.45, 0.2, 0.1, '#fff6bf', x2, 0.9, 2.21);
        cube(g, 0.45, 0.2, 0.1, '#ff2b2b', x2, 0.9, -2.21);
      }
      if (kind === 'police') {
        cube(g, 2.24, 0.3, 4.44, '#1d3557', 0, 0.8, 0);
        this.lights = [-0.45, 0.45].map((x2) => cube(g, 0.7, 0.25, 0.4, '#e63946', x2, 2.1, -0.25));
      }
    }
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
  p.x = Math.max(-200, Math.min(p.x, 1070));
  p.z = Math.max(-175, Math.min(p.z, 160));
  return hit;
}
