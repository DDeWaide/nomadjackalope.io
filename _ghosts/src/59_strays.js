/* ---------- The strays ----------
   While the door stood open, something small slipped in. Seven kinds of little lights with eyes, one for each lamp on the rim, and each wants to be caught in a way of its own. They are drawn all at once: one soft body, bent
   into seven shapes by the chip. */
const BREED = [
  { n: 'Flit', s: 'Point the light at it. Squeeze and hold.' },
  { n: 'Nab', s: 'It stole a lamp! Keep the light on it.' },
  { n: 'Rap', s: 'It knocks. Knock back the same.' },
  { n: 'Hush', s: 'Shy! Light down, go slowly, touch it.' },
  { n: 'Dart', s: 'Fast! Grab it as it flies past.' },
  { n: 'Twain', s: 'Two of them! Light one, then the other.' },
  { n: 'Latch', s: 'Look up! Reach up and touch it.' }];
const STRAY = GH.stray = { N: 14, L: [] };
const STRAY_V = `in vec3 position; in vec4 aA, aB, aC, aD; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN, vO; flat out vec4 vB, vC; flat out float vM;
/* aA: where, how big. aB: which way it looks, how far it is tipped over, kind, how much of it is there. aC: fright, heat, how far the eyes are shut, a clock of its own. aD: what the air does to its tail, mouth */
vec3 pull(vec3 q, vec3 n, vec3 d, float p, float h){ return q + d * h * pow(max(dot(n, normalize(d)), 0.), p); }
vec3 form(vec3 n){ float t = uT * 1.4 + aC.w, an = atan(n.x, n.z), low = smoothstep(.25, -1., n.y); vec3 q = n; int k = int(aB.z + .5); float hem = sin(an * 5. + t * 2.6) * .09 + sin(an * 3. - t * 2.1) * .06;
  if (k == 2) { q = sign(n) * pow(abs(n), vec3(.78)); q *= .92; } if (k == 4) q.z *= 1.16; q.xz *= 1. - low * .46 + hem * low * 1.7; q.y *= n.y < 0. ? 1.45 + .16 * sin(t * 2.) : 1.03 + .03 * sin(t * 2.3);
  if (k == 0) { q = pull(q, n, vec3(.10 * sin(t * 2.2), 1., -.16), 34., .62); q = pull(q, n, vec3(.34, .92, -.05), 60., .22); q = pull(q, n, vec3(-.34, .92, -.05), 60., .22); }
  else if (k == 1) { q = pull(q, n, vec3(.62, .78, 0.), 46., .52); q = pull(q, n, vec3(-.62, .78, 0.), 46., .52); }
  else if (k == 2) { q = pull(q, n, vec3(.45, .86, .16), 80., .30); q = pull(q, n, vec3(-.45, .86, .16), 80., .30); }
  else if (k == 3) { for (int i = 0; i < 2; i++) { float s = i == 0 ? 1. : -1., w = pow(max(dot(n, normalize(vec3(s * .66, .70, -.08))), 0.), 20.); q += vec3(s * .62, .30, -.10) * w; q.y -= w * w * (.95 + .10 * sin(t * 1.7 + float(i))); q.x += s * w * w * .16; } }
  else if (k == 4) { q = pull(q, n, vec3(.56, .50, -.62), 26., .72); q = pull(q, n, vec3(-.56, .50, -.62), 26., .72); q = pull(q, n, vec3(0., .86, -.52), 40., .40); }
  else if (k == 5) { q = pull(q, n, vec3(.12 * sin(t * 1.9), 1., .10), 130., .55); }
  else { q = pull(q, n, vec3(.88, .46, -.10), 15., .62); q = pull(q, n, vec3(-.88, .46, -.10), 15., .62); }
  q -= aD.xyz * low * low * 1.25; return q; }
void main(){ vec3 n = position, a = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b = cross(n, a); vec3 q = form(n), qa = form(normalize(n + a * .03)), qb = form(normalize(n + b * .03)), m = normalize(cross(qa - q, qb - q)); if (dot(m, n) < 0.) m = -m;
  float cx = cos(aB.y), sx = sin(aB.y), cy = cos(aB.x), sy = sin(aB.x); mat3 X = mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx), Y = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy); mat3 R = Y * X; vP = aA.xyz + R * q * aA.w; vN = R * m; vO = n; vB = aB; vC = aC; vM = aD.w; gl_Position = aB.w > .003 ? projectionMatrix * viewMatrix * vec4(vP, 1.) : vec4(2., 2., 2., 1.); }`;
const STRAY_F = `in vec3 vP, vN, vO; flat in vec4 vB, vC; flat in float vM; uniform vec3 uHue[7]; float egg(vec2 p, vec2 r){ return length(p / r); }
void main(){ int k = int(vB.z + .5); vec3 N = normalize(vN), V = normalize(cameraPosition - vP), c = uHue[k]; float d = clamp(dot(N, V), 0., 1.), rim = pow(1. - d, 2.1), w = puff(vO * .55 + vec3(vC.w, -uT * .16, vC.w * .3)), heat = vC.y; c = mix(c, c * c, .35);
  vec3 l = uFlame - vP; float a2 = dot(l, l); vec3 col = c * (.16 + .46 * d * d * (.55 + .9 * w)) + mix(c, vec3(1.), .42) * rim * (.85 + .4 * w); float heart = exp(-dot(vO.xy - vec2(0., -.18), vO.xy - vec2(0., -.18)) * 3.2) * d; col += mix(c, vec3(1.), .45) * heart * (.22 + 1.3 * heat); col += c * uFlameC * .35 / (1. + a2 * 3.); col *= 1. + heat * .5 * (.5 + .5 * sin(uT * 31.));
  float al = .20 + .34 * d; if (vO.z > .0) { float f = vC.x; vec2 p = vO.xy - vec2(0., .04), e = vec2(abs(p.x) - .30, p.y - .07), r = vec2(.125 + .02 * f, max(.018, (.19 + .05 * f) * (1. - vC.z))); float eye = 1. - smoothstep(.90, 1.06, egg(e, r)), hi = (1. - smoothstep(.75, 1.1, egg(e - vec2(-.030 * sign(p.x), .070 * (1. - vC.z)), vec2(.040, .046) * (1. - vC.z) + .001))) * step(vC.z, .5), lo = (1. - smoothstep(.7, 1.1, egg(e - vec2(.030 * sign(p.x), -.075 * (1. - vC.z)), vec2(.022, .026)))) * step(vC.z, .3);
    if (k == 1) { float mask = 1. - smoothstep(.80, 1., egg(vec2(p.x, p.y - .07), vec2(.62, .22))); col = mix(col, vec3(.02, .015, .03), mask * .72); al = mix(al, .82, mask); }
    float mo = vM, mouth = 1. - smoothstep(.86, 1.10, egg(p - vec2(0., -.27 - .02 * mo), vec2(.055 + .045 * mo, .020 + .085 * mo))), smile = (1. - smoothstep(.012, .030, abs(length(p - vec2(0., -.18)) - .115))) * step(p.y, -.215) * (1. - smoothstep(.1, .3, mo)) * (1. - f); float blush = exp(-dot((e - vec2(.13, -.20)) / vec2(.10, .06), (e - vec2(.13, -.20)) / vec2(.10, .06))) * .35;
    col = mix(col, vec3(1., .42, .40), blush * .6); float ink = max(eye, max(mouth, smile * .8)) * smoothstep(.0, .22, vO.z); col = mix(col, vec3(.018, .014, .032), ink * .96); al = mix(al, .96, ink); col += vec3(1.) * (hi + lo * .5) * eye * .95; }
  float v = vB.w * inFront(.05); if (v < .004) discard; o = vec4(col * v, al * v); }`;
GH.build.push(async () => {
  const S = STRAY, N = S.N, s = new THREE.SphereGeometry(1, 30, 22), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', s.attributes.position); g.setIndex(s.index); for (const n of ['aA', 'aB', 'aC', 'aD']) { const a = S[n] = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = N;
  const m = S.m = new THREE.Mesh(g, GH.mat(STRAY_V, STRAY_F, { uHue: { value: HUES.map(h => new V3(...h)) } }, { blend: true })); m.frustumCulled = false; m.renderOrder = 29; m.visible = false; GH.scene.add(m);
});
/* one of them. kind as on the rim. It hangs in the air where it is put, and floats to where it wants to go */
STRAY.make = (kind, p) => { const s = { kind, p: p.clone(), v: new V3(), goal: p.clone(), speed: .3, size: rand(.074, .092), k: 0, want: 1, yaw: rand(TAU), tip: 0, tipTo: 0, fright: 0, scared: 0, heat: 0, blink: 0, next: rand(3), mouth: 0, ah: 0, ph: rand(40), born: GH.now, bag: false, still: false, c: HUES[kind], tail: new V3(), look: null, calm: 0 }; STRAY.L.push(s); return s; };
STRAY.gone = s => { const i = STRAY.L.indexOf(s); if (i >= 0) STRAY.L.splice(i, 1); };
STRAY.clear = () => { STRAY.L.length = 0; };
GH.steps.push(dt => {
  const S = STRAY, L = S.L; if (!S.m) return; S.m.visible = L.length > 0; if (!L.length) return; const A = S.aA.array, B = S.aB.array, C = S.aC.array, D = S.aD.array; A.fill(0); B.fill(0);
  L.slice(0, S.N).forEach((s, i) => {
    /* it swims: slowly up to speed, never quite straight, and its tail comes after */ const t = GH.now + s.ph; if (!s.still) { _a.copy(s.goal).sub(s.p); const d = _a.length(); _a.multiplyScalar(min(s.speed, d * 1.6) / max(d, .001)); _a.x += wob(t * 1.1) * .10; _a.y += sin(t * 1.9) * .10; _a.z += wob(t * 1.0, 5) * .10; s.v.lerp(_a, 1 - exp(-(s.quick || 2.6) * dt)); s.p.addScaledVector(s.v, dt); }
    s.k = damp(s.k, s.want, s.fade || 5, dt); s.scared = damp(s.scared, s.fright, 7, dt); s.mouth = damp(s.mouth, s.ah, 10, dt); s.tip = damp(s.tip, s.tipTo, 6, dt); s.next -= dt; if (s.next < 0) { s.next = rand(1.2, 4.5); s.shut = 1; } s.shut = max(0, (s.shut || 0) - dt * 7); s.blink = s.asleep ? 1 : sin(clamp(s.shut) * PI);
    const q = s.look || you.head, a = atan2(q.x - s.p.x, q.z - s.p.z), over_ = s.tipTo > 2; s.yaw += turnTo(s.yaw, a + (over_ ? PI : 0)) * (1 - exp(-5 * dt)); const c = cos(s.yaw), n = sin(s.yaw); s.tail.lerp(_b.set(s.v.x * c - s.v.z * n, s.v.y * (over_ ? -1 : 1), s.v.x * n + s.v.z * c).clampLength(0, .9), 1 - exp(-6 * dt));
    const e = s.still ? 1 : 1 + .05 * sin(t * 2.6), sh = s.heat * .012; A.set([s.p.x + sh * wob(t * 41), s.p.y + sh * wob(t * 37, 3), s.p.z + sh * wob(t * 43, 6), s.size * e * (.35 + .65 * min(1, s.k * 1.2))], i * 4); B.set([s.yaw, s.tip, s.kind, clamp(s.k)], i * 4); C.set([s.scared, s.heat, s.blink, s.ph], i * 4); D.set([s.tail.x * .9, s.tail.y * .6, s.tail.z * .9, s.mouth], i * 4);
    if (s.k > .05) { GH.light(s.p, .80, s.c, s.k * (.26 + .5 * s.heat)); if (random() < dt * (4 + s.v.length() * 26 + s.heat * 40)) { _c.set(s.p.x + rand(-.05, .05), s.p.y - s.size * rand(.3, 1.4), s.p.z + rand(-.05, .05)); GH.spark(_c, { v: _d.copy(s.v).multiplyScalar(-.15).add(_b.set(rand(-.08, .08), rand(-.12, .06), rand(-.08, .08))), c: s.c, life: rand(.5, 1.2), size: rand(.006, .012), k: .8 * s.k }); } }
  });
  for (const n of ['aA', 'aB', 'aC', 'aD']) S[n].needsUpdate = true; S.m.geometry.instanceCount = min(L.length, S.N);
});
