#!/bin/sh
# Prépare une mise à jour de l'application SANS réinstaller : page du jeu (index.html, ~14 Mo) et, si demandé, les
# modèles 3D (modeles.js, ~45 Mo) dans /mnt/user-data/outputs/bannieres-app/. Claude les dépose ensuite dans
# ~/Documents/claude_blender/bannieres-app/ sur le Mac (device_commit_files) : l'application les recharge seule.
#   sh maj.sh          → index.html seulement (cas courant : code du jeu)
#   sh maj.sh modeles  → index.html + modeles.js (après un changement de modèles)
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
SORTIE=/mnt/user-data/outputs/bannieres-app
mkdir -p "$SORTIE" /tmp/maj-app
(cd "$ICI/../cre3d" && node build.mjs)
(cd "$ICI/../../jeu" && APP=1 APP_SEPARE=1 python3 build.py /tmp/maj-app/index.html)
# nom unique à chaque fois : device_commit_files réutilise sa copie déjà envoyée d'un même stagedPath
# (constaté le 02/12 : le Mac recevait l'ancienne page). Le déposer sous le nom index.html côté Mac.
rm -f "$SORTIE"/index_*.html "$SORTIE"/modeles_*.js
N=$(date +%H%M%S)
cp /tmp/maj-app/index.html "$SORTIE/index_$N.html"
if [ "$1" = "modeles" ]; then cp /tmp/maj-app/modeles.js "$SORTIE/modeles_$N.js"; fi
ls -la "$SORTIE"
echo "à déposer : $SORTIE/index_$N.html → ~/Documents/claude_blender/bannieres-app/index.html"
