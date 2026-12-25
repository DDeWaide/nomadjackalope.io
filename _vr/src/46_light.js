/* ---------- Lighter shapes for a headset that plays on its own ----------
   Beside the chest a headset's own chip can draw everything as it is. Inside the world, god mode or first person, everything is in
   sight at once, two to four times what it can carry. So there the tiers mid and low show the full shape only near the eyes. What is
   farther off gets a shape with a tenth of the corners, and what lies behind the player is left out. Tier high never comes here.
   The games' own parts are _vr/src/fp/light.js and _vr/src/kn/light.js. */
VR.light = () => !!VR.tier && VR.tier.id !== 'high';
/* fewer corners: all that lie in one cell of a grid and look the same way become one. cell: its size in the shape's own units.
   apart: an attribute whose first number must be the same (the bone a corner hangs on) */
VR.fewer = (g, cell, apart) => {
  const A = g.attributes, P = A.position, N = A.normal, I = g.index, n = P.count, names = Object.keys(A).filter(k => !A[k].isInstancedBufferAttribute), of = new Map(), to = new Uint32Array(n), sum = {}, num = []; for (const k of names) sum[k] = [];
  for (let i = 0; i < n; i++) {
    const s = N ? (N.getX(i) > .35 ? 1 : N.getX(i) < -.35 ? 2 : 0) + 3 * (N.getY(i) > .35 ? 1 : N.getY(i) < -.35 ? 2 : 0) + 9 * (N.getZ(i) > .35 ? 1 : N.getZ(i) < -.35 ? 2 : 0) : 0, key = Math.floor(P.getX(i) / cell) + ',' + Math.floor(P.getY(i) / cell) + ',' + Math.floor(P.getZ(i) / cell) + ',' + (s % 2) + (apart ? ',' + A[apart].getX(i) : '');
    let c = of.get(key); if (c === undefined) { of.set(key, c = num.length); num.push(0); for (const k of names) for (let q = 0; q < A[k].itemSize; q++) sum[k].push(0); } to[i] = c; num[c]++; for (const k of names) { const z = A[k].itemSize; for (let q = 0; q < z; q++) sum[k][c * z + q] += A[k].getComponent(i, q); }
  }
  const out = new THREE.BufferGeometry(), seen_ = new Set(), ix = []; for (const k of names) { const z = A[k].itemSize; out.setAttribute(k, new THREE.Float32BufferAttribute(sum[k].map((v, i) => v / num[i / z | 0]), z)); }
  for (let i = 0, m = I ? I.count : n; i < m; i += 3) { const a = to[I ? I.getX(i) : i], b = to[I ? I.getX(i + 1) : i + 1], c = to[I ? I.getX(i + 2) : i + 2]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen_.has(k)) continue; seen_.add(k); ix.push(a, b, c); }
  out.setIndex(ix); if (N) out.normalizeNormals(); return out;
};
/* the pieces a shape was put together from: lists of corners that hang together */
VR.pieces = g => {
  const n = g.attributes.position.count, I = g.index, up = new Uint32Array(n).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, by = new Map(); for (let i = 0; i < I.count; i += 3) { const a = root(I.getX(i)); up[root(I.getX(i + 1))] = a; up[root(I.getX(i + 2))] = a; }
  for (let i = 0; i < n; i++) { const r = root(i); if (!by.has(r)) by.set(r, []); by.get(r).push(i); } return [...by.values()];
};
/* a new shape from corners of an old one. add(i, p): corner i, moved to p if given; tri(a, b, c): the side its normals point to is the front */
VR.recast = g => {
  const A = g.attributes, names = Object.keys(A).filter(k => !A[k].isInstancedBufferAttribute), d = {}, ix = [], u = new V3(), v = new V3(), w = new V3(), n = new V3(); for (const k of names) d[k] = []; let m = 0; const at = i => new V3(d.position[i * 3], d.position[i * 3 + 1], d.position[i * 3 + 2]), nr = i => n.set(d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]);
  return { add(i, p) { for (const k of names) for (let q = 0; q < A[k].itemSize; q++) d[k].push(k === 'position' && p ? p.getComponent(q) : A[k].getComponent(i, q)); return m++; },
    tri(a, b, c) { const p = at(a); u.copy(at(b)).sub(p); v.copy(at(c)).sub(p); w.crossVectors(u, v); let s = 0; for (const i of [a, b, c]) s += w.dot(nr(i)); s < 0 ? ix.push(a, c, b) : ix.push(a, b, c); },
    done() { const o = new THREE.BufferGeometry(); for (const k of names) o.setAttribute(k, new THREE.Float32BufferAttribute(d[k], A[k].itemSize)); o.setIndex(ix); return o; } };
};
/* inside the world the whole lens is full of picture, so its edge is drawn more coarsely than beside the chest */
{ const step0 = VR.viewStep; let was = ''; VR.viewStep = dt => { step0(dt); if (!VR.xr || !VR.light()) { was = ''; return; } const now = VR.im + '/' + VR.level; if (now === was) return; was = now; VR.renderer.xr.setFoveation(Math.min(1, Math.max(VR.im ? .85 : 0, VR.tier.fov) + (VR.level ? steps[VR.level].fov : 0))); }; }
