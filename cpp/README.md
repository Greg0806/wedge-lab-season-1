# Experimental C++17 aperture checks

These examples adapt a Gemini-assisted prototype. The supplied segment must already be unfolded. The library tests prescribed crossings, not path discovery or full visibility. Only standard C++17 headers are needed.

From this directory, use a C++17 compiler such as GCC. On Windows with MinGW use the same build commands and run the resulting .exe files.

    g++ -std=c++17 -O3 -ffp-contract=off tests/check.cpp -o check
    g++ -std=c++17 -O3 -ffp-contract=off examples/render_mirror_hall.cpp -o hall
    g++ -std=c++17 -O3 -ffp-contract=off examples/synth_echo.cpp -o echo_demo
    ./check
    ./hall
    ./echo_demo

- The renderer writes a PPM file. Primary visibility uses ordinary ray intersections. The two checks differ only for virtual light connections at eligible primary diffuse hits, with orders 1–8 starting at wall 0. These connections do not test all intervening occlusion. Image equality checks consistency, not physical accuracy. A single fixed-order timing pair is diagnostic only.
- The audio demo writes a synthetic clap with illustrative delayed taps. It tests 64 orders starting at wall 0 and accepts 57. The timed loop repeats the identical scene 10,000 times, including unfolding, excluding audio synthesis and file output. The source and receiver have different heights. This edition uses their 3D distance. No claim is made about calibrated room acoustics.
- Direct scan explicitly intersects each unfolded plane. The fast variant uses both upper and lower bounds by default. Edge counters count selected residual evaluations, not all arithmetic operations or GPU time.

## Input contract

Use finite scene-scale values. Call prepare() after setting the geometry, and again after changing the angle or table size. Use strictly convex or convex CCW aperture vertices without duplicate edges. The caller verifies orientation and convexity. Masks 1, 2, 3 select even, odd or all zero-based crossing indices. For a wedge the first mirror must be at angle zero, with crossings in clockwise order. Only spans (k−1)δ below π−0.000001 and non-grazing endpoints are admitted. Reframe the geometry and swap mirror masks if starting on the other wall. For parallel walls use delta=0, a positive separation and a separately unfolded endpoint. Do not use unfold_wedge for parallel planes. The caller supplies the intended crossing count. The binary64 bands are empirical. No exact fallback is provided here.

## 中文提示

此目录是第一季实验示例。运行测试后再运行镜厅和回声程序。镜厅仅在部分虚拟光源连接上切换算法，不是整帧光追替换。音频演示只计算一种起始墙，计时不含音频合成。边框检查减少量不能当成实际加速比。代码不自动安装软件。
