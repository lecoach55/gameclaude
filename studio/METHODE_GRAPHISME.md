# Méthode graphisme : aller plus vite et viser juste

Rédigée le 30/11/2026 à partir de vidéos et de retours d'expérience « créer un jeu avec Claude », dont la vidéo de Thomas Berton
envoyée par Victor (sources en bas). Elle complète `valdragon/outils/GRAPHISME.md` (technique 3D) et les rôles du Studio.
Règle de Victor toujours valable (20/11) : une seule session à la fois, priorité à ce qui se voit dans le jeu.

## 1. Avant de toucher au rendu : la bible de style du jeu (`<jeu>/ART.md`)
Une page courte, lue au début de chaque passe graphique (comme CLAUDE.md pour le code) :
- **Intention** en 3-5 mots-clés (ex. Bannières : « peint, chaud, lisible, Heroes 3 en 3D »).
- **Chiffres cibles** de lumière et de couleur, mesurés sur les références (`video_refs.py --mesurer`) : luminance moyenne,
  contraste, saturation, noirs et blancs (5 % / 95 %), 4-6 couleurs dominantes. Une passe vise ces chiffres au lieu d'adjectifs.
- **Références** : chemins des images privées (`/home/claude/refs/<jeu>/`, jamais dans le dépôt) et ce qu'on y prend.
- **Budgets** : triangles par type d'objet, taille des textures, ms par image sur le Mac de Victor (Iris Plus).
- **Sources de ressources** déjà choisies (Poly Haven, Kenney, Quaternius, Blender) : on reste dans la même famille pour la cohérence.

## 2. Références précises
- Navigateur disponible : `outils-communs/youtube_cadres.js` (01/12) dans le navigateur intégré du Mac : images 4K (planche de repérage, image, quart en pleine définition) et transcriptions. Une vidéo « sans commentaire » en 4K du jeu modèle donne les meilleures références.
- **Pas de navigateur** : Victor enregistre 1-2 min d'un jeu qui l'inspire (QuickTime > Nouvel enregistrement de l'écran, ou son
  téléphone) et joint le fichier → `python3 outils-communs/video_refs.py video.mov /home/claude/refs/<jeu>/video1` : images clés aux
  changements de plan, planche avec palette, chiffres de lumière (`refs.json`). C'est la méthode de la vidéo de Thomas Berton
  (filmer une partie, la donner à Claude, répondre à ses questions).
- Donner la source complète (vidéo, image, texte entier) plutôt qu'un résumé.

## 3. La boucle courte (une passe = 2 à 4 tours)
1. Une intention mesurable (« carte : luminance 0,32 → 0,36, saturation +10 %, ombres plus marquées sous les arbres »).
2. Changer **une seule famille** de choses (lumière OU matériaux OU objets).
3. Mêmes vues, même caméra, temps figé : `captures.py <vues.json> --avant arrivee --gros-plan` → verdict « ça se voit ? ».
   « Discret » = soit assumer et aller plus loin, soit revenir en arrière ; jamais publier un changement que Victor ne verra pas.
4. Comparer aux références (`video_refs.py --mesurer capture.png` contre les chiffres de `ART.md`).
5. En fin de série de passes : `frise.py <vues.json> --vues carte,combat --n 5` = la même vue sur les N dernières versions
   côte à côte (progrès lisible d'un coup d'œil, régressions repérées). C'est aussi la meilleure image pour le bilan à Victor.

## 3 bis. Ce que disent les deux vidéos envoyées par Victor (transcriptions lues le 01/12)
- **Clydiie (12 jours, Godot → Unity → Unreal)** : trois leçons qu'il met en avant à la fin. 1) Régler le cœur du jeu avec des formes
  simples avant tout graphisme. 2) **Donner à l'IA une image à viser, pas seulement une description** : son décor « trop simple » n'a
  progressé que quand Claude a eu une image de concept du niveau, faite avec les ressources déjà possédées. 3) **Quand ça se complique,
  un seul changement à la fois, testé avant de passer au suivant** (son Unreal ne s'est débloqué qu'ainsi). Le plus grand saut visuel
  est venu de la lumière (clair de lune, fumée, feu, sols mouillés qui reflètent).
- **Thomas Berton** : filmer une partie du jeu qui inspire (10-15 min, en commentant à voix haute ce qu'on fait), la donner à Claude,
  qui la découpe image par image, puis répondre soigneusement à ses questions avant la V1.
- Chez nous : l'image à viser = une image de référence (vidéo du jeu modèle) ou un rendu Blender du décor voulu ; Blender MCP sur le Mac
  peut générer des images de concept (`generate_image`, payant à chaque appel, extension du Mac à mettre à jour) : à proposer à Victor
  avant tout usage.

## 3 quater. Trois vidéos de plus (01/12, transcriptions lues)
- **« How to Make a Game With Claude Code and Publish It on Steam »** (r2z01arn2aE) : jamais « fais tout le jeu » d'un coup ; une petite
  tâche testée à la fois ; maquette d'abord (une image du jeu voulu), boîte grise pour la mécanique, puis « juice » (secousse, éclairs
  d'impact, chiffres de dégâts), puis remplissage et optimisation (un arbre de 34 000 → 2 800 triangles ; un réglage d'ombre a fait passer
  de 100 à 40 img/s). L'IA ne sait pas si c'est amusant : seuls des joueurs le disent.
- **Clydiie, « 2 semaines… et il est jouable »** (rAht11qJka0) : Claude a dit « c'est bon » alors que tout était cassé → toujours vérifier
  à l'image ; la lumière par zone a été le plus grand gain ; « impact frame » (éclair noir et blanc quand un coup tranche) ; décor qui
  réagit (plantes qui bougent au passage) ; Claude n'entend pas : les sons se choisissent à l'oreille ; maquettes des menus faites en
  image puis refaites dans le jeu ; un testeur automatique qui joue a trouvé des coups comptés deux fois.
- **« Stop copy-pasting AI code »** (OsriO0tmDew) : écrire d'abord le document de conception en parlant 10-15 min, laisser Claude poser
  ses questions, puis démo jouable ; une touche dans le jeu pour noter un retour à l'endroit exact (chez nous : 🐞).

## 3 ter. Outils maison (01/12)
- **Étalonnage d'après la référence** (`etalonnage_ref.py`) : une LUT qui rapproche nos couleurs de celles du jeu modèle, à une force
  choisie ; on l'essaie d'abord en aperçu, puis dans le jeu (`etalonnage.js`).
- **Réglage automatique** (`reglage_auto.py`) : au lieu d'essayer des valeurs une à une, on donne la constante et 3-6 valeurs, l'outil
  rend la planche et désigne la plus proche de la cible. On regarde la planche avant d'appliquer : la cible est un repère.
- **Lisibilité** (`lisibilite.py`) : avant une passe « créatures », le classement dit lesquelles refaire en premier.

## 4. Produire des ressources
- **Reprendre avant de fabriquer** : kits CC0 (Poly Haven, Kenney, Quaternius, ambientCG) puis ajuster. Blender sert à assembler,
  éclairer, pré-rendre et convertir ; modéliser de zéro y est lent et rarement beau (constat partagé par les guides Blender MCP).
- **Par lots d'une même catégorie** (tous les arbres, puis tous les rochers), avec la même source et le même éclairage.
- **Chaque ressource vue seule avant d'entrer dans le jeu** : `planche_modeles.py` (taille, triangles, sous la même lumière),
  puis gros plan dans le jeu. Un fichier mal formé ou une porte peinte sur un mur se voit là, pas après l'intégration.
- **Point de contrôle** : valider une planche de style (une image) avant de produire en série ; refaire 30 modèles coûte bien plus
  que refaire une image.
- Générateurs d'images ou de modèles 3D par IA (PixelLab, Meshy, 3D AI Studio, Gemini…) : demandent un compte et une clé que
  Victor créerait et saisirait lui-même. Non utilisés à ce jour ; à proposer seulement si un besoin précis le justifie.

## 5. Effets et « sensations » (juice)
Toujours écrits comme **déclencheur → effet, amplitude, durée** (ex. « coup critique → flash blanc 80 ms + secousse 4 px 150 ms +
chiffre qui monte 0,8 s »), rangés dans une table de données du jeu, pas dans le code. « Rendre les coups plus percutants » ne se
règle pas ; une ligne de la table, si.

## 6. Travailler avec Victor
- Ses retours numérotés et précis (« 1. arbres trop bleus sur la carte », « 2. … ») sont traités un par un et cochés dans le bilan.
- Plan court avant une grosse passe ; à la fin, relire le plan contre le diff pour repérer ce qui a été oublié (cause n° 1 des
  fonctionnalités perdues dans les retours d'expérience).
- Ne pas déborder du périmètre demandé ni « nettoyer » le code voisin pendant une passe graphique.

## Sources (30/11/2026)
- Thomas Berton, « J'ai recréé un jeu vidéo entier avec Claude (en moins de 24 heures) ! », YouTube uH4L8zb_T4E (filmer une partie
  avec OBS, Claude analyse la vidéo et pose des questions, puis V1 testée).
- Clydiie, « I Spent 12 Days Making a Game With Claude… I Almost Quit », YouTube gxeMisB4J9E (page non lisible depuis la machine).
- adventuremedia.ai, « I built a game in 24 hours with Claude Code » (même caméra re-rendue, chiffres plutôt qu'adjectifs, kits
  achetés, ressources inspectées seules, overlay de fluidité).
- cxyda.github.io, Project Aegis devlog (une phase par session, diff plan/fait, effets en déclencheur-amplitude-durée).
- 3daistudio.com, guide « How to Make Game Assets With Claude Code » (planche de style validée d'abord, budgets, lots par catégorie).
- Résumé de « AI Builds a Godot Game From Scratch » (bjamba.github.io) : boucle lancer → lire les erreurs → corriger.
