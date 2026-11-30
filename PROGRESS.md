# PROGRESS

## ⚡ QUICK STATE
- Overall: IN PROGRESS (TASK 2 = v4 features; TASK 1 = v3 is DONE, see below)
- Current: Task 2 → Step A → micro-task A.1 (read jsx + plan)  ← IN PROGRESS
- Last action: Session #5 started; user gave TASK 2 in chat (see "TASK 2" section).
- NEXT ACTION: implement A.1..A.6 in after-effects/KineticText_invideoStyle.jsx (v4), then B (tests), C (docs).
- Project runs?: AE not available on agent computer; check with `node --check` + `node scripts/test_expressions.js`
- Last updated: 2026-11-30 18:05 (Asia/Dhaka) by Session #5

## TASK 2 (Session #5, copied exactly from the user's chat message)
ami chai text animation er aro advanced ultra creative minded kichu feature add koro jeno, ar akta feature add koro je text gula jeno end time ure jay like thanos snap korar por jemon manush ash er moto ure jay oirokom, abar arekta feature add koro jeno ami decide korte pari je text animation ta kon dik diye asbe, dan dik diye asbe naki bam dik diye asbe naki upor naki niche dik diye. Echara o aro advanced feature add koro digital creative mknded. Ar eigula task sundor kore guchiye details kore new task add koro age repo progress ba jetate save korle porer agent ra bujbe.

### TASK 2 meaning (English)
1. THANOS-SNAP OUTRO: at each text block's END time the letters disintegrate into ash/dust
   and blow away (like people in Avengers after Thanos snaps). Must be option in UI.
2. ENTRY DIRECTION CHOOSER: user picks where text comes in from: Right / Left / Top / Bottom
   (+ Auto/alternate = old behaviour, + Random). Curved swing + front-back shake must follow
   the chosen axis (shake along the arrival axis, as in Task 1 decision #2).
3. MORE "ultra creative / digital creative" features (agent's choice, all optional toggles).

### TASK 2 plan (micro-tasks)
- [ ] A.1 Read current v3 jsx structure (settings S, UI tabs, per-block builder, expressions)
- [ ] A.2 Entry direction dropdown (Auto-alternate / Left / Right / Top / Bottom / Random):
      curve path, arrival shake axis, per-letter fly-in, ghost echo offset all use the direction vector
- [ ] A.3 Thanos-snap dust outro: per-char text animator (wiggly position drift toward wind dir,
      blur up, opacity down, staggered random order, colour to ash grey) + CC Particle World / Shape
      "ash particles" layer emitting from block bounds at out-point; options: wind direction, duration, strength
- [ ] A.4 Extra creative FX (each a checkbox, default OFF unless safe):
      a) RGB split / chromatic aberration glitch on arrival (Channel shift via 3 layers or "Shift Channels"-free expr)
      b) Scramble / decode text ("hacker" random characters resolving to the real word) via Source Text expr
      c) Light sweep / shine pass across words after settle (CC Light Sweep)
      d) Neon glow pulse (Glow effect with wiggled intensity)
      e) Exit style chooser: None / Thanos dust / Glitch-out / Fly-out in direction
- [ ] A.5 New "FX" tab in the ScriptUI panel for all new options (keep panel scrollable via tabs)
- [ ] A.6 Bump version label to v4; archive v3 copy to archive/KineticText_invideoStyle_v3.jsx
- [ ] B.1 node --check + extend scripts/test_expressions.js for new expressions
- [ ] C.1 Update Bangla description (after-effects/KineticText_invideoStyle_description_bn.txt) + README
- [ ] C.2 Final push, PROGRESS = DONE

## TASK 1 (v3, DONE)
## Task (copied exactly from the user)
ei repo te after effects folder a akta jsx file ache aita muloto akta after effects er script, oita read koro. ar ei vdo ta dekho, muloto ei vdo'r text animation thekei inspired hoye script ta banano hoise. But script ta ei vdo'r text animation er moto purota hoy ni. Ei vdo'r text animation er red text gula show korar age white akta glitch hoy mane red text er intro te protita character show korar somoy white akta lighting hoy ba biddot chomkale jemon white akta glimpse hoy omon ta. erpor text animation gula amon bhabe hoy je curve hoye akdik theke ashe erpor ashar por samne pichone akta bounce hoy upor niche na aita, shake hoy jodi kheyal koro vdo te, upor niche na, jeibhabe jei position a curve hoye esheche oi position ei samne pichone giye aktu shake hoy, eigula script e nei. So, tumi tomar best ta apply kore updated anvanced script ta git a push kore dio.

## Definition of Done
- [x] Per-character white electric flash on red/outline text intro
- [x] Big words swing in along a curved path from one side
- [x] After arriving, front-back (along path + depth) damped shake, NOT up-down
- [x] UI controls for all of it; jsx passes syntax check; expressions unit-tested
- [x] Bangla description updated; pushed to main

## Plan
- [x] Step 1: Implement v3 script (gap list from REFERENCE_VIDEO.md sec 4/5) — done in 49798a1
  - [x] 1.2a flash pattern white(2f)→red(2f)→white(1f)→red + streak blur in flash animator
  - [x] 1.2b settle shake: add rotation wobble (rotExpr) ; drift: add rotation drift on block null
  - [x] 1.2c new style #WORD# = per-letter fly-in, spaced, then tracking tightens
  - [x] 1.2d small white words type on per char with overlapping tracking that opens
  - [x] 1.2e white OUTLINE ghost echo layer (opacity = flash envelope, offset behind arrival)
  - [x] 1.2f red/white pixel-square glitch shape layer on red intro
  - [x] 1.2g white flash transition solid between scenes (option, default off)
  - [x] 1.2h option: place text under selected layer (roto subject in front)
  - [x] 1.2i UI rows/checkboxes for all of the above
- [x] Step 2: Verify (node --check, expression tests) — 25/25 pass
- [x] Step 3: Update Bangla description + README, final push

## Problems / Notes
- #1 Session #1 had NO reference video (user forgot to attach). Session #2: video now in repo at assets/reference/reference_video.mp4 with analysis REFERENCE_VIDEO.md. Re-check v2 work against it.

## Environment setup
Node (any recent) only for checks: `node scripts/test_expressions.js`

## External actions
- Session #2: user said in chat the previous agents lacked the main reference video; now attached and saved in assets/reference/. All future agents must read assets/reference/REFERENCE_VIDEO.md first.
- User's instruction file saved as AI_AGENT_INSTRUCTIONS.md (token redacted).

## Session History
- Session #5: user gave TASK 2 (v4: Thanos dust outro, direction chooser, creative FX). Plan written.
- Session #1: started NEW TASK; pushed v2 jsx (1e0583c), stopped by usage limit before tests.
- Session #2: resumed; user attached the reference video; analysed it frame by frame and saved video + REFERENCE_VIDEO.md + frame sheets.
- Session #3: resumed at 1.2; user re-sent the reference video (identical to assets/reference/reference_video.mp4); re-verified analysis, added REFERENCE_VIDEO.md section 5.
- Session #4: resumed at Step 2 (v3 jsx already pushed in 49798a1); node --check OK; wrote scripts/test_expressions.js (25 pass).

## How to use the result
See README.md. Install after-effects/KineticText_invideoStyle.jsx as a ScriptUI panel; Flash + Motion tabs control the new effects.
