// Iluminação e pós-processamento compartilhados por todo o jogo.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { N8AOPass } from 'n8ao';
import hdr from '../assets/env/sky.hdr';

// reflexos e luz do céu a partir de uma foto HDR (Poly Haven "Kloofendal 48d", CC0)
export function environment(renderer) {
  const bytes = Uint8Array.from(atob(hdr), (c) => c.charCodeAt(0));
  const data = new HDRLoader().parse(bytes.buffer);
  const t = new THREE.DataTexture(data.data, data.width, data.height, THREE.RGBAFormat, data.type);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.flipY = true; t.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer), out = pmrem.fromEquirectangular(t).texture;
  t.dispose(); pmrem.dispose();
  return out;
}

export function pipeline(renderer, scene, camera) {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const composer = new EffectComposer(renderer);
  const ao = new N8AOPass(scene, camera, size.x, size.y);
  Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: 1.2, intensity: 2.6, halfRes: true, gammaCorrection: false });
  ao.setQualityMode('Medium');
  composer.addPass(ao);
  composer.addPass(new UnrealBloomPass(size.clone(), 0.05, 0.3, 1.6));
  composer.addPass(new OutputPass());
  composer.addPass(new SMAAPass());
  return {
    render: () => composer.render(),
    resize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
  };
}
