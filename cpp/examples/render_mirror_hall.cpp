/**
 * render_mirror_hall.cpp — End-to-End 3D Mirror Hall Renderer using wedge_cull.hpp
 *
 * Renders a 1280x720 3D scene with two finite planar mirrors forming a wedge,
 * glowing orbs, a studio grid floor, and a matte 3D occluder sphere.
 *
 * For diffuse surfaces (floor + occluder), computes deterministic high-order
 * specular-indirect lighting from virtual unfolded lights (k = 1..max_k) using
 * wedge::validate_scan vs wedge::validate_upper_early as the pre-occlusion
 * aperture culling stage, then verifies pixel-for-pixel equivalence and reports
 * end-to-end render times.
 */

#include "../include/wedge_cull.hpp"

#include <chrono>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <vector>

using namespace wedge;

static inline double dot3(Vec3 a, Vec3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static inline Vec3 add3(Vec3 a, Vec3 b) { return {a.x+b.x, a.y+b.y, a.z+b.z}; }
static inline Vec3 sub3(Vec3 a, Vec3 b) { return {a.x-b.x, a.y-b.y, a.z-b.z}; }
static inline Vec3 mul3(Vec3 a, double s) { return {a.x*s, a.y*s, a.z*s}; }
static inline Vec3 cross3(Vec3 a, Vec3 b) {
    return {a.y*b.z - a.z*b.y, a.z*b.x - a.x*b.z, a.x*b.y - a.y*b.x};
}
static inline Vec3 norm3(Vec3 v) {
    double l = std::sqrt(dot3(v, v));
    return l > 1e-12 ? mul3(v, 1.0 / l) : Vec3{0, 0, 1};
}

static inline double hit_sphere(Vec3 ro, Vec3 rd, Vec3 c, double rad) {
    Vec3 oc = sub3(ro, c);
    double b = dot3(oc, rd);
    double cc = dot3(oc, oc) - rad * rad;
    double disc = b * b - cc;
    if (disc < 0.0) return -1.0;
    double t = -b - std::sqrt(disc);
    return t > 1e-4 ? t : -1.0;
}

struct MirrorHit {
    bool hit = false;
    double t = 1e9;
    Vec3 p{0, 0, 0};
    double border = 1.0;
};

static inline MirrorHit hit_wedge_mirror(Vec3 ro, Vec3 rd, double angle,
                                         double rMin, double rMax, double halfH) {
    double nx = -std::sin(angle), ny = std::cos(angle);
    double denom = rd.x * nx + rd.y * ny;
    if (std::abs(denom) < 1e-7) return {};
    double t = -(ro.x * nx + ro.y * ny) / denom;
    if (t <= 1e-4) return {};
    Vec3 p = add3(ro, mul3(rd, t));
    if (std::abs(p.z) > halfH) return {};
    double r = p.x * std::cos(angle) + p.y * std::sin(angle);
    if (r < rMin || r > rMax) return {};
    double bd = std::min({r - rMin, rMax - r, halfH - std::abs(p.z)});
    return {true, t, p, bd};
}

struct VirtualLight {
    int k;
    int start_mirror;
    Vec3 Bp;
    Vec3 color;
    double power;
};

// Render full 1280x720 frame; returns wall time in ms and fills RGB buffer + stats
double render_frame(int W, int H, const WedgeGeometry& geom,
                    double delta, double rMin, double rMax, double halfH,
                    int max_light_k, bool use_upper_early,
                    std::vector<uint8_t>& rgb, CullingStats& stats) {
    rgb.assign(W * H * 3, 0);
    stats = {};

    const double mid = delta * 0.5;
    const Vec3 target{3.4 * std::cos(mid), 3.4 * std::sin(mid), -0.05};
    const Vec3 orb1{3.2 * std::cos(mid * 0.65), 3.2 * std::sin(mid * 0.65),  0.48};
    const Vec3 orb2{5.0 * std::cos(mid * 1.35), 5.0 * std::sin(mid * 1.35), -0.35};
    const Vec3 occ {4.1 * std::cos(mid * 1.00), 4.1 * std::sin(mid * 1.00), -0.15};
    const double occR = 0.42;

    // Camera positioned at the wide opening of the wedge looking inward toward the axis
    const double camYaw = mid + 0.03;
    const double camPitch = 0.10;
    const double camDist = 6.8;
    const Vec3 camPos{
        target.x + camDist * std::cos(camPitch) * std::cos(camYaw),
        target.y + camDist * std::cos(camPitch) * std::sin(camYaw),
        target.z + camDist * std::sin(camPitch)
    };
    const Vec3 fwd = norm3(sub3(target, camPos));
    const Vec3 right = norm3(cross3(fwd, {0, 0, 1}));
    const Vec3 up = cross3(right, fwd);
    const double fovScale = 0.58;
    const double aspect = double(W) / double(H);

    // Precompute unfolded virtual lights for deterministic specular-indirect NEE
    std::vector<VirtualLight> vlights;
    const double refl = 0.92;
    for (int k = 1; k <= max_light_k; ++k) {
        if ((k - 1) * delta >= 3.14159265358979323846 - 0.06) break;
        double atten = std::pow(refl, k);
        vlights.push_back({k, 0, unfold_wedge(orb1, k, delta, 0), {1.0, 0.68, 0.30}, 1.8 * atten});
        vlights.push_back({k, 0, unfold_wedge(orb2, k, delta, 0), {0.22, 0.90, 0.80}, 1.5 * atten});
    }

    auto t0 = std::chrono::high_resolution_clock::now();

    for (int py = 0; py < H; ++py) {
        double ndcY = (1.0 - 2.0 * (py + 0.5) / H) * fovScale;
        for (int px = 0; px < W; ++px) {
            double ndcX = (2.0 * (px + 0.5) / W - 1.0) * fovScale * aspect;
            Vec3 rd = norm3(add3(fwd, add3(mul3(right, ndcX), mul3(up, ndcY))));
            Vec3 ro = camPos;

            Vec3 col{0, 0, 0};
            double throughput = 1.0;

            for (int bounce = 0; bounce <= 24; ++bounce) {
                double bestT = 1e9;
                int hitType = 0; // 1=m0, 2=m1, 3=orb1, 4=orb2, 5=occ, 6=floor
                Vec3 hitP{0, 0, 0};
                double border = 1.0;

                auto h0 = hit_wedge_mirror(ro, rd, 0.0, rMin, rMax, halfH);
                if (h0.hit && h0.t < bestT) { bestT = h0.t; hitType = 1; hitP = h0.p; border = h0.border; }
                auto h1 = hit_wedge_mirror(ro, rd, delta, rMin, rMax, halfH);
                if (h1.hit && h1.t < bestT) { bestT = h1.t; hitType = 2; hitP = h1.p; border = h1.border; }

                double tO1 = hit_sphere(ro, rd, orb1, 0.34);
                if (tO1 > 0 && tO1 < bestT) { bestT = tO1; hitType = 3; }
                double tO2 = hit_sphere(ro, rd, orb2, 0.28);
                if (tO2 > 0 && tO2 < bestT) { bestT = tO2; hitType = 4; }
                double tOcc = hit_sphere(ro, rd, occ, occR);
                if (tOcc > 0 && tOcc < bestT) { bestT = tOcc; hitType = 5; }

                if (rd.z < -1e-5) {
                    double tf = (-halfH - ro.z) / rd.z;
                    if (tf > 1e-4 && tf < bestT && tf < 36.0) { bestT = tf; hitType = 6; }
                }

                if (hitType == 0) {
                    double sky = std::max(0.0, 0.5 + 0.5 * rd.z);
                    col = add3(col, mul3({0.04 + 0.07*sky, 0.07 + 0.11*sky, 0.11 + 0.17*sky}, throughput));
                    break;
                }
                if (hitType == 3) {
                    Vec3 hp = add3(ro, mul3(rd, bestT));
                    Vec3 n = norm3(sub3(hp, orb1));
                    double rim = 0.70 + 0.45 * std::abs(dot3(n, rd));
                    col = add3(col, mul3({1.0*rim, 0.68*rim, 0.28*rim}, throughput));
                    break;
                }
                if (hitType == 4) {
                    Vec3 hp = add3(ro, mul3(rd, bestT));
                    Vec3 n = norm3(sub3(hp, orb2));
                    double rim = 0.70 + 0.45 * std::abs(dot3(n, rd));
                    col = add3(col, mul3({0.22*rim, 0.90*rim, 0.80*rim}, throughput));
                    break;
                }
                if (hitType == 5 || hitType == 6) {
                    Vec3 hp = add3(ro, mul3(rd, bestT));
                    Vec3 n = (hitType == 5) ? norm3(sub3(hp, occ)) : Vec3{0, 0, 1};
                    Vec3 albedo{0.18, 0.22, 0.27};
                    if (hitType == 6) {
                        double gx = std::abs(std::fmod(std::fmod(hp.x, 1.0) + 1.0, 1.0) - 0.5);
                        double gy = std::abs(std::fmod(std::fmod(hp.y, 1.0) + 1.0, 1.0) - 0.5);
                        double grid = (gx > 0.47 || gy > 0.47) ? 1.0 : 0.0;
                        double fade = std::exp(-bestT * 0.065);
                        albedo = {(0.06 + 0.16*grid)*fade, (0.10 + 0.24*grid)*fade, (0.13 + 0.25*grid)*fade};
                    }

                    // Direct illumination from the 2 physical orbs
                    Vec3 rad = mul3(albedo, 0.22);
                    for (int li = 0; li < 2; ++li) {
                        Vec3 lp = (li == 0) ? orb1 : orb2;
                        Vec3 lc = (li == 0) ? Vec3{1.0, 0.68, 0.30} : Vec3{0.22, 0.90, 0.80};
                        Vec3 toL = sub3(lp, hp);
                        double d2 = dot3(toL, toL);
                        double d = std::sqrt(d2);
                        Vec3 ldir = mul3(toL, 1.0 / d);
                        double ndl = std::max(0.0, dot3(n, ldir));
                        if (ndl > 0.0) {
                            // Occlusion check against matte sphere if shading floor
                            bool blocked = (hitType == 6) && (hit_sphere(add3(hp, mul3(n, 1e-3)), ldir, occ, occR) > 0 &&
                                                              hit_sphere(add3(hp, mul3(n, 1e-3)), ldir, occ, occR) < d);
                            if (!blocked) {
                                double att = 2.4 / (1.0 + 0.35 * d2);
                                rad = add3(rad, {albedo.x*lc.x*ndl*att, albedo.y*lc.y*ndl*att, albedo.z*lc.z*ndl*att});
                            }
                        }
                    }

                    // Deterministic high-order specular-indirect lighting via virtual unfolded lights!
                    // Only run on primary diffuse hits inside the wedge (bounce == 0) to keep 1280x720 crisp & fast
                    if (bounce == 0 && hp.y > 0.0 && (-std::sin(delta)*hp.x + std::cos(delta)*hp.y) < 0.0) {
                        for (const auto& vl : vlights) {
                            bool pass = use_upper_early
                                ? validate_upper_early(geom, hp, vl.Bp, vl.k, &stats, true)
                                : validate_scan(geom, hp, vl.Bp, vl.k, &stats);
                            if (!pass) continue;
                            Vec3 toV = sub3(vl.Bp, hp);
                            double d2 = dot3(toV, toV);
                            double d = std::sqrt(d2);
                            double ndl = std::max(0.0, dot3(n, mul3(toV, 1.0 / d)));
                            if (ndl > 0.0) {
                                double att = vl.power / (1.5 + 0.22 * d2);
                                rad = add3(rad, {albedo.x*vl.color.x*ndl*att,
                                                 albedo.y*vl.color.y*ndl*att,
                                                 albedo.z*vl.color.z*ndl*att});
                            }
                        }
                    }

                    col = add3(col, mul3(rad, throughput));
                    break;
                }

                // Mirror hit (1 or 2)
                if (border < 0.065) {
                    Vec3 edgeCol = (hitType == 1) ? Vec3{0.18, 0.76, 0.68} : Vec3{0.28, 0.85, 0.78};
                    col = add3(col, mul3(edgeCol, throughput));
                    break;
                }
                double ang = (hitType == 1) ? 0.0 : delta;
                double nx = -std::sin(ang), ny = std::cos(ang);
                double dd = rd.x * nx + rd.y * ny;
                rd = {rd.x - 2.0 * dd * nx, rd.y - 2.0 * dd * ny, rd.z};
                ro = add3(hitP, mul3(rd, 1e-3));
                throughput *= refl;
                col = add3(col, mul3({0.012, 0.028, 0.036}, throughput));
            }

            // Tone mapping (Reinhard) + gamma
            auto tonemap = [](double v) -> uint8_t {
                v = v / (1.0 + v);
                v = std::pow(std::max(0.0, std::min(1.0, v)), 1.0 / 2.2);
                return static_cast<uint8_t>(std::round(v * 255.0));
            };
            size_t idx = (size_t(py) * W + px) * 3;
            rgb[idx]     = tonemap(col.x);
            rgb[idx + 1] = tonemap(col.y);
            rgb[idx + 2] = tonemap(col.z);
        }
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    return std::chrono::duration<double, std::milli>(t1 - t0).count();
}

int main() {
    const int W = 1280, H = 720;
    const double delta = 20.0 * 3.14159265358979323846 / 180.0; // 20-degree wedge
    const double rMin = 1.1, rMax = 7.6, halfH = 2.3;
    const int max_light_k = 8; // 8 bounces * 20 deg = 140 deg < 180 deg

    WedgeGeometry geom = WedgeGeometry::make_rectangular(delta, rMin, rMax, halfH, 16);

    std::vector<uint8_t> rgb_plucker, rgb_early;
    CullingStats st_plucker, st_early;

    // Warmup tiny run not needed for single 1280x720 frame, run both cleanly
    double ms_plucker = render_frame(W, H, geom, delta, rMin, rMax, halfH, max_light_k, false, rgb_plucker, st_plucker);
    double ms_early   = render_frame(W, H, geom, delta, rMin, rMax, halfH, max_light_k, true,  rgb_early,   st_early);

    // Pixel-by-pixel verification
    int max_diff = 0;
    uint64_t diff_pixels = 0;
    for (size_t i = 0; i < rgb_plucker.size(); ++i) {
        int d = std::abs(int(rgb_plucker[i]) - int(rgb_early[i]));
        if (d > 0) diff_pixels++;
        if (d > max_diff) max_diff = d;
    }

    // Save PPM
    std::ofstream ofs("mirror_hall_1280x720.ppm", std::ios::binary);
    ofs << "P6\n" << W << " " << H << "\n255\n";
    ofs.write(reinterpret_cast<const char*>(rgb_early.data()), rgb_early.size());
    ofs.close();

    std::printf("=== End-to-End 3D Mirror Hall Renderer (1280x720, delta=20 deg, k=1..%d NEE) ===\n", max_light_k);
    std::printf("Direct scan : %7.2f ms | queries=%llu | passed=%llu | edge_checks=%llu\n",
                ms_plucker, (unsigned long long)st_plucker.queries,
                (unsigned long long)st_plucker.passed, (unsigned long long)st_plucker.edge_checks);
    std::printf("Dual early  : %7.2f ms | queries=%llu | passed=%llu | edge_checks=%llu | upper_shortcuts=%llu\n",
                ms_early, (unsigned long long)st_early.queries,
                (unsigned long long)st_early.passed, (unsigned long long)st_early.edge_checks,
                (unsigned long long)st_early.upper_shortcuts);
    std::printf("Edge checks reduced : %.2f%%\n",
                100.0 * (1.0 - double(st_early.edge_checks) / double(st_plucker.edge_checks)));
    std::printf("Single-pair ratio   : %.2fx\n", ms_plucker / ms_early);
    std::printf("Pixel verification  : max_channel_diff=%d, diff_channels=%llu (0 = exact match)\n",
                max_diff, (unsigned long long)diff_pixels);
    return !ofs || diff_pixels || st_plucker.passed!=st_early.passed ? 1 : 0;
}
