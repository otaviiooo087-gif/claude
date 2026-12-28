// Ilhas Cayman: a fortaleza da Família, com muralha, castelo, seguranças e pista própria (fictício).
import * as THREE from 'three';
import { batch, block, sign } from './imoveis.js';
import { makePerson, walk } from './actors.js';

export const ISLAND = { x0: 5150, x1: 5500, z0: -130, z1: 170 };
const DOOR = [5320, -16];
export function buildCayman(scene) {
  const b = batch(), { x0, x1, z0, z1 } = ISLAND;
  const flat = (w, d, x, y, z, color, roughness) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness })); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
  flat(1400, 1400, 5500, 0.012, 20, '#13809c', 0.12);                              // mar do Caribe
  flat(x1 - x0 + 24, z1 - z0 + 24, (x0 + x1) / 2, 0.03, (z0 + z1) / 2, '#e8d6a6', 1); // areia
  flat(x1 - x0, z1 - z0, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, '#4f7a3f', 1);
  for (const [a, c, d, e] of [[x0 - 14, z0 - 14, x1 + 14, z0 - 12], [x0 - 14, z1 + 12, x1 + 14, z1 + 14], [x0 - 14, z0 - 12, x0 - 12, z1 + 12], [x1 + 12, z0 - 12, x1 + 14, z1 + 12]]) block(a, c, d, e);
  const solid = (x, z, w, h, d, color) => { b.box(x, h / 2, z, w, h, d, color); block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
  const merlons = (ax, az, bx, bz, y, color) => {
    const n = Math.floor(Math.hypot(bx - ax, bz - az) / 4);
    for (let i = 0; i <= n; i++) b.box(ax + ((bx - ax) * i) / n, y, az + ((bz - az) * i) / n, 1.8, 1.4, 1.8, color);
  };
  const stone = '#b7ad99', dark = '#8d8474';
  const wall = (ax, az, bx, bz) => { solid((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) || 2.4, 7, Math.abs(bz - az) || 2.4, stone); merlons(ax, az, bx, bz, 7.7, stone); };
  wall(5200, -100, 5440, -100); wall(5200, -100, 5200, 70); wall(5440, -100, 5440, 70);
  wall(5200, 70, 5311, 70); wall(5329, 70, 5440, 70);                             // portão principal
  const tower = (x, z, r, h) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 20), new THREE.MeshStandardMaterial({ color: dark, roughness: 0.9 }));
    body.position.set(x, h / 2, z); body.castShadow = true; scene.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, r * 1.6, 20), new THREE.MeshStandardMaterial({ color: '#1f2f45', roughness: 0.6, metalness: 0.3 }));
    roof.position.set(x, h + r * 0.8, z); scene.add(roof);
    block(x - r, z - r, x + r, z + r);
  };
  for (const x of [5200, 5440]) for (const z of [-100, 70]) tower(x, z, 7, 16);
  tower(5307, 70, 3.5, 12); tower(5333, 70, 3.5, 12);
  // torre de menagem
  solid(5320, -40, 64, 20, 36, stone); merlons(5288, -22, 5352, -22, 20.7, stone); merlons(5288, -58, 5352, -58, 20.7, stone);
  for (const x of [5288, 5352]) for (const z of [-58, -22]) tower(x, z, 6, 28);
  for (const y of [8, 14]) for (let x = 5298; x <= 5344; x += 8) if (x !== 5322) b.box(x, y, -21.9, 2, 3.2, 0.2, '#ffe2a0', { emissive: '#caa24a', emissiveIntensity: 0.5 });
  b.box(5320, 3, -21.9, 6, 6, 0.3, '#3a2618'); b.box(5320, 6.4, -21.8, 8, 0.8, 0.4, '#c9a227');
  b.box(5320, 0.09, 30, 12, 0.06, 92, '#d8cfbd'); b.box(5320, 0.09, 92, 12, 0.06, 40, '#d8cfbd');   // alameda
  flat(26, 14, 5250, 0.11, 20, '#35b6d6', 0.05);                                 // piscina
  for (let z = 0; z <= 60; z += 15) for (const x of [5308, 5332]) { b.box(x, 2.4, z, 0.45, 4.8, 0.45, '#6b4f2f'); b.box(x, 5.1, z, 3.4, 0.7, 3.4, '#2f6b35'); }
  scene.add(b.into(new THREE.Group()));
  const s = sign('FORTALEZA MONTENEGRO', 'propriedade privada · Ilhas Cayman'); s.scale.set(12, 3.4, 1); s.position.set(5320, 12, 71); scene.add(s);
  // segurança armada no portão, na porta e na pista
  for (const [x, z, h] of [[5309, 74, 0], [5331, 74, 0], [5314, -18, 0], [5326, -18, 0], [5240, 112, Math.PI / 2], [5232, 70.5 + 6, 0], [5420, 76, 0], [5296, 108, -Math.PI / 2]]) {
    const g = makePerson('#0e0f12', '#0e0f12'); g.userData.look = 'M08'; g.position.set(x, 0, z); g.rotation.y = h; walk(g, 0); scene.add(g);
  }
  return {
    inside: (x, z) => x > x0 - 14 && x < x1 + 14 && z > z0 - 14 && z < z1 + 14,
    door: DOOR,
  };
}
