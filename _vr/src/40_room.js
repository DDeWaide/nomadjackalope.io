/* ---------- 40. The room, the table and the showman's chest ----------
   Everything is modelled and lit in Blender (_vr/room) and baked. Three pictures belong to each part: its colour, its light
   (red, green and blue are three separate lamps, so each can burn, flicker and go out on its own) and, close to the player,
   the direction of its surface, for highlights that move with the head. No lights, no shadows, no transparency but flames.
   Metres. The table and the chest stand in rig space; the shell's origin is on the floor under the chest. */
const Room = (() => {
  const T = THREE, H0 = .62, OPEN = 155 * Math.PI / 180, HX = .70, HZ = .62, LY = .34, LZ = -.52, NC = 10;
  const shell = new T.Group(), table = new T.Group(), chest = new T.Group(); shell.name = 'room-shell'; table.name = 'room-table'; chest.name = 'room-chest';
  const pivot = [chest, new T.Group(), new T.Group(), new T.Group()]; pivot[1].position.set(0, LY, LZ); pivot[2].position.set(-HX, 0, HZ); pivot[3].position.set(HX, 0, HZ); for (let i = 1; i < 4; i++) chest.add(pivot[i]);
  const sky = [], cards = [], wings = [], V3 = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const part = [0, 1, 2, 3, 4, 5].map(() => new T.Matrix4()), turn = [0, 1, 2, 3, 4, 5].map(() => new T.Matrix3()), lit = new Float32Array(NC), smoke = new Float32Array(NC), want = { n: null };

  /* values every shader shares */
  const U = {
    uTime: { value: 0 }, uOpen: { value: 0 }, uDH: { value: 0 }, uPart: { value: part }, uTurn: { value: turn }, uLit: { value: lit }, uSmoke: { value: smoke }, uWax: { value: 0 }, uRow: { value: new T.Vector2() },
    cCand: { value: V3() }, cLamp: { value: V3() }, cFire: { value: V3() }, cMoon: { value: V3() }, cIn: { value: V3() }, cWarm: { value: V3() }, uFl: { value: new T.Vector4(1, 1, 1, 1) },
    uK: { value: 0 }, uKT: { value: 0 }, uTrip: { value: 0 }, uTint: { value: V3() }, uAmb: { value: V3() }, uDawn: { value: 0 }, uHasSnap: { value: 0 }, tSnap: { value: null }, uEye0: { value: V3(0, H0 + .62, .92) }, uAx: { value: V3() }, uAy: { value: V3() }, uFloor: { value: H0 }, uRoom: { value: 1 },
    tEnv: { value: null }, tDet: { value: null }, tPan: { value: null }, tWin: { value: null }, tLit: { value: null }, uLm: { value: V3(1, 1, 1) }
  };
  const KEYS = o => { const r = {}; for (const k in o) r[k] = o[k]; return r; };

  /* ---------- shaders ---------- */
  const TONE = `
    vec3 tone(vec3 x){ x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); return pow(x, vec3(.4545)); }
    float dither(){ return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }`;
  /* the eye in the mesh's own space, whatever scale the host gives the player */
  const EYE = 'vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz; return -(t * mat3(modelViewMatrix)) / dot(modelViewMatrix[0].xyz, modelViewMatrix[0].xyz); }';
  const NEAR_V = `
    attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv, aDet; uniform vec3 uLo, uS; uniform mat4 uPart[6]; uniform float uDH, uWax, uLit[10], uTime, uLi;
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; varying float vI, vG; flat varying int vPart; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; int k = int(aPos.w + .5); vG = -1.; vPart = 0; vN = aNrm.xyz;
      #ifdef CHEST
        int j = k < 4 ? k : k > 13 ? k - 10 : 0; if (j > 0) { p = (uPart[j] * vec4(p, 1.)).xyz; vN = mat3(uPart[j]) * vN; vPart = j; }
        if (k > 3 && k < 14) { vG = uLit[k - 4]; p.y = mix(.34, p.y, uWax); vI = 0.; }
      #else
        p.y -= aPos.w * uDH;
      #endif
      vP = p; vV = eyeHere() - p; vUv = aUv; vD = aDet * (1. / 4000.); vM = aMat; vI = max(aNrm.w, 0.); vI *= vI * uLi; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const LIGHTS = 'uniform vec3 cCand, cLamp, cFire, cMoon, cIn, cWarm; uniform float uTime;';
  /* two light pictures: chest shut and chest open. Only while it opens are both read */
  const LIGHT2 = 'if (uOpen <= .001) { L = texture2D(tLit0, vUv).rgb; L *= L * uLm0; } else { L = texture2D(tLit, vUv).rgb; L *= L * uLm; if (uOpen < .999) { vec3 l0 = texture2D(tLit0, vUv).rgb; L = mix(l0 * l0 * uLm0, L, uOpen); } }';
  const NEAR_F = `
    uniform sampler2D tAlb, tNrm, tLit, tLit0, tDet; uniform samplerCube tEnv; uniform vec3 uLm, uLm0; uniform vec3 uAmb; uniform float uOpen, uTrip; uniform vec2 uRow; uniform mat3 uTurn[6]; uniform vec4 uFl; ${LIGHTS}
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; varying float vI, vG; flat varying int vPart; ${TONE}
    /* the nearest burning candle of a row, as a mirror sees it */
    float row(vec3 r, float sx, float last, float sh){ if (last < 0.) return 0.; vec3 a = vec3(sx, .441, -.40) - vP; float rz = r.z, ar = dot(r, a), t = (ar * rz - a.z) / max(1. - rz * rz, .02) / .20; a.z += clamp(floor(t + .5), 0., last) * .20; float d2 = dot(a, a), c = dot(a, r) * inversesqrt(d2); return exp2((c - 1.) * sh) / (.25 + 6. * d2); }
    void main(){
      vec3 alb = texture2D(tAlb, vUv).rgb, L; ${LIGHT2}
      vec3 det = texture2D(tDet, vD * (vM.z < .5 && vM.z > .2 ? 7. : 4.3)).rgb; float metal = vM.x, gloss = vM.y, d = vM.z < .2 ? det.r : vM.z < .9 ? det.g : det.b; alb = mix(vec3(dot(alb, vec3(.30, .59, .11))), alb, .86) * (.52 + .96 * d);
      vec3 nt = texture2D(tNrm, vUv).rgb, ns = texture2D(tNrm, vUv, 2.7).rgb;
      /* where the surface turns within one pixel, a sharp highlight would break into dashes that sparkle as the head moves: it is spread out instead */
      vec3 q1 = dFdx(nt), q2 = dFdy(nt), q3 = dFdx(vN), q4 = dFdy(vN); float bend = mix(dot(q3, q3) + dot(q4, q4), 4. * (dot(q1, q1) + dot(q2, q2)), metal);
      /* the light pictures are coarser than the carving: what the fine normals add to it is put back here, for the nearer row of candles and for the lamp */
      { vec3 dn = uTurn[vPart] * (nt - ns) * 2., a = vec3((vP.x < 0. ? -.735 : .735) - vP.x, .46 - vP.y, .001 - vP.z * .35), b = vec3(-vP.x * .6, 1.56 - vP.y, 1.02 - vP.z); L.r *= clamp(1. + 1.25 * dot(dn, a) * inversesqrt(dot(a, a)), .15, 2.); L.g *= clamp(1. + 1.15 * dot(dn, b) * inversesqrt(dot(b, b)), .15, 2.); }
      vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b + cIn * vI, col = alb * (irr + uAmb * (.30 + .70 * min(dot(L, vec3(7.)), 1.))) * (1. - .55 * metal);
      if (vM.z > .9 && gloss < .02 && vG < 0.) { vec3 n = uTurn[vPart] * (nt * 2. - 1.), v = normalize(vV); float q = 1. - clamp(dot(n, v), 0., 1.); col += irr * vec3(.085, .030, .026) * q * q * smoothstep(-.02, .33, vP.y); }
      #ifndef FLAT
      if (gloss > .02) {
        vec3 n = uTurn[vPart] * (nt * 2. - 1.) + (d - .5) * .10 * metal; if (metal < .99) { vec3 g0 = normalize(vN); if (!gl_FrontFacing) g0 = -g0; n = mix(mix(g0, uTurn[vPart] * (ns * 2. - 1.), .12), n, metal); } n = normalize(n);   /* varnish lies smooth over the grain, gold leaf follows every cut */
        vec3 v = normalize(vV); float nv = clamp(dot(n, v), 0., 1.); vec3 r = reflect(-v, n); float g = clamp(gloss + (d - .5) * .5, .05, .98), fr = 1. - nv; fr *= fr; fr *= fr * (1. - nv);
        vec3 F = mix(vec3(.035), alb * 1.25, metal) + fr * .30 * g * g; vec3 e = textureLod(tEnv, r, max((1. - g) * 5., 7.1 + .5 * log2(bend + 1e-6))).rgb; e *= e; e = cLamp * e.r + cFire * e.g + cMoon * e.b;
        float sh = 6. + 460. * g * g * g; sh /= 1. + sh * 1.2 * bend; float k = sh * .0042; float s = (row(r, -.735, uRow.x, sh) * uFl.x + row(r, .735, uRow.y, sh) * uFl.y) * k * min(1., L.r * 3.5 + .05);
        float occ = clamp(dot(irr, vec3(3.2)), 0., 1.); col += F * (e * 2.3 * occ * mix(.6, 1., g) + cCand * s * 2.6);
      }
      #endif
      if (vG >= 0.) { float h = clamp((vP.y - .352) / .066, 0., 1.); vec3 wax = vec3(1., .50, .17) * (h * h * h * .95 + .05) + vec3(.8, .55, .30) * smoothstep(.86, 1., h) * .35; col = mix(col * 1.1, col * .8 + wax * vG * (.80 + .20 * uFl.z), vM.y > .02 ? 1. : 0.); }
      gl_FragColor = vec4(tone(col) + dither(), 1.); }`;
  const FAR_V = `
    attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv, aDet; uniform vec3 uLo, uS; varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; vP = p; vV = eyeHere() - p; vUv = aUv; vD = aDet * (1. / 4000.); vM = aMat; vN = aNrm.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  /* ten mirrored wedges round the line from the player's seat to the chest. They are painted on the walls: nothing moves but the paint */
  const KAL = `
    uniform float uK, uKT, uHasSnap; uniform sampler2D tSnap; uniform vec3 uEye0, uAx, uAy, uTint;
    vec3 hue(vec3 c, float a){ float q = abs(a); return mix(c, dot(c, vec3(.3, .59, .11)) * mix(vec3(1.65, .82, .16), a > 0. ? vec3(2., .12, .05) : vec3(.14, 1.12, .24), smoothstep(.16, .40, q)), smoothstep(.14, .56, q) * .74); }
    vec3 bow(float t){ float x = cos(6.2832 * t); return mix(vec3(1., .55, .10), x > 0. ? vec3(1., .02, .025) : vec3(.015, .50, .07), smoothstep(.08, .62, abs(x))); }
    float tri(float x){ return abs(fract(x) - .5) * 2.; }
    vec3 kaleido(vec3 col, vec3 p, float shade){
      vec3 d = normalize(p - uEye0); float r = acos(clamp(dot(d, uAx), -.9999, .9999)) * .31831; const float SG = .628318;
      float a0 = atan(dot(d, uAy), d.x), r0 = mix(.62, .11, pow(uK, .2)), m = smoothstep(r0, r0 + .20, r + .022 * sin(a0 * 10. + uKT * .21) + .012 * sin(a0 * 20. - uKT * .33)); if (m <= .002) return col;
      /* rings turn against each other, so the whole never seems to spin. Dark lead lines part them, as in a rose window */
      float q = r * 4.4 - uKT * .012, i = floor(q), sw = mod(i, 2.) * 2. - 1., f = q - i, z = mod(i, 2.) < .5 ? f : 1. - f, a = abs(mod(a0 + sw * uKT * .040, SG) - SG * .5), b = a + uKT * .045 + i * .7; vec2 w = vec2(cos(b), sin(b)) * (.10 + .86 * z); float px = fwidth(r) * 4.4 + .0008;
      float u1 = tri(z * 2.6 + a * 1.9 - uKT * .031), u2 = tri(a * 4.7 + z * 1.3 + uKT * .043), u3 = tri(z * 4.1 - a * 3.1 + uKT * .027), l1 = abs(u1 - u2) * .30, l2 = abs(u2 - u3) * .22, web = smoothstep(.013 + px * 1.5, .004, l1) + .6 * smoothstep(.010 + px * 1.5, .002, l2);
      vec3 tint = bow(z * .55 + a * 1.1 + i * .23 - uKT * .036 + .16 * step(.5, u1) + .10 * step(.55, u2)); tint *= tint; vec3 kc = tint * (.45 + .75 * u1 * u2);
      /* the little world's own colours, but as gems: hue pushed to the full, light and dark pulled apart, snow turned into coloured glass */
      if (uHasSnap > .5) { vec3 c = textureLod(tSnap, .5 + .48 * w, .4).rgb; c *= c; float hi = max(max(c.r, c.g), max(c.b, .004)), lo = min(min(c.r, c.g), c.b), sat = 1. - lo / hi; vec3 h = c / hi; h *= h * h; h = mix(h * tint * 1.5, h, smoothstep(.15, .60, sat)); h = hue(h, .8 * sin(uKT * .20 + r * 5.)); kc = h * (.10 + 1.15 * hi * hi) + tint * .10 * u1; }
      kc += tint * web * .36; kc *= .10 + .90 * smoothstep(.006, .006 + .016 + px, min(f, 1. - f)); kc *= .50 + .50 * smoothstep(0., .020 + px, a);
      float g = uK * (.44 + .01 * uK); kc *= m * g * (.45 + 1.10 * shade);
      /* yellow and lime look far brighter than violet at the same strength: held down by how bright they look, so that the little world stays the brightest thing in view */
      kc /= 1. + dot(kc, vec3(.21, .72, .07)) / (.045 + .125 * uK); return col * (1. - m * .80 * min(1., uK * 2.6)) + kc; }`;
  const FAR_F = `
    uniform sampler2D tAlb, tLit, tLit0, tDet; uniform samplerCube tEnv; uniform vec3 uLm, uLm0, uAmb; uniform float uOpen; uniform vec4 uFl; ${LIGHTS} ${KAL} ${TONE}
    varying vec2 vUv, vD; varying vec3 vP, vV, vN; varying vec4 vM;
    void main(){
      vec3 alb = texture2D(tAlb, vUv).rgb, L; ${LIGHT2} vec3 det = texture2D(tDet, vD * vec2(1.15, 1.55)).rgb; float d = vM.z < .2 ? det.r : .5 + (det.b - .5) * .6; alb = mix(vec3(dot(alb, vec3(.30, .59, .11))), alb, .88) * (.58 + .84 * d);
      L.g /= 1. + .30 * L.g; float fl = mix(uFl.x, uFl.w, smoothstep(-1.4, 1.4, vP.x)); vec3 lampc = cLamp * .5 + cCand * .5, irr = lampc * (L.r * 1.30) + cFire * (fl * L.g) + cMoon * L.b, col = alb * (irr + uAmb * (.35 + .65 * min(dot(L, vec3(9.)), 1.))) * (1. - .74 * vM.x);
      if (vM.y > .55) { vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n); float nv = clamp(dot(n, v), 0., 1.), fr = 1. - nv; fr *= fr; fr *= fr * (1. - nv); vec3 e = textureLod(tEnv, r, (1. - vM.y) * 6. + .6).rgb; e *= e; e += vec3(.010) * vM.x; col += (mix(vec3(.05), alb * 1.6, vM.x) + fr * .5) * (cLamp * e.r + cFire * (fl * e.g) + cMoon * e.b) * 2.2 * clamp(dot(irr, vec3(4.)) + .15, 0., 1.); vec3 q = vec3(0., 2.18, 1.02) - vP; float s1 = max(dot(q, r) * inversesqrt(dot(q, q)), 0.); q = vec3(sign(vP.x) * .735, 1.06, clamp(vP.z, -.4, .4)) - vP; float s2 = max(dot(q, r) * inversesqrt(dot(q, q)), 0.), sh = exp2(vM.y * 6.6 + 1.5); col += mix(vec3(.05), alb * 1.4, vM.x) * (cLamp * pow(s1, sh) * .55 + cCand * pow(s2, sh) * .55) * min(1., L.r * 14.) * vM.y; }
      if (uK > .003) col = kaleido(col, vP, min(dot(irr, vec3(.42)), .9)); else col += alb * uTint;
      gl_FragColor = vec4(tone(col) + dither(), 1.); }`;
  /* things that shine: 0 the window's night, 1 embers, 2 lamp glass, 3 the white inside of the lamp's shade */
  const GLOW_V = `attribute vec4 aPos, aNrm, aMat; attribute vec2 aUv; uniform vec3 uLo, uS; varying vec3 vP, vV, vN; varying float vK; varying vec2 vUv; ${EYE}
    void main(){ vec3 p = (aPos.xyz / 65534. + .5) * uS + uLo; vP = p; vV = eyeHere() - p; vN = aNrm.xyz; vK = aPos.w; vUv = aUv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const GLOW_F = `
    uniform sampler2D tWin; uniform float uDawn; uniform vec4 uFl; uniform vec4 uWin; ${LIGHTS} ${TONE} varying vec3 vP, vV, vN; varying float vK; varying vec2 vUv;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 u = i.xy + i.z * vec2(37., 17.); vec4 a = vec4(h1(u), h1(u + vec2(1., 0.)), h1(u + vec2(0., 1.)), h1(u + 1.)), b = vec4(h1(u + vec2(37., 17.)), h1(u + vec2(38., 17.)), h1(u + vec2(37., 18.)), h1(u + vec2(38., 18.))); a = mix(a, b, f.z); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
    /* flakes on a sheet of air t metres behind the glass */
    float flakes(vec2 p, float s, float sp, float seed){ p.x += sin(uTime * .35 + p.y * 1.7 + seed) * .06; p.y += uTime * sp; vec2 g = p / s, i = floor(g), f = fract(g) - .5; float h = h1(i + seed * 7.); vec2 o = vec2(fract(h * 57.) - .5, fract(h * 91.) - .5) * .7; float r = .045 + .065 * fract(h * 131.); return h > .40 ? smoothstep(r, r * .35, length(f - o)) : 0.; }
    void main(){ vec3 c;
      if (vK < .5) { vec3 d = -vV; d /= -d.z; vec2 w = vP.xy, sl = d.xy + (w - uWin.xy) / 16.; vec3 s = texture2D(tWin, vec2(sl.x / 1.3, (sl.y + .45) / 1.05)).rgb; s *= s; float dn = uDawn * smoothstep(-.1, .42, sl.y); s = mix(s, s * vec3(1.2, 1.12, 1.05) + vec3(.060, .036, .036) * smoothstep(-.12, .10, sl.y) * smoothstep(.60, .02, sl.y), uDawn);
        float f = 0.; f += flakes(w + d.xy * .45, .115, .42, 1.) * .9; f += flakes(w + d.xy * 1.1, .145, .50, 2.) * .75; f += flakes(w + d.xy * 2.3, .21, .55, 3.) * .6; f += flakes(w + d.xy * 4.5, .32, .62, 4.) * .5; f += flakes(w + d.xy * 9., .50, .7, 5.) * .4; c = s * 1.9 + f * vec3(.20, .27, .42);
        /* frost creeps in from the corners of every pane */
        vec2 q = abs(fract(vUv * vec2(4., 3.)) - .5) * 2.; float fr = n3(vec3(vP.xy * 46., 1.)) * .55 + n3(vec3(vP.xy * 130., 2.)) * .35, e = smoothstep(.75, 1.75, q.x * q.x * q.x + q.y * q.y * q.y + fr * .9); c = mix(c, vec3(.080, .125, .22) * (.55 + fr), e * .85); c += cFire * .004 * e; c *= cMoon.b * 1.35; }
      else if (vK < 1.5) { float t = uTime, a = n3(vP * 30. + vec3(0., t * .10, 0.)), b = n3(vP * 85. - vec3(t * .22, 0., 0.)), h = a * .7 + b * .45, g = smoothstep(.34, .86, h + .16 * sin(t * .9 + vP.x * 21.) + (uFl.x - 1.) * .5); g *= g; c = mix(vec3(.030, .009, .005), vec3(1.05, .155, .018), g) + vec3(.95, .42, .08) * smoothstep(.70, 1.05, h) * g; c *= .40 + .60 * max(vN.y, 0.); c *= min(cFire.r, 1.4) * .95 * uFl.x; }
      else if (vK < 2.5) { vec3 n = normalize(vN), v = normalize(vV); float k = clamp(dot(n, v), 0., 1.); c = vec3(1., .56, .20) * (.35 + 2.4 * k * k) * uFl.w * cLamp.r * .55; }
      else { float h = clamp((vP.y - 2.234) * 9.5, 0., 1.); c = mix(vec3(1., .47, .17), vec3(1., .68, .36), h) * (.09 + .60 * h * h) * cLamp.r * uFl.w; }
      gl_FragColor = vec4(tone(c) + dither(), 1.); }`;
  /* flames: small cards that turn to the eye, drawn last, only ever adding light. Kinds: 0 candle, 1 halo, 2 smoke, 3 log fire.
     One draw call for all of them. Lights 0 to 9 are the candles of the chest; 10 (fire) and 11 (lamp) belong to the room: they stand on its floor and go when it is hidden */
  const FLAME_V = `
    attribute vec3 aC; attribute vec2 aQ; attribute vec4 aT; uniform float uTime, uLit[10], uSmoke[10], uWax, uFloor, uRoom; uniform vec3 cFire, cLamp; varying vec2 vQ; varying vec2 vS; varying float vA; flat varying int vKind; ${EYE}
    void main(){ vKind = int(aT.x + .5); int i = int(aT.y + .5); vec3 c0 = aC; if (i > 9) c0.y -= uFloor; vec3 e = eyeHere() - c0; vec3 f = normalize(vec3(e.x, 0., e.z)), sd = vec3(f.z, 0., -f.x), up = vec3(0., 1., 0.); float a = i < 10 ? uLit[i] : i == 10 ? min(cFire.r * 1.2, 1.) : min(cLamp.r * 1.2, 1.); vec2 q = aQ; float s = aT.w, ph = aT.z * 6.283, t = uTime; vec3 p = c0; if (i > 9 && uRoom < .5) { gl_Position = vec4(0., 0., 2., 1.); vA = 0.; vQ = q; vS = vec2(0.); return; } vS = vec2(aT.z, t);
      if (vKind == 0) { float sw = (sin(t * 2.1 + ph) + .6 * sin(t * 5.3 + ph * 2.) + .35 * sin(t * 11.7 + ph * 3.)) * .055, st = (1. + .07 * sin(t * 7.1 + ph) + .05 * sin(t * 17.3 + ph * 1.7)) * (.35 + .65 * a); vec3 dv = normalize(e); up = normalize(mix(up, normalize(up - dv * dot(up, dv)), .35)); p += sd * (q.x * .0125 * s + sw * q.y * q.y * .045 * s) + up * q.y * .047 * s * st; if (a < .01) p = c0; }
      else if (vKind == 1) { vec3 dv = normalize(e), rx = normalize(cross(vec3(0., 1., 0.), dv)), uy = cross(dv, rx); p += (rx * q.x + uy * (q.y * 2. - 1.)) * .058 * s * (.94 + .06 * sin(t * 9. + ph)) + vec3(0., .012 * s, 0.); if (a < .01) p = c0; }
      else if (vKind == 2) { float k = uSmoke[i]; a = k; p += sd * (q.x * (.004 + .016 * q.y) + sin(q.y * 7. - t * 2.2 + ph) * .012 * q.y) + up * q.y * .17; if (k < .01) p = c0; }
      else { float sw = sin(t * 3.1 + ph) * .10 + sin(t * 7.7 + ph * 2.) * .05; p += sd * (q.x * .078 * s + sw * q.y * q.y * .10) + up * q.y * .19 * s * (.82 + .18 * sin(t * 4.7 + ph * 3.) + .08 * sin(t * 13. + ph)); }
      vA = i < 10 ? a * uWax : a; vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const FLAME_F = `
    varying vec2 vQ, vS; varying float vA; flat varying int vKind;
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
    void main(){ vec3 c; float x = vQ.x, y = vQ.y;
      if (vKind == 0) { float w = .78 * pow(clamp(y * 1.05, 0., 1.), .42) * pow(clamp(1. - y, 0., 1.), .72) * 1.45, d = abs(x) / max(w, .001), b = smoothstep(1., .55, d), core = smoothstep(.75, .1, d) * smoothstep(.06, .34, y) * smoothstep(1., .55, y); c = vec3(1., .42, .09) * b * .85 + vec3(1., .80, .42) * core; c *= smoothstep(0., .16, y); c += vec3(.10, .22, .75) * b * smoothstep(.30, .02, y) * .55; c *= 1. - .55 * exp(-x * x * 30.) * smoothstep(.30, .10, y); }
      else if (vKind == 1) { float r2 = x * x + (y * 2. - 1.) * (y * 2. - 1.); float g = max(1. - r2, 0.); c = vec3(1., .46, .14) * (g * g * g * .30 + pow(g, 12.) * .25); }
      else if (vKind == 2) { float g = max(1. - x * x, 0.); c = vec3(.26, .27, .30) * g * g * smoothstep(0., .08, y) * pow(1. - y, 1.3) * .7; }
      else { float n = vn(vec2(x * 2.3 + vS.x * 9., y * 2.6 - vS.y * 1.9)) * .6 + vn(vec2(x * 5. - vS.x * 5., y * 5.5 - vS.y * 3.3)) * .4, w = pow(clamp(1. - y, 0., 1.), .8), k = smoothstep(.10, .85, (1. - abs(x) / max(w, .001)) * .90 + n * .85 - .44 - y * .28); c = mix(vec3(.62, .10, .012), vec3(1., .62, .20), k * k) * k * smoothstep(0., .16, y) * .72; }
      gl_FragColor = vec4(c * vA, 0.); }`;
  /* the flat panels: painted boards on the doors, velvet with stars behind the little world */
  const PAN_V = `attribute vec3 aOpen; attribute vec2 aLuv; varying vec2 vUv, vL; varying vec3 vO, vV; ${EYE} void main(){ vUv = uv; vL = aLuv; vO = aOpen; vV = eyeHere() - position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const PAN_F = `
    uniform sampler2D tPan, tLit, tDet; uniform vec4 uRect; uniform vec3 uLm; uniform float uOpen, uArt, uGain; uniform sampler2D tArt; ${LIGHTS} ${TONE} varying vec2 vUv, vL; varying vec3 vO, vV;
    void main(){ vec3 L = texture2D(tLit, vL).rgb; L *= L * uLm; vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b, a = uArt > .5 ? texture2D(tArt, vUv).rgb : texture2D(tPan, uRect.xy + vUv * uRect.zw).rgb; a = pow(a, vec3(2.2)); float d = texture2D(tDet, vUv * vec2(2.9, 1.5)).g; a *= .75 + .5 * d;
      vec3 c = a * irr * uGain; vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), v = normalize(vV); float fr = 1. - abs(dot(n, v)); fr *= fr; c += irr * fr * fr * .05; gl_FragColor = vec4(tone(c) + dither(), 1.); }`;
  const SKY_F = `
    uniform sampler2D tLit, tDet; uniform vec3 uLm; ${LIGHTS} ${TONE} varying vec2 vUv, vL; varying vec3 vO, vV; float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float star(vec2 p, float s, float seed){ vec2 g = p / s, i = floor(g), f = fract(g) - .5; float h = h1(i + seed); if (h < .55) return 0.; vec2 o = f - vec2(fract(h * 57.) - .5, fract(h * 91.) - .5) * .62; float r = length(o) * s, a = atan(o.y, o.x), k = .0016 + .0030 * fract(h * 131.); a = abs(fract(a / 6.28318 * (h > .85 ? 8. : 5.) + h) - .5) * 2.; return smoothstep(k * (.38 + .62 * a * a * a), 0., r - .0006); }
    void main(){ vec3 L = texture2D(tLit, vL).rgb; L *= L * uLm; vec3 irr = cCand * L.r + cWarm * L.g + cMoon * L.b; float n = texture2D(tDet, vUv * vec2(5., 5.)).b; vec3 a = mix(vec3(.0026, .0031, .0072), vec3(.0050, .0058, .0118), n); float s = star(vO.xy, .071, 3.) + star(vO.xy + 9., .043, 11.) * .7; vec3 c = a * (irr + .06) + vec3(.80, .52, .19) * min(s, 1.) * (irr * .75 + cWarm * .012 + .010); gl_FragColor = vec4(tone(c) + dither(), 1.); }`;

  /* ---------- building ---------- */
  const mats = {}, meshes = {};
  function geom(J, bin, d) {
    const g = new T.BufferGeometry(), a = (T_, k, n, norm) => new T.BufferAttribute(new T_(bin, d[k][0], d[k][1]), n, norm);
    g.setAttribute('aPos', a(Int16Array, 'pos', 4, false)); g.setAttribute('aNrm', a(Int8Array, 'nrm', 4, true)); g.setAttribute('aUv', a(Uint16Array, 'uv', 2, true)); g.setAttribute('aDet', a(Int16Array, 'det', 2, false)); g.setAttribute('aMat', a(Uint8Array, 'mat', 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, d.idx[0], d.idx[1]), 1));
    const c = V3(d.lo[0] + d.s[0] / 2, d.lo[1] + d.s[1] / 2, d.lo[2] + d.s[2] / 2); g.boundingSphere = new T.Sphere(c, Math.hypot(d.s[0], d.s[1], d.s[2]) / 2 + 1); g.boundingBox = new T.Box3(V3(...d.lo), V3(d.lo[0] + d.s[0], d.lo[1] + d.s[1], d.lo[2] + d.s[2])); return g;
  }
  const box = d => ({ uLo: { value: V3(...d.lo) }, uS: { value: V3(...d.s) } }), noHit = () => { };
  function add(name, g, m, to, order = 0) { m.userData.vr = false; m.toneMapped = false; const o = new T.Mesh(g, m); o.name = 'room-' + name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; o.raycast = noHit; to.add(o); mats[name] = m; meshes[name] = o; return o; }
  function flames(list, to, name) {
    const C = [], Q = [], K = [], I = []; for (const [c, kind, idx, seed, s] of list) { const b = C.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { C.push(...c); Q.push(x, y); K.push(kind, idx, seed, s); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('aC', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 2)); g.setAttribute('aT', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.boundingSphere = new T.Sphere(V3(), 9);
    return add(name, g, new T.ShaderMaterial({ uniforms: KEYS(U), vertexShader: FLAME_V, fragmentShader: FLAME_F, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide }), to, 20);
  }
  /* a flat panel from its four corners (closed position, rig space), with where it stands when the chest is open */
  const _m = new T.Matrix4(), _v = V3();
  function matrices(t, M) { M[1].makeRotationX(-t * Math.PI / 2); M[2].makeRotationY(-t * OPEN); M[3].makeRotationY(t * OPEN); for (let i = 1; i < 4; i++) { const p = pivot[i].position; if (M === part) turn[i].setFromMatrix4(M[i]); M[i].premultiply(_m.makeTranslation(p.x, p.y, p.z)).multiply(_m.makeTranslation(-p.x, -p.y, -p.z)); } return M; }
  const wide = matrices(1, [0, 1, 2, 3].map(() => new T.Matrix4()));
  function flat(d, mat, nx, ny, vr) {
    const P = [], O = [], N = [], UVs = [], L = [], I = [], k = d.part, piv = pivot[k].position, q = d.q, rows = d.rows || null, vs = []; for (let j = 0; j <= ny; j++) vs.push(j / ny);
    const put = (x, y, z, u, v, lu, lv, n) => { P.push(x - (k ? piv.x : 0), y - (k ? piv.y : 0), z - (k ? piv.z : 0)); _v.set(x, y, z); if (k) _v.applyMatrix4(wide[k]); O.push(_v.x, _v.y, _v.z); N.push(...n); UVs.push(u, v); L.push(lu, lv); };
    for (const v of vs) for (let i = 0; i <= nx; i++) { const u = i / nx, at = c => (q[0][c] * (1 - u) + q[1][c] * u) * (1 - v) + (q[3][c] * (1 - u) + q[2][c] * u) * v; put(at(0), at(1), at(2), u, vr ? vr[0] + (vr[1] - vr[0]) * v : v, d.l[0] + (d.l[4] ? v : u) * d.l[2], d.l[1] + (d.l[4] ? 1 - u : v) * d.l[3], d.n); }
    if (d.ledge) for (let i = 0; i <= nx; i++) { const u = i / nx, x = q[3][0] * (1 - u) + q[2][0] * u; put(x, d.ledge[0], d.ledge[1], u, vr ? vr[1] : 1, d.l[0] + (d.l[4] ? 1 : u) * d.l[2], d.l[1] + (d.l[4] ? 1 - u : 1) * d.l[3], d.n); }
    const R = ny + (d.ledge ? 1 : 0), w = nx + 1; for (let j = 0; j < R; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UVs, 2)); g.setAttribute('aOpen', new T.Float32BufferAttribute(O, 3)); g.setAttribute('aLuv', new T.Float32BufferAttribute(L, 2)); g.setIndex(I); const o = new T.Mesh(g, mat); mat.userData.vr = false; mat.toneMapped = false; pivot[k].add(o); return o;
  }
  /* adds the second panel, where it stands when the chest is open, to the first. Then one draw call does for both: open() switches between the two ways */
  let backN = Infinity; const upN = V3();
  function both(a, b) {
    const A = a.geometry, B = b.geometry, n = A.attributes.position.count, piv = wide[1], I = Array.from(A.index.array); backN = I.length; for (const i of B.index.array) I.push(i + n);
    for (const k of ['position', 'normal', 'uv', 'aOpen', 'aLuv']) { const x = A.attributes[k], y = B.attributes[k], q = new Float32Array(x.array.length + y.array.length); q.set(x.array); q.set(k === 'position' ? B.attributes.aOpen.array : y.array, x.array.length); if (k === 'normal') for (let i = 0; i < y.count; i++) { upN.fromBufferAttribute(y, i).transformDirection(piv).toArray(q, x.array.length + i * 3); } A.setAttribute(k, new T.BufferAttribute(q, x.itemSize)); }
    A.setIndex(I); A.boundingSphere = null; A.boundingBox = null; A.computeBoundingSphere(); A.setDrawRange(0, backN);
  }
  const grab = async url => {
    try { const r = await fetch(url); if (!r.ok) throw 0; return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
    catch (e) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('Room picture missing: ' + url)); im.src = url; }); }
  };
  const pic = async (url, o = {}) => {
    const im = await grab(url); if (o.stack) return pile(im, o); const t = new T.Texture(im); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = o.tile ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = o.an || 1; t.minFilter = T.LinearMipmapLinearFilter; if (im.close) t.onUpdate = () => { const size = { width: im.width, height: im.height }; im.close(); t.image = size; t.onUpdate = null; };   /* once on the chip the picture itself can go; who packs it later still needs its size */
    t.needsUpdate = true; return t;
  };
  /* three grey pictures one under the other become red, green and blue: that way webp cannot smear one into the next */
  function pile(im, o) { const w = im.width, h = im.height / 3 | 0, c = document.createElement('canvas'); c.width = w; c.height = h * 3; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const s = x.getImageData(0, 0, w, h * 3).data, d = new Uint8Array(w * h * 4), n = w * h * 4; for (let i = 0; i < n; i += 4) { d[i] = s[i]; d[i + 1] = s[i + n]; d[i + 2] = s[i + 2 * n]; d[i + 3] = 255; } const t = new T.DataTexture(d, w, h); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = o.tile ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = o.an || 1; t.needsUpdate = true; return t; }
  /* six small faces side by side in one picture */
  const cube = async url => { const im = await grab(url), n = im.height, f = []; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(im, -i * n, 0); f.push(c); } const t = new T.CubeTexture(f); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.flipY = false; t.needsUpdate = true; return t; };

  function artMaterial(texture, gain = 1) { const m = new T.ShaderMaterial({ uniforms: { ...KEYS(U), tLit: { value: mats.chest ? mats.chest.uniforms.tLit.value : null }, uLm: { value: mats.chest ? mats.chest.uniforms.uLm.value : V3(1, 1, 1) }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uArt: { value: 1 }, tArt: { value: texture }, uGain: { value: gain } }, vertexShader: PAN_V, fragmentShader: PAN_F }); m.userData.vr = false; m.toneMapped = false; return m; }

  async function load(base = '/vr/room/', onProgress = () => { }) {
    const J = await (await fetch(base + 'room.json')).json(); let done = 0; const all = Object.keys(J.pics).length + 2, tick = x => { onProgress(++done / all); return x; }; const v = '?v=' + J.v, P = {};
    const binP = fetch(base + J.bin + v).then(r => { if (!r.ok) throw new Error('Room mesh missing'); return r.arrayBuffer(); }).then(tick);
    await Promise.all(Object.entries(J.pics).map(([k, o]) => (o.cube ? cube(base + o.f + v) : pic(base + o.f + v, o)).then(t => { P[k] = tick(t); }))); const bin = await binP, near = (n, def) => { const d = J.mesh[n], L = J.light[n]; return new T.ShaderMaterial({ defines: def, uniforms: { ...KEYS(U), ...box(d), tAlb: { value: P[n + '_a'] }, tNrm: { value: P[n + '_n'] }, tLit: { value: P[n + '_l'] }, tLit0: { value: P[n + '_l0'] }, uLm: { value: V3(...L.lo) }, uLm0: { value: V3(...L.lc) }, uLi: { value: L.li || 0 } }, vertexShader: NEAR_V, fragmentShader: NEAR_F, side: T.DoubleSide }); }, far = n => new T.ShaderMaterial({ uniforms: { ...KEYS(U), ...box(J.mesh[n]), tAlb: { value: P[n + '_a'] }, tLit: { value: P[n + '_l'] }, tLit0: { value: P[n + '_l0'] }, uLm: { value: V3(...J.light[n].lo) }, uLm0: { value: V3(...J.light[n].lc) } }, vertexShader: FAR_V, fragmentShader: FAR_F, side: n === 'props' ? T.DoubleSide : T.FrontSide });
    U.tEnv.value = P.env; U.tDet.value = P.det; U.tPan.value = P.pan; U.tWin.value = P.win; const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; U.tSnap.value = blank; Room.blank = blank;
    add('chest', geom(J, bin, J.mesh.chest), near('chest', { CHEST: 1 }), chest); add('table', geom(J, bin, J.mesh.table), near('table', {}), table); add('shell', geom(J, bin, J.mesh.shell), far('shell'), shell); add('props', geom(J, bin, J.mesh.props), far('props'), shell);
    add('glow', geom(J, bin, J.mesh.glow), new T.ShaderMaterial({ uniforms: { ...KEYS(U), ...box(J.mesh.glow), uWin: { value: new T.Vector4(...J.win) } }, vertexShader: GLOW_V, fragmentShader: GLOW_F }), shell);
    U.tLit = mats.chest.uniforms.tLit; U.uLm = mats.chest.uniforms.uLm; const SHUT = { tLit: mats.chest.uniforms.tLit0, uLm: mats.chest.uniforms.uLm0 }, pm = (r, shut) => new T.ShaderMaterial({ uniforms: { ...KEYS(U), uRect: { value: new T.Vector4(...r) }, uArt: { value: 0 }, tArt: { value: blank }, uGain: { value: 1 }, ...(shut ? SHUT : {}) }, vertexShader: PAN_V, fragmentShader: PAN_F }), sm = () => new T.ShaderMaterial({ uniforms: KEYS(U), vertexShader: PAN_V, fragmentShader: SKY_F }), Q = J.panels, H = .34 + .065, HA = H + .015 + 1.02;
    sky.push(flat(Q.skyB, sm(), 6, 3, [0, H / HA]), flat(Q.skyL, sm(), 6, 6, [(H + .015) / HA, 1])); both(sky[0], sky[1]); cards.push(flat(Q.cardL, pm([0, 0, .5, .5], 1), 4, 2), flat(Q.cardR, pm([.5, 0, .5, .5], 1), 4, 2)); wings.push(flat(Q.wingL, pm([0, .5, .5, .5]), 4, 2), flat(Q.wingR, pm([.5, .5, .5, .5]), 4, 2));
    ['skyBack', 'skyLid'].forEach((n, i) => sky[i].name = 'room-' + n); ['cardLeft', 'cardRight'].forEach((n, i) => cards[i].name = 'room-' + n); ['wingLeft', 'wingRight'].forEach((n, i) => wings[i].name = 'room-' + n);
    const cl = []; J.candles.forEach((c, i) => { cl.push([[c[0], c[1] + J.ch * .985, c[2]], 0, i, (i * .37) % 1, 1], [[c[0], c[1] + J.ch * 1.05, c[2]], 1, i, (i * .37) % 1, 1], [[c[0], c[1] + J.ch * 1.03, c[2]], 2, i, (i * .37) % 1, 1]); }); flames(cl.concat(J.fires), chest, 'flames').onBeforeRender = () => { U.uRoom.value = shell.visible ? 1 : 0; };
    const t0 = Math.max(openT, 0); openT = -1; open(t0); if (!placed) setTable(H0); mood(9); onProgress(1); return Room;
  }

  /* ---------- what the host calls ---------- */
  let openT = -1, placed = false; const now = { lamp: 1, fire: 1, moon: 1, cand: 0, inn: 0, wax: 0 }, ic = V3(1, .75, .45);
  function setTable(H) { placed = true; U.uDH.value = H - H0; U.uFloor.value = H; shell.position.set(0, -H, 0); U.uEye0.value.set(0, H + .62, .92); const a = U.uAx.value.set(0, .10 - .62, -.92).normalize(); U.uAy.value.set(1, 0, 0).cross(a); }
  function open(t) {
    t = clamp(t, 0, 1); if (t === openT) return; openT = t; matrices(t, part); lean(t); pivot[1].rotation.x = -t * Math.PI / 2; pivot[2].rotation.y = -t * OPEN; pivot[3].rotation.y = t * OPEN; U.uOpen.value = sst(.15, .95, t);
    for (const c of cards) c.visible = t < .72; for (const w of wings) w.visible = t > .22; for (const s of sky) s.visible = t > .01; if (sky.length) { sky[0].geometry.setDrawRange(0, t < 1 ? backN : Infinity); if (t >= 1) sky[1].visible = false; }
  }
  /* carved frames for two pictures of .60 x .47 that lean on the shut chest; they leave the way the host's pictures do */
  let framed = false; function frames(on) { framed = !!on; const t = openT; openT = -1; open(t); }
  function lean(e) { const t = .5 - Math.sin(Math.asin(clamp(1 - 2 * e, -1, 1)) / 3), q = sst(0, .28, t), k = framed && q < 1 ? 1 - .25 * q : 0; for (let i = 4; i < 6; i++) part[i].makeScale(k, k, k).setPosition(0, -.5 * q * q, 0); }
  function candles(n) { want.n = n === null || n === undefined ? null : clamp(Math.round(n), 0, NC); }
  /* how bright each light is in each mood: lamp, fire, moon */
  const MOOD = { doors: [1, 1, 1], fp: [.60, .97, .85], kn: [.44, .95, 1.25] }, WARM = { cand: V3(1, .55, .23), lamp: V3(1, .635, .335), fire: V3(1, .335, .085) };
  let cur = MOOD.doors, trip = 0, night = 0;
  function mood(dt) {
    const k = 1 - Math.exp(-dt * 1.6), n = want.n; now.lamp += (cur[0] - now.lamp) * k; now.fire += (cur[1] - now.fire) * k; now.moon += (cur[2] * (1 + .35 * night) - now.moon) * k; now.wax += ((n === null ? 0 : 1) - now.wax) * (1 - Math.exp(-dt * 5)); if (dt > 5) { now.wax = n === null ? 0 : 1; now.lamp = cur[0]; now.fire = cur[1]; now.moon = cur[2]; }
    let sum = 0, L = 0, R = 0; for (let i = 0; i < NC; i++) { const on = n !== null && i < n, w = lit[i]; lit[i] += ((on ? 1 : 0) - w) * (1 - Math.exp(-dt * (on ? 7 : 14))); if (!on && w > .5 && lit[i] <= .5) smoke[i] = 1; smoke[i] = Math.max(0, smoke[i] - dt * .30); if (lit[i] < .004) lit[i] = 0; sum += lit[i]; if (lit[i] > .4) { if (i % 2) R = (i >> 1) + 1; else L = (i >> 1) + 1; } }
    now.cand = sum / NC; U.uRow.value.set(L - 1, R - 1); U.uWax.value = now.wax < .002 ? 0 : now.wax; U.uRoom.value = shell.visible ? 1 : 0; if (meshes.flames) meshes.flames.visible = now.wax > .01 || shell.visible;
  }
  const fli = (t, a, b) => .5 * Math.sin(t * 7.3 * a + b) * Math.sin(t * 3.1 * a + b * 2.1) + .3 * Math.sin(t * 13.7 * a + b * 1.3) * Math.sin(t * 1.7 + b) + .2 * Math.sin(t * 23.1 * a + b * 3.7);
  function update(dt, s) {
    const t = U.uTime.value = s.time % 3600, kk = clamp(s.k || 0, 0, 1); cur = MOOD[s.mood] || MOOD.doors; night = s.night || 0; trip += ((s.trip || 0) - trip) * Math.min(1, dt * 2); mood(Math.min(dt, .1));
    const calm = s.gentle ? .45 : 1, a = 1 + .10 * calm * fli(t, 1, 0), b = 1 + .10 * calm * fli(t, 1.13, 4.1), c = 1 + .06 * calm * fli(t, .8, 2.2), f = 1 + .17 * calm * fli(t, .62, 1.3) + .05 * Math.sin(t * .9); U.uFl.value.set(f, b, c, 1 + .05 * calm * fli(t, .9, 5.2)); const ab = (a + b) * .5, dn = U.uDawn.value = s.mood === 'kn' ? sst(.62, 1, night) : 0;
    U.cCand.value.copy(WARM.cand).multiplyScalar(EX.cand * now.cand * ab); U.cLamp.value.copy(WARM.lamp).multiplyScalar(EX.lamp * now.lamp * (1 + (c - 1) * .5)); U.cFire.value.copy(WARM.fire).multiplyScalar(EX.fire * now.fire); U.cMoon.value.set(.20 + .16 * dn, .37 + .08 * dn, .86 - .16 * dn).multiplyScalar(EX.moon * now.moon * (1 + .5 * dn));
    U.uAmb.value.set(.0150, .0098, .0066).multiplyScalar(EX.amb * (.45 + .55 * now.lamp)); U.cWarm.value.copy(U.cLamp.value).multiplyScalar(EX.near).addScaledVector(U.cFire.value, EX.nearFire * f);
    /* the little world lights its box: snow blue, forest gold, or whatever the mushrooms say */
    const w = trip * trip, h = t * .35; ic.set(s.mood === 'kn' ? .34 : 1, s.mood === 'kn' ? .50 : .74, s.mood === 'kn' ? 1 : .42); if (w > .001) { ic.x += (.5 + .5 * Math.sin(h) - ic.x) * w * .8; ic.y += (.5 + .5 * Math.sin(h + 2.1) - ic.y) * w * .8; ic.z += (.5 + .5 * Math.sin(h + 4.2) - ic.z) * w * .8; } U.cIn.value.copy(ic).multiplyScalar(EX.inner * U.uOpen.value * (s.mood === 'doors' ? .5 : 1) * (1 + .55 * Math.max(w, kk)));
    const g = s.gentle ? 0 : kk; U.uK.value = g; U.uKT.value = t; U.uTrip.value = trip; const tk = s.gentle ? kk : 0; U.uTint.value.set(.5 + .5 * Math.sin(h), .5 + .5 * Math.sin(h + 2.1), .5 + .5 * Math.sin(h + 4.2)).multiplyScalar(tk * .16);
    if (s.snap) { U.tSnap.value = s.snap.isTexture ? s.snap : s.snap.texture || Room.blank; U.uHasSnap.value = 1; } else U.uHasSnap.value = 0;
  }
  /* overall strength of each lamp. One place to make the room lighter or darker */
  const EX = { cand: 3.3, lamp: 6.0, fire: 3.0, moon: 2.8, inner: 1.6, near: 1.15, nearFire: 1.4, amb: 2.5 };
  return { shell, table, chest, load, setTable, open, sky, cards, wings, candles, frames, update, artMaterial, EX, MOOD, uniforms: U, meshes, blank: null };
})();
