# Atlas des arbres de la carte 3D, repris des imposteurs Poly Haven (CC0) de Bannières (vue 'h', 52°).
# usage : python3 arbres_atlas.py  -> jeu/tex3d/arbres.webp + jeu/tex3d/arbres.json, puis pack_tex3d.py
import os, json
from PIL import Image, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.abspath(os.path.join(ICI, '../../..'))
IMP = os.path.join(RAC, 'bannieres/jeu/imp'); SORT = os.path.join(RAC, 'couronnes-et-lignees/jeu/tex3d')
NOMS = ['feuillu_a', 'feuillu_b', 'sapin_a', 'sapin_b', 'sapin_c', 'jeune_a', 'arbuste_a']
CW, CH = 128, 144  # case de l'atlas
meta = json.load(open(os.path.join(IMP, 'imp.json')))
atlas = Image.new('RGBA', (CW * len(NOMS), CH), (0, 0, 0, 0)); out = {}
for k, nom in enumerate(NOMS):
    im = Image.open(os.path.join(IMP, nom + '_h.webp')).convert('RGBA'); m = meta[nom + '_h']
    bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); im = im.crop(bb)
    px, py = m['px'] - bb[0], m['py'] - bb[1]
    s = min(CW / im.width, CH / im.height); w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    im = im.resize((w, h), Image.LANCZOS)
    # couleurs étendues sous les pixels transparents (pas de liseré sombre au filtrage)
    rgb = im.convert('RGB'); a = im.getchannel('A'); fond = rgb.filter(ImageFilter.BoxBlur(6))
    for _ in range(3): fond = Image.composite(rgb, fond.filter(ImageFilter.BoxBlur(3)), a.point(lambda v: 255 if v > 30 else 0))
    im = Image.merge('RGBA', (*fond.split(), a))
    ox, oy = k * CW + (CW - w) // 2, CH - h
    atlas.paste(im, (ox, oy))
    out[nom] = {'u0': ox / atlas.width, 'u1': (ox + w) / atlas.width, 'v0': 1 - (oy + h) / CH, 'v1': 1 - oy / CH,
                'pied': round(1 - py * s / h, 4), 'asp': round(h / w, 4), 'larg': m['larg']}
atlas.save(os.path.join(SORT, 'arbres.webp'), 'WEBP', quality=82, method=6)
json.dump(out, open(os.path.join(SORT, 'arbres.json'), 'w'), indent=1)
print('atlas', atlas.size, os.path.getsize(os.path.join(SORT, 'arbres.webp')), 'octets')
