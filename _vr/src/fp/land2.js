/* ---------- The night under the sleigh ----------
   What the flat game shows from far above, seen from a bench a few metres over the roofs: snow with drifts, ruts and prints, lamps and
   windows that lie on it, thick roofs, woods up to the mountains. The rules, the course and all forty chimneys stay where they are.
   Everything is made once, before the lists of instances are mirrored. land.load() is called by load() in 20_fp.js. */
{
  const LA = vkFirst.land = {}, rich = () => VR.tier.id === 'high', WARM = 'vec3(1., .50, .16)', col3 = c => new T.Color(c);
  const Lu = { uVA: { value: null }, uVB: { value: null }, uSN: { value: null }, uTexel: { value: 1 / 2048 } };

  /* --- one tile of snow: the slope of drifts and wind ripples in red and green, their height in blue --- */
  function snowTile() {
    const S = 512, src = TX.noise.image.getContext('2d').getImageData(0, 0, 256, 256).data, H = new Float32Array(S * S), M_ = 1.0;
    const nz = (x, y, c) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, x0 = X & 255, x1 = (X + 1) & 255, y0 = (Y & 255) << 8, y1 = ((Y + 1) & 255) << 8, p = src[(y0 + x0) * 4 + c], q = src[(y0 + x1) * 4 + c], r = src[(y1 + x0) * 4 + c], s = src[(y1 + x1) * 4 + c]; return (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b) / 255; };
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      const l = nz(x * .5, y * .5, 1), w = nz(x * .5 + 77, y * .5 + 31, 1), ph = TAU * (6 * x / S + 4 * y / S) + w * 7.5, rp = Math.sin(ph), k = Math.max(0, Math.min(1, (nz(x * .5 + 140, y * .5 + 90, 1) - .36) * 4.2));
      H[i] = .62 * l + .085 * k * (1 - Math.pow(Math.abs(rp), .75)) + .05 * nz(x, y, 2) + .018 * nz(x * 2, y * 2, 2);
    }
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S), p = d.data, k = S / 16 / 2 / .9 * 127 * M_;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = H[y * S + ((x + 1) & 511)] - H[y * S + ((x - 1) & 511)], b = H[((y + 1) & 511) * S + x] - H[((y - 1) & 511) * S + x]; p[i * 4] = 128 + a * k; p[i * 4 + 1] = 128 + b * k; p[i * 4 + 2] = H[i] * 330; p[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = rich() ? 8 : 2; return t;
  }

  /* --- shared by everything white: the light of the northern lights on a slope, and crystals that catch the moon --- */
  const GL_SNOW = `uniform sampler2D uVA, uVB, uSN; uniform float uTexel;
    vec3 vkLaur(vec3 n, vec2 p){ float q = texture2D(uNoise, p * .0031 + uTime * .0016).g, q2 = texture2D(uNoise, p.yx * .0047 - uTime * .0011 + .4).g; vec3 a = mix(vec3(.08, .92, .58), vec3(.16, .52, 1.), smoothstep(.36, .64, q2)), b = mix(vec3(.80, .22, .95), vec3(.30, .34, 1.), smoothstep(.40, .68, q)); float x = max(dot(n, vec3(.807, .452, .379)), 0.), y = max(dot(n, vec3(-.364, .416, .833)), 0.); return (a * x * x * smoothstep(.34, .60, q) + b * y * y * smoothstep(.60, .38, q)) * uTrip * uGent; }
    float vkLspk(vec2 p, vec3 v){ vec2 s = p * 6.5; float f = fwidth(s.x) + fwidth(s.y); if (f > 1.5) return 0.; vec3 r = texture2D(uNoise, (floor(s) + .5) / 256.).rgb; float d = length(fract(s) - .25 - .5 * vec2(r.g, fract(r.r * 7.))), t = abs(sin(r.r * 63. + dot(v, vec3(31., 57., 43.)) * .55 + uTime * .6)); t *= t; t *= t; t *= t; return smoothstep(.17, .02, d) * step(.45, r.r) * t * smoothstep(1.5, .3, f); }
    vec3 vkLwarm(vec2 p){ vec3 b = texture2D(uVB, (p + 190.) / 380.).rgb; float on = texture2D(uLF, (p - uLFr.xy) / uLFr.zw).r * uLFOn; return ${WARM} * (b.r * (1.45 + .08 * sin(uTime * 5. + p.x)) + b.g * mix(.55, 2.1, smoothstep(.10, .42, on))); }`;

  LA.ground = mat => {
    const rx = rich();
    return painted(new T.MeshLambertMaterial(), { rim: 0, tint: 0, hue: .03, sat: .1, wave: .6, uniforms: Lu, fHead: GL_SNOW + ' vec2 gL_ = vec2(0.); vec4 sL_ = vec4(0.);',
      fColor: `{ vec2 p_ = vWP.xz, u_ = (p_ + 190.) / 380.; vec3 A_ = texture2D(uVA, u_).rgb, B_ = texture2D(uVB, u_).rgb; vec2 ex_ = vec2(uTexel, 0.), ez_ = vec2(0., uTexel);
        vec2 ga_ = vec2(texture2D(uVA, u_ + ex_).r - texture2D(uVA, u_ - ex_).r, texture2D(uVA, u_ + ez_).r - texture2D(uVA, u_ - ez_).r), gb_ = vec2(texture2D(uVB, u_ + ex_).b - texture2D(uVB, u_ - ex_).b, texture2D(uVB, u_ + ez_).b - texture2D(uVB, u_ - ez_).b);
        vec3 a_ = texture2D(uSN, p_ / 23.).rgb, b_ = texture2D(uSN, vec2(p_.y, -p_.x) / 7.3).rgb, c_ = texture2D(uSN, p_ / 97. + .2).rgb;
        vec2 g_ = (c_.rg - .5) * 2.6 + (a_.rg - .5) * 1.9 + vec2(.5 - b_.g, b_.r - .5) * .9; float h_ = c_.b * .42 + a_.b * .36 + b_.b * .22;
        float la_ = smoothstep(.26, .60, A_.r + (b_.b - .5) * .30), ic_ = smoothstep(.40, .60, A_.g + (a_.b - .5) * .20); ic_ *= 1. - .85 * smoothstep(.56, .68, a_.b * .6 + c_.b * .4);
        g_ *= 1. - .70 * la_; g_ += ga_ * -2.2 + gb_ * -2.6;
        vec3 s_ = mix(vec3(.34, .43, .68), vec3(.78, .86, .99), smoothstep(.30, .66, h_)); s_ = mix(s_, vec3(.33, .38, .53), la_ * .60); s_ *= 1. - .34 * B_.b; s_ *= mix(vec3(1.), vec3(.26, .31, .50), A_.b);
        diffuseColor.rgb = mix(s_, vec3(.03, .055, .10), ic_); gL_ = g_ * (1. - ic_); sL_ = vec4(h_, la_, ic_, b_.b); }`,
      fNormal: 'normal = normalize(normal - mat3(viewMatrix) * vec3(gL_.x, 0., gL_.y));',
      fGlow: `{ vec3 N_ = normalize(vWN - vec3(gL_.x, 0., gL_.y)), al_ = diffuseColor.rgb; outgoingLight += al_ * vkLaur(N_, vWP.xz) * .42; outgoingLight += al_ * vkLwarm(vWP.xz) * (.45 + 1.1 * sL_.x);
        outgoingLight += vec3(.85, .95, 1.2) * vkLspk(vWP.xz, vd_) * (1. - sL_.y) * (1. - sL_.z) * 1.6;
        if (sL_.z > .01) { vec3 r_ = reflect(-vd_, normalize(vec3((sL_.w - .5) * .05, 1., (sL_.x - .5) * .05))); float el_ = max(r_.y, .02), az_ = atan(r_.x, r_.z), t1_ = texture2D(uNoise, vec2(az_ * 1.3 + uTime * .004, el_ * .06)).g, t2_ = texture2D(uNoise, vec2(az_ * .35 - uTime * .002, .3)).b;
          vec3 k_ = mix(vec3(.09, .15, .32), vec3(.015, .025, .08), smoothstep(0., .7, el_)) + mix(vec3(.05, .80, .48), vec3(.62, .16, .85), smoothstep(.40, .62, t2_)) * smoothstep(.42, .72, t1_) * smoothstep(.03, .22, el_) * smoothstep(1., .45, el_) * (.35 + .65 * uTrip); float cr_ = smoothstep(.016, .0, abs(texture2D(uNoise, vWP.xz * .037).g - .5)) + .6 * smoothstep(.014, .0, abs(texture2D(uNoise, vWP.zx * .061 + .3).b - .5)); k_ += vec3(.20, .28, .42) * cr_ * .8 + vec3(.05, .08, .13) * sL_.x;
          outgoingLight = mix(outgoingLight, k_ + vkLwarm(vWP.xz) * .35, sL_.z); } }` });
  };

  /* --- the two maps of the valley: what is trodden, frozen or in the dark, and where warm light lies --- */
  const HALF = 190; let cA = null, cB = null, one = 1; const X = v => (v + HALF) * one;
  function maps(old) {
    const S = rich() ? 2048 : 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }; one = S / (2 * HALF); Lu.uTexel.value = 1 / S;
    cA = mk(); cB = mk(); const a = cA.getContext('2d'), b = cB.getContext('2d'); a.imageSmoothingQuality = 'high'; a.drawImage(old, 0, 0, S, S); b.fillStyle = '#000'; b.fillRect(0, 0, S, S); b.globalCompositeOperation = 'lighter'; a.globalCompositeOperation = 'lighter';
    const L = course.L;
    /* lamps: a pool of light round each foot */
    const lamps = LA.lamps = []; village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.glow) { const m = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); lamps.push([m.elements[12], m.elements[14]]); } } });
    for (const [x, z] of lamps) { const r = 6.4 * one, q = b.createRadialGradient(X(x), X(z), 0, X(x), X(z), r); q.addColorStop(0, 'rgba(255,0,0,.95)'); q.addColorStop(.10, 'rgba(255,0,0,.72)'); q.addColorStop(.34, 'rgba(255,0,0,.27)'); q.addColorStop(1, 'rgba(255,0,0,0)'); b.fillStyle = q; b.fillRect(X(x) - r, X(z) - r, r * 2, r * 2); }
    /* windows: each throws its own shape, with the cross of its frame, a few steps out over the snow */
    for (const h of village.houses) {
      const o = LA.styles[h.k]; b.save(); b.translate(X(h.x), X(h.z)); b.rotate(-h.ry); b.scale(one, one); b.filter = `blur(${(.13 * one).toFixed(2)}px)`;
      const beam = (x, z, a, w = 1) => { b.save(); b.translate(x, z); b.rotate(-a); const q = b.createLinearGradient(0, .3, 0, 5.2); q.addColorStop(0, 'rgba(0,255,0,.92)'); q.addColorStop(.35, 'rgba(0,255,0,.55)'); q.addColorStop(1, 'rgba(0,255,0,0)'); b.fillStyle = q; for (const s of [-1, 1]) { b.beginPath(); b.moveTo(s * .05, .3); b.lineTo(s * .40 * w, .3); b.lineTo(s * 1.25 * w, 5.2); b.lineTo(s * .14, 5.2); b.fill(); } b.restore(); };
      for (const s of [-1, 1]) { for (const e of [-1, 1]) beam(e * o.w * .31, s * o.d / 2, s > 0 ? 0 : Math.PI); for (const e of [-1, 1]) beam(s * o.w / 2, e * o.d * .26, s * Math.PI / 2); } b.restore();
    } b.filter = 'none';
    /* ruts of many sleighs along the lane, and prints from door to door */
    b.strokeStyle = 'rgba(0,0,255,.62)'; b.lineCap = 'round'; for (const [off, ph, w] of [[-.55, 0, .16], [.55, 0, .16], [-1.5, 1.7, .13], [-.5, 1.7, .13], [.7, 3.1, .12], [1.7, 3.1, .12]]) { b.lineWidth = Math.max(1, w * one); b.beginPath(); for (let i = 0; i <= 900; i++) { const p = course.at(i / 900 * L), q = Math.sin(i / 3 * .35) * 3 + off + Math.sin(i * .031 + ph) * .7; b[i ? 'lineTo' : 'moveTo'](X(p.x + p.rx * q), X(p.z + p.rz * q)); } b.stroke(); }
    b.fillStyle = 'rgba(0,0,255,.85)'; const step_ = (x, z, a, s) => { b.beginPath(); b.ellipse(X(x + Math.cos(a) * s * .17), X(z - Math.sin(a) * s * .17), .10 * one + .35, .19 * one + .3, -a, 0, TAU); b.fill(); }, walk = P => { let s = 1; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[0] - A[0], B[1] - A[1]); for (let d = 0; d < l; d += .62) { step_(A[0] + (B[0] - A[0]) * d / l, A[1] + (B[1] - A[1]) * d / l, a, s = -s); } } };
    const bow = (x0, z0, x1, z1, k) => { const P = [], dx = x1 - x0, dz = z1 - z0; for (let i = 0; i <= 10; i++) { const t = i / 10, w = Math.sin(t * Math.PI) * k + Math.sin(t * 9) * .25; P.push([x0 + dx * t - dz * .1 * w, z0 + dz * t + dx * .1 * w]); } return P; };
    for (const h of village.houses) { const o = LA.styles[h.k], c = Math.cos(h.ry), q = Math.sin(h.ry), D = o.d / 2 + .9, dx = h.x + q * D, dz = h.z + c * D, p = course.at(h.s + R(-6, 6)); walk(bow(dx, dz, p.x, p.z, R(-1, 1))); const n = village.houses[(h.i + 1) % village.houses.length]; if (Math.hypot(n.x - h.x, n.z - h.z) < 26) { const e = n.ry, E = LA.styles[n.k].d / 2 + .9; walk(bow(dx, dz, n.x + Math.sin(e) * E, n.z + Math.cos(e) * E, R(-1.4, 1.4))); } walk(bow(h.x + c * o.w, h.z - q * o.w, h.x + c * (o.w + R(5, 11)) + q * R(-6, 6), h.z - q * (o.w + R(5, 11)) + c * R(-6, 6), R(-1, 1))); }
    LA.draw = (f) => f(a, b, X, one);
    const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = rich() ? 8 : 2; return t; }; Lu.uVA.value = tex(cA); Lu.uVB.value = tex(cB);
  }

  /* --- walls, roofs, windows and trees in their own colours, by moonlight and lamplight --- */
  const vc = (o = {}) => ({ vertexColors: true, ...o }), low_ = 'exp(-max(vWP.y - .4, 0.) * .42)';
  function paints() {
    const P = LA.mat = {}, lam = (o, p) => painted(new T.MeshLambertMaterial(vc(o)), { uniforms: Lu, hue: .03, tint: .01, sat: .08, ...p, fHead: GL_SNOW + (p.fHead || '') });
    const warm = k => `outgoingLight += diffuseColor.rgb * vkLwarm(vWP.xz + vWN.xz * .9) * ${low_} * ${k};`;
    P.wall = lam({}, { snow: .95, rim: .10, fColor: '{ float n_ = texture2D(uNoise, vec2(vWP.x + vWP.z, vWP.y) * .55).g, m_ = texture2D(uNoise, vec2(vWP.x - vWP.z, vWP.y * .5) * 2.1).b; diffuseColor.rgb *= (.74 + .52 * n_) * (.86 + .28 * m_) * 1.35; }', fGlow: warm('1.9') });
    P.snow = lam({}, { rim: .16, fHead: ' vec2 gL_ = vec2(0.);', fColor: '{ vec3 a_ = texture2D(uSN, vWP.xz / 5.1 + vWP.y * .07).rgb, b_ = texture2D(uSN, vWP.zx / 15.7).rgb; gL_ = (a_.rg - .5) * .9 + (b_.gr - .5) * .8; diffuseColor.rgb = mix(vec3(.40, .49, .72), vec3(.80, .88, 1.), smoothstep(.25, .66, a_.b * .55 + b_.b * .45)) * mix(.75, 1., diffuseColor.b); }', fNormal: 'normal = normalize(normal - mat3(viewMatrix) * vec3(gL_.x, 0., gL_.y));',
      fGlow: `{ vec3 N_ = normalize(vWN - vec3(gL_.x, 0., gL_.y)); outgoingLight += diffuseColor.rgb * vkLaur(N_, vWP.xz) * .40; outgoingLight += vec3(.85, .95, 1.2) * vkLspk(vWP.xz + vWP.y, vd_) * 1.5; ${warm('1.2')} }` });
    /* a window: panes with a curtain, a candle somewhere behind. Asleep, some houses keep one small light */
    P.pane = lam({}, { vHead: 'attribute float aLit; varying float vLit; varying vec3 vPw;', vBody: '{ vPw = vec3(uv, 0.); float id_ = 0.;\n#ifdef USE_INSTANCING\nid_ = fract(sin(dot(floor(instanceMatrix[3].xz * 3.), vec2(12.9898, 78.233)) + floor(position.x * 1.7) * 3.1 + floor(position.z * 1.7) * 5.3 + floor(position.y) * 7.7) * 4375.5);\n#endif\nvLit = max(aLit, step(.52, id_) * (.16 + .30 * fract(id_ * 7.))); vPw.z = id_; }', fHead: ' varying float vLit; varying vec3 vPw;', rim: 0, sat: 0,
      fGlow: 'float cu_ = smoothstep(.34, .46, abs(vPw.x - .5) + .10 * sin(vPw.y * 9.)), fl_ = .90 + .10 * sin(uTime * (4. + 3. * vPw.z) + vPw.z * 40.); vec2 cd_ = (vPw.xy - vec2(.5, .26)) * vec2(1., 1.25); float gw_ = exp(-dot(cd_, cd_) * 7.); vec3 in_ = mix(vec3(1.5, .62, .14), vec3(3.1, 1.9, .72), gw_) * mix(1., .52, cu_) * fl_; outgoingLight = mix(vec3(.018, .030, .075) + vec3(.05, .09, .16) * pow(1. - abs(dot(n_, vd_)), 2.), in_, clamp(vLit, 0., 1.));' });
    const LN = 'normal = normalize(normalize(vNormal) + (tbn[0] * mapN.x + tbn[1] * mapN.y) * 1.);';
    P.fir = painted(new T.MeshLambertMaterial(vc({ map: TX.fir, normalMap: TX.fir_n, side: T.DoubleSide })), { leafy: 1, fNormal: LN, snow: .96, sway: 1, rim: .10, hue: .03, tint: .01, sat: .05, uniforms: Lu, fHead: GL_SNOW, fColor: 'diffuseColor.rgb *= vec3(.80, 1.02, .98);', fGlow: `outgoingLight += diffuseColor.rgb * (vkLaur(n_, vWP.xz) * .35 + vkLwarm(vWP.xz) * ${low_} * 1.4);` });
    P.bark = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 2.5 }, { snow: .8, sway: .3, rim: .1 });
    P.glow = painted(new T.MeshLambertMaterial(vc()), { rim: 0, fGlow: 'outgoingLight = diffuseColor.rgb * (.94 + .06 * sin(uTime * 6. + vWP.x * 2.));', hue: 0, tint: 0, sat: 0, wave: 0 });
  }
  function swap() {
    const P = LA.mat, to = new Map([[M.vwall, P.wall], [M.vroof, P.snow], [M.pane, P.pane], [M.fir, P.fir], [M.bark, P.bark], [M.glow, P.glow]]);
    village.scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && to.has(o.material)) o.material = to.get(o.material); });
  }

  LA.styles = [{ w: 4.6, d: 5.6, h: 2.7, r: 3.5 }, { w: 5, d: 5, h: 2.5, r: 3.9 }, { w: 4.3, d: 6.2, h: 3.1, r: 3.2 }, { w: 4.8, d: 5.2, h: 2.8, r: 3.6 }];
  LA.load = () => {
    const t0 = performance.now(), keep = seed, g = village.ground, probe = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '#include <common>' }; g.material.onBeforeCompile(probe); Lu.uSN.value = snowTile(); const t1 = performance.now(); maps(probe.uniforms.uVM.value.image); const t2 = performance.now(); paints(); g.material = LA.ground(); swap();
    LA.took = [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round); seed = keep;
  };
}
