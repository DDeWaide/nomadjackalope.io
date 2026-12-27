/* ambient occlusion by rays, creased normals. gcc -O3 -march=native -shared -fPIC -o libkit.so meshes_kit.c -lm */
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { float lo[3], hi[3]; int a, n; } Node; /* n > 0: leaf with n triangles from a, else children a, a + 1 */
static float *TR; static int *ID; static float *CE; static Node *ND; static int NN;
static int ax; static int cmp(const void *p, const void *q) { float d = CE[*(int *)p * 3 + ax] - CE[*(int *)q * 3 + ax]; return d < 0 ? -1 : d > 0; }
static void build(int k, int a, int n) {
  Node *N = &ND[k]; for (int i = 0; i < 3; i++) { N->lo[i] = 1e9; N->hi[i] = -1e9; }
  for (int t = a; t < a + n; t++) for (int v = 0; v < 3; v++) for (int i = 0; i < 3; i++) { float x = TR[ID[t] * 9 + v * 3 + i]; if (x < N->lo[i]) N->lo[i] = x; if (x > N->hi[i]) N->hi[i] = x; }
  if (n <= 4) { N->a = a; N->n = n; return; }
  float e[3]; for (int i = 0; i < 3; i++) e[i] = N->hi[i] - N->lo[i]; ax = e[0] > e[1] ? (e[0] > e[2] ? 0 : 2) : (e[1] > e[2] ? 1 : 2);
  qsort(ID + a, n, sizeof(int), cmp); int c = NN; NN += 2; N->a = c; N->n = 0; int h = n / 2; build(c, a, h); build(c + 1, a + h, n - h);
}
static float trace(const float *o, const float *d, float far) {
  int st[64], sp = 0; st[sp++] = 0; float inv[3] = { 1 / d[0], 1 / d[1], 1 / d[2] };
  while (sp) { Node *N = &ND[st[--sp]]; float t0 = 0, t1 = far; for (int i = 0; i < 3; i++) { float a = (N->lo[i] - o[i]) * inv[i], b = (N->hi[i] - o[i]) * inv[i]; if (a > b) { float c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; } if (t0 > t1 + 1e-5) continue;
    if (N->n) for (int k = N->a; k < N->a + N->n; k++) { float *T = TR + ID[k] * 9, e1[3], e2[3], p[3], s[3], q[3]; for (int i = 0; i < 3; i++) { e1[i] = T[3 + i] - T[i]; e2[i] = T[6 + i] - T[i]; s[i] = o[i] - T[i]; }
      p[0] = d[1] * e2[2] - d[2] * e2[1]; p[1] = d[2] * e2[0] - d[0] * e2[2]; p[2] = d[0] * e2[1] - d[1] * e2[0]; float det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (fabsf(det) < 1e-12) continue; float f = 1 / det, u = f * (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]); if (u < 0 || u > 1) continue;
      q[0] = s[1] * e1[2] - s[2] * e1[1]; q[1] = s[2] * e1[0] - s[0] * e1[2]; q[2] = s[0] * e1[1] - s[1] * e1[0]; float v = f * (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]); if (v < 0 || u + v > 1) continue; float t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]); if (t > 1e-5 && t < far) far = t; }
    else { st[sp++] = N->a; st[sp++] = N->a + 1; } }
  return far;
}
/* P, N: nv x 3. tri: nt x 9 blockers. out nv */
void ao(const float *P, const float *N, int nv, const float *tri, int nt, float far, int rays, float eps, float *out) {
  if (nt < 1) { for (int i = 0; i < nv; i++) out[i] = 1; return; }
  TR = (float *)tri; ID = malloc(nt * sizeof(int)); CE = malloc(nt * 12); ND = malloc((2 * nt + 2) * sizeof(Node)); for (int t = 0; t < nt; t++) { ID[t] = t; for (int i = 0; i < 3; i++) CE[t * 3 + i] = (tri[t * 9 + i] + tri[t * 9 + 3 + i] + tri[t * 9 + 6 + i]) / 3; } NN = 1; build(0, 0, nt);
  for (int i = 0; i < nv; i++) { const float *n = N + i * 3; float a[3], b[3]; if (fabsf(n[1]) < .9) { a[0] = -n[2]; a[1] = 0; a[2] = n[0]; } else { a[0] = 0; a[1] = n[2]; a[2] = -n[1]; } float l = 1 / sqrtf(a[0] * a[0] + a[1] * a[1] + a[2] * a[2] + 1e-12); for (int k = 0; k < 3; k++) a[k] *= l;
    b[0] = n[1] * a[2] - n[2] * a[1]; b[1] = n[2] * a[0] - n[0] * a[2]; b[2] = n[0] * a[1] - n[1] * a[0]; float o[3], s = 0; for (int k = 0; k < 3; k++) o[k] = P[i * 3 + k] + n[k] * eps;
    for (int r = 0; r < rays; r++) { float u = (r + .5f) / rays, ph = r * 2.399963f + i * .7f, sr = sqrtf(u), cz = sqrtf(1 - u) , x = sr * cosf(ph), y = sr * sinf(ph), d[3]; for (int k = 0; k < 3; k++) { d[k] = a[k] * x + b[k] * y + n[k] * cz; if (fabsf(d[k]) < 1e-9) d[k] = 1e-9; } float t = trace(o, d, far); if (t >= far) s += 1; else s += sqrtf(t / far) * .8f; }
    out[i] = s / rays; }
  free(ID); free(CE); free(ND);
}
/* corner normals: W welded vertex of each corner (nt x 3), cosc per triangle (crease), out nt x 3 x 3 */
void corners(const int *W, int nt, int nw, const float *P, const float *cosc, float *out) {
  float *F = malloc(nt * 12), *U = malloc(nt * 12), *A = malloc(nt * 12); int *cnt = calloc(nw + 1, 4), *lst = malloc(nt * 12);
  for (int t = 0; t < nt; t++) { const float *a = P + W[t * 3] * 3, *b = P + W[t * 3 + 1] * 3, *c = P + W[t * 3 + 2] * 3; float e[3], f[3]; for (int i = 0; i < 3; i++) { e[i] = b[i] - a[i]; f[i] = c[i] - a[i]; } float *n = F + t * 3; n[0] = e[1] * f[2] - e[2] * f[1]; n[1] = e[2] * f[0] - e[0] * f[2]; n[2] = e[0] * f[1] - e[1] * f[0]; float l = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) + 1e-20f; for (int i = 0; i < 3; i++) U[t * 3 + i] = n[i] / l;
    for (int v = 0; v < 3; v++) { const float *p = P + W[t * 3 + v] * 3, *q = P + W[t * 3 + (v + 1) % 3] * 3, *r = P + W[t * 3 + (v + 2) % 3] * 3; float d = 0, m = 0, k = 0; for (int i = 0; i < 3; i++) { float x = q[i] - p[i], y = r[i] - p[i]; d += x * y; m += x * x; k += y * y; } A[t * 3 + v] = acosf(fmaxf(-1, fminf(1, d / (sqrtf(m * k) + 1e-20f)))); cnt[W[t * 3 + v] + 1]++; } }
  for (int i = 0; i < nw; i++) cnt[i + 1] += cnt[i]; int *pos = malloc((nw + 1) * 4); memcpy(pos, cnt, (nw + 1) * 4); for (int t = 0; t < nt * 3; t++) lst[pos[W[t]]++] = t;
  for (int c = 0; c < nt * 3; c++) { int t = c / 3, w = W[c]; float s[3] = { 0, 0, 0 }; for (int k = cnt[w]; k < cnt[w + 1]; k++) { int o = lst[k] / 3; float d = U[o * 3] * U[t * 3] + U[o * 3 + 1] * U[t * 3 + 1] + U[o * 3 + 2] * U[t * 3 + 2]; if (o == t || d > cosc[t]) for (int i = 0; i < 3; i++) s[i] += F[o * 3 + i] * A[lst[k]]; }
    float l = sqrtf(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); if (l < 1e-20f) { s[0] = U[t * 3]; s[1] = U[t * 3 + 1]; s[2] = U[t * 3 + 2]; l = 1; } for (int i = 0; i < 3; i++) out[c * 3 + i] = s[i] / l; }
  free(F); free(U); free(A); free(cnt); free(lst); free(pos);
}
