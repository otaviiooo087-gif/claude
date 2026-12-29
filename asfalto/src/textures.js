// Materiais PBR do jogo. Cor, relevo (normal) e rugosidade saem do mesmo mapa de alturas;
// o tijolo usa fotos (assets/tex). Escala em metros: cada textura cobre u x v metros.
import * as THREE from 'three';
import waterUrl from '../assets/tex/waternormals.jpg';
import asphaltC from '../assets/tex/asphalt_c.jpg';
import asphaltN from '../assets/tex/asphalt_n.jpg';
import asphaltR from '../assets/tex/asphalt_r.jpg';
import sandC from '../assets/tex/sand_c.jpg';
import sandN from '../assets/tex/sand_n.jpg';
import sandR from '../assets/tex/sand_r.jpg';
import brickC from '../assets/tex/brick_c.jpg';
import brickN from '../assets/tex/brick_n.jpg';
import brickR from '../assets/tex/brick_r.jpg';
import barkC from '../assets/tex/bark_c.jpg';
import barkN from '../assets/tex/bark_n.jpg';
import barkR from '../assets/tex/bark_r.jpg';
import plasterC from '../assets/tex/plaster_c.jpg';
import plasterN from '../assets/tex/plaster_n.jpg';
import concreteC from '../assets/tex/concrete_c.jpg';
import concreteN from '../assets/tex/concrete_n.jpg';
import rockC from '../assets/tex/rock_c.jpg';
import rockN from '../assets/tex/rock_n.jpg';
import grassC from '../assets/tex/grass_c.jpg';
import grassN from '../assets/tex/grass_n.jpg';
import roofC from '../assets/tex/roof_c.jpg';
import roofN from '../assets/tex/roof_n.jpg';
import zincC from '../assets/tex/zinc_c.jpg';
import zincN from '../assets/tex/zinc_n.jpg';

const photo = (c, n, r) => ({ map: image(c, 'jpeg', true), normalMap: image(n, 'jpeg'), roughnessMap: r ? image(r, 'jpeg') : null });

let seed = 99;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function setup(t, srgb) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
export const image = (data, type, srgb) => setup(new THREE.TextureLoader().load(`data:image/${type};base64,${data}`), srgb);

function canvas(size, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d', { willReadFrequently: true }), size);
  return setup(new THREE.CanvasTexture(c), srgb);
}
// mapa de normais a partir das alturas (canal vermelho de um canvas)
function normals(height, strength) {
  const s = height.image.width, src = height.image.getContext('2d').getImageData(0, 0, s, s).data;
  const out = new ImageData(s, s), h = (x, y) => src[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
      out.data.set([128 + (dx / l) * 127, 128 + (dy / l) * 127, 128 + (1 / l) * 127, 255], i);
    }
  return canvas(s, (g) => g.putImageData(out, 0, 0), false);
}
// ruído suave que repete sem emenda
function fbm(s, octaves, base = 4) {
  const out = new Float32Array(s * s);
  for (let o = 0, n = base, amp = 1; o < octaves; o++, n *= 2, amp *= 0.55) {
    const grid = Float32Array.from({ length: n * n }, r);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const fx = (x / s) * n, fy = (y / s) * n, ix = fx | 0, iy = fy | 0;
        const tx = (fx - ix) ** 2 * (3 - 2 * (fx - ix)), ty = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
        const at = (a, b) => grid[(b % n) * n + (a % n)];
        out[y * s + x] += amp * ((at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty);
      }
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return out.map((v) => (v - lo) / (hi - lo));
}
// pinta um canvas pixel a pixel: f(i) devolve [r,g,b]
const paint = (s, f, srgb) => canvas(s, (g) => {
  const img = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const c = f(i); img.data.set([c[0], c[1], c[2], 255], i * 4); }
  g.putImageData(img, 0, 0);
}, srgb);
const gray = (v) => [v, v, v];

// pedra portuguesa de Ipanema: pedrinhas irregulares, desenho geométrico preto e branco
function mosaic(s) {
  const cells = 96, size = s / cells;
  const jit = Array.from({ length: cells * cells }, () => [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3, r()]);
  const black = (u, v) => {
    const a = ((u * 4) % 1) - 0.5, b = ((v * 4) % 1) - 0.5, odd = (Math.floor(u * 4) + Math.floor(v * 4)) % 2;
    const d = Math.max(Math.abs(a), Math.abs(b));                 // quadrados concêntricos alternados
    return odd ? d < 0.17 || d > 0.4 : d > 0.24 && d < 0.34;
  };
  const stone = (ctx, height) => {
    for (let y = 0; y < cells; y++)
      for (let x = 0; x < cells; x++) {
        const [jx, jy, t] = jit[y * cells + x], dark = black((x + 0.5) / cells, (y + 0.5) / cells);
        const tone = dark ? 38 + t * 26 : 196 + t * 40;
        ctx.fillStyle = height ? `rgb(${170 + t * 80},0,0)` : `rgb(${tone},${tone * 0.985},${tone * 0.95})`;
        ctx.beginPath();
        ctx.roundRect((x + jx * 0.5) * size + 0.6, (y + jy * 0.5) * size + 0.6, size - 1.2 + jx * 2, size - 1.2 + jy * 2, size * 0.28);
        ctx.fill();
      }
  };
  const height = canvas(s, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, s, s); stone(g, true); }, false);
  return {
    map: canvas(s, (g) => { g.fillStyle = '#8d877b'; g.fillRect(0, 0, s, s); stone(g, false); }),
    normalMap: normals(height, 2.2),
  };
}
// pastilha cerâmica das fachadas
function tiles(s, n, grout) {
  const tone = Array.from({ length: n * n }, () => 225 + r() * 30), c = s / n;
  const draw = (g, height) => {
    g.fillStyle = height ? '#000' : grout; g.fillRect(0, 0, s, s);
    tone.forEach((t, i) => { g.fillStyle = height ? '#c00' : `rgb(${t},${t},${t})`; g.fillRect((i % n) * c + 1.5, Math.floor(i / n) * c + 1.5, c - 3, c - 3); });
  };
  return { map: canvas(s, (g) => draw(g)), normalMap: normals(canvas(s, (g) => draw(g, true), false), 1.5) };
}
function home(s) {                       // janela pintada das construções distantes
  const paintWin = (g) => {
    g.fillStyle = '#e8e6e2'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#bdb9b2'; g.fillRect(0, s * 0.9, s, s * 0.1);
    g.fillStyle = '#f7f6f3'; g.fillRect(s * 0.22, s * 0.2, s * 0.56, s * 0.58);
    const grad = g.createLinearGradient(s * 0.25, s * 0.2, s * 0.75, s * 0.75);
    grad.addColorStop(0, '#54707f'); grad.addColorStop(0.5, '#141e26'); grad.addColorStop(1, '#3a4b55');
    g.fillStyle = grad; g.fillRect(s * 0.26, s * 0.24, s * 0.48, s * 0.5);
    g.fillStyle = '#cfd2d2'; g.fillRect(s * 0.49, s * 0.24, s * 0.02, s * 0.5); g.fillRect(s * 0.26, s * 0.45, s * 0.48, s * 0.015);
    g.fillStyle = '#b7b1a5'; g.fillRect(s * 0.2, s * 0.77, s * 0.6, s * 0.04);
    const streak = g.createLinearGradient(0, s * 0.81, 0, s * 0.95);
    streak.addColorStop(0, 'rgba(60,50,40,.28)'); streak.addColorStop(1, 'rgba(60,50,40,0)');
    g.fillStyle = streak; g.fillRect(s * 0.25, s * 0.81, s * 0.5, s * 0.14);
  };
  const map = canvas(s, paintWin);
  return { map, normalMap: normals(canvas(s, paintWin, false), 1.2) };
}
// pele de vidro: 4 janelas por 2 andares, cada uma com seu reflexo, persiana ou luz acesa
function tower(s) {
  return { map: canvas(s, (g) => {
    const cw = s / 4, ch = s / 2;
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 4; x++) {
        const tone = 0.85 + r() * 0.3, grad = g.createLinearGradient(x * cw, y * ch, (x + 0.6) * cw, (y + 1) * ch);
        grad.addColorStop(0, `rgb(${150 * tone},${180 * tone},${205 * tone})`); grad.addColorStop(0.5, `rgb(${48 * tone},${68 * tone},${88 * tone})`); grad.addColorStop(1, `rgb(${88 * tone},${116 * tone},${140 * tone})`);
        g.fillStyle = grad; g.fillRect(x * cw, y * ch, cw, ch);
        const kind = r();
        if (kind < 0.2) { g.fillStyle = '#d8d6ce'; g.fillRect(x * cw, y * ch, cw, ch * (0.2 + r() * 0.4)); }                 // persiana
        else if (kind < 0.27) { g.fillStyle = 'rgba(255,220,150,.45)'; g.fillRect(x * cw, y * ch, cw, ch * 0.82); }       // luz acesa
        g.fillStyle = 'rgba(210,220,228,.9)'; g.fillRect(x * cw, y * ch, cw * 0.04, ch);
        g.fillStyle = '#8d969d'; g.fillRect(x * cw, (y + 0.82) * ch, cw, ch * 0.18);                                      // faixa da laje
        g.fillStyle = '#c6cbd0'; g.fillRect(x * cw, (y + 0.82) * ch, cw, ch * 0.025);
      }
  }) };
}
// escorridos de chuva e sujeira que sobe da calçada (transparente)
function grime(s) {
  return canvas(s, (g) => {
    for (let i = 0; i < 130; i++) {
      const x = r() * s, len = s * (0.15 + r() * 0.75), grad = g.createLinearGradient(0, 0, 0, len);
      grad.addColorStop(0, `rgba(48,38,28,${0.18 + r() * 0.3})`); grad.addColorStop(1, 'rgba(48,38,28,0)');
      g.fillStyle = grad; g.fillRect(x, 0, 1 + r() * s * 0.025, len);
    }
  });
}
// pichações e um grafite, todos inventados
function paintwall(s) {
  return canvas(s, (g) => {
    const tags = ['VRAU 99', 'SÓ FÉ', 'ZN CREW', 'PAZ NA QUEBRADA', 'TMJ', 'É NÓIS'];
    g.textAlign = 'center'; g.lineJoin = 'round';
    tags.forEach((text, i) => {
      const cx = s * (0.25 + (i % 2) * 0.5), cy = s * (0.16 + Math.floor(i / 2) * 0.33);
      g.save(); g.translate(cx, cy); g.rotate((r() - 0.5) * 0.14);
      g.font = `900 ${s * (text.length > 9 ? 0.052 : 0.1)}px Impact, sans-serif`;
      if (i % 3 === 0) { g.lineWidth = s * 0.02; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = `hsl(${r() * 360},80%,55%)`; }
      else g.fillStyle = ['#16181a', '#1b2a44', '#6e1b1b'][i % 3];
      g.fillText(text, 0, 0); g.restore();
    });
  });
}

// folha recortada: folíolos de coqueiro ou um cacho de folhas de amendoeira
function frond(s) {
  return canvas(s, (g) => {
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const u = i / 90, x = u * s, len = s * 0.46 * Math.sin(Math.PI * (0.12 + u * 0.86));
      for (const side of [-1, 1]) {
        g.strokeStyle = `hsl(${82 + r() * 22},${45 + r() * 20}%,${20 + r() * 16}%)`;
        g.lineWidth = s * 0.009;
        g.beginPath(); g.moveTo(x, s / 2);
        g.quadraticCurveTo(x + s * 0.06, s / 2 + side * len * 0.55, x + s * (0.12 + r() * 0.04), s / 2 + side * len);
        g.stroke();
      }
    }
    g.strokeStyle = '#8a8a3c'; g.lineWidth = s * 0.018; g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s * 0.98, s / 2); g.stroke();
  });
}
function cluster(s) {
  return canvas(s, (g) => {
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * s * 0.42;
      g.save(); g.translate(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d); g.rotate(r() * 6.28);
      g.fillStyle = `hsl(${80 + r() * 35},${40 + r() * 20}%,${18 + r() * 20}%)`;
      g.beginPath(); g.ellipse(0, 0, s * 0.045, s * 0.022, 0, 0, 6.28); g.fill();
      g.restore();
    }
  });
}

export function makeMaterials() {
  const std = ({ map = null, normalMap = null, roughnessMap = null }, roughness = 0.9, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: roughnessMap ? 1 : roughness, metalness, vertexColors: true, ...extra });
  const m = (mat, u, v = u) => ({ mat, u, v });
  const leaves = (map) => std({ map }, 0.75, 0, { alphaTest: 0.45, side: THREE.DoubleSide });
  return {
    plain: m(std(photo(plasterC, plasterN), 0.86), 2.5),
    brick: m(std(photo(brickC, brickN, brickR), 0.95), 2),
    home: m(std(home(512), 0.6), 4, 3.6),
    tower: m(std(tower(1024), 0.1, 0.75, { envMapIntensity: 1.5 }), 6.4, 7.2),
    grime: m(std({ map: grime(256) }, 1, 0, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 1),
    picho: m(std({ map: paintwall(1024) }, 0.9, 0, { alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -3 }), 1),
    asphalt: m(std(photo(asphaltC, asphaltN, asphaltR), 0.9, 0, { color: new THREE.Color().setScalar(3) }), 4),
    walk: m(std(mosaic(1024), 0.62), 8),
    concrete: m(std(photo(concreteC, concreteN), 0.88), 3),
    rock: m(std(photo(rockC, rockN), 0.95, 0, { color: new THREE.Color().setScalar(1.7) }), 28),
    sand: m(std(photo(sandC, sandN, sandR), 1, 0, { color: new THREE.Color(2, 2.15, 2.4), normalScale: new THREE.Vector2(0.55, 0.55) }), 3),
    grass: m(std(photo(grassC, grassN), 1), 4),
    telha: m(std(photo(roofC, roofN), 0.8), 2.2),
    zinco: m(std(photo(zincC, zincN), 0.5, 0.35), 1.6),
    tile: m(std(tiles(512, 16, '#9a958c'), 0.32), 1.6),
    glass: m(std({}, 0.04, 0.9, { envMapIntensity: 1.6 }), 1),
    metal: m(std({}, 0.35, 0.8), 1),
    bark: m(std(photo(barkC, barkN, barkR), 1, 0, { color: new THREE.Color().setScalar(2) }), 1.2, 1),
    frond: m(leaves(frond(512)), 1),
    leaves: m(leaves(cluster(512)), 1),
  };
}

// ondas do mar (foto do three.js)
export const waterNormals = () => image(waterUrl, 'jpeg');
