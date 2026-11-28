"""Build 'gold bitcoin on amber glass cube with particles' and export GLB.

Run (headless):
    tools/blender/blender -b -P src/build_scene.py                 # export output/bitcoin_glass.glb
    tools/blender/blender -b -P src/build_scene.py -- --render     # + Cycles preview render
Then:  python3 src/patch_glb.py   (adds glass volume/dispersion extensions)

Units: meters. Blender Z-up (exporter converts to glTF Y-up). Front of the model faces -Y
(= +Z in glTF, toward a default viewer camera).
Reference: assets/Bitcoin.jpg. Pixel positions below are traced from that image:
    X = (px - 977)/1000,  Z = (1725 - py)/1000
"""
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_GLB = os.path.join(ROOT, "output", "bitcoin_glass.glb")
TEX_DIR = os.path.join(ROOT, "assets", "textures")
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
os.makedirs(TEX_DIR, exist_ok=True)

CUBE_W, CUBE_H, CUBE_R = 0.70, 0.50, 0.085   # glass cube size + corner radius
SYM_EXTRUDE, SYM_BEVEL = 0.042, 0.012         # symbol half-depth + edge bevel
FRONT_Y = -(SYM_EXTRUDE + SYM_BEVEL)          # symbol front face y

def px(x, y):
    return (x - 977) / 1000.0, (1725 - y) / 1000.0

# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def link(obj):
    scene.collection.objects.link(obj)
    return obj

def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

def smooth(obj, angle=30):
    activate(obj)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))

# ---------------------------------------------------------------- materials
def principled(name, base, metallic=0.0, rough=0.5, transmission=0.0, ior=1.5,
               coat=0.0, emission=None, emission_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1.0)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["IOR"].default_value = ior
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["Coat Weight"].default_value = coat
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1.0)
        b.inputs["Emission Strength"].default_value = emission_strength
    return m

# Polished 24k gold (measured F0 of gold, slightly warmed to match the reference)
M_GOLD = principled("Gold_Polished", (1.0, 0.70, 0.26), metallic=1.0, rough=0.11)
M_GOLD_SPECK = principled("Gold_Specks", (1.0, 0.66, 0.24), metallic=1.0, rough=0.22)
# Amber glass cube: full transmission, low roughness; amber depth tint added in patch_glb.py
M_GLASS = principled("Glass_Amber", (1.0, 0.86, 0.52), rough=0.01, transmission=1.0, ior=1.5)
M_AMBER = principled("Crystal_Amber", (1.0, 0.42, 0.03), rough=0.03, transmission=0.9, ior=1.6)
M_CLEAR = principled("Crystal_Clear", (1.0, 0.97, 0.92), rough=0.0, transmission=1.0, ior=2.0)

def make_rock_textures(n=512, seed=7):
    """Procedural dark-stone albedo (with tiny gold glints) + normal map."""
    rng = np.random.default_rng(seed)
    h = np.zeros((n, n))
    for o in range(7):
        s = 2 ** (o + 2)
        g = rng.random((s + 1, s + 1))
        x = np.linspace(0, s, n); i0 = np.floor(x).astype(int).clip(0, s - 1); f = x - i0
        a = g[np.ix_(i0, i0)]; b_ = g[np.ix_(i0, i0 + 1)]; c = g[np.ix_(i0 + 1, i0)]; d = g[np.ix_(i0 + 1, i0 + 1)]
        fx, fy = f[None, :], f[:, None]
        h += (a * (1 - fx) * (1 - fy) + b_ * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy) * 0.55 ** o
    h = (h - h.min()) / (h.max() - h.min())
    grain = rng.random((n, n))
    v = 0.018 + 0.06 * h + 0.025 * grain
    alb = np.stack([v, v * 0.98, v * 0.95], -1)
    glint = grain > 0.9965                         # sparse gold flecks like the reference rocks
    alb[glint] = (0.75, 0.52, 0.16)
    hh = h + 0.15 * grain
    gy, gx = np.gradient(hh)
    nrm = np.stack([-gx * 18, -gy * 18, np.ones_like(hh)], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    nrm = nrm * 0.5 + 0.5
    imgs = {}
    for name, arr, cs in (("rock_albedo", alb, "sRGB"), ("rock_normal", nrm, "Non-Color")):
        px_ = np.concatenate([arr, np.ones((n, n, 1))], -1).astype(np.float32)
        img = bpy.data.images.new(name, n, n, alpha=False)
        img.colorspace_settings.name = cs
        img.pixels.foreach_set(px_.ravel())
        img.filepath_raw = os.path.join(TEX_DIR, name + ".png")
        img.file_format = "PNG"
        img.save()
        imgs[name] = img
    return imgs

def rock_material():
    imgs = make_rock_textures()
    m = principled("Rock_Dark", (0.04, 0.04, 0.04), metallic=0.15, rough=0.72)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = imgs["rock_albedo"]
    tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = imgs["rock_normal"]
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = 1.0
    nt.links.new(ta.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    return m

M_ROCK = rock_material()

def add_absorption(m, color, density):
    nt = m.node_tree; va = nt.nodes.new("ShaderNodeVolumeAbsorption")
    va.inputs["Color"].default_value = (*color, 1); va.inputs["Density"].default_value = density
    nt.links.new(va.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
add_absorption(M_GLASS, (1.0, 0.70, 0.22), 3.0)
add_absorption(M_AMBER, (1.0, 0.50, 0.05), 18.0)

# ---------------------------------------------------------------- bitcoin symbol
def build_symbol():
    data = json.load(open(os.path.join(ROOT, "assets", "bitcoin_outline.json")))
    cu = bpy.data.curves.new("BitcoinCurve", "CURVE")
    cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    cu.extrude = SYM_EXTRUDE; cu.bevel_depth = SYM_BEVEL; cu.bevel_resolution = 4
    for poly in data["polygons"]:
        for ring in [poly["exterior"]] + poly["holes"]:
            sp = cu.splines.new("POLY"); sp.points.add(len(ring) - 1)
            for p, (x, y) in zip(sp.points, ring):
                p.co = (x, y, 0.0, 1.0)
            sp.use_cyclic_u = True
    obj = link(bpy.data.objects.new("Bitcoin_Gold", cu))
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.location = (0, 0, CUBE_H)
    activate(obj)
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(obj.data); bm.free()
    obj.data.materials.append(M_GOLD)
    smooth(obj, 35)
    wn = obj.modifiers.new("WN", "WEIGHTED_NORMAL"); wn.mode = "FACE_AREA"; wn.weight = 100; wn.keep_sharp = True
    activate(obj); bpy.ops.object.modifier_apply(modifier=wn.name)
    return obj

# ---------------------------------------------------------------- glass cube
def build_cube():
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, CUBE_H / 2))
    cube = bpy.context.active_object; cube.name = "Glass_Cube"
    cube.scale = (CUBE_W, CUBE_W, CUBE_H)
    bpy.ops.object.transform_apply(scale=True)
    mod = cube.modifiers.new("Bevel", "BEVEL")
    mod.width = CUBE_R; mod.segments = 10; mod.limit_method = "NONE"; mod.profile = 0.5
    bpy.ops.object.modifier_apply(modifier=mod.name)
    cube.rotation_euler = (0, 0, math.radians(28))
    cube.data.materials.append(M_GLASS)
    smooth(cube, 40)
    return cube

# ---------------------------------------------------------------- particles
def hull_into(bm, rng, center, radius, stretch=(1, 1, 1), npts=14, jitter=0.35):
    """Add a random faceted convex 'gem' to bm (flat facets = crystal look)."""
    verts = []
    for _ in range(npts):
        d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        r = radius * (1 - jitter * rng.random())
        verts.append(bm.verts.new(Vector(center) + Vector((d.x * stretch[0], d.y * stretch[1], d.z * stretch[2])) * r))
    res = bmesh.ops.convex_hull(bm, input=verts)
    dead = list({v for v in res["geom_interior"] + res["geom_unused"] if isinstance(v, bmesh.types.BMVert) and v.is_valid})
    if dead:
        bmesh.ops.delete(bm, geom=dead, context="VERTS")

def random_rot(rng):
    return (Matrix.Rotation(rng.uniform(0, 6.283), 4, "X") @ Matrix.Rotation(rng.uniform(0, 6.283), 4, "Y")
            @ Matrix.Rotation(rng.uniform(0, 6.283), 4, "Z"))

def crystal(name, rng, loc, size, mat):
    bm = bmesh.new()
    hull_into(bm, rng, (0, 0, 0), size / 2, stretch=(1.0, rng.uniform(0.7, 1.0), rng.uniform(0.75, 1.15)), npts=rng.randint(10, 16))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    obj = link(bpy.data.objects.new(name, me))
    obj.matrix_world = Matrix.Translation(loc) @ random_rot(rng)
    me.materials.append(mat)
    for p in me.polygons: p.use_smooth = False
    return obj

def box_uv(bm, scale=6.0):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
            l[uv].uv = (u * scale, v * scale)

def rock(name, rng, loc, size):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=size / 2)
    off = Vector((rng.random() * 50, rng.random() * 50, rng.random() * 50))
    for v in bm.verts:   # lumpy surface
        q = v.co * (6.0 / size) + off
        v.co *= 1.0 + 0.22 * noise.noise(q * 0.35) + 0.07 * noise.noise(q * 1.3)
    for _ in range(rng.randint(2, 4)):   # chipped flat faces -> broken-stone look
        nrm = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        co = nrm * size * rng.uniform(0.18, 0.32)
        res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=nrm, clear_outer=True)
        edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if edges:
            bmesh.ops.holes_fill(bm, edges=edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    box_uv(bm, 8.0 / max(size, 1e-3) * 0.05)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    obj = link(bpy.data.objects.new(name, me))
    obj.matrix_world = Matrix.Translation(loc) @ random_rot(rng) @ Matrix.Diagonal((1, rng.uniform(0.7, 0.95), rng.uniform(0.6, 0.85), 1))
    me.materials.append(M_ROCK)
    smooth(obj, 38)
    return obj

def build_particles(sym_poly):
    rng = random.Random(2026)
    objs = []
    def P(x, y, depth):
        X, Z = px(x, y); return Vector((X, depth, Z))
    # (px_x, px_y, size_px, depth_y) traced from the reference
    rocks = [(1185, 272, 48, 0.10), (560, 475, 50, -0.06), (1470, 660, 56, 0.05),
             (475, 1078, 62, -0.10), (1393, 1270, 28, 0.12)]
    ambers = [(1368, 368, 46, -0.05), (650, 668, 42, 0.04), (1422, 935, 72, -0.12),
              (1386, 730, 22, 0.08), (705, 790, 20, -0.15), (640, 1043, 24, -0.08),
              (1320, 500, 12, 0.02), (580, 880, 14, 0.06), (1450, 1360, 16, -0.05)]
    clears = [(795, 320, 50, FRONT_Y + 0.008), (1043, 360, 46, FRONT_Y + 0.010),
              (1045, 1022, 46, FRONT_Y + 0.008), (722, 955, 40, FRONT_Y + 0.006),
              (710, 790, 20, -0.12), (1375, 565, 14, 0.05), (1458, 1182, 22, -0.08),
              (1307, 1077, 12, 0.03), (1217, 488, 22, FRONT_Y + 0.004)]
    for i, (x, y, s, d) in enumerate(rocks):
        objs.append(rock(f"Rock_{i:02d}", rng, P(x, y, d), s * 1.6 / 1000))
    for i, (x, y, s, d) in enumerate(ambers):
        objs.append(crystal(f"Crystal_Amber_{i:02d}", rng, P(x, y, d), s * 1.8 / 1000, M_AMBER))
    for i, (x, y, s, d) in enumerate(clears):
        objs.append(crystal(f"Crystal_Clear_{i:02d}", rng, P(x, y, d), s * 1.6 / 1000, M_CLEAR))

    # tiny specks (gold + amber + clear + dark) floating around, avoiding symbol and cube
    from_px = lambda X, Z: (X * 1000 + 977, 1725 - Z * 1000)
    groups = {"Specks_Gold": (M_GOLD_SPECK, 150), "Specks_Amber": (M_AMBER, 40),
              "Specks_Clear": (M_CLEAR, 35), "Specks_Dark": (M_ROCK, 30)}
    for gname, (mat, count) in groups.items():
        bm = bmesh.new(); placed = 0; tries = 0
        while placed < count and tries < 20000:
            tries += 1
            X = rng.uniform(-0.56, 0.56); Z = rng.uniform(0.35, 1.55); Y = rng.uniform(-0.35, 0.35)
            if abs(X) < 0.44 and Z < CUBE_H + 0.05 and abs(Y) < 0.44:
                continue                                   # inside / touching glass cube
            if abs(Y) < 0.06 and point_in_poly(X, Z - CUBE_H, sym_poly):
                continue                                   # inside the symbol
            r_ = math.hypot(X, Z - 0.95)
            if r_ < 0.33 and rng.random() < 0.85:          # mostly a halo around the symbol
                continue
            size = rng.uniform(0.003, 0.009) * (1.6 if gname == "Specks_Dark" else 1.0)
            hull_into(bm, rng, (X, Y, Z), size, npts=7, jitter=0.4)
            placed += 1
        me = bpy.data.meshes.new(gname); bm.to_mesh(me); bm.free()
        obj = link(bpy.data.objects.new(gname, me)); me.materials.append(mat)
        for p in me.polygons: p.use_smooth = False
        objs.append(obj)

    # gold dust stuck on the symbol's front face (as in the reference)
    bm = bmesh.new(); placed = 0
    clusters = [(-0.26, 0.34), (0.26, 0.56), (0.30, 0.22), (-0.10, 0.10), (-0.24, 0.66), (0.29, 0.28)]
    while placed < 70:
        cx, cz = rng.choice(clusters)
        X = cx + rng.gauss(0, 0.025); Z = cz + rng.gauss(0, 0.025)
        if point_in_poly(X, Z, sym_poly, inset=0.012):
            hull_into(bm, rng, (X, FRONT_Y, Z + CUBE_H), rng.uniform(0.002, 0.006), stretch=(1, 0.4, 1), npts=7)
            placed += 1
    me = bpy.data.meshes.new("Symbol_GoldDust"); bm.to_mesh(me); bm.free()
    obj = link(bpy.data.objects.new("Symbol_GoldDust", me)); me.materials.append(M_GOLD_SPECK)
    objs.append(obj)
    return objs

def point_in_poly(x, y, poly, inset=0.0):
    ext, holes = poly
    def inside(ring):
        c = False; n = len(ring)
        for i in range(n):
            x1, y1 = ring[i]; x2, y2 = ring[(i + 1) % n]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                c = not c
        return c
    ok = inside(ext) and not any(inside(h) for h in holes)
    if ok and inset > 0:
        return all(point_in_poly(x + dx, y + dy, poly) for dx, dy in ((inset, 0), (-inset, 0), (0, inset), (0, -inset)))
    return ok

# ---------------------------------------------------------------- build + export
sym = build_symbol()
cube = build_cube()
outline = json.load(open(os.path.join(ROOT, "assets", "bitcoin_outline.json")))["polygons"][0]
parts = build_particles((outline["exterior"], outline["holes"]))

root = link(bpy.data.objects.new("Bitcoin_Glass_Trophy", None))
for o in [sym, cube] + parts:
    o.parent = root

os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_yup=True,
                          export_apply=True, export_lights=False, export_cameras=False)
tris = sum(len(o.data.polygons) for o in [sym, cube] + parts)
print(f"EXPORTED {OUT_GLB}  objects={len(parts)+2}  faces={tris}")

# ---------------------------------------------------------------- preview render (optional)
if "--render" in ARGS:
    res = int(os.environ.get("RES", "900")); samples = int(os.environ.get("SAMPLES", "96"))
    world = bpy.data.worlds.new("Studio"); scene.world = world; world.use_nodes = True
    wn = world.node_tree; bg = wn.nodes["Background"]; bg.inputs["Color"].default_value = (1, 1, 1, 1); bg.inputs["Strength"].default_value = 1.0
    refl = wn.nodes.new("ShaderNodeBackground"); refl.inputs["Color"].default_value = (0.35, 0.25, 0.14, 1); refl.inputs["Strength"].default_value = 0.8
    grad = wn.nodes.new("ShaderNodeTexGradient"); tc = wn.nodes.new("ShaderNodeTexCoord"); ramp = wn.nodes.new("ShaderNodeValToRGB")
    wn.links.new(tc.outputs["Generated"], grad.inputs["Vector"])
    sep = wn.nodes.new("ShaderNodeSeparateXYZ"); wn.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp.color_ramp.elements[0].color = (0.12, 0.07, 0.02, 1); ramp.color_ramp.elements[1].color = (1.2, 1.1, 0.95, 1)
    ramp.color_ramp.elements[0].position = 0.45; ramp.color_ramp.elements[1].position = 0.75
    wn.links.new(sep.outputs["Z"], ramp.inputs["Fac"]); wn.links.new(ramp.outputs["Color"], refl.inputs["Color"])
    lp = wn.nodes.new("ShaderNodeLightPath"); mix = wn.nodes.new("ShaderNodeMixShader")
    wn.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"]); wn.links.new(refl.outputs[0], mix.inputs[1]); wn.links.new(bg.outputs[0], mix.inputs[2])
    wn.links.new(mix.outputs[0], wn.nodes["World Output"].inputs["Surface"])
    def area(name, loc, energy, size, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.size = size; ld.color = color
        lo = link(bpy.data.objects.new(name, ld)); lo.location = loc
        d = Vector((0, 0, 0.7)) - Vector(loc); lo.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    area("Key", (-1.6, -2.0, 2.4), 450, 1.5, (1, 0.97, 0.9))
    area("Rim", (1.8, 1.2, 1.8), 300, 1.2)
    area("Fill", (1.8, -1.8, 0.9), 150, 2.0)
    area("Top", (0, 0, 3.0), 200, 2.0)
    # shadow-catcher floor
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 0)); fl = bpy.context.active_object; fl.is_shadow_catcher = True
    cam_d = bpy.data.cameras.new("Cam"); cam_d.lens = 85
    cam = link(bpy.data.objects.new("Cam", cam_d)); cam.location = (0.0, -4.4, 1.35)
    cam.rotation_euler = (Vector((0, 0, 0.70)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.engine = "CYCLES"; scene.cycles.samples = samples; scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 16; scene.cycles.transmission_bounces = 16; scene.cycles.glossy_bounces = 8
    scene.render.film_transparent = False
    scene.render.resolution_x = scene.render.resolution_y = res
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"
    scene.render.filepath = os.path.join(ROOT, "output", "preview", "render_cycles.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", scene.render.filepath)
