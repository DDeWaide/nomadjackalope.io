"""The spoken lines.   python3 _ghosts/audio/voices.py RAW
Every line becomes a little MP3 of its own, and all of them lie one after the other in ghosts/audio/voices.bin; bank.json says where. A headset unpacks a line shortly
before it is spoken and forgets it again. All six minutes unpacked at once take 70 MB."""
import json, pathlib, subprocess, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from craft import OUT, SR, band, env, even, fade, room, speed, takes   # noqa: E402
def mp3(x, rate='80k'): return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-id3v2_version', '0', '-f', 'mp3', '-'], input=np.clip(x, -1, 1).astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
def speak(raw):
    J, B = {}, []; n = 0; old = json.loads((pathlib.Path(__file__).resolve().parent / 'lines.json').read_text())['retired']   # recorded for the first build, not said any more
    for k, (x, words, who) in takes(raw).items():
        if k in old: continue
        x = band(x, 90 if who != 'hollow' else 40, 13000)
        if who in ('wick', 'pilot'): x = np.tanh(band(x, 170, 7600 if who == 'wick' else 9500) * 1.6) / 1.6; x = even(x, -19); x = room(x, .22, .10, 5200)          # out of the little grille of the detector
        elif who == 'hollow': x = speed(x, .84); x = room(even(x, -19), 2.4, .42, 1900); x = x + band(np.roll(speed(np.concatenate([x, x]), .5)[:len(x)], 900), None, 300) * .5
        else: x = room(even(x, -19), dict(adelaide=1.6, pip=.8, rattle=1.0, tapper=.8)[who], dict(adelaide=.15, pip=.08, rattle=.11, tapper=.13)[who], 5200)
        x = fade(np.clip(x, -1, 1), .006, .08); q = env(np.concatenate([x, np.zeros(400)]), .04); b = mp3(np.concatenate([np.zeros(int(.03 * SR)), x, np.zeros(int(.06 * SR))]))
        J[k] = dict(at=[n, len(b), round(len(x) / SR, 3)], who=who, words=words, loud=''.join(str(int(min(9, v / .16 * 9))) for v in q)); B.append(b); n += len(b)   # how loud, 25 times a second: mouths and flames move with it
    (OUT / 'voices.bin').write_bytes(b''.join(B)); print('voices', len(J), 'lines', round(sum(v['at'][2] for v in J.values())), 's,', n // 1024, 'KB'); return J
if __name__ == '__main__': f = OUT / 'bank.json'; A = json.loads(f.read_text()); A['voices'] = speak(pathlib.Path(sys.argv[1])); f.write_text(json.dumps(A, separators=(',', ':')))
