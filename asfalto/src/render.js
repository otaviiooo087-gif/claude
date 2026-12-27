// Iluminação e pós-processamento compartilhados por todo o jogo.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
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

// acabamento fotográfico: contraste, cor, nitidez e um leve escurecimento das bordas
const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0));
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 around = (texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb
        + texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb) * 0.25;
      c = clamp(c + (c - around) * 0.45, 0.0, 1.0);                       // nitidez
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);                          // contraste
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.14);                                          // saturação
      c *= mix(vec3(0.96, 0.99, 1.05), vec3(1.04, 1.01, 0.95), l);        // sombra fria, luz quente
      c *= 1.0 - 0.22 * smoothstep(0.35, 0.85, distance(vUv, vec2(0.5)));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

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
  composer.addPass(new ShaderPass(GRADE));
  composer.addPass(new SMAAPass());
  return {
    render: () => composer.render(),
    resize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
  };
}
