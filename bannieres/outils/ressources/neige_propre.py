"""21/12 (graphiste : neige « poivrée » de débris sombres et verts, répétés en tuile) : bouche les débris de jeu/tex3d/sol_neige.jpg
par inpainting (pixels < 72 % de la luminance locale, ou saturés et un peu sombres) et lisse le relief au même endroit dans sol_neige_n.jpg.
Usage : python3 neige_propre.py — UNE SEULE FOIS, juste après retouches_0212.py (réécrit les fichiers en place : un second passage repeint encore)"""
import cv2, numpy as np, os
J = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../jeu/tex3d')
im = cv2.imread(f'{J}/sol_neige.jpg'); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); loc = cv2.GaussianBlur(g, (0, 0), 12)
m = (g < loc * .72).astype(np.uint8) * 255; hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m |= ((hsv[..., 1] > 60) & (g < loc * .95)).astype(np.uint8) * 255
m = cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=2)
cv2.imwrite(f'{J}/sol_neige.jpg', cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA), [cv2.IMWRITE_JPEG_QUALITY, 90])
n = cv2.imread(f'{J}/sol_neige_n.jpg'); ms = cv2.resize(m, (n.shape[1], n.shape[0]), interpolation=cv2.INTER_AREA)
mb = np.clip(cv2.GaussianBlur(ms.astype(np.float32), (0, 0), 1.5) / 255. * 2, 0, 1)[..., None]
cv2.imwrite(f'{J}/sol_neige_n.jpg', (n * (1 - mb) + cv2.GaussianBlur(n, (0, 0), 4).astype(np.float32) * mb).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
print('débris bouchés :', round(m.mean() / 2.55, 2), '% des pixels')
