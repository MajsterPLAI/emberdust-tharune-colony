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
production chains; peaceful expeditions never bring tribute.
In endless, address charge opens richer chunks and the AI director
answers gate activation with events and a three-way decision.

### Gate raids (from mission 5, module 27)

The player's choice: **the raiding path can replace the economy**.
In More → Gate (shortcut also in the Army panel) the player picks a
world address and a squad of 2/4/6 (strongest soldiers, without the
castellan). Provisions 3 food + 2 water per soldier, raid about
95–120 s (70 + defence×2.2), noise +8, home garrison weaker
meanwhile, gate busy (expeditions and raids exclude each other),
45 s cooldown after return. World defence = 8 + board tribute/12 +
alertness (1.2 per earlier raid this game); soldier strength =
damage×2 + health×0.35 + kills×0.3. Outcome from the strength
ratio with ±0.25 randomness: triumph (≥1.15, loot ×1.3),
successful loot (≥0.85, ×1), costly (≥0.6, ×0.55), repelled
(<0.6, ×0.15). Base loot: emberdust defence×0.9 + 2/soldier
**straight into the tribute**, food 5, water 4 and stone
defence/2 per squad. Wounds and deaths follow the outcome (death
chance 2–22% per soldier), survivors of a looting raid gain a kill
(veteran/champion ranks), morale +4/0/−6 and −3 per fallen. The
first raid of a mission changes campaign reputation (Overlord +1
with loot, People −1, Talu −1), later raids cost morale −2 —
reputation cannot be farmed. Retaliation: 22% + 10% per earlier
raid (+12% after a triumph, max 68%), forewarned 40–65 s ahead,
2–5 bandits against the stores. In free play and endless, raids
unlock once campaign mission 5 is unlocked. The squad away is a
snapshot in game state (`S.gateRaid`), so autosave survives it;
old saves without the fields load clean. Sprites and narrator
unchanged.

Battle arena (pages37): after sending, the Gate panel shows a
light arena of another world — a small board, the same painted
soldier and defender sprites (bandit variants), the gate ring and
that world's store, no full map. The battle fights by itself in
the raid tick (0.8 s): the squad comes through the gate, fights
the defenders by the store and, once the defence is broken (below
30% defender health), seizes loot up to the full pool. Player
orders: **assault** (toggleable: faster defence-breaking and
seizing, but defenders wound harder) and **retreat** (return cut
to at most 7 s, loot −10%, survivors' wounds ×0.6, no further
losses). "Back to the colony" hides the arena — the battle fights
on by itself, "Watch the battle arena" returns. The arena score
= 0.65×(1 − defence health) + 0.35×loot seized replaces the old
random strength ratio on return (ratio 0.30 + 1.05×score ± 0.08),
loot additionally scales with the seized share (0.30 + 0.70×loot),
and wounds/fallen come straight from the battle: a soldier fallen
on the arena does not return, damage proportional to lost arena
health; if nobody survives there is no loot. The arena draws on a
separate canvas only while visible (20 fps, 10 in thermal mode,
paused when the tab is hidden, DPR at most 1.5), so it does not
burden colony rendering. Arena state rides in the save
(`S.gateRaid.arena`, validated and clamped on load; a damaged or
missing arena is rebuilt in the raid tick).

Arena surprises (pages38): the event is rolled when the squad is
sent and revealed after about 3.6 s on the arena (journal, arena
status, drawing; retreating before the reveal avoids it). No event
38%. **Empty world 10%**: an arena with no defenders, no store and
no loot; the squad searches the dead address and returns within
12 s with no fight and no losses — it costs only provisions and
time (morale, reputation and its one-shot flag, and gate charge
unchanged, no retaliation). **Pursuit through the gate 12%**: an
enemy squad (+2–3 defenders, damage ×1.15) attacks on the arena,
chases ours to the gate on retreat, and after the return the
surviving defenders stage a forewarned raid of 2–4 attackers
coming straight out of the gate ring for the store in about 20 s
(alarm, crisis banner pointing at the gate, defence by garrison
and tower as against bandits; it replaces the random retaliation
and merges with an earlier pending one; if the defence fell to
the last soldier or nobody returned, there is no pursuit).
**Unguarded vault 10%**: half the defenders, seizing ×1.55 and
return loot ×1.45. **Ash storm 10%**: battle pace ×0.62, seizing
×0.65, return loot ×0.80, ash streaks on the arena. **Ambush 8%**:
+2 defenders closer to the squad, defender damage ×1.35, seizing
×1.15, return loot ×1.15. **Prisoners/settlers 6%**: 1 porter
(squad of 4+: 2) joins the colony by the gate when survivors
return, morale +3. **Gate artefact 6%**: seizing ×1.10, +6
emberdust from shards, double gate charge, morale +2. The event
and multipliers ride in the save (`arena.event/eventShown/lootMul/
defDmgMul/speedMul/settlers`, validated and clamped; an empty
world with an empty defender list is a valid save). A raid already
under way in a pages37 save gets no event retroactively
(`event:'none'`) — it plays out as before the update. Sprites and
narrator unchanged (the same silhouettes, no new lines).

Render performance (pages37): the set of entities redrawn above
the fog (covered buildings/people and entities in front of their
facades) is computed before the first draw pass, so every entity
draws once — previously the fog cascade drew almost the whole
colony twice. Building/prop composites and sprite copies use
stamp-based LRU instead of array shuffling, building composite
keys are numeric, and fog rectangles plus pose/geometry objects
are reused — fewer allocations in `draw()`. In thermal mode
building life uses fewer particles and figures skip the long
shadow. Composite bake quality `high` and fog (own entities
bright above it) unchanged; simulation digest identical
before/after.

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
Start guarantee (mission 2/6/10 softlock fix, 2026-12-31): the
terrain generator always places an ashland pocket with a deposit just
past the end of the eastern road, discovered from the start, so the
first smelter has raw material without scouting; porters walking to it
reveal further fields. If a connected smelter still has no reachable
discovered deposit (e.g. after demolishing roads), the goal chip and
the smelter's idle reason say plainly to scout or extend a road — the
game never goes silent in a softlock.
Hints have one source of truth: the goal chip, the task panel and the
dock ★ show the same next step (the tutorial takes precedence), and
recommendation reasons distinguish a missing building from low stock.
People do not block a building order — they step out from under the
finished building, so an auto-spot never becomes "occupied" by a
porter. Object selection goes by the painted sprite's silhouette
(roof, character), not only the tile under the finger; a bandit is
selectable only in sight. In-mission decision events trigger on
tribute progress, not time/noise alone, so fast or quiet play cannot
skip them.

## Post-mission decision gate (phone fix, 2026-12-31)
The castellan decision panel (`#endDecision`) sits at the top of the
mission-end sheet, under the title and before the epilogue/chart, and
the sheet always opens scrolled to the top — on a 390×844 phone the
options are visible without blind scrolling. Next-mission buttons
appear only after choosing; "Repeat mission" and starting a new game
from the menu never silently discard an unmade decision: the first
tap arms a warning, the second deliberately skips it (no reputation
or mods), and the panel / restored modal also offer an explicit
"Skip this decision" with confirmation. Exiting to the menu shows
the decision as a modal over the campaign menu. (The legacy
"Next mission" button showed despite `hidden` because
`.bigbtn{display:block}` overrode the attribute — fixed with
`.bigbtn[hidden]{display:none}`.) Saves unchanged:
`zaropyl-campaign-v1` / `zaropyl-autosave-v4`. Placement mode now
ends after a building is placed (a second map tap selects an object
instead of placing a copy; road/demolish painting stays active), and
the 🔊/🎙 buttons in the ☰ menu have accessible names (aria-label
PL/EN).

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

## Fixes after the EN campaign test (2026-12-31, pages10)

- **No half-Polish EN:** the translator first replaces known
  dictionary phrases inside longer messages (a goal with `(0/1)`
  progress, an `(under construction ⏳)` status, a decision
  “title — description”), then dynamic patterns, phrases again,
  and only then single terms. Emoji-less variants cover the goal
  chip, which shows its icon separately. Diagnostics, briefing,
  placement-bar, end-of-mission statistics and star labels were
  added; portrait `alt` text is translated too.
- **Building ghost:** candidates prefer at least one tile of
  clearance from buildings and construction sites and more
  distance from existing masses, because the painted sprite is
  wider than its 2×2 plot. The fallback never starts on a
  building. Tapping a bad tile states the real reason (“Cannot
  build here — spot occupied…”), the button on a bad tile reads
  “Find a good spot”, and auto-road is explicit: “The road will
  connect itself: N tiles”, “Build with road”, “porter route:
  N tiles”. The ✓ badge agrees with the bar when an auto-road
  will connect the building.
- **Tribute diagnostics:** one `tributeDiagnosis()` feeds the
  chip, task panel and dock recommendation. It distinguishes no
  smelter, queued construction, no road, no reachable field
  (the chip arms a castellan scout order), alarm, noise/burrower,
  raw emberdust en route, refining, finished emberdust waiting
  for a porter, no free porters, and flowing tribute with a
  forecast. It never tells the player to build another smelter
  when another stage is the bottleneck.
- **Mission 2 balance:** tribute 60→50, the greenhouse is a main
  goal before cottages, starting food +12, and the briefing says
  the field lies at the end of the east road. The chip warns from
  time-to-empty food supplies before morale falls: greenhouse
  before cottages, bakery at larger population.
- **Whole-map camera:** `camFit()` compares north and ±45° and
  picks the frame with the largest zoom that still contains the
  whole board; on a portrait phone the 45° turn gives a clearly
  larger board diamond and the compass needle shows the turn.
  The board bounding box is tight.
- **Victory screen and transitions:** the legacy “Next mission”
  button was removed from HTML/JS; concrete mission buttons after
  the decision are the only way onward. A stale previous-mission
  button is cleared before the decision. End buttons sit in normal
  flow, statistics wrap, the HUD refreshes before the overlay,
  an empty star is ☆ with aria-label “2 of 3 stars”, and the
  mission title no longer duplicates the board name. Moving on
  from the victory screen shows the next mission briefing (brief,
  main and bonus goals) while paused; the previous mission’s
  tooltip and tool do not leak into the new board beyond the
  intended smelter ghost.
- **Readability:** roads have a darker halo and stronger ruts;
  building aprons are smaller and quieter. Build buttons and the
  quick dock carry identity signs (smelter 🔥, quarry ▦, etc.) in
  the building colour. Painted sprites and narrator unchanged.
- **EN campaign test (390×844):** mission 1 finished in 3:26 game
  time, 2/3 stars, tribute 40/40; decision visible at the top,
  one mission-2 button, mission-2 briefing. Mission 2 finished
  in 4:01, 3/3 stars, tribute 100/50, food 49/80, morale 94%,
  max noise 12%; smelter → cistern → greenhouse → cottage with no
  tribute stall and no food crisis. Then the mission-3 briefing
  and whole-map camera. No console errors or horizontal
  scrolling. A physical phone, FPS/heat, pinch/twist and audio
  by ear still need device checks.

### Round pages11 — ash fog and less overdraw (31 Dec 2026)

- **Test (390×844, touch):** campaign mission 1 (guided smelter
  placement, cost charged, goal advanced to the greenhouse),
  whole-map camera via the compass, free game from the menu
  (smelter ghost and placement bar). No console errors. Found:
  the bottom third of the settlement frame and the whole-map view
  drowned in pure-black fog, although the painted valley sits
  underneath.
- **Ember fog:** unexplored tiles keep alpha 255 (terrain and
  enemies stay hidden) but the colour is warm ash with drift bands
  and rare emberdust sparks, computed only when the fog layer is
  baked; remembered terrain is warmer too. Zero per-frame cost.
- **Phone settlement framing:** `camHome()` zoom 2.7→2.8 and the
  settlement centre at 53% of canvas height (roofs grow upward
  from their bases), so less empty fog sits below the settlement
  and the horizon shows above it.
- **Less overdraw:** the terrain bake, fog layer and baked
  cliffs/territory draw only the in-frame slice instead of the
  whole board bitmap; the atmosphere vignette drops out on phones
  when drawing exceeds 16 ms (EMA) instead of adding a fullscreen
  layer to the stutter. Same look, sprites and narrator untouched.
- **Link version:** `?v=20261231-pages11` on all CSS/JS. Still to
  check on a physical phone: FPS, heat, pinch/twist, audio by ear.
  Nothing was published externally.


### Round pages12 — campaign 3–10 test priorities (31 Dec 2026)

- **Suggested spots and auto-roads are truly validated.** Rings, the
  ghost, the “Other” button and finger snapping use only spots with a
  real auto-road plan computed excluding the future building's 2×2
  footprint (max. 18 new tiles). A spot whose theoretical road crossed
  its own footprint is no longer suggested. Rings refresh after queue,
  road, building, fog, resource and camera changes. A store is validated
  differently: it needs at least two roadable exits onto discovered
  rock, and candidates reward nearby ashlands/deposits and distance
  from an existing store. Tapping a disconnected spot does not silently
  place an idle building — it requires a deliberate ✓ Build. Tapping a
  road validates and plans first, queues network→target, and leaves no
  isolated tile when no route exists.
- **Portrait camera uses the visible board rectangle.** The goal chip,
  compass, discoveries chip and placement/order bars bound the frame by
  their real positions. The menu fits the settlement core width (the
  dew tower is not cropped), mission start frames the settlement bbox,
  the whole map fits between overlays, the zoom-out floor derives from
  whole-map fit, and resize/orientation preserves the world centre and
  apparent tile size.
- **Tribute limit and rival race.** Player tribute stops at the goal
  (no more historical 100/50), finished deliveries stop, and the HUD
  persistently shows the rival, the lead and any caravan. Rival
  warnings fire at 50/75/90%. When the player reaches the goal first,
  rival progress and caravan freeze while remaining goals are finished;
  theft below the goal resumes the race. The HUD then says tribute is
  ready but bandits can still steal it.
- **Mission 7 water loop.** Mission 7 starts with +12 water (88 before
  campaign modifiers), the dew-tower buffer holds 3 barrels, barrels
  enter the porter queue earlier (<42/<26/<14), and the tribute-chain
  reserve works from 2 idle porters. The chip diagnoses no tower, a
  tower without a road, barrels without a porter, a full buffer,
  nearly full tanks and falling reserves. Greenhouse watering costs
  1 water/crate in code, HUD and EN.
- **Hunger and noise have explicit consequences.** Hunger warns once
  (no 26-second log spam); chip/HUD show work pace, slower troops and
  no healing; training ×0.72, soldier attacks slowed by a 0.85 factor,
  and food returning to ≥12 closes the warning. Noise is capped at
  100%; at 85% current raw gatherers return to the rock, gathering
  resumes at ≤55%, and the HUD shows the 55/70/85% thresholds.
- **EN:** rival caravan corrected to +4 (not +6), greenhouse watering
  to 1 water, and auto-road/store/rival/water/hunger/noise messages
  translated; assembled-message Node tests leave no Polish fragments
  in the checked sentences. Painted sprites and narrator unchanged.
  Link version: `?v=20261231-pages12`.
- **Player/visit counter:** the menu shows “👥 Players: N · visits: M”
  from the free Abacus counter (no account, no cookies; a player is
  counted once per browser via a localStorage flag, a visit on every
  open). Only the counter name is sent; no network = no line.

## 12. Acts IV–VI: missions 11–20, worlds, riddles (2026-12-31)

The campaign now has 20 missions. After mission 10 the graph
branches on: Act IV — m11 Silence of Ice and m12 Deep Forge in
parallel, then m13 Sea of Dew; Act V — m14 Storm Desert and
m15 Deep Mines in parallel, then m16 Guild City (a race with
Kazimir); Act VI — m17 Siege of the Fortress and m18 Gardens of
Talu in parallel, then m19 War of Factions; the finale of worlds
m20 Throne of Worlds above the great burrower's nest. Each mission
has its own 48×34 board, a tribute of 110–170 and four main goals:
the tribute, the world's unique building, the world's unique unit
(barracks, Army panel) and the world riddle. Two bonus goals grant
stars as before.

- **Unique buildings** (build catalog, basic category, available in
  their mission, on their board and after completing the mission):
  ice cistern (water store), lava forge (training pace), boat port
  (porters and food), storm mill (food), deep mine (building
  material), Guild bank (material and morale), fortress (defense),
  green gate (morale and silence), faction arena (morale and
  training), Throne of Worlds (morale and production). All use
  hand-painted `spr-<type>.webp` sprites in the existing style.
- **Unique units** (button in the Army panel, painted sprites):
  ice scout, lava miner, sailor porter, storm rider, deep digger,
  merchant guard, shieldbearer, green druid (ranged), faction
  standard-bearer, burrower-slayer (double damage). Barracks train
  at most 3 soldiers each, so the 3-shieldbearer/slayer goals fit
  in one barracks if other units do not take the slots.
- **World riddles** (More panel → Gate, shortcut from the goal
  card): 3 logic steps with the hint inside the question — gate
  glyphs, lava valves (heat arithmetic), tide chart, caravan road
  (reveals a hidden deposit), tunnel props, Guild chronicle
  cipher, siege signals, garden tones, faction banners, the four
  throne glyphs. A wrong answer costs noise +6 and morale −2 and
  retries the same step. Solving grants the world reward
  (stores/silence/morale) and the mission goal. Riddle state is
  kept in the autosave.
- **World events:** every ~75 s (first after 90 s) the board reports
  its climate — frost, deep tremor, tide, storm, cave-in, contract,
  siege wave, garden scent, faction dispute, the great burrower's
  breath. Without the unique building they cost stores or noise;
  with it they turn into a benefit. Small numbers, no softlock.
- **World intro films:** each mission 11–20 has its own file
  `assets/intro-m11.mp4` … `intro-m20.mp4` (9 s, the world's painted
  building and unit, gate ring, camera push-in), played at mission
  start with the narrator line PL/EN and subtitles; pause and skip,
  then the mission briefing. Replay: button in the mission details
  in the campaign menu.
- **Narrator:** 24 new recordings in the same Boomy Mountain voice
  and processing as the rest: `narrator-v3-world-m11..m20.mp3`,
  `narrator-v3-puzzle.mp3`, `narrator-v3-great-burrower.mp3` and the
  `narrator-en-*` counterparts. Existing recordings untouched.
- **Decisions and events:** post-mission decisions after m10–m19
  (after m19 the faction banner choice) and mid-mission events in
  m11–m20 run through the existing reputation/modifier system. The
  m20 epilogue depends on the dominant faction (`EPILOGUES_WORLDS`).
- **Campaign test 11–20 (2026-12-31):** headless Chrome, each
  mission started in sequence with the campaign unlocked: intro film
  with the right MP4 file, a wrong riddle answer (+6 noise), riddle
  solved, building available in the catalog, unit button, required
  units trained, tribute and victory, post-mission decision
  unlocking the next branch; m20 completed. No game console errors
  (only external fonts/counter offline). Link version:
  `?v=20261231-pages13`.
- **Decision scope (pages15):** decision modifiers (`campMods`) count
  only from missions before the current one — replaying an early
  mission with an advanced save uses the base tribute and supplies,
  and "next mission" is the direct successor of the finished one.
  A new campaign from scratch also clears the autosave and world
  inheritance. Digging noise 2.6/s, ashland footsteps 0.6/s, decay
  while gatherers work 0.35/s.
- **Anti-annoyances and performance (pages19):** no balance,
  sprite or narrator changes. Picking a building no longer
  freezes the phone: the auto-road distance field is a flat typed
  array with roadability grids computed once (5.4→0.35 ms in the
  Node harness), ghost-candidate validation runs on the shared
  field (full BFS only when the route crosses the footprint),
  `ghostCandidates` 165→~11 ms, warehouse 45→~11 ms — candidates
  and routes identical to before. The plan-state fingerprint is
  cached on road/building/queue/fog versions (0.55→0.003 ms), the
  plan cache is a dictionary (placement rings no longer thrash a
  single entry), ring validation runs only on state change. Late
  game: building collisions with early rejection (36% of sim CPU
  in profile), `followPath` geometry in reused buffers, avoidance
  without concatenating the people list, `cargoMass` without a
  dictionary object — the late-Endless tick is ~25% cheaper in
  the harness, and the simulated state after 300 s is identical
  in positions and economy.
- **Raids, the burrower and the rival ghost (pages20):** no balance,
  sprite or narrator changes. Causes fixed, not symptoms:
  - in calm mode a rival raid spawned a bandit that `updateRaids`
    never moved (early return on `!raidsOn`) — he stood still
    forever. Now only the raid schedule is gated by `raidsOn`;
    existing bandits and towers always update, and a rival raid in
    calm mode is blocked at no influence cost (hot-seat button
    disabled, journal message).
  - off-schedule raids (rival, Endless director, gate, toll refusal)
    had no banner, or the banner pointed at a stale attack point.
    A shared `announceRaiders()` shows the bandit count, leads a
    tap to the store, sets `lastAttack` to the leader (when
    discovered) or the store, sounds the horn and counts the raid.
  - bandits of one raid spawned on the same tile; now they spread
    over an eastern arc (candidates no longer rotate west behind
    the colony) and avoid neighbours closer than 1.6 tiles.
  - stuck watchdogs: a bandit motionless for 5 s repaths, a second
    failure ends the approach in flight; a fleeing bandit with no
    road vanishes into the ash and the loot returns to the store.
    A soldier with no road walks as close as possible, then holds
    position with a "no road to the target" message instead of
    pushing into a wall.
  - one-tap defence: during a raid the action-bar button becomes a
    red `⚔ To arms` and sends the whole army at the bandit nearest
    the store (previously ~6 taps through panels). With no army it
    says plainly what to build. Key `V` still only moves the camera.
  - crisis at a glance: a persistent no-food banner (work %, slower
    army, no healing), a second crisis appended to the first
    (`· 🍞 hunger`, `· 💧 no water`); tapping a resource banner arms
    the greenhouse/dew-tower tool when they are missing.
  - burrower: `updateWorm` without per-tick `filter/forEach` (one
    pass); an eaten porter always gets a successor after 16 s —
    from a hut, or from the store when there is no hut (demolishing
    the last hut used to cancel him silently).
  - rival ghost ZAR1: strict code validation (stage 1–99, emberdust
    ≤100000, time ≤604800 s, integers only — `5x` rejected), seed
    sanitised to the code alphabet, ghost applies only for the same
    seed/board/mode/opponent; the race shows as a `👻 ghost N · …`
    chip on the map (the resource sub-label `.sub` is CSS-hidden, so
    the earlier tribute note was invisible), the Endless panel shows
    ghost and player pace in `/min`, and a hidden panel no longer
    builds HTML every second. Saves sanitise ghost fields on load.
  - EN: new banners, the defence button, the ghost chip and the
    seed/code placeholders translate with no Polish leftovers
    (patterns accept post-phrase text such as `⚔ To arms`).
  - Node harness tests (ms comparative, not phone): free play
    standard+AI won in 672 s (tribute 100/100, 18 raids, 37 spawns,
    25 stolen, 19 stopped, max bandit stillness 4 s, burrower
    sleep/stir/hunt/leave, noise max 100%); Endless `tharune-7`
    with ghost 1200 s (stage 3, tribute 155/210, export
    `ZAR1.tharune-7.lenno.standard.ai.3.155.1200`, ghost 210),
    save 56,910 B → load matching time/tribute/stage/porters/
    buildings/62×44 map/ghost, then 300 s more until the colony
    died of thirst and hunger (the bot did not rebuild supplies);
    campaign m1 finished in 137 s (40/40); Endless `worm-3`
    challenge 900 s (stage 3, 190/230, 10 raids, 24 spawns, max
    stillness 1.7 s). Array caps held (parts ≤58, floats ≤4,
    pulses ≤5, projectiles ≤2, history ≤240).
- **Building collisions in a closure (pages24):** no balance,
  sprite or narrator changes. The `collisionCandidates` grid state
  moved from globals into a closure (like the pages22 `inTerritory`
  cache): called for every character every tick, it does one cell
  lookup and was paying for global reads. Grid, ranges and
  candidate order unchanged — comparative test vs the full scan
  difference 0, simulation digest after 420/600 s bit-identical.
  Node harness: 550k calls 2037→556 ms, profile 10.0%→2.9%
  self-time (harness numbers, not phone numbers).
- **Projection and fog without allocations (pages25):**
  `viewDepth`/`iso` compute u/v in locals instead of two
  `rotUV` arrays per call, `isoInto` writes into a reused
  point (`inView`, fog rectangles and the fog-on-sprite
  test), occupied tiles are a `Set` of numeric keys, props
  check roads through the `isRoad` grid, and body separation
  reuses its group array. Same formulas and entity order —
  harness simulation digest (m1, free play 300/600 s)
  bit-identical, look and balance unchanged.
- **Map previews and effects without regeneration (pages26):**
  a menu board preview is rendered once per scenario into a
  128×92 canvas (cache + `drawImage`), not at all on the
  campaign tab, and the first free-play open generates them
  progressively in chunks — `buildSelectors()` no longer calls
  `genTerrain` ×20 at load and on every option click.
  `isRock`/`isSand` inline the board bounds (no `inMap`), and
  `bldFx`/`gateSynergy`/`discoveryFx` recompute with for loops
  and cached fx keys. Harness simulation digest (m1, m2, free
  play) bit-identical, balance and look unchanged.
- **Anti-annoyance pack (pages27):** the tooltip now hides on
  touching anything but the board, opening the ☰ menu, the
  panels drawer, the build sheet, or changing tools — it no
  longer comes back after closing the menu. A castellan
  decision is idempotent: `applyDecision` refuses to re-apply
  the same decision and the option buttons disable after the
  first tap, so a double tap cannot add reputation or effects
  twice. The world riddle (missions 11–20) sits at the top of
  the Gate card, and the "🧩 World riddle" shortcut expands
  the drawer and scrolls the riddle panel under its header —
  the whole text and all answers fit the phone view with no
  horizontal scrolling. "Play" in free play always starts a
  new game (the same configuration used to silently resume
  the current run); returning to a game stays under "Back to
  game" and "Continue saved game". The build preview (ghost,
  message, `✓ Place`) was verified without code changes: all
  three read the same `placeLock` and `placementInfo`, camera
  rotation does not change the ghost tile, and the bar
  refreshes with the HUD at most every 0.5 s. Balance, goals,
  tributes, sprites and narrator unchanged.
- **Portrait framing and EN counters (pages28):** mission 1 and
  free-play start framing at 390×844 was measured and left
  unchanged: canvas 382×686 px (98% of screen width, 81% of
  height), camera angle 0° at zoom ~3.0, settlement core
  209×146 px at x 90–299, y 359–513 — below the goal chip
  (bottom 141 px) and above the placement bar (top 723 px),
  colony centre (warehouse) at (250, 467), nothing covering
  the starting buildings or the build ghost. The whole-board
  compass frame (`camFit`) rotates 45° on purpose, because the
  48×34 diamond then gets a larger zoom: board 365×269 px
  (94% of width) instead of 365×192 px cardinally. The menu
  counters in EN were fixed instead — they showed Polish text:
  the visits line ("Gracze/wizyty") has no Polish diacritics,
  so the guard in `trTextInner` returned it before the
  translation patterns, and the campaign counter lost its
  pattern because the phrase "⚔ Kampania" turned into
  "⚔ Campaign" first, leaving "Campaign: misje … gwiazdki …
  addresses bram" in EN. The guard now knows the words
  gracze/wizyty/misje/gwiazdki/bram, the campaign pattern
  matches the post-phrase form, and a missing visits number
  ("—") translates too. Balance, sprites and narrator
  unchanged.
- **Big start button and save slots (pages29):** the big menu
  button's label and action follow only the selected tab/mode and
  that mode's save: Campaign with a campaign save continues it
  ("Continue campaign save"), Free play and Endless always start
  a new game of their mode, and their continue is a second button
  shown only on that tab. Autosave runs about every 15 s on a phone and every 10 s on a computer, the periodic save in an idle moment between frames and forced saves (exit, key decisions, page close) at once; it has a separate slot per mode
  (campaign keeps the old `zaropyl-autosave-v4` key, free play and
  Endless have their own); a new game and game over clear only
  their own mode's slot, so starting free play never deletes the
  campaign save. A pre-slot save found under the campaign key
  migrates to its mode's slot. Save reads are cached per slot
  (raw entry), so menu refreshes do not re-parse ~125 kB of JSON
  on every tab switch. The start language (?lang=en/pl wins over
  the saved choice) is resolved by a script in `<head>`: the EN
  document title and static start screen are English from the
  first paint, and module 22 adopts the Polish node originals, so
  switching back to PL has no regression. Balance, sprites and
  narrator unchanged.
- **First minute and early warnings (pages30):** a 390×844 audit
  confirmed the menu (map as hero), the first-step chip ("Build
  a smelter…", not just the tribute), the build ghost and touch
  targets ≥44 px, but found two gaps. (1) The food warning
  required a placed smelter: a player ignoring the guided step
  still saw only the smelter goal at food 12/80, with no word
  about hunger in ~1 min. The chip now warns about food running
  out with an ETA and leads to the greenhouse even without a
  smelter (threshold 24 / 1.75 min so the opening smelter chip
  does not vanish at once; with a smelter still 34 / 2.5 min),
  and food warnings outrank the rival race. Water unchanged:
  banner below 30, crisis chip below 24 with a loop diagnosis.
  (2) A build objective already queued in sufficient number no
  longer arms the tool: after "✓ Build" the "smelter under
  construction" chip and the dock ★ do not invite a second
  smelter — tapping the chip shows the construction site and
  the dock recommends the next building (the greenhouse). When
  the queue does not complete the objective (e.g. 1 of 2
  cottages), the tool stays for ordering the missing one.
  Balance, sprites, narrator, save slots and EN counters
  unchanged.
- **Gestures with no dead states (pages32):** touch input
  (`13-input-camera.js`) tracks fingers in an id array with
  positions mutated in place — a finger move (60–120×/s) no
  longer allocates a position object or `Object.keys` lists
  during a pinch, and the tile under the finger is computed
  only for the mouse and painting, not for plain map panning.
  The mouse placement bar refreshes on tile change (resources
  come from the HUD refresh), the compass needle element is
  cached, and edge-pan no longer runs `querySelector` per
  frame. Dead states fixed: lifting a finger out of a pinch
  turns into panning with the remaining finger, a third finger
  does not end the gesture (the pinch continues on the
  remaining pair with no jump), `pointercancel` and window blur
  clear the gesture with its tooltip timer, and the second
  finger cancels the first finger's long-press timer. Balance,
  sprites and narrator unchanged.
- **Late-settlement simulation cost (pages33):** measured with a
  CDP harness (headless Chrome, 390×844 viewport — not a physical
  phone) in a large Endless stage-9 state: max map 104×74, 113
  buildings (all connected), 1533 road tiles, 64 porters, 37
  soldiers including the hero, 16 raiders; 180-tick warmup,
  600 measured ticks at 1/60. Before the change the median was
  2.24 ms/tick (at 3× speed that is 180 ticks/s, ~0.40 s of CPU
  per second of game already on desktop Chrome), and the sampling
  profile put the biggest cluster in pathfinding: `bfs` 10.5% +
  `isRoad` 7.9% + `pathToBuilding` 2.8% + callback closures
  (anonymous 12.6%), at 11.6 BFS calls per tick and 0.54 ms/tick
  in BFS alone; `assignJobs` cost 0.114 ms/tick, a ~2.9 ms spike
  every 0.35 s. Autosaving the large state (~268 kB JSON) takes
  12–17 ms every 15 s on a phone and fog serialization ~0.1 ms —
  neither was the bottleneck. Fixed in one package with no change
  to rules, economy, unit speeds or balance: (1) `bfs` memoizes
  the `walkable`/`isGoal` callback results with a generation stamp
  on typed arrays (the callbacks are pure — they depend only on the
  tile; each tile used to be asked up to 5 times), and tile-set
  goals (building entrances in `pathToBuilding`) go through
  `bfsToTiles` with a goal stamp instead of a linear entrance scan;
  (2) `assignRawJob` searches for a deposit with the same typed-array
  BFS instead of `'x,y'` string keys in objects; (3) `assignJobs`
  collects building lists in a single pass instead of eight
  `buildingsOf()` calls and a `nearestWarehouse()` filtering
  warehouses per generated job, and idle-porter sorting computes
  distances once per job instead of two `dist()` calls per
  comparison. Search order, job order and tie-breaking unchanged:
  a comparison harness against the old implementation showed 0
  differences over 1200 BFS runs, 300 `pathToBuilding` calls and
  40 `assignRawJob` calls, and the state after 600 ticks is
  identical to before the change. After: median 1.64 ms/tick
  (−27%), BFS 0.33 ms/tick (−39%), `assignJobs` 0.081 ms/tick
  (~2.0 ms spike), 1800-tick profile 3.78 → 2.73 ms/tick. Next
  candidate for a separate round: `followPath` (~20% self-time)
  and body separation (~7%) — a spatial index for units. Balance,
  sprites and narrator unchanged.
- **Render cost and the autosave spike (pages34):** measured with
  the same harness (headless Chrome 390×844, DPR 1.75 — not a
  physical phone; CPU rasterization inflates absolute numbers,
  proportions are meaningful) in a large Endless stage-9 state:
  104×74 map, 113 buildings, 1136 roads, 64 porters, 37 soldiers,
  16 raiders, fog fully explored (7696 tiles). Frame render at a
  typical phone view (zoom 1.78): median 119 ms (camera 0°),
  93 ms (45°), 105 ms (90°) — many times the simulation cost
  (median 1.3 ms/tick) and the autosave (median 6.6 ms, p95
  13.5 ms, 211 kB, every 15 s on a phone; the localStorage write
  itself ~0.5 ms, fog serialization ~0.1 ms, the rest is
  JSON.stringify). Marginal variants (layers switched off):
  entities ~78 ms, props ~19 ms, ground ~11 ms, fog ~10 ms,
  atmosphere ~12 ms, and `imageSmoothingQuality='high'` on the
  frame context alone doubled the cost (124 → 66 ms at 'low',
  87 ms at 'medium'). Fixed in one package, no change to rules,
  economy, balance or save format: (1) the phone frame draws with
  'medium' scaling quality while building/prop composite bakes
  stay 'high' — composites are baked near device resolution
  (renderSS), so the per-frame blit is ~1:1 and 'high' added no
  sharpness (pixel diff medium vs high: mean 0.5/255, 0% of
  pixels above 16/255; desktop unchanged, still 'high');
  (2) the periodic autosave waits for an idle slice
  (`requestIdleCallback`, 2 s limit; `setTimeout` fallback)
  instead of running inside the rAF frame — forced saves
  (decision, exit, pagehide, tab hidden) stay synchronous and
  cancel the pending idle. After the change, same harness:
  render 87/66/73 ms (−28% at every rotation), state hash after
  600 ticks identical to before, autosave same size (211441 B)
  and format, large-state save/load roundtrip 1:1, an old save
  without cam/discoveries/biome/gateCharge fields loads and
  plays on, idle saves exactly once and not synchronously.
  Sprites, PL/EN narrator and fog of war unchanged.
- **Spatial avoidance index (pages39):** avoidance in `followPath`
  no longer scans everyone for every person (117×117 checks/tick
  in a late colony, ~0.43 of `followPath`'s 0.59 ms/tick in the
  390×844 harness). A 1.6-tile cell grid is built once per tick
  (`S.tick` + group identities/lengths; a mid-tick spawn, death or
  raid return forces a rebuild), queries use radius 1.21 + 0.30
  slack for position drift, and candidates are sorted back into
  the old group order, so the result is bit-identical (600-tick
  digest `6171b225`, dense 3×3 crowd `ab9b5b33`). After the change
  `followPath` is 0.17–0.18 ms/tick (−70%), 0.24–0.25 ms/tick with
  separation (−63%). Body separation deliberately stayed on the
  full pair scan (~0.05 ms/tick): the grid was not faster, and in
  an extreme crowd pair corrections exceed the radius slack. Small
  colonies (<28 people) scan directly. Balance, sprites and
  narrator unchanged.
- **World riddle handler (pages40):** critical blocker from the
  pages38 live test — the lava valve riddle buttons in mission 12
  "Deep Forge" (red/black/brass) did not respond in PL or EN,
  even after reload and mission restart. Root cause in the
  handler design: listeners were attached only to the buttons
  from the panel's last render, and rendering was skipped when
  the html cache matched — buttons recreated/cleared outside the
  render looked normal but were dead. Answer clicks are now
  handled by a single delegated listener on `document`
  (`#puzzleBox [data-puzzle-opt]`), the render self-heals when
  buttons are missing from the DOM despite a matching cache,
  clearing the panel resets the cache, and an out-of-range
  riddle step (corrupt save) falls back to the last step instead
  of blocking the campaign. Applies to all mission 11–20
  riddles, not only the valves. Balance, sprites and narrator
  unchanged.
- **Recruitment/riddle goal chip and Guild cipher (pages41):**
  two bugs from the pages40 inspection. (1) Dead goal chip: a
  `unit`/`puzzle` mission objective carried only the warehouse
  `at`, so tapping the chip merely centred the camera on the
  store. The goal now carries `objKind`/`unitType` and no map
  position, and the chip handler serves these goals before any
  centring: `unit` opens the Army drawer (tall), selects the
  required recruitment unit (`S.trainType` + the `#trainBtns`
  button marked and scrolled into view), `puzzle` opens
  More→Gate, expands the drawer (`side-tall`) and scrolls to
  `#puzzleBox`. The water/food crisis chip and the build chip
  behave as before. (2) Guild chronicle cipher (mission 16,
  step 3): the options summed to 13, 8 and 18 with sun=10,
  wave=3, tower=5, yet only the third was accepted although 8
  is also even. The second option is now ☀+♜=15, so the sums
  are 13/15/18 and exactly one is even — consistently in the
  PL and EN data, other steps unchanged. Balance, economy,
  sprites and narrator unchanged.
- **“Caravan of Worlds” music and pages42 fixes:** the
  procedural composition grows from 32 to 64 bars of 6/8
  (about a 1:45 loop): theme in D harmonic minor, variation,
  bridge in F major, Talu night in A minor (wordless choir,
  half-time drum), gate dawn in G minor, theme return, second
  bridge and a finale with a breath. Strings (chord pad),
  cello (chord root), Talu choir, harp cascades at section
  entries, a cymbal at turning points and a war drum in the
  battle layer join the lute, flute and frame drum; the flute
  gets a rhythmic rock echo (1.5-eighth delay), the hall
  reverb is longer and darker, and tempo eases between menu
  (slower, no drum gallop), night, play and battle (fastest).
  6/8 groove and deterministic humanisation from the step
  number. PL/EN narrator and sprites unchanged. Riddles: the
  mission 12 valves accept both roads to six
  (red→brass→red and brass→brass→red; a step may have several
  correct answers), the mission 19 banner hint matches the
  required overlord→People→Talu order (the Guild pays at the
  gate and does not walk in the procession), and keyboard
  focus after an answer returns to the same-index button or
  the solved message. Late-mission economy: porter priorities
  are computed from time until water/food runs out (not the
  raw stock), the tribute reserve yields in a survival
  crisis, recommended buildings scale with population and
  outrank the mission goal, the crisis chip calls for a
  second greenhouse even with a bakery, a dew tower yields a
  barrel every 9 s (buffer 4), a greenhouse a grain crate
  every 12 s (buffer 3, irrigation down to stock over 2), a
  food crate is 10 (bakery: 1 grain crate → 2 crates of 10),
  and mission 12/19/20 starting stocks are raised. The army
  limit (3 per barracks) blocking a specialist shows a clear
  warning in the Army panel, over the barracks, on recruit
  selection and on the goal chip, which then leads to
  building another barracks. Victory screen: the next-mission
  button is visible right under the decision (disabled with
  an explanation until a branch is chosen), one tap on an
  option unlocks it, skipping the decision is only the
  explicit panel button, and the decision panel is compact
  on phones so decision and next mission fit 390×844 without
  scrolling. Building: clearance from other buildings is only
  a scoring penalty (not a hard filter), auto-road validation
  is adaptive, and on a cramped map with no auto-road spot
  the ghost stands on a buildable tile with a no-road warning;
  the ghost-moved message names both tiles plainly (“fog
  there — explored ground by a road here ✓”). The building
  tooltip is positioned from its real content size, above the
  pointer in the lower half of the stage, reserving room for
  the bottom bar. EN: the new army-limit, economy, building
  and victory-screen messages have translation patterns.
- **Music from OGG files, intro gate and EN decision
  (pages43):** the music-stutter diagnosis: live synthesis
  scheduled notes with an 80 ms main-thread timer at 0.45 s
  lookahead, phone delays of 350–373 ms scheduled notes in
  the past, 126–199 audio nodes/s and a 2.8 s stereo
  convolver loaded the thread. “Caravan of Worlds” now plays
  from looped OGG files rendered offline
  (OfflineAudioContext) from the same `scheduleMusicStep`:
  menu stem `music-menu.ogg` (16 bars, 25.92 s, preloaded at
  once), base stem `music-base.ogg` and combat stem
  `music-combat.ogg` (64 bars each, 103.68 s, same tempo of
  0.27 s per eighth and same length, playing in phase; the
  combat stem loads lazily at game start). The reverb tail
  is overlap-added onto the loop start, peaks are normalised
  to −1 dB, OGG Vorbis q4 (86–94 kbps actual on this
  material), 2.6 MB for the set. `audio loop` elements run
  through MediaElementSource into the music gain (no loop
  decoded into an AudioBuffer, 36.6 MB RAM per file);
  menu↔game crossfade, combat-stem ramp from
  `musicTargetIntensity` (alarm = full layer), narrator
  ducking and the volume slider are unchanged, stems are
  steered every 250 ms with no note scheduling on the main
  thread. Procedural synthesis remains the fallback on file
  error or missing OGG support, with lookahead raised to
  1.05 s. Intro gate on first start: a missing
  `zaropyl-intro-seen-v1` flag shows a full-screen gate
  instead of the menu (key art, title, a large “Watch the
  intro” / „Obejrzyj intro z głosem”, a clear “Skip intro” /
  „Pomiń intro” from the first second, PL/EN toggle);
  existing players without the flag see it once. The tap
  unlocks audio, PL plays `narrator-v3-intro.mp3` (52.8 s),
  EN `narrator-en-intro.mp3` (59.6 s), subtitles follow the
  voice, pause/resume, skipping and natural ending save the
  flag and lead to the menu. A rejected `audio.play()` does
  not fake playback: the gate stays with a tap-again prompt
  and the flag stays unsaved. The gate takes precedence over
  the autosave and the castellan decision modal (both return
  after it is resolved), and the menu intro button now sits
  right under the big Play button. EN: the castellan
  decision modal is fully translated — the “Castellan’s
  decision · after the mission …” header, title, role, text,
  options with effects and faction reputation, skip and
  footer (cause: the dynamic header without Polish
  diacritics bypassed the translator guard). Painted sprites
  and the PL/EN narrator voice are unchanged. Asset version
  pages43, nothing published to GitHub.
