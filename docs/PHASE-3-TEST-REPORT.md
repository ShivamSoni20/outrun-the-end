# Phase 3 test report

## Repository and changes

The [baseline audit](PHASE-3-BASELINE-AUDIT.md) records the original architecture and measurements. The game remains a TypeScript, Three.js and Rapier application with a fixed-step simulation, a state-driven HUD and local records. The route graph and core gameplay rules were preserved.

Created `src/rendering/atmosphere.ts`, `camera.ts`, `effects.ts`, `materials.ts` and `quality.ts`, `src/vehicle/finish.ts`, `src/world/city.ts`, `src/presentation.css`, `scripts/capture-visuals.mjs`, `scripts/capture-production.mjs`, `scripts/measure-driving.mjs` and `tests/presentation.spec.ts`. The new documentation consists of this report, the baseline audit, asset licenses, rendering architecture and performance report. Visual evidence is under `artifacts/phase3-screenshots/` and `artifacts/phase3-production-drives/`.

Modified `src/main.ts`, `src/audio/engine.ts`, `src/ui/ui.ts`, `src/world/world.ts`, `src/world/expedition.ts`, `scripts/expedition-drive.mjs`, `tests/game.spec.ts` and `README.md`.

## Implemented systems

- Vehicle materials use a filtered environment, clearcoat paint and separate glass and trim finishes. The supplied model and named component nodes remain intact. Garage views and a clean result comparison are available.
- Roads use generated colour, normal and roughness maps. Shared geometry, instancing and distance-based visibility reduce repeated work. Buildings use four generated facade families, with street furniture, palms, shoreline rocks, terrain and harbour geometry.
- The tunnel has a covered central section, the flooded branch has water and storefronts, and the final bridge has towers, cables and hangers. The ferry has multiple decks and boarding furniture.
- Sky, water, rain, road wetness and lighting respond to elapsed time and progress. Lightning uses a gradual light pulse and delayed thunder. Falling slabs include reinforcement, bridge cables, concrete and glass fragments. Pooled particles, dust, spray, collision sparks and skid geometry supplement the existing hazard movement and component effects.
- Spring-smoothed chase, hood and rear cameras support speed-dependent field of view, collision checks and landing response. Successful results begin with a camera move and settle into an orbit. Graphics, sound, shake and reduced-motion settings persist locally.
- Audio uses separate synthesized motor, environment, effects and interface buses. Collapse and impact sounds follow the authored events. Menus, HUD, choice panels and results use a shared visual design. Touch controls remain available.

## Visual evidence

The baseline and final scene captures use test-mode positioning for inspection. The car front, rear and side asset views use a separate inspection scene. These images are not evidence of a completed drive.

| Scene | Baseline | Final |
|---|---|---|
| Garage | [Before](../artifacts/phase3-screenshots/baseline/1440x900-garage.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-garage.jpg) |
| Downtown | [Before](../artifacts/phase3-screenshots/baseline/1440x900-downtown.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-downtown.jpg) |
| Flooded route | [Before](../artifacts/phase3-screenshots/baseline/1440x900-flooded.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-flooded.jpg) |
| Tunnel | [Before](../artifacts/phase3-screenshots/baseline/1440x900-tunnel.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-tunnel.jpg) |
| Bridge | [Before](../artifacts/phase3-screenshots/baseline/1440x900-bridge.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-bridge.jpg) |
| Harbour | [Before](../artifacts/phase3-screenshots/baseline/1440x900-harbour.jpg) | [After](../artifacts/phase3-screenshots/final/1440x900-harbour.jpg) |

The first pass established the material and scene changes. The second pass prompted changes to title wrapping, road normal strength, shoreline elevation and bridge structure. The final pass also includes the enclosed tunnel and flooded storefronts. All five requested viewport sizes were captured. The [final directory](../artifacts/phase3-screenshots/final/) contains the full set and measurements.

## Verification

Type checking and 29 unit tests passed. The production build passed with a large-chunk warning. All 15 browser tests passed, including the ten-restart test, result comparison and a visual check of the low graphics preset. The restart check compares warmed GPU counts because static scenery is uploaded lazily. The production startup check reported no errors. See the [performance report](PERFORMANCE-REPORT.md) for frame timing, draw calls and asset sizes.

Four keyboard-only production drives reached the ferry using the read-only diagnostics and normal input. The driver selected low graphics. Each run used the final production build and reported zero console errors.

| Route | Passengers | HP | Time left | Wall time | Peak sampled calls | Peak sampled triangles |
|---|---|---:|---:|---:|---:|---:|
| Expressway / tunnel | Maya, Sofia, Elias | 100 | 44.2 s | 137.6 s | 174 | 160,867 |
| Flooded / coast | Maya, Sofia, Noah | 95 | 37.5 s | 145.3 s | 177 | 160,867 |
| Expressway / coast | Maya, Sofia, Noah | 100 | 37.3 s | 145.4 s | 186 | 160,867 |
| Flooded / tunnel | None | 100 | 46.6 s | 136.1 s | 186 | 160,867 |

The coast runs also used the service lane. Results, traces and screenshots are in the [production drive directory](../artifacts/phase3-production-drives/). Sampling occurs at roughly 50 m intervals and may miss brief peaks.

## Limitations and Phase 4 readiness

The visuals use procedural geometry and textures. Close-up terrain and some distant buildings remain stylized. The result camera uses a short procedural move and orbit. A separately authored cinematic sequence remains outstanding. Destruction uses deterministic motion and pooled effects, with limited individual fragment simulation.

The browser checks use desktop Chrome with emulated mobile viewports. Physical phones, tablets, integrated GPUs and discrete GPUs remain untested. Audio depends on browser playback policy. The supplied model's publication rights have not been verified.

The game is ready for a Phase 4 content and polish pass once the route and regression results below are reviewed. Additional authored destruction, a dedicated ending sequence and physical-device profiling remain recommended.
