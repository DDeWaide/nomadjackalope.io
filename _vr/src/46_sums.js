/* ---------- Sums without an answer ----------
   pow() of something below nought has no answer by the rules of the shading language, not even "to the power of two". A PC's compiler makes
   a plain multiplication of that and nobody notices. The headset's own chip answers "not a number", and such a point is painted black,
   whatever lies behind it: a black disc four metres wide over every chimney that still waited, and half the sky over the village. Seen on
   the first morning a Quest 3 ran this page without a PC ("the snow has big black dots on it").
   So on a headset of its own pow() leaves the sign away in every shader, whoever wrote it: a square stays right, and a hair below nought,
   where rounding made one minus one a little less than nothing, stays nothing. normalize() of nothing, a root below nought and an arc of
   more than one get an answer in the same way. test/nan.js paints every such point magenta. */
{ const T = ['float', 'vec2', 'vec3', 'vec4'], KIT = '\n' + T.map(t => `${t} vrPow(${t} a, ${t} b) { return pow(abs(a), b); } ${t} vrRoot(${t} a) { return sqrt(max(a, ${t}(0.))); } ${t} vrArc(${t} a) { return acos(clamp(a, ${t}(-1.), ${t}(1.))); } ${t} vrArs(${t} a) { return asin(clamp(a, ${t}(-1.), ${t}(1.))); } ${t === 'float' ? '' : `${t} vrUnit(${t} a) { return a * inversesqrt(max(dot(a, a), 1e-30)); }`}`).join('\n') + '\nfloat vrUnit(float a) { return sign(a); }\n#define pow vrPow\n#define sqrt vrRoot\n#define acos vrArc\n#define asin vrArs\n#define normalize vrUnit\n', AT = 'precision highp int;';
  VR.sums = t => { const i = t.indexOf(AT); return i < 0 || t.includes('vkBad_') || !/\b(pow|sqrt|acos|asin|normalize)\s*\(/.test(t) ? t : t.slice(0, i + AT.length) + KIT + t.slice(i + AT.length); };
  const f0 = VR.init; VR.init = c => { f0(c); if (!VR.light() || VR.q.get('sums') === '0') return; const gl = VR.gl, src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, VR.sums(t)); };
}
