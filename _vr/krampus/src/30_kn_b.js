
/* ---------- Part B: the world as geometry ----------
   Files vr/kn/PLACE.bin hold the village and the eight rooms as real shapes, cut into tiles. Every corner knows where it lies in the
   flat game's picture (page A) or in the page of hidden sides (page S). The shader is the flat stage's, with the place in space
   coming from the shape and not from the picture. */
const VkWorld = {
  base: '/vr/kn/', files: {}, leaf: { value: null }, pics: {}, groups: new Map(), mats: null, tris: 0,
  async get(name) { const r = await fetch(this.base + name + '.bin' + (VR.stamp ? '?v=' + VR.stamp : '')); if (!r.ok) throw new Error('A part of the village did not load. Check the connection and open the page again.'); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const n = new Uint32Array(b, 0, 2)[1], j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))); this.files[name] = { j, b, at: 8 + n }; return this.files[name]; },
  img(name) { return vkFetch(this.base + name + (VR.stamp ? '?v=' + VR.stamp : ''), name).then(r => this.pics[name] = r); },
  /* one mesh for each tile. id 0 is the set, 1..N a thing that stands, 512 + i what is seen once thing i is gone */
  build(p, name) {
    const f = this.files[name], g = new T.Group(); g.matrixAutoUpdate = false; g.name = 'world ' + name; g.visible = false; const list = [];
    const raw = new Uint8Array(f.b), at = f.at, un = f.un = (o, n, k, w, A) => { const out = new A(n * k); let r = at + o; for (let c = 0; c < k; c++) { let v = 0; if (w === 1) for (let i = 0; i < n; i++) { v = (v + raw[r++]) & 255; out[i * k + c] = v; } else { const h = r + n; for (let i = 0; i < n; i++) { const z = raw[r + i] | raw[h + i] << 8; v = (v + (z >> 1 ^ -(z & 1))) & 65535; out[i * k + c] = v; } r = h + n; } } return out; };
    for (const q of f.j.meshes) {
      const G_ = new T.BufferGeometry(); G_.setAttribute('aP', new T.BufferAttribute(un(q.p, q.nv, 4, 2, Int16Array), 4)); G_.setAttribute('aN', new T.BufferAttribute(un(q.n, q.nv, 4, 1, Int8Array), 4)); G_.setAttribute('aU', new T.BufferAttribute(un(q.u, q.nv, 4, 2, Uint16Array), 4, true)); if (q.c !== undefined) G_.setAttribute('aC', new T.BufferAttribute(un(q.c, q.nv, 4, 1, Uint8Array), 4, true));
      G_.setIndex(new T.BufferAttribute(un(q.i, q.ni, 1, 2, Uint16Array), 1)); const m = new T.Mesh(G_, this.mats[q.m || 'set']); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = q.m === 'leaf' ? -9 : -10; m.name = 'tile'; const b = new T.Box3(V(...q.box.slice(0, 3)), V(...q.box.slice(3, 6))); G_.boundingBox = b; G_.boundingSphere = b.getBoundingSphere(new T.Sphere()); g.add(m); list.push({ m, b, tris: q.ni / 3 });
    }
    scene.add(g); const w = { g, list, j: f.j, feet: null }; { const F = f.j.feet || [[0, 0, 0, -1]], a = new Float32Array(512 * 4); a.fill(-1); F.forEach((v, i) => a.set(v, i * 4)); /* the arch between the two pillars of the gate goes down with them and stays as wide as they stand apart (+100). By itself it folded long before them and hung in the air between them, small */ F.forEach((v, i) => { const two = v[3] > 1.5 ? F.filter(q => q[3] < 1 && Math.abs(q[2] - v[2]) < .05 && Math.abs(Math.abs(q[0] - v[0]) - v[3]) < .2) : []; if (two.length === 2) a[i * 4 + 3] = 100 + two[0][3]; }); const t = w.feet = new T.DataTexture(a, 512, 1, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; } this.groups.set(p, w); VkGlow.build(p, f); f.b = null; f.un = null; return w;
  },
  /* only what the chest's window shows is drawn */
  cull(o) { const w = this.groups.get(Stage.cur); if (!w) return; const hx = .65 * o.s * VR.wide, hz = .5 * o.s * VR.wide; let n = 0, k = 0; for (const t of w.list) { const b = t.b, on = b.max.x > o.x - hx && b.min.x < o.x + hx && b.max.z > o.z - hz && b.min.z < o.z + hz; t.m.visible = on; if (on) { n += t.tris; k++; } } this.tris = n; this.draws = k; },
  show(p) { for (const [q, w] of this.groups) w.g.visible = q === p; VkGlow.show(p); }
};

/* Everything that stands folds down at the window's edges and rises as it comes in, like a pop-up book. aU.z names the foot it stands on.
   uTop: the great tree on its way down */
const VK_FOLD = `uniform highp sampler2D uFeet; uniform vec3 uWin; uniform vec4 uTop; void vkFold(inout vec3 p, int o) { if (o < 1) return; vec4 f = texelFetch(uFeet, ivec2(o, 0), 0); if (f.w < 0.) return; bool arch = f.w > 99.; if (arch) f.w -= 100.; vec2 b = (f.xz - uWin.xy) / uWin.z; float r = f.w / uWin.z, k = smoothstep(r * .1, r * 1.3 + .01, .5 - b.y) * smoothstep(-r * .8 - .05, -r * .1, b.y + .5) * smoothstep(-r * .55 - .04, -r * .1 + .03, .65 - abs(b.x)); if (k < 1.) { k = k * (1. + .30 * sin(k * 3.1416) * k); p = arch ? vec3(p.x, f.y + (p.y - f.y) * k, p.z) : f.xyz + (p - f.xyz) * k; } }`;
/* toward the front of the window the land settles, so the snow meets the chest's rail in one straight line */
const VK_SETTLE = `uniform sampler2D uG; uniform vec4 uGR; uniform vec2 uGN; uniform float uFlat, uFront; void vkSettle(inout vec3 p) { if (uFlat > .5) return; float k = smoothstep(uFront - 7., uFront - .8, p.z); if (k <= 0.) return; vec2 q = clamp((p.xz - uGR.xy) * uGR.zw, 0., 1.); p.y -= max(textureLod(uG, (q * (uGN - 1.) + .5) / uGN, 0.).r - .1, 0.) * k; }`;
const VK_WORLD_VERT = `
attribute vec4 aP, aN, aU; uniform highp sampler2D uLut; uniform float uQ; varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI; uniform float uShell; ${VK_SETTLE} ${VK_FOLD}
void main(){ vec3 p = aP.xyz * uQ; int id = int(aP.w + .5); vN = aN.xyz; vF = aN.w; vT = aU.xy; vI = float(id);
  /* under a roof (first person, see kn/shells.js) no snow lies on the cut-off walls and on the chimney */
  if (uShell > 0. && vF > 3.5 && vF < 5.5 && p.y > .1 && abs(p.x) < uShell + .9 && p.z < 6.3 && (abs(p.x) > uShell - .3 || p.z > 5.6 || p.y > 4.2)) { gl_Position = vec4(0., 0., -9., 1.); return; }
  if (id > 0) { bool after = id > 511 && id < 1024; vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5); if (top) { float a = uTop.y, c = cos(a), s = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * s, -(p.x - uTop.z) * s + p.y * c); p.y = max(p.y, .02) * uTop.w; } else if ((st.x > .5) != after) { gl_Position = vec4(0., 0., -9., 1.); return; } if (id < 512) p.x += st.z * clamp(p.y * .8, .3, 2.2); }
  vkFold(p, int(aU.z * 65535. + .5)); vkSettle(p); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const VK_WORLD_FRAG = `
varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying float vF, vI;
uniform sampler2D uA, uL, uB, uS, uSL, uKM, uBody, uG, uDecal, uNoise, uShade; uniform highp sampler2D uK, uLut; uniform vec4 uGR, uRect, uER, uDim[8], uShR; uniform vec2 uGN; uniform float uFlat, uFront, uTx, uTime, uSnowy, uGlint, uFine; uniform vec3 uFl, uMoonC, uHF, uHL, uHM, uShK, uSun, uFoot, uWin; uniform sampler2D uE; ${LIGHT_GLSL}
@NIGHT@
/* VK_LEAN: a headset on its own (46_thin.js). It does not look for what is not there: tracks where nobody trod, blood where nobody bled, a dark house while all lamps burn */
#ifdef VK_LEAN
uniform float uDimAny;
#define VK_LOOK(s) texture2D(s, tc).rgb
#define VK_TRACK(p) textureLod(uDecal, p, 0.)
#else
#define VK_LOOK(s) textureGrad(s, tc, dx, dy).rgb
#endif
vec3 h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 el2(vec2 q) { vec3 e = texture2D(uE, q).rgb; return e * e; }
/* close to the eyes the painted pictures run out of detail: grain, pores or crust, chosen by what the picture shows there, and gone
   beyond some seven metres. kd: 2 is snow. px: metres to a pixel, for the size at which the noise is read */
vec3 fine_(vec3 c, vec3 a8, vec3 P, vec3 N, vec3 E, float kd, float far, float px) {
  float k = uFine * (1. - smoothstep(2.5, 7.5, far)) * (kd > 2.5 ? .3 : 1.); if (k < .01) return c; vec3 an = abs(N); bool fl = an.y > .6; vec2 q = fl ? P.xz : an.x > an.z ? P.zy : P.xy; float lod = log2(px * 256.);
  if (kd > 1.5 && kd < 2.5) { float l1 = max(lod + .8, 0.), l2 = max(lod + 2.9, 0.), a = textureLod(uNoise, q * 1.7, l1).g, b = textureLod(uNoise, q * 1.7 + vec2(.006, .004), l1).g, d = textureLod(uNoise, q * 7.3, l2).b, e = textureLod(uNoise, q * 7.3 + vec2(.010, .006), l2).b; float r = textureLod(uNoise, q * 2.9, max(lod + 1.54, 0.)).r; /* crystals that flash as the head moves */ float sp = smoothstep(.965, .985, r) * smoothstep(.72, 1., fract(r * 97. + dot(E, vec3(17., 11., 23.)))); return c * (1. + k * (clamp((a - b) * 5.5 + (d - e) * 2.2 + (d - .5) * .16, -.34, .40) + 3.5 * sp)); }
  float mx = max(a8.r, max(a8.g, a8.b)), /* on walls plaster in lamplight is as warm as wood, but brighter */ wood = fl ? smoothstep(.34, .58, (a8.r - a8.b) / max(mx, .04)) * step(a8.b, a8.g + .02) : smoothstep(1.3, 1.7, a8.r / max(a8.g, .02)) * smoothstep(.46, .28, mx) * .75, l1 = max(lod + 2.4, 0.); vec2 w = fl ? vec2(q.x * .55, q.y * 5.5) : vec2(q.x * 5.5, q.y * .55);
  float g = textureLod(uNoise, w, max(l1 - .7, 0.)).b, h = textureLod(uNoise, q * 5.1, l1).g, s = (g - .5) * .85 - .30 * smoothstep(.40, .28, g), t_ = (h - .5) * .55; if (uFine > .8) { s += (textureLod(uNoise, w * 3.3 + .37, l1 + .9).g - .5) * .35; t_ += (textureLod(uNoise, q * 14.7, l1 + 1.5).b - .5) * .40; }
  if (uFine > .8 && !fl && wood < .5) { float w1 = textureLod(uNoise, q * .47 + .19, max(l1 - 3.4, 0.)).g, w2 = textureLod(uNoise, q * .47 + vec2(.61, .13), max(l1 - 3.4, 0.)).b; c *= 1. - k * .55 * (1. - smoothstep(.0, .010, abs(w1 - .52))) * smoothstep(.45, .6, w2) * (1. - wood * 2.); }
  return c * (1. + k * clamp(mix(t_, s, wood), -.45, .45)); }
float gnd(vec2 p) { if (uFlat > .5) return 0.; vec2 q = clamp((p - uGR.xy) * uGR.zw, 0., 1.); return texture2D(uG, (q * (uGN - 1.) + .5) / uGN).r; }
void main() {
  highp vec3 P = vP; vec3 N = normalize(vN), E = normalize(cameraPosition - P); if (dot(N, E) < 0. && !gl_FrontFacing) N = -N; vec2 tc = vT, dx = dFdx(tc), dy = dFdy(tc); vec3 a8, k; float kind = floor(vF * .5 + .01), page = vF - kind * 2.;
  if (page < .5) { k = texture2D(uL, tc).rgb; a8 = VK_LOOK(uA);
    if (vI < .5) { float g_ = texture2D(uK, tc).g; int c_ = int(texelFetch(uK, ivec2(tc * vec2(textureSize(uK, 0))), 0).r * 255. + .5); if (c_ > 0 && texelFetch(uLut, ivec2(c_, 0), 0).x > .5) g_ = 1.; if (g_ > .01) a8 = mix(a8, textureGrad(uB, tc, dx, dy).rgb, g_); } else if (vI > 511.5 && vI < 1023.5) a8 = textureGrad(uB, tc, dx, dy).rgb; }
  else { k = texture2D(uSL, tc).rgb; a8 = VK_LOOK(uS); }
  if (kind > .5 && kind < 1.5) { a8 = textureLod(uA, tc, 5.).rgb * .42; } /* where the picture never saw: dark plausible walls */
  vec3 A = pow(a8, vec3(2.2)); float g = gnd(P.xz); g -= uFlat > .5 ? 0. : max(g - .1, 0.) * smoothstep(uFront - 7., uFront - .8, P.z); float on = (uFlat > .5 ? 1. - smoothstep(.03, .1, abs(P.y)) : 1. - smoothstep(.2, .42, abs(P.y - g - .05))) * smoothstep(.3, .7, N.y);
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r);
#ifdef VK_LEAN
  if (uDimAny > .5)
#endif
  for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(P.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  float sh = shade_(P + N * .03 + vec3(0., .03, 0.), .003, 1.6), shl = 1. - (1. - sh) * on; vec3 mc = 1. - (1. - sh) * uShK.x * vec3(.86, 1., 1.1); vec2 kk = vec2(k.g * mix(1., shl, uShK.y), k.b * mix(1., shl, uShK.z));
  vec3 lit = uMoonC * k.r * uFl.x * max(mc, 0.) + vec3(kk.x * lamp + kk.y * uFl.z), c = A * lit; float la = dot(A, vec3(.299, .587, .114)); vec3 alb = mix(clamp(A / (la + .03) * .34, 0., 1.), vec3(.82, .85, .9), on * uSnowy); bool cob = vI < -.5; if (cob) alb = mix(vec3(.10, .10, .115), vec3(.30, .27, .25), -vI - 1.); /* one of the stones of kn/night_up.js */
  /* the night: each light is taken out of the painted colour and put back on its own (kn/night.js) */
  float nd = uNight.x, snw = 0.; vec4 nv = vec4(0.); if (nd > 0.) { vec3 un = uHM * k.r + uHL * k.g + uHF * k.b, al = min(A / max(un, vec3(.12)), vec3(1.6)); float fm = max(dot(N, uSun), 0.), f2 = fm * fm, ml = .024 + 1.25 * f2 * f2 * f2 * f2 * (.10 + .90 * sh); nv = vknAt(P + N * .06) * lamp; float la2 = clamp(la * 2.4 + .12, 0., 1.);
    vec3 nw = al * ( uHL * kk.x * kk.x * lamp * (.20 + .66 * smoothstep(.02, .95, nv.w)) + uHF * kk.y * uFl.z * 1.05) + (cob ? alb * 1.5 : mix(alb * la2, alb, on * .7)) * uHL * vknLit(nv, N) * .29; float hot = max(nw.r, max(nw.g, nw.b)); nw *= 1. / (1. + .75 * hot); /* walls beside a window glow, they do not burn */ if (kind > 1.5 && kind < 2.5 && !cob) { snw = smoothstep(.07, .20, dot(al, vec3(.30, .59, .11))) * smoothstep(3.4, 2.2, al.r / max(al.b, .02)); nw = vknSnow(nw, snw); } c = mix(c, nw + al * uHM * uMoonC * k.r * uFl.x * ml, mix(nd, 1., smoothstep(.70, .85, nd))); /* in the open views nothing of the painted moonlight stays */ }
  vec2 sq = (P.xz - uShR.xy) * uShR.zw; if (sq.x > 0. && sq.x < 1. && sq.y > 0. && sq.y < 1.) c *= mix(vec3(1.), texture2D(uShade, sq).rgb, (1. - smoothstep(.12, .7, P.y - g)) * smoothstep(-.1, .5, N.y));
  vec3 tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .7 + .3, 0., 1.); }
  float near_ = max(on, (1. - smoothstep(.25, .6, P.y - g)) * step(.2, N.y));
  if (near_ > .01) { vec2 du = (P.xz - uRect.xy) * uRect.zw; vec4 dc = texture2D(uDecal, du);
#ifdef VK_LEAN
    float px = 0., pz = 0.; if (dc.g > .004) { px = VK_TRACK(du + vec2(uTx, 0.)).g - VK_TRACK(du - vec2(uTx, 0.)).g; pz = VK_TRACK(du + vec2(0., uTx * uRect.w / uRect.z)).g - VK_TRACK(du - vec2(0., uTx * uRect.w / uRect.z)).g; }
#else
    float px = texture2D(uDecal, du + vec2(uTx, 0.)).g - texture2D(uDecal, du - vec2(uTx, 0.)).g, pz = texture2D(uDecal, du + vec2(0., uTx * uRect.w / uRect.z)).g - texture2D(uDecal, du - vec2(0., uTx * uRect.w / uRect.z)).g;
#endif
    dc *= near_; float rel = clamp((px * .55 + pz * .75) * 1.5, -.55, .7) * uSnowy * near_; c *= (1. - min(dc.g, 1.) * .34 * uSnowy) * (1. + rel); tl *= 1. + rel;
#ifdef VK_LEAN
    highp vec2 nx_ = dFdx(P.xz), nz_ = dFdy(P.xz); float n1 = .5, n2 = .5, b = 0., deep = 0.; if (dc.r > .004) { n1 = textureGrad(uNoise, P.xz * .9, nx_ * .9, nz_ * .9).g; n2 = textureGrad(uNoise, P.xz * 3.1, nx_ * 3.1, nz_ * 3.1).b; b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16); deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2); c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy)); }
#else
    float n1 = texture2D(uNoise, P.xz * .9).g, n2 = texture2D(uNoise, P.xz * 3.1).b, b = smoothstep(.1, .42, dc.r + (n1 - .5) * .2 + (n2 - .5) * .16), deep = smoothstep(.3, 1.15, dc.r + (n1 - .5) * .45 + (n2 - .5) * .2);
    c *= mix(vec3(1.), vec3(.98, .6, .6), smoothstep(.015, .16, dc.r) * (.6 + .8 * n1) * (.45 + .55 * uSnowy));
#endif
    if (b > .001) { float bx = texture2D(uDecal, du + vec2(uTx, 0.)).r - texture2D(uDecal, du - vec2(uTx, 0.)).r, bz = texture2D(uDecal, du + vec2(0., uTx)).r - texture2D(uDecal, du - vec2(0., uTx)).r; vec3 E_ = c / max(alb, .12); float le = dot(E_, vec3(.34, .45, .21)); E_ = mix(E_, vec3(le) * vec3(1.35, 1., .9), .55); vec3 bc = E_ * mix(vec3(.5, .011, .013), vec3(.11, .0015, .003), deep);
      vec3 bn = normalize(N + vec3(-bx, 0., -bz) * 1.6 + vec3(n2 - .5, 0., n1 - .5) * .5); vec3 hv = normalize(uSun + E); float gls = pow(max(dot(bn, hv), 0.), 60.) * 1.4 + pow(clamp(.62 + bx * 1.1 - bz * 1.6 + (n2 - .5) * .7, 0., 1.), 9.) * .55; bc += E_ * gls * deep * .5; c = mix(c, bc, b * .97); alb = mix(alb, mix(vec3(.6, .012, .014), vec3(.22, .003, .005), deep), b); } }
  if (page < .5) { vec4 bd = texture2D(uBody, tc); if (bd.a > .003) { vec3 bc = pow(bd.rgb / bd.a, vec3(2.2)); c = mix(c, bc * mix(1., shl, .4), bd.a); alb = mix(alb, bc * 2., bd.a); } }
  c += nd > 0. ? vknSnow(alb * tl * .8, snw * .7) : alb * tl * .8; if (uFine > .01) { vec3 w_ = fwidth(P); c = fine_(c, a8, P, N, E, kind, distance(cameraPosition, P), clamp(max(w_.x, max(w_.y, w_.z)), .0003, .1)); }
  /* what moves with the head: glints in snow, the sky in the ice, shine on glass and paint */
  float moon = k.r * uFl.x * max(mc.g, 0.) * mix(1., .34, nd), ne = max(dot(N, E), 0.); vec3 R_ = reflect(-E, N), H = normalize(uSun + E);
  if (uSnowy > .5 && kind > 1.5 && kind < 2.5) { float w_ = fwidth(P.x) + fwidth(P.z) + fwidth(P.y), sn = smoothstep(.05, .22, dot(A, vec3(.33))) * (1. - smoothstep(1.7, 3., c.r / max(c.g, .01))); float gli = 0.; /* a glint finer than its point is none */ if (w_ < .1) { vec3 q = P * 21., ci = floor(q), r1 = h3(ci); if (r1.x > .86) { vec3 fn = normalize(N * 1.15 + (h3(ci + 17.) - .5) * 2.1); float d2 = length(fract(q) - .5 - (r1.yzx - .5) * .5); gli = pow(max(dot(fn, H), 0.), 260.) * smoothstep(.42, .10, d2) * 5. * (moon * 1.4 + .25 * k.g * lamp); gli *= clamp(1.6 - w_ * 16., 0., 1.); } } c += vec3(.86, .93, 1.) * gli * sn * uGlint; c += vec3(.35, .5, .85) * moon * pow(1. - ne, 4.) * mix(.10, .028, nd) * sn; }
  if (uSnowy > .5) { float pe = length((P.xz - vec2(-5.6, 10.4)) / vec2(4.1, 3.0)), ic = (1. - smoothstep(.90, 1.0, pe)) * smoothstep(.6, .9, N.y) * (1. - smoothstep(.10, .2, abs(P.y + .13))); if (ic > .01) { vec3 rn = texture2D(uNoise, P.xz * .41).gbr - .5, r2 = texture2D(uNoise, P.xz * 1.9 + .3).gbr - .5; vec3 Ni = normalize(vec3(rn.x * .05 + r2.x * .035, 1., rn.y * .05 + r2.y * .035)), Ri = reflect(-E, Ni); float fr = (.03 + .75 * pow(1. - max(dot(Ni, E), 0.), 4.)) * ic, frost = smoothstep(.10, .5, dot(A, vec3(.33))); vec3 sky_ = mix(vec3(.05, .09, .21), vec3(.008, .02, .07), clamp(Ri.y * 1.3, 0., 1.)) * uMoonC, fd = vec3(5.4, 1.2, 2.8) - P; float ld = length(fd), ms = pow(max(dot(Ri, normalize(vec3(-.27, .60, -.75))), 0.), 380.);
    if (nd > 0.) { float cr1 = abs(texture2D(uNoise, P.xz * .23 + rn.xy * .05).g - .5), cr2 = abs(texture2D(uNoise, P.xz * .61 + .37).b - .5), cr = (1. - smoothstep(.0, .012, cr1)) * .8 + (1. - smoothstep(.0, .016, cr2)) * .4; frost *= 1. - .72 * nd; c = mix(c, c * .16 + vec3(.0012, .0022, .0045), nd * ic * (1. - frost * .55)); c += ic * nd * cr * (uHL * nv.w * .10 + uHM * uMoonC * .05); c += uHL * vknShine(nv, Ni, E, 120.) * ic * nd * 1.6; }
    c = mix(c, sky_ * 1.5, fr * (1. - frost * .6)) + ic * (vec3(.70, .82, 1.) * ms * (1.5 - frost) * moon + uHF * pow(max(dot(Ri, fd / ld), 0.), 34.) * uFl.z * (1. - frost * .7) * .9 / (1. + ld * .1)); } }
  if (kind > 2.5 && kind < 3.5) { vec2 eq = (P.xz - uER.xy) * uER.zw; vec3 e0 = el2(eq), ex = el2(eq + vec2(.8 * uER.z, 0.)) - el2(eq - vec2(.8 * uER.z, 0.)), ez = el2(eq + vec2(0., .8 * uER.w)) - el2(eq - vec2(0., .8 * uER.w)); vec3 wd = normalize(vec3(ex.y + ex.z, .3 * (e0.y + e0.z) + .02, ez.y + ez.z)); float fr = .10 + .9 * pow(1. - ne, 5.); vec3 env = mix(vec3(.85, .42, .13) * (k.g * lamp + k.b), vec3(.13, .24, .52) * (k.r + .25), smoothstep(-.25, .55, R_.y)); c += env * fr * .55 + (vec3(1., .72, .38) * pow(max(dot(R_, wd), 0.), 42.) * (k.g * lamp + k.b) * .9 + vec3(.7, .85, 1.) * pow(max(dot(N, H), 0.), 90.) * moon * (.07 + .93 * smoothstep(.0, .05, length(fwidth(vN))))) * .8; }
  /* wet stone and ice give the lamps back; low fog between the houses, a little light in it near a lamp */
  if (nd > 0.) { float wet = cob ? 1.1 : on * (1. - smoothstep(.16, .42, la)) + ((kind > 2.5) ? .8 : .12); wet *= nd * .55;
#ifdef VK_LEAN
    if (wet * nv.w > .002)
#endif
    c += uHL * vknShine(nv, N, E, 46.) * wet; if (uNight.y > 0.) { float fd = distance(cameraPosition, P), ff = nd * (1. - exp(-fd * .021)) * (.42 + .58 * exp(-max(P.y - g, 0.) * .55)); if (uFine > .8) { float b_ = texture2D(uNoise, P.xz * .031 + vec2(uTime * .0021, uTime * .0013)).g; ff *= .55 + 1.5 * smoothstep(.38, .68, b_) * exp(-max(P.y - g, 0.) * .9); } c = mix(c, uFoot * 1.35 + uHL * nv.w * .035, min(ff * .8, .8)); } }
  /* night mist lies on the land at the back */
  float zb = (P.z - uWin.y) / uWin.z + .5; c = mix(c, uFoot, .82 * smoothstep(.17, .0, zb) * exp(-max(P.y - g, 0.) * .42) * (1. - uFlat * .35)); gl_FragColor = vec4(c, 1.); }`;

/* needles: boughs folded along their spine, with holes between the needles. aC: how much light falls there, and how warm it is */
const VK_LEAF_VERT = `
attribute vec4 aP, aN, aC, aU; uniform highp sampler2D uLut; uniform float uQ; varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying vec4 vC; ${VK_SETTLE} ${VK_FOLD}
void main(){ vec3 p = aP.xyz * uQ; int id = int(aP.w + .5); vN = aN.xyz; vT = aU.xy; vC = vec4(aC.rgb * aC.rgb * 4., aC.a); if (id > 0) { vec4 st = texelFetch(uLut, ivec2(id & 511, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5); if (top) { float a = uTop.y, c = cos(a), s = sin(a); p.xy = vec2(uTop.z + (p.x - uTop.z) * c + p.y * s, -(p.x - uTop.z) * s + p.y * c); p.y = max(p.y, .02) * uTop.w; } else if (st.x > .5) { gl_Position = vec4(0., 0., -9., 1.); return; } p.x += st.z * clamp(p.y * .8, .3, 2.2); } vkFold(p, int(aU.z * 65535. + .5)); vkSettle(p); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const VK_LEAF_FRAG = `
varying highp vec3 vP; varying vec3 vN; varying highp vec2 vT; varying vec4 vC; uniform sampler2D uLeaf, uKM; uniform vec4 uER, uDim[8]; uniform vec3 uFl, uMoonC, uHF, uHL, uSun, uFoot, uShK; ${LIGHT_GLSL}
@NIGHT@
#ifdef VK_LEAN
uniform float vrPre;
uniform float uDimAny;
#endif
void main(){ vec4 t = texture2D(uLeaf, vT, -.5); float a = clamp((t.a - .42) / max(fwidth(t.a), .02) + .5, 0., 1.); if (a < .12) discard;
#ifdef VK_LEAN
  if (vrPre > .5) { gl_FragColor = vec4(0., 0., 0., a); return; } /* the first of two passes only finds out what is in front (12_front.js, kn/zz_light.js) */
#endif
  vec3 N = normalize(vN), P = vP; if (!gl_FrontFacing) t.rgb *= .62;
  float lamp = uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r);
#ifdef VK_LEAN
  if (uDimAny > .5)
#endif
  for (int i = 0; i < 8; i++) { if (uDim[i].w < .01) continue; float d = length(P.xz - uDim[i].xy); lamp *= 1. - uDim[i].w * smoothstep(uDim[i].z, uDim[i].z * .72, d); }
  vec3 A = pow(t.rgb, vec3(2.2)), c = A * vC.rgb * (uMoonC * uFl.x * (1. - vC.a) + lamp * vC.a), tl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float q = dot(d, d); tl += uHF * uPL[i].w / (1. + q * .9) * clamp(dot(N, d) / sqrt(q + .001) * .5 + .5, 0., 1.); }
  c += A * tl * .8; if (uNight.x > 0.) { vec4 nv = vknAt(P) * lamp; float fm = max(dot(N, uSun), 0.); vec3 nc = A * vC.rgb * (uMoonC * uFl.x * (1. - vC.a) * (.12 + 1.1 * fm * fm * fm * fm) + lamp * vC.a * vC.a * 1.1) + A * uHL * vknLit(nv, N) * .42 + A * tl * .8; if (uNight.y > 0.) nc = mix(nc, uFoot * 1.05, (1. - exp(-distance(cameraPosition, P) * .021)) * .6); c = mix(c, nc, uNight.x); } gl_FragColor = vec4(c, a); }`;

/* the great tree goes over as itself: the world's shader turns it about its foot, then the game's own pieces fly */
Wreck.topple = function (t, dx) {
  const s = dx >= 0 ? 1 : -1, m = new T.Object3D(); m.geometry = { dispose() { } }; m.material = { dispose() { }, uniforms: { uK: { value: 1 } } }; this.fall = { m, t: 0, s, th: t }; for (const q of village.things) if (q.k === 'string') this.crash(q); Snd.play('timber', { x: t.x }); G.trauma = Math.min(1, G.trauma + .4); say('The great tree falls', ''); for (const f of foes) if (f.standing && dist(f, t) < 6) { f.st = 'flee'; cry(f, 'long'); }
};
const vkTopple = () => { const F = Wreck.fall, u = Stage.u.uTop.value; if (!F) { u.set(0, 0, 0, 1); return; } const a = Math.min(1, F.t / 1.35); u.set(F.th.i + 1, F.s * 1.5 * Math.pow(a, 2.6), F.th.x, F.m.material.uniforms.uK.value); };
/* --- pictures. They arrive as files. Each is unpacked away from the main thread, sent to the graphics chip before play and let go,
   so that no picture has to be unpacked or sent while he plays, and never more than one lies unpacked in memory --- */
const vkFetch = (url, name) => fetch(url).then(r => { if (!r.ok) throw new Error('A picture did not load (' + name + '). Check the connection and open the page again.'); return r.blob(); }).then(blob => ({ blob, name }));
{ const img0 = Files.img; Files.img = function (src) { if (/_(h|c|ch)\.webp$/.test(src)) { const c = document.createElement('canvas'); c.width = c.height = 1; return Promise.resolve(c); } if (/\.webp$/.test(src)) { this.total++; return vkFetch(src + VER, src).then(r => { this.tick(); return r; }); } return img0.call(this, src); }; }
/* o.mip: small versions too; o.near: exact values; o.two: only red and green are used; o.pic: a painted picture, smaller on weak headsets */
const vkTex = (rec, o = {}) => { const t = new T.Texture(); t.colorSpace = T.NoColorSpace; t.generateMipmaps = !!o.mip; t.magFilter = o.near ? T.NearestFilter : T.LinearFilter; t.minFilter = o.near ? T.NearestFilter : o.mip ? T.LinearMipmapLinearFilter : T.LinearFilter; if (o.mip) t.anisotropy = 6; if (o.two) { t.format = T.RGFormat; t.internalFormat = 'RG8'; } t.vk = { rec, o }; return t; };
const vkPlainImage = blob => new Promise((ok, no) => { const u = URL.createObjectURL(blob), i = new window.Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
async function vkUnpack(t) { const { rec, o } = t.vk; if (!rec.blob) { t.image = rec; t.flipY = !o.down; return; }
  const how = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let im = null; t.flipY = false;
  try { im = await createImageBitmap(rec.blob, how); if (o.pic && VR.tier && VR.tier.id === 'low') { const b = await createImageBitmap(rec.blob, { ...how, resizeWidth: Math.round(im.width * .7), resizeHeight: Math.round(im.height * .7), resizeQuality: 'medium' }); im.close(); im = b; } } catch (e) { im = await vkPlainImage(rec.blob); t.flipY = true; }
  t.image = im; rec.blob = null; }
async function vkUpload(t) { const im = t.image, w = im.width, h = im.height; t.needsUpdate = true; renderer.initTexture(t); if (t.vk.o.pic && VR.squeeze) { await VR.breath(); VR.squeeze(t); } if (t.vk.rec.blob !== undefined) { if (im.close) im.close(); t.image = { width: w, height: h }; } t.vk = null; return w * h; }
/* a line of pictures: three are unpacked ahead, one large one is sent for each frame the headset draws */
async function vkFill(list, tell) { const go = []; let t0 = performance.now(); for (let k = 0; k < list.length; k++) { for (let j = k; j < Math.min(list.length, k + 3); j++) go[j] = go[j] || vkUnpack(list[j]); await go[k]; go[k] = 1; await vkUpload(list[k]); if (performance.now() - t0 > 6) { await VR.breath(); t0 = performance.now(); } tell && tell((k + 1) / list.length); } }
/* all pictures of a place, in the order the stage expects */
const vkTexs = p => [vkTex(p.img[0], { mip: 1, pic: 1 }), vkTex(p.img[1]), null, vkTex(p.img[3], { down: 1 }), vkTex(p.img[4], { mip: 1, pic: 1 }), null, null, ...(p.side ? [vkTex(p.side[0], { mip: 1, pic: 1 }), vkTex(p.side[1]), vkTex(p.side[2], { two: 1 })] : [null, null, null])];

Stage.init = function () {
  const g = DATA.village.gh, hf = new Uint16Array(g.n * g.m); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(g.h[i]); const gt = new T.DataTexture(hf, g.n, g.m, T.RedFormat, T.HalfFloatType); gt.magFilter = gt.minFilter = T.LinearFilter; gt.needsUpdate = true;
  const z4 = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 1, 0)); this.u = { ...U, uA: { value: null }, uL: { value: null }, uH: { value: null }, uB: { value: null }, uC: { value: TX.none }, uCH: { value: TX.none }, uCS: { value: new T.Vector4(1, 1, 1, 1) }, uS: { value: TX.none }, uSL: { value: TX.none }, uLut: { value: null }, uK: { value: TX.none }, uFeet: { value: TX.none }, uWin: { value: V(0, 0, 24) }, uTop: { value: new T.Vector4(0, 0, 0, 1) }, uFoot: VkSky.foot, uBody: { value: TX.none }, uMap: { value: new T.Vector4() }, uG: { value: gt }, uGR: { value: new T.Vector4(g.x0, g.z0, 1 / g.w, 1 / g.d) }, uGN: { value: new T.Vector2(g.n, g.m) }, uFlat: { value: 0 }, uDim: { value: z4(8) }, uSnowy: { value: 1 }, uShell: { value: 0 }, uFine: { value: 0 }, ...VkN.u, uShK: { value: V(.8, .15, .1) }, uShade: VkShade.u, uShR: VkShade.uR, uQ: { value: 1 / 600 }, uGlint: { value: 1 }, uFront: { value: 99 }, uDimAny: { value: 0 } }; const lean = this.lean = VR.spareOn && VR.spareOn() ? { VK_LEAN: 1 } : {};
  const m = new T.ShaderMaterial({ defines: { ...lean }, uniforms: this.u, vertexShader: VK_WORLD_VERT, fragmentShader: VK_WORLD_FRAG.replace('@NIGHT@', VkN.glsl) }); m.name = 'world'; const lf = new T.ShaderMaterial({ defines: { ...lean }, uniforms: { ...this.u, uLeaf: VkWorld.leaf, vrPre: { value: 0 } }, vertexShader: VK_LEAF_VERT, fragmentShader: VK_LEAF_FRAG.replace('@NIGHT@', VkN.glsl), side: T.DoubleSide, alphaToCoverage: true }); this.mat = m; lf.name = 'leaf'; if (lean.VK_LEAN) lf.userData.vr = { front: true }; VkWorld.mats = { set: m, leaf: lf };
  const s = this.sun = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; const k = VR.tier && VR.tier.shadow || 1280; s.shadow.mapSize.set(k, k); const c = s.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 60; c.updateProjectionMatrix(); s.shadow.autoUpdate = true; scene.add(s, s.target); U.uShTx.value = 1 / s.shadow.mapSize.x;
};
Stage.open = function (p) {
  this.cur = p; const m = p.map, v = p === village; if (!p.tex) p.tex = vkTexs(p);
  const u = this.u; u.uA.value = p.tex[0]; u.uL.value = p.tex[1]; u.uK.value = p.tex[9] || TX.none; u.uB.value = p.tex[4]; u.uC.value = p.tex[5] || TX.none; u.uCH.value = p.tex[6] || TX.none; u.uS.value = p.tex[7] || TX.none; u.uSL.value = p.tex[8] || TX.none; { const w = VkWorld.groups.get(p); if (w) u.uFeet.value = w.feet; } if (p.cs) u.uCS.value.set(p.cs[0], p.cs[1], 1 / p.cs[2], 1 / p.cs[3]); u.uLut.value = p.lutT; U.uKM.value = p.darkT; U.uE.value = p.tex[3]; u.uMap.value.set(m.x0, m.v0, 1 / (m.x1 - m.x0), 1 / (m.v1 - m.v0)); U.uER.value.set(m.rect[0], m.rect[1], 1 / m.rect[2], 1 / m.rect[3]); U.uEM.value.set(...m.max); U.uHM.value.set(...m.hue[0]); U.uHL.value.set(...m.hue[1]); U.uHF.value.set(...m.hue[2]);
  u.uFlat.value = v ? 0 : 1; U.uFill.value = v ? 1.4 : 1.12; u.uSnowy.value = v ? 1 : 0; u.uShK.value.set(...(v ? [.68, .16, .12] : [.6, .42, .34])); U.uSun.value.set(...(v ? [-.42, .8, -.36] : [.12, .95, .3])).normalize(); this.dims(); VkWorld.show(p);
};
/* the sun's shadow box follows the window; the picture itself is the world now */
Stage.draw = function () { this.u.uDimAny.value = this.u.uDim.value.some(v => v.w > .009) ? 1 : 0; const c = cam, s = this.sun, d = U.uSun.value; this.body(); const z = -c.v / SP, R_ = Math.min(20, Math.max(c.hw, c.hv / SP * .62) + 1), sc = s.shadow.camera; if (Math.abs(sc.right - R_) > .5) { sc.left = sc.bottom = -R_; sc.right = sc.top = R_; sc.updateProjectionMatrix(); } const q = R_ / 40; s.target.position.set(Math.round(c.x / q) * q, 0, Math.round(z / q) * q); s.position.copy(s.target.position).addScaledVector(d, 30); s.updateMatrixWorld(); s.target.updateMatrixWorld(); if (s.shadow.map) { U.uSh.value = s.shadow.map.texture; U.uShM.value = s.shadow.matrix; U.uShOn.value = 1; } };
