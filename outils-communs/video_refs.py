#!/usr/bin/env python3
"""Références visuelles tirées d'une VIDÉO de jeu (enregistrement d'écran de Victor, vidéo téléchargée par lui, OBS…).

Idée reprise de Thomas Berton (« J'ai recréé un jeu vidéo entier avec Claude », 25/11/2026) : on filme une partie du jeu
qui inspire, on donne la vidéo à Claude, qui l'analyse. Ici : on en tire les IMAGES CLÉS (changements de plan) et une planche
lisible, plus la palette et la lumière de chaque image, pour viser des chiffres (luminance, saturation, couleurs) au lieu
d'adjectifs. Utile quand YouTube n'est pas accessible depuis la machine (pas de navigateur) : Victor enregistre 1-2 min
(QuickTime > Nouvel enregistrement de l'écran, ou son téléphone) et joint le fichier.

usage :
  python3 outils-communs/video_refs.py video.mp4 [sortie] [--max 24] [--seuil 0.30] [--debut 0] [--fin 0] [--largeur 640]
sortie (défaut /tmp/refs-<nom>) : img_<temps>.jpg, planche.jpg (vignettes + temps + palette), refs.json (par image :
  temps, luminance moyenne, contraste, saturation, 6 couleurs dominantes ; moyenne générale).
Comparer au jeu : `python3 outils-communs/video_refs.py --mesurer capture.png` donne les mêmes chiffres pour une capture.
Les références tirées d'un jeu commercial restent PRIVÉES : jamais dans le dépôt public (dossier /home/claude/refs/<jeu>/).
"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageStat


def police(t=13):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf'):
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()


def mesurer(im):
    """Chiffres de lumière et de couleur d'une image (mêmes pour la vidéo et pour une capture du jeu)."""
    p = im.convert('RGB').resize((160, max(1, round(160 * im.height / im.width))))
    l = p.convert('L'); st = ImageStat.Stat(l)
    hsv = p.convert('HSV'); sat = ImageStat.Stat(hsv).mean[1] / 255
    q = p.quantize(6, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:18]; cnt = sorted(q.getcolors(), reverse=True)
    coul = [{'hex': '#%02x%02x%02x' % tuple(pal[i * 3:i * 3 + 3]), 'part': round(n / (p.width * p.height), 3)} for n, i in cnt]
    h = l.histogram(); tot = sum(h); acc = 0; p5 = p95 = 0
    for i, v in enumerate(h):
        acc += v
        if not p5 and acc >= tot * .05: p5 = i
        if acc >= tot * .95: p95 = i; break
    return {'luminance': round(st.mean[0] / 255, 3), 'contraste': round(st.stddev[0] / 255, 3),
            'noirs_5pc': round(p5 / 255, 3), 'blancs_95pc': round(p95 / 255, 3), 'saturation': round(sat, 3), 'couleurs': coul}


def duree(video):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        sys.exit(f'video_refs : vidéo illisible ({r.stderr.strip()[:200]})')


def extraire(video, d, seuil, debut, fin, largeur, maxi):
    """Images aux changements de plan (filtre scene de ffmpeg) ; si trop peu, complétées à intervalle régulier."""
    tot = duree(video); fin = fin or tot
    base = ['ffmpeg', '-v', 'error', '-ss', str(debut), '-to', str(fin), '-i', video]
    sc = os.path.join(d, 'sc_%04d.jpg')
    r = subprocess.run(base + ['-vf', f"select='gt(scene,{seuil})',showinfo,scale={largeur}:-2", '-vsync', 'vfr', '-q:v', '3', sc],
                       capture_output=True, text=True)
    temps = [debut + float(x.split('pts_time:')[1].split()[0]) for x in r.stderr.splitlines() if 'pts_time:' in x]
    imgs = [(t, os.path.join(d, f'sc_{i+1:04d}.jpg')) for i, t in enumerate(temps) if os.path.exists(os.path.join(d, f'sc_{i+1:04d}.jpg'))]
    if len(imgs) < maxi // 2:  # vidéo sans coupes (une seule scène filmée) : une image à intervalle régulier
        n = maxi - len(imgs); pas = (fin - debut) / (n + 1)
        for k in range(n):
            t = debut + pas * (k + 1); f = os.path.join(d, f'rg_{k:04d}.jpg')
            subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.2f}', '-i', video, '-frames:v', '1', '-vf', f'scale={largeur}:-2', '-q:v', '3', f, '-y'])
            if os.path.exists(f): imgs.append((t, f))
    imgs.sort()
    if len(imgs) > maxi:  # garder des images réparties sur toute la vidéo
        imgs = [imgs[round(i * (len(imgs) - 1) / (maxi - 1))] for i in range(maxi)]
    return imgs, tot


def planche(fiches, chemin, col=4):
    w = 400; h = round(w * fiches[0]['im'].height / fiches[0]['im'].width); bande = 34
    lig = (len(fiches) + col - 1) // col; FT = police(13)
    P = Image.new('RGB', (col * w, lig * (h + bande)), (24, 24, 26)); D = ImageDraw.Draw(P)
    for k, f in enumerate(fiches):
        x, y = (k % col) * w, (k // col) * (h + bande)
        P.paste(f['im'].convert('RGB').resize((w, h)), (x, y))
        m = f['m']; t = f['t']
        D.text((x + 6, y + h + 3), f"{int(t//60)}:{t%60:04.1f}  lum {m['luminance']:.2f}  sat {m['saturation']:.2f}", fill=(230, 230, 230), font=FT)
        cx = x + 6
        for c in m['couleurs']:
            lw = max(4, round(c['part'] * (w - 12)))
            D.rectangle([cx, y + h + 18, cx + lw, y + h + 30], fill=c['hex']); cx += lw
    P.save(chemin, quality=88)


def main(a):
    if not a or a[0] in ('-h', '--help'):
        print(__doc__); return 0
    if a[0] == '--mesurer':
        for f in a[1:]:
            print(f, json.dumps(mesurer(Image.open(f)), ensure_ascii=False))
        return 0
    opt = {'--max': 24, '--seuil': .30, '--debut': 0., '--fin': 0., '--largeur': 640}; pos = []; i = 0
    while i < len(a):
        if a[i] in opt:
            opt[a[i]] = type(opt[a[i]])(a[i + 1]); i += 2
        else:
            pos.append(a[i]); i += 1
    video = pos[0]
    if not os.path.isfile(video):
        sys.exit(f'video_refs : {video} introuvable')
    nom = os.path.splitext(os.path.basename(video))[0]
    sortie = pos[1] if len(pos) > 1 else os.path.join(tempfile.gettempdir(), f'refs-{nom}')
    os.makedirs(sortie, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='vrefs-')
    imgs, tot = extraire(video, tmp, opt['--seuil'], opt['--debut'], opt['--fin'], opt['--largeur'], opt['--max'])
    if not imgs:
        sys.exit('video_refs : aucune image extraite')
    fiches = []
    for t, f in imgs:
        im = Image.open(f); dst = os.path.join(sortie, f'img_{int(t//60):02d}m{t%60:04.1f}s.jpg')
        im.convert('RGB').save(dst, quality=90)
        fiches.append({'t': t, 'im': im, 'm': mesurer(im), 'fichier': os.path.basename(dst)})
    planche(fiches, os.path.join(sortie, 'planche.jpg'))
    moy = {k: round(sum(f['m'][k] for f in fiches) / len(fiches), 3) for k in ('luminance', 'contraste', 'saturation', 'noirs_5pc', 'blancs_95pc')}
    json.dump({'video': os.path.abspath(video), 'duree_s': round(tot, 1), 'moyenne': moy,
               'images': [{'temps_s': round(f['t'], 2), 'fichier': f['fichier'], **f['m']} for f in fiches]},
              open(os.path.join(sortie, 'refs.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"{len(fiches)} image(s) clés sur {tot:.0f} s → {sortie} (planche.jpg, refs.json)")
    print('moyenne : ' + ' · '.join(f'{k} {v}' for k, v in moy.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
