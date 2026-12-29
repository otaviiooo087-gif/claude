// A carreira na Família: ligações do chefe, serviços com rota no mapa, bens por cargo e lavagem de dinheiro.
import * as THREE from 'three';
import { RANKS, BUSINESSES, HQS } from './crime.js';
import { ground } from './terrain.js';
import { gpsNodes } from './world.js';

const BOSS = 'Capo Salvatore';      // organização Montenegro (fictícia)
// bens liberados em cada cargo
export const OUTFITS = [
  { name: 'Camiseta preta', rank: 0, price: 0 },
  { name: 'Camisa rubro do bairro', rank: 0, price: 250, shirt: '#a8121c' },
  { name: 'Jaqueta de couro', rank: 1, price: 900, shirt: '#6b3a1f', sleeves: '#6b3a1f' },
  { name: 'Camisa social azul', rank: 2, price: 1500, shirt: '#5b8fd6', sleeves: '#5b8fd6', pants: '#c9b892' },
  { name: 'Terno preto', rank: 3, price: 5000, shirt: '#24262c', sleeves: '#24262c', pants: '#24262c' },
  { name: 'Terno branco do Don', rank: 5, price: 12000, shirt: '#eeeae0', sleeves: '#eeeae0', pants: '#eeeae0' },
];
export const FLEET = [
  { name: 'Moto preta da Família', rank: 1, price: 1800, kind: 'moto', color: '#0d0e10' },
  { name: 'SUV preta do Chefe de Cidade', rank: 2, price: 7000, kind: 'car', style: 'colosso', color: '#0d0e10' },
  { name: 'SUV blindada', rank: 3, price: 18000, kind: 'car', style: 'colosso', color: '#15171b' },
  { name: 'Picape do Chefe de País', rank: 5, price: 35000, kind: 'car', style: 'pickup', color: '#0b0c0e' },
  { name: 'Colosso do Chefe de Município', rank: 3, price: 26000, kind: 'car', style: 'colosso', color: '#0b0c0e' },
  { name: 'Imperador do Chefe de Estado', rank: 4, price: 80000, kind: 'car', style: 'imperial', color: '#0b0c0e' },
  { name: 'Imperador, a limusine do Chefe de País', rank: 5, price: 150000, kind: 'car', style: 'imperial', color: '#08090a' },
  { name: 'Falcão GT, o esportivo do chefe', rank: 3, price: 200000, kind: 'car', style: 'conceito', color: '#8a0f1a' },
  { name: 'Colosso preto 4x4', rank: 2, price: 45000, kind: 'car', style: 'colosso', color: '#0b0c0e' },
  { name: 'Colosso blindado do Capo', rank: 3, price: 90000, kind: 'car', style: 'colosso', color: '#0b0c0e' },
  { name: 'Colosso, o SUV do Don', rank: 4, price: 180000, kind: 'car', style: 'colosso', color: '#08090a' },
];
export const JET = { rank: 3, price: 40000, legal: 90000 };
// o que cada patente entrega de graça (índices de FLEET)
const PERKS = { 2: { car: 1 }, 3: { car: 4 }, 4: { car: 5, jet: true }, 5: { car: 6 } };
// o carro da Família de cada patente alta
export const rankCar = (rank) => (rank < 2 ? null : FLEET[PERKS[Math.min(5, rank)].car]);

// serviços do chefe: cada etapa é um ponto do mapa
const JOBS = [
  { min: 0, title: 'Entrega discreta', call: 'Tenho um pacote no Porto. Pega e deixa na banca do Nestor. Sem parar pra conversa.', steps: [['Pegue o pacote no porto', -262, 40], ['Entregue na banca do Seu Nestor', -187, 40]], dirty: 900, respect: 70 },
  { min: 0, title: 'Cobrança', call: 'O pessoal da orla está atrasado. Passa lá, recolhe e traz na sede.', steps: [['Cobre no quiosque da orla', 60, 110], ['Passe na Vila Aurora', 20, -165], ['Leve o dinheiro à sede', -37, 40]], dirty: 1500, respect: 90 },
  { min: 1, title: 'Carro quente', call: 'Tem polícia farejando. Sai daqui, despista e me espera na Vila.', wanted: 2, steps: [['Despiste a polícia'], ['Esconda-se na Vila Aurora', 90, -165]], dirty: 2500, respect: 140 },
  { min: 1, title: 'Acerto de contas', call: 'Os Corvos montaram banca na Vila. Vai lá e bota eles pra correr.', steps: [['Expulse os Corvos da Vila', 60, -165, 4]], dirty: 3000, respect: 180 },
  { min: 2, title: 'Carregamento na estrada', call: 'Uma carga precisa chegar em Aparecida. Depois volta por Resende.', steps: [['Carregue no porto', -262, 40], ['Entregue em Aparecida', 1500, -40], ['Busque o pagamento em Resende', 820, -40]], dirty: 7000, respect: 300 },
  { min: 0, title: 'Frete para Santos', call: 'Uma carga sai da sede de São Paulo para o cais de Santos. Sem perguntas.', steps: [['Carregue na sede de São Paulo', 3062, -40], ['Entregue no cais de Santos', 3175, 360]], dirty: 2200, respect: 110 },
  { min: 1, title: 'Carga do porto para a capital', call: 'Chegou mercadoria no porto. Leva para São Paulo.', wanted: 2, steps: [['Pegue a carga no cais', 3240, 360], ['Entregue em São Paulo', 3137, 40]], dirty: 5000, respect: 220 },
  { min: 1, title: 'Alvo: o contador traidor', call: 'O Valdir vendeu nossos números. Ele anda cercado no cais. Resolve.', steps: [['Elimine Valdir e a escolta no cais de Santos', 3200, 372, 3]], dirty: 6500, respect: 320 },
  { min: 2, title: 'Carregamento para a Bolívia', call: 'O sócio boliviano espera em Santa Rosa. Estrada ou avião, você escolhe. A fronteira costuma dar problema.', steps: [['Carregue no cais de Santos', 3175, 360], ['Passe pela fronteira', 3950, 40], ['Entregue na praça de Santa Rosa', 4620, 75]], dirty: 22000, respect: 600 },
  { min: 2, title: 'Volta da Bolívia', call: 'Busca o pagamento em Santa Rosa e traz para São Paulo.', steps: [['Receba na praça de Santa Rosa', 4620, 75], ['Entregue na sede de São Paulo', 3062, -40]], dirty: 18000, respect: 500 },
  { min: 3, title: 'Alvo: o chefe do cais', call: 'O Bigode manda no porto e não quer pagar. Tira ele do caminho.', steps: [['Elimine o Bigode e os homens dele', 3330, 360, 6]], dirty: 16000, respect: 700 },
  { min: 3, air: true, title: 'Voo: carga para a Bolívia', call: 'Pega o jatinho da Família e desce a carga em Santa Rosa. Sem estrada, sem fronteira.', steps: [['Pouse o jatinho na pista da Bolívia', 4660, 160, 0, 'aviao']], dirty: 30000, respect: 800 },
  { min: 3, air: true, title: 'Voo: maleta para o Paraguai', call: 'O pessoal de Ciudad Guaraní espera a maleta. Vai voando.', steps: [['Pouse o jatinho na pista do Paraguai', 4170, 196, 0, 'aviao'], ['Volte e pouse no Rio', 310, 105, 0, 'aviao']], dirty: 34000, respect: 900 },
  { min: 3, air: true, title: 'Voo: pagamento em Campo Grande', call: 'Busca o dinheiro em Campo Grande e traz para Santos.', steps: [['Pouse o jatinho em Campo Grande', 3675, 190, 0, 'aviao'], ['Entregue: pouse em Santos', 2980, 300, 0, 'aviao']], dirty: 26000, respect: 750 },
  { min: 1, title: 'Proteger o boteco', call: 'Os Ferraz querem cobrar do boteco que é nosso. Vai lá na favela mostrar quem manda.', steps: [['Expulse os Ferraz na subida do morro', -200, -130, 4]], dirty: 4200, respect: 220 },
  { min: 1, title: 'Convidado da Família', call: 'O padrinho vai receber um convidado. Busca ele no aeroporto do Rio e traz para a casa.', steps: [['Busque o convidado no aeroporto', 290, 27], ['Leve até a Casa da Família', 560, -66]], dirty: 3500, respect: 200 },
  { min: 2, title: 'O livro dos Vidal', call: 'Os Vidal guardam um livro de contas na Aparecida. Quero na minha mesa.', steps: [['Tome o livro na Aparecida', 1500, -40, 5], ['Entregue na Casa da Família', 560, -66]], dirty: 9500, respect: 420 },
  { min: 2, wanted: 3, title: 'Fuga da capital', call: 'Deu ruim em São Paulo. Some com os papéis antes que achem.', steps: [['Despiste a polícia'], ['Guarde os papéis em Santos', 3175, 360]], dirty: 11000, respect: 450 },
  { min: 3, title: 'Guerra no Mercadão', call: 'Campo Grande tem dono novo querendo aparecer. Resolve isso.', steps: [['Enfrente os rivais no Mercadão', 3720, 105, 7]], dirty: 24000, respect: 750 },
  { min: 4, title: 'Alvo: o patriarca Vidal', call: 'Os Vidal passaram do limite. O velho está em Ciudad Guaraní, bem cercado.', steps: [['Elimine o patriarca e a escolta', 4200, 112, 9]], dirty: 48000, respect: 1400 },
  { min: 5, title: 'Cúpula na fronteira', call: 'Os chefes da fronteira vão se reunir em Santa Rosa. A mesa é sua se sobrar alguém.', steps: [['Limpe a praça de Santa Rosa', 4620, 60, 10], ['Volte à Casa da Família', 560, -66]], dirty: 90000, respect: 2500 },
  { min: 2, title: 'Pegar o chefe: Nego Vito, da máfia do cais', call: 'O Nego Vito desvia nossa carga no cais. Traz a cabeça do negócio dele abaixo.', steps: [['Derrube o Nego Vito e a escolta', 3260, 368, 6]], dirty: 14000, respect: 600 },
  { min: 3, title: 'Pegar o chefe: Barão da Aparecida', call: 'O Barão está juntando gente na estrada. Acaba com a reunião dele.', steps: [['Derrube o Barão e os homens dele', 1500, 40, 8]], dirty: 26000, respect: 900 },
  { min: 4, title: 'Pegar o chefe: Capitão Morais', call: 'O Capitão montou milícia em Campo Grande. Vai com tudo.', steps: [['Derrube o Capitão Morais', 3720, 190, 10]], dirty: 52000, respect: 1600 },
  { min: 5, title: 'Pegar o chefe: El Turco, da fronteira', call: 'El Turco manda na fronteira. Tira ele e a rota é nossa.', steps: [['Derrube El Turco na praça de Santa Rosa', 4620, 100, 12]], dirty: 95000, respect: 2600 },
  { min: 3, title: 'Negócio em São Paulo', call: 'O pessoal de São Paulo quer conversar. Leva a mala até lá.', steps: [['Pegue a mala na sede', -37, 40], ['Entregue na sede de São Paulo', 3062, -40]], dirty: 15000, respect: 500 },
];

export function createEmpire({ scene, player, say, beep, showMenu, closeMenu, nodes, api }) {
  const s = { outfit: 0, outfits: [0], fleet: [], jet: false, done: 0, family: null, perk: 0 };      // family: null, 'sim' ou 'nao'
  let waypoint = null;
  let job = null, ringing = 0, next = 45, offer = null, route = [], routeTimer = 0;

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 40, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: '#c04dff', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  beam.visible = false; scene.add(beam);
  // setas no asfalto indicando o caminho
  const arrowShape = new THREE.Shape(); [[0, 1], [0.9, -0.2], [0.45, -0.2], [0, 0.35], [-0.45, -0.2], [-0.9, -0.2]].forEach(([x, y], i) => (i ? arrowShape.lineTo(x, y) : arrowShape.moveTo(x, y)));
  const arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(arrowShape).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5cf0', toneMapped: false, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }), 40);
  arrows.frustumCulled = false; arrows.count = 0; scene.add(arrows);
  const dummy = new THREE.Object3D();

  // caminho pelas ruas (menor distância entre cruzamentos)
  const closest = (x, z) => [...nodes, ...gpsNodes].reduce((a, n) => (Math.hypot(n.x - x, n.z - z) < Math.hypot(a.x - x, a.z - z) ? n : a));
  function path(from, to) {
    const a = closest(from.x, from.z), b = closest(to.x, to.z), dist = new Map([[a, 0]]), prev = new Map(), open = [a];
    while (open.length) {
      open.sort((p, q) => dist.get(p) - dist.get(q));
      const n = open.shift();
      if (n === b) break;
      for (const k of [...n.next, ...(n.gps || [])]) {
        const d = dist.get(n) + Math.hypot(k.x - n.x, k.z - n.z);
        if (d < (dist.get(k) ?? Infinity)) { dist.set(k, d); prev.set(k, n); open.push(k); }
      }
    }
    const out = [b];
    while (prev.has(out[0])) out.unshift(prev.get(out[0]));
    // não volta para trás quando já passou do primeiro cruzamento
    if (out.length > 1 && Math.hypot(out[1].x - from.x, out[1].z - from.z) < Math.hypot(out[1].x - out[0].x, out[1].z - out[0].z)) out.shift();
    return [{ x: from.x, z: from.z }, ...out, { x: to.x, z: to.z }];
  }
  function drawArrows(t) {
    let n = 0, gone = (t * 6) % 5;
    for (let i = 1; i < route.length && n < 40; i++) {
      const a = route[i - 1], b = route[i], len = Math.hypot(b.x - a.x, b.z - a.z);
      for (; gone < len && n < 40; gone += 5) {
        const x = a.x + ((b.x - a.x) * gone) / len, z = a.z + ((b.z - a.z) * gone) / len;
        dummy.position.set(x, ground(x, z) + 0.32, z); dummy.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); dummy.scale.setScalar(1.45);
        dummy.updateMatrix(); arrows.setMatrixAt(n++, dummy.matrix);
      }
      gone -= len;
    }
    arrows.count = n; arrows.instanceMatrix.needsUpdate = true;
  }

  function step() {
    const st = job.data.steps[job.i];
    say(st[0], 3);
    beam.visible = st.length > 1;
    if (st.length > 1) beam.position.set(st[1], 20, st[2]);
    job.group = st[3] ? api.spawnFoes(st[1], st[2], st[3]) : null;
    if (job.i === 0 && job.data.wanted) api.addWanted(job.data.wanted);
    routeTimer = 0;
  }
  function finish(ok, text) {
    if (ok) {
      const d = job.data;
      api.dirty(d.dirty); api.gain(d.respect); s.done++;
      job.done?.();
      say(`${BOSS}: "Bom trabalho." +R$ ${d.dirty} (dinheiro sujo) · +${d.respect} respeito`, 4); beep(900);
    } else { say(text, 3); if (job.group) api.drop(job.group); }
    job = null; beam.visible = false; arrows.count = 0; route = []; next = 60; api.save();
  }

  function pickJob() {
    const r = api.rank(), list = JOBS.filter((j) => j.min <= r && !j.air);
    return list[(s.done + Math.floor(Math.random() * 2)) % list.length];
  }
  function answer() {
    ringing = 0;
    if (s.family !== 'sim') return invite();
    offer ||= pickJob();
    showMenu([`📞 ${BOSS}: "${offer.call}"`, [
      [`Aceitar: ${offer.title} (R$ ${offer.dirty} sujo, +${offer.respect} respeito)`, () => { job = { data: offer, i: 0 }; offer = null; closeMenu(); step(); }],
      ['Agora não', () => { offer = null; next = 90; closeMenu(); }],
    ]]);
  }

  // primeira ligação: a proposta pode ser aceita, recusada ou ignorada
  function invite() {
    showMenu([`📞 ${BOSS}, da organização Montenegro: "Eu conheci seu pai. Ele não era só motorista — guardava as contas da nossa família. Se quiser saber o resto, tem lugar pra você. Se não quiser, ninguém vai te obrigar."`, [
      ['Aceitar e ouvir o resto', () => { s.family = 'sim'; closeMenu(); say(`${BOSS}: "Seu pai deixou uma dívida e um nome respeitado. Vou te ligar."`, 6); next = 25; api.save(); }],
      ['Recusar: quero viver do meu jeito', () => { s.family = 'nao'; closeMenu(); api.decline(); say(`${BOSS}: "Respeito. Se mudar de ideia, sabe onde fica a sede."`, 5); api.save(); }],
      ['Desligar sem responder', () => { next = 600; closeMenu(); }],
    ]]);
  }

  // ---------- menu do império ----------
  function buy(price, rank, then) {
    if (api.rank() < rank) return say(`Exige o cargo de ${RANKS[rank].name}`, 2);
    if (api.money() < price) return say('Dinheiro insuficiente', 1.5);
    api.pay(-price); then(); beep(700); api.save();
  }
  const lock = (rank) => (api.rank() < rank ? `🔒 ${RANKS[rank].name} · ` : '');
  function goods() {
    const r = api.rank();
    showMenu([`Império · ${RANKS[r].name} · dinheiro sujo R$ ${api.dirtyMoney()}`, [
      ['Roupas', () => setTimeout(wardrobe)],
      ['Veículos e jatinho', () => setTimeout(garage)],
      [`Empresas (${api.owned().size}/${BUSINESSES.length}) · como lavar`, () => { closeMenu(); say('Compre comércios (círculos verdes) e lave o dinheiro sujo na porta de cada um', 5); }],
    ]]);
  }
  function wardrobe() {
    showMenu(['Guarda-roupa', OUTFITS.map((o, i) => [
      s.outfits.includes(i) ? `Vestir ${o.name}${s.outfit === i ? ' ✓' : ''}` : `${lock(o.rank)}${o.name} — R$ ${o.price}`,
      () => {
        const wear = () => { s.outfit = i; api.outfit(o); api.save(); say(`Vestindo: ${o.name}`, 1.5); };
        if (s.outfits.includes(i)) wear(); else buy(o.price, o.rank, () => { s.outfits.push(i); wear(); });
        closeMenu();
      },
    ])]);
  }
  // com revenda própria, o veículo sai pela metade do preço
  const cost = (v) => (api.dealer() ? Math.round(v.price / 2) : v.price);
  function garage() {
    showMenu(['Garagem da Família', [
      ...FLEET.map((v, i) => [
        s.fleet.includes(i) ? `Chamar ${v.name}` : `${lock(v.rank)}${v.name} — R$ ${cost(v)}`,
        () => {
          if (s.fleet.includes(i)) api.deliver(v); else buy(cost(v), v.rank, () => { s.fleet.push(i); api.deliver(v); });
          closeMenu();
        },
      ]),
      [s.jet ? 'Jatinho da Família: seu, no aeroporto ✓' : `${lock(JET.rank)}Comprar o jatinho — R$ ${JET.price}`,
        () => { if (!s.jet) buy(JET.price, JET.rank, () => { s.jet = true; say('O jatinho é seu: está na pista do aeroporto', 3); }); closeMenu(); }],
    ]]);
  }

  return {
    state: s, answer, goods, wardrobe, path,
    // entrega o que a patente atual dá e ainda não foi entregue; devolve a lista do que veio
    promote(rank) {
      if (s.family !== 'sim' || rank < 2 || (rank <= s.perk && s.fleet.includes(PERKS[Math.min(5, rank)].car))) return null;
      let car = null; const got = [];
      for (let r = 2; r <= Math.min(5, rank); r++) {
        const p = PERKS[r];
        if (!s.fleet.includes(p.car)) { s.fleet.push(p.car); got.push(FLEET[p.car].name); }
        car = FLEET[p.car];
        if (p.jet && !s.jet) { s.jet = true; got.push('jatinho da Família'); }
      }
      s.perk = rank; if (!got.length) return null;
      api.deliver(car); api.save();
      return got;
    },
    // serviço pedido por outro chefe; done() roda quando for cumprido
    start(data, done) { if (job) return false; job = { data, i: 0, done }; step(); return true; },
    board() {
      if (s.family !== 'sim') return invite();
      if (job) return say(`Você já está no serviço: ${job.data.title}`, 2);
      // do Chefe de Estado para cima, o chefe só pega serviço grande: o resto vai para os capangas
      const r = api.rank(), list = JOBS.filter((j) => j.min <= r && (r < 4 || j.min >= 3) && (!j.air || s.jet)).reverse().slice(0, 12);
      showMenu(['Serviços da Montenegro', list.map((j) => [`${j.title} — R$ ${j.dirty} sujo`, () => { job = { data: j, i: 0 }; closeMenu(); step(); }])]);
    },
    get route() { return route; },
    setWaypoint(p) { waypoint = p; routeTimer = 0; if (!p) { route = []; arrows.count = 0; beam.visible = false; } },
    get waypoint() { return waypoint; },
    get job() { return job; }, get ringing() { return ringing > 0; }, get route() { return route; },
    target: () => job && job.data.steps[job.i].length > 1 ? job.data.steps[job.i] : null,
    callBoss() { if (s.family !== 'sim') return invite(); if (job) { closeMenu(); return say(`Você já está no serviço: ${job.data.title}`, 2); } offer = null; answer(); },
    cancel() { if (job) finish(false, `${BOSS}: "Depois a gente conversa."`); },
    fail() { if (job) finish(false, 'Serviço da Família perdido'); },
    update(dt, pos, t) {
      if (!job) {
        if (waypoint) {
          if (Math.hypot(pos.x - waypoint.x, pos.z - waypoint.z) < 8) { say(`Você chegou: ${waypoint.label}`, 2); waypoint = null; route = []; arrows.count = 0; beam.visible = false; }
          else {
            if ((routeTimer -= dt) <= 0) { routeTimer = 0.5; route = path(pos, waypoint); }
            beam.visible = true; beam.position.set(waypoint.x, 20, waypoint.z); drawArrows(t);
          }
        } else { route = []; arrows.count = 0; beam.visible = false; }
        if (ringing > 0) { ringing -= dt; if (Math.floor(ringing * 2) % 4 === 0 && Math.floor((ringing + dt) * 2) % 4 !== 0) beep(1250); if (ringing <= 0) { next = 120; offer = null; } }
        else if (s.family !== 'nao' && api.free() && (next -= dt) <= 0) { ringing = 20; offer = null; beep(1250); }
        return ringing > 0 ? `📱 ${BOSS} está ligando · aperte P para atender` : '';
      }
      const st = job.data.steps[job.i];
      let done = false;
      if (st.length === 1) done = api.wanted() === 0;
      else if (job.group) done = job.group.every((f) => f.dead);
      else if (st[4] === 'aviao') done = (api.landed() && Math.hypot(pos.x - st[1], pos.z - st[2]) < 110) || api.byPilot(st[1], st[2]);   // vale também voando com o piloto
      else done = Math.hypot(pos.x - st[1], pos.z - st[2]) < 6;
      if (done) {
        beep(700);
        if (++job.i >= job.data.steps.length) { finish(true); return ''; }
        step();
      }
      const now = job.data.steps[job.i];
      if (now.length > 1) {
        if ((routeTimer -= dt) <= 0) { routeTimer = 0.5; route = path(pos, { x: now[1], z: now[2] }); }
        drawArrows(t);
      } else { route = []; arrows.count = 0; }
      return `📱 ${job.data.title}: ${now[0]}${now.length > 1 ? ` · ${Math.round(Math.hypot(pos.x - now[1], pos.z - now[2]))} m` : ''}`;
    },
    data: () => ({ ...s }),
    restore(d = {}) {
      Object.assign(s, { outfit: d.outfit || 0, outfits: d.outfits || [0], fleet: d.fleet || [], jet: !!d.jet, done: d.done || 0, perk: d.perk || 0, family: d.family || (d.done ? 'sim' : null) });
      waypoint = null;
      job = null; ringing = 0; next = 45; beam.visible = false; arrows.count = 0; route = [];
      api.outfit(OUTFITS[s.outfit]);
    },
  };
}
