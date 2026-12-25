/* ---------- Fire with depth ----------
   A flame on a card gives itself away as soon as there are two eyes. Here a flame is a body of hot air. Round it lies a tight hull; what a
   point of the hull shows is found by walking from there through the flame in a few steps, for each eye from where that eye stands.
   The flame itself: every spot of the bed has a height of its own that wanders slowly, so tongues stand beside each other; the rising
   air bends them the more the higher they are, and tears their tips off. The noise picture is looked at once or twice a step, not
   more than twelve steps, fewer from afar and fewer when the flame fills the view, long ones where there is no flame. The bonfire from
   two metres away: about 25 million looks for both eyes at 2064 x 2272, counted on paper, not on a card.
   One draw for all flames of a place, one more for their sparks and their smoke. Both games use it (kn/fire.js, fp/zz_fire.js); only on
   a strong computer. Colours are those of the finished picture. */
VR.fire = (() => {
  const T = THREE;
  /* the hull: how wide at which height, both as parts of the flame's own */
  const RING = [[1.04, 0], [1.08, .10], [1.02, .32], [.90, .55], [.74, .78], [.52, .96], [.20, 1.06]];
  const hull = n => { const P = [], I = [], m = RING.length; for (const [r, y] of RING) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = r / Math.cos(Math.PI / n); P.push(Math.cos(a) * k, y, Math.sin(a) * k); } P.push(0, 1.08, 0, 0, 0, 0); const top = m * n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j === m - 1) I.push(a, top, b); else I.push(a, a + n, b, b, a + n, b + n); } for (let i = 0; i < n; i++) I.push(i, (i + 1) % n, top + 1); return { P, I }; };
  const eyeOf = 'uniform highp vec4 vrEyeL, vrEyeR; highp vec3 fiEye(float b) { return cameraPosition - (vrEyeL.w > .5 ? (b > .5 ? vrEyeR.z : vrEyeL.z) : 0.) * vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); }';
  /* aP: foot and height. aS: half width along x and z, its own number, how strong. aL: which way the wind bends it, how pale its heart is */
  const VERT = () => `attribute vec4 aP, aS, aL; varying highp vec3 vP; varying vec4 vA, vB, vC; varying float vI; varying float vOut; uniform vec3 uFi;
void main(){ float y = position.y, H = aP.w * (.80 + .20 * uFi.y); vec3 w = aP.xyz + vec3(position.x * aS.x + aL.x * y * y * H, y * H - .01, position.z * aS.y + aL.y * y * y * H); vP = w; vA = vec4(aP.xyz, H); vB = aS; vI = ${VR.pairs ? 'float(VR_COPY)' : '0.'};
  vec3 m = cameraPosition - aP.xyz - vec3(aL.x * .22 * H, .47 * H, aL.y * .22 * H); float d = length(m), k = H / max(d, .001), s = mix(5., 12.4, smoothstep(.03, .7, k)) * mix(1., .60, smoothstep(.8, 2.4, k)); vOut = length(m / vec3(aS.x * 1.3, H * .75, aS.y * 1.3)) > 1. ? 1. : 0.; vC = vec4(aL.xy, floor(s + .5), aL.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (aS.w <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`;
  /* o.heat: GLSL that turns the finished colour c into another one (Fliegenpilz's trip) */
  const FRAG = o => `varying highp vec3 vP; varying vec4 vA, vB, vC; varying float vI; varying float vOut; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uFi; ${eyeOf} ${o.head || ''}
void main(){ if (gl_FrontFacing != (vOut > .5)) discard; highp vec3 eye = fiEye(vI), o = eye - vA.xyz, d = normalize(vP - eye); float H = vA.w; vec2 R = vB.xy / H, L = vC.xy; float sd = vB.z * 7.31, T_ = uTime * .62 * sqrt(2.7 / H);
  /* the way through a ball drawn out to the flame's own shape */
  vec3 s = 1. / vec3(vB.x * 1.24, H * .82, vB.y * 1.24), a = (o - vec3(L.x * .2 * H, .36 * H, L.y * .2 * H)) * s, b = d * s; float A = dot(b, b), B = dot(a, b), D = B * B - A * (dot(a, a) - 1.); if (D <= 0.) discard; D = sqrt(D); float t0 = max((-B - D) / A, vOut > .5 ? dot(vP - eye, d) : .02), t1 = (-B + D) / A; if (d.y < 0.) t1 = min(t1, -o.y / d.y); else if (o.y < 0.) t0 = max(t0, -o.y / max(d.y, .001)); if (t1 <= t0) discard;
  float was = 0., st = (t1 - t0) / vC.z, t = t0 + st * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFi.x), tr = 1., thick = 5.2 / max(vB.x * .5 + vB.y * .5, .02); vec3 c = vec3(0.);
  for (int i = 0; i < 13; i++) { if (t > t1 || tr < .08) break; vec3 p = o + d * t; float y = max(p.y / H, 0.), up = y - .2 * y * y; vec2 X = p.xz / H - L * y * y; vec2 w = textureLod(uNoise, vec2((X.x + X.y * .6) * .60 + sd, T_ - up * .38), 1.).gb - .46;
    vec2 l = X + w * (.05 + .42 * y), q = l / R, h2 = vec2(0.); float r2 = dot(q, q); bool far_ = r2 > 1.05 || y > 1.05; if (!far_) h2 = textureLod(uNoise, l * 1.02 + vec2(sd * .43 + T_ * .034, sd * .19 - T_ * .055), 1.).gb - .46; float n = h2.x + h2.y * .55, h = max(1. - r2 * .95, 0.) * (.53 + 2.6 * n) * (1. + .16 * sin(T_ * 9.8 + n * 11. + sd * 5.));
    float f = (h - y) / (.26 + .5 * y) + w.y * .8 * min(y * 1.6, 1.) - .25 * smoothstep(.10, .0, y); { vec2 e = X / R; f -= smoothstep(-.18, .0, length(e) - mix(1.06, .62, y)) * 1.5 + smoothstep(.82, 1.04, y) * 1.4; } if (far_) f = min(f, -.35 - (r2 - 1.05) * .8);
    if (f > 0.) { float ro = smoothstep(0., .30, f) * smoothstep(-.02, .20, y + h2.y * .3), k = min(f, 1.15) * mix(.5, 1., smoothstep(.02, .20, y)) + .10 + vC.w - y * .25;
      vec3 e = vec3(smoothstep(-.05, .20, k) * .78 + smoothstep(.15, .50, k) * .30, smoothstep(.02, .55, k) * .43 + smoothstep(.50, 1.05, k) * .44, smoothstep(.45, 1.05, k) * .26 + smoothstep(.90, 1.5, k) * .42 + .006) * mix(.62, 1., smoothstep(.05, .50, y)); e += vec3(-.10, .02, .30) * smoothstep(.09, .0, y) * smoothstep(.5, .1, f);
      float al = 1. - exp(-(ro + was) * .5 * st * thick); was = ro; c += tr * al * e; tr *= 1. - al * mix(.42, .86, smoothstep(.05, .50, y)); } else was = 0.;
    t += st * (1. + clamp(-f * 1.15 - .2, 0., 1.7)); }
  float a_ = 1. - tr; if (a_ < .004) discard; /* a thin flame is red, only a thick one is yellow */ c.g *= mix(.62, 1., smoothstep(.15, .95, c.r)); c.b *= smoothstep(.25, 1.05, c.r); c *= .90 + .14 * uFi.y; ${o.heat ? 'float y = clamp((vP.y - vA.y) / H, 0., 1.); ' + o.heat : ''} gl_FragColor = vec4(c * vB.w, a_ * vB.w); }`;
  /* sparks that go up and wander, and smoke with the fire's light on its belly. Everything from one number each, nothing is moved by hand.
     aP: foot, height of the flame. aS: its own number, how wide the bed is, kind (0 spark, 1 smoke), how strong */
  const VERT2 = `attribute vec4 aP, aS; varying vec2 vU; varying vec4 vS; uniform float uTime; uniform vec4 uWi;
void main(){ vU = position.xy * 2.; vS = vec4(0.); float s = aS.x, r1 = fract(s * 7.13), r2 = fract(s * 13.7), r3 = fract(s * 29.3), H = aP.w; vec3 q, v; float z; if (aS.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (aS.z < .5) { float T_ = 1.1 + 1.9 * r1, x = uTime / T_ + s * 17., l = fract(x), n = floor(x), a = fract(n * .37 + r2) * 6.283, b = fract(n * .71 + r3), g = l * T_; vec2 o = vec2(cos(a), sin(a)) * sqrt(b) * aS.y * .8;
    #define SP(g_) (vec3(o * (1. - .35 * min((g_), 1.)) + vec2(sin((g_) * 3.1 + a * 5.), cos((g_) * 2.7 + a * 3.)) * (.05 + .16 * (g_)) * (.4 + b) + uWi.xy * (g_) * (g_) * .30, 0.) + vec3(0., 0., .10 * H + (1.15 + 1.5 * r3) * (g_) * sqrt(H * .5) - .12 * (g_) * (g_)))
    q = SP(g).xzy; v = SP(g + .03).xzy - q; z = (.0085 + .009 * r2) * (1. - l * .5); vS = vec4(0., l, r1, smoothstep(0., .05, l) * (1. - l * l) * (.6 + .4 * sin(uTime * 31. + s * 90.)) * aS.w);
    vec3 c = aP.xyz + q, F = normalize(cameraPosition - c), U_ = normalize(v - F * dot(v, F) + vec3(0., .0001, 0.)), R_ = cross(U_, F); float far = distance(cameraPosition, c); z = max(z, far * .0011); gl_Position = projectionMatrix * viewMatrix * vec4(c + R_ * position.x * 2. * z + U_ * position.y * 2. * (z + length(v) * .40), 1.); return; }
  float l = fract(uTime * .115 + s), a = s * 40. + l * 1.3, k = mix(.42, 1.35, l) * aS.y; q = vec3(sin(l * 5. + s * 20.) * .10 * H * l, H * (.72 + l * 1.10), cos(l * 4. + s * 9.) * .08 * H * l) + vec3(uWi.x, 0., uWi.y) * l * l * H * .55; vS = vec4(1., l, r1, smoothstep(0., .18, l) * pow(1. - l, 1.5) * aS.w); vec4 c = viewMatrix * vec4(aP.xyz + q, 1.); c.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * 2. * k; gl_Position = projectionMatrix * c; }`;
  const FRAG2 = o => `varying vec2 vU; varying vec4 vS; uniform sampler2D uNoise; uniform vec3 uFi, uSm; uniform float uTime; ${o.head || ''}
void main(){ if (vS.w < .004) discard; float d = length(vU); if (d > 1.) discard; vec3 c; float a;
  if (vS.x < .5) { a = smoothstep(1., .25, d) * vS.w; c = mix(vec3(1., .74, .30), vec3(.95, .26, .03), smoothstep(.1, .8, vS.y)) * 1.15; ${o.heat ? 'float y = vS.z; ' + o.heat : ''} gl_FragColor = vec4(c * a, a * .5); return; }
  float n = texture2D(uNoise, vU * .17 + vS.z * 3. + vec2(0., -vS.y * .12)).g, m = texture2D(uNoise, vU * .43 - vS.z * 2.).b; a = smoothstep(1., .15, d + (n - .5) * 1.3) * smoothstep(.22, .72, n * .7 + m * .45) * vS.w * .30; c = uSm + vec3(.55, .20, .05) * uFi.y * pow(1. - vS.y, 3.) * clamp(.75 - vU.y * .45, 0., 1.); gl_FragColor = vec4(c * a, a); }`;
  const inst = (n, names) => { const g = new T.InstancedBufferGeometry(), A = {}; for (const k of names) { A[k] = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); A[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0; return [g, A]; };
  const over = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const add = (m, name, order, vr) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.name = m.material.name = name; m.material.userData.vr = vr; return m; };
  return {
    /* o: n flames, sparks, noise and time (uniforms), smoke (colour of the smoke), head and heat (GLSL), uniforms */
    make(o) {
      const h = hull(12), [g, A] = inst(o.n, ['aP', 'aS', 'aL']); g.setIndex(h.I); g.setAttribute('position', new T.Float32BufferAttribute(h.P, 3)); const u = { uNoise: o.noise, uTime: o.time, uFi: { value: new T.Vector3(0, 1, 0) }, uWi: { value: new T.Vector4() }, uSm: { value: new T.Color(...(o.smoke || [.05, .055, .075])) }, ...(o.uniforms || {}) };
      const body = add(new T.Mesh(g, new T.ShaderMaterial({ ...over, side: T.DoubleSide, uniforms: u, vertexShader: VERT(), fragmentShader: FRAG(o) })), 'flames', o.order || 6, { grade: false, add: true });
      const [g2, B] = inst(o.sparks, ['aP', 'aS']), q = new T.PlaneGeometry(1, 1); g2.setIndex(q.index); g2.setAttribute('position', q.attributes.position); const bits = add(new T.Mesh(g2, new T.ShaderMaterial({ ...over, side: T.DoubleSide, uniforms: u, vertexShader: VERT2, fragmentShader: FRAG2(o) })), 'sparks', (o.order || 6) + 1, { grade: false, add: true });
      let i = 0, j = 0; return {
        body, bits, u, begin() { i = j = 0; u.uFi.value.x = Math.random(); },
        flame(x, y, z, H, rx, rz, seed, k = 1, lx = 0, lz = 0, pale = 0) { if (i >= o.n) return; A.aP.setXYZW(i, x, y, z, H); A.aS.setXYZW(i, rx, rz, seed, k); A.aL.setXYZW(i++, lx, lz, pale, 0); },
        spark(x, y, z, H, wide, seed, kind = 0, k = 1) { if (j >= o.sparks) return; B.aP.setXYZW(j, x, y, z, H); B.aS.setXYZW(j++, seed, wide, kind, k); },
        end() { g.instanceCount = i; g2.instanceCount = j; body.visible = i > 0; bits.visible = j > 0; for (const k in A) A[k].needsUpdate = true; for (const k in B) B[k].needsUpdate = true; } }; } };
})();
/* a candle in ink, for the board that counts Krampus's strength (16_ui.js). x: its middle, y: its foot, w: how thick, h: how tall the wax is.
   One that has gone out is burnt down, with a thread of smoke. no: every one has drips and a lean of its own */
VR.inkCandle = (g, x, y, w, h, on, no = 0) => {
  const r = (k => k - Math.floor(k))(Math.sin(no * 12.9898 + 4.1) * 43758.5453), r2 = (k => k - Math.floor(k))(Math.sin(no * 78.233 + 1.7) * 43758.5453), top = y - h * (on ? .94 + .12 * r : .50 + .16 * r), a = w / 2, q = g.createLinearGradient(x - a, 0, x + a, 0); g.save(); g.lineCap = 'round';
  for (const [t, c] of on ? [[0, '#a8875c'], [.30, '#fbf0d6'], [.62, '#e6cfa2'], [1, '#8a6a44']] : [[0, '#3a3735'], [.32, '#77726c'], [.65, '#5a5550'], [1, '#2c2a29']]) q.addColorStop(t, c); g.fillStyle = q; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, top + a * .3); g.quadraticCurveTo(x - a, top, x, top); g.quadraticCurveTo(x + a, top, x + a, top + a * .3); g.lineTo(x + a, y); g.closePath(); g.fill();
  /* drips, and the light that shines down into the wax */ for (const [e, l] of [[-1, .22 + .3 * r], [1, .14 + .34 * r2]]) { g.fillStyle = on ? (e < 0 ? '#f3e3bf' : '#c9a877') : '#6a655f'; g.beginPath(); g.ellipse(x + e * a * .82, top + (y - top) * l * .5, a * .34, (y - top) * l * .5 + a * .2, 0, 0, 7); g.fill(); }
  if (!on) { g.strokeStyle = 'rgba(190,196,210,.38)'; g.lineWidth = Math.max(1, w * .13); g.beginPath(); g.moveTo(x, top - h * .10); g.bezierCurveTo(x + a * 1.1, top - h * .30, x - a * 1.2, top - h * .48, x + a * .5, top - h * .78); g.stroke(); g.strokeStyle = '#141210'; g.lineWidth = Math.max(1.2, w * .18); g.beginPath(); g.moveTo(x, top); g.lineTo(x + a * .25, top - h * .11); g.stroke(); g.restore(); return; }
  { const k = g.createLinearGradient(0, top, 0, top + h * .5); k.addColorStop(0, 'rgba(255,170,70,.75)'); k.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = k; g.fillRect(x - a, top, w, h * .5); g.fillStyle = '#ffedb8'; g.beginPath(); g.ellipse(x, top + a * .16, a * .84, a * .28, 0, 0, 7); g.fill(); }
  const f = h * (.70 + .14 * r2), b = top - h * .05, lean = (r - .5) * a * .9, drop = (W_, H_, y0) => { g.beginPath(); g.moveTo(x + lean, b - f * H_); g.bezierCurveTo(x + lean * .6 + W_ * .55, b - f * H_ * .66, x + W_ * 1.18, b - f * .30, x + W_ * .62, b - f * y0); g.quadraticCurveTo(x, b + f * .05, x - W_ * .62, b - f * y0); g.bezierCurveTo(x - W_ * 1.18, b - f * .30, x + lean * .6 - W_ * .55, b - f * H_ * .66, x + lean, b - f * H_); g.fill(); };
  { const k = g.createRadialGradient(x, b - f * .42, 0, x, b - f * .42, f * .78); k.addColorStop(0, 'rgba(255,150,50,.55)'); k.addColorStop(.45, 'rgba(255,120,30,.20)'); k.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = k; g.fillRect(x - f * .8, b - f * 1.25, f * 1.6, f * 1.65); }
  { const k = g.createLinearGradient(0, b, 0, b - f); k.addColorStop(0, 'rgba(60,96,230,.85)'); k.addColorStop(.16, 'rgba(150,110,150,.85)'); k.addColorStop(.30, '#ff9a2c'); k.addColorStop(.70, '#ffb545'); k.addColorStop(1, 'rgba(255,110,24,.75)'); g.fillStyle = k; drop(a * .92, 1, .06); }
  { const k = g.createLinearGradient(0, b, 0, b - f * .84); k.addColorStop(.12, 'rgba(255,214,120,0)'); k.addColorStop(.38, '#fff6cf'); k.addColorStop(.75, '#ffeeb0'); k.addColorStop(1, 'rgba(255,200,90,.2)'); g.fillStyle = k; drop(a * .56, .82, .14); }
  g.strokeStyle = '#1a120c'; g.lineWidth = Math.max(1.2, w * .16); g.beginPath(); g.moveTo(x, top + a * .1); g.lineTo(x + lean * .12, b - f * .13); g.stroke(); g.restore();
};
