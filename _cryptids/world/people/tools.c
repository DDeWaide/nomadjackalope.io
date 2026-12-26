/* The two slow jobs of the people workshop: how closed in a point is (rays, with the ray caster of the museum), and fewer triangles for the same shape.
   gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC tools.c -o /tmp/people/tools.so -lm */
#include "../../bake/light.c"
/* 1 = sees the whole half sky, 0 = closed in. reach: how far a thing may be and still count */
void occ(int m, const float *pos, const float *nor, float reach, float off, int rays, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < m; i++) { rng r = {(uint64_t)(i + 7) * 0x9E3779B97F4A7C15ULL}; for (int k = 0; k < 6; k++) rf(&r); const float *n = nor + i * 3; float o[3], s = 0, u0 = rf(&r), v0 = rf(&r); for (int k = 0; k < 3; k++) o[k] = pos[i * 3 + k] + n[k] * off;
    for (int j = 0; j < rays; j++) { float a = (j + u0) / rays, z = 1 - 2 * a, f = 6.2831853f * fmodf(j * .61803399f + v0, 1.f), c = sqrtf(mx(1 - z * z, 0)), d[3] = {c * cosf(f) + n[0] * 1.001f, c * sinf(f) + n[1] * 1.001f, z + n[2] * 1.001f}, l = 1.f / sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-12f), t; for (int k = 0; k < 3; k++) d[k] *= l;
      int h = shoot(o, d, reach, 0, &t); if (h < 0) s += 1; else { float q = t / reach; s += q * q; } }
    out[i] = s / rays; } }
/* how far along a direction the first thing lies (reach: nothing) */
void away(int m, const float *pos, const float *dir, float off, float reach, float *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < m; i++) { float o[3], t; for (int k = 0; k < 3; k++) o[k] = pos[i * 3 + k] + dir[i * 3 + k] * off; int h = shoot(o, dir + i * 3, reach, 0, &t); out[i] = h < 0 ? reach : t; } }

/* ---------- fewer triangles: one corner after another moves onto a neighbor, the cheapest first. Corners never move to a new place, so every coarser shape uses the points of the finest ---------- */
typedef struct { double q[10]; } Quad;
static void qadd(Quad *a, const Quad *b) { for (int i = 0; i < 10; i++) a->q[i] += b->q[i]; }
static void qplane(Quad *a, double x, double y, double z, double d, double w) { double v[4] = {x, y, z, d}; int k = 0; for (int i = 0; i < 4; i++) for (int j = i; j < 4; j++) a->q[k++] += w * v[i] * v[j]; }
static double qat(const Quad *a, const double *p) { const double *q = a->q; return q[0] * p[0] * p[0] + 2 * q[1] * p[0] * p[1] + 2 * q[2] * p[0] * p[2] + 2 * q[3] * p[0] + q[4] * p[1] * p[1] + 2 * q[5] * p[1] * p[2] + 2 * q[6] * p[1] + q[7] * p[2] * p[2] + 2 * q[8] * p[2] + q[9]; }
typedef struct { int *t, n, c; } List;
static void put(List *l, int t) { if (l->n == l->c) { l->c = l->c ? l->c * 2 : 8; l->t = realloc(l->t, l->c * 4); } l->t[l->n++] = t; }
static void drop(List *l, int t) { for (int i = 0; i < l->n; i++) if (l->t[i] == t) { l->t[i] = l->t[--l->n]; return; } }
typedef struct { double c; int p, stamp; } Item;
static Item *heap; static int hn, hc;
static void hpush(Item x) { if (hn == hc) { hc = hc ? hc * 2 : 4096; heap = realloc(heap, hc * sizeof(Item)); } int i = hn++; while (i) { int u = (i - 1) / 2; if (heap[u].c <= x.c) break; heap[i] = heap[u]; i = u; } heap[i] = x; }
static Item hpop(void) { Item r = heap[0], x = heap[--hn]; int i = 0; for (;;) { int c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && heap[c + 1].c < heap[c].c) c++; if (heap[c].c >= x.c) break; heap[i] = heap[c]; i = c; } heap[i] = x; return r; }
typedef struct { int np, *tri, *pid; const double *P; const float *imp; List *L; Quad *Q; uint8_t *alive; char *lock; } Mesh;
static int corner(const Mesh *m, int t, int p) { for (int k = 0; k < 3; k++) if (m->pid[m->tri[t * 3 + k]] == p) return k; return -1; }
/* what the edge p-q is: number of triangles on it; seam = the two sides use different corners (another place in the picture) */
static int edge(const Mesh *m, int p, int q, int *seam, int *side) { int n = 0, a[2], b[2]; for (int i = 0; i < m->L[p].n; i++) { int t = m->L[p].t[i], c = corner(m, t, q); if (c < 0) continue; if (n < 2) { a[n] = m->tri[t * 3 + corner(m, t, p)]; b[n] = m->tri[t * 3 + c]; side[n] = t; } n++; } *seam = n == 2 && (a[0] != a[1] || b[0] != b[1]); return n; }
static void neighbors(const Mesh *m, int p, List *o) { o->n = 0; for (int i = 0; i < m->L[p].n; i++) for (int k = 0; k < 3; k++) { int q = m->pid[m->tri[m->L[p].t[i] * 3 + k]]; if (q == p) continue; int j = 0; while (j < o->n && o->t[j] != q) j++; if (j == o->n) put(o, q); } }
static double cost(const Mesh *m, int p, int q, List *N, List *M) { if (m->lock[p]) return 1e30; int seam, side[2], n = edge(m, p, q, &seam, side); if (n < 1 || n > 2) return 1e30;
  int border = 0, seams = 0, bq = 0; for (int i = 0; i < N->n; i++) { int s, sd[2], e = edge(m, p, N->t[i], &s, sd); if (e == 1) border++; else if (e > 2) return 1e30; if (s) seams++; } (void)bq;
  if (border && n != 1) return 1e30; if (border && border != 2) return 1e30; if (seams && !seam && !(border && n == 1)) return 1e30; if (seams && seams != 2 && !border) return 1e30; if (border && seams) return 1e30;
  /* the corners of p must each find a corner of q in the same piece of the picture */
  int w[8], z[8], nw = 0; for (int i = 0; i < n; i++) { int a = m->tri[side[i] * 3 + corner(m, side[i], p)], b = m->tri[side[i] * 3 + corner(m, side[i], q)], j = 0; while (j < nw && w[j] != a) j++; if (j == nw) { w[nw] = a; z[nw++] = b; } else if (z[j] != b) return 1e30; }
  for (int i = 0; i < m->L[p].n; i++) { int a = m->tri[m->L[p].t[i] * 3 + corner(m, m->L[p].t[i], p)], j = 0; while (j < nw && w[j] != a) j++; if (j == nw) return 1e30; }
  neighbors(m, q, M); int common = 0; for (int i = 0; i < N->n; i++) for (int j = 0; j < M->n; j++) if (N->t[i] == M->t[j]) common++; if (common != n) return 1e30;
  const double *A = m->P + p * 3, *B = m->P + q * 3; double worst = 1; for (int i = 0; i < m->L[p].n; i++) { int t = m->L[p].t[i]; if (corner(m, t, q) >= 0) continue; int k = corner(m, t, p); const double *u = m->P + m->pid[m->tri[t * 3 + (k + 1) % 3]] * 3, *v = m->P + m->pid[m->tri[t * 3 + (k + 2) % 3]] * 3; double a[3], b[3], c[3], d[3], n0[3], n1[3]; for (int j = 0; j < 3; j++) { a[j] = u[j] - A[j]; b[j] = v[j] - A[j]; c[j] = u[j] - B[j]; d[j] = v[j] - B[j]; }
    n0[0] = a[1] * b[2] - a[2] * b[1]; n0[1] = a[2] * b[0] - a[0] * b[2]; n0[2] = a[0] * b[1] - a[1] * b[0]; n1[0] = c[1] * d[2] - c[2] * d[1]; n1[1] = c[2] * d[0] - c[0] * d[2]; n1[2] = c[0] * d[1] - c[1] * d[0]; double l0 = sqrt(n0[0] * n0[0] + n0[1] * n0[1] + n0[2] * n0[2]), l1 = sqrt(n1[0] * n1[0] + n1[1] * n1[1] + n1[2] * n1[2]), dt = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]; if (l0 > 1e-14 && dt < .35 * l0 * l1) return 1e30; double e = 0; for (int j = 0; j < 3; j++) { double x = u[j] - v[j]; e += c[j] * c[j] + d[j] * d[j] + x * x; } double s = l1 / (e + 1e-14); if (s < .06) worst += (.06 - s) * 60; }
  double l = 0; for (int j = 0; j < 3; j++) { double x = A[j] - B[j]; l += x * x; } double c = qat(&m->Q[p], B); if (c < 0) c = 0; return (c + 2e-3 * l * l * m->imp[p]) * worst; }
static double bestof(const Mesh *m, int p, int *q, List *N, List *M) { double b = 1e30; neighbors(m, p, N); for (int i = 0; i < N->n; i++) { double c = cost(m, p, N->t[i], N, M); if (c < b) { b = c; *q = N->t[i]; } } return b; }
/* tri: 3 corners a triangle; pid: which place a corner stands on; P: the places; imp: how much a place matters; lock: 1 = stays. want: numbers of triangles, from many to few; out: the triangles left at each step, one after the other; got: how many */
void fewer(int nt, int *tri, int nv, int *pid, int np, const double *P, const float *imp, char *lock, int nw, const int *want, int *out, int *got) {
  Mesh m = {np, tri, pid, P, imp, calloc(np, sizeof(List)), calloc(np, sizeof(Quad)), malloc(nt), lock}; memset(m.alive, 1, nt); int left = nt; hn = 0; List N = {0}, M = {0}, K = {0}; int *stamp = calloc(np, 4), *to = malloc(np * 4);
  for (int t = 0; t < nt; t++) { int *f = tri + t * 3; if (pid[f[0]] == pid[f[1]] || pid[f[1]] == pid[f[2]] || pid[f[0]] == pid[f[2]]) { m.alive[t] = 0; left--; continue; } for (int k = 0; k < 3; k++) put(&m.L[pid[f[k]]], t); }
  for (int t = 0; t < nt; t++) if (m.alive[t]) { int a[3]; for (int k = 0; k < 3; k++) a[k] = pid[tri[t * 3 + k]]; const double *A = P + a[0] * 3, *B = P + a[1] * 3, *C = P + a[2] * 3; double u[3], v[3], n[3]; for (int j = 0; j < 3; j++) { u[j] = B[j] - A[j]; v[j] = C[j] - A[j]; } n[0] = u[1] * v[2] - u[2] * v[1]; n[1] = u[2] * v[0] - u[0] * v[2]; n[2] = u[0] * v[1] - u[1] * v[0]; double l = sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); if (l < 1e-16) continue; for (int j = 0; j < 3; j++) n[j] /= l; double d = -(n[0] * A[0] + n[1] * A[1] + n[2] * A[2]); for (int k = 0; k < 3; k++) qplane(&m.Q[a[k]], n[0], n[1], n[2], d, l * .5 * imp[a[k]]);
    for (int k = 0; k < 3; k++) { int p = a[k], q = a[(k + 1) % 3], s, sd[2], e = edge(&m, p, q, &s, sd); if (e != 1 && !s) continue; const double *X = P + p * 3, *Y = P + q * 3; double g[3], h[3], L = 0; for (int j = 0; j < 3; j++) { g[j] = Y[j] - X[j]; L += g[j] * g[j]; } h[0] = g[1] * n[2] - g[2] * n[1]; h[1] = g[2] * n[0] - g[0] * n[2]; h[2] = g[0] * n[1] - g[1] * n[0]; double r = sqrt(h[0] * h[0] + h[1] * h[1] + h[2] * h[2]) + 1e-16; for (int j = 0; j < 3; j++) h[j] /= r; double c = -(h[0] * X[0] + h[1] * X[1] + h[2] * X[2]), w = L * (e == 1 ? 3. : .35); qplane(&m.Q[p], h[0], h[1], h[2], c, w * imp[p]); qplane(&m.Q[q], h[0], h[1], h[2], c, w * imp[q]); } }
  for (int p = 0; p < np; p++) if (m.L[p].n) { double c = bestof(&m, p, &to[p], &N, &M); if (c < 1e29) hpush((Item){c, p, 0}); }
  int o = 0; for (int w = 0; w < nw; w++) {
    while (left > want[w] && hn) { Item x = hpop(); int p = x.p; if (x.stamp != stamp[p] || !m.L[p].n) continue; int q; double c = bestof(&m, p, &q, &N, &M); if (c > 1e29) { stamp[p]++; continue; } if (c > x.c * 1.0001 + 1e-18) { stamp[p]++; to[p] = q; hpush((Item){c, p, stamp[p]}); continue; }
      neighbors(&m, p, &K); int wa[8], wz[8], k = 0; for (int i = 0; i < m.L[p].n; i++) { int t = m.L[p].t[i], cq = corner(&m, t, q); if (cq < 0) continue; int a = tri[t * 3 + corner(&m, t, p)], j = 0; while (j < k && wa[j] != a) j++; if (j == k && k < 8) { wa[k] = a; wz[k++] = tri[t * 3 + cq]; } }
      while (m.L[p].n) { int t = m.L[p].t[m.L[p].n - 1]; m.L[p].n--; if (corner(&m, t, q) >= 0) { m.alive[t] = 0; left--; for (int j = 0; j < 3; j++) { int r = pid[tri[t * 3 + j]]; if (r != p) drop(&m.L[r], t); } } else { int j = corner(&m, t, p), a = tri[t * 3 + j]; for (int e = 0; e < k; e++) if (wa[e] == a) { tri[t * 3 + j] = wz[e]; break; } put(&m.L[q], t); } }
      qadd(&m.Q[q], &m.Q[p]); for (int i = 0; i < K.n; i++) { int r = K.t[i]; if (!m.L[r].n) continue; stamp[r]++; double c2 = bestof(&m, r, &to[r], &N, &M); if (c2 < 1e29) hpush((Item){c2, r, stamp[r]}); } }
    got[w] = 0; for (int t = 0; t < nt; t++) if (m.alive[t]) { for (int k = 0; k < 3; k++) out[o++] = tri[t * 3 + k]; got[w]++; } }
  for (int p = 0; p < np; p++) free(m.L[p].t); free(m.L); free(m.Q); free(m.alive); free(stamp); free(to); free(N.t); free(M.t); free(K.t); }

/* ---------- cloth: points held together by threads of a given length, falling, resting on a body. planes: for every point the nearest piece of the body, as a place and the way out. All in meters and seconds ---------- */
void cloth(int n, float *x, float *v, const float *im, int ne, const int *e, const float *L, const float *k, const float *at, const float *out, float thick, float rub, int steps, int turns, float dt, float g, float calm) {
  float *o = malloc(n * 12); for (int s = 0; s < steps; s++) { memcpy(o, x, n * 12); for (int i = 0; i < n; i++) if (im[i] > 0) { v[i * 3 + 1] -= g * dt; for (int a = 0; a < 3; a++) x[i * 3 + a] += v[i * 3 + a] * dt; }
    for (int t = 0; t < turns; t++) { for (int j = 0; j < ne; j++) { int a = e[j * 2], b = e[j * 2 + 1]; float wa = im[a], wb = im[b], w = wa + wb; if (w <= 0) continue; float *p = x + a * 3, *q = x + b * 3, d[3] = {q[0] - p[0], q[1] - p[1], q[2] - p[2]}, l = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) + 1e-9f, r = fabsf(L[j]), m, u = r * 1.0152f; /* a length below zero: a long thread that pushes softly and pulls firmly, so that nothing sags */ if (L[j] < 0) { if (l > u) m = .8f * (l - u) / (l * w); else if (l < r) m = k[j] * (l - r) / (l * w); else continue; } else m = k[j] * (l - r) / (l * w); for (int c = 0; c < 3; c++) { p[c] += d[c] * m * wa; q[c] -= d[c] * m * wb; } }
      for (int i = 0; i < n; i++) if (im[i] > 0) { const float *c = at + i * 3, *u = out + i * 3; float *p = x + i * 3, d = (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1] + (p[2] - c[2]) * u[2] - thick; if (d < 0) { for (int a = 0; a < 3; a++) p[a] -= u[a] * d; float r[3], h = 0; for (int a = 0; a < 3; a++) { r[a] = p[a] - o[i * 3 + a]; h += r[a] * u[a]; } for (int a = 0; a < 3; a++) p[a] -= (r[a] - h * u[a]) * rub; } } }
    for (int i = 0; i < n * 3; i++) { float q = (x[i] - o[i]) / dt * calm; v[i] = q > 1.5f ? 1.5f : q < -1.5f ? -1.5f : q; } }
  free(o); }
