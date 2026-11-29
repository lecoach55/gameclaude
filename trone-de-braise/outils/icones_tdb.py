#!/usr/bin/env python3
"""Fabrique jeu/icones.js : planche d'icônes au trait Lucide (ISC) + table emoji → icône du Trône de Braise.
python3 trone-de-braise/outils/icones_tdb.py [dossier lucide-static/icons]   (npm i lucide-static)
Le jeu remplace à l'affichage chaque emoji de la table par <svg class="ico"><use href="#i-…"/></svg> (jeu/icones.js),
dans le texte du DOM seulement (le canevas, les <option> et les champs de saisie gardent leur texte).
Décision B de Victor (revue artistique du 16/11) : icônes gravées monochromes or à la place des emoji."""
import sys, os, re, json
ICI = os.path.dirname(os.path.abspath(__file__))
# emoji → nom Lucide (variation ️ retirée)
EMO = {
 '🪙':'coins','💰':'coins','🏦':'landmark','🛡':'shield','⚔':'swords','🤺':'swords','🗡':'sword','🔥':'flame','🕯':'flame-kindling','🧪':'flask-round',
 '🐞':'bug','🎯':'target','🤝':'handshake','☠':'skull','💀':'skull','🏰':'castle','💍':'circle-dot','👑':'crown','♛':'crown','👸':'crown','🤴':'crown',
 '📜':'scroll-text','📋':'clipboard-list','📥':'clipboard-paste','🏹':'bow-arrow','☰':'menu','🐉':'flame','☄':'zap','⚡':'zap','🔮':'eye','👁':'eye','📖':'book-open',
 '📚':'book-open','📘':'book-open','💨':'wind','📯':'megaphone','🚶':'footprints','🥾':'footprints','🔨':'hammer','⚒':'hammer','🎲':'dices','🏆':'trophy','👶':'baby',
 '🕊':'bird','🐦':'bird','🦅':'bird','🐎':'paw-print','🏇':'paw-print','🐺':'paw-print','🌊':'waves','💎':'gem','📿':'gem','🗿':'mountain','🔇':'volume-x','🔊':'volume-2',
 '🖥':'monitor','❤':'heart','💚':'heart','🩸':'droplet','💧':'droplet','🪓':'axe','❄':'snowflake','🎒':'backpack','🌀':'tornado','⏳':'hourglass','⏱':'hourglass',
 '🏛':'landmark','➕':'plus','⚠':'triangle-alert','⚰':'cross','✝':'cross','🌾':'wheat','☣':'biohazard','🕵':'venetian-mask','😠':'angry','🤒':'thermometer',
 '⛏':'pickaxe','🎪':'tent','⛺':'tent','✉':'mail','🪖':'hard-hat','⛑':'hard-hat','🍺':'beer','🎁':'gift','🏠':'house','🏗':'construction','🧱':'brick-wall',
 '📈':'trending-up','💥':'bomb','💣':'bomb','🏳':'flag','🤸':'person-standing','🌧':'cloud-rain','🪄':'wand-sparkles','🔱':'zap','🧤':'hand','✨':'sparkles','💫':'sparkles',
 '🍃':'leaf','🌿':'sprout','🛣':'route','⛪':'church','🗝':'key-round',
}
def trouver():
    for d in [sys.argv[1] if len(sys.argv) > 1 else '', 'node_modules/lucide-static/icons', '/tmp/node_modules/lucide-static/icons']:
        if d and os.path.isdir(d): return d
    sys.exit('lucide-static introuvable : npm i lucide-static')
src = trouver(); syms = []
for n in sorted(set(EMO.values())):
    s = open(os.path.join(src, n + '.svg')).read()
    corps = re.sub(r'\s+', ' ', re.sub(r'<!--.*?-->', '', re.search(r'<svg[^>]*>(.*)</svg>', s, re.S).group(1), flags=re.S)).strip()
    syms.append(f'<symbol id="i-{n}" viewBox="0 0 24 24">{corps}</symbol>')
planche = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + ''.join(syms) + '</svg>'
gabarit = open(os.path.join(ICI, '../jeu/icones.src.js')).read()
dst = os.path.join(ICI, '../jeu/icones.js')
open(dst, 'w').write('/* FICHIER FABRIQUÉ par outils/icones_tdb.py (ne pas modifier à la main) — icônes Lucide, licence ISC */\n'
    + gabarit.replace("'/*PLANCHE*/'", json.dumps(planche, ensure_ascii=False)).replace("{/*EMO*/}", json.dumps(EMO, ensure_ascii=False)))
print(dst, len(EMO), 'emoji,', len(syms), 'icônes,', os.path.getsize(dst), 'octets')
