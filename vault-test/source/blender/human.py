"""Art handler: an MPFB 2 human (CC0 MakeHuman assets) in a work suit, with a procedural walk whose feet are
planted by IK (no foot sliding). Writes build/human.blend; render_shot.py appends 'handler' for s5.
blender -b -P blender/human.py [-- test]       ('test' also renders a workbench contact sheet of the walk)"""
import bpy, sys, os, math
from mathutils import Vector, Quaternion, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cdoc import SPEC, ROOT, ASSETS, ease
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

A = os.path.join(ASSETS, 'makehuman', 'makehuman_system_assets') + '/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
sc = bpy.context.scene; fps = SPEC['render']['fps']

mac = TargetService.get_default_macro_info_dict()
mac.update(gender=1.0, age=0.62, muscle=0.55, weight=0.55, height=0.55, proportions=0.6)
mac['race'] = {'asian': .15, 'caucasian': .7, 'african': .15}
body = HumanService.create_human(scale=0.1, macro_detail_dict=mac)
rig = HumanService.add_builtin_rig(body, 'default')
for f, kind in [('clothes/male_worksuit01/male_worksuit01.mhclo', 'Clothes'), ('clothes/shoes02/shoes02.mhclo', 'Clothes'),
                ('hair/short02/short02.mhclo', 'Hair'), ('eyebrows/eyebrow001/eyebrow001.mhclo', 'Eyebrows'),
                ('eyes/high-poly/high-poly.mhclo', 'Eyes')]:
    try: HumanService.add_mhclo_asset(A + f, body, asset_type=kind, subdiv_levels=0); print('ok', f)
    except Exception as e: print('skip', f, e)
try:
    HumanService.set_character_skin(A + 'skins/middleage_caucasian_male/middleage_caucasian_male.mhmat', body, skin_type='ENHANCED_SSS')
except Exception as e: print('skin', e)
rig.name = 'handler'; body.name = 'handler_body'
for o in bpy.data.objects:
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True

# ───────────── walk ─────────────
WK = SPEC['shots']['s5']['walker']; v = WK['speed']; n = int(SPEC['shots']['s5']['dur'] * fps)
p0, p1 = Vector((*WK['from'], WK['z'])), Vector((*WK['to'], WK['z']))
fwd = (p1 - p0).normalized(); side = fwd.cross(Vector((0, 0, 1))).normalized()   # body right
heading = math.atan2(fwd.y, fwd.x) + math.pi / 2                                    # MPFB faces -Y at rest
stride = .74; Tc = 2 * stride / v                                                  # one full gait cycle (two steps)
pb = rig.pose.bones; bones = rig.data.bones
def has(n_): return n_ in pb
hip_h = bones['upperleg01.L'].head_local.z if has('upperleg01.L') else .9

# armature object follows the path; the walk is laid on top
rig.rotation_euler = (0, 0, heading)
def body_at(t): return p0 + fwd * (v * t)

# IK legs: targets and knee poles live in world space so planted feet stay planted
ik = {}
for s in ('L', 'R'):
    tgt = bpy.data.objects.new(f'foot_tgt.{s}', None); sc.collection.objects.link(tgt); tgt.empty_display_size = .08
    pole = bpy.data.objects.new(f'knee_pole.{s}', None); sc.collection.objects.link(pole)
    c = pb[f'lowerleg02.{s}'].constraints.new('IK'); c.target = tgt; c.pole_target = pole; c.chain_count = 4
    c.pole_angle = math.radians(-90); c.use_tail = True
    fr = pb[f'foot.{s}'].constraints.new('COPY_ROTATION'); fr.target = tgt; fr.target_space = fr.owner_space = 'WORLD'
    ik[s] = (tgt, pole)
sc.frame_set(1); bpy.context.view_layer.update()
foot_rest = {s: rig.matrix_world @ bones[f'foot.{s}'].matrix_local for s in ('L', 'R')}
ankle_off = {s: (rig.matrix_world.inverted() @ (rig.matrix_world @ bones[f'lowerleg02.{s}'].tail_local)) for s in ('L', 'R')}

def plant(s, k):
    """World position of foot s on its k-th step."""
    off = 0 if s == 'L' else .5
    tm = (k + .3 - off) * Tc
    lat = (-1 if s == 'L' else 1) * .095   # L foot is on the body's left (MPFB L = character left = world -side)
    return body_at(tm) + side * lat * (1 if s == 'R' else 1)

def foot_state(s, t):
    off = 0 if s == 'L' else .5
    x = t / Tc + off; k = math.floor(x); ph = x - k
    a = plant(s, k)
    if ph < .6:   # stance: heel strike → flat → heel off
        pos = a.copy(); pitch = 0.0
        if ph < .08: pitch = math.radians(14) * (1 - ph / .08)          # toe up at heel strike, rolling flat
        if ph > .45: pitch = -math.radians(28) * ((ph - .45) / .15) ** 1.5   # heel lifts, toe pushes off
        lift = 0.0
    else:         # swing toward the next plant
        u = (ph - .6) / .4; e = u * u * (3 - 2 * u)
        b = plant(s, k + 1); pos = a.lerp(b, e)
        lift = .11 * math.sin(math.pi * min(u * 1.15, 1)) ** 1.2
        pitch = -math.radians(28) * (1 - u) ** 2 + math.radians(14) * max(0, (u - .7) / .3)
    pos = pos + Vector((0, 0, lift))
    return pos, pitch

pelvis_bone = 'root'
LOWER_SIGN = float(os.environ.get('LOWER_SIGN', '1'))
for f in range(1, n + 2):
    t = (f - 1) / fps; sc.frame_set(f)
    base = body_at(t)
    ph = t / Tc
    bob = .022 * math.cos(4 * math.pi * (ph - .3 + .25))            # two bobs per cycle, low at contact
    sway = .022 * math.sin(2 * math.pi * (ph - .3))
    rig.location = base + Vector((0, 0, bob)) + side * sway
    rig.keyframe_insert('location', frame=f)
    rot_y = math.radians(5) * math.sin(2 * math.pi * ph)            # pelvis yaw follows the swing leg
    tilt = math.radians(2.5) * math.sin(2 * math.pi * ph)
    pb[pelvis_bone].rotation_mode = 'XYZ'
    pb[pelvis_bone].rotation_euler = (0, rot_y, tilt)                 # local axes of the MPFB root bone: Y = up the spine
    pb[pelvis_bone].keyframe_insert('rotation_euler', frame=f)
    for s in ('L', 'R'):
        tgt, pole = ik[s]; pos, pitch = foot_state(s, t)
        tgt.location = pos + Vector((0, 0, .085))                     # ankle height above the sole
        R = Matrix.Rotation(heading, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(-heading, 4, 'Z')
        tgt.rotation_euler = (R @ foot_rest[s]).to_euler()
        tgt.keyframe_insert('location', frame=f); tgt.keyframe_insert('rotation_euler', frame=f)
        lat = (-1 if s == 'L' else 1) * .11
        pole.location = base + fwd * .9 + side * lat + Vector((0, 0, .55)); pole.keyframe_insert('location', frame=f)
    # arms: hang them from the A-pose, then swing opposite the legs with a soft elbow
    for s, sg in (('L', 1), ('R', -1)):
        sw = math.radians(16) * math.sin(2 * math.pi * ph + (0 if s == 'R' else math.pi))
        for bn, rx, rz in ((f'upperarm01.{s}', sw, sg * math.radians(40)), (f'lowerarm01.{s}', LOWER_SIGN * (abs(sw) * .35 + math.radians(10)), 0)):
            if not has(bn): continue
            b = pb[bn]; b.rotation_mode = 'QUATERNION'
            Rr = bones[bn].matrix_local.to_3x3()
            delta = Matrix.Rotation(rz, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')   # armature space: Y = forward axis of the rig, X = lateral
            b.rotation_quaternion = (Rr.inverted() @ delta @ Rr).to_quaternion()
            b.keyframe_insert('rotation_quaternion', frame=f)
    for bn, amt in (('spine03', -.5), ('neck01', .35)):   # torso counter-rotates against the pelvis; head steadies
        if has(bn):
            pb[bn].rotation_mode = 'XYZ'; pb[bn].rotation_euler = (0, rot_y * amt, 0); pb[bn].keyframe_insert('rotation_euler', frame=f)
sc.frame_start, sc.frame_end = 1, n
coll = bpy.data.collections.new('handler'); sc.collection.children.link(coll)
for o in list(sc.collection.objects):
    sc.collection.objects.unlink(o); coll.objects.link(o)
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'build', 'human.blend'))
print('HUMAN OK', [o.name for o in coll.objects])

if 'test' in sys.argv:
    cam = bpy.data.objects.new('tc', bpy.data.cameras.new('tc')); coll.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 480, 540
    out = os.path.join(ROOT, 'out', 'human_test'); os.makedirs(out, exist_ok=True)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(13, 10, WK['z']))
    for i, f in enumerate((1, 9, 17)):
        sc.frame_set(f); c = rig.location
        for j, (dx, dy) in enumerate(((5, 0), (0, -5))):
            cam.location = c + Vector((dx, dy, .9)); d = (c + Vector((0, 0, .9))) - cam.location
            cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(out, f'{j}_{f:03d}.png'); bpy.ops.render.render(write_still=True)
