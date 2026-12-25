/* ---------- A present never lands where he cannot get at it ----------
   Some presents fall out of a tree with the tree, and now and then one came to lie in the middle of a boulder: he walked up to the stone and stood
   there. (A test player did so for eleven minutes.) It rolls off to the side it was nearer to. */
{ const hide0 = hide; hide = (x, z) => { for (let n = 0; n < 4; n++) { let free = true; for (const q of forest.solids) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), r = q.r + .62; if (d >= r - .001) continue; free = false; const a = d > .02 ? Math.atan2(dz, dx) : n * 2.4; x = q.x + Math.cos(a) * r; z = q.z + Math.sin(a) * r; } if (free) break; } return hide0(x, z); }; }
