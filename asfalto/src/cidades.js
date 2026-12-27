// Cidades do caminho entre o Rio e São Paulo, atravessadas pela própria rodovia.
import * as THREE from 'three';
import { buildVila } from './vila.js';

export const TOWNS = [
  { name: 'Resende', x0: 700, x1: 940 },
  { name: 'Aparecida', x0: 1380, x1: 1620 },
  { name: 'São José dos Campos', x0: 2060, x1: 2320 },
];
const Z = -40;

export function buildTowns({ scene, box, add, solid, rnd, building }) {
  const meshes = [];
  const board = (text, x, z, turn) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#12613a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px system-ui'; g.fillText(text.toUpperCase(), 256, 66, 470);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
    m.position.set(x, 4.2, z); m.rotation.y = turn; scene.add(m);
    for (const s of [-2.8, 2.8]) { box(x + 0.1, z + s, 0.14, 5, 0.14, '#8a9097', 0, 'metal'); solid(x, z + s, 0.3, 0.3); }
  };
  for (const t of TOWNS) {
    meshes.push(...buildVila({ box, add, solid, rnd }, { x0: t.x0, x1: t.x1, z: Z }));
    board(t.name, t.x0 - 4, Z + 11, -Math.PI / 2);
    board(t.name, t.x1 + 4, Z - 11, Math.PI / 2);
  }

  // Aparecida: basílica de tijolinho com cúpula e torre
  {
    const x = 1500, z = -95;
    box(x, z + 12, 70, 0.2, 60, '#d9d4c6', 0, 'walk');
    box(x, z, 44, 13, 20, '#b5694a', 0, 'brick'); solid(x, z, 44, 20);
    box(x, z, 18, 17, 30, '#b5694a', 0, 'brick'); solid(x, z, 18, 30);
    add(new THREE.CylinderGeometry(9, 9, 5, 24), '#c9bfae', x, 19, z, 'concrete');
    add(new THREE.SphereGeometry(9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), '#5d7f86', x, 21.5, z, 'metal');
    box(x, z, 0.5, 5, 0.5, '#d9b44a', 30); box(x, z, 2.4, 0.5, 0.5, '#d9b44a', 33.2);
    box(x + 30, z, 8, 38, 8, '#b5694a', 0, 'brick'); solid(x + 30, z, 8, 8);
    add(new THREE.ConeGeometry(6, 8, 4).rotateY(Math.PI / 4), '#5d7f86', x + 30, 42, z, 'metal');
    for (let u = -18; u <= 18; u += 6) for (const s of [-1, 1]) {
      box(x + u, z + s * 10.05, 2, 5, 0.1, '#1d2a31', 4, 'glass');
      add(new THREE.CircleGeometry(1, 16, 0, Math.PI).rotateY(s > 0 ? 0 : Math.PI), '#1d2a31', x + u, 9, z + s * 10.11, 'glass');
    }
  }
  // São José dos Campos: prédios atrás do casario e galpões de indústria
  for (let x = 2075; x <= 2305; x += 38) {
    building(x, -88, 18, 18 + Math.floor(rnd() * 5) * 7.2, 16, ['#d7d2c6', '#b9c4cc', '#c9a68a'][Math.floor(rnd() * 3)], 'home');
    box(x, 12, 30, 8, 22, '#aab0b4', 0, 'metal'); solid(x, 12, 30, 22);
    add(new THREE.CylinderGeometry(15.5, 15.5, 22, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(0.98, 0.22, 1), '#8f979d', x, 8, 12, 'metal');
  }
  return meshes;
}
