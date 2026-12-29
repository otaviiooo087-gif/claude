// Aviões: o jatinho da família (pilotável) e o avião comercial da ponte aérea. Empresas fictícias.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solids } from './world.js';
import { ground } from './terrain.js';
import { collide } from './actors.js';
import { attachSupercar } from './supercarro.js';

const m = (color, metalness = 0.3, roughness = 0.35, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
const metal = m('#c8ccd2', 0.9, 0.3), tyre = m('#141416', 0, 0.9), window_ = m('#0d1822', 0.8, 0.08), panel = m('#1d2026', 0.3, 0.6),
  screen = m('#0b2a3c', 0, 0.3, { emissive: '#1f7fae', emissiveIntensity: 0.9 }), cloth = m('#2b3345', 0, 0.9), skin = m('#8d5a3b', 0, 0.65), inner = m('#c9c4ba', 0, 0.8, { side: THREE.DoubleSide });

// asa, deriva ou estabilizador: contorno [x, z] com pequena espessura
function slab(points, thick) {
  const s = new THREE.Shape(); points.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z)));
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.4, bevelThickness: thick * 0.4, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, thick / 2, 0);
}

const TYPES = {
  jato: { len: 15, r: 1.05, body: '#14161b', stripe: '#d4a93a', span: 7.4, eye: [-0.34, 0.5, 5.35], name: 'FAMÍLIA' },
  taxi: { len: 11, r: 0.85, body: '#f4f5f7', stripe: '#c0392b', span: 6.4, eye: [-0.3, 0.45, 3.9], name: 'TÁXI AÉREO' },
  carga: { len: 24, r: 1.8, body: '#7d8791', stripe: '#1f4e79', span: 13, eye: [-0.55, 0.9, 9.5], name: 'CARGA SUL' },
  comercial: { len: 30, r: 1.9, body: '#f4f5f7', stripe: '#0f5ab4', span: 15, eye: [-0.6, 0.95, 11.9], name: 'ASAS DO BRASIL' },
};

export function buildPlane(type) {
  const t = TYPES[type], L = t.len, R = t.r, big = type === 'comercial';
  const g = new THREE.Group(), lists = new Map(), inside = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => { geo.translate(x, y, z); if (!lists.has(mat)) lists.set(mat, []); lists.get(mat).push(geo.index ? geo.toNonIndexed() : geo); };
  const Y = R + (big ? 1.5 : 0.9);                                   // altura do eixo da fuselagem

  // fuselagem torneada, com nariz arredondado e cauda afinando
  const pts = [[0, -0.5], [0.16, -0.49], [0.42, -0.42], [0.78, -0.33], [0.97, -0.22], [1, -0.1], [1, 0.24], [0.97, 0.33], [0.86, 0.4], [0.62, 0.455], [0.33, 0.488], [0, 0.5]];
  const body = new THREE.MeshPhysicalMaterial({ color: t.body, metalness: 0.35, roughness: 0.25, clearcoat: 0.8 });
  add(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r * R, z * L)), 36).rotateX(Math.PI / 2), body, 0, Y, 0);
  const stripe = m(t.stripe, 0.6, 0.3), port = window_.clone(), visor = window_.clone();
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.04, R * 0.14, L * 0.55), stripe, s * R * 1.0, Y - R * 0.1, -L * 0.01);
  for (let z = -L * 0.2; z < L * 0.22; z += big ? 0.75 : 1.1)
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(R * 0.11, 10, 8).scale(0.22, 1.25, 0.9), port, s * R * 0.965, Y + R * 0.25, z);
  // para-brisa
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(R * 0.33, 14, 10).scale(1.1, 0.42, 0.75).rotateZ(-s * 0.5).rotateY(s * 0.35), visor, s * R * 0.33, Y + R * 0.6, L * 0.39);

  const wingY = Y - R * 0.55, S = t.span;
  for (const s of [-1, 1]) {
    add(slab([[0, L * 0.1], [s * S, -L * 0.09], [s * S, -L * 0.14], [0, -L * 0.09]], R * 0.1), body, 0, wingY, 0);
    add(slab([[0, -L * 0.36], [s * S * 0.36, -L * 0.47], [s * S * 0.36, -L * 0.5], [0, -L * 0.47]], R * 0.07), body, 0, big ? Y + R * 0.2 : Y + R * 1.9, 0);
    add(new THREE.BoxGeometry(0.08, R * 0.55, L * 0.045), stripe, s * S, wingY + R * 0.3, -L * 0.12);   // ponta de asa
    add(new THREE.SphereGeometry(0.09, 8, 6), m(s > 0 ? '#ff2b2b' : '#2bff6a', 0, 0.4, { emissive: s > 0 ? '#ff2b2b' : '#2bff6a', emissiveIntensity: 1.5 }), s * (S + 0.05), wingY, -L * 0.11);
    // motores: sob a asa no comercial, na traseira no jatinho
    const ex = big ? s * S * 0.34 : s * (R + 0.55), ey = big ? wingY - R * 0.5 : Y + R * 0.25, ez = big ? L * 0.02 : -L * 0.27, er = R * (big ? 0.34 : 0.42);
    add(new THREE.CylinderGeometry(er, er * 0.82, L * 0.13, 22, 1, true).rotateX(Math.PI / 2), body, ex, ey, ez);
    add(new THREE.TorusGeometry(er, er * 0.14, 10, 24), metal, ex, ey, ez + L * 0.065);
    add(new THREE.CircleGeometry(er * 0.9, 24), tyre, ex, ey, ez + L * 0.058);
    add(new THREE.ConeGeometry(er * 0.3, er * 0.7, 14).rotateX(Math.PI / 2), metal, ex, ey, ez + L * 0.066);
    add(new THREE.CylinderGeometry(er * 0.55, er * 0.4, L * 0.03, 16, 1, true).rotateX(Math.PI / 2), metal, ex, ey, ez - L * 0.075);
    if (!big) add(new THREE.BoxGeometry(0.6, 0.16, 1.4), body, s * (R + 0.1), ey, ez);
  }
  add(new THREE.ExtrudeGeometry((() => { const f = new THREE.Shape(); f.moveTo(-L * 0.34, 0); f.lineTo(-L * 0.47, R * 2); f.lineTo(-L * 0.51, R * 2); f.lineTo(-L * 0.47, 0); return f; })(),
    { depth: R * 0.09, bevelEnabled: false }).rotateY(-Math.PI / 2), stripe, R * 0.045, Y + R * 0.55, 0);
  // trem de pouso
  for (const [x, z] of [[0, L * 0.33], [-R * 0.95, -L * 0.07], [R * 0.95, -L * 0.07]]) {
    const wr = R * (x ? 0.3 : 0.22);
    add(new THREE.CylinderGeometry(0.07, 0.07, Y - R * 0.55, 8), metal, x, (Y - R * 0.55) / 2 + wr * 0.6, z);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(wr, wr, 0.2, 18).rotateZ(Math.PI / 2), tyre, x + s * 0.17, wr, z);
  }
  // nome na lateral
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const x2 = c.getContext('2d'); x2.fillStyle = t.stripe; x2.font = 'italic 800 56px Georgia, serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(t.name, 256, 50, 500);
  const label = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.22, L * 0.041), label); p.position.set(s * (R + 0.015), Y + R * 0.02, L * 0.27); p.rotation.y = s * Math.PI / 2; g.add(p); }
  for (const [mat, list] of lists) { const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.castShadow = true; g.add(mesh); if (mat === port) g.userData.ports = mesh; if (mat === visor) g.userData.visor = mesh; }

  // cabine vista por dentro: painel, telas, manches e as mãos do piloto
  const [ex, eh, ez] = t.eye, eye = new THREE.Vector3(ex, Y + eh, ez);
  const put = (geo, mat, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, eye.y + y, ez + z); o.rotation.x = rx; inside.add(o); return o; };
  const w = R * 1.5;
  put(new THREE.BoxGeometry(w, 0.34, 0.14), panel, 0, -0.55, 0.78, 0.35);
  put(new THREE.BoxGeometry(w * 1.05, 0.05, 0.34), panel, 0, -0.36, 0.86);
  for (let i = -2; i <= 2; i++) put(new THREE.PlaneGeometry(0.19, 0.13), screen, i * 0.22, -0.52, 0.69, 0.35).rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), panel, s * Math.abs(ex), -0.62, 0.52, -0.3);
    put(new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI * 1.4).rotateZ(-Math.PI * 0.2), panel, s * Math.abs(ex), -0.45, 0.47);
    put(new THREE.BoxGeometry(0.07, 2.1 * R * 0.4, 0.07), panel, s * w * 0.55, 0.02, 0.95, -0.5);           // colunas do para-brisa
  }
  put(new THREE.BoxGeometry(0.07, R * 0.8, 0.07), panel, 0, 0.05, 1.02, -0.5);
  put(new THREE.BoxGeometry(w * 1.15, 0.1, 0.5), panel, 0, 0.42, 0.62);                                      // teto
  for (const s of [-1, 1]) {
    put(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), skin, ex + s * 0.11, -0.47, 0.42, 1.15);
    put(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), cloth, ex + s * 0.17, -0.55, 0.22, 1.2);
  }
  inside.visible = false; g.add(inside);

  // janela de passageiro (avião comercial): moldura, poltrona da frente e parede da cabine
  const seat = new THREE.Group();
  if (big) {
    const sx = R * 0.62, sy = Y + R * 0.25, sz = -1.1;
    const wallShape = new THREE.Shape(); wallShape.moveTo(-1.4, -1.1); wallShape.lineTo(1.4, -1.1); wallShape.lineTo(1.4, 1); wallShape.lineTo(-1.4, 1);
    const hole = new THREE.Path(); hole.absellipse(0, 0, 0.3, 0.4, 0, Math.PI * 2, true); wallShape.holes.push(hole);
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 32), inner); wall.position.set(sx + 0.42, sy, sz); wall.rotation.y = -Math.PI / 2; seat.add(wall);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 40).scale(1, 1.32, 1), m('#e9e5dc', 0, 0.6)); rim.position.copy(wall.position); rim.rotation.y = -Math.PI / 2; seat.add(rim);
    for (const dz of [-1, 0.95]) { const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.16), cloth); back.position.set(sx - 0.15, sy - 0.55, sz + dz); seat.add(back); }
    seat.userData.eye = new THREE.Vector3(sx + 0.02, sy + 0.05, sz - 0.1);
  }
  seat.visible = false; g.add(seat);
  Object.assign(g.userData, { eye, inside, seat });
  return g;
}

// troca a fuselagem feita por código pelo caça 3D, mantendo a cabine para a visão de dentro
export function dressJet(g) {
  for (const c of g.children) if (c.isMesh) c.visible = false;
  const skin = new THREE.Group(); g.add(skin); attachSupercar(skin, 'caca', '#14161b');
  g.userData.skin = skin;
  return g;
}

// avião pilotável, com a mesma cara de veículo para o resto do jogo
export class Plane {
  constructor(scene, type, x, z, h) {
    this.kind = 'plane'; this.type = type; this.h = h; this.v = 0; this.throttle = 0; this.alt = 0; this.pitch = 0; this.bank = 0;
    this.spec = { r: type === 'jato' ? 3 : 5, top: type === 'jato' ? 70 : 60 };
    this.mesh = buildPlane(type); if (type === 'jato') dressJet(this.mesh); this.mesh.rotation.order = 'YXZ';
    this.mesh.position.set(x, 0, z); this.mesh.rotation.y = h; scene.add(this.mesh);
  }
  get pos() { return this.mesh.position; }
  // power: +1 acelera, -1 reduz/freia; lift: +1 sobe, -1 desce. Devolve 'caiu', 'decolou', 'pousou' ou null.
  fly(dt, power, steer, lift) {
    this.throttle = THREE.MathUtils.clamp(this.throttle + power * dt * 0.7, 0, 1);
    const flying = this.alt > 0.05;
    this.v += (this.throttle * this.spec.top - this.v) * dt * (flying ? 0.35 : 0.3);
    if (power < 0 && !flying) this.v = Math.max(0, this.v - 22 * dt);
    if (this.v < 0.3 && !this.throttle) this.v = 0;
    const lifting = this.v > 26;
    const want = lift > 0 && lifting ? 0.3 : lift < 0 && flying ? -0.26 : 0;
    this.pitch += (want - this.pitch) * Math.min(1, dt * 2);
    this.bank += ((flying ? steer * 0.6 : 0) - this.bank) * Math.min(1, dt * 2.5);
    this.h -= steer * dt * (flying ? 0.55 : 0.9 * Math.min(1, this.v / 8));
    this.pos.x += Math.sin(this.h) * Math.cos(this.pitch) * this.v * dt;
    this.pos.z += Math.cos(this.h) * Math.cos(this.pitch) * this.v * dt;
    let climb = Math.sin(this.pitch) * this.v;
    if (climb < 0) climb = Math.max(climb, -(3 + this.alt * 0.5));           // arredonda o pouso
    if (flying && this.v < 24) climb = Math.min(climb, -(24 - this.v) * 0.5);        // sem velocidade, perde altura
    let event = null;
    const was = this.alt;
    this.alt = Math.min(200, this.alt + climb * dt);
    if (this.alt <= 0) {
      this.alt = 0;
      if (was > 0.05) event = climb < -12 ? 'caiu' : 'pousou';
      this.pitch = Math.max(0, this.pitch);
    } else if (was <= 0.05) event = 'decolou';
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -500, 5700); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -600, 600);
    if (this.alt < 1) {                                                              // no chão respeita as paredes
      if (collide(this.pos, this.spec.r) && this.v > 18) event = 'caiu';
    } else if (this.alt < 16 && solids.some((b) => b.x1 - b.x0 > 4 && this.pos.x > b.x0 && this.pos.x < b.x1 && this.pos.z > b.z0 && this.pos.z < b.z1)) event = 'caiu';
    this.pos.y = ground(this.pos.x, this.pos.z) * (this.alt < 20 ? 1 : 0) + this.alt;
    this.mesh.rotation.set(-this.pitch, this.h, this.bank);
    return event;
  }
  park(x, z, h) { this.v = this.throttle = this.alt = this.pitch = this.bank = 0; this.h = h; this.pos.set(x, 0, z); this.mesh.rotation.set(0, h, 0); }
}
