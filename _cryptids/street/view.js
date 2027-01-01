import * as THREE from 'three';
import { allPieces, rng, area, tris, lightTris, frame, at, rect } from './kit.js';
import { cards, EYE, ground } from './street.js';

const R = rng(5), C = h => new THREE.Color(h);
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = (c, rep, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

/* ---- surfaces drawn by script ---- */
function plaster(seed, strength, courses) {
  const r = rng(seed);
  return canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, q = 20 + r() * 120, v = r() < 0.5 ? 0 : 255, a = strength * r();
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const G = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); G.addColorStop(0, `rgba(${v},${v},${v},${a})`); G.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = G; g.fillRect(x + dx - q, y + dy - q, 2 * q, 2 * q); } }
    for (let i = 0; i < 26000; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.05 * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    if (courses) { const rows = 40; for (let j = 0; j < rows; j++) { g.fillStyle = 'rgba(70,60,55,.16)'; g.fillRect(0, j * h / rows, w, 2.4);
      for (let i = 0; i < 12; i++) { g.fillRect((i + (j % 2) / 2) * w / 12, j * h / rows, 2.4, h / rows); if (r() < 0.35) { g.fillStyle = `rgba(${r() < 0.5 ? '60,45,40' : '255,250,240'},${0.10 * r()})`; g.fillRect((i + (j % 2) / 2) * w / 12, j * h / rows, w / 12, h / rows); g.fillStyle = 'rgba(70,60,55,.16)'; } } } }
  });
}
function cobbles(seed, rowH, wMin, wMax, pal, gap) {
  const r = rng(seed), px = 1024;
  const bump = document.createElement('canvas'); bump.width = bump.height = px; const b = bump.getContext('2d'); b.fillStyle = '#000'; b.fillRect(0, 0, px, px);
  const col = canvas(px, px, (g, w, h) => {
    g.fillStyle = gap; g.fillRect(0, 0, w, h);
    const rows = Math.round(h / rowH);
    for (let j = 0; j < rows; j++) { const y = j * h / rows, H = h / rows; let x = -r() * wMax; const x0 = x;
      while (x < w + x0 - 0.5) { let W = wMin + r() * (wMax - wMin); if (x + W > w + x0 - wMin * 0.6) W = w + x0 - x; 
        const p = pal[Math.floor(r() * pal.length)], v = 0.86 + r() * 0.26, f = p.map(k => Math.min(255, k * v) | 0), m = 1.6 + r() * 1.6, yy = y + m * 0.6 + (r() - 0.5) * 2;
        for (const dx of [0, w]) { g.fillStyle = `rgb(${f})`; g.beginPath(); g.roundRect(x + dx + m, yy, W - 2 * m, H - 1.7 * m, Math.min(W, H) * 0.26); g.fill();
          g.fillStyle = `rgba(255,255,255,${0.10 * r()})`; g.beginPath(); g.roundRect(x + dx + m + 2, yy + 1, (W - 2 * m) * 0.8, (H - 1.7 * m) * 0.45, Math.min(W, H) * 0.2); g.fill();
          const G = b.createRadialGradient(x + dx + W / 2, yy + H / 2, 1, x + dx + W / 2, yy + H / 2, Math.max(W, H) * 0.62); G.addColorStop(0, '#fff'); G.addColorStop(0.7, '#bbb'); G.addColorStop(1, '#333'); b.fillStyle = G; b.beginPath(); b.roundRect(x + dx + m, yy, W - 2 * m, H - 1.7 * m, Math.min(W, H) * 0.26); b.fill(); }
        x += W; } }
  });
  return { col, bump };
}

/* ---- prisms into one buffer per material ---- */
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; }
  tri(a, b, c, n, col, ua, ub, uc) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(...n); this.c.push(col.r, col.g, col.b); } this.uv.push(...ua, ...ub, ...uc); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g; }
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function put(bag, p, pose) {
  let poly = p.poly; if (area(poly) < 0) poly = poly.slice().reverse();
  let { u, v, n, c } = p;
  if (pose) { const q = new THREE.Quaternion(pose[3], pose[4], pose[5], pose[6]), T = a => new THREE.Vector3(...a).applyQuaternion(q).toArray(); c = pose.slice(0, 3); u = T(u); v = T(v); n = T(n); }
  const cu = dot(p.c, p.u), cv = dot(p.c, p.v), main = C(p.color), inner = C(p.inner || p.color), S = p.kind === 'roof' ? 0.16 : 0.24;
  const P = (q, s) => [0, 1, 2].map(i => c[i] + u[i] * q[0] + v[i] * q[1] + n[i] * p.t / 2 * s), U = q => [(q[0] + cu) * S, (q[1] + cv) * S];
  for (let i = 1; i + 1 < poly.length; i++) {
    bag.tri(P(poly[0], 1), P(poly[i], 1), P(poly[i + 1], 1), n, main, U(poly[0]), U(poly[i]), U(poly[i + 1]));
    bag.tri(P(poly[0], -1), P(poly[i + 1], -1), P(poly[i], -1), n.map(k => -k), p.inner && p.kind === 'wall' ? C('#d9d2c4') : inner, U(poly[0]), U(poly[i + 1]), U(poly[i]));
  }
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, N = [0, 1, 2].map(k => u[k] * nx + v[k] * ny);
    const e = p.rim && p.rim[i] && area(p.poly) > 0 ? main : inner; bag.tri(P(a, 1), P(a, -1), P(b, -1), N, e, U(a), U(a), U(b)); bag.tri(P(a, 1), P(b, -1), P(b, 1), N, e, U(a), U(b), U(b));
  }
}
const GROUP = { wall: 'wall', plinth: 'wall', band: 'wall', chimney: 'brick', liner: 'wall', roof: 'roof', seam: 'roof', gutter: 'roof', glass: 'glass', trim: 'paint', sash: 'paint', sill: 'paint', door: 'paint', spout: 'paint', pipe: 'paint' };

function leaves(n, box, size, cols, seed, shape) {
  const r = rng(seed), g = new THREE.PlaneGeometry(1, 1), pos = g.attributes.position; pos.setZ(0, 0.18); pos.setZ(3, 0.18); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 }), n), o = new THREE.Object3D(), c = new THREE.Color();
  const K = 5 + Math.round(Math.cbrt(n)), hub = Array.from({ length: K }, () => { let a; do { a = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; } while (Math.hypot(...a) > 0.86); return [...a, 0.2 + 0.28 * r()]; });
  if (!shape) shape = (x, y, z, r) => { const t = hub[Math.floor(r() * K)]; return hub.some(h => Math.hypot(x - h[0], y - h[1], z - h[2]) < h[3]) && Math.hypot(x, y, z) < 1.12; };
  for (let i = 0; i < n; i++) { let x, y, z, k = 0; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; k++; } while (k < 160 && !(shape ? shape(x, y, z, r) : (x * x + y * y + z * z < 1 && x * x + y * y + z * z > 0.25 * r())));
    o.position.set(box[0] + x * box[3], box[1] + y * box[4], box[2] + z * box[5]); o.rotation.set(r() * 6, r() * 6, r() * 6); const s = size * (0.55 + r() * 0.8); o.scale.set(s, s, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.72 + 0.4 * r() * (0.7 + 0.5 * (y + 1) / 2)); m.setColorAt(i, c); }
  m.castShadow = m.receiveShadow = true; return m;
}
function person(o) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const limb = (a, b, r0, r1, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 9, 1), M(c)); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; g.add(m); for (const [p, q] of [[a, r0], [b, r1]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(q, 9, 7), M(c)); s.position.set(...p); s.castShadow = true; g.add(s); } };
  const k = o.stride, lean = o.lean || 0, H = 0.92;
  limb([0.09, H, 0], [0.09, 0.5, k * 0.34], 0.085, 0.065, o.legs); limb([0.09, 0.5, k * 0.34], [0.09, 0.08, k * 0.42 - 0.18 * k], 0.06, 0.045, o.legs); limb([0.09, 0.05, k * 0.24], [0.09, 0.05, k * 0.24 + 0.14], 0.045, 0.04, '#2a2624');
  limb([-0.09, H, 0], [-0.09, 0.52, -k * 0.2], 0.085, 0.065, o.legs); limb([-0.09, 0.52, -k * 0.2], [-0.09, 0.2 * k + 0.08, -k * 0.62], 0.06, 0.045, o.legs); limb([-0.09, 0.2 * k + 0.05, -k * 0.64], [-0.09, 0.2 * k + 0.02, -k * 0.64 + 0.12], 0.045, 0.04, '#2a2624');
  limb([0, H, 0], [0, 1.4, lean], 0.13, 0.155, o.top); limb([0.2, 1.4, lean], [0.24, 1.14, lean - k * 0.3], 0.055, 0.048, o.top); limb([0.24, 1.14, lean - k * 0.3], [0.2, 1.14 - 0.24 * (1 - k * 0.7), lean - k * 0.12 + 0.12], 0.042, 0.036, o.skin);
  limb([-0.2, 1.4, lean], [-0.24, 1.14, lean + k * 0.26], 0.055, 0.048, o.top); limb([-0.24, 1.14, lean + k * 0.26], [-0.18, 1.14 + 0.24 * k - 0.24 * (1 - k), lean + k * 0.4], 0.042, 0.036, o.skin);
  limb([0, 1.44, lean], [0, 1.54, lean * 1.05], 0.05, 0.05, o.skin); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 11), M(o.skin)); hd.scale.y = 1.2; hd.position.set(0, 1.65, lean * 1.15 + 0.02); hd.castShadow = true; g.add(hd);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10, 0, 6.3, 0, 1.75), M(o.hair)); hr.scale.y = 1.16; hr.position.set(0, 1.665, lean * 1.15 - 0.012); hr.rotation.x = -0.35; g.add(hr);
  g.position.set(o.x, ground(o.z), o.z); g.rotation.y = o.turn; return g;
}
function car(o) {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.3, metalness: 0.2 }), dark = new THREE.MeshStandardMaterial({ color: '#12161a', roughness: 0.15 }), tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 });
  const ex = (pts, w, mat, y = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); const m = new THREE.Mesh(e, mat); m.position.set(0, y, -w / 2); m.castShadow = true; g.add(m); return m; };
  ex([[-1.95, 0.32], [1.95, 0.32], [2.0, 0.62], [1.85, 0.8], [0.95, 0.92], [-1.8, 0.98], [-2.0, 0.7]], 1.6, paint); ex([[-1.75, 0.95], [0.95, 0.92], [0.3, 1.4], [-1.25, 1.43]], 1.34, dark); ex([[-1.3, 1.4], [0.32, 1.38], [0.2, 1.46], [-1.15, 1.48]], 1.3, paint);
  for (const x of [-1.25, 1.25]) for (const z of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 18), tire); w.rotation.x = Math.PI / 2; w.position.set(x, 0.31, z); w.castShadow = true; g.add(w); }
  for (const z of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: '#7a1010', emissive: o.on ? '#ff2a10' : '#300', emissiveIntensity: o.on ? 3 : 0.4 })); l.position.set(-2.03, 0.78, z); g.add(l); }
  g.position.set(o.x, ground(o.z), o.z); g.rotation.set(0, o.turn, o.tilt || 0); return g;
}

/* ---- the first cryptid ---- */
function mothman(k) {
  const g = new THREE.Group(), r = rng(31), skin = new THREE.MeshStandardMaterial({ color: '#2a262c', roughness: 0.95, side: THREE.DoubleSide }), fur = new THREE.MeshStandardMaterial({ color: '#3a343c', roughness: 1 });
  const ball = (x, y, z, a, b, c, m = fur) => { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), m); s.position.set(x, y, z); s.scale.set(a, b, c); s.castShadow = true; g.add(s); return s; };
  ball(0, 0.25, 0, 0.36, 0.52, 0.3); ball(0, 0.62, 0.04, 0.34, 0.34, 0.29); ball(0, 0.93, 0.08, 0.25, 0.24, 0.22); ball(0, -0.2, -0.05, 0.26, 0.36, 0.24);
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.26, 4), fur, 900), o = new THREE.Object3D();
  for (let i = 0; i < 900; i++) { const t = r(), a = r() * 6.283, y = -0.5 + t * 1.32, w = y > 0.35 ? 0.35 : 0.36 - 0.25 * Math.max(0, -y); o.position.set(Math.cos(a) * w, y, Math.sin(a) * w * 0.84 + 0.03); o.rotation.set(0, 0, 0); o.lookAt(o.position.clone().multiplyScalar(1.6).setY(o.position.y - 1.1)); o.rotateX(Math.PI / 2); const s = 0.7 + r() * 0.8; o.scale.set(s, s, s); o.updateMatrix(); tuft.setMatrixAt(i, o.matrix); } g.add(tuft);
  for (const s of [-1, 1]) { const leg = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 9), skin); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; g.add(m); };
    leg([s * 0.15, -0.4, -0.05], [s * 0.24, -0.85, 0.2], 0.12, 0.07); leg([s * 0.24, -0.85, 0.2], [s * 0.22, -1.3, -0.12], 0.07, 0.045); for (const q of [-0.6, 0, 0.6]) leg([s * 0.22, -1.3, -0.12], [s * 0.22 + 0.14 * Math.sin(q), -1.47, 0.1 * Math.cos(q)], 0.03, 0.004);
    /* feathered feelers */
    const c = new THREE.CatmullRomCurve3([[s * 0.09, 1.1, 0.16], [s * 0.2, 1.36, 0.24], [s * 0.42, 1.5, 0.22]].map(p => new THREE.Vector3(...p))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.014, 5), skin)); for (let i = 3; i < 15; i++) { const p = c.getPoint(i / 15), m = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.17, 4), skin); m.position.copy(p).add(new THREE.Vector3(0, -0.06, 0)); m.rotation.z = Math.PI; g.add(m); }
    /* wing: a grid between a leading and a trailing edge, two lobes */
    const NA = 60, NB = 22, pos = [], col = [], idx = [], base = C('#352e33'), light = C('#7a6558'), dark = C('#0f0d11');
    const lead = t => [0.18 + 3.3 * Math.pow(t, 0.92), 0.62 + 1.42 * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.62) - 0.95 * t * t * t], trail = t => { const lobe = t < 0.52 ? -1.15 * Math.sin(t / 0.52 * Math.PI) - 0.42 * (1 - t / 0.52) : -0.42 * Math.sin((t - 0.52) / 0.48 * Math.PI); return [0.14 + 3.16 * Math.pow(t, 0.97), -0.12 + lobe + 1.02 * t * t + 0.05 * Math.sin(t * 58)]; };
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NB; j++) { const t = i / NA, w = j / NB, a = lead(t), b = trail(t), x = a[0] + (b[0] - a[0]) * w, y = a[1] + (b[1] - a[1]) * w, z = -0.12 - 0.5 * Math.pow(t, 1.5) + 0.24 * Math.sin(w * Math.PI) * t + 0.5 * k * t * t; pos.push(s * x, y, z);
      const vein = Math.pow(Math.abs(Math.sin(t * 23 + w * 2.2)), 18), eye = Math.exp(-Math.pow((t - 0.56) / 0.07, 2) - Math.pow((w - 0.42) / 0.16, 2)), band = Math.exp(-Math.pow((w - 0.82) / 0.06, 2)); const q = base.clone().lerp(light, Math.min(1, 0.55 * vein + 0.6 * band + 0.35 * r() * w)).lerp(dark, eye); if (eye > 0.35 && eye < 0.62) q.lerp(C('#8a4a2c'), 0.8); col.push(q.r, q.g, q.b); }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a = i * (NB + 1) + j, b = a + NB + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); const W = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 })); W.castShadow = true; g.add(W);
    for (const f of [0.0, 0.28, 0.55, 0.78]) { const pts = []; for (let i = 0; i <= 12; i++) { const t = 0.02 + (f ? f : 0.97) * (i / 12) * (f ? 1 : 1), w = f ? Math.pow(i / 12, 1.4) * 0.98 : 0; const a = lead(f ? f * Math.min(1, 0.25 + i / 14) : t), b = trail(f ? f * Math.min(1, 0.25 + i / 14) : t); pts.push(new THREE.Vector3(s * (a[0] + (b[0] - a[0]) * w), a[1] + (b[1] - a[1]) * w, -0.1 - 0.5 * Math.pow(f ? f : t, 1.5) + 0.24 * Math.sin(w * Math.PI) * (f || t) + 0.5 * k * (f || t) ** 2 + 0.01)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, f ? 0.016 : 0.04, 6), skin)); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.35, 0.15) })); eye.position.set(s * 0.105, 0.98, 0.25); g.add(eye); const h = glow('255,40,20', 0.6); h.position.set(s * 0.115, 0.98, 0.36); h.scale.set(0.42, 0.42, 1); g.add(h); const h2 = glow('255,30,10', 0.16); h2.position.copy(h.position); h2.scale.set(1.7, 1.7, 1); g.add(h2);
  }
  return g;
}
const blobs = {};
function glow(rgb, a, add = true) { const k = rgb + a; blobs[k] ||= tex(canvas(128, 128, (g) => { const G = g.createRadialGradient(64, 64, 0, 64, 64, 64); G.addColorStop(0, `rgba(${rgb},${a})`); G.addColorStop(0.35, `rgba(${rgb},${a * 0.4})`); G.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = G; g.fillRect(0, 0, 128, 128); }), 1); return new THREE.Sprite(new THREE.SpriteMaterial({ map: blobs[k], transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false })); }

const SKY = `varying vec3 d; uniform vec3 top, low, sun, glowC; uniform float cover, night;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){vec3 e=normalize(d);float t=clamp(e.y,0.,1.);vec3 c=mix(low,top,pow(t,.55));vec2 p=e.xz/(e.y+.16)*1.25+vec2(3.1,1.7);float q=fbm(p*1.6+fbm(p*2.7)*.35);float m=smoothstep(cover,cover+.16,q)*smoothstep(.02,.16,e.y);
vec3 cl=mix(vec3(.98),vec3(.74,.79,.87),smoothstep(cover+.05,cover+.4,q));if(night>.5){cl=mix(vec3(.05,.065,.1),vec3(.24,.29,.38),pow(max(dot(e,sun),0.),6.));float st=step(.9985,h(floor(e.xz/(e.y+.3)*260.)));c+=st*.55*(1.-m);c+=glowC*pow(max(dot(e,sun),0.),14.);float md=dot(e,sun);c=mix(c,vec3(1.5,1.5,1.35),smoothstep(.99905,.9992,md));}
c=mix(c,cl,m*(night>.5?.8:.93));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export async function build(o) {
  const night = o.night, broken = o.broken ? await (await fetch('broken.json')).json() : null, scene = new THREE.Scene();
  const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.setSize(o.w, o.h); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.toneMapping = night ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping; ren.toneMappingExposure = o.exposure ?? (night ? 1.25 : 1.0);
  document.body.appendChild(ren.domElement);
  const sunDir = night ? new THREE.Vector3(...(o.moon || [-0.13, 0.33, -1])).normalize() : new THREE.Vector3(-0.2, 0.85, 0.5).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: night ? new THREE.Color(0.006, 0.012, 0.035) : new THREE.Color(0.055, 0.19, 0.62) }, low: { value: night ? new THREE.Color(0.05, 0.075, 0.13) : new THREE.Color(0.36, 0.62, 0.98) }, sun: { value: sunDir }, cover: { value: night ? 0.47 : 0.6 }, night: { value: night ? 1 : 0 }, glowC: { value: new THREE.Color(0.10, 0.13, 0.19) } }, vertexShader: 'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY })); scene.add(sky);
  const pm = new THREE.PMREMGenerator(ren), es = new THREE.Scene(); es.add(sky.clone()); scene.environment = pm.fromScene(es, 0.02).texture; scene.environmentIntensity = night ? 0.8 : 0.55;
  scene.fog = night ? new THREE.FogExp2('#101826', 0.014) : new THREE.Fog('#a9c8ec', 60, 420);
  const sun = new THREE.DirectionalLight(night ? '#a9c0ff' : '#fff3df', night ? 2.6 : 3.1); sun.position.copy(sunDir).multiplyScalar(60).add(new THREE.Vector3(0, 0, -16)); sun.target.position.set(0, 0, -16); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 140 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(night ? '#2c3d66' : '#b7d2ff', night ? '#0c0a0a' : '#9a8c74', night ? 0.55 : 2.15));
  if (night) { const f = new THREE.DirectionalLight('#a9b4cc', 1.25); f.position.set(-3, 6, 12); scene.add(f); }

  const pl = tex(plaster(3, 0.05), 1), br = tex(plaster(8, 0.07, true), 1), mt = tex(plaster(12, 0.09), 1);
  const mats = { wall: new THREE.MeshStandardMaterial({ map: pl, vertexColors: true, roughness: 0.93 }), brick: new THREE.MeshStandardMaterial({ map: br, vertexColors: true, roughness: 0.95 }), roof: new THREE.MeshStandardMaterial({ map: mt, vertexColors: true, roughness: 0.62, metalness: 0.05 }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.0, envMapIntensity: night ? 2.2 : 0.9 }), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.55, 0.55) }) };
  const bags = {}; const add = (p, pose, grp) => put(bags[grp || (p.lit ? 'lit' : GROUP[p.kind])] ||= new Bag(), p, pose);
  const count = {};
  for (const [name, card] of Object.entries(cards)) {
    const K = o.colors?.[name]; if (K) { if (K.wall) card.wall = K.wall; if (K.roof) card.roof.color = K.roof; if (K.plinth) card.plinth.color = K.plinth; if (K.trim) card.trim = K.trim; if (K.sash) card.sash = K.sash; if (K.band) (card.bands || []).forEach(b => { b.color = K.band; }); }
    if (o.colors?.glass) card.glass = o.colors.glass[name];
    if (night) for (const w of card.openings) w.lit = o.lit?.includes(name + card.openings.indexOf(w));
    if (broken && name === 'yellow') { broken.keep.forEach(p => add(p)); broken.bits.forEach((p, i) => add(p, broken.snap[o.broken][i])); }
    else allPieces(card).forEach(p => add(p, null, name === 'gray' && p.kind === 'wall' ? 'brick' : null));
    count[name] = { pieces: allPieces(card).length, inPieces: allPieces(card).reduce((a, p) => a + tris(p), 0), whole: lightTris(card, (P, H) => THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(...q)), H.map(h => h.map(q => new THREE.Vector2(...q)))).length) };
  }
  for (const k in bags) { const m = new THREE.Mesh(bags[k].geo(), mats[k]); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; scene.add(m); }

  /* street */
  const A = cobbles(21, 27, 32, 54, [[186, 179, 166], [174, 169, 160], [196, 186, 170], [168, 163, 156], [186, 172, 160], [178, 177, 174], [200, 192, 178]], '#9b9385'), B = cobbles(22, 40, 44, 92, [[186, 170, 150], [168, 158, 146], [196, 180, 160], [158, 150, 142], [182, 160, 146]], '#8b8274');
  const strip = (x0, x1, z0, z1, c, lift, m) => { const g = new THREE.PlaneGeometry(1, 1, 1, 24), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = x0 + (x1 - x0) * (p.getX(i) + 0.5), z = z0 + (z1 - z0) * (p.getY(i) + 0.5); p.setXYZ(i, x, ground(z) + lift, z); uv.setXY(i, x / m, z / m); } g.computeVertexNormals(); const t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex(c.col, 1), bumpMap: tex(c.bump, 1, false), bumpScale: night ? 0.45 : 1.2, roughness: night ? 0.55 : 0.9, side: THREE.DoubleSide, color: night ? '#b9bcc4' : (o.colors?.street || '#ffffff') })); t.receiveShadow = true; scene.add(t); };
  strip(-3.25, 2.5, 3, -27.5, A, 0, 3.2); strip(-9, -3.25, 3, -27.5, B, 0.03, 3.4); strip(2.5, 9, 3, -27.5, B, 0.03, 3.4); strip(-60, 60, -27.5, -38, A, 0, 3.2);
  const box = (x, y, z, a, b, c, col, more = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.85 }, more))); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  for (const x of [-3.25, 2.5]) for (let z = 2; z > -27; z -= 1) box(x, ground(z - 0.5) + 0.02, z - 0.5, 0.16, 0.12, 0.97, ['#cfc6b6', '#c2b9aa', '#d6cdbd'][Math.abs(z * 7) % 3 | 0]).rotation.x = 0.0295;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: '#7b8258', roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, ground(-38) + 0.05, -188); grass.receiveShadow = true; scene.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 90), new THREE.MeshStandardMaterial({ color: '#a9a49b', roughness: 0.95 })); road.rotation.x = -Math.PI / 2 + 0.012; road.rotation.z = -0.06; road.position.set(4.4, ground(-60) - 0.02, -80); scene.add(road);
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 28), new THREE.MeshStandardMaterial({ color: '#7c5a50', roughness: 0.8 })); mh.position.set(-0.5, ground(-13.2) + 0.005, -13.2); mh.receiveShadow = true; scene.add(mh);
  /* gate */
  for (let i = 0; i < 15; i++) box(-4.16, -0.35, -10.95 - i * 0.31, 0.07, 2.2, 0.27, '#1b1a1a');
  /* lamp, signs */
  const pole = (x, z, y1, r = 0.045, c = '#9aa0a4') => { const y0 = ground(z), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.5 })); m.position.set(x, (y0 + y1) / 2, z); m.castShadow = true; scene.add(m); };
  pole(-3.9, -18.1, 2.15); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.09, 24), new THREE.MeshStandardMaterial({ color: '#b9bdbb', roughness: 0.5 })); cap.position.set(-3.9, 2.5, -18.1); cap.castShadow = true; scene.add(cap); const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.3, 16), night ? new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.4, 1.9) }) : new THREE.MeshStandardMaterial({ color: '#555b58', roughness: 0.3 })); bulb.position.set(-3.9, 2.3, -18.1); scene.add(bulb);
  const triS = (s) => { const v = new THREE.Shape(); v.moveTo(-s, -s * 0.577); v.lineTo(s, -s * 0.577); v.lineTo(0, s * 1.155); return v; };
  const flat = (shape, x, y, z, c, dz = 0) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide })); m.position.set(x, y, z + dz); scene.add(m); };
  flat(triS(0.5), -3.88, 1.28, -17.98, '#d8321f'); flat(triS(0.38), -3.88, 1.28, -17.98, '#f6b917', 0.01); const hump = new THREE.Shape(); hump.moveTo(-0.26, 0); hump.quadraticCurveTo(-0.13, 0.22, 0, 0.02); hump.quadraticCurveTo(0.13, 0.22, 0.26, 0); hump.lineTo(0.26, -0.05); hump.lineTo(-0.26, -0.05); flat(hump, -3.88, 1.13, -17.98, '#17130f', 0.02);
  const oct = new THREE.Shape(); for (let i = 0; i < 8; i++) oct[i ? 'lineTo' : 'moveTo'](0.35 * Math.cos((i + 0.5) * Math.PI / 4), 0.35 * Math.sin((i + 0.5) * Math.PI / 4)); pole(3.42, -28, 1.5); flat(oct, 3.25, 1.86, -27.9, '#c3202a'); { const t = canvas(256, 128, g => { g.fillStyle = '#c3202a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = 'bold 86px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 68); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), new THREE.MeshStandardMaterial({ map: tex(t, 1) })); m.position.set(3.25, 1.86, -27.88); scene.add(m); }
  const disc = (x, y, z, r) => { pole(x, z - 0.05, y + r); const s = new THREE.Shape(); s.absarc(0, 0, r, 0, 6.3); flat(s, x, y, z, '#a7aea9'); }; disc(-4.07, 2.05, -28, 0.42); disc(-4.6, 1.78, -40, 0.4);

  /* green things */
  const G1 = ['#4c6536', '#5a7540', '#3e5530', '#728c4d'], G2 = ['#7f9f4c', '#90b058', '#6d8c42'];
  scene.add(leaves(9000, [-3.55, -0.75, -6.4, 0.8, 1.05, 3.1], 0.075, [...G1, '#6b5a3a'], 1), leaves(60, [-3.3, -0.45, -6.2, 0.55, 0.7, 2.2], 0.07, ['#a8323f', '#c4606c'], 2, () => true), leaves(1500, [-3.75, -0.62, -16.9, 0.42, 0.92, 0.9], 0.17, G2, 3), leaves(900, [3.18, -0.95, -10.1, 0.3, 0.72, 0.42], 0.15, G2, 4), leaves(420, [3.2, -1.2, -8.75, 0.16, 0.5, 0.2], 0.11, G2, 6));
  scene.add(leaves(9000, [-2.6, -0.05, -46, 5.0, 0.85, 1.2], 0.24, ['#46542f', '#526237', '#3a4828'], 7, () => true));
  const tree = (x, z, h, w, n, cols, seed) => { const y0 = ground(z); box(x, y0 + h * 0.3, z, 0.35, h * 0.6, 0.35, '#6d6257'); scene.add(leaves(n, [x, y0 + h * 0.62, z, w, h * 0.42, w], 0.55, cols, seed)); };
  tree(5.2, -64, 12.6, 2.3, 5200, ['#7d9268', '#6c8159', '#90a47a'], 11); tree(9.3, -70, 9.5, 2.6, 4200, G1, 12); tree(-1.4, -68, 5.4, 3.4, 4200, G1, 13); tree(-6.2, -60, 5.0, 2.6, 3600, G1, 14); tree(-11.0, -62, 8.6, 2.6, 3000, G1, 15); tree(2.2, -74, 5.6, 3.6, 3800, G1, 16); tree(14, -62, 7, 3.4, 3600, G1, 17); tree(21, -60, 7, 4, 3600, G1, 18);
  for (const [x, w, y] of [[-9, 7, 7.0], [-1, 9, 7.6], [7, 6, 7.2]]) { box(x, 2.6, -110, w, 7, 8, '#c9b59b'); const r = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1), new THREE.MeshStandardMaterial({ color: '#c96a3c', roughness: 0.9 })); r.rotation.y = Math.PI / 4; r.scale.set(w * 0.78, 2.6, 6.4); r.position.set(x, y, -110); scene.add(r); }
  if (!o.noCars) scene.add(car({ x: 3.35, z: -50, turn: 1.45, color: '#c3161c', on: night }), car({ x: 6.1, z: -58, turn: 1.55, color: '#5d6570', on: false }));
  for (const p of o.people || []) scene.add(person(p));
  for (const c of o.cars || []) { const m = car(c); if (c.up) m.position.y += c.up; if (c.roll) m.rotation.x = c.roll; scene.add(m); }

  if (night) {
    const L = (x, y, z, c, i, d, sh) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.radius = 3; } scene.add(l); return l; };
    L(-3.75, 2.3, -17.9, '#ffb25a', 60, 26, true); const h = glow('255,190,110', 0.7); h.position.set(-3.85, 2.3, -17.8); h.scale.set(2.6, 2.6, 1); scene.add(h);
    if (broken) { /* the room behind the hole */
      const wp = tex(canvas(256, 256, g => { g.fillStyle = '#8f5a3c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a36c48' : '#7f4d33'; g.fillRect(i * 32, 0, 32, 256); } g.fillStyle = '#d3a56b'; for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(i * 32 + 16, j * 43 + (i % 2) * 21 + 10, 5, 0, 7); g.fill(); } }), 1); const wm = { map: wp, color: '#ffffff', roughness: 0.95 };
      box(8.1, 1, -11.8, 0.1, 3.3, 8.4, '#fff', wm); box(6, 1, -15.9, 4.3, 3.3, 0.1, '#fff', wm); box(6, 1, -7.9, 4.3, 3.3, 0.1, '#fff', wm); box(5.9, -0.5, -11.9, 4.4, 0.14, 8.1, '#6d4a2c'); box(5.95, 2.66, -11.9, 4.3, 0.16, 8.1, '#6a5138');
      box(6.6, 0.2, -12.4, 1.1, 0.07, 1.5, '#4a2f1c'); for (const [a, b] of [[6.15, -11.75], [7.05, -11.75], [6.15, -13.05], [7.05, -13.05]]) box(a, -0.13, b, 0.07, 0.62, 0.07, '#4a2f1c'); box(8.02, 1.3, -12.9, 0.04, 0.8, 1.1, '#d8c79a'); box(7.98, 1.3, -12.9, 0.03, 0.62, 0.92, '#3c5a68'); box(7.7, 0.5, -9.9, 0.55, 2.0, 1.0, '#5b3a22');
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.9, 0.8), side: THREE.DoubleSide })); sh.position.set(6.35, 1.65, -12.3); scene.add(sh); box(6.35, 2.2, -12.3, 0.015, 0.9, 0.015, '#222'); L(6.2, 1.45, -12.2, '#ff9d4a', 95, 20, true); const g1 = glow('255,170,90', 0.55); g1.position.set(6.1, 1.5, -12.1); g1.scale.set(3.4, 3.4, 1); scene.add(g1);
      for (let i = 0; i < 46; i++) { const s = glow(R() < 0.5 ? '205,176,146' : '150,140,138', 0.10 + 0.13 * R(), false); s.position.set(3.4 - 3.1 * R() * R(), -0.9 + 3.6 * R(), -12.2 + 5.2 * (R() - 0.42)); const k = 1.1 + 2.3 * R(); s.scale.set(k, k, 1); s.material = s.material.clone(); s.material.rotation = R() * 6; scene.add(s); }
    }
    if (o.moth) { const m = mothman(o.moth.beat ?? 0.6); m.position.set(...o.moth.at); m.scale.setScalar(o.moth.size); m.rotation.set(...o.moth.turn); scene.add(m); const e = L(o.moth.at[0], o.moth.at[1] + o.moth.size, o.moth.at[2] + o.moth.size * 0.6, '#ff2a14', 3, 9); }
  }
  /* the photo's own camera */
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(EYE.h / 2 / EYE.f) * 180 / Math.PI, EYE.w / EYE.h, 0.1, 900); cam.rotation.order = 'YXZ'; cam.rotation.set(Math.atan((EYE.vp[1] - EYE.h / 2) / EYE.f), Math.atan((EYE.vp[0] - EYE.w / 2) / EYE.f), 0);
  if (o.cam) { cam.position.set(...o.cam.at); cam.rotation.y += o.cam.yaw || 0; cam.rotation.x += o.cam.pitch || 0; if (o.cam.fov) { cam.fov = o.cam.fov; cam.updateProjectionMatrix(); } }
  ren.render(scene, cam); return { count, info: ren.info.render };
}
window.build = build; window.ready = true;
