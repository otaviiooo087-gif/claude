// Fachadas de comércio montadas no térreo do prédio mais próximo do ponto pedido.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { solids } from './world.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const wall = mat('#d9d3c4'), dark = mat('#15161a'), metal = mat('#23262b', { metalness: 0.8, roughness: 0.35 }),
  wood = mat('#6d4526'), glass = mat('#9fc4d8', { transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.6 }),
  lit = mat('#fff3d6', { emissive: '#ffdca0', emissiveIntensity: 0.55 });
const taken = [];

function spot(tx, tz) {
  let best;
  for (const s of solids) {
    if (s.x1 - s.x0 < 9) continue;
    const x = Math.max(s.x0 + 4.4, Math.min(tx, s.x1 - 4.4));
    for (const [z, dir] of [[s.z1, 1], [s.z0, -1]]) {
      const c = Math.hypot(x - tx, z - tz), px = x, pz = z + dir * 1.8;
      if ((best && c >= best.c) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 10)) continue;
      if (solids.some((o) => px > o.x0 - 0.4 && px < o.x1 + 0.4 && pz > o.z0 - 0.4 && pz < o.z1 + 0.4)) continue;
      best = { x, z, dir, c };
    }
  }
  return best || { x: tx, z: tz - 2, dir: 1 };
}

function signBoard(text, color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 82px system-ui'; g.fillText(text, 512, 68, 980);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: t, color: '#cfcfcf' });
}

// cartaz de oferta com o carro desenhado de perfil
function carPoster(title, price) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 240;
  const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#20415c'); sky.addColorStop(1, '#0d1620');
  g.fillStyle = sky; g.fillRect(0, 0, 384, 240);
  g.fillStyle = '#c9ced4'; g.beginPath(); g.moveTo(40, 165);
  for (const [x, y] of [[48, 128], [100, 118], [140, 80], [250, 80], [300, 116], [348, 126], [352, 165]]) g.lineTo(x, y);
  g.fill();
  g.fillStyle = '#152535'; g.beginPath(); g.moveTo(118, 118); g.lineTo(148, 90); g.lineTo(243, 90); g.lineTo(278, 118); g.fill();
  for (const x of [105, 290]) for (const [r, f] of [[30, '#0b0c0e'], [13, '#aeb4ba']]) { g.fillStyle = f; g.beginPath(); g.arc(x, 166, r, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = '800 34px system-ui'; g.textAlign = 'center'; g.fillText(title, 192, 44);
  g.fillStyle = '#ffd23f'; g.fillText(price, 192, 228);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: t, color: '#cfcfcf' });
}

// devolve o ponto na calçada onde o jogador interage
export function storefront(scene, tx, tz, name, color, goods) {
  const { x, z, dir } = spot(tx, tz), g = new THREE.Group();
  taken.push([x, z]);
  const box = (w, h, d, m, bx, by, bz, r = 0) => {
    const o = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m);
    o.position.set(bx, by, bz); g.add(o); return o;
  };
  box(8.4, 4.2, 0.12, wall, 0, 2.1, 0.06);
  box(5.2, 2.7, 0.02, dark, -1.3, 1.55, 0.13);                       // fundo da vitrine
  box(5.2, 0.06, 0.3, lit, -1.3, 2.86, 0.3);
  box(1.7, 2.8, 0.1, wood, 2.8, 1.4, 0.15);                          // porta
  box(1.1, 1.6, 0.02, glass, 2.8, 1.7, 0.22);
  box(0.06, 0.4, 0.06, metal, 2.25, 1.25, 0.25);
  if (goods === 'guns') {
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 3; k++) {
        const gx = -2.9 + k * 1.6, gy = 0.95 + row * 0.7;
        box(0.75, 0.13, 0.08, metal, gx, gy, 0.2, 0.02);             // corpo
        box(0.55, 0.05, 0.05, metal, gx + 0.62, gy + 0.03, 0.2);     // cano
        box(0.36, 0.16, 0.07, row === 1 ? wood : dark, gx - 0.5, gy - 0.04, 0.2, 0.03);  // coronha
        box(0.1, 0.24, 0.06, dark, gx - 0.12, gy - 0.16, 0.2, 0.02);
        box(0.09, 0.28, 0.06, metal, gx + 0.14, gy - 0.18, 0.2, 0.02);
      }
  } else if (goods === 'cars') {
    for (const [k, title, price] of [[-2.65, 'SABIÁ 1.0', 'R$ 4.000'], [0.05, 'TUCANO SUV', 'R$ 22.000']]) {
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), carPoster(title, price));
      poster.position.set(k, 1.6, 0.16); g.add(poster);
    }
  } else {
    box(3.4, 0.9, 0.3, wood, -1.3, 0.65, 0.3, 0.03);                 // balcão
    for (let k = 0; k < 4; k++) box(0.7, 0.9, 0.04, k % 2 ? wall : lit, -3.1 + k * 1.2, 1.9, 0.16);
  }
  box(5.2, 2.7, 0.02, glass, -1.3, 1.55, 0.5);
  for (const bx of [-3.93, -1.3, 1.33]) box(0.1, 2.8, 0.1, metal, bx, 1.55, 0.5);
  box(5.3, 0.3, 0.55, dark, -1.3, 0.15, 0.28);
  box(8.4, 0.16, 1.2, metal, 0, 3.15, 0.62);                         // marquise
  const s = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.95), signBoard(name, color));
  s.position.set(0, 3.75, 0.14); g.add(s);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  g.position.set(x, 0.1, z); g.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(g);
  return [x, z + dir * 1.8];
}
