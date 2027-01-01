/* Where rain gathers on a height grid: hollows are filled a hair, every cell hands its water to the lowest neighbour. Called by 03_maps.py and 12_water.py
   gcc -O3 -march=native -ffast-math -shared -fPIC */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float z; int i; } Node;
static inline uint32_t rnd(uint32_t *s){ uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static void push(Node *h, int *n, float z, int i){ int k = (*n)++; while (k){ int p = (k - 1) >> 1; if (h[p].z <= z) break; h[k] = h[p]; k = p; } h[k].z = z; h[k].i = i; }
static Node pop(Node *h, int *n){ Node top = h[0], l = h[--(*n)]; int k = 0, m = *n; for (;;){ int c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && h[c + 1].z < h[c].z) c++; if (l.z <= h[c].z) break; h[k] = h[c]; k = c; } h[k] = l; return top; }
/* to: if given, where each cell sends its water, or -1. in: if given, all cells in an order in which every one comes after the one it sends its water to */
int flow(const float *z, int nx, int nz, uint32_t seed, float *area, int *to, int *in)
{
  const int n = nx * nz, off[8] = { -1, 1, -nx, nx, -nx - 1, -nx + 1, nx - 1, nx + 1 }; const float ds[8] = { 1, 1, 1, 1, .70710678f, .70710678f, .70710678f, .70710678f };
  uint8_t *st = calloc(n, 1); float *f = malloc(sizeof(float) * n); int *ord = malloc(sizeof(int) * n), *rcv = malloc(sizeof(int) * n), *pit = malloc(sizeof(int) * n); Node *h = malloc(sizeof(Node) * n); int hs = 0, no = 0, p0 = 0, p1 = 0; uint32_t s = seed | 1u;
  for (int j = 0; j < nz; j++) for (int i = 0; i < nx; i++){ int k = j * nx + i; f[k] = z[k]; area[k] = 1.f; rcv[k] = -1; if (i == 0 || j == 0 || i == nx - 1 || j == nz - 1){ st[k] = 1; push(h, &hs, z[k], k); } }
  while (hs || p0 < p1){ int k; if (p0 < p1) k = pit[p0++]; else k = pop(h, &hs).i; st[k] = 2; ord[no++] = k; int x = k % nx, y = k / nx;
    for (int q = 0; q < 8; q++){ int dx = q == 0 || q == 4 || q == 6 ? -1 : q == 1 || q == 5 || q == 7 ? 1 : 0, dy = q == 2 || q == 4 || q == 5 ? -1 : q == 3 || q == 6 || q == 7 ? 1 : 0; if (x + dx < 0 || y + dy < 0 || x + dx >= nx || y + dy >= nz) continue; int a = k + off[q]; if (st[a]) continue; st[a] = 1; if (z[a] <= f[k]){ f[a] = f[k] + 1e-4f; pit[p1++] = a; } else push(h, &hs, z[a], a); } }
  /* the lowest neighbour of the filled land; a little chance, so no channel runs ruler-straight over the flats */
  for (int j = 1; j < nz - 1; j++) for (int i = 1; i < nx - 1; i++){ int k = j * nx + i, best = -1; float bs = 0.f; for (int q = 0; q < 8; q++){ float d = (f[k] - f[k + off[q]]) * ds[q] * (.7f + .6f * (rnd(&s) & 1023) / 1023.f); if (d > bs){ bs = d; best = k + off[q]; } } rcv[k] = best; }
  for (int q = no - 1; q >= 0; q--){ int k = ord[q]; if (rcv[k] >= 0) area[rcv[k]] += area[k]; }
  if (to) memcpy(to, rcv, sizeof(int) * n); if (in) memcpy(in, ord, sizeof(int) * n);
  free(st); free(f); free(ord); free(rcv); free(pit); free(h); return no;
}
