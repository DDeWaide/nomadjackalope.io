/* ---------- The music: six calm pieces (_badlands/audio/score.py), chosen by the hour of the day. Between two of them there is a minute or so in which one hears only the land, for a place
   like this is mostly quiet. The browser's own player unpacks a piece little by little: unpacked at once each would take 90 MB, which a headset has better use for. A piece is fetched when its turn comes ---------- */
{ const box = BL.box = { list: null, at: -1, last: -1, rest: 1.5, on: true, busy: false, waits: false, out: 0, el: null, faults: 0 }; let actx = null, vol = null, fade = null, url = '', was = 0;
  try { box.on = localStorage.getItem('bl:music') !== '0'; } catch (e) { }
  const fits = (p, h) => p.from < p.to ? h >= p.from && h < p.to : h >= p.from || h < p.to;
  /* how many hours a piece is out of its time. It may outstay it a little, but no sleepy night piece goes on at noon after the clock was turned */
  const off = (p, h) => { if (fits(p, h)) return 0; const d = (a, b) => { const q = Math.abs(a - b) % 24; return Math.min(q, 24 - q); }; return Math.min(d(h, p.from), d(h, p.to)); };
  const pick = h => { const L = box.list.map((p, i) => i).filter(i => i !== box.last), F = L.filter(i => fits(box.list[i], h)); return F.length ? F[Math.floor(Math.random() * F.length)] : L.sort((a, b) => off(box.list[a], h) - off(box.list[b], h))[0]; };
  const done = rest => { box.at = -1; box.out = 0; box.rest = rest; if (box.el) { box.el.pause(); box.el.removeAttribute('src'); box.el.load(); } if (url) URL.revokeObjectURL(url); url = ''; };
  const start = async () => { box.busy = true; try {
      if (!box.list) box.list = await (await fetch('audio/score.json?v=' + BL.stamp)).json(); const i = pick(sky.hours), r = await fetch('audio/' + box.list[i].file + '?v=' + BL.stamp); if (!r.ok) throw new Error('piece ' + r.status); const b = await r.blob();
      if (!box.el) { const e = box.el = new Audio(); e.preload = 'auto'; e.onended = () => done(45 + Math.random() * 50); fade = actx.createGain(); actx.createMediaElementSource(e).connect(fade); fade.connect(vol); }
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); fade.gain.cancelScheduledValues(0); fade.gain.setValueAtTime(1, actx.currentTime); box.el.src = url; box.at = box.last = i; await box.el.play(); box.faults = 0;
    } catch (e) { if (e && e.name === 'NotAllowedError') { box.waits = true; done(0); } else if (!e || e.name !== 'AbortError') { if (!box.faults++) console.warn('music', e); done(20 * box.faults); } } box.busy = false; };     /* AbortError: put to sleep just as it began */
  BL.musicStep = dt => { const e = box.el, awake = actx && actx.state === 'running' && BL.ready && !BL.asleep() && (BL.xr || !document.hidden); if (!awake || box.busy) return;
    if (!box.on) { if (e && !e.paused && (box.out += dt) > 4) { e.pause(); box.out = 0; } return; }
    if (box.at >= 0) { if (e.paused && !e.ended && url) { e.play().catch(() => { }); return; } if (box.out > 0) { if ((box.out += dt) > 7) done(3); } else if (off(box.list[box.at], sky.hours) > 2.2) { box.out = .001; fade.gain.setTargetAtTime(0, actx.currentTime, 1.6); } return; }
    if (box.waits) return; box.rest -= dt; if (box.rest <= 0) start(); };
  /* The music starts with the first press of a button, as browsers ask, and M (or the right stick pressed) turns it off and on */
  BL.tune = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!actx) { actx = new AC(); vol = actx.createGain(); vol.gain.value = 0; vol.connect(actx.destination); } if (actx.state === 'suspended' && !BL.asleep()) actx.resume().catch(() => { }); BL.wakeEar && BL.wakeEar(actx); box.waits = false; BL.tuneLevel(); };
  /* it steps back while the visitors sing, and under a storm, which has a music of its own */
  BL.tuneLevel = () => { if (vol) vol.gain.setTargetAtTime(box.on ? .9 * (1 - (BL.hushed || 0)) * (1 - .55 * sstep(.2, .8, sky.deck || 0)) : 0, actx.currentTime, 1.2); };
  setInterval(() => { const t = performance.now(), dt = Math.min(2, (t - was) / 1000); was = t; BL.tuneLevel(); BL.musicStep(dt); }, 700);
  BL.music = () => { box.on = !box.on; box.out = 0; try { localStorage.setItem('bl:music', box.on ? '1' : '0'); } catch (e) { } if (box.on && box.at < 0) box.rest = 0; BL.tune(); BL.say(box.on ? 'Music on' : 'Music off', 2.5); };
  /* no sound while nobody is there: the headset's menu is open, or the page is put away */
  BL.earSleep = on => { if (on && box.el && !box.el.paused) box.el.pause(); if (actx) (on ? actx.suspend() : actx.resume()).catch(() => { }); }; document.addEventListener('visibilitychange', () => { if (!BL.xr) BL.earSleep(document.hidden); });
}
