# Retours outils du 2027-01-01 — bannieres

- 2027-01-01 01:00 · parcours.py, scen.py, capt_terrains.py, villes_clics.py : testent les sources jeu/, pas la page construite (option JEU=build souhaitée) ; villes_clics : clics au centre des bâtiments tombent souvent sur une autre zone (hab4 → hab6) ; evaluate(ouvrirVille) bloque plusieurs minutes (lancer dans un setTimeout)
