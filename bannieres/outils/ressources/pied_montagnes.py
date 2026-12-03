"""Pied des montagnes de la carte fondu (03/12) : le bas de chaque imposteur (≈ 16-28 % de la hauteur au-dessus du pied py)
devient progressivement transparent avec un bord irrégulier, pour que la montagne sorte du sol au lieu d'y être coupée à plat.
À n'appliquer qu'UNE fois après un nouveau rendu des montagnes. Usage : python3 pied_montagnes.py jeu/imp mont_?_h mont_?_n_h …"""
import sys, glob, json, os, numpy as np
from PIL import Image
D = sys.argv[1]; m = json.load(open(f'{D}/imp.json')); rng = np.random.default_rng(9)
for motif in sys.argv[2:]:
    for f in sorted(glob.glob(f'{D}/{motif}.webp')):
        k = os.path.basename(f)[:-5]; a = np.asarray(Image.open(f).convert('RGBA'), dtype=np.float32); H, W = a.shape[:2]; py = m[k]['py']
        n = np.interp(np.arange(W), np.linspace(0, W, 13), rng.random(13)); n2 = np.interp(np.arange(W), np.linspace(0, W, 37), rng.random(37))
        top = py - H * (.16 + .08 * n + .04 * n2); y = np.arange(H)[:, None]
        k2 = np.clip((py - 2 - y) / (py - 2 - top[None, :]), 0, 1); a[..., 3] *= np.clip(k2 * 1.6, 0, 1) ** 1.2
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f, 'WEBP', quality=84, method=6); print(k)
