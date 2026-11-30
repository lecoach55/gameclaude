# Suie au sol de la forge : masque d'opacité tiré des coulures ambientCG Leaking001/003/005 (CC0), en tache radiale irrégulière.
# usage (depuis valdragon/jeu) : python3 ../outils/ressources/suie_tex.py  -> tex/soot_a.jpg (256², niveaux de gris = opacité)
# Sources : /home/claude/assets/acg/LeakingXXX (curl -L -A valdragon-asset-tool/1.0 "https://ambientcg.com/get?file=Leaking001_1K-JPG.zip")
import numpy as np
from PIL import Image
ACG='/home/claude/assets/acg';N=256
r=np.random.default_rng(7);A=np.zeros((N,N),np.float32)
yy,xx=np.mgrid[0:N,0:N]/(N-1)*2-1
for k,nm in enumerate(['Leaking001','Leaking003','Leaking005','Leaking003']):
    im=Image.open(f'{ACG}/{nm}/{nm}_1K-JPG_Opacity.jpg').convert('L').rotate(k*90+r.integers(-20,20),resample=Image.BILINEAR)
    a=np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255
    A=np.maximum(A,a*(.55+.45*r.random()))
ang=np.arctan2(yy,xx);rad=np.hypot(xx,yy)*(1+.18*np.sin(ang*3+1.3)+.1*np.sin(ang*7))
fall=np.clip((1-rad)/.55,0,1)**1.4
from PIL import ImageFilter
A=np.asarray(Image.fromarray((A*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)),np.float32)/255
m=np.clip((A*.8+.45)*fall*1.15,0,1)
Image.fromarray((m*255).astype(np.uint8)).save('tex/soot_a.jpg',quality=80,optimize=True)
print('tex/soot_a.jpg',m.mean())
