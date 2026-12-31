# Emberdust: Tharune Colony — economy

Update with every balance, building, synergy or discovery change.
Full logic: `LOGIC_EN.md`; Polish version: `EKONOMIA.md`.

## Resources
Water, food, building material and emberdust (the tribute). People
drink and eat; morale drives work speed. Only porters carry the
tribute along roads — the gate and discoveries never teleport it.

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
