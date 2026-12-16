"""16/12 (graphiste : « maquette de modélisme ») : patine des maisons à colombages du Bastion (mv_col_*.webp).
Tuiles moins orange (saturation −30 %, un peu plus sombres), crépi moins blanc (ocre clair) avec coulures sombres
qui descendent sous le toit et sous les fenêtres. Usage : python3 colombages_patine.py dossier_origine dossier_imp"""
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
for f in sorted(glob.glob(f'{src}/mv_col_*.webp')):
    A = np.array(Image.open(f).convert('RGBA')).astype(np.float32); h, w = A.shape[:2]
    r, g, b = A[..., 0], A[..., 1], A[..., 2]; mx = A[..., :3].max(2); S = (mx - A[..., :3].min(2)) / (mx + 1); l = .3 * r + .59 * g + .11 * b
    toit = np.clip((r - g - 30) / 30, 0, 1) * (g > b)
    crepi = np.clip((l - 150) / 40, 0, 1) * np.clip((.2 - S) / .1, 0, 1)
    gris = np.stack([l, l, l], -1)
    out = A[..., :3] * (1 - toit[..., None] * .3) + gris * (toit[..., None] * .3); out *= 1 - toit[..., None] * .1
    # coulures : bruit étiré verticalement, plus fort en haut des murs
    rng = np.random.default_rng(len(os.path.basename(f)))
    n = rng.random((h // 6 + 1, w // 2 + 1)).astype(np.float32)
    n = np.array(Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    coul = np.clip((n - .55) * 2.2, 0, 1) * .35
    teinte = np.array([.9, .85, .76])
    out = out * (1 - crepi[..., None]) + out * teinte * (1 - coul[..., None]) * crepi[..., None]
    A[..., :3] = np.clip(out, 0, 255)
    Image.fromarray(A.astype(np.uint8), 'RGBA').save(f'{dst}/{os.path.basename(f)}', 'WEBP', quality=88, method=6)
print('fait')
