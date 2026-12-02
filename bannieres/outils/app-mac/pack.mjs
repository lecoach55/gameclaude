// Fabrique l'application Mac (Intel) : node pack.mjs  → dist/Bannieres-darwin-x64/Bannieres.app
// Le jeu construit (bannieres/build/bannieres.html) est copié dans app/index.html avant l'emballage.
import { packager } from '@electron/packager';
import fs from 'fs';
fs.copyFileSync('../../build/bannieres.html', './app/index.html');
const p = await packager({ dir: './app', name: 'Bannieres', executableName: 'Bannieres', platform: 'darwin', arch: ['x64'], icon: fs.existsSync('./icon.icns') ? './icon.icns' : undefined, out: './dist', overwrite: true, appBundleId: 'fr.victor.bannieres', appCategoryType: 'public.app-category.strategy-games', electronVersion: '33.2.1', appVersion: '1.0.0', appCopyright: 'Bannières & Sortilèges', extendInfo: { CFBundleDisplayName: 'Bannières & Sortilèges', LSMinimumSystemVersion: '11.0' } });
console.log(p);
