/* ---------- What the shaders share: the measured room, the seeing glass, soft noise ----------
   Every picture that is sent to the headset is laid over the real room: a pixel's colour is added to it, its alpha takes light away from it. So a glow is colour without
   alpha, and dusk is alpha without colour. The numbers written are the ones the eye gets (no tone curve comes after). */
const U = GH.U = { uT: { value: 0 }, tRoom: { value: null }, tLight: { value: null }, tNoise: { value: null }, uFull: { value: new V2(1, 1) }, uGlass: { value: new M4() }, uLook: { value: 0 }, uHead: { value: new V3() }, uFlame: { value: new V3() }, uFlameC: { value: new V3(.35, .6, 1) }, uTorch: { value: new V4() }, uTorchD: { value: new V3(0, 0, -1) }, uPing: { value: new V4(0, 0, 0, -1) } };
const HEAD_G = `precision highp float; precision highp int;
uniform vec3 cameraPosition; uniform float uT, uLook; uniform sampler2D tRoom, tLight, tNoise; uniform vec2 uFull; uniform mat4 uGlass; uniform vec3 uHead, uFlame, uFlameC, uTorchD; uniform vec4 uTorch, uPing;
`;
const FRAG = HEAD_G + `out vec4 o;
/* how far the real room is behind this pixel, in metres along the view. Both eyes lie side by side in one picture, and so do they in tRoom */
vec4 roomHere(){ return texture(tRoom, gl_FragCoord.xy / uFull); }
/* 1 in front of what is really there, 0 behind it, soft where they meet */
float inFront(float soft){ float d = roomHere().r, z = 1. / gl_FragCoord.w; soft *= 1. + .35 * z; return d <= 0. ? 1. : smoothstep(-soft, soft * .6, d - z); }
/* the same, for things that stand on or in a wall: they may lie a little behind it */
float nearWall(float by){ float d = roomHere().r; return d <= 0. ? 1. : smoothstep(-by * 1.3, -by, d - 1. / gl_FragCoord.w); }
/* does the line from the eye to p go through the seeing glass? In uGlass' measure the glass is a disc of radius 1 at z = 0 */
float through(vec3 p){ if (uLook < .01) return 0.; vec3 a = (uGlass * vec4(cameraPosition, 1.)).xyz, b = (uGlass * vec4(p, 1.)).xyz; float t = a.z / (a.z - b.z); if (a.z * b.z >= 0.) return 0.; return uLook * (1. - smoothstep(.965, .99, length(mix(a, b, t).xy))); }
vec4 nz(vec2 p){ return texture(tNoise, p); }
/* noise in space, out of two looks at the flat picture */
float puff(vec3 p){ float z = p.z * 7.; float i = floor(z), f = fract(z); f = f * f * (3. - 2. * f); vec2 q = p.xy; return mix(textureLod(tNoise, q + i * vec2(.137, .379), 0.).x, textureLod(tNoise, q + (i + 1.) * vec2(.137, .379), 0.).x, f); }
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.); }
`;
const VERT = HEAD_G;
/* one picture of noise that repeats: soft clouds, cells, finer clouds, plain grain */
GH.noise = () => {
  const N = 256, d = new Uint8Array(N * N * 4), R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const grid = n => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = R(); return g; }, sm = t => t * t * (3 - 2 * t);
  const val = (g, n, x, y) => { const X = x * n / N, Y = y * n / N, i = floor(X), j = floor(Y), u = sm(X - i), v = sm(Y - j), a = g[(j % n) * n + i % n], b = g[(j % n) * n + (i + 1) % n], c = g[((j + 1) % n) * n + i % n], e = g[((j + 1) % n) * n + (i + 1) % n]; return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  const oct = [4, 8, 16, 32, 64].map(n => [grid(n), n]), oct2 = [16, 32, 64, 128].map(n => [grid(n), n]), P = []; for (let i = 0; i < 90; i++) P.push([R() * N, R() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 0, w = .5, b = 0, k = .5; for (const [g, n] of oct) { a += val(g, n, x, y) * w; w *= .5; } for (const [g, n] of oct2) { b += val(g, n, x, y) * k; k *= .5; }
    let m = 1e9, m2 = 1e9; for (const p of P) { let u = abs(p[0] - x), v = abs(p[1] - y); u = min(u, N - u); v = min(v, N - v); const e = u * u + v * v; if (e < m) { m2 = m; m = e; } else if (e < m2) m2 = e; }
    const i = (y * N + x) * 4; d[i] = clamp((a - .22) / .54) * 255; d[i + 1] = clamp((sqrt(m2) - sqrt(m)) / 18) * 255; d[i + 2] = clamp((b - .22) / .5) * 255; d[i + 3] = R() * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
/* a material: our own two shaders, the shared numbers, and what is said here */
GH.mat = (v, f, un = {}, o = {}) => {
  const m = new THREE.RawShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, vertexShader: VERT + v, fragmentShader: (o.bare ? HEAD_G : FRAG) + f, uniforms: Object.assign({}, U, un) }, o.gl || {}));
  if (o.blend) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; m.depthWrite = !!o.writes; }
  return m;
};
const V_STD = `in vec3 position; in vec4 normal; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vP, vN; out vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal.xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
