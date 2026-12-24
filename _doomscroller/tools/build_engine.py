#!/usr/bin/env python3
"""Kept for old notes and scheduled prompts: the build is tools/build.py now.

Usage: build_engine.py <engine dir, ignored> <out index.html>     same as: build.py <folder of out index.html>
"""
import pathlib
import subprocess
import sys

sys.exit(subprocess.call([sys.executable, str(pathlib.Path(__file__).resolve().parent / "build.py"), str(pathlib.Path(sys.argv[2]).parent)]))
