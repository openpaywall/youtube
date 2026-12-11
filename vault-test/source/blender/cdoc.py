"""cdoc — Cinematic 3D Documentary toolkit for Blender (bpy, Blender 4.2+ / tested 4.5 LTS).

The Blender half of the hybrid pipeline. Everything a shot needs that both engines must agree on
(scale, layout, materials, camera paths, lens, light temperatures) is read from spec.json, the same
file three/main.js reads. Units: metres, Z up (glTF export turns this into Y up for three.js).

Sections: assets · UVs · materials · geometry · lights · camera · render presets · export.
"""
import bpy, bmesh, math, json, os, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ASSETS = os.environ.get('CDOC_ASSETS', '/home/user/lemo-assets')
SPEC = json.load(open(os.path.join(ROOT, 'spec.json')))


# ───────────────────────────── assets ─────────────────────────────
def asset(*p):
    f = os.path.join(ASSETS, *p)
    if not os.path.exists(f): raise FileNotFoundError(f'{f} — run python3 {ASSETS}/fetch.py')
    return f


def maps_for(key):
    """key 'ambientcg/Concrete031' or 'polyhaven/texture/plywood' → dict of map paths (color, rough, normal, disp, ao, arm)."""
    d = asset(*key.split('/'))
    fs = []
    for r, _, files in os.walk(d): fs += [os.path.join(r, f) for f in files]
    def pick(*tags):
        for t in tags:
            for f in fs:
                b = os.path.basename(f).lower()
                if t in b and b.endswith(('.jpg', '.png', '.exr')) and 'preview' not in b and not b.startswith(key.split('/')[-1].lower() + '.png'): return f
    return dict(color=pick('_color', '_diff'), rough=pick('_roughness', '_rough_'), normal=pick('_normalgl', '_nor_gl'),
                disp=pick('_displacement', '_disp_'), ao=pick('_ambientocclusion', '_ao_'), metal=pick('_metalness', '_metal_'))


def import_gltf(key, res='1k', name=None, collection=None):
    """Import a Poly Haven model; returns its root empty (all parts parented)."""
    m = key.split('/')[-1]
    f = asset('polyhaven', 'model', m, f'{m}_{res}.gltf')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name or m, None)
    (collection or bpy.context.scene.collection).objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
        if collection:
            for c in o.users_collection: c.objects.unlink(o)
            collection.objects.link(o)
    return root


def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    p = parent or bpy.context.scene.collection
    if c.name not in [x.name for x in p.children]: p.children.link(c)
    return c


# ───────────────────────────── UVs ─────────────────────────────
def world_uv(obj, size=1.0, layer='UVMap'):
    """Planar UVs per face by its dominant normal axis, in world metres / size. Gives the same texel density
    on every object, no seams to hide on boxes, and — unlike Blender's Box projection node — survives glTF export."""
    me = obj.data; mw = obj.matrix_world
    bm = bmesh.new(); bm.from_mesh(me)
    uv = bm.loops.layers.uv.get(layer) or bm.loops.layers.uv.new(layer)
    nm = mw.to_3x3().inverted().transposed()
    for f in bm.faces:
        n = (nm @ f.normal).normalized(); ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = mw @ l.vert.co
            if ax == 0: u, v = p.y * (1 if n.x > 0 else -1), p.z
            elif ax == 1: u, v = p.x * (-1 if n.y > 0 else 1), p.z
            else: u, v = p.x, p.y * (1 if n.z > 0 else -1)
            l[uv].uv = (u / size, v / size)
    bm.to_mesh(me); bm.free()


# ───────────────────────────── materials ─────────────────────────────
def _img(nt, path, non_color=False, x=-900, y=0):
    n = nt.nodes.new('ShaderNodeTexImage'); n.location = (x, y)
    n.image = bpy.data.images.load(path, check_existing=True)
    if non_color: n.image.colorspace_settings.name = 'Non-Color'
    n.interpolation = 'Cubic'
    return n


def pbr(name, key=None, scale=1.0, tint=None, color=None, rough=None, rough_mul=1.0, rough_add=0.0, metal=0.0,
        normal_strength=1.0, bump=0.0, sat=1.0, val=1.0, coat=0.0, sheen=0.0, ior=1.5, spec=0.5, grime=None, uv='UVMap'):
    """Physically based material from a texture set (ambientCG / Poly Haven) or flat values.
    Only nodes the glTF exporter understands feed Base Color / Roughness / Normal, so three.js sees the same material;
    tint/sat/val are baked into the exported look via a Hue/Sat node the exporter skips (documented in TECHNIQUE)."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; P = nt.nodes['Principled BSDF']; L = nt.links
    # adjustments the glTF exporter cannot carry: three/main.js re-applies them from these extras
    m['cdoc'] = json.dumps(dict(val=val, sat=sat, tint=tint, rough_mul=rough_mul, rough_add=rough_add, rough=rough, grime=bool(grime)))
    P.inputs['Metallic'].default_value = metal
    P.inputs['IOR'].default_value = ior
    P.inputs['Specular IOR Level'].default_value = spec
    if coat: P.inputs['Coat Weight'].default_value = coat; P.inputs['Coat Roughness'].default_value = .12
    if sheen: P.inputs['Sheen Weight'].default_value = sheen
    if key:
        M = maps_for(key)
        tc = nt.nodes.new('ShaderNodeUVMap'); tc.uv_map = uv; tc.location = (-1500, 0)
        mp = nt.nodes.new('ShaderNodeMapping'); mp.location = (-1300, 0); mp.inputs['Scale'].default_value = (scale, scale, scale)
        L.new(tc.outputs['UV'], mp.inputs['Vector'])
        c = _img(nt, M['color'], y=300); L.new(mp.outputs[0], c.inputs[0])
        out = c.outputs['Color']
        if tint or sat != 1 or val != 1:
            hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.location = (-500, 300)
            hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = val
            L.new(out, hs.inputs['Color']); out = hs.outputs[0]
            if tint:
                mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.location = (-300, 300)
                mx.inputs['Factor'].default_value = 1; mx.inputs[7].default_value = (*tint, 1)
                L.new(out, mx.inputs[6]); out = mx.outputs[2]
        if M['ao']:
            ao = _img(nt, M['ao'], True, y=550); L.new(mp.outputs[0], ao.inputs[0])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.location = (-150, 450)
            mx.inputs['Factor'].default_value = .6; L.new(out, mx.inputs[6]); L.new(ao.outputs['Color'], mx.inputs[7]); out = mx.outputs[2]
        if grime: out = _grime(nt, out, **grime)
        L.new(out, P.inputs['Base Color'])
        if M['rough'] and rough is None:
            r = _img(nt, M['rough'], True, y=0); L.new(mp.outputs[0], r.inputs[0]); ro = r.outputs['Color']
            if rough_mul != 1 or rough_add:
                ma = nt.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.location = (-400, 0)
                ma.inputs[1].default_value = rough_mul; ma.inputs[2].default_value = rough_add; ma.use_clamp = True
                L.new(ro, ma.inputs[0]); ro = ma.outputs[0]
            L.new(ro, P.inputs['Roughness'])
        else: P.inputs['Roughness'].default_value = rough if rough is not None else .5
        if M['normal']:
            n = _img(nt, M['normal'], True, y=-300); L.new(mp.outputs[0], n.inputs[0])
            nm = nt.nodes.new('ShaderNodeNormalMap'); nm.location = (-400, -300); nm.inputs['Strength'].default_value = normal_strength
            L.new(n.outputs['Color'], nm.inputs['Color'])
            nrm = nm.outputs['Normal']
            if bump and M['disp']:
                d = _img(nt, M['disp'], True, y=-600); L.new(mp.outputs[0], d.inputs[0])
                b = nt.nodes.new('ShaderNodeBump'); b.location = (-200, -450); b.inputs['Strength'].default_value = bump
                b.inputs['Distance'].default_value = .01 / scale
                L.new(d.outputs['Color'], b.inputs['Height']); L.new(nrm, b.inputs['Normal']); nrm = b.outputs['Normal']
            L.new(nrm, P.inputs['Normal'])
        if M['metal'] and metal == 0:
            mt = _img(nt, M['metal'], True, y=-900); L.new(mp.outputs[0], mt.inputs[0]); L.new(mt.outputs['Color'], P.inputs['Metallic'])
    else:
        P.inputs['Base Color'].default_value = (*(color or (.5, .5, .5)), 1)
        P.inputs['Roughness'].default_value = rough if rough is not None else .5
        if bump:   # micro surface from noise (powder coat, foam, paint)
            nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 400; nz.inputs['Detail'].default_value = 6
            b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .0005
            L.new(nz.outputs['Fac'], b.inputs['Height']); L.new(b.outputs['Normal'], P.inputs['Normal'])
        if grime: L.new(_grime(nt, None, base=color, **grime), P.inputs['Base Color'])
    return m


def _grime(nt, col, base=None, ground=0.9, streak=0.25, z0=0.0, z1=1.2, dark=(0.55, 0.55, 0.53)):
    """World-space weathering: darker toward the ground (splash zone), faint vertical rain streaks. Blender only."""
    L = nt.links
    tc = nt.nodes.new('ShaderNodeTexCoord'); tc.location = (-1500, 900)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = z0; mr.inputs['From Max'].default_value = z1
    mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = 0; L.new(sep.outputs['Z'], mr.inputs['Value'])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.5; nz.inputs['Detail'].default_value = 8
    st = nt.nodes.new('ShaderNodeMapping'); st.inputs['Scale'].default_value = (14, 14, .35)   # stretched noise = streaks
    L.new(tc.outputs['Object'], st.inputs['Vector']); L.new(st.outputs[0], nz.inputs['Vector'])
    f = nt.nodes.new('ShaderNodeMath'); f.operation = 'MULTIPLY_ADD'; f.use_clamp = True
    L.new(nz.outputs['Fac'], f.inputs[0]); f.inputs[1].default_value = streak; f.inputs[2].default_value = -streak * .45
    g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY_ADD'; g.use_clamp = True
    L.new(mr.outputs[0], g.inputs[0]); g.inputs[1].default_value = ground; L.new(f.outputs[0], g.inputs[2])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    L.new(g.outputs[0], mx.inputs['Factor'])
    if col is None: mx.inputs[6].default_value = (*(base or (.5, .5, .5)), 1)
    else: L.new(col, mx.inputs[6])
    mx.inputs[7].default_value = (*dark, 1)
    return mx.outputs[2]


def emissive(name, kelvin=4000, strength=10):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    P = m.node_tree.nodes['Principled BSDF']
    c = kelvin_rgb(kelvin); P.inputs['Base Color'].default_value = (*c, 1)
    P.inputs['Emission Color'].default_value = (*c, 1); P.inputs['Emission Strength'].default_value = strength
    return m


def glass(name, tint=(.8, .85, .85), rough=.02):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    P = m.node_tree.nodes['Principled BSDF']
    P.inputs['Base Color'].default_value = (*tint, 1); P.inputs['Transmission Weight'].default_value = 1
    P.inputs['Roughness'].default_value = rough
    return m


# ───────────────────────────── geometry ─────────────────────────────
def box(name, lo, hi, mat=None, bevel=0.0, segs=2, coll=None, uv=1.0):
    """Axis-aligned box from world corner lo to hi, bevelled (real rounded edges, harden normals), world UVs."""
    lo, hi = Vector(lo), Vector(hi); s = hi - lo
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z)) + (lo + hi) / 2
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(o)
    if mat: o.data.materials.append(mat)
    if uv: world_uv(o, uv)
    if bevel: add_bevel(o, bevel, segs)
    return o


def add_bevel(o, width, segs=2, angle=40):
    b = o.modifiers.new('Bevel', 'BEVEL'); b.width = width; b.segments = segs; b.limit_method = 'ANGLE'
    b.angle_limit = math.radians(angle); b.harden_normals = True; b.miter_outer = 'MITER_ARC'
    for p in o.data.polygons: p.use_smooth = True
    return b


def extrude_profile(name, pts2d, length, axis='X', origin=(0, 0, 0), mat=None, coll=None, bevel=0.0):
    """Extrude a closed 2-D profile (list of (a,b)) along axis by length — mouldings, rails, kerbs."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    ox, oy, oz = origin
    def P(a, b, t):
        return {'X': (ox + t, oy + a, oz + b), 'Y': (ox + a, oy + t, oz + b), 'Z': (ox + a, oy + b, oz + t)}[axis]
    v0 = [bm.verts.new(P(a, b, 0)) for a, b in pts2d]; v1 = [bm.verts.new(P(a, b, length)) for a, b in pts2d]
    n = len(pts2d)
    for i in range(n): bm.faces.new((v0[i], v0[(i + 1) % n], v1[(i + 1) % n], v1[i]))
    bm.faces.new(list(reversed(v0))); bm.faces.new(v1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(o)
    if mat: o.data.materials.append(mat)
    world_uv(o, 1.0)
    if bevel: add_bevel(o, bevel, 2, 30)
    return o


def join(objs, name):
    objs = [o for o in objs if o]
    if not objs: return None
    ctx = {'active_object': objs[0], 'selected_editable_objects': objs, 'object': objs[0]}
    for o in objs:   # apply modifiers first so bevels survive
        for m in list(o.modifiers):
            with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=m.name)
    with bpy.context.temp_override(**ctx): bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def apply_mods(o):
    for m in list(o.modifiers):
        with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=m.name)


# ───────────────────────────── lights ─────────────────────────────
def kelvin_rgb(k):
    """Black-body colour (Tanner Helland fit), linear-ish, normalised to max 1. Same function in three/main.js."""
    t = k / 100
    r = 255 if t <= 66 else 329.698727446 * (t - 60) ** -0.1332047592
    g = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * (t - 60) ** -0.0755148492
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [min(max(x, 0), 255) / 255 for x in (r, g, b)]
    c = [x ** 2.2 for x in c]; m = max(c)
    return tuple(x / m for x in c)


def area_light(name, loc, target, size=(1, 1), watts=200, kelvin=5000, spread=180, coll=None, shape='RECTANGLE'):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = shape; l.size, l.size_y = size
    l.energy = watts; l.color = kelvin_rgb(kelvin); l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); (coll or bpy.context.scene.collection).objects.link(o)
    o.location = loc; look_at(o, target)
    return o


def sun(name, elev, azim, watts=3, kelvin=5600, angle=2.0):
    """elev/azim: where the sun IS (azim 0 = +Y north, 90 = +X east, -90 = west), degrees."""
    l = bpy.data.lights.new(name, 'SUN'); l.energy = watts; l.color = kelvin_rgb(kelvin); l.angle = math.radians(angle)
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(azim)
    to_sun = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    o.rotation_euler = (-to_sun).to_track_quat('-Z', 'Y').to_euler()
    return o


def look_at(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def world_hdri(key, strength=1.0, rot_deg=0.0, bg_strength=None, bg_color=None):
    """HDRI for light and reflections. bg_strength/bg_color: what the camera sees instead (Light Path trick)."""
    w = bpy.context.scene.world or bpy.data.worlds.new('World'); bpy.context.scene.world = w
    w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); L = nt.links
    f = [x for x in os.listdir(asset('polyhaven', 'hdri', key)) if x.endswith(('.hdr', '.exr'))][0]
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value[2] = math.radians(rot_deg)
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(asset('polyhaven', 'hdri', key, f), check_existing=True)
    L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], env.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = strength; L.new(env.outputs[0], bg.inputs[0])
    out = nt.nodes.new('ShaderNodeOutputWorld')
    if bg_strength is None and bg_color is None:
        L.new(bg.outputs[0], out.inputs[0]); return w
    bg2 = nt.nodes.new('ShaderNodeBackground')
    if bg_color: bg2.inputs['Color'].default_value = (*bg_color, 1)
    else: L.new(env.outputs[0], bg2.inputs[0])
    bg2.inputs['Strength'].default_value = bg_strength if bg_strength is not None else strength
    lp = nt.nodes.new('ShaderNodeLightPath'); mx = nt.nodes.new('ShaderNodeMixShader')
    L.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); L.new(bg.outputs[0], mx.inputs[1]); L.new(bg2.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs[0])
    return w


def volume_box(name, lo, hi, density=0.004, anisotropy=0.3, color=(1, 1, 1)):
    """Atmospheric haze where it is justified (dust in a beam, exterior air). Cycles/EEVEE volume scatter."""
    o = box(name, lo, hi, uv=0)
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes['Principled BSDF'])
    v = nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = density
    v.inputs['Anisotropy'].default_value = anisotropy; v.inputs['Color'].default_value = (*color, 1)
    nt.links.new(v.outputs[0], nt.nodes['Material Output'].inputs['Volume'])
    o.data.materials.append(m); o.visible_shadow = False
    return o


# ───────────────────────────── camera ─────────────────────────────
def catmull(pts, t):
    """Centripetal-ish uniform Catmull-Rom through pts at t∈[0,1]. Identical to three/paths.js."""
    n = len(pts) - 1
    if n == 0: return Vector(pts[0])
    x = min(max(t, 0), 1) * n; i = min(int(x), n - 1); u = x - i
    p0 = Vector(pts[max(i - 1, 0)]); p1 = Vector(pts[i]); p2 = Vector(pts[i + 1]); p3 = Vector(pts[min(i + 2, n)])
    return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)


def ease(t, kind='inout', k=0.0):
    """Camera easing. 'inout' = smootherstep, k blends toward linear (0 = full ease, 1 = linear: a move already under way)."""
    t = min(max(t, 0), 1)
    e = {'inout': t * t * t * (t * (6 * t - 15) + 10), 'in': t * t, 'out': 1 - (1 - t) ** 2, 'linear': t}[kind]
    return e * (1 - k) + t * k


def shot_camera(shot, fps=24):
    """Physical camera from spec: lens (mm), sensor 36 mm, f-stop, focus (point or tracked object), path keyed every frame."""
    S = SPEC['shots'][shot]; C = S['camera']
    cd = bpy.data.cameras.new(shot + '_cam'); cd.lens = C['lens']; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'
    cd.clip_start = C.get('near', .05); cd.clip_end = C.get('far', 600)
    cd.dof.use_dof = True; cd.dof.aperture_fstop = C['fstop']; cd.dof.aperture_blades = 7; cd.dof.aperture_rotation = math.radians(10)
    cam = bpy.data.objects.new(shot + '_cam', cd); bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    n = int(round(S['dur'] * fps))
    for f in range(n + 1):
        cam.location, tgt, focus, roll = camera_at(shot, f / n)
        look_at(cam, tgt); cam.rotation_euler.rotate_axis('Z', math.radians(roll))
        cd.dof.focus_distance = focus
        cam.keyframe_insert('location', frame=f + 1); cam.keyframe_insert('rotation_euler', frame=f + 1)
        cd.keyframe_insert('dof.focus_distance', frame=f + 1)
    for fc in list(cam.animation_data.action.fcurves) + list(cd.animation_data.action.fcurves):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
    bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, n
    return cam


def camera_at(shot, t):
    """(position, target, focus distance, roll°) at normalised shot time t. three/paths.js mirrors this."""
    C = SPEC['shots'][shot]['camera']
    u = ease(t, C.get('ease', 'inout'), C.get('linear', 0.0))
    p = catmull(C['path'], u); g = catmull(C['target'], u)
    fp = catmull(C['focus'], u) if 'focus' in C else g
    roll = C.get('roll', [0, 0]); r = roll[0] + (roll[1] - roll[0]) * u
    # handheld-free micro drift: a slow 2-axis sine (≈ 1–2 cm) so locked-off frames still breathe like a fluid head
    dr = C.get('drift', 0.0)
    if dr:
        T = t * SPEC['shots'][shot]['dur']
        p = p + Vector((math.sin(T * .71) * dr, math.sin(T * .53 + 1) * dr * .6, math.sin(T * .37 + 2) * dr * .8))
    return p, g, (fp - p).length, r


# ───────────────────────────── render presets ─────────────────────────────
def render_preset(engine='CYCLES', q='preview', w=1920, h=1080, fps=24, mblur=True, shutter=0.5):
    """q: still (fast look-dev), preview (half res), final. Numbers come from the benchmark (BENCHMARK.md)."""
    sc = bpy.context.scene; r = sc.render
    r.resolution_x, r.resolution_y = w, h
    r.resolution_percentage = {'still': 50, 'preview': 50, 'draft': 100, 'final': 100}[q]
    r.fps = fps; r.film_transparent = False
    r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGB'
    r.use_motion_blur = mblur; r.motion_blur_shutter = shutter
    r.use_persistent_data = True
    vs = sc.view_settings; vs.view_transform = 'AgX'; vs.look = 'None'; vs.exposure = 0; vs.gamma = 1
    sc.display_settings.display_device = 'sRGB'
    if engine == 'CYCLES':
        r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'
        c.samples = {'still': 48, 'preview': 32, 'draft': SPEC['render'].get('draft_spp', 16), 'final': SPEC['render'].get('cycles_samples', 96)}[q]
        if os.environ.get('CDOC_SPP'): c.samples = int(os.environ['CDOC_SPP'])   # benchmark / per-shot override
        c.use_adaptive_sampling = True; c.adaptive_threshold = {'still': .05, 'preview': .05, 'draft': .05, 'final': .02}[q]
        c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
        c.denoising_prefilter = 'ACCURATE'
        c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 6; c.volume_bounces = 0
        c.transparent_max_bounces = 8; c.caustics_reflective = False; c.caustics_refractive = False
        c.sample_clamp_indirect = 4; c.blur_glossy = 1.0
        c.use_light_tree = True; c.texture_limit_render = '2048'
        r.filter_size = 1.5
        c.volume_step_rate = 4; c.volume_max_steps = 256
    else:
        r.engine = 'BLENDER_EEVEE_NEXT'; e = sc.eevee
        e.taa_render_samples = {'still': 32, 'preview': 32, 'draft': 16, 'final': 64}[q]
        e.use_raytracing = True; e.ray_tracing_method = 'SCREEN'; e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 6
        e.use_volumetric_shadows = True; e.volumetric_tile_size = '4'; e.volumetric_samples = 64
        e.use_gtao = True; e.gtao_distance = .6; e.fast_gi_method = 'GLOBAL_ILLUMINATION'
        e.motion_blur_steps = 1
    return sc


def output(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path


# ───────────────────────────── export (Blender → three.js) ─────────────────────────────
def export_glb(path, objects=None, collection_name=None):
    """Bevels applied, world UVs kept, PBR maps embedded. Lights and cameras stay in spec.json, not in the GLB."""
    bpy.ops.object.select_all(action='DESELECT')
    objs = objects or (bpy.data.collections[collection_name].all_objects if collection_name else bpy.data.objects)
    for o in objs:
        if o.type in ('MESH', 'EMPTY', 'ARMATURE'): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_lights=False, export_cameras=False, export_image_format='JPEG', export_jpeg_quality=88,
                              export_yup=True, export_extras=True)
