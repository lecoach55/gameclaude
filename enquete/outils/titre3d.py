"""Image de l'écran titre : le quai de l'écluse vu depuis la rive sud, à hauteur d'homme.
Le policier se tient sous le réverbère, Iris un peu en retrait ; l'eau du sas au premier plan.
Usage : MH=/tmp/mh /home/claude/bpyenv/bin/python outils/titre3d.py /tmp/titre.png [largeur] [échantillons]
Puis : python3 outils/huile.py … (voir repeindre.py) et jeu/img/titre.jpg."""
import math
import os
import sys

import bpy
from mathutils import Vector as V

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decors as D


def main(sortie, largeur=1600, ech=40):
    sc = D.vider()
    D.scene_quai('ecluse')
    D.figure('heros', (3.75, 3.55), math.radians(12))
    D.figure('iris', (5.1, 4.5), math.radians(-25))
    D.brume_volume((4, 0, 3), (40, 30, 8), .02, (.8, .85, 1.0))
    # nuit plus noire que la vue de jeu : pas de lampe d'appoint, ciel assombri (la brume ne doit briller que sous le réverbère)
    for l in bpy.data.objects:
        if l.type == 'LIGHT' and l.name.startswith('appoint'):
            l.data.energy = 0
        if l.type == 'LIGHT' and l.data.type == 'SUN':
            l.data.energy *= .35
    w = bpy.context.scene.world
    if w and w.use_nodes:
        for n in w.node_tree.nodes:
            if n.type == 'BACKGROUND':
                n.inputs['Strength'].default_value *= .25
    # caméra perspective, debout sur la rive sud, qui regarde le réverbère par-dessus le sas
    c = bpy.data.cameras.new('cam_titre')
    c.lens = 34
    c.clip_end = 300
    o = bpy.data.objects.new('cam_titre', c)
    bpy.context.collection.objects.link(o)
    o.location = V((5.9, -5.9, 2.3))
    cible = V((6.7, 3.8, 2.0))
    o.rotation_euler = (cible - o.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = o
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = ech
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.resolution_x = largeur
    sc.render.resolution_y = int(largeur * .625)
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.render.filepath = sortie
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    main(a[0], int(a[1]) if len(a) > 1 else 1600, int(a[2]) if len(a) > 2 else 40)
