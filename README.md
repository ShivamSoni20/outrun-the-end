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

On a landscape touch device, use the on-screen controls. Steer right before a fork to take its alternate route. Supply lanes collect automatically. Repair is on the left and grip is on the right. Each pair pays once. Elias opens the dock gate automatically. Noah opens the shorter harbour lane when you steer right at its entrance.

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

The script uses read-only diagnostics and keyboard input. It writes screenshots and a result file to `artifacts/phase2/`. Options for the first fork are `expressway` and `flooded`. Options for the second are `tunnel` and `coast`. Use `--spend=all`, `--spend=jump` or `--spend=none`. An empty `--people=` skips boarding.

## Project map

- `src/core/rules.ts` owns the run state and validates gameplay commands.
- `src/world/routes.ts` defines the route graph, distances and checkpoints.
- `src/world/world.ts` preserves the opening. `src/world/expedition.ts` adds the connected districts, roads, props and hazards.
- `src/gameplay/systems.ts` contains inventory, passengers, supplies, disaster patterns, scoring and records.
- `src/vehicle/` contains physics, controls, model loading, component animation and damage effects.
- `src/ui/` and `src/style.css` contain the HUD and menus. `src/main.ts` owns the fixed simulation loop and lifecycle.

The supplied VX8 model remains in `public/models/VX8.glb`. Set `vehicleUrl: null` in `src/data/assets.ts` to use the procedural fallback. See [the asset manifest](docs/LICENSE-MANIFEST.md) for provenance.

See [the Phase 2 report](docs/PHASE-2-TEST-REPORT.md) for verification results and limitations. Phase 1 remains available in Git history.
