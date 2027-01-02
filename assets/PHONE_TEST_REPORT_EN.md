# Emberdust — phone-view test report (390×844)

Date: 31 December 2026. Environment: artifact audit browser probe
(phone viewport 390×844, touch), not a physical phone. Painted building
and character sprites and the narrator voice unchanged. Nothing was
published externally. Per the "diagnosis first, then 'now change it'"
rule, no game code was changed in this run.

## Tested — results

- Start screen (Campaign / Endless / Free game), mission 1 start in one
  tap, painted board visible immediately, no black screen. OK.
- Campaign mission 1: guided hut placement (cost deducted), goal banner
  advanced to the greenhouse, porters delivered tribute 20/40 then
  40/40, mission won in 2:18 with 2 stars, mission 2 unlocked. OK.
- Mission goal banner tap starts guided placement. OK.
- ☰ menu: resume, mode switch, restart, save & exit, speed, sound,
  music, narrator, language, panels, chronicle, rules. OK.
- Save + Continue after reload restored mission 2 state. OK.
- Camera panel: rotate left/right works, whole-map view works, zoom
  buttons present. Pinch and two-finger twist not testable by probe.
- Fog of war: own settlement bright above fog, 18–20% explored. OK.
- Decision tree visible in campaign menu (10 missions, branches,
  4 faction reputations). Post-mission castellan decision exists but
  see Bug 1.
- Free game and Endless both start with guided placement. OK.
- Console: zero errors/warnings in all steps (only external request:
  Google Fonts, blocked in audit by design).

## Bugs / notes (reproduction)

1. **Important:** finish mission 1 on a phone → tap the immediately
   visible "▶ Next mission". The castellan decision panel renders
   below the fold on the win screen, and starting the next mission
   calls `clearPendingDecision()`, permanently discarding the unmade
   decision (no reputation/mods). Reloading rescues it via a modal;
   the natural button destroys it. Fix idea: move the decision panel
   above the end-screen buttons or gate "Next mission" until chosen.
2. "Whole map" view: board fills only ~1/4 of phone width; zoom fit
   ignores the 390 px viewport.
3. Default phone framing: board diamond occupies the top ~55% of the
   382×686 canvas; bottom ~35% is black void.
4. Placement mode stays active after placing; a second tap builds a
   second hut and charges again (RTS-typical, surprising in guided
   mission goals).
5. A11y: 🔊 and 🎙 buttons in the ☰ menu have no accessible name.

## Performance / memory (code analysis + observation)

- Phone profile: DPR cap 1.75 (boost to 2.25 zoomed in, blocked after
  stutters), no per-character `ctx.filter`, particle cap 56, HUD
  every 0.25 s, autosave every 15 s.
- Terrain bake 48×34 at TS=40 on phones ≈ 2000×1440 (~11.5 MB per
  RGBA layer); intermediate layers freed, road patches instead of
  full rebakes, 140 ms bake throttle, Endless lowers TS as the map
  grows so bake memory stays constant.
- LRU-capped caches (props, ember tiles 340, shards 512, building
  aprons in a WeakMap); old background/atmosphere layers freed.
- Per-frame allocations pooled (`_savedPool`, `_moversList`), depth
  sort in place, HUD/minimap not redrawn every frame. No obvious leak.
- Assets total 8.9 MB: WebP art 3.9 MB, narrator MP3 3.8 MB
  (PL intro 1.1 MB + EN intro 1.2 MB), JS/CSS/HTML 1.2 MB.
  51–52 images seen at start, 0 broken.
- Canvas context-loss and return-from-background recovery handled.

## Not tested

Physical phone (real FPS, heat, pinch/twist gestures, audio by ear,
Muse webview, GitHub Pages); long play (raids, worm, combat,
missions 3–10, other worlds, Endless chunk growth, async multiplayer
ZAR1, hot-seat); in-mission event decision modal (did not trigger).

## Fix status (31 December 2026, after the report)

- **Bug 1 — fixed:** the castellan decision panel (`#endDecision`)
  moved to the top of the mission-end sheet (under the title, before
  the epilogue and chart) and the sheet opens scrolled to the top, so
  on 390×844 the options are visible without blind scrolling.
  Next-mission buttons appear only after choosing; "Repeat mission",
  "Next mission" and starting a new game from the menu never silently
  discard an unmade decision — the first tap arms a warning, the
  second deliberately skips it, and the panel/modal offer an explicit
  "Skip this decision" with confirmation. Exiting to the menu shows
  the decision as a modal over the campaign menu.
  Root cause of the visible button: `.bigbtn{display:block}`
  overrode the `hidden` attribute, so the legacy "▶ Next mission"
  showed despite `hidden=true` — fixed with
  `.bigbtn[hidden]{display:none}`.
- **Note 4 — fixed:** placement mode ends after a building is placed
  (bar disappears, a second tap selects an object); cancelling with
  "✕ Done" also ends the mode with a message. Road/demolish painting
  unchanged.
- **Note 5 (a11y) — fixed:** the 🔊 and 🎙 buttons in the ☰ menu have
  PL/EN `aria-label`s (same names as in the HUD).
- Notes 2–3 (whole-map framing / black void) unchanged in this round.
- Saves unchanged: `zaropyl-autosave-v4` / `zaropyl-campaign-v1`;
  performance limits and caches unchanged. Nothing published externally.

## Campaign-test fix round (31 December 2026)

Probe test at 390×844, campaign from mission 1 to the start of mission 3:

- **Mission 2 softlock — fixed.** Cause: porters gather only from
  discovered deposits, and at the start of mission 2 (also 6 and 10) no
  discovered deposit was reachable by road — the smelter stood idle at
  0/60 tribute. The terrain generator now guarantees an ashland pocket
  with a deposit just past the end of the eastern road (discovered from
  the start) on every board; simulation of m1–m10: at least 113
  reachable raw material at start everywhere. In game, tribute grew
  after placing the smelter (25/60 after ~40 s) and mission 2 was
  completed. Safety net: when a connected smelter has no reachable
  discovered deposit, the goal chip and the smelter's idle reason say
  plainly to scout with the castellan or extend a road, instead of
  staying silent.
- **Auto-spot / occupied tile — fixed.** People no longer block a
  building order (they step out from under the finished building), so a
  suggested spot no longer becomes "occupied" by a porter or a bandit
  in the fog. Suggested-spot rings are validated live, and building
  inheritance bumps the road version (connectivity cache). Rules text
  corrected.
- **Contradictory hints — unified.** The dock ★ respects the tutorial
  step and the current goal chip's tool; reasons tell the truth ("the
  colony has no greenhouse yet" ≠ "food is low"). The mission task
  panel shows the same next step as the chip (smelter prerequisite,
  crises). In mission 2 the chip and dock both pointed at the cistern.
- **Skipped decision — fixed.** Event triggers are based on tribute
  progress: m1 at 15 emberdust (previously 150 s — a fast player
  finished before the event), m3/m5/m8 gained a progress trigger. In
  the test, the m1 event ("A wanderer from the ashlands") and m2 event
  ("Drought in the valley") appeared before mission end and paused play.
- **Hitboxes — silhouettes.** Selection, orders, demolition and the
  tooltip go by the painted sprite's silhouette first (building roof,
  character), then by tile; a bandit only when visible in fog. Sprites
  unchanged. A tap in the middle of the board selected the castellan
  with the order bar.
- **EN localisation — completed.** A critical missing comma in
  `EN_PATTERNS` crashed translation of every non-dictionary string. A
  programmatic audit of all strings added ~450 translations
  (decisions, events, discoveries, endless/multiplayer, rules, aria)
  and patterns for dynamic messages. Menu, HUD (EMBERDUST/SUBJECTS),
  chip and placement bar verified live in EN.
- **HUD — misalignments fixed.** Resource labels fit their columns
  (no icons on phone, PL and EN), the goal chip leaves a column for
  the camera buttons also in placement mode, and mission-end buttons
  sit in normal flow without covering the goals.
- Test run: mission 1 completed (event + "Reserve for the people"
  decision), mission 2 completed (smelter, cistern, cottages, event,
  "Song of silence" decision), mission 3 started, EN switched in game.
  No console errors. Still no physical phone: real FPS, heat,
  pinch/twist gestures and audio by ear remain to check on a device;
  missions 4–10, worlds, Endless and multiplayer were out of this
  round. Sprites and narrator unchanged; nothing published externally.

## Pages10 round — EN campaign after the bug notes (2026-12-31)

Phone viewport 390×844, EN version, touch controls: mission 1
finished in 3:26 (2/3 stars, tribute 40/40), castellan decision
visible without scrolling, one mission-2 button, mission-2
briefing with goals. Mission 2: smelter → cistern → greenhouse
→ cottage, finished in 4:01 (3/3 stars, tribute 100/50, food
49/80, morale 94%, max noise 12%), with no tribute stall and no
food crisis. Smelter/greenhouse ghosts stood clear of existing
masses, the bar stated the auto-road and porter route plainly,
and the chip diagnosed the tribute stage. After mission 2, the
mission-3 briefing and whole-map camera in a ±45° frame. No
console errors, no horizontal scrolling. Still to check on a
physical phone: FPS, heat, pinch/twist and audio by ear.

## Round pages11 (31 Dec 2026, ~14:20 CET)

Phone view 390×844: mission 1 (smelter placed from the bar, water
84→68, stone 34→31, greenhouse goal), whole map via compass, free
game from the menu. No console errors. Note 3 closed: unexplored
fog is warm ash with drifts and sparks (alpha 255, terrain still
hidden), settlement framing lower and closer (zoom 2.8, centre
53%). Performance: terrain, fog and baked cliffs/territory draw
only the in-frame slice; the atmosphere vignette drops out when
drawing exceeds 16 ms. Sprites and narrator untouched; a physical
phone still needs checking.


## Round pages12 — campaign 3–10 priorities (31 Dec 2026)

Phone view 390×844 in audit/probe: the menu shows the full settlement
core width without cropping the dew tower; mission 1 start shows the
settlement, smelter ghost and a suggested-spot ring between the goal
chip and placement bar; the compass shows the whole map inside the
safe frame. No console errors or horizontal scrolling. Source/Node
tests: syntax of all JS modules and assembled EN auto-road, rival,
water, hunger and noise messages. Full missions 3–10 were not played
through in this round; a physical phone, FPS/heat, pinch/twist and
audio by ear still need device checks. Painted sprites and narrator
unchanged; nothing was published externally.
Player/visit counter (Abacus, no account) added to the menu; the
audit blocks external network so the stats line hides silently —
to confirm on the public link.

## Pages15 round — from-scratch play notes (31 Dec 2026)

Playing from scratch on the GitHub Pages build (missions 1–2 finished)
produced a bug list; fixed in this round, sprites and narrator
untouched:

- **Build click** — the ghost followed the cursor under the panel and
  landed in fog, so the first "Build" click only rescued the ghost
  and the red error message lingered. Moving the cursor onto the
  placement bar now restores the last good tile and clears the error
  flash at once — one click builds.
- **Campaign reset / next mission** — decision effects now count only
  from missions before the current one, so an old save no longer
  leaks into a mission-1 replay. "Next mission" is the direct
  successor of the finished mission (not the campaign frontier —
  replaying mission 1 used to offer mission 11), the menu offers the
  campaign frontier, and "🌳 New campaign from scratch" sits on top
  of the campaign panel and also clears the autosave and world
  inheritance. A decision made earlier is labelled as such.
- **Tribute numbers** — header, mission goal, menu and summary show
  the same effective tribute (previously 50 in the header, 40 in the
  goal). Starting food no longer exceeds capacity (no more 92/80),
  and goal progress tells the truth (57/40, not a capped 40/40).
- **Portrait layout** — duplicate Campaign/Free-play tabs removed
  (mode cards remain), mission-end buttons sit before the chart and
  stats, and in tablet portrait the canvas ends at the map so the
  dock and panels enter the screen without empty space.
- **Mission tension** — digging and ashland footsteps are much louder
  (previously 2% max, the burrower was decoration); mission 1–2 stars
  are harder (7 minutes; silence 45%; granaries 55). Chronicle
  chapters no longer pop back to back, and the decision modal states
  plainly: one click chooses and applies the effects.

## Round pages16 — phone thermal tier (2026-12-31, background work)

Probe test at 390×844: campaign mission 1 (refinery via the
"✓ Place" bar, 2× speed, tribute 15/40 after ~40 s with the
"Wanderer from the ashlands" decision event before mission end,
goal chip moved on to the greenhouse), then ☰ menu → Free play →
guided refinery placement. No console errors, no horizontal
scrolling. Painted sprites and narrator unchanged; nothing was
published externally.

- **Thermal tier (`PERF_TIER`)** — when phone drawing stays above
  14 ms for ~1.5 s (not a single heavy terrain-bake frame), the
  game drops only decoration: the full-screen atmosphere vignette,
  half the particles (cap 56→28) and half the HUD refreshes
  (0.25→0.5 s). Full quality returns after ~3 s of drawing below
  9 ms; a previously lowered DPR never goes back up. Before, the
  vignette dropped only above 16 ms and HUD/particles had no
  lighter mode — a phone that heated up once kept full load for
  the rest of the session.
- Removed a dead reference to a non-existent box-select button
  (`btnBoxSel`); box selection remains Shift+drag.
- Asset version raised to `pages16` in every CSS/JS link (guard
  against mixed file versions from phone cache).
- Still to verify on a physical phone: real FPS, heat, pinch/twist
  and audio by ear; missions 3–20 and Endless growth were outside
  this round.

## Round pages17–18 — compass, allocations and campaign 1–20 PL/EN playthrough (2026-12-31, background work)

Probe test at 390×844: campaign mission 1 (refinery via the
"✓ Place" bar, tribute 15/40 after ~45 s, the "Wanderer from the
ashlands" event before mission end, choice applied with one tap),
then ☰ menu → Free play (guided refinery placement, goal chip
warned about food before the crisis). No console errors, no
horizontal scrolling. Painted sprites and narrator unchanged;
nothing was published externally.

- **Compass / whole map — fixed.** Tapping the compass right after
  a UI change (placing a building, goal chip changing height)
  framed the board using the safe-rect cache from before the
  change (350 ms), so the board landed small in the middle of
  empty backdrop and only a second tap showed the whole map.
  `camFit()` now clears that cache, as `camHome()` already did.
  Note: in the probe the first frame after the 45° rotation is still
  narrower than after a second tap — to diagnose further on device.
- **Fewer allocations on the phone.** The entity and build-queue
  loops in `draw()` no longer create a closure (IIFE) per entity
  per frame — layer error handling was extracted to `layerError()`,
  error isolation unchanged. The state-key list in `draw()`, the
  simulation tick groups (`stepSim`) and the interpolation
  snapshot groups (`snapshotMovers`) are reused arrays instead of
  new ones 60–180×/s; less GC work in the middle of drawing.
- Asset version raised to `pages18` in every CSS/JS link (guard
  against mixed file versions from phone cache).
- Still to verify on a physical phone: real FPS, heat, pinch/twist
  and audio by ear; missions 3–20 and Endless growth were outside
  this round.

- **Campaign 1–20 PL/EN playthrough (Node harness + probe).** All
  20 missions: start, guided refinery placement and 240 s of
  simulation — tribute flows in every mission, no softlock, no
  errors; completing objectives → end screen → post-mission
  decision → choice works for 1–19, finale m20 has no decision.
  In-mission events m1–m20 trigger and apply effects; puzzles
  m11–m20: a wrong answer does not advance the step, correct
  answers solve and count toward the objective; world buildings
  have valid spots and place successfully, world units are
  available in the barracks. Unlock graph, maps, modes, characters,
  sprites, world intro videos and PL/EN narrator are complete.
- **EN — playthrough gaps fixed:** post-m5 decision ("Warsztaty
  seniora" + description), post-m8 (temple description), post-m9
  (full text and Overlord/Talu reputation labels), m4/m8 events
  (option descriptions) and the Overlord's fountain, Porters'
  workshop and Overlord's monument buildings showed Polish text or
  half-translated pattern output. After the fix, the string audit
  of campaign/decisions/events/puzzles/buildings finds no Polish
  diacritics left in the EN version.

## Round pages19 — compass after rotation, long game, anti-annoyances (2026-12-31, background work)

Compass diagnosis in numbers (Node harness, 390×844 phone
geometry): the rotation anchor in `updateCam()` added its own
shift to the `camFit()` target, so the first compass tap after
rotating landed 74–121 px off (board clipped at the side) and
only the second tap — angle already settled — framed it exactly.
Fix: a programmatic camera target (`camFit`, `centerCam`) is
locked against the anchor until the springs settle; manual
rotate/pan/zoom clears the lock itself. The fit picks an angle
from the nearest cardinal orientation and ±45° from it (after a
180° rotation the board no longer spins back to north); on a zoom
tie the angle closer to the current one wins. Harness: rotation
0°→45°→…→360°, fit#1 == fit#2 to the pixel (angle, zoom, bbox),
manual rotation still holds the centre. Probe 390×844: mission 1,
smelter from the "✓ Build" bar (water 84→68, stone 34→31),
rotate ⟳ by 45° and to 90°, compass framed the whole map at once
every time, framing after the 1st and 2nd tap identical, own
buildings bright above the fog, no black board. Save → reload →
"Continue saved game" restored the mission with the smelter and
the greenhouse goal; free play and switching to EN in game
(HUD/chip/bar in English) OK. No console errors, no horizontal
scrolling; artifact audit pass.

Long game in the Node harness (economy bot, 1/60 step): free
play standard+AI won at 606 s (5 raids, burrower stir/hunt),
Endless seed tharune-7 for 900 s + 300 s after loading the save
(stage 2, chunk 48→62 tiles, 10 raids, 65 kB save, load
identical), campaign m1 finished at 151 s. Capped arrays hold
(history 240, parts ≤57, floats ≤6, commandLog, pulses); no
leaks or economy soft-locks — water/food crises carry ETA
warnings in the HUD (the bot deliberately overbuilt houses:
food at 0 for ~3 min, the game played on). Tick cost grew late:
60 s of simulation 2.7 s → 9–10 s in Node (vm); CPU profile:
`resolveBuildingCollision` 36%, `followPath` 21%,
`advanceGait` 8%, `inTerritory` 4%.

Anti-annoyances (no balance, sprite or narrator changes):
- picking a building: `ghostCandidates` 165→~11 ms, warehouse
  45→~11 ms (auto-road distance field 5.4→0.35 ms, candidate
  validation on the shared field, full BFS only when the route
  crosses the footprint); candidates, auto-road routes and
  road-to-tile routes identical before/after (comparison
  snapshot);
- plan-state fingerprint cached on versions (0.55→0.003 ms),
  plan cache as a dictionary, placement-ring validation only on
  state change (not every frame);
- late-Endless tick ~25% cheaper (60 s of simulation 9.5→7.4 s
  in the harness): collisions with early rejection, `followPath`
  geometry in reused buffers, avoidance without concatenating
  the people list, separation on a reused list, `cargoMass`
  without a dictionary object; simulated state after 300 s
  identical in unit positions and economy.
- Asset version `pages19` in every CSS/JS link.
- Still to check on Mar's physical phone: real FPS and heating
  (the Node harness inflates call costs), pinch/twist gestures,
  audio and narrator by ear. Nothing published externally.
- 390×844 probe (pages20): menu with the map as hero and painted
  sprites (no black board), mission 1 start with goal chip and
  smelter ghost, placing the smelter (`✓ Build`, build queue),
  camera rotation buttons, reload → `▶ Continue save` back in game,
  EN in game (pause menu and HUD in English), importing code
  `ZAR1.tharune-7.lenno.standard.none.1.50.300` in Endless options
  and starting with the ghost; 0 console errors, no horizontal
  scrolling. A raid and the `⚔ To arms` button were not forced in
  the probe (first raid comes minutes into a game) — one-tap
  defence is verified by the Node harness, not by a phone frame.
  The ghost chip was added after the probe, because the tribute
  note was hidden by the `.res .sub` CSS.
- Asset version `pages20` in every CSS/JS link.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear, GitHub Pages.
  Nothing published externally.

## Round pages21 — late-game and camera performance (2027-01-01, background work)

No balance, sprite or narrator changes; nothing published externally.

- **Building-collision grid (`09-units.js`).** `resolveBuildingCollision`
  was the hottest late-game simulation function (36% of CPU in the
  pages19 harness profile) because every character scanned every
  building each tick. Buildings now go into 4×4-tile cells widened
  by the push-out range (rebuilt only when the building list
  changes: `_bldVersion`/length/new game, Endless chunks included);
  a character checks only its own cell, candidate order matching
  `S.buildings`. Comparison harness (random dense towns, characters
  inside footprints and on edges, 8 ticks of drift): position/
  velocity/lean difference vs the full scan = 0. Node benchmark:
  60k calls with 56 buildings 13.9 → 2.8 ms (~5×; the harness
  inflates call costs, the direction is what matters).
- **Allocation-free camera per frame (`13-input-camera.js`).**
  `zoomMin()`, called every frame by the zoom spring, computed
  three board bounding boxes with corner arrays; `wholeMapFitZoom`
  now caches on a key (rotation quadrant, board size, safe rect —
  a chip/bar change invalidates the key) and `mapBBoxAt` computes
  the bbox analytically from the isometric projection, without
  swapping `cam.angle`. Agreement with the old corner computation:
  max error 4.6e-13 for angles every 5° and boards 48×34…76×58
  (harness). Whole-map framing and camera bounds unchanged.
- **Main loop (`21-main-loop.js`).** Overlay elements cached
  (previously `getElementById` ×9 plus an array and a closure every
  frame); the interpolation snapshot is skipped while paused/after
  game over, where alpha=1 and the list was unused.
- Asset version `pages21` in every CSS/JS link.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear.

## Round pages22 — followPath/advanceGait/inTerritory (2027-01-01, background work)

No balance, sprite or narrator changes; nothing published externally.

- **CPU profile after pages21** (Node harness, economy bot, free play
  standard+AI 0–600 s, self-time): `followPath` 26.6%, `advanceGait`
  6.7%, `inTerritory` 2.4%. Out of this round's scope, next candidate:
  `collisionCandidates` 11.4% (the pages21 grid; the vm harness
  inflates global-variable costs, direction is what matters).
- **`followPath` (`09-units.js`).** Route geometry is computed only
  up to the point past which further waypoints cannot affect the
  tick: the turn profile looks 2.6 tiles ahead, the steering point
  ≤0.8, and braking to the goal stops limiting speed once
  vStop(remaining)≥vmax (threshold + 0.25-tile margin; above it
  min(vmax,vStop)=vmax regardless of the exact remaining route).
  Long porter routes no longer cost full geometry every tick. Plus
  inlined `dist`/`clamp`, body springs expanded inline (same
  formulas, no string-keyed calls), avoidance with box rejection and
  local body coordinates.
- **`advanceGait` (`09-units.js`).** `cargoMass` once per call,
  inlined `clamp`, `exp(-dt*9)` cached per dt (identical value).
- **`inTerritory` (`11-ai-combat.js`).** Territory-building cache
  (centre + r²) in a closure, rebuilt only when buildings change
  (array identity/`_bldVersion`/length); `built` checked live. A
  globals-based cache was slower than the old scan in the harness —
  replaced by the closure. Microbenchmark (late game, 200k calls):
  1322 → 95 ms (~14×, harness), 0 mismatches vs the old code.
- **State identity:** simulation digest (unit positions/velocities/
  phases/cargo, buildings, resources, stats) after 420 and 600 s of
  free play bit-identical before/after. Late-game window 420–600 s
  of simulation: 14.3 → 11.9 s in the harness (~17% cheaper; harness
  numbers, not phone numbers).
- **Long harness simulation:** campaign m1 won in 145 s, m2 in 140 s
  (bot, objectives done), free play standard+AI won in 656 s
  (5 raids), Endless seed tharune-7: stage 2 and a 48→62-tile chunk,
  49 kB save → load digest identical, further 300 s without a
  soft-lock (the bot eventually dried the fief out — bot economy
  failure, not a hang). Free-play save/load at 420 s also digest
  identical with the same outcome after another 180 s.
- **390×844 probe:** menu with the map as hero and painted sprites,
  mission 1 (goal chip, smelter ghost, `✓ Build`: water 84→76 after
  a barrel delivery, stone 34→31, "under construction" chip), camera
  rotation ×2, compass framing the whole map immediately with an
  identical frame on the 2nd tap, own buildings/people bright above
  the fog, reload → "Continue save" back into the mission with the
  smelter built and the greenhouse goal, EN in game (menu, HUD, chip,
  bar), free play and Endless starting with the smelter ghost.
  Mission 2 was not probed in this round (a fresh campaign profile
  locked it; the harness is no substitute for the probe) — the
  mission 2 probe was closed separately in "Pages22 close-out"
  below. 0 console errors, no horizontal scrolling
  (audit: 0 px overflow), artifact audit pass.
- Asset version `pages22` in all 33 CSS/JS links.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear.

## Pages22 close-out — mission 2 probe (2027-01-01, background work)

390×844 probe, campaign mission 2 "Dew Valley". The probe profile was
unlocked without changing player-facing game logic: the audit probe
cannot inject localStorage, so mission 1 was completed inside the
probe itself (smelter, greenhouse, "Wanderer from the ashlands"
event, tribute 40/40 in 2:30, 2 stars, "Reserve for the people"
decision) — the probe's campaign save holds a completed mission 1,
like the planned test profile. Mission 2 started from the campaign
menu ("More options" → mission 2 briefing → "▶ Start mission"): map
as hero with painted sprites, no black board, goal chip "Build an
emberdust smelter by the road", smelter ghost with ring and the
"✓ Build / ⟳ Other / ✕ Done" bar (16 water, 3 stone, 4-tile porter
route; start: water 96/140, tribute 0/50, food 68/80, stone 40 —
decision effect). After "✓ Build" the cost was charged (stone
40→37, water 96→88 after a barrel delivery), the chip moved to the
mission-2 objective "Build a cistern (0/1)", and tribute started
flowing (5/50). Camera rotation ⟳ by 45° works, the compass frames
the whole map at once (second tap, same frame), own buildings and
people bright above the fog of war. Zero console errors in every
step, no horizontal scrolling (audit: 0 px overflow).

- **UI bug found by the probe — fixed.** In the expanded campaign
  menu options (`body.start-more`) the campaign panel was flexible
  (`flex:1; min-height:0; overflow:hidden`), so the mission 2 card
  with the "Campaign missions / Decision tree" row and "New campaign
  from scratch" did not fit its allotted height: the briefing
  buttons "▶ Start mission" and the tutorial spilled under the mode
  cards and were partly covered (text clipped). Minimal fix in
  `05-mobile-final.css`: in `start-more` the campaign panel and
  mission card take their natural height (`flex:none`), the whole
  sheet scrolls, and the mission list keeps its own 46dvh cap and
  scroll. Probe repeated after the fix: mission 2 briefing in full
  (main and optional objectives, buttons clear of the mode cards,
  no overlap), mission 2 start, smelter ghost and "✓ Build",
  cistern chip, camera rotation and compass/whole map — all as
  above, zero console errors.
- Asset version raised to `pages23` in all 33 CSS/JS links (UI fix;
  guard against mixed file versions from phone cache).
- No balance, sprite or narrator changes; nothing published
  externally.
- **Mar's physical phone still unconfirmed:** real FPS and heating,
  pinch/twist gestures, audio and narrator by ear, and webview /
  GitHub Pages behaviour still need a device check.

## Round pages24 — collisionCandidates in a closure (2027-01-01, background work)

No balance, sprite or narrator changes; nothing published externally.

- **Profile confirmed before the change** (Node harness, economy
  bot, free play standard+AI 0–600 s, self-time): `followPath`
  24.2%, `collisionCandidates` 10.0% (previous pages22 profile:
  11.4%).
- **`collisionCandidates` (`09-units.js`).** The building-collision
  grid state moved from globals (`_coll*`) into a closure — the
  same trick as the `inTerritory` cache in pages22. The function
  runs for every character every tick (movement + body separation)
  and its actual work is one cell lookup; the rest was a dozen-plus
  global-variable reads per call. Only `S`, `GW`, `GH` and
  `_bldVersion` stay global, read once into locals. The 4×4 grid,
  cell ranges and candidate order are unchanged.
- **Equivalence:** comparative test vs the full scan (dense random
  settlements of 56 buildings, characters inside bodies/on edges/
  off-map, 8 drift ticks): position/velocity/lean difference = 0.
  Free-play simulation digest (unit positions/velocities/phases/
  cargo, buildings, resources, stats) after 420 and 600 s
  bit-identical before/after.
- **Harness numbers (not phone numbers; the vm inflates global
  costs, direction is what matters):** microbenchmark 550k calls
  with 56 buildings: `collisionCandidates` 2037 → 556 ms (~3.7×),
  whole `resolveBuildingCollision` 2259 → 823 ms (~2.7×). Profile
  after: `collisionCandidates` 10.0% → 2.9% self-time. Late-game
  window 420–600 s: 6.6 → 6.0 s in the harness.
- **Long harness simulation:** campaign m1 won in 144 s (40/40),
  m2 in 137 s (50/50); free play standard+AI 900 s without a hang
  (29 buildings, 18 porters, 21 raids, tribute 70/100 — the bot did
  not close the race); Endless seed tharune-7: 27 kB save at 150 s
  → load digest identical, stage 2 and a 48→62-tile chunk (stage
  tribute forced in the harness), post-chunk 31 kB save → load
  digest identical, further 180 s without a soft-lock. Free-play
  save at 420 s (46 kB) also digest-identical after load. Note: in
  a separate Endless run without the forced stage the bot dried
  the fief out at 235 s (bot economy failure, not a hang).
- **390×844 probe (emulator, NOT Mar's physical phone):** menu
  with the map as hero and painted sprites; mission 1 (fresh probe
  profile — mission 3 locked, so mission 1 was probed; campaign
  m1/m2 are covered by the harness): goal chip, smelter ghost,
  `✓ Build` (water 84→68, stone 34→31, foundation, "under
  construction" chip, smelter built, tribute flowing 5→15/40),
  camera rotation button, compass framing the whole map at once
  with the same frame on the 2nd tap, own buildings/people bright
  above the fog, ☰ menu and back, reload → "Continue save" back
  into the mission with the smelter built and the greenhouse chip,
  EN in game (menu, HUD, chip, build bar), free play and Endless
  starting with the smelter ghost. The "Wanderer from the
  ashlands" event modal (EN) appeared during the probe and works.
  Zero console errors in every step, no horizontal scrolling
  (audit: 0 px overflow), artifact audit pass. No UI bug found
  this round.
- Asset version `pages24` in all 33 CSS/JS links.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear, the GitHub
  Pages black board. Nothing published externally.

## Round pages25 — projection and fog allocations (2027-01-01, background work)

No balance, sprite or narrator changes; nothing published externally.

- **Isometric projection without arrays (`13-input-camera.js`).**
  `viewDepth` and `iso` computed u/v through `rotUV`, i.e. two
  arrays per call, and drawing calls them for every entity,
  prop and tile every frame. Now u/v are locals, and the new
  `isoInto(x,y,out)` writes into a caller-owned reused point.
  Same formulas — comparative test of old vs new formulas over
  angles every ~6.5° and a point grid: 0 bit differences.
  Node microbenchmark (harness numbers, not phone numbers):
  `iso` 2M calls 73→33 ms, `inView` 76→42 ms.
- **Culling, fog and tile occupancy (`20-render-draw.js`,
  `20b-fog-exploration.js`).** `inView` and fog rectangles use
  `isoInto` with reused points; the fog-on-sprite test no
  longer builds a corner array, two `.map` calls and
  `Math.max.apply` per building per frame, and fog sample rows
  are a constant array. Occupied tiles are a `Set` of numeric
  keys (y*256+x) instead of 'x,y' string keys built for every
  building tile every frame, and props check roads through
  the `isRoad` grid (Uint8Array) instead of `S.roads['x,y']`.
  Body separation (`09-units.js`) reuses its group array
  instead of allocating it every simulation tick.
- **Node harness (economy bot, 1/60 step):** campaign m1 won
  in 131 s (40/40), free play standard+AI 600 s without a
  hang (tribute 80/100, 5 raids, 25 stolen), autosave after
  300 s of free play 22.4 kB → load digest identical.
  Simulation digest (people positions/velocities/phases/
  cargo, buildings, resources, stats) after mission 1 and
  after 300/600 s of free play bit-identical before/after.
- **390×844 probe (emulator, NOT Mar's physical phone):** menu
  with the map as hero and painted sprites, mission 1 (goal
  chip, smelter ghost, `✓ Build`: water 84→68, stone 34→31,
  "under construction" chip), compass framing the whole map
  at once, own buildings/people bright above the fog, ☰ menu
  → free play starts with the smelter ghost, reload →
  "Continue save" back into the game. Zero console errors,
  no horizontal scrolling (audit: 0 px overflow), artifact
  audit pass.
- Asset version `pages25` in all 33 CSS/JS links.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear, the GitHub
  Pages black board. Nothing published externally.

## Round pages26 — menu map previews and effect recomputes (2027-01-01, background work)

No balance, sprite or narrator changes; nothing published externally.

- **Map previews (`15-ui-menu-save-narrator.js`).** Every
  `buildSelectors()` regenerated the terrain of all 20 boards
  (`genTerrain` ×20) and set `terrainDirty` — several times at
  page load (modules 15/25/26), on every option click and after
  a mission, even on the campaign tab where the board grid is
  hidden. Now a preview is rendered once per board into a
  128×92 canvas and copied with `drawImage`; on the campaign tab
  it is not drawn at all, and the first free-play open generates
  previews progressively (6 immediately, the rest in chunks
  between frames; the queue pauses once the game starts).
  Node harness: `buildSelectors` on the campaign tab
  1160 → 48 ms, repeat free-play open 1146 → 31 ms (vm harness
  numbers, not phone numbers; direction is what matters).
- **`isRock`/`isSand` (`05-world-terrain.js`)** — board bounds
  inline instead of calling `inMap` (profile: `inMap` ~4% of
  simulation self-time); bit-identical result.
- **Effect recomputes (`06`, `24`, `25`).** `bldFx`,
  `gateSynergy` and `discoveryFx` (recomputed every 0.5 s of
  game time) no longer run `forEach`/`some`/`Object.keys` per
  building: for loops, cached fx key lists and a flat caps
  list; the full weapon chain is one building scan instead of
  building the UI stage list. Addition order unchanged — sums
  identical.
- **Node harness (economy bot, 1/60 step):** campaign m1 won
  in 159 s (40/40), m2 in 153 s (50/50), free play standard+AI
  won in 503 s (100/100, 16 raids), Endless seed tharune-7
  300 s without a hang, autosave 35 kB → load digest identical.
  Simulation digest after m1, m2 and free play bit-identical
  before/after.
- Asset version `pages26` in all 33 CSS/JS links.
- Still to check on Mar's physical phone: real FPS and heating,
  pinch/twist gestures, audio and narrator by ear, the GitHub
  Pages black board. Nothing published externally.
- **Probe 390×844 (emulator, NOT Mar's physical phone):** menu
  with the map as hero and painted sprites, Free play card →
  "More options" shows the board grid with terrain previews,
  free play start with the refinery ghost, `✓ Place`
  (building material 34→31, refinery under construction 39%,
  chip moved on to the greenhouse). Zero console errors, no
  horizontal scrolling (audit: overflow 0 px), artifact audit
  pass.

## Round pages27 (2027-01-01, emulator/harness — NOT Mar's physical phone)

The five defects from the campaign 1–20 test were checked in code
and in the running game before fixing; only existing ones were fixed:

- (a) The tooltip survived closing the ☰ menu, changing tools and
  opening the drawer — fixed (hides on touching another element,
  opening the menu/drawer/build sheet, and changing tools).
- (b) A decision reacted twice to a double tap (reputation +2
  instead of +1) — fixed (idempotent decision, options disable
  after choosing).
- (c) The mission 11 riddle sat ~1800 px below the drawer edge
  (panel at the end of the Gate card) — fixed (top of the card,
  shortcut expands the drawer and scrolls to the riddle; at
  390×844 the panel is 232–588 px inside the 107–782 px drawer,
  all answers visible, horizontal overflow 0 px).
- (d) Contradictory build preview — did not exist: ghost, message
  and `✓ Place` agreed on the tile (12,10) and on validity, also
  after camera rotation and after water dropped below cost (bar:
  `bad` state, button "⟳ Find a good spot"); the building was
  placed exactly on the ghost tile.
- (e) Mission restart and Continue worked (fresh start: t=0,
  3 buildings, autosave cleared; Continue loaded the mission 11
  save with water 47), but "Play" in free play with the same
  configuration resumed the old game (t=123, water 33) — fixed
  (always a new game: t=0, water 84).

Simulation harness (economy bot, 1/60 step): campaign m1 won in
183 s (40/40), m2 in 230 s (55/55 with decisions), free play
standard+AI 300 s without a hang (emberdust 10/100, 15 buildings),
autosave → load digest identical (529 chars). Probe 390×844: menu
with the map as hero, mission 1 start, refinery ghost, camera
rotation without changing the ghost tile, `✓ Place` builds on the
ghost tile, ☰ menu opened and closed, mission 11 riddle fully on
screen, reload and Continue. Zero console errors (apart from
offline fonts in the sandbox), overflow 0 px. Asset version
`pages27` in all 33 CSS/JS links. FPS, heating, gestures and audio
on Mar's physical phone still unconfirmed. Nothing published
externally.

## Round pages28 (2027-01-01, emulator/harness — NOT Mar's physical phone)

Scope: portrait board framing + EN counters. Both checked
before any code change:

- **Start framing (390×844, mission 1 and free play): the
  problem does not occur, camera unchanged.** Canvas
  382×686 px (98% of width, 81% of screen height), camera
  angle 0° (not diagonal), zoom ~3.0, whole-board bbox
  1684×884 px (framed on the settlement, board fills the
  screen), settlement core 209×146 px at x 90–299, y 359–513,
  warehouse at (250, 467); the goal chip ends at 141 px and
  the placement bar starts at 723 px — HUD and dock do not
  cover the colony centre or the build ghost. Whole-board
  frame after tapping the compass: the 45° rotation is
  deliberate (larger zoom for the 48×34 diamond in portrait),
  board 365×269 px = 94% of width, settlement visible below
  the chip and above the dock.
- **EN counters: both were in Polish, fixed.** Before:
  "⚔ Campaign: misje 0/20 · gwiazdki 0/60 · addresses bram:
  1/20" and "👥 Gracze: 1 234 · wizyty: 56 789" (numbers
  stubbed in the probe, the sandbox is offline). Causes: the
  translation guard did not know the words "gracze/wizyty"
  (a line without Polish diacritics returned before the
  patterns), and the phrase "⚔ Kampania" became "⚔ Campaign"
  before the campaign-counter pattern could match. After the
  fix: "⚔ Campaign: missions 0/20 · stars 0/60 · gate
  addresses: 1/20" and "👥 Players: 1 234 · visits: 56 789",
  also after toggling PL→EN in the menu; PL unchanged.

Simulation harness (economy bot, 1/60 step, `updateHUD()` every
game second like the real loop): campaign m1 won in 112 s
(40/40), m2 in 144 s (50/50), free play standard+AI 320 s
without a hang (85/100, 20 buildings), autosave 14 kB → load
digest identical. Probe 390×844 with real taps: menu with the
map as hero, mission 1 start (smelter ghost on tile 12,10),
`✓ Place` builds on the ghost tile, compass rotates to the
whole-board frame (45°, 365×269 px), ☰ menu opened and
closed, reload and Continue loads the mission 1 save, free
play, EN in menu and gameplay (counters, "✓ Build"), PL→EN
toggle. Overflow X 0 px, zero console errors (apart from
offline fonts in the sandbox). Asset version `pages28` in all
33 CSS/JS links. Observation, unchanged: with an existing
autosave the big menu button shows "Continue saved game" also
on the free-play tab. FPS, heating, gestures and audio on
Mar's physical phone still unconfirmed. Nothing published
externally.

## Round pages29 (2027-01-01, emulator/harness — NOT Mar's physical phone)
Game start / first minute, 390×844, real probe taps: menu with the
map as hero, mission 1 started from the big button, smelter placed
(✓ Build, foundation), save and exit to the menu — on Campaign the
big button reads "Continue campaign save", after switching to free
play it reads "Play — free play" with no campaign continue (the
pages28 observation fixed). Starting a new free game did not delete
the campaign save (separate autosave slots per mode); free play and
Endless have their own continue as a second button only on their
tab, and the Endless toggle in "More options" also drives the big
button. After reload, "Continue campaign save" resumes mission 1
with the smelter foundation. EN: menu and gameplay in English, after
reload with EN saved the first screen is English right away
(EMBERDUST, "Continue campaign save"), switching back to PL without
regression. Overflow X 0 px, zero console errors (apart from offline
fonts in the sandbox). Asset version `pages29` in all 33 CSS/JS
links. FPS, heating, gestures and audio on Mar's physical phone
still unconfirmed. Nothing published externally, no GitHub Pages
upload.

## Round pages30 (2027-01-01, emulator/harness — NOT Mar's physical phone)
First minute and early warnings, 390×844, real probe taps.
Pre-change audit: menu with the map as hero, mission 1 from
the big button, a concrete first-step chip ("Build an
emberdust smelter by the road (without it there is no
tribute)"), a readable smelter ghost with the ✓ Build /
⟳ Other / ✕ Done bar, touch targets ≥44 px (compass 44,
camera 48, placement bar and dock 54). Confirmed defects:
(1) in free play, after ignoring the guided step (3× speed),
at food 12/80 the chip still demanded a smelter with no hunger
warning — the warning required a placed smelter; (2) after
placing the smelter in mission 1 the dock ★ still recommended
the smelter (the "under construction" chip armed the tool),
inviting a second copy instead of the greenhouse. Fixed: the
food warning with ETA works without a smelter too (threshold
24 / 1.75 min) and outranks the rival race; a build objective
queued in sufficient number no longer arms the tool and the
dock recommends the next building. Retest: mission 1
(✓ Build, foundation, dock ★ greenhouse), save and exit,
reload and "Continue campaign save" resumes the mission with
the build queue, free play without a smelter shows at food
24/80 the chip "Food runs out in ~2 min — build a
greenhouse…", tapping the chip opens the greenhouse ghost and
✓ Build orders it, EN menu and gameplay in English
(EMBERDUST, smelter chip, dock). Overflow X 0 px, zero console
errors (apart from offline fonts and the visit counter in the
sandbox). Asset version `pages30` in all 33 CSS/JS links.
Water: banner below 30 and crisis chip below 24 unchanged —
with no building, water rose from the dew tower in the test,
so no water deficit was forced. FPS, heating, gestures and
audio on Mar's physical phone still unconfirmed. Nothing
published externally, no GitHub Pages upload.

## Late Endless, camera rotation, fog and save — 2027-01-01 (pages31)

Phone viewport 390×844 (headless Chromium, software rasterisation —
millisecond figures are relative, a physical phone is still
unconfirmed). Scenario: campaign mission 1 (big-button start,
camera rotation, fog at 20% explored, save at 3× speed, water
priority, muted effects, narrator off, music 33%), reload and
continue; then Endless grown in chunks to the 104×74 map limit
(stage 9, 73 buildings, 48 porters, 25 soldiers, 188 roads,
44% fog), rotation at whole-map and zoomed views, save and load
after reload.

Confirmed defects and fixes:
(1) The building-composite cache held a fixed 16 entries, so a
late colony (60+ buildings in frame) rebaked composites every
frame — the worst stutter at rest, not while rotating. Now a
14 Mpx pixel budget plus LRU refresh on hit; zero canvas bakes
per frame in a settled view.
(2) Prop composites quantised the camera angle every ~1.4°, so a
smooth rotation rebaked the whole set almost every frame — now
~5° and a 54-entry cap. Scaled-sprite cache 110 → 200,
emberdust-crystal cache 340 → 560.
(3) The cliff-edge scan during rotation walked the whole
104×74 map every frame — now only the framed tiles (the baked
layer still covers the whole board).
(4) Fog re-parsed every road key on each refresh — the road-tile
list is cached until the network changes.
(5) Saves did not keep the camera: loading reset the angle to 0
and framed the settlement centre. Autosave now stores angle,
offset and zoom (rescaled to the stage size); older saves
without a camera still return to the settlement as before.
(6) The performance counter showed "0 FPS" before game start —
now "measured once the game starts".

Layers while rotating (0°, ~46°, 90°, 180°): fog stays glued to
tiles, own buildings and people stay bright above memory fog, a
raider in unexplored fog is invisible and absent from the draw
list. Save/load preserves time, tribute, buildings, people,
roads, explored fog, Endless stage/seed/chunks, speed, logistics
priority, recruit type, effects, music, narrator and camera.
Asset version `pages31` in all 33 CSS/JS links. Sprites and the
narrator voice untouched. Nothing published externally, no
GitHub Pages upload.

## Round pages32 — two-finger gestures with no dead states (2027-01-02, emulator/harness — NOT Mar's physical phone)

Input code diagnosis (`13-input-camera.js`) before the change:
lifting one finger out of a pinch deleted the gesture, so the
remaining finger was dead until the hand lifted; a third finger
left the pinch ignoring moves, and lifting any finger killed
the gesture; `pointercancel` did not cancel the long-press
timer, neither did the second finger (a tooltip could pop up
mid-pinch), and window blur left a dead gesture behind. Finger
moves also allocated a position object, and pinch allocated
`Object.keys` lists 60–120×/s.

Fixed: fingers tracked in an id array with positions mutated
in place; lifting a finger out of a pinch turns into panning
with the remaining finger (releasing it selects nothing); a
third finger does not end the gesture — when one of the pair
lifts, the pinch continues on the remaining two with no camera
jump; `pointercancel` and blur clear the gesture with its
tooltip timer; the second finger cancels the first finger's
long-press timer. The tile under the finger is computed only
for the mouse and painting, the mouse placement bar refreshes
on tile change, the compass needle is cached, and edge-pan
no longer runs `querySelector` per frame.

Tests: Node harness over the extracted gesture helpers
(pinch → pan, third finger and re-pairing with no jump, extra
finger lift, timer cleanup) — OK; syntax of all JS modules OK.
390×844 probe: menu with the map as hero, mission 1 (smelter
ghost, `✓ Build`, greenhouse chip, camera rotation), the event
decision applied once (food 38→32, subjects 6→7, tribute
flowing 15/40), ☰ menu → free play starts with the smelter
ghost. Zero console errors, overflow X 0 px, audit pass. The
probe cannot do two-finger gestures — gesture transitions are
confirmed by the harness, not a screenshot; pinch/twist on
Mar's physical phone, real FPS, heat and audio by ear remain
unconfirmed. Asset version `pages32` in all 33 CSS/JS links.
Sprites and narrator unchanged; nothing published externally,
no GitHub Pages upload.

## Round pages33 — late-settlement simulation cost (2027-01-02, harness/probe — NOT Mar's physical phone)

Measured before the change (CDP harness, headless Chrome 390×844,
large Endless stage-9 state: map 104×74, 113 buildings, 1533 roads,
64 porters, 37 soldiers, 16 raiders; 180-tick warmup, 600 measured
ticks at 1/60): median 2.24 ms/tick; 1800-tick sampling profile
3.78 ms/tick with the biggest cluster in pathfinding (bfs 10.5% +
isRoad 7.9% + pathToBuilding 2.8% + callback closures 12.6%), BFS
at 11.6 calls/tick and 0.54 ms/tick, assignJobs 0.114 ms/tick
(a ~2.9 ms spike every 0.35 s). Autosaving the large state is
~268 kB and 12–17 ms, fog serialization ~0.1 ms — neither was the
bottleneck.

Change (no rules/economy/speeds/balance touched): BFS memoizes
walkable/isGoal with a generation stamp, tile-set goals go through
bfsToTiles, assignRawJob runs on typed arrays instead of string
keys, assignJobs scans buildings in one pass and computes distances
once per job. After, same harness: median 1.64 ms/tick (−27%), BFS
0.33 ms/tick (−39%), assignJobs 0.081 ms/tick, 1800-tick profile
2.73 ms/tick. Equivalence against the old implementation: 0
differences over 1200 BFS runs, 300 pathToBuilding calls and 40
assignRawJob calls; state after 600 ticks identical to before.

Tests: 390×844 probe — mission 1 (start, smelter ghost, ✓ Build,
camera rotation with the E key, builder on the foundations), ☰ menu
→ free play starts with the smelter ghost; harness — large Endless
state (camera rotation 0°/46°/90°/180° draws without errors,
save/load preserves buildings, people, roads, fog at 7696 tiles,
stage 9/seed/chunks ESESESES, camera 0.7 rad and zoom 1.4, speed
3×, water priority, recruit type; an old save without the
cam/discoveries/biome/gateCharge fields loads and plays on), EN
smoke (?lang=en: Emberdust, mission 1, smelter ghost). Zero console
errors, overflow X 0 px, audit pass. This is a probe/harness, not
Mar's physical phone — real FPS, heat, in-hand gestures and audio
remain unconfirmed. Asset version `pages33` in all 33 CSS/JS links.
Sprites and narrator unchanged; nothing published externally, no
GitHub Pages upload.

## Round pages34 — render cost and the autosave spike (2027-01-02, harness/probe — NOT Mar's physical phone)

Measured before the change (Playwright harness, headless Chrome
390×844, DPR 1.75, large Endless stage-9 state: 104×74 map, 113
buildings, 1136 roads, 64 porters, 37 soldiers, 16 raiders, fog
explored 7696 tiles; CPU rasterization inflates absolute numbers,
proportions are meaningful): frame render at zoom 1.78 median
119 ms (camera 0°), 93 ms (45°), 105 ms (90°); simulation median
1.3 ms/tick; autosave 211 kB, median 6.6 ms, p95 13.5 ms, every
15 s on a phone (localStorage write ~0.5 ms, fog ~0.1 ms, the
rest JSON.stringify). Marginal variants: entities ~78 ms, props
~19 ms, ground ~11 ms, fog ~10 ms, atmosphere ~12 ms, and
`imageSmoothingQuality='high'` on the frame alone doubled the
cost (124 → 66 ms 'low', 87 ms 'medium'; pixel diff medium vs
high: mean 0.5/255, 0% above 16/255).

Change (no rules/economy/speed/balance change, save format
unchanged): the phone frame scales at 'medium', building/prop
composite bakes stay 'high' (composites near device resolution,
blit ~1:1), desktop stays 'high'; the periodic autosave waits
for an idle slice (`requestIdleCallback`, 2 s limit, `setTimeout`
fallback) instead of running inside the rAF frame, forced saves
(decision, exit, pagehide, tab hidden) stay synchronous and
cancel the pending idle. After the change, same harness: render
87/66/73 ms (−28% at every rotation), state hash after 600 ticks
identical, autosave 211441 B as before.

Tests: large-state save/load roundtrip 1:1 (buildings, people,
roads, fog, stage/seed/chunks ESESESES), old save without
cam/discoveries/biome/gateCharge loads and plays on, idle saves
exactly once and not synchronously, forced save cancels pending;
390×844 probe — mission 1 (start, smelter ghost, ✓ Place,
foundation and builder), free game starts with the smelter ghost
(camera rotation 0°/45°/90° covered by the harness, the probe did
not perform a rotation gesture), EN smoke (?lang=en: Emberdust,
EN HUD). Zero console errors, overflow X 0 px, audit pass. This
is a probe/harness, not Mar's physical phone — real FPS, heat,
in-hand gestures and audio remain unconfirmed. Asset version
`pages34` in all 33 CSS/JS links. Sprites and narrator unchanged;
nothing published externally, no GitHub Pages upload.

## Round pages35 — readable HUD, mini-goal during alarm, autosave texts (2027-01-02, harness/probe — NOT Mar's physical phone)

Measured before (Playwright harness, headless Chrome 390×844):
resource labels 8 px, values 12.5 px, column 60 px, resource +
controls bar 80 px, map (stage) 686 px tall, control targets
44 px, overflow X 0 px. After: labels 10.5 px (Alegreya Sans,
natural letter case), values 15 px, columns sized to their widest
value (subjects widest; "140/140" 55 px and "Emberdust" 56 px fit
the 66 px column), bar 83 px with the map still 686 px, targets
44 px, overflow X 0 px.

Change: during an alarm the banner still takes the goal chip's
slot, but a 44×44 px mini-goal 🎯 with the progress counter from
the goal text (when present) sits under the compass, in the
mini-chronicle slot that is hidden during alarms; tapping expands
the full goal for 4 s under the banner, a second tap collapses
it, and after the alarm the goal chip returns. PL/EN autosave
texts in the main menu and pause now match behaviour: about every
15 s on a phone, every 10 s on a computer, in an idle moment
between frames, at once on exit and at key decisions; save format
and per-mode slots unchanged.

Tests (390×844 harness, all PASS): menu, mission 1 (start, smelter
ghost, ✓ Place, foundation queued), forced alarm (banner visible,
goal chip hidden, mini-goal 44×44 with no compass/banner overlap,
tap shows the full goal, goal chip returns and mini-goal hides
after the alarm), camera rotation with E and a compass tap,
save/reload/Continue (game resumed with the foundation), old save
without cam/discoveries/biome/gateCharge loads and plays on, free
game starts with the smelter ghost, EN smoke (?lang=en:
EMBERDUST, Emberdust label, 15/10 s autosave text). Zero app
console errors, overflow X 0 px. This is a harness, not Mar's
physical phone — real FPS, heat, in-hand gestures and audio
remain unconfirmed. Asset version `pages35` in all 33 CSS/JS
links. Sprites, narrator and fog unchanged; nothing published
externally, no GitHub Pages upload.


## Round pages36 — gate raids (2027-01-02, entry reconstructed in round pages37)

Scope reconstructed from code and documentation (module
`assets/js/27-gate-raids.js` plus integrations in modules 07, 12,
15, 19, 22): from campaign mission 5 (in free game/Endless once
mission 5 is unlocked) a squad of the 2/4/6 strongest soldiers
without the castellan raids the world at the chosen address;
provisions 3 food and 2 water per soldier, one raid at a time,
conflicts with expeditions, gate cools 45 s after return. World
defence grows with scenario tribute and post-raid alertness; loot
(emberdust straight toward the tribute, food, water, stone),
wounds/fallen, morale, campaign reputation on the first raid of a
mission and a possible forewarned bandit retaliation. The Army
panel shortcuts to More → Gate, and the Gate panel shows defence,
strength, estimated loot, duration and countdowns.

Honestly: no harness or probe results were recorded for round
pages36 itself, so they cannot be confirmed retroactively and we
do not invent tests. Raid verification done in round pages37
(390×844 probe below) covers the pages37 code with the arena.
Mar's physical phone remains unconfirmed.

## Round pages37 — leaner late-game rendering + raid battle arena (2027-01-02, harness/probe — NOT Mar's physical phone)

Rendering: a large Endless state (104×74, 113 buildings, 1655
roads, 64 porters, 37 soldiers, 16 bandits, fog explored on 7696
tiles, zoom 1.78) measured with the same CPU harness before and
after (median of 40 `draw()` frames with forced rasterisation;
absolute numbers inflated by CPU rasterisation, ratios meaningful
— a harness, not a physical phone). Main diagnosis: the
above-fog redraw cascade drew almost the whole colony twice (54
entities redrawn with only 8 buildings actually fog-covered). The
redraw set is now computed before the first pass and every entity
draws once — above the fog in depth order when covered or in
front of a covered building's facade (own buildings/people stay
bright above fog, fog still hides terrain and enemies). Plus fog
rectangle pools, a fixed depth comparator, numeric building
composite keys and stamp-based LRU (buildings, props, sprite
copies) instead of array shuffling on every cache hit, reused
pose/geometry objects, fewer building-life particles and no long
figure shadow in thermal mode. Composite bakes stay `high`
quality, sprites and narrator unchanged.

Before → after (median ms/frame, `drawImage`/frame): angle 0°:
155.4 → 119.0–127.7 ms, 1053 → 740; 45°: 151.1 → 107.8–115.2 ms,
1170 → 816; 90°: 107.6 → 107.4–117.8 ms, 658 → 653; zoom-out
0.62: 127.0 → 105.9–110.3 ms, 2165 → 1638. The ms spread is
shared-CPU harness noise; the `drawImage` drop is deterministic
(−30%/−30%/−1%/−24%). Simulation digest of 600 ticks of the same
state identical before and after: `ea018528` — balance, economy,
speed and rules unchanged.

Raid battle arena (More → Gate panel): sending a squad opens a
light arena of another world (separate canvas in the panel,
existing painted soldier/defender sprites, gate ring and that
world's store, no full map, no new art). The battle fights by
itself in the raid tick; orders: **assault** (more loot, more
losses, toggleable) and **retreat** (earlier return within 7 s,
less loot and fewer losses); "Back to the colony" hides the arena
while the battle fights on, "Watch the battle arena" returns. The
arena result (defence broken + loot seized) replaces the old
random strength ratio: loot scales with the seized share, wounds
and fallen come straight from the battle (a soldier fallen on the
arena does not return, retreat softens survivors' wounds). The
arena draws only while visible (rAF 20 fps, 10 in thermal mode,
paused when the tab is hidden), so the colony does not pay for
it. Arena state rides in the save (`S.gateRaid.arena`, validated
on load; an old save without an arena rebuilds it in the tick).

Tests (390×844 probe, 22/22 PASS): menu with the map as hero and
the 20-mission campaign, mission 1 (smelter ghost, ✓ Place,
foundation queued, goal chip), camera rotation with E and a
compass tap (whole map), save → reload → Continue, old save
without cam/discoveries/biome/gateCharge, free game and Endless
start with the smelter ghost, mission 5: Gate panel, squad sent,
arena open and scrolled into view, assault order, battle through
to a return with loot (tribute emberdust in stats), second raid:
retreat (return ≤7 s), save mid-raid → reload → Continue → arena
and retreat phase survive, retreat completes after reload. Arena
balance matrix (squad 2/4/6 × defence 12/18/26, assault, retreat):
stronger squad = higher score (0.43 → 0.81), retreat after ~25 s
= little loot and almost no losses, assault = full loot sooner at
the cost of heavier damage. EN smoke (?lang=en: Emberdust:
Tharune Colony, arena in English with no Polish fragments in the
new texts). Zero app console errors, overflow X 0 px, no broken
images. Asset version `pages37` in all 34 CSS/JS links (5 CSS +
29 JS; new module 27 added one link over pages35). Nothing
published externally, no GitHub Pages. Real FPS, heat,
pinch/twist and audio on Mar's physical phone still need his
check.

## Round pages38 — raid arena surprises (2027-01-02, harness/probe — NOT Mar's physical phone)

The event is rolled when the squad is sent and revealed after about
3.6 s on the arena (journal, arena status, Gate panel, canvas
drawing); retreating before the reveal avoids it. Empty world
(10%): an arena with no defenders, store or loot, return within
12 s with no fight and no losses — only provisions and time
(morale, reputation, gate charge and retaliation unchanged, assault
locked). Pursuit through the gate (12%): an enemy squad attacks on
the arena (+2–3 defenders), and after the return the surviving
defenders stage a forewarned raid of 2–4 attackers coming out of
the gate ring for the store in about 20 s (alarm, crisis banner
pointing at the gate, garrison defence). Unguarded vault (half the
defenders, loot ×1.45), ash storm (battle ×0.62, loot ×0.80,
streaks on the canvas), ambush (+2 defenders, damage ×1.35, loot
×1.15), prisoners/settlers (1–2 porters join the colony, morale
+3), gate artefact (+6 emberdust, double charge, morale +2); no
event 38%. The event rides in the raid save; a raid already under
way in a pages37 save gets no event retroactively. Sprites and
narrator unchanged, no new buttons.

Tests (Chromium 390×844, forced events, 35/35 PASS): mission 5
unlocked; empty world (0 defenders, 0 loot, everyone returns,
morale/reputation/charge/retaliation untouched, journal and arena);
pursuit (extra defenders, 20 s forewarning, spawn at the gate,
crisis banner); vault/storm/ambush/prisoners/artefact/no event
(multipliers, porters, charge); save mid-empty-raid → reload →
continue → return with no loot; old arena save without event fields
(event 'none', normal return); retreat before the reveal avoids the
pursuit; EN (?lang=en: panel, empty-world and pursuit arena and
journal with no Polish fragments in the new texts — whole-sentence
EN patterns now run before phrase translation so sentences with
numbers do not mix languages). Zero page errors. Asset version
`pages38` in all 34 CSS/JS links. Nothing published externally, no
GitHub Pages. Real FPS, heating and audio on Mar's physical phone
still need his check.

## Round pages39 — spatial index for unit avoidance (2027-01-02, harness/probe — NOT Mar's physical phone)

Measured diagnosis (Chromium 390×844, crowd of 117 people: 64
porters, 37 soldiers, 16 raiders + builder, paths across the
mission 1 board): `followPath` cost 0.59 ms/tick, of which
avoiding other people was ~0.43 ms (117×117 checks every tick;
solo with no neighbours 0.14 ms), while body separation was only
0.05 ms/tick. Fix: a 1.6-tile cell grid built once per simulation
tick (keyed by `S.tick` plus group identities and lengths, so a
mid-tick spawn/death/raid return forces a rebuild); avoidance
takes neighbours within radius 1.21 + 0.30 slack for intra-tick
position drift, surplus candidates fall out on the same exact
checks, and processing order is restored by sorting on the old
group order. Small colonies (<28 people) keep the direct scan.
Separation stayed on the full pair scan: the grid with candidate
sorting was not faster (rejecting a distant pair is two
multiplications), and in an extremely dense crowd pair corrections
move bodies further than the query-radius slack. Sprites and
narrator unchanged, balance unchanged.

Before → after (median ms/tick, same harness, repeated runs):
`followPath` 0.59 → 0.17–0.18 (−70%), `followPath`+separation
0.67 → 0.24–0.25 (−63%), separation 0.049 → 0.047–0.049
(unchanged). Position/velocity digest after 600 ticks identical
before and after (`6171b225`), also in a dense 3×3-tile crowd
(`ab9b5b33`) — bit-identical result. Smoke: mission 1 (3600
ticks), free game (3600) and Endless (1800) with digests identical
to before the change, autosave → load → 600 more ticks, mid-tick
spawn and death with the grid active, no errors or NaN. Asset
version `pages39` in all 34 CSS/JS links. Nothing published
externally, no GitHub Pages. Real FPS, heating and audio on Mar's
physical phone still need his check.

## Round pages40 — lava valve riddle handler, mission 12 (2027-01-02, harness/probe — NOT Mar's physical phone)

Blocker from the pages38 live test: the red/black/brass buttons
in mission 12 "Deep Forge" did not respond in PL or EN. The
handler was rewritten as delegated clicks on `document` with a
self-healing panel render (details: LOGIC_EN.md, pages40).

Phone-view test at 390×844 (touch, real taps on the buttons,
campaign unlocked through mission 10 in the test save): mission
12 PL — brass (+1) → brass (+1) → red (×2), riddle solved,
+16 building material; mission 12 EN — brass → brass → red,
"Riddle solved". Also covered: opening the drawer manually via
More → Gate without the goal-card shortcut, finishing mission 11
then mission 12 right after, page reload and continue from
autosave, a wrong answer (red: noise +6, step unchanged) and a
PL→EN switch mid-riddle, panel DOM recreated without listeners
and panel cleared externally (render restores the 3 buttons),
and a corrupt saved step (99 → last step). Every path ends with
the riddle solved, zero page errors. Asset version `pages40` in
all 34 CSS/JS links. Nothing published externally, no GitHub
Pages. Sprites and narrator unchanged.

## Round pages41 — unit/puzzle goal chip and mission 16 Guild cipher (2027-01-02, harness/probe — NOT Mar's physical phone)

Two bugs from the pages40 inspection fixed in one package
(details: LOGIC_EN.md, pages41): the recruitment goal chip
opens Army with the required unit selected, the riddle chip
opens More→Gate with the riddle in frame, and the mission 16
cipher step 3 sums to 13/15/18 with exactly one even answer
in PL and EN.

Phone-view test at 390×844 (touch, real taps, campaign
unlocked in the test save), 40/40 checks: mission 11 — the
"Train 2 ice scouts (0/2)" chip opens the Army drawer,
`trainType=frostscout`, unit button marked and in frame
([19,452,132,543]); after adding the scouts the riddle chip
opens More→Gate, `#puzzleBox` with 3 options in frame
([19,232,371,588]). Mission 16 PL and EN, step 3: options
☀+≋ / ☀+♜ / ☀+♜+≋, sums 13/15/18, wrong option rejected
(noise +6, step unchanged), correct one solves. Regression:
mission 12 lava valves PL and EN solved by taps and still
solved after page reload and Continue; mission 1 — build chip
arms the smelter, build queued (1), camera tap-rotate +45°
(Δ0.785 rad); building and road placement in fog blocked with
the fog-of-war message; food crisis chip arms the greenhouse,
water crisis chip the dew tower, as before;
save→reload→Continue returns to mission 1; old save without
cam/discoveries/biome/gateCharge fields loads and game time
advances; free play (lenno board) and Endless (seed
pages41-test) start; EN smoke (?lang=en): title Emberdust:
Tharune Colony. Overflow X 0 px, zero page errors; harness
console shows only ERR_INTERNET_DISCONNECTED for Google Fonts
(sandbox without network), no app errors. Asset version
`pages41` in all 34 CSS/JS links in index.html, no pages40
link left. Nothing published externally, no GitHub Pages.
Mar's physical phone: unconfirmed — real FPS, heating and
audio still need his check. Sprites and narrator unchanged.

## Round pages43 — OGG music, intro gate, EN decision (2027-01-02, 390×844 harness — NOT Mar's physical phone)

Real touch taps (CDP Input.dispatchTouchEvent), zero console
errors: a fresh PL start shows the gate instead of the menu
(“Obejrzyj intro z głosem” / “Pomiń intro”), skipping saves
the flag and shows the menu with the intro button right
under “Graj — misja 1”, reload has no gate. The PL/EN gate
toggle works by taps both ways. Watching in PL: the
`narrator-v3-intro.mp3` voice plays, subtitles follow the
voice, natural ending (×16 playback) saves the flag and
returns to the menu. EN: “Watch the intro” / “Skip intro”
gate, `narrator-en-intro.mp3` voice, English subtitles,
pause “▶ Resume” / resume “❚❚ Pause”, skipping saves the
flag. Rejected `audio.play()` (NotAllowedError stub): the
gate stays with a tap-again prompt, flag unsaved. The
autosave and an unmade post-mission decision wait behind
the gate; after skipping, “Continue saved game” / the
decision modal returns. Music: file mode, menu stem plays
at once (gain 0.53), base in phase (currentTime difference
< 12 ms), combat lazy (readyState 0 in the menu), mission
start crossfades to base (0.92), the alarm raises the
combat stem to 0.72–0.75, narrator ducking lowers the music
gain 0.277 → 0.097, 4 s of observation with no long tasks.
Loop seam: menu and base wrap in the browser without
pausing; decoded OGGs have exact 25.92/103.68 s lengths,
about −1 dB peak, seam jump ≤ 0.004. A music file error
switches to procedural synthesis (~1.05 s lookahead). The
EN decision modal is fully in English (header, options,
effects, reputation, skip, footer). Asset version pages43.
Nothing published to GitHub. Mar's physical phone:
unconfirmed — real sound, FPS and heating still need his
check. Sprites and narrator unchanged.
