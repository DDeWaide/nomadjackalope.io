/* ---------- The scout: which block of a zip code has the most street photos? He works beside the page (scout.js, from _cryptids/street), so the hall never stutters.
   What he finds is kept in this browser for a month, and the first zip codes come with the page (data/spots.json) ---------- */
CZ.scout = (() => {
  const wait = new Map(), MONTH = 2.6e9, V_ = 2; let W = null, n = 0, given = null;
  /* the counter of the photo library stands in the same house as the rooms */
  const base = () => (CZ.net && CZ.net.url || '').replace(/^ws/, 'http'), fail = t => { for (const w of wait.values()) w.no(new Error(t)); wait.clear(); if (W) W.terminate(); W = null; };
  const hire = () => { W = new Worker('scout.js?v=' + CZ.stamp); W.onmessage = m => { const d = m.data, w = wait.get(d.n); if (!w) return; if (d.say) { w.say(d.say); return; } wait.delete(d.n); if (d.bad) w.no(new Error(d.bad)); else w.ok(d.done); }; W.onerror = e => fail('the scout fell over: ' + (e.message || '')); };
  const kept = async zip => { if (!given) given = await CZ.file('spots.json', 'json').catch(() => ({})); if (given[zip] && given[zip].built) return given[zip]; /* a block that was measured and built by hand comes first */ const s = CZ.store.get('spots', {})[zip]; if (s && s.v === V_ && Date.now() - s.on < MONTH) return s; return given[zip] || null; };
  const keep = (zip, s) => { const all = CZ.store.get('spots', {}); delete all[zip]; all[zip] = Object.assign({ v: V_, on: Date.now() }, s, { shots: undefined }); const k = Object.keys(all); while (k.length > 16) delete all[k.shift()]; CZ.store.set('spots', all); };
  const find = (job, say) => new Promise((ok, no) => { const u = base(); if (!u) { no(new Error('no library')); return; } if (!W) hire(); const i = ++n, t = setTimeout(() => { if (wait.has(i)) { wait.delete(i); no(new Error('the scout took too long')); } }, 75000); wait.set(i, { say, ok: r => { clearTimeout(t); if (!r.none) keep(job.zip, r); ok(r); }, no: e => { clearTimeout(t); no(e); } }); W.postMessage({ n: i, job, base: u }); });
  return { base, kept, find, get busy() { return wait.size; } };
})();
