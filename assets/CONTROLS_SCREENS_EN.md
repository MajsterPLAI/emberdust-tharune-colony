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

Update 2027-01-01 (pages29, game start): the big button always
matches the selected tab/mode. On Campaign with a campaign save
it reads "Continue campaign save" and resumes that save; on Free
play and Endless it always starts a new game of that mode
("Play — free play" / "Play — Endless"), and continuing that
mode's save is a second button shown only on its own tab. Each
mode has its own autosave slot, so starting free play or Endless
never deletes the campaign save. The EN version (?lang=en or a
saved EN choice) has the English document title and start-screen
labels from the first paint, before the JS modules run. The
build-queue badge ⏳ sits inside the Build button.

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

Update 2027-01-01 (pages30, first minute): the goal chip warns
about food running out with an ETA and leads to the greenhouse
even when the player has not placed a smelter yet (threshold
24 / 1.75 min without a smelter, 34 / 2.5 min with one), and
food warnings outrank the rival race. A build objective already
queued in sufficient number no longer arms the tool: the
"under construction" chip shows the construction site and the
dock ★ recommends the next building instead of a second copy
of the same one.

Update 2027-01-02 (pages32, gestures): pinch and two-finger
twist have no dead states. Lifting one finger out of a pinch
turns into panning with the remaining finger (releasing it does
not select anything), and a third finger does not kill the
gesture — when one of the pair lifts, the pinch continues on
the remaining two with no camera jump. A system-cancelled touch
and window blur clear the gesture and the tooltip timer, and
the second finger cancels the first finger's long-press timer,
so no tooltip pops up mid-pinch.

Update 2027-01-02 (pages35, readable HUD and goal during alarm):
phone resource labels grow from 8 px to 10.5 px (Alegreya Sans,
natural letter case instead of all caps) and values from 12.5 px
to 15 px; resource columns are sized to their widest value
(subjects widest, stone and noise narrower), so nothing is
clipped, the bar height and 44 px touch targets are unchanged,
and the map loses no space. During an alarm the goal chip still
yields to the banner, but a discreet 44×44 px mini-goal 🎯 with a
progress counter (e.g. 12/40, when the goal has one) sits under
the compass; tapping it expands the full goal for 4 s under the
banner, a second tap collapses it. After the alarm the regular
goal chip returns. Autosave texts in the menu and pause now match
actual behaviour: about every 15 s on a phone and every 10 s on a
computer, in an idle moment between frames, and at once on exit
and at key decisions; the save format is unchanged.

Update 2027-01-02 (pages36, gate raids): the Army panel has a
"Gate raids (from mission 5)" shortcut opening More → Gate; there
the world address is chosen as for expeditions, squad size with
2/4/6 buttons (52 px targets), and one button sends the squad. The
panel shows defence, squad strength, estimated loot, raid duration
and return/retaliation countdowns — on a phone without scrolling
the map.

Update 2027-01-02 (pages37, raid battle arena): after the squad is
sent, the Gate panel scrolls the other-world arena into view
(full-panel-width canvas, battle status below it) with three
orders at least 56 px tall: "🔥 Assault" (more loot, more losses;
a second tap returns to a steady advance), "↩ Retreat" (earlier
return, less loot and fewer losses) and "🏰 Back to the colony"
(the battle fights on by itself). Once hidden, "👁 Watch the
battle arena" in the Gate panel returns to the arena and scrolls
it into view. The arena never blocks the map or other panels.

Update 2027-01-02 (pages38, arena surprises): the event reveals on
the arena after about 3.6 s — the status under the canvas names it
and describes the effect, the journal gets the same message, and
the Gate panel shows "Arena surprise: …". An empty world draws a
dead arena with no store and no defenders (assault locked, retreat
works), a pursuit a red alarm ring around the gate and a raid
countdown in the panel, an ash storm streaks on the canvas,
prisoners porter silhouettes by the store, an artefact a glowing
crystal. No new buttons.

Update 2027-01-02 (pages43): a first start without the
`zaropyl-intro-seen-v1` flag shows a full-screen intro gate
instead of the menu (“Watch the intro” / “Skip intro”, PL/EN
toggle); after watching or skipping, the menu returns with
the autosave/decision, and the menu intro button sits right
under the big Play button. Music plays from OGG files
(menu/base/combat); slider and narrator ducking unchanged.
