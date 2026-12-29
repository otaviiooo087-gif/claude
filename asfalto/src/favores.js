// Reuniões marcadas com chefes de outras organizações: o chefe recebe o protagonista, concede um favor e depois cobra (fictício).
import { makePerson, walk, Vehicle } from './actors.js';

// cada chefe: onde recebe, o favor que só ele faz e o serviço que cobra em troca
const DONS = [
  { name: 'Seu Armando', from: 'São Paulo', look: 'M05', at: [3105, -40], favor: 'money',
    job: { title: 'Cobrança do Armando', call: '', steps: [['Acerte as contas do devedor do Armando', 3330, -40, 5]], dirty: 6000, respect: 350 } },
  { name: 'Marquinho da Lapa', from: 'Rio de Janeiro', look: 'M07', at: [-37, -52], favor: 'men',
    job: { title: 'Favor do Marquinho', call: '', steps: [['Tire os invasores da área do Marquinho', -190, -150, 6]], dirty: 7000, respect: 400 } },
  { name: 'Tião Mineiro', from: 'Minas Gerais', look: 'M12', at: [820, -40], favor: 'police',
    job: { title: 'Encomenda do Tião', call: '', steps: [['Busque a encomenda no porto', -262, 40], ['Entregue ao Tião', 820, -40]], dirty: 8000, respect: 420 } },
  { name: 'Dona Iara', from: 'Pará', look: 'M08', at: [3175, 340], favor: 'weapons',
    job: { title: 'Carga da Dona Iara', call: '', steps: [['Pegue a carga no cais', 3240, 360], ['Entregue na sede de São Paulo', 3062, -40]], dirty: 9000, respect: 450 } },
  { name: 'Coronel Severo', from: 'Pernambuco', look: 'M12', at: [60, -165], favor: 'peace',
    job: { title: 'Desafeto do Coronel', call: '', steps: [['Resolva o desafeto do Coronel no Mercadão', 3720, 105, 8]], dirty: 14000, respect: 600 } },
];
const FAVORS = {
  money: { label: 'Pedir dinheiro emprestado (R$ 20.000)', reply: 'Tá na mão. Mas favor se paga, e eu não esqueço.' },
  men: { label: 'Pedir homens e coletes', reply: 'Leva meus meninos. Cuida deles.' },
  police: { label: 'Pedir para sumir com a ficha na polícia', reply: 'Deixa comigo, sô. Ninguém viu nada.' },
  weapons: { label: 'Pedir armas melhores para os capangas', reply: 'Chegou mercadoria boa no porto. É sua.' },
  peace: { label: 'Pedir proteção: trégua nas suas áreas', reply: 'Palavra dada. Ninguém mexe no que é seu por um tempo.' },
};
export const FAVOR_RANK = 2;

export function createFavors({ scene, player, say, showMenu, closeMenu, api }) {
  let meet = null, debt = -1;                        // debt: chefe que ainda não foi pago
  const scenery = [];
  function clear() {
    for (const o of scenery.splice(0)) scene.remove(o.mesh || o);
    meet = null;
  }
  function stage(i) {
    clear();
    const d = DONS[i], [x, z] = d.at;
    const person = (px, pz, h, look, shirt) => { const g = makePerson(shirt, '#15161a'); g.userData.look = look; g.position.set(px, 0, pz); g.rotation.y = h; walk(g, 0); scene.add(g); scenery.push(g); };
    person(x, z, 0, d.look, '#e8e2d0');
    for (const [dx, dz] of [[-2.4, -1], [2.4, -1], [-4, 2.5], [4, 2.5]]) person(x + dx, z + dz, 0, dx < 0 ? 'M08' : 'M05', '#0e0f12');
    for (const dx of [-6.5, 6.5]) { const c = new Vehicle(scene, 'car', x + dx, z - 4, 0, '#0b0c0e', dx < 0 ? 'imperial' : 'colosso'); if (c.rider) c.rider.visible = true; scenery.push(c); }
    meet = { i, x, z };
    api.route(x, z + 2, `Reunião com ${d.name}`);
    say(`${d.name} vai te receber. Siga a rota ou chame o motorista`, 4);
  }
  function grant(i) {
    const d = DONS[i], favor = FAVORS[d.favor];
    if (d.favor === 'money') api.pay(20000);
    if (d.favor === 'men') api.men();
    if (d.favor === 'police') api.clearWanted();
    if (d.favor === 'weapons' && !api.weapons()) return say('Seus capangas já têm o melhor armamento', 2.5);
    if (d.favor === 'peace') api.peace(900);
    debt = i; closeMenu(); clear(); api.route(null);
    say(`${d.name}: "${favor.reply}"`, 5); api.save();
  }
  return {
    // menu do celular: com quem marcar
    open() {
      if (api.rank() < FAVOR_RANK) return say(`Os chefes só recebem ${api.rankName(FAVOR_RANK)} ou mais`, 3);
      if (debt >= 0) {
        const d = DONS[debt];
        return showMenu([`Você deve um favor a ${d.name}`, [[`Pagar o favor: ${d.job.title} (R$ ${d.job.dirty} sujo)`, () => {
          closeMenu();
          if (api.start(d.job, () => { debt = -1; api.save(); })) say(`${d.name}: "Agora é a sua vez."`, 3);
          else say('Termine o serviço atual primeiro', 2);
        }]]]);
      }
      showMenu(['Marcar reunião com um chefe', DONS.map((d, i) => [`${d.name} · ${d.from}`, () => { closeMenu(); stage(i); }])]);
    },
    menu() {
      const p = player.mesh.position;
      if (!meet || Math.hypot(p.x - meet.x, p.z - meet.z) > 5) return null;
      const d = DONS[meet.i];
      return [`${d.name}: "Senta aí. O que te traz aqui?"`, [[FAVORS[d.favor].label, () => grant(meet.i)], ['Só vim prestar respeito', () => { closeMenu(); api.gain(60); clear(); api.route(null); say(`${d.name} gostou da consideração (+60 de respeito)`, 3.5); api.save(); }]]];
    },
    get meeting() { return meet; },
    data: () => ({ debt }),
    restore(d = {}) { clear(); debt = Number.isInteger(d.debt) && DONS[d.debt] ? d.debt : -1; },
  };
}
