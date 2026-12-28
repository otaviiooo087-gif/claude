// Escolta da Família: carros pretos seguindo o chefe, jatos voando ao lado e o comboio que espera no desembarque.
import * as THREE from 'three';
import { Vehicle, makePerson, walk } from './actors.js';
import { buildPlane } from './avioes.js';

const SPACING = 9;                                   // metros entre um carro e outro
export function createConvoy({ scene, player, api }) {
  let on = true;
  const cars = [], guards = [], jets = [], trail = [];
  let meet = null;                                   // ponto onde o comboio está esperando
  const size = () => (!on || api.rank() < 2 ? 0 : api.rank() >= 10 ? 5 : api.rank() >= 7 ? 4 : api.rank() >= 4 ? 3 : api.rank() - 1);
  const clear = () => { for (const c of cars.splice(0)) scene.remove(c.mesh); dismiss(); trail.length = 0; meet = null; };
  const dismiss = () => { for (const g of guards.splice(0)) scene.remove(g); };
  function car(x, z, h, style = 'suv') {
    const c = new Vehicle(scene, 'car', x, z, h, '#0b0c0e', style);
    if (c.rider) c.rider.visible = true;               // motorista ao volante
    c.mesh.rotation.y = h; cars.push(c);
    return c;
  }
  function follow(dt, lead) {
    // migalhas por onde o carro do chefe passou
    const last = trail[0];
    if (!last || Math.hypot(lead.pos.x - last.x, lead.pos.z - last.z) > 2) { trail.unshift({ x: lead.pos.x, z: lead.pos.z }); if (trail.length > 40) trail.pop(); }
    while (cars.length < size()) {
      const k = cars.length + 1, back = SPACING * k + 7;
      car(lead.pos.x - Math.sin(lead.h) * back, lead.pos.z - Math.cos(lead.h) * back, lead.h);
    }
    cars.forEach((c, i) => {
      // o ponto do rastro que fica (i + 1) * SPACING metros atrás
      let left = SPACING * (i + 1) + 7, from = lead.pos, to = null;
      for (const p of trail) { const d = Math.hypot(p.x - from.x, p.z - from.z); if (d >= left) { to = { x: from.x + ((p.x - from.x) * left) / d, z: from.z + ((p.z - from.z) * left) / d }; break; } left -= d; from = p; }
      to ||= { x: lead.pos.x - Math.sin(lead.h) * (SPACING * (i + 1) + 7), z: lead.pos.z - Math.cos(lead.h) * (SPACING * (i + 1) + 7) };
      const dx = to.x - c.pos.x, dz = to.z - c.pos.z, gap = Math.hypot(dx, dz);
      if (gap > 120) { c.pos.x = to.x; c.pos.z = to.z; return; }
      if (gap < 0.4) { c.v = 0; return; }
      const want = Math.min(Math.abs(lead.v) + gap * 1.6, 75);
      c.v += THREE.MathUtils.clamp(want - c.v, -40 * dt, 18 * dt);
      const step = Math.min(gap, c.v * dt);
      let turn = Math.atan2(dx, dz) - c.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      if (gap > 1) c.h += turn * Math.min(1, dt * 6);
      c.pos.x += (dx / gap) * step; c.pos.z += (dz / gap) * step;
      c.mesh.rotation.y = c.h;
    });
  }
  const offset = new THREE.Vector3(), goal = new THREE.Vector3();
  function wing(dt, jet) {
    const flying = !!jet && jet.alt > 3 && on && api.rank() >= 3;
    if (!flying) { for (const j of jets) j.visible = false; return; }
    while (jets.length < 2) { const j = buildPlane('jato'); j.visible = false; j.userData.inside.visible = false; j.rotation.order = 'YXZ'; scene.add(j); jets.push(j); }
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
    take(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); },
    get count() { return { cars: cars.length, guards: guards.length, jets: jets.filter((j) => j.visible).length }; },
    // comboio parado, pronto, com seguranças ao lado; h é para onde os carros apontam
    welcome(x, z, h) {
      clear();
      const n = size();
      if (!n) return 0;
      const fx = Math.sin(h), fz = Math.cos(h), sx = Math.cos(h), sz = -Math.sin(h);
      for (let k = 0; k < n; k++) {
        const c = car(x + fx * (5 - k * SPACING), z + fz * (5 - k * SPACING), h, k ? 'suv' : api.style());
        const g = makePerson('#0e0f12', '#0e0f12');
        g.userData.look = ['M08', 'M05', 'M12'][k % 3];
        g.position.set(c.pos.x - sx * 2.1, 0, c.pos.z - sz * 2.1); g.rotation.y = Math.atan2(sx, sz); walk(g, 0);
        scene.add(g); guards.push(g);
      }
      meet = { x, z };
      return n;
    },
    update(dt, pos) {
      const c = player.car;
      wing(dt, c?.kind === 'plane' ? c : null);
      if (c && c.kind !== 'plane' && c.kind !== 'boat') {
        if (meet) { dismiss(); meet = null; }                       // entraram nos carros
        if (size()) follow(dt, c); else if (cars.length) clear();
      } else {
        for (const e of cars) e.v = 0;
        trail.length = 0;
        const stray = meet ? Math.hypot(pos.x - meet.x, pos.z - meet.z) > 90 : cars.length && Math.hypot(pos.x - cars[0].pos.x, pos.z - cars[0].pos.z) > 150;
        if (stray || (c && cars.length)) clear();
      }
    },
  };
}
