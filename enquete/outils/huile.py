"""Peinture à l'huile « par touches » (façon Disco Elysium) : de vraies touches de pinceau posées une à une, des plus grosses
aux plus fines, chacune orientée le long des formes (perpendiculaire au gradient) et colorée d'après le rendu 3D.
Les touches fines ne sont posées que là où la toile s'écarte encore du rendu : bords nets et détails sur les objets,
grands aplats brossés ailleurs (« hiérarchie des bords »). Méthode de Hertzmann (1998), écrite pour numpy + OpenCV.

Usage : python3 outils/huile.py rendu.png sortie.jpg [--rayons 18,9,4] [--seuil 22] [--alpha] [--qualite 84] [--graine 3]
Ensuite peinture.py peut ajouter étalonnage, brume, toile et vignette (--deja-peint).
"""
import sys, argparse
import numpy as np, cv2


def directions(ref):
    g = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = cv2.GaussianBlur(g, (0, 0), 2)
    gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3)
    # tenseur de structure lissé : directions stables même dans les aplats
    jxx, jyy, jxy = (cv2.GaussianBlur(a, (0, 0), 6) for a in (gx * gx, gy * gy, gx * gy))
    ang = .5 * np.arctan2(2 * jxy, jxx - jyy)   # direction du gradient dominant
    force = np.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2)
    return ang + np.pi / 2, force   # la touche suit le bord (perpendiculaire au gradient)


def peindre_touches(img, rayons=(18, 9, 4), seuil=22.0, graine=3, masque=None):
    rng = np.random.default_rng(graine)
    h, w = img.shape[:2]
    ang, force = directions(img)
    toile = cv2.GaussianBlur(img, (0, 0), rayons[0]).astype(np.float32)   # sous-couche
    poser = np.ones((h, w), bool) if masque is None else masque > 8
    for R in rayons:
        ref = cv2.GaussianBlur(img, (0, 0), R * .5).astype(np.float32)
        diff = np.abs(toile - ref).sum(2)
        pas = max(2, int(R * .8))
        pts = []
        for y0 in range(0, h, pas):
            for x0 in range(0, w, pas):
                y1, x1 = min(h, y0 + pas), min(w, x0 + pas)
                bloc = diff[y0:y1, x0:x1]
                if R != rayons[0] and bloc.mean() < seuil:
                    continue
                j = np.unravel_index(np.argmax(bloc), bloc.shape)
                yy, xx = y0 + j[0], x0 + j[1]
                if poser[yy, xx]:
                    pts.append((yy, xx))
        rng.shuffle(pts)
        L = R * 4
        for (yy, xx) in pts:
            c = ref[yy, xx]
            c = np.clip(c * (1 + rng.normal(0, .035)) + rng.normal(0, 3.5, 3), 0, 255)
            poly = [(xx, yy)]
            x, y, a0 = float(xx), float(yy), ang[yy, xx]
            dx, dy = np.cos(a0), np.sin(a0)
            for k in range(int(L / max(2, R * .6))):
                iy, ix = int(y), int(x)
                if not (0 <= iy < h and 0 <= ix < w):
                    break
                if k > 1 and np.abs(ref[iy, ix] - c).sum() > 60:   # la touche s'arrête au changement de couleur
                    break
                a = ang[iy, ix]
                nx, ny = np.cos(a), np.sin(a)
                if nx * dx + ny * dy < 0:
                    nx, ny = -nx, -ny
                dx, dy = .6 * dx + .4 * nx, .6 * dy + .4 * ny
                n = (dx * dx + dy * dy) ** .5 + 1e-9; dx, dy = dx / n, dy / n
                x += dx * R * .6; y += dy * R * .6
                poly.append((int(x), int(y)))
            cv2.polylines(toile, [np.array(poly, np.int32)], False, c.tolist(), max(1, int(R)), cv2.LINE_AA)
    return np.clip(toile, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('entree'); p.add_argument('sortie')
    p.add_argument('--rayons', default='18,9,4')
    p.add_argument('--seuil', type=float, default=22)
    p.add_argument('--alpha', action='store_true')
    p.add_argument('--qualite', type=int, default=84)
    p.add_argument('--graine', type=int, default=3)
    a = p.parse_args()
    img = cv2.imread(a.entree, cv2.IMREAD_UNCHANGED)
    alpha = None
    if img.shape[2] == 4:
        alpha = img[..., 3]; img = img[..., :3]
        img = cv2.inpaint(img, (alpha < 8).astype(np.uint8), 3, cv2.INPAINT_TELEA)
    out = peindre_touches(img, tuple(int(r) for r in a.rayons.split(',')), a.seuil, a.graine, alpha if a.alpha else None)
    if a.alpha and alpha is not None:
        out = np.dstack([out, alpha])
    prm = [cv2.IMWRITE_JPEG_QUALITY, a.qualite] if a.sortie.endswith('.jpg') else [cv2.IMWRITE_WEBP_QUALITY, a.qualite] if a.sortie.endswith('.webp') else []
    cv2.imwrite(a.sortie, out, prm)
    print(a.sortie, out.shape)
