"""python3 _cryptids/world/build.py [sources to leave out]   ->   cryptids/block.html and cryptids/block.js (the sources in _cryptids/world/src, joined in the order of their names)
Other scripts use names() and join() to make the same page in memory (try_play.py)."""
import hashlib, pathlib, re, subprocess
ROOT = pathlib.Path(__file__).resolve().parents[2]; W = ROOT / '_cryptids' / 'world'; SRC = W / 'src'; OUT = ROOT / 'cryptids'; FIRST = ['10_data.js', '05_build.js']
def names(more=(), without=()):
    return FIRST + sorted(({f.name for f in SRC.glob('*.js')} | set(more)) - set(FIRST) - set(without))
def check(name, text):
    for n, line in enumerate(text.splitlines(), 1): assert not re.search(r'(?<![:\'"`])//', line), f'{name}:{n} has a // comment'
    return text
def fill(text):
    """/*TAKE path*/ in a source is replaced by that file (path from the workshop's root, _cryptids): how the street borrows code of the museum"""
    return re.sub(r'/\*TAKE ([\w./-]+)\*/', lambda m: check(m[1], (ROOT / '_cryptids' / m[1]).read_text(encoding='utf-8')), text)
def join(swap=None, without=()):
    """swap: {name: path} takes another file in place of a source, or adds it. without: names of sources that are left out"""
    swap = swap or {}; parts = [(n, pathlib.Path(swap.get(n) or SRC / n).read_text(encoding='utf-8')) for n in names(swap, without)]
    return "/* built by _cryptids/world/build.py from _cryptids/world/src. Do not edit */\n(() => {\n'use strict';\n" + '\n'.join(fill(check(n, t)) for n, t in parts) + '\n})();\n'
if __name__ == '__main__':
    import sys; without = [a for a in sys.argv[1:] if a.endswith('.js')] # build.py 67_fear.js: leaves out what is still being written
    code = join(None, without); stamp = hashlib.sha1(code.encode()).hexdigest()[:8]; (OUT / 'block.js').write_text(code, encoding='utf-8'); subprocess.run(['node', '--check', str(OUT / 'block.js')], check=True); (OUT / 'block.html').write_text((SRC / '00_shell.html').read_text(encoding='utf-8').replace('%STAMP%', stamp), encoding='utf-8'); print(f'built block.js {len(code) // 1024} KB from {len(names((), without))} parts, stamp {stamp}' + (', without ' + ' '.join(without) if without else ''))
