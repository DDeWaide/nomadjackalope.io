// ---------------------------------------------------------------------------
// The tube. The game is drawn on a plain 480x320 canvas; this copies it to the
// visible one through a small WebGL shader: crisp upscaling, bloom, scanlines,
// a slight bulge, vignette, colour bleed at the edges and glitch tears. Without
// WebGL (or with ?plain) the picture is simply copied.
// ---------------------------------------------------------------------------
const POST_VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const POST_BRIGHT = 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 px;void main(){vec3 c=vec3(0.);' +
  'for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*px;vec3 q=texture2D(s,v+o).rgb;float m=max(q.r,max(q.g,q.b));c+=q*smoothstep(.5,1.,m);}' +
  'gl_FragColor=vec4(c*.25,1.);}';
const POST_BLUR = 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,v).rgb*.227;' +
  'c+=(texture2D(s,v+d*1.38).rgb+texture2D(s,v-d*1.38).rgb)*.316;c+=(texture2D(s,v+d*3.23).rgb+texture2D(s,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}';
const POST_FS = 'precision highp float;varying vec2 v;uniform sampler2D s,b,b2;uniform vec2 res,outp;' +
  'uniform float t,glitch,bloom,vig,scan,curve,grain,warp,sat;uniform vec3 tint;' +
  'float h(float n){return fract(sin(n*12.9898)*43758.5453);}' +
  'vec3 tex(vec2 u){vec2 p=u*res,f=fract(p),k=max(floor(outp/res),vec2(1.)),r=.5-.5/k,c=f-.5;vec2 q=(c-clamp(c,-r,r))*k+.5;return texture2D(s,(floor(p)+q)/res).rgb;}' +
  'void main(){vec2 u=v*2.-1.;u*=1.+curve*vec2(u.y*u.y,u.x*u.x);u=u*.5+.5;' +
  'if(warp>0.){u.x+=sin(u.y*9.+t*5.)*.006*warp;u.y+=cos(u.x*7.+t*4.)*.005*warp;}' +
  'float gy=floor(u.y*38.),gt=floor(t*18.);float tear=step(1.-glitch*.55,h(gy*1.7+gt*3.1))*(h(gy+gt*7.)-.5)*.16*glitch;u.x+=tear;' +
  'vec2 e=(u-.5);float r2=dot(e,e);float sp=(.0003+r2*.0026)*(1.+warp*3.)+glitch*.009;' +
  'vec3 c;c.r=tex(u+vec2(sp,0.)).r;c.g=tex(u).g;c.b=tex(u-vec2(sp,0.)).b;' +
  'vec3 g=texture2D(b,u).rgb*.75+texture2D(b2,u).rgb*.85;c+=g*bloom;' +
  'float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat)*tint;' +
  'float fine=smoothstep(1.7,2.7,outp.y/res.y);c*=1.-scan*fine*(.5+.5*cos(6.28318*(u.y*res.y)));c*=1.+scan*fine*.45;' +
  'c*=1.-vig*smoothstep(.12,.62,r2*1.25);c+=(h(u.x*913.+u.y*3571.+gt)-.5)*grain;' +
  'vec2 q=smoothstep(vec2(0.),vec2(.004),u)*smoothstep(vec2(0.),vec2(.004),1.-u);c*=q.x*q.y;gl_FragColor=vec4(c,1.);}';

const POST_BASE = { bloom: 0.3, vignette: 0.4, scan: 0.12, curve: 0.012, grain: 0.022, warp: 0, sat: 1.04, tint: [1, 1, 1] };
const Post = {
  gl: null, plain: null, P: {}, cur: Object.assign({}, POST_BASE), want: Object.assign({}, POST_BASE), g: 0, gT: 0, gD: 1, w: 0, h: 0, cap: 3, slow: 0,
  init(canvas) {
    Post.canvas = canvas;
    const opt = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    let gl = null;
    const off = /[?&]plain\b/.test(location.search) || window.__DS_PLAIN;
    if (!off) { try { gl = canvas.getContext('webgl', opt) || canvas.getContext('experimental-webgl', opt); } catch (err) { gl = null; } }
    if (gl) { try { Post.setup(gl); Post.gl = gl; } catch (err) { Post.gl = null; } }
    if (!Post.gl) {
      if (gl) {                                                  // this canvas is spent on a broken context: swap in a clean one
        const c = canvas.cloneNode(false);
        canvas.replaceWith(c); Post.canvas = canvas = c;
      }
      canvas.width = W; canvas.height = H; Post.plain = canvas.getContext('2d');
    } else {
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); Post.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { try { Post.setup(Post.gl); Post.lost = false; Post.w = 0; } catch (err) { /* stays black until reload */ } });
      Post.fit();
      window.addEventListener('resize', () => { Post.w = 0; });
    }
    return Post.canvas;
  },
  setup(gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (fs, names) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, POST_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); });
      return { p: p, u: u };
    };
    Post.P.bright = prog(POST_BRIGHT, ['s', 'px']);
    Post.P.blur = prog(POST_BLUR, ['s', 'd']);
    Post.P.out = prog(POST_FS, ['s', 'b', 'b2', 'res', 'outp', 't', 'glitch', 'bloom', 'vig', 'scan', 'curve', 'grain', 'warp', 'sat', 'tint']);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (w, h, lin) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return t;
    };
    const fbo = (w, h) => { const t = tex(w, h, true), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; };
    Post.src = tex(W, H, true);
    Post.A = fbo(W / 2, H / 2); Post.B = fbo(W / 2, H / 2); Post.C = fbo(W / 8, H / 8); Post.D = fbo(W / 8, H / 8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  },
  fit() {
    const c = Post.canvas, r = c.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1);
    const k = clamp((r.width * d) / W, 1, Post.cap), w = Math.round(W * k), h = Math.round(H * k);
    if (w !== c.width || h !== c.height) { c.width = w; c.height = h; }
    Post.w = w; Post.h = h;
  },
  glitch(a, sec) { if (REDUCED) return; if (a >= Post.g * (Post.gT / Post.gD || 0)) { Post.g = a; Post.gT = Post.gD = sec || 0.2; } },
  set(o) { Post.want = Object.assign({}, POST_BASE, o || {}); },
  step(dt) {
    if (Post.gT > 0) Post.gT = Math.max(0, Post.gT - dt);
    const k = Math.min(1, dt * 6), a = Post.cur, b = Post.want;
    ['bloom', 'vignette', 'scan', 'curve', 'grain', 'warp', 'sat'].forEach((n) => { a[n] += (b[n] - a[n]) * k; });
    a.tint = [0, 1, 2].map((i) => a.tint[i] + (b.tint[i] - a.tint[i]) * k);
  },
  present(buf) {
    if (Post.plain) { Post.plain.imageSmoothingEnabled = false; Post.plain.drawImage(buf, 0, 0); return; }
    const gl = Post.gl;
    if (!gl || Post.lost) return;
    if (!Post.w) Post.fit();
    const c = Post.cur, P = Post.P;
    const pass = (pr, dst, tx) => {
      gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : Post.w, dst ? dst.h : Post.h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(pr.u.s, 0);
    };
    const go = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Post.src);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    if (c.bloom > 0.02) {
      pass(P.bright, Post.A, Post.src); gl.uniform2f(P.bright.u.px, 1 / W, 1 / H); go();
      pass(P.blur, Post.B, Post.A.t); gl.uniform2f(P.blur.u.d, 2 / W, 0); go();
      pass(P.blur, Post.A, Post.B.t); gl.uniform2f(P.blur.u.d, 0, 2 / H); go();
      pass(P.blur, Post.C, Post.A.t); gl.uniform2f(P.blur.u.d, 5 / W, 0); go();
      pass(P.blur, Post.D, Post.C.t); gl.uniform2f(P.blur.u.d, 0, 8 / H); go();
      pass(P.blur, Post.C, Post.D.t); gl.uniform2f(P.blur.u.d, 8 / W, 0); go();
    }
    const U = P.out.u;
    pass(P.out, null, Post.src);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, Post.A.t); gl.uniform1i(U.b, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, Post.C.t); gl.uniform1i(U.b2, 2);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.outp, Post.w, Post.h); gl.uniform1f(U.t, G.t % 600);
    gl.uniform1f(U.glitch, Post.gT > 0 ? Post.g * (Post.gT / Post.gD) : 0); gl.uniform1f(U.bloom, c.bloom); gl.uniform1f(U.vig, c.vignette);
    gl.uniform1f(U.scan, c.scan); gl.uniform1f(U.curve, c.curve); gl.uniform1f(U.grain, REDUCED ? 0 : c.grain); gl.uniform1f(U.warp, REDUCED ? 0 : c.warp);
    gl.uniform1f(U.sat, c.sat); gl.uniform3f(U.tint, c.tint[0], c.tint[1], c.tint[2]);
    go();
  },
  // Slow phones: give up output resolution first, then bloom.
  pace(ms) {
    Post.slow = ms > 26 ? Post.slow + 1 : Math.max(0, Post.slow - 0.5);
    if (Post.slow > 70 && Post.gl) { Post.slow = 0; if (Post.cap > 1.2) { Post.cap = Math.max(1, Post.cap - 0.5); Post.w = 0; } else POST_BASE.bloom = Post.want.bloom = 0; }
  },
};
