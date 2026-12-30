# Coastal driving update

## Changes

The VX-8 and Ferrari 458 Italia can be selected in the garage. Body, trim, glass and rim colors are saved independently. The Ferrari uses the official Three.js example GLB with local Draco decoding and runtime material and equipment adaptations. Attribution is in [asset licenses](ASSET-LICENSES.md).

The drivetrain now limits acceleration by available wheel power and grip, applies rolling and aerodynamic resistance, and uses separate speed limits for each car. Braking, steering, wheel spin, audio and camera field of view respond to velocity. The sport limit is 90.3 m/s before boost. Boost limits and the simplified tire model are game tuning choices.

Buildings have modeled window frames, projecting panes, balcony slabs, rails and rooftop equipment. Mountains use CC0 rock detail. Forest trees have volumetric branches and foliage, with a lighter 3D mesh at distance. Moving taxis have modeled cabins and wheels, kinematic collision bodies and reset with the run. The forest and taxi designs are procedural.

## Verification

TypeScript and the production build passed. Vitest passed 66 tests. The final full browser suite passed 18 tests, including the taxi reset and vehicle selection tests. The final production build also completed a Ferrari expressway/tunnel drive with three passengers. It reached 100 km/h at 3.35 simulated seconds. Earlier production runs completed all four route combinations with the Ferrari, and two VX-8 runs passed with the revised drivetrain.

The [review folder](../artifacts/coastal-review/) contains the garage and driving captures, timing samples and final Ferrari trace. Screenshots of scenery and paint were captured using the production preview. The timing sample on Intel UHD Graphics at 1920x1080 Auto averaged about 52.6 FPS with p95 33.4 ms. The 844x390 Low viewport averaged 60 FPS. These are short headless Chrome samples on one computer. Results will vary on other hardware.

## Limits

The city and forest remain procedurally generated. Some facades repeat, distant foliage uses simplified meshes, and traffic follows fixed routes. Taxis have basic colliders and no pedestrian simulation. Vehicle handling uses a simplified grip model and still needs physical controller and device testing. High Pass visual parity and simulation accuracy have not been established. The earlier Ferrari drive needed a recovery at a cargo obstacle. The final production drive is recorded separately above.

Run npm run build, npm test and npm run test:e2e to check the project. The scripts/benchmark-coastal.mjs and scripts/studio-coastal.mjs scripts capture performance and views after a build.


## HUD navigation update

The centered Q/E selection card has been removed from gameplay. Context actions remain available through the Q and E keyboard keys. Choice windows continue at normal simulation speed. A round route map now sits at the lower-left and follows the selected route ahead of the vehicle.

A direct Chrome preview confirmed the map canvas is visible at 100 by 100 CSS pixels on a 960 by 540 viewport. The central choice element is absent and the page reported no JavaScript errors. See [navigation capture](../artifacts/coastal-review/navigation.jpg). The production build passed after the change.
