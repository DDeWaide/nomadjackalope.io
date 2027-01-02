/* ---------- The pictures in the field book ----------
   What you were looking at when you came across a thing is kept with its entry: a small picture (512 by 384), drawn once more for that from where your eyes are. It looks the way the head
   looks, turned toward the thing where its place is known, and brings it nearer when it is far off. The sign, the book and the blinders hang before the head and are no part of the land:
   they are left out. Asked for by Damon on December 31, 2026 ("Yes please build"), after the review found that the game gave a player's hands nothing to do but reach for the headset's
   own screenshot buttons.
   - One picture for each of the 72 entries, taken once. A thing that stands in the book from an earlier visit without a picture gets one the next time it is looked at.
   - It is drawn before the eyes get theirs, like the shadows (25_shadow.js), and never between them. Its points are asked back from the chip through a buffer of the chip's own, and
     fetched a few pictures later, when the chip says it has got that far: nothing waits for it. Should that fail twice, they are read at once instead; should that fail too, or anything
     here throw, there are no pictures for the rest of the visit and the game goes on (BL.fault says so on the front page).
   - Nothing may be drawn that the eyes' own picture leaves out, so the picture stays inside what is laid out for the eyes (view.wide in 40_plants.js), and it is never finer than about
     one and a half times what a headset's eye sees: plants, ground and animals are only as fine as the eyes need them.
   - The pictures are kept in this browser beside the book (IndexedDB "bl-album", some 40 KB each as JPEG) and go nowhere. Emptying the book empties them. With ?fresh=1 they live in
     memory only; ?album=0 takes no pictures at all, ?album=sync reads them at once. test/album.py looks at all of it */
const album = BL.album = { on: BL.q.get('album') !== '0' && !PR, sync: BL.q.get('album') === 'sync', W: 512, H: 384, has: {}, doing: {}, early: {}, asks: [], pend: null, raw: null, rt: null, next: 0, used: 0, rev: 0, seen: 0, bad: 0, n: 0, last: null };
/* how large a thing is, in metres: that much and a little more is brought into the picture. What lies about (46_finds.js) says its own size */
const SIZE = { bison: 3.2, calf: 1.3, bull: 6, wallow: 3.5, coyote: 1.3, lion: 2.2, porcupine: .8, pdog: .5, alarm: 3, ram: 1.8, deer: 2, prong: 1.7, kin: .7, dance: 7, eagle: 2.2, vulture: 2, lark: .3, bluebird: .25, owl: .3, turkey: 1.2, magpie: .6, rattler: .9, butterfly: .12, ferret: .6, badger: 1,
  sleigh: 14, sign: .5, stem: .2, returned: 2.5, hat: .5, ring: 4.2, hare: 170, devil: 14, nests: 3, hanger: 6, hoodoo: 4, house: 8, lights: 40 };
/* where the picture is what the head looks at, it takes in 60 degrees from top to bottom; of the sky and of the lights more */
const WIDE = { lights: 76, stars: 70, aurora: 72, meteor: 70, storm: 68, bolt: 68, bow: 68, first: 66, sunup: 66, edge: 68, table: 66, mark: 74 };

/* ---- the shelf: where the pictures lie. What was taken on this visit is held in memory as well, so a slow or missing disk loses nothing while the page is open */
const shelf = { db: null, mem: new Map() };
const shelfDo = (mode, f) => new Promise(ok => { if (!shelf.db) return ok(undefined); try { const t = shelf.db.transaction('p', mode), r = f(t.objectStore('p')); if (mode === 'readonly') { r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); } else { t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); } } catch (e) { ok(undefined); } });
album.openShelf = async () => { if (!album.on || BL.apart || !window.indexedDB) return; try {
  const db = await asked(Object.assign(indexedDB.open('bl-album', 1), { onupgradeneeded() { this.result.createObjectStore('p'); } })); if (!db) return; shelf.db = db;
  /* a picture whose entry is gone (the book was emptied elsewhere) goes too */
  for (const k of await shelfDo('readonly', s => s.getAllKeys()) || []) { if (book.got[k]) album.has[k] = 1; else shelfDo('readwrite', s => s.delete(k)); } for (const [k, v] of shelf.mem) shelfDo('readwrite', s => s.put(v, k)); album.rev++; BL.pageStep && BL.pageStep();
} catch (e) { console.warn('album', e); } };
album.get = async id => { const m = shelf.mem.get(id) || await shelfDo('readonly', s => s.get(id)); return m && m.data ? new Blob([m.data], { type: m.type || 'image/jpeg' }) : null; };
/* the entries that have a picture, in the order they were found */
album.list = () => Object.keys(album.has).filter(id => book.got[id]).sort((a, b) => book.got[a].t - book.got[b].t);
/* a picture ready to be laid on the book's page. Nothing at first: it is fetched and unpacked beside the game, and the page is drawn again when it is there. The last fourteen are kept at hand */
const shown = new Map(); let seenAt = 0;
const arrived = () => { clearTimeout(seenAt); seenAt = setTimeout(() => { album.seen++; }, 50); };     /* five that come within a moment make one new page, not five */
album.image = id => { const c = shown.get(id); if (c) { c.at = performance.now(); return c.im; } const o = { im: null, at: performance.now() }; shown.set(id, o);
  album.get(id).then(b => { if (!b) return null; if (window.createImageBitmap) return createImageBitmap(b); return new Promise(ok => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); ok(null); }; im.src = u; }); })
    .then(im => { if (!im) return; if (shown.get(id) !== o) { im.close && im.close(); return; } o.im = im; arrived(); if (shown.size > 14) { let old = null; for (const [k, v] of shown) if (v.im && k !== id && (!old || v.at < shown.get(old).at)) old = k; if (old) { const v = shown.get(old); v.im.close && v.im.close(); shown.delete(old); } } }).catch(() => { });
  return null; };
/* emptied together with the book */
album.clear = () => { album.has = {}; album.doing = {}; album.early = {}; album.asks.length = 0; album.last = null; shelf.mem.clear(); for (const o of shown.values()) if (o.im && o.im.close) o.im.close(); shown.clear(); album.rev++; shelfDo('readwrite', s => s.clear()); };

/* ---- asking for one. at: where the thing is (x, z, and y if it is known; r: its size), or nothing: then it is what the head looks at. old: it stood in the book already (true: and the sign says that it has a picture now).
   early: its entry comes a moment later (the lights, a falling star), and the picture is held for it. wait: seconds until it is taken */
album.lacks = id => album.on && !album.has[id] && !album.doing[id] && !album.early[id];
album.ask = (id, at, old, early, wait = 0) => { if (!album.lacks(id) || album.asks.length > 4 || !BOOK[id]) return false; album.doing[id] = 1; let to = null;
  /* a place that the land hides is no help: then the picture is what the head looks at */
  if (at && at.x !== undefined) { const y = at.y === undefined ? W.ground(at.x, at.z, 1) + 1 : at.y; if (at.clear || BL.clear(at.x, y + .12, at.z)) to = { x: at.x, y, z: at.z, r: SIZE[id] || at.r || .5 }; }
  album.asks.push({ id, old, early: !!early, t: BL.now + wait, at: to }); return true; };
/* is one to be taken with this picture? Not in the dark between two places, not in the white of the lights, not while the headset is off the head; and one that has waited too long
   shows something else by now, so it is let go: the next look at the thing asks again */
album.due = off => { if (!album.on || !album.asks.length) return null; const a = album.asks[0]; if (BL.now - a.t > 2.5) { album.asks.shift(); delete album.doing[a.id]; return null; }
  if (off || album.pend || album.raw || BL.now < a.t || BL.now < album.next || me.veil > .02 || me.white > .02) return null; album.asks.shift(); return a; };

/* ---- the lens: at the eyes, level, looking where the head looks. C: how far from the head's own line anything is laid out at all, less what the lists may be behind (4 degrees) */
const lens = new THREE.PerspectiveCamera(50, album.W / album.H, .1, 30000), _lf = new V3(), _ld = new V3(), _lu = new V3(), _lt = new V3(), _lm = new M4();
const aim = a => { const f = _lf.set(0, 0, -1).applyQuaternion(head.q).applyAxisAngle(UPY, me.yaw), d = _ld.copy(f), dg = Math.hypot(1, lens.aspect), half = v => Math.atan(Math.tan(v / 2) * dg), C = clamp(Math.acos(clamp(view.wide, -1, 1)) - .10, .35, 1.3); let fov = (WIDE[a.id] || 60) * DEG; if (a.same) return lens.fov * DEG;     /* for tests: once more exactly as the last one */
  if (a.at) { const q = a.at, dx = q.x - eyeP.x, dy = q.y - eyeP.y, dz = q.z - eyeP.z, far = Math.hypot(dx, dy, dz) + 1e-6, off = Math.acos(clamp((dx * f.x + dy * f.y + dz * f.z) / far, -1, 1)); let v = clamp(2 * Math.atan((1.6 * q.r + .06 * far) / far), 14 * DEG, 58 * DEG), rot = 0;
    /* turned toward it as far as the land is laid out; if that leaves it near the picture's edge, the picture is taken wider */
    for (let i = 0; i < 6; i++) { rot = Math.min(off, Math.max(0, C - half(v))); if (off - rot < v * .3 || v >= 62 * DEG) break; v = Math.min(62 * DEG, v * 1.25); }
    /* what cannot be brought into the picture at all (it is behind you) changes nothing: then it is what you were looking at */
    if (off - rot < v * .42) { fov = v; if (rot > 1e-4) { const t = rot / off, s = Math.sin(off), k0 = Math.sin((1 - t) * off) / s, k1 = Math.sin(t * off) / s; d.set(f.x * k0 + dx / far * k1, f.y * k0 + dy / far * k1, f.z * k0 + dz / far * k1).normalize(); } } }
  fov = Math.min(fov, 2 * Math.atan(Math.tan(C) / dg));
  /* straight up or down there is no level horizon: there the head's own up counts */
  _lu.set(0, 1, 0); if (Math.abs(d.y) > .92) _lu.applyQuaternion(head.q).applyAxisAngle(UPY, me.yaw);
  lens.position.set(eyeP.x - BL.org.x, eyeP.y, eyeP.z - BL.org.z); lens.quaternion.setFromRotationMatrix(_lm.lookAt(lens.position, _lt.copy(lens.position).add(d), _lu)); lens.fov = fov / DEG; lens.near = cam.near; lens.far = cam.far; lens.updateProjectionMatrix(); return fov; };
/* what it is drawn on: soft edges by samples, as the eyes' own picture has them (the leaves count on that), and in every other respect like a headset's picture, so that no shader is
   made a second time for it. The samples are kept in plain buffers and brought together afterwards, the way every chip knows */
const target = () => { if (!album.rt) { const r = BL.renderer, rt = album.rt = new THREE.WebGLRenderTarget(album.W, album.H, { samples: 4, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, colorSpace: r.outputColorSpace }), p = r.properties.get(rt); rt.isXRRenderTarget = true; p.__ignoreDepthValues = true; p.__useRenderToTexture = false; } return album.rt; };

/* ---- the picture is taken. back: what was being drawn to, and is again afterwards */
album.shoot = (r, back, a) => { const gl = BL.gl, xr = r.xr.enabled, ac = r.autoClear, vis = [shell.visible, sign.mesh.visible, book.mesh.visible, menu.mesh.visible], st = starPts && starPts.material.uniforms.uPx, mo = visit.motes && visit.motes.material.uniforms.uPx, was = [st && st.value, mo && mo.value];
  try { const rt = target(), w = rt.width, h = rt.height, fov = aim(a); shell.visible = sign.mesh.visible = book.mesh.visible = menu.mesh.visible = false;
    /* stars and the motes of the lights are points of so many dots: here they are sized for this picture */
    if (st) st.value = 1; if (mo) mo.value = h / (2 * Math.tan(fov / 2));
    r.xr.enabled = false; r.autoClear = true; r.setRenderTarget(rt); r.render(BL.scene, lens);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(rt).__webglFramebuffer);
    if (album.sync) { const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); album.raw = { a, px, w, h }; }
    else { const pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); album.pend = { a, pbo, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), w, h, n: 0 }; }
  } catch (e) { album.fail(a, e, true); }
  finally { shell.visible = vis[0]; sign.mesh.visible = vis[1]; book.mesh.visible = vis[2]; menu.mesh.visible = vis[3]; if (st) st.value = was[0]; if (mo) mo.value = was[1]; r.xr.enabled = xr; r.autoClear = ac; r.resetState(); r.setRenderTarget(back); }
  album.next = BL.now + .35; album.used = BL.now; meter.busy = true; };     /* busy: a picture that comes late because of this says nothing about how hard the land is to draw */
/* after the eyes have theirs: has the chip got as far as the picture? Then it is fetched, and with the next picture it is developed */
album.step = () => { if (!album.on) return; const gl = BL.gl, p = album.pend;
  try { if (p) { if (!p.n++) gl.flush(); else { const s = gl.clientWaitSync(p.sync, 0, 0); if (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED) { const px = new Uint8Array(p.w * p.h * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, p.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteSync(p.sync); gl.deleteBuffer(p.pbo); album.pend = null; album.raw = { a: p.a, px, w: p.w, h: p.h }; }
        else if (s === gl.WAIT_FAILED || p.n > 240) { gl.deleteSync(p.sync); gl.deleteBuffer(p.pbo); album.pend = null; album.fail(p.a, 'the picture did not come back from the chip'); } } }
    else if (album.raw) { const q = album.raw; album.raw = null; develop(q); }
    /* the sheet it is drawn on is given back when no find has come for a minute */
    else if (album.rt && !album.asks.length && BL.now - album.used > 60) { album.rt.dispose(); album.rt = null; }
  } catch (e) { album.pend = album.raw = null; album.fail(p && p.a, e, true); } };
/* the darkroom: the chip hands its lines over from the bottom up, and says nothing reliable about how solid a point is. A picture whose points are all alike was never drawn */
let dark = null; try { if (window.OffscreenCanvas && new OffscreenCanvas(1, 1).getContext('2d')) dark = new OffscreenCanvas(album.W, album.H); } catch (e) { } if (!dark) dark = document.createElement('canvas');
const develop = q => { const { px, w, h, a } = q, row = w * 4; if (dark.width !== w || dark.height !== h) { dark.width = w; dark.height = h; } const g = dark.getContext('2d'), im = g.createImageData(w, h), d = im.data; let lo = 255, hi = 0;
  for (let j = 0; j < h; j++) d.set(px.subarray((h - 1 - j) * row, (h - j) * row), j * row); for (let i = 3; i < d.length; i += 4) d[i] = 255; for (let i = 0; i < d.length; i += 244) for (let c = 0; c < 3; c++) { const v = d[i + c]; if (v < lo) lo = v; if (v > hi) hi = v; }
  if (hi - lo < 2) { album.fail(a, 'the picture came back empty'); return; } g.putImageData(im, 0, 0);
  /* packed as JPEG beside the game where the browser can do that; a canvas of the page's own packs between two pictures, on the page's time */
  const packed = b => { if (!b) { album.fail(a, 'the picture could not be packed'); return; } b.arrayBuffer().then(data => album.keep(a, { t: Date.now(), w, h, type: b.type, data })).catch(e => album.fail(a, e)); };
  if (dark.convertToBlob) dark.convertToBlob({ type: 'image/jpeg', quality: .86 }).then(packed, e => album.fail(a, e)); else dark.toBlob(packed, 'image/jpeg', .86); };
/* kept: in memory, on the disk, and the book knows. One taken ahead of its entry waits for it */
album.keep = (a, rec) => { delete album.doing[a.id]; album.bad = 0; album.n++; if (a.mark) { tour.picture(a.mark, rec); return; } if (!book.got[a.id]) { if (a.early) album.early[a.id] = rec; return; } album.shelve(a.id, rec); if (a.old) book.last = a.id; if (a.old === true && BL.ready) { BL.say(BOOK[a.id][1] + '  \u00b7  a picture for your field book', 3); } };
album.shelve = (id, rec) => { shelf.mem.set(id, rec); shelfDo('readwrite', s => s.put(rec, id)); album.has[id] = 1; delete album.early[id]; album.last = id; album.rev++; BL.pageStep && BL.pageStep(); };
/* its entry has come */
album.adopt = id => { const rec = album.early[id]; if (rec) album.shelve(id, rec); return !!rec; };
/* it went wrong. hard: something threw, and no more are tried. Otherwise the second time in a row the points are read at once, and the fourth time it is given up */
album.fail = (a, e, hard) => { if (a) delete album.doing[a.id]; album.bad++; if (hard || album.bad >= 4) { album.on = false; album.asks.length = 0; album.doing = {}; } else if (album.bad >= 2) album.sync = true; BL.fault('picture', e); };
album.lens = lens; album.openShelf();
