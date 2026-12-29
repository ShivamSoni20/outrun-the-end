# OUTRUN THE END — Phase 1

A local, browser-based opening encounter in Port Azure. Drive out of the garage, choose door rails, jump struts, or the intact bypass, and reach the opening checkpoint. This is not the full 180-second game.

## Run on Windows

Requires Node.js 22.12+ and a WebGL 2 browser with hardware acceleration.

```powershell
cd D:\Out_
npm ci
npm run dev
```

Open http://127.0.0.1:5173. No runtime accounts, API keys, downloads, or external services. Dependency installation requires npm access. The original Blender file and source assets remain untouched at the workspace root.

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run preview
```

The browser suite uses installed Google Chrome. Change `channel` in `playwright.config.ts` if using another supported browser. Stop any existing development server on port 5173 before running the browser suite. Production preview is http://127.0.0.1:4173.

## Controls

WASD or arrows drive; S brakes then reverses. Space is handbrake, Shift is rechargeable boost. Q spends both doors on paired rails; E spends jump struts. Choices are valid only inside the encounter. No choice routes to the longer bypass. Hold R for one game second to recover at a cost of three seconds. Esc pauses. Blur clears inputs and requires explicit resume. Touch controls support multiple independent pointers.

The clock starts on first throttle. The decision window slows both physics and clock to 40% for up to 1.5 real seconds. Recovery preserves lost parts and uses the post-encounter safe pose once the encounter is committed. Retry returns to the garage with a fresh run.

## Assets and replacement

`src/data/assets.ts` is the explicit asset manifest. Set `vehicleUrl: null` for a procedural-only build with no optional-model fetch. A configured model that fails validation uses the procedural VX8 and reports why. Replace `public/models/VX8.glb` and set `forward: '-Z'` for an asset exported to the documented contract.

The supplied `VX8-v2.glb` has all 18 contract nodes and faces +Z. The runtime adapter rotates it and swaps lateral node names to preserve the runtime -Z forward convention. The original is preserved. See the test report for model measurements and limitations. The supplied asset's authorship/license must be confirmed by its owner before publication.

## Project map

- `src/core/rules.ts`: authoritative run state, timer, choices, damage, recovery, finish; authored route functions.
- `src/vehicle/input.ts`: keyboard edges and held states; independent touch pointers; cleanup.
- `src/vehicle/physics.ts`: dynamic Rapier chassis, four suspension rays, grip, steering, jump and safe pose.
- `src/vehicle/model.ts`: optional GLB validation, procedural fallback and named nodes.
- `src/world/world.ts`: road strips and matching colliders, bypass, static geometry batches, rail colliders and warning panels.
- `src/audio/engine.ts`: original synthesized engine and nonmusical noise effects.
- `src/ui/ui.ts`, `src/style.css`: accessible DOM menus, HUD and controls.
- `src/main.ts`: async boot, fixed simulation loop, interpolation, chase camera, settings, disposal.

`window.outrun.snapshot()` exposes read-only diagnostics. Mutation fixtures are compiled only with `--mode test`; they are absent from production builds. Tests using fixtures do not count as full driving verification. Phase 2 should expand route data and encounter commands while preserving `Run` as the inventory authority. Do not add a second input manager or animation loop.

See [the test report](docs/PHASE-1-TEST-REPORT.md) for verified behavior, remaining work, and manual checks. Nothing is deployed or submitted.
