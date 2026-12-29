import * as THREE from 'three';
import { buildWorld, nodes, roads, solids, rnd, ROAD, RIO_X, RIO_Z, SP_X, SP_Z, RIO_NAMES, SP_NAMES } from './world.js';
import { Vehicle, makePerson, walk, collide, collideCar } from './actors.js';
import { makeSky, SUN_DIR, DUSK_DIR } from './sky.js';
import { initAudio, updateAudio, toggleMute, beep, shotSound, crashSound, thudSound } from './audio.js';
import { spots, bumps } from './street.js';
import { SHOP_ITEMS } from './shops.js';
import { ground } from './terrain.js';
import { loadSkins, updateSkins, setOutfit } from './skins.js';
import { Plane, dressJet, buildPlane } from './avioes.js';
import { viewmodel } from './armas.js';
import { glass } from './carros.js';
import { createEmpire, JET, rankCar } from './imperio.js';
import { createHomes } from './imoveis.js';
import { createMap } from './mapa.js';
import { buildBeyond, AIRPORTS } from './alem.js';
import { buildStreets, mustStop } from './ruas.js';
import { buildPublic } from './predios.js';
import { createEvents } from './eventos.js';
import { STYLE_NAMES } from './carros.js';
import { createCockpit } from './painel.js';
import { createConvoy } from './comboio.js';
import { buildCayman } from './cayman.js';
import { createFamily, HOUSE } from './familia.js';
import { Heli } from './helicoptero.js';
import { createSummit } from './chefes.js';
import { createFavors } from './favores.js';
import { createEstates, ESTATES, padOf } from './mansoes.js';
import { createPromo, benefits } from './promocao.js';
import { createUpdater, resumePoint } from './atualiza.js';
import { createAirCover } from './aerea.js';
import { createPowers, buildDistrict } from './poderes.js';
import { createOps } from './operacoes.js';
import { buildScenery } from './paisagem.js';
import { createFavelaLife } from './favelavida.js';
import { environment, pipeline } from './render.js';
import { PIER } from './beach.js';
import { createRomance } from './romance.js';
import { createImpacts } from './impacto.js';
import { sitters, VILA } from './vila.js';
import { TOWNS } from './cidades.js';
import { createCity } from './cidade.js';
import { createCrime, TURFS, RANKS, BUSINESSES, ARMORIES, HQS, REGIONS, perks, GEAR } from './crime.js';

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
document.body.prepend(renderer.domElement);
const mobile = matchMedia('(pointer: coarse)').matches;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.86;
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
const hemi = new THREE.HemisphereLight('#bcd8ff', '#8a7358', 0.38);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffdcab', 3.6);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 300 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const animateWorld = buildWorld(scene);
buildBeyond(scene);
const streets = buildStreets(scene);
const publics = buildPublic(scene);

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
  new Vehicle(scene, 'moto', 3062, 32, Math.PI / 2, '#ffbe0b'),
  new Vehicle(scene, 'taxi', 3145, 45, Math.PI / 2),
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

// gente sentada nas calçadas, moradores andando, motos paradas e motoqueiros nos bairros novos
for (const t of sitters) {
  const m = makePerson(colors[Math.floor(rnd() * 6)], '#394053', SKINS[Math.floor(rnd() * 4)], { female: rnd() < 0.4 });
  m.position.set(t.x, -0.02, t.z); m.rotation.y = t.turn; m.userData.sit = true; scene.add(m);
}
for (const [n, t] of [VILA, ...TOWNS.map((t) => ({ ...t, z: -40 }))].entries()) {
  for (let i = 0; i < 9; i++) {
    const x = t.x0 + 20 + i * ((t.x1 - t.x0 - 40) / 9), z = t.z + (i % 2 ? 8.9 : -8.9);
    const p = { mesh: makePerson(colors[(i + n) % 6], '#394053', SKINS[(i + n) % 4], { female: i % 2 === 0 }),
      a: { x: x - 7, z }, b: { x: x + 7, z }, t: rnd(), dir: 1, speed: 0.7 + rnd() * 0.8, down: 0 };
    scene.add(p.mesh); people.push(p);
  }
  const bikes = ['#c1121f', '#1d4e89', '#e85d04', '#1c1e21'];
  for (let i = 0; i < 4; i++) {
    const c = new Vehicle(scene, 'moto', t.x0 + 34 + i * ((t.x1 - t.x0 - 60) / 4), t.z + (i % 2 ? 6 : -6), Math.PI / 2 + (i % 2 ? 0.5 : -0.5), bikes[(i + n) % 4]);
    parked.push(c);
  }
}
{
  const at = (x, z) => nodes.find((n) => n.x === x && n.z === z), a = at(VILA.x0, VILA.z), b = at(VILA.x1, VILA.z);
  for (let i = 0; i < 4; i++) {
    const [from, to] = i % 2 ? [b, a] : [a, b], t = 0.15 + i * 0.2;
    const c = new Vehicle(scene, 'moto', from.x + (to.x - from.x) * t, from.z, 0, ['#c1121f', '#2b9348', '#3a86ff', '#f2b705'][i]);
    if (c.rider) c.rider.visible = true;
    Object.assign(c, { from, to, cruise: 9 + i });
    traffic.push(c);
  }
}
// moto do protagonista no começo do bairro
const vilaBike = new Vehicle(scene, 'moto', VILA.x0 + 22, VILA.z + 3.5, Math.PI / 2, '#e85d04');
parked.push(vilaBike);

// gente no cais de Santos e nas ruas de Santa Rosa
for (let i = 0; i < 24; i++) {
  const bol = i >= 10, a = bol ? { x: 4462 + ((i * 41) % 300), z: i % 2 ? -13 : 66 + (i % 5) * 9 } : { x: 2985 + i * 34, z: i % 2 ? 351 : 369 };
  const mesh = makePerson(['#c8102e', '#f4c300', '#2f6fb5', '#5f8f3a', '#e8e4da'][i % 5], '#3a3f47');
  mesh.userData.look = ['M07', 'F01', 'M12', 'F05', 'M08', 'F12'][i % 6]; mesh.position.set(a.x, 0, a.z); scene.add(mesh);
  people.push({ mesh, a, b: { x: a.x + 24, z: a.z }, t: (i * 0.37) % 1, speed: 1.1 + (i % 3) * 0.25, dir: i % 2 ? 1 : -1, hp: 60, down: 0, dead: 0 });
}
// aviões: o jatinho da família (pilotável) e os comerciais parados no pátio
const JET_HOME = [196, 105, Math.PI / 2];
const jet = new Plane(scene, 'jato', ...JET_HOME);
for (const x of [260, 340, 2730, 2810]) {
  const a = buildPlane('comercial'); a.position.set(x, 0, 72); a.rotation.y = Math.PI / 2; scene.add(a);
}
scene.add(camera);
const hand = viewmodel(camera);

const crime = createCrime({
  scene, player, people, say, beep, shotSound, closeMenu: () => closeMenu(),
  api: {
    kick: (n) => impacts.kick(n), marker: (kill) => hitMarker(kill), money: () => money, pay: (n) => (money += n), wanted: () => wanted, addWanted: (n) => n && addWanted(n),
    save: () => save(), die: () => knockout(), shot: () => hand.kick(),
    dirtyMoney: () => city.state.dirty,
    spend: (n) => { const d = Math.min(city.state.dirty, n); city.state.dirty -= d; money -= n - d; },
    patrols: () => cops,
    ray: () => pointerRay(),
    launder: (lot, rate) => { city.state.dirty -= lot; money += Math.round(lot * rate); crime.gain(Math.round(lot / 100)); save(); },
    hq: () => [['Império: roupas, veículos e jatinho', () => setTimeout(empire.goods)], ['Falar com o Capo Salvatore', () => setTimeout(empire.callBoss)], ['Quadro de serviços (cargas e alvos)', () => setTimeout(empire.board)]],
  },
});

// marca de acerto: um X rápido no ponto do mouse (vermelho quando derruba)
const aimMark = document.createElement('div');
aimMark.textContent = '✕';
aimMark.style.cssText = 'position:fixed;z-index:3;pointer-events:none;font:900 26px system-ui;transform:translate(-50%,-50%);opacity:0;text-shadow:0 0 4px #000';
document.body.append(aimMark);
const lastPointer = { x: innerWidth / 2, y: innerHeight * 0.45 };
addEventListener('pointermove', (e) => { lastPointer.x = e.clientX; lastPointer.y = e.clientY; });
function hitMarker(kill) {
  Object.assign(aimMark.style, { left: `${lastPointer.x}px`, top: `${lastPointer.y}px`, color: kill ? '#ff4136' : '#fff' });
  aimMark.animate([{ opacity: 1, scale: 1.6 }, { opacity: 0, scale: 1 }], { duration: kill ? 450 : 220, easing: 'ease-out' });
}
const impacts = createImpacts({
  scene, player, people, bumps, road: ROAD, say, crash: crashSound, thud: thudSound,
  hurt: (n) => crime.damage(n), addWanted: (n) => addWanted(n), wanted: () => wanted,
  onThrown: () => { if (player.car) { player.car.v = 0; enterExit(); } },
});
// sai do avião à força (queda, prisão ou desmaio): o jatinho volta para a pista
function leavePlane() {
  if (player.car?.kind !== 'plane') return;
  if (player.car === heli) heli.park(...HELI_HOME);
  else jet.park(...JET_HOME); jet.mesh.userData.inside.visible = false;
  player.car = null; player.mesh.visible = true; player.mesh.position.set(200, 0, 90);
}
// apagou: tela escura, o personagem cai e acorda no hospital
function knockout() {
  endTrip(); leavePlane(); empire.fail();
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
  { text: 'Pegue a estrada até São Paulo e entregue no museu suspenso', x: 3062, z: 0, pay: 900 },
  { text: 'O cliente chamou a polícia! Despiste as viaturas', pay: 1500, wanted: 2, done: () => wanted === 0, end: 'Fim do capítulo 1!' },
  { text: 'Capítulo 2: leve o envelope ao bairro oriental', x: 3325, z: -80, pay: 600 },
  { text: 'Pegue o táxi amarelo ao lado do parque', x: 3145, z: 45, pay: 0, done: () => player.car?.kind === 'taxi' },
  { text: 'De táxi, leve o passageiro ao estádio paulistano', x: 3137, z: 120, pay: 800, veh: 'taxi' },
  { text: 'Corrida de motoboy: passe por todos os pontos', route: [[3025, 120], [3025, -120], [3250, -120], [3400, 40], [3325, 200]], pay: 1500, time: 90 },
  { text: 'Volte ao Rio e busque a mala no porto', x: -300, z: 75, pay: 1200 },
  { text: 'Leve a mala até o estádio carioca', x: -225, z: 0, pay: 1000 },
  { text: 'Era uma armadilha! Despiste a polícia', pay: 3000, wanted: 3, done: () => wanted === 0, end: 'Fim do capítulo 2!' },
  { text: 'Capítulo 3 — A Família: compre uma arma na armaria (E)', x: ARMORIES[0][0], z: ARMORIES[0][1], pay: 500, done: () => crime.state.weapon >= 0 },
  { text: 'Tome o Porto dos Corvos (F atira)', x: -225, z: 75, pay: 1000, done: () => crime.state.turf.has(0) },
  { text: 'Abra seu império: compre uma empresa', x: -37, z: 32, pay: 500, done: () => crime.state.owned.size >= 1 },
  { text: 'Vá à sede e recrute um capanga', x: -37, z: 48, pay: 500, done: () => crime.state.crew >= 1 },
  { text: 'Tome a Favela do Morro', x: -190, z: -150, pay: 2000, done: () => crime.state.turf.has(1) },
  { text: 'Elimine o gerente dos Corvos nos arcos', x: -37, z: -30, pay: 2500, boss: [-37, -18], done: () => crime.bossDead() },
  { text: 'Expanda para SP: tome o Bairro Oriental', x: 3325, z: -40, pay: 3000, done: () => crime.state.turf.has(3) },
  { text: 'Tome a área do Estádio Paulistano', x: 3137, z: 120, pay: 3000, done: () => crime.state.turf.has(4) },
  { text: 'Derrube o chefão do Sindicato no aeroporto de SP', x: 2760, z: 60, pay: 10000, boss: [2760, 55], done: () => crime.bossDead(), end: 'Você é o novo chefão!' },
];
let mission = 0, step = 0, timer = 0, money = 0, wanted = 0, calm = 0, caught = 0, msgTime = 0;

const marker = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 30, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
scene.add(marker);

let lastSaid = '';
function say(text, secs = 2.5) {
  $('msg').textContent = text; msgTime = secs; lastSaid = text; $('msg').classList.toggle('long', text.length > 34);
  if (!openAt) return;                       // com o menu aberto a resposta aparece dentro dele
  let reply = $('menu').querySelector('em');
  if (!reply) { reply = document.createElement('em'); $('menu').querySelector('b')?.after(reply); }
  reply.textContent = text;
}
// aviso de cada entrada e saída de dinheiro, com o motivo
let seenMoney = null, seenDirty = null, taskKey = '';
function toast(text, note, kind) {
  const t = document.createElement('div'), why = document.createElement('small');
  t.className = kind; t.textContent = text; why.textContent = note; t.append(why);
  $('toasts').append(t);
  setTimeout(() => t.remove(), kind === 'dirty' ? 7000 : 4500);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}
function tasks(list) {
  const live = list.filter((t) => t[1]), key = JSON.stringify(live);
  if (key === taskKey) return;
  taskKey = key;
  $('job').replaceChildren(...live.map(([tag, text, color]) => {
    const row = document.createElement('span'), head = document.createElement('b');
    head.textContent = tag; head.style.color = color; row.append(head, text); return row;
  }));
}
function moneyToast() {
  const dirty = city.state.dirty;
  if (seenDirty !== null && started && dirty > seenDirty) toast(`+ R$ ${(dirty - seenDirty).toLocaleString('pt-BR')} sujo`, 'Lave num comércio seu ou com o Seu Nestor para poder gastar', 'dirty');
  seenDirty = dirty;
  if (seenMoney === null || !started) { seenMoney = money; return; }
  const d = money - seenMoney;
  if (!d) return;
  seenMoney = money;
  toast(`${d > 0 ? '+' : '−'} R$ ${Math.abs(d).toLocaleString('pt-BR')}`, msgTime > 0 ? lastSaid : d > 0 ? 'recebido' : 'pagamento', d < 0 ? 'out' : '');
}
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
  [2650, -40], [2987, -80], [3062, 80], [3137, 160], [3212, 0], [3287, -40], [3400, 200],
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
const progress = () => ({ v: 2, homes: homes.data(), mission, money, cards: [...found], crime: crime.data(), city: city.data(), love: romance.data(), empire: empire.data(), favors: favors.data(), powers: powers.data() });
const SAVE = 'asfalto-save';
// salvamento: versão no arquivo e cópia do anterior; se o principal estiver estragado, volta a cópia
const valid = (d) => d && typeof d === 'object' && Number.isFinite(d.mission) && Number.isFinite(d.money);
function load() {
  for (const key of [SAVE, SAVE + '-copia']) {
    try { const d = JSON.parse(localStorage.getItem(key)); if (valid(d)) return d; } catch { /* tenta a cópia */ }
  }
  return null;
}
function save() {
  try {
    const old = localStorage.getItem(SAVE);
    if (old) try { if (valid(JSON.parse(old))) localStorage.setItem(SAVE + '-copia', old); } catch { /* não copia lixo */ }
    localStorage.setItem(SAVE, JSON.stringify(progress()));
  } catch { /* sem armazenamento */ }
}

// ---------- controles ----------
const keys = {};
let started = false;
function press(code) {
  if (code === 'KeyR' && !player.car && !trip) crime.reload();
  if (trip) {                                      // no voo comercial só dá para trocar a vista ou pular
    if (code === 'KeyV') trip.window = !trip.window;
    if (code === 'KeyE') trip.t = Math.max(trip.t, 0.999);
    return;
  }
  if (code === 'KeyB') return bribe();
  if (code === 'KeyV') { firstPerson = !firstPerson; return say(firstPerson ? 'Visão em primeira pessoa' : 'Visão de trás', 1.2); }
  if (impacts.fallen && (code === 'KeyE' || code === 'KeyP' || code === 'KeyG')) return;
  if (code === 'KeyE') interact();
  if (code === 'KeyG') (openAt ? closeMenu() : showMenu(city.gps()));
  if (code === 'KeyQ') crime.switchWeapon();
  if (code === 'KeyP') {
    if (empire.ringing) empire.answer();
    else if (openAt) closeMenu();
    else {
      romance.phone([['Ligar para o Capo Salvatore', () => setTimeout(empire.callBoss)], ['Meu império', () => setTimeout(empire.goods)], ['Namoradas e contatos', () => setTimeout(romance.people)],
        ['Comandar capangas', () => setTimeout(crewMenu)],
        ['Poderes da patente', () => setTimeout(powers.open)],
        ['Minha casa: ir agora', () => { closeMenu(); goHome(); }],
        ['Marcar reunião com um chefe (pedir favor)', () => setTimeout(favors.open)],
        [`Escolta: ${convoy.on ? 'ligada' : 'desligada'}`, () => { closeMenu(); const on = convoy.toggle(); say(!on ? 'Escolta dispensada' : crime.rank() < 2 ? `Escolta é para ${RANKS[2].name} ou mais` : 'Escolta ligada', 2.5); }], ['Soltar fogos', () => { closeMenu(); events.fireworks(); }], ['Chamar meu carro', () => { closeMenu(); callCar(); }], ['Chamar o helicóptero', () => { closeMenu(); callHeli(); }], ['Chamar o motorista', () => setTimeout(driverMenu)], ['Invadir um território', () => setTimeout(invadeMenu)], ['Poder e territórios', () => setTimeout(powerMenu)], ['Escada de cargos', () => setTimeout(ladderMenu)], ['Convocar reunião de chefes', () => { closeMenu(); summit.convene(); }], ['Delegar serviço aos capangas', () => setTimeout(ops.missions)], ['Mandar comboio armado', () => setTimeout(ops.invade)],
        ...(crime.rank() >= TREASURER && city.state.dirty ? [[`Caixa da Família: lavar R$ ${city.state.dirty} (fica 85%)`, () => { const got = Math.round(city.state.dirty * 0.85); city.state.dirty = 0; money += got; closeMenu(); say(`O tesoureiro lavou tudo: +R$ ${got}`, 3); save(); }]] : []), ...(crime.raid ? [[`Traçar rota para defender ${crime.raid.name}`, () => { closeMenu(); empire.setWaypoint({ x: crime.raid.x, z: crime.raid.z, label: crime.raid.name }); }]] : []),

        ...(empire.job ? [['Desistir do serviço da Família', () => { closeMenu(); empire.cancel(); }]] : [])]);
      openAt.sticky = true;
    }
  }
  if (/^Digit[1-9]$/.test(code)) $('menu').querySelectorAll('button')[code.slice(5) - 1]?.click();
  if (code === 'Escape') { closeMenu(); promo.close(); }
  if (code === 'KeyT') { manualDusk = true; duskWanted = 1 - duskWanted; say(duskWanted ? 'Fim de tarde' : 'Dia', 1.2); }
  if (code === 'KeyM') toggleMute();
  if (code === 'KeyN') toggleBigMap();
}
let openAt = null;
function closeMenu() { $('menu').style.display = 'none'; openAt = null; document.body.classList.remove('menuopen'); }
function showMenu([title, options]) {
  const box = $('menu');
  const before = openAt && box.querySelector('em')?.textContent;
  box.innerHTML = `<b>${title}</b>`;
  if (before) { const reply = document.createElement('em'); reply.textContent = before; box.append(reply); }
  document.body.classList.add('menuopen');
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
const jetFare = () => (powers.owns('Aeroporto Particular') || powers.owns('Revenda de Jatinhos') ? 0 : 800);
function airportMenu() {
  const p = player.mesh.position;
  const hall = publics.findIndex((b) => b.kind === 'aero' && b.inside(p.x, p.z));
  const at = hall >= 0 ? publics[hall].airport : AIRPORTS.findIndex((a) => Math.hypot(p.x - a.board[0], p.z - a.board[1]) < 9);
  if (player.car || at < 0) return null;
  const from = AIRPORTS[at];
  const flights = AIRPORTS.map((to, i) => [to, i]).filter(([to, i]) => i !== at && !to.private && !from.private).map(([to, i]) => {
    const price = 100 + Math.round(Math.abs(to.x0 - from.x0) / 10) ;
    return [`Voar para ${to.name} — R$ ${price}`, () => {
      if (money < price) return say('Dinheiro insuficiente', 1.5);
      money -= price; wanted = 0; closeMenu(); startTrip(at, i);
    }];
  });
  if (!empire.state.jet) flights.push([`Comprar um jatinho na revenda — R$ ${JET.legal}`, () => {
    if (money < JET.legal) return say('Dinheiro insuficiente', 1.5);
    money -= JET.legal; empire.state.jet = true; closeMenu(); say('O jatinho é seu: está na pista do Rio', 3); save();
  }]);
  else flights.unshift(['✈ Pilotar o jatinho da Família daqui', () => { closeMenu(); flyFrom(from); }], [`✈ Jatinho com piloto particular — ${jetFare() ? `R$ ${jetFare()}` : 'de graça (aeroporto seu)'}`, () => setTimeout(() => {
    const goal = objective(), best = goal ? airportOf(goal) : -1;
    const all = AIRPORTS.map((to, i) => [to, i]).filter(([, i]) => i !== at).sort(([, i], [, j]) => (j === best) - (i === best));
    showMenu(['Comandante: qual o destino?', all.map(([to, i]) => [i === best ? `★ Missão: ${to.name}` : to.name, () => {
      if (money < jetFare()) return say('Dinheiro insuficiente', 1.5);
      money -= jetFare(); wanted = 0; closeMenu(); startTrip(at, i, true); say(`Comandante: "Bem-vindo a bordo. Próxima parada, ${to.name}."`, 3.5);
    }])]);
    openAt.sticky = true;
  })]);
  return [`Aeroporto · ${from.name}`, flights];
}
// ---------- patente alta: motorista leva aonde mandar ----------
const PATENT = 2;                                            // Chefe de Cidade em diante
let chauffeur = null;
function driverMenu(car) {
  if (crime.rank() < PATENT) return say(`Motorista é para quem é ${RANKS[PATENT].name} ou mais`, 3);
  if (player.car || trip) return say('Desça do veículo para chamar o motorista', 2);
  const at = player.mesh.position;
  const wanted_ = mapPoints().filter((p) => p.type !== 'cartao' && !(p.x > 4000 || p.z > 250))
    .sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z));
  const list = [...(empire.target() ? [['Destino do serviço', { x: empire.target()[1], z: empire.target()[2], label: 'destino do serviço' }]] : []),
    ...wanted_.filter((p, i) => wanted_.findIndex((q) => q.label === p.label) === i).map((p) => [p.label, p])];
  showMenu(['Motorista · para onde, chefe?', list.map(([label, p]) => [`${label} · ${Math.round(Math.hypot(p.x - at.x, p.z - at.z))} m`, () => { closeMenu(); ride(p, car); }])]);
}
// ---------- o carro da Família: um só, o da patente ----------
let familyCar = null;
const isFamily = (c) => !!c && (c === familyCar || convoy.cars.includes(c));
function adopt(c) {
  convoy.take(c);
  if (familyCar && familyCar !== c && familyCar !== player.car) { scene.remove(familyCar.mesh); const i = parked.indexOf(familyCar); if (i >= 0) parked.splice(i, 1); }
  familyCar = c;
  if (!parked.includes(c)) parked.push(c);
}
function callCar() {
  const v = rankCar(crime.rank());
  if (!v || empire.state.family !== 'sim') return say(`Carro da Família é para ${RANKS[2].name} ou mais`, 3);
  if (player.car || trip) return say('Desça do veículo primeiro', 2);
  const at = player.mesh.position;
  const c = new Vehicle(scene, 'car', at.x + Math.cos(player.h) * 3.2, at.z - Math.sin(player.h) * 3.2, player.h, v.color, v.style);
  collide(c.pos, 1.6); c.mesh.rotation.y = c.h; if (c.rider) c.rider.visible = true;
  adopt(c); say(`${v.name} está do seu lado`, 2.5);
}
function carMenu(c) {
  showMenu([c === familyCar ? 'Seu carro da Família' : 'Carro da escolta', [
    ['Dirigir eu mesmo', () => { closeMenu(); adopt(c); drive(c); }],
    ['Ir com o motorista', () => { closeMenu(); adopt(c); setTimeout(() => driverMenu(c)); }],
  ]]);
}
function ride(to, car) {
  const at = player.mesh.position;
  if (!car) { callCar(); car = familyCar; if (!car) return; }
  if (car.me) car.me.visible = false;
  const route = [...empire.path(at, to), { x: to.x, z: to.z }];
  player.car = player.last = car; player.mesh.visible = false;
  if (car.rider) car.rider.visible = true;
  chauffeur = { car, route, i: 1, to };
  car.pos.y = 0;
  say(`Motorista: "Deixa comigo, chefe." (E para descer)`, 3);
}
function driveChauffeur(dt) {
  const c = chauffeur.car, next = chauffeur.route[chauffeur.i];
  if (player.car !== c) return (chauffeur = null);
  if (!next) { c.v = 0; say(`Chegamos: ${chauffeur.to.label}`, 2.5); chauffeur = null; if (c.me) { c.rider.visible = false; c.me.visible = true; } return; }
  // anda na faixa da direita, sem passar por cima do canteiro
  const prev = chauffeur.route[chauffeur.i - 1], sx = next.x - prev.x, sz = next.z - prev.z, len = Math.hypot(sx, sz) || 1;
  const lane = chauffeur.i < chauffeur.route.length - 1 ? ROAD / 4 : 0;
  const dx = next.x - (sz / len) * lane - c.pos.x, dz = next.z + (sx / len) * lane - c.pos.z, gap = Math.hypot(dx, dz);
  if (gap < 3) { chauffeur.i++; return; }
  let diff = Math.atan2(dx, dz) - c.h; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  c.h += diff * Math.min(1, dt * 4);
  const left = chauffeur.route.length - chauffeur.i;
  const want = Math.abs(diff) > 0.6 ? 7 : left <= 1 ? Math.min(22, 4 + gap * 0.5) : 22;
  c.v += THREE.MathUtils.clamp(want - c.v, -30 * dt, 9 * dt);
  const step = Math.min(gap, c.v * dt);
  c.pos.x += (dx / gap) * step; c.pos.z += (dz / gap) * step;
  collideCar(c.pos, c.h);
  c.mesh.rotation.y = c.h; player.mesh.position.copy(c.pos); player.h = c.h;
}
// carros esperando nos aeroportos e nas outras cidades
[[2130, 135], [2142, 135], [2962, 285], [2990, 355], [3040, 355], [1100, 89], [1180, 89], [1166, -36], [3660, 109], [3760, 109],
 [4642, 140], [4560, 44], [4600, -16], [4160, 116], [4260, 116], [4195, 180], [3650, 172]].forEach(([x, z], i) => {
  parked.push(new Vehicle(scene, 'car', x, z, Math.PI / 2, paints[i % paints.length], STYLE_NAMES[(i * 3) % STYLE_NAMES.length]));
});
const convoy = createConvoy({ scene, player, api: { rank: () => (empire.state.family === 'sim' ? crime.rank() : 0), style: () => rankCar(crime.rank())?.style || 'sedan', route: () => chauffeur ? chauffeur.route.slice(chauffeur.i) : empire.route } });
const family = createFamily({ scene, player, crime, say, save: () => save(), showMenu: (m) => { showMenu(m); openAt.sticky = true; }, closeMenu, money: () => money, pay: (n) => (money += n) });
// o esportivo do chefe fica estacionado na Casa da Família
parked.push(new Vehicle(scene, 'car', 546, -64, Math.PI / 2, '#8a0f1a', 'conceito'));
parked.push(new Vehicle(scene, 'car', 546, -57, Math.PI / 2, '#0b0c0e', 'colosso'));
parked.push(new Vehicle(scene, 'car', 546, -50, Math.PI / 2, '#0b0c0e', 'imperial'));
buildDistrict(scene)(parked);
const air = createAirCover({
  scene, say, shot: (k, v) => shotSound(k, v), rank: () => (empire.state.family === 'sim' ? crime.rank() : 0),
  fight: { underFire: () => crime.underFire(), threats: (p, r) => crime.threats(p, r), airShot: (a, f, d) => crime.airShot(a, f, d), blast: (x, z, r, d) => crime.blast(x, z, r, d) },
});
const powers = createPowers({
  say, showMenu: (m) => { showMenu(m); openAt.sticky = true; }, closeMenu,
  api: {
    rank: () => (empire.state.family === 'sim' ? crime.rank() : 0), money: () => money, pay: (n) => (money += n), gain: (n) => crime.gain(n), save: () => save(),
    dirty: (n) => (city.state.dirty += n), send: (t, back) => crime.send(t, back), lose: () => crime.lose(), war: () => crime.raidNow(),
    wanted: () => wanted, wantedSet: (n) => (wanted = n), addWanted: (n) => addWanted(n), clearWanted: () => (wanted = 0),
    owned: (i) => crime.state.owned.has(i), party: () => events.fireworks(8),
  },
});
const summit = createSummit({
  scene, player, say, showMenu: (m) => { showMenu(m); openAt.sticky = true; }, closeMenu,
  api: {
    rank: () => (empire.state.family === 'sim' ? crime.rank() : 0), rankName: (i) => RANKS[i].name, title: () => crime.rankName(),
    route: (x, z) => empire.setWaypoint({ x, z, label: 'Reunião de chefes' }), job: () => empire.board(), save: () => save(), gain: (n) => crime.gain(n),
    launderAll: (rate) => { const got = Math.round(city.state.dirty * rate); city.state.dirty = 0; money += got; return got; },
    pay: (n) => (money < n ? false : ((money -= n), true)), peace: (s) => crime.peace(s), war: () => crime.raidNow(), ambush: (x, z) => crime.spawnFoes(x, z, 7),
  },
});
const ops = createOps({
  scene, player, say, crime, showMenu: (m) => { showMenu(m); openAt.sticky = true; }, closeMenu,
  api: {
    dirty: (n) => { const got = Math.round(n * perks(crime.level()).job); city.state.dirty += got; return got; },
    pay: (n) => (money < n ? false : ((money -= n), true)), path: (a, b) => empire.path(a, b), save: () => save(),
  },
});
const scenery = buildScenery(scene);
function lotteryMenu() {
  const p = player.mesh.position;
  if (!scenery.lotericas.some((l) => Math.hypot(p.x - l.x, p.z - l.z) < 4) || nearest()) return null;
  const bet = (price, odds) => () => {                                   // sorteio fictício, só com dinheiro do jogo
    if (money < price) return say('Dinheiro insuficiente', 1.5);
    money -= price; const r = Math.random(), win = odds.find(([chance]) => r < chance);
    if (win) money += win[1]; closeMenu(); say(win ? `Deu sorte! Prêmio de R$ ${win[1]}` : 'Não foi dessa vez…', 3); save();
  };
  return ['Lotérica Trevo de Ouro', [
    ['Aposta simples — R$ 5', bet(5, [[0.001, 2000], [0.02, 60], [0.15, 10]])],
    ['Bolão da firma — R$ 50', bet(50, [[0.002, 9000], [0.04, 300], [0.18, 70]])],
  ]];
}
function gasMenu() {
  const c = player.car, p = c ? c.pos : player.mesh.position;
  const at = scenery.stations.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < 11);
  if (!at || (c && Math.abs(c.v) > 2) || (!c && nearest())) return null;                   // perto de um carro, E entra nele
  const buy = (price, text, apply) => () => { if (money < price) return say('Dinheiro insuficiente', 1.5); money -= price; apply(); closeMenu(); say(text, 2.5); save(); };
  return [at.name, [
    ['Lanche e café — R$ 30 (vida cheia)', buy(30, 'Pão de queijo e café: renovado!', () => (crime.state.hp = 100))],
    ...(c ? [['Lavar e consertar o veículo — R$ 250', buy(250, 'Tá novo de novo', () => (c.damage = 0))]] : []),
    ['Comprar colete — R$ 900', buy(900, 'Colete no corpo', () => (crime.state.armor = 100))],
    ...(c ? [['Descer do veículo', () => { closeMenu(); enterExit(); }]] : []),
  ]];
}
let atHouse = false;
function updateHouse(pos) {                                     // chegando em casa, a escolta já está no pátio
  const d = Math.hypot(pos.x - HOUSE[0], pos.z - HOUSE[1]);
  if (!atHouse && d < 45 && !player.car && !trip && empire.state.family === 'sim') { atHouse = true; convoy.welcome(HOUSE[0], HOUSE[1] + 19, Math.PI / 2); }
  else if (d > 80) atHouse = false;
}
const cayman = buildCayman(scene);
// ---------- aviões parados nos pátios ----------
AIRPORTS.forEach((a, i) => {
  [[a.x1 - 22, a.z + 24, i % 2 ? 'taxi' : 'carga'], [a.x1 - 52, a.z + 23, 'taxi']].slice(0, a.id === 'santos' ? 1 : 2).forEach(([x, z, type]) => {
    const m = buildPlane(type); m.userData.inside.visible = false; m.position.set(x, 0, z); m.rotation.y = -Math.PI / 2; scene.add(m);
    solids.push({ x0: x - 7, z0: z - 2, x1: x + 7, z1: z + 2 });
  });
});
// ---------- helicóptero ----------
const HELI_RANK = 4, HELI_HOME = [590, -64, -Math.PI / 2];
const heli = new Heli(scene, ...HELI_HOME);
const favela = createFavelaLife(scene);
const canHeli = () => empire.state.family === 'sim' && crime.rank() >= HELI_RANK;
window.__air = () => air.count;
function heliDestinations(go) {
  const at = heli.pos;
  const list = [['Casa da Família', HELI_HOME[0], HELI_HOME[1]], ...AIRPORTS.filter((a) => !a.private).map((a) => [`Aeroporto · ${a.name}`, a.board[0] - 6, a.z - 14]),
    ['Fortaleza em Cayman', 5320, 30], ['Orla do Rio', 60, 140], ['Favela do Morro', -150, -126]].filter(([, x, z]) => Math.hypot(x - at.x, z - at.z) > 30);
  const goal = objective();
  if (goal && Math.hypot(goal.x - at.x, goal.z - at.z) > 30) list.unshift(['★ Destino da missão', goal.x, goal.z]);
  showMenu(['Piloto: para onde, chefe?', list.map(([label, x, z]) => [`${label} · ${Math.round(Math.hypot(x - at.x, z - at.z))} m`, () => { closeMenu(); go({ x, z, label }); }])]);
  openAt.sticky = true;
}
function boardHeli(to) {
  player.car = heli; player.mesh.visible = false; heli.auto = to || null;
  say(to ? `Piloto: "Decolando para ${to.label}." (T para pular o voo)` : 'Espaço sobe · Shift desce · W/S frente e ré · A/D vira · V cabine', 5);
}
function heliMenu() {
  if (!canHeli()) return say(`Helicóptero é para ${RANKS[HELI_RANK].name} ou mais`, 3);
  showMenu(['Helicóptero da Família', [
    ['Pilotar eu mesmo', () => { closeMenu(); boardHeli(); }],
    ['Voar com o piloto — R$ 500', () => setTimeout(() => heliDestinations((to) => {
      if (money < 500) return say('Dinheiro insuficiente', 1.5);
      money -= 500; boardHeli(to);
    }))],
  ]]);
}
function callHeli() {
  if (!canHeli()) return say(`Helicóptero é para ${RANKS[HELI_RANK].name} ou mais`, 3);
  if (player.car || trip) return say('Desça do veículo primeiro', 2);
  const at = player.mesh.position;
  heli.park(at.x + Math.cos(player.h) * 7, at.z - Math.sin(player.h) * 7, player.h); collide(heli.pos, heli.spec.r);
  say('O helicóptero pousou do seu lado', 2.5);
}
function caymanMenu() {
  const p = player.mesh.position;
  if (Math.hypot(p.x - cayman.door[0], p.z - cayman.door[1]) > 6) return null;
  return ['Fortaleza Montenegro', [
    ['Descansar no castelo', () => { closeMenu(); crime.state.hp = 100; player.boost = 0; say('Você descansou na fortaleza', 2.5); save(); }],
    ['Chamar meu carro', () => { closeMenu(); callCar(); }],
    ['Ver o poder da Família', () => setTimeout(powerMenu)],
  ]];
}
// ---------- painel de poder e domínio de áreas ----------
function powerMenu() {
  const pw = crime.power(), bonus = perks(crime.level()), turf = crime.state.turf;
  const line = (text) => [text, () => {}];
  showMenu([`Poder · ${crime.rankName()}`, [
    line(`Influência ${pw.influence} · Força ${pw.force} · Renda R$ ${crime.earnings()} a cada 30s`),
    line(`Próximo: ${pw.next.name} (faltam ${pw.next.need} de respeito)`),
    line(`Bônus: renda +${Math.round((bonus.income - 1) * 100)}% · serviços +${Math.round((bonus.job - 1) * 100)}% · suborno −${Math.round(bonus.bribe * 100)}%`),
    ...REGIONS.map((r) => line(`${crime.holds(r) ? '♛ DOMINADA' : 'Região'} ${r.name}: ${r.turfs.filter((i) => turf.has(i)).length}/${r.turfs.length} áreas${crime.holds(r) ? ' · renda em dobro' : ''}`)),
    ['Invadir um território', () => setTimeout(invadeMenu)],
  ]]);
  openAt.sticky = true;
}
// ---------- escada de cargos ----------
const TREASURER = 7;
const DUTIES = ['começa de baixo', '1 capanga', 'carro da Família e motorista', 'reunião de chefes e mais capangas', 'jatinho e helicóptero', 'limusine', 'áreas no exterior', 'caixa: lava dinheiro pelo celular', '8 capangas', 'escolta com 4 motos', 'comboio completo', 'manda em tudo; níveis sem fim'];
function ladderMenu() {
  const at = crime.rank();
  showMenu([`Você é ${crime.rankName()}`, RANKS.map((r, i) => [`${i < at ? '✓' : i === at ? '▶' : '🔒'} ${r.name} · ${r.at} de respeito · ${DUTIES[i]}`, () => {}])]);
  openAt.sticky = true;
}
// ---------- suborno (mecânica de jogo) ----------
const bribePrice = () => Math.round(700 * wanted * wanted * (1 - perks(crime.level()).bribe) * (powers.state.police ? 0.4 : 1));
function bribe() {
  if (!wanted || trip) return;
  const price = bribePrice();
  if (money + city.state.dirty < price) return say(`O suborno custa R$ ${price}: dinheiro insuficiente`, 2.5);
  const dirty = Math.min(city.state.dirty, price);              // gasta primeiro o dinheiro sujo
  city.state.dirty -= dirty; money -= price - dirty; wanted = 0; caught = 0; calm = 0;
  say(`Suborno aceito: R$ ${price}. A polícia "não viu nada"`, 3); beep(700); save();
}
const bribeButton = document.createElement('button');
bribeButton.id = 'bribe';
bribeButton.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:6;display:none;padding:9px 16px;border:0;border-radius:20px;background:#1c6b3ae6;color:#fff;font:700 14px system-ui;cursor:pointer';
bribeButton.onclick = () => { bribeButton.blur(); bribe(); };
document.body.append(bribeButton);
const events = createEvents({ scene, player, say, api: {
  nodes: () => nodes, pay: (n) => (money += n), gain: (n) => crime.gain(n), respect: () => crime.state.respect,
  spawnFoes: (x, z, n) => crime.spawnFoes(x, z, n), boom: () => shotSound(2, 0.25),
  calm: () => !empire.job && !wanted && !player.car && !trip && !homes.current,
} });
// ---------- ordens para os capangas ----------
function crewMenu() {
  const free = crime.ready(), n = free.length;
  if (!crime.state.crew) {
    if (!RANKS[crime.rank()].crew) return say(`Capangas são para ${RANKS[1].name} ou mais`, 3);
    return showMenu(['Você está sem capangas', [['Chamar os homens da Família', () => { closeMenu(); say(`${crime.reinforce()} capanga(s) chegaram`, 2.5); save(); }]]]);
  }
  const busy = () => say('Todos os capangas estão ocupados', 2);
  const spot = () => { const p = player.mesh.position; return [p.x + Math.cos(player.h) * 4, p.z - Math.sin(player.h) * 4]; };
  showMenu([`Capangas · ${n} livre(s) de ${crime.state.crew} · ordem: ${crime.orderName === 'esperar' ? 'vigiar o local' : 'me proteger'}`, [
    ['Me proteger (atiram em rivais e na polícia)', () => { closeMenu(); crime.order('proteger'); say('Capanga: "Tô contigo, chefe."', 2.5); }],
    ...crime.gearItem(),
    ['Fazer um serviço sem mim', () => setTimeout(ops.missions)],
    ['Mandar comboio armado invadir', () => setTimeout(ops.invade)],
    ['Ficar aqui vigiando', () => { closeMenu(); crime.order('esperar'); say('Capanga: "Deixa que eu seguro aqui."', 2.5); }],
    ['Arrumar um carro para mim', () => {
      closeMenu();
      if (!crime.send(12, () => {
        const [x, z] = spot(), car = new Vehicle(scene, 'car', x, z, player.h, '#15171b', 'serrano');
        parked.push(car); say('Capanga: "Tá na mão, chefe." Carro ao seu lado', 3);
      })) return busy();
      say('Capanga foi buscar um carro', 2);
    }],
    ['Fazer uma entrega (volta com dinheiro sujo)', () => {
      closeMenu();
      if (!crime.send(60, () => {
        if (Math.random() < 0.15) return say('Capanga: "Deu ruim, chefe. Perdi a carga."', 4);
        const pay = 1500 + Math.floor(Math.random() * 16) * 100;
        city.state.dirty += pay; crime.gain(40); say(`Entrega feita: R$ ${pay} em dinheiro sujo`, 4); save();
      })) return busy();
      say('Capanga saiu para a entrega (1 min)', 2.5);
    }],
  ]]);
}
// ---------- patente alta: invadir território com os capangas ----------
function invadeMenu() {
  if (crime.rank() < 2) return say(`Invasão é para ${RANKS[2].name} ou mais`, 3);
  const open = TURFS.map((t, i) => [t, i]).filter(([, i]) => !crime.state.turf.has(i));
  showMenu([open.length ? 'Invadir território' : 'Todos os territórios já são seus', open.map(([t]) => [`${(t.rank || 0) > crime.rank() ? `🔒 ${RANKS[t.rank].name} · ` : ''}${t.name} · ${t.men} rivais`, () => {
    if ((t.rank || 0) > crime.rank()) return say(`Área para ${RANKS[t.rank].name} ou mais`, 2.5);
    closeMenu();
    const n = crime.reinforce();
    empire.setWaypoint({ x: t.x, z: t.z, label: t.name });
    say(`Invasão de ${t.name}: ${n} capanga(s) com você. Siga a rota ou chame o motorista`, 4);
  }])]);
}
// o jatinho do jogador é levado até a pista do aeroporto em que ele está
function flyFrom(a) {
  jet.park(a.x0 + 24, a.z, Math.PI / 2);
  player.mesh.position.set(a.x0 + 24, 0, a.z - 4.5);
  enterExit();
  say(`Jatinho na pista de ${a.name}: segure W para acelerar e Espaço para subir`, 4);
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
function stationMenu() {
  const p = player.mesh.position, b = publics.find((q) => q.kind === 'policia' && q.inside(p.x, p.z));
  if (!b) return null;
  const desk = city.police();
  if (desk[0].startsWith('Concurso')) return desk;                      // prova em andamento
  return [b.name, [...desk[1], ['Registrar um boletim de ocorrência', () => { closeMenu(); say('Ocorrência registrada', 2); }],
    ...(wanted ? [[`Pagar fiança e limpar a ficha — R$ ${wanted * 800}`, () => {
      if (money < wanted * 800) return say('Dinheiro insuficiente', 1.5);
      money -= wanted * 800; wanted = 0; closeMenu(); say('Ficha limpa', 2); save();
    }]] : [])]];
}
const placeMenu = () => (player.car ? gasMenu() : stationMenu() || caymanMenu() || gasMenu() || lotteryMenu() || favors.menu() || summit.menu() || family.menu() || homes.menu() || romance.menu() || city.menu() || crime.menu() || airportMenu() || shopMenu());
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
const empire = createEmpire({
  scene, player, say, beep, closeMenu, nodes,
  showMenu: (m) => { showMenu(m); openAt.sticky = true; },
  api: {
    money: () => money, pay: (n) => (money += n), save: () => save(), rank: () => crime.rank(), gain: (n) => crime.gain(n),
    dirty: (n) => (city.state.dirty += Math.round(n * perks(crime.level()).job)), dirtyMoney: () => city.state.dirty, owned: () => crime.state.owned,
    wanted: () => wanted, addWanted: (n) => addWanted(n), spawnFoes: (x, z, n) => crime.spawnFoes(x, z, n),
    landed: () => player.car?.kind === 'plane' && player.car.alt < 0.5,
    drop: (list) => crime.drop(list),
    dealer: () => powers.owns('Revenda de Carros Montenegro'),
    byPilot: (x, z) => { if (!flown || Math.hypot(flown.x - x, flown.z - z) > 220) return false; flown = null; return true; },
    outfit: (o) => setOutfit(o), decline: () => startMission(MISSIONS.length), free: () => !impacts.fallen && !trip && !openAt,
    deliver: (v) => {
      const at = player.mesh.position, c = new Vehicle(scene, v.kind, at.x + 4, at.z, player.h, v.color, v.style);
      collide(c.pos, 1.6); if (v === rankCar(crime.rank())) { if (c.rider) c.rider.visible = true; adopt(c); } else parked.push(c); say(`${v.name} está do seu lado`, 2);
    },
  },
});
const favors = createFavors({
  scene, player, say, showMenu: (m) => { showMenu(m); openAt.sticky = true; }, closeMenu,
  api: {
    rank: () => (empire.state.family === 'sim' ? crime.rank() : 0), rankName: (i) => RANKS[i].name,
    route: (x, z, label) => empire.setWaypoint(x === null ? null : { x, z, label }), save: () => save(), gain: (n) => crime.gain(n), pay: (n) => (money += n),
    men: () => { crime.reinforce(); crime.state.armor = 100; }, clearWanted: () => (wanted = 0), peace: (s) => crime.peace(s),
    weapons: () => { if (!GEAR[crime.state.gear + 1]) return false; crime.upgrade(); return true; },
    start: (job, done) => empire.start(job, done),
  },
});
// ---------- voo comercial ----------
let trip = null, flown = null;                              // flown: onde o piloto acabou de deixar o chefe
// ponto da missão atual, para os pilotos
const objective = () => {
  const t = empire.target();
  if (t) return { x: t[1], z: t[2] };
  return marker.visible ? { x: marker.position.x, z: marker.position.z } : empire.waypoint;
};
const airportOf = (p) => AIRPORTS.map((a, i) => [a, i]).filter(([a]) => !a.private).sort(([a], [b]) => Math.hypot(a.board[0] - p.x, a.z - p.z) - Math.hypot(b.board[0] - p.x, b.z - p.z))[0][1];
const airliner = buildPlane('comercial');
airliner.visible = false; airliner.rotation.order = 'YXZ'; scene.add(airliner);
const privateJet = dressJet(buildPlane('jato'));
privateJet.visible = false; privateJet.userData.inside.visible = false; privateJet.rotation.order = 'YXZ'; scene.add(privateJet);
let ship = airliner;
function startTrip(from, to, vip = false) {
  ship = vip ? privateJet : airliner;
  const a = AIRPORTS[from], b = AIRPORTS[to], dir = b.x0 > a.x0 ? 1 : -1, dist = Math.hypot(b.x0 - a.x0, b.z - a.z);
  // decola alinhado com a pista, faz a curva no alto e pousa alinhado
  const p0 = new THREE.Vector3(dir > 0 ? a.x0 + 10 : a.x1 - 10, 0, a.z), p3 = new THREE.Vector3(dir > 0 ? b.x1 - 30 : b.x0 + 30, 0, b.z), reach = Math.max(180, Math.abs(p3.x - p0.x) * 0.4);
  const curve = new THREE.CubicBezierCurve3(p0, p0.clone().setX(p0.x + dir * reach), p3.clone().setX(p3.x - dir * reach), p3);
  trip = { to, t: 0, window: true, curve, time: THREE.MathUtils.clamp(dist / 90, 18, 45) };
  ship.visible = true; player.mesh.visible = false;
  say(`Voo para ${b.name}. V troca a vista · E pula`, 4);
}
function endTrip() {
  if (!trip) return;
  const to = AIRPORTS[trip.to];
  trip = null; ship.visible = false; if (ship.userData.seat) ship.userData.seat.visible = false; if (ship.userData.ports) ship.userData.ports.visible = true;
  player.mesh.visible = true; player.mesh.position.set(to.board[0], 0, to.board[1] - 1); first = true;
  flown = { x: to.board[0], z: to.board[1] };
  const [bx, bz] = to.board;
  // primeiro lugar sem parede no meio, para os carros não nascerem dentro do terminal
  const free = (x0, x1, z0, z1) => !solids.some((o) => o.x0 < x1 && o.x1 > x0 && o.z0 < z1 && o.z1 > z0);
  const side = [8, -8, 11, -11, 14, -14].find((d) => free(bx - 23, bx + 7, bz + d - 1.8, bz + d + 1.8) && free(bx - 1, bx + 1, Math.min(bz, bz + d), Math.max(bz, bz + d))) ?? -9;
  const n = convoy.welcome(bx - 1, bz + side, Math.PI / 2);
  if (n) player.h = side > 0 ? 0 : Math.PI;                 // desce olhando para os carros
  say(n ? `Chegada: ${to.name}. O comboio da Família está esperando` : `Chegada: ${to.name}`, 3.5);
}
function updateTrip(dt) {
  trip.t += dt / trip.time;
  if (trip.t >= 1) return endTrip();
  const ease = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b), t = trip.t, u = t * t * (3 - 2 * t);
  const height = (v) => 110 * (ease(0.14, 0.38, v) - ease(0.66, 0.93, v));
  trip.curve.getPoint(u, ship.position);
  const ahead = trip.curve.getTangent(u);
  ship.position.y = height(t);
  ship.rotation.set(-THREE.MathUtils.clamp((height(t + 0.01) - height(t)) * 0.035, -0.16, 0.2), Math.atan2(ahead.x, ahead.z), 0);
  player.mesh.position.set(ship.position.x, 0, ship.position.z);
}
function tripCamera() {
  const u = ship.userData, win = trip.window && !!u.seat?.userData.eye;
  if (u.seat) u.seat.visible = win;
  if (u.ports) u.ports.visible = !win;
  ship.updateMatrixWorld(true);
  if (win) {
    camera.position.copy(ship.localToWorld(u.seat.userData.eye.clone()));
    look.copy(u.seat.userData.eye).add(eye.set(1.4, -0.34, -0.2));
    camera.lookAt(ship.localToWorld(look));
  } else {
    camera.position.copy(ship.localToWorld(eye.set(20, 9, -34)));
    camera.lookAt(look.copy(ship.position).setY(ship.position.y + 3));
  }
  if (camera.near !== 0.1) { camera.near = 0.1; camera.updateProjectionMatrix(); }
}
// ---------- casas ----------
const homes = createHomes({
  scene, player, say, beep, closeMenu, extra: ESTATES,
  api: {
    money: () => money, pay: (n) => (money += n), save: () => save(), wardrobe: () => empire.wardrobe(),
    rest: () => { crime.state.hp = 100; player.boost = 0; wanted = 0; },
    blackout(html, then) {
      sleeping = true; $('ko').innerHTML = html; $('ko').classList.add('on', 'sleep');
      setTimeout(() => { then(); $('ko').classList.remove('on', 'sleep'); sleeping = false; }, 1800);
    },
  },
});
let sleeping = false;
const estates = createEstates({ scene, parked, say });
const promo = createPromo(() => { const h = homes.home(); empire.setWaypoint({ x: h.door.x, z: -190, label: h.p.name }); });
// leva direto para a casa (a pé, fora de perigo)
function goHome() {
  if (player.car || trip) return say('Desça do veículo primeiro', 2);
  if (wanted || crime.underFire()) return say('Agora não: tem gente atrás de você', 2.5);
  const h = homes.home();
  player.mesh.position.set(h.door.x, 0, h.door.z); player.h = player.mesh.rotation.y = h.p.face > 0 ? Math.PI : 0; first = true;
  say(`${h.p.name}${ESTATES.some((e) => e.id === h.p.id) ? '' : ' · a casa nova chega quando você virar ' + RANKS[1].name}`, 4);
}
// casa, carros e helicóptero da patente; e o aviso quando ela muda
function checkRank() {
  const best = homes.grant(crime.rank());
  for (const e of ESTATES) if (homes.state.owned[e.id] && homes.home().p.id === e.id) estates.furnish(e);
  if (best) {
    estates.furnish(best);
    if (best.pad && canHeli() && player.car !== heli) heli.park(...padOf(best), 0);
  }
  const level = crime.level(), seen = homes.state.seen ?? 0;
  if (level <= seen) return;
  homes.state.seen = level;
  const top = RANKS.length - 1, rank = crime.rank();
  promo.show(crime.rankName(), benefits(rank, Math.min(seen, top)), !!ESTATES.find((e) => e.rank > Math.min(seen, top) && e.rank <= rank));
  beep(660); setTimeout(() => beep(880), 140); setTimeout(() => beep(1100), 280);
  events.fireworks(10);
  save();
}
// ---------- mapa grande ----------
const mapPoints = () => [
  ...homes.houses.map((h) => ({ type: 'casa', x: h.door.x, z: h.door.z, label: h.p.name + (homes.state.owned[h.p.id] ? ' ✓' : '') })),
  ...city.places.map((q) => ({ type: q.id === 'arma' ? 'arma' : q.id === 'carros' ? 'carro' : 'servico', x: q.x, z: q.z, label: q.label.split(' ·')[0] })),
  ...HQS.map(([x, z]) => ({ type: 'sede', x, z, label: 'Sede Montenegro' })),
  ...BUSINESSES.map((b, i) => ({ type: 'empresa', x: b.x, z: b.z, label: b.name + (crime.state.owned.has(i) ? ' ✓' : '') })),
  ...AIRPORTS.map((a) => ({ type: 'aero', x: a.board[0], z: a.board[1], label: `Aeroporto de ${a.name}` })),
  { type: 'missao', x: 3175, z: 360, label: 'Porto de Santos' },
  ...cards.filter((c, i) => !found.has(i)).map((c) => ({ type: 'cartao', x: c.position.x, z: c.position.z, label: 'Cartão-postal' })),
  ...(marker.visible ? [{ type: 'missao', x: marker.position.x, z: marker.position.z, label: 'Objetivo' }] : []),
];
const fullMap = createMap({
  canvas: $('bigmap'), roads, player, points: mapPoints, route: () => empire.route,
  onPick: (p) => {
    if (empire.job) return say('Termine o serviço atual para marcar outro destino', 2);
    empire.setWaypoint(p); toggleBigMap(); say(`Rota: ${p.label}`, 2);
  },
});
const currentMenu = () => placeMenu() || ['', []];
function interact() {
  if (openAt) return closeMenu();
  // carro perto vale mais que o menu do aeroporto, que pega uma área grande
  const c = player.car ? null : nearest();
  if (isFamily(c)) return carMenu(c);
  if (c === heli) return heliMenu();
  if (c && airportMenu()) return drive(c);
  const m = placeMenu();
  if (m) showMenu(m); else enterExit();
}
renderer.domElement.addEventListener('pointerdown', (e) => e.pointerType === 'mouse' && started && (keys.Mouse = true));
addEventListener('pointerup', (e) => e.pointerType === 'mouse' && (keys.Mouse = false));
const toggleBigMap = () => { if (document.body.classList.toggle('bigmap')) fullMap.center(); };
$('map').onclick = () => started && toggleBigMap();
$('mapclose').onclick = () => toggleBigMap();
$('mapin').onclick = () => fullMap.zoom(1.3);
$('mapout').onclick = () => fullMap.zoom(0.77);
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
// atalho: começa montado na moto, no bairro novo
$('vila').onclick = () => {
  $('play').click(); $('vila').blur();
  if (player.car) { player.car.v = 0; enterExit(); }
  vilaBike.pos.set(VILA.x0 + 22, 0, VILA.z + 3.5); vilaBike.h = vilaBike.mesh.rotation.y = Math.PI / 2;
  player.mesh.position.set(vilaBike.pos.x - 1.5, 0, vilaBike.pos.z);
  enterExit();
};

const down = (...c) => (c.some((k) => keys[k]) ? 1 : 0);
function nearest() {
  let best = null, min = 4.5;
  for (const c of [...parked, ...convoy.cars, ...traffic, jet, heli]) {
    const d = c.pos.distanceTo(player.mesh.position) - (c === jet || c === heli ? 3 : isFamily(c) ? 1.2 : 0);
    if (d < min) { min = d; best = c; }
  }
  return best;
}

function enterExit() {
  if (chauffeur) { chauffeur.car.v = 0; chauffeur = null; }     // o motorista para para o chefe descer
  if (player.car) {
    const c = player.car;
    if (c.kind === 'plane' && c.alt > 0.5) return say('Pouse antes de sair', 1.5);
    if (Math.abs(c.v) > 6) return say('Freie para sair', 1.2);
    if (c.kind === 'plane') {
      player.h = c.h; c.v = c.throttle = 0; c.mesh.userData.inside.visible = false;
      player.mesh.position.set(c.pos.x + Math.cos(c.h) * 4, 0, c.pos.z - Math.sin(c.h) * 4);
      collide(player.mesh.position, 0.5); player.mesh.visible = true; player.car = null;
      const field = AIRPORTS.find((a) => c.pos.x > a.x0 - 30 && c.pos.x < a.x1 + 30 && Math.abs(c.pos.z - a.z) < 30);
      if (field && c.flown) {
        const p = player.mesh.position, n = convoy.welcome(p.x + 8, field.z - 14, Math.PI / 2);
        if (n) say('O comboio da Família está esperando', 3);
      }
      c.flown = false;
      return;
    }
    if (c.kind === 'boat') {                                       // só desce no píer
      if (Math.abs(c.pos.x - PIER.x) > 6 || c.pos.z > PIER.end + 2) return say('Encoste no píer para descer', 1.5);
      player.mesh.position.set(PIER.x, 0, Math.min(c.pos.z, PIER.end - 1));
      player.h = c.h; c.v = 0; player.mesh.visible = true; player.car = null;
      return;
    }
    player.h = c.h; dismount(); c.pitch = 0;
    player.mesh.position.set(c.pos.x + Math.cos(c.h) * 2.5, 0, c.pos.z - Math.sin(c.h) * 2.5);
    collide(player.mesh.position, 0.5);
    player.h = c.h; c.v = 0; c.mesh.rotation.z = 0;
    if (c.me) c.me.visible = false; else if (c.rider) c.rider.visible = false;
    if (c === familyCar && c.rider) c.rider.visible = true;     // o motorista fica esperando
    player.mesh.visible = true; player.car = null;
    return;
  }
  const c = nearest();
  if (c) drive(c);
}
function drive(c) {
  if (c === heli) return canHeli() ? boardHeli() : say(`Helicóptero é para ${RANKS[HELI_RANK].name} ou mais`, 3);
  if (c === jet) {
    if (!empire.state.jet) return say('Jatinho à venda: compre no balcão do embarque (ou pela Família, no celular)', 3.5);
    player.car = jet; player.mesh.visible = false;
    return say('W potência · A/D curva · Espaço sobe · Shift desce · V cabine', 5);
  }
  const i = traffic.indexOf(c);
  if (i >= 0) { traffic.splice(i, 1); parked.push(c); addWanted(1); }  // tomar carro na rua chama a polícia
  player.car = player.last = c; player.mesh.visible = false;
  if (c.me) { c.rider.visible = false; c.me.visible = true; }
  else if (c.kind === 'moto') {                                  // o próprio personagem monta na moto
    c.rider.visible = false; c.pitch = 0;
    player.mesh.visible = true; player.mesh.userData.ride = c; seatRider(c);
  } else if (c.rider) c.rider.visible = true;
}
const seat = new THREE.Vector3();
function seatRider(c) {
  const m = player.mesh;
  m.rotation.order = 'YXZ'; m.rotation.copy(c.mesh.rotation);
  m.position.copy(c.mesh.position).add(seat.set(0, 0, -0.27).applyEuler(c.mesh.rotation));
}
function dismount() {
  const m = player.mesh;
  if (!m.userData.ride) return;
  m.userData.ride = null; m.userData.fp = false; m.rotation.set(0, player.h, 0);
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
    const want = mustStop(c, ux, uz) || (blocked && c.wait < 4) ? 0 : slow ? 4 : c.cruise;  // depois de um tempo, fura o bloqueio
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
  if (cayman.inside(pos.x, pos.z)) { wanted = 0; caught = 0; if (crime.state.hp < 100) crime.state.hp = Math.min(100, crime.state.hp + dt * 4); }  // lá a polícia não entra
  const show = wanted && !trip ? 'block' : 'none', label = show === 'block' ? `💵 Subornar a polícia — R$ ${bribePrice()} (B)` : '';
  if (bribeButton.style.display !== show) bribeButton.style.display = show;
  if (bribeButton.textContent !== label) bribeButton.textContent = label;
  const fleet = Math.min(3, Math.ceil(wanted / 2));
  while (cops.length < fleet) {
    const spawn = nodes.map((n) => [Math.abs(Math.hypot(n.x - pos.x, n.z - pos.z) - 130), n]).sort((a, b) => a[0] - b[0])[cops.length][1];
    cops.push(new Vehicle(scene, 'police', spawn.x, spawn.z));
  }
  while (cops.length > fleet) scene.remove(cops.pop().mesh);
  let close = Infinity;
  for (const c of cops) {
    if (c.out > 0) { c.out -= dt; c.v = 0; c.lights.forEach((l) => (l.visible = false)); continue; }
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
  money = Math.max(0, money - cost); wanted = 0; caught = 0; closeMenu(); empire.fail(); leavePlane();
  if (player.car) { player.car.v = 0; enterExit(); }
  const sp = player.mesh.position.x > 1500;
  player.mesh.position.set(sp ? 2990 : -45, 0, 46);
  // a fuga precisa ser refeita
  if (MISSIONS[mission]?.wanted) startMission(mission);
}

function updatePlayer(dt) {
  const gas = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
  const steer = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
  if (player.car?.kind === 'plane') {
    const c = player.car, lift = down('Space') - down('ShiftLeft', 'ShiftRight');
    const event = c.fly(dt, gas, steer, lift);
    player.mesh.position.set(c.pos.x, 0, c.pos.z);
    if (event === 'caiu') { say('O avião caiu', 3); thudSound(); knockout(); }
    else if (event === 'decolou') say('Decolou!', 1.5);
    else if (event === 'pousou') { c.flown = true; say('Pouso feito', 1.5); }
    else if (event === 'chegou') { flown = { x: player.car.pos.x, z: player.car.pos.z }; say('Piloto: "Chegamos, chefe." (E para descer)', 3); }
    return;
  }
  if (player.car) {
    const c = player.car, impact = c.drive(dt, gas, steer * (1 - (c.pitch || 0) * 0.8), down('Space'));
    impacts.wallHit(c, impact);
    impacts.carHits(c, [...traffic, ...parked, ...cops]);
    if (!player.car) return;                                   // arremessado da moto
    const hop = impacts.bumpRide(dt, c);
    c.pos.y = c.kind === 'boat' ? Math.sin(performance.now() / 400) * 0.1 : ground(c.pos.x, c.pos.z) + hop;
    if (c.kind === 'moto') {
      const grau = down('KeyR') && c.v > 4 ? 0.72 : 0;                // empinar
      if (grau && !c.pitch) say('Grau!', 0.9);
      c.pitch = (c.pitch || 0) + (grau - (c.pitch || 0)) * Math.min(1, dt * (grau ? 2.4 : 6));
      if (c.pitch < 0.01) c.pitch = 0;
      c.mesh.rotation.x -= c.pitch;
      c.mesh.position.y += 0.72 * Math.sin(c.pitch);                  // gira em torno da roda de trás
      seatRider(c);
    } else player.mesh.position.set(c.pos.x, 0, c.pos.z);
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
  if (!impacts.fallen) { if (!player.mesh.userData.ride) lift(player.mesh); } else player.mesh.position.y = ground(player.mesh.position.x, player.mesh.position.z) + 0.25;
  for (const p of people) if (!p.dead && !(p.down > 0)) lift(p.mesh);
  for (const a of [...crime.foes, ...crime.crew]) if (!a.dead) lift(a.mesh);
  if (jet !== player.car) lift(jet.mesh);
  for (const c of [...cops, ...parked]) if (c.kind !== 'boat' && c !== player.car) lift(c.mesh);
  for (const g of romance.girls) lift(g);
}

// ---------- câmera, clima e HUD ----------
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
let first = true;
let firstPerson = false;
const eye = new THREE.Vector3();
// por dentro do carro o vidro fica quase transparente
let glassClear = false;
function setGlass(clear) {
  if (clear === glassClear) return;
  glassClear = clear; glass().opacity = clear ? 0.1 : 0.62;
}
// o ponteiro do mouse manda na mira
let mouse = null;
const caster = new THREE.Raycaster(), ndc = new THREE.Vector2();
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerdown', (e) => { mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
function pointerRay() {
  if (!mouse) return null;
  caster.setFromCamera(ndc.set((mouse.x / innerWidth) * 2 - 1, 1 - (mouse.y / innerHeight) * 2), camera);
  return caster.ray;
}
// mira na tela quando anda armado
const aimPoint = new THREE.Vector3();
function updateAim() {
  const el = $('aim'), t = started && !trip && !impacts.fallen && !openAt ? crime.aim() : null;
  if (t && !t.mouse) aimPoint.set(t.x, t.y, t.z).project(camera);
  const show = t && (t.mouse || aimPoint.z < 1);
  renderer.domElement.style.cursor = show && t.mouse ? 'none' : '';
  el.style.display = show ? 'block' : 'none';
  if (!show) return;
  el.style.transform = t.mouse ? `translate(${mouse.x}px,${mouse.y}px)` : `translate(${((aimPoint.x + 1) / 2) * innerWidth}px,${((1 - aimPoint.y) / 2) * innerHeight}px)`;
  // em primeira pessoa, levar o mouse para a beirada vira o corpo
  if (t.mouse && firstPerson && !player.car) {
    const k = (mouse.x / innerWidth) * 2 - 1;
    if (Math.abs(k) > 0.45) player.h -= Math.sign(k) * (Math.abs(k) - 0.45) * 0.07;
  }
  el.classList.toggle('locked', t.locked);
  const bar = el.querySelector('u');
  bar.style.display = t.life == null ? 'none' : 'block';
  if (t.life != null) bar.style.setProperty('--life', `${Math.round(t.life * 100)}%`);
}
const cockpit = createCockpit();
// nos modelos 3D o motorista é um personagem sentado ao volante, visto do banco de trás
let chofer = null;
function seatDriver(c) {
  if (!c?.interior) { if (chofer) chofer.visible = false; return; }
  if (!chofer) { chofer = makePerson('#15161a', '#15161a'); chofer.userData.look = 'M05'; chofer.userData.sit = chofer.userData.nested = true; }
  if (chofer.parent !== c.mesh) c.mesh.add(chofer);
  chofer.visible = true; chofer.position.set(c.eye.x, c.eye.y - 1.5, c.eye.z - 0.05);
}
function updateCamera(dt) {
  if (trip) return tripCamera();
  const c = player.car, pos = c ? c.pos : player.mesh.position, h = c ? c.h : player.h;
  const plane = c?.kind === 'plane';
  const inside = firstPerson && !impacts.fallen && (!c || c.kind === 'moto' || plane || !!c.me);
  player.mesh.userData.fp = inside && c?.kind === 'moto';
  if (!c) player.mesh.visible = !inside;
  const back = inside && !!chauffeur && chauffeur.car === c;                // de carona: olha do banco de trás
  if (c?.head) c.head.visible = !inside || back;
  seatDriver(back ? c : null);
  if (plane) { c.mesh.userData.inside.visible = inside; c.mesh.userData.visor.visible = !inside && !c.mesh.userData.skin; }
  if (jet.mesh.userData.skin) jet.mesh.userData.skin.visible = !(inside && c === jet);
  setGlass(inside && !!c?.me);
  hand.update(dt, inside && !c ? crime.state.weapon : -1);
  cockpit.update(dt, inside && !back && c && !c.interior && (c.me || c.kind === 'moto') ? c : null, homes.clock());
  const near = inside ? 0.05 : 0.5;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  if (inside) {
    const k = impacts.shake * 0.3;
    if (!c) {                                                        // a pé: olhos do personagem
      camera.position.set(pos.x + Math.sin(h) * 0.1, pos.y + 1.68 + Math.sin(player.phase) * 0.025, pos.z + Math.cos(h) * 0.1);
      camera.lookAt(look.set(pos.x + Math.sin(h) * 9, camera.position.y - 0.5, pos.z + Math.cos(h) * 9)); first = true;
      return;
    }
    c.mesh.updateMatrixWorld(true);
    if (plane) eye.copy(c.mesh.userData.eye);
    else if (c.kind === 'moto') eye.set(0, 1.66, -0.08);
    else if (back) eye.set(-c.eye.x * 0.75, c.eye.y + 0.06, c.eye.z - 1.15);
    else eye.copy(c.eye);
    camera.position.copy(c.mesh.localToWorld(eye));
    camera.position.y += (Math.random() - 0.5) * k;
    // olha para a frente acompanhando a inclinação do veículo
    look.set(0, plane ? -0.9 : c.kind === 'moto' ? -3.9 : -0.85, 9).applyQuaternion(c.mesh.quaternion).add(camera.position);
    if (c.kind === 'moto') look.set(pos.x + Math.sin(h) * 9, camera.position.y - 3.9 + (c.pitch || 0) * 6, pos.z + Math.cos(h) * 9);
    camera.up.set(0, 1, 0);
    if (plane) camera.up.set(0, 1, 0).applyQuaternion(c.mesh.quaternion);
    camera.lookAt(look); camera.up.set(0, 1, 0); first = true;
    return;
  }
  const room = !c && (homes.current || publics.find((b) => b.inside(pos.x, pos.z)));
  if (room) {                                       // dentro de um prédio: câmera alta, sem o telhado
    camPos.set(pos.x - Math.sin(h) * 2.4, pos.y + room.H + 3.2, pos.z - Math.cos(h) * 2.4);
    camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-dt * 7)); first = false;
    camera.lookAt(look.set(pos.x + Math.sin(h) * 0.6, pos.y + 0.8, pos.z + Math.cos(h) * 0.6));
    return;
  }
  const bike = c?.kind === 'moto';
  const fight = !c && crime.fighting();
  let dist = plane ? 24 : bike ? 3.3 + Math.abs(c.v) * 0.035 : c ? 7.2 + Math.abs(c.v) * 0.08 : fight ? 2.1 : 3.1;
  // aproxima a câmera quando há parede entre ela e o jogador
  for (let d = 2; !(plane && c.alt > 8) && d < dist; d += 0.5) {
    const x = pos.x - Math.sin(h) * d, z = pos.z - Math.cos(h) * d;
    if (solids.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.x1 - b.x0 > 3)) { dist = Math.max(2.5, d - 0.5); break; }
  }
  camPos.set(pos.x - Math.sin(h) * dist, 0, pos.z - Math.cos(h) * dist);
  camPos.y = Math.max(pos.y + (plane ? 7 : bike ? 2.15 : c ? 3.1 : 2.25), ground(camPos.x, camPos.z) + (bike ? 2 : c ? 2.8 : 2.1));
  const side = fight ? 0.75 : 0.45;
  if (!c) { camPos.x -= Math.cos(h) * side; camPos.z += Math.sin(h) * side; }       // a pé, câmera por cima do ombro
  camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-dt * 6));
  const k = impacts.shake;
  camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
  first = false;
  look.set(pos.x, pos.y + (plane ? 2.2 : bike ? 1.3 : c ? 1.5 : 1.55), pos.z);
  if (!c) { look.x -= Math.cos(h) * side; look.z += Math.sin(h) * side; }
  camera.lookAt(look);
}

// tarde dourada: T alterna
let dusk = 0, duskWanted = 0, manualDusk = false;
const sunDir = new THREE.Vector3(), SUN_DAY = new THREE.Color('#ffdcab'), SUN_DUSK = new THREE.Color('#ff9140'), HAZE_DUSK = new THREE.Color('#d9a078'),
  HEMI_DAY = new THREE.Color('#bcd8ff'), HEMI_DUSK = new THREE.Color('#c9a9c0');
function updateWeather(dt, pos) {
  dusk += (duskWanted - dusk) * Math.min(1, dt * 1.6);
  if (Math.abs(duskWanted - dusk) < 0.005) dusk = duskWanted;
  sky.uniforms.dusk.value = dusk;
  const k = THREE.MathUtils.clamp((pos.x - 2500) / 350, 0, 1) * THREE.MathUtils.clamp((3900 - pos.x) / 350, 0, 1) * THREE.MathUtils.clamp((300 - pos.z) / 80, 0, 1);      // garoa só em São Paulo
  scene.fog.color.lerpColors(HAZE_RIO, HAZE_SP, k);
  sky.uniforms.overcast.value = k;
  sky.mesh.position.copy(camera.position);
  sun.intensity = (3.6 - 2.6 * k) * (1 - 0.12 * dusk);
  scene.fog.color.lerp(HAZE_DUSK, dusk * (1 - 0.6 * k));
  sun.color.lerpColors(SUN_DAY, SUN_DUSK, dusk);
  hemi.color.lerpColors(HEMI_DAY, HEMI_DUSK, dusk);
  scene.environmentIntensity = 0.75 - 0.2 * k;
  // a sombra acompanha o jogador
  sun.target.position.set(pos.x, 0, pos.z);
  sun.position.copy(sunDir.lerpVectors(SUN_DIR, DUSK_DIR, dusk).normalize()).multiplyScalar(150).add(sun.target.position);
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

const mini = $('map').getContext('2d');
// velocímetro com marcha, como painel de moto
const gauge = $('gauge'), dial = gauge.getContext('2d');
const face = document.createElement('canvas'); face.width = face.height = 360;
{
  const g = face.getContext('2d'), a = (k) => Math.PI * (0.75 + 1.5 * k);
  g.translate(180, 180); g.fillStyle = '#0c0e12e6'; g.beginPath(); g.arc(0, 0, 176, 0, 7); g.fill();
  g.strokeStyle = '#aeb4bd'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 172, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.font = '700 26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let v = 0; v <= 160; v += 10) {
    const t = a(v / 160), big = v % 20 === 0;
    g.strokeStyle = v >= 130 ? '#ff4d3d' : '#e8eaee'; g.lineWidth = big ? 6 : 3;
    g.beginPath(); g.moveTo(Math.cos(t) * (big ? 138 : 148), Math.sin(t) * (big ? 138 : 148)); g.lineTo(Math.cos(t) * 162, Math.sin(t) * 162); g.stroke();
    if (big) g.fillText(v, Math.cos(t) * 112, Math.sin(t) * 112);
  }
  g.font = '600 20px system-ui'; g.fillStyle = '#9aa1ab'; g.fillText('km/h', 0, 70);
}
let grauMeters = 0, grauBest = 0;
function updateGauge(dt) {
  const c = player.car, show = !!c && c.kind !== 'boat';
  const flying = c?.kind === 'plane';
  gauge.style.display = show ? 'block' : 'none';
  const up = c?.kind === 'moto' && c.pitch > 0.12;
  if (up) grauMeters += Math.abs(c.v) * dt;
  else if (grauMeters > 0) {
    if (grauMeters > grauBest && grauMeters > 10) { grauBest = grauMeters; say(`Recorde de grau: ${Math.round(grauBest)} m`, 2); }
    grauMeters = 0;
  }
  $('grau').style.display = up || flying ? 'block' : 'none';
  if (flying) $('grau').textContent = `ALTITUDE ${Math.round(c.alt)} m · POTÊNCIA ${Math.round(c.throttle * 100)}%`;
  if (up) $('grau').textContent = `GRAU ${Math.round(c.pitch * 57.3)}° · ${Math.round(grauMeters)} m`;
  if (!show) return;
  const kmh = Math.abs(c.v) * 3.6, t = Math.PI * (0.75 + 1.5 * Math.min(1, kmh / 160));
  dial.clearRect(0, 0, 360, 360); dial.drawImage(face, 0, 0);
  dial.strokeStyle = '#ff5a1f'; dial.lineWidth = 8; dial.lineCap = 'round';
  dial.beginPath(); dial.moveTo(180, 180); dial.lineTo(180 + Math.cos(t) * 140, 180 + Math.sin(t) * 140); dial.stroke();
  dial.fillStyle = '#1b1f26'; dial.beginPath(); dial.arc(180, 180, 34, 0, 7); dial.fill();
  dial.fillStyle = '#ffb020'; dial.font = '800 40px system-ui'; dial.textAlign = 'center'; dial.textBaseline = 'middle';
  dial.fillText(c.v < -0.5 ? 'R' : kmh < 1 ? 'N' : Math.min(5, 1 + Math.floor(kmh / 28)), 180, 182);
  dial.fillStyle = '#fff'; dial.font = '800 46px system-ui'; dial.fillText(Math.round(kmh), 180, 300);
}

// placa com o nome da rua onde você está
let streetKey = '';
function updateStreet(pos) {
  const near = (list, v) => list.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(list[best] - v) ? i : best), 0);
  const town = TOWNS.find((t) => pos.x > t.x0 - 10 && pos.x < t.x1 + 10);
  let name, area;
  if (pos.x > 5000) [name, area] = ['Fortaleza Montenegro', 'Ilhas Cayman'];
  else if (pos.x > 3440) [name, area] = pos.x > 4440 ? ['Calle del Mercado', 'Santa Rosa · Bolívia'] : ['Rodovia do Oeste', pos.x > 3950 ? 'Bolívia' : 'Brasil'];
  else if (pos.z > 222 && pos.x > 2850) [name, area] = ['Av. do Cais', 'Porto de Santos'];
  else if (town) [name, area] = ['Av. Central', town.name];
  else if (pos.x > 205 && pos.x < 370 && pos.z < -50 && pos.z > -112) [name, area] = ['R. da Esperança', 'Morro da Esperança · Rio'];
  else if (pos.x > 470 && pos.x < 680 && pos.z > 0 && pos.z < 140) [name, area] = ['Al. das Palmeiras', 'Condomínio Jardim Montenegro'];
  else if (pos.z < -135 && pos.x > -82 && pos.x < 160) [name, area] = ['R. Aurora', 'Vila Aurora · Rio de Janeiro'];
  else if (pos.x > 200 && pos.x < 2900) [name, area] = ['Via Dutra', 'Rodovia federal'];
  else {
    const sp = pos.x > 1500, xs = sp ? SP_X : RIO_X, zs = sp ? SP_Z : RIO_Z, names = sp ? SP_NAMES : RIO_NAMES;
    const i = near(xs, pos.x), j = near(zs, pos.z), along = Math.abs(pos.z - zs[j]) < Math.abs(pos.x - xs[i]);
    name = names[(along ? j : i + 3) % names.length]; area = sp ? 'São Paulo' : 'Rio de Janeiro';
  }
  if (name + area === streetKey) return;
  streetKey = name + area;
  $('street').firstChild.textContent = name; $('street').lastChild.textContent = area;
}

function placeName(x, z) {
  const t = TOWNS.find((t) => x > t.x0 - 10 && x < t.x1 + 10);
  if (t) return t.name;
  if (x > 5000) return 'Ilhas Cayman';
  if (x > 3440) return x > 4440 ? 'Santa Rosa · Bolívia' : x > 3950 ? 'Bolívia · rodovia' : 'Rodovia do Oeste';
  if (z > 222 && x > 2850) return 'Santos';
  if (x > 205 && x < 370 && z < -50 && z > -112) return 'Morro da Esperança · Rio';
  if (x > 470 && x < 680 && z > 0 && z < 140) return 'Jardim Montenegro';
  if (x < 250) return x < -225 ? 'Porto' : z < -135 && x > -80 ? 'Vila Aurora · Rio' : 'Rio de Janeiro';
  if (x > 2850) return 'São Paulo';
  const next = TOWNS.find((t) => t.x0 > x);
  return `Via Dutra · ${next ? next.name : 'São Paulo'} ${Math.max(1, Math.round(((next ? next.x0 : 2950) - x) / 100) / 10).toLocaleString('pt-BR')} km`;
}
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
  TURFS.forEach((t, i) => {
    map.fillStyle = crime.state.turf.has(i) ? '#c77dff66' : '#ff3b3b44';
    map.beginPath(); map.arc(px(t.x), pz(t.z), t.r * s, 0, 7); map.fill();
  });
  for (const [x, z] of ARMORIES) dot(x, z, '#ff6b6b', 4);
  for (const q of city.places) if (q.id !== 'arma') dot(q.x, q.z, '#35e0ff', 3);
  for (const [x, z] of HQS) dot(x, z, '#c77dff');
  for (const b of BUSINESSES) dot(b.x, b.z, '#7bed9f');
  for (const f of crime.foes) if (!f.dead) dot(f.mesh.position.x, f.mesh.position.z, '#ff3b3b', 2);
  for (const g of romance.girls) dot(g.position.x, g.position.z, '#ff5d8f', 3);
  for (const c of cops) dot(c.pos.x, c.pos.z, '#ff3b3b');
  if (marker.visible) dot(marker.position.x, marker.position.z, '#ffd23f', 5);
  if (empire.route.length) {
    map.strokeStyle = '#d46bff'; map.lineWidth = 3; map.beginPath();
    empire.route.forEach((p, i) => (i ? map.lineTo(px(p.x), pz(p.z)) : map.moveTo(px(p.x), pz(p.z))));
    map.stroke();
  }
  const aim = empire.target();
  if (aim) dot(aim[1], aim[2], '#d46bff', 5);
  dot(jet.pos.x, jet.pos.z, '#ffd23f', 3);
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
    homes.update(sleeping ? 0 : dt, pos);
    if (!manualDusk) duskWanted = homes.state.hour >= 17 || homes.state.hour < 7 ? 1 : 0;
    if (trip) updateTrip(dt);
    else if (chauffeur) driveChauffeur(dt);
    else if (!impacts.update(dt, vehicles)) {
      updatePlayer(dt);
      if (!player.car) impacts.walkerHits(vehicles);
    }
    updateTraffic(dt, pos);
    updatePeople(dt);
    updatePolice(dt, pos);
    updateMission(dt, pos);
    updateCards(dt, pos);
    if ((keys.KeyF || keys.Mouse) && !impacts.fallen && !trip) crime.shoot();
    crime.update(dt, pos);
    romance.update(pos);
    tasks([['MISSÃO DO CAPO', empire.update(dt, pos, now / 1000), '#e26bff'], ['TRABALHO', city.update(dt, pos), '#35e0ff'], ['ENCONTRO', romance.status(), '#ff6f9c'], ['ACONTECENDO AGORA', events.update(dt), '#46ffb0']]);
    settle();
    if (openAt && !openAt.sticky && openAt.distanceTo(pos) > 3) closeMenu();
    $('life').innerHTML = crime.hud();
    if (msgTime > 0 && (msgTime -= dt) <= 0) $('msg').textContent = '';
    $('money').textContent = `${homes.clock()} · R$ ${money}${city.state.dirty ? ` · sujo R$ ${city.state.dirty}` : ''} · ✉ ${found.size}/${CARDS.length}`;
    $('stars').textContent = '★'.repeat(wanted);
    $('speed').textContent = '';
    updateGauge(dt);
    moneyToast();
    updateStreet(pos);
    convoy.update(dt, pos);
    air.update(dt, trip ? (ship === privateJet ? { kind: 'plane', mesh: ship, pos: ship.position, h: ship.rotation.y } : null) : player.car, convoy.on && !impacts.fallen);
    powers.update(dt);
    estates.update(pos, dt); if (started && !trip && !impacts.fallen) checkRank();
    family.update(dt); updateHouse(pos); summit.update(dt, pos); ops.update(dt); scenery.update(dt);
    heli.update(dt, player.car === heli); favela.update(dt);
    if (!player.car && !trip && !openAt && !impacts.fallen && !homes.current) {
      const got = empire.promote(crime.rank());
      if (got) { const n = crime.reinforce(); if (!promo.open) say(`${RANKS[crime.rank()].name}: ${got.length ? `você ganhou ${got.join(' e ')}, ` : ''}${n} capanga(s) com você`, 6); save(); }
    }
    $('place').textContent = placeName(pos.x, pos.z);
    const close = player.car ? null : nearest();
    $('hint').textContent = isFamily(close) ? 'Aperte E · Carro da Família' : close && airportMenu() ? 'Aperte E para entrar' : placeMenu() ? `Aperte E · ${placeMenu()[0]}` : close ? 'Aperte E para entrar' : '';
  }
  streets(dt, duskWanted);
  for (const b of publics) { const inside = b.inside(pos.x, pos.z); b.roof.visible = b.plate.visible = !inside; b.group.visible = Math.hypot(pos.x - b.x, pos.z - b.z) < 260; }
  updateSkins(dt, pos, mobile || lowQuality ? 14 : 30);
  updateCamera(dt);
  updateAim();
  updateWeather(dt, pos);
  updateAudio(player.car?.v || 0, !!player.car, cops.some((c) => c.pos.distanceTo(pos) < 90), pos.x, pos.z);
  drawMap(mini, pos, pos, 0.6);
  if (document.body.classList.contains('bigmap')) fullMap.draw();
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
  favors.restore(d?.favors);
  powers.restore(d?.powers);
  empire.restore(d?.empire);
  homes.restore(d?.homes);
  homes.grant(crime.rank());
  { const e = ESTATES.find((q) => q.id === homes.state.home); if (e) { estates.furnish(e); if (e.pad && canHeli()) heli.park(...padOf(e), 0); } }
  { const h = homes.home(); player.mesh.position.set(h.door.x, 0, h.door.z); player.h = h.p.face > 0 ? Math.PI : 0; player.mesh.rotation.y = player.h; }
  startMission(d?.mission || 0);
  if (!d?.mission && !found.size) return;
  $('play').textContent = 'CONTINUAR';
  $('new').style.display = 'inline-block';
}
$('new').onclick = () => {
  money = 0; wanted = 0; found.clear(); crime.restore(); city.restore(); romance.restore(); favors.restore(); powers.restore(); empire.restore(); homes.restore(); leavePlane(); startMission(0); save();
  player.mesh.position.set(-45, 0, 46);
  $('play').click();
};
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
// atualização sem reiniciar: só troca quando o jogador está a pé ou parado, sem perigo
createUpdater({
  safe: () => !started || (!trip && !chauffeur && !openAt && !wanted && !impacts.fallen && !empire.job && !crime.underFire() && (!player.car || (!(player.car.alt > 0.5) && Math.abs(player.car.v) < 1))),
  say, snapshot: () => { if (started) save(); const p = (player.car || player).mesh.position; return { x: p.x, z: p.z, h: player.car?.h ?? player.h, started }; },
});
const back = resumePoint();
if (back?.started) { player.mesh.position.set(back.x, 0, back.z); player.h = player.mesh.rotation.y = back.h; collide(player.mesh.position, 0.5); $('play').click(); say('Jogo atualizado. Segue de onde parou', 4); }

requestAnimationFrame(frame);

window.__game = { favors, chauffeurTo: (x, z) => ride({ x, z, label: "teste" }, familyCar), casas: scenery.casas, lotericas: scenery.lotericas, Vehicle, scene, stations: scenery.stations, ops, summit, ladderMenu, heli, callHeli, heliMenu, family, cayman, powerMenu, bribe, addWanted, get familyCar() { return familyCar; }, convoy, events, crime2: () => crime, AIRPORTS, homes, fullMap, mapPoints, solids, roads, jet, empire, hand, camera, press, keys, get trip() { return trip; }, impacts, traffic, people, bumps, city, romance, spots, crime, renderer, player, parked, get mission() { return mission; }, get wanted() { return wanted; }, get money() { return money; } };
$('start').classList.add('ready');   // tudo montado: libera os botões
