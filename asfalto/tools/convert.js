// Converte os avatares Rocketbox (FBX + texturas) em GLB leve. Roda num navegador sem tela.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const manager = new THREE.LoadingManager();
manager.setURLModifier((url) => (/\.(tga|psd|tif|png|jpe?g)$/i.test(url) && !url.startsWith('http://x/av/') ? BLANK : url));
const fbx = (url) => new FBXLoader(manager).loadAsync(url);
const tex = async (url) => {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.mimeType = url.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
  return t;
};
// junta os pedaços de mesmo material: menos desenhos por personagem
function regroup(mesh) {
  const g = mesh.geometry, mats = [].concat(mesh.material);
  if (!g.groups.length) return;
  const names = [...new Set(mats.map((m) => m.name))], lists = names.map(() => []);
  for (const gr of g.groups)
    for (let i = gr.start; i < gr.start + gr.count; i++) lists[names.indexOf(mats[gr.materialIndex].name)].push(g.index.getX(i));
  g.clearGroups();
  let at = 0;
  lists.forEach((l, k) => { g.addGroup(at, l.length, k); at += l.length; });
  g.setIndex(lists.flat());
  mesh.material = names.map((n) => mats.find((m) => m.name === n));
}
const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const glb = (scene, animations) => new Promise((ok, no) => new GLTFExporter().parse(scene, (r) => ok(b64(r)), no, { binary: true, animations }));

window.avatar = async (name) => {
  const model = await fbx(`http://x/av/${name}/model.fbx`);
  const maps = { body: await tex(`http://x/av/${name}/body.jpg`), head: await tex(`http://x/av/${name}/head.jpg`) };
  try { maps.opacity = await tex(`http://x/av/${name}/opacity.png`); } catch { /* sem cabelo transparente */ }
  const drop = [];
  model.traverse((o) => {
    if (o.isLight || o.isCamera) drop.push(o);
    if (!o.isMesh) return;
    const g = o.geometry;
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(key)) g.deleteAttribute(key);
    if (g.attributes.skinIndex) {                    // ossos e pesos em 1 byte
      g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint8Array.from(g.attributes.skinIndex.array), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(Uint8Array.from(g.attributes.skinWeight.array, (w) => Math.round(w * 255)), 4, true));
    }
    o.geometry = mergeVertices(g);
    const list = [].concat(o.material).map((m) => {
      const kind = /opacity/i.test(m.name) ? 'opacity' : /head/i.test(m.name) ? 'head' : 'body';
      return new THREE.MeshStandardMaterial({ name: kind, map: maps[kind] || maps.head, roughness: 0.8, metalness: 0,
        alphaTest: kind === 'opacity' ? 0.5 : 0, side: kind === 'opacity' ? THREE.DoubleSide : THREE.FrontSide });
    });
    const shared = {};
    o.material = Array.isArray(o.material) ? list.map((m) => (shared[m.name] ||= m)) : list[0];
    regroup(o);
  });
  drop.forEach((o) => o.removeFromParent());
  model.animations = [];
  return glb(model, []);
};

// só rotações, mais o sobe-e-desce do quadril: o deslocamento quem faz é o jogo
window.clips = async (sex) => {
  const out = [];
  let skeleton;
  for (const [name, file] of [['idle', 'idle_neutral_01'], ['walk', 'walk_neutral'], ['run', 'run_neutral']]) {
    const src = await fbx(`http://x/av/anim/${sex}_${file}.max.fbx`);
    skeleton ||= src;
    const clip = src.animations[0];
    clip.tracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion') && !/Nub|Footsteps|Finger|Toe|^Bip01\.q/.test(t.name));
    const short = name === 'idle' ? THREE.AnimationUtils.subclip(clip, name, 0, 120, 30) : clip;
    short.name = name;
    out.push(short.optimize());
  }
  const drop = [];
  skeleton.traverse((o) => (o.isMesh || o.isLight || o.isCamera) && drop.push(o));
  drop.forEach((o) => o.removeFromParent());
  return { data: await glb(skeleton, out), tracks: out[1].tracks.slice(0, 6).map((t) => t.name), dur: out.map((c) => c.duration) };
};
