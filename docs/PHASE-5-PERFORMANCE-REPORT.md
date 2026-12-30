# Performance comparison

Chrome on Windows reported Intel UHD Graphics 0x46A3 via ANGLE Direct3D 11. Each sample covers 12 seconds of ordinary keyboard acceleration in a production preview. Rates are requestAnimationFrame samples, not isolated GPU execution. Touch emulation uses the same desktop GPU.

| Viewport and quality | Build | FPS | p95 ms | p99 ms | Frames over 50 ms | Final calls | Final triangles |
|---|---|---:|---:|---:|---:|---:|---:|
| 1920x1080 Auto | Baseline | 57.51 | 17.2 | 33.5 | 1 | 149 | 213226 |
| 1920x1080 Auto | Updated | 57.17 | 17.1 | 33.6 | 0 | 149 | 221762 |
| 844x390 Low | Baseline | 60.00 | 16.9 | 17.2 | 0 | 134 | 201548 |
| 844x390 Low | Updated | 59.92 | 16.9 | 17.0 | 0 | 134 | 207568 |

Geometry increased with architectural detail. Final draw calls held steady. The small differences in frame intervals do not demonstrate an overall speedup. Longer trials, wet scenes, high-refresh displays and physical phones still need profiling. Vite reports a large main chunk.

The first selector loop changed the camera angle cumulatively, revealing new sectors and increasing submitted resources. A damped offset now returns to the same composition. After 25 round trips the warmed viewport retained 177 geometries, 15 textures, 147 scene children, 223 bodies and 253 colliders. This check cannot rule out all memory leaks. Material and component lookups are cached on each vehicle.

Reproduce with npm run build and node scripts/benchmark5.mjs local performance. Compare artifacts/phase5/baseline/timing.json and artifacts/phase5/performance/timing.json.
