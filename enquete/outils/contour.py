"""Finition des calques de personnages : contour à l'encre (comme les portraits affiche), liseré froid en haut de la
silhouette, ombre de contact sous les pieds (le rendu en holdout ne garde pas l'ombre portée).
Usage : python3 outils/contour.py calque.webp [sortie.webp]   (sur place si pas de sortie)
"""
import sys, cv2, numpy as np
src = sys.argv[1]; dst = sys.argv[2] if len(sys.argv) > 2 else src
im = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32)
a = im[..., 3] / 255
m = (a > .5).astype(np.uint8)
bord = cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32)
bord = cv2.GaussianBlur(bord, (0, 0), .7)
# contour : encre brun-noir posée sur le bord intérieur et un peu à l'extérieur
ext = cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(np.float32)
rgb = im[..., :3]
encre = np.array([18, 20, 26], np.float32)
rgb = rgb * (1 - bord[..., None] * .8) + encre * bord[..., None] * .8
# léger éclairage de contre-jour sur le haut de la silhouette (liseré clair)
haut = np.clip(m.astype(np.float32) - np.roll(m, 3, 0), 0, 1)
haut = cv2.GaussianBlur(haut, (0, 0), 1.0)
rgb = rgb + np.array([40, 50, 60], np.float32) * haut[..., None] * .3
dehors = ((a < .5) & (ext > 0))[..., None]
rgb = np.where(dehors, encre, rgb)   # le liseré extérieur est de l'encre, pas la couleur du pinceau
alpha = np.maximum(a, ext * .85 * (bord > .05))
# ombre de contact sous les pieds (le rendu en holdout ne garde pas l'ombre portée)
ys, xs = np.nonzero(m)
if len(ys):
    H, W = m.shape
    bas = ys.max(); larg = xs.max() - xs.min()
    pieds = xs[ys > bas - max(3, (bas - ys.min()) * .06)]
    cx = int(pieds.mean()); rx = int(max(6, larg * .55)); ry = int(max(3, rx * .3))
    ombre = np.zeros((H, W), np.float32)
    cv2.ellipse(ombre, (cx, int(bas - ry * .3)), (rx, ry), 0, 0, 360, 1, -1)
    ombre = cv2.GaussianBlur(ombre, (0, 0), max(2, ry * .7)) * .55
    ombre *= (1 - a)   # sous le personnage seulement
    rgb = np.where(ombre[..., None] > 0, np.array([10, 9, 12], np.float32) * (1 - a[..., None]) + rgb * a[..., None], rgb)
    alpha = np.maximum(alpha, ombre)
alpha = alpha * 255
out = np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)
cv2.imwrite(dst, out, [cv2.IMWRITE_WEBP_QUALITY, 80])
