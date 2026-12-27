// Altura do chão: os morros das favelas sobem em direção ao norte.
export const HILLS = [
  { x0: -296, x1: -84, z0: -222, z1: -134, top: 17 },   // Rio
  { x0: 2762, x1: 2898, z0: -142, z1: -60, top: 9 },      // São Paulo
];
const clamp = (v) => Math.max(0, Math.min(1, v));

export function ground(x, z) {
  for (const h of HILLS) {
    if (x < h.x0 - 12 || x > h.x1 + 12 || z > h.z1 || z < h.z0 - 14) continue;
    const up = clamp((h.z1 - z) / (h.z1 - h.z0));
    const side = clamp(Math.min(x - h.x0 + 12, h.x1 + 12 - x) / 12) * clamp((z - h.z0 + 14) / 10);
    return up * h.top * side;
  }
  return 0;
}
