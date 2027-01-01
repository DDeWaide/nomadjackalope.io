/* ---------- How things look: one shader for what stands still (its light is baked), one for what moves, a few for air and water ---------- */
const U = { tSkin: { value: null }, t0: { value: null }, t1: { value: null }, tMural: { value: null }, tBone: { value: null }, uT: { value: 0 }, uH: { value: new V3(1, 1, 1) }, uEye: { value: new V3() }, uDeep: { value: 0 } };
const SKIN = 'const float SC[17] = float[17](2.2, 4., 3.4, 2.6, 5., 2.4, .9, 9., .9, 1.25, 1., .9, 1., 1.1, .9, 1.6, 1.); const float BU[17] = float[17](.5, .8, .9, .9, .5, .8, .9, .7, .7, .9, .9, .6, 1., .6, .8, .9, 0.);';
const FRAG = `precision highp float; precision highp int; precision highp sampler2DArray; uniform sampler2DArray tSkin; uniform vec3 uEye; out vec4 o;
vec3 tone(vec3 c){ c = max(c, 0.) * 1.08; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(.4545)); }
/* the lean of the surface, from its picture */
vec3 lean(vec3 N, vec3 P, vec2 t, vec2 b, float k){ vec3 a = dFdx(P), c = dFdy(P); vec2 e = dFdx(t), f = dFdy(t); vec3 T = a * f.y - c * e.y, B = c * e.x - a * f.x; float d = e.x * f.y - e.y * f.x, m = max(dot(T, T), dot(B, B)); return m > 1e-24 ? normalize(N + (T * b.x + B * b.y) * inversesqrt(m) * (d < 0. ? -k : k)) : N; }
`;
const WALL_V = `precision highp float; precision highp int; in vec3 position; in vec3 aN; in float aM; in vec3 aC; in float aG; in vec2 aU; in vec2 aL; in vec4 aE; uniform mat4 projectionMatrix, viewMatrix; uniform float uS; out vec3 vP, vN, vC; out vec2 vT, vL, vE; flat out float vM; flat out float vB; ${SKIN}
#ifdef MIRROR
uniform vec4 uMirror; uniform vec3 uMP, uMX; uniform vec2 uMS; uniform vec3 uEye; out vec3 vW;
#endif
void main(){ vec3 p = position * uS; int m = int(aM + .5); vP = p; vN = aN; vC = pow(aC, vec3(2.2)); vL = aL; vE = vec2(aE.x, aG); vM = aM; vB = BU[m]; vT = m == 16 ? aU / 32767. : aU / 1024. * SC[m];
#ifdef MIRROR
vW = p - 2. * (dot(p, uMirror.xyz) - uMirror.w) * uMirror.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); vec3 r = vW - uEye; float b = dot(r, uMirror.xyz); vec4 g = projectionMatrix * viewMatrix * vec4(uEye + r * ((uMirror.w - dot(uEye, uMirror.xyz)) / (abs(b) < 1e-5 ? -1e-5 : b)), 1.); gl_Position.z = g.z / g.w * gl_Position.w - .02 * (gl_Position.w - gl_Position.z); return;
#endif
gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const WALL_F = `${FRAG}${SHADE_F} in vec3 vP, vN, vC; in vec2 vT, vL, vE; flat in float vM; flat in float vB; uniform sampler2D t0, t1, tMural; uniform vec3 uH, uK, uKP, uDP, uDC, uD2P, uD2C; uniform vec4 uB[4];
#ifdef MIRROR
uniform vec4 uMirror; uniform vec3 uMP, uMX; uniform vec2 uMS; in vec3 vW;
#endif
void main(){
#ifdef MIRROR
vec3 r = vW - uEye; float a = uMirror.w - dot(uEye, uMirror.xyz), b = dot(r, uMirror.xyz); vec3 q = uEye + r * (a / (b < 0. ? min(b, -1e-5) : 1e5)) - uMP; if (abs(dot(q, uMX)) > uMS.x || q.y < -uMS.y || q.y > uMS.y + .15 * cos(dot(q, uMX) / uMS.x * 1.5708)) discard; if (dot(vP, uMirror.xyz) - uMirror.w < .02) discard;
#endif
vec3 N = normalize(vN); vec3 V = normalize(uEye - vP); float gl = vE.y;
#ifdef MIRROR
V = normalize(uEye - 2. * (dot(uEye, uMirror.xyz) - uMirror.w) * uMirror.xyz - vP);
#endif

#ifdef MURAL
vec3 al = texture(tMural, vT).rgb; al = al * al * 1.15; vec3 M = N;
#else
vec3 s = texture(tSkin, vec3(vT, vM)).rgb; vec3 al = vC * s.b * 2.; vec3 M = lean(N, vP, vT, s.xy * 2. - 1., vB);
#endif
vec3 a0 = texture(t0, vL).rgb, a1 = texture(t1, vL).rgb; vec3 l0 = a0 * a0 * 3.2 * uH, l1 = a1 * a1 * 6. * uK; vec3 K = normalize(uKP - vP); float re = clamp(1. + .95 * dot(M - N, K), .3, 1.8); float sh = 1.;
if (N.y > .4) for (int i = 0; i < 4; i++) { vec2 w = (vP.xz - uB[i].xy) * uB[i].z; sh *= 1. - uB[i].w * exp(-dot(w, w) * 1.7); }
if (uSh > .004) { float c_ = mix(.22, 1., shaded(vP, N, .0060, .02)); l1 *= mix(1., c_, smoothstep(0., .15, dot(N, K))); }
vec3 L = l0 * clamp(1. + .6 * (M.y - N.y), .5, 1.4) * (.45 + .55 * sh) + l1 * re * sh; vec3 d = uDP - vP; float q2 = dot(d, d); L += uDC * max(dot(M, d) * inversesqrt(q2) * .85 + .15, 0.) / (q2 + .05); d = uD2P - vP; q2 = dot(d, d); L += uD2C * max(dot(M, d) * inversesqrt(q2) * .85 + .15, 0.) / (q2 + .05);
vec3 c = al * L; 
#ifdef LITE
if (gl > .3) { vec3 S = normalize(mix(N, M, .3)); float e = exp2(2. + gl * 5.); vec3 H = normalize(normalize(mix(vec3(0., 2.1, 0.), uKP, step(108., dot(vP.xz, vP.xz))) - vP) + V); c += (l0 + l1 * sh) * pow(max(dot(S, H), 0.), e) * gl * gl * 1.3; }
#else
if (gl > .12) { vec3 S = normalize(mix(N, M, .35)), sx = dFdx(S), sy = dFdy(S); float e0 = exp2(3. + gl * 6.5), e = 2. / min(1., 2. / (e0 + 2.) + min(.25, 1.6 * (dot(sx, sx) + dot(sy, sy)))) - 1.9, g2 = gl * gl * (e + 2.) / (e0 + 2.); vec3 H = normalize(K + V); c += l1 * sh * pow(max(dot(S, H), 0.), e) * g2 * 2.6; H = normalize(normalize(vec3(0., 2.1, 0.) - vP) + V); c += l0 * pow(max(dot(S, H), 0.), e) * g2 * 2.2; float f = pow(1. - max(dot(S, V), 0.), 4.); c += (l0 + l1 * .5) * f * gl * gl * .55; }
#endif
#ifndef MURAL
c += vC * vE.x * 2.6 * (vP.x * vP.x + vP.z * vP.z > 108. ? min(uK, vec3(1.4)) : uH);
#endif

#ifdef MIRROR
c *= vec3(.80, .86, .82);
#endif
o = vec4(tone(c), 1.); }`;
/* what moves: up to 80 bones in a picture, six kinds of light round it, one lamp, one light of its own */
const BEAST_V = `precision highp float; precision highp int; precision highp sampler2D; in vec3 position; in float aA; in vec3 aN; in float aG; in vec3 aC; in float aL; in uvec4 aB; in vec4 aW; in vec2 aU; in vec4 aX; uniform mat4 projectionMatrix, viewMatrix, uM; uniform float uS, uT, uSway, uRow, uWind; uniform sampler2D tBone; out vec3 vP, vN, vC; out vec2 vT; out vec4 vA; flat out float vM; flat out float vB; ${SKIN}
#ifdef MIRROR
uniform vec4 uMirror; uniform vec3 uEye; out vec3 vW;
#endif
#ifdef CAST
uniform mat4 uSP;
#endif
mat4 bone(uint b){ int x = int(b) * 3, y = int(uRow); return transpose(mat4(texelFetch(tBone, ivec2(x, y), 0), texelFetch(tBone, ivec2(x + 1, y), 0), texelFetch(tBone, ivec2(x + 2, y), 0), vec4(0., 0., 0., 1.))); }
void main(){ vec3 p = position * uS; float w = aX.y / 255. * uSway, h = aX.z / 255. * 6.283; p += w * vec3(sin(uT * 1.9 + h + p.y * 5.) + uWind * .6, .45 * sin(uT * 1.37 + h * 1.7), cos(uT * 1.63 + h * 1.3 + p.y * 4.));
mat4 B = bone(aB.x) * aW.x; if (aW.y > .003) B += bone(aB.y) * aW.y; if (aW.z > .003) B += bone(aB.z) * aW.z; if (aW.w > .003) B += bone(aB.w) * aW.w; vec4 q = uM * vec4((B * vec4(p, 1.)).xyz, 1.); vP = q.xyz; vN = mat3(uM) * (mat3(B) * aN); int m = int(aX.x + .5); vM = aX.x; vB = BU[m]; vT = aU / 4096. * SC[m]; vC = pow(aC, vec3(2.2)); vA = vec4(aA, aG, aL, p.y);
#ifdef MIRROR
vW = q.xyz - 2. * (dot(q.xyz, uMirror.xyz) - uMirror.w) * uMirror.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); vec3 r = vW - uEye; float b = dot(r, uMirror.xyz); vec4 g = projectionMatrix * viewMatrix * vec4(uEye + r * ((uMirror.w - dot(uEye, uMirror.xyz)) / (abs(b) < 1e-5 ? -1e-5 : b)), 1.); gl_Position.z = g.z / g.w * gl_Position.w - .02 * (gl_Position.w - gl_Position.z); return;
#endif
#ifdef CAST
gl_Position = uSP * q; return;
#endif
gl_Position = projectionMatrix * viewMatrix * q; }`;
const BEAST_F = `${FRAG} in vec3 vP, vN, vC; in vec2 vT; in vec4 vA; flat in float vM; flat in float vB; uniform vec3 uAm[6]; uniform vec3 uKP, uKC, uKD, uDP, uDC, uTint, uRim; uniform vec2 uKN; uniform float uGlow, uStone, uFade, uT; uniform vec4 uClip;
#ifdef MIRROR
uniform vec4 uMirror; uniform vec3 uMP, uMX; uniform vec2 uMS; in vec3 vW;
#endif
void main(){
#ifdef MIRROR
vec3 r = vW - uEye; float a = uMirror.w - dot(uEye, uMirror.xyz), b = dot(r, uMirror.xyz); vec3 q = uEye + r * (a / (b < 0. ? min(b, -1e-5) : 1e5)) - uMP; if (abs(dot(q, uMX)) > uMS.x || q.y < -uMS.y || q.y > uMS.y + .15 * cos(dot(q, uMX) / uMS.x * 1.5708)) discard;
#endif
#ifdef CUT
if (dot(vP, uClip.xyz) < uClip.w) discard; if (uFade > 0.) { vec3 g = fract(floor(vP * 46.) * .1031); g += dot(g, g.yzx + 33.33); if (fract((g.x + g.y) * g.z) < uFade) discard; }
#endif
#ifdef MIRROR
vec3 N = normalize(vN) * (gl_FrontFacing ? -1. : 1.); vec3 V = normalize(uEye - 2. * (dot(uEye, uMirror.xyz) - uMirror.w) * uMirror.xyz - vP);
#else
vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.); vec3 V = normalize(uEye - vP);
#endif
 vec3 s = texture(tSkin, vec3(vT, vM)).rgb; vec3 al = vC * s.b * 2. * uTint; float gl = vA.y, k = vB; vec2 be = s.xy * 2. - 1.;
if (uStone > 0.) { vec3 g = texture(tSkin, vec3(vT * .7, 6.)).rgb; float t = smoothstep(uStone * 1.5 - .5, uStone * 1.5 - .3, .5 - g.b * .5 + .25); t = 1. - t; al = mix(al, vec3(.30, .30, .275) * (.55 + dot(vC, vec3(.5)) * .6) * g.b * 2., t); gl = mix(gl, .06, t); be = mix(be, g.xy * 2. - 1., t); k = mix(k, .9, t); }
vec3 M = lean(N, vP, vT, be, k); vec3 w = M * M; vec3 am = (M.x > 0. ? uAm[0] : uAm[1]) * w.x + (M.y > 0. ? uAm[2] : uAm[3]) * w.y + (M.z > 0. ? uAm[4] : uAm[5]) * w.z; float ao = vA.x; vec3 d = uKP - vP; float q2 = dot(d, d); vec3 K = d * inversesqrt(q2); float sp = uKN.x < -1.5 ? 1. : smoothstep(uKN.x, uKN.y, -dot(K, uKD)); vec3 kc = uKC * sp / (q2 + .02); float nl = dot(M, K);
vec3 L = am * (ao * .92 + .08) + kc * max((nl + .18) / 1.18, 0.) * (.35 + .65 * ao); d = uDP - vP; q2 = dot(d, d); vec3 D = d * inversesqrt(q2), dc = uDC / (q2 + .05); L += dc * max((dot(M, D) + .25) / 1.25, 0.) * (.4 + .6 * ao); float nv = max(dot(M, V), 0.), fr = pow(1. - nv, 3.2);
vec3 c = al * L;
#ifdef LITE
float e = exp2(2. + gl * 5.), g2 = gl * gl + .01, gn = g2 * .7;
#else
vec3 sx = dFdx(M), sy = dFdy(M); float e0 = exp2(2.5 + gl * 6.5), e = 2. / min(1., 2. / (e0 + 2.) + min(.25, 1.6 * (dot(sx, sx) + dot(sy, sy)))) - 1.9, g2 = gl * gl + .01, gn = g2 * (e + 2.) / (e0 + 2.);
#endif
 vec3 H = normalize(K + V); vec3 sc = vM == 5. ? mix(vec3(1.), al * 2.6 + .1, .85) : vec3(1.); c += sc * (kc * pow(max(dot(M, H), 0.), e) * step(0., nl) * gn * (vM == 5. ? 5. : 2.2) * ao); 
#ifndef LITE
H = normalize(D + V); c += sc * dc * pow(max(dot(M, H), 0.), e) * gn * 1.6 * ao;
#endif
 c += sc * (am + uRim) * fr * (g2 * 1.1 + .10) * ao; if (vM == 5.) c += sc * mix(uAm[3], uAm[2], M.y * .5 + .5) * .9 * g2 * ao; c += uRim * al * fr * 1.5;
c += vC * vA.z * uGlow * 3.2 * (1. - clamp(uStone * 1.6, 0., 1.));
#ifdef MIRROR
c *= vec3(.80, .86, .82);
#endif
o = vec4(tone(c), 1.); }`;
/* air: soft points, streaks. Colour is laid over what is behind (a = 1) or only adds light (a = 0) */
const PUFF_V = `precision highp float; in vec3 position; in vec4 aP, aC, aS; uniform mat4 projectionMatrix, viewMatrix; out vec2 vQ; out vec4 vC; flat out float vK; void main(){ vec4 v = viewMatrix * vec4(aP.xyz, 1.); float c = cos(aS.x), s = sin(aS.x); vec2 q = position.xy; vQ = q; v.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y) * aP.w * vec2(1., aS.y); vC = aC; vK = aS.z; gl_Position = projectionMatrix * v; }`;
const PUFF_F = `precision highp float; in vec2 vQ; in vec4 vC; flat in float vK; out vec4 o; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main(){ float r = dot(vQ, vQ); if (r > 1.) discard; float a; int k = int(vK + .5); if (k == 1) a = pow(1. - r, 3.) + .6 * smoothstep(.10, .0, r); else if (k == 2) { a = 1. - r; a = a * a * clamp(n(vQ * 2.3 + vC.a * 7.) * 1.7 - .25, 0., 1.) * 1.4; } else if (k == 3) a = 1. - smoothstep(.55, 1., r); else a = (1. - r) * (1. - r); vec4 c = vC; o = vec4(pow(c.rgb, vec3(.6)) * a * min(1., abs(c.a)), c.a > 0. ? a * c.a : 0.); }`;
const LINE_V = `precision highp float; in vec3 position; in vec4 aP, aQ, aC; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uEye; out vec2 vQ; out vec4 vC; void main(){ vec3 a = aP.xyz, b = aQ.xyz, p = mix(a, b, position.y), d = normalize(b - a), s = normalize(cross(d, uEye - p)); p += s * position.x * mix(aP.w, aQ.w, position.y); vQ = position.xy; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const LINE_F = `precision highp float; in vec2 vQ; in vec4 vC; out vec4 o; void main(){ float a = 1. - vQ.x * vQ.x; a *= a; o = vec4(pow(vC.rgb, vec3(.6)) * a, vC.a > 0. ? a * vC.a : 0.); }`;
/* water, flat or standing: two sheets of ripples, the lamp in it, the painted wall in it */
const WATER_V = `precision highp float; in vec3 position; in vec3 normal; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vP, vN; out vec2 vU; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * p; }`;
const WATER_F = `${FRAG} in vec3 vP, vN; in vec2 vU; uniform float uT, uA; uniform vec3 uCol, uDeepC, uKP, uKC, uSkyC, uDP, uDC; uniform vec4 uRing; void main(){ vec3 N = normalize(vN), V = normalize(uEye - vP); vec3 X = abs(N.y) > .5 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N)), Y = cross(N, X); vec2 q = vec2(dot(vP, X), dot(vP, Y)); vec2 b = texture(tSkin, vec3(q * .55 + vec2(uT * .031, uT * .022), 14.)).xy + texture(tSkin, vec3(q * .83 - vec2(uT * .027, -uT * .034), 5.)).xy - 1.; float rr = length(vP - uRing.xyz) - uRing.w; b += normalize(q + 1e-3) * exp(-rr * rr * 60.) * .9 * step(.01, uRing.w) * exp(-uRing.w * .8); vec3 M = normalize(N + (X * b.x + Y * b.y) * .55); float nv = max(dot(M, V), 0.), f = .04 + .96 * pow(1. - nv, 4.); vec3 K = normalize(uKP - vP), H = normalize(K + V); float dk = dot(uKP - vP, uKP - vP); vec3 kc = uKC / (dk + .3); vec3 c = mix(uDeepC, uCol, .35 + .65 * nv) * (.25 + kc * .8) + uSkyC * f * .9 + kc * pow(max(dot(M, H), 0.), 260.) * 7.; vec3 d = uDP - vP; float q2 = dot(d, d); c += uDC / (q2 + .1) * (pow(max(dot(M, normalize(normalize(d) + V)), 0.), 90.) * 2. + .06); float a = clamp(uA + f, 0., 1.); o = vec4(tone(c) * a, a); }`;
const BEAM_V = `precision highp float; in vec3 position; in vec3 normal; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vP, vN; out float vY; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); vY = position.z; gl_Position = projectionMatrix * viewMatrix * p; }`;
const BEAM_F = `precision highp float; in vec3 vP, vN; in float vY; uniform vec3 uEye, uCol; uniform float uT; out vec4 o; void main(){ float f = abs(dot(normalize(vN), normalize(uEye - vP))); float a = f * f * f * pow(1. - vY, 1.4) * (.85 + .15 * sin(vP.x * 9. + vP.y * 7. + uT * 1.3)); a *= smoothstep(.05, .7, length(uEye - vP)); o = vec4(uCol * a, 0.); }`;
/* the old television: snow, and somebody walking */
const TV_F = `precision highp float; in vec2 vU; in vec3 vP; uniform float uT, uWho, uOn; uniform vec3 uEye; out vec4 o; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float sg(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
void main(){ vec2 u = vU * 2. - 1.; u *= 1. + .06 * dot(u, u); if (abs(u.x) > 1. || abs(u.y) > 1.) { o = vec4(0., 0., 0., 1.); return; } float t = floor(uT * 18.); float g = h(floor(vU * vec2(150., 110.)) + t * .37); u.x += (h(vec2(floor(vU.y * 60.), t)) - .5) * .02; float c = .16 + .10 * u.y * u.y; float gr = smoothstep(-.42, -.46, u.y); c = mix(c, .24 + .05 * h(floor(u * 40.)), gr); c += .10 * smoothstep(.02, .0, abs(u.y + .30)) * step(.1, fract(u.x * 5.)); float x = uWho > 1.5 ? 0. : mod(uT * .22, 2.6) - 1.3, p = uWho > 1.5 ? 0. : uT * 3.4; vec2 q = u - vec2(x, -.62); float a = sin(p) * .15, b = -a, s = sg(q, vec2(0., .78), vec2(a * .7 + .02, .42), .055); s = min(s, sg(q, vec2(a * .7 + .02, .42), vec2(a, max(0., cos(p) * .06)), .06)); s = min(s, sg(q, vec2(0., .78), vec2(b * .7 + .02, .42), .055)); s = min(s, sg(q, vec2(b * .7 + .02, .42), vec2(b, max(0., -cos(p) * .06)), .06)); s = min(s, length((q - vec2(.01, .95)) * vec2(1., .85)) - .075); s = min(s, sg(q, vec2(0., .80), vec2(0., .88), .03)); c = mix(c, .95, smoothstep(.02, -.01, s) * step(.5, uWho)); c = mix(c, g, uWho < .5 ? .9 : .22); c *= .82 + .18 * sin(vU.y * 660.); c *= 1. - .35 * dot(u, u) * .5; c += .05 * smoothstep(.06, .0, abs(fract(vU.y + uT * .13) - .5)); vec3 r = vec3(.86, .95, 1.06) * c * uOn; float f = pow(1. - abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), normalize(uEye - vP))), 3.); o = vec4(pow(clamp(r * 1.25 + f * .08, 0., 1.), vec3(.75)), 1.); }`;
const MAT_ = (v, f, un, o = {}) => new THREE.RawShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: un }, o, { defines: Object.assign(CZ.tier && CZ.tier.id === 'two' ? { LITE: 1 } : {}, o.defines) }));
CZ.air = (o = {}) => Object.assign({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, side: THREE.DoubleSide }, o);
