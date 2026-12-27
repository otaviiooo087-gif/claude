import * as THREE from 'three';
import { buildWorld, nodes, roads, solids, rnd, ROAD } from './world.js';
import { Vehicle, makePerson, walk, collide } from './actors.js';
import { makeSky, SUN_DIR } from './sky.js';
import { initAudio, updateAudio, toggleMute, beep, shotSound, crashSound, thudSound } from './audio.js';
import { spots, bumps } from './street.js';
import { SHOP_ITEMS } from './shops.js';
import { ground } from './terrain.js';
import { loadSkins, updateSkins } from './skins.js';
import { environment, pipeline } from './render.js';
import { PIER } from './beach.js';
import { createRomance } from './romance.js';
import { createImpacts } from './impacto.js';
import { createCity } from './cidade.js';
import { createCrime, TURFS, BUSINESSES, ARMORIES, HQS } from './crime.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.prepend(renderer.domElement);
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.5, 900);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  post?.resize(innerWidth, innerHeight);
};
var post = null;
addEventListener('resize', resize); resize();

const HAZE_RIO = new THREE.Color('#a9c2dd'), HAZE_SP = new THREE.Color('#8b939d');
scene.fog = new THREE.Fog(HAZE_RIO.getHex(), 110, 640);
const sky = makeSky();
scene.add(sky.mesh);
// reflexos: uma foto do próprio céu
scene.environment = environment(renderer);
scene.environmentIntensity = 0.75;
const hemi = new THREE.HemisphereLight('#cfe4ff', '#8a7a62', 0.45);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe3b8', 3.1);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 300 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const animateWorld = buildWorld(scene);

// garoa paulistana
const drops = new Float32Array(1500 * 3);
for (let i = 0; i < drops.length; i += 3) drops.set([(rnd() - 0.5) * 80, rnd() * 30, (rnd() - 0.5) * 80], i);
const streaks = new Float32Array((drops.length / 3) * 6);
for (let i = 0; i < drops.length / 3; i++) streaks.set([drops[i * 3], drops[i * 3 + 1], drops[i * 3 + 2], drops[i * 3] + 0.08, drops[i * 3 + 1] + 0.75, drops[i * 3 + 2]], i * 6);
const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(streaks, 3)),
  new THREE.LineBasicMaterial({ color: '#aab8c6', transparent: true, opacity: 0.32, depthWrite: false }));
scene.add(rain);

// ---------- personagens e veículos ----------
const player = { mesh: makePerson('#2a9d8f', '#2b2d42', '#8d5524', { female: false }), h: Math.PI / 2, car: null, phase: 0 };
player.mesh.userData.look = 'Nando';
player.mesh.position.set(-45, 0, 46); scene.add(player.mesh);
loadSkins();
const parked = [
  new Vehicle(scene, 'car', -30, 45, Math.PI / 2, '#c1121f'),
  new Vehicle(scene, 'moto', -37, -18, 0, '#3a86ff'),
  new Vehicle(scene, 'car', 30, 105, Math.PI / 2, '#eeeeee'),
  new Vehicle(scene, 'moto', 862, 32, Math.PI / 2, '#ffbe0b'),
  new Vehicle(scene, 'taxi', 945, 45, Math.PI / 2),
  new Vehicle(scene, 'car', -230, 105, 0, '#3a0ca3'),
  new Vehicle(scene, 'boat', -56.2, 172, 0, '#d62828'),
];

const traffic = [];
const colors = ['#457b9d', '#6a994e', '#9d4edd', '#343a40', '#e5e5e5', '#bc4749'];
// cores de carro mais comuns nas ruas daqui
const paints = ['#f4f4f2', '#b9bec3', '#1c1e21', '#f4f4f2', '#a4161a', '#6c757d', '#1d4e89', '#b9bec3'];
for (let i = 0; i < 64; i++) {
  const sp = i % 2 === 0;
  const pool = nodes.filter((n) => (n.x > 500) === sp);
  const from = pool[Math.floor(rnd() * pool.length)], to = from.next[Math.floor(rnd() * from.next.length)];
  const kind = i % 9 === 4 ? 'bus' : sp && i % 6 === 0 ? 'moto' : i % 5 === 0 ? 'taxi' : 'car';
  const t = 0.25 + rnd() * 0.5;
  const c = new Vehicle(scene, kind, from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t, 0, kind === 'bus' || kind === 'moto' ? colors[i % 6] : paints[i % 8]);
  if (c.rider) c.rider.visible = true;
  Object.assign(c, { from, to, cruise: kind === 'moto' ? 16 : kind === 'bus' ? 8 : 9 + rnd() * 4 });
  traffic.push(c);
}

const people = [];
const SKINS = ['#c68863', '#8d5524', '#e0ac69', '#5c3a21'];
for (let i = 0; i < 120; i++) {
  const sp = i % 2 === 0;
  const pool = nodes.filter((n) => (n.x > 500) === sp);
  const a = pool[Math.floor(rnd() * pool.length)], b = a.next.find((n) => Math.abs(n.x - a.x) < 200);
  const side = (rnd() < 0.5 ? -1 : 1) * (ROAD / 2 + 2), horiz = a.z === b.z;
  const p = {
    mesh: makePerson(colors[(i * 5) % 6], sp ? '#222' : ['#e9c46a', '#33415c', '#8d99ae'][i % 3], SKINS[i % 4], { female: i % 4 < 2 }),
    a: { x: a.x + (horiz ? 0 : side), z: a.z + (horiz ? side : 0) },
    b: { x: b.x + (horiz ? 0 : side), z: b.z + (horiz ? side : 0) },
    t: rnd(), dir: 1, speed: 1.2 + rnd(), down: 0,
  };
  scene.add(p.mesh); people.push(p);
}

// calçadão e areia: gente de praia
// e moradores circulando nas vielas do morro
for (let i = 0; i < 44; i++) {
  const beach = i < 26, x = beach ? -320 + i * 19 : -285 + (i - 26) * 11;
  const z = beach ? (i % 3 ? 130 + (i % 5) * 4 : 119) : -213.25 + (i % 8) * 9.5;
  const p = {
    mesh: makePerson(colors[i % 6], beach ? ['#d62828', '#1d3557', '#2a9d8f', '#111'][i % 4] : '#394053', SKINS[(i * 3) % 4], { female: i % 2 === 0, beach }),
    a: { x: x - 8, z }, b: { x: x + 8, z }, t: rnd(), dir: 1, speed: 0.8 + rnd(), down: 0,
  };
  scene.add(p.mesh); people.push(p);
}

const cops = [];

const crime = createCrime({
  scene, player, people, say, beep, shotSound,
  api: {
    money: () => money, pay: (n) => (money += n), wanted: () => wanted, addWanted: (n) => n && addWanted(n),
    save: () => save(), die: () => knockout(),
  },
});

const impacts = createImpacts({
  scene, player, people, bumps, road: ROAD, say, crash: crashSound, thud: thudSound,
  hurt: (n) => crime.damage(n), addWanted: (n) => addWanted(n), wanted: () => wanted,
  onThrown: () => { if (player.car) { player.car.v = 0; enterExit(); } },
});
// apagou: tela escura, o personagem cai e acorda no hospital
function knockout() {
  if (player.car) { player.car.v = 0; enterExit(); }
  closeMenu();
  const cost = Math.round(money * 0.1);
  $('ko').innerHTML = `<b>VOCÊ APAGOU</b><span>Levando para o hospital · R$ ${cost}</span>`;
  $('ko').classList.add('on');
  impacts.ko(() => { $('ko').classList.remove('on'); respawn(cost); say('Você acordou no hospital', 2.5); });
}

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
  { text: 'Capítulo 3 — A Família: compre uma arma na armaria (E)', x: ARMORIES[0][0], z: ARMORIES[0][1], pay: 500, done: () => crime.state.weapon >= 0 },
  { text: 'Tome o Porto dos Corvos (F atira)', x: -225, z: 75, pay: 1000, done: () => crime.state.turf.has(0) },
  { text: 'Abra seu império: compre uma empresa', x: -37, z: 32, pay: 500, done: () => crime.state.owned.size >= 1 },
  { text: 'Vá à sede e recrute um capanga', x: -37, z: 48, pay: 500, done: () => crime.state.crew >= 1 },
  { text: 'Tome a Favela do Morro', x: -190, z: -150, pay: 2000, done: () => crime.state.turf.has(1) },
  { text: 'Elimine o gerente dos Corvos nos arcos', x: -37, z: -30, pay: 2500, boss: [-37, -18], done: () => crime.bossDead() },
  { text: 'Expanda para SP: tome o Bairro Oriental', x: 1125, z: -40, pay: 3000, done: () => crime.state.turf.has(3) },
  { text: 'Tome a área do Estádio Paulistano', x: 937, z: 120, pay: 3000, done: () => crime.state.turf.has(4) },
  { text: 'Derrube o chefão do Sindicato no aeroporto de SP', x: 560, z: 60, pay: 10000, boss: [560, 55], done: () => crime.bossDead(), end: 'Você é o novo chefão!' },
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
  if (m.boss) crime.spawnBoss(...m.boss);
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
  money += m.pay; crime.gain(100); beep(660); setTimeout(() => beep(990), 120);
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
const progress = () => ({ mission, money, cards: [...found], crime: crime.data(), city: city.data(), love: romance.data() });
const SAVE = 'asfalto-save';
function load() {
  try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; }
}
function save() {
  try { localStorage.setItem(SAVE, JSON.stringify(progress())); } catch { /* sem armazenamento */ }
}

// ---------- controles ----------
const keys = {};
let started = false;
function press(code) {
  if (impacts.fallen && (code === 'KeyE' || code === 'KeyP' || code === 'KeyG')) return;
  if (code === 'KeyE') interact();
  if (code === 'KeyG') (openAt ? closeMenu() : showMenu(city.gps()));
  if (code === 'KeyQ') crime.switchWeapon();
  if (code === 'KeyP') (openAt ? closeMenu() : romance.phone());
  if (/^Digit[1-9]$/.test(code)) $('menu').querySelectorAll('button')[code.slice(5) - 1]?.click();
  if (code === 'Escape') closeMenu();
  if (code === 'KeyM') toggleMute();
  if (code === 'KeyN') toggleBigMap();
}
let openAt = null;
function closeMenu() { $('menu').style.display = 'none'; openAt = null; }
function showMenu([title, options]) {
  const box = $('menu');
  box.innerHTML = `<b>${title}</b>`;
  options.forEach(([label, action], i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1}. ${label}`;
    b.onclick = () => { action(); if (openAt) showMenu(currentMenu()); b.blur(); };
    box.append(b);
  });
  const x = document.createElement('button');
  x.textContent = 'Fechar (Esc)'; x.onclick = closeMenu; box.append(x);
  box.style.display = 'flex'; openAt = player.mesh.position.clone();
}
function airportMenu() {
  const p = player.mesh.position;
  const at = [290, 560].findIndex((x) => Math.hypot(p.x - x, p.z - 27) < 5);
  if (player.car || at < 0) return null;
  return [at ? 'Aeroporto de São Paulo' : 'Aeroporto do Rio', [[`Voar para ${at ? 'o Rio' : 'São Paulo'} — R$ 200`, () => {
    if (money < 200) return say('Dinheiro insuficiente', 1.5);
    money -= 200; wanted = 0; closeMenu(); first = true;
    p.set(at ? 290 : 560, 0, 24); say(at ? 'Bem-vindo ao Rio' : 'Bem-vindo a São Paulo', 2.5);
  }]]];
}
function shopEffect(fx, spot) {
  const s = crime.state;
  if (fx.hp) s.hp = Math.min(100, s.hp + fx.hp);
  if (fx.boost) player.boost = fx.boost;
  if (fx.hide) { wanted = Math.max(0, wanted - fx.hide); say('Ninguém te reconhece', 1.5); }
  if (fx.ticket) {
    const luck = Math.random(), prize = luck < 0.01 ? 2000 : luck < 0.12 ? 100 : 0;
    money += prize; say(prize ? `Ganhou R$ ${prize}!` : 'Não foi dessa vez', 1.5);
  }
  if (fx.moto) {
    parked.push(new Vehicle(scene, 'moto', spot.x + 3, spot.z, Math.PI / 2, '#2b9348'));
    say('Sua moto chegou', 1.5); closeMenu();
  }
  if (fx.rally) {
    crime.crew.forEach((c, i) => c.mesh.position.set(spot.x + i - 2, 0, spot.z));
    say(crime.crew.length ? 'Capangas reunidos' : 'Você ainda não tem capangas', 1.5); closeMenu();
  }
}
function shopMenu() {
  const p = player.mesh.position;
  const gap = (q) => Math.hypot(p.x - q.x, p.z - q.z) - (q.type === 'ORELHÃO' ? 1 : 0);
  const spot = !player.car && spots.filter((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2.6).sort((a, b) => gap(a) - gap(b))[0];
  if (!spot) return null;
  return [spot.type, SHOP_ITEMS[spot.type].map(([label, price, fx]) => [`${label}${price ? ` — R$ ${price}` : ''}`, () => {
    if (money < price) return say('Dinheiro insuficiente', 1.5);
    if (fx.turbo) {
      if (!player.last) return say('Dirija um veículo antes', 1.5);
      if (player.last.turbo) return say('Já está turbinado', 1.5);
      player.last.turbo = true;
      player.last.spec = { ...player.last.spec, top: player.last.spec.top * 1.3, acc: player.last.spec.acc * 1.3 };
      say('Veículo turbinado!', 1.5);
    }
    money -= price; beep(700); shopEffect(fx, spot); save();
  }])];
}
const placeMenu = () => (player.car ? null : romance.menu() || city.menu() || crime.menu() || airportMenu() || shopMenu());
const romance = createRomance({
  scene, player, say, beep, showMenu, closeMenu,
  api: { money: () => money, pay: (n) => (money += n), save: () => save(), heal: () => (crime.state.hp = 100) },
});
const city = createCity({
  scene, player, say, beep, closeMenu, parked,
  api: {
    money: () => money, pay: (n) => (money += n), save: () => save(), addWanted: (n) => addWanted(n),
    clearWanted: () => (wanted = 0), owns: (i) => crime.state.owned.has(i),
  },
});
const currentMenu = () => placeMenu() || ['', []];
function interact() {
  if (openAt) return closeMenu();
  const m = placeMenu();
  if (m) showMenu(m); else enterExit();
}
renderer.domElement.addEventListener('pointerdown', (e) => e.pointerType === 'mouse' && started && (keys.Mouse = true));
addEventListener('pointerup', (e) => e.pointerType === 'mouse' && (keys.Mouse = false));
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
$('play').onclick = () => { $('start').style.display = 'none'; $('play').blur(); started = true; initAudio(); };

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
    if (c.kind === 'boat') {                                       // só desce no píer
      if (Math.abs(c.pos.x - PIER.x) > 6 || c.pos.z > PIER.end + 2) return say('Encoste no píer para descer', 1.5);
      player.mesh.position.set(PIER.x, 0, Math.min(c.pos.z, PIER.end - 1));
      player.h = c.h; c.v = 0; player.mesh.visible = true; player.car = null;
      return;
    }
    player.mesh.position.set(c.pos.x + Math.cos(c.h) * 2.5, 0, c.pos.z - Math.sin(c.h) * 2.5);
    collide(player.mesh.position, 0.5);
    player.h = c.h; c.v = 0; c.mesh.rotation.z = 0;
    if (c.me) c.me.visible = false; else if (c.rider) c.rider.visible = false;
    player.mesh.visible = true; player.car = null;
    return;
  }
  const c = nearest();
  if (!c) return;
  const i = traffic.indexOf(c);
  if (i >= 0) { traffic.splice(i, 1); parked.push(c); addWanted(1); }  // tomar carro na rua chama a polícia
  player.car = player.last = c; player.mesh.visible = false;
  if (c.me) { c.rider.visible = false; c.me.visible = true; } else if (c.rider) c.rider.visible = true;
}

function addWanted(n) {
  if (wanted < 5) say('Polícia na sua cola!', 1.5);
  wanted = Math.min(5, wanted + n); calm = 0;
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
    if (c.stun > 0) { c.stun -= dt; c.v = 0; continue; }
    const fx = Math.sin(c.h), fz = Math.cos(c.h);
    const blocked = [target, ...traffic.map((o) => o.pos)].some((p) => {
      const ox = p.x - c.pos.x, oz = p.z - c.pos.z, f = ox * fx + oz * fz;
      return p !== c.pos && f > 0 && f < 8 && Math.abs(ox * fz - oz * fx) < 1.8;
    });
    c.wait = blocked ? (c.wait || 0) + dt : 0;
    const slow = bumps.some((b) => Math.abs(c.pos.x - b.x) < 5 && Math.abs(c.pos.z - b.z) < ROAD / 2);
    const want = blocked && c.wait < 4 ? 0 : slow ? 4 : c.cruise;  // depois de um tempo, fura o bloqueio
    c.v += THREE.MathUtils.clamp(want - c.v, -15 * dt, 6 * dt);
    c.pos.x += fx * c.v * dt; c.pos.z += fz * c.v * dt;
    c.mesh.rotation.y = c.h;
  }
}

function updatePeople(dt) {
  const car = player.car;
  for (const p of people) {
    const m = p.mesh;
    if (p.dead) continue;
    if (p.down > 0) {
      impacts.flying(dt, p);
      p.down -= dt;
      if (p.down <= 0) { m.rotation.x = 0; p.fly = null; }
      continue;
    }
    const len = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z);
    p.t += (p.dir * p.speed * dt) / len;
    if (p.t > 1 || p.t < 0) { p.dir *= -1; p.t = THREE.MathUtils.clamp(p.t, 0, 1); }
    m.position.set(p.a.x + (p.b.x - p.a.x) * p.t, 0, p.a.z + (p.b.z - p.a.z) * p.t);
    m.rotation.y = Math.atan2((p.b.x - p.a.x) * p.dir, (p.b.z - p.a.z) * p.dir);
    walk(m, (p.t * len) * 3);
    if (car && Math.abs(car.v) > 5 && car.pos.distanceTo(m.position) < 2) {
      if (Math.abs(car.v) > 18) { impacts.launch(p, car); crime.hurt(p, 100); }
      else { impacts.launch(p, car); if (Math.abs(car.v) > 11) addWanted(1); }
      car.v *= 0.7;
    }
  }
}

function updatePolice(dt, pos) {
  const fleet = Math.min(3, Math.ceil(wanted / 2));
  while (cops.length < fleet) {
    const spawn = nodes.map((n) => [Math.abs(Math.hypot(n.x - pos.x, n.z - pos.z) - 130), n]).sort((a, b) => a[0] - b[0])[cops.length][1];
    cops.push(new Vehicle(scene, 'police', spawn.x, spawn.z));
  }
  while (cops.length > fleet) scene.remove(cops.pop().mesh);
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
  calm = close > 45 ? calm + dt : 0;
  if (calm > 4) { wanted--; calm = 0; if (!wanted) say('Você despistou a polícia'); }
  if (caught > 4) arrest();
}

function arrest() {
  say('VOCÊ FOI PRESO', 3);
  respawn(200);
}

function respawn(cost) {
  money = Math.max(0, money - cost); wanted = 0; caught = 0; closeMenu();
  if (player.car) { player.car.v = 0; enterExit(); }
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
    impacts.wallHit(c, impact);
    impacts.carHits(c, [...traffic, ...parked, ...cops]);
    if (!player.car) return;                                   // arremessado da moto
    const hop = impacts.bumpRide(dt, c);
    c.pos.y = c.kind === 'boat' ? Math.sin(performance.now() / 400) * 0.1 : ground(c.pos.x, c.pos.z) + hop;
    player.mesh.position.set(c.pos.x, 0, c.pos.z);
    return;
  }
  player.boost = Math.max(0, (player.boost || 0) - dt);
  const speed = (down('ShiftLeft', 'ShiftRight') ? 11 : 6) * (player.boost ? 1.45 : 1);
  player.h -= steer * 2.8 * dt;
  const p = player.mesh.position;
  p.x += Math.sin(player.h) * gas * speed * dt;
  p.z += Math.cos(player.h) * gas * speed * dt;
  collide(p, 0.5);
  player.mesh.rotation.y = player.h;
  player.phase += Math.abs(gas) * speed * dt * 2;
  walk(player.mesh, gas ? player.phase : 0);
}

// põe todo mundo na altura do terreno
function settle() {
  const lift = (m) => (m.position.y = ground(m.position.x, m.position.z));
  if (!impacts.fallen) lift(player.mesh); else player.mesh.position.y = ground(player.mesh.position.x, player.mesh.position.z) + 0.25;
  for (const p of people) if (!p.dead && !(p.down > 0)) lift(p.mesh);
  for (const a of [...crime.foes, ...crime.crew]) if (!a.dead) lift(a.mesh);
  for (const c of [...cops, ...parked]) if (c.kind !== 'boat') lift(c.mesh);
  for (const g of romance.girls) lift(g);
}

// ---------- câmera, clima e HUD ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let first = true;
function updateCamera(dt) {
  const c = player.car, pos = c ? c.pos : player.mesh.position, h = c ? c.h : player.h;
  let dist = c ? 11 + Math.abs(c.v) * 0.12 : 4.8;
  // aproxima a câmera quando há parede entre ela e o jogador
  for (let d = 2; d < dist; d += 0.5) {
    const x = pos.x - Math.sin(h) * d, z = pos.z - Math.cos(h) * d;
    if (solids.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.x1 - b.x0 > 3)) { dist = Math.max(2.5, d - 0.5); break; }
  }
  camPos.set(pos.x - Math.sin(h) * dist, 0, pos.z - Math.cos(h) * dist);
  camPos.y = Math.max(pos.y + (c ? 5 : 3), ground(camPos.x, camPos.z) + 3);
  camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-dt * 6));
  const k = impacts.shake;
  camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
  first = false;
  look.set(pos.x, pos.y + (c ? 1.8 : 1.6), pos.z);
  camera.lookAt(look);
}

function updateWeather(dt, pos) {
  const k = THREE.MathUtils.clamp((pos.x - 300) / 350, 0, 1);
  scene.fog.color.lerpColors(HAZE_RIO, HAZE_SP, k);
  sky.uniforms.overcast.value = k;
  sky.mesh.position.copy(camera.position);
  sun.intensity = 3.1 - 2.2 * k;
  scene.environmentIntensity = 0.75 - 0.2 * k;
  // a sombra acompanha o jogador
  sun.target.position.set(pos.x, 0, pos.z);
  sun.position.copy(SUN_DIR).multiplyScalar(150).add(sun.target.position);
  animateWorld(dt);
  for (const p of people) p.mesh.visible = p.mesh.position.distanceTo(pos) < 160;
  for (const c of traffic) {
    const d = c.pos.distanceTo(pos);
    c.mesh.visible = d < 260;
    if (c.me) c.rider.visible = d < 60;               // motorista só de perto
  }
  rain.visible = k > 0.7;
  if (!rain.visible) return;
  rain.position.set(pos.x, 0, pos.z);
  const a = rain.geometry.attributes.position;
  for (let i = 0; i < a.count; i += 2) {
    const y = (a.getY(i) - 26 * dt + 30) % 30;
    a.setY(i, y); a.setY(i + 1, y + 0.75);
  }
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
    for (const [name, x, z] of [['RIO', -75, -150], ['RODOVIA', 450, -70], ['SÃO PAULO', 975, -170], ['porto', -262, 80], ['estádio', -262, 0], ['arcos', -37, 0], ['museu', 862, 0], ['oriental', 1125, -80], ['favela', -190, -180], ['aeroporto', 290, 60], ['aeroporto', 560, 60], ['estádio', 937, 160]])
      map.fillText(name, px(x), pz(z));
    cards.forEach((c, i) => !found.has(i) && dot(c.position.x, c.position.z, '#ff9f1c', 4));
  }
  TURFS.forEach((t, i) => {
    map.fillStyle = crime.state.turf.has(i) ? '#c77dff66' : '#ff3b3b44';
    map.beginPath(); map.arc(px(t.x), pz(t.z), t.r * s, 0, 7); map.fill();
  });
  for (const [x, z] of ARMORIES) dot(x, z, '#ff6b6b', 4);
  for (const q of city.places) if (q.id !== 'arma') dot(q.x, q.z, '#35e0ff', 3);
  if (map === big) { map.font = '700 10px system-ui'; map.fillStyle = '#fff'; city.places.forEach((q, i) => map.fillText(q.label.split(' ·')[0], px(q.x), pz(q.z) + (i % 2 ? 14 : -6))); }
  for (const [x, z] of HQS) dot(x, z, '#c77dff');
  for (const b of BUSINESSES) dot(b.x, b.z, '#7bed9f');
  for (const f of crime.foes) if (!f.dead) dot(f.mesh.position.x, f.mesh.position.z, '#ff3b3b', 2);
  for (const g of romance.girls) dot(g.position.x, g.position.z, '#ff5d8f', 3);
  for (const c of cops) dot(c.pos.x, c.pos.z, '#ff3b3b');
  if (marker.visible) dot(marker.position.x, marker.position.z, '#ffd23f', 5);
  dot(pos.x, pos.z, '#fff', 4);
}

// se o aparelho não der conta, desliga as sombras e reduz a resolução
let slowTime = 0, slowFrames = 0, lowQuality = false;
function autoQuality(elapsed) {
  if (lowQuality || !started || location.hash === '#alta') return;
  slowTime += elapsed; slowFrames++;
  if (slowTime < 4) return;
  if (slowTime / slowFrames > 0.04) {
    lowQuality = true;
    sun.castShadow = !!post;
    post = null;
    renderer.setPixelRatio(1); resize();
  }
  slowTime = slowFrames = 0;
}

// oclusão de ambiente, brilho e suavização só onde o aparelho aguenta
if (!mobile || location.hash === '#alta') { post = pipeline(renderer, scene, camera); post.resize(innerWidth, innerHeight); }

let last = performance.now();
function frame(now) {
  const elapsed = (now - last) / 1000, dt = Math.min(0.05, elapsed); last = now;
  autoQuality(elapsed);
  const pos = player.mesh.position;
  if (started) {
    const vehicles = [...traffic, ...parked, ...cops];
    if (!impacts.update(dt, vehicles)) {
      updatePlayer(dt);
      if (!player.car) impacts.walkerHits(vehicles);
    }
    updateTraffic(dt, pos);
    updatePeople(dt);
    updatePolice(dt, pos);
    updateMission(dt, pos);
    updateCards(dt, pos);
    if ((keys.KeyF || keys.Mouse) && !impacts.fallen) crime.shoot();
    crime.update(dt, pos);
    romance.update(pos);
    $('job').textContent = city.update(dt, pos);
    settle();
    if (openAt && openAt.distanceTo(pos) > 3) closeMenu();
    $('life').innerHTML = crime.hud();
    if (msgTime > 0 && (msgTime -= dt) <= 0) $('msg').textContent = '';
    $('money').textContent = `R$ ${money} · ✉ ${found.size}/${CARDS.length}`;
    $('stars').textContent = '★'.repeat(wanted);
    $('speed').textContent = player.car ? `${Math.round(Math.abs(player.car.v) * 3.6)} km/h` : '';
    $('place').textContent = pos.x < 250 ? (pos.x < -225 ? 'Porto' : 'Rio de Janeiro') : pos.x > 700 ? 'São Paulo' : 'Rodovia';
    $('hint').textContent = placeMenu() ? `Aperte E · ${placeMenu()[0]}` : !player.car && nearest() ? 'Aperte E para entrar' : '';
  }
  updateSkins(dt, pos, mobile || lowQuality ? 14 : 30);
  updateCamera(dt);
  updateWeather(dt, pos);
  updateAudio(player.car?.v || 0, !!player.car, cops.some((c) => c.pos.distanceTo(pos) < 90), pos.x, pos.z);
  drawMap(mini, pos, pos, 0.6);
  if (document.body.classList.contains('bigmap')) drawMap(big, pos, { x: 440, z: 20 }, 0.56);
  if (post) post.render(); else renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
// mantém o progresso entre visitas e atualizações da página
window.claude?.hot?.snapshot(progress);
function boot(data) {
  const d = data?.mission !== undefined ? data : load();
  money = d?.money || 0;
  found.clear(); (d?.cards || []).forEach((i) => found.add(i));
  crime.restore(d?.crime);
  city.restore(d?.city);
  romance.restore(d?.love);
  startMission(d?.mission || 0);
  if (!d?.mission && !found.size) return;
  $('play').textContent = 'CONTINUAR';
  $('new').style.display = 'inline-block';
  if ((mission >= 5 && mission <= 10) || mission >= 19) player.mesh.position.set(855, 0, 34);
}
$('new').onclick = () => {
  money = 0; wanted = 0; found.clear(); crime.restore(); city.restore(); romance.restore(); startMission(0); save();
  player.mesh.position.set(-45, 0, 46);
  $('play').click();
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
requestAnimationFrame(frame);

window.__game = { impacts, traffic, people, bumps, city, romance, spots, crime, renderer, player, parked, get mission() { return mission; }, get wanted() { return wanted; }, get money() { return money; } };
