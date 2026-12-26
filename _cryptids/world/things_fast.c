/* Makes a fine mesh coarse (quadric error, half-edge collapse) and keeps the borders between differently named faces: panel gaps, windows, lamps stay crisp.
   gcc -O3 -march=native -shared -fPIC things_fast.c -o things_fast.so -lm */
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct { double q[10]; } Q;
typedef struct { double c; int a, b, sa, sb; } H;
typedef struct { int *t, n, m; } L;
static double qe(const Q *q, const double *p) { const double *a = q->q, x = p[0], y = p[1], z = p[2]; return a[0]*x*x + 2*a[1]*x*y + 2*a[2]*x*z + 2*a[3]*x + a[4]*y*y + 2*a[5]*y*z + 2*a[6]*y + a[7]*z*z + 2*a[8]*z + a[9]; }
static void qp(Q *q, double a, double b, double c, double d, double w) { double *k = q->q; k[0] += w*a*a; k[1] += w*a*b; k[2] += w*a*c; k[3] += w*a*d; k[4] += w*b*b; k[5] += w*b*c; k[6] += w*b*d; k[7] += w*c*c; k[8] += w*c*d; k[9] += w*d*d; }
static void add(L *l, int t) { if (l->n == l->m) { l->m = l->m ? l->m*2 : 8; l->t = realloc(l->t, l->m*sizeof(int)); } l->t[l->n++] = t; }
static H *heap; static int hn, hm;
static void push(H h) { if (hn == hm) { hm = hm ? hm*2 : 1024; heap = realloc(heap, hm*sizeof(H)); } int i = hn++; while (i) { int p = (i - 1)/2; if (heap[p].c <= h.c) break; heap[i] = heap[p]; i = p; } heap[i] = h; }
static H pop(void) { H r = heap[0], h = heap[--hn]; int i = 0; for (;;) { int c = 2*i + 1; if (c >= hn) break; if (c + 1 < hn && heap[c + 1].c < heap[c].c) c++; if (heap[c].c >= h.c) break; heap[i] = heap[c]; i = c; } heap[i] = h; return r; }
static const double *P, *N; static int *T; static const int *G; static L *V; static Q *K; static double *A; static int *st, *cls; static double wn, wl;
static void nrm(const double *a, const double *b, const double *c, double *n) { double u[3], v[3]; for (int i = 0; i < 3; i++) u[i] = b[i] - a[i], v[i] = c[i] - a[i]; n[0] = u[1]*v[2] - u[2]*v[1]; n[1] = u[2]*v[0] - u[0]*v[2]; n[2] = u[0]*v[1] - u[1]*v[0]; }
static double unit(double *n) { double l = sqrt(n[0]*n[0] + n[1]*n[1] + n[2]*n[2]); if (l > 1e-15) for (int i = 0; i < 3; i++) n[i] /= l; return l; }
/* is a-b a border? 0 no, 1 yes */
static int border(int a, int b) { int k = 0, g = -1, d = 0; for (int i = 0; i < V[a].n; i++) { int *t = T + 3*V[a].t[i]; if (t[0] == b || t[1] == b || t[2] == b) { if (k && G[V[a].t[i]] != g) d = 1; g = G[V[a].t[i]]; k++; } } return k != 2 || d; }
static double cost(int a, int b) { const double *p = P + 3*a, *q = P + 3*b; Q s; for (int i = 0; i < 10; i++) s.q[i] = K[a].q[i] + K[b].q[i]; double d = 0, l = 0; for (int i = 0; i < 3; i++) d += N[3*a + i]*N[3*b + i], l += (p[i] - q[i])*(p[i] - q[i]); double e = qe(&s, q); if (e < 0) e = 0; return e + wn*A[a]*(1 - d) + wl*l*l; }
static void edge(int a, int b) { int bo = border(a, b); double c = 1e30; int x = -1, y = -1; for (int k = 0; k < 2; k++) { int u = k ? b : a, v = k ? a : b; if (cls[u] == 2 || (cls[u] == 1 && !bo)) continue; double e = cost(u, v); if (e < c) c = e, x = u, y = v; } if (x >= 0) push((H){ c, x, y, st[x], st[y] }); }
static int allowed(int a, int b) { /* link condition, no flips, no needles */
  int nb[256], n = 0, sh = 0, co = 0; for (int i = 0; i < V[a].n; i++) { int *t = T + 3*V[a].t[i]; int has = t[0] == b || t[1] == b || t[2] == b; if (has) sh++; for (int j = 0; j < 3; j++) if (t[j] != a && t[j] != b) { int k = 0; while (k < n && nb[k] != t[j]) k++; if (k == n) { if (n == 256) return 0; nb[n++] = t[j]; } } }
  int seen[256]; memset(seen, 0, sizeof seen); for (int i = 0; i < V[b].n; i++) { int *t = T + 3*V[b].t[i]; for (int j = 0; j < 3; j++) for (int k = 0; k < n; k++) if (nb[k] == t[j] && !seen[k]) { seen[k] = 1; co++; } } if (co != sh) return 0;
  for (int i = 0; i < V[a].n; i++) { int *t = T + 3*V[a].t[i]; if (t[0] == b || t[1] == b || t[2] == b) continue; double o[3], w[3]; nrm(P + 3*t[0], P + 3*t[1], P + 3*t[2], o); int s[3]; for (int j = 0; j < 3; j++) s[j] = t[j] == a ? b : t[j]; nrm(P + 3*s[0], P + 3*s[1], P + 3*s[2], w); unit(o); double l = unit(w); if (l < 1e-12) return 0; if (o[0]*w[0] + o[1]*w[1] + o[2]*w[2] < .35) return 0;
    double m[3] = {0}; for (int j = 0; j < 3; j++) for (int k = 0; k < 3; k++) m[k] += N[3*s[j] + k]; unit(m); if (m[0]*w[0] + m[1]*w[1] + m[2]*w[2] < .55) return 0;
    double L2 = 0; for (int j = 0; j < 3; j++) { double e = 0; for (int k = 0; k < 3; k++) { double x = P[3*s[j] + k] - P[3*s[(j + 1)%3] + k]; e += x*x; } if (e > L2) L2 = e; } if (l/L2 < .004) return 0; }
  return 1; }
/* returns the new number of triangles; T is changed in place, dead ones are cut out; G too */
int coarse(int nv, const double *P_, const double *N_, int nt, int *T_, int *G_, const double *tw, int target, double maxerr, double wb, double wn_, double wl_, const unsigned char *lock) {
  P = P_; N = N_; T = T_; G = G_; wn = wn_; wl = wl_; V = calloc(nv, sizeof(L)); K = calloc(nv, sizeof(Q)); A = calloc(nv, sizeof(double)); st = calloc(nv, sizeof(int)); cls = calloc(nv, sizeof(int)); char *dead = calloc(nt, 1); hn = 0;
  for (int i = 0; i < nt; i++) { for (int j = 0; j < 3; j++) add(V + T[3*i + j], i); double n[3]; nrm(P + 3*T[3*i], P + 3*T[3*i + 1], P + 3*T[3*i + 2], n); double a = unit(n)/2; const double *p = P + 3*T[3*i]; double d = -(n[0]*p[0] + n[1]*p[1] + n[2]*p[2]), w = tw ? tw[i] : 1; for (int j = 0; j < 3; j++) { qp(K + T[3*i + j], n[0], n[1], n[2], d, a/3*w); A[T[3*i + j]] += a/3*w; } }
  /* borders: a plane that stands on the face, and what kind of corner each one is */
  int *bc = calloc(nv, sizeof(int)); long long *bk = calloc(nv, sizeof(long long));
  for (int i = 0; i < nt; i++) for (int j = 0; j < 3; j++) { int a = T[3*i + j], b = T[3*i + (j + 1)%3], k = 0, o = -1; for (int q = 0; q < V[a].n; q++) { int *t = T + 3*V[a].t[q]; if (V[a].t[q] != i && (t[0] == b || t[1] == b || t[2] == b)) { k++; o = V[a].t[q]; } } if (k == 1 && G[o] == G[i]) continue; if (k == 1 && o < i) { /* the other side has it already, but its plane counts too */ }
      double n[3], e[3], m[3]; nrm(P + 3*T[3*i], P + 3*T[3*i + 1], P + 3*T[3*i + 2], n); unit(n); double l = 0; for (int q = 0; q < 3; q++) e[q] = P[3*b + q] - P[3*a + q], l += e[q]*e[q]; l = sqrt(l); m[0] = n[1]*e[2] - n[2]*e[1]; m[1] = n[2]*e[0] - n[0]*e[2]; m[2] = n[0]*e[1] - n[1]*e[0]; unit(m); double d = -(m[0]*P[3*a] + m[1]*P[3*a + 1] + m[2]*P[3*a + 2]), w = wb*l*(k == 1 ? 1 : 4); qp(K + a, m[0], m[1], m[2], d, w); qp(K + b, m[0], m[1], m[2], d, w);
      if (k != 1 || i < o) { int g = k == 1 ? G[o] : -1, x = g < G[i] ? g : G[i], y = g < G[i] ? G[i] : g; long long key = (long long)(x + 2)*100000 + y + 2; for (int q = 0; q < 2; q++) { int v = q ? b : a; if (bc[v] && bk[v] != key) cls[v] = 2; bk[v] = key; bc[v]++; } } }
  for (int i = 0; i < nv; i++) { if (cls[i] != 2) cls[i] = bc[i] == 0 ? 0 : bc[i] == 2 ? 1 : 2; if (lock && lock[i]) cls[i] = 2; }
  for (int i = 0; i < nt; i++) for (int j = 0; j < 3; j++) { int a = T[3*i + j], b = T[3*i + (j + 1)%3]; if (a < b || border(a, b)) edge(a, b); }
  int left = nt; while (hn && left > target) { H h = pop(); if (st[h.a] != h.sa || st[h.b] != h.sb || h.a == h.b) continue; if (h.c > maxerr) break; int a = h.a, b = h.b; if (!V[a].n || !V[b].n) continue; if (!allowed(a, b)) continue;
    for (int i = 0; i < V[a].n; i++) { int q = V[a].t[i], *t = T + 3*q; if (t[0] == b || t[1] == b || t[2] == b) { dead[q] = 1; left--; for (int j = 0; j < 3; j++) if (t[j] != a) { L *l = V + t[j]; for (int k = 0; k < l->n; k++) if (l->t[k] == q) { l->t[k] = l->t[--l->n]; break; } } } else { for (int j = 0; j < 3; j++) if (t[j] == a) t[j] = b; add(V + b, q); } }
    V[a].n = 0; for (int i = 0; i < 10; i++) K[b].q[i] += K[a].q[i]; A[b] += A[a]; st[a]++; st[b]++;
    int nb[512], n = 0; for (int i = 0; i < V[b].n; i++) { int *t = T + 3*V[b].t[i]; for (int j = 0; j < 3; j++) if (t[j] != b) { int k = 0; while (k < n && nb[k] != t[j]) k++; if (k == n && n < 512) nb[n++] = t[j]; } } for (int i = 0; i < n; i++) edge(b, nb[i]); }
  int m = 0; for (int i = 0; i < nt; i++) if (!dead[i]) { T[3*m] = T[3*i]; T[3*m + 1] = T[3*i + 1]; T[3*m + 2] = T[3*i + 2]; G_[m] = G_[i]; m++; }
  for (int i = 0; i < nv; i++) free(V[i].t); free(V); free(K); free(A); free(st); free(cls); free(dead); free(bc); free(bk); return m; }
/* signed distance of points to a closed outline (inside < 0) or to an open line (left > 0, right < 0) */
void dist(int n, const double *u, const double *v, int m, const double *q, int closed, double *out, double *along) {
  for (int i = 0; i < n; i++) { double best = 1e30, sg = 1, at = 0, len = 0; int in = 0, e = closed ? m : m - 1; for (int j = 0; j < e; j++) { int k = (j + 1)%m; double ax = q[2*j], ay = q[2*j + 1], bx = q[2*k], by = q[2*k + 1], ex = bx - ax, ey = by - ay, px = u[i] - ax, py = v[i] - ay, l = ex*ex + ey*ey, t = l > 0 ? (px*ex + py*ey)/l : 0, tr = t, L_ = sqrt(l); if (closed) { t = t < 0 ? 0 : t > 1 ? 1 : t; } else { if (t < 0 && j > 0) t = 0; if (t > 1 && j < e - 1) t = 1; } double dx = px - ex*t, dy = py - ey*t, d = dx*dx + dy*dy; if (d < best - 1e-18) { best = d; at = len + tr*L_; sg = ex*py - ey*px; } len += L_; if (closed && (ay > v[i]) != (by > v[i]) && u[i] < (bx - ax)*(v[i] - ay)/(by - ay) + ax) in = !in; } best = sqrt(best); out[i] = closed ? (in ? -best : best) : (sg < 0 ? -best : best); if (along) along[i] = at/len; } }
