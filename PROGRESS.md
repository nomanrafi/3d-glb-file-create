# PROGRESS

## ⚡ QUICK STATE
- Overall: IN PROGRESS
- Current: Step 1/3 → 1.2 compare v2 jsx with the REFERENCE VIDEO and fill gaps
- Last action: Session #2 saved the reference video + full analysis: assets/reference/REFERENCE_VIDEO.md (read it FIRST), video assets/reference/reference_video.mp4, frame sheets assets/reference/frames/
- NEXT ACTION: Read assets/reference/REFERENCE_VIDEO.md section 4 (gap list), open after-effects/KineticText_invideoStyle.jsx (addFlash ~l.248, addMotion ~l.272, addArc ~l.295) and implement missing items; then write scripts/test_expressions.js and run `node --check` (jsx copied to .js).
- Project runs?: AE not available on agent computer; verify with node --check + expression unit test
- Last updated: 2026-11-30 17:50 (Asia/Dhaka) by Session #3 (video re-verified, starting gap implementation)

## Task (copied exactly from the user)
ei repo te after effects folder a akta jsx file ache aita muloto akta after effects er script, oita read koro. ar ei vdo ta dekho, muloto ei vdo'r text animation thekei inspired hoye script ta banano hoise. But script ta ei vdo'r text animation er moto purota hoy ni. Ei vdo'r text animation er red text gula show korar age white akta glitch hoy mane red text er intro te protita character show korar somoy white akta lighting hoy ba biddot chomkale jemon white akta glimpse hoy omon ta. erpor text animation gula amon bhabe hoy je curve hoye akdik theke ashe erpor ashar por samne pichone akta bounce hoy upor niche na aita, shake hoy jodi kheyal koro vdo te, upor niche na, jeibhabe jei position a curve hoye esheche oi position ei samne pichone giye aktu shake hoy, eigula script e nei. So, tumi tomar best ta apply kore updated anvanced script ta git a push kore dio.

## Definition of Done
- [ ] Per-character white electric flash on red/outline text intro
- [ ] Big words swing in along a curved path from one side
- [ ] After arriving, front-back (along path + depth) damped shake, NOT up-down
- [ ] UI controls for all of it; jsx passes syntax check; expressions unit-tested
- [ ] Bangla description updated; pushed to main

## Plan
- [ ] Step 1: Implement v3 script (gap list from REFERENCE_VIDEO.md sec 4/5)  ← IN PROGRESS
  - [ ] 1.2a flash pattern white(2f)→red(2f)→white(1f)→red + streak blur in flash animator
  - [ ] 1.2b settle shake: add rotation wobble (rotExpr) ; drift: add rotation drift on block null
  - [ ] 1.2c new style #WORD# = per-letter fly-in, spaced, then tracking tightens
  - [ ] 1.2d small white words type on per char with overlapping tracking that opens
  - [ ] 1.2e white OUTLINE ghost echo layer (opacity = flash envelope, offset behind arrival)
  - [ ] 1.2f red/white pixel-square glitch shape layer on red intro
  - [ ] 1.2g white flash transition solid between scenes (option, default off)
  - [ ] 1.2h option: place text under selected layer (roto subject in front)
  - [ ] 1.2i UI rows/checkboxes for all of the above
- [ ] Step 2: Verify (node --check, expression tests)
- [ ] Step 3: Update Bangla description + README, final push

## Problems / Notes
- #1 Session #1 had NO reference video (user forgot to attach). Session #2: video now in repo at assets/reference/reference_video.mp4 with analysis REFERENCE_VIDEO.md. Re-check v2 work against it.

## Environment setup
Node (any recent) only for checks: `node scripts/test_expressions.js`

## External actions
- Session #2: user said in chat the previous agents lacked the main reference video; now attached and saved in assets/reference/. All future agents must read assets/reference/REFERENCE_VIDEO.md first.
- User's instruction file saved as AI_AGENT_INSTRUCTIONS.md (token redacted).

## Session History
- Session #1: started NEW TASK; pushed v2 jsx (1e0583c), stopped by usage limit before tests.
- Session #2: resumed; user attached the reference video; analysed it frame by frame and saved video + REFERENCE_VIDEO.md + frame sheets.
- Session #3: resumed at 1.2; user re-sent the reference video (identical to assets/reference/reference_video.mp4); re-verified analysis, added REFERENCE_VIDEO.md section 5.
- Session #4: resumed at Step 2 (v3 jsx already pushed in 49798a1); node --check OK; wrote scripts/test_expressions.js (25 pass).
