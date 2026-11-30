# Front d'Acier — grande stratégie moderne (façon Total War)

Créé le 29/11/2026 à la demande de Victor : « un jeu du type Total War mais à l'époque moderne ».
Une page HTML hors ligne, Three.js r160. Quatre nations fictives (Valmont, Korvane, Sarnie, Eskar) + milices.

- **Campagne** au tour par tour (`jeu/campagne.js`) : carte générée à chaque partie (≈ 30 provinces, mer, reliefs),
  budget, entretien, 5 bâtiments, 8 types d'unités, armées de 12 unités au plus, IA qui construit, recrute et attaque.
- **Généraux** (`D.nouveauGeneral`, `D.effetGeneral`) : 5 traits (tacticien, meneur, logisticien, cavalier blindé, artilleur), grade 1-5 gagné par les victoires. **Cessez-le-feu** de 10 tours (`D.proposerPaix`). Anciennes campagnes complétées par `D.completer(G)` au chargement.
- **Recherche** (`D.TECHS`, 6 programmes appliqués en bataille), **événements à choix** (`D.EVENEMENTS`, ≈ 1 tour sur 3), **drones armés** (9e unité). Musique générative (`sons.js`).
- **Batailles en temps réel** (`jeu/bataille.js`, logique pure) : vue, couvert (bois, maisons), ligne de vue sur le relief,
  blindage de face/flanc, moral et déroute, artillerie indirecte, hélicoptères, objectif à tenir 90 s, 20 min max.
  La même simulation sert à la résolution automatique (IA contre IA).
- **Rendu** : `rendu_bataille.js` (terrain peint en shader : champs, haies, bois, route, village ; arbres Poly Haven
  en imposteurs ; unités en InstancedMesh avec camouflage procédural ; fumées, traçantes, missiles, cratères, épaves ; 4 ambiances : jour, aube, couvert, soir ; côte avec mer ; mini-carte ; arrivée de caméra),
  `rendu_carte.js` (carte 3D de campagne, provinces peintes, villes, forêts, armées).
- **Unités sculptées dans Blender** (cloud) par `outils/blender/vehicules.py` : char, VBCI, artillerie automotrice,
  DCA, véhicule de reco, hélicoptère d'attaque, soldat ; occlusion cuite dans les couleurs de sommets, export compact
  (positions int16, normales int8, couleurs + masque de peinture) dans `jeu/mod/*.json`, vignettes `jeu/mod/*.webp`.
  `/home/claude/bpyenv/bin/python outils/blender/vehicules.py /tmp/fda [noms]` puis copier dans `jeu/mod/`
  (vignettes PNG → WebP).

- **30/11 (v7-v8)** : estimation d'état-major (6 `D.resoudre` découpés en tranches dans la fenêtre d'attaque, `ui.js estimation()`),
  garnisons selon les bâtiments (`D.defenseurs`), IA par doctrine (Valmont chars, Korvane artillerie, Sarnie infanterie, Eskar hélicos),
  événements à vrais choix (`P.batSuspendu`/`P.greve`, `G.sansPaix`, `G.fierte`, `G.stock`, `G.rabais` : absents = sans effet sur les vieilles parties),
  objectif tenu seulement par l'infanterie et la mécanisée, batailles à plus de 4 contre 1 réglées sans interrompre le joueur.
  Rendu : fantassins en 3 poses (`soldat`, `soldat_genou`, `soldat_couche`), camouflage trois tons + salissure
  (**`customProgramCacheKey` indispensable** : sinon three.js partage le programme des unités et du décor), éoliennes
  (`eolienne` + `pales` qui tournent), ligne électrique le long de la route (`poteau` + fils), sillons orientés par champ,
  symboles OTAN au-dessus des unités, mer à houle et côtes douces sur la carte de campagne.

- **30/11 soir (v10-v15, références vidéo Regiments / Total War / Rome II / CK3, images privées hors dépôt)** :
  forêts en canopée sombre + ombres portées des bois et haies selon le soleil (`uOmbre`), 96 parcelles, chemins de terre (`uChemins`),
  fantassins qui marchent (attribut d'instance `aMarche`, à zéro sur les autres modèles), herbe haute en qualité haute (`herbe()`,
  texture flottante des hauteurs, repliement autour de la caméra), horizon (anneau de sol hors carte + collines au loin),
  **cicatrices persistantes** : graine de terrain fixe par province (`o.graineTerrain`), `P.cicatrices {tour, cr, ep}` gardées 12 tours
  (lues par `D.RB.cicatrices()` — `fermer()` les mémorise car l'interface appelle `fermer` avant le rappel de fin) ;
  campagne : brouillard de guerre en nuages (`D.provVisibles`, `majNuages`), liseré blanc de sélection, flèches de mouvement ;
  « Le front est figé » (75 s sans tir) ; sauvegarde en ligne (capacités db + user).

## Construire, tester
- `python3 jeu/build.py` → `build/front-dacier.html` (polices Barlow intégrées, ressources en base64).
- `node outils/sim_bataille.js 4` : batailles IA contre IA par composition d'armée (durées, vainqueurs).
- `node outils/sim_campagne.js 3 40` : campagnes jouées entièrement par l'IA (0 erreur attendu).
- `python3 outils/essai.py [jeu|build/front-dacier.html] 25` : accueil, bataille rapide, campagne, fin de tour dans
  Chromium ; captures dans /tmp/fda_essai, erreurs JS listées (lancer via `outils-communs/verrou.py robot --`).

## Sauvegarde
Locale `fda-v1` (JSON de la campagne) ; sauvegarde en ligne (`nuage.js`, document `partie`) prête mais l'artefact ne
déclare pas encore les capacités db + user (à demander à Victor). Mode test : partie d'essai jamais sauvegardée.

## Crédits
Véhicules et soldats sculptés pour le jeu (Blender) · textures et arbres Poly Haven (CC0) · polices Barlow (SIL OFL) ·
bruitages synthétisés · pays, villes et armées fictifs.
