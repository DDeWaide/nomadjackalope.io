#!/usr/bin/env python3
"""Builds every sound of the game and the manifest that names them.

  build_audio.py [sfx] [rooms] [music] [voices] [manifest] [--raw FOLDER] [--only a,b]

Raw recordings (made with ElevenLabs) live outside the repo: FOLDER/sfx, FOLDER/amb, FOLDER/mus, FOLDER/vo.
Name the steps whose recordings you have; everything else keeps its finished files. Those go to out/, their timings to
manifest.json, and every run ends by turning that into engine/src/10_songs.js.

A weekly episode needs no new sound but its voice lines (voice.py): packs pick `music` and `amb` from the names in 10_songs.js.
  A song      FOLDER/mus/NAME.mp3, a function NAME in music.py (tempo, bars, what plays on top) and its place in CUES.
              About 13 credits a second. This gets a recording that can be looped: give the tempo and the key, ask for "the full
              band from the very first beat at constant volume, like an excerpt cut from the middle of a longer track", and
              never write intro, outro, build or fade. The tempo comes out exact, and beat one sits at the start of the file.
  An effect   a recipe in effects.py and its line in the table R at the end. About 5 credits a second, or nothing if it is drawn.
  A room      a function in rooms.py and its place in ALL. Record 9 seconds.
Scenes call them by name: playSong('ep1'), ambience('wind'), sfx('clue'). A name that is missing stays silent.
Levels: music -17 LUFS, room tone 12 to 17 dB below it, voices about 11 dB above the music, which steps back for them.
"""
import argparse
import json
import pathlib
import sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import numpy as np                                          # noqa: E402
from dsp import SR, db, encode, fade, gain, load, lufs, noise, punch, true_peak    # noqa: E402

OUT = HERE / "out"
STATE = HERE / "manifest.json"
SONGS_JS = HERE.parent / "engine" / "src" / "10_songs.js"
KEYS = ("j", "gap", "dip", "seq", "key", "ui", "loop", "whole", "hold", "once")
MARK, FIRST, GAP, ROLL = 0.1, 0.32, 0.09, 0.1               # sprite: where the click sits, where sounds start, silence between, spare loop at each end


def state():
    return json.loads(STATE.read_text()) if STATE.exists() else {"SONGS": {}, "SFX": {"file": "", "mark": 0, "clips": {}}, "AMB": {}, "VOICE": {}}


def keep(s):
    STATE.write_text(json.dumps(s, indent=1, sort_keys=True) + "\n")


def pack(clips, path, kbps):
    """clips: [(key, samples, is_loop)]. Writes one mono mp3 with a click at MARK and returns key -> [start, length]."""
    parts, at, where = [], 0, {}
    head = np.zeros(int(FIRST * SR))
    i = int(MARK * SR)
    head[i:i + 3] = [0.95, -0.6, 0.2]                         # the click a decoder's padding is measured by
    parts.append(head)
    at += len(head)
    for key, x, loop in clips:
        if loop:
            r = int(ROLL * SR)
            body = np.concatenate([x[-r:], x, x[:r]])
            where[key] = [round((at + r) / SR, 4), round(len(x) / SR, 5)]
            body[:200] *= np.linspace(0, 1, 200)
            body[-200:] *= np.linspace(1, 0, 200)
        else:
            body = x
            where[key] = [round(at / SR, 4), round(len(x) / SR, 4)]
        parts += [body, np.zeros(int(GAP * SR))]
        at += len(body) + int(GAP * SR)
    y = np.concatenate(parts + [np.zeros(int(0.12 * SR))])
    encode(path, y, kbps)
    return where, len(y) / SR


def build_sfx(raw, s):
    import effects
    effects.RAW = raw / "sfx"
    clips, meta = [], {}
    for name, (takes, m) in effects.recipes().items():
        lv = []
        for i, x in enumerate(takes):
            x = np.asarray(x) - np.mean(x)
            x = x * gain(-1.2 - true_peak(x)) if not m.get("loop") else x * gain(-4 - true_peak(x))
            lv.append(punch(x))
            clips.append((f"{name}#{i}", x if m.get("loop") else fade(x, 0.0004, 0.004), bool(m.get("loop"))))
        # one volume for all takes, so takes are first brought to the same loudness
        ref = min(lv)
        for i in range(len(takes)):
            k = len(clips) - len(takes) + i
            clips[k] = (clips[k][0], clips[k][1] * gain(ref - lv[i]), clips[k][2])
        c = {"v": round(float(gain(m["loud"] - ref)), 3)}
        for k in KEYS:
            if k in m:
                c[k] = m[k]
        meta[name] = c
    # quiet sounds sit together and loud ones too: the encoder shares its bits more fairly
    clips.sort(key=lambda c: (meta[c[0].split("#")[0]]["v"], c[0]))
    where, sec = pack(clips, OUT / "sfx.mp3", 80)              # mono: as good as 160 in stereo
    for name, c in meta.items():
        c["t"] = [where[k] for k in sorted((k for k in where if k.split("#")[0] == name), key=lambda k: int(k.split("#")[1]))]
    for name, like in effects.ALIAS.items():                  # other names scenes use for the same sound
        meta.setdefault(name, meta[like])
    s["SFX"] = {"file": "sfx.mp3", "mark": MARK, "clips": meta}
    size = (OUT / "sfx.mp3").stat().st_size
    print(f"sfx.mp3  {len(meta)} names, {len(clips)} clips, {sec:.1f} s, {size / 1024:.0f} KB")
    top = sorted(((c["v"], n) for n, c in meta.items()), reverse=True)[:4]
    print("   loudest volumes:", ", ".join(f"{n} {v}" for v, n in top))


def js(v):
    """Compact JavaScript for plain data."""
    if isinstance(v, dict):
        return "{ " + ", ".join(f"{k if k.isidentifier() else json.dumps(k)}: {js(x)}" for k, x in v.items()) + " }" if v else "{}"
    if isinstance(v, (list, tuple)):
        return "[" + ", ".join(js(x) for x in v) + "]"
    return json.dumps(v)


def write_js(s):
    def table(name, d):
        return f"const {name} = {{\n" + "".join(f"  {k if k.isidentifier() else json.dumps(k)}: {js(d[k])},\n" for k in sorted(d)) + "};\n" if d else f"const {name} = {{}};\n"
    order = ("t", "v") + KEYS
    clips = {n: {k: c[k] for k in order if k in c} for n, c in s["SFX"]["clips"].items()}
    body = "".join(f"  {n}: {js(clips[n])},\n" for n in sorted(clips))
    SONGS_JS.write_text(
        "// ---------------------------------------------------------------------------\n"
        "// The sound manifest. Written by audio/build_audio.py: do not edit by hand.\n"
        "// SONGS and AMB: f file, s where it starts and d how long it is (seconds), w where a loop wraps\n"
        "// (the smoothest spot just before s), v volume, bpm, k key in semitones from D.\n"
        "// SFX: t takes as [start, length], v volume, j random pitch spread, gap shortest time between\n"
        "// two, dip how far and how long the music steps back, seq takes in order, key follows the song's\n"
        "// key, ui no echo, loop (whole: from its start, hold: seconds it lasts after each call,\n"
        "// once: seconds it lasts when called only once).\n"
        "// AMB also says how the place echoes: room [amount, 0 small room or 1 hall].\n"
        "// VOICE: one sheet per episode, lines as id: [start, length, volume].\n"
        "// ---------------------------------------------------------------------------\n"
        + table("SONGS", s["SONGS"]) + f"const SFX = {{ file: {js(s['SFX']['file'])}, mark: {js(s['SFX']['mark'])}, clips: {{\n{body}}} }};\n" + table("AMB", s["AMB"]) + table("VOICE", s["VOICE"]), encoding="utf-8")
    print("wrote", SONGS_JS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("steps", nargs="*", default=[])
    ap.add_argument("--raw", default="/home/claude/work/gen/audio")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    raw, only = pathlib.Path(a.raw), [x for x in a.only.split(",") if x]
    steps = a.steps or ["sfx", "rooms", "music", "voices", "manifest"]
    OUT.mkdir(exist_ok=True)
    new = {"SONGS": {}, "AMB": {}, "VOICE": {}}
    if "sfx" in steps:
        if (raw / "sfx").is_dir():
            build_sfx(raw, new)
        else:
            print("sfx: no recordings, kept as they are")
    if "rooms" in steps:
        import rooms
        new["AMB"] = rooms.build(raw / "amb", OUT, only)
    if "music" in steps:
        import music
        new["SONGS"] = music.build(raw / "mus", OUT, only)
    if "voices" in steps and (HERE / "voice.py").exists():
        import voice                                          # voice.build(raw, out, only, pack) -> {"ep1": {"f", "mark", "lines": {id: [start, length, volume]}}}
        new["VOICE"] = voice.build(raw / "vo", OUT, only, pack)
    s = state()                                               # read last: another step may have finished while this one worked
    for part in ("SONGS", "AMB", "VOICE"):
        s[part].update(new[part])
    if "SFX" in new:
        s["SFX"] = new["SFX"]
    keep(s)
    write_js(s)


if __name__ == "__main__":
    main()
