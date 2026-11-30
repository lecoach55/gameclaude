# Écluse n°3 — jeu de rôle d'enquête (inspiré du système de Disco Elysium)

Créé le 30/11/2026 à la demande de Victor : « fais un jeu à partir des informations récoltées » (dossier de recherche sur
Disco Elysium : systèmes, mécaniques, graphismes). Histoire, personnages et lieux originaux.

Un inspecteur amnésique (Lazare Valette) enquête trois jours sur un contremaître noyé dans le sas d'une écluse, pendant
une grève des dockers à Port-Vérane. Une page HTML hors ligne (aucune dépendance), décors et portraits peints.

## Ce qui est repris de Disco Elysium (mécaniques, pas le contenu)
- **4 attributs × 6 compétences** (Esprit, Âme, Chair, Geste) qui sont des **voix intérieures** dans le fil du dialogue (`jeu/regles.js`).
- **Tests passifs** (compétence + 6 ≥ difficulté, ligne affichée seulement si réussie) et **actifs 2d6** (double 1 rate, double 6 réussit),
  pourcentage affiché avec le détail des bonus (survol), **tests blancs** (réessayables quand la compétence monte) et **rouges** (une seule fois).
- **Indices comme bonus** (`mod` des tests), **Santé = Endurance + 1, Moral = Volonté + 1**, soins (aspirine, cigarettes, flasque), agonie évitable.
- **Grenier** (= Cabinet des pensées) : places limitées, réflexion pendant un temps de jeu avec effet provisoire, effet final.
- **Convictions** (Poing, Poigne, Marché, Mesure) qui débloquent des pensées ; **temps qui avance en parlant**, 3 jours, nuit payante.
- **Orbes** dans le décor (une voix a remarqué quelque chose), **colonne de dialogue à droite** qui défile vers le haut, portraits peints.
- **Fiche** (C), **Grenier** (T), **Carnet** (J), **Repères** (Tab), chiffres 1-9 pour les options, Échap = menu.

## Construire et publier
```
python3 enquete/jeu/build.py              # → enquete/build/ecluse3.html (≈ 2 Mo, polices intégrées)
```
Publier `enquete/build/ecluse3.html` en `index.html` (publish_files). Artefact : voir `ARTEFACT.txt`.
Sauvegarde locale `ecluse3-v1` (+ `ecluse3-v1-son`) : tout nouveau champ doit être complété dans `completer(g)` (jeu.js).

## Contenu
- `jeu/contenu.js` : personnages, indices, lieux (zones en % de l'image), orbes, calques, ~155 nœuds de dialogue.
  Lignes `"qui|texte"`, test passif `"?comp:diff|texte"`, options `{t, go, si, fx, chk:{c, d, rouge, ok, ko, mod}}`.
- Vérification sans navigateur : `node enquete/outils/verif_contenu.js` (cibles, conditions, effets, nœuds jamais atteints).

## Images (3D Blender repeinte, recette de Disco Elysium)
- `outils/decors.py` : 4 scènes construites en 3D (bpy, Blender 5 cloud), caméra isométrique orthographique, textures Poly Haven,
  figurants MakeHuman habillés ; **calques** = personnages qui vont et viennent, rendus seuls (le décor en holdout) ;
  `decors.py zones <scène>` = boîtes des zones cliquables projetées depuis la caméra (à recopier dans `contenu.js`).
- `outils/portraits.py` : bustes MakeHuman (CC0) + cibles + déformations du visage, cheveux/vêtements en coques, lumière clé/contre-jour.
- `outils/peinture.py` : repeinte « huile » (Kuwahara, touches orientées, étalonnage ombres froides/lumières chaudes, brume, toile, vignette).
- `outils/images.py` : tout en une commande vers `jeu/img/` (prérequis dans l'en-tête).

## Tests
- `python3 outils/parcours.py [--singe 6 --pas 500]` : scénario complet jusqu'à la meilleure fin par de vrais clics,
  sauvegarde (rechargement identique), singe à vrais dés (plusieurs graines). Code 1 si erreur.
- `python3 outils/essai.py` : captures titre / création / réveil.
- Mode test sur l'écran titre : banc de fluidité de chaque lieu (trousse commune v7, `mesures_*`), 🐞 dans le menu.
