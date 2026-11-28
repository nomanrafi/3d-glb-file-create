# PROGRESS

## ⚡ QUICK STATE  (read this first; update at EVERY checkpoint)
- Overall: IN PROGRESS
- Current: Step 4/5 → preview render + patch_glb.py (volume tint)
- Last action: Fixed hull_into duplicate-vert bug (src/build_scene.py); GLB exported OK (output/bitcoin_glass.glb, 8807 faces)
- NEXT ACTION: render preview (blender -b -P src/build_scene.py -- --render), write src/patch_glb.py for KHR_materials_volume amber tint
- Project runs?: N/A yet
- Last updated: 2026-11-28 16:45 (Asia/Dhaka) by Session #1

## Task (copied exactly from the user)
same to same ei image er motoi amake akta aitar 3d glb file create kore dao, glass er transparency jeno thake. ar bitcoin ta o jeno amon e dekha jay akdom ultra realistic. particle's gula o jeno thake.

(Reference image: assets/Bitcoin.jpg — gold ₿ symbol standing on a rounded amber/gold transparent glass cube, with floating particles: amber crystals, clear crystals, dark rock chunks, tiny gold specks.)

## Definition of Done
- [ ] output/bitcoin_glass.glb exists and opens in standard glTF viewers
- [ ] Glass cube uses transparency (KHR_materials_transmission + IOR + volume tint)
- [ ] Gold ₿ looks realistic (polished gold PBR metal, bevelled edges)
- [ ] Particles present (amber crystals, clear crystals, dark rocks, gold specks)
- [ ] Preview render in output/preview/
- [ ] README explains how to regenerate

## Plan
- [x] Step 0: Project setup and plan
- [x] Step 1: Tooling
  - [x] 1.1 Install portable Blender into tools/ (gitignored)
- [x] Step 2: Build scene script src/build_scene.py (Blender Python)
  - [x] 2.1 ₿ symbol (outline via src/make_outline.py → assets/bitcoin_outline.json)   ← IN PROGRESS
     geometry (curves → extrude + bevel), gold material
  - [x] 2.2 Rounded glass cube, transmission material
  - [x] 2.3 Particles (crystals, rocks, specks)
- [ ] Step 3: Export GLB to output/, validate
- [ ] Step 4: Preview render (Cycles/EEVEE) to output/preview/
- [ ] Step 5: README, final summary

## Done so far (details)
- Step 0: folders, scripts/checkpoint.sh, scripts/autopush.sh, logs.

## Problems / Notes
- #1 download.blender.org returns Cloudflare 403 page → used mirrors.ocf.berkeley.edu.
- #2 Blender needed libXxf86vm + libGL → dnf install (see Environment setup).

## Environment setup (run these on a fresh computer)
cd project
sudo dnf install -y libXxf86vm libglvnd-glx mesa-libGL libXi libXrender libSM libXfixes libxkbcommon   # Blender runtime libs
pip3 install shapely   # used by src/make_outline.py
# Blender portable (not committed, tools/ is gitignored). download.blender.org is Cloudflare-blocked, use mirror:
mkdir -p tools && cd tools && curl -L -o blender.tar.xz https://mirrors.ocf.berkeley.edu/blender/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz && tar xf blender.tar.xz && mv blender-4.2.3-linux-x64 blender && cd ..
tools/blender/blender -b -P src/build_scene.py      # builds output/bitcoin_glass.glb

## External actions (not in code)
- User gave the repo + token in Notion chat (token NOT stored in repo). Reference image already in assets/Bitcoin.jpg.

## Session History
- Session #1: started NEW TASK.
- Session #2: resumed at 2.1; fixed bug, GLB exported.
- Session #3: resumed at step 4; tuning gold/glass colors (glass rendered pink), weighted normals on symbol (diagonal shading streaks), bigger particles, white studio render.
