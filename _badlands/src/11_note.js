/* ---------- The notebook that outlives a crash ----------
   On December 26, 2026 a headset stopped answering, and nothing was left to say where. So the page writes down what it is about to do before every step of the loading, and every three seconds what it is
   doing, through to the disk (IndexedDB, durability strict: localStorage may keep a line back for seconds, and a browser that is killed loses it). If the next visit finds a line that nobody closed, that is
   where the last one stopped. It is shown under My sessions, stays in this browser and goes nowhere */
const note = BL.note = { db: null, stops: [], ended: false, id: Date.now().toString(36) };
const asked = r => new Promise(ok => { r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); });
BL.jot = (at, more) => { if (!note.db || note.ended) return Promise.resolve(); return new Promise(ok => { try { const t = note.db.transaction('n', 'readwrite', { durability: 'strict' }); t.objectStore('n').put(Object.assign({ id: note.id, build: BL.stamp, when: Date.now(), at }, more), 'now'); t.oncomplete = t.onerror = t.onabort = () => ok(); setTimeout(ok, 400); } catch (e) { ok(); } }); };
BL.openNote = async () => { if (BL.q.get('fresh')) return; try {
  note.db = await Promise.race([asked(Object.assign(indexedDB.open('bl', 1), { onupgradeneeded() { this.result.createObjectStore('n'); } })), new Promise(ok => setTimeout(() => ok(null), 1500))]); if (!note.db) return;
  const s = note.db.transaction('n').objectStore('n'), [was, stops] = await Promise.all([asked(s.get('now')), asked(s.get('stops'))]); note.stops = Array.isArray(stops) ? stops : []; let shut = 0; try { shut = +localStorage.getItem('bl:shut') || 0; } catch (e) { }
  if (was && was.at !== 'closed' && !(shut >= was.when)) { note.stops.unshift(was); note.stops.length = Math.min(note.stops.length, 5); const t = note.db.transaction('n', 'readwrite').objectStore('n'); t.put(note.stops, 'stops'); t.put({ at: 'closed', when: Date.now() }, 'now'); }
} catch (e) { console.warn('notebook', e); } };
/* leaving in peace: the page is closed, or put away. A browser may close a page that is put away without a word */
const shutNote = () => { try { localStorage.setItem('bl:shut', String(Date.now())); } catch (e) { } BL.jot('closed'); };
addEventListener('pagehide', () => { shutNote(); note.ended = true; }); addEventListener('pageshow', () => { note.ended = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden && !BL.xr) shutNote(); });
/* a sign of life every three seconds */
let jotAt = 0, jotN = 0; BL.jotStep = () => { const now = performance.now(); if (now - jotAt < 3000) return; const f = jotAt ? Math.round((BL.frameN - jotN) * 1000 / (now - jotAt)) : 0, m = BL.me; jotAt = now; jotN = BL.frameN; BL.jot((BL.xr ? 'in the headset' : 'on the page') + (BL.tour && BL.tour.on ? ', tour' + (BL.tour.s ? ': ' + BL.tour.s.id + (BL.tour.dark ? ', in the dark' : '') : '') : ''), { fps: f, x: Math.round(m.x), z: Math.round(m.z), size: m.size, clock: BL.clock().replace(/ +/g, ' '), calls: BL.drawn.calls }); };
