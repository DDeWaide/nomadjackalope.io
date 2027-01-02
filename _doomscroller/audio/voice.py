#!/usr/bin/env python3
"""The voices: who speaks, how to ask for it, and how a take becomes finished lines.

  voice.py sheet [6 1 ...]     what is still to be recorded: the calls to make, in this order, and their cost (ElevenLabs, eleven_v4)
  voice.py check               lines without a take, or whose words changed after they were recorded
  voice.py cut [6 1 ...]       cut the takes, finish every line, write out/vo_epN.mp3 and voice.json

Takes live outside the repo in RAW: NAME.mp3 beside NAME.json {voice_id, prompt, words: [{text, start, end}]}. The words come
with the finished generation (creative_get_flow_run_status, media[].words); takes over a minute come without them, so a call has
at most MOST lines and LONG letters. One paragraph of a prompt is one line of the game and is found again by its words, so the order
in a call is free and a changed line simply has no take until it is recorded. The newest take of a line wins unless TUNE names
another. A new number in the text needs its spoken form in NUMBERS, a new episode its true line in SOFT. The first line or two of a
call tend to be a whisper: name some that may be one in HUSH. Directions are paid for by the letter, like the words, so ask for the
sheet of several episodes at once: they share their calls.
build_audio.py calls build(), which reads voice.json: `build_audio.py voices manifest` puts the timings into the game.
"""
import json
import pathlib
import re
import subprocess
import sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import numpy as np                                          # noqa: E402
import scipy.signal as ss                                   # noqa: E402
from dsp import SR, db, encode, eq, fade, gain, hp, load, lp, lufs, room, true_peak    # noqa: E402

RAW = pathlib.Path("/home/claude/work/gen/voice")
OUT = HERE / "out"
STATE = HERE / "voice.json"
MARK, FIRST, GAP, KBPS = 0.1, 0.32, 0.15, 80                 # the click a decoder's padding is measured by, the first line, silence between lines
LOUD, PEAK, EDGE = -18.0, -2.2, 0.06                         # LUFS of every line, its true peak in dB, fades

CAST = {                                                     # ElevenLabs voice library
    "HIM": ("SfskeM4E88r6Sug3as3P", "Brad - Phone Memos"),
    "MOM": ("5u41aNhyCU6hXOcjPPv0", "Carol - Relatable, Real, Cool, Senior"),
    "DOOR": ("I3pTAt57xcqDKlcoRiGB", "Justin Confident Service Admin"),
}
# Directions that worked. "whisper", "hushed", "mutter" and "tired" lose the voice altogether, "alarmed" makes him shout.
DIRECT = {"dry": "[raspy, deadpan]", "crawl": "[raspy movie trailer voice]", "soft": "[raspy, soft]", "MOM": "[warm, sleepy, gently calling]", "DOOR": "[warmly] [slowly]", "MARMOT": "[flat]"}
SOFT = ["never have to", "long enough. it changes", "outlive my name", "obituaries said six", "never for us", "the guards do",
        "you hear it stop", "people pick the nice one", "so i scroll", "nobody looked for me", "ever said that to me"]      # the true and quiet one of each episode
HUSH = ["leave the music on", "wet floor", "all they ever asked", "every exit is", "nice tape", "do i knock", "good night, you two",
        "being followed", "this is nobody", "mentioned infinity", "watch each other", "the log is in here", "in that tube", "almost waved", "last tube is empty", "still warm"]                # these may come out as a whisper
MOST, LONG = 20, 700                                         # lines and letters in one call

# ---- what is said ------------------------------------------------------------
LINES_JS = r"""
const fs = require('fs'), dir = process.argv[1], PACKS = [], out = {};
for (const f of fs.readdirSync(dir).filter((n) => /^05_pack_\d+\.js$/.test(n)).sort()) eval(fs.readFileSync(dir + '/' + f, 'utf8').replace(/const (EP\d+)/, 'var $1'));
for (const e of PACKS) {
  const L = [], add = (id, who, text, face) => L.push({ id, who, text, face });
  e.cold.forEach((c, i) => add('cold' + i, 'HIM', c.note, 'cold'));
  add('snap', 'HIM', e.snap, 'snap');
  e.crawl.forEach((c, i) => add('crawl' + i, 'HIM', c, 'crawl'));
  e.stages.forEach((s, k) => {
    const own = s.feed || s.stamp || s.signal || s.poly, t = own ? own.thoughts : (s.descent ? s.descent.thoughts : s.thoughts) || [];
    t.forEach((q, i) => add('l' + k + 't' + i, 'HIM', q.text || q, q.face || 'neutral'));
  });
  if (e.boss) add('bosst', 'HIM', e.boss.thought, 'neutral');
  e.ending.forEach((l, i) => add('end' + i, l.who, l.text, 'end'));
  out['ep' + e.number] = L;
}
console.log(JSON.stringify(out));
"""
NUMBERS = [(r"\$2,000", "two thousand dollars"), (r"95%", "ninety-five percent"), (r"6,208", "six thousand, two hundred eight"), (r"\b612\b", "six hundred twelve"),
           (r"\b1997\b", "nineteen ninety-seven"), (r"3:07", "three oh seven"), (r"\b3 a\.m\.", "three a.m."), (r"\b31\b", "thirty-one"), (r"\b32\b", "thirty-two"), (r"\b80\b", "eighty"),
           (r"\b700\b", "seven hundred"), (r"\b122\b", "one hundred twenty-two"), (r"\b50\b", "fifty"), (r"\b4\.2\b", "four point two"), (r"\b1960\b", "nineteen sixty"),
           (r"\b2026\b", "twenty twenty-six"), (r"\b13th\b", "thirteenth"), (r"\b13\b", "thirteen"), (r"\b3:54 p\.m\.", "three fifty-four p.m.,"), (r"\b3:54\b", "three fifty-four"),
           (r"\b79,000\b", "seventy-nine thousand"), (r"\b20 billion\b", "twenty billion"), (r"\bJanuary 1\b", "January first"), (r"\bjanuary 4\b", "January fourth"), (r"\bchristmas\b", "Christmas"), (r"\b2009\b", "two thousand nine"),
           (r"\bsince may\b", "since May"), (r"\bnew year's\b", "New Year's")]
NAMES = "NASA Mom Tuesday I AI Iowa Russian England Siberia"
# The word he leans on, where a plain reading would lean on another one. In the middle of a sentence capitals alone did not move the
# stress, a pause before the word did: "..." here goes into the prompt only.
STRESS = ["MY job", "there IS a reason", "to WHO?", "the OTHER three", "on the IN.", "is no THEY", "become THEY", "Who CHECKED",
          "kept this... FROM me", "kept it... FOR you", "lied FOR me. Or TO me", "have to type... MAN", "it WAS an insider"]


def spoken(text):
    """The line as it goes to the voice: numbers in words, and no capitals to shout with."""
    t = re.sub(r'"', "", text)
    if t.upper() == t:                                       # his lines are written in capitals
        t = t.lower()
        for n in NAMES.split():
            t = re.sub(r"\b" + n.lower() + r"\b", n, t)
    else:
        t = re.sub(r"\bUS\b", "U.S.", t)
    for a, b in NUMBERS:
        t = re.sub(a, b, t)
    t = re.sub(r"^\.{3}\s*", "", re.sub(r"\.{4}$", "...", t))
    t = re.sub(r"(^|(?<!U\.S)[.?!] )([a-z])", lambda m: m.group(1) + m.group(2).upper(), t)
    for s in STRESS:
        t = re.sub(re.escape(s.replace("...", "")), s, t, flags=re.I)
    return t.strip()


def key(text):
    return " ".join(re.findall(r"[a-z0-9']+", text.lower()))


def script():
    r = subprocess.run(["node", "-e", LINES_JS, str(HERE.parent / "engine" / "src")], capture_output=True, text=True, check=True)
    return {ep: [x for x in lines if not x["text"].startswith("(")] for ep, lines in json.loads(r.stdout).items()}


# ---- from takes to lines -----------------------------------------------------
def level(x, win=0.012, hop=0.002):
    """Loudness over time, in dB, one value every `hop` seconds."""
    n, h = int(win * SR), int(hop * SR)
    c = np.concatenate([[0], np.cumsum(np.concatenate([np.zeros(n // 2), x, np.zeros(n)]) ** 2)])
    i = np.arange(0, len(x), h)
    return 10 * np.log10(np.maximum((c[i + n] - c[i]) / n, 1e-12))


def pieces(name):
    """A take as [(text, samples, word times)]: one piece per paragraph, cut in the quietest moment between two lines."""
    j = json.loads((RAW / f"{name}.json").read_text())
    x = load(RAW / f"{name}.mp3", 1)
    para = [re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", " ", p)).strip() for p in re.split(r"\n\s*\n", j["prompt"])]
    para = [p for p in para if p]
    said, tag = [], 0
    for w in j["words"]:                                     # words without the directions
        t = w["text"]
        tag += t.count("[")
        if not tag and key(t):
            said.append(w)
        tag -= t.count("]")
    at, spans = 0, []
    for p in para:
        n = len(re.findall(r"\S*[A-Za-z0-9]\S*", p))
        spans.append([(w["start"], w["end"]) for w in said[at:at + n]])
        at += n
    if at != len(said):
        raise SystemExit(f"{name}: {len(said)} words in the take, {at} in the prompt")
    e, hop, top = level(x, 0.03), 0.002, np.percentile(level(x, 0.03), 95)
    cut = [0.0]
    for p, q in zip(spans, spans[1:]):                       # the service's word times are rough: look for the real gap around them
        b, a = p[-1][1], q[0][0]
        i, k = int(max(0, (b + a) / 2 - 0.42) / hop), int(((b + a) / 2 + 0.42) / hop)
        q = e[i:k] < max(np.min(e[i:k]) + 8, top - 46)
        run, best = 0, (0, 0)
        for n, v in enumerate(np.append(q, False)):
            if v:
                run += 1
            else:
                best, run = max(best, (run, n)), 0
        cut.append((i + best[1] - best[0] / 2) * hop)
    cut.append(len(x) / SR)
    return [(p, x[int(a * SR):int(b * SR)], [(u - a, v - a) for u, v in w]) for p, a, b, w in zip(para, cut, cut[1:], spans)], j


def takes():
    """Every line ever recorded: (voice id, words) -> [(take name, samples, word times)], oldest first. bad.json names the failed ones."""
    got, bad = {}, json.loads((RAW / "bad.json").read_text()) if (RAW / "bad.json").exists() else {}
    for f in sorted((f for f in RAW.glob("*.json") if f.stem != "bad" and f.with_suffix(".mp3").exists()), key=lambda f: f.stat().st_mtime):
        lines, j = pieces(f.stem)
        for text, x, w in lines:
            if key(text) not in [key(b) for b in bad.get(f.stem, [])]:
                got.setdefault((j["voice_id"], key(text)), []).append((f.stem, x, w))
    return got


# ---- finishing ---------------------------------------------------------------
def smooth(g, up, down, hop):
    """Attack and release on a gain curve in dB (negative = turned down)."""
    a, b = np.exp(-hop / up), np.exp(-hop / down)
    y, s = np.empty_like(g), 0.0
    for i, v in enumerate(g):
        k = a if v < s else b
        s = k * s + (1 - k) * v
        y[i] = s
    return y


def ride(x, g, hop=0.002):
    return x * gain(np.interp(np.arange(len(x)) / SR, np.arange(len(g)) * hop, g))


def squeeze(x, under=9.0, ratio=2.6, knee=8.0):
    """Gentle compression, set from the line's own loud level, so every line is held the same way."""
    e = level(x)
    o = e - (np.percentile(e, 97) - under)
    o = np.where(o < -knee / 2, 0, np.where(o > knee / 2, o, (o + knee / 2) ** 2 / (2 * knee)))
    return ride(x, smooth(-o * (1 - 1 / ratio), 0.005, 0.09, 0.002))


def deess(x, lo=4600, most=9.0, at=-5.0):
    """Turns the hiss band down, but only while it is louder than the voice under it."""
    s = ss.sosfiltfilt(ss.butter(3, lo, "hp", fs=SR, output="sos"), x)       # both ways, so voice and hiss add up again exactly
    g = smooth(-np.clip((level(s) - level(x - s) - at) * 0.8, 0, most), 0.002, 0.05, 0.002)
    return x - s + ride(s, g)


def tighten(x, longest, floor=38):
    """Shortens the waits inside a line to `longest` seconds. The words themselves are not touched. Also returns the parts kept."""
    e, hop = level(x, 0.02), 0.002
    q = e < np.percentile(e, 95) - floor
    out, last, s = [], 0, None
    for i, v in enumerate(np.append(q, False)):
        if v and s is None:
            s = i
        elif not v and s is not None:
            if (i - s) * hop > longest and s > 0 and i < len(q):
                m, half = (s + i) / 2 * hop, ((i - s) * hop - longest) / 2
                out.append((last, int((m - half) * SR)))
                last = int((m + half) * SR)
            s = None
    out.append((last, len(x)))
    y = x[out[0][0]:out[0][1]]
    n = int(0.012 * SR)
    for a, b in out[1:]:
        k = np.linspace(0, 1, n)
        y = np.concatenate([y[:-n], y[-n:] * (1 - k) + x[a:a + n] * k, x[a + n:b]])
    return y, out


def tempo(x, r, win=0.030, seek=0.010):
    """Speaks faster without a higher voice: short grains laid closer together, each slid to where it fits the one before."""
    if abs(r - 1) < 0.005:
        return x
    h, k = int(win * SR) // 2, int(seek * SR)
    n, m, off = 2 * h, int(len(x) / r / h) + 1, k + 2 * h
    w, y = np.hanning(n + 1)[:n], np.zeros((m + 2) * h + n)
    z, last = np.concatenate([np.zeros(off), x, np.zeros(off + n)]), None
    for i in range(m):
        t, d = int(i * h * r), 0
        if last is not None:
            seg = z[off + t - k:off + t + k + n]
            c = np.correlate(seg, z[off + last + h:off + last + h + n], "valid")
            e = np.cumsum(np.concatenate([[0], seg ** 2]))
            d = int(np.argmax(c / np.sqrt(e[n:] - e[:-n] + 1e-9))) - k
        last = t + d
        y[i * h:i * h + n] += z[off + last:off + last + n] * w
    return y[:int(len(x) / r)]


def trim(x, said=None, before=EDGE, after=0.10, floor=42):
    """Down to the words, plus room for the fades. Breaths before the first and after the last word go. Also returns where it began."""
    e, hop = level(x), 0.002
    top = np.percentile(e, 95)
    on, runs = e > top - floor, []
    for i in np.flatnonzero(np.diff(np.concatenate([[False], on, [False]]).astype(int))).reshape(-1, 2):
        if runs and (i[0] - runs[-1][1]) * hop < 0.02:
            runs[-1][1] = int(i[1])
        else:
            runs.append([int(i[0]), int(i[1])])

    def breath(r):
        m = (r[0] + r[1]) / 2 * hop
        return said and np.max(e[r[0]:r[1]]) < top - 13 and (r[1] - r[0]) * hop > 0.1 and not any(a - 0.05 < m < b + 0.05 for a, b in said)
    while len(runs) > 1 and breath(runs[0]):
        runs.pop(0)
    while len(runs) > 1 and breath(runs[-1]):
        runs.pop()
    first = runs[0][0] + int(np.argmax(e[runs[0][0]:runs[0][1]] > top - 35))
    a, b = int((first * hop - before) * SR), int((runs[-1][1] * hop + after) * SR)
    x = np.concatenate([np.zeros(max(0, -a)), x, np.zeros(max(0, b - len(x)))])
    return x[max(0, a):b + max(0, -a)], a / SR


def tape(x, hot=0.9, lean=0.1):
    """A tired cassette: soft clipping that leans to one side, on the warm half of the voice only."""
    low, top = lp(x, 2600), np.max(np.abs(x)) + 1e-9
    y = np.tanh(hot * low / top + lean) - np.tanh(lean)
    return (y - np.mean(y)) * top / (hot * (1 - np.tanh(lean) ** 2)) + x - low


def him(x, crawl=False):
    """Close to the microphone, worn, clear over music. The crawl gets the cinema he hears in his head."""
    x = tape(squeeze(deess(hp(x, 80))))
    x = eq(eq(eq(x, "ls", 180, 0.7, 3.0 if crawl else 2.0), "pk", 2800, 0.8, 1.2), "hs", 6500, 0.7, -3.0)
    return room(x, 1.1, 0.075, 0.25, 21, 0.5) if crawl else room(x, 0.16, 0.055, 0.3, 7, 0.10)


def mom(x):
    """Through a door and down a stairwell: duller and further off, but every word arrives."""
    x = squeeze(hp(x, 140))
    dry = lp(eq(eq(x, "pk", 480, 1.1, 3.0), "pk", 1900, 0.9, 2.0), 3300)
    wet = room(lp(dry, 2600), 0.9, 1.0, 0.18, 9, 0.6)
    wet[:len(dry)] -= dry
    y = np.zeros(len(wet) + int(0.018 * SR))
    y[:len(dry)] += dry
    y[int(0.018 * SR):] += wet * 0.15
    return y


def door(x):
    """Flawless, and a second, thinner copy of itself in the glass."""
    x = deess(squeeze(hp(x, 90, 2)))
    n, d = len(x), int(0.017 * SR)
    pos = np.arange(n) * 2 ** (9 / 1200)
    twin = np.interp(pos[pos < n - 1], np.arange(n), x)
    twin = eq(hp(twin, 1500, 2), "pk", 4200, 3.0, 8.0)
    y = np.zeros(n + d)
    y[:n] += x
    y[d:d + len(twin)] += twin * 0.30
    return room(y, 0.8, 0.07, 0.85, 31, 0.5)


def marmot(x):
    """Small, and not impressed."""
    n = int(len(x) / 1.28)
    return room(squeeze(hp(np.interp(np.arange(n) * 1.28, np.arange(len(x)), x), 160, 2)), 0.3, 0.12, 0.5, 3, 0.15)


def limit(x, top, ahead=0.004):
    """Leans on the few peaks above `top` dB, a moment before they come, instead of clipping them."""
    n = int(ahead * SR)
    g = np.minimum(0.0, top - db(x))
    g = np.minimum.reduceat(g, np.arange(0, len(g), 8))      # every 8 samples is close enough
    k = n // 8
    g = np.min(np.lib.stride_tricks.sliding_window_view(np.pad(g, k, constant_values=0.0), 2 * k + 1), axis=1)
    w = np.hanning(2 * k + 3)[1:-1]
    g = np.convolve(np.pad(g, k, mode="edge"), w / w.sum(), "valid")
    return x * gain(np.interp(np.arange(len(x)), np.arange(len(g)) * 8 + 4, g))


def loud(x, want=LOUD, top=PEAK):
    """To `want` LUFS with true peaks under `top` dB."""
    up = want - lufs(x)
    for _ in range(5):
        y = limit(x * gain(up), top - 0.5)
        miss = want - lufs(y)
        if abs(miss) < 0.1:
            break
        up += min(miss, 1.5)
    return y * gain(min(0.0, top - true_peak(y)))


# Per kind of line: the longest wait between two fragments, the pace to reach (syllables a second while speaking), and how far
# a take may be sped up to get there. He has not slept for 31 hours: quick and clipped. The crawl is a trailer, the endings are not.
PACE = {"cold": (0.18, 5.2, 1.16), "snap": (0.26, 4.4, 1.08), "crawl": (0.42, 5.0, 1.09), "end": (0.42, 4.6, 1.09), "": (0.30, 5.0, 1.15)}
TUNE = {"ep2/end2": {"take": "e2_a"}, "ep6/snap": {"tempo": 1.0, "wait": 0.24}, "ep7/end3": {"take": "e7_from_fix"}, "ep7/end4": {"take": "e7_for_fix"}}


def beats(text):
    """Syllables, near enough."""
    n = 0
    for w in re.findall(r"[a-z']+", text.lower()):
        k = len(re.findall(r"[aeiouy]+", w))
        n += max(1, k - (k > 1 and w.endswith("e") and not w.endswith(("le", "ee"))) - (k > 1 and w.endswith("ed") and w[-3:-2] not in "td"))
    return n


def finish(x, said, text, who, kind, tune):
    """One line, ready to play, and when each of its words begins."""
    wait, pace, most = PACE.get(kind, PACE[""]) if who == "HIM" else (0.5, 0, 1.0)
    x, off = trim(x, said)
    x, kept = tighten(x, tune.get("wait", wait))
    e = level(x)
    fast = tune.get("tempo", float(np.clip(pace / (beats(text) / (np.sum(e > np.percentile(e, 95) - 38) * 0.002)), 1.0, most)))
    marks = []
    for a, _ in said:                                        # where a word of the take ends up in the finished line
        t, done = max(0.0, a - off), 0.0
        for u, v in kept:
            if t * SR <= v:
                break
            done += (v - u) / SR - 0.012
        marks.append((done + max(0.0, t - u / SR)) / fast)
    x = tempo(x, fast)
    e = level(x)
    up = np.flatnonzero(np.diff((e > np.percentile(e, 95) - 30).astype(int)) > 0) * 0.002
    last = -1.0
    for i, m in enumerate(marks):                            # those times are rough: snap to a real onset where there is one
        near = [u for u in up if max(m - (0.25 if i == 0 else 0.16), last + 0.1) < u < m + 0.08]
        marks[i] = last = round(float(max(near)) if near else max(m, last + 0.12), 2)
    x = {"HIM": lambda y: him(y, kind == "crawl"), "MOM": mom, "DOOR": door, "MARMOT": marmot}[who](x)
    tail = level(x, 0.03)
    end = np.flatnonzero(tail > np.max(tail) - (46 if kind == "crawl" else 50))[-1] * 0.002 + EDGE
    return loud(fade(x[:int(end * SR)], EDGE, EDGE)), marks


def sheet_of(clips, path):
    """One mono mp3: a click at MARK, then every line with GAP seconds of silence after it."""
    head = np.zeros(int(FIRST * SR))
    head[int(MARK * SR):int(MARK * SR) + 3] = [0.95, -0.6, 0.2]
    parts, at, where = [head], len(head), {}
    for k, x, marks in clips:
        where[k] = [round(at / SR, 4), round(len(x) / SR, 4), 1] + ([marks] if k == "snap" else [])       # the poster's words can land with his
        parts += [x, np.zeros(int(GAP * SR))]
        at += len(x) + int(GAP * SR)
    y = np.concatenate(parts + [np.zeros(int(0.1 * SR))])
    encode(path, y / 0.95, KBPS)                             # LAME turns everything down to 95 percent
    return where, len(y) / SR


def state():
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def build(raw=None, out=None, only=None, pack=None):
    """For build_audio.py: what the engine needs of every finished sheet."""
    return {ep: {k: v[k] for k in ("f", "mark", "lines")} for ep, v in state().items() if (OUT / v["f"]).exists()}


def cut(eps):
    got, s, src = takes(), state(), script()
    OUT.mkdir(exist_ok=True)
    for ep in eps or src:
        clips, text, missing = [], {}, []
        for x in src[ep]:
            t = TUNE.get(f"{ep}/{x['id']}", {})
            have = got.get((CAST.get(x["who"], ("",))[0], key(spoken(x["text"]))), [])
            have = [h for h in have if t.get("take", h[0]) == h[0]]
            if not have:
                missing.append(x["id"])
                continue
            clips.append((x["id"],) + finish(have[-1][1], have[-1][2], spoken(x["text"]), x["who"], x["face"], t))
            text[x["id"]] = [x["text"], have[-1][0]]
        if not clips:
            print(ep, "nothing recorded yet")
            continue
        where, sec = sheet_of(clips, OUT / f"vo_{ep}.mp3")
        s[ep] = {"f": f"vo_{ep}.mp3", "mark": MARK, "lines": where, "said": text}
        print(f"vo_{ep}.mp3  {len(clips)} lines, {sec:.1f} s, {(OUT / f'vo_{ep}.mp3').stat().st_size / 1024:.0f} KB", "| missing: " + ", ".join(missing) if missing else "")
    STATE.write_text(json.dumps(s, indent=1) + "\n")


def calls(lines, soft):
    """Lines [(id, text)] over as few calls as fit, all about as long. Those that may be whispered open them, the soft ones end the first."""
    def size(l):
        return sum(len(t) + 2 for _, t in l)
    n = max(1, -(-len(lines + soft) // MOST), -(-size(lines + soft) // LONG))
    may = [x for x in lines if any(h in x[1].lower() for h in HUSH)] or [x for x in lines if x[0][0] == "l"][:n]
    out = [may[i * len(may) // n:(i + 1) * len(may) // n] for i in range(n)]
    c, share = 0, size(lines + soft) / n
    room = share - size(out[0] + soft)
    for x in lines:
        if x not in may:
            if c + 1 < n and room < len(x[1]) / 2:
                c += 1
                room += share - size(out[c])
            out[c].append(x)
            room -= size([x])
    return [(p, [] if i else soft) for i, p in enumerate(out)]


def sheet(eps):
    """What is still to be recorded, grouped by speaker and mood. A direction holds until the next one, so each is paid for once a call.
    Of every episode the story screens come first and the thoughts of the levels last: those may be left out when credits run short."""
    got, src, mood, total = takes(), script(), {}, 0
    for ep in eps or src:
        for x in src[ep]:
            t = spoken(x["text"])
            if (CAST.get(x["who"], ("",))[0], key(t)) not in got:
                m = x["who"] if x["who"] != "HIM" else "crawl" if x["face"] == "crawl" else "soft" if x["text"].startswith("...") or any(k in t.lower() for k in SOFT) else "dry"
                mood.setdefault(m, {}).setdefault(ep, []).append((x["id"], t))
    for m in ("dry", "crawl", "MOM", "DOOR", "MARMOT"):
        lines = [x for l in mood.get(m, {}).values() for x in sorted(l, key=lambda x: x[0][0] == "l")]
        soft = [x for l in mood.get("soft", {}).values() for x in l] if m == "dry" else []
        for p, q in calls(lines, soft) if lines or soft else []:
            text = "\n\n".join(DIRECT[d] + " " + "\n\n".join(t for _, t in l) for d, l in ((m, p), ("soft", q)) if l)
            total += len(text)                                   # a credit a letter since Jan 2027; it was half of that in December
            print(f"---- {m}: {len(p) + len(q)} lines, {len(text)} letters, {len(text)} credits\n{text}\n")
    print(f"{total} credits in all")


def check():
    s, src, n = state(), script(), 0
    for ep, lines in src.items():
        said = s.get(ep, {}).get("said", {})
        for x in lines:
            if x["id"] not in said or said[x["id"]][0] != x["text"]:
                n += 1
                print(ep, x["id"], x["who"], "changed:" if x["id"] in said else "missing:", x["text"])
        for i in said:
            if i not in {x["id"] for x in lines}:
                print(ep, i, "is no longer in the game")
    print(n, "lines to record")


if __name__ == "__main__":
    a = sys.argv[1:] or ["check"]
    eps = [e if e.startswith("ep") else "ep" + e for e in a[1:]]
    {"check": check, "cut": lambda: cut(eps), "sheet": lambda: sheet(eps)}[a[0]]()
