/* ---------- The wrapper: lets an untouched flat game live inside the VR page ----------
   Each game's sources run inside one function (see build.py). The names they expect from a browser page are handed in
   as arguments from here: their own hidden page, their own storage keys, their own copy of THREE that shares one renderer. */
const VR = window.VR = { stamp: '%STAMP%', look: {}, tier: null, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, renderer: null, games: {}, q: new URLSearchParams(location.search) };
const VR_GAMES = window.VR_GAMES = {};

VR.env = (id, base, shell) => {
  const el = document.createElement('div'); el.id = 'shell-' + id; el.style.display = 'none'; document.body.appendChild(el);
  const root = el.attachShadow({ mode: 'open' }); root.innerHTML = '<style>' + shell.css + '</style><div id="vrbody">' + shell.html + '</div>'; const body = root.getElementById('vrbody');
  const bus = {}, on = (t, f) => { (bus[t] = bus[t] || []).push(f); }, off = (t, f) => { bus[t] = (bus[t] || []).filter(g => g !== f); };
  const rel = u => typeof u !== 'string' || /^([a-z]+:|\/)/i.test(u) ? u : base + u;
  const doc = new Proxy({}, { get(_, k) {
    switch (k) {
      case 'getElementById': return i => root.getElementById(i);
      case 'querySelector': return q => root.querySelector(q);
      case 'querySelectorAll': return q => root.querySelectorAll(q);
      case 'body': case 'documentElement': return body;
      case 'hidden': return false;
      case 'visibilityState': return 'visible';
      case 'activeElement': return root.activeElement || body;
      case 'addEventListener': return on;
      case 'removeEventListener': return off;
      default: { const v = document[k]; return typeof v === 'function' ? v.bind(document) : v; }
    }
  }, set() { return true; } });
  const store = { getItem: k => localStorage.getItem('vr:' + k), setItem: (k, v) => { if (!VR.noSave) localStorage.setItem('vr:' + k, v); }, removeItem: k => { if (!VR.noSave) localStorage.removeItem('vr:' + k); } };
  const loc = new Proxy({}, { get: (_, k) => k === 'href' ? location.href : k === 'search' ? '' : k === 'hash' ? '' : typeof location[k] === 'function' ? () => 0 : location[k], set(_, k) { if (k === 'href') VR.leave && VR.leave(id); return true; } });
  /* one shared renderer. The games size it and pick its colour space at boot; in the headset neither is theirs to set */
  const T = Object.assign({}, THREE);
  T.WebGLRenderer = function () { return VR.rendererFor(id); };
  /* on a headset of its own a picture is unpacked beside the page, not in the middle of it at the moment when it goes to the chip */
  T.TextureLoader = class extends THREE.TextureLoader { load(u, a, b, c) { if (!(VR.tier && VR.tier.id !== 'high') || !window.createImageBitmap) return super.load(rel(u), a, b, c); const t = new THREE.Texture(); t.flipY = false; fetch(rel(u)).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); }).then(f => createImageBitmap(f, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(im => { t.image = im; t.needsUpdate = true; a && a(t); }).catch(e => { console.error('picture', e); c && c(e); }); return t; } };
  const own = { FPTEST: 1, KNTEST: 1, VRHOST: 1, THREE: T, claude: undefined, FP_HOME: undefined, njStat: undefined, localStorage: store, document: doc, location: loc };
  const win = new Proxy(own, { get(o, k) { if (k in o) return o[k]; const v = window[k]; return typeof v === 'function' && !/^[A-Z]/.test(String(k)) ? v.bind(window) : v; }, has: (o, k) => k in o || k in window, set(o, k, v) { o[k] = v; return true; } });
  const mm = q => ({ matches: /coarse/.test(q) ? !!(VR.tier && VR.tier.phone) : /reduced-motion/.test(q) ? VR.calm : false, addEventListener() { }, addListener() { } });
  const Img = function (w, h) { const im = new window.Image(w, h), d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(im, 'src', { get() { return d.get.call(im); }, set(v) { d.set.call(im, rel(v)); }, configurable: true }); return im; };
  const Aud = function (u) { return u === undefined ? new window.Audio() : new window.Audio(rel(u)); };
  /* the flat camera frames what the chest's window frames: 1.30 m wide, 1.00 m deep, seen from 0.70 rad */
  const size = VR.flatSize || [1616, 800];
  return { id, root, body, bus, emit(t, e = {}) { for (const f of bus[t] || []) f(e); }, T,
    args: { window: win, document: doc, location: loc, localStorage: store, addEventListener: on, removeEventListener: off, requestAnimationFrame: f => setTimeout(() => f(performance.now()), 0), cancelAnimationFrame: clearTimeout, innerWidth: size[0], innerHeight: size[1], devicePixelRatio: 1, matchMedia: mm, fetch: (u, o) => fetch(rel(u), o), Image: Img, Audio: Aud, self: win, THREE: T } };
};

/* runs a game's function with its stand-ins. Returns the adapter */
VR.make = id => { const g = VR_GAMES[id], env = VR.env(id, g.base, g.shell); const a = g.run(VR, env, ...g.names.map(n => env.args[n])); a.env = env; return VR.games[id] = a; };
