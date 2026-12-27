"""Builds the page:   python3 _badlands/build.py   ->   badlands/index.html and badlands/game.js
The sources in _badlands/src are joined in the order of their names. badlands/data comes from _badlands/bake."""
import hashlib, json, pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / '_badlands' / 'src'; OUT = ROOT / 'badlands'; OUT.mkdir(exist_ok=True)
parts = sorted(SRC.glob('*.js'))
for f in parts:                                    # a // in the middle of a long line silently ends it: comments are /* */ only
    for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        assert not re.search(r'(?<![:\'"`])//', line), f'{f.name}:{n} has a // comment'
code = "/* built by _badlands/build.py from _badlands/src. Do not edit */\n(() => {\n'use strict';\n" + '\n'.join(f.read_text(encoding='utf-8') for f in parts) + '\n})();\n'
data = b''.join(p.read_bytes() for d in ('data', 'audio') if (OUT / d).is_dir() for p in sorted((OUT / d).iterdir()) if p.is_file())
stamp = hashlib.sha1(code.encode() + data).hexdigest()[:8]; code = code.replace('%STAMP%', stamp)
(OUT / 'game.js').write_text(code, encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'game.js')], check=True)
music = 'audio/music.mp3?v=' + stamp if (OUT / 'audio' / 'music.mp3').exists() else ''; mj = json.loads((OUT / 'audio' / 'music.json').read_text()) if music else {'lead': 0, 'loop': 0}
(OUT / 'index.html').write_text((SRC / '00_shell.html').read_text(encoding='utf-8').replace('%STAMP%', stamp).replace('%MUSIC%', music).replace('%LEAD%', str(mj['lead'])).replace('%LOOP%', str(mj['loop'])), encoding='utf-8')
# the worker that says "this needs the internet" when there is none (_badlands/offline). It holds that page itself
page = re.sub(r'\n\s*', '\n', (ROOT / '_badlands' / 'offline' / 'page.html').read_text(encoding='utf-8')); (OUT / 'sw.js').write_text((ROOT / '_badlands' / 'offline' / 'sw.js').read_text(encoding='utf-8').replace('%PAGE%', json.dumps(page, ensure_ascii=False)), encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'sw.js')], check=True)
print(f'built game.js {len(code) // 1024} KB, data {len(data) // 1024} KB, music {"yes" if music else "none"} | stamp {stamp}')
