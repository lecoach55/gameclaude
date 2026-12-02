// Écluse n°3 pour Mac : une fenêtre qui charge le jeu (page autonome, hors ligne).
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.setName('Ecluse 3');
function fenetre() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 980, minHeight: 640,
    title: 'Écluse n°3', backgroundColor: '#0f0d0c', show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false }
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}
const menu = [
  { label: 'Écluse n°3', submenu: [{ role: 'about', label: 'À propos d\'Écluse n°3' }, { type: 'separator' }, { role: 'hide', label: 'Masquer' }, { role: 'hideOthers', label: 'Masquer les autres' }, { type: 'separator' }, { role: 'quit', label: 'Quitter' }] },
  { label: 'Édition', submenu: [{ role: 'undo', label: 'Annuler' }, { role: 'redo', label: 'Rétablir' }, { type: 'separator' }, { role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' }, { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }] },
  { label: 'Affichage', submenu: [{ role: 'togglefullscreen', label: 'Plein écran' }, { type: 'separator' }, { role: 'resetZoom', label: 'Taille réelle' }, { role: 'zoomIn', label: 'Zoom avant' }, { role: 'zoomOut', label: 'Zoom arrière' }] },
  { label: 'Fenêtre', submenu: [{ role: 'minimize', label: 'Réduire' }, { role: 'close', label: 'Fermer' }] }
];
app.whenReady().then(() => { Menu.setApplicationMenu(Menu.buildFromTemplate(menu)); fenetre(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) fenetre(); }); });
app.on('window-all-closed', () => app.quit());
