"""Hutte de la Horde refaite (02/12) : toit de chaume en trois couches hirsutes à frange irrégulière, mur de rondins verticaux,
socle de pierres, peau tendue en porte, défenses d'os et totem. Mêmes outils que ville_peints.py.
Usage : ELEV=8 /home/claude/bpyenv/bin/python hutte2.py dossier_sortie → lv_v_hutte.webp (+ .json) ; copier en jeu/imp/mv_v_hutte.webp
et reporter w, h, px, py, ppm, larg dans MAISV.v_hutte (rendu3d.js)."""
import os, math, random
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ville_peints.py')).read().split('# --- bâtiments de ville vus presque de face')[0]
exec(src)
from mathutils import Vector, noise

def chaume_couche(r, h, z, M, graine, frange=.18):
    """cône de chaume bosselé, bas en frange irrégulière (mèches)"""
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r, radius2=0, depth=h, location=(0, 0, z + h / 2), end_fill_type='NOTHING')
    o = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=10); bpy.ops.object.mode_set(mode='OBJECT')
    for v in o.data.vertices:
        p = v.co; a = math.atan2(p.y, p.x); t = (p.z + h / 2) / h  # 0 en bas, 1 en haut
        d = 1 + .07 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, t * 4 + graine))) + .035 * math.sin(a * 46 + graine)
        p.x *= d; p.y *= d
        if t < .08:  # frange : mèches qui pendent de longueurs variées
            p.z -= frange * (.5 + .5 * noise.noise(Vector((math.cos(a) * 9, math.sin(a) * 9, graine)))) * (1 - t / .08)
    mod = o.modifiers.new('s', 'SOLIDIFY'); mod.thickness = .06
    bpy.ops.object.shade_smooth(); return ob(o, M)

VAR = os.environ.get('VAR', '')  # 20/12 : VAR=b → hutte basse et large à deux jupes, peaux tendues, sans totem (variante pour casser la répétition)
sc = scene(); B = BOIS(); random.seed(4 if not VAR else 9)
# 21/12 : VAR=c → longue maison : construction de la variante b étirée ×1,8 en largeur, chaume plus sombre
VB = VAR in ('b', 'c')
KR = 1.22 if VB else 1.0; KH = (.78 if VAR == 'b' else .72) if VB else 1.0
CH = mat('chaume_h2', (.78, .64, .42, 1) if not VAR else (.66, .56, .4, 1) if VAR == 'b' else (.56, .46, .32, 1), 'chaume.jpg', 2.2, r=.95)
CH2 = mat('chaume_h3', (.62, .5, .33, 1), 'chaume.jpg', 2.6, r=.95)
RON = mat('rondins2', (.62, .45, .3, 1), 'ecorce.jpg', 3.0, r=.9)
# socle de pierres sèches
for k in range(26):
    a = k / 26 * 6.283; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.17 + random.random() * .06, location=(math.cos(a) * 1.2 * KR, math.sin(a) * 1.2 * KR, .1))
    o = bpy.context.object; o.scale = (1.2, 1, .7); ob(o, PIERRE())
# mur de rondins verticaux
for k in range(34):
    a = k / 34 * 6.283; hh = (1.55 + random.random() * .12) * KH
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.115, depth=hh, location=(math.cos(a) * 1.12 * KR, math.sin(a) * 1.12 * KR, hh / 2 + .05))
    bpy.ops.object.shade_smooth(); ob(bpy.context.object, RON)
cyl(1.05 * KR, 1.5 * KH, (0, 0, .8 * KH), mat('torchis', (.42, .3, .2, 1), r=.95), 24)  # intérieur (bouche les jours entre rondins)
# toit en trois couches + chapeau
if VB:
    chaume_couche(2.15, 1.0, 1.12, CH, 5.3, .22); chaume_couche(1.45, 1.05, 1.62, CH2, 6.1, .16)
    PE = mat('peaux', (.32, .22, .14, 1), r=.9)
    for k in range(4):  # peaux tendues posées sur le chaume
        a = .5 + k * 1.5 + random.random() * .4; bpy.ops.mesh.primitive_plane_add(size=1, location=(math.cos(a) * 1.25, math.sin(a) * 1.25, 1.62))
        o = bpy.context.object; o.scale = (.55, .4, 1); o.rotation_euler = (0, .7, a); ob(o, PE)
else:
    chaume_couche(1.75, 1.15, 1.42, CH, 1.3)
    chaume_couche(1.3, 1.0, 1.95, CH2, 2.7, .14)
    chaume_couche(.8, .85, 2.5, CH, 4.1, .1)
for k in range(9):  # perches qui dépassent au sommet
    a = k / 9 * 6.283; bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.035, depth=.7, location=(math.cos(a) * .08, math.sin(a) * .08, 3.45 if not VAR else 2.6), rotation=(math.sin(a) * .35, -math.cos(a) * .35, 0))
    ob(bpy.context.object, B)
# porte en peau tendue sur cadre
boite((.7, .06, 1.0 * KH), (0, -1.2 * KR, .65 * KH), mat('peau2', (.1, .06, .03, 1), r=.95))
for sx in (-1, 1): cyl(.05, 1.2 * KH, (sx * .4, -1.24 * KR, .65 * KH), B, 8)
OS = mat('os_h', (.86, .8, .66, 1), r=.6)
for sx in (-1, 1):
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=.09, depth=1.0, location=(sx * .62, -1.3 * KR, 1.35 * KH - (.25 if VAR else 0)), rotation=(.45, -sx * .55, 0)); bpy.ops.object.shade_smooth(); ob(bpy.context.object, OS)
# totem
if not VAR: cyl(.12, 2.6, (1.55, -.35, 1.3), B, 10)
if not VAR:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.2, location=(1.55, -.35, 2.7)); ob(bpy.context.object, OS)
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.05, depth=.45, location=(1.55 + sx * .17, -.35, 2.85), rotation=(0, sx * .6, 0)); ob(bpy.context.object, OS)
if VAR == 'c':
    for o in list(sc.objects):
        if o.type == 'MESH':
            o.location.x *= 1.8
            if o.location.y > -1.1 * KR: o.scale.x *= 1.8  # porte, montants et défenses gardent leur largeur
rendre(sc, 'v_hutte' + ('_' + VAR if VAR else ''), 480)
