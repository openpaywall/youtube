"""Architectural cutaway in the shader, not with booleans: geometry beyond an animated section plane turns transparent,
and the inside faces of every cut solid render as flat poché (dark, unlit), the way a drawn section reads.
Works in Cycles and EEVEE, costs nothing per frame (no re-meshing), and leaves the .blend editable.
Objects with the custom property nocut=1 (site, ground) are never cut."""
import bpy
from cdoc import ease

POCHE = (0.035, 0.036, 0.04)


def _driver(node_input, prop):
    fc = node_input.driver_add('default_value'); d = fc.driver; d.type = 'AVERAGE'
    v = d.variables.new(); v.name = 'c'; v.targets[0].id_type = 'SCENE'; v.targets[0].id = bpy.context.scene
    v.targets[0].data_path = f'["{prop}"]'


def wrap(mat):
    nt = mat.node_tree
    if not nt or 'CUT_MIX' in nt.nodes: return
    out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
    if not out or not out.inputs['Surface'].links: return
    src = out.inputs['Surface'].links[0].from_socket
    L = nt.links
    geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    cy = nt.nodes.new('ShaderNodeValue'); cy.name = 'CUT_Y'; _driver(cy.outputs[0], 'cut_y')
    cz = nt.nodes.new('ShaderNodeValue'); cz.name = 'CUT_Z'; _driver(cz.outputs[0], 'cut_z')
    ly = nt.nodes.new('ShaderNodeMath'); ly.operation = 'LESS_THAN'; L.new(sep.outputs['Y'], ly.inputs[0]); L.new(cy.outputs[0], ly.inputs[1])
    gz = nt.nodes.new('ShaderNodeMath'); gz.operation = 'GREATER_THAN'; L.new(sep.outputs['Z'], gz.inputs[0]); L.new(cz.outputs[0], gz.inputs[1])
    cut = nt.nodes.new('ShaderNodeMath'); cut.operation = 'MAXIMUM'; cut.use_clamp = True; L.new(ly.outputs[0], cut.inputs[0]); L.new(gz.outputs[0], cut.inputs[1])
    att = nt.nodes.new('ShaderNodeAttribute'); att.attribute_type = 'OBJECT'; att.attribute_name = 'nocut'
    keep = nt.nodes.new('ShaderNodeMath'); keep.operation = 'SUBTRACT'; keep.use_clamp = True
    L.new(cut.outputs[0], keep.inputs[0]); L.new(att.outputs['Fac'], keep.inputs[1])
    # poché on back faces that are still standing (inside of a cut solid)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*POCHE, 1); em.inputs['Strength'].default_value = 1
    pm = nt.nodes.new('ShaderNodeMixShader'); L.new(geo.outputs['Backfacing'], pm.inputs[0]); L.new(src, pm.inputs[1]); L.new(em.outputs[0], pm.inputs[2])
    bf = nt.nodes.new('ShaderNodeMath'); bf.operation = 'MULTIPLY'   # only once the cut is under way, and not on nocut objects
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader'); mx.name = 'CUT_MIX'
    L.new(keep.outputs[0], mx.inputs[0]); L.new(pm.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface'])
    if hasattr(mat, 'surface_render_method'): mat.surface_render_method = 'DITHERED'


def setup(C, dur, fps):
    sc = bpy.context.scene
    for coll in ('site',):
        if coll in bpy.data.collections:
            for o in list(bpy.data.collections[coll].all_objects): o['nocut'] = 1.0
    for m in bpy.data.materials: wrap(m)
    # thin glass and single-sided meshes would show poché from behind: glass never gets it
    for m in bpy.data.materials:
        if m.name.startswith('glass') and m.node_tree and 'CUT_MIX' in m.node_tree.nodes:
            pass
    n = int(round(dur * fps)); t0, t1 = C['t']
    for f in range(n + 1):
        t = f / n
        u = 0 if t <= t0 else 1 if t >= t1 else ease((t - t0) / (t1 - t0), 'inout')
        sc['cut_y'] = C['from'] + (C['to'] - C['from']) * u
        zt0, zt1 = C.get('tz', [t0 + .1, t1 + .15])
        uz = 0 if t <= zt0 else 1 if t >= zt1 else ease((t - zt0) / (zt1 - zt0), 'inout')
        sc['cut_z'] = C.get('z_from', 12.0) + (C.get('z_to', 8.95) - C.get('z_from', 12.0)) * uz
        sc.keyframe_insert('["cut_y"]', frame=f + 1); sc.keyframe_insert('["cut_z"]', frame=f + 1)
