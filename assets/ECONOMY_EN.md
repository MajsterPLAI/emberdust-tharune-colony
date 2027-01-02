# Emberdust: Tharune Colony — economy

Update with every balance, building, synergy or discovery change.
Full logic: `LOGIC_EN.md`; Polish version: `EKONOMIA.md`.

## Resources
Water, food, building material and emberdust (the tribute). People
drink and eat; morale drives work speed. Porters carry the tribute
along roads; from mission 5, loot from troop gate raids (module 27)
also brings tribute emberdust — the raiding path can replace the
economy, paid for in provisions, losses, world alertness,
reputation and retaliation risk. From pages37 the raid battle
plays out on another world's arena: assault seizes more loot at
the cost of losses, retreat returns earlier with less loot and
fewer losses — the arena result scales return loot and wounds.
From pages38 the arena has surprises: an empty world (10%) returns
the squad with no loot and no losses — only provisions and time;
a pursuit through the gate (12%) brings an enemy squad behind ours
to the colony (a forewarned raid by the gate and the store); an
unguarded vault and an ambush pay more loot, an ash storm less,
prisoners join as porters, and a gate artefact gives +6 emberdust
and double gate charge.

## Production chains
- Emberdust: ashlands → smelter → store (tribute).
- Food: greenhouse (grain) → bakery → store; orchard, apiary and mill
  add porter-carried packs.
- Water: dew tower (barrels) → cistern/store; well, aqueduct, fountain
  and distillery add packs and capacity.
- Material: quarry (blocks) → store; brickyard, carpentry and mint
  add packs.
- Weapons: ore (quarry) → smelter → forge → armoury (discovery card)
  → barracks; a complete chain adds +10% training.

## Building effects (fx)
Extras work only with a road to the store; the sum goes through
`bldFx()` with caps (work, production, porters, army, morale, quiet).
Gate synergies (module 24), discovery cards and the world biome
(module 25) feed the same capped sum, so balance holds.

## Gate synergies
Chain pairs by the ring wake the resonance (dormant → singing):
Gate Caravan, Dew of the Gate, Granary of Worlds, Ring Forge,
Song of the Talu, Gate Guard. Address charge (0–3) from expeditions
opens richer endless chunks.

## Fog and the economy
Building, road-laying (auto-roads included) and emberdust
gathering work only on discovered land — fields and rock behind
the black fog do not exist for porters until scouts reveal them.
Towers and the observatory are an investment in sight range, not
only defence.

## Discoveries and worlds
2–3 cards per mission/chunk only: armoury, units, economy, worlds
(water, green, ice, volcanic) with their own economy and threat.
Missions 1–3 have no world cards, mission 4 is the first other
world, mission 9 merges the worlds into one fief (inheritance of
supplies, people and buildings).

Update 2026-12-31: Ring Armoury building from its discovery card
(18 water + 5 stone, that stage only): training +8%, troops +4%;
card alone +4%/+2%; full weapon chain with the armoury built adds
+10% training. Fixed mission worlds; merged m9: water capacity +20,
food lasts longer, quieter, production +3%, morale +3.

## Raiding as an economy (from mission 5)
Squad of 2/4/6 soldiers: provisions 3 food + 2 water each, about
95–120 s beyond the gate, base loot about defence×0.9+2/soldier
emberdust into the tribute plus food, water and stone (outcome
multiplier ×0.15–1.3). Example: 4 knights against defence 18
usually return with about 24 emberdust and supplies — comparable
to a few minutes of smelter work, but the garrison is weaker
meanwhile, soldiers may fall (retraining costs food), defences
grow by 1.2 per raid, and bandit retaliation grows likelier.
Details: `LOGIC_EN.md`.
