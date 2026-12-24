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
    if (!this.n) return; if (!this.pic) { this.n = 0; return; }   // its picture is still on the way: leave it out this time
    const P = this.P[this.prog], u = P.u; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.a.subarray(0, this.n * 54), gl.STREAM_DRAW);
    for (const [i, s, o] of [[0, 4, 0], [1, 4, 16], [2, 1, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 36, o); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.pic.t); gl.uniform1i(u.t, 0); gl.uniform2f(u.V, V.w, V.h); gl.uniform2f(u.S, this.pic.w, this.pic.h);
    if (this.prog === 'sprite') gl.uniform3fv(u.z, Day.now.haze); if (this.set) this.set(u);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, this.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, this.n * 6); this.n = 0;
  },
  whole(prog, set) { this.flush(); const P = this.P[prog]; gl.useProgram(P.p); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, this.full); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); set(P.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
};
