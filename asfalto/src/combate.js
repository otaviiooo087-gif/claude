// Efeitos de tiroteio: clarão na arma, rastro, faíscas, sangue discreto, reação ao levar tiro e queda.
import * as THREE from 'three';
import { ground } from './terrain.js';

export function createCombat(scene) {
  const dot = (inner, outer) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const sprite = (map, blending) => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending }));
  const pool = (n, make) => { const list = Array.from({ length: n }, () => { const o = make(); o.visible = false; scene.add(o); return { o, t: 0, max: 1, v: new THREE.Vector3(), g: 0 }; }); let k = 0; return { list, take: () => list[k++ % n] }; };
  const fire = dot('rgba(255,250,210,1)', 'rgba(255,140,20,0)');
  const flashes = pool(8, () => sprite(fire, THREE.AdditiveBlending));
  const sparks = pool(60, () => sprite(fire, THREE.AdditiveBlending));
  const redMap = dot('rgba(120,6,10,.95)', 'rgba(90,0,6,0)');
  const blood = pool(50, () => sprite(redMap, THREE.NormalBlending));
  const dust = pool(24, () => sprite(dot('rgba(170,160,145,.8)', 'rgba(170,160,145,0)'), THREE.NormalBlending));
  const flat = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const stains = pool(12, () => new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ color: '#3d0306', roughness: 0.25, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })));
  const falls = [], flinches = [];

  const emit = (bag, p, size, life, vel, gravity = 0) => {
    const q = bag.take();
    q.o.position.copy(p); q.o.scale.setScalar(size); q.o.visible = true; q.t = q.max = life; q.g = gravity; q.size = size;
    q.v.copy(vel || zero);
  };
  const zero = new THREE.Vector3(), at = new THREE.Vector3(), v = new THREE.Vector3(), dir = new THREE.Vector3();
  const rnd = (s) => (Math.random() - 0.5) * s;

  return {
    // clarão na boca do cano
    muzzle(from, to) {
      dir.set(to.x - from.x, 0, to.z - from.z).normalize();
      at.set(from.x + dir.x * 0.75, ground(from.x, from.z) + 1.35, from.z + dir.z * 0.75);
      emit(flashes, at, 0.55 + Math.random() * 0.35, 0.05);
    },
    // bala no chão ou na parede
    miss(x, z) {
      at.set(x, ground(x, z) + 0.9, z);
      for (let i = 0; i < 4; i++) emit(sparks, at, 0.09, 0.18 + Math.random() * 0.12, v.set(rnd(6), Math.random() * 3, rnd(6)), 9);
      emit(dust, at, 0.4, 0.5, v.set(0, 0.5, 0));
    },
    // acertou uma pessoa: respingo na direção do tiro
    hit(mesh, from) {
      const m = mesh.position;
      dir.set(m.x - from.x, 0, m.z - from.z).normalize();
      at.set(m.x, m.y + 1.25 + rnd(0.3), m.z);
      for (let i = 0; i < 9; i++) emit(blood, at, 0.05 + Math.random() * 0.09, 0.3 + Math.random() * 0.25, v.set(dir.x * (1 + Math.random() * 2.5) + rnd(1.6), rnd(2) + 0.6, dir.z * (1 + Math.random() * 2.5) + rnd(1.6)), 11);
      flinches.push({ mesh, t: 0.28 });
    },
    // queda: os joelhos cedem, o corpo tomba para longe do tiro, bate no chão e fica
    die(p, from) {
      const m = p.mesh;
      m.rotation.order = 'YXZ';
      if (from) m.rotation.y = Math.atan2(from.x - m.position.x, from.z - m.position.z) + rnd(0.7);
      dir.set(-Math.sin(m.rotation.y), 0, -Math.cos(m.rotation.y));
      m.userData.dying = { k: 0, a: Math.random(), b: Math.random() };     // braços e pernas soltos
      falls.push({ p, t: 0, base: ground(m.position.x, m.position.z), roll: rnd(0.7), x: m.position.x, z: m.position.z, dx: dir.x, dz: dir.z, stain: false });
    },
    update(dt) {
      for (let i = falls.length - 1; i >= 0; i--) if (falls[i].done && (!falls[i].p.dead || !falls[i].p.mesh.parent)) {
        const m = falls[i].p.mesh; m.rotation.z = 0; delete m.userData.dying; falls.splice(i, 1);
      }
      for (const bag of [flashes, sparks, blood, dust]) for (const q of bag.list) {
        if (!q.o.visible) continue;
        if ((q.t -= dt) <= 0) { q.o.visible = false; continue; }
        q.v.y -= q.g * dt; q.o.position.addScaledVector(q.v, dt);
        q.o.material.opacity = Math.min(1, (q.t / q.max) * 1.6);
        if (bag === dust) q.o.scale.setScalar(q.size * (2.2 - q.t / q.max));
      }
      for (let i = flinches.length - 1; i >= 0; i--) {
        const f = flinches[i];
        f.t -= dt;
        if (Math.abs(f.mesh.rotation.x) < 0.5) f.mesh.rotation.x = f.t > 0 ? -Math.sin((f.t / 0.28) * Math.PI) * 0.2 : 0;
        if (f.t <= 0) flinches.splice(i, 1);
      }
      for (let i = falls.length - 1; i >= 0; i--) {
        const f = falls[i], m = f.p.mesh;
        if (f.done) continue;
        if (!f.p.dead || !m.parent) { m.rotation.z = 0; delete m.userData.dying; falls.splice(i, 1); continue; }
        f.t += dt;
        if (m.userData.dying) m.userData.dying.k = Math.min(1, f.t / 1.1);
        const buckle = Math.min(1, f.t / 0.28), tip = THREE.MathUtils.clamp((f.t - 0.18) / 0.62, 0, 1);
        const bounce = f.t > 0.8 && f.t < 1.05 ? Math.sin(((f.t - 0.8) / 0.25) * Math.PI) * 0.07 : 0;
        m.rotation.x = -(Math.PI / 2) * tip * tip + bounce;                                  // acelera como um corpo caindo
        m.rotation.z = f.roll * tip;
        m.position.y = f.base - 0.22 * buckle * (1 - tip) + 0.2 * tip + bounce;
        m.position.x = f.x + f.dx * 0.35 * buckle; m.position.z = f.z + f.dz * 0.35 * buckle;
        if (!f.stain && f.t > 1) {
          f.stain = true;
          const s = stains.take();
          s.o.position.set(f.x + f.dx * 1.2, f.base + 0.19, f.z + f.dz * 1.2); s.o.visible = true; s.t = 0; s.max = 14;
        }
        if (f.t > 1.2) f.done = true;                                      // fica até levantar ou sumir
      }
      for (const s of stains.list) {
        if (!s.o.visible) continue;
        s.t += dt;
        s.o.scale.setScalar(0.12 + Math.min(1, s.t / 3.5) * 0.45);
        s.o.material.opacity = 0.85 * Math.min(1, Math.max(0, (s.max - s.t) / 3));
        if (s.t > s.max) s.o.visible = false;
      }
    },
  };
}
