#pragma once
/**
 * wedge_cull.hpp — Header-only C++17 Aperture Culling Library
 *
 * Generalized engineering implementation of the Upper Early & Dual amplitude-bound
 * aperture test for prescribed alternating reflections between two finite convex
 * planar mirrors (ordered span below pi, or separately unfolded parallel planes).
 *
 * Zero external dependencies. Drop into any ray tracer, acoustic simulator, or
 * radio propagation engine as a fast pre-occlusion aperture culling stage.
 */

#include <algorithm>
#include <cmath>
#include <utility>
#include <stdexcept>
#include <cstdint>
#include <vector>

namespace wedge {

struct Vec3 {
    double x, y, z;
};

struct Edge2D {
    // Half-plane inequality in local (r, Z) mirror coordinates: P*r + Q*Z <= H
    double P, Q, H;
    // Bitmask of which parity uses this edge: 1 = even (mirror 0), 2 = odd (mirror 1), 3 = both
    uint8_t parity_mask = 3;
};

struct CullingStats {
    uint64_t queries = 0;
    uint64_t passed = 0;
    uint64_t edge_checks = 0;
    uint64_t upper_shortcuts = 0;
    uint64_t lower_rejects = 0;
};

struct WedgeGeometry {
    double delta = 0.0;       // Wedge angle in radians (0 => parallel mirrors)
    double parallel_sep = 4.0;// Separation between parallel mirrors when delta == 0
    int max_k = 64;
    std::vector<Edge2D> edges;

    // Precomputed direction tables for delta > 0: e_j = (cos(j*delta), -sin(j*delta))
    std::vector<double> cos_tbl;
    std::vector<double> sin_tbl;
    double cos_delta = 1.0;
    double cos_2delta = 1.0;

    void prepare() {
        if(max_k<1 || !std::isfinite(delta) || delta<0 || !(parallel_sep>0) || !std::isfinite(parallel_sep))
            throw std::invalid_argument("invalid mirror parameters");
        cos_tbl.resize(max_k);
        sin_tbl.resize(max_k);
        if (delta > 0) {
            for (int j = 0; j < max_k; ++j) {
                double ang = j * delta;
                cos_tbl[j] = std::cos(ang);
                sin_tbl[j] = -std::sin(ang);
            }
            cos_delta = std::cos(delta);
            cos_2delta = std::cos(2.0 * delta);
        }
    }

    // Helper: create a rectangular mirror [rMin, rMax] x [-halfH, halfH] shared by both mirrors
    static WedgeGeometry make_rectangular(double delta_rad, double rMin, double rMax, double halfH,
                                          int max_k = 64, double parallel_sep = 4.0) {
        WedgeGeometry g;
        g.delta = delta_rad;
        g.parallel_sep = parallel_sep;
        g.max_k = max_k;
        g.edges = {
            {-1.0,  0.0, -rMin,  3}, // inner edge: r >= rMin
            { 1.0,  0.0,  rMax,  3}, // outer edge: r <= rMax
            { 0.0,  1.0,  halfH, 3}, // top edge:   Z <= halfH
            { 0.0, -1.0,  halfH, 3}  // bottom:     Z >= -halfH
        };
        g.prepare();
        return g;
    }

    // Helper: create from arbitrary CCW 2D polygon vertices (r, Z) for mirror 0 and mirror 1
    static void add_polygon_edges(std::vector<Edge2D>& out,
                                  const std::vector<std::pair<double, double>>& verts,
                                  uint8_t mask) {
        const size_t n = verts.size();
        for (size_t i = 0; i < n; ++i) {
            auto [r0, z0] = verts[i];
            auto [r1, z1] = verts[(i + 1) % n];
            // Outward normal for CCW polygon in (r, Z): (dz, -dr)
            double P = (z1 - z0);
            double Q = -(r1 - r0);
            double len = std::hypot(P, Q);
            if (len < 1e-12) continue;
            P /= len; Q /= len;
            double H = P * r0 + Q * z0;
            out.push_back({P, Q, H, mask});
        }
    }
};

// Reflect point P across plane containing z-axis at polar angle theta
inline Vec3 reflect_plane(const Vec3& P, double theta) {
    double nx = -std::sin(theta), ny = std::cos(theta);
    double d = P.x * nx + P.y * ny;
    return {P.x - 2.0 * d * nx, P.y - 2.0 * d * ny, P.z};
}

// Unfold point B across k alternating mirrors: M0 at angle 0, M1 at angle delta
inline Vec3 unfold_wedge(const Vec3& B, int k, double delta, int start_mirror) {
    Vec3 P = B;
    for (int i = k - 1; i >= 0; --i) {
        int m = (start_mirror + i) % 2;
        P = reflect_plane(P, m == 0 ? 0.0 : delta);
    }
    return P;
}

// Baseline: explicit per-crossing Plücker-equivalent edge test (alternating ends)
inline bool validate_scan(const WedgeGeometry& geom, const Vec3& A, const Vec3& Bp,
                             int k, CullingStats* st = nullptr) {
    if (st) st->queries++;
    if (k <= 0 || k > geom.max_k || geom.sin_tbl.size()<size_t(k) || geom.cos_tbl.size()<size_t(k)) return false;

    if (geom.delta == 0) {
        double dy = Bp.y - A.y;
        if (std::abs(dy) < 1e-12) return false;
        double dir = dy > 0.0 ? 1.0 : -1.0;
        for (int step = 0; step < k; ++step) {
            int j = (step % 2 == 0) ? (step >> 1) : (k - 1 - (step >> 1));
            double yPlane = dir * (j + 0.5) * geom.parallel_sep;
            double t = (yPlane - A.y) / dy;
            if (t <= 0.0 || t >= 1.0) return false;
            double r = A.x + t * (Bp.x - A.x);
            double Z = A.z + t * (Bp.z - A.z);
            uint8_t pm = (j % 2 == 0) ? 1 : 2;
            for (const auto& e : geom.edges) {
                if ((e.parity_mask & pm) == 0) continue;
                if (st) st->edge_checks++;
                if (e.P * r + e.Q * Z > e.H + 1e-11) return false;
            }
        }
        if (st) st->passed++;
        return true;
    }

    if ((k - 1) * geom.delta >= 3.14159265358979323846 - 1e-6) return false;
    double N = A.y * Bp.x - A.x * Bp.y;
    if (N <= 1e-11) return false;

    double a0 = A.y * geom.cos_tbl[0] - A.x * geom.sin_tbl[0];
    double b0 = Bp.x * geom.sin_tbl[0] - Bp.y * geom.cos_tbl[0];
    double aL = A.y * geom.cos_tbl[k - 1] - A.x * geom.sin_tbl[k - 1];
    double bL = Bp.x * geom.sin_tbl[k - 1] - Bp.y * geom.cos_tbl[k - 1];
    if (a0 <= 1e-11 || b0 <= 1e-11 || aL <= 1e-11 || bL <= 1e-11) return false;

    for (int step = 0; step < k; ++step) {
        int j = (step % 2 == 0) ? (step >> 1) : (k - 1 - (step >> 1));
        double c = geom.cos_tbl[j], s = geom.sin_tbl[j];
        double a = A.y * c - A.x * s;
        double b = Bp.x * s - Bp.y * c;
        double D = a + b;
        double r = N / D;
        double Z = (A.z * b + Bp.z * a) / D;
        uint8_t pm = (j % 2 == 0) ? 1 : 2;
        for (const auto& e : geom.edges) {
            if ((e.parity_mask & pm) == 0) continue;
            if (st) st->edge_checks++;
            if (e.P * r + e.Q * Z > e.H + 1e-11) return false;
        }
    }
    if (st) st->passed++;
    return true;
}

// Fast method: Upper Early (Theorem 1 + Convexity + Theorem 3 amplitude bounds)
inline bool validate_upper_early(const WedgeGeometry& geom, const Vec3& A, const Vec3& Bp,
                                 int k, CullingStats* st = nullptr, bool enable_lower_reject = true) {
    if (st) st->queries++;
    if (k <= 0 || k > geom.max_k || geom.sin_tbl.size()<size_t(k) || geom.cos_tbl.size()<size_t(k)) return false;

    // Parallel mirror limit (delta == 0): affine coordinates => endpoints suffice
    if (geom.delta == 0) {
        double dy = Bp.y - A.y;
        if (std::abs(dy) < 1e-12) return false;
        double dir = dy > 0.0 ? 1.0 : -1.0;
        double t0 = (dir * 0.5 * geom.parallel_sep - A.y) / dy;
        double tL = (dir * (k - 0.5) * geom.parallel_sep - A.y) / dy;
        if (t0 <= 0.0 || t0 >= 1.0 || tL <= 0.0 || tL >= 1.0) return false;

        // Each parity has its own first and last crossing.
        for (const auto& e : geom.edges) {
            int first=e.parity_mask==2 ? 1 : 0;
            int stride=e.parity_mask==3 ? 1 : 2;
            if(first>=k) continue;
            int last=first+((k-1-first)/stride)*stride;
            auto outside=[&](int j){
                const double t=(dir*(j+0.5)*geom.parallel_sep-A.y)/dy;
                if(st) ++st->edge_checks;
                return e.P*(A.x+t*(Bp.x-A.x))+e.Q*(A.z+t*(Bp.z-A.z))>e.H+1e-11;
            };
            if(outside(first)||(last!=first && outside(last))) return false;
        }
        if(st) ++st->passed;
        return true;
    }

    if ((k - 1) * geom.delta >= 3.14159265358979323846 - 1e-6) return false;
    double N = A.y * Bp.x - A.x * Bp.y;
    if (N <= 1e-11) return false;

    double a0 = A.y * geom.cos_tbl[0] - A.x * geom.sin_tbl[0];
    double b0 = Bp.x * geom.sin_tbl[0] - Bp.y * geom.cos_tbl[0];
    double aL = A.y * geom.cos_tbl[k - 1] - A.x * geom.sin_tbl[k - 1];
    double bL = Bp.x * geom.sin_tbl[k - 1] - Bp.y * geom.cos_tbl[k - 1];
    if (a0 <= 1e-11 || b0 <= 1e-11 || aL <= 1e-11 || bL <= 1e-11) return false;

    const double wy_zv = Bp.z * A.y - A.z * Bp.y;
    const double zu_xw = A.z * Bp.x - A.x * Bp.z;
    const double y_v   = A.y - Bp.y;
    const double u_x   = Bp.x - A.x;

    for (const auto& e : geom.edges) {
        // Index subset J = {j0 + stride * i}
        int j0 = (e.parity_mask == 2) ? 1 : 0;
        int stride = (e.parity_mask == 3) ? 1 : 2;
        if (j0 >= k) continue;
        int jLast = j0 + ((k - 1 - j0) / stride) * stride;

        double PN = e.P * N;
        double U  = e.Q * wy_zv - (e.H + 1e-11) * y_v;
        double V  = e.Q * zu_xw - (e.H + 1e-11) * u_x;

        // Theorem 3 Upper Early: before evaluating endpoints!
        if (e.P < 0.0) {
            double T = -PN;
            double R2 = U * U + V * V;
            double T2 = T * T;
            // Empirical binary64 margin
            double tol2 = 1e-10 * (R2 + T2 + 1.0);
            if (T > 0.0 && (T2 - R2) > tol2) {
                if (st) st->upper_shortcuts++;
                continue; // Entire edge family skipped using the upper bound.
            }
        }

        // Check extreme crossings j0 and jLast
        if (st) st->edge_checks++;
        double F0 = PN + U * geom.cos_tbl[j0] + V * geom.sin_tbl[j0];
        if (F0 > 0.0) return false;
        if (jLast == j0) continue;

        if (st) st->edge_checks++;
        double FL = PN + U * geom.cos_tbl[jLast] + V * geom.sin_tbl[jLast];
        if (FL > 0.0) return false;

        // Convexity shortcut for P >= 0 (or <= 2 samples)
        if (e.P >= 0.0 || (jLast - j0) <= stride) continue;

        // Derivative bracket for P < 0: g'(theta) = U*sin_tbl - V*cos_tbl
        // Note: sin_tbl[j] = -sin(j*delta), so g'(j*delta) = -U*sin(j*delta) - V*cos(j*delta) = U*sin_tbl[j] - V*cos_tbl[j]
        double gp0 = U * geom.sin_tbl[j0]    - V * geom.cos_tbl[j0];
        double gpL = U * geom.sin_tbl[jLast] - V * geom.cos_tbl[jLast];
        if (gp0 <= 0.0 || gpL >= 0.0) continue; // No interior peak

        // Optional Theorem 3 lower bound rejection under derivative bracket
        if (enable_lower_reject) {
            double T = -PN;
            double R2 = U * U + V * V;
            double T2 = T * T;
            double cosD = (stride == 1) ? geom.cos_delta : geom.cos_2delta;
            double tol2 = 1e-10 * (R2 + T2 + 1.0);
            if (R2 * (1.0 + cosD) - 2.0 * T2 > tol2) {
                if (st) st->lower_rejects++;
                return false;
            }
        }

        // Sign bisection on derivative
        int lo = 0, hi = (jLast - j0) / stride;
        while (hi - lo > 1) {
            int mid = (lo + hi) >> 1;
            int jm = j0 + mid * stride;
            double gp = U * geom.sin_tbl[jm] - V * geom.cos_tbl[jm];
            if (gp > 0.0) lo = mid; else hi = mid;
        }
        int j1 = j0 + lo * stride;
        int j2 = j0 + hi * stride;
        if (st) st->edge_checks += 2;
        if (PN + U * geom.cos_tbl[j1] + V * geom.sin_tbl[j1] > 0.0) return false;
        if (PN + U * geom.cos_tbl[j2] + V * geom.sin_tbl[j2] > 0.0) return false;
    }

    if (st) st->passed++;
    return true;
}

} // namespace wedge
