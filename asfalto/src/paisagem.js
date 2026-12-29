// Paisagem: matas, coqueiros, lavouras, outdoors, pássaros, mobiliário das calçadas e o conjunto dos aeroportos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roads, solids } from './world.js';
import { batch, block, sign } from './imoveis.js';
import { AIRPORTS } from './alem.js';
import { TOWNS } from './cidades.js';
import { casa, CASA } from './casas.js';
import loteriaUrl from '../assets/loterica.jpg';
import { KEEPOUT } from './mansoes.js';

export function buildScenery(scene) {
  let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const free = (x, z, r, list = solids) => !list.some((o) => o.x0 < x + r && o.x1 > x - r && o.z0 < z + r && o.z1 > z - r)
    && !KEEPOUT.some(([x0, x1, z0, z1]) => x0 < x + r && x1 > x - r && z0 < z + r && z1 > z - r)
    && !roads.some((o) => o.x < x + r && o.x + o.w > x - r && o.z < z + r && o.z + o.d > z - r);
  const paint = (geo, hex, jitter = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, c = new THREE.Color(hex), col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) { const k = 1 + (rnd() - 0.5) * jitter; for (let j = 0; j < 3; j++) col.set([c.r * k, c.g * k, c.b * k], (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv');
    return g;
  };
  const leafy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  // ---------- árvores de copa e coqueiros ----------
  const crown = mergeGeometries([
    paint(new THREE.CylinderGeometry(0.18, 0.3, 3, 7).translate(0, 1.5, 0), '#5b4330'),
    ...[[0, 4.2, 0, 1.9], [1.2, 3.6, 0.4, 1.3], [-1.1, 3.7, -0.5, 1.4], [0.2, 3.5, 1.2, 1.2], [-0.2, 5.3, -0.2, 1.3]].map(([x, y, z, r]) => paint(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), '#3d6b2e', 0.5)),
  ]);
  const frond = (turn) => {
    const g = new THREE.PlaneGeometry(0.9, 3.4, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, 1.7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, 6.6 + z * 0.35 - z * z * 0.2); p.setX(i, p.getX(i) * (1 - z / 4)); }
    return paint(g.rotateY(turn), '#4e8a34', 0.3);
  };
  const palm = mergeGeometries([paint(new THREE.CylinderGeometry(0.14, 0.26, 6.6, 8).translate(0, 3.3, 0), '#8a7355', 0.2), ...Array.from({ length: 9 }, (_, i) => frond((i / 9) * Math.PI * 2))]);
  const plant = (geo, spots) => {
    const mesh = new THREE.InstancedMesh(geo, leafy, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, z], i) => { const k = 0.75 + rnd() * 0.7; mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * 6.3), s.set(k, k * (0.85 + rnd() * 0.4), k))); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); scene.add(mesh);
  };
  const scatter = (n, x0, x1, z0, z1, gap) => { const out = []; for (let i = 0; i < n * 3 && out.length < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (free(x, z, gap)) out.push([x, z]); } return out; };
  // um conjunto por região: o que está fora da vista não é desenhado
  for (const area of [[230, 700, 2620, -190, -62], [230, 700, 2620, -18, 130], [120, 3450, 4050, -120, 20], [70, 3900, 4500, 200, 280], [60, 5160, 5190, -120, 90], [60, 5445, 5490, -120, 90]]) {
    const [n, x0, x1, z0, z1] = area, parts = x1 - x0 > 800 ? 4 : 1;
    for (let i = 0; i < parts; i++) plant(crown, scatter(Math.ceil(n / parts), x0 + ((x1 - x0) * i) / parts, x0 + ((x1 - x0) * (i + 1)) / parts, z0, z1, 4));
  }
  for (const [n, x0, x1, z0, z1, gap] of [[45, 690, 1650, -58, -50, 2], [45, 1650, 2620, -58, -50, 2], [45, 690, 1650, -31, -22, 2], [45, 1650, 2620, -31, -22, 2], [60, 5200, 5440, 74, 112, 3], [50, -330, 180, 122, 140, 2], [40, 4480, 4800, -45, -28, 2]]) plant(palm, scatter(n, x0, x1, z0, z1, gap));
  // ---------- rodovia duplicada: acostamentos, canteiro central com grama e muretas, retornos ----------
  const road = batch(), town = (x) => TOWNS.some((t) => x > t.x0 - 16 && x < t.x1 + 16);
  for (let x = 200; x < 2900; x += 20) for (const s of [-1, 1]) if (!town(x + 10)) { road.box(x + 10, 0.05, -40 + s * 8.6, 20, 0.03, 3.2, '#54575c'); road.box(x + 10, 0.08, -40 + s * 7.1, 20, 0.02, 0.18, '#f4f4ee'); }
  for (let x = 460; x < 2620; x += 70) {
    if (town(x) || town(x + 56)) continue;                                               // o vão de 14 m é o retorno
    road.box(x + 28, 0.16, -40, 56, 0.2, 1.3, '#cfcac0'); road.box(x + 28, 0.29, -40, 55.4, 0.08, 0.9, '#5d8f3c');
    block(x, -40.55, x + 56, -39.45);
    for (let k = 8; k < 56; k += 20) { road.box(x + k, 3.6, -40, 0.16, 6.6, 0.16, '#8d969d'); road.box(x + k, 6.9, -40, 0.14, 0.14, 3.4, '#8d969d'); for (const s of [-1, 1]) road.box(x + k, 6.8, -40 + s * 1.8, 0.5, 0.16, 0.7, '#fff3c4'); }
  }
  scene.add(road.into(new THREE.Group()));
  // ---------- postos de combustível ----------
  const stations = [], pumps = batch();
  const BRANDS = [['POSTO ESTRADÃO', '#c8102e'], ['POSTO BEIRA-RIO', '#0b5fa5'], ['POSTO SERRA VERDE', '#1b7f3b'], ['POSTO BANDEIRANTE', '#e07b1a'], ['POSTO BOA VIAGEM', '#5b2a86']];
  for (let x = 560; x < 2600 && stations.length < 5; x += 30) {
    if (town(x) || town(x - 18) || town(x + 18) || (stations.length && x - stations.at(-1).x < 360)) continue;
    const z = -16;
    if (!free(x, z + 2, 15)) continue;
    const [name, color] = BRANDS[stations.length];
    pumps.box(x, 0.08, z, 30, 0.1, 17, '#8f9296');                                        // pátio
    for (const [dx, dz] of [[-7, -3], [7, -3], [-7, 3], [7, 3]]) { pumps.box(x + dx, 2.5, z + dz, 0.45, 5, 0.45, '#e6e6e2'); block(x + dx - 0.25, z + dz - 0.25, x + dx + 0.25, z + dz + 0.25); }
    pumps.box(x, 5.2, z, 18, 0.5, 10, '#f4f4f0'); pumps.box(x, 5.2, z - 5.02, 18.1, 0.55, 0.1, color); pumps.box(x, 5.2, z + 5.02, 18.1, 0.55, 0.1, color);
    for (const dx of [-3.5, 3.5]) {                                                      // bombas
      pumps.box(x + dx, 0.2, z, 3, 0.25, 1.1, '#c9c5bb'); pumps.box(x + dx, 1.15, z, 0.9, 1.7, 0.6, color); pumps.box(x + dx, 1.55, z - 0.32, 0.6, 0.45, 0.04, '#10151a');
      for (const k of [-0.55, 0.55]) pumps.box(x + dx + k, 1.1, z, 0.1, 0.7, 0.16, '#222222');
      block(x + dx - 1.5, z - 0.55, x + dx + 1.5, z + 0.55);
    }
    pumps.box(x, 1.8, z + 11, 16, 3.6, 5, '#efe9dc'); pumps.box(x, 3.75, z + 11, 16.6, 0.35, 5.6, color); block(x - 8, z + 8.5, x + 8, z + 13.5);   // conveniência
    pumps.box(x - 2, 1.5, z + 8.45, 8, 2.4, 0.08, '#7fb4cf'); for (let k = -6; k <= 2; k += 2) pumps.box(x + k, 1.5, z + 8.4, 0.12, 2.4, 0.06, '#d5d8db'); pumps.box(x + 5, 1.3, z + 8.45, 1.4, 2.4, 0.08, '#39424a');
    pumps.box(x + 13.5, 3.5, z - 6, 0.5, 7, 0.5, '#5c636b'); block(x + 13.2, z - 6.3, x + 13.8, z - 5.7);
    const totem = sign(name, 'Gasolina 5,89 · Etanol 3,99'); totem.scale.set(6, 2.4, 1); totem.position.set(x + 13.5, 7.6, z - 6); scene.add(totem);
    const shop = sign('CONVENIÊNCIA', 'aberto 24 h'); shop.scale.set(5, 1.4, 1); shop.position.set(x, 4.6, z + 8.2); scene.add(shop);
    stations.push({ x, z, name });
  }
  scene.add(pumps.into(new THREE.Group()));

  // ---------- lotéricas (fachada fotográfica enviada pelo usuário, com letreiro inventado) ----------
  const lotericas = [];
  {
    const tex = new THREE.TextureLoader().load('data:image/jpeg;base64,' + loteriaUrl); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.BoxGeometry(7, 7, 7), uv = geo.attributes.uv;
    // quadrantes da folha: frente, paredes, fundos e laje — faces do cubo na ordem +x -x +y -y +z -z
    [[0.5, 0.5], [0.5, 0.5], [0.5, 0], [0.5, 0], [0, 0.5], [0, 0]].forEach(([u, v], face) => {
      for (let k = face * 4; k < face * 4 + 4; k++) uv.setXY(k, u + 0.004 + uv.getX(k) * 0.492, v + 0.004 + uv.getY(k) * 0.492);
    });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    const onRoad = (x, z) => roads.some((o) => x > o.x && x < o.x + o.w && z > o.z && z < o.z + o.d);
    for (const [from, to] of [[-290, 150], [700, 940], [1380, 1620], [2060, 2320], [2955, 3400]]) {
      search: for (const gap of [9, 12, 16]) for (let z = -200; z < 190; z += 3) for (let x = from; x < to; x += 3) {
        const face = onRoad(x, z + gap) ? 1 : onRoad(x, z - gap) ? -1 : 0;           // a porta dá para a rua
        if (!face || !free(x, z, 4.2)) continue;
        const m = new THREE.Mesh(geo, mat); m.position.set(x, 3.5, z); if (face < 0) m.rotation.y = Math.PI; m.castShadow = m.receiveShadow = true; scene.add(m);
        block(x - 3.5, z - 3.5, x + 3.5, z + 3.5);
        lotericas.push({ x, z: z + face * 5.5 });
        break search;
      }
    }
  }

  // ---------- casas de bairro de frente para a rua ----------
  const casas = [];
  {
    const onRoad = (x, z) => roads.some((o) => x > o.x && x < o.x + o.w && z > o.z && z < o.z + o.d);
    for (const [from, to, max] of [[-290, 150, 6], [700, 940, 4], [1380, 1620, 4], [2060, 2320, 4], [440, 680, 3], [960, 1360, 3]]) {
      let n = 0;
      for (const gap of [11, 14, 18]) for (let z = -200; z < 190 && n < max; z += 4) for (let x = from; x < to && n < max; x += 4) {
        const face = onRoad(x, z + gap) ? 1 : onRoad(x, z - gap) ? -1 : 0;
        if (!face || !free(x, z, CASA.hz + 0.3)) continue;                        // a porta fica no lado +x do modelo
        const h = casa(); h.position.set(x, 0, z); h.rotation.y = -face * Math.PI / 2; scene.add(h);
        block(x - CASA.hz, z - CASA.hx, x + CASA.hz, z + CASA.hx);
        casas.push({ x, z, face }); n++;
      }
    }
  }

  // ---------- lavouras e outdoors na beira da estrada ----------
  const b = batch();
  for (let x = 760; x < 2560; x += 120) {
    const z = (x / 120) % 2 ? -125 : 62, soilTone = pick(['#8a6b3f', '#6f5a35', '#94754a']), crop = pick(['#7fa03a', '#c9b24a', '#4f8a3a']);
    if (!free(x, z, 24)) continue;
    b.box(x, 0.03, z, 52, 0.04, 40, soilTone);
    for (let k = -24; k <= 24; k += 3) b.box(x + k, 0.25, z, 1.1, 0.45, 38, crop);
  }
  const ads = ['Guaraná Raiz · gelado de verdade', 'Pousada Serra Azul · 2 km', 'Posto Estradão · 24 horas', 'Café Mineirinho', 'Banco Caravela', 'Sandálias Maré', 'Rádio Dutra 99,1'];
  for (let x = 800, i = 0; x < 2600; x += 230, i++) {
    const z = -58;
    for (const dx of [-3, 3]) b.box(x + dx, 2.6, z, 0.3, 5.2, 0.3, '#5c636b');
    const s = sign(ads[i % ads.length], 'BR-116'); s.scale.set(10, 3, 1); s.position.set(x, 6.6, z); scene.add(s);
  }
  // ---------- mobiliário nas calçadas ----------
  let count = 0;
  for (const r of roads) {
    if (count > 420) break;
    const along = r.w > r.d, len = Math.max(r.w, r.d), half = Math.min(r.w, r.d) / 2;
    if (len < 40 || (r.x > 690 && r.x + r.w < 2620)) continue;
    for (let d = 9; d < len - 9; d += 19) {
      const side = rnd() < 0.5 ? -1 : 1, off = side * (half + 1.5);
      const x = along ? r.x + d : r.x + r.w / 2 + off, z = along ? r.z + r.d / 2 + off : r.z + d;
      if (!free(x, z, 0.8)) continue;
      const box = (u, y, v, w, h, dd, color) => b.box(x + (along ? u : v), y, z + (along ? v : u), along ? w : dd, h, along ? dd : w, color);
      const kind = Math.floor(rnd() * 6); count++;
      if (kind === 0) { box(0, 0.5, 0, 1.8, 0.1, 0.5, '#8a5a30'); box(0, 0.85, side * 0.25, 1.8, 0.45, 0.08, '#8a5a30'); for (const u of [-0.75, 0.75]) box(u, 0.25, 0, 0.1, 0.5, 0.45, '#33363b'); }
      else if (kind === 1) { box(0, 0.55, 0, 0.5, 0.9, 0.5, '#e07b1a'); box(0, 1.05, 0, 0.58, 0.1, 0.58, '#333333'); }
      else if (kind === 2) { for (const u of [-1.5, 1.5]) box(u, 1.3, side * 0.4, 0.1, 2.6, 0.1, '#5c636b'); box(0, 2.65, 0, 3.4, 0.12, 1.5, '#1f4e79'); box(0, 1.5, side * 0.45, 3, 1.4, 0.05, '#9fc3d8'); box(0, 0.5, side * 0.2, 2.4, 0.1, 0.4, '#8a8f96'); }
      else if (kind === 3) { box(0, 0.6, 0, 1.3, 0.8, 0.8, pick(['#c8102e', '#f2b705', '#2f7d4f'])); box(0, 1.5, 0, 0.08, 1.1, 0.08, '#777777'); box(0, 2.1, 0, 1.9, 0.14, 1.9, pick(['#d94b3d', '#2f6f9f', '#f2b705'])); for (const u of [-0.45, 0.45]) box(u, 0.18, side * 0.42, 0.36, 0.36, 0.08, '#222222'); }
      else if (kind === 4) { box(0, 0.3, 0, 1.4, 0.6, 0.7, '#8d8474'); for (let k = -2; k <= 2; k++) box(k * 0.26, 0.78 + rnd() * 0.15, 0, 0.3, 0.4, 0.3, pick(['#3f7a33', '#4f9a3f', '#b5455f'])); }
      else { box(0, 1.25, 0, 2.2, 2.2, 1.4, '#23303d'); box(0, 2.45, 0, 2.6, 0.18, 1.8, '#c8102e'); box(0, 1.4, -side * 0.72, 1.8, 1.2, 0.06, '#e9e5da'); }
    }
  }
  // ---------- aeroportos: torre, hangares, luzes de pista, carrinhos e biruta ----------
  const lamp = new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#8fd0ff', emissiveIntensity: 2.2 });
  const lights = [];
  AIRPORTS.forEach((a) => {
    for (let x = a.x0; x <= a.x1; x += 12) for (const s of [-1, 1]) lights.push([x, a.z + s * 11.6]);
    for (let x = a.x0 + 6; x < a.x1; x += 34) b.box(x, 0.16, a.z + 15, 26, 0.02, 0.5, '#f2c200');          // pista de táxi
    let hangars = 0;
    for (let x = a.x0 + 16; x < a.x1 - 16 && hangars < 3; x += 30) {
      const z = a.z + 47;
      if (!free(x, z, 13) || (x < 500 && z + 6 > 144)) continue;              // nada de hangar na areia
      hangars++;
      b.box(x, 3.6, z + 6, 22, 7.2, 0.5, '#a9b1ba'); for (const s of [-1, 1]) b.box(x + s * 11, 3.6, z, 0.5, 7.2, 12, '#a9b1ba');
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.6, 13, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.3, 1), new THREE.MeshStandardMaterial({ color: '#c3cbd4', roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide }));
      roof.position.set(x, 7.2, z); roof.castShadow = true; scene.add(roof);
      block(x - 11.3, z + 5.7, x + 11.3, z + 6.3); for (const s of [-1, 1]) block(x + s * 11 - 0.3, z - 6, x + s * 11 + 0.3, z + 6);
    }
    for (const x of [a.x1 + 12, a.x0 - 12, a.x1 - 8]) {                                                      // torre de controle
      const z = a.z + 30;
      if (!free(x, z, 4)) continue;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 18, 16), new THREE.MeshStandardMaterial({ color: '#e4e8ec', roughness: 0.6 }));
      shaft.position.set(x, 9, z); shaft.castShadow = true; scene.add(shaft);
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 2.8, 12), new THREE.MeshStandardMaterial({ color: '#23536f', roughness: 0.05, metalness: 0.9 }));
      cab.position.set(x, 19.4, z); scene.add(cab);
      b.box(x, 21, z, 7.4, 0.35, 7.4, '#d5d8db'); b.box(x, 22.6, z, 0.15, 3, 0.15, '#c8102e');
      block(x - 2.2, z - 2.2, x + 2.2, z + 2.2);
      break;
    }
    for (let k = 0; k < 3; k++) {                                                                            // carrinhos de bagagem
      const x = a.x0 + 46 + k * 2.6, z = a.z + 17.5;
      if (!free(x, z, 1)) continue;
      b.box(x, 0.7, z, 2, 0.5, 1.3, k ? '#8a8f96' : '#f2b705'); b.box(x, 1.25, z, 1.6, 0.6, 1.1, pick(['#1f4e79', '#8f2a3a', '#2f7d4f']));
    }
    b.box(a.x0 + 4, 3, a.z + 19, 0.14, 6, 0.14, '#d5d8db'); b.box(a.x0 + 4.9, 5.8, a.z + 19, 1.8, 0.45, 0.45, '#ff6a13');   // biruta
  });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), lamp, lights.length), m4 = new THREE.Matrix4();
  lights.forEach(([x, z], i) => bulbs.setMatrixAt(i, m4.makeTranslation(x, 0.3, z)));
  scene.add(bulbs, b.into(new THREE.Group()));
  // ---------- bandos de pássaros ----------
  const wing = new THREE.BufferGeometry().setFromPoints([[-0.9, 0.18, 0], [0, 0, 0.18], [0, 0, -0.18], [0.9, 0.18, 0], [0, 0, -0.18], [0, 0, 0.18]].map((p) => new THREE.Vector3(...p)));
  wing.computeVertexNormals();
  const flocks = [[0, 60], [1500, -70], [3150, 0], [4200, 60], [5320, -40], [-200, 180]];
  const birds = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#1c2126', side: THREE.DoubleSide }), flocks.length * 9);
  birds.frustumCulled = false; scene.add(birds);
  let t = 0;
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3();
  const update = (dt) => {
    t += dt;
    flocks.forEach(([cx, cz], f) => {
      for (let i = 0; i < 9; i++) {
        const a = t * 0.12 + f * 2 + (i % 3) * 0.09, r = 55 + i * 2.2;
        at.set(cx + Math.cos(a) * r, 34 + f % 3 * 5 + Math.sin(t + i) * 1.2 + i * 0.5, cz + Math.sin(a) * r);
        birds.setMatrixAt(f * 9 + i, m4.compose(at, q.setFromAxisAngle(up, -a), size.set(1, 1 + Math.sin(t * 9 + i) * 2.4, 1)));
      }
    });
    birds.instanceMatrix.needsUpdate = true;
  };
  return { update, stations, lotericas, casas };
}
