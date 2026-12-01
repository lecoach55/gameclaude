# Écluse n°3 — bible de style

**Intention** : port pluvieux des années 70, peint à l'huile, isométrique, mélancolique mais lisible (référence : Disco Elysium).

## Chiffres cibles (mesurés le 01/12/2026 sur une image de Disco Elysium : `video_refs.py --mesurer`)
| | Disco Elysium | Écluse n°3 avant (v3) | cible |
|---|---|---|---|
| luminance moyenne | 0,30 | 0,17 | 0,26-0,30 |
| saturation | 0,20 | 0,38 | 0,22-0,28 |
| noirs (5 %) | 0,10 | 0,00 | 0,05-0,10 (noirs relevés, jamais d'encre pure) |
| blancs (95 %) | 0,58 | 0,42 | 0,55-0,60 |
Couleurs dominantes de la référence : bruns-gris chauds (#403835, #766858), gris neutres (#4c4946), une seule couleur locale forte par scène (le blouson orange).

## Ce qu'on reprend
- Décor dense et vrai : objets photoréalistes (Poly Haven, CC0) plutôt que des cubes, puis repeints.
- Peinture **par touches** (`outils/huile.py`) : grosses touches dans les aplats, fines sur les bords (hiérarchie des bords).
- Personnages : vrais cheveux en mèches (courbes Blender, `meches()` dans portraits.py), col roulé lisse, barbes en poils.
- Lumière : un foyer chaud par scène (lampe, poêle, braséro), ombres froides, noirs relevés.

## Références (privées, hors dépôt)
`/home/claude/refs/enquete/` : images de Disco Elysium (vidéo YouTube caRaZLgr-pU, 4K sans commentaire), images « avant ».

## Ressources
Poly Haven (modèles, textures), ambientCG, MakeHuman (corps CC0). Rester dans cette famille.
Modèles Poly Haven : liste dans `outils/modeles.txt`, à télécharger dans `/home/claude/art/models` avec `phget.model(nom, '1k', '/home/claude/art/models')` (outils-communs/phget.py), importés par `ph()` dans `outils/decors.py`.
