"""Piles de ressources de la carte rendues dans Blender (Cycles), vue 52° comme les autres imposteurs.
Usage : /home/claude/bpyenv/bin/python piles.py dossier_sortie  → pile_<res>_h.webp + .json (w, h, px, py, ppm, haut, larg)."""
import bpy, math, sys, os, json, random
from mathutils import Vector, noise
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
TX = '/home/claude/gameclaude/bannieres/jeu/tex3d/'
def scene():
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    d = Vector((-.75, -.45, .62)).normalized()
    ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 4.5; ld.color = (1, .9, .76); ld.angle = math.radians(4)
    lo = bpy.data.objects.new('s', ld); lo.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(lo)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .5, .35, 1); bg.inputs[1].default_value = .7
    return sc
def mat(nom, c, m=0, r=.5, em=None, tex=None, transm=0, ech=1):
    M = bpy.data.materials.new(nom); M.use_nodes = True; N = M.node_tree.nodes; L = M.node_tree.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = c; b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r
    if transm: b.inputs['Transmission Weight'].default_value = transm
    if em: b.inputs['Emission Color'].default_value = em; b.inputs['Emission Strength'].default_value = .6
    if tex:
        tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (ech, ech, ech); L.new(tc.outputs['Object'], mp.inputs[0])
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TX + tex); t.projection = 'BOX'; t.projection_blend = .3; L.new(mp.outputs[0], t.inputs[0])
        mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[2].default_value = c; L.new(t.outputs[0], mx.inputs[1]); L.new(mx.outputs[0], b.inputs['Base Color'])
    return M
def caillou(loc, r, M, g, rug=.35):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=loc); o = bpy.context.object
    for v in o.data.vertices:
        p = v.co.normalized(); v.co = p * r * (1 + rug * noise.noise(p * 1.7 + Vector((g, g * .3, 0)))); v.co.z *= .7
    o.data.materials.append(M); return o
def cristal(loc, h, r, M, rot):
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=r * .15, depth=h, location=loc, rotation=rot); o = bpy.context.object; o.data.materials.append(M)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=0, depth=h * .35, location=(loc[0], loc[1], loc[2] + h * .65), rotation=rot); bpy.context.object.data.materials.append(M); return o
def socle():  # petite flaque de terre sombre sous la pile (ancre visuelle)
    bpy.ops.mesh.primitive_circle_add(vertices=40, radius=.55, fill_type='NGON', location=(0, 0, .005)); o = bpy.context.object
    o.data.materials.append(mat('terre', (.09, .07, .045, 1), r=1, tex='sol_terre.jpg', ech=.8)); return o
def rendre(sc, nom):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in sc.objects if o.type == 'MESH' for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    haut = mx.z - mn.z; larg = mx.x - mn.x
    from bpy_extras.object_utils import world_to_camera_view
    el = math.radians(52); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = max(larg, mx.y - mn.y, haut) * 1.3
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    c = (mn + mx) / 2; cam.location = (c.x, c.y - 100 * math.cos(el), c.z + 100 * math.sin(el)); cam.rotation_euler = (math.pi / 2 - el, 0, 0)
    R = 300; sc.render.resolution_x = sc.render.resolution_y = R
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    png = f'{OUT}/{nom}_brut.png'; sc.render.filepath = png; bpy.ops.render.render(write_still=True)
    p = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
    from PIL import Image
    im = Image.open(png).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); im = im.crop(bb)
    im.save(f'{OUT}/{nom}_h.webp', 'WEBP', quality=88, method=6)
    json.dump({'w': im.width, 'h': im.height, 'px': round(p.x * R - bb[0], 1), 'py': round((1 - p.y) * R - bb[1], 1), 'ppm': round(R / cd.ortho_scale, 3), 'haut': round(haut, 2), 'larg': round(larg, 2)}, open(f'{OUT}/{nom}_h.webp.json', 'w'))
    print('FINI', nom, im.size)
random.seed(4)
# 23/11 : couleurs franches (plus de verre laiteux ni d'émission qui délavait tout sous AgX), tas plus lisibles, ancrés au sol
def gemme(loc, r, M, rot):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=0, radius=r, location=loc, rotation=rot); o = bpy.context.object; o.scale.z = 1.3; o.data.materials.append(M); return o
# or : monceau de pièces + lingots
sc = scene(); OR = mat('or', (.8, .5, .1, 1), m=.9, r=.3, em=(.05, .025, 0, 1))
for k in range(170):
    a = random.random() * 6.28; d = random.random() ** .6 * .4; z = .26 * (1 - d / .42) ** 1.3 + .015
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.045, depth=.012, location=(math.cos(a) * d, math.sin(a) * d * .9, z * random.uniform(.75, 1.05)), rotation=(random.uniform(-.6, .6), random.uniform(-.6, .6), 0)); bpy.context.object.data.materials.append(OR)
for x, y, rz in [(-.3, .22, .3), (.28, .25, -.4), (.33, -.12, .9)]:
    bpy.ops.mesh.primitive_cube_add(size=.1, location=(x, y, .035), rotation=(0, 0, rz), scale=(1.7, .75, .6)); bpy.context.object.data.materials.append(OR)
rendre(sc, 'pile_or')
# bois : rondins couchés, vus de long
sc = scene(); EC = mat('ecorce', (.75, .6, .45, 1), r=.9, tex='ecorce.jpg', ech=2.2); BO = mat('bois_c', (.9, .7, .45, 1), r=.8, tex='bois.jpg', ech=4)
for rang, n in enumerate([4, 3, 2]):
    for k in range(n):
        y = (k - (n - 1) / 2) * .17; z = .085 + rang * .145
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.08, depth=.75, location=(random.uniform(-.03, .03), y, z), rotation=(0, math.pi / 2, random.uniform(-.06, .06))); o = bpy.context.object; o.data.materials.append(EC)
        for s in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.075, depth=.01, location=(s * .377, y, z), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(BO)
bpy.context.view_layer.update(); Rz = __import__('mathutils').Matrix.Rotation(.62, 4, 'Z')  # trois quarts : on voit les bouts des rondins
for o in sc.objects:
    if o.type == 'MESH': o.matrix_world = Rz @ o.matrix_world
rendre(sc, 'pile_bois')
# minerai : tas de blocs de fer sombres à éclats métalliques
sc = scene(); RO = mat('roc', (.42, .4, .4, 1), r=.85, tex='roche.jpg', ech=1.5); FE = mat('fer', (.22, .2, .22, 1), m=.7, r=.35, tex='roche2.jpg', ech=1.5)
for k, (x, y, r) in enumerate([(0, 0, .24), (.24, .1, .16), (-.24, .08, .17), (.08, -.22, .14), (-.12, .25, .12), (.2, -.12, .1), (-.2, -.15, .11), (.02, .14, .13)]):
    caillou((x, y, r * .6 + (.08 if k == 7 else 0)), r, FE if k % 3 else RO, k * 3.1)
rendre(sc, 'pile_minerai')
# soufre : 07/12 (« carton ») — croûte de soufre granuleuse sur une roche (au lieu de pics jaunes lisses en plastique) : grumeaux texturés, quelques petits cristaux mats
sc = scene(); RO6 = mat('roc6', (.38, .35, .31, 1), r=.92, tex='roche.jpg', ech=1.6)
SO = mat('soufre', (.9, .78, .2, 1), r=.85, tex='roche2.jpg', ech=2.4); SO2 = mat('soufre2', (.8, .66, .14, 1), r=.9, tex='roche.jpg', ech=3)
caillou((0, 0, -.02), .3, RO6, 2.7, .2).scale = (1.1, .95, .6)
random.seed(11)
for k in range(9):
    a = random.random() * 6.28; d = random.random() ** .6 * .2
    caillou((math.cos(a) * d, math.sin(a) * d * .9, .1 + (.2 - d) * .4), random.uniform(.06, .11), SO if k % 3 else SO2, random.random() * 9, .45)
for k in range(5):
    a = random.random() * 6.28; cristal((math.cos(a) * .09, math.sin(a) * .08, .2), random.uniform(.08, .13), .028, SO2, (math.cos(a) * .5, math.sin(a) * .5, 0))
rendre(sc, 'pile_soufre')
# cristal : grappe de prismes rouges irréguliers et facettés sur une pierre (23/11 : plus de polyèdres lisses)
sc = scene(); CR = mat('cristal', (.55, .02, .05, 1), r=.08, transm=.25, em=(.08, 0, .01, 1)); CR2 = mat('cristal2', (.75, .15, .18, 1), r=.08, transm=.15, em=(.1, .01, .02, 1)); RO3 = mat('roc3', (.35, .33, .32, 1), r=.9, tex='roche.jpg', ech=1.5)
caillou((0, 0, .04), .24, RO3, 4.2)
def prisme(loc, h, r, M, rot, n):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=loc, rotation=rot); o = bpy.context.object; o.data.materials.append(M)
    for v in o.data.vertices:
        if v.co.z > 0: v.co.x *= .55 + random.random() * .2; v.co.y *= .55 + random.random() * .2; v.co.z += random.uniform(.02, .09)
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r * .6, radius2=0, depth=h * .3, location=(0, 0, 0)); p = bpy.context.object; p.data.materials.append(M)
    p.parent = o; p.location = (0, 0, h * .62); p.scale.z = random.uniform(.8, 1.4)
prisme((0, 0, .36), .55, .085, CR, (0, 0, 0), 6)
for k in range(7):
    a = k / 7 * 6.28 + random.random() * .5; prisme((math.cos(a) * .13, math.sin(a) * .11, .22), random.uniform(.2, .42), random.uniform(.04, .065), CR2 if k % 3 == 0 else CR, (math.cos(a) * .6, math.sin(a) * .6, random.random()), random.choice((5, 6)))
rendre(sc, 'pile_cristal')
# gemmes : pierres taillées de couleurs profondes, en tas sur une pierre plate
sc = scene(); RO4 = mat('roc4', (.4, .37, .34, 1), r=.9, tex='roche.jpg', ech=1.5)
caillou((0, 0, -.02), .28, RO4, 2.2, .15)
cols = [(.26, .015, .03, 1), (.02, .16, .07, 1), (.025, .05, .22, 1)]  # 15/12 : rubis, émeraudes, saphirs seulement (5 couleurs vives faisaient « bonbons »)
GM = [mat('g%d' % k, c, r=.05, transm=.25, em=tuple(x * .05 for x in c[:3]) + (1,)) for k, c in enumerate(cols)]
for k in range(30):  # 07/12 : gemmes plus petites et plus nombreuses, à moitié prises dans la roche (moins « dés en plastique »)
    a = random.random() * 6.28; d = random.random() ** .7 * .24
    gemme((math.cos(a) * d, math.sin(a) * d * .9, .12 + (.2 - d) * .4 + random.random() * .03), random.uniform(.04, .06), GM[(k * 7) % 3 if k % 4 else 0], (random.random(), random.random(), random.random()))
rendre(sc, 'pile_gemmes')
# mercure : fioles et bonbonne de verre argenté
# 07/12 (« carton ») : plus de caisse rectangulaire — fioles posées sur une pierre plate et dans l'herbe, petite flaque d'argent vif
sc = scene(); VE = mat('verre', (.06, .1, .11, 1), r=.08); HG = mat('hg', (.62, .64, .66, 1), m=1, r=.18)  # 20/12 : verre sombre et reflets (la bonbonne bleu pâle faisait « dessin animé »); BO2 = mat('bouchon', (.45, .3, .18, 1), r=.8)
RO5 = mat('roc5', (.42, .4, .37, 1), r=.9, tex='roche.jpg', ech=1.5)
random.seed(5); caillou((0.03, 0, -.03), .34, RO5, 3.1, .18).scale = (1.15, .9, .55)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.19, location=(-.02, 0, .2), segments=48, ring_count=24); bpy.context.object.data.materials.append(VE); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(radius=.055, depth=.13, location=(-.02, 0, .42)); bpy.context.object.data.materials.append(VE)
bpy.ops.mesh.primitive_cylinder_add(radius=.048, depth=.06, location=(-.02, 0, .5)); bpy.context.object.data.materials.append(BO2)
for x, y, h, inc in [(.27, .06, .2, 0), (-.3, .1, .18, 0), (.18, -.2, .15, 0)]:
    bpy.ops.mesh.primitive_cylinder_add(radius=.055, depth=h, location=(x, y, .05 + h / 2), rotation=(inc, inc * .6, 0)); bpy.context.object.data.materials.append(HG); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(radius=.036, depth=.05, location=(x + inc * .1, y - inc * .06, .07 + h), rotation=(inc, inc * .6, 0)); bpy.context.object.data.materials.append(BO2)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.045, location=(.33, -.27, .0)); bpy.context.object.scale = (1.5, 1, .25); bpy.context.object.data.materials.append(HG); bpy.ops.object.shade_smooth()
rendre(sc, 'pile_mercure')
