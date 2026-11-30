"""Front d'Acier — image d'accueil rendue dans Blender (Cycles) : colonne blindée à l'aube dans la plaine.
  /home/claude/bpyenv/bin/python accueil_scene.py sortie.png [largeur hauteur echantillons]"""
import sys, os, math, random
import bpy
from mathutils import Vector as Vv
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/accueil.png'
_a = sys.argv[:]; sys.argv = [sys.argv[0], '/tmp/fda_inutile']
import vehicules as V
sys.argv = _a
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1600
H = int(sys.argv[3]) if len(sys.argv) > 3 else 900
ECH = int(sys.argv[4]) if len(sys.argv) > 4 else 48
random.seed(7)
V.vider(); V.MATS.clear()
sc = bpy.context.scene

def poser(fn, loc, rot, s=1.0):
    avant = set(bpy.data.objects)
    fn()
    nv = [o for o in bpy.data.objects if o not in avant]
    e = bpy.data.objects.new('grp', None); sc.collection.objects.link(e)
    for o in nv: o.parent = e
    e.location = loc; e.rotation_euler = (0, 0, math.radians(rot)); e.scale = (s, s, s)
    return e

# sol : plan subdivisé et bosselé, texture photo
bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0))
sol = bpy.context.active_object
m = sol.modifiers.new('sub', 'SUBSURF'); m.levels = 0; m.render_levels = 0; m.subdivision_type = 'SIMPLE'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=80); bpy.ops.object.mode_set(mode='OBJECT')
tex = bpy.data.textures.new('bosses', 'CLOUDS'); tex.noise_scale = 25
d = sol.modifiers.new('dep', 'DISPLACE'); d.texture = tex; d.strength = 4
ms = bpy.data.materials.new('sol'); ms.use_nodes = True; nt = ms.node_tree; b = nt.nodes['Principled BSDF']
img = nt.nodes.new('ShaderNodeTexImage')
ph = '/home/claude/gameclaude/front-dacier/jeu/tex/pre.jpg'
img.image = bpy.data.images.load(ph)
mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (40, 40, 40)
tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = 0.56; hs.inputs['Saturation'].default_value = 0.9; hs.inputs['Value'].default_value = 0.9
nt.links.new(img.outputs['Color'], hs.inputs['Color']); nt.links.new(hs.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.95
sol.data.materials.append(ms)

# colonne de chars et VBCI qui avance vers la caméra
V.MATS.clear()
for i, (x, y, r) in enumerate([(-2, -8, -28), (14, 16, -15), (-18, 30, -20), (28, 50, -10), (0, 76, -18)]):
    poser(V.char if i % 2 == 0 else V.vbci, (x, y, 0.2), r)
for k in range(10):   # groupe de combat : en marche le long de la colonne, à genou ou couché en couverture
    pose = V.soldat if k % 3 == 0 else (V.soldat_genou if k % 3 == 1 else V.soldat_couche)
    poser(pose, (-14 + random.random() * 6, -2 + k * 2.6, 0.2), -20 + random.random() * 20)
he = poser(V.helico, (-24, 44, 15), -30, 1.3)
he2 = poser(V.helico, (30, 80, 26), -15, 1.0)
V.camo(V.MATS['peinture'], (0.30, 0.33, 0.22))
# arbres : cônes et sphères au loin (silhouettes dans la brume)
mt = bpy.data.materials.new('arbre'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.08, 0.12, 0.05, 1)
mtr = bpy.data.materials.new('tronc'); mtr.use_nodes = True; mtr.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.08, 0.06, 0.04, 1)
def arbre(x, y, h):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.35, depth=h * 0.5, location=(x, y, h * 0.25)); bpy.context.active_object.data.materials.append(mtr)
    for q in range(4):
        rr = h * random.uniform(0.18, 0.28)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=rr, subdivisions=2, location=(x + random.uniform(-1, 1) * h * 0.15, y + random.uniform(-1, 1) * h * 0.15, h * random.uniform(0.5, 0.85)))
        o = bpy.context.active_object; o.data.materials.append(mt); bpy.ops.object.shade_smooth()
        dm = o.modifiers.new('d', 'DISPLACE'); dm.texture = tex; dm.strength = rr * 0.4
for k in range(70):   # haie au loin et bosquets
    x = random.uniform(-260, 260); y = random.uniform(110, 300)
    if abs(x) < 40 and y < 160: continue
    arbre(x, y, random.uniform(9, 16))
for k in range(25):
    arbre(random.uniform(-90, -40), random.uniform(20, 90), random.uniform(8, 14))
# fumée : volume léger derrière la colonne
bpy.ops.mesh.primitive_cube_add(size=1, location=(10, 110, 25)); fu = bpy.context.active_object; fu.scale = (90, 40, 30)
mf = bpy.data.materials.new('fumee'); mf.use_nodes = True; nf = mf.node_tree; nf.nodes.remove(nf.nodes['Principled BSDF'])
vol = nf.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = 0.02; vol.inputs['Color'].default_value = (0.7, 0.65, 0.6, 1)
nf.links.new(vol.outputs['Volume'], nf.nodes['Material Output'].inputs['Volume']); fu.data.materials.append(mf)

# herbes hautes au premier plan (Poly Haven grass_medium_01, CC0), en copies liées
gm = '/home/claude/phmod/grass_medium_01/grass_medium_01.gltf'
if os.path.exists(gm):
    avant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=gm)
    srcs = [o for o in bpy.data.objects if o not in avant and o.type == 'MESH']
    for k in range(260):
        src = random.choice(srcs); o = src.copy(); sc.collection.objects.link(o)
        o.location = (random.uniform(-40, 25), random.uniform(-44, -5), 0.1); o.rotation_euler = (0, 0, random.uniform(0, 6.28))
        sz = random.uniform(1.5, 3.0); o.scale = (sz, sz, sz)
    for o in srcs: o.hide_render = True
# poussière soulevée par la colonne
for (x, y) in [(-2, 0), (14, 24), (-18, 38)]:
    bpy.ops.mesh.primitive_uv_sphere_add(radius=6, location=(x + 2, y + 6, 2)); pu = bpy.context.active_object; pu.scale = (1.6, 2.2, 0.6)
    mp = bpy.data.materials.new('poussiere'); mp.use_nodes = True; np_ = mp.node_tree; np_.nodes.remove(np_.nodes['Principled BSDF'])
    vp = np_.nodes.new('ShaderNodeVolumePrincipled'); vp.inputs['Density'].default_value = 0.06; vp.inputs['Color'].default_value = (0.75, 0.66, 0.5, 1)
    np_.links.new(vp.outputs['Volume'], np_.nodes['Material Output'].inputs['Volume']); pu.data.materials.append(mp)
# lumière d'aube, ciel HDRI
sc.world = bpy.data.worlds.new('monde'); sc.world.use_nodes = True; wn = sc.world.node_tree
bg = wn.nodes['Background']; env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load('/home/claude/peint/ciel.hdr')
wn.links.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.75
s = bpy.data.objects.new('soleil', bpy.data.lights.new('soleil', 'SUN')); sc.collection.objects.link(s)
s.data.energy = 3.6; s.data.color = (1, 0.82, 0.6); s.data.angle = math.radians(2); s.rotation_euler = (math.radians(76), 0, math.radians(-140))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 30; cam.location = (-15, -30, 2.2)
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 26; cam.data.dof.aperture_fstop = 5.6
cam.rotation_euler = (Vv((4, 8, 3.5)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ECH; sc.cycles.use_denoising = True
sc.render.resolution_x = W; sc.render.resolution_y = H
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = -0.1
sc.render.filepath = OUT; sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print('✓', OUT)
