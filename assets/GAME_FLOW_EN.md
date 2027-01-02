# Emberdust: Tharune Colony — game flow

Update with every campaign, endless, gate or discovery change.
Polish version: `PRZEBIEG_GRY.md`; full logic: `LOGIC_EN.md`.

## Start
Phone: one screen — 3 cards (Campaign / Endless / Free play), a
one-line summary, one big Play button; missions, boards, seed and
opponent hide under “More options”. A saved game takes over Play.

## Campaign (10 missions, decision tree)
Missions 1–3 teach the basics: roads, smelter, porters, water, food,
defence. Discovery cards carry no worlds. **Mission 4: the first
other world** through the Ashen Gate (mission biome, world cards,
expeditions with a destination-world bonus). **Mission 9: merging
the worlds into one fief** — inheritance of supplies, porters and up
to four buildings with auto-roads. Post-mission decisions reshape
later missions (faction reputation, modifiers).

## Endless and multiplayer
Tribute stages without end; the map grows by seeded chunks
(east/south), each chunk bringing a faction, a world biome and fresh
discovery cards. The AI director picks events and decisions
(including gate activation) against your style. Asynchronous
multiplayer: shared seed, rival ghost, ZAR1 result code; hot-seat on
one device. Live network play would need a server.

## Fog of war in the flow
The 48×34 board: the settlement starts on discovered land in the
west, east and south lie in black fog. Discovered land outside
sight dims into memory, land in sight is bright; your buildings
and people are always visible. Building and gathering work only
on discovered land, so scouting with the castellan and troops
opens new rock and fields; the minimap shows the discovered
percentage. An endless chunk adds new land under fog.

## The gate in the flow
Campaign unlocks glyph addresses; expeditions (scouts/trade/scholars)
return with loot, address charge and an event: trade, the Talu ally
or a threat. Pair synergies by the ring strengthen your chains all
game long. From mission 5 the Gate panel (and a shortcut in the Army
panel) opens gate raids: a troop squad raids another world and
returns with loot counted into the tribute, or with wounds and
losses; the first raid of a mission weighs on reputation, and the
raided world may send a forewarned retaliation. Raiding can replace
the economy — it is the player's choice, not a mission requirement.
The battle plays out on another world's arena in the Gate panel
(pages37): it fights by itself, assault and retreat orders change
loot, wounds and fallen, and the player can return to the colony
and leave the battle to itself. From pages38 arena
surprises wait beyond the gate: an empty world with no loot and no
fight, an enemy squad returning behind ours through the gate to
the colony, an unguarded vault, an ash storm, an ambush, prisoners
joining the colony and a gate artefact — the event shows on the
arena and in the journal.

Update 2026-12-31: each mission from 4 has a fixed world, visible on
the board (ground tint + flora): m4 Sea of Dew, m5 Gardens of the
Talu, m6/m8 Forge of the Deep, m7 Silence of Ice, m9 merged worlds
in four tinted quarters as one fief, m10 Sea of Dew. Mission details
show the world beyond the gate before starting.

Update 2026-12-31 (Acts IV–VI): the campaign has 20 missions.
After the colony rescue (m10) the gate opens world addresses: ice
(m11) and fire (m12) in parallel, sea (m13), storm (m14) and deep
(m15) in parallel, Guild City (m16), siege (m17) and Gardens of
Talu (m18) in parallel, War of Factions (m19) and the finale on
the Throne of Worlds (m20) above the great burrower. Each mission:
its own board, a world intro film with narrator, a unique building
and unit, a world riddle in the Gate panel, board climate events,
a post-mission decision. The headless-Chrome campaign test 11–20
passed in full.

Update 2027-01-02 (pages43): the game opens with an intro
gate in the overlord’s voice (watch or skip, PL/EN), the
“Caravan of Worlds” music plays from looped OGG files with
a combat stem joining at the alarm, and the castellan
decision modal in the EN version is fully in English.
