"""Renard d'ambiance de la carte (15/12, idée Olden Era : animaux qui vivent sur la carte).
Modèle « Fox » du dépôt glTF-Sample-Assets de Khronos : maillage de PixelMannen (CC0), squelette et animations de tomkranis (CC BY 4.0),
conversion glTF de @AsoboStudio et @scurest (CC BY 4.0). Rendu Cycles vu à 52° comme les autres imposteurs de la carte.
Usage : /home/claude/bpyenv/bin/python renard.py Fox.glb dossier_sortie
→ renard.webp : 4 rangées de NF images (marche puis « Survey » = regarde autour, tourné vers la gauche ; puis les mêmes vers la droite,
  rendues et non retournées pour garder l'ombre du bon côté), + renard.json."""
import bpy, math, sys, os, json
from mathutils import Vector
GLB, OUT = sys.argv[-2], sys.argv[-1]; os.makedirs(OUT, exist_ok=True)
NF = 8; R = 160; LONG = .62  # longueur du renard en unités de carte (une case = 1)
bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
d = Vector((-.75, -.45, .62)).normalized()
ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 4.5; ld.color = (1, .9, .76); ld.angle = math.radians(4)
lo = bpy.data.objects.new('s', ld); lo.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(lo)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .5, .35, 1); bg.inputs[1].default_value = .7
bpy.ops.import_scene.gltf(filepath=GLB)
arm = next(o for o in sc.objects if o.type == 'ARMATURE'); mesh = next(o for o in sc.objects if o.type == 'MESH')
print('actions', [a.name for a in bpy.data.actions])
def act(nom): return next(a for a in bpy.data.actions if nom.lower() in a.name.lower())
# taille et orientation : le renard regarde +Y dans le glTF importé → on le tourne vers +X (droite de l'écran)
arm.animation_data_create(); arm.animation_data.action = act('Walk'); sc.frame_set(1); bpy.context.view_layer.update()
def bornes():
    dg = bpy.context.evaluated_depsgraph_get(); me = mesh.evaluated_get(dg).to_mesh(); M = mesh.matrix_world
    P = [M @ v.co for v in me.vertices]; mesh.evaluated_get(dg).to_mesh_clear()
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])
mn, mx = bornes(); lg = max(mx.x - mn.x, mx.y - mn.y)
racine = bpy.data.objects.new('racine', None); sc.collection.objects.link(racine); arm.parent = racine
racine.scale = (LONG / lg,) * 3
racine.rotation_euler = (0, 0, -math.pi / 2 if (mx.y - mn.y) > (mx.x - mn.x) else 0)
bpy.context.view_layer.update(); mn, mx = bornes()
racine.location = (-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z); bpy.context.view_layer.update()
# ombre portée sur un sol attrapeur d'ombres
bpy.ops.mesh.primitive_plane_add(size=6); sol = bpy.context.object; sol.is_shadow_catcher = True
el = math.radians(52); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = LONG * 1.5
cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
cz = .18; cam.location = (0, -100 * math.cos(el), cz + 100 * math.sin(el)); cam.rotation_euler = (math.pi / 2 - el, 0, 0)
sc.render.resolution_x = sc.render.resolution_y = R; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
from PIL import Image
feuille = Image.new('RGBA', (R * NF, R * 4))
rz0 = racine.rotation_euler.z
for ligne, (nom, sens) in enumerate([('Walk', 0), ('Survey', 0), ('Walk', 1), ('Survey', 1)]):
    racine.rotation_euler.z = rz0 + math.pi * sens; racine.location.x = -racine.location.x if ligne == 2 else racine.location.x; racine.location.y = -racine.location.y if ligne == 2 else racine.location.y
    a = act(nom); arm.animation_data.action = a; f0, f1 = a.frame_range
    for k in range(NF):
        sc.frame_set(int(round(f0 + (f1 - f0) * k / NF))); png = f'{OUT}/_r{ligne}{k}.png'; sc.render.filepath = png; bpy.ops.render.render(write_still=True)
        feuille.paste(Image.open(png).convert('RGBA'), (k * R, ligne * R)); os.remove(png)
from bpy_extras.object_utils import world_to_camera_view
p = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
from PIL import ImageEnhance
a0 = feuille.getchannel('A'); feuille = ImageEnhance.Color(feuille.convert('RGB')).enhance(.78).convert('RGBA'); feuille.putalpha(a0)
# 15/12 (graphiste) : ombre adoucie — pixels d'ombre (très sombres) floutés et à moitié transparents
import numpy as np
from PIL import ImageFilter
A = np.array(feuille); lum = A[:, :, :3].max(2); om = lum < 30
corps = np.where(om, 0, A[:, :, 3]).astype('uint8'); omb = np.where(om, A[:, :, 3], 0).astype('uint8')
omb = (np.array(Image.fromarray(omb).filter(ImageFilter.GaussianBlur(2.2))) * .5).astype('uint8')
A[:, :, 3] = np.maximum(corps, omb); A[corps == 0, :3] = (10, 8, 6); feuille = Image.fromarray(A, 'RGBA')
feuille.save(f'{OUT}/renard.webp', 'WEBP', quality=86, method=6)
json.dump({'nf': NF, 'R': R, 'px': round(p.x * R, 1), 'py': round((1 - p.y) * R, 1), 'ppm': round(R / cd.ortho_scale, 3)}, open(f'{OUT}/renard.json', 'w'))
print('FINI renard', feuille.size)
