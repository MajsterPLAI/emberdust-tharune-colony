# Emberdust: Tharune Colony — code architecture (EN)

English version of `ARCHITECTURE.md`. Game logic lives in
`LOGIC_EN.md` / `LOGIKA_GRY.md` — update both with every balance,
mission or building change, plus the topic docs (economy, game flow,
characters/buildings, controls/screens) in PL and EN.

`index.html` holds the page structure and loads themed classic
scripts in number order (static hosting, no bundler, no modules).
CSS is five cascade layers in `assets/css/`; later layers override
earlier ones on purpose.

## Modules (`assets/js/`, load order = number order)
- 01 core constants, phone performance profile
- 02 painted sprites (protected art — do not replace)
- 03 vector character fallback until sprites load
- 04 data: scenarios, modes, campaign missions, characters
- 04b campaign decision tree
- 05 terrain generation
- 06 data: building registry, costs, chains, `bldFx()` effect sum
- 07 game state, road network, BFS paths, log
- 08 WebAudio effects, music from OGG files (menu/base/combat
  stems), synthesis as fallback
- 09 units: porters, builder
- 10 player commands, economy, needs
- 11 burrower, bandits, army, rival AI
- 12 chronicle, Ashen Gate expeditions, Talu echo, simulation step
- 13 camera (rotate/zoom), mouse and touch (double-tap zoom)
- 14 selection, build bar, HUD, minimap
- 15 menu/intro gate, autosave, narrator (protected voice), mobile start
  cards + big Play
- 16–20 rendering: terrain, props, walls, buildings (construction
  stages and working-building life), draw with viewport culling
- 20b fog of war (K&M style): black undiscovered, dimmed memory,
  bright sight; own buildings/people always above the fog (module
  20), building only on discovered land (module 07), minimap with
  discovered % (module 14)
- 21 main loop
- 22 PL/EN i18n
- 23 endless chunks, AI director, rival ghost, ZAR1 code
- 24 gate synergies: resonance pairs, address charge, gate events
- 25 discoveries: 2–3 cards per mission/chunk, codex, biomes,
  weapon chain, inheritance and world merging (missions 4 and 9)
- 26 worlds of missions 11–20: buildings, units, riddles, climates,
  intro films
- 27 gate raids from mission 5: squad, tribute loot, losses,
  reputation, world alertness and retaliation; pages37: light
  battle arena in the Gate panel (separate canvas, assault/retreat
  orders, result drives loot and losses); pages38: arena surprises
  (empty world, pursuit through the gate, vault, ash storm, ambush,
  prisoners, artefact) in raid state and save

## Rules
- Load order is the contract; later modules may use earlier ones,
  references to later modules must sit inside functions called later.
- A new building/mission/board is a data entry, not new simulation.
- Sprites and the narrator voice are owner-approved: never replace
  them with vector art or another voice. EN narration is recorded in
  the same voice (`assets/narrator-en-*.mp3`).
- Endless grows GW/GH mid-game: every size-dependent buffer must
  rebuild after a chunk; a new game returns to 48×34. Chunks are
  deterministic from the seed, so autosave replays chunk directions.
- Docs: update `LOGIKA_GRY.md` + `LOGIC_EN.md`, this file +
  `ARCHITECTURE.md`, and the topic docs (PL/EN) with every change.

## Regression checklist
Mobile start (3 cards + big Play) → campaign → fog: black
undiscovered, dimmed memory, bright sight, own buildings bright,
minimap discovered %, building into fog refused → place a building
by a road (construction stages, dust) → porters haul, buildings
work (smoke, water, sails) → Gate synergies and discovery cards →
camera rotate/zoom/double-tap → save and reload (discovered land
returns) → mission end. Check phone (390 px) and desktop widths,
clean console.

Update 2026-12-31: module 25 holds `MISSION_WORLDS` (fixed worlds
for missions 4–10, m9 = merged) and guarantees the world discovery
card; the biome joins the terrain bake key (module 16 ground tint,
m9 in quarters) and flora mix (module 17). `zbrojownia` is a catalog
building available only with its discovery card (module 06, sprite
`spr-zbrojownia.webp`).

Update 2026-12-31 (black board on GitHub Pages + language from
the link): a phone screenshot showed a live HUD/menu over an
empty dark board (the canvas CSS background colour = a bitmap
never painted, or cleared by a resize). Starting a game, mission
or save now frames the settlement via `camHomeSoon()` (module
13): `camHome()` forces `resize(true)` first, and the framing
repeats after 60/240/700 ms unless the player or an alarm took
the camera. `resize()` (module 14) repaints immediately after
any canvas size change, the loop (module 21) catches simulation
and draw errors and keeps painting, and canvas context loss
(`contextlost/restored`) ends with a settlement repaint. CSS/JS
links in `index.html` carry `?v=…` — **bump that version in all
links at once on every GitHub Pages publish**, or the phone cache
mixes old JS with new HTML. The `?lang=en` / `?lang=pl` link
parameter sets the start language (it wins over the on-device
choice and saves it; other values are ignored): EN is named
**Emberdust: Tharune Colony** (document title, start screen,
intro), PL stays **Żaropył — Lenno Tharune**. Sprites and the
narrator are unchanged.

Update 2026-12-31 (empty purple board on the phone, EN, goal
"Connect the smelter…"): the purple gradient was painted only
by the main loop's emergency catch, so `draw()` was throwing
every frame and the catch painted over even the terrain that
had drawn. Rendering now survives a single failing layer:
module 20 draws every layer and every entity through
`safeLayer()` (a fog, atmosphere or one-building failure does
not erase the board; ctx state returns to the camera), and if
the main `draw()` still fails, the loop (module 21) paints
`drawEmergencyBoard()` — terrain and the painted building
sprites directly, never the bare gradient. A ~2 s watchdog
detects canvas context loss without an event and bursts of
layer errors: `invalidateRenderCaches()` rebakes terrain, fog,
background and composites; returning from the background
forces `resize(true)` plus a repaint. Save loading (module 15)
sanitizes entities: an unknown building type or NaN
coordinates drop out of the save instead of crashing the
render, and Continue starts with the camera facing north. All
CSS/JS links share one version, `?v=20261231-pages6` — bump it
in all of them at once when publishing. Sprites and the
narrator are unchanged. Test: fresh save → mission 1 → smelter
→ reload → Continue (EN) at phone width; board with terrain
and buildings, clean console.

Update 2026-12-31 (bare diamond board on GitHub Pages, no
textures, plants or people): the art was not missing — the
emergency render was masking the failure. The loop's catch
invalidated every cache and painted `drawEmergencyBoard()`
(diamonds plus people as dots) over a correctly painted board,
and the watchdog wiped the caches after every layer error,
forcing heavy terrain rebakes and GPU pressure in a loop. On
top of that, every image `onload` from Pages forced a full
redraw and terrain bake (hundreds of MB of canvas allocation at
startup). Now: the emergency board paints only when nothing was
drawn (`_drawPainted`, `drawOrEmergency()` in module 21), the
watchdog reacts only to canvas context loss, image-load redraws
are coalesced into one (`assetLoadedRedraw`, module 02),
intermediate terrain/road bake canvases are freed immediately,
zero-size cached bitmaps never reach `drawImage`, and a missing
builder/burrower/entity list in an old save cannot blow up
`draw()` outside `safeLayer()`. The EN button reads
"Play — mission N" (the label is built in the game language in
module 15; the module 22 translator normalizes the `&nbsp;`
hard space that used to bypass the dictionary). All CSS/JS
links carry `?v=20261231-pages6`. Sprites and the narrator are
unchanged. When publishing to GitHub Pages upload ALL changed
files (index.html, modules 02, 15, 16, 17, 18, 19, 20, 20b, 21,
22 and both ARCHITECTURE*.md), not just the index — mixed module
versions bring the bare board back.

Update 2026-12-31 (bare board on GitHub Pages DESPITE the
pages6/7 deployment — the real cause): comparing the repo
(MajsterPLAI/emberdust-tharune-colony, main tree + files served
by Pages) with the local files showed the textures are NOT
missing: `tex-cliff/rock/sand/road.webp`, every `prop-*.webp`
and the people sprites are in the repo byte-identical to the
local ones, the `assets/…` paths are correct, and the Pages
`index.html` was already pages7 (not cache). The deployment
was MIXED instead: a new index and new render modules 16–21,
but 14 files in an older version (including `01-core.js`
2312 B instead of 3330 B and `13-input-camera.js` 40192 B
instead of 56444 B; plus 04, 04b, 06, 07, 11, 12, 14, CSS
02/03/05 and both LOGIKA/LOGIC docs) and 18 files missing
from the repo (`spr-zbrojownia.webp`, 9× endless/alarm
`narrator-en-*.mp3`, and 8 PL/EN .md files). The old
`01-core.js` has no `renderSS`/`sharpCtx`/`dprBoost`, so the
new `draw()` (module 20) threw on `sharpCtx(ctx)` before the
first layer, the terrain never baked (`renderSS` in module
16), and the emergency board painted bare `#a06a3c`/`#d9b47e`
diamonds with building sprites and people as dots — exactly
the phone screenshot. The old module 13 also lacks
`camHomeSoon`, called unguarded in module 15. Fix:
`index.html` defines fallback `renderSS`, `sharpCtx`,
`dprBoost`/`dprBoostBlockedUntil` and `camHomeSoon` before
the modules (current modules 01/13 overwrite them with
identical logic), so a mixed file version no longer wipes
the board; all CSS/JS links carry `?v=20261231-pages8`.
Test: a local mixed-version simulation (12 JS/CSS files
swapped for the ones actually published on Pages) — the board
paints with textures, plants, people and fog at phone width,
no console errors. Sprites and the narrator are unchanged.
**When publishing pages8 upload ALL files and verify the repo
against the local tree (file list and sizes must match),
especially the 14 older and 18 missing files above — a
"deployment succeeded" status alone does not prove the repo
holds the same version as local.**

## Module 26: worlds of missions 11–20 (2026-12-31)

`assets/js/26-worlds-11-20.js` (loaded after module 25, version
`?v=20261231-pages13`): world riddles in the Gate card
(`#puzzleBox`, `S.puzzle` state in the autosave), board climate
events (tick from module 12 `storyTick()` every 0.8 s), the unique
unit button in `#trainBtns`, narrator line registration
`world-m11..m20`/`puzzleSolved`/`greatBurrower` in
`NARRATOR_LINES`, world intro films (`assets/intro-m11..m20.mp4`,
one file per mission; PL/EN subtitles and narrator, pause/skip,
briefing after the film; replay button in mission details), EN
translation registration for the new content in `EN_DICT`. Mission,
board and unit data: module 04; buildings and tool availability:
module 06 (`WORLD_TOOLS`); m11–m20 decisions/events and finale
epilogues: module 04b; biomes and inheritance: module 25; flora:
17; riddle/film styles: `assets/css/04-campaign-map.css`.

Update 2027-01-02 (pages43): music plays from OGG files
(`assets/music-menu.ogg`, 16 bars, preloaded;
`music-base.ogg` and `music-combat.ogg`, 64 bars each at the
same tempo/length, combat lazy), rendered offline from
module 08 `scheduleMusicStep` (layers `MUSIC_RENDER_LAYER`:
menu/base/combat/full; reverb tail overlap-added onto the
loop start, −1 dB peak, 2.6 MB set). Loop elements run
through MediaElementSource into the music gain, menu↔game
crossfade and combat ramp every 250 ms; procedural synthesis
is the fallback (1.05 s lookahead). Intro gate: the
`intro-gate-pending` class on `<html>` from the
`zaropyl-intro-seen-v1` flag before first paint, logic in
module 15, styles at the end of CSS 05; the gate precedes
the autosave and the decision modal. Asset version
`?v=20270102-pages43` on all CSS/JS links and music files.
