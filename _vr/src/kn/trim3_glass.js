/* ---------- Blown glass, tin and wax ----------
   How the round things of the finery are painted. A bauble is a mirror: silvered inside, its glass coloured, and what it shows is the village as
   it is seen from where it hangs: a painted ring of houses, sky and hills (pan() below, a small picture made once), the ground with the lamps'
   pools of light, the nearest three lights, the fire, the giant's lantern, the one who looks at it. Each eye has its own view, so the picture
   in the glass lies behind the glass and slides as the head moves. Nothing is drawn twice for it. */
{
  const X = VkTrim, G_ = X.glass = {};

  /* --- the ring of houses as it is seen from the middle of the square: a cylinder unrolled. Colours are kept as the square root of a third --- */
  G_.pan = () => {
    const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = X.dice(5), MX = 0, MZ = -1, MY = 2.2, col = (a, k = 1) => `rgb(${a.map(v => Math.min(255, Math.sqrt(Math.max(v * k, 0) / 3) * 255) | 0).join()})`;
    /* a place in the village to a place in the picture; m: the middle of what it belongs to, so that nothing is torn at the seam behind the gate */
    const at = (x, y, z, m) => { const dx = x - MX, dz = z - MZ; let u = Math.atan2(dx, -dz) / TAU + .5; if (m !== undefined) { if (u - m > .5) u -= 1; else if (m - u > .5) u += 1; } return [u * W, (.5 - Math.atan((y - MY) / Math.hypot(dx, dz)) / Math.PI) * H]; };
    const poly = (pts, fill) => { for (const o of [-W, 0, W]) { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1]) : g.moveTo(p[0] + o, p[1])); g.closePath(); g.fill(); } }, mid = (x, z) => Math.atan2(x - MX, -(z - MZ)) / TAU + .5;
    { const s = g.createLinearGradient(0, 0, 0, H); [[0, [.004, .008, .026]], [.22, [.006, .013, .042]], [.40, [.014, .028, .078]], [.485, [.030, .050, .115]], [.5, [.020, .032, .070]], [.56, [.030, .042, .085]], [1, [.018, .026, .055]]].forEach(([t, a]) => s.addColorStop(t, col(a))); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    for (let i = 0; i < 260; i++) { const y = r(.40) * H, k = r() * r(); g.fillStyle = col([.5, .6, .9], .15 + k); g.fillRect(r(W), y, 1, 1); }
    /* the moon stands behind the houses, a little to the left */
    { const u = (Math.atan2(-.245, .92) / TAU + .5) * W, v = (.5 - Math.atan(.43 / .952) / Math.PI) * H, s = g.createRadialGradient(u, v, 2, u, v, 74); s.addColorStop(0, 'rgba(120,146,200,.75)'); s.addColorStop(.2, 'rgba(70,92,150,.34)'); s.addColorStop(1, 'rgba(40,60,120,0)'); g.fillStyle = s; g.fillRect(u - 80, v - 80, 160, 160); g.fillStyle = col([2.3, 2.2, 2.0]); g.beginPath(); g.arc(u, v, 7.4, 0, TAU); g.fill(); }
    /* hills, then firs in front of them */
    for (const [y0, a, tone, f] of [[.462, .030, [.024, .034, .072], 1], [.480, .016, [.012, .019, .040], 2.7]]) { const pts = [[0, H * .54]]; for (let i = 0; i <= 128; i++) { const t = i / 128 * TAU; pts.push([i / 128 * W, (y0 - a * (Math.sin(t * 3 * f + 1) * .5 + Math.sin(t * 7 * f) * .3 + Math.sin(t * 13 * f + 4) * .3)) * H]); } pts.push([W, H * .54]); g.fillStyle = col(tone); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); }
    for (let i = 0; i < 150; i++) { const x = r(W), h = r(9, 24), y = H * .507, k = r(.6, 1.2); poly([[x - h * .26, y], [x, y - h], [x + h * .26, y]], col([.010, .018, .024], k)); }
    /* the houses: walls, snow on the roof, windows where the village's own lamps say there is one */
    const hs = village.houses.slice().sort((a, b) => Math.hypot(b.x, b.z + 1) - Math.hypot(a.x, a.z + 1)), box = (x, z, rot, w, d, y1, y2, wall, roof) => { const cs = Math.cos(rot), sn = Math.sin(rot), m = mid(x, z), P = (u, y, v) => at(x + u * cs + v * sn, y, z - u * sn + v * cs, m);
      poly([P(-w, 0, d), P(w, 0, d), P(w, y1, d), P(0, y2, d), P(-w, y1, d)], col(wall)); for (const e of [-1, 1]) poly([P(e * w, 0, d), P(e * w, 0, -d), P(e * w, y1, -d), P(e * w, y1, d)], col(wall, .55)); for (const e of [-1, 1]) poly([P(e * (w + .3), y1 - .2, d + .3), P(0, y2 + .3, d + .3), P(0, y2 + .3, -d), P(e * (w + .3), y1 - .2, -d)], col(roof, e < 0 ? .9 : .55));
      for (const e of [-1, 1]) poly([P(e * (w + .35), y1 - .35, d + .32), P(0, y2 + .30, d + .32), P(0, y2 - .10, d + .32), P(e * (w + .35), y1 - .75, d + .32)], col([.34, .30, .27])); };
    hs.forEach((h, i) => { const S = VkN.SHAPE[h.kind] || VkN.SHAPE.baker, top = S[0] * S[1]; box(h.x, h.z, h.r, h.w / 2, h.d / 2, top, top + h.w * .52, [[.20, .055, .022], [.17, .075, .030], [.12, .085, .040], [.16, .050, .022]][i % 4], [.105, .135, .235]); });
    box(0, -21, 0, 3.4, 3, 7.4, 11, [.15, .105, .070], [.10, .13, .23]); { const a = at(-1.2, 7, -17.6, .5), b = at(1.2, 12.5, -17.6, .5), t = at(0, 19, -17.6, .5); poly([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [t[0], t[1]], [a[0], b[1]]], col([.085, .070, .065])); }
    /* pools of light on the snow before them */
    for (const l of DATA.village.lamps) { const p = at(l[0], 0, l[2]), s = g.createRadialGradient(p[0], p[1], 1, p[0], p[1], 26); s.addColorStop(0, 'rgba(196,116,52,.34)'); s.addColorStop(1, 'rgba(150,80,30,0)'); g.fillStyle = s; g.fillRect(p[0] - 26, p[1] - 14, 52, 28); }
    for (const l of DATA.village.lamps) { const [x, y, z, k, R0] = l, d = Math.hypot(x - MX, z - MZ); if (d < 9 || Math.abs(z + 4.4) < 4 && Math.abs(x) < 4) continue; const m = mid(x, z), win = R0 < 5.3 && y > .9, w = win ? .46 : .15, h = win ? .60 : .17, nx = (z - MZ) / d, nz = -(x - MX) / d, P = (u, v) => at(x + nx * u, y + v, z + nz * u, m), q = [P(-w, -h), P(w, -h), P(w, h), P(-w, h)]; poly(q, col([2.6, 1.42, .46], win ? .62 + .5 * r() : 1.1)); if (win) for (const v of [-.16, .30]) { const a = P(-w, v - .05), b = P(w, v + .05); poly([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], col([.30, .15, .06])); } if (win) { const a = P(-.05, -h), b = P(.05, h); poly([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], col([.30, .15, .06])); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; return t;
  };

  /* --- light on what is no mirror: the moon, the lamps' volume (kn/night.js), the fire, torches. P: where, N: the way it looks --- */
  G_.LIGHT = `uniform sampler2D uNoise, uKM; uniform vec4 uER, uPL[4]; uniform vec3 uFl, uMoonC, uHM, uHL, uHF, uSun, uFoot; uniform float uTime; ${VkN.glsl}
vec3 moon_(vec3 N) { float md = max(dot(N, uSun), 0.), up = N.y * .5 + .5, m8 = md * md; m8 *= m8; m8 *= m8; return uMoonC * uFl.x * mix(.30 * up + .82 * md * md, .19 * up + .75 * m8, mix(uNight.x, 1., smoothstep(.70, .85, uNight.x))) * mix(1., .62, uNight.x); }
float lampOn_(vec3 P) { return uFl.y * (1. - texture2D(uKM, (P.xz - uER.xy) * uER.zw).r); }
vec3 warm_(vec3 P, vec3 N, vec4 nv) { vec3 w = uHL * (max(dot(N, nv.xyz), 0.) * .78 + nv.w * .17); { vec3 d = vec3(5.4, .9, 2.8) - P; float r2 = dot(d, d); w += uHF * uFl.z * 2.6 / (1. + r2 * .42) * clamp(dot(N, d) / sqrt(r2 + .01) * .75 + .25, 0., 1.); }
  for (int i = 0; i < 4; i++) { vec3 d = uPL[i].xyz - P; float r2 = dot(d, d); w += uHF * uPL[i].w * .8 / (1. + r2 * .9) * clamp(dot(N, d) / sqrt(r2 + .001) * .7 + .3, 0., 1.); } return w; }
vec3 mist_(vec3 c, vec3 P, vec4 nv, float far) { if (uNight.y < .5) return c; float ff = uNight.x * (1. - exp(-far * .021)) * (.42 + .58 * exp(-max(P.y, 0.) * .55)); return mix(c, uFoot * 1.35 + uHL * nv.w * .035, min(ff * .7, .7)); }
`;

  /* --- what is seen in the glass --- */
  G_.ENV = `uniform sampler2D uPan; uniform vec4 uLampP, uLampK; uniform vec3 uHead; uniform float uFirst;
vec3 env_(vec3 P, vec3 R, float lod) {
  vec2 o = P.xz - vec2(0., -1.); float a = dot(R.xz, R.xz) + 1e-4, b = dot(o, R.xz), k = b * b - a * (dot(o, o) - 196.), t = k > 0. ? (sqrt(k) - b) / a : 14.; if (t < .5) t = 14.; t = min(t, 120.);
  vec3 H = P + R * t; vec2 d = H.xz - vec2(0., -1.); vec3 q = textureLod(uPan, vec2(atan(d.x, -d.y) * .15915494 + .5, atan((H.y - 2.2) / 14.) * .31830989 + .5), lod).rgb, c = q * q * 3.;
  /* the ground is no picture: where the ray meets it lies the light that lies there */
  if (R.y < -.002) { float g = -P.y / R.y; if (g < t) { vec3 G = P + R * g; vec4 l = texture(uNV, clamp((vec3(G.x, .6, G.z) - uNR) * uNS, 0., 1.)); vec2 f = G.xz - vec2(5.4, 2.8); vec3 s = vec3(.026, .040, .085) * uMoonC * uFl.x + uHL * l.w * .20 * uFl.y + uHF * uFl.z * 1.2 / (1. + dot(f, f) * .6); s *= .72 + .56 * textureLod(uNoise, G.xz * .21, 2.).g; c = mix(s, c, smoothstep(.6, 1., g / t)); } }
  return c; }
/* a light in the glass: s.xyz the way to it, s.w how strong. wide: how blurred */
vec3 spot_(vec3 R, vec4 s, float wide, float size) { if (s.w < .004) return vec3(0.); float d2 = dot(s.xyz, s.xyz) + .001, a = 2. - 2. * dot(R, s.xyz) * inversesqrt(d2), z0 = size / d2 + .0005, z = z0 + wide; return s.w * (3.0 * (z0 / z) * exp(-a / z) + .045 * exp(-a * 7.)) * vec3(1., .60, .24); }
vec3 spots_(vec3 P, vec3 R, float wide, vec4 a, vec4 b, vec4 c) { vec3 h = spot_(R, a, wide, .010) + spot_(R, b, wide, .010) + spot_(R, c, wide, .010); h += spot_(R, vec4(vec3(5.4, 1., 2.8) - P, 2.4 * uFl.z), wide, .42) * vec3(1., .80, .62); if (uLampK.w > 0.) h += spot_(R, vec4(uLampP.xyz - P, 2.2 * uLampK.w), wide, .02 * uLampP.w * uLampP.w); return h; }
/* he who stands before it sees himself, small and dark and with horns */
float self_(vec3 P, vec3 R) { vec3 h = uHead - P; float l = length(h); if (uFirst < .5 || l > 7. || l < .05) return 0.; vec3 f = h / l; float k = dot(R, f); if (k < .2) return 0.; vec3 sd = normalize(cross(vec3(0., 1., 0.), f)), d = R / k * l - h; vec2 q = vec2(abs(dot(d, sd)), d.y); float w = .012 + .02 * l;
  float s = length((q - vec2(0., -.02)) / vec2(.15, .21)) - 1.; s *= .15; vec2 n = q - vec2(.09, .13); float t = clamp(n.y / .52, 0., 1.); s = min(s, max(abs(n.x - .20 * sin(t * 2.7)) - mix(.045, .008, t), max(-n.y - .02, n.y - .52)));
  s = min(s, max(q.x - mix(.17, .50, smoothstep(-.16, -.42, q.y)), q.y + .15)); return 1. - smoothstep(-w, w, s); }
`;

  /* --- the shape of every round thing. iP: where and how big. iQ: its turn (a cord: where it ends, and how far it hangs through). iK: kind, thing
     + 256 times its third light, its own number, one more measure (1 if it hangs, 2 more if there are boughs or a wall behind it; the height of a candle). iC: colour, two lights.
     iW: which part of its skin this piece is, and the row of its shape --- */
  G_.VERT = () => `
attribute vec4 iP, iQ, iK, iC, iW; uniform highp sampler2D uLut, uProf, uSpots; uniform sampler2D uKM; uniform vec4 uTop, uER, uAir; uniform float uTime; uniform vec3 uFl; uniform highp vec4 uEyL, uEyR;
varying highp vec3 vP, vEye, vO; varying vec3 vN, vB, vX, vY; varying vec4 vK, vC, vM; varying vec4 vS0, vS1, vS2;
vec3 spin_(vec4 q, vec3 v) { vec3 t = cross(q.xyz, v) * 2.; return v + q.w * t + cross(q.xyz, t); }
vec4 light_(float i, vec3 P) { if (i < .5) return vec4(0.); vec4 s = texelFetch(uSpots, ivec2(int(i - .5), 0), 0); float id = floor(s.w / 16.), k = s.w - id * 16.; if (id > .5 && texelFetch(uLut, ivec2(int(id + .5), 0), 0).x > .5) return vec4(0.); k *= uFl.y * (1. - textureLod(uKM, (s.xz - uER.xy) * uER.zw, 0.).r); return vec4(s.xyz - P, k); }
void main() {
  int kd = int(iK.x + .5); float i2 = floor(iK.y / 256. + .0001); int id = int(iK.y - i2 * 256. + .5); float seed = iK.z, aux = iK.w, u = (iW.x + iW.y * position.x) * 6.2831853, cu = cos(u), su = sin(u);
  vec4 st = texelFetch(uLut, ivec2(id, 0), 0); bool top = uTop.x > .5 && id == int(uTop.x + .5);
  vP = iP.xyz; vO = vec3(0.); vN = vec3(0., 1., 0.); vB = vec3(0., 0., 1.); vX = vec3(1., 0., 0.); vY = vec3(0., 1., 0.); vK = vec4(iK.x, 0., seed, aux); vC = iC; vM = vec4(iP.xyz, iP.w); vS0 = vS1 = vS2 = vec4(0.);
  vec3 side_ = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vEye = cameraPosition${VR.pairs ? ' - (uEyL.w > .5 ? (VR_COPY == 1 ? uEyR.z : uEyL.z) : 0.) * side_' : ''};
  if (id > 0 && !top && st.x > .5) { gl_Position = vec4(0., 0., -9., 1.); return; }
  vec3 w, n;
  if (kd == 9 || kd == 13) { /* a cord, a straw */ float t = iW.z + position.y * iW.w; vec3 d = iQ.xyz - iP.xyz; float l = length(d); d /= max(l, .0001); vec3 a = normalize(abs(d.y) > .9 ? cross(d, vec3(1., 0., 0.)) : cross(d, vec3(0., 1., 0.))), b = cross(a, d); n = a * su + b * cu; w = mix(iP.xyz, iQ.xyz, t) + n * iP.w; w.y -= iQ.w * 4. * t * (1. - t); vO = vec3(u, t * l, 0.); vY = d; vK.y = kd == 13 ? 10. : 6.; }
  else { vec3 p; float s = iP.w, rows = 0., hang = kd < 4 || kd == 5 || kd == 7 || kd == 8 || kd > 10 ? mod(floor(aux + .5), 2.) : 0.;
    if (kd == 11) { /* the ring in a cap */ float v = (iW.z + position.y) * iW.w; vec3 e = vec3(cos(v), sin(v), 0.); n = vec3(0., 0., su) - e * cu; p = vec3(0., 1.32, 0.) + e * .17 + n * .028; vK.y = 1.; }
    else { int j = int(iW.z + position.y + .5), row = int(iW.w + .5); vec4 a = texelFetch(uProf, ivec2(j, row), 0), b = texelFetch(uProf, ivec2(j + 16, row), 0); float r = a.x, y = a.y + (kd == 12 ? 0. : b.x * aux); vK.y = b.y; rows = b.x; float ct = cos(b.w), sn = sin(b.w); n = vec3(su * a.z * ct - a.w * sn, su * a.z * sn + a.w * ct, cu * a.z); /* a stocking's axis is bent, all others stand straight */
      if (kd == 6) { if (b.x > .5 || r < .029) { /* wax has run down */ float q = sin(u * 3. + seed * 20.) * .55 + sin(u * 5. + seed * 47.) * .45, dn = .25 + .6 * fract(seed * 7.7 + floor(u * 3. / 6.2831853 + .5) * .37); r *= 1. + .20 * smoothstep(.25, .8, q) * smoothstep(aux * (1. - dn), aux * (1.04 - dn), y) * step(.012, r); } else r *= 1. + .05 * step(.03, r) * cos(u * 12.); }
      else if (kd == 3 && b.y < .5) r *= 1. + .035 * cos(u * 8.) * smoothstep(-1.1, -.3, y) * smoothstep(1., .5, y); else if (kd == 8) { float z = fract(y * 2.4 + .5 * step(.5, fract(u * .95493))); r *= .86 + .26 * z; }
      p = vec3(b.z + su * r * ct, y + su * r * sn, cu * r); if (kd == 12) { p.z *= .62; n.z *= 1.5; } }
    vO = kd == 12 ? vec3(u, rows, p.y) : p; vec3 piv = vec3(0., kd == 5 ? 1.42 : kd == 12 ? .06 : 1.5, 0.), d = spin_(iQ, (p - piv) * s); n = spin_(iQ, n); vX = spin_(iQ, vec3(1., 0., 0.)); vY = spin_(iQ, vec3(0., 1., 0.)); vB = spin_(iQ, vec3(0., 0., 1.));
    /* it swings from its hook, a little in the wind, more when the thing it hangs on is struck */
    vec2 sw = hang * ((.010 + .045 * uAir.z) * vec2(sin(uTime * (1.5 + seed) + seed * 40.), cos(uTime * (1.3 + seed * .8) + seed * 23.)) + uAir.xy * .06 + vec2(st.z * 4.5, st.z * 2.)); vec3 wv = vec3(-sw.y, 0., sw.x); d += cross(wv, d); n += cross(wv, n); vB += cross(wv, vB); vX += cross(wv, vX); vY += cross(wv, vY); w = iP.xyz + spin_(iQ, piv * s) + d; vec3 c0 = spin_(iQ, -piv * s); vM.xyz = iP.xyz + spin_(iQ, piv * s) + c0 + cross(wv, c0); }
  if (top) { float a = uTop.y, c = cos(a), s = sin(a); w.xy = vec2(uTop.z + (w.x - uTop.z) * c + w.y * s, -(w.x - uTop.z) * s + w.y * c); w.y = max(w.y, .02) * uTop.w; vM.xy = vec2(uTop.z + (vM.x - uTop.z) * c + vM.y * s, -(vM.x - uTop.z) * s + vM.y * c); n.xy = vec2(n.x * c + n.y * s, -n.x * s + n.y * c); } else { float x = st.z * clamp(w.y * .8, .3, 2.2); w.x += x; vM.x += x; }
  if (kd < 6) { float b = floor(iC.w / 512.); vS0 = light_(iC.w - b * 512., vM.xyz); vS1 = light_(b, vM.xyz); vS2 = light_(i2, vM.xyz); }
  vP = w; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;

  G_.FRAG = `
varying highp vec3 vP, vEye, vO; varying vec3 vN, vB, vX, vY; varying vec4 vK, vC, vM; varying vec4 vS0, vS1, vS2;
${G_.LIGHT} ${G_.ENV}
float h1_(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  int kd = int(vK.x + .5), zone = int(vK.y + .5); float seed = vK.z; vec3 to = vEye - vP; float far = length(to); vec3 E = to / far, N = normalize(vN), C = vC.rgb, c; vec4 nv = vknAt(vP + N * .04) * lampOn_(vP);
  /* balls are true balls, and bulbs true eggs: the mesh is only a hull round them, and each ray is met with the ball itself. So they are round however few corners they have */
  float a_ = 1.; vec3 cen = vM.xyz, Ns = N; bool ball = zone == 0 && (kd == 0 || kd == 2 || kd == 4) || zone == 4 || zone == 7; if (ball) { vec3 q = (vP - cen) / vM.w, Q_ = E; float egg = zone == 7 && kd == 5 ? 1. / 1.2 - 1. : 0.; vec3 ax = normalize(vY); q += ax * dot(q, ax) * egg; Q_ = normalize(E + ax * dot(E, ax) * egg); float k = dot(q, Q_); vec3 m = q - Q_ * k; float h = dot(m, m); a_ = clamp((1. - sqrt(h)) / max(fwidth(sqrt(h)), .0005) + .5, 0., 1.); if (a_ < .06) discard; N = m + Q_ * sqrt(max(1. - h, 0.)); N = Ns = normalize(N + ax * dot(N, ax) * egg);
    if (kd == 2 && dot(N, vB) > .80) { /* a reflector: a deep round dent with rays, the ball's own skin turned inside out */ vec3 c = m - vB * 1.60; float b = dot(c, E), k2 = b * b - dot(c, c) + 1.; if (k2 > 0.) { vec3 g = m + E * (-b - sqrt(k2)); vec3 n = normalize(vB * 1.60 - g), t = g - vB * dot(g, vB); vec3 ex = normalize(cross(vB, vec3(.31, .95, .05))), ey = cross(vB, ex); float ph = atan(dot(t, ey), dot(t, ex)), l = length(t) / .6; N = normalize(n + normalize(cross(vB, t) + 1e-5) * .30 * sin(ph * 14.) * smoothstep(.12, .5, l) * smoothstep(1.05, .8, l)); } } }
  if (zone == 0) { /* glass, silvered inside */
    vec3 O = vO; if (ball) O = vec3(dot(Ns, normalize(vX)), dot(Ns, normalize(vY)), dot(Ns, normalize(vB + 1e-5))); float an = atan(O.x, O.z), sty = vM.w > .058 && kd < 4 && kd != 2 ? floor(fract(seed * 13.7) * 9.) : 9.;
    if (kd == 3) { vec3 t = normalize(cross(vec3(0., 1., 0.), N) + 1e-5); N = normalize(N + t * .20 * sin(an * 8.) * (1. - abs(N.y))); }
    float ne = clamp(dot(N, E), .02, 1.), fr = .04 + .96 * pow(1. - ne, 5.), px = length(fwidth(N)) * 2.; float lod = clamp(log2(max(px * 163., 1.)), 0., 7.);
    /* old glass is not quite even */
    if (far < 4.) { vec2 q = vec2(an * .4, O.y * .7) + seed * 9.; vec3 b = textureLod(uNoise, q, 1.).rgb - .5; N = normalize(N + b * .035); }
    vec3 R = reflect(-E, N), m = env_(vP, R, lod) * (1. - .94 * self_(vP, R)) + spots_(vP, R, px * px * .3, vS0, vS1, vS2);
    /* what is behind it: boughs, or the wall it hangs on */
    float bk = kd < 5 && vK.w > 1.5 ? smoothstep(.10, -.55, dot(R, vB)) : 0.; m = mix(m, (vec3(.006, .012, .007) + uHL * nv.w * .035) * (.5 + 1.2 * textureLod(uNoise, R.xy * .9 + seed, 1.).g), bk * .85);
    /* the far side of the inside: a second picture, upside down, dim and soft */
    vec3 N2 = normalize(Ns - 2. * dot(Ns, E) * E), R2 = reflect(-E, N2), m2 = env_(vP, R2, max(lod, 4.)) + spots_(vP, R2, .05, vS0, vS1, vS2) * .8;
    vec3 T_ = C * (.95 + .55 * ne); float age = 0.; if (far < 6. && kd < 4) { float a1 = texture2D(uNoise, vec2(an * .32, O.y * .55) + seed * 5.).g, a2 = texture2D(uNoise, vec2(an * 1.27, O.y * 2.1) + seed * 3.).b; age = smoothstep(.60, .74, a1 * .7 + a2 * .42) * smoothstep(6., 3., far); }
    c = m * T_ * mix(1., .30, age) + m2 * C * (C + .12) * mix(.30, .85, age) + m * fr * vec3(1., .97, .92) + C * (warm_(vP, N, nv) * .055 + moon_(N) * .05);
    /* painted by hand: matt colour that lies on the glass */
    float pm = 0.; vec3 pc = vec3(.62, .58, .48); if (sty < 1.5) { float d = abs(O.y); pm = smoothstep(.030, .020, abs(d - .30)) + smoothstep(.014, .006, abs(d - .37)); float cell = fract(an * 2.0690) - .5; pm = max(pm, smoothstep(.085, .068, length(vec2(cell * .483, O.y)))); }
    else if (sty < 2.5) { pc = vec3(.60, .36, .09); float z = abs(fract(an * 1.5915) - .5) * .5; pm = smoothstep(.034, .022, abs(abs(O.y) - z)) * step(abs(O.y), .30); pm = max(pm, smoothstep(.030, .020, abs(abs(O.y) - .36))); }
    else if (sty < 4.5) { /* sugared: frost that somebody blew on while the varnish was wet */ float n1 = texture2D(uNoise, vec2(an * .35, O.y * .8) + seed).g, n2 = texture2D(uNoise, vec2(an * 2.9, O.y * 6.1)).b, e = sty < 3.5 ? O.y - .22 : -abs(O.y + .1) + .26; pm = smoothstep(-.03, .10, e + (n1 - .5) * .55) * smoothstep(1.02, .90, O.y) * (.72 + .5 * n2); pc = vec3(.58, .64, .74); if (far < 5.) { vec3 g = floor(O * 46.); float s = h1_(g); vec3 gn = normalize(N * .9 + (vec3(h1_(g + 7.), h1_(g + 13.), h1_(g + 29.)) - .5) * 1.7); float gl = pow(max(dot(reflect(-E, gn), normalize(vS0.xyz + 1e-4)), 0.), 60.) * step(.55, s); c += pm * gl * vec3(1.6, 1.05, .55) * min(vS0.w, 1.5) / (1. + .2 * dot(vS0.xyz, vS0.xyz)) * smoothstep(5., 3., far); } }
    else if (sty < 5.5) { /* a wreath of small stars */ vec2 q = vec2((fract(an * 1.2732) - .5) * .785, O.y); float a = atan(q.y, q.x), l = length(q); pm = smoothstep(.016, .0, l - .13 * (.48 + .52 * pow(abs(cos(a * 2.5 + .785)), 2.))); pc = vec3(.62, .50, .26); }
    if (pm > .002) { vec3 L_ = warm_(vP, N, nv) + moon_(N); pm = min(pm, 1.); c = mix(c, pc * L_ * (.85 + .3 * texture2D(uNoise, vec2(an, O.y * 2.) * 1.7).b) + m * fr * .5, pm * .92 * (1. - age * .8)); } }
  else if (zone == 1) { /* tin: pressed, crimped, gone dull */ float an = atan(vO.x, vO.z); vec3 t = normalize(cross(vec3(0., 1., .001), N) + 1e-5); N = normalize(N + t * .42 * sin(an * 12.) * (1. - abs(N.y))); float a = texture2D(uNoise, vec2(an * .8, vO.y * 2.) + seed).g; vec3 R = reflect(-E, N), tin = kd == 6 ? vec3(.50, .48, .44) : vec3(.62, .47, .24); tin *= .55 + .75 * a; c = tin * (env_(vP, R, 4.) + spots_(vP, R, .03, vS0, vS1, vS2) * .55) * 1.1 + tin * (warm_(vP, N, nv) * .32 + moon_(N) * .3); if (kd == 6) c += tin * vec3(1., .52, .18) * .30 * exp(-max(vK.w - vO.y, 0.) * 5.) * max(N.y * .6 + .4, 0.); }
  else if (zone == 2) { /* wax: the flame shines into its upper end */ float dn = max(vK.w - vO.y, 0.), a = texture2D(uNoise, vec2(vO.x * 9. + vO.z * 5., vO.y * 7.) + seed).g, fl = .90 + .10 * sin(uTime * 9. + seed * 50.) * sin(uTime * 5.3 + seed * 20.); vec3 W = C * (.82 + .36 * a), L_ = warm_(vP, normalize(N + E * .35), nv) + moon_(N); float ne = max(dot(N, E), 0.); L_ = mix(L_, vec3(dot(L_, vec3(.34, .5, .16))), .38); c = W * L_ * .80 + W * vec3(1., .55, .20) * fl * (2.1 * exp(-dn * 40.) + .60 * exp(-dn * 10.)) * (.55 + .45 * ne); vec3 R = reflect(-E, N); c += env_(vP, R, 5.) * (.03 + .4 * pow(1. - ne, 4.)) + smoothstep(.006, .0, dn) * vec3(.30, .15, .05) * step(.6, N.y); }
  else if (zone == 3) { float tip = smoothstep(.002, .011, vO.y - vK.w); c = vec3(.010, .008, .007) + vec3(1.1, .22, .03) * tip * .8; }
  else if (zone == 7) { /* a bulb: coloured glass round a glowing thread. The glow stands still while the glass moves past it */
    vec3 H = vM.xyz - vec3(0., .20 * vM.w, 0.), q = vP - H; q -= E * dot(q, E); float h = length(q * vec3(1., .72, 1.)) / vM.w, ne = max(dot(N, E), 0.), tw = 1.; if (kd == 10) { vec2 g = floor(vM.xz * 600. + .5); float ph = fract(sin(dot(g, vec2(.129898, .78233))) * 43758.5453), s = .5 + .5 * sin(uTime * (1.1 + ph * 2.2) + ph * 60.); tw = .55 + .75 * s * s; }
    float wire = 0.; if (kd == 5 && far < 6.) { vec3 sd = normalize(cross(vec3(0., 1., 0.), E)); vec2 f = vec2(dot(q, sd), q.y) / vM.w; float y = clamp((f.y + .42) / .84, 0., 1.), x = .16 * sin(y * 18.8 + seed * 6.) * (1. - .4 * y); wire = smoothstep(.07, .02, length(vec2(f.x - x, f.y - (y * .84 - .42)))); }
    vec3 hue = mix(C, vec3(1., .72, .40), .12), core = mix(hue, vec3(1., .86, .62), .72); c = hue * (.16 + 1.15 * exp(-h * h * 3.2)) * tw + core * (1.7 * exp(-h * h * 34.) + 1.6 * wire) * tw; c *= .62 + .38 * ne; vec3 R = reflect(-E, N); c += (env_(vP, R, 2.5) + spots_(vP, R, .01, vS0, vS1, vS2) * .7) * (.05 + .7 * pow(1. - ne, 4.)); }
  else if (zone == 8) { float an = atan(vO.x, vO.z); vec3 R = reflect(-E, normalize(N + vec3(0., .5 * sin(vO.y * 60.), 0.))); c = vec3(.030, .024, .020) * (warm_(vP, N, nv) + moon_(N)) + env_(vP, R, 5.) * .10; }
  else if (zone == 4) { /* a berry */ float ne = max(dot(N, E), 0.); vec3 R = reflect(-E, N); C *= 1. - .92 * smoothstep(-.88, -.95, dot(N, normalize(vY))); c = C * (warm_(vP, normalize(N + E * .3), nv) + moon_(N)) + (env_(vP, R, 3.5) * .8 + uHL * vknShine(nv, N, E, 60.) * .5) * (.05 + .8 * pow(1. - ne, 5.)); }
  else if (zone == 5) { /* a cone: scale over scale */ float u = atan(vO.x, vO.z) * .95493, y = vO.y * 2.4, k = fract(y + .5 * step(.5, fract(u))), e = abs(fract(u * 2.) - .5) * 2.; C *= mix(.35, 1.5, k) * (1. - .45 * smoothstep(.75, 1., e)) * (.7 + .6 * texture2D(uNoise, vec2(u * .7, y * .4) + seed).g); c = C * (warm_(vP, N, nv) + moon_(N)); }
  else if (zone == 10) { /* straw: split and pressed flat, it shines along its length */ vec3 A = normalize(vY), Lv = nv.xyz / max(length(nv.xyz), .001), Hv = normalize(Lv + E); float th = dot(A, Hv), g = texture2D(uNoise, vec2(vO.x * .9 + seed, vO.y * .8)).b; C *= .62 + .75 * g; c = C * (warm_(vP, normalize(N + E * .3), nv) + moon_(N)) + (C + .04) * uHL * length(nv.xyz) * pow(max(1. - th * th, 0.), 30.) * .8; }
  else if (zone == 9) { /* knitted: stitch beside stitch, each a small V; heel, toe and cuff in the other colour, and between them a pattern that somebody counted. vO.y: how many rows from the toe */
    float fu = vO.x * 3.8197, V_ = abs(fract(fu) - .5), fv = vO.y + V_ * .9, ri = floor(fv), ci = floor(fu), k = fract(fv), hi = smoothstep(.0, .35, k) * smoothstep(1., .6, k) * smoothstep(.5, .30, V_), near_ = smoothstep(3.6, 1.2, far), t = vO.y; vec3 other = mix(vec3(.60, .54, .42), vec3(.26, .016, .014), step(.72, seed)); float q = abs(mod(ci, 6.) - 3.), rr = mod(ri, 13.), on = 0.;
    if (rr < 1. || (rr > 8. && rr < 10.)) on = 1.; else if (rr > 1. && rr < 8.) on = step(abs(q - abs(rr - 4.5)), .8); if (t < 8. || t > 47.) on = 1.; if (t > 17. && t < 25. && abs(vO.x - 4.7) < 1.35) on = 1.; if (t > 47.) hi = .45 + .55 * abs(sin(fu * 3.1416)); C = mix(C, other, on);
    C *= mix(.78, .46 + .76 * hi, near_) * (.86 + .28 * texture2D(uNoise, vec2(fu * .31, fv * .27) + seed).b) * (t > 54.5 ? .25 : 1.); float ne = max(dot(N, E), 0.); c = C * (warm_(vP, normalize(N + E * .25), nv) + moon_(N)) + C * pow(1. - ne, 2.5) * (uHL * nv.w * .30 + uMoonC * .12); }
  else { float t = sin(vO.y * 700. + vO.x * 2.); C *= .8 + .25 * t * smoothstep(2.5, .8, far); c = C * (warm_(vP, N, nv) + moon_(N)); }
  gl_FragColor = vec4(mist_(max(c, 0.), vP, nv, far), a_); }`;

  G_.mat = u => { const m = new T.ShaderMaterial({ side: T.FrontSide, alphaToCoverage: true, uniforms: { ...Stage.u, ...X.u, uEyL: VR.u.vrEyeL, uEyR: VR.u.vrEyeR, uLampP: VR.u.vrLamp, uLampK: VR.u.vrLampC, uHead: VR.u.vrHead, uFirst: { value: 0 }, ...u }, vertexShader: G_.VERT(), fragmentShader: G_.FRAG }); m.name = 'finery'; m.userData.vr = { grow: false }; return m; };
}
