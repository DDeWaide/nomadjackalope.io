"""Cycles materials, written as formulas. Each returns (colour, bump height in metres, mean grey, roughness).
Per point: W = place in the solid wood (x along the grain), col = tint, K = (cavity, height, mask, random)."""
import bpy, math

class S:
    """a socket you can do sums with"""
    def __init__(s, nt, o): s.nt = nt; s.o = o
    def _m(s, op, *a, clamp=False):
        n = s.nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((s,) + a): 
            if isinstance(v, S): s.nt.links.new(v.o, n.inputs[i])
            else: n.inputs[i].default_value = v
        return S(s.nt, n.outputs[0])
    def __add__(s, b): return s._m('ADD', b)
    __radd__ = __add__
    def __sub__(s, b): return s._m('SUBTRACT', b)
    def __rsub__(s, b): return s._m('MULTIPLY', -1.)._m('ADD', b)
    def __mul__(s, b): return s._m('MULTIPLY', b)
    __rmul__ = __mul__
    def __truediv__(s, b): return s._m('DIVIDE', b)
    def __neg__(s): return s * -1.
    def pow(s, b): return s._m('MAXIMUM', 0.)._m('POWER', b)
    def min(s, b): return s._m('MINIMUM', b)
    def max(s, b): return s._m('MAXIMUM', b)
    def abs(s): return s._m('ABSOLUTE')
    def sin(s): return s._m('SINE')
    def fract(s): return s._m('FRACT')
    def floor(s): return s._m('FLOOR')
    def sat(s): return s._m('ADD', 0., clamp=True)
    def ss(s, a, b):
        n = s.nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.nt.links.new(s.o, n.inputs[0]); lo, hi, o0, o1 = (a, b, 0., 1.) if a < b else (b, a, 1., 0.); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; n.inputs[3].default_value = o0; n.inputs[4].default_value = o1; return S(s.nt, n.outputs[0])

class M:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.nt = s.m.node_tree; s.nt.nodes.clear(); s.out = s.nt.nodes.new('ShaderNodeOutputMaterial'); s.c = {}
    def new(s, t, **k):
        n = s.nt.nodes.new(t)
        for a, b in k.items(): setattr(n, a, b)
        return n
    def lk(s, a, b): s.nt.links.new(a.o if isinstance(a, S) else a, b)
    def put(s, sock, v):
        if isinstance(v, S): s.lk(v, sock)
        elif isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA': sock.default_value = (*v, 1)
        else: sock.default_value = v
    def attr(s, name):
        if name not in s.c: n = s.new('ShaderNodeAttribute', attribute_name=name); s.c[name] = n
        return S(s.nt, s.c[name].outputs['Vector'])
    @property
    def W(s): return s.attr('W')
    @property
    def tint(s): return s.attr('col')
    @property
    def P(s):
        if 'P' not in s.c: s.c['P'] = s.attr('rig')
        return s.c['P']
    @property
    def UV(s):
        if 'UV' not in s.c: s.c['UV'] = s.attr('cm')
        return s.c['UV']
    def xyz(s, v): n = s.new('ShaderNodeSeparateXYZ'); s.lk(v, n.inputs[0]); return [S(s.nt, o) for o in n.outputs]
    def vec(s, x, y, z):
        n = s.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)): s.put(n.inputs[i], v)
        return S(s.nt, n.outputs[0])
    def K(s, i):
        if 'K4' not in s.c: a = s.new('ShaderNodeAttribute', attribute_name='K'); q = s.new('ShaderNodeSeparateXYZ'); s.lk(a.outputs['Vector'], q.inputs[0]); s.c['K4'] = [S(s.nt, o) for o in q.outputs] + [S(s.nt, a.outputs['Alpha'])]
        return s.c['K4'][i]
    def mul(s, v, k):
        n = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.lk(v, n.inputs[0]); n.inputs[1].default_value = k if isinstance(k, tuple) else (k, k, k); return S(s.nt, n.outputs[0])
    def addv(s, a, b):
        n = s.new('ShaderNodeVectorMath', operation='ADD'); s.lk(a, n.inputs[0]); s.put(n.inputs[1], b); return S(s.nt, n.outputs[0])
    def noise(s, v, k=1., d=3., r=.5, dist=0.):
        n = s.new('ShaderNodeTexNoise'); s.lk(s.mul(v, k) if k != 1. else v, n.inputs['Vector']); n.inputs['Scale'].default_value = 1.; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r; n.inputs['Distortion'].default_value = dist; return S(s.nt, n.outputs[0])
    def voro(s, v, k=1., feature='F1', out='Distance', rnd=1.):
        n = s.new('ShaderNodeTexVoronoi', feature=feature); s.lk(s.mul(v, k) if k != 1. else v, n.inputs['Vector']); n.inputs['Scale'].default_value = 1.; n.inputs['Randomness'].default_value = rnd; return S(s.nt, n.outputs[out])
    def mix(s, f, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True); s.put(n.inputs[0], f); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return S(s.nt, n.outputs[2])
    def dim(s, c, f):
        """colour times number"""
        g = s.new('ShaderNodeVectorMath', operation='SCALE'); s.put(g.inputs[0], c); s.put(g.inputs['Scale'], f); return S(s.nt, g.outputs[0])
    def cmul(s, a, b): n = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.put(n.inputs[0], a); s.put(n.inputs[1], b); return S(s.nt, n.outputs[0])
    def ramp(s, f, *cs):
        n = s.new('ShaderNodeValToRGB'); e = n.color_ramp.elements; s.lk(f, n.inputs[0]); e[0].position = cs[0][0]; e[0].color = (*cs[0][1], 1); e[1].position = cs[-1][0]; e[1].color = (*cs[-1][1], 1)
        for p, c in cs[1:-1]: q = e.new(p); q.color = (*c, 1)
        return S(s.nt, n.outputs[0])
    def edge(s, r=.003):
        """1 on sharp outer edges, where hands and years have rubbed"""
        b = s.new('ShaderNodeBevel', samples=6); b.inputs[0].default_value = r; g = s.new('ShaderNodeNewGeometry'); d = s.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); s.nt.links.new(b.outputs[0], d.inputs[0]); s.nt.links.new(g.outputs['Normal'], d.inputs[1]); return S(s.nt, d.outputs['Value']).ss(.995, .84)
    def ao(s, d=.015, inside=False): n = s.new('ShaderNodeAmbientOcclusion', samples=8, inside=inside); n.inputs['Distance'].default_value = d; return S(s.nt, n.outputs['AO'])
    def up(s): return s.xyz(s.attr('nl'))[1]

# ---------- woods ----------
def _wood(m, dark, mid, light, ring=7., scale=1., pores=.45, knots=0.):
    W = m.W; v = m.noise(W, (.9 * scale, 8.5 * scale, 8.5 * scale), 2., .5); wob = m.noise(W, (3 * scale, 40 * scale, 40 * scale), 2.); kn = None
    if knots: d = m.voro(W, (1.55 * scale, 5.2 * scale, 5.2 * scale)); kn = d.ss(.16, .04); v = v + kn * .55
    r = ((v * ring + wob * .28).fract() - .5).abs() * 2.; late = r.ss(.55, 1.); f1 = m.noise(W, (7 * scale, 210 * scale, 210 * scale), 3., .6); f2 = m.noise(W, (2.4 * scale, 48 * scale, 48 * scale), 3., .55); po = m.noise(W, (26 * scale, 640 * scale, 640 * scale), 1.).ss(.60, .74)
    t = (late * .30 + f2 * .75 + f1 * .45 - .22); c = m.ramp(t, (.05, dark), (.48, mid), (.92, light)); c = m.dim(c, 1. - po * pores)
    if knots: c = m.mix(d.ss(.10, .03) * .85, c, tuple(x * .45 for x in dark))
    return c, f1 * .5 + late * .35 - po * .8, f2, W
def _age(m, c, worn, wear=.6, dirt=.75, dust=.10, r=.004, ao=.018):
    n = m.noise(m.P, 34., 4.); e = (m.edge(r) * (n * 1.6 - .25)).sat(); c = m.mix(e * wear, c, worn); a = m.ao(ao).ss(.15, .95); c = m.dim(c, a * dirt + (1. - dirt)); u = m.up().ss(.55, .98) * m.noise(m.P, 9., 5.).ss(.35, .75); return m.mix(u * dust, c, (.16, .125, .095)), e
def walnut(m): c, h, f, W = _wood(m, (.032, .0135, .0062), (.100, .045, .0205), (.195, .097, .047)); c, e = _age(m, c, (.21, .115, .055)); return c, h * .00030, .12
def oak(m):
    c, h, f, W = _wood(m, (.046, .021, .0088), (.128, .062, .0275), (.225, .120, .058), 9., .85, .55); c = m.cmul(c, m.tint); st = m.noise(m.P, 5., 5., .6).ss(.58, .72); c = m.dim(c, 1. - st * .30); x, y, z = m.xyz(m.P)      # spilled wax, old rings from glasses, scratches
    p2 = m.vec(x, z, 0.); ring = m.voro(p2, 3.1, rnd=1.); rw = (ring - .115).abs().ss(.010, .002) * m.noise(p2, 2.1).ss(.50, .62); c = m.dim(c, 1. - rw * .40); sc = m.noise(m.vec(x * .6 + z * .8, z * .6 - x * .8, 0.), (6., 900., 1.), 1.).ss(.735, .76) + m.noise(m.vec(x * .9 - z * .43, z * .9 + x * .43, 3.), (5., 800., 1.), 1.).ss(.735, .76); c = m.mix((sc * .30).sat(), c, (.20, .115, .062)); c, e = _age(m, c, (.27, .155, .080), .7, .75, .07, .006); return c, h * .00035 - sc * .00012, .16
def pine(m): c, h, f, W = _wood(m, (.052, .0225, .0088), (.150, .070, .028), (.255, .130, .056), 6., .62, .35, 1.); c = m.cmul(c, m.tint); k = m.noise(m.P, 1.7, 4.).ss(.3, .75); c = m.dim(c, k * .45 + .72); c, e = _age(m, c, (.24, .125, .058), .55, .82, .16, .006, .05); return c, h * .0005, .26
def pinecarve(m): c, h, f, W = _wood(m, (.050, .0215, .0085), (.150, .072, .030), (.26, .135, .060), 6., 1.2, .4); cav = m.K(0); c = m.dim(c, cav.ss(.22, .55) * .75 + .30); c = m.mix(cav.ss(.60, .85) * .5, c, (.26, .14, .066)); c, e = _age(m, c, (.27, .15, .072), .5, .7, .12, .004, .03); return c, h * .0004, .07
def floor(m):
    x, y, z = m.xyz(m.P); pw = .245; q = z / pw; i = q.floor(); fr = q.fract(); L = 1.9; o = (i * 12.9898).sin() * 43758.5453; o = o.fract(); xx = x / L + o; j = xx.floor(); fx = xx.fract(); id = ((i * 3.17 + j * 7.31).sin() * 4371.7).fract(); W = m.vec(x + id * 31., (fr - .5) * pw + id * 17., id * 23.); m.c['W'] = None
    class Q: pass
    old = M.W; c, h, f, _ = _woodv(m, W, (.054, .029, .0145), (.135, .078, .041), (.225, .140, .080), 5., .7, .5, 1.); c = m.dim(c, id * .55 + .66); gap = ((fr - .5).abs() * 2.).ss(.972, .994).max(((fx - .5).abs() * 2.).ss(.9965, .9995)); c = m.mix(gap * .96, c, (.006, .0035, .002)); nx = ((fx - .5).abs() - .478).abs() * L; ny = ((fr - .5).abs() - .28).abs() * pw; nail = (nx * nx + ny * ny).pow(.5).ss(.0052, .0038); c = m.mix(nail, c, (.030, .026, .024)); worn = m.noise(m.P, 1.3, 4.).ss(.45, .7); c = m.mix(worn * .28, c, (.17, .115, .07)); a = m.ao(.12).ss(.1, .95); return m.dim(c, a * .55 + .45), h * .0006 - gap * .004, .26
def ceil(m): x, y, z = m.xyz(m.P); pw = .21; q = x / pw; i = q.floor(); fr = q.fract(); id = ((i * 3.17).sin() * 4371.7).fract(); W = m.vec(z + id * 31., (fr - .5) * pw + id * 17., id * 23.); c, h, f, _ = _woodv(m, W, (.044, .0195, .0080), (.120, .056, .0230), (.205, .102, .045), 5., .7, .4, 1.); c = m.dim(c, id * .4 + .74); gap = ((fr - .5).abs() * 2.).ss(.955, .99); c = m.mix(gap * .93, c, (.006, .0035, .002)); return c, h * .0006 - gap * .006, .24
def _woodv(m, W, *a):
    sv = m.c.get('W'); 
    class N: outputs = {'Vector': W.o}
    m.c['W'] = N; r = _wood(m, *a); 
    if sv is not None: m.c['W'] = sv
    else: del m.c['W']
    return r
def bark(m): W = m.W; a = m.noise(m.P, (30., 30., 30.), 5., .65); b = m.voro(m.P, 60.).ss(.1, .5); c = m.ramp(a, (.25, (.022, .015, .011)), (.6, (.10, .068, .048)), (.85, (.21, .165, .13))); return m.cmul(c, m.dim(m.tint, 1.)), a * .004 + b * .002, .07
def char(m): a = m.voro(m.P, 75.); b = m.noise(m.P, 40., 4.); c = m.ramp(a, (.0, (.010, .009, .009)), (.5, (.022, .019, .018)), (.9, (.085, .078, .074))); return m.dim(c, b * .8 + .5), a * .006, .02

# ---------- metals, gilding ----------
def _gold(m, wear=1.):
    cav = m.K(0); n1 = m.noise(m.P, 95., 4., .6); n2 = m.noise(m.P, 16., 3.); g = m.mix(n1, (.62, .345, .095), (.93, .605, .225)); w = cav + (n1 - .5) * .42 + (n2 - .5) * .55 + m.edge(.0025) * .35; bole = m.mix(n1.ss(.35, .65), (.155, .022, .009), (.27, .055, .020)); c = m.mix(w.ss(.72, .86) * wear, g, bole); c = m.mix(w.ss(.92, 1.06) * wear, c, (.085, .042, .020)); gr = cav.ss(.47, .22); c = m.mix(gr * .88, c, (.026, .013, .006)); c = m.dim(c, m.ao(.012).ss(.0, .9) * .65 + .35); return c, n1 * .00016, cav
def gild(m): c, h, cav = _gold(m); g = m.K(1).ss(.09, .035); n = m.noise(m.P, 60., 4.); gd = m.mix(n, (.046, .0085, .0060), (.092, .018, .0110)); return m.mix(g, c, gd), h, .14
def gildnight(m):
    c, h, cav = _gold(m); g = m.K(1).ss(.10, .045); n = m.noise(m.P, 26., 5.); n2 = m.noise(m.P, 120., 3.); sky = m.mix(n, (.0090, .0165, .0360), (.021, .040, .078)); crack = m.voro(m.P, 95., 'DISTANCE_TO_EDGE').ss(.030, .004) * m.noise(m.P, 7.).ss(.42, .62); sky = m.mix(crack * .7, sky, (.045, .034, .024)); wornp = (m.noise(m.P, 11., 6., .62)).ss(.665, .72); sky = m.mix(wornp * .75, sky, (.052, .026, .013)); pg = m.K(2) * (1. - (n2 * .7 + m.noise(m.P, 23., 4.) * .6).ss(.72, .90) * .85); sky = m.mix(pg, sky, m.mix(n2, (.50, .285, .085), (.86, .56, .21))); return m.mix(g, c, sky), h - crack * .00012, .10
def gold(m): c, h, cav = _gold(m, .6); return c, h, .3
def brass(m):
    n = m.noise(m.P, 60., 5., .6); n2 = m.noise(m.P, 14., 4.); d = m.noise(m.P, 38., 1.); e = m.edge(.0022); a = m.ao(.010); c = m.mix(n * .6 + .2, (.36, .205, .062), (.66, .435, .165)); c = m.mix((n2 * .8 + n * .35).ss(.52, .78) * .72, c, (.120, .062, .024)); c = m.mix(e * .7, c, (.90, .66, .30)); c = m.mix(a.ss(.72, .25) * .85, c, (.030, .020, .010)); sp = m.voro(m.P, 210.).ss(.12, .06) * n2.ss(.5, .6); c = m.mix(sp * .5, c, (.05, .04, .022)); return c, d.ss(.42, .60) * .0009 + n * .00010, .18
def pewter(m): n = m.noise(m.P, 40., 5.); n2 = m.noise(m.P, 9., 3.); c = m.mix(n, (.17, .165, .155), (.42, .41, .39)); c = m.mix(n2.ss(.5, .75) * .6, c, (.085, .080, .074)); a = m.ao(.02); return m.dim(c, a * .6 + .4), n * .0002, .2
def iron(m): n = m.noise(m.P, 55., 5., .6); cav = m.K(0); c = m.mix(n, (.030, .0275, .0255), (.088, .081, .075)); c = m.mix(n.ss(.60, .75) * .6, c, (.115, .050, .024)); c = m.mix(cav.ss(.56, .80) * .8, c, (.26, .24, .22)); return m.dim(c, cav.ss(.15, .5) * .7 + .3), n * .0004, .04

# ---------- the rest ----------
def leather(m): g = m.voro(m.P, 620.); n = m.noise(m.P, 13., 5.); n2 = m.noise(m.P, 70., 4.); c = m.mix(n, (.0085, .0240, .0150), (.0205, .052, .032)); c = m.mix(n2.ss(.62, .80) * .45, c, (.050, .042, .024)); k = m.K(2) * (1. - (n2 * .8 + m.noise(m.P, 19., 3.) * .5).ss(.70, .88) * .9); c = m.mix(k, c, m.mix(n2, (.46, .265, .080), (.86, .565, .215))); return c, g * .00022, .03
def velvet(m):
    x, y, z = m.xyz(m.P); n = m.noise(m.P, 26., 4.); c = m.mix(n, (.0034, .0016, .0022), (.0075, .0034, .0042)); t = y.ss(.02, .335); c = m.mix(t * (n * .5 + .6), c, m.mix(n, (.050, .0085, .0110), (.095, .0180, .0190))); return c, n * .0004, .02
def wax(m): x, y, z = m.xyz(m.P); n = m.noise(m.P, 50., 3.); return m.mix(n, (.55, .43, .27), (.70, .58, .40)), n * .0002, .5
def wick(m): return m.mix(.5, (.012, .009, .007), (.02, .015, .012)), None, .01
def hide(m): n = m.noise(m.P, 60., 5.); n2 = m.noise(m.P, 14., 4.); c = m.dim(m.tint, n * .7 + .62); e = m.edge(.003); c = m.mix((e * .55 + n2.ss(.62, .8) * .3).sat(), c, (.17, .105, .060)); a = m.ao(.015); return m.dim(c, a * .6 + .4), m.voro(m.P, 420.) * .0002, .05
def pages(m): x, y, z = m.xyz(m.UV); l = m.noise(m.vec(x * 6., y * 900., 0.), 1., 1.); n = m.noise(m.P, 20., 4.); return m.dim(m.mix(l, (.20, .145, .080), (.42, .33, .20)), n * .5 + .6), l * .0003, .25
def cloth(m): n = m.noise(m.P, 30., 4.); w = m.noise(m.P, 420., 2.); return m.dim(m.tint, n * .5 + w * .5 + .5), w * .0005, .06
def linen(m): x, y, z = m.xyz(m.UV); w = m.noise(m.P, 260., 2.); n = m.noise(m.P, 5., 4.); s = ((y * 1. - .0) * 60.).sin().ss(.86, .95) * y.ss(.99, .95); c = m.dim(m.mix(n, (.30, .27, .22), (.44, .40, .34)), w * .35 + .8); return c, w * .0006, .35
def dried(m): n = m.noise(m.P, 70., 4.); d = m.voro(m.P, 95.).ss(.20, .12); u = m.up().ss(.2, .6); red = m.xyz(m.tint)[0] - m.xyz(m.tint)[1]; c = m.dim(m.tint, n * .7 + .55); c = m.mix(d * u * red.ss(.22, .32), c, (.52, .42, .28)); return c, n * .0010, .12
def nut(m): a = m.voro(m.P, 150., 'DISTANCE_TO_EDGE'); n = m.noise(m.P, 90., 4.); c = m.mix(a.ss(.0, .16), (.075, .034, .014), (.25, .145, .070)); return m.dim(c, n * .6 + .6), a.ss(.0, .2) * .0014, .15
def plaster(m): n = m.noise(m.P, 7., 6., .6); n2 = m.noise(m.P, 60., 4.); c = m.mix(n.ss(.3, .75), (.19, .168, .140), (.34, .312, .268)); return m.dim(c, m.ao(.10).ss(.0, .9) * .5 + .5), n2 * .0015 + n * .004, .38
def snow(m): n = m.noise(m.P, 120., 3.); return m.mix(n, (.70, .74, .80), (.84, .87, .92)), n * .001, .8
def tile(m):
    n = m.noise(m.P, 9., 4.); n2 = m.noise(m.P, 60., 4.); cr = m.voro(m.P, 55., 'DISTANCE_TO_EDGE').ss(.020, .004); c = m.mix(n, (.0085, .040, .025), (.024, .108, .064)); r = m.K(3); c = m.dim(c, r * .36 + .86); x, y, z = m.xyz(m.UV); q = (x - .1).abs().max((y - .1).abs()); dd = ((x - .1) * (x - .1) + (y - .1) * (y - .1)).pow(.5); c = m.dim(c, dd.ss(.0, .080) * .62 + .46); rim = q.ss(.080, .096) * y.ss(.2015, .2005); c = m.mix(rim * (n2 * .7 + .15), c, (.105, .165, .105)); c = m.mix(q.ss(.0945, .0975) * y.ss(.2015, .2005) * .85, c, (.030, .026, .020)); a = m.ao(.03); c = m.mix(a.ss(.75, .3) * .55, c, (.005, .015, .010)); c = m.mix(cr * n.ss(.45, .6) * .6, c, (.008, .013, .009)); return c, n2 * .0002, .10
def glaze(m): n = m.noise(m.P, 9., 4.); n2 = m.noise(m.P, 60., 4.); c = m.mix(n, (.0085, .040, .025), (.024, .108, .064)); c = m.mix(m.edge(.008) * (n2 * .8 + .2), c, (.105, .165, .105)); a = m.ao(.03); return m.mix(a.ss(.75, .3) * .55, c, (.005, .015, .010)), n2 * .0002, .10
def grout(m): return m.mix(m.noise(m.P, 50., 4.), (.045, .038, .030), (.10, .085, .068)), None, .07
def soot(m): return m.mix(m.noise(m.P, 30., 5.), (.0045, .0038, .0034), (.018, .0145, .0125)), None, .01
def wicker(m): x, y, z = m.xyz(m.UV); a = ((x * 130.).sin() * (y * 210.).sin()); n = m.noise(m.P, 60., 3.); c = m.mix((a * .5 + .5), (.030, .015, .007), (.23, .135, .062)); return m.dim(c, n * .6 + .6), a * .003, .1
def jar(m):
    """old glass, seen as the dark shape of what it holds"""
    x, y, z = m.xyz(m.UV); a = m.voro(m.P, 46.); n = m.noise(m.P, 55., 4.); c = m.dim(m.tint, a.ss(.75, .10) * .95 + .10); c = m.mix(y.ss(.088, .100) * .0 + n.ss(.62, .75) * .35, c, (.05, .05, .04)); return m.dim(c, n * .5 + .6), None, .08
def horn(m): W = m.UV; x, y, z = m.xyz(W); n = m.noise(m.P, 40., 4.); r = m.noise(m.vec(x * 90., y * 6., 0.), 1., 3.); c = m.ramp(r * .6 + n * .4, (.25, (.018, .013, .010)), (.55, (.085, .062, .044)), (.85, (.26, .20, .14))); return m.dim(c, m.ao(.03) * .5 + .5), r * .0016, .08
def bone(m): return m.dim(m.mix(m.noise(m.P, 60., 4.), (.34, .27, .17), (.58, .49, .34)), m.ao(.012) * .6 + .4), None, .4
def maskwood(m): c, h, f, W = _wood(m, (.014, .0062, .0030), (.050, .021, .0095), (.115, .052, .024), 5., 1.5, .4); cav = m.K(0); c = m.dim(c, cav.ss(.25, .52) * .85 + .22); c = m.mix(cav.ss(.58, .80) * .62, c, (.235, .118, .050)); return m.dim(c, m.ao(.03) * .55 + .45), h * .0005, .05
def enamel(m): n = m.noise(m.P, 40., 4.); return m.dim(m.tint, n * .4 + .75), None, .15
def fur(m): x, y, z = m.xyz(m.UV); s = m.noise(m.vec(x * 14., y * 420., 0.), 1., 2.); return m.mix(s, (.012, .0088, .0066), (.085, .066, .050)), s * .003, .04
def needle(m): x, y, z = m.xyz(m.UV); s = m.noise(m.vec(x * 260., y * 60., m.K(3) * 9.), 1., 2.); r = m.K(3); c = m.mix(s, (.016, .042, .019), (.070, .155, .058)); return m.dim(c, r * .6 + .7), s * .003, .10
def straw(m): x, y, z = m.xyz(m.UV); s = m.noise(m.vec(x * 40., y * 900., 0.), 1., 2.); return m.mix(s, (.40, .27, .085), (.80, .60, .26)), None, .5
def globe(m): n = m.noise(m.P, 17., 5., .55); c = m.mix(n.ss(.50, .53), (.085, .095, .075), (.24, .165, .085)); return m.dim(c, m.noise(m.P, 60., 3.) * .5 + .65), None, .12
def plate(m):
    """farmhouse pottery: a painted vine round the rim, a flower in the middle. y counts from the rim to the middle along shell.PLATE, x round it"""
    x, y, z = m.xyz(m.UV); a = x / .0918; n = m.noise(m.P, 30., 4.); br = m.noise(m.P, 130., 3.) * .7 + .55; c = m.mix(n, (.50, .475, .415), (.66, .635, .565)); r = -(y - .1337)
    s8 = (a * 8.).sin(); vine = (y - (s8 * .0062 + .0245)).abs().ss(.0017, .0007); da = ((a * (16 / (2 * math.pi))).fract() - .5) * (2 * math.pi / 16 * .104); dy = y - (s8 * -.0052 + .0245); dot = (da * da + dy * dy).pow(.5).ss(.0050, .0038); edge = y.ss(.0052, .0042) + (y - .0088).abs().ss(.0009, .0004) + (y - .0475).abs().ss(.0016, .0009) + (y - .0520).abs().ss(.0007, .0003)
    s6 = (a * 6. + 1.5708).sin(); pet = r.ss(.0285, .0260) * ((s6 * .0125 + .0150) - r).ss(-.0004, .0009); core = r.ss(.0062, .0050); inn = ((s6 * .0090 + .0100) - r).ss(-.0002, .0012); leaf = (r - .0365).abs().ss(.0042, .0026) * s6.ss(-.50, -.72); p = ((vine + dot * .95 + edge + pet * .95 + leaf * .9).sat() * br).sat(); c = m.mix(p, c, m.tint); c = m.mix(inn * .55, c, (.42, .40, .36)); c = m.mix(core, c, (.42, .23, .050)); return c, None, .45
def clock(m):
    x, y, z = m.xyz(m.UV); a = x / (2 * math.pi * .06165) * 12.; t = ((a + .5).fract() - .5).abs(); r = y; tick = t.ss(.090, .070) * r.ss(.0180, .0195) * r.ss(.0330, .0315) + (r - .0362).abs().ss(.0009, .0005); c = m.mix(m.noise(m.P, 40., 3.), (.42, .37, .27), (.60, .55, .43)); return m.mix(tick.sat() * .9, c, (.02, .016, .012)), None, .4
def rug(m):
    x, y, z = m.xyz(m.P); n = m.noise(m.P, 330., 2.); n2 = m.noise(m.P, 6., 4.); ax = x.abs(); az = z.abs(); dx = (x * 5.).fract(); dz = (z * 5.).fract(); dia = ((dx - .5).abs() + (dz - .5).abs()); band = (1.75 - ax); b1 = band.ss(.10, .11) * band.ss(.20, .19); b2 = band.ss(.26, .27) * band.ss(.29, .28); red = (.105, .012, .009); dk = (.018, .012, .012); cr = (.30, .235, .15); bl = (.018, .030, .042)
    c = m.mix(dia.ss(.40, .38), dk, red); c = m.mix(dia.ss(.27, .25), c, bl); c = m.mix(dia.ss(.13, .11), c, cr); zig = ((x * 0. + z * 14.).fract() - .5).abs() * 2.; c = m.mix(b1, c, m.mix((zig - .5).ss(-.02, .02), dk, cr)); c = m.mix(b2, c, cr); c = m.dim(c, n * .8 + .45); return m.dim(c, n2 * .5 + .65), n * .003, .06
def panel(m): return m.mix(.5, (.02, .02, .02), (.02, .02, .02)), None, .03
def grey(m): return m.mix(.5, (.4, .4, .4), (.4, .4, .4)), None, .4

ALL = {k: v for k, v in globals().items() if callable(v) and k not in ('S', 'M') and not k.startswith('_')}
def make(name, use, img=None, tag=''):
    """use: 'A' picture of the colour, 'L' for light (grey, with the bump), 'V' a full material for looking at"""
    m = M(f'{name}_{use}{tag}'); r = ALL.get(name, grey)(m); col, h, g = r; nrm = None
    if use != 'A' and h is not None: b = m.new('ShaderNodeBump'); b.inputs['Distance'].default_value = 1.; b.inputs['Strength'].default_value = 1.; m.lk(h, b.inputs['Height']); nrm = b.outputs[0]
    if use == 'A': e = m.new('ShaderNodeEmission'); m.put(e.inputs[0], col); m.nt.links.new(e.outputs[0], m.out.inputs[0])
    if use == 'L':
        d = m.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (g, g, g, 1); m.nt.links.new(d.outputs[0], m.out.inputs[0])
        if nrm: m.nt.links.new(nrm, d.inputs['Normal'])
    if use == 'V':
        p = m.new('ShaderNodeBsdfPrincipled'); m.put(p.inputs['Base Color'], col); metal = name in ('brass', 'gild', 'gildnight', 'gold', 'pewter', 'iron'); p.inputs['Metallic'].default_value = .85 if metal else 0; p.inputs['Roughness'].default_value = {'tile': .12, 'brass': .28, 'gild': .38, 'velvet': .95, 'leather': .5, 'jar': .08}.get(name, .55); m.nt.links.new(p.outputs[0], m.out.inputs[0])
        if nrm: m.nt.links.new(nrm, p.inputs['Normal'])
    if img is not None: t = m.new('ShaderNodeTexImage', image=img); u = m.new('ShaderNodeUVMap', uv_map='a'); m.nt.links.new(u.outputs[0], t.inputs[0]); m.nt.nodes.active = t; t.select = True
    return m.m
