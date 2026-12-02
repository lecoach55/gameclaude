// Fabrique l'application Mac (Intel) : node pack.mjs  → dist/Bannieres-darwin-x64/Bannieres.app
// Le jeu est construit pour l'application (APP=1 : créatures 3D en direct, cre3d.js + outils/cre3d/modeles) dans
// app/index.html avant l'emballage ; cre3d.js est reconstruit d'abord.
import { packager } from '@electron/packager';
import { execSync } from 'child_process';
import fs from 'fs';
execSync('node build.mjs', { cwd: '../cre3d', stdio: 'inherit' });
execSync('python3 build.py ' + JSON.stringify(fs.realpathSync('.') + '/app/index.html'), { cwd: '../../jeu', stdio: 'inherit', env: { ...process.env, APP: '1', APP_SEPARE: '1' } });   // index.html + modeles.js
const p = await packager({ dir: './app', name: 'Bannieres', executableName: 'Bannieres', platform: 'darwin', arch: ['x64'], icon: fs.existsSync('./icon.icns') ? './icon.icns' : undefined, out: './dist', overwrite: true, appBundleId: 'fr.victor.bannieres', appCategoryType: 'public.app-category.strategy-games', electronVersion: '33.2.1', appVersion: '1.0.0', appCopyright: 'Bannières & Sortilèges', extendInfo: { CFBundleDisplayName: 'Bannières & Sortilèges', LSMinimumSystemVersion: '11.0' } });
console.log(p);
