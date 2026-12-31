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
- 08 WebAudio effects and composed music
- 09 units: porters, builder
- 10 player commands, economy, needs
- 11 burrower, bandits, army, rival AI
- 12 chronicle, Ashen Gate expeditions, Talu echo, simulation step
- 13 camera (rotate/zoom), mouse and touch (double-tap zoom)
- 14 selection, build bar, HUD, minimap
- 15 menu/intro, autosave, narrator (protected voice), mobile start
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
