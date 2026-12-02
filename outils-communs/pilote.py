"""Prépare des commandes pour le pilote de l'application Mac (bannieres/outils/app-mac/pilote/LISEZMOI.md).
Écrit /mnt/user-data/outputs/pilote/<nom>.cmd.json, à déposer ensuite dans ~/Documents/claude_blender/pilote/ sur le
Mac (device_commit_files, stagedPath) ; la réponse <nom>.res.json (+ .png) se rapatrie par device_stage_files.
  python3 pilote.py nom --js "return ECRAN" [--capture] [--attendre 2000] [--recharger] [--delai 120000]
  python3 pilote.py nom --fichier script.js --capture
  python3 pilote.py nom --ouvrir "?app=1&graine=7&taille=54"      (navigation, attend 3 s)
  python3 pilote.py --lire /mnt/user-data/uploads/claude_blender/pilote/nom.res.json   (résumé lisible)"""
import argparse, json, os, sys
SORTIE = '/mnt/user-data/outputs/pilote'
ap = argparse.ArgumentParser(); ap.add_argument('nom', nargs='?'); ap.add_argument('--js'); ap.add_argument('--fichier')
ap.add_argument('--capture', action='store_true'); ap.add_argument('--attendre', type=int); ap.add_argument('--recharger', action='store_true')
ap.add_argument('--delai', type=int); ap.add_argument('--ouvrir'); ap.add_argument('--lire')
a = ap.parse_args()
if a.lire:
    r = json.load(open(a.lire)); print(json.dumps(r, ensure_ascii=False, indent=1)[:6000]); sys.exit(0 if r.get('ok') else 1)
if not a.nom: ap.error('nom manquant')
c = {}
if a.ouvrir: c = {'js': 'location.search=' + json.dumps(a.ouvrir) + ';return 1', 'attendre': 3000}
if a.js: c['js'] = a.js
if a.fichier: c['js'] = open(a.fichier, encoding='utf-8').read()
if a.capture: c['capture'] = True
if a.attendre: c['attendre'] = a.attendre
if a.recharger: c['recharger'] = True
if a.delai: c['delai'] = a.delai
os.makedirs(SORTIE, exist_ok=True); f = os.path.join(SORTIE, a.nom + '.cmd.json'); json.dump(c, open(f, 'w'), ensure_ascii=False)
print(f, '→ ~/Documents/claude_blender/pilote/' + a.nom + '.cmd.json')
