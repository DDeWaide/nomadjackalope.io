/* ---------- What the headset's distance camera knows about the house ----------
   The headset measures how far everything is, in every frame, for its chip. Ten times a second a small picture of that (48 by 36 points of the left eye) is fetched back
   without waiting for it, and each point is put where it belongs in the house: here is floor, here stands something this high, there is a wall. After a look round the map
   knows the room better than a room scan does, and nobody has to make one. One picture alone is not believed: whatever it shows counts once for each place, and it takes three to put
   something on the map. So a look that was blurred by a fast turn of the head leaves nothing behind. */
const SW = 48, SH = 36, once = { seen: grid(), tall: grid(), flat: grid(), deep: grid(), free: grid() }, SEE = GH.see = { buf: new Uint8Array(SW * SH * 4), pbo: null, sync: null, rest: 0, i: SW * SH, eye: new M4(), tan: new V4(), n: 0, bins: new Float32Array(300), lost: 0, here: 0, asks: false, level: undefined, from: 0, ref: 0 };
SEE.init = () => { SEE.rt = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false }); SEE.u = { uJit: { value: new V2() } };
  /* distance in two bytes (0 to 8 m), then how much it faces up, then which way round it faces */
  SEE.pass = full(`uniform vec2 uJit; void main(){ vec2 u = (floor(gl_FragCoord.xy) + uJit) / vec2(${SW}., ${SH}.); vec4 r = texture(tRoom, vec2(u.x / uEyes, u.y)); if (r.r <= .05 || r.r >= 7.9 || dot(r.gba, r.gba) < .2) { o = vec4(0.); return; } float d = r.r / 8. * 255., h = floor(d); vec3 n = normalize(r.gba); o = vec4(h / 255., d - h, n.y * .5 + .5, atan(n.x, n.z) / 6.2831853 + .5); }`, SEE.u); };
SEE.reset = () => { if (SEE.sync) { GH.gl.deleteSync(SEE.sync); SEE.sync = null; } SEE.i = SW * SH; SEE.n = 0; SEE.rest = 0; SEE.here = 0; SEE.count = 0; SEE.asks = false; SEE.fy = undefined; SEE.clean(); };
SEE.clean = () => { SEE.bins.fill(0); SEE.from = SEE.n; SEE.level = undefined; SEE.ref = null; };
/* where is the floor now? After a few looks the answer stands in SEE.level */
SEE.ask = () => { SEE.clean(); SEE.asks = true; };
/* called once a frame, after the picture of distances has been made. The renderer's target is left changed: the caller puts it back */
SEE.step = () => {
  const gl = GH.gl, b = SEE; if (b.i < SW * SH) { b.take(620); return; }
  if (b.sync) { if (gl.getSyncParameter(b.sync, gl.SYNC_STATUS) !== gl.SIGNALED) { if (++b.lost > 90) { gl.deleteSync(b.sync); b.sync = null; b.lost = 0; } return; } gl.deleteSync(b.sync); b.sync = null; b.lost = 0; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); b.i = 0; b.n++; if (!ROOM.has.map && b.n > 3 && b.good > SW * SH * .25) { ROOM.has.map = true; ROOM.deaf(); } b.good = 0; return; }
  if (++b.rest < 3 || you.spin > 2.5) return; b.rest = 0; const R = GH.renderer; b.u.uJit.value.set(random(), random()); R.setRenderTarget(b.rt); R.render(b.pass.s, GLOW.eye); if (!b.pbo) { b.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, b.buf.length, gl.STREAM_READ); } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b.pbo); gl.readPixels(0, 0, SW, SH, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); b.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); b.eye.copy(EYE_U.uEyeM.value[0]); b.tan.copy(EYE_U.uTan.value[0]); if (GLOW.own) { /* the headset says from where exactly it was measured */ _m.fromArray(GLOW.own.m).premultiply(rigG.matrixWorld); const A = _m.elements, E = b.eye.elements, p = GLOW.own.p; if (hypot(A[12] - E[12], A[13] - E[13], A[14] - E[14]) < .3 && A[8] * E[8] + A[9] * E[9] + A[10] * E[10] > .8 && p[0] > 0 && p[5] > 0) { b.eye.copy(_m); b.tan.set((p[8] - 1) / p[0], (p[8] + 1) / p[0], (p[9] - 1) / p[5], (p[9] + 1) / p[5]); } } b.jx = b.u.uJit.value.x; b.jy = b.u.uJit.value.y;
};
/* so many of the points are put on the map now, the others in the next frames */
SEE.take = many => {
  const b = SEE, B = b.buf, e = b.eye.elements, t = b.tan, ex = e[12], ey = e[13], ez = e[14], to = min(SW * SH, b.i + many), F = ROOM.floor, search = !ROOM.floorKnown || b.asks, hand0 = hands[0], hand1 = hands[1], id = b.n % 250 + 1;
  if (search && b.ref === null) b.ref = ey;
  for (; b.i < to; b.i++) {
    const i = b.i * 4, d = (B[i] + B[i + 1] / 255) / 255 * 8; if (d < .1) continue; b.good = (b.good || 0) + 1; if (d < .55 || d > 4.8) continue; const ux = (b.i % SW + b.jx) / SW, uy = (floor(b.i / SW) + b.jy) / SH, lx = (t.x + (t.y - t.x) * ux) * d, ly = (t.z + (t.w - t.z) * uy) * d, lz = -d, x = e[0] * lx + e[4] * ly + e[8] * lz + ex, y = e[1] * lx + e[5] * ly + e[9] * lz + ey, z = e[2] * lx + e[6] * ly + e[10] * lz + ez, ny = B[i + 2] / 127.5 - 1, h = y - F;
    /* the player's own hands and the controller do not belong to the house */ if ((hand0.ok && hypot(hand0.g.x - x, hand0.g.y - y, hand0.g.z - z) < .3) || (hand1.ok && hypot(hand1.g.x - x, hand1.g.y - y, hand1.g.z - z) < .3)) continue;
    if (search) { /* at which height does most of what faces up lie, below the head? */ if (ny > .88 && y < ey - .55 && y > ey - 2.6) { const k = floor((b.ref - y) * 100); if (k >= 0 && k < 300) b.bins[k] += d * d; } if (!ROOM.floorKnown) continue; }
    const c = cell(x, z); if (c < 0) continue;
    if (h < .12 && h > -.15) { if (ny > .6) { if (once.flat[c] !== id) { once.flat[c] = id; if (ROOM.flat[c] < 2 && ++ROOM.flat[c] > 1) ROOM.open[c] = 1; } /* floor under a table is still under a table */ if (ny > .9 && d < 3) { b.count++; b.fy = (b.fy === undefined ? h : b.fy) * .998 + h * .002; } } }
    else if (h < -.25) { if (h > -3.4 && d < 3.6 && ny > .6 && once.deep[c] !== id) { once.deep[c] = id; ROOM.falls(x, z); } }
    else if (h > .12 && h < 2.05) {
      const up = d < 2.5 ? 34 : 24; if (ROOM.walk[c] < 201 || b.n % 3 === 0) { ROOM.high[c] = round(h * 100); if (once.seen[c] !== id) { once.seen[c] = id; const s = ROOM.seen[c]; ROOM.seen[c] = min(249, s + up); if (s <= 90 && s + up > 90) ROOM.dirty = true; settle(c); } if (h > 1.15 && once.tall[c] !== id) { once.tall[c] = id; ROOM.tall[c] = min(249, ROOM.tall[c] + up); } }
      if (ny > .9 && h > .3 && h < 1.2) ROOM.top[c] = round(h * 100); else if (ROOM.top[c] && ny < .3) ROOM.top[c] = 0;
      if (abs(ny) < .2 && h > .35 && d < 4.2 && random() < .4) { const a = (B[i + 3] / 255 - .5) * TAU; ROOM.keep(new V3(x, y, z), new V3(sin(a), 0, cos(a))); }
    }
    /* between the eye and the point there is nothing. Only a look that goes through the thing itself, a little under its top, says that it has gone: one that passes over a table says nothing about the table */
    if (b.i % 4 === 0) { const L = hypot(x - ex, z - ez), n = floor(L / .13); for (let k = 3; k < n - 1; k++) { const q = k / n, yy = ey + (y - ey) * q - F; if (yy > 1.9 || yy < .1) continue; const g = cell(ex + (x - ex) * q, ez + (z - ez) * q); if (g < 0) break; const under = ROOM.high[g] - yy * 100; if (!ROOM.seen[g] || under < 2 || under > 14 || once.free[g] === id) continue; once.free[g] = id; ROOM.seen[g] = max(0, ROOM.seen[g] - 20); if (yy > 1.15) ROOM.tall[g] = max(0, ROOM.tall[g] - 20); settle(g); } }
  }
  if (b.i >= SW * SH) { ROOM.dirty = true; b.here = b.count; b.count = 0; if (search) { const y = lowest(); if (y !== undefined) { if (!ROOM.floorKnown) ROOM.foundFloor(y); else { b.level = y; b.asks = false; } } } else if (b.fy !== undefined && abs(b.fy) > .02 && abs(b.fy) < .12) { ROOM.floor += b.fy * .2; b.fy *= .8; } }
};
/* tables face up as well: the floor is the lowest height that has a good share of all */
const lowest = () => { const H = SEE.bins; let sum = 0, best = 0; const S = i => (H[i - 2] || 0) + (H[i - 1] || 0) + H[i] + (H[i + 1] || 0) + (H[i + 2] || 0); for (let i = 0; i < 300; i++) { sum += H[i]; best = max(best, S(i)); } if (sum < 90 || SEE.n - SEE.from < 4) return undefined; let at = -1; for (let i = 297; i > 55; i--) if (S(i) > best * .35) { at = i; while (at > 56 && S(at - 1) > S(at)) at--; break; } return at > 0 ? SEE.ref - (at + .5) / 100 : undefined; };
