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

## Checks (no AE needed)
```
cp after-effects/KineticText_invideoStyle.jsx /tmp/k.js && node --check /tmp/k.js
node scripts/test_expressions.js
```
