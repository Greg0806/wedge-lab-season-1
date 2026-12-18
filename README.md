# Wedge Lab

[简体中文](README.zh-CN.md) · Interactive computational geometry · JavaScript · No dependencies

![A six-reflection path between two mirrors and the same path unfolded into a line, viewed from above](assets/path.svg)

**Can we tell whether a path hits every mirror without testing every crossing against every edge?** Wedge Lab lets you move two endpoints in 3D, unfold a reflected path into a line, and replay four ways of checking finite mirror boundaries.

I started with a riverbank puzzle in middle school. Could I construct the shortest route via the bank while drawing on just one side? That question led me to a different problem in three dimensions. Given a sequence of reflections, how much work does it take to verify the path?

## Season 1 · MIT

- **[Interactive geometry](docs/index.html)** · Open locally and step through one path.
- **[Mirror gallery](renderer/Wedge_Render_39.html)** · Render the same scene with three algorithms and compare pixels.
- **[Experimental C++17 examples](cpp/README.md)** · Test an aperture header, render a mirror hall and synthesize an illustrative echo.
- **[Research snapshot](research/README.md)** · Read the [paper](research/paper/reflection_38.pdf) and repeat the mathematical checks.

![A CPU-rendered mirror hall with reflected lights](assets/hall.png)

The browser renderer and the C++ scene use different workloads. Reported speedups are specific to their baselines. [MIT license](LICENSE).

## Try it locally

Download and extract the repository. Open [docs/index.html](docs/index.html) in a browser. No server, build step or GPU is required. Choose **中文** or **English** in the header. A language switch pauses the replay and preserves its position.

1. Choose **Inner miss** and then **Unfold**. The endpoints pass but intermediate crossings fall inside the gap.
2. Go to **Algorithms**, select **64 hits** and **Support**, then step through the shrinking search interval.
3. Choose **Upper Early** and select **Finish**. The inner row clears in one amplitude test.
4. Try **Interior miss**. The first violation along the path is crossing 12. The search can reject the path at crossing 32 without locating the earliest violation.

## What the replay counts

For the 64-hit rectangular example, an edge check tests one crossing against one boundary.

| Method | Edge checks | Additional tests |
| --- | ---: | --- |
| Plücker | 256 | Direct line tests in alternating endpoint order |
| Convex | 70 | Convexity skips three edge interiors |
| Support | 10 | 8 slope evaluations |
| Upper Early | 6 | 1 amplitude comparison |

The browser draws every crossing so you can inspect it. Counts describe the replayed decision procedure. They do not measure rendering time.

## Why the shortcut works

Unfolding turns each repeated edge into a sampled inequality of the form

$$U\cos\theta - V\sin\theta \le T.$$

When the threshold is positive, the amplitude $R=\sqrt{U^2+V^2}$ certifies the whole family whenever $R\le T$. An inconclusive upper test requires further checks. A lower bound based on the nearest angular sample needs a verified interior peak. The demo displays the lower bound in the geometry panel. Upper Early in the replay uses only the upper bound before falling back to search.

## Recorded GPU experiments

These [resident timings](data/GPU_21B.csv) and [adaptive selection results](data/GPU_22B.csv) come from separate CUDA experiments on an RTX 5070 Laptop GPU using octagonal and triangular panels.

- Upper Early beat Support in **151 of 180** groups. The median of within-group Support / Upper Early time ratios was **1.443**.
- The selector matched the fastest fixed method in **176 of 216** mixed groups. With selection costs included, it beat fixed Upper Early in **41** groups.

The tables contain aggregates. This repository reproduces the interactive demonstration and geometric checks. The research snapshot includes selected code and the draft. Raw timing archives are excluded. The measurements cover prepared paths on one device.

## Check the implementation

Run `node test.js` with Node.js 22 or newer. No packages are required.

- 5,025 geometry cases with 31,050 candidate reflections
- 18,900 comparisons between the replay and the direct geometric decision
- 60 pairs of English and Chinese traces checked for identical numerical decisions

[geometry.js](docs/geometry.js) computes the path. [trace.js](docs/trace.js) records the four decision procedures. [player.js](docs/player.js) renders the event sequence. [language.js](docs/language.js) handles the language preference.

## Scope and status

This educational model uses rectangular mirrors and double precision. It does not discover paths, test unrelated occluders or provide an exact arithmetic fallback. AI tools assisted with coding, analysis and writing. Code and documentation are available under the MIT license.
