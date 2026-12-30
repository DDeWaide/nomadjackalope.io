"""Fliegenpilz alone, for Meta's store:   python3 _vr/solo/build.py   ->   fliegenpilz/vr/
The same game and the same engine as in the Showman's Chest (/vr/), without the other game: no word, picture, sound, letter or line of it is in what comes out, and the last lines here check that.
_vr/src is read, never changed. What has to be different is either a file of its own (src/ here takes the place of the file with the same name there) or one of the swaps below, each of which
must find its place exactly once. If one does not, somebody changed that line in _vr/src: look at both and write the swap anew. Name, address and words: app.json. _vr/build.py runs this at its end."""
import re, json, hashlib, pathlib, shutil, subprocess
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; SRC = ROOT / '_vr' / 'src'; APP = json.loads((HERE / 'app.json').read_text(encoding='utf-8')); BASE = APP['address']; OUT = ROOT / BASE.strip('/'); OUT.mkdir(parents=True, exist_ok=True)
fill = lambda s, **more: re.sub(r'%([A-Z]+)%', lambda m: {**{k.upper(): v for k, v in APP.items()}, **more}.get(m.group(1), m.group(0)), s)

class Part:
    """one file of the engine, and what is different in it"""
    def __init__(self, name): self.name = name; self.s = (SRC / name).read_text(encoding='utf-8')
    def swap(self, a, b): assert self.s.count(a) == 1, f'{self.name}: expected once, found {self.s.count(a)} times: {a[:90]!r}'; self.s = self.s.replace(a, b); return self
    def cut(self, a, z, b=''):
        """everything from a up to z, z itself stays"""
        assert self.s.count(a) == 1, f'{self.name}: expected once, found {self.s.count(a)} times: {a[:90]!r}'; i = self.s.index(a); j = self.s.find(z, i + len(a)); assert j > 0, f'{self.name}: no end {z[:60]!r}'; self.s = self.s[:i] + b + self.s[j:]; return self

def flow(p):      # one picture on the chest, and what is said there
    p.cut("const DOORS = [{ id: 'kn'", "{ id: 'fp', name: 'Fliegenpilz'", 'const DOORS = [').swap("name: 'Fliegenpilz', line: 'A woodsman, red mushrooms, reindeer. Strong colors.', art: '/vr/cards/fp.webp'", f"name: {json.dumps(APP['short'])}, line: {json.dumps(APP['line'])}, art: '{BASE}title.webp'")
    p.swap("'/vr/room/'", f"'{BASE}room/'").swap("p.mesh.position.set(side * .325, Rm.frames ? .614 : .60, -.02); p.mesh.rotation.set(-.24, -side * .20, 0, 'YXZ');", "p.mesh.position.set(0, Rm.frames ? .614 : .60, -.02); p.mesh.rotation.set(-.24, 0, 0, 'YXZ');").swap("const side = d.id === 'fp' ? -1 : 1; ", '')
    p.swap("d.im = new window.Image(); d.im.src = d.art + '?v=' + VR.stamp;", "d.im = new window.Image(); d.im.onerror = () => setTimeout(() => { d.im.src = d.art + '?v=' + VR.stamp; }, 4000); d.im.src = d.art + '?v=' + VR.stamp;")
    p.swap("[hot, st.f && Math.round(st.f * 40)", "[hot, VR.cut, st.f && Math.round(st.f * 40)").swap("words(g, 'packing', W / 2, y - H * .055, F_(k, H * .045, 0, 1), k.dim,", "words(g, VR.cut ? 'No internet. Waiting for the Wi-Fi' : 'packing', W / 2, y - H * .055, F_(k, H * (VR.cut ? .06 : .045), 0, 1), VR.cut ? k.gold : k.dim,")
    p.cut(", kn: [['Controls', ['Stick: run'", ' };\nfunction drawWings').swap("if (id === 'kn') { q.addColorStop(0, '#0d1a36'); q.addColorStop(1, '#070d1e'); } else { q.addColorStop(0, '#3a1009'); q.addColorStop(1, '#1d0805'); }", "q.addColorStop(0, '#3a1009'); q.addColorStop(1, '#1d0805');")
    p.swap('VR.state = { fp: {}, kn: {} };', 'VR.state = { fp: {} };').cut('  /* a night that was broken off (kn/zz_keep.js) */', "  if (VR.q.get('view')) { VR.choose(id); return; }").swap(', kept = VR.games[id].first && VR.games[id].first.keep;', ';').swap("id === 'kn' ? 'Blood and gore, not for small children.' : ", '')
    p.swap("g.id === 'kn' ? 'The night waits' : ", '').cut("g.id === 'kn' ? 'Old carols", "'Old carols, played with recordings from VSCO 2 CE and FluidR3 GM (CC BY 3.0)', [").swap(" VR.games.kn && VR.games.kn.sound && VR.state.kn.ok && VR.games.kn.sound(VR.snd);", '').swap("h && g.id === 'kn' ? Math.ceil((h.hp || 0) / 10) : 10", '10')
def signs(p):     # the counters, in this game's own letters
    p.cut(", kn: { big: '\"Grenze Gotisch\"'", ', host: {').swap("host: { big: '\"Grenze Gotisch\"', text: '\"IM Fell English\"'", "host: { big: '\"UnifrakturCook\"', text: '\"Fondamento\"'").swap("(k === UIK.kn ? 'rgba(150,26,24,.98)' : 'rgba(168,34,20,.98)')", "'rgba(168,34,20,.98)'")
    p.cut('function railKN(h, env) {', "const vA = new V3(), vB = new V3(); let sayKey = ''").cut('/* the red glass bauble that shows Krampus', 'VR.uiStep = dt => {').swap("(g.id === 'fp' ? railFP : railKN)(h, g.env)", 'railFP(h, g.env)')
    p.cut("const bf = hangBauble(", 'ui.arrows.forEach((p, i) => {', 'const A = h && play && h.points ? h.points : []; ').swap("if (p.im && !q.bare)", 'if (p.im)').swap('show && !(q && q.bare)', 'show')
def room(p):      # both doors carry the mushroom, one picture frame stands in the middle, the lights know one game
    p.swap("base = '/vr/room/'", f"base = '{BASE}room/'").swap("cards.push(flat(Q.cardL, pm([0, 0, .5, .5], 1), 4, 2), flat(Q.cardR, pm([.5, 0, .5, .5], 1), 4, 2))", "cards.push(flat(Q.cardL, pm([0, 0, .5, .5], 1), 4, 2), flat(Q.cardR, pm([0, 0, .5, .5], 1), 4, 2))")
    p.swap('for (let i = 4; i < 6; i++) part[i].makeScale(k, k, k).setPosition(0, -.5 * q * q, 0); }', 'part[5].makeScale(0, 0, 0); part[4].makeScale(k, k, k).setPosition(0, -.5 * q * q, 0).multiply(middle); }\n  const middle = new T.Matrix4().makeTranslation(0, .614, -.02).multiply(new T.Matrix4().makeRotationY(-.20)).multiply(new T.Matrix4().makeTranslation(.325, -.614, .02));')
    p.swap(', kn: [.44, .95, 1.25] }', ' }').swap("s.mood === 'kn' ? sst(.62, 1, night) : 0", '0').swap("ic.set(s.mood === 'kn' ? .34 : 1, s.mood === 'kn' ? .50 : .74, s.mood === 'kn' ? 1 : .42)", 'ic.set(1, .74, .42)')
def storm(p):
    p.cut('kn: [[.150', 'leaves: [[').swap("id = G ? G.id : 'kn', leaf = id === 'fp' && G.G", 'leaf = G && G.G').swap("LOOK[id === 'kn' ? 'kn' : leaf ? 'leaves' : 'snow']", "LOOK[leaf ? 'leaves' : 'snow']").swap("u.uEmber.value = id === 'kn' ? 1 : 0", 'u.uEmber.value = 0')
def alone(p):     # one box to pack, and nothing to wait for
    p.cut('VR.order = () => {', '{ const free = () =>', "VR.order = () => ['fp'];\n").cut('VR.packBoth = async () => {', '/* a long maker, step by step', "VR.packBoth = () => VR.pack('fp');\n").swap('(S.fp.ok || S.kn.ok)', 'S.fp.ok').cut('{ const f0 = VR.choose; VR.choose = id => { if (VR.light()', '\n/* ---------- No shader may take')
CHANGES = {
    '45_flow.js': flow, '16_ui.js': signs, '40_room.js': room, '52_storm.js': storm, '51_alone.js': alone,
    '13_view.js': lambda p: p.swap("(g.id === 'kn' ? 2.35 : 1.62)", '1.62'),
    '46_thin.js': lambda p: p.cut("  /* --- Krampus's village: a torch", '  VR.spare = t =>'),
    '50_stats.js': lambda p: p.cut(", kn: { play: 'Village'", ' }, eveView ='),
}
# notes in the code that speak of the other game stay out as well. Only whole notes, and never one inside a text
def quiet(s): return re.sub(r'/\*(?:(?!\*/).)*?(?:krampus|\bkn\b|\bkn/)(?:(?!\*/).)*?\*/', '', s, flags=re.S | re.I)

OTHER = re.compile(r'''.{0,60}(krampus|['"./]kn\b|\bkn[/:]|Grenze|IM Fell|/vr/(?:room|cards|kn)|blood and gore).{0,60}''', re.I)
own = {f.name: f for f in (HERE / 'src').glob('*.js')}; parts = []
for name in sorted({p.name for p in SRC.glob('*.js')} | set(own)):
    if name[:2] in ('20', '30'): continue
    if name in own: parts.append(own[name].read_text(encoding='utf-8')); continue
    p = Part(name); CHANGES[name](p) if name in CHANGES else None; parts.append(p.s)
host = '/* built by _vr/solo/build.py. Do not edit */\n' + quiet('\n'.join(parts)); game = quiet((ROOT / 'vr' / 'fp.js').read_text(encoding='utf-8')).replace('built by _vr/build.py', 'built by _vr/solo/build.py', 1)
shutil.copy2(ROOT / 'vr' / 'cards' / 'fp.webp', OUT / 'title.webp')
v = json.loads((ROOT / 'vr' / 'room' / 'room.json').read_text())['v']; mine = OUT / 'room' / 'room.json'; assert mine.exists() and json.loads(mine.read_text())['from'] == v, 'the parlour in vr/room was baked anew: run _vr/solo/room.py first'
stamp = hashlib.sha1((host + game).encode() + (OUT / 'title.webp').read_bytes() + mine.read_bytes()).hexdigest()[:8]
page = re.sub(r'\n\s*', '\n', fill((HERE / 'offline.html').read_text(encoding='utf-8')))
icon = lambda n, why: {'src': f'{BASE}icon-{n}.png', 'type': 'image/png', 'sizes': f'{n}x{n}', 'purpose': why}
files = {
    'host.js': host.replace('%STAMP%', stamp), 'game.js': game, 'index.html': fill((HERE / 'page.html').read_text(encoding='utf-8'), STAMP=stamp), 'sw.js': (HERE / 'sw.js').read_text(encoding='utf-8').replace('%PAGE%', json.dumps(page, ensure_ascii=False)),
    'app.webmanifest': json.dumps({'id': BASE, 'name': APP['name'], 'short_name': APP['short'], 'description': APP['description'], 'lang': 'en-US', 'start_url': BASE + '?app=1', 'scope': BASE, 'display': 'standalone', 'orientation': 'landscape', 'background_color': '#0b0806', 'theme_color': '#0b0806', 'categories': ['games'], 'icons': [icon(192, 'any'), icon(512, 'any'), icon(512, 'maskable')]}, indent=1, ensure_ascii=False) + '\n'}
for n, s in files.items():
    bad = OTHER.search(s.replace(BASE, '/HERE/')); assert not bad, f'{n} still holds something of the other game: {bad.group(0)!r}'; left = re.search(r'%[A-Z]+%', s); assert not left, f'{n}: {left.group(0)} was not filled in'
    (OUT / n).write_text(s, encoding='utf-8')
for n in ('host.js', 'game.js', 'sw.js'): subprocess.run(['node', '--check', str(OUT / n)], check=True)
for n in (192, 512): assert (OUT / f'icon-{n}.png').exists(), 'no icon: run _vr/solo/icon.py'
print('built', APP['name'], 'at', BASE + ':', ', '.join(f'{k} {len(s.encode()) // 1024} KB' for k, s in files.items()), '| stamp', stamp)
