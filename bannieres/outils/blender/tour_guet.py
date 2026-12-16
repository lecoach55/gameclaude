"""16/12 : tour de guet de la carte refaite (l'ancienne, trapue et évasée, se lisait comme un cône de pierre gris).
Tour ronde élancée en moellons sur un socle de rochers, porte de bois, meurtrières, chemin de ronde en encorbellement,
créneaux, toit conique de bardeaux et oriflamme. Outils de lieux_peints.py.
Usage : /home/claude/bpyenv/bin/python tour_guet.py dossier_sortie → lv_tour.webp + .json"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lieux_peints.py')).read()
exec(src.split('\n# puits')[0])
import bpy, math, random
random.seed(7)
sc = scene(); P = mat('moellons', (.72, .7, .66, 1), 'mur3.jpg', 1.6); P1 = PIERRE(); B = BOIS()
BS = mat('bois_sombre', (.42, .3, .2, 1), 'poutre.jpg', 2)
BARD = mat('bardeaux', (.42, .32, .25, 1), 'bois.jpg', 5)
ROC = mat('roc', (.62, .6, .55, 1), 'mur3.jpg', .6)
NOIR = mat('noir', (.03, .03, .03, 1))
DRAP = mat('drap', (.55, .08, .06, 1), r=.9)
# socle de rochers
for k in range(9):
    a = k / 9 * 6.28 + random.random() * .4; d = 1.0 + random.random() * .25
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.26 + random.random() * .16, location=(math.cos(a) * d, math.sin(a) * d, .05))
    o = bpy.context.object; bpy.ops.object.shade_smooth(); o.scale = (1, .9, .45); o.rotation_euler = (random.random(), random.random(), random.random()); ob(o, ROC)
cyl(1.05, .35, (0, 0, .17), P1, 28)                        # soubassement
cyl(.82, 3.3, (0, 0, .35 + 1.65), P, 28, .7)               # fût légèrement conique
for z in (1.0, 2.3): cyl(.84 - z * .035, .1, (0, 0, z), P1, 28)   # cordons de pierre
# porte et meurtrières (face caméra = -Y)
boite((.42, .2, .7), (0, -.8, .7), BS); boite((.5, .14, .08), (0, -.83, 1.08), P1)
for z, x in ((1.7, -.25), (2.55, .2)): boite((.07, .2, .3), (x, -.74, z), NOIR)
# encorbellement, chemin de ronde, créneaux
for k in range(16):
    a = k / 16 * 6.28; boite((.12, .2, .22), (math.cos(a) * .76, math.sin(a) * .76, 3.55), P1, (0, 0, a))
cyl(.95, .22, (0, 0, 3.75), P1, 28)
for k in range(12):
    a = (k + .5) / 12 * 6.28; boite((.26, .16, .26), (math.cos(a) * .86, math.sin(a) * .86, 3.99), P, (0, 0, a))
# toit conique de bardeaux sur poteaux
for k in range(6):
    a = k / 6 * 6.28; cyl(.045, .55, (math.cos(a) * .7, math.sin(a) * .7, 4.13), BS, 8)
cyl(1.05, 2.7, (0, 0, 5.67), BARD, 16, .02); bpy.ops.object.shade_flat()  # pans nets (lissé, le cône devenait un bulbe)
cyl(.03, .9, (0, 0, 7.2), BS, 6)
boite((.36, .02, .22), (.19, 0, 7.5), DRAP)
rendre(sc, 'tour', 1100)
