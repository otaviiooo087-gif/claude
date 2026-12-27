// Pessoas realistas: avatares Microsoft Rocketbox (licença MIT) vestidos por cima dos bonecos do jogo.
// Só os mais próximos ganham o modelo detalhado; ao longe continua o boneco simples.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { accessorize } from './acessorios.js';
import Nando from '../assets/avatars/Nando.glb';
import M05 from '../assets/avatars/Male_Adult_05.glb';
import M07 from '../assets/avatars/Male_Adult_07.glb';
import M08 from '../assets/avatars/Male_Adult_08.glb';
import M12 from '../assets/avatars/Male_Adult_12.glb';
import Delivery from '../assets/avatars/Delivery_Male_01.glb';
import F01 from '../assets/avatars/Female_Adult_01.glb';
import F05 from '../assets/avatars/Female_Adult_05.glb';
import F12 from '../assets/avatars/Female_Adult_12.glb';
import BeachF from '../assets/avatars/Sports_Female_01.glb';
import BeachM from '../assets/avatars/Sports_Male_01.glb';
import Police from '../assets/avatars/Police_Male_01.glb';
import AnimM from '../assets/avatars/anim_m.glb';
import AnimF from '../assets/avatars/anim_f.glb';

const FILES = { Nando, M05, M07, M08, M12, Delivery, F01, F05, F12, BeachF, BeachM, Police };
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
  return female ? ['F01', 'F05', 'F12'][n % 3] : ['M05', 'M07', 'M08', 'M12', 'Delivery'][n % 5];
}
export function register(group, opts) {
  group.userData.look ||= pickLook(opts);
  people.push(group);
}

const metal = new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.4, metalness: 0.7 });

function dress(g) {
  const name = g.userData.look, model = SkeletonUtils.clone(models[name]);
  const mixer = new THREE.AnimationMixer(model), clips = anims[FEMALE.has(name) ? 'f' : 'm'];
  const actions = Object.fromEntries(clips.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of Object.values(actions)) { a.play(); a.setEffectiveWeight(0); }
  actions.idle.setEffectiveWeight(1); actions.idle.time = Math.random() * 3;
  const holder = new THREE.Group();
  holder.add(model);
  if (name === 'Nando') accessorize(holder, model);
  const arm = model.getObjectByName('Bip01_R_UpperArm'), fore = model.getObjectByName('Bip01_R_Forearm'), hand = model.getObjectByName('Bip01_R_Hand');
  const bone = (n) => model.getObjectByName('Bip01_' + n);
  const sides = ['L', 'R'].map((k) => ['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm', 'Hand'].map((n) => bone(`${k}_${n}`)));
  return { holder, mixer, actions, arm, fore, hand, sides, spine: bone('Spine1'), neck: bone('Neck'), head: bone('Head'), helmet: null, parts: null, gun: null, last: g.position.clone(), speed: 0, current: 'idle' };
}

const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
// gira um osso para que o filho aponte na direção pedida (no mundo)
function point(bone, child, dir) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(v); child.getWorldPosition(w).sub(v).normalize();
  q.setFromUnitVectors(w, dir).multiply(bone.getWorldQuaternion(q2));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(q2).invert().multiply(q));
}

// direções dos membros em relação ao boneco: [x para fora, y, z para a frente]
const POSES = {
  ride: { spine: [0, 0.95, 0.3], thigh: [0.3, -0.14, 0.94], calf: [0.04, -0.97, 0.18], arm: [0.2, -0.56, 0.8], fore: [0.08, -0.2, 0.97] },
  sit: { spine: [0, 1, -0.08], thigh: [0.17, -0.04, 0.98], calf: [0.02, -1, 0.1], arm: [0.16, -0.97, 0.12], fore: [-0.12, -0.3, 0.94] },
};
const aim = new THREE.Vector3(), lean = new THREE.Quaternion();
function pose(g, s, p) {
  g.updateWorldMatrix(true, true);
  g.getWorldQuaternion(lean);
  const to = (d, side) => aim.set(d[0] * side, d[1], d[2]).normalize().applyQuaternion(lean);
  if (s.spine && s.neck) point(s.spine, s.neck, to(p.spine, 1));
  s.sides.forEach(([thigh, calf, foot, upper, forearm, hand], i) => {
    const side = i ? -1 : 1;                              // o lado esquerdo do boneco é +x
    point(thigh, calf, to(p.thigh, side)); point(calf, foot, to(p.calf, side));
    point(upper, forearm, to(p.arm, side)); point(forearm, hand, to(p.fore, side));
  });
}
function helmet() {
  const h = new THREE.Group(), mat = (color, roughness, metalness = 0.2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  h.add(new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18).scale(1, 1.02, 1.12), mat('#14171c', 0.18, 0.5)));
  h.add(new THREE.Mesh(new THREE.TorusGeometry(0.147, 0.012, 8, 32).rotateY(Math.PI / 2).scale(1, 1.02, 1.12), mat('#f2b705', 0.3)));
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.149, 24, 8, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.4, Math.PI * 0.2).scale(1, 1.02, 1.12), mat('#3a5566', 0.05, 0.8));
  h.add(visor);
  return h;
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
    const posed = g.userData.ride ? POSES.ride : g.userData.sit ? POSES.sit : null;
    const next = posed || lying || s.speed < 0.3 ? 'idle' : s.speed > 3.6 ? 'run' : 'walk';
    if (next !== s.current) {
      s.actions[next].reset().setEffectiveWeight(1).play().crossFadeFrom(s.actions[s.current], 0.2, false);
      s.current = next;
    }
    if (next === 'walk') s.actions.walk.timeScale = THREE.MathUtils.clamp(s.speed / 1.5, 0.6, 1.8);
    if (next === 'run') s.actions.run.timeScale = THREE.MathUtils.clamp(s.speed / 4.5, 0.8, 1.5);
    s.mixer.update(lying ? 0 : dt);
    if (posed && !lying) pose(g, s, posed);
    if (g.userData.ride && !s.helmet) s.holder.add((s.helmet = helmet()));
    if (s.helmet) {
      s.helmet.visible = !!g.userData.ride && !g.userData.fp;
      if (s.helmet.visible) {
        s.holder.updateWorldMatrix(true, true);
        s.helmet.position.copy(s.holder.worldToLocal(s.head.getWorldPosition(v)));
        s.helmet.position.y += 0.06; s.helmet.position.z += 0.02;
      }
    }
    if (s.head) s.head.scale.setScalar(g.userData.fp ? 0.01 : 1);
    // arma na mão e braço esticado ao atirar
    if (g.userData.gun && !s.gun && s.hand) {
      s.gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.3), metal);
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
