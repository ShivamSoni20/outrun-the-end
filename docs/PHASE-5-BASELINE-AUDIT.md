# Phase 5 baseline at 878f06e

The PRD calls for three passengers, 180 seconds and irreversible trades. Keep the existing simulation and route rules. Boot currently binds one supplied model, one clean clone, damage effects and a wheel rig directly in main. The model contract already validates nodes and dimensions. Finishing loses the yellow material name. Wheel travel and steering jump to the latest simulation state while spin interpolates. Garage view cycles three fixed angles. The merged garage walls lack service detail. Existing road generation, surface queries, streamed buildings and debris warrant regression coverage.

Production Chrome samples in artifacts/phase5/baseline measured 57.51 FPS at 1920x1080 Auto and 60.00 at 844x390 Low. The smaller viewport simulates touch on desktop. Run node scripts/benchmark5.mjs local baseline against the original build to repeat.
