# Phase 4 performance

[Baseline](../artifacts/phase4-performance/before.json) and [new sample](../artifacts/phase4-performance/after.json) use 12 seconds of keyboard acceleration in Chrome. The new samples ran during other local work. Calls are end samples, not maxima.

| View | Calls before → after | FPS after | Median / p95 / p99 ms | Frames over 33 / 50 ms |
|---|---|---|---|---|
| 1920 × 1080 Auto | 169 → 159 | 57.84 | 16.7 / 17 / 33.6 | 24 / 1 |
| 844 × 390 Low emulated | 169 → 144 | 59.92 | 16.7 / 16.8 / 16.9 | 1 / 0 |

Low retains the 512 shadow map, limits sector range and rain and reuses suspension rays. Auto can restore detail under sustained headroom. Separate materials per sector, vehicle components and signs still produce many submissions. Mobile missed 90 calls. Auto does not establish High performance. Heap estimates were 31.0 and 28.8 MB. GPU timings, shader stalls, physical phones and thermal behaviour remain unmeasured.

The roughly 2.95 MB JavaScript chunk bundles Three and Rapier compat with the application. Both are needed at boot. The warning remains. Test cold loading and cache reuse before considering separate vendor chunks.
