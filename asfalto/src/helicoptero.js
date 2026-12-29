// Helicóptero da Família: sobe e desce na vertical, pousa onde couber e pode ir sozinho com o piloto.
import * as THREE from 'three';
import { collide, makePerson } from './actors.js';
import { ground } from './terrain.js';

export function buildHeli() {
  const g = new THREE.Group(), std = (color, roughness = 0.35, metalness = 0.5, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const body = std('#0d0f13', 0.2, 0.7), gold = std('#c9a227', 0.25, 0.9), dark = std('#23262b', 0.6), glass = std('#6f9cb8', 0.05, 0.6, { transparent: true, opacity: 0.45 });
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  add(new THREE.SphereGeometry(1.35, 28, 18).scale(0.92, 0.95, 1.75), body, 0, 1.75, 0);
  add(new THREE.SphereGeometry(1.2, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(Math.PI / 2).scale(0.95, 0.85, 1.15), glass, 0, 1.95, 1.2);
  add(new THREE.CylinderGeometry(0.16, 0.42, 4.6, 16).rotateX(Math.PI / 2), body, 0, 2.05, -4);
  add(new THREE.BoxGeometry(0.1, 1.5, 0.75), body, 0, 2.6, -6.2); add(new THREE.BoxGeometry(2, 0.08, 0.5), body, 0, 2.05, -5.6);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 10).rotateX(Math.PI / 2), dark, s * 1.15, 0.12, 0.1);
    for (const z of [-0.8, 1]) add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8).rotateZ(s * 0.45), dark, s * 0.92, 0.62, z);
    add(new THREE.BoxGeometry(0.04, 0.09, 3), gold, s * 1.25, 1.6, -0.1);
  }
  add(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 12), dark, 0, 3.1, 0);
  const rotor = new THREE.Group(); rotor.position.set(0, 3.42, 0); g.add(rotor);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.28, 0.03, 4.6).translate(0, 0, 2.4), dark, 0, 0, 0, rotor).rotation.y = (i * Math.PI) / 2;
  const tail = new THREE.Group(); tail.position.set(0.22, 2.6, -6.25); g.add(tail);
  for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(0.04, 1.5, 0.14), dark, 0, 0, 0, tail).rotation.x = (i * Math.PI) / 2;
  const inside = new THREE.Group(), visor = new THREE.Group(); g.add(inside, visor);
  add(new THREE.BoxGeometry(1.5, 0.35, 0.3), dark, 0, 1.45, 2.05, inside);
  Object.assign(g.userData, { eye: new THREE.Vector3(-0.35, 2.15, 1.35), inside, visor });
  return { g, rotor, tail };
}

export class Heli {
  constructor(scene, x, z, h) {
    this.kind = 'plane'; this.heli = true; this.spec = { r: 2.6, top: 45 };
    this.h = h; this.v = 0; this.throttle = 0; this.alt = 0; this.auto = null; this.spin = 0;
    const { g, rotor, tail } = buildHeli();
    this.mesh = g; this.rotor = rotor; this.tail = tail; g.rotation.order = 'YXZ'; scene.add(g);
    const pilot = (this.pilot = makePerson('#0e0f12', '#0e0f12')); pilot.userData.look = 'M05';
    this.park(x, z, h);
  }
  get pos() { return this.mesh.position; }
  park(x, z, h) { this.v = this.alt = this.throttle = 0; this.auto = null; this.h = h; this.pos.set(x, ground(x, z), z); this.mesh.rotation.set(0, h, 0); }
  // power: frente/ré; lift: sobe/desce. Devolve 'decolou', 'pousou', 'chegou' ou null.
  fly(dt, power, steer, lift) {
    const was = this.alt, auto = this.auto;
    let event = null;
    if (auto) {
      const dx = auto.x - this.pos.x, dz = auto.z - this.pos.z, d = Math.hypot(dx, dz);
      let turn = Math.atan2(dx, dz) - this.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      steer = 0; if (d > 2) this.h += turn * Math.min(1, dt * 2);
      this.v = d > 2 && this.alt > 20 ? Math.min(this.v + 14 * dt, this.spec.top, 3 + d * 0.5) : Math.max(0, this.v - 30 * dt);
      lift = d > 6 ? (this.alt < 40 ? 1 : 0) : -1;
      if (d < 6) { this.pos.x += dx * Math.min(1, dt * 2); this.pos.z += dz * Math.min(1, dt * 2); }
    } else {
      this.v += ((this.alt > 0.3 ? power * this.spec.top * (power < 0 ? 0.3 : 1) : 0) - this.v) * Math.min(1, dt * 0.8);
      this.h -= steer * dt * 1.3;
    }
    this.alt = THREE.MathUtils.clamp(this.alt + lift * dt * (lift < 0 ? Math.min(14, 2 + this.alt * 0.6) : 11), 0, 160);
    this.pos.x += Math.sin(this.h) * this.v * dt; this.pos.z += Math.cos(this.h) * this.v * dt;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -500, 5700); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -600, 600);
    if (this.alt < 14 && collide(this.pos, this.spec.r)) this.v *= 0.5;             // voando baixo, encosta nas paredes
    this.pos.y = ground(this.pos.x, this.pos.z) + this.alt;
    this.mesh.rotation.set((this.v / this.spec.top) * 0.2, this.h, this.alt > 0.3 ? steer * 0.18 : 0);
    this.throttle = this.alt > 0 || lift > 0 ? 1 : 0;
    if (was <= 0.05 && this.alt > 0.05) event = 'decolou';
    if (was > 0.05 && this.alt <= 0.05) { this.alt = 0; event = auto ? 'chegou' : 'pousou'; this.auto = null; this.v = 0; }
    return event;
  }
  update(dt, aboard) {
    this.spin += dt * (this.alt > 0 || aboard ? 26 : 0);
    this.rotor.rotation.y = this.spin; this.tail.rotation.x = this.spin * 1.6;
  }
}
