/* Drawing triangles with pictures on them into a big sheet, seen straight on, and light that has to find its way through leaves.
   gcc -O3 -march=native -ffast-math -shared -fPIC plant_raster.c -o /tmp/plant_raster.so -lm   (leaves.py and grow.py do that themselves) */
#include <math.h>
#include <stdlib.h>
#include <string.h>
static inline float mx(float a, float b){ return a > b ? a : b; }
static inline float mn(float a, float b){ return a < b ? a : b; }
/* P: n x 3, x and y in pixels, depth (bigger is nearer). N: n x 3, which way the surface faces. V: n x 2, place in the picture, 0 to 1. A: n x K, anything else.
   tex: th x tw x 6: red green blue alpha, lean x, lean y. out: H x W x (4 + 3 + K): color, 1, normal, the rest. two: turn normals toward the viewer; the lean is mirrored with them */
void raster(const float *P, const float *N, const float *V, const float *A, int K, const int *T, int nt, const float *tex, int tw, int th, float cut, float *Z, float *out, int W, int H){
  int C = 7 + K;
  for (int t = 0; t < nt; t++){
    int a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; const float *p = P + a * 3, *q = P + b * 3, *r = P + c * 3;
    float d = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (fabsf(d) < 1e-9f) continue; float iv = 1 / d;
    int x0 = (int)floorf(mn(p[0], mn(q[0], r[0]))), x1 = (int)ceilf(mx(p[0], mx(q[0], r[0]))), y0 = (int)floorf(mn(p[1], mn(q[1], r[1]))), y1 = (int)ceilf(mx(p[1], mx(q[1], r[1])));
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > W - 1) x1 = W - 1; if (y1 > H - 1) y1 = H - 1;
    /* the picture's own axes on the surface */
    float du1 = V[b * 2] - V[a * 2], dv1 = V[b * 2 + 1] - V[a * 2 + 1], du2 = V[c * 2] - V[a * 2], dv2 = V[c * 2 + 1] - V[a * 2 + 1], det = du1 * dv2 - du2 * dv1, tx[3], bx[3];
    for (int i = 0; i < 3; i++){ float e1 = q[i] - p[i], e2 = r[i] - p[i]; tx[i] = (e1 * dv2 - e2 * dv1) * (det < 0 ? -1 : 1); bx[i] = -(e2 * du1 - e1 * du2) * (det < 0 ? -1 : 1); }
    float lt = sqrtf(tx[0] * tx[0] + tx[1] * tx[1] + tx[2] * tx[2]) + 1e-12f, lb = sqrtf(bx[0] * bx[0] + bx[1] * bx[1] + bx[2] * bx[2]) + 1e-12f; for (int i = 0; i < 3; i++){ tx[i] /= lt; bx[i] /= lb; }
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++){
      float fx = x + .5f, fy = y + .5f, wb = ((fx - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (fy - p[1])) * iv, wc = ((q[0] - p[0]) * (fy - p[1]) - (fx - p[0]) * (q[1] - p[1])) * iv, wa = 1 - wb - wc; if (wa < 0 || wb < 0 || wc < 0) continue;
      float z = wa * p[2] + wb * q[2] + wc * r[2]; int k = y * W + x; if (z <= Z[k]) continue;
      float u = (wa * V[a * 2] + wb * V[b * 2] + wc * V[c * 2]) * tw - .5f, v = (wa * V[a * 2 + 1] + wb * V[b * 2 + 1] + wc * V[c * 2 + 1]) * th - .5f; int iu = (int)floorf(u), iw = (int)floorf(v); float gu = u - iu, gv = v - iw; int iu1 = iu + 1, iw1 = iw + 1;
      if (iu < 0) iu = 0; if (iu > tw - 1) iu = tw - 1; if (iu1 < 0) iu1 = 0; if (iu1 > tw - 1) iu1 = tw - 1; if (iw < 0) iw = 0; if (iw > th - 1) iw = th - 1; if (iw1 < 0) iw1 = 0; if (iw1 > th - 1) iw1 = th - 1;
      const float *s0 = tex + (iw * tw + iu) * 6, *s1 = tex + (iw * tw + iu1) * 6, *s2 = tex + (iw1 * tw + iu) * 6, *s3 = tex + (iw1 * tw + iu1) * 6; float w0 = (1 - gu) * (1 - gv), w1 = gu * (1 - gv), w2 = (1 - gu) * gv, w3 = gu * gv;
      float al = s0[3] * w0 + s1[3] * w1 + s2[3] * w2 + s3[3] * w3; if (al < cut) continue; float *o = out + (long)k * C; Z[k] = z;
      for (int i = 0; i < 3; i++) o[i] = s0[i] * w0 + s1[i] * w1 + s2[i] * w2 + s3[i] * w3; o[3] = 1; float lx = s0[4] * w0 + s1[4] * w1 + s2[4] * w2 + s3[4] * w3, ly = s0[5] * w0 + s1[5] * w1 + s2[5] * w2 + s3[5] * w3, lz = sqrtf(mx(.04f, 1 - lx * lx - ly * ly));
      float n[3], l = 0; for (int i = 0; i < 3; i++) n[i] = wa * N[a * 3 + i] + wb * N[b * 3 + i] + wc * N[c * 3 + i]; if (n[2] < 0) for (int i = 0; i < 3; i++) n[i] = -n[i]; for (int i = 0; i < 3; i++){ n[i] = n[i] * lz + tx[i] * lx + bx[i] * ly; l += n[i] * n[i]; } l = 1 / sqrtf(l + 1e-12f); for (int i = 0; i < 3; i++) o[4 + i] = n[i] * l;
      for (int i = 0; i < K; i++) o[7 + i] = wa * A[a * K + i] + wb * A[b * K + i] + wc * A[c * K + i];
    } } }
/* how thick the leaves stand between a point and the open sky, for m directions. G: box of nx x ny x nz cells of the size s, o: its corner. out: n x m */
void through(const float *P, int n, const float *D, int m, const float *G, int nx, int ny, int nz, const float *o, float s, float step, float *out){
  for (int i = 0; i < n; i++) for (int j = 0; j < m; j++){ float x = (P[i * 3] - o[0]) / s - .5f, y = (P[i * 3 + 1] - o[1]) / s - .5f, z = (P[i * 3 + 2] - o[2]) / s - .5f, dx = D[j * 3] * step / s, dy = D[j * 3 + 1] * step / s, dz = D[j * 3 + 2] * step / s, sum = 0; x += dx * .5f; y += dy * .5f; z += dz * .5f;
    for (int k = 0; k < 400; k++){ int a = (int)floorf(x), b = (int)floorf(y), c = (int)floorf(z); if (a < 0 || b < 0 || c < 0 || a >= nx - 1 || b >= ny - 1 || c >= nz - 1){ if ((a < -1 && dx <= 0) || (a >= nx && dx >= 0) || (b < -1 && dy <= 0) || (b >= ny && dy >= 0) || (c < -1 && dz <= 0) || (c >= nz && dz >= 0) || k > 200) break; }
      else { float u = x - a, v = y - b, w = z - c; const float *g = G + ((long)a * ny + b) * nz + c; long X = (long)ny * nz, Y = nz; sum += ((g[0] * (1 - w) + g[1] * w) * (1 - v) + (g[Y] * (1 - w) + g[Y + 1] * w) * v) * (1 - u) + ((g[X] * (1 - w) + g[X + 1] * w) * (1 - v) + (g[X + Y] * (1 - w) + g[X + Y + 1] * w) * v) * u; }
      x += dx; y += dy; z += dz; }
    out[i * m + j] = sum * step; } }
