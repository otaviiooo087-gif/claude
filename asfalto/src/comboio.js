import { collideCar } from './actors.js';
// Escolta da Família: o carro do chefe no meio, batedor na frente, motos dos lados, carros atrás e jatos no ar.
import * as THREE from 'three';
import { Vehicle, makePerson, walk } from './actors.js';
import { buildPlane, dressJet } from './avioes.js';
import { buildHeli } from './helicoptero.js';

// cada posição da formação: f = metros à frente (+) ou atrás (−) do chefe, side = lado, min = patente que libera
export const SLOTS = [
  { key: 'guia', min: 2, kind: 'car', f: 13, side: 0 },
  { key: 'retaguarda', min: 3, kind: 'car', f: -12, side: 0 },
  { key: 'moto1', min: 4, kind: 'moto', f: 0, side: 3.2 },
  { key: 'moto2', min: 4, kind: 'moto', f: 0, side: -3.2 },
  { key: 'retaguarda2', min: 5, kind: 'car', f: -21, side: 0 },
  { key: 'guia2', min: 7, kind: 'car', f: 23, side: 0 },
  { key: 'moto3', min: 8, kind: 'moto', f: -18, side: 3.2 },
  { key: 'moto4', min: 8, kind: 'moto', f: -18, side: -3.2 },
  { key: 'retaguarda3', min: 9, kind: 'car', f: -30, side: 0 },
  { key: 'retaguarda4', min: 11, kind: 'car', f: -39, side: 0 },
];
export const HELI_ESCORT = [6, 9];                          // patentes que ganham o 1º e o 2º helicóptero
export function createConvoy({ scene, player, api }) {
  let on = true;
  const cars = [], motos = [], guards = [], jets = [], helis = [], trail = [], slots = new Map();
  let meet = null;                                   // ponto onde o comboio está esperando
  const wanted = () => (on ? SLOTS.filter((s) => api.rank() >= s.min) : []);
  const dismiss = () => { for (const g of guards.splice(0)) scene.remove(g); };
  const clear = () => { for (const c of [...cars, ...motos]) scene.remove(c.mesh); cars.length = motos.length = 0; slots.clear(); dismiss(); trail.length = 0; meet = null; };
  function unit(x, z, h, kind, style = 'colosso') {
    const c = new Vehicle(scene, kind, x, z, h, '#0b0c0e', style);
    if (c.rider) c.rider.visible = true;
    c.mesh.rotation.y = h; (kind === 'moto' ? motos : cars).push(c);
    return c;
  }
  // ponto `dist` metros atrás do chefe, pelo caminho que ele fez, e para onde esse trecho aponta
  function behind(lead, dist) {
    let left = dist, from = lead.pos, h = lead.h;
    for (const p of trail) {
      const d = Math.hypot(p.x - from.x, p.z - from.z);
      if (d < 0.05) continue;
      h = Math.atan2(from.x - p.x, from.z - p.z);
      if (d >= left) return { x: from.x + ((p.x - from.x) * left) / d, z: from.z + ((p.z - from.z) * left) / d, h };
      left -= d; from = p;
    }
    return { x: from.x - Math.sin(h) * left, z: from.z - Math.cos(h) * left, h };
  }
  function follow(dt, lead) {
    const last = trail[0];                           // migalhas por onde o chefe passou (só andando para a frente)
    if (lead.v > 0.5 && (!last || Math.hypot(lead.pos.x - last.x, lead.pos.z - last.z) > 2)) { trail.unshift({ x: lead.pos.x, z: lead.pos.z }); if (trail.length > 60) trail.pop(); }
    const fx = Math.sin(lead.h), fz = Math.cos(lead.h), placed = [lead];
    for (const s of wanted()) {
      const t = s.f < -2 ? behind(lead, -s.f) : { x: lead.pos.x + fx * s.f + fz * s.side, z: lead.pos.z + fz * s.f - fx * s.side, h: lead.h };
      if (s.f < -2 && s.side) { t.x += Math.cos(t.h) * s.side; t.z -= Math.sin(t.h) * s.side; }
      let c = slots.get(s.key);
      if (!c || (!cars.includes(c) && !motos.includes(c))) slots.set(s.key, (c = unit(t.x, t.z, t.h, s.kind)));
      if (Math.hypot(t.x - c.pos.x, t.z - c.pos.z) > 60) { c.pos.x = t.x; c.pos.z = t.z; c.h = t.h; }
      const ease = 1 - Math.exp(-dt * 5);
      c.pos.x += Math.sin(t.h) * lead.v * dt; c.pos.z += Math.cos(t.h) * lead.v * dt;   // anda junto, sem ficar para trás
      c.pos.x += (t.x - c.pos.x) * ease; c.pos.z += (t.z - c.pos.z) * ease; c.v = lead.v;
      for (const o of placed) {                                                        // ninguém entra dentro de ninguém
        const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, d = Math.hypot(dx, dz), min = s.kind === 'moto' || o.kind === 'moto' ? 2.6 : 5;
        if (d < min && d > 0.01) { c.pos.x += (dx / d) * (min - d); c.pos.z += (dz / d) * (min - d); }
      }
      collideCar(c.pos, c.h, s.kind === 'moto' ? 0.5 : 1.05);                          // não atravessa parede
      let turn = t.h - c.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));        // aponta para onde a estrada vai, sem rodopiar
      c.h += turn * Math.min(1, dt * 6);
      c.mesh.rotation.y = c.h;
      placed.push(c);
    }
  }
  // helicópteros de escolta voando por cima do comboio
  let clock = 0;
  function air(dt, lead) {
    clock += dt;
    const n = on && lead ? HELI_ESCORT.filter((r) => api.rank() >= r).length : 0;
    while (helis.length < n) { const h = buildHeli(); h.g.userData.inside.visible = false; h.g.visible = false; scene.add(h.g); helis.push(h); }
    helis.forEach((h, i) => {
      if (i >= n) { h.g.visible = false; return; }
      const a = clock * 0.25 + i * Math.PI;
      goalH.set(lead.pos.x + Math.sin(a) * 17, lead.pos.y + 19 + i * 4, lead.pos.z + Math.cos(a) * 17);
      if (!h.g.visible || h.g.position.distanceTo(goalH) > 150) { h.g.position.copy(goalH); h.g.visible = true; }
      h.g.position.lerp(goalH, 1 - Math.exp(-dt * 1.5));
      h.g.rotation.y = lead.h;
      h.rotor.rotation.y += dt * 26; h.tail.rotation.x += dt * 40;
    });
  }
  const goalH = new THREE.Vector3();
  const offset = new THREE.Vector3(), goal = new THREE.Vector3();
  function wing(dt, jet) {
    const flying = !!jet && jet.alt > 3 && on && api.rank() >= 3;
    if (!flying) { for (const j of jets) j.visible = false; return; }
    while (jets.length < 2) { const j = dressJet(buildPlane('jato')); j.visible = false; j.userData.inside.visible = false; j.rotation.order = 'YXZ'; scene.add(j); jets.push(j); }
    jets.forEach((j, i) => {
      offset.set(i ? -15 : 15, -1, 3).applyQuaternion(jet.mesh.quaternion);
      goal.copy(jet.pos).add(offset); goal.y = Math.max(2, goal.y);
      if (!j.visible) { j.position.copy(goal); j.position.y += 14; j.visible = true; }
      j.position.lerp(goal, 1 - Math.exp(-dt * 3));
      j.quaternion.slerp(jet.mesh.quaternion, 1 - Math.exp(-dt * 4));
    });
  }

  return {
    get on() { return on; },
    toggle() { on = !on; if (!on) clear(); return on; },
    clear,
    cars,
    // o chefe assumiu um dos carros: ele sai da escolta
    take(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); for (const [k, v] of slots) if (v === c) slots.delete(k); },
    get count() { return { cars: cars.length, motos: motos.length, guards: guards.length, jets: jets.filter((j) => j.visible).length, helis: helis.filter((h) => h.g.visible).length }; },
    // comboio parado e pronto: o carro do chefe no meio; h é para onde ele aponta
    welcome(x, z, h) {
      clear();
      const list = wanted();
      if (!list.length) return 0;
      const fx = Math.sin(h), fz = Math.cos(h), sx = Math.cos(h), sz = -Math.sin(h);
      const place = (s) => [x + fx * s.f + sx * s.side, z + fz * s.f + sz * s.side];
      const guard = (px, pz, i) => {
        const g = makePerson('#0e0f12', '#0e0f12');
        g.userData.look = ['M08', 'M05', 'M12'][i % 3];
        g.position.set(px, 0, pz); g.rotation.y = Math.atan2(sx, sz); walk(g, 0); scene.add(g); guards.push(g);
      };
      unit(x, z, h, 'car', api.style());
      list.forEach((s, i) => {
        const [px, pz] = place(s);
        slots.set(s.key, unit(px, pz, h, s.kind));
        if (s.kind === 'car') { guard(px - sx * 2.4, pz - sz * 2.4, i); if (api.rank() >= 7) guard(px + sx * 2.4, pz + sz * 2.4, i + 1); }
      });
      meet = { x, z };
      return list.length + 1;
    },
    update(dt, pos) {
      const c = player.car;
      wing(dt, c?.kind === 'plane' ? c : null);
      air(dt, c && c.kind !== 'plane' && c.kind !== 'boat' ? c : null);
      if (c && c.kind !== 'plane' && c.kind !== 'boat') {
        if (meet) { dismiss(); meet = null; }                       // entraram nos carros
        if (wanted().length) follow(dt, c); else if (cars.length || motos.length) clear();
      } else {
        for (const e of [...cars, ...motos]) e.v = 0;
        trail.length = 0;
        const first = cars[0] || motos[0];
        const stray = meet ? Math.hypot(pos.x - meet.x, pos.z - meet.z) > 90 : first && Math.hypot(pos.x - first.pos.x, pos.z - first.pos.z) > 150;
        if (stray || (c && first)) clear();
      }
    },
  };
}
