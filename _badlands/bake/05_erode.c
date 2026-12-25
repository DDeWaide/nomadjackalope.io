/* One round of weather on a height grid: water finds its way down, cuts where it gathers, and the slopes beside the cuts fall back
   to the steepest angle their bed can hold. Called by 05_erode.py.   gcc -O3 -march=native -ffast-math -shared -fPIC */
#include <stdint.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float z; int i; } Node;
static inline uint32_t rnd(uint32_t *s){ uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static void push(Node *h, int *n, float z, int i){ int k = (*n)++; while (k){ int p = (k - 1) >> 1; if (h[p].z <= z) break; h[k] = h[p]; k = p; } h[k].z = z; h[k].i = i; }
static Node pop(Node *h, int *n){ Node top = h[0], l = h[--(*n)]; int k = 0, m = *n; for (;;){ int c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && h[c + 1].z < h[c].z) c++; if (l.z <= h[c].z) break; h[k] = h[c]; k = c; } h[k] = l; return top; }
/* z heights, r how much a cell may be worn (0: fixed ground that takes the water away), sl slope of the measured land, warp how far the beds
   are bent there, hard[] hardness by height, area: cells drained through each cell */
int step(float *z, const float *r, const float *sl, const float *warp, const float *hard, int nh, float h0, float dh, int nx, int nz, float c, float k0, float m, float soft, float stiff, uint32_t seed, float *area)
{
  const int n = nx * nz, off[8] = { -1, 1, -nx, nx, -nx - 1, -nx + 1, nx - 1, nx + 1 }; const float ds[8] = { c, c, c, c, c * 1.41421356f, c * 1.41421356f, c * 1.41421356f, c * 1.41421356f };
  uint8_t *st = calloc(n, 1); float *f = malloc(sizeof(float) * n); int *ord = malloc(sizeof(int) * n), *rcv = malloc(sizeof(int) * n), *pit = malloc(sizeof(int) * n); Node *h = malloc(sizeof(Node) * n); int hs = 0, no = 0, p0 = 0, p1 = 0;
  for (int j = 0; j < nz; j++) for (int i = 0; i < nx; i++){ int k = j * nx + i; if (r[k] <= 0.f || i == 0 || j == 0 || i == nx - 1 || j == nz - 1) st[k] = 2; f[k] = z[k]; area[k] = 1.f; }
  for (int j = 1; j < nz - 1; j++) for (int i = 1; i < nx - 1; i++){ int k = j * nx + i; if (st[k] != 2) continue; for (int q = 0; q < 8; q++) if (!st[k + off[q]]){ push(h, &hs, z[k], k); break; } }
  uint32_t s = seed | 1u;
  while (hs || p0 < p1){ int k; if (p0 < p1) k = pit[p0++]; else k = pop(h, &hs).i;
    if (st[k] != 2){ st[k] = 2; int best = -1; float bs = -1.f; for (int q = 0; q < 8; q++){ int a = k + off[q]; if (st[a] != 2) continue; float d = (f[k] - f[a]) / ds[q] * (.65f + .7f * (rnd(&s) & 1023) / 1023.f); if (d > bs){ bs = d; best = a; } } rcv[k] = best; ord[no++] = k; }
    for (int q = 0; q < 8; q++){ int a = k + off[q]; if (st[a]) continue; st[a] = 1; if (z[a] <= f[k]){ f[a] = f[k] + 1e-4f; pit[p1++] = a; } else push(h, &hs, z[a], a); } }
  for (int q = no - 1; q >= 0; q--){ int k = ord[q]; if (rcv[k] >= 0) area[rcv[k]] += area[k]; }
  for (int q = 0; q < no; q++){ int k = ord[q], a = rcv[k]; if (a < 0) continue; float hh = (z[k] + warp[k] - h0) / dh; int b = hh < 0 ? 0 : hh > nh - 1 ? nh - 1 : (int)hh; float H = hard[b];
    int dx = abs(k % nx - a % nx), dz = abs(k / nx - a / nx); float d = dx + dz == 2 ? c * 1.41421356f : c;
    if (z[k] > z[a]){ float g = k0 * r[k] * (1.f - .82f * H) * powf(area[k] * c * c, m) / d; z[k] = (z[k] + g * z[a]) / (1.f + g); }
    float S = soft + (stiff - soft) * H; if (S < 1.2f * sl[k]) S = 1.2f * sl[k];
    float lim = z[k]; for (int t = 0; t < 8; t++){ int w = k + off[t]; float l = z[w] + S * ds[t]; if (l < lim) lim = l; } z[k] += (lim - z[k]) * r[k]; }
  free(st); free(f); free(ord); free(rcv); free(pit); free(h); return no;
}
