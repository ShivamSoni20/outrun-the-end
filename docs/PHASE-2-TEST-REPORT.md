# Phase 2 test report

## Scope

Phase 2 extends the Phase 1 game through the 3.4 km Port Azure evacuation. The existing vehicle, physics, opening encounter and model remain in use. Phase 1 is preserved in Git history at `f1348e1`.

The game includes two route forks, an optional harbour service lane, four irreversible component sacrifices, four rescue stops with three seats, two supply pairs, staged vehicle damage, scripted disasters, three deterministic patterns, a ferry finish, two failure conditions, scoring, local records and replay.

The world uses shared centreline data for the road and collision surfaces. Modular building and vegetation interfaces, chunk visibility and instanced scenery provide replacement points for future art. Phase 3 art work and deployment are outside this milestone.

## Production driving

Four complete drives used installed headless Chrome against the production preview. The driver used keyboard events and read-only diagnostics. No position or state mutation fixtures were used. Each run started in the garage and ended at the ferry.

The final build also includes small HUD and vehicle damage presentation refinements and earlier warnings at low HP. The route geometry and driving rules used for these runs are unchanged.

| Route | Seed | Passengers | Parts spent | HP | Time left | Score |
|---|---:|---|---|---:|---:|---:|
| Expressway / tunnel | 0 | Maya, Sofia, Elias | Doors, turbo | 100 | 43.23 s | 32,043 |
| Flooded / coast | 1 | Maya, Sofia, Noah | Struts, battery, turbo | 95 | 38.67 s | 31,038 |
| Expressway / coast | 2 | Maya, Sofia, Noah | None | 100 | 37.32 s | 34,037 |
| Flooded / tunnel | 0 | Solo | None | 100 | 46.65 s | 4,046 |

Elias opened the gate without spending the battery. The Noah runs took the service lane. The drives covered both supply pairs across the runs. All four produced zero captured console or page errors. The solo drive verified the intact bypass and the shared drives verified the four component sacrifices in aggregate.

Evidence and replay traces are in [artifacts/phase2](../artifacts/phase2/). Each `play-*.json` contains the final state and event log, and its matching `-trace.json` contains sampled telemetry.

## Screenshots

### Garage

![Garage](../artifacts/phase2/play-express-tunnel-garage.png)

### Route fork

![First fork](../artifacts/phase2/play-flood-coast-first-fork.png)

### Coastal highway

![Coastal highway](../artifacts/phase2/play-flood-coast-district-two.png)

### Final bridge

![Final bridge](../artifacts/phase2/play-express-tunnel-bridge.png)

### Ferry and results

![Harbour](../artifacts/phase2/play-express-tunnel-harbour.png)

![Full cabin result](../artifacts/phase2/play-express-tunnel-result.png)

![Solo result](../artifacts/phase2/play-flood-tunnel-result.png)

## Automated checks

- TypeScript strict type check and production Vite build passed.
- Vitest passed 29 tests. Coverage includes inventory validation, damage and collision suppression, boarding limits and timing, supplies, scoring, failure states, checkpoints, route distances and reproducible patterns.
- The route and inventory matrix checks all 16 component flag combinations against all four routes and three seeds, for 192 logical cases. These are state-level checks, separate from the four full browser drives.
- All four possible three-passenger groups are covered by unit tests. The browser drives additionally boarded each named passenger and verified full-cabin and solo endings.
- Playwright runs 11 tests covering the retained Phase 1 tests and the Phase 2 tests, including contextual choices, boarding and capacity, supply lanes, finish, retry, new route, pause, blur, touch pointers, failure screens and missing assets.
- Production startup loaded the supplied GLB with no reported shader, asset or console errors. The procedural fallback is covered by the browser suite.

## Performance

The production drives ran in headless Chrome at 800 × 450 with low quality selected. Two browsers ran concurrently. Across 272 samples taken roughly every 50 m, the highest reported render counts were 135 draw calls and 87,492 triangles. The average of the sampled rolling frame-time p95 values was 18.12 ms, with a maximum of 100 ms. The game clamps recorded frame deltas to 100 ms, so these values cannot establish a physical-device frame rate.

The production JavaScript bundle is about 2.90 MB uncompressed and 1.01 MB gzip. Vite reports a large-chunk warning. The build succeeds.

## Limitations and readiness

The environment and disaster visuals use procedural assets and scripted motion. The asset interfaces are ready for a later art pass. The visual condition effects are intentionally modest, and supplied models without an optional bumper node cannot show its displacement.

Touch was tested with browser emulation at 844 × 390. No physical phone, tablet, gamepad or low-end GPU was tested. Real-device performance, thermals and touch ergonomics remain unverified. The production drives used automated keyboard input and low quality, so their timings are not a benchmark for manual play.

The four route combinations, component choices, rescue outcomes and seeded patterns have the verification described above. Phase 3 can begin with the modular environment interfaces. No deployment was performed.
