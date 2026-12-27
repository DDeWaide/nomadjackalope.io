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
  slTubes  glow of the dead ceiling lights, already exposed: 0, but for a moment of SL.LIGHT.blink(secs). Add  colour * slTubes  to a tube
  slTime (seconds), slHour (0..24), slExposure, slRain (0..1), slSunDir
  The floor makes its own gentle waves (pos.y < .03 and n.y > .97): give rough .1 to .3 there and leave the normal plain, or add small dents only
defines: SL_FLAT (no mirror image of the store: cloth, cardboard, produce far away), SL_NOLAMP, SL_LOD (cheapest: far goods) */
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
  return { uS: { value: s }, uVolA: { value: a }, uVolB: { value: b }, uFloorM: { value: t2(1, 1, new Uint8Array([0, 0, 255, 255])) }, uHgt: { value: t2(1, 1, new Uint8Array([0, 0, 0, 255])) }, uLampM: { value: t2(1, 1, new Uint16Array([H(500), H(-9), H(500), H(-9)]), THREE.HalfFloatType) } };
})();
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
uniform highp sampler3D uVolA; uniform mediump sampler3D uVolB; uniform mediump sampler2D uFloorM; uniform mediump sampler2D uHgt; uniform highp sampler2D uLampM;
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
  if (s.y > .03) { float t = (5.8 - p.y) / s.y, w = .025 + .0065 * t; highp vec2 h = p.xz + s.xz * t; if (t > 0. && abs(h.x) < 30. && h.y < 21.) b = slRoofWin(h, w, w); }
  if (s.z > .05 && p.z < 20.95) { float t = (21. - p.z) / s.z, w = .02 + .0065 * t; highp vec2 q = p.xy + s.xy * t; vec2 f = slFrontWin(q, w, w); f.x *= .5 * SL_SAT((3.2 - q.y - 4. * s.y / s.z) * 4.); b = max(b, f.x + f.y * .85); }
  if (b < .004) return 0.;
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
vec3 slAmb(highp vec3 pos, vec3 n) { vec4 A; vec3 D; return slVol(pos + n * .26, n, A, D) * slVolK; }
/* the picture of the store that a shiny thing sees along r */
mediump vec3 slMirror(highp vec3 p, vec3 r, float a, float cosv, vec3 near) {
  p.z = min(p.z, 20.9); bool hut = slHut(p); float room = p.z < -21. ? -31. : -21., south = p.x > 30. ? 3. : p.z < -21. ? -21. : 21., west = p.x > 30. ? 30. : -30., east = p.x > 30. ? 44. : 30.;
  vec3 ir = 1. / (abs(r) + 1e-4), wall = vec3(r.x > 0. ? east - p.x : p.x - west, r.y > 0. ? (hut ? 2.75 : 5.8) - p.y : p.y, r.z > 0. ? south - p.z : p.z - room) * ir; float t = max(min(wall.x, min(wall.y, wall.z)), .05);
  float vis = 1., cl = 9., ts = slCheap < 1.5 ? slShelves(p, r, cl) : 1e3; float bl = a * 2.; if (ts < t) vis = smoothstep(-.015 - bl * ts, .015 + bl * ts, cl); else ts = t;
#ifndef SL_LOD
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
vec3 slShadeEx(highp vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao, vec3 thin) {
  /* a polished floor is wax over a rough tile: what one sees in it is sharper than the tile */
  bool ground = pos.y < .03 && n.y > .95; if (ground && rough < .63) rough = rough * rough * 1.15 + .03;
  rough = clamp(rough, .06, 1.); float a = rough * rough; mediump vec3 f0 = mix(vec3(.04), albedo, metal), dif = albedo * (1. - metal); vec4 A; vec3 D; vec3 E = slVol(pos + n * .26, n, A, D) * slVolK; float nv = max(dot(n, v), .02); vec3 nr = n;
#ifndef SL_LOD
  if (ground) {
    if (slFloorK.w > 0.) { vec4 m = texture(uFloorM, (pos.xz - SL_VMIN.xz) * SL_VINV.xz); float ln = max(dot(E, vec3(.3, .6, .1)), 1e-6); E *= mix(1., clamp((dot(m.rgb * m.rgb, slFloorK.xyz) / ln + A.a * m.a), .02, 3.), slFloorK.w); }
    if (slCheap < 1.5) { highp vec2 w = pos.xz; nr = normalize(n + vec3(sin(w.x * 2.1 + sin(w.y * 1.3) * 1.7) + .6 * sin(w.x * 5.7 + w.y * 3.1), 0., sin(w.y * 1.9 + sin(w.x * 1.7) * 1.5) + .6 * sin(w.y * 6.1 - w.x * 2.3)) * .0022); }
  }
#endif
  mediump vec3 mb = ao / (ao + (1. - ao) * (1. - dif * .8) + 1e-3); mediump vec3 col = dif * E * mix(vec3(ao), mb, .6);
#ifndef SL_FLAT
  vec3 r = reflect(-v, nr); float fr = exp2(-8.65 * nv), g = 1. - rough; vec3 F = f0 + (max(vec3(g * g), f0) - f0) * fr; float so = SL_SAT(ao * ao + (nv + ao) * ao * .5);
  float mm = slCheap < 2.5 ? SL_SAT((SL_MIRROR - rough) * 9.) : 0.; mediump vec3 env = E; if (mm > 0.) env = mix(E, slMirror(pos + n * .02, r, a, nv, E), mm); col += F * env * so;
#endif
  float ndT = dot(thin, vec3(1.)); if (ndT > 0.) col += thin * slAmb(pos, -n) * ao;
  /* the sun */
  float sb = slBeam(pos + n * .01);
  if (sb > 0.) { vec3 s = slSunDir; float nl = dot(n, s); if (nl > 0.) { vec3 h = normalize(s + v); float nh = max(dot(n, h), 0.), lh = max(dot(s, h), .1), a2 = a * a + .0004, dd = (nh * a2 - nh) * nh + 1.; col += slSunCol * sb * nl * (dif + f0 * min(a2 / (dd * dd * lh * lh * (rough * 4. + 2.)), 60.)); } else col += thin * slSunCol * sb * -nl; }
  /* lamps. first what their light does after the first wall: two soft fills */
#ifndef SL_NOLAMP
  int N = int(uS[9].x + .5);
  if (N > 0) for (int i = 0; i < 2; i++) { highp vec4 P = uS[56 + i * 2]; vec3 C = uS[57 + i * 2].rgb; highp vec3 L = P.xyz - pos; highp float d2 = dot(L, L); float w = .62 + .38 * dot(n, L) * inversesqrt(d2 + .01); col += (dif + f0 * .5) * C * (w * ao / (d2 + P.w)) * SL_SAT(1.3 - d2 * .004); }
  for (int i = 0; i < SL_MAXLAMP; i++) {
    if (i >= N) break; highp vec4 P = uS[26 + i * 3]; highp vec3 L = P.xyz - pos; highp float d2 = dot(L, L); if (d2 > P.w * P.w) continue;
    vec4 C = uS[27 + i * 3], Q = uS[28 + i * 3]; float d = sqrt(d2 + 1e-5); vec3 l = L / d; float nl = dot(n, l), q = d2 / (P.w * P.w), at = (1. - q) * (1. - q) / (d2 + .012); if (nl <= 0. && ndT <= 0.) continue;
    if (Q.w > -.99) { float x = (dot(-l, Q.xyz) - Q.w) / (1. - Q.w); if (x <= 0.) continue; float ring = 1. + .07 * sin(22. * sqrt(max(1. - x, 0.))); at *= smoothstep(0., .3, x) * .09 * ring + .91 * exp2(-(1. - x) * C.w); }
    /* what stands between: a ring map round every lamp, see SL.LIGHT */
    float hd = length(L.xz) + 1e-4, vx = -L.x / (abs(L.x) + abs(L.z) + 1e-4); highp vec4 M = textureLod(uLampM, vec2((L.z <= 0. ? 1. - vx : 3. + vx) * .25, (float(i) + .5) / ${SL.LAMPS}.), 0.); float sl = -L.y / hd, sf = .03 + .02 * hd;
    float sh = SL_SAT((hd - M.x) / .08) * SL_SAT((M.y - sl) / sf + .5); sh = max(sh, SL_SAT((hd - M.z) / .08) * SL_SAT((M.w - sl) / sf + .5)); at *= 1. - sh; if (at <= 1e-6) continue;
    if (nl > 0.) { vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), lh = max(dot(l, h), .1), wd = a + .02 / d, a2 = wd * wd + .0002, dd = (nh * a2 - nh) * nh + 1.; col += C.rgb * at * nl * (dif * (.25 + .75 * ao) + f0 * min(a * a * (a2 / (wd * wd)) / max(dd * dd * lh * lh * (rough * 4. + 2.), 1e-5), 40.)); } else col += thin * C.rgb * at * -nl;
  }
#endif
  return max(col, vec3(0.));
}
vec3 slShade(highp vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao) { return slShadeEx(pos, n, v, albedo, rough, metal, ao, vec3(0.)); }
vec4 slOut(vec3 x, float a) {
  mediump vec3 c = min(max(x, vec3(0.)), vec3(60.)); mediump float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, vec3(.78, .96, 1.3) * dot(c, vec3(.08, .57, .35)), slScot * (1. - SL_SAT(y * 5.))); c = mix(c, vec3(y), SL_SAT((y - .7) * .09) * .75);
  c *= .78; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = clamp(c, 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(.41667)) - .055, step(vec3(.0031308), c)); return vec4(c + (slHash(gl_FragCoord.xy) - .5) / 255., a);
}
`;
SL.shader = ({ vertex, fragment, defines = {}, uniforms = {}, ...more }) => {
  const own = /(^|[\s;)])out\s+(highp |mediump |lowp )?vec4\s+\w+/.test(fragment), D = Object.assign({ SL_MAXLAMP: SL.tier.id === 'pc' ? 10 : 6, SL_MIRROR: SL.tier.id === 'pc' ? '.62' : '.5' }, defines);
  return new THREE.ShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, defines: D, uniforms: Object.assign({}, SL.U, uniforms), vertexShader: SL.GLSL.head + vertex, fragmentShader: SL.GLSL.light + (own ? '' : '\nlayout(location = 0) out highp vec4 frag;\n') + fragment }, more));
};
