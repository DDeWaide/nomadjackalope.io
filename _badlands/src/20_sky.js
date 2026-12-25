/* ---------- Sun, moon and sky: the full 24 hours, and the clock that can be turned by hand ---------- */
const V3 = THREE.Vector3;
const U = BL.u = {};                                     /* uniforms every material shares */
const uni = (k, v) => (U[k] = { value: v });
const sky = BL.sky = { hours: 18.9, doy: 140, year: new Date().getFullYear(), rate: 30, paused: false, sunEl: 0, sunAz: 0, moonEl: 0, phase: 0, cloud: .52, shownAt: -9 };   /* rate: game seconds to the real second; 30 makes a day last 48 minutes */

/* where the sun stands: day of the year, hours on the local clock, place. The clock is Mountain time, an hour ahead in summer */
const tzOf = doy => doy >= 69 && doy < 307 ? -6 : -7;
function heaven(doy, hours, lat, lon, tz, lag, decK) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (hours - 12) / 24), c = Math.cos, s = Math.sin;
  const eqt = 229.18 * (.000075 + .001868 * c(g) - .032077 * s(g) - .014615 * c(2 * g) - .040849 * s(2 * g));
  const dec = (.006918 - .399912 * c(g) + .070257 * s(g) - .006758 * c(2 * g) + .000907 * s(2 * g) - .002697 * c(3 * g) + .00148 * s(3 * g)) * decK;
  const ha = ((hours * 60 + eqt + 4 * lon - 60 * tz) / 4 - 180) * DEG - lag, la = lat * DEG;
  const el = Math.asin(clamp(s(la) * s(dec) + c(la) * c(dec) * c(ha), -1, 1)), az = Math.atan2(s(ha), c(ha) * s(la) - Math.tan(dec) * c(la)) + Math.PI;
  return { el: el / DEG, az: (az + 2 * Math.PI) % (2 * Math.PI) };
}
const dirOf = (o, v) => v.set(Math.sin(o.az) * Math.cos(o.el * DEG), Math.sin(o.el * DEG), -Math.cos(o.az) * Math.cos(o.el * DEG));
const sunDir = new V3(), moonDir = new V3(), zen = new V3(), hor = new V3(), tmpC = new V3();
const dayZ = lin(84, 135, 208), dayH = lin(188, 208, 228), nightZ = new V3(.0012, .002, .006), nightH = new V3(.004, .006, .012), warm = lin(246, 150, 84);
let skyMesh, skyU;

BL.initSky = (scene) => {
  for (const k of ['uSun', 'uSunCol', 'uSkyCol', 'uGndCol', 'uHaze', 'uGlow', 'uCamP']) uni(k, new V3());
  uni('uSunEl', 0); uni('uHazeK', 4.2e-5); uni('uExpo', 1); uni('uLogFC', 1 / Math.log2(BL.far + 1)); uni('uHzA', new THREE.Vector4()); uni('uHzB', new THREE.Vector4()); uni('uT', 0); uni('uSeason', .8);
  for (const k in W.tex) uni(k, W.tex[k]);
  skyU = { uZen: { value: zen }, uHor: { value: hor }, uSunDir: { value: sunDir }, uSunC: { value: new V3() }, uMoonDir: { value: moonDir }, uMoonC: { value: new V3() }, uNight: { value: 0 }, uCloud: { value: sky.cloud }, uWind: { value: new THREE.Vector2() },
    uCloudLit: { value: new V3() }, uCloudDark: { value: new V3() }, uStar: { value: new THREE.Matrix3() }, uHaze: U.uHaze, uExpo: { value: 1 }, uLand: U.uExpo, uT: U.uT };
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.)).xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uZen, uHor, uSunDir, uSunC, uMoonDir, uMoonC, uCloudLit, uCloudDark, uHaze; uniform float uNight, uCloud, uExpo, uLand, uT; uniform vec2 uWind; uniform mat3 uStar;` + GLSL.noise + `
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return s; }
void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.); vec3 c = mix(uHor, uZen, pow(up, .42));
  float sd = max(dot(d, uSunDir), 0.); c += uSunC * (pow(sd, 8.) * .035 + pow(sd, 80.) * .09 + pow(sd, 1200.) * .7 + smoothstep(.99989, .99996, sd) * 24.);
  if (uNight > .01 && d.y > -.03){ vec3 q = uStar * d * 150., i = floor(q); float h = hash13(i); if (h > .996){ vec3 f = q - i - .5; c += vec3(.85, .92, 1.) * uNight * (.7 + .3 * sin(uT * 2.3 + h * 900.)) * smoothstep(.05, 0., dot(f, f)) * (h - .996) * 300.; } }
  c += uMoonC * smoothstep(.99988, .99994, dot(d, uMoonDir));
  if (d.y > .012){ vec2 uv = d.xz / (d.y + .12) * .6 + uWind; float n = fbm(uv), cv = smoothstep(uCloud, uCloud + .26, n); c = mix(c, mix(uCloudDark, uCloudLit, smoothstep(0., .45, n - uCloud)), cv * smoothstep(.012, .17, d.y) * .93); }
  c = 1. - exp(-c * uExpo); c = mix(1. - exp(-uHaze * uLand), c, smoothstep(-.025, .03, d.y)); gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }` }));
  skyMesh.frustumCulled = false; skyMesh.renderOrder = 900; scene.add(skyMesh); BL.skyStep(0);
};

/* turn the clock by hand: hours may be any number, the day rolls over with it */
const turn = h => { while (h >= 24) { h -= 24; sky.doy = sky.doy % 365 + 1; } while (h < 0) { h += 24; sky.doy = (sky.doy + 363) % 365 + 1; } sky.hours = h; };
BL.setTime = h => { turn(h); sky.shownAt = BL.now; };
BL.clock = () => { const h = Math.floor(sky.hours), m = Math.floor((sky.hours - h) * 60), d = new Date(Date.UTC(sky.year, 0, sky.doy)); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm') + '  ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };

BL.skyStep = dt => {
  /* the clock runs slower through the golden hours and faster through the dead of night */
  if (!sky.paused && dt > 0) { const e = sky.sunEl, k = e < -14 ? 1.7 : Math.abs(e) < 9 ? .5 : 1; turn(sky.hours + dt * sky.rate * k / 3600); }
  const tz = tzOf(sky.doy), s = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, 0, 1), days = (Date.UTC(sky.year, 0, sky.doy) + (sky.hours - tz) * 36e5 - Date.UTC(2000, 0, 6, 18, 14)) / 864e5, ph = fract(days / 29.530588853);
  const m = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, ph * 2 * Math.PI, Math.cos(ph * 2 * Math.PI)), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2;
  sky.sunEl = s.el; sky.sunAz = s.az; sky.moonEl = m.el; sky.phase = ph; dirOf(s, sunDir); dirOf(m, moonDir);
  const e = s.el, day = sstep(-7, 6, e), low = sstep(16, 1, e) * sstep(-9, -1, e), am = 1 / (Math.sin(Math.max(e, 0) * DEG) + .15 * Math.pow(Math.max(e, 0) + 3.885, -1.253)), up = sstep(-1.5, .6, e);
  const sunC = tmpC.set(Math.exp(-.05 * am), Math.exp(-.085 * am), Math.exp(-.16 * am)).multiplyScalar(3.4 * up);
  zen.copy(nightZ).lerp(dayZ, day); hor.copy(nightH).lerp(dayH, day).lerp(warm, low * .55).multiplyScalar(1 - .25 * low);
  const moonUp = sstep(0, 8, m.el) * (1 - up), moonC = skyU.uMoonC.value.set(.9, .93, 1).multiplyScalar(.5 * (.25 + .75 * lit) * sstep(-2, 2, m.el));
  /* one light at a time: the sun while it is up, then the moon */
  if (up > 0) { U.uSun.value.copy(sunDir); U.uSunCol.value.copy(sunC); U.uSunEl.value = e; sky.lightAz = s.az; }
  else { U.uSun.value.copy(moonDir); U.uSunCol.value.set(.2, .26, .42).multiplyScalar(.075 * lit * moonUp); U.uSunEl.value = m.el; sky.lightAz = m.az; }
  /* what the shade is lit by: the sky, and the sunlit land throwing its own warm light back */
  { const b = Math.max(U.uSun.value.y, 0) * .22, c = U.uSunCol.value, k = U.uSkyCol.value.copy(zen).multiplyScalar(.2).addScaledVector(hor, .42).add(tmpC.set(.0035, .0045, .008)), g = U.uGndCol.value.copy(k).multiplyScalar(.4); k.x += c.x * b; k.y += c.y * b * .9; k.z += c.z * b * .75; g.x += c.x * b * 1.3; g.y += c.y * b * 1.12; g.z += c.z * b * .86; }
  U.uHaze.value.copy(hor).multiplyScalar(.92).add(tmpC.set(.003, .004, .007)); U.uGlow.value.copy(U.uSunCol.value).multiplyScalar(.1 + .25 * low); /* the eye opens as the light goes: wide at night, narrow at noon */
  U.uExpo.value = mix(7, clamp(1.5 / (U.uSunCol.value.y * Math.max(U.uSun.value.y, 0) + U.uSkyCol.value.y + .35), .4, 1.2), sstep(-10, 2, e));
  skyU.uSunC.value.copy(tmpC.set(Math.exp(-.05 * am), Math.exp(-.085 * am), Math.exp(-.16 * am)).multiplyScalar(3.4 * sstep(-6, -.3, e))); skyU.uNight.value = 1 - sstep(-11, -3, e);
  skyU.uCloudLit.value.copy(U.uSunCol.value).multiplyScalar(.5).addScaledVector(zen, .55).addScaledVector(hor, .35); skyU.uCloudDark.value.copy(zen).multiplyScalar(.45).addScaledVector(hor, .22).addScaledVector(U.uSunCol.value, .06);
  skyU.uExpo.value = mix(U.uExpo.value, 1, .75 * sstep(-6, 4, e)); skyU.uWind.value.set(BL.now * .0016 + sky.hours * .02, BL.now * .0007); skyU.uCloud.value = sky.cloud;
  { const ax = tmpC.set(0, Math.sin(W.lat * DEG), -Math.cos(W.lat * DEG)); skyU.uStar.value.setFromMatrix4(new THREE.Matrix4().makeRotationAxis(ax, (sky.hours / 24 + sky.doy / 365) * 2 * Math.PI)); }
  { const f = sky.lightAz / (2 * Math.PI) * 16, i0 = Math.floor(f) % 16, i1 = (i0 + 1) % 16; U.uHzA.value.set(i0 % 4, Math.floor(i0 / 4), f - Math.floor(f), 0); U.uHzB.value.set(i1 % 4, Math.floor(i1 / 4), 0, 0); }
  U.uT.value = BL.now;
};
