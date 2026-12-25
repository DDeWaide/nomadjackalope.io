/* NomadJackalope home page. Built from _home/src by _home/build.py; edit those files, not this one. */
(() => {
'use strict';
const ART = document.currentScript.src.replace(/[^/]*$/, ''), READING = {"date": "2026-12-23", "doom": "63.8", "dawn": "36.2"}, MAP = {"k":{"birch1":[0,0,153,233,81,218],"board":[154,0,229,231,117,212],"yard":[384,0,297,227,146,211],"site":[682,0,219,221,112,201],"oak1":[0,234,208,221,107,206],"pine4":[209,234,136,208,69,195],"trailer":[346,234,298,200,154,178],"drivein":[645,234,231,188,117,172],"meter":[0,456,186,186,80,173],"pine1":[187,456,119,185,59,172],"oak2":[307,456,180,182,96,167],"birch2":[488,456,137,181,70,166],"sag1":[626,456,118,175,63,162],"pole":[745,456,110,174,59,161],"krampus":[856,456,128,153,58,140],"sag3":[0,643,130,144,69,131],"pine2":[131,643,93,144,47,131],"fp_deer0":[225,643,99,142,60,140],"joshua":[325,643,145,137,74,124],"camp":[471,643,278,123,136,119],"sag2":[750,643,98,123,53,110],"fp_agaric0":[849,643,95,115,44,109],"fp_sleigh":[0,788,210,108,118,97],"lamp":[211,788,102,107,18,92],"pine3":[314,788,70,106,35,93],"fp_man4a":[385,788,56,102,31,100],"fp_man4b":[442,788,55,100,31,97],"dead":[498,788,122,98,65,85],"fp_man2b":[621,788,45,98,25,95],"fp_man3b":[667,788,49,98,28,95],"fp_man0b":[717,788,44,97,24,94],"fp_man1b":[762,788,44,97,24,94],"fp_man2a":[807,788,44,97,25,95],"fp_man3a":[852,788,49,97,28,95],"fp_man0a":[902,788,43,96,24,94],"fp_man1a":[946,788,43,96,24,94],"signpost":[0,897,94,91,51,78],"rock2":[95,897,97,88,51,75],"snowman":[193,897,102,83,55,71],"prickly":[296,897,106,77,57,64],"fp_deer1":[403,897,117,71,78,68],"agave":[521,897,89,67,47,54],"f_prickly_pear":[611,897,52,60,26,60],"f_char_mushling":[664,897,49,59,24,59],"f_herb_wild_garlic":[714,897,55,59,28,59],"f_mushrooms":[770,897,53,57,26,57],"f_morel":[824,897,56,56,28,56],"f_turkey_tail":[881,897,56,56,28,56],"f_forest_friend":[938,897,55,56,28,56],"f_herb_ramps":[0,989,43,56,22,56],"f_fruit_strawberry":[44,989,37,56,18,56],"f_black_trumpet":[82,989,39,56,20,56],"f_crown_coral":[122,989,40,56,20,56],"f_reishi":[163,989,50,55,25,55],"f_shaggy_mane":[214,989,26,55,13,55],"man0":[241,989,28,54,14,54],"man1":[270,989,40,54,14,54],"f_porcini":[311,989,42,54,21,54],"f_honey_mushrooms":[354,989,53,54,26,54],"bush":[408,989,91,53,50,42],"fp_agaric1":[500,989,42,52,22,49],"f_wood_blewit":[543,989,50,50,25,50],"f_fruit_black_raspberry":[594,989,59,50,30,50],"fence":[654,989,114,49,61,36],"rock1":[769,989,130,47,69,34],"barrel":[900,989,74,45,41,32],"sage1":[0,1046,94,42,51,29],"snowrock":[95,1046,112,39,63,29],"fp_agaric2":[208,1046,29,38,14,36],"f_oyster":[238,1046,48,36,24,36],"f_lions_mane":[287,1046,43,36,22,36],"ufo":[331,1046,90,35,45,36],"sage2":[422,1046,80,35,44,22],"dog0":[503,1046,36,35,18,35],"dog1":[540,1046,36,35,18,35],"dog2":[577,1046,36,35,18,35],"dog3":[614,1046,36,35,18,35],"f_chicken_of_the_woods":[651,1046,49,34,24,34],"f_chanterelle":[701,1046,35,32,18,32],"skull":[737,1046,66,31,46,22],"log":[804,1046,99,31,55,22],"stump":[904,1046,71,31,40,23],"fp_agaric3":[976,1046,13,21,7,19],"bl_stem0":[0,1092,50,121,25,118],"bl_bison0":[51,1092,169,100,90,99],"bl_bison1":[221,1092,179,100,90,99],"bl_bison2":[401,1092,154,100,76,99],"bl_bison3":[556,1092,177,100,83,99],"bl_krampus":[734,1092,63,76,28,70],"bl_stem1":[798,1092,32,73,16,70],"bl_sleigh":[831,1092,105,54,59,48],"bl_agate":[937,1092,78,32,39,16],"_px":[0,1089,2,2,0,0]},"l":{"rays":[0,0,300,230,150,230],"trailer":[301,0,289,196,145,177],"site":[591,0,194,192,98,177],"drivein":[786,0,213,185,106,171],"beam":[0,231,90,150,45,0],"krampus":[91,231,110,149,58,139],"glow":[202,231,140,140,70,70],"camp":[343,231,270,135,136,118],"lamp":[614,231,149,114,73,90],"board":[764,231,196,96,98,208],"fp_agaric0":[0,382,131,86,62,129],"glow2":[132,382,52,52,26,26],"fire0":[185,382,34,50,17,46],"fire1":[220,382,34,50,17,46],"fire2":[255,382,34,50,17,46],"fire3":[290,382,34,50,17,46],"fire4":[325,382,34,50,17,46],"fire5":[360,382,34,50,17,46],"fire6":[395,382,34,50,17,46],"fire7":[430,382,34,50,17,46],"fire8":[465,382,34,50,17,46],"fire9":[500,382,34,50,17,46],"fire10":[535,382,34,50,17,46],"fire11":[570,382,34,50,17,46],"fire12":[605,382,34,50,17,46],"fire13":[640,382,34,50,17,46],"fire14":[675,382,34,50,17,46],"fire15":[710,382,34,50,17,46],"fp_agaric1":[745,382,65,49,34,63],"fp_agaric2":[811,382,45,35,22,44],"ufo":[857,382,52,27,26,36],"fp_agaric3":[910,382,22,21,12,21],"bl_agate":[0,472,82,34,41,17],"bl_bison3":[83,472,39,29,82,94],"bl_bison1":[123,472,29,28,86,94],"bl_bison0":[153,472,31,26,92,70],"bl_bison2":[185,472,42,25,78,78],"_px":[0,469,2,2,0,0]},"far":{"mesa":[0,122],"alps":[122,178],"woods":[300,128],"farm":[428,98],"dune":[526,74],"pines":[600,92],"badl":[692,128]},"near":{"sand":[0,120],"snow":[120,120],"forest":[240,120],"grass":[360,120],"cloudA":[480,150],"cloudB":[630,90]},"jack":[75,118,8,39,108]};
/* 1. Drawing. The whole scene is drawn small, one dot per art pixel, then the browser scales it up.
   Everything is a rectangle cut from a picture; `Q` queues them and sends them to the graphics chip in batches. */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const step01 = (a, b, x) => ease(clamp((x - a) / (b - a)));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

let gl, V = { w: 320, h: 200 };          // V = size of the scene in art pixels
const PIC = {};                          // name -> { t: texture, w, h }

// art is picked out dot by dot, so the numbers need full precision (phones default to half)
const FINE = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
const SPRITE_V = 'attribute vec4 p;attribute vec4 c;attribute float f;varying vec2 u;varying vec4 k;varying float a;uniform vec2 V;uniform vec2 S;void main(){u=p.zw/S;k=c;a=f;gl_Position=vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,0.,1.);}';
const SPRITE_F = FINE + 'varying vec2 u;varying vec4 k;varying float a;uniform sampler2D t;uniform vec3 z;void main(){vec4 s=texture2D(t,u);vec3 c=mix(s.rgb*k.rgb,z*s.a,k.a);gl_FragColor=vec4(c,s.a)*a;}';
// clouds: red is height inside the cloud, green its upper edge; three colours from the hour
const CLOUD_F = FINE + 'varying vec2 u;varying vec4 k;varying float a;uniform sampler2D t;uniform vec3 lo,md,hi;void main(){vec4 s=texture2D(t,u);if(s.a<.5)discard;float h=s.r;vec3 c=h<.30?mix(lo,md,step(.17,h)*.45):h<.62?md:mix(md,hi,step(.80,h)*.6+.4);c=mix(c,hi,s.g*.8);gl_FragColor=vec4(c,1.)*a*k.a;}';
// the walker keeps his sunset colours at sunset and gives them up to the moon at night
const WALK_F = FINE + 'varying vec2 u;varying vec4 k;varying float a;uniform sampler2D t;void main(){vec4 s=texture2D(t,u);float l=dot(s.rgb,vec3(.42,.45,.13));vec3 c=mix(s.rgb,vec3(l*1.5+.03*s.a),k.a)*k.rgb;gl_FragColor=vec4(c,s.a)*a;}';
const FULL_V = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const SKY_F = FINE + `varying vec2 u;uniform vec2 V;uniform float y0,tm,stars,milk,aur,sx;uniform vec3 S0,S1,S2,S3,S4,S5,sunC,glowC;uniform vec4 sun,moon;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 f=floor(vec2(u.x,1.-u.y)*V);float g=clamp(f.y/y0,0.,1.)*5.;
g+=(n(vec2(f.x*.018+3.,f.y*.16))-.5)*.55;
vec3 c=mix(S0,S1,clamp(g,0.,1.));c=mix(c,S2,clamp(g-1.,0.,1.));c=mix(c,S3,clamp(g-2.,0.,1.));c=mix(c,S4,clamp(g-3.,0.,1.));c=mix(c,S5,clamp(g-4.,0.,1.));
vec2 q=f-vec2(sx,0.);float up=1.-smoothstep(.55,1.,f.y/y0);
float band=exp(-pow((q.y-y0*.46+(q.x-V.x*.5)*.42)/(y0*.17),2.))*milk;c+=vec3(.12,.12,.24)*band*(.35+.9*n(q*.045)*n(q*.12+7.))*up;
vec2 ce=floor(q/7.);float r=h(ce+1.7);vec2 o=floor(vec2(h(ce+9.1),h(ce+4.4))*6.);float on=step(1.-(.10+.30*band)*stars,r)*step(length(q-ce*7.-o),.5);
float tw=.55+.45*sin(tm*(1.+3.*h(ce+2.2))+r*90.);c+=on*up*stars*mix(vec3(.75,.82,1.),vec3(1.,.9,.72),h(ce+6.6))*(.35+.65*h(ce+5.5))*tw;
float big=step(.985,h(ce+12.3))*stars*up;vec2 d=abs(q-ce*7.-vec2(3.));c+=big*tw*vec3(.8,.88,1.)*(step(d.x+d.y,1.)*.55+step(d.x+d.y,.1)*.6);
if(aur>.01)for(int i=0;i<3;i++){float k=float(i),x=q.x*(1.-.22*k)+k*97.,b=.60-.15*k+(20.*sin(x*.017+tm*.12+k*2.1)+36.*(n(vec2(x*.021+tm*.05,k*9.+2.))-.5))/y0,e=b-f.y/y0,
ray=.30+.9*n(vec2(x*.19+tm*.25,k*5.))*n(vec2(x*.05-tm*.08,7.+k))*1.6,a=smoothstep(-.03,.02,e)*exp(-max(e,0.)/(.13+.13*n(vec2(x*.04-tm*.03,k+4.))))*ray*smoothstep(.12,.55,n(vec2(x*.0085+tm*.03,k*3.+1.)));
c+=aur*a*(.95-.22*k)*mix(vec3(.16,1.,.52),mix(vec3(.22,.50,1.),vec3(1.,.22,.80),.5+.5*sin(x*.011+tm*.10+k)),smoothstep(.0,.24,e));}
float sd=length((f-sun.xy)*vec2(1.,1.))/max(sun.z,1.);c+=glowC*sun.w*(exp(-sd*.62)*1.05+exp(-sd*.30)*.38);
float disc=step(sd,1.);c=mix(c,mix(sunC,vec3(1.,.80,.26),step(.70,sd)*.42),disc*sun.w);
float md=length(f-moon.xy);float cr=step(length(f-moon.xy-vec2(3.,-2.)),2.6)+step(length(f-moon.xy-vec2(-4.,3.)),2.1)+step(length(f-moon.xy-vec2(-2.,-5.)),1.5);
c+=vec3(.42,.52,.85)*moon.w*(exp(-md/moon.z*.95)*.75+exp(-md/moon.z*.28)*.22);c=mix(c,vec3(.95,.96,1.)-vec3(.17,.14,.08)*min(cr,1.),step(md,moon.z)*moon.w);
gl_FragColor=vec4(c,1.);}`;
// last pass: fade the near ground into ink, then cut the colours down with a dither, like an old console
const POST_F = FINE + `varying vec2 u;uniform sampler2D t;uniform vec2 V,F;uniform vec3 ink;uniform float lv;
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
void main(){vec2 f=floor(vec2(u.x,1.-u.y)*V);vec3 c=texture2D(t,u).rgb;float d=b4(f)*.94+.03;
float g=clamp((f.y-F.x)/(F.y-F.x),0.,1.);g=g*g*(3.-2.*g);c=mix(c,ink,clamp((floor(g*7.+d))/7.,0.,1.));
float e=clamp((1.-u.y-.0)*9.,0.,1.);c*=mix(.80,1.,e);
c=clamp(c,0.,1.);c=floor(c*lv+d)/lv;gl_FragColor=vec4(c,1.);}`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  ['p', 'c', 'f'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
function texture(src, repeat, name) {
  const t = PIC[name] ? PIC[name].t : gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return PIC[name] = { t, w: src.width, h: src.height };
}
const Q = {
  a: new Float32Array(9 * 6 * 2048), n: 0, prog: null, pic: null, add: false, set: null,
  init() {
    this.buf = gl.createBuffer(); this.full = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.full); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.P = { sprite: program(SPRITE_V, SPRITE_F), cloud: program(SPRITE_V, CLOUD_F), walk: program(SPRITE_V, WALK_F), sky: program(FULL_V, SKY_F), post: program(FULL_V, POST_F) };
    this.fb = gl.createFramebuffer(); this.ft = gl.createTexture(); this.n = 0; this.prog = this.pic = null;
  },
  size(w, h) {
    gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ft, 0);
  },
  use(prog, pic, add, set) { if (prog !== this.prog || pic !== this.pic || add !== this.add || set) { this.flush(); this.prog = prog; this.pic = pic; this.add = add; this.set = set || null; } },
  // a rectangle: where on screen, where in the picture, light (r,g,b), haze, fade
  rect(x, y, w, h, u, v, uw, vh, r, g, b, z = 0, f = 1) {
    if (x >= V.w || y >= V.h || x + w <= 0 || y + h <= 0) return; if (this.n >= 2040) this.flush();
    const a = this.a; let i = this.n * 54; const X = x + w, Y = y + h, U = u + uw, W = v + vh;
    for (const [px, py, pu, pv] of [[x, y, u, v], [X, y, U, v], [x, Y, u, W], [x, Y, u, W], [X, y, U, v], [X, Y, U, W]]) { a[i++] = px; a[i++] = py; a[i++] = pu; a[i++] = pv; a[i++] = r; a[i++] = g; a[i++] = b; a[i++] = z; a[i++] = f; } this.n++;
  },
  flush() {
    if (!this.n) return; const P = this.P[this.prog], u = P.u; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.a.subarray(0, this.n * 54), gl.STREAM_DRAW);
    for (const [i, s, o] of [[0, 4, 0], [1, 4, 16], [2, 1, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 36, o); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.pic.t); gl.uniform1i(u.t, 0); gl.uniform2f(u.V, V.w, V.h); gl.uniform2f(u.S, this.pic.w, this.pic.h);
    if (this.prog === 'sprite') gl.uniform3fv(u.z, Day.now.haze); if (this.set) this.set(u);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, this.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, this.n * 6); this.n = 0;
  },
  whole(prog, set) { this.flush(); const P = this.P[prog]; gl.useProgram(P.p); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, this.full); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); set(P.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
};
/* 2. The road, stop by stop. This is the file to edit when a stop comes or goes.
   The order of the stops is the order of the <section class="stop"> blocks in index.html. Add, remove or move one there, build, and the road, the
   trail map and the weather follow. A stop without an entry here gets a plain stretch of desert.
   far, mid    what stands in the distance. low: how much of the far one is sunk below the horizon, 0 to 1. soil: what is underfoot; where it changes, the seam lies half way between the two stops
   scene       the big picture at the stop. birds, beams: birds in the sky, sunbeams through the trees
   hour        the light. sky: six colours from the top down to the horizon. light: what the sun or moon does to everything. far: how much haze covers the distance
   things      [where, what, how far behind the path in art pixels (below 0 = in front of him), 1 = only where there is room]
   close       [where, what]: dark shapes close to the eye, on a faster layer
   Where is counted from the stop, in stops: -.5 is half way back to the stop before, .5 half way on to the next. */
const ROAD = {
  'start': {
    far: 'mesa', mid: 'dune', soil: 'sand',
    hour: { sky: ['#070b33', '#122a80', '#4b36ad', '#b32f76', '#ff5a24', '#ffc93a'], light: [1.32, .84, .66], haze: '#e2562e', far: .22, near: .03, cloud: ['#ff7a2c', '#8a2a70', '#331a5c'], sun: [.5, -30, 37, 1], sunC: '#fffaa8', glow: '#c25a12', moon: 0, stars: .12, lamps: .5, cold: 0 },
    things: [[-.5, 'joshua', 36], [-.4, 'sage1', 12], [-.31, 'sag1', 34], [-.22, 'prickly', 16], [-.12, 'sage2', 38], [-.36, 'rock2', 4], [.09, 'agave', 32], 
      [.215, 'signpost', 14], [.26, 'rock1', 30], [.35, 'sag3', 38], [.3, 'barrel', 3], [.41, 'sage1', 12], [.15, 'skull', -9], [.47, 'dead', 28]],
    close: [[-.55, 'rock1'], [-.1, 'sage1'], [.42, 'prickly']]
  },
  'vr': {
    far: 'badl', mid: 'dune', soil: 'sand', scene: 'bison',
    hour: { sky: ['#060a30', '#0f1f66', '#2f2c94', '#7a3388', '#d85060', '#ffa060'], light: [1.12, .86, .92], haze: '#8a3f70', far: .13, near: .03, cloud: ['#f06e4e', '#74306e', '#26205c'], sun: [.5, 40, 30, 0], sunC: '#ffd070', glow: '#7a2c1c', moon: 0, stars: .42, lamps: .9, cold: .16 },
    things: [[-.46, 'sage1', 12], [-.4, 'bl_stem0', 38], [-.34, 'rock2', 6], [-.26, 'bl_stem1', 26], [-.2, 'sage2', 40], [-.36, 'skull', -9], [.27, 'bl_stem1', 34], [.33, 'bl_stem0', 40], [.38, 'sage1', 8], [.43, 'prickly', 20]],
    close: [[-.3, 'sage1'], [.34, 'rock1']]
  },
  'krampusnacht': {
    far: 'alps', low: .16, mid: 'pines', soil: 'snow',
    hour: { sky: ['#040722', '#0a1442', '#13296a', '#23488e', '#3a68ac', '#6f97cc'], light: [.56, .72, 1.2], haze: '#33589c', far: .38, near: .05, cloud: ['#36558e', '#25407a', '#1a2e62'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 1, stars: .8, lamps: 1, cold: .46 },
    things: [[-.46, 'rock2', 10], [-.43, 'snowrock', 26], [-.39, 'pine3', 36], [-.34, 'pine1', 40], [-.31, 'fence', 12], [-.24, 'pine2', 30], [-.075, 'lamp', 14], 
      [.13, 'snowman', 20], [.22, 'pine2', 42], [.3, 'krampus', 9], [.36, 'pine1', 38], [.41, 'snowrock', 8], [.44, 'pine4', 42], [.5, 'pine3', 24]],
    close: [[-.2, 'snowrock'], [.25, 'pine3']]
  },
  'fliegenpilz': {
    far: 'alps', low: .52, mid: 'pines', soil: 'snow', scene: 'woodsman',
    hour: { sky: ['#04082a', '#0a1a48', '#10356a', '#1a5580', '#2c7c90', '#5caea8'], light: [.62, .80, 1.04], haze: '#2a6684', far: .36, near: .05, cloud: ['#386c90', '#264e7a', '#182f5c'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 0, stars: .85, aurora: 1, lamps: 1, cold: .40 },
    things: [[-.46, 'pine1', 40], [-.41, 'snowrock', 22], [-.35, 'pine2', 34], [-.29, 'fp_agaric2', 14], [-.25, 'fp_agaric3', 6], [-.23, 'pine4', 42], [-.09, 'fp_agaric0', 34],
      [.30, 'fp_sleigh', 26, 1], [.315, 'fp_agaric1', 9], [.36, 'fp_agaric3', 3], [.34, 'pine3', 44], [.42, 'snowrock', 8], [.45, 'pine4', 42], [.5, 'pine3', 24]],
    close: [[-.3, 'snowrock'], [.31, 'pine3']]
  },
  'doomscroller': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'trailer',
    hour: { sky: ['#02020c', '#05061a', '#0a0d2e', '#0f1842', '#152654', '#1f3a66'], light: [.36, .43, .80], haze: '#14264e', far: .42, near: .05, cloud: ['#14264e', '#101c40', '#0b1330'], sun: [.5, 40, 20, 0], sunC: '#ffffff', glow: '#000000', moon: 0, stars: 1, milk: 1, lamps: 1, cold: .58 },
    things: [[-.44, 'rock2', 8], [-.4, 'dead', 32], [-.34, 'sage1', 10], [-.29, 'sag2', 38], [-.4, 'skull', -8], [.42, 'sag1', 40], [.36, 'rock1', 22], 
      [.47, 'sage2', 6]],
    close: [[-.3, 'rock1'], [.2, 'sage1']]
  },
  'pdoom': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'drivein',
    hour: { sky: ['#0b1145', '#2a2a88', '#6d3c9e', '#c64a86', '#ff8658', '#ffd48a'], light: [.98, .70, .84], haze: '#b4557e', far: .34, near: .05, cloud: ['#ffa27a', '#b5548c', '#5b3a8e'], sun: [.80, 6, 26, 1], sunC: '#fff3c0', glow: '#8a3a22', moon: 0, stars: .22, lamps: .85, cold: .30 },
    things: [[-.45, 'joshua', 34], [-.4, 'agave', 6], [-.33, 'prickly', 16], [-.27, 'sag2', 36], [.33, 'rock2', 10], [.4, 'sage1', 14], [.45, 'sag2', 36], 
      [.5, 'f_wood_blewit', 14]],
    close: [[-.3, 'agave'], [.2, 'rock2']]
  },
  'foraging-with-friends': {
    far: 'woods', mid: '', soil: 'forest', birds: 1, beams: 1,
    hour: { sky: ['#2a74b8', '#4f9acb', '#86bcd6', '#bcd8d4', '#e8e6c4', '#fff3c8'], light: [1.04, 1.05, .88], haze: '#cfdcb8', far: .46, near: .10, cloud: ['#d6dcd2', '#eef0e2', '#fffdf0'], sun: [.86, -96, 15, 1], sunC: '#fffdea', glow: '#5a5230', moon: 0, stars: 0, lamps: 0, cold: .08 },
    things: [[-.46, 'oak2', 38], [-.43, 'bush', 12], [-.36, 'birch2', 26], [-.3, 'log', 4], [-.23, 'oak1', 42], [-.28, 'f_mushrooms', 22], [-.38, 'f_porcini', 5], 
      [-.11, 'birch1', 34], [-.055, 'f_herb_ramps', 22, 1], [.07, 'f_mushrooms', 18], [.12, 'log', 9, 1], [.01, 'f_chanterelle', 4, 1], [.19, 'f_morel', 3], 
      [.16, 'birch2', 34], [.29, 'f_forest_friend', 9], [.26, 'oak2', 42], [.385, 'f_char_mushling', 14], [.36, 'birch1', 32], [.47, 'f_reishi', 6], 
      [.45, 'stump', 16, 1], [.5, 'oak1', 40]],
    close: [[-.3, 'bush'], [.15, 'f_herb_wild_garlic'], [.45, 'bush']]
  },
  'uh-oh-log': {
    far: 'farm', mid: '', soil: 'grass', scene: 'yard', birds: 1,
    hour: { sky: ['#155fc4', '#2f80de', '#5da3ee', '#92c6f6', '#c6e5fa', '#eef7f4'], light: [1.10, 1.08, 1.02], haze: '#bcdcee', far: .20, near: .03, cloud: ['#bcd4ec', '#e8f2fa', '#ffffff'], sun: [.9, -130, 13, 1], sunC: '#ffffff', glow: '#26323a', moon: 0, stars: 0, lamps: 0, cold: .02 },
    things: [[-.46, 'f_lions_mane', 8, 1], [-.38, 'f_fruit_black_raspberry', 6], [-.44, 'bush', 14], [-.34, 'oak2', 38], [-.3, 'bush', 6], [.4, 'oak1', 40], 
      [.44, 'bush', 10]],
    close: [[0, 'bush']]
  },
  'duereview': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'meter', birds: 1,
    hour: { sky: ['#0b4fb4', '#1f70d6', '#4796ea', '#7dbcf4', '#b2dcf8', '#e6f0e4'], light: [1.22, 1.14, 1.02], haze: '#d8d4c2', far: .20, near: .02, cloud: ['#c6d8ea', '#f0f5fa', '#ffffff'], sun: [.42, -140, 13, 1], sunC: '#ffffff', glow: '#34362a', moon: 0, stars: 0, lamps: 0, cold: 0 },
    things: [[-.49, 'birch2', 32], [-.42, 'sage2', 10], [-.36, 'rock2', 14], [-.32, 'pole', 42], [-.24, 'sag2', 34], [-.04, 'pole', 42], [.33, 'sage1', 8], 
      [.4, 'sag3', 36], [.27, 'pole', 42]],
    close: [[-.3, 'sage1'], [.2, 'rock1']]
  },
  'the-narrowing': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'board', birds: 1,
    hour: { sky: ['#17459e', '#3a6cc0', '#7d97cc', '#c9b0a4', '#f4bf78', '#ffdb7c'], light: [1.32, 1.02, .76], haze: '#d8a468', far: .24, near: .03, cloud: ['#e8b084', '#f6d6a8', '#fff2d0'], sun: [.82, -66, 18, 1], sunC: '#fffbe0', glow: '#5a3c12', moon: 0, stars: 0, lamps: .45, cold: 0 },
    things: [[-.44, 'pole', 42], [-.45, 'prickly', 14], [-.38, 'skull', -9], [-.34, 'rock1', 26], [-.25, 'sage2', 6], [.32, 'agave', 6], [.39, 'joshua', 36], 
      [.48, 'rock2', 12]],
    close: [[-.2, 'prickly'], [.3, 'sage1']]
  },
  'emojitap': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'site', birds: 1,
    hour: { sky: ['#142a86', '#3b46a8', '#85569e', '#d56a62', '#ff9a44', '#ffd056'], light: [1.36, .90, .64], haze: '#e0803e', far: .24, near: .03, cloud: ['#ff9c50', '#c2607a', '#6c4a94'], sun: [.72, -22, 27, 1], sunC: '#fff4a0', glow: '#a04c14', moon: 0, stars: .05, lamps: .85, cold: 0 },
    things: [[-.45, 'sag1', 38], [-.4, 'barrel', 4], [-.34, 'sage1', 14], [-.28, 'dead', 30], [.33, 'sage2', 8], [.4, 'sag2', 38], [.48, 'rock1', 26]],
    close: [[-.1, 'rock2'], [.5, 'agave']]
  },
  'camp': {
    far: 'mesa', mid: 'dune', soil: 'sand', scene: 'camp',
    hour: { sky: ['#05082a', '#0d1556', '#2c247a', '#6e2a78', '#bc3a4a', '#ff7a2a'], light: [.66, .52, .74], haze: '#6e3058', far: .30, near: .04, cloud: ['#c8443c', '#5a2468', '#231a50'], sun: [.5, 26, 30, .5], sunC: '#ffd070', glow: '#7a2c10', moon: 0, stars: .75, lamps: 1, cold: .45 },
    things: [[-.45, 'prickly', 10], [-.38, 'sag3', 40], [-.3, 'agave', 4], [.36, 'sag1', 38], [.44, 'rock2', 10], [.3, 'sage1', 34], [.55, 'joshua', 34]],
    close: [[.1, 'rock1'], [.5, 'sage1']]
  }
};
const ORDER = [...document.querySelectorAll('.stop')].map(e => e.id);
const PLAIN = { far: 'mesa', mid: 'dune', soil: 'sand', birds: 1, things: [[-.36, 'sag2', 36], [-.22, 'sage1', 12], [-.1, 'rock1', 26], [.12, 'prickly', 16], [.24, 'agave', 6], [.36, 'joshua', 36]], close: [[-.2, 'sage1'], [.3, 'rock2']] };
const STOP = ORDER.map((id, i) => ({ id, i, ...(ROAD[id] || PLAIN) })), STOPS = STOP.length, LAST = STOPS - 1;
STOP.forEach((q, i) => { q.snow = q.soil === 'snow'; if (!q.hour) q.hour = i ? STOP[i - 1].hour : ROAD.start.hour; });
const where = id => { const i = ORDER.indexOf(id); return i < 0 ? -9 : i; };
const spread = k => STOP.flatMap(q => (q[k] || []).map(([x, ...rest]) => [q.i + x, ...rest]));
const THINGS = spread('things'), CLOSE = spread('close'), SOIL = [[-9, STOP[0].soil], ...STOP.filter((q, i) => i && q.soil !== STOP[i - 1].soil).map(q => [q.i - .515, q.soil]), [99]];
// how much of something that belongs to some stops (snow, birds, sunbeams) shows at s: it comes in on the way to the first of them and goes after the last
const RUNS = {}, during = (k, s, a0, a1, b0, b1) => {
  const L = RUNS[k] || (RUNS[k] = STOP.filter(q => q[k]).reduce((r, q) => { const e = r[r.length - 1]; if (e && e[1] === q.i - 1) e[1] = q.i; else r.push([q.i, q.i]); return r; }, []));
  return L.reduce((m, [a, b]) => Math.max(m, step01(a + a0, a + a1, s) * (1 - step01(b + b0, b + b1, s))), 0);
};
/* 3. The day. He sets off at sunset, walks all night, and makes camp at dusk the next day. Each stop keeps its own hour (see 02_road.js). */
const HOURS = STOP.map(({ hour: h }) => ({ ...h, sky: h.sky.map(hex), cloud: h.cloud.map(hex), haze: hex(h.haze), sunC: hex(h.sunC), glow: hex(h.glow), milk: h.milk || 0, aurora: h.aurora || 0 }));
const Day = {
  now: null,
  at(s) {                               // s = where he is, counted in stops; each stop keeps its own hour, the change happens on the way
    const i = Math.min(Math.floor(s), HOURS.length - 2), t = step01(.18, .82, s - i), a = HOURS[i], b = HOURS[i + 1], m = (x, y) => Array.isArray(x) ? x.map((v, k) => m(v, y[k])) : mix(x, y, t), o = {};
    for (const k in a) o[k] = m(a[k], b[k]); 
    if (a.sun[3] !== b.sun[3]) { const lit = a.sun[3] ? a : b; o.sun = [lit.sun[0], mix(a.sun[1], b.sun[1], t), lit.sun[2], o.sun[3]]; o.sunC = lit.sunC; }
    return this.now = o;
  }
};
/* 4. The world: draws the road, from the sky down to the dark shapes close to the eye. Distances are in stops: 2.5 is half way from stop 2 to stop 3. */
const TALL = { trailer: 178, drivein: 178, yard: 196, meter: 168, board: 200, site: 196 };        // on a short screen these step closer so their tops stay in view
const FOOT = { mesa: 20, badl: 24, alps: 14, woods: 24, farm: 22, dune: 37, pines: 27 };      // how far each strip reaches behind the ground
const FAR = STOP.map(q => q.far), LOW = STOP.map(q => q.low || 0), MID = STOP.map(q => q.mid), VILLAGE = where('krampusnacht');

const wrap = (n, k) => ((n % k) + k) % k;
const World = {
  gap: 560, path: 190, back: 144, cap: 230, lead: .27, since: {}, 
  layout(w, h, capTop) {                // capTop = where the words begin
    V.w = w; V.h = h; this.gap = Math.round(clamp(w * 1.16, 330, 800)); this.path = Math.round(capTop - (h < 300 ? 13 : 17)); this.back = this.path - 46; this.cap = capTop;
    this.lead = w < 240 ? .25 : .27; const thin = w < 240, side = n => thin ? { trailer: 12, drivein: 2, yard: 24, meter: 34, board: 4, site: 20, camp: 4, woodsman: 24, bison: 72 }[n] || 0 : n === 'woodsman' || n === 'bison' ? Math.round(w * .05) : Math.round(Math.min(n === 'camp' ? 24 : 58, w * (n === 'camp' ? .05 : .115)));
    this.off = Math.round(376 - .45 * w - 16);          // puts the gap between the mesas, and so the sun, right behind him at the start
    // on a short screen the tall cacti and the biggest mushroom stand closer too
    this.poles = THINGS.filter(t => t[1] === 'pole').map(t => t[0] * this.gap);
    this.list = THINGS.filter(t => !t[3] || w > 300).map(t => ({ x: Math.round(t[0] * this.gap), n: t[1], d: clamp(this.path - (MAP.k[t[1]] || [0, 0, 0, 0, 0, 0])[5] - 5, Math.min(/^(sag\d|joshua)/.test(t[1]) ? 6 : t[1] === 'fp_agaric0' ? 20.5 : 99, t[2]), t[2]) })).concat(STOP.filter(q => q.scene).map(({ i, id, scene: n }) => ({ x: Math.round(i * this.gap + side(n)), n, d: n === 'trailer' || n === 'camp' ? 30.5 : n === 'woodsman' || n === 'bison' ? 20 : 31, stop: id }))).sort((a, b) => b.d - a.d);
  },
  // the distant hills change by sinking out of sight and rising again
  layer(names, s) { const i = Math.min(Math.floor(s), STOPS - 2), f = s - i, a = names[i], b = names[i + 1]; return a === b ? [a, 1] : f < .5 ? [a, 1 - step01(.22, .5, f)] : [b, step01(.5, .78, f)]; },
  sunk(s) { const i = Math.min(Math.floor(s), STOPS - 2); return FAR[i] === FAR[i + 1] ? mix(LOW[i], LOW[i + 1], step01(.2, .8, s - i)) : s - i < .5 ? LOW[i] : LOW[i + 1]; },
  walker(s) { return Math.round(V.w * (s < 1 ? mix(.5, this.lead, step01(0, .75, s)) : s > LAST - 1 ? mix(this.lead, V.w < 240 ? .46 : .49, step01(LAST - .65, LAST, s)) : this.lead)); },
  sprite(name, x, y, L, z = 0, f = 1) { const r = MAP.k[name]; if (r) Q.rect(x - r[4], y - r[5], r[2], r[3], r[0], r[1], r[2], r[3], L[0], L[1], L[2], z, f); },
  glow(name, x, y, g, c) { const r = MAP.l[name]; if (r && g > .01) Q.rect(x - r[4], y - r[5], r[2], r[3], r[0], r[1], r[2], r[3], g * (c ? c[0] : 1), g * (c ? c[1] : 1), g * (c ? c[2] : 1)); },
  dot(x, y, w, h, c, f = 1) { const r = MAP.k._px; Q.rect(Math.round(x), Math.round(y), w, h, r[0] + .5, r[1] + .5, .5, .5, c[0], c[1], c[2], 0, f); },
  draw(s, t) {
    const D = Day.now, cam = Math.round(s * this.gap - V.w / 2), L = D.light, y0 = this.back; this.cam = cam;
    // sky
    Q.whole('sky', u => {
      gl.uniform2f(u.V, V.w, V.h); gl.uniform1f(u.y0, y0 + 4); gl.uniform1f(u.tm, t); gl.uniform1f(u.stars, D.stars); gl.uniform1f(u.milk, D.milk); gl.uniform1f(u.aur, D.aurora); gl.uniform1f(u.sx, -Math.floor(cam * .02));
      D.sky.forEach((c, i) => gl.uniform3fv(u['S' + i], c)); gl.uniform3fv(u.sunC, D.sunC); gl.uniform3fv(u.glowC, D.glow);
      gl.uniform4f(u.sun, Math.round(V.w * D.sun[0] + 14), Math.round(Math.max(18, y0 + D.sun[1])), D.sun[2], D.sun[3]); gl.uniform4f(u.moon, Math.round(V.w * (V.w < 240 ? .80 : .235)), Math.round(clamp(y0 * .17, 20, 60)), 12, D.moon);
    });
    if (!PIC.near || !PIC.far) return; const rise = n => ease(clamp((t - (this.since[n] = this.since[n] === undefined ? t : this.since[n])) / .7)), r0 = rise('far');
    // clouds
    const cl = (row, p, y, sp, f) => { const r = MAP.near[row]; Q.rect(0, Math.round(y), V.w, r[1], wrap(Math.floor(cam * p + t * sp), 1024), r[0], V.w, r[1], 1, 1, 1, f); };
    Q.use('cloud', PIC.near, false, u => { gl.uniform3fv(u.lo, D.cloud[0]); gl.uniform3fv(u.md, D.cloud[1]); gl.uniform3fv(u.hi, D.cloud[2]); });
    const ca = D.stars > .7 ? .6 : 1; cl('cloudB', .03, y0 * .10 - 26, 1.1, ca * .85); cl('cloudA', .06, y0 * .74 - 116, 2.2, ca); Q.flush();
    // distance
    Q.use('sprite', PIC.far, false);
    const strip = (nm, p, z, k, off = 0, low = 0) => { let [n, up] = this.layer(nm, s); up *= r0 * (1 - low); if (!n || up <= 0) return; const r = MAP.far[n], y = y0 + FOOT[n] - r[1] + Math.round((1 - up) * (r[1] + 6)); Q.rect(0, y, V.w, r[1], wrap(Math.floor(cam * p) + off, 1024), r[0], V.w, r[1], L[0] * k, L[1] * k, L[2] * k, z); };
    strip(FAR, .10, D.far, 1, this.off, this.sunk(s));
    // the Krampusnacht village, down in its valley
    const vs = s - VILLAGE; if (PIC.village && Math.abs(vs) < .7) { const up = vs < 0 ? step01(-.58, -.22, vs) : 1 - step01(.24, .56, vs), P = PIC.village; if (up > 0) { Q.use('sprite', P, false); Q.rect(Math.round(V.w / 2 - P.w / 2 + (V.w < 240 ? 22 : 34) - vs * this.gap * .5), y0 + 34 - P.h + Math.round((1 - up) * (P.h - 20)), P.w, P.h, 0, 0, P.w, P.h, 1, 1, 1); Q.use('sprite', PIC.far, false); } }
    strip(MID, .30, D.far * .45, 1); Q.flush();
    // ground, with ragged seams where one kind meets the next
    Q.use('sprite', PIC.near, false); const gh = 120, g = this.gap;
    for (let i = 0; i < SOIL.length - 1; i++) {
      const a = SOIL[i][0] * g - cam, b = SOIL[i + 1][0] * g - cam; if (b < -60 || a > V.w + 60) continue; const r = MAP.near[SOIL[i][1]];
      const x0 = Math.max(0, Math.round(a) + 44), x1 = Math.min(V.w, Math.round(b) + 44); if (x1 > x0) Q.rect(x0, y0, x1 - x0, gh, wrap(cam + x0, 512), r[0], x1 - x0, gh, L[0], L[1], L[2], D.near);
      if (a > -60) for (let y = 0; y < gh; y += 3) { const n = Math.sin(y * .31) * 13 + Math.sin(y * .93 + 2) * 9 + Math.sin(y * 2.7) * 6, X = Math.round(a + n), w = Math.round(a) + 44 - X; if (w > 0) Q.rect(X, y0 + y, w, 3, wrap(cam + X, 512), r[0] + y, w, 3, L[0], L[1], L[2], D.near); }
    }
    Q.flush();
    if (!PIC.k || !PIC.l) return;         // things and their glows come in two pictures; draw nothing until both are here
    // everything that stands behind him, farthest first
    let kOn = false; const on = k => { if (k !== kOn) { Q.use('sprite', k ? PIC.k : PIC.l, !k); kOn = k; } };
    if (this.poles.length) {             // wires hang between the poles
      on(true); const c = [.05, .05, .09]; for (let i = 0; i < this.poles.length - 1; i++) for (const [dx, h] of [[-30, 144], [30, 144], [-24, 121], [24, 121]]) {
        const a = Math.round(this.poles[i]) + dx - cam, b = Math.round(this.poles[i + 1]) + dx - cam, x1 = Math.min(V.w, b); let x0 = Math.max(0, a); if (x1 <= x0) continue; const at = x => { const u = (x - a) / (b - a); return Math.round(44 * u * (1 - u)); };
        for (let x = x0 + 1, y = at(x0); x <= x1; x++) { const n = at(x); if (n !== y || x === x1) { this.dot(x0, this.path - 42 - h + y, x - x0, 1, c, .75); x0 = x; y = n; } }
      }
    }
    for (const o of this.list) {
      const x = o.x - cam; if (x < -200 || x > V.w + 200 || o.d < 0) continue; const y = this.path + (o.stop ? clamp((TALL[o.n] || 0) - this.path, 0, 22) : -o.d), z = D.near + o.d * .0009;
      on(true); this.sprite(o.n, x, y, L, z); if (MAP.l[o.n]) { on(false); this.glow(o.n, x, y, D.lamps * (o.n === 'camp' ? .86 + .14 * Math.sin(t * 9) * Math.sin(t * 5.3) : o.n[0] === 'f' ? .72 + .28 * Math.sin(t * 1.5 + o.x) : 1)); }
      if (o.stop) Cast.at(o.stop, x, y, s, t, on);
    }
    Cast.walker(s, t, on);
    on(true); for (const o of this.list) { const x = o.x - cam; if (o.d < 0 && x > -80 && x < V.w + 80) this.sprite(o.n, x, this.path - o.d, L, 0); }
    Cast.weather(s, t, on);
    on(true); const cc = Math.round(s * g * 1.42 - V.w / 2); for (const [p, n] of CLOSE) { const x = Math.round(p * g * 1.42) - cc; if (x > -110 && x < V.w + 110) this.sprite(n, x, this.path + 50, [L[0] * .16, L[1] * .13, L[2] * .2], 0); }
    Q.flush();
  }
};
/* 5. Who you meet: the walker himself, and whoever is waiting at each stop. */
const Letters = { // five by seven, for the drive-in boards
  D: '1111010001100011000110001100011111 0', O: '01110100011000110001100011000101110', M: '10001110111010110101100011000110001', A: '01110100011000111111100011000110001', W: '10001100011000110101101011101110001', N: '10001110011010110011100011000110001', '.': '00000000000000000000000000110001100', '%': '11001110010001000100010001001110011', ' ': '0',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100'
};
const Cast = {
  phase: 0, dir: 1, still: 1, enter: null, hop: 0, hv: 0, last: 0, flakes: [], bugs: [], birds: [], sparks: [], ufo: 1,
  board(str, x, y, c) { x = Math.round(x - str.length * 3); for (const ch of str) { const g = (Letters[ch] || '0').replace(/ /g, '0'); for (let i = 0; i < 35; i++) if (g[i] === '1') World.dot(x + i % 5, y + (i / 5 | 0), 1, 1, c); x += 6; } },
  shadow(x, y, w, f = .34) { for (let i = 0; i < 5; i++) { const k = Math.round(w * [.62, .88, 1, .88, .62][i]); World.dot(x - k / 2, y - 2 + i, k, 1, [0, 0, 0], f); } },
  // something that is not really there: every third line of it is missing
  ghost(name, x, y, a, slip, c) { const r = MAP.k[name]; if (!r || a < .02) return; const X = Math.round(x) - r[4], Y = Math.round(y) - r[5]; for (let i = 0; i < r[3]; i++) Q.rect(X + (slip ? Math.round(Math.sin(i * 1.7 + slip * 40) * slip * 9) : 0), Y + i, r[2], 1, r[0], r[1] + i, r[2], 1, c[0], c[1], c[2], 0, a * (i % 3 === 2 ? .30 : .92)); },
  // whoever belongs to a scene, drawn just after it
  at(id, x, y, s, t, on) {
    const L = Day.now.light, W = World, u = s - where(id), lit = (a, b, c) => [L[0] + a, L[1] + b, L[2] + c];
    if (id === 'vr') {                         // a bison with a headset on, and what he sees in it: the great agate, a sleigh, and Krampus on his own back
      if (Math.abs(u) > .6) this.saw = undefined; else if (this.saw === undefined) this.saw = t;
      const T = still.matches ? 3 : t - (this.saw || t), n = Math.floor(T / 6.4) % 3, q = T % 6.4, a = step01(.7, 1.3, q) * (1 - step01(5.4, 5.8, q)), slip = q < 1.5 ? 1.5 - q : q > 5.3 ? q - 5.3 : 0, by = y - 6, up = h => Math.max(h, by - 62);
      let px = x - 60, py = Math.max(24, by - 134) + Math.sin(t * 1.3) * 3, f = q < .8 || q > 5.7 ? 0 : q > 3.4 && q < 4.2 ? 3 : 1;
      if (n === 1) { const k = clamp((q - .7) / 5); px = x + 74 - k * 178; py = Math.max(52, by - 112 - Math.sin(k * Math.PI) * 26) + Math.sin(t * 3) * 2; f = a < .1 ? 0 : k < .5 ? 3 : 1; }
      if (n === 2) { px = x - 13; py = by - 95; f = a < .1 ? 2 : q > 4.4 ? 2 : 3; }
      on(true); this.shadow(x - 2, by + 1, 112); W.sprite('bl_bison' + f, x, by, lit(.12, .06, .02)); this.ghost(['bl_agate', 'bl_sleigh', 'bl_krampus'][n], px, py, a, slip, n ? [.80, 1.08, 1.30] : [1.12, 1.04, 1.12]);
      on(false); W.glow('bl_bison' + f, x, by, .78 + .22 * Math.sin(t * 2.6)); W.glow('glow', px, py - (n === 2 ? 34 : 0), a * .22, [.25, .8, 1]); if (n === 0) W.glow('bl_agate', px, py, a * (.42 + .20 * Math.sin(t * 5))); on(true);
    }
    if (id === 'fliegenpilz') {                // he eats a mushroom, and another, and by the fifth picture he is Santa Claus. Then it all wears off
      if (Math.abs(u) > .5) this.ate = undefined; else if (this.ate === undefined) this.ate = t;
      const T = t - (this.ate || t), q = still.matches ? 5.4 : T % 13.4, k = q < 1.8 ? 0 : Math.min(4, 1 + Math.floor((q - 1.8) / 1.7)), ago = k ? q - 1.8 - (k - 1) * 1.7 : T > 9 ? q : 9, dx = V.w < 240 ? 78 : 84, hue = p => [0, .33, .67].map(o => .5 + .5 * Math.cos(6.28 * (p + o)));
      on(true); this.shadow(x + dx, y - 12, 62); W.sprite(u > -.12 && u < .45 ? 'fp_deer0' : 'fp_deer1', x + dx, y - 12, lit(.24, .18, .06));       // the reindeer looks up when somebody comes
      if (ago < 1.4) { on(false); const g = (1 - ago / 1.4) ** 2; W.glow('glow', x - 2, y - 58, g * .9, hue(k * .23 + t * .2)); on(true); }
      this.shadow(x, y - 1, 34); W.sprite('fp_man' + k + (ago < .9 && Math.floor(t * 9) % 2 ? 'b' : 'a'), x, y - 1 - (ago < .22 ? Math.round(Math.sin(ago / .22 * Math.PI) * 5) : 0), lit(.52, .30, .06));
      if (ago < 1.1) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 10 + ago * (34 + (i * 13) % 30); W.dot(x + Math.cos(a) * r, y - 56 + Math.sin(a) * r * .8 + ago * ago * 26, i % 3 ? 1 : 2, i % 3 ? 1 : 2, hue(i / 9 + t * .4).map(v => .35 + v), 1 - ago / 1.1); }
    }
    if (id === 'doomscroller') {
      const mx = x + 74; on(true); this.shadow(mx, y - 7, 26); W.sprite(u > -.07 ? 'man1' : 'man0', mx, y - 6, lit(.34, .36, .12));
      const go = step01(.22, .62, u), come = step01(-.38, -.08, u), ux = x + (V.w < 240 ? 44 : 58) + go * 190 + (1 - come) * 130, uy = W.path - Math.min(160, W.path - 46) - go * Math.max(120, W.path - 100) - (1 - come) * 60 + Math.sin(t * 1.3) * 3; W.sprite('ufo', ux, uy, lit(.12, .2, .2)); on(false);
      if (go < .2 && come > .9) W.glow('beam', ux, uy + 2, (.8 + .2 * Math.sin(t * 7)) * (1 - go * 5)); W.glow('ufo', ux, uy, .75 + .25 * Math.sin(t * 5));
    }
    if (id === 'pdoom') {                      // the two screens, and today's numbers over them
      const k = .5 + .5 * Day.now.lamps, f = .96 + .04 * Math.sin(t * 21) * Math.sin(t * 3); on(true); const pc = v => Today.fresh ? ` ${v}%` : ''; this.board('DOOM' + pc(Today.doom), x - 49, y - 164, [.62, .07, .04]); this.board('DAWN' + pc(Today.dawn), x + 50, y - 164, [.45, .27, .02]);
      for (const [n, dx] of [['doom', -94], ['dawn', 5]]) if (PIC[n]) { Q.use('sprite', PIC[n], false); Q.rect(x + dx, y - 148, PIC[n].w, PIC[n].h, 0, 0, PIC[n].w, PIC[n].h, f, f, f); } Q.use('sprite', PIC.k, false); on(false); on(true);
    }
    if (id === 'uh-oh-log') {                      // the dog did something
      const me = W.walker(s), dx = x - 34, d = dx - me, look = Math.abs(d) < 74; on(true); for (const [a, b, w] of [[-27, -1, 15], [-31, 0, 23], [-33, 1, 27], [-31, 2, 25], [-26, 3, 14]]) W.dot(dx + a, y + b, w, 1, [.98 * L[0], .80 * L[1], .22 * L[2]], .92); W.dot(dx - 27, y, 7, 1, [1.1, 1, .6], .9);
      this.shadow(dx + 3, y - 2, 30); const wag = Math.floor(t * 7) % 2, blink = (t % 4.3) < .13; W.sprite(blink ? 'dog2' : look ? (wag ? 'dog1' : 'dog3') : 'dog0', dx, y - 1, L);
    }
    if (id === 'emojitap' && Math.floor(t * 1.6) % 2) { on(false); W.glow('glow2', x - 40, y - 47, .5, [1, .55, .1]); W.glow('glow2', x + 22, y - 47, .5, [1, .55, .1]); }
    if (id === 'camp') {                      // the fire
      on(false); const fx = x + 42, fy = y - 21; W.glow('glow', fx, fy - 18, .30 + .05 * Math.sin(t * 11) * Math.sin(t * 4.1), [1, .5, .18]); W.glow('fire' + (Math.floor(t * 11) % 16), fx, fy, 1);
      if (this.sparks.length < 14 && Math.random() < .10) this.sparks.push({ x: fx + W.cam + (Math.random() - .5) * 16, y: fy - 26, v: 14 + Math.random() * 20, a: 1, p: Math.random() * 9 });
      on(true); for (const q of this.sparks) W.dot(q.x - W.cam, q.y, 1, 1, [1, .62 + .3 * q.a, .2], q.a);
    }
  },
  // the jackalope. The ground he covers sets how fast his legs go; a hard scroll makes him bound.
  walker(s, t, on) {
    if (!PIC.jack) return; const M = MAP.jack, W = World, D = Day.now, dt = Math.min(.1, Math.max(.001, t - (this.pt || t - .016))); this.pt = t;
    if (this.enter === null) this.enter = still.matches || s > .3 ? 0 : -96; else if (this.enter < 0) this.enter = Math.min(0, this.enter + 78 * dt);      // he strolls in
    const x = Math.round(W.walker(s) + this.enter), wx = s * W.gap - V.w / 2 + W.walker(s) + this.enter;
    const v = (wx - (this.wx === undefined ? wx : this.wx)) / dt; this.wx = wx; const sp = Math.abs(v); if (sp > 3) { this.dir = v > 0 ? 1 : -1; this.still = 0; } else this.still += dt;
    this.phase = (this.phase + Math.min(sp / 33, 2.7) * dt * this.dir * this.dir + 1) % 1; if (this.hop > 0 || this.hv > 0) { this.hop += this.hv * dt; this.hv -= 620 * dt; if (this.hop <= 0) { this.hop = 0; this.hv = 0; } }
    const idle = this.still > .14 && !this.hop, bound = sp > 130 ? Math.abs(Math.sin(this.phase * Math.PI * 2)) * Math.min(9, (sp - 130) / 22) : 0, up = Math.round(this.hop + bound), y = W.path + 4, fr = idle ? M[2] : this.hop ? 0 : Math.floor(this.phase * M[2]) % M[2];
    on(true); this.shadow(x + 2, y - 1, 44 - up * .4, .36 * (1 - clamp(up / 60))); Q.flush();
    const L = D.light, camp = where('camp'), fire = s > camp - .6 ? step01(camp - .5, camp, s) * (.9 + .1 * Math.sin(t * 9)) : 0, tv = clamp(1 - Math.abs(s - where('doomscroller') - .02) * 3), dim = 1.06 + D.cold * .45, c = [L[0] * dim + fire * .55 + tv * .05, L[1] * dim + fire * .24 + tv * .22, L[2] * dim + fire * .06 + tv * .10];
    Q.use('walk', PIC.jack, false); const w = M[0], h = M[1], X = this.dir > 0 ? x - M[3] : x + M[3] - w, Y = y - M[4] - up, u = fr * w, cold = D.cold * (1 - fire * .8), br = idle && (t % 2.6) < 1.3 ? 1 : 0, cut = 74;
    const part = (a, b, dy) => { if (this.dir > 0) Q.rect(X, Y + a + dy, w, b - a, u, a, w, b - a, c[0], c[1], c[2], cold); else Q.rect(X, Y + a + dy, w, b - a, u + w, a, -w, b - a, c[0], c[1], c[2], cold); };
    part(cut, h, 0); part(0, cut, br); Q.flush(); this.box = [X, Y, w, h]; Q.use('sprite', PIC.k, false); on(false); on(true);
  },
  jump() { if (!this.hop) this.hv = 165; },
  weather(s, t, on) {
    const W = World, dt = Math.min(.05, t - (this.wt || t)); this.wt = t; const D = Day.now, cam = s * W.gap;
    const snow = during('snow', s, -.60, -.28, .30, .62); on(true);
    if (snow > 0) { const n = Math.round(V.w * V.h / 760); while (this.flakes.length < n) this.flakes.push({ x: Math.random() * V.w, y: Math.random() * W.cap, z: Math.random(), p: Math.random() * 7 }); for (const q of this.flakes) { q.y += (12 + q.z * 26) * dt; const x = ((q.x + Math.sin(t * .8 + q.p) * 5 - t * 7 - cam * (.3 + q.z * .9)) % V.w + V.w) % V.w; if (q.y > W.path + 40) { q.y = -3; q.x = Math.random() * V.w; } const k = q.z > .82 ? 2 : 1; W.dot(x, q.y, k, k, [.86, .92, 1], snow * (.45 + q.z * .5)); } }
    const wood = during('beams', s, -.5, -.2, .3, .6), wi = STOP.findIndex(q => q.beams); if (wood > 0) { on(false); const gx = Math.round(wi * W.gap - cam + V.w / 2 + 20); W.glow('rays', gx, W.path + 6, wood * (.9 + .1 * Math.sin(t * .7))); on(true); for (let i = 0; i < 16; i++) { const a = i * 2.4, x = (i * 53.7 + Math.sin(t * .5 + a) * 14 - cam * .8 + 4000) % (V.w + 20) - 10, y = W.path - 20 - (i * 37) % 90 + Math.sin(t * .9 + a * 2) * 6; W.dot(x, y, 1, 1, [1, .96, .62], wood * (.35 + .45 * Math.sin(t * 1.7 + a))); } }
    const day = during('birds', s, -.8, -.3, .2, .7); if (day > 0) { for (let i = 0; i < 5; i++) { const x = (t * (9 + i) + i * 97 - cam * .16 + 9000) % (V.w + 160) - 80, y = W.back * .34 + i * 7 + Math.sin(t * .8 + i) * 4, f = Math.floor(t * 5 + i * 1.7) % 2, c = [.10, .12, .22]; W.dot(x - 2, y - f, 2, 1, c, day); W.dot(x, y + 1 - f, 1, 1, c, day); W.dot(x + 1, y - f, 2, 1, c, day); } }
    const fall = (t % 11) / .9; if (D.stars > .7 && fall < 1) for (let i = 0; i < 12; i++) W.dot(V.w * .25 + fall * 120 - i * 2, W.back * .16 + fall * 38 - i * .64, 1, 1, [.9, .95, 1], (1 - i / 12) * (1 - fall) * D.stars);
    for (const q of this.sparks) { q.y -= q.v * dt; q.x += Math.sin(t * 3 + q.p) * 6 * dt; q.a -= dt * .55; } this.sparks = this.sparks.filter(q => q.a > 0);
  }
};
/* 6. The page around the scene: words, trail map, today's pDoom reading, and clicks for the site stats. */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
// the reading from the day the page was built stands in until today's arrives, but only for two days: old numbers are never shown as the latest
const Today = { doom: READING.doom, dawn: READING.dawn, fresh: Date.now() - Date.parse(READING.date) < 2 * 864e5 };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const Page = {
  s: 0, at: 0, step: 800, top: 0, stops: [],
  init() {
    this.walk = $('#walk'); this.stage = $('.stage'); this.words = $('.words'); this.stops = $$('.stop'); this.marks = $$('.trail a'); this.trail = $('.trail'); this.poke = $('.poke');
        // each stop's address becomes a point further down the page
    this.stops.forEach((el, i) => { const a = document.createElement('span'); a.className = 'mark'; a.id = el.id; a.style.setProperty('--i', i); el.removeAttribute('id'); this.walk.append(a); el.addEventListener('focusin', () => { if (Math.abs(this.raw() - i) > .45) this.go(i); }); });
    this.poke.addEventListener('click', () => { Cast.jump(); window.njStat && njStat('home/hop', 'Home: made him hop'); });
    addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName)) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, i = this.raw(); if (d && i < STOPS - .4) { e.preventDefault(); this.go(clamp(Math.round(i) + d, 0, STOPS - 1)); } });
    document.addEventListener('click', e => { const a = e.target.closest('a[data-stat]'); if (a && window.njStat) njStat('home/' + a.dataset.stat, 'Home: ' + a.dataset.stat); });
    if (location.hash && document.getElementById(location.hash.slice(1))) requestAnimationFrame(() => document.getElementById(location.hash.slice(1)).scrollIntoView());
    this.reading();
  },
  // in a headset's own browser, or on a computer with one plugged in, the buttons open the games; everywhere else they send them to a Meta Quest. A page that was sent opens at its stop
  goggles() {
    const root = document.documentElement, on = () => root.classList.add('worn'); if (/OculusBrowser|\bQuest\b|Pico|Wolvic/i.test(navigator.userAgent)) on(); else if (navigator.xr && matchMedia('(hover: hover) and (pointer: fine)').matches) navigator.xr.isSessionSupported('immersive-vr').then(v => { if (v) on(); }, () => {});
    if (location.protocol === 'https:' && location.hostname !== 'nomadjackalope.io') $$('a[data-send]').forEach(a => { a.href = 'https://www.oculus.com/open_url/?url=' + encodeURIComponent(location.origin + a.dataset.send); });
    if (!location.hash && /[?&]headset\b/.test(location.search)) requestAnimationFrame(() => { const m = document.getElementById('vr'); if (m) m.scrollIntoView(); });
  },
  go(i) { const m = $$('.mark')[i]; if (m) scrollTo({ top: this.top + i * this.step, behavior: still.matches ? 'auto' : 'smooth' }); },
  raw() { return clamp((scrollY - this.top) / this.step, 0, STOPS - 1); },
  // the walk slows near each stop so there is time to read
  pace(s) { const i = Math.floor(s), u = s - i; return i + u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * .82; },
  follow(dt) {
    const r = this.raw(), want = still.matches ? Math.round(r) : this.pace(r), d = want - this.s; this.s = still.matches || Math.abs(d) < .0006 ? want : this.s + d * (1 - Math.exp(-dt * 11));
    const n = Math.round(r); if (n !== this.at || !this.started) { this.started = 1; this.at = n; this.stops.forEach((el, i) => el.classList.toggle('on', i === n)); this.marks.forEach((el, i) => { el.toggleAttribute('data-on', i === n); if (i === n) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current'); el.toggleAttribute('data-past', i < n); }); }
    const at = (r / (STOPS - 1)).toFixed(4); if (at !== this.was) this.trail.style.setProperty('--at', this.was = at);
    if (Cast.box) { const b = Cast.box, k = this.scale, m = `translate(${b[0] * k}px,${b[1] * k}px)`; if (m !== this.spot) { this.poke.style.transform = this.spot = m; this.poke.style.width = b[2] * k + 'px'; this.poke.style.height = b[3] * k + 'px'; } }
  },
  say() { $$('[data-latest]').forEach(e => { e.hidden = !Today.fresh; }); $$('[data-doom]').forEach(e => { e.textContent = Today.doom + '%'; }); $$('[data-dawn]').forEach(e => { e.textContent = Today.dawn + '%'; }); },
  async reading() {                    // pDoom publishes a small file every morning
    try {
      const d = await (await fetch('https://ddewaide.github.io/pdoom-data/api/today.json')).json(), f = v => (Math.round(v * 10) / 10).toFixed(1); if (!d.doom || !d.dawn || !/^\d{4}-\d\d-\d\d$/.test(d.date) || !isFinite(d.doom.percentage) || !isFinite(d.dawn.percentage)) return;
      Today.doom = f(d.doom.percentage); Today.dawn = f(d.dawn.percentage); Today.fresh = true; this.say(); if (d.date === READING.date) return;
      for (const n of ['doom', 'dawn']) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = `https://ddewaide.github.io/pdoom-data/cards/${n}-card-${d.date}.png`; await im.decode(); const c = this.crop(im); Pics[n] = [c, false]; texture(c, false, n); }
    } catch (e) { /* offline or blocked */ }
  },
  crop(im) { const c = document.createElement('canvas'), k = im.width / 1024; c.width = 90; c.height = 74; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 4 * k, 76 * k, 1016 * k, 866 * k, 0, 0, 90, 74); return c; }
};
/* 7. Start-up, sizing and the loop. */
const canvas = $('#scene'); let last = 0, clock = 0, shown = true, quiet = 0, lastS = -1, dirty = true;
function size() {
  const st = Page.stage, W = st.clientWidth, H = st.clientHeight, d = devicePixelRatio || 1, wide = W > H * 1.05;
  // art pixels are a whole number of screen pixels, so they stay square and even
  const P = Math.max(1, Math.round((wide ? H / 300 : W / (W < 500 ? 200 : 270)) * d)), k = Page.scale = Math.max(P / d, wide && H < 480 ? 1.5 : 1), w = Math.ceil(W / k), h = Math.ceil(H / k);
  Page.step = (Page.walk.offsetHeight - H) / (STOPS - 1); Page.top = Page.walk.offsetTop;
  const cap = (Page.words.getBoundingClientRect().top - st.getBoundingClientRect().top) / k; World.layout(w, h, Math.round(cap));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; if (gl) Q.size(w, h); } canvas.style.width = w * k + 'px'; canvas.style.height = h * k + 'px'; dirty = true;
}
function paint(t) {
  Day.at(Page.s); gl.bindFramebuffer(gl.FRAMEBUFFER, Q.fb); gl.viewport(0, 0, V.w, V.h); World.draw(Page.s, t); Q.flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, V.w, V.h);
  Q.whole('post', u => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Q.ft); gl.uniform1i(u.t, 0); gl.uniform2f(u.V, V.w, V.h); gl.uniform2f(u.F, World.path + 7, World.cap + 6); gl.uniform3fv(u.ink, hex('#060619')); gl.uniform1f(u.lv, 22); });
}
function loop(ms) {
  requestAnimationFrame(loop); if (!shown || document.hidden) { last = ms; return; }
  const dt = Math.min(.1, (ms - last) / 1000); if (Page.s === lastS && !Cast.hop) { quiet += dt; if (quiet > .6 && ms - last < 30) return; } else quiet = 0;
  last = ms; lastS = Page.s; Page.follow(dt); if (still.matches) { if (Page.s === lastS && !dirty && !Cast.hop) return; } else clock += dt; dirty = false; paint(still.matches ? 2.1 : clock);
}
const picture = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('Could not load ' + src)); im.src = ART + src; });
function wake() { // also runs again if the phone takes the graphics chip away and gives it back
  gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return false; for (const k in PIC) delete PIC[k]; Q.init(); return true;
}
const Pics = {};                       // what has loaded, kept in case it must be sent to the graphics chip again
async function start() {
  Page.goggles();                      // the headset's buttons work without graphics too
  if (!window.WebGLRenderingContext || !wake()) { document.documentElement.classList.remove('walking'); return; }     // no graphics: the stops become a plain list
  Page.init(); size(); Page.s = still.matches ? Math.round(Page.raw()) : Page.pace(Page.raw()); Page.say();
  new ResizeObserver(size).observe(Page.stage); new ResizeObserver(size).observe(Page.words); if (document.fonts) document.fonts.ready.then(size); new IntersectionObserver(e => { shown = e[e.length - 1].isIntersecting; }).observe(Page.stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); shown = false; });
  canvas.addEventListener('webglcontextrestored', () => { wake(); Q.size(V.w, V.h); for (const n in Pics) texture(Pics[n][0], Pics[n][1], n); shown = dirty = true; });
  const load = (n, rep) => picture(n + '.webp').then(im => { if ((n === 'doom' || n === 'dawn') && Pics[n]) return; Pics[n] = [im, rep]; texture(im, rep, n); dirty = true; });
  requestAnimationFrame(t => { last = t; loop(t); canvas.classList.add('up'); });
  await Promise.all([load('jack'), load('far', true), load('near', true), load('k'), load('l')]); ['village', 'doom', 'dawn'].forEach(n => load(n));
}
start().catch(e => { console.error(e); if (!PIC.jack) document.documentElement.classList.remove('walking'); });
})();
