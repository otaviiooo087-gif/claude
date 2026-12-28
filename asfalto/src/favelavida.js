// Vida de favela: pipas no céu, bandeirinhas, boteco com cadeira de plástico, moto-táxi e a molecada na rua.
import * as THREE from 'three';
import { makePerson, walk, Vehicle } from './actors.js';
import { ground } from './terrain.js';
import { sign } from './imoveis.js';

const AREAS = [[-290, -90, -222, -136], [2770, 2890, -142, -60]];
const COLORS = ['#009c3b', '#ffdf00', '#002776', '#ffffff', '#e4572e'];
export function createFavelaLife(scene) {
  let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  // bandeirinhas de festa junina atravessando os becos
  const flags = [];
  for (const [x0, x1, z0, z1] of AREAS) for (let z = z1 - 4; z > z0 + 8; z -= 17) for (let x = x0 + 4; x < x1 - 4; x += 0.8) {
    const sag = Math.sin((((x - x0) % 16) / 16) * Math.PI) * 0.7;
    flags.push([x, ground(x, z) + 6.2 - sag, z]);
  }
  const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.28, 0, 0), new THREE.Vector3(0.28, 0, 0), new THREE.Vector3(0, -0.55, 0)]);
  tri.computeVertexNormals();
  const bunting = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), flags.length), color = new THREE.Color();
  flags.forEach(([x, y, z], i) => { bunting.setMatrixAt(i, m4.compose(at.set(x, y, z), q, one)); bunting.setColorAt(i, color.set(COLORS[i % COLORS.length])); });
  scene.add(bunting);
  // pipas
  const diamond = new THREE.Shape([[0, 0.9], [0.7, 0], [0, -0.9], [-0.7, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const kites = [];
  for (const [x0, x1, z0, z1] of AREAS) for (let k = 0; k < 7; k++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), base = new THREE.Vector3(x, ground(x, z) + 4, z);
    const kite = new THREE.Mesh(new THREE.ShapeGeometry(diamond), new THREE.MeshBasicMaterial({ color: COLORS[k % 5], side: THREE.DoubleSide }));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([base, base]), new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: 0.6 }));
    line.frustumCulled = false; scene.add(kite, line);
    kites.push({ kite, line, base, t: rnd() * 9, high: 18 + rnd() * 14 });
  }
  // boteco: mesas e cadeiras de plástico, engradados e gente conversando
  const stool = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  const red = stool('#c8102e'), yellow = stool('#f2b705'), person = [];
  const put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y + ground(x, z), z); m.castShadow = true; scene.add(m); };
  const folk = (x, z, h, look) => { const g = makePerson(COLORS[Math.floor(rnd() * 3)], '#2b3a55'); g.userData.look = look; g.position.set(x, ground(x, z), z); g.rotation.y = h; walk(g, 0); scene.add(g); person.push(g); };
  for (const [bx, bz] of [[-212, -131], [2812, -54]]) {
    for (let k = 0; k < 3; k++) {
      const x = bx + k * 3.2;
      put(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16), k % 2 ? yellow : red, x, 0.75, bz); put(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), red, x, 0.37, bz);
      for (const s of [-0.85, 0.85]) { put(new THREE.BoxGeometry(0.45, 0.06, 0.45), red, x + s, 0.46, bz); put(new THREE.BoxGeometry(0.06, 0.5, 0.45), red, x + s * 1.24, 0.72, bz); put(new THREE.BoxGeometry(0.36, 0.45, 0.36), red, x + s, 0.22, bz); }
      put(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 8), stool('#6b3f12'), x + 0.15, 0.92, bz + 0.1);
    }
    for (let k = 0; k < 4; k++) put(new THREE.BoxGeometry(0.6, 0.35, 0.42), yellow, bx - 2.2, 0.2 + k * 0.37, bz);
    folk(bx + 1.6, bz + 1.3, Math.PI, 'M07'); folk(bx + 4.6, bz - 1.2, 0.3, 'M12'); folk(bx + 7.6, bz + 0.6, -1.4, 'M05');
    const s = sign('BOTECO DO TIÃO', 'cerveja gelada · espetinho'); s.scale.set(5, 1.4, 1); s.position.set(bx + 3, ground(bx, bz) + 3.4, bz - 1.8); scene.add(s);
    // ponto de moto-táxi
    for (let k = 0; k < 3; k++) new Vehicle(scene, 'moto', bx + 12 + k * 1.6, bz, 0.25, COLORS[k]);
    const p = sign('MOTO-TÁXI', 'subida do morro'); p.scale.set(3.4, 1, 1); p.position.set(bx + 13.6, ground(bx, bz) + 2.8, bz); scene.add(p);
  }
  return {
    update(dt) {
      for (const k of kites) {
        k.t += dt;
        k.kite.position.set(k.base.x + Math.sin(k.t * 0.6) * 6, k.base.y + k.high + Math.sin(k.t * 1.7) * 2, k.base.z + 8 + Math.cos(k.t * 0.45) * 5);
        k.kite.rotation.z = Math.sin(k.t * 2.3) * 0.4;
        const p = k.line.geometry.attributes.position;
        p.setXYZ(1, k.kite.position.x, k.kite.position.y - 0.9, k.kite.position.z); p.needsUpdate = true;
      }
    },
  };
}
