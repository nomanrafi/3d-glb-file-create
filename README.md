# Kinetic Text — invideo "Agentic Extend" style (After Effects script)

Main file: `after-effects/KineticText_invideoStyle.jsx` (ScriptUI panel, AE CC 2018+).
Bangla feature guide: `after-effects/KineticText_invideoStyle_description_bn.txt`.
Reference video + analysis: `assets/reference/` (read `REFERENCE_VIDEO.md`).

## Install / run
Copy the .jsx into `Scripts/ScriptUI Panels/`, restart AE, open **Window > KineticText_invideoStyle.jsx**
(or File > Scripts > Run Script File). Open a comp, paste text, press **CREATE ANIMATION**.

Text syntax: plain = small white, `*red*`, `!big white!`, `_outline_`, `#fly-in#`; blank line = new scene.

## Key features (v3)
- Per-letter white electric flash on red/outline letters (white 2f → red 2f → white 1f → red) + glow, streak, ghost echo, pixel squares.
- Big words swing in on a curved path from one side, then a damped **front-back** shake (along arrival direction + depth punch), no up-down.
- All tunable in the Flash and Motion tabs.

## Checks (no AE needed)
```
cp after-effects/KineticText_invideoStyle.jsx /tmp/k.js && node --check /tmp/k.js
node scripts/test_expressions.js
```
