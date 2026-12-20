import numpy as np, sys
from PIL import Image
import colorsys
def masque(im):
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255
    r,g,b,al=a[...,0],a[...,1],a[...,2],a[...,3]
    mx=np.max(a[...,:3],axis=2);mn=np.min(a[...,:3],axis=2);s=(mx-mn)/(mx+1e-6)
    h=np.zeros_like(mx);d=mx-mn+1e-6
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    m=(al>.5)&(h>28)&(h<52)&(s>.22)&(s<.55)&(mx>.55)
    return m
if __name__=='__main__':
    for n in sys.argv[1:]:
        im=Image.open(f'/home/claude/gameclaude/bannieres/jeu/imp/{n}.webp');m=masque(im)
        v=np.asarray(im.convert('RGB')).copy();v[m]=[255,0,255];Image.fromarray(v).save(f'{n}_m.png');print(n,m.sum())
