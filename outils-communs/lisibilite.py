#!/usr/bin/env python3
"""Lisibilité des créatures (ou de tout sprite) : chaque sprite est posé, à la taille où le joueur le voit, sur de vrais morceaux de
sol du jeu, puis mesuré. Sort le classement des sprites les moins lisibles = ceux à refaire en premier.

usage :
  python3 outils-communs/lisibilite.py SPRITES FONDS sortie/ [--taille 64] [--pire 24]
    SPRITES : dossier d'images à fond transparent (ex. bannieres/outils/sprites_export.py)
    FONDS   : « nom=image[@x,y,l,h] » séparés par des virgules (zone en fractions ; défaut : toute l'image), ex.
              herbe=/tmp/bs3/combat.png@.3,.62,.4,.2,neige=/tmp/bst/combat_neige.png@.3,.62,.4,.2
Mesures (espace Lab, sur l'image réduite à --taille px, silhouette = alpha > 0,5, l'ombre portée ne compte pas) :
  contraste  écart de luminosité L entre la créature et un anneau de sol de 4 px autour d'elle
  dE         écart de couleur moyen (Lab) créature / anneau
  bord       netteté de la silhouette : gradient de L moyen sur le contour, une fois posée sur le sol
  remplit    part du cadre occupée par la silhouette
  score      0-100 : 50 × min(1, dE/25) + 50 × min(1, bord/18) ; on garde le PIRE sol (un sprite doit se lire partout)
Repères : score < 45 = se confond avec le sol quelque part ; 45-65 = lisible en regardant ; > 65 = se lit d'un coup d'œil.
Sortie : lisibilite.json (tout), planche.jpg (les --pire moins lisibles, sur chaque sol, à la taille réelle puis ×2).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from skimage import color
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from video_refs import police  # noqa: E402


def lire_fonds(arg, S):
    parts = arg.split(','); res = []; i = 0
    while i < len(parts):
        p = parts[i]
        if '=' not in p:
            sys.exit(f'lisibilite : fond mal écrit près de « {p} »')
        nom, rest = p.split('=', 1); zone = None
        if '@' in rest:
            rest, x = rest.split('@', 1); zone = [float(x)] + [float(v) for v in parts[i + 1:i + 4]]; i += 3
        im = Image.open(rest).convert('RGB')
        if zone:
            W, H = im.size; x, y, l, h = zone; im = im.crop((int(x * W), int(y * H), int((x + l) * W), int((y + h) * H)))
        res.append((nom, im)); i += 1
    return res


def fond_carre(im, S, k):
    """Morceau carré du sol (plusieurs morceaux différents selon k, pour ne pas tomber toujours sur la même touffe)."""
    W, H = im.size; c = min(W, H); n = max(1, (W - c) // max(1, c // 2) + 1); x = (k % n) * max(1, (W - c) // max(1, n - 1)) if n > 1 else 0
    return im.crop((x, 0, x + c, c)).resize((S, S), Image.LANCZOS)


def mesurer(sp, fond, S):
    a = np.asarray(sp)[..., 3] / 255.; rgb = np.asarray(sp)[..., :3] / 255.; bg = np.asarray(fond) / 255.
    m = a > .5
    if m.sum() < 8:
        return None
    comp = rgb * a[..., None] + bg * (1 - a[..., None])
    Lc = color.rgb2lab(comp); Lb = color.rgb2lab(bg)
    anneau = ndimage.binary_dilation(m, iterations=4) & ~ndimage.binary_dilation(m, iterations=1)
    if anneau.sum() < 8:
        anneau = ~m
    cr, an = Lc[m], Lb[anneau]
    contraste = abs(cr[:, 0].mean() - an[:, 0].mean()); dE = float(np.linalg.norm(cr.mean(0) - an.mean(0)))
    contour = m & ~ndimage.binary_erosion(m)
    gy, gx = np.gradient(Lc[..., 0]); g = np.hypot(gx, gy)
    bord = float(g[ndimage.binary_dilation(contour)].mean())
    score = 50 * min(1, dE / 25) + 50 * min(1, bord / 18)
    return {'contraste': round(float(contraste), 1), 'dE': round(dE, 1), 'bord': round(bord, 1), 'remplit': round(float(m.mean()), 3), 'score': round(score, 1)}, comp


def main(a):
    if not a or a[0] in ('-h', '--help') or len(a) < 3:
        print(__doc__); return 0 if a and a[0] in ('-h', '--help') else 2
    S = int(a[a.index('--taille') + 1]) if '--taille' in a else 64; NP = int(a[a.index('--pire') + 1]) if '--pire' in a else 24
    pos = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] not in ('--taille', '--pire'))]
    dS, F, d = pos[0], lire_fonds(pos[1], S), pos[2]; os.makedirs(d, exist_ok=True)
    fs = sorted(f for f in os.listdir(dS) if f.lower().endswith(('.png', '.webp')))
    res = {}; comps = {}
    for f in fs:
        im = Image.open(os.path.join(dS, f)).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 127 else 0).getbbox()
        if not bb:
            continue
        # même cadrage pour tous : le sprite garde sa place dans son cadre (taille relative entre créatures respectée)
        sp = im.resize((S, S), Image.LANCZOS); par = {}
        for k, (nom, fi) in enumerate(F):
            r = mesurer(sp, fond_carre(fi, S, 0), S)  # même morceau de sol pour tous : comparaison juste
            if r:
                par[nom] = r[0]; comps[(f, nom)] = r[1]
        if par:
            pire = min(par, key=lambda n: par[n]['score'])
            res[f] = {'pire_sol': pire, 'score': par[pire]['score'], 'par_sol': par}
    clas = sorted(res, key=lambda f: res[f]['score'])
    json.dump({'taille': S, 'fonds': [n for n, _ in F], 'classement': [{'sprite': f, **res[f]} for f in clas]}, open(os.path.join(d, 'lisibilite.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"{len(res)} sprites · {len(F)} sols · taille {S} px")
    print('les moins lisibles :')
    for f in clas[:min(15, len(clas))]:
        r = res[f]; p = r['par_sol'][r['pire_sol']]
        print(f"  {r['score']:5.1f}  {f:32s} pire sur {r['pire_sol']:7s} (dE {p['dE']}, bord {p['bord']}, contraste L {p['contraste']})")
    moy = sum(res[f]['score'] for f in res) / max(1, len(res))
    print(f"score moyen {moy:.1f} · < 45 : {sum(res[f]['score'] < 45 for f in res)} · 45-65 : {sum(45 <= res[f]['score'] <= 65 for f in res)} · > 65 : {sum(res[f]['score'] > 65 for f in res)}")
    # planche
    sel = clas[:NP]; Z = 2; cw = S + S * Z + 12; FT = police(12)
    P = Image.new('RGB', (190 + len(F) * cw, 26 + len(sel) * (S * Z + 8)), (22, 22, 24)); D = ImageDraw.Draw(P)
    for j, (nom, _) in enumerate(F):
        D.text((190 + j * cw, 6), nom, fill=(240, 220, 160), font=FT)
    for i, f in enumerate(sel):
        y = 26 + i * (S * Z + 8); r = res[f]
        D.text((6, y + 4), f[:-4][:26], fill=(230, 230, 230), font=FT)
        D.text((6, y + 22), f"score {r['score']}", fill=(230, 120, 100) if r['score'] < 45 else (230, 200, 110) if r['score'] <= 65 else (130, 220, 130), font=FT)
        for j, (nom, _) in enumerate(F):
            c = comps.get((f, nom))
            if c is None:
                continue
            im = Image.fromarray((c * 255).astype(np.uint8)); x = 190 + j * cw
            P.paste(im, (x, y)); P.paste(im.resize((S * Z, S * Z), Image.NEAREST), (x + S + 4, y))
            sc = r['par_sol'][nom]['score']; D.text((x, y + S + 2), f'{sc:.0f}', fill=(230, 120, 100) if sc < 45 else (200, 200, 200), font=FT)
    P.save(os.path.join(d, 'planche.jpg'), quality=88)
    print('planche :', os.path.join(d, 'planche.jpg'))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
