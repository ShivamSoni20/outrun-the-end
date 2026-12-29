# Asset and dependency inventory

No remote assets, fonts, music, or recordings are used at runtime.

| Material | Source | License / status |
|---|---|---|
| VX8 car | User-provided `VX8-v2.glb`, copied to `public/models/VX8.glb` | User-supplied; external publication rights not independently verified |
| Blender source and reference PNG | User-provided files at workspace root | Preserved, not shipped in `dist` |
| Procedural fallback car, roads, buildings, signs, UI | Original code generated for this project | Project source; no third-party art |
| Engine and sound effects | Original Web Audio oscillators and noise synthesis | Project source; no samples or music |
| Three.js and bundled examples | `three` npm package | MIT |
| Rapier 3D compat | `@dimforge/rapier3d-compat` npm package | Apache-2.0 |
| Vite | `vite` npm package | MIT |
| Vitest | `vitest` npm package | MIT |
| TypeScript | `typescript` npm package | Apache-2.0 |
| Playwright | `@playwright/test` npm package | Apache-2.0 |
| Three.js type definitions | `@types/three` npm package | MIT |

Exact dependency versions and transitive resolution are recorded in `package-lock.json`. Installed packages contain their upstream license texts. Source brief documents were supplied by the user. No challenge-site content or outside game assets were copied.
