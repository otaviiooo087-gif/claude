// Residências da patente: um condomínio fechado para cada faixa de cargo, com segurança, garagem e heliponto (fictício).
import * as THREE from 'three';
import { makePerson, walk, Vehicle } from './actors.js';
import { buildHeli } from './helicoptero.js';
import { roads, gpsLink } from './world.js';
import { batch, block, sign } from './imoveis.js';

const STREET = -190, ROAD_X = 650, Z0 = -284, Z1 = -198;     // rua das residências e fundos / frente dos muros
export const KEEPOUT = [[396, 1104, -290, -180], [641, 659, -190, -46], [1090, 1470, -295, -183]];   // sem mato nem casas soltas
const base = { z: -255, face: 1, price: 0, rent: 0, bills: 0, floor: '#d8cdb8' };
// rank: patente que libera. cars: o que fica na garagem. pad: tem heliponto.
export const ESTATES = [
  { ...base, id: 'IMV-101', rank: 1, name: 'Sobrado do Chefe de Bairro', x: 440, w: 11, d: 9, lot: [404, 476], wall: '#d9c27a', roof: '#9a4a32', guards: 3,
    cars: [['moto', 'sedan', '#0d0e10']] },
  { ...base, id: 'IMV-102', rank: 2, name: 'Casa do Chefe de Cidade', x: 528, w: 15, d: 11, mansion: true, lot: [486, 576], wall: '#e9d9bd', roof: '#7a3b2a', guards: 6,
    cars: [['car', 'colosso']] },
  { ...base, id: 'IMV-103', rank: 4, name: 'Mansão do Chefe de Estado', x: 645, w: 19, d: 13, mansion: true, pool: true, pad: true, lot: [586, 704], wall: '#f1eee6', roof: '#3b3f45', guards: 9,
    cars: [['car', 'colosso'], ['car', 'imperial']] },
  { ...base, id: 'IMV-104', rank: 6, name: 'Mansão do Chefe de Países', x: 862, w: 21, d: 14, mansion: true, pool: true, pad: true, lot: [798, 926], wall: '#dfe3e6', roof: '#22262b', guards: 12,
    cars: [['car', 'colosso'], ['car', 'colosso'], ['car', 'imperial'], ['car', 'conceito', '#8a0f1a']] },
  { ...base, id: 'IMV-105', rank: 10, name: 'Palácio do Don Mundial', x: 1010, w: 27, d: 16, mansion: true, pool: true, pad: true, lot: [936, 1096], wall: '#f7f2e4', roof: '#8a6a1f', guards: 18,
    cars: [['car', 'imperial'], ['car', 'imperial'], ['car', 'colosso'], ['car', 'colosso'], ['car', 'conceito', '#0b0c0e']] },
];
export const estateFor = (rank) => ESTATES.filter((e) => e.rank <= rank).at(-1) || null;
export const padOf = (e) => [e.x - e.w / 2 - 14, -240];

const GREETINGS = ['Segurança: "Boa noite, chefe. Tudo tranquilo no perímetro."', 'Segurança: "Coé, patrão! Ninguém passa sem o meu aval."',
  'Segurança: "Ô meu, hoje tá suave, pode descansar."', 'Segurança: "Carro abastecido e helicóptero no jeito, é só falar."', 'Segurança: "A Família manda um abraço, chefe."'];
export function createEstates({ scene, parked, say }) {
  let hush = 0;
  const b = batch();
  const lay = (x, z, w, d) => { b.box(x, 0.07, z, w, 0.1, d, '#3b3e43'); roads.push({ x: x - w / 2, z: z - d / 2, w, d }); };
  lay(ROAD_X, (-40 + STREET) / 2, 10, -40 - STREET);
  lay((ESTATES[0].lot[0] + ESTATES.at(-1).lot[1]) / 2, STREET, ESTATES.at(-1).lot[1] - ESTATES[0].lot[0], 10);
  gpsLink([[ROAD_X, -40], [ROAD_X, STREET], ...ESTATES.map((e) => [e.x, STREET]).filter(([x]) => x > ROAD_X)]);
  gpsLink([[ROAD_X, STREET], ...ESTATES.map((e) => [e.x, STREET]).filter(([x]) => x < ROAD_X).reverse()]);
  const places = ESTATES.map((e) => {
    const [x0, x1] = e.lot, gate = e.x;
    const wall = (cx, cz, w, d) => { b.box(cx, 1.6, cz, w, 3.2, d, '#d8d2c4'); b.box(cx, 3.3, cz, w + 0.1, 0.2, d + 0.1, '#34383d'); block(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2); };
    wall((x0 + gate - 6) / 2, Z1, gate - 6 - x0, 0.5); wall((gate + 6 + x1) / 2, Z1, x1 - gate - 6, 0.5);
    wall((x0 + x1) / 2, Z0, x1 - x0, 0.5); wall(x0, (Z0 + Z1) / 2, 0.5, Z1 - Z0); wall(x1, (Z0 + Z1) / 2, 0.5, Z1 - Z0);
    for (const s of [-6, 6]) b.box(gate + s, 2.2, Z1, 1.1, 4.4, 1.1, '#34383d');
    // guarita, jardim e caminho até a porta
    b.box(gate - 9, 1.5, Z1 - 3, 3.2, 3, 3, '#f1eee6'); b.box(gate - 9, 3.1, Z1 - 3, 3.8, 0.22, 3.6, '#34383d'); block(gate - 10.6, Z1 - 4.5, gate - 7.4, Z1 - 1.5);
    b.box((x0 + x1) / 2, 0.03, (Z0 + Z1) / 2, x1 - x0 - 1, 0.05, Z1 - Z0 - 1, '#5f8f45');
    b.box(gate, 0.06, (Z1 + e.z + e.d / 2) / 2, 8, 0.08, Z1 - e.z - e.d / 2, '#b9b4aa');
    if (e.pad) {
      const [px, pz] = padOf(e);
      b.box(px, 0.09, pz, 12, 0.1, 12, '#4a4e55'); b.box(px, 0.16, pz, 0.8, 0.02, 6, '#f2c230');
      for (const s of [-2, 2]) b.box(px + s, 0.16, pz, 0.8, 0.02, 6, '#f2c230');
      b.box(px, 0.16, pz, 3.2, 0.02, 0.8, '#f2c230');
    }
    const plate = sign(e.name.toUpperCase(), 'condomínio fechado · segurança 24 h'); plate.scale.set(8, 2.2, 1); plate.position.set(gate, 6, Z1); scene.add(plate);
    return { e, guards: null, cars: null, extra: null };
  });
  scene.add(b.into(new THREE.Group()));
  // segurança só existe perto: no portão, do lado de fora dos muros e nas esquinas
  function guard(e) {
    const [x0, x1] = e.lot, spots = [[e.x - 5, Z1 + 1.6, 0], [e.x + 5, Z1 + 1.6, 0], [e.x, Z1 - 12, 0], [x0 + 2, Z1 + 1.6, 0], [x1 - 2, Z1 + 1.6, 0]];
    for (let x = x0 + 16; x < x1 - 8; x += 16) if (Math.abs(x - e.x) > 9) spots.push([x, Z1 + 1.6, 0]);
    for (const x of [x0 - 1.6, x1 + 1.6]) for (const z of [Z1 - 8, (Z0 + Z1) / 2, Z0 + 8]) spots.push([x, z, x < e.x ? -Math.PI / 2 : Math.PI / 2]);
    return spots.slice(0, e.guards).map(([x, z, h], i) => {
      const g = makePerson('#0e0f12', '#15161a'); g.userData.look = i % 2 ? 'M08' : 'M05';
      g.position.set(x, 0, z); g.rotation.y = h; walk(g, 0); scene.add(g); return g;
    });
  }
  return {
    // quem mora: carros na garagem e, no palácio, um segundo helicóptero parado
    furnish(e) {
      const place = places.find((q) => q.e === e);
      if (!place || place.cars) return;
      place.cars = e.cars.map(([kind, style, color = '#0b0c0e'], i) => {
        const c = new Vehicle(scene, kind, e.x + (i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 4.2), -222, 0, color, style);
        parked.push(c); return c;
      });
      if (e.rank >= 10) { const h = buildHeli(); h.g.userData.inside.visible = false; h.g.position.set(e.x + e.w / 2 + 16, 0, -222); scene.add(h.g); place.extra = h.g; }
    },
    update(pos, dt = 0) {
      hush -= dt;
      for (const place of places) {
        // quem passa perto de um segurança é cumprimentado
        if (hush <= 0 && place.guards?.some((g) => Math.hypot(pos.x - g.position.x, pos.z - g.position.z) < 3.5)) { hush = 25; say(GREETINGS[Math.floor(Math.random() * GREETINGS.length)], 3); }
        const near = Math.hypot(pos.x - place.e.x, pos.z - place.e.z) < 190;
        if (near && !place.guards) place.guards = guard(place.e);
        if (!near && place.guards) { for (const g of place.guards) scene.remove(g); place.guards = null; }
      }
    },
  };
}
