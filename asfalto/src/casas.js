// Casa de bairro: modelo e texturas enviados pelo usuário (geometria convertida do FBX para assets/casa.json).
import * as THREE from 'three';
import data from '../assets/casa.json';
import paredesUrl from '../assets/casa_paredes.jpg';
import telhadoUrl from '../assets/casa_telhado.jpg';
import portaoUrl from '../assets/casa_portao.jpg';

// meia largura e meia profundidade, em metros
export const CASA = { hx: 3.95, hz: 6 };
let parts = null;
function build() {
  const loader = new THREE.TextureLoader();
  const tex = (url) => { const t = loader.load('data:image/jpeg;base64,' + url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const map = { parede_casa: tex(paredesUrl), parede_fachada: tex(telhadoUrl), portao_casa: tex(portaoUrl) };
  const i16 = (s) => new Int16Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
  return Object.entries(data).map(([name, { p, u }]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(i16(p)), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(i16(u), (v) => v / 4096), 2));
    geo.scale(0.01, 0.01, 0.01).translate(0.7, -0.13, 4.5);                         // cm → m, centrada no lote
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial(map[name] ? { map: map[name], roughness: 0.88, side: THREE.DoubleSide } : { color: '#9a9c9e', roughness: 0.6 });
    return [geo, mat];
  });
}
export function casa() {
  parts ||= build();
  const g = new THREE.Group();
  for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
