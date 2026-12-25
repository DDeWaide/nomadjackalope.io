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
  /* which part of the year to come in at */
  const days = [...document.querySelectorAll('.when button')], part = () => { const d = sky.doy, k = days.reduce((q, b) => { const e = x => { const v = Math.abs(x.dataset.day - d); return Math.min(v, 365 - v); }; return e(b) < e(q) ? b : q; }, days[0]); for (const b of days) { b.setAttribute('aria-pressed', b === k ? 'true' : 'false'); b.disabled = !BL.ready; } }; for (const b of days) b.onclick = () => { sky.doy = +b.dataset.day; sky.rush = .6; BL.anew = true; part(); if (BL.keep) BL.keep(); };
  BL.hud = lines => { hud.textContent = lines ? lines.join('\n') : ''; hud.hidden = !lines; };
  BL.pageStep = () => { lock(); part(); if (BL.dead) { note.textContent = BL.dead; vr.hidden = look.hidden = true; return; } if (bad) { note.textContent = bad; return; }
    note.textContent = !BL.ready ? (BL.loading || 'Reading the map') + ' ...' : can ? 'The land is ready. Put the headset on, then press Enter VR.' : can === false ? 'The land is ready. No headset was found: link one to this PC and load the page again, or look around on this screen.' : 'The land is ready.'; };
  BL.pageLog = () => { const e = $$('log'), l = meter.log.slice(0, 3); e.hidden = !l.length && !BL.faults.length; e.textContent = BL.faults.slice(0, 3).map(s => 'Error in ' + s + ', build ' + BL.stamp).concat(l.map(o => `${o.when} ${o.where}: ${o.fps} of ${o.rate} fps, ${o.missed} % missed, slowest ${o.worst} ms, processor ${o.cpu} ms, chip ${o.gpu ? o.gpu + ' to ' + o.gpu95 + ' ms' : 'not told'}, ${o.calls} calls, ${Math.round(o.tris / 1000)}k triangles, ${o.tier}${o.shed ? ', plants thinned ' + o.shed + ' of 3' : ''}, picture ${Math.round((o.view || 1) * 100)} %, eye ${o.eye}, ${o.way || 'screen'}, ${o.card}, build ${o.build}`)).join('  |  '); }; BL.pageLog();
  /* a PC's own screen while the headset is on */
  $$('leave').onclick = () => { if (BL.xr) BL.xr.end().catch(() => { }); }; let at = 0, n0 = 0;
  const away = () => { if (!BL.xr) { at = 0; return; } const now = performance.now(), n = BL.heads, wait = now - BL.since; $$('how').textContent = BL.faults.length ? 'Something went wrong. Error in ' + BL.faults[0] : n ? 'It gets ' + (at && now > at ? Math.round((n - n0) * 1000 / (now - at)) + ' pictures a second.' : 'its pictures.') : wait < 8000 ? 'Waiting for the headset to look.' : 'The headset has not asked for a picture yet. Put it on. If it says that the page is not responding, press Leave VR and start again.'; at = now; n0 = n; };
  setInterval(away, 1000); BL.page = ev => { document.body.classList.toggle('in', ev === 'entered'); if (ev === 'entered') { at = 0; away(); BL.say('The left stick moves you where you look. The right stick turns you, and turns the clock', 10); } BL.pageStep(); };
  ask().then(v => { can = v; BL.pageStep(); }); if (navigator.xr) navigator.xr.addEventListener('devicechange', () => ask().then(v => { can = v; BL.pageStep(); })); setInterval(BL.pageStep, 500); }
