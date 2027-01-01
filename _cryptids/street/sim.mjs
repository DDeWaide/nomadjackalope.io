/* Knock a hole in the yellow house, let the pieces fall, write down where they are. Also times the physics. */
import RAPIER from '@dimforge/rapier3d-compat';
import fs from 'fs';
import { allPieces, shatter, rng, tris, area } from './kit.js';
import { cards, ground } from './street.js';
await RAPIER.init();
const R = rng(77), card = cards.yellow, all = allPieces(card);
const hit = [3.6, 1.15, -11.7], rad = [2.75, 3.4, 2.75];
const world = p => p.poly.map(q => [0, 1, 2].map(i => p.c[i] + p.u[i] * q[0] + p.v[i] * q[1]));
const inside = p => Math.hypot((p.c[0] - hit[0]) / 3.2, (p.c[1] - hit[1]) / (p.kind === 'roof' || p.kind === 'seam' || p.kind === 'gutter' ? rad[1] : 2.35), (p.c[2] - hit[2]) / rad[2]) < 1 - 0.12 * R();
const keep = [], loose = [];
all.forEach((p, i) => (inside(p) ? loose : keep).push(p));
const bits = loose.filter(p => !['seam', 'gutter', 'spout', 'liner'].includes(p.kind)).flatMap(p => p.kind === 'wall' || p.kind === 'plinth' ? shatter(p, 6 + Math.floor(R() * 5), R) : p.kind === 'glass' ? shatter(p, 9, R) : p.kind === 'roof' ? shatter(p, 4, R) : [p]);
const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 72;
const g = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -2.42 + 0.35, -12).setRotation({ x: Math.sin(0.0295 / 2), y: 0, z: 0, w: Math.cos(0.0295 / 2) }));
w.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 40).setFriction(0.8), g);
/* what still stands, as fixed boxes */
for (const p of keep) if (p.kind === 'wall' || p.kind === 'plinth') {
  const pts = world(p).flatMap(q => [[1, 0], [-1, 0]].flatMap(([s]) => [0, 1, 2].map(i => q[i] + p.n[i] * p.t / 2 * s)));
  const c = RAPIER.ColliderDesc.convexHull(new Float32Array(pts)); if (c) w.createCollider(c);
}
const bodies = bits.map(p => {
  const o = p.c, d = [o[0] - (hit[0] + 1.6), o[1] - (hit[1] - 0.9), o[2] - (hit[2] - 0.8)], L = Math.hypot(...d) || 1;
  const pow = (p.kind === 'roof' || p.kind === 'seam' || p.kind === 'gutter' ? 2.2 : 7.2) * (0.55 + 0.8 * R());
  const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...o)
    .setLinvel(-Math.abs(d[0] / L) * pow - 1.4, d[1] / L * pow * 0.5 + 0.9, d[2] / L * pow * 0.8 + 0.9).setAngvel({ x: (R() - 0.5) * 9, y: (R() - 0.5) * 9, z: (R() - 0.5) * 9 }));
  const pts = p.poly.flatMap(q => [1, -1].flatMap(s => [0, 1, 2].map(i => p.u[i] * q[0] + p.v[i] * q[1] + p.n[i] * p.t / 2 * s)));
  const c = RAPIER.ColliderDesc.convexHull(new Float32Array(pts)); if (c) w.createCollider(c.setDensity(1500).setFriction(0.7).setRestitution(0.1), b);
  return b;
});
const snap = {}, want = { 0.4: 'fly', 6: 'rest' }; let t = 0, worst = 0, sum = 0, n = 0;
const pose = () => bodies.map(b => { const a = b.translation(), q = b.rotation(); return [a.x, a.y, a.z, q.x, q.y, q.z, q.w].map(v => +v.toFixed(4)); });
while (t < 6.02) {
  const s = performance.now(); w.step(); const ms = performance.now() - s; worst = Math.max(worst, ms); sum += ms; n++; t += w.timestep;
  for (const k in want) if (!snap[want[k]] && t >= +k) snap[want[k]] = pose();
}
fs.writeFileSync('broken.json', JSON.stringify({ keep, bits, snap }));
const T = a => a.reduce((s, p) => s + tris(p), 0);
console.log(JSON.stringify({ piecesInHouse: all.length, trisInPieces: T(all), knockedLoose: loose.length, bits: bits.length, bitTris: T(bits), msPerStepMean: +(sum / n).toFixed(2), msWorst: +worst.toFixed(2),
  asleep: bodies.filter(b => b.isSleeping()).length }));
for (const [k, c] of Object.entries(cards)) { const p = allPieces(c); console.log(k, 'pieces', p.length, 'triangles', T(p)); }
