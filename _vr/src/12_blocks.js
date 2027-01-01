/* ---------- What every shader has to know, told once ----------
   In every picture Three.js tells each of some ninety shaders again where the eyes are, how late it is and how the light stands: two thousand
   small messages, and the page and the browser's graphics process pay for every one. Here the numbers that are the same for all lie in a few
   blocks which all of these shaders read, and each block is sent once. The pictures do not change. A PC only. ?blocks=0 turns it off.
   A number goes into a block only if the material uses the shared one; a material that brings its own keeps it. */
const blk = VR.blk = { on: false, pass: 0, fed: -1, lit: -1, cam: null, sets: {}, buf: {}, sent: 0 };
{
  const AT = { VrCam: 0, VrHost: 1, VrDir: 2, VrPoint: 3, VrHemi: 4, VrSun: 5, VrGame_fp: 6, VrGame_kn: 7 }, CAM = 'layout(std140) uniform VrCam { highp mat4 viewMatrix; highp vec3 cameraPosition; };\n';
  const DECL = /uniform\s+((?:lowp|mediump|highp)\s+)?(float|vec2|vec3|vec4|mat4)\s+([^;]+);/g;
  const kindOf = v => typeof v === 'number' ? 'float' : !v ? '' : v.isVector2 ? 'vec2' : v.isVector3 || v.isColor ? 'vec3' : v.isVector4 ? 'vec4' : v.isMatrix4 ? 'mat4' : Array.isArray(v) && v.length && v[0] && v[0].isVector4 ? 'vec4' : '';
  const ALIGN = { float: 1, vec2: 2, vec3: 4, vec4: 4, mat4: 4 }, SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat4: 16 }, RANK = { mat4: 0, vec4: 1, vec3: 2, vec2: 3, float: 4 };
  /* the plan of a block: every number at its place, counted as std140 counts */
  const plan = (id, from) => {
    const L = []; for (const k in from) { const type = kindOf(from[k].value); if (type) L.push({ k, type, u: from[k], n: Array.isArray(from[k].value) ? from[k].value.length : 0 }); } L.sort((a, b) => RANK[a.type] - RANK[b.type]);
    let o = 0; const by = new Map(); for (const e of L) { const a = ALIGN[e.type]; o = Math.ceil(o / a) * a; e.o = o; o += e.n ? e.n * 4 : SIZE[e.type]; by.set(e.k, e); } const size = Math.ceil(o / 4) * 4; make(id, size); return { id, L, by, data: new Float32Array(size) };
  };
  const make = (id, size) => { const gl = VR.gl, b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, size * 4, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, AT[id], b); blk.buf[id] = { b, last: new Float32Array(size), sent: false }; };
  const send = (id, d) => { const B = blk.buf[id], l = B.last; if (B.sent) { let i = 0; const n = d.length; while (i < n && l[i] === d[i]) i++; if (i === n) return; } l.set(d); B.sent = true; blk.sent++; const gl = VR.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, B.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d); };
  const feed = S => { const d = S.data; for (const e of S.L) { const v = e.u.value, o = e.o; if (e.n) { for (let i = 0; i < e.n; i++) { const q = v[i], p = o + i * 4; d[p] = q.x; d[p + 1] = q.y; d[p + 2] = q.z; d[p + 3] = q.w; } } else if (e.type === 'float') d[o] = v; else if (e.type === 'mat4') d.set(v.elements, o); else if (v.isColor) { d[o] = v.r; d[o + 1] = v.g; d[o + 2] = v.b; } else { d[o] = v.x; d[o + 1] = v.y; if (e.type !== 'vec2') { d[o + 2] = v.z; if (e.type === 'vec4') d[o + 3] = v.w; } } } send(S.id, d); };
  const setsOf = id => { const L = []; if (!blk.sets.host) blk.sets.host = plan('VrHost', VR.u); L.push(blk.sets.host); const k = VR.look[id]; if (k && k.shared) { if (!blk.sets[id]) blk.sets[id] = plan('VrGame_' + id, Object.assign({}, k.shared, k.uniforms)); L.push(blk.sets[id]); } return L; };

  /* called at the end of the shader patch (10_patch.js) */
  VR.blockPatch = s => {
    if (!blk.on) return; const sets = setsOf(VR.lookId), used = new Map(sets.map(S => [S, new Set()]));
    const take = src => src.replace(DECL, (all, prec, type, list) => { const keep = []; for (const item of list.split(',')) { const q = item.trim(), k = q.match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?$/); let S = null; if (k) for (const c of sets) { const e = c.by.get(k[1]); if (e && e.type === type && e.n === +(k[2] || 0) && s.uniforms[k[1]] === e.u) S = c; } if (S) used.get(S).add(k[1]); else keep.push(q); } return keep.length ? `uniform ${prec || ''}${type} ${keep.join(', ')};` : ''; });
    let v = take(s.vertexShader), f = take(s.fragmentShader), head = '#define VR_BLOCKS\n';
    for (const [S, U_] of used) if (U_.size) head += `layout(std140) uniform ${S.id} {\n${S.L.map((e, i) => `  highp ${e.type} ${U_.has(e.k) ? e.k : 'free_' + S.id + i}${e.n ? `[${e.n}]` : ''};`).join('\n')}\n};\n`;
    s.vertexShader = head + v; s.fragmentShader = head + f;
  };

  VR.startBlocks = r => {
    if (((VR.own || VR.tier.id !== 'high') && !VR.q.get('blocks')) || VR.q.get('blocks') === '0') return; const gl = VR.gl, C = THREE.ShaderChunk; let ok = true;
    const put = (k, a, b) => { if (!C[k].includes(a)) { ok = false; console.warn('VR: shader part changed:', k); return; } C[k] = C[k].replace(a, `\n#ifdef VR_BLOCKS\n\t${b}\n#else\n\t${a}\n#endif\n`); };
    put('lights_pars_begin', 'uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];', 'layout(std140) uniform VrDir { DirectionalLight directionalLights[ NUM_DIR_LIGHTS ]; };');
    put('lights_pars_begin', 'uniform PointLight pointLights[ NUM_POINT_LIGHTS ];', 'layout(std140) uniform VrPoint { PointLight pointLights[ NUM_POINT_LIGHTS ]; };');
    put('lights_pars_begin', 'uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];', 'layout(std140) uniform VrHemi { HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ]; };');
    put('shadowmap_pars_vertex', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];', 'layout(std140) uniform VrSun { mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; };');
    if (!ok) return; blk.on = true; make('VrCam', 20); make('VrDir', 4 * 8); make('VrPoint', 8 * 12); make('VrHemi', 2 * 12); make('VrSun', 4 * 16);
    /* the eyes: Three.js writes these two itself in front of every shader */
    const src0 = gl.shaderSource.bind(gl); gl.shaderSource = (sh, src) => { if (src.includes('#define VR_BLOCKS')) { let first = true; src = src.replace(DECL, (all, prec, type, list) => { const L = list.split(',').map(q => q.trim()), keep = L.filter(q => q !== (type === 'mat4' ? 'viewMatrix' : type === 'vec3' ? 'cameraPosition' : '')); if (keep.length === L.length) return all; const b = first ? CAM : ''; first = false; return b + (keep.length ? `uniform ${prec || ''}${type} ${keep.join(', ')};` : ''); }); } src0(sh, src); };
    /* a shader that has just been linked is shown its blocks, and Three.js forgets the names it no longer has to send */
    const prune = c => { c.seq = c.seq.filter(q => { if (q.seq) { prune(q); if (!q.seq.length) delete c.map[q.id]; return q.seq.length > 0; } if (q.addr === null) { delete c.map[q.id]; return false; } return true; }); };
    const P = r.info.programs, push = P.push.bind(P); P.push = p => { const g = p.getUniforms; p.getUniforms = () => { const u = g.call(p); if (!u.vrCut) { u.vrCut = true; for (const id in AT) { const i = gl.getUniformBlockIndex(p.program, id); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.program, i, AT[id]); } prune(u); } return u; }; return push(p); };
  };

  /* before the first draw of every walk through a scene (12_host.js) */
  const cam_ = new Float32Array(20), dir_ = new Float32Array(32), point_ = new Float32Array(96), hemi_ = new Float32Array(24), sun_ = new Float32Array(64);
  const three = (d, o, v) => { if (v.isColor) { d[o] = v.r; d[o + 1] = v.g; d[o + 2] = v.b; } else { d[o] = v.x; d[o + 1] = v.y; d[o + 2] = v.z; } };
  VR.blockFeed = (cam, m) => {
    if (blk.fed !== blk.pass || blk.cam !== cam) { blk.fed = blk.pass; blk.cam = cam; const e = cam.matrixWorld.elements; cam_.set(cam.matrixWorldInverse.elements); cam_[16] = e[12]; cam_[17] = e[13]; cam_[18] = e[14]; send('VrCam', cam_); for (const S of setsOf(VR.lookId)) feed(S); }
    if (blk.lit !== blk.pass) { const u = VR.renderer.properties.get(m).uniforms; if (u && u.pointLights && u.directionalLights && u.directionalLights.value) { blk.lit = blk.pass; const D = u.directionalLights.value, L = u.pointLights.value || [], H = u.hemisphereLights ? u.hemisphereLights.value || [] : [], M = u.directionalShadowMatrix ? u.directionalShadowMatrix.value || [] : [];
      for (let i = 0; i < D.length && i < 4; i++) { three(dir_, i * 8, D[i].direction); three(dir_, i * 8 + 4, D[i].color); } if (D.length) send('VrDir', dir_);
      for (let i = 0; i < L.length && i < 8; i++) { const o = i * 12; three(point_, o, L[i].position); three(point_, o + 4, L[i].color); point_[o + 7] = L[i].distance; point_[o + 8] = L[i].decay; } if (L.length) send('VrPoint', point_);
      for (let i = 0; i < H.length && i < 2; i++) { const o = i * 12; three(hemi_, o, H[i].direction); three(hemi_, o + 4, H[i].skyColor); three(hemi_, o + 8, H[i].groundColor); } if (H.length) send('VrHemi', hemi_);
      for (let i = 0; i < M.length && i < 4; i++) if (M[i]) sun_.set(M[i].elements, i * 16); if (M.length) send('VrSun', sun_); } }
  };
}
