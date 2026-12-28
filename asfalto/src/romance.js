// Romance: personagens adultas, com vontade própria. Nada explícito.
import * as THREE from 'three';
import { makePerson } from './actors.js';

export const GIRLS = [
  { name: 'Camila', age: 27, job: 'professora de surfe', x: -60, z: 122, shirt: '#e63946', skin: '#c68863' },
  { name: 'Jéssica', age: 25, job: 'DJ na Lapinha', x: -55, z: -14, shirt: '#111111', skin: '#8d5524' },
  { name: 'Larissa', age: 29, job: 'arquiteta', x: 3048, z: 33, shirt: '#f1faee', skin: '#e0ac69' },
  { name: 'Bia', age: 24, job: 'tatuadora', x: 3312, z: -31, shirt: '#7b2cbf', skin: '#c68863' },
  { name: 'Renata', age: 31, job: 'dona de estúdio de dança', x: -200, z: -131, shirt: '#ff7b00', skin: '#5c3a21' },
];
const DATES = [
  { place: 'na orla do Rio', x: 40, z: 119 }, { place: 'na praça dos arcos', x: -20, z: -16 },
  { place: 'no museu suspenso', x: 3062, z: 6 }, { place: 'no bairro oriental', x: 3325, z: -30 },
];

export function createRomance({ scene, player, api, say, beep, showMenu, closeMenu }) {
  let book = GIRLS.map(() => ({ liking: 0, number: false, dates: 0 }));
  let date = null;   // { girl, x, z, place }
  const girls = GIRLS.map((g) => {
    const mesh = makePerson(g.shirt, '#26304a', g.skin, { female: true });
    mesh.position.set(g.x, 0, g.z); scene.add(mesh);
    return mesh;
  });
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 20, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ff5d8f', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  marker.visible = false; scene.add(marker);

  const status = (i) => (book[i].dates >= 2 ? 'namorada' : book[i].number ? 'contato' : book[i].liking >= 2 ? 'gostando do papo' : 'conhecida');
  const nearGirl = () => girls.findIndex((m) => m.position.distanceTo(player.mesh.position) < 3);

  function talk(i, text, delta) {
    book[i].liking = Math.max(0, book[i].liking + delta);
    say(`${GIRLS[i].name}: “${text}”`, 2.5); api.save();
  }
  function goHome(i) {
    closeMenu();
    const veil = document.getElementById('veil');
    veil.textContent = `Você e ${GIRLS[i].name} foram para casa…`;
    veil.classList.add('on');
    setTimeout(() => { veil.classList.remove('on'); endDate(); api.heal(); }, 2600);
  }
  function endDate() {
    if (date) girls[date.girl].position.set(GIRLS[date.girl].x, 0, GIRLS[date.girl].z);
    date = null; marker.visible = false;
  }

  function menu() {
    const i = nearGirl();
    if (i < 0 || player.car) return null;
    const g = GIRLS[i], b = book[i], title = `${g.name}, ${g.age} anos · ${g.job} (${status(i)})`;
    if (date?.girl === i) {
      return [title, [
        ['Jantar juntos — R$ 80', () => {
          if (api.money() < 80) return say('Dinheiro insuficiente', 1.5);
          api.pay(-80); b.dates++; b.liking += 2; beep(900);
          say(b.dates === 2 ? `Você e ${g.name} estão namorando!` : `${g.name}: “Adorei a noite.”`, 3);
          closeMenu(); endDate(); api.save();
        }],
        ...(b.dates >= 1 ? [['Chamar para casa', () => { b.dates++; b.liking++; goHome(i); api.save(); }]] : []),
        ['Encerrar o encontro', () => { closeMenu(); endDate(); }],
      ]];
    }
    return [title, [
      ['Puxar conversa', () => talk(i, ['Você não é daqui, né?', 'Gostei do seu jeito.', 'Me conta mais.', 'Essa cidade não para.'][Math.floor(Math.random() * 4)], 1)],
      ['Elogiar o trabalho dela', () => talk(i, b.liking < 3 ? 'Obrigada! Pouca gente repara.' : 'Para, assim eu fico sem graça.', 1)],
      ['Contar vantagem', () => talk(i, 'Ih, menos, vai.', -1)],
      ...(b.number ? [] : [['Pedir o número', () => {
        if (b.liking < 2) return talk(i, 'Calma, a gente mal se conhece.', 0);
        b.number = true; beep(1000); talk(i, 'Anota aí. Me liga!', 0);
      }]]),
    ]];
  }

  // celular: lista de contatos
  const hearts = (i) => '♥'.repeat(Math.min(5, Math.ceil(book[i].liking / 2))) || '·';
  function people() {
    const met = GIRLS.map((g, i) => i).filter((i) => book[i].liking > 0 || book[i].number);
    showMenu([met.length ? 'Relacionamentos' : 'Você ainda não conheceu ninguém (procure na orla e nos bairros)',
      met.map((i) => [`${status(i) === 'namorada' ? '❤ NAMORADA · ' : ''}${GIRLS[i].name}, ${GIRLS[i].age} · ${status(i)} ${hearts(i)} · ${book[i].dates} encontro(s)`, () => say(`${GIRLS[i].name}: ${GIRLS[i].job}${book[i].number ? ' · tem seu número' : ''}`, 3)])]);
  }
  const tracking = () => (date ? `Encontrar ${GIRLS[date.girl].name} ${date.place}` : '');
  function phone(extra = []) {
    const list = GIRLS.map((g, i) => i).filter((i) => book[i].number);
    showMenu([list.length ? 'Celular · contatos' : 'Celular · nenhum contato ainda', [...list.map((i) => [`Chamar ${GIRLS[i].name} para sair (${status(i)})`, () => {
      closeMenu();
      if (date) return say(`Você já marcou ${date.place}`, 2);
      if (book[i].liking < 4 && Math.random() < 0.4) return say(`${GIRLS[i].name}: “Hoje não dá, outro dia.”`, 2.5);
      const spot = DATES[Math.floor(Math.random() * DATES.length)];
      date = { girl: i, ...spot };
      girls[i].position.set(spot.x, 0, spot.z); marker.position.set(spot.x, 10, spot.z); marker.visible = true;
      say(`${GIRLS[i].name}: “Te espero ${spot.place}.”`, 3);
    }]), ...extra]]);
  }

  function update(pos) {
    for (const m of girls) {
      m.visible = m.position.distanceTo(pos) < 160;
      if (m.position.distanceTo(pos) < 8) m.rotation.y = Math.atan2(pos.x - m.position.x, pos.z - m.position.z);
    }
  }
  return {
    menu, phone, update, girls,
    date: () => date,
    people, status: tracking,
    data: () => book,
    restore(d) { endDate(); book = GIRLS.map((_, i) => ({ liking: 0, number: false, dates: 0, ...d?.[i] })); },
  };
}
