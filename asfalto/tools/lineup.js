import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.show = async (names) => {
  const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(1500, 800); document.body.append(r.domElement); document.body.style.margin = 0;
  const s = new THREE.Scene(); s.background = new THREE.Color('#bcd');
  s.add(new THREE.HemisphereLight('#fff', '#776', 2.2)); const d = new THREE.DirectionalLight('#fff', 1.6); d.position.set(2, 3, 4); s.add(d);
  const c = new THREE.PerspectiveCamera(26, 1500 / 800, 0.1, 80); c.position.set(0, 2, 11.5); c.lookAt(0, 1.9, 0);
  const l = new GLTFLoader(), anim = { m: await l.loadAsync('http://x/anim_m.glb'), f: await l.loadAsync('http://x/anim_f.glb') };
  for (let i = 0; i < names.length; i++) {
    const g = (await l.loadAsync(`http://x/${names[i]}.glb`)).scene;
    const b = new THREE.Box3().setFromObject(g); g.scale.setScalar(1.75 / (b.max.y - b.min.y));
    g.position.set((i % 9 - 4) * 1.15, i < 9 ? 2.05 : 0, 0); s.add(g);
    const m = new THREE.AnimationMixer(g); m.clipAction(anim[/Female/.test(names[i]) ? 'f' : 'm'].animations[1]).play(); m.update(0.3);
  }
  r.render(s, c);
};
