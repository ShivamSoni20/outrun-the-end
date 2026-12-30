# Port Azure visual review

Open [the local comparison slider](index.html) in a browser. Each pair uses real Chrome captures from the same named location at 1280 × 720. The nine scenes compare the initial build against the cumulative pass. The images do not isolate individual effects. Vehicles, lighting, particles and camera settling depend on elapsed time. The captures use test-mode route placement. The separate [keyboard run](gameplay/flooded-tunnel-1.json) uses the production game.

## Scene coverage

| View | Before | After | What to inspect |
| --- | --- | --- | --- |
| Garage | [Original](before/garage.jpg) | [Updated](after/garage.jpg) | Paint and glass under studio light |
| Downtown | [Original](before/city.jpg) | [Updated](after/city.jpg) | Ground floor, relief, shop entrances and sidewalk |
| Meadow | [Original](before/grass.jpg) | [Updated](after/grass.jpg) | Vegetation, slopes and road edge |
| Road | [Original](before/road.jpg) | [Updated](after/road.jpg) | Aggregate, roughness and lane edges |
| Flood | [Original](before/flood.jpg) | [Updated](after/flood.jpg) | Transparent water over the road and shop lighting |
| Tunnel | [Original](before/tunnel.jpg) | [Updated](after/tunnel.jpg) | Ceiling returns, lamp strips and conduits |
| Coast | [Original](before/coast.jpg) | [Updated](after/coast.jpg) | Shallow and deep water, ripples and skyline |
| Final bridge | [Original](before/bridge.jpg) | [Updated](after/bridge.jpg) | Braced towers and wet road |
| Storm | [Original](before/storm.jpg) | [Updated](after/storm.jpg) | Visibility, rainfall and reflections |

## Reproduction

- Blender 5.3.1 via bpy generated arcade frames, benches, bracing and parked response wagons. Run scripts/azure.py from the repository root in a Python environment with bpy to regenerate src/world/azure.json. The game loads the baked data directly. No new paid assets or external asset services are required.
- Run npm.cmd run build and npm.cmd test. Run node scripts/layers.mjs review for fresh captures in a separate folder. Use node scripts/benchmark-layers.mjs for two 12-second keyboard samples in production Chrome.
- The production playthrough reached the ferry via flooded downtown, the tunnel and the service lane. It rescued three passengers and scored 31,086. This run preceded the final parked wagon, lighting, rubble and culling changes.

## Outstanding work

The city still uses procedural building shells, repeated materials and simplified foliage. The player cars retain their original geometry and pivots. Playable terrain remains bounded by the existing meadow and route layout. Water uses approximate shore distance for depth and a procedural reflected sky. Lights use local additive halos. There is no scene-wide bloom pipeline or new grading LUT. The game retains its existing ACES tone mapping and Rapier hazard system. A static gallery cannot establish wheel motion, handling or sustained frame pacing. Full-route testing across every car, seed, quality preset and device remains open.

## Performance measurements

Headless Chrome, production build, 12 seconds per sample. The 844 × 390 sample uses mobile emulation on the same computer. These results include startup driving and are sensitive to host load.

| Viewport and preset | [First sample](../coastal/layer-benchmark/timing.json) | [Final sample](performance/timing.json) | Final p95 frame time |
| --- | ---: | ---: | ---: |
| 1920 × 1080 Auto | 49.3 FPS | 42.7 FPS | 33.7 ms |
| 844 × 390 Low | 48.4 FPS | 47.7 FPS | 33.4 ms |

Both passes logged zero browser errors. The final pass included a new rubble collision hull and distance culling. The runs do not demonstrate an FPS improvement or meet the stable 60 FPS target. The build and all 69 unit tests passed.
