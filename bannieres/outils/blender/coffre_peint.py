"""16/12 (graphiste : le coffre de la carte se lisait comme une cale de carton rayée) : coffre au trésor rendu dans Blender.
Caisse de planches sombres, couvercle bombé, ferrures et coins de fer, serrure dorée, quelques pièces d'or au pied.
Outils de lieux_peints.py. Usage : ROT=25 /home/claude/bpyenv/bin/python coffre_peint.py dossier → lv_coffre.webp + .json"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lieux_peints.py')).read()
exec(src.split('\n# puits')[0])
import bpy, math, random
random.seed(3)
sc = scene()
BOISC = mat('bois_coffre', (.42, .27, .16, 1), 'poutre.jpg', 3)
FER = mat('fer', (.07, .065, .06, 1), r=.75, m=.6)
OR = mat('or', (1, .72, .25, 1), r=.25, m=1)
L, W, H = 1.0, .62, .5
boite((L, W, H), (0, 0, H / 2), BOISC)
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=W / 2, depth=L, location=(0, 0, H), rotation=(0, math.pi / 2, 0))
o = bpy.context.object; o.scale = (1, 1, .55); bpy.ops.object.shade_smooth(); ob(o, BOISC)
for x in (-.38, 0, .38):  # ferrures
    boite((.06, W + .02, H), (x, 0, H / 2), FER)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=W / 2 + .012, depth=.06, location=(x, 0, H), rotation=(0, math.pi / 2, 0))
    o = bpy.context.object; o.scale = (1, 1, .56); ob(o, FER)
for x in (-.5, .5):
    for y in (-.31, .31): boite((.06, .06, H + .01), (x, y, H / 2), FER)
boite((.16, .05, .2), (0, -W / 2 - .03, H - .02), OR)          # serrure
for k in range(5):                                                # pièces au pied
    a = random.random() * 6.28; d = .55 + random.random() * .3
    cyl(.07, .02, (math.cos(a) * d, math.sin(a) * d * .7 - .1, .01 + random.random() * .02), OR, 12)
rendre(sc, 'coffre', 700)
# puis (16/12) : lv_coffre.webp éclairci gamma 0,8 (trop sombre sur l'herbe du Mac)
