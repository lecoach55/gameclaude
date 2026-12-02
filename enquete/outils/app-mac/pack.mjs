// Fabrique « Ecluse 3.app » pour Mac Intel (x64). Nom 100 % ASCII : un nom accentué faisait planter Electron au lancement (leçon de Président de Club).
import { packager } from '@electron/packager';
const p = await packager({ dir: './app', name: 'Ecluse 3', executableName: 'Ecluse 3', platform: 'darwin', arch: 'x64', icon: './icon.icns', out: './dist', overwrite: true,
  appBundleId: 'fr.lecoach55.ecluse3', appCategoryType: 'public.app-category.role-playing-games', electronVersion: '33.2.1', appVersion: process.env.VERSION || '5.9.0',
  appCopyright: 'Écluse n°3', extendInfo: { CFBundleDisplayName: 'Écluse n°3', LSMinimumSystemVersion: '11.0', NSHighResolutionCapable: true } });
console.log(p);
