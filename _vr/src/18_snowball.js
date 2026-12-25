/* ---------- Snow in the hand ----------
   The first thing everybody does in snow is to pick some up and throw it. In first person: a hand that hangs down or reaches for the ground, and a
   squeeze of the grip. A handful comes up, half a second later (or with the trigger, or when the other hand helps) it is pressed into a ball, and
   letting go throws it as fast and as far as the hand moves. In god mode a giant's ball grows at the tip of the stick (15_touch.js) while the
   grip is held, and a flick throws it. Before the snow it is leaves.
   Nothing breaks, nobody is hurt, nothing counts. As long as a squeeze belongs to the snow the game does not hear of it; whether it may is the
   game's to say, and in doubt it says no. PC only (tier high). What a game gives, first.snow (kn/zz_ball.js, fp/zz_ball.js):
     where()          something that changes when he is in another place. null: no snow here
     scene()          where to draw it
     kind()           'snow' or 'leaf': what lies on the ground
     may(h, god)      h: his hand, or the tip of the stick {p}. May this squeeze be snow?
     floor(x, z)      the height of the ground
     palm(h, r, p, q) sets the middle p and the turn q of a ball with radius r in his hand. x looks away from the palm, -z along the fingers
     skin(i)          meshes of this hand on which white stays for a moment, and which way the palm looks: [[mesh, x, y, z], ...]
     scoop(x, z, w)   the place where some was taken away
     hit(o)           does o (p, was, v, r, big, from) touch something? Sets o.n, o.on_ (what: 'ground' 'wall' 'body' 'boughs' 'fire'), o.who, o.thing, o.flat (a flat wall)
     land(o)          the world answers
     fresh()          once a picture, while there is snow about: colours of the air and the like
     paint            { lump, crumb, air, leaf }: makes the materials out of the shapes in here
   All of it is three draws: what is round or flat, crumbs, powder (leaves instead of them in autumn), and none while there is nothing to see. */
const snow = VR.snow = { hands: null, thrown: 0, landed: 0, last: null };
{
  const MAXB = 18, MAXC = 240, MAXA = 46, MAXL = 72, rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const rich = () => !!(VR.tier && VR.tier.id === 'high'), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), qa = new Q4(), qb = new Q4(), ma = new M4(), eu = new THREE.Euler(), UP = new V3(0, 1, 0), XX = new V3(1, 0, 0);
  const now = { W: null, persp: '', at: undefined, scene: null, first: true, S: 1, kind: 'snow' };

  /* ---------- shapes, for the games' materials ----------
     A ball is a round thing with lumps in it. aS: its number, how firmly it is pressed, how flat and ragged it lies (0: it does not lie), how much
     of it has gone. aT: how thick it lies. A handful is loose and flat on the side of the palm; pressed it is round and has the prints of four
     fingers and a thumb */
  snow.NOISE = `float sbH(vec3 p) { p = fract(p * .3183099 + vec3(.1, .13, .17)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 sbD(vec3 x) { vec3 p = floor(x), w = fract(x), u = w * w * (3. - 2. * w), du = 6. * w * (1. - w); float a = sbH(p), b = sbH(p + vec3(1., 0., 0.)), c = sbH(p + vec3(0., 1., 0.)), d = sbH(p + vec3(1., 1., 0.)), e = sbH(p + vec3(0., 0., 1.)), f = sbH(p + vec3(1., 0., 1.)), g = sbH(p + vec3(0., 1., 1.)), h = sbH(p + vec3(1.)), k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h; return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
`;
  snow.VERT = snow.NOISE + `attribute vec4 aS; attribute float aT; varying vec3 vSbO, vSbX, vSbY; varying vec4 vSbS;
vec3 sbShape(vec3 d) { float n1 = sbD(d * 1.7 + aS.x).x - .5, n2 = sbD(d * 3.9 + aS.x * 1.31).x - .5;
  if (aS.z <= 0.) { float L = 1. - aS.y, n3 = sbD(d * 8.7 + aS.x * .77).x - .5, R = 1. + n1 * mix(.20, .95, L) + n2 * mix(.15, .50, L) + n3 * mix(.08, .13, L), f = atan(d.x, .0001 - d.z);
    float g = smoothstep(-.7, .0, f) * smoothstep(2.3, 1.5, f) * smoothstep(.98, .72, abs(d.y)) * pow(.5 + .5 * cos(d.y * 13.2 + .6), 1.6); vec3 t = d - vec3(.42, .86, -.22); R -= aS.y * (g * .19 + .22 * exp(-dot(t, t) * 8.)); vec3 p = d * R; p.x *= d.x < 0. ? mix(1., .48, L) : 1.; return p; }
  float r = length(d.xz); vec2 u = d.xz / max(r, 1e-4); float e1 = sbD(vec3(u * 1.7, aS.x)).x, e2 = smoothstep(.40, .90, sbD(vec3(u * 3.4, aS.x * 1.7)).x), e3 = sbD(vec3(d.xz * 7., aS.x * 2.3)).x - .5;
  float R = mix(.86, mix(1. + n1 * .30, .62 + .42 * e1 + .62 * e2 * e2 + .34 * e3, aS.z), smoothstep(.30, .95, r)) * (1. - aS.w * (.30 + .60 * e1));
  float y = pow(max(d.y, 0.), 1. + aS.z) * mix(1. + n2 * .5, .30 + sbD(vec3(d.xz * 2.6, aS.x + 3.)).x + .75 * sbD(vec3(d.xz * 6.1, aS.x + 5.)).x, .3 + .7 * aS.z); return vec3(u.x * r * R, y * aT * (1. - aS.w), u.y * r * R); }
`;
  /* gives sbP_, the corner, and objectNormal */
  snow.BODY = `vec3 sbP_, objectNormal; { vec3 d_ = normalize(position), a_ = normalize(cross(d_, abs(d_.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b_ = cross(d_, a_); sbP_ = sbShape(d_); objectNormal = normalize(cross(sbShape(normalize(d_ + a_ * .06)) - sbP_, sbShape(normalize(d_ + b_ * .06)) - sbP_) + d_ * 1e-5); vSbO = sbP_; vSbS = aS; vSbX = normalize(instanceMatrix[0].xyz); vSbY = normalize(instanceMatrix[1].xyz); }`;
  /* the grain bends the light, pits are darker and bluer, and a few crystals flash as the head moves */
  snow.FRAG = snow.NOISE + `varying vec3 vSbO, vSbX, vSbY; varying vec4 vSbS;
vec3 sbGrain(vec3 N, vec3 E, vec3 L, out float pit, out float spark) { vec3 w = fwidth(vSbO); float px = max(w.x, max(w.y, w.z)), k = 1. - smoothstep(.022, .075, px), k2 = 1. - smoothstep(.010, .034, px); vec4 a = sbD(vSbO * 9. + vSbS.x), b = sbD(vSbO * 23. + vSbS.x), c = sbD(vSbO * 51. + vSbS.x);
  vec3 g = a.yzw * (.34 * k) + b.yzw * (.30 * k) + c.yzw * (.24 * k2); g = vSbX * g.x + vSbY * g.y + cross(vSbX, vSbY) * g.z; pit = mix(.72, clamp(a.x * .45 + b.x * .35 + c.x * .30, 0., 1.), k);
  vec3 q = vSbO * 34. + vSbS.x, i = floor(q), h = vec3(sbH(i + .3), sbH(i + 7.7), sbH(i + 19.1)); spark = step(.80, h.x) * smoothstep(.976, .998, abs(dot(normalize(vec3(h.y, h.z, fract(h.x * 57.)) * 2. - 1.), normalize(E + L)))) * smoothstep(.46, .16, length(fract(q) - .5)) * k;
  return normalize(N - (g - N * dot(g, N))); }
`;
  /* the giant's lantern (14_lamp.js) on snow: C its colour */
  snow.LAMP = (P, N, C) => `(vrLampC.w > 0. ? ${C} * vrLampC.rgb * vrLampC.w * clamp(dot(${N}, normalize(vrLamp.xyz - ${P})) * .62 + .38, 0., 1.) * .9 * smoothstep(5.4, .8, distance(vrLamp.xyz, ${P}) / vrLamp.w) / (1. + 1.1 * dot(vrLamp.xyz - ${P}, vrLamp.xyz - ${P}) / (vrLamp.w * vrLamp.w)) : vec3(0.))`;
  /* powder and steam: a soft cloud with holes in it that opens and thins. aP: middle, size. aQ: how thick, its number, 1 for steam, the height of the ground, into which it fades. LIGHT: vec3 sbAir(vec3 P, float steam) */
  snow.AIR = light => ({ vertexShader: `attribute vec4 aP, aQ; varying vec2 vU; varying vec4 vC; varying vec2 vQ; ${light}
void main() { vU = position.xy * 2.; vQ = aQ.xy; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float a = aQ.y * 40., s = sin(a), k = cos(a), n = smoothstep(.16, .55, -c.z); vQ.x *= n; vec2 e = vec2(k * position.x - s * position.y, s * position.x + k * position.y) * aP.w; vC = vec4(sbAir(aP.xyz, aQ.z), (aP.y + dot(e, vec2(viewMatrix[1][0], viewMatrix[1][1])) - aQ.w) / (aP.w * .30)); c.xy += e; gl_Position = projectionMatrix * c; if (aQ.x * n < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec2 vQ; uniform sampler2D uNoise; void main() { float d = length(vU); if (d > 1. || vC.w < 0.) discard; vec2 q = vU * .13 + vQ.y * vec2(3.1, 7.7); float n = texture2D(uNoise, q).g * .6 + texture2D(uNoise, q * 3.1).b * .4, a = smoothstep(1., .1, d + (n - .5) * 1.25) * smoothstep(1., .72, d) * smoothstep(0., 1., vC.w) * vQ.x; gl_FragColor = vec4(vC.rgb * (.82 + .36 * n), a); }` });

  const lumpGeo = () => { const g0 = new THREE.IcosahedronGeometry(1, 10), P = g0.attributes.position, m = new Map(), p = [], ix = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e4)).join(); let j = m.get(k); if (j === undefined) { j = p.length / 3; m.set(k, j); p.push(P.getX(i), P.getY(i), P.getZ(i)); } ix.push(j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.slice(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; };
  /* a crumb is a broken lump: faces and edges, a little softened, and never a pearl */
  const bitGeo = () => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, k = new Map(), n0 = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), id = [x, y, z].map(v => Math.round(v * 1e3)).join(); let q = k.get(id); if (!q) k.set(id, q = rr(.50, 1.30)); n0.push(x, y, z); P.setXYZ(i, x * q * 1.12, y * q * .74, z * q); } g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { v1.set(N.getX(i) * .62 + n0[i * 3] * .38, N.getY(i) * .62 + n0[i * 3 + 1] * .38, N.getZ(i) * .62 + n0[i * 3 + 2] * .38).normalize(); N.setXYZ(i, v1.x, v1.y, v1.z); } return g; };
  /* a birch leaf: pointed, a little folded along its middle, on a short stalk */
  const leafGeo = () => { const p = [], n = [], ix = [], c = [], S = [[0, .0], [.16, .10], [.42, .30], [.40, .52], [.24, .78], [.0, 1.06]], row = S.length; for (let i = 0; i < row; i++) for (const s of [-1, 0, 1]) { const w = S[i][0] * s, y = S[i][1] - .45; p.push(w * .82, Math.abs(w) * .30 + .10 * (y * y), y); n.push(-s * .30, 1, 0); const d = s ? 1 : .62; c.push(d, d, d); } for (let i = 0; i < row - 1; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const b = p.length / 3; p.push(-.012, 0, -.45, .012, 0, -.45, .02, .05, -.78); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); c.push(.5, .5, .5, .5, .5, .5, .4, .4, .4); ix.push(b, b + 1, b + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; };

  /* ---------- the draws of one game ---------- */
  const sets = new Map();
  const make = W => {
    let D = sets.get(W); if (D) return D; const dyn = a => { a.setUsage(THREE.DynamicDrawUsage); return a; }, crowd = (g, m, n, name) => { const o = new THREE.InstancedMesh(g, m, n); dyn(o.instanceMatrix); o.frustumCulled = false; o.count = 0; o.visible = false; o.castShadow = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.userData.vkR = -1; o.name = name; return o; };
    D = { all: [] }; { const g = lumpGeo(); D.aS = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4)); D.aT = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXB), 1)); g.setAttribute('aS', D.aS); g.setAttribute('aT', D.aT); D.lump = crowd(g, W.paint.lump(), MAXB, 'snowballs'); } D.crumb = crowd(bitGeo(), W.paint.crumb(), MAXC, 'snow crumbs'); D.all.push(D.lump, D.crumb);
    { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); D.aP = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4)); D.aQ = dyn(new THREE.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4)); g.setAttribute('aP', D.aP); g.setAttribute('aQ', D.aQ); g.instanceCount = 0; const m = D.air = new THREE.Mesh(g, W.paint.air()); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; m.matrixAutoUpdate = false; m.userData.vkR = -1; m.name = 'snow powder'; D.all.push(m); }
    if (W.paint.leaf) { D.leaf = crowd(leafGeo(), W.paint.leaf(), MAXL, 'leaves in the hand'); D.leaf.setColorAt(0, new THREE.Color(1, 1, 1)); dyn(D.leaf.instanceColor); D.all.push(D.leaf); } sets.set(W, D); return D;
  };
  /* while the title still says packing: made, compiled, drawn once (VIEWS.md, first.early) */
  snow.early = W => { if (!rich()) return []; const D = make(W); for (const m of D.all) { if (m.isInstancedMesh) { m.count = 1; m.setMatrixAt(0, ma.makeScale(.01, .01, .01)); } else m.geometry.instanceCount = 1; m.visible = true; } cook(); return D.all.slice(); };

  /* ---------- sounds, made once ---------- */
  let snd = null; const RATE = 24000;
  const cook = async () => {
    if (snd || !window.AudioBuffer) return; snd = {}; const R = {}; const box = y => { const b = new AudioBuffer({ numberOfChannels: 1, length: y.length, sampleRate: RATE }); let m = 1e-9; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] *= .8 / m * Math.min(1, i / 12, (y.length - i) / 200); b.copyToChannel(y, 0); return b; }, T = s => new Float32Array(s * RATE | 0);
    /* noise through a band that glides from f0 to f1 */
    const band = (y, at, len, f0, f1, q, env, k) => { let z1 = 0, z2 = 0; const i0 = at * RATE | 0, n = Math.min(y.length - i0, len * RATE | 0), r = 1 / q; for (let i = 0; i < n; i++) { const t = i / n, g = Math.tan(Math.PI * (f0 + (f1 - f0) * t) / RATE), d = 1 / (1 + g * (g + r)), a = d * (z1 + g * (rnd() * 2 - 1 - z2)), b = z2 + g * a; z1 = 2 * a - z1; z2 = 2 * b - z2; y[i0 + i] += a * r * env(t) * k; } };
    const grain = (y, at, f, tau, k) => { const i0 = at * RATE | 0, w = Math.PI * 2 * f / RATE, d = Math.exp(-1 / (tau * RATE)); let e = k; for (let i = 0; i < tau * RATE * 5 && i0 + i < y.length; i++) { y[i0 + i] += Math.sin(i * w) * e; e *= d; } };
    const rain = (y, at, len, n, lo, hi, k, sink = 1) => { for (let i = 0; i < n; i++) grain(y, at + Math.pow(rnd(), sink) * len, rr(lo, hi), rr(.0004, .0022), k * Math.pow(rnd(), 2.2)); };
    R.grab = [3, () => { const y = T(.30); band(y, 0, .20, 900, 1700, 1.1, t => Math.sin(Math.PI * Math.pow(t, .6)) * (.4 + .6 * rnd()), .5); rain(y, 0, .22, 260, 900, 5200, .55); return box(y); }];
    R.press = [3, () => { const y = T(.34); let at = .01, g = rr(.0052, .0070); while (at < .24) { const k = Math.sin(Math.PI * at / .25), f = rr(880, 1120) * (1 + at); grain(y, at, f, .0022, k); grain(y, at, f * 1.9, .0014, k * .5); grain(y, at, 330, .003, k * .5); at += g * rr(.7, 1.3); g *= 1.012; } rain(y, 0, .26, 160, 1500, 6000, .4); return box(y); }];
    R.hit = [4, () => { const y = T(.42); grain(y, .002, rr(105, 140), .020, 1.0); grain(y, .002, 230, .012, .7); band(y, 0, .17, 1300, 480, .9, t => Math.pow(1 - t, 2.2), 4.2); band(y, 0, .06, 3300, 2200, .8, t => 1 - t, 1.2); rain(y, .03, .34, 150, 1200, 5600, .45, 1.6); return box(y); }];
    R.big = [2, () => { const y = T(1.3); grain(y, .002, 58, .075, 1.2); grain(y, .004, 96, .05, .9); band(y, 0, .38, 720, 170, .8, t => Math.pow(1 - t, 1.7), 5.0); band(y, .02, .98, 1500, 560, .7, t => Math.pow(1 - t, 2.4) * Math.min(1, t * 12), 2.4); rain(y, .05, 1.1, 460, 700, 4600, .5, 1.7); return box(y); }];
    R.pot = [2, () => { const y = T(1.0), k = rr(.96, 1.05); for (const [f, t, a] of [[392, .16, 1], [1035, .11, .7], [1880, .07, .45], [2910, .04, .3], [4300, .02, .2]]) { grain(y, .002, f * k, t, a); grain(y, .002, f * k * 1.006, t * .8, a * .5); } band(y, 0, .06, 1600, 700, .9, t => 1 - t, .5); return box(y); }];
    R.hiss = [1, () => { const y = T(1.1); band(y, 0, 1.05, 5200, 3300, .9, t => Math.min(1, t * 26) * Math.pow(1 - t, 1.7) * (.75 + .25 * rnd()), 1); rain(y, 0, .8, 150, 2200, 7200, .5, 1.4); return box(y); }];
    for (const k in R) { const L = []; for (let i = 0; i < R[k][0]; i++) { L.push(R[k][1]()); await VR.breath(); } snd[k] = L; }
  };
  const say = snow.say = (k, x, y, z, v = 1, r = 1, ref = 2) => { const L = snd && snd[k]; if (!L || !VR.soundAt) return; const n = VR.soundAt(x, y, z, { v, ref, hold: 1.2 }); if (!n || !n.context) return; const s = n.context.createBufferSource(); s.buffer = L[rnd() * L.length | 0]; s.playbackRate.value = r * rr(.93, 1.08); s.connect(n); s.onended = () => s.disconnect(); s.start(); };

  /* ---------- what there is ---------- */
  const H = snow.hands = [0, 1].map(i => ({ i, st: 0, k: 0, kind: 'snow', big: false, t: 0, press: 0, want: 0, r: 0, seed: 0, rise: 1, from: new V3(), p: new V3(), q: new Q4(), last: new V3(), after: 0, shed: 0, tick: 0, own: 0, ownT: 0, sv: [0, 0, 0, 0, 0], tv: new V3(), hp: Array.from({ length: 10 }, () => new V3()), ht: new Float64Array(10), hn: 0, v: new V3(), leaves: 0 }));
  const fly = Array.from({ length: 6 }, () => ({ on: 0, p: new V3(), was: new V3(), v: new V3(), n: new V3(), q: new Q4(), ax: new V3(), spin: 0, r: 0, seed: 0, press: 1, hand: 0, big: false, t: 0, shed: 0, on_: '', flat: 0, who: null, thing: null, from: new V3() }));
  const flat = Array.from({ length: 10 }, () => ({ on: 0, p: new V3(), n: new V3(), q: new Q4(), r: 0, h: 0, seed: 0, rag: 1, t: 0, T: 1, who: null, off: new V3(), rot: 0, thing: null, sink: 0, grow: 0 }));
  const bits = Array.from({ length: MAXC }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, t: 0, T: 1, g: 9.8, gy: 0, a: 0, b: 0, w: 0, to: null, hand: 0, rest: 0, q: new Q4() })), puffs = Array.from({ length: MAXA }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, a: 0, t: 0, T: 1, k: 0, sd: 0, gy: 0 }));
  const leaves = Array.from({ length: MAXL }, () => ({ on: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, t: 0, a: 0, b: 0, c: 0, w: 0, hand: -1, ox: 0, oy: 0, oz: 0, rest: 0, col: 0 })), HUE = [0xd0701c, 0xe29a24, 0xa8401c, 0xf0b832, 0x9a6228, 0xe8c244, 0xe07a1c].map(c => new THREE.Color(c));
  let nBit = 0, nPuff = 0, nLeaf = 0;
  const crumb = (x, y, z, vx, vy, vz, s, T, to = null) => { let b = null; for (let k = 0; k < 24; k++) { nBit = (nBit + 1) % MAXC; if (!bits[nBit].on || k === 23) { b = bits[nBit]; break; } } b.on = 1; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.s = s; b.t = 0; b.T = T; b.a = rr(0, 6.3); b.b = rr(0, 6.3); b.w = rr(-9, 9); b.to = to; b.hand = 0; b.rest = 0; b.gy = to || !now.W ? 0 : now.W.floor(x, z); b.g = now.first ? 9.8 : 6.9 * now.S; return b; };
  const puff = snow.puff = (x, y, z, vx, vy, vz, s0, s1, a, T, k = 0) => { let b = null; for (let i = 0; i < MAXA; i++) { nPuff = (nPuff + 1) % MAXA; if (!puffs[nPuff].on) { b = puffs[nPuff]; break; } } if (!b) return; b.on = 1; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.s0 = s0; b.s1 = s1; b.a = a; b.t = 0; b.T = T; b.k = k; b.sd = rnd(); b.gy = now.W ? now.W.floor(x, z) - .02 : -99; };
  const cloud = snow.cloud = (p, n, r, sp, a, T, k = 0) => { for (let i = 0; i < n; i++) { const f = rr(0, 6.3), u = rr(-.4, 1); puff(p.x + Math.cos(f) * r * .5, p.y + u * r * .4, p.z + Math.sin(f) * r * .5, Math.cos(f) * sp * rr(.3, 1), (k ? 1.1 : .4) * sp * rr(.3, 1.3), Math.sin(f) * sp * rr(.3, 1), r * rr(.7, 1.1), r * rr(2.2, 3.6), a * rr(.6, 1), T * rr(.7, 1.2), k); } };
  /* something white that lies there for a while. rag: 0 a round heap, 1 a splash with rays */
  const lay = snow.lay = (p, n, r, h, rag, T, who = null, thing = null) => { let b = flat[0]; for (const f of flat) { if (!f.on) { b = f; break; } if (f.T - f.t < b.T - b.t) b = f; } b.on = 1; b.p.copy(p); b.n.copy(n).normalize(); qa.setFromUnitVectors(UP, b.n); b.q.copy(qa).multiply(qb.setFromAxisAngle(UP, rr(0, 6.3))); b.r = r; b.h = h; b.rag = Math.max(.02, rag); b.seed = rr(1, 60); b.t = 0; b.T = T; b.who = who; b.thing = thing; b.sink = 0; b.grow = 0; if (who) { b.off.set(p.x - who.x, p.y - (who.y || 0), p.z - who.z); b.rot = who.rot || 0; } return b; };

  const clear = snow.clear = () => { for (const h of H) { h.st = 0; h.k = 0; h.after = 0; h.leaves = 0; h.hn = 0; } for (const L of [fly, flat, bits, puffs, leaves]) for (const o of L) { o.on = 0; o.to = o.who = o.thing = null; } const D = now.W && sets.get(now.W); if (D) { D.up = 0; for (const m of D.all) { m.visible = false; m.removeFromParent(); } } };
  /* for the tests: is there still something? */
  snow.count = () => ({ hands: H.filter(h => h.st).length, fly: fly.filter(o => o.on).length, flat: flat.filter(o => o.on).length, bits: bits.filter(o => o.on).length, air: puffs.filter(o => o.on).length, leaves: leaves.filter(o => o.on).length });

  snow.floorAt = (x, z) => now.W ? now.W.floor(x, z) : 0; snow.drawn = () => { let n = 0; for (const D of sets.values()) for (const m of D.all) if (m.parent && m.visible) n++; return n; };

  /* ---------- the squeeze ---------- */
  const tip = { p: null, i: 0 }, game = () => { const g = VR.cur; return rich() && VR.im && VR.stage && VR.mode === 'play' && !ui.menuOn && g && g.first && g.first.snow || null; };
  const may = (W, h, god) => { if (H[h.i].st || W.where() === null || !W.kind()) return false; if (!god) return W.may(h, false); const t = VR.touch[h.i]; if (!t.on || t.lamp || t.p.y > W.floor(t.p.x, t.p.z) + .10) return false; tip.p = t.p; tip.i = h.i; return W.may(tip, true); };
  { const in0 = VR.viewInput; VR.viewInput = (i, dt, ls, rs) => {
    const W = game(), god = VR.persp === 'god'; if (!W) { for (const s of H) s.own = s.ownT = 0; in0(i, dt, ls, rs); return; } let any = 0;
    for (const h of hand3) { const s = H[h.i]; s.sv[4] = 0; if (h.on && h.grip && !s.own && may(W, h, god)) { s.own = 1; take(s, h, W, god); if (h.trigNow && !god) s.ownT = 1; }
      if (!h.gripNow && !h.gripOff) s.own = 0; if (s.own && !god && h.trig && s.st && s.t < .6) { s.ownT = 1; s.want = 1; } if (!h.trigNow) s.ownT = 0; if (s.own && !god && h.trig && !s.ownT && s.st) crush(s, W);
      if (s.st || s.after > 0) { h.rest = Math.max(h.rest, .12); s.tv.copy(h.tv); h.tv.set(0, 0, 0); s.sv[4] = 1; }
      s.sv[0] = h.grip; s.sv[1] = h.gripNow; s.sv[2] = h.trig; s.sv[3] = h.trigNow; if (s.own) { any = 1; h.grip = h.gripNow = 0; } if (s.ownT) { any = 1; h.trig = h.trigNow = 0; } }
    /* what the other hand does is still the game's */
    if (any) { const a = hand3[0], b = hand3[1]; i.act2 = i.act2 && (a.grip || b.grip) ? 1 : 0; i.act2Held = i.act2Held && (a.gripNow || b.gripNow) ? 1 : 0; if (H[0].ownT || H[1].ownT) { i.act = i.act && (a.trig || b.trig) ? 1 : 0; i.actHeld = i.actHeld && (a.trigNow || b.trigNow) ? 1 : 0; } }
    try { in0(i, dt, ls, rs); } finally { for (const h of hand3) { const s = H[h.i]; h.grip = s.sv[0]; h.gripNow = s.sv[1]; h.trig = s.sv[2]; h.trigNow = s.sv[3]; if (s.sv[4]) h.tv.copy(s.tv); } }
  }; }

  /* ---------- up it comes ---------- */
  const take = (s, h, W, god) => {
    s.kind = W.kind(); s.st = 1; s.t = 0; s.k = 0; s.big = god; s.want = 0; s.press = god ? .78 : 0; s.seed = rr(1, 60); s.rise = 0; s.shed = .1; s.tick = 0; s.hn = 0; s.after = 0; s.r = god ? .05 : W.size || .05; const p = god ? VR.touch[h.i].p : h.p, y = W.floor(p.x, p.z), u = god ? now.S : 1; s.from.set(p.x, y, p.z); s.last.copy(s.from); s.p.copy(s.from);
    if (s.kind === 'leaf') { s.leaves = god ? 22 : 17; let n = 0; for (const l of leaves) { if (n >= s.leaves) break; if (l.on) continue; n++; l.on = 1; l.hand = h.i; l.t = 0; l.rest = 0; const f = rr(0, 6.3), c = rr(-1, 1), q = Math.sqrt(1 - c * c), e = (god ? .16 : .062) * Math.pow(rnd(), .5); l.ox = Math.cos(f) * q * e; l.oy = c * e * .8; l.oz = Math.sin(f) * q * e; l.x = p.x + rr(-.1, .1) * u; l.z = p.z + rr(-.1, .1) * u; l.y = y + .03; l.s = (god ? .13 : .074) * rr(.75, 1.2); l.a = rr(0, 6.3); l.b = rr(0, 6.3); l.c = rr(0, 6.3); l.w = rr(4, 9) * (rnd() < .5 ? -1 : 1); l.col = rnd() * HUE.length | 0; } W.scoop(p.x, p.z, god ? .16 : .15, true); VR.buzzHand(h.i, .3, 30); W.rustle && W.rustle(p.x, y + .1, p.z); return; }
    W.scoop(p.x, p.z, god ? .16 : .17, false); say('grab', p.x, y + .1, p.z, god ? .42 : .36, god ? .82 : 1); VR.buzzHand(h.i, .45, 40);
    const n = god ? 8 : 16; for (let k = 0; k < n; k++) { const f = rr(0, 6.3), q = rr(.02, .10) * u; crumb(p.x + Math.cos(f) * q, y + .02, p.z + Math.sin(f) * q, Math.cos(f) * rr(.1, .6) * u, rr(.9, 2.6) * Math.sqrt(u), Math.sin(f) * rr(.1, .6) * u, rr(.004, .011) * (god ? 2.6 : 1), rr(.6, 1.1)); } v1.set(p.x, y + .04, p.z); cloud(v1, god ? 3 : 2, god ? .10 : .09, .35, .30, .7);
  };
  /* white stays on the hand for a moment */
  const whiten = (W, i, n) => { const L = W.skin && !now.god && W.skin(i); if (!L || !L.length) return; for (let k = 0; k < n; k++) { const [m, ax, ay, az] = L[rnd() * L.length | 0], P = m.geometry && m.geometry.attributes.position, N = m.geometry && m.geometry.attributes.normal; if (!P || !N) return; let j = 0, t = 0; for (; t < 14; t++) { j = rnd() * P.count | 0; if (N.getX(j) * ax + N.getY(j) * ay + N.getZ(j) * az > .12) break; } if (t === 14) continue;
    const T = rr(3.5, 8); for (let c = 0; c < 5; c++) { const e = c ? Math.max(0, Math.min(P.count - 1, j + (rr(-3, 4) | 0))) : j; v1.set(N.getX(e), N.getY(e), N.getZ(e)); if (v1.lengthSq() < .1) continue; v1.normalize(); const s = (c ? rr(.0016, .0042) : rr(.0036, .0078)), b = crumb(P.getX(e) + v1.x * s * .1 + (c ? rr(-.006, .006) : 0), P.getY(e) + v1.y * s * .1 + (c ? rr(-.006, .006) : 0), P.getZ(e) + v1.z * s * .1 + (c ? rr(-.006, .006) : 0), 0, 0, 0, s, T * rr(.6, 1), m); b.w = 0; b.hand = i; b.q.setFromUnitVectors(UP, v1).multiply(qb.setFromAxisAngle(UP, rr(0, 6.3))); } } };
  /* the game wants the hand: what is in it falls apart */
  const crush = (s, W) => { if (s.kind === 'leaf') { toss(s, W, .3); return; } for (let k = 0; k < 14; k++) crumb(s.p.x + rr(-.04, .04), s.p.y + rr(-.04, .04), s.p.z + rr(-.04, .04), rr(-.7, .7), rr(-.2, 1), rr(-.7, .7), rr(.005, .014), rr(.7, 1.3)); cloud(s.p, 2, .08, .4, .30, .6); say('hit', s.p.x, s.p.y, s.p.z, .22, 1.2); whiten(W, s.i, 5); s.st = 0; s.after = .3; };

  /* ---------- let go ---------- */
  /* how fast the snow itself was: people let go a little late, so the best of the last moment counts */
  const speed = (s, h, W) => { const n = Math.min(s.hn, 10), v = s.v; let best = -1; v.copy(now.god ? VR.touch[s.i].v : h.v); if (n < 3) return v; best = v.length() * .92; for (let k = 0; k + 2 < n; k++) { const a = (s.hn - 1 - k + 10) % 10, b = (s.hn - 3 - k + 20) % 10, dt = s.ht[a] - s.ht[b]; if (s.ht[(s.hn - 1) % 10] - s.ht[a] > .07 || dt < .004) break; v1.copy(s.hp[a]).sub(s.hp[b]).divideScalar(dt); const l = v1.length(); if (l > best && l < 15 * now.S) { best = l; v.copy(v1); } } return v; };
  const toss = (s, W, k = 1) => { const v = speed(s, hand3[s.i], W); for (const l of leaves) if (l.on && l.hand === s.i) { l.hand = -1; l.t = 0; const j = .25 + .16 * v.length(); l.vx = v.x * k * rr(.65, 1.05) + rr(-j, j); l.vy = v.y * k * rr(.65, 1.05) + rr(-j, j) * .7 + .2; l.vz = v.z * k * rr(.65, 1.05) + rr(-j, j); } s.st = 0; s.after = .5; s.leaves = 0; W.rustle && W.rustle(s.p.x, s.p.y, s.p.z); };
  const throw_ = (s, W) => {
    if (s.kind === 'leaf') { toss(s, W); return; } const v = speed(s, hand3[s.i], W), l = v.length(), u = now.god ? now.S : 1; s.st = 0; s.after = .5; whiten(W, s.i, 8);
    /* a loose handful is no ball: it flies apart */
    if (s.press < .35 && !s.big) { for (let k = 0; k < 30; k++) { const j = .3 + l * .13; crumb(s.p.x + rr(-.045, .045), s.p.y + rr(-.04, .04), s.p.z + rr(-.045, .045), v.x * rr(.5, 1.05) + rr(-j, j), v.y * rr(.5, 1.05) + rr(-j, j), v.z * rr(.5, 1.05) + rr(-j, j), rr(.004, .013), rr(.8, 1.7)); } for (let k = 0; k < 5; k++) { const q = rr(.35, .8); puff(s.p.x, s.p.y, s.p.z, v.x * q + rr(-.3, .3), v.y * q + rr(-.2, .3), v.z * q + rr(-.3, .3), .08, rr(.24, .42), .34, rr(.6, 1)); } if (l > 1.2) VR.buzzHand(s.i, .16, 18); return; }
    let b = fly[0]; for (const f of fly) { if (!f.on) { b = f; break; } if (f.t > b.t) b = f; } b.on = 1; b.p.copy(s.p); b.was.copy(s.p); b.v.copy(v); b.q.copy(s.q); b.r = s.r; b.seed = s.seed; b.press = s.press; b.hand = s.i; b.big = s.big; b.t = 0; b.shed = 0; b.from.copy(s.p); b.ax.set(v.z, rr(-.3, .3) * l, -v.x); if (b.ax.lengthSq() < 1e-6) b.ax.set(1, 0, 0); b.ax.normalize(); b.spin = Math.min(13, 2 + l / u * 1.7); snow.thrown++; VR.buzzHand(s.i, l > 1.5 * u ? .24 : .1, 18);
  };

  /* ---------- where it ends ---------- */
  const burst = (b, W) => {
    b.on = 0; snow.landed++; const big = b.big, u = big ? now.S : 1, sp = Math.min(b.v.length(), 14 * u), n = b.n, on = b.on_; const ref = v3.copy(b.v).addScaledVector(n, -1.75 * b.v.dot(n)).multiplyScalar(.24); snow.last = { on, x: b.p.x, y: b.p.y, z: b.p.z, big };
    const k = big ? 34 : 13 + Math.min(13, sp * 1.6) | 0, s0 = big ? b.r * .085 : .0052; for (let i = 0; i < k; i++) { const f = rr(0, 6.3), q = rr(-1, 1), c = Math.sqrt(1 - q * q), w = (.35 + sp / u * .13) * u * rr(.3, 1.2); v4.set(Math.cos(f) * c, q, Math.sin(f) * c); const d = v4.dot(n); if (d < 0) v4.addScaledVector(n, -1.6 * d); crumb(b.p.x + v4.x * b.r * .6, b.p.y + v4.y * b.r * .6, b.p.z + v4.z * b.r * .6, ref.x * rr(.2, 1.1) + v4.x * w, ref.y * rr(.2, 1.1) + v4.y * w + .35 * u, ref.z * rr(.2, 1.1) + v4.z * w, s0 * (rnd() < .2 ? rr(2, 3.3) : rr(.6, 1.7)), rr(.9, 2)); }
    v1.copy(b.p).addScaledVector(n, b.r * .4); if (big) { cloud(v1, 11, b.r * 2.1, 2.4, .85, 1.6); cloud(v1, 7, b.r * 3.3, 4.2, .46, 2.4); } else cloud(v1, 3 + (sp > 6 ? 2 : 0), b.r * (1.5 + sp * .06), .5 + sp * .07, .55, .8);
    if (on === 'ground') { v1.copy(b.p); if (big) { v1.y = W.floor(v1.x, v1.z) - .015; lay(v1, n, b.r * 1.55, .50, .12, 16); lay(v1, n, b.r * 2.9, .055, .9, 12); W.scoop(b.p.x, b.p.z, b.r * 2.1, false); } else { v1.y = W.floor(v1.x, v1.z) - .004; lay(v1, n, b.r * 1.7, .30, .55, 9); W.scoop(b.p.x, b.p.z, b.r * 2.4, false); } }
    else if (on === 'wall' || on === 'body') { v1.copy(b.p).addScaledVector(n, -b.r * (on === 'body' ? .9 : .25)); lay(v1, n, b.r * (big ? 1.7 : 1.45 + sp * .055), on === 'body' ? .34 : .26, .95, on === 'body' ? 5.5 : 13, b.who, b.thing);
      if (b.flat && on === 'wall') { v2.crossVectors(n, Math.abs(n.y) < .9 ? UP : XX).normalize(); for (let i = 0; i < 9; i++) { const f = rr(0, 6.3), q = b.r * rr(1.5, 3.4) * (big ? 1.1 : 1), c = Math.cos(f) * q, d = Math.sin(f) * q; v4.crossVectors(n, v2); const x = v1.x + v2.x * c + v4.x * d, y = v1.y + v2.y * c + v4.y * d, z = v1.z + v2.z * c + v4.z * d, o = crumb(x, y, z, 0, 0, 0, b.r * rr(.05, .19), rr(5, 11)); o.rest = 1; o.w = 0; } } }
    if (on === 'fire') { say('hiss', b.p.x, b.p.y, b.p.z, big ? .55 : .36, big ? .8 : 1.05, 2.4); cloud(b.p, big ? 12 : 7, big ? b.r * 2 : .14, big ? 1.2 : .7, .34, 1.9, 1); } else say(big ? 'big' : 'hit', b.p.x, b.p.y, b.p.z, big ? .75 : cl(.20 + sp * .035, .2, .6) * (on === 'boughs' ? .7 : 1), big ? cl(1.25 - b.r * 1.6, .8, 1.2) : 1, big ? 3 : 2.2);
    VR.buzzHand(b.hand, big ? .5 : .28, big ? 45 : 22); W.land(b);
  };

  /* ---------- time ---------- */
  const count = (m, n) => { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; } };
  const step = dt => {
    const W = rich() && VR.im && VR.stage && VR.cur && VR.cur.first && VR.cur.first.snow || null, at = W ? W.where() : null; now.god = VR.persp === 'god'; now.first = !now.god; now.S = now.god ? VR.S || 1 : 1;
    if (W !== now.W || VR.persp !== now.persp || at !== now.at) { clear(); now.W = W; now.persp = VR.persp; now.at = at; } if (!W || at === null || !(dt > 0)) return; dt = Math.min(dt, .05);
    /* a pause: what flies hangs in the air, what is in his hands goes with them */ if (VR.mode !== 'play' || ui.menuOn) { let d = 0; for (const s of H) if (s.st) { s.st = s.k = 0; d = 1; } if (!d) return; for (const l of leaves) if (l.hand >= 0) l.on = 0; dt = 1e-5; }
    let busy = 0; for (const s of H) { if (s.after > 0) s.after -= dt; if (s.st || s.after > 0) busy = 1; } if (!busy) { for (const L of [fly, flat, bits, puffs, leaves]) { for (const o of L) if (o.on) { busy = 1; break; } if (busy) break; } }
    const D = sets.get(W); if (!busy) { if (D && D.up) { D.up = 0; for (const m of D.all) { m.visible = false; m.removeFromParent(); } } return; } const Q = D || make(W); if (!Q.up) { Q.up = 1; const sc = W.scene(); for (const m of Q.all) { m.visible = false; sc.add(m); } }
    if (W.fresh) W.fresh(); const u = now.S; let nb = 0; const M = Q.lump.instanceMatrix.array, A = Q.aS.array, T = Q.aT.array, put = (p, q, r, seed, press, form, gone, thick) => { if (nb >= MAXB) return; ma.compose(p, q, v4.set(r, r, r)).toArray(M, nb * 16); A[nb * 4] = seed; A[nb * 4 + 1] = press; A[nb * 4 + 2] = form; A[nb * 4 + 3] = gone; T[nb++] = thick; };

    /* in his hands */
    for (const s of H) {
      const h = hand3[s.i], t = VR.touch[s.i]; s.k += ((s.st ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 16)); if (!s.st) continue; if (!h.on || (now.god && !t.on)) { s.own = 0; crush(s, W); continue; } s.t += dt; s.rise = Math.min(1, s.rise + dt / .16);
      if (now.god) { /* rolled along the ground it grows, up to a villager's head and shoulders */ const f = W.floor(t.p.x, t.p.z), low = t.p.y < f + s.r * .9 + .06, d = Math.hypot(t.p.x - s.last.x, t.p.z - s.last.z); if (s.kind !== 'leaf') { if (low && s.r < .25) { s.r = Math.min(.25, s.r + dt * (s.r < .13 ? .17 : .07) + Math.min(d, .4) * .028); s.tick -= dt + d * .2; if (s.tick <= 0) { s.tick = .15; VR.buzzHand(s.i, .12 + s.r * .6, 14); if (rnd() < .5) say('grab', t.p.x, f + .1, t.p.z, .15 + s.r * .5, .8 - s.r); v1.set(t.p.x, f + .03, t.p.z); if (d > .01) cloud(v1, 1, s.r * .7, .3, .22, .7); } } if (low && d > 1e-4) { v1.set(t.p.z - s.last.z, 0, s.last.x - t.p.x).normalize(); s.q.premultiply(qa.setFromAxisAngle(v1, d / s.r)); } }
        s.last.copy(t.p); s.p.copy(t.p); if (low && s.kind !== 'leaf') s.p.y = Math.max(s.p.y, f + s.r * .80); }
      else { W.palm(h, s.r, s.p, s.q); if (s.rise < 1) { const e = s.rise * s.rise * (3 - 2 * s.rise); v1.copy(s.p); s.p.lerpVectors(s.from, v1, e); }
        /* half a second in his fist, a pull of the trigger, or the other hand on it: pressed */
        if (s.kind !== 'leaf') { const o = hand3[1 - s.i]; if (s.t > .5 || (s.t > .16 && o.on && o.p.distanceTo(s.p) < .17 && (o.grip || o.trig))) s.want = 1; if (s.want && s.press < 1 && s.t > .16) { if (s.press === 0) { say('press', s.p.x, s.p.y, s.p.z, .34, 1); VR.buzzHand(s.i, .55, 70); whiten(W, s.i, 8); for (let k = 0; k < 9; k++) crumb(s.p.x + rr(-.05, .05), s.p.y - .02, s.p.z + rr(-.05, .05), rr(-.35, .35), rr(-.1, .5), rr(-.35, .35), rr(.003, .009), rr(.6, 1.1)); } s.press = Math.min(1, s.press + dt / .17); } } }
      s.hp[s.hn % 10].copy(s.p); s.ht[s.hn % 10] = VR.now; s.hn++;
      if (s.kind === 'leaf') { if (!h.gripNow) toss(s, W); continue; }
      s.shed -= dt * (1 + (now.god ? t.spd / u : h.spd) * 1.6); if (s.shed <= 0) { s.shed = rr(.12, .5) * (s.press > .5 ? 1.5 : .7); const f = rr(0, 6.3); crumb(s.p.x + Math.cos(f) * s.r * .7, s.p.y - s.r * rr(.2, .8), s.p.z + Math.sin(f) * s.r * .7, rr(-.12, .12) * u, rr(-.2, .1), rr(-.12, .12) * u, rr(.0022, .0062) * (now.god ? 3 : 1), rr(.7, 1.3)); }
      if (!h.gripNow) { throw_(s, W); continue; } const e = ss(0, 1, s.rise); put(s.p, s.q, s.r * (1 + (1 - s.press) * .16) * (.35 + .65 * e), s.seed, s.press, 0, 0, 1);
    }
    /* in the air */
    for (const b of fly) { if (!b.on) continue; b.t += dt; const l = b.v.length(), n = Math.min(24, Math.max(1, Math.ceil(l * dt / (b.big ? .16 : .11)))), e = dt / n; let end = 0;
      for (let k = 0; k < n; k++) { b.was.copy(b.p); b.v.y -= (b.big ? 6.9 * u : 9.8) * e; b.v.multiplyScalar(1 - (b.big ? .10 : .16) * e); b.p.addScaledVector(b.v, e); if (b.t > .03 || k) { b.n.set(0, 1, 0); b.who = b.thing = null; b.on_ = ''; b.flat = 0; if (W.hit(b)) { end = 1; break; } } } if (end) { burst(b, W); continue; } if (b.t > 9 || b.p.y < -40) { b.on = 0; continue; }
      b.q.premultiply(qa.setFromAxisAngle(b.ax, b.spin * dt)); b.shed += l * dt; const gap = b.big ? .55 : .34; while (b.shed > gap) { b.shed -= gap; const j = b.big ? .35 : .12; crumb(b.p.x + rr(-b.r, b.r) * .7, b.p.y + rr(-b.r, b.r) * .7, b.p.z + rr(-b.r, b.r) * .7, b.v.x * .55 + rr(-j, j), b.v.y * .55 + rr(-j, j), b.v.z * .55 + rr(-j, j), (b.big ? b.r * .06 : .0036) * rr(.6, 1.7), rr(.5, 1)); if (l > 3 * u || b.big) puff(b.p.x, b.p.y, b.p.z, b.v.x * .12, b.v.y * .12 + .05, b.v.z * .12, b.r * 1.5, b.r * rr(2.6, 4), b.big ? .26 : .15, rr(.4, .75)); }
      put(b.p, b.q, b.r, b.seed, b.press, 0, 0, 1); }
    /* on walls, on the ground, on somebody's coat */
    for (const f of flat) { if (!f.on) continue; f.t += dt; if (f.t > f.T || (f.thing && f.thing.dead) || (f.who && f.who.gone_ && f.who.gone_())) { f.on = 0; if (f.t < f.T) for (let k = 0; k < 6; k++) crumb(f.p.x, f.p.y, f.p.z, rr(-.5, .5), rr(0, 1), rr(-.5, .5), .01, 1); continue; }
      f.grow = Math.min(1, f.grow + dt / .09); const go = ss(.62, 1, f.t / f.T); if (f.who) { const w = f.who, a = (w.rot || 0) - f.rot, c = Math.cos(a), n = Math.sin(a); v1.set(w.x + f.off.x * c + f.off.z * n, (w.y || 0) + f.off.y, w.z - f.off.x * n + f.off.z * c); qb.setFromAxisAngle(UP, a).multiply(f.q); put(v1, qb, f.r * (.4 + .6 * f.grow), f.seed, 1, f.rag, go, f.h); if (rnd() < dt * 1.6) crumb(v1.x, v1.y, v1.z, rr(-.1, .1), 0, rr(-.1, .1), rr(.004, .009) * (now.god ? 2 : 1), 1); }
      else { if (f.n.y < .5) { f.sink += dt * .006 * u * ss(.3, 1, f.t / f.T); f.p.y -= dt * .006 * u * ss(.3, 1, f.t / f.T); if (rnd() < dt * .7) crumb(f.p.x, f.p.y - f.r * .5, f.p.z, f.n.x * .1, 0, f.n.z * .1, rr(.003, .008) * (now.god ? 2.4 : 1), 1.2); } put(f.p, f.q, f.r * (.4 + .6 * f.grow), f.seed, 1, f.rag, go, f.h); } }
    count(Q.lump, nb); if (nb) for (const a of [Q.aS, Q.aT]) { a.clearUpdateRanges(); a.addUpdateRange(0, nb * a.itemSize); a.needsUpdate = true; }

    /* crumbs */
    { const B = Q.crumb.instanceMatrix.array; let n = 0; for (const b of bits) { if (!b.on) continue; b.t += dt; if (b.t > b.T) { b.on = 0; b.to = null; continue; } const fade = 1 - ss(.7, 1, b.t / b.T); let x = b.x, y = b.y, z = b.z;
      if (b.to) { if (!hand3[b.hand].on) { b.on = 0; b.to = null; continue; } const s = b.s * fade; ma.compose(v1.set(x, y, z), b.q, v4.set(s * 1.5, s * .62, s * 1.25)).premultiply(b.to.matrixWorld).toArray(B, n * 16); n++; continue; }
      else if (!b.rest) { b.vy -= b.g * dt; const k = 1 - Math.min(.9, (.9 + .012 / Math.max(.004, b.s / u)) * dt); b.vx *= k; b.vz *= k; b.vy *= 1 - (1 - k) * .6; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; x = b.x; y = b.y; z = b.z; b.a += b.w * dt; if (b.vy < 0 && y < b.gy + .22 * u) { const f = W.floor(x, z) + b.s * .25; if (y < f) { b.y = y = f; b.rest = 1; b.T = Math.min(b.T, b.t + rr(.8, 2.4)); } } }
      const s = b.s * fade; qa.setFromEuler(eu.set(b.a, b.b, b.a * .6)); v1.set(x, y, z); ma.compose(v1, qa, v4.set(s, s, s)).toArray(B, n * 16); n++; } count(Q.crumb, n); }
    /* powder */
    { const P = Q.aP.array, C = Q.aQ.array; let n = 0; for (const b of puffs) { if (!b.on) continue; b.t += dt; if (b.t > b.T) { b.on = 0; continue; } const k = Math.exp(-dt * (b.k ? .9 : 2.6)); b.vx *= k; b.vz *= k; b.vy = b.vy * k - (b.k ? -.35 : .22) * dt * Math.sqrt(u); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const q = b.t / b.T; P[n * 4] = b.x; P[n * 4 + 1] = b.y; P[n * 4 + 2] = b.z; P[n * 4 + 3] = 2 * (b.s0 + (b.s1 - b.s0) * (1 - (1 - q) * (1 - q))); C[n * 4] = b.a * Math.min(1, b.t / .04) * (1 - q) * (1 - q); C[n * 4 + 1] = b.sd; C[n * 4 + 2] = b.k; C[n * 4 + 3] = b.gy; n++; } Q.air.geometry.instanceCount = n; Q.air.visible = n > 0; if (n) for (const a of [Q.aP, Q.aQ]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
    /* leaves: they are light, so they stop at once, and then they whirl */
    if (Q.leaf) { const m = Q.leaf, B = m.instanceMatrix.array; let n = 0; for (const l of leaves) { if (!l.on) continue; l.t += dt; let s = l.s; if (l.hand >= 0) { const h = H[l.hand]; v1.set(l.ox, l.oy, l.oz).applyQuaternion(h.q).add(h.p); const k = ss(0, 1, h.rise); l.x += (v1.x - l.x) * k; l.y += (v1.y - l.y) * k; l.z += (v1.z - l.z) * k; }
        else if (!l.rest) { const a = l.t * 5.2 + l.a, w = now.first ? 1 : u * .6, k = Math.exp(-dt * 2.7); l.vx = l.vx * k + Math.sin(a) * 3.6 * w * dt; l.vz = l.vz * k + Math.cos(a * .83 + l.b) * 3.6 * w * dt; l.vy = l.vy * k - 2.9 * w * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.a += l.w * dt * .5; l.b += l.w * dt * .23; const f = W.floor(l.x, l.z) + .012; if (l.y < f) { l.y = f; l.rest = 1; l.t = 0; l.a = rr(-.25, .25); l.c = rr(-.25, .25); } }
        else { if (l.t > 9) { l.on = 0; continue; } s *= 1 - ss(6, 9, l.t); } qa.setFromEuler(eu.set(l.a, l.b, l.c)); if (l.hand >= 0) qa.premultiply(H[l.hand].q); v1.set(l.x, l.y, l.z); ma.compose(v1, qa, v4.set(s, s, s)).toArray(B, n * 16); m.instanceColor.setXYZ(n, HUE[l.col].r, HUE[l.col].g, HUE[l.col].b); n++; } count(m, n); if (n) m.instanceColor.needsUpdate = true; }
  };
  { const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); try { step(dt); } catch (e) { clear(); VR.fault('snow', e); } }; }
}
