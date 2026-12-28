// Céu fotográfico (Poly Haven "Kloofendal 48d Partly Cloudy", CC0) com cúmulos por cima; vira nublado em São Paulo
// e dourado no fim de tarde.
import * as THREE from 'three';
import { image } from './textures.js';
import photo from '../assets/env/sky.jpg';

// posição do sol na própria foto, para as sombras baterem com o céu
const AZ = (0.6299 - 0.5) * Math.PI * 2, EL = THREE.MathUtils.degToRad(28.7);
export const SUN_DIR = new THREE.Vector3(Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ));
export const DUSK_DIR = new THREE.Vector3(0.16, 0.17, 0.97).normalize();      // sol baixo sobre o mar

export const NOISE = `
  float hash(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
`;
export const SKY = `
  uniform sampler2D map; uniform float overcast, dusk, time; uniform vec3 duskDir;
  ${NOISE}
  vec3 skyColor(vec3 v, float clouds){
    vec2 uv = vec2(atan(v.z, v.x) / 6.28318 + .5, asin(clamp(v.y, -1., 1.)) / 3.14159 + .5);
    vec3 col = texture2D(map, uv).rgb * 1.15;
    float h = clamp(v.y, 0., 1.), s = max(dot(v, duskDir), 0.);
    if (dusk > 0.) {
      vec3 g = mix(vec3(.93, .52, .26), vec3(.16, .27, .50), pow(h, .42));
      g += vec3(1., .55, .2) * (pow(s, 6.) * .45 + pow(s, 60.) * .7) + vec3(9., 6.5, 3.) * smoothstep(.99955, .9998, s);
      col = mix(col, g, dusk);
    }
    if (clouds > 0. && v.y > 0.) {
      vec2 p = v.xz / (v.y + .16) * 1.5 + vec2(time * .006, 0.);
      float d = fbm(p), c = smoothstep(.50, .64, d) * smoothstep(.015, .09, v.y);
      float top = clamp((fbm(p * 1.0 + vec2(.0, .0) - normalize(duskDir.xz) * .14) - d) * 6. + .55, 0., 1.);
      vec3 white = mix(vec3(.56, .63, .74), vec3(1.12, 1.09, 1.04), top);
      vec3 gold = mix(vec3(.42, .26, .24), vec3(1.25, .72, .40), top) + vec3(.8, .4, .1) * pow(s, 8.);
      col = mix(col, mix(white, gold, dusk), c * .92);
    }
    float l = dot(col, vec3(.3, .6, .1));
    return mix(col, vec3(l) * vec3(.42, .45, .5), overcast);
  }
`;

let shared;
export function skyUniforms() {
  if (shared) return shared;
  const map = image(photo, 'jpeg', true);
  map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.anisotropy = 1;
  return (shared = { overcast: { value: 0 }, dusk: { value: 0 }, time: { value: 0 }, duskDir: { value: DUSK_DIR }, map: { value: map } });
}

export function makeSky() {
  const uniforms = skyUniforms();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `${SKY}
      varying vec3 d;
      void main(){
        gl_FragColor = vec4(skyColor(normalize(d), 1.), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
