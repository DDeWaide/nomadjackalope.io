"""What a picture costs a headset's own chip, worked out without one: how many points every draw paints, times the steps its shader takes for each.
usage: bill.py [-q 'q=mid'] [-n 24] [-p NAME] VIEW...
VIEW: first god (the camp in autumn), trip tripg, chop choptrip (at a trunk, the axe in it), winter winterg, fly flyg (Fliegenpilz), kn1 kng (Krampusnacht); an ending in g means god mode
  -q   what stands in the address, e.g. 'q=mid&spare=0&front=0' for the painting as it was before Dec 26
  -n   how many lines of each bill are shown
  -p   instead of the bill: the cost of every line of the shader whose draw is called so
  -m   with -p: only a shader of at least so many steps, where several share a name
One line of a bill: its share, steps x layers (all: hidden points too, seen: what passes in the order of drawing), "late" for a shader that throws points
away and writes depth, which a chip has to paint even where they are hidden. The steps are an estimate from the text: a branch that a number of the whole
picture closes (uTrip, uSnow ...) is left out, lamps and shadows count fully. Good for comparing one build with another, not for milliseconds.
A Quest 3 on its own, Dec 26, 2026: about 5,000 steps for each point of the picture gave him 47 pictures a second, 2,200 gave 65 (picture 1.2 times as large)."""
import os, sys, re, json, pathlib, subprocess, collections, argparse, tempfile
HERE = pathlib.Path(__file__).resolve().parent
JS = r"""
/* every shader ends in one step of red instead of its colour; summing up the reds of one draw counts its points */
VR.lab = Object.assign(f => f.replace(/void main\(\)\s*\{/, 'void vr_lab_(){') + '\nvoid main(){ vr_lab_(); gl_FragColor = vec4(1. / 255., 0., 0., 1.); }', { id: 'bill' });
const S = VR.q.get('look'), kn = /^kn/.test(S), id = kn ? 'kn' : 'fp', view = /god|tripg|winterg|flyg|kng/.test(S) ? 'god' : 'first', E = q => VR.cur.test.eval(q);
await VR.pack(id); VR.busy = false; VR.choose(id); T(80, .05); VR.setPersp(view, true); T(30, .04);
if (/^trip/.test(S)) { E('G.mush = 9; G.trip = G.tripT = .75; G.wood = 28; G.deer = 4; G.toys = 6; G.winter = .5; 0'); T(40, .05); }
if (/^chop/.test(S)) { E('G.mush = ' + (/trip/.test(S) ? 9 : 2) + '; G.trip = G.tripT = ' + (/trip/.test(S) ? .75 : .1) + '; G.wood = 12; 0'); T(20, .05); E('(() => { const t = forest.trees.filter(t => !t.st && t.kind[0] === "s").sort((a, b) => Math.hypot(a.x - K.x, a.z - K.z) - Math.hypot(b.x - K.x, b.z - K.z))[0]; K.x = t.x + (t.r + .8); K.z = t.z; K.vx = K.vz = 0; K.rot = -Math.PI / 2; K.act = { k: "chop", t: 0, tree: t }; })()'); T(9, .04); }
if (/^winter/.test(S)) { E('G.mush = 12; G.trip = G.tripT = 1; G.wood = 56; G.deer = 8; G.toys = 12; G.winter = 1; 0'); T(40, .05); }
if (/^fly/.test(S)) { VR.cur.test.startFlight(); for (let i = 0; i < 400 && VR.cur.G.mode !== 'fly'; i++) T(2, .05); T(40, .05); }
VR.sortKinds([VR.cur.scene()]); T(3, .03); flatLook.pitch = view === 'god' ? -.45 : -.12; T(2, .02);
const gl = VR.gl, r = VR.renderer, draw = r.renderBufferDirect, L = [], text = {}; let cur = null; const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4), sum = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0; for (let i = 0; i < px.length; i += 4) s += px[i]; return s; };
for (const k of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) { const f = gl[k].bind(gl); gl[k] = (...a) => { if (!cur || gl.getParameter(gl.FRAMEBUFFER_BINDING)) return f(...a);
  const P = q => gl.getParameter(q), on = (q, v) => v ? gl.enable(q) : gl.disable(q), b = gl.isEnabled(gl.BLEND), d = gl.isEnabled(gl.DEPTH_TEST), bf = [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA].map(P), be = [gl.BLEND_EQUATION_RGB, gl.BLEND_EQUATION_ALPHA].map(P), dm = P(gl.DEPTH_WRITEMASK), cm = P(gl.COLOR_WRITEMASK), cc = P(gl.COLOR_CLEAR_VALUE);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); f(...a); cur.all += sum(); gl.clear(gl.COLOR_BUFFER_BIT); on(gl.DEPTH_TEST, d); gl.depthMask(dm); f(...a); cur.seen += sum(); cur.w = dm ? 1 : 0;
  on(gl.BLEND, b); gl.blendFuncSeparate(...bf); gl.blendEquationSeparate(...be); gl.colorMask(...cm); gl.clearColor(...cc); }; }
r.renderBufferDirect = function (cam, sc, g, m, o, gr) { if (cam.isOrthographicCamera) return draw.call(r, cam, sc, g, m, o, gr); cur = { nm: (o.name || (o.parent && o.parent.name) || o.type + ' ' + o.renderOrder) + '/' + (m.name || m.type) + (m.colorWrite ? '' : ', first').replace(', first, first', ', first'), all: 0, seen: 0 }; try { draw.call(r, cam, sc, g, m, o, gr); } finally { const p = r.properties.get(m).currentProgram; if (p) { cur.k = p.id; if (!text[p.id]) text[p.id] = gl.getShaderSource(gl.getAttachedShaders(p.program).find(s => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)); } L.push(cur); cur = null; } };
VR.tick(.001); r.renderBufferDirect = draw;
const V = kn ? E('(() => { const o = {}; for (const W of [U, Stage.u]) for (const k in W) { const v = W[k] && W[k].value; if (typeof v === "number") o[k] = v; } const n = VkN.u.uNight.value; o["uNight.x"] = o.nd = n.x; o["uNight.y"] = n.y; o.uIn = VkSky.all.value; return o; })()') : E('({ uTrip: U.uTrip.value, uGent: U.uGent.value, uSnow: U.uSnow.value, uFly: U.uFly.value, uLFOn: U.uLFOn.value, uXmas: U.uXmas.value, uEye1: U.uEye1 ? U.uEye1.value : 0, uNearF: U.uNearF.value, "uPulse.w": U.uPulse.value.w, uVil: vkSky.uniforms.uVil.value, uSink: vkSky.uniforms.uSink.value, uInk: vkSky.uniforms.uInk ? vkSky.uniforms.uInk.value : 1 })');
return JSON.stringify({ W, H, L, V, text, faults: VR.faults });"""
COST = {'texture': 10, 'texture2D': 10, 'textureLod': 10, 'texture2DLodEXT': 10, 'textureGrad': 24, 'texelFetch': 6, 'textureProj': 11, 'pow': 7, 'exp': 4, 'exp2': 3, 'log': 4, 'log2': 3, 'sqrt': 2, 'inversesqrt': 2, 'sin': 5, 'cos': 5, 'atan': 14, 'acos': 12, 'asin': 12, 'tan': 8, 'normalize': 8, 'length': 6, 'distance': 8, 'dot': 5, 'cross': 9, 'reflect': 10, 'refract': 20, 'smoothstep': 7, 'mix': 6, 'clamp': 3, 'min': 2, 'max': 2, 'abs': 1, 'sign': 2, 'step': 2, 'floor': 2, 'fract': 2, 'ceil': 2, 'mod': 5, 'dFdx': 3, 'dFdy': 3, 'fwidth': 6, 'faceforward': 7, 'inverse': 40, 'transpose': 0}

def clean(src):
    """the text as the chip's compiler sees it: the real main again, comments and closed #ifdefs gone"""
    src = src.split('\nvoid main(){ vr_lab_();')[0].replace('void vr_lab_(){', 'void main(){'); src = re.sub(r'^\s*#(version|extension|pragma)[^\n]*', '', src, flags=re.M)
    return subprocess.run(['cpp', '-P', '-undef', '-w', '-DGL_ES=1', '-D__VERSION__=300', '-'], input=src, capture_output=True, text=True).stdout
def close(t, j, a, b):
    n = 1
    while n: j += 1; n += (t[j] == a) - (t[j] == b)
    return j
def funcs(t):
    out = {}; i = 0
    for m in re.finditer(r'\b(?:(?:lowp|mediump|highp)\s+)?(?:void|float|int|bool|vec[234]|mat[234]|ivec[234]|uint|\w+)\s+(\w+)\s*\(([^;{}()]*)\)\s*\{', t):
        if m.start() < i or m.group(1) in ('if', 'for', 'while', 'switch', 'else'): continue
        k = close(t, m.end() - 1, '{', '}'); out.setdefault(m.group(1), []).append(t[m.end():k]); i = k + 1
    return out
def cost(body, F, memo):
    c = n = 0
    for m in re.finditer(r'\b(\w+)\s*\(', body):
        f = m.group(1)
        if f in F and f != 'main': a, b = whole(f, F, memo); c += a; n += b
        elif f in COST: c += COST[f]; n += f.startswith('texture') or f == 'texelFetch'
    return c + 2.2 * len(re.findall(r'(?<![eE<>=!+\-*/])[+*/](?![=+])|(?<=[\w\)\]\s])-(?!=|-)|[+\-*/]=', body)), n
def whole(f, F, memo):
    if f not in memo: memo[f] = (0, 0); memo[f] = max(cost(b, F, memo) for b in F[f])
    return memo[f]
def sst(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def known(V, first):
    u = {k: float(v) for k, v in V.items() if isinstance(v, (int, float))}; u.setdefault('uTrip', 0.); u.setdefault('uSnow', 0.); u.setdefault('uPulse.w', 0.)
    u.update({'vrWin.x': 1e4, 'uSeen.z': 0, 'vrHero.w': 0, 'vrPre': 1. if first else 0., 'vkT_': u['uTrip'] > .001, 'night': sst(.6, 1, u['uSnow']), 'uOpen': 1, 'vrNear': 0}); return u
def fold(t, u):
    """leaves out the branches that a number of the whole picture closes"""
    out = []; i = 0; names = re.compile(r'\b(?:' + '|'.join(re.escape(x) for x in sorted(u, key=len, reverse=True)) + r')\b')
    def val(c):
        c = names.sub(lambda q: repr(u[q.group(0)]), c)
        if re.search(r'[A-Za-z_]', re.sub(r'\b\d[\d.]*(?:e[+-]?\d+)?|True|False', '', c)): return None
        try: return bool(eval(re.sub(r'(?<![\d.])\.(\d)', r'0.\1', c).replace('&&', ' and ').replace('||', ' or '), {'__builtins__': {}}))
        except Exception: return None
    def piece(k):
        while t[k].isspace(): k += 1
        f = close(t, k, '{', '}') + 1 if t[k] == '{' else t.index(';', k) + 1; return t[k:f], f
    for m in iter(lambda: re.compile(r'\bif\s*\(').search(t, i), None):
        out.append(t[i:m.start()]); e = close(t, m.end() - 1, '(', ')'); cond = t[m.end():e]; body, g = piece(e + 1); h = re.match(r'\s*else\b(?!\s*if\b)', t[g:]); els = None
        if h: els, g = piece(g + h.end())
        parts = [val(x) for x in cond.split('&&')] if '||' not in cond else [val(cond)]; v = False if False in parts else True if all(x is True for x in parts) else None
        if v is False: out.append(fold(els, u) if els else '')
        elif v is True:
            out.append(fold(body, u))
            if re.search(r'\breturn\s*;', body): return ''.join(out)
        else: out.append('if (' + cond + ') ' + fold(body, u) + (' else ' + fold(els, u) if els else ''))
        i = g
    return ''.join(out) + t[i:]

def bill(view, a):
    with tempfile.TemporaryDirectory() as tmp:
        r = subprocess.run([sys.executable, str(HERE / 'look.py'), tmp + '/x.png', JS, '420', '440', f'{a.q}&hold=1&room=0&look={view}'], capture_output=True, text=True); m = re.search(r'^result: (\{.*\})$', r.stdout, re.M)
        if not m: raise SystemExit(view + ': ' + (r.stdout + r.stderr)[-900:])
    d = json.loads(m.group(1)); area = d['W'] * d['H']; memo = {}; rows = []
    def steps(k, first):
        if (k, first) not in memo: t = clean(d['text'][str(k)]); u = known(d['V'], first); F = {n: [fold(q, u) for q in L] for n, L in funcs(t).items()}; m = {}; whole('main', F, m); memo[k, first] = (*m['main'], 'discard' in re.sub(r'if \(abs\(vrP\.x\).*?discard;', '', t), F, m)
        return memo[k, first]
    for q in d['L']:
        if 'k' not in q: continue
        s = steps(q['k'], ', first' in q['nm'])
        if a.p and a.p in q['nm'] and s[0] >= a.m:
            print(f"{view}, {q['nm']}: {s[0]:.0f} steps, {s[1]} lookups"); print('  ' + ', '.join(f'{n} {v[0]:.0f}/{v[1]}' for n, v in sorted(s[4].items(), key=lambda e: -e[1][0]) if v[0] > 6))
            for n in ('vr_main_', 'main'):
                for l in (s[3].get(n) or [''])[0].split('\n'):
                    if l.strip(): c = cost(l, s[3], dict(s[4])); print(f'{c[0]:6.0f} {c[1]:2d}  {l.strip()[:240]}')
            return
        late = s[2] and q['w']; rows.append(((q['all'] if late else q['seen']) * s[0], (q['all'] if late else q['seen']) / area, q['all'] / area, q['seen'] / area, s[0], q['nm'], late))
    tot = sum(r[0] for r in rows); print(f"{view}: {tot / area:,.0f} steps for each point of the picture, {sum(r[1] for r in rows):.2f} layers painted, {len(rows)} draws for one eye" + (f"  FAULTS {d['faults']}" if d['faults'] else ''))
    g = collections.OrderedDict()
    for c, n, T, P, s, nm, late in rows: q = g.setdefault((nm, s, late), [0, 0, 0, 0, 0]); q[0] += c; q[1] += n; q[2] += T; q[3] += P; q[4] += 1
    for (nm, s, late), (c, n, T, P, k) in sorted(g.items(), key=lambda e: -e[1][0])[:a.n]: print(f"{100 * c / tot:5.1f} %  {s:5.0f} steps x {n:5.2f} (all {T:5.2f}, seen {P:5.2f}) {'late' if late else '    '} {k:3d} draws  {nm}")
if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('-q', default='q=mid'); p.add_argument('-n', type=int, default=24); p.add_argument('-p', default=''); p.add_argument('-m', type=int, default=0); p.add_argument('views', nargs='+'); a = p.parse_args()
    for v in a.views: bill(v, a)
