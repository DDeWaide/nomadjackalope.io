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
