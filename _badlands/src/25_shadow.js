/* ---------- Shadows. Three kinds, one after another: a hill's (over the whole map, long and soft at its far end), a cloud's, and that of
   everything that stands on the ground, from a blade of grass by your nose to a juniper most of a kilometre off ---------- */
GLSL.shade = `
precision highp sampler2DShadow; uniform highp sampler2D tHill; uniform sampler2D tVeil; uniform vec4 uVeil; uniform highp sampler2DShadow tCast; uniform mat4 uCastM[4]; uniform vec4 uCastT; uniform float uCastOn;
/* tHill: how high the shadow of the land stands over each spot, and how far off the hill is that throws it */
uniform vec4 uLocal;     /* when a light stands over the land instead of the sun: where (x, z), its reach squared, and whether */
float hillLit(vec3 P){ if (uLocal.w > .5){ vec2 q = P.xz - uLocal.xy; float f = uLocal.z / (uLocal.z + dot(q, q)); return f * f; } vec2 s = textureLod(tHill, (P.xz + HALF) / (2. * HALF), 0.).rg; float w = .30 + .0085 * s.g; return mix(1., smoothstep(-w, w, P.y - s.r + .1), edgeIn(P.xz)); }
float veilLit(vec3 P){ if (uLocal.w > .5) return 1.; vec2 q = (P.xz - uSun.xz / max(uSun.y, .14) * (P.y - 120.) - uVeil.xy) * uVeil.z + .5; return mix(1., textureLod(tVeil, q, 0.).r, uVeil.w); }
float castTap(int k, vec3 q, vec2 o){ vec2 u = (clamp(q.xy + o, -.994, .994) * .5 + .5) * .5 + vec2(float(k & 1), float(k >> 1)) * .5; return textureGrad(tCast, vec3(u, q.z), vec2(0.), vec2(0.)); }     /* with the slopes given as nothing: Direct3D allows this one everywhere, a plain look-up only in pixels */
float castIn(int k, vec3 P, vec3 n){ vec3 q = (uCastM[k] * vec4(P + n * uCastT[k] * 1.6, 1.)).xyz; const float t = 4. / CASTPX * 1.15; q.z -= .00006; return (castTap(k, q, vec2(0.)) * 2. + castTap(k, q, vec2(t, t * .4)) + castTap(k, q, vec2(-t * .4, t)) + castTap(k, q, vec2(-t, -t * .4)) + castTap(k, q, vec2(t * .4, -t))) / 6.; }
float castFar(int k, vec3 P){ vec3 q = (uCastM[k] * vec4(P, 1.)).xyz; return q.z < 1. ? max(abs(q.x), abs(q.y)) : 9.; }
float castLit(vec3 P, vec3 n){ float a = 1.; if (uCastOn > .5){ int k = 4; float m = 9.; for (int i = 3; i >= 0; i--){ float f = castFar(i, P); if (f < .97){ k = i; m = f; } } if (k < 4){ a = castIn(k, P, n); if (k == 3) a = mix(a, 1., smoothstep(.80, .97, m)); else if (m > .86) a = mix(a, castIn(k + 1, P, n), (m - .86) / .11); } } return a; }
float sunLit(vec3 P, vec3 n){ float a = hillLit(P); if (a > .003) a *= veilLit(P) * castLit(P, n); return a; }
/* the same with a single look, for the many corners of the grass */
float castOne(vec3 P){ if (uCastOn > .5) for (int k = 0; k < 4; k++) if (castFar(k, P) < .95){ vec3 q = (uCastM[k] * vec4(P + vec3(0., uCastT[k] * 1.6, 0.), 1.)).xyz; q.z -= .00006; return castTap(k, q, vec2(0.)); } return 1.; }
/* and with two, for leaves: they are so many, one behind the other, that nobody could tell */
float castTwo(vec3 P, vec3 n){ if (uCastOn > .5) for (int k = 0; k < 4; k++) if (castFar(k, P) < .95){ vec3 q = (uCastM[k] * vec4(P + n * uCastT[k] * 1.6, 1.)).xyz; const float t = 4. / CASTPX * .75; q.z -= .00006; return (castTap(k, q, vec2(t, t * .5)) + castTap(k, q, vec2(-t, -t * .5))) * .5; } return 1.; }
float sunOne(vec3 P){ float a = hillLit(P); if (a > .003) a *= veilLit(P) * castOne(P); return a; }`;
/* a headset writes the hills' shadows in half the room; so that they stay exact to 6 cm they are counted from the middle of the land's height */
if (SOLO) GLSL.shade = GLSL.shade.replace('P.y - s.r + .1', 'P.y - 128. - s.r + .1');
if (SOLO) GLSL.shade = GLSL.shade.replace('float castLit(vec3 P, vec3 n){', 'float castTwo(vec3 P, vec3 n); float castLit(vec3 P, vec3 n){ return castTwo(P, n); } float castLong(vec3 P, vec3 n){');
/* light on a surface: the sun or the moon, and the shade's own light. open: how much of the sky the spot can see */
uni('uLocal', new THREE.Vector4()); uni('uVisit', 0); uni('uGlowP', new THREE.Vector4(0, 0, 0, 1)); uni('uGlowC', new V3()); uni('uBeam', new THREE.Vector4(0, 0, 1, 0)); uni('uBeamC', new V3()); uni('uOrbs', [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, .01))); uni('uOrbC', [0, 1, 2, 3].map(() => new V3())); uni('uSong', new THREE.Vector4()); uni('uPress', new THREE.Vector4(0, 0, 1, 0)); uni('uWash', new THREE.Vector4()); uni('uLift', new THREE.Vector4(0, 0, 1, 0));
/* the light of the visitors: the great stone's own, its beam with rings running outward, four small lights that go about, and the ring of a song */
GLSL.glow = `
uniform vec4 uGlowP, uBeam, uOrbs[4], uSong; uniform vec3 uGlowC, uBeamC, uOrbC[4]; uniform float uVisit;
vec3 glowOn(vec3 P, vec3 n){ vec3 s = vec3(0.); if (uVisit > .5){ vec3 l = uGlowP.xyz - P; float d = dot(l, l); s = uGlowC * uGlowP.w / (uGlowP.w + d) * (.35 + .65 * max(dot(n, l) / sqrt(d + .01), 0.)); float r = distance(P.xz, uBeam.xy); s += uBeamC * smoothstep(uBeam.z, uBeam.z * .84, r) * (.35 + .65 * max(n.y, 0.)) * (.72 + .28 * sin(r * 5. - uBeam.w * 4.));
  for (int i = 0; i < 4; i++){ l = uOrbs[i].xyz - P; d = dot(l, l); s += uOrbC[i] * uOrbs[i].w / (uOrbs[i].w + d) * (.22 + .78 * max(dot(n, l) / sqrt(d + .0001), 0.)); } if (uSong.w > .001){ float q = distance(P.xz, uSong.xy) - uSong.z; s += vec3(1., .72, .34) * uSong.w * exp(-q * q * (q > 0. ? 9. : .8)); } } return s; }`;
GLSL.lamp = GLSL.glow + `
vec3 lampOn(vec3 alb, vec3 n, float lit, float open){ return alb * (uSunCol * max(dot(n, uSun), 0.) * lit + ambOn(n) * open + glowOn(vP, n)); }`;
const hills = BL.hills = { k: 0 }, casts = BL.casts = { on: true, scene: new THREE.Scene(), R: [6, 30, 150, 800], cam: [0, 1, 2, 3].map(k => { const c = new THREE.Camera(); c.layers.set(k); return c; }), n: 0 };
BL.initShade = () => {
  const T = BL.tier, w = W.lw / T.hill, h = W.lh / T.hill; hills.c = 4 * T.hill; hills.K = Math.ceil(Math.log2(4200 / hills.c)); hills.t = [0, 1, 2].map(() => { const x = press.texture({ w, h, f: SOLO ? 'RG16F' : 'RG32F' }); return { x, to: press.target([x]) }; }); uni('tHill', hills.t[2].x.T);
  hills.a = press.program(`uniform sampler2D tFarH; uniform vec4 uD; uniform float uL; out vec4 o; void main(){ float d = uD.w * 1.5; vec2 s = uD.xy * uD.w / vec2(${(2 * W.hx).toFixed(1)}, ${(2 * W.hz).toFixed(1)}); float a = textureLod(tFarH, vUv + s * 1.5, uL).r - uD.z * d, b = textureLod(tFarH, vUv + s * 2.2, uL).r - uD.z * uD.w * 2.2; o = vec4(max(a, b)${SOLO ? ' - 128.' : ''}, d, 0., 1.); }`);
  hills.b = press.program(`uniform sampler2D tS; uniform vec4 uD; out vec4 o; void main(){ vec2 s = uD.xy * uD.w / vec2(${(2 * W.hx).toFixed(1)}, ${(2 * W.hz).toFixed(1)}), a = textureLod(tS, vUv, 0.).rg, q = vUv + s, b = textureLod(tS, q, 0.).rg; b.r -= uD.z * uD.w; b.g += uD.w; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) b.r = -999.; o = vec4(b.r > a.r ? b : a, 0., 1.); }`);
  const A = casts.px = T.cast * 2; GLSL.shade = GLSL.shade.replace(/CASTPX/g, A.toFixed(1)); const rt = casts.rt = new THREE.WebGLRenderTarget(A, A, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, stencilBuffer: false }); const D = rt.depthTexture = new THREE.DepthTexture(A, A, THREE.UnsignedIntType); D.compareFunction = THREE.LessEqualCompare; D.minFilter = D.magFilter = THREE.LinearFilter;
  rt.scissorTest = true; uni('tCast', D); uni('uCastM', [0, 1, 2, 3].map(() => new THREE.Matrix4())); uni('uCastT', new THREE.Vector4()); uni('uCastOn', 0); uni('uCastV', new THREE.Matrix4()); uni('uCastK', 0); casts.on = T.cast > 0 && BL.q.get('mask') !== '0'; if (T.id === 'low') casts.R = [4, 16, 80, 400]; if (SOLO) casts.R = [4.5, 20, 90, 420];
};
/* the hills' shadow heights: each pass doubles how far toward the light it has looked. One pass a frame; the finished sheet is swapped in. part: only so much of a pass at a time */
hills.row = 0; BL.hillStep = (all, part = 1) => { const H = hills.t[0].to.h, W_ = hills.t[0].to.w, n = all || part >= 1 ? H : Math.ceil(H * part), sc = n < H ? [0, hills.row, W_, Math.min(n, H - hills.row)] : null; const s = U.uSun.value; do { if (all) hills.row = 0; if (hills.k === 0 && !hills.row) { const h = Math.hypot(s.x, s.z) + 1e-5; hills.d = [s.x / h, s.z / h, Math.max(s.y, .003) / h]; } const d = hills.d, c = hills.c, k = hills.k;
  if (k === 0) press.run(hills.a, hills.t[0].to, { uD: [d[0], d[1], d[2], c], uL: Math.log2(c / W.FC) }, sc); else press.run(hills.b, hills.t[k & 1].to, { tS: hills.t[1 - (k & 1)].x, uD: [d[0], d[1], d[2], c * Math.pow(2, k - 1)] }, sc);
  if (sc && (hills.row += n) < H) return; hills.row = 0; if (++hills.k > hills.K) { const f = (hills.K & 1), t = hills.t; [t[f], t[2]] = [t[2], t[f]]; U.tHill.value = t[2].x.T; hills.k = 0; if (all) return; } } while (all); };
/* depth pictures from the light's side: four squares of one sheet, each wider than the last */
const _r = new V3(), _u2 = new V3(), cq = [[0, 0], [1, 0], [0, 1], [1, 1]];
BL.castStep = (r, cam, back, all) => {
  const on = casts.on && U.uSun.value.y > .012 && U.uSunCol.value.y > 1e-5; U.uCastOn.value = on ? 1 : 0; if (!on && casts.made) return; casts.made = true;     /* drawn once even in the dark: a sheet that was never drawn cannot be read at all */
  const L = U.uSun.value, A = casts.px / 2, xr = r.xr.enabled, ac = r.autoClear; _r.set(L.z, 0, -L.x).normalize(); _u2.crossVectors(L, _r).normalize();
  r.xr.enabled = false; r.autoClear = false; const big = BL.me.S > 3 ? 1 : 0;
  for (let k = 0; k < 4; k++) { if (!all && (SOLO ? BL.frameN % 16 !== [0, 4, 9, 13][k] && !(k === 0 && BL.frameN % 4 === 0) : k === 1 && BL.frameN % 2 || k === 2 && BL.frameN % 4 !== 1 || k === 3 && BL.frameN % 12 !== 3)) continue; if (big && k < 2 && !all) continue; const R = casts.R[k], t = 2 * R / A, a = Math.round(cam.dot(_r) / t) * t, b = Math.round(cam.dot(_u2) / t) * t, D = k < 3 ? 420 : 1500, c = cam.dot(L);
    const m = U.uCastM.value[k].set(_r.x / R, _r.y / R, _r.z / R, -a / R, _u2.x / R, _u2.y / R, _u2.z / R, -b / R, -L.x / (2 * D), -L.y / (2 * D), -L.z / (2 * D), .5 + c / (2 * D), 0, 0, 0, 1); U.uCastV.value.copy(m); U.uCastK.value = k; U.uCastT.value.setComponent(k, t);
    casts.rt.viewport.set(cq[k][0] * A, cq[k][1] * A, A, A); casts.rt.scissor.copy(casts.rt.viewport); r.setRenderTarget(casts.rt); r.clear(false, true, false); r.render(casts.scene, casts.cam[k]); }
  r.setRenderTarget(back); r.autoClear = ac; r.xr.enabled = xr; };
/* the vertex end of a thing that throws a shadow */
GLSL.cast = `
uniform vec3 uOrg; uniform mat4 uCastV; uniform float uCastK; vec4 toCast(vec3 P){ vec3 q = (uCastV * vec4(P, 1.)).xyz; return vec4(q.xy, clamp(q.z, 0., 1.) * 2. - 1., 1.); }`;
/* a mesh that is drawn for the light only. ks: in which of the four squares */
BL.caster = (geo, vert, frag, uniforms, ks, side) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag || 'void main(){ gl_FragColor = vec4(1.); }', side: side === undefined ? THREE.DoubleSide : side, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 })); m.frustumCulled = false; m.layers.disableAll(); for (const k of ks) m.layers.enable(k); casts.scene.add(m); return m; };
