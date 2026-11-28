# COMMANDS

### 1. Configure git + clone
Configured git credentials (token hidden); git clone https://github.com/nomanrafi/3d-glb-file-create.git project
Result: SUCCESS — repo had only assets/Bitcoin.jpg

### 2. Create folder structure + scripts (extracted from AI_AGENT_INSTRUCTIONS.md)
Result: SUCCESS

### 3. Download Blender 4.2.3 (download.blender.org → ERROR Cloudflare 403; mirror OK)
$ curl -L -o tools/blender.tar.xz https://mirrors.ocf.berkeley.edu/blender/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz && tar xf ...
Result: SUCCESS after `sudo dnf install libXxf86vm libglvnd-glx mesa-libGL ...` (missing libs)

### 4. pip3 install shapely
Result: SUCCESS

### 5. Session #2: build GLB
$ tools/blender/blender -b -P src/build_scene.py
Result: ERROR duplicate verts in hull_into → fixed (dedupe) → SUCCESS, 1.6 MB GLB

### 6. Session #4: patch + validate GLB
$ python3 src/patch_glb.py   # adds KHR_materials_volume/dispersion, removes doubleSided on volume mats, untextured copy for UV-less Specks_Dark
$ (cd /tmp/v && npm i gltf-validator) ; node validate -> output/bitcoin_glass.glb
Result: first run 2 errors (MESH_PRIMITIVE_TOO_FEW_TEXCOORDS on Specks_Dark) → fixed in patch_glb.py → 0 errors, 5 warnings (tangent-space/unused only)

### 7. Session #5: three.js viewer preview
$ npm i three@0.170.0 (in /tmp/tj); copy viewer/index.html with local three paths into /tmp/tj/site; python3 -m http.server 8765; node scripts/shot_viewer.js
Result: SUCCESS — output/preview/viewer_threejs.png (Chromium /usr/local/bin/chromium, swiftshader)

### 8. Session #5: tune glass in src/patch_glb.py + re-validate
$ python3 src/patch_glb.py && gltf-validator
Result: SUCCESS — 0 errors
