"""Repeint un rendu 3D façon huile (Écluse n°3) : aplats à la Kuwahara, touches de pinceau orientées,
étalonnage ombres froides / lumières chaudes, brume des lointains, grain de toile, vignette.

Usage : python3 outils/peinture.py entree.png sortie.jpg [--brume 0.35] [--touche 7] [--qualite 84] [--alpha]
--alpha : garde la transparence (portraits, figurants) et sort un PNG/WebP.
"""
import sys, argparse
import numpy as np, cv2


def kuwahara(img, r):
    """Filtre de Kuwahara (4 quadrants) vectorisé : aplats nets aux bords, comme des coups de brosse."""
    f = img.astype(np.float32)
    k = r + 1
    moy = cv2.blur(f, (k, k), borderType=cv2.BORDER_REFLECT)
    moy2 = cv2.blur(f * f, (k, k), borderType=cv2.BORDER_REFLECT)
    var = (moy2 - moy * moy).sum(axis=2)
    h, w = var.shape
    best = np.full((h, w), np.inf, np.float32)
    out = np.zeros_like(f)
    for dy in (-r // 2, r // 2):
        for dx in (-r // 2, r // 2):
            M = np.float32([[1, 0, dx], [0, 1, dy]])
            v = cv2.warpAffine(var, M, (w, h), borderMode=cv2.BORDER_REFLECT)
            m = cv2.warpAffine(moy, M, (w, h), borderMode=cv2.BORDER_REFLECT)
            sel = v < best
            best[sel] = v[sel]
            out[sel] = m[sel]
    return out


def touches(h, w, taille, graine=3):
    """Champ de touches : bruit étiré dans le sens du pinceau (direction qui varie lentement)."""
    rng = np.random.default_rng(graine)
    g = max(1, taille // 3)   # grain de la touche (largeur du pinceau)
    bruit = cv2.resize(rng.standard_normal((h // g + 1, w // g + 1)).astype(np.float32), (w, h), interpolation=cv2.INTER_NEAREST)
    bruit = cv2.GaussianBlur(bruit, (0, 0), g * .5)
    res = np.zeros((h, w), np.float32)
    angles = (0, 35, 70, 110, 145)
    lent = cv2.resize(rng.random((max(2, h // 120), max(2, w // 120))).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    for i, a in enumerate(angles):
        k = np.zeros((taille * 2 + 1, taille * 2 + 1), np.float32)
        c = taille
        t = np.radians(a)
        for s in range(-taille, taille + 1):
            k[int(round(c + s * np.sin(t))), int(round(c + s * np.cos(t)))] = 1
        k /= k.sum()
        b = cv2.filter2D(bruit, -1, k)
        poids = np.clip(1 - np.abs(lent * len(angles) - i - .5), 0, 1)
        res += b * poids
    res /= (res.std() + 1e-6)
    return res


def peindre(img, brume=.35, touche=7, alpha=None, graine=3, rayon=0, force=1.0, deja=False, gain=1.0, sat=.85):
    h, w = img.shape[:2]
    r = rayon or max(3, int(round(w / 280)))
    if deja:   # déjà peint par huile.py : seulement l'étalonnage, la brume, la toile, la vignette
        base = img.astype(np.float32) * gain; force = force * .35
    else:
        base = kuwahara(img, r)
        base = cv2.bilateralFilter(base.astype(np.float32), 5, 18, 5)
    x = base / 255.0
    # étalonnage : ombres vers le bleu-vert, lumières vers l'ocre, saturation un peu relevée dans les tons moyens
    lum = (x[..., 0] * .114 + x[..., 1] * .587 + x[..., 2] * .299)[..., None]
    ombre = np.array([.46, .36, .22], np.float32)    # BGR : bleu-vert sombre
    lumiere = np.array([.55, .78, .98], np.float32)   # BGR : ocre clair
    ton = ombre * (1 - lum) + lumiere * lum
    x = x * .82 + ton * x * .38
    gris = (x[..., 0] * .114 + x[..., 1] * .587 + x[..., 2] * .299)[..., None]
    x = gris + (x - gris) * (sat if deja else 1.18)
    if deja:   # noirs relevés et teintés (jamais d'encre pure), comme la référence
        x = .055 * np.array([1.05, 1.0, .9], np.float32) + x * .95
    # touches de pinceau : modulent la valeur et un peu la teinte
    t = touches(h, w, touche, graine)[..., None]
    x = x * (1 + .06 * force * t) + .016 * force * t * np.array([1.0, -.4, -.6], np.float32)
    # brume des lointains (le haut de l'image est plus loin en isométrique)
    if brume > 0:
        y = np.linspace(1, 0, h, dtype=np.float32)[:, None, None]
        f = np.clip((y - .35) / .65, 0, 1) ** 1.5 * brume
        couleur_brume = np.array([.52, .5, .44], np.float32)
        x = x * (1 - f) + couleur_brume * f
    # grain de toile
    rng = np.random.default_rng(graine + 1)
    toile = (rng.standard_normal((h // 2 + 1, w // 2 + 1)).astype(np.float32))
    toile = cv2.resize(toile, (w, h))[..., None]
    trame = (np.sin(np.arange(w)[None, :] * 1.9) * np.sin(np.arange(h)[:, None] * 1.7)).astype(np.float32)[..., None]
    x = x * (1 + .018 * toile + .012 * trame)
    # vignette
    if alpha is None:
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        d = ((xx / w - .5) ** 2 * 1.2 + (yy / h - .5) ** 2) ** .5
        x *= (1 - np.clip(d - .3, 0, 1) * .55)[..., None]
    out = np.clip(x * 255, 0, 255).astype(np.uint8)
    if alpha is not None:
        a = cv2.GaussianBlur(alpha, (3, 3), 0)
        out = np.dstack([out, a])
    return out


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('entree'); p.add_argument('sortie')
    p.add_argument('--brume', type=float, default=.35)
    p.add_argument('--touche', type=int, default=10)
    p.add_argument('--qualite', type=int, default=84)
    p.add_argument('--alpha', action='store_true')
    p.add_argument('--largeur', type=int, default=0)
    p.add_argument('--rayon', type=int, default=0)
    p.add_argument('--force', type=float, default=.55)
    p.add_argument('--deja-peint', action='store_true')
    p.add_argument('--gain', type=float, default=1.0)
    p.add_argument('--sat', type=float, default=.85)
    a = p.parse_args()
    img = cv2.imread(a.entree, cv2.IMREAD_UNCHANGED)
    alpha = None
    if img.shape[2] == 4:
        alpha = img[..., 3]
        img = img[..., :3]
        if a.alpha:
            # couleur derrière le transparent : étendre les bords pour que le filtre ne mélange pas du noir
            m = (alpha > 8).astype(np.uint8)
            img = cv2.inpaint(img, 1 - m, 3, cv2.INPAINT_TELEA)
        else:
            alpha = None
    if a.largeur:
        hh = int(img.shape[0] * a.largeur / img.shape[1])
        img = cv2.resize(img, (a.largeur, hh), interpolation=cv2.INTER_AREA)
        if alpha is not None:
            alpha = cv2.resize(alpha, (a.largeur, hh), interpolation=cv2.INTER_AREA)
    out = peindre(img, a.brume, a.touche, alpha if a.alpha else None, rayon=a.rayon, force=a.force, deja=a.deja_peint, gain=a.gain, sat=a.sat)
    if a.sortie.endswith('.jpg'):
        cv2.imwrite(a.sortie, out, [cv2.IMWRITE_JPEG_QUALITY, a.qualite])
    elif a.sortie.endswith('.webp'):
        cv2.imwrite(a.sortie, out, [cv2.IMWRITE_WEBP_QUALITY, a.qualite])
    else:
        cv2.imwrite(a.sortie, out)
    print(a.sortie, out.shape)
