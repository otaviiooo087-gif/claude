// Céu com sol e nuvens; também serve de reflexo para vidros, carros e mar.
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.45, 0.62, 0.35).normalize();

export function makeSky() {
  const uniforms = { overcast: { value: 0 }, sunDir: { value: SUN_DIR } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      uniform float overcast; uniform vec3 sunDir; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
      void main(){
        vec3 v = normalize(d); float up = max(v.y, 0.);
        vec3 col = mix(vec3(.62,.77,.9), vec3(.1,.33,.72), pow(up, .6));
        vec2 p = v.xz / (up + .12) * 1.6;
        float c = n(p)*.55 + n(p*2.3)*.3 + n(p*5.1)*.15;
        col = mix(col, vec3(1.), smoothstep(.52, .8, c) * smoothstep(.02, .18, up));
        float s = max(dot(v, sunDir), 0.);
        col += vec3(1.,.85,.55) * (pow(s, 900.)*6. + pow(s, 12.)*.18);
        vec3 gray = mix(vec3(.27,.3,.34), vec3(.17,.2,.25), pow(up,.5)) * (.85 + c*.35);
        col = mix(col, gray, overcast);
        if (v.y < 0.) col = mix(col, vec3(.18,.2,.16), min(1., -v.y*8.));
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
