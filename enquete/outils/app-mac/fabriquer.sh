#!/bin/sh
# Fabrique Ecluse-3-Mac.zip : python3 enquete/jeu/build.py --mac, puis sh enquete/outils/app-mac/fabriquer.sh [sortie.zip]
set -e
cd "$(dirname "$0")"
OUT=${1:-/home/claude/Ecluse-3-Mac.zip}
[ -d node_modules ] || npm i --silent
cp ../../build/ecluse3_mac.html app/index.html
node pack.mjs >/dev/null
rm -rf pack && mkdir -p "pack/Ecluse 3"
cp -R "dist/Ecluse 3-darwin-x64/Ecluse 3.app" "pack/Ecluse 3/"
cp Installer.command LISEZ-MOI.txt "pack/Ecluse 3/"
cp ../../build/ecluse3_mac.html "pack/Ecluse 3/Ecluse 3 (navigateur).html"
rm -f "$OUT"; (cd pack && zip -qry "$OUT" "Ecluse 3")
ls -la "$OUT"
