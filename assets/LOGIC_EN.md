# Emberdust: Tharune Colony — game logic (EN)

English version of `LOGIKA_GRY.md` (the Polish file stays the detailed
source). Update both with every balance, mission or building change.
Topic docs: `ECONOMY_EN.md`, `GAME_FLOW_EN.md`,
`CHARACTERS_BUILDINGS_EN.md`, `CONTROLS_SCREENS_EN.md`,
`ARCHITECTURE_EN.md`.

## The game
A browser RTS in the spirit of Knights and Merchants: a feudal star
fief on an ash plateau. Build on rock, gather emberdust on the
ashlands, connect everything with roads, feed and water your people,
and deliver the overlord's tribute before the cisterns run dry. The
burrower sleeps under the ash and hears every step on it.

## Loop
Roads → smelter → porters haul emberdust → store. Dew towers and
cisterns keep water, greenhouses and bakeries keep food, quarries
keep material. Noise wakes the burrower; bandits raid the stores;
the rival races you for the tribute. Win by tribute (plus mission
objectives), lose when the water runs out.

## Economy
See `ECONOMY_EN.md`: chains for emberdust, food, water, material and
weapons (ore → smelter → forge → armoury → barracks). Building
effects (fx) require a road to the store and sum through `bldFx()`
with caps; gate synergies, discovery cards and biomes feed the same
capped sum.

## Campaign
10 missions in a decision tree (4 acts, faction reputation, post-
mission choices reshape later missions). Missions 1–3 teach the
basics with no world cards. **Mission 4 opens the first other world**
through the Ashen Gate. **Mission 9 merges the worlds into one
fief**: inheritance carries supplies, porters and up to four
buildings (with auto-roads) under one banner.

## The Ashen Gate
Glyph addresses unlock through the campaign; expeditions
(scouts/trade/scholars) return with loot, address charge (0–3) and
an event — trade, the Talu ally, or a threat. Chain pairs by the
ring wake the resonance (Gate Caravan, Dew of the Gate, Granary of
Worlds, Ring Forge, Song of the Talu, Gate Guard) and strengthen
production chains; the gate never teleports tribute. In endless,
address charge opens richer chunks and the AI director answers gate
activation with events and a three-way decision.

## Discoveries and worlds
Every mission and endless chunk draws 2–3 discovery cards for that
stage only, from a pool of 12: the armoury (weapon chain), units
(ashland riders, Talu slingers, gate wardens, Elowen's medics),
economy (meteorite ore, caravan of worlds, star crystal) and worlds
— water (Sea of Dew), green (Talu Gardens), ice (Silence of Ice),
volcanic (Forge of the Deep) — each with its own economy, chunk
bonus and threat. Cards and the discovery codex live in
More → Gate. Draws are deterministic from the mission/stage seed.

## Endless and multiplayer
Tribute stages without end; the map grows by seeded chunks with a
faction, a biome and fresh cards per chunk. The AI director counters
your style with events and decisions. Asynchronous multiplayer:
shared seed, rival ghost, ZAR1 result code; hot-seat on one device.
Live network play would need a server; the code keeps a lockstep
boundary (deterministic seed, commands with playerId).

## Fog of war and exploration
The fog lies where your people have not been yet, K&M style:
undiscovered land is solid black (terrain and enemies hidden),
discovered land outside sight stays as clearly dimmed memory, and
land in sight is bright. Your own buildings, construction sites and
people are always drawn bright above the fog: the renderer redraws
them whenever fog covers part of the sprite silhouette (a tall roof
reaches several tiles behind the building on screen, beyond its own
sight range, so testing the building's tile alone let fog dim the
rooftops) — the fog covers terrain and enemies, not the settlement.
Sight: buildings 5 (store
6, tower/bastion/lantern 8.5, observatory 10), builder 4, porter
3.4, soldier 5, castellan 6, roads 1.6. Start: a discovered
corridor along the starting roads (radius 3) plus ground around the
starting buildings at sight +2 tiles; the rest of the 48×34 board
waits in fog. The minimap shows the discovered percentage (black =
undiscovered, dimmed = memory, bright = sight, your buildings and
people always bright). Building, road-laying and emberdust
gathering work only on discovered land, so scouting with the
castellan and troops (➜ Move into the fog) is part of the economy.
Bandits and the burrower emerge from the fog: visible only in
sight. Game end reveals the whole board. Saves keep the discovered
land; an endless chunk adds its tiles as undiscovered. On phones
the fog layer is half resolution, refreshes every ~320 ms and
rebakes only the changed area.

## Character portraits
All 9 chronicle characters (Auron, Radomir, Odon, Lira, Tomasz,
Elowen, Seweryn, Kazimir, Talu) have detailed hand-painted portraits
`assets/portrait-<id>.webp`, shown in character cards, story events,
decisions and the mission briefing (details:
`CHARACTERS_BUILDINGS_EN.md`).

## Narrator
PL recordings `narrator-v3-*.mp3` are protected and unchanged. EN
recordings `narrator-en-*.mp3` use the same deep overlord voice:
intro with its drone/wind/drum bed, alarms, and endless/multiplayer
lines, switched by game language (`NARRATOR_EN_RECORDED=true`).

## Animations and performance
Construction in stages (foundation → scaffolding → walls → roof)
with dust and hammer sparks over the painted sprites; working
buildings smoke, spark, drip dew, ripple water, turn mill sails,
glow at windows and stir at entrances. A stall stops the animation.
Particles are deterministic, culled to the viewport, fewer on
phones, paused under prefers-reduced-motion.

Update 2026-12-31: mission worlds are fixed (m4 water — the first
other world, m5 green, m6/m8 volcanic, m7 ice, m9 merged worlds,
m10 water); the world card is always among the 2–3 discoveries
(m9 draws water + green). The biome tints the board ground (baked
once into terrain, m9 in four quarters) and changes flora mix;
painted building/people sprites are untouched. The Ring Armoury is
a buildable building unlocked only by its discovery card for that
stage; the full weapon chain requires it built. Autosave loading
normalizes discoveries/biome/gate charge and refreshes the Gate
panel and build catalog.

## Phone test (2026-12-31, "test it on a phone yourself")
Played at a 390×844 touch viewport: mobile start → mission 1 →
placed the emberdust hut (Place button) → camera rotate/zoom →
2×/3× speed, pause/resume → panels drawer (goals update: hut 1/1,
22% discovered) → hut built, chronicle chapter → page reload:
autosave offers "Continue saved game". No console errors, no
horizontal scrolling, touch targets ≥44 px.
Bug found: after tapping the Endless/Free-play card the big button
still continued the campaign save, because the save overrode the
mode choice and the separate save button was hidden on phones.
Fix: until a card is tapped the big button continues the save;
after a card tap it plays the chosen mode and the save returns as
a second button above the cards (`modeCardPicked`,
`start-save-secondary` class). The build-queue badge (⏳ n) hid
under the hint bar; it now sits inside the Build button.
Still needs a physical phone: real FPS and heat on a late board —
the in-game "Performance: FPS · drawing ms · canvas · phone
profile" readout (More panel) is there to report numbers.

## Bare board on GitHub Pages despite pages6/7 (2026-12-31)

- **Diagnosis:** not missing textures, not paths, not cache.
  `tex-*.webp`, `prop-*.webp` and the people sprites are in
  the repo identical to local, and the Pages index was
  already pages7. The repo kept 14 files in an older version
  (including `01-core.js` without
  `renderSS`/`sharpCtx`/`dprBoost` and `13-input-camera.js`
  without `camHomeSoon`) and lacks 18 files
  (`spr-zbrojownia.webp`, 9× `narrator-en-*.mp3`, 8× .md).
  The new renderer threw on `sharpCtx(ctx)` before the first
  layer, so only the emergency board showed: bare diamonds,
  building sprites and people as dots.
- **Fix:** fallback `renderSS`, `sharpCtx`, `dprBoost` and
  `camHomeSoon` definitions in `index.html` before the
  modules (current modules overwrite them with the same
  logic), link version `?v=20261231-pages8`. The board paints
  with textures even with mixed file versions — verified by
  simulating the files actually published on Pages (phone
  viewport, no console errors). Sprites and narrator unchanged.
- **Publishing pages8:** upload all files and compare the
  repo against local (names + sizes), especially the 14
  older and 18 missing ones; only a matching list proves
  the deployment.
