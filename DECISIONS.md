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
