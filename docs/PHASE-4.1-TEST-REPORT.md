# Phase 4.1 verification

Type checking and production build passed. The JavaScript bundle still triggers the Vite size warning. Vitest passed 63 cases. Playwright reported 16 passes in 3.5 minutes and exited with code zero, including 25 warm restart cycles. The later grass density and material changes were verified in production drives. Desktop Chrome emulated mobile sizes. No phone or tablet was available.

Each keyboard run starts in the garage. No gameplay fixtures were used. The first Auto expressway/coast attempt timed out outside the rescue circle. The driver now checks lateral distance too. The first four jobs were repeated on the final build. The table uses the final saved results for each case. Peak calls and frame p95 are maxima of periodic samples, not whole-drive percentiles. Multiple browsers shared the host.

| Run | Preset | People | Score | Remaining seconds | Peak calls | Worst sampled p95 ms |
|---|---|---:|---:|---:|---:|---:|
| [expressway-coast-0](../artifacts/phase4.1-production-drives/expressway-coast-0.json) | low | 0 | 4046 | 46.9 | 168 | 3183.4 |
| [expressway-coast-1](../artifacts/phase4.1-production-drives/expressway-coast-1.json) | medium | 3 | 31041 | 41.3 | 169 | 2783.2 |
| [expressway-coast-2](../artifacts/phase4.1-production-drives/expressway-coast-2.json) | auto | 3 | 32040 | 40.5 | 176 | 2766.7 |
| [expressway-tunnel-0](../artifacts/phase4.1-production-drives/expressway-tunnel-0.json) | low | 0 | 4047 | 47.3 | 168 | 100.1 |
| [expressway-tunnel-1](../artifacts/phase4.1-production-drives/expressway-tunnel-1.json) | medium | 3 | 31041 | 41.1 | 170 | 83.4 |
| [expressway-tunnel-2](../artifacts/phase4.1-production-drives/expressway-tunnel-2.json) | auto | 3 | 32041 | 42.0 | 165 | 4549.8 |
| [flooded-coast-0](../artifacts/phase4.1-production-drives/flooded-coast-0.json) | low | 0 | 4041 | 41.1 | 168 | 106.7 |
| [flooded-coast-1](../artifacts/phase4.1-production-drives/flooded-coast-1.json) | medium | 3 | 31036 | 36.1 | 168 | 116.6 |
| [flooded-coast-2](../artifacts/phase4.1-production-drives/flooded-coast-2.json) | auto | 3 | 32033 | 33.8 | 171 | 102.5 |
| [flooded-tunnel-0](../artifacts/phase4.1-production-drives/flooded-tunnel-0.json) | low | 0 | 4041 | 41.5 | 168 | 83.6 |
| [flooded-tunnel-1](../artifacts/phase4.1-production-drives/flooded-tunnel-1.json) | medium | 3 | 31035 | 35.3 | 170 | 100.9 |
| [flooded-tunnel-2](../artifacts/phase4.1-production-drives/flooded-tunnel-2.json) | auto | 3 | 32031 | 31.3 | 166 | 83.6 |

## Decision

Hold for further development. Test physical mobile hardware, field boundaries, long stalls, frame pacing, camera clearance and high-speed manoeuvres. Check the asset rights before release. See the physics, world, bug and performance reports for scope and remaining gaps.
