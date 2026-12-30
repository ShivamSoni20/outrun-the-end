# OUTRUN THE END

Drive the VX-8 through Port Azure and reach the evacuation ferry before the 180-second clock expires. Choose two routes, rescue up to three passengers, collect supplies, and decide which vehicle components to spend.

## Run locally

Use Node.js 22.12 or newer and a browser with WebGL 2.

```powershell
cd D:\Out_
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The timer starts with the first throttle input. For a production build, run `npm run build` and `npm run preview`, then open http://127.0.0.1:4173. The game runs locally without accounts or runtime services.

## Controls

| Action | Keyboard |
|---|---|
| Accelerate and brake or reverse | W / S or up / down |
| Steer | A / D or left / right |
| Handbrake | Space |
| Rechargeable boost | Shift |
| Contextual sacrifice or alternative | Q / E |
| Board a passenger | Hold F for 1.2 seconds while below 10 km/h and within 8 m |
| Recover | Hold R for one second, costing 3 seconds |
| Pause | Esc |
| Cycle chase, hood and rear cameras | C |

On a landscape touch device, use the on-screen controls. Steer right before a fork to take its alternate route. Supply lanes collect automatically. Repair is on the left and grip is on the right. Each pair pays once. Elias opens the dock gate automatically. Noah opens the shorter harbour lane when you steer right at its entrance.

The garage offers three vehicle views, graphics quality, volume, camera shake and reduced motion. Settings and personal records are stored in browser storage when available. Results can compare the final vehicle with its clean state.

The first encounter offers doors, jump struts or the intact bypass. Later choices offer battery power at the dock gate and a three-second turbo burst on the final bridge. Spent parts remain missing after recovery. Retry repeats the seed. New Route cycles through three authored hazard patterns. Successful runs are ranked by passengers, intact parts and remaining time. Personal records are stored locally when browser storage is available.

## Verification

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The browser suite uses installed Chrome. Stop the development server on port 5173 before running it. Browser fixtures are available only in test mode.

For a production keyboard-only drive, start the preview and run the following in a second terminal.

```powershell
node scripts/expedition-drive.mjs --first=flooded --second=coast --spend=jump --people=Maya,Sofia,Noah --seed=1
```

The script uses read-only diagnostics and keyboard input. It writes screenshots and a result file to `artifacts/phase2/` by default. Use `--out=artifacts/phase3-drives` to choose another directory. Options for the first fork are `expressway` and `flooded`. Options for the second are `tunnel` and `coast`. Use `--spend=all`, `--spend=jump` or `--spend=none`. An empty `--people=` skips boarding.

The visual capture scripts require installed Chrome. With `npm run dev:test` running, use `node scripts/capture-visuals.mjs final http://127.0.0.1:5173` for fixture-based scene inspection. Use `node scripts/capture-production.mjs` against the production preview on port 4374 for read-only screenshots and frame measurements.

## Project map

- `src/core/rules.ts` owns the run state and validates gameplay commands.
- `src/world/routes.ts` defines the route graph, distances and checkpoints.
- `src/world/world.ts` preserves the opening. `src/world/expedition.ts` adds connected roads, props and hazards. `src/world/city.ts` builds procedural scenery.
- `src/gameplay/systems.ts` contains inventory, passengers, supplies, disaster patterns, scoring and records.
- `src/vehicle/` contains physics, controls, model loading, component animation and damage effects.
- `src/rendering/` contains materials, atmosphere, cameras, quality settings and pooled effects.
- `src/ui/`, `src/style.css` and `src/presentation.css` contain the HUD and menus. `src/main.ts` owns the fixed simulation loop and lifecycle.

The supplied VX8 model remains in `public/models/VX8.glb`. Set `vehicleUrl: null` in `src/data/assets.ts` to use the procedural fallback. See [asset licenses](docs/ASSET-LICENSES.md) for provenance and [rendering architecture](docs/RENDERING-ARCHITECTURE.md) for implementation details.

See the [Phase 3 report](docs/PHASE-3-TEST-REPORT.md), [baseline audit](docs/PHASE-3-BASELINE-AUDIT.md) and [performance report](docs/PERFORMANCE-REPORT.md) for verification and limitations. Earlier reports remain in `docs/`.

## Phase 4 local review

Run `npm run dev` to play. Hold R for one second to recover, then release before using it again. Each recovery costs three seconds. Camera response is adjustable in settings. Skip Arrival advances to the final comparison.

See the [release checklist](docs/RELEASE-CHECKLIST.md) and [test report](docs/PHASE-4-TEST-REPORT.md). After building, `node scripts/verify4.mjs` runs a local preview and keyboard drives. `node scripts/review4.mjs phase4-pass3` captures diagnostic views.

## Phase 5 local preview

Run `npm ci` and `npm run dev`. Use the garage arrows to choose the supplied VX-8 or original Ranger. Drag the scene to orbit, scroll to zoom and use Factory to restore the current car's colors. Choose Start Engine and press W to start the ferry clock. Hold R for one second to recover at a three-second cost.

[Release status](docs/PHASE-5-RELEASE-CHECKLIST.md) and [model licensing](docs/PHASE-5-ASSET-PIPELINE.md) describe the remaining work. No Ferrari is included.

## Coastal driving update

The garage now offers the VX-8 and Ferrari 458 Italia. Select Body to change paint and Factory to restore the original finish. The Ferrari uses a locally bundled CC BY 4.0 model with attribution in [asset licenses](docs/ASSET-LICENSES.md).

The world includes volumetric trees, mountain detail textures, projecting building facades and moving 3D taxis with physical colliders. The drivetrain uses speed-dependent wheel power, rolling resistance, surface grip and separate vehicle acceleration limits. The HUD displays metres per second converted to km/h. W accelerates, S brakes or reverses, A and D steer, Space drifts and Shift boosts.

Run `npm run dev` to play. See [driving update notes](docs/COASTAL-DRIVING-UPDATE.md) for test results and remaining limitations.
