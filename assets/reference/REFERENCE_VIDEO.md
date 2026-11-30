# REFERENCE VIDEO — full analysis (READ THIS BEFORE TOUCHING THE AE SCRIPT)

File: `assets/reference/reference_video.mp4` (invideo "Agentic Extend" promo, 960x720, 24 fps, 26.7 s, with audio).
Frame sheets: `assets/reference/frames/` (overview_* = 4 fps, closeup_* = every frame at 24 fps).
The user supplied this video in chat in Session #2 (2026-11-30). Session #1 never saw it.
The script `after-effects/KineticText_invideoStyle.jsx` must reproduce THIS text animation style.

## 1. On-screen text, in order (≈ the voice-over; red = big red word, others white)
| time | text (RED words in CAPS here) |
|---|---|
| 0.0–1.6 | Have you EVER filmed SOMETHING but… |
| 1.6–3.0 | (white wipe/flash transition) BUT… needed to EXTEND it? (E-X-T-E-N-D letters fly in one by one, spaced, red) |
| 3.0–4.0 | this SHOT was perfect, (shot = huge red; was/perfect = huge white) |
| 4.0–5.5 | but just it ENDED too soon. (big white "but/just/it" rise from bottom with motion blur) |
| 5.5–7.0 | and I USED to RESHOOT. |
| 7.0–8.6 | Now I DO / DON'T (UI shot "Open editor", "Processing…") |
| 8.6–10 | it's called AGENTIC EXTEND by Invideo (logo sticker, white) |
| 10–11 | Take a LOOK at THIS |
| 11–14 | You SIMPLY just ask it to KEEP GOING, BEGIN-NING, END and even MIDDLE |
| 14–17 | up to 30 SECONDS and the CONSISTENCY is crazy. |
| 17–19.5 | You get the SAME FACE, VOICE and the same MOTION. |
| 19.5–21 | the DIALOGUE, the MUSIC, all of it, GENERATED. |
| 21–23.5 | when your FOOTAGE … your SCENE DOESN'T have to. |
| 23.5–26.7 | comment "EXTEND" and I'll send you the WORKFLOW |

## 2. Typography / layout
- Two tiers: (a) BIG emphasis words — ultra-heavy sans (Arial Black / Inter Black / Gilroy Heavy look), pure red ~#E00000–#FF0000, sometimes white heavy ("face," "voice," "music," "going," "Invideo"); (b) small connector words — white, regular/medium sans (SF/Inter Regular), ~1/3 size.
- Words are stacked in a tight, overlapping collage near the speaker (not centered subtitles). Lines overlap each other and the person; earlier words stay on screen while new ones are added, until the whole group is cleared on a cut.
- Big words are often set on a CURVED / ARCHED baseline (letters rotated along an arc — "ended", "simply", "ning", "going,", "doesn't", "music,") and sit in slight 3D perspective/tilt (rotated -10°..+15°).
- No boxes/backgrounds; very soft drop shadow only.

## 3. Animation details (THE IMPORTANT PART)
A. WHITE ELECTRIC FLASH on red-word intro (see closeup_consistency_15.9s, closeup_ended_4.3s, closeup_agentic-extend_8.6s)
- When a red word/char appears, its first 1–2 frames are WHITE (over-exposed, glowing, with motion blur/streak), then it turns red, then 1 more short white flicker (≈2–4 frames later), then stays red. Pattern ≈ white(2f) → red(2f) → white(1f) → red.
- Happens PER CHARACTER when chars reveal one by one ("Agentic Extend": each new letter "x","t","e","n" appears white first, then red).
- Accompanied by a white glow/bloom halo and horizontal-ish motion-blur streak; sometimes a white duplicate/ghost copy slightly offset.
- Intro of the very first line also shows small RED SQUARE PIXEL glitch blocks (2–8 px squares) scattered near the chars for a few frames ("H▪ve you", near "ever").
- "ever": one copy filled red + a white OUTLINE (stroke-only) echo of the letters, offset — outline ghost trail.

B. CURVED SWING-IN
- Big words do not slide straight: they come in from one side (left/right/bottom) along an ARC, rotating as they travel, with strong motion blur, and land on their (curved, tilted) final position in ~5–8 frames (fast ease-out).
- Single letters (E X T E N D) fly in individually from large scale/offset and land spaced, then the word tightens.
- Small white words pop/slide in quickly (2–4 frames), also motion-blurred; some rise from below the frame.

C. FRONT-BACK SETTLE SHAKE (NOT up-down)
- After landing, the word does a small damped oscillation IN DEPTH / along the direction it arrived from: scale (Z) pulses e.g. 100 → 108 → 97 → 102 → 100 % and position nudges back-and-forth along its travel direction (same tilt/angle as the arc), plus a tiny rotation wobble. ~3 oscillations over ~10–12 frames, then still. It must NOT bounce vertically.

D. CONTINUOUS DRIFT / CAMERA FEEL
- While on screen the whole text group keeps drifting slowly (slow push-in scale ~+5%/s, slight rotation drift, and horizontal scroll e.g. "Agentic Extend" line slides left as new chars arrive) — feels attached to the moving camera.

E. EXITS / TRANSITIONS
- Words are cleared on shot cuts (hard cut) or by a big white flash/light-wipe transition (1.4 s: a white blob/paper flash sweeps across the frame).
- Some words exit with fast motion blur out of frame.

## 4. Gap list vs script (status at Session #2 start, commit 1e0583c)
- Session #1 (without video) added: per-char white flash, curved swing-in, front-back shake, Flash/Motion UI tabs (`addFlash`, `addMotion`, `addArc`, `flashPattern` in the jsx). NOT yet verified (no scripts/test_expressions.js exists).
- Still to check/add against this video: double-flicker pattern (white→red→white→red), white glow + motion-blur streak during flash, red pixel-square glitch blocks on first line, white outline ghost echo, arched baseline per big word, continuous slow drift/push-in, white flash transition between blocks, per-letter fly-in mode (EXTEND).

## 5. Session #3 re-verification (watched closeups frame by frame again)
Confirmed sections 3A–3C are correct. Extra details seen:
- "ended" (4.3 s): letters sit on an ARCH (each letter rotated along the curve, middle letters higher). Entry frame = whole word white/over-exposed with red fringe + heavy motion blur, coming in rotated from the left/top; next frame red; next frame white again (double flicker); then red. After landing the arched word keeps a small ROTATION + POSITION wobble (tilts back and forth a few degrees, ~3 swings) — that is the "samne pichone" shake, not vertical.
- "consistency" (15.9 s): enters from below-right on a tilted baseline (~-12°); flash frames show a white smeared GHOST copy stretched downward/behind the red word (motion-blur trail), pattern white → red → white(ghost) → red. Then the word settles with a slow slide (~10 px) + tiny scale pulse.
- Small white connector words ("and the", "too soon") TYPE ON per character, starting with letters overlapping (tracking negative, "andhe") and then tracking opens to normal over ~6 frames. No flash on white words.
- Big white words ("face," "voice,") stack tightly, overlap each other (negative leading), and the speaker/mic sits IN FRONT of the text (depth layering — needs a roto/matte in AE; script can only offer "put text under a chosen layer").
- Earlier words stay on screen and the whole group drifts/scales slowly until the shot cut.
