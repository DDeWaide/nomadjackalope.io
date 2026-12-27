"""Builds the page:   python3 _shelflife/build.py   ->   shelflife/index.html and shelflife/game.js. Sources in _shelflife/src are joined in the order of their names"""
import hashlib, pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / '_shelflife' / 'src'; OUT = ROOT / 'shelflife'; parts = sorted(SRC.glob('*.js'))
for f in parts:
    if f.name[:2] in ('05', '30', '50', '52', '54', '56', '62', '64', '68', '70', '80', '90'):
        for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1): assert not re.search(r'(?<![:\'"`\\])//', line), f'{f.name}:{n} has a // comment'
good = pathlib.Path('/tmp/sl_good'); good.mkdir(exist_ok=True); text = {}
for f in parts:                                    # while several people write, a file that is half written is replaced by its last good state
    s = f.read_text(encoding='utf-8')
    if subprocess.run(['node', '--check', '--input-type=commonjs', '-'], input='(() => {' + s + '\n})', text=True, capture_output=True).returncode == 0: (good / f.name).write_text(s, encoding='utf-8')
    elif (good / f.name).exists(): s = (good / f.name).read_text(encoding='utf-8'); print('NOT TAKEN, does not parse:', f.name)
    else: raise SystemExit('does not parse: ' + f.name)
    text[f] = s
code = "/* built by _shelflife/build.py from _shelflife/src. Do not edit */\n(() => {\n'use strict';\n" + '\n'.join(text[f] for f in parts) + '\n})();\n'
data = b''.join(p.read_bytes() for d in ('data', 'audio') if (OUT / d).is_dir() for p in sorted((OUT / d).rglob('*')) if p.is_file())
stamp = hashlib.sha1(code.encode() + data).hexdigest()[:8]; code = code.replace('%STAMP%', stamp); (OUT / 'game.new').write_text(code, encoding='utf-8'); (OUT / 'game.new').rename(OUT / 'game.js')
(OUT / 'index.html').write_text((SRC / '00_shell.html').read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8'); print(f'built game.js {len(code) // 1024} KB, data {len(data) // 1024} KB | stamp {stamp}')
