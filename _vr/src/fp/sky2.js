/* ---------- The sky over the valley, and the air he flies through ----------
   Beside the chest the sky is a picture in the lid. For someone who is out there it has depth: the curtains of the aurora hang in the
   world as cloth of light, at different distances, the stars are single points, the banks of cloud are made of many soft balls that
   the moon lights from its side. Nothing in here flashes, and nothing bright comes near his face. */
const vkAN = (h, m, l) => VR.tier.id === 'high' ? h : VR.tier.id === 'mid' ? m : l, vkAFlat = m => { m.userData.vr = { cut: false, grade: false, grow: false }; return m; };
const vkAFd = { value: 0 }, vkAK = { value: 0 }, vkAMoonTex = { value: null }, vkASets = {};
/* display colours, for things that are not graded with the rest: they add light, and light must not be curved twice */
const VK_A_HEAD = SMALL_GLSL + 'uniform sampler2D uNoise; uniform float uFd;\n';
const vkAU = o => smallU({ uFd: vkAFd, ...o });

/* --- the moon: seas, craters and rays, painted once --- */
function vkAMoon() {
  const keep = seed, N = vkAN(1024, 512, 512), q = R; seed = 77.7; const t = canvasTex(N, N, (g, w) => {
    const c = w / 2, spot = (x, y, r, col, a) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${col},${a})`); s.addColorStop(.62, `rgba(${col},${a * .72})`); s.addColorStop(1, `rgba(${col},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    g.fillStyle = 'rgb(232,222,196)'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) spot(q(0, w), q(0, w), q(.02, .12) * w, i % 2 ? '255,246,222' : '196,184,160', .16);
    for (const [x, y, r] of [[-.34, -.38, .30], [-.08, -.44, .20], [.16, -.30, .22], [.34, -.12, .20], [.42, .10, .15], [-.52, -.02, .30], [-.44, .26, .24], [-.18, .10, .20], [-.10, .38, .16], [.60, -.30, .10]]) for (let i = 0; i < 9; i++) spot(c + (x + q(-.09, .09)) * c, c + (y + q(-.09, .09)) * c, r * c * q(.55, 1), '104,102,112', .22);
    /* rays of the young craters, then craters: a lit rim on one side, shade on the other */
    for (const [x, y, n, L] of [[-.10, .68, 26, .95], [-.38, -.08, 16, .42], [.46, -.44, 12, .34]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + q(-.1, .1), l = L * c * q(.4, 1), X = c + x * c, Y = c + y * c, s = g.createLinearGradient(X, Y, X + Math.cos(a) * l, Y + Math.sin(a) * l); s.addColorStop(0, 'rgba(255,250,232,.42)'); s.addColorStop(1, 'rgba(255,250,232,0)'); g.strokeStyle = s; g.lineWidth = w * q(.002, .010); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }
    const crater = (x, y, r) => { spot(x, y, r * 1.05, '150,142,126', .5); g.lineWidth = Math.max(.8, r * .24); g.strokeStyle = 'rgba(255,252,238,.75)'; g.beginPath(); g.arc(x, y, r, 2.4, 5.2); g.stroke(); g.strokeStyle = 'rgba(92,86,82,.62)'; g.beginPath(); g.arc(x, y, r * .92, 5.6, 8.4); g.stroke(); if (r > w * .010) spot(x - r * .1, y - r * .1, r * .22, '244,236,214', .7); };
    for (let i = 0; i < N * .62; i++) { const a = q(0, TAU), d = Math.sqrt(q(0, 1)) * c, r = w * (.0022 + .017 * Math.pow(q(0, 1), 5)); crater(c + Math.cos(a) * d, c + Math.sin(a) * d * (i % 3 ? 1 : .8) + (i % 3 ? 0 : c * .18), r); } crater(c - .10 * c, c + .68 * c, w * .024); crater(c - .38 * c, c - .08 * c, w * .020); crater(c + .46 * c, c - .44 * c, w * .014);
  }, { clamp: true }); seed = keep; vkAMoonTex.value = t; VR.squeeze && VR.squeeze(t); return t;
}

/* --- the background: four pictures looked up at the most, for it fills half of what he sees --- */
const VK_A_SKY = `vec2 uv = n.xz / (h + .28); float n1 = texture2D(uNoise, uv * vec2(.10, .15) + uTime * .0012).g, n2 = texture2D(uNoise, uv * vec2(.17, .52) + n1 * .06 - uTime * .0009).b; float cl = n1 * .6 + n2 * .4;
        c += vec3(.26, .12, .045) * (1. - night) * smoothstep(.45, .75, cl) * smoothstep(-.02, .1, n.y);
        float kA = smoothstep(.3, 1., uTrip) * night, md = 1. - dot(n, uMoon); vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)), my = cross(uMoon, mx); vec2 mp = vec2(dot(n, mx), dot(n, my)) / sqrt(2. * uMoonS); float lod = log2(max(length(fwidth(mp)) * 360., 1.));
        if (night > .002) {
          c = mix(c, mix(vec3(.030, .060, .165), vec3(.0035, .0065, .026), smoothstep(-.02, .62, n.y)), night);
          float gl = exp(-md * 9.) * .45 + exp(-max(md - uMoonS, 0.) / (uMoonS * .55 + .0016)) , b = dot(n, uMw), al = dot(n, uMa), low = smoothstep(.02, .30, n.y);
          /* the Milky Way, with its lanes of dust */
          vec4 w = texture2D(uNoise, vec2(al * .46 + .17, b * .82 + .31)); float bd = exp(-b * b * 11.), co = exp(-b * b * 60.), du = smoothstep(.42, .66, w.g * .62 + w.b * .44) * exp(-b * b * 34.);
          c += mix(vec3(.30, .38, .66), vec3(.80, .62, .52), co * .8) * (bd * (.20 + .95 * w.b * w.b) + co * .35) * (1. - .82 * du) * .24 * low * night * (1. - min(gl, .85));
          /* high thin cloud: the moon shines through it, the aurora tints it from below */
          float ci = smoothstep(.50, .80, n1 * .45 + n2 * .55) * smoothstep(-.01, .16, n.y) * smoothstep(1., .55, n.y); vec3 cc = vec3(.022, .034, .080) + vec3(.62, .66, .82) * (pow(max(1. - md, 0.), 26.) * .55 + pow(max(1. - md, 0.), 5.) * .045) + vec3(.010, .034, .034) * kA * (.4 + n1); c = mix(c, cc, ci * .50 * night);
          c += vec3(.46, .52, .72) * gl * .30 * night * step(uMoonS, md) + vec3(.30, .34, .46) * smoothstep(.012, 0., abs(sqrt(md) - sqrt(.0761 + uMoonS))) * .035 * night;
        }
        if (uInk > .01) { /* the picture in the lid: stars and two sheets of light, painted */
          float st = texture2D(uNoise, uv * 1.7).r; c += step(.9955, st) * night * smoothstep(.03, .25, h) * (1.1 + .3 * sin(uTime * 2. + st * 900.)) * vec3(.9, .95, 1.1) * uInk;
          for (int i = 0; i < 2; i++) { float k = float(i), a = atan(n.x, n.z) + k * 2.1, wv = .11 * sin(a * 2.3 + uTime * .05 + k) + .05 * sin(a * 6.1 - uTime * .08), e0 = .13 + .10 * k + wv, x = a * (2.2 + k) + 1.1 * sin(a * 5. + uTime * .06 + k * 2.) * .3, v = (n.y - e0) / (.62 - .1 * k); vec4 q = texture2D(uNoise, vec2(x * .34 + k * .37, uTime * .006 + k * .3)); float ra = smoothstep(.26, .80, q.b), br = smoothstep(.34, .62, q.g);
            float I = smoothstep(0., .03 + .05 * ra, v) * exp(-max(v, 0.) * mix(6., 2.1, ra)) * smoothstep(1.2, .5, v) * (.2 + 1.2 * ra) * br; vec3 cu = mix(mix(vec3(.06, .82, .34), vec3(.07, .46, .78), smoothstep(.03, .28, v)), vec3(.46, .13, .86), smoothstep(.18, .62, v)); c += mix(cu, cu * .35 + pal(x * .16 + v * .5 + uTime * .02), .42 * uTrip * uGent) * I * kA * .85 * uInk; }
        }
        if (md < uMoonS * 1.01) { float rr = dot(mp, mp); vec3 mc = textureLod(uMoonT, mp * .492 + .5, lod).rgb; mc = mc * mc * (1.16 - .42 * rr) * vec3(1.02, 1., .95); c = mix(c, mc, smoothstep(uMoonS, uMoonS * .985, md) * night); }
        c *= 1. + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .05;
        `;
const vkAInk = { value: 1 }, vkAMw = V(.42, .62, .66).normalize(), vkAMa = V(.8, -.55, .02).normalize();
{ const mk0 = vkMakeSky; vkMakeSky = () => {
  mk0(); vkAMoon(); let f = vkSky.fragmentShader; const a = f.indexOf('vec2 uv = n.xz / (h + .28);'), b = f.indexOf('c = vkLand(c, n'); if (a < 0 || b < 0) { console.warn('VR: the sky was not found'); return; }
  f = f.slice(0, a) + VK_A_SKY + f.slice(b); f = f.replace('if (uSink > .6) return c;', 'if (uSink > .6 || n.y + uSink > .39) return c;').replace('varying vec3 d;', 'varying vec3 d; uniform vec3 uMw, uMa; uniform sampler2D uMoonT; uniform float uInk;'); vkSky.fragmentShader = f; Object.assign(vkSky.uniforms, { uMw: { value: vkAMw }, uMa: { value: vkAMa }, uMoonT: vkAMoonTex, uInk: vkAInk });
}; }

/* what the painted mountains hide, for things that hang behind them */
const VK_A_RIDGE = `float vkTri(float x){ return 1. - abs(fract(x) * 2. - 1.); }
float vkRidge(float a){ float n = textureLod(uNoise, vec2(a * .13, .21), 0.).g; return .035 + .150 * vkTri(a * .83 + .31 + n * .5) * (.55 + .7 * n) + .070 * vkTri(a * 1.91 + .67) + .034 * vkTri(a * 4.3 + .13 + n) + .013 * vkTri(a * 10.7); }
float vkOver(vec3 n){ float a = atan(n.x, -n.z), h = uVil > .5 ? max(vkRidge(a + 3.1) * 1.08, vkRidge(a * 1.4 + 5.4) * .64) : .15; return uSink > .6 ? 1. : smoothstep(h, h + .02, n.y + uSink); }
`;

/* --- the stars: one point each, thicker toward the Milky Way --- */
function vkAStars() {
  const n = vkAN(4200, 1500, 700), P = new Float32Array(n * 3), S = new Float32Array(n * 4), v = V(); let i = 0, guard = 0;
  while (i < n && guard++ < n * 40) { v.set(MR(-1, 1), MR(-1, 1), MR(-1, 1)); const l = v.length(); if (l > 1 || l < .1) continue; v.divideScalar(l); if (v.y < -.34) continue; const b = v.dot(vkAMw); if (Math.random() > .34 + .66 * Math.exp(-b * b * 13)) continue; v.toArray(P, i * 3); const m = Math.pow(Math.random(), 7); S.set([mix(1.7, 6.4, m) , mix(.22, 1, Math.pow(Math.random(), 2.2) * .55 + m * .6), Math.random(), Math.random()], i * 4); i++; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(S, 4)); const px = { value: 1000 };
  const m = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: vkAU({ uPx: px, uMoon: Sky.u.uMoon, uMoonS: Sky.u.uMoonS, uSnow: U.uSnow, uVil: vkSky.uniforms.uVil, uSink: vkSky.uniforms.uSink }), vertexShader: VK_A_HEAD + 'attribute vec4 aS; uniform vec3 uMoon; uniform float uPx, uMoonS, uSnow, uVil, uSink; varying vec4 vC;\n' + VK_A_RIDGE + `
    void main(){ vec3 n = position; float md = 1. - dot(n, uMoon), k = smoothstep(.6, 1., uSnow) * vkOver(n) * smoothstep(uMoonS * 1.02, uMoonS * 1.02 + .02, md) * (1. - .6 * exp(-md * 9.)) * smoothstep(-.02, .20, n.y + uSink) * (1. - uFd); vec3 c = aS.w < .22 ? vec3(1., .80, .60) : aS.w < .48 ? vec3(1., .95, .86) : vec3(.74, .85, 1.); c = mix(c, .35 + pal(aS.w * 3. + uTime * .01), .28 * uTrip * uGent);
      vC = vec4(c * aS.y * k * (.86 + .14 * sin(uTime * (.7 + aS.z * 1.7) + aS.z * 60.)), aS.x); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + n * 1300., 1.); gl_PointSize = max(aS.x * uPx * .00062, 1.6); if (k < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = dot(p, p), a = exp(-d * 4.6) - .01, f = vC.w > 4.2 ? .5 * exp(-abs(p.x) * 9.) * exp(-abs(p.y) * 2.6) + .5 * exp(-abs(p.y) * 9.) * exp(-abs(p.x) * 2.6) : 0.; gl_FragColor = vec4(vC.rgb * max(a + f * .7, 0.) * step(d, 1.), 1.); }' }));
  const mk = () => { const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -26; o.userData.vkR = -1; o.visible = false; return o; }; const o = [mk(), mk()]; o[0].px = px; return o;
}

/* --- the aurora: long cloths of light in the world. s runs along the hem, v from the hem up. The folds bend over themselves --- */
function vkACloth(list) {
  const rows = vkAN(7, 5, 4), nv = list.reduce((a, l) => a + (l.n + 1) * (rows + 1), 0), A = new Float32Array(nv * 4), B = new Float32Array(nv * 4), C = new Float32Array(nv * 4), ix = []; let k = 0;
  for (const l of list) { let s = 0, px = 0, pz = 0; const base = k; for (let i = 0; i <= l.n; i++) { const t = i / l.n, a = mix(l.a0, l.a1, t), r = l.r * (1 + .07 * Math.sin(a * 3 + l.k)), x = (l.x || 0) + Math.cos(a) * r, z = (l.z || 0) + Math.sin(a) * r; if (i) s += Math.hypot(x - px, z - pz); px = x; pz = z; for (let j = 0; j <= rows; j++) { const v = Math.pow(j / rows, 1.7); A.set([x, z, Math.cos(a), Math.sin(a)], k * 4); B.set([s, v, l.y, l.h], k * 4); C.set([l.k, sstep(0, .10, t) * sstep(1, .90, t) * (l.i || 1), l.f || 1, 0], k * 4); if (i < l.n && j < rows) { const q = base + i * (rows + 1) + j; ix.push(q, q + 1, q + rows + 1, q + 1, q + rows + 2, q + rows + 1); } k++; } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('aA', new T.BufferAttribute(A, 4)); g.setAttribute('aB', new T.BufferAttribute(B, 4)); g.setAttribute('aC', new T.BufferAttribute(C, 4)); g.setIndex(ix); return g;
}
let vkAClothM = null; function vkAClothMat() {
  return vkAClothM || (vkAClothM = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uK: vkAK }),
    vertexShader: VK_A_HEAD + `attribute vec4 aA, aB, aC; varying vec4 vS; varying vec2 vE;
      vec2 way(float s){ s *= aC.z; float q = s * .050 + uTime * .046 + aC.x * 9., w = s * .0165 - uTime * .019 + aC.x * 5., p = s * .17 - uTime * .085 + 1.9 * sin(q); return vec2(15. * sin(w) + 7.5 * sin(q) + 2.4 * sin(p), 6.5 * cos(q) + 2.2 * cos(p)) / aC.z; }
      void main(){ vec2 a = way(aB.x), b = way(aB.x + 1.), N = aA.zw, G = vec2(-N.y, N.x), xz = aA.xy + N * a.x + G * a.y, t = normalize(G * (1. + b.y - a.y) + N * (b.x - a.x)); float r = textureLod(uNoise, vec2(aB.x * .0041 + aC.x, .37), 0.).g; vec3 P = vec3(xz.x, aB.z + 7. * sin(aB.x * .021 + aC.x * 3. + uTime * .03) / aC.z + aB.y * aB.w * (.55 + .9 * r), xz.y); P.xz += vec2(.20, -.13) * aB.y * aB.w;
        vec3 e = P - cameraPosition; float d = length(e); e /= d; vE.x = min(1. / (.30 + abs(dot(vec3(-t.y, 0., t.x), e))), 2.7) * aC.y; vE.y = smoothstep(10., 34., d) * smoothstep(.06, .20, e.y); vS = vec4(aB.x * aC.z, aB.y, aC.x, r); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vE.x < .002) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: VK_A_HEAD + `uniform float uK; varying vec4 vS; varying vec2 vE;
      void main(){ float s = vS.x, v = vS.y, br = texture2D(uNoise, vec2(s * .0036 + vS.z * .31, uTime * .0042 + vS.z)).g; vec4 q = texture2D(uNoise, vec2(s * .036 + uTime * .0014, uTime * .0075 + vS.z * .7)); float ra = smoothstep(.22, .74, q.b * .72 + q.g * .28);
        float I = smoothstep(0., .022 + .06 * ra, v) * exp(-v * mix(6.8, 2.0, ra * ra)) * smoothstep(1., .55, v) * (.16 + 1.1 * ra) * (.10 + smoothstep(.30, .58, br)) * vE.x * vE.y;
        vec3 c = mix(vec3(.07, .92, .40), vec3(.06, .60, .82), smoothstep(.03, .26, v)); c = mix(c, vec3(.42, .16, .96), smoothstep(.16, .55, v)); c = mix(c, vec3(.92, .22, .62), smoothstep(.45, .95, v) * .65); c += vec3(.50, .85, .60) * exp(-v * 34.) * ra * .55; c = mix(c, c * .45 + pal(s * .0042 + v * .45 + uTime * .013 + vS.z) * .78, .46 * uTrip * uGent);
        gl_FragColor = vec4(c * (1. - exp(-I * 1.9)) * uK * (1. - uFd) * .92, 1.); }` })));
}
function vkACurtains() {
  const n = (h, m, l) => vkAN(h, m, l), hi = vkAN(1, 0, 0), far = [{ r: 285, a0: -.4, a1: 1.7, y: 84, h: 150, k: .13, n: n(230, 120, 80) }, { r: 330, a0: 1.5, a1: 3.5, y: 96, h: 170, k: .47, n: n(230, 120, 80) }, { r: 265, a0: 3.3, a1: 5.1, y: 78, h: 140, k: .71, n: n(220, 0, 0) }, { r: 310, a0: 4.7, a1: 6.3, y: 90, h: 160, k: .29, n: n(210, 0, 0) }];
  const mid = hi ? [{ r: 84, a0: .2, a1: 2.6, y: 52, h: 62, k: .58, f: 1.5, n: 230, i: .8 }, { r: 172, a0: 2.4, a1: 4.3, y: 50, h: 70, k: .36, f: 1.35, n: 260, i: .85 }, { r: 92, a0: 3.9, a1: 6.0, y: 56, h: 66, k: .91, f: 1.5, n: 220, i: .8 }, { r: 176, a0: 5.6, a1: 7.0, y: 47, h: 66, k: .05, f: 1.35, n: 210, i: .85 }] : [];
  const wood = [{ r: 205, a0: -2.9, a1: -.9, y: 58, h: 118, k: .22, n: n(230, 120, 80) }, { r: 240, a0: -1.2, a1: .7, y: 66, h: 130, k: .64, n: n(220, 110, 70) }, { r: 190, a0: .6, a1: 2.9, y: 56, h: 110, k: .83, n: n(220, 0, 0) }, ...(hi ? [{ r: 96, a0: -2.6, a1: -.4, y: 40, h: 54, k: .41, f: 1.5, n: 220, i: .75 }] : [])];
  const mk = L => { const o = new T.Mesh(vkACloth(L.filter(l => l.n)), vkAClothMat()); o.frustumCulled = false; o.renderOrder = 2; o.userData.vkR = -1; o.visible = false; return o; }; return [mk(wood), mk([...far, ...mid])];
}

/* --- cloud: every bank is a heap of soft balls. Each pixel is lit as a ball is, from the moon's side; thin edges let the light through --- */
const vkAL = { value: V(0, 1, 0) };
vkPuffMat; const vkAPuff = near => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: vkAU({ uFade: { value: 0 }, uAt: { value: V() }, uNr: { value: near }, uHill: { value: 1 }, uL: vkAL }),
  vertexShader: VK_A_HEAD + `attribute vec4 aP; attribute vec4 aQ; uniform float uNr, uHill; uniform vec3 uAt, uL; varying vec2 vU; varying vec4 vA; varying vec3 vL; varying float vG;
    void main(){ vU = vec2(position.x, position.y * 2. - 1.) * 1.08; vec3 c = aP.xyz + uAt; c.y -= aQ.w * (1. - uHill); c.x += sin(uTime * .05 + aQ.y * 40.) * .4; vec3 w_ = c; float in_ = vrPop(w_); vec3 e = c - cameraPosition; float d = length(e); vec3 f = e / d, r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); vec3 P = c + (r * vU.x * 1.22 + u * vU.y * .90) * aP.w; vG = P.y - aQ.x; vL = vec3(dot(uL, r), dot(uL, u), -dot(uL, f));
      vA = vec4(aQ.z * in_ * smoothstep(uNr * .16, uNr, d - aP.w * .25) * smoothstep(190., 120., d), aQ.y, aP.w, smoothstep(uNr * 2., uNr * .4, d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vA.x < .008) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: VK_A_HEAD + `uniform float uFade; varying vec2 vU; varying vec4 vA; varying vec3 vL; varying float vG;
    void main(){ float r2 = dot(vU, vU); if (r2 > 1.15) discard; vec2 q = vU * .115 * sqrt(vA.z * .28) + vA.y * vec2(7.1, 3.7); vec2 n = texture2D(uNoise, q + uTime * .0011).gb, m = texture2D(uNoise, q * 2.9 - uTime * .0016).gb; float e = (n.x - .5) * 1.35 + (m.y - .5) * .85, d = smoothstep(.98, .30, sqrt(r2) + e * .82); d *= smoothstep(0., 2.6, vG) * smoothstep(1.12, .86, r2);
      vec3 N = normalize(vec3(vU * 1.15 + (vec2(n.y, m.x) - .5) * 2.2, sqrt(max(1. - r2, 0.)) * .75 + .18)); float l = clamp(dot(N, vL) * .68 + .34, 0., 1.), back = pow(max(-vL.z, 0.), 3.) * (1. - d) * 1.5; l *= .72 + .5 * m.y;
      vec3 c = mix(vec3(.030, .042, .125), vec3(.30, .36, .60), smoothstep(.12, .95, l)) + vec3(.40, .46, .64) * (back * .55 + pow(l, 6.) * .45); c += vec3(.02, .16, .12) * max(N.y, 0.) * uTrip * .55 + vec3(.34, .15, .04) * max(-N.y - .1, 0.) * smoothstep(9., 2., vG) * .5; c = mix(c, c * (.62 + 1.0 * pal(vA.y * 3. + vU.y * .16 + uTime * .02)), .30 * uTrip * uGent);
      c *= mix(1., .62, vA.w); gl_FragColor = vec4(c, clamp(d * vA.x, 0., mix(.94, .50, vA.w)) * uFade); }` });
/* they cover each other, so the farthest goes first: the order is looked after a few times a second */
function vkASorted(L, near) {
  const g = vkQuad(L.length, [['aP', 4, i => L[i].slice(0, 4)], ['aQ', 4, i => L[i].slice(4, 8)]]), m = vkFree(g, vkAPuff(near), 9), P0 = Float32Array.from(g.attributes.aP.array), Q0 = Float32Array.from(g.attributes.aQ.array), n = L.length, id = Array.from({ length: n }, (_, i) => i), D = new Float32Array(n), far = (a, b) => D[b] - D[a]; let t = 0;
  m.order = (e, count) => { if (t-- > 0) return; t = 7; for (let i = 0; i < n; i++) D[i] = i < count ? Math.hypot(P0[i * 4] - e.x, P0[i * 4 + 1] - e.y, P0[i * 4 + 2] - e.z) : -1; id.sort(far); const P = g.attributes.aP, Q = g.attributes.aQ; for (let j = 0; j < n; j++) { const i = id[j] * 4, k = j * 4; for (let c = 0; c < 4; c++) { P.array[k + c] = P0[i + c]; Q.array[k + c] = Q0[i + c]; } } P.needsUpdate = Q.needsUpdate = true; g.instanceCount = count; }; return m;
}
vkMakeBanks = () => {
  const L = [], hi = VR.tier.id === 'high', per = vkAN(24, 7, 4), side = vkAN(5, 3, 2), ball = hi ? 6 : 1; for (let k = 0; k < SEG; k++) { const s0 = (k + .885) * segL();
    for (let i = 0; i < per; i++) { const s = s0 + mix(-15, 15, (i + R(.05, .95)) / per), c = course.at(s), l = R(-1, 1), w = l * (hi ? 11 : 8), r = hi ? R(2.3, 4.4) : R(3.2, 5.6), x = c.x + c.rx * w, z = c.z + c.rz * w, h = hump(s); L.push([x, c.y + h - r * .55 - (hi ? R(-.6, 4.6) * (1 - .35 * Math.abs(l)) : R(1.6, 3)) - Math.abs(w) * .13, z, r, vilH(x, z), R(), hi ? .82 : .74, h]); }
    for (let i = 0; i < side; i++) { const s = (k + R()) * segL(), c = course.at(s), l = R(20, 52) * (i % 2 ? -1 : 1), x = c.x + c.rx * l, z = c.z + c.rz * l, g = vilH(x, z), y = g + R(4, 15), a = R(TAU); for (let j = 0; j < ball; j++) { const r = hi ? R(3.4, 6.6) * (j ? .85 : 1.15) : R(6, 11), u = (j - (ball - 1) / 2) * 4.2; L.push([x + Math.cos(a) * u + R(-1, 1), hi ? y + R(-1.2, 1.6) - Math.abs(u) * .14 : g + r * .45 + R(1, 9), z + Math.sin(a) * u + R(-1, 1), r, g, R(), hi ? .66 : .5, 0]); } }
    /* thin wisps all along the way: what makes the air pass him by */
    if (hi) for (let i = 0; i < 9; i++) { const s = (k + (i + R()) / 9) * segL(), c = course.at(s), l = R(3.4, 9) * (i % 2 ? -1 : 1), r = R(1.3, 2.6); L.push([c.x + c.rx * l, c.y + R(-2.6, 2.4), c.z + c.rz * l, r, -99, R(), .20, .01]); } }
  L.sort((a, b) => (b[7] > 0) - (a[7] > 0)); const hill = L.filter(l => l[7] > 0).length; vkBanks = vkASorted(L, 6.5); vkBanks.visible = false; vkBanks.userData.all = L.length; vkBanks.userData.hill = hill; village.scene.add(vkBanks);
  const Q = [[0, -.55, 0, .95], [.9, -.62, -.3, .8], [-.85, -.6, -.42, .85], [.3, -.66, -1.05, .9], [-.5, -.7, -1.3, .8], [.6, -.6, .75, .8], [-.6, -.62, .7, .8], [1.5, -.8, -.9, .8], [-1.5, -.8, -.8, .8], [2.3, -.95, -.3, 1], [-2.4, -.95, -.2, 1], [.9, -.95, -2.1, 1.05], [-1.2, -1, -2.2, 1.05], [0, -.9, 1.9, 1]]; vkPerch = vkFree(vkQuad(Q.length, [['aP', 4, i => Q[i]], ['aQ', 4, () => [-99, R(), .9, 0]]]), vkAPuff(.7), 10); vkPerch.material.uniforms.uFade.value = 1; vkPerch.visible = false; village.scene.add(vkPerch);
};

/* --- snow in the air at three depths: far flakes, flakes that draw a line, and a few faint threads close by. With uSw it winds round his way --- */
const vkASnow = []; vkMakeStreaks = () => {
  const n = vkAN(1300, 130, 70), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: vkAU({ uO: { value: vkAir.o }, uR: { value: vkAir.r }, uF: { value: vkAir.f }, uGo: { value: 0 }, uK: { value: 0 }, uSw: { value: 0 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aS; uniform vec3 uO, uR, uF; uniform float uGo, uK, uSw; varying vec2 vU; varying vec4 vC;
      void main(){ vU = position.xy; float near = step(.93, aS.w), mid = step(.62, aS.w) * (1. - near), far = 1. - near - mid, z = mod(aS.z * 84. - uGo * (1.06 + fract(aS.w * 17.) * .3), 84.) - 26.; vec2 q = (aS.xy - vec2(.5, .44)) * (far * vec2(74., 46.) + mid * vec2(30., 20.) + near * vec2(11., 8.)); float l = max(length(q), .05); q *= max(1., (far * 9. + mid * 4. + near * 2.3) / l);
        q += vec2(sin(uTime * .9 + aS.x * 40.), cos(uTime * .7 + aS.y * 40.)) * .3; float an = uSw * (uTime * .55 + z * .045), c = cos(an), s = sin(an); q = mat2(c, s, -s, c) * mix(q, normalize(q) * (2.6 + 5.5 * fract(aS.x * 7.)), min(uSw, 1.) * mid * .8);
        float len = (far * .13 + mid * mix(.14, .42, fract(aS.w * 31.)) + near * 1.05) * max(uK, .12); vec3 P = uO + uR * q.x + vec3(0., q.y, 0.) + uF * (z + (position.y - .5) * len), e = P - cameraPosition; float d = length(e); vec3 sd = normalize(cross(uF, e)); P += sd * position.x * (far * .030 + mid * .014 + near * .005 + .0007 * d);
        vec3 col = mix(vec3(.70, .82, 1.), pal(aS.x * 2. + aS.y + uTime * .05) * 1.1, .5 * uTrip * step(.55, fract(aS.x * 13.))); vC = vec4(col, (far * .62 + mid * .62 + near * .20) * min(uK, 1.) * smoothstep(58., 34., z) * smoothstep(-26., -14., z) * smoothstep(1.5, 3.4, d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vC.w < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float x = 1. - vU.x * vU.x; gl_FragColor = vec4(vC.rgb * vC.w * x * x * smoothstep(0., .4, vU.y) * smoothstep(1., .75, vU.y) * .62, 1.); }' });
  const g = vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]); vkStreaks = vkFree(g, m, 12); village.scene.add(vkStreaks);
  const f = m.clone(); f.uniforms = vkAU({ uO: { value: V() }, uR: { value: V(1, 0, 0) }, uF: { value: V(0, 0, -1) }, uGo: { value: 0 }, uK: { value: 0 }, uSw: { value: 0 } }); const w = vkFree(g, f, 12); w.visible = false; forest.scene.add(w); vkASnow.push(w);
};

/* --- hoops: three strands of light that wind round each other, with sparks between them. They turn to gold when a present let go now will hit --- */
vkMakeHoops = () => {
  const W = TUNE.hitAcross, ns = vkAN(150, 90, 60), sp = vkAN(54, 24, 12), P = [], E = [], ix = [], v = () => P.length / 3, add = (x, y, z, a, b, c, d) => { P.push(x, y, z); E.push(a, b, c, d); };
  for (let j = 0; j < 3; j++) { const b = v(); for (let i = 0; i <= ns; i++) for (const s of [-1, 1]) add(i / ns, s, j / 3, 0, 0, 0, 0); for (let i = 0; i < ns; i++) { const q = b + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  { const b = v(); for (let i = 0; i <= 72; i++) for (const s of [-1, 1]) add(i / 72, s, 0, 1, 0, 0, 0); for (let i = 0; i < 72; i++) { const q = b + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  for (let i = 0; i < sp; i++) { const b = v(), r = [R(), R(), R()]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(x, y, 0, 2, ...r); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 4)); g.setIndex(ix);
  for (let i = 0; i < 3; i++) { const m = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uA: { value: 0 }, uHot: { value: 0 }, uSeed: { value: i * 2.1 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aE; uniform float uA, uHot, uSeed; varying vec2 vU; varying vec4 vC; const float W = ${W.toFixed(2)};
      vec3 at(float a, float ph){ float f = a * 7. + ph * 6.2832 + uTime * (.9 + .9 * uHot), k = .13 + .05 * sin(a * 3. + uTime * .7 + uSeed) + .05 * uHot; float r = W + cos(f) * k; return vec3(cos(a) * r, sin(a) * r, sin(f) * k); }
      void main(){ vec3 cold = vec3(.30, .62, 1.), gold = vec3(1., .60, .12); if (aE.x < .5) { float a = position.x * 6.28319; vec3 p = at(a, position.z), t = at(a + .02, position.z) - p; vec4 e = modelViewMatrix * vec4(p, 1.); vec3 te = normalize((modelViewMatrix * vec4(t, 0.)).xyz), s = normalize(cross(te, -normalize(e.xyz))); float d = length(e.xyz), w = max(.034 + .016 * uHot, d * .0016); e.xyz += s * position.y * w; vU = vec2(position.y, 0.);
          float run = .5 + .5 * sin(a * 5. - uTime * 2.2 + position.z * 6.28 + uSeed); vC = vec4(mix(mix(cold, vec3(.62, .40, 1.), run), mix(gold, vec3(1., .86, .45), run), uHot), uA * (.34 + .66 * run + .3 * uHot) * smoothstep(1.4, 5., d)); gl_Position = projectionMatrix * e; }
        else if (aE.x < 1.5) { float a = position.x * 6.28319, r = W + position.y * .62; vec4 e = modelViewMatrix * vec4(cos(a) * r, sin(a) * r, 0., 1.); vU = vec2(position.y, 1.); vC = vec4(mix(cold, gold, uHot), uA * mix(.12, .24, uHot) * smoothstep(1.4, 6., length(e.xyz))); gl_Position = projectionMatrix * e; }
        else { float k = fract(aE.w + uTime * mix(.16, .42, aE.z) * (1. + .5 * uHot)), a = (aE.y + uTime * (.03 + .03 * aE.z)) * 6.28319, r = W + (aE.z - .45) * mix(.5, 1.5, uHot) * k + .1; vec4 e = modelViewMatrix * vec4(cos(a) * r, sin(a) * r, (aE.w - .5) * .9 * k, 1.); float d = length(e.xyz); e.xy += position.xy * max(.030 * (1. - k) + .012, d * .0013); vU = position.xy; vC = vec4(mix(vec3(.62, .82, 1.), vec3(1., .80, .38), uHot), uA * sin(k * 3.1416) * (.55 + .45 * uHot) * smoothstep(1.4, 4., d)); gl_Position = projectionMatrix * e; vC.a += 2.; } }`,
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec4 vC; void main(){ float a = vC.a, k; if (a > 1.95) { a -= 2.; float d = dot(vU, vU); k = max(1. - d, 0.); k *= k; } else if (vU.y > .5) { float x = 1. - abs(vU.x); k = x * x * x; } else k = pow(max(1. - vU.x * vU.x, 0.), 1.5); gl_FragColor = vec4(vC.rgb * a * k * (1. - uFd), 1.); }' }));
    const h = vkFree(g, m, 20); h.visible = false; vkHoops.push(h); village.scene.add(h); }
};
{ const p0 = vkPlaceHoops; vkPlaceHoops = () => { p0(); for (const h of vkHoops) { const u = h.material.uniforms, w = u.uHot.value; h.hot = h.visible ? damp(h.hot || 0, w, 14, .0139) : 0; u.uHot.value = h.hot; } }; }

/* --- the dark chimneys call: a breath of warm light over each, and sparks that climb out of it --- */
const VK_A_BEAM = [SMALL_GLSL + 'attribute vec4 aP; uniform float uFar, uNr, uBm; varying vec2 vU; varying vec2 vA; void main(){ vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec3 f = w_ - cameraPosition; float z = length(f); vec3 r = normalize(cross(f, vec3(0., 1., 0.))); vU = vec2((uv.x - .5) * 4.4, uv.y * 13. - 1.8); vA = vec2(pk_ * aP.w * smoothstep(uFar, uFar * .55, z) * smoothstep(uNr * .3, uNr, z) * uBm, fract(aP.x * .37 + aP.z * .71)); gl_Position = projectionMatrix * viewMatrix * vec4(w_ + r * vU.x + vec3(0., vU.y, 0.), 1.); if (vA.x < .01) gl_Position = vec4(2., 2., 2., 1.); }',
  SMALL_GLSL + `uniform sampler2D uNoise; varying vec2 vU; varying vec2 vA; void main(){ float y = max(vU.y, 0.), x = vU.x + sin(y * .9 - uTime * .8 + vA.y * 9.) * .05 * y, w = .30 + .085 * y, q = x / w; float n = texture2D(uNoise, vec2(x * .10 + vA.y, y * .05 - uTime * .035)).g, m = texture2D(uNoise, vec2(x * .23 - vA.y, y * .09 - uTime * .075)).b; float col = exp(-q * q * 1.5) * exp(-y * .30) * smoothstep(-.1, .5, vU.y) * (.30 + 1.1 * n * m * 1.9) * smoothstep(11.2, 7., y);
    vec2 e = vU * vec2(1., 1.7); float d = length(e), mouth = exp(-d * d * 2.2) * .85 + exp(-d * 1.15) * .16, p = fract(uTime * .22 + vA.y), ring = exp(-pow((d - .5 - 1.5 * p) * 5., 2.)) * (1. - p) * p * 2.2;
    float sp = 0.; for (int i = 0; i < 2; i++) { float k = float(i), v = y * (.62 + .2 * k) - uTime * (.75 + .35 * k) + vA.y * 7., c = floor(v), h = fract(sin(c * 12.99 + k * 7.1 + vA.y * 50.) * 4375.5), h2 = fract(h * 57.3); vec2 g = vec2(x - (h - .5) * (.5 + .16 * y), (fract(v) - .3 - .4 * h2) / (.62 + .2 * k)); sp += exp(-dot(g, g) * mix(260., 520., h2)) * step(.35, h2); } sp *= smoothstep(9., 5., y) * smoothstep(.1, .8, y);
    vec3 c = vec3(1.25, .56, .12) * (col * .95 + mouth) + vec3(1.2, .78, .34) * ring * .35 + vec3(1.5, 1.05, .5) * sp * 1.1; gl_FragColor = vec4(c * vA.x, 1.); }`];

/* --- a present is down: a fountain of light out of the chimney, a slow ring over the roof, and the house glows --- */
const vkAFt = { P: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, -1)), i: 0, m: null }; { const w0 = wakeHouse; wakeHouse = h => { const r = w0(h); vkAFt.P[vkAFt.i = (vkAFt.i + 1) % 4].set(h.top.x, h.top.y + .1, h.top.z, 0); return r; }; }
function vkAFountain() {
  const n = vkAN(130, 36, 18), L = []; for (let s = 0; s < 4; s++) { for (let i = 0; i < n; i++) L.push([s, 0, R(), R(), R()]); L.push([s, 1, 0, 0, 0], [s, 2, 0, 0, 0], [s, 3, 0, 0, 0]); }
  const g = vkQuad(L.length, [['aK', 2, i => L[i].slice(0, 2)], ['aR', 3, i => L[i].slice(2)]]); vkAFt.m = vkFree(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uF: { value: vkAFt.P } }),
    vertexShader: VK_A_HEAD + `attribute vec2 aK; attribute vec3 aR; uniform vec4 uF[4]; varying vec2 vU; varying vec4 vC; varying float vK;
      void main(){ vec4 F = uF[int(aK.x + .5)]; float t = F.w; vec2 q = vec2(position.x, position.y * 2. - 1.); vU = q; vK = aK.y; vec3 c = F.xyz, col = vec3(1.2, .66, .16); float a = 0.; if (t < 0.) { gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.); return; }
        vec3 P; if (aK.y < .5) { float b = aR.x * .55, l = max(t - b, 0.), life = mix(1.1, 2.4, aR.z), th = aR.y * 6.2832 * 3., u = mix(5.2, 9.6, aR.z), sd = mix(.5, 2.5, fract(aR.y * 7.)); vec3 v = vec3(cos(th) * sd, u, sin(th) * sd); float dr = 1.15, k = (1. - exp(-l * dr)) / dr; P = c + v * k + vec3(0., -4.6 * l * l * .5, 0.); vec3 ve = v * exp(-l * dr) + vec3(0., -4.6 * l, 0.), e = P - cameraPosition; float d = length(e), sp = length(ve); vec3 dir = ve / max(sp, .01), s = normalize(cross(dir, e)); float w = max(.050 * mix(1., .4, l / life), d * .0011); P += s * q.x * w + dir * q.y * (w + sp * .022); a = step(b, t) * smoothstep(life, life * .45, l) * (.75 + .25 * sin(uTime * 9. + aR.y * 90.)); col = mix(vec3(1.3, .80, .28), .25 + pal(aR.y * 2. + uTime * .1) * 1.2, (.25 + .4 * l / life) * uTrip); }
        else if (aK.y < 1.5) { /* the ring */ float r = 1. + 7. * (1. - exp(-t * 1.3)); P = c + vec3(q.x * r, .3, q.y * r); a = .5 * smoothstep(0., .3, t) * exp(-t * 1.6); }
        else if (aK.y < 2.5) { /* the glow over the roof */ vec3 f = normalize(c - cameraPosition), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float R_ = 4.6; P = c + vec3(0., .4, 0.) + (r * q.x + u * q.y) * R_ - f * 1.2; a = .62 * smoothstep(0., .35, t) * exp(-t * .85); }
        else { /* the column */ vec3 f = c - cameraPosition, r = normalize(cross(f, vec3(0., 1., 0.))); float H = 11. * (1. - exp(-t * 2.6)); P = c + r * q.x * .85 + vec3(0., (q.y * .5 + .5) * H, 0.); a = .8 * smoothstep(0., .25, t) * exp(-t * 1.35); }
        float in_ = 1.; { vec3 w_ = c; in_ = vrPop(w_); } a *= smoothstep(1.6, 5., distance(P, cameraPosition)); vC = vec4(col, a * in_); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (a < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec4 vC; varying float vK; void main(){ float r = length(vU), k; if (vK < .5) { k = max(1. - r, 0.); k = k * k * 1.6; } else if (vK < 1.5) k = exp(-pow((r - .86) * 13., 2.)) + .12 * smoothstep(.9, .3, r) * step(r, .9); else if (vK < 2.5) { k = max(1. - r, 0.); k = k * k * .5 + pow(k, 7.) * .5; } else { float x = 1. - abs(vU.x), y = vU.y * .5 + .5; k = x * x * x * pow(1. - y, 1.3) * smoothstep(0., .06, y); } gl_FragColor = vec4(vC.rgb * vC.a * k, 1.); }' }), 21); village.scene.add(vkAFt.m);
}

/* --- ice glitter in the wake: every grain hangs where the runners left it, sinks a little and goes out --- */
const vkAWk = { m: null, P: new Float32Array(VK_TR * 6), part: { value: 0 } };
function vkAWake() {
  const n = vkAN(420, 90, 40), len = VK_TR * .4 - 1; vkAWk.m = vkFree(vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: vkAU({ uP: { value: vkAWk.P }, uPart: vkAWk.part, uGo: { value: 0 }, uK: { value: 0 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aS; uniform vec3 uP[${VK_TR * 2}]; uniform float uPart, uGo, uK; varying vec2 vU; varying vec4 vC; void main(){ vU = vec2(position.x, position.y * 2. - 1.); float L = ${len.toFixed(1)}, g = mod(uGo - aS.x * L, L), id = max((g - uPart) / .4 + 1., 0.), k = g / L; int i = int(min(id, ${VK_TR - 2}.)); float f = fract(id), sd = step(.5, aS.y); int o = sd > .5 ? 1 : 0; vec3 P = mix(uP[i * 2 + o], uP[i * 2 + 2 + o], f), h = fract(aS.yzw * vec3(17., 31., 13.)) - .5; P += h * vec3(.9, .7, .9) * (.25 + 1.7 * k); P.y -= k * k * 2.2;
      vec3 e = P - cameraPosition; float d = length(e), tw = pow(.5 + .5 * sin(uTime * (3. + 4. * aS.z) + aS.w * 60.), 5.); vec3 r = normalize(cross(e, vec3(0., 1., 0.))), u = normalize(cross(r, e)); P += (r * vU.x + u * vU.y) * max(mix(.018, .050, aS.w * aS.w) * (1. - .5 * k), d * .0012); vC = vec4(mix(vec3(.80, .92, 1.1), .3 + pal(aS.z * 2. + uTime * .06), .55 * uTrip), uK * (.22 + 1.3 * tw) * smoothstep(1., .6, k) * smoothstep(0., .04, k) * smoothstep(1.2, 3., d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float d = dot(vU, vU), k = max(1. - d, 0.), x = exp(-abs(vU.x) * 12.) * (1. - abs(vU.y)) + exp(-abs(vU.y) * 12.) * (1. - abs(vU.x)); gl_FragColor = vec4(vC.rgb * vC.a * (k * k * k + max(x, 0.) * .5), 1.); }' }), 12); vkAWk.m.visible = false; village.scene.add(vkAWk.m);
}
{ const d0 = vkDrawGlitter; vkDrawGlitter = () => { d0(); vkAWk.P.set(vkTr.P); vkAWk.part.value = Math.min(.4, vkTr.a.distanceTo(vkTr.last)); vkAWk.m.material.uniformsNeedUpdate = true; }; }

/* ---------- the end: a sea of cloud to the horizon, under the great moon ----------
   A wheel of rings round his place, fine near him and coarse far away. The moon stands before him, so the crests burn along their
   edges and the troughs lie in blue shade; where the cloud is thin the lit village and the aurora glimmer through. */
let vkASea = null, vkATow = null; const vkASeaU = { uRise: { value: 0 }, uC: { value: V() }, uL: vkAL, uMoon: null, uHz: vkHaze, uK: vkAK, uVa: { value: 1 } };
function vkASeaMake() {
  const hi = VR.tier.id === 'high', nr = vkAN(110, 56, 40), na = vkAN(220, 110, 80), P = new Float32Array((nr + 1) * (na + 1) * 3), ix = []; for (let i = 0, k = 0; i <= nr; i++) { const q = i / nr, r = i ? 1.6 + 3.2 * i * .22 + 1500 * Math.pow(q, 3.4) : 0; for (let j = 0; j <= na; j++, k += 3) { const a = (j + (i % 2) * .5) / na * TAU; P[k] = Math.cos(a) * r; P[k + 1] = 0; P[k + 2] = Math.sin(a) * r; if (i < nr && j < na) { const b = i * (na + 1) + j; ix.push(b, b + 1, b + na + 1, b + 1, b + na + 2, b + na + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(ix); vkASeaU.uMoon = Sky.u.uMoon;
  const NZ = `float nz(vec2 p){ return textureLod(uNoise, p, 0.).g; } float bil(vec2 p){ float q = min(abs(nz(p) * 2. - 1.) * 1.4, 1.); return 1. - (1. - q) * (1. - q); }
    float hg(vec2 p){ float far = smoothstep(500., 60., length(p - uC.xz)), b = smoothstep(.26, .68, nz(p * .00105 + uTime * .0006)); float h = 13. * b + (.35 + .85 * b) * (11. * bil(p * .0037 + uTime * .0007) + 5.2 * bil(p * .0096 - uTime * .0011) * (.4 + .6 * far)) + 1.7 * far * bil(p * .027 + uTime * .0018); return h - 15.; }`;
  vkASea = vkFree(g, new T.ShaderMaterial({ transparent: true, uniforms: vkAU(vkASeaU),
    vertexShader: VK_A_HEAD + `uniform float uRise; uniform vec3 uC; varying vec3 vP, vNr; varying float vH; ${NZ}
      void main(){ vec2 p = position.xz + uC.xz; float r = length(position.xz), e = max(1.1, r * .022), h = hg(p); vNr = vec3(h - hg(p + vec2(e, 0.)), e, h - hg(p + vec2(0., e))); vH = h; vP = vec3(p.x, uC.y + mix(-46., h, uRise), p.y); vP.y -= r * r * .0000055; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: VK_A_HEAD + `uniform vec3 uC, uL, uMoon, uHz; uniform float uK, uRise; varying vec3 vP, vNr; varying float vH;
      void main(){ vec3 e = vP - cameraPosition; float d = length(e); e /= d; float nf = smoothstep(260., 20., d); vec2 a = texture2D(uNoise, vP.xz * .031 + uTime * .0012).gb, b = texture2D(uNoise, vP.xz * .131 - uTime * .0022).gb; vec3 n = normalize(normalize(vNr) + vec3(a.x - .5, 0., a.y - .5) * .75 + vec3(b.x - .5, 0., b.y - .5) * .55 * nf);
        vec3 mh = normalize(vec3(uMoon.x, .34, uMoon.z)); float l = clamp(dot(n, mh) * .75 + .28, 0., 1.), up = smoothstep(-13., 13., vH + (a.x - .5) * 7.), az = max(dot(normalize(vec3(e.x, 0., e.z)), normalize(vec3(uMoon.x, 0., uMoon.z))), 0.), wd = pow(az, 5.), rim = pow(1. - clamp(dot(n, -e), 0., 1.), 3.);
        vec3 c = mix(vec3(.013, .020, .070), vec3(.135, .180, .40), l * (.30 + .70 * up)); c += vec3(.55, .56, .60) * pow(l, 3.) * up * (.10 + .75 * wd) + vec3(.95, .86, .66) * rim * up * (.05 + .75 * wd) * smoothstep(.25, .8, l + .25);
        /* light on the crests toward the moon, broken up like a path on water */
        c += vec3(1., .88, .62) * pow(az, 60.) * pow(clamp(dot(n, normalize(mh - e)), 0., 1.), 14.) * up * .9;
        c += (vec3(.02, .26, .17) * (.5 + .5 * sin(vP.x * .02 + vP.z * .013 + uTime * .06)) + vec3(.13, .05, .27) * (.5 - .5 * sin(vP.x * .017 - vP.z * .021 + uTime * .05))) * n.y * (.25 + .5 * up) * uK * .62;
        /* and below, where it is thin, the lights of the valley */
        float th = smoothstep(-4., -15., vH + (b.y - .5) * 5.), v1 = texture2D(uNoise, vP.xz * .0052 + .3).g; c += vec3(1., .46, .13) * th * smoothstep(.40, .66, v1) * (.10 + .75 * smoothstep(.52, .80, b.x)) * .9;
        c = mix(c, uHz * 1.1 + vec3(.05, .06, .11) * (1. + 2.2 * wd), smoothstep(260., 1300., d) * .92); gl_FragColor = vec4(c, smoothstep(1500., 1050., d)); }` }), -5); vkASea.visible = false; village.scene.add(vkASea);
  /* towers of cloud on the horizon, and three veils that drift before the moon */
  if (!hi) return; const L = [], keep = seed; seed = 4242; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + R(-.2, .2), D = R(170, 330), w = R(.8, 1.5); if (Math.abs(Math.cos(a)) > .93) continue; for (let i = 0; i < 9; i++) { const u = R(-1, 1), y = Math.pow(R(), 1.3); L.push([Math.sin(a) * D + Math.cos(a) * u * 34 * w * (1 - y * .7), -9 + y * 46 * w, -Math.cos(a) * D + Math.sin(a) * u * 34 * w * (1 - y * .7), mix(19, 9, y) * w, -99, R(), .92, 0]); } }
  for (let i = 0; i < 26; i++) { const a = R(TAU), D = R(26, 90); L.push([Math.sin(a) * D, R(-9.5, -5), -Math.cos(a) * D, R(4, 8), -99, R(), .5, 0]); } seed = keep; vkATow = vkASorted(L, 3); vkATow.material.uniforms.uFade.value = 0; vkATow.visible = false; village.scene.add(vkATow);
}
function vkASeaStep(dt) {
  const on = !!VR.im && scene === village.scene && (G.mode === 'moon' || G.mode === 'end'), sh = on && Mn.sh, U_ = vkASeaU; if (vkSeaW && on) vkSeaW.visible = false; vkASea.visible = on; if (vkATow) vkATow.visible = on; if (!on) return; const e = VR.me.eye, s = sleigh.root.position; U_.uRise.value = Mn.sh ? 1 : sstep(.2, 3.6, Mn.t);
  U_.uC.value.set(e.x, Mn.sh ? Mn.c.y - 6.2 : s.y - 13, e.z); vkASea.position.set(0, 0, 0); if (vkATow) { const u = vkATow.material.uniforms; u.uFade.value = damp(u.uFade.value, sh ? 1 : 0, 1.5, dt); u.uAt.value.set(e.x, U_.uC.value.y, e.z); vkA1.copy(e).sub(u.uAt.value); vkATow.order(vkA1, vkATow.geometry.attributes.aP.count); }
}
const vkA1 = V();

/* ---------- the take-off: snow thrown up by the runners, and then the woods from above, tree by tree, to the edge of the night ---------- */
let vkATop = null, vkAFlo = null, vkAPl = null; const vkAPlu = { uZ: { value: 0 }, uV: { value: 0 }, uOn: { value: 0 } };
function vkATakeoff() {
  const n = vkAN(26, 12, 8); vkAPl = vkFree(vkQuad(n, [['aP', 4, i => [i, R(), R(), R()]]]), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: vkAU({ ...vkAPlu, uX: { value: V(STOCKS.x, groundH(STOCKS.x, STOCKS.z), STOCKS.z) } }),
    vertexShader: VK_A_HEAD + 'attribute vec4 aP; uniform float uZ, uV, uOn; uniform vec3 uX; varying vec2 vU; varying vec2 vA; void main(){ vU = vec2(position.x, position.y * 2. - 1.); float z = uX.z - .6 - aP.x * 1.35, k = (z - uZ - .8) / (6. + uV * .55), sd = aP.y < .5 ? -1. : 1.; vec3 c = vec3(uX.x + sd * (.7 + 1.5 * k * aP.z), uX.y + .15 + k * (1.5 - .75 * k) * (.7 + aP.w), z + (aP.z - .5)); float r = .35 + 1.7 * k; vec3 w_ = c; float in_ = vrPop(w_); vec3 f = normalize(c - cameraPosition), s = normalize(cross(f, vec3(0., 1., 0.))), u = cross(s, f); vA = vec2(uOn * in_ * smoothstep(0., .08, k) * smoothstep(1.2, .3, k) * smoothstep(1.2, 4., distance(c, cameraPosition)), aP.y * 7. + aP.z); gl_Position = projectionMatrix * viewMatrix * vec4(c + (s * vU.x + u * vU.y) * r, 1.); if (vA.x < .01) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec2 vA; void main(){ vec2 n = texture2D(uNoise, vU * .12 + vA.y * vec2(3.1, 1.7)).gb, m = texture2D(uNoise, vU * .5 + vA.y).gb; float r = length(vU), d = smoothstep(1., .1, r + (n.x - .5) * 1.3 + (m.y - .5) * .8); vec3 c = mix(vec3(.12, .17, .38), vec3(.62, .70, .95), clamp(vU.y * .5 + .5 + (m.x - .5), 0., 1.)); c = mix(c, c * (.6 + .9 * pal(vA.y + uTime * .03)), .3 * uTrip); gl_FragColor = vec4(c, d * vA.x * .55 * smoothstep(1., .7, r)); }' }), 9); vkAPl.visible = false; forest.scene.add(vkAPl);
  /* firs from above: three skirts and a cap of snow each */
  const fir = new T.BufferGeometry(), P = [], C = [], ix = [], ring = (y, r, s, c, k) => { const b = P.length / 3; for (let i = 0; i < s; i++) { const a = (i + k) / s * TAU, q = r * (i % 2 ? .78 : 1); P.push(Math.cos(a) * q, y - (i % 2 ? 0 : .10 * r), Math.sin(a) * q); C.push(c); } return b; }; for (let t = 0; t < 4; t++) { const y0 = .06 + t * .23, r = .30 * (1 - t * .22), a = ring(y0, r, 10, .22, t * .5), b = ring(y0 + .10, r * .55, 10, 1, t * .5), top = P.length / 3; P.push(0, y0 + .36, 0); C.push(.75); for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; ix.push(a + i, b + i, a + j, a + j, b + i, b + j, b + i, top, b + j); } }
  fir.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fir.setAttribute('aK', new T.Float32BufferAttribute(C, 1)); fir.setIndex(ix); fir.computeVertexNormals(); const keep = seed; seed = 991; const N = vkAN(1700, 420, 0), S = []; let guard = 0; while (S.length < N && guard++ < N * 8) { const z = -58 - Math.pow(R(), 1.35) * 460, x = STOCKS.x + R(-1, 1) * (52 - z * .62), y = fbm(x * .011 + 3, z * .011 + 8, 3); if (R() > .25 + 1.15 * y) continue; S.push([x, z, R(6.5, 13) * (.7 + .6 * y), R()]); }
  const lit = vkAFlat(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: vkAU({ uHz: vkHaze, uL: vkAL, uK: vkAK }), vertexShader: VK_A_HEAD + 'attribute vec4 aS; attribute float aK; uniform vec3 uL; varying vec4 vC; varying vec3 vP; void main(){ float a = aS.w * 40., c = cos(a), s = sin(a), y = 0.; vec3 p = position * aS.z, n = normal; p.xz = mat2(c, s, -s, c) * p.xz; n.xz = mat2(c, s, -s, c) * n.xz; vP = vec3(aS.x, -2. + 5. * (textureLod(uNoise, aS.xy * .0028, 0.).g - .5), aS.y) + p; float l = clamp(dot(normalize(n), uL) * .5 + .5, 0., 1.); vC = vec4(aK, l, aS.w, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: VK_A_HEAD + 'uniform vec3 uHz; uniform float uK; varying vec4 vC; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition), sn = smoothstep(.35, .75, vC.x + (texture2D(uNoise, vP.xz * .35 + vP.y * .2).b - .5) * .7); vec3 c = mix(vec3(.030, .070, .105), vec3(.40, .52, .82), sn) * (.35 + .95 * vC.y) * (.55 + .45 * vC.w); c += (vec3(.03, .30, .20) + .18 * pal(vC.z + vP.z * .006 + uTime * .02)) * sn * uK * .38; vec3 hz = pow(max(uHz * 1.1, 0.), vec3(.4545)); c = mix(c, hz, smoothstep(120., 470., d) * .9); gl_FragColor = vec4(c * (1. - uFd), 1.); }' }));
  if (N) { const g = new T.InstancedBufferGeometry(); g.index = fir.index; for (const k of ['position', 'normal', 'aK']) g.setAttribute(k, fir.attributes[k]); const a = new Float32Array(S.length * 4); S.forEach((s, i) => a.set(s, i * 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = S.length; vkATop = vkFree(g, lit, 0); vkATop.visible = false; forest.scene.add(vkATop); } seed = keep;
  const q = new T.PlaneGeometry(900, 640, 60, 44); q.rotateX(-Math.PI / 2); q.translate(STOCKS.x, 0, -372); vkAFlo = vkFree(q, vkAFlat(new T.ShaderMaterial({ transparent: true, uniforms: vkAU({ uHz: vkHaze, uK: vkAK }), vertexShader: VK_A_HEAD + 'varying vec3 vP; void main(){ vP = position; vP.y = -2.3 + 5. * (textureLod(uNoise, vP.xz * .0028, 0.).g - .5); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: VK_A_HEAD + 'uniform vec3 uHz; uniform float uK; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition), a = texture2D(uNoise, vP.xz * .019).g, b = texture2D(uNoise, vP.xz * .11).b; vec3 c = mix(vec3(.13, .19, .40), vec3(.34, .44, .74), clamp(a * .7 + b * .5, 0., 1.)); c += (vec3(.02, .24, .17) + .14 * pal(a * 1.5 + vP.z * .006 + uTime * .02)) * uK * .45; vec3 hz = pow(max(uHz * 1.1, 0.), vec3(.4545)); c = mix(c, hz, smoothstep(120., 470., d) * .92); gl_FragColor = vec4(c * (1. - uFd), smoothstep(-52., -72., vP.z)); }' })), -4); vkAFlo.visible = false; if (N) forest.scene.add(vkAFlo);
}
function vkATakeStep(dt) {
  const f = G.mode === 'launch' && scene === forest.scene; vkAPl.visible = f; const far = f && !!VR.im && Lq.t > 1.7; if (vkATop) { vkATop.visible = far; vkAFlo.visible = far; } if (!f) return; vkAPlu.uZ.value = Lq.z; vkAPlu.uV.value = Lq.v || 0; vkAPlu.uOn.value = sstep(1.9, 2.4, Lq.t) * sstep(7.5, 6, Lq.t);
}

/* ---------- all of it is made with the rest of the flight, and looked after once a frame ---------- */
{ const l0 = vkFlyLoad; vkFlyLoad = () => {
  l0(); const S = vkAStars(), C = vkACurtains(); vkASets.stars = S; vkASets.cloth = C; [forest.scene, village.scene].forEach((sc, i) => { S[i].userData.halo = 1; sc.add(S[i], C[i]); }); vkAFountain(); vkAWake(); vkASeaMake(); vkATakeoff();
  if (vkBeams) { const m = vkBeams.material; vkBeams.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: Object.assign({}, m.uniforms, { uFar: { value: 95 } }), vertexShader: VK_A_BEAM[0], fragmentShader: VK_A_BEAM[1] }); }
}; }
{ const d0 = draw; draw = dt => {
  d0(dt); if (!vkASets.stars) return; const vil = scene === village.scene, i = vil ? 1 : 0, night = sstep(.6, 1, U.uSnow.value), on = !!VR.im && night > .01, e = VR.im ? VR.me.eye : camera.position; vkAInk.value = VR.im ? 0 : 1; vkAFd.value = Post.fin.uniforms.uFade.value; vkAK.value = sstep(.3, 1, U.uTrip.value) * night;
  for (let k = 0; k < 2; k++) { vkASets.stars[k].visible = on && k === i; vkASets.cloth[k].visible = on && k === i && vkAK.value > .01; } vkASets.stars[0].px.value = VR.eyeH || 1700;
  for (const p of vkAFt.P) if (p.w >= 0) { p.w += dt; if (p.w > 5) p.w = -1; } vkAFt.m.visible = vil && vkAFt.P.some(p => p.w >= 0);
  const L = vkAL.value; if (Mn.sh && (G.mode === 'moon' || G.mode === 'end')) L.set(Mn.dir.x * .8, .5, Mn.dir.z * .8).normalize(); else L.copy(Sky.u.uMoon.value).addScaledVector(vkUpY, .35).normalize();
  if (vkBanks && vkBanks.visible) vkBanks.order(e, VR.im ? vkBanks.userData.all : vkBanks.userData.hill); vkAWk.m.visible = vkGlit.visible; { const u = vkAWk.m.material.uniforms; u.uGo.value = vkAir.go; u.uK.value = vkGlit.material.uniforms.uK.value; }
  vkASeaStep(dt); vkATakeStep(dt);
  /* the take-off: flakes that wind round his way, faster as he runs */
  { const w = vkASnow[0], f = G.mode === 'launch' && scene === forest.scene; w.visible = f && (VR.im || VR.tier.id === 'high'); if (f) { const u = w.material.uniforms, v = Lq.v || 0; u.uGo.value += v * dt; u.uO.value.copy(sleigh.root.position); u.uK.value = damp(u.uK.value, clamp(v / 9 + .15), 2, dt); u.uSw.value = sstep(.6, 3, Lq.t) * 1.0; } }
}; }
