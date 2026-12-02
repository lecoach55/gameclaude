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

## Ajouts v2 (01/12/2026, d'après les vidéos : Overboard, Pentiment, Disco Elysium, Blades in the Dark)
- **Rapport façon Overboard** (`rapport_debut` → `rap_*`, avec Iris depuis son portrait dans le HUD) : sujets un par un, marques
  `f.m_marthe/m_morel/m_castagne/m_accident`, objections d'Iris quand un indice contredit, aveu seulement si le dossier tient
  (`f.m_marthe>=3`, sas vidé, mobile) ; sinon retour à l'enquête. Dossier à l'écran (`majDossier`).
- **Horloge** à 8 quartiers jusqu'au jour 3, 20 h ; à 2, 4 et 6 quartiers le monde bouge (`ev_affiche`, `ev_voiture`, `ev_vigiles`,
  calque `piquet_vigiles`). **Teinte d'heure** sur les extérieurs (`TEINTES`, lampes plus fortes la nuit).
- **Micro-réactivité** : remarques dites une seule fois (drapeaux `!f.mr_*` posés à l'affichage).
- **Pistes** (`PISTES` dans contenu.js) : pistes qui apparaissent et se cochent toutes seules (`G.pistes`).
- **Ambiance** : musique générative par lieu (`musique()`), rêves floutés, vignette qui bat à 1 de santé ou de moral, dés animés,
  écran titre sur le quai sous la pluie, fins illustrées (`IMG_FIN`), Iris commente chaque lieu (`IRIS_LIEU`).
- **Carnet** : tableau en liège où le joueur rattache lui-même les indices à une piste (`G.tags`, le jeu ne juge pas).
- **Cartes de compétences** peintes (`outils/cartes.py` → `c_*.webp`), dans la fiche (clic = carte détaillée) et devant chaque voix.
- **Grenier** : cases façon cabinet des pensées (anneau de maturation, cases verrouillées).
- **Lieux** : quai coupé en deux (écluse / piquet), nouveaux intérieurs **Chez Marthe** et **la Gazette du Port**
  (Simone Arnaud, journaliste : indice `confession`, archives de 1977, accès depuis le bar après `f.sait_gazette`) ; caméra rapprochée, héros et Iris visibles
  (calques `<lieu>_heros/_iris`). Portraits « affiche » (`outils/affiche.py`).

## Ajouts v3 (01/12/2026, d'après des recherches : Golden Idol, Obra Dinn, Pentiment, Noclip sur Rostov)
- **Reconstitution à trous** dans le carnet (`RECONST` dans contenu.js) : mots gagnés par les indices, leurres compris ;
  « deux trous au plus sont faux » ; vérifier coûte 10 min ; réussite → `f.reconst_ok` (+40 XP, Iris la cite au rapport).
- **Règle de trois** sur le tableau en liège (`PISTE_JUSTE`, `regleDeTrois()`, `G.tagsOk`) : confirmation par groupes de trois justes.
- **Voix typographiques** à la Pentiment : Simone en machine à écrire (Special Elite), Lulu à la main (Caveat), Castagne en petites capitales.
- **Eau qui bouge** dans le sas (reflets qui glissent, `VIV.quai.eau`).
- **Ce que pense Iris** à la fin (`bilanIris()`), façon bilan de Kim Kitsuragi : tiré de l'état de la partie.
- Test : `python3 outils/reconst_test.py`.

## Graphisme v4 (01/12/2026, 5 h) — voir `ART.md` (chiffres cibles mesurés sur Disco Elysium)
- **Objets photoréalistes Poly Haven** (CC0, ~48 modèles : lits de fer, armoires, chaises de bistrot, tonneaux, braséro,
  bouteilles, pneus de défense, bouée…) importés par `ph()` dans `outils/decors.py` (liste `outils/modeles.txt`).
- **Peinture par touches** `outils/huile.py` (Hertzmann : grosses touches dans les aplats, fines sur les bords), puis
  `peinture.py --deja-peint` (noirs relevés, saturation réduite, lumière remontée : luminance 0,17 → ~0,27).
  Tout en une commande : `python3 outils/repeindre.py /tmp/rendus [scènes]`.
- **Portraits** : vrais cheveux en mèches (courbes Blender, `meches()`), barbes en poils, col roulé lisse, peints par touches
  (`affiche.py`, mode par défaut ; l'ancien rendu postérisé reste avec `--affiche`).
- **Cartes de compétences** repeintes par touches.
- **Personnages des décors** : manteaux (buste + jupe de manteau tournée, `manteau=(couleur, 'long'|'court')` dans la fiche
  du personnage), chapeaux Poly Haven (`chapeau=`), portraits en clair-obscur (angle de caméra par personnage : `lacet`, `cote`).
- **Rais de lumière** : `brume_volume()` + `rai()` dans decors.py (chambre, bar, syndicat, maison, gazette) ; la brume est masquée
  pendant le rendu des calques.
- **Feux** : `FEU` dans repeindre.py ramène le cœur blanc d'un braséro ou d'un poêle à l'orange des braises (piquet, maison).
  Le braséro du quai est une source large (1 m) : les visages proches ne brûlent plus à blanc.
- **Le décor respire** : étincelles du braséro, vapeur de la soupe (`VIV.feux`, `VIV.vapeurs` dans jeu.js).

## Graphisme v5 (02/12/2026, 3 h)
- **Personnages des décors** (`portraits.py`, `corps_entier`) : vraie masse de cheveux (coque 2,2× plus épaisse, mate, plus sombre : la lampe du haut les blanchissait en crânes chauves), bras rapprochés du corps (−30°), jambes resserrées (6°), souliers plus fins.
  La largeur de la jupe du manteau ne compte plus les mains (`|x| < 1,45`).
- **Quai** : eau sombre à rides (bruit en relief) qui casse les reflets, toit de tôle plus clair (il se lisait comme un trou), bâche du corps en toile sombre.
- **Écran titre** : image peinte dédiée (`outils/titre3d.py`, caméra en perspective sur la rive sud : le policier et Iris sous le réverbère, la maison de l'éclusière dans la brume) → `jeu/img/titre.jpg` ; repli sur le quai si absente.
- **Matin gris sur les quais** : `AMBIANCE=jour` (decors.py `jour()` : réverbères éteints, ciel couvert, soleil voilé) → `quai_jour`, `piquet_jour` (+ calques). Le jeu les montre de 7 h à 17 h 30 (`sufJour()` dans jeu.js), bascule sur place quand l'heure passe ; de jour, plus de halos de réverbères (seul le braséro).
- **Bar la nuit** : `AMBIANCE=nuit` (decors.py `nuit()` : vitrine noire, lampes de salle plus chaudes) → `bar_nuit`, montré après 18 h 30 (`sufJour()` rend `_nuit` pour un intérieur qui en a une).
- **Création du personnage** : chaque archétype a sa vignette (le visage du policier teinté à la couleur de l'attribut dominant).
- **Fiche** : portrait peint du policier en tête.
- **Portraits** : foulard de Marthe en laine brique à plis (il faisait casque), Castagne en blond cendré foncé (le blond clair se confondait avec la peau), chignon d'Odile derrière la tête.
- `decors.py` : `SEUL='*'` rend tous les calques sans refaire le fond.

## Application Mac (02/12/2026)
Écluse n°3 existe aussi en application pour Mac Intel (Electron 33.2.1, recette de Président de Club), sans la limite de 16 Mo de la page en ligne.
- Images HD : `jeu/img_hd/` (décors 2400×1500, portraits 800×1000) remplacent celles de `jeu/img/` dans la version Mac ; une image absente de `img_hd` reste en 1600 px.
  Rendus : `decors.py <scène> /tmp/hd 2400 32` (avec `AMBIANCE=jour|nuit` pour les variantes), `PORTRAIT_HD=1 portraits.py`, `titre3d.py /tmp/hd/titre.png 2400 40` ;
  peinture : `ECHELLE=1.5 IMG_SORTIE=jeu/img_hd QUALITE=86 python3 outils/repeindre.py /tmp/hd <scène>` et `affiche.py` (taille HD détectée).
- Construire : `python3 jeu/build.py --mac` → `build/ecluse3_mac.html` (fixe `window.ECLUSE_MAC`), puis `sh outils/app-mac/fabriquer.sh /home/claude/Ecluse-3-Mac.zip`
  (app « Ecluse 3.app » au nom ASCII, `Installer.command`, LISEZ-MOI, version navigateur HD). Envoyer le zip avec SendUserFile.
- Sauvegardes séparées (app / en ligne) ; Menu → « Transférer la partie » donne un code `ECL3:` à coller dans l'autre version.

## Construire et publier
```
python3 enquete/jeu/build.py              # → enquete/build/ecluse3.html (≈ 2 Mo, polices intégrées)
```
Publier `enquete/build/ecluse3.html` en `index.html` (publish_files). Artefact : voir `ARTEFACT.txt`.
Sauvegarde locale `ecluse3-v1` (+ `ecluse3-v1-son`) : tout nouveau champ doit être complété dans `completer(g)` (jeu.js).

## Contenu
- `jeu/contenu.js` : personnages, indices, lieux (zones en % de l'image), orbes, calques, ~190 nœuds de dialogue.
  Lignes `"qui|texte"`, test passif `"?comp:diff|texte"`, options `{t, go, si, fx, chk:{c, d, rouge, ok, ko, mod}}`.
- Vérification sans navigateur : `node enquete/outils/verif_contenu.js` (cibles, conditions, effets, nœuds jamais atteints).

## Images (3D Blender repeinte, recette de Disco Elysium)
- `outils/decors.py` : 7 scènes (quai, piquet, chambre, bar, syndicat, maison, gazette) construites en 3D (bpy, Blender 5 cloud), caméra isométrique orthographique, textures Poly Haven,
  figurants MakeHuman habillés ; **calques** = personnages qui vont et viennent, rendus seuls (le décor en holdout) ;
  `decors.py zones <scène>` = boîtes des zones cliquables projetées depuis la caméra (à recopier dans `contenu.js`) ; `SEUL=vigiles decors.py piquet …` ne rend qu'un calque.
- `outils/portraits.py` : bustes MakeHuman (CC0) + cibles + déformations du visage, cheveux/vêtements en coques, lumière clé/contre-jour.
- `outils/peinture.py` : repeinte « huile » (Kuwahara, touches orientées, étalonnage ombres froides/lumières chaudes, brume, toile, vignette).
- `outils/images.py` : tout en une commande vers `jeu/img/` (prérequis dans l'en-tête).

## Tests
- `python3 outils/parcours.py [--singe 6 --pas 500]` : scénario complet jusqu'à la meilleure fin par de vrais clics,
  sauvegarde (rechargement identique), singe à vrais dés (plusieurs graines). Code 1 si erreur.
- `python3 outils/essai.py` : captures titre / création / réveil.
- Mode test sur l'écran titre : banc de fluidité de chaque lieu (trousse commune v7, `mesures_*`), 🐞 dans le menu.
