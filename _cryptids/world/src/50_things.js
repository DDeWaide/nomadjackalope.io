/* ---------- Street things: cars, poles and wires, lamps, signs, mailboxes, fences, yard things ----------
   WD.things.load() => promise.   WD.things.kinds: every kind with size and triangles.   WD.things.build(kind, level, seed) => Build with parts { name: [first index, count] }
   WD.things.set([{ kind, at, turn, color, seed }], o) => { step(eye, dt), list, lamps }.   WD.things.wires([[pole a, pole b, kind], ...])
   This file: the cars. They come ready made from world/things.bin (workshop: things.py, things_cars.py) and get a paint of their own with dust and glass one can look through. */
WD.things = { kinds: [], cars: {}, make: {} };
WD.things.load = () => WD.things.loading || (WD.things.loading = (async () => { const at = WD.things.dir || WD.dir, [J, b] = await Promise.all([fetch(at + 'things.json').then(r => r.json()), fetch(at + 'things.bin').then(r => r.arrayBuffer())]), T = WD.things; T.skins = J.skins; T.names = J.names; T.bin = b; for (const k in J.cars) { const c = J.cars[k]; T.cars[k] = c; T.kinds.push({ kind: k, car: true, size: c.size, tris: c.levels.map(l => l.i[1] / 3) }); } })());
WD.things.car = (kind, level) => { const T = WD.things, c = T.cars[kind], l = c.levels[level]; if (l.build) return l.build; const n = l.v[1], q = new DataView(T.bin, l.v[0], n * 12), b = new Build(n); for (let i = 0; i < n; i++) { const o = i * 12, s = T.skins[q.getUint8(o + 10)], j = i * 16, x = q.getInt16(o, true) / 8192, y = q.getInt16(o + 2, true) / 8192, z = q.getInt16(o + 4, true) / 8192, a = q.getInt8(o + 6), e = q.getInt8(o + 7), f = q.getInt8(o + 8); b.P[i * 3] = x; b.P[i * 3 + 1] = y; b.P[i * 3 + 2] = z; b.U[i * 2] = (z + x * .7) / 2; b.U[i * 2 + 1] = -(y + x * .3) / 2; const u = Math.hypot(a, f) || 1; b.S[j] = a; b.S[j + 1] = e; b.S[j + 2] = f; b.S[j + 3] = q.getUint8(o + 9) >> 1; if (Math.abs(e) > 126) b.S[j + 4] = 127; else { b.S[j + 4] = Math.round(f / u * 127); b.S[j + 6] = Math.round(-a / u * 127); } b.S[j + 7] = -127; for (let k = 0; k < 8; k++) b.B[j + 8 + k] = s[k]; } b.nv = n; b.I = new Uint32Array(new Uint16Array(T.bin, l.i[0], l.i[1])); b.ni = l.i[1]; b.parts = l.parts; return l.build = b; };
WD.things.build = (kind, level = 0, seed = 0) => WD.things.cars[kind] ? WD.things.car(kind, level) : WD.things.make[kind](level, seed);
/* the paint of cars and all that is bolted to them. Kinds as in WD.solid; glass (4) lets b/255 of the light through (by covering only some of the four samples of a pixel, so nothing has to be sorted); dust lies low on the body */
WD.things.carMat = () => WD.things.carM || (WD.things.carM = WD.mat({ side: THREE.DoubleSide, alphaToCoverage: true, vertex: `attribute vec4 aN, aC, aF; varying vec3 vW, vL; varying vec4 vN; flat out vec3 vC; flat out vec4 vF;
void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m*instanceMatrix;
#endif
  vec4 w = m*vec4(position, 1.); vW = w.xyz; vL = position; vN = vec4(normalize(mat3(m)*aN.xyz), max(aN.w, 0.)); vC = aC.rgb/255.; vF = aF;
#ifdef USE_INSTANCING_COLOR
  if (aF.x > 2.5 && aF.x < 3.5 && aF.w > 254.) vC *= instanceColor;
#endif
  gl_Position = projectionMatrix*viewMatrix*w; }`, fragment: `varying vec3 vW, vL; varying vec4 vN; flat in vec3 vC; flat in vec4 vF;
void main(){ int k = int(vF.x + .5); vec3 v = normalize(cameraPosition - vW), n = normalize(vN.xyz); float ao = vN.w, al = 1.; bool back = !gl_FrontFacing; if (back) n = -n; float s = sunlit(vW, n), nl = max(dot(n, uSun), 0.), nv = max(dot(n, v), .02), F = .045 + .955*pow(1. - nv, 5.), r = vF.y/255.; vec3 c, p = linear(vC), R = reflect(-v, n);
  float g = texture(uA, vec3(vL.z*.35 + vL.x*.21, vL.y*.8 + vL.x*.13, 8.)).g, d = smoothstep(.75, .12, vL.y + (g - .4)*.5)*(.35 + .65*abs(n.x) + .3*abs(n.z)); vec3 dust = vec3(.115, .102, .082);
  if (k == 4) { float T = vF.z/255.; al = 1. - (1. - F)*T; al = floor(al*4. + .5)*.25; c = (around(R, .02)*F*(.35 + .65*ao)*1.1 + p*(skylight(n)*ao*.5 + uSunC*nl*s*.5)*(1. - T) + dust*(uSunC*nl*s + skylight(n)*ao)*.10*g*(1. - T*.6) + uSunC*3.14159*s*F*min(pow(max(dot(R, uSun), 0.), 900.)*150., 60.))/max(al, .25); }
  else if (k == 3 && !back) { float f = vF.z/255.; p = mix(p, dust, d*.42); F *= 1. - d*.75; vec3 e = around(R, r + d*.3); c = p*(uSunC*nl*s + skylight(n)*ao)*(1. - f*.5) + around(R, .35 + r*.3)*p*f*1.5*ao + uSunC*(3.14159*s*glint(n, v, .34))*p*f + e*F*ao + uSunC*(3.14159*s*glint(n, v, max(r, .07))*F*(1. - d*.8)); }
  else if (k == 5) { c = around(R, r)*p*ao + uSunC*(3.14159*s*glint(n, v, max(r, .12)))*p + p*skylight(n)*ao*.18; c = mix(c, dust*(uSunC*nl*s + skylight(n)*ao), d*.3); }
  else if (k == 2) c = p*(vF.y/255.*1.6);
  else { if (back) p = vec3(.012); p = mix(p, dust, d*.07); c = surface(p, n, v, .72, .035, ao, s); }
  o = vec4(film(haze(c, vW)), al); }` }));
