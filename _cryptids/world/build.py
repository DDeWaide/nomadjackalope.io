"""python3 _cryptids/world/build.py   ->   cryptids/block.html and cryptids/block.js (the sources in _cryptids/world/src, joined in the order of their names)"""
import hashlib, pathlib, re, shutil, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[2]; W = ROOT / '_cryptids' / 'world'; SRC = W / 'src'; OUT = ROOT / 'cryptids'; first = ['10_data.js', '05_build.js']; parts = [SRC / f for f in first] + [f for f in sorted(SRC.glob('*.js')) if f.name not in first]
for f in parts:
    for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1): assert not re.search(r'(?<![:\'"`])//', line), f'{f.name}:{n} has a // comment'
for a in ('brookside_cards.json',):
    if (W / 'data' / a).exists(): shutil.copy(W / 'data' / a, OUT / 'world' / a)
code = "/* built by _cryptids/world/build.py from _cryptids/world/src. Do not edit */\n(() => {\n'use strict';\n" + '\n'.join(f.read_text(encoding='utf-8') for f in parts) + '\n})();\n'; stamp = hashlib.sha1(code.encode()).hexdigest()[:8]; (OUT / 'block.js').write_text(code, encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'block.js')], check=True); (OUT / 'block.html').write_text((SRC / '00_shell.html').read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8'); print(f'built block.js {len(code) // 1024} KB from {len(parts)} parts, stamp {stamp}')
