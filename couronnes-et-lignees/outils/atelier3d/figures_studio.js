// Figures à pied pour les scènes de Couronnes & Lignées : étend le studio de Bannières (mêmes personnages Mixamo de Valdragon).
// Copié dans le dossier préparé de Valdragon (T3D) par figures.py ; ne sert qu'à l'atelier, rien n'est chargé en jeu.
import {DEFS} from './bs_studio.js';
const hx = (f, o, lift) => ({f, o: Object.assign({s: 1, set: 'mx', gsat: .85, gdk: 1.2, gamt: .1}, o), lift: lift ?? .16});
Object.assign(DEFS, {
 cl_dame: hx('hx_ysolde', {recol: {h: .11, to: .97, w: .5, s: .55}, gdk: 1.0}, .1),
 cl_dame_b: hx('hx_ysolde', {recol: {h: .11, to: .62, w: .5, s: .45}, gdk: 1.0}, .1),
 cl_noble: hx('hx_aldric', {recol: {h: .75, to: .62, w: .14, s: 1.1}, gdk: 1.45, hide: /Helmet|Shield|Sword/i}, .2),
 cl_noble_r: hx('hx_aldric', {recol: {h: .75, to: .0, w: .14, s: 1.1}, gdk: 1.45, hide: /Helmet|Shield|Sword/i}, .2),
 cl_bourgeois: hx('hx_maelle', {recol: {h: .33, to: .08, w: .15, s: .7}, hide: /Bow|Quiver|Arrow/i}, .15),
 cl_bourgeoise: hx('hx_maelle', {recol: {h: .33, to: .55, w: .15, s: .6}, hue: .1, hide: /Bow|Quiver|Arrow/i}, .15),
 cl_pretre: hx('hx_cult', {recol: {h: 0, to: .12, w: .16, s: .12}, gdk: .7, gsat: .5}, .14),
 cl_paysan: hx('hx_brute', {s: .6, hue: .05, gsat: .45, gdk: 1.25, gamt: .18, ghc: .2}, .15),
});
