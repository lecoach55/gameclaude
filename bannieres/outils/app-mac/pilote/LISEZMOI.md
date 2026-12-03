# Pilote de l'application Mac (pour Claude)

L'application (app/main.js) relit chaque seconde `~/Documents/claude_blender/pilote/` sur le Mac de Victor.

- Commande : déposer `<nom>.cmd.json` (device_commit_files depuis /mnt/user-data/outputs/…) :
  `{"js": "code de page (async, return …)", "capture": true, "attendre": 2000, "recharger": true, "delai": 120000}`.
  Réponse : `<nom>.res.json` (+ `<nom>.png`), à rapatrier par device_stage_files. Les commandes s'exécutent dans
  l'ordre des noms ; une commande qui change `location` doit être seule (la suivante attend le chargement par son
  propre code : voir banc_combat.js qui attend la carte).
- Journal de la console de la page (erreurs comprises) : `pilote/console.log`.
- Mise à jour sans réinstaller : `sh ../maj.sh` (ou `sh ../maj.sh modeles`) prépare
  /mnt/user-data/outputs/bannieres-app/index_HHMMSS.html (+ modeles_HHMMSS.js) ; les déposer sous les noms
  index.html / modeles.js dans `~/Documents/claude_blender/bannieres-app/` : l'application recharge d'elle-même
  3 s après la fin de la copie. **Nom unique obligatoire** : device_commit_files renvoie sa copie déjà envoyée
  quand le même stagedPath resservit (le Mac garderait l'ancienne page). Vérifier la taille avec device_list_dir.
  Même règle pour les commandes du pilote : un nouveau nom de fichier à chaque fois.
  Sans modeles.js dans ce dossier, celui livré avec l'application y est copié.
- Banc d'entrée en combat sur le vrai GPU : `banc_combat.js` (champ "js"), après une commande
  `{"js": "location.search='?app=1&graine=7&taille=54';return 1", "attendre": 3000}`. Ajouter `&viv=0` pour le repli.
- Essai sans Mac : Electron Linux sous xvfb (`npm i electron@33.2.1` dans /tmp/elx, `HOME=/tmp/fh xvfb-run -a
  node_modules/electron/dist/electron --no-sandbox <dossier app>`), dossier partagé simulé dans /tmp/fh/Documents.

## Trouver ce qui ralentit (03/12)
- Robot dans l'application (`window._rob`, voir l'historique du 03/12 : joue au hasard pendant N minutes et compte les img/s par écran) ;
  attribution des images lentes avec `PerformanceObserver({type:'long-animation-frame'})` : si `scripts` est presque vide alors que
  l'image dure 60-150 ms, c'est le dessin (carte graphique), pas le JavaScript.
- Expérience décisive : remplacer temporairement `dessinerPile` / `dessinerCombat` par des fonctions vides et mesurer les img/s
  (normal → sans piles → fond seul → rien) : chaque écart dit ce que coûte la couche retirée.
