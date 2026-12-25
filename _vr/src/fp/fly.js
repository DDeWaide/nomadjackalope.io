/* ---------- The sleigh ride: from its bench, as a giant over the valley, and in the chest ----------
   The flat game flies the sleigh along a rail in the air, and its rules stay as they are: steer left and right, let a present go
   while the aim, eight metres ahead, lies over a chimney. This file gives that a body, hands, and air to fly through.
   In first person nothing in his view rolls or pitches. The sleigh leans round him, by eight degrees at the most. */
vkFirst.by = vkFirst.by || {};
const vkRiding = () => VR.persp === 'first', VK_LEAN = .14, vkUpY = V(0, 1, 0), vkZ1 = V(0, 0, 1), vkLim = (x, a) => clamp(x, -a, a), vkSoft = (v, a, b) => Math.sign(v) * clamp((Math.abs(v) - a) / (b - a)), vkEase = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const vkTierN = (h, m, l) => VR.tier.id === 'high' ? h : VR.tier.id === 'mid' ? m : l, vkHill = () => vkRiding() ? .42 : VR.im ? .7 : .45 * vkEase(7, 0, F.alt);

/* --- the game's own path, tamed for someone who sits in it: lower hills of air, no barrel roll --- */
const vkBow = (x, a) => a * Math.tanh(x / a), vkSl0 = {}, vkSl1 = {}, vkSlope = s => (course.at(s + .8, vkSl1).y - course.at(s - .8, vkSl0).y + (hump(s + .8) - hump(s - .8)) * vkHill()) / 1.6;   /* leans to a limit and never knocks against it */
{ const at0 = sleighAt; sleighAt = (d, o) => { const q = at0(d, o); q.y -= hump(F.s + d) * (1 - vkHill()) + (VR.im ? 0 : 1.4); if (vkRiding()) { q.roll = vkBow(F.roll, VK_LEAN); q.pitch = vkBow(-Math.atan(vkSlope(F.s + d) + (F.vy || 0) * .03) * .8, VK_LEAN); q.rot += F.v * .028 - vkLim(F.v * .012, .09); q.y -= F.alt * .6; } return q; }; }
{ const h0 = hopY; hopY = t => vkRiding() && t < 2.34 ? h0(t) * .45 : h0(t); }
{ const l0 = stepLaunch; stepLaunch = dt => { l0(dt); if (vkRiding() && G.mode === 'launch') sleigh.root.rotation.x = vkLim(sleigh.root.rotation.x, VK_LEAN); }; }

/* --- the ending: a round in front of the moon. The flat game turns the team about at the edge of the screen, where nobody sees it.
       Here it flies an oval that never leaves the chest, every reindeer on the same line --- */
const vkOval = { a: 12.2, b: 7.4, L: 0, T: new Float32Array(161) };
{ let L = 0, x = 0, z = -vkOval.b; for (let i = 1; i <= 160; i++) { const th = i / 160 * TAU, X = Math.sin(th) * vkOval.a, Z = -Math.cos(th) * vkOval.b; L += Math.hypot(X - x, Z - z); x = X; z = Z; vkOval.T[i] = L; } vkOval.L = L; }
const vkH = V(), vkR = V(), vkSpot = { x: 0, y: 0, z: 0, rot: 0, pitch: 0, roll: 0 };
function vkRound(s) { /* s metres along the oval. 0 is its nearest point, flying to the right */
  const O = vkOval, l = ((s % O.L) + O.L) % O.L; let a = 0, b = 160; while (b - a > 1) { const m = a + b >> 1; if (O.T[m] > l) b = m; else a = m; } const th = (a + (l - O.T[a]) / (O.T[b] - O.T[a])) / 160 * TAU;
  const X = Math.sin(th) * O.a, D = 31 - Math.cos(th) * O.b, dx = Math.cos(th) * O.a, dd = Math.sin(th) * O.b, w = 1 / Math.hypot(dx, dd), q = vkSpot;
  q.x = Mn.c.x + vkH.x * D + vkR.x * X; q.z = Mn.c.z + vkH.z * D + vkR.z * X; q.y = Mn.c.y + 6 + Math.sin(th * 2 + .4) * 1.3; q.rot = Math.atan2(vkR.x * dx + vkH.x * dd, vkR.z * dx + vkH.z * dd); q.pitch = -Math.cos(th * 2 + .4) * 2.6 * w; q.roll = -.16; return q;
}
const vkOn = d => vkRound(vkOn.s + d); vkOn.s = 0;
{ const m0 = stepMoon; stepMoon = dt => {
  if (!Mn.sh) { m0(dt); if (!Mn.sh) { if (vkRiding()) sleigh.root.rotation.x = vkLim(sleigh.root.rotation.x, VK_LEAN); return; } }
  Mn.t += dt; const t = Mn.t, u = Sky.u, f = Mn.dir; vkH.set(f.x, 0, f.z).normalize(); vkR.set(-vkH.z, 0, vkH.x); { const big = vkRiding(); u.uMoon.value.set(vkH.x, big ? .33 : .2, vkH.z).normalize(); } vkOn.s = -vkOval.L * .27 + t * 6.6; const o = vkOn(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, o.roll, 'YXZ'); placeTeam(dt, vkOn, 1, 9);
  if (t > 3.6 && G.mode === 'moon') finish(); sit(dt, 1); if (Math.random() < dt * 30) { const q = sleigh.root.localToWorld(_v.set(MR(-.6, .6), MR(.2, 1), -1.7)); Bits.one(4, q.x, q.y, q.z, MR(-.4, .4), MR(-1, 0), MR(-.4, .4), MR(.1, .2), 2.2, glowPal(2.4)); } F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 8); laughNow(); man.jolly = 1.2; } stepGifts(dt); stepVillage(dt); }; }

/* ---------- the air ---------- */
const vkAir = { go: 0, k: 0, o: V(), r: V(1, 0, 0), f: V(0, 0, 1), jingle: 1 }, vkC0 = {}, vkM4 = new T.Matrix4();
const vkQuad = (n, make) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, size, f] of make) { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(f(i), i * size); g.setAttribute(k, new T.InstancedBufferAttribute(a, size)); } g.instanceCount = n; return g; };
const vkFree = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.vkR = -1; o.userData.halo = 1; return o; };
let vkStreaks = null, vkBanks = null, vkPerch = null, vkGlit = null, vkSeaW = null, vkBeams = null; const vkHoops = [], vkNext = [null, null, null], vkFar = [0, 0, 0];

/* flakes and small stars that stand still in the air and are drawn long by his speed */
function vkMakeStreaks() {
  const n = vkTierN(260, 130, 70), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: smallU({ uO: { value: vkAir.o }, uR: { value: vkAir.r }, uF: { value: vkAir.f }, uGo: { value: 0 }, uK: { value: 0 } }),
    vertexShader: SMALL_GLSL + `attribute vec4 aS; uniform vec3 uO, uR, uF; uniform float uGo, uK; varying vec2 vU; varying vec3 vC; varying float vA;
      void main(){ vU = position.xy; float z = mod(aS.z * 72. - uGo * (1.12 + aS.w * .4), 72.) - 24., len = mix(.4, 1.9, aS.w * aS.w) * uK; vec2 q = (aS.xy - vec2(.5, .42)) * vec2(46., 24.); q *= max(1., 3.1 / max(length(q), .05));
        vec3 P = uO + uR * q.x + vec3(0., q.y, 0.) + uF * (z + (position.y - .5) * len), e = P - cameraPosition; float d = length(e); vec3 s = normalize(cross(uF, e)); P += s * position.x * (.007 + .0014 * d);
        vC = mix(vec3(.72, .84, 1.), pal(aS.x * 2. + aS.y + uTime * .05) * 1.15, .62 * uTrip * step(.35, aS.w)); vA = uK * smoothstep(48., 26., z) * smoothstep(-24., -12., z) * smoothstep(1.6, 5., d) * mix(.45, 1.05, aS.w); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec3 vC; varying float vA; void main(){ float a = 1. - abs(vU.x); a *= a * smoothstep(0., .5, vU.y) * smoothstep(1., .82, vU.y); gl_FragColor = vec4(vC * a * vA, 1.); }' });
  vkStreaks = vkFree(vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]), m, 12); village.scene.add(vkStreaks);
}

/* cloud: soft puffs with moonlight on their tops. Every hill of air the rail climbs is a bank of them now, and more lie along the valley */
const vkPuffMat = near => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uFade: { value: 0 }, uAt: { value: V() }, uNr: { value: near }, uHill: { value: 1 } }),
  vertexShader: SMALL_GLSL + `attribute vec4 aP; attribute vec4 aQ; uniform float uNr, uHill; uniform vec3 uAt; varying vec2 vU; varying float vA, vS, vG;
    void main(){ vU = vec2(position.x, position.y * 2. - 1.); vS = aQ.y; vec3 c = aP.xyz + uAt; c.y -= aQ.w * (1. - uHill); c.x += sin(uTime * .05 + aQ.y * 40.) * .5; vec3 w_ = c; float in_ = vrPop(w_); vec3 e = c - cameraPosition; float d = length(e); vec3 f = e / d, r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); vec3 P = c + (r * vU.x * 1.5 + u * vU.y * .82) * aP.w; vG = P.y - aQ.x; vA = aQ.z * in_ * smoothstep(uNr * .25, uNr, d - aP.w * .35) * smoothstep(150., 90., d); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: SMALL_GLSL + `uniform sampler2D uNoise; uniform float uFade; varying vec2 vU; varying float vA, vS, vG;
    void main(){ vec2 q = vU * .16 + vS * vec2(7.1, 3.7); float n = texture2D(uNoise, q + uTime * .0014).g * .62 + texture2D(uNoise, q * 2.7 - uTime * .002).b * .38, r = length(vU * vec2(1., 1.12)); float a = smoothstep(1.02, .34, r + (n - .46) * 1.25); a *= a * smoothstep(1., .82, r) * smoothstep(.1, 3.2, vG);
      float top = smoothstep(-.75, .8, vU.y + (n - .5) * 1.9); vec3 c = mix(vec3(.17, .21, .46), vec3(.62, .70, 1.06), top * top); c += vec3(.50, .54, .66) * smoothstep(.55, 1., top) * smoothstep(.42, .72, n) * .6; vec3 p = pal(vS * 3. + vU.y * .16 + uTime * .02); c = mix(c, c * (.55 + 1.25 * p), .55 * uTrip); gl_FragColor = vec4(c, a * vA * uFade); }` });
function vkMakeBanks() {
  const L = [], per = vkTierN(12, 7, 4), side = vkTierN(6, 3, 2); for (let k = 0; k < SEG; k++) { const s0 = (k + .885) * segL(); for (let i = 0; i < per; i++) { const s = s0 + mix(-12, 12, (i + R(.1, .9)) / per), c = course.at(s), l = R(-8, 8), r = R(3.2, 5.6), x = c.x + c.rx * l, z = c.z + c.rz * l, h = hump(s); L.push([x, c.y + h - r * .72 - R(1.6, 3) - Math.abs(l) * .16, z, r, vilH(x, z), R(), .74, h]); }
    for (let i = 0; i < side; i++) { const s = (k + R()) * segL(), c = course.at(s), l = R(19, 46) * (i % 2 ? -1 : 1), r = R(6, 11), x = c.x + c.rx * l, z = c.z + c.rz * l, g = vilH(x, z); L.push([x, g + r * .45 + R(1, 9), z, r, g, R(), .5, 0]); } }
  L.sort((a, b) => (b[7] > 0) - (a[7] > 0)); const hill = L.filter(l => l[7] > 0).length;
  vkBanks = vkFree(vkQuad(L.length, [['aP', 4, i => L[i].slice(0, 4)], ['aQ', 4, i => L[i].slice(4, 8)]]), vkPuffMat(10), 9); vkBanks.visible = false; vkBanks.userData.all = L.length; vkBanks.userData.hill = hill; village.scene.add(vkBanks);
  /* and one small cloud to stand on, from which the end is seen */
  const Q = [[0, -.55, 0, .95], [.9, -.62, -.3, .8], [-.85, -.6, -.42, .85], [.3, -.66, -1.05, .9], [-.5, -.7, -1.3, .8], [.6, -.6, .75, .8], [-.6, -.62, .7, .8], [1.5, -.8, -.9, .8], [-1.5, -.8, -.8, .8]]; vkPerch = vkFree(vkQuad(Q.length, [['aP', 4, i => Q[i]], ['aQ', 4, () => [-99, R(), .9, 0]]]), vkPuffMat(.7), 10); vkPerch.material.uniforms.uFade.value = 1; vkPerch.visible = false; village.scene.add(vkPerch);
}

/* two bands of glitter that the runners leave in the air */
const VK_TR = 56, vkTr = { P: new Float32Array(VK_TR * 6), last: V(1e9, 0, 0), a: V(), b: V() };
function vkMakeGlitter() {
  const g = new T.BufferGeometry(), n = VK_TR * 4, E = new Float32Array(n * 3), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(n * 3), 3)); for (let r = 0; r < 2; r++) for (let i = 0; i < VK_TR; i++) for (let e = 0; e < 2; e++) { const v = (r * VK_TR + i) * 2 + e; E[v * 3] = e * 2 - 1; E[v * 3 + 1] = i / (VK_TR - 1); E[v * 3 + 2] = r; if (i < VK_TR - 1 && e === 0) ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setAttribute('aE', new T.BufferAttribute(E, 3)); g.setIndex(ix);
  vkGlit = vkFree(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: smallU({ uK: { value: 0 }, uGo: { value: 0 } }),
    vertexShader: SMALL_GLSL + 'attribute vec3 aT, aE; varying vec3 vE; void main(){ vE = aE; vec3 P = position, e = P - cameraPosition; P.y -= aE.y * aE.y * 1.5; P += normalize(cross(aT + vec3(0., 0., 1e-4), e)) * aE.x * mix(.05, .55, sqrt(aE.y)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }',
    fragmentShader: SMALL_GLSL + 'uniform sampler2D uNoise; uniform float uK, uGo; varying vec3 vE; void main(){ float x = abs(vE.x), a = vE.y, s = a * 22. - uGo; vec3 p = pal(a * .7 + vE.z * .33 - uTime * .08); float core = exp(-x * x * 5.) * exp(-a * 5.) * .34; float g = texture2D(uNoise, vec2(s * .11, vE.x * .13 + vE.z * .5)).r, tw = .5 + .5 * sin(uTime * 5. + g * 90.); float gl = smoothstep(.62, .80, g) * (1. - x * x) * exp(-a * 1.3) * (.35 + .65 * tw); gl_FragColor = vec4((mix(vec3(1., .74, .36), p, .5 * uTrip) * core * .55 + (vec3(.6) + p) * gl * 1.15) * uK * smoothstep(1., .8, a), 1.); }' }), 11); vkGlit.visible = false; village.scene.add(vkGlit);
}
function vkDrawGlitter() {
  const Q = vkTr, P = Q.P, a = Q.a.set(-.56, .06, -1.5), b = Q.b.set(.56, .06, -1.5); sleigh.root.updateMatrixWorld(); a.applyMatrix4(sleigh.root.matrixWorld); b.applyMatrix4(sleigh.root.matrixWorld); const far = a.distanceTo(Q.last); if (far > 6) { for (let i = 0; i < VK_TR; i++) { a.toArray(P, i * 6); b.toArray(P, i * 6 + 3); } Q.last.copy(a); } else if (far > .4) { P.copyWithin(6, 0, (VK_TR - 1) * 6); Q.last.copy(a); } a.toArray(P, 0); b.toArray(P, 3);
  const A = vkGlit.geometry.attributes, X = A.position.array, D = A.aT.array; for (let r = 0; r < 2; r++) for (let i = 0; i < VK_TR; i++) { const s = i * 6 + r * 3, q = Math.min(i + 1, VK_TR - 1) * 6 + r * 3, w = Math.max(i - 1, 0) * 6 + r * 3, v = (r * VK_TR + i) * 6; for (let c = 0; c < 3; c++) { X[v + c] = X[v + 3 + c] = P[s + c]; D[v + c] = D[v + 3 + c] = P[w + c] - P[q + c]; } } A.position.needsUpdate = A.aT.needsUpdate = true;
}

/* hoops of light, first person only: the rule made visible. Eight metres before a chimney is where the aim lies over it, and the hoop
   is just as wide as the rule is kind. Through the hoop, let go, and the present is in */
function vkMakeHoops() {
  const W = TUNE.hitAcross.toFixed(2); for (let i = 0; i < 3; i++) { const h = vkFree(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: smallU({ uA: { value: 0 }, uHot: { value: 0 } }), vertexShader: 'varying vec2 vP; varying float vN; void main(){ vP = position.xy; vec4 e = modelViewMatrix * vec4(position, 1.); vN = smoothstep(.6, 3.6, length(e.xyz)); gl_Position = projectionMatrix * e; }',
    fragmentShader: SMALL_GLSL + `uniform float uA, uHot; varying vec2 vP; varying float vN; void main(){ float r = length(vP), a = atan(vP.y, vP.x), e = abs(r - ${W}), w = fwidth(r) * 1.1 + mix(.06, .024, uHot), l = smoothstep(w * 1.8, w * .5, e), d = mix(smoothstep(-.25, .25, sin(a * 14. + uTime * 1.1)) * .75 + .25, 1., uHot), g = exp(-e * 2.8) * .11, in_ = smoothstep(${W}, 0., r); vec3 c = mix(vec3(.46, .74, 1.20), vec3(1.30, .66, .08), uHot); float st = pow(max(0., cos(a * 7. - uTime * .6)), 60.) * exp(-e * 5.) * .8; float A = (l * d * .92 + st * .5 + g * (.8 + uHot) + in_ * uHot * .05) * uA * vN * smoothstep(4.5, 4.1, r); gl_FragColor = vec4(c, clamp(A, 0., 1.)); }` }), 20); h.visible = false; vkHoops.push(h); village.scene.add(h); }
}
function vkPlaceHoops() {
  const on = vkRiding() && G.mode === 'fly' && !F.done, N = vkNext, D = vkFar; N[0] = N[1] = N[2] = null; D[0] = D[1] = D[2] = 1e9; if (on) for (const h of village.all) { if (h.lit || h.aimed) continue; const x = alongTo(h, F.s + 8); if (x < -TUNE.hitAlong || x > 85) continue; for (let i = 0; i < 3; i++) if (x < D[i]) { for (let j = 2; j > i; j--) { D[j] = D[j - 1]; N[j] = N[j - 1]; } D[i] = x; N[i] = h; break; } }
  const hot = on ? chimneyIn(aimAt()) : null; for (let i = 0; i < 3; i++) { const h = N[i], m = vkHoops[i], u = m.material.uniforms; m.visible = !!h; if (!h) continue; const s = h.s - 8, p = course.at(s, vkC0); m.position.set(p.x + p.rx * h.lat, p.y + hump(s) * vkHill() + Math.sin(s * .1) * .5 + 1.5, p.z + p.rz * h.lat); m.rotation.y = Math.atan2(p.tx, p.tz); u.uHot.value = h === hot ? 1 : 0; u.uA.value = [1, .6, .36][i] * vkEase(85, 55, D[i]) * (F.alt > 4 ? 0 : 1); }
}

/* ---------- what is made once, before the scenes are sorted and frozen ---------- */
function vkFlyLoad() {
  /* no figure ever folds away at the chest's walls: a reindeer is drawn in parts, and every part went down on its own */
  for (const m of [M.deer, M.antler]) m.userData.vr = Object.assign({}, m.userData.vr, { grow: false }); { const t = VR.twin(M.gold); t.userData = { vr: { grow: false } }; DEER.mesh.tack.material = t; }
  /* moonlight along their backs */
  { const m = M.deer, f0 = m.onBeforeCompile, k0 = m.__key || (() => ''); m.onBeforeCompile = function (s, r) { f0.call(this, s, r); const a = s.fragmentShader; s.fragmentShader = a.replace('float l_ = dot(outgoingLight', 'outgoingLight += vec3(.50, .64, 1.15) * pow(1. - abs(dot(n_, vd_)), 2.1) * clamp(n_.y * .7 + .5, 0., 1.) * uFly * .85;\n  float l_ = dot(outgoingLight'); if (a === s.fragmentShader) console.warn('VR: no moonlight on the reindeer'); }; m.__key = m.customProgramCacheKey = () => 'vkdeer' + k0.call(m); }
  village.scene.traverse(o => { const m = o.material; if (m && m.uniforms && m.uniforms.uFar && m.vertexShader.includes('smoothstep(1.5, 5., z)')) { m.vertexShader = 'uniform float uNr, uBm;\n' + m.vertexShader.replace('smoothstep(1.5, 5., z)', 'smoothstep(uNr * .3, uNr, z) * uBm'); m.uniforms.uNr = { value: 5 }; m.uniforms.uBm = { value: 1 }; vkBeams = o; } }); if (!vkBeams) console.warn('VR: no beams over the chimneys found');
  vkMakeStreaks(); vkMakeBanks(); vkMakeGlitter(); vkMakeHoops();
  vkSeaMake(); vkSeat.arms = [vkArm(-1), vkArm(1)]; vkSeat.ropes = [vkMakeRope(), vkMakeRope()];
  /* one of each thing he will hold stands hidden in both worlds, so that their shaders are ready before he needs them */
  for (const sc of [forest.scene, village.scene]) { const k = new T.Group(); k.visible = false; k.add(vkArm(1), present(0), vkMakeRope()); k.traverse(o => { o.userData.vkR = -1; }); sc.add(k); }
}
/* the sea of cloud, for eyes that stand over it and not before a window: far wider, and thin at its edges */
function vkSeaMake() { const a = vkSea.material, m = new T.ShaderMaterial({ transparent: true, uniforms: a.uniforms, vertexShader: a.vertexShader, fragmentShader: a.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', 'gl_FragColor = vec4(c, smoothstep(.65, .42, abs(vR.x)) * smoothstep(.50, .34, abs(vR.z)));') }); vkSeaW = vkFree(vkSea.geometry, m, -5); vkSeaW.matrixAutoUpdate = false; vkSeaW.visible = false; village.scene.add(vkSeaW); }
function vkSeaAt(o) {
  const k = 170, s = sleigh.root.position, yaw = Mn.sh ? Math.atan2(-Mn.dir.x, -Mn.dir.z) : o.yaw, c = Math.cos(yaw), n = Math.sin(yaw), x = (Mn.sh ? Mn.c.x : s.x) - n * 48, z = (Mn.sh ? Mn.c.z : s.z) - c * 48; vkM4.makeRotationY(yaw); vkM4.scale(_v.set(k, k * .42, k)); vkM4.setPosition(x, Mn.sh ? Mn.c.y - 13 : s.y - 17, z); vkSeaW.matrix.copy(vkM4); vkSeaW.matrixWorldNeedsUpdate = true; if (!Mn.sh) vkSea.material.uniforms.uOff.value.set((x * c - z * n) / k, (x * n + z * c) / k);
}

/* once a frame in every view, after the game's step */
{ const d0 = draw; draw = dt => { d0(dt); if (!vkStreaks) return; const on = scene === village.scene && (G.mode === 'fly' || G.mode === 'moon' || G.mode === 'end'); vkStreaks.visible = vkBanks.visible = vkGlit.visible = on; if (on) vkFlyDraw(dt); }; }
function vkFlyDraw(dt) {
  const A = vkAir, own = vkRiding(), fly = G.mode === 'fly', sh = !fly && Mn.sh, v = fly ? speed() : sh ? 6.6 : speed() * 1.25, p = sleigh.root.position, rot = sleigh.root.rotation.y; A.go = (A.go + v * dt) % 7200; A.k = damp(A.k, sh ? .35 : clamp(v / 14 + .1, 0, 1.15), 2, dt); if (fly) { const c = course.at(F.s, vkC0); A.f.set(c.tx, 0, c.tz).normalize(); } else A.f.set(Math.sin(rot), 0, Math.cos(rot)); A.r.set(-A.f.z, 0, A.f.x); A.o.copy(p); if (fly) A.o.addScaledVector(A.r, -F.lat * .8);
  vkStreaks.visible = !sh && !(G.gentle && own); vkStreaks.material.uniforms.uGo.value = A.go; vkStreaks.material.uniforms.uK.value = A.k; vkBanks.visible = !sh; vkBanks.geometry.instanceCount = VR.im ? vkBanks.userData.all : vkBanks.userData.hill; { const u = vkBanks.material.uniforms; u.uFade.value = damp(u.uFade.value, VR.im ? .9 : .6, 4, dt); u.uHill.value = vkHill(); }
  { const u = vkGlit.material.uniforms; u.uK.value = damp(u.uK.value, 1, 1.5, dt); u.uGo.value = A.go * .5; } vkDrawGlitter();
  A.jingle -= dt; if (A.jingle < 0 && Snd.ctx && VR.mode === 'play') { A.jingle = MR(1.1, 1.9); const w = own ? .15 : .08; Snd.any('bell', { v: w }); Snd.any('bell', { v: w * .6, delay: MR(.10, .17) }); }
  if (vkBeams) { vkBeams.material.uniforms.uNr.value = own ? 17 : VR.im ? 13 : 5; vkBeams.material.uniforms.uBm.value = own ? .5 : VR.im ? .7 : 1; vkBeams.material.depthTest = own; } if (own && fly) village.aim.visible = false; vkPlaceHoops();
}

/* ---------- on the bench ---------- */
/* mitten, white cuff, red sleeve. The mitten holds what he holds; the sleeve runs from it to where an elbow must be */
function vkArm(s) {
  if (!M.vkmitt) { M.vkmitt = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x2c7a42, map: TX.cloth, bumpMap: TX.cloth, bumpScale: 1.4 }), { rim: .5, hue: .08, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' }); M.vkmitt.userData.vr = { cut: false, grow: false }; }
  const g = new T.Group(), hand = new Batch(), fore = new Batch(), up = new Batch(), c = 0xffffff, lay = (z, y = 0) => mat4(0, y, z, Math.PI / 2, 0, 0);
  hand.add('vkmitt', ball(.048, 16), mat4(0, -.006, .012, 0, 0, 0, .94, 1.06, 1.22), c); hand.add('vkmitt', ball(.036, 14), mat4(0, -.024, -.032, 0, 0, 0, 1.1, .92, .9), c); hand.add('vkmitt', loft([[-s * .034, -.012, .02, .019, .019], [-s * .046, .012, .004, .021, .021], [-s * .038, .036, -.010, .019, .019], [-s * .026, .050, -.018, .008, .008]], 10), null, c);
  fore.add('furW', furRoll(ringPts(.056, 0, 10), .034, true, 22, 7), lay(.03), 0xffffff); fore.add('coat', cyl(.054, .070, .27, 18), lay(.16), 0xffffff); fore.add('coat', ball(.071, 16), mat4(0, 0, .295), 0xffffff); up.add('coat', cyl(.070, .092, .30, 18), lay(.15), 0xffffff);
  g.fore = new T.Group(); g.up = new T.Group(); g.add(g.fore, g.up); for (const o of [hand.build(g, { cast: false }), fore.build(g.fore, { cast: false }), up.build(g.up, { cast: false })]) for (const k in o) { o[k].frustumCulled = false; o[k].receiveShadow = false; } g.fore.position.set(0, -.008, .052); return g;
}
const vkPA = V(), vkPB = V(), vkPC = V(), vkQ1 = V(), vkQ2 = V(), vkTg = V(), vkSd = V(), vkUp2 = V(), vkInvQ = new T.Quaternion();
function vkBend(a, h, side, c, s, e) { /* right of him is (-c, 0, s), ahead (s, 0, c) */
  vkInvQ.copy(h.q).invert(); vkPA.set(e.x - c * side * .27 + s * .02, e.y - .60, e.z + s * side * .27 + c * .02).sub(h.p).applyQuaternion(vkInvQ).sub(a.fore.position).normalize(); a.fore.quaternion.setFromUnitVectors(vkZ1, vkPA); a.up.position.copy(a.fore.position).addScaledVector(vkPA, .295); vkPB.set(e.x - c * side * .19 - s * .07, e.y - .24, e.z + s * side * .19 - c * .07).sub(h.p).applyQuaternion(vkInvQ).sub(a.up.position).normalize(); a.up.quaternion.setFromUnitVectors(vkZ1, vkPB);
}
/* a rein: hand, guide on the sleigh's nose, harness. It hangs, and pulls straight when he does */
const VK_RN = 22, VK_RS = 6; function vkMakeRope() {
  const g = new T.BufferGeometry(), n = VK_RN * VK_RS, ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(.577), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (let i = 0; i < VK_RN - 1; i++) for (let j = 0; j < VK_RS; j++) { const a = i * VK_RS + j, b = i * VK_RS + (j + 1) % VK_RS; ix.push(a, a + VK_RS, b, b, a + VK_RS, b + VK_RS); } g.setIndex(ix);
  if (!M.vkrein) { M.vkrein = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x9c2c1a, side: T.DoubleSide }), { rim: .7, hue: .1, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * .22;' }); M.vkrein.userData.vr = { cut: false, grow: false }; } const m = new T.Mesh(g, M.vkrein); m.frustumCulled = false; m.userData.vkR = -1; return m;
}
function vkRope(m, a, b, c, s1, s2) {
  const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, k = 10; for (let i = 0; i < VK_RN; i++) { const one = i < k, t = one ? i / k : (i - k) / (VK_RN - 1 - k), sg = (one ? s1 : s2) * 4 * t * (1 - t); vkQ2.copy(one ? a : b).lerp(one ? b : c, t); vkQ2.y -= sg; if (i === 0) vkTg.copy(b).sub(a); else vkTg.copy(vkQ2).sub(vkQ1); vkTg.normalize(); vkSd.crossVectors(vkTg, vkUpY).normalize(); vkUp2.crossVectors(vkSd, vkTg);
    for (let j = 0; j < VK_RS; j++) { const q = j / VK_RS * TAU, x = Math.cos(q), y = Math.sin(q), o = (i * VK_RS + j) * 3, nx = vkSd.x * x + vkUp2.x * y, ny = vkSd.y * x + vkUp2.y * y, nz = vkSd.z * x + vkUp2.z * y; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz; P[o] = vkQ2.x + nx * .0105; P[o + 1] = vkQ2.y + ny * .0105; P[o + 2] = vkQ2.z + nz * .0105; } vkQ1.copy(vkQ2); }
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
}
/* the two reins in his hands are drawn in vkHands, with this frame's hands; the rest as ever */
{ const r0 = reins; reins = () => { if (!vkRiding() || G.mode === 'end' || (G.mode === 'moon' && Mn.sh)) return r0(); G.team.forEach((d, i) => { const s = i % 2 ? -1 : 1, m = d.n.body.matrixWorld; if (i > 1) Ropes.add(V(-s * .1, .22, .5).applyMatrix4(G.team[i - 2].n.body.matrixWorld), V(-s * .1, .22, .55).applyMatrix4(m), .03, .016); else Ropes.add(V(s * .3, .5, 2).applyMatrix4(sleigh.root.matrixWorld), V(s * .2, -.02, -.4).applyMatrix4(m), .04, .022); }); }; }

const vkSeat = { yaw: null, frame: -9, steer: 0, step: 0, hot: null, sh: 0, quick: 0, cx: 0, at: V(), arms: null, ropes: null }, vkHand = [0, 1].map(() => ({ on: false, rest: 0, grow: 0, m: null })), vkFall = [];
const vkHideMan = off => man.root.traverse(m => { if (m.isMesh && m.name !== 'shade' && m.layers.mask & 1) m.visible = !off; });
function vkShowArms(on) { const Z = vkSeat; if (Z.arms) for (const a of Z.arms) a.visible = on; if (Z.ropes) for (const r of Z.ropes) r.visible = on; if (!on) for (const h of vkHand) { h.on = false; if (h.m) h.m.visible = false; } }
const vkSitDown = () => { const Z = vkSeat; if (VR.frameN - Z.frame > 3) { Z.yaw = null; Z.cx = 0; } Z.steer = 0; vkHideMan(true); vkShowArms(true); }, vkStandUp = () => { vkHideMan(false); vkShowArms(false); if (vkPerch) vkPerch.visible = false; };
function vkBench(o, dt, head) { /* his eyes over the bench. They turn with the course, slowly, and never lean */
  const Z = vkSeat, s = sleigh.root, r = s.rotation.y; if (Z.yaw === null) { Z.yaw = head; o.cut = 1; } { let d = head - Z.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) { Z.yaw = head; o.cut = 1; } else Z.yaw += d * (1 - Math.exp(-2.4 * dt)); } Z.frame = VR.frameN; o.x = s.position.x - Math.sin(r) * .4; o.y = s.position.y + 2.12; o.z = s.position.z - Math.cos(r) * .4; o.yaw = Z.yaw + Math.PI - VR.turn; o.s = 1; o.turn = 0; o.move = 0; o.dim = 0; Z.at.set(o.x, o.y, o.z);
}
vkFirst.by.launch = { enter() { vkSitDown(); vkSeat.yaw = null; if (VR.xr && VR.on) VR.on('stick', 1); /* wherever he stands in his room, now he sits on the bench and looks ahead */ }, leave: vkStandUp, hands: (H, dt) => vkHands(H, dt), input() { In.x = In.z = 0; In.axe = 0; },
  pose(o, dt) { vkBench(o, dt, Math.PI); if (Lq.t < .8) o.dim = 1 - vkEase(.1, .8, Lq.t); if (Lq.t > 7.4) o.dim = vkEase(7.4, 7.9, Lq.t); } };
vkFirst.by.fly = { enter() { vkSitDown(); if (F.t < .5) vkSeat.yaw = null; hint('Pull the reins to steer. Hold the trigger for a present, and let go inside a gold hoop.', 'ride', 10); }, leave: vkStandUp, hands: (H, dt) => vkHands(H, dt),
  pose(o, dt) { const c = course.at(F.s + 5, vkC0); vkBench(o, dt, Math.atan2(c.tx, c.tz)); if (F.t < .9) o.dim = 1 - vkEase(.1, .9, F.t); village.aim.visible = false; for (const g of F.gifts) if (g.own && !g.end) g.m.scale.setScalar(mix(.46, 1.25, clamp(g.t / g.T * 1.3))); },
  input(i, H, dt) { const s = vkSeat.ease = (vkSeat.ease || 0) + (clamp((i.sx || 0) + vkSeat.steer, -1, 1) - (vkSeat.ease || 0)) * (1 - Math.exp(-7 * (dt || .014))); /* eight reindeer do not turn at once */ In.x = vkSoftEdge(Math.abs(s) < .05 ? 0 : s); In.z = 0; F.want = null; if ((i.act && !H[0].trig && !H[1].trig) || (i.act2 && !H[0].grip && !H[1].grip)) vkSeat.quick = 1; } };
vkFirst.by.moon = vkFirst.by.end = { enter() { vkSeat.sh = 0; if (!Mn.sh) vkSitDown(); }, leave: vkStandUp, input() { In.x = In.z = 0; },
  pose(o, dt) { const Z = vkSeat; if (!Mn.sh) { vkBench(o, dt, Mn.rot); if (Mn.t > 4.6) o.dim = vkEase(4.6, 5.15, Mn.t); Z.sh = 0; return; }
    /* from a cloud of his own he sees himself fly past */
    if (Z.sh !== 1) { Z.sh = 1; vkStandUp(); VR.turn = 0; o.cut = 1; } o.x = Mn.c.x + vkH.x * 11.5; o.z = Mn.c.z + vkH.z * 11.5; o.y = Mn.c.y + 3.1 + Math.sin(U.uTime.value * .5) * .04; o.yaw = Math.atan2(-vkH.x, -vkH.z); o.s = 1; o.turn = 1; o.move = 0; o.dim = G.mode === 'moon' && Mn.t < 1 ? 1 - vkEase(.1, 1, Mn.t) : 0; vkPerch.visible = true; vkPerch.material.uniforms.uAt.value.set(o.x, o.y - 1.62, o.z); },
  hands(H, dt) { if (!Mn.sh) vkHands(H, dt); else if (vkSeat.arms) { const y = VR.me.yaw + Math.PI; for (let k = 0; k < 2; k++) { vkSeat.arms[k].visible = H[k].on; vkBend(vkSeat.arms[k], H[k], k ? 1 : -1, Math.cos(y), Math.sin(y), VR.me.eye); } } } };

/* a present waits in the hand while the trigger is held, and goes where the game's own rule sends it when he lets go */
function vkTake(k, H) { const h = vkHand[k], p = present(Math.random() * 5 | 0); if (!h.m) { h.m = p; p.castShadow = false; p.userData.vkR = -1; } else h.m.geometry = p.geometry; if (h.m.parent !== H[k].grp) H[k].grp.add(h.m); h.m.position.set(0, .015, -.135); h.m.rotation.set(.35, .5, .1); h.m.visible = true; h.on = true; h.grow = 0; Snd.play('pick'); }
function vkThrow(k, H) {
  const h = vkHand[k]; h.on = false; h.rest = .28; h.m.updateWorldMatrix(true, false); vkPA.setFromMatrixPosition(h.m.matrixWorld); h.m.visible = false; const n = F.gifts.length; press();
  if (F.gifts.length > n) { const g = F.gifts[F.gifts.length - 1]; g.m.geometry = h.m.geometry; g.p.copy(vkPA); g.m.position.copy(vkPA); g.m.scale.setScalar(.46); g.own = 1; if (g.h) VR.buzz(.75, 60, true); return; }
  /* over a hill of air there is nothing to hit: it tumbles away into the cloud */
  let f = vkFall.find(q => !q.m.visible); if (!f) { if (vkFall.length > 3) return; f = { m: present(0), v: V(), t: 0 }; f.m.castShadow = false; f.m.userData.vkR = -1; vkFall.push(f); } f.m.geometry = h.m.geometry; f.m.visible = true; f.m.scale.setScalar(.46); f.m.position.copy(vkPA); f.v.copy(H[k].v).multiplyScalar(1.1).addScaledVector(vkAir.f, speed() * .9); f.t = 0; scene.add(f.m);
}
function vkHands(H, dt) {
  const Z = vkSeat, fly = G.mode === 'fly' && !F.done, c = Math.cos(Z.yaw), s = Math.sin(Z.yaw), e = VR.me.eye, at = Z.at;
  for (let k = 0; k < 2; k++) { if (Z.arms[k].parent !== H[k].grp) H[k].grp.add(Z.arms[k]); Z.arms[k].visible = H[k].on; if (H[k].on) vkBend(Z.arms[k], H[k], k ? 1 : -1, c, s, e); if (Z.ropes[k].parent !== scene) scene.add(Z.ropes[k]); }
  if (Z.quick) { Z.quick = 0; const k = H[1].on ? 1 : 0; if (fly && H[k].on && !vkHand[k].on) { vkTake(k, H); H[k].grp.updateWorldMatrix(true, false); vkThrow(k, H); } }
  for (let k = 0; k < 2; k++) { const h = vkHand[k], q = H[k]; h.rest = Math.max(0, h.rest - dt); if (fly && q.on && !h.on && (q.trig || q.grip)) vkTake(k, H); if (h.on) { h.grow = Math.min(1, h.grow + dt * 7); h.m.scale.setScalar(.46 * (1 + .25 * Math.sin(h.grow * Math.PI)) * h.grow + .001); if (!fly || !q.on) { h.on = false; h.m.visible = false; } else if (!q.trigNow && !q.gripNow) vkThrow(k, H); } }
  for (const f of vkFall) if (f.m.visible) { f.t += dt; f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += dt * 4; f.m.rotation.y += dt * 3; if (f.t > 1.8) f.m.visible = false; }
  /* steering: both hands to a side, or one drawn back. Measured from where he sits, so that leaning or looking about steers nothing */
  Z.cx = damp(Z.cx, clamp((e.x - at.x) * -c + (e.z - at.z) * s, -.6, .6), .8, dt); const L = H[0], Q = H[1], l = L.on && !vkHand[0].on && vkHand[0].rest <= 0, r = Q.on && !vkHand[1].on && vkHand[1].rest <= 0, xl = (L.p.x - at.x) * -c + (L.p.z - at.z) * s - Z.cx, xr = (Q.p.x - at.x) * -c + (Q.p.z - at.z) * s - Z.cx, back = (Q.p.x - L.p.x) * s + (Q.p.z - L.p.z) * c;
  const raw = l && r ? vkSoft((xl + xr) * .5, .06, .26) - vkSoft(back, .06, .26) : l ? vkSoft(xl + .22, .08, .30) : r ? vkSoft(xr - .22, .08, .30) : 0; Z.steer = damp(Z.steer, fly ? clamp(raw, -1, 1) : 0, 9, dt); const st = Math.round(Math.abs(Z.steer) * 3); if (st > Z.step) VR.buzz(.14 + .1 * st, 16, true); Z.step = st;
  const hot = fly && vkNext[0] ? chimneyIn(aimAt()) : null; if (hot && hot !== Z.hot) VR.buzz(.45, 34, true); Z.hot = hot;
  /* the reins, with this frame's hands */
  const m = sleigh.root.matrixWorld; for (let k = 0; k < 2; k++) { const p = Z.ropes[k], q = k ? 1 : -1, d = G.team && G.team[k]; p.visible = !!d && H[k].on; if (!p.visible) continue; const pull = clamp(q * Z.steer); vkPA.copy(H[k].p); (vkS2.on ? vkPB.set(-q * .30, 1.477, 1.622) : vkPB.set(-q * .34, 1.70, 1.5)).applyMatrix4(m); (vkS2.on ? vkPC.set(q * .085, .345, .10) : vkPC.set(q * .1, .22, .55)).applyMatrix4(d.n.body.matrixWorld); const near = clamp(1 - vkPA.distanceTo(vkPB) / 1.75); vkRope(p, vkPA, vkPB, vkPC, mix(.05 + near * .5 + (vkHand[k].on ? .1 : 0), .01, pull), mix(.15 + .03 * Math.sin(U.uTime.value * 6 + k), .03, pull)); }
}
/* as a giant: the sleigh flies an arm's length before his chest, close enough to look into, with the valley under it.
   His eyes are 2.05 m behind the point that is set here, and 1.5 m above it */
const vkOff = { x: 0, z: 0 };
{ const g0 = vkFirst.god; vkFirst.god = (o, dt) => { g0 && g0(o, dt); const p = sleigh.root.position; if (G.mode !== 'play') o.near = .4; if (G.mode === 'fly') { const c = course.at(F.s + 12.5, vkC0); o.s = 10.5; o.x = c.x + c.rx * F.lat * .3; o.z = c.z + c.rz * F.lat * .3; o.y = F.alt - .4; vkOff.x = o.x - p.x; vkOff.z = o.z - p.z; } else if (G.mode === 'moon' || G.mode === 'end') { if (Mn.sh) { const f = Math.hypot(Mn.dir.x, Mn.dir.z) || 1; o.s = 8; o.x = Mn.c.x + Mn.dir.x / f * 36; o.z = Mn.c.z + Mn.dir.z / f * 36; o.y = Mn.c.y - 4.6; } else { const k = vkEase(0, 2.6, Mn.t); o.s = 10.5; o.x = p.x + mix(vkOff.x, Math.sin(Mn.rot) * 12.5, k); o.z = p.z + mix(vkOff.z, Math.cos(Mn.rot) * 12.5, k); o.y = mix(Math.max(-.4, p.y - 11), p.y - 11, k); } } }; }
