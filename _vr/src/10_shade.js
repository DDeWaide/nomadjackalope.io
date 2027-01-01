/* ---------- Shadows: the same soft edge with a quarter of the looks ----------
   Three.js keeps a shadow's picture as colours and looks sixteen times for every painted point (3 by 3 dots, softly weighed).
   Graphics chips can compare four dots in one look by themselves, if the picture is a depth picture. With the four looks set
   between the dots, each by its own weight, the result is the same to the last digit. And no look at all where the light does
   not reach anyway: on the side turned away from it, and outside the shadow's picture. ?shade=0 turns it off. */
VR.u.vrShadow = { value: null }; VR.shadeHW = false;
VR.startShades = () => {
  const C = THREE.ShaderChunk, put = (k, a, b) => { if (C[k].includes(b)) return true; if (!C[k].includes(a)) { console.warn('VR: shader part changed:', k); return false; } C[k] = C[k].replace(a, b); return true; };
  put('shadowmap_pars_fragment', 'unpackRGBAToDepth( texture2D( depths, uv ) )', 'unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) )');
  const old = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  const lit = 'directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0';
  const ok = put('lights_fragment_begin', old, `\n#ifdef VR_SHADE\n\t\tdirectLight.color *= ( ${lit} ) ? vrShade( vDirectionalShadowCoord[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias ) : 1.0;\n#else\n\t\t${old.replace('directLight.visible && receiveShadow', lit)}\n#endif\n`);
  if (!ok || VR.q.get('shade') === '0') return; VR.shadeHW = true;
  /* a headset on its own: ten steps away a dot of the shadow's picture (2.5 cm of forest) is two or three of his own dots wide, and one look, which weighs four dots by itself, will do */
  const far = VR.light() && VR.q.get('spare') !== '0' ? '  if ( gl_FragCoord.w < .1 ) { vec2 e = min( c.xy, 1. - c.xy ); return mix( 1., textureLod( vrShadow, c, 0. ), smoothstep( 0., .07, min( e.x, e.y ) ) ); }\n' : '';
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && defined( VR_SHADE )
uniform highp sampler2DShadow vrShadow;
float vrShade( vec4 sc, vec2 size, float bias ) {
  vec3 c = sc.xyz / sc.w; c.z += bias; if ( c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. ) return 1.;
${far}  vec2 q = c.xy * size + .5, m = floor( q ), f = q - m, wa = 2. - f, wb = 1. + f, a = ( m - 1.5 + 1. / wa ) / size, b = ( m + .5 + f / wb ) / size;
  /* toward the edge of the sun's picture the shadows fade, so that they do not jump when it moves on */
  vec2 e = min( c.xy, 1. - c.xy ); float k = smoothstep( 0., .07, min( e.x, e.y ) );
  return 1. - k + k * ( wa.x * wa.y * textureLod( vrShadow, vec3( a, c.z ), 0. ) + wb.x * wa.y * textureLod( vrShadow, vec3( b.x, a.y, c.z ), 0. ) + wa.x * wb.y * textureLod( vrShadow, vec3( a.x, b.y, c.z ), 0. ) + wb.x * wb.y * textureLod( vrShadow, vec3( b, c.z ), 0. ) ) / 9.;
}
#endif
`;
};
/* every sun gets its shadow picture from here, with a depth picture in it. Called before the shadows are drawn, and before anything that shows them */
VR.shadeMaps = lights => {
  if (!VR.shadeHW) return; let first = null;
  for (const l of lights) {
    if (!l.isDirectionalLight || !l.shadow) continue; const s = l.shadow, w = s.mapSize.x, h = s.mapSize.y;
    if (s.map && !s.map.depthTexture) { s.map.dispose(); s.map = null; }
    if (!s.map) { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; s.map = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d, ...(VR.light() ? { format: THREE.RedFormat } : { }) /* nobody reads its colours: on a headset of its own they need not be large */ }); s.map.texture.name = l.name + '.shadowMap'; s.camera.updateProjectionMatrix(); VR.renderer.shadowMap.needsUpdate = true; }
    if (!first) first = s.map.depthTexture;
  }
  if (first) VR.u.vrShadow.value = first;
};
