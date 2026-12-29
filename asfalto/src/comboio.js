import { collideCar } from './actors.js';
// Escolta da Família: o carro do chefe no meio, batedor na frente, motos dos lados, carros atrás e jatos no ar.
import * as THREE from 'three';
import { Vehicle, makePerson, walk } from './actors.js';
import { roads, solids } from './world.js';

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
export function createConvoy({ scene, player, api }) {
  let on = true;
  const cars = [], motos = [], guards = [], trail = [], slots = new Map();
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
  // ponto `dist` metros atrás do chefe, medido pelo caminho que ele fez
  function behind(lead, dist) {
    let left = Math.max(0, dist), from = lead.pos, h = lead.h;
    for (const p of trail) {
      const d = Math.hypot(p.x - from.x, p.z - from.z);
      if (d < 0.05) continue;
      h = Math.atan2(from.x - p.x, from.z - p.z);
      if (d >= left) return { x: from.x + ((p.x - from.x) * left) / d, z: from.z + ((p.z - from.z) * left) / d, h };
      left -= d; from = p;
    }
    return { x: from.x - Math.sin(h) * left, z: from.z - Math.cos(h) * left, h };
  }
  function record(lead) {
    const fx = Math.sin(lead.h), fz = Math.cos(lead.h);
    // de ré, o rastro à frente do chefe deixa de valer
    if (lead.v < -0.3) while (trail.length && (trail[0].x - lead.pos.x) * fx + (trail[0].z - lead.pos.z) * fz > 0) trail.shift();
    const last = trail[0];
    if (lead.v > 0.3 && (!last || Math.hypot(lead.pos.x - last.x, lead.pos.z - last.z) > 0.8)) { trail.unshift({ x: lead.pos.x, z: lead.pos.z }); if (trail.length > 180) trail.pop(); }
  }
  const onRoad = (x, z) => roads.some((r) => Math.abs(x - r.x) < r.w / 2 - 1 && Math.abs(z - r.z) < r.d / 2 - 1);
  const blocked = (x, z) => solids.some((b) => x > b.x0 - 1.2 && x < b.x1 + 1.2 && z > b.z0 - 1.2 && z < b.z1 + 1.2);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // encosta o carro no alvo sem teleporte; o bico aponta para onde ele está indo de verdade
  function drive(dt, c, x, z, h, speed) {
    const dx = x - c.pos.x, dz = z - c.pos.z, d = Math.hypot(dx, dz);
    if (d > 70) { c.pos.x = x; c.pos.z = z; c.h = h; c.v = speed; c.mesh.rotation.y = h; return; }
    const max = (Math.abs(speed) + 12) * dt, k = d > max ? max / d : 1;
    c.pos.x += dx * k; c.pos.z += dz * k; c.v = speed;
    const moving = d * k > 0.03 && speed >= -0.3;
    const way = Math.atan2(dx, dz), aim = moving && d > 0.6 && Math.cos(way - h) > 0.5 ? way : h;   // nunca vira de costas
    c.h += wrap(aim - c.h) * Math.min(1, dt * (moving ? 7 : 3));
  }
  // batedor: dirige sozinho, escolhendo a rua à frente como um carro de verdade
  function scout(dt, c, lead, ahead) {
    const fx = Math.sin(lead.h), fz = Math.cos(lead.h);
    const aimX = lead.pos.x + fx * (ahead + 9), aimZ = lead.pos.z + fz * (ahead + 9);
    const forward = (c.pos.x - lead.pos.x) * fx + (c.pos.z - lead.pos.z) * fz;
    const gap = ahead - forward;                                     // quanto falta para a posição
    const want = Math.atan2(aimX - c.pos.x, aimZ - c.pos.z);
    let best = want, score = Infinity;
    for (const off of [0, 0.15, -0.15, 0.35, -0.35, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35]) {
      const a = want + off, sx = Math.sin(a), sz = Math.cos(a);
      let value = Math.abs(off) + Math.abs(wrap(a - c.h)) * 0.35;
      for (const [d, w] of [[5, 6], [11, 3]]) {
        const x = c.pos.x + sx * d, z = c.pos.z + sz * d;
        if (blocked(x, z)) value += w; else if (!onRoad(x, z) && onRoad(lead.pos.x, lead.pos.z)) value += w * 0.25;
      }
      if (value < score) { score = value; best = a; }
    }
    const speed = Math.max(0, lead.v + Math.max(-8, Math.min(9, gap * 0.9)));
    c.h += Math.max(-1.9 * dt, Math.min(1.9 * dt, wrap(best - c.h))) * Math.min(1, 0.3 + speed / 8);
    c.pos.x += Math.sin(c.h) * speed * dt; c.pos.z += Math.cos(c.h) * speed * dt; c.v = speed;
  }
  function follow(dt, lead) {
    record(lead);
    const placed = [lead];
    for (const s of wanted()) {
      let c = slots.get(s.key);
      if (!c || (!cars.includes(c) && !motos.includes(c))) {
        const t = behind(lead, Math.abs(s.f) + 4);
        slots.set(s.key, (c = unit(t.x, t.z, t.h, s.kind)));
        c.off = -(Math.abs(s.f) + 4);
      }
      if (s.f > 2) {
        const fx = Math.sin(lead.h), fz = Math.cos(lead.h), dx = c.pos.x - lead.pos.x, dz = c.pos.z - lead.pos.z;
        const forward = dx * fx + dz * fz, aside = Math.abs(dx * fz - dz * fx);
        // o chefe virou a esquina: o batedor volta para a fila e ultrapassa de novo
        if (c.off === undefined && lead.v > 2 && (forward < 4 || aside > 16 || forward > s.f + 25)) c.off = -10;
        if (c.off === undefined) scout(dt, c, lead, s.f);
        else {
          c.off = Math.min(s.f, c.off + dt * (lead.v > 2 ? 8 : 4));
          const t = c.off < 0 ? behind(lead, -c.off) : { x: lead.pos.x + fx * c.off, z: lead.pos.z + fz * c.off, h: lead.h };
          const lane = Math.max(0, Math.min(1, (c.off + 15) / 6, (s.f - c.off) / 5)) * 3.4;   // passa pela esquerda
          drive(dt, c, t.x + Math.cos(t.h) * lane, t.z - Math.sin(t.h) * lane, t.h, lead.v);
          if (c.off >= s.f) c.off = undefined;
        }
      } else {
        // quem vem atrás segue exatamente o rastro do chefe; motos um pouco abertas
        const dist = Math.max(0.01, -s.f), t = behind(lead, dist), far = behind(lead, dist + 2), near = behind(lead, Math.max(0, dist - 2));
        const h = dist > 2 ? Math.atan2(near.x - far.x, near.z - far.z) : lead.h;
        drive(dt, c, t.x + Math.cos(h) * s.side, t.z - Math.sin(h) * s.side, h, lead.v);
      }
      for (const o of placed) {                                                        // ninguém entra dentro de ninguém
        const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, fx = Math.sin(o.h), fz = Math.cos(o.h);
        const along = dx * fx + dz * fz, across = dx * fz - dz * fx, slim = s.kind === 'moto' || o.kind === 'moto';
        const long = slim ? 2.6 : 5.2, wide = slim ? 1.5 : 2.5;
        if (Math.abs(along) >= long || Math.abs(across) >= wide) continue;
        if (wide - Math.abs(across) < long - Math.abs(along)) { const push = (wide - Math.abs(across)) * (across < 0 ? -1 : 1); c.pos.x += fz * push; c.pos.z -= fx * push; }
        else { const push = (long - Math.abs(along)) * (along > 0 ? 1 : -1); c.pos.x += fx * push; c.pos.z += fz * push; }
      }
      collideCar(c.pos, c.h, s.kind === 'moto' ? 0.5 : 1.05);                          // não atravessa parede
      c.mesh.rotation.y = c.h;
      placed.push(c);
    }
  }
  return {
    get on() { return on; },
    toggle() { on = !on; if (!on) clear(); return on; },
    clear,
    cars,
    // o chefe assumiu um dos carros: ele sai da escolta
    take(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); for (const [k, v] of slots) if (v === c) slots.delete(k); },
    get count() { return { cars: cars.length, motos: motos.length, guards: guards.length }; },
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
