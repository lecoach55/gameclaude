"""17/12 : variantes désert des massifs (mont_e_s, mont_f_s) rendues dans Blender (MASSIF=1 DESERT=1 AIGUILLES=1 PEINT=1 RES_M=900 SEULS=ef montagnes.py),
nettoyées et calées par histogramme sur les anciennes images _s (même méthode que montagnes_hd.py). Usage : python3 montagnes_massifs_sable.py /tmp/mhs jeu/imp"""
import sys, os, json, numpy as np
from PIL import Image, ImageFilter
sys.argv, args = sys.argv[:1] + ['x', 'x', 'x'], sys.argv[1:]
HS, D = args
src = open(os.path.join(os.path.dirname(__file__), 'montagnes_hd.py')).read().split('for nom, m in sorted(meta.items()):')[0].split('H, HN, D = sys.argv[1], sys.argv[2], sys.argv[3]')[1].split('\n', 2)[2]
exec(src)
meta = json.load(open(os.path.join(HS, 'imp_blender.json'))); J = json.load(open(os.path.join(D, 'imp.json')))
for nom, m in sorted(meta.items()):
    a = charge(os.path.join(HS, nom + '.webp')); a, bb = nettoie(a); a = a[bb[1]:bb[3], bb[0]:bb[2]]
    old = charge(os.path.join(D, nom + '.webp')); a[..., :3] = appariement(a, old, a[..., 3] > 200, old[..., 3] > 200)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, nom + '.webp'), 'WEBP', quality=84, method=6)
    J[nom] = {'w': a.shape[1], 'h': a.shape[0], 'px': round(m['px'] - bb[0], 1), 'py': round(m['py'] - bb[1], 1), 'ppm': m['ppm'], 'haut': m['haut'], 'larg': m['larg']}; print(nom, J[nom])
json.dump(J, open(os.path.join(D, 'imp.json'), 'w'), separators=(',', ':'))
