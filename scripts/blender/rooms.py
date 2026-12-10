"""
Renders the nine room backgrounds (src/assets/rooms/<n>.webp) with Blender, one per theme in
src/render/theme.ts and in the same order. Each room keeps its middle calm (the board sits there)
and puts its details round the edges, with a collection cat somewhere in the scene.

    python scripts/blender/rooms.py          # all rooms
    python scripts/blender/rooms.py 2 5      # just these
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cats as C  # noqa: E402  (shapes, materials and the cat builder)

ROOT = C.ROOT
OUT = os.path.join(ROOT, 'src', 'assets', 'rooms')
TMP = os.path.join(ROOT, 'scripts', 'blender', '.render')
W, H = int(os.environ.get('ROOM_W', '720')), int(os.environ.get('ROOM_H', '1280'))
SAMPLES = int(os.environ.get('ROOM_SAMPLES', '64'))
lin = C.lin
OL = None


# ------------------------------------------------------------------ helpers

def mat(color, rough=0.7, metal=0.0, emit=None):
    return C.fur('m', color, rough=rough, metal=metal, emit=emit)


def flat_emit(color, strength=1.0):
    m, nt, out = C.new_mat('emit')
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = lin(color)
    e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], out.inputs[0])
    return m


def gradient(top, bottom, z0, z1, emit=False):
    """Vertical colour ramp in world height, for walls and skies."""
    m, nt, out = C.new_mat('grad')
    N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], sep.inputs[0])
    r = N.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value = z0
    r.inputs['From Max'].default_value = z1
    L.new(sep.outputs['Z'], r.inputs['Value'])
    mx = N.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = lin(bottom)
    mx.inputs['B'].default_value = lin(top)
    L.new(r.outputs['Result'], mx.inputs['Factor'])
    if emit:
        e = N.new('ShaderNodeEmission')
        L.new(mx.outputs['Result'], e.inputs['Color'])
        L.new(e.outputs[0], out.inputs[0])
    else:
        b = N.new('ShaderNodeBsdfPrincipled')
        b.inputs['Roughness'].default_value = 0.95
        L.new(mx.outputs['Result'], b.inputs['Base Color'])
        L.new(b.outputs[0], out.inputs[0])
    return m


def stripes(a, b, scale=4.0, direction='X', width=0.5):
    m, nt, out = C.new_mat('stripes')
    N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord')
    w = N.new('ShaderNodeTexWave')
    w.wave_type = 'BANDS'
    w.bands_direction = direction
    w.wave_profile = 'SAW'
    w.inputs['Scale'].default_value = scale
    L.new(tc.outputs['Object'], w.inputs['Vector'])
    r = N.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value = width - 0.01
    r.inputs['From Max'].default_value = width + 0.01
    L.new(w.outputs['Fac'], r.inputs['Value'])
    mx = N.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = lin(a)
    mx.inputs['B'].default_value = lin(b)
    L.new(r.outputs['Result'], mx.inputs['Factor'])
    bs = N.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.75
    L.new(mx.outputs['Result'], bs.inputs['Base Color'])
    L.new(bs.outputs[0], out.inputs[0])
    return m


def checker(a, b, scale=3.0):
    m, nt, out = C.new_mat('checker')
    N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord')
    ch = N.new('ShaderNodeTexChecker')
    ch.inputs['Color1'].default_value = lin(a)
    ch.inputs['Color2'].default_value = lin(b)
    ch.inputs['Scale'].default_value = scale
    L.new(tc.outputs['Object'], ch.inputs['Vector'])
    bs = N.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.6
    L.new(ch.outputs['Color'], bs.inputs['Base Color'])
    L.new(bs.outputs[0], out.inputs[0])
    return m


def bubble_mat():
    """Soap bubble: clear in the middle, a soft white rim."""
    m, nt, out = C.new_mat('bubble')
    N, L = nt.nodes, nt.links
    lw = N.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    r = N.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value = 0.2
    r.inputs['From Max'].default_value = 0.9
    r.inputs['To Max'].default_value = 0.85
    L.new(lw.outputs['Facing'], r.inputs['Value'])
    tr = N.new('ShaderNodeBsdfTransparent')
    em = N.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = lin('#ffffff')
    em.inputs['Strength'].default_value = 1.2
    mx = N.new('ShaderNodeMixShader')
    L.new(r.outputs['Result'], mx.inputs['Fac'])
    L.new(tr.outputs[0], mx.inputs[1])
    L.new(em.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs[0])
    return m


def outline(o, t=0.05):
    C.add_outline(o, OL, t)
    return o


def box(loc, dims, m, rot=(0, 0, 0), bevel=0.06, ol=True):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = dims
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 3
        b.affect = 'EDGES'
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    C.assign(o, m)
    return outline(o) if ol else o


def ball(loc, r, m, scale=(1, 1, 1), ol=True, seg=40):
    o = C.assign(C.sphere('b', loc, (r * scale[0], r * scale[1], r * scale[2]), seg=seg, rings=seg // 2), m)
    return outline(o) if ol else o


def cyl(loc, r, depth, m, rot=(0, 0, 0), scale=(1, 1, 1), ol=True, verts=40):
    o = C.assign(C.cylinder('c', loc, r, depth, scale=scale, rot=rot, verts=verts), m)
    return outline(o) if ol else o


def cone(loc, r1, r2, depth, m, rot=(0, 0, 0), scale=(1, 1, 1), ol=True, verts=40):
    o = C.assign(C.cone('k', loc, r1, r2, depth, scale=scale, rot=rot, verts=verts), m)
    return outline(o) if ol else o


def plane(loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = (size[0], size[1], 1)
    return C.assign(o, m)


def heart(loc, s, m, rot=(math.pi / 2, 0, 0), depth=0.25):
    me = bpy.data.meshes.new('heart')
    bm = bmesh.new()
    ring = []
    for i in range(48):
        t = i / 48 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        ring.append(bm.verts.new((x / 17 * s, y / 17 * s, 0)))
    f = bm.faces.new(ring)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.z += depth * s
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('heart', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width = 0.06 * s
    b.segments = 3
    o.data.materials.append(m)
    return outline(o, 0.04)


def star(loc, r, m, rot=(math.pi / 2, 0, 0), depth=0.08):
    o = C.star('star', loc, r, depth, rot=rot)
    o.data.materials.append(m)
    return o


def cat(coat_index, loc, scale, rot_z=0.0):
    """Places a collection cat in the scene."""
    before = set(bpy.data.objects)
    C.build_cat(C.read_coats()[coat_index])
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('cat', None)
    bpy.context.scene.collection.objects.link(root)
    for o in new:
        o.parent = root
    root.location = loc
    root.scale = (scale, scale, scale)
    root.rotation_euler = (0, 0, rot_z)
    return root


def cloud(loc, s, m, ol=True):
    for dx, dz, r in ((-0.9, 0, 0.7), (0, 0.35, 0.95), (0.9, 0.05, 0.75), (0.35, -0.2, 0.7), (-0.4, -0.2, 0.65)):
        ball((loc[0] + dx * s, loc[1], loc[2] + dz * s), r * s, m, scale=(1, 0.7, 0.85), ol=ol)


def plant(loc, s=1.0, pot='#e07a5f', leaf='#5fa35a'):
    cyl((loc[0], loc[1], loc[2] + 0.45 * s), 0.55 * s, 0.9 * s, mat(pot), scale=(1, 1, 1))
    cone((loc[0], loc[1], loc[2] + 0.05 * s), 0.45 * s, 0.55 * s, 0.1, mat(pot), ol=False)
    lm = mat(leaf)
    for k in range(7):
        a = k / 7 * 2 * math.pi
        ball((loc[0] + math.cos(a) * 0.45 * s, loc[1] + math.sin(a) * 0.25 * s, loc[2] + (1.3 + 0.25 * math.sin(k * 2.1)) * s),
             0.42 * s, lm, scale=(1, 0.8, 1.25))
    ball((loc[0], loc[1], loc[2] + 1.75 * s), 0.5 * s, lm, scale=(1, 0.8, 1.2))


def yarn(loc, r, color, line='#ffffff'):
    ball(loc, r, mat(color, rough=0.85))
    lm = mat(C.mix_hex(color, '#000000', 0.18), rough=0.85)
    for k, (rx, ry) in enumerate(((0.3, 0), (1.0, 0.6), (-0.6, 1.1), (0.0, 1.5))):
        t = C.torus('wrap', loc, r * 0.99, r * 0.045, rot=(rx, ry, 0))
        C.assign(t, lm)


# ------------------------------------------------------------------ scene setup

def setup(world_color='#fff3e6', world_strength=0.5):
    global OL
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.transparent_max_bounces = 12
    sc.render.resolution_x = W
    sc.render.resolution_y = H
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.node_tree.nodes['Background'].inputs[0].default_value = lin(world_color)
    world.node_tree.nodes['Background'].inputs[1].default_value = world_strength
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    cam.data.lens = 50
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.sensor_height = 36
    cam.location = (0, -20, 0)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.camera = cam
    OL = C.outline_mat()


def light(name, loc, energy, size, color='#ffffff', target=(0, 4, -2)):
    sc = bpy.context.scene
    l = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
    sc.collection.objects.link(l)
    l.data.energy = energy
    l.data.size = size
    l.data.color = lin(color)[:3]
    l.location = loc
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def room_shell(wall_top, wall_bottom, floor_m, floor_z=-7.2):
    plane((0, 6, 0), (60, 60), gradient(wall_top, wall_bottom, -9, 10), rot=(math.pi / 2, 0, 0))
    plane((0, -2, floor_z), (60, 16), floor_m)
    light('key', (-7, -9, 9), 2600, 8, '#fff1df')
    light('fill', (8, -8, 0), 900, 8, '#eef4ff')


def sky_shell(top, bottom, ground_m=None, ground_z=-7.2):
    plane((0, 8, 0), (80, 80), gradient(top, bottom, -10, 11, emit=True), rot=(math.pi / 2, 0, 0))
    if ground_m:
        plane((0, -2, ground_z), (80, 22), ground_m)
    light('key', (-7, -9, 9), 2400, 8, '#fff1df')
    light('fill', (8, -8, 0), 800, 8, '#eef4ff')


# ------------------------------------------------------------------ the rooms (same order as THEMES)

def room_paws():
    room_shell('#fff1e2', '#ffd3b2', stripes('#d99c70', '#c98a5f', 1.2, 'X', 0.92))
    # window with curtains, top left
    box((-3.2, 5.6, 5.4), (3.2, 0.3, 3.6), mat('#ffffff'))
    plane((-3.2, 5.4, 5.4), (2.6, 3.0), flat_emit('#cfeeff', 1.0), rot=(math.pi / 2, 0, 0))
    box((-3.2, 5.3, 5.4), (0.12, 0.2, 3.0), mat('#ffffff'), bevel=0.03)
    box((-3.2, 5.3, 5.4), (2.6, 0.2, 0.12), mat('#ffffff'), bevel=0.03)
    for sx in (-1, 1):
        box((-3.2 + sx * 1.75, 5.0, 5.2), (0.7, 0.25, 4.4), mat('#ff9a76'), bevel=0.12)
    # paw picture, top right
    box((3.3, 5.6, 5.0), (2.0, 0.2, 2.4), mat('#b5835f'))
    plane((3.3, 5.45, 5.0), (1.6, 2.0), mat('#fff8ee'), rot=(math.pi / 2, 0, 0))
    pm = mat('#ff9a76')
    ball((3.3, 5.35, 4.7), 0.38, pm, scale=(1, 0.3, 0.85), ol=False)
    for dx, dz in ((-0.42, 0.25), (-0.15, 0.48), (0.15, 0.48), (0.42, 0.25)):
        ball((3.3 + dx, 5.35, 4.7 + dz + 0.1), 0.15, pm, scale=(1, 0.3, 1.15), ol=False)
    # cat bed with a cat, bottom left
    t = C.torus('bed', (-2.9, 1.5, -6.6), 1.5, 0.45, scale=(1, 0.7, 0.75))
    C.assign(t, mat('#7fb2e5'))
    outline(t)
    cyl((-2.9, 1.5, -6.85), 1.5, 0.3, mat('#ffffff'), scale=(1, 0.7, 1))
    cat(0, (-2.9, 1.6, -4.6), 0.75, 0.15)
    # yarn and plant, bottom right
    yarn((1.8, -0.5, -6.6), 0.6, '#ff6f91')
    plant((3.6, 2.5, -7.2), 1.1)


def room_leaves():
    sky_shell('#bfe6ff', '#effaf0', mat('#8fcf6e', rough=0.9))
    sun = ball((3.4, 7, 7.2), 1.2, flat_emit('#fff3b0', 2.5), ol=False)
    # rolling hills
    for x, z, r, c in ((-4.5, -7.6, 4.5, '#7cc35e'), (4.8, -7.8, 5.0, '#86cc68'), (0, -9.0, 5.5, '#93d374')):
        ball((x, 4.5, z), r, mat(c, rough=0.9), scale=(1, 0.5, 0.55), ol=False)
    # fence
    wm = mat('#f4e2c6')
    for k in range(-6, 7):
        box((k * 0.9, 2.6, -5.3), (0.4, 0.18, 2.0), wm, bevel=0.08)
        cone((k * 0.9, 2.6, -4.15), 0.28, 0.0, 0.35, wm, rot=(0, 0, math.pi / 4), verts=4, ol=False)
    box((0, 2.5, -4.8), (13, 0.12, 0.25), wm, bevel=0.04)
    box((0, 2.5, -5.8), (13, 0.12, 0.25), wm, bevel=0.04)
    # bushes and flowers
    for x, z, s in ((-3.6, -6.4, 1.2), (3.7, -6.2, 1.3)):
        for dx, dz, r in ((-0.6, 0, 0.8), (0.3, 0.3, 0.95), (0.9, -0.1, 0.7)):
            ball((x + dx * s, 0.8, z + dz * s), r * s, mat('#4f9e4a'), scale=(1, 0.8, 0.9))
    for k, (x, c) in enumerate(((-2.4, '#ff6f91'), (-1.6, '#ffd34d'), (1.5, '#7c5ce0'), (2.3, '#ff8a3d'), (0.0, '#ffffff'))):
        cyl((x, -0.3, -6.7), 0.05, 1.0, mat('#4f9e4a'), ol=False)
        for p in range(5):
            a = p / 5 * 2 * math.pi
            ball((x + math.cos(a) * 0.18, -0.4, -6.1 + math.sin(a) * 0.18), 0.13, mat(c), scale=(1, 0.4, 1), ol=False)
        ball((x, -0.45, -6.1), 0.1, mat('#ffcf40'), scale=(1, 0.5, 1), ol=False)
    # leafy branch top left
    lm = mat('#6fbf5c')
    for k in range(6):
        ball((-4.6 + k * 0.55, 3, 8.3 - k * 0.35), 0.45, lm, scale=(1.4, 0.4, 0.7))
    cat(1, (2.9, 0.4, -5.4), 0.6, -0.25)


def room_stars():
    sky_shell('#1b2048', '#46508f')
    # right edge, below the HUD row, so white titles never sit on the moon
    moon = ball((4.4, 7, 4.9), 1.0, flat_emit('#fff4cf', 1.6), ol=False)
    sm = flat_emit('#ffe9a3', 2.2)
    for k, (x, z, r) in enumerate(((-3.6, 8.2, 0.28), (-1.5, 7.2, 0.18), (0.9, 7.1, 0.2), (-4.2, 5.6, 0.16), (4.3, 4.6, 0.18),
                                   (-2.4, 4.8, 0.12), (1.6, 6.2, 0.14), (4.6, 8.9, 0.15), (-0.6, 5.9, 0.1))):
        star((x, 6.5, z), r, sm, rot=(math.pi / 2, 0, k * 0.5))
    # rooftops along the bottom
    roofs = ((-4.0, 2.6, 5.0, '#2c315f'), (-1.2, 3.4, 3.8, '#343a70'), (1.6, 2.9, 4.6, '#2a2f5a'), (4.2, 3.0, 5.6, '#31376a'))
    win = flat_emit('#ffd27a', 1.8)
    # thin, staggered fronts: deep boxes showed their dark side walls as bars between the houses
    for k, (x, w, h, c) in enumerate(roofs):
        y = 3.0 if k % 2 == 0 else 3.6
        box((x, y, -7.5 + h / 2), (w, 0.2, h), mat(c), bevel=0.04)
        cone((x, y, -7.5 + h + 0.7), w * 0.72, 0.05, 1.4, mat('#232750'), rot=(0, 0, math.pi / 4), scale=(1, 0.1, 1), verts=4)
        for wx in (-0.5, 0.5):
            plane((x + wx * w * 0.5, y - 0.12, -7.5 + h * 0.62), (0.45, 0.6), win, rot=(math.pi / 2, 0, 0))
    box((-1.6, 3.6, -2.2), (0.5, 0.18, 1.4), mat('#232750'), bevel=0.04)
    cat(4, (-3.9, 2.2, -4.3), 0.55, 0.3)


def room_fish():
    sky_shell('#5fd0d6', '#c9f3ef', mat('#f3dfb0', rough=0.95), ground_z=-7.0)
    # seaweed
    for x, h, c in ((-4.3, 6.5, '#2f9e6e'), (-3.6, 5.0, '#3fb37f'), (4.0, 7.0, '#2f9e6e'), (4.6, 5.2, '#47bf8a')):
        pts = [(x + 0.4 * math.sin(k * 1.3), 2.5, -7 + k * h / 5) for k in range(6)]
        C.curve('weed', pts, 0.22, radii=[1.0, 0.9, 0.8, 0.65, 0.5, 0.3], mat=mat(c))
    # rocks and shells
    for x, r in ((-2.8, 1.0), (3.0, 1.2), (-0.3, 0.6)):
        ball((x, 1.0, -7.0), r, mat('#9aa7b8'), scale=(1.3, 0.8, 0.7))
    # fish
    for k, (x, z, c, flip) in enumerate(((-3.0, 4.5, '#ff8a3d', 1), (3.2, 2.0, '#ffd34d', -1), (-3.5, -1.5, '#ff6f91', 1),
                                         (2.8, 6.6, '#7c5ce0', -1), (3.6, -3.4, '#ff8a3d', -1))):
        body = ball((x, 1.5, z), 0.6, mat(c), scale=(1.0, 0.5, 0.62))
        cone((x - flip * 0.75, 1.5, z), 0.4, 0.05, 0.6, mat(c), rot=(0, flip * math.pi / 2, 0), scale=(0.4, 1, 1))
        ball((x + flip * 0.32, 1.12, z + 0.12), 0.09, mat('#2a201d', rough=0.2), ol=False)
        ball((x + flip * 0.35, 1.08, z + 0.16), 0.03, flat_emit('#ffffff', 2), ol=False)
    # bubbles
    bm = bubble_mat()
    for x, z, r in ((-1.6, 6.5, 0.3), (-1.3, 7.6, 0.2), (1.9, 4.0, 0.25), (2.1, 5.0, 0.16), (-4.0, 1.0, 0.2), (4.2, 8.4, 0.3)):
        b = ball((x, 0.5, z), r, bm, ol=False)
        ball((x - r * 0.35, 0.5 - r, z + r * 0.4), r * 0.18, flat_emit('#ffffff', 2), ol=False)
    cat(5, (1.2, -0.6, -5.8), 0.55, -0.3)


def room_hearts():
    room_shell('#ffeef5', '#ffc9de', mat('#f4b4cb', rough=0.9))
    # heart garland across the top
    pts = [(-6, 5.4, 8.6), (-3, 5.4, 7.2), (0, 5.4, 6.8), (3, 5.4, 7.2), (6, 5.4, 8.6)]
    C.curve('string', pts, 0.03, mat=mat('#ffffff'))
    for k, x in enumerate((-4.5, -2.6, -0.8, 1.0, 2.8, 4.6)):
        z = 8.0 - 1.3 * math.cos(x / 6 * math.pi / 1.2) - 0.2
        heart((x, 5.2, z - 0.55), 0.55, mat(('#ff5d8f', '#ff9ac0', '#ffffff')[k % 3]), rot=(math.pi / 2, 0, math.pi))
    # bed with heart pillow, bottom left
    box((-3.0, 2.0, -6.4), (4.4, 2.6, 1.4), mat('#ffffff'), bevel=0.25)
    box((-3.0, 2.0, -5.5), (4.4, 2.4, 0.5), mat('#ff9ac0'), bevel=0.2)
    box((-5.0, 3.1, -4.8), (0.4, 0.4, 3.6), mat('#c98fae'), bevel=0.1)
    heart((-2.0, 0.6, -4.6), 0.75, mat('#ff5d8f'), rot=(math.pi / 2 - 0.2, 0, math.pi))
    # rug and shelf
    cyl((1.5, -0.5, -7.15), 2.2, 0.08, mat('#ffffff'), scale=(1, 0.45, 1), ol=False)
    box((3.6, 5.5, 2.5), (2.4, 0.6, 0.2), mat('#c98fae'), bevel=0.04)
    for k, c in enumerate(('#7c5ce0', '#ff8a3d', '#4fb3ff', '#ffd34d')):
        box((2.85 + k * 0.42, 5.4, 3.15), (0.32, 0.5, 1.1 - k * 0.12), mat(c), bevel=0.03)
    cat(12, (2.6, 0.8, -5.0), 0.7, -0.2)


def room_yarn():
    room_shell('#f6f1ff', '#dccfff', stripes('#c2b0ef', '#b3a0e2', 1.2, 'X', 0.9))
    # shelves with yarn, top
    for z, xs in ((6.6, (-4.0, -2.8, -1.7)), (6.6, (2.0, 3.1, 4.2))):
        box(((xs[0] + xs[-1]) / 2, 5.4, z - 0.65), (3.8, 0.9, 0.2), mat('#a58bd6'), bevel=0.04)
        for k, x in enumerate(xs):
            yarn((x, 5.2, z), 0.5, ('#ff7eb0', '#ffd34d', '#5fc2b0', '#ff8a3d', '#7cc35e', '#4fb3ff')[(k + (0 if x < 0 else 3)) % 6])
    # basket bottom right with yarn
    cyl((3.2, 1.8, -6.5), 1.4, 1.4, stripes('#d9a86c', '#c4914f', 6, 'Z', 0.5), scale=(1, 0.75, 1))
    yarn((2.7, 1.6, -5.6), 0.65, '#ff7eb0')
    yarn((3.7, 1.9, -5.5), 0.6, '#5fc2b0')
    for sx in (-1, 1):
        cyl((3.2 + sx * 0.3, 1.6, -4.6), 0.05, 2.2, mat('#f4e2c6'), rot=(0, sx * 0.35, 0), ol=False)
    # big yarn ball with a loose thread
    yarn((-3.0, 0.3, -6.3), 0.95, '#ffd34d')
    C.curve('thread', [(-2.2, 0.0, -6.9), (-0.8, -0.6, -7.1), (0.6, -0.2, -7.15), (1.6, 0.6, -7.1)], 0.04, mat=mat('#ffd34d'))
    cat(16, (-0.4, 1.8, -4.9), 0.65, 0.1)


def room_clouds():
    sky_shell('#8fc8ff', '#e8f4ff')
    cm = mat('#ffffff', rough=0.9)
    for x, z, s in ((-3.6, 7.6, 1.1), (3.4, 5.4, 1.0), (-4.0, 1.8, 0.8), (4.2, -1.5, 0.9), (-3.4, -5.0, 1.2), (3.0, -6.4, 1.3),
                    (0.0, -7.6, 1.5)):
        cloud((x, 4, z), s, cm)
    # hot air balloon, top right
    bal = ball((3.6, 3, 8.3), 1.1, stripes('#ff6f61', '#ffd34d', 2.2, 'X', 0.5), scale=(1, 1, 1.15))
    cone((3.6, 3, 7.1), 0.55, 0.32, 0.5, mat('#ff6f61'))
    for sx in (-1, 1):
        cyl((3.6 + sx * 0.32, 3, 6.6), 0.02, 0.7, mat('#5a4a44'), ol=False)
    box((3.6, 3, 6.15), (0.6, 0.5, 0.45), mat('#c98a4b'), bevel=0.05)
    # birds
    bm = mat('#4a3530')
    for x, z in ((-1.5, 8.4), (-0.8, 8.8), (-1.0, 7.9)):
        C.curve('bird', [(x - 0.25, 3, z + 0.1), (x, 3, z - 0.05), (x + 0.25, 3, z + 0.1)], 0.03, mat=bm)
    cat(10, (-3.2, 2.6, -4.2), 0.55, 0.2)


def room_dots():
    room_shell('#fffbe6', '#ffe9a3', checker('#ffffff', '#ffe08a', 1.2))
    # kitchen tiles band
    plane((0, 5.95, -3.2), (40, 4.0), checker('#fff6d0', '#ffeaa0', 1.6), rot=(math.pi / 2, 0, 0))
    # hanging lamps
    for x in (-3.2, 3.2):
        cyl((x, 4.5, 8.6), 0.02, 3.0, mat('#4a3530'), ol=False)
        cone((x, 4.5, 6.9), 0.9, 0.2, 0.7, mat('#ff6b6b'))
        ball((x, 4.5, 6.45), 0.25, flat_emit('#fff4c4', 6), ol=False)
    # counter with treats
    box((0, 2.5, -6.2), (14, 2.2, 2.0), mat('#f4d27a'), bevel=0.1)
    box((0, 2.5, -5.1), (14.2, 2.4, 0.25), mat('#ffffff'), bevel=0.05)
    cyl((-3.4, 2.2, -4.2), 0.42, 1.4, mat('#ffffff', rough=0.3))
    cyl((-3.4, 2.2, -3.35), 0.22, 0.35, mat('#4fb3ff'))
    cyl((3.0, 2.2, -4.92), 0.9, 0.08, mat('#ffffff'))
    ball((3.0, 2.0, -4.7), 0.5, mat('#9fb8d8', rough=0.35), scale=(1.2, 0.4, 0.45))
    cone((3.75, 2.0, -4.7), 0.3, 0.02, 0.4, mat('#9fb8d8', rough=0.35), rot=(0, -math.pi / 2, 0), scale=(0.4, 1, 1))
    for x in (-1.6, -1.0):
        ball((x, 1.9, -4.7), 0.32, mat('#ffe14d'), scale=(1.25, 1, 1))
    cat(17, (0.9, 2.3, -3.6), 0.62, -0.15)
    cat(7, (-4.4, 0.0, -5.6), 0.5, 0.35)


def room_bubbles():
    sky_shell('#ffd6c2', '#fff0e0', mat('#f7d9a6', rough=0.95), ground_z=-7.0)
    sun = ball((-2.8, 7, 6.6), 1.4, flat_emit('#ffe08a', 2.2), ol=False)
    plane((0, 6.5, -5.2), (60, 3.2), mat('#5fc2c9', rough=0.4), rot=(math.pi / 2, 0, 0))
    plane((0, 6.4, -4.25), (60, 0.25), flat_emit('#ffffff', 0.8), rot=(math.pi / 2, 0, 0))
    # umbrella
    cyl((-3.2, 2.0, -4.6), 0.07, 5.0, mat('#ffffff'))
    cone((-3.2, 2.0, -1.9), 2.2, 0.08, 1.0, stripes('#ff6f61', '#ffffff', 2.5, 'X', 0.5), verts=16)
    # beach ball and shells
    ball((3.0, 0.5, -6.3), 0.75, stripes('#ff6f61', '#ffffff', 2.0, 'X', 0.5))
    for x, c in ((1.2, '#ffb3a7'), (-1.0, '#fff2e6')):
        cone((x, -0.6, -6.9), 0.28, 0.02, 0.2, mat(c), rot=(math.pi / 2 - 0.3, 0, 0), verts=12)
    # soap bubbles
    gm = bubble_mat()
    for x, z, r in ((2.8, 6.0, 0.45), (3.6, 4.6, 0.3), (-4.2, 3.2, 0.35), (4.0, 1.5, 0.22), (-3.6, 8.4, 0.25)):
        b = ball((x, 1.0, z), r, gm, ol=False)
        ball((x - r * 0.35, 1.0 - r, z + r * 0.4), r * 0.18, flat_emit('#ffffff', 2), ol=False)
    cat(19, (0.6, 1.6, -5.3), 0.6, -0.1)


ROOMS = [room_paws, room_leaves, room_stars, room_fish, room_hearts, room_yarn, room_clouds, room_dots, room_bubbles]


def main():
    wanted = {int(a) for a in sys.argv[1:]}
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    from PIL import Image
    for i, fn in enumerate(ROOMS):
        if wanted and i not in wanted:
            continue
        setup()
        fn()
        png = os.path.join(TMP, f'room{i}.png')
        bpy.context.scene.render.filepath = png
        bpy.ops.render.render(write_still=True)
        out = os.path.join(OUT, f'{i}.webp')
        Image.open(png).convert('RGB').save(out, 'WEBP', quality=80, method=6)
        print('wrote', out, os.path.getsize(out))


if __name__ == '__main__':
    main()
