// Poderes por patente e o distrito do Império: hotel, revendas e aeroporto particular. Autoridades, cidades e nomes são inventados.
import * as THREE from 'three';
import { Vehicle } from './actors.js';
import { buildPlane, dressJet } from './avioes.js';
import { roads, gpsLink } from './world.js';
import { batch, block, sign } from './imoveis.js';
import { RANKS, BUSINESSES } from './crime.js';

export const DISTRICT_BUSINESSES = ['Hotel Atlântico', 'Revenda de Carros Montenegro', 'Hotel Imperador', 'Aeroporto Particular', 'Revenda de Jatinhos'];
const SPOTS = [1150, 1215, 1280, 1345, 1425];

export function buildDistrict(scene) {
  const b = batch(), glass = { roughness: 0.08, metalness: 0.7 };
  b.box(1270, 0.07, -190, 350, 0.1, 10, '#3b3e43'); roads.push({ x: 1095, z: -195, w: 350, d: 10 });
  gpsLink([[1010, -190], [1150, -190], [1280, -190], [1425, -190]]);
  const tower = (x, floors, color) => {
    const h = floors * 3.2;
    b.box(x, h / 2, -228, 34, h, 18, color);
    for (let f = 0; f < floors; f++) b.box(x, 2 + f * 3.2, -218.95, 31, 1.7, 0.1, '#5b86a8', glass);
    b.box(x, 1.4, -217, 8, 2.8, 4, '#20242b'); b.box(x, 3, -216.5, 10, 0.3, 5, '#c9a227');
    block(x - 17, -237, x + 17, -219);
  };
  tower(SPOTS[0], 9, '#e9e2d0'); tower(SPOTS[2], 13, '#cfd6dd');
  for (const [x, color] of [[SPOTS[1], '#1f4e79'], [SPOTS[4], '#2b2f36']]) {
    b.box(x, 4, -240, 36, 8, 14, '#d9dee3'); b.box(x, 7.4, -232.9, 36, 1.2, 0.2, color);
    b.box(x, 3, -232.95, 32, 5, 0.1, '#7fa6bd', { transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0.6 });
    b.box(x, 0.05, -213, 40, 0.06, 26, '#6d7178'); block(x - 18, -247, x + 18, -233);
  }
  // aeroporto particular: pátio, hangar e torre
  b.box(SPOTS[3], 0.06, -245, 66, 0.08, 90, '#4a4e55'); b.box(SPOTS[3], 0.12, -245, 0.8, 0.02, 80, '#f2c230');
  b.box(SPOTS[3] - 24, 4, -268, 14, 8, 16, '#a9b1ba'); block(SPOTS[3] - 31, -276, SPOTS[3] - 17, -260);
  b.box(SPOTS[3] + 26, 8, -262, 3, 16, 3, '#e4e8ec'); b.box(SPOTS[3] + 26, 17, -262, 6, 2.4, 6, '#5b86a8', glass); block(SPOTS[3] + 24, -264, SPOTS[3] + 28, -260);
  scene.add(b.into(new THREE.Group()));
  DISTRICT_BUSINESSES.forEach((name, i) => { const s = sign(name.toUpperCase(), 'compre na placa da calçada'); s.scale.set(9, 2.5, 1); s.position.set(SPOTS[i], 6.5, -199); scene.add(s); });
  const jets = [];
  for (const [x, z] of [[SPOTS[3], -250], [SPOTS[4] - 8, -212], [SPOTS[4] + 12, -212]]) {
    const m = buildPlane('jato'); m.userData.inside.visible = false; dressJet(m); m.position.set(x, 0, z); scene.add(m); jets.push(m);
    block(x - 4, z - 7, x + 4, z + 7);
  }
  // carros em exposição na revenda
  return (parked) => [['colosso', -12], ['imperial', -4], ['conceito', 4], ['colosso', 12]].forEach(([style, dx]) => parked.push(new Vehicle(scene, 'car', SPOTS[1] + dx, -214, 0, '#0b0c0e', style)));
}

const POWERS = [
  { id: 'police', rank: 4, price: 60000, put: 'Colocar um chefe de polícia da Família', off: 'Tirar o chefe de polícia da Família', gain: 'Suborno 60% mais barato e a procura esfria sozinha' },
  { id: 'mayor', rank: 5, price: 150000, put: 'Eleger um prefeito aliado', off: 'Tirar o prefeito aliado do cargo', gain: 'R$ 2.500 a cada 30s de contratos' },
  { id: 'president', rank: 9, price: 600000, put: 'Eleger o presidente da República do Cruzeiro', off: 'Derrubar o presidente', gain: 'R$ 12.000 a cada 30s e a polícia nunca passa de 1 estrela' },
];
const RIVAL_BOSSES = ['Nego Vito, do cais', 'Barão da Aparecida', 'Capitão Morais', 'El Turco, da fronteira'];
const ENEMIES = ['Delegado Torres', 'Promotora Valadão', 'Vereador Pacheco', 'Secretário Brandão'];
export const HIT_RANK = 5, SILENCE_RANK = 7;

export function createPowers({ say, showMenu, closeMenu, api }) {
  const s = { police: false, mayor: false, president: false };
  let income = 0, cool = 0;
  const lock = (rank) => (api.rank() < rank ? `🔒 ${RANKS[rank].name} · ` : '');
  function toggle(p) {
    if (api.rank() < p.rank) return say(`Poder de ${RANKS[p.rank].name}`, 2.5);
    if (s[p.id]) { s[p.id] = false; api.gain(150); closeMenu(); say(`${p.off}: feito. A mesa gostou da mão firme (+150 de respeito)`, 3.5); return api.save(); }
    if (api.money() < p.price) return say('Dinheiro insuficiente', 1.5);
    api.pay(-p.price); s[p.id] = true; closeMenu(); api.party(); say(`${p.put}: feito. ${p.gain}`, 5); api.save();
  }
  function order(rank, names, title, done, failed) {
    if (api.rank() < rank) return say(`Ordem de ${RANKS[rank].name}`, 2.5);
    showMenu([title, names.map((name) => [name, () => {
      if (!api.send(45, () => (Math.random() < 0.8 ? done(name) : failed(name)))) return say('Nenhum capanga livre', 2);
      closeMenu(); say(`Capanga: "Pode deixar, chefe. ${name} é comigo."`, 3);
    }])]);
  }
  return {
    state: s,
    open() {
      showMenu(['Poderes da patente', [
        ...POWERS.map((p) => [s[p.id] ? `${p.off} ✓` : `${lock(p.rank)}${p.put} — R$ ${p.price.toLocaleString('pt-BR')}`, () => toggle(p)]),
        [`${lock(HIT_RANK)}Mandar capangas atrás de um chefe rival`, () => setTimeout(() => order(HIT_RANK, RIVAL_BOSSES, 'Qual chefe rival?',
          (name) => { api.gain(500); api.dirty(30000); say(`${name} saiu do jogo. +R$ 30000 sujo, +500 de respeito`, 4); api.save(); },
          (name) => { api.lose(); api.war(); say(`Capanga: "Deu ruim com ${name}, chefe." Eles vão revidar`, 4); }))],
        [`${lock(SILENCE_RANK)}Mandar capangas calar uma autoridade inimiga`, () => setTimeout(() => order(SILENCE_RANK, ENEMIES, 'Quem está atrapalhando?',
          (name) => { api.clearWanted(); api.gain(400); say(`${name} não incomoda mais. Sua ficha sumiu (+400 de respeito)`, 4); api.save(); },
          (name) => { api.addWanted(3); say(`${name} escapou e botou a polícia atrás de você!`, 4); }))],
      ]]);
    },
    update(dt) {
      if (s.police && api.wanted() > 0) { if ((cool += dt) > 15) { cool = 0; api.wantedSet(api.wanted() - 1); } } else cool = 0;
      if (s.president && api.wanted() > 1) api.wantedSet(1);
      if ((income += dt) < 30) return;
      income = 0;
      const pay = (s.mayor ? 2500 : 0) + (s.president ? 12000 : 0);
      if (pay) api.pay(pay);
    },
    owns: (name) => api.owned(BUSINESSES.findIndex((b) => b.name === name)),
    data: () => ({ ...s }),
    restore(d = {}) { s.police = !!d.police; s.mayor = !!d.mayor; s.president = !!d.president; income = 0; },
  };
}
