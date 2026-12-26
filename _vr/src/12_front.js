/* ---------- Boughs behind boughs ----------
   A crowd of firs hides itself many times over: each point of it would be painted three, four, five times, and only the last one seen. So
   such a crowd goes through twice. First without any colour, only to find out what is in front, and that costs next to nothing. Then with
   colour, after everything else that is solid, and each point is painted once. Both times it is the same shader, so both times every
   needle is at the same place to the last digit. ?front=0 turns it off.
   A headset on its own needs it more than a PC: its far firs were painted fourteen times over (fp/zz_spare.js). */
VR.frontOn = () => VR.tier && VR.q.get('front') !== '0';
/* before a material is used for the first time. Its fragment shader has to have cov_, how much of the point it covers */
VR.frontMat = m => { m.userData.vr = Object.assign({}, m.userData.vr, { front: true }); return m; };
/* the first pass for a crowd m that is already in its scene, or for a single thing that stands still. It shares everything with it. The material must be this crowd's own: it stops writing how far away it is, and whoever used it without a first pass would be painted over */
VR.frontFirst = m => {
  if (!VR.frontOn() || !m.userData || m.userData.front) return null; const a = m.material, p = a.__front || (a.__front = VR.twin(a)); p.__pre = true; p.colorWrite = false; p.name = a.name + ', first'; a.depthWrite = false;
  const q = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, p, 1) : new THREE.Mesh(m.geometry, p); if (m.isInstancedMesh) q.instanceMatrix = m.instanceMatrix; q.layers = m.layers; q.matrixWorld = m.matrixWorld; q.name = m.name + ', first'; q.receiveShadow = m.receiveShadow; q.frustumCulled = m.frustumCulled; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.userData = { vkR: -1, vk: 1, front: true };
  let shown = false; if (m.isInstancedMesh) Object.defineProperty(q, 'count', { get: () => m.count, set() { }, configurable: true, enumerable: true }); Object.defineProperty(q, 'visible', { get: () => shown || m.visible, set(v) { shown = !!v; }, configurable: true, enumerable: true }); /* set only by the warm-up */
  q.renderOrder = -60; m.renderOrder = 700; m.userData.front = true; m.parent.add(q); return q;
};
/* called by the shader patch (10_patch.js) */
VR.frontPatch = (s, m) => {
  if (s.uniforms.vrPre) return; /* a shader that brings a first pass of its own: the needles in Krampus's village */
  const at = '#include <specularmap_fragment>'; if (!s.fragmentShader.includes(at) || !s.fragmentShader.includes('cov_')) { console.warn('VR: no first pass for', m.name); return; }
  s.uniforms.vrPre = { value: m.__pre ? 1 : 0 };
  s.fragmentShader = 'uniform float vrPre;\n' + s.fragmentShader.replace(at, 'if (vrPre > .5) { gl_FragColor = vec4(0., 0., 0., clamp(cov_ + (ign(gl_FragCoord.xy) - .5) * .24 * step(.001, cov_) * step(cov_, .999), 0., 1.)); return; }\n' + at);
};
