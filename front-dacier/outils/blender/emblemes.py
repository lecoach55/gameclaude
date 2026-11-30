"""Front d'Acier — insignes des nations rendus dans Blender (écusson métallique émaillé + symbole en relief).
  /home/claude/bpyenv/bin/python emblemes.py <sortie>"""
import sys, os, math, bpy, bmesh
from mathutils import Vector as V
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/emb'; os.makedirs(OUT, exist_ok=True)
FAC = {'val': ('#2f5f9a', 'etoile'), 'kor': ('#a83a30', 'chevrons'), 'sar': ('#3f7d46', 'couronne'), 'esk': ('#b8902f', 'eclair'), 'neu': ('#6b675c', 'cercle')}
def hexrgb(h): h = h.lstrip('#'); return tuple((int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4))
def mat(n, c, metal, rough):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; return m
def poly(pts, ep, z, m, bev=0.02):
    bm = bmesh.new(); vs = [bm.verts.new((x, y, z)) for x, y in pts]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, ep))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    try: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=2, affect='EDGES', clamp_overlap=True)
    except Exception: pass
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def ecu(s=1.0):
    pts = []
    for i in range(21): a = math.pi * i / 20; pts.append((math.cos(math.pi - a) * 0.8 * s, (-0.25 - math.sin(a) * 0.75) * s))
    return [(-0.8 * s, 0.85 * s), (0.8 * s, 0.85 * s)] + pts[::-1][::-1][::-1] if False else [(-0.8 * s, 0.85 * s)] + [(0.8 * s, 0.85 * s)] + [(p[0], p[1]) for p in reversed(pts)][::-1][::-1]
def symbole(nom, z, m):
    if nom == 'etoile':
        pts = [(math.cos(math.pi / 2 + k * math.pi / 5) * (0.55 if k % 2 == 0 else 0.22), 0.05 + math.sin(math.pi / 2 + k * math.pi / 5) * (0.55 if k % 2 == 0 else 0.22)) for k in range(10)]
        poly(pts, 0.08, z, m, 0.015)
    elif nom == 'chevrons':
        for k in range(3):
            y = 0.35 - k * 0.32; poly([(-0.55, y - 0.25), (0, y), (0.55, y - 0.25), (0.55, y - 0.1), (0, y + 0.15), (-0.55, y - 0.1)], 0.08, z, m, 0.012)
    elif nom == 'couronne':
        poly([(-0.5, -0.25), (0.5, -0.25), (0.55, 0.3), (0.28, 0.05), (0, 0.42), (-0.28, 0.05), (-0.55, 0.3)], 0.08, z, m, 0.015)
        poly([(-0.52, -0.42), (0.52, -0.42), (0.52, -0.3), (-0.52, -0.3)], 0.08, z, m, 0.012)
    elif nom == 'eclair':
        poly([(0.1, 0.62), (-0.32, 0.0), (-0.02, 0.0), (-0.18, -0.6), (0.34, 0.12), (0.04, 0.12), (0.22, 0.62)], 0.08, z, m, 0.012)
    else:
        bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=40, radius=0.42)
        r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, verts=[e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, 0.08))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0.05, z)); me = bpy.data.meshes.new('c'); bm.to_mesh(me); o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
for f, (coul, sym) in FAC.items():
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    acier = mat('acier', (0.75, 0.72, 0.62), 1.0, 0.28); email = mat('email', hexrgb(coul), 0.0, 0.25); or_ = mat('or', (0.85, 0.66, 0.3), 1.0, 0.22)
    E = ecu(1.0); poly(E, 0.12, 0, acier, 0.04)
    E2 = ecu(0.86); poly([(x, y + 0.02) for x, y in E2], 0.06, 0.12, email, 0.01)
    symbole(sym, 0.18, acier if f == 'esk' else or_)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.05; cam.location = (0, -0.05, 5); cam.rotation_euler = (0, 0, 0)
    for rot, en in [((35, -25, 0), 6.0), ((-40, 30, 0), 1.0)]:
        l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(l); l.data.energy = en; l.rotation_euler = [math.radians(x) for x in rot]
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.48, 0.52, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 160
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'AgX'
    sc.render.filepath = os.path.join(OUT, f + '.png'); bpy.ops.render.render(write_still=True); print('✓', f, flush=True)
