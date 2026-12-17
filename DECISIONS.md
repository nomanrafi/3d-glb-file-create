# DECISIONS
### 1. Keep file name
Decision: v2 replaces after-effects/KineticText_invideoStyle.jsx in place (old copy in archive/).
Why: users already installed the panel under that name.
### 2. "samne pichone" shake
Decision: interpreted as a damped oscillation along the arrival direction (horizontal recoil) plus a depth/scale punch (toward/away from camera). No vertical shake.
Why: user explicitly said "upor niche na" (not up-down); both axes are adjustable / can be zeroed in the Motion tab.
### 3. Reference video missing
Decision: built from the written description since no video was attached.

### Reference video stored in repo (Session #2)
Decision: commit assets/reference/reference_video.mp4 (3.5 MB) + frame sheets + REFERENCE_VIDEO.md.
Why: user said earlier agents failed because they never saw the video; the repo is the only memory.

### v5.1 layer-wide erosion timing (Session #9)
Decision: Turbulent Displace + Scatter (whole-layer effects) stay 0 until t0+spread (last letter starts its snap).
Why: user wants letters perfectly still before they turn to ash; layer effects cannot be staggered per letter.
Roughen Edges border still ramps from t0 (edges fray slightly first, like the film); per-letter drift/swirl unchanged.

### v6 design (Session #12, TASK 4)
- Curve library: each shape = function u->(x,y) in a "comes from LEFT" frame (start x=-1, end (0,0), y down = +).
  JS samples it (arc-length resampled, 17 pts), mirrors/rotates by entry side (Comes from) and the Curve flip,
  scales by travel % of comp width, and bakes PIXEL offsets into the expression (Catmull-Rom between points).
  Shape 0 "Round arc (classic v5)" keeps the old pivot/radius code -> old projects look identical.
- Along-curve shake for library shapes = moving the curve parameter back/forward (arc length px); past the
  end the path is extended along the end tangent. Smooth (sine*envelope) or recoil (damped spring) as before.
- Per-character mode: 3 text animators (Position X, Position Y, Rotation) with Expressible selectors whose
  amount = offset / M * 100 (M = max offset, property value = M) because selector amounts are limited to +-100 %.
- Inline marks: the parser now splits a line like "I am *Sample* now" into separate layers (segments), so the
  tag helper can insert "*Sample*" ANYWHERE at the cursor (ScriptUI has no caret index; uses et.textselection).
- Random script box: strips mark chars from words, random type per word, 2-3 words per scene (one word per
  line), new scene at sentence end.
- Panel Undo/Redo: ONLY panel settings; never calls AE Edit>Undo (user: undo removed the created layers).
- Number spinners: ScriptUI cannot draw inside an edittext, so tiny up/down buttons sit flush against the right
  edge of the field; Up/Down arrow keys (+Shift x10) and a "mousewheel" listener (if the host fires it).

### v6.1 per-word Random curves (Session #17)
Decision: Random curve on a multi-word layer always uses per-character text animators (Expressible selectors);
in "Whole word" target all characters of a word share the word start time, so each word moves as a unit on its own shape.
Why: one layer has one transform; different paths per word are only possible per character.
Bug fixed: "var T=[" + arrStr(..) + "]" produced [[...]] (arrStr already wraps in []), breaking per-char mode when Curve stagger = 0.

### v6.2 TASK 6 gap fixes (Session #19)
- CC Particle World: comp-size solid parented to the text layer (same trick as the grain shape layer), producer at the
  text centre, radius = text half-size / comp width, Birth Rate HOLD-keyed on only during crumble, wind = Gravity Vector.
  Missing effect -> solid removed, grains used. Default engine stays "Shape grains" so old projects look the same.
- Keep line breaks: opt-in checkbox (default off = old 2-3 words per scene behaviour).
- Curve gallery: custom-drawn ScriptUI groups with mousedown -> dCv.selection (dropdown items cannot hold images).
- Not fixable: buttons inside edittext; mousewheel events (host-dependent).

### v6.3 CC Particle World particle type (Session #20)
Decision: Particle Type = 4 (Faded Sphere).
Why: AE popup values are 1-based; CycoreFX manual order is Line, Star, Shaded Sphere, Faded Sphere, ... index 8 is
Motion Square (hard squares, not ash). Faded Sphere gives soft round grains.
Revisit if: a CycoreFX update reorders the menu (check in AE: Effect Controls > CC Particle World > Particle > Particle Type).

### v6.4 number box + CC dust size (Session #22)
Decision: keep Session #21's numBox()/spin(e,def,lbl) (already pushed by autopush) instead of Session #22's rewrite.
Why: same design (bordered group + borderless edittext + drawn arrows inside), and it keeps the spin(e, def) signature used
by the Options/Flash tab fields. CC dust size: a "KT Dust Size %" Slider on the CC solid drives Birth/Death Size by expression,
so the user can tune the grain size live in AE without editing code (panel default from "CC dust size %").
Revisit if: AE does not deliver mouse events to drawn groups (then fall back to tiny buttons inside the box).

## TASK 9 PDF render (Session #25)
- PRD PDF built from the Markdown with python-markdown (tables, fenced_code) + headless Chromium print-to-PDF, A4, Noto Sans. Markdown stays the source of truth; PDF is a generated copy (scripts/render_prd_pdf.py).
- PRD v3 consistency fixes (Session #25): unpaid order expiry 60 min everywhere, Renewal EXPIRED (no OVERDUE status), order number RMW-ORD-..., env DIRECT_URL, section 7 Prisma file list = 4.12 list.
