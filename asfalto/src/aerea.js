// Cobertura aérea da Família: helicópteros com homens armados nas portas e caças de escolta com mísseis (fictício, arcade).
import * as THREE from 'three';
import { makePerson } from './actors.js';
import { buildHeli } from './helicoptero.js';
import { buildPlane, dressJet } from './avioes.js';
import { buildGun } from './armas.js';

export const heliCount = (rank) => (rank >= 10 ? 4 : rank >= 9 ? 3 : rank >= 8 ? 2 : rank >= 6 ? 1 : 0);
export const jetCount = (rank) => (rank >= 8 ? 4 : rank >= 3 ? 2 : 0);
const MISSILE_RANK = 8;                                   // helicópteros ganham mísseis
const SHOUTS = ['Atirador: "Contato lá embaixo! Fogo!"', 'Piloto: "Ninguém encosta no chefe!"', 'Atirador: "Peguei eles, pode passar!"', 'Piloto: "Cobertura em cima, chefe!"'];

export function createAirCover({ scene, say, rank, fight, shot }) {
  const helis = [], jets = [], flying = [], booms = [];
  const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.7, ...o });
  const tube = new THREE.CylinderGeometry(0.11, 0.11, 1.5, 10).rotateX(Math.PI / 2), tip = new THREE.ConeGeometry(0.11, 0.3, 10).rotateX(Math.PI / 2).translate(0, 0, 0.9);
  const grey = std('#b9bec6'), red = std('#c1121f'), fire = new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.9 });
  function missile(parent, x, y, z) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(tube, grey), new THREE.Mesh(tip, red));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function makeHeli(i) {
    const h = buildHeli();
    h.g.userData.inside.visible = false; h.g.visible = false; scene.add(h.g);
    // um atirador sentado em cada porta, pernas para fora, fuzil na mão
    h.gunners = [1, -1].map((side) => {
      const g = makePerson('#0e0f12', '#15161a');
      g.userData.look = (i + side) % 2 ? 'M08' : 'M05'; g.userData.sit = g.userData.nested = g.userData.armed = true;
      const gun = buildGun(3); gun.rotation.x = Math.PI / 2; gun.position.set(0, -0.36, 0.03); g.userData.elbows[1].add(gun); g.userData.gun = gun; g.userData.weapon = 3;
      g.userData.legs.forEach((l, k) => { l.rotation.x = -1.4; g.userData.knees[k].rotation.x = 1.4; });
      g.position.set(side * 1.25, 0.4, 0.2); g.rotation.y = side * Math.PI / 2; h.g.add(g); return g;
    });
    h.pods = [1, -1].map((side) => missile(h.g, side * 1.7, 1.1, 0.3));
    h.cd = Math.random(); h.rocket = 2 + Math.random() * 2;
    return h;
  }
  function makeJet() {
    const m = buildPlane('jato'); m.userData.inside.visible = false; dressJet(m);
    for (const s of [-1, 1]) { missile(m, s * 3.4, 1.1, -1); missile(m, s * 5, 1.15, -2); }
    m.visible = false; m.rotation.order = 'YXZ'; scene.add(m);
    return { m, rocket: 1 + Math.random() * 2 };
  }
  function launch(from, foe) {
    const g = missile(scene, from.x, from.y, from.z);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), fire); flame.position.z = -0.95; g.add(flame);
    g.scale.setScalar(1.3);
    flying.push({ g, to: foe.mesh.position.clone().setY(foe.mesh.position.y + 0.8) });
    shot(1, 0.2);
  }
  function explode(at) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), fire.clone()); m.position.copy(at); scene.add(m);
    booms.push({ m, t: 0 }); shot(2, 0.35);
  }
  const goal = new THREE.Vector3(), v = new THREE.Vector3(), from = new THREE.Vector3();
  let clock = 0, talk = 0;
  function updateHelis(dt, lead, targets) {
    // voando de helicóptero, pelo menos um outro acompanha
    const r = rank(), n = lead && lead.kind !== 'boat' ? (lead.heli ? Math.max(r >= 4 ? 1 : 0, heliCount(r)) : lead.kind === 'plane' ? 0 : heliCount(r)) : 0;
    while (helis.length < n) helis.push(makeHeli(helis.length));
    helis.forEach((h, i) => {
      if (i >= n) { h.g.visible = false; return; }
      const a = clock * 0.22 + (i * Math.PI * 2) / n, radius = lead.heli ? 13 + i * 3 : 17 + (i % 2) * 5;
      if (lead.heli) goal.set(lead.pos.x + Math.cos(lead.h) * (i % 2 ? -1 : 1) * radius - Math.sin(lead.h) * (6 + i * 4), lead.pos.y + (i - 1) * 1.5, lead.pos.z - Math.sin(lead.h) * (i % 2 ? -1 : 1) * radius - Math.cos(lead.h) * (6 + i * 4));
      else goal.set(lead.pos.x + Math.sin(a) * radius, lead.pos.y + 17 + (i % 3) * 3, lead.pos.z + Math.cos(a) * radius);
      if (!h.g.visible || h.g.position.distanceTo(goal) > 150) { h.g.position.copy(goal); h.g.visible = true; }
      h.g.position.lerp(goal, 1 - Math.exp(-dt * (lead.heli ? 3 : 1.5)));
      h.g.rotation.y = lead.h;
      h.rotor.rotation.y += dt * 26; h.tail.rotation.x += dt * 40;
      h.pods.forEach((p) => (p.visible = r >= MISSILE_RANK));
      const foe = targets[i % targets.length];
      if (!foe) return;
      h.g.rotation.y = Math.atan2(foe.mesh.position.x - h.g.position.x, foe.mesh.position.z - h.g.position.z) - Math.PI / 2;   // vira a porta para o alvo
      if ((h.cd -= dt) <= 0) {
        h.cd = 0.3 + Math.random() * 0.25; h.g.updateMatrixWorld(true);
        h.gunners[0].userData.aiming = 0.4;
        fight.airShot(from.copy(h.gunners[0].position).setY(1.6).applyMatrix4(h.g.matrixWorld), foe, 14);
        shot(3, 0.12);
      }
      if (r >= MISSILE_RANK && (h.rocket -= dt) <= 0) { h.rocket = 3.5; launch(from.copy(h.g.position).setY(h.g.position.y + 0.8), foe); }
    });
    return n;
  }
  function updateJets(dt, plane, targets) {
    const n = plane && plane.mesh.position.y > 3 ? jetCount(rank()) : 0;
    while (jets.length < n) jets.push(makeJet());
    jets.forEach((j, i) => {
      if (i >= n) { j.m.visible = false; return; }
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      v.set(side * (17 + row * 12), 1 + row * 2, -16 - row * 14).applyQuaternion(plane.mesh.quaternion);
      goal.copy(plane.mesh.position).add(v); goal.y = Math.max(2, goal.y);
      if (!j.m.visible) { j.m.position.copy(goal); j.m.position.y += 14; j.m.visible = true; }
      j.m.position.lerp(goal, 1 - Math.exp(-dt * 3));
      j.m.quaternion.slerp(plane.mesh.quaternion, 1 - Math.exp(-dt * 4));
      const foe = targets[i % targets.length];
      if (foe && (j.rocket -= dt) <= 0) { j.rocket = 2.5 + i * 0.4; launch(j.m.position, foe); }
    });
  }
  return {
    get count() { return { helis: helis.filter((h) => h.g.visible).length, jets: jets.filter((j) => j.m.visible).length, atiradores: helis.filter((h) => h.g.visible).length * 2, misseis: flying.length }; },
    // lead: veículo do chefe (ou o avião do voo); on: escolta ligada
    update(dt, lead, on) {
      clock += dt; talk -= dt;
      const r = rank(), center = lead?.mesh.position;
      // só abrem fogo quando o chefe está sendo atacado
      const targets = on && center && fight.underFire() ? fight.threats(center, lead.kind === 'plane' ? 260 : 80) : [];
      updateHelis(dt, on ? lead : null, targets);
      updateJets(dt, on && lead?.kind === 'plane' && !lead.heli ? lead : null, targets);
      if (targets.length && talk <= 0 && (heliCount(r) || jetCount(r))) { talk = 8; say(SHOUTS[Math.floor(Math.random() * SHOUTS.length)], 2.5); }
      for (let i = flying.length - 1; i >= 0; i--) {
        const m = flying[i];
        v.copy(m.to).sub(m.g.position);
        const d = v.length(), step = 60 * dt;
        if (d <= step) { fight.blast(m.to.x, m.to.z, 7, 140); explode(m.to); scene.remove(m.g); flying.splice(i, 1); continue; }
        m.g.position.addScaledVector(v.normalize(), step); m.g.lookAt(m.to);
      }
      for (let i = booms.length - 1; i >= 0; i--) {
        const b = booms[i];
        b.t += dt; b.m.scale.setScalar(1 + b.t * 16); b.m.material.opacity = Math.max(0, 0.9 - b.t * 1.8);
        if (b.t > 0.5) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); booms.splice(i, 1); }
      }
    },
  };
}
