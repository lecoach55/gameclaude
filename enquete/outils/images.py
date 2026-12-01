#!/usr/bin/env python3
"""Fabrique toutes les images d'Écluse n°3 : rendus Blender (décors + calques + portraits) puis repeinte « huile », vers jeu/img/.
Usage : python3 outils/images.py [--sans-rendu] [--echantillons 40] [decors|portraits|cartes|tout]
Décors : un fond par lieu + un calque transparent par personnage (héros, Iris, Lulu, Castagne). Portraits : affiche.py.
Cartes de compétences : cartes.py (dessin procédural, sans Blender).
Prérequis : sh outils-communs/blender/installer.sh ; modèles Poly Haven dans $MODELES (défaut /home/claude/art/models, liste dans ART.md) ; textures Poly Haven dans $TEX (défaut /home/claude/art/tex) :
  python3 outils-communs/phget.py cobblestone_floor_04,brick_4,old_wood_floor,decrepit_wallpaper,peeling_painted_wall,rusty_metal_02,dark_wooden_planks,concrete_block_wall,brown_planks_05,painted_worn_brick,rusty_corrugated_iron 1k Diffuse
  (dans $TEX) ; MakeHuman CC0 dans $MH (défaut /tmp/mh) : python3 -I cage-et-gloire/outils/mh_dl.py /tmp/mh + cibles
  universal-{male,female}-young-averagemuscle-{min,max}weight, universal-male-young-maxmuscle-maxweight, universal-male-old-averagemuscle-maxweight.
"""
import os, subprocess, sys, cv2
ICI = os.path.dirname(os.path.abspath(__file__))
JEU = os.path.join(ICI, '..', 'jeu', 'img')
BPY = '/home/claude/bpyenv/bin/python'
TMP = '/tmp/ecluse3_rendus'
args = sys.argv[1:]
quoi = [a for a in args if a in ('decors', 'portraits', 'cartes', 'tout')] or ['tout']
ech = args[args.index('--echantillons') + 1] if '--echantillons' in args else '40'
env = dict(os.environ, MH=os.environ.get('MH', '/tmp/mh'))
os.makedirs(TMP, exist_ok=True); os.makedirs(JEU, exist_ok=True)
SCENES = ['quai', 'piquet', 'chambre', 'bar', 'syndicat', 'maison', 'gazette']
PERSOS = ['heros', 'iris', 'odile', 'lulu', 'morel', 'castagne', 'marthe', 'simone']
if quoi[0] in ('decors', 'tout'):
    for s_ in SCENES:
        if '--sans-rendu' not in args:
            subprocess.run([BPY, os.path.join(ICI, 'decors.py'), s_, TMP, '1600', ech], env=env, check=True, capture_output=True)
    # v4 : touches de pinceau (huile.py) + étalonnage ART.md (peinture.py --deja-peint) + encre des calques (contour.py)
    subprocess.run([sys.executable, os.path.join(ICI, 'repeindre.py'), TMP, ','.join(SCENES)], check=True)
if quoi[0] in ('portraits', 'tout'):
    if '--sans-rendu' not in args:
        subprocess.run([BPY, os.path.join(ICI, 'portraits.py'), env['MH'], TMP] + PERSOS, env=env, check=True, capture_output=True)
    for n in PERSOS:
        subprocess.run([sys.executable, os.path.join(ICI, 'affiche.py'), os.path.join(TMP, n + '.png'), os.path.join(JEU, 'p_' + n + '.webp'), n], check=True)
        print('portrait', n)
if quoi[0] in ('cartes', 'tout'):
    subprocess.run([sys.executable, os.path.join(ICI, 'cartes.py'), JEU], check=True)
