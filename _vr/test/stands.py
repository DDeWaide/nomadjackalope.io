"""Does everything still stand on a PC? A walk through both games on tier high that writes down what is really drawn, and compares it with stands.json.
usage: stands.py            what is missing, or has less than half of its triangles, is named, and the test ends with an error
       stands.py --learn    after a change that was meant: writes stands.json anew. Look at the difference in git before it is committed
Half a minute for each game: test/alone.py puts a chip in place that draws nothing, but Three.js does not know, so every draw is counted where it would have been made.
Why: once the whole rich camp was gone for ten minutes. A step of the building called the flat game's own maker, not the one a file in fp/ had put round it, nothing complained,
and in the picture one had to know what to look for. With another query (stands.py 'q=mid&hold=1') it lists what that tier draws and compares nothing. ROOT=folder looks at another build."""
import sys, os, re, time, json, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = pathlib.Path(os.environ.get('ROOT', HERE.parents[1])); LIST = HERE / 'stands.json'; args = sys.argv[1:]; learn = '--learn' in args; q = next((a for a in args if '=' in a), 'q=high&hold=1&warm=1')   # with the warm-up, for some things are only made there
# where the walk goes. Between two places the game goes on by itself
PLACES = {
    'fp': [['the camp, god mode', "P('god')"], ['the camp, first person', "P('first')"], ['the winter forest, first person', "g.test.trip(1); g.test.win(1); T(40); P('first')"], ['the winter forest, god mode', "P('god')"],
           ['the flight, god mode', "g.test.startFlight(); T(60); P('god')"], ['the flight, first person', "P('first')"], ['on the way to the moon', "P('god'); g.test.moon(); T(120)"], ['under the moon', "T(200); P('god')"], ['under the moon, first person', "P('first')"]],
    'kn': [['the village, god mode', "P('god')"], ['the village, first person', "P('first')"]] +
          [[f'house {i + 1}, {v}', f"E('if (G.room !== rooms[{i}]) {{ place(rooms[{i}]); K.x = 0; K.z = 3; G.snap = 1; }} G.hp = 100; step(.016);'); P('{p}')"] for i in range(8) for v, p in (('god mode', 'god'), ('first person', 'first'))] +
          [['the long walk home', "E('place(null); step(.016)'); P('god'); E('finish(\"win\")'); for (let i = 0; i < 14; i++) { await nap(300); T(12); } P('god')"], ['on the ledge, first person', "P('first')"]]}
# what the names mean, so that a message says what is gone
WHAT = {'bark': 'logs with bark: benches, the shelter, the woodpile', 'wood': 'sawn wood: shelter, shelves, the stand of the kettle', 'cloth': 'the washing line and blankets', 'stone': 'the stones round the fire', 'metal': 'kettle, tools, hooks', 'woodIn': 'small things of wood', 'fire': 'the camp fire', 'coals': 'embers of a fire', 'flames': 'flames of the fires', 'sparks': 'sparks over a fire',
        'icicles': 'icicles on the roofs', 'wild': 'the animals of the forest', 'wild air': 'steam, sparks, small life', 'fir snow, far': 'snow on the firs', 'snow lying': 'snow on things', 'fused': 'figures in one piece', 'glove': 'the showman\'s gloves', 'lantern': 'the giant\'s lantern', 'stick': 'the hazel stick', 'cloud sea': 'the sea of clouds under the moon', 'cloud heaps': 'towers of cloud', 'isles': 'peaks in the clouds',
        'his body': 'his own body, seen by himself', 'his hair': 'beard and fur, strand by strand', 'his fell': 'Krampus\'s hair', 'his hands': 'Krampus\'s hands', 'folk, first': 'the villagers, painted first', 'foe': 'the villagers', 'cobble': 'the cobbles', 'ice': 'icicles and ice in the village', 'night': 'the winter night round the set', 'eyes': 'eyes in the dark', 'creep': 'what creeps beyond the light', 'poles': 'the road beyond the gate',
        'finery': 'glass balls, beads, sprigs, bows', 'house stars': 'paper stars over the lit houses', 'candle flames': 'candles with a real flame', 'house solid': 'the houses\' rooms from close up', 'house cut': 'leaves and sprigs in the rooms', 'yard': 'the houses\' yards in the snow', 'hiding places': 'what the children hide in', 'a face at the window': 'a child at the window', 'shell': 'roof and front of a house from inside',
        'home land': 'the mountain on the long walk home', 'home village': 'the village far below it'}
# chance decides whether one of these is in the picture just then: their absence is told, but is no error
LUCK = {'tool', 'debris', 'rest', 'inst', 'spark', 'sparks', 'chosen', 'ghost', 'breath', 'soft', 'town', 'a face at the window', 'a head out of the sack', 'robin', 'MeshLambertMaterial', 'MeshPhongMaterial', 'ShaderMaterial'}
WALK = r"""async ([id, places]) => {
  let s = 4711; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; VR.hold = true; await VR.pack(id); if (VR.state[id].err) return { err: VR.state[id].err }; VR.busy = false;
  const g = VR.games[id], E = g.test.eval, R = VR.renderer, M = E('M'), nap = ms => new Promise(ok => setTimeout(ok, ms)), best = {}, seen = {}; let now = null;
  const own = m => { for (const k in M) if (M[k] === m || m.__twins && M[k].__twins === m.__twins) return 'made of ' + k; return m.name || m.type; };
  const key = (o, m) => { let up = ''; if (!o.name) for (let p = o.parent; p && !p.isScene && !up; p = p.parent) up = p.name || ''; return (o.name || (up ? up + ', ' : '') + own(m)).replace(/^tool .*/, 'tool').replace(/\d+/g, '').replace(/ +/g, ' ').trim(); };
  const pen = R.renderBufferDirect; R.renderBufferDirect = function (c, sc, geo, m, o, grp) { const a = R.info.render.triangles + R.info.render.points; pen.call(R, c, sc, geo, m, o, grp); if (!now || !VR.eyes || m.isMeshDepthMaterial || m.isMeshDistanceMaterial || o.name === 'shade') return; const n = R.info.render.triangles + R.info.render.points - a, k = key(o, m), e = now[k] = now[k] || [0, 0]; e[0]++; e[1] += n; };
  const T = (n, d = .033) => { VR.blind = true; for (let i = 0; i < n; i++) VR.tick(d); VR.blind = false; }, look = (yaw, pitch) => { flatLook.yaw = yaw; flatLook.pitch = pitch; T(2); now = {}; VR.tick(.016); const w = now; now = null; for (const k in w) if (w[k][1] > 0) { const b = best[k] = best[k] || { n: 0, t: 0, at: '' }; if (w[k][1] > b.t) { b.t = w[k][1]; b.at = place; } b.n = Math.max(b.n, w[k][0]); (seen[place] = seen[place] || {})[k] = 1; } }; let place = '';
  const P = v => { if (VR.persp !== v) VR.setPersp(v, true); T(14); for (let i = 0; i < 6; i++) look(i * Math.PI / 3, v === 'god' ? -.5 : -.08); look(0, -1.25); };
  VR.choose(id); T(70, .05); const trouble = []; for (const [name, js] of places) { place = name; try { await new Function('g', 'E', 'P', 'T', 'nap', 'return (async () => { ' + js + ' })()')(g, E, P, T, nap); } catch (e) { trouble.push(name + ': ' + String(e && e.message || e).slice(0, 200)); now = null; } }
  return { things: best, places: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, Object.keys(v).length])), trouble, faults: VR.faults, tier: VR.tier.id };
}"""
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
FAKE = re.search(r'FAKE = r"""(.*?)"""', (HERE / 'alone.py').read_text(encoding='utf-8'), re.S).group(1); out, bad = {}, []
with sync_playwright() as p:
    for gid in [a for a in args if a in PLACES] or list(PLACES):
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_context(viewport={'width': 320, 'height': 340}).new_page(); pg.set_default_timeout(280000); pg.add_init_script(FAKE); errs = []; t = time.time()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: said.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None); said = []; pg.goto(f'http://127.0.0.1:{srv.server_address[1]}{os.environ.get("PAGE", "/vr/")}index.html?{q}')
        try: pg.wait_for_function('window.VR && (VR.ready || VR.dead)', timeout=60000); dead = pg.evaluate('VR.ready ? 0 : VR.dead')
        except Exception as e: dead = 'nothing for a minute'
        r = {'err': f'the page did not reach its doors: {dead} {errs + said}'} if dead else pg.evaluate(WALK, [gid, PLACES[gid]]); b.close()
        if r.get('err'): bad.append(f'{gid} did not load: {r["err"]}'); continue
        out[gid] = dict(sorted(r['things'].items())); print(f'{gid}: {len(out[gid])} kinds of things on tier {r["tier"]}, {time.time() - t:.0f} s'); bad += [f'{gid}, {x}' for x in r['trouble'] + [f'fault {f}' for f in r['faults']] + errs]
if learn: LIST.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8'); print('written:', LIST)
elif 'q=high' not in q: [print(f'  {gid} {k}: {v["n"]} things, {v["t"]} triangles, most in {v["at"]}') for gid in out for k, v in sorted(out[gid].items(), key=lambda e: -e[1]['t'])]
else:
    must = json.loads(LIST.read_text(encoding='utf-8'))
    for gid in out:
        for k, w in must[gid].items():
            h = out[gid].get(k); tell = WHAT.get(k) or ('the undergrowth of the autumn wood' if k.startswith('w ') else ''); say = f'{gid}: "{k}"' + (f' ({tell})' if tell else '')
            if k in LUCK and (not h or h['t'] < .5 * w['t']): print(f'  {say}: fewer than usual or none this time, chance decides')
            elif not h: bad.append(f'{say} is not drawn anywhere any more. It had {w["t"]} triangles in {w["at"]}')
            elif w['t'] > 60 and h['t'] < .5 * w['t']: bad.append(f'{say} has only {h["t"]} of its {w["t"]} triangles ({w["at"]})')
        new = [k for k in out[gid] if k not in must[gid]]
        if new: print(f'  {gid}, not in the list yet (stands.py --learn takes it in):', ', '.join(new))
print('\n'.join(['MISSING or broken:'] + ['  ' + x for x in bad]) if bad else 'everything stands'); sys.exit(1 if bad else 0)
