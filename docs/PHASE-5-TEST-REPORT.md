# Phase 5 tests

The production matrix used Chrome keyboard events and read-only snapshots. Nine of twelve initial attempts arrived. Three timed out, and all three retries arrived with more frequent steering decisions and no recovery key use. All four route pairs have Low, High and Auto finishes. Actual spent parts below are authoritative. The High expressway/coast run took the gate bypass despite the script requesting all trades.

| File under artifacts/phase5/gameplay | Quality | Result | Rescued | Spent | Seconds left |
|---|---|---|---:|---|---:|
| expressway-coast-0.json | low | Timeout | 0 |  | 0 |
| expressway-coast-1.json | high | Ferry | 3 | doors, turbo | 17.7 |
| expressway-coast-2.json | auto | Timeout | 3 | struts | 0 |
| expressway-tunnel-0.json | low | Timeout | 0 |  | 0 |
| expressway-tunnel-1.json | high | Ferry | 3 | doors, battery, turbo | 40.7 |
| expressway-tunnel-2.json | auto | Ferry | 3 | struts, turbo | 40.2 |
| flooded-coast-0.json | low | Ferry | 0 |  | 41.1 |
| flooded-coast-1.json | high | Ferry | 3 | doors, battery, turbo | 36.1 |
| flooded-coast-2.json | auto | Ferry | 3 | struts, turbo | 31.3 |
| flooded-tunnel-0.json | low | Ferry | 0 |  | 41.5 |
| flooded-tunnel-1.json | high | Ferry | 3 | doors, battery, turbo | 34.5 |
| flooded-tunnel-2.json | auto | Ferry | 3 | struts, turbo | 32.1 |
| retry/expressway-coast-0.json | low | Ferry | 0 |  | 46.9 |
| retry/expressway-coast-2.json | auto | Ferry | 3 | struts, turbo | 39.4 |
| retry/expressway-tunnel-0.json | low | Ferry | 0 |  | 47.3 |

Reproduce with npm run build and node scripts/verify5.mjs. Playwright video capture requires its FFmpeg binary. NO_VIDEO=1 disables capture. RETRY=1 writes a separate folder. The matrix spanned development builds. It predates the last component lookup cache and portrait styling. The separate field and collision tests used the later production build.

Unit coverage includes the Ranger contract, independent colors, bind restoration and deck chord alignment. Browser coverage includes a 25-cycle selector test, 25 restarts, passenger and supply actions, both failures, opening decisions and mixed terrain. The first switch test exposed accumulated camera rotation. A concurrent browser run also timed out waiting for storm state during the restart test. No assertion was relaxed.

## Final verification

TypeScript and the Vite production build passed. Vitest passed 65 tests in seven files. The final Playwright run passed all 17 tests in 2.9 minutes and exited, including the 25 restarts and 25 selector round trips. See the [physics report](PHASE-5-PHYSICS-REPORT.md) for the separate production drives.
