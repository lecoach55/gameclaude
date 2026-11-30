# Couronnes & Lignées

Simulation dynastique médiévale (1200-1350) jouable sur téléphone : une page HTML autonome, sans dépendance réseau.
Artefact publié : slug `c14b9bc8-e782-45aa-b06c-06126bd542d0` (https://claude.ai/artifact/QsQ6KxtVqUT37NrhE9pfqZ).

## Code (`jeu/`)
- `engine.js` : moteur déterministe (graine dans l'état), événements, carte, conseil, maisons voisines, tactiques, régence…
- `sim.js` : bots (hasard, attentif « heur », stratège) et simulateur.
- `app.js` : interface (plateau, cour, lignée, chronique, labo), sons, IA « chronique libre », trousse de test (testkit), sauvegarde en ligne.
- `art.js` : blasons, portraits, icônes en SVG procédural. `ui2.html` : gabarit + CSS. `fonts.css` : polices intégrées.
- Construire : `cd jeu && python3 build.py` → `index.html` (≈ 560 Ko), à publier tel quel.

## Outils (`outils/`)
- `tests/analyze.js N heur` : répétition des actions, événements, **choix dominants** (> 95 %). `JEU=jeu node outils/tests/analyze.js 300 heur`
- `tests/misstype.js N` : réussite des mandements par type.
- `tests/frequences.js N` : fréquence de chaque événement par partie et par âge (les copies simulées par le bot ne comptent pas) : repère les événements trop fréquents ou jamais vus.
- `tests/pass1test.py index.html` : partie complète dans le navigateur + anciennes sauvegardes (`tests/anciennes/engine_v10/13/14.js`).
- `tests/mock.py index.html` : mode « chronique libre » avec une IA simulée.
- `tests/explore.py index.html minutes graine` : testeur au doigt (vrais boutons au hasard) : erreurs, blocages, couverture.
- `mesure/captures.py index.html dossier` : 15 vues fixes (graine 1234, mouvement réduit), puis
  `python3 ../outils-communs/compare.py references dossier planche.png` pour repérer tout changement visuel.
- `mesure/review.py index.html [rm]` : revue écran par écran + temps de rendu.
- `mesure/perf.py index.html sortie.json` : banc de performance (graine 1234, processeur ralenti ×4 comme un téléphone) : rendu de chaque onglet, fiches, tour, img/s pendant un zoom et un glissé. Référence : `mesures/perf_apres.json`.
- `tests/geste.py index.html` : glisser, molette et toucher une terre sur la carte.
- `tests/bulles.py index.html [sortie]` (`V3D=1` pour la 3D) : le conseil `.tipx` s'efface sous les fenêtres et onglets puis revient, la pastille d'alerte reste dans l'écran sans être couverte et ouvre les alertes (téléphone + ordinateur).

## Carte 3D (plan en cours, voir `PLAN_3D.md`)
`jeu/rendu3d.js` (Three.js r160 en vue cavalière sous la couche SVG), `jeu/tex3d.js` (textures Poly Haven).
- 29/11 : couleur des Maisons mêlée au terrain dans le shader (attribut `tint`, `paint()` refait à chaque changement de seigneur, `holdOwner` respecté), frontières SVG fines (`borders3d` dans app.js), arbres en imposteurs Poly Haven repris de `bannieres/jeu/imp` (`outils/ressources/arbres_atlas.py` → `jeu/tex3d/arbres.webp` + `.json`), côte sableuse, mer opaque au large (masque de distance à la côte). `outils/ressources/pack_tex3d.py` régénère `jeu/tex3d.js` depuis `jeu/tex3d/` (jpg, webp, json → `TEX3D_META`). `V3D=1` devant `captures.py`, `explore.py`, `geste.py` pour tester en 3D ; références dans `references/3d/`.
- 30/11 (passe 3, réf. Crusader Kings III) : frontières en liseré lumineux (`borders3d` dans app.js, mis en cache par propriétaires) : blanc autour du royaume, chaque côté d'une frontière à la couleur de son seigneur (trait large découpé par ses terres) ; teinte des terres en bande douce le long des frontières (à-plat léger au cœur, `paint()`) ; rivières : lit élargi, masque rivière dans la texture de la mer (canal g, eau claire et reflet émissif) + fil d'eau SVG lisse ; mer en dégradé de profondeur (hauts-fonds → large) ; terre choisie en liseré blanc (CSS `.b3d .rg.sel`) ; panneau du souverain plus grand sur grand écran (≥ 700×600 : portrait 62 px en niche, âge et traits), téléphone inchangé. Carte 2D : fil clair sur les rivières.

## Mesures (`mesures/`)
Référence 15/11/2026 : bot attentif 74,5 % de victoires sur 1000 parties, hasard 0,3 % ; banc navigateur et explorateur sans erreur.

## Règles
- Équilibre visé : bot attentif 72-80 %, hasard < 2 %. Vérifier avec `sim.js` avant de publier ; ne pas changer la difficulté sans l'accord de Victor.
- Le mode test (🧪 sur l'écran titre) joue une partie à part (graine 1234) et n'écrit jamais dans la sauvegarde `cl_save4`.
- Anciennes sauvegardes : `load()` dans app.js les migre ; toujours tester avec `pass1test.py`.
- Mesures et signalements réels : boutons 🧪 ▶ Banc et ☰ → 🐞. Ils vont dans la base de l'artefact (`data/users/<id>`, documents `mesures_*`, `signalement_*`) une fois la capacité `db` déclarée ; sinon dans le stockage local de l'appareil.
