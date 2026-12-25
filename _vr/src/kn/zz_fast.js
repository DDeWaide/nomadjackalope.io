/* ---------- Krampusnacht on a PC: the same picture with less work ---------- */
{
  VR.look.kn.shared = U; /* these numbers are the same for every shader of the game: they travel in one block (12_blocks.js) */
  /* Fur is a stack of thin skins with holes. The game draws the innermost first and paints every one over the last; from outside in, most of
     what lies below is never painted at all, and the picture is the same */
  const mm = makeMaterials; makeMaterials = (...a) => { const r = mm(...a), s = M.fur && M.fur.vertexShader, w = '(float(gl_InstanceID) + 1.) / uShells'; if (VR.tier && VR.tier.id === 'high') { if (s && s.includes(w)) M.fur.vertexShader = s.replace(w, '(uShells - float(gl_InstanceID)) / uShells'); else console.warn('VR: the fur kept its old order'); } return r; };
}
