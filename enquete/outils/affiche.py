"""Portraits « affiche peinte » d'Écluse n°3 (façon portraits de Disco Elysium) : aplats posterisés sur une rampe de couleurs
propre au personnage, contours sombres au pinceau, fond de couleur franche avec une grande touche derrière la tête.
Usage : python3 outils/affiche.py rendu.png sortie.webp nom   (rendu = portrait Blender avec transparence, cf. portraits.py)
"""
import sys
import numpy as np, cv2

sys.path.insert(0, __import__('os').path.dirname(__file__))
from peinture import kuwahara, touches

H = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255   # '#rrggbb' → BGR 0-1
PAL = {   # fond, rampe sombre → clair
    'heros':    ('#d9822b', ['#1d1a2e', '#5e3a3a', '#b57a52', '#f1d2a0']),
    'iris':     ('#2f7f86', ['#121c26', '#2e4a63', '#8a9ea4', '#ebe2cf']),
    'odile':    ('#b33a2e', ['#261212', '#743628', '#cf8a5a', '#f6dcb0']),
    'lulu':     ('#e0b23a', ['#1f1a12', '#56462a', '#c29654', '#f8e6b8']),
    'morel':    ('#5d7a3e', ['#111411', '#38382f', '#9f785a', '#e6cba2']),
    'castagne': ('#6d5c8a', ['#15131e', '#474060', '#b6978a', '#f2e4d8']),
    'marthe':   ('#3a5a8a', ['#0f131d', '#383e5e', '#99897f', '#ece0cc']),
    'simone':   ('#c0622a', ['#1a1210', '#4d3a2c', '#b98f6a', '#f4e4c6']),
}


def rampe(lum, couleurs):
    """Carte de dégradé : luminance 0-1 → couleur interpolée sur la rampe, par paliers adoucis (posterisation)."""
    n = len(couleurs) - 1
    niveaux = 6
    q = np.round(lum * niveaux) / niveaux                     # paliers
    q = cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1.2)   # bords de paliers un peu fondus
    t = np.clip(q, 0, 1) * n
    i = np.clip(t.astype(int), 0, n - 1)
    f = (t - i)[..., None]
    C = np.stack([H(c) for c in couleurs])
    return C[i] * (1 - f) + C[i + 1] * f


def affiche(img, alpha, nom, graine=5):
    fond_hex, ramp = PAL.get(nom, PAL['heros'])
    h, w = img.shape[:2]
    base = kuwahara(img, 8) / 255.0
    lum = base[..., 0] * .114 + base[..., 1] * .587 + base[..., 2] * .299
    lo, hi = np.percentile(lum[alpha > 128], [3, 97])
    lum = np.clip((lum - lo) / (hi - lo + 1e-6), 0, 1) ** 1.15
    lum = cv2.bilateralFilter(lum.astype(np.float32), 7, .08, 4)          # aplats plus calmes, bords gardés
    peint = rampe(lum, ramp)
    peint = peint * .7 + base * .3                          # garder un souvenir des couleurs (peau, vêtements)
    # contours : bords de la silhouette + arêtes fortes de luminance, en traits sombres
    a = (alpha > 128).astype(np.uint8)
    bord = cv2.morphologyEx(a, cv2.MORPH_GRADIENT, np.ones((5, 5), np.uint8))
    aretes = cv2.Canny((cv2.GaussianBlur(lum, (0, 0), 1.4) * 255).astype(np.uint8), 45, 120)
    aretes = cv2.dilate(aretes, np.ones((2, 2), np.uint8)) * (cv2.erode(a, np.ones((9, 9), np.uint8)))
    trait = np.clip(bord * 1.0 + (aretes > 0) * .55, 0, 1)
    trait = cv2.GaussianBlur(trait.astype(np.float32), (0, 0), 1.0)[..., None]
    encre = H(ramp[0])
    peint = peint * (1 - trait * .85) + encre * trait * .85
    # fond : couleur franche, grande touche plus claire derrière la tête, vignette
    fond = np.ones((h, w, 3), np.float32) * H(fond_hex)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    tache = np.exp(-(((xx - w * .58) / (w * .38)) ** 2 + ((yy - h * .34) / (h * .3)) ** 2))
    fond = fond * (1 + .28 * tache[..., None])
    fond *= (1 - np.clip(((xx / w - .5) ** 2 + (yy / h - .45) ** 2) ** .5 - .25, 0, 1) * .9)[..., None]
    t = cv2.GaussianBlur(touches(h, w, 40, graine), (0, 0), 5)[..., None]
    t /= (t.std() + 1e-6)
    fond = fond * (1 + .06 * t)
    peint = peint * (1 + .02 * t)
    al = cv2.GaussianBlur(alpha.astype(np.float32) / 255, (0, 0), .8)[..., None]
    out = fond * (1 - al) + peint * al
    # grain de papier
    rng = np.random.default_rng(graine)
    out = out * (1 + .03 * rng.standard_normal((h, w, 1)).astype(np.float32))
    return np.clip(out * 255, 0, 255).astype(np.uint8)


def portrait_huile(img, alpha, nom, graine=5):
    """v4 : portrait peint par touches (huile.py) — traits lisibles, pas de postérisation ; teinte du personnage en léger
    glacis ; fond sombre brossé avec une lueur de sa couleur derrière la tête (comme les portraits de Disco Elysium)."""
    from huile import peindre_touches
    fond_hex, ramp = PAL.get(nom, PAL['heros'])
    h, w = img.shape[:2]
    e = w / 480   # rendu HD (960 px) : touches plus larges en pixels, même aspect
    p = peindre_touches(img, tuple(max(2, round(r * e)) for r in (12, 6, 3)), 18, graine, alpha).astype(np.float32) / 255
    lum = p[..., 0] * .114 + p[..., 1] * .587 + p[..., 2] * .299
    lo, hi = np.percentile(lum[alpha > 128], [2, 98])
    l2 = np.clip((lum - lo) / (hi - lo + 1e-6), 0, 1)
    glacis = rampe(l2, ramp)
    p = p * .72 + glacis * .28
    p = np.clip((p - .5) * 1.12 + .52, 0, 1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    fond = np.ones((h, w, 3), np.float32) * H(fond_hex) * .38
    lueur = np.exp(-(((xx - w * .55) / (w * .42)) ** 2 + ((yy - h * .33) / (h * .32)) ** 2))
    fond = fond * (1 + 1.2 * lueur[..., None])
    t = cv2.GaussianBlur(touches(h, w, 40, graine), (0, 0), 4)[..., None]; t /= (t.std() + 1e-6)
    fond = fond * (1 + .1 * t)
    fond *= (1 - np.clip(((xx / w - .5) ** 2 + (yy / h - .45) ** 2) ** .5 - .2, 0, 1) * 1.3)[..., None]
    a = (alpha > 128).astype(np.uint8)
    bord = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8)[..., None]
    p = p * (1 - bord * .6) + H(ramp[0]) * bord * .6
    al = cv2.GaussianBlur(alpha.astype(np.float32) / 255, (0, 0), .8)[..., None]
    out = fond * (1 - al) + p * al
    rng = np.random.default_rng(graine)
    out = out * (1 + .025 * rng.standard_normal((h, w, 1)).astype(np.float32))
    return np.clip(out * 255, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    src, dst, nom = sys.argv[1:4]
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    alpha = im[..., 3]
    rgb = cv2.inpaint(im[..., :3], (alpha < 8).astype(np.uint8), 3, cv2.INPAINT_TELEA)
    out = portrait_huile(rgb, alpha, nom) if '--affiche' not in sys.argv else affiche(rgb, alpha, nom)
    L = 800 if im.shape[1] >= 900 else 400   # rendu HD → portrait 800×1000 pour l'écran Retina de l'app Mac
    out = cv2.resize(out, (L, L * 5 // 4), interpolation=cv2.INTER_AREA)
    cv2.imwrite(dst, out, [cv2.IMWRITE_WEBP_QUALITY, 86] if dst.endswith('.webp') else [])
    print(dst)
