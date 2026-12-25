/* ---------- The showman's hands: leather, linen, wool and brass, and the light on them ----------
   There are no lights for the things a player holds, so these gloves carry their own: the flame of his lantern where it hangs, or the candles
   on the chest, the cold of the sky from above, a thin edge of it round the outline. The fingers throw soft shadows on each other and on the
   palm; for that every point asks the bones (as capsules) how much of the sky and of the flame they take away.
   All of it is worked out in the hand's own space, in metres, so it does not matter how large the player is in this world. */
VR.gloveCaps = 18;
VR.glovePaint = F => {
  const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(', ')})`, all = k => F.flatMap(f => f[k].slice(0, 3)).map(v3).join(', '), NC = VR.gloveCaps;
  /* the grain: small pebbles with pores between them, as slopes (red, green) and height (blue); alpha: large soft blotches of wear */
  const n = 256, H = new Float32Array(n * n), B = new Float32Array(n * n), C = 24, rnd = (i, j, k) => { const s = Math.sin(((i + C) % C) * 127.1 + ((j + C) % C) * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, m, k) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), r = (p, q) => { const s = Math.sin(((p % m + m) % m) * 91.7 + ((q % m + m) % m) * 47.3 + k * 13.1) * 24634.6345; return s - Math.floor(s); }; return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * C, Y = y / n * C, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const u = i + p + rnd(i + p, j + q, 1) - X, v = j + q + rnd(i + p, j + q, 2) - Y, d = Math.sqrt(u * u + v * v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = Math.min(1, (b - a) * 2.6), k = y * n + x; H[k] = e * (2 - e) * (.72 + .28 * noise(X, Y, C, 5)) + .12 * noise(X * 4, Y * 4, C * 4, 6); B[k] = .52 * noise(x / n * 3, y / n * 3, 3, 1) + .30 * noise(x / n * 7, y / n * 7, 7, 2) + .18 * noise(x / n * 17, y / n * 17, 17, 3);
  }
  const px = new Uint8Array(n * n * 4), at = (x, y) => H[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; px[k] = 127.5 + (at(x + 1, y) - at(x - 1, y)) * 150; px[k + 1] = 127.5 + (at(x, y + 1) - at(x, y - 1)) * 150; px[k + 2] = Math.min(255, at(x, y) * 235); px[k + 3] = B[y * n + x] * 255; }
  const grain = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.generateMipmaps = true; grain.anisotropy = 8; grain.needsUpdate = true;

  const HAND = `const vec3 J[15] = vec3[15](${all('p')}); const vec3 AX[15] = vec3[15](${all('ax')}); const vec3 EE[15] = vec3[15](${all('e')}); const vec3 LT[5] = vec3[5](${F.map(f => v3([f.at[1], f.at[2], f.at[3] + f.r[5]])).join(', ')});`;
  const vertexShader = `
    attribute vec4 aF, aS; attribute vec3 aW, aX; uniform vec4 uA[5], uT, uW, uC[${NC * 2}], uL, uQ[2]; uniform vec3 uE, uUp;
    varying vec3 vP, vN, vX, vY, vR, vM; varying vec4 vO, vS; varying vec2 vH; flat varying ivec2 vK; ${HAND}
    vec4 qa(vec3 a, float t){ return vec4(a * sin(t * .5), cos(t * .5)); }
    vec4 qm(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
    vec3 qr(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    /* a finger bends like a hose, not like a hinge: each point turns by its own share of the angle, so nothing collapses at the knuckles */
    vec4 bend(int f, vec3 w, inout vec3 p){ int k = f * 3; vec4 a = uA[f], q, r;
      q = qa(AX[k + 2], a.z * w.z); p = J[k + 2] + qr(q, p - J[k + 2]);
      r = qa(AX[k + 1], a.y * w.y); p = J[k + 1] + qr(r, p - J[k + 1]); q = qm(r, q);
      r = f == 0 ? qa(uT.xyz, uT.w * w.x) : qm(qa(vec3(0., 0., 1.), a.w * w.x), qa(AX[k], a.x * w.x)); p = J[k] + qr(r, p - J[k]); return qm(r, q); }
    float shade(vec3 o, vec3 l, float L, float k){ float s = 1.; for (int i = 0; i < ${NC}; i++) { vec4 a = uC[i * 2], b = uC[i * 2 + 1]; if (a.w <= 0.) continue; vec3 ba = b.xyz - a.xyz, oa = o - a.xyz; float od = dot(oa, l), db = dot(l, ba), bb = dot(ba, ba), ob = dot(oa, ba), t = (db * ob - od * bb) / max(bb - db * db, 1e-9), h = clamp((ob + db * max(t, 0.)) / bb, 0., 1.); t = clamp(dot(a.xyz + ba * h - o, l), 1e-4, L); float d = length(a.xyz + ba * h - o - l * t) - mix(a.w, b.w, h), c = clamp(k * d / t + .5, 0., 1.); s = min(s, c * c * (3. - 2. * c)); } return s; }
    void main(){
      vec3 p = position, p1 = position, p2 = position; int f = int(aF.x + .5), g = int(aF.y + .5); vec4 q = bend(f, aW, p1), q2; p = p1;
      if (aF.z > .001) { q2 = bend(g, aX, p2); p = mix(p1, p2, aF.z); if (dot(q, q2) < 0.) q2 = -q2; q = normalize(mix(q, q2, aF.z)); }
      else if (aF.z < -.5) { q2 = bend(g, aX, p2); p = p1 + p2 - position; q = qm(q2, q); }
      { vec4 w = qa(uW.xyz, uW.w * aF.w); p = qr(w, p); q = qm(w, q); }
      vec3 n = qr(q, normal); vR = position; vM = normal; vX = qr(q, vec3(1., 0., 0.)); vY = qr(q, vec3(0., 1., 0.)); vN = n; vS = vec4(aS.xyz, aF.x); vK = ivec2(int(aS.w + .5), f); p *= .001; vP = p;
      float ao = 1.; for (int i = 0; i < ${NC}; i++) { vec4 a = uC[i * 2], b = uC[i * 2 + 1]; if (a.w <= 0.) continue; vec3 ba = b.xyz - a.xyz, pa = p - a.xyz; float t = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.), r = mix(a.w, b.w, t); vec3 d = ba * t - pa; float d2 = dot(d, d); ao *= 1. - clamp(dot(n, d) * inversesqrt(d2) * .85 + .15, 0., 1.) * min(r * r / d2, 1.) * .88; }
      vec3 o = p + n * .003, l = uL.xyz - o; float L = length(l), s1 = 1., s2 = 1., s3 = 1.; if (uL.w > .003 && dot(l, n) > -.2 * L) s1 = shade(o, l / L, L, 5.) * mix(1., .26, smoothstep(.48, .90, -dot(l, uUp) / L));   /* the lantern's own roof keeps its light from what is right above it */
      if (uQ[0].w > .003) { l = uQ[0].xyz - o; L = length(l); s2 = shade(o, l / L, L, 4.); } if (uQ[1].w > .003) { l = uQ[1].xyz - o; L = length(l); s3 = shade(o, l / L, L, 4.); }
      vO = vec4(ao, s1, s2, s3); vH = vec2(shade(o, uUp, 1., 1.6), aF.w); gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(p, 1.)); }`;
  const fragmentShader = `
    uniform sampler2D uG; uniform vec4 uA[5], uL, uQ[2]; uniform vec3 uE, uUp, uMoon, uSky, uLow, uWarm, uAmb; uniform float uMoonK, uRim;
    varying vec3 vP, vN, vX, vY, vR, vM; varying vec4 vO, vS; varying vec2 vH; flat varying ivec2 vK; ${HAND}
    vec3 lamp(vec3 n, vec3 v, vec3 l, float ro, float f0, float wrap, out float sp){ float nl = dot(n, l), a = ro * ro; a *= a; vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), lh = max(dot(l, h), .1), d = nh * nh * (a - 1.) + 1.; sp = max(nl, 0.) * a / (d * d) * (f0 + (1. - f0) * pow(1. - lh, 5.)) / (lh * lh * (ro + .5) * 4.); return vec3(max(nl + wrap, 0.) / (1. + wrap)); }
    /* a seam d millimetres away: how high it stands, how steep it is */
    vec2 ridge(float d, float w){ float h = exp(-d * d / (w * w)); return vec2(h, -2. * d / (w * w) * h); }
    void main(){
      vec3 n = normalize(vN), v = normalize(uE - vP), X = vX, Y = vY, Z = cross(vX, vY), nr = normalize(vM), slope = vec3(0.), alb, tint = vec3(1.); int kind = vK.x, f = vK.y; if (!gl_FrontFacing) n = -n;
      float ro = .64, f0 = .04, groove = 0., thread = 0., wear = 0., alpha = 1., sheen = 0., ao = vO.x;
      vec3 w = max(abs(nr) - .3, 0.); w /= w.x + w.y + w.z; vec3 r = vR; if (kind == 6 || kind == 5) r += 7.; vec4 a = texture2D(uG, r.yz * .058), b = texture2D(uG, r.xz * .058 + .37), c = texture2D(uG, r.xy * .058 + .71); vec4 big = texture2D(uG, r.xy * .0131 + r.z * .009);
      vec3 gs = vec3(0., a.xy * 2. - 1.) * w.x + vec3(b.x * 2. - 1., 0., b.y * 2. - 1.) * w.y + vec3(c.xy * 2. - 1., 0.) * w.z; float gh = a.z * w.x + b.z * w.y + c.z * w.z, bl = big.w;
      if (kind == 0 || kind == 5 || kind == 6) {
        float grit = .44; vec3 E = X, sd = vec3(0.);
        if (kind == 0) {
          float s = vS.x, rr = max(length(vS.yz), 3.), ph = atan(vS.y, vS.z), ap = abs(ph), co = vS.z / rr; vec3 at = LT[f], e = EE[f * 3 + (s > at.y ? 2 : s > at.x ? 1 : 0)]; E = X * e.x + Y * e.y + Z * e.z; vec3 S = normalize(cross(n, E)) * (ph < 0. ? 1. : -1.); float pure = step(abs(vS.w - float(f)), .004) /* not where two fingers meet in one triangle */, fin = pure * (f == 0 ? smoothstep(at.x - 6., at.x + 6., s) : smoothstep(9., 18., s));
          /* creases across the joints: many fine ones on the back, fewer and deeper ones on the inside, where the leather is pushed together */
          vec3 j = s - vec3(1., at.xy), q = exp(-j * j / vec3(38., 26., 20.)), bn = clamp(uA[f].xyz * .75, 0., 1.); if (f == 0) q.x = 0.; float back = smoothstep(-.15, .55, co), inn = smoothstep(.10, -.60, co), wob = 1.3 * sin(ph * 1.9 + float(f) * 2.1) + (bl - .5) * 15.; q *= pure;
          float eb = dot(q, vec3(.7, 1., .8) * (1. - .62 * bn)) * back * smoothstep(.22, .62, bl), ei = dot(q, vec3(.0, 1., .85) * (.55 + .6 * bn)) * inn, x1 = (s + wob) * 2.75, x2 = (s + wob * .6) * 1.55, c1 = .5 + .5 * cos(x1), c2 = .5 + .5 * cos(x2); c1 *= c1; c2 *= c2;
          float dn = eb * c1 * .55 + ei * c2 * .9, dd = -eb * .55 * (.5 + .5 * cos(x1)) * sin(x1) * 2.75 - ei * .9 * (.5 + .5 * cos(x2)) * sin(x2) * 1.55; slope -= E * dd * .30; groove += dn * .75;
          wear += dot(q, vec3(.55, .9, .75)) * back * (.55 + .45 * bl) + smoothstep(at.z - 13., at.z, s) * .5; ro -= .07 * dot(q, bn) * back;
          /* a strip is sewn in along both sides of every finger: two seams, with thread */
          if (fin > 0.) { float s1 = f == 0 ? 1.55 : 1.02, s2 = f == 0 ? 9. : 2.12, d1 = (ap - s1) * rr, d2 = (ap - s2) * rr, d = abs(d1) < abs(d2) ? d1 : d2; vec2 k = ridge(d, .62); float end = fin * smoothstep(at.z - 1., at.z - 6., s); slope += S * k.y * .34 * end; groove += end * (exp(-pow(abs(d) - 1.15, 2.) * 5.) * .42); thread = end * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(s * 2.75)); wear += k.x * end * .35; }
          if (f == 0) { float d = s - (at.x - 13.) - 2.5 * sin(ph + .6); vec2 k = ridge(d, .7); float m = pure * smoothstep(21., 15., rr); slope += E * k.y * .34 * m; groove += m * exp(-pow(abs(d) - 1.2, 2.) * 5.) * .42; thread = max(thread, m * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(ph * 14.))); }
          /* down the outer edge of the hand, and twice round the hem */
          float pm = 1. - smoothstep(4., 14., s) * step(.5, float(f)); if (pm > 0.) { float d = vR.z + 3.5 + vR.y * .01, m = pm * smoothstep(.45, .8, nr.x) * step(0., vR.x) * smoothstep(-14., -9., vR.y); vec2 k = ridge(d, .62); slope += Z * k.y * .34 * m; groove += m * exp(-pow(abs(d) - 1.15, 2.) * 5.) * .42; thread = max(thread, m * smoothstep(.46, .26, abs(d)) * smoothstep(-.35, .15, cos(vR.y * 2.75)));
            float y = vR.y + 15.6; m = smoothstep(4., 2., abs(y)); k = ridge(y, .55); slope += Y * k.y * -.30 * m; groove += m * k.x * .5; thread = max(thread, m * smoothstep(.40, .22, abs(y)) * smoothstep(-.2, .3, cos(atan(vR.x, vR.z) * 62.))); }
          /* the palm: a few long folds that open and close with the fist, and a shine from years of handles */
          float palm = smoothstep(-.35, -.85, nr.z) * (1. - fin); if (palm > 0.) { float u = vR.y - 62. - vR.x * .22 + 5. * sin(vR.x * .05), t = vR.y - 74. + vR.x * .10 + 3. * sin(vR.x * .07 + 1.); vec2 k = ridge(u, .8), l = ridge(t, .7); slope -= Y * (k.y + l.y) * .30 * palm; groove += (k.x + l.x) * .6 * palm; wear += palm * .30 * bl; ro -= palm * .05; }
        } else if (kind == 5) { thread = smoothstep(.62, .42, abs(vS.y)) * smoothstep(-.35, .15, cos(vS.x * 2.75)); wear = .35; grit = .3; groove = smoothstep(.72, 1., abs(vS.y)) * .7; }
        else { float d = abs(vS.y) - (vS.z - 1.35); if (vS.x > 75.) d = max(d, length(vec2(vS.x - 75.4, vS.y)) - 4.); vec2 k = ridge(d, .5); groove = k.x * .4 + smoothstep(.6, 1.4, d) * .35; thread = smoothstep(.42, .25, abs(d)) * smoothstep(-.35, .15, cos(vS.x * 2.75)); wear = .25 + smoothstep(.3, 1.2, d) * .4; }
        slope += (X * gs.x + Y * gs.y + Z * gs.z) * grit * (1. - .5 * min(wear, 1.));
        wear = clamp(wear * (.55 + .9 * bl) + (gh - .55) * .25, 0., 1.); groove = clamp(groove + (.42 - gh) * .35, 0., 1.);
        /* dark brown calf, handled for thirty winters: the dye has gone from the knuckles, and dirt sits in the folds */
        alb = mix(vec3(.060, .030, .017), vec3(.235, .122, .060), wear) * (.74 + .55 * bl) * (1. - .72 * groove); alb = mix(alb, vec3(.42, .29, .15) * (.7 + .3 * gh), thread * .85); ro = clamp(ro + .06 - .10 * wear + .20 * groove + .16 * thread + (.5 - gh) * .16, .42, .9); f0 = .042; ao *= 1. - .35 * groove;
      } else if (kind == 1) {
        float y = vS.x, t = vS.y, d = y + 26.2; vec2 k = ridge(d, .4); slope += Y * k.y * .25 + (X * gs.x + Y * gs.y) * .10; float st = smoothstep(.34, .16, abs(d)) * smoothstep(-.1, .3, cos(t * 82.)); alb = vec3(.64, .60, .52) * (.90 + .14 * bl) * (1. - .22 * k.x) * (1. - .16 * st); alb *= mix(1., .82, smoothstep(-21.6, -20.2, y) * bl); ro = .82; f0 = .03; ao *= mix(.42, 1., smoothstep(-31.5, -26., y)); sheen = .05;
      } else if (kind == 2) {
        float y = vS.x; slope += (X * gs.x + Y * gs.y + Z * gs.z) * .5; alb = mix(vec3(.030, .0095, .0120), vec3(.054, .018, .019), bl) * (.70 + .6 * gh); ro = .92; f0 = .02; sheen = .16; alpha = smoothstep(-178., -92., y); alpha *= alpha; ao *= smoothstep(-29.8, -33., y) * .55 + .45;
      } else if (kind == 3) {
        float y = vS.x, t = vS.y, m = y > -43.5 ? 1. : 0., q = m > .5 ? abs(y + 39.2) : (y + 46.2) * .8, x = t * 92. + q * 2.6, h = .5 + .5 * cos(x); slope += Y * sin(x) * (m > .5 ? sign(y + 39.2) : 1.) * .42 + normalize(cross(n, Y)) * sin(x) * -.42; alb = mix(vec3(.19, .080, .014), vec3(.78, .43, .085), h) * (.8 + .3 * bl); alb *= m > .5 ? 1. - .55 * smoothstep(.35, .05, q) : 1.; f0 = .42; tint = vec3(1.05, .66, .22); ro = .40 - .08 * h; ao *= .55 + .45 * h;
      } else if (kind == 7) { alb = vec3(.004, .002, .003); ro = 1.; f0 = 0.; ao = 0.;
      } else { float q = vS.x; alb = mix(vec3(.62, .33, .070), vec3(.74, .42, .095), bl) * (1. - .5 * smoothstep(2.6, 3.3, q) * smoothstep(4., 3.5, q)); f0 = .55; tint = vec3(1.05, .69, .25); ro = .25 + .25 * bl; }
      n = normalize(n - (slope - n * dot(slope, n)));
      float nv = max(dot(n, v), 0.), up = dot(n, uUp), sp, sky = vH.x * .65 + .35; vec3 dif = vec3(0.), spe = vec3(0.), l; float wrap = kind == 2 ? .35 : kind == 1 ? .28 : .12;
      if (uL.w > .003) { l = uL.xyz - vP; float d = length(l); l /= d; float I = uL.w / (1. + d * d * 13.); dif += lamp(n, v, l, ro, f0, wrap, sp) * uWarm * I * vO.y; spe += uWarm * sp * I * vO.y * (kind == 0 ? .6 : 1.); dif += uWarm * I * .10 * ao * (.6 + .4 * dot(n, l)); }
      for (int i = 0; i < 2; i++) if (uQ[i].w > .003) { l = uQ[i].xyz - vP; float d = length(l), s = i == 0 ? vO.z : vO.w; l /= d; float I = uQ[i].w / (1. + d * d * 2.2); dif += lamp(n, v, l, ro, f0, wrap + .1, sp) * uWarm * I * s; spe += uWarm * sp * I * s; }
      if (uMoonK > .003) { dif += lamp(n, v, uMoon, ro, f0, wrap, sp) * uSky * uMoonK * sky; spe += uSky * sp * uMoonK * sky; }
      dif += (mix(uLow, uSky, smoothstep(-.8, 1., up)) * sky + uAmb) * ao;
      /* what a dull surface mirrors of the sky, and the thin bright edge */
      float fr = pow(1. - nv, 5.), edge = pow(1. - nv, 3.2); vec3 rf = reflect(-v, n); spe += mix(uLow, uSky, smoothstep(-.5, .8, dot(rf, uUp))) * (f0 + (1. - f0) * fr * .5) * (1.15 - ro) * ao * sky * 1.2; spe += uSky * edge * (.10 + .20 * max(up, 0.)) * ao * uRim;
      vec3 col = alb * dif * (1. - f0) + spe * tint * mix(1., .55, groove); col += alb * uSky * sheen * edge * 6. * ao + alb * uWarm * sheen * edge * uL.w * 2.;
      gl_FragColor = vec4(pow(col / (1. + col * .35), vec3(.4545)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., alpha); }`;
  const u = () => ({ uG: { value: grain }, uA: { value: new Float32Array(20) }, uT: { value: new THREE.Vector4(1, 0, 0, 0) }, uW: { value: new THREE.Vector4(1, 0, 0, 0) }, uC: { value: new Float32Array(NC * 8) }, uL: { value: new THREE.Vector4() }, uQ: { value: new Float32Array(8) }, uE: { value: new THREE.Vector3(0, 0, 1) }, uUp: { value: new THREE.Vector3(0, 0, 1) }, uMoon: { value: new THREE.Vector3(0, 0, 1) }, uSky: { value: new THREE.Color(.10, .14, .22) }, uLow: { value: new THREE.Color(.02, .02, .03) }, uWarm: { value: new THREE.Color(1, .56, .24) }, uAmb: { value: new THREE.Color(0, 0, 0) }, uMoonK: { value: 0 }, uRim: { value: 1 } });
  return () => { const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u(), vertexShader, fragmentShader }); m.userData.vr = false; m.name = 'glove'; return m; };
};
