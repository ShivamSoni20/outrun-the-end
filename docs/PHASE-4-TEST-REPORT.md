# Phase 4 test report

Typecheck, build and 57 Vitest cases passed. Playwright logged 15 passing cases including 25 warmed restarts, both failure states, touch cancellation, the vehicle fallback and unavailable WebGL. The runner remained open after the final case. Switching to in-process Vite did not establish clean teardown. See the [checklist](RELEASE-CHECKLIST.md).

Each drive used the production preview with normal keyboard input and read-only diagnostics. Low used no rescues and took the bypass. Medium deployed rails and used Noah’s lane. Auto used the jump and rescued Elias. Runs shared host resources. These drives preceded the final puddle contrast and turbo recovery changes. Browser recovery tests were repeated after the changes. Traces sample roughly every 50 m.

| Drive | Quality | Passengers | Time left | Peak calls | Errors |
|---|---|---:|---:|---:|---:|
| [expressway-coast-0](../artifacts/phase4-production-drives/expressway-coast-0.json) | low | 0 | 49.1 | 164 | 0 |
| [expressway-coast-1](../artifacts/phase4-production-drives/expressway-coast-1.json) | medium | 3 | 42.4 | 166 | 0 |
| [expressway-coast-2](../artifacts/phase4-production-drives/expressway-coast-2.json) | auto | 3 | 40.7 | 174 | 0 |
| [expressway-tunnel-0](../artifacts/phase4-production-drives/expressway-tunnel-0.json) | low | 0 | 49.5 | 164 | 0 |
| [expressway-tunnel-1](../artifacts/phase4-production-drives/expressway-tunnel-1.json) | medium | 3 | 42.4 | 166 | 0 |
| [expressway-tunnel-2](../artifacts/phase4-production-drives/expressway-tunnel-2.json) | auto | 3 | 39.6 | 172 | 0 |
| [flooded-coast-0](../artifacts/phase4-production-drives/flooded-coast-0.json) | low | 0 | 46.3 | 164 | 0 |
| [flooded-coast-1](../artifacts/phase4-production-drives/flooded-coast-1.json) | medium | 3 | 40.5 | 166 | 0 |
| [flooded-coast-2](../artifacts/phase4-production-drives/flooded-coast-2.json) | auto | 3 | 38.2 | 174 | 0 |
| [flooded-tunnel-0](../artifacts/phase4-production-drives/flooded-tunnel-0.json) | low | 0 | 46.6 | 164 | 0 |
| [flooded-tunnel-1](../artifacts/phase4-production-drives/flooded-tunnel-1.json) | medium | 3 | 39.5 | 164 | 0 |
| [flooded-tunnel-2](../artifacts/phase4-production-drives/flooded-tunnel-2.json) | auto | 3 | 38.8 | 174 | 0 |
