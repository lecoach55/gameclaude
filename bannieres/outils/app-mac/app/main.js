// Bannières & Sortilèges — application Mac (Electron). Charge le jeu construit (index.html à côté).
// Fluidité : GPU forcé (même sur liste noire), rendu jamais ralenti en arrière-plan, pas de limite d'images par seconde imposée par le navigateur.
//
// 02/12 — outils pour que Claude travaille sur le vrai Mac (dossier ~/Documents/claude_blender, déjà partagé avec Claude) :
// 1. MISE À JOUR SANS RÉINSTALLER : si ~/Documents/claude_blender/bannieres-app/index.html existe, c'est lui qui est
//    chargé (avec modeles.js à côté) au lieu de la version livrée dans l'application. Claude y dépose les nouvelles
//    versions ; l'application les recharge d'elle-même (ou par une commande « recharger »).
// 2. PILOTE : Claude dépose dans ~/Documents/claude_blender/pilote/ des fichiers <nom>.cmd.json ; l'application les
//    exécute dans la page du jeu et écrit <nom>.res.json (+ <nom>.png pour une capture d'écran). Commandes :
//    {"js": "code exécuté dans la page (peut être async, sa valeur est renvoyée)", "capture": true, "recharger": true,
//     "attendre": ms avant la capture}. Seul le contenu de la page du jeu est concerné : aucun accès au Mac lui-même.
//    Le journal de la console de la page va dans pilote/console.log (erreurs comprises).
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu');

const PARTAGE = path.join(os.homedir(), 'Documents', 'claude_blender');
const JEU_EXT = path.join(PARTAGE, 'bannieres-app');
const PILOTE = path.join(PARTAGE, 'pilote');
let win = null, signatureJeu = '';

function pageDuJeu() {
  const ext = path.join(JEU_EXT, 'index.html');
  try { if (fs.existsSync(ext)) {
    // modèles 3D absents de la mise à jour (cas courant : seul index.html a changé) : ceux de l'application servent
    const m = path.join(JEU_EXT, 'modeles.js'), mi = path.join(__dirname, 'modeles.js');
    if (!fs.existsSync(m) && fs.existsSync(mi)) fs.copyFileSync(mi, m);
    return ext; } } catch (e) {}
  return path.join(__dirname, 'index.html');
}
function signature(f) {
  try { const d = path.dirname(f); return ['index.html', 'modeles.js'].map(n => { try { const s = fs.statSync(path.join(d, n)); return n + s.size + ':' + s.mtimeMs; } catch (e) { return n; } }).join('|'); } catch (e) { return ''; }
}
function charger() {
  const f = pageDuJeu(); signatureJeu = signature(f);
  win.loadFile(f, { query: { app: '1' } });
  journal('page chargée : ' + f);
}
function journal(t) {
  try { fs.mkdirSync(PILOTE, { recursive: true }); fs.appendFileSync(path.join(PILOTE, 'console.log'), new Date().toISOString() + ' ' + t + '\n'); } catch (e) {}
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 640,
    title: 'Bannières & Sortilèges', backgroundColor: '#120c07',
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false }
  });
  charger();
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  const NIV = ['log', 'info', 'warn', 'erreur'];
  win.webContents.on('console-message', (e, niveau, message, ligne, source) => {
    journal('[' + (NIV[niveau] || niveau) + '] ' + message + (niveau >= 2 ? ' (' + path.basename(String(source || '')) + ':' + ligne + ')' : ''));
  });
  win.webContents.on('render-process-gone', (e, d) => journal('[plantage] ' + JSON.stringify(d)));
  win.on('closed', () => { win = null; });
}

// --- pilote : une commande à la fois, dossier relu chaque seconde ---
let occupe = false;
async function executer(nom) {
  const f = path.join(PILOTE, nom), base = nom.replace(/\.cmd\.json$/, '');
  let cmd = {}, res = { nom: base, debut: new Date().toISOString() };
  try { cmd = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { res.erreur = 'commande illisible : ' + e.message; }
  try { fs.renameSync(f, path.join(PILOTE, base + '.lu.json')); } catch (e) {}
  try {
    if (!win) throw new Error('fenêtre du jeu fermée');
    if (cmd.recharger) { charger(); await new Promise(r => win.webContents.once('did-finish-load', r)); res.recharge = true; }
    if (cmd.js) {
      const code = '(async()=>{' + (/\breturn\b/.test(cmd.js) ? cmd.js : 'return (' + cmd.js + ')') + '})()';
      const delai = cmd.delai || 120000;
      res.resultat = await Promise.race([win.webContents.executeJavaScript(code, true),
        new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé (' + delai + ' ms)')), delai))]);
    }
    if (cmd.attendre) await new Promise(r => setTimeout(r, cmd.attendre));
    if (cmd.capture) { const im = await win.webContents.capturePage(); fs.writeFileSync(path.join(PILOTE, base + '.png'), im.toPNG()); res.capture = base + '.png'; }
    res.ok = !res.erreur;
  } catch (e) { res.ok = false; res.erreur = String(e && e.message || e); }
  res.fin = new Date().toISOString();
  try { fs.writeFileSync(path.join(PILOTE, base + '.res.json'), JSON.stringify(res, null, 1)); } catch (e) {}
}
setInterval(async () => {
  if (occupe || !win) return; occupe = true;
  try {
    fs.mkdirSync(PILOTE, { recursive: true });
    const cmds = fs.readdirSync(PILOTE).filter(n => n.endsWith('.cmd.json')).sort();
    for (const n of cmds) await executer(n);
    // nouvelle version déposée par Claude : rechargement automatique (attend 3 s que la copie soit finie)
    const f = pageDuJeu(), sig = signature(f);
    if (sig !== signatureJeu) { await new Promise(r => setTimeout(r, 3000)); if (signature(f) === sig) { journal('nouvelle version détectée'); charger(); } }
  } catch (e) { journal('[pilote] ' + e.message); }
  occupe = false;
}, 1000);

const template = [
  { label: 'Bannières & Sortilèges', submenu: [{ role: 'about', label: 'À propos' }, { type: 'separator' }, { role: 'hide', label: 'Masquer' }, { role: 'hideOthers', label: 'Masquer les autres' }, { type: 'separator' }, { role: 'quit', label: 'Quitter' }] },
  { label: 'Édition', submenu: [{ role: 'undo', label: 'Annuler' }, { role: 'redo', label: 'Rétablir' }, { type: 'separator' }, { role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' }, { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }] },
  { label: 'Affichage', submenu: [{ label: 'Recharger le jeu', accelerator: 'CmdOrCtrl+R', click: () => win && charger() }, { type: 'separator' }, { role: 'togglefullscreen', label: 'Plein écran' }, { role: 'toggleDevTools', label: 'Outils de développement' }] },
  { label: 'Fenêtre', submenu: [{ role: 'minimize', label: 'Réduire' }, { role: 'close', label: 'Fermer' }] }
];
app.whenReady().then(() => { Menu.setApplicationMenu(Menu.buildFromTemplate(template)); createWindow(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
app.on('window-all-closed', () => app.quit());
