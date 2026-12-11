"""Build the shared world once: facility (architecture, racking, crates, screens, props), hero crate, framed painting.
blender -b -P blender/build_assets.py            → build/facility.blend, build/facility.glb, build/crate.glb
Every shot file links this .blend; three.js loads the GLBs. Same geometry, same materials, same scale."""
import bpy, bmesh, math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, cdoc; importlib.reload(cdoc)
from cdoc import *
from mathutils import Vector

B = SPEC['building']; CR = SPEC['crate']
OUT = os.path.join(ROOT, 'build'); os.makedirs(OUT, exist_ok=True)
ASSET_DIR = os.path.join(ROOT, 'assets')
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ───────────── materials (shared names: three.js keys off these) ─────────────
MAT = dict(
    conc_ext=pbr('conc_ext', 'ambientcg/Concrete031', scale=1, normal_strength=.9, bump=.15, val=1.35, sat=.55,
                 grime=dict(ground=.35, streak=.35, z0=0, z1=1.4, dark=(.62, .6, .57))),
    conc_int=pbr('conc_int', 'ambientcg/Concrete031', scale=1, normal_strength=.7, val=1.15, sat=.55),
    conc_soffit=pbr('conc_soffit', 'ambientcg/Concrete030', scale=1, normal_strength=.6, val=1.05, sat=.5),
    floor=pbr('floor', 'polyhaven/texture/hangar_concrete_floor', scale=1, rough_mul=.55, rough_add=.02, normal_strength=.5, sat=.7, val=1.05),
    paving=pbr('paving', 'ambientcg/Concrete034', scale=1, normal_strength=.8, rough_mul=1.0, val=.95, sat=.6,
               grime=dict(ground=0, streak=.25, z0=-1, z1=0, dark=(.8, .8, .78))),
    asphalt=pbr('asphalt', 'ambientcg/Asphalt031', scale=1, normal_strength=1, val=.5, sat=.6),
    gravel=pbr('gravel', 'ambientcg/Gravel043', scale=1, normal_strength=1.2),
    steel=pbr('steel_powder', None, color=(.030, .033, .037), rough=.42, bump=.08),       # anthracite powder coat (RAL 7016)
    galv=pbr('steel_galv', None, color=(.34, .35, .36), rough=.32, metal=1.0, bump=.04),
    alu=pbr('alu_anod', None, color=(.62, .62, .63), rough=.28, metal=1.0),
    rubber=pbr('rubber', None, color=(.018, .018, .02), rough=.7),
    glass=glass('glass_dark', tint=(.55, .6, .6), rough=.01),
    glass_clear=glass('glass_clear', tint=(.92, .95, .95), rough=.005),
    ply=pbr('plywood', 'polyhaven/texture/plywood', scale=1, normal_strength=.8, rough_mul=1.05, val=1.45, sat=.75),
    pine=pbr('pine', 'ambientcg/Wood087', scale=1, normal_strength=.9, sat=.8, val=1.15),
    foam=pbr('pe_foam', None, color=(.40, .42, .42), rough=.75, bump=.35, sheen=.25),
    yellow=pbr('line_yellow', None, color=(.72, .48, .02), rough=.55, bump=.05),
    gold=pbr('gilt', 'ambientcg/Metal034', scale=1, rough_add=.30, rough_mul=1.3, sat=.7, val=.78),
    led=emissive('led_4000', SPEC['light']['interior_kelvin'], 60),
    led_dim=emissive('led_panel', SPEC['light']['interior_kelvin'], 4),
    shutter=pbr('shutter_alu', None, color=(.42, .43, .44), rough=.38, metal=1.0, bump=.03),
    paper=pbr('label_paper', None, color=(.78, .77, .72), rough=.85),
    ink=pbr('stencil_ink', None, color=(.025, .025, .025), rough=.6),
)

def tag(o, **kv):
    for k, v in kv.items(): o[k] = v
    return o

# ───────────── facility ─────────────
F = collection('facility'); ARCH = collection('arch', F); PROPS = collection('props', F)
X, Y, Z = B['size']; t = B['wall']; top = B['roof_z'] + B['parapet']
uv_c = 2.4   # concrete texture tile in metres (formwork panel ≈ 2.4 m)

def wbox(n, lo, hi, m='conc_ext', bev=.012, c=ARCH, uv=uv_c):
    return box(n, lo, hi, MAT[m], bevel=bev, segs=2, coll=c, uv=uv)

# south facade (y 0..t) with loading bay, entry, ribbon window
lb, en, rb = B['loading_bay'], B['entry'], B['ribbon']
sz = B['slab_z']
segs = [((0, 0, 0), (lb['x'][0], t, top)), ((lb['x'][0], 0, lb['h']), (lb['x'][1], t, top)),
        ((lb['x'][1], 0, 0), (en['x'][0], t, top)), ((en['x'][0], 0, en['h']), (en['x'][1], t, top)),
        ((en['x'][1], 0, 0), (X, t, rb['z'][0])), ((en['x'][1], 0, rb['z'][0]), (rb['x'][0], t, rb['z'][1])),
        ((rb['x'][1], 0, rb['z'][0]), (X, t, rb['z'][1])), ((en['x'][1], 0, rb['z'][1]), (X, t, top))]
walls = [wbox(f'south_{i}', a, b) for i, (a, b) in enumerate(segs)]
walls += [wbox('north', (0, Y - t, 0), (X, Y, top)), wbox('west', (0, t, 0), (t, Y - t, top)), wbox('east', (X - t, t, 0), (X, Y - t, top))]
# shadow-gap reveal at the floor line, cut into every exterior wall (30 mm × 25 mm)
cut = box('reveal_cut', (-1, -1, sz - .015), (X + 1, Y + 1, sz + .015), uv=0)
inner = box('reveal_keep', (.025, .025, sz - 1), (X - .025, Y - .025, sz + 1), uv=0)
bm_ = cut.modifiers.new('k', 'BOOLEAN'); bm_.operation = 'DIFFERENCE'; bm_.object = inner; bm_.solver = 'EXACT'
apply_mods(cut); bpy.data.objects.remove(inner)
for w in walls:
    m = w.modifiers.new('reveal', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cut; m.solver = 'EXACT'
    w.modifiers.move(len(w.modifiers) - 1, 0)
bpy.data.objects.remove(cut)
# coping (folded anthracite aluminium) and roof
box('coping', (-.02, -.02, top), (X + .02, Y + .02, top + .035), MAT['steel'], bevel=.004, coll=ARCH)
wbox('roof', (t, t, B['roof_z']), (X - t, Y - t, B['roof_z'] + .4), 'conc_soffit', bev=0)
# loading bay recess: reveals, soffit, roller shutter, bumpers, dock levellers
rd = lb['recess']
wbox('bay_soffit', (lb['x'][0], t, lb['h']), (lb['x'][1], rd, lb['h'] + .3), 'conc_soffit')
wbox('bay_rev_l', (lb['x'][0] - .3, t, 0), (lb['x'][0], rd, lb['h']), 'conc_ext')
wbox('bay_rev_r', (lb['x'][1], t, 0), (lb['x'][1] + .3, rd, lb['h']), 'conc_ext')
# shutter: ribbed slats (80 mm pitch) as one mesh
me = bpy.data.meshes.new('shutter'); bm = bmesh.new()
for i in range(int(lb['h'] / .08)):
    z0 = i * .08
    r = bmesh.ops.create_cube(bm, size=1)['verts']
    for v in r: v.co = Vector((v.co.x * (lb['x'][1] - lb['x'][0]) + sum(lb['x']) / 2, v.co.y * .018 + rd + .03 + (.006 if i % 2 else 0), v.co.z * .072 + z0 + .04))
bm.to_mesh(me); bm.free()
sh = bpy.data.objects.new('shutter', me); ARCH.objects.link(sh); sh.data.materials.append(MAT['shutter']); world_uv(sh, 1); add_bevel(sh, .006, 2)
box('shutter_guide_l', (lb['x'][0] - .02, rd - .02, 0), (lb['x'][0] + .1, rd + .12, lb['h']), MAT['steel'], .004, coll=ARCH)
box('shutter_guide_r', (lb['x'][1] - .1, rd - .02, 0), (lb['x'][1] + .02, rd + .12, lb['h']), MAT['steel'], .004, coll=ARCH)
for x in (lb['x'][0] + .35, lb['x'][1] - .6):
    box(f'bumper_{x:.0f}', (x, .0, .55), (x + .25, .12, .95), MAT['rubber'], .02, coll=ARCH)
# entry recess, glazed door, steel canopy
er = en['recess']
wbox('entry_rev_l', (en['x'][0] - .3, t, 0), (en['x'][0], er, en['h'])); wbox('entry_rev_r', (en['x'][1], t, 0), (en['x'][1] + .3, er, en['h']))
wbox('entry_soffit', (en['x'][0], t, en['h']), (en['x'][1], er, en['h'] + .3), 'conc_soffit')
box('entry_glass', (en['x'][0] + .06, er - .02, .0), (en['x'][1] - .06, er, en['h'] - .06), MAT['glass'], coll=ARCH, uv=0)
for x in (en['x'][0], sum(en['x']) / 2 - .03, en['x'][1] - .06):
    box(f'entry_mull_{x:.1f}', (x, er - .06, 0), (x + .06, er + .02, en['h']), MAT['steel'], .004, coll=ARCH)
box('entry_transom', (en['x'][0], er - .06, en['h'] - .06), (en['x'][1], er + .02, en['h']), MAT['steel'], .004, coll=ARCH)
cx0, cx1, cz, cd = en['canopy']
box('canopy', (cx0, -cd, cz), (cx1, t, cz + .14), MAT['steel'], .006, coll=ARCH)
box('canopy_light', (cx0 + .4, -cd + .25, cz - .005), (cx1 - .4, -cd + .33, cz), MAT['led_dim'], coll=ARCH, uv=0)
# ribbon window: dark glass set deep, slim mullions every 2.3 m
box('ribbon_glass', (rb['x'][0], .26, rb['z'][0]), (rb['x'][1], .28, rb['z'][1]), MAT['glass'], coll=ARCH, uv=0)
x = rb['x'][0]
while x < rb['x'][1] - .1:
    box(f'rib_m{x:.0f}', (x, .2, rb['z'][0]), (x + .05, .3, rb['z'][1]), MAT['steel'], .003, coll=ARCH); x += 2.3
box('rib_sill', (rb['x'][0], -.03, rb['z'][0] - .03), (rb['x'][1], .3, rb['z'][0]), MAT['steel'], .004, coll=ARCH)
# west facade services: air handling units on a plinth, louvre
for i, yy in enumerate((6.0, 8.4)):
    r = import_gltf('exterior_aircon_unit', name=f'ac_{i}', collection=PROPS); r.location = (-.55, yy, .3); r.rotation_euler = (0, 0, math.radians(-90)); r.scale = (1.4, 1.4, 1.4)
box('ac_plinth', (-1.2, 5.0, 0), (0, 9.8, .3), MAT['conc_int'], .01, coll=ARCH)
lou = box('louvre', (-.02, 12.0, 2.0), (0.01, 15.0, 3.6), MAT['steel'], coll=ARCH)
# security fittings
for i, (p, rz) in enumerate([((.25, -.05, 4.2), -135), ((X - .25, -.05, 4.2), -45), ((9.4, -.05, 5.6), -90)]):
    r = import_gltf('security_camera_02', name=f'cctv_{i}', collection=PROPS); r.location = p; r.rotation_euler = (0, 0, math.radians(rz)); r.scale = (2, 2, 2)
for i, xx in enumerate((cx0 - .6, lb['x'][0] + 3)):
    r = import_gltf('security_light', name=f'seclight_{i}', collection=PROPS); r.location = (xx, -.02, 4.9 if i else 3.9); r.rotation_euler = (0, 0, 0)

# ───────────── site ─────────────
S = collection('site', F)
ground = box('asphalt', (-700, -700, -.25), (700, 700, -.01), MAT['asphalt'], coll=S, uv=3.0)
box('pavement', (-6, -3.0, -.02), (X + 6, 0, .12), MAT['paving'], .015, coll=S, uv=2.0)
box('gravel_west', (-1.2, 0, -.02), (0, Y + 2, .05), MAT['gravel'], coll=S, uv=1.2)
box('kerb', (-6, -3.15, -.02), (X + 6, -3.0, .15), MAT['paving'], .02, coll=S, uv=1.0)
box('dock_apron', (lb['x'][0] - 1, -9, -.02), (lb['x'][1] + 1, -3.15, .0), MAT['paving'], coll=S, uv=3.0)   # concrete apron in the asphalt
for i in range(4):   # yellow bay lines on the apron
    box(f'bay_line_{i}', (lb['x'][0] - .9 + i * 2.6, -8.6, 0), (lb['x'][0] - .78 + i * 2.6, -3.4, .003), MAT['yellow'], coll=S, uv=0)
for xx in (lb['x'][0] - .5, lb['x'][1] + .3, en['x'][0] - .6, en['x'][1] + .45):   # steel bollards
    c = bpy.ops.mesh.primitive_cylinder_add(radius=.11, depth=1.1, location=(xx, -2.3, .55), vertices=32)
    o = bpy.context.object; o.name = 'bollard'; o.data.materials.append(MAT['steel']); add_bevel(o, .02, 3)
    for cc in o.users_collection: cc.objects.unlink(o)
    S.objects.link(o)
# perimeter fence: 2.4 m vertical bars, posts every 2.5 m, a gap for the access road
def fence(x0, x1, y):
    bar = box('fence_bar', (x0, y - .0125, .1), (x0 + .025, y + .0125, 2.4), MAT['steel'], coll=S, uv=0)
    a = bar.modifiers.new('a', 'ARRAY'); a.count = int((x1 - x0) / .12); a.relative_offset_displace = (0, 0, 0); a.use_relative_offset = False
    a.use_constant_offset = True; a.constant_offset_displace = (.12, 0, 0)
    for r, (z0, z1) in enumerate(((.25, .31), (2.18, 2.24))):
        box(f'fence_rail{r}', (x0, y - .03, z0), (x1, y + .03, z1), MAT['steel'], .004, coll=S, uv=0)
    xx = x0
    while xx <= x1:
        box('fence_post', (xx - .05, y - .05, 0), (xx + .05, y + .05, 2.5), MAT['steel'], .006, coll=S, uv=0); xx += 2.5
fence(-60, -1.5, -34.0); fence(11.5, 70, -34.0)
for i in range(26):   # planting strip along the site edge: shrubs (Poly Haven) at varied scale
    r = import_gltf(random.choice(['shrub_02', 'shrub_04']), name=f'shrub_{i}', collection=S)
    r.location = (random.uniform(-45, 70), random.uniform(-33.6, -32.2), 0)
    r.rotation_euler = (0, 0, random.uniform(0, 6.3)); s_ = random.uniform(.9, 1.5); r.scale = (s_, s_, s_)
box('verge', (-60, -34.0, -.02), (70, -31.8, .04), pbr('grass_soil', 'ambientcg/Gravel043', scale=1, val=.55, sat=.4, tint=(.75, .8, .62)), coll=S, uv=1.5)
# an industrial estate on the horizon: low sheds at 120–260 m, softened by the mist pass (keeps the horizon from being the edge of a plane)
for i in range(16):
    a_ = random.uniform(-.3, 3.45); rr = random.uniform(120, 260)
    x0, y0 = 18 + math.cos(a_) * rr * 1.2, 8 + math.sin(a_) * rr
    w_, d_, h_ = random.uniform(25, 60), random.uniform(15, 35), random.uniform(7, 14)
    box(f'far_{i}', (x0, y0, 0), (x0 + w_, y0 + d_, h_), random.choice([MAT['conc_soffit'], MAT['steel'], MAT['shutter']]), coll=S, uv=6)

# ───────────── interior ─────────────
I = collection('interior', F)
box('slab_ground', (t, t, -.2), (X - t, Y - t, 0), MAT['floor'], coll=I, uv=3.0)
st = B['slab_t']
box('slab_first_under', (t, t, sz), (X - t, Y - t, sz + st - .02), MAT['conc_soffit'], coll=I, uv=uv_c)
box('slab_first_top', (t, t, sz + st - .02), (X - t, Y - t, sz + st), MAT['floor'], coll=I, uv=3.0)
box('ceiling_upper', (t, t, B['roof_z'] - .01), (X - t, Y - t, B['roof_z']), MAT['conc_soffit'], coll=I, uv=uv_c)
Z_ = B['zones']
# partitions: dock | studio | hall (ground), viewing room glass (upper)
pw = .25
def wall_with_door(n, axis, at, a0, a1, z0, z1, door=None, m='conc_int'):
    parts = []
    def seg(b0, b1, zz0, zz1):
        lo, hi = ((at - pw / 2, b0, zz0), (at + pw / 2, b1, zz1)) if axis == 'x' else ((b0, at - pw / 2, zz0), (b1, at + pw / 2, zz1))
        parts.append(wbox(f'{n}_{len(parts)}', lo, hi, m, c=I))
    if door:
        d0, d1, dh = door; seg(a0, d0, z0, z1); seg(d1, a1, z0, z1); seg(d0, d1, z0 + dh, z1)
    else: seg(a0, a1, z0, z1)
    return parts
wall_with_door('p_dock_hall', 'x', 10, t, 8, 0, sz, (2.2, 6.2, 4.2))
wall_with_door('p_studio_hall', 'x', 10, 8, Y - t, 0, sz, (13.6, 15.2, 2.7))
wall_with_door('p_dock_studio', 'y', 8, t, 10 - pw / 2, 0, sz, (6.4, 8.0, 2.7))
# upper: glass viewing wall between viewing room and racks, steel posts
box('view_glass', (10 - .012, 2, sz + st), (10 + .012, Y - 2, B['roof_z']), MAT['glass_clear'], coll=I, uv=0)
yy = 2
while yy <= Y - 2 + .01:
    box('view_post', (10 - .04, yy - .04, sz + st), (10 + .04, yy + .04, B['roof_z']), MAT['steel'], .004, coll=I, uv=0); yy += 3.2
wbox('view_end_a', (10 - pw / 2, t, sz + st), (10 + pw / 2, 2, B['roof_z']), 'conc_int', c=I)
wbox('view_end_b', (10 - pw / 2, Y - 2, sz + st), (10 + pw / 2, Y - t, B['roof_z']), 'conc_int', c=I)
# stair/void edge rail on the upper floor is omitted: the slab is continuous over the hall.

# light fixtures: suspended linear LEDs (housing + emissive diffuser), on a 2.4 m grid
def linear_light(n, x, y, z, L=1.5, along='x', coll=I):
    if along == 'x': lo, hi = (x - L / 2, y - .035, z), (x + L / 2, y + .035, z + .05)
    else: lo, hi = (x - .035, y - L / 2, z), (x + .035, y + L / 2, z + .05)
    h = box(n, lo, hi, MAT['alu'], .006, coll=coll, uv=0)
    d = box(n + '_diff', (lo[0] + .008, lo[1] + .008, z - .004), (hi[0] - .008, hi[1] - .008, z), MAT['led'], coll=coll, uv=0)
    return h, d
for zz, zone in ((sz - .55, 'hall'), (B['roof_z'] - .5, 'racks')):
    xx = 11.6
    while xx < X - 1:
        for y in (B['aisle']['y'][0] + .3, B['aisle']['y'][1] - .3) if zone == 'hall' else (12.0, 13.3 + .0):
            linear_light(f'led_{zone}', xx, y, zz)
        if zone == 'hall':
            for y in (5.4, 8.4, 14.8, 17.6):
                linear_light(f'led_{zone}', xx, y, zz)
        xx += 2.4
for yy in [1.6 + 2.4 * k for k in range(9)]:   # racks floor: two LED rows down the handling aisle (x 12.2–14.4)
    for xx in (12.6, 13.9): linear_light('led_racks_aisle', xx, yy, B['roof_z'] - .45, L=1.5, along='y')
for x0, y0 in ((3, 3), (7, 3), (3, 6), (7, 6), (3, 11), (7, 11), (3, 15), (7, 15), (3, 19), (7, 19)):
    linear_light('led_ground_rooms', x0, y0, sz - .45, L=1.2, along='y')
for x0, y0 in ((3, 4), (7, 4), (3, 9), (7, 9), (3, 14), (7, 14), (3, 18), (7, 18)):
    linear_light('led_view', x0, y0, B['roof_z'] - .4, L=1.2, along='y')
# services: a galvanised rectangular supply duct along the hall ceiling, with hangers every 3 m
box('duct', (10.4, 15.9, sz - .95), (X - .6, 16.5, sz - .55), MAT['galv'], .01, coll=I, uv=1)
xx = 11
while xx < X - 1:
    box('duct_hanger', (xx, 16.18, sz - .55), (xx + .02, 16.22, sz), MAT['galv'], coll=I, uv=0); xx += 3

# ───────────── racking + crates (ground hall) ─────────────
R = collection('racking', F); C = collection('crates', F)
up_w, up_d = .09, .07
def rack_row(y0, y1, x0=11.0, x1=35.0, bay=2.7, levels=(.14, 1.85, 3.55)):
    xx = x0; n = 0
    while xx <= x1 + .01:
        for yy in (y0, y1 - up_d):
            box('upright', (xx, yy, 0), (xx + up_w, yy + up_d, 4.4), MAT['steel'], .006, coll=R, uv=0)
        for k in range(5):   # frame bracing
            box('brace', (xx + .02, y0, .35 + k * .85), (xx + .06, y1, .38 + k * .85), MAT['steel'], .003, coll=R, uv=0)
        box('footplate', (xx - .03, y0 - .02, 0), (xx + up_w + .03, y1 + .02, .012), MAT['galv'], .002, coll=R, uv=0)
        if xx + bay <= x1 + .01:
            for lv in levels[1:]:
                for yy in (y0, y1 - .05):
                    box('beam', (xx + up_w, yy, lv - .12), (xx + bay, yy + .05, lv), MAT['steel'], .005, coll=R, uv=0)
                box('deck', (xx + up_w, y0, lv), (xx + bay, y1, lv + .02), MAT['galv'], .002, coll=R, uv=0)
            for lv in levels:
                fill_bay(xx + up_w + .05, xx + bay - .05, y0 + .05, y1 - .05, lv + .02)
        xx += bay; n += 1

CRATE_TYPES = [(1.10, .38, 1.05), (.85, .34, .80), (1.62, .46, 1.30), (.62, .30, .58), (1.30, .42, 1.15), (.70, .70, .70)]
_crate_meshes = {}
def crate_mesh(dims):
    """Linked-duplicate source per crate type: plywood shell + pine battens + skids, bevelled, world UVs."""
    if dims in _crate_meshes: return _crate_meshes[dims]
    w, d, h = dims; bw, bt = CR['batten']
    parts = [box('c_shell', (0, 0, .07), (w, d, h), MAT['ply'], .004, uv=1.2)]
    for y0 in (-bt, d):   # battens on both big faces: perimeter + one mid rail
        y1 = y0 + bt
        parts += [box('c_b', (0, y0, .07), (w, y1, .07 + bw), MAT['pine'], .003, uv=1),
                  box('c_b', (0, y0, h - bw), (w, y1, h), MAT['pine'], .003, uv=1),
                  box('c_b', (0, y0, .07 + bw), (bw, y1, h - bw), MAT['pine'], .003, uv=1),
                  box('c_b', (w - bw, y0, .07 + bw), (w, y1, h - bw), MAT['pine'], .003, uv=1)]
        if h > .7: parts.append(box('c_b', (bw, y0, (h + .07) / 2 - bw / 2), (w - bw, y1, (h + .07) / 2 + bw / 2), MAT['pine'], .003, uv=1))
    for x0 in (.08, w - .17):
        parts.append(box('c_skid', (x0, -bt, 0), (x0 + .09, d + bt, .07), MAT['pine'], .004, uv=1))
    # paper consignment label on one face (blank print lines, nothing legible)
    if w > .6:
        parts.append(box('c_label', (bw + .06, -bt - .002, h - bw - .22), (bw + .27, -bt, h - bw - .06), MAT['paper'], uv=0))
        for k in range(4):
            parts.append(box('c_ink', (bw + .08, -bt - .003, h - bw - .2 + k * .03), (bw + .08 + .17 * (1 - k * .18), -bt - .002, h - bw - .19 + k * .03), MAT['ink'], uv=0))
    o = join(parts, f'crate_{w:.2f}x{d:.2f}x{h:.2f}')
    me = o.data; bpy.data.objects.remove(o); _crate_meshes[dims] = me
    return me

def place_crate(dims, x, y, z, rot=0, coll=None):
    o = bpy.data.objects.new('crate', crate_mesh(dims)); (coll or C).objects.link(o)
    o.location = (x, y, z); o.rotation_euler = (0, 0, rot); return o

def fill_bay(x0, x1, y0, y1, z):
    """Crates stand on edge, faces to the aisle, packed with small gaps — how painting crates are stored."""
    xx = x0
    while True:
        dims = random.choice(CRATE_TYPES)
        if dims[2] > 1.6: continue
        w, d, h = dims
        if xx + w > x1: break
        if random.random() < .12: xx += w * .5; continue   # an empty slot here and there
        yy = y0 + random.uniform(0, max(y1 - y0 - d - .05, 0)) * .3
        place_crate(dims, xx, yy, z); xx += w + random.uniform(.03, .1)

for (a, b) in B['rack_rows']: rack_row(a, b)
# main aisle floor lines
for yy in B['aisle']['y']:
    box('aisle_line', (B['aisle']['x'][0], yy - .05, 0), (B['aisle']['x'][1], yy + .05, .002), MAT['yellow'], coll=I, uv=0)
# a few crates staged in the aisle-end bay (pallet zone) for depth
for i, (x, y) in enumerate([(33.2, 10.6), (34.2, 11.5)]):
    place_crate(CRATE_TYPES[i * 2], x, y, 0, rot=math.radians(90 if i else 0))

# ───────────── upper floor: painting screens ─────────────
U = collection('screens', F)
SC = B['screens']; zf = sz + st
mesh_mat = bpy.data.materials.new('steel_mesh'); mesh_mat.use_nodes = True
nt = mesh_mat.node_tree; P = nt.nodes['Principled BSDF']
P.inputs['Base Color'].default_value = (.03, .033, .037, 1); P.inputs['Roughness'].default_value = .45
tc = nt.nodes.new('ShaderNodeUVMap'); br = nt.nodes.new('ShaderNodeTexBrick')
br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .006; br.offset = 0; br.squash = 1
br.inputs['Brick Width'].default_value = .05; br.inputs['Row Height'].default_value = .05; br.inputs['Mortar Smooth'].default_value = 0
nt.links.new(tc.outputs['UV'], br.inputs['Vector'])
tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(br.outputs['Fac'], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(P.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
mesh_mat.surface_render_method = 'DITHERED'
small = []
for s in range(6):
    f = os.path.join(ASSET_DIR, f'painting_coast_{s + 1}_albedo.jpg')
    if os.path.exists(f): small.append(f)
def apply_scale(o):
    with bpy.context.temp_override(object=o, active_object=o, selected_editable_objects=[o]):
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

def framed(name, w, h, img, coll, depth=.05, fw=.06, gilt=False):
    """Framed picture for the racks: profiled frame (curve bevel) + canvas with its image. Built flat (XY), stood up by its root."""
    cv = pbr(f'canvas_{name}', None, color=(.5, .5, .5), rough=.6)
    if img:
        nt = cv.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(img, check_existing=True)
        nt.links.new(nt.nodes.new('ShaderNodeUVMap').outputs['UV'], im.inputs[0]); nt.links.new(im.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color'])
    bpy.ops.mesh.primitive_plane_add(size=1); c = bpy.context.object; c.name = name + '_canvas'; c.scale = (w, h, 1)
    c.data.materials.append(cv)
    for cc in c.users_collection: cc.objects.unlink(c)
    coll.objects.link(c); apply_scale(c)
    fr = frame_curve(name + '_frame', w, h, fw, depth, MAT['gold'] if gilt else random.choice([MAT['steel'], MAT['pine'], MAT['alu']]), coll, simple=not gilt)
    fr.location.z = -.02
    root = bpy.data.objects.new(name, None); coll.objects.link(root); c.parent = root; fr.parent = root
    root.rotation_euler = (math.radians(90), 0, 0)
    return root

def frame_curve(name, w, h, fw, fd, mat, coll, simple=False):
    """Moulding swept around the picture rectangle with mitred corners: a profile curve as the bevel object."""
    prof = [(0, .55), (.06, .62), (.10, 1.0), (.16, .98), (.22, .80), (.30, .78), (.36, .9), (.46, .95), (.60, .70),
            (.70, .66), (.82, .86), (.92, .92), (1.0, .70), (1.0, 0), (0, 0)] if not simple else \
           [(0, .7), (.15, 1), (.85, 1), (1, .6), (1, 0), (0, 0)]
    pc = bpy.data.curves.new(name + '_prof', 'CURVE'); pc.dimensions = '2D'
    sp = pc.splines.new('POLY'); sp.points.add(len(prof) - 1)
    for i, (a, b) in enumerate(prof): sp.points[i].co = (a * fw, b * fd, 0, 1)
    sp.use_cyclic_u = True
    po = bpy.data.objects.new(name + '_prof', pc); coll.objects.link(po)
    pth = bpy.data.curves.new(name, 'CURVE'); pth.dimensions = '3D'
    s2 = pth.splines.new('POLY'); s2.points.add(3)
    for i, (x, y) in enumerate([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]): s2.points[i].co = (x, y, 0, 1)
    s2.use_cyclic_u = True
    pth.bevel_mode = 'OBJECT'; pth.bevel_object = po; pth.use_fill_caps = False
    fo = bpy.data.objects.new(name, pth); coll.objects.link(fo)
    fo.data.materials.append(mat)
    # to mesh so it bevels/exports like everything else
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(fo.evaluated_get(dg))
    bpy.data.objects.remove(fo); bpy.data.objects.remove(po)
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    for p in o.data.polygons: p.use_smooth = True
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    world_uv(o, .5)
    return o

for i in range(SC['n']):
    y = SC['y0'] + i * SC['pitch']
    if y > Y - 1.2: break
    pull = 0.0
    if i in (19, 20): continue   # leave a gap where a screen is pulled out (below)
    xs0, xs1 = SC['x'][0], SC['x'][0] + 4.0
    for (a0, a1) in ((xs0, xs1), (xs1 + .3, xs1 + 4.3)):
        box('screen_frame_t', (a0, y - .02, zf + SC['h'] - .05), (a1, y + .02, zf + SC['h']), MAT['steel'], .004, coll=U, uv=0)
        box('screen_frame_b', (a0, y - .02, zf + .12), (a1, y + .02, zf + .17), MAT['steel'], .004, coll=U, uv=0)
        box('screen_frame_l', (a0, y - .02, zf + .12), (a0 + .05, y + .02, zf + SC['h']), MAT['steel'], .004, coll=U, uv=0)
        box('screen_frame_r', (a1 - .05, y - .02, zf + .12), (a1, y + .02, zf + SC['h']), MAT['steel'], .004, coll=U, uv=0)
        m = box('screen_mesh', (a0 + .05, y - .002, zf + .17), (a1 - .05, y + .002, zf + SC['h'] - .05), mesh_mat, coll=U, uv=1)
    box('screen_track', (xs0 - .1, y - .04, B['roof_z'] - .06), (xs1 + 4.4, y + .04, B['roof_z']), MAT['galv'], .004, coll=U, uv=0)
    box('screen_hanger', (xs0 + .1, y - .015, zf + SC['h']), (xs0 + .14, y + .015, B['roof_z'] - .06), MAT['galv'], coll=U, uv=0)
# the pulled-out screen, with pictures on it, into the aisle
y = SC['y0'] + 19.5 * SC['pitch']; a0, a1 = 10.9, 14.9
for nm, lo, hi in (('t', (a0, y - .02, zf + SC['h'] - .05), (a1, y + .02, zf + SC['h'])), ('b', (a0, y - .02, zf + .12), (a1, y + .02, zf + .17)),
                   ('l', (a0, y - .02, zf + .12), (a0 + .05, y + .02, zf + SC['h'])), ('r', (a1 - .05, y - .02, zf + .12), (a1, y + .02, zf + SC['h']))):
    box('screen_out_' + nm, lo, hi, MAT['steel'], .004, coll=U, uv=0)
box('screen_out_mesh', (a0 + .05, y - .002, zf + .17), (a1 - .05, y + .002, zf + SC['h'] - .05), mesh_mat, coll=U, uv=1)
for k, (px, pz, pw_, ph) in enumerate([(11.7, 6.9, .9, .7), (13.15, 7.15, 1.2, 1.4), (14.2, 6.6, .5, .6)]):
    if small:
        c = framed(f'rack_pic_{k}', pw_, ph, small[k % len(small)], U, gilt=(k == 1)); c.location = (px, y - .06, pz)
# conservation studio and dock dressing (props from Poly Haven at true scale)
for i, (nme, p, rz, s) in enumerate([('industrial_storage_cart', (2.4, 18.6, 0), 30, 1), ('cardboard_box_01', (8.6, 20.6, 0), 10, 1.6),
                                     ('hand_truck', (8.8, 2.6, 0), 200, 1), ('korean_fire_extinguisher_01', (9.7, 1.0, 0), 180, 1),
                                     ('fire_alarm', (9.86, 1.0, 1.45), -90, 1.2), ('utility_box_01', (.45, 3.0, 1.1), 90, 1.5),
                                     ('power_box_01', (.45, 12.0, 1.0), 90, 1.4), ('security_camera_02', (9.8, .6, 4.5), -150, 2.0)]):
    r = import_gltf(nme, name=f'{nme}_{i}', collection=PROPS); r.location = p; r.rotation_euler = (0, 0, math.radians(rz)); r.scale = (s, s, s)
# conservation table (steel frame, solid top) and an easel for the hero painting
box('table_top', (1.4, 10.6, .88), (4.4, 12.0, .92), pbr('table_top', None, color=(.34, .34, .33), rough=.55), .006, coll=PROPS, uv=0)
for (x, y) in ((1.5, 10.7), (4.25, 10.7), (1.5, 11.85), (4.25, 11.85)):
    box('table_leg', (x, y, 0), (x + .05, y + .05, .88), MAT['steel'], .004, coll=PROPS, uv=0)
box('easel_post_l', (4.25, 14.06, 0), (4.31, 14.12, 2.3), MAT['steel'], .006, coll=PROPS, uv=0)
box('easel_post_r', (5.69, 14.06, 0), (5.75, 14.12, 2.3), MAT['steel'], .006, coll=PROPS, uv=0)
box('easel_ledge', (4.2, 13.92, .80), (5.8, 14.14, .84), MAT['steel'], .004, coll=PROPS, uv=0)
box('easel_top', (4.2, 14.06, 2.2), (5.8, 14.12, 2.25), MAT['steel'], .004, coll=PROPS, uv=0)
# the raking light used to examine paint surfaces: a low LED bar on a stand, to the left of the easel
box('rake_stand', (3.35, 13.55, 0), (3.40, 13.60, 1.2), MAT['steel'], .004, coll=PROPS, uv=0)
box('rake_head', (3.28, 13.45, 1.18), (3.50, 13.72, 1.30), MAT['alu'], .008, coll=PROPS, uv=0)

# ───────────── hero painting + hero crate (also exported for three.js) ─────────────
HERO = collection('hero', F)
pw_, ph_ = CR['painting']; fw, fd = CR['frame']
def hero_painting(name, loc, coll, displace=False):
    alb = os.path.join(ASSET_DIR, 'painting_coast_7_albedo.jpg'); hgt = os.path.join(ASSET_DIR, 'painting_coast_7_height.png')
    m = bpy.data.materials.get('canvas_hero')
    if not m:
        m = bpy.data.materials.new('canvas_hero'); m.use_nodes = True; nt = m.node_tree; P = nt.nodes['Principled BSDF']; L = nt.links
        uvn = nt.nodes.new('ShaderNodeUVMap')
        a = nt.nodes.new('ShaderNodeTexImage'); a.image = bpy.data.images.load(alb, check_existing=True); L.new(uvn.outputs[0], a.inputs[0])
        L.new(a.outputs[0], P.inputs['Base Color'])
        hh = nt.nodes.new('ShaderNodeTexImage'); hh.image = bpy.data.images.load(hgt, check_existing=True); hh.image.colorspace_settings.name = 'Non-Color'
        hh.interpolation = 'Cubic'; L.new(uvn.outputs[0], hh.inputs[0])
        # varnished oil: low roughness on the ridges, a little higher in the hollows
        rr = nt.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = .42; rr.inputs['To Max'].default_value = .22
        L.new(hh.outputs[0], rr.inputs['Value']); L.new(rr.outputs[0], P.inputs['Roughness'])
        # canvas weave (linen normal map, ~1 mm threads) under the paint height
        lin = maps_for('polyhaven/texture/rough_linen')
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (pw_ / .12, ph_ / .12, 1); L.new(uvn.outputs[0], mp.inputs[0])
        ln = nt.nodes.new('ShaderNodeTexImage'); ln.image = bpy.data.images.load(lin['normal'], check_existing=True); ln.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs[0], ln.inputs[0])
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .8; L.new(ln.outputs[0], nm.inputs['Color'])
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .9; b.inputs['Distance'].default_value = .0012
        L.new(hh.outputs[0], b.inputs['Height']); L.new(nm.outputs[0], b.inputs['Normal']); L.new(b.outputs[0], P.inputs['Normal'])
        P.inputs['Coat Weight'].default_value = .25; P.inputs['Coat Roughness'].default_value = .18
        if displace:
            dsp = nt.nodes.new('ShaderNodeDisplacement'); dsp.inputs['Scale'].default_value = .0016; dsp.inputs['Midlevel'].default_value = 0
            L.new(hh.outputs[0], dsp.inputs['Height']); L.new(dsp.outputs[0], nt.nodes['Material Output'].inputs['Displacement'])
            m.displacement_method = 'BOTH'
    bpy.ops.mesh.primitive_plane_add(size=1); c = bpy.context.object; c.name = name + '_canvas'; c.scale = (pw_, ph_, 1)
    c.data.materials.append(m)
    for cc in c.users_collection: cc.objects.unlink(c)
    coll.objects.link(c)
    apply_scale(c)
    fr = frame_curve(name + '_frame', pw_, ph_, fw, fd, MAT['gold'], coll)
    fr.location.z = -.03
    # stretcher sides (the canvas wrapped around a 2 cm bar), behind the frame lip
    root = bpy.data.objects.new(name, None); coll.objects.link(root)
    c.parent = root; fr.parent = root; c.location.z = .0
    root.location = loc
    return root, c, fr

# easel painting (studio): faces -Y, centre (5, 14.0, 1.35)
root, canvas, frame = hero_painting('hero_easel', (5.0, 13.995, 1.35), HERO, displace=True)
root.rotation_euler = (math.radians(90), 0, 0)
canvas['macro'] = 1

# hero crate (dock), exploded in s4 — every part its own object with an explode vector and order
CRT = collection('hero_crate', F)
W_, D_, H_ = CR['outer']; ply = CR['ply']; bw, bt = CR['batten']; fo = CR['foam']
cx, cy = 5.0 - W_ / 2, 4.3 - D_ / 2; z0 = .09
def part(name, lo, hi, mat, ex, order, bev=.003):
    o = box(name, (cx + lo[0], cy + lo[1], z0 + lo[2]), (cx + hi[0], cy + hi[1], z0 + hi[2]), MAT[mat], bev, coll=CRT, uv=1.2 if mat == 'plywood' else 1)
    return tag(o, explode=list(ex), order=order)
parts = []
# skids
for x0 in (.1, W_ - .19): parts.append(part('skid', (x0, -bt, -z0), (x0 + .09, D_ + bt, 0), 'pine', (0, 0, -.18), 6))
parts.append(part('base', (0, 0, 0), (W_, D_, ply), 'ply', (0, 0, -.10), 5))
parts.append(part('top', (0, 0, H_ - ply), (W_, D_, H_), 'ply', (0, 0, .40), 2))
parts.append(part('side_l', (0, 0, ply), (ply, D_, H_ - ply), 'ply', (-.62, 0, 0), 3))
parts.append(part('side_r', (W_ - ply, 0, ply), (W_, D_, H_ - ply), 'ply', (.62, 0, 0), 3))
parts.append(part('back', (ply, D_ - ply, ply), (W_ - ply, D_, H_ - ply), 'ply', (0, .55, 0), 4))
lid = part('lid', (ply, 0, ply), (W_ - ply, ply, H_ - ply), 'ply', (0, -1.05, 0), 1)
parts.append(lid)
for (nm, lo, hi) in (('lb_b', (0, -bt, 0), (W_, 0, bw)), ('lb_t', (0, -bt, H_ - bw), (W_, 0, H_)), ('lb_l', (0, -bt, bw), (bw, 0, H_ - bw)),
                     ('lb_r', (W_ - bw, -bt, bw), (W_, 0, H_ - bw)), ('lb_m', (bw, -bt, H_ / 2 - bw / 2), (W_ - bw, 0, H_ / 2 + bw / 2))):
    parts.append(part('lid_' + nm, lo, hi, 'pine', (0, -1.05, 0), 1))
for (nm, lo, hi) in (('bb_b', (0, D_, 0), (W_, D_ + bt, bw)), ('bb_t', (0, D_, H_ - bw), (W_, D_ + bt, H_)), ('bb_l', (0, D_, bw), (bw, D_ + bt, H_ - bw)),
                     ('bb_r', (W_ - bw, D_, bw), (W_, D_ + bt, H_ - bw))):
    parts.append(part('back_' + nm, lo, hi, 'pine', (0, .55, 0), 4))
# foam lining (PE, 50 mm): front pad, back pad, top, bottom, ends
parts.append(part('foam_front', (ply + .02, ply, ply + .04), (W_ - ply - .02, ply + fo, H_ - ply - .04), 'foam', (0, -.62, 0), 2, .012))
parts.append(part('foam_back', (ply + .02, D_ - ply - fo, ply + .04), (W_ - ply - .02, D_ - ply, H_ - ply - .04), 'foam', (0, .3, 0), 4, .012))
parts.append(part('foam_top', (ply + .02, ply + fo, H_ - ply - fo), (W_ - ply - .02, D_ - ply - fo, H_ - ply), 'foam', (0, 0, .24), 3, .012))
parts.append(part('foam_bot', (ply + .02, ply + fo, ply), (W_ - ply - .02, D_ - ply - fo, ply + fo), 'foam', (0, 0, -.05), 5, .012))
parts.append(part('foam_l', (ply, ply + fo, ply + fo), (ply + fo, D_ - ply - fo, H_ - ply - fo), 'foam', (-.36, 0, 0), 3, .012))
parts.append(part('foam_r', (W_ - ply - fo, ply + fo, ply + fo), (W_ - ply, D_ - ply - fo, H_ - ply - fo), 'foam', (.36, 0, 0), 3, .012))
# lid bolts: hex heads with washers, every ~25 cm round the lid perimeter
import itertools
bolts = []
for i in range(7):
    for zz in (bw / 2, H_ - bw / 2): bolts.append((.12 + i * (W_ - .24) / 6, zz))
for j in range(1, 4):
    for xx in (bw / 2, W_ - bw / 2): bolts.append((xx, j * H_ / 4))
for k, (bx, bz) in enumerate(bolts):
    bpy.ops.mesh.primitive_cylinder_add(radius=.011, depth=.008, vertices=6, location=(cx + bx, cy - bt - .004, z0 + bz), rotation=(math.radians(90), 0, 0))
    o = bpy.context.object; o.name = f'bolt_{k}'; o.data.materials.append(MAT['galv']); add_bevel(o, .0015, 2)
    bpy.ops.mesh.primitive_cylinder_add(radius=.016, depth=.002, vertices=24, location=(cx + bx, cy - bt - .001, z0 + bz), rotation=(math.radians(90), 0, 0))
    wsh = bpy.context.object; wsh.name = f'washer_{k}'; wsh.data.materials.append(MAT['galv'])
    for oo in (o, wsh):
        for cc in oo.users_collection: cc.objects.unlink(oo)
        CRT.objects.link(oo); world_uv(oo, .2); tag(oo, explode=[0, -1.45, 0], order=0)
# travel frame: inner pine tray that holds the framed painting by padded corner plates
tf_lo = (ply + fo + .005, D_ / 2 - .045, ply + fo + .005); tf_hi = (W_ - ply - fo - .005, D_ / 2 + .045, H_ - ply - fo - .005)
for (nm, lo, hi) in (('tf_b', tf_lo, (tf_hi[0], tf_hi[1], tf_lo[2] + .05)), ('tf_t', (tf_lo[0], tf_lo[1], tf_hi[2] - .05), tf_hi),
                     ('tf_l', (tf_lo[0], tf_lo[1], tf_lo[2] + .05), (tf_lo[0] + .05, tf_hi[1], tf_hi[2] - .05)),
                     ('tf_r', (tf_hi[0] - .05, tf_lo[1], tf_lo[2] + .05), (tf_hi[0], tf_hi[1], tf_hi[2] - .05))):
    parts.append(part('travel_' + nm, lo, hi, 'pine', (0, -.18, 0), 2))
# the framed painting inside, facing the lid
proot, pc, pf = hero_painting('hero_crated', (cx + W_ / 2, cy + D_ / 2 - .02, z0 + H_ / 2), CRT)
proot.rotation_euler = (math.radians(90), 0, 0)
for o in (pc, pf): tag(o, explode=[0, -.28, .05], order=2)
tag(proot, explode=[0, -.28, .05], order=2)
for o in CRT.all_objects: o['crate_part'] = 1

# ───────────── save + export ─────────────
for o in bpy.data.objects:
    if o.type == 'MESH' and not o.data.uv_layers: world_uv(o, 1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'facility.blend'))
# GLBs for three.js: the hero crate (+ dock surroundings) and the hall around the corridor
export_glb(os.path.join(OUT, 'crate.glb'), objects=list(CRT.all_objects))
hall = [o for o in list(ARCH.all_objects) + list(I.all_objects) + list(R.all_objects) + list(C.all_objects) + list(PROPS.all_objects)]
export_glb(os.path.join(OUT, 'facility_interior.glb'), objects=hall)
import shutil
os.makedirs(os.path.join(OUT, 'env'), exist_ok=True)
for k in (SPEC['light']['hdri_interior'], SPEC['light']['hdri_exterior']):
    d = asset('polyhaven', 'hdri', k); f = [x for x in os.listdir(d) if x.endswith('.hdr')][0]
    shutil.copy(os.path.join(d, f), os.path.join(OUT, 'env', k + '.hdr'))
print('BUILD OK', len(bpy.data.objects), 'objects')
