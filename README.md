# 3D GLB: Gold Bitcoin on Glass Cube

A 3D recreation of `assets/Bitcoin.jpg`: a polished gold ₿ symbol standing on a rounded, transparent amber glass cube, with floating particles (amber crystals, clear crystals, dark rock chunks, gold specks).

## Result
- **`output/bitcoin_glass.glb`** (~1.6 MB) — the model. Khronos glTF Validator: 0 errors.
- Previews: `output/preview/render_cycles.png` (Blender Cycles, path-traced) and `output/preview/viewer_threejs.png` (three.js, real-time).

### Materials
| Part | Material |
|---|---|
| ₿ symbol | Gold PBR metal (metallic 1, roughness 0.11), bevelled edges |
| Cube | Glass: `KHR_materials_transmission` + `KHR_materials_ior` (1.5) + `KHR_materials_volume` (amber tint) |
| Crystals | Transmission + IOR + volume + `KHR_materials_dispersion` (amber / clear) |
| Rocks | Textured dark stone (albedo + normal maps) |
| Specks | Small gold metal pieces |

## Viewing
Glass transparency needs a viewer that supports `KHR_materials_transmission`: Blender 3.x/4.x, three.js, Babylon.js Sandbox (https://sandbox.babylonjs.com), `<model-viewer>`, or https://gltf-viewer.donmccurdy.com. Windows 3D Viewer and some older apps show the glass as opaque.

Built-in viewer:
```
python3 -m http.server 8000      # from the repo root
# open http://localhost:8000/viewer/
```

Tip: transmission in real-time viewers shows whatever is behind the object. On a plain white background the cube looks smoother/flatter than in the path-traced Cycles render; an HDR environment with contrast gives the best glass look.

## Regenerate from source
See `PROGRESS.md → Environment setup` for the full commands (portable Blender 4.2.3 + system libs).
```
pip3 install shapely
python3 src/make_outline.py                 # ₿ outline → assets/bitcoin_outline.json (already committed)
tools/blender/blender -b -P src/build_scene.py   # builds output/bitcoin_glass.glb
python3 src/patch_glb.py                    # REQUIRED: adds glass volume tint / dispersion extensions
```
Preview screenshot (headless): serve the viewer with local three.js and run `node scripts/shot_viewer.js` (see COMMANDS.md #7).

## Files
- `src/make_outline.py` — builds the ₿ outline polygon
- `src/build_scene.py` — Blender script: symbol, glass cube, particles, materials, GLB export
- `src/patch_glb.py` — post-processes the GLB with glTF extensions Blender doesn't write
- `viewer/index.html` — three.js viewer (orbit controls, studio lighting)
