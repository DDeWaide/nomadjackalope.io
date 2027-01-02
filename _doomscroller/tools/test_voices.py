#!/usr/bin/env python3
"""Plays whole episodes in the real scenes with the sound on and logs every line the game speaks: which one, how long it lasts,
when it begins against its text on the screen, and whether the next line cuts it off. Run it after recording voices.

Usage: test_voices.py <build dir> <episode>[,<episode>...]      must end with PROBLEMS 0
"""
import json
import pathlib
import sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from ds_harness import CHROME, GL, QUIET, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

if len(sys.argv) < 3:
    sys.exit(__doc__)
root = pathlib.Path(sys.argv[1]); eps = [int(e) for e in sys.argv[2].split(',')]
t = (root / 'index.html').read_text(encoding='utf-8')
a = 'function say(id) {'; assert t.count(a) == 1
t = t.replace(a, "function say(id) { const r = say0(id); (window.__sayLog = window.__sayLog || []).push({ id: id, d: r }); return r; }\nfunction say0(id) {")
b = 'playSong: playSong, stopSong: stopSong, sfx: sfx,'; assert t.count(b) == 1
t = t.replace(b, 'say: say, needAudio: needAudio, auBank: auBank, VOICE: VOICE, ' + b)
page_name = f'voice_scenes_{sys.argv[2].replace(",", "_")}.html'
(root / page_name).write_text(t, encoding='utf-8')
srv = serve(str(root)); port = srv.server_address[1]
WRAP = """() => { const D = window.__ds, G = D.G, T0 = D.tick; window.__sayLog = []; window.__clock = 0; let n = 0;      // n: what has been looked at; a level may speak while it opens, before its first step
  D.tick = (dt) => { T0(dt); window.__clock += dt;
    for (; n < window.__sayLog.length; n++) { const k = n; const e = window.__sayLog[k], s = G.scene; e.at = +window.__clock.toFixed(2); e.scene = G.sceneName;
      if (s.cap) { e.text = s.cap.text; e.capT = +s.cap.t.toFixed(3); e.life = +s.cap.life.toFixed(2); e.cps = +s.cap.typer.cps.toFixed(0); }
      else if (e.scene === 'ending') { const l = s.lines[s.i]; e.text = l && l.text; e.capT = +s.lt.toFixed(3); e.life = +s.hold.toFixed(2); }
      else if (e.scene === 'coldopen') { e.pt = +s.pt.toFixed(3); e.shown = s.mode === 'beat' ? +s.cards[s.beat].shown.toFixed(2) : null; e.text = s.mode === 'beat' ? s.cold[s.beat].note : D.EPISODE.snap; e.words = s.words ? s.words.map((w) => +w.at.toFixed(2)) : null; }
      else if (e.scene === 'crawl') { const i = +e.id.slice(5), p = s.paras[i]; e.text = D.EPISODE.crawl[i]; e.t = +s.t.toFixed(2); e.row = +(s.scroll - p.at).toFixed(1); e.speed = +s.speed.toFixed(1); }
    } }; }"""
RUN = """([name, i, secs]) => { const D = window.__ds, G = D.G, t0 = window.__clock, n0 = window.__sayLog.length; if (name === 'level') { const q = D.makeLevelScene(i); D.setScene(q[0], q[1]); } else D.HOOKS.uiGoto(name, i);
  const was = G.sceneName; let f = 0; while (window.__clock - t0 < secs && G.sceneName === was) { D.tick(1 / 60); if (++f % 20 === 0) D.render(); }
  return { left: +(window.__clock - t0).toFixed(2), now: G.sceneName, log: window.__sayLog.slice(n0) }; }"""
BOT = {'platform': '__botPlatform', 'boss': '__botPlatform', 'feed': '__botFeed', 'stamp': '__botStamp', 'signal': '__botSignal', 'descent': '__botDescent', 'poly': '__botPoly'}
LEVEL = """async ([si, bot, hero]) => { const D = window.__ds, G = D.G, n0 = window.__sayLog.length, t0 = window.__clock; G.run = D.newRun(); G.hero = D.EPISODE.heroes[hero]; const q = D.makeLevelScene(si); D.setScene(q[0], q[1]); D.tick(1 / 60);
  for (let k = 0; k < 400; k++) { const A = D.Assets; if (Object.keys(A.asked).every((n) => !A.asked[n] || A.got[n] || A.bad[n])) break; await new Promise((r) => setTimeout(r, 50)); }
  const r = window[bot]({ stage: si, hero: hero, seed: hero, live: true, mode: 'clean' });
  return { bot: r, sec: +(window.__clock - t0).toFixed(1), log: window.__sayLog.slice(n0) }; }"""
def show(ep, where, log, texts, bad):
    for k, e in enumerate(log):
        nxt = log[k + 1]['at'] - e['at'] if k + 1 < len(log) else None
        fl = []
        if not e['d']: fl.append('SILENT')
        if e.get('text') != texts.get(e['id']): fl.append('OTHER TEXT ON SCREEN: ' + str(e.get('text')))
        if e.get('capT', 0) > 0.05: fl.append('LATE')
        if nxt is not None and nxt < e['d'] - 0.02: fl.append(f"CUT OFF after {nxt:.2f} of {e['d']:.2f} s")
        bad += [f"ep{ep} {e['id']}: {x}" for x in fl]
        extra = {q: e[q] for q in ('pt', 'shown', 'words', 'row', 't', 'speed', 'capT', 'life', 'cps') if e.get(q) is not None}
        print(f"  ep{ep} {where:9} {e['id']:7} at {e['at']:7.2f}  lasts {e['d']:5.2f}  next in {nxt if nxt is None else round(nxt, 2)}  {extra} {'  <<< ' + '; '.join(fl) if fl else ''}", flush=True)
bad = []
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=CHROME, headless=True, args=GL + ['--autoplay-policy=no-user-gesture-required'])
    p = br.new_context(viewport={'width': 1000, 'height': 900}).new_page(); errs = []
    p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: m.type == 'error' and not any(q in m.text for q in QUIET) and errs.append(m.text))
    p.add_init_script('window.__DS_MANUAL=true;'); p.route('https://api.nomadjackalope.io/**', lambda r: r.abort()); p.route('https://fonts.g*/**', lambda r: r.abort())
    p.goto(f'http://127.0.0.1:{port}/{page_name}?plain'); p.wait_for_function('()=>window.__ds'); p.mouse.click(500, 300); p.evaluate('()=>__ds.audioInit()'); p.wait_for_timeout(400)
    for f in ('ds_bots.js', 'bots_modes_a.js', 'bots_modes_b.js', 'bots_modes_c.js'):
        p.add_script_tag(content=(HERE / f).read_text(encoding='utf-8'))
    p.evaluate(WRAP)
    for ep in eps:
        texts = p.evaluate("""(n) => { const D = window.__ds; D.useEpisode(D.EPISODES.find((e) => e.number === n)); D.G.hero = D.EPISODE.heroes[0]; D.G.run = D.newRun(); D.needAudio(['vo_ep' + n]); const E = D.EPISODE, o = { snap: E.snap }; E.cold.forEach((c, i) => { o['cold' + i] = c.note; }); E.crawl.forEach((c, i) => { o['crawl' + i] = c; });
          E.stages.forEach((s, k) => { const w = s.feed || s.stamp || s.signal || s.poly, t = w ? w.thoughts : (s.descent ? s.descent.thoughts : s.thoughts) || []; t.forEach((q, i) => { o['l' + k + 't' + i] = q.text || q; }); }); if (E.boss) o.bosst = E.boss.thought; E.ending.forEach((l, i) => { o['end' + i] = l.text; }); return o; }""", ep)
        p.wait_for_function('(n)=>{const b=__ds.auBank["vo_ep"+n+".mp3"]; return b && b.buf}', arg=ep, timeout=60000)
        print(f"== ep{ep}: {len(texts)} texts, sound {p.evaluate('()=>__ds.Sound.ctx.state')}, live {p.evaluate('()=>__ds.soundLive()')}", flush=True)
        spoken = []
        for name, secs in (('coldopen', 40), ('crawl', 60), ('ending', 60)):
            p.evaluate('(n)=>__ds.HOOKS.uiGoto(n)', name); p.wait_for_timeout(900)
            r = p.evaluate(RUN, [name, 0, secs]); print(f"  {name}: {r['left']} s, then {r['now']}"); show(ep, name, r['log'], texts, bad); spoken += [e['id'] for e in r['log']]
        modes = p.evaluate('()=>{const D=__ds,o=[];for(let i=0;i<D.levelCount();i++)o.push(D.levelMode(i));return o}')
        for si, m in enumerate(modes):
            r = p.evaluate(LEVEL, [si, BOT[m], 0]); print(f"  level {si + 1} {m}: bot {json.dumps(r['bot'])[:200]} {r['sec']} s"); show(ep, m, r['log'], texts, bad); spoken += [e['id'] for e in r['log']]
        miss = [k for k in texts if k not in spoken]
        print(f"  never spoken in this run: {miss or 'none'}")
        bad += [f'ep{ep} {k}: never spoken' for k in miss]
    print('page errors:', errs[:5] or 'none'); print('PROBLEMS', len(bad)); [print('  -', q) for q in bad]
    br.close()
(root / page_name).unlink()
sys.exit(1 if bad or errs else 0)
