"""15/12 (art-bannieres-12 n°3) : ruisseau de la scierie moins « rectangle bleu ».
Les pixels d'eau (bleus, sombres) du rendu lv_scierie.webp reçoivent un bord fondu et bruité et une teinte bleu-vert plus naturelle ;
la lame de scie (gris-bleu clair) est épargnée. Usage : python3 scierie_eau.py rendu_origine.webp sortie.webp
(rendu d'origine : git show 89e5537:bannieres/jeu/imp/lv_scierie.webp)"""
import sys
import numpy as np
from PIL import Image, ImageFilter
im = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
r, g, b, a = [im[..., i] for i in range(4)]
M = ((b > r + 18) & (b >= g - 4) & (a > 10) & ((r + g + b) / 3 < 140)).astype(np.float32)
Mb = np.array(Image.fromarray((M * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
n = np.random.default_rng(7).random(M.shape).astype(np.float32)
n = np.array(Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
n = (n - n.mean()) / max(n.std(), 1e-3)
k = np.clip((Mb - .35) * 2.6 + n * .35, 0, 1)
na = np.where(M > 0, a * k, a)
rgb = np.where(M[..., None] > 0, np.stack([r * .8 + 10, g * .86 + 8, b * .9], -1), im[..., :3])
rgb = np.where(M[..., None] > 0, rgb * .7 + rgb.mean(2, keepdims=True) * .3, rgb)  # revue : un peu désaturé
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), na]).astype(np.uint8), 'RGBA').save(sys.argv[2], 'WEBP', quality=88, method=6)
