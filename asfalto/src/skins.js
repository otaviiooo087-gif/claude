// Pessoas realistas: avatares Microsoft Rocketbox (licença MIT) vestidos por cima dos bonecos do jogo.
// Só os mais próximos ganham o modelo detalhado; ao longe continua o boneco simples.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import Nando from '../assets/avatars/Nando.glb';
import M05 from '../assets/avatars/Male_Adult_05.glb';
import M07 from '../assets/avatars/Male_Adult_07.glb';
import M08 from '../assets/avatars/Male_Adult_08.glb';
import M12 from '../assets/avatars/Male_Adult_12.glb';
import F01 from '../assets/avatars/Female_Adult_01.glb';
import F05 from '../assets/avatars/Female_Adult_05.glb';
import F12 from '../assets/avatars/Female_Adult_12.glb';
import BeachF from '../assets/avatars/Sports_Female_01.glb';
import BeachM from '../assets/avatars/Sports_Male_01.glb';
import Police from '../assets/avatars/Police_Male_01.glb';
import AnimM from '../assets/avatars/anim_m.glb';
import AnimF from '../assets/avatars/anim_f.glb';

const FILES = { Nando, M05, M07, M08, M12, F01, F05, F12, BeachF, BeachM, Police };
const FEMALE = new Set(['F01', 'F05', 'F12', 'BeachF']);
const HEIGHT = 1.86;
const models = {}, anims = {};
export const people = [];          // todo boneco criado pelo jogo
let ready = false, seq = 0;

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
export async function loadSkins() {
  // a página publicada bloqueia fetch(): as texturas precisam entrar como <img>
  const loader = new GLTFLoader().register((parser) => {
    parser.textureLoader = new THREE.TextureLoader(parser.options.manager);
    return { name: 'texturas-por-img' };
  }), parse = (b64) => loader.parseAsync(bytes(b64), '');
  const [m, f] = await Promise.all([parse(AnimM), parse(AnimF)]);
  anims.m = m.animations; anims.f = f.animations;
  await Promise.all(Object.entries(FILES).map(async ([name, data]) => {
    const scene = (await parse(data)).scene;
    const box = new THREE.Box3().setFromObject(scene);
    scene.scale.multiplyScalar(HEIGHT / (box.max.y - box.min.y));
    scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } });
    models[name] = scene;
  }));
  ready = true;
}

function pickLook({ female, beach }) {
  const n = seq++;
  if (beach) return female ? 'BeachF' : 'BeachM';
  return female ? ['F01', 'F05', 'F12'][n % 3] : ['M05', 'M07', 'M08', 'M12'][n % 4];
}
export function register(group, opts) {
  group.userData.look ||= pickLook(opts);
  people.push(group);
}

const pack = new THREE.MeshStandardMaterial({ color: '#1f6f54', roughness: 0.85 });
const strap = new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.9 });
function backpack() {
  const g = new THREE.Group();
  const add = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.06), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  add(0.36, 0.44, 0.19, pack, 0, 1.27, -0.23);
  add(0.28, 0.17, 0.07, strap, 0, 1.17, -0.34);
  for (const s of [-0.13, 0.13]) add(0.05, 0.36, 0.035, strap, s, 1.37, 0.115);
  return g;
}

function dress(g) {
  const name = g.userData.look, model = SkeletonUtils.clone(models[name]);
  const mixer = new THREE.AnimationMixer(model), clips = anims[FEMALE.has(name) ? 'f' : 'm'];
  const actions = Object.fromEntries(clips.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of Object.values(actions)) { a.play(); a.setEffectiveWeight(0); }
  actions.idle.setEffectiveWeight(1); actions.idle.time = Math.random() * 3;
  const holder = new THREE.Group();
  holder.add(model);
  if (name === 'Nando') holder.add(backpack());
  const arm = model.getObjectByName('Bip01_R_UpperArm'), fore = model.getObjectByName('Bip01_R_Forearm'), hand = model.getObjectByName('Bip01_R_Hand');
  return { holder, mixer, actions, arm, fore, hand, parts: null, gun: null, last: g.position.clone(), speed: 0, current: 'idle' };
}

const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
// gira um osso para que o filho aponte na direção pedida (no mundo)
function point(bone, child, dir) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(v); child.getWorldPosition(w).sub(v).normalize();
  q.setFromUnitVectors(w, dir).multiply(bone.getWorldQuaternion(q2));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(q2).invert().multiply(q));
}

function setVisible(g, skin, on) {
  if (!skin.parts) skin.parts = g.children.filter((c) => c !== skin.holder);
  skin.holder.visible = on;
  for (const c of skin.parts) c.visible = !on;
}

const forward = new THREE.Vector3();
let timer = 0, chosen = new Set();
export function updateSkins(dt, center, limit) {
  if (!ready) return;
  if ((timer -= dt) <= 0) {
    timer = 0.3;
    for (let i = people.length - 1; i >= 0; i--) if (!people[i].parent) people.splice(i, 1);
    const near = people.filter((g) => g.visible && g.position.distanceTo(center) < 55)
      .sort((a, b) => a.position.distanceToSquared(center) - b.position.distanceToSquared(center)).slice(0, limit);
    const next = new Set(near);
    for (const g of chosen) if (!next.has(g) && g.userData.skin) setVisible(g, g.userData.skin, false);
    for (const g of next) {
      if (!g.userData.skin) { g.userData.skin = dress(g); g.add(g.userData.skin.holder); }
      setVisible(g, g.userData.skin, true);
    }
    chosen = next;
  }
  for (const g of chosen) {
    const s = g.userData.skin;
    const moved = Math.hypot(g.position.x - s.last.x, g.position.z - s.last.z);
    s.last.copy(g.position);
    const speed = moved > 3 || dt === 0 ? 0 : moved / dt;
    s.speed += (speed - s.speed) * Math.min(1, dt * 10);
    const lying = Math.abs(g.rotation.x) > 1;
    const next = lying || s.speed < 0.3 ? 'idle' : s.speed > 3.6 ? 'run' : 'walk';
    if (next !== s.current) {
      s.actions[next].reset().setEffectiveWeight(1).play().crossFadeFrom(s.actions[s.current], 0.2, false);
      s.current = next;
    }
    if (next === 'walk') s.actions.walk.timeScale = THREE.MathUtils.clamp(s.speed / 1.5, 0.6, 1.8);
    if (next === 'run') s.actions.run.timeScale = THREE.MathUtils.clamp(s.speed / 4.5, 0.8, 1.5);
    s.mixer.update(lying ? 0 : dt);
    // arma na mão e braço esticado ao atirar
    if (g.userData.gun && !s.gun && s.hand) {
      s.gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.3), strap);
      s.holder.add(s.gun);
    }
    g.userData.aiming = Math.max(0, (g.userData.aiming || 0) - dt);
    if (g.userData.aiming > 0 && s.arm) {
      forward.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
      point(s.arm, s.fore, forward); point(s.fore, s.hand, forward);
    }
    if (s.gun) {
      s.holder.updateWorldMatrix(true, true);
      s.gun.position.copy(s.holder.worldToLocal(s.hand.getWorldPosition(v)));
      s.gun.position.y -= 0.03; s.gun.position.z += 0.1;
    }
  }
}
