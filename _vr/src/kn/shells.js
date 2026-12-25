
/* ---------- What the doll's houses lack: a roof, a front wall and a door ----------
   In the chest and from above the rooms stay open. Whoever stands in one with his own eyes looks round and up, so each room gets a
   gabled ceiling, the missing parts of its side walls, and a front wall with a wide doorway where the way out has always been.
   All of it is made from the room's own numbers: width, wall and wood colours, hearth, chimney and lanterns. The shape it joins on
   to is the one of gen/rooms.js: walls 4.5 m high, the gable 3.4 m more, side walls cut off along a slope toward the front.
   One mesh and one shader for everything solid, a second mesh for soft light, a third for the village seen through the door. */
const vkShells = (() => {
  const WH = 4.5, RH = 3.4, ZF = 5.8, DOOR = 1.64, DH = 3.1, of = new Map(), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]; let cur = null, forced = null, mat = null, soft = null, town = null;
  const lin = (h, k = 1) => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => Math.pow(v / 255, 2.2) * k);
  /* aQ: metres along and across the grain, what it is, and a number of its own. aL: light of lamps, fire and night */
  const VERT = `attribute vec4 aC, aL, aQ; varying vec3 vC_, vL_; varying highp vec3 vP_; varying highp vec4 vQ_; varying vec3 vN;
void main(){ vC_ = aC.rgb; vL_ = aL.rgb; vQ_ = aQ; vN = normal; vP_ = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
  /* on a strong computer the roof and the front wall stand in the light of kn/rooms2.js: hearth, lanterns, moon, and the dark between them */
  const rich = VR.tier && VR.tier.id === 'high' && typeof VkR2 !== 'undefined', dim = rich ? VkR2.LIGHT : '';
  const HASH = 'float hs(float n){ return fract(sin(n * 12.9898) * 43758.5453); }';
  const FRAG = `varying vec3 vC_, vL_; varying highp vec3 vP_; varying highp vec4 vQ_; varying vec3 vN; uniform sampler2D uNoise; uniform vec3 uFl, uHL, uHF, uHM; uniform vec4 uPL[4]; ${HASH} ${dim}
void main(){ vec3 A = vC_, add = vec3(0.), l = vL_; highp float u = vQ_.x, v = vQ_.y; float k = vQ_.z, s = floor(vQ_.w * 256. + .5) / 256.; /* the same number for every pixel, or the hash of it sparkles */ vec4 g = texture2D(uNoise, vec2(u * .05, v * 1.9) + s * 7.3), m = texture2D(uNoise, vec2(u, v) * .31 + s * 3.1), f = texture2D(uNoise, vec2(u, v) * 2.7 + s); float fv = min(fwidth(v), 1.), fu = min(fwidth(u), 1.);
  if (k < .5) { float st = texture2D(uNoise, vec2(u, v) * .083 + s * 1.7).g; A *= (.86 + .24 * m.g) * (.94 + .12 * f.b) * mix(vec3(.80, .74, .62), vec3(1.08, 1.07, 1.05), smoothstep(.28, .62, st)); float cr = smoothstep(.045, .0, abs(m.b - .5)) * smoothstep(.55, .75, m.g); A *= 1. - .22 * cr; }
  else if (k < 1.5) { A *= (.66 + .66 * g.g) * (1. - .42 * smoothstep(.40, .30, g.b)) * (.93 + .14 * f.b); }
  else if (k < 2.5) { highp float b = v / .265; float i = floor(b), e = b - i, w = min(fv / .265, .5), h = hs(i + s * 31.), jt = abs(fract(u / 3.1 + h) - .5) * 3.1, seam = smoothstep(0., .035 + w, e) * smoothstep(0., .035 + w, 1. - e) * smoothstep(0., .015 + fu, jt); vec4 q = textureLod(uNoise, vec2(u * .03 + h * 5., v * 1.5 + h), clamp(log2(fv * 384. + .001), 0., 7.)); A *= (.70 + .55 * h) * mix(.30, 1., seam) * (.82 + .34 * q.g) * (1. - .16 * smoothstep(.40, .30, q.b)); }
  else if (k < 3.5) { /* a pane: the night, a far lit window or two, frost in the corners and snow below. u, v run from -1 to 1 */
    vec2 p = vec2(u, v), n_ = textureLod(uNoise, p * .33 + s, 0.).gb - .5; float fr = smoothstep(.55, 1.05, max(max(abs(p.x), abs(p.y)), length(p) * .78) + n_.x * .5), sn = smoothstep(.02, -.05, v + .72 - .30 * p.x * p.x - n_.y * .3); vec3 sky = mix(vec3(.030, .060, .165), vec3(.008, .018, .070), v * .5 + .5); sky += vec3(1.1, .55, .16) * (smoothstep(.13, .0, length(p - vec2(-.35 + s * .2, -.34))) + .7 * smoothstep(.10, .0, length(p - vec2(.42, -.26 + s * .1)))); add = (sky + vec3(.10, .16, .30) * fr * .8) * uFl.x; add = mix(add, vec3(.34, .46, .78) * .55, sn); A = vec3(.04); }
  else if (k < 4.5) { A *= .86 + .28 * m.g; }
  else if (k < 5.5) { highp vec2 b = vec2(u / .42, v / .30); float r = floor(b.y); b.x += .5 * mod(r, 2.); vec2 e = abs(fract(b) - .5); float h = hs(floor(b.x) * 3.7 + r * 11.3 + s), w = min(max(fu / .42, fv / .30), .5), jt = smoothstep(0., .06 + w * .5, .5 - max(e.x, e.y)); A *= (.72 + .5 * h) * mix(.34, 1., jt) * (.8 + .4 * f.b); }
  else if (k < 6.5) { add = A * 1.9 * uFl.y; A = vec3(0.); }
  else { A *= .50 + .62 * (.5 + .5 * sin(v * 46. + 1.4 * sin(u * 2.2 + s))); }
  vec3 N = normalize(vN), tl = vec3(0.), dl = vec3(vP_.x < 0. ? -2.42 : 2.42, 2.46, 5.34) - vP_; float ql = dot(dl, dl); if (k < 5.9 || k > 6.9) l.x += .50 * (.30 + .70 * max(dot(N, dl) / sqrt(ql + .001), 0.)) / (1. + 2.6 * ql) * smoothstep(9., 4., ql); vec3 c = A * (uHL * l.x * uFl.y + uHF * l.y * uFl.z + uHM * l.z * uFl.x) + add; for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - vP_; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.); }
  ${rich ? 'if (uR2On > .5) { float hm = clamp(max(c.r - .55, 0.) * 3., 0., 1.), q1, q2; vec3 E = normalize(cameraPosition - vP_); c = mix(c * r2mood(vP_) * .62 + A * r2fire(vP_, N, E, 0., q1) * .60 + A * r2lamp(vP_, N, E, 0., q2) * .16, c, k > 5.5 && k < 6.5 ? 1. : k > 2.5 && k < 3.5 ? .85 : hm); }' : ''}
  gl_FragColor = vec4(c + A * tl * .5, 1.); }`;
  /* the village beyond the door, painted on one flat piece in metres: snow rising to a row of small houses, firs behind them */
  const TOWN = `varying highp vec4 vQ_; uniform sampler2D uNoise; uniform vec3 uFl; ${HASH}
void main(){ highp float x = vQ_.x, y = vQ_.y; float n = texture2D(uNoise, vec2(x, y) * .37).g, n2 = texture2D(uNoise, vec2(x, y) * 1.9).b, y0 = 1.05 + .16 * sin(x * .55) + .05 * sin(x * 1.7), px = fwidth(y) + .004; vec3 c = vec3(-1.);
  { float t = x / .52, i = floor(t), tf = abs(t - i - .5), top = y0 + 1.5 + 1.0 * hs(i + 40.) + .3 * sin(i), dn = top - y, wd = dn * .20 + .055 * fract(dn * 4.5) - .02; if (dn > 0. && tf * .52 < wd || y < y0 + .9 + .3 * n) { c = vec3(.012, .024, .055) * (.7 + .7 * n2); c = mix(c, vec3(.10, .15, .30), smoothstep(.55, .85, fract(dn * 4.5)) * (.12 + .5 * n) * step(tf * .52, wd)); } }
  { float t = x / 2.35, i = floor(t), h = hs(i + 3.), f = (t - i - .5) * 2.35 + (h - .5) * .4, w = .62 + .22 * h, b = y0 - .12, wh = .62 + .25 * hs(i * 1.7), rh = .72 + .22 * h, q = y - b, top = wh + rh * (1. - abs(f) / (w + .14)); if (q > 0. && q < top && abs(f) < w + .14) { bool ro = q > wh + .02 + (.04 * n2); if (ro) { c = vec3(.17, .235, .43) * (.72 + .45 * n); c = mix(c, vec3(.34, .44, .72), smoothstep(.16, .05, top - q)); } else if (abs(f) < w) { c = vec3(.030, .024, .030) * (.7 + .6 * n2); vec2 g = vec2(f / .42, (q - .34) / .13), e = abs(fract(g.x) - .5) * vec2(1., 0.); float on = smoothstep(.30, .24, e.x) * smoothstep(1.15, .9, abs(g.y)) * step(.22, hs(i * 5. + floor(g.x) + 9.)); c += vec3(1.75, .80, .22) * on * (.86 + .14 * uFl.y); } } }
  if (y < y0 + .05 * n2) { float d = smoothstep(y0, -.8, y); c = mix(vec3(.15, .21, .40), vec3(.21, .29, .52), d) * (.78 + .34 * n) * (.9 + .2 * n2); float t = x / 2.35, i = floor(t), f = (t - i - .5) * 2.35; c += vec3(.55, .25, .07) * exp(-f * f * 2.2) * smoothstep(y0 - .8, y0, y) * step(.22, hs(i * 5. + 9.)); }
  if (c.x < 0.) discard; gl_FragColor = vec4(c * uFl.x, 1.); }`;
  const mats = () => { if (mat) return; const S = (name, o, vr) => { const m = new T.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...(rich ? VkR2.u : {}) } }, o)); m.name = name; m.userData.vr = vr; return m; };
    mat = S('shell', {}, { grow: false }); town = S('town', { fragmentShader: TOWN }, { grow: false });
    /* halos turn to the eye, a pool of light lies on the floor. aQ.xy: -1 to 1, z: 0 halo, 1 pool. aL.x: half a halo's size */
    soft = S('soft', { transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 aC, aL, aQ; varying vec3 vC_, vq; void main(){ vC_ = aC.rgb; vq = aQ.xyz; vec4 c = viewMatrix * vec4(position, 1.); if (aQ.z < .5) { c.xy += aQ.xy * aL.x; c.z += .14; } gl_Position = projectionMatrix * c; }',
      fragmentShader: 'varying vec3 vC_, vq; uniform vec3 uFl; void main(){ float a; if (vq.z < .5) { a = pow(max(0., 1. - length(vq.xy)), 2.4) * uFl.y; } else { a = smoothstep(1., .2, abs(vq.x)) * smoothstep(1., -.9, vq.y) * uFl.x; } if (a < .003) discard; gl_FragColor = vec4(vC_ * a, 1.); }' }, { grade: false, grow: false, add: true }); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len3 = a => Math.hypot(a[0], a[1], a[2]);

  /* gathers corners, each with its colour and the light that falls there */
  function pile(light) {
    const P = [], N = [], C = [], L = [], Q = [], I = []; let nr = 0;
    const point = (x, y, z, n, col, k, s, u, v) => { P.push(x, y, z); N.push(n[0], n[1], n[2]); C.push(col[0], col[1], col[2], 1); const l = light(x, y, z, n); L.push(l[0], l[1], l[2], 0); Q.push(u, v, k, s); };
    /* two rows of corners with walls between them, seen from the side n looks to */
    const quads = (i0, nu, nv, turn) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = i0 + j * (nu + 1) + i, q = p + 1, r = p + nu + 1, t = r + 1; turn ? I.push(p, q, t, p, t, r) : I.push(p, t, q, p, r, t); } };
    /* a flat piece: corner o, edges a and b, looking along n, cut into nu by nv parts */
    const face = (o, a, b, n, nu, nv, col, k, s = 0, uv = null) => { const i0 = P.length / 3, la = len3(a), lb = len3(b), c = cross(a, b); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const e = i / nu, f = j / nv; point(o[0] + a[0] * e + b[0] * f, o[1] + a[1] * e + b[1] * f, o[2] + a[2] * e + b[2] * f, n, col, k, s, uv ? uv[0] + uv[2] * e : la * e, uv ? uv[1] + uv[3] * f : lb * f); } quads(i0, nu, nv, c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0); };
    /* a beam or board: middle c, l long along the unit vector A, wb thick along B, wd along the third way */
    const beam = (c, A, l, B, wb, wd, col, k = 1, ends = 0, part = 1.35) => { const D = cross(A, B), s = (++nr * .618) % 1, seg = Math.max(1, Math.ceil(l / part)), o = (p, q) => [0, 1, 2].map(i => c[i] - A[i] * l / 2 + B[i] * p + D[i] * q), a = A.map(v => v * l), b = B.map(v => v * wb), d = D.map(v => v * wd);
      for (const e of [-1, 1]) { face(o(e * wb / 2, -wd / 2), a, d, B.map(v => v * e), seg, 1, col, k, s); face(o(-wb / 2, e * wd / 2), a, b, D.map(v => v * e), seg, 1, col, k, s); if (ends) face(o(-wb / 2, -wd / 2).map((v, i) => e < 0 ? v : v + a[i]), b, d, A.map(v => v * e), 1, 1, col, k, s); } };
    const mesh = (m, order) => { const g = new T.BufferGeometry(), a = (k, d, n) => g.setAttribute(k, new T.Float32BufferAttribute(d, n)); a('position', P, 3); a('normal', N, 3); a('aC', C, 4); a('aL', L, 4); a('aQ', Q, 4); g.setIndex(I); const o = new T.Mesh(g, m); o.name = m.name; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.matrixAutoUpdate = false; o.renderOrder = order; return o; };
    return { P, point, quads, face, beam, mesh, box: (x, y, z, w, h, d, col, k = 1) => beam([x, y, z], Y, h, X, w, d, col, k, 1, 9) };
  }

  function make(R) {
    mats(); const HW = R.W / 2, XE = HW + .35, SL = Math.hypot(XE, RH), roof = x => WH + RH * (1 - Math.min(XE, Math.abs(x)) / XE), H = R.spec, wall = lin(H.wall), trim = lin(H.trim), shut = lin(H.shut), board = lin(0x7d5437), panel = lin(0x6b4630), pale = lin(0xe9dcc0, .75), stone = lin(0x8d857c), iron = lin(0x2a2726), glass = [2.0, 1.02, .30];
    const hx = R.fires[0] ? R.fires[0].x : 0, hangs = R.things.filter(t => t.k === 'hang'), lamps = hangs.map(t => [t.x, (t.y || 3.35) - .1, t.z, 1]); for (const t of R.things) if (t.k === 'xmas') lamps.push([t.x, 1.9, t.z, .6]); lamps.push([-2.42, 2.46, 5.0, .16], [2.42, 2.46, 5.0, .16]);
    /* light at a point that looks along n: lanterns and tree, the hearth, the night through the door; less of it in corners and under the ridge */
    const l3 = [0, 0, 0], near = (a, b, c, n) => { const q = a * a + b * b + c * c; l3[0] = q; return Math.max(0, (a * n[0] + b * n[1] + c * n[2]) / (Math.sqrt(q) + .01)); }, light = (x, y, z, n) => {
      let w = .030, d; for (const p of lamps) { d = near(p[0] - x, p[1] - y, p[2] - z, n); w += p[3] * (.28 + .72 * d) / (1 + .17 * l3[0]); }
      d = near(hx - x, .9 - y, -4.4 - z, n); const f = .62 * (.22 + .78 * d) / (1 + .055 * l3[0]); d = near(-x * .6, 1.7 - y, 6.9 - z, n); const m = z > 6.25 ? .34 : .012 + .42 * (.15 + .85 * d) / (1 + .5 * l3[0]);
      const o = (1 - .34 * Math.exp(-(7.95 - y) * 1.1)) * (1 - .30 * Math.exp(-Math.max(0, 6 - Math.abs(z)) * 1.7)) * (1 - .32 * Math.exp(-Math.max(0, HW - Math.abs(x)) * 1.5)) * (1 - .25 * Math.exp(-Math.max(0, y) * 2.2)); l3[0] = w * o; l3[1] = f * o; l3[2] = m; return l3; };
    const { P, point, quads, face, beam, box, mesh } = pile(light), upright = (x, z, y0, y1, w, d, col = trim) => beam([x, (y0 + y1) / 2, z], Y, y1 - y0, X, w, d, col);

    /* the ceiling: boards along the house, rafters, purlins, ridge */
    for (const s of [-1, 1]) { const n = [-s * RH / SL, -XE / SL, 0], A = [-s * XE / SL, RH / SL, 0], f = .54;
      face([s * XE, WH + .12, -6.3], [0, 0, 12.8], [-s * XE, RH, 0], n, 10, 7, board, 2, s + 2.5);
      beam([s * XE / 2 + n[0] * .11, WH + RH / 2 + .02 + n[1] * .11, -5.73], A, SL, n, .44, .16, trim); for (let z = -4.95; z < 5.9; z += 1.2) beam([s * XE / 2, WH + RH / 2 + .02, z], A, SL, n, .20, .17, trim);
      beam([s * XE * (1 - f) + n[0] * .17, WH + RH * f + .1 + n[1] * .17, 0], Z, 12.3, n, .18, .2, trim); beam([s * (HW - .06), WH - .14, 2.35], Z, 7.1, Y, .22, .16, trim); }
    beam([0, WH + RH - .16, 0], Z, 12.3, Y, .28, .26, trim);
    /* tie beams with a post and two struts each. The lanterns, which used to hang from nothing, hang from them */
    const ties = [-.6, 1.75, 4.1]; for (const z of [-3.3, ...ties]) { if (z > -3) beam([0, WH + .12, z], X, R.W + .3, Y, .28, .25, trim); upright(0, z, WH + .2, WH + RH - .2, .21, .19); for (const s of [-1, 1]) { const a = [s * .95, WH + .22], b = [s * XE * .47, WH + RH * .52 - .08], d = [b[0] - a[0], b[1] - a[1], 0], l = len3(d); beam([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], d.map(v => v / l), l, Z, .13, .15, trim); } }
    for (const t of hangs) { let b = ties[0]; for (const z of ties) if (Math.abs(z - t.z) < Math.abs(b - t.z)) b = z; if (Math.abs(b - t.z) > .1) beam([t.x, WH + .20, (b + t.z) / 2], Z, Math.abs(b - t.z) + .34, Y, .13, .13, trim, 1, 1); }
    /* the chimney goes on through the roof */
    { const w = (R.fires[0] ? R.fires[0].s : 2) / .62 * .80, y1 = roof(hx) + .4; face([hx - w / 2, 5.28, -5.33], [w, 0, 0], [0, y1 - 5.28, 0], Z, 2, 2, stone, 5, 1); for (const s of [-1, 1]) face([hx + s * w / 2, 5.28, -6], [0, 0, .67], [0, y1 - 5.28, 0], [s, 0, 0], 1, 2, stone, 5, 2); }

    /* the side walls, which sloped down to the front so that one could look in: plaster and boards stand a finger before the painted ones */
    for (const s of [-1, 1]) { const n = [-s, 0, 0], px = s * (HW - .05), d = [0, -3.75, 6], l = len3(d);
      face([s * (HW - .012), 1.2, -6.05], [0, 0, 12.1], [0, WH + .16 - 1.2, 0], n, 12, 4, wall, 0, s * .3 + .5, [-6.05, 1.2, 12.1, WH - 1.04]);
      face([s * (HW - .088), 0, -5.98], [0, 1.25, 0], [0, 0, 11.9], n, 2, 11, panel, 2, 3); beam([s * (HW - .065), 1.27, 0], Z, 11.9, Y, .16, .16, trim); beam([s * (HW - .09), .07, 0], Z, 11.9, Y, .15, .1, trim); upright(px, 1.5, 2.5, WH, .2, .2); upright(px, 3.75, 0, WH, .2, .2); upright(px, 5.68, 0, WH, .22, .24); beam([s * (HW - .045), 2.86, 1.72], d.map(v => v / l), l * .80, X, .12, .24, trim); }

    /* the front wall: plaster between timbers, two windows, two more in the gable, the doorway */
    const n = [0, 0, -1], wx = 1.95 + (HW - 1.95) / 2, WW = .66, w0 = 1.78, w1 = 3.06, gw = 1.55, gy0 = 5.15, gy1 = 6.0, holes = [[-DOOR, DOOR, 0, DH], [-wx - WW, -wx + WW, w0, w1], [wx - WW, wx + WW, w0, w1]];
    { const xs = [-XE, -wx - WW, -wx + WW, -DOOR, 0, DOOR, wx - WW, wx + WW, XE], ys = [0, w0, w1, DH, WH]; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (!holes.some(h => mx > h[0] && mx < h[1] && my > h[2] && my < h[3])) face([x0, y0, ZF], [x1 - x0, 0, 0], [0, y1 - y0, 0], n, Math.ceil((x1 - x0) / 1.1), Math.ceil((y1 - y0) / 1.1), wall, 0, .37, [x0, y0, x1 - x0, y1 - y0]); }
      const gx = [-XE, -XE * .72, -XE * .45, -gw - .38, -gw + .38, 0, gw - .38, gw + .38, XE * .45, XE * .72, XE], up = (x0, x1, a0, a1, b0, b1) => { const i0 = P.length / 3; for (let j = 0; j <= 3; j++) { point(x0, a0 + (b0 - a0) * j / 3, ZF, n, wall, 0, .37, x0, a0 + (b0 - a0) * j / 3); point(x1, a1 + (b1 - a1) * j / 3, ZF, n, wall, 0, .37, x1, a1 + (b1 - a1) * j / 3); } quads(i0, 1, 3, false); };
      for (let i = 0; i < gx.length - 1; i++) { const a = gx[i], b = gx[i + 1]; if (Math.abs(Math.abs((a + b) / 2) - gw) < .1) { up(a, b, WH, WH, gy0, gy0); up(a, b, gy1, gy1, roof(a) + .15, roof(b) + .15); } else up(a, b, WH, WH, roof(a) + .15, roof(b) + .15); } }
    const zt = ZF - .06, W2 = DOOR + .25; for (const s of [-1, 1]) { const l = HW - 1.93, a = s * .9; face([s > 0 ? 1.93 : -HW, 0, ZF - .08], [0, 1.25, 0], [l, 0, 0], n, 2, 5, panel, 2, 4); beam([s * (1.93 + l / 2), 1.28, zt - .02], X, l, Y, .15, .15, trim); beam([s * (1.93 + l / 2), .06, 5.56], X, l, Y, .15, .36, trim); for (const x of [HW - .1, wx + WW + .27, wx - WW - .27]) upright(s * x, zt, 0, WH, .22, .17);
      upright(s * (DOOR + .15), 6.02, 0, DH + .3, .30, .62); beam([s * XE / 2, WH + RH / 2 - .02, zt], [-s * XE / SL, RH / SL, 0], SL, Z, .2, .24, trim); beam([s * HW * .32, WH + 1.0, zt + .02], [-Math.sin(a), Math.cos(a), 0], 3, Z, .13, .15, trim);
      /* the leaves of the door stand open to the outside, boards in the house's own colour with three battens */
      { const d = [s * .04, 0, .9992], b = [-s * .9992, 0, .04], c = [s * (DOOR + .02) + d[0] * .78, 1.52, 6.36 + d[2] * .78]; beam(c, Y, 2.98, d, 1.54, .07, shut.map(v => v * 1.15), 2, 1); for (const y of [.42, 1.5, 2.6]) beam([c[0] + b[0] * .06, y, c[2] + b[2] * .06], d, 1.46, Y, .17, .05, trim, 1, 1); }
      /* a window: panes, a pale frame with cross bars, a sill, curtains */
      const win = (x, y0, y1, w, curt) => { const y = (y0 + y1) / 2, h = y1 - y0; face([x - w, y0, ZF + .1], [2 * w, 0, 0], [0, h, 0], n, 1, 1, pale, 3, s * .5 + .5, [-1, -1, 2, 2]); for (const e of [-1, 1]) { upright(x + e * w, ZF - .02, y0 - .05, y1 + .05, .11, .24, pale); beam([x, e > 0 ? y1 : y0, ZF - .03], X, 2 * w + .2, Y, .11, e > 0 ? .24 : .40, pale, 1, 1); } upright(x, ZF + .06, y0, y1, .05, .05, pale); beam([x, y + h * .12, ZF + .06], X, 2 * w, Y, .05, .05, pale);
        if (curt) { for (const e of [-1, 1]) face([x + e * (w + .22), y0 - .16, ZF - .13], [-e * .06, h + .30, 0], [-e * .36, 0, 0], n, 3, 1, shut, 7, e * .2 + .3); face([x - w - .24, y1 - .06, ZF - .16], [0, .30, 0], [2 * w + .48, 0, 0], n, 1, 3, shut, 7, .6); } };
      win(s * wx, w0, w1, WW, 1); win(s * gw, gy0, gy1, .38, 0);
      /* a lantern on a bracket beside the way out */
      { const x = s * 2.42, y = 2.46, z = 5.38; beam([x, y + .34, z + .18], Z, .5, Y, .04, .04, iron, 1, 1); box(x, y + .19, z, .22, .05, .22, iron); box(x, y - .17, z, .20, .04, .20, iron); for (const a of [-1, 1]) for (const b of [-1, 1]) box(x + a * .085, y, z + b * .085, .022, .32, .022, iron); box(x, y, z, .13, .28, .13, glass, 6); } }
    beam([0, DH + .16, 6.0], X, 2 * DOOR + .62, Y, .34, .62, trim, 1, 1); beam([0, WH - .1, zt], X, R.W + .3, Y, .28, .24, trim); upright(0, zt, WH, WH + RH - .1, .22, .17);
    /* a string of lights round the doorway */
    for (let i = 0; i <= 26; i++) { const t = i / 26 * (5.8 + 2 * W2), x = t < 2.9 ? -W2 : t > 2.9 + 2 * W2 ? W2 : t - 2.9 - W2, y = t < 2.9 ? .3 + t : t > 2.9 + 2 * W2 ? 3.2 - (t - 2.9 - 2 * W2) : 3.2 + .05 * Math.cos(t * 5); box(x, y, 5.66, .045, .055, .045, i % 3 ? [1.9, 1.0, .34] : [1.7, .26, .10], 6); }

    const g = new T.Group(); g.name = 'shell ' + R.idx; g.visible = false; g.matrixAutoUpdate = false; g.add(mesh(mat, -8));
    { let half = 0; const S = pile(() => [half, 0, 0]), G_ = (p, col, h) => { half = h; const i0 = S.P.length / 3; for (const v of [-1, 1]) for (const u of [-1, 1]) S.point(p[0], p[1], p[2], Y, col, 0, 0, u, v); S.quads(i0, 1, 1, true); };
      for (const s of [-1, 1]) G_([s * 2.42, 2.46, 5.38], [.34, .19, .075], .8); for (const t of hangs) G_([t.x, (t.y || 3.35) - .02, t.z], [.26, .15, .06], .9);
      { const i0 = S.P.length / 3; for (const [z, w, v] of [[6.35, 1.7, -1], [1.2, 2.9, 1]]) for (const u of [-1, 1]) S.point(u * w, .03, z, Y, [.15, .22, .38], 1, 0, u, v); S.quads(i0, 1, 1, true); } g.add(S.mesh(soft, 4)); }
    { const S = pile(() => l3); S.face([-18, -1.25, 11.3], [36, 0, 0], [0, 5.6, 0], n, 1, 1, X, 0, 0, [R.idx * 5 - 18, -1.25, 36, 5.6]); g.add(S.mesh(town, -7)); }
    g.traverse(o => o.updateMatrixWorld(true)); scene.add(g); of.set(R, g); return g;
  }
  const tick = () => { const p = forced === null ? VR.persp === 'first' : forced, r = p && Stage.cur !== village && of.has(Stage.cur) ? Stage.cur : null, u = Stage.u; u.uFine.value = VR.im && VR.tier ? VR.tier.id === 'high' ? 1 : VR.tier.id === 'mid' ? .6 : 0 : 0; if (r === cur) return; if (cur) of.get(cur).visible = false; cur = r; if (r) of.get(r).visible = true; u.uShell.value = r ? r.W / 2 : 0; };
  return { of, make, tick, /* true or false by hand, nothing: by the view */ show(on) { forced = on === undefined ? null : !!on; tick(); }, async build(list) { for (const r of list) { if (!of.has(r)) make(r); await VR.breath(); } } };
})();
/* built when the game is packed, asked once a frame where the adapter asks what is in view: that happens also while the game rests */
{ const p0 = vkPrepare; vkPrepare = async tell => { await p0(tell); await vkShells.build(rooms); }; const c0 = VkWorld.cull; VkWorld.cull = function (o) { c0.call(this, o); vkShells.tick(); }; }
/* The painted set takes the snow off its front edge under a roof, corner by corner, and only above a hand's breadth: a triangle that kept one corner
   stretched toward the eye and stood in the room as a grey slab. Such corners sink under the floor instead, on every headset */
{ const i0 = Stage.init; Stage.init = function () { i0.call(this); const m = this.mat, a = '|| p.y > 4.2)) { gl_Position = vec4(0., 0., -9., 1.); return; }'; if (m.vertexShader.includes(a)) m.vertexShader = m.vertexShader.replace(a, '|| p.y > 4.2)) p.y = -.7;'); else console.warn('VR: the rule for snow under a roof has changed'); }; }
