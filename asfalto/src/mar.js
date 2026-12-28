// Mar: raso transparente sobre a areia, turquesa, fundo azul, reflexo do céu, brilho do sol e espuma das ondas.
import * as THREE from 'three';
import { SKY, skyUniforms, SUN_DIR, DUSK_DIR } from './sky.js';

export function makeSea(normals, at = { shore: 169, x: -100, z0: 168, width: 1000, depth: 262 }) {
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...skyUniforms(), normals: { value: normals }, shore: { value: at.shore }, dayDir: { value: SUN_DIR } };
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: true, transparent: true,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 w;
      void main(){
        w = (modelMatrix * vec4(position, 1.)).xyz;
        vec4 mvPosition = viewMatrix * vec4(w, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `${SKY}
      #include <fog_pars_fragment>
      uniform sampler2D normals; uniform vec3 dayDir; uniform float shore; varying vec3 w;
      // rede de espuma: bordas de células que se mexem
      float lace(vec2 p){
        vec2 i = floor(p), f = fract(p); float a = 8., b = 8.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), o = vec2(hash(i + g), hash(i + g + 19.3));
          o = .5 + .42 * sin(time * .7 + 6.28 * o);
          float d = length(g + o - f);
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        return 1. - smoothstep(.02, .22, b - a);
      }
      void main(){
        float d = w.z - shore + sin(w.x / 7.) * .9 + sin(w.x / 2.3 + time * .6) * .3;      // distância da areia
        if (d < -.6) discard;
        vec2 n1 = texture2D(normals, w.xz / 19. + vec2(time * .012, time * .021)).xy * 2. - 1.;
        vec2 n2 = texture2D(normals, w.xz / 6.3 - vec2(time * .018, -time * .009)).xy * 2. - 1.;
        vec3 view = normalize(cameraPosition - w);
        float far = smoothstep(20., 300., distance(cameraPosition, w));
        vec2 n = (n1 + n2 * .6) * (.34 - .24 * far);
        vec3 nor = normalize(vec3(n.x, 1., n.y)), r = reflect(-view, nor);
        r.y = abs(r.y);
        float fres = .03 + .97 * pow(1. - max(dot(nor, view), 0.), 5.);
        vec3 body = mix(vec3(.36, .33, .21), vec3(.035, .37, .36), smoothstep(1., 14., d));
        body = mix(body, vec3(.004, .085, .17), smoothstep(22., 95., d));
        body *= mix(1., .5, dusk) * (1. - .45 * overcast);
        vec3 col = mix(body, skyColor(r, 0.) * .95, clamp(fres, 0., .85));
        vec3 sunDir = normalize(mix(dayDir, duskDir, dusk));
        float spark = pow(max(dot(r, sunDir), 0.), mix(420., 160., dusk));
        col += mix(vec3(6., 5.4, 4.4), vec3(9., 5.2, 2.), dusk) * spark * (1. - overcast);
        // espuma: três ondas que quebram e avançam, mais a renda no raso
        float foam = 0.;
        for (int k = 0; k < 3; k++) {
          float c = fract(time / 11. + float(k) / 3.);
          float at = 27. * (1. - c) + (noise(vec2(w.x / 9., float(k) * 7.)) - .5) * 5.;
          float x = d - at;
          float front = smoothstep(-.5, 0., x) * (1. - smoothstep(.1, 1.3, x));
          float trail = smoothstep(.3, 1.5, x) * (1. - smoothstep(2., 9., x));
          float grow = smoothstep(0., .2, c);
          foam = max(foam, grow * max(front * (.6 + .5 * noise(w.xz * 2.2)), trail * lace(w.xz * .9) * .85));
        }
        float wash = 1. - smoothstep(0., 9., d);
        foam = max(foam, wash * (lace(w.xz * 1.25 + vec2(0., sin(time * .8))) * .7 + .12));
        foam = max(foam, (1. - smoothstep(-.3, .5, d)) * .95);
        col = mix(col, mix(vec3(.82, .85, .86), vec3(.95, .66, .45), dusk), clamp(foam, 0., 1.) * (1. - far * .7));
        float alpha = clamp(mix(.35, 1., smoothstep(0., 9., d)) + foam, 0., 1.) * smoothstep(-.6, -.1, d);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(at.width, at.depth).rotateX(-Math.PI / 2), mat);
  sea.position.set(at.x, 0.24, at.z0 + at.depth / 2);
  return sea;
}
