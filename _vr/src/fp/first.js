/* ---------- The forest through the woodsman's own eyes: his body, two arms in knitted mittens, the axe, and what they do ----------
   No rule of the game changes here. Sticks, trigger, a squeeze and a real swing all end in In, press(), axe() and beat(). */
{
  const EYE = 1.62, HIT = TUNE.chopTime * .56, STUCK = .14, UP = new T.Vector3(0, 1, 0);
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), m1 = new T.Matrix4(), q1 = new T.Quaternion(), ONE = V(1, 1, 1);
  /* what this view remembers from frame to frame */
  const S = { on: 0, x: 0, y: 0, z: 0, kx: 0, kz: 0, ox: 0, oz: 0, low: 0, body: 0, duck: 0, act: null, real: 0, next: 0, again: 0, hand: 0, hit: 0, away: 0, stuck: 0, whoosh: 0, cool: 0, sk: null, full: null, fused: [], back: null, dx: 0, dz: 0, from: V() };
  const fp = V(), fq = new T.Quaternion(), dp = V(), dq = new T.Quaternion(), lap = new T.Object3D(); lap.matrixAutoUpdate = false;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lookRot = () => Math.atan2(VR.me.flat.x, VR.me.flat.z);
  const trunk = t => (t.kind[0] === 'b' ? .15 : .185) * t.s;

  /* --- shapes --- */
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  /* a soft body swept along a curve that lies across the z axis. [x, y, z, half width along z, half thickness] */
  function sweep(s, n = 22, seg = 18, tv = 17) {
    const A = new T.CatmullRomCurve3(s.map(c => V(c[0], c[1], c[2]))), B = new T.CatmullRomCurve3(s.map(c => V(c[3], c[4], 0))), p = [], uv = [], ix = [], P = [], Q = []; let L = 0;
    for (let i = 0; i <= n; i++) { P.push(A.getPoint(i / n)); Q.push(B.getPoint(i / n)); }
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l; if (i) L += P[i].distanceTo(P[i - 1]);
      for (let k = 0; k <= seg; k++) { const q = k / seg * TAU, c = Math.cos(q), d = Math.sin(q), w = Math.sign(c) * Math.pow(Math.abs(c), .8) * Q[i].x, h = Math.sign(d) * Math.pow(Math.abs(d), .8) * Q[i].y; p.push(P[i].x + nx * h, P[i].y + ny * h, P[i].z + w); uv.push(k / seg * 3, L * tv); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const [i, f] of [[0, 1], [n, 0]]) { const c = p.length / 3; p.push(P[i].x, P[i].y, P[i].z); uv.push(1.5, i ? L * tv : 0); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; f ? ix.push(c, a, a + 1) : ix.push(c, a + 1, a); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return white(g);
  }
  const merge = L => { /* a few shapes with place, normal, uv and colour as one */
    const p = [], n = [], u = [], c = [], ix = []; for (const g of L) { const b = p.length / 3, P = g.attributes; for (let i = 0; i < P.position.count; i++) { p.push(P.position.getX(i), P.position.getY(i), P.position.getZ(i)); n.push(P.normal.getX(i), P.normal.getY(i), P.normal.getZ(i)); u.push(P.uv.getX(i), P.uv.getY(i)); if (P.color) c.push(P.color.getX(i), P.color.getY(i), P.color.getZ(i)); else c.push(1, 1, 1); } for (let i = 0; i < g.index.count; i++) ix.push(b + g.index.getX(i)); }
    const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G2.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); G2.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G2.setIndex(ix); return G2;
  };
  /* wool: red is the height of a stitch, green says where the pattern's second colour goes, blue and alpha how steep it is there. The slope has to come
     out of the picture: taken from the neighbouring points of the screen it makes the mittens glitter at every turn of the head */
  const wool = () => { const c = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#1c0000'; g.fillRect(0, 0, w, w); const n = 8, c = w / n; g.lineCap = 'round';
    for (let y = -1; y <= n; y++) for (let x = 0; x < n; x++) { const row = (y + n) % n, two = row === 2 ? x % 2 === 0 : row === 3 ? 1 : row === 4 ? x % 2 === 1 : row === 6 ? x % 4 === 1 : 0; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgb(${[120, 190, 250][k]},${two ? 255 : 0},0)`; g.lineWidth = c * [.46, .32, .15][k]; g.beginPath(); g.moveTo((x + .5) * c + s * c * .06, (y + 1.02) * c); g.lineTo((x + .5) * c + s * c * .30, (y + .18) * c); g.stroke(); } }
  }, { data: true }).image, n = 256, d = c.getContext('2d').getImageData(0, 0, n, n).data, o = new Uint8Array(n * n * 4), at = (x, y, k) => d[((n - 1 - (y + n) % n) * n + (x + n) % n) * 4 + k];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o.set([at(x, y, 0), at(x, y, 1), 127.5 + (at(x + 1, y, 0) - at(x - 1, y, 0)) * .5, 127.5 + (at(x, y + 1, 0) - at(x, y - 1, 0)) * .5], (y * n + x) * 4);
    const t = new T.DataTexture(o, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; };
  const knit = { uMa: { value: new T.Color(0x5b5a55) }, uMb: { value: new T.Color(0xd9cdb4) } }, KA = new T.Color(0x55575a), KB = new T.Color(0x14452a), KC = new T.Color(0xd2c4a6), KD = new T.Color(0xf4f1ea);
  let knitM = null, arms = null, beard = null, axeG = null, woods = null;

  /* the fist of a mitten round a rod along z. k: 1 right, -1 left. The arm comes from above and behind, the thumb lies on the rod's far end */
  const fist = k => { const w = s => s.map(c => [c[0] * k, c[1], c[2], c[3], c[4]]); return merge([
    sweep(w([[.006, .098, .040, .036, .030], [.024, .072, .030, .044, .031], [.043, .036, .012, .050, .026], [.049, -.004, .003, .052, .023], [.036, -.041, -.001, .051, .022], [.002, -.056, -.002, .050, .021], [-.034, -.043, -.002, .049, .020], [-.047, -.010, -.002, .046, .018], [-.041, .016, -.001, .036, .013]]), 30),
    sweep(w([[.022, .072, .004, .022, .024], [.012, .056, -.030, .022, .022], [-.014, .043, -.046, .022, .019], [-.040, .024, -.047, .021, .018], [-.053, -.004, -.044, .018, .016], [-.054, -.020, -.043, .010, .009]]), 16, 14)]); };
  const make = () => { for (const _ of makeG()); };
  /* in steps, so that a headset on its own can breathe in between (zz_alone.js) */
  function* makeG() {
    const keep = seed; knitM = painted(new T.MeshLambertMaterial({ map: wool(), vertexColors: true }), { uniforms: knit, fHead: 'uniform vec3 uMa, uMb; vec4 kw_; float wq_;', fColor: '{ kw_ = texture2D(map, vMapUv); vec2 f_ = fwidth(vMapUv) * 8.; wq_ = 1. - smoothstep(.20, .60, max(f_.x, f_.y)); /* how large a stitch still is */ diffuseColor = vec4(mix(uMa, uMb, mix(kw_.g, smoothstep(.3, .7, kw_.g), wq_)) * mix(.30, 1.12, kw_.r), 1.); }', fNormal: '{ vec3 dx_ = dFdx(vWP), dy_ = dFdy(vWP); vec2 s_ = (kw_.ba - .5) * 256. * wq_; float hx_ = dot(s_, dFdx(vMapUv)), hy_ = dot(s_, dFdy(vMapUv)); vec3 n0_ = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); vec3 r1_ = cross(dy_, n0_), r2_ = cross(n0_, dx_); float dt_ = dot(dx_, r1_); vec3 gr_ = sign(dt_) * (hx_ * r1_ + hy_ * r2_); vec3 nw_ = normalize(abs(dt_) * n0_ - gr_ * .0035); normal = normalize(mat3(viewMatrix) * nw_); }', rim: .8, hue: .06, tint: .02, wave: .08, fGlow: 'outgoingLight += diffuseColor.rgb * .05;' });
    const wrinkle = (g, amp) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = 1 + (Math.sin(y * 74 + Math.sin(a * 2 + y * 20) * 1.6) * .6 + Math.sin(y * 41 + a * 3) * .4) * amp; p.setXYZ(i, x * r, y, z * r); } g.computeVertexNormals(); return g; };
    const coat = L => { const b = new Batch(); for (const [g, m] of L) b.add('coat', g, m, 0xffffff, { exact: 1 }); return b.geo('coat'); }, ribs = () => { const g = lathe([[.044, -.045], [.053, -.035], [.056, -.01], [.055, .03], [.05, .06]], 40), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = 1 + Math.sin(Math.atan2(z, x) * 20) * .045; p.setXYZ(i, x * r, p.getY(i), z * r); u.setXY(i, u.getX(i) * 4, .97 + u.getY(i) * .01); } g.computeVertexNormals(); return white(g); };
    const put = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = false; o.receiveShadow = true; o.userData.vkR = -1; return o; };
    yield; const both = []; for (const k of [-1, 1]) { const lo = [[.064, .012], [.076, .016], [.079, .03], [.078, .055], [.071, .062], [.073, .1], [.079, .15], [.085, .2], [.09, .245], [.086, .285], [.06, .315]];
      const A = { k, hand: put(fist(k), knitM), rib: put(ribs(), knitM), fore: put(coat([[wrinkle(lathe(lo, 26), .035)]]), M.coat), up: put(coat([[wrinkle(lathe([[.05, -.03], [.086, 0], [.092, .06], [.098, .14], [.108, .22], [.116, .29], [.09, .35]], 26), .03)]]), M.coat), fur: put(white(furRoll(ringPts(.071, .034, 12), .040, true, 34, 9)) , M.furW) }; if (VR.spareOn()) { A.fur.material = VR.twin(M.furW); A.fur.name = 'fur'; } A.all = [A.hand, A.rib, A.fore, A.up, A.fur]; A.sh = V(); A.el = V(); A.wr = V(); both.push(A); yield; } arms = both;
    /* the axe: a bent ash shaft with a wound grip, a dark head and a bright edge. Along -z from the fist, the blade down */
    { const b = new Batch(), turn = m1.clone().makeRotationFromEuler(new T.Euler(-Math.PI / 2, Math.PI, 0)); b.top = turn;
      b.add('woodIn', tube([V(0, -.17, .022), V(0, -.13, .004), V(0, -.02, 0), V(0, .2, .014), V(0, .42, .002), V(0, .64, .008)], t => t < .06 ? .025 : mix(.0195, .0175, t) + .004 * sstep(.16, .05, t), 30, 12), null, 0xc08a52);
      for (let i = 0; i < 9; i++) b.add('leather', new T.TorusGeometry(.0215, .0052, 6, 16), mat4(0, -.075 + i * .0185, 0, Math.PI / 2 + .12, 0, 0), 0xffffff);
      const head = loft([[0, 0, -.075, .021, .034], [0, 0, -.070, .028, .040], [0, 0, -.03, .031, .042], [0, 0, .01, .031, .044], [0, -.001, .05, .021, .048], [0, -.003, .09, .0145, .062], [0, -.008, .125, .010, .083], [0, -.013, .15, .0066, .099], [0, -.016, .168, .0036, .110], [0, -.017, .177, .0008, .114]], 22);
      b.add('metal', head, mat4(0, .58, .008), 0xffffff, { exact: 1, tint: (x, y, z) => { const e = sstep(.118, .150, z), k = .22 + vnoise(y * 60 + 9, z * 26 + 4) * .13, s = mix(k, .92 + vnoise(y * 220, z * 14) * .16, e); return [s * mix(.92, 1, e), s * mix(.96, 1, e), s * 1.04]; } }); b.add('metal', cyl(.004, .004, .05, 6), mat4(0, .627, .004, .3, 0, 0), 0x9aa2a8);
      axeG = new T.Group(); axeG.userData.vkR = -1; axeG.matrixAutoUpdate = false; for (const k in b.b) { const o = put(b.geo(k), M[k]); o.matrixAutoUpdate = true; axeG.add(o); } b.b = {}; }
    { const g = loft([[0, .085, -.15, .06, .010], [0, .078, -.11, .115, .030], [0, .055, -.05, .150, .062], [0, .010, .012, .164, .090], [0, -.05, .05, .167, .105], [0, -.14, .085, .152, .11], [0, -.25, .11, .122, .092], [0, -.36, .112, .078, .058], [0, -.45, .095, .02, .018]], 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + (Math.sin(x * 62 + Math.sin(y * 21) * 1.6) * .06 + Math.sin(x * 131 + y * 17) * .03) * sstep(.05, -.08, y); p.setXYZ(i, x * q, y + Math.sin(x * 90) * .012 * sstep(-.2, -.45, y), .05 + (z - .05) * (q * 1.02)); } g.computeVertexNormals(); beard = put(white(g), M.hair); } yield;
    /* more firs behind the last ones: from inside, the world must not end with the flat game's ring of trees */
    woods = forest.sets.giant.map(src => { const n = VR.tier.id === 'low' ? 60 : 110, m = new T.InstancedMesh(src.geometry, src.material, n); for (let i = 0; i < n; i++) { const a = i / n * TAU + (rnd(i) - .5) * .05, r = [47, 51.5, 56][i % 3] + (rnd(i + 200) - .5) * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; m.setMatrixAt(i, mat4(x, groundH(x, z) - .1, z, 0, rnd(i + 400) * TAU, 0, .85 + rnd(i + 600) * .5)); } m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.vkR = -1; m.name = 'far firs'; return m; }); yield;
    for (const k of ['sprA', 'sprB', 'birchA', 'birchB', 'keep', 'giant']) { bole(k); yield; } seed = keep;
  }

  /* --- trunks: the flat game's have seven or eight sides, which shows from an arm's length. The ones close to him get a round, knotty shell --- */
  const boles = [];
  function bole(k) {
    const birch_ = k[0] === 'b', src = forest.sets[k].find(m => m.material === (birch_ ? M.birch : M.bark)); if (!src) return; const P = src.geometry.attributes.position, ring = []; 
    if (birch_) for (let i = 0; i <= 10; i++) { let x = 0, y = 0, z = 0; for (let j = 0; j < 7; j++) { x += P.getX(i * 8 + j) / 7; y += P.getY(i * 8 + j) / 7; z += P.getZ(i * 8 + j) / 7; } ring.push([x, y, z, Math.hypot(P.getX(i * 8) - x, P.getY(i * 8) - y, P.getZ(i * 8) - z)]); }
    else { const q = o => { let x = 0, z = 0; for (let j = 0; j < 8; j++) { x += P.getX(o + j) / 8; z += P.getZ(o + j) / 8; } return [x, P.getY(o), z, Math.hypot(P.getX(o) - x, P.getZ(o) - z)]; }; ring.push(q(9), q(0)); }
    const top = Math.min(3.4, ring[ring.length - 1][1] * .7), n = 34, seg = 28, p = [], uv = [], c = [], ix = [], sc = birch_ ? .42 : .5, r0 = ring[0][3], off = k.charCodeAt(k.length - 1) * 1.7;
    for (let i = 0; i <= n; i++) { const y = -.06 + (top + .06) * i / n; let j = 0; while (j < ring.length - 2 && ring[j + 1][1] < y) j++; const A = ring[j], B = ring[j + 1], f = clamp((y - A[1]) / (B[1] - A[1])), x = mix(A[0], B[0], f), z = mix(A[2], B[2], f), r = mix(A[3], B[3], f) * mix(1.075, .97, sstep(top - .35, top, y));
      for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), foot = Math.pow(clamp(1 - y / .42), 2), lump = (vnoise(ca * 1.6 + off, sa * 1.6 + y * 1.4) - .5) * .10 + (vnoise(ca * 5 + off, sa * 5 + y * 3) - .5) * (birch_ ? .035 : .10), R_ = r * (1 + lump * sstep(top, top - .4, y) + foot * (.34 + .30 * Math.sin(a * 5 + off))); p.push(x + ca * R_, y, z + sa * R_); uv.push((1 - Math.abs(2 * s / seg - 1)) * Math.PI * r0 * sc * 1.05 + .13, y * sc + .3); const d = birch_ ? sstep(.5, .02, y + lump * 2) : 0; c.push(birch_ ? mix(1, .22, d) : .23, birch_ ? mix(1, .15, d) : .12, birch_ ? mix(1, .11, d) : .055); } }
    for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const a = i * (seg + 1) + s, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    const m = new T.InstancedMesh(g, src.material, 8); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.vkR = -1; m.name = 'trunk'; boles.push({ m, src, on: [] });
  }
  let boleT = 0;
  function trunks() { /* which ones: looked up four times a second. Where they stand: every frame, for they shake and fall */
    if (--boleT < 0) { boleT = 18; for (const b of boles) { const A = b.src.instanceMatrix.array; b.on.length = 0; for (let i = 0; i < b.src.count && b.on.length < 8; i++) { const x = A[i * 16 + 12] - K.x, z = A[i * 16 + 14] - K.z; if (x * x + z * z < 42) b.on.push(i); } } }
    for (const b of boles) { const A = b.src.instanceMatrix.array, B = b.m.instanceMatrix.array; for (let j = 0; j < b.on.length; j++) for (let k = 0, i = b.on[j] * 16; k < 16; k++) B[j * 16 + k] = A[i + k]; b.m.count = b.on.length; b.m.visible = b.on.length > 0; b.m.instanceMatrix.needsUpdate = true; }
  }

  /* needles and leaves right before his eyes dissolve, so that he can stand under a spruce and see its trunk */
  U.uNearF = { value: 0 }; { const p0 = painted; painted = function (m, o = {}) { return p0(m, o.leafy ? { ...o, fHead: (o.fHead || '') + ' uniform float uNearF;', fColor: (o.fColor || '') + ' if (uNearF > .5) { vec3 n_e = vWP - cameraPosition; cov_ *= max(smoothstep(1.10, 1.95, length(n_e)), smoothstep(-.80, -1.20, n_e.y)); if (cov_ < .02) discard; }' } : o); }; }

  /* --- his body: without the head and the arms, which are the player's own. The shadow keeps them --- */
  function body(on) {
    if (!S.sk) { S.fused = man.root.children.filter(m => m.name === 'fused'); if (!S.fused.length) return; const f = S.full = S.fused[0].skeleton, n = man.n, no = f.bones.map(p => { for (let q = p; q && q !== man.root; q = q.parent) if (q === n.head || q === n.armL || q === n.armR || q === n.scarf || q === n.collar) return 1; return 0; }), k = S.sk = new T.Skeleton(f.bones, f.bones.map(() => new T.Matrix4()));
      k.update = function () { const B = this.boneMatrices, b = this.bones; for (let i = 0; i < b.length; i++) { let p = b[i], on = !no[i]; while (on && p && p !== man.root.parent) { on = p.visible; p = p.parent; } (on ? b[i].matrixWorld : vkZero).toArray(B, i * 16); } if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; }; }
    for (const m of S.fused) m.skeleton = on ? S.sk : S.full;
  }
  function enter() {
    if (!arms) make(); S.on = 0; S.act = null; S.real = S.next = S.again = S.away = S.stuck = 0; S.body = K.rot; U.uNearF.value = 1; body(1); for (const A of arms) { forest.scene.add(...A.all); /* nine skins of fur one over the other: first only what is in front, then the colour (12_front.js) */ if (A.pre) forest.scene.add(A.pre); else if (VR.spareOn()) A.pre = VR.frontFirst(A.fur); } forest.scene.add(axeG, beard, ...woods, ...boles.map(b => b.m)); boleT = 0; if (man.n.back !== lap) { S.back = man.n.back; man.n.back = lap; } In.go = In.to = null;
  }
  function leaveMan() { S.on = 0; U.uNearF.value = 0; body(0); if (arms) { for (const A of arms) { A.all.forEach(m => m.removeFromParent()); A.pre && A.pre.removeFromParent(); } axeG.removeFromParent(); beard.removeFromParent(); woods.forEach(m => m.removeFromParent()); boles.forEach(b => b.m.removeFromParent()); } if (S.back) { man.n.back = S.back; S.back = null; } In.x = In.z = In.axe = 0; In.creep = false; }

  /* --- where his eyes are. A step goes with the stick at once; a pull to a tree or a push from a stone comes softly --- */
  function pose(o, dt) {
    const jump = !S.on || Math.hypot(K.x - S.kx, K.z - S.kz) > 3; if (jump) { S.ox = S.oz = 0; S.y = K.y; S.low = 0; S.on = 1; o.cut = 1; S.body = lookRot(); }
    else { const ex = K.x - S.kx - K.vx * dt, ez = K.z - S.kz - K.vz * dt; if (Math.hypot(ex, ez) > .0015) { S.ox -= ex; S.oz -= ez; } const f = Math.exp(-dt * 6.5); S.ox *= f; S.oz *= f; const l = Math.hypot(S.ox, S.oz); if (l > .9) { S.ox *= .9 / l; S.oz *= .9 / l; } }
    S.kx = K.x; S.kz = K.z; S.y += (K.y - S.y) * (1 - Math.exp(-dt * 10)); S.low += ((K.creep > .3 && !S.duck ? .26 : 0) - S.low) * (1 - Math.exp(-dt * 4));
    const px = o.x, pz = o.z; o.x = K.x + S.ox; o.z = K.z + S.oz; o.y = S.y + EYE - S.low + clamp(K.ride || 0) * .14; o.yaw = 0; o.s = 1; o.turn = 1; o.move = Math.hypot(K.vx, K.vz); o.dim = o.hurt = 0;
    /* the body turns after the head, with some play, and stands under it wherever he leans or ducks */
    const r = lookRot(), d = wrap(r - S.body), free = o.move > .4 ? .12 : .62; if (jump) S.body = r; else if (Math.abs(d) > free) S.body = wrap(S.body + (d - Math.sign(d) * free) * (1 - Math.exp(-dt * 8)));
    const e = VR.me.eye, mx = jump ? 0 : o.x - px, mz = jump ? 0 : o.z - pz, ex = Math.hypot(e.x + mx - o.x, e.z + mz - o.z) < 1.4 ? e.x + mx : o.x, ez = Math.hypot(e.x + mx - o.x, e.z + mz - o.z) < 1.4 ? e.z + mz : o.z, n = man.n, bx = Math.sin(S.body), bz = Math.cos(S.body);
    n.torso.rotation.set(Math.min(n.torso.rotation.x, .10), n.torso.rotation.y * .3, n.torso.rotation.z * .4); man.root.position.set(ex - bx * .115, man.root.position.y - S.low + Math.min(0, VR.me.tilt), ez - bz * .115); man.root.rotation.y = S.body; man.root.updateMatrixWorld(true);
  }

  /* --- the hands --- */
  const look3 = (q, u, b) => { /* a rod along u with the blade toward b */ a5.copy(b).addScaledVector(u, -b.dot(u)).normalize().negate(); a6.copy(u).negate(); a4.crossVectors(a5, a6); m1.makeBasis(a4, a5, a6); return q.setFromRotationMatrix(m1); };
  const bone = (m, from, to, len) => { /* a part along +y between two points */ a5.copy(to).sub(from); const l = a5.length() || 1; a5.divideScalar(l); a6.set(-Math.cos(S.body), 0, Math.sin(S.body)); if (Math.abs(a6.dot(a5)) > .96) a6.set(Math.sin(S.body), 0, Math.cos(S.body)); a4.crossVectors(a6, a5).normalize(); a6.crossVectors(a5, a4); const k = l / len; m.matrix.makeBasis(a6, a5, a4); const E = m.matrix.elements; E[4] *= k; E[5] *= k; E[6] *= k; E[12] = from.x; E[13] = from.y; E[14] = from.z; m.matrixWorldNeedsUpdate = true; };
  const place = (m, p, q) => { m.matrix.compose(p, q, ONE); m.matrixWorldNeedsUpdate = true; };
  /* the trigger's blow, for a hand that only pulls: back over the shoulder, then into the trunk in time with the game */
  function blow(A, dt) {
    const t = A.t, tr = A.tree, e = VR.me.eye; let w; if (tr) a1.set(tr.x - e.x, 0, tr.z - e.z).normalize(); else a1.copy(VR.me.flat); a2.set(-a1.z, 0, a1.x);
    const u = a3, b = fp, raise = sstep(0, HIT * .45, t), hit = Math.pow(clamp((t - HIT * .42) / (HIT * .58)), 2.2);
    u.copy(UP).multiplyScalar(.72).addScaledVector(a2, .55).addScaledVector(a1, -.30).normalize(); b.copy(a1).multiplyScalar(.7).addScaledVector(a2, -.6); look3(fq, u, b);
    u.copy(a1).multiplyScalar(.87).addScaledVector(a2, -.40).addScaledVector(UP, -.05).normalize(); b.copy(a2).negate().addScaledVector(UP, -.28); look3(q1, u, b); a5.copy(b).addScaledVector(u, -b.dot(u)).normalize(); /* the edge's way */
    const R = tr ? trunk(tr) : .1; if (tr) b.set(tr.x, S.y + 1.08, tr.z).addScaledVector(a1, -R * .62).addScaledVector(a2, R * .5); else b.copy(e).addScaledVector(a1, .95).addScaledVector(UP, -.55); b.addScaledVector(a5, -.175).addScaledVector(u, -.58);
    a6.copy(e).addScaledVector(a2, .40).addScaledVector(UP, -.14).addScaledVector(a1, .20); fp.lerpVectors(a6, fp, hit); fq.slerp(q1, hit); w = raise; if (t > HIT + STUCK) w = 1 - sstep(HIT + STUCK, TUNE.chopTime, t); if (t < HIT * .45) S.away = Math.max(S.away * .8, w); else S.away = w;
  }
  function hands(H, dt) {
    const A = K.act, me = VR.me, e = me.eye, bx = Math.sin(S.body), bz = Math.cos(S.body), rx = -bz, rz = bx, R = H[1];
    if (A !== S.act) { S.act = A; S.hit = 0; S.real = A && A.k === 'chop' ? S.next : 0; S.next = 0; if (A) S.again = 0; if (A && (A.k === 'eat' || A.k === 'find')) S.from.copy(A.k === 'eat' ? A.s.mesh.position : A.f.m.position); }
    const chop = A && A.k === 'chop';
    if (R.on) {
      if (chop && !S.real) { blow(A, dt); if (A.hit && !S.hit) S.hit = 1; }
      else if (S.stuck > 0) { S.stuck -= dt; S.away = 1; if (chop && !A.hit) S.stuck = Math.max(S.stuck, .05); if (chop && A.hit && !S.hit) { S.hit = 1; S.stuck = Math.max(S.stuck, STUCK); } }
      else { S.away = Math.max(0, S.away - dt * 7.5);
        if (chop) { const tr = A.tree; a1.set(0, -.15, -.585).applyQuaternion(R.q).add(R.p); a2.set(0, 0, -.585).applyQuaternion(R.q).add(R.p); const near = tr && Math.min(Math.hypot(a1.x - tr.x, a1.z - tr.z), Math.hypot(a2.x - tr.x, a2.z - tr.z)) < trunk(tr) + .03 && a2.y > tr.y + .1 && a2.y < tr.y + 2.7;
          if (near && !S.hit && !A.hit) { /* the edge has reached the wood: that is the second press of the flat game */ fp.copy(R.p); fq.copy(R.q); S.stuck = STUCK; S.away = 1; VR.buzz(.8, 36); beat(); }
          else if (A.hit && !S.hit) { S.hit = 1; fp.copy(R.p); fq.copy(R.q); S.stuck = near ? STUCK : .07; S.away = 1; } } }
    } else S.away = 0;
    const t = G.trip; knit.uMa.value.copy(KA).lerp(KB, sstep(.35, .75, t)); knit.uMb.value.copy(KC).lerp(KD, sstep(.35, .75, t));
    for (let i = 0; i < 2; i++) {
      const a = arms[i], h = H[i], on = h.on; for (const m of a.all) m.visible = on; if (i) axeG.visible = on; if (!on) continue; dp.copy(h.p); dq.copy(h.q); if (i && S.away > .001) { const k = S.away * S.away * (3 - 2 * S.away); dp.lerp(fp, k); dq.slerp(fq, k); }
      place(a.hand, dp, dq); if (i) place(axeG, dp, dq); a.wr.set(a.k * .010, .082, .034).applyQuaternion(dq).add(dp);
      /* shoulder and wrist are known; the elbow hangs down and a little out */
      a.sh.set(e.x + rx * .205 * a.k - bx * .07, e.y - .27, e.z + rz * .205 * a.k - bz * .07); a1.copy(a.wr).sub(a.sh); let d = a1.length(), L1 = .30, L2 = .285; a1.divideScalar(d || 1); if (d > L1 + L2 - .01) { const k = d / (L1 + L2 - .01); L1 *= k; L2 *= k; } const x = (L1 * L1 - L2 * L2 + d * d) / (2 * Math.max(d, .06)), hh = Math.sqrt(Math.max(.0004, L1 * L1 - x * x)); a2.set(rx * .42 * a.k - bx * .28, -1, rz * .42 * a.k - bz * .28); a2.addScaledVector(a1, -a2.dot(a1)).normalize(); a.el.copy(a.sh).addScaledVector(a1, x).addScaledVector(a2, hh);
      bone(a.fore, a.wr, a.el, .285); a.rib.matrix.copy(a.fore.matrix); a.rib.matrixWorldNeedsUpdate = true; a.fur.matrix.copy(a.fore.matrix); a.fur.matrixWorldNeedsUpdate = true; a.fur.visible = U.uFur.value > .02; bone(a.up, a.el, a.sh, .30);
    }
    trunks();
    /* the end of his own beard, when he looks down */
    { const b = man.n.beard.scale; a1.set(e.x + bx * .056, e.y - .225, e.z + bz * .056); q1.setFromAxisAngle(UP, S.body); beard.matrix.compose(a1, q1, a3.set(b.x * .58, b.y * .86, b.z * .62)); beard.matrixWorldNeedsUpdate = true; }
    /* Firewood, until he has a sled. On his arm it was in the way, and at home it shot out of his beard right before his eyes. So it flies past him on the
       side it comes from onto his back, where nobody draws it (a matrix without size; the plate counts it), and leaves him on the side where the pile is */
    { const side = (x, z) => (x - e.x) * rx + (z - e.z) * rz < 0 ? -1 : 1, at = (v, k) => v.set(e.x + rx * .60 * k - bx * .35, S.y + 1.0, e.z + rz * .60 * k - bz * .35); let on = null; for (const l of logs) { if (l.st === 'toMe') on = on || l; else if (l.st === 'toPile' && !l.vkSide) { l.vkSide = 1; if (!hasSled()) { const p = PILE_SLOT(0); at(l.o, side(p[0], p[2])); } } }
      if (!on) S.wood = 0; else if (!S.wood) S.wood = side(on.o.x, on.o.z); lap.matrixWorld.makeScale(0, 0, 0).setPosition(at(a1, S.wood || -1)); }
    /* what he holds: a mushroom goes to his mouth, a present is looked at before it goes into the sack */
    if (A && (A.k === 'eat' || A.k === 'find')) { const m = A.k === 'eat' ? A.s.mesh : A.f.m, a = arms[S.hand].hand.visible ? S.hand : 0, h = H[a], T_ = A.t; a1.set(0, .02, -.03).applyQuaternion(h.q).add(h.p); if (!h.on) a1.copy(e).addScaledVector(me.flat, .45).addScaledVector(UP, -.4); a1.y -= A.k === 'eat' ? .05 : -.02;
      if (A.k === 'eat') { a2.copy(e).addScaledVector(me.flat, .34); a2.y -= .13 + .62 * m.scale.y; a1.lerp(a2, sstep(.36, .62, T_)); } m.position.lerpVectors(S.from, a1, sstep(.02, .26, T_)); m.rotation.set(A.k === 'eat' ? -.15 : -.1, S.body, 0); }
  }

  /* --- what the player does --- */
  /* near enough to close a hand on it. The game's own lines for picking up, started by the hand */
  function take(h) {
    if (G.mode !== 'play' || K.act) return 0; let b = null, bd = .62, k = '';
    for (const s of shrooms) if (s.st === 'up' && s.t > .35 && Math.hypot(s.x - K.x, s.z - K.z) < 2.5) { const m = s.mesh, d = Math.min(a1.copy(m.position).distanceTo(h.p), a1.setY(m.position.y + .7 * m.scale.y).distanceTo(h.p), a1.setY(m.position.y + 1.1 * m.scale.y).distanceTo(h.p)); if (d < bd) { bd = d; b = s; k = 'eat'; } }
    for (const f of finds) if (f.st === 'lie' && Math.hypot(f.x - K.x, f.z - K.z) < 2.5) { const d = a1.copy(f.m.position).setY(f.m.position.y + .25).distanceTo(h.p); if (d < bd) { bd = d; b = f; k = 'find'; } }
    if (!b) return 0; S.hand = h.i; K.rot0 = Math.atan2(b.x - K.x, b.z - K.z); In.go = null; VR.buzz(.5, 40);
    if (k === 'eat') { K.act = { k: 'eat', t: 0, s: b, face: K.rot0 }; b.st = 'held'; Snd.play('pick'); if (!G.mush) laughNow('smell', 2); } else { b.st = 'up'; b.t = 0; b.m.userData.halo.visible = false; K.act = { k: 'find', t: G.toys ? .12 : 0, quick: G.toys > 0, f: b, face: K.rot0 }; } return 1;
  }
  function input(i, H, dt) {
    const m = Math.hypot(i.mx, i.mz), A = K.act, rot = lookRot(); In.go = In.to = null; In.x = i.mx; In.z = i.mz; S.duck = VR.me.tilt < -.25 * EYE ? 1 : 0; In.creep = (!!i.act2Held || !!S.duck) && m > .05;
    /* he faces what he looks at. With the sled the runners swing round only after a real turn */
    if (m < .05 && !A) { const d = wrap(rot - K.rot), free = hasSled() ? .8 : 0; if (Math.abs(d) > free) K.rot = wrap(K.rot + (d - Math.sign(d) * free) * (hasSled() ? 1 - Math.exp(-dt * 4) : 1)); }
    for (const h of H) if (h.on && h.grip && take(h)) break;
    if (i.act) { S.hand = 0; if (K.act) { In.axe = 1; press(); } else { K.rot = rot; if (target()) press(); else if (context() !== 'creep' || nearestTree(1.75)) { In.axe = 1; axe(); } } }
    /* a real blow: the axe's head comes fast toward a trunk within reach. Drawing back for it does not count */
    const h = H[1]; S.cool -= dt; if (h.on && S.cool <= 0) { a3.copy(h.tv).applyAxisAngle(UP, VR.turn); const sp = a3.length(); if (sp > 2.4 && a3.y < 1.6) {
      const q = K.act, chop = q && q.k === 'chop', keep = K.rot; if (!q) K.rot = rot; const tr = chop ? q.tree : q || target() ? null : nearestTree(1.75); let go = 0; if (tr) { a1.set(0, 0, -.55).applyQuaternion(h.q).add(h.p); a2.set(tr.x - a1.x, 0, tr.z - a1.z); const l = a2.length() || 1; go = (a3.x * a2.x + a3.z * a2.z) / l > .3 * sp || (l < .8 && a3.y < -.6 * sp); }
      if (go) { S.cool = .3; if (!q) { S.next = 1; axe(); if (!K.act) S.next = 0; } else if (q.t > HIT + .13) S.again = S.next = 1; else if (S.hit) beat(); } else if (!q) { K.rot = keep; if (i.swing && i.swing.h === 1 && S.whoosh < G.t) { S.whoosh = G.t + .5; Snd.play('swing'); } } } }
    if (!i.actHeld) In.axe = S.again && K.act ? 1 : 0;
  }

  /* signs keep their direction but come within reading distance: they are drawn over everything, so near is right for both eyes */
  const nearer = (p, d) => { const e = VR.me.eye; a1.set(p.x - e.x, p.y - e.y, p.z - e.z); const l = a1.length(); if (l > d) { a1.multiplyScalar(d / l); p.x = e.x + a1.x; p.y = e.y + a1.y; p.z = e.z + a1.z; } };
  /* signs where a man standing there would look for them */
  vkFirst.marks = r => {
    const e = VR.me.eye, bx = Math.sin(S.body), bz = Math.cos(S.body), t = r.tag;
    if (t) { if (r.cx === 'creep' && t.x === K.x && t.z === K.z) { t.x = e.x + bx * 2.3; t.z = e.z + bz * 2.3; t.y = e.y - .55; } else if (t.text === 'Chop') { const l = Math.hypot(e.x - t.x, e.z - t.z) || 1, q = .42; t.x += (e.x - t.x) / l * q; t.z += (e.z - t.z) / l * q; t.y = S.y + 1.78; } else if (Math.hypot(t.x - e.x, t.z - e.z) > .1) t.y = Math.min(t.y, S.y + 1.95); }
    if (r.ring) r.ring.y = S.y + 1.18;
    if (t) nearer(t, 1.05); if (r.eye) { r.eye.y -= .5; nearer(r.eye, .95); } if (r.ring) nearer(r.ring, .72);
    return r;
  };
  /* the game's advice, for someone who has the axe in his own hand */
  { const hint1 = hint, P = { first: 'Go up to a tree and swing the axe at it. Or pull the trigger.', creep: 'Duck, or hold a grip, and walk while their heads are down. Stand still when they look up.', edge: 'Close enough. Duck, or hold a grip, and stand still when they look up.', beat: 'Pull again just as the axe lands, or swing so that the edge bites: one clean stroke does the work of two.' }; hint = (t, key, dur) => VR.persp === 'first' && P[key] ? hint1(P[key], key + '1', dur) : hint1(t, key, dur); }
  /* ropes run from the left mitten, and turn their flat side to his own eyes */
  { const add0 = Ropes.add; Ropes.add = function (a, b, sag, w) { if (!VR.im) return add0.call(this, a, b, sag, w); if (S.on && arms && vw_play() && a.distanceToSquared(man.n.handR.getWorldPosition(a5)) < 1e-6 && arms[0].hand.visible) a.setFromMatrixPosition(arms[0].hand.matrixWorld); const c = camera.position, x = c.x, y = c.y, z = c.z; c.copy(VR.me.eye); add0.call(this, a, b, sag, w); c.set(x, y, z); }; }
  function vw_play() { return VR.persp === 'first' && G.mode === 'play'; }

  vkFirst.by = vkFirst.by || {}; vkFirst.by.play = { enter, leave: leaveMan, pose, hands, input };
  /* what you3_move.js needs to put his whole body where these hands are */
  vkFirst.own = { S, lap, get arms() { return arms; }, get beard() { return beard; }, get axe() { return axeG; } };
  /* made and drawn once while the title still says packing, so that the first step into the wood does not stall */
  vkFirst.armsG = () => arms ? [] : makeG(); vkFirst.early = vkFirst.early || []; vkFirst.early.push(w => { if (w !== 'wood') return []; if (!arms) make(); boles.forEach(b => { b.m.count = 1; }); return [...arms.flatMap(a => a.all), axeG, beard, ...woods, ...boles.map(b => b.m)]; });
}
