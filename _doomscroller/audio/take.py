#!/usr/bin/env python3
"""Saves finished ElevenLabs takes where voice.py looks for them, with the time of every word.

  take.py STATUS_FILE NAME [NAME ...]      one name per take, in the order of the calls ("-" skips one)

STATUS_FILE is the answer of creative_get_flow_run_status, saved to a file (ask the connector to save its result). Each take
becomes RAW/NAME.mp3 and RAW/NAME.json {voice, voice_id, prompt, credits, sec, words, generation}. The links in the answer expire,
so save the takes the same day. Never ask for a take twice: every call is charged.
"""
import json
import pathlib
import re
import subprocess
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from voice import RAW  # noqa: E402

if len(sys.argv) < 3:
    sys.exit(__doc__)
RAW.mkdir(parents=True, exist_ok=True)
text = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
data = json.JSONDecoder().raw_decode(text[text.find("{"):])[0]
if isinstance(data.get("content"), list):                    # some clients wrap the answer once more
    data = json.loads(data["content"][0]["text"])
media, order = {m["generation_id"]: m for m in data.get("media", [])}, data["session_ids"]


def place(g):
    m = re.search(r"content_generation/([A-Za-z0-9]+)/", g.get("content_url") or "")
    return order.index(m.group(1)) if m and m.group(1) in order else 999


print("all finished:", data["all_completed"], " failures:", data["failures"])
bad = 0
for g, name in zip(sorted(data["generations"], key=place), sys.argv[2:]):
    m = media.get(g["id"])
    if name == "-":
        continue
    if g["status"] != "completed" or not m:
        print(name, g["status"])
        bad += 1
        continue
    mp3, credits = RAW / f"{name}.mp3", (g.get("price") or {}).get("credits")
    got = subprocess.run(["curl", "-sS", "-L", "--fail", "-o", str(mp3), m.get("master_url") or g["content_url"]], capture_output=True, text=True)
    if got.returncode or not mp3.exists():
        print(name, "could not be fetched:", got.stderr.strip()[:200])
        bad += 1
        continue
    (RAW / f"{name}.json").write_text(json.dumps({
        "voice": m["voice"]["name"], "voice_id": m["voice"]["voice_id"], "prompt": m["prompt"], "credits": credits,
        "sec": m["duration_secs"], "words": m.get("words") or [], "generation": g["id"]}, indent=1), encoding="utf-8")
    print(f"{name}: {m['voice']['name']}, {credits} credits, {m['duration_secs']} s, {len(m.get('words') or [])} words, {mp3.stat().st_size} bytes")
sys.exit(1 if bad else 0)
