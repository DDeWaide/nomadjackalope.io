/* ---------- The page before the headset, and a PC's own screen while it is on ---------- */
{ const $$ = i => document.getElementById(i), cv = $$('c'), vr = $$('vr'), look = $$('look'), note = $$('note'), hud = $$('hud'), MUS = document.body.dataset; let can = null, going = false, bad = '', tuneOn = true, actx = null, vol = null, srcN = null, busy = false;
  try { tuneOn = localStorage.getItem('bl:music') !== '0'; } catch (e) { }
  const touch = 'ontouchstart' in window && !/Windows|Macintosh|X11/i.test(navigator.userAgent), lock = () => { vr.disabled = going || !BL.ready; look.disabled = !BL.ready; };
  /* the music starts with the first press of a button, as browsers ask, and M (or the right stick pressed) turns it off and on */
  /* The piece is a round. The file holds half a second before it and after it, so the loop can be cut exactly and no gap is heard */
  BL.tune = async () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!actx) { actx = new AC(); vol = actx.createGain(); vol.gain.value = 0; vol.connect(actx.destination); } if (actx.state === 'suspended') actx.resume().catch(() => { }); BL.wakeEar && BL.wakeEar(actx);
    if (!srcN && !busy && tuneOn && MUS.music) { busy = true; try { const buf = await actx.decodeAudioData(await (await fetch(MUS.music)).arrayBuffer()), s = actx.createBufferSource(), lead = +MUS.lead; s.buffer = buf; s.loop = true; s.loopStart = lead; s.loopEnd = lead + (+MUS.loop); s.connect(vol); s.start(0, lead); srcN = s; } catch (e) { console.warn('music', e); } busy = false; }
    BL.tuneLevel(); };
  /* it steps back while the visitors sing */
  BL.tuneLevel = () => { if (vol) vol.gain.setTargetAtTime(tuneOn ? .85 * (1 - (BL.hushed || 0)) : 0, actx.currentTime, 1.2); }; setInterval(() => BL.tuneLevel(), 700);
  BL.music = () => { tuneOn = !tuneOn; try { localStorage.setItem('bl:music', tuneOn ? '1' : '0'); } catch (e) { } if (MUS.music) { BL.tune(); BL.say(tuneOn ? 'Music on' : 'Music off', 2.5); } else BL.say('This build has no music yet', 3); };
  const go = async () => { bad = ''; going = true; lock(); BL.tune(); try { await BL.enter(); } catch (e) { bad = 'The headset did not start: ' + (e && e.message || e); console.error(e); } going = false; BL.pageStep(); };
  vr.onclick = go;
  look.onclick = () => { document.body.classList.add('look'); cv.focus(); if (!touch && cv.requestPointerLock) cv.requestPointerLock(); BL.tune(); };
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !BL.xr && !touch) document.body.classList.remove('look'); });
  const ask = async () => { if (!navigator.xr) return false; const v = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); vr.hidden = !v; return v; };
  /* no headset here: the page can be sent to one. Meta's own link opens it in the Quest's browser */
  const send = $$('send'), quest = v => { send.hidden = !(v === false && location.protocol === 'https:'); if (!send.hidden) send.href = 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(location.origin + location.pathname); };
  /* which part of the year to come in at */
  const days = [...document.querySelectorAll('.when button')], part = () => { const d = sky.doy, k = days.reduce((q, b) => { const e = x => { const v = Math.abs(x.dataset.day - d); return Math.min(v, 365 - v); }; return e(b) < e(q) ? b : q; }, days[0]); for (const b of days) { b.setAttribute('aria-pressed', b === k ? 'true' : 'false'); b.disabled = !BL.ready; } }; for (const b of days) b.onclick = () => { BL.toDay(+b.dataset.day); part(); if (BL.keep) BL.keep(); };
  BL.hud = lines => { hud.textContent = lines ? lines.join('\n') : ''; hud.hidden = !lines; };
  BL.pageStep = () => { lock(); part(); if (BL.dead) { note.textContent = BL.dead; vr.hidden = look.hidden = true; return; } if (bad) { note.textContent = bad; return; }
    note.textContent = !BL.ready ? (BL.loading || 'Reading the map') + ' ...' : can ? 'The land is ready. Put the headset on, then press Enter VR.' : can === false ? 'The land is ready. No headset was found here. Send the page to a Quest, link a headset to this PC and load the page again, or look around on this screen.' : 'The land is ready.'; };
  BL.pageLog = () => { const e = $$('log'); e.hidden = !BL.faults.length; e.textContent = BL.faults.slice(0, 3).map(s => 'Error in ' + s + ', build ' + BL.stamp).join('  |  '); mineStep(); };
  /* the last sessions, in letters large enough to be read (and photographed) in a headset: the recorded minutes, then every minute of the last four visits with the
     headset on. They are kept in this browser and go nowhere. Players see the button only once they have recorded a minute; on a test address it is there after any visit */
  const mine = $$('mine'), visits = $$('visits'), told = $$('told'), tests = /\.workers\.dev$|^localhost$|^127\./.test(location.hostname) || BL.q.get('log') !== null;
  const kept = () => { try { const l = JSON.parse(localStorage.getItem('bl:diary') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const day = w => { const d = new Date(w + 'Z'); return isNaN(d) ? String(w) : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
  const mineStep = () => { mine.hidden = !(meter.log.length || tests && kept().length); };
  const put = (tag, text, to) => { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; }, sheet = (head, rows) => { const t = put('table', '', told), line = (cells, tag) => { const r = t.insertRow(); for (const c of cells) put(tag, c, r); }; line(head, 'th'); for (const r of rows) line(r, 'td'); };
  const LINE = /^([\d.]+) of (\d+), missed ([\d.]+), beats ([\d/]+), worst (\d+), page ([\d.]+) to ([\d.]+), card ([\d.]+)(?: to ([\d.]+))?, size ([\d.]+), (\d+) calls, at (-?\d+,-?\d+), (\w+), (.*)$/;
  const lineOf = (s, i) => { const m = LINE.exec(s); return m ? [i + 1, `${m[1]} of ${m[2]}`, m[3] + ' %', m[5] + ' ms', `${m[6]} to ${m[7]}`, +m[8] ? m[8] + (m[9] ? ' to ' + m[9] : '') : 'not told', Math.round(m[10] * 100) + ' %', m[11], m[12].replace(',', ', '), m[13], m[14]] : [i + 1, s]; };
  mine.onclick = () => { told.textContent = '';
    if (meter.log.length) { put('h3', 'Recorded minutes', told); sheet(['', 'A second', 'Missed', 'Slowest', 'Page, ms', 'Chip, ms', 'Picture', 'Draws', 'Triangles', 'Each eye, quality, build'], meter.log.map(o => [day(o.when), `${o.fps} of ${o.rate}`, o.missed + ' %', o.worst + ' ms', o.cpu, o.gpu ? `${o.gpu} to ${o.gpu95}` : 'not told', Math.round((o.view || 1) * 100) + ' %', o.calls, (o.tris / 1e6).toFixed(2) + ' M', `${o.eye}, ${o.tier}${o.shed ? ', thinned ' + o.shed : ''}${o.pair ? ', one walk' : ''}, ${o.way || 'screen'}, ${o.build}`])); }
    for (const v of kept()) { put('h3', `${day(v.when)}, quality ${v.tier}, ${v.way} way${v.pair ? ', one walk' : ''}, build ${v.build}`, told); for (const f of v.faults || []) put('p', 'Error in ' + f, told); sheet(['', 'A second', 'Missed', 'Slowest', 'Page, ms', 'Chip, ms', 'Picture', 'Draws', 'Place', 'You', 'There'], (v.list || []).map(lineOf)); }
    /* where one was last: kept every five seconds, so it also tells where a headset stopped answering */
    try { const o = JSON.parse(localStorage.getItem('bl:at') || 'null'); if (o) put('p', `Last place kept: ${o.x}, ${o.z}, looking ${o.yaw}, hour ${o.hours}, day ${o.doy}, ${o.size}, ${o.walked} m walked${o.build ? ', build ' + o.build : ''}${o.when ? ', ' + day(o.when) : ''}${o.in ? ', in the headset' : ''}`, told); } catch (e) { }
    if (!told.childNodes.length) put('p', 'Nothing yet. A minute in the headset, and it stands here.', told); visits.hidden = false; visits.scrollTop = 0; if (!still) $$('shut').focus(); };
  const shutter = $$('shut'), shut = shutter.onclick = () => { visits.hidden = true; mine.focus(); }; visits.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
  $$('copy').onclick = async () => { const text = JSON.stringify({ build: BL.stamp, recorded: meter.log, visits: kept() }, null, 1); let ok = true; try { await navigator.clipboard.writeText(text); } catch (e) { ok = false; } $$('copy').textContent = ok ? 'Copied' : 'This browser does not allow it'; setTimeout(() => { $$('copy').textContent = 'Copy as text'; }, 2500); };
  BL.pageLog();
  /* ?sessions shows nothing but these numbers and loads no land at all: for a headset that has just stopped answering */
  const still = BL.q.get('sessions') !== null; if (still) { shutter.hidden = true; mine.onclick(); }
  /* a PC's own screen while the headset is on */
  $$('leave').onclick = () => { if (BL.xr) BL.xr.end().catch(() => { }); }; let at = 0, n0 = 0;
  const away = () => { if (!BL.xr) { at = 0; return; } const now = performance.now(), n = BL.heads, wait = now - BL.since; $$('how').textContent = BL.faults.length ? 'Something went wrong. Error in ' + BL.faults[0] : n ? 'It gets ' + (at && now > at ? Math.round((n - n0) * 1000 / (now - at)) + ' pictures a second.' : 'its pictures.') : wait < 8000 ? 'Waiting for the headset to look.' : 'The headset has not asked for a picture yet. Put it on. If it says that the page is not responding, press Leave VR and start again.'; at = now; n0 = n; };
  setInterval(away, 1000); BL.page = ev => { document.body.classList.toggle('in', ev === 'entered'); if (ev === 'entered') { at = 0; away(); BL.say('The left stick moves you where you look. The right stick turns you, and turns the clock', 10); if (tip < 0) { tip = 0; tipAt = BL.now + 14; } } else mineStep(); BL.pageStep(); };
  /* a few more things to know, one at a time, when nothing else is being said */
  const TIPS = ['The left trigger opens your field book', 'The green trail climbs to the table. Stay up there a while', 'Hold the right grip and push the right stick: the days go by, into fall and snow', 'B goes to the next place. Y changes your size']; let tip = -1, tipAt = 0; BL.steps.push(dt => { if (tip < 0 || tip >= TIPS.length || !BL.xr || visit.on || BL.now < tipAt || BL.now < sign.until + .8) return; BL.say(TIPS[tip++], 7); tipAt = BL.now + 20; });
  ask().then(v => { can = v; quest(v); BL.pageStep(); }); if (navigator.xr) navigator.xr.addEventListener('devicechange', () => ask().then(v => { can = v; quest(v); BL.pageStep(); })); setInterval(BL.pageStep, 500); }
