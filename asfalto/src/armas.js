// Armas modeladas pelo perfil lateral de cada uma. Origem na empunhadura, cano apontando para +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const m = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
const steel = m('#3b3f45', 0.9, 0.32), black = m('#17181b', 0.35, 0.55), wood = m('#7a4a27', 0.05, 0.55),
  bright = m('#9aa0a8', 1, 0.25), sight = m('#d8f06a', 0.1, 0.5);

// perfil [z, y] extrudado na largura w (eixo x)
function profile(points, w, holes = [], bevel = 0.003) {
  const path = (pts, P) => { const s = new P(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); return s; };
  const shape = path(points, THREE.Shape);
  for (const h of holes) shape.holes.push(path(h, THREE.Path));
  return new THREE.ExtrudeGeometry(shape, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 4 })
    .translate(0, 0, -(w - bevel * 2) / 2).rotateY(-Math.PI / 2);
}
const tube = (r, z0, z1, y, x = 0, seg = 14) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2);
const block = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const guard = (z, y) => profile([[z - 0.045, y], [z + 0.05, y], [z + 0.045, y - 0.038], [z - 0.02, y - 0.042]], 0.012,
  [[[z - 0.03, y - 0.006], [z + 0.038, y - 0.006], [z + 0.034, y - 0.03], [z - 0.014, y - 0.033]]], 0.0015);
const curvedMag = (z, y, len, bend) => {
  const front = [], back = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6, dz = bend * t * t; front.push([z + 0.032 + dz, y - len * t]); back.push([z - 0.028 + dz, y - len * t - 0.006 * t]); }
  return profile([...front, ...back.reverse()], 0.026);
};

const MODELS = [
  () => [ // pistola semiautomática
    [steel, profile([[-0.07, 0.028], [0.145, 0.028], [0.15, 0.035], [0.15, 0.068], [0.14, 0.074], [-0.06, 0.074], [-0.075, 0.064], [-0.075, 0.032]], 0.032)],
    [black, profile([[-0.062, 0.03], [0.13, 0.03], [0.128, 0.012], [0.035, 0.008], [0.012, -0.012], [-0.012, -0.095], [-0.066, -0.098], [-0.052, -0.02], [-0.082, 0.02], [-0.08, 0.03]], 0.03)],
    [black, guard(0.038, 0.006)], [steel, block(0, -0.012, 0.028, 0.006, 0.028, 0.006)], [black, block(0, -0.103, -0.04, 0.034, 0.012, 0.062)],
    [bright, tube(0.0085, 0.148, 0.158, 0.052)], [black, block(0, 0.08, 0.134, 0.006, 0.011, 0.01)], [black, block(0, 0.08, -0.058, 0.02, 0.012, 0.012)],
    [sight, block(0, 0.084, 0.129, 0.004, 0.004, 0.002)],
    ...[0, 1, 2, 3, 4].map((i) => [black, block(0, 0.052, -0.055 + i * 0.008, 0.034, 0.034, 0.003)]),
  ],
  () => [ // submetralhadora
    [black, profile([[-0.09, 0.02], [0.17, 0.02], [0.17, 0.085], [-0.07, 0.085], [-0.09, 0.07]], 0.046)],
    [black, profile([[-0.04, 0.022], [0.02, 0.022], [-0.008, -0.085], [-0.06, -0.08]], 0.03)], [black, guard(0.035, 0.02)],
    [steel, curvedMag(0.085, 0.02, 0.19, 0.035)], [steel, tube(0.017, 0.17, 0.27, 0.055)], [black, tube(0.024, 0.17, 0.215, 0.055)], [bright, tube(0.008, 0.27, 0.285, 0.055)],
    [black, profile([[0.13, 0.02], [0.175, 0.02], [0.17, -0.06], [0.14, -0.06]], 0.028)],
    [black, block(0, 0.1, 0.14, 0.012, 0.03, 0.014)], [black, block(0, 0.098, -0.05, 0.03, 0.026, 0.016)],
    ...[-1, 1].map((s) => [steel, tube(0.006, -0.3, -0.085, 0.06, s * 0.018, 8)]), [black, profile([[-0.325, 0.075], [-0.3, 0.075], [-0.3, -0.02], [-0.325, -0.035]], 0.05)],
  ],
  () => [ // escopeta de repetição
    [steel, profile([[-0.08, 0.005], [0.12, 0.005], [0.12, 0.07], [-0.05, 0.072], [-0.085, 0.055]], 0.044)],
    [bright, tube(0.0155, 0.12, 0.62, 0.052)], [steel, tube(0.0145, 0.12, 0.55, 0.017)], [black, block(0, 0.035, 0.54, 0.02, 0.055, 0.03)],
    [wood, profile([[0.2, -0.008], [0.4, -0.008], [0.42, 0.01], [0.4, 0.038], [0.2, 0.038], [0.18, 0.015]], 0.052, [], 0.008)],
    ...[0, 1, 2, 3, 4, 5].map((i) => [black, block(0, 0.014, 0.235 + i * 0.03, 0.055, 0.04, 0.006)]),
    [wood, profile([[-0.075, 0.055], [-0.11, 0.045], [-0.39, 0.028], [-0.4, -0.095], [-0.36, -0.1], [-0.15, -0.028], [-0.11, -0.055], [-0.065, -0.05], [-0.04, 0.008]], 0.044, [], 0.01)],
    [black, profile([[-0.41, 0.03], [-0.39, 0.028], [-0.4, -0.095], [-0.42, -0.095]], 0.046)], [black, guard(0.02, 0.005)], [sight, block(0, 0.072, 0.6, 0.006, 0.01, 0.006)],
  ],
  () => [ // fuzil
    [steel, profile([[-0.12, 0.01], [0.16, 0.01], [0.16, 0.078], [-0.1, 0.082], [-0.13, 0.06]], 0.044)],
    [wood, profile([[0.17, 0.012], [0.36, 0.016], [0.37, 0.05], [0.17, 0.05]], 0.052, [], 0.008)], [wood, profile([[0.17, 0.058], [0.34, 0.058], [0.34, 0.082], [0.17, 0.084]], 0.038, [], 0.006)],
    [steel, tube(0.011, 0.36, 0.56, 0.042)], [steel, tube(0.009, 0.34, 0.46, 0.072)], [black, tube(0.017, 0.56, 0.615, 0.042)],
    [black, profile([[0.43, 0.04], [0.465, 0.04], [0.452, 0.115], [0.44, 0.115]], 0.016)], [black, block(0, 0.092, 0.13, 0.026, 0.022, 0.04)],
    [black, curvedMag(0.085, 0.012, 0.2, 0.085)],
    [wood, profile([[-0.055, 0.012], [-0.005, 0.012], [-0.04, -0.095], [-0.09, -0.085]], 0.032, [], 0.006)], [black, guard(0.02, 0.01)],
    [wood, profile([[-0.12, 0.062], [-0.42, 0.048], [-0.43, -0.085], [-0.39, -0.09], [-0.24, -0.012], [-0.12, 0.012]], 0.04, [], 0.009)],
    [black, profile([[-0.445, 0.05], [-0.42, 0.048], [-0.43, -0.085], [-0.452, -0.083]], 0.042)],
  ],
  () => [ // revólver
    [bright, profile([[-0.05, 0.02], [0.03, 0.02], [0.03, 0.082], [-0.035, 0.082], [-0.05, 0.065]], 0.03)],
    [bright, tube(0.026, -0.012, 0.038, 0.048)], [bright, tube(0.011, 0.03, 0.175, 0.066)], [steel, tube(0.007, 0.03, 0.165, 0.045)],
    [black, block(0, 0.084, 0.165, 0.005, 0.012, 0.012)], [black, block(0, 0.088, -0.045, 0.014, 0.016, 0.01)],
    [wood, profile([[-0.052, 0.035], [-0.008, 0.022], [-0.03, -0.035], [-0.052, -0.092], [-0.094, -0.078], [-0.078, -0.01]], 0.034, [], 0.008)],
    [black, guard(0.01, 0.018)], [steel, block(0, 0.004, 0.0, 0.006, 0.026, 0.006)],
    ...[0, 1, 2, 3].map((i) => [black, block(Math.cos(i * 1.57) * 0.024, 0.048 + Math.sin(i * 1.57) * 0.024, 0.014, 0.006, 0.006, 0.036)]),
  ],
  () => [ // rifle de precisão
    [black, profile([[-0.12, 0.005], [0.17, 0.005], [0.17, 0.07], [-0.1, 0.07]], 0.044)],
    [wood, profile([[0.17, 0.008], [0.42, 0.016], [0.43, 0.048], [0.17, 0.048]], 0.05, [], 0.008)],
    [steel, tube(0.011, 0.17, 0.78, 0.055)], [black, tube(0.018, 0.74, 0.82, 0.055)],
    [black, tube(0.024, -0.05, 0.17, 0.118)], [black, tube(0.034, 0.15, 0.23, 0.118)], [black, tube(0.029, -0.1, -0.05, 0.118)],
    [bright, tube(0.028, 0.231, 0.234, 0.118)], [steel, block(0, 0.088, 0.0, 0.016, 0.03, 0.02)], [steel, block(0, 0.088, 0.11, 0.016, 0.03, 0.02)],
    [black, profile([[0.02, 0.008], [0.09, 0.008], [0.085, -0.06], [0.025, -0.06]], 0.03)],
    [black, profile([[-0.06, 0.008], [-0.012, 0.008], [-0.045, -0.095], [-0.095, -0.085]], 0.032, [], 0.006)], [black, guard(0.015, 0.008)],
    [wood, profile([[-0.11, 0.06], [-0.3, 0.07], [-0.46, 0.05], [-0.47, -0.095], [-0.42, -0.1], [-0.25, -0.02], [-0.12, 0.008]], 0.042, [], 0.01)],
  ],
  () => [ // metralhadora pesada
    [black, profile([[-0.13, -0.01], [0.2, -0.01], [0.2, 0.095], [-0.11, 0.095], [-0.13, 0.07]], 0.07)],
    [steel, tube(0.026, 0.2, 0.44, 0.052)], [steel, tube(0.012, 0.44, 0.68, 0.052)], [black, tube(0.02, 0.66, 0.72, 0.052)],
    ...[0, 1, 2, 3, 4, 5].map((i) => [black, tube(0.031, 0.23 + i * 0.033, 0.245 + i * 0.033, 0.052)]),
    [wood, block(0, -0.075, 0.1, 0.11, 0.12, 0.11)], [bright, block(0.04, 0.02, 0.1, 0.02, 0.06, 0.05)],
    [black, profile([[-0.04, -0.008], [0.015, -0.008], [-0.012, -0.11], [-0.068, -0.1]], 0.032)], [black, guard(0.035, -0.008)],
    [black, profile([[-0.13, 0.08], [-0.4, 0.07], [-0.41, -0.07], [-0.36, -0.075], [-0.13, 0.0]], 0.04, [], 0.008)],
    ...[-1, 1].map((s) => [steel, block(s * 0.035, -0.03, 0.56, 0.012, 0.16, 0.012)]),
    [black, block(0, 0.12, 0.12, 0.014, 0.05, 0.014)], [black, block(0, 0.115, -0.06, 0.04, 0.03, 0.02)],
  ],
];

const cache = [];
export function buildGun(kind = 0) {
  if (!cache[kind]) {
    const byMat = new Map();
    for (const [mat, geo] of MODELS[kind]()) {
      if (!byMat.has(mat)) byMat.set(mat, []);
      byMat.get(mat).push(geo.index ? geo.toNonIndexed() : geo);
    }
    cache[kind] = [...byMat].map(([mat, list]) => [mergeGeometries(list), mat]);
  }
  const g = new THREE.Group();
  for (const [geo, mat] of cache[kind]) { const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; g.add(mesh); }
  return g;
}

// arma na mão em primeira pessoa (presa à câmera)
export function viewmodel(camera) {
  const root = new THREE.Group(), skin = m('#8d5a3b', 0, 0.65), sleeve = m('#17181a', 0, 0.85);
  const guns = [];
  const limb = (mat, r, a, b) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), mat);
    mesh.position.copy(va).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    root.add(mesh); return mesh;
  };
  limb(skin, 0.034, [0, -0.055, -0.035], [0.05, -0.13, -0.2]); limb(sleeve, 0.047, [0.05, -0.13, -0.2], [0.14, -0.27, -0.42]);
  limb(skin, 0.024, [-0.002, -0.02, -0.02], [-0.004, -0.085, -0.04]);
  const help = [limb(skin, 0.03, [-0.02, -0.04, 0.12], [-0.13, -0.12, -0.08]), limb(sleeve, 0.044, [-0.13, -0.12, -0.08], [-0.28, -0.28, -0.34])];
  root.position.set(0.14, -0.14, -0.42); root.rotation.y = Math.PI;
  root.visible = false; camera.add(root);
  let kick = 0;
  return {
    update(dt, kind) {
      root.visible = kind >= 0;
      if (kind < 0) return;
      guns[kind] ||= root.add(buildGun(kind)) && root.children.at(-1);
      guns.forEach((g, i) => g && (g.visible = i === kind));
      help.forEach((h) => (h.visible = kind > 0 && kind !== 4));
      kick *= Math.exp(-dt * 14);
      root.position.set(0.14, -0.14 + kick * 0.02, -0.42 + kick * 0.07 - (kind > 1 && kind !== 4 ? 0.06 : 0)); root.rotation.x = -kick * 0.12;
    },
    kick() { kick = 1; },
  };
}
