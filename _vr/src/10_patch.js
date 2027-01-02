/* ---------- Shader patch: the window's cut, the dark toward its walls, the haze at the back, the game's grade ----------
   Three.js calls onBuild for every material just before it is compiled. In the eye pass that is where each shader gets its
   last step: "main" is renamed and a new one runs it. The flat games' shaders are not edited. */
const WIN = { x: .65, z: .5, y0: -.06 };
VR.u = {
  vrBox: { value: new THREE.Matrix4() },      /* world to rig metres */
  vrRoom: { value: new THREE.Matrix4() },     /* and back */
  vrHead: { value: new THREE.Vector3() },     /* the middle of the head, in world units */
  vrHero: { value: new THREE.Vector4() },     /* the one to keep in sight: position, and the radius of the hole in front of him */
  vrWin: { value: new THREE.Vector4(WIN.x, WIN.z, WIN.y0, .052) },   /* half width, half depth, floor, width of the dark band */
  vrDim: { value: 1 },
  vrNear: { value: 0 },                       /* god mode: what stands this close to the eyes (world units) gives way */
  vrNearLo: { value: 1 },                     /* low things (a villager, a deer, a window) let him come this much closer before they do */
  vrGrain: { value: 0 },                      /* and the grain it gives way with, another one in every picture */
  vrHaze: { value: new THREE.Vector4(0, 0, 0, 0) },                 /* colour at the back wall before the grade, and how much */
};
VR.eyes = false; VR.clipHW = null; VR.lookId = 'host';
VR.look.host = { glsl: 'vec3 vrGrade(vec3 c){ return c; }', uniforms: {} };

/* what a material may say in userData.vr: cut (it ends at the chest's walls), grade (the game's own colours), see (it gives way in front of the hero), grow (crowds fold up at the edges),
   near: false for a ground, which never comes near the giant's eyes (a third of a millisecond), front (12_front.js) */
VR.optOf = m => { const o = m.userData && m.userData.vr; return o === false ? { cut: false, grade: false } : Object.assign({ cut: true, grade: true, see: false, grow: true }, o || {}); };
/* Whatever stands in the world by the hundred (trees, houses, fences) folds away at the window's edges and grows up out of the
   ground as it comes in, like a pop-up book. Without this a tree at the front edge is a black shape cut in half.
   These names come first in every cut shader, so a game's own shader may call vrPop() for things that sit on such a tree. */
const VR_DECL = `uniform mat4 vrBox, vrRoom; uniform vec4 vrWin; uniform float vrNear, vrNearLo; varying highp vec3 vrP; varying highp vec3 vrW;
float vrGrowK(vec3 b){ return smoothstep(-.012, .105, vrWin.y - b.z) * smoothstep(-.03, .055, vrWin.x - abs(b.x)) * smoothstep(-.11, .0, b.z + vrWin.y); }
float vrPop(inout vec3 w){ vec3 b = (vrBox * vec4(w, 1.)).xyz; float k = vrGrowK(b); b.y = mix(min(b.y, .05), b.y, k); w = (vrRoom * vec4(b, 1.)).xyz; return k; }
`;
const VR_GROW = `
#ifdef USE_INSTANCING
  { vec3 b_ = (vrBox * (modelMatrix * vec4(instanceMatrix[3].xyz, 1.))).xyz; float k_ = vrGrowK(b_);
    if (k_ < 1.) { k_ = k_ * (1. + .35 * sin(k_ * 3.1416) * k_); b_.y = clamp(b_.y, -.05, .05); vrP = b_ + (vrP - b_) * k_; vrW = (vrRoom * vec4(vrP, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vrW, 1.); } }
#endif
`;
/* flakes, leaves and sparks: none so close to the face that both eyes have to chase it */
const VR_NEAR = `  { float n_ = smoothstep(.30, .62, distance(vrP, (vrBox * vec4(cameraPosition, 1.)).xyz)); gl_PointSize *= n_; if (n_ < .05) gl_Position = vec4(2., 2., 2., 1.); }
`;
/* One walk for both eyes (12_pair.js) has one camera, and it stands between them. But what shines, what turns to the eye and what is seen through a
   window looks different to each eye, and that is half of what makes it real. So in every shader that asks where the camera is, it is his left eye
   in the left half of the picture and his right eye in the right half. A shader that sees to it by itself (it knows vrEyeL) is left alone. */
const VR_EYEV = `uniform highp vec4 vrEyeL, vrEyeR;
highp float vrEyeX(){ return vrEyeL.w > .5 ? (VR_COPY == 1 ? vrEyeR.z : vrEyeL.z) : 0.; }
highp vec3 vrCam_(){ return cameraPosition - vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * vrEyeX(); }
#define cameraPosition vrCam_()
`, VR_EYEF = `uniform highp vec2 vrHalf; uniform highp vec3 vrOff;
highp vec3 vrCam_(){ return cameraPosition + (gl_FragCoord.x > vrHalf.x ? vrOff : -vrOff); }
#define cameraPosition vrCam_()
`;
/* a headset's own chip must not throw points away one by one. There the first clip plane, which has nothing to do while he stands in the world, cuts off what comes near the giant's eyes */
const VR_CLOSE_HW = '(vrNear > 0. ? distance(vrW, cameraPosition) - vrNear * .74 * mix(vrNearLo, 1., smoothstep(2.6, 4.4, vrW.y)) : vrWin.x - vrP.x)';
const VR_VERT = (cut, hw, grow, dots, mark, two, lit, close) => `
${two ? '#undef cameraPosition' : ''}
${hw ? `out highp float gl_ClipDistance[${VR.pairs ? 6 : 5}];` : ''}
${VR.pairs ? (two ? '' : 'uniform highp vec4 vrEyeL, vrEyeR;') + (mark ? ' varying highp float vrEye_;' : '') : ''}
void main(){ vr_main_();
${cut ? `  { highp vec4 c_ = gl_Position; highp vec3 v_ = vec3((c_.x + projectionMatrix[2][0] * c_.w) / projectionMatrix[0][0], (c_.y + projectionMatrix[2][1] * c_.w) / projectionMatrix[1][1], -c_.w);
    vrW = v_ * mat3(viewMatrix) + cameraPosition; vrP = (vrBox * vec4(vrW, 1.)).xyz; }
  ${grow ? VR_GROW : ''}
${dots ? VR_NEAR : ''}  ${hw ? 'gl_ClipDistance[0] = ' + (close ? VR_CLOSE_HW : 'vrWin.x - vrP.x') + '; gl_ClipDistance[1] = vrWin.x + vrP.x; gl_ClipDistance[2] = vrWin.y - vrP.z; gl_ClipDistance[3] = vrWin.y + vrP.z; gl_ClipDistance[4] = vrP.y - vrWin.z;' : ''}` : `${hw ? 'for (int i_ = 0; i_ < 5; i_++) gl_ClipDistance[i_] = 1.;' : ''}`}
${VR.pairs ? VR_DUO(mark, hw, lit) : ''}}`;
/* the giant's lantern (14_lamp.js). What a thing is made of is not known here any more, only how it looks in the dark: its hue is taken from
   that, and the darker it is the more the lantern brings out. Which way it faces is read from its neighbours */
const VR_LAMP = o => o.cut && !o.add && VR.tier && VR.tier.id === 'high';
const VR_LAMPED = `  if (vrLampC.w > 0.) { vec3 l_ = vrLamp.xyz - vrW, n_ = normalize(cross(dFdx(vrW), dFdy(vrW)) + 1e-9), q_ = gl_FragColor.rgb; n_ *= sign(dot(n_, cameraPosition - vrW)); float d_ = length(l_), r_ = d_ / vrLamp.w, m_ = max(q_.r, max(q_.g, q_.b));
    gl_FragColor.rgb += mix(q_ / (m_ + .012), vec3(1.), .30) * vrLampC.rgb * sqrt(max(m_, 0.) + .0012) * max(1. - m_, 0.) * vrLampC.w * clamp(dot(n_, l_) / d_ * .66 + .34, 0., 1.) * 6. * smoothstep(5.4, .8, r_) / (1. + 1.1 * r_ * r_); }`;
/* what comes very near the giant's eyes gives way, on a PC */
const VR_CLOSE = o => o.cut && o.near !== false && VR.tier && VR.tier.id === 'high';
const VR_FRAG = (o, look, hw, mark, two) => `
${VR.pairs && mark ? (two ? '' : 'uniform highp vec2 vrHalf;') + ' varying highp float vrEye_;' : ''}
${o.cut ? 'uniform vec4 vrWin; uniform float vrDim, vrNear, vrNearLo, vrGrain; uniform vec4 vrHaze; varying highp vec3 vrP; varying highp vec3 vrW;' : ''}
${o.see ? 'uniform vec3 vrHead; uniform vec4 vrHero;' : ''}
${VR_LAMP(o) ? 'uniform vec4 vrLamp, vrLampC;' : ''}
${o.grade ? look.glsl : ''}
void main(){
${VR.pairs && mark ? '  if (vrHalf.y > .5 && (gl_FragCoord.x > vrHalf.x) != (vrEye_ > .5)) discard;   /* a flake at the inner edge of one eye must not reach into the other */' : ''}
${o.cut && !hw ? '  if (abs(vrP.x) > vrWin.x || abs(vrP.z) > vrWin.y || vrP.y < vrWin.z) discard;' : ''}
${o.see ? `  if (vrHero.w > 0.) { vec3 a_ = vrHero.xyz - vrHead, b_ = vrW - vrHead; float t_ = dot(a_, b_) / dot(a_, a_); if (t_ < .985 && t_ > .1 && vrW.y > vrHero.y - .65) { float r_ = length(b_ - a_ * t_) / (vrHero.w * (.35 + .65 * t_)); if (r_ < 1.) { float k_ = smoothstep(.62, 1., r_) * smoothstep(.985, .97, t_) + smoothstep(.97, .985, t_); if (k_ < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .001) discard; } } }` : ''}
${VR_CLOSE(o) ? `  float close_ = 1.; if (vrNear > 0.) { float d_ = distance(vrW, cameraPosition) / (vrNear * mix(vrNearLo, 1., smoothstep(2.6, 4.4, vrW.y))); ${o.add || o.fade ? 'close_ = smoothstep(.62, 1., d_); if (close_ < .004) discard;' /* light, smoke and glass fade; as a pattern of holes they would look like a sieve */ : 'if (d_ < 1. && smoothstep(.62, 1., d_) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + vrGrain) + .001) discard;'} }\n` : ''}  vr_main_();
${o.front ? '  if (vrPre > .5) return;' : ''}
${o.cut ? `  float e_ = 1.; ${VR.light() ? 'if (vrWin.x < 1e3) ' : ''}{ e_ = min(vrWin.x - abs(vrP.x), vrP.z > 0. ? (vrWin.y - vrP.z) * 3.4 : (vrWin.y + vrP.z)${o.add ? ' * .45' : ' + 9. * vrHaze.w'}); e_ = smoothstep(0., vrWin.w, e_); e_ *= e_ * (3. - 2. * e_);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vrHaze.rgb, vrHaze.w * ${o.add ? '0.' : 'smoothstep(-vrWin.y + .20, -vrWin.y + .01, vrP.z) * (1. - .72 * smoothstep(.06, .30, vrP.y))'}); }   /* the mist lies low: the top of a tall tree stands out of it, dark like the woods painted behind. In the world there are no walls, and a headset on its own does not look for them */` : ''}
${VR_LAMP(o) ? VR_LAMPED : ''}
${o.grade ? '  gl_FragColor.rgb = vrGrade(max(gl_FragColor.rgb, 0.));' : ''}
${o.cut ? `  gl_FragColor.rgb *= e_ * vrDim; ${o.fade ? 'gl_FragColor.a *= e_;' : ''}` : ''}
${VR_CLOSE(o) && (o.add || o.fade) ? (o.prem ? '  gl_FragColor *= close_;' : o.fade ? '  gl_FragColor.a *= close_;' : '  gl_FragColor.rgb *= close_;') : ''}
#ifdef OPAQUE
  gl_FragColor.a = 1.;   /* on his own table the headset shows the room through anything less than solid */
#endif
}`;
const vrMain = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
VR.patch = (s, m) => {
  if (s.vertexShader.includes('vr_main_')) return;
  const o = VR.optOf(m), look = VR.look[VR.lookId] || VR.look.host, hw = !!VR.clipHW;
  if (m.blending === THREE.AdditiveBlending) o.add = true; if (m.transparent && m.blending !== THREE.AdditiveBlending) o.fade = true; if (o.fade && (m.blending === THREE.CustomBlending || m.premultipliedAlpha)) o.prem = true;
  if (!vrMain.test(s.vertexShader) || !vrMain.test(s.fragmentShader)) { console.warn('VR: no main in', m.type, m.name); return; }
  /* does it see to the two eyes by itself? If not, and if it asks where the camera is, it gets the answer for each eye */
  const knows = /\bvrEye[LR]\b/.test(s.vertexShader + s.fragmentShader) || Object.keys(s.uniforms).some(k => k !== 'vrEyeL' && s.uniforms[k] === VR.u.vrEyeL), two = VR.pairs && !knows;
  Object.assign(s.uniforms, VR.u, o.grade ? look.uniforms : {}); if (VR.shadeHW && m.lights !== false && !m.isRawShaderMaterial) s.fragmentShader = '#define VR_SHADE\n' + s.fragmentShader;
  if (o.front) VR.frontPatch(s, m);
  /* Three.js tells only the first half of a shader that the thing has bones. A villager's second half wants to know it too: his wounds and the snow on his hat hang on it */
  if (s.skinning && m.isShaderMaterial && s.fragmentShader.includes('#ifdef USE_SKINNING')) s.fragmentShader = '#define USE_SKINNING\n' + s.fragmentShader;
  const dots = /gl_PointSize/.test(s.vertexShader) || !!m.isPointsMaterial, mark = !mv.on && (dots || !hw || (!VR.firstCorner && /\bflat\s+(varying|out)\b/.test(s.vertexShader))), ahead = (txt, raw, add) => txt.startsWith(raw) ? raw + add + txt.slice(raw.length) : add + txt;
  let v = s.vertexShader.replace(vrMain, 'void vr_main_(){'), f = s.fragmentShader; const lit = two && v.includes('vViewPosition = - mvPosition.xyz;');
  if (two) v = ahead(v.replace('vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz;', 'vec3 eyeHere(){ vec3 t = modelViewMatrix[3].xyz; t.x += vrEyeX();'), VR_RAWV, VR_EYEV);
  s.vertexShader = (o.cut ? VR_DECL : '') + v + VR_VERT(o.cut, hw, o.cut && o.grow, dots, mark, two, lit, o.near !== false && VR.light());
  if (o.cut || o.grade || o.see || (VR.pairs && mark)) f = f.replace(vrMain, 'void vr_main_(){') + VR_FRAG(o, look, hw, mark, two);
  s.fragmentShader = two && (mark || f.includes('cameraPosition')) ? ahead(f, VR_RAWF, VR_EYEF) : f;
  VR.blockPatch(s);
  if (VR.lab) s.fragmentShader = VR.lab(s.fragmentShader, m);   /* for measuring: _vr/test/cost.js, TRY() */
};
/* A shader's name must be the same before and after the patch, or Three.js compiles it twice. So the name a game gives its
   material is caught here, and the patch's own part always stands in front of it. */
{ const P = THREE.Material.prototype;
  /* what is neither cut nor graded is the same in every world: a plate made for the parlour must not be compiled again in the forest */
  const keyOf = function () { const m = this, o = VR.optOf(m), base = m.__key ? m.__key.call(m) : (m.__obc || m.onBeforeCompile).toString(); return VR.eyes || m.__vr ? 'vr|' + (VR.lab ? VR.lab.id : '') + (o.cut || o.grade || o.see ? m.__vr || VR.lookId : 'any') + JSON.stringify(o) + m.blending + (m.transparent ? 't' : '') + base : base; };
  Object.defineProperty(P, 'customProgramCacheKey', { configurable: true, get() { return keyOf; }, set(f) { this.__key = f; } });
  P.onBuild = function () { if (!VR.eyes || this.isMeshDepthMaterial || this.isMeshDistanceMaterial || this.__vr) return; const f = this.onBeforeCompile; this.__vr = VR.lookId; this.__obc = f; this.onBeforeCompile = function (s, r) { f.call(this, s, r); VR.patch(s, this); }; };
}

/* The chest, the room and the painted boards move with the player from world to world, and Three.js would compile each of their
   shaders again for every world's set of lights, though none of them uses a light. As "raw" shaders they are compiled once. */
const VR_RAWV = 'precision highp float; precision highp int; precision highp sampler2D;\n#define attribute in\n#define varying out\n#define texture2D texture\nuniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix; uniform mat3 normalMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic; in vec3 position, normal; in vec2 uv;\n';
const VR_RAWF = 'precision highp float; precision highp int; precision highp sampler2D;\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n#define textureCube texture\nuniform mat4 viewMatrix; uniform vec3 cameraPosition; uniform bool isOrthographic;\n';
VR.raw = m => { if (!m || !m.isShaderMaterial || m.isRawShaderMaterial || m.userData.noRaw || /#include/.test(m.vertexShader + m.fragmentShader)) return m; m.isRawShaderMaterial = true; m.glslVersion = THREE.GLSL3; m.vertexShader = VR_RAWV + m.vertexShader; m.fragmentShader = VR_RAWF + m.fragmentShader; m.needsUpdate = true; return m; };
VR.rawAll = g => g.traverse(o => { if (o.material) for (const m of [].concat(o.material)) VR.raw(m); });

/* Clip distances cut the miniature at the walls without a discard in every pixel, which keeps the headset chip's hidden-surface
   rejection. Not every driver has them, or has them right, so a tiny test picture decides. */
VR.testClip = gl => {
  if (VR.q.get('clip') === '0') return null; const ext = gl.getExtension('WEBGL_clip_cull_distance'); if (!ext) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\nprecision highp float;\nout highp float gl_ClipDistance[5];\nvoid main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2. - 1.; gl_Position = vec4(q, 0., 1.); for (int i = 0; i < 5; i++) gl_ClipDistance[i] = 1.; gl_ClipDistance[3] = q.x; gl_ClipDistance[4] = q.y; }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float;\nout vec4 o;\nvoid main(){ o = vec4(1.); }')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, 8, 8); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); gl.bindVertexArray(vao); for (let i = 0; i < 5; i++) gl.enable(ext.CLIP_DISTANCE0_WEBGL + i); gl.drawArrays(gl.TRIANGLES, 0, 3); for (let i = 0; i < 5; i++) gl.disable(ext.CLIP_DISTANCE0_WEBGL + i);
  const px = new Uint8Array(256); gl.readPixels(0, 0, 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, px); const at = (x, y) => px[(y * 8 + x) * 4], ok = at(6, 6) === 255 && at(1, 6) === 0 && at(6, 1) === 0 && at(1, 1) === 0 && !gl.getError();
  gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.useProgram(null); gl.deleteTexture(tex); gl.deleteFramebuffer(fb); gl.deleteProgram(p); gl.deleteVertexArray(vao);
  if (!ok) return null;
  const src0 = gl.shaderSource.bind(gl); gl.shaderSource = (s, src) => src0(s, src.includes('gl_ClipDistance') && !src.includes('GL_ANGLE_clip_cull_distance') ? src.replace(/^#version 300 es\n?/, '#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\n') : src);
  return ext;
};
/* at the chest all five walls of the window; in god mode on a headset alone only the first, see VR_CLOSE_HW */
VR.clipOn = on => { if (!VR.clipHW) return; const gl = VR.gl, n = !on ? 0 : !VR.imNow ? 5 : VR.light() && VR.u.vrNear.value > 0 ? 1 : 0; for (let i = 0; i < 5; i++) i < n ? gl.enable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i) : gl.disable(VR.clipHW.CLIP_DISTANCE0_WEBGL + i); };
