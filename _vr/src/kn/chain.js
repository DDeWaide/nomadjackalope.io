/* ---------- The chain on his left wrist ----------
   Seen with his own eyes it is long. It hangs from the cuff with its weight, and it flies across a room, winds round a child like a
   scarf and draws it softly through the air into the sack. The rules stay the game's own: one child at a time, nothing happens to it,
   and bagged() counts it. Only the reach is new, and only in first person. */
const VkC = { st: 0, t: 0, dur: 1, b: 0, kid: null, aim: null, want: 0, reach: 7.5, links: null, glow: null, at: V(), d: 0, w: 0, r: 0, seen: [] };
{
  /* st: 0 hangs, 1 flies to a child, 2 winds round it, 3 draws it near, 4 into the sack, 5 settles, 6 flies past, 7 lies there and comes back, 8 goes round him, over their heads and through them */
  const LAG = 1.05; let PIT = .071, HANG = 11, MAX = 150, WIND = 2.25, fresh = 1, bx = 0, bz = 0, np = 0, gk = 0; const A = VkC.at, S0 = V(), T0 = V(), P = V(), Q = V(), side = V(), X = V(), Y = V(), Z = V(), m4 = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), UP = V(0, 1, 0), sc = V(1, 1, 1), NP = 72, pts = new Float32Array(NP * 3), len = new Float32Array(NP);
  let rope = [], old = [], lp = null; const ease = u => u * u * (3 - 2 * u), tier = () => VR.tier ? VR.tier.id : 'mid', yaw_ = a => Math.atan2(Math.sin(a), Math.cos(a));
  const buzz = (k, ms) => { if (VR.buzzHand) VR.buzzHand(0, k, ms); else if (VR.buzz) VR.buzz(k, ms); };

  VkC.make = () => {
    if (VkC.links) return; const id = tier(), k = { high: 1, mid: 1.35, low: 1.7 }[id] || 1.35, wire = .0095 * Math.min(k, 1.3), a = .0205 * k, h = .0235 * k, S = id === 'high' ? 20 : 12, N = id === 'high' ? 8 : 5; PIT = 2 * (a + h - wire) + .002; HANG = Math.max(6, Math.round(.78 / PIT)); MAX = Math.ceil((VkC.reach + .8 + 2.9) / PIT) + 4; rope = Array.from({ length: HANG + 1 }, () => V()); old = rope.map(() => V()); lp = new Float32Array(MAX * 3);
    /* one link: a bar bent round, worn bright where it hangs in the next one */
    const p = [], n = [], c = [], ix = []; for (let i = 0; i <= S; i++) { const t = i / S * TAU, ct = Math.cos(t), st = Math.abs(Math.sin(t)) < 1e-6 ? 0 : Math.sin(t), cx = ct * a, cy = st * a + Math.sign(st) * h, w = .78 + .5 * vnoise(i * .9, 3.1), worn = mix(1, 1.9, Math.pow(Math.abs(st), 7)); for (let j = 0; j <= N; j++) { const f = j / N * TAU, cf = Math.cos(f), sf = Math.sin(f), u = w * (cf < -.3 ? worn : 1); p.push(cx + ct * cf * wire, cy + st * cf * wire, sf * wire); n.push(ct * cf, st * cf, sf); c.push(.150 * u, .128 * u, .120 * u); if (i < S && j < N) { const q = i * (N + 1) + j, r = q + N + 1; ix.push(q, r, q + 1, r, r + 1, q + 1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); kinds(g, METAL); const m = VkC.links = new T.InstancedMesh(g, VkM.inst, MAX); m.frustumCulled = false; m.name = 'his chain'; scene.add(m);
    /* the child he will get glows softly along its edges */
    const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: `#include <skinning_pars_vertex>
    attribute vec4 aP; varying vec3 vN, vE;
    void main(){ mat4 m = modelMatrix; if (abs(aP.y - 9.) < .5) { /* the blanket hangs its own way (wee_wear.js) */ gl_Position = vec4(0., 0., -9., 1.); return; }
#ifdef USE_SKINNING
      m = getBoneMatrix(skinIndex.x); m[0][3] = 0.;
#endif
      vN = normalize(mat3(m) * normal); vec4 w = m * vec4(position, 1.); w.xyz += vN * .008; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: 'varying vec3 vN, vE; uniform float uK; void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(vec3(1., .62, .22) * (.10 + 1.25 * r * r) * uK, 1.); }' }); mt.userData.vr = { grade: false, grow: false, add: true }; mt.name = 'chosen'; VkC.mat = mt;
  };
  const dress = k => { const r = k && VkKids.get(k); if (!r) return false; let q = VkC.glow; if (!q) { q = VkC.glow = new T.SkinnedMesh(r[0].m.geometry, VkC.mat); q.bind(r[0].skel, new T.Matrix4()); q.bindMode = 'detached'; q.frustumCulled = false; q.boundingSphere = new T.Sphere(V(), 60); q.matrixAutoUpdate = false; q.renderOrder = 5; q.name = 'chosen'; scene.add(q); } q.geometry = r[0].m.geometry; q.skeleton = r[0].skel; return true; };
  /* drawn once while the title still says packing */
  VkC.early = w => { VkC.make(); if (w === 'in' && G.room && G.room.kids.length && dress(G.room.kids[0])) VkC.glow.visible = true; };
  VkC.show = on => { if (VkC.links) VkC.links.visible = on; if (!on) { if (VkC.glow) VkC.glow.visible = false; if (VkC.kid && VkC.kid.st === 'grab') done(VkC.kid); VkC.st = VkC.b = VkC.want = 0; VkC.kid = VkC.aim = null; } fresh = 1; };
  /* the game's own ending of a grab, at once: when a door or another view comes between */
  const done = k => { k.st = 'gone'; k.root.removeFromParent(); bagged(k); };

  /* --- who is it? What he looks at or points his left hand at, anywhere in the room --- */
  VkC.look = H => {
    const R_ = G.room; let b = null, bs = 1e9; if (R_ && G.mode === 'play' && !G.fade && (VkC.st === 0 || VkC.st === 5)) { const e = VR.me.eye, f = VR.me.look, h = H[0]; for (const k of R_.kids) { if (k.st === 'grab' || k.st === 'gone') continue; const d = Math.hypot(k.x - K.x, k.z - K.z); if (d > VkC.reach) continue; P.set(k.x, (k.y || 0) + .52 * k.size, k.z); Q.copy(P).sub(e).normalize(); let a = Math.acos(clamp(Q.dot(f), -1, 1)) * 1.1; if (h.on) { Q.copy(P).sub(h.ray.o).normalize(); a = Math.min(a, Math.acos(clamp(Q.dot(h.ray.d), -1, 1))); } if (a > (d < 2.8 ? 1.6 : .52)) continue; const s = a + d * .03 - (k === VkC.aim ? .10 : 0); if (s < bs) { bs = s; b = k; } } } if (b && b !== VkC.aim) buzz(.12, 12); VkC.aim = b; return b;
  };

  /* --- the throw --- */
  VkC.throw = H => {
    if (G.mode !== 'play' || G.fade) return; if (VkC.st && VkC.st !== 5 || K.atk && (K.atk.a.grab || VkMe.left > 0)) { VkC.want = 1.3; return; } VkC.want = 0; const k = VkC.aim || null, h = H[0]; VkC.kid = k; VkC.t = 0; S0.copy(A); if (VkMe.arm[0]) VkMe.arm[0].flick = 1; Snd.play('chain', { v: 1 }); Snd.play('swing', { v: .7 }); buzz(.55, 45);
    if (k) { VkC.st = 1; VkC.d = Math.hypot(k.x - A.x, k.z - A.z); VkC.dur = .13 + VkC.d * .032; k.gape = Math.max(k.gape, .5); VkC.lift = k.st === 'hid' && !(k.spot && k.spot.lie) ? .55 : 0; return; }
    /* nobody there: it goes where he points, falls, clatters and comes back */
    const l = VR.me.flat; if (h.on) P.copy(h.ray.d); else P.copy(VR.me.look); if (P.y > .25) P.copy(VR.me.look); const fl = Math.hypot(P.x, P.z) || 1; let r = P.y < -.12 ? Math.min(5.6, (A.y - K.y) / -P.y * fl) : 5.6, ux = P.x / fl, uz = P.z / fl; if (ux * l.x + uz * l.z < 0) { ux = l.x; uz = l.z; } r = Math.max(1.6, r); for (let q = .8; q < r; q += .3) { const o = { x: K.x + ux * q, z: K.z + uz * q, hit: 0 }; collide(cols(), o, .08, 1); if (o.hit) { r = Math.max(1.2, q); break; } }
    T0.set(K.x + ux * r, 0, K.z + uz * r); T0.y = G.floorAt(T0.x, T0.z) + .035; VkC.d = r; VkC.st = 6; VkC.dur = .16 + r * .03; VkC.lift = 0; if (!G.room) hint('The children are indoors. Look for a lit house with a star.');
  };

  /* --- round him, like a rope over a herd: whoever stands in its way is struck as it passes --- */
  VkC.whirl = () => { VkC.st = 8; VkC.t = 0; VkC.dur = 1.02; VkC.r = 0; VkC.seen.length = 0; VkC.w = VkC.w0 = -VR.me.yaw - 2.4; buzz(.5, 700); };
  const round = (u, k) => { const w0 = VkC.w, w = VkC.w = VkC.w0 + TAU * 2.1 * ease(clamp(u * 1.06)); VkC.r = (G.room ? 2.3 : 3.05) * sstep(.05, .26, u) * (1 - sstep(.80, .98, u)); if (VkC.r < .8) return; for (const f of foes.slice()) { if (!f.standing || VkC.seen.includes(f)) continue; const x = f.x - A.x, z = f.z - A.z, q = Math.hypot(x, z); if (q > VkC.r + .35 || q < .2) continue; const s = Math.min(1, Math.pow(q / VkC.r, 1.1)), a = Math.atan2(z, x), n0 = yaw_(a - w0 + LAG * s), n1 = yaw_(a - w + LAG * s); if (n0 > 0 && n1 <= 0 && n0 - n1 < 2) { VkC.seen.push(f); P.set(-z / q * .8 + x / q * .55, 0, x / q * .8 + z / q * .55).normalize(); VkB.hitOne(f, 2, P, 5.4, ['armL', 'armR', 'head', 'legL', 'legR'], .8, 0, 1.28); buzz(1, 60); } } };

  /* --- time goes on with the game's own clock --- */
  VkC.step = dt => {
    const k = VkC.kid; if (VkC.want > 0 && (VkC.want -= dt) > 0 && !K.atk && (!VkC.st || VkC.st === 5)) { VkC.want = 0; VkC.throw(VR.hand3); return; } if (!VkC.st) return; VkC.t += dt; const over = VkC.t >= VkC.dur; if (k && k.st === 'grab' && (G.fade || G.room !== k.room)) { done(k); VkC.kid = null; VkC.st = 5; VkC.t = 0; return; }
    if (VkC.st === 1) { if (k.st === 'gone' || k.st === 'grab' || G.room !== k.room) { VkC.kid = null; VkC.st = 5; VkC.t = 0; } else if (over) { VkC.st = 2; VkC.t = 0; VkC.dur = .19; k.from = V().copy(k.root.position); k.st = 'grab'; k.g = 0; k.squeal(.75); G.seen.grab = 1; Snd.play('chain', { v: 1 }); buzz(.9, 70); } }
    else if (VkC.st === 2) { k.g = 0; if (over) { VkC.st = 3; VkC.t = 0; VkC.dur = .42 + VkC.d * .066; Snd.play('chain', { n: 2, v: .8 }); buzz(.35, VkC.dur * 900); } }
    else if (VkC.st === 3) { k.g = .02; if (over) { VkC.st = 4; VkC.t = 0; VkC.dur = .42; } }
    else if (VkC.st === 4) { if (k.st === 'gone') { VkC.kid = null; VkC.st = 5; VkC.t = 0; buzz(.8, 60); } else k.g = over ? .7 : .04; }
    else if (VkC.st === 5) { if (VkC.b <= 0) { VkC.st = 0; VkC.t = 0; } }
    else if (VkC.st === 6) { if (over) { VkC.st = 7; VkC.t = 0; VkC.dur = .62; Snd.play('chain', { v: 1 }); Snd.play(G.room ? 'knock' : 'step', { v: .45 }); buzz(.5, 50); Bits.burst(G.room ? 3 : 2, T0, UP, G.room ? 3 : 12, 1.7, .9, G.room ? .012 : .028, .5); } }
    else if (VkC.st === 7) { if (over) { VkC.st = 5; VkC.t = 0; } }
    else if (VkC.st === 8) { round(clamp(VkC.t / VkC.dur)); if (over) { VkC.st = 5; VkC.t = 0; } }
  };

  /* --- the child on its way. It keeps its size until it is near, then it is as small as a kitten, and slips into the sack --- */
  VkC.carry = (q, beside, hand) => {
    if (q !== VkC.kid || VkC.st < 2 || VkC.st > 4) return false; const r = q.root, u = clamp(VkC.t / VkC.dur), t = U.uTime.value, l = VR.me.flat, face = Math.atan2(K.x - q.from.x, K.z - q.from.z); let z = q.size; Q.set(hand.x + l.x * .30, Math.min(hand.y - .50, VR.me.eye.y - .95), hand.z + l.z * .30);
    if (VkC.st === 2) { r.position.copy(q.from); r.position.y += .05 * Math.sin(u * Math.PI); q.look = yaw_(face - q.rot); r.rotation.set(0, q.rot + q.look * ease(u), 0); }
    else if (VkC.st === 3) { const e = Math.pow(ease(u), .85), up = VkC.lift ? Math.max(0, 1 - e) * VkC.lift * sstep(0, .22, u) : 0; r.position.lerpVectors(q.from, Q, e); r.position.y += up + (.22 + .05 * VkC.d) * Math.sin(Math.PI * Math.min(1, e * 1.04)); z *= mix(1, .5, sstep(.50, 1, e)); r.rotation.set(-.20 * Math.sin(Math.PI * u), q.rot + q.look + Math.sin(t * 2.6) * .10, Math.sin(t * 5.2) * .07); }
    else { const e = ease(u), a = 1 - e; beside(P, -1.0, -1.15, .55); beside(X, -.55, -.90, -.62); r.position.set(Q.x * a * a + P.x * 2 * a * e + X.x * e * e, Q.y * a * a + P.y * 2 * a * e + X.y * e * e, Q.z * a * a + P.z * 2 * a * e + X.z * e * e); z *= mix(.5, .32, e); r.rotation.set(0, q.rot + q.look + e * 1.1, Math.sin(t * 5) * .06); }
    r.scale.setScalar(z); q.b.position.y += (.42 - q.b.position.y) * .2; q.b.rotation.x *= .8; const w = Math.sin(t * 9.5); q.aL.rotation.set(0, 0, 2.15 + w * .30); q.aR.rotation.set(0, 0, -2.15 + w * .30); q.lL.rotation.x = Math.sin(t * 8) * .55; q.lR.rotation.x = -Math.sin(t * 8) * .55; q.head.rotation.x = -.14 + Math.sin(t * 6) * .08; return true;
  };

  /* --- where each link is --- */
  const add = (x, y, z) => { const o = np * 3; pts[o] = x; pts[o + 1] = y; pts[o + 2] = z; len[np] = np ? len[np - 1] + Math.hypot(x - pts[o - 3], y - pts[o - 2], z - pts[o - 1]) : 0; np++; };
  /* from the cuff to a place, thrown: up over an arc, a little round the side, with coils that open on the way. e: how much of the way is out */
  const free = (x, y, z, e, arc, lat, coil, n) => { X.set(x - A.x, 0, z - A.z); const d = X.length() || 1; side.set(X.z / d, 0, -X.x / d); for (let i = 0; i < n; i++) { const s = i / (n - 1), q = s * e, h = arc * 4 * q * (1 - q), w = lat * Math.sin(Math.PI * q), c = coil * Math.sin(Math.PI * s), f = s * d * 3.1 - VkC.t * 21; add(mix(A.x, x, q) + side.x * (w + c * Math.cos(f)), mix(A.y, y, q) + h + c * Math.sin(f), mix(A.z, z, q) + side.z * (w + c * Math.cos(f))); } };
  const wound = (k, w, tight) => { const c = k.root.position, z = k.root.scale.x, r0 = z * mix(.27, .218, tight), f0 = Math.atan2(A.z - c.z, A.x - c.x) + Math.PI / 2, n = Math.max(2, Math.round(40 * w)); for (let i = 1; i < n && np < NP; i++) { const u = i / 39 * WIND, f = f0 + u * TAU, r = r0 - z * .016 * u; add(c.x + Math.cos(f) * r, c.y + z * (.42 + .085 * u), c.z + Math.sin(f) * r); } };
  const touch = k => { const c = k.root.position, z = k.root.scale.x, f = Math.atan2(A.z - c.z, A.x - c.x) + Math.PI / 2, r = z * .22; return P.set(c.x + Math.cos(f) * r, c.y + z * .42, c.z + Math.sin(f) * r); };

  VkC.draw = (dt, arm, me) => {
    const c = VkC.links, st = VkC.st, k = VkC.kid, h = Math.min(dt, .03); if (!c) return; if (arm.on) A.set(0, -.128, .060).applyMatrix4(arm.fore.matrixWorld); c.visible = arm.on || st > 0; if (!c.visible) { fresh = 1; return; }
    /* what hangs from the cuff: weight and swing */
    { const dx = me.x - bx, dz = me.z - bz; bx = me.x; bz = me.z; if (fresh || A.distanceTo(rope[0]) > 1.5) { fresh = 0; for (let i = 0; i <= HANG; i++) { rope[i].set(A.x, A.y - i * PIT, A.z); old[i].copy(rope[i]); } } const g = 9.8 * h * h; for (let i = 1; i <= HANG; i++) { const p = rope[i], o = old[i]; p.x += dx; p.z += dz; o.x += dx; o.z += dz; const x = p.x, y = p.y, z = p.z; p.x += (x - o.x) * .978; p.y += (y - o.y) * .978 - g; p.z += (z - o.z) * .978; o.set(x, y, z); } rope[0].copy(A); old[0].copy(A); { const e = VR.me.eye; for (let i = 1; i <= HANG; i++) { X.copy(rope[i]).sub(e); const q = X.length(); if (q < .38) { rope[i].copy(e).addScaledVector(X, .38 / (q || 1)); old[i].copy(rope[i]); } } } /* never before his eyes */
      for (let q = 0; q < 8; q++) for (let i = 1; i <= HANG; i++) { const a = rope[i - 1], b = rope[i]; X.copy(b).sub(a); const l = X.length() || 1e-4, e = (l - PIT) / l; if (i === 1) b.addScaledVector(X, -e); else { a.addScaledVector(X, e * .5); b.addScaledVector(X, -e * .5); } } for (let i = 1; i <= HANG; i++) { const a = rope[i - 1], b = rope[i]; X.copy(b).sub(a); const l = X.length(); if (l > PIT) b.copy(a).addScaledVector(X, PIT / l); } }
    /* what flies: a line through the air, and the links set along it from its end */
    np = 0; const u = clamp(VkC.t / VkC.dur), d = VkC.d, arc = .08 + .055 * d + (VkC.lift || 0) * .9; if (st === 1) { touch(k); free(P.x, P.y, P.z, 1 - Math.pow(1 - u, 1.35), arc, -.07 * d, .17 * (1 - u) + .015, 30); } else if (st === 2) { touch(k); const v = 1 - u; free(P.x, P.y, P.z, 1, arc * v * v, -.07 * d * v, .015 + .05 * v * Math.sin(u * 9), 30); wound(k, u, u); }
    else if (st === 3) { touch(k); free(P.x, P.y, P.z, 1, .02 * Math.sin(VkC.t * 55) * (1 - u), 0, .006, 30); wound(k, 1, 1); } else if (st === 4) { touch(k); const w = 1 - sstep(.0, .42, u); if (w > .02) { free(P.x, P.y, P.z, 1, -.10 * u, 0, .02 * u, 30); wound(k, w, w); } else free(P.x, P.y, P.z, 1 - sstep(.42, .8, u), -.25, 0, .02, 30); } else if (st === 5) { X.copy(rope[HANG]); free(X.x, X.y, X.z, 1, 0, 0, 0, 12); }
    else if (st === 6) free(T0.x, T0.y, T0.z, 1 - Math.pow(1 - u, 1.3), .10 + .07 * d, -.05 * d, .17 * (1 - u) + .01, 30); else if (st === 7) { const e = ease(clamp((u - .2) / .8)), x = mix(T0.x, A.x, e), z = mix(T0.z, A.z, e); for (let i = 0; i < 30; i++) { const s = i / 29, qx = mix(A.x, x, s), qz = mix(A.z, z, s), f = Math.pow(1 - s, 3 + 2 * (1 - e)), y = mix(G.floorAt(qx, qz) + .035, A.y, f * (1 - e * .0)); add(qx + Math.sin(s * 9 + d) * .06 * s * (1 - e), mix(y, A.y - .5 * s, e * e * e), qz + Math.cos(s * 8 + d) * .06 * s * (1 - e)); } }
    if (st === 8 && VkC.r > .05) for (let i = 0; i < 40; i++) { const s = i / 39, f = VkC.w - LAG * s, r = VkC.r * Math.pow(s, .91), low = K.y + 1.30; add(A.x + Math.cos(f) * r, mix(A.y, low, Math.pow(s, .8)) + Math.sin(s * 11 - VkC.t * 30) * .035 * s, A.z + Math.sin(f) * r); }
    const fly = np > 1, L = fly ? len[np - 1] : 0; VkC.b = st >= 1 && st <= 3 || st === 6 || st === 8 && u < .93 || st === 7 && u < .8 || st === 4 && u < .5 ? Math.min(1, VkC.b + dt / .09) : Math.max(0, VkC.b - dt / .26); const b = fly ? ease(VkC.b) : 0; if (!fly) VkC.b = 0;
    let n = Math.min(MAX, b > .02 ? Math.max(HANG, Math.floor(L / PIT)) : HANG), j = np - 1; for (let i = 0; i < n; i++) { const o = i * 3; let hx = A.x, hy = A.y, hz = A.z; if (i < HANG) { const p = rope[HANG - i], q = rope[HANG - i - 1]; hx = (p.x + q.x) / 2; hy = (p.y + q.y) / 2; hz = (p.z + q.z) / 2; } if (b > 0) { const s = Math.max(0, L - (i + .5) * PIT); while (j > 1 && len[j - 1] > s) j--; const f = clamp((s - len[j - 1]) / (len[j] - len[j - 1] || 1)), q = j * 3; hx = mix(hx, mix(pts[q - 3], pts[q], f), b); hy = mix(hy, mix(pts[q - 2], pts[q + 1], f), b); hz = mix(hz, mix(pts[q - 1], pts[q + 2], f), b); } lp[o] = hx; lp[o + 1] = hy; lp[o + 2] = hz; }
    /* when it goes round over his head it keeps clear of his eyes: iron a hand's breadth from the face makes anybody flinch */
    if (st === 8 && b > 0) { const e = VR.me.eye, R_ = .62; for (let i = 0; i < n; i++) { const o = i * 3, x = lp[o] - e.x, y = lp[o + 1] - e.y, z = lp[o + 2] - e.z, d_ = Math.hypot(x, y, z); if (d_ >= R_) continue; const f = mix(1, R_ * (.68 + .32 * d_ * d_ / (R_ * R_)) / Math.max(d_, .03), b * (1 - Math.pow(i / Math.max(1, n - 1), 6))); lp[o] = e.x + x * f; lp[o + 1] = e.y + y * f; lp[o + 2] = e.z + z * f; } }
    for (let i = 0; i < n; i++) { const o = i * 3, p = Math.max(0, i - 1) * 3, q = Math.min(n - 1, i + 1) * 3; Y.set(lp[p] - lp[q], lp[p + 1] - lp[q + 1], lp[p + 2] - lp[q + 2]); if (Y.lengthSq() < 1e-8) Y.set(0, 1, 0); Y.normalize(); X.set(.35, .12, 1); if (Math.abs(X.dot(Y)) > .97) X.set(1, 0, 0); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); m4.makeBasis(X, Y, Z); qa.setFromRotationMatrix(m4); qb.setFromAxisAngle(UP, i % 2 * 1.5 + .2); qa.multiply(qb); const s = i ? 1 : 1.35; m4.compose(P.set(lp[o], lp[o + 1], lp[o + 2]), qa, sc.set(s, s, s)); c.setMatrixAt(i, m4); }
    c.count = n; c.instanceMatrix.needsUpdate = true;
    /* the glow on the chosen one */
    { const a = VkC.aim || (st === 1 ? k : null), on = a && dress(a); gk += ((on ? 1 : 0) - gk) * (1 - Math.exp(-dt * 9)); const q = VkC.glow; if (q) { q.visible = !!on && gk > .03; VkC.mat.uniforms.uK.value = gk * (.62 + .22 * Math.sin(U.uTime.value * 4.2)); } if (!on) gk = 0; }
  };
  /* the game's clock carries the chain too */
  { const step0 = step; step = real => { step0(real); if (VkMe.on && G.mode !== 'pause') VkC.step(Math.min(real, .05) * G.scale); }; }
  { const hint0 = hint; hint = t => hint0(vkFirst.on ? t.replace(/^Get close to a child.*$/, 'Look at a child, or point your left hand, and squeeze the grip').replace(/^Squeeze the grip to put.*$/, 'Squeeze the grip: the chain flies across the room and fetches the child') : t); }
}
