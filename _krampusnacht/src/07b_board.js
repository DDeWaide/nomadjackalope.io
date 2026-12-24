/* ---------- 7b. The board: the fastest nights, kept on the studio's own little server (_api/ in the site repo) ----------
   Only where SCORES is set. If the server does not answer, every button that leads here stays hidden. */
const Board = {
  on: false, run: null, n: 0, t: 0, top: null, of: 0, mine: null, from: null,
  me: (() => { try { return JSON.parse(localStorage.getItem('krampusnacht.board')) || {}; } catch (e) { return {}; } })(),
  keep() { try { localStorage.setItem('krampusnacht.board', JSON.stringify(this.me)); } catch (e) { } },
  clock(t) { const s = t / 100, m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(2).padStart(5, '0'); },
  async call(path, body) { const c = new AbortController(), w = setTimeout(() => c.abort(), 9000); try { const r = await fetch(SCORES + path, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); return Object.assign(await r.json(), { status: r.status }); } finally { clearTimeout(w); } },
  take(d) { this.top = d.top; this.of = d.of; const f = $('fast'), a = d.top[0]; if (a) { const w = document.createElement('span'); w.textContent = a.who; f.replaceChildren('Fastest night: ', w, ' in ' + this.clock(a.t)); } else f.textContent = 'Fastest nights: none yet'; f.hidden = false; },
  async load() { if (!SCORES) return; try { const d = await this.call(''); if (Array.isArray(d.top)) { this.take(d); if (this.on) this.draw(); } } catch (e) { } },
  /* A night that begins gets a stamped ticket. With it the server can tell that a time is not shorter than it could have been. */
  async begin() { this.run = null; const n = ++this.n; if (!SCORES) return; for (const wait of [0, 2, 5, 7]) { await new Promise(r => setTimeout(r, wait * 1000)); if (n !== this.n) return; try { const d = await this.call('/night', {}); if (d.run) { if (n === this.n) this.run = d.run; return; } } catch (e) { } } },
  /* the buttons on the last screen */
  ending(kind, t) {
    const win = kind === 'win' && !!SCORES && !!this.top; this.t = Math.round(t * 100); $('mark').hidden = !(win && this.run); $('fast2').hidden = !this.top || !$('mark').hidden; $('again').className = $('mark').hidden ? 'go' : 'alt';
    if (win && !this.run) $('eText').textContent += ' The board could not be reached, so this time can’t go on it.';
  },
  show(add, from) {
    this.on = true; document.body.classList.add('board'); this.from = from; this.mine = null; $('board').hidden = false; $('bForm').hidden = !add; $('bNote').textContent = ''; $('bAdd').disabled = false; this.draw();
    if (add) { $('bTime').innerHTML = `You took all ${KIDS_TOTAL} in <b>${this.clock(this.t)}</b>`; $('bIni').value = this.me.who || ''; $('bIni').focus(); $('bIni').select(); } else { $('bClose').focus({ preventScroll: true }); this.load(); }
  },
  close() { this.on = false; document.body.classList.remove('board'); $('board').hidden = true; $('bIni').blur(); const f = this.from && !this.from.hidden ? this.from : $('again'); if (f.offsetParent) f.focus({ preventScroll: true }); },
  row(rank, r) { const li = document.createElement('li'); if (r.id === this.me.id) li.className = 'me'; for (const [c, x] of [['rank', rank], ['who', r.who], ['dots', ''], ['time', this.clock(r.t)]]) { const s = document.createElement('span'); s.className = c; s.textContent = x; li.appendChild(s); } return li; },
  draw() { const l = $('bList'), top = this.top || []; l.replaceChildren(...top.map((r, i) => this.row(i + 1, r))); if (this.mine && this.mine.rank > top.length) l.appendChild(this.row(this.mine.rank, this.mine)); if (!top.length) $('bNote').textContent = $('bForm').hidden ? `Nobody is on the board yet. Take all ${KIDS_TOTAL} children before six to be the first.` : ''; },
  async add() {
    const who = $('bIni').value; if (who.length < 3) { $('bNote').textContent = 'Three letters, A to Z.'; $('bIni').focus(); return; } if (!this.me.dev) this.me.dev = Array.from({ length: 12 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.random() * 36 | 0]).join(''); this.me.who = who; this.keep(); $('bAdd').disabled = true; $('bNote').textContent = 'Carving it in';
    let d = {}; try { d = await this.call('', { who, t: this.t, run: this.run, dev: this.me.dev }); } catch (e) { } if (!this.on) return; $('bAdd').disabled = false;
    if (d.status !== 200) { $('bNote').textContent = { rude: 'Pick three other letters.', initials: 'Three letters, A to Z.', ticket: 'This night could not be added.', time: 'This night could not be added.', used: 'This night is already on the board.', 'slow down': 'Too many tries. Wait a minute, then try again.' }[d.error] || 'The board could not be reached. Try again.'; return; }
    this.me.id = d.id; this.keep(); this.mine = { id: d.id, who, t: d.t, rank: d.rank }; this.take(d); $('bForm').hidden = $('mark').hidden = true; $('fast2').hidden = false; $('again').className = 'go'; tellSite('board', 'time added'); this.draw(); const k = d.rank % 100, o = k > 3 && k < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th';
    $('bNote').textContent = (d.t < this.t ? `Your best is still ${this.clock(d.t)}. ` : '') + (d.rank === 1 ? 'You have the fastest night of all.' : `You are ${d.rank}${o} of ${d.of}.`); $('bClose').focus({ preventScroll: true });
  },
};
$('bIni').addEventListener('input', () => { const i = $('bIni'), v = i.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); if (i.value !== v) i.value = v; $('bNote').textContent = ''; });
$('bForm').addEventListener('submit', e => { e.preventDefault(); if (!$('bAdd').disabled) Board.add(); });
$('fast').onclick = () => Board.show(false, $('fast')); $('fast2').onclick = () => Board.show(false, $('fast2')); $('mark').onclick = () => Board.show(true, $('mark')); $('bClose').onclick = () => Board.close(); Board.load();
