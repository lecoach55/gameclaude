"""REMPLACÉ le 03/12 au soir par le rendu Blender (DESERT=1 AIGUILLES=1 PEINT=1 RES_M=900 montagnes.py, puis nettoyage/recadrage
de montagnes_hd.py et couleurs calées par histogramme sur la sortie de ce script) — gardé pour la palette de référence.
Montagnes du désert (03/12) : à partir des montagnes normales (mont_X_h/_b), grès ocre en couches horizontales,
ombres chaudes, pied plus clair (sable accumulé). Les montagnes grises détonnaient sur le sable.
Usage : python3 montagnes_sable.py jeu/imp [--essai dossier]  → mont_X_s_h.webp / mont_X_s_b.webp + entrées imp.json"""
import sys, glob, os, json, numpy as np
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[sys.argv.index('--essai') + 1] if '--essai' in sys.argv else D
rng = np.random.default_rng(11); meta = json.load(open(f'{D}/imp.json'))
def bruit(H, W, s):
    b = rng.random((H // s + 2, W // s + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((b * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
for f in sorted(glob.glob(f'{D}/mont_?_[hb].webp')):
    n = os.path.basename(f); v = n[-6]; base = n[:6]; nom = f'{base}_s_{v}'
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255; rgb, al = a[..., :3], a[..., 3]; H, W = al.shape
    lum = rgb @ np.array([.3, .59, .11])
    l = np.clip((lum - .04) / .62, 0, 1) ** .9
    # palette grès : ombre brun-rouge chaud → lumière ocre clair
    ombre = np.array([.26, .15, .09]); mid = np.array([.58, .40, .26]); clair = np.array([.86, .73, .55])
    c = np.where(l[..., None] < .5, ombre + (mid - ombre) * (l[..., None] / .5), mid + (clair - mid) * ((l[..., None] - .5) / .5))
    # couches horizontales ondulées (plus marquées dans les zones moyennes)
    yy = np.arange(H)[:, None] * np.ones((1, W)); ond = bruit(H, W, 40) * 14 + bruit(H, W, 12) * 4
    st = np.sin((yy + ond) / max(3.0, H / 42) * np.pi)
    c *= (1 + .07 * st * (1 - np.abs(l - .55) * 1.4).clip(0, 1))[..., None]
    c *= (.92 + .16 * bruit(H, W, 6))[..., None]
    # pied : sable accumulé (bas de chaque colonne opaque éclairci et désaturé vers la teinte du sol)
    ymax = np.array([np.where(al[:, x] > .1)[0].max() if (al[:, x] > .1).any() else 0 for x in range(W)])
    pied = np.clip(1 - (ymax[None, :] - yy) / (H * .12), 0, 1) * (al > .1)
    sol = np.array([.86, .74, .55]); c = c * (1 - .55 * pied[..., None]) + sol * .55 * pied[..., None]
    o = np.dstack([np.clip(c, 0, 1), al]); Image.fromarray((o * 255).astype(np.uint8)).save(f'{OUT}/{nom}.webp', 'WEBP', quality=84, method=6)
    meta[nom] = dict(meta[n[:-5]]); print(nom, W, H)
if OUT == D: json.dump(meta, open(f'{D}/imp.json', 'w'), separators=(',', ':'))
