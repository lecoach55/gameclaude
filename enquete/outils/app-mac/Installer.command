#!/bin/bash
# Installe Écluse n°3 dans Applications et l'autorise à s'ouvrir (l'app n'est pas signée par Apple).
cd "$(dirname "$0")"
APP="Ecluse 3.app"
echo "Installation d'Écluse n°3…"
rm -rf "/Applications/$APP"
cp -R "$APP" /Applications/ || { echo "Impossible de copier dans Applications."; read -n1; exit 1; }
xattr -cr "/Applications/$APP"
codesign --force --deep -s - "/Applications/$APP" >/dev/null 2>&1
echo "C'est prêt ! Ouverture du jeu…"
open "/Applications/$APP"
