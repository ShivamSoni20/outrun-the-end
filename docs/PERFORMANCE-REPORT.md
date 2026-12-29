# Phase 3 performance report

## Measurement method

Measurements use installed Chrome in headless mode against the local production preview. The capture script samples animation frames for two seconds at each requested viewport and records WebGL renderer information and scene counters. The route driver records counters and frame time during actual keyboard play. These short samples are sensitive to host load and browser scheduling. They do not establish physical-device performance.

The baseline garage sample and renderer information are in the [baseline audit](PHASE-3-BASELINE-AUDIT.md). Production measurements are stored in [the capture directory](../artifacts/phase3-screenshots/production/measurements.json).

The host reported Windows x64 and an Intel Core i5-12450H. Headless Chrome 159 reported ANGLE, Intel UHD Graphics, D3D11 and WebGL 2. The following are two-second garage samples with automatic quality.

| Viewport | FPS | Frame p95 | Draw calls | Triangles | Console errors |
|---|---:|---:|---:|---:|---:|
| 1920 × 1080 | 60.0 | 16.8 ms | 100 | 108,008 | 0 |
| 1440 × 900 | 60.4 | 16.8 ms | 100 | 108,008 | 0 |
| 1280 × 720 | 59.7 | 16.8 ms | 100 | 108,008 | 0 |
| 844 × 390 | 60.4 | 16.8 ms | 100 | 108,008 | 0 |
| 390 × 844 | 60.4 | 16.8 ms | 79 | 104,645 | 0 |

The production startup check loaded the supplied GLB with no reported console or asset errors. Mobile viewports were emulated on the desktop host.

The 844 × 390 automatic-quality garage sample exceeded the suggested 90-call mobile target. The desktop samples remain below the suggested 180 calls and 800,000 triangles. The mobile triangle count is below 250,000.

The four [production drive traces](../artifacts/phase3-production-drives/) used low quality at 800 × 450. Peak sampled draw calls ranged from 174 to 186 and peak sampled triangles were 160,867. Two routes exceeded the suggested 180-call target by six calls. The driver samples every 50 m, so brief peaks may be missed.

Two additional 12-second keyboard-driving samples are recorded in [driving-measurements.json](../artifacts/phase3-screenshots/production/driving-measurements.json).

| Viewport | Quality | FPS | Frame p95 | End sample calls | End sample triangles |
|---|---|---:|---:|---:|---:|
| 1920 × 1080 | Auto | 59.8 | 16.9 ms | 169 | 159,747 |
| 844 × 390 | Low, emulated | 60.0 | 16.9 ms | 169 | 159,747 |

The mobile driving sample exceeded the suggested 90-call target. Chrome reported approximately 27 MB of JavaScript heap in both samples. That estimate excludes GPU memory and does not establish long-session memory behaviour.

## Production size

| File | Bytes |
|---|---:|
| JavaScript | 2,944,500 |
| CSS | 13,375 |
| VX-8 GLB | 1,651,724 |
| HTML | 531 |
| Favicon | 183 |
| Total | 4,610,313 |

Vite reported approximately 1,024.88 kB gzip for JavaScript and 3.94 kB gzip for CSS. Sizes are from the final local build.

## Rendering budget

The main renderer uses a single scene pass, instanced scenery, distance-based sector visibility and shared procedural materials. Low quality uses a 512-pixel shadow map. Disabling the shadow pass caused depth compositing failures on the tested Intel WebGL implementation. Auto reduces pixel ratio when the moving frame-time estimate rises. The filtered environment is generated once at startup. High and ultra use a 2048-pixel directional shadow map.

## Limits

The large application bundle includes Three.js and Rapier compat. Vite reports a chunk-size warning. The implementation has no full-screen bloom or screen-space reflection pass. Physical-device frame rates, thermal behaviour and sustained GPU memory use have not been measured.
