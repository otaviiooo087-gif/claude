import { collideCar } from './actors.js';
// Escolta da Família: o carro do chefe no meio, batedor na frente, motos dos lados, carros atrás e jatos no ar.
import * as THREE from 'three';
import { Vehicle, makePerson, walk } from './actors.js';
import { buildPlane, dressJet } from './avioes.js';

// cada posição da formação: f = metros à frente (+) ou atrás (−) do chefe, side = lado, min = patente que libera
const SLOTS = [
  { key: 'guia', min: 2, kind: 'car', f: 12, side: 0 },
  { key: 'retaguarda', min: 3, kind: 'car', f: -15, side: 0 },
  { key: 'moto1', min: 4, kind: 'moto', f: -1, side: 3.1 },
  { key: 'moto2', min: 4, kind: 'moto', f: -1, side: -3.1 },
  { key: 'retaguarda2', min: 6, kind: 'car', f: -25, side: 0 },
  { key: 'moto3', min: 8, kind: 'moto', f: -8, side: 3.1 },
  { key: 'moto4', min: 8, kind: 'moto', f: -8, side: -3.1 },
  { key: 'retaguarda3', min: 10, kind: 'car', f: -35, side: 0 },
];
export function createConvoy({ scene, player, api }) {
  let on = true;
  const cars = [], motos = [], guards = [], jets = [], trail = [], slots = new Map();
  let meet = null;                                   // ponto onde o comboio está esperando
  const wanted = () => (on ? SLOTS.filter((s) => api.rank() >= s.min) : []);
  const dismiss = () => { for (const g of guards.splice(0)) scene.remove(g); };
  const clear = () => { for (const c of [...cars, ...motos]) scene.remove(c.mesh); cars.length = motos.length = 0; slots.clear(); dismiss(); trail.length = 0; meet = null; };
  let units = 0;
  function unit(x, z, h, kind, style = ['andino', 'colosso', 'brasao'][units++ % 3]) {
    const c = new Vehicle(scene, kind, x, z, h, '#0b0c0e', style);
    if (c.rider) c.rider.visible = true;
    c.mesh.rotation.y = h; (kind === 'moto' ? motos : cars).push(c);
    return c;
  }
  // ponto que fica `dist` metros ao longo de uma linha que começa no chefe
  function along(points, dist, fallback) {
    let left = dist, from = points[0];
    for (let i = 1; i < points.length; i++) {
      const p = points[i], d = Math.hypot(p.x - from.x, p.z - from.z);
      if (d >= left && d > 0) return { x: from.x + ((p.x - from.x) * left) / d, z: from.z + ((p.z - from.z) * left) / d };
      left -= d; from = p;
    }
    return { x: from.x + Math.sin(fallback) * left, z: from.z + Math.cos(fallback) * left };
  }
  function follow(dt, lead) {
    const last = trail[0];                           // migalhas por onde o chefe passou
    if (!last || Math.hypot(lead.pos.x - last.x, lead.pos.z - last.z) > 2) { trail.unshift({ x: lead.pos.x, z: lead.pos.z }); if (trail.length > 50) trail.pop(); }
    const behind = [lead.pos, ...trail], route = api.route(), ahead = [lead.pos, ...route.filter((p) => Math.hypot(p.x - lead.pos.x, p.z - lead.pos.z) > 4)];
    for (const s of wanted()) {
      const point = s.f > 0 ? along(ahead, s.f, lead.h) : s.f < -2 ? along(behind, -s.f, lead.h + Math.PI) : { x: lead.pos.x + Math.sin(lead.h) * s.f, z: lead.pos.z + Math.cos(lead.h) * s.f };
      const to = { x: point.x + Math.cos(lead.h) * s.side, z: point.z - Math.sin(lead.h) * s.side };
      let c = slots.get(s.key);
      if (!c) slots.set(s.key, (c = unit(to.x, to.z, lead.h, s.kind)));
      const dx = to.x - c.pos.x, dz = to.z - c.pos.z, gap = Math.hypot(dx, dz);
      if (gap > 80) { c.pos.x = to.x; c.pos.z = to.z; continue; }
      const ease = 1 - Math.exp(-dt * (s.side ? 7 : 4));
      c.pos.x += Math.sin(lead.h) * lead.v * dt; c.pos.z += Math.cos(lead.h) * lead.v * dt;   // anda junto, sem ficar para trás
      c.pos.x += dx * ease; c.pos.z += dz * ease; c.v = lead.v;
      collideCar(c.pos, c.h);                                                       // não atravessa parede
      const face = gap > 2.5 ? Math.atan2(dx, dz) : lead.h;
      let turn = face - c.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      c.h += turn * Math.min(1, dt * 6);
      c.mesh.rotation.y = c.h;
    }
  }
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
    get count() { return { cars: cars.length, motos: motos.length, guards: guards.length, jets: jets.filter((j) => j.visible).length }; },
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
        if (s.kind === 'car') guard(px - sx * 2.2, pz - sz * 2.2, i);
      });
      meet = { x, z };
      return list.length + 1;
    },
    update(dt, pos) {
      const c = player.car;
      wing(dt, c?.kind === 'plane' ? c : null);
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
