// Mapa em tela cheia: ruas, bairros, locais com ícones, zoom, arrasto e marcação de destino.
const ICONS = {
  casa: ['#2ecc71', '🏠', 'Imóveis'], arma: ['#e74c3c', '🔫', 'Armaria'], carro: ['#3498db', '🚗', 'Carros'],
  sede: ['#9b59b6', '♛', 'Família'], empresa: ['#1abc9c', '🏪', 'Comércios'], servico: ['#f39c12', '★', 'Serviços'],
  aero: ['#5d6d7e', '✈', 'Aeroportos'], cartao: ['#f1c40f', '✉', 'Cartões'], missao: ['#ffd23f', '!', 'Objetivo'],
};
const AREAS = [['RIO DE JANEIRO', -75, -5, 30], ['Vila Aurora', 38, -180, 17], ['Morro da Esperança', 290, -120, 17], ['Orla', -80, 152, 17], ['Porto', -262, 92, 17], ['Favela do Morro', -250, -118, 15],
  ['Jardim Montenegro', 575, 48, 17], ['Resende', 820, -95, 22], ['Aparecida', 1500, -125, 22], ['São José dos Campos', 2190, -95, 22], ['VIA DUTRA', 1150, -58, 18], ['SÃO PAULO', 3175, 40, 30], ['Porto de Santos', 3200, 420, 22], ['FRONTEIRA', 3950, -10, 16], ['BOLÍVIA', 4620, -90, 30], ['Santa Rosa', 4620, 120, 17],
  ['Taubaté', 1160, -10, 20], ['Campo Grande', 3720, 110, 18], ['PARAGUAI', 4200, 130, 20], ['ILHAS CAYMAN', 5320, -170, 24], ['Casa da Família', 560, -108, 17], ['Fortaleza', 5320, -40, 17]];

export function createMap({ canvas, roads, points, player, route, onPick }) {
  const g = canvas.getContext('2d'), view = { x: -40, z: 0, s: 1.3 };
  let drag = null;
  const W = () => canvas.width, H = () => canvas.height;
  const px = (x) => W() / 2 + (x - view.x) * view.s, pz = (z) => H() / 2 + (z - view.z) * view.s;
  const world = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: view.x + ((e.clientX - r.left) / r.width - 0.5) * W() / view.s, z: view.z + ((e.clientY - r.top) / r.height - 0.5) * H() / view.s };
  };
  const zoom = (k) => (view.s = Math.min(3, Math.max(0.3, view.s * k)));
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 0.87); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = canvas.getBoundingClientRect(), k = W() / r.width / view.s;
    view.x -= (e.clientX - drag.x) * k; view.z -= (e.clientY - drag.y) * k;
    drag.moved += Math.hypot(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    const was = drag; drag = null;
    if (!was || was.moved > 6) return;
    const at = world(e), near = points().reduce((a, p) => { const d = Math.hypot(p.x - at.x, p.z - at.z); return d < a.d ? { p, d } : a; }, { p: null, d: 16 / view.s });
    onPick(near.p || { x: at.x, z: at.z, label: 'Ponto marcado' });
  });

  return {
    zoom, view,
    center() { const p = player.mesh.position; view.x = p.x; view.z = p.z; },
    draw() {
      const s = view.s;
      g.fillStyle = '#26313a'; g.fillRect(0, 0, W(), H());
      const area = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(px(x0), pz(z0), (x1 - x0) * s, (z1 - z0) * s); };
      area(-600, 169, 400, 440, '#1b4f72'); area(-350, 125, 200, 169, '#a89464');
      area(-350, -135, 200, 121, '#343f49'); area(205, -112, 370, -55, '#4a4038'); area(2930, -135, 3420, 215, '#343f49');
      area(470, 14, 680, 134, '#2f5139'); area(190, 15, 420, 135, '#46525c'); area(2660, 15, 2900, 135, '#46525c');
      area(2830, 305, 3470, 435, '#46525c'); area(2500, 437, 3900, 680, '#1b4f72'); area(3950, -250, 4900, 300, '#3d3a2c'); area(4450, -100, 4800, 130, '#5a4c36');
      area(2080, 139, 2300, 161, '#8d969e'); area(2900, 289, 3060, 311, '#8d969e'); area(4520, 149, 4800, 171, '#8d969e');
      area(4950, -320, 5700, 360, '#13809c'); area(5150, -130, 5500, 170, '#4f7a3f'); area(5200, -100, 5440, 70, '#8d8474'); area(5180, 119, 5460, 141, '#8d969e');
      for (const r of roads) area(r.x, r.z, r.x + r.w, r.z + r.d, '#c9ced4');
      area(180, 92, 430, 118, '#8d969e'); area(3560, 179, 3790, 201, '#8d969e'); area(4050, 185, 4290, 207, '#8d969e'); area(2650, 92, 2900, 118, '#8d969e');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [name, x, z, size] of AREAS) {
        g.font = `800 ${size}px system-ui`; g.lineWidth = 4; g.strokeStyle = '#0d1217cc'; g.strokeText(name, px(x), pz(z)); g.fillStyle = '#e8ecef'; g.fillText(name, px(x), pz(z));
      }
      const path = route();
      if (path.length) {
        g.strokeStyle = '#ff5cf0'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
        path.forEach((p, i) => (i ? g.lineTo(px(p.x), pz(p.z)) : g.moveTo(px(p.x), pz(p.z))));
        g.stroke();
      }
      const all = points().filter((p) => { const x = px(p.x), y = pz(p.z); return x > -20 && x < W() + 20 && y > -20 && y < H() + 20; });
      for (const p of all) {
        const [color, glyph] = ICONS[p.type], x = px(p.x), y = pz(p.z);
        g.fillStyle = color; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
        g.font = '600 12px system-ui'; g.fillStyle = '#fff'; g.fillText(glyph, x, y + 1);
      }
      // nomes: procura um lugar livre em volta do ícone
      const taken = all.map((p) => [px(p.x) - 11, pz(p.z) - 11, 22, 22]);
      const clash = (r) => taken.some((t) => r[0] < t[0] + t[2] && r[0] + r[2] > t[0] && r[1] < t[1] + t[3] && r[1] + r[3] > t[1]);
      g.font = '600 12px system-ui';
      for (const p of [...all].sort((a, b) => (a.type === 'cartao') - (b.type === 'cartao'))) {
        const x = px(p.x), y = pz(p.z), w = g.measureText(p.label).width + 6;
        for (const [dx, dy] of [[14, -8], [-w - 14, -8], [-w / 2, 13], [-w / 2, -29], [14, 9], [14, -25], [-w - 14, 9], [-w - 14, -25], [-w / 2, 29], [-w / 2, -45]]) {
          const r = [x + dx, y + dy, w, 16];
          if (clash(r)) continue;
          taken.push(r);
          g.fillStyle = '#0d1217d9'; g.fillRect(...r); g.fillStyle = ICONS[p.type][0]; g.fillRect(r[0], r[1], 2, 16);
          g.fillStyle = '#fff'; g.fillText(p.label, r[0] + w / 2 + 1, r[1] + 9);
          break;
        }
      }
      const at = player.mesh.position, h = player.car ? player.car.h : player.h;
      g.save(); g.translate(px(at.x), pz(at.z)); g.rotate(Math.PI - h); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fill(); g.stroke(); g.restore();
      // legenda e ajuda
      g.textAlign = 'left'; g.font = '600 13px system-ui';
      g.fillStyle = '#0d1217e6'; g.fillRect(8, 8, 128, Object.keys(ICONS).length * 22 + 8);
      Object.values(ICONS).forEach(([color, glyph, label], i) => {
        g.fillStyle = color; g.beginPath(); g.arc(24, 23 + i * 22, 9, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(glyph, 24, 24 + i * 22); g.textAlign = 'left'; g.fillText(label, 40, 24 + i * 22);
      });
      g.fillStyle = '#0d1217e6'; g.fillRect(8, H() - 30, 470, 22); g.fillStyle = '#cfd6dc';
      g.fillText('Toque num local para traçar a rota · arraste para mover · roda ou +/− para zoom', 16, H() - 19);
    },
  };
}
