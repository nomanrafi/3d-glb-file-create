"""Post-process output/bitcoin_glass.glb: add glass extensions Blender doesn't write.

- Glass_Amber: KHR_materials_volume (amber attenuation tint, thickness) + ior
- Crystal_*: KHR_materials_volume + KHR_materials_dispersion (sparkle in supporting viewers)
- Gold: KHR_materials_specular untouched; ensure metallic=1.
Run:  python3 src/patch_glb.py
"""
import json, struct, os, sys
P = os.path.join(os.path.dirname(__file__), "..", "output", "bitcoin_glass.glb")
data = open(P, "rb").read()
magic, ver, length = struct.unpack_from("<III", data, 0)
clen, ctype = struct.unpack_from("<II", data, 12)
gj = json.loads(data[20:20 + clen])
rest = data[20 + clen:]

def ext(m, name, val):
    if name == "KHR_materials_volume": m.pop("doubleSided", None)  # spec: volume must not be double-sided
    m.setdefault("extensions", {})[name] = val
    used = gj.setdefault("extensionsUsed", [])
    if name not in used: used.append(name)

for m in gj.get("materials", []):
    n = m.get("name", "")
    pbr = m.setdefault("pbrMetallicRoughness", {})
    if n.startswith("Glass_Amber"):
        ext(m, "KHR_materials_transmission", {"transmissionFactor": 1.0})
        ext(m, "KHR_materials_ior", {"ior": 1.5})
        ext(m, "KHR_materials_volume", {"thicknessFactor": 0.6, "attenuationDistance": 0.55,
                                        "attenuationColor": [1.0, 0.62, 0.18]})
        pbr["baseColorFactor"] = [1.0, 0.86, 0.55, 1.0]; pbr["roughnessFactor"] = 0.02; pbr["metallicFactor"] = 0.0
    elif n.startswith("Crystal_Amber") or n.startswith("Crystal_Clear"):
        amber = "Amber" in n
        ext(m, "KHR_materials_transmission", {"transmissionFactor": 0.9 if amber else 1.0})
        ext(m, "KHR_materials_ior", {"ior": 1.6 if amber else 2.0})
        ext(m, "KHR_materials_volume", {"thicknessFactor": 0.02, "attenuationDistance": 0.03 if amber else 1.0,
                                        "attenuationColor": [1.0, 0.45, 0.05] if amber else [1, 1, 1]})
        ext(m, "KHR_materials_dispersion", {"dispersion": 0.4})
    elif n.startswith("Gold"):
        pbr["metallicFactor"] = 1.0

# Primitives without UVs (e.g. tiny Specks_Dark) can't use textured materials -> give them an untextured copy.
import copy
for mesh in gj.get("meshes", []):
    for prim in mesh["primitives"]:
        mi = prim.get("material")
        if mi is None or "TEXCOORD_0" in prim["attributes"]: continue
        mat = gj["materials"][mi]
        if not ("normalTexture" in mat or any(k.endswith("Texture") for k in mat.get("pbrMetallicRoughness", {}))): continue
        name = mat["name"] + "_NoTex"
        idx = next((i for i, m in enumerate(gj["materials"]) if m.get("name") == name), None)
        if idx is None:
            nm = copy.deepcopy(mat); nm["name"] = name
            for k in ("normalTexture", "occlusionTexture", "emissiveTexture"): nm.pop(k, None)
            for k in [k for k in nm.get("pbrMetallicRoughness", {}) if k.endswith("Texture")]: nm["pbrMetallicRoughness"].pop(k)
            nm["pbrMetallicRoughness"].setdefault("baseColorFactor", [0.06, 0.06, 0.065, 1.0])
            gj["materials"].append(nm); idx = len(gj["materials"]) - 1
        prim["material"] = idx

js = json.dumps(gj, separators=(",", ":")).encode()
js += b" " * ((4 - len(js) % 4) % 4)
out = struct.pack("<III", magic, ver, 12 + 8 + len(js) + len(rest)) + struct.pack("<II", len(js), ctype) + js + rest
open(P, "wb").write(out)
print("patched", [ (m["name"], list(m.get("extensions", {}))) for m in gj["materials"] ])
