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

  // volante com as mãos, retrovisor, colunas, teto, bancos e luz ambiente
  const skin = std('#8d5a3b', 0.65), sleeve = std('#17181a', 0.85), stitch = std('#b8342c', 0.6), fabric = std('#3a3d44', 0.95), glow = new THREE.MeshBasicMaterial({ color: '#35c7ff', toneMapped: false });
  const mesh = (geo, mat, parent, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const wheel = new THREE.Group(); wheel.position.set(0, -0.56, 0.49); wheel.rotation.x = -0.38; wheel.scale.setScalar(0.9); root.add(wheel);
  const spin = new THREE.Group(); wheel.add(spin);
  mesh(new THREE.TorusGeometry(0.19, 0.025, 12, 40), leather, spin, 0, 0, 0);
  mesh(new THREE.TorusGeometry(0.19, 0.004, 6, 60), stitch, spin, 0, 0, -0.026);
  for (const a of [0, Math.PI, -Math.PI / 2]) mesh(new RoundedBoxGeometry(0.17, 0.035, 0.025, 2, 0.012), soft, spin, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0).rotation.z = a;
  mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 24).rotateX(Math.PI / 2), gloss, spin, 0, 0, 0);
  mesh(new THREE.TorusGeometry(0.024, 0.004, 8, 24), trim, spin, 0, 0, -0.019);
  for (const s of [-1, 1]) {
    mesh(new THREE.CapsuleGeometry(0.03, 0.04, 4, 10), skin, spin, s * 0.185, 0.035, -0.012);
    for (let k = 0; k < 3; k++) mesh(new THREE.CapsuleGeometry(0.0095, 0.045, 3, 8), skin, spin, s * 0.178, 0.01 + k * 0.022, -0.038).rotation.z = Math.PI / 2 + s * 0.2;
    const arm = mesh(new THREE.CapsuleGeometry(0.036, 0.3, 4, 10), sleeve, root, s * 0.21, -0.66, 0.3);
    arm.rotation.x = 1.0; arm.rotation.z = s * 0.22;
  }
  box(0.2, 0.065, 0.025, gloss, 0.37, 0.1, 0.62, 0.02); box(0.18, 0.05, 0.008, std('#9fb6c4', 0.04, 0.95), 0.37, 0.1, 0.605, 0.015); box(0.015, 0.09, 0.015, gloss, 0.37, 0.17, 0.63);
  for (const x of [-0.5, 1.24]) { const pillar = box(0.075, 0.72, 0.075, fabric, x, -0.1, 0.62, 0.03); pillar.rotation.x = -0.62; }
  box(1.8, 0.05, 0.55, fabric, 0.37, 0.24, 0.12, 0.02);                                 // forro do teto
  for (const x of [0.05, 0.7]) box(0.46, 0.015, 0.16, soft, x, 0.205, 0.36, 0.006);      // quebra-sol
  box(1.54, 0.008, 0.008, glow, 0.37, -0.522, 0.596, 0.001);                            // luz ambiente
  for (const x of [-0.42, 1.16]) box(0.008, 0.008, 0.85, glow, x, -0.46, 0.12, 0.001);
  box(0.46, 0.14, 0.5, leather, 0.74, -0.86, -0.05, 0.06); box(0.46, 0.6, 0.13, leather, 0.74, -0.52, -0.34, 0.06); box(0.22, 0.17, 0.09, leather, 0.74, -0.14, -0.35, 0.04);   // banco do passageiro
  for (const x of [0.62, 0.86]) box(0.006, 0.55, 0.01, stitch, x, -0.52, -0.27, 0.002);
  for (const x of [-0.42, 1.16]) mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.015, 24).rotateZ(Math.PI / 2), gloss, root, x, -0.72, 0.42);   // alto-falantes
  box(1.7, 0.04, 1.3, std('#141517', 0.95), 0.37, -1.05, 0.1);                           // assoalho

  // ---------- moto: tanque, guidão, painel, retrovisores e mãos ----------
  const bike = new THREE.Group();
  {
    const tube = (a, b, r, mat) => { const va = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(va); const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat, bike, 0, 0, 0); m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
    tube([-0.36, -0.46, 0.5], [0.36, -0.46, 0.5], 0.016, gloss);
    for (const s of [-1, 1]) {
      tube([s * 0.25, -0.46, 0.5], [s * 0.37, -0.46, 0.48], 0.027, leather);
      mesh(new THREE.CapsuleGeometry(0.036, 0.05, 4, 10), sleeve, bike, s * 0.31, -0.455, 0.49).rotation.z = Math.PI / 2;
      tube([s * 0.3, -0.48, 0.45], [s * 0.34, -0.68, 0.12], 0.035, sleeve);
      tube([s * 0.24, -0.45, 0.53], [s * 0.36, -0.46, 0.55], 0.006, trim);
      tube([s * 0.27, -0.45, 0.53], [s * 0.37, -0.29, 0.56], 0.008, gloss);
      mesh(new THREE.SphereGeometry(0.06, 20, 12).scale(1.3, 0.75, 0.5), gloss, bike, s * 0.39, -0.28, 0.56);
      mesh(new THREE.PlaneGeometry(0.12, 0.066).rotateY(Math.PI), std('#9fb6c4', 0.04, 0.95), bike, s * 0.39, -0.28, 0.525);
      tube([s * 0.09, -0.48, 0.55], [s * 0.09, -0.85, 0.68], 0.028, trim);
    }
    const paint = std('#b3101a', 0.22, 0.6);
    mesh(new THREE.SphereGeometry(0.19, 28, 18).scale(0.95, 0.62, 1.55), paint, bike, 0, -0.74, 0.22);
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24), trim, bike, 0, -0.62, 0.2);
    mesh(new RoundedBoxGeometry(0.2, 0.04, 0.12, 2, 0.015), gloss, bike, 0, -0.45, 0.56).rotation.x = -0.6;
  }
  const dash = screen(0.17, 0.095, 384, 214); root.remove(dash.m); bike.add(dash.m); dash.m.position.set(0, -0.405, 0.555); dash.m.rotation.x = 0.55;
  function drawBike(kmh, clock) {
    const g = dash.g;
    g.fillStyle = '#05070a'; g.fillRect(0, 0, 384, 214);
    g.lineWidth = 12; g.strokeStyle = '#1c2530'; g.beginPath(); g.arc(192, 150, 118, Math.PI, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ff6a13'; g.beginPath(); g.arc(192, 150, 118, Math.PI, Math.PI * (1 + Math.min(1, kmh / 160))); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 76px system-ui'; g.fillText(Math.round(kmh), 192, 138);
    g.font = '600 18px system-ui'; g.fillStyle = '#8fa1b3'; g.fillText('km/h', 192, 164);
    g.fillStyle = '#2ecc71'; g.font = '800 30px system-ui'; g.fillText(kmh < 1 ? 'N' : String(Math.min(5, 1 + Math.floor(kmh / 30))), 60, 196);
    g.fillStyle = '#fff'; g.font = '600 20px system-ui'; g.fillText(clock, 320, 196);
    g.fillStyle = '#35c7ff'; for (let i = 0; i < 6; i++) g.fillRect(150 + i * 15, 182, 10, 14);
    dash.t.needsUpdate = true;
  }

  let timer = 0, lastH = 0, turn = 0;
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
    // c: veículo do jogador visto por dentro (ou null para esconder)
    update(dt, c, clock) {
      const moto = c?.kind === 'moto';
      root.visible = !!c && !moto; bike.visible = !!moto;
      if (!c) return;
      const group = moto ? bike : root;
      if (group.parent !== c.mesh) { c.mesh.add(group); timer = 0; lastH = c.h; }
      if (moto) group.position.set(0, 1.66, -0.08);
      else { group.position.copy(c.eye); group.position.y += 0.14; group.position.z -= 0.03; }
      // o volante gira conforme o carro faz a curva
      const rate = Math.atan2(Math.sin(c.h - lastH), Math.cos(c.h - lastH)) / Math.max(dt, 0.001); lastH = c.h;
      turn += (THREE.MathUtils.clamp(rate * 1.1, -1.4, 1.4) - turn) * Math.min(1, dt * 8);
      spin.rotation.z = turn;
      if ((timer -= dt) <= 0) { timer = 0.12; (moto ? drawBike : draw)(Math.abs(c.v) * 3.6, clock); }
    },
  };
}
