// Carros com modelo 3D de verdade.
// Falcão GT: "Car Concept", (c) 2024 Darmstadt Graphics Group GmbH, modelo e texturas de Eric Chadwick, CC BY 4.0.
// Colosso e Imperador: modelos enviados pelo usuário (origem e licença não informadas).
// Todos foram simplificados e ficaram sem os emblemas originais.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import conceito from '../assets/conceito.glb';
import escalade from '../assets/escalade.glb';
import imperador from '../assets/imperador.glb';
import caca from '../assets/caca.glb';

// eye: olhos do motorista (só nos modelos que têm interior próprio)
export const CARS3D = {
  caca: { data: caca, scale: 19, turn: Math.PI, recolor: { '^': ['#0d0e12', 0.3, 0.75] } },                  // jato da Família (modelo enviado pelo usuário)
  conceito: { data: conceito },
  colosso: { data: escalade, scale: 0.578, eye: [0.47, 1.55, 0.2], body: /^car body/, smooth: 1.1,
    recolor: { '^interior$': ['#1d1e23', 0.7, 0.1], 'combined_texture': ['#2a2c30', 0.35, 0.8], '^EGraphics': ['#3a3d42', 0.3, 0.9] } },   // couro escuro e sem o brasão
  imperial: { data: imperador, eye: [0.42, 1.2, 0.15], body: /Artic_White|paint/,
    recolor: { 'leatherblue': ['#c8b293', 0.6, 0.05], 'leatherlight': ['#8a745a', 0.6, 0.05] } },   // couro caramelo no lugar do azul
};
const models = {};
function load({ data, scale = 1, smooth = 0.6, recolor = {} }) {
  // a página publicada bloqueia fetch(): as texturas entram como <img>
  const loader = new GLTFLoader().register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'texturas-por-img' }; });
  return loader.parseAsync(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer, '').then(({ scene }) => {
    // a caixa é medida só pelos vértices usados: sobraram pontos soltos da simplificação
    const box = new THREE.Box3(), v = new THREE.Vector3(), meshes = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const o of meshes) {
      const { index, attributes: { position } } = o.geometry;
      for (let i = 0; i < index.count; i++) box.expandByPoint(v.fromBufferAttribute(position, index.getX(i)).applyMatrix4(o.matrixWorld));
      if (!o.geometry.attributes.normal) o.geometry = toCreasedNormals(o.geometry, smooth);
      o.castShadow = o.receiveShadow = true;
      for (const [name, [color, roughness, metalness]] of Object.entries(recolor)) {
        if (new RegExp(name).test(o.material.name)) { Object.assign(o.material, { map: null, roughness, metalness }); o.material.color.set(color); }
      }
    }
    const mid = box.getCenter(new THREE.Vector3()), car = new THREE.Group();
    scene.position.set(-mid.x, -box.min.y, -mid.z);
    car.add(scene); car.scale.setScalar(scale);
    return car;
  });
}
// põe o modelo dentro do grupo do carro, com a pintura na cor pedida
export function attachSupercar(g, name, color) {
  const spec = CARS3D[name], paintName = spec.body || /^Paint/;
  (models[name] ||= load(spec)).then((model) => {
    const car = model.clone(), painted = new Map();
    car.traverse((o) => {
      if (!o.isMesh) return;
      if (/^Glass$|^window$/i.test(o.material.name)) {                                  // vidro escuro e translúcido
        Object.assign(o.material, { transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.6, map: null, depthWrite: false });
        o.material.color.set('#0d1418'); o.castShadow = false;
      }
      if (!paintName.test(o.material.name)) return;
      if (!painted.has(o.material)) {
        const m = o.material.clone();
        m.map = null; m.color.set(color); if (m.name.startsWith('Paint 2')) m.color.multiplyScalar(0.35);
        if (spec.body) Object.assign(m, { roughness: 0.18, metalness: 0.6 });
        painted.set(o.material, m);
      }
      o.material = painted.get(o.material);
    });
    car.rotation.y = spec.turn || 0;
    g.add(car);
  }).catch((e) => console.error('carro 3D não carregou', e));
}
