// Acessórios do protagonista, conforme docs/referencias/personagens_protagonista.jpg:
// corrente dourada, óculos escuros na cabeça e bolsa transversal. Presos aos ossos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const gold = new THREE.MeshStandardMaterial({ color: '#d9a83c', metalness: 1, roughness: 0.28 });
const frame = new THREE.MeshStandardMaterial({ color: '#111214', metalness: 0.6, roughness: 0.3 });
const lens = new THREE.MeshStandardMaterial({ color: '#05070a', metalness: 0.9, roughness: 0.05 });
const canvas = new THREE.MeshStandardMaterial({ color: '#141519', roughness: 0.85 });
const zipper = new THREE.MeshStandardMaterial({ color: '#4a4d52', metalness: 0.8, roughness: 0.4 });

// fita achatada seguindo os pontos; "out" é o lado de fora do corpo em cada um
function ribbon(points, outs, width, thick) {
  const curve = new THREE.CatmullRomCurve3(points), n = 60, parts = [];
  for (let i = 0; i < n; i++) {
    const a = curve.getPoint(i / n), b = curve.getPoint((i + 1) / n), dir = b.clone().sub(a);
    const out = outs[Math.min(outs.length - 1, Math.floor((i / n) * outs.length))];
    const side = new THREE.Vector3().crossVectors(dir, out).normalize(), up = new THREE.Vector3().crossVectors(side, dir).normalize();
    const g = new THREE.BoxGeometry(width, thick, dir.length() * 1.25);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(side, up, dir.normalize()).setPosition(a.add(b).multiplyScalar(0.5)));
    parts.push(g);
  }
  return new THREE.Mesh(mergeGeometries(parts), canvas);
}

export function accessorize(holder, model) {
  holder.updateMatrixWorld(true);
  const meshes = [];
  model.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.computeBoundingBox(); meshes.push(o); } });
  const bone = (n) => model.getObjectByName(n);
  const where = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  const surface = (from, dir, fallback) => {
    ray.set(from, dir);
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.point.addScaledVector(dir, -0.008) : fallback;
  };
  const front = (x, y) => surface(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(x, y, 0.12));
  const back = (x, y) => surface(new THREE.Vector3(x, y, -1), new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y, -0.12));
  const attach = (mesh, name) => { mesh.traverse((o) => (o.castShadow = o.isMesh)); holder.add(mesh); holder.updateMatrixWorld(true); bone(name).attach(mesh); };
  const neck = where('Bip01_Neck'), head = where('Bip01_Head');

  // corrente: elos alternados do pescoço até o peito
  const loop = [];
  for (let i = -8; i <= 8; i++) { const u = i / 8, x = u * 0.078; loop.push(front(x, neck.y - 0.2 * (1 - Math.abs(u) ** 1.5) - 0.005)); }
  for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; loop.push(new THREE.Vector3(Math.cos(a) * 0.072, neck.y + 0.012, neck.z - Math.sin(a) * 0.062)); }
  const chain = new THREE.CatmullRomCurve3(loop, true), links = [], count = Math.round(chain.getLength() / 0.0085);
  for (let i = 0; i < count; i++) {
    const p = chain.getPointAt(i / count), t = chain.getTangentAt(i / count), g = new THREE.TorusGeometry(0.0062, 0.0022, 6, 10);
    g.rotateY(Math.PI / 2).rotateZ(i % 2 ? 1.25 : 0.2);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)).translate(p.x, p.y, p.z);
    links.push(g);
  }
  const pendant = new RoundedBoxGeometry(0.03, 0.038, 0.008, 2, 0.003), tip = front(0, neck.y - 0.225);
  pendant.translate(tip.x, tip.y, tip.z + 0.004);
  attach(new THREE.Mesh(mergeGeometries([...links, pendant.index ? pendant.toNonIndexed() : pendant].map((g) => (g.index ? g.toNonIndexed() : g))), gold), 'Bip01_Spine2');

  // óculos apoiados no alto da testa
  const top = surface(new THREE.Vector3(0, head.y + 0.6, head.z + 0.06), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, head.y + 0.17, head.z)).y;
  const y = top - 0.06, brow = front(0, y).z, glasses = new THREE.Group();
  const part = (w, h, d, mat, x, py, pz, r = 0.004) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat); m.position.set(x, py, pz); glasses.add(m); return m; };
  for (const s of [-1, 1]) {
    part(0.058, 0.034, 0.006, frame, s * 0.036, 0, 0, 0.0029);
    part(0.05, 0.027, 0.003, lens, s * 0.036, 0, 0.004, 0.0014);
    part(0.004, 0.005, 0.1, frame, s * 0.067, -0.004, -0.05, 0.0019);
  }
  part(0.016, 0.005, 0.006, frame, 0, 0.008, 0);
  glasses.position.set(0, y, brow + 0.004);
  glasses.rotation.x = -0.75;
  attach(glasses, 'Bip01_Head');

  // bolsa transversal: alça do ombro esquerdo ao quadril direito, na frente e nas costas
  const low = neck.y - 0.47;
  for (const [cast, zdir] of [[front, 1], [back, -1]]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(cast(0.125 - u * 0.25, neck.y - 0.02 - u * (neck.y - 0.02 - low))); }
    attach(ribbon(pts, [new THREE.Vector3(0, 0.15, zdir)], 0.036, 0.008), 'Bip01_Spine2');
  }
  const pouch = new THREE.Group(), at = front(-0.07, low);
  const add = (w, h, d, mat, py, pz, r) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(0, py, pz); pouch.add(m); };
  add(0.23, 0.135, 0.07, canvas, 0, 0, 0.028);
  add(0.19, 0.075, 0.02, canvas, -0.018, 0.034, 0.009);
  add(0.2, 0.006, 0.006, zipper, 0.038, 0.035, 0.002);
  pouch.position.set(at.x, at.y, at.z + 0.038);
  pouch.rotation.z = 0.28;
  attach(pouch, 'Bip01_Spine1');
}
