# OUTRUN THE END
## Product requirements • Port Azure • competition release 1.0

**One car. Three seats. 180 seconds.** Get aboard the last evacuation ferry by spending parts of the car you still need. Bring as many people as you can.

Owner — Shivam Soni · Solo browser game · 21-hour target including setup and deployment · ₹0 additional spend assuming existing AI access. This defines a complete single-course release. Estimates are planning targets, not a guarantee. Use Outrun-Tech-Plan.md for delivery and Outrun-Phase-1.md for the first implementation.

## 1. Before starting

1. Register at [the challenge](https://astragamechallenge.com/), follow the stated eligibility steps, and review [terms](https://astragamechallenge.com/terms). Build the new game with GPT-6.3 Astra in ChatGPT. Start there with these files and request actual playable source. Keep the chat, original output and changes. Confirm any uncertainty about external coding assistance with the organizer. Registration and final submission are separate.
2. Prepare Windows 11, current Node LTS with npm, Git, an editor with Codex access, a WebGL 2 browser, and Blender if modelling. Check node -v, npm -v and git --version. Reserve a real phone for testing. Verify current AI usage allowance. No paid API, private key, domain or additional subscription required by the game.
3. Create a clean local repository. Copy these three documents into docs/. Keep the original vehicle source outside public/. Prepare a free Cloudflare Pages account. No GitHub connection is needed for manual upload.
4. Timebox custom modelling to 90 minutes within Phase 3. Start with the procedural vehicle. See the export contract in the tech plan. Avoid delaying the build for art.
5. Reserve time for meals, breaks and an independent test driver. If fatigued or behind, preserve QA and release time by dropping extras first.

## 2. Product and audience

Casual players should understand the destination at a glance. Skilled players should discover faster lines and finish with more survivors and fewer spent parts. Global audience, plain English, metric units, icons plus text, no knowledge of local culture required. Use a fictional unbranded yellow rescue coupe, a driver and three passenger seats. No gore or personal data. Port Azure is a directed coastal route with two forks, not a fully explorable city.

**Success test** — Four of five fresh testers can start, steer and explain the first sacrifice without coaching. Aim for three voluntary replays. Separately verify both branches of each fork, every ability, a no-sacrifice escape, a full rescue and both failure types. Record observations locally. No tracking scripts.

## 3. Required player journey

| ID | Moment | Behaviour and acceptance |
|---|---|---|
| P01 | Garage | Show the actual car, ferry beacon, Start, Controls, Settings, Records and Credits. State the aim, device needs and available inputs. No clock during loading. First throttle starts the clock. |
| P02 | First 15 seconds | Exit into low sunlight. A tower sheds debris across one lane. Player can steer around it. Show the ferry and countdown immediately. |
| P03 | First decision | A short gap offers door rails, suspension jump or an intact side road. Show exact loss and approximate detour before committing. First encounter targeted within 30 s. |
| P04 | Middle | Choose high expressway or flooded street, rejoin at the docks, then pick tunnel or coast. Route signs show risks, survivor icons and estimated time. No menus needed to steer through forks. |
| P05 | Final approach | Race a moving storm front. Spend turbo on the long straight or take the winding bypass. Bridge panels fall behind the car. Last remaining lane always physically traversable. |
| P06 | Finish | Cross the boarding line alive before zero. Show vehicle then and now, passenger names, elapsed time, sacrifices, rating, personal best, Retry and New Route. Results dismissible immediately. |
| P07 | Failure | At zero HP show Vehicle disabled. At zero time show Ferry departed. Explain the last critical decision and offer instant retry. No forced cutscene. |

### Vehicle rules

100 HP, arcade handling, acceleration, reverse, braking, speed-sensitive steering, handbrake drift and rechargeable normal boost while turbo exists. Top speed target 200 km/h, typical moving average 85–105 km/h. Collision severity uses impact speed along the contact normal. Ignore scratches under 4 m/s. Cap one impact at 30 HP, suppress repeat hits from one collider for 0.75 s. Losing both doors increases impact damage by 25% before cap. No random failures.

| HP | Visible state | Consequence |
|---|---|---|
| 81–100 | Clean | Full output |
| 61–80 | Scuffs | Cosmetic warning |
| 41–60 | Dented hood and cracked glass | Acceleration −5% |
| 21–40 | Smoke and exposed bumper | Acceleration −10% |
| 1–20 | Sparks and red warning | Acceleration −15% |
| 0 | Stopped | End run |

Two marked supply lanes let the player choose a repair kit (+20 HP capped at 100) or a grip upgrade (+10% wet grip for this run, capped at dry grip). Each lane pair pays once. Avoid a separate crafting screen. Damage, upgrades and missing parts persist throughout a run. Retry resets car state. Save records and settings only between runs to keep competition fair.

### P08 • Four irreversible decisions

| Spend | Benefit | Lasting cost | Visual proof |
|---|---|---|---|
| Both doors | Deploy paired telescoping wheel rails across a short gap | Less impact protection | Open cabin, rails remain |
| Jump struts | Assisted jump to marked landing zone | 15% less steering response | Spent external struts and lowered stance |
| Auxiliary battery | Open emergency gate to save about 10 s | Lose headlights and electronic arrows | Lamps and dash go dark. Reflective signs remain |
| Turbo cartridge | Three seconds of extreme acceleration | No more regular boost | Detached cartridge and dark boost gauge |

Each costs one available component. Spend only in a compatible approach zone. Show available options and cost on entry. Slow simulation and clock to 40% for at most 1.5 real seconds once per zone. Default to bypass if undecided. Lock selection once, ignore held input across zones and never consume an invalid choice. Normal boost and sacrificing turbo use separate controls. Sacrifices cannot be repaired. Recovery must preserve all choices.

### P09 • Passengers

Four marked stops on the common sections, three seats. Indicate the person's name, benefit and stop time before the turn. Within 8 m and below 10 km/h, hold F for 1.2 seconds. Leaving cancels progress. Show a boarding silhouette, name and one caption. Full seats disable boarding. No duplicates, swaps or penalties for declining beyond missed benefits. All passengers can be found regardless of route.

| Stop | Ability | Caption |
|---|---|---|
| Maya, mechanic | Immediately restore 25 HP, never spent parts | “I can patch that leak.” |
| Sofia, navigator | Warn about hazards 2 s earlier, even without battery | “Watch the crane on the left.” |
| Elias, engineer | Bypass the dock gate without battery cost | “I know the manual release.” |
| Noah, harbour pilot | Open a shorter ferry loading lane | “Use the service ramp!” |

## 4. Replay, scoring and endings

Retry repeats the same seed. New Route varies obstacle lanes, debris timing and supply positions within validated limits. Keep road geometry and survivor locations learnable. Three initial authored patterns suffice. No seed may require a specific ability.

Escapes rank by survivors first, intact components second, remaining whole seconds third. Display points = 10,000 × rescued + 1,000 × intact + floor(seconds left). Only successful runs set records. Store fastest escape separately. Show “Full cabin” for three rescues, “Shared escape” for one or two and “Solo crossing” for zero. Failure screens show progress without a victory score. Show the names of those aboard and one achievable next goal. Preserve the actual final vehicle for comparison with a clean garage snapshot.

## 5. Interface and access

- Keyboard — W/S or up/down accelerate and brake/reverse, A/D or arrows steer, Space handbrake, Shift normal boost, Q/E labelled contextual abilities, F rescue, hold R 1 s to recover, Esc pause. Recovery costs 3 game seconds, returns to the last safe road and grants no repairs or pickups.
- Phone — landscape, left steering pair, right throttle/brake, drift and boost, large labelled contextual buttons, rescue hold, pause and recovery. Support simultaneous steering and throttle. Use at least 48 CSS px targets and safe-area insets.
- HUD — time and ferry distance top centre, seats top right, route cue left, speed and HP lower right, parts along bottom. Keep the road centre clear. Always distinguish missing, ready and temporarily unavailable.
- Settings — mute, effects level, quality, reduced motion. Caption critical sounds. Pair orange warnings with distinct icons. Disable shake and flashes in reduced motion. Pause on blur, clear inputs and require explicit resume.
- Start screen covers keyboard and touch, landscape recommendation, WebGL 2 requirement and sound options. Show helpful error and retry if unsupported or loading fails.

## 6. Release scope

All numbered requirements and core controls above belong in the competition build. Visual baseline includes a detailed car, animated wheels, storm progression, three legible disasters, functioning lights, engine and impact audio, and a finished results screen. Scripted destruction, stylized passengers and procedural sound effects are acceptable final implementations.

Extras only after the public build passes — cockpit, replay movie, recorded voices, extra hazards, additional skins and custom soundtrack. Defer multiplayer, monetization, login, permanent progression, multiple cities and soft-body physics. If a core item fails, record the gap honestly and retest after repair.

**Submission pitch** — Escape a collapsing city in 180 seconds by turning your own car into a bridge, a power source or a last desperate jump. Who makes it aboard?

## 7. Engineering and quality requirements

The accompanying technical plan is part of this specification. Use strict TypeScript, Vite, Three.js, WebGL 2, Rapier and Web Audio. Static deployment, no runtime secrets or remote services. Supply source, lockfile, licence inventory, test results and deployment instructions. The car contract, control mapping, seed rules, performance checks and four delivery gates in the plan are binding for acceptance.

Target 60 FPS desktop and 30+ FPS phone. Verify on real hardware. A floating car, rough camera, illegible route, silent sacrifice, repeated input loss, missing art, mandatory dead end, broken retry or private link blocks release. Inspect the six representative frames defined in the technical plan. Publish the production build only after clean tests and repeat public checks before submission.

## 8. Delivery summary

| Phase | Hours | Required outcome |
|---|---|---|
| 1 | 0–5 | Playable, visually finished opening and three routes through first decision |
| 2 | 5–11 | End-to-end 180-second game including all core mechanics |
| 3 | 11–17 | Art, custom car, audio, HUD and hosted preview |
| 4 | 17–21 | Player testing, repairs, verified public release and submission |

Deadline 31 December 2026 at 11:59 PM IST. Check official terms before entry. Preserve a working build at each gate.
