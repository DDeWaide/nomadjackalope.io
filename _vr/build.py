"""Builds the VR page: python3 _vr/build.py   ->  vr/index.html, vr/host.js, vr/fp.js, vr/kn.js
The two flat games are read, never written. Their sources go into one function each; the adapter comes last inside it."""
import re, json, hashlib, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / '_vr' / 'src'; OUT = ROOT / 'vr'; OUT.mkdir(exist_ok=True)
NAMES = 'window document location localStorage addEventListener removeEventListener requestAnimationFrame cancelAnimationFrame innerWidth innerHeight devicePixelRatio matchMedia fetch Image Audio self THREE'.split()

def swap(s, a, b, n=1):
    assert s.count(a) == n, f'expected {n} of {a[:70]!r}, found {s.count(a)}'
    return s.replace(a, b)

def paused(*steps):
    """Long preparations in one go make the page stand still, and a headset's browser then says that it is not responding. So the
    copies built here take a breath between the steps named. What is done, and in which order, stays the same."""
    return ('; '.join(steps) + ';', '; await VR.breath(); '.join(steps) + ';')

def painted(code):
    """The same for the little pictures each game paints for itself: one at a time."""
    m = re.search(r'\nfunction makeTextures\(\) \{\n.*?\n\}\n', code, re.S); body = m.group(0)
    new = body.replace('function makeTextures', 'async function makeTextures', 1).replace('\n  TX.', '\n  await VR.breath(); TX.')
    return swap(code[:m.start()] + new + code[m.end():], ' makeTextures(); ', ' await makeTextures(); ')

def leaks(code, parts):
    """A function declared inside a block of a part file still takes over a name outside of it (old JavaScript), so a helper called
    "step" would silently replace the game's own step. Names are compared here before that can happen."""
    names = lambda s, pat: {m.group(1) for m in re.finditer(pat, s, re.M)}
    own = names(code, r'^(?:async )?function\*?\s+(\w+)') | names(code, r'^var\s+(\w+)'); bad = []
    for f in parts: bad += [f'{f.name}: {n}' for n in sorted(names(f.read_text(encoding='utf-8'), r'(?:^[ \t]+|[;{}][ \t]*)(?:async )?function\*?\s+(\w+)') & own)]
    assert not bad, 'these helpers would replace functions of the game, rename them: ' + ', '.join(bad)

def game(gid, folder, base, adapter, swaps):
    src = ROOT / folder / 'src'
    shell = (src / '00_shell.html').read_text(encoding='utf-8')
    css = '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', shell, re.S)).replace(':root', ':host')
    body = re.search(r'<body[^>]*>(.*)', shell, re.S); html = body.group(1) if body else shell[shell.index('</head>') + 7:] if '</head>' in shell else shell
    html = re.sub(r'<style[^>]*>.*?</style>|<script[^>]*>.*?</script>|</?body[^>]*>|</html>', '', html, flags=re.S)
    code = '\n'.join(f.read_text(encoding='utf-8') for f in sorted(src.glob('0*.js')))
    for s in swaps: code = s(code) if callable(s) else swap(code, *s)
    ad = (SRC / adapter); extra = ad.read_text(encoding='utf-8') if ad.exists() else 'return {};'
    parts = sorted((SRC / gid).glob('*.js')); leaks(code + extra, parts); extra = swap(extra, '/* @parts */', '\n'.join(f.read_text(encoding='utf-8') for f in parts))
    js = (f'/* built by _vr/build.py from {folder}/src and _vr/src/{adapter}. Do not edit */\n'
          f'VR_GAMES.{gid} = {{ base: {json.dumps(base)}, names: {json.dumps(NAMES)}, shell: {json.dumps({"css": css, "html": html})},\n'
          f'run: function (VR, VR_ENV, {", ".join(NAMES)}) {{\n{code}\n/* ================= the VR adapter ================= */\n{extra}\n}} }};\n')
    (OUT / f'{gid}.js').write_text(js, encoding='utf-8'); return js

# the flat page's own stamp, so a browser never mixes old and new pictures
VER = re.search(r"const VER = '(\?v=[0-9a-f]+)';", (ROOT / 'krampusnacht' / 'index.html').read_text(encoding='utf-8')).group(1)
files = {
    'fp.js': game('fp', '_fliegenpilz', '/fliegenpilz/', '20_fp.js', [('\nboot();', '\n'), painted,
        paused('makeMaterials()', 'Stamps.init(PHONE ? 1536 : 2048)', 'Post.init()'), paused('buildVillage()', 'Sky.make()'), paused('initShrooms()', 'initToys()', 'initDeer()', 'man = new Woodsman()', 'sled = makeSled()', 'sleigh = new Sleigh()'), paused('setStage()', 'reset()', "resize(); addEventListener('resize', resize)")]),
    'kn.js': game('kn', '_krampusnacht', '/krampusnacht/', '30_kn.js', [("const VER = '';", f"const VER = '{VER}';"), ('else go(hot && hot.data); }', '}'), painted,
        paused('makeMaterials()', "makeFigureParts(); await tell('Waking Krampus', .88)", 'Stamps.init()', 'Bodies.init()', 'Post.init()', 'openPlaces()', 'village.img = vi'), paused('Stage.init()', 'Bits.init()', 'fire = new Fire(fb, ft)', 'makeAmbience()', 'kr = new Krampus()', 'kr.to(scene)'),
        ('for (const r of [null, ...rooms]) survey(r); Wreck.init(); for (const r of rooms) fillRoom(r);', 'for (const r of [null, ...rooms]) { survey(r); await VR.breath(); } Wreck.init(); for (const r of rooms) { fillRoom(r); await VR.breath(); }'), paused('resize()', 'place(null)', 'K.y = groundH(K.x, K.z)', 'populate()')]),
}
host = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in sorted(p.name for p in SRC.glob('*.js')) if f[:2] not in ('20', '30'))
data = b''.join(p.read_bytes() for d in ('cards', 'kn', 'room') if (OUT / d).is_dir() for p in sorted((OUT / d).iterdir()) if p.is_file())
files['host.js'] = '/* built by _vr/build.py. Do not edit */\n' + host
stamp = hashlib.sha1(''.join(files.values()).encode() + data).hexdigest()[:8]; files['host.js'] = files['host.js'].replace('%STAMP%', stamp); (OUT / 'host.js').write_text(files['host.js'], encoding='utf-8')
for f in files: subprocess.run(['node', '--check', str(OUT / f)], check=True)
shell = SRC / '00_shell.html'
if shell.exists(): (OUT / 'index.html').write_text(shell.read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8')
print('built', ', '.join(f'{k} {len(v) // 1024} KB' for k, v in files.items()), '| stamp', stamp)
