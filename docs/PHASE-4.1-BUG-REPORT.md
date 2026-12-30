# Phase 4.1 bugs

- Rolling modified the steering axis. Separate pivots and a measured radius replace the old rotation order and 0.34 m constant.
- Terrain had no support and distance triggered recovery. Shared meshes now support the chassis. Recovery checks a support ray and clearance box and accepts stable grass poses.
- Curbs used inconsistent intervals. Expedition collision and rendering now share vertices.
- Fixed lane damage ignored impact speed. Rapier contacts now drive damage. Tests cover speed ordering, falling objects, movable rubble and sustained contact.
- Results obscured arrival. The CSS animation now waits until arrival ends.
- Live reload interrupted recovery testing. Disabling HMR and watching allowed a clean browser run. The grass test now checks resets directly instead of inferring them from braking time.
- The keyboard driver could stop just outside the rescue circle. It now considers lateral error.

Open checks include camera sweeps, slow motion transitions, recovery under obstruction near every fork, debris cleanup, audio and mobile hardware. Neutral steering aids remain on selected roads.
