# Montagnes de la carte en haute définition (02/12) : rendu Blender à 900 px (RES_M=900 montagnes.py), puis
#  - nettoyage des grains isolés (ouverture morphologique de l'alpha) et recadrage,
#  - couleurs calées sur les montagnes actuelles (histogramme par canal, opaque seulement) : même teinte que la v172,
#  - variantes lave (_l) et neige (_n) : rendu neige Blender quand il existe, sinon transfert de couleur appris
#    pixel à pixel entre l'ancienne image _h et l'ancienne variante (mêmes dimensions).
# ATTENTION : à usage unique — les couleurs sont calées sur les mont_*.webp présents dans jeu/imp (v172). Pour recommencer,
#   restaurer d'abord ces images : git checkout 8a71d18 -- bannieres/jeu/imp/mont_* bannieres/jeu/imp/imp.json
# Usage : python3 montagnes_hd.py /tmp/mhr /tmp/mhrn jeu/imp   (écrit mont_X_h/_l_h/_n_h.webp et met à jour imp.json)
import sys, os, json, numpy as np
from PIL import Image, ImageFilter
H, HN, D = sys.argv[1], sys.argv[2], sys.argv[3]
meta = json.load(open(os.path.join(H, 'imp_blender.json'))); metan = json.load(open(os.path.join(HN, 'imp_blender.json'))) if os.path.exists(os.path.join(HN, 'imp_blender.json')) else {}
J = json.load(open(os.path.join(D, 'imp.json')))
def charge(p): return np.asarray(Image.open(p).convert('RGBA'), dtype=np.float32)
def nettoie(a):
    m = Image.fromarray((a[..., 3] > 100).astype(np.uint8) * 255)
    o = m.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13))  # ouverture (+ marge)
    a[..., 3] *= np.asarray(o, dtype=np.float32) / 255
    bb = Image.fromarray(a[..., 3].astype(np.uint8)).point(lambda v: 255 if v > 10 else 0).getbbox()
    return a, bb
def appariement(src, ref, ms, mr):
    """histogramme de chaque canal de src (pixels ms) calé sur ref (pixels mr)"""
    out = src[..., :3].copy()
    for c in range(3):
        s = src[..., c][ms]; r = ref[..., c][mr]
        qs = np.linspace(0, 100, 101); ps = np.percentile(s, qs); pr = np.percentile(r, qs)
        out[..., c] = np.interp(src[..., c], ps, pr)
    return out
def lut(a_h, a_v, m):
    """transfert par canal appris entre deux images alignées (médiane de v pour chaque niveau de h)"""
    L = np.zeros((3, 256), np.float32)
    for c in range(3):
        h = a_h[..., c][m].astype(int); v = a_v[..., c][m]
        for k in range(256):
            s = v[h == k]; L[c, k] = np.median(s) if len(s) > 3 else np.nan
        x = np.arange(256); ok = ~np.isnan(L[c]); L[c] = np.interp(x, x[ok], L[c][ok])
    return L
for nom, m in sorted(meta.items()):
    if not nom.startswith('mont_'): continue
    b = nom[:-2]  # mont_a
    a = charge(os.path.join(H, nom + '.webp')); a, bb = nettoie(a); a = a[bb[1]:bb[3], bb[0]:bb[2]]
    px, py = m['px'] - bb[0], m['py'] - bb[1]
    old = charge(os.path.join(D, nom + '.webp')); mo = old[..., 3] > 200; mn = a[..., 3] > 200
    a[..., :3] = appariement(a, old, mn, mo)
    hd = {'w': a.shape[1], 'h': a.shape[0], 'px': round(px, 1), 'py': round(py, 1), 'ppm': m['ppm'], 'haut': m['haut'], 'larg': m['larg']}
    for suf in ('_h', '_l_h', '_n_h'):
        k = b + suf; v = a.copy()
        if suf == '_n_h' and (b + '_n_h') in metan:
            n = charge(os.path.join(HN, b + '_n_h.webp')); n, bbn = nettoie(n); n = n[bb[1]:bb[3], bb[0]:bb[2]]
            if n.shape == a.shape:
                oldv = charge(os.path.join(D, k + '.webp')); v = n.copy(); v[..., :3] = appariement(n, oldv, n[..., 3] > 200, oldv[..., 3] > 200)
        elif suf != '_h':
            oldv = charge(os.path.join(D, k + '.webp')); L = lut(old, oldv, mo & (oldv[..., 3] > 200))
            for c in range(3): v[..., c] = L[c][np.clip(a[..., c], 0, 255).astype(int)]
        Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)).save(os.path.join(D, k + '.webp'), 'WEBP', quality=84, method=6)
        J[k] = dict(hd); print(k, hd)
json.dump(J, open(os.path.join(D, 'imp.json'), 'w'), separators=(',', ':'))
