"""07/12 : bande d'horizon des combats (référence Heroes III : montagnes au loin en haut du champ de bataille).
Source : HDRI Poly Haven « alps_field » (CC0), JPG tonemappé 8k (téléchargé dans /home/claude/assets/hdri).
Garde la chaîne de montagnes (avant le soleil), remplace le ciel par du magenta pur (clé : le jeu le rend transparent
et peint son propre ciel), écrit jeu/tex3d/horizon.jpg (2048 px).  usage : python3 horizon.py [source.jpg]"""
import sys,os,numpy as np
from PIL import Image,ImageFilter,ImageEnhance
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/assets/hdri/alps_field.jpg'
im=Image.open(src).convert('RGB')
b=im.crop((700,1080,4700,1990)).resize((2048,466),Image.LANCZOS)
b=ImageEnhance.Color(b).enhance(.85)
a=np.asarray(b).astype(np.float32)/255;h,w=a.shape[:2]
lum=a.mean(2);bl=a[...,2]-a[...,0]
# terrain = sombre ou pas bleu ; on cherche par colonne la première ligne de terrain (ligne de crête), lissée
ter=((lum<.62)&(bl<.2))|(a[...,1]>a[...,2]+.01)|(lum<.45)
from scipy.ndimage import binary_opening
ter=binary_opening(ter,np.ones((5,5)))
crete=np.array([np.argmax(ter[:,x]) if ter[:,x].any() else h for x in range(w)],np.float32)
k=9;crete=np.convolve(np.pad(crete,(k,k),mode='edge'),np.ones(2*k+1)/(2*k+1),mode='valid')
yy=np.arange(h)[:,None];ciel=(yy<crete[None,:]+1.5).astype(np.float32)  # coupe franche (le fondu laissait un liseré rose)
out=a*(1-ciel[...,None])+np.array([1,0,1])*ciel[...,None]
dst=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jeu/tex3d/horizon.jpg')
Image.fromarray((out*255).astype(np.uint8)).save(dst,quality=90,optimize=True);print(dst,os.path.getsize(dst))
