/* ---------- What one sees through the roof windows and the front doors: sky, clouds, sun, moon, stars, the parking lot ----------
SL.SKY.load(), SL.SKY.update(dt, head) after SL.LIGHT.update. SL.SKY.mesh hangs itself into SL.scene. Drawn last of the solid things, so only the pixels of the openings cost anything */
const SKY = SL.SKY = { mesh: null, wind: 0 };
{
  const K = SKY, U = { uMoon: { value: new THREE.Vector4(0, 1, 0, 1) }, uCl: { value: new THREE.Vector4(.3, 0, 1, 0) }, uWind: { value: new THREE.Vector2() }, uSunS: { value: new THREE.Vector4(0, 1, 0, 0) } };
  K.load = async () => {
    const m = SL.shader({ side: THREE.BackSide, depthWrite: false, uniforms: U, defines: { SL_NOLAMP: 1 }, vertex: 'out vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * .99999; }', fragment: /* glsl */`
in vec3 vD; uniform vec4 uMoon; uniform vec4 uCl; uniform highp vec2 uWind; uniform vec4 uSunS;
float h2(highp vec2 p){ highp vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(highp vec2 p){ highp vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float fbm(highp vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
vec3 sky(vec3 d){
  float up = max(d.y, 0.), cl = uCl.x, day = smoothstep(-.12, .05, uSunS.y); vec3 base = slUp * mix(1., .9, cl);
  vec3 c = base * mix(vec3(1.35, 1.18, 1.0), vec3(.62, .78, 1.02), smoothstep(0., .75, up)); c = mix(base * mix(1.1, .9, up), c, (1. - cl) * .85 + .1);
  float s = max(dot(d, uSunS.xyz), 0.); vec3 warm = slSunCol; if (uSunS.w > 0.) c += warm * (pow(s, 6.) * .012 + pow(s, 90.) * .05 + pow(s, 1200.) * .5) * (1. - cl * .8);
  float low = 1. - smoothstep(0., .35, up); c += slUp * vec3(1.3, .45, .1) * low * pow(s, 3.) * smoothstep(-.2, -.02, uSunS.y) * (1. - smoothstep(.05, .25, uSunS.y)) * 1.4;
  /* clouds */
  highp vec2 q = d.xz / (up + .16) * 1.5 + uWind; float n = fbm(q), k = smoothstep(.70 - cl * .55, .86 - cl * .42, n), lit = fbm(q + uSunS.xz * .22);
  float star = 0.; if (day < .9) { highp vec2 g = d.xz / (1. + up) * 90.; highp vec2 i = floor(g); float r = h2(i + 3.1); vec2 f = fract(g) - .5 - (vec2(h2(i + 9.7), h2(i + 5.3)) - .5) * .7; star = step(.86, r) * (1. - smoothstep(.02, .10, length(f))) * pow(max(r - .86, 0.) / .14, 5.) * (1. - day) * (1. - k); }
  c += vec3(.9, .95, 1.1) * star * uCl.w;
  /* moon */
  vec3 M = uMoon.xyz; float md = dot(d, M); if (md > .9995 && uMoon.w > 0.) { vec3 x = normalize(cross(vec3(0., 1., 0.), M)), y = cross(M, x); vec2 p = vec2(dot(d, x), dot(d, y)) / .0068; float r2 = dot(p, p); if (r2 < 1.) { vec3 nn = vec3(p, -sqrt(1. - r2)), L = vec3(dot(uSunS.xyz, x), dot(uSunS.xyz, y), dot(uSunS.xyz, M)); float l = smoothstep(-.05, .35, dot(nn, L)); c = mix(c, vec3(1., .96, .88) * uMoon.w * (l * (.72 + .4 * vn(p * 2.6 + 4.)) + .01), (1. - k) * (1. - smoothstep(.86, 1., r2))); } }
  c += slSunCol * step(.999955, s) * step(.0001, uSunS.w) * 30. * (1. - k);
  vec3 cc = base * mix(1.35, .5, clamp((n - lit) * 1.6 + .35 + cl * .25, 0., 1.)) + slSunCol * .02 * (1. - cl) + slUp * .1; return mix(c, cc, k * (.55 + .45 * smoothstep(0., .12, up)));
}
/* the lot in front: tarmac, painted bays, a few cars left behind, trees and roofs along the road */
float bx(highp vec3 o, vec3 d, vec3 c, vec3 h, out vec3 n){ vec3 m = 1. / (d + vec3(equal(d, vec3(0.))) * 1e-5), a = m * (o - c), k = abs(m) * h, t1 = -a - k, t2 = -a + k; float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z); if (tn > tf || tn < 0.) return 1e4; n = -sign(d) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz); return tn; }
vec3 outside(highp vec3 o, vec3 d){
  vec3 amb = slUp * 1.5, su = slSunCol * 2. * max(uSunS.y, 0.) * step(.0001, uSunS.w), hz = sky(vec3(d.x, .05, d.z)); float az = atan(d.x, d.z) * 28.; float tree = .018 + .035 * vn(vec2(az, 3.)) + .014 * vn(vec2(az * 4.7, 9.)) + .006 * vn(vec2(az * 19., 2.));
  if (d.y > 0. && d.y > tree) return sky(d); if (d.y > -.004) return mix(mix(vec3(.030, .036, .022), vec3(.05, .045, .035), vn(vec2(az * 2., 1.))) * (amb + su), hz, .16 + .2 * uCl.x);
  float t = min((o.y + .15) / -d.y, 400.); highp vec3 p = o + d * t; float a = .075 + .03 * vn(p.xz * 3.) + .02 * vn(p.xz * .35) - .03 * slRain; float row = abs(fract((p.z - 31.) / 17.) - .5) * 17.; float ln = step(abs(fract(p.x / 2.7) - .5), .022) * step(row, 5.2) * step(31., p.z); a = mix(a, .42, ln * exp(-t * .012)); if (p.z < 28.6 && p.z > 25.) a = .26;
  vec3 col = a * (amb + su); if (slRain > .1) col = mix(col, sky(vec3(d.x, -d.y, d.z)) , .25 * slRain);
  float best = t; vec3 n; for (int i = 0; i < 5; i++) { float f = float(i); vec3 c = vec3(-17.5 + f * 8.1 + (i == 2 ? 2.7 : 0.), .55, i == 1 || i == 3 ? 54. : 36.5 + f * .4); vec3 hue = i == 0 ? vec3(.3, .31, .32) : i == 1 ? vec3(.22, .02, .015) : i == 2 ? vec3(.02, .05, .12) : i == 3 ? vec3(.5) : vec3(.03); float q = bx(o, d, c, vec3(.88, .36, 2.2), n); if (q < best) { best = q; vec3 r = reflect(d, n); col = hue * (amb * (.55 + .45 * n.y) + su * max(dot(n, uSunS.xyz), 0.)) + .07 * sky(vec3(r.x, abs(r.y), r.z)); if (n.z < -.5 && abs(abs((o + d * q).x - c.x) - .66) < .14 && abs((o + d * q).y - .62) < .07) col = vec3(.25, .02, .015) * amb; } q = bx(o, d, c + vec3(0., .56, .15), vec3(.72, .27, 1.05), n); if (q < best) { best = q; vec3 r = reflect(d, n); col = vec3(.02) * amb + .16 * sky(vec3(r.x, abs(r.y), r.z)); } }
  return mix(col, hz, 1. - exp(-best * .004 * (1. + 3. * slRain)));
}
void main(){
  highp vec3 o = cameraPosition; vec3 d = normalize(vD), c;
  /* from inside, sky belongs into the openings only: a hair crack between two walls must not sparkle */
  if (o.y < 5.7 && o.z < 21. && o.x < 30.) { bool see = false; if (d.y > .02) { highp float t = (5.8 - o.y) / d.y; highp vec2 h = o.xz + d.xz * t; see = slRoofWin(h, .5, .5) > .001 || slRoofWin(h + d.xz / d.y * .7, .5, .5) > .001; } if (d.z > .02) { highp float t = (21. - o.z) / d.z; highp vec2 q = o.xy + d.xy * t; see = see || q.y < 4.7 && abs(q.x) < 28. && (abs(q.x) < 7. || q.y > 2.3); } if (!see) { frag = slOut(slAmb(o, vec3(0., 1., 0.)) * .12, 1.); return; } }
  if (o.y < 5.8 && d.y > .02 && o.z < 21.) {
    highp vec2 h = o.xz + d.xz * (5.86 - o.y) / d.y; float zf = o.z + d.z * (5.8 - o.y) / d.y; 
    if (zf < 20.9) { float wet = slRain, dirt = .93 + .07 * vn(h * 7.); 
      if (wet > .02) for (int i = 0; i < 2; i++) { highp vec2 g = h * (i == 0 ? 17. : 31.) + float(i) * 11.; highp vec2 ci = floor(g); float tt = slTime * (.7 + h2(ci) * .8) + h2(ci + 7.) * 9., ph = fract(tt); vec2 f = fract(g) - .5 - (vec2(h2(ci + floor(tt)), h2(ci + 3. + floor(tt))) - .5) * .5; float r = .30 * (1. - ph * .5) * step(h2(ci + 1.7 + floor(tt)), wet); float l = length(f); if (l < r) d = normalize(d + vec3(f.x, 0., f.y) / max(r, .01) * .9 * (l / r)); }
      c = sky(normalize(vec3(d.x, max(d.y, .02), d.z))) * dirt; c = mix(c, slUp * (.75 + .25 * vn(h * 5.)), uS[0].w * .92); frag = slOut(c, 1.); return; } }
  c = d.y < .09 ? outside(o, d) : sky(d); frag = slOut(c, 1.);
}` });
    const g = new THREE.IcosahedronGeometry(110, 2); K.mesh = new THREE.Mesh(g, m); K.mesh.frustumCulled = false; K.mesh.renderOrder = 9; if (SL.scene) SL.scene.add(K.mesh);
  };
  K.update = (dt, head) => { if (!K.mesh) return; if (SL.scene && !K.mesh.parent) SL.scene.add(K.mesh); const n = SL.LIGHT.now, X = n.exposure || .02; K.mesh.position.set(head ? head.x : 0, 1, head ? head.z : 0); K.mesh.updateMatrix(); K.mesh.updateMatrixWorld(); K.wind += dt * .004; U.uWind.value.set(K.wind % 500, K.wind * .4 % 500); if (!n.sun) return; U.uSunS.value.set(n.sun[0], n.sun[1], n.sun[2], n.beam > n.mBeam * 2 && n.beam > 0 ? 1 : 0); U.uMoon.value.set(n.moon[0], n.moon[1], n.moon[2], n.moon[1] > 0 ? min(2.5, 1200 * X) : 0); U.uCl.value.set(n.cloud || 0, 0, 0, min(1.6, .35 * X)); };
}
