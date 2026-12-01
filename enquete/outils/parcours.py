"""Robot qui joue Écluse n°3 à travers l'interface (vrais clics sur les zones et les options).
1) parcours scénarisé jusqu'à la meilleure fin (dés forcés à la réussite) ; 2) sauvegarde : rechargement en cours de partie ;
3) singe : clics au hasard avec de vrais dés, plusieurs graines, jusqu'à une fin ou N actions.
Usage : python3 outils/parcours.py [page.html] [--singe 6] [--pas 400] [--ecran 1280x800]
Code 1 si erreur JS, nœud absent, blocage ou fin non atteinte.
"""
import sys, os, asyncio, json, random, argparse
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser()
ap.add_argument('page', nargs='?', default=os.path.join(os.path.dirname(__file__), '..', 'build', 'ecluse3.html'))
ap.add_argument('--singe', type=int, default=6)
ap.add_argument('--pas', type=int, default=500)
ap.add_argument('--ecran', default='1280x800')
ap.add_argument('--captures', default='/tmp/parcours')
A = ap.parse_args()
PAGE = 'file://' + os.path.abspath(A.page)
W, H = map(int, A.ecran.split('x'))
os.makedirs(A.captures, exist_ok=True)

ROUTE = [  # (zone | 'opt:texte' | 'btn:#id')
    'opt:Je suis', 'opt:Se lever', 'opt:Regarder autour',
    'zone:armoire', 'opt:Prendre l\'imperméable', 'opt:Revenir', 'opt?:Prendre l\'argent', 'opt?:Revenir', 'opt:Refermer',
    'zone:cravate', 'opt:La mettre', 'opt:Revenir',
    'zone:porte',
    'zone:odile', 'opt:Qui est mort', 'opt:Revenir', 'opt:Quelle note', 'opt:Je paierai', 'opt:hier soir ?', 'opt:Revenir', 'opt:éloigner',
    'zone:sortie_quai2', 'opt:…', 'opt:Je ne me souviens', 'opt:Allons voir le corps', 'opt:Sortir sur le quai',
    'zone:corps', 'opt:Soulever', 'opt:Examiner la bouche', 'opt:Continuer', 'opt:Examiner le visage', 'opt:Continuer',
    'opt:Fouiller', 'opt:Continuer', 'opt:Regarder sa montre', 'opt:Continuer', 'opt:Rabattre',
    'zone:passerelle', 'opt:Examiner la chaîne', 'opt:Revenir', 'opt:Reconstituer', 'opt:Revenir', 'opt:Revenir',
    'zone:cabestan', 'opt:Examiner la manivelle', 'opt:Revenir', 'opt:Revenir',
    'zone:sas', 'opt:Regarder les murs', 'opt:Revenir', 'opt:Revenir',
    'zone:vers_piquet', 'zone:lulu', 'opt:étais où', 'opt:Revenir', 'opt:Qui tient', 'opt:Revenir', 'opt:Dis-moi', 'opt:Je comprends', 'opt:Le laisser',
    'zone:vers_ecluse', 'zone:cabane', 'opt:Frapper', 'opt:Je peux entrer', 'opt:Regarder la pièce', 'zone:photo', 'opt:…', 'zone:gants', 'opt:Les prendre', 'opt:Les reposer',
    'zone:poele', 'opt:Sortir les pages', 'opt?:Plier', 'opt?:Souffler', 'zone:lit', 'opt:Toucher le châle', 'opt:Le reposer', 'zone:sortie',
    'btn:#iris-hud', 'opt:Faisons le point', 'opt:Commencer', 'opt:Noyé, et vivant', 'opt:Continuer', 'opt:À 1 h 47',
    'opt:Passons', 'opt:Passons', 'opt:La chaîne de sécurité', 'opt:Le sas a été vidé',
    'opt:La manivelle', 'opt:Continuer', 'opt:Les gants', 'opt:Continuer', 'opt:Lulu a vu', 'opt:Continuer', 'opt:Son châle', 'opt:Continuer', 'opt:C\'est tout pour ce point',
    'opt:Le fils de Marthe', 'opt:Continuer', 'opt:Leduc savait', 'opt:Continuer', 'opt:C\'est tout.',
    'opt:Aller frapper chez Marthe. Ensemble', 'opt:faire publier',
]


async def nouvelle(pg, des=None):
    await pg.goto(PAGE)
    await pg.evaluate('localStorage.clear()')
    await pg.goto(PAGE)
    await pg.wait_for_selector('#t-neuf')
    if des is not None:
        await pg.evaluate('v=>{window.__jeu.hasard.r=()=>v}', des)
    await pg.click('#t-neuf'); await pg.click('#c-go')
    await pg.wait_for_timeout(300)


async def clic_option(pg, texte, facultatif=False):
    for _ in range(12 if facultatif else 40):
        bts = pg.locator('#choix button.opt:not([disabled])')
        n = await bts.count()
        for k in range(n):
            t = await bts.nth(k).inner_text()
            if texte in t:
                await bts.nth(k).click()
                await pg.wait_for_timeout(60)
                return True
        await pg.wait_for_timeout(100)
    if facultatif:
        return False
    opts = await pg.locator('#choix').inner_text()
    raise RuntimeError('option introuvable « %s » parmi : %s' % (texte, opts.replace('\n', ' | ')[:400]))


async def scenario(pg, err):
    await nouvelle(pg, .999)
    for k, pas in enumerate(ROUTE):
        typ, x = pas.split(':', 1)
        if typ == 'zone':
            await pg.wait_for_selector('[data-zone="%s"]' % x, timeout=5000)
            await pg.click('[data-zone="%s"]' % x, force=True)
            await pg.wait_for_timeout(80)
        elif typ == 'btn':
            await pg.click(x); await pg.wait_for_timeout(80)
        else:
            await clic_option(pg, x, typ == 'opt?')
        if k in (3, 21, 30, 70, 74, 85, 92):
            await pg.screenshot(path=os.path.join(A.captures, 'route_%02d.png' % k))
    await pg.wait_for_timeout(1500)
    fin = await pg.evaluate('window.__jeu.G.fin')
    ind = await pg.evaluate('Object.keys(window.__jeu.G.ind).length')
    await pg.screenshot(path=os.path.join(A.captures, 'route_fin.png'))
    return fin, ind


async def sauvegarde(pg):
    await nouvelle(pg, .999)
    for pas in ROUTE[:22]:
        typ, x = pas.split(':', 1)
        if typ == 'zone':
            await pg.click('[data-zone="%s"]' % x, force=True); await pg.wait_for_timeout(60)
        else:
            await clic_option(pg, x, typ == 'opt?')
    avant = await pg.evaluate('JSON.stringify(window.__jeu.G)')
    await pg.reload(); await pg.wait_for_selector('#t-cont')
    await pg.click('#t-cont'); await pg.wait_for_timeout(300)
    apres = await pg.evaluate('JSON.stringify(window.__jeu.G)')
    a, b = json.loads(avant), json.loads(apres)
    for d in (a, b):
        d.pop('fil', None)
    return a == b, len(json.loads(avant)['fil'])


async def singe(pg, graine, err):
    rng = random.Random(graine)
    await nouvelle(pg)
    await pg.evaluate('g=>{let s=g;window.__jeu.hasard.r=()=>{s=(s*16807)%2147483647;return s/2147483647}}', graine * 7919 + 1)
    vus, bloque = set(), 0
    for n in range(A.pas):
        if await pg.evaluate('!!window.__jeu.G.fin'):
            return n, await pg.evaluate('window.__jeu.G.fin'), len(vus)
        if await pg.locator('.fond').count():
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(50)
            if await pg.locator('.fond').count():
                return n, 'fenêtre bloquante', len(vus)
        if await pg.evaluate('window.__jeu.G.pv<=1||window.__jeu.G.mo<=1') and await pg.locator('#soins button').count():
            await pg.locator('#soins button').first.click()
        opts = pg.locator('#choix button.opt:not([disabled])')
        k = await opts.count()
        if k:
            await opts.nth(rng.randrange(k)).click(); await pg.wait_for_timeout(30)
            vus.add(await pg.evaluate('window.__jeu.G.dial&&window.__jeu.G.dial.id'))
            bloque = 0
            continue
        if await pg.evaluate('!!window.__jeu.G.dial'):
            await pg.wait_for_timeout(500); bloque += 1
            if bloque > 6:
                err.append('graine %d : dialogue sans option (%s)' % (graine, await pg.evaluate('window.__jeu.G.dial.id')))
                return n, 'bloqué', len(vus)
            continue
        zs = pg.locator('#zones button')
        z = await zs.count()
        if not z:
            err.append('graine %d : aucun point cliquable' % graine); return n, 'bloqué', len(vus)
        # de temps en temps : fiche / grenier (dépenser des points, réfléchir)
        r = rng.random()
        if r < .04:
            await pg.keyboard.press('t'); await pg.wait_for_timeout(50)
            b = pg.locator('.modal button[data-r]:not([disabled])')
            if await b.count(): await b.first.click()
            await pg.keyboard.press('Escape')
        elif r < .07:
            await pg.keyboard.press('c'); await pg.wait_for_timeout(50)
            b = pg.locator('.modal button[data-k]')
            if await b.count(): await b.nth(rng.randrange(await b.count())).click()
            await pg.keyboard.press('Escape')
        elif r < .12 and await pg.locator('#iris-hud:not([hidden])').count():
            await pg.click('#iris-hud')
        else:
            await zs.nth(rng.randrange(z)).click(force=True)
        await pg.wait_for_timeout(30)
    return A.pas, await pg.evaluate('window.__jeu.G.fin') or 'en cours (jour %d)' % await pg.evaluate('window.__jeu.G.j'), len(vus)


async def main():
    err = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': W, 'height': H})
        pg.on('pageerror', lambda e: err.append('JS : ' + str(e)))
        pg.on('console', lambda m: (m.type == 'error') and err.append('console : ' + m.text))
        fin, ind = await scenario(pg, err)
        print('scénario : fin =', fin, '| indices =', ind)
        if fin != 'publie':
            err.append('scénario : fin attendue « publie », obtenu %s' % fin)
        ok, nfil = await sauvegarde(pg)
        print('sauvegarde : rechargement identique =', ok, '(fil de %d lignes)' % nfil)
        if not ok:
            err.append('sauvegarde : état différent après rechargement')
        for g in range(1, A.singe + 1):
            n, etat, vus = await singe(pg, g, err)
            print('singe graine %d : %d actions → %s (%d nœuds vus)' % (g, n, etat, vus))
        await b.close()
    for e in err:
        print('  ERREUR', e)
    print('OK' if not err else '%d erreur(s)' % len(err))
    sys.exit(1 if err else 0)

asyncio.run(main())
