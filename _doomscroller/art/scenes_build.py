#!/usr/bin/env python3
"""Rebuild all key art into art/out: python3 scenes_build.py  (needs the paintings listed in scenes_sources.py in $DS_GEN)."""
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
for script in ("scenes_title", "scenes_logo", "scenes_rooms", "scenes_basement", "scenes_paper", "scenes_covers", "scenes_parts"):
    print("==", script)
    subprocess.run([sys.executable, str(HERE / f"{script}.py")], check=True)
