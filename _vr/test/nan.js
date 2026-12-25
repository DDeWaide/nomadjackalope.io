/* A tripwire in every shader. Where a sum may come out as "not a number" (a root or a power of something below nought, the direction of
   nothing, an arc of more than one) a PC's card often hides it, and a headset's chip paints the point black. Here such a point turns
   magenta and green by turns, like a chessboard, or cyan if it happened to a corner of the shape. Load it before a game is packed:
     look.py OUT.png "$(cat _vr/test/nan.js _vr/test/photo.js my.js)" 1000 900 'q=mid&hold=1&room=0'
   To watch the doors as well, whose shaders are made before any script can run: EARLY=_vr/test/nan.js look.py ...
   NAN.count(): how many points of the picture are marked, and by which shader (its number is the green in the magenta; NAN.src[number] is its text). NAN.off = 1 before packing leaves everything as it is. */
window.NAN = { n: 0, off: 0, skipped: [], fail: [], src: [] };
window.NAN.watch = gl => { const src0 = gl.shaderSource.bind(gl), V = ['float', 'vec2', 'vec3', 'vec4'];
  const bad = { float: 'a', vec2: 'min(a.x, a.y)', vec3: 'min(a.x, min(a.y, a.z))', vec4: 'min(min(a.x, a.y), min(a.z, a.w))' };
  const kit = `
bool vkBad_ = false;
${V.map(t => `${t} vkPw_(${t} a, ${t} b){ ${t} z_ = a; if (${bad[t]} < 0.) vkBad_ = true; return pow(max(a, ${t}(0.)), b); } ${t} vkSq_(${t} a){ if (${bad[t]} < 0.) vkBad_ = true; return sqrt(max(a, ${t}(0.))); } ${t} vkIs_(${t} a){ if (${bad[t]} <= 0.) vkBad_ = true; return inversesqrt(max(a, ${t}(1e-20))); } ${t} vkLg_(${t} a){ if (${bad[t]} <= 0.) vkBad_ = true; return log(max(a, ${t}(1e-20))); } ${t} vkL2_(${t} a){ if (${bad[t]} <= 0.) vkBad_ = true; return log2(max(a, ${t}(1e-20))); } ${t} vkNm_(${t} a){ if (dot(a, a) < 1e-24) { vkBad_ = true; return ${t}(1.); } return normalize(a); } ${t} vkAc_(${t} a){ ${t} q = abs(a); if (-(${bad[t].replace(/\ba\b/g, '(-q)')}) > 1.) vkBad_ = true; return acos(clamp(a, ${t}(-1.), ${t}(1.))); } ${t} vkAs_(${t} a){ ${t} q = abs(a); if (-(${bad[t].replace(/\ba\b/g, '(-q)')}) > 1.) vkBad_ = true; return asin(clamp(a, ${t}(-1.), ${t}(1.))); }`).join('\n')}
#define pow vkPw_
#define sqrt vkSq_
#define inversesqrt vkIs_
#define log vkLg_
#define log2 vkL2_
#define normalize vkNm_
#define acos vkAc_
#define asin vkAs_
`;
  gl.shaderSource = (s, t) => {
    if (NAN.off || !/#version 300 es/.test(t)) return src0(s, t); const frag = gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER, at = t.indexOf('precision highp int;'); if (at < 0 || (frag && !/pc_fragColor/.test(t))) { NAN.skipped.push(t.length); return src0(s, t); }
    const i = at + 20, ms = [...t.matchAll(/void\s+main\s*\(\s*(void)?\s*\)/g)]; if (!ms.length) { NAN.skipped.push(-1); return src0(s, t); } const m = ms[ms.length - 1];
    let u = t.slice(0, i) + kit + (frag ? 'flat in float vkBv_;\n' : 'flat out float vkBv_;\n') + t.slice(i, m.index) + 'void vkAudit_()' + t.slice(m.index + m[0].length);
    u += frag ? '\nvoid main(){ vkAudit_(); vec4 q_ = pc_fragColor; if (vkBv_ > .5) pc_fragColor = vec4(0., 1., 1., 1.); if (vkBad_ || isnan(q_.x) || isnan(q_.y) || isnan(q_.z) || isnan(q_.w) || isinf(q_.x) || isinf(q_.y) || isinf(q_.z)) pc_fragColor = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1. ? vec4(1., ' + (NAN.src.push(t) - 1).toFixed(1) + ' / 255., 1., 1.) : vec4(0., 1., 0., 1.); }' : '\nvoid main(){ vkAudit_(); vec4 p_ = gl_Position; vkBv_ = vkBad_ || isnan(p_.x) || isnan(p_.y) || isnan(p_.z) || isnan(p_.w) ? 1. : 0.; }'; NAN.n++; src0(s, u); };
  const link0 = gl.linkProgram.bind(gl); gl.linkProgram = p => { link0(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) for (const s of gl.getAttachedShaders(p)) { const l = gl.getShaderInfoLog(s); if (l) NAN.fail.push(l.slice(0, 300)); } };
  NAN.count = () => { const c = document.getElementById('c'), k = document.createElement('canvas'), x = k.getContext('2d'); k.width = c.width; k.height = c.height; x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, k.width, k.height).data, H = {}; let m = 0, y = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 251 && d[i + 1] < 200 && d[i + 2] > 251 && d[i + 5] > 251 && d[i + 4] < 130 && d[i + 6] < 130) { m++; H[d[i + 1]] = (H[d[i + 1]] || 0) + 1; } else if (d[i] < 20 && d[i + 1] > 250 && d[i + 2] > 250) y++; } return { bad: m, corners: y, who: Object.entries(H).filter(e => e[1] > 3).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g, n]) => g + ':' + n + ' ' + NAN.name(+g)).join(' | ') }; };
  NAN.name = i => { const t = NAN.src[i] || '', m = t.match(/#define SHADER_NAME (\S+)/), u = t.slice(t.lastIndexOf('#define opaque') > 0 ? t.lastIndexOf('#define opaque') : 0); return (m ? m[1] : '') + ' [' + t.slice(-160, -60).replace(/\s+/g, ' ') + ']'; };
};
if (window.VR && VR.gl) NAN.watch(VR.gl); else { const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const c = g0.call(this, k, ...a); if (c && k === 'webgl2' && !NAN.gl) { NAN.gl = c; NAN.watch(c); } return c; }; }
