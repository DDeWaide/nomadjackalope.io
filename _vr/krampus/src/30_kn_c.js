
/* ---------- Part C: the sky in the lid ----------
   A window into a deep winter night: stars, a moon low over two mountain ridges, thin cloud, and the dawn that ends the hunt.
   The direction is taken from each eye, so the mountains are as far away as mountains are. */
const VkSky = { mat: null, peaks: { value: null }, haze: new T.Color(), foot: { value: new T.Color(.05, .085, .19) }, all: { value: 0 } }; /* all: 1 when one stands under the sky and may turn round */
VkSky.make = () => {
  const m = VkSky.mat = new T.ShaderMaterial({ defines: VR.spareOn && VR.spareOn() ? { VK_LEAN: 1 } : {}, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uDawn: Post.fin.uniforms.uDawn, uFoot: VkSky.foot, uPeaks: VkSky.peaks, uUp: { value: .43 }, uIn: VkSky.all, uNight: VkN.u.uNight },
    vertexShader: 'uniform float uUp, uIn; attribute vec3 aOpen; varying highp vec3 vD; varying vec3 vS; void main(){ vS = aOpen; vec4 w = modelMatrix * vec4(position, 1.); vD = (w.xyz - cameraPosition) / length(modelMatrix[0].xyz); vD.y += uUp * (1. - uIn); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
varying highp vec3 vD; varying vec3 vS; uniform sampler2D uNoise; uniform highp sampler2D uPeaks; uniform float uTime, uDawn, uIn; uniform vec3 uFoot; uniform vec4 uNight;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 stars(vec2 q, float cell, float seed, float px) { vec2 c = floor(q * cell), f = fract(q * cell) - .5; vec3 s = vec3(0.); float r = h1(c + seed);
#ifdef VK_LEAN
  if (r < .55) return s; /* half of the cells hold a star that nobody sees */
#endif
  vec2 o = (vec2(h1(c + seed + 7.7), h1(c + seed + 3.1)) - .5) * .7; float b = pow(r, 14.) * 1.6 + step(.86, r) * .22, d = length(f - o) / cell, w = max(.0008 + b * .0006, px * .8), t = .82;
#ifdef VK_LEAN
  if (d > 3. * w) return s;
#endif
  t += .18 * sin(uTime * (1.3 + 3. * h1(c + 9.)) + r * 90.); float a = exp(-d * d / (w * w)) * b * t * min(1., .0016 / w + .25); return a * mix(vec3(1., .82, .62), vec3(.72, .84, 1.), h1(c + seed + 1.3)); }
void main(){
  vec3 d = normalize(vD); float e = d.y, a = atan(d.x, -d.z); vec2 q = d.xy / max(-d.z, .15); float px = max(fwidth(q.x), fwidth(q.y));
  /* under the open sky the stars lie on the six sides of a cube, each side as it is in front */
  if (uIn > .5) { vec3 b = abs(d), w = fwidth(d); float m = max(b.x, max(b.y, b.z)); px = max(w.x, max(w.y, w.z)) / m; q = b.z >= m ? vec2(d.z < 0. ? d.x : -d.x, d.y) / m + (d.z < 0. ? 0. : 7.3) : b.x >= m ? vec2(d.x > 0. ? d.z : -d.z, d.y) / m + (d.x > 0. ? 17.1 : 31.7) : d.xz / m + 43.9; }
  vec3 zen = mix(vec3(.0028, .0062, .022), vec3(.035, .062, .16), uDawn), mid_ = mix(vec3(.0095, .021, .066), vec3(.17, .15, .25), uDawn), hor = mix(vec3(.034, .062, .152), vec3(.62, .30, .19), uDawn * uDawn);
  float nk = uNight.x; zen *= mix(1., .24, nk); mid_ *= mix(1., .20, nk); hor *= mix(vec3(1.), vec3(.13, .165, .22), nk); float t = clamp(e * 1.45, 0., 1.); vec3 c = mix(mix(hor, mid_, smoothstep(0., .34, t)), zen, smoothstep(.22, 1., t)); c += vec3(1., .36, .12) * exp(-max(e, 0.) * 9.) * exp(-(a - .28) * (a - .28) * 2.89) * uDawn * .85;
  /* the range across the valley, its fir ridges and a hamlet with its lamps lit: a picture of a real height field, one spot for each pixel of the headset */
  float ua = a * .44762465 + .5; if (uIn > .5) ua = a > 1.11701 ? 1. - (a - 1.11701) * .49395 : a < -1.11701 ? .5 - abs((-1.11701 - a) * .49395 - .5) : ua; /* the same range goes on round him */
  vec4 pk = texture2D(uPeaks, vec2(ua, (atan(e, length(d.xz)) * 57.29578 + 4.) / 24.)); vec3 pl = pow(pk.rgb * .625, vec3(2.2)); float lu = dot(pl, vec3(.3, .59, .11)); pl = mix(pl, vec3(lu) * vec3(6.2, 3.9, 3.3) + vec3(.045, .030, .036), uDawn); pl *= mix(1., .19, nk); pl = mix(pl, hor * .9, .34 * smoothstep(.15, .0, e)); float kp = pk.a * smoothstep(.36, .33, e);
#ifdef VK_LEAN
  if (kp < .998) /* no stars, moon or clouds behind a mountain */
#endif
  {
  /* the moon */
  vec3 M = normalize(vec3(-.245, .43, -.92)); vec3 mx = normalize(cross(vec3(0., 1., 0.), M)), my = cross(M, mx); vec2 mq = vec2(dot(d, mx), dot(d, my)) / .046; float mr = length(mq), md = max(dot(d, M), 0.), dim = (1. - uDawn * .6) * mix(1., .55, nk);
  vec2 cu = uIn > .5 ? d.xz / (max(e, 0.) + .24) * .15 + vec2(uTime * .0011, 0.) : vec2(q.x * .11 + uTime * .0011, q.y * .34); float cl = texture2D(uNoise, cu).g * .62 + texture2D(uNoise, cu * 2.7 + .4).b * .38; cl = smoothstep(.47, .74, cl) * smoothstep(.05, .3, e);
  float st_ = (1. - cl * .8) * smoothstep(.02, .22, e) * (1. - uDawn * .92) * smoothstep(1., 1.5, mr); if (st_ > .01) c += (stars(q, 13., 0., px) * 1.5 + stars(q + .37, 29., 40., px) + stars(q + 1.7, 61., 90., px) * .8) * st_;
  vec2 bq = uIn > .5 ? vec2(d.x * .4 + d.y * .55, d.y * .3 - d.x * .18 + d.z * .45) : vec2(q.x * .35 + q.y * .5, q.y * .3 - q.x * .16); float band = texture2D(uNoise, bq * .6).g, bx = uIn > .5 ? dot(d, vec3(.55, -1., -.72)) * 1.15 : q.x * .55 - q.y + .72; c += vec3(.016, .02, .038) * smoothstep(.42, .8, band) * exp(-bx * bx * 5.76) * (1. - uDawn);
  c += (vec3(.17, .235, .42) * pow(md, 120.) + vec3(.030, .048, .105) * pow(md, 9.)) * dim; float aa = px / .046 * 1.2, disc = 1. - smoothstep(1. - aa, 1. + aa, mr);
  if (disc > 0.) { float z = sqrt(max(1. - mr * mr, 0.)); vec2 mu = mq * (.55 + .12 * (1. - z)); float sea = texture2D(uNoise, mu * .33 + .21).g * .7 + texture2D(uNoise, mu * .9 + .6).b * .3; vec3 mc = mix(vec3(1.02, 1., .92), vec3(.60, .64, .70), smoothstep(.44, .6, sea) * .8) * (.62 + .38 * z); c = mix(c, mc * mix(1.25, .75, uDawn), disc); }
  c = mix(c, mix(vec3(.055, .078, .14) + vec3(.34, .40, .52) * pow(md, 14.) * dim, vec3(.75, .36, .24), uDawn * exp(-max(e, 0.) * 3.)) * mix(1., .26, nk), cl * mix(.55, .85, nk));
  }
  c = mix(c, pl, kp);
  c = mix(c, uFoot, 1. - smoothstep(-.01, .15, vS.y)); gl_FragColor = vec4(c, 1.); }` });
  m.name = 'sky'; m.userData.vr = { cut: false }; return m;
};
/* the foot of the sky, which is also the haze the back of the village melts into */
VkSky.step = () => { const d = Post.fin.uniforms.uDawn.value, f = VkSky.foot.value; f.setRGB(mix(.034, .42, d * d), mix(.060, .235, d * d), mix(.145, .20, d * d)); VR.u && VR.u.vrHaze.value.set(f.r, f.g, f.b, .44); };
