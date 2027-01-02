/* A door from Python to Arm's astcenc (Apache 2.0, built outside this repository; pack.py does it). One call packs or unpacks one picture of four bytes a pixel.
   g++ -O2 -std=c++17 -shared -fPIC -I ASTC/Source pack_astc.cpp ASTC/build/Source/libastcenc-avx2-shared.so -Wl,-rpath,ASTC/build/Source -lpthread -o pack_astc.so */
#include <atomic>
#include <cstdint>
#include <cstring>
#include <thread>
#include <vector>
#include "astcenc.h"

static astcenc_context *C = nullptr;
static astcenc_config K;
static unsigned N = 1;

extern "C" const char *astc_say(int e) { return astcenc_get_error_string((astcenc_error)e); }

/* what the next pictures are packed with. weight: how much an error in red, green, blue, alpha counts. flags: see astcenc.h. lambda > 0: blocks repeat themselves more, so that gzip finds more */
extern "C" int astc_open(unsigned bx, unsigned by, int srgb, float quality, unsigned flags, const float *weight, unsigned alpha_radius, float lambda, unsigned threads) {
    if (C) { astcenc_context_free(C); C = nullptr; }
    if (lambda > 0.f) flags |= ASTCENC_FLG_USE_LZ_RDO;
    astcenc_error e = astcenc_config_init(srgb ? ASTCENC_PRF_LDR_SRGB : ASTCENC_PRF_LDR, bx, by, 1, quality, flags, &K);
    if (e != ASTCENC_SUCCESS) return e;
    K.cw_r_weight = weight[0]; K.cw_g_weight = weight[1]; K.cw_b_weight = weight[2]; K.cw_a_weight = weight[3];
    if (alpha_radius) K.a_scale_radius = alpha_radius;
    K.lz_rdo_lambda = lambda; N = threads ? threads : 1;
    return astcenc_context_alloc(&K, N, &C, nullptr);
}

/* swizzle: four numbers, which of the picture's colors goes to red, green, blue, alpha (0 to 3; 4 nothing, 5 full) */
extern "C" int astc_pack(const uint8_t *rgba, size_t w, size_t h, const int *sw, uint8_t *out, size_t size) {
    void *slice = (void *)rgba; astcenc_image im; memset(&im, 0, sizeof im); im.dim_x = w; im.dim_y = h; im.dim_z = 1; im.data_type = ASTCENC_TYPE_U8; im.data = &slice;
    astcenc_swizzle z = {(astcenc_swz)sw[0], (astcenc_swz)sw[1], (astcenc_swz)sw[2], (astcenc_swz)sw[3]};
    std::atomic<int> bad{0}; std::vector<std::thread> T;
    for (unsigned i = 0; i < N; i++) T.emplace_back([&, i] { astcenc_error e = astcenc_compress_image(C, &im, &z, out, size, i); if (e != ASTCENC_SUCCESS) bad = e; });
    for (auto &t : T) t.join();
    astcenc_compress_reset(C); return bad;
}

extern "C" int astc_unpack(const uint8_t *in, size_t size, size_t w, size_t h, uint8_t *rgba) {
    void *slice = rgba; astcenc_image im; memset(&im, 0, sizeof im); im.dim_x = w; im.dim_y = h; im.dim_z = 1; im.data_type = ASTCENC_TYPE_U8; im.data = &slice;
    astcenc_swizzle z = {ASTCENC_SWZ_R, ASTCENC_SWZ_G, ASTCENC_SWZ_B, ASTCENC_SWZ_A};
    std::atomic<int> bad{0}; std::vector<std::thread> T;
    for (unsigned i = 0; i < N; i++) T.emplace_back([&, i] { astcenc_error e = astcenc_decompress_image(C, in, size, &im, &z, i); if (e != ASTCENC_SUCCESS) bad = e; });
    for (auto &t : T) t.join();
    astcenc_decompress_reset(C); return bad;
}

extern "C" void astc_close() { if (C) astcenc_context_free(C); C = nullptr; }
