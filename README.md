# Kinetic Text — invideo "Agentic Extend" style (After Effects script)

Main file: `after-effects/KineticText_invideoStyle.jsx` (ScriptUI panel, AE CC 2018+).
Bangla feature guide: `after-effects/KineticText_invideoStyle_description_bn.txt`.
Reference video + analysis: `assets/reference/` (read `REFERENCE_VIDEO.md`).

## Install / run
Copy the .jsx into `Scripts/ScriptUI Panels/`, restart AE, open **Window > KineticText_invideoStyle.jsx**
(or File > Scripts > Run Script File). Open a comp, paste text, press **CREATE ANIMATION**.

Text syntax: plain = small white, `*red*`, `!big white!`, `_outline_`, `#fly-in#`; blank line = new scene.
Per-line entry side (v4): start a line with `[L]` `[R]` `[T]` `[B]`, e.g. `[T]*ever*`.

## Key features (v3)
- Per-letter white electric flash on red/outline letters (white 2f → red 2f → white 1f → red) + glow, streak, ghost echo, pixel squares.
- Big words swing in on a curved path from one side, then a damped **front-back** shake (along arrival direction + depth punch), no up-down.
- All tunable in the Flash and Motion tabs.

## New in v4
- **Thanos-snap dust outro** (Outro tab): letters turn to ash, crumble (Turbulent Displace + Scatter) and blow away with ash-flake particles. Wind direction, dust order, strength, length, flake count/life/swirl/colour.
- **Entry direction** (Motion tab): Left / Right / Top / Bottom / alternate / cycle / random, plus per-line tags. Curve, front-back shake, ghost and letter slide follow the side.
- **Exit style chooser**: None, Fade+shrink, Thanos dust, Digital glitch-out, Fly-out.
- **FX tab**: decode/scramble text, RGB-split glitch, shine wave, neon flicker (all off by default).

## New in v5
- **Shake tab**: "Smooth along curve" (default) — after arriving, the word slides back/forward on the same curve it came in on, smooth decaying, no bounce. v4 recoil mode still available.
- **Reset to defaults** button (keeps your text; undoable).
- **Undo / Redo fixed**: panel settings history with Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+Shift+Z and buttons; each CREATE is one AE undo step; focus returns to the comp viewer.
- **Thanos ash fixed**: no pre-snap floating; letters darken to ash, erode edge-in (Roughen Edges), letter-coloured flakes drift and rise.
- **Text shadow controls** (Look tab): on/off, colour, opacity, distance, softness, angle.
- **Stronger FX** with intensity controls: scramble tint, RGB split, shine glow, neon hum.

## New in v6
- **Curve tab**: 16+ curve shapes (arc, S-curves, wave, valley, quarter circles, hooks, diagonal eases...) with a live
  preview, "Random (different per word)", flip, travel length, bend. Per-line tags `[C3]` (shape 3) / `[CR]` (random).
- **What travels**: whole word OR each character follows the curve (staggered); along-curve back/forth shake
  (no up/down bounce), shake target = each character or whole word.
- **Thanos dust**: particle size min/max (px) + intensity %. (Uses denser shape-layer grains; no plugin needed.)
- **Panel-only Undo/Redo**: only undoes panel settings, never removes created layers (no AE Edit>Undo).
- **Colour swatches** next to every hex field (click = colour picker).
- **Number boxes** (v6.4): up/down arrows INSIDE the bordered box; click (Shift = x10), press + drag up/down on the arrows, or press + drag left/right on the label to scrub; Up/Down keys (Shift = x10); mouse wheel where AE sends it.
- **Tag helper** under the main text box: type a word -> "Add to box" inserts it with marks at the cursor.
- **Random script box**: paste a whole script -> every word gets a random text type.

## New in v6.1 / v6.2
- v6.1: Curve shape = Random on a multi-word layer -> every word gets its own curve shape.
- v6.2 Curve tab: **visual gallery** of small drawn tiles (one per shape + Random); click a tile to pick it.
- v6.2 Outro: **Particle engine** = Shape grains / CC Particle World (falls back to grains if the effect is missing) / Both.
  CC Particle World values are tuned without AE testing; verify in AE (see PROGRESS.md TODO).
- v6.2 Text tab: Random box option **Keep my line breaks** (each source line stays one line, blank line = new scene).
- Mouse wheel: AE does not always send wheel events to panels, so drag-scrub (arrows or label) is the reliable mouse way.

## Checks (no AE needed)
```
cp after-effects/KineticText_invideoStyle.jsx /tmp/k.js && node --check /tmp/k.js
node scripts/test_expressions.js
node scripts/test_ui_mock.js   # mock ScriptUI: panel build, undo/redo, reset
```

## v6.3 fix
- CC Particle World dust now uses Particle Type "Faded Sphere" (soft round ash grains). v6.2 picked "Motion Square" by mistake.

## v6.4
- Number boxes: arrows are drawn inside the same bordered box; drag-to-scrub on the arrows (up/down) or the label (left/right).
- Outro tab: "CC dust size %" sets the CC Particle World grain size. The CC dust solid also gets a "KT Dust Size %" slider
  (Effect Controls) that scales Birth/Death Size live, so you can fine-tune after building without touching code.
