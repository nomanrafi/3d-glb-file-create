# PROGRESS

## ⚡ QUICK STATE  (read this first; update at EVERY checkpoint)
- Overall: DONE
- Current: Step 5/5 done — task complete
- Last action: Session #5 added viewer/index.html + output/preview/viewer_threejs.png, tuned glass (patch_glb.py: base [1,.95,.84], attenuationDistance 0.6), README done, validator 0 errors
- NEXT ACTION: none (optional: user feedback on look; ideas in Problems/Notes)
- Project runs?: YES (GLB valid; Cycles preview at output/preview/render_cycles.png)
- Last updated: 2026-11-28 17:35 (Asia/Dhaka) by Session #6

## Task (copied exactly from the user)
same to same ei image er motoi amake akta aitar 3d glb file create kore dao, glass er transparency jeno thake. ar bitcoin ta o jeno amon e dekha jay akdom ultra realistic. particle's gula o jeno thake.

(Reference image: assets/Bitcoin.jpg — gold ₿ symbol standing on a rounded amber/gold transparent glass cube, with floating particles: amber crystals, clear crystals, dark rock chunks, tiny gold specks.)

## Definition of Done
- [x] output/bitcoin_glass.glb exists and opens in standard glTF viewers
- [x] Glass cube uses transparency (KHR_materials_transmission + IOR + volume tint)
- [x] Gold ₿ looks realistic (polished gold PBR metal, bevelled edges)
- [x] Particles present (amber crystals, clear crystals, dark rocks, gold specks)
- [x] Preview render in output/preview/
- [x] README explains how to regenerate

## Plan
- [x] Step 0: Project setup and plan
- [x] Step 1: Tooling
  - [x] 1.1 Install portable Blender into tools/ (gitignored)
- [x] Step 2: Build scene script src/build_scene.py (Blender Python)
  - [x] 2.1 ₿ symbol (outline via src/make_outline.py → assets/bitcoin_outline.json)   ← IN PROGRESS
     geometry (curves → extrude + bevel), gold material
  - [x] 2.2 Rounded glass cube, transmission material
  - [x] 2.3 Particles (crystals, rocks, specks)
- [x] Step 3: Export GLB to output/, validate (gltf-validator 0 errors)
- [x] Step 4: Preview render (Cycles) to output/preview/render_cycles.png
- [x] Step 5: README, three.js viewer preview, final summary

## Done so far (details)
- Step 0: folders, scripts/checkpoint.sh, scripts/autopush.sh, logs.

## Problems / Notes
- #1 download.blender.org returns Cloudflare 403 page → used mirrors.ocf.berkeley.edu.
- #2 Blender needed libXxf86vm + libGL → dnf install (see Environment setup).

- #3 three.js preview: transmission on a plain white background looks flatter than Cycles (viewer limitation, not a GLB bug). Ideas for later: HDR env in viewer, contact shadow plane.

## How to use the result
- Open output/bitcoin_glass.glb in a transmission-capable viewer (see README.md), or `python3 -m http.server` → /viewer/.

## Environment setup (run these on a fresh computer)
cd project
sudo dnf install -y libXxf86vm libglvnd-glx mesa-libGL libXi libXrender libSM libXfixes libxkbcommon   # Blender runtime libs
pip3 install shapely   # used by src/make_outline.py
# Blender portable (not committed, tools/ is gitignored). download.blender.org is Cloudflare-blocked, use mirror:
mkdir -p tools && cd tools && curl -L -o blender.tar.xz https://mirrors.ocf.berkeley.edu/blender/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz && tar xf blender.tar.xz && mv blender-4.2.3-linux-x64 blender && cd ..
tools/blender/blender -b -P src/build_scene.py      # builds output/bitcoin_glass.glb
python3 src/patch_glb.py                            # REQUIRED after every build: glass volume tint etc.

## External actions (not in code)
- User gave the repo + token in Notion chat (token NOT stored in repo). Reference image already in assets/Bitcoin.jpg.

## Session History
- Session #1: started NEW TASK.
- Session #2: resumed at 2.1; fixed bug, GLB exported.
- Session #3: resumed at step 4; tuning gold/glass colors (glass rendered pink), weighted normals on symbol (diagonal shading streaks), bigger particles, white studio render.
- Session #4: resumed at step 4/5 (session #3 stopped by usage limit during final render). Patched + validated GLB, README.
- Session #5: resumed at step 5 (session #4 stopped during three.js viewer preview tuning). Doing three.js preview + README.
- Session #6: resumed (session #5 was stopped while sending the GLB to the user in chat). Verified repo is DONE; delivered output/bitcoin_glass.glb + preview in chat.
