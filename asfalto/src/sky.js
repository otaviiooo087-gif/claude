// Céu fotográfico (Poly Haven "Kloofendal 48d Partly Cloudy", CC0); vira nublado em São Paulo.
import * as THREE from 'three';
import { image } from './textures.js';
import photo from '../assets/env/sky.jpg';

// posição do sol na própria foto, para as sombras baterem com o céu
const AZ = (0.6299 - 0.5) * Math.PI * 2, EL = THREE.MathUtils.degToRad(28.7);
export const SUN_DIR = new THREE.Vector3(Math.cos(EL) * Math.cos(AZ), Math.sin(EL), Math.cos(EL) * Math.sin(AZ));

export function makeSky() {
  const map = image(photo, 'jpeg', true);
  map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.anisotropy = 1;
  const uniforms = { overcast: { value: 0 }, map: { value: map } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      uniform float overcast; uniform sampler2D map; varying vec3 d;
      void main(){
        vec3 v = normalize(d);
        vec2 uv = vec2(atan(v.z, v.x) / 6.28318 + .5, asin(clamp(v.y, -1., 1.)) / 3.14159 + .5);
        vec3 col = texture2D(map, uv).rgb * 1.15;
        float l = dot(col, vec3(.3, .6, .1));
        col = mix(col, vec3(l) * vec3(.42, .45, .5), overcast);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
