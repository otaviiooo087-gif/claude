// Armas, combate, máfia e negócios. Tudo fictício e sem sangue.
import * as THREE from 'three';
import { createCombat } from './combate.js';
import { solids } from './world.js';
import { ground } from './terrain.js';
import { buildGun } from './armas.js';
import { storefront } from './lojas.js';
import { makePerson, walk, collide } from './actors.js';

export const WEAPONS = [
  { name: 'Pistola', price: 800, ammo: 60, dmg: 34, rate: 0.35, range: 35, shots: 1 },
  { name: 'Submetralhadora', price: 3500, rank: 2, ammo: 150, dmg: 18, rate: 0.1, range: 35, shots: 1 },
  { name: 'Escopeta', price: 2500, rank: 1, ammo: 30, dmg: 22, rate: 0.8, range: 18, shots: 6 },
  { name: 'Fuzil', price: 8000, rank: 3, ammo: 120, dmg: 40, rate: 0.15, range: 55, shots: 1 },
  { name: 'Revólver', price: 600, ammo: 36, dmg: 55, rate: 0.7, range: 32, shots: 1 },
  { name: 'Rifle de precisão', price: 12000, rank: 4, ammo: 25, dmg: 140, rate: 1.4, range: 95, shots: 1 },
  { name: 'Metralhadora pesada', price: 20000, rank: 5, ammo: 250, dmg: 36, rate: 0.08, range: 55, shots: 1 },
];
export const RANKS = [
  { name: 'Chefe de Rua', at: 0, crew: 0 }, { name: 'Chefe de Bairro', at: 200, crew: 1 }, { name: 'Chefe de Cidade', at: 800, crew: 2 },
  { name: 'Chefe de Município', at: 1800, crew: 3 }, { name: 'Chefe de Estado', at: 3200, crew: 4 }, { name: 'Chefe de País', at: 5000, crew: 6 },
  { name: 'Chefe de Países', at: 9000, crew: 7 }, { name: 'Tesoureiro da Famiglia', at: 15000, crew: 7 }, { name: 'Capo da Máfia', at: 25000, crew: 8 },
  { name: 'Conselheiro Mundial', at: 40000, crew: 8 }, { name: 'Don Mundial', at: 60000, crew: 9 }, { name: 'Chefe da ONU', at: 100000, crew: 10 },
];
const ENDLESS = 50000;                                  // depois de Don Mundial, um nível a cada tanto de respeito
// o que o nível dá: renda, pagamento de serviço, desconto no suborno e mesada
export const perks = (level) => ({ income: 1 + 0.15 * level, job: 1 + 0.08 * level, bribe: Math.min(0.7, 0.07 * level), stipend: level * level * 20 });
export const REGIONS = [
  { name: 'Rio', turfs: [0, 1, 2] }, { name: 'São Paulo', turfs: [3, 4] }, { name: 'Litoral', turfs: [5] },
  { name: 'Interior', turfs: [6, 7] }, { name: 'Fronteira', turfs: [8, 9] },
];
export const BUSINESSES = [
  { name: 'Lanchonete', x: -37, z: 32, price: 1500, rank: 0 },
  { name: 'Lava-jato', x: 37, z: 48, price: 3000, rank: 1 },
  { name: 'Padaria', x: 3137, z: -32, price: 4000, rank: 1 },
  { name: 'Oficina', x: -187, z: 32, price: 5000, rank: 1 },
  { name: 'Boate', x: 112, z: -32, price: 9000, rank: 2 },
  { name: 'Transportadora', x: -262, z: 32, price: 15000, rank: 3 },
  { name: 'Hotel', x: 3212, z: 48, price: 25000, rank: 4 },
  { name: 'Hotel Atlântico', x: 1150, z: -199, price: 150000, rank: 4 },
  { name: 'Revenda de Carros Montenegro', x: 1215, z: -199, price: 300000, rank: 5 },
  { name: 'Hotel Imperador', x: 1280, z: -199, price: 420000, rank: 6 },
  { name: 'Aeroporto Particular', x: 1345, z: -199, price: 900000, rank: 8 },
  { name: 'Revenda de Jatinhos', x: 1425, z: -199, price: 1200000, rank: 9 },
];
export const TURFS = [
  { name: 'Porto', x: -225, z: 75, r: 34, men: 4, gang: '#4a1d6b' },
  { name: 'Favela do Morro', x: -190, z: -150, r: 38, men: 6, gang: '#4a1d6b' },
  { name: 'Praça dos Arcos', x: -37, z: -30, r: 30, men: 5, gang: '#4a1d6b' },
  { name: 'Bairro Oriental', x: 3325, z: -40, r: 40, men: 6, gang: '#5c6370' },
  { name: 'Estádio Paulistano', x: 3137, z: 120, r: 36, men: 7, gang: '#5c6370' },
  { name: 'Porto de Santos', x: 3300, z: 372, r: 40, men: 7, gang: '#7a1f1f' },
  { name: 'Vila Industrial de Taubaté', x: 1100, z: 85, r: 34, men: 7, gang: '#7a1f1f', rank: 3, income: 300 },
  { name: 'Mercadão de Campo Grande', x: 3720, z: 105, r: 36, men: 8, gang: '#2f4a3a', rank: 5, income: 500 },
  { name: 'Feira de Ciudad Guaraní', x: 4200, z: 112, r: 36, men: 9, gang: '#2f4a3a', rank: 6, income: 700 },
  { name: 'Santa Rosa', x: 4620, z: 60, r: 40, men: 10, gang: '#3a2f1f', rank: 7, income: 1000 },
];
export const ARMORIES = [[-112, 32], [2987, 32]], HQS = [[-37, 48], [3062, -48]];
const INCOME_EVERY = 30;
export const GEAR = [                                  // armas dos capangas
  { name: 'Pistolas', gun: 0, dmg: 22, cd: 0.9 }, { name: 'Submetralhadoras', gun: 1, dmg: 16, cd: 0.3, price: 5000 },
  { name: 'Escopetas', gun: 2, dmg: 48, cd: 0.9, price: 12000 }, { name: 'Fuzis', gun: 3, dmg: 40, cd: 0.4, price: 30000 },
];
const RIVAL_NAMES = ['Os Corvos', 'O Sindicato', 'Os Ferraz', 'Os Vidal'];

export function createCrime({ scene, player, people, camera, api, say, beep, shotSound, closeMenu }) {
  const s = { hp: 100, armor: 0, ammo: {}, weapon: -1, respect: 0, owned: new Set(), turf: new Set(), crew: 0, gear: 0, focus: -1, truce: -1 };
  let raid = null, raidTimer = 150, battle = null;
  const foes = [], crew = [];
  let order = 'proteger', post = null;
  let cooldown = 0, hurtAgo = 99, income = 0, activeTurf = -1, boss = null, bossDown = false;

  // ---------- marcos no mapa ----------
  const pillar = new THREE.CylinderGeometry(1.1, 1.1, 0.25, 20);
  function sign(x, z, text, color) {
    const base = new THREE.Mesh(pillar, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 }));
    base.position.set(x, 0.35, z); scene.add(base);
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000b'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = color; g.font = '700 30px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
    sprite.position.set(x, 4, z); sprite.scale.set(5, 1.25, 1); scene.add(sprite);
  }
  ARMORIES.forEach((a) => { Object.assign(a, storefront(scene, a[0], a[1], 'ARMARIA O CARCARÁ', '#8f1d1d', 'guns')); });
  HQS.forEach(([x, z]) => sign(x, z, 'SEDE', '#c77dff'));
  BUSINESSES.forEach((b) => sign(b.x, b.z, b.name.toUpperCase(), '#7bed9f'));
  sign(290, 27, 'EMBARQUE', '#74c0fc'); sign(2760, 27, 'EMBARQUE', '#74c0fc');

  // ---------- tiros ----------
  const tracers = Array.from({ length: 24 }, () => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: '#ffe08a' }));
    l.frustumCulled = false; l.visible = false; scene.add(l);
    return { l, t: 0 };
  });
  let next = 0;
  const fx = createCombat(scene);
  function tracer(a, x, z) {
    const tr = tracers[next++ % tracers.length], p = tr.l.geometry.attributes.position;
    p.setXYZ(0, a.x, ground(a.x, a.z) + 1.35, a.z); p.setXYZ(1, x, ground(x, z) + 1.3, z); p.needsUpdate = true;
    tr.l.visible = true; tr.t = 0.06;
    fx.muzzle(a, { x, z });
  }
  function clear(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    for (let t = 1; t < d - 0.5; t += 1) {
      const x = a.x + ((b.x - a.x) * t) / d, z = a.z + ((b.z - a.z) * t) / d;
      if (solids.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && o.x1 - o.x0 > 2)) return false;
    }
    return true;
  }
  function giveGun(mesh, kind = 0) {
    const u = mesh.userData;
    if (u.gun && u.weapon === kind) return;
    if (u.gun) u.gun.removeFromParent();
    const gun = buildGun(kind);
    gun.rotation.x = Math.PI / 2; gun.position.set(0, -0.36, 0.03); u.elbows[1].add(gun); u.gun = gun; u.weapon = kind;
  }
  const aimPose = (mesh) => { mesh.userData.aiming = 0.35; mesh.userData.arms[1].rotation.x = -1.5; mesh.userData.elbows[1].rotation.x = 0; };

  // ---------- pessoas ----------
  function actor(x, z, shirt, type, hp) {
    const mesh = makePerson(shirt, type === 'cop' ? '#14213d' : '#1d1d22');
    mesh.userData.look = { cop: 'Police', boss: 'M05', crew: 'M08', foe: ['M07', 'M12'][foes.length % 2] }[type];
    mesh.position.set(x, 0, z); scene.add(mesh); giveGun(mesh, type === 'boss' ? 3 : type === 'foe' && foes.length % 3 === 0 ? 1 : 0);
    collide(mesh.position, 0.5);
    return { mesh, type, hp, cd: 1 + Math.random(), down: 0, dead: 0 };
  }
  function hurt(p, dmg, byPlayer = true, from = player.mesh.position) {
    if (p.dead) return;
    fx.hit(p.mesh, from);
    if (p.hp !== undefined) { p.max ??= p.hp; if (byPlayer) p.stun = 0.3; }
    if (byPlayer) api.marker?.(p.hp !== undefined ? p.hp <= dmg : dmg >= 60);
    if (p.cd !== undefined) p.cd = Math.max(p.cd, 0.6);
    p.hp = (p.hp ?? 60) - dmg;
    if (byPlayer && !p.type) api.addWanted(api.wanted() ? 0 : 1);
    if (p.hp > 0) return;
    p.dead = p.type ? 8 : 30;
    fx.die(p, from);
    if (p.type === 'cop') api.addWanted(1);
    else if (!p.type && byPlayer) api.addWanted(1);
    else if (p.type === 'foe') { gain(20); api.pay(60); }
    else if (p === boss) { gain(200); api.pay(2000); bossDown = true; say('Chefe rival eliminado', 2.5); }
  }

  function gain(n) {
    const before = rank();
    const old = level();
    s.respect += n;
    if (level() > old) { say(`Promovido a ${rankName()}! Renda +${Math.round((perks(level()).income - 1) * 100)}%`, 3.5); beep(1100); }
    if (rank() > before && rank() > 5) while (s.crew < RANKS[rank()].crew) { s.crew++; hire(); }
  }
  const rank = () => RANKS.reduce((r, x, i) => (s.respect >= x.at ? i : r), 0);
  const top = RANKS.length - 1;
  const level = () => rank() + (rank() === top ? Math.floor((s.respect - RANKS[top].at) / ENDLESS) : 0);
  const rankName = () => (level() > top ? `Chefe da ONU · nível ${level() - top + 1}` : RANKS[rank()].name);
  const holds = (region) => region.turfs.every((i) => s.turf.has(i));
  const turfIncome = (i) => (TURFS[i].income || 200) * (REGIONS.some((r) => r.turfs.includes(i) && holds(r)) ? 2 : 1) * (REGIONS[s.focus]?.turfs.includes(i) ? 1.5 : 1);
  const earnings = () => Math.round(([...s.owned].reduce((a, i) => a + BUSINESSES[i].price * 0.05, 0) + [...s.turf].reduce((a, i) => a + turfIncome(i), 0)) * perks(level()).income + perks(level()).stipend);
  // painel de poder: tudo que o nível e os territórios somam
  const power = () => ({
    influence: s.turf.size * 40 + s.owned.size * 15 + level() * 60 + REGIONS.filter(holds).length * 100,
    force: s.crew * 10 + s.turf.size * 15 + level() * 25,
    next: rank() < top ? { name: RANKS[rank() + 1].name, need: RANKS[rank() + 1].at - s.respect } : { name: `Chefe da ONU · nível ${level() - top + 2}`, need: ENDLESS - ((s.respect - RANKS[top].at) % ENDLESS) },
  });

  // mira assistida: o alvo mais à frente e à vista
  function pick(w, from, h) {
    let best = null, score = Infinity;
    for (const p of [...foes, ...people]) {
      if (p.dead) continue;
      const dx = p.mesh.position.x - from.x, dz = p.mesh.position.z - from.z, d = Math.hypot(dx, dz);
      if (d > w.range) continue;
      let a = Math.atan2(dx, dz) - h;
      a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const limit = p.type ? (player.car ? 1.9 : 1.0) : 0.25;   // civis só se estiverem na mira
      const value = a * 25 + d * 0.3 - (p.type ? 12 : 0);
      if (a < limit && value < score && clear(from, p.mesh.position)) { score = value; best = p; }
    }
    return best;
  }
  // com mouse, vale para onde o ponteiro está apontando: o alvo sob ele e a direção até lá
  const spot = new THREE.Vector3(), chest = new THREE.Vector3(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pointed(w, from, ray) {
    let best = null, near = Infinity;
    for (const p of [...foes, ...people]) {
      if (p.dead) continue;
      chest.copy(p.mesh.position); chest.y += 1.15;
      const off = ray.distanceToPoint(chest), far = Math.hypot(p.mesh.position.x - from.x, p.mesh.position.z - from.z);
      const along = ray.origin.distanceTo(chest);
      if (off < (p.type ? 0.95 : 0.6) && far < w.range && along < near && clear(from, p.mesh.position)) { near = along; best = p; }
    }
    if (best) spot.copy(best.mesh.position);
    else {
      flat.constant = -(from.y + 1.2);
      if (!ray.intersectPlane(flat, spot) || spot.distanceTo(from) > w.range) ray.at(w.range * 0.7, spot);
    }
    return { best, h: Math.atan2(spot.x - from.x, spot.z - from.z), x: spot.x, z: spot.z };
  }
  // onde desenhar a mira: no alvo travado ou à frente
  function aim() {
    const w = WEAPONS[s.weapon];
    if (!w) return null;
    const from = player.mesh.position, ray = api.ray?.();
    const life = (p) => (p?.hp !== undefined ? Math.max(0, p.hp / (p.max ?? p.hp)) : 1);
    if (ray) { const t = pointed(w, from, ray).best; return { mouse: true, locked: !!t?.type, life: t?.type ? life(t) : null }; }
    if (player.car) return null;
    const h = player.h, best = pick(w, from, h);
    if (best) return { x: best.mesh.position.x, y: best.mesh.position.y + 1.3, z: best.mesh.position.z, locked: true, life: life(best) };
    const x = from.x + Math.sin(h) * 16, z = from.z + Math.cos(h) * 16;
    return { x, y: ground(x, z) + 1.35, z, locked: false };
  }

  function shoot() {
    const w = WEAPONS[s.weapon];
    if (!w || cooldown > 0 || reloading > 0 || player.car?.kind === 'police') return;
    if (s.ammo[s.weapon] <= 0) { say('Sem munição: vá à armaria', 1); cooldown = 0.6; return; }
    if (inMag() <= 0) return reload();
    mags[s.weapon]--; firedAgo = 0; s.ammo[s.weapon]--; cooldown = w.rate; shotSound(s.weapon); api.shot?.(); api.kick?.(Math.min(0.3, 0.04 + w.dmg * 0.0022));
    const from = player.mesh.position;
    let h = player.car ? player.car.h : player.h;
    const ray = api.ray?.(), m = ray ? pointed(w, from, ray) : null;
    if (m) { h = m.h; if (!player.car) { player.h = h; player.mesh.rotation.y = h; } }
    const best = m ? m.best : pick(w, from, h);
    if (best) {
      const t = best.mesh.position, d = Math.hypot(t.x - from.x, t.z - from.z);
      if (!player.car) { player.h = Math.atan2(t.x - from.x, t.z - from.z); player.mesh.rotation.y = player.h; }
      tracer(from, t.x, t.z);
      if (Math.random() < 1 - (d / w.range) * 0.3) hurt(best, w.dmg * (w.shots > 1 ? w.shots * (1 - d / w.range) + 1 : 1));
    } else {
      fx.miss(m ? m.x : from.x + Math.sin(h) * Math.min(w.range, 22), m ? m.z : from.z + Math.cos(h) * Math.min(w.range, 22));
      for (let i = 0; i < w.shots; i++) {
        const a = h + (Math.random() - 0.5) * (w.shots > 1 ? 0.3 : 0.05);
        tracer(from, from.x + Math.sin(a) * w.range, from.z + Math.cos(a) * w.range);
      }
    }
    if (!player.car) aimPose(player.mesh);
  }

  // pente: cada arma tem o seu; R recarrega
  const MAG = [12, 30, 6, 30, 6, 5, 100], mags = [];
  let reloading = 0, firedAgo = 99;
  const inMag = () => (mags[s.weapon] = Math.min(mags[s.weapon] ?? MAG[s.weapon], s.ammo[s.weapon] || 0));
  function reload() {
    if (!WEAPONS[s.weapon] || reloading > 0 || inMag() >= Math.min(MAG[s.weapon], s.ammo[s.weapon])) return;
    reloading = s.weapon === 6 ? 2.6 : s.weapon === 0 ? 1.1 : 1.6; beep(420);
  }
  function damage(n) {
    if (player.car) n *= 0.4;
    const soak = Math.min(s.armor, n * 0.7);
    s.armor -= soak; s.hp -= n - soak; hurtAgo = 0; api.kick?.(Math.min(0.4, 0.08 + n / 90));
    const veil = document.getElementById('hurt');
    veil.style.transition = 'none'; veil.style.opacity = Math.min(1, 0.35 + n / 14); void veil.offsetWidth; veil.style.transition = 'opacity .7s'; veil.style.opacity = 0;
    if (s.hp > 0) return;
    say('VOCÊ FOI ABATIDO', 3);
    s.hp = 100; s.armor = 0;
    api.die();
    despawn();
  }

  function enemyAI(dt, f, pos) {
    const m = f.mesh, d = Math.hypot(pos.x - m.position.x, pos.z - m.position.z);
    // escolhe entre o jogador e os capangas
    let target = pos, td = d, mate = null;
    for (const c of crew) {
      if (c.dead || !c.mesh.visible) continue;
      const cd = c.mesh.position.distanceTo(m.position);
      if (cd < td - 4) { td = cd; target = c.mesh.position; mate = c; }
    }
    if (td > 60 || (f.busy && d > 16)) return;
    if (f.stun > 0) { f.stun -= dt; return; }                     // sentiu o tiro
    m.rotation.y = Math.atan2(target.x - m.position.x, target.z - m.position.z);
    const sees = td < 26 && clear(m.position, target);
    if (!sees || td > 16) {
      const speed = f.type === 'cop' ? 4.2 : 3.2;
      m.position.x += Math.sin(m.rotation.y) * speed * dt; m.position.z += Math.cos(m.rotation.y) * speed * dt;
      collide(m.position, 0.5);
      f.phase = (f.phase || 0) + dt * speed * 2.4; walk(m, f.phase);
    } else {
      // troca de posição de lado para não ficar parado na mira
      if ((f.shift = (f.shift ?? Math.random() * 2) - dt) <= 0) { f.shift = 0.8 + Math.random() * 1.6; f.side = Math.random() < 0.3 ? 0 : Math.random() < 0.5 ? -1 : 1; }
      if (f.side) {
        m.position.x += Math.cos(m.rotation.y) * f.side * 2.2 * dt; m.position.z -= Math.sin(m.rotation.y) * f.side * 2.2 * dt;
        collide(m.position, 0.5);
        f.phase = (f.phase || 0) + dt * 5; walk(m, f.phase);
      } else walk(m, 0);
    }
    f.cd -= dt;
    if (!sees) return;
    aimPose(m);
    if (f.cd > 0) return;
    f.cd = f === boss ? 0.45 : f.type === 'cop' ? 2 + Math.random() : 1.1 + Math.random() * 0.6;
    shotSound(0, 0.4); tracer(m.position, target.x, target.z);
    if (Math.random() > (f.type === 'cop' ? 0.3 : 0.45)) return fx.miss(target.x + (Math.random() - 0.5) * 2.4, target.z + (Math.random() - 0.5) * 2.4);
    if (mate) { fx.hit(mate.mesh, m.position); mate.hp -= 9; if (mate.hp <= 0) { mate.dead = 8; fx.die(mate, m.position); s.crew--; } }
    else damage(f === boss ? 9 : f.type === 'cop' ? 4 : 6);
  }

  function crewAI(dt, c, i, pos) {
    const m = c.mesh;
    if (c.away !== undefined) {                        // fora, cumprindo uma ordem
      m.visible = false; c.away -= dt;
      if (c.away <= 0) { const back = c.back; c.away = c.back = undefined; m.position.set(pos.x + 2, 0, pos.z + 2); back?.(); }
      return;
    }
    c.cd -= dt;
    // viatura na cola: atira nos pneus até ela sair da perseguição
    const car = order === 'proteger' && api.wanted() ? api.patrols().find((q) => !q.out && q.pos.distanceTo(pos) < 30) : null;
    if (car && c.cd <= 0) {
      c.cd = 0.9; shotSound(0, 0.3); tracer(m.visible ? m.position : pos, car.pos.x, car.pos.z);
      if (Math.random() < 0.5 && (car.hits = (car.hits || 0) + 1) >= 4) { car.out = 14; car.hits = 0; say('Seu capanga furou os pneus da viatura', 2.5); }
    }
    m.visible = !player.car;
    if (player.car) { m.position.set(pos.x, 0, pos.z); return; }
    const enemy = foes.find((f) => !f.dead && f.mesh.position.distanceTo(m.position) < 24 && clear(m.position, f.mesh.position));
    const base = order === 'esperar' && post ? post : pos;
    const gx = base.x + Math.cos(i * 2.1) * 3, gz = base.z + Math.sin(i * 2.1) * 3;
    const d = Math.hypot(gx - m.position.x, gz - m.position.z);
    if (d > 45) m.position.set(gx, 0, gz);
    if (d > 2) {
      m.rotation.y = Math.atan2(gx - m.position.x, gz - m.position.z);
      const speed = d > 8 ? 11 : 6;
      m.position.x += Math.sin(m.rotation.y) * speed * dt; m.position.z += Math.cos(m.rotation.y) * speed * dt;
      collide(m.position, 0.5);
      c.phase = (c.phase || 0) + dt * speed * 2; walk(m, c.phase);
    } else walk(m, 0);
    if (!enemy) return;
    m.rotation.y = Math.atan2(enemy.mesh.position.x - m.position.x, enemy.mesh.position.z - m.position.z);
    aimPose(m);
    if (c.cd > 0) return;
    const g = GEAR[s.gear];
    c.cd = g.cd; shotSound(g.gun, 0.3); tracer(m.position, enemy.mesh.position.x, enemy.mesh.position.z);
    if (Math.random() < 0.6) hurt(enemy, g.dmg, true, m.position);
    else fx.miss(enemy.mesh.position.x + (Math.random() - 0.5) * 2, enemy.mesh.position.z + (Math.random() - 0.5) * 2);
  }

  const remove = (list, i) => { scene.remove(list[i].mesh); list.splice(i, 1); };
  function despawn() {
    for (let i = foes.length - 1; i >= 0; i--) if (foes[i] !== boss && !foes[i].busy && !foes[i].keep) remove(foes, i);
    activeTurf = -1;
  }

  function hire() {
    const c = actor(player.mesh.position.x + 2, player.mesh.position.z + 2, '#c77dff', 'crew', 120);
    giveGun(c.mesh, GEAR[s.gear].gun);
    crew.push(c);
  }

  function update(dt, pos) {
    fx.update(dt);
    cooldown -= dt; hurtAgo += dt; firedAgo += dt;
    if (reloading > 0 && (reloading -= dt) <= 0) { mags[s.weapon] = Math.min(MAG[s.weapon], s.ammo[s.weapon] || 0); beep(760); }
    else if (WEAPONS[s.weapon] && s.ammo[s.weapon] > 0 && inMag() === 0) reload();
    if (hurtAgo > 6 && s.hp < 100) s.hp = Math.min(100, s.hp + 6 * dt);
    for (const t of tracers) if (t.l.visible && (t.t -= dt) <= 0) t.l.visible = false;

    // policiais a pé a partir de duas estrelas
    const wanted = api.wanted(), need = wanted >= 3 ? Math.min(4, wanted - 1) : 0;
    const officers = foes.filter((f) => f.type === 'cop' && !f.dead);
    if (officers.length < need && (s.copTimer = (s.copTimer || 0) - dt) <= 0) {
      s.copTimer = 7;
      const a = Math.random() * Math.PI * 2;
      const c = actor(pos.x + Math.cos(a) * 34, pos.z + Math.sin(a) * 34, '#1d4e89', 'cop', 70);
      foes.push(c);
    }
    if (!wanted) for (let i = foes.length - 1; i >= 0; i--) if (foes[i].type === 'cop' && !foes[i].dead) remove(foes, i);

    // territórios
    TURFS.forEach((t, i) => {
      const d = Math.hypot(pos.x - t.x, pos.z - t.z);
      if (!s.turf.has(i) && activeTurf < 0 && battle?.i !== i && d < t.r && rank() >= (t.rank || 0)) {
        activeTurf = i; say(`Área rival: ${t.name}`, 2);
        for (let k = 0; k < t.men; k++) {
          const a = (k / t.men) * Math.PI * 2;
          const f = actor(t.x + Math.cos(a) * t.r * 0.55, t.z + Math.sin(a) * 9, t.gang, 'foe', 70); f.turf = i; foes.push(f);
        }
      }
      if (activeTurf !== i) return;
      if (!foes.some((f) => f.turf === i && !f.dead)) {
        s.turf.add(i); activeTurf = -1; gain(300); api.pay(1000);
        say(`Território conquistado: ${t.name}`, 3); api.save();
      } else if (d > t.r + 70) despawn();
    });

    for (let i = foes.length - 1; i >= 0; i--) {
      const f = foes[i];
      if (f.dead) { if ((f.dead -= dt) <= 0) remove(foes, i); continue; }
      const car = player.car;
      if (car && Math.abs(car.v) > 8 && car.pos.distanceTo(f.mesh.position) < 2) { hurt(f, 100); continue; }
      enemyAI(dt, f, pos);
    }
    for (let i = crew.length - 1; i >= 0; i--) {
      const c = crew[i];
      if (c.dead) { if ((c.dead -= dt) <= 0) remove(crew, i); continue; }
      crewAI(dt, c, i, pos);
    }
    for (const p of people) {
      if (p.dead && (p.dead -= dt) <= 0) { p.dead = 0; p.hp = 60; p.mesh.rotation.x = p.mesh.rotation.z = 0; p.mesh.position.y = 0; p.t = Math.random(); }
    }

    updateRaid(dt, pos);
    updateBattle(dt);
    income += dt;
    if (income >= INCOME_EVERY) {
      income = 0;
      const total = earnings();
      if (total) { api.pay(total); say(`Faturamento: +R$ ${total}`, 2); }
    }
  }

  function updateBattle(dt) {
    if (!battle) return;
    const g = GEAR[s.gear], alive = (list) => list.filter((a) => !a.dead && a.hp > 0);
    const men = alive(battle.men), gang = alive(battle.gang).filter((a) => foes.includes(a));
    for (const a of [...men, ...gang]) if (a.dead) walk(a.mesh, 0);
    if (battle.over) {
      if ((battle.over += dt) > 12) {
        for (const a of battle.men) scene.remove(a.mesh);
        for (const a of battle.gang) { const k = foes.indexOf(a); if (k >= 0) remove(foes, k); }
        battle = null;
      }
      return;
    }
    if (!men.length || !gang.length) {
      const won = !gang.length;
      battle.over = 0.01;
      if (won && !s.turf.has(battle.i)) { s.turf.add(battle.i); gain(250); }
      battle.done(won);
      return;
    }
    const fire = (from, list, chance, dmg, cd, gun) => {
      if ((from.cd -= dt) > 0) return;
      const to = list[Math.floor(Math.random() * list.length)];
      from.cd = cd * (0.7 + Math.random() * 0.8);
      from.mesh.rotation.y = Math.atan2(to.mesh.position.x - from.mesh.position.x, to.mesh.position.z - from.mesh.position.z);
      aimPose(from.mesh);
      if (from.mesh.position.distanceTo(player.mesh.position) < 80) shotSound(gun, 0.2);
      tracer(from.mesh.position, to.mesh.position.x, to.mesh.position.z);
      if (Math.random() < chance) hurt(to, dmg, false, from.mesh.position);
    };
    for (const a of men) fire(a, gang, 0.45 + s.gear * 0.08, g.dmg, g.cd + 0.4, g.gun);
    for (const a of gang) fire(a, men, 0.3, 18, 1.6, 0);
  }

  // ---------- famílias rivais atacam as suas áreas ----------
  function updateRaid(dt, pos) {
    if (!raid) {
      if (!s.turf.size || (raidTimer -= dt) > 0 || activeTurf >= 0) return;
      const rivals = [0, 1, 2, 3].filter((i) => i !== s.truce), owned = [...s.turf];
      raid = { turf: owned[Math.floor(Math.random() * owned.length)], by: rivals[Math.floor(Math.random() * rivals.length)], left: 240, fighting: false };
      say(`${RIVAL_NAMES[raid.by]} estão atacando ${TURFS[raid.turf].name}! Defenda em 4 minutos`, 5); beep(500);
      return;
    }
    const t = TURFS[raid.turf], d = Math.hypot(pos.x - t.x, pos.z - t.z);
    if (!raid.fighting) {
      if (d < t.r) {
        raid.fighting = true; say(`${RIVAL_NAMES[raid.by]} chegaram. Segure a área!`, 2.5);
        raid.men = Array.from({ length: t.men + 1 }, (_, k) => {
          const a = (k / (t.men + 1)) * Math.PI * 2;
          const f = actor(t.x + Math.cos(a) * t.r * 0.5, t.z + Math.sin(a) * 9, '#7a1f1f', 'foe', 80); foes.push(f); return f;
        });
      } else if ((raid.left -= dt) <= 0) {
        s.turf.delete(raid.turf); say(`Você perdeu ${t.name} para ${RIVAL_NAMES[raid.by]}`, 4); raid = null; raidTimer = 240; api.save();
      }
    } else if (raid.men.every((f) => f.dead || !foes.includes(f))) {
      const prize = 2000 + t.men * 500;
      if (raid.men.every((f) => f.hp <= 0)) { gain(250); api.pay(prize); say(`${t.name} defendida! +R$ ${prize}`, 3.5); raidTimer = 200 + Math.random() * 120; }
      else raidTimer = 60;                             // a briga acabou sem vencedor
      raid = null; api.save();
    }
  }

  // ---------- menus ----------
  const near = (x, z) => Math.hypot(player.mesh.position.x - x, player.mesh.position.z - z) < 4;
  function buy(price, then) {
    if (api.money() < price) return say('Dinheiro insuficiente', 1.5);
    api.pay(-price); then(); beep(700); api.save();
  }
  // fogo vindo de cima (helicópteros e caças)
  function airShot(from, f, dmg) {
    const tr = tracers[next++ % tracers.length], p = tr.l.geometry.attributes.position, to = f.mesh.position;
    p.setXYZ(0, from.x, from.y, from.z); p.setXYZ(1, to.x, to.y + 1.2, to.z); p.needsUpdate = true;
    tr.l.visible = true; tr.t = 0.06;
    hurt(f, dmg, true, from);
  }
  function upgrade() { s.gear++; for (const c of crew) giveGun(c.mesh, GEAR[s.gear].gun); }
  // armas dos capangas: aceita dinheiro limpo e sujo
  function gearItem() {
    const g = GEAR[s.gear + 1];
    if (!g) return [['Capangas já estão com fuzis ✓', () => say('Já é o melhor armamento', 2)]];
    return [[`Armar os capangas: ${g.name} — R$ ${g.price}`, () => {
      if (api.money() + api.dirtyMoney() < g.price) return say(`Faltam R$ ${g.price - api.money() - api.dirtyMoney()}`, 2);
      api.spend(g.price); upgrade(); beep(700); say(`Capangas armados com ${g.name.toLowerCase()}`, 2.5); api.save();
    }]];
  }
  // devolve o menu do lugar onde o jogador está, se houver
  function menu() {
    if (player.car) return null;
    if (ARMORIES.some(([x, z]) => near(x, z))) return ['Armaria', [
      ...WEAPONS.map((w, i) => {
        const has = s.ammo[i] !== undefined, price = has ? Math.round(w.price * 0.25) : w.price;
        if (!has && rank() < (w.rank || 0)) return [`🔒 ${w.name} — exige ${RANKS[w.rank].name}`, () => say(`Suba para ${RANKS[w.rank].name} para comprar`, 2)];
        return [`${has ? 'Munição: ' : ''}${w.name} — R$ ${price}`, () => buy(price, () => { s.ammo[i] = (s.ammo[i] || 0) + w.ammo; s.weapon = i; giveGun(player.mesh, i); })];
      }),
      ['Colete — R$ 1000', () => buy(1000, () => (s.armor = 100))],
      ...(rank() >= 1 ? gearItem() : []),
    ]];
    if (HQS.some(([x, z]) => near(x, z))) {
      const extra = api.hq?.() || [];
      const r = rank(), nextRank = RANKS[r + 1];
      return [`Sede da Família · ${rankName()}${nextRank ? ` (${s.respect}/${nextRank.at} respeito)` : ''}`, [
        [`Recrutar capanga (${s.crew}/${RANKS[r].crew}) — R$ 500`, () => (s.crew < RANKS[r].crew ? buy(500, () => { s.crew++; hire(); }) : say('Suba de cargo para ter mais capangas', 2))],
        ['Descansar e curar — R$ 100', () => buy(100, () => (s.hp = 100))],
        ...(r >= 1 ? gearItem() : []),
        ...extra,
      ]];
    }
    const i = BUSINESSES.findIndex((b) => near(b.x, b.z));
    if (i < 0) return null;
    const b = BUSINESSES[i], gainText = `rende R$ ${Math.round(b.price * 0.05)} a cada ${INCOME_EVERY}s`;
    if (s.owned.has(i)) {
      const dirty = api.dirtyMoney(), rate = Math.min(0.95, 0.7 + rank() * 0.04), lot = Math.min(dirty, Math.round(b.price * 1.2));
      return [`${b.name} é sua: ${gainText}`, dirty ? [[`Lavar R$ ${lot} aqui (entra R$ ${Math.round(lot * rate)} limpo)`, () => { api.launder(lot, rate); beep(700); say(`Lavado: +R$ ${Math.round(lot * rate)}`, 2); closeMenu(); }]] : []];
    }
    if (rank() < b.rank) return [`${b.name}: exige o cargo de ${RANKS[b.rank].name}`, []];
    return [`${b.name}: ${gainText}`, [[`Comprar empresa — R$ ${b.price}`, () => buy(b.price, () => { s.owned.add(i); gain(150); say(`${b.name} agora é sua`, 2); })]]];
  }

  return {
    spawnFoes(x, z, n) {
      return Array.from({ length: n }, (_, k) => {
        const f = actor(x + Math.cos((k / n) * 6.28) * 7, z + Math.sin((k / n) * 6.28) * 4, '#4a1d6b', 'foe', 70);
        f.keep = true; foes.push(f); return f;                    // inimigos de um serviço ficam até caírem
      });
    },
    // serviço perdido ou cancelado: os inimigos dele vão embora
    drop(list) { for (const f of list) { const i = foes.indexOf(f); if (i >= 0 && !f.dead) remove(foes, i); } },
    gearItem,
    // capangas que entram junto numa invasão
    order(kind) { order = kind; post = kind === 'esperar' ? player.mesh.position.clone() : null; },
    get orderName() { return order; },
    ready: () => crew.filter((c) => !c.dead && c.away === undefined),
    // manda um capanga fazer algo; back() roda quando ele voltar
    send(seconds, back) { const c = crew.find((q) => !q.dead && q.away === undefined); if (!c) return false; c.away = seconds; c.back = back; return true; },
    get raid() { return raid && { ...TURFS[raid.turf], by: RIVAL_NAMES[raid.by], left: raid.left }; },
    raidNow() { raidTimer = 0; },
    peace(seconds) { raid = null; raidTimer = seconds; },
    // troca as armas de todos os capangas
    upgrade,
    // um homem não volta do serviço
    lose() { const c = crew.find((q) => !q.dead); if (!c) return; scene.remove(c.mesh); crew.splice(crew.indexOf(c), 1); s.crew = Math.max(0, s.crew - 1); },
    // comboio armado: homens descem dos carros e trocam tiro com quem segura a área
    assault(i, spots, done) {
      const t = TURFS[i], g = GEAR[s.gear];
      const men = spots.flatMap((p) => [-1, 0, 1].map((k) => {
        const a = actor(p.x + k * 2.4, p.z - 3, '#14161b', 'crew', 120); giveGun(a.mesh, g.gun); return a;
      }));
      const gang = Array.from({ length: t.men + 2 }, (_, k) => {
        const a = (k / (t.men + 2)) * Math.PI * 2;
        const f = actor(t.x + Math.cos(a) * t.r * 0.45, t.z - 6 + Math.sin(a) * 8, t.gang, 'foe', 70); f.busy = true; foes.push(f); return f;
      });
      battle = { i, men, gang, done, t: 0, over: 0 };
    },
    reinforce() { const max = RANKS[rank()].crew; while (s.crew < max) { s.crew++; hire(); } return s.crew; },
    state: s, foes, crew, update, airShot, reload,
    // em combate: a câmera vai para o ombro
    fighting: () => !!WEAPONS[s.weapon] && (firedAgo < 2.5 || (hurtAgo < 5 && foes.some((f) => !f.dead && f.mesh.position.distanceTo(player.mesh.position) < 35))),
    underFire: () => hurtAgo < 7,
    threats: (at, r) => foes.filter((f) => !f.dead && Math.hypot(f.mesh.position.x - at.x, f.mesh.position.z - at.z) < r),
    blast(x, z, r, dmg) { for (const f of foes) if (!f.dead && Math.hypot(f.mesh.position.x - x, f.mesh.position.z - z) < r) hurt(f, dmg, true, { x, z, y: 0 }); }, shoot, aim, damage, hurt, menu, gain, rank, level, rankName, power, earnings, holds, turfIncome,
    switchWeapon() {
      const have = Object.keys(s.ammo).map(Number).sort();
      if (!have.length) return say('Compre uma arma na armaria', 1.5);
      s.weapon = have[(have.indexOf(s.weapon) + 1) % have.length];
      giveGun(player.mesh, s.weapon);
      say(WEAPONS[s.weapon].name, 0.8);
    },
    spawnBoss(x, z) {
      if (boss) { const i = foes.indexOf(boss); if (i >= 0) remove(foes, i); }
      boss = actor(x, z, '#b00020', 'boss', 400); boss.mesh.scale.setScalar(1.2); foes.push(boss); bossDown = false;
    },
    bossDead: () => bossDown,
    hud() {
      const w = WEAPONS[s.weapon];
      return `❤ ${Math.ceil(s.hp)}${s.armor > 0 ? ` 🛡 ${Math.ceil(s.armor)}` : ''}<br>${w ? `${w.name} · ${reloading > 0 ? 'recarregando…' : `${inMag()}/${s.ammo[s.weapon] - inMag()}`}` : 'Desarmado'}<br>${rankName()}${s.crew ? ` · capangas ${s.crew}` : ''}`;
    },
    data: () => ({ ammo: s.ammo, weapon: s.weapon, armor: s.armor, respect: s.respect, owned: [...s.owned], turf: [...s.turf], crew: s.crew, gear: s.gear, focus: s.focus, truce: s.truce }),
    restore(d = {}) {
      despawn();
      while (crew.length) remove(crew, 0);
      while (foes.length) remove(foes, 0);
      boss = null; bossDown = false;
      Object.assign(s, { hp: 100, armor: d.armor || 0, ammo: { ...d.ammo }, weapon: d.weapon ?? -1, respect: d.respect || 0, owned: new Set(d.owned), turf: new Set(d.turf), crew: d.crew || 0, gear: d.gear || 0, focus: d.focus ?? -1, truce: d.truce ?? -1 });
      for (let i = 0; i < s.crew; i++) hire();
      if (s.weapon >= 0) giveGun(player.mesh, s.weapon);
    },
  };
}
