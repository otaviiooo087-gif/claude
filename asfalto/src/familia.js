// A casa da Família: o salão da mesa, os capos, a segurança e as reuniões que decidem o rumo (fictício).
import { Vehicle } from './actors.js';
import { makePerson, walk } from './actors.js';
import { REGIONS } from './crime.js';

export const HOUSE = [560, -80];
const CAPOS = ['Tio Salvatore', 'Dona Carmela', 'Nino, o contador', 'Bruno do Porto', 'Zeca da Favela'];
export const RIVALS = ['Os Corvos', 'O Sindicato', 'Os Ferraz', 'Os Vidal'];
export function createFamily({ scene, player, crime, say, showMenu, closeMenu, save, money, pay }) {
  const [x, z] = HOUSE;
  const person = (px, pz, h, look, shirt = '#111216') => {
    const g = makePerson(shirt, '#15161a'); g.userData.look = look;
    g.position.set(px, 0.2, pz); g.rotation.y = h; walk(g, 0); scene.add(g); return g;
  };
  // capos em volta da mesa e segurança no portão
  [[-4, -1.9, 0], [0, -1.9, 0], [4, -1.9, 0], [-2, 1.9, Math.PI], [2, 1.9, Math.PI]].forEach(([dx, dz, h], i) => person(x + dx, z - 1 + dz, h, ['M05', 'M12', 'M07', 'M08', 'M05'][i], ['#1d1f26', '#5a1a24', '#2b2f36', '#111216', '#3a2a1a'][i]));
  for (const [px, pz] of [[x - 4, z + 11], [x + 4, z + 11], [x - 17, z + 12], [x + 17, z + 12]]) person(px, pz, 0, 'M08').position.y = 0;

  const s = () => crime.state;
  let waiting = 0;
  const open = () => showMenu(['Mesa da Família Montenegro', [
    ['Reunião: decidir a cidade', () => setTimeout(chooseCity)],
    ['Reunião: guerra ou trégua', () => setTimeout(chooseRival)],
    ['Jantar da Família — R$ 2000', () => {
      if (money() < 2000) return say('Dinheiro insuficiente', 1.5);
      pay(-2000); crime.state.hp = 100; crime.gain(80); closeMenu(); say('Jantar na casa da Família: moral alta (+80 de respeito)', 3); save();
    }],
  ]]);
  function chooseCity() {
    if (waiting > 0) return say(`A mesa já decidiu. Nova reunião em ${Math.ceil(waiting)}s`, 2.5);
    showMenu(['Onde a Família vai investir?', REGIONS.map((r, i) => [`${r.name}${s().focus === i ? ' (atual)' : ''}`, () => { closeMenu(); vote(i); }])]);
  }
  function vote(i) {
    // quanto maior a patente, mais a mesa ouve o chefe
    const yes = CAPOS.filter(() => Math.random() < 0.45 + crime.rank() * 0.05);
    const no = CAPOS.filter((c) => !yes.includes(c)), passed = yes.length >= 3 || crime.rank() >= 10;
    if (passed) { s().focus = i; crime.gain(60); }
    waiting = 90;
    say(`${REGIONS[i].name}: ${yes.length} a favor, ${no.length} contra${no.length ? ` (${no[0]} não gostou)` : ''}. ${passed ? 'APROVADO: renda +50% nas áreas de lá' : 'Proposta recusada'}`, 5);
    save();
  }
  function chooseRival() {
    showMenu(['Com quem fazemos trégua?', [
      ...RIVALS.map((name, i) => [`${name}${s().truce === i ? ' (em trégua)' : ''} — R$ 15000`, () => {
        if (money() < 15000) return say('Dinheiro insuficiente', 1.5);
        pay(-15000); s().truce = i; closeMenu(); say(`${name} aceitaram a trégua: não atacam enquanto ela durar`, 3.5); save();
      }]),
      ['Guerra com todos (+200 de respeito)', () => { s().truce = -1; crime.gain(200); closeMenu(); say('A mesa votou: guerra. Cuidem das áreas.', 3.5); save(); }],
    ]]);
  }
  return {
    menu() {
      const p = player.mesh.position;
      return Math.abs(p.x - x) < 8 && Math.abs(p.z - (z - 1)) < 6 ? ['Mesa da Família', [['Sentar à mesa', () => setTimeout(open)]]] : null;
    },
    update(dt) { waiting = Math.max(0, waiting - dt); },
  };
}
