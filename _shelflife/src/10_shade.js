/* ---------- The one shading model everybody uses ----------
SL.U        shared uniforms. Everything that is a number sits packed in ONE array (uS), so a material costs one call for all of it. SL.LIGHT writes it, nobody else needs to
SL.shader({ vertex, fragment, defines, uniforms, ...anything a THREE.ShaderMaterial takes })   GLSL3. The light chunk stands before your fragment code. Write to  frag  (declared for you unless you declare an out of your own)
In a fragment:
  vec3 slShade(vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao)   pos in the world, n and v (towards the eye) of length one, albedo LINEAR. Diffuse daylight, sun, lamps and reflections. Result is already exposed
  vec3 slShadeEx(..., vec3 thin)   the same for leaves, cloth, paper: thin = colour of the light that comes through from behind (0 = none)
  vec4 slOut(vec3 c, float a)      tone curve, night sight, sRGB, dither. Always last
  vec3 slGlow(vec3 nits)           for things that shine themselves: candela per square metre to what slOut expects (a screen 150, a flame 8000, a lamp's glass 20000)
  vec3 slLin(vec3 srgb)            colour from a picture that is not decoded by the chip
  float slBeam(vec3 pos)           0..1, is this point in a sunbeam        vec3 slAmb(vec3 pos, vec3 n)  the daylight without sun, irradiance / PI, exposed
  slTubes  glow of the dead ceiling lights, already exposed: 0, but for a moment of SL.LIGHT.blink(secs). slShade adds it to the tubes by itself
  vec3 slShadeM(pos, n, v, albedo, rough, metal, ao, int kind, vec3 op)   the same for a material. op: place on the thing in metres, does not move when the thing does
       kind: 0 plain, SL_FILM thin crinkled plastic (bags, wrap), SL_CARD printed card under varnish, SL_FOIL crumpled metal foil, SL_FROST milky plastic, SL_CLOTH, SL_SKIN fruit and vegetables
  vec4 slDetail(vec2 uv, float layer)   the small patterns behind it, tiling: xy tilt of the surface -1..1, z hollows 0..1, w roughness 0..1. layers 0 film 1 card 2 foil 3 frost 4 cloth 5 skin
  vec4 slGlass(pos, n, v, tint, rough)  for a blended pass (blendSrc One, blendDst OneMinusSrcAlpha):   vec4 g = slGlass(...); frag = vec4(slOut(g.rgb, 1.).rgb * step(.0005, g.a), g.a);   mirror image, dark rim, hardly any cover in the middle
  float slShelf(vec3 pos, vec3 n)       how much light reaches a place between the shop's shelves: 1 at the front edge and outside, dark at the back, under the board above, beside and behind the goods. ALREADY in slShade: do not multiply it in again
  slTime (seconds), slHour (0..24), slExposure, slRain (0..1), slSunDir
  The floor makes its own gentle waves (pos.y < .03 and n.y > .97): give rough .1 to .3 there and leave the normal plain, or add small dents only
defines: SL_FLAT (no mirror image of the store: cloth, cardboard, produce far away), SL_NOLAMP, SL_LOD (cheapest: far goods). SL_LOW comes with SL.tier.low = 1 set before the materials are made: no goods' shade, no low things in reflections, mirror only on real shine, three lamps */
SL.LAMPS = 10; SL.tier = SL.tier || { id: 'quest' };
SL.UN = 80; /* rows of uS */
SL.ROW = { time: 0, exp: 1, sun: 2, sunc: 3, up: 4, front: 5, side: 6, floor: 7, tint: 8, misc: 9, roof: 12, lamp: 26 };
SL.U = (() => {
  const s = new Float32Array(SL.UN * 4), R = SL.ROW, set = (r, ...v) => s.set(v, r * 4);
  /* a stand-in for a cloudy noon, until SL.LIGHT has loaded */
  set(R.time, 0, 12, 0, 0); set(R.exp, .02, 0, .02, 0); set(R.sun, .25, .82, .52, 1); set(R.sunc, 0, 0, 0, 0); set(R.up, 26, 28, 30, 0); set(R.front, 9, 10, 11, 0); set(R.side, 14, 15, 14, 0); set(R.floor, 0, 0, 0, 0); set(R.tint, 1, 1, 1, 0); for (let i = 0; i < 52; i++) s[R.roof * 4 + i] = 1;
  const v3 = (w, h, d, data, type) => { const t = new THREE.Data3DTexture(data, w, h, d); t.format = THREE.RGBAFormat; t.type = type; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, H = THREE.DataUtils.toHalfFloat;
  const a = v3(1, 1, 1, new Uint16Array([H(16), H(17), H(17.5), 0]), THREE.HalfFloatType), b = v3(1, 1, 1, new Uint8Array([128, 200, 128, 255]), THREE.UnsignedByteType);
  const t2 = (w, h, data, type = THREE.UnsignedByteType) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return { uS: { value: s }, uVolA: { value: a }, uVolB: { value: b }, uFloorM: { value: t2(1, 1, new Uint8Array([0, 0, 255, 255])) }, uHgt: { value: t2(1, 1, new Uint8Array([0, 0, 0, 255])) }, uShelf: { value: t2(1, 1, new Uint8Array([0, 0, 0, 255])) }, uDet: { value: null }, uTorch: { value: null }, uLampM: { value: t2(1, 1, new Uint16Array([H(500), H(-9), H(500), H(-9)]), THREE.HalfFloatType) } };
})();
/* small patterns, made here: 256 x 256, six layers, all of them tile */
SL.details = () => {
  if (SL.U.uDet.value) return; const N = 256, L = 6, D = new Uint8Array(N * N * 4 * L), R = RND(977), wrap = v => (v + N * 8) & (N - 1), h = new Float32Array(N * N), nx = new Float32Array(N * N), ny = new Float32Array(N * N);
  const lattice = f => { const a = new Float32Array(f * f); for (let i = 0; i < a.length; i++) a[i] = R(); return (x, y) => { x *= f / N; y *= f / N; const i = floor(x), j = floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (i, j) => a[((j % f + f) % f) * f + (i % f + f) % f]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }; };
  /* cells with a tilt each: crumpled sheets */
  const facets = f => { const c = N / f, P = []; for (let i = 0; i < f * f; i++) P.push([R(), R(), (R() - .5) * 2, (R() - .5) * 2, R()]); return (x, y) => { const i = floor(x / c), j = floor(y / c); let b = 1e9, e = 1e9, w = null, W = 0, Q = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const q = P[((j + v + f) % f) * f + (i + u + f) % f], dx = (i + u + q[0]) * c - x, dy = (j + v + q[1]) * c - y, d = dx * dx + dy * dy; if (d < b) { e = b; b = d; w = q; W = dx; Q = dy; } else if (d < e) e = d; } return [w[2], w[3], (sqrt(e) - sqrt(b)) / c, w[4] - (W * w[2] + Q * w[3]) / c]; }; };
  for (let l = 0; l < L; l++) {
    const fine = lattice(64), mid = lattice(24), big = lattice(8), F = l === 0 ? [facets(6), facets(15)] : l === 2 ? [facets(12), facets(30)] : null; let amp = 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; let v;
      if (F) { const wx = x + (big(x, y) - .5) * 26, wy = y + (big(y + 40, x) - .5) * 26, a = F[0]((wx % N + N) % N, (wy % N + N) % N), b = F[1]((x % N + N) % N, (y % N + N) % N); v = l ? a[3] * 9 + b[3] * 4 : min(a[2] * 3, 1) * -5 + a[3] * 5 + min(b[2] * 3, 1) * -1.6 + b[3] * 2; }
      else if (l === 1) v = fine(x, y) * .5 + mid(x * 3 % N, y) * .7 + R() * .35; else if (l === 3) v = R() * 1.1 + fine(x * 2 % N, y * 2 % N) * 1.4; else if (l === 4) { const k = TAU / 8, o = floor(x / 8) + floor(y / 8), up = o & 1; v = (up ? pow(abs(sin(x * k / 2)), .6) : pow(abs(sin(y * k / 2)), .6)) * 2.2 + (up ? .5 : 0) + R() * .5 + mid(x, y) * .4; } else v = mid(x * 2 % N, y * 2 % N) * 1.6 + fine(x, y) * .7 + pow(fine(y, x), 6) * -2.2;
      h[i] = v; }
    if (l === 2 || l === 0) for (let k = 0; k < 1; k++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; nx[i] = (h[i] * 2 + h[y * N + wrap(x + 1)] + h[wrap(y + 1) * N + x]) / 4; } else nx.set(h); h.set(nx); let lo = 1e9, hi = -1e9; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; } amp = [.42, .5, .34, .55, .34, .55][l];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = (l * N * N + i) * 4, a = (h[y * N + wrap(x - 1)] - h[y * N + wrap(x + 1)]) * amp, b = (h[wrap(y - 1) * N + x] - h[wrap(y + 1) * N + x]) * amp, q = 1 / sqrt(1 + a * a + b * b); D[o] = clamp(round(a * q * 127 + 128), 0, 255); D[o + 1] = clamp(round(b * q * 127 + 128), 0, 255); D[o + 2] = round(clamp((h[i] - lo) / (hi - lo)) * 255); D[o + 3] = round(clamp(.35 + .65 * mid(x, y) * (l === 0 ? big(x, y) * 1.6 : 1)) * 255); }
  }
  const t = new THREE.DataArrayTexture(D, N, N, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; SL.U.uDet.value = t;
};
SL.GLSL = SL.GLSL || {};
SL.GLSL.head = /* glsl */`
uniform highp vec4 uS[${SL.UN}];
#define slTime uS[0].x
#define slHour uS[0].y
#define slRain uS[0].z
#define slExposure uS[1].x
#define slScot uS[1].y
#define slVolK uS[1].z
#define slCheap uS[9].z
#define slSunDir uS[2].xyz
#define slSunOn uS[2].w
#define slSunCol uS[3].rgb
#define slUp uS[4].rgb
#define slFront uS[5].rgb
#define slSide uS[6].rgb
#define slFloorK uS[7]
#define slTint uS[8].rgb
#define slTubes uS[9].w
`;
SL.GLSL.light = SL.GLSL.head + /* glsl */`
precision highp sampler3D;
uniform highp sampler3D uVolA; uniform mediump sampler3D uVolB; uniform mediump sampler2D uFloorM; uniform mediump sampler2D uHgt; uniform highp sampler2D uLampM; uniform mediump sampler2D uShelf; uniform mediump sampler2DArray uDet;
#ifdef SL_TORCH
uniform highp sampler2D uTorch;
#endif
#define SL_FILM 1
#define SL_CARD 2
#define SL_FOIL 3
#define SL_FROST 4
#define SL_CLOTH 5
#define SL_SKIN 6
#define SL_SAT(x) clamp(x, 0., 1.)
#ifndef SL_MIRROR
#define SL_MIRROR .55
#endif
#ifndef SL_MAXLAMP
#define SL_MAXLAMP 6
#endif
const highp vec3 SL_VMIN = vec3(-30., 0., -31.), SL_VINV = vec3(1. / 74., 1. / 5.8, 1. / 56.);
vec3 slLin(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
vec3 slGlow(vec3 nits) { return nits * slExposure; }
/* does a ray from p along d run into a row of shelves? xs first shelf, step, count, z range, height. gives the way to it, soft: metres it clears the top by */
float slRow(highp vec3 p, vec3 d, float x0, float st, float n, float z0, float z1, float top, out float clear) {
  clear = 9.; float t0 = 0.; float dz = abs(d.z) < 1e-4 ? 1e-4 : d.z, dx = abs(d.x) < 1e-4 ? (d.x < 0. ? -1e-4 : 1e-4) : d.x;
  if (p.z < z0) { if (dz <= 0.) return 1e3; t0 = (z0 - p.z) / dz; } else if (p.z > z1) { if (dz >= 0.) return 1e3; t0 = (z1 - p.z) / dz; }
  float u = p.x + dx * t0 - x0, k = floor(u / st + .5), l = u - k * st; bool in0 = abs(l) < .5 && k > -.5 && k < n - .5;
  if (in0) { if (t0 > 0.) { clear = p.y + d.y * t0 - top; return t0; } if (l * dx < 0. && p.y < top) { clear = -1.; return .12; } }
  float f = dx > 0. ? ceil((u + .5) / st) : floor((u - .5) / st); if (in0) f = k + sign(dx); if (dx > 0. && f < 0.) f = 0.; if (dx < 0. && f > n - 1.) f = n - 1.; if (f < -.5 || f > n - .5) return 1e3;
  float t = t0 + (f * st - sign(dx) * .5 - u) / dx, z = p.z + dz * t; if (z < z0 || z > z1) return 1e3; clear = p.y + d.y * t - top; return t;
}
float slShelves(highp vec3 p, vec3 d, out float clear) {
  float g = p.x < -9.2 ? -25. : p.x < 10. ? -6.2 : 13.4, c1, t = slRow(p, d, g, 3.2, 5., -16.42, -3.58, 2., c1); clear = c1;
  if (p.x > 8. && p.z > -4.) { float c2, s = slRow(p, d, 12.8, 3.6, 3., .78, 10.02, 1.5, c2); if (s < t) { t = s; clear = c2; } }
  return t;
}
/* ---- between the boards ----
Which compartment is a point in: way to the front edge, board under it, board over it, which way is out, and where that strip lies on the map of what stands there (uShelf, made by SL.LIGHT: r how crowded, g how high / .6 m, 4 cm along, 8 steps deep) */
bool slIn = false; float slDd = 0., slYb = 0., slYa = 9.; vec2 slAx = vec2(1., 0.); highp vec2 slAt = vec2(0.);
const float SL_B[12] = float[12](.16, .6, .96, 1.3, 1.62, 9., .16, .62, 1.02, 9., 9., 9.);
void slFind(highp vec3 p) {
  slIn = false; if (p.y > 1.985 || p.y < .15 || p.z > 10.05 || p.z < -16.45 || p.x > 27.) return;
  bool low = p.z > -3.5; if (low && (p.z < .75 || p.x < 12.25 || p.y > 1.505)) return;
  float x0 = low ? 12.8 : p.x < -9.2 ? -25. : p.x < 10. ? -6.2 : 13.4, st = low ? 3.6 : 3.2, z0 = low ? 1.2 : -16., z1 = low ? 9.6 : -4., g = low ? 15. : p.x < -9.2 ? 0. : p.x < 10. ? 5. : 10.;
  float u = p.x - x0, k = floor(u / st + .5), l = u - k * st; if (k < -.5 || k > (low ? 2.5 : 4.5) || abs(l) > .525) return;
  float side, dd; highp float al;
  if (p.z > z1 + .01) { dd = z1 + .42 - p.z; slAx = vec2(0., 1.); al = 304.5 + (l + .48) * 25.; side = 1.; } else if (p.z < z0 - .01) { dd = p.z - z0 + .42; slAx = vec2(0., -1.); al = 304.5 + (l + .48) * 25.; side = 0.; } else { side = step(0., l); dd = .5 - abs(l); slAx = vec2(side * 2. - 1., 0.); al = (p.z - z0) * 25. + .5; }
  if (dd < -.03) return; float y = p.y + .006, i = low ? step(.62, y) + step(1.02, y) : step(.6, y) + step(.96, y) + step(1.3, y) + step(1.62, y); int b = int(i) + (low ? 6 : 0);
  slIn = true; slDd = max(dd, 0.); slYb = SL_B[b]; slYa = SL_B[b + 1] - .03; slAt = vec2(al, (((g + k) * 2. + side) * 5. + i) * 8.);
}
vec2 slCrowd(vec2 off) { float o = dot(off, slAx), a = abs(slAx.x) > .5 ? off.y : off.x; return texture(uShelf, vec2(slAt.x + a * 25., slAt.y + clamp((slDd - o) * 17.4, .5, 7.5)) * vec2(1. / 384., 1. / 1440.)).rg; }
float slShelfIn(highp vec3 p, vec3 n) {
  float d2 = slDd * slDd + 1e-5, yu = max(slYa - p.y, 0.) + .012, yl = max(p.y - slYb, 0.) + .012, su = yu * inversesqrt(yu * yu + d2), sd = yl * inversesqrt(yl * yl + d2), o = dot(n.xz, slAx), u2 = n.y * n.y, o2 = o * o;
  float f = .74 * su + .26 * sd, w = u2 * (n.y > 0. ? su * su : sd * sd * .8) + o2 * (o > 0. ? f : f * .25) + max(1. - u2 - o2, 0.) * f * .55;
#if !defined(SL_LOD) && !defined(SL_LOW)
  if (slCheap < 1.5) { vec2 c = slCrowd(n.xz * .045); float h = c.g * .6, under = 1. - smoothstep(-.05, .01, p.y - slYb + n.y * .02 - h), q = c.r * under; w *= 1. - (n.y > .5 ? .86 * q : .78 * smoothstep(.12, .95, q)); }
#endif
  /* the floor and the row opposite throw light into the front hand's breadth */
  w = w * (1. + .5 * (1. - smoothstep(.06, .26, slDd))) + .07 * (1. - smoothstep(.02, .2, slDd)); return mix(1., min(w, 1.2), SL_SAT(slDd * 40.)) * .95 + .05;
}
float slShelf(highp vec3 p, vec3 n) { slFind(p); return slIn ? slShelfIn(p, n) : 1.; }
/* does straight light from direction s get in between the boards, past what stands there */
float slBoards(highp vec3 p, vec3 s) {
  float o = dot(s.xz, slAx); if (slDd < .012) return 1.; if (o < .02) return 0.; float t = slDd / o, y = p.y + s.y * t, b = (1. - smoothstep(slYa - .012, slYa + .006, y)) * smoothstep(slYb - .03, slYb - .012, y);
#if !defined(SL_LOD) && !defined(SL_LOW)
  if (b > .01 && slCheap < .5 && slDd > .05) { float m = min(t * .6, .16); vec2 c = slCrowd(s.xz * m); b *= 1. - smoothstep(-.012, .012, c.g * .6 - (p.y + s.y * m - slYb)) * smoothstep(.55, .8, c.r); }
#endif
  return b;
}
float slBox(float x, float c, float h, float w) { x = abs(x - c); return SL_SAT((h + w - x) / (2. * w)) * min(1., h / w); }
/* how much of a blurred spot (half widths wx, wz) on the roof plane is roof window */
float slRoofWin(highp vec2 h, float wx, float wz) {
  if (h.y < -21.) { float x = h.x < -11. ? -22. : h.x < 7. ? 0. : h.x < 19. ? 14. : 24.; float i = h.x < -11. ? 48. : h.x < 7. ? 49. : h.x < 19. ? 50. : 51.; return slBox(h.x, x, .65, wx) * slBox(h.y, -25., 1.3, wz) * uS[12 + int(i) / 4][int(i) & 3]; }
  float i = clamp(floor((h.x + 26.25) / 7.5 + .5), 0., 7.), j = clamp(floor((h.y + 17.5) / 7. + .5), 0., 5.); int k = int(i * 6. + j);
  return slBox(h.x, -26.25 + i * 7.5, .65, wx) * slBox(h.y, -17.5 + j * 7., 1.3, wz) * uS[12 + k / 4][k & 3];
}
/* the glass of the front wall: x, y of the point where a ray meets z = 21. x door, y shop windows */
vec2 slFrontWin(highp vec2 q, float wx, float wy) { float a = abs(q.x); return vec2(slBox(q.x, 0., 5.9, wx) * slBox(q.y, 1.5, 1.45, wy), slBox(a, 18., 7.95, wx) * slBox(q.y, 3.5, .87, wy)); }
/* the small rooms behind the store have a ceiling of their own */
bool slHut(highp vec3 p) { return p.z < -27. && abs(p.x + 3.) < 11. && p.y < 2.95; }
float slBeam(highp vec3 p) {
  vec3 s = slSunDir; if (slSunOn < .5 || p.x > 29.9 || slHut(p)) return 0.; float b = 0.;
  if (s.y > .03) { float t = (5.8 - p.y) / s.y, w = .012 + .0046 * t; highp vec2 h = p.xz + s.xz * t; if (t > 0. && abs(h.x) < 30. && h.y < 21.) { b = slRoofWin(h, w, w); if (b > 0. && h.y > -21.) { float lx = mod(h.x + 30., 7.5) - 3.75, lz = mod(h.y + 21., 7.) - 3.5; b *= 1. - .85 * max(slBox(abs(lz), .433, .045, w), slBox(lx, 0., .035, w)); } } }
  if (s.z > .05 && p.z < 20.95) { float t = (21. - p.z) / s.z, w = .012 + .0046 * t; highp vec2 q = p.xy + s.xy * t; vec2 f = slFrontWin(q, w, w); f.x *= .5 * SL_SAT((3.2 - q.y - 4. * s.y / s.z) * 4.); b = max(b, f.x + f.y * .85); }
  if (b < .004) return 0.; if (slIn) { b *= slBoards(p, s); if (b < .004) return 0.; }
  float c, t = slShelves(p + s * .02, s, c); if (t < 900.) b *= smoothstep(-.02, .02 + .01 * t, c);
  if (p.y < 1.9 && slCheap < 2.5) { float o = 0.; for (int i = 0; i < 4; i++) { float l = .06 + .23 * float(i * (i + 1)) * .5; highp vec3 q = p + s * l; o = max(o, SL_SAT((texture(uHgt, (q.xz - SL_VMIN.xz) * SL_VINV.xz).r * 6. - q.y - .06) * 7.)); } b *= 1. - o; }
  return b;
}
/* daylight without the sun, from the baked store. dir = main direction of it, times how one-sided it is */
vec3 slVol(highp vec3 q, vec3 n, out vec4 A, out vec3 D) {
  highp vec3 u = (q - SL_VMIN) * SL_VINV; A = texture(uVolA, u); vec4 b = texture(uVolB, u); D = b.xyz * 2.0078 - 1.0078;
  float r = min(length(D), .96), c = r < .01 ? 0. : dot(D, n) / r, a = (1. - r) / (1. + r), p = 1. + 2. * r, x = max(.5 + .5 * c, .001);
  float e = a + (1. - a) * (p + 1.) * exp2(p * log2(x)), dn = SL_SAT(-n.y); A.rgb *= slTint; return A.rgb * mix(e, b.w * 2., dn * dn);
}
/* light in a dark hall falls off faster than the few numbers of the baked store can say: pull what is dim down, what is bright up, around the hall's own mean */
#define slMean uS[8].w
float slPunch(vec3 E) { float x = dot(E, vec3(.3, .6, .1)) * slMean; return clamp(.26 + .74 * x, .24, 1.8); }
vec3 slAmb(highp vec3 pos, vec3 n) { vec4 A; vec3 D; vec3 E = slVol(pos + n * .26, n, A, D) * slVolK; return E * slPunch(E); }
/* the picture of the store that a shiny thing sees along r */
mediump vec3 slMirror(highp vec3 p, vec3 r, float a, float cosv, vec3 near) {
  p.z = min(p.z, 20.9); bool hut = slHut(p); float room = p.z < -21. ? -31. : -21., south = p.x > 30. ? 3. : p.z < -21. ? -21. : 21., west = p.x > 30. ? 30. : -30., east = p.x > 30. ? 44. : 30.;
  vec3 ir = 1. / (abs(r) + 1e-4), wall = vec3(r.x > 0. ? east - p.x : p.x - west, r.y > 0. ? (hut ? 2.75 : 5.8) - p.y : p.y, r.z > 0. ? south - p.z : p.z - room) * ir; float t = max(min(wall.x, min(wall.y, wall.z)), .05);
  float vis = 1., cl = 9., ts = slCheap < 1.5 ? slShelves(p, r, cl) : 1e3; float bl = a * 2.; if (ts < t) vis = smoothstep(-.015 - bl * ts, .015 + bl * ts, cl); else ts = t;
#if !defined(SL_LOD) && !defined(SL_LOW)
  if (p.y < 1. && slCheap < .5) { float l = .3; for (int i = 0; i < 2; i++) { highp vec3 q = p + r * l; float o = SL_SAT((texture(uHgt, (q.xz - SL_VMIN.xz) * SL_VINV.xz).r * 6. - q.y) * 6.); if (o * vis > .5) ts = min(ts, l); vis *= 1. - o; l *= 2.6; } }
#endif
  highp vec3 hw = p + r * t; mediump vec3 far = texture(uVolA, (hw - r * .3 - SL_VMIN) * SL_VINV).rgb * slTint * slVolK * (r.y < 0. && wall.y <= t ? .5 : .42), c = far;
  if (vis < .98) { float y = p.y + r.y * ts, e = abs(fract((y - .1) / .36) - .5) * .36, wd = .02 + bl * ts; mediump vec3 sh = near * (.16 + .3 * SL_SAT((wd + .012 - e) / wd) * min(1., .03 / wd)); c = mix(sh, c, vis); }
  /* windows. a rough thing smears them along the line of sight, a floor seen flat draws them out into streaks */
  float win = 0.; vec3 sky = slUp; if (hut) return c;
  if (wall.y <= t * 1.3 && r.y > .02) { float d = wall.y, in1 = 2. * a * d * ir.y, ac = 2. * a * d * cosv + .02; vec2 g = r.xz / (length(r.xz) + 1e-4), w = sqrt(g * g * in1 * in1 + (1. - g * g) * ac * ac) + .02; highp vec2 h = p.xz + r.xz * d; win = p.x > 30. ? 0. : abs(h.x) < 30. && h.y < 21. ? slRoofWin(h, w.x, w.y) : 0.; if (p.x > 30.) c += slSide * vis; }
  c += sky * win * vis;
  if (r.z > .02 && p.x < 30. && p.z > -21.) { float d = wall.z, wx = 2. * a * d + .03, wy = wx * (1. + ir.z * .5); highp vec2 q = p.xy + r.xy * d; vec2 f = slFrontWin(q, wx, wy); c += slFront * (f.x * .6 + f.y) * vis; }
  if (r.x > .02 && p.x < 30. && p.z > -21.) { float d = wall.x, w = 2. * a * d + .03; highp vec2 q = p.zy + r.zy * d; c += slSide * slBox(q.x, -10., 2.95, w) * slBox(q.y, 1.6, 1.55, w) * vis; }
  return c;
}
float slHash(highp vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
/* set by slShadeM before the call: what the shine sees may be another surface than what the colour sees */
bool slTwo = false; vec3 slSN = vec3(0., 1., 0.), slE = vec3(0.); float slF = .04;
vec3 slShadeEx(highp vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao, vec3 thin) {
  /* a polished floor is wax over a rough tile: what one sees in it is sharper than the tile */
  bool ground = pos.y < .03 && n.y > .95; if (ground && rough < .63) rough = rough * rough * 1.15 + .03;
  rough = clamp(rough, .06, 1.); float a = rough * rough; mediump vec3 f0 = mix(vec3(slF), albedo, metal), dif = albedo * (1. - metal); vec4 A; vec3 D; slFind(pos); float sv = 1.; highp vec3 vq = pos + n * .26; if (slIn) { sv = slShelfIn(pos, n); vq = pos + vec3(slAx.x, 0., slAx.y) * (slDd + .24); vq.y = max(vq.y, .25); } vec3 E = slVol(vq, n, A, D) * slVolK; vec3 nr = slTwo ? slSN : n; float nv = max(dot(nr, v), .02);
#ifndef SL_LOD
  if (ground) {
    if (slFloorK.w > 0.) { vec4 m = texture(uFloorM, (pos.xz - SL_VMIN.xz) * SL_VINV.xz); float ln = max(dot(E, vec3(.3, .6, .1)), 1e-6); E *= mix(1., clamp((dot(m.rgb * m.rgb, slFloorK.xyz) / ln + A.a * m.a), .02, 3.), slFloorK.w); }
    if (slCheap < 1.5) { highp vec2 w = pos.xz; nr = normalize(n + vec3(sin(w.x * 2.1 + sin(w.y * 1.3) * 1.7) + .6 * sin(w.x * 5.7 + w.y * 3.1), 0., sin(w.y * 1.9 + sin(w.x * 1.7) * 1.5) + .6 * sin(w.y * 6.1 - w.x * 2.3)) * .0022); }
  }
#endif
  E *= slPunch(E) * sv; slE = E * ao;
  mediump vec3 mb = ao / (ao + (1. - ao) * (1. - dif * .8) + 1e-3); mediump vec3 col = dif * E * mix(vec3(ao), mb, .6);
#ifndef SL_FLAT
  vec3 r = reflect(-v, nr); float fr = exp2(-8.65 * nv), g = 1. - rough; vec3 F = f0 + (max(vec3(g * g), f0) - f0) * fr; float so = SL_SAT(ao * ao + (nv + ao) * ao * .5) * (.25 + .75 * sv);
  float mm = slCheap < 2.5 ? SL_SAT((SL_MIRROR - rough) * 9.) : 0.; mediump vec3 env = E; if (mm > 0.) env = mix(E, slMirror(pos + n * .02, r, a, nv, E / max(sv, .2)), mm); col += F * env * so;
#endif
  float ndT = dot(thin, vec3(1.)); if (ndT > 0.) col += thin * slAmb(pos, -n) * ao;
  /* the sun */
  float sb = dot(n, slSunDir) > 0. || ndT > 0. ? slBeam(pos + n * .01) : 0.;
  if (sb > 0.) { vec3 s = slSunDir; float nl = dot(n, s); if (nl > 0.) { vec3 h = normalize(s + v); float nh = max(dot(nr, h), 0.), lh = max(dot(s, h), .1), a2 = a * a + .0004, dd = (nh * a2 - nh) * nh + 1.; col += slSunCol * sb * nl * (dif + f0 * min(a2 / (dd * dd * lh * lh * (rough * 4. + 2.)), 60.)); } else col += thin * slSunCol * sb * -nl; }
  /* lamps. first what their light does after the first wall: two soft fills */
#ifndef SL_NOLAMP
  int N = int(uS[9].x + .5);
  if (N > 0) for (int i = 0; i < 2; i++) { highp vec4 P = uS[56 + i * 2]; if (P.y < -9.) break; vec3 C = uS[57 + i * 2].rgb; highp vec3 L = P.xyz - pos; highp float d2 = dot(L, L); float w = .62 + .38 * dot(n, L) * inversesqrt(d2 + .01); col += (dif + f0 * .5) * C * (w * ao * sv / (d2 + P.w)) * SL_SAT(1.3 - d2 * .004); }
  for (int i = 0; i < SL_MAXLAMP; i++) {
    if (i >= N) break; highp vec4 P = uS[26 + i * 3]; highp vec3 L = P.xyz - pos; highp float d2 = dot(L, L); if (d2 > P.w * P.w) continue;
    vec4 C = uS[27 + i * 3], Q = uS[28 + i * 3]; float d = sqrt(d2 + 1e-5); vec3 l = L / d; float nl = dot(n, l), q = d2 / (P.w * P.w), at = (1. - q) * (1. - q) / (d2 + .012); if (nl <= 0. && ndT <= 0.) continue;
    if (Q.w > -.99) { float x = (dot(-l, Q.xyz) - Q.w) / (1. - Q.w); if (x <= 0.) continue; float ring = 1. + .07 * sin(22. * sqrt(max(1. - x, 0.))); at *= smoothstep(0., .3, x) * .09 * ring + .91 * exp2(-(1. - x) * C.w); }
    /* what stands between: a ring map round every lamp, see SL.LIGHT */
    float hd = length(L.xz) + 1e-4, vx = -L.x / (abs(L.x) + abs(L.z) + 1e-4); highp vec4 M = textureLod(uLampM, vec2((L.z <= 0. ? 1. - vx : 3. + vx) * .25, (float(i) + .5) / ${SL.LAMPS}.), 0.); float sl = -L.y / hd, sf = .03 + .02 * hd;
    float sh = SL_SAT((hd - M.x) / .08) * SL_SAT((M.y - sl) / sf + .5); sh = max(sh, SL_SAT((hd - M.z) / .08) * SL_SAT((M.w - sl) / sf + .5)); at *= 1. - sh; if (at <= 1e-6) continue;
    if (slIn && slCheap < 1.5) { at *= slBoards(pos, l); if (at <= 1e-6) continue; }
#ifdef SL_TORCH
    if (abs(uS[64].x - float(i)) < .5) { highp vec4 tq = mat4(uS[60], uS[61], uS[62], uS[63]) * vec4(pos + n * (.004 + .004 * d), 1.); if (tq.w > .05) { tq.xyz = tq.xyz / tq.w * .5 + .5; if (max(abs(tq.x - .5), abs(tq.y - .5)) < .49) { float px = uS[64].z, k = 0.; float rt = slHash(gl_FragCoord.xy) * 6.283; vec2 e = vec2(cos(rt), sin(rt)) * px * 1.3; for (int j = 0; j < 4; j++) { k += step(tq.z, texture(uTorch, tq.xy + e).r); e = vec2(-e.y, e.x); } at *= k * .25; } } }
#endif
    if (nl > 0.) { vec3 h = normalize(l + v); float nh = max(dot(nr, h), 0.), lh = max(dot(l, h), .1), wd = a + .02 / d, a2 = wd * wd + .0002, dd = (nh * a2 - nh) * nh + 1.; col += C.rgb * at * nl * (dif * (.25 + .75 * ao) + f0 * min(a * a * (a2 / (wd * wd)) / max(dd * dd * lh * lh * (rough * 4. + 2.), 1e-5), 40.)); } else col += thin * C.rgb * at * -nl;
  }
#endif
  /* the tubes of the dead ceiling lights hang at two heights */
  if (slTubes > 0. && n.y < -.9 && abs(pos.y - (pos.z < -21. ? 4.57 : 4.22)) < .014) col += vec3(.96, 1., 1.02) * slTubes;
  return max(col, vec3(0.));
}
vec4 slDetail(highp vec2 uv, float layer) { vec4 t = texture(uDet, vec3(uv, layer)); return vec4(t.xy * 2.0078 - 1.0078, t.zw); }
/* tilts n by a pattern laid along uv, by the way both change over the picture */
vec3 slTilt(vec3 n, highp vec3 p, highp vec2 uv, vec2 m) { highp vec3 px = dFdx(p), py = dFdy(p); highp vec2 ux = dFdx(uv), uy = dFdy(uv); highp vec3 a = cross(py, n), b = cross(n, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; highp float k = max(dot(T, T), dot(B, B)); if (k < 1e-20) return n; k = inversesqrt(k); return normalize(n + (T * m.x + B * m.y) * k); }
vec3 slShadeM(highp vec3 pos, vec3 n, vec3 v, vec3 alb, float ro, float me, float ao, int kind, highp vec3 op) {
  if (kind == 0) return slShadeEx(pos, n, v, alb, ro, me, ao, vec3(0.)); highp vec3 c = cross(dFdx(op), dFdy(op)); vec3 ac = abs(c); highp vec2 uv = ac.y > max(ac.x, ac.z) ? op.xz : ac.x > ac.z ? op.zy : op.xy; float far = distance(cameraPosition, pos), fade = 1. - smoothstep(2., 5., far); vec3 thin = vec3(0.); slSN = n; vec3 nd = n; vec4 t = vec4(0., 0., .5, .5);
  float layer = float(kind) - 1., sc = kind == SL_FILM ? 5.5 : kind == SL_CARD ? 14. : kind == SL_FOIL ? 7. : kind == SL_FROST ? 22. : kind == SL_CLOTH ? 24. : 16.; if (fade > 0. && slCheap < 1.5) { uv *= sc; t = slDetail(uv, layer); }
  if (kind == SL_FILM) { slSN = slTilt(n, pos, uv, t.xy * .62 * fade); nd = normalize(mix(n, slSN, .35)); ro = .15 + .16 * t.w + .06 * SL_SAT(far * .4) + .1 * (1. - fade); slF = .055; ao *= .86 + .14 * t.z; thin = alb * .06; }
  else if (kind == SL_CARD) { nd = slTilt(n, pos, uv, t.xy * .35 * fade); slSN = normalize(mix(n, nd, .12)); ro = min(ro, .30) + .08 * (t.w - .5); alb *= .965 + .07 * t.z; }
  else if (kind == SL_FOIL) { slSN = nd = slTilt(n, pos, uv, t.xy * .9 * fade); me = .85; ro = .2 + .15 * t.w + .1 * (1. - fade); alb = mix(alb, vec3(.8), .25); ao *= .8 + .2 * t.z; }
  else if (kind == SL_FROST) { nd = slSN = slTilt(n, pos, uv, t.xy * .3 * fade); ro = .42; thin = alb * .22; }
  else if (kind == SL_CLOTH) { nd = slSN = slTilt(n, pos, uv, t.xy * .8 * fade); ro = .95; alb *= .72 + .56 * t.z * fade + .28 * (1. - fade); }
  else { slSN = slTilt(n, pos, uv, t.xy * .28 * fade); nd = normalize(mix(n, slSN, .4)); thin = alb * alb * .16; ro = ro + .10 * (t.w - .5); }
  slTwo = true; vec3 col = slShadeEx(pos, nd, v, alb, ro, me, ao, thin); slTwo = false; slF = .04; float e = 1. - max(dot(n, v), 0.);
  if (kind == SL_CLOTH) col += (alb * .7 + .03) * slE * e * e * e; else if (kind == SL_SKIN) col += alb * alb * slE * .22 * (1. - e); return col;
}
vec4 slGlass(highp vec3 pos, vec3 n, vec3 v, vec3 tint, float rough) {
  if (dot(n, v) < 0.) n = -n; float e = 1. - max(dot(n, v), 0.), e3 = e * e * (.35 + .65 * e); slF = .05; vec3 c = slShadeEx(pos, n, v, vec3(0.), rough, 0., 1., vec3(0.)); slF = .04; float a = SL_SAT(.05 + .78 * e3 + (1. - dot(tint, vec3(.333))) * .34); return vec4(c + tint * slE * a * mix(.34, .12, e), a);
}
vec3 slShade(highp vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao) { return slShadeEx(pos, n, v, albedo, rough, metal, ao, vec3(0.)); }
/* the picture: colours a little richer than life, real black, a long shoulder so that sunlit things keep their print */
vec4 slOut(vec3 x, float a) {
  mediump vec3 c = min(max(x, vec3(0.)), vec3(60.)); mediump float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, vec3(.78, .96, 1.3) * dot(c, vec3(.08, .57, .35)), slScot * (1. - SL_SAT(y * 5.)));
  c = max(mix(vec3(y), c, 1.17 - .75 * SL_SAT((y - 1.) * .07)), vec3(0.)); c = (c * (1.95 * c + .015)) / (c * (1.80 * c + .92) + .125); c = clamp(c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(.41667)) - .055, step(vec3(.0031308), c)); return vec4(c + (slHash(gl_FragCoord.xy) - .5) / 255., a);
}
`;
SL.shader = ({ vertex, fragment, defines = {}, uniforms = {}, ...more }) => {
  const own = /(^|[\s;)])out\s+(highp |mediump |lowp )?vec4\s+\w+/.test(fragment), D = Object.assign({ SL_MAXLAMP: SL.tier.id === 'pc' ? 10 : 6, SL_MIRROR: SL.tier.id === 'pc' ? '.62' : '.5' }, SL.tier.torch || SL.tier.id === 'pc' ? { SL_TORCH: 1 } : null, SL.tier.low ? { SL_LOW: 1, SL_MAXLAMP: 3, SL_MIRROR: '.36' } : null, defines); SL.details();
  return new THREE.ShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, defines: D, uniforms: Object.assign({}, SL.U, uniforms), vertexShader: SL.GLSL.head + vertex, fragmentShader: SL.GLSL.light + (own ? '' : '\nlayout(location = 0) out highp vec4 frag;\n') + fragment }, more));
};
