/* What part of each shape carries print, and how big that print is in millimetres.
   wrap: [share of the circumference's true length = 1 always, height of the label as a share of h, wide of the body as a share of w, deep as a share of d]
   box: front w x h, side d x h, top w x d      flat: face w x h standing, w x d lying (lie: 1), edges at u .48 .. .5 (edge: 1) */
export const SHAPES = {
  /* round things: lh = label height / h, bw = body width / w where the label sits, bd = body depth / d */
  can: { f: 'wrap', lh: .90, bw: .97 }, canwide: { f: 'wrap', lh: .86, bw: .98 }, canflat: { f: 'wrap', lh: .74, bw: .97 }, canister: { f: 'wrap', lh: .92, bw: .98 },
  jar: { f: 'wrap', lh: .55, bw: 1 }, jarclear: { f: 'wrap', lh: .36, bw: 1 }, candlejar: { f: 'wrap', lh: .5, bw: 1 }, tub: { f: 'wrap', lh: .78, bw: .94 }, icecreamtub: { f: 'wrap', lh: .78, bw: .95 }, cup: { f: 'wrap', lh: .9, bw: .88 },
  bottle: { f: 'wrap', lh: .30, bw: 1 }, bottlewide: { f: 'wrap', lh: .48, bw: 1 }, bottlebig: { f: 'wrap', lh: .42, bw: 1 }, bottlesqueeze: { f: 'wrap', lh: .50, bw: 1 }, bottlesmall: { f: 'wrap', lh: .42, bw: 1 },
  bottletall: { f: 'wrap', lh: .4, bw: 1 }, bottleround: { f: 'wrap', lh: .5, bw: 1 }, jarwide: { f: 'wrap', lh: .55, bw: 1 },
  bottleflat: { f: 'wrap', lh: .62, bw: 1 }, bottlepump: { f: 'wrap', lh: .48, bw: 1 }, spraybottle: { f: 'wrap', lh: .42, bw: 1 }, aerosol: { f: 'wrap', lh: .74, bw: 1 }, pillbottle: { f: 'wrap', lh: .6, bw: 1 }, stick: { f: 'wrap', lh: .52, bw: 1 },
  jug: { f: 'wrap', lh: .46, bw: 1 }, jugclear: { f: 'wrap', lh: .36, bw: 1 }, herbpot: { f: 'wrap', lh: .30, bw: .9 }, bucket: { f: 'wrap', lh: .5, bw: .92 }, brickbucket: { f: 'wrap', lh: .62, bw: .95 },
  thermos: { f: 'wrap', lh: .5, bw: 1 }, propane: { f: 'wrap', lh: .5, bw: 1 }, caulk: { f: 'wrap', lh: .62, bw: 1 }, extinguisher: { f: 'wrap', lh: .4, bw: 1 }, filterpack: { f: 'wrap', lh: .5, bw: .9 },
  /* boxes */
  box: { f: 'box' }, boxwide: { f: 'box' }, longbox: { f: 'box' }, carton: { f: 'box' }, eggs: { f: 'box' }, brick: { f: 'box' }, canpack: { f: 'box' }, canrect: { f: 'box' }, cardbox: { f: 'box' }, ream: { f: 'box' }, boardgame: { f: 'box' }, airbedbox: { f: 'box' },
  wipesbox: { f: 'box' }, pillbox: { f: 'box' }, firstaidbox: { f: 'box' }, jarpack: { f: 'box' }, waterpack: { f: 'box' }, rollpack: { f: 'box' }, flourbag: { f: 'box' }, softpack: { f: 'box' }, carbattery: { f: 'box' }, breadloaf: { f: 'box' }, cardbox2: { f: 'box' },
  /* flat */
  flatbox: { f: 'flat', lie: 1, edge: 1 }, bar: { f: 'flat', lie: 1 }, meattray: { f: 'flat', lie: 1 }, clamshell: { f: 'flat', lie: 1 }, punnet: { f: 'flat', lie: 1 },
  bag: { f: 'flat' }, bagstand: { f: 'flat' }, pillow: { f: 'flat' }, pouch: { f: 'flat', auto: 1 }, sack: { f: 'flat' }, sacksmall: { f: 'flat' }, icebag: { f: 'flat' }, blister: { f: 'flat' }, seedpacket: { f: 'flat' },
  book: { f: 'flat', edge: 1 }, bookbig: { f: 'flat', edge: 1 }, magazine: { f: 'flat', edge: 1 }, notebook: { f: 'flat' }
};
/* everything else that wears a sticker, a hang tag, a belly band or a brand plate: one picture, `flat`, front = the tag, back = its back. mm */
export const TAGS = { bagbedding: [240, 180], folded: [90, 130], hanging: [60, 90], beanie: [50, 80], gloves: [90, 70], pillowbed: [260, 140], tarp: [240, 120], rugroll: [160, 160], tentbag: [200, 120], sleepingbag: [160, 110], matroll: [130, 130], taperoll: [75, 44], cordcoil: [180, 90], ropecoil: [150, 90], wirecoil: [100, 60], hosecoil: [300, 160], petbed: [90, 120], teddy: [50, 60], firewood: [300, 140], cooler: [180, 60], tote: [160, 100], trashcan: [110, 140], barrel: [220, 160], compostbin: [220, 130], aquarium: [200, 110], foodbox: [150, 80], pitcher: [90, 60], solarpanel: [120, 60], tire: [180, 60], extensions: [90, 90] };
const mm = v => Math.round(v * 1000);
export const spec = p => { const kind = p.shape.replace(/_.*/, ''), s = SHAPES[p.shape] || SHAPES[kind], w = mm(p.w), h = mm(p.h), d = mm(p.d);
  if (s) { if (s.f === 'wrap') { const a = w * s.bw / 2, b = d * (s.bd || s.bw) / 2, c = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); return { f: 'wrap', c: Math.round(c), h: Math.round(h * s.lh), ow: w, od: d }; }
    if (s.f === 'box') return { f: 'box', w, h, d };
    const lie = s.lie || s.auto && h < d; return { f: 'flat', w, h: lie ? d : h, d: lie ? h : d, lie: lie ? 1 : 0, edge: s.edge || 0 }; }
  if (p.dept === 'produce' && !p.brand || !p.brand) return null; const t = TAGS[p.shape] || TAGS[kind] || [Math.min(120, Math.max(40, Math.round(w * .45))), Math.min(60, Math.max(22, Math.round(Math.min(h, 400) * .3)))]; return { f: 'flat', w: t[0], h: t[1], d: 1, tag: 1 }; };
