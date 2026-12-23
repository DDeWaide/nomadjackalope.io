/* ---------- 2. The stage: painted sets with depth, light and memory ---------- */
let renderer, camera, scene, DATA = null; const village = { col: [], houses: [], cleared: 0 }, rooms = [];
const Files = { // everything the page needs, with honest progress
  total: 0, done: 0, tell: null, tick() { this.done++; if (this.tell) this.tell(this.done / this.total); },
  img(src) { this.total++; return new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { this.tick(); ok(i); }; i.onerror = () => no(new Error('A picture did not load (' + src + '). Check the connection and open the page again.')); i.src = src + VER; }); },
  async json(src) { this.total++; const r = await fetch(src + VER); if (!r.ok) throw new Error('The village plan did not load. Check the connection and open the page again.'); const j = await r.json(); this.tick(); return j; }
};
function picTex(img, near, once) { const t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = near ? T.NearestFilter : T.LinearFilter; t.needsUpdate = true; if (once) t.onUpdate = () => { t.onUpdate = null; t.image = { width: img.width, height: img.height }; img.src = 'data:,'; }; return t; } // once: let go of the loaded picture after it reaches the graphics chip
const edge = (x, z) => Math.hypot(x / DATA.village.EX, (z - DATA.village.CZ) / DATA.village.EZ);
function groundH(x, z) { const g = DATA.village.gh, u = clamp((x - g.x0) / g.w * (g.n - 1), 0, g.n - 1.001), v = clamp((z - g.z0) / g.d * (g.m - 1), 0, g.m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = g.h, k = j * g.n + i; return mix(mix(h[k], h[k + 1], a), mix(h[k + g.n], h[k + g.n + 1], a), b); }

const Stage = {
  // the backdrop is one rectangle: picture, light, blood, prints, shadows and depth in a single shader
  init() {
    const g = DATA.village.gh, hf = new Uint16Array(g.n * g.m); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(g.h[i]); const gt = new T.DataTexture(hf, g.n, g.m, T.RedFormat, T.HalfFloatType); gt.magFilter = gt.minFilter = T.LinearFilter; gt.needsUpdate = true;
    const z4 = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 1, 0)); this.u = { ...U, uA: { value: null }, uL: { value: null }, uH: { value: null }, uB: { value: null }, uC: { value: TX.none }, uCH: { value: TX.none }, uCS: { value: new T.Vector4(1, 1, 1, 1) }, uLut: { value: null }, uBody: { value: TX.none }, uMap: { value: new T.Vector4() }, uCam: { value: new T.Vector4() }, uVP: { value: new T.Matrix4() }, uG: { value: gt }, uGR: { value: new T.Vector4(g.x0, g.z0, 1 / g.w, 1 / g.d) }, uGN: { value: new T.Vector2(g.n, g.m) }, uFlat: { value: 0 }, uDim: { value: z4(8) }, uSnowy: { value: 1 }, uDawn: { value: 0 }, uShK: { value: V(.8, .15, .1) } };
    this.mat = new T.ShaderMaterial({ depthFunc: T.AlwaysDepth, depthWrite: true, uniforms: this.u, vertexShader: 'uniform vec4 uCam; varying vec2 vW; void main(){ vW = uCam.xy + position.xy * uCam.zw; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
varying vec2 vW; uniform sampler2D uA, uL, uH, uB, uC, uCH, uLut, uKM, uBody, uG, uDecal, uNoise; uniform vec4 uMap, uGR, uRect, uCS, uER, uDim[8]; uniform vec2 uGN; uniform mat4 uVP; uniform float uFlat, uTx, uTime, uSnowy, uExp, uDawn; uniform vec3 uFl, uMoonC, uHF, uHL, uShK; ${LIGHT_GLSL}
const float CP = ${CP.toFixed(6)}, SP = ${SP.toFixed(6)};
float gnd(vec2 p) { if (uFlat > .5) return 0.; vec2 q = clamp((p - uGR.xy) * uGR.zw, 0., 1.); return texture2D(uG, (q * (uGN - 1.) + .5) / uGN).r; }
void main() {
  vec2 t = (vW - uMap.xy) * uMap.zw, tc = clamp(t, .0008, .9992); vec2 o2 = max(abs(t - .5) - .5, 0.) / uMap.zw; float off = max(o2.x, o2.y); if (off > 0.) { vec2 w_ = vec2(1.1, t.y > .5 ? .38 : .8), q_ = abs(mod(o2 + w_, 2. * w_) - w_) * uMap.zw; tc = clamp(tc - sign(t - .5) * q_ * step(1e-5, o2), .0008, .9992); }
  vec3 a8, k = texture2D(uL, tc).rgb, hh = texture2D(uH, tc).rgb; float h = hh.r; int id = int(hh.b * 255. + .5); vec2 tb = tc; vec4 st = id > 0 ? texelFetch(uLut, ivec2(id, 0), 0) : vec4(0.);
  if (st.x > .5) { if (st.y < .5 && textureSize(uLut, 0).x > 1 && texelFetch(uLut, ivec2(id, 1), 0).w > .5) { vec2 q_ = (vec2(tc.x, 1. - tc.y) * uCS.xy + texelFetch(uLut, ivec2(id, 1), 0).xy) * uCS.zw; q_.y = 1. - q_.y; a8 = texture2D(uC, q_).rgb; h = texture2D(uCH, q_).r; } else { a8 = texture2D(uB, tc).rgb; h = hh.g; } } else { if (st.z != 0.) tb.x += st.z * uMap.z; a8 = texture2D(uA, tb).rgb; }
  vec3 A = pow(a8, vec3(2.2)); h = h * h * 21. - 1.; float z = (h * CP - vW.y) / SP, g = gnd(vec2(vW.x, z)), on = 0.;
  if (abs(h - g) < .17) { on = 1.; z = (g * CP - vW.y) / SP; g = gnd(vec2(vW.x, z)); z = (g * CP - vW.y) / SP; h = g; } vec3 P = vec3(vW.x, h, z);
  if (off > 0.) { float n_ = texture2D(uNoise, vW * .11).g; A = mix(A, vec3(dot(A, vec3(.33))) * vec3(.62, .82, 1.35), smoothstep(0., 2.5, off) * .7) * mix(1., .75 + .5 * n_, smoothstep(0., 1.5, off)) * mix(1., .34, smoothstep(1., 8., off)); on = 0.; }
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r); for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length((P.xz - uDim[i].xy) * vec2(1., 1.)); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  float sh = shade_(P + vec3(0., .03, 0.), .003, 1.6), shl = 1. - (1. - sh) * on; vec3 mc = 1. - (1. - sh) * uShK.x * vec3(.86, 1., 1.1); vec2 kk = vec2(k.g * mix(1., shl, uShK.y), k.b * mix(1., shl, uShK.z));
  vec3 lit = uMoonC * k.r * uFl.x * max(mc, 0.) + vec3(kk.x * lamp + kk.y * uFl.z); /* moon shadows take the blue out and leave the lamplight */ vec3 c = A * lit; float la = dot(A, vec3(.299, .587, .114)); vec3 alb = mix(clamp(A / (la + .03) * .34, 0., 1.), vec3(.82, .85, .9), on * uSnowy);
  vec3 tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * (on > .5 ? clamp(d.y / sqrt(q) * .7 + .3, 0., 1.) : .7); }
  float near_ = off > 0. ? 0. : max(on, 1. - smoothstep(.25, .6, h - g));
  if (near_ > .01) { vec2 du = (P.xz - uRect.xy) * uRect.zw; vec4 dc = texture2D(uDecal, du);
    float px = texture2D(uDecal, du + vec2(uTx, 0.)).g - texture2D(uDecal, du - vec2(uTx, 0.)).g, pz = texture2D(uDecal, du + vec2(0., uTx * uRect.w / uRect.z)).g - texture2D(uDecal, du - vec2(0., uTx * uRect.w / uRect.z)).g;
    dc *= near_; float rel = clamp((px * .55 + pz * .75) * 1.5, -.55, .7) * uSnowy * near_; c *= (1. - min(dc.g, 1.) * .34 * uSnowy) * (1. + rel); tl *= 1. + rel;
    float n1 = texture2D(uNoise, P.xz * .9).g, n2 = texture2D(uNoise, P.xz * 3.1).b, b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16), deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2);
    c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy));
    if (b > .001) { float bx = texture2D(uDecal, du + vec2(uTx, 0.)).r - texture2D(uDecal, du - vec2(uTx, 0.)).r, bz = texture2D(uDecal, du + vec2(0., uTx)).r - texture2D(uDecal, du - vec2(0., uTx)).r; vec3 E = c / max(alb, .12); float le = dot(E, vec3(.34, .45, .21)); E = mix(E, vec3(le) * vec3(1.35, 1., .9), .55); vec3 bc = E * mix(vec3(.5, .011, .013), vec3(.11, .0015, .003), deep);
      float gls = pow(clamp(.62 + bx * 1.1 - bz * 1.6 + (n2 - .5) * .7, 0., 1.), 9.); bc += E * gls * deep * .5; c = mix(c, bc, b * .97); alb = mix(alb, mix(vec3(.6, .012, .014), vec3(.22, .003, .005), deep), b); } }
  vec4 bd = texture2D(uBody, tc); if (bd.a > .003) { vec3 bc = pow(bd.rgb / bd.a, vec3(2.2)); c = mix(c, bc * mix(1., shl, .4), bd.a * (off > 0. ? 0. : 1.)); alb = mix(alb, bc * 2., bd.a); }
  c += alb * tl * .8; gl_FragColor = vec4(c, 1.);
  float d = (uVP * vec4(P - vec3(0., SP, CP) * mix(.05, .09, on), 1.)).z * .5 + .5; gl_FragDepthEXT = off > 0. ? 1. : clamp(d, 0., 1.); }` });
    const m = this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
    const s = this.sun = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.mapSize.set(PHONE ? 1280 : 1536, PHONE ? 1280 : 1536); const c = s.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 60; c.updateProjectionMatrix(); s.shadow.autoUpdate = true; scene.add(s, s.target); U.uShTx.value = 1 / s.shadow.mapSize.x;
  },
  open(p) { // puts a place on the stage; a room's picture is only held while you are in it
    if (this.cur && this.cur !== p && this.cur !== village && this.cur.tex) { for (const t of this.cur.tex) t.dispose(); this.cur.tex = null; } this.cur = p; const m = p.map; if (!p.tex) p.tex = [picTex(p.img[0], 0, p === village), picTex(p.img[1]), picTex(p.img[2], 1, p === village), picTex(p.img[3]), picTex(p.img[4], 0, p === village), ...(p.img[5] ? [picTex(p.img[5]), picTex(p.img[6], 1)] : [])]; const u = this.u; u.uA.value = p.tex[0]; u.uL.value = p.tex[1]; u.uH.value = p.tex[2]; u.uB.value = p.tex[4]; u.uC.value = p.tex[5] || TX.none; u.uCH.value = p.tex[6] || TX.none; if (p.cs) u.uCS.value.set(p.cs[0], p.cs[1], 1 / p.cs[2], 1 / p.cs[3]); u.uLut.value = p.lutT; U.uKM.value = p.darkT; U.uE.value = p.tex[3]; p.tex[3].flipY = false; u.uMap.value.set(m.x0, m.v0, 1 / (m.x1 - m.x0), 1 / (m.v1 - m.v0)); U.uER.value.set(m.rect[0], m.rect[1], 1 / m.rect[2], 1 / m.rect[3]); U.uEM.value.set(...m.max); U.uHM.value.set(...m.hue[0]); U.uHL.value.set(...m.hue[1]); U.uHF.value.set(...m.hue[2]);
    u.uFlat.value = p === village ? 0 : 1; U.uFill.value = p === village ? 1.4 : 1.12; u.uSnowy.value = p === village ? 1 : 0; u.uShK.value.set(...(p === village ? [.68, .16, .12] : [.6, .42, .34])); U.uSun.value.set(...(p === village ? [-.42, .8, -.36] : [.12, .95, .3])).normalize(); this.dims();
  },
  dims() { this.u.uDim.value.forEach((v, i) => { const h = village.houses[i]; v.set(h.x + h.out[0] * .6, h.z + h.out[1] * .6, 4.3, Stage.cur === village && h.cleared ? .9 : 0); }); },
  body() { const p = this.cur; this.u.uBody.value = p.bodyRT ? p.bodyRT.texture : TX.none; },
  draw() { const c = cam, u = this.u, s = this.sun, d = U.uSun.value; u.uCam.value.set(c.x, c.v, c.hw, c.hv); camera.updateMatrixWorld(); u.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.body(); const z = -c.v / SP, R_ = Math.min(20, Math.max(c.hw, c.hv / SP * .62) + 2), sc = s.shadow.camera; if (Math.abs(sc.right - R_) > .5) { sc.left = sc.bottom = -R_; sc.right = sc.top = R_; sc.updateProjectionMatrix(); } const q = R_ / 40; s.target.position.set(Math.round(c.x / q) * q, 0, Math.round(z / q) * q); s.position.copy(s.target.position).addScaledVector(d, 30); s.updateMatrixWorld(); s.target.updateMatrixWorld(); if (s.shadow.map) { U.uSh.value = s.shadow.map.texture; U.uShM.value = s.shadow.matrix; U.uShOn.value = 1; } }
};
const toV = (y, z) => y * CP - z * SP; // where a point lands, up the picture

function openPlaces() {
  const v = DATA.village; Object.assign(village, { map: v.map, col: v.col, kids: [], houses: v.houses.map((h, i) => ({ ...h, idx: i, cleared: false })), fires: v.fires, scene }); DATA.rooms.forEach((r, i) => rooms.push({ ...r, idx: i, spec: village.houses[i], scene, kids: [], broken: [] })); window.KIDS_TOTAL = village.houses.reduce((a, h) => a + h.kids, 0);
  const s = (w, h, rect) => Stamps.target(w, h, rect); village.surf = s(PHONE ? 1536 : 2560, PHONE ? 1536 : 2560, [-27, -25, 54, 46]); for (const r of rooms) r.surf = s(PHONE ? 768 : 1024, PHONE ? 768 : 1024, [-r.W / 2 - 1.5, -r.D / 2 - 1.5, r.W + 3, r.D + 5]);
}
