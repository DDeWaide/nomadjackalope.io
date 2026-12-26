/* ---------- The villagers' shader takes real turnings ----------
   What a villager is made of is a long row of "if": paint, linen, wool, felt, leather, cloth, hair, wood, metal, glass. Windows translates it for the
   graphics card, and a look at a picture that has to know its neighbours (which grain is fine enough?) may not stand behind such an "if". So the
   translator went through all of them for every point, twenty five looks instead of three, and three villagers before his eyes cost 2.8 ms.
   Here every look is told beforehand how wide a point is on the thing, and then the turnings are real. The picture stays the same. */
{
  const real = src => {
    const has = (s, a) => { if (!s.includes(a)) throw new Error('not found: ' + a.slice(0, 40)); return a; }, put = (s, a, b) => s.replace(has(s, a), () => b);
    let s = src; const pick = d => `g3.x > g3.y && g3.x > g3.z ? ${d}.zy : g3.y > g3.z ? ${d}.xz : ${d}.xy`, U0 = 'vec2 u = g3.x > g3.y && g3.x > g3.z ? vO.zy : g3.y > g3.z ? vO.xz : vO.xy;';
    /* how far it is on the thing from one point to its neighbours: once, before the first turning */
    s = put(s, U0, U0 + ` highp vec3 dX_ = dFdx(vO), dY_ = dFdy(vO); vec2 ux_ = ${pick('dX_')}, uy_ = ${pick('dY_')}, uw_ = abs(ux_) + abs(uy_), aw_ = fwidth(vA.xy);`);
    s = put(s, 'max(fwidth(u.x), fwidth(u.y))', 'max(uw_.x, uw_.y)');
    /* linen, wool and cloth ask how wide their own threads are */
    const at = (a, b, f) => { const i = s.indexOf(has(s, a)), j = s.indexOf(b, i + 1); if (j < 0) throw new Error('no end: ' + b); s = s.slice(0, i) + f(s.slice(i, j)) + s.slice(j); };
    at('/* cross-stitch', 'else if', t => put(t, 'max(fwidth(q.x), fwidth(q.y))', 'max(aw_.x * 20., aw_.y * 11.)')); at('* 118.', 'else if', t => put(t, 'max(fwidth(q.x), fwidth(q.y))', '(max(uw_.x, uw_.y) * 118.)')); at('u * 640.', 'else if', t => put(t, 'max(fwidth(q.x), fwidth(q.y))', `(max(uw_.x, uw_.y) * 640.${s.includes('wv_') ? ' * wv_' : ''})`));
    /* every look: how much finer the picture lies there than the thing itself is the largest factor in its place */
    let out = '', i = 0; const eye = s.indexOf('acos(clamp(dot(q, L)'), eyeEnd = s.indexOf('vec3 r, tg = normalize'); for (;;) { const m = /texture2D\((uNoise|uRelief), /g; m.lastIndex = i; const h = m.exec(s); if (!h) break; let j = h.index + h[0].length, d = 1; const a0 = j; while (d) { const c = s[j++]; if (c === '(') d++; else if (c === ')') d--; } const arg = s.slice(a0, j - 1), inMain = h.index > s.indexOf(U0); if (!inMain) { out += s.slice(i, j); i = j; continue; }
      const N = [...arg.matchAll(/\*\s*(\d*\.\d+|\d+\.?)|(\d*\.\d+|\d+\.?)\s*\*/g)].map(q => parseFloat(q[1] || q[2])), k = (N.length ? Math.max(...N) : 1) * (h.index > eye && h.index < eyeEnd ? 30 : 1); out += s.slice(i, h.index) + `textureGrad(${h[1]}, ${arg}, ux_ * ${k.toFixed(2)}, uy_ * ${k.toFixed(2)})`; i = j; }
    s = out + s.slice(i);
    /* the shadow's picture has no finer and coarser grain at all */
    s = s.replace(/texture2D\(uSh, /g, 'textureLod(uSh, ').replace(/(textureLod\(uSh, c\.xy \+ vec2\(x, y\) \* uShTx \* r)\)/g, '$1, 0.)'); return s;
  };
  const look1 = VkP.look; VkP.look = () => { look1(); for (const m of [VkP.mat, VkP.matTool]) try { m.fragmentShader = real(m.fragmentShader); } catch (e) { console.warn('VR: the villagers keep their old shader:', e.message); } };
  /* A villager is coat over vest over shirt, and in a crowd one stands behind the other: each point was painted two and three times. So they all go
     through once without colour first (as the firs do, 12_front.js), and after that only what is in front is painted. Three of them right before
     his eyes: two milliseconds less */
  let early = null; const g0 = VkP.grade; VkP.grade = (r, l) => {
    g0(r, l); if (r.early !== undefined || VR.tier.id !== 'high' || !VR.frontOn() || !r.m || !r.m.material || r.m.material !== VkP.mat) return; r.early = null; const m = r.m;
    if (!early || early.of !== VkP.mat) { early = new T.ShaderMaterial({ side: VkP.mat.side, uniforms: VkP.mat.uniforms, vertexShader: VkP.mat.vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(0., 0., 0., 1.); }', colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 16 /* a hair further back: it is another shader, and a card may reckon its last digit differently; then the coloured one would lose against it here and there, and one saw through people */ }); early.of = VkP.mat; early.userData = VkP.mat.userData; early.name = 'folk, first'; }
    const q = r.early = new T.SkinnedMesh(m.geometry, early); q.bind(m.skeleton, m.bindMatrix); q.bindMode = 'detached'; q.frustumCulled = false; q.boundingSphere = m.boundingSphere; q.matrixAutoUpdate = false; q.castShadow = q.receiveShadow = false; q.renderOrder = -55; q.layers = m.layers; q.name = 'folk, first'; q.userData = { front: true };
    Object.defineProperty(q, 'geometry', { get: () => m.geometry, set() { }, configurable: true, enumerable: true }); m.add(q); };
}
