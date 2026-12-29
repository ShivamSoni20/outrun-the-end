# Phase 1 test report

## Result

The opening is playable in the production build. All three paths reached the opening checkpoint in keyboard-driven Chrome checks with no recovery and no page errors. The full game remains outside Phase 1.

## Verification

| Check | Result |
|---|---|
| TypeScript strict checking | Passed |
| Vitest rules | 11 passed |
| Production build | Passed |
| Playwright Chrome suite | 8 passed |
| Production keyboard drives | Rails, jump and bypass passed |
| Three consecutive retries | Passed, body and scene counts unchanged in browser test |
| Touch pointers and cancellation | Passed in landscape emulation |
| Missing GLB and WebGL failure | Procedural car and loading error screen verified |
| Pause, blur, recovery and failure | Passed with browser fixtures and rule tests |

The production drive script used only keyboard input and read-only diagnostics. Its browser had no position-changing fixtures. The script steered along the route, chose Q or E where applicable, and left the bypass undecided. Browser fixture tests separately exercise state transitions and safe recovery.

## Measurements

Google Chrome 159.0.8154.113 on Windows, headless, 1440 × 900. Landscape touch emulation used 844 × 390. These are browser measurements, not physical phone or GPU benchmarks.

| Route | Time remaining | Recoveries | Page errors | Draw calls at finish | Triangles at finish |
|---|---:|---:|---:|---:|---:|
| Rails | 161.62 s | 0 | 0 | 78 | 71,796 |
| Jump | 161.20 s | 0 | 0 | 86 | 72,756 |
| Bypass | 161.38 s | 0 | 0 | 90 | 75,116 |

The browser's recorded frame interval p95 was approximately 16.9 ms in these runs. The game clamps recorded intervals to 100 ms, and headless scheduling limits interpretation. No real-device 60 FPS or 30 FPS claim is made. The supplied GLB measures 1.90 × 1.45 × 4.50 m, 59,818 triangles, 10 materials and 1,651,724 bytes. Its material count exceeds the plan's target of eight.

## Visual evidence

`artifacts/` contains production captures for garage, reveal, decision, crossing, merge and result for each route, plus `driving-results.json`. The landscape touch capture is `test-results/phone-landscape.png` after running the browser suite. The captures were inspected for framing, route readability and overlap. Browser tests also capture the choice and checkpoint screens.

## Limits and manual checks

- Test on a real landscape phone with two fingers on steering and gas. Check safe-area spacing, pointer cancellation, frame rate and thermal behavior.
- On a desktop with hardware WebGL, drive each route manually. Press Q or E when the cost appears, and drive a third time without choosing. Check the door animation, jump landing, road seams and visibility of the ferry.
- Hold R for one second before and after spending a part. Confirm the three-second penalty and retained part loss. Pause during the decision and confirm the clock and choice remain stopped.
- Listen for engine, impact, skid and deployment sounds, then check mute and reduced motion. Audio quality and controller feel need a human playtest.
- The supplied model uses ten materials. Its publication rights have not been independently verified. The production JavaScript bundle is about 2.87 MB before compression and Vite reports a large chunk warning.
- Ten-retry heap profiling, cold broadband load measurement and physical mobile testing remain unverified. The skyline and weather use procedural art, and the visual finish should be reviewed on the target display.
