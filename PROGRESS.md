# PROGRESS

## ⚡ QUICK STATE
- Overall: TASK 9 DONE (Session #25). AE script work (TASK 1-8) is DONE, untouched.
- Current: none. TASK 9 DONE (PRD md + 29-page PDF docs/resquemyweb/PRD_ResqueMyWeb_v3.pdf).
- Source: draft/Claude-ResqueMYweb-20261217-1731.pdf (53-page Claude chat export). Text dump: `pdftotext -layout draft/*.pdf /tmp/d.txt`.
  Pages ~1-15 = user's requirements chat; ~15-50 = LegalEase demo PRD (structure reference only); ~50-53 = ResqueMyWeb summaries.
  NOTE: the final ResqueMyWeb PRD artifact text is NOT inside the PDF (only its summary) -> rebuilt from the chat.
- NEXT ACTION: wait for user feedback on PRD v3 (open questions in Appendix B). Re-render PDF: `pip3 install markdown && python3 scripts/render_prd_pdf.py && chromium --headless --no-sandbox --no-pdf-header-footer --print-to-pdf=docs/resquemyweb/PRD_ResqueMyWeb_v3.pdf file:///tmp/prd.html`
- Last updated: 2026-12-18 (Asia/Dhaka) by Session #25

## TASK 9 (Session #23 started, stopped by usage policy before pushing; Session #24 redid it). User's exact words:
"draft folder pdf upload kora ace.. Oita balo kore Analysis koro and jodi aro improve kora seita dekho.. Task Shuru koro..
But remember Main idea change korba na..."
Main idea to KEEP: ResqueMyWeb = software/web agency site: Services (software, digital marketing, SEO), Portfolio, Team,
Demo Projects for sale (Add to Cart, Stripe + SSLCommerz later), custom software orders, renew old software, bug/error fix,
RAG chatbot. User stack is FIXED ("kichu change kora lagbe na").
- [x] T9.1 Analysis -> docs/resquemyweb/ANALYSIS.md
- [x] T9.2 Improved PRD v3 -> docs/resquemyweb/PRD_ResqueMyWeb_v3.md
- [x] T9.3 PDF render of PRD (docs/resquemyweb/PRD_ResqueMyWeb_v3.pdf)
- [x] T9.4 notes (PROGRESS, DECISIONS)

## TASK 8 (Session #21, user's exact words; Session #22 got the SAME message again + Session #21 screenshot "Stopped by usage policy" while checking test helper)
"Ager agent kototuku kaj korechilo tar akta screenshot diyesi. Baki rakho keno? Complete koro"
(screenshot = Session #20 summary; its open items: (a) CC dust size only guessed, needs AE check; (b) arrows inside the
number box + mouse wheel "not possible in ScriptUI"). User wants NOTHING left open.
- [x] T8.1 Number box: ONE bordered box (custom-drawn group) = borderless edittext + up/down arrows drawn INSIDE it;
       click arrows, drag up/down on arrows or drag the label left/right = scrub (mouse alternative to wheel),
       Up/Down keys (+Shift x10), mousewheel listener kept.
- [x] T8.2 CC dust size: no code edit needed any more -> "CC dust size %" panel control + a "KT Dust Size %" slider on
       the CC solid driving Birth/Death Size by expression (adjust live in Effect Controls after building).
- [x] T8.3 tests + docs v6.4, DONE (Session #22).

## TASK 7 (Session #20, user's exact words)
"Ager agent kototuku kaj korechilo tar akta screenshot diyesi. Complete koro" (screenshot = Session #19 final summary,
open items: CC Particle World Particle Type guess; arrows inside number box / mouse wheel = ScriptUI limits).
- [x] T7.1 Verified CC Particle World Particle Type menu order (CycoreFX HD manual + good-elephant.co.jp list):
       1 Line, 2 Star, 3 Shaded Sphere, 4 Faded Sphere, 5 Darken & Faded Sphere, 6 Bubble, 7 Motion Polygon, 8 Motion Square.
       v6.2 used 8 (squares) -> fixed to 4. v6.3.
- [x] T7.2 tests PASS, docs + notes. Not fixable: arrows inside edittext, mouse wheel (ScriptUI limits).

## TASK 6)
- Current: T5.2 done (per-word Random curves wired + tested). Exact TASK 5 wording was NOT saved by session #16.
- Last action: Session #17 wired curveMultiHead into addCurveMotion (after-effects/KineticText_invideoStyle.jsx,
  "v6.1: Random curve + several words in ONE layer"), fixed T=[[..]] double-bracket bug (arrStr already adds []),
  added scripts/test_multicurve.js (15 pass).
- NEXT ACTION: get the exact TASK 5 text from the user, paste it under "## TASK 5", check nothing else is missing,
  then T5.3 docs (README + Bangla description v6.1).
- Checks: `cp after-effects/KineticText_invideoStyle.jsx /tmp/k.js && node --check /tmp/k.js`, `node scripts/test_expressions.js`,
  `node scripts/smoke_curves.js`, `node scripts/test_ui_mock.js`, `node scripts/test_multicurve.js`
- Last updated: 2026-12-01 15:20 (Asia/Dhaka) by Session #17

## TASK 6 (Session #18, user's exact words)
"Fix koro koto ta kora jay ar age task save koro jeno porer agent bujte pare"
Meaning: fix as many of the TASK 5 audit GAPS (listed under TASK 5 below) as possible; save task first.
Plan:
- [x] T6.1 Dust: optional CC Particle World engine (dropdown Shape grains / CC Particle World if installed, fallback grains)
- [x] T6.2 Random script box: option to KEEP the original line breaks (each line stays a line, words get random marks)
- [x] T6.3 Visual curve gallery: grid of small custom-drawn buttons (one per shape + Random) that select the shape
- [x] T6.4 tests + docs v6.2. Not fixable (ScriptUI limits): arrows inside edittext, mouse wheel events.

## TASK 5 (Session #16)
Session #18 (2026-12-01): user re-pasted the TASK 5 text = IDENTICAL to the TASK 4 text below, plus the question
"ei sobgula task ki properly complete hoyeche?" (audit request). Session #18 audit (code read + all tests pass, NOT run in AE):
- DONE: curve library 17 shapes + selected-shape preview, Random per word (v6.1), [Cn]/[CR] tags, Whole word / Each character,
  per-char along-curve shake (no up/down), dust size min/max + intensity, panel-only undo, colour swatch + $.colorPicker,
  tag helper rows insert at cursor, random script box.
- GAPS: spinner arrows sit NEXT to the field (ScriptUI cannot put buttons inside edittext); mousewheel listener exists but AE
  usually does not fire it; dropdown items have no thumbnails (only selected shape drawn); CC Particle World path not
  implemented (shape-layer grains only); randomizeScript puts 1 word per line, 2-3 words per scene (original line breaks lost).
(Older inferred note:)
Inferred from commit 9292924 + the user's screenshot of session #16 steps ("Inspecting random curve code",
"Adding per-word multi-curve expression", "Wiring per-word curves into motion builder"):
when Curve shape = Random (or a [CR] tag) and ONE text layer holds several words, every word must get a
DIFFERENT curve shape (before: one shape per layer). TODO(agent): replace with the user's exact words.
- [x] T5.1 curveMultiHead()/wordMaps() expression core (session #16)
- [x] T5.2 wire into addCurveMotion (both Whole-word and Each-character targets, word shake via o.wsh) + test
- [x] T5.3 docs v6.1 (README section 'New in v6.1 / v6.2', Session #19)

## TASK 4 (Session #10, copied exactly from the user's chat message)
Script a jei curve/line er feature ta ache ei script a, aita only round curve/line, word text gula round akta curve/line hoye ashe but aitar sathe ami chaitesi je curve er direction/shape ami choose korte parbo, jemon image ta dekho, ami choose korte parbo je text gula kon curve/line hoye asbe, jodi multiple text hoy taholeo curve/line shape ami choose korte parbo, karon onek gula curve shape er option thakbe visual soho, random curve shape er o option thakbe, random select korle jotogula text/word thakbe sobgulate different curve shape/direction apply hobe. Abar 2 ta feature o rakhba, puro word curve/line hoye asbe naki word er proti ta character oi selected curve/line a asbe. Abar character hole protita character oi same curve line a pichone samne giye shake korbe, upor niche bounce na, aitar o option rakhbe karon present jeta ache oita te puro word tai round curve line a samne pichone jay, character gula jay na.
outro te thanos dust feature ta ash er moto choto choto particale's a convert hoy na, particle's er size koto boro ba choto hobe aitar o akta feature add korba ar intensity barano komanor feature o add korba, ar undo button sudu matro ei script panel er jonno e kaj korbe, karon ami jokhon create animation dei erpor jokhon undo button a click kori tokhon created animation layer tai comp theke undo hoye jay, so ami chai sudu script panel er setting gula jeno undo kora jya. jekoyto color add korar feature ache oi sobgula jeno color box theke color choose kora jay oita add korba, so akta color box add korba karon code paste kora time consumingj. ar manually number type kora o akta time consuming, so proti ta feature er number box er pashe up down er akta icon rakhbe, aita number box er bhitorei hobe, ar mouse diye scroll koreo jeno number increase or decrease korte pari.
ar akta feature add korba aita text box a hobe aita holo je main text box er niche text type er koyekta option thakbe first option *red* box a ami samne pichone sign mark add kora charai amar text add korbo dhoro "Sample" akta text add korlam, erpor pashe add to box akta button thakbe, aita hobe main text box er niche, to add to box click korar sathe sathe amar text ta uporer main box a *Sample* sign mark jukto hoye add hoye jabe, eirokom baki gular khetreo kora jabe, ete kore amar manually samne pichone sign mark add kora lagtese na, abar main text a jeikhane ami mouse diye jei position a click kore ami option gula theke text add korbo main text box er thik oi position ei text ta add hoye jabe.  abar sobar niche arekta option box add korbe aita holo random: dhoro amar kache puro video er script ache, to ami oi box a amar vdo'r puro script ta add korlam ar randomly text type gula proti ta individual word text er samne pichone sign mark  apply hoye  main text box a add hoye jabe puro script tai.
(User also attached a sketch of 16 curve shapes with arrow directions: saved as assets/reference/curve_shapes_user_sketch.png)

### TASK 4 meaning (English, detailed)
1. CURVE SHAPE LIBRARY (Motion tab): today the swing-in only follows ONE round arc (pivot+radius rotation).
   Add many path shapes like the sketch: arc/hill, S-curve rising, S-curve falling, wave, valley/dip, quarter-circle
   down-right, quarter-circle up-left, diagonal rise with ease, diagonal fall with ease, hook, etc. Each shape is a
   normalised bezier/polyline (u = 0..1 -> x,y offsets) mirrored by the chosen entry direction.
   - Dropdown "Curve shape" with a VISUAL preview (ScriptUI onDraw thumbnail of the selected shape + arrow).
   - Option "Round arc (classic v5)" keeps the old behaviour (default, so old projects look the same).
   - "Random (different per word)" -> every text block/word gets a different shape (no repeats until all used).
   - Per-line override tag so multiple texts can each get a chosen shape, e.g. `[C3]` at the start of a line
     (tag list shown in the panel next to the preview).
2. CURVE TARGET option: "Whole word follows the curve" (current) OR "Each character follows the curve"
   (per-character staggered travel along the same path via Text Animator Position + Expressible selector per char).
3. CHARACTER SHAKE option: in per-character mode, after arriving, each character shakes back/forth ALONG THE SAME
   CURVE (tangent direction), smooth decaying sine, NO up/down bounce. Option: shake target = Whole word / Each character.
4. THANOS DUST real particles: the outro must visibly turn into many tiny ash particles (not just fade).
   Add "Particle size" (min/max px) and "Intensity" (particle count multiplier + erosion strength) controls.
   Implement with CC Particle World (if present) emitting from the text layer bounds, fallback = shape-layer grains
   (denser, smaller), + stronger per-letter erosion.
5. UNDO BUTTON = PANEL ONLY: the panel Undo/Redo must ONLY undo panel setting changes. It must NEVER call AE
   Edit>Undo and must NOT remove the created animation layers. Remove {t:"ae"} history entries + the AE forward.
6. COLOUR PICKERS: every colour field (hex) gets a swatch button that opens $.colorPicker(); the swatch shows the
   current colour; hex text stays editable.
7. NUMBER FIELDS: each number box gets small up/down arrow buttons (inside the same compact group, right edge),
   Up/Down arrow keys (+Shift = x10) and mouse-wheel (ScriptUI "mousewheel" event if the host fires it) to
   increase/decrease. Step size per field (int vs decimal).
8. TAG HELPER under the main text box: one row per text type (*red*, !BIG white!, _outline_, #FLY letters#,
   plain): input + "Add to box" button -> inserts the text WITH its marks at the current cursor position of the
   main text box (ScriptUI edittext.textselection), or at the end if no cursor is known.
9. RANDOM SCRIPT BOX (bottom): paste the whole video script, press "Randomize to main box" -> every individual word
   gets a random text type (marks around each word) and the result is inserted in the main text box.

### TASK 4 plan (micro-tasks)
- [x] T4.0 Write this plan + save sketch; push
- [x] T4.1 Archive v5.1 -> archive/KineticText_invideoStyle_v5.jsx; read motion code (addMotion/pathCore/addArc)
- [x] T4.2 Curve shape library: CURVES table (name + 4 bezier points) + curvePathExpr builders (position + rotation
       along tangent) for whole-word mode; random-unique picker; [Cn] line tag
- [x] T4.3 Per-character curve travel (Text animator position + per-char expressible selectors) + per-char
       along-curve shake option
- [x] T4.4 Thanos dust particles: size min/max + intensity; CC Particle World + denser fallback grains
- [x] T4.5 Panel undo only for panel settings (no AE undo)
- [x] T4.6 Colour swatch + $.colorPicker for every colour field
- [x] T4.7 Number spinner (up/down buttons, arrow keys, mousewheel)
- [x] T4.8 Tag helper rows + insert at cursor; random-script box
- [x] T4.9 Curve preview drawing (onDraw) in Motion tab
- [x] T4.10 node --check, tests (expressions + UI mock), bump to v6
- [x] T4.11 Bangla docs + README v6; PROGRESS DONE

## TASK 3 (Session #7, copied exactly from the user's chat message)
accha ami chacchi je aro koyekta feature add korte ei script a, jemon text ta jei line a start a asbe oi line ei aktu back kore abar oi line ei aktu samne jabe abar oi line ei back kore abar samne jabe, but present a jeta ache oita position er left right a samne pichone giye halka aktu bounce kore ba, ami chai jei line a character gula asbe jei bhabe curve hoye asbe oibhabe curve hoyei samne pichone giye smooth shake korbe kono bounce na, ei akta new feature add korbe. Ar puro script ta abar jeno default a jei settings thake oi default setting a back korar akta option rakhbe reset to default settings. Erpor arekta feature kaj kore na ei script a, jemon kono setting korlam but window er ctrl+z press korle undo hoy na, so aita fix korbe. Ar thanos er ash effect er surute character gula elomela thake, mone hoy edik odike floating kortese, but ami aita chai na, ar thanos er outro ash effect ta valo kore bujha jay na, mone hoy just opacity ta komlo airokom, so aita fix korbe. Ar text er shadow barano komanor akta option rakhbe, shadow color o jeno change kora jay aitao. Ar fx er jei koyta effects ache oigula besi akta bujha jay na, so aro better kore upgrade korba.

### TASK 3 meaning (English)
1. PATH-FOLLOW SHAKE (new mode): after arrival, the text moves back and forth ALONG THE SAME
   CURVED PATH it arrived on (back a bit along the curve -> forward -> back -> forward), a SMOOTH
   sine-like decaying oscillation, NO bounce / overshoot-spring look. The current v4 shake
   (left/right recoil + depth punch, feels bouncy) stays as the other option.
2. RESET TO DEFAULT SETTINGS button: restores every UI control to the built-in defaults
   (and clears the saved settings).
3. CTRL+Z UNDO BUG: changing settings in the panel / running the script cannot be undone with
   Ctrl+Z. Fix: wrap AE changes in app.beginUndoGroup/endUndoGroup correctly (one group per
   action, always closed in finally) and make sure panel focus does not swallow Ctrl+Z
   (add an "Undo last build" button as a fallback if ScriptUI keeps focus).
4. THANOS ASH fixes: (a) at the START of the dust outro letters look scattered / floating
   randomly -> remove the random wiggle before the snap; letters must stay perfectly still in
   place until their own disintegration moment. (b) the outro looks like only an opacity fade
   -> make it clearly read as ash: letters darken to charcoal/ash colour, break into many grains
   (particle layer / fractal noise dissolve), grains drift with wind + rise, letter erodes edge-in.
5. TEXT SHADOW controls: drop-shadow on/off, opacity, distance, softness (size), angle,
   and SHADOW COLOR picker.
6. FX upgrade: current FX (RGB split, scramble, shine, neon, glitch-out) are too subtle ->
   make them stronger/more visible with an intensity control each.

### TASK 3 plan (micro-tasks)
- [x] T3.1 Read v4 jsx: settings S/defaults, save/load settings, UI tabs, buildBlock, shake expr,
       dust outro, FX, undo groups. Archive v4 copy to archive/KineticText_invideoStyle_v4.jsx
- [x] T3.2 Undo fix (beginUndoGroup/endUndoGroup in try/finally around every AE-modifying action)
- [x] T3.3 Reset-to-default button (DEFAULTS object copy, re-apply to UI, clear app.settings)
- [x] T3.4 Path-follow smooth shake mode (Motion tab dropdown: Recoil (v4) / Along curve (smooth))
- [x] T3.5 Thanos ash rewrite (no pre-snap float; charcoal colour, grain dissolve, wind drift)
- [x] T3.6 Text shadow controls (Drop Shadow effect, colour picker)
- [x] T3.7 FX upgrade (stronger defaults + intensity sliders)
- [x] T3.8 node --check + tests for new expressions; bump label to v5
- [x] T3.9 Bangla description + README v5; PROGRESS DONE; final push

### TASK 3 audit (Session #9, user asked "check if these tasks are properly complete")
- T3.1 path-follow smooth shake: OK. Shake tab dropdown, pathCore()/posPathExpr(): angle oscillation on the same
  pivot+radius as the swing-in, sine envelope (starts and ends at zero speed), no depth punch -> no bounce.
- T3.2 reset to defaults: OK. Button "Reset to defaults" restores every REG control (text kept), undoable.
- T3.3 Ctrl+Z: OK. Panel history + keydown Ctrl/Cmd+Z / Ctrl+Y / Ctrl+Shift+Z; CREATE = one AE undo group in
  try/finally; empty history forwards to AE Edit>Undo (cmd 16); comp viewer refocused after CREATE.
- T3.4 Thanos ash: v5 removed the wiggly ADD selector. RESIDUAL BUG found + FIXED in v5.1 (layer-wide
  Turbulent Displace/Scatter now start at t0+spread). Ash = charcoal tint + Roughen Edges erosion + grain + flakes.
- T3.5 shadow: OK. Look tab: on/off, colour hex, opacity, distance, softness, angle (ADBE Drop Shadow).
- T3.6 FX upgrade: OK. Intensity fields for scramble/RGB/shine/neon; shine adds glow, neon adds bloom.
- Caveat: cannot render in After Effects here; only syntax + simulated expression/UI tests.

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
- [x] A.1 Read current v3 jsx structure (settings S, UI tabs, per-block builder, expressions)
- [x] A.2 Entry direction dropdown (Auto-alternate / Left / Right / Top / Bottom / Random):
      curve path, arrival shake axis, per-letter fly-in, ghost echo offset all use the direction vector
- [x] A.3 Thanos-snap dust outro: per-char text animator (wiggly position drift toward wind dir,
      blur up, opacity down, staggered random order, colour to ash grey) + CC Particle World / Shape
      "ash particles" layer emitting from block bounds at out-point; options: wind direction, duration, strength
- [x] A.4 Extra creative FX (each a checkbox, default OFF unless safe):
      a) RGB split / chromatic aberration glitch on arrival (Channel shift via 3 layers or "Shift Channels"-free expr)
      b) Scramble / decode text ("hacker" random characters resolving to the real word) via Source Text expr
      c) Light sweep / shine pass across words after settle (CC Light Sweep)
      d) Neon glow pulse (Glow effect with wiggled intensity)
      e) Exit style chooser: None / Thanos dust / Glitch-out / Fly-out in direction
- [x] A.5 New "FX" tab in the ScriptUI panel for all new options (keep panel scrollable via tabs)
- [x] A.6 Bump version label to v4; archive v3 copy to archive/KineticText_invideoStyle_v3.jsx
- [x] B.1 node --check + extend scripts/test_expressions.js for new expressions
- [x] C.1 Update Bangla description (after-effects/KineticText_invideoStyle_description_bn.txt) + README
- [x] C.2 Final push, PROGRESS = DONE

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

### TASK 2 where the code lives (after-effects/KineticText_invideoStyle.jsx)
- Direction: pickDir() / per-line tag parse (~line 246, ~633); exit + dust: ~line 687-805; FX: ~line 806; UI tabs Motion/Outro/FX: ~line 1160-1230.
- Commits: eb1f030 (builders), 0efbeac (AE wiring), 184298e (UI), 6b84595 (tests), Session #6 docs commit.

### Backlog (ideas for a possible TASK 3, NOT requested yet)
- Lens flare / light leak burst on scene change; 3D extrude (AE 3D layers + camera orbit); audio-reactive scale (Convert Audio to Keyframes); kinetic word-split mask reveal; per-word colour gradient presets; preset save/load buttons.

## Problems / Notes
- #2 Session #5 was stopped by a usage policy while writing docs (code + tests were already pushed). Session #6 finished docs only.
- #1 Session #1 had NO reference video (user forgot to attach). Session #2: video now in repo at assets/reference/reference_video.mp4 with analysis REFERENCE_VIDEO.md. Re-check v2 work against it.

## Environment setup
Node (any recent) only for checks: `node scripts/test_expressions.js`

## External actions
- Session #2: user said in chat the previous agents lacked the main reference video; now attached and saved in assets/reference/. All future agents must read assets/reference/REFERENCE_VIDEO.md first.
- User's instruction file saved as AI_AGENT_INSTRUCTIONS.md (token redacted).

## Session History
- Session #25: resumed T9.3 (S#24 stopped by usage policy while rendering PDF); rendered PDF (29 pages A4), notes. TASK 9 DONE.
- Session #24: TASK 9 (ResqueMyWeb PRD analysis + improved PRD). Session #23 had pushed nothing.
- Session #19: resumed at T6.1 (Session #18 stopped by usage policy while 'Bumping version and running all tests'; its T6 code fixes were NEVER pushed - redo T6.1-T6.4).
- Session #15: resumed; found v6 UI patch already applied+pushed (742cf99); all checks pass (syntax, 62 expr tests, curve smoke, UI mock incl. v6); docs v6; TASK 4 DONE.
- Session #14: resumed (S#13 stopped by usage policy after wiring the curve engine, before UI).
- Session #13: archived duplicate bezier draft; wired curve engine into addMotion (b1f7c5e).
- Session #12: resumed at T4.2 (S#11 curve code never pushed). Design notes for T4.2-T4.9 in DECISIONS.md (v6 design).
- Session #11: resumed at T4.1 (Session #10 stopped by usage policy after writing the plan). Archived v5.1.
- Session #9: audit of TASK 3 (all items present); fixed pre-snap wobble from layer-wide erosion (v5.1).
- Session #8: resumed at UI step (Session #7 stopped by usage policy during mock UI test; UI code was already pushed by auto-checkpoint d0f73ff). Wrote + passed scripts/test_ui_mock.js.
- Session #7: user gave TASK 3 (v5: path-follow smooth shake, reset defaults, Ctrl+Z undo fix, Thanos ash fix, shadow controls, FX upgrade).
- Session #6: resumed at C.1; verified v4 (syntax OK, 47 tests pass); wrote Bangla v4 docs (Motion direction, Outro, FX tabs) + README; TASK 2 DONE.
- Session #5: user gave TASK 2 (v4: Thanos dust outro, direction chooser, creative FX). Plan written.
- Session #1: started NEW TASK; pushed v2 jsx (1e0583c), stopped by usage limit before tests.
- Session #2: resumed; user attached the reference video; analysed it frame by frame and saved video + REFERENCE_VIDEO.md + frame sheets.
- Session #3: resumed at 1.2; user re-sent the reference video (identical to assets/reference/reference_video.mp4); re-verified analysis, added REFERENCE_VIDEO.md section 5.
- Session #4: resumed at Step 2 (v3 jsx already pushed in 49798a1); node --check OK; wrote scripts/test_expressions.js (25 pass).

## How to use the result
See README.md. Install after-effects/KineticText_invideoStyle.jsx as a ScriptUI panel; Flash + Motion tabs control the new effects.
- Session #17: resumed at T5.2 (task text missing); wired per-word Random curves, fixed per-char T array bug, test_multicurve.js.
- Session #20: resumed (TASK 7). Fixed CC Particle World Particle Type 8 -> 4 (Faded Sphere), v6.3. DONE.
- Session #21: resumed (TASK 8): arrows inside number box, scrub, CC dust size control. Stopped by usage policy; its autopush pushed numBox() as 88a4844.
- Session #22: resumed T8.1; kept S#21 numBox(), added T8.2 (CC dust size % + live slider), fixed test helper lbl() for boxed fields, new v6.4 tests, docs. TASK 8 DONE.
