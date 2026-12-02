# Bannières & Sortilèges

Jeu de stratégie au tour par tour façon *Heroes of Might and Magic* : carte d'aventure, héros, villes à bâtir, créatures sur 7 niveaux, combats tactiques sur grille hexagonale, sorts, IA rivales. **Chaque partie se joue sur une carte générée au hasard** (taille, eau, monstres, 2 à 4 royaumes, graine rejouable).
Artefact publié : slug `c14c3c85-7570-4c24-845c-42239cee0f6a` (capacités db + user). Une seule page, sans dépendance, jouable hors ligne : `build/bannieres.html`.
Graphismes dessinés par le code (inspirés des captures fournies par Victor, sans les reproduire), plus des ressources reprises de Valdragon :
portraits des héros rendus en 3D (personnages Mixamo), bruitages Kenney (CC0), textures Poly Haven (CC0) pour le bois de l'interface et la pierre des murs.

## Code (`jeu/`)
`data.js` (4 factions — Bastion, Sylve, Nécropole, Horde — × 7 créatures, chacune avec sa version améliorée, + neutres, bâtiments, sorts, compétences, artefacts) · `carte.js` (générateur : zones Voronoï déformées, terrains, lacs, murs de relief, passages gardés, routes A*, mines/trésors/lieux, connexité) · `regles.js` (aventure, économie, héros, sauvegarde) · `combat.js` (combat hexagonal 15×11 + IA de combat) · `ia.js` (IA des royaumes, prédiction des combats par simulation) — ces 5 fichiers tournent sous Node.
`sprites.js` (créatures, héros, portraits, icônes) · `decor.js` (sol peint au pixel, forêts, montagnes, villes, mines, panoramas, champs de bataille) · `rendu.js` (carte 2D, brouillard, mini-carte, commandes tactiles) · `rendu3d.js` (carte, combats et villes en 3D) · `combat_ui.js` (combat ; tourné en portrait sur téléphone) · `ville_ui.js` · `ui.js` · `sons.js` · `nuage.js` (sauvegarde en ligne `partie`, gzip) · `testkit.js`.
Construire : `python3 jeu/build.py` → `build/bannieres.html`, à publier en `index.html` (publish_files). Graine fixe : `index.html?graine=7&taille=54`.
Sauvegarde locale `bannieres-v1` (ne pas changer la clé) + document en ligne `partie` (ne jamais le modifier).

## Outils (`outils/`)
- `sim_factions.js nbGraines [jours]` : équilibre des factions (chaque paire dans les deux sens). Repère 16/11/2026 (4 factions, 72 parties, 18 nulles) : Bastion 31 %, Sylve 36 %, Nécropole 53 %, Horde 31 % (équilibre parfait ≈ 37 %). `duel_factions.js` : duels d'armées à croissance égale.
- `sim_partie.js N taille joueurs jours` : parties complètes entre IA (repère 15/11/2026, petite carte 2 royaumes : victoire en 26–70 jours).
- `parcours.py jours [l h] [captures]` : le joueur humain est joué par le robot à travers la vraie interface (fenêtres, villes, combats), puis sauvegarde → aller-retour identique → rechargement « Continuer ».
- `scen.py` : siège d'une ville humaine par l'IA (combat interactif en défense), victoire.
- `fumee.py`, `capt.py dossier [l h]` (vues fixes, références dans `references/`, à comparer avec `outils-communs/compare.py`), `perf.py` (référence `mesures/perf_base.json`), `hors_ligne.py`.

## Studio 3D (`outils/studio/`)
Réutilise le dossier préparé de Valdragon (`sh valdragon/outils/preparer.sh /home/claude/t3d`) :
- `portraits.py dossier` : portraits des héros (une variante par nom, genre respecté), puis conversion en `jeu/portraits3d.js` (voir l'historique git du 16/11/2026).
- `studio.py dossier [ids]` + `pack.py` + `planche.py` : créatures pré-rendues en 3D (repos, attaque, blessure, mort). Écartés le 16/11 au matin, **repris le soir même** pour le passage au réalisme (humanoïdes et dragons seulement, voir plus haut). Les quadrupèdes construits par le code font toujours « jouets ».

## Graphismes 3D (16/11/2026) — `jeu/rendu3d.js` + `jeu/lib/three.js`
Three.js r160 (global `THREE`, avec RoomEnvironment) intégré à la page. Menu ☰ → « 🧊 Carte en 3D » (oui par défaut, mémorisé dans `bs-3d`) ; repli automatique sur l'ancien rendu 2D si WebGL manque.
- **Carte** : relief (sol peint `V.sol` posé sur un maillage), eau, montagnes enneigées, forêts et rochers instanciés par blocs de 9×9 cases (élagage), villes/mines/lieux construits en 3D par faction, créatures et héros en panneaux penchés (les dessins existants), brouillard injecté dans les shaders (`brume`). Le canevas 2D `#carte` reste au-dessus, transparent : il reçoit toujours les commandes ; `caseSous`, `centrer`, `zoomer`, glisser et mini-carte passent par `R3` quand `en3D()`.
- **Combat** : décor rendu **une seule fois** par combat (sol, lisière, montagnes, ville assiégée, obstacles détourés pour cacher les créatures derrière eux) ; `centreHex` = vraie projection de la caméra (`R3.camCombat`, orthographique en portrait). Les créatures restent dessinées.
- **Ville** : panorama 3D (`R3.panoVille`) rendu à chaque construction, mêmes zones cliquables, créatures devant leurs habitations.
- Qualité : 2 = ombres, 1 = sans ombres, 0 = image allégée ; baisse automatique si la médiane dépasse 27 ms par image (mémorisée dans `bs-q3d`). Paramètres de test : `?v3d=0` (2D), `?q3d=2` (qualité imposée).
- Passe de fluidité (17/11/2026) : en qualité 0 (« Économie ») le sol de la carte n'échantillonne qu'une texture par couche et sans relief (macro `BS_LEGER`), les matières triplanaires 2 projections au lieu de 3 : −26 % par image sur la carte (rendu logiciel, `outils/prof3d.py`), −23 % dézoomée. Qualités 1 et 2 inchangées au pixel près. Menu ☰ → « 🎚 Qualité 3D » : Auto → Haute → Normale → Économie (choix mémorisé dans `bs-q3d` + `bs-q3d-choix`, la baisse automatique ne s'applique plus ; « Auto » la rétablit). Le banc 🧪 dessine en continu et mesure aussi la carte aux deux autres qualités (`carte_haute`, `carte_normale`, `carte_eco`).
- Outils : `outils/prof3d.py` (coût de chaque partie de la scène, ombres, ciel), `outils/chargement.py` (temps de chargement CPU ×4, téléphone + ordinateur) ; `capt.py` à horloge figée (deux séries = 0,0 % d'écart, références refaites le 17/11).
- Mesures en rendu logiciel (`mesures/perf_3d_logiciel.json` vs `perf_2d_logiciel.json`) : la carte 3D y tombe à ~1 img/s, ce qui ne dit rien d'un vrai GPU ; juger avec le banc 🧪 sur les appareils de Victor. Les tests (`parcours`, `monkey`) sont donc plus lents en 3D ; `monkey.py` accepte `V3D=0` et `Q3D=0`.
- Avant/après : `mesures/avant_apres_3d.png`.

## Réalisme (16/11/2026, 2e passe) — ressources Poly Haven (CC0) et Mixamo
- `outils/ressources/ph_dl.py` télécharge textures et modèles Poly Haven (bruts dans `/home/claude/ph`, hors dépôt) ; `tex3d.py` en tire `jeu/tex3d/*.jpg` (512 px, teintes réglées : sols, roches, neige, murs, ardoises, tuiles, chaume, bois).
- `outils/studio3d/imposteur.py` (+ `imposteur.html`, liste `imposteurs.json`) rend les arbres et rochers Poly Haven (sapin, olivier, arbustes, arbres du désert, buisson, rochers moussus) en images détourées sous deux angles : `h` (carte/combat, 52°) et `b` (ville, 8°) → `jeu/imp/*.webp` + `imp.json` (pied, échelle).
- Carte : sol mélangé par case dans le shader (`matSol` : texture tableau, bords irréguliers, routes et rivières d'après un masque, lueur de la lave), forêts en imposteurs instanciés avec ombres, montagnes à crêtes en texture de roche triplanaire et neige selon la pente, eau à vagues animées, éclairage par un ciel (`envCiel`). Bâtiments en matières triplanaires (`PM`, `PT`, `PB`…).
- Combat et ville : mêmes sols, arbres et rochers ; ville : nuages et montagnes adoucis.
- Créatures : humanoïdes et dragons pré-rendus en 3D par `outils/studio` (modèles Mixamo de Valdragon, dragon « Drago » CC BY 4.0) → `jeu/sprites3d.js` (`pack.py` : couleurs relevées). Les créatures sans modèle réaliste (griffon, cavaliers, centaure, pégase, licorne, tréant, loups, roc, béhémoth) restent dessinées, avec contours fins et grain de matière (`LWK`, `eclairage`) ; les quadrupèdes construits par le code restent écartés (aspect « jouet »).
- **Bêtes sculptées par le code** (`outils/studio/quad.js`, 16/11) : cheval, loup, griffon, béhémoth, roc, tréant (+ cavaliers, pégase, licorne, centaure, chevaucheur de loup). Chaque image d'animation est sculptée : squelette posé (cinématique directe) → volumes (cônes arrondis, ellipsoïdes) fusionnés par fonctions de distance → peau lisse (marching cubes, résolution ~110³) ; pelage/cuir/écorce par bruit fin et relief dans le shader (`matPeau`), crinières et queues en mèches, ailes en rangées de plumes, cornes et yeux brillants, feuillage du tréant en milliers de feuilles. Gabarits `G_CHEVAL`, `G_LOUP`, `G_BEHEMOTH`, `G_GRIFFON` ; poses idle/atk/hit/die dans `etat.poser`. Ogre et cyclope : Mixamo. Plus aucune créature dessinée.
- **Héros à cheval** (16/11) : les 8 classes de héros (`h_*` dans `QDEFS`, quad.js) montent un cheval sculpté avec allure de marche (`poser('marche')`, utilisée comme « atk » pour la carte). Affichés sur la carte et, en combat, au bord du champ de bataille derrière leur armée (`combat_ui.js`, paysage seulement). Rendu : `python3 outils/studio/studio.py /home/claude/w3/sprR h_chevalier,…` puis `pack.py`.
- **Villes** : place pavée avec puits et accessoires photographiés (tonneaux, caisses, lanternes) ; Sylve : toits en cuivre vert-de-gris et grands arbres derrière le château. Cases d'armée : fond photographique `tex/fond_cre.jpg` (intégré par build.py).
- **Relief des sols** : cartes normales `tex3d/sol_*_n.jpg` (carte : `RES.layN`, combat : `matSolSimple`).
- Héros de la carte : personnages Mixamo pré-rendus (`h_<classe>` dans `outils/studio/studio.js`, repos + 4 images de marche) avec la bannière du joueur (`spriteHeros3D`).
- Accessoires Poly Haven en imposteurs : coffre au trésor, tonneaux, caisse, seau, feu de camp, lanterne (coffres, tas de ressources, mines, campements). Toits des villes en ardoise à peine teintée (`toitNat`).
- Page : ~5,8 Mo. Crédits affichés sur l'accueil.

## Grande passe graphique (18/11/2026 au soir)
- **Bêtes resculptées** (`outils/studio/quad.js`, demande `art-bannieres-1`) : loup élancé gris sombre à selle noire, museau long et oreilles dressées (`G_LOUP`) ; roc en rapace brun (tête sombre, nuque dorée, bec crochu sombre à cire jaune, arcades, yeux ambrés : `oiseau({rapace:1})`) ; béhémoth en bête massive gris-brun à garrot bossu, cornes vers l'avant, crocs, griffes et épines dorsales (`G_BEHEMOTH`, `griffes`, `crocs`, `epines`) ; centaure et chevaucheur de loup en robes naturelles. `pack.py` n'ajoute plus de saturation aux bêtes (`BETES`, qui inclut aussi pégase, licorne et tréant : un prochain rendu complet changera un peu leurs couleurs) et `--fusion` ne remplace que les créatures rendues (les autres restent identiques au pixel) : `python3 studio.py /tmp/sp loup,roc,behemoth,centaure,chevloup && python3 pack.py /tmp/sp ../../jeu/sprites3d.js --fusion`.
- **Eau et rivages** (`art-bannieres-3`) : texture des rivages calculée une fois par carte (`texRive`, distance en chanfrein sur la grille du relief) → dégradé hauts-fonds #3c6e6a → large #12303f, eau transparente sur les hauts-fonds, liseré d'écume animé (coupé en Économie), bande de sable mouillé ≈ 0,45 case sur la terre (calculée seulement près de l'eau).
- **Sol** : herbe et grandes surfaces désaturées (S 0,59 → 0,38 sur la vue de référence), aussi en combat.
- **Mines** : colline de rochers Poly Haven (imposteurs `roc_a/b/c`) derrière l'entrée boisée, au lieu du dôme.
- **Villes** : taverne et maisons de la Nécropole, de la Sylve et de la Horde avec leurs propres toits (ardoise sombre, cuivre, chaume) au lieu des tuiles rouges du Bastion ; lune réaliste (disque, halo, mers) au lieu du croissant.
- **Interface** : icônes au trait Lucide (ISC) à la place des emoji des barres d'aventure et de combat ; polices Cinzel (titres) et Alegreya (texte) intégrées à la page (SIL OFL, `studio/ressources/polices`, ajoutées par `build.py`).

## Lumière et ambiance (19/11/2026 au soir) — plan suivi dans `GRAPHISME_PLAN.md`
- **Ciel HDRI** Poly Haven « Kloppenheim 06 (Pure Sky) » (CC0) : `outils/ressources/ciel_hdri.py [id] [u_soleil]` → `jeu/tex3d/ciel.jpg` (soleil écrêté et tourné vers `AMB.dir`, sol brun-vert sous l'horizon, valeurs ÷ `ECH_CIEL`). Dans `rendu3d.js`, `envAmb(R0)` en tire un PMREM par moteur de rendu, gardé en mémoire (ne pas le libérer) : éclairage d'ambiance et reflets sur la carte, en combat et en ville (sauf la nuit de la Nécropole, qui garde l'ancien ciel).
- **`AMB`** : soleil de fin d'après-midi doré (≈ 38°, même côté partout), hémisphère froid, intensités et brume. Changer l'heure du jour = changer `AMB` et relancer `ciel_hdri.py` avec le bon azimut.
- **Perspective aérienne** dans `brume()` : uniformes `U.haze` (couleur, force) et `U.hazeD` (début, fin en distance à la caméra), réglés par `placerCam` sur la carte et le temps du rendu dans `fondCombat` et `panoVille`, puis remis.
- **`etalonner(canvas,…)`** : étalonnage des images rendues une seule fois (combat, obstacles détourés avec `alpha:1`, villes de jour) : filtre, chaleur côté soleil, froid à l'opposé, vignette.
- Carte : vignette en calque CSS (`#vig3d`, aucun coût de rendu).

## Contenu ajouté la nuit du 15 au 16/11/2026
Horde (4e faction, portraits Warrok), 28 créatures améliorées (habitations améliorées, amélioration des troupes en ville), le Graal (obélisques, carte au trésor, merveille ; option de victoire), sorts d'aventure (Vision lointaine, Portail de ville), semaine de la créature, créatures qui proposent de rejoindre le héros, combat rapide contre les proies faciles, perspective et cadavres en combat, effets d'éclair et de boule de feu, rivières, musique générative et bruitages repris de Valdragon.

## Équilibre
Trêve des rivaux envers le joueur humain : jour 29 (paisibles), 15 (ambitieux), aucune (impitoyables). Ne pas changer la difficulté sans demander à Victor.

## Mesures sur les appareils de Victor
Accueil → 🧪 Mode test → ☰ → ▶ Banc ; ☰ → 🐞 Signaler. Lire avec `db_whoami` + `db_list` (`data/users/<id>`) : `mesures_*`, `signalement_*`.

## Vraies créatures et mer (20/11/2026) — v17
- **Béhémoth dressé** sculpté dans Blender (cloud) d'après une recette : `/home/claude/bpyenv/bin/python outils-communs/blender/creature.py bannieres/outils/studio/recettes/behemoth.json /tmp/b.glb`, puis `planche_sprites.py /tmp/b.glb /tmp/spr --id behemoth --comme-bannieres --format 256x224 --unites 3.7` et `python3 outils/studio/pack.py /tmp/spr jeu/sprites3d.js --fusion`. Le cadre (fh/u) d'une créature rendue autrement que 168×168/2,35 doit être ajouté au dict `PXU` de `pack.py`.
- **Mer** : bloc « mer brillante (20/11) » dans le shader de l'eau (`rendu3d.js`) : reflets du ciel, scintillement doré, coupé en Économie.

### Fluidité de jeu (23/11)
- `outils/fluidite.py [jours]` (`VIT=1|2|3`, `OPT='&v3d=0'`) : temps d'attente réels (ouverture/réouverture de ville, tours de l'ordinateur, marche d'un héros, combat 7 contre 7). En 3D logiciel (sans carte graphique) les temps sont gonflés par le rendu ; comparer en `v3d=0`.
- Vitesse des animations ×1/×2/×3 (`VITESSE`, clé `bs-vitesse`, `AC()` = ACCEL×VITESSE) : menu, bouton ×N du combat, touche V en combat.
- Raccourcis combat : W attendre, D défendre, S sorts, A automatique, V vitesse, F fuir.
- Messages d'information (mines, moulins, puits, autels, tours…) : cartes non bloquantes (`notifier`) ; artefacts, Graal et villes conquises restent en fenêtre.
- Panorama de ville gardé en mémoire (`PANO_CACHE`, 4 villes) tant que les bâtiments ne changent pas.

### Combat : ambiance d'après Olden Era (01/12) — v159
- Références : vidéo 4K de Heroes Olden Era regardée sur le Mac (images privées, hors dépôt), chiffres par `outils-communs/video_refs.py --mesurer`.
- **Lisière** (`lisiere()` dans `rendu3d.js`, sur le fond rendu une seule fois) : au-delà du champ, la forêt s'assombrit, se refroidit vers un vert sombre et perd de la couleur ; le champ reste éclairé (exposition 1,24 → 1,3). Force selon le terrain (lave 0, sable 0,3, neige 0,65). Jamais en portrait (caméra orthographique) et protégée par un `try` : un échec ne coûte jamais le fond 3D.
- Étalonnage du combat `contrast(1.12) saturate(.86)` : saturation de l'image 0,51 → 0,45, champ aussi lumineux (0,33).
- **Terre piétinée** sous chaque pile vivante (`terrePietinee()` dans `combat_ui.js`, plaque peinte une fois par terrain et variante, un `drawImage` par pile).
- **Touffes, fougères, fleurs** en bouquets dans le champ (≈ 30 bouquets, rendus dans le fond, jamais sur un obstacle).
- **Ville** : cadre du bas à liseré d'or, fleuron central, cases serties. **v160** : à droite du bas (ordinateur, ≥ 1100 px), résumé façon Heroes III : créatures disponibles cette semaine (clic = fenêtre de recrutement de ce niveau ; grisées à 0 ; habitation non construite = numéro) et revenu du jour (caché sous 1200 px de large). **v161** : touffes d'herbe sur la pelouse des villes (vue de côté rendue dans Blender, `touffes_peintes.py` avec `ELEV=8 SUF=b`, matériau partagé) ; en combat, jauge de vie de la créature de tête sous la plaque quand elle est blessée ; plus d'erreur quand on quitte vers l'accueil pendant le tour de l'ordinateur (garde dans `debutTour`, trouvée par le singe). **v162** : la nuit de la Nécropole, brume basse bleu-vert entre les cryptes (dessinée une fois sur le panorama). **v163** : petite secousse de l'écran de combat quand des créatures tombent (plus forte si la pile est décimée, 0,24 s, coupée si le système demande moins d'animations). **v164** : image noir et blanc très contrastée (0,11 s) et secousse quand une pile est anéantie, quelle que soit la cause ; contre-jour chaud des créatures sombres sur la lave (`HALO_TER`, mesuré avec `outils-communs/lisibilite.py` : zombie 22 → 43, béhémoth 31 → 42) ; liseré sombre élargi autour du filet doré des troupes améliorées (créatures sous 45 sur un sol : 12 → 7) ; un effet propre à chaque sort de soutien (`dessinerAura` : soin, bénédiction, prière, hâte, bouclier, peau de pierre, fureur, lenteur, malédiction). **v165** : sur la carte, la végétation basse s'écarte au passage du héros (uniforme `bsPas` dans le shader des imposteurs, essai : `R3.pas.value.set(x,z,1,0)`) ; devant les mines, petit tas rendu dans Blender au lieu des gemmes en octaèdres, traverses retirées quand l'entrée peinte existe. Banc dans le bruit (carte +3 %, combat −4 %). **v166** : climat de la carte (`animClimat`) — autour du point regardé, flocons qui tombent sur la neige, lucioles qui clignotent sur les marais, braises qui montent de la lave, pollen sur l'herbe ; 640 points mis à jour sur le processeur, rien sous le brouillard de guerre ni en Économie ; banc carte dans le bruit. **v167** : lumière par zone (`teinteZone` : la vignette de la carte se teinte doucement selon les terrains regardés — neige bleutée, lave rougeoyante, marais verdâtre, sable doré) ; panneau de la carte assorti au cadre des villes ; anneau doré pulsé sous la troupe qui joue (`anneauActif`).
- Banc (format ordinateur, avant/après dans la même minute) : tout dans le bruit (combat +4 %, entrée en combat +4 %, carte −6 %). `mesures/planche_01dec_combat.jpg`.
- **v168** (01/12, fin de matinée) : **routes usées** sur la carte (bords rongés par le bruit, accotement de terre battue par plaques — trait large et faible `#480000` sous la route dans le masque —, pavés manquants par endroits, pavés assombris et sans fissures de lave sur la lave ; calcul sauté hors des routes). **Contre-jour** des créatures (`CONTREJOUR` dans `sprites.js`) essayé puis coupé (0) : `lisibilite.py` sur six sols de combat donne +1,9 en haut à gauche, −1,6 en haut, −0,8 en haut à droite (moyenne 53,5 sans), et le graphiste comme le testeur y voyaient un halo d'autocollant ; à réessayer à l'œil sur le Mac. Gardé : liseré des planches découpé **image par image** (le liseré doré des troupes améliorées débordait sur l'image voisine : trait pâle qui clignotait, 1 126 px parasites → 293). Corrections de relecture : particules cachées en mode Économie, teinte de zone jamais sous le brouillard, pile de la mine plus discrète. Références de captures mises à jour (ambiance de combat v159, brume de la Nécropole).

### Passe « Olden Era » 2 (01/12 après-midi) — v169
- Vidéo regardée : walkthrough Olden Era 4K (XhAzah6FHL4), images privées dans `/home/claude/refs/bannieres/oe3/` (carte herbe, lave, automne). Chiffres : saturation 0,25-0,27, luminance 0,19-0,26.
- **Étalonnage global au tone mapping** (`BS_SAT` 0,74, courbe en S `BS_CTR` 0,4, léger ton chaud) : remplacé dans `ACESFilmicToneMapping` (ShaderChunk), donc appliqué dans chaque shader sans passe en plus (coût nul) — carte, combat et villes. Herbe : saturation 0,53 → 0,33. Exposition de la carte 1,4 → 1,27.
- **Chemins** : dalles grises étroites (≈ 0,27 case, herbe entre les pierres, accotement de terre plus léger) au lieu d'un large ruban de pavés crème.
- **Montagnes** : aiguilles rocheuses grises en grappes (`AIGUILLES=1 PEINT=1 montagnes.py /home/claude/peint sortie [neige]`), variante lave = gris basalte assombri (PIL).
- **Combat** : socle à la couleur du camp sous chaque pile (`socleCamp`), brume claire sur le haut du fond (rendu une seule fois).
- **Châteaux de la carte** : 16 images refaites (`BUTTE_FONDUE=1 imp_fort.py`), butte de terre et d'herbe qui se fond dans le sol au lieu du disque olive net.
- **Revue graphiste** : herbe olive-gris plus sombre (shader du sol), feuillage des imposteurs olive (`L0[6]` = teinte par instance), 7 % de feuillus roux et 9 % dorés (tirage par position, disposition inchangée), sapins bleutés ; exposition carte 1,2, combat 1,38 ; voile gris retiré autour des montagnes (alpha recourbé).
- **Combat** : zone atteignable éclaircie et cernée de jaune-vert, chaque case de la zone soulignée (Olden Era).
- **Qualité automatique** : sur Retina, d'abord 1,5 → 1,2 pixel par point (ombres gardées), puis seulement baisse de qualité.
- **v170 — végétation refaite** : feuillus, arbustes, buissons, jeunes arbres et sapins rendus à nouveau dans Blender (`GRAPPES=1 QUOI=feuillus|petits|sapins arbres_peints.py`, et `SUF=b ELEV=8` pour les villes) : houppier en grappes trouées, feuillage fin olive sombre au lieu des boules « chou-fleur » ; arbres de forêt plus petits (×0,78-1,04) et plus nombreux (6-7 par case) ; plaques de terre battue et de mousse dans l'herbe ; montagnes rendues avec soleil chaud, ambiance plus faible et socle bas (plus de dôme gris lisse) ; socles de camp plus marqués ; villes `saturate(.8)`.
- **Fluidité** : le sol ne mélange les 4 terrains voisins qu'aux limites (`coucheG` avec gradients pris hors de la branche) : banc carte −29 %, dézoom −34 % (rendu logiciel, images identiques à 0,0 %). Carte d'ombres recalculée seulement quand la vue bouge ou qu'un héros marche (sinon 1 image sur 3).

### Finitions (02/12 midi) — v174
- Au dézoom maximal, plus de bande noire : nuées assombries jusqu'à l'horizon (mer de nuées agrandie, `cam.far` 450, `hors` ≥ 0,5).
- Sans MSAA (Intel), panorama de ville suréchantillonné ×1,5 (passe d'identifiants inchangée) ; fiche de ville illustrée dans le panneau ; filets de lave des rochers, fontaine et flacon de mercure moins criards.
- **Rochers** : retour aux rochers arrondis et moussus d’avant ROC2 (les rochers à arêtes vives faisaient « papier froissé » à trous noirs en combat, revue graphiste) ; filets de lave atténués.
- Banc de la journée (v170d → v174, rendu logiciel, qui ne voit pas le gain du MSAA coupé sur Intel) : carte +5 % malgré 15 % de terrain en plus à l'écran, dézoom −8 %, combat et ville dans le bruit (`mesures/banc_02dec_journee.json`). Planche : `mesures/planche_02dec_journee.jpg`.

### Panneau, accueil et montagnes (02/12 fin de matinée) — v173
- **Panneau de droite** : fiche du héros avec portrait 80 px, jauges de mouvement (or) et de mana (bleu), armée en grandes cases (4 colonnes) ; 3 cases vides au lieu de 5 ; minicarte : inexploré en parchemin sombre au lieu du noir.
- **Écran d'accueil** : la ville du Bastion pré-rendue (`tex3d/accueil.jpg`, 137 Kio, refaite par capture de `V.acc3`) s'affiche tout de suite, au lieu de l'ancienne carte dessinée en attendant la 3D (et en 2D).
- **Montagnes en haute définition** : rendu Blender à 900 px (`RES_M=900 AIGUILLES=1 PEINT=1 montagnes.py`, puis `outils/ressources/montagnes_hd.py` : nettoyage, recadrage, teinte calée sur l'ancienne version, variantes lave/neige) — ×1,76 de détail, +220 Kio.
- **Lave de la carte en coulées** (masque basse fréquence) ; lisière des combats moins sombre ; **gardes cliquables sur tout leur dessin** (test d'opacité qui tient compte de la bande d'animation).
- Banc v173 contre v172 : carte −0,3 %, dézoom +7 % (bruit 14 %), combat −7 %, ville −7 % (dans le bruit).

### Fluidité et finitions (02/12 fin de matinée) — v172
- **Pas de MSAA sur puce Intel** (le Mac de Victor) : banc carte −33 % sans anticrénelage (rendu logiciel), image presque identique (arbres, montagnes et bâtiments sont des imposteurs découpés que le MSAA ne lisse pas) ; le fond de combat, rendu une seule fois, est alors suréchantillonné ×1,6. `?msaa=0` / `?msaa=1` pour forcer.
- **Ciel pré-calculé** pour le sol et les objets mats (`hemCiel`, deux couleurs tirées une fois de l'image du ciel) au lieu du ciel préfiltré (plusieurs lectures de texture par pixel) : images à 1/255 près, banc carte −6 %.
- **Fondu sombre** à l'entrée en combat et à l'ouverture d'une ville (couvre le rendu unique du décor au lieu d'une image figée) ; inactif sous l'horloge figée des robots.
- Gardes de la carte −10 %, touffes d'herbe olive, tas de gemmes/soufre/cristal moins « bonbon », chemins de neige tassée, combats désert/neige moins délavés, **huttes de la Horde** refaites (`outils/blender/hutte2.py` : chaume en trois couches, rondins).

### Terrains, caméra et combats (02/12 matin) — v171
- **Caméra de carte reculée de 15 %** au zoom 1 (`DIST0` 16 → 18,4 dans `A.centrer`/`A.zoomer`) : plus de monde visible, façon Olden Era (demande art-bannieres-8). Banc carte +4 %, dézoom +2,5 % (dans le bruit).
- **Neige** : sol ambientCG Snow014 (CC0, couleur × occlusion bleutée, moyenne 214) au lieu des vagues blanches ; sapins enneigés refaits depuis les nouveaux sapins (`sapins_neige.py`).
- **Désert** : palmiers à palmes pennées (folioles fines, `desert_peints.py`), cactus vert sauge, dunes adoucies à 60 % (couleur et relief) ; palmes teintées plus sombres sur la carte ; combats au désert plus chauds (`saturate(1.12)`).
- **Combat** : liseré sombre des créatures plus léger (0,9 → 0,6, 1,5 → 1,2 px ; troupes améliorées inchangées) ; fissures de lave incandescentes par plaques au sol des combats de lave (`matSolSimple`, fond rendu une fois : coût nul).
- **Rochers** refaits à arêtes vives (`ROC2=1`), **puits** à l'eau sombre, puce Intel + Retina → 1,2 pixel par point d'emblée.
- Revue graphiste : rochers sans trous noirs (ombres relevées), buissons et arbustes au pied fondu et irrégulier, neige −8 %, flocons de combat moitié moins, fissures de lave plus rares ; relecture : bornes de zoom ×1,15, « Haute » choisie à la main = pleine résolution. Retouches d’images reproductibles : `outils/ressources/retouches_0212.py`.

### Villes et finitions (30/11) — v157
- Villes : créatures du niveau 3 écartées du puits (grands elfes cachés) et du niveau 6 décalées vers le centre (pégases derrière les licornes) : `villes_clics.py … tout` = 28/28 créatures visibles et cliquables. Une ville ouverte avant la fin du chargement des maisons rendues dans Blender affichait les bâtiments de repli (colombages partout) et les gardait en mémoire : le panorama est maintenant refait dès que tout est chargé (`VI.provisoire`). `villes_clics.py` attend ce chargement (`R3.pret()`), PORT réglable.
- Icônes au trait ✂ Diviser et ⛏ Creuser (Lucide `scissors`, `pickaxe`).
- Téléphone : date abrégée « M1 · S1 · J3 » dans la barre (date complète en infobulle) ; file d'initiative en fondu au bord quand elle déborde.

### Carte et combat, finitions (30/11, passe 2)
- **Sous-bois** : le masque du sol (`masquesSol`, canal bleu, libre jusque-là) reçoit le pied de chaque case de forêt, flouté ; dans `matSol` le sol y devient plus sombre et brun (−50 % de lumière au cœur, désaturé vers l'humus), avec une ombre douce qui déborde d'environ ¼ de case sur l'herbe. Aucune lecture de texture en plus (le masque était déjà lu), aussi en Économie. `ponts()` ne lit que le rouge et le vert.
- **Grille de combat gravée** (façon Heroes) : trait sombre plus marqué (.22 → .44) + reflet clair décalé d'un pixel, tracés en un seul chemin (avant : 165 tracés par image).
- **Nouvelle partie au téléphone** : choix à 44 px sous le doigt (`pointer:coarse`), « Impitoyables » ne déborde plus (< 440 px de large).
- Planche : `mesures/planche_30nov_passe2.jpg` ; références carte/combat refaites.

### Carte : lumières chaudes et nuit sous le brouillard (30/11, passe 3 — références vidéo Heroes Olden Era)
- **Flaques de lumière chaude** au sol autour des feux de camp, autels, entrées de mine (sauf scieries), villes et en bordure de lave : texture `CHAUD` (8 px par case, radiale, redessinée seulement quand une source apparaît ou disparaît, `sigChaud`) lue une fois dans `matSol` ; lumière ajoutée en émissif proportionnelle à la couleur du sol (orange, vacille), cachée par le brouillard de guerre. Aussi en Économie (une lecture de texture).
- **Halo de flamme** additif qui vacille au-dessus des feux de camp et des autels (`haloFeu`, `animHalo`, sprite sans lumière en plus).
- **Brouillard de guerre** en ciel de nuit bleu sombre avec nuées bleu-gris (au lieu du gris violacé), fond de scène assorti.


**Atlas des imposteurs (vue `h`)** : 2048 px de large, hauteur arrondie à la puissance de 2 ; après les montagnes HD (v173) il occupe 3316 px sur 4096. Il reste ≈ 780 px avant de passer à 2048×8192 (128 Mio, au-delà des 4096 garantis au téléphone) : toute nouvelle passe HD (arbres, rochers) doit d'abord élargir l'atlas à 4096 px ou réduire ailleurs.

## Application Mac et créatures 3D en direct (02/12/2026)
- `outils/app-mac/` : application Electron pour Mac Intel (GPU forcé, pas de MSAA bridé par le navigateur). `cd outils/app-mac && npm i && node pack.mjs` reconstruit `cre3d.js`, construit la page avec `APP=1` dans `app/index.html` puis emballe `dist/Bannieres-darwin-x64` ; zipper avec `Installer.command` et `LISEZ-MOI.txt`. Les sauvegardes de l'application restent sur le Mac (pas de sauvegarde en ligne).
- Créatures 3D en direct (application seulement) : `outils/cre3d/entry.js` → `node outils/cre3d/build.mjs` → `jeu/cre3d.js`, modèles dans `outils/cre3d/modeles/` (`c3r-<id>` dans la page). Ce sont les MÊMES modèles Sketchfab que les planches (STYLE.md), passés dans le Blender de Victor par `outils-communs/blender/compacter_glb.py` (pose figée, une seule carte UV, textures 1024 WebP, pieds à l'origine, hauteur 1 ; **ne pas décimer les modèles Tripo** — piquier, moine, ange — leurs UV en mille morceaux deviennent du bruit). Caméra, rotation (table `MODELES`, comme STYLE.md) et poses = `planche_sprites.py --comme-bannieres` ; taille calée sur l'aire de la silhouette de la planche. Pour une nouvelle créature : compacter dans Blender, copier le GLB dans `modeles/`, ajouter sa rotation dans `MODELES`.
- `?viv=0` désactive le rendu en direct (repli sur les planches). La page web publiée n'embarque ni `cre3d.js` ni les modèles : rien ne change pour elle.
