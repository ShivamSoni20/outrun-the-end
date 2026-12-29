# OUTRUN THE END • Technical plan
## 21-hour delivery target · four phases · one static build

The PRD defines the player experience. This plan defines implementation and evidence. Hold the visual and functional acceptance criteria fixed. If the clock and the criteria conflict, record the delay. Do not present a prototype as finished. No paid dependency, API, subscription upgrade, asset or domain. Existing device, internet and Astra/Codex access assumed.

## Human preparation

Register and start game creation in Astra inside ChatGPT. Save the generated project in a fresh repository. Open the same root in Codex with all three files under docs/. Use the Phase 1 prompt in both places, keeping the existing game source. Check tool access and model availability before starting. Keep a named backup at each gate. Use your phone on the same trusted network or a public preview for touch checks. Do not share passwords or keys with a coding agent.

### Vehicle delivery contract

Use Blender or your preferred modeller. Author an original compact yellow rescue coupe, two doors, four seats, reinforced roof, visible rails folded under doors, external jump struts and rear turbo module. Give the paint clear highlights, dark window trim, inset lamps and treaded wheels. Model the cabin behind detachable panels. No third-party logos.

- Export binary glTF to public/models/VX8.glb with textures embedded. Runtime coordinates in metres, Y up, forward −Z, driver left −X. Inspect the exported model in game. Centre root on ground midway between axles. Target length 4.5 m, width 1.9 m, height 1.45 m, wheelbase 2.7 m, radius 0.34 m. Apply mesh scale before export.
- Root VX8. Separate objects Body, Interior, Door_L, Door_R, Hood, Glass, Lamp_L, Lamp_R, BrakeLights, Turbo, Battery, Strut_L, Strut_R, Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR. Wheels centred at hubs with local X axle, door origins on hinges. Avoid baked wheel animation. Export with visible meshes, normals and material slots.
- Aim for 35–65k triangles, ≤8 material slots shared across meshes, a 2K paint atlas and smaller details, ≤8 MiB GLB. Use standard glTF PBR materials and avoid unsupported procedural nodes. Verify from rear, front, side and above, with both doors hidden. No floating tires, mirrored normals, hollow cabin or glowing black glass.
- Loader validates names and bounds, reports missing parts, and attaches visuals independently of chassis physics. Keep a finished procedural coupe with identical node names available if the asset fails. Do not ship a box placeholder. Log which model was tested.

## Implementation architecture

Use Node LTS, npm lockfile, vanilla TypeScript strict, Vite, Three.js WebGL 2, @dimforge/rapier3d-compat, built-in GLTFLoader, Web Audio and DOM/CSS. Vitest for rules, Playwright for browser coverage. Install compatible package versions and commit package-lock.json. No CDN, server, account system, remote font or API. Use original geometry, shaders and synthesized effects. Keep original source files and a licence manifest including dependencies and attribution for any borrowed materials.

| Module under src/ | Responsibility |
|---|---|
| core | Boot, async asset and WASM readiness, state transitions, seeded RNG, fixed loop, disposal |
| vehicle | Input smoothing, chassis, grip, wheel contacts, damage, component inventory and visual adapter |
| world | Centreline samples, road meshes, colliders, route graph, checkpoints and sectors |
| gameplay | Sacrifices, survivors, resources, disaster schedules, scoring and endings |
| rendering | Chase rig, sky, lights, materials, quality settings, particles and effects |
| ui and audio | DOM overlays, touch input, captions and speed-driven sound |
| data and tests | Tuning constants, authored roads, seed fixtures and repeatable checks |

### Simulation and data contracts

1. Boot → Garage → Armed → Driving → Results. Paused stores prior state. Failed initialization shows retry. One render loop and one input manager for the application lifetime. Reset per-run objects without duplicating listeners.
2. Metres, seconds and radians internally. Fixed 1/60 s physics step. Clamp frame delta to 100 ms, allow six steps, interpolate visuals. Apply slowdown to simulation and countdown together. Pause when hidden and discard accumulated time on return.
3. RunState owns seed, tick, secondsLeft, route edge, safe transform, HP, component flags, active upgrade, passengers, consumed stops, triggered events and result. Commands enter through one queue. On each tick validate actions, update motion, resolve damage, time and finish, emit effects once. HP or clock reaching zero overrides finish on the same tick.
4. Compose steering from speed-based yaw limit, lateral damping and traction. Use a dynamic Rapier chassis with four downcasts excluding itself, spring damping, upright assist and anti-roll. CCD for fast chassis. Use continuous or overlapping static road colliders without raised seams. Derive wheels from ground samples. Clamp boost, reverse and air steering. Cue grip loss with skid audio and trails.
5. Sample route curves every 2–4 m. Generate matching road strips, shoulders, visual markings and safe poses. Store edge IDs for forks. Gate finish by ordered checkpoint IDs. Calculate distance along remaining edges, never distance through buildings. Save checkpoints on stable ground outside hazards. Restore a validated path around missed landings without refunding sacrifices.
6. Target 3.2–3.6 km driven, 125–153 s at 85–92 km/h before stops. Benchmark with actual runs. Tune lane widths, route lengths and braking using observed travel times. Make the clean all-rescue bypass route finish within 175 s in a skilled test. Include visible advance signs at least 100 m before forks.
7. Track sacrificed flags as authoritative. Door rails deploy on fixed sockets. Assisted jump follows a tested launch arc with safe landing and bounded steering. Gate swaps collision only after opening. Turbo terminates after 3 s. Preserve outcomes after recovery. Verify bypass for all 16 component masks per route and seed, including zero passengers.
8. Schedule hazards by route progress and seed. Reserve one safe lane, warn at least 2 s before impact at maximum approach speed, deactivate completed events. Use authored animated pieces and pooled nonblocking debris. Do not simulate entire buildings. Test three patterns across all four route combinations.
9. Store versioned settings and top records in localStorage with invalid JSON and disabled storage fallback. No analytics. Start audio on interaction. Separate engine, skid, alarm, impact, wind and UI buses with output limiting. Smooth RPM changes. Fade on pause. Preserve mute. Original nonmusical audio only for this release.

## Four development phases

| Phase | Time from start | Deliverable | Exit test |
|---|---|---|---|
| 1 • Handling and visual benchmark | 00:00–05:00 | Setup, garage, finished first street, driving, one complete sacrifice encounter, camera, sound, mobile and restart | Complete both choices and bypass, compare screenshots and repeat three times |
| 2 • Complete the run | 05:00–11:00 | Full route, two forks, all abilities, four rescues, pickups, damage, endings, seeded hazards and records | All four routes finish. Test failures, all seats, and no-spend escape |
| 3 • Art and experience | 11:00–17:00 | Custom vehicle, complete scenery, storm, audio, effects, HUD, ending and production preview | Signed-out preview playable. Review six key shots and actual phone performance |
| 4 • Release | 17:00–21:00 | Freeze features, playtest, fix, profile, deploy, retest public link and submit | Verify production win, loss, restart, mobile input, link, credits and confirmation |

### Phase 1 • Five hours

Allow 30 min setup, 90 min handling and camera, 80 min street and car finish, 60 min first choice, 40 min tests. Use the separate prompt. Save startup, driving and sacrifice screenshots. Record real FPS with device and resolution. Gate on controllable handling and instantly readable cost.

### Phase 2 • Six hours

Use 90 min for roads and branches, 75 min for remaining sacrifices and damage, 75 min for stops, abilities and supplies, 60 min for hazards, 60 min for endings, replay and route checks. Data-drive encounters. Validate mandatory and optional paths. Capture a complete run before adding more art.

### Phase 3 • Six hours

Reserve 90 min for vehicle creation/export and integration. Give environment and lighting 110 min, storm and effects 55 min, sound and UI 65 min, profiling and preview 40 min. Reuse original modular components with authored colour, scale and skyline variation. Preview the build on the actual host before the release phase.

### Phase 4 • Four hours

Allow 45 min for fresh-player feedback, 75 min for high-impact fixes, 45 min regression and performance, 35 min final deployment and phone check, 40 min for submission and contingency. Protect this window. Start earlier if the contest deadline would reduce it. Keep breaks within the day and defer optional extras before cutting validation.

## Visual acceptance and profiling

Inspect garage, first skyline, deployed door rails, flooded fork, storm bridge and ending at 1440×900 and phone landscape. Compare captures before and after changes. No untextured geometry, visible cracks, clipping camera, stretched HUD, texture flickering, unreadable low-light roads or repeated identical building rows. Use a gold rim on yellow paint against slate blue storm clouds. Keep highlights below clipping. ACES tone mapping, sRGB output, image-based reflections, close directional shadows, contact shading, subtle bloom and layered distance fog. Wet road highlights must follow lighting. Keep brake lights and lane contrast legible in rain.

Use instanced architecture and trees, shared textures, pooled debris, distance culling and cached geometry. Target 60 FPS desktop and stable 30+ phone. Measure 60 s including a collapse. Track p95 frame time, calls, triangles and heap after 10 retries. Aim ≤20 ms p95 desktop, ≤40 ms phone, ≤180/90 calls, ≤800k/250k visible triangles. Cap pixel ratio at 1.5/1.25. Adjust distant shadows, resolution and decorative particles first. Retain hazards, lane markers and readable vehicle detail on all devices. Aim for ≤15 MiB initial transfer and <8 s first drive on fast broadband. Measure a cold load. Record untested hardware as unverified.

## Release checklist

- Run npm ci, npm run typecheck, npm test, npm run build, npm run test:e2e and npm run preview. Host the production output locally, never open index.html via file URL.
- Test keyboard, simultaneous touch, pause on blur, recovery, resize, reduced motion, muted audio, disabled storage, missing GLB, WebGL unavailable, countdown expiry, health loss, same-seed replay and fresh seed. Check no console errors or missing files under normal operation. Never represent simulated tests as real phone checks.
- Inspect dist/index.html and asset paths. Keep under 1,000 files and every asset below 25 MiB. In Cloudflare Workers & Pages create a Pages Direct Upload project, upload dist with index.html at its root and publish. For subsequent builds upload to the same project. Keep the previous working dist archive for rollback. Direct Upload does not require GitHub or a custom domain.
- Test the pages.dev URL signed out over a second connection. Check the URL after refresh. Confirm no login, purchase or download, then submit the public URL and one-line pitch at the official site. Optional gameplay video. Keep confirmation and the link live. Deadline 31 December 2026, 11:59 PM IST. Entries are final subject to the organizer's broken-link procedure.

[Challenge rules](https://astragamechallenge.com/terms) · [Submission guide](https://astragamechallenge.com/guide/) · [Cloudflare upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Limits](https://developers.cloudflare.com/pages/platform/limits/)
