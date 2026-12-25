/* ---------- The ground: fine rings that travel with you, and the far land built once ---------- */
const ground = BL.ground = { levels: [], far: [], tris: 0 };
/* height in feet, colour of the beds there. From the bottom: dark shale, the yellow mounds and their red top, grey-green clay, then the tan and cream banded walls (read off Damon's pictures) */
const STRATA = [[2480, 112, 106, 96], [2560, 146, 136, 114], [2600, 196, 164, 96], [2636, 174, 118, 90], [2668, 170, 168, 148], [2720, 186, 178, 156], [2750, 198, 180, 150], [2800, 188, 166, 136], [2850, 204, 184, 154],
  [2900, 184, 156, 128], [2950, 208, 190, 162], [3000, 214, 198, 172], [3050, 196, 174, 146], [3100, 220, 206, 182], [3180, 226, 216, 196], [3300, 232, 224, 208]];
function strataTex() {
  const a = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) { const ft = (70 + 230 * (i + .5) / 256 + W.base) * 3.28084; let k = 0; while (k < STRATA.length - 2 && STRATA[k + 1][0] < ft) k++; const A = STRATA[k], B = STRATA[k + 1], t = sstep(0, 1, clamp((ft - A[0]) / (B[0] - A[0]))); for (let c = 0; c < 3; c++) a[i * 4 + c] = Math.round(mix(A[c + 1], B[c + 1], t)); a[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(a, 256, 1, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}

const groundFrag = () => `precision highp float;
varying vec3 vP; varying float vH0, vLogZ; uniform sampler2D tNormal, tCover, tMarks, tStrata; uniform vec4 uHole, uInner; uniform float uLift, uBias, uSeason, uGrassR, uTreeR;
uniform vec3 uClay, uGrassDry, uGrassGreen, uThatch, uSoil, uSilt, uMud, uTrail, uLitter, uWood, uCap, uBand;` + GLSL.noise + GLSL.where + GLSL.rough + GLSL.trail + GLSL.light + GLSL.mask + `
float dsm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return 6. * t * (1. - t) / (b - a); }
float crack(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)); float d = length(g + vec2(hash12(i + g), hash12(i + g + 37.7)) - f); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; }
void main(){
  vec2 p = vP.xz; vec2 q = abs(p - uHole.xy); if (uHole.z > 0. && max(q.x, q.y) < uHole.z) discard; if (uInner.z > 0. && abs(p.x) < uInner.x && abs(p.y) < uInner.y) discard;
  float e = edgeIn(p), dist = distance(vP, uCamP); vec2 uv = muv(p), px = vec2(4. / (2. * HALF.x), 0.), pz = vec2(0., 4. / (2. * HALF.y));
  vec3 nt = texture2D(tNormal, uv).rgb, cov = texture2D(tCover, uv).rgb * e, mk = texture2D(tMarks, uv).rgb;
  vec3 n0 = vec3(nt.r * 2.00787 - 1.00787, 0., nt.g * 2.00787 - 1.00787); n0.y = sqrt(max(1. - n0.x * n0.x - n0.z * n0.z, .04));
  if (e < 1.){ vec3 ng = normalize(cross(dFdx(vP), dFdy(vP))); if (ng.y < 0.) ng = -ng; n0 = normalize(mix(ng, n0, e)); }
  vec2 g0 = -n0.xz / n0.y;
  /* the same wash beds, rim and grass benches as the height function, here as slopes and colours */
  float nz = nt.b, w = cov.g + (nz - .5) * .16, bed = smoothstep(.30, .62, w), D = .35 + 2. * mk.b, trail = trailD(p), gap = 1. - smoothstep(10., 30., trail), wd = 1.5 + 28. * gap, sd = (mk.r * 255. - 128.) * .25, gv = cov.r + (nz - .5) * .2, sod = smoothstep(.40, .50, gv);
  vec2 cE = texture2D(tCover, uv + px).rg, cW = texture2D(tCover, uv - px).rg, cS = texture2D(tCover, uv + pz).rg, cN = texture2D(tCover, uv - pz).rg;
  vec2 dWash = vec2(cE.g - cW.g, cS.g - cN.g) / 8., dGrass = vec2(cE.r - cW.r, cS.r - cN.r) / 8.;
  vec2 g = g0 + e * (-D * dsm(.30, .62, w) * dWash + .7 * dsm(.40, .50, gv) * dGrass + uLift * dsm(-wd, wd, sd) * g0 / max(length(g0), .03));
  /* hard beds that stand out as ledges, and gullies down every steep face: drawn in light and shade as far as the eye can tell them apart */
  float rough = smoothstep(.36, .70, length(g0)) * (1. - sod) * (1. - bed) * smoothstep(4., 14., trail) * e, tq = vH0 / LAY + (nz - .5) * .7, fq = fract(tq), lay = floor(tq);
  float far1 = 1. - smoothstep(1400., 3800., dist), far2 = 1. - smoothstep(110., 340., dist); vec2 fl = vec2(.7);
  if (rough > .001 && far1 > 0.){ fl = flutes(p, g0); vec2 fx = flutes(p + vec2(.3, 0.), g0), fz = flutes(p + vec2(0., .3), g0);
    g += rough * far1 * (LEDGE * (dsm(.3, .7, fq) - 1.) * g0 + (vec2(fx.x - fl.x, fz.x - fl.x) * FL1 + vec2(fx.y - fl.y, fz.y - fl.y) * FL2 * far2) / .3); }
  vec3 n = normalize(vec3(-g.x, 1., -g.y)); float sl = degrees(atan(length(g)));
  /* rock: the colour of its bed, and every bed a little its own; some carry a red-brown band */
  float se = vH0 + (vnoise(p * .012) - .5) * 9., farB = 1. - smoothstep(5000., 9500., dist), lh = hash12(vec2(lay, 3.7)), lh2 = hash12(vec2(lay, 9.1));
  vec3 rock = pow(texture2D(tStrata, vec2((se - 70.) / 230., .5)).rgb, vec3(2.2));
  rock = mix(rock, uBand, step(.70, lh) * .7 * smoothstep(0., .08, fq) * (1. - smoothstep(.40, .50, fq)) * farB); rock *= 1. + farB * ((lh2 - .5) * .22 - .10 * smoothstep(.86, .97, fract(tq * 3. + nz * 2.)));
  float st = smoothstep(13., 27., sl); vec3 bare = mix(mix(uClay, rock, .45), rock, st); bare *= mix(1., .82 + .26 * fl.x, rough * far1);
  /* grass: far off the ground carries its colour; where the blades themselves stand, last year's thatch shows between them */
  float gw = mix(.85, sod, e) * (1. - st), nearG = 1. - smoothstep(uGrassR * .55, uGrassR * .95, dist);
  vec3 gcol = mix(uGrassDry, uGrassGreen, clamp(uSeason * (.7 + .6 * vnoise(p * .017)), 0., 1.)) * (.82 + .36 * vnoise(p * .31)); vec3 alb = mix(bare, mix(gcol, mix(uThatch, gcol, .72), nearG), gw);
  /* washes: only the big ones lie bare; their banks show soil, their beds silt and, in the middle of a creek, mud */
  float big = smoothstep(.10, .34, mk.b), bank = smoothstep(.16, .30, w) * (1. - bed); alb = mix(alb, uSoil, bank * .7 * e * big);
  vec3 silt = mix(uSilt, uMud, smoothstep(.72, .95, w) * smoothstep(.45, .8, mk.b)) * (.9 + .2 * vnoise(p * 1.3)); alb = mix(alb, silt, bed * e * mix(.2, 1., big));
  float tr = (1. - smoothstep(.16, .5, trail + (vnoise(p * 1.9) - .5) * .22)) * e * (1. - smoothstep(150., 420., dist)); alb = mix(alb, uTrail, tr * .85);
  alb = mix(alb, uLitter, cov.b * .55); alb = mix(alb, uWood, cov.b * .85 * smoothstep(uTreeR * .7, uTreeR, dist));
  float cap = e * (1. - smoothstep(.9, 2.2, abs(sd))) * (1. - gap); alb = mix(alb, uCap * (.85 + .3 * vnoise(vec2(p.x + p.y, vP.y * 6.) * .7)), cap * .85);
  /* close to the nose: cracked clay in plates a hand wide, its popcorn crust, a lag of dark and pale pebbles, ripples in the silt */
  float nf = 1. - smoothstep(6., 15., dist);
  if (nf > 0.){ float dry = (1. - gw) * (1. - tr), clay = dry * (1. - bed * .5);
    alb *= mix(1., .62, (1. - smoothstep(.02, .075, crack(p * mix(9., 5., bed) + nz * 3.))) * nf * clay);
    vec2 u = mat2(.8, -.6, .6, .8) * p * 31., u2 = mat2(.6, .8, -.8, .6) * p * 53.; float b1 = vnoise(u) * .6 + vnoise(u2) * .4, bx = vnoise(u + vec2(.32, .24)) * .6 + vnoise(u2 + vec2(.3, -.4)) * .4, bz = vnoise(u + vec2(-.24, .32)) * .6 + vnoise(u2 + vec2(.4, .3)) * .4, m2 = vnoise(p * 3.1); n = normalize(n + vec3(b1 - bx, 0., b1 - bz) * .8 * nf * (dry * .8 + .2)); alb *= (1. + (b1 - .5) * .14 * nf) * (1. + (m2 - .5) * .16 * nf);
    vec2 ps = p * 15., pi = floor(ps); float ph = hash12(pi + 1.3); if (ph > .9){ vec2 pc = pi + .5 + (vec2(hash12(pi + 3.1), hash12(pi + 7.7)) - .5) * .5; float pr = .14 + .22 * hash12(pi + 11.3), pd = length((ps - pc) * vec2(1., .8 + .4 * hash12(pi + 2.2)));
      alb = mix(alb, mix(vec3(.085, .075, .065), vec3(.5, .46, .40), step(.55, hash12(pi + 5.5))) * (.8 + .4 * hash12(pi + 8.8)), (1. - smoothstep(pr * .75, pr, pd)) * nf * dry * smoothstep(.9, .93, ph)); }
    float rip = sin(dot(p, vec2(5.1, 3.3)) + 2.5 * vnoise(p * .8)); n = normalize(n + vec3(.12, 0., .08) * rip * bed * nf * e); }
  vec3 col = lightOn(alb, n, sunOver(p) * (1. - plantShade(p))); gl_FragColor = vec4(leave(col, vP), 1.); gl_FragDepth = log2(vLogZ) * uLogFC + uBias; }`;

const ringVert = () => `uniform float uCell, uN; uniform vec2 uOrigin; uniform vec3 uCamP; uniform float uLogFC; varying vec3 vP; varying float vH0, vLogZ;` + GLSL.ground + `
void main(){ vec2 g = position.xz; float d = max(abs(g.x), abs(g.y)), k = clamp((d - (uN * .5 - 12.)) / 8., 0., 1.);
  vec2 p = uOrigin + (g - fract(g * .5) * 2. * k) * uCell;                 /* near the rim of a ring the odd points slide onto the coarser ring's points */
  float y = groundH(p, distance(p, uCamP.xz), vH0); vP = vec3(p.x, y, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); vLogZ = 1. + gl_Position.w; }`;
const farVert = `attribute float aH0; varying vec3 vP; varying float vH0, vLogZ; void main(){ vP = position; vH0 = aH0; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); vLogZ = 1. + gl_Position.w; }`;

BL.initGround = async (scene, say) => {
  const T = BL.tier, N = T.n, G = new THREE.BufferGeometry(), n1 = N + 1, pos = new Float32Array(n1 * n1 * 3), idx = new Uint32Array(N * N * 6);
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pos[k++] = i - N / 2; pos[k++] = 0; pos[k++] = j - N / 2; }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; if ((i + j) & 1) { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; } else { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; } }
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1));
  Object.assign(U, { tStrata: { value: strataTex() }, uClay: { value: lin(200, 188, 164) }, uGrassDry: { value: lin(170, 152, 106) }, uGrassGreen: { value: lin(108, 120, 72) }, uThatch: { value: lin(126, 118, 82) }, uSoil: { value: lin(120, 98, 74) }, uSilt: { value: lin(192, 172, 142) }, uMud: { value: lin(150, 124, 96) },
    uTrail: { value: lin(164, 146, 118) }, uLitter: { value: lin(70, 66, 50) }, uWood: { value: lin(44, 58, 42) }, uCap: { value: lin(222, 214, 196) }, uBand: { value: lin(160, 104, 82) }, uLift: { value: W.lift }, uGrassR: { value: T.grassR }, uTreeR: { value: T.treeRange } });
  const frag = groundFrag(), mat = (vs, own) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, own), vertexShader: vs, fragmentShader: frag });
  const rv = ringVert();
  for (let L = 0; L < T.levels; L++) { const cell = .0625 * Math.pow(2, L), own = { uCell: { value: cell }, uN: { value: N }, uOrigin: { value: new THREE.Vector2() }, uHole: { value: new THREE.Vector4() }, uInner: { value: new THREE.Vector4() }, uBias: { value: L * 1.5e-6 } };
    const m = new THREE.Mesh(G, mat(rv, own)); m.frustumCulled = false; m.renderOrder = L; scene.add(m); ground.levels.push({ m, cell, own, R: N / 2 * cell }); ground.tris += N * N * 2; }
  /* the far land, once: the map's own ground on a coarser lattice, and the country round it */
  const hole = ground.hole = { value: new THREE.Vector4() };
  const build = async (step, x0, z0, nx, nz, ch, inner, bias, skip) => {
    for (let cj = 0; cj < nz; cj += ch) { for (let ci = 0; ci < nx; ci += ch) {
      const w = Math.min(ch, nx - ci), h = Math.min(ch, nz - cj); if (skip && skip(x0 + ci * step, z0 + cj * step, w * step, h * step)) continue;
      const P = new Float32Array((w + 1) * (h + 1) * 3), H0 = new Float32Array((w + 1) * (h + 1)), I = new Uint32Array(w * h * 6); let k = 0, q = 0;
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + (ci + i) * step, z = z0 + (cj + j) * step, o = W.spot(x, z, 0); P[k++] = x; P[k++] = o.h; P[k++] = z; H0[q++] = o.h0; }
      k = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; if ((ci + i + cj + j) & 1) { I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; } else { I[k++] = a; I[k++] = c; I[k++] = d; I[k++] = a; I[k++] = d; I[k++] = b; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aH0', new THREE.BufferAttribute(H0, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat(farVert, { uHole: hole, uInner: { value: inner }, uBias: { value: bias } })); m.renderOrder = 20; m.matrixAutoUpdate = false; scene.add(m); ground.far.push(m); ground.tris += w * h * 2; }
      await BL.breath(); }
  };
  say('The far walls'); await build(T.far, -W.hx, -W.hz, 2 * W.hx / T.far, 2 * W.hz / T.far, 64, new THREE.Vector4(), 14e-6);
  say('The country beyond'); await build(T.ring, -W.fx, -W.fx, 2 * W.fx / T.ring, 2 * W.fx / T.ring, 50, new THREE.Vector4(W.hx - 96, W.hz - 96, 1, 0), 20e-6, (x, z, w, h) => x >= -W.hx + 160 && x + w <= W.hx - 160 && z >= -W.hz + 160 && z + h <= W.hz - 160);
};

/* each frame: the rings follow the eyes; every ring leaves a hole for the finer one inside it */
BL.groundStep = cam => {
  let prev = null;
  for (const l of ground.levels) { const s2 = l.cell * 2, o = l.own.uOrigin.value.set(Math.round(cam.x / s2) * s2, Math.round(cam.z / s2) * s2);
    if (prev) l.own.uHole.value.set(prev.own.uOrigin.value.x, prev.own.uOrigin.value.y, prev.R - 1.5 * l.cell, 0); prev = l; }
  ground.hole.value.set(prev.own.uOrigin.value.x, prev.own.uOrigin.value.y, prev.R - 1.5 * BL.tier.far, 0);
};
