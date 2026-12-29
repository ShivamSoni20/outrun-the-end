# Phase 4 bug report

| Finding | Change | Evidence |
|---|---|---|
| Opening recovery forced a spawn beyond the gap. Later recovery could lose hundreds of metres. | Keep up to 16 grounded centreline samples matching the selected route. Fall back to an earlier road station, avoiding the launch and hazard bands. Cancel active turbo. | recovery.test.ts and game.spec.ts |
| Holding recovery repeatedly cost three seconds. | Require a release between holds and show progress in the HUD. | Four-second hold regression |
| Render interpolation discarded the unconsumed real-time fraction. | Combine scaled remainder and physics residual. Interpolate wrapped yaw and fixed-step wheel spin. | Schedule tests cover timer ticks only |
| Chase lag changed the apparent following distance. | Transport the camera spring with the car and test the smoothed position against physics. | Diagnostic views and keyboard drives |
| Result screens reparsed saved scores every frame. | Cache the best score when refreshing records. | Result and restart tests |
| Collected supply props stayed visible. | Hide each used pickup until restart. | Supply state tests |
| Waterfront props disappeared across many sectors. | Use sector-relative placement intervals. | Downtown comparison |

The old opening test explicitly demanded a teleport beyond 450 m. Its replacement requires a backward move from the furthest reached station and checks the time penalty. The first revision compared against the start of the hold, which ignored coasting. The corrected test uses progress at recovery.

Remaining risks include fallback poses without a physical clearance sweep, camera collisions with scenery lacking colliders, and interpolation across slow-motion transitions. The existing 100 ms simulation cap drops excess wall time on longer stalls.
