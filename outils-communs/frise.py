#!/usr/bin/env python3
"""Frise : LA MÊME VUE (même caméra, même graine, temps figé) capturée à plusieurs moments de l'histoire d'un jeu, côte à côte.

Idée reprise d'un retour d'expérience (adventuremedia.ai, « I built a game in 24 hours with Claude Code ») : la même caméra
re-rendue du premier cube à la scène finie rend le progrès lisible d'un coup d'œil, et montre vite si une passe n'a rien changé
ou a abîmé quelque chose. Complète gros_plan.py (deux versions) : ici N versions, pour juger une SÉRIE de passes graphiques.

usage :
  python3 outils-communs/frise.py <jeu>/outils/vues.json [sortie] --vues carte,combat [--n 5 | --revs a1b2,HEAD~10,HEAD]
     --n N        N révisions qui ont touché le jeu, réparties de la plus ancienne demandée (--depuis, défaut 14 jours) à
                  aujourd'hui, + la version en cours (non commitée comprise)
     --depuis 3d  · --sans-captures (refaire seulement la planche) · --appareils ordinateur · --largeur 480 (largeur d'une case de la planche)
sortie (défaut /tmp/frise-<jeu>) : <rev>/… (captures de chaque révision), frise.jpg (une ligne par vue, une colonne par
  révision, date et message de commit), frise.json (+ chiffres luminance/saturation de chaque case, video_refs.mesurer).
Une révision trop ancienne qui ne se construit pas ou n'a pas la vue : case « échec », la frise continue.
Les révisions sont capturées avec les réglages de vues ACTUELS (passés à l'ancienne page) : une vue qui appelle une fonction
qui n'existait pas encore échoue proprement.
"""
import asyncio, json, os, shutil, subprocess, sys, tempfile, time
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.dirname(ICI)
sys.path.insert(0, ICI)
import banc as B  # noqa: E402
import captures as C  # noqa: E402
import verrou as V  # noqa: E402
from appareils import resoudre as resoudre_appareils  # noqa: E402
from video_refs import mesurer  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402
from video_refs import police  # noqa: E402


def git(*a):
    return subprocess.run(['git', '-C', RAC, *a], capture_output=True, text=True).stdout.strip()


def choisir(jeu, n, depuis):
    lignes = git('log', f'--since={depuis}', '--format=%h|%ad|%s', '--date=format:%d/%m %Hh%M', '--', f'{jeu}/').splitlines()
    lignes = lignes[::-1]  # de la plus ancienne à la plus récente
    if not lignes:
        return []
    if len(lignes) > n:
        lignes = [lignes[round(i * (len(lignes) - 1) / (n - 1))] for i in range(n)] if n > 1 else [lignes[-1]]
    return [dict(zip(('rev', 'date', 'msg'), l.split('|', 2))) for l in lignes]


def une_rev(cfg, rev, vues, appareils, d, fige_mode):
    tmp = None; srv = None
    try:
        if rev:
            tmp = B.extraire(rev, cfg); B.construire(cfg, tmp); dd, p = B.lieu(cfg, tmp)
        else:
            dd, p = B.lieu(cfg, RAC); B.assurer_page(cfg, dd, p, 'en cours')
        B.verifier_page(dd, p, rev or 'en cours')
        base, srv = B.servir(dd)
        return asyncio.run(C.une_serie(cfg, base, p, appareils, vues, d, 'jpg', 1, 88, fige_mode, (rev or 'actuel')[:7] + ' '))
    except (Exception, SystemExit) as e:
        print(f'  {rev or "en cours"} : échec ({str(e)[:160]})', flush=True)
        return {'echec': str(e)[:300], 'vues': {}}
    finally:
        if srv: srv.shutdown(); srv.server_close()
        if tmp: shutil.rmtree(tmp, ignore_errors=True)


def main(a):
    if not a or a[0] in ('-h', '--help'):
        print(__doc__); return 0
    o = {'--vues': '', '--n': '5', '--revs': '', '--depuis': '14 days ago', '--appareils': '', '--largeur': '480', '--sans-captures': None}; pos = []; i = 0
    while i < len(a):
        if a[i] == '--sans-captures': o[a[i]] = True; i += 1
        elif a[i] in o: o[a[i]] = a[i + 1]; i += 2
        else: pos.append(a[i]); i += 1
    reg = os.path.abspath(pos[0]); cfg = json.load(open(reg, encoding='utf-8'))
    jeu = cfg.get('jeu') or os.path.basename(os.path.dirname(os.path.dirname(reg)))
    sortie = os.path.abspath(pos[1] if len(pos) > 1 else os.path.join(tempfile.gettempdir(), f'frise-{jeu}'))
    if B.hors_depot(cfg):
        sys.exit('frise : page construite hors du dépôt (chemin absolu) : non géré, utiliser captures.py --avant <rev> vue par vue')
    vues = cfg.get('vues') or []
    if o['--vues']:
        vues = [v for v in vues if v['nom'] in o['--vues'].split(',')]
    if not vues:
        sys.exit('frise : aucune vue choisie (--vues a,b)')
    app = resoudre_appareils(cfg.get('appareils'), o['--appareils'] or None, C.APPAREILS_DEFAUT)
    app = dict(list(app.items())[:1])  # une frise = un appareil (sinon trop large pour être lue)
    if o['--revs']:
        revs = [{'rev': r, 'date': git('log', '-1', '--format=%ad', '--date=format:%d/%m %Hh%M', r), 'msg': git('log', '-1', '--format=%s', r)} for r in o['--revs'].split(',')]
    else:
        n = max(1, int(o['--n']))
        d = o['--depuis'];
        if d[:-1].isdigit() and d[-1] in 'dh': d = d[:-1] + (' days ago' if d[-1] == 'd' else ' hours ago')
        revs = choisir(jeu, n, d)
    revs.append({'rev': '', 'date': time.strftime('%d/%m %Hh%M'), 'msg': 'version en cours'})
    os.makedirs(sortie, exist_ok=True)
    if o['--sans-captures']:  # planche refaite à partir des captures déjà dans la sortie (révisions = sous-dossiers)
        revs = [r for r in revs if os.path.isdir(os.path.join(sortie, r['rev'] or 'actuel'))]
        for r in revs:
            r['dossier'] = os.path.join(sortie, r['rev'] or 'actuel'); r['serie'] = {}
    jeton = None if o['--sans-captures'] else V.prendre('robot', f'frise {jeu}', True, 1800)[0]
    try:
        for r in ([] if o['--sans-captures'] else revs):
            print(f"→ {r['rev'] or 'en cours'} ({r['date']}) {r['msg'][:60]}", flush=True)
            d = os.path.join(sortie, r['rev'] or 'actuel'); shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
            r['serie'] = une_rev(cfg, r['rev'], vues, app, d, cfg.get('mode', 'fige')); r['dossier'] = d
    finally:
        if jeton: jeton.close()
    # planche : lignes = vues, colonnes = révisions
    FT = police(13); W = int(o['--largeur']); an = list(app)[0]; plusieurs = False
    def fichier(r, v):
        f = os.path.join(r['dossier'], C.nom_fichier(v, an, plusieurs, 'jpg'))
        return f if os.path.exists(f) else None
    exemple = next((fichier(r, v) for r in revs for v in vues if fichier(r, v)), None)
    if not exemple:
        sys.exit('frise : aucune capture réussie')
    e = Image.open(exemple); H = round(W * e.height / e.width); tete = 46; pied = 18
    P = Image.new('RGB', (len(revs) * W, tete + len(vues) * (H + pied)), (22, 22, 24)); D = ImageDraw.Draw(P)
    out = {'jeu': jeu, 'appareil': an, 'revisions': []}
    for c, r in enumerate(revs):
        D.text((c * W + 6, 4), f"{r['rev'] or 'actuel'}  {r['date']}", fill=(240, 220, 160), font=FT)
        D.text((c * W + 6, 20), r['msg'][:W // 7], fill=(200, 200, 200), font=FT)
        cases = {}
        for l, v in enumerate(vues):
            y = tete + l * (H + pied); f = fichier(r, v)
            if f:
                im = Image.open(f); P.paste(im.convert('RGB').resize((W, H)), (c * W, y)); m = mesurer(im)
                cases[v['nom']] = {k: m[k] for k in ('luminance', 'contraste', 'saturation')}
                D.text((c * W + 6, y + H + 3), f"{v['nom']}  lum {m['luminance']:.2f} sat {m['saturation']:.2f}", fill=(210, 210, 210), font=FT)
            else:
                D.text((c * W + W // 3, y + H // 2), 'échec', fill=(230, 90, 90), font=FT)
        out['revisions'].append({'rev': r['rev'] or 'actuel', 'date': r['date'], 'msg': r['msg'], 'echec': r['serie'].get('echec'), 'vues': cases})
    P.save(os.path.join(sortie, 'frise.jpg'), quality=86)
    json.dump(out, open(os.path.join(sortie, 'frise.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"frise : {os.path.join(sortie, 'frise.jpg')} ({len(revs)} révisions × {len(vues)} vue(s))")
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
