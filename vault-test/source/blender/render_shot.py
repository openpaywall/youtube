"""Render one shot (or a few frames of it) from the shared facility.
blender -b build/facility.blend -P blender/render_shot.py -- <shot> <still|preview|final> [cycles|eevee] [frames: 60 | 1-120 | 1,30,60] [outdir]
Writes <outdir>/<shot>/<engine>_<q>/####.png and a timing line per frame to stdout ("FRAME n secs peakMB")."""
import bpy, sys, os, math, time, resource
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cdoc; from cdoc import *
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
shot, q = argv[0], argv[1]
engine = (argv[2] if len(argv) > 2 else SPEC['shots'][shot]['engine']).upper()
engine = 'CYCLES' if engine == 'CYCLES' else 'EEVEE'
frames_arg = argv[3] if len(argv) > 3 else None
outdir = argv[4] if len(argv) > 4 else os.path.join(ROOT, 'out', 'frames')
S = SPEC['shots'][shot]; sc = bpy.context.scene; L = SPEC['light']
render_preset(engine, q, SPEC['render']['w'], SPEC['render']['h'], SPEC['render']['fps'], mblur=(q != 'still'), shutter=SPEC['render']['shutter'])
cam = shot_camera(shot, SPEC['render']['fps'])

def hide(colls=(), names=()):
    for c in colls:
        if c in bpy.data.collections: bpy.data.collections[c].hide_render = True
    for o in bpy.data.objects:
        if any(o.name.startswith(n) for n in names): o.hide_render = True

def mist_comp(color, start, depth, amount):
    """Aerial perspective: blend toward the sky colour by the mist pass. Cheap stand-in for a volume over 300 m."""
    vl = sc.view_layers[0]; vl.use_pass_mist = True
    w = sc.world; w.mist_settings.start = start; w.mist_settings.depth = depth; w.mist_settings.falloff = 'QUADRATIC'
    sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers'); comp = nt.nodes.new('CompositorNodeComposite')
    mul = nt.nodes.new('CompositorNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = amount
    nt.links.new(rl.outputs['Mist'], mul.inputs[0])
    mix = nt.nodes.new('CompositorNodeMixRGB'); mix.inputs[2].default_value = (*color, 1)
    nt.links.new(mul.outputs[0], mix.inputs[0]); nt.links.new(rl.outputs['Image'], mix.inputs[1]); nt.links.new(mix.outputs[0], comp.inputs[0])

def interior(strength=.18):
    world_hdri(L['hdri_interior'], strength=strength, bg_color=(.02, .02, .02), bg_strength=1)

# ───────────── per-shot set-ups ─────────────
if shot == 's1':
    world_hdri(L['hdri_exterior'], strength=1.15, rot_deg=150)
    sun('sun_soft', elev=28, azim=-115, watts=2.2, kelvin=L['daylight_kelvin'], angle=18)   # overcast: broad, soft key from upper left
    hide(colls=('screens',))
    mist_comp((.62, .66, .70), start=25, depth=260, amount=.55)
elif shot == 's2':
    interior(.14)
    hide(colls=('site', 'screens'))
elif shot == 's3':
    interior(.10)
    hide(colls=('site', 'screens', 'racking', 'crates'))
    canvas = bpy.data.objects['hero_easel_canvas']
    sub = canvas.modifiers.new('sub', 'SUBSURF'); sub.subdivision_type = 'SIMPLE'
    sub.levels = sub.render_levels = 6 if q == 'still' else 10   # 1M quads: real paint relief at 100 mm
    # the conservator's raking light: low, grazing from the left, so every ridge throws a shadow
    area_light('rake', (3.42, 13.58, 1.24), (5.0, 14.0, 1.30), size=(.22, .08), watts=55, kelvin=L['interior_kelvin'], spread=60)
    area_light('fill', (6.2, 12.2, 2.6), (5.0, 14.0, 1.3), size=(1.2, 1.2), watts=10, kelvin=L['interior_kelvin'])
elif shot == 's4':
    interior(.16)
    hide(colls=('site', 'screens'))
    # same key / fill / rim as three/main.js (motivated: work light on a stand, bounce off the dock wall, ceiling strip behind)
    area_light('key', (2.6, 2.2, 2.6), (5.0, 4.3, .8), size=(1.0, .6), watts=260, kelvin=L['interior_kelvin'], spread=120)
    area_light('fill', (7.8, 2.0, 1.6), (5.0, 4.3, .8), size=(2.5, 2.5), watts=60, kelvin=L['interior_kelvin'])
    area_light('rim', (5.0, 6.6, 2.4), (5.0, 4.3, .8), size=(1.6, .2), watts=160, kelvin=L['interior_kelvin'], spread=90)
    # the explode choreography, identical to three/main.js explode(): order groups .45 s apart, 1.3 s eased travel, bolts spin out
    fps_ = SPEC['render']['fps']; nfr = int(round(S['dur'] * fps_))
    movers = [o for o in bpy.data.collections['hero_crate'].all_objects if 'explode' in o and not (o.parent and 'explode' in o.parent)]
    for o in movers:
        home = o.location.copy(); d = Vector(o['explode']); order = o.get('order', 0); r0 = o.rotation_euler.to_matrix()
        spin = o.name.startswith('bolt_')
        for f in range(1, nfr + 2):
            T = (f - 1) / fps_; u = ease((T - (.5 + order * .45)) / 1.3, 'inout')
            o.location = home + d * u; o.keyframe_insert('location', frame=f)
            if spin:
                o.rotation_euler = (Matrix.Rotation(u * math.pi * 6, 3, 'Y') @ r0).to_euler(); o.keyframe_insert('rotation_euler', frame=f)
elif shot == 's5':
    interior(.14)
    hide(colls=('site',))
    with bpy.data.libraries.load(os.path.join(ROOT, 'build', 'human.blend'), link=False) as (src, dst): dst.collections = ['handler']
    sc.collection.children.link(dst.collections[0])
    for o in dst.collections[0].objects:   # charcoal work suit: the handler reads against pale crates and grey mesh
        if o.type == 'MESH' and 'worksuit' in o.name:
            for m in o.data.materials:
                P = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if not P or not P.inputs['Base Color'].links: continue
                lk = P.inputs['Base Color'].links[0]; mx = m.node_tree.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
                mx.inputs['Factor'].default_value = 1; mx.inputs[7].default_value = (.16, .18, .22, 1)
                m.node_tree.links.new(lk.from_socket, mx.inputs[6]); m.node_tree.links.new(mx.outputs[2], P.inputs['Base Color'])
elif shot == 's6':
    world_hdri(L['hdri_exterior'], strength=1.0, rot_deg=150)
    sun('sun_soft', elev=28, azim=-115, watts=2.0, kelvin=L['daylight_kelvin'], angle=18)
    import cutaway; cutaway.setup(S['cut'], S['dur'], SPEC['render']['fps'])
    mist_comp((.62, .66, .70), start=40, depth=300, amount=.4)

# ───────────── frames ─────────────
n = sc.frame_end
if frames_arg is None: frames = [n // 2]
elif '-' in frames_arg: a, b = map(int, frames_arg.split('-')); frames = list(range(a, b + 1))
else: frames = [int(x) for x in frames_arg.split(',')]
eng = 'cycles' if engine == 'CYCLES' else 'eevee'
d = os.path.join(outdir, shot, f'{eng}_{q}'); os.makedirs(d, exist_ok=True)
spp = SPEC['shots'][shot].get('spp', {}).get(q)          # per-shot sample override (e.g. the macro needs more)
if spp and engine == 'CYCLES' and not os.environ.get('CDOC_SPP'): sc.cycles.samples = spp
for f in frames:
    dst = os.path.join(d, f'{f:04d}.png')
    if len(frames) > 1 and os.path.exists(dst) and os.path.getsize(dst) > 0 and not os.environ.get('CDOC_FORCE'):
        print(f'SKIP {shot} {f}', flush=True); continue      # resumable: a long render picks up where it stopped
    sc.frame_set(f); tmp = os.path.join(d, f'.{f:04d}.png'); output(tmp)
    t = time.time(); bpy.ops.render.render(write_still=True); os.replace(tmp, dst)
    pk = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    print(f'FRAME {shot} {eng} {q} {f} {time.time() - t:.2f} {pk:.0f}', flush=True)
