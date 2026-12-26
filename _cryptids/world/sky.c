/* The sky of one moment: sunlight scattered by air, haze and ozone, once and many times over, and clouds that the light has to get through.
   gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC sky.c -o /tmp/sky.so -lm
   Light that was scattered more than once follows S. Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique" (2020). */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define PI_ 3.14159265f
#define RE 6360e3f
#define RA 6420e3f
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z){ V a = {x, y, z}; return a; }
static inline V add(V a, V b){ return v(a.x+b.x, a.y+b.y, a.z+b.z); }
static inline V mul(V a, float s){ return v(a.x*s, a.y*s, a.z*s); }
static inline float dot(V a, V b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static inline V had(V a, V b){ return v(a.x*b.x, a.y*b.y, a.z*b.z); }
static inline V ex(V a){ return v(expf(-a.x), expf(-a.y), expf(-a.z)); }
static inline V mix(V a, V b, float t){ return add(mul(a, 1 - t), mul(b, t)); }
static inline float cl(float a, float lo, float hi){ return a < lo ? lo : a > hi ? hi : a; }
static const V BR = {5.802e-6f, 13.558e-6f, 33.1e-6f}; V BO = {2.05e-6f, 1.80e-6f, .10e-6f}; static float BM = 6e-6f;
static const float OZ = .82f;                                  /* how much ozone; its band lies in the orange, so red loses as much as green: that makes the hour after sunset blue */
static V MSC = {.93f, .96f, 1.f};                              /* haze is a little warm: it scatters blue a bit more than red */

static float hit(V o, V d, float R){ float b = dot(o, d), c = dot(o, o) - R*R, q = b*b - c; return q < 0 ? -1 : -b + sqrtf(q); }
static float ground(V o, V d){ float b = dot(o, d), c = dot(o, o) - RE*RE, q = b*b - c; return b < 0 && q > 0 ? -b - sqrtf(q) : -1; }
/* what scatters (s) and what is lost (t) at a height */
static void air_at(float h, V *r, V *m, V *t){ float a = expf(-h/8000.f), b = expf(-h/1200.f)*BM, z = 1.f - fabsf(h - 25000.f)/15000.f; if (z < 0) z = 0; z *= OZ; *r = mul(BR, a); *m = mul(MSC, b); *t = v(r->x + m->x*1.1f + BO.x*z, r->y + m->y*1.1f + BO.y*z, r->z + m->z*1.1f + BO.z*z); }

/* the sun through the air, seen from any height and at any angle: a table */
#define TH 64
#define TM 256
static V TT[TH][TM];
static float muH(float h){ float r = RE + h; return -sqrtf(fmaxf(0, 1 - RE*RE/(r*r))); }
static void tabT(void){
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < TH; j++) for (int i = 0; i < TM; i++) { float a = (float)j/(TH - 1), h = a*a*59900.f + 5, m0 = muH(h), b = (float)i/(TM - 1), mu = m0 + b*b*(1 - m0); V o = v(0, RE + h, 0), d = v(sqrtf(fmaxf(0, 1 - mu*mu)), mu, 0); float L = hit(o, d, RA); V s = v(0, 0, 0); int n = 96; float t0 = 0; for (int k = 0; k < n; k++) { float t1 = L*powf((k + 1.f)/n, 1.4f), dt = t1 - t0; V p = add(o, mul(d, t0 + dt*.5f)), r, m, t; t0 = t1; air_at(fmaxf(0, sqrtf(dot(p, p)) - RE), &r, &m, &t); s = add(s, mul(t, dt)); } TT[j][i] = ex(s); } }
static V sunTo(V p, V s){ float r = sqrtf(dot(p, p)), h = cl(r - RE, 5, 59900), mu = dot(p, s)/r, m0 = muH(h), dip = (mu - m0)/.0047f*.5f + .5f; if (dip <= 0) return v(0, 0, 0); if (dip > 1) dip = 1; float a = sqrtf((h - 5)/59900.f)*(TH - 1), b = sqrtf(cl((mu - m0)/(1 - m0), 0, 1))*(TM - 1); int j = (int)a, i = (int)b; if (j > TH - 2) j = TH - 2; if (i > TM - 2) i = TM - 2; a -= j; b -= i; return mul(mix(mix(TT[j][i], TT[j][i+1], b), mix(TT[j+1][i], TT[j+1][i+1], b), a), dip*dip*(3 - 2*dip)); }

/* light scattered twice and more often, the same from every side: a table over height and sun */
#define MH 24
#define MM 48
static V MS[MH][MM];
static void tabM(void){
#pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < MH; j++) for (int i = 0; i < MM; i++) { float a = (j + .5f)/MH, h = a*a*59000.f + 20, mu = -.30f + 1.30f*(i + .5f)/MM; V s = v(sqrtf(fmaxf(0, 1 - mu*mu)), mu, 0), o = v(0, RE + h, 0), L2 = v(0, 0, 0), F = v(0, 0, 0); int N = 10;
    for (int q = 0; q < N; q++) for (int w = 0; w < N; w++) { float y = 1 - 2*(q + .5f)/N, f = 2*PI_*(w + .5f)/N, c = sqrtf(1 - y*y); V d = v(c*cosf(f), y, c*sinf(f)), T = v(1, 1, 1); float g = ground(o, d), L = g > 0 ? g : hit(o, d, RA); int n = 28; float t0 = 0;
      for (int k = 0; k < n; k++) { float t1 = L*powf((k + 1.f)/n, 1.5f), dt = t1 - t0; V p = add(o, mul(d, t0 + dt*.5f)), r, m, t; t0 = t1; air_at(fmaxf(0, sqrtf(dot(p, p)) - RE), &r, &m, &t); V e = ex(mul(t, dt)), sc = add(r, m), S = v(sc.x*(1 - e.x)/t.x, sc.y*(1 - e.y)/t.y, sc.z*(1 - e.z)/t.z); S = had(S, T); F = add(F, S); L2 = add(L2, mul(had(S, sunTo(p, s)), 1/(4*PI_))); T = had(T, e); }
      if (g > 0) { V p = add(o, mul(d, g)); float r = sqrtf(dot(p, p)), nl = dot(p, s)/r; if (nl > 0) L2 = add(L2, mul(had(T, sunTo(mul(p, (RE + 10)/r), s)), nl*.18f/PI_)); } }
    float k = 1.f/(N*N); L2 = mul(L2, k); F = mul(F, k); MS[j][i] = v(L2.x/(1 - F.x), L2.y/(1 - F.y), L2.z/(1 - F.z)); } }
static V many(float h, float mu){ float a = sqrtf(cl((h - 20)/59000.f, 0, 1))*MH - .5f, b = (mu + .30f)/1.30f*MM - .5f; a = cl(a, 0, MH - 1.001f); b = cl(b, 0, MM - 1.001f); int j = (int)a, i = (int)b; a -= j; b -= i; return mix(mix(MS[j][i], MS[j][i+1], b), mix(MS[j+1][i], MS[j+1][i+1], b), a); }

static float hg(float c, float g){ float q = 1 + g*g - 2*g*c; return (1 - g*g)/(4*PI_*q*sqrtf(q)); }
static V air(V d, V s, float max, V *T){ V o = v(0, RE + 220, 0); float g = ground(o, d), L = g > 0 ? g : hit(o, d, RA); if (max > 0 && max < L) L = max; float mu = dot(d, s), pr = 3.f/(16*PI_)*(1 + mu*mu), pm = hg(mu, .76f)*.90f + hg(mu, -.15f)*.10f; V S = v(0, 0, 0), K = v(1, 1, 1); int n = 44; float t0 = 0;
  for (int i = 0; i < n; i++) { float t1 = L*powf((i + 1.f)/n, 1.7f), dt = t1 - t0; V p = add(o, mul(d, t0 + dt*.5f)), r, m, t; t0 = t1; float R = sqrtf(dot(p, p)), h = fmaxf(0, R - RE); air_at(h, &r, &m, &t); V e = ex(mul(t, dt)), l = sunTo(p, s), q = add(had(l, add(mul(r, pr), mul(m, pm))), had(add(r, m), many(h, dot(p, s)/R))); S = add(S, had(K, v(q.x*(1 - e.x)/t.x, q.y*(1 - e.y)/t.y, q.z*(1 - e.z)/t.z))); K = had(K, e); }
  if (T) *T = K; return S; }

/* noise that repeats, in a cube */
static float *N3; static int NS; static float tri(float x, float y, float z){ x -= floorf(x/NS)*NS; y -= floorf(y/NS)*NS; z -= floorf(z/NS)*NS; int i = (int)x, j = (int)y, k = (int)z; float a = x-i, b = y-j, c = z-k; a = a*a*a*(a*(a*6 - 15) + 10); b = b*b*b*(b*(b*6 - 15) + 10); c = c*c*c*(c*(c*6 - 15) + 10); int I = (i+1)%NS, J = (j+1)%NS, K = (k+1)%NS; i %= NS; j %= NS; k %= NS;
#define G(p, q, r) N3[((r)*NS + (q))*NS + (p)]
  return ((G(i,j,k)*(1-a)+G(I,j,k)*a)*(1-b)+(G(i,J,k)*(1-a)+G(I,J,k)*a)*b)*(1-c)+((G(i,j,K)*(1-a)+G(I,j,K)*a)*(1-b)+(G(i,J,K)*(1-a)+G(I,J,K)*a)*b)*c; }
static float cover, low, high; float shiftA = 0, shiftB = 0, ice = 1, iceSun = 1, gainCloud = 1, glowCloud = 1; /* glowCloud: how much light a cloud keeps inside */
/* heaped clouds: flat below, knobbly above, ragged at the edge */
static float cloud(V p, int fine){ float h = (p.y - low)/(high - low); if (h < 0 || h > 1) return 0; float s = NS/9000.f, b = tri(p.x*s, p.y*s*1.6f, p.z*s), w = tri(p.x*s*.23f + 11, 7, p.z*s*.23f + 5), sh = h < .10f ? h/.10f : 1 - (h - .10f)*.95f, d = b*.72f + w*.55f - (1.f - cover) - (1 - sh)*.42f; if (d <= 0) return 0; float e = tri(p.x*s*4.3f, p.y*s*4.3f + 3, p.z*s*4.3f)*.55f; e += fine ? tri(p.x*s*11.f, p.y*s*11.f, p.z*s*11.f + 9)*.30f + tri(p.x*s*27.f + 5, p.y*s*27.f, p.z*s*27.f)*.15f : .225f; d -= (.5f - e*.5f)*.34f; return d <= 0 ? 0 : d > .32f ? .32f : d; }

/* fair-weather clouds, each one for itself: a flat gray base, a top like cauliflower, hard edges. W3 holds scattered cells that repeat (0 in the middle of a cell, 1 between them) */
static float *W3; static int WS; int style = 0; float grow_ = 1500, reach_ = 3600, moveX = 0, moveZ = 0, glowNew = 1; float soft_ = 30, dens_ = .046f, wisp_ = 0; /* how many meters a cloud takes to get thick, how much light a meter of it holds back, how far its edge is torn */ void cells(float *w, int n){ W3 = w; WS = n; }
static inline float wo(float x, float y, float z){ x -= floorf(x); y -= floorf(y); z -= floorf(z); x *= WS; y *= WS; z *= WS; int i = (int)x, j = (int)y, k = (int)z; float a = x-i, b = y-j, c = z-k; if (i >= WS) i = 0; if (j >= WS) j = 0; if (k >= WS) k = 0; int I = i+1 == WS ? 0 : i+1, J = j+1 == WS ? 0 : j+1, K = k+1 == WS ? 0 : k+1;
#define Q(p, q, r) W3[((r)*WS + (q))*WS + (p)]
  return ((Q(i,j,k)*(1-a)+Q(I,j,k)*a)*(1-b)+(Q(i,J,k)*(1-a)+Q(I,J,k)*a)*b)*(1-c)+((Q(i,j,K)*(1-a)+Q(I,j,K)*a)*(1-b)+(Q(i,J,K)*(1-a)+Q(I,J,K)*a)*b)*c; }
/* how high the cloud over this spot reaches, in meters above the base; below 0 there is none. Clouds stand scattered (reach_ meters from one to the next), pulled out of shape by the wind; where two are close they grow together */
static float tower(float x, float z){ x += moveX; z += moveZ; float a = tri(x/430, 17, z/430) - .5f, b = tri(x/430 + 40, 51, z/430 + 9) - .5f, L = reach_*7, f = 1 - wo((x + a*900)/L, .37f, (z + b*900)/L*1.3f), n1 = tri(x/340 + 9, 41, z/340) - .5f, n2 = tri(x/160, 72, z/160 + 21) - .5f, c = tri(x/1500 + 5, 66, z/1500 + 8) - .5f, t = f*.50f + n1*.62f + n2*.20f + c*.30f - (1 - cover); return t <= 0 ? t*1900 : grow_*sqrtf(fminf(t/.30f, 1.2f))*(.45f + .75f*fminf(t/.30f, 1.2f)); }
/* how deep inside the cloud a point lies, in meters. n: how many sizes of knobs */
static float heap(V p, float top, int n){ float h = p.y - low, y = p.y, x = p.x + moveX, z = p.z + moveZ; h -= 60*(tri(x/90, 5, z/90) - .5f) + 44*(tri(x/27, 8, z/27) - .5f); float s = fminf(top - h, (h + 10)*1.9f), lean = fminf(1, .42f + h/260.f); if (s < -10 - 2*wisp_) return s; s -= 270*lean*(wo(x/2500, y/2500, z/2500) - .26f); if (n > 1) s -= 165*lean*(wo(x/1050 + .3f, y/1050, z/1050 + .6f) - .27f); if (n > 2) s -= 84*lean*(wo(x/430 + .7f, y/430 + .2f, z/430) - .30f); if (n > 3) s -= 40*lean*(wo(x/175, y/175 + .5f, z/175 + .4f) - .32f) + 16*(tri(x/6.f, y/6.f, z/6.f) - .5f); return s; }
static V sun_;
float az0_ = -PI_, az1_ = PI_; /* a piece of the sky, to try things out */
/* the torn edge: shreds of all sizes, only near the surface */
static inline float torn(V p, float q){ if (wisp_ <= 0) return q; float w = q/(wisp_*1.5f); w *= w; if (w > 4) return q; float x = p.x + moveX, z = p.z + moveZ, y = p.y, f = (tri(x/31, y/20 + 3, z/31) - .5f)*1.0f + (tri(x/12 + 9, y/9, z/12) - .5f)*.66f + (tri(x/5, y/4.2f, z/5 + 4) - .5f)*.36f; return q + wisp_*2.4f*f*expf(-w); }
static inline float thick(float q){ q /= soft_; return q <= 0 ? 0 : q >= 1 ? 1 : q*q*(3 - 2*q); }
static V clouds(V d, V sun, V U, V Gr, float mu, float jit, float *tr_, float *far_){ float t0 = low/d.y, t1 = (low + grow_*1.75f)/d.y; V C = v(0, 0, 0); float tr = 1, far = 0, ws = 0; if (t1 > 70000) t1 = 70000; float fine = fmaxf(9.f, t0*.0016f), t = t0 + jit*fine; int in = 0;
  float P[4], g = .74f; for (int o = 0; o < 4; o++){ P[o] = hg(mu, g)*.72f + hg(mu, -.18f*(g/.74f))*.28f; g *= .55f; }
  for (int k = 0; k < 900 && t < t1 && tr > .012f; k++) { V p = mul(d, t); float top = tower(p.x, p.z); if (top <= -8) { t += fmaxf(fine*2.2f, fminf(-top*.35f, 400)); in = 0; continue; } float q = heap(p, top, 1); if (q < -120) { t += fmaxf(fine*1.6f, fminf((-q - 90)*.5f, 260)); in = 0; continue; } q = heap(p, top, t < 9000 ? 4 : t < 22000 ? 3 : 2); if (q <= -wisp_) { t += fmaxf(fine, fminf((-q - wisp_)*.5f, 60)); in = 0; continue; } q = torn(p, q); if (q <= 0) { t += fine; in = 0; continue; }
    float D = thick(q), x = D*dens_, od = 0, ls = 14 + 16*jit; V e = p; for (int m = 0; m < 8; m++) { e = add(e, mul(sun, ls*.5f)); float T = tower(e.x, e.z); if (T > 0 && e.y - low < T) { float w = heap(e, T, m < 3 ? 3 : 2); if (w > 0) od += thick(w)*dens_*ls; } e = add(e, mul(sun, ls*.5f)); ls *= 1.55f; }
    float a = 1, b = 1, L = 0; for (int o = 0; o < 4; o++) { L += a*P[o]*expf(-od*b); a *= .62f; b *= .28f; } float hh = cl((p.y - low)/fmaxf(top, 200), 0, 1), deep = expf(-fmaxf(0, top - (p.y - low))*.0016f), under = 1 - hh; V am = add(mul(U, (.30f + .75f*hh)*(.45f + .55f*deep)), mul(Gr, .75f*under)), c = add(mul(sun_, L*3.1f*glowNew), mul(am, 1.25f)); float st = fine*(in ? 1.f : .6f), al = 1 - expf(-x*st*1.6f); C = add(C, mul(c, al*tr)); far += t*al*tr; ws += al*tr; tr *= 1 - al; t += st; in = 1; }
  *tr_ = tr; *far_ = ws > 0 ? far/ws : 0; return C; }

/* the clouds by themselves, if wanted: their light, and how much of the sky behind them they cover */
static float *layer_ = 0; void layer(float *q){ layer_ = q; }
void sky(float *out, int W, int H, float el0, float el1, V s, float *noise, int ns, float cov, float lo, float hi, float haze, float wind){ N3 = noise; NS = ns; cover = cov; low = lo; high = hi; BM = haze; tabT(); tabM();
  /* the light that a cloud gets from all around: the sky above it, the ground below it */
  V U = v(0, 0, 0), E = v(0, 0, 0); { int n = 0; float w = 0; for (int j = 0; j < 12; j++) for (int i = 0; i < 24; i++) { float y = (j + .5f)/12, f = (i + .5f)/24*2*PI_, c = sqrtf(1 - y*y); V a = air(v(c*sinf(f), y, -c*cosf(f)), s, 0, 0); U = add(U, a); E = add(E, mul(a, y)); n++; w += y; } U = mix(mul(U, 1.f/n), mul(E, 1.f/w), .6f); E = mul(E, PI_/w); } V sg = sunTo(v(0, RE + 220, 0), s), Gr = had(add(mul(sg, fmaxf(0, s.y)), E), v(.10f/PI_, .11f/PI_, .06f/PI_)); V sc = sunTo(v(0, RE + low, 0), s); sun_ = sunTo(v(0, RE + low + 700, 0), s);
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { float el = el1 + (el0 - el1)*(j + .5f)/H, az = az0_ + (az1_ - az0_)*(i + .5f)/W, e2 = el < .0015f ? .0015f : el; V d = v(sinf(az)*cosf(e2), sinf(e2), -cosf(az)*cosf(e2)); V T, S = air(d, s, 0, &T); float mu = dot(d, s);
    /* thin ice clouds, very high, drawn out by the wind */
    if (ice > 0) { float t = 8500/(d.y + .035f); V p = mul(d, t); float c = cosf(wind), q = sinf(wind), a = (p.x*c + p.z*q)*NS/64000.f, b = (-p.x*q + p.z*c)*NS/64000.f, wx = tri(a*.7f, b*.9f, 13) - .5f, wy = tri(a*.7f + 31, b*.9f, 47) - .5f; a += wx*1.7f + shiftA; b += wy*1.5f + shiftB; float cu = tri(a*.45f + 3, b*.6f, 77) - .5f; b += cu*.9f; float f = tri(a*.50f, b*1.2f, 3)*.42f + tri(a*1.2f, b*3.6f, 21)*.28f + tri(a*2.4f, b*9.4f, 40)*.18f + tri(a*5.f, b*21.f, 70)*.12f, m = tri(a*.16f + 9, b*.2f, 60); float D = (f - .55f) + (m - .5f)*1.25f; D = D < 0 ? 0 : D > .4f ? .4f : D; D *= ice*1.25f*fminf(1, d.y*6)*(.70f + .9f*(tri(a*2.1f, b*11.f, 12) - .4f)); if (D > 0) { V l = sunTo(v(0, RE + 8500, 0), s); float ph = hg(mu, .72f)*.55f + hg(mu, .1f)*.45f; V C = add(mul(l, ph*2.6f*iceSun), mul(U, 1.3f)), A; air(d, s, t*.75f, &A); float al = 1 - expf(-D*1.5f); S = add(mul(S, 1 - al*.5f), had(A, mul(C, al*.6f))); } }
    if (style && d.y > .012f && cover > 0) { float jt = .06711056f*i + .00583715f*j; jt -= floorf(jt); jt *= 52.9829189f; jt -= floorf(jt); /* a pattern that a small blur takes out again */ float tr, far; V C = clouds(d, s, U, Gr, mu, jt, &tr, &far); if (far > 0) { V A, fr = air(d, s, far, &A); float fade = cl((d.y - .012f)/.05f, 0, 1); fade = fade*fade*(3 - 2*fade); V R = add(had(A, C), mul(fr, 1 - tr)); if (layer_) { float *q = layer_ + (j*W + i)*4; q[0] = R.x*fade; q[1] = R.y*fade; q[2] = R.z*fade; q[3] = (1 - tr)*fade; } S = add(mul(R, fade), mul(S, tr*fade + 1 - fade)); } }
    /* heaped clouds */
    else if (d.y > .010f && cover > 0) { float t0 = low/d.y, t1 = high/d.y; if (t0 < 90000) { if (t1 > t0 + 9000) t1 = t0 + 9000; int n = 120; float dt = (t1 - t0)/n, tr = 1; unsigned hh_ = (unsigned)i*374761393u + (unsigned)j*668265263u; hh_ = (hh_ ^ (hh_ >> 13))*1274126177u; float jit = ((hh_ ^ (hh_ >> 16)) & 65535)/65536.f; V C = v(0, 0, 0); float far = 0, wsum = 0, ph = hg(mu, .62f)*.62f + hg(mu, -.22f)*.38f; int fine = t0 < 16000;
        for (int k = 0; k < n && tr > .015f; k++) { float t = t0 + (k + jit)*dt; V p = mul(d, t); float D = cloud(p, fine); if (D <= 0) continue; float od = 0, ls = 50; V q = p; for (int m = 0; m < 6; m++) { q = add(q, mul(s, ls)); od += cloud(q, 0)*ls; ls *= 1.7f; } float x = D*.022f, sun = expf(-od*.020f)*.72f + expf(-od*.0045f)*.28f, pow_ = 1 - .55f*expf(-D*.02f*160), hh = (p.y - low)/(high - low);
          V l = mul(sunTo(v(0, RE + p.y, 0), s), sun*ph*3.4f*pow_*gainCloud), am = mul(add(mul(U, .42f + .62f*hh), mul(Gr, .62f - .42f*hh)), glowCloud), c = add(l, am); c = add(c, mul(sc, .010f)); float a = 1 - expf(-x*dt); C = add(C, mul(c, a*tr)); far += t*a*tr; wsum += a*tr; tr *= 1 - a; }
        if (wsum > .001f) { far /= wsum; V A, fr = air(d, s, far, &A); float fade = cl((d.y - .010f)/.05f, 0, 1); fade = fade*fade*(3 - 2*fade); V R = add(had(A, C), mul(fr, 1 - tr)); S = add(mul(R, fade), mul(S, tr*fade + 1 - fade)); } } }
    float *o = out + (j*W + i)*3; o[0] = S.x; o[1] = S.y; o[2] = S.z; } }
void sunlight(float *out, V s, float haze){ BM = haze; tabT(); V l = sunTo(v(0, RE + 220, 0), s); out[0] = l.x; out[1] = l.y; out[2] = l.z; }
