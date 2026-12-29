// Central de operações: o chefe delega os serviços pequenos aos capangas e manda comboios armados tomar áreas (fictício).
import { Vehicle, collideCar } from './actors.js';
import { TURFS, HQS } from './crime.js';

const JOBS = [
  { name: 'Recolher o jogo do bicho', men: 1, time: 60, dirty: 4000, respect: 80, chance: 0.9 },
  { name: 'Cobrar os comerciantes', men: 2, time: 90, dirty: 9000, respect: 150, chance: 0.8 },
  { name: 'Escoltar carga no porto', men: 3, time: 120, dirty: 22000, respect: 320, chance: 0.72 },
  { name: 'Buscar mercadoria na fronteira', men: 4, time: 150, dirty: 45000, respect: 600, chance: 0.65 },
  { name: 'Golpe no cofre dos Vidal', men: 6, time: 180, dirty: 110000, respect: 1200, chance: 0.55 },
];
export const ASSAULT_RANK = 3;
const CAR_PRICE = 3000;
export function createOps({ scene, player, say, showMenu, closeMenu, crime, api }) {
  const running = [];
  let strike = null;
  const box = document.createElement('div');
  box.id = 'ops';
  box.style.cssText = 'position:fixed;left:10px;top:150px;z-index:3;max-width:260px;font:600 12px system-ui;color:#fff;background:#10161dcc;border-radius:10px;padding:8px 10px;display:none;pointer-events:none;white-space:pre-line';
  document.body.append(box);
  const odds = (j, extra = 0) => Math.min(0.97, j.chance + crime.state.gear * 0.08 + crime.rank() * 0.02 + extra);

  function delegate(j) {
    if (crime.ready().length < j.men) return say(`Precisa de ${j.men} capanga(s) livre(s)`, 2.5);
    const chance = odds(j), op = { name: j.name, left: j.time };
    const done = () => {
      running.splice(running.indexOf(op), 1);
      if (Math.random() < chance) {
        const got = api.dirty(j.dirty); crime.gain(j.respect);
        say(`Seus homens voltaram: ${j.name}. +R$ ${got} sujo, +${j.respect} respeito`, 5);
      } else { crime.lose(); say(`Deu ruim em "${j.name}": um homem não voltou`, 5); }
      api.save();
    };
    for (let k = 0; k < j.men; k++) crime.send(j.time, k ? null : done);
    running.push(op); closeMenu(); say(`Capanga: "Deixa com a gente, chefe." (${j.name})`, 3);
  }
  function missions() {
    showMenu([`Delegar serviço · ${crime.ready().length} capanga(s) livre(s)`, JOBS.map((j) => [`${j.name} · ${j.men} homem(ns) · ${j.time}s · R$ ${j.dirty} sujo · ${Math.round(odds(j) * 100)}%`, () => delegate(j)])]);
  }
  // ---------- comboio armado ----------
  const fleet = () => Math.min(4, 1 + Math.floor(crime.rank() / 3));
  function send(i) {
    const t = TURFS[i], n = fleet(), price = n * CAR_PRICE;
    if (strike) return say('Já tem um comboio na rua', 2);
    if (!api.pay(price)) return say('Dinheiro insuficiente', 1.5);
    const home = HQS.reduce((a, h) => (Math.hypot(h[0] - t.x, h[1] - t.z) < Math.hypot(a[0] - t.x, a[1] - t.z) ? h : a));
    let route = [...api.path({ x: home[0], z: home[1] }, t), { x: t.x, z: t.z + t.r * 0.45 }];
    // o comboio entra em cena a uns 150 m do alvo
    let length = 0, k = route.length - 1;
    while (k > 0 && length < 150) { length += Math.hypot(route[k].x - route[k - 1].x, route[k].z - route[k - 1].z); k--; }
    route = route.slice(k);
    if (route.length < 2) route.unshift({ x: t.x - 90, z: t.z });
    const [a, b] = route, h = Math.atan2(b.x - a.x, b.z - a.z);
    const cars = Array.from({ length: n }, (_, c) => {
      const v = new Vehicle(scene, 'car', a.x - Math.sin(h) * c * 8, a.z - Math.cos(h) * c * 8, h, '#0b0c0e', c % 2 ? 'brasao' : 'andino');
      if (v.rider) v.rider.visible = true;
      v.i = 1; return v;
    });
    strike = { turf: i, name: t.name, cars, route, state: 'indo', time: 0 };
    closeMenu(); say(`Comboio a caminho: ${n} carros e ${n * 3} homens armados para ${t.name}`, 4);
  }
  function invade() {
    if (crime.rank() < ASSAULT_RANK) return say('Comboio armado é para Chefe de Município ou mais', 3);
    const open = TURFS.map((t, i) => [t, i]).filter(([t, i]) => !crime.state.turf.has(i) && (t.rank || 0) <= crime.rank());
    showMenu([open.length ? `Mandar o comboio · ${fleet()} carros por R$ ${fleet() * CAR_PRICE}` : 'Não há área para invadir no seu nível', open.map(([t, i]) => [`${t.name} · ${t.men + 2} rivais · ${Math.round(Math.hypot(t.x - player.mesh.position.x, t.z - player.mesh.position.z))} m`, () => send(i)])]);
  }
  function drive(dt) {
    let arrived = true;
    strike.cars.forEach((c, order) => {
      const stop = strike.route.length - 1;
      let next = strike.route[c.i];
      const last = c.i >= stop, goal = last ? { x: next.x + (order - (strike.cars.length - 1) / 2) * 5.5, z: next.z } : next;
      const dx = goal.x - c.pos.x, dz = goal.z - c.pos.z, gap = Math.hypot(dx, dz);
      if (gap < (last ? 0.6 : 4)) { if (!last) { c.i++; arrived = false; } else c.v = 0; return; }
      arrived = false;
      let turn = Math.atan2(dx, dz) - c.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      c.h += turn * Math.min(1, dt * 5);
      c.v = Math.min(c.v + 12 * dt, last ? 4 + gap : 24);
      const step = Math.min(gap, c.v * dt);
      c.pos.x += (dx / gap) * step; c.pos.z += (dz / gap) * step; collideCar(c.pos, c.h); c.mesh.rotation.y = c.h;
    });
    return arrived;
  }
  const clear = () => { for (const c of strike.cars) scene.remove(c.mesh); strike = null; };
  return {
    missions, invade,
    get strike() { return strike && { name: strike.name, state: strike.state, turf: strike.turf, cars: strike.cars.length }; },
    get running() { return running.length; },
    update(dt) {
      for (const op of running) op.left = Math.max(0, op.left - dt);
      if (strike) {
        strike.time += dt;
        if (strike.state === 'indo' && (drive(dt) || strike.time > 45)) {
          strike.state = 'briga';
          const s = strike;
          crime.assault(s.turf, s.cars.map((c) => c.pos), (won) => {
            s.state = 'fim'; s.time = 0;
            if (won) say(`O comboio tomou ${s.name}!`, 5); else say(`O comboio foi rechaçado em ${s.name}`, 5);
            api.save();
          });
          say(`Seus homens desceram atirando em ${s.name}`, 3);
        } else if (strike.state === 'fim' && strike.time > 12) clear();
      }
      const lines = running.map((o) => `⏱ ${o.name}: ${Math.ceil(o.left)}s`);
      if (strike) lines.push(`🚘 Comboio · ${strike.name}: ${strike.state === 'indo' ? 'a caminho' : strike.state === 'briga' ? 'trocando tiro' : 'encerrado'}`);
      box.style.display = lines.length ? 'block' : 'none';
      const text = lines.join('\n');
      if (box.textContent !== text) box.textContent = text;
    },
  };
}
