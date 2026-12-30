# Outrun the End • Port Azure

## Playing with the dedicated GPU

Double-click **Play Outrun.cmd** in the project folder, or run **npm.cmd run play** from that folder. The launcher builds the game, starts a local preview on 127.0.0.1 port 4583, and opens a dedicated Chrome profile. Closing the game tab stops the preview. The launcher requests high-performance graphics without changing Windows preferences. It prints the actual WebGL adapter in the console. This machine has both Intel UHD and NVIDIA RTX 2050 graphics.

The profile stores settings and scores separately from other browsers, under %LOCALAPPDATA%/OutrunTheEnd/Player on Windows. Choose Ultra under Controls & Settings for full-screen bloom. The default Auto preset retains its prior adaptive behavior. The tests below used fixed presets.

## Scene review

[Drag to compare nine matching scenes](index.html). The left selector switches between the original and previous builds. The right shows the current Ultra build. Camera settling, moving props and particle positions can vary. The [tidal shore](ultra/shore.jpg) is a separate tenth view. All captures use Chrome at 1280 × 720 with test-mode placement. The full-route measurements use normal production keyboard controls.

- Layered fir boughs use an original procedural needle texture. Branches and grass follow the wind. The car bends nearby grass.
- The four drivable meadow connections span stations 28–302, 466–846, 1454–1646 and 2580–2844. Terrain samples feed both rendering and the collision mesh. The shoreline uses local bed elevation to vary shallow-water transparency. The sea and flood areas still use approximate depth and reflected sky color.
- The road, curb, brushed metal, tunnel, limestone, bark, rock, glass, soil and facade materials have distinct relief and roughness patterns. Repeated assets share maps. Grass and needles use diffuse lighting. Some distant buildings and props are still simplified.
- Ultra adds a quarter-resolution bright-pass and screen-space bloom composite. Other settings retain light halos. All presets use a color grade integrated into the display transform.
- The game still follows the evacuation route. Ocean, cliffs and city blocks outside the modeled driveable sections remain boundaries.

## Diagnostics

The 15-second fixed High tests below used a straight keyboard drive, with 5-second windows. They were collected before shader preloading. No browser errors appeared. The Intel results regressed with the added visual detail. The main performance improvement here comes from using the dedicated GPU.

| Chrome at 1920 × 1080 | 0–5 s | 5–10 s | 10–15 s |
| --- | ---: | ---: | ---: |
| [Intel UHD previous High](baseline-high.json) | 32.4 | 38.9 | 55.6 |
| [Intel UHD updated High](measured-high.json) | 26.9 | 32.0 | 32.7 |
| [RTX 2050 High](rtx-high.json) | 57.8 | 60.0 | 60.0 |
| [RTX 2050 Ultra](rtx-ultra.json) | 59.4 | 60.0 | 60.0 |

Use node scripts/benchmark-evacuation.mjs after building to repeat the full Ultra route. It requests the high-performance adapter, drives the flooded downtown, tunnel and service lane route, and records animation-frame intervals. Screenshots during timing are disabled to avoid capture stalls. Results include launch into the drive and end at the result screen. Timings are browser callbacks, not a hardware scanout measurement.

## Full evacuation results

Both tests ran at native 1920 × 1080 Ultra on the RTX 2050 using Chrome with automated keyboard inputs. No resolution scaling was used. Both delivered three passengers with zero browser errors. These two runs also differ slightly in timing and the final foliage lighting. They do not isolate a single cause of the hitch.

| Pass | Average FPS | p95 frame | p99 frame | Slowest frame | Frames over 20 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Before shader preload](gameplay/ultra-full.json) | 59.31 | 16.9 ms | 17.1 ms | 533.4 ms | 7 of 5,766 |
| [Final drive](gameplay/ultra-warm.json) | 59.83 | 16.8 ms | 17.0 ms | 150.0 ms | 5 of 5,504 |

The final run scored 31,088. Three stalls occurred in the opening quarter-second. Two more took about 50 ms at 74.1 and 92.0 seconds. This is close to 60 FPS on the dedicated adapter, with isolated hitches. The integrated adapter fell short. This check covers one complete route and one combination of vehicle, weather and seed.

[Result screenshot](gameplay/ultra-warm-result.jpg) · [Input and vehicle trace](gameplay/ultra-warm-trace.json)
