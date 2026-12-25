/* 6. The page around the scene: words, trail map, today's pDoom reading, and clicks for the site stats. */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
// the reading from the day the page was built stands in until today's arrives, but only for two days: old numbers are never shown as the latest
const Today = { doom: READING.doom, dawn: READING.dawn, fresh: Date.now() - Date.parse(READING.date) < 2 * 864e5 };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const Page = {
  s: 0, at: 0, step: 800, top: 0, stops: [],
  init() {
    this.walk = $('#walk'); this.stage = $('.stage'); this.words = $('.words'); this.stops = $$('.stop'); this.marks = $$('.trail a'); this.trail = $('.trail'); this.poke = $('.poke');
        // each stop's address becomes a point further down the page
    this.stops.forEach((el, i) => { const a = document.createElement('span'); a.className = 'mark'; a.id = el.id; a.style.setProperty('--i', i); el.removeAttribute('id'); this.walk.append(a); el.addEventListener('focusin', () => { if (Math.abs(this.raw() - i) > .45) this.go(i); }); });
    this.poke.addEventListener('click', () => { Cast.jump(); window.njStat && njStat('home/hop', 'Home: made him hop'); });
    addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName)) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, i = this.raw(); if (d && i < STOPS - .4) { e.preventDefault(); this.go(clamp(Math.round(i) + d, 0, STOPS - 1)); } });
    document.addEventListener('click', e => { const a = e.target.closest('a[data-stat]'); if (a && window.njStat) njStat('home/' + a.dataset.stat, 'Home: ' + a.dataset.stat); });
    this.goggles();
    if (location.hash && document.getElementById(location.hash.slice(1))) requestAnimationFrame(() => document.getElementById(location.hash.slice(1)).scrollIntoView());
    this.reading();
  },
  // in a headset's own browser, or on a computer with one plugged in, the buttons open the games; everywhere else they send them to a Meta Quest. A page that was sent opens at its stop
  goggles() {
    const root = document.documentElement, on = () => root.classList.add('worn'); if (/OculusBrowser|\bQuest\b|Pico|Wolvic/i.test(navigator.userAgent)) on(); else if (navigator.xr && matchMedia('(hover: hover) and (pointer: fine)').matches) navigator.xr.isSessionSupported('immersive-vr').then(v => { if (v) on(); }, () => {});
    if (location.protocol === 'https:' && location.hostname !== 'nomadjackalope.io') $$('a[data-send]').forEach(a => { a.href = 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(location.origin + a.dataset.send); });
    const m = document.getElementById('vr'); if (m && !location.hash && /[?&]headset\b/.test(location.search)) requestAnimationFrame(() => m.scrollIntoView());
  },
  go(i) { const m = $$('.mark')[i]; if (m) scrollTo({ top: this.top + i * this.step, behavior: still.matches ? 'auto' : 'smooth' }); },
  raw() { return clamp((scrollY - this.top) / this.step, 0, STOPS - 1); },
  // the walk slows near each stop so there is time to read
  pace(s) { const i = Math.floor(s), u = s - i; return i + u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * .82; },
  follow(dt) {
    const r = this.raw(), want = still.matches ? Math.round(r) : this.pace(r), d = want - this.s; this.s = still.matches || Math.abs(d) < .0006 ? want : this.s + d * (1 - Math.exp(-dt * 11));
    const n = Math.round(r); if (n !== this.at || !this.started) { this.started = 1; this.at = n; this.stops.forEach((el, i) => el.classList.toggle('on', i === n)); this.marks.forEach((el, i) => { el.toggleAttribute('data-on', i === n); if (i === n) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current'); el.toggleAttribute('data-past', i < n); }); }
    const at = (r / (STOPS - 1)).toFixed(4); if (at !== this.was) this.trail.style.setProperty('--at', this.was = at);
    if (Cast.box) { const b = Cast.box, k = this.scale, m = `translate(${b[0] * k}px,${b[1] * k}px)`; if (m !== this.spot) { this.poke.style.transform = this.spot = m; this.poke.style.width = b[2] * k + 'px'; this.poke.style.height = b[3] * k + 'px'; } }
  },
  say() { $$('[data-latest]').forEach(e => { e.hidden = !Today.fresh; }); $$('[data-doom]').forEach(e => { e.textContent = Today.doom + '%'; }); $$('[data-dawn]').forEach(e => { e.textContent = Today.dawn + '%'; }); },
  async reading() {                    // pDoom publishes a small file every morning
    try {
      const d = await (await fetch('https://ddewaide.github.io/pdoom-data/api/today.json')).json(), f = v => (Math.round(v * 10) / 10).toFixed(1); if (!d.doom || !d.dawn || !/^\d{4}-\d\d-\d\d$/.test(d.date) || !isFinite(d.doom.percentage) || !isFinite(d.dawn.percentage)) return;
      Today.doom = f(d.doom.percentage); Today.dawn = f(d.dawn.percentage); Today.fresh = true; this.say(); if (d.date === READING.date) return;
      for (const n of ['doom', 'dawn']) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = `https://ddewaide.github.io/pdoom-data/cards/${n}-card-${d.date}.png`; await im.decode(); const c = this.crop(im); Pics[n] = [c, false]; texture(c, false, n); }
    } catch (e) { /* offline or blocked */ }
  },
  crop(im) { const c = document.createElement('canvas'), k = im.width / 1024; c.width = 90; c.height = 74; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 4 * k, 76 * k, 1016 * k, 866 * k, 0, 0, 90, 74); return c; }
};
