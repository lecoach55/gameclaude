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
cp /tmp/maj-app/index.html "$SORTIE/index.html"
if [ "$1" = "modeles" ]; then cp /tmp/maj-app/modeles.js "$SORTIE/modeles.js"; fi
ls -la "$SORTIE"
