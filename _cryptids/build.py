"""Builds the page:   python3 _cryptids/build.py   ->   cryptids/index.html and cryptids/game.js
The sources in _cryptids/src are joined in the order of their names. cryptids/data comes from _cryptids/bake, cryptids/audio from _cryptids/audio."""
import hashlib, pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / '_cryptids' / 'src'; OUT = ROOT / 'cryptids'; OUT.mkdir(exist_ok=True); parts = sorted(SRC.glob('*.js'))
for f in parts:                                    # a // in the middle of a long line silently ends it: comments are /* */ only
    for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1): assert not re.search(r'(?<![:\'"`])//', line), f'{f.name}:{n} has a // comment'
def taken(m):                                      # the street's own words: the statements of these names out of one of its sources
    L = (ROOT / '_cryptids' / m[1]).read_text(encoding='utf-8').splitlines(); out = []
    for name in m[2].split():
        i = next(i for i, l in enumerate(L) if re.match(r'\s*(const )?' + re.escape(name) + ' = ', l)); own = []; text = L[i].count('`') % 2 or L[i].rstrip().endswith('+ `')
        for l in L[i:]:
            own.append(l); t = '\n'.join(own)
            if (t.count('`') >= 2 and l.rstrip().endswith('`;')) if text else (t.count('{') == t.count('}') and l.rstrip().endswith(';')): break
        out += own
    return '\n'.join(out)
code = "/* built by _cryptids/build.py from _cryptids/src. Do not edit */\n(() => {\n'use strict';\n" + re.sub(r'/\*TAKE (\S+) ([^*]+)\*/', taken, '\n'.join(f.read_text(encoding='utf-8') for f in parts)) + '\n})();\n'
# the finder runs beside the page, in a file of its own
beside = '/* built by _cryptids/build.py from _cryptids/street. Do not edit */\n\'use strict\';\n' + '\n'.join(re.sub(r'^export ', '', re.sub(r"^import .*\n", '', (ROOT / '_cryptids' / 'street' / f).read_text(encoding='utf-8'), flags=re.M), flags=re.M) for f in ('finder.js', 'eye.js', 'scout.js', 'scout_net.js')); (OUT / 'scout.js').write_text(beside, encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'scout.js')], check=True)
data = beside.encode() + b''.join(p.read_bytes() for d in ('data', 'audio') if (OUT / d).is_dir() for p in sorted((OUT / d).iterdir()) if p.is_file())
stamp = hashlib.sha1(code.encode() + data).hexdigest()[:8]; code = code.replace('%STAMP%', stamp); (OUT / 'game.js').write_text(code, encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'game.js')], check=True)
(OUT / 'index.html').write_text((SRC / '00_shell.html').read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8'); print(f'built game.js {len(code) // 1024} KB, data {len(data) // 1024} KB | stamp {stamp}')
