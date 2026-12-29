// Batidas, atropelamentos, lombadas, fumaça e nocaute.
import * as THREE from 'three';
import { collide, walk } from './actors.js';
import { ground } from './terrain.js';

// cada veículo vira dois ou três círculos ao longo do comprimento
const SHAPE = { car: [[1.25, -1.25], 1.05], taxi: [[1.25, -1.25], 1.05], police: [[1.25, -1.25], 1.1], bus: [[3.1, 0, -3.1], 1.45], moto: [[0.55, -0.55], 0.5], boat: [[1.6, -1.2], 1.2] };
function circles(c) {
  const [offs, r] = SHAPE[c.kind] || SHAPE.car, fx = Math.sin(c.h), fz = Math.cos(c.h);
  return offs.map((o) => ({ x: c.pos.x + fx * o, z: c.pos.z + fz * o, r }));
}
function overlap(list, x, z, r) {
  let best = null;
  for (const k of list) {
    const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz), deep = r + k.r - d;
    if (deep > 0 && d > 1e-4 && (!best || deep > best.deep)) best = { deep, nx: dx / d, nz: dz / d };
  }
  return best;
}

export function createImpacts({ scene, player, people, bumps, road, say, crash, thud, hurt, addWanted, wanted, onThrown }) {
  let shake = 0, koTime = 0, koDone = null, down = 0;
  const puffs = Array.from({ length: 40 }, () => {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color: '#8d8f91', transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false; scene.add(s);
    return { s, t: 0 };
  });
  let puff = 0, smoke = 0;

  // carro do jogador contra os outros
  function carHits(c, others) {
    for (const o of others) {
      if (o === c || Math.abs(o.pos.x - c.pos.x) > 10 || Math.abs(o.pos.z - c.pos.z) > 10) continue;
      let hit = null;
      const theirs = circles(o);
      for (const k of circles(c)) { const h = overlap(theirs, k.x, k.z, k.r); if (h && (!hit || h.deep > hit.deep)) hit = h; }
      if (!hit) continue;
      const { nx, nz, deep } = hit, share = o.kind === 'bus' ? 0.15 : c.kind === 'moto' ? 0.2 : 0.55;
      c.pos.x += nx * deep * (1 - share); c.pos.z += nz * deep * (1 - share);
      o.pos.x -= nx * deep * share; o.pos.z -= nz * deep * share;
      const closing = -((Math.sin(c.h) * c.v - Math.sin(o.h) * (o.v || 0)) * nx + (Math.cos(c.h) * c.v - Math.cos(o.h) * (o.v || 0)) * nz);
      if (closing < 3) continue;
      o.kx = (o.kx || 0) - nx * closing * share; o.kz = (o.kz || 0) - nz * closing * share;
      o.spin = (Math.sin(c.h) * nz - Math.cos(c.h) * nx) * closing * 0.09;
      o.stun = 3; o.v = 0;
      c.v *= 0.4;
      c.damage = (c.damage || 0) + closing; o.damage = (o.damage || 0) + closing;
      crash(Math.min(1, closing / 22)); shake = Math.min(0.9, closing * 0.035);
      if (closing > 9) { say('Batida!', 0.8); hurt((closing - 9) * 1.8); }
      if ((closing > 16 || o.kind === 'police') && !wanted()) addWanted(1);
      if (c.kind === 'moto' && closing > 13) { onThrown(); knock(1.8); hurt(closing * 2.5); return; }
    }
  }

  // batida em parede
  function wallHit(c, speed) {
    if (speed < 7) return;
    c.damage = (c.damage || 0) + speed; crash(Math.min(1, speed / 25)); shake = Math.min(0.9, speed * 0.03);
    if (speed > 14) { say('Batida!', 0.8); hurt((speed - 14) * 1.8); }
    if (c.kind === 'moto' && speed > 16) { onThrown(); knock(1.8); hurt(speed * 2); }
  }

  // lombada: o carro pula, mergulha o bico e sacode a câmera
  function bumpRide(dt, c) {
    const on = bumps.some((b) => Math.abs(c.pos.x - b.x) < 0.9 && Math.abs(c.pos.z - b.z) < road / 2);
    const speed = Math.abs(c.v);
    if (on && !c.onBump && speed > 2) {
      c.vy = Math.min(5, 0.6 + speed * 0.2);
      shake = Math.min(0.7, speed * 0.022); thud(Math.min(1, speed / 15));
      if (speed > 9) { c.v *= 0.55; say('Lombada!', 0.7); }
    }
    c.onBump = on;
    c.hop = (c.hop || 0) + (c.vy || 0) * dt;
    c.vy = c.hop > 0 ? (c.vy || 0) - 17 * dt : c.vy || 0;
    if (c.hop < 0) { c.hop = 0; if (c.vy < -2) { shake = Math.max(shake, 0.25); thud(0.5); } c.vy = c.vy < -1.5 ? -c.vy * 0.3 : 0; }
    c.mesh.rotation.order = 'YXZ';
    c.mesh.rotation.x = -(c.vy || 0) * 0.05 * Math.sign(c.v || 1);
    return c.hop;
  }

  // jogador a pé: não atravessa carro nem gente, e é derrubado por quem vem embalado
  function walkerHits(vehicles) {
    const p = player.mesh.position;
    for (const o of vehicles) {
      if (Math.abs(o.pos.x - p.x) > 8 || Math.abs(o.pos.z - p.z) > 8) continue;
      const hit = overlap(circles(o), p.x, p.z, 0.4);
      if (!hit) continue;
      p.x += hit.nx * hit.deep; p.z += hit.nz * hit.deep;
      const speed = Math.abs(o.v || 0), toward = Math.sin(o.h) * o.v * hit.nx + Math.cos(o.h) * o.v * hit.nz;
      if (speed > 3 && toward > 1.5 && !down) {
        crash(Math.min(1, speed / 18)); shake = 0.6; knock(1.6);
        p.x += hit.nx * 1.4; p.z += hit.nz * 1.4; collide(p, 0.4);
        o.v = 0; o.stun = 2;
        say('Você foi atropelado!', 1.5); hurt(speed > 17 ? 130 : speed * 3.2);
      }
    }
    for (const q of people) {
      const m = q.mesh, dx = p.x - m.position.x, dz = p.z - m.position.z, d = Math.hypot(dx, dz);
      if (q.dead || q.down > 0 || d >= 0.75 || d < 1e-4) continue;
      const push = (0.75 - d) / 2;
      p.x += (dx / d) * push; p.z += (dz / d) * push;
      m.position.x -= (dx / d) * push; m.position.z -= (dz / d) * push;
    }
  }

  // pedestre atingido: voa e cai
  function launch(q, c) {
    const speed = Math.abs(c.v), dir = Math.sign(c.v);
    q.fly = { vx: Math.sin(c.h) * c.v * 0.75, vz: Math.cos(c.h) * c.v * 0.75, vy: 2 + speed * 0.14, y: 0.3, dir };
    q.down = 6; q.mesh.rotation.x = -Math.PI / 2; walk(q.mesh, 0);
    crash(Math.min(0.7, speed / 30)); shake = Math.min(0.5, speed * 0.02);
  }
  function flying(dt, q) {
    const f = q.fly, m = q.mesh;
    if (!f) return;
    m.position.x += f.vx * dt; m.position.z += f.vz * dt; collide(m.position, 0.4);
    f.y += f.vy * dt; f.vy -= 15 * dt;
    m.position.y = ground(m.position.x, m.position.z) + Math.max(0.25, f.y);
    m.rotation.z += f.y > 0.25 ? dt * 7 : 0;
    if (f.y <= 0.25) { q.fly = null; m.rotation.z = 0; }
  }

  function knock(seconds) { down = Math.max(down, seconds); }
  function ko(done) { if (koTime > 0) return; koTime = 3.4; koDone = done; shake = 0.5; }

  // chamado todo quadro; devolve true enquanto o jogador não pode se mexer
  function update(dt, vehicles) {
    for (const o of vehicles) {
      if (o.kx || o.kz || o.spin) {
        o.pos.x += (o.kx || 0) * dt; o.pos.z += (o.kz || 0) * dt; o.h += (o.spin || 0) * dt;
        const k = Math.exp(-dt * 3.2);
        o.kx *= k; o.kz *= k; o.spin = (o.spin || 0) * k;
        collide(o.pos, o.spec.r);
        o.mesh.rotation.y = o.h;
        if (Math.abs(o.kx) + Math.abs(o.kz) + Math.abs(o.spin) < 0.05) o.kx = o.kz = o.spin = 0;
      }
    }
    smoke -= dt;
    if (smoke <= 0) {
      smoke = 0.12;
      for (const o of vehicles)
        if ((o.damage || 0) > 35 && o.pos.distanceTo(player.mesh.position) < 60) {
          const u = puffs[puff++ % puffs.length];
          u.t = 1.4; u.s.visible = true;
          u.s.position.set(o.pos.x + Math.sin(o.h) * 1.8, o.pos.y + 1.1, o.pos.z + Math.cos(o.h) * 1.8);
          u.s.material.color.set(o.damage > 70 ? '#2e2f31' : '#9a9c9e');
        }
    }
    for (const u of puffs) {
      if (u.t <= 0) continue;
      u.t -= dt; u.s.position.y += dt * 1.3; u.s.position.x += dt * 0.3;
      u.s.scale.setScalar(1 + (1.4 - u.t) * 2.2);
      u.s.material.opacity = Math.max(0, u.t * 0.38);
      u.s.visible = u.t > 0;
    }
    shake *= Math.exp(-dt * 4.5);
    const m = player.mesh;
    if (koTime > 0) {
      koTime -= dt; m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2;
      if (koTime <= 0) { m.rotation.x = 0; down = 0; const done = koDone; koDone = null; done?.(); }
      return true;
    }
    if (down > 0) {
      down = Math.max(0, down - dt); m.rotation.order = 'YXZ'; m.rotation.x = down ? -Math.PI / 2 : 0;
      return down > 0;
    }
    return false;
  }

  return {
    carHits, wallHit, bumpRide, walkerHits, launch, flying, knock, ko, update,
    get shake() { return shake; },
    kick(n) { shake = Math.max(shake, n); },
    get out() { return koTime > 0; },
    get fallen() { return koTime > 0 || down > 0; },
    reset() { koTime = down = shake = 0; koDone = null; player.mesh.rotation.x = 0; },
  };
}
