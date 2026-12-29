// Reunião de chefes: os donos de cada região vêm à casa da Família, com carros pretos e segurança em cada esquina (fictício).
import { makePerson, walk, Vehicle } from './actors.js';
import { HOUSE } from './familia.js';

const BOSSES = [
  { name: 'Seu Armando', from: 'São Paulo', look: 'M05', shirt: '#1d1f26', line: 'Ô meu, seguinte: a Paulista tá um trânsito, mas o dinheiro não pode parar, tá ligado? Bora fechar esse negócio.' },
  { name: 'Marquinho da Lapa', from: 'Rio de Janeiro', look: 'M07', shirt: '#5a1a24', line: 'Coé, parceiro! No Rio é papo reto: quem chega junto leva, quem vacila roda. Fechou?' },
  { name: 'Tião Mineiro', from: 'Minas Gerais', look: 'M12', shirt: '#3a2a1a', line: 'Uai, sô, eu vim quietinho, comi meu pão de queijo... mas esse trem de dividir área tem que ser bem explicadim.' },
  { name: 'Dona Iara', from: 'Pará', look: 'M08', shirt: '#14302a', line: 'Égua, mano! O porto do Norte é meu. Pode entrar mercadoria, mas sem pavulagem comigo, tá?' },
  { name: 'Bagual', from: 'Rio Grande do Sul', look: 'M05', shirt: '#2b2f36', line: 'Bah, tchê! Trago a fronteira inteira na mão. Se for pra guerra, que seja bem feita, barbaridade.' },
  { name: 'Coronel Severo', from: 'Pernambuco', look: 'M12', shirt: '#e8e2d0', line: 'Oxe, visse? No meu Nordeste palavra dada é lei. Arretado é quem cumpre o que promete.' },
];
export const SUMMIT_RANK = 3;
export function createSummit({ scene, player, say, showMenu, closeMenu, api }) {
  const [x, z] = HOUSE, people = [], cars = [];
  let active = null, rest = 0;
  const person = (px, pz, h, look, shirt, y = 0) => { const g = makePerson(shirt, '#15161a'); g.userData.look = look; g.position.set(px, y, pz); g.rotation.y = h; walk(g, 0); scene.add(g); people.push(g); return g; };
  function start() {
    // os chefes em volta da mesa
    const seats = [[-7.5, -1, Math.PI / 2], [7.5, -1, -Math.PI / 2], [-6.5, 3.2, 2.4], [6.5, 3.2, -2.4], [-6.5, -5, 0.8], [6.5, -5, -0.8]];
    BOSSES.forEach((b, i) => person(x + seats[i][0], z + seats[i][1], seats[i][2], b.look, b.shirt, 0.2));
    // segurança armada no perímetro e nas esquinas
    const ring = [[-24, -16], [0, -18], [24, -16], [-24, 2], [24, 2], [-24, 20], [-8, 24], [8, 24], [24, 20], [-44, 37], [44, 37], [-16, 37], [16, 37]];
    ring.forEach(([dx, dz], i) => person(x + dx, z + dz, Math.atan2(dx, dz), i % 2 ? 'M08' : 'M05', '#0e0f12'));
    // os carros de cada um
    for (let i = 0; i < 6; i++) { const c = new Vehicle(scene, 'car', x - 20 + i * 8, z + 28, 0, '#0b0c0e', ['imperial', 'colosso', 'andino'][i % 3]); if (c.rider) c.rider.visible = true; cars.push(c); }
    active = { step: 0, done: false, ambushAt: Math.random() < 0.35 ? 2 : -1 };
  }
  function end() {
    for (const g of people.splice(0)) scene.remove(g);
    for (const c of cars.splice(0)) scene.remove(c.mesh);
    active = null; rest = 120;
  }
  const ask = (title, options) => showMenu([title, options]);
  function talk() {
    if (active.step === active.ambushAt) {
      active.ambushAt = -1; closeMenu(); api.ambush(x, z + 36);
      return say('Segurança: "Chefe, os Vidal chegaram atirando no portão!"', 4);
    }
    const b = BOSSES[active.step];
    if (!b) return decide();
    ask(`${b.name} · ${b.from}: "${b.line}"`, [['Continuar', () => { active.step++; setTimeout(talk); }]]);
  }
  function decide() {
    const finish = (text) => { active.done = true; closeMenu(); say(text, 4.5); api.save(); };
    ask(`${api.title()}, a mesa espera a sua palavra.`, [
      ['Distribuir um serviço', () => { active.done = true; closeMenu(); setTimeout(api.job); }],
      ['Lavar o dinheiro pela mesa (fica 90%)', () => {
        const got = api.launderAll(0.9);
        if (!got) return say('Não há dinheiro sujo para lavar', 2);
        finish(`Os chefes dividiram o esquema: entrou R$ ${got} limpo`);
      }],
      ['Propor um pacto de paz — R$ 40000', () => {
        if (!api.pay(40000)) return say('Dinheiro insuficiente', 1.5);
        api.peace(600); finish('Pacto fechado: ninguém ataca suas áreas por 10 minutos');
      }],
      ['Bater na mesa: quem manda sou eu', () => { api.gain(400); api.war(); finish('A mesa engoliu seco (+400 de respeito)... e alguém já vai testar você'); }],
    ]);
  }
  return {
    get active() { return !!active; },
    get guards() { return people.length; },
    convene() {
      if (api.rank() < SUMMIT_RANK) return say(`Reunião de chefes é para ${api.rankName(SUMMIT_RANK)} ou mais`, 3);
      if (active) return api.route(x, z - 1);
      if (rest > 0) return say(`Os chefes acabaram de sair. Aguarde ${Math.ceil(rest)}s`, 2.5);
      start(); api.route(x, z - 1);
      say('Os chefes estão a caminho da Casa da Família. Vá presidir a mesa.', 4);
    },
    menu() {
      const p = player.mesh.position;
      if (!active || active.done || Math.abs(p.x - x) > 8 || Math.abs(p.z - (z - 1)) > 6) return null;
      return ['Reunião de chefes', [[active.step ? 'Retomar a reunião' : 'Abrir a reunião', () => setTimeout(talk)]]];
    },
    update(dt, pos) {
      rest = Math.max(0, rest - dt);
      if (active?.done && Math.hypot(pos.x - x, pos.z - z) > 100) end();
    },
  };
}
