# DECISIONS

### 1. Tool for building the 3D model
Decision: Blender 4.2 LTS (portable, headless) with a Python script (src/build_scene.py).
Why: real bevels, curve extrusion, subdivision, and a native glTF exporter that writes KHR_materials_transmission / ior / volume (glass transparency) and full PBR metal.
Alternatives: trimesh/pygltflib by hand (much more work, worse bevels).
