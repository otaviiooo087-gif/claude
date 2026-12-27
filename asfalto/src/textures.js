// Texturas geradas em canvas na própria máquina: nada é baixado.
import * as THREE from 'three';

let seed = 99;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function noise(g, s, n, alpha, max = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * alpha})` : `rgba(255,255,255,${r() * alpha})`;
    g.fillRect(r() * s, r() * s, 1 + r() * max, 1 + r() * max);
  }
}

// um azulejo de fachada = uma janela (4 m x 3,6 m)
function home(g, s) {
  g.fillStyle = '#eee'; g.fillRect(0, 0, s, s); noise(g, s, 1800, 0.12);
  g.fillStyle = '#bbb'; g.fillRect(0, s - 12, s, 12);                 // laje
  g.fillStyle = '#fafafa'; g.fillRect(30, 26, 68, 74);                // moldura
  const grad = g.createLinearGradient(30, 26, 98, 100);
  grad.addColorStop(0, '#5d7f99'); grad.addColorStop(0.5, '#1d2c3a'); grad.addColorStop(1, '#40586b');
  g.fillStyle = grad; g.fillRect(36, 32, 56, 62);
  g.fillStyle = '#ddd'; g.fillRect(62, 32, 4, 62);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(28, 100, 72, 6);
  g.fillStyle = '#c9c4ba'; g.fillRect(26, 98, 76, 5);                 // peitoril
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(40, 36, 8, 26);    // brilho
  g.fillStyle = '#b8b2a6'; g.fillRect(36, 58, 56, 3);
  const streak = g.createLinearGradient(0, 104, 0, 120);              // marca de chuva
  streak.addColorStop(0, 'rgba(60,50,40,.25)'); streak.addColorStop(1, 'rgba(60,50,40,0)');
  g.fillStyle = streak; g.fillRect(34, 104, 60, 16);
}
function tower(g, s) {
  const grad = g.createLinearGradient(0, 0, s, s);
  grad.addColorStop(0, '#8fb0c8'); grad.addColorStop(0.45, '#2c4256'); grad.addColorStop(1, '#5a7890');
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
  g.fillStyle = '#d5d8da'; g.fillRect(0, s - 26, s, 26);
  g.fillStyle = '#c3c7ca'; g.fillRect(0, 0, 6, s); g.fillRect(62, 0, 4, s);
  noise(g, s, 500, 0.12);
}

export function makeMaterials() {
  const std = (map, roughness = 0.9, metalness = 0) =>
    new THREE.MeshStandardMaterial({ map, roughness, metalness, vertexColors: true });
  return {
    plain: { mat: std(null, 0.85), u: 1, v: 1 },
    brick: { mat: std(canvas(128, (g, s) => {                      // tijolo baiano aparente
      g.fillStyle = '#c9c2b8'; g.fillRect(0, 0, s, s);
      for (let row = 0, y = 2; y < s; y += 16, row++)
        for (let x = (row % 2) * -16; x < s; x += 32) {
          const t = 190 + r() * 50;
          g.fillStyle = `rgb(${t},${t * 0.52},${t * 0.32})`; g.fillRect(x, y, 29, 13);
          g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 3; k < 13; k += 4) g.fillRect(x + 1, y + k, 27, 1);
        }
      noise(g, s, 900, 0.2);
    }), 0.95), u: 2.2, v: 2.2 },
    home: { mat: std(canvas(128, home), 0.75), u: 4, v: 3.6 },
    tower: { mat: std(canvas(128, tower), 0.25, 0.45), u: 4, v: 3.6 },
    asphalt: { mat: std(canvas(256, (g, s) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, s, s); noise(g, s, 9000, 0.3); }), 0.82), u: 12, v: 12 },
    walk: { mat: std(canvas(256, (g, s) => {
      g.fillStyle = '#ddd'; g.fillRect(0, 0, s, s); noise(g, s, 4000, 0.15);
      g.strokeStyle = '#999'; g.lineWidth = 2;
      for (let i = 0; i <= s; i += 64) { g.strokeRect(i, -2, 0.1, s + 4); g.strokeRect(-2, i, s + 4, 0.1); }
    })), u: 6, v: 6 },
    sand: { mat: std(canvas(256, (g, s) => { g.fillStyle = '#eee'; g.fillRect(0, 0, s, s); noise(g, s, 7000, 0.14); }), 1), u: 8, v: 8 },
    grass: { mat: std(canvas(256, (g, s) => { g.fillStyle = '#ccc'; g.fillRect(0, 0, s, s); noise(g, s, 8000, 0.25, 3); }), 1), u: 14, v: 14 },
  };
}

// relevo de ondas para o mar
export function waterNormals() {
  const s = 128, data = new Uint8Array(s * s * 4), k = (Math.PI * 2) / s;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const nx = Math.cos((x * 3 + y) * k) * 0.25 + Math.cos((x * 7 - y * 5) * k) * 0.15;
      const ny = Math.cos((y * 4 - x) * k) * 0.25 + Math.cos((x * 5 + y * 9) * k) * 0.12;
      data.set([128 + nx * 127, 128 + ny * 127, 255, 255], (y * s + x) * 4);
    }
  const t = new THREE.DataTexture(data, s, s);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
