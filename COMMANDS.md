# COMMANDS
### 1. Clone repo
$ git clone https://github.com/nomanrafi/3d-glb-file-create project
Result: SUCCESS
### 2. Configured git credentials (token hidden)
Result: SUCCESS

### Session #2
- Configured git credentials (token hidden); cloned repo → SUCCESS
- ffmpeg -i ref.mp4 -vf fps=4 / closeups at 24fps → montage contact sheets → SUCCESS (saved to assets/reference/frames/)
- Copied reference video to assets/reference/reference_video.mp4 (3.5 MB) → SUCCESS

### Session #4
- Configured git credentials (token hidden); cloned repo → SUCCESS
- cp after-effects/KineticText_invideoStyle.jsx /tmp/k.js && node --check /tmp/k.js → SUCCESS (syntax OK)
- node scripts/test_expressions.js → SUCCESS (25 expression tests passed)
- Updated Bangla description (Flash/Motion tabs), README.md, PROGRESS DONE

### Session #5
- Configured git credentials (token hidden); cloned repo → SUCCESS
- cp jsx → archive/KineticText_invideoStyle_v3.jsx → SUCCESS

### Session #6
- Configured git credentials (token hidden); cloned repo → SUCCESS
- node --check /tmp/k.js → SUCCESS; node scripts/test_expressions.js → 47 pass
- Inserted v4 sections into after-effects/KineticText_invideoStyle_description_bn.txt; README v4 section → SUCCESS

### Session #7
- Configured git credentials (token hidden); cloned repo → SUCCESS
- cp jsx → archive/KineticText_invideoStyle_v4.jsx
- node scripts/test_expressions.js → 60 pass (after fixing test pivot sign)

### Session #8
- Configured git credentials (token hidden); cloned repo. SUCCESS
- `node --check /tmp/k.js` → SUCCESS; `node scripts/test_expressions.js` → 60/60 PASS
- `node scripts/test_ui_mock.js` → first run ERROR (mock lacked preferredSize / tab text), fixed mock → ALL PASS
- Docs v5 written (Bangla description + README). DONE.

### Session #9
- Configured git credentials (token hidden); cloned repo. SUCCESS
- node --check → SUCCESS; test_expressions 60/60, test_ui_mock ALL PASS (before fix)
- Edited addDust() ramp -> layerErodeExpr(); added 2 tests → 62/62 PASS, UI mock PASS

### Session #14
- Configured git credentials (token hidden); cloned repo. SUCCESS
- node --check OK; test_expressions 62/62; smoke_curves OK; test_ui_mock PASS

- S#15: Configured git credentials (token hidden); clone; node --check OK; test_expressions 62/62; smoke_curves OK; test_ui_mock updated for v6 -> all pass.

### Session #17
- Configured git credentials (token hidden); cloned repo. SUCCESS
- Wired v6.1 per-word curves; node --check OK; test_expressions 62/62; smoke_curves OK; test_ui_mock PASS
- node scripts/test_multicurve.js -> first ERROR (TW=[[..]] double bracket) -> fixed -> 15/15 PASS

### Session #19
- Configured git credentials (token hidden); cloned repo. SUCCESS
- node --check + 4 test scripts: all PASS (baseline before T6)
- python3 scripts/patch_v62.py -> patched OK; node --check OK; 62 expr / smoke / UI mock / 15 multicurve PASS
- Added v6.2 cases to scripts/test_ui_mock.js (keep lines, gallery 18 tiles, engine dropdown) -> PASS
- node scripts/test_ccdust.js (new, mock AE) -> 6/6 PASS

### Session #20
- Configured git credentials (token hidden); cloned repo. SUCCESS
- node --check + 5 test scripts: all PASS (baseline)
- python3 inline patch: Particle Type 8 -> 4, version v6.3; node --check OK; 5 test scripts PASS

### Session #21
- Configured git credentials (token hidden); cloned repo. SUCCESS
- node --check + 5 test scripts: all PASS (baseline)

### Session #22
- Configured git credentials (token hidden); cloned repo; started scripts/autopush.sh. SUCCESS
- 5 test scripts baseline: all PASS
- python3 /tmp/patch_v64.py (saved as scripts/patch_v64.py) -> own numBox + T8.2; UI mock FAILED (direct spin() callers)
- ./scripts/checkpoint.sh -> exit 3 REBASE CONFLICT: Session #21 autopush had pushed 88a4844 (its numBox). Rebase aborted.
- Saved own file to archive/, `git reset --hard origin/main` (only my UNPUSHED commit dropped), re-applied T8.2 edits only.
- Updated scripts/test_ui_mock.js (lbl() unwraps number box, Ctl stores props, 7 v6.4 checks) + scripts/test_ccdust.js (2 checks)
- node --check + 5 test scripts: all PASS
