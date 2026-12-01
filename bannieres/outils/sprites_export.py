#!/usr/bin/env python3
"""Exporte chaque créature de Bannières telle que le jeu la dessine (spriteCreature, 128 px, fond transparent) dans un dossier,
pour outils-communs/lisibilite.py. Usage : python3 bannieres/outils/sprites_export.py [sortie=/tmp/bs-sprites] [taille=128]"""
import asyncio, base64, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../outils-communs'))
from atelier import serveur, ARGS
from routes import brancher
from playwright.async_api import async_playwright
JEU = os.path.abspath(os.path.join(os.path.dirname(__file__), '../jeu'))
async def main(sortie, S):
    os.makedirs(sortie, exist_ok=True); b = serveur(JEU, 8951)
    async with async_playwright() as p:
        nav = await p.chromium.launch(args=ARGS); pg = await nav.new_page(viewport={'width': 1280, 'height': 800}); await brancher(pg)
        await pg.goto(b + 'index.html?graine=7&taille=54&v3d=0')
        await pg.wait_for_function("typeof CRE!=='undefined'&&typeof spriteCreature==='function'&&typeof IMG3D!=='undefined'&&Object.values(IMG3D).length>0&&Object.values(IMG3D).every(i=>i.complete&&i.naturalWidth)", timeout=120000, polling=500)
        r = await pg.evaluate(f"()=>Object.keys(CRE).map(id=>{{try{{return [id,spriteCreature(id,{S}).toDataURL(),CRE[id].niv||0,CRE[id].fac||'',CRE[id].nom||id]}}catch(e){{return [id,null,0,'',String(e)]}}}})")
        await nav.close()
    n = 0
    for id, url, niv, fac, nom in r:
        if not url: print('  échec', id, nom); continue
        open(os.path.join(sortie, f'{fac or "neutre"}_{niv}_{id}.png'), 'wb').write(base64.b64decode(url.split(',')[1])); n += 1
    print(f'{n} créatures → {sortie}')
asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/bs-sprites', int(sys.argv[2]) if len(sys.argv) > 2 else 128))
