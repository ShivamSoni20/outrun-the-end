# Phase 3 baseline audit

## Repository

The clean local `main` started at `fa4b2d0`, one commit ahead of the local `origin/main` tracking ref. The origin is `ShivamSoni20/outrun-the-end`. No uncommitted source changes were present. The tracked inventory includes the source, tests, documentation, screenshots, the original Blender and GLB files, and the runtime GLB. No `AGENTS.md` or Vite configuration was present. Blender was not found on PATH or in the standard installation folder.

The lockfile pins Three.js 0.182.0 and Rapier compat 0.19.3. Vite 7.3.8, TypeScript 5.9.3, Vitest 4.1.12 and Playwright 1.57.0 provide the build and tests. Existing npm scripts cover development, type checking, tests, production build and preview.

## Architecture

- `src/main.ts` initializes Rapier, creates the WebGL renderer and PMREM room environment, loads the supplied vehicle or fallback, wires one input manager and runs one animation loop. Fixed 60 Hz simulation steps use a 100 ms frame cap and interpolated chassis positions.
- `src/world/world.ts` owns the scene, lighting, opening roads and colliders, signs and physics world. `expedition.ts` adds route chunks, branch roads, gates, hazard props, stops and supplies. `routes.ts` owns centrelines, checkpoints and distances.
- `src/vehicle/physics.ts` uses a dynamic Rapier chassis, four ray contacts and speed-dependent steering. The model loader validates named GLB parts and bounds. The supplied model loaded at 1.9 × 1.45 × 4.5 m. Doors, struts, battery and turbo remain separate nodes. Deployment and damage effects live in `deployment.ts` and `effects.ts`.
- `src/core/rules.ts` owns the run, validated commands, timer, checkpoints and endings. `gameplay/systems.ts` contains inventory, passengers, supplies, disaster scheduling, scoring and local records. The three seeds and two forks determine routes and hazards.
- `src/vehicle/input.ts` manages keyboard and independent touch pointers. `src/ui/ui.ts` and `style.css` render menus, HUD and results. `src/audio/engine.ts` synthesizes engine and short effects after interaction.
- Restart resets the run, chassis, deployed rails, effects and input. Pause and visibility changes stop simulation. Results preserve the final vehicle until retry. Tests include rule-level cases and browser fixtures, with read-only diagnostics in production.

## Baseline verification

Type checking, 29 unit tests, 11 browser tests and the production build passed. The build reports a large JavaScript chunk. Chrome loaded the supplied GLB without captured console errors in the visual capture.

The [baseline screenshots](../artifacts/phase3-screenshots/baseline/) were captured in local headless Chrome using the test-mode renderer. Route inspection used test fixtures and is not a driving pass. Front, side and rear asset views use a separate inspection scene. All five requested viewport sizes were captured. The capture script records browser and renderer information in `measurements.json`.

At 1440 × 900 the baseline garage reported 120 draw calls and 82,818 triangles. Headless Chrome 159 reported an Intel UHD Graphics D3D11 WebGL 2 renderer. A two-second animation-frame sample recorded 121 frames in 2,009 ms and a 17 ms p95. This is a short idle sample and does not establish sustained gameplay performance. Mobile sizes were emulated.

## Findings and priorities

The supplied car has a recognizable silhouette and separate parts, but its paint and glass lack a coherent outdoor reflection environment. The garage is sparse, the skyline repeats window grids, and roads are smooth grey surfaces. Water is flat and mostly obscured, districts share scenery, and the bridge has repeated rectangular supports. The sky and rain change mainly with position rather than elapsed time. Hazard props have limited secondary motion. Audio is a single engine oscillator and noise bursts. The HUD is functional but dense on narrow screens, with seats close to the pause control.

Prioritize shared procedural surface materials and lighting, then district-specific geometry and coastal depth. Follow with time-driven weather, hazard particles, camera refinement, usable settings and audio buses. Keep road collision data and gameplay rules unchanged. Verify visual changes in Chrome and rerun the full suite and production drives.
