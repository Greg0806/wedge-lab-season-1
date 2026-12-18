// Illustrative taps for one starting wall. Only the repeated geometry loop is timed.
#include "../include/wedge_cull.hpp"

#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <vector>

using namespace wedge;

static void write_wav_stereo(const char* path, const std::vector<float>& L, const std::vector<float>& R, int sr) {
    uint32_t num_samples = static_cast<uint32_t>(L.size());
    uint32_t data_bytes = num_samples * 4; // 2 channels * 16-bit
    uint32_t riff_size = 36 + data_bytes;

    std::ofstream f(path, std::ios::binary);
    auto w32 = [&](uint32_t v) { f.write(reinterpret_cast<const char*>(&v), 4); };
    auto w16 = [&](uint16_t v) { f.write(reinterpret_cast<const char*>(&v), 2); };

    f.write("RIFF", 4); w32(riff_size); f.write("WAVE", 4);
    f.write("fmt ", 4); w32(16); w16(1); w16(2); w32(sr); w32(sr * 4); w16(4); w16(16);
    f.write("data", 4); w32(data_bytes);

    for (uint32_t i = 0; i < num_samples; ++i) {
        auto clamp16 = [](float x) -> int16_t {
            x = std::max(-1.0f, std::min(1.0f, x));
            return static_cast<int16_t>(std::round(x * 32767.0f));
        };
        int16_t sl = clamp16(L[i]), sr_s = clamp16(R[i]);
        f.write(reinterpret_cast<const char*>(&sl), 2);
        f.write(reinterpret_cast<const char*>(&sr_s), 2);
    }
}

int main() {
    const double delta = 2.5 * 3.14159265358979323846 / 180.0; // 2.5 deg acoustic wedge (supports k up to 64, span 157.5 deg < 180 deg)
    const double rMin = 2.0, rMax = 14.0, halfH = 3.5;
    const int max_k = 64;
    const double c_sound = 343.0;
    const double refl = 0.90;

    WedgeGeometry geom = WedgeGeometry::make_rectangular(delta, rMin, rMax, halfH, max_k);
    const Vec3 S{5.5 * std::cos(delta * 0.35), 5.5 * std::sin(delta * 0.35), 0.2};
    const Vec3 L_pos{8.2 * std::cos(delta * 0.65), 8.2 * std::sin(delta * 0.65), -0.1};

    // Benchmark 10,000 batch evaluations (identical fixed source and listener)
    const int repeats = 10000;
    CullingStats st_plucker, st_early;

    auto t0 = std::chrono::high_resolution_clock::now();
    for (int r = 0; r < repeats; ++r) {
        for (int k = 1; k <= max_k; ++k) {
            Vec3 Bp = unfold_wedge(S, k, delta, 0);
            validate_scan(geom, L_pos, Bp, k, &st_plucker);
        }
    }
    auto t1 = std::chrono::high_resolution_clock::now();
    for (int r = 0; r < repeats; ++r) {
        for (int k = 1; k <= max_k; ++k) {
            Vec3 Bp = unfold_wedge(S, k, delta, 0);
            validate_upper_early(geom, L_pos, Bp, k, &st_early, true);
        }
    }
    auto t2 = std::chrono::high_resolution_clock::now();

    double ms_plucker = std::chrono::duration<double, std::milli>(t1 - t0).count();
    double ms_early   = std::chrono::duration<double, std::milli>(t2 - t1).count();

    // Synthesize stereo 44.1 kHz WAV of a handclap convolved with validated echoes
    const int sr = 44100;
    const int dur_samples = sr * 2; // 2 seconds
    std::vector<float> outL(dur_samples, 0.0f), outR(dur_samples, 0.0f);

    // Dry clap (0.06 s)
    const int clap_len = int(sr * 0.06);
    std::vector<float> dry(clap_len);
    uint32_t rng = 123456789u;
    for (int i = 0; i < clap_len; ++i) {
        rng = rng * 1664525u + 1013904223u;
        float noise = (float(rng >> 8) / 16777216.0f) * 2.0f - 1.0f;
        double t = double(i) / sr;
        dry[i] = float(noise * std::exp(-t * 48.0) * 0.8);
    }

    // Add direct sound + all validated echoes
    auto add_tap = [&](double delay_s, double gain, double pan) {
        int start = int(delay_s * sr);
        float gL = float(gain * std::cos((pan + 1.0) * 3.14159265358979323846 * 0.25));
        float gR = float(gain * std::sin((pan + 1.0) * 3.14159265358979323846 * 0.25));
        for (int i = 0; i < clap_len && start + i < dur_samples; ++i) {
            outL[start + i] += dry[i] * gL;
            outR[start + i] += dry[i] * gR;
        }
    };

    double d0 = std::hypot(L_pos.x - S.x, L_pos.y - S.y, L_pos.z - S.z);
    add_tap(d0 / c_sound, 1.0 / std::max(0.8, d0), 0.0);

    int valid_echoes = 0;
    for (int k = 1; k <= max_k; ++k) {
        Vec3 Bp = unfold_wedge(S, k, delta, 0);
        const bool valid=validate_upper_early(geom,L_pos,Bp,k,nullptr,true);
        if(valid!=validate_scan(geom,L_pos,Bp,k)) return 2;
        if(valid) {
            valid_echoes++;
            double d = std::hypot(L_pos.x - Bp.x, L_pos.y - Bp.y, L_pos.z - Bp.z);
            double pan = std::max(-0.85, std::min(0.85, (Bp.y - L_pos.y) / std::max(1.0, d)));
            add_tap(d / c_sound, std::pow(refl, k) / std::max(0.8, d), pan);
        }
    }

    // Normalize
    float peak = 1e-6f;
    for (int i = 0; i < dur_samples; ++i) peak = std::max({peak, std::abs(outL[i]), std::abs(outR[i])});
    for (int i = 0; i < dur_samples; ++i) { outL[i] *= 0.85f / peak; outR[i] *= 0.85f / peak; }
    write_wav_stereo("dual_wall_echo.wav", outL, outR, sr);

    std::printf("=== Echo candidate check (delta=2.5 deg, k=1..%d, %d repeats) ===\n", max_k, repeats);
    std::printf("Direct scan : %7.2f ms | queries=%llu | passed=%llu | edge_checks=%llu\n",
                ms_plucker, (unsigned long long)st_plucker.queries,
                (unsigned long long)st_plucker.passed, (unsigned long long)st_plucker.edge_checks);
    std::printf("Dual early  : %7.2f ms | queries=%llu | passed=%llu | edge_checks=%llu | upper_shortcuts=%llu\n",
                ms_early, (unsigned long long)st_early.queries,
                (unsigned long long)st_early.passed, (unsigned long long)st_early.edge_checks,
                (unsigned long long)st_early.upper_shortcuts);
    std::printf("Edge checks reduced : %.2f%%\n",
                100.0 * (1.0 - double(st_early.edge_checks) / double(st_plucker.edge_checks)));
    std::printf("Batch speedup       : %.2fx\n", ms_plucker / ms_early);
    std::printf("Synthesized WAV     : dual_wall_echo.wav (%d validated echoes, 44.1 kHz stereo)\n", valid_echoes);
    return 0;
}
