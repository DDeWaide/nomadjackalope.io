/* ---------- God mode: a lantern in the hand that does not point ----------
   The villages are dark, and he stands over them like a giant. So the hand that is not pointing carries an old storm lantern. It hangs from
   its ring and swings by its own weight, and what its flame comes near in the small world gets warm and bright. It is not one of
   Three.js's lights, which every painted point would have to pay for all evening: the last lines of each shader (10_patch.js) add its
   light, and only while it is out. Everything here is in the player's metres; the small world hears of it through VR.u.vrLamp. */
VR.u.vrLamp = { value: new THREE.Vector4(0, 0, 0, 1) };             /* where the flame is and how far it reaches, in the world's units */
VR.u.vrLampC = { value: new THREE.Vector4(1., .56, .22, 0) };       /* its colour, and how strong: at 0 nobody works it out */
VR.lampWanted = true; try { VR.lampWanted = localStorage.getItem('vr:lamp') !== '0'; } catch (e) { }
const lamp = { g: new THREE.Group(), k: 0, hand: 0, bob: new V3(), was: new V3(), d: new V3(0, -1, 0), yaw: 0, fresh: true, t: 0, fl: 1, u: { uT: { value: 0 }, uK: { value: 1 } } };
const LAMP_L = .062, LAMP_FLAME = -.112;   /* from the hand to the lantern's top, and from the hand down to its flame */

const lampMesh = () => {
  const P = [], N = [], C = [], E = [], I = [], c = new THREE.Color(), m = new M4(), q = new Q4(), v = new V3();
  /* e: 0 metal, 1 brass, 2 wax, 3 glass, 4 flame */
  const add = (g, hex, e, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz)), ONE); g.applyMatrix4(m); const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; c.set(hex).convertLinearToSRGB(); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); E.push(e); } const ix = g.index; if (ix) for (const i of ix.array) I.push(b + i); else for (let i = 0; i < p.count; i++) I.push(b + i); };
  const T = THREE, iron = 0x2c2823, brass = 0xb98a3c, top = -LAMP_L, y0 = top - .128, lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])).reverse(), n); /* from the foot up, so that the outside is outside */
  /* the ring in the hand and two links to the lantern's own bow */
  add(new T.TorusGeometry(.017, .0021, 9, 30), iron, 0, 0, 0, 0, 0, Math.PI / 2, 0); add(new T.TorusGeometry(.0065, .0014, 7, 18).scale(1, 1.5, 1), iron, 0, 0, -.0245, 0); add(new T.TorusGeometry(.0065, .0014, 7, 18).scale(1, 1.5, 1), iron, 0, 0, -.0405, 0, 0, Math.PI / 2, 0);
  add(new T.TorusGeometry(.0135, .0016, 8, 26, Math.PI), brass, 1, 0, top - .004, 0);
  /* the roof: a small chimney with slits, a flared hood */
  add(lathe([[0, top - .002], [.010, top - .003], [.0125, top - .006], [.0125, top - .010], [.0095, top - .011], [.0095, top - .020], [.013, top - .0215], [.030, top - .030], [.0405, top - .039], [.0415, top - .0415], [.039, top - .0415], [.028, top - .033], [.0, top - .024]]), iron, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new T.BoxGeometry(.0024, .0062, .0012), 0xffb45a, 4, Math.sin(a) * .0099, top - .0155, Math.cos(a) * .0099, 0, a, 0); }
  /* four posts with a foot and a knob, rails above and below, crossed wires in front of the glass */
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.sin(a) * .0355, z = Math.cos(a) * .0355; add(new T.CylinderGeometry(.0017, .0019, .078, 8), iron, 0, x, top - .080, z); add(new T.SphereGeometry(.0033, 10, 8), brass, 1, x, top - .0425, z); add(new T.SphereGeometry(.0036, 10, 8), brass, 1, x, y0 + .009, z); }
  for (const y of [top - .044, y0 + .0105]) add(new T.TorusGeometry(.0355, .0014, 7, 40), iron, 0, 0, y, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; for (const s of [-1, 1]) add(new T.CylinderGeometry(.0006, .0006, .083, 5), brass, 1, Math.sin(a) * .0342, top - .080, Math.cos(a) * .0342, 0, a, s * .52); }
  /* the floor with a rim, three feet, the candle and its puddle */
  add(lathe([[0, y0 + .006], [.030, y0 + .006], [.0385, y0 + .0085], [.040, y0 + .006], [.040, y0 + .001], [.036, y0 - .003], [.0, y0 - .003]]), iron, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(new T.SphereGeometry(.0042, 10, 8), brass, 1, Math.sin(a) * .029, y0 - .0045, Math.cos(a) * .029); }
  add(lathe([[0, y0 + .046], [.0085, y0 + .0465], [.0112, y0 + .0445], [.0116, y0 + .040], [.0112, y0 + .014], [.0135, y0 + .0095], [.018, y0 + .0075], [.0, y0 + .0065]], 20), 0xf0e2c4, 2); for (const [a, h] of [[.4, .016], [2.2, .024], [3.9, .011], [5.1, .019]]) add(new T.CapsuleGeometry(.0015, h, 3, 6), 0xf0e2c4, 2, Math.sin(a) * .0113, y0 + .043 - h / 2, Math.cos(a) * .0113); add(new T.CylinderGeometry(.0006, .0007, .007, 5), 0x1a1410, 0, 0, y0 + .0495, 0);
  /* the flame: a drop, dark at its foot */
  { const g = new T.SphereGeometry(.0068, 16, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .0068, k = y > 0 ? 1 - .86 * Math.pow(y, 1.2) : 1; p.setXYZ(i, p.getX(i) * k, y > 0 ? y * .0255 : y * .0066, p.getZ(i) * k); } g.computeVertexNormals(); add(g, 0xffc05a, 4, 0, y0 + .058, 0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 1)); g.setIndex(I);
  const mat = new T.ShaderMaterial({ transparent: true, uniforms: Object.assign({ uF: { value: LAMP_FLAME - .017 } }, lamp.u), vertexShader: 'attribute vec3 color; attribute float aE; uniform float uT, uF; varying vec3 vC, vN, vV, vL; varying float vE; void main(){ vec3 p = position; vC = color; vE = aE; if (aE > 3.5 && p.y < -.08) { float h = clamp((p.y - uF + .009) / .031, 0., 1.); p.x += (sin(uT * 11.) * .6 + sin(uT * 23.7) * .4) * .0011 * h * h; p.z += (sin(uT * 13.1 + 1.) * .6 + sin(uT * 19.3) * .4) * .0011 * h * h; p.y += (sin(uT * 17.) * .5 + sin(uT * 7.3) * .5) * .0016 * h; vC = mix(vec3(.25, .35, 1.), vec3(1., .72, .30), smoothstep(.0, .28, h)); } vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.), f = modelMatrix * vec4(0., uF, 0., 1.); float s = length(modelMatrix[1].xyz); vL = (f.xyz - w.xyz) / s; vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vC, vN, vV, vL; varying float vE; uniform float uK; void main(){ if (vE > 3.5) { gl_FragColor = vec4(vC * 1.25, 1.); return; } vec3 n = normalize(vN), v = normalize(vV), l = normalize(vL); float d2 = dot(vL, vL), nl = max(dot(n, l), 0.), on = uK * .0016 / (d2 + .0007), sp = pow(max(dot(reflect(-v, n), l), 0.), vE > .5 ? 26. : 12.); vec3 warm = vec3(1., .62, .27), c = vC * (warm * nl * on * 1.6 + vec3(.05, .065, .10) + vec3(.10, .13, .20) * max(n.y, 0.)) + warm * sp * on * (vE > .5 ? .55 : .16); if (vE > 1.5) c += vC * warm * uK * (.05 + .38 * smoothstep(.066, .004, length(vL))); c += vec3(.30, .40, .60) * pow(1. - max(dot(n, v), 0.), 4.) * .16; gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }' });
  mat.userData.vr = false; const o = new T.Mesh(g, mat); o.name = 'lantern'; o.renderOrder = 64; /* after the plate, which is drawn over the whole world: the lantern hangs in front of it */ o.frustumCulled = false; o.userData.vkR = -1; return o;
};
/* the light in the air round it, and a breath of it on the four panes */
const lampGlow = () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: lamp.u, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; vec4 c = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); float s = length(modelMatrix[1].xyz); vec2 u = (viewMatrix * modelMatrix[1]).xy / s; c.xy += position.xy * .19 * s; c.z += (.010 - .34 * max(dot(position.xy, u), 0.)) * s; /* its upper part leans back, behind the roof */ gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float d = length(vU); float a = pow(max(1. - d, 0.), 3.) * .62 + exp(-d * d * 130.) * .85; gl_FragColor = vec4(mix(vec3(1., .52, .18), vec3(1., .80, .48), exp(-d * d * 240.)) * a * uK, 1.); }' }); m.userData.vr = false; const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 12, 12), m); o.position.y = LAMP_FLAME - .017; o.name = 'lantern glow'; o.frustumCulled = false; o.renderOrder = 64.5; return o; };

lamp.g.matrixAutoUpdate = false; lamp.g.visible = false; lamp.g.name = 'lamp'; rigS.add(lamp.g); lamp.g.add(lampMesh(), lampGlow());

const _l1 = new V3(), _l2 = new V3(), _l3 = new V3(), _lq = new Q4(), DOWN = new V3(0, -1, 0);
/* how strongly it lights: a game may say (first.lamp()), by night all of it */
VR.lampStep = dt => {
  const L = lamp, u = VR.u, g = VR.cur, hand = 1 - aimHand, own = g && g.first && g.first.lamp ? g.first.lamp() : g ? 1 : 0, out = VR.im && VR.persp === 'god' && VR.stage && VR.lampWanted && own > .04 && hand3[0].on && hand3[1].on && !ui.menuOn;
  if (hand !== L.hand && L.k < .02) L.hand = hand; const show = out && hand === L.hand; L.k += ((show ? 1 : 0) - L.k) * (1 - Math.exp(-dt * 7)); if (L.k < .01 && !show) { L.k = 0; L.g.visible = false; L.fresh = true; u.vrLampC.value.w = 0; return; }
  const q = hand3[L.hand]; L.t += dt; L.u.uT.value = L.t;
  /* a weight on a string: it falls, the hand holds it, the air slows it */
  const at = _l1.copy(q.rp); _l3.set(0, 0, -.012).applyQuaternion(q.rq); at.add(_l3); const len = -LAMP_FLAME; if (L.fresh || L.bob.distanceTo(at) > .6) { L.bob.copy(at).y -= len; L.was.copy(L.bob); L.fresh = false; }
  for (let n = Math.min(3, Math.max(1, Math.ceil(dt / .009))), s = Math.min(dt, .04) / n; n > 0; n--) { const f = Math.exp(-s * 1.7); _l2.copy(L.bob).sub(L.was).multiplyScalar(f); L.was.copy(L.bob); L.bob.add(_l2); L.bob.y -= 9.8 * s * s; _l2.copy(L.bob).sub(at); const d = _l2.length() || 1; L.bob.copy(at).addScaledVector(_l2, len / d); }
  L.d.copy(L.bob).sub(at).normalize(); _l3.set(0, 0, -1).applyQuaternion(q.rq); const yaw = Math.atan2(-_l3.x, -_l3.z); let dy = yaw - L.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); L.yaw += dy * (1 - Math.exp(-dt * 6)); _lq.setFromUnitVectors(DOWN, L.d).multiply(_q3.setFromAxisAngle(UPY, L.yaw)); const s = L.k * L.k * (3 - 2 * L.k); L.g.matrix.compose(at, _lq, _l2.set(s, s, s)); L.g.matrixWorldNeedsUpdate = true; L.g.visible = true;
  hands[L.hand].g.visible = false;   /* no wand in this hand */
  const t = L.t, sway = Math.min(1, _l2.copy(L.bob).sub(L.was).length() / Math.max(dt, .004) * 1.2); L.fl += ((.93 + .05 * Math.sin(t * 9.1) + .04 * Math.sin(t * 23.3 + 1) + .03 * Math.sin(t * 41) - .16 * sway) - L.fl) * Math.min(1, dt * 14); L.u.uK.value = L.fl * s;
  _l2.copy(at).addScaledVector(L.d, len + .017).applyMatrix4(VR.toWorld); u.vrLamp.value.set(_l2.x, _l2.y, _l2.z, .42 * VR.S); u.vrLampC.value.w = L.fl * s * own;
};
{ const step0 = VR.viewStep; VR.viewStep = dt => { step0(dt); VR.lampStep(dt); }; }
