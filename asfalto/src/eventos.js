// Acontecimentos que surgem sozinhos pela cidade, mais o foguetório.
import * as THREE from 'three';
import { ground } from './terrain.js';

export function createEvents({ scene, player, say, api }) {
  let next = 70, live = null;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: '#46ffb0', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  beam.visible = false; scene.add(beam);
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: 0.8, roughness: 0.3 });
  const bag = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.28), new THREE.MeshStandardMaterial({ color: '#2a1d12', roughness: 0.5 }));
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 16, Math.PI), gold); grip.position.y = 0.29;
  bag.add(shell, grip); bag.visible = false; scene.add(bag);

  // ---------- foguetório ----------
  const N = 600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false; sparks.visible = false; scene.add(sparks);
  let show = 0, salvo = 0, cursor = 0;
  const hue = new THREE.Color();
  function burst() {
    const at = player.mesh.position, x = at.x + Math.sin(player.h) * 45 + (Math.random() - 0.5) * 40, z = at.z + Math.cos(player.h) * 45 + (Math.random() - 0.5) * 40, y = 16 + Math.random() * 12;
    hue.setHSL(Math.random(), 0.9, 0.6);
    for (let k = 0; k < 100; k++) {
      const i = cursor = (cursor + 1) % N, a = Math.random() * 6.283, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), s = 7 + Math.random() * 4;
      pos.set([x, y, z], i * 3); vel.set([Math.cos(a) * r * s, u * s, Math.sin(a) * r * s], i * 3); col.set([hue.r, hue.g, hue.b], i * 3); life[i] = 1.6 + Math.random() * 0.6;
    }
    api.boom();
  }
  function fireworks(dt) {
    if (show > 0) { show -= dt; if ((salvo -= dt) <= 0) { burst(); salvo = 0.45 + Math.random() * 0.5; } }
    let any = false;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue;
      any = true; life[i] -= dt; vel[i * 3 + 1] -= 6 * dt;
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3 + k] *= Math.exp(-dt * 1.1); }
      if (life[i] <= 0) pos[i * 3 + 1] = -100;
    }
    sparks.visible = any;
    if (any) geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  }

  // ---------- acontecimentos ----------
  // um ponto de rua a uns 40–120 m do jogador
  function spot() {
    const p = player.mesh.position;
    const list = api.nodes().filter((n) => { const d = Math.hypot(n.x - p.x, n.z - p.z); return d > 30 && d < 130; });
    return list.length ? list[Math.floor(Math.random() * list.length)] : { x: p.x + 40, z: p.z };
  }
  const mark = (at) => { beam.position.set(at.x, 15, at.z); beam.visible = true; };
  const KINDS = {
    maleta() {
      const at = spot(); bag.position.set(at.x, ground(at.x, at.z) + 0.5, at.z); bag.visible = true; mark(at);
      say('Alguém largou uma maleta perto daqui. Siga a luz verde', 4);
      return { title: 'Maleta esquecida na rua', at, time: 90, done: () => Math.hypot(player.mesh.position.x - at.x, player.mesh.position.z - at.z) < 2.5,
        win() { const v = 800 + Math.floor(Math.random() * 25) * 100; api.pay(v); say(`A maleta tinha R$ ${v}`, 3); } };
    },
    socorro() {
      const at = spot(); mark(at);
      say('Um morador está com o carro enguiçado e pede ajuda', 4);
      let held = 0;
      return { title: 'Ajude o morador: fique 3 s ao lado dele', at, time: 100,
        done: (dt) => { held = Math.hypot(player.mesh.position.x - at.x, player.mesh.position.z - at.z) < 4 ? held + dt : 0; return held > 3; },
        win() { api.pay(350); api.gain(60); say('“Valeu demais!” R$ 350 e a rua passou a te respeitar mais', 4); } };
    },
    emboscada() {
      const p = player.mesh.position, men = api.spawnFoes(p.x + 14, p.z + 10, 3 + Math.floor(Math.random() * 2));
      say('Emboscada! Rivais apareceram', 3);
      return { title: 'Derrube os rivais', at: null, time: 80, done: () => men.every((m) => m.dead),
        win() { api.pay(1500); api.gain(120); say('Rivais fora de combate: R$ 1500', 3); } };
    },
    festa() {
      show = 14; salvo = 0;
      say('Tem festa na área: olha o céu!', 3);
      return null;
    },
  };
  function start(kind) { live = KINDS[kind](); if (live) live.kind = kind; }

  return {
    start, fireworks: (s = 14) => { show = s; salvo = 0; },
    get live() { return live; },
    clear() { live = null; beam.visible = bag.visible = false; next = 70; },
    update(dt) {
      fireworks(dt);
      bag.rotation.y += dt;
      if (!live) {
        if (api.calm() && (next -= dt) <= 0) {
          next = 120 + Math.random() * 90;
          const list = ['maleta', 'socorro', 'festa', ...(api.respect() >= 200 ? ['emboscada'] : [])];
          start(list[Math.floor(Math.random() * list.length)]);
        }
        return '';
      }
      live.time -= dt;
      const won = live.done(dt);
      if (won) live.win();
      else if (live.time <= 0) say('A chance passou', 2);
      if (won || live.time <= 0) { live = null; beam.visible = bag.visible = false; return ''; }
      const p = player.mesh.position;
      return `${live.title}${live.at ? ` · ${Math.round(Math.hypot(p.x - live.at.x, p.z - live.at.z))} m` : ''} · ${Math.ceil(live.time)} s`;
    },
  };
}
