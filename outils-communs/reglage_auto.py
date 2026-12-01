#!/usr/bin/env python3
"""Directeur artistique automatique : essaie plusieurs valeurs d'un réglage visuel, capture la MÊME vue pour chacune (temps figé),
mesure chaque image et la compare aux chiffres d'une référence (jeu modèle), puis désigne la meilleure valeur.

Le réglage est une constante du code source : on donne le fichier et un motif où {v} marque la valeur. Le fichier est remis à
l'identique à la fin, même en cas d'erreur ; la meilleure valeur n'est JAMAIS écrite d'office (--appliquer pour le faire).

usage :
  python3 outils-communs/reglage_auto.py <jeu>/outils/vues.json --vue combat \\
      --reglage "bannieres/jeu/rendu3d.js|R0.toneMappingExposure=lave?1:{v};|1.1,1.2,1.3,1.4" \\
      [--reglage "fichier|motif2 {v}|a,b"]   (2e réglage : toutes les combinaisons, 16 au plus)
      --cible /home/claude/refs/<jeu>/dossier_ou_images   (ou --cible-chiffres "luminance=.31,contraste=.1,saturation=.35")
      [--zone 0,.1,1,.82] [--poids luminance=2,saturation=1] [--construire] [--sortie /tmp/reglage] [--appliquer]
Chiffres comparés (video_refs.mesurer) : luminance, contraste, saturation, noirs_5pc, blancs_95pc. Écart = somme des |mesure − cible|
divisés par une échelle (luminance 0,05 · contraste 0,02 · saturation 0,05 · noirs 0,03 · blancs 0,05) × poids. Plus bas = plus proche.
Sortie : une image par essai, reglage.json, planche.jpg (essais côte à côte, chiffres, écart, meilleur encadré). Durée ≈ une capture
par essai (Bannières : ≈ 15 s). Une cible est un repère, pas un ordre : regarder la planche avant d'appliquer.
"""
import itertools, json, os, re, shutil, subprocess, sys, tempfile, time
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.dirname(ICI)
sys.path.insert(0, ICI)
from video_refs import mesurer, police  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

CLES = ('luminance', 'contraste', 'saturation', 'noirs_5pc', 'blancs_95pc')
ECHELLE = {'luminance': .05, 'contraste': .02, 'saturation': .05, 'noirs_5pc': .03, 'blancs_95pc': .05}
EXT = ('.png', '.jpg', '.jpeg', '.webp')


def chiffres_image(f, zone):
    im = Image.open(f).convert('RGB')
    if zone:
        x, y, l, h = zone; W, H = im.size; im = im.crop((int(x * W), int(y * H), int((x + l) * W), int((y + h) * H)))
    m = mesurer(im); return {k: m[k] for k in CLES}


def cible_depuis(arg, zone):
    fs = []
    for a in arg.split(','):
        if os.path.isdir(a):
            fs += [os.path.join(a, f) for f in sorted(os.listdir(a)) if f.lower().endswith(EXT)]
        elif os.path.isfile(a):
            fs.append(a)
    if not fs:
        sys.exit(f'reglage_auto : aucune image de référence dans {arg}')
    ms = [chiffres_image(f, zone) for f in fs]
    return {k: round(sum(m[k] for m in ms) / len(ms), 3) for k in CLES}


def ecart(m, c, poids):
    return round(sum(poids.get(k, 1) * abs(m[k] - c[k]) / ECHELLE[k] for k in c if k in m), 2)


def preparer(reg):
    fichier, motif, vals = reg.split('|', 2)
    fichier = fichier if os.path.isabs(fichier) else os.path.join(RAC, fichier)
    if '{v}' not in motif:
        sys.exit('reglage_auto : le motif doit contenir {v}')
    a, b = motif.split('{v}', 1)
    rx = re.compile(re.escape(a) + r'(-?[0-9.]+)' + re.escape(b))
    txt = open(fichier, encoding='utf-8').read(); tr = rx.findall(txt)
    if len(tr) != 1:
        sys.exit(f'reglage_auto : le motif doit apparaître exactement une fois dans {fichier} (trouvé {len(tr)})')
    return {'fichier': fichier, 'rx': rx, 'a': a, 'b': b, 'actuel': tr[0], 'valeurs': [v.strip() for v in vals.split(',') if v.strip()]}


def ecrire_tous(R, vals, textes):
    """Applique chaque réglage à partir du texte d'origine (plusieurs réglages dans un même fichier se cumulent)."""
    nouv = dict(textes)
    for r, v in zip(R, vals):
        nouv[r['fichier']] = r['rx'].sub(lambda m, r=r, v=v: r['a'] + v + r['b'], nouv[r['fichier']], count=1)
    for f, t in nouv.items():
        open(f, 'w', encoding='utf-8').write(t)


def main(a):
    if not a or a[0] in ('-h', '--help'):
        print(__doc__); return 0
    regs, opt, pos, i = [], {'--vue': None, '--cible': None, '--cible-chiffres': None, '--zone': None, '--poids': '', '--sortie': None}, [], 0
    drap = set()
    while i < len(a):
        if a[i] == '--reglage': regs.append(a[i + 1]); i += 2
        elif a[i] in ('--construire', '--appliquer'): drap.add(a[i]); i += 1
        elif a[i] in opt: opt[a[i]] = a[i + 1]; i += 2
        else: pos.append(a[i]); i += 1
    if not pos or not regs or not opt['--vue'] or not (opt['--cible'] or opt['--cible-chiffres']):
        print(__doc__); return 2
    vues = os.path.abspath(pos[0]); zone = [float(x) for x in opt['--zone'].split(',')] if opt['--zone'] else None
    poids = {k: float(v) for k, v in (p.split('=') for p in opt['--poids'].split(',') if p)}
    cible = cible_depuis(opt['--cible'], zone) if opt['--cible'] else {k: float(v) for k, v in (p.split('=') for p in opt['--cible-chiffres'].split(','))}
    R = [preparer(r) for r in regs]
    combis = list(itertools.product(*[r['valeurs'] for r in R]))
    if len(combis) > 16:
        sys.exit(f'reglage_auto : {len(combis)} combinaisons, 16 au plus')
    sortie = opt['--sortie'] or os.path.join(tempfile.gettempdir(), 'reglage-auto')
    os.makedirs(sortie, exist_ok=True)
    textes = {r['fichier']: open(r['fichier'], encoding='utf-8').read() for r in R}
    print(f"cible : " + ' · '.join(f'{k} {v}' for k, v in cible.items()))
    print('actuel : ' + ', '.join(f"{os.path.basename(r['fichier'])} {r['actuel']}" for r in R) + f' · {len(combis)} essai(s)', flush=True)
    res = []
    try:
        for c in [tuple(r['actuel'] for r in R)] + [c for c in combis if c != tuple(r['actuel'] for r in R)]:
            ecrire_tous(R, c, textes)
            nom = '_'.join(c); d = os.path.join(sortie, 'essai_' + nom)
            t0 = time.time()
            cmd = [sys.executable, os.path.join(ICI, 'captures.py'), vues, d, '--vues', opt['--vue']] + (['--construire'] if '--construire' in drap else [])
            p = subprocess.run(cmd, capture_output=True, text=True)
            ims = [f for f in os.listdir(d) if f.lower().endswith(EXT) and not f.startswith('planche')] if os.path.isdir(d) else []
            if p.returncode or not ims:
                print(f'  {nom} : capture en échec ({(p.stdout + p.stderr)[-300:]})'); continue
            f = os.path.join(d, sorted(ims)[0]); m = chiffres_image(f, zone); e = ecart(m, cible, poids)
            actuel = c == tuple(r['actuel'] for r in R)
            res.append({'valeurs': list(c), 'actuel': actuel, 'image': f, 'chiffres': m, 'ecart': e})
            print(f"  {' · '.join(c):>14s}{' (actuel)' if actuel else ''}  écart {e:6.2f}  " + ' '.join(f'{k[:4]} {m[k]}' for k in CLES) + f'  ({time.time()-t0:.0f} s)', flush=True)
    finally:
        for fch, t in textes.items():
            open(fch, 'w', encoding='utf-8').write(t)
        if '--construire' in drap:  # reconstruire la version d'origine
            subprocess.run([sys.executable, os.path.join(ICI, 'captures.py'), vues, os.path.join(sortie, 'origine'), '--vues', opt['--vue'], '--construire'], capture_output=True)
    if not res:
        print('aucun essai réussi'); return 1
    best = min(res, key=lambda r: r['ecart'])
    json.dump({'cible': cible, 'poids': poids, 'zone': zone, 'reglages': [{'fichier': r['fichier'], 'motif': r['a'] + '{v}' + r['b'], 'actuel': r['actuel']} for r in R],
               'essais': res, 'meilleur': best['valeurs']}, open(os.path.join(sortie, 'reglage.json'), 'w'), ensure_ascii=False, indent=1)
    # planche
    W = 420; FT = police(13); FT2 = police(15)
    im0 = Image.open(res[0]['image']); H = round(W * im0.height / im0.width); col = min(4, len(res)); lig = (len(res) + col - 1) // col
    P = Image.new('RGB', (col * (W + 8) + 8, 40 + lig * (H + 58)), (22, 22, 24)); D = ImageDraw.Draw(P)
    D.text((8, 10), 'cible : ' + ' · '.join(f'{k} {v}' for k, v in cible.items()), fill=(240, 220, 160), font=FT2)
    for k, r in enumerate(res):
        x = 8 + (k % col) * (W + 8); y = 40 + (k // col) * (H + 58)
        P.paste(Image.open(r['image']).convert('RGB').resize((W, H)), (x, y))
        if r is best:
            D.rectangle([x - 3, y - 3, x + W + 2, y + H + 2], outline=(90, 220, 90), width=3)
        D.text((x, y + H + 4), f"{' · '.join(r['valeurs'])}{'  (actuel)' if r['actuel'] else ''}{'  ← le plus proche' if r is best else ''}   écart {r['ecart']}", fill=(235, 235, 235), font=FT)
        D.text((x, y + H + 24), ' '.join(f"{k[:4]} {r['chiffres'][k]}" for k in CLES), fill=(180, 180, 180), font=FT)
    P.save(os.path.join(sortie, 'planche.jpg'), quality=86)
    print(f"le plus proche : {' · '.join(best['valeurs'])} (écart {best['ecart']}) · planche {os.path.join(sortie, 'planche.jpg')}")
    if '--appliquer' in drap:
        ecrire_tous(R, best['valeurs'], textes)
        print('valeur appliquée dans le code source (à vérifier : captures --avant, gros_plan, Studio)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
