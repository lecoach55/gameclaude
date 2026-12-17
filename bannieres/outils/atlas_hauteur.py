# 17/12 : hauteur de l’atlas des imposteurs « h » (doit rester ≤ 4096 : au-delà, texture 2048×8192, fluidité −14 % sur le Mac et risque d’écran noir sur téléphone). Usage : python3 outils/atlas_hauteur.py <révision git de comparaison> (depuis bannieres/)
import json,sys,math,subprocess,io
from PIL import Image
def H(J,get):
    ks=[k for k in J if k.endswith('_h')];W=2048;x=y=lh=0
    for k in ks:
        try: w,h=get(k)
        except Exception: continue
        if x+w>W: x=0;y+=lh+2;lh=0
        x+=w+2;lh=max(lh,h)
    return y+lh, 2**math.ceil(math.log2(y+lh+2))
J=json.load(open('jeu/imp/imp.json'))
print('maintenant',H(J,lambda k:Image.open(f'jeu/imp/{k}.webp').size))
rev=sys.argv[1]
J0=json.loads(subprocess.check_output(['git','show',f'{rev}:bannieres/jeu/imp/imp.json']))
def g(k): return Image.open(io.BytesIO(subprocess.check_output(['git','show',f'{rev}:bannieres/jeu/imp/{k}.webp'],stderr=subprocess.DEVNULL))).size
print(rev,H(J0,g))
