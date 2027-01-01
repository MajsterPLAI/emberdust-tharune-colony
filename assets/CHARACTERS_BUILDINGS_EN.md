# Emberdust: Tharune Colony — characters and buildings

Update with every unit, building or animation change.
Polish version: `POSTACIE_BUDOWLE.md`. The painted sprites and the
narrator voice are protected — animations add life above the
sprites, never replace them.

## People
Porters carry loads along roads (water, grain, food, material, raw
and refined emberdust), the builder raises buildings in stages, the
castellan (hero) leads the army. Army: knight, spearman, archer —
trained in barracks for food, strengthened by the weapon chain.
Discovery-card units: ashland riders, Talu slingers, gate wardens,
Elowen's medics (per-stage effects, not separate sprites).

## Character portraits
All 9 chronicle characters have detailed hand-painted portraits
(oil/gouache, early medieval meets space, key-art palette):
`assets/portrait-auron.webp`, `portrait-kasztelan.webp` (Ser Radomir),
`portrait-odon.webp`, `portrait-lira.webp`, `portrait-tomasz.webp`,
`portrait-elowen.webp`, `portrait-seweryn.webp`, `portrait-kazimir.webp`
and `portrait-talu.webp` (560×672, about 50–74 KB each). They appear
in the chronicle character cards, story events, decisions, the mission
briefing and when the castellan is selected on the map
(`portraitSVG()` in `04-data-scenarios.js`, `.charPortrait` class).
Identity follows the character parameters: clothing colours, emblems
and props (Auron's sun, Radomir's and Elowen's drop, Odon's sword,
Lira's coin, Tomasz's hammer, Seweryn's knife, Kazimir's silver sun,
Talu's crystal). The old flat vector portraits are replaced; the
painted building and people sprites on the map and the narrator
voice are unchanged.

## Buildings
The 12-tool core is always available; extras unlock through the
campaign (mission 5, permanently). Every building works only with a
road to the store; a stall shows its reason icon and stops the work
animation.

## Fog, people and buildings
Your buildings, construction sites and people are always drawn
bright above the fog — the fog covers undiscovered terrain and
enemies (bandits and the burrower visible only in sight) and dims
discovered terrain outside sight. People and buildings grant
sight: castellan 6, soldier 5, builder 4, porter 3.4; buildings 5
(store 6, towers 8.5, observatory 10).

## Animations
Construction: foundation → scaffolding → walls → roof (stage name
and %), dust, hammer sparks, the builder at work. Working buildings:
chimney smoke, smelter and forge sparks, dew-tower droplets, water
ripples and fountain, mill sails, greenhouse pollen and apiary bees,
tower pennants, window light, entrance lantern and footstep dust.
Particles are deterministic from game time, drawn only for buildings
in frame (culling), fewer on phones, paused under
prefers-reduced-motion.

## Narrator
PL: `narrator-v3-*.mp3` (protected). EN: `narrator-en-*.mp3` in the
same deep overlord voice — intro with its bed (drone, wind, drum),
alarms and endless/multiplayer lines; switched by game language.

Update 2026-12-31: the Ring Armoury is a buildable building only
while its discovery card is active for the stage (painted sprite in
the forge style, work sparks); otherwise it leaves the catalog.

## Buildings and units of worlds 11–20 (2026-12-31)

Painted `spr-<type>.webp` sprites, like the rest of the game's art.

| Mission | Building | Effect | Unit | Role |
|---|---|---|---|---|
| m11 Silence of Ice | Ice Cistern | water store +70, water | Ice Scout | fast scout |
| m12 Deep Forge | Lava Forge | training +12% | Lava Miner | tough in melee |
| m13 Sea of Dew | Boat Port | porters +8%, food | Sailor Porter | fast on causeways |
| m14 Storm Desert | Storm Mill | food, production | Storm Rider | fastest pursuit |
| m15 Deep Mines | Deep Mine | material, builders | Deep Digger | tunnel wall |
| m16 Guild City | Guild Bank | material, morale +3 | Merchant Guard | guards stores |
| m17 Siege | Fortress | tower defense, slows raids | Shieldbearer | toughest wall |
| m18 Gardens of Talu | Green Gate | morale +5, silence | Green Druid | ranged |
| m19 War of Factions | Faction Arena | morale +4, training | Standard-Bearer | squad banner |
| m20 Throne of Worlds | Throne of Worlds | morale +6, production | Burrower-Slayer | double damage |
