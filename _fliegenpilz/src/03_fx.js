/* ---------- 3. Fire, snow, stars, aurora, small bits, ropes, tracks, and the final picture ---------- */
let renderer, camera, scene;                                   // scene: whichever place is on stage

/* Tracks are stamped into one texture and never fade, so keeping them all costs nothing. */
const Stamps = {
  max: 160, q: [], init(size) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); this.g = g;
    this.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide, uniforms: { uP: { value: TX.print }, uRect: U.uRect },
      vertexShader: 'attribute vec4 aA; attribute vec3 aB; uniform vec4 uRect; varying vec2 vU; varying float vK; void main(){ float c = cos(aB.x), s = sin(aB.x); vec2 p = position.xy * aA.zw; p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); vec2 w = (aA.xy + p - uRect.xy) * uRect.zw; vU = (vec2(mod(aB.y, 2.), floor(aB.y / 2.)) + clamp(position.xy * .5 + .5, .01, .99)) * .5; vU.y = 1. - vU.y; vK = aB.z; gl_Position = vec4(w * 2. - 1., 0., 1.); }',
      fragmentShader: 'uniform sampler2D uP; varying vec2 vU; varying float vK; void main(){ float a = texture2D(uP, vU).r * vK; gl_FragColor = vec4(a, a, a, a); }' });
    const mesh = new T.Mesh(g, this.m); mesh.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(mesh); this.cam = new T.Camera();
    this.rt = new T.WebGLRenderTarget(size, size, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.fresh = true; U.uDecal.value = this.rt.texture; U.uTx.value = 1 / size;
  },
  // cell: 0 boot, 1 hoof, 2 runner, 3 soft disc
  add(x, z, sx, sz, rot, cell, k = 1) { if (this.q.length < 600) this.q.push([x, z, sx, sz, rot, cell, k]); },
  flush() {
    if (!this.q.length && !this.fresh) return; const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(this.rt);
    if (this.fresh) { renderer.setClearColor(0, 0); renderer.clear(); this.fresh = false; }
    while (this.q.length) { const n = Math.min(this.max, this.q.length); for (let i = 0; i < n; i++) { const s = this.q[i]; this.a.setXYZW(i, s[0], s[1], s[2], s[3]); this.b.setXYZ(i, s[4], s[5], s[6]); } this.q.splice(0, n); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = n; renderer.render(this.sc, this.cam); }
    renderer.setRenderTarget(old); renderer.autoClear = ac;
  }
};

/* Flames and halos: camera-facing quads. t is the uXmas level at which each one lights. */
class Flames {
  constructor(sc, L, extra = 0) {
    const n = L.length + extra, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.p = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.s = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aP', this.p); g.setAttribute('aS', this.s);
    L.forEach((f, i) => this.set(i, f)); this.base = L.length; this.n = n; g.instanceCount = L.length; this.g = g;
    const m = this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(),
      vertexShader: SMALL_GLSL + 'attribute vec4 aP; attribute vec3 aS; varying vec2 vU; varying vec3 vS; void main(){ vU = uv; vS = aS; float on = smoothstep(aS.z, aS.z + .06, uXmas); vec4 c = viewMatrix * modelMatrix * vec4(aP.xyz, 1.); vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 rt = normalize(cross(up, vec3(0., 0., 1.))); vec2 q = vec2(uv.x - .5, uv.y - (aS.y > .5 ? .5 : .06)); if (aS.y > .5) { rt = vec3(1., 0., 0.); up = vec3(0., 1., 0.); q *= 3.6; } c.xyz += (rt * q.x * .8 + up * q.y) * aP.w * on; c.z += .12; gl_Position = projectionMatrix * bend(c); if (on < .01) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: SMALL_GLSL + `uniform sampler2D uNoise; varying vec2 vU; varying vec3 vS; void main(){ vec3 rb = pal(vS.x * 3. + uTime * .13); float tr = uTrip * uTrip * uGent; if (vS.y > .5) { float d = length(vU - .5) * 2.; float a = mix(pow(max(1. - d, 0.), 2.6), burst(vU * 2. - 1.), tr * .8); gl_FragColor = vec4(mix(vec3(1., .56, .2), rb, tr * .5) * a * .5, 1.); return; }
        vec2 p = vec2(vU.x * 2. - 1., vU.y); float t = uTime + vS.x * 31.; float n = texture2D(uNoise, vec2(p.x * .13 + vS.x, p.y * .2 - t * .3)).g, n2 = texture2D(uNoise, vec2(p.x * .3 - vS.x, p.y * .42 - t * .55)).b;
        p.x += (n - .5) * p.y * 1.5; float w = .56 * sqrt(clamp(p.y / .16, 0., 1.)) * pow(max(1. - p.y, 0.), .8) + .001; float d = abs(p.x) / w + (n2 - .5) * 1.5 * p.y; float b = 1. - smoothstep(.25, 1., d); if (b < .01) discard;
        float core = 1. - smoothstep(0., .62, d + p.y * .7); vec3 c = mix(vec3(1.5, .2, .02), vec3(2.6, 1.05, .16), b); c = mix(c, vec3(3.4, 2.6, 1.2), core); c = mix(c, rb * 2.6, tr * .6 * (1. - core * .5)); gl_FragColor = vec4(c * b * 1.1, 1.); }` })); m.frustumCulled = false; m.renderOrder = 6; sc.add(m);
  }
  set(i, f) { this.p.setXYZW(i, f.x, f.y, f.z, f.s); this.s.setXYZ(i, (i * .618) % 1, f.halo ? 1 : 0, f.t === undefined ? -1 : f.t); }
}

/* Falling things around the point of interest. Snowflakes that turn into drifting stars as he eats. */
function addFlakes(sc, n, box, o = {}) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); s.set([Math.random(), Math.random(), Math.random()], i * 3); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 3));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uSnow: U.uSnow, uC: { value: V() }, uB: { value: V(...box) }, uPx: { value: 1 }, uMode: { value: o.leaf ? 1 : o.plain ? -1 : 0 }, uWind: { value: V(.5, -1.5, .1) } }),
    vertexShader: SMALL_GLSL + `attribute vec3 aS; uniform float uPx, uMode, uSnow; uniform vec3 uC, uB, uWind; varying float vA, vR, vH; void main(){
      vec3 v = uMode > .5 ? vec3(.7 + aS.x * .4, -(.5 + aS.y * .5), .2) : vec3(uWind.x + aS.x * .5, uWind.y * (.7 + aS.y * .6) * (1. - uTrip * .45 * uGent), uWind.z);
      vec3 q = position * uB + v * uTime; float w = uMode > .5 ? 1.1 : .35 + uTrip * .8; q.x += sin(uTime * (.7 + aS.x) + aS.y * 30.) * w; q.z += cos(uTime * (.6 + aS.y) + aS.x * 30.) * w * .85; q = mod(q - uC, uB) - uB * .5 + uC;
      vec4 c = bend(viewMatrix * vec4(q, 1.)); gl_Position = projectionMatrix * c; float st = uTrip * uTrip * uGent * (uMode < -.5 ? .12 : 1.); float sz = uMode > .5 ? mix(.07, .13, aS.x) : mix(.05, .13, aS.x * aS.x) * (1. + st * 5. * step(.72, aS.z)); gl_PointSize = clamp(sz * uPx * projectionMatrix[1][1] / -c.z, 1.5, 110.);
      float on = uMode > .5 ? step(aS.z, .8 - uSnow * 2.) : smoothstep(aS.z * .8 + .02, aS.z * .8 + .16, uSnow * 1.05); vA = on * mix(.6, 1., aS.y); vR = aS.x * 6.28 + uTime * (aS.y - .5) * (uMode > .5 ? 5. : 1.6); vH = aS.z * 3. + uTime * .08; if (on < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: SMALL_GLSL + `uniform float uMode; varying float vA, vR, vH; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vR), s = sin(vR); p = mat2(c, s, -s, c) * p;
      if (uMode > .5) { float d = length(vec2(p.x * .8, p.y * (2.4 + sin(vR * 3.) * 1.1) + p.x * p.x * .5)); if (d > .72) discard; gl_FragColor = vec4(mix(vec3(.42, .17, .03), vec3(.6, .36, .06), fract(vH * 7.)), vA); return; }
      float st = uTrip * uTrip * uGent * (uMode < -.5 ? .12 : 1.); float d = length(p); float disc = smoothstep(1., .25, d); float k = clamp(st * 1.4, 0., 1.); if (k < .01) { gl_FragColor = vec4(.84, .91, 1.05, disc * vA); return; }
      float b = burst(p), w = smoothstep(.8, 2., b); gl_FragColor = vec4(mix(vec3(.84, .91, 1.05), mix(pal(vH) * 1.5, vec3(1.5, 1.3, .95), w), k), mix(disc, min(b, 1.), k) * vA); }` }));
  m.frustumCulled = false; m.renderOrder = 8; sc.add(m); return m;
}

/* Smoke from the camp fire and from chimneys. In the trip it curls into paisley ribbons. */
function addSmoke(sc, pts) {
  const per = 12, n = pts.length * per, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); pts.forEach((p, i) => { for (let k = 0; k < per; k++) a.set([p[0], p[1], p[2], k / per + i * .13], (i * per + k) * 4); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uK: { value: .32 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; varying vec2 vU; varying float vL, vS; void main(){ vU = uv; float l = fract(uTime * .065 + aP.w); vL = l; vS = aP.w; vec3 p = aP.xyz + vec3(l * l * 3. + sin(l * 7. + aP.w * 9.) * .25, l * 6., -l * .8); vec4 c = viewMatrix * vec4(p, 1.); float a = aP.w * 40. + l * 1.6; vec2 q = (uv - .5) * mix(.6, 3., l); q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); c.xy += q; gl_Position = projectionMatrix * bend(c); }',
    fragmentShader: SMALL_GLSL + 'uniform float uK; varying vec2 vU; varying float vL, vS; uniform sampler2D uNoise; void main(){ float d = length(vU - .5) * 2.; float n = texture2D(uNoise, vU * .45 + vS * 3.).g; float a = smoothstep(1., .1, d + (n - .5) * 1.1) * smoothstep(0., .1, vL) * pow(max(1. - vL, 0.), 1.3) * uK; vec3 c = mix(vec3(.6, .45, .36), vec3(.42, .44, .52), smoothstep(0., .3, vL)); c = mix(c, pal(vL * 1.4 + vS + n) * .8, uTrip * uTrip * uGent * .7); gl_FragColor = vec4(c, a); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Curtains of aurora that drift between the camera and the forest once he is well into it */
function addAurora(sc) {
  const g = new T.PlaneGeometry(1, 1, 70, 1), grp = G3(sc); for (let i = 0; i < 3; i++) { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: smallU({ uI: { value: i } }),
    vertexShader: SMALL_GLSL + 'uniform float uI; varying vec2 vU; void main(){ vU = uv; float x = (uv.x - .5) * 62.; float t = uTime * .13 + uI * 2.1; vec3 p = vec3(x, 5.5 + uv.y * 7. + sin(x * .13 + t * 1.3) * 1.2, (uI - 1.) * 9. + sin(x * .11 + t) * 4.5 + sin(x * .27 - t * 1.7) * 1.4); gl_Position = projectionMatrix * bend(modelViewMatrix * vec4(p, 1.)); }',
    fragmentShader: SMALL_GLSL + 'uniform float uI; uniform sampler2D uNoise; varying vec2 vU; void main(){ float r = texture2D(uNoise, vec2(vU.x * 1.7 + uTime * .006 + uI * .3, vU.y * .03 + uTime * .01)).b; float r2 = texture2D(uNoise, vec2(vU.x * 5. - uTime * .01, .3 + uI * .2)).g; float a = smoothstep(.3, .75, r) * (.55 + .6 * r2) * smoothstep(0., .18, vU.y) * pow(max(1. - vU.y, 0.), 1.5) * smoothstep(0., .1, vU.x) * smoothstep(1., .9, vU.x); float k = smoothstep(.3, .8, uTrip) * mix(.55, 1., uGent); vec3 c = mix(vec3(.12, .95, .5), pal(vU.x * 1.3 + uI * .33 + vU.y * .5 + uTime * .04), .35 + .6 * uTrip * uGent); gl_FragColor = vec4(c * a * k * .2, 1.); }' })); m.frustumCulled = false; m.renderOrder = 9; grp.add(m); } return grp;
}
/* Morning mist low between the trunks, gone once the snow comes */
function addMist(sc) {
  const n = 22, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const t = R(TAU), r = R(13, 34); a.set([Math.cos(t) * r, R(.5, 1.3), Math.sin(t) * r, R()], i * 4); } g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uSnow: U.uSnow, uFlat: { value: 0 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; uniform float uFlat; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aP.w; vec3 q = aP.xyz + vec3(sin(uTime * .05 + aP.w * 9.) * 3., uFlat * .3, 0.); q.xz += (uv - .5) * vec2(15., 9.) * uFlat; vec4 c = viewMatrix * vec4(q, 1.); c.xy += (uv - .5) * vec2(13., 4.2) * (1. - uFlat); gl_Position = projectionMatrix * bend(c); }', fragmentShader: SMALL_GLSL + 'uniform float uSnow; uniform sampler2D uNoise; varying vec2 vU; varying float vS; void main(){ vec2 p = vU * 2. - 1.; float n = texture2D(uNoise, vU * vec2(.5, .2) + vec2(uTime * .006 + vS, vS)).g; float a = smoothstep(1., .0, length(p)) * smoothstep(.25, .7, n) * .26 * (1. - smoothstep(.1, .6, uSnow)); gl_FragColor = vec4(mix(vec3(.85, .62, .36), pal(vS + uTime * .05), uTrip * .5), a); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Shafts of low sun between the trunks, and later of moonlight */
function addShafts(sc) {
  const n = 16, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([R(), R(), R(), R()], i * 4); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: smallU({ uSunD: U.uSunD, uSunC: U.uSunC, uC: { value: V() }, uK: { value: 1 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; uniform vec3 uSunD, uC; varying vec2 vU; varying float vS, vD; void main(){ vU = uv; vS = aP.w; vec3 b = vec3(aP.x * 46., 0., aP.y * 40.); b.xz = mod(b.xz - uC.xz, vec2(46., 40.)) - vec2(23., 27.) + uC.xz; vec3 up = normalize(uSunD), sd = normalize(cross(up, cameraPosition - b)); vec3 p = b + up * uv.y * 21. + sd * (uv.x - .5) * mix(1.2, 4.2, aP.z); vD = length(b.xz - uC.xz); gl_Position = projectionMatrix * bend(viewMatrix * vec4(p, 1.)); }',
    fragmentShader: SMALL_GLSL + 'uniform vec3 uSunC; uniform float uK; uniform sampler2D uNoise; varying vec2 vU; varying float vS, vD; void main(){ float n = texture2D(uNoise, vec2(vU.x * .35 + vS * 7., uTime * .012 + vS)).g; float a = smoothstep(0., .5, vU.x) * smoothstep(1., .5, vU.x) * smoothstep(0., .22, vU.y) * smoothstep(1., .45, vU.y) * smoothstep(.34, .7, n) * smoothstep(3., 9., vD) * (.7 + .3 * sin(uTime * .3 + vS * 20.)); gl_FragColor = vec4(mix(uSunC, pal(vS + uTime * .04) * .6, uTrip * uTrip * uGent * .6) * a * uK, 1.); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Chips, sparks, snow puffs, leaves: small bits with weight */
const Bits = {
  init() {
    this.n = PHONE ? 420 : 760; this.k = 0; this.d = Array.from({ length: this.n }, () => ({ on: 0, p: V(), v: V(), s: 0, t: 0, kind: 0, r: MR(TAU), c: new T.Color() }));
    const mk = (geo, mat) => { const m = new T.InstancedMesh(white(geo), mat, this.n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, _c.set(0xffffff)); return m; }, P = p => painted(new T.MeshLambertMaterial({ vertexColors: true, side: p.two ? T.DoubleSide : T.FrontSide }), { rim: 0 });
    this.all = [mk(new T.BoxGeometry(1, .3, .5), P({})), mk(new T.IcosahedronGeometry(1, 0), M.glow), mk(new T.IcosahedronGeometry(1, 0), P({})), mk(new T.PlaneGeometry(1.4, .8), P({ two: 1 })), mk(starGeo(1, .4), M.glow)];
  },
  to(sc) { this.all.forEach(m => sc.add(m)); for (const d of this.d) d.on = 0; },
  one(kind, x, y, z, vx, vy, vz, s, t, c) { const d = this.d[this.k = (this.k + 1) % this.n]; d.on = 1; d.kind = kind; d.p.set(x, y, z); d.v.set(vx, vy, vz); d.s = s; d.t = t; if (c !== undefined) typeof c === 'number' ? d.c.set(c) : d.c.copy(c); else d.c.setScalar(1); return d; },
  // kind: 0 chip, 1 spark, 2 snow, 3 leaf, 4 star
  burst(kind, p, n, sp, o = {}) { const dir = o.dir || _n.set(0, 1, 0), dx = dir.x, dy = dir.y, dz = dir.z, w = o.wide === undefined ? .7 : o.wide; for (let i = 0; i < n; i++) { const a = MR(TAU), u = MR(-1, 1), q = Math.sqrt(1 - u * u), k = sp * MR(.35, 1.15), j = o.spread || .1; this.one(kind, p.x + MR(-j, j), p.y + MR(-j, j), p.z + MR(-j, j), (dx + Math.cos(a) * q * w) * k, (dy + u * w) * k, (dz + Math.sin(a) * q * w) * k, (o.s || .06) * MR(.5, 1.4), (o.t || 1.2) * MR(.6, 1), typeof o.c === 'function' ? o.c() : o.c); } },
  step(dt, floor) {
    for (const d of this.d) { if (!d.on) continue; d.t -= dt; if (d.t <= 0) { d.on = 0; continue; } const k = d.kind, soft = k === 1 || k === 4; d.v.y -= (soft ? .4 : k === 3 ? 2.2 : k === 2 ? 5 : 13) * dt; if (soft || k > 1) d.v.multiplyScalar(Math.max(0, 1 - (soft ? 1.5 : 1.8) * dt)); if (k === 3) { d.v.x += Math.sin(d.t * 5 + d.r) * 3 * dt; d.v.z += Math.cos(d.t * 4 + d.r) * 3 * dt; } d.p.addScaledVector(d.v, dt); const f = floor(d.p.x, d.p.z); if (!soft && d.p.y < f + .02) { if (k === 2) d.on = 0; else { d.p.y = f + .02; d.v.multiplyScalar(.3); d.v.y = Math.abs(d.v.y) * .4; } } }
  },
  draw() { const c = [0, 0, 0, 0, 0]; for (const d of this.d) { if (!d.on) continue; const m = this.all[d.kind]; _q.setFromEuler(_e.set(d.kind === 4 ? 0 : d.t * 7 + d.r, d.r, d.t * (d.kind === 4 ? 2 : 6))); _s.setScalar(d.s * Math.min(1, d.t * 2.4)); m.setMatrixAt(c[d.kind], _m.compose(d.p, _q, _s)); m.setColorAt(c[d.kind]++, d.c); } this.all.forEach((m, i) => { m.count = c[i]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
};
const glowPal = (k = 2.4) => { const c = mpick([[1, .03, .03], [1, .03, .03], [.03, .75, .12], [.03, .75, .12], [1, .55, .10], [1, .86, .62]]); return new T.Color(k * c[0], k * c[1], k * c[2]); };   // red, green, gold, candle white
const gold = () => new T.Color(3.4, MR(1.6, 2.4), MR(.3, .8));

/* Ropes: lead lines, the lasso, reins. All in one strip mesh rewritten each frame. */
const Ropes = {
  init() { const n = this.max = 26, s = this.seg = 9, g = new T.BufferGeometry(); this.p = new Float32Array(n * (s + 1) * 2 * 3); const nn = new Float32Array(this.p.length), ix = []; for (let i = 0; i < nn.length; i += 3) nn[i + 1] = 1; for (let r = 0; r < n; r++) for (let i = 0; i < s; i++) { const a = (r * (s + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(ix); this.mesh = new T.Mesh(white(g), painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0xb08a55, side: T.DoubleSide }), { rim: 0, fNormal: 'normal = normalize(vNormal);' })); this.mesh.frustumCulled = false; this.k = 0; },
  begin() { this.k = 0; },
  add(a, b, sag, w = .028) { if (this.k >= this.max) return; const s = this.seg, o = this.k++ * (s + 1) * 6; _n.copy(camera.position).sub(a); _v.copy(b).sub(a); _n.cross(_v).normalize().multiplyScalar(w); for (let i = 0; i <= s; i++) { const t = i / s, x = mix(a.x, b.x, t), y = mix(a.y, b.y, t) - sag * 4 * t * (1 - t), z = mix(a.z, b.z, t), q = o + i * 6; this.p[q] = x + _n.x; this.p[q + 1] = y + _n.y; this.p[q + 2] = z + _n.z; this.p[q + 3] = x - _n.x; this.p[q + 4] = y - _n.y; this.p[q + 5] = z - _n.z; } },
  end() { this.mesh.geometry.setDrawRange(0, this.k * this.seg * 6); this.mesh.geometry.attributes.position.needsUpdate = true; }
};

/* The final picture: bloom, tilt-shift, light trails, the warp and kaleidoscope, grade, brushwork */
const Post = {
  init() {
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, rt = (x = {}) => new T.WebGLRenderTarget(4, 4, { ...o, ...x });
    this.main = rt({ depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.ao = [rt({ type: T.UnsignedByteType }), rt({ type: T.UnsignedByteType })]; this.aoOn = true; this.lv = [0, 1, 2, 3, 4].map(() => rt()); this.up = [0, 1, 2, 3].map(() => rt()); this.b1 = rt(); this.b2 = rt(); this.tr = [rt(), rt()]; this.ldr = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', mk = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false }), HUE = 'vec3 hue(vec3 c, float a){ float q = abs(a); return mix(c, dot(c, vec3(.3, .59, .11)) * mix(vec3(1.65, .82, .16), a > 0. ? vec3(2., .12, .05) : vec3(.14, 1.12, .24), smoothstep(.16, .40, q)), smoothstep(.14, .56, q) * .74); }\n';
    this.down = mk({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, vUv).rgb * 4.; c += texture2D(t, vUv + px * vec2(1., 1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv - px).rgb; gl_FragColor = vec4(min(c / 8., vec3(14.)), 1.); }');
    this.upm = mk({ t: { value: null }, a: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t, a; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vUv + px * vec2(x, y)).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. + texture2D(a, vUv).rgb, 1.); }');
    this.blur = mk({ t: { value: null }, dir: { value: new T.Vector2() }, foc: { value: new T.Vector3(.5, .16, 1) } }, 'uniform sampler2D t; uniform vec2 dir; uniform vec3 foc; void main(){ float k = 1.; vec3 c = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float f = float(i), g = exp(-f * f / 14.); c += min(texture2D(t, vUv + dir * f * k).rgb, vec3(7.)) * g; w += g; } gl_FragColor = vec4(c / w, 1.); }');
    // where surfaces meet it gets darker: read from the depth picture at half size, then smoothed without crossing edges
    const DEP = 'uniform highp sampler2D d; uniform vec4 pr; float lin(vec2 u){ float z = texture2D(d, u).r * 2. - 1.; return pr.z / (z + pr.w); } vec3 at(vec2 u){ float z = lin(u); return vec3((u * 2. - 1.) / pr.xy * z, -z); }\n';
    this.aom = mk({ d: { value: null }, pr: { value: new T.Vector4() }, px: { value: new T.Vector2() }, rad: { value: .7 } }, DEP + `uniform vec2 px; uniform float rad; void main(){ vec3 p = at(vUv); float z = -p.z; if (z > 90.) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
      vec3 r = at(vUv + vec2(px.x, 0.)) - p, l = p - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - p, b = p - at(vUv - vec2(0., px.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
      float R = rad * pr.y / z * .5, a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.; R = min(R, .22); for (int i = 0; i < 11; i++) { float f = (float(i) + .6) / 11., a = a0 + float(i) * 2.4; vec2 o = vec2(cos(a) * pr.x / pr.y, sin(a)) * R * f; vec3 v = at(vUv + o) - p; float vv = dot(v, v), vn = dot(v, n) - .012 * z * .1 - .012; float q = max(rad * rad - vv, 0.); s += q * q * q * max(vn / (vv + .012), 0.); }
      float k = max(0., 1. - s * 5. / (pow(rad, 6.) * 11.) * 1.15); gl_FragColor = vec4(k, k, min(z / 90., 1.), 1.); }`);
    this.aob = mk({ t: { value: null }, dir: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 dir; void main(){ vec4 c = texture2D(t, vUv); float z = c.b, s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(t, vUv + dir * float(i)); float k = exp(-float(i * i) / 6.) * max(0., 1. - abs(q.b - z) * 90. / (.25 + z * 6.)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, s / w, z, 1.); }');
    // light trails: the last frame, slightly larger, turned and shifted in hue, wherever this frame is not brighter
    this.trail = mk({ t: { value: null }, p: { value: null }, uKeep: { value: 0 }, asp: { value: 1 } }, HUE + 'uniform sampler2D t, p; uniform float uKeep, asp; void main(){ vec2 q = (vUv - .5) * vec2(asp, 1.); q = mat2(.99998, .006, -.006, .99998) * q * .991; vec3 o = texture2D(p, q / vec2(asp, 1.) + .5).rgb; o = max(hue(o, .07), 0.) * uKeep; vec3 n = min(texture2D(t, vUv).rgb, vec3(5.)); float l = max(n.r, max(n.g, n.b)); n *= smoothstep(1.1, 2.4, l) * .8; gl_FragColor = vec4(min(max(n, o - .006), vec3(2.2)), 1.); }');
    this.fin = mk({ t: { value: null }, bl: { value: null }, bm: { value: null }, tr: { value: null }, ao: { value: null }, d: { value: null }, pr: this.aom.uniforms.pr, uAO: { value: 1 }, dof: { value: new T.Vector4(20, 9, 26, 1) }, uNoise: U.uNoise, foc: this.blur.uniforms.foc, uTime: U.uTime, uTrip: U.uTrip, uGent: U.uGent, uFly: U.uFly, uK: { value: 0 }, uTint: { value: V(1, 1, 1) }, uExp: { value: 1.2 }, uFade: { value: 0 }, res: { value: new T.Vector2() } }, HUE + DEP + `uniform sampler2D t, bl, bm, tr, ao, uNoise; uniform float uAO; uniform vec4 dof; uniform vec3 foc, uTint; uniform float uTime, uTrip, uGent, uFly, uK, uExp, uFade; uniform vec2 res;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      vec3 look(vec2 uv, float k, vec2 ca){ vec3 c = vec3(texture2D(t, uv + ca).r, texture2D(t, uv).g, texture2D(t, uv - ca).b); return mix(c, texture2D(bl, uv).rgb, k); }
      void main(){ float asp = res.x / res.y; vec2 p = (vUv - .5) * vec2(asp, 1.); float r = length(p), rm = length(vec2(asp, 1.)) * .5, e = smoothstep(.12, .95, r / rm), T = uTime; float tw = uTrip * uTrip * uGent;
      vec2 nq = vUv * res; vec2 uv = vUv + (texture2D(uNoise, nq / 210.).gb - .5) * 2.6 / res;
      // slow ripples, strongest at the edges so the middle stays readable
      vec2 w = vec2(sin(p.y * 8. + T * .8) + .5 * sin(p.y * 15. - T * .55), cos(p.x * 7. - T * .7) + .5 * cos(p.x * 13. + T * .5)); w += p / (r + .05) * sin(r * 17. - T * 1.4) * 1.2; uv += w * (.0016 + .0125 * e) * tw;
      uv = (uv - .5) * (1. - tw * .02 * sin(T * .5) - tw * .03 * e) + .5; vec2 ca = p * e * tw * .016;
      float zz = lin(uv); float k = dof.w * clamp(max((zz - dof.x - dof.z * .28) / dof.z, (dof.x - dof.y - zz) / dof.y * 1.6), 0., 1.); vec3 c = look(uv, k, ca);
      if (uAO > .5) { float ao_ = texture2D(ao, uv).r; c *= mix(vec3(.16, .15, .22), vec3(1.), smoothstep(0., 1., ao_)); }
      // kaleidoscope folds creep in from the rim
      if (uK > .003) { float a = atan(p.y, p.x) + T * .045, sg = 6.28318 / 10.; a = abs(mod(a, sg) - sg * .5) + T * .03; float rr = r * .8 + .04 * sin(T * .3); vec2 q = vec2(cos(a), sin(a)) * rr / vec2(asp, 1.) + .5; q = abs(mod(q + 1., 2.) - 1.); float fr = r / rm; float m = smoothstep(mix(1.05, .12, uK), mix(1.3, .62, uK), fr + .05 * sin(a * 20.)) ; vec3 kc = look(q, .25, ca); kc = max(hue(kc, .9 * sin(T * .2 + fr * 4.)), 0.); c = mix(c, kc, m * min(1., uK * 2.)); }
      vec3 tl = texture2D(tr, uv).rgb; c = c * .93 + texture2D(bm, uv).rgb * (.03 + .008 * tw); c += tl * .30 * tw * (1. - .55 * clamp(dot(c, vec3(.33)), 0., 1.)); c = max(hue(c, sin(T * .17) * .5 * tw * e), 0.);
      c *= uTint * uExp; c = aces(c); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, mix(1., 1.2, uTrip)), 0.); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.4, .95, l) * .5);
      vec2 q2 = vUv - .5; c *= 1. - dot(q2, q2) * mix(.75, .45, uTrip); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, vec3(.98, .93, .85), uFade); gl_FragColor = vec4(c, 1.); }`);
    // last: a little sharpening and grain. The brushwork only creeps in with the mushrooms.
    this.paint = mk({ t: { value: null }, res: this.fin.uniforms.res, uNoise: U.uNoise, amt: { value: 0 }, shp: { value: .5 } }, `uniform sampler2D t, uNoise; uniform vec2 res; uniform float amt, shp; void main(){ vec2 px = 1. / res; vec3 o = texture2D(t, vUv).rgb, a = texture2D(t, vUv + vec2(px.x, 0.)).rgb, b = texture2D(t, vUv - vec2(px.x, 0.)).rgb, d = texture2D(t, vUv + vec2(0., px.y)).rgb, e = texture2D(t, vUv - vec2(0., px.y)).rgb;
      vec3 lo = min(o, min(min(a, b), min(d, e))), hi = max(o, max(max(a, b), max(d, e))); vec3 c = clamp(o + (o * 4. - a - b - d - e) * shp * .25, lo - .03, hi + .03);
      if (amt > .02) { vec3 best = c; float bv = 9.; for (int q = 0; q < 4; q++) { vec2 s = vec2(q == 0 || q == 2 ? -1. : 1., q < 2 ? -1. : 1.); vec3 m = vec3(0.), v = vec3(0.); for (int x = 0; x <= 2; x++) for (int y = 0; y <= 2; y++) { vec3 k = texture2D(t, vUv + px * s * vec2(x, y)).rgb; m += k; v += k * k; } m /= 9.; v = abs(v / 9. - m * m); float ee = v.r + v.g + v.b; if (ee < bv) { bv = ee; best = m; } } c = mix(c, best, amt); }
      float n = texture2D(uNoise, vUv * res / 256.).r - .5; c *= 1. + n * .028; gl_FragColor = vec4(c, 1.); }`);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.fin); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); this.cam = new T.Camera(); this.flip = 0;
  },
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.ldr.setSize(w, h); let a = w, b = h; this.lv.forEach((r, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); r.setSize(a, b); if (i < 4) this.up[i].setSize(a, b); if (i === 0) { this.ao.forEach(t => t.setSize(a, b)); this.b1.setSize(a, b); this.b2.setSize(a, b); this.tr.forEach(t => t.setSize(a, b)); } }); this.fin.uniforms.res.value.set(w, h); },
  pass(m, to) { this.q.material = m; renderer.setRenderTarget(to); renderer.render(this.sc, this.cam); },
  render(sc, cam, dt) {
    renderer.setRenderTarget(this.main); renderer.render(sc, cam); let src = this.main; const e = cam.projectionMatrix.elements, f0 = this.fin.uniforms; this.aom.uniforms.pr.value.set(e[0], e[5], e[14], e[10]); f0.d.value = this.main.depthTexture;
    if (this.aoOn) { const a = this.aom.uniforms, q = this.aob.uniforms, W = this.ao[0].width, H = this.ao[0].height; a.d.value = this.main.depthTexture; a.px.value.set(1 / W, 1 / H); this.pass(this.aom, this.ao[0]); q.t.value = this.ao[0].texture; q.dir.value.set(1 / W, 0); this.pass(this.aob, this.ao[1]); q.t.value = this.ao[1].texture; q.dir.value.set(0, 1 / H); this.pass(this.aob, this.ao[0]); f0.ao.value = this.ao[0].texture; } f0.uAO.value = this.aoOn ? 1 : 0; this.paint.uniforms.amt.value = clamp((U.uTrip.value - .35) * .7) * .45; const d = this.down.uniforms; for (const l of this.lv) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); this.pass(this.down, l); src = l; }
    const u = this.upm.uniforms; src = this.lv[4]; for (let i = 3; i >= 0; i--) { u.t.value = src.texture; u.a.value = this.lv[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.upm, this.up[i]); src = this.up[i]; }
    const b = this.blur.uniforms, k = this.lv[0].height / 420; b.t.value = this.lv[0].texture; b.dir.value.set(k * 1.9 / this.lv[0].width, 0); this.pass(this.blur, this.b1); b.t.value = this.b1.texture; b.dir.value.set(0, k * 1.9 / this.lv[0].height); this.pass(this.blur, this.b2);
    const tr = this.trail.uniforms, x = U.uTrip.value * U.uGent.value; tr.t.value = this.lv[0].texture; tr.p.value = this.tr[this.flip].texture; tr.asp.value = this.w / this.h; tr.uKeep.value = x < .12 ? 0 : Math.pow(mix(.5, .955, clamp(x)), dt * 60); this.flip ^= 1; this.pass(this.trail, this.tr[this.flip]);
    const f = this.fin.uniforms; f.t.value = this.main.texture; f.bl.value = this.b2.texture; f.bm.value = this.up[0].texture; f.tr.value = this.tr[this.flip].texture; this.pass(this.fin, this.ldr); this.paint.uniforms.t.value = this.ldr.texture; this.pass(this.paint, null);
  }
};
