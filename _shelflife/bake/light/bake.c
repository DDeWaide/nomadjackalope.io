/* Daylight of the store, path traced.   gcc -O3 -march=native -fopenmp bake.c -o /tmp/light/bake -lm && nice -n 10 /tmp/light/bake /tmp/light [paths per probe] [paths per floor spot] [z0 z1]    z0 z1: bake only that strip (metres) and keep the rest of the files
   in: boxes.bin (boxes.mjs)
   out: vol.f32    148 x 12 x 112 probes (x fastest, then y, then z) x 22 floats: for each of roof sky, front sky, garden: rgb mean radiance, xyz first moment (luminance); then 1 if the probe stands free, then irradiance / PI on a face that looks down, for the three
        sun.f32    74 x 6 x 56 x (nsun x 5): mean luminance, xyz, on a face that looks down; bounce of a sunbeam of strength 1 (behind the glass)
        floor.f32  1184 x 896 x 4: irradiance / PI from roof sky, front sky, garden; share of open sky above (contact shade)
   Sources have radiance 1. Bounces up to 6, light sources sampled through their openings */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef struct { float lo[3], hi[3], c[3]; int kind; } Box;
static Box *B; static int NB; typedef float F;
#define GX 148
#define GY 13
#define GZ 114
static const F G0[3] = { -30.25f, -.25f, -31.25f }; static const F GS = .5f; static int *gs, *gl;
typedef struct { uint64_t s; } Rng; static inline F rnd(Rng *r) { r->s ^= r->s >> 12; r->s ^= r->s << 25; r->s ^= r->s >> 27; return (F)((r->s * 2685821657736338717ull) >> 40) * (1.f / 16777216.f); }
static void grid(void) {
  int n = GX * GY * GZ; int *cnt = calloc(n + 1, 4);
  for (int pass = 0; pass < 2; pass++) { for (int b = 0; b < NB; b++) { int a[3], e[3]; for (int k = 0; k < 3; k++) { int m = (k == 0 ? GX : k == 1 ? GY : GZ); a[k] = (int)floorf((B[b].lo[k] - 1e-4f - G0[k]) / GS); e[k] = (int)floorf((B[b].hi[k] + 1e-4f - G0[k]) / GS); if (a[k] < 0) a[k] = 0; if (e[k] >= m) e[k] = m - 1; }
      for (int z = a[2]; z <= e[2]; z++) for (int y = a[1]; y <= e[1]; y++) for (int x = a[0]; x <= e[0]; x++) { int i = (z * GY + y) * GX + x; if (pass) gl[gs[i] + cnt[i]] = b; cnt[i]++; } }
    if (!pass) { gs = malloc((n + 1) * 4); int s = 0; for (int i = 0; i < n; i++) { gs[i] = s; s += cnt[i]; cnt[i] = 0; } gs[n] = s; gl = malloc(s * 4); printf("%d boxes, %d in cells\n", NB, s); } }
  free(cnt);
}
/* nearest wall of any kind but 1. returns box or -1, trans: what the see-through things on the way let by */
static int trace(const F *o, const F *d, F tmax, F *tout, int *ax, F *trans) {
  F inv[3]; int c[3], st[3]; F tn[3], dt[3]; for (int k = 0; k < 3; k++) { F v = fabsf(d[k]) < 1e-7f ? (d[k] < 0 ? -1e-7f : 1e-7f) : d[k]; inv[k] = 1 / v; F p = (o[k] - G0[k]) / GS; c[k] = (int)floorf(p); st[k] = v > 0 ? 1 : -1; tn[k] = ((c[k] + (v > 0)) * GS + G0[k] - o[k]) * inv[k]; dt[k] = GS * fabsf(inv[k]); }
  F best = tmax; int hit = -1; *trans = 1; int seen[8], ns = 0; const int M[3] = { GX, GY, GZ };
  while (1) {
    if (c[0] < 0 || c[1] < 0 || c[2] < 0 || c[0] >= GX || c[1] >= GY || c[2] >= GZ) break;
    int i = (c[2] * GY + c[1]) * GX + c[0];
    for (int q = gs[i]; q < gs[i + 1]; q++) { const Box *b = B + gl[q]; F ta = (b->lo[0] - o[0]) * inv[0], tb = (b->hi[0] - o[0]) * inv[0], t0 = fminf(ta, tb), t1 = fmaxf(ta, tb); int a = 0; ta = (b->lo[1] - o[1]) * inv[1]; tb = (b->hi[1] - o[1]) * inv[1]; F u = fminf(ta, tb); if (u > t0) { t0 = u; a = 1; } t1 = fminf(t1, fmaxf(ta, tb)); ta = (b->lo[2] - o[2]) * inv[2]; tb = (b->hi[2] - o[2]) * inv[2]; u = fminf(ta, tb); if (u > t0) { t0 = u; a = 2; } t1 = fminf(t1, fmaxf(ta, tb));
      if (t0 > t1 || t1 < 0 || t0 >= best) continue;
      if (b->kind == 1) { int k; for (k = 0; k < ns; k++) if (seen[k] == gl[q]) break; if (k == ns && ns < 8) { seen[ns++] = gl[q]; if (t0 > 0) *trans *= b->c[0]; } continue; }
      if (t0 < 0) t0 = 0; best = t0; hit = gl[q]; *ax = a; }
    int k = tn[0] < tn[1] ? (tn[0] < tn[2] ? 0 : 2) : (tn[1] < tn[2] ? 1 : 2); if (tn[k] > best) break; c[k] += st[k]; if (c[k] < 0 || c[k] >= M[k]) break; tn[k] += dt[k];
  }
  *tout = best; return hit;
}
/* openings: middle, half sizes along two axes, normal axis, source */
typedef struct { F c[3], u[3], v[3], n[3], A; int src; } Port; static Port P[64]; static int NP;
static void port(F x, F y, F z, F ux, F uy, F uz, F vx, F vy, F vz, F nx, F ny, F nz, int s) { Port p = { { x, y, z }, { ux, uy, uz }, { vx, vy, vz }, { nx, ny, nz }, 4 * sqrtf(ux * ux + uy * uy + uz * uz) * sqrtf(vx * vx + vy * vy + vz * vz), s }; P[NP++] = p; }
static int NSUN; static F SUN[32][3];
static F skyL(const F *d) { return d[1] > 0 ? 1.f : .14f; }
/* light through one opening, chosen by how much it may give. n = 0: a free probe */
static int nee(const F *o, const F *n, Rng *r, F *L, F *dir) {
  F w[64], sum = 0; int stock = o[2] < -21; for (int i = 0; i < NP; i++) { const Port *p = P + i; w[i] = 0; int ps = p->c[2] < -21 && p->src == 0; if (ps != stock) { if (!(stock && p->src)) { w[i] = 0; } continue; } F d[3] = { p->c[0] - o[0], p->c[1] - o[1], p->c[2] - o[2] }, d2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + .3f, cp = (d[0] * p->n[0] + d[1] * p->n[1] + d[2] * p->n[2]); if (cp < -.5f) continue; F cs = 1; if (n) { F e = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; cs = e / sqrtf(d2) + (p->A > 6 ? .45f : .25f); if (cs <= 0) continue; } w[i] = p->A * (fmaxf(cp, 0) / sqrtf(d2) + .04f) / d2 * cs; sum += w[i]; }
  if (sum <= 0) return -1; F q = rnd(r) * sum; int i = 0; for (; i < NP - 1; i++) { q -= w[i]; if (q < 0 && w[i] > 0) break; } if (w[i] <= 0) return -1; const Port *p = P + i; F a = rnd(r) * 2 - 1, b = rnd(r) * 2 - 1, d[3], d2 = 0; for (int k = 0; k < 3; k++) { d[k] = p->c[k] + p->u[k] * a + p->v[k] * b - o[k]; d2 += d[k] * d[k]; } F l = sqrtf(d2); if (l < 1e-3f) return -1; for (int k = 0; k < 3; k++) d[k] /= l;
  F cp = d[0] * p->n[0] + d[1] * p->n[1] + d[2] * p->n[2]; if (cp <= 0) return -1; F cs = 1; if (n) { cs = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (cs <= 0) return -1; }
  F t, tr; int ax, h = trace(o, d, 1e9f, &t, &ax, &tr); F e; if (h < 0) { if (p->src == 2) return -1; e = skyL(d) * tr; } else { if (p->src != 2 || B[h].kind != 2) return -1; e = tr; }
  *L = e * cs * cp * p->A / fmaxf(d2, .02f) * sum / w[i]; memcpy(dir, d, 12); return p->src;
}
static int beam(const F *p, const F *s) {
  if (p[0] > 30 || p[2] > 21) return 0; if (s[1] > .02f) { F t = (5.8f - p[1]) / s[1], x = p[0] + s[0] * t, z = p[2] + s[2] * t; for (int i = 0; i < NP; i++) if (P[i].src == 0 && fabsf(x - P[i].c[0]) < .65f && fabsf(z - P[i].c[2]) < 1.3f) return 1; }
  if (s[2] > .02f && p[2] < 20.95f) { F t = (21 - p[2]) / s[2], x = p[0] + s[0] * t, y = p[1] + s[1] * t; if (fabsf(x) < 6 && y < 3) return 1; if (fabsf(fabsf(x) - 18) < 8 && y > 2.6f && y < 4.4f) return 1; } return 0;
}
#define LUM(c) (.3f * (c)[0] + .6f * (c)[1] + .1f * (c)[2])
/* follow a path from o along d; out: rgb for three sources, luminance for every sun */
static void walk(F *o, F *d, Rng *r, F out[3][3], F *sun, int depth) {
  F T[3] = { 1, 1, 1 };
  for (int b = 0; b < depth; b++) {
    F t, tr; int ax, garden = o[0] > 30, porch = o[2] > 21, h = trace(o, d, 1e9f, &t, &ax, &tr);
    if (h < 0) { if (porch) for (int k = 0; k < 3; k++) out[1][k] += T[k] * tr * skyL(d); return; }
    const Box *q = B + h; for (int k = 0; k < 3; k++) T[k] *= tr; if (q->kind == 2 && garden) for (int k = 0; k < 3; k++) out[2][k] += T[k];
    F n[3] = { 0, 0, 0 }; n[ax] = d[ax] > 0 ? -1 : 1; for (int k = 0; k < 3; k++) o[k] += d[k] * t; o[ax] = (d[ax] > 0 ? q->lo[ax] - 1e-3f : q->hi[ax] + 1e-3f);
    for (int k = 0; k < 3; k++) T[k] *= q->c[k];
    if (o[0] < 30 && o[2] < 21) { F L, dir[3]; int s = nee(o, n, r, &L, dir); if (s >= 0) { L = fminf(L / (F)M_PI, 20.f); for (int k = 0; k < 3; k++) out[s][k] += T[k] * L; }
      if (sun) { F l = LUM(T) / (F)M_PI; for (int i = 0; i < NSUN; i++) { F c = SUN[i][0] * n[0] + SUN[i][1] * n[1] + SUN[i][2] * n[2]; if (c <= 0 || !beam(o, SUN[i])) continue; F t2, tr2; int a2; if (trace(o, SUN[i], 1e9f, &t2, &a2, &tr2) < 0) sun[i] += l * c * tr2; } } }
    F m = fmaxf(T[0], fmaxf(T[1], T[2])); if (b > 1) { F pr = fminf(m * 1.6f, .95f); if (rnd(r) >= pr) return; for (int k = 0; k < 3; k++) T[k] /= pr; }
    F u = rnd(r), ph = rnd(r) * 2 * (F)M_PI, s = sqrtf(u), a = s * cosf(ph), e = s * sinf(ph), w = sqrtf(1 - u); int k1 = (ax + 1) % 3, k2 = (ax + 2) % 3; d[ax] = n[ax] * w; d[k1] = a; d[k2] = e;
  }
}
static int inside(const F *p) { for (int k = 0; k < 3; k++) if (p[k] < G0[k]) return 1; int i = (((int)((p[2] - G0[2]) / GS)) * GY + (int)((p[1] - G0[1]) / GS)) * GX + (int)((p[0] - G0[0]) / GS); for (int q = gs[i]; q < gs[i + 1]; q++) { const Box *b = B + gl[q]; if (b->kind != 1 && p[0] > b->lo[0] && p[0] < b->hi[0] && p[1] > b->lo[1] && p[1] < b->hi[1] && p[2] > b->lo[2] && p[2] < b->hi[2]) return 1; } return 0; }
static int room(F x, F z) { return x < 30 ? (z < 21 || fabsf(x) < 6) : (z > -21 && z < 3); }
#define VX 148
#define VY 12
#define VZ 112
int main(int ac, char **av) {
  char f[512]; const char *dir = av[1]; int spp = ac > 2 ? atoi(av[2]) : 64, fsp = ac > 3 ? atoi(av[3]) : 32; snprintf(f, 512, "%s/boxes.bin", dir); FILE *fp = fopen(f, "rb"); fseek(fp, 0, 2); NB = ftell(fp) / 48; rewind(fp); float *raw = malloc(NB * 48); if (fread(raw, 48, NB, fp) != (size_t)NB) return 1; fclose(fp); B = malloc(NB * sizeof(Box));
  for (int i = 0; i < NB; i++) { for (int k = 0; k < 3; k++) { B[i].lo[k] = raw[i * 12 + k]; B[i].hi[k] = raw[i * 12 + 3 + k]; B[i].c[k] = raw[i * 12 + 6 + k]; } B[i].kind = (int)raw[i * 12 + 9]; } grid();
  for (int i = 0; i < 8; i++) for (int j = 0; j < 6; j++) port(-26.25f + i * 7.5f, 5.8f, -17.5f + j * 7, .65f, 0, 0, 0, 0, 1.3f, 0, 1, 0, 0); { F x[4] = { -22, 0, 14, 24 }; for (int i = 0; i < 4; i++) port(x[i], 5.8f, -25, .65f, 0, 0, 0, 0, 1.3f, 0, 1, 0, 0); }
  port(0, 1.5f, 21, 6, 0, 0, 0, 1.5f, 0, 0, 0, 1, 1); port(-18, 3.5f, 21, 8, 0, 0, 0, .9f, 0, 0, 0, 1, 1); port(18, 3.5f, 21, 8, 0, 0, 0, .9f, 0, 0, 0, 1, 1); port(30, 1.6f, -10, 0, 0, 3, 0, 1.6f, 0, 1, 0, 0, 2);
  { static const F el[4] = { 10, 28, 48, 68 }; static const int na[4] = { 3, 3, 2, 1 }; for (int e = 0; e < 4; e++) for (int a = -na[e]; a <= na[e]; a++) { F E = el[e] * (F)M_PI / 180, A = a * 35 * (F)M_PI / 180; SUN[NSUN][0] = sinf(A) * cosf(E); SUN[NSUN][1] = sinf(E); SUN[NSUN][2] = cosf(A) * cosf(E); NSUN++; } } printf("%d suns\n", NSUN);
  float *V = calloc((size_t)VX * VY * VZ * 22, 4), *S = calloc((size_t)74 * 6 * 56 * NSUN * 5, 4); int *SN = calloc(74 * 6 * 56, 4); double t0 = omp_get_wtime(); int za = 0, zb = VZ; if (ac > 5) { za = 2 * (int)roundf((atof(av[4]) + 31)); zb = 2 * (int)roundf((atof(av[5]) + 31)); snprintf(f, 512, "%s/vol.f32", dir); fp = fopen(f, "rb"); if (!fp || !fread(V, 4, (size_t)VX * VY * VZ * 22, fp)) return 2; fclose(fp); snprintf(f, 512, "%s/sun.f32", dir); fp = fopen(f, "rb"); if (!fp || !fread(S, 4, (size_t)74 * 6 * 56 * NSUN * 5, fp)) return 2; fclose(fp); for (int z = za; z < zb; z++) { memset(V + (size_t)z * VY * VX * 22, 0, (size_t)VX * VY * 22 * 4); memset(S + (size_t)(z / 2) * 444 * NSUN * 5, 0, (size_t)444 * NSUN * 5 * 4); } }
  if (spp) {
#pragma omp parallel for schedule(dynamic, 1)
  for (int z = za; z < zb; z++) { float *sa = calloc(74 * 6 * NSUN * 5, 4); int *sn = calloc(74 * 6, 4);
    for (int x = 0; x < VX; x++) for (int y = 0; y < VY; y++) { F p[3] = { -29.75f + x * .5f, (y + .5f) * 5.8f / 12, -30.75f + z * .5f }; Rng r = { 88172645463325252ull ^ ((uint64_t)((z * VY + y) * VX + x + 1) * 0x9E3779B97F4A7C15ull) }; for (int i = 0; i < 5; i++) rnd(&r); float *v = V + ((size_t)(z * VY + y) * VX + x) * 22; if (!room(p[0], p[2]) || (p[2] > 21 && p[1] > 3.2f) || (p[0] > 30 && p[1] > 4.2f) || inside(p)) continue;
      v[18] = 1; int ns = (int)sqrtf(spp), c = (y / 2) * 74 + x / 2; F su[32]; double acc[21] = { 0 }, sac[160] = { 0 };
      for (int i = 0; i < ns; i++) for (int j = 0; j < ns; j++) { F cz = 1 - 2 * (i + rnd(&r)) / ns, ph = 2 * (F)M_PI * (j + rnd(&r)) / ns, s = sqrtf(fmaxf(0, 1 - cz * cz)), d0[3] = { s * cosf(ph), cz, s * sinf(ph) }, d[3] = { d0[0], d0[1], d0[2] }, o[3] = { p[0], p[1], p[2] }, L[3][3] = { { 0 } }; memset(su, 0, sizeof su); walk(o, d, &r, L, su, 7);
        for (int q = 0; q < 3; q++) { F l = LUM(L[q]); for (int k = 0; k < 3; k++) { acc[q * 6 + k] += L[q][k]; acc[q * 6 + 3 + k] += l * d0[k]; } acc[18 + q] += l * 4 * fmaxf(0, -d0[1]); } for (int q = 0; q < NSUN; q++) if (su[q] > 0) { sac[q * 5] += su[q]; for (int k = 0; k < 3; k++) sac[q * 5 + 1 + k] += su[q] * d0[k]; sac[q * 5 + 4] += su[q] * 4 * fmaxf(0, -d0[1]); }
        if (p[0] < 30 && p[2] < 21) { F l, dd[3]; int q = nee(p, 0, &r, &l, dd); if (q >= 0) { l /= 4 * (F)M_PI; l = fminf(l, 40.f); for (int k = 0; k < 3; k++) { acc[q * 6 + k] += l; acc[q * 6 + 3 + k] += l * dd[k]; } acc[18 + q] += l * 4 * fmaxf(0, -dd[1]); } } }
      F w = 1.f / (ns * ns); for (int k = 0; k < 18; k++) v[k] = acc[k] * w; for (int k = 0; k < 3; k++) v[19 + k] = acc[18 + k] * w; for (int q = 0; q < NSUN * 5; q++) sa[c * NSUN * 5 + q] += sac[q] * w; sn[c]++; }
#pragma omp critical
    { int zz = z / 2; for (int c = 0; c < 74 * 6; c++) { SN[zz * 444 + c] += sn[c]; for (int q = 0; q < NSUN * 5; q++) S[((size_t)zz * 444 + c) * NSUN * 5 + q] += sa[c * NSUN * 5 + q]; } if (z % 16 == 0) { printf("z %d  %.0f s\n", z, omp_get_wtime() - t0); fflush(stdout); } } free(sa); free(sn); }
  for (int c = 444 * (za / 2); c < 444 * (zb / 2); c++) for (int q = 0; q < NSUN * 5; q++) S[(size_t)c * NSUN * 5 + q] = SN[c] ? S[(size_t)c * NSUN * 5 + q] / SN[c] : -1;
  snprintf(f, 512, "%s/vol.f32", dir); fp = fopen(f, "wb"); fwrite(V, 4, (size_t)VX * VY * VZ * 22, fp); fclose(fp); snprintf(f, 512, "%s/sun.f32", dir); fp = fopen(f, "wb"); fwrite(S, 4, (size_t)74 * 6 * 56 * NSUN * 5, fp); fclose(fp); printf("volume %.0f s\n", omp_get_wtime() - t0); }
  if (fsp) { int W = 1184, H = 896; float *Q = calloc((size_t)W * H * 4, 4); t0 = omp_get_wtime(); int ja = za * 8, jb = zb * 8; if (ac > 5) { snprintf(f, 512, "%s/floor.f32", dir); fp = fopen(f, "rb"); if (!fp || !fread(Q, 4, (size_t)W * H * 4, fp)) return 2; fclose(fp); }
#pragma omp parallel for schedule(dynamic, 4)
    for (int j = ja; j < jb; j++) for (int i = 0; i < W; i++) { F X = -30 + (i + .5f) * .0625f, Z = -31 + (j + .5f) * .0625f; float *q = Q + ((size_t)j * W + i) * 4; memset(q, 0, 16); if (!room(X, Z)) { q[0] = -1; continue; } Rng r = { 1234567ull ^ ((uint64_t)(j * W + i + 1) * 0x9E3779B97F4A7C15ull) }; for (int k = 0; k < 5; k++) rnd(&r); double a[4] = { 0 }; int in = 0; F n[3] = { 0, 1, 0 }, ns = floorf(sqrtf(fsp));
      for (int s = 0; s < fsp; s++) { F p[3] = { X + (rnd(&r) - .5f) * .0625f, 1e-3f, Z + (rnd(&r) - .5f) * .0625f }; if (inside(p)) { in++; continue; } F u = (fmodf(s, ns) + rnd(&r)) / ns, ph = 2 * (F)M_PI * (floorf(s / ns) + rnd(&r)) / ns, sn = sqrtf(u), d[3] = { sn * cosf(ph), sqrtf(1 - u), sn * sinf(ph) }, o[3] = { p[0], p[1], p[2] }, L[3][3] = { { 0 } }, t, tr; int ax; trace(o, d, 2.f, &t, &ax, &tr); a[3] += fminf(t, 2.f) / 2; walk(o, d, &r, L, 0, 5); F l, dd[3]; if (X < 30 && Z < 21) for (int e = 0; e < 2; e++) { int g = nee(p, n, &r, &l, dd); if (g >= 0) L[g][0] += fminf(l / (F)M_PI, 20.f) * .5f / .3f; } for (int g = 0; g < 3; g++) a[g] += LUM(L[g]); }
      if (in >= fsp - 1) { q[0] = -1; continue; } for (int k = 0; k < 4; k++) q[k] = a[k] / (fsp - in); }
    snprintf(f, 512, "%s/floor.f32", dir); fp = fopen(f, "wb"); fwrite(Q, 4, (size_t)W * H * 4, fp); fclose(fp); printf("floor %.0f s\n", omp_get_wtime() - t0); }
  return 0;
}
