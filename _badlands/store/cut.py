"""Cuts the scenes film.py made to the piece for harp that was the game's music at first (../audio/harp.mp3), puts the title on the first and a cover at the end, lays in the game's own sounds, and joins everything without coding it twice.
python3 _badlands/store/cut.py OUT COVERS     OUT: where film.py left its scenes (OUT/trailer.mp4 is written there). COVERS: where covers.py left cover-landscape-2560x1440.png and logo-transparent.png
All sounds and the music are in the public domain (../audio), so the trailer may use them. Meta asks: 30 seconds to 2 minutes, MP4, H.264 and AAC, 1080p to 2K, the title only at the start and the end."""
import os, pathlib, subprocess, sys
import numpy as np
H = 60 / 84 * 2     # half a bar of the music: 84 beats to the minute, four to the bar
CUT = [('dawn', .4, 4), ('peak', .15, 4), ('sea', .1, 3), ('dogs', .1, 3), ('calf', 1.1, 3), ('bison', .5, 4), ('storm', .45, 5), ('north', .9, 4), ('lights', .3, 6), ('end', 0, 4)]     # scene, from which second of it, how many half bars
A = pathlib.Path(__file__).resolve().parents[2] / 'badlands' / 'audio'; HARP = pathlib.Path(__file__).resolve().parents[1] / 'audio'; SR = 48000; FPS = 30
P = []; T = 0
for n, a, k in CUT: P.append((n, a, k * H, T)); T += k * H

def sound(out):
    N = int(round(T * SR)); at = {n: (t, a, d) for n, a, d, t in P}; rng = np.random.default_rng(4); S = {}; mix = np.zeros((N, 2), np.float32); lin = lambda n: np.linspace(0, np.pi / 2, n)
    def snd(n):
        if n not in S: S[n] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str((HARP if n == 'harp' else A) / (n + '.mp3')), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
        return S[n]
    def put(x, t, g=1., pan=0.):
        i = int(round(t * SR)); j = max(0, -i); i = max(0, i); m = min(len(x) - j, N - i)
        if m > 0: mix[i:i + m] += x[j:j + m] * g * np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)], np.float32) * 1.414
    def fades(x, a, b): x = x.copy(); a = min(len(x), int(a * SR)); b = min(len(x), int(b * SR)); x[:a] *= np.sin(lin(a))[:, None] ** 2; x[len(x) - b:] *= np.cos(lin(b))[:, None] ** 2; return x
    def bed(n, scene, g, a=.5, b=.6, post=.3):     # a sound that goes on through a scene, over its seams
        t, _, d = at[scene]; L = int((d + .25 + post) * SR); x = snd(n); body = x[int(.5 * SR):-int(.4 * SR)] if len(x) > 3 * SR else x; X = int(.35 * SR); y = np.zeros((L + len(body), 2), np.float32); i = 0; w = np.ones(len(body), np.float32); w[:X] = np.sin(lin(X)); w[-X:] = np.cos(lin(X))
        while i < L: y[i:i + len(body)] += body * w[:, None]; i += len(body) - X
        put(fades(y[:L], a, b), t - .25, g)
    def one(n, scene, s, g, pan=0., rate=1., gone=None):     # a sound at second s of the scene as it was filmed. gone: it dies away that many seconds after the scene is over
        t, a, d = at[scene]; x = snd(n)
        if rate != 1: k = np.arange(0, len(x) - 1, rate); i = k.astype(int); f = (k - i)[:, None]; x = (x[i] * (1 - f) + x[i + 1] * f).astype(np.float32)
        if gone: x = x * np.clip(1 - (np.arange(len(x)) / SR + s - a - d) / gone, 0, 1)[:, None].astype(np.float32) ** 1.5
        put(x, t + s - a, g, pan)
    put(fades(snd('harp')[int(.5 * SR):][:N], .02, 3.6), 0, .92)
    bed('birds', 'dawn', .30, a=1.2); bed('wind', 'dawn', .16, a=1.); one('thrush', 'dawn', 1.7, .32, -.4); bed('wind', 'peak', .34)
    for r, k in enumerate(np.arange(.1, 6, .155)): one('step%d' % (1 + int(rng.integers(4))), 'peak', k + rng.normal() * .012, .20 * (1 if r % 2 else .7), .12 * (-1) ** r, rng.uniform(.92, 1.1))
    bed('wind', 'sea', .20); one('rattle', 'sea', .25, .55, -.25, gone=.35)
    bed('wind', 'dogs', .18); one('chirp1', 'dogs', 1.2, .75, .15); one('chirp2', 'dogs', 2.0, .75, .15); one('bark', 'dogs', 3.2, .40, .3)
    bed('flies', 'calf', .10); bed('wind', 'calf', .16); one('snort', 'calf', 3.7, .42, .05, 1.35); one('grunt2', 'calf', 1.6, .22, -.8, .95)
    bed('wind', 'bison', .16); one('grunt1', 'bison', 1.1, .50, -.35); one('grunt3', 'bison', 2.9, .42, .3, .92); one('grunt2', 'bison', 4.4, .50, -.1, .97); one('herd', 'bison', .6, .22, .1)
    bed('rain', 'storm', .20, a=.8, b=1.); bed('gust', 'storm', .26, a=.6, b=1.); one('thunder1', 'storm', 3.85, .95, gone=1.3); one('thunder2', 'storm', 6.75, .95, .3, gone=1.8)
    bed('wind', 'north', .20, a=.8); one('howl', 'north', 1.7, .30, -.5); bed('crickets', 'lights', .10, a=.8); bed('hum', 'lights', .22, a=1.6, b=1.2); one('orb', 'lights', 1.6, .30, -.4); one('orb', 'lights', 4.7, .34, .35, 1.12); one('orb', 'lights', 7.0, .28, 0, .9); bed('wind', 'end', .16, a=.6, b=2.2, post=0)
    raw = str(out / 'mix.f32'); fades(mix, .02, 1.0).astype('<f4').tofile(raw); src = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw]
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *src, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; r = r[r.rindex('Summary:'):]; gain = -16 - float(r[r.index('I:') + 2:].split()[0])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *src, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.80:attack=4:release=120:level=false', '-c:a', 'pcm_s16le', str(out / 'mix.wav')], check=True); os.remove(raw); print(f'sound: {gain:+.1f} dB to -16 LUFS')

def picture(out, covers):
    import cv2; from PIL import Image
    L = Image.open(covers / 'logo-transparent.png'); w = 1010; L = L.resize((w, round(L.size[1] * w / L.size[0])), Image.LANCZOS); t = Image.new('RGBA', (1920, 1080)); t.paste(L, ((1920 - w) // 2, 150)); t.save(out / 'title.png')
    enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-g', '60', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', '-an']; cuts = [round(q[3] * FPS) for q in P] + [round(T * FPS)]; files = []
    for i, (n, a, d, _) in enumerate(P):
        N = cuts[i + 1] - cuts[i]; o = str(out / f'cut{i}_{n}.mp4'); files.append(o); s = round(a * FPS); trim = f'trim=start_frame={s}:end_frame={s + N},setpts=PTS-STARTPTS'
        if n == 'end':     # the cover, with a slow step closer
            im = cv2.imread(str(covers / 'cover-landscape-2560x1440.png')); f = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1920x1080', '-framerate', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', *enc, o], stdin=subprocess.PIPE)
            for k in range(N): z = .75 * (1 + .045 * k / N); g = cv2.warpAffine(im, np.float32([[z, 0, 960 - 1280 * z], [0, z, 540 - 720 * z]]), (1920, 1080), flags=cv2.INTER_LINEAR); l = min(1, (k + 1) / 16, max(0, (N - 1 - k) / 34)); f.stdin.write((cv2.convertScaleAbs(g, alpha=l) if l < 1 else g).tobytes())
            f.stdin.close(); assert f.wait() == 0
        elif n == 'dawn': subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(out / 'dawn.mp4'), '-framerate', str(FPS), '-i', str(out / 'title.png'), '-filter_complex', f'[0:v]{trim},fade=t=in:st=0:d=0.9[v];[1:v]format=yuva444p,loop=-1:1,trim=end_frame={N},setpts=PTS-STARTPTS,fade=t=in:st=1.15:d=0.9:alpha=1,fade=t=out:st=4.5:d=0.7:alpha=1[l];[v][l]overlay=0:0:format=auto,format=yuv420p[o]', '-map', '[o]', *enc, o], check=True)
        else: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(out / f'{n}.mp4'), '-vf', trim + (f',fade=t=out:st={(N - 14) / FPS}:d={14 / FPS}' if n == 'lights' else '') + ',format=yuv420p', *enc, o], check=True)
        k = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', o], capture_output=True, text=True).stdout); assert k == N, (n, k, N)
    l = out / 'cuts.txt'; l.write_text(''.join(f"file '{f}'\n" for f in files)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', str(l), '-i', str(out / 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-metadata', 'title=Jackalope in the Badlands', str(out / 'trailer.mp4')], check=True)
    print(f"{out / 'trailer.mp4'}: {T:.1f} s, {os.path.getsize(out / 'trailer.mp4') / 1e6:.0f} MB")

if __name__ == '__main__': o = pathlib.Path(sys.argv[1]).resolve(); sound(o); picture(o, pathlib.Path(sys.argv[2]).resolve())
