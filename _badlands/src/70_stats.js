/* ---------- What the machine really does: the numbers, one recorded minute, and the small sign that speaks ----------
   Left stick pressed (N on a keyboard): the numbers. Left trigger there (R): record one minute. The last recordings stand on the front page. */
const meter = BL.meter = { on: false, ring: new Float32Array(240), i: 0, n: 0, cpu: 0, show: 0, rate: 72, rec: null, log: [], frames: 0, last: 0, win: [], slow: [], turning: false, mark: 0, wait: 6, bad: 0, good: 0, view: 1, flatR: 1, shed: 0, pace: 0, locked: false, kind: '', before: 0, chipWas: 0, noHelp: 0, noView: false, noShed: false, need: 15, upAt: -1e9, upKind: '', avoid: '' };
try { meter.log = JSON.parse(localStorage.getItem('bl:log') || '[]'); } catch (e) { }
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, a.length * p | 0)] : 0;
function meterSum(list) { const a = Float32Array.from(list).sort(), s = a.reduce((x, y) => x + y, 0), step = 1000 / meter.rate; let miss = 0; for (const v of a) miss += Math.max(0, Math.round(v / step) - 1); return { fps: a.length ? 1000 * a.length / s : 0, p95: pct(a, .95), worst: a.length ? a[a.length - 1] : 0, miss: a.length ? 100 * miss / (a.length + miss) : 0,
  /* how many of the beats went by without a new picture. miss counts whole ones only: at 17 ms a picture it said nought while every fifth beat had nothing new (Damon, December 30, 2026: 59 of 72, "missed 8 %") */ short: a.length ? 100 * Math.max(0, 1 - a.length * step / a.reduce((x, y) => x + Math.min(y, step * 4), 0)) : 0 }; }
/* the graphics chip's own clock, where the browser lets a page read it: every seventh frame is timed */
const chip = BL.chip = { ext: undefined, q: null, wait: [], ms: 0, top: 0 };
BL.chipOn = () => { const gl = BL.gl; if (chip.ext === undefined) chip.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') || null; if (!chip.ext || BL.frameN % 7 || chip.wait.length > 3) return; chip.q = gl.createQuery(); gl.beginQuery(chip.ext.TIME_ELAPSED_EXT, chip.q); };
BL.chipOff = () => { if (!chip.q) return; BL.gl.endQuery(chip.ext.TIME_ELAPSED_EXT); chip.wait.push(chip.q); chip.q = null; };
const chipRead = () => { const gl = BL.gl; while (chip.wait.length && gl.getQueryParameter(chip.wait[0], gl.QUERY_RESULT_AVAILABLE)) { const q = chip.wait.shift(), bad = gl.getParameter(chip.ext.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (bad || !(ms > .05 && ms < 400)) continue; chip.ms += (ms - chip.ms) * (chip.ms ? .15 : 1); chip.top = Math.max(chip.top, ms); if (meter.rec) meter.rec.gpu.push(ms); } };
/* When frames are missed, less is drawn for a while: first each eye's picture a little smaller, the gentlest way to keep the motion smooth,
   then fewer plants. What was taken away comes back after half a minute without a miss; if the misses then return, it goes again and the
   next wait is twice as long.
   A desk machine that drives a headset over a link can miss frames though drawing is not late. So there nothing is taken away while the
   graphics chip says it has time to spare; a kind of less that twice running did not bring the misses down is given back; and when neither
   kind helps, the misses come from somewhere else and the full picture is left alone. */
/* A headset alone: how large the picture is, step by step (1 is what Meta recommends, 1680 by 1760 for each eye of a Quest 3), and how much coarser its rim may be drawn, where one hardly looks (0 not at all, 1 the most there is).
   The rim goes first and the middle last. That the headset does what it is asked was read off Damon's pictures: enlarging leaves traces, and they say 88 and 56 % where the page had asked for that */
const VIEWS = SOLO ? [1, .93, .87, .8, .74, .68, .62, .56, .5] : [1, .88, .76, .66, .56], RIMS = [.34, .34, .34, .34, .67, .67, .67, 1, 1]; if (SOLO) BL.sizes = VIEWS.map((v, i) => [v, RIMS[i]]);
BL.sharpen = pose => { if (PR && PR.size) { if (meter.fov !== PR.rim) { meter.fov = PR.rim; BL.renderer.xr.setFoveation(PR.rim); } for (const v of pose.views) v.requestViewportScale && v.requestViewportScale(PR.size); return; } const want = VIEWS[meter.view - 1] || 1; if (want === 1 && !meter.shrunk) return; meter.shrunk = want < 1; if (SOLO) { const f = RIMS[meter.view - 1]; if (meter.fov !== f) { meter.fov = f; BL.renderer.xr.setFoveation(f); } } for (const v of pose.views) v.requestViewportScale && v.requestViewportScale(want); };
/* one step less of a kind, and one step back */
/* What a headset alone gives up, and when. On December 30, 2026 Damon played twice. The first half hour was drawn at 48 % of its size, the least there was: a turned clock or a leap to another place missed a few pictures, the size
   went down a step, and it never came back, since one picture in sixteen was always late for a reason of its own. The rule made after that never let go of size at all: at 80 % every other picture was missed, for minutes. A headset
   shows a picture at a beat or at the next, so at 25 ms or at 15 half of them are missed all the same, and "the smaller one is as late as the first" was taken for proof that size does not matter; it got its size back. So now:
   - every fifth beat without a new picture (HEAVY) is a picture far too dear: two steps at once, after two seconds, and nothing is given back because it did not help yet. This holds while the clock turns, too, only later.
   - one in twenty for six seconds: one step. If two steps did not help, and never was it heavy, its size is not what they are late for: it gets it back, and plants are tried.
   - when hardly any goes by empty, up again. A step up that does not hold is taken back, and the next one waits twice as long, up to four minutes; one that holds halves the wait */
const HEAVY = 20;
const soloPace = (miss, now, turning) => { const m = meter, fresh = now - m.upAt < 14000, heavy = miss > HEAVY; if (m.wait > 0) { m.wait -= 2; return; }
  if (turning && !heavy) { m.bad = 0; return; }
  if (miss > (fresh ? 4 : 5)) { m.good = 0; if (++m.bad < (heavy ? turning ? 3 : 1 : fresh ? 2 : 3)) return; m.bad = 0; m.wait = 2;
    if (now - m.upAt < 30000) { m.upAt = -1e9; m.need = Math.min(120, m.need * 2); if (m.upKind === 'view') { m.view++; return; } if (m.upKind === 'shed') { BL.setShed(m.shed + 1); return; } }
    if (heavy) { m.from = m.shedAt = 0; if (m.view < VIEWS.length) m.view = Math.min(VIEWS.length, m.view + 2); else if (m.shed < 3) BL.setShed(m.shed + 1); return; }
    /* two steps that changed nothing: size is not what it waits for. It gets them back, and size is left alone for a minute and a half, then for twice as long */
    if (m.from && m.view - m.from > 1 && miss > m.was * .85) { m.view = m.from; m.from = 0; m.viewOff = now + (m.offFor = Math.min(6e5, m.offFor * 2)); return; }
    if (now > m.viewOff && m.view < VIEWS.length) { if (!m.from) { m.from = m.view; m.was = miss; } m.view++; return; }
    if (m.from) { const no = miss > m.was * .85; if (no) { m.view = m.from; m.viewOff = now + (m.offFor = Math.min(6e5, m.offFor * 2)); } m.from = 0; if (no) return; }
    if (now > m.shedOff && m.shed < 2) { if (!m.shedAt) { m.shedAt = 1 + m.shed; m.shedWas = miss; } BL.setShed(m.shed + 1); return; }
    if (m.shedAt) { if (miss > m.shedWas * .7) { BL.setShed(m.shedAt - 1); m.shedOff = now + 90000; } m.shedAt = 0; } return; }
  m.bad = 0; if (miss < 1.5 && (m.view > 1 || m.shed > 0) && ++m.good >= m.need) { if (m.upAt > 0 && now - m.upAt > 30000) m.need = Math.max(5, m.need >> 1); m.good = 0; m.wait = 2; m.upAt = now; m.from = m.shedAt = 0; m.upKind = moreOf('shed') || moreOf('view'); } };
const lessOf = k => { if (k === 'view' && !meter.noView && meter.view < VIEWS.length) { meter.view++; return k; } if (k === 'shed' && !meter.noShed && meter.shed < 3) { BL.setShed(meter.shed + 1); return k; } return ''; };
const moreOf = k => { if (k === 'view' && meter.view > 1) { meter.view--; return k; } if (k === 'shed' && meter.shed > 0) { BL.setShed(meter.shed - 1); return k; } return ''; };
BL.stats = (dt, xf) => {
  if (chip.ext) chipRead(); const now = performance.now(), gap = meter.last ? now - meter.last : 0; meter.last = now; meter.cpu += ((now - (BL.t0 || now)) - meter.cpu) * .05; if (gap <= 0 || gap > 1000) return;
  const s = BL.xr; meter.rate = s ? s.frameRate || BL.beat.hz || meter.pace || 72 : 60; if (s) { BL.diaryIn(gap, now - BL.t0); if (sized.on && !BL.q.get('fix')) BL.sizePace(gap, now, meter.cpu, chip.ms, meter.rate); } meter.ring[meter.i] = gap; meter.i = (meter.i + 1) % meter.ring.length; meter.n = Math.min(meter.n + 1, meter.ring.length); meter.frames++; const inf = BL.renderer.info.render;
  if (meter.rec) { const r = meter.rec; r.g.push(gap); r.cpu += now - BL.t0; r.calls = Math.max(r.calls, inf.calls); r.tris = Math.max(r.tris, inf.triangles); if (now - r.t > 60000) BL.recordEnd(); }
  /* the governor looks at two seconds at a time */
  if (SOLO && s) { if (sky.rush > 0) meter.turning = true; if (me.veil > .02 || sheets.owed && sheets.owed.length) meter.busy = true; if (now - BL.t0 >= 900 / meter.rate) meter.slow.push(gap); else meter.win.push(gap); } else meter.win.push(gap); if (now - meter.mark < 2000) return;
  /* a headset that does not say how fast it runs: its pace is read off its usual frame, and the quickest pace seen is kept.
     No headset runs under sixty a second, so a steady pace under fifty is a link that runs at half pace */
  if (s && !s.frameRate && !BL.beat.hz && meter.win.length > 40) { const g = Float32Array.from(meter.win).sort(), hz = 1000 / g[g.length >> 1], full = hz < 50 ? hz * 2 : hz; meter.pace = Math.max(meter.pace, [60, 72, 80, 90, 120].reduce((a, b) => Math.abs(b - full) < Math.abs(a - full) ? b : a)); meter.rate = meter.pace; }
  /* pictures the page itself was late with say nothing about drawing, unless they are the most: then it waits for the chip */ if (meter.slow.length > meter.win.length) meter.win.push(...meter.slow); meter.slow = [];
  const q = meterSum(meter.win); meter.win = []; meter.mark = now; if (BL.q.get('fix') || (s && sized.on)) return;     /* a PC with a headset: the picture's size does it, see 17_eyes.js */
  const busy = meter.busy, turning = meter.turning; meter.busy = meter.turning = false; if (SOLO && s) { if (busy) meter.bad = 0; else soloPace(q.short, now, turning); return; }
  if (s) { if (meter.locked) return; if (meter.wait > 0) { meter.wait -= 2; return; }
    /* the chip's clock is trusted on a desk machine only: a headset's own chip draws in tiles, later than its clock is read */
    const budget = 1000 / meter.rate, desk = !BL.own, spare = desk && chip.ms > 0 && chip.ms < budget * .55, quick = spare && chip.ms < budget * .4 && meter.need <= 15;
    if (q.miss > 8 && !spare) { meter.good = 0; if (++meter.bad < 2) return; meter.bad = 0; meter.wait = 4;
      /* misses right after something was given back: it is taken away again, and given back less readily next time */
      if (now - meter.upAt < 30000) { meter.upAt = -1e9; meter.need = Math.min(240, meter.need * 2); meter.avoid = meter.upKind; meter.kind = ''; if (meter.upKind === 'view') meter.view++; else BL.setShed(meter.shed + 1); return; }
      /* on a desk machine: did the last step help, by the misses or by the chip's clock? Two of a kind that did not are given back, and that kind is not tried again */
      if (desk && meter.kind && q.miss > meter.before * .7 && !(chip.ms > 0 && chip.ms < meter.chipWas * .93)) { if (++meter.noHelp >= 2) { meter.noHelp = 0; moreOf(meter.kind); moreOf(meter.kind); if (meter.kind === 'view') meter.noView = true; else meter.noShed = true; } } else meter.noHelp = 0;
      if (meter.noView && meter.noShed) { meter.locked = true; meter.kind = ''; BL.say('Frames are missed, but drawing less did not help. The full picture stays', 6); return; }
      const kind = lessOf('view') || lessOf('shed'); if (kind !== meter.kind) meter.noHelp = 0; meter.kind = kind; meter.before = q.miss; meter.chipWas = chip.ms; }
    else { meter.bad = 0; meter.kind = '';
      /* plants come back before sharpness, unless bringing plants back is what failed last time */
      if ((meter.view > 1 || meter.shed > 0) && (quick ? ++meter.good >= 2 : q.miss < 1 && ++meter.good >= meter.need && (!desk || !chip.ms || chip.ms < budget * .45))) { meter.good = 0; meter.wait = 4; meter.upAt = now; const first = meter.avoid === 'shed' ? 'view' : 'shed'; meter.upKind = moreOf(first) || moreOf(first === 'shed' ? 'view' : 'shed'); } } }
  else { const ms = 1000 / Math.max(1, q.fps), r0 = meter.flatR; if (ms > 26 && !(!BL.own && chip.ms > 0 && chip.ms < 9)) { if (r0 > .46) meter.flatR = Math.max(.45, r0 * .85); else if (ms > 40 && meter.shed < 3 && !document.hidden) BL.setShed(meter.shed + 1); } else if (ms < 14 && r0 < 1) meter.flatR = Math.min(1, r0 * 1.1); if (meter.flatR !== r0) meter.resize = true; }
};
/* what a visit in the headset was like, a line for every minute, kept in this browser only (bl:diary, the last four visits): pictures a second, missed, the
   page's and the card's time, how large the picture was, where and when, and how the beats fell (one, two, three or more to a picture) */
const diary = { id: '', at: null, list: [], t: 0 };
BL.diaryIn = (gap, js) => { const step = 1000 / meter.rate; let d = diary.at; if (!d) d = diary.at = { n: 0, ms: 0, miss: 0, worst: 0, js: 0, jsMax: 0, gpu: 0, k: 0, b: [0, 0, 0], turn: 0, t: performance.now() }; const b = Math.max(1, Math.round(gap / step)); d.n++; d.ms += gap; d.miss += b - 1; d.b[Math.min(b, 3) - 1]++; d.worst = Math.max(d.worst, gap); d.js += js; d.jsMax = Math.max(d.jsMax, js); d.gpu += chip.ms; if (sky.rush > 0) d.turn += gap; { const k = sized.on ? sized.k : VIEWS[meter.view - 1] || 1; d.k += k; d.least = Math.min(d.least || 1, k); d.shed = Math.max(d.shed || 0, meter.shed); } if (performance.now() - d.t > 60000) BL.diary(); };
BL.diary = end => { const d = diary.at; diary.at = null; if (!d || d.n < 200 || BL.q.get('fresh')) return; diary.id = diary.id || Date.now().toString(36); diary.list.push([`${(1000 * d.n / d.ms).toFixed(1)} of ${meter.rate}`, `missed ${(100 * d.miss / (d.n + d.miss)).toFixed(1)}`, `beats ${d.b.map(v => Math.round(100 * v / d.n)).join('/')}`, `worst ${d.worst.toFixed(0)}`, `page ${(d.js / d.n).toFixed(1)} to ${d.jsMax.toFixed(1)}`, `card ${(d.gpu / d.n).toFixed(1)}${chip.top ? ' to ' + chip.top.toFixed(1) : ''}`, `size ${(d.k / d.n).toFixed(2)}`, `${BL.drawn.calls} calls`, `at ${me.x.toFixed(0)},${me.z.toFixed(0)}`, me.size, BL.clock().replace(/ +/g, ' ') + (d.turn > 900 ? `, the clock turned for ${Math.round(d.turn / 1000)} s` : '') + (d.least < d.k / d.n - .01 ? `, picture down to ${Math.round(d.least * 100)} %` : '') + (d.shed ? `, plants thinned ${d.shed} of 3` : '')].join(', ')); chip.top = 0; if (diary.list.length > 45) diary.list.splice(1, 1);
  try { const old = JSON.parse(localStorage.getItem('bl:diary') || '[]').filter(o => o.id !== diary.id); localStorage.setItem('bl:diary', JSON.stringify([{ id: diary.id, build: BL.stamp, when: new Date().toISOString().slice(0, 16), tier: BL.tier.id, way: BL.way + (BL.crisp ? ' ' + BL.crisp : ''), pair: duo.can, faults: BL.faults.slice(0, 5), list: diary.list }, ...old].slice(0, 4))); } catch (e) { } if (end) { diary.id = ''; diary.list = []; } };
/* how much is left out is kept for the next visit on the same machine */
BL.setShed = n => { meter.shed = n; BL.shed(n); try { if (!BL.q.get('fresh')) localStorage.setItem('bl:shed', JSON.stringify({ tier: BL.tier.id, n, build: BL.stamp })); } catch (e) { } if (n) BL.say('This machine is working hard: drawing fewer plants', 4); };
BL.record = () => { meter.rec = { t: performance.now(), g: [], gpu: [], cpu: 0, calls: 0, tris: 0 }; BL.say('Recording one minute', 3); };
BL.recordEnd = () => { const r = meter.rec, q = meterSum(r.g); meter.rec = null; const L = BL.renderer.xr.getBaseLayer && BL.renderer.xr.getBaseLayer(), dbg = BL.gl.getExtension('WEBGL_debug_renderer_info');
  const o = { build: BL.stamp, when: new Date().toISOString().slice(0, 16), where: BL.xr ? 'headset' : 'screen', way: BL.way, rate: meter.rate, fps: +q.fps.toFixed(1), p95: +q.p95.toFixed(1), worst: +q.worst.toFixed(1), missed: +q.miss.toFixed(2), cpu: +(r.cpu / Math.max(1, r.g.length)).toFixed(2), calls: r.calls, tris: r.tris, tier: BL.tier.id, view: sized.on ? +sized.k.toFixed(2) : VIEWS[meter.view - 1], pair: duo.can, shed: meter.shed, size: me.size,
    gpu: r.gpu.length ? +(r.gpu.reduce((x, y) => x + y, 0) / r.gpu.length).toFixed(1) : null, gpu95: r.gpu.length ? +pct(Float32Array.from(r.gpu).sort(), .95).toFixed(1) : null, eye: L ? (L.framebufferWidth || L.textureWidth || 0) + 'x' + (L.framebufferHeight || L.textureHeight || 0) : BL.renderer.domElement.width + 'x' + BL.renderer.domElement.height,
    card: dbg ? String(BL.gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).slice(0, 80) : '', ua: navigator.userAgent.replace(/^.*?\((.*?)\).*?(OculusBrowser\/[\d.]+)?.*$/, '$1 $2').slice(0, 90) };
  meter.log.unshift(o); meter.log.length = Math.min(meter.log.length, 6); try { localStorage.setItem('bl:log', JSON.stringify(meter.log)); } catch (e) { } BL.pageLog && BL.pageLog(); BL.buzz(.6, 120); BL.say(`One minute: ${o.fps} of ${o.rate} a second, ${o.missed} % missed`, 6); };
BL.numbers = () => { const inf = { calls: BL.drawn.calls, triangles: BL.drawn.tris }, q = meterSum(Array.from(meter.ring.subarray(0, meter.n))), rec = meter.rec, last = meter.log[0];
  return [`${q.fps.toFixed(0)} of ${meter.rate} frames a second`, `Missed ${q.miss.toFixed(1)} %, slowest ${q.worst.toFixed(1)} ms`, `Processor ${meter.cpu.toFixed(1)} ms, graphics chip ${chip.ms ? chip.ms.toFixed(1) + ' ms' : 'not told'}`, `${inf.calls} draw calls, ${Math.round(inf.triangles / 1000)} k triangles`,
    `Quality ${BL.tier.id}` + (meter.shed ? `, plants thinned ${meter.shed} of 3` : '') + (BL.xr ? `, picture ${Math.round((sized.on ? sized.k : VIEWS[meter.view - 1] || 1) * 100)} %, ${BL.way} way${duo.can ? ', one walk' : ''}` : `, picture ${Math.round(meter.flatR * 100)} %`), `${BL.clock()}, sun ${sky.sunEl.toFixed(0)}\u00b0, ${Math.round((me.y + W.base) * 3.28084)} ft` + (me.onTrail ? ', on the trail' : ''),
    rec ? `Recording: ${Math.max(0, 60 - (performance.now() - rec.t) / 1000 | 0)}` : last ? `Last minute: ${last.fps} a second, ${last.missed} % missed` : BL.xr ? 'Left trigger: record one minute' : 'R: record one minute', 'build ' + BL.stamp]; };

/* ---------- the sign: one line that fades, or the numbers. In a headset it hangs before the chest; on a screen it is part of the page ---------- */
const sign = { text: '', until: -1, drawn: '', at: 0, a: 0, cv: document.createElement('canvas') }; sign.cv.width = 1024; sign.cv.height = 512; sign.g = sign.cv.getContext('2d');
sign.tex = new THREE.CanvasTexture(sign.cv); sign.tex.colorSpace = THREE.NoColorSpace; sign.tex.minFilter = THREE.LinearFilter; sign.tex.generateMipmaps = false;
sign.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.84, .42), new THREE.MeshBasicMaterial({ map: sign.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })); sign.mesh.renderOrder = 1990; sign.mesh.frustumCulled = false; sign.mesh.visible = false; rig.add(sign.mesh);
BL.say = (text, secs = 2.5) => { if (PR && secs < 1e5) return;     /* a speed test keeps the sign to itself */ sign.text = text; sign.until = BL.now + secs; };
/* a long line is folded, so its letters stay large enough to read in a headset */
const fold = (t, n = 40) => { const out = []; let l = ''; for (const w of t.split(' ')) { if (l && (l + ' ' + w).length > n) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l) out.push(l); return out; };
function signDraw(lines, list) { const g = sign.g, Wd = 1024, Hd = 512, many = !!list, fs = many ? 38 : 50, lh = fs * 1.42, bh = lines.length * lh + 44; g.clearRect(0, 0, Wd, Hd); g.font = `${fs}px Georgia, "Times New Roman", serif`; g.textBaseline = 'middle';
  let bw = 0; for (const l of lines) bw = Math.max(bw, g.measureText(l).width); bw = Math.min(Wd - 16, bw + 72); const x0 = (Wd - bw) / 2, y0 = (Hd - bh) / 2;
  g.fillStyle = 'rgba(24,19,14,.82)'; g.beginPath(); g.roundRect ? g.roundRect(x0, y0, bw, bh, 26) : g.rect(x0, y0, bw, bh); g.fill(); g.strokeStyle = 'rgba(214,190,140,.55)'; g.lineWidth = 3; g.stroke();
  lines.forEach((l, i) => { g.fillStyle = i === 0 || !many ? '#f6ead0' : '#dccba6'; g.textAlign = many ? 'left' : 'center'; g.fillText(l, many ? x0 + 36 : Wd / 2, y0 + 22 + lh * (i + .5), bw - 60); }); sign.tex.needsUpdate = true; }
BL.signStep = dt => {
  const on = meter.on || BL.now < sign.until, key = !on ? '' : meter.on ? 'n' + Math.floor(BL.now * 2) : sign.text; sign.a += ((on ? 1 : 0) - sign.a) * (dt > 0 ? 1 - Math.exp(-dt * 8) : 1);
  const lines = !on ? null : meter.on ? BL.numbers() : fold(sign.text);
  if (BL.xr) { const m = sign.mesh, S = me.S; m.visible = sign.a > .02; m.material.opacity = sign.a; if (m.visible) { if (lines && key !== sign.drawn && BL.now - sign.at > .1) { signDraw(lines, meter.on); sign.drawn = key; sign.at = BL.now; }
      const yw = head.body, c = Math.cos(yw), s = Math.sin(yw), x = meter.on ? .46 : 0, y = meter.on ? -.16 : -.2, z = meter.on ? -1.05 : -1.25; m.position.set((head.p.x + x * c + z * s) * S, (head.p.y + y) * S, (head.p.z - x * s + z * c) * S); m.rotation.set(-.12, yw, 0, 'YXZ'); m.scale.setScalar(S); } }
  else { sign.mesh.visible = false; if (BL.hud && key !== sign.shown) { sign.shown = key; BL.hud(lines); } }
};
