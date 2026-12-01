#!/usr/bin/env python3
"""Exporte chaque créature de Bannières telle que le jeu la dessine (spriteCreature, 128 px, fond transparent) dans un dossier,
pour outils-communs/lisibilite.py. Usage : python3 bannieres/outils/sprites_export.py [sortie=/tmp/bs-sprites] [taille=128] [terrain]
Avec un terrain (lave, terre…) : contre-jour du combat (HALO_TER) dessiné derrière, comme en combat sur ce sol."""
import asyncio, base64, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../outils-communs'))
from atelier import serveur, ARGS
from routes import brancher
from playwright.async_api import async_playwright
JEU = os.path.abspath(os.path.join(os.path.dirname(__file__), '../jeu'))
# même cadrage que spriteCreature (sprites.js), avec le contre-jour du terrain derrière la créature
HALO = "((S,ter)=>{const c0=spriteCreature(id,S);const H=HALO_TER[ter];if(!a3d(id)||!H||Math.abs(lumCre(id)-H[2])>=H[3])return c0;const c=mkC(S,S),g=c.getContext('2d');const D=SPR3D[id];let ppu=S*.62/1.7;const [im,sx,sy,sw,sh]=cadre3D(id,'idle',0);const e0=ppu/D.pxu;const larg=Math.max(D.ax,sw-D.ax)*2*e0,haut=D.ay*e0;ppu*=Math.min(1,S*.98/larg,S*.86/haut);dessinerHalo3D(g,id,'idle',0,S*.5,S*.896,ppu,false,HALO_TER[ter][0],HALO_TER[ter][1]);g.drawImage(c0,0,0);return c})(%d,'%s')"
TER = sys.argv[3] if len(sys.argv) > 3 else ''
async def main(sortie, S):
    os.makedirs(sortie, exist_ok=True); b = serveur(JEU, 8951)
    async with async_playwright() as p:
        nav = await p.chromium.launch(args=ARGS); pg = await nav.new_page(viewport={'width': 1280, 'height': 800}); await brancher(pg)
        await pg.goto(b + 'index.html?graine=7&taille=54&v3d=0')
        await pg.wait_for_function("typeof CRE!=='undefined'&&typeof spriteCreature==='function'&&typeof IMG3D!=='undefined'&&Object.values(IMG3D).length>0&&Object.values(IMG3D).every(i=>i.complete&&i.naturalWidth)", timeout=120000, polling=500)
        js = HALO % (S, TER) if TER else f"spriteCreature(id,{S})"
        r = await pg.evaluate(f"()=>Object.keys(CRE).map(id=>{{try{{return [id,({js}).toDataURL(),CRE[id].niv||0,CRE[id].fac||'',CRE[id].nom||id]}}catch(e){{return [id,null,0,'',String(e)]}}}})")
        await nav.close()
    n = 0
    for id, url, niv, fac, nom in r:
        if not url: print('  échec', id, nom); continue
        open(os.path.join(sortie, f'{fac or "neutre"}_{niv}_{id}.png'), 'wb').write(base64.b64decode(url.split(',')[1])); n += 1
    print(f'{n} créatures → {sortie}')
asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/bs-sprites', int(sys.argv[2]) if len(sys.argv) > 2 else 128))
