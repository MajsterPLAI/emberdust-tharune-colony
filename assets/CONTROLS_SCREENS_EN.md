# Emberdust: Tharune Colony — controls and screens

Update with every input, HUD or start-screen change.
Polish version: `STEROWANIE_EKRANY.md`.

## Start screen (phone)
One screen: title, 3 mode cards (Campaign / Endless / Free play), a
choice summary, one big Play, “More options” (missions, boards, seed,
ghost code, opponent), Intro/Story/Rules. The colony map stays
visible above the drawer. Desktop keeps tabs and full panels.

## Camera
Drag pans (with inertia), pinch zooms, two-finger twist rotates the
board, **double-tap** zooms to the finger or back out. Q/E rotates,
wheel zooms to the cursor, compass and ⌂ fit the map, ⟲⟳/−/+ buttons.

## Building
Pick a tool: the painted building ghost sits on a good tile, the
auto-road to the store is drawn before you buy, with a ✓/!/✗ badge
and the reason in the bar. One tap on a good tile places it; dragging
the ghost moves it above your finger; ⟳ Other cycles good spots;
↩ Undo reverses the last order. Roads: a tap routes itself, dragging
paints by hand.

## Fog and minimap
Black land = undiscovered, dimmed = memory, bright = in sight;
your buildings and people always bright. Tapping the fog describes
the undiscovered land and suggests scouting (castellan or troops,
➜ Move order). Building on undiscovered land is refused with the
reason in the placement bar. The minimap (Goal panel) shows the
discovered percentage, the fog in its three states and the camera
frame; tapping it moves the camera.

## Touch targets and panels
Buttons at least 44 px, actions and the placement bar 50–54 px.
Panels: Goal / Army / More (Logistics, Gate with discovery cards and
codex, Rival, Chronicle, Rules). Narrator 🎙 and EN/PL language in
the controls.

Update 2026-12-31: mission details show the world beyond the gate
(from mission 4); the discovery Armoury appears in the build catalog
marked ✦ while its card is active.

Update 2026-12-31 (phone test): tapping a mode card
(Campaign/Endless/Free play) always wins over the save — the big
button plays the chosen mode and "Continue saved game" shows as a
second button; with no card tapped the big button continues the
save. The build-queue badge ⏳ sits inside the Build button.

Update 2026-12-31 (sharpness and camera): buildings, yards, props and crystals bake with supersampling that grows with zoom (ss up to 3.5), phone DPR 1.75 with a boost to 2.25 when zoomed in (zoom ≥1.5) — painted sprites unchanged, only rendered at higher resolution; adaptive quality still steps DPR down if the game stutters. Camera buttons hide under a single ⌖ (expands ⟲⟳−⌂+, auto-collapses after 5 s). Above an idle porter a need icon replaces the thought bubble: 🧺 waiting for work, 💧/🍞 out of water/food.

Update 2026-12-31 (in-game menu): the ☰ Menu button is always visible
in the game bar (phone: next to pause and speed; desktop: in the
controls row), and Esc opens it from the keyboard. The menu pauses
the game and offers: back to the game, changing mode
(Campaign/Endless/Free play — the main menu with that mode selected,
the current game waits under "Back to the game"), mission restart
(two-step confirm), save and exit to the main menu (autosave +
"Continue saved game"), and settings: speed 1×/2×/3×, effects, music
slider, narrator and language, plus panels, chronicle and rules.

Update 2026-12-31 (start on the settlement + language from the
link): after tapping Play (mission, free play, endless, continue
save, restart) the camera shows the settlement — the framing is
set at once and repeated once the layout settles, until the
player moves the camera; the board never stays black/empty under
a live HUD (repaint after resize and after canvas context
restore). A link with `?lang=en` starts in English as
**Emberdust: Tharune Colony**, a link with `?lang=pl` in Polish
as **Żaropył — Lenno Tharune**; the link choice is saved on the
device.

Update 2026-12-31 (compass, pages19): tapping the compass
(⌂/Home) frames the whole map correctly at once, also after
rotating the board by 45°/90°/… — previously the rotation anchor
shifted the computed framing and only the second tap framed it
exactly. The fit picks an angle from the nearest cardinal
orientation and ±45° from it, so after a 180° rotation the board
no longer spins back to north. Manual rotation (⟲⟳, Q/E,
two-finger twist) still keeps the world point under the screen
centre.
