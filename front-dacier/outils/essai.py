"""Essai rapide dans Chromium : accueil, bataille rapide (déploiement, combat), campagne. Captures dans /tmp/fda_essai.
   python3 outils/essai.py [dossier_jeu|page.html] [secondes_combat]"""
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'outils-communs'))
import atelier
from playwright.async_api import async_playwright
CIBLE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'jeu')
SEC = float(sys.argv[2]) if len(sys.argv) > 2 else 25
OUT = '/tmp/fda_essai'; os.makedirs(OUT, exist_ok=True)
async def main():
    if CIBLE.endswith('.html'): d, f = os.path.dirname(os.path.abspath(CIBLE)), os.path.basename(CIBLE)
    else: d, f = os.path.abspath(CIBLE), 'index.html'
    base = atelier.serveur(d, int(os.environ.get('PORT', 8851)))
    erreurs = []
    async with async_playwright() as p:
        nav = await atelier.navigateur(p)
        pg = await atelier.page(nav, base + '/' + f + os.environ.get('HASH',''), int(os.environ.get('LARG',1280)), int(os.environ.get('HAUT',800)), tactile=bool(os.environ.get('TACTILE')))
        pg.on('pageerror', lambda e: erreurs.append('ERREUR ' + str(e)))
        pg.on('console', lambda m: m.type == 'error' and erreurs.append('console ' + m.text[:200]))
        await pg.wait_for_timeout(2500); await pg.screenshot(path=OUT + '/1_accueil.jpg', quality=80)
        await pg.click('#bRapide'); await pg.wait_for_timeout(9000)
        await pg.screenshot(path=OUT + '/2_deploiement.jpg', quality=80)
        # commandes à la souris : clic sur la carte d'unité (chars), clic droit 300 m devant
        await pg.click('#cartesUnites .ucarte:nth-child(6)')
        pos = await pg.evaluate("()=>{const R=FDA.RB.etat();const U=R.sel[0];const c=FDA.centre(U);const p=FDA.RB.ecran(c.x,FDA.hauteur(R.B,c.x,c.z-250),c.z-250);return {x:p.x,y:p.y,t:U.t,z0:c.z}}")
        await pg.mouse.click(pos['x'], pos['y'], button='right'); await pg.wait_for_timeout(300)
        dep = await pg.evaluate("()=>{const R=FDA.RB.etat();const c=FDA.centre(R.sel[0]);return c.z}")
        print('déploiement par clic droit :', pos['t'], round(pos['z0']), '→', round(dep), 'OK' if dep < pos['z0'] - 100 else 'ÉCHEC')
        await pg.click('#bGo'); await pg.wait_for_timeout(300)
        pos = await pg.evaluate("()=>{const R=FDA.RB.etat();const U=R.sel[0];const c=FDA.centre(U);const p=FDA.RB.ecran(c.x+120,FDA.hauteur(R.B,c.x+120,c.z-200),c.z-200);return {x:p.x,y:p.y}}")
        await pg.mouse.click(pos['x'], pos['y'], button='right'); await pg.wait_for_timeout(300)
        o = await pg.evaluate("()=>FDA.RB.etat().sel[0].ordre.k")
        print('ordre de marche :', o, 'OK' if o == 'aller' else 'ÉCHEC')
        await pg.click('#bV4')
        await pg.wait_for_timeout(int(SEC * 1000))
        await pg.screenshot(path=OUT + '/3_combat.jpg', quality=80)
        # vue rapprochée sur le front
        await pg.evaluate("()=>{const R=FDA.RB.etat();const U=R.B.unites.find(u=>u.camp==='att'&&FDA.vivants(u)&&u.t==='char')||R.B.unites[0];const c=FDA.centre(U);R.cible.set(c.x,0,c.z);R.dist=180;R.tang=.6}")
        await pg.wait_for_timeout(2500); await pg.screenshot(path=OUT + '/4_zoom.jpg', quality=80)
        st = await pg.evaluate("()=>{const R=FDA.RB.etat();return R?{t:R.B.t,fin:R.B.fin,vivants:R.B.unites.map(u=>u.camp+u.t+':'+FDA.vivants(u)).join(' ')}:null}")
        print('bataille', st)
        await pg.evaluate("()=>{FDA.RB.fermer();}")
        await pg.goto(base + '/' + f); await pg.wait_for_timeout(1500)
        await pg.click('#bNouvelle'); await pg.click('#bLancer'); await pg.wait_for_timeout(6000)
        if await pg.evaluate("()=>document.querySelector('#modal').classList.contains('on')"): await pg.click('#modal button')
        await pg.screenshot(path=OUT + '/5_campagne.jpg', quality=80)
        await pg.click('#bFinTour'); await pg.wait_for_timeout(5000)
        await pg.screenshot(path=OUT + '/6_tour2.jpg', quality=80)
        print('erreurs', len(erreurs)); [print(' ', e) for e in erreurs[:15]]
        await nav.close()
asyncio.run(main())
