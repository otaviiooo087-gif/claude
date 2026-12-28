// Interior visto pelo motorista: painel com velocímetro que funciona, central multimídia, console e câmbio.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createCockpit() {
  const std = (color, roughness, metalness = 0.1, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const leather = std('#1d1e22', 0.75), soft = std('#2b2d33', 0.55), trim = std('#c9ced4', 0.22, 0.95), wood = std('#4a2e1c', 0.3, 0.2), gloss = std('#08090b', 0.12, 0.4);
  const root = new THREE.Group();
  const box = (w, h, d, mat, x, y, z, r = 0.015) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat); m.position.set(x, y, z); root.add(m); return m; };
  const screen = (w, h, px, py) => {
    const c = document.createElement('canvas'); c.width = px; c.height = py;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    m.rotation.order = 'YXZ'; m.rotation.y = Math.PI; root.add(m);
    return { m, g: c.getContext('2d'), t };
  };
  // posições em relação aos olhos do motorista; +x aqui é o meio do carro
  box(1.66, 0.11, 0.42, leather, 0.37, -0.43, 0.82, 0.05);                 // tampo do painel
  box(1.6, 0.2, 0.12, soft, 0.37, -0.57, 0.66, 0.04);
  box(1.58, 0.028, 0.02, wood, 0.37, -0.505, 0.598);
  box(1.58, 0.006, 0.022, trim, 0.37, -0.487, 0.598);
  box(0.36, 0.05, 0.14, leather, 0, -0.355, 0.66, 0.02);                  // cobertura dos instrumentos
  const cluster = screen(0.3, 0.11, 512, 188); cluster.m.position.set(0, -0.425, 0.6); cluster.m.rotation.x = 0.12;
  box(0.34, 0.2, 0.03, gloss, 0.37, -0.45, 0.6, 0.012);
  const media = screen(0.3, 0.165, 384, 210); media.m.position.set(0.37, -0.45, 0.582);
  for (const x of [-0.3, 0.14, 0.6, 1.05]) {                              // saídas de ar
    box(0.13, 0.07, 0.02, gloss, x, -0.56, 0.6);
    for (let k = -2; k <= 2; k++) box(0.115, 0.004, 0.012, trim, x, -0.56 + k * 0.012, 0.588, 0.001);
  }
  box(0.28, 0.14, 0.62, soft, 0.37, -0.78, 0.28, 0.04);                   // console central
  box(0.24, 0.008, 0.3, gloss, 0.37, -0.708, 0.32, 0.003);
  const lever = box(0.03, 0.15, 0.03, trim, 0.37, -0.65, 0.34, 0.012); lever.rotation.x = -0.25;
  box(0.065, 0.055, 0.075, leather, 0.37, -0.57, 0.36, 0.028);
  for (const x of [0.32, 0.42]) { const cup = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 24), trim); cup.rotation.x = Math.PI / 2; cup.position.set(x, -0.7, 0.13); root.add(cup); }
  for (let k = 0; k < 3; k++) { const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 20), trim); knob.rotation.x = Math.PI / 2; knob.position.set(0.3 + k * 0.07, -0.585, 0.59); root.add(knob); }
  for (const x of [-0.45, 1.19]) {                                        // forro das portas
    box(0.05, 0.3, 1.1, soft, x, -0.6, 0.15, 0.02); box(0.07, 0.05, 0.8, leather, x + (x < 0 ? 0.02 : -0.02), -0.5, 0.1, 0.02);
    box(0.02, 0.014, 0.16, trim, x + (x < 0 ? 0.05 : -0.05), -0.46, 0.34, 0.004);
  }

  let timer = 0;
  function draw(kmh, clock) {
    const g = cluster.g;
    g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 188);
    const dial = (cx, value, max, label, red) => {
      g.lineWidth = 10; g.strokeStyle = '#1c2530'; g.beginPath(); g.arc(cx, 100, 72, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
      const end = Math.PI * (0.75 + 1.5 * Math.min(1, value / max));
      g.strokeStyle = red; g.beginPath(); g.arc(cx, 100, 72, Math.PI * 0.75, end); g.stroke();
      g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(cx, 100); g.lineTo(cx + Math.cos(end) * 64, 100 + Math.sin(end) * 64); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 30px system-ui'; g.textAlign = 'center'; g.fillText(Math.round(value), cx, 140); g.font = '600 16px system-ui'; g.fillStyle = '#8fa1b3'; g.fillText(label, cx, 162);
    };
    dial(105, kmh, 180, 'km/h', '#35c7ff');
    dial(407, kmh ? 1.5 + ((kmh % 42) / 42) * 4.5 : 0.8, 8, 'x1000 rpm', '#ff5c4d');
    g.fillStyle = '#fff'; g.font = '800 44px system-ui'; g.textAlign = 'center'; g.fillText(kmh < 1 ? 'N' : String(Math.min(5, 1 + Math.floor(kmh / 32))), 256, 100);
    g.fillStyle = '#2ecc71'; g.fillRect(216, 128, 70, 8);
    cluster.t.needsUpdate = true;
    const m = media.g;
    const sky = m.createLinearGradient(0, 0, 0, 210); sky.addColorStop(0, '#132a44'); sky.addColorStop(1, '#0a1220');
    m.fillStyle = sky; m.fillRect(0, 0, 384, 210);
    m.fillStyle = '#fff'; m.font = '700 26px system-ui'; m.textAlign = 'left'; m.fillText(clock, 18, 36);
    m.font = '600 18px system-ui'; m.fillStyle = '#9fd0ff'; m.fillText('NAVEGAÇÃO', 18, 66);
    m.strokeStyle = '#3d5a7a'; m.lineWidth = 9;
    for (const y of [100, 140, 180]) { m.beginPath(); m.moveTo(18, y); m.lineTo(366, y); m.stroke(); }
    for (const x of [70, 170, 290]) { m.beginPath(); m.moveTo(x, 80); m.lineTo(x, 196); m.stroke(); }
    m.strokeStyle = '#ff5cf0'; m.lineWidth = 5; m.beginPath(); m.moveTo(70, 196); m.lineTo(70, 140); m.lineTo(170, 140); m.lineTo(170, 100); m.lineTo(300, 100); m.stroke();
    media.t.needsUpdate = true;
  }

  return {
    // c: carro do jogador visto por dentro (ou null para esconder)
    update(dt, c, clock) {
      root.visible = !!c;
      if (!c) return;
      if (root.parent !== c.mesh) { c.mesh.add(root); timer = 0; }
      root.position.copy(c.eye); root.position.y += 0.14; root.position.z -= 0.03;
      if ((timer -= dt) <= 0) { timer = 0.12; draw(Math.abs(c.v) * 3.6, clock); }
    },
  };
}
