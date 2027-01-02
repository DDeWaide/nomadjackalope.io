/* ---------- Sun, moon, air and stars: the full 24 hours, and the clock that can be turned by hand ----------
   The colours are not painted. Sunlight and moonlight are sent through 100 km of air, dust and ozone, as they are in life; blue noon,
   gold evening, the dark band of the Earth's own shadow after sunset all come out of the same sums. */
const V3 = THREE.Vector3;
const U = BL.u = {};                                     /* uniforms every material shares */
const uni = (k, v) => (U[k] = { value: v });
const sky = BL.sky = { lit: 1, litTo: 1, hours: 18.9, doy: 140, year: new Date().getFullYear(), rate: 30, paused: false, sunEl: 0, sunAz: 0, moonEl: 0, phase: 0, cloud: .42, storm: 0, deck: 0, lead: -99, trail: -99, deep: 0, shade: 0, gloom: 0, glow: 0, flash: 0, rush: 0, dim: 1, shownAt: -9 };   /* rate: game seconds to the real second; 30 makes a day last 48 minutes */

/* a storm is a body of cloud that crosses the land from west to east. deck: how much there is of it at all; deep: how near its heart is, where it is darkest; lead and trail: its front and hind edge, in kilometres east of you. How much of it stands over a place x kilometres east */
BL.lid = x => sky.deck <= 0 ? 0 : sky.deck * sstep(sky.lead + 2, sky.lead - 3, x) * sstep(sky.trail - 3, sky.trail + 2, x);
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
/* how many hours the sun has been down, less than nought before it: counted from the last evening until noon, from the coming one after that */
const duskOf = doy => { if (duskOf.d !== doy) { let a = 12, b = 24; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (heaven(doy, m, W.lat, W.lon, tzOf(doy), 0, 1).el > -.8) a = m; else b = m; } duskOf.d = doy; duskOf.h = a; } return duskOf.h; };
BL.sinceDusk = () => sky.hours >= 12 ? sky.hours - duskOf(sky.doy) : sky.hours + 24 - duskOf((sky.doy + 363) % 365 + 1);
const dirOf = (o, v) => v.set(Math.sin(o.az) * Math.cos(o.el * DEG), Math.sin(o.el * DEG), -Math.cos(o.az) * Math.cos(o.el * DEG));
const sunDir = sky.sun = new V3(), moonDir = sky.moon = new V3(), tmpC = new V3();

/* ---------- the air, in kilometres ----------
   bo is the ozone, and it is what makes a twilight blue: it takes the orange and the red nearest to it out of light that has come a long way. The red of bo is a red so deep that ozone hardly touches it. That is right for the gold of a low sun and wrong
   after sunset: until January 2, 2027 the whole sky was pink and magenta then, up to the top. So for light that comes level with the ground or from below it, its red counts for more (dusk). By day and while the sun stands over 3 degrees nothing has changed */
const air = BL.air = { Rg: 6360, Rt: 6460, eye: .86, br: [5.802e-3, 13.558e-3, 33.1e-3], bm: 2.6e-3, be: 2.95e-3, bo: [.65e-3, 1.881e-3, .085e-3], dusk: 1.55e-3, TW: 256, TH: 32, MW: 48, MH: 12 };
const airAt = h => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
const elT = t => Math.sign(t) * t * t * 90, tEl = e => Math.sign(e) * Math.sqrt(Math.abs(e) / 90);           /* fine steps near the horizon, wide ones above */
const hitTop = (r, mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + air.Rt * air.Rt)), hitsGround = (r, mu) => mu < 0 && r * r * (mu * mu - 1) + air.Rg * air.Rg >= 0;
air.make = () => {
  const { TW, TH, MW, MH, Rg } = air, T = air.T = new Float32Array(TW * TH * 4), M = air.M = new Float32Array(MW * MH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const h = 100 * Math.pow(j / (TH - 1), 2), r = Rg + h + .001, mu = Math.sin(elT(-.47 + 1.47 * i / (TW - 1)) * DEG), k = (j * TW + i) * 4; if (hitsGround(r, mu)) continue; const L = hitTop(r, mu), n = 48; let a = 0, b = 0, c = 0, p = 0; for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 2) * L, t = (p + q) / 2, d = airAt(Math.sqrt(r * r + t * t + 2 * r * t * mu) - Rg); a += d[0] * (q - p); b += d[1] * (q - p); c += d[2] * (q - p); p = q; } for (let s = 0; s < 4; s++) T[k + s] = Math.exp(-(air.br[s % 3] * a + air.be * b + (air.bo[s % 3] + (s ? 0 : air.dusk * sstep(.05, -.03, mu))) * c)); }     /* the fourth is the red without the dusk */
  /* light that has bounced more than once, taken as even from all sides */
  const N = 32, dirs = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996323, r = Math.sqrt(1 - y * y); dirs.push([r * Math.cos(a), y, r * Math.sin(a)]); } const tr = [0, 0, 0], one = [0, 0, 0], fms = [0, 0, 0];
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const h = 100 * Math.pow((j + .02) / (MH - 1), 2), r = Rg + h + .001, ms = Math.sin(elT(-.47 + 1.47 * i / (MW - 1)) * DEG), sx = Math.sqrt(1 - ms * ms); one[0] = one[1] = one[2] = fms[0] = fms[1] = fms[2] = 0;
    for (const d of dirs) { const gr = hitsGround(r, d[1]), L = gr ? -r * d[1] - Math.sqrt(Math.max(0, r * r * (d[1] * d[1] - 1) + Rg * Rg)) : hitTop(r, d[1]), n = 14, V = [1, 1, 1]; let p = 0; for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 1.6) * L, t = (p + q) / 2, dt = q - p; p = q; const x = d[0] * t, y = r + d[1] * t, z = d[2] * t, l = Math.sqrt(x * x + y * y + z * z), D = airAt(l - Rg); air.trans(l - Rg, (x * sx + y * ms) / l, tr); for (let c = 0; c < 3; c++) { const sc = air.br[c] * D[0] + air.bm * D[1], ex = air.br[c] * D[0] + air.be * D[1] + air.bo[c] * D[2] + 1e-9, a = Math.exp(-ex * dt), g = (1 - a) / ex * V[c]; one[c] += sc * tr[c] * g / (4 * Math.PI) / N; fms[c] += sc * g / N; V[c] *= a; } }
      if (gr) { const x = d[0] * L, y = r + d[1] * L, z = d[2] * L, l = Math.sqrt(x * x + y * y + z * z), m = (x * sx + y * ms) / l; if (m > 0) { air.trans(.01, m, tr); for (let c = 0; c < 3; c++) one[c] += V[c] * tr[c] * m * [.24, .21, .16][c] / Math.PI / N; } } }
    const k = (j * MW + i) * 4; for (let c = 0; c < 3; c++) M[k + c] = one[c] / (1 - Math.min(.95, fms[c])); M[k + 3] = 1; }
};
const pick4 = (A, w, h, u, v, o) => { const x = clamp(u) * (w - 1), y = clamp(v) * (h - 1), i = Math.min(w - 2, x | 0), j = Math.min(h - 2, y | 0), a = x - i, b = y - j, k = (j * w + i) * 4, q = w * 4; for (let c = 0; c < o.length; c++) o[c] = (A[k + c] * (1 - a) + A[k + 4 + c] * a) * (1 - b) + (A[k + q + c] * (1 - a) + A[k + q + 4 + c] * a) * b; return o; };
const airU = mu => (tEl(Math.asin(clamp(mu, -1, 1)) / DEG) + .47) / 1.47;
air.trans = (h, mu, o) => pick4(air.T, air.TW, air.TH, airU(mu), Math.sqrt(Math.max(0, h) / 100), o); air.multi = (h, mu, o) => pick4(air.M, air.MW, air.MH, airU(mu), Math.sqrt(Math.max(0, h) / 100), o);
/* what comes straight from the sun or the moon onto land and clouds, with all its red */
const _t4 = [0, 0, 0, 0]; air.gold = (h, mu, o) => { air.trans(h, mu, _t4); o[0] = _t4[3]; o[1] = _t4[1]; o[2] = _t4[2]; return o; };
/* the sky's light from one direction, for the lights list: sums of L.d (direction) and L.c (strength) */
const _t3 = [0, 0, 0], _m3 = [0, 0, 0];
air.look = (d, lights, out, n = 12) => { const r0 = air.Rg + air.eye, L = hitTop(r0, d.y), V = [1, 1, 1]; let p = 0; out[0] = out[1] = out[2] = 0;
  for (let s = 0; s < n; s++) { const q = Math.pow((s + 1) / n, 2) * L, t = (p + q) / 2, dt = q - p; p = q; const x = d.x * t, y = r0 + d.y * t, z = d.z * t, l = Math.sqrt(x * x + y * y + z * z), h = l - air.Rg, D = airAt(h), S = [0, 0, 0];
    for (const g of lights) { const mu = (x * g.d.x + y * g.d.y + z * g.d.z) / l, nu = d.x * g.d.x + d.y * g.d.y + d.z * g.d.z, pr = .0596831 * (1 + nu * nu), pm = .0795775 * (1 - .6084) / Math.pow(1.6084 - 1.56 * nu, 1.5); air.trans(h, mu, _t3); air.multi(h, mu, _m3); for (let c = 0; c < 3; c++) S[c] += g.c[c] * ((air.br[c] * D[0] * pr + air.bm * D[1] * pm) * _t3[c] + (air.br[c] * D[0] + air.bm * D[1]) * _m3[c]); }
    for (let c = 0; c < 3; c++) { const ex = air.br[c] * D[0] + air.be * D[1] + air.bo[c] * D[2] + 1e-9, a = Math.exp(-ex * dt); out[c] += S[c] * (1 - a) / ex * V[c]; V[c] *= a; } } return out; };

/* ---------- light, haze and the way every picture leaves the shader ---------- */
/* what a shader has to know of the light and the air; airy: that much alone, for the corners */
GLSL.airy = () => `
uniform vec3 uSun, uSunCol, uCamP; uniform vec3 uAmb[4]; uniform float uExpo, uLogFC, uHaze, uFlash, uMist; uniform highp sampler2D tSkyV;
vec2 skyUV(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + .5, sqrt(clamp((asin(clamp(d.y, -1., 1.)) * 57.29578 + 5.) / 95., 0., 1.))); }
vec3 skyAt(vec3 d){ return textureLod(tSkyV, skyUV(d), 0.).rgb * ${UNLOUD}; }
/* what the shade is lit by: the whole sky, and the sunlit land throwing its own light back */
vec3 ambOn(vec3 n){ return max(uAmb[0] + uAmb[1] * n.x + uAmb[2] * n.y + uAmb[3] * n.z, uAmb[0] * .18) + uFlash * vec3(.55, .62, .85) * (.6 + .4 * n.y); }
/* falling snow far off is no longer flakes but a pale air */
vec3 mistC(){ return max(uAmb[0] + uAmb[2] * .5, vec3(0.)) * 1.05 + uSunCol * max(uSun.y, 0.) * .22; }`;
/* ?flush=1: numbers that are declared short are made short on any machine, step by step, as a headset's chip does. What is too great for them is without end, and the endless divided by the endless is nothing, which that chip draws black. And what is smaller than 1 / 16384 is nought, as in its pictures (press.program). Without this no picture drawn here can show what overflows there, or what is lost.
   Looked at this way on December 31, 2026: new moon, moonlight, dusk, dawn and a storm by night lose two to four steps of 255 in the blue of the farthest land (the haze the corners hand on, vS in slimVert), with no edge that an eye finds */
const shorted = g => !SOLO || BL.q.get('flush') !== '1' ? g : g.replace('mediump vec3 film(', 'vec3 sh(vec3 v){ vec3 r = clamp(v, -65504., 65504.); r = vec3(unpackHalf2x16(packHalf2x16(r.xy)), unpackHalf2x16(packHalf2x16(r.zz)).x); r *= step(vec3(6.1035e-5), abs(r)); return mix(r, sign(v) * uintBitsToFloat(0x7f800000u), greaterThan(abs(v), vec3(65519.))); }\nmediump vec3 film(').replace('c = mat3(.59719', 'c = sh(c); c = mat3(.59719').replace('c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);', 'c = sh(sh(sh(sh(c) * sh(c + .0245786)) - .000090537) / sh(sh(c * sh(.983729 * c + .4329510)) + .238081)); if (any(isnan(c)) || any(isinf(c))) return vec3(0.);').replace('mediump vec3 c = min(k * uExpo, 40.);', 'vec3 c = sh(min(k * uExpo, 40.));');
GLSL.air = () => GLSL.airy() + shorted(SOLO ? `
/* numbers of colours need no more than half the length, and a headset's chip does two of those at once. But such a number ends at 65,504, and the film squares what it is given: whatever was brighter than 256 became
   nothing at all, and nothing is black. So the sun had a black heart on Damon's Quest from December 30, 2026 on. Past 40 everything is white, so it is held there while the numbers are still long (?flush=1 counts as short) */
mediump vec3 film(mediump vec3 c){ c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
/* the film's foot is too dark for a headset, whose black is grey: what lies in the shade is raised a little before it is developed */
mediump vec3 out8(vec3 k){ mediump vec3 c = min(k * uExpo, 40.); mediump float l = dot(c, vec3(.2126, .7152, .0722)); c *= 1. + 1.6 * exp(-l * 11.5); c = pow(film(c), vec3(.4545)); return c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }` : `
vec3 film(vec3 c){ c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
/* the film's foot is too dark for a headset, whose black is grey: what lies in the shade is raised a little before it is developed */
vec3 out8(vec3 c){ c *= uExpo; float l = dot(c, vec3(.2126, .7152, .0722)); c *= 1. + 1.6 * exp(-l * 11.5); c = pow(film(c), vec3(.4545)); return c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }`) + `
/* On a headset alone what is nearer than some forty metres is spared the air: it would change no point by a step of its colour (December 30, 2026).
   distance: the air takes some of the light and gives its own. Far land goes blue by day and gold toward a low sun */
vec3 leave(vec3 col, vec3 P){ vec3 v = P - uCamP; float d = length(v);${SOLO ? ' if (d * uHaze < .001 && uMist <= .001) return out8(col);' : ''} vec3 T = exp(-d * uHaze * vec3(.75, 1., 1.45)); vec3 h = v / max(d, .001); h.y = max(h.y, 0.) * .5 + .012; if (uMist > .001){ float k = 1. - exp(-d * uMist * .0014); return out8(mix(col * T + skyAt(normalize(h)) * (1. - T), mistC(), k)); } return out8(col * T + skyAt(normalize(h)) * (1. - T)); }`;
/* Kilometres from the middle of the map a chip's numbers step by a quarter of a millimetre, and with your nose at a blade of grass that is a point of the
   picture and more: everything near would tremble as you move your head. So the eyes, and whatever is near, are reckoned from a middle that moves along
   with you, uOrg. toRel takes such numbers, toScreen those of the map. Depth goes in even steps of distance, from the nose to the horizon */
GLSL.eye = `
uniform vec3 uOrg;
vec4 toRel(vec3 R){ vec4 c = projectionMatrix * viewMatrix * vec4(R, 1.); c.z = (log2(max(1e-6, 1. + c.w)) * uLogFC * 2. - 1.) * c.w; return c; }
vec4 toScreen(vec3 P){ return toRel(P - uOrg); }`;

/* snow: it lies on what is level enough to hold it, a ledge as well as a meadow, thinner where the wind gets at it */
GLSL.snow = `
uniform float uSnow; const vec3 SNOWC = vec3(.78, .815, .87);
float snowOn(vec3 P, float up, float hold){ if (uSnow <= .001) return 0.; return smoothstep(hold, hold + .13, up + (vnoise(P.xz * .07 + 3.) - .5) * .20 + (vnoise(P.xz * .9 + 7.) - .5) * .13 + (vnoise(P.xz * 6.3) - .5) * .09 - (1. - uSnow) * .9); }`;
let skyMesh, skyU, starPts, viewP;
BL.initSky = async (scene) => {
  for (const k of ['uSun', 'uSunCol', 'uCamP', 'uSunD', 'uMoonD', 'uSunI', 'uMoonI']) uni(k, new V3()); uni('uAmb', [new V3(), new V3(), new V3(), new V3()]);
  uni('uOrg', new V3()); uni('uSnow', 0); uni('uMist', 0); uni('uHaze', 2.3e-5); uni('uExpo', 1); uni('uLogFC', 1 / Math.log2(BL.far + 1)); uni('uT', 0); uni('uSeason', .8); uni('uSpring', 0); uni('uTurf', .3); uni('uFlow', 0); uni('uFlash', 0); uni('uNight', 0); uni('uStar', new THREE.Matrix3());
  for (const k in W.tex) uni(k, W.tex[k]);
  air.make(); await BL.breath(); const ft = (a, w, h) => dataTex(a, w, h, THREE.RGBAFormat, THREE.FloatType, true); uni('tAirT', ft(air.T, air.TW, air.TH)); uni('tAirM', ft(air.M, air.MW, air.MH));
  sky.view = press.texture({ w: 256, h: 160, f: 'RGBA16F', repeatX: true }); sky.viewTo = press.target([sky.view]); uni('tSkyV', sky.view.T);
  viewP = press.program(`uniform sampler2D tAirT, tAirM; uniform vec3 uSunD, uMoonD, uSunI, uMoonI; uniform float uNight; out vec4 o; const float Rg = ${air.Rg}., Rt = ${air.Rt}.;
float au(float mu){ float e = asin(clamp(mu, -1., 1.)) * 57.29578; return (sign(e) * sqrt(abs(e) / 90.) + .47) / 1.47; }
vec3 pic(sampler2D t, float h, float mu, vec2 n){ return textureLod(t, (vec2(clamp(au(mu), 0., 1.), sqrt(clamp(h / 100., 0., 1.))) * (n - 1.) + .5) / n, 0.).rgb; }
void main(){ float az = (vUv.x - .5) * 6.2831853, el = radians(max(-4.9, vUv.y * vUv.y * 95. - 5.)); vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); d = normalize(vec3(d.x, max(d.y, .002), d.z)); float r0 = Rg + ${air.eye}, L = -r0 * d.y + sqrt(r0 * r0 * (d.y * d.y - 1.) + Rt * Rt), p = 0.; vec3 S = vec3(0.), V = vec3(1.); const vec3 br = vec3(${air.br}), bo = vec3(${air.bo}); const float bm = ${air.bm}, be = ${air.be};
  for (int i = 0; i < 32; i++){ float q = pow(float(i + 1) / 32., 2.) * L, t = (p + q) * .5, dt = q - p; p = q; vec3 P = vec3(0., r0, 0.) + d * t; float l = length(P), h = l - Rg; vec3 u = P / l, D = vec3(exp(-h / 8.), exp(-h / 1.2), max(0., 1. - abs(h - 25.) / 15.)), sc = br * D.x + bm * D.y, ex = br * D.x + be * D.y + bo * D.z + 1e-9, s = vec3(0.);
    for (int k = 0; k < 2; k++){ vec3 g = k == 0 ? uSunD : uMoonD, I = k == 0 ? uSunI : uMoonI; float mu = dot(u, g), nu = dot(d, g); s += I * ((br * D.x * .0596831 * (1. + nu * nu) + bm * D.y * .0795775 * .3916 / pow(1.6084 - 1.56 * nu, 1.5)) * pic(tAirT, h, mu, vec2(${air.TW}., ${air.TH}.)) + sc * pic(tAirM, h, mu, vec2(${air.MW}., ${air.MH}.))); }
    vec3 a = exp(-ex * dt); S += s * (1. - a) / ex * V; V *= a; }
  o = vec4((S + vec3(.000080, .000122, .000205) * uNight * (1.75 - .95 * sqrt(d.y))) * ${LOUD}., 1.); }`);
  await BL.initClouds(); await BL.initStars(scene);
  skyU = Object.assign({}, U, { tMilk: { value: sky.milk }, uDiscs: { value: new THREE.Vector4() } });
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 c = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = c.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uSunD, uMoonD, uSunI, uMoonI; uniform sampler2D tMilk; uniform mat3 uStar; uniform float uNight, uT, uBow, uAurora; uniform vec4 uDiscs;` + GLSL.noise + GLSL.air() + GLSL.clouds + GLSL.cloudy + `
void main(){ vec3 d = normalize(vD); vec3 c = skyAt(vec3(d.x, max(d.y, .0), d.z)); float sd = dot(d, uSunD), up = smoothstep(-.02, .03, d.y);
  if (uNight > .01){ /* the Milky Way, looked up in its own coordinates: along it from its middle, and off its plane */ vec3 q = mat3(-.0548756, .4941094, -.8676661, -.8734371, -.4448296, -.1980764, -.4838350, .7469822, .4559838) * (d * uStar); float off = asin(clamp(q.z, -1., 1.)) / 1.1170107; if (abs(off) < .5){ vec3 m = textureLod(tMilk, vec2(atan(q.y, q.x) / 6.2831853, .5 - off), 0.).rgb; c += m * m * vec3(.0100, .0104, .0116) * uNight * exp(-.16 / (max(d.y, 0.) + .05)); } }
  /* the discs, and the glow of dust round the sun */
  float a = acos(clamp(sd, -1., 1.)); vec3 sc = uSunI * uDiscs.x; if (sd > .4) c += sc * (.0016 * exp(-a * 9.) + .006 * exp(-a * 38.) + .02 * exp(-a * 160.)) * up; float r = a / .0050; if (r < 1.) c += sc * 34. * pow(1. - r * r * .8, .42) * smoothstep(1., .93, r) * up;
  /* What a sun does to an eye, and to a camera: a white heart far wider than the disc, and round it a glow in the colour of its light. Without it the sun over noon was a dot half a degree wide that one could have
     taken for a hole in the sky (Damon, December 30, 2026: "dots in the sky (sun?) moon?"); their own pictures from the Badlands show how it has to be. It is measured in what the eye sees, not in light, so it is the same at every hour */
  float lo = smoothstep(.40, .06, uSunD.y); vec3 gl = uSunCol / max(dot(uSunCol, vec3(.2126, .7152, .0722)), 1e-6); gl = (mix(vec3(1.), gl, .30) * 14. * exp(-a * 52.) + mix(vec3(.80, .98, 1.22), gl, .75 * lo) * ((.42 + .28 * lo) * exp(-a * (14. - 4. * lo)) + (.012 + .075 * lo) * exp(-a * 3.))) * uDiscs.w * up / uExpo;
  { vec3 e = d - uMoonD * dot(d, uMoonD); float am = length(e) / .0062; if (am < 1.25 && dot(d, uMoonD) > 0.){ vec3 x = normalize(cross(vec3(0., 1., 0.), uMoonD)), y = cross(uMoonD, x); vec2 s = vec2(dot(e, x), dot(e, y)) / .0062; float z = sqrt(max(0., 1. - dot(s, s))); vec3 n = x * s.x + y * s.y - uMoonD * z; vec2 k = s * 2.3 + 11.; float sea = smoothstep(.42, .62, vnoise(k) * .6 + vnoise(k * 2.1) * .3 + vnoise(k * 5.) * .1) * smoothstep(1., .55, length(s - vec2(-.18, .12))); float lt = smoothstep(-.03, .25, dot(n, uSunD)) + .012; /* where it is dark one sees the sky before it, as by day in life: only its lit part is brighter. Until December 30, 2026 the dark part was darker than the sky, and near new moon that was a black dot at noon */ c = mix(c, c + vec3(1., .97, .90) * uDiscs.y * lt * (.95 - .42 * sea) * (.75 + .25 * z), smoothstep(1., .94, am) * up); }
    if (uDiscs.z > 0.) c += vec3(.8, .88, 1.) * uDiscs.z * exp(-acos(clamp(dot(d, uMoonD), -1., 1.)) * 14.) * up; }
  /* the northern lights: three curtains, each hung along a slow curve over the north, made of threads that point at the same spot high up */
  if (uAurora > .004 && d.y > 0.){ vec2 q = vec2(d.x, -d.z) - vec2(0., .10) * d.y; float az = atan(q.x, q.y), el = asin(clamp(d.y, 0., 1.)); vec3 E = vec3(0.); for (int i = 0; i < 3; i++){ float k = float(i), s = az * (1.7 + .5 * k) + k * 2.7 + uT * (.012 + .006 * k), fold = vnoise(vec2(s * 1.6, uT * .035 + k * 9.)) - .5, fold2 = vnoise(vec2(s * 5.3 + fold * 3., uT * .06 + k * 5.)) - .5, foot = .13 + .17 * k + fold * .34 + fold2 * .07 - .10 * az * az, h = (el - foot) / (.30 + .35 * vnoise(vec2(s * 2.3 + 4., uT * .05)) + .12 * k); if (h < -.05 || h > 3.) continue; float u = az * 26. + fold * 34. + fold2 * 9. + k * 11., ray = vnoise(vec2(u, uT * .30 + k)) * .62 + vnoise(vec2(u * 3.1, uT * .55)) * .38, b = smoothstep(-.05, .05, h) * exp(-h * 2.3) * (.25 + 1.5 * ray * ray) * smoothstep(.15, .62, vnoise(vec2(s * 1.1 + 7. * k, uT * .04)) + .12) * smoothstep(2.4, 1.0, abs(az)); E += b * mix(vec3(.10, 1., .42), vec3(.85, .12, .42), smoothstep(.15, 1.05, h)) * (1. - .22 * k); } c += E * uAurora * .0052 * smoothstep(.0, .10, d.y) + vec3(.10, .55, .28) * uAurora * .00014 * smoothstep(1.9, .2, abs(az)) * smoothstep(.0, .06, d.y) * exp(-d.y * 3.); }
  vec3 bow = vec3(0.); if (uBow > .01){ float a = acos(clamp(-sd, -1., 1.)) * 57.29578, x = (a - 40.5) / 2., y = (53.4 - a) / 3.2; vec3 s1 = max(vec3(0.), 1. - abs(x - vec3(.86, .52, .20)) * vec3(3.4, 3.2, 3.6)), s2 = max(vec3(0.), 1. - abs(y - vec3(.86, .52, .20)) * vec3(3.4, 3.2, 3.6)); bow = uSunCol * uBow * smoothstep(-.01, .10, d.y) * (s1 * .055 + s2 * .017 + .010 * smoothstep(40.5, 39., a)); }     /* it stands in the rain, and the cloud behind it */
  c = withClouds(c, d) + bow + gl; if (uMist > .001) c = mix(c, mistC(), 1. - exp(-uMist * 1.1 / max(d.y + .02, .02))); if (uFlash > 0.) c += uFlash * vec3(.30, .34, .48) * (.4 + .6 * vnoise(d.xz * 3. + uT)); gl_FragColor = vec4(out8(c), 1.); }` }));
  skyMesh.frustumCulled = false; skyMesh.renderOrder = 900; scene.add(skyMesh); BL.skyStep(0);
};

/* the stars themselves: 8,400 of them from the Yale Bright Star Catalog, each in its own place, brightness and tint */
BL.initStars = async scene => {
  const V = '?v=' + BL.stamp, b = await BL.get('data/stars.bin' + V, 'arrayBuffer'), n = b.byteLength / 8, d = new DataView(b), P = new Float32Array(n * 3), C = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const ra = d.getUint16(i * 8, true) / 65536 * 2 * Math.PI, de = d.getInt16(i * 8 + 2, true) / 32767 * Math.PI / 2, mg = d.getInt16(i * 8 + 4, true) / 1000, bv = d.getInt16(i * 8 + 6, true) / 1000; P[i * 3] = Math.cos(de) * Math.cos(ra); P[i * 3 + 1] = Math.cos(de) * Math.sin(ra); P[i * 3 + 2] = Math.sin(de); const t = clamp((bv + .3) / 1.9); C[i * 4] = mix(.62, 1.15, t); C[i * 4 + 1] = mix(.78, .86, t); C[i * 4 + 2] = mix(1.25, .5, t); C[i * 4 + 3] = mg; }
  const milk = URL.createObjectURL(await BL.get('data/milkyway.webp' + V, 'blob')); sky.milk = await new Promise((ok, no) => new THREE.TextureLoader().load(milk, t => { URL.revokeObjectURL(milk); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ok(t); }, undefined, no));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4));
  starPts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uPx: { value: 1 } }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `attribute vec4 aC; uniform mat3 uStar; uniform float uT, uNight, uPx, uExpo; varying vec3 vC;` + GLSL.clouds + `
void main(){ vec3 d = uStar * position; float m = aC.w, b = pow(10., -.4 * (m - 1.2)), h = max(d.y, 0.); float tw = 1. + (.10 + .5 * exp(-h * 5.)) * sin(uT * (5. + 4. * fract(m * 77.)) + m * 900.); b *= tw * exp(-.22 / (h + .06)) * uNight; b *= (uHeaps > .5 ? cloudAt(d).a : 1.) * step(.0, d.y);
  float s = 1.25 + 1.5 * clamp(pow(b, .45), 0., 2.2); gl_PointSize = s * uPx * 2.; vC = aC.rgb * min(b, 14.) / (s * s) * uExpo * .0125; vec4 c = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d, 1.); gl_Position = b < .0004 ? vec4(2., 2., 2., 1.) : c.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vC; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(pow(vC * exp(-r * 4.5) * 3., vec3(.4545)), 1.); }` }));
  starPts.frustumCulled = false; starPts.renderOrder = 910; scene.add(starPts); BL.starPts = starPts;
};

/* turn the clock by hand: hours may be any number, the day rolls over with it */
const turn = h => { while (h >= 24) { h -= 24; sky.doy = sky.doy % 365 + 1; } while (h < 0) { h += 24; sky.doy = (sky.doy + 363) % 365 + 1; } sky.hours = h; };
BL.setTime = h => { turn(h); sky.shownAt = BL.now; sky.rush = .5; };
BL.clock = () => { const h = Math.floor(sky.hours), m = Math.floor((sky.hours - h) * 60), d = new Date(Date.UTC(sky.year, 0, sky.doy)); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm') + '  ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };

/* the very last light is red as an ember, and nothing but red. An eye sees it milder than that, since the glow all round the sun comes with it */
const warmed = (t, g, b) => { t[1] = Math.max(t[1], t[0] * g); t[2] = Math.max(t[2], t[0] * b); return t; };
/* does the sun, or the moon, reach the place where you stand? A walk toward it over the land */
const sunSeen = () => { const s = U.uSun.value; if (s.y <= .001 || !W.ground) return true; let t = 6; for (let i = 0; i < 26; i++) { const x = eyeP.x + s.x * t, z = eyeP.z + s.z * t, y = eyeP.y + s.y * t; if (y > 420 || Math.abs(x) > W.hx || Math.abs(z) > W.hz) return true; if (W.ground(x, z, 2) > y + .5 + t * .004) return false; t *= 1.26; } return true; };
/* how deep one stands in the shade of trees, 0 to 1: the eye opens there too, and a wood is not a black hole. Until January 2, 2027 only the shadow of a hill counted */
const treeShade = () => { const s = U.uSun.value, l = Math.hypot(s.x, s.z); if (s.y <= .02 || l < .01 || !W.trees || !W.ground) return 0; const ux = s.x / l, uz = s.z / l, t = s.y / l, up = eyeP.y - W.ground(eyeP.x, eyeP.z, 1); let n = 0; for (let f = 0; f < 14 && n < 3; f += 1.6) if (W.eachTree(eyeP.x + ux * f, eyeP.z + uz * f, 1.7, (x, z, h) => h > up + f * t)) n++; return n / 3; };
/* directions the shade's light is gathered from */
const ROUND = []; for (let i = 0; i < 14; i++) { const y = .04 + .94 * (i + .5) / 14, a = i * 2.39996323, r = Math.sqrt(1 - y * y); ROUND.push({ d: new V3(r * Math.cos(a), y, r * Math.sin(a)), c: [0, 0, 0], at: -1 }); }
const SLATE = [.88, 1, 1.13], sunL = { d: sunDir, c: [0, 0, 0] }, moonL = { d: moonDir, c: [0, 0, 0] }, LUM = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722; let roundAt = 0;
BL.skyStep = dt => {
  /* the clock runs slower through the golden hours and faster through the dead of night */
  if (!sky.paused && dt > 0) { const e = sky.sunEl, k = e < -14 ? 1.7 : Math.abs(e) < 9 ? .5 : 1; turn(sky.hours + dt * sky.rate * k / 3600); }
  sky.rush = Math.max(0, sky.rush - dt); const tz = tzOf(sky.doy), s = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, 0, 1), jd = (Date.UTC(sky.year, 0, sky.doy) + (sky.hours - tz) * 36e5) / 864e5, ph = fract((jd - Date.UTC(2000, 0, 6, 18, 14) / 864e5) / 29.530588853);
  const m = heaven(sky.doy, sky.hours, W.lat, W.lon, tz, ph * 2 * Math.PI, Math.cos(ph * 2 * Math.PI)), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2;
  sky.sunEl = s.el; sky.sunAz = s.az; sky.moonEl = m.el; sky.phase = ph; dirOf(s, sunDir); dirOf(m, moonDir);
  /* strengths at the top of the air. The moon is drawn many times stronger than life, or a screen could not show its light */
  const I = 20 * sky.dim, mi = .0105 * Math.pow(lit, 1.6) * sstep(-3, 3, m.el); sunL.c = [I, I * .97, I * .93]; moonL.c = [mi * .80, mi * .90, mi * 1.12]; U.uSunD.value.copy(sunDir); U.uMoonD.value.copy(moonDir); U.uSunI.value.set(...sunL.c); U.uMoonI.value.set(...moonL.c);
  const night = U.uNight.value = 1 - sstep(-14, -4, s.el), tr = air.gold(air.eye, sunDir.y + .0025, [0, 0, 0]), up = sstep(-.9, .3, s.el), tm = air.gold(air.eye, moonDir.y, [0, 0, 0]);
  /* the storm, seen from the light: whether it stands between you and the sun (shade), between the sun and all you can see (wide), and how much of the sky over you it takes (gloom). Low sun comes in under it from the side long before it is gone */
  const from = up > 0 ? sunDir : moonDir, lx = clamp(from.x / Math.max(from.y, .05) * 1.15, -42, 42), shade = sky.shade = BL.lid(lx), wide = BL.lid(lx - 8) * shade * BL.lid(lx + 8), snowy = U.uSnow.value, low = mix(mix(.19, .075, sky.deep), .86, snowy); let gl = 0, gw = 0; for (const r of ROUND) { r.m = BL.lid(clamp(r.d.x / r.d.y * 1.2, -42, 42)); gl += r.m * r.d.y; gw += r.d.y; } const gloom = sky.gloom = gl / gw;
  warmed(tr, .43, .13); const sc = tmpC.set(sunL.c[0] * tr[0], sunL.c[1] * tr[1], sunL.c[2] * tr[2]).multiplyScalar(up * (1 - .96 * wide) / Math.PI);
  /* one light at a time: the sun while it is up, then the moon */
  if (up > 0) { U.uSun.value.copy(sunDir); U.uSunCol.value.copy(sc); sky.lightEl = s.el; } else { U.uSun.value.copy(moonDir); U.uSunCol.value.set(moonL.c[0] * tm[0], moonL.c[1] * tm[1], moonL.c[2] * tm[2]).multiplyScalar(sstep(0, 5, m.el) * (1 - .97 * wide) / Math.PI); sky.lightEl = m.el; } sky.byMoon = up <= 0;
  /* the shade's light: a few of the directions are looked at anew each frame, all of them when time jumps */
  const all = dt <= 0 || sky.rush > 0, n = !all ? 2 : SOLO && dt > 0 ? 5 : ROUND.length; for (let k = 0; k < n; k++) { const r = ROUND[roundAt = (roundAt + 1) % ROUND.length]; air.look(r.d, [sunL, moonL], r.c); }
  { const A = U.uAmb.value, w = 2 * Math.PI / ROUND.length / Math.PI, cv = 1 - .35 * sky.cloud; for (const v of A) v.set(0, 0, 0); let sk = [0, 0, 0]; const grey = .22 + .26 * sstep(6, 26, s.el); for (const r of ROUND) { const g = LUM(r.c), c = r.c.map((v, i) => mix(v, g * 1.02, Math.min(.82, grey + .6 * r.m)) * (1 + .25 * sky.cloud) * mix(1, low * SLATE[i], r.m)); for (let i = 0; i < 3; i++) { const q = 'xyz'[i]; A[0][q] += c[i] * w * .25; A[1][q] += c[i] * w * .5 * r.d.x; A[2][q] += c[i] * w * .5 * r.d.y; A[3][q] += c[i] * w * .5 * r.d.z; sk[i] += c[i] * w * r.d.y; } }
    const fl = [.00062 * night, .00080 * night, .00118 * night], L = U.uSunCol.value, sy = Math.max(U.uSun.value.y, 0), al = [.30, .255, .19].map((v, i) => mix(v, [.66, .69, .73][i], U.uSnow.value * .85)); for (let i = 0; i < 3; i++) { const q = 'xyz'[i]; const no = U.uAurora ? U.uAurora.value * [.00005, .00024, .00013][i] : 0; A[0][q] += fl[i] + no; A[2][q] += fl[i] * .5 + no * .6; A[3][q] -= no * .5; const g = al[i] * (L[q] * sy * .85 + sk[i]); A[0][q] += g * .5; A[2][q] -= g * .5; A[0][q] *= 1 + .30 * U.uSnow.value; A[0][q] += L[q] * (sy + .12) * .075 * U.uSnow.value * sky.lit; }
    /* lit clouds and lit walls throw light into the shade as well, most of all while the sun is low. It has the colour of the clay it comes from: until December 27, 2026 it was as blue as the sky,
       and white clay in the shade of a slope looked like water that hangs on a hill */
    { const f = (BL.fill === undefined ? .55 : BL.fill) * (.35 + .65 * sstep(36, 14, s.el)) * sstep(-7, 1, s.el) * (1 - .8 * gloom), w = al.map((v, i) => v * L['xyz'[i]]), g = LUM(w), t = sky.byMoon || g < 1e-6 ? 0 : .30 + .60 * sstep(4, 24, s.el), tint = w.map(v => mix(1, v / Math.max(g, 1e-6), t)); for (const v of A) { const b = LUM([v.x, v.y, v.z]) * f; v.x += b * tint[0]; v.y += b * tint[1]; v.z += b * tint[2]; } } sky.skyE = LUM(sk); }
  /* the eye opens as the light goes: wide at night, narrow at noon, and never quite all the way */
  /* and it follows what it sees: a bright sky before you makes the land dark, and in the shadow of a hill it opens again */
  if (dt <= 0 || BL.frameN % 9 === 0) sky.litTo = sunSeen() ? 1 - .7 * treeShade() : 0; sky.lit = dt <= 0 ? sky.litTo : sky.lit + (sky.litTo - sky.lit) * (1 - Math.exp(-dt * 1.1));
  { let hs = 0, hw = 0; const f = BL.view ? BL.view.f : null; for (const r of ROUND) { const c = f ? Math.max(0, r.d.x * f.x + r.d.y * f.y + r.d.z * f.z) : 1, w = .06 + c * c; hs += w * LUM(r.c) * mix(1, low, r.m); hw += w; } hs /= hw;
    const L = U.uSunCol.value, y = .32 * (LUM([L.x, L.y, L.z]) * (1 - .97 * shade) * Math.max(U.uSun.value.y, .30) * mix(.20, 1, sky.lit) + sky.skyE * mix(.78, 1, sky.lit)) + .22 * hs * mix(.62, 1, sky.lit) + .00055, want = (1 - .36 * snowy * (1 - .55 * gloom)) * .40 / Math.pow(y, .86) * mix(1, .62, sstep(-3, -12, s.el)) * mix(1, mix(mix(.46, .115, sky.deep), .64, snowy), gloom * (1 - .62 * (1 - sstep(-7, 5, s.el)))) * (1 + .20 * sky.glow); sky.expo = dt <= 0 || !sky.expo ? want : sky.expo * Math.pow(want / sky.expo, 1 - Math.exp(-dt * (sky.rush > 0 ? 9 : mix(2.5, .55, sky.deck)))); U.uExpo.value = sky.expo; }
  if (skyU) { skyU.uDiscs.value.set(1 - .985 * shade, .16 * (.35 + .65 * lit) * (1 - .985 * shade) / Math.max(.02, U.uExpo.value * .022), .0022 * lit * (1 - shade) * sstep(-3, 6, m.el) * night, (1 - .985 * shade) * sstep(-.9, .6, s.el) * mix(.42, 1, sstep(0, 9, s.el))); }
  sky.flash = Math.max(0, sky.flash - dt * 5 * (sky.flash > .3 ? 1.6 : 1)); U.uFlash.value = sky.flash * sky.flash * .5 / Math.max(.05, U.uExpo.value);
  /* the turning of the stars: true sidereal time for this place */
  { const D = jd + 2440587.5 - 2451545, L = ((18.697374558 + 24.06570982441908 * D) % 24) / 24 * 2 * Math.PI + W.lon * DEG, sl = Math.sin(L), cl = Math.cos(L), sp = Math.sin(W.lat * DEG), cp = Math.cos(W.lat * DEG); U.uStar.value.set(-sl, cl, 0, cp * cl, cp * sl, sp, sp * cl, sp * sl, -cp); }
  U.uT.value = BL.now; if (starPts) { starPts.visible = night > .02; starPts.material.uniforms.uPx.value = BL.xr ? 1.15 : BL.renderer.getPixelRatio() * .9; }
};
/* for tests: how bright the sky is in the directions looked at */
BL.skyRound = () => ROUND.map(r => LUM(r.c));
/* the sky's own picture, drawn anew each frame */
BL.skyPress = () => press.run(viewP, sky.viewTo, null);
