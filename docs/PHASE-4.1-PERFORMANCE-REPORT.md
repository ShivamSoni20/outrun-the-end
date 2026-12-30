# Phase 4.1 performance

Twelve-second Chrome keyboard accelerations. End-of-run counters depend on location. Before uses db1aef5. Intermediate testing overlapped other tasks. Final ran after production drives closed. Low is an emulated viewport on desktop. No mobile hardware or GPU timers were available.

| Build | Width | Preset | FPS | p95 ms | Calls | Triangles |
|---|---:|---|---:|---:|---:|---:|
| before | 1920 | auto | 41.1 | 33.7 | 159 | 156975 |
| before | 844 | low | 60.0 | 16.9 | 144 | 143482 |
| after | 1920 | auto | 43.2 | 33.8 | 135 | 297320 |
| after | 844 | low | 54.3 | 33.3 | 135 | 297540 |
| final | 1920 | auto | 46.8 | 33.5 | 149 | 212906 |
| final | 844 | low | 59.9 | 16.9 | 134 | 201448 |

The intermediate grass batches increased triangle load. Final batches cover 48 m each and thin with distance. Low uses a shorter range. The 90-call goal remains unmet. Material groups and the detailed vehicle still contribute many submissions. Full drive workload samples are in the [test report](PHASE-4.1-TEST-REPORT.md). Stable 60 FPS on a target desktop and sustained physical phone performance remain unverified.
