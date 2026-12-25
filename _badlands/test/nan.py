"""A tripwire in every shader.   python3 _badlands/test/nan.py [query] [OUTDIR]
Where a sum has no answer (a power or a root of something below nought, the direction of nothing, an arc of more than one) a PC's card mostly hides it, and a headset's own chip
paints the point black: seen in the Christmas games on the first morning a Quest 3 ran them without a PC. Here every such point turns magenta, with the shader's number as its green,
and this looks at many places, hours, seasons and events and counts them. BL.sums (src/15_press.js) gives such sums an answer on a headset; add sums=1 to the query to see it work.
Exits non-zero if a point was found."""
import base64, io, pathlib, sys, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from look import serve
from playwright.sync_api import sync_playwright
import numpy as np
from PIL import Image
HOOK = r"""window.NAN = { n: 0, skipped: [], src: [] };
{ const P = WebGL2RenderingContext.prototype, src0 = P.shaderSource, V = ['float', 'vec2', 'vec3', 'vec4'], low = { float: 'a', vec2: 'min(a.x, a.y)', vec3: 'min(a.x, min(a.y, a.z))', vec4: 'min(min(a.x, a.y), min(a.z, a.w))' }, high = t => t === 'float' ? 'abs(a)' : t === 'vec2' ? 'max(abs(a.x), abs(a.y))' : t === 'vec3' ? 'max(abs(a.x), max(abs(a.y), abs(a.z)))' : 'max(max(abs(a.x), abs(a.y)), max(abs(a.z), abs(a.w)))';
  const kit = 'bool nBad_ = false;\n' + V.map(t => `${t} nPw_(${t} a, ${t} b){ if (${low[t]} < 0.) nBad_ = true; return pow(max(a, ${t}(0.)), b); } ${t} nSq_(${t} a){ if (${low[t]} < 0.) nBad_ = true; return sqrt(max(a, ${t}(0.))); } ${t} nIs_(${t} a){ if (${low[t]} <= 0.) nBad_ = true; return inversesqrt(max(a, ${t}(1e-20))); } ${t} nLg_(${t} a){ if (${low[t]} <= 0.) nBad_ = true; return log(max(a, ${t}(1e-20))); } ${t} nL2_(${t} a){ if (${low[t]} <= 0.) nBad_ = true; return log2(max(a, ${t}(1e-20))); } ${t} nNm_(${t} a){ if (dot(a, a) < 1e-30) { nBad_ = true; return ${t}(1.); } return normalize(a); } ${t} nAc_(${t} a){ if (${high(t)} > 1.) nBad_ = true; return acos(clamp(a, ${t}(-1.), ${t}(1.))); } ${t} nAs_(${t} a){ if (${high(t)} > 1.) nBad_ = true; return asin(clamp(a, ${t}(-1.), ${t}(1.))); }`).join('\n') + '\n' + Object.entries({ pow: 'nPw_', sqrt: 'nSq_', inversesqrt: 'nIs_', log: 'nLg_', log2: 'nL2_', normalize: 'nNm_', acos: 'nAc_', asin: 'nAs_' }).map(([a, b]) => `#define ${a} ${b}`).join('\n') + '\n';
  P.shaderSource = function (s, t) {
    if (!/^\s*#version 300 es/.test(t)) { NAN.skipped.push('no version: ' + t.slice(0, 60)); return src0.call(this, s, t); } const frag = this.getShaderParameter(s, this.SHADER_TYPE) === this.FRAGMENT_SHADER; let at = t.indexOf('\n') + 1; for (const m of t.matchAll(/^\s*#extension[^\n]*\n/gm)) at = Math.max(at, m.index + m[0].length);
    const ms = [...t.matchAll(/void\s+main\s*\(\s*(void)?\s*\)/g)]; if (!ms.length) { NAN.skipped.push('no main'); return src0.call(this, s, t); } const m = ms[ms.length - 1], outs = frag ? [...t.matchAll(/^\s*(?:layout\s*\([^)]*\)\s*)?out\s+(?:highp\s+|mediump\s+|lowp\s+)?vec4\s+(\w+)\s*;/gm), ...t.matchAll(/[;}]\s*(?:layout\s*\([^)]*\)\s*)?out\s+(?:highp\s+|mediump\s+|lowp\s+)?vec4\s+(\w+)\s*;/g)].map(q => q[1]) : [];
    if (frag && !outs.length) { if (!/pc_fragColor/.test(t)) { NAN.skipped.push('no output: ' + t.slice(-200)); return src0.call(this, s, t); } outs.push('pc_fragColor'); } const id = NAN.src.push(t) - 1, uniq = [...new Set(outs)];
    let u = t.slice(0, at) + 'precision highp float;\nprecision highp int;\n' + kit + (frag ? 'flat in float nV_;\n' : 'flat out float nV_;\n') + t.slice(at, m.index) + 'void nAudit_()' + t.slice(m.index + m[0].length);
    u += frag ? `\nvoid main(){ nAudit_(); bool b_ = nBad_ || nV_ > .5; ${uniq.map(o => `if (isnan(${o}.x) || isnan(${o}.y) || isnan(${o}.z) || isnan(${o}.w) || isinf(${o}.x) || isinf(${o}.y) || isinf(${o}.z)) b_ = true;`).join(' ')} if (b_) { ${uniq.map(o => `${o} = vec4(1., ${id}. / 255., 1., 1.);`).join(' ')} } }` : '\nvoid main(){ nAudit_(); vec4 p_ = gl_Position; nV_ = nBad_ || isnan(p_.x) || isnan(p_.y) || isnan(p_.z) || isnan(p_.w) ? 1. : 0.; }'; NAN.n++; src0.call(this, s, u); };
  const link0 = P.linkProgram; P.linkProgram = function (p) { link0.call(this, p); if (!this.getProgramParameter(p, this.LINK_STATUS)) for (const s of this.getAttachedShaders(p)) { const l = this.getShaderInfoLog(s); if (l) NAN.skipped.push('does not link: ' + l.slice(0, 300)); } if (!this.getProgramParameter(p, this.LINK_STATUS)) NAN.skipped.push('link: ' + String(this.getProgramInfoLog(p)).slice(0, 200)); }; }"""
VIEWS = [  # name, js that sets the scene
 *[(f'place {n + 1}, morning', f"BL.goPlace({n}); BL.setTime(8)") for n in range(9)],
 ('noon, looking down', "BL.goPlace(2); BL.setTime(12.5); BL.flat.pitch = -1.2"), ('noon, looking up', "BL.goPlace(0); BL.setTime(12.5); BL.flat.pitch = 1.3"), ('into the low sun', "BL.goPlace(3); BL.setTime(19.4); BL.me.yaw = BL.sky.sunYaw || 1.4"),
 ('dusk', "BL.goPlace(1); BL.setTime(20.6)"), ('night, up', "BL.goPlace(8); BL.setTime(23.5); BL.flat.pitch = .9"), ('night', "BL.goPlace(4); BL.setTime(1.5)"), ('winter', "BL.toDay(359); BL.goPlace(0); BL.setTime(10)"), ('winter night', "BL.toDay(359); BL.goPlace(8); BL.setTime(22); BL.flat.pitch = .5"),
 ('fall creek', "BL.toDay(283); BL.goPlace(2); BL.setTime(9); BL.flat.pitch = -.5"), ('storm', "BL.toDay(209); BL.goPlace(7); BL.setTime(17); BL.storm && BL.storm()"), ('giant', "BL.toDay(140); BL.goPlace(6); BL.setTime(18); BL.setSize('giant', true)"), ('back to hare', "BL.setSize('hare', true); BL.goPlace(5); BL.setTime(7)"),
 ('animals near', "BL.goPlace(0); BL.setTime(11); BL.setSize('person', true); BL.zoo([['ram', 1.5], ['bison', .4], ['prong', 0], ['coyote', 2.6], ['hare', 1]], 3.2, 1.5)"), ('visitors near', "BL.setTime(23); BL.zoo([['visitor', 3.1], ['visitor', 2.2]], 2.6, 1.6)")]
def main():
    q = sys.argv[1] if len(sys.argv) > 1 else 'q=solo'; out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None; s = serve(); total = collections.Counter(); srcs = {}
    if out: out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio']); pg = b.new_page(viewport={'width': 900, 'height': 560}); pg.set_default_timeout(300000); pg.add_init_script(HOOK); pg.on('pageerror', lambda e: print('PAGE ERROR', str(e)[:300]))
        pg.goto(f'http://127.0.0.1:{s.server_address[1]}/badlands/?hold=1&shots=1&fresh=1&fix=1&dome=512&{q}'); pg.wait_for_function('window.BL && (BL.ready || BL.dead)'); print(pg.evaluate('[NAN.n + " shaders watched", ...new Set(NAN.skipped)].join("\\n   ")'), '| dead:', pg.evaluate('BL.dead || "no"'))
        for name, js in VIEWS:
            url = pg.evaluate('async () => { ' + js + '; for (let i = 0; i < 3; i++) { BL.tick(1 / 30); await new Promise(r => setTimeout(r, 0)); } BL.settle(); for (let i = 0; i < 14; i++) { BL.now += .1; for (const f of BL.steps) f(.1); } BL.tick(1 / 60); return document.getElementById("c").toDataURL("image/png"); }')
            im = np.asarray(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')).astype(int); m = (im[..., 0] > 250) & (im[..., 2] > 250) & (im[..., 1] < 215); c = collections.Counter(im[..., 1][m].tolist()); total.update(c)
            print(f'{name}: {int(m.sum())} points' + (' by shader ' + ', '.join(f'{k}: {v}' for k, v in c.most_common(5)) if m.any() else ''))
            if out and m.any(): Image.fromarray(im.astype('uint8')).save(out / (name.replace(' ', '_').replace(',', '') + '.png'))
        for k, v in total.most_common(12): print(f'--- shader {k}: {v} points\n' + pg.evaluate('i => { const t = NAN.src[i] || "?"; const m = t.lastIndexOf("void main"); return t.slice(m, m + 700); }', k))
        b.close()
    s.shutdown(); print('PASS' if not total else 'FAIL'); sys.exit(1 if total else 0)
if __name__ == '__main__': main()
