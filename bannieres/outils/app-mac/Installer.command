#!/bin/bash
# Installe Bannières & Sortilèges dans Applications et l'autorise à s'ouvrir (application non signée par Apple).
cd "$(dirname "$0")"
APP="Bannieres.app"
echo "Installation de Bannières & Sortilèges…"
rm -rf "/Applications/$APP"
cp -R "$APP" /Applications/ || { echo "Impossible de copier dans Applications."; read -n1; exit 1; }
xattr -cr "/Applications/$APP"
codesign --force --deep -s - "/Applications/$APP" >/dev/null 2>&1
echo "C'est prêt ! Ouverture du jeu…"
open "/Applications/$APP"
