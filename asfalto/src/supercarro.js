// Carro com modelo 3D de verdade: "Car Concept", (c) 2024 Darmstadt Graphics Group GmbH, modelo e texturas de
// Eric Chadwick, licença CC BY 4.0. Aqui foi simplificado, reduzido e sem os logotipos.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import data from '../assets/conceito.glb';

let model = null;
function load() {
  // a página publicada bloqueia fetch(): as texturas entram como <img>
  const loader = new GLTFLoader().register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'texturas-por-img' }; });
  return loader.parseAsync(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer, '').then(({ scene }) => {
    const box = new THREE.Box3().setFromObject(scene), mid = box.getCenter(new THREE.Vector3());
    scene.position.set(-mid.x, -box.min.y, -mid.z);
    scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    return scene;
  });
}
// põe o modelo dentro do grupo do carro, com a pintura na cor pedida
export function attachSupercar(g, color) {
  (model ||= load()).then((scene) => {
    const car = scene.clone(), painted = new Map();
    car.traverse((o) => {
      if (!o.isMesh || !o.material.name.startsWith('Paint')) return;
      if (!painted.has(o.material)) {
        const m = o.material.clone();
        m.map = null; m.color.set(color); if (m.name.startsWith('Paint 2')) m.color.multiplyScalar(0.35);
        painted.set(o.material, m);
      }
      o.material = painted.get(o.material);
    });
    g.add(car);
  }).catch((e) => console.error('carro 3D não carregou', e));
}
