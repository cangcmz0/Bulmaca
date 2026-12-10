"""
Renders the collection portraits (src/assets/cats/<id>.webp) with Blender.

Every cat is built from simple shapes into a chubby sitting cat, coloured from the same coat table
the game draws with (src/render/cat.ts), then rendered with Cycles on a transparent background.

    pip install bpy==5.3.1            # Blender as a Python module (headless, CPU)
    python scripts/blender/cats.py    # all cats
    python scripts/blender/cats.py van korsan   # just these

The coat table is read from cat.ts and the ids from platform/collection.ts, so new cats only need
adding there.
"""
import math
import os
import re
import sys

import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'src', 'assets', 'cats')
TMP = os.environ.get('CAT_TMP', os.path.join(ROOT, 'scripts', 'blender', '.render'))
SIZE = int(os.environ.get('CAT_SIZE', '320'))
SAMPLES = int(os.environ.get('CAT_SAMPLES', '96'))
OUTLINE = '#4a3530'


# ------------------------------------------------------------------ coat table from the game

def read_coats():
    src = open(os.path.join(ROOT, 'src', 'render', 'cat.ts'), encoding='utf-8').read()
    block = src[src.index('export const COATS'):]
    block = block[:block.index('];')]
    coats = []
    for m in re.finditer(r'\{([^{}]*)\}', block):
        c = {}
        for k, v in re.findall(r"(\w+):\s*('[^']*'|true|false|\d+)", m.group(1)):
            c[k] = v.strip("'") if v.startswith("'") else (v == 'true' if v in ('true', 'false') else int(v))
        coats.append(c)
    return coats


def read_collection():
    src = open(os.path.join(ROOT, 'src', 'platform', 'collection.ts'), encoding='utf-8').read()
    return [(m.group(1), int(m.group(2))) for m in re.finditer(r"id: '(\w+)', coat: (\d+)", src)]


# ------------------------------------------------------------------ helpers

def lin(h):
    """'#rrggbb' (sRGB) -> linear RGBA, which is what Blender's colour sockets expect."""
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def mix_hex(a, b, t):
    a, b = a.lstrip('#'), b.lstrip('#')
    return '#' + ''.join(f'{round(int(a[i:i+2], 16) * (1 - t) + int(b[i:i+2], 16) * t):02x}' for i in (0, 2, 4))


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def sphere(name, loc, scale, rot=(0, 0, 0), seg=48, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    smooth(o)
    return o


def cone(name, loc, r1, r2, depth, scale=(1, 1, 1), rot=(0, 0, 0), verts=32):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    smooth(o)
    return o


def cylinder(name, loc, r, depth, scale=(1, 1, 1), rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    smooth(o)
    return o


def torus(name, loc, major, minor, scale=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=64, minor_segments=20,
                                     location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    smooth(o)
    return o


def star(name, loc, r, depth, rot=(math.pi / 2, 0, 0)):
    """A chunky five-pointed star."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    ring = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, 0)))
    face = bm.faces.new(ring)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    return o


def curve(name, pts, bevel, radii=None, mat=None):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = bevel
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
        if radii:
            bp.radius = radii[i]
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    return o


def to_mesh(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    smooth(o)
    return o


def assign(o, mat):
    o.data.materials.clear()
    o.data.materials.append(mat)
    return o


# ------------------------------------------------------------------ materials

def new_mat(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out


def fur(name, color, rough=0.62, metal=0.0, emit=None):
    m, nt, out = new_mat(name)
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = 0.35 if metal == 0 else 0
    if 'Coat Weight' in b.inputs and metal > 0:
        b.inputs['Coat Weight'].default_value = 0.4
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit[0])
        b.inputs['Emission Strength'].default_value = emit[1]
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def patterned(name, base, accent, kind, part, coat):
    """Fur with a procedural pattern (tabby stripes, calico patches, points, tuxedo, Van)."""
    m, nt, out = new_mat(name)
    N = nt.nodes
    L = nt.links
    b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = 0.62
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = 0.35
    metal = bool(coat.get('shine'))
    if metal:
        b.inputs['Metallic'].default_value = 0.75
        b.inputs['Roughness'].default_value = 0.32
        if 'Sheen Weight' in b.inputs:
            b.inputs['Sheen Weight'].default_value = 0
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], sep.inputs[0])
    mixc = N.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = lin(base)
    mixc.inputs['B'].default_value = lin(accent)
    fac = None

    def ramp(src_socket, a, b_):
        r = N.new('ShaderNodeMapRange')
        r.inputs['From Min'].default_value = a
        r.inputs['From Max'].default_value = b_
        L.new(src_socket, r.inputs['Value'])
        return r.outputs['Result']

    def dist_to(p, r0, r1):
        v = N.new('ShaderNodeVectorMath')
        v.operation = 'DISTANCE'
        v.inputs[1].default_value = p
        L.new(tc.outputs['Object'], v.inputs[0])
        r = N.new('ShaderNodeMapRange')
        r.inputs['From Min'].default_value = r0
        r.inputs['From Max'].default_value = r1
        r.inputs['To Min'].default_value = 1
        r.inputs['To Max'].default_value = 0
        L.new(v.outputs['Value'], r.inputs['Value'])
        return r.outputs['Result']

    def maximum(a, b_):
        mm = N.new('ShaderNodeMath')
        mm.operation = 'MAXIMUM'
        L.new(a, mm.inputs[0])
        L.new(b_, mm.inputs[1])
        return mm.outputs[0]

    def multiply(a, b_):
        mm = N.new('ShaderNodeMath')
        mm.operation = 'MULTIPLY'
        L.new(a, mm.inputs[0])
        L.new(b_, mm.inputs[1])
        return mm.outputs[0]

    if kind == 'stripes':
        w = N.new('ShaderNodeTexWave')
        w.wave_type = 'BANDS'
        w.inputs['Scale'].default_value = 1.6 if part != 'tail' else 2.2
        w.inputs['Distortion'].default_value = 3.0
        w.inputs['Detail'].default_value = 1.5
        mp = N.new('ShaderNodeMapping')
        L.new(tc.outputs['Object'], mp.inputs['Vector'])
        if part == 'head':
            # forehead stripes run up and down, only on the crown of the head
            w.bands_direction = 'X'
            w.inputs['Scale'].default_value = 1.5
        elif part == 'tail':
            w.bands_direction = 'Z'
        else:
            w.bands_direction = 'Z'
        L.new(mp.outputs['Vector'], w.inputs['Vector'])
        fac = ramp(w.outputs['Fac'], 0.55, 0.75)
        if part == 'head':
            fac = multiply(fac, ramp(sep.outputs['Z'], 0.25, 0.55))
        if part == 'body':
            # lighter chest: no stripes where the cat faces the camera
            fac = multiply(fac, ramp(sep.outputs['Y'], -0.55, -0.15))
    elif kind == 'patches':
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 1.2
        n.inputs['Detail'].default_value = 1.0
        L.new(tc.outputs['Object'], n.inputs['Vector'])
        fac = ramp(n.outputs['Fac'], 0.5, 0.53)
        # a second, darker patch colour like the game's calico
        n2 = N.new('ShaderNodeTexNoise')
        n2.noise_dimensions = '4D'
        n2.inputs['Scale'].default_value = 1.0
        n2.inputs['W'].default_value = 3.0
        L.new(tc.outputs['Object'], n2.inputs['Vector'])
        dark = ramp(n2.outputs['Fac'], 0.6, 0.63)
        mix2 = N.new('ShaderNodeMix')
        mix2.data_type = 'RGBA'
        L.new(mixc.outputs['Result'], mix2.inputs['A'])
        mix2.inputs['B'].default_value = lin('#4b3f45') if accent != '#f3b6a0' else lin('#c98a7a')
        L.new(dark, mix2.inputs['Factor'])
        L.new(fac, mixc.inputs['Factor'])
        L.new(mix2.outputs['Result'], b.inputs['Base Color'])
        L.new(b.outputs[0], out.inputs[0])
        return m
    elif kind == 'mask' and part == 'head':
        fac = dist_to((0, -0.95, -0.25), 0.35, 0.75)
    elif kind == 'tuxedo':
        # (object space: each shape is a unit sphere before scaling)
        if part == 'head':
            fac = dist_to((0, -0.97, -0.5), 0.36, 0.48)
        elif part == 'body':
            fac = dist_to((0, -0.95, 0.35), 0.5, 0.62)
    elif kind == 'van' and part == 'head':
        fac = maximum(dist_to((-0.5, -0.2, 0.62), 0.3, 0.42), dist_to((0.5, -0.2, 0.62), 0.3, 0.42))
    elif part == 'body':
        # every other cat gets a soft lighter chest
        mixc.inputs['B'].default_value = lin(mix_hex(base, '#ffffff', 0.3))
        fac = dist_to((0, -0.95, 0.3), 0.35, 0.75)

    if fac is None:
        b.inputs['Base Color'].default_value = lin(base)
    else:
        L.new(fac, mixc.inputs['Factor'])
        L.new(mixc.outputs['Result'], b.inputs['Base Color'])
    L.new(b.outputs[0], out.inputs[0])
    return m


def outline_mat():
    """Inverted-hull outline: draws only the far side of a slightly larger shell, like the game's outlines."""
    m, nt, out = new_mat('outline')
    N = nt.nodes
    geo = N.new('ShaderNodeNewGeometry')
    em = N.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = lin(OUTLINE)
    em.inputs['Strength'].default_value = 1.0
    tr = N.new('ShaderNodeBsdfTransparent')
    mx = N.new('ShaderNodeMixShader')
    nt.links.new(geo.outputs['Backfacing'], mx.inputs['Fac'])
    # the shell's near side faces the camera (transparent); its far side peeks out round the edges
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def glass_mat():
    m, nt, out = new_mat('glass')
    N = nt.nodes
    tr = N.new('ShaderNodeBsdfTransparent')
    gl = N.new('ShaderNodeBsdfPrincipled')
    gl.inputs['Base Color'].default_value = lin('#dff1ff')
    gl.inputs['Roughness'].default_value = 0.05
    mx = N.new('ShaderNodeMixShader')
    mx.inputs['Fac'].default_value = 0.22
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(gl.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def blush_mat():
    m, nt, out = new_mat('blush')
    N = nt.nodes
    tr = N.new('ShaderNodeBsdfTransparent')
    em = N.new('ShaderNodeBsdfPrincipled')
    em.inputs['Base Color'].default_value = lin('#ff8a9a')
    em.inputs['Roughness'].default_value = 0.8
    mx = N.new('ShaderNodeMixShader')
    mx.inputs['Fac'].default_value = 0.55
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def stripy_mat(name, a, b_, scale=6.0, direction='X'):
    m, nt, out = new_mat(name)
    N = nt.nodes
    tc = N.new('ShaderNodeTexCoord')
    w = N.new('ShaderNodeTexWave')
    w.wave_type = 'BANDS'
    w.bands_direction = direction
    w.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    r = N.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value = 0.7
    r.inputs['From Max'].default_value = 0.72
    nt.links.new(w.outputs['Fac'], r.inputs['Value'])
    mx = N.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = lin(a)
    mx.inputs['B'].default_value = lin(b_)
    nt.links.new(r.outputs['Result'], mx.inputs['Factor'])
    bs = N.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.7
    if 'Sheen Weight' in bs.inputs:
        bs.inputs['Sheen Weight'].default_value = 0.5
    nt.links.new(mx.outputs['Result'], bs.inputs['Base Color'])
    nt.links.new(bs.outputs[0], out.inputs[0])
    return m


def add_outline(o, mat, thickness=0.035):
    """A slightly inflated copy that only shows its far side, so a dark rim appears round the shape."""
    if o.type != 'MESH':
        return
    d = o.copy()
    d.data = o.data.copy()
    d.name = o.name + '_ol'
    bpy.context.scene.collection.objects.link(d)
    d.data.materials.clear()
    d.data.materials.append(mat)
    # only the camera sees the rim: it must not shadow or tint the cat inside it
    for attr in ('visible_shadow', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter'):
        setattr(d, attr, False)
    mod = d.modifiers.new('grow', 'DISPLACE')
    mod.direction = 'NORMAL'
    mod.mid_level = 0.0
    # displacement happens before the object's scale: divide it out so the rim is even
    k = (abs(o.scale.x) + abs(o.scale.y) + abs(o.scale.z)) / 3
    mod.strength = thickness / max(k, 1e-3)


# ------------------------------------------------------------------ the cat

def build_cat(coat):
    body_c = coat['body']
    shade_c = coat['shade']
    pattern = coat.get('pattern', 'none')
    accent = coat.get('patternColor', body_c)
    shine = bool(coat.get('shine'))
    eye1 = coat.get('eye', '#2e2420')
    eye2 = coat.get('eye2', eye1)
    tail_c = coat.get('tail') or (accent if pattern == 'mask' else body_c)
    paw_c = coat.get('paws') or (accent if pattern == 'mask' else body_c)
    ear_c = accent if pattern == 'mask' else body_c
    acc = coat.get('acc')
    tint = coat.get('accColor')

    ol = outline_mat()
    head_m = patterned('head', body_c, accent, pattern, 'head', coat)
    body_m = patterned('body', body_c, accent, pattern, 'body', coat)
    tail_m = patterned('tail', tail_c, accent if tail_c == body_c else shade_c, pattern if pattern == 'stripes' else 'none', 'tail', coat)
    ear_m = fur('ear', ear_c, metal=0.75 if shine else 0, rough=0.35 if shine else 0.62)
    paw_m = fur('paw', paw_c, metal=0.75 if shine else 0, rough=0.35 if shine else 0.62)
    inner_m = fur('inner', '#f4a6a6', rough=0.7)
    muzzle_c = '#fdfbf7' if pattern in ('tuxedo',) else mix_hex(body_c if pattern != 'mask' else accent, '#ffffff', 0.35)
    if pattern == 'van':
        muzzle_c = '#ffffff'
    muzzle_m = fur('muzzle', muzzle_c, metal=0.6 if shine else 0, rough=0.4 if shine else 0.62)
    nose_m = fur('nose', '#f08a8a', rough=0.35)
    dark_m = fur('dark', '#2a201d', rough=0.25)
    white_m = fur('white', '#ffffff', rough=0.2, emit=('#ffffff', 1.5))
    whisker_m = fur('whisker', '#7a665e', rough=0.6)

    parts = []
    # head and body
    head = assign(sphere('head', (0, 0, 0), (1.08, 0.95, 0.9)), head_m)
    body = assign(sphere('body', (0, 0.28, -1.32), (0.8, 0.74, 0.88)), body_m)
    hl = assign(sphere('haunchL', (-0.52, 0.38, -1.72), (0.42, 0.5, 0.4)), body_m)
    hr = assign(sphere('haunchR', (0.52, 0.38, -1.72), (0.42, 0.5, 0.4)), body_m)
    pl = assign(sphere('pawL', (-0.3, -0.42, -2.06), (0.23, 0.3, 0.17)), paw_m)
    pr = assign(sphere('pawR', (0.3, -0.42, -2.06), (0.23, 0.3, 0.17)), paw_m)
    parts += [head, body, hl, hr, pl, pr]
    # ears
    for side in (-1, 1):
        e = assign(cone(f'ear{side}', (side * 0.58, 0.08, 0.78), 0.4, 0.04, 0.72, scale=(1, 0.45, 1),
                        rot=(-0.12, side * 0.42, 0)), ear_m)
        i = assign(cone(f'inner{side}', (side * 0.56, -0.06, 0.75), 0.25, 0.02, 0.48, scale=(1, 0.3, 1),
                        rot=(-0.12, side * 0.42, 0)), inner_m)
        parts.append(e)
    # tail rising up beside the body like a question mark, with a rounded tip
    tail = curve('tail', [(0.45, 0.75, -1.95), (1.15, 0.55, -1.85), (1.38, 0.3, -1.15), (1.22, 0.1, -0.62)], 0.15,
                 radii=[1.0, 0.95, 0.85, 0.75], mat=tail_m)
    tail = to_mesh(tail)
    tip = assign(sphere('tailTip', (1.22, 0.1, -0.62), (0.112, 0.112, 0.112)), tail_m)
    parts += [tail, tip]

    # face
    for side, col in ((-1, eye1), (1, eye2)):
        x, z = side * 0.38, 0.02
        rz = side * 0.36
        dark_eye = col.lower() == '#2e2420'
        # eyes sit on the face as shallow lenses; everything is placed along the same outward direction
        n = Vector((math.sin(rz), -math.cos(rz), 0))
        base = Vector((x, -0.8, z))
        iris = assign(sphere(f'iris{side}', base, (0.2, 0.12, 0.25), rot=(0, 0, rz)),
                      dark_m if dark_eye else fur(f'irisc{side}', col, rough=0.15))
        if not dark_eye:
            assign(sphere(f'pupil{side}', base + n * 0.05, (0.07, 0.1, 0.165), rot=(0, 0, rz)), dark_m)
        assign(sphere(f'hi{side}', base + n * 0.11 + Vector((0.055, 0, 0.09)), (0.055, 0.03, 0.06), rot=(0, 0, rz)), white_m)
        assign(sphere(f'hi2{side}', base + n * 0.11 + Vector((-0.05, 0, -0.1)), (0.028, 0.02, 0.028), rot=(0, 0, rz)), white_m)
        add_outline(iris, ol, 0.018)
    for side in (-1, 1):
        assign(sphere(f'muzzle{side}', (side * 0.13, -0.84, -0.33), (0.17, 0.12, 0.13)), muzzle_m)
        assign(sphere(f'blush{side}', (side * 0.62, -0.7, -0.2), (0.16, 0.06, 0.09), rot=(0, 0, side * 0.75)), blush_mat())
        for k, (dz, ang) in enumerate(((0.02, 0.18), (-0.06, 0.0), (-0.14, -0.16))):
            x0 = side * 0.28
            pts = [(x0, -0.9, -0.3 + dz), (side * 0.72, -0.84, -0.3 + dz + ang * 0.6),
                   (side * 1.08, -0.74, -0.3 + dz + ang * 1.2)]
            curve(f'whisker{side}{k}', pts, 0.009, mat=whisker_m)
    nose = assign(sphere('nose', (0, -0.95, -0.21), (0.085, 0.05, 0.06)), nose_m)
    curve('mouth', [(-0.13, -0.955, -0.39), (-0.06, -0.975, -0.43), (0, -0.97, -0.36), (0.06, -0.975, -0.43),
                    (0.13, -0.955, -0.39)], 0.014, mat=dark_m)

    # accessories
    if acc == 'crown':
        gold = fur('gold', tint or '#ffcf40', rough=0.25, metal=1.0)
        ring = assign(cylinder('crown', (0, 0.05, 0.92), 0.42, 0.26, rot=(-0.15, 0, 0)), gold)
        parts.append(ring)
        for k in range(7):
            a = k * 2 * math.pi / 7 - math.pi / 2
            p = Vector((math.cos(a) * 0.4, 0.05 + math.sin(a) * 0.4, 1.12))
            sp = assign(cone(f'spike{k}', p, 0.11, 0.0, 0.26, rot=(-0.15, 0, 0)), gold)
            parts.append(sp)
            assign(sphere(f'tip{k}', p + Vector((0, 0, 0.15)), (0.045, 0.045, 0.045)), gold)
        assign(sphere('gem', (0, -0.38, 0.9), (0.08, 0.04, 0.09)), fur('ruby', '#e8344a', rough=0.1))
        for s_ in (-1, 1):
            assign(sphere(f'gem{s_}', (s_ * 0.28, -0.3, 0.92), (0.055, 0.03, 0.06), rot=(0, 0, s_ * 0.7)),
                   fur('sapph', '#3d8bff', rough=0.1))
    elif acc == 'bow':
        pink = fur('pink', tint or '#ff7eb0', rough=0.5)
        for s_ in (-1, 1):
            w = assign(cone(f'bow{s_}', (0.62 + s_ * 0.2, -0.32, 0.72), 0.2, 0.03, 0.38, scale=(1, 0.45, 1),
                            rot=(0, -s_ * math.pi / 2 + 0.3, 0.35)), pink)
            parts.append(w)
        k = assign(sphere('knot', (0.62, -0.38, 0.73), (0.09, 0.07, 0.09)),
                   fur('pink2', mix_hex(tint, '#000000', 0.18) if tint else '#ff4f93', rough=0.5))
        parts.append(k)
    elif acc == 'glasses':
        frame = fur('frame', '#3b2a22', rough=0.3)
        for s_ in (-1, 1):
            t = assign(torus(f'lens{s_}', (s_ * 0.38, -0.97, 0.02), 0.25, 0.03, rot=(math.pi / 2, 0, s_ * 0.36)), frame)
            assign(cylinder(f'glass{s_}', (s_ * 0.38, -0.965, 0.02), 0.24, 0.01, rot=(math.pi / 2, 0, s_ * 0.36)),
                   glass_mat())
            curve(f'temple{s_}', [(s_ * 0.62, -0.88, 0.06), (s_ * 0.9, -0.5, 0.1), (s_ * 1.0, -0.1, 0.08)], 0.025,
                  mat=frame)
        curve('bridge', [(-0.14, -1.02, 0.06), (0, -1.06, 0.1), (0.14, -1.02, 0.06)], 0.025, mat=frame)
    elif acc == 'scarf':
        sm = stripy_mat('scarf', tint or '#e8424f', '#fff3e0', 7.0, 'Z')
        ring = assign(torus('scarf', (0, 0.12, -0.72), 0.7, 0.16, scale=(1, 0.95, 0.9), rot=(0.12, 0, 0)), sm)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0.36, -0.7, -1.08), rotation=(0.2, 0.15, 0.12))
        tail_end = bpy.context.active_object
        tail_end.name = 'scarfEnd'
        tail_end.scale = (0.24, 0.09, 0.5)
        bev = tail_end.modifiers.new('round', 'BEVEL')
        bev.width = 0.035
        bev.segments = 4
        smooth(tail_end)
        assign(tail_end, sm)
        parts += [ring, tail_end]
    elif acc == 'pirate':
        red = fur('bandana', '#d93a3a', rough=0.6)
        cap = assign(sphere('bandana', (0, 0.06, 0.32), (1.1, 0.98, 0.72)), red)
        # keep only the top of the sphere as a cap
        bpy.ops.object.mode_set(mode='EDIT')
        bm = bmesh.from_edit_mesh(cap.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0.18], context='VERTS')
        bmesh.update_edit_mesh(cap.data)
        bpy.ops.object.mode_set(mode='OBJECT')
        parts.append(cap)
        for k, (dx, dz) in enumerate(((-0.35, 0.62), (0.05, 0.78), (0.42, 0.6), (-0.1, 0.5), (0.25, 0.42))):
            assign(sphere(f'dot{k}', (dx, -0.62 + abs(dx) * 0.2 - (0.78 - dz) * 0.3, dz), (0.05, 0.02, 0.05)),
                   fur('dotw', '#ffffff'))
        for s_ in (-1, 1):
            assign(cone(f'knot{s_}', (1.02, 0.25, 0.42 + s_ * 0.12), 0.12, 0.02, 0.32, scale=(1, 0.4, 1),
                        rot=(0, math.pi / 2 + s_ * 0.5, 0)), red)
        patch = assign(sphere('patch', (-0.38, -0.9, 0.02), (0.24, 0.09, 0.27), rot=(0, 0, -0.36)), dark_m)
        add_outline(patch, ol, 0.015)
        curve('strap', [(-0.95, -0.3, 0.45), (-0.4, -0.97, 0.06), (0.4, -0.9, -0.25), (0.98, -0.3, -0.15)], 0.022,
              mat=dark_m)
    elif acc == 'wizard':
        purple = fur('wiz', '#7c5ce0', rough=0.55)
        brim = assign(cylinder('brim', (0, 0.12, 0.72), 0.95, 0.06, rot=(-0.2, 0, 0)), fur('wiz2', '#6a4bc4', rough=0.55))
        hat = assign(cone('hat', (0, 0.3, 1.38), 0.6, 0.04, 1.35, rot=(-0.38, 0, 0.12)), purple)
        parts += [brim, hat]
        yellow = fur('star', '#ffd34d', rough=0.3, emit=('#ffd34d', 0.6))
        star('wstar1', (0.05, -0.17, 1.32), 0.13, 0.05, rot=(math.pi / 2 - 0.38, 0, 0)).data.materials.append(yellow)
        star('wstar2', (-0.3, -0.05, 0.95), 0.07, 0.04, rot=(math.pi / 2 - 0.3, 0, 0.3)).data.materials.append(yellow)
        star('wstar3', (0.32, 0.0, 1.06), 0.06, 0.04, rot=(math.pi / 2 - 0.3, 0, -0.2)).data.materials.append(yellow)
    elif acc == 'chef':
        whitef = fur('toque', '#ffffff', rough=0.75)
        band = assign(cylinder('band', (0, 0.08, 0.86), 0.5, 0.3, rot=(-0.12, 0, 0)), whitef)
        parts.append(band)
        for k, (dx, dy, dz, r) in enumerate(((-0.3, 0.1, 1.2, 0.34), (0.3, 0.1, 1.2, 0.34), (0, 0.18, 1.32, 0.4),
                                             (0, -0.12, 1.18, 0.32))):
            parts.append(assign(sphere(f'puff{k}', (dx, dy, dz), (r, r, r * 0.9)), whitef))
    elif acc == 'flower':
        # five petals tucked by the left ear, facing the camera
        petal = fur('petal', tint or '#ff8fb8', rough=0.5)
        cx, cy, cz = -0.62, -0.36, 0.7
        for k in range(5):
            a = k * 2 * math.pi / 5 + math.pi / 2
            parts.append(assign(sphere(f'petal{k}', (cx + math.cos(a) * 0.14, cy, cz + math.sin(a) * 0.14),
                                       (0.11, 0.05, 0.11)), petal))
        parts.append(assign(sphere('flowerC', (cx, cy - 0.04, cz), (0.08, 0.05, 0.08)), fur('pollen', '#ffcf40', rough=0.5)))
    elif acc == 'beret':
        felt = fur('beret', tint or '#d93a5a', rough=0.8)
        parts.append(assign(sphere('beret', (0.1, 0.08, 0.86), (0.86, 0.8, 0.26), rot=(-0.12, 0.22, 0)), felt))
        parts.append(assign(sphere('beretNub', (0.16, 0.06, 1.12), (0.07, 0.07, 0.08)), felt))
    elif acc == 'headphones':
        shell = fur('phones', tint or '#2fb4a8', rough=0.3)
        pad = fur('pad', '#3b2f2c', rough=0.7)
        band = curve('band', [(-1.06, 0.38, 0.05), (-0.9, 0.38, 0.8), (0, 0.38, 1.12), (0.9, 0.38, 0.8), (1.06, 0.38, 0.05)],
                     0.07, mat=shell)
        parts.append(to_mesh(band))
        for s_ in (-1, 1):
            parts.append(assign(cylinder(f'cup{s_}', (s_ * 1.12, 0.05, -0.02), 0.27, 0.2, rot=(0, math.pi / 2, 0)), shell))
            assign(cylinder(f'pad{s_}', (s_ * 1.0, 0.05, -0.02), 0.22, 0.08, rot=(0, math.pi / 2, 0)), pad)
    elif acc == 'santa':
        red = fur('santa', tint or '#e23d3d', rough=0.7)
        trim = fur('trim', '#ffffff', rough=0.9)
        tilt = 0.5
        base = Vector((0.05, 0.12, 0.92))
        hat = assign(cone('santaHat', base + Vector((math.sin(tilt) * 0.55, 0, math.cos(tilt) * 0.55)), 0.66, 0.06, 1.1,
                          rot=(0, tilt, 0)), red)
        ring = assign(torus('santaTrim', base, 0.7, 0.15, rot=(-0.1, 0.12, 0)), trim)
        tip = base + Vector((math.sin(tilt) * 1.1, 0, math.cos(tilt) * 1.1))
        pom = assign(sphere('pompom', tip, (0.17, 0.17, 0.17)), trim)
        parts += [hat, ring, pom]

    if shine:
        glow = fur('spark', '#fff4b0', rough=0.3, emit=('#fff2a0', 6.0))
        for k, (x, z, r) in enumerate(((-1.25, 0.9, 0.16), (1.3, 0.35, 0.12), (-1.1, -1.6, 0.1), (1.35, -1.25, 0.14))):
            star(f'spark{k}', (x, -0.8, z), r, 0.03, rot=(math.pi / 2, 0, k * 0.4)).data.materials.append(glow)

    for p in parts:
        add_outline(p, ol, 0.04 if p not in (pl, pr) else 0.03)


# ------------------------------------------------------------------ scene

def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 16
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = SIZE * 2
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'

    world = bpy.data.worlds.new('w')
    sc.world = world
    world.node_tree.nodes['Background'].inputs[0].default_value = lin('#fff3e6')
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.55

    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    cam.data.lens = 85
    cam.location = (0, -19.5, 2.2)
    target = Vector((0, 0, -0.45))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam

    def area(name, loc, energy, size, color='#ffffff'):
        l = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
        sc.collection.objects.link(l)
        l.data.energy = energy
        l.data.size = size
        l.data.color = lin(color)[:3]
        l.location = loc
        l.rotation_euler = (Vector((0, 0, -0.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

    area('key', (-5, -7, 6), 620, 6, '#fff1df')
    area('fill', (6, -6, 1), 200, 7, '#e6f0ff')
    area('rim', (2, 7, 5), 700, 4, '#ffffff')


def render(cat_id, coat):
    setup_scene()
    build_cat(coat)
    os.makedirs(TMP, exist_ok=True)
    png = os.path.join(TMP, f'{cat_id}.png')
    bpy.context.scene.render.filepath = png
    bpy.ops.render.render(write_still=True)
    return png


def main():
    coats = read_coats()
    wanted = set(sys.argv[1:])
    os.makedirs(OUT, exist_ok=True)
    from PIL import Image
    for cat_id, coat_i in read_collection():
        if wanted and cat_id not in wanted:
            continue
        png = render(cat_id, coats[coat_i])
        im = Image.open(png).convert('RGBA')
        bbox = im.getbbox()
        # trim to the cat, then pad to a square so every card lines up
        im = im.crop(bbox)
        side = max(im.size) + 24
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sq.paste(im, ((side - im.size[0]) // 2, side - im.size[1] - 12))
        sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
        sq.save(os.path.join(OUT, f'{cat_id}.webp'), 'WEBP', quality=88, method=6)
        print('wrote', cat_id, os.path.getsize(os.path.join(OUT, f'{cat_id}.webp')))


if __name__ == '__main__':
    main()
