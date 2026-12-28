// Vida na cidade: concessionária, empregos, concurso policial, bicheiro, política, lavagem e GPS.
// Todos os nomes, marcas e personagens são fictícios.
import * as THREE from 'three';
import { Vehicle, makePerson, walk, collide } from './actors.js';
import { storefront } from './lojas.js';
import { ARMORIES, HQS, BUSINESSES } from './crime.js';

const CARS = [
  { name: 'Moto Beija-flor 150', kind: 'moto', price: 2500, color: '#c1121f' },
  { name: 'Sabiá 1.0 (popular)', kind: 'car', style: 'popular', price: 4000, color: '#f4f4f2', top: 0.85 },
  { name: 'Ipê Sedã', kind: 'car', style: 'sedan', price: 9000, color: '#1c1e21', top: 1.05 },
  { name: 'Carcará Picape', kind: 'car', style: 'pickup', price: 15000, color: '#a4161a', top: 1.1 },
  { name: 'Tucano SUV', kind: 'car', style: 'suv', price: 22000, color: '#1d4e89', top: 1.2 },
  { name: 'Besouro 1300 (clássico)', kind: 'car', style: 'besouro', price: 3000, color: '#3f8fb5', top: 0.75 },
  { name: 'Quadradinho 1.0', kind: 'car', style: 'quadrado', price: 5500, color: '#a4161a', top: 0.95 },
  { name: 'Cargueira (picapinha)', kind: 'car', style: 'picapinha', price: 11000, color: '#b9bec3', top: 1.0 },
];
const QUIZ = [
  ['Ao abordar um suspeito desarmado, o policial deve:', ['Agir com o mínimo de força', 'Atirar para o alto'], 0],
  ['Uma prisão fora de flagrante exige:', ['Ordem judicial', 'Palpite do policial'], 0],
  ['Aceitar "um café" para não multar é:', ['Costume', 'Crime de corrupção'], 1],
  ['O número de emergência da polícia é:', ['190', '192'], 0],
];
const STOPS = [[-262, 48], [-112, -32], [37, 112], [112, 48], [-187, 112], [-37, -112], [150, 48], [-225, -32]];

export function createCity({ scene, player, say, beep, closeMenu, api, parked }) {
  const s = { cars: [], cop: false, influence: 0, dirty: 0, elected: false };
  const places = [], owned = [];
  let quiz = null, job = null, waypoint = null, pay = 0;
  const place = (id, label, tx, tz, color, goods) => {
    const [x, z] = storefront(scene, tx, tz, label, color, goods);
    places.push({ id, label, x, z });
    return places.at(-1);
  };
  ARMORIES.forEach((a, i) => places.push({ id: 'arma', label: i ? 'ARMARIA (SP)' : 'ARMARIA', x: a[0], z: a[1] }));
  place('carros', 'AUTOS BRASILEIRINHO', 37, 30, '#0b6e4f', 'cars');
  place('carros', 'AUTOS PAULISTA (SP)', 3100, 30, '#0b6e4f', 'cars');
  place('policia', 'DELEGACIA · CONCURSO', -112, 48, '#1b2a4a');
  place('emprego', 'CENTRAL DE EMPREGOS', 75, -30, '#b5541c');
  place('bicho', 'BANCA DO SEU NESTOR', -187, 48, '#7a1f5c');
  place('vereador', 'GABINETE DO VEREADOR', 112, 48, '#6b5a12');

  const beam = (color) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 26, 16, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    m.visible = false; scene.add(m); return m;
  };
  const jobBeam = beam('#35e0ff'), gpsBeam = beam('#5dff7a');

  function buy(price, then) {
    if (api.money() < price) return say('Dinheiro insuficiente', 1.5);
    api.pay(-price); then(); beep(700); api.save();
  }
  function deliver(car, near) {
    const v = new Vehicle(scene, car.kind, near.x + 5, near.z + (near.z > 40 ? -6 : 6), Math.PI / 2, car.color, car.style);
    if (car.top) v.spec = { ...v.spec, top: v.spec.top * car.top, acc: v.spec.acc * car.top };
    parked.push(v); owned.push(v);
  }
  function start(title, points, time, reward, done, extra = {}) {
    job = { title, points, i: 0, time, done, reward, ...extra };
    say(title, 2);
  }
  const pickStops = (n) => [...STOPS].sort(() => Math.random() - 0.5).slice(0, n);
  function patrol() {
    const [x, z] = pickStops(1)[0], mesh = makePerson('#c1121f', '#222');
    mesh.userData.look = 'M07'; mesh.position.set(x, 0, z); scene.add(mesh);
    start('Plantão: alcance o suspeito e dê voz de prisão', [[x, z]], 100, 450, () => { s.influence += 3; }, { suspect: mesh, phase: 0 });
  }
  function end(text) {
    if (job?.suspect) scene.remove(job.suspect);
    job = null; jobBeam.visible = false; say(text, 3); api.save();
  }

  const MENUS = {
    carros: (p) => [`${p.label} · carros da casa`, [
      ...CARS.map((c) => [`${c.name} — R$ ${c.price}`, () => buy(c.price, () => { deliver(c, p); s.cars.push(CARS.indexOf(c)); say(`${c.name} está na porta`, 2); })]),
    ]],
    policia: () => {
      if (quiz) {
        const [q, answers, right] = QUIZ[quiz.i];
        return [`Concurso ${quiz.i + 1}/${QUIZ.length}: ${q}`, answers.map((a, k) => [a, () => {
          quiz.score += k === right ? 1 : 0;
          if (++quiz.i < QUIZ.length) return;
          s.cop = quiz.score >= 3;
          say(s.cop ? `Aprovado! (${quiz.score}/4) Você é policial` : `Reprovado (${quiz.score}/4)`, 3);
          quiz = null; api.save();
        }])];
      }
      return s.cop
        ? ['Delegacia · policial', [['Iniciar plantão (prender um suspeito)', () => { if (!job) patrol(); closeMenu(); }], ['Pedir exoneração', () => { s.cop = false; api.save(); }]]]
        : ['Delegacia', [['Prestar concurso policial — R$ 150', () => buy(150, () => (quiz = { i: 0, score: 0 }))]]];
    },
    emprego: () => ['Central de Empregos', [
      ['Motoboy: 3 entregas no prazo', () => { if (!job) start('Motoboy: faça as entregas', pickStops(3), 120, 600); closeMenu(); }],
      ['Taxista: levar um passageiro (precisa de táxi)', () => { if (!job) start('Taxista: busque e leve o passageiro (de táxi)', pickStops(2), 150, 700, null, { veh: 'taxi' }); closeMenu(); }],
      ['Gari: recolher o lixo de 4 pontos (a pé)', () => { if (!job) start('Gari: recolha o lixo (a pé)', pickStops(4), 240, 450, null, { foot: true }); closeMenu(); }],
    ]],
    bicho: () => [`Seu Nestor, bicheiro · dinheiro sujo R$ ${s.dirty}`, [
      ['Recolher o movimento de 3 bancas (dinheiro sujo)', () => { if (!job) start('Bicheiro: recolha o movimento', pickStops(3), 150, 0, () => { s.dirty += 2500; s.influence += 5; }); closeMenu(); }],
      ['Lavar dinheiro: levar a mala ao Lava-jato', () => {
        if (!s.dirty) return say('Você não tem dinheiro sujo', 1.5);
        if (job) return closeMenu();
        const b = BUSINESSES[1], rate = api.owns(1) ? 0.85 : 0.6;
        start(`Lavagem: leve a mala ao Lava-jato (rende ${rate * 100}%)`, [[b.x, b.z]], 90, 0, () => { api.pay(Math.round(s.dirty * rate)); s.dirty = 0; s.influence += 5; });
        api.addWanted(2); closeMenu();
      }],
    ]],
    vereador: () => [`${s.elected ? 'Seu gabinete' : 'Vereador Fagundes'} · influência ${s.influence}`, [
      ['Doar para a campanha — R$ 1000 (+10 influência)', () => buy(1000, () => (s.influence += 10))],
      ['Abafar o caso (zera a polícia) — 15 de influência', () => {
        if (s.influence < 15) return say('Influência insuficiente', 1.5);
        s.influence -= 15; api.clearWanted(); say('Ninguém viu nada', 2); api.save();
      }],
      ...(s.elected ? [] : [['Lançar candidatura — 60 de influência e R$ 10000', () => {
        if (s.influence < 60) return say('Influência insuficiente', 1.5);
        buy(10000, () => { s.elected = true; say('Eleito! Salário de vereador a cada minuto', 3); });
      }]]),
    ]],
  };
  const near = (p) => Math.hypot(player.mesh.position.x - p.x, player.mesh.position.z - p.z) < 3.5;

  return {
    state: s, places,
    get job() { return job; },
    police: () => MENUS.policia(),
    menu() {
      const p = !player.car && places.find((q) => MENUS[q.id] && near(q));
      if (!p) { quiz = null; return null; }
      return MENUS[p.id](p);
    },
    gps() {
      const at = player.mesh.position;
      const list = [...places, { label: 'SEDE DA FAMÍLIA', x: HQS[0][0], z: HQS[0][1] }]
        .filter((p) => (p.x > 500) === (at.x > 500));
      return ['GPS · para onde?', [
        ...list.map((p) => [`${p.label} (${Math.round(Math.hypot(p.x - at.x, p.z - at.z))} m)`, () => { waypoint = p; gpsBeam.position.set(p.x, 13, p.z); gpsBeam.visible = true; closeMenu(); }]),
        ...(job ? [['Desistir do serviço atual', () => { closeMenu(); end('Serviço abandonado'); }]] : []),
      ]];
    },
    update(dt, pos) {
      if (waypoint && Math.hypot(pos.x - waypoint.x, pos.z - waypoint.z) < 4) { waypoint = null; gpsBeam.visible = false; }
      if (s.elected && (pay += dt) > 60) { pay = 0; api.pay(1500); say('Salário de vereador: +R$ 1500', 2); api.save(); }
      if (!job) return '';
      let [x, z] = job.points[job.i];
      const sus = job.suspect;
      if (sus) {                                   // o suspeito foge de quem chega perto
        const dx = sus.position.x - pos.x, dz = sus.position.z - pos.z, d = Math.hypot(dx, dz) || 1;
        if (d < 14) {
          sus.position.x += (dx / d) * 3.6 * dt; sus.position.z += (dz / d) * 3.6 * dt;
          collide(sus.position, 0.5);
          sus.rotation.y = Math.atan2(dx, dz); walk(sus, (job.phase += dt * 11));
        } else walk(sus, 0);
        x = sus.position.x; z = sus.position.z;
      }
      jobBeam.visible = true; jobBeam.position.set(x, 13, z);
      job.time -= dt;
      const dist = Math.hypot(pos.x - x, pos.z - z), ok = (!job.veh || player.car?.kind === job.veh) && (!(job.foot || sus) || !player.car);
      if (job.time <= 0) { end('Tempo esgotado'); return ''; }
      if (dist < (sus ? 2.2 : 5) && ok) {
        beep(880);
        if (++job.i >= job.points.length) {
          const j = job; api.pay(j.reward); j.done?.();
          end(j.reward ? `Serviço concluído: +R$ ${j.reward}` : 'Serviço concluído');
          return '';
        }
      }
      return `${job.title} · ${job.points.length > 1 ? `${job.i + 1}/${job.points.length} · ` : ''}${Math.round(dist)} m · ${Math.ceil(job.time)}s`;
    },
    data: () => ({ ...s, cars: [...s.cars] }),
    restore(d = {}) {
      if (job?.suspect) scene.remove(job.suspect);
      job = quiz = waypoint = null; jobBeam.visible = gpsBeam.visible = false;
      for (const v of owned.splice(0)) { const i = parked.indexOf(v); if (i >= 0) parked.splice(i, 1); scene.remove(v.mesh); }
      Object.assign(s, { cars: [...(d.cars || [])], cop: !!d.cop, influence: d.influence || 0, dirty: d.dirty || 0, elected: !!d.elected });
      const dealer = places.find((p) => p.id === 'carros');
      s.cars.forEach((i, n) => { deliver(CARS[i], { x: dealer.x + n * 6, z: dealer.z }); });
    },
  };
}
