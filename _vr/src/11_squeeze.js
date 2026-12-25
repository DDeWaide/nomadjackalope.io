/* ---------- Pictures packed for the graphics chip ----------
   A picture is small on its way here and four bytes a pixel once it lies in the graphics memory. The headset's chip can also
   read a packed form, ASTC, a quarter that size: less memory, and less to fetch for every pixel of every frame. The page packs
   its large painted pictures itself, on the chip, right after each has arrived, so nothing more has to be downloaded.
   A PC has the same idea under another name, BC7. A small test picture is packed, unpacked and compared first; if that does not
   come out right, everything stays as it was. ?pack=0 turns it off.
   One line of colours per block of 4 by 4 pixels: its two ends, and for each pixel how far along the line it lies. */
VR.packInfo = { form: '', n: 0, from: 0, to: 0, ms: 0 };
VR.squeeze = (() => {
  let P = null, tried = false, fb = null, rt = null, vao = null, side = 0, whole = null;
  /* writes v (n bits) at bit `at` of the four words. The places are known here, so the shader needs no moving index */
  const put = (v, at, n) => { const w = at >> 5, s = at & 31, c = 'xyzw'; return `o.${c[w]} |= (${v}) << ${s}u;` + (s + n > 32 ? ` o.${c[w + 1]} |= (${v}) >> ${32 - s}u;` : ''); };
  const FORMS = {
    /* one part, colours from end to end in 8 bits (mode 8), a 4 by 4 grid of 3-bit steps written backwards from the top */
    astc: { levels: 7, ends: 'vec3 fit(vec3 e){ return floor(clamp(e, 0., 255.) + .5); }', at: 'float at_(int q){ return float(q * 9 + (q > 3 ? 1 : 0)) / 64.; }',
      bits: `bool sw = u1.r + u1.g + u1.b < u0.r + u0.g + u0.b; uvec3 s_ = sw ? u1 : u0, e_ = sw ? u0 : u1; ${put('83u', 0, 11)} ${put('8u', 13, 4)} ${['s_.r', 'e_.r', 's_.g', 'e_.g', 's_.b', 'e_.b'].map((v, i) => put(v, 17 + 8 * i, 8)).join(' ')}
        ${[...Array(16)].map((_, i) => `{ uint w = uint(sw ? 7 - q[${i}] : q[${i}]); w = (w >> 2u) | (w & 2u) | ((w & 1u) << 2u); ${put('w', 125 - 3 * i, 3)} }`).join('\n')}` },
    /* mode 6: ends in 7 bits and a shared last bit, which is one because the picture has no holes; 4-bit steps, the first without its top bit */
    bc7: { levels: 15, ends: 'vec3 fit(vec3 e){ return floor(clamp((e - 1.) * .5, 0., 127.) + .5) * 2. + 1.; }', at: 'const int W_[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64); float at_(int q){ return float(W_[q]) / 64.; }',
      bits: `bool sw = q[0] > 7; uvec3 s_ = (sw ? u1 : u0) >> 1u, e_ = (sw ? u0 : u1) >> 1u; ${put('64u', 0, 7)} ${['s_.r', 'e_.r', 's_.g', 'e_.g', 's_.b', 'e_.b', '127u', '127u'].map((v, i) => put(v, 7 + 7 * i, 7)).join(' ')} ${put('3u', 63, 2)}
        ${[...Array(16)].map((_, i) => `{ uint w = uint(sw ? 15 - q[${i}] : q[${i}]); ${i ? put('w', 64 + 4 * i, 4) : put('w', 65, 3)} }`).join('\n')}` } };
  const FS = F => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform sampler2D t; uniform int lod; uniform ivec2 size; uniform bool srgb; layout(location = 0) out uvec4 o;
vec3 c[16]; int q[16];
${F.ends}
${F.at}
float walk(vec3 a, vec3 b){ vec3 d = b - a; float k = float(${F.levels}) / max(dot(d, d), 1e-3), e = 0.; for (int i = 0; i < 16; i++) { q[i] = int(clamp(dot(c[i] - a, d) * k + .5, 0., ${F.levels}.)); vec3 r = c[i] - mix(a, b, at_(q[i])); e += dot(r, r); } return e; }
void main(){
  ivec2 p0 = ivec2(gl_FragCoord.xy) * 4; vec3 m = vec3(0.);
  for (int i = 0; i < 16; i++) { vec3 v = texelFetch(t, min(p0 + ivec2(i & 3, i >> 2), size - 1), lod).rgb; if (srgb) v = mix(v * 12.92, 1.055 * pow(max(v, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), v)); c[i] = v * 255.; m += c[i]; }
  m /= 16.; vec3 xx = vec3(0.), xy = vec3(0.); for (int i = 0; i < 16; i++) { vec3 d = c[i] - m; xx += d * d; xy += d.xyz * d.yzx; }
  mat3 C = mat3(xx.x, xy.x, xy.z, xy.x, xx.y, xy.y, xy.z, xy.y, xx.z); vec3 v = xx.x > xx.y ? (xx.x > xx.z ? C[0] : C[2]) : (xx.y > xx.z ? C[1] : C[2]);
  for (int k = 0; k < 4; k++) { v = C * v; v /= max(max(abs(v.x), max(abs(v.y), abs(v.z))), 1e-6); } v = dot(v, v) < 1e-6 ? vec3(.577) : normalize(v);
  float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float s = dot(c[i] - m, v); lo = min(lo, s); hi = max(hi, s); }
  vec3 a = fit(m + v * lo), b = fit(m + v * hi); float e = walk(a, b);
  /* the ends that suit these steps best; kept only if the block really gets better */
  float aa = 0., bb = 0., ab = 0.; vec3 ac = vec3(0.), bc = vec3(0.); for (int i = 0; i < 16; i++) { float w = at_(q[i]), u = 1. - w; aa += u * u; bb += w * w; ab += u * w; ac += u * c[i]; bc += w * c[i]; }
  float det = aa * bb - ab * ab; if (det > 1e-3) { vec3 a2 = fit((ac * bb - bc * ab) / det), b2 = fit((bc * aa - ac * ab) / det); if (walk(a2, b2) < e) { a = a2; b = b2; } else walk(a, b); }
  uvec3 u0 = uvec3(a), u1 = uvec3(b); o = uvec4(0u);
  ${F.bits}
}`;
  const make = (gl, F) => { const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1., 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS(F))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('packing: ' + gl.getShaderInfoLog(gl.getAttachedShaders(p)[1])); const u = n => gl.getUniformLocation(p, n); return { p, t: u('t'), lod: u('lod'), size: u('size'), srgb: u('srgb') }; };
  /* the packed blocks of one size of a GL picture */
  const target = (gl, w, h) => { const need = Math.max(Math.ceil(w / 4), Math.ceil(h / 4), 64); if (need > side) { side = need; if (rt) gl.deleteTexture(rt); rt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, side, side); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } fb = fb || gl.createFramebuffer(); vao = vao || gl.createVertexArray(); const fresh = whole !== rt; whole = rt; gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0); if (fresh && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('packing: no target'); for (const c of [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST, gl.DITHER]) gl.disable(c); gl.colorMask(true, true, true, true); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.activeTexture(gl.TEXTURE0); };
  const blocks = (gl, prog, src, w, h, l, srgb, buf) => { gl.useProgram(prog.p); gl.uniform1i(prog.t, 0); gl.uniform1i(prog.srgb, srgb ? 1 : 0); gl.uniform1i(prog.lod, l); gl.uniform2i(prog.size, w, h); gl.bindTexture(gl.TEXTURE_2D, src); const x = Math.ceil(w / 4), y = Math.ceil(h / 4); gl.viewport(0, 0, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, x, y, gl.RGBA_INTEGER, gl.UNSIGNED_INT, buf); return x * y * 16; };
  /* the same without the way through the page: the blocks go into a buffer on the chip and from there into the packed picture, and nobody waits */
  const packIn = (gl, src, w, h, levels, srgb) => {
    target(gl, w, h); const dst = gl.createTexture(), fmt = srgb ? P.srgb : P.rgb, pb = gl.createBuffer(), one = (l, d) => Math.ceil(Math.max(1, d >> l) / 4); let all = 0, at = 0; for (let l = 0; l < levels; l++) all += one(l, w) * one(l, h) * 16; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dst); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, all, gl.STREAM_COPY);
    for (let l = 0; l < levels; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); const n = blocks(gl, P.prog, src, lw, lh, l, srgb, at); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, pb); gl.bindTexture(gl.TEXTURE_2D, dst); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, fmt, n, at); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); at += n; }
    gl.deleteBuffer(pb); gl.enable(gl.DITHER); return dst;
  };
  /* packs every size of a GL picture into a new one and gives that back */
  const pack = (gl, src, w, h, levels, srgb) => {
    target(gl, w, h); const dst = gl.createTexture(), fmt = srgb ? P.srgb : P.rgb, buf = new Uint32Array(Math.ceil(w / 4) * Math.ceil(h / 4) * 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dst); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
    for (let l = 0; l < levels; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), n = blocks(gl, P.prog, src, lw, lh, l, srgb, buf); gl.bindTexture(gl.TEXTURE_2D, dst); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, fmt, new Uint8Array(buf.buffer, 0, n)); }
    gl.enable(gl.DITHER); return dst;
  };
  /* the smallest size of a picture is its average: a picture with holes is less than solid there, and stays as it is */
  const hollow = (gl, src, l) => { const px = new Uint8Array(4); target(gl, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, l); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (ok) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return !ok || px[3] < 255; };
  const start = gl => {
    tried = true; if (VR.q.get('pack') === '0') return; const A = gl.getExtension('WEBGL_compressed_texture_astc'), B = !A && gl.getExtension('EXT_texture_compression_bptc'); if (!A && !B) return;
    const kind = A ? 'astc' : 'bc7'; P = { kind, rgb: A ? 0x93B0 : 0x8E8C, srgb: A ? 0x93D0 : 0x8E8D }; while (gl.getError()) { }
    try {
      P.prog = make(gl, FORMS[kind]); const n = 32, px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, k = (x >> 3) + (y >> 3) * 4; px[i] = k % 3 === 0 ? x * 8 : 40 + (x & 3) * 30; px[i + 1] = k % 3 === 1 ? 255 - y * 8 : 200 - (x & 3) * 20 - (y & 3) * 6; px[i + 2] = k % 2 ? 90 + y * 4 : 30; px[i + 3] = 255; }
      const s = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const d = pack(gl, s, n, n, 1, false), sh = (k, x) => { const z = gl.createShader(k); gl.shaderSource(z, x); gl.compileShader(z); return z; }, p = gl.createProgram(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1., 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D t; out vec4 o; void main(){ o = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }')); gl.linkProgram(p); gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 't'), 0);
      const back = gl.createTexture(), f2 = gl.createFramebuffer(), got = new Uint8Array(n * n * 4); gl.bindTexture(gl.TEXTURE_2D, back); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, back, 0); gl.viewport(0, 0, n, n); const read = d => { gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.viewport(0, 0, n, n); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, got); let sum = 0, worst = 0; for (let i = 0; i < got.length; i++) { const e = Math.abs(got[i] - px[i]); sum += e; worst = Math.max(worst, e); } return [sum / got.length, worst, gl.getError()]; };
      const [mean, worst, err] = read(d); VR.packInfo.test = [+mean.toFixed(2), worst, err];
      /* a headset on its own: does the way that stays on the chip give the same? */
      if (VR.light() && !err && VR.q.get('pack') !== 'old') { try { const d2 = packIn(gl, s, n, n, 1, false), [m2, w2, e2] = read(d2); gl.deleteTexture(d2); P.inside = !e2 && m2 <= mean + .01 && w2 <= worst; VR.packInfo.inside = P.inside; } catch (e) { P.inside = false; } while (gl.getError()) { } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f2); for (const x of [s, d, back]) gl.deleteTexture(x); gl.deleteProgram(p); if (err || mean > 6 || worst > 48) { P = null; return; } VR.packInfo.form = kind;
    } catch (e) { console.warn(e.message || e); P = null; }
  };
  /* t: a texture that is already in the graphics memory and never changes again. True when it was packed */
  const squeeze = t => {
    const r = VR.renderer, gl = VR.gl, pr = r.properties.get(t), src = pr && pr.__webglTexture, im = t.image || {}, w = im.width | 0, h = im.height | 0; if (!src || pr.vrPacked || w * h < 65536 || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || t.isCanvasTexture || t.isDataTexture) return false;
    if (!tried) { const e0 = gl.getError(); start(gl); r.resetState(); if (e0) console.warn('GL error before packing', e0); } if (!P || (P.kind === 'bc7' && (w % 4 || h % 4))) return false;
    const t0 = performance.now(), mip = t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter, levels = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; let dst = null; while (gl.getError()) { }
    try { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); const par = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].map(k => [k, gl.getTexParameter(gl.TEXTURE_2D, k)]), an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) par.push([an.TEXTURE_MAX_ANISOTROPY_EXT, gl.getTexParameter(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT)]);
      if (levels > 1 && hollow(gl, src, levels - 1)) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); return false; } dst = pack(gl, src, w, h, levels, t.colorSpace === THREE.SRGBColorSpace); gl.bindTexture(gl.TEXTURE_2D, dst); for (const [k, v] of par) gl.texParameterf(gl.TEXTURE_2D, k, v); const e = gl.getError(); if (e) throw new Error('packing: GL error ' + e); } catch (e) { console.warn(e.message || e); if (dst) gl.deleteTexture(dst); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); P = null; return false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(src); pr.__webglTexture = dst; pr.vrPacked = true; r.resetState(); const I = VR.packInfo, k = mip ? 1.333 : 1; I.n++; I.from += w * h * 4 * k; I.to += w * h * k; I.ms += performance.now() - t0; return true;
  };
  /* The same without one question that the chip would have to answer at once. In a headset's own browser every such question makes the page
     stand still until all that was sent before is done. Whether the picture has holes comes back through a buffer, some moments later */
  const WRAP = { 1000: 10497, 1001: 33071, 1002: 33648 }, FILT = { 1003: 9728, 1004: 9984, 1005: 9986, 1006: 9729, 1007: 9985, 1008: 9987 };
  squeeze.soon = async t => {
    const r = VR.renderer, gl = VR.gl; if (!VR.light()) return squeeze(t); if (!tried) { start(gl); r.resetState(); await VR.breath(); } if (!P || !P.inside) return squeeze(t);
    const pr = r.properties.get(t), src = pr && pr.__webglTexture, im = t.image || {}, w = im.width | 0, h = im.height | 0; if (!src || pr.vrPacked || w * h < 65536 || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || t.isCanvasTexture || t.isDataTexture || (P.kind === 'bc7' && (w % 4 || h % 4))) return false;
    const t0 = performance.now(), mip = t.generateMipmaps && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter, levels = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    if (levels > 1) {
      const b = gl.createBuffer(), px = new Uint8Array(4); target(gl, 4, 4); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, levels - 1); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState();
      for (let i = 0; i < 600 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await VR.nap(4); gl.deleteSync(f); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(b); if (px[3] < 255) return false;
    }
    let dst = null; try { dst = packIn(gl, src, w, h, levels, t.colorSpace === THREE.SRGBColorSpace); const T2 = gl.TEXTURE_2D; gl.bindTexture(T2, dst); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, WRAP[t.wrapS]); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, WRAP[t.wrapT]); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, FILT[t.magFilter]); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, FILT[t.minFilter]); const an = t.anisotropy > 1 && gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(T2, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, r.capabilities.getMaxAnisotropy())); if (!P.sure) { const e = gl.getError(); if (e) throw new Error('packing: GL error ' + e); P.sure = 1; } } catch (e) { console.warn(e.message || e); if (dst) gl.deleteTexture(dst); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); P.inside = false; return squeeze(t); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(src); pr.__webglTexture = dst; pr.vrPacked = true; r.resetState(); const I = VR.packInfo, k = mip ? 1.333 : 1; I.n++; I.from += w * h * 4 * k; I.to += w * h * k; I.ms += performance.now() - t0; return true;
  };
  /* every painted picture of the named kinds in a scene */
  squeeze.all = async (roots, names) => { const L = new Set(); for (const g of roots) g.traverse(o => { for (const m of [].concat(o.material || [])) for (const n of names) { const t = m[n] && m[n].isTexture ? m[n] : m.uniforms && m.uniforms[n] && m.uniforms[n].value; if (t && t.isTexture && t.image && !t.isCanvasTexture && !(t.image instanceof HTMLCanvasElement)) L.add(t); } }); for (const t of L) { if (!VR.renderer.properties.get(t).__webglTexture) { VR.renderer.initTexture(t); await VR.breath(); } await squeeze.soon(t); await VR.breath(); } return L.size; };
  /* gives the working space back once everything is packed */
  squeeze.done = () => { const gl = VR.gl; if (rt) gl.deleteTexture(rt); rt = null; side = 0; };
  /* for the test: the blocks of any form, so that the headset's form can be checked against another decoder */
  squeeze.raw = (t, kind) => { const gl = VR.gl, r = VR.renderer, w = t.image.width, h = t.image.height, b = new Uint32Array(Math.ceil(w / 4) * Math.ceil(h / 4) * 4); target(gl, w, h); blocks(gl, make(gl, FORMS[kind]), r.properties.get(t).__webglTexture, w, h, 0, t.colorSpace === THREE.SRGBColorSpace, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); return new Uint8Array(b.buffer); };
  return squeeze;
})();
