// Construit jeu/cre3d.js (créatures 3D en direct, pour l'application) : node build.mjs
// 'three' → THREE global de la page (jeu/lib/three.js) ; addons de three 0.160 (node_modules de Valdragon) ;
// (esbuild pris dans les node_modules de Valdragon).
import {build} from '../../../valdragon/jeu/node_modules/esbuild/lib/main.js';
import path from 'path'; import {fileURLToPath} from 'url';
const ICI = path.dirname(fileURLToPath(import.meta.url));
const VD = path.join(ICI, '../../../valdragon/jeu'), ADD = path.join(VD, 'node_modules/three/examples/jsm');
const plugin = {name: 'bannieres', setup(b) {
  b.onResolve({filter: /^three$/}, () => ({path: 'three', namespace: 'shim'}));
  b.onLoad({filter: /.*/, namespace: 'shim'}, () => ({contents: 'module.exports = window.THREE;', loader: 'js'}));
  b.onResolve({filter: /^three\/addons\//}, a => ({path: path.join(ADD, a.path.slice('three/addons/'.length))}));
}};
await build({entryPoints: [path.join(ICI, 'entry.js')], bundle: true, format: 'iife', minify: true, outfile: path.join(ICI, '../../jeu/cre3d.js'), plugins: [plugin], logLevel: 'warning', legalComments: 'none'});
console.log('jeu/cre3d.js construit');
