# Asset licenses

The project has no runtime dependency on remote art, fonts or recordings.

| Asset | Source and status |
|---|---|
| VX-8 GLB | User-supplied `VX8-v2.glb`, copied to `public/models/VX8.glb`. External publication rights have not been independently verified. |
| Blender source and reference image | User-supplied files at the repository root. They are preserved and excluded from the production bundle. |
| Roads, terrain, buildings, vegetation, water, sky, signs and ferry | Original procedural geometry, shaders and canvas textures in `src/world` and `src/rendering`. |
| Vehicle fallback and visual effects | Original procedural code in `src/vehicle` and `src/rendering`. |
| Interface | Original HTML and CSS using system fonts. |
| Audio | Original Web Audio synthesis in `src/audio/engine.ts`. No samples or music are bundled. |

The supplied model is used as provided. Runtime material adjustments do not modify the source file. Confirm the rights to distribute the model before any public release.

## Provenance

| Material | Creator and source URL | Attribution and modifications | Local path |
|---|---|---|---|
| VX-8 | Supplied by the user. Original creator and source URL were not provided. | License and required attribution are unknown. Runtime paint, glass and trim materials are adjusted. Geometry is unchanged. | `public/models/VX8.glb` |
| VX-8 source and reference | Supplied by the user. Original creator and source URL were not provided. | License and required attribution are unknown. Files are unchanged. | `VX8-v2.blend`, `VX8-v2.glb`, `VX8-v2.png` |
| Procedural scenery and textures | Project-authored code. No external source URL. | Generated locally at runtime. No external attribution required. | `src/world/`, `src/rendering/` |
| Procedural vehicle, interface and audio | Project-authored code. No external source URL. | Generated locally. No external attribution required. | `src/vehicle/`, `src/ui/`, `src/audio/` |

## Software

| Package | License |
|---|---|
| Three.js and its examples | MIT |
| Rapier compat | Apache-2.0 |
| Vite and Vitest | MIT |
| TypeScript and Playwright | Apache-2.0 |
| Three.js type definitions | MIT |

Exact versions and transitive dependencies are recorded in `package-lock.json`. Upstream license texts are included in the installed packages. The earlier [asset manifest](LICENSE-MANIFEST.md) remains available.

Phase 4 adds locally generated streetscape geometry, surface variation, passenger details and a synthesized ferry horn. No external artwork or recordings were added. Publication rights for the supplied VX-8 still require confirmation.
Phase 4.1 meadow meshes, grass clusters, deck markings and collision proxies are original procedural work. No third-party art was added. VX-8 publication rights remain unconfirmed.

## Phase 5

[Venice Sunset](https://polyhaven.com/a/venice_sunset) by Greg Zaal, [CC0](https://polyhaven.com/license). [Original 1K HDR](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/venice_sunset_1k.hdr) stored at public/venice_sunset_1k.hdr. Ranger geometry is original project code. The Ferrari example is excluded pending license verification. See [asset notes](PHASE-5-ASSET-PIPELINE.md).
