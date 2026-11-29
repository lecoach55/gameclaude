# Une vie parmi 8 milliards

Simulateur de vie (inspiré de « 1 sur 8 milliards ») avec scène 3D façon maison de poupée (Three.js r128, intégré).
Artefact publié : slug `b04fac4d-6c5d-4942-aea6-f931c43137b7` (capacités `db` + `user` pour la trousse de test).

## Fabriquer
- Source : `jeu/index_src.html` (moteur de jeu + module 3D `W3` + trousse de test), moteur 3D dans `jeu/vendor/three.min.js`.
- `python3 jeu/build.py` → `build/index.html` (fichier unique, ~0,8 Mo) à publier (`publish_files` as index.html).

## Outils (`outils/`)
- `sh outils/sim.sh 2000 random|smart|f:Équilibre` : non-régression du moteur de jeu (harness.js). Référence au 15/11 : âge moyen ~65, score ~56.
- `python3 outils/studio.py dossier [scènes]` : captures à graine fixe (rural0, ville1, appart2, maison3, villa4, nuit, hiver, automne, canicule, deluge, froid, arbre, bilan).
- `python3 ../outils-communs/compare.py references dossier planche.png` : comparaison avec `references/`.
- `python3 outils/perf.py mesures/x.json hd|sd` : banc reproductible (img/s relatives en rendu logiciel, appels, triangles).
- `qa.py` (3 vies complètes), `mob.py` (iPhone émulé), `heir.py` (dynastie), `banc_test.py` (mode 🧪 + 🐞).

## Règles
- Ne pas changer l'équilibre du jeu sans le demander à Victor ; vérifier avec `sim.sh`.
- Mode test 🧪 (accueil) : banc SD/HD → document `mesures_*` ; 🐞 → `signalement_*` (collection `data/users/<id>`, lire avec `db_list`). Le mode test ne sauvegarde pas les vies.
- Sur téléphone : qualité SD par défaut.

## Fluidité (v16, d'après le banc 🧪 du MacBook de Victor)
- Mesure réelle (Iris Plus, 15/11/2026) : ~50 img/s en SD comme en HD, mais des à-coups (pire image 40-117 ms).
- `outils/appels.py [sd|hd] scenes` : appels de dessin par groupe (décor, personnages, effets).
- `outils/saccades.py [sd|hd] scene secondes` : images longues et ce qui change au même moment (shaders, textures).
- `outils/profil.py [sd|hd] scene secondes` : profil CPU par fonction.
- Le décor et les personnages fusionnent les matériaux unis en couleurs par sommet (`plainM`, `VCM`) : un matériau dont la couleur change en cours de partie doit être ajouté à `LIVE` (ou avoir une teinte émissive), sinon il serait figé.
- Pluie, neige, feuilles : un seul maillage instancié par nuée (`nuee`, `stepNuee`).
- Pas de `backdrop-filter` au-dessus de la 3D (très coûteux sur puce Intel et téléphone).
- Qualité automatique : si la HD tourne sous ~33 img/s et que le joueur n'a rien choisi, passage en SD une fois.

## v17 (15/11/2026 soir)
- Le 2e banc du MacBook était vide : fenêtre masquée pendant la mesure (le navigateur suspend l'affichage). Trousse de test reprise de `outils-communs/testkit.js` : attend que la page soit visible, recommence une fois, marque ⏸️ `masquee`.
- **Reprise de la vie en cours** : point de reprise à chaque choix de priorité (`checkpoint`, clé locale `vie8m_cur`, effacée à la mort) ; en ligne via `sauvegarde-en-ligne.js` (document `partie` : `{ck, save}`, méta `ckt/nom/age` ou `fin/seed`). Accueil : « ▶ Reprendre » (local) ou « ☁️ Reprendre » (autre appareil, si plus récent). Une vie finie ailleurs efface la reprise locale et ajoute la vie à l'historique. Ne jamais modifier le document `partie` à la main.
- Tests : `outils/reprise.py` (jouer, recharger, reprendre, finir), `outils/nuage_test.py` (deux appareils, base simulée), `outils/fuites.py` (mémoire sur une vie entière).
- Ombres douces sous les personnages et animaux en SD ; shaders des bulles précompilés ; plus d'allocations à chaque image (caméra, bulles, couleur d'humeur).
- Événements nationaux : au moins 12 ans entre deux occurrences du même événement, et « De nouveau. » quand il revient (âge moyen 65,0, score 55,8 sur 3 000 vies : inchangé).
- Messages (toasts) en haut de l'écran pour ne plus cacher les choix.

## v18 (16/11/2026)
- Scène : ombres de contact sous le mobilier (une seule maille fusionnée, texture `soft`, rien sous les objets < 0,15 m²), chapeau des murs foncé (lecture façon Sims), rebond de lumière chaud (`hemiL.groundColor`), lampe intérieure faible le jour, dalles chaudes dans la villa, herbe moins saturée (−15 %), torse arrondi (`TORSO`, LatheGeometry). Boutons de la scène 40 px. Un enfant ne reçoit plus le prénom du joueur, du partenaire ou d'un frère/sœur.
- Coût (A/B entrelacé, rendu logiciel) : −2,5 % d'img/s en SD, +1 à +6 appels, aucun shader nouveau. Si le banc réel du MacBook passe sous ~45 img/s en HD, regarder d'abord la maille d'ombres (`cshad`).
- Outils : `outils/gros_plan.py dossier scenes zoom` (caméra rapprochée via `W3._cam`) ; `VIES=f.json CH=1 sh outils/sim.sh 4000 random > s.txt` puis `python3 outils/rapport_vies.py f.json s.txt` : rapport « vies trop semblables / déséquilibrées » (ressemblance, profils, événements systématiques, écarts par pays/richesse/traits, jauges saturées, choix à fort écart). Rapport du jour : `mesures/rapport_vies_20261116.md`.
- Questions à Victor (équilibre, non modifié) : mariage arrangé (accepter +4,9 pts / refuser −4,8) ; priorité « Viser une promotion » parmi les moins payantes (58,6 contre 62,5 pour « Équilibre »).

## v19 (16/11/2026 après-midi)
- **Grain du bois** sur les meubles (`WOOD`, `DWOOD`, `LWOOD` et les deux bruns des portes/armoires) : texture `grain` (fil vertical, nœuds) multipliée par la couleur par sommet, coordonnées projetées à l'échelle (`woodUV`, ~1,1 m par motif). Tout le bois d'un groupe fusionne en une seule maille `VW` (matériau `VWM`) : +1 appel de dessin par groupe cuit ; une variante de shader de plus (Lambert + texture + couleur par sommet, partagée avec l'herbe), compilée à la construction de la maison. Si le banc 🧪 du MacBook passe sous ~45 img/s en SD : grain en HD seulement (`wd=vc&&WOODS.has(mm)&&HD`), puis la maille d'ombres `cshad`.
- **Herbe variée** : même texture (touffes sombres et zones claires en plus des brins), nuancée par sommet (`grassGeo` : taches plus drues, zones plus sèches et plus chaudes, motif propre à chaque vie). Les deux plans d'herbe sont `dyn` (hors fusion, sinon la couleur par sommet serait perdue).
- **Captures reproductibles** : `studio.py` fige l'horloge (`outils-communs/horloge.js`, `FIGER=0` pour l'ancien comportement). Deux séries sur la même version : 0,0 % de pixels différents sur les 11 scènes 3D. `scenes.py` : `ouvrir(..., figer=True)`, `attente(pg, ms)` (images de 50 ms + pause réelle pour les fondus en `setTimeout`), `__regraine(n)` (le jeu garde une copie de `Math.random`). Ne jamais figer pour mesurer des img/s.
- **Aisance à 0 ou 100 en fin de vie** (25 % des adultes) : ni plafonnement d'affichage ni bogue. La jauge est bornée 0-100 dans `apply()` ; sous 0 le manque passe en dettes (98 % des fins à 0 ont des dettes, 98 en moyenne, affichées par la pastille 💳) ; au-dessus de 30, le rendement de l'épargne (`S.m*.012*dt`, ×1,3 en pays riche) n'est pas amorti près du plafond, alors que les revenus le sont (`1-S.m/120`) : 30 % des vies des pays riches finissent à 100, en y passant ~6 tours et en perdant ~41 points au plafond. Essai non publié (amortir aussi le rendement par `1-S.m/120`) : 13,2 % → 7,4 % de fins à 100, score moyen inchangé à ±0,4. Question posée à Victor.
- Le joueur ne porte plus le prénom de son père ou de sa mère (le parent est renommé ; moteur inchangé : âge moyen 64,7, score 55,8-56,1 sur 2 × 2 000 vies).

## v20 (16/11/2026 soir) — mariage arrangé rééquilibré (décision de Victor)
- Refuser le mariage arrangé (`arrange`) donne une « liberté choisie » : `libre()` (S.f.libre, bonheur et liens durables S.bb/S.lb +14, bornés à ±22), effets du refus {b:10,l:4} / échec {b:2,l:-2}, et l'événement `libre` (20-45 ans, rencontre choisie, 90 %, rel 80). Les vies qui ne refusent pas sont strictement identiques (même graine).
- Écart apparié accepter − refuser : +8,0 → +0,4 pt (5 × 4 000 vies, ~2 350 paires) ; observationnel `CH=1 sim.sh 4000` : +10,2 → −0,4 / +0,6. Âge moyen 64,6 → 64,4, score 55,7 → 56,2 (≈ +0,4 attendu : les ~6 % de vies qui refusent gagnent ~8 pts).
- Outil : `python3 outils/choix_apparies.py 4000 arrange "Accepter le mariage" "Refuser" [graine]` : vies appariées (même graine, un seul choix imposé), écart avec intervalle à 95 %, détail par composante du score. `harness.js` accepte `SEED`, `FORCE="événement=libellé"`, `SCORES=f.json`.
- `reprise.py` fiable : recommence si la vie meurt avant un point de reprise, compare au point de reprise enregistré (pas à l'état en cours de tour), code de sortie 1 en cas d'échec (5/5 réussis).

## v21 (16/11/2026 soir) — Aisance : rendement amorti près du plafond (décision de Victor)
- Le rendement de l'épargne est amorti comme les revenus : `S.m*.012*dt*(t>=3?1.3:1)*(1-S.m/120)` (`period()`). Seul changement d'équilibre, autorisé par Victor.
- 3 000 vies appariées (SEED 1-3 × 1 000, `random`) : fins à Aisance 100 (adultes) 13,6 → 8,2 % (pays riches 32,0 → 20,0, pauvres 7,5 → 4,3) ; fins à 0 10,4 → 10,8 % ; âge 65,0 → 65,0 ; score 56,4 → 56,2 (écart apparié −0,18 ± 0,06) ; 2 583 vies sur 3 000 strictement identiques.
- Tests : qa.py, reprise.py, nuage_test.py OK ; une vie commencée avec la v20 reprend avec la v21 sans erreur (3/3). Studio : relecteur VERT, testeur VERT.

## v22 (18/11/2026) — maquette d'architecte réaliste + mise en page (choix de Victor du 17/11)
- **Matières photo** (Poly Haven, CC0) à la place des textures dessinées : parquet `wood_floor`, carrelage `marble_01`, damier de la villa `floor_tiles_06`, terre battue `brown_mud_dry`, murs de terre `mud_cracked_dry_03`, béton, plâtre et peinture `painted_plaster_wall`, brique `red_brick_03`, asphalte, tôle `corrugated_iron`, tuiles `clay_roof_tiles_02`, herbe rabattue `aerial_grass_rock` (niveaux de gris, teintée par sommet et par saison). `python3 outils/prep_tex.py` → `jeu/tex/*.jpg` (256 px, ramenées à la couleur moyenne des anciennes textures puis adoucies) ; `build.py` les intègre en data: dans `PHOTO` (+134 Kio de JPEG, page 0,85 → 1,05 Mo). `tex()` garde le dessin en repli et le remplace dès que l'image est décodée : aucun appel de dessin ni shader en plus.
- **Étalonnage adouci** : `CustomToneMapping` (chunk `tonemapping_pars_fragment` remplacé au chargement) : saturation −30 %, léger ton chaud, hautes lumières arrondies (saturation moyenne des captures 0,34 → 0,26 sur maison3). Quelques opérations par pixel. Pas de passage en sRGB (toutes les couleurs du jeu sont réglées en linéaire).
- **Ordinateur en deux colonnes** (≥ 1000 px) : scène à gauche, collante, hauteur de l'écran ; récit et choix à droite (`.wrap.duo`, retirée sur l'accueil, le bilan de naissance et quand 🎥 masque la 3D). Résolution plafonnée dans `resize()` : ≈ 0,7 Mpx en HD (`√(700 000/aire)`, au moins 1), 0,4 Mpx en SD (au moins 0,8).
- **Carte d'identité repliable** : toucher le nom ou l'âge replie/déplie (chevron) ; repliée = nom, âge et jauges (88 px au lieu de 138 sur 390×844). Repliée par défaut sur téléphone, dépliée sur ordinateur ; choix mémorisé dans `vie8m_idmini` (jamais dans la reprise `vie8m_cur`).
- Boutons texte (`button.link` : « Changer de priorité », « 🧪 Mode test ») ≥ 44 px. Trousse de test v1 → v7 (repères `/*TESTKIT-DEBUT*/ … /*TESTKIT-FIN*/`, `maj_testkit.py une-vie --appliquer`).
- Banc commun : `outils/banc.json` mesure aussi l'ordinateur (1280×800, dpr 2).

## v23 (29/11/2026, passe « Sims / BitLife »)
- **Ordinateur en deux colonnes** : la grande scène en portrait (≥ 520 px de large, `camUpdate`) garde une demi-largeur de caméra d'au moins 5,9 (maison entière, voiture à l'échelle) et cadre la maison un peu plus bas (la carte d'identité couvre le bas) ; téléphone inchangé.
- **Personnages aux proportions adultes** (version économique, même géométrie) : tête ×0,8 dès 18 ans (×1,11 → ×0,81 de 12 à 18 ans), silhouette ×1,06, hanches inchangées (chaises, lits) : ≈ 6 têtes de haut au lieu de 4,8.
- Briques des murs resserrées (`[3.5,1.6]`), neige blanc bleuté `SNOW` (#e9f1fb) que l'étalonnage chaud ramène au blanc neutre (plus de neige crème).
- 🎥 reste visible quand la 3D est masquée (retour possible), carte fixée opaque ; capture 🐞 non noire (option `rendu` → `W3.render()` juste avant la copie) ; « Changer de priorité » fait défiler jusqu'au haut de la liste (`showTop`, sous la scène collante) ; prénoms par pays dans les régions mêlées (`NAMES_P` : Inde, Pakistan, Bangladesh, Afghanistan, Turquie, Iran, Égypte, Soudan, Yémen ; un seul tirage comme avant).
- Équilibre identique (2 × 2 000 vies, graines 1 et 2 : âge 65,0 / 64,7, score 56,3 / 55,8 avant comme après). Outils : `PORT` respecté par `scenes.py`, `reprise.py`, `nuage_test.py`, `banc_test.py` ; `qa.py`, `mob.py`, `heir.py` lisent la page du dossier courant (plus le chemin du dépôt principal en dur).
- Banc commun (`banc.py --avant HEAD --scenes villa4,hiver --tours 2`, rendu logiciel) : ordinateur −4,4 % / −0,1 % (bruit 16 % / 5 %), téléphone dans le bruit (≈ 87 %) : égal.
