import * as THREE from 'three';
import { buildWorld, nodes, roads, solids, rnd, ROAD } from './world.js';
import { Vehicle, makePerson, walk, collide } from './actors.js';
import { makeSky, SUN_DIR } from './sky.js';
import { initAudio, updateAudio, toggleMusic, beep } from './audio.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.5, 900);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
};
addEventListener('resize', resize); resize();

const HAZE_RIO = new THREE.Color('#b9d3ea'), HAZE_SP = new THREE.Color('#8b939d');
scene.fog = new THREE.Fog(HAZE_RIO.getHex(), 110, 640);
const sky = makeSky();
scene.add(sky.mesh);
// reflexos: uma foto do próprio céu
const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene();
skyScene.add(makeSky().mesh);
scene.environment = pmrem.fromScene(skyScene, 0.02, 1, 800).texture;
scene.environmentIntensity = 0.55;
const hemi = new THREE.HemisphereLight('#cfe4ff', '#6b6250', 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe8c2', 2.6);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 300 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const animateWorld = buildWorld(scene);

// garoa paulistana
const drops = new Float32Array(1500 * 3);
for (let i = 0; i < drops.length; i += 3) drops.set([(rnd() - 0.5) * 80, rnd() * 30, (rnd() - 0.5) * 80], i);
const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(drops, 3)),
  new THREE.PointsMaterial({ color: '#dbe7f3', size: 0.12 }));
scene.add(rain);

// ---------- personagens e veículos ----------
const player = { mesh: makePerson('#2a9d8f'), h: Math.PI / 2, car: null, phase: 0 };
player.mesh.position.set(-45, 0, 46); scene.add(player.mesh);
const parked = [
  new Vehicle(scene, 'car', -30, 45, Math.PI / 2, '#c1121f'),
  new Vehicle(scene, 'moto', -37, -18, 0, '#3a86ff'),
  new Vehicle(scene, 'car', 30, 105, Math.PI / 2, '#eeeeee'),
  new Vehicle(scene, 'moto', 862, 32, Math.PI / 2, '#ffbe0b'),
  new Vehicle(scene, 'taxi', 945, 45, Math.PI / 2),
  new Vehicle(scene, 'car', -230, 105, 0, '#3a0ca3'),
];

const traffic = [];
const colors = ['#457b9d', '#6a994e', '#9d4edd', '#343a40', '#e5e5e5', '#bc4749'];
for (let i = 0; i < 38; i++) {
  const sp = i % 2 === 0;
  const pool = nodes.filter((n) => (n.x > 500) === sp);
  const from = pool[Math.floor(rnd() * pool.length)], to = from.next[Math.floor(rnd() * from.next.length)];
  const kind = sp && i % 6 === 0 ? 'moto' : i % 5 === 0 ? 'taxi' : 'car';
  const t = 0.25 + rnd() * 0.5;
  const c = new Vehicle(scene, kind, from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t, 0, colors[i % 6]);
  if (c.rider) c.rider.visible = true;
  Object.assign(c, { from, to, cruise: kind === 'moto' ? 16 : 9 + rnd() * 4 });
  traffic.push(c);
}

const people = [];
for (let i = 0; i < 90; i++) {
  const sp = i % 2 === 0;
  const pool = nodes.filter((n) => (n.x > 500) === sp);
  const a = pool[Math.floor(rnd() * pool.length)], b = a.next.find((n) => Math.abs(n.x - a.x) < 200);
  const side = (rnd() < 0.5 ? -1 : 1) * (ROAD / 2 + 2), horiz = a.z === b.z;
  const p = {
    mesh: makePerson(colors[i % 6], sp ? '#222' : '#e9c46a', ['#c68863', '#8d5524', '#e0ac69', '#5c3a21'][i % 4]),
    a: { x: a.x + (horiz ? 0 : side), z: a.z + (horiz ? side : 0) },
    b: { x: b.x + (horiz ? 0 : side), z: b.z + (horiz ? side : 0) },
    t: rnd(), dir: 1, speed: 1.2 + rnd(), down: 0,
  };
  scene.add(p.mesh); people.push(p);
}

const cops = [];

// ---------- missões ----------
const MISSIONS = [
  { text: 'Pegue o carro vermelho (E)', x: -30, z: 45, pay: 0, done: () => !!player.car },
  { text: 'Leve a encomenda até o quiosque na orla', x: 60, z: 110, pay: 300 },
  { text: 'Vá até a praça dos arcos e pegue a moto azul', x: -37, z: -18, pay: 100, done: () => player.car === parked[1] },
  { text: 'Corra até a entrada da rodovia antes do tempo acabar', x: 190, z: -40, pay: 500, time: 40 },
  { text: 'Pegue a estrada até São Paulo e entregue no museu suspenso', x: 862, z: 0, pay: 900 },
  { text: 'O cliente chamou a polícia! Despiste as viaturas', pay: 1500, wanted: 2, done: () => wanted === 0, end: 'Fim do capítulo 1!' },
  { text: 'Capítulo 2: leve o envelope ao bairro oriental', x: 1125, z: -80, pay: 600 },
  { text: 'Pegue o táxi amarelo ao lado do parque', x: 945, z: 45, pay: 0, done: () => player.car?.kind === 'taxi' },
  { text: 'De táxi, leve o passageiro ao estádio paulistano', x: 937, z: 120, pay: 800, veh: 'taxi' },
  { text: 'Corrida de motoboy: passe por todos os pontos', route: [[825, 120], [825, -120], [1050, -120], [1200, 40], [1125, 200]], pay: 1500, time: 90 },
  { text: 'Volte ao Rio e busque a mala no porto', x: -300, z: 75, pay: 1200 },
  { text: 'Leve a mala até o estádio carioca', x: -225, z: 0, pay: 1000 },
  { text: 'Era uma armadilha! Despiste a polícia', pay: 3000, wanted: 3, done: () => wanted === 0, end: 'Fim do capítulo 2!' },
];
let mission = 0, step = 0, timer = 0, money = 0, wanted = 0, calm = 0, caught = 0, msgTime = 0;

const marker = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 30, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
scene.add(marker);

function say(text, secs = 2.5) { $('msg').textContent = text; msgTime = secs; }
function startMission(i) {
  mission = i;
  const m = MISSIONS[i];
  step = 0;
  marker.visible = !!m && (m.x !== undefined || !!m.route);
  if (!m) { $('mission').textContent = 'Modo livre: explore e ache os cartões-postais.'; return; }
  if (marker.visible) placeMarker(m);
  timer = m.time || 0;
  if (m.wanted) wanted = m.wanted;
}
const target = (m) => (m.route ? m.route[step] : [m.x, m.z]);
function placeMarker(m) { const [x, z] = target(m); marker.position.set(x, 15, z); }

function updateMission(dt, pos) {
  const m = MISSIONS[mission];
  if (!m) return;
  if (timer) {
    timer -= dt;
    if (timer <= 0) { say('Tempo esgotado! Tente de novo'); timer = m.time; step = 0; if (m.route) placeMarker(m); }
  }
  let text = m.text + (m.time ? ` — ${Math.ceil(timer)}s` : '') + (m.route ? ` (${step}/${m.route.length})` : '');
  let near = false;
  if (marker.visible) {
    const [x, z] = target(m), dist = Math.hypot(pos.x - x, pos.z - z);
    text += ` · ${Math.round(dist)} m`;
    near = dist < (m.route ? 8 : 5) && (!m.veh || player.car?.kind === m.veh);
  }
  $('mission').textContent = text;
  if (!(m.done ? m.done() : near)) return;
  if (m.route && ++step < m.route.length) { beep(880); placeMarker(m); return; }
  money += m.pay; beep(660); setTimeout(() => beep(990), 120);
  say(m.end || 'Missão cumprida!' + (m.pay ? ` +R$ ${m.pay}` : ''), 3);
  startMission(mission + 1);
  save();
}

// ---------- cartões-postais escondidos ----------
const CARDS = [
  [-262, 0], [-262, 80], [-340, 135], [-200, -100], [-37, 0], [37, -80], [100, 150], [190, -135],
  [450, -40], [787, -80], [862, 80], [937, 160], [1012, 0], [1087, -40], [1200, 200],
];
const found = new Set();
const cardGeo = new THREE.BoxGeometry(1.4, 1, 0.12);
const cardMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#8a5a00', metalness: 0.6, roughness: 0.3 });
const cards = CARDS.map(([x, z]) => {
  const m = new THREE.Mesh(cardGeo, cardMat);
  m.position.set(x, 1.4, z); scene.add(m);
  return m;
});
function updateCards(dt, pos) {
  cards.forEach((c, i) => {
    c.visible = !found.has(i);
    if (!c.visible) return;
    c.rotation.y += dt * 2;
    if (Math.hypot(pos.x - c.position.x, pos.z - c.position.z) > 3) return;
    found.add(i); money += 100; beep(1200);
    say(found.size === CARDS.length ? 'Coleção completa! +R$ 5000' : `Cartão-postal ${found.size}/${CARDS.length} +R$ 100`, 2);
    if (found.size === CARDS.length) money += 5000;
    save();
  });
}

// ---------- progresso ----------
const SAVE = 'asfalto-save';
function load() {
  try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; }
}
function save() {
  try { localStorage.setItem(SAVE, JSON.stringify({ mission, money, cards: [...found] })); } catch { /* sem armazenamento */ }
}

// ---------- controles ----------
const keys = {};
let started = false;
function press(code) {
  if (code === 'KeyE') enterExit();
  if (code === 'KeyM') toggleMusic();
  if (code === 'KeyN') toggleBigMap();
}
const toggleBigMap = () => document.body.classList.toggle('bigmap');
$('map').onclick = $('bigmap').onclick = () => started && toggleBigMap();
addEventListener('keydown', (e) => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (!e.repeat && started) press(e.code);
  keys[e.code] = true;
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('blur', () => Object.keys(keys).forEach((k) => (keys[k] = false)));
if (mobile) document.body.classList.add('touch');
for (const b of document.querySelectorAll('[data-k]')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[k] = true; press(k); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => (keys[k] = false));
}
$('play').onclick = () => { $('start').style.display = 'none'; $('play').blur(); started = true; initAudio(); toggleMusic(); };

const down = (...c) => (c.some((k) => keys[k]) ? 1 : 0);
function nearest() {
  let best = null, min = 4.5;
  for (const c of [...parked, ...traffic]) {
    const d = c.pos.distanceTo(player.mesh.position);
    if (d < min) { min = d; best = c; }
  }
  return best;
}

function enterExit() {
  if (player.car) {
    const c = player.car;
    if (Math.abs(c.v) > 6) return say('Freie para sair', 1.2);
    player.mesh.position.set(c.pos.x + Math.cos(c.h) * 2.5, 0, c.pos.z - Math.sin(c.h) * 2.5);
    collide(player.mesh.position, 0.5);
    player.h = c.h; c.v = 0; c.mesh.rotation.z = 0;
    if (c.rider) c.rider.visible = false;
    player.mesh.visible = true; player.car = null;
    return;
  }
  const c = nearest();
  if (!c) return;
  const i = traffic.indexOf(c);
  if (i >= 0) { traffic.splice(i, 1); parked.push(c); addWanted(1); }  // tomar carro na rua chama a polícia
  player.car = c; player.mesh.visible = false;
  if (c.rider) c.rider.visible = true;
}

function addWanted(n) {
  if (wanted < 3) say('Polícia na sua cola!', 1.5);
  wanted = Math.min(3, wanted + n); calm = 0;
}

// ---------- simulação ----------
function updateTraffic(dt, target) {
  for (const c of traffic) {
    const dx = c.to.x - c.from.x, dz = c.to.z - c.from.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const along = (c.pos.x - c.from.x) * ux + (c.pos.z - c.from.z) * uz;
    if (along > len - 8) {
      const options = c.to.next.filter((n) => n !== c.from);
      const next = options[Math.floor(Math.random() * options.length)] || c.from;
      c.from = c.to; c.to = next;
      continue;
    }
    // mira um ponto à frente na faixa da direita
    const a = Math.min(along + 7, len), lane = ROAD / 4;
    const tx = c.from.x + ux * a - uz * lane, tz = c.from.z + uz * a + ux * lane;
    let diff = Math.atan2(tx - c.pos.x, tz - c.pos.z) - c.h;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    c.h += diff * Math.min(1, dt * 5);
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    const blocked = [target, ...traffic.map((o) => o.pos)].some((p) => {
      const ox = p.x - c.pos.x, oz = p.z - c.pos.z, f = ox * fx + oz * fz;
      return p !== c.pos && f > 0 && f < 8 && Math.abs(ox * fz - oz * fx) < 1.8;
    });
    c.wait = blocked ? (c.wait || 0) + dt : 0;
    const want = blocked && c.wait < 4 ? 0 : c.cruise;  // depois de um tempo, fura o bloqueio
    c.v += THREE.MathUtils.clamp(want - c.v, -30 * dt, 6 * dt);
    c.pos.x += fx * c.v * dt; c.pos.z += fz * c.v * dt;
    c.mesh.rotation.y = c.h;
  }
}

function updatePeople(dt) {
  const car = player.car;
  for (const p of people) {
    const m = p.mesh;
    if (p.down > 0) {
      p.down -= dt;
      if (p.down <= 0) m.rotation.x = 0;
      continue;
    }
    const len = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z);
    p.t += (p.dir * p.speed * dt) / len;
    if (p.t > 1 || p.t < 0) { p.dir *= -1; p.t = THREE.MathUtils.clamp(p.t, 0, 1); }
    m.position.set(p.a.x + (p.b.x - p.a.x) * p.t, 0, p.a.z + (p.b.z - p.a.z) * p.t);
    m.rotation.y = Math.atan2((p.b.x - p.a.x) * p.dir, (p.b.z - p.a.z) * p.dir);
    walk(m, (p.t * len) * 3);
    if (car && Math.abs(car.v) > 5 && car.pos.distanceTo(m.position) < 2) {
      p.down = 5; m.rotation.x = -Math.PI / 2; m.position.y = 0.3; car.v *= 0.6; addWanted(1);
    }
  }
}

function updatePolice(dt, pos) {
  while (cops.length < wanted) {
    const spawn = nodes.map((n) => [Math.abs(Math.hypot(n.x - pos.x, n.z - pos.z) - 80), n]).sort((a, b) => a[0] - b[0])[cops.length][1];
    cops.push(new Vehicle(scene, 'police', spawn.x, spawn.z));
  }
  while (cops.length > wanted) scene.remove(cops.pop().mesh);
  let close = Infinity;
  for (const c of cops) {
    const dist = c.pos.distanceTo(pos);
    close = Math.min(close, dist);
    let diff = Math.atan2(pos.x - c.pos.x, pos.z - c.pos.z) - c.h;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    c.stuck = Math.abs(c.v) < 2 && dist > 6 ? (c.stuck || 0) + dt : Math.max(0, (c.stuck || 0) - dt * 0.5);
    const reverse = c.stuck > 1;
    if (c.stuck > 2) c.stuck = 0;
    c.drive(dt, reverse ? -1 : dist > 4 ? 1 : 0, reverse ? 1 : THREE.MathUtils.clamp(-diff * 2, -1, 1), dist < 4);
    c.lights.forEach((l, i) => (l.visible = Math.floor(performance.now() / 200) % 2 === i));
  }
  if (!wanted) return;
  const slow = !player.car || Math.abs(player.car.v) < 4;
  caught = close < 5 && slow ? caught + dt : 0;
  calm = close > 75 ? calm + dt : 0;
  if (calm > 7) { wanted--; calm = 0; if (!wanted) say('Você despistou a polícia'); }
  if (caught > 2.5) arrest();
}

function arrest() {
  say('VOCÊ FOI PRESO', 3);
  money = Math.max(0, money - 200); wanted = 0; caught = 0;
  if (player.car) enterExit();
  const sp = player.mesh.position.x > 500;
  player.mesh.position.set(sp ? 790 : -45, 0, 46);
  // a fuga precisa ser refeita
  if (MISSIONS[mission]?.wanted) startMission(mission);
}

function updatePlayer(dt) {
  const gas = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
  const steer = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
  if (player.car) {
    const c = player.car, impact = c.drive(dt, gas, steer, down('Space'));
    for (const o of [...traffic, ...parked, ...cops]) {
      if (o === c) continue;
      const dx = c.pos.x - o.pos.x, dz = c.pos.z - o.pos.z, d = Math.hypot(dx, dz), min = c.spec.r + o.spec.r;
      if (d >= min || d === 0) continue;
      c.pos.x += (dx / d) * (min - d); c.pos.z += (dz / d) * (min - d);
      if (Math.abs(c.v) > 14 && !wanted) addWanted(1);
      c.v *= 0.5;
    }
    if (impact > 18) say('Batida!', 0.8);
    player.mesh.position.copy(c.pos);
    return;
  }
  const speed = down('ShiftLeft', 'ShiftRight') ? 11 : 6;
  player.h -= steer * 2.8 * dt;
  const p = player.mesh.position;
  p.x += Math.sin(player.h) * gas * speed * dt;
  p.z += Math.cos(player.h) * gas * speed * dt;
  collide(p, 0.5);
  player.mesh.rotation.y = player.h;
  player.phase += Math.abs(gas) * speed * dt * 2;
  walk(player.mesh, gas ? player.phase : 0);
}

// ---------- câmera, clima e HUD ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let first = true;
function updateCamera(dt) {
  const c = player.car, pos = c ? c.pos : player.mesh.position, h = c ? c.h : player.h;
  let dist = c ? 11 + Math.abs(c.v) * 0.12 : 7;
  // aproxima a câmera quando há parede entre ela e o jogador
  for (let d = 2; d < dist; d += 0.5) {
    const x = pos.x - Math.sin(h) * d, z = pos.z - Math.cos(h) * d;
    if (solids.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.x1 - b.x0 > 3)) { dist = Math.max(2.5, d - 0.5); break; }
  }
  camPos.set(pos.x - Math.sin(h) * dist, c ? 5 : 4, pos.z - Math.cos(h) * dist);
  camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-dt * 6));
  first = false;
  look.set(pos.x, 1.8, pos.z);
  camera.lookAt(look);
}

function updateWeather(dt, pos) {
  const k = THREE.MathUtils.clamp((pos.x - 300) / 350, 0, 1);
  scene.fog.color.lerpColors(HAZE_RIO, HAZE_SP, k);
  sky.uniforms.overcast.value = k;
  sky.mesh.position.copy(camera.position);
  sun.intensity = 2.6 - 1.8 * k;
  scene.environmentIntensity = 0.55 - 0.15 * k;
  // a sombra acompanha o jogador
  sun.target.position.set(pos.x, 0, pos.z);
  sun.position.copy(SUN_DIR).multiplyScalar(150).add(sun.target.position);
  animateWorld(dt);
  for (const p of people) p.mesh.visible = p.mesh.position.distanceTo(pos) < 160;
  for (const c of traffic) c.mesh.visible = c.pos.distanceTo(pos) < 260;
  rain.visible = k > 0.7;
  if (!rain.visible) return;
  rain.position.set(pos.x, 0, pos.z);
  const a = rain.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) a.setY(i, (a.getY(i) - 22 * dt + 30) % 30);
  a.needsUpdate = true;
}

const mini = $('map').getContext('2d'), big = $('bigmap').getContext('2d');
function drawMap(map, pos, center, s) {
  const { width: W, height: H } = map.canvas;
  const px = (x) => W / 2 + (x - center.x) * s, pz = (z) => H / 2 + (z - center.z) * s;
  map.clearRect(0, 0, W, H);
  map.fillStyle = '#1d86b5'; map.fillRect(px(-350), pz(165), 550 * s, 150 * s);
  map.fillStyle = '#8a8f98';
  for (const r of roads) map.fillRect(px(r.x), pz(r.z), r.w * s, r.d * s);
  const dot = (x, z, c, r = 3) => {
    map.fillStyle = c; map.beginPath();
    map.arc(Math.max(r, Math.min(W - r, px(x))), Math.max(r, Math.min(H - r, pz(z))), r, 0, 7); map.fill();
  };
  if (map === big) {
    map.fillStyle = '#fff'; map.font = '700 16px system-ui'; map.textAlign = 'center';
    for (const [name, x, z] of [['RIO', -75, -150], ['RODOVIA', 450, -70], ['SÃO PAULO', 975, -170], ['porto', -262, 80], ['estádio', -262, 0], ['arcos', -37, 0], ['museu', 862, 0], ['oriental', 1125, -80], ['estádio', 937, 160]])
      map.fillText(name, px(x), pz(z));
    cards.forEach((c, i) => !found.has(i) && dot(c.position.x, c.position.z, '#ff9f1c', 4));
  }
  for (const c of cops) dot(c.pos.x, c.pos.z, '#ff3b3b');
  if (marker.visible) dot(marker.position.x, marker.position.z, '#ffd23f', 5);
  dot(pos.x, pos.z, '#fff', 4);
}

// se o aparelho não der conta, desliga as sombras e reduz a resolução
let slowTime = 0, slowFrames = 0, lowQuality = false;
function autoQuality(elapsed) {
  if (lowQuality || !started) return;
  slowTime += elapsed; slowFrames++;
  if (slowTime < 4) return;
  if (slowTime / slowFrames > 0.04) {
    lowQuality = true;
    sun.castShadow = false;
    renderer.setPixelRatio(1); resize();
  }
  slowTime = slowFrames = 0;
}

let last = performance.now();
function frame(now) {
  const elapsed = (now - last) / 1000, dt = Math.min(0.05, elapsed); last = now;
  autoQuality(elapsed);
  const pos = player.mesh.position;
  if (started) {
    updatePlayer(dt);
    updateTraffic(dt, pos);
    updatePeople(dt);
    updatePolice(dt, pos);
    updateMission(dt, pos);
    updateCards(dt, pos);
    if (msgTime > 0 && (msgTime -= dt) <= 0) $('msg').textContent = '';
    $('money').textContent = `R$ ${money} · ✉ ${found.size}/${CARDS.length}`;
    $('stars').textContent = '★'.repeat(wanted);
    $('speed').textContent = player.car ? `${Math.round(Math.abs(player.car.v) * 3.6)} km/h` : '';
    $('place').textContent = pos.x < 250 ? (pos.x < -225 ? 'Porto' : 'Rio de Janeiro') : pos.x > 700 ? 'São Paulo' : 'Rodovia';
    $('hint').textContent = !player.car && nearest() ? 'Aperte E para entrar' : '';
  }
  updateCamera(dt);
  updateWeather(dt, pos);
  updateAudio(player.car?.v || 0, !!player.car, wanted > 0);
  drawMap(mini, pos, pos, 0.6);
  if (document.body.classList.contains('bigmap')) drawMap(big, pos, { x: 440, z: 20 }, 0.56);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
// mantém o progresso entre visitas e atualizações da página
window.claude?.hot?.snapshot(() => ({ mission, money, cards: [...found] }));
function boot(data) {
  const d = data?.mission !== undefined ? data : load();
  money = d?.money || 0;
  found.clear(); (d?.cards || []).forEach((i) => found.add(i));
  startMission(d?.mission || 0);
  if (!d?.mission && !found.size) return;
  $('play').textContent = 'CONTINUAR';
  $('new').style.display = 'inline-block';
  if (mission >= 5 && mission <= 10) player.mesh.position.set(855, 0, 34);
}
$('new').onclick = () => {
  money = 0; found.clear(); startMission(0); save();
  player.mesh.position.set(-45, 0, 46);
  $('play').click();
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
requestAnimationFrame(frame);

window.__game = { renderer, player, parked, get mission() { return mission; }, get wanted() { return wanted; }, get money() { return money; } };
