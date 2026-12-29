# Rendering architecture

## Frame lifecycle

`src/main.ts` owns one animation loop and a fixed 60 Hz physics accumulator. The frame delta is capped at 100 ms. Rendering interpolates chassis positions between physics steps. The run state, audio, UI and visuals share the same simulation state. Pausing clears input and stops simulation. Restart resets visual effects, camera and physics state.

The renderer uses WebGL 2, sRGB output and ACES filmic tone mapping. `reflectionEnvironment` builds a local equirectangular image and filters it with PMREM once at startup. The supplied GLB retains its named parts. `finishVehicle` clones materials before applying paint, glass and trim finishes. A separate clean clone supports result comparisons.

## World and materials

- `world.ts` owns the scene, lighting, opening geometry and Rapier world. `expedition.ts` adds route surfaces, gates, stops and hazards. Collision geometry remains separate from decorative meshes.
- `city.ts` creates instanced buildings, street furniture, vegetation and shoreline objects. Nearby sectors are visible within a distance window. The suspension cables, terrain and harbour are generated locally.
- `materials.ts` generates tiled asphalt colour, normal and roughness maps, facade textures and the reflection environment. Weather adjusts road roughness.
- `atmosphere.ts` renders a procedural sky, animated water and rain. Weather follows elapsed time and progress. Lightning uses a gradual light pulse and delayed audio. Reduced motion freezes atmospheric animation and hides rain.
- `effects.ts` pools debris, dust, spray and skid geometry. The vehicle effect and deployment modules retain the original component behaviour.

## Camera and quality

`camera.ts` provides spring-smoothed chase, hood and rear views, a collision ray, speed-dependent field of view, landing response and garage views. Successful results begin with a short camera move before settling into an orbit. Results support a clean-vehicle comparison.

`quality.ts` controls pixel ratio and shadow resolution. Low uses a 512-pixel shadow map. Disabling the shadow pass produced depth compositing failures on the tested Intel WebGL implementation. Auto adjusts render scale using a moving frame-time estimate. High and ultra retain 2048-pixel directional shadows. Graphics, sound, shake and reduced-motion preferences are saved locally.

## Audio and diagnostics

The audio engine uses separate motor, wind, weather and effects buses with synthesized sources. Browser audio starts after user interaction. The read-only `window.outrun.snapshot()` exposes run and rendering counters for local verification. Mutating fixtures are compiled only in test mode.

The pipeline deliberately uses a single main render pass. There is no full-screen bloom, screen-space reflection or temporal antialiasing pass. Reflections use the filtered environment and material response. See the [performance report](PERFORMANCE-REPORT.md) for measured limitations.
