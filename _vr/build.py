"""Builds the VR page: python3 _vr/build.py   ->  vr/index.html, vr/host.js, vr/fp.js, vr/kn.js
The two flat games are read, never written. Their sources go into one function each; the adapter comes last inside it."""
import re, json, hashlib, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / '_vr' / 'src'; OUT = ROOT / 'vr'; OUT.mkdir(exist_ok=True)
NAMES = 'window document location localStorage addEventListener removeEventListener requestAnimationFrame cancelAnimationFrame innerWidth innerHeight devicePixelRatio matchMedia fetch Image Audio self THREE'.split()

def swap(s, a, b, n=1):
    assert s.count(a) == n, f'expected {n} of {a[:70]!r}, found {s.count(a)}'
    return s.replace(a, b)

def game(gid, folder, base, adapter, swaps):
    src = ROOT / folder / 'src'
    shell = (src / '00_shell.html').read_text(encoding='utf-8')
    css = '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', shell, re.S)).replace(':root', ':host')
    body = re.search(r'<body[^>]*>(.*)', shell, re.S); html = body.group(1) if body else shell[shell.index('</head>') + 7:] if '</head>' in shell else shell
    html = re.sub(r'<style[^>]*>.*?</style>|<script[^>]*>.*?</script>|</?body[^>]*>|</html>', '', html, flags=re.S)
    code = '\n'.join(f.read_text(encoding='utf-8') for f in sorted(src.glob('0*.js')))
    for a, b in swaps: code = swap(code, a, b)
    ad = (SRC / adapter); extra = ad.read_text(encoding='utf-8') if ad.exists() else 'return {};'
    js = (f'/* built by _vr/build.py from {folder}/src and _vr/src/{adapter}. Do not edit */\n'
          f'VR_GAMES.{gid} = {{ base: {json.dumps(base)}, names: {json.dumps(NAMES)}, shell: {json.dumps({"css": css, "html": html})},\n'
          f'run: function (VR, VR_ENV, {", ".join(NAMES)}) {{\n{code}\n/* ================= the VR adapter ================= */\n{extra}\n}} }};\n')
    (OUT / f'{gid}.js').write_text(js, encoding='utf-8'); return js

# the flat page's own stamp, so a browser never mixes old and new pictures
VER = re.search(r"const VER = '(\?v=[0-9a-f]+)';", (ROOT / 'krampusnacht' / 'index.html').read_text(encoding='utf-8')).group(1)
files = {
    'fp.js': game('fp', '_fliegenpilz', '/fliegenpilz/', '20_fp.js', [('\nboot();', '\n')]),
    'kn.js': game('kn', '_krampusnacht', '/krampusnacht/', '30_kn.js', [("const VER = '';", f"const VER = '{VER}';"), ('else go(hot && hot.data); }', '}')]),
}
host = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in sorted(p.name for p in SRC.glob('*.js')) if f[:2] not in ('20', '30'))
data = b''.join(p.read_bytes() for d in ('cards', 'kn', 'room') if (OUT / d).is_dir() for p in sorted((OUT / d).iterdir()) if p.is_file())
files['host.js'] = '/* built by _vr/build.py. Do not edit */\n' + host
stamp = hashlib.sha1(''.join(files.values()).encode() + data).hexdigest()[:8]; files['host.js'] = files['host.js'].replace('%STAMP%', stamp); (OUT / 'host.js').write_text(files['host.js'], encoding='utf-8')
for f in files: subprocess.run(['node', '--check', str(OUT / f)], check=True)
shell = SRC / '00_shell.html'
if shell.exists(): (OUT / 'index.html').write_text(shell.read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8')
print('built', ', '.join(f'{k} {len(v) // 1024} KB' for k, v in files.items()), '| stamp', stamp)
