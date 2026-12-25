/* ---------- The finery of the village, seen from close up: what hangs where, and what the flat game drew in its place ----------
   Baubles, bead chains, bulbs, candles, bows, garlands and wreaths came from the flat game's set, made to be looked at from twenty metres.
   In god mode and first person real things hang in their places. trim1_at.js knows the places; this file makes the lists out of them,
   takes the old pieces out of the set while the new ones are there, and says who is near enough to be drawn finely.
   trim3_glass.js: glass, tin, wax. trim4_green.js: twigs, bows, ribbons. PC only (tier high). */
const VkTrim = { on: false, ready: false, root: null, cut: [], gone: 0, ms: 0, parts: [], u: { uTrim: { value: 0 }, uAir: { value: new T.Vector4() }, uSee: { value: V() } } };
{
  const X = VkTrim, GREAT = 17, Q_ = 1 / 600;
  X.rich = () => !!(VR.tier && VR.tier.id === 'high') && VR.q.get('trim') !== '0';
  X.dice = s => { s |= 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return (a = 1, b) => b === undefined ? r() * a : a + r() * (b - a); };
  const un = k => { const [w, s] = VkTrimAt[k], b = atob(s), a = new Int16Array(b.length >> 1); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i * 2) | b.charCodeAt(i * 2 + 1) << 8; const L = []; if (w > 1) for (let i = 0; i + w <= a.length; i += w) L.push(a.subarray(i, i + w)); return w > 1 ? L : a; };

  /* a smooth line through corners, the same kind the generators used; out: place and direction at t */
  X.line = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))); c.arcLengthDivisions = 40; return c; };

  /* --- the lists --- */
  X.read = () => {
    const L = X.L = { ball: [], bow: [], wax: [], bulb: [], ring: [], post: [], rope: [], bead: [], star: [], gift: [] };
    for (const a of un('B')) L.ball.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, r: a[3] / 6000, id: a[4], c: a[5] & 15, w: a[5] >> 4, a: a[6] / 1e4 });
    for (const a of un('W')) L.bow.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, s: a[3] / 1e4, id: a[4], a: a[5] / 1e4 });
    for (const a of un('C')) L.wax.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, h: a[3] / 6000, id: a[4] });
    for (const a of un('L')) L.bulb.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, c: a[3], id: a[4] });
    for (const a of un('R')) L.ring.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, r: a[3] / 6000, id: a[4], a: a[5] / 1e4 });
    for (const a of un('P')) L.post.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, id: a[3], a: a[4] / 1e4 });
    for (const a of un('S')) L.star.push({ x: a[0] * Q_, y: a[1] * Q_, z: a[2] * Q_, id: a[3], a: a[4] / 1e4 });
    /* the bow of a present lies on its lid: as wide as the ribbon round it asks for */
    for (const a of un('H')) L.gift.push({ x: a[0] * Q_, y: a[1] * Q_ - .03, z: a[2] * Q_, s: a[3] / 1e4 * 1.5, id: a[4], a: a[5] / 1e4, cream: a[6], flat: 1 });
    { const a = un('G'); for (let i = 0; i < a.length;) { const n = a[i], g = { s: a[i + 1] / 6000, id: a[i + 2], a: a[i + 3] / 1e4, p: [] }; i += 4; for (let k = 0; k < n; k++, i += 3) g.p.push([a[i] * Q_, a[i + 1] * Q_, a[i + 2] * Q_]); L.rope.push(g); } }
    /* when the set was made, what hangs on the great tree was moved a hand's breadth out of its boughs (_vr/krampus/gen/bake.py) */
    { const t0 = village.things[GREAT - 1], out = q => { const x = q.x - t0.x, z = q.z - t0.z, k = .17 / Math.max(Math.hypot(x, z), .3); q.x += x * k; q.z += z * k; }; for (const l of [L.ball, L.wax, L.star]) for (const q of l) if (q.id === GREAT) out(q); L.out = out; }
    /* the chain of the great tree: it winds up seven times and hangs in small swags. The generator's own numbers */
    const t0 = village.things[GREAT - 1]; for (let i = 0; i < 620; i++) { const t = i / 620, a = t * TAU * 7.2, r = mix(3.45, .22, Math.pow(t, .95)); L.bead.push({ x: t0.x + Math.cos(a) * r, y: mix(1.5, 11.155, t) - Math.abs(Math.sin(a * 4)) * .16, z: t0.z + Math.sin(a) * r, id: GREAT }); } L.bead.forEach(L.out);
    return L;
  };

  /* --- the old pieces. A corner of the set belongs to one of them if it lies inside its small space, belongs to the same thing and is made of
     the same stuff (aN.w: twice the stuff, plus the page its picture is on). A triangle goes when all three of its corners do. In each tile what
     goes is moved to the end of the list, so that leaving it out costs nothing --- */
  X.find = () => {
    const L = X.L, C_ = .5, at = new Map(), key = (i, j, k) => (i + 100) + (j + 20) * 256 + (k + 100) * 32768;
    let last = null;
    /* a place, how far round it, its thing, the stuffs it may be made of (bits), and a finer test */
    const put = (x, y, z, r, id, stuff, fine) => { const q = { x, y, z, r2: r * r, id, stuff, fine, round: 0 }; last = q; for (let i = Math.floor((x - r) / C_); i <= Math.floor((x + r) / C_); i++) for (let j = Math.floor((y - r) / C_); j <= Math.floor((y + r) / C_); j++) for (let k = Math.floor((z - r) / C_); k <= Math.floor((z + r) / C_); k++) { const h = key(i, j, k), l = at.get(h); if (l) l.push(q); else at.set(h, [q]); } };
    for (const b of L.ball) { const r = b.r, R2 = b.id === GREAT ? (r * 1.17 + .012) ** 2 /* moving them stretched them a little */ : r * r * 1.06; put(b.x, b.y, b.z, r * 1.42, b.id, 10, (x, y, z) => y < r * 1.02 ? x * x + y * y + z * z < R2 : x * x + z * z < r * r * .13); }
    for (const b of L.bow) { const c = Math.cos(b.a), s = Math.sin(b.a), k = b.s; put(b.x, b.y - .1 * k, b.z, .36 * k, b.id, 10, (x, y, z) => Math.abs(x * c - z * s) < .27 * k && Math.abs(x * s + z * c) < .10 * k); }
    for (const b of L.gift) { const c = Math.cos(b.a), s = Math.sin(b.a), k = b.s / 1.5; put(b.x, b.y + .03, b.z, .44 * k, b.id, 10, (x, y, z) => Math.abs(x * c - z * s) < .40 * k && Math.abs(x * s + z * c) < .14 * k && Math.abs(y) < .16 * k); }
    for (const b of L.wax) put(b.x, b.y + b.h / 2, b.z, b.h / 2 + .036, b.id, 3, (x, y, z) => x * x + z * z < .0013 && Math.abs(y) < b.h / 2 + .004);
    for (const b of L.bulb) put(b.x, b.y, b.z, .145, b.id, 3, (x, y, z) => x * x + z * z < .0078);
    for (const b of L.bead) put(b.x, b.y, b.z, .078, b.id, 10);
    for (const b of L.star) { const c = Math.cos(b.a), s = Math.sin(b.a); put(b.x, b.y, b.z, .19, b.id, 10, (x, y, z) => Math.abs(x * s + z * c) < .06); }
    const tube = (c, len, r, id) => { const n = Math.max(2, Math.ceil(len / .12)); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); put(p.x, p.y, p.z, r, id, 3); last.round = 1; } };
    for (const g of L.rope) { const c = X.line(g.p); g.c = c; g.len = c.getLength(); tube(c, g.len, g.s * .36 + .03, g.id); }
    for (const g of L.ring) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, u = Math.cos(a) * g.r, v = Math.sin(a) * g.r; put(g.x + u * Math.cos(g.a) + .04 * Math.sin(g.a), g.y + v, g.z - u * Math.sin(g.a) + .04 * Math.cos(g.a), .075 * Math.sqrt(g.r / .3) + .045, g.id, 3); }
    const w = VkWorld.groups.get(village), near = new Uint8Array(1 << 23); for (const h of at.keys()) near[h] = 1; X.gone = 0;
    for (const t of w.list) { const m = t.m; if (m.material.name !== 'world') continue; const g = m.geometry, P = g.attributes.aP.array, N = g.attributes.aN.array, I = g.index.array, n = P.length / 4, mark = new Uint8Array(n); let any = 0;
      for (let v = 0; v < n; v++) { const x = P[v * 4] * Q_, y = P[v * 4 + 1] * Q_, z = P[v * 4 + 2] * Q_, h = key(Math.floor(x / C_), Math.floor(y / C_), Math.floor(z / C_)); if (!near[h]) continue; const l = at.get(h); const id = P[v * 4 + 3], st = 1 << (N[v * 4 + 3] >> 1); for (const q of l) { if (q.id !== id || !(q.stuff & st)) continue; const a = x - q.x, b = y - q.y, c = z - q.z; if (a * a + b * b + c * c > q.r2 || (q.fine && !q.fine(a, b, c))) continue; /* the core of a garland looks away from its middle: slats and cloth beside it do not */ if (q.round && a * N[v * 4] + b * N[v * 4 + 1] + c * N[v * 4 + 2] < 70 * Math.sqrt(a * a + b * b + c * c)) continue; mark[v] = 1; any = 1; break; } }
      if (!any) continue; const J = new I.constructor(I.length); let a = 0, b = I.length; for (let i = 0; i < I.length; i += 3) { if (mark[I[i]] && mark[I[i + 1]] && mark[I[i + 2]]) { b -= 3; J[b] = I[i]; J[b + 1] = I[i + 1]; J[b + 2] = I[i + 2]; } else { J[a++] = I[i]; J[a++] = I[i + 1]; J[a++] = I[i + 2]; } }
      if (a === I.length) continue; I.set(J); g.index.needsUpdate = true; X.cut.push({ g, keep: a, all: I.length }); X.gone += (I.length - a) / 3; }
  };
  /* the old pieces in or out */
  X.swap = on => { if (X.on === on) return; X.on = on; X.u.uTrim.value = on ? 1 : 0; for (const c of X.cut) c.g.setDrawRange(0, on ? c.keep : c.all); };
  /* every card of needles that was left (kn/snow_firs.js took those of the trees) was a twig of a garland: those tiles are not drawn at all */
  { const c0 = VkWorld.cull; VkWorld.cull = function (o) { c0.call(this, o); if (X.on && Stage.cur === village) for (const t of this.groups.get(village).list) if (t.m.material.name === 'leaf') t.m.visible = false; }; }
}
