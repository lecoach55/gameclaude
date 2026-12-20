# 20/12 : vitres sombres à croisillons à la place des panneaux beiges des maisons à colombages (images mv_col_*). Usage : python3 vitres_maisons.py mv_col_a … (lit jeu/imp, écrit <nom>_v.webp dans le dossier courant)
import numpy as np, sys, os
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from vitres_masque import masque
def fenetres(im):
    m=masque(im); m=nd.binary_closing(m,iterations=1)
    lab,n=nd.label(m); keep=np.zeros_like(m)
    for i,sl in enumerate(nd.find_objects(lab),1):
        comp=lab[sl]==i; area=comp.sum(); bh,bw=comp.shape
        if area<25 or area>2500: continue
        if comp.sum()/(bh*bw)<.72: continue
        if max(bh,bw)/max(1,min(bh,bw))>3.2: continue
        keep[sl]|=comp
    return nd.binary_dilation(keep,iterations=1)&(np.asarray(im.convert('RGBA'))[...,3]>128)
def vitrer(im):
    k=fenetres(im); a=np.asarray(im.convert('RGBA')).astype(np.float32)
    ys,xs=np.nonzero(k)
    # verre sombre : brun-gris très foncé, léger reflet du ciel en haut de chaque vitre
    lab,n=nd.label(k)
    out=a.copy()
    for i,sl in enumerate(nd.find_objects(lab),1):
        comp=lab[sl]==i; bh=comp.shape[0]
        yy=np.linspace(0,1,bh)[:,None]*np.ones((1,comp.shape[1]))
        base=np.array([56,52,48],np.float32); refl=np.array([128,138,150],np.float32)
        t=np.clip(1-yy*1.8,0,1)[...,None]*.6
        col=base*(1-t)+refl*t
        # croisillon : une barre verticale et une horizontale sombres au milieu
        cx=comp.shape[1]//2; cy=bh//2
        col[:,max(0,cx-0):cx+1]=[20,17,15]; col[max(0,cy-0):cy+1,:]=[20,17,15]
        reg=out[sl]; reg[...,:3]=np.where(comp[...,None],col,reg[...,:3]); out[sl]=reg
    return Image.fromarray(out.clip(0,255).astype(np.uint8),'RGBA'),k.sum()
if __name__=='__main__':
    for n in sys.argv[1:]:
        im=Image.open(f'/home/claude/gameclaude/bannieres/jeu/imp/{n}.webp');o,c=vitrer(im);o.save(f'{n}_v.webp',quality=90);print(n,c)
