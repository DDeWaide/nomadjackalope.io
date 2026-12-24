"""Builds host.js and kn.js into my overlay from the repo's sources, with my own work copy of the adapter (src/30_kn*.js joined)."""
import re, pathlib, sys, subprocess, shutil
W=pathlib.Path('/home/claude/work-kn'); REPO=pathlib.Path('/home/claude/nomadjackalope.io')
t=(REPO/'_vr/build.py').read_text()
tmp=W/'dev/tmp/_vr'; shutil.rmtree(W/'dev/tmp',ignore_errors=True); (tmp/'src').mkdir(parents=True)
for f in (REPO/'_vr/src').glob('*'): shutil.copy(f,tmp/'src'/f.name)
for f in (REPO/'_vr').glob('*.py'): shutil.copy(f,tmp/f.name)
parts=sorted((W/'src').glob('30_kn*.js'), key=lambda p:(p.name!='30_kn_a.js',p.name))
parts=sorted((W/'src').glob('30_kn*.js'))
(tmp/'src'/'30_kn.js').write_text('\n'.join(p.read_text() for p in parts))
for f in list((tmp/'src').glob('30_kn_*.js')): f.unlink()
for d in ('_krampusnacht','_fliegenpilz','krampusnacht','fliegenpilz'): (W/'dev/tmp'/d).symlink_to(REPO/d)
r=subprocess.run([sys.executable,str(tmp/'build.py')],capture_output=True,text=True); print(r.stdout[-400:],r.stderr[-1500:])
for f in (W/'dev/tmp/vr').glob('*'):
    if f.is_file(): shutil.copy(f,W/'site/vr'/f.name)
