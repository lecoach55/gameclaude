// Écluse n°3 — l'enquête : personnages, lieux, dialogues.
// Lignes : "qui|texte" (qui = personnage, compétence ou narr) ; "?comp:diff|texte" = test passif (affiché s'il réussit) ;
// {si:'expr', l:'…'} = ligne conditionnelle. Options : {t, go, si, fx, chk:{c, d, rouge, ok, ko, mod:[[expr, val, libellé]]}, une}.
// Expressions : f.drapeau, i('indice'), h (minutes depuis minuit), j (jour), c('comp'), o('objet'), pv, mo, r (réals).
'use strict';
const PERSOS = {
  toi: { nom: 'Toi' }, narr: { nom: '' },
  iris: { nom: 'Lt Iris Vannier', portrait: 'iris' },
  odile: { nom: 'Odile Ferrand', portrait: 'odile' },
  lulu: { nom: 'Lulu', portrait: 'lulu' },
  morel: { nom: 'Bastien Morel', portrait: 'morel' },
  castagne: { nom: 'Hélène Castagne', portrait: 'castagne' },
  marthe: { nom: 'Marthe Kerjean', portrait: 'marthe' },
  simone: { nom: 'Simone Arnaud', portrait: 'simone' },
  corps: { nom: 'Le noyé' }, ecluse: { nom: 'L\'Écluse n°3' }, grevistes: { nom: 'Les grévistes' }, miroir: { nom: 'Le reflet' }, vigile: { nom: 'Un vigile' },
};

const INDICES = {
  noyade:     { t: 'Mort par noyade', d: 'Écume aux lèvres, eau dans les poumons : Leduc était vivant en tombant à l\'eau.' },
  ecchymoses: { t: 'Les coups de la veille', d: 'Des bleus sur les côtes et la mâchoire. Des coups de poing, pas mortels, donnés avant la mort.' },
  montre:     { t: 'Montre arrêtée à 1 h 47', d: 'La montre de Leduc s\'est arrêtée quand l\'eau y est entrée : 1 h 47.' },
  chaine:     { t: 'La chaîne décrochée', d: 'La chaîne de sécurité de la passerelle n\'est pas cassée : on l\'a décrochée, de l\'intérieur du crochet.' },
  sas_nuit:   { t: 'Un éclusage en pleine nuit', d: 'Ligne d\'eau fraîche sur les bajoyers : le sas a été rempli puis vidé cette nuit, alors qu\'aucun bateau n\'est passé.' },
  graisse:    { t: 'Graisse fraîche sur la manivelle', d: 'La manivelle du cabestan aval est luisante de graisse neuve. Quelqu\'un l\'a manœuvrée et graissée récemment.' },
  gants_gras: { t: 'Les gants de Marthe', d: 'Des gants de laine raidis par la même graisse noire, qui sèchent près du poêle de l\'éclusière.' },
  lumiere:    { t: 'Une lumière à deux heures', d: 'Lulu a vu une lampe dans la cabane de l\'éclusière vers deux heures, et une silhouette en châle au cabestan.' },
  rapport:    { t: 'Le rapport disparu', d: 'Leduc avait un dossier avec lui au bar, vers minuit. Sa sacoche, retrouvée vide.' },
  enveloppe:  { t: 'L\'enveloppe de la Compagnie', d: 'Castagne a remis une enveloppe à Leduc au bar à minuit et demi. De l\'argent, contre un silence.' },
  alibi_castagne: { t: 'Castagne était enfermée', d: 'Odile ferme la porte de la pension à une heure. Castagne est montée à 1 h et n\'avait pas la clef.' },
  alibi_morel: { t: 'L\'assemblée des dockers', d: 'Morel présidait l\'assemblée jusqu\'à 1 h 30, puis a bu avec douze hommes jusqu\'à l\'aube.' },
  passage_tabac: { t: 'La correction', d: 'Deux dockers ont « secoué » Leduc vers onze heures, sur ordre de Morel. Pour lui faire peur.' },
  loic:       { t: 'Loïc Kerjean', d: 'Le fils de Marthe est mort l\'an dernier, écrasé quand une porte de l\'écluse a cédé.' },
  rapport_brule: { t: 'Les pages brûlées', d: 'Dans le poêle de Marthe : « Portes de l\'écluse 3 — bois pourri — remplacement urgent — G. Leduc, 1976. » Un an avant l\'accident.' },
  confession: { t: 'La dernière course de Leduc', d: 'À 1 h 20, Leduc a quitté la Gazette pour « donner la vérité à la seule personne qui la mérite ». Il est parti vers les écluses.' },
  calepin:    { t: 'Le calepin de Leduc', d: 'Des sommes versées par « H.C. » depuis un an. Leduc vendait son silence sur les portes de l\'écluse.' },
};

// Lieux : image de fond, zones cliquables (x, y, l, h en % de l'image), présences selon l'heure
const LIEUX = {
  chambre: { nom: 'Pension du Phare Borgne — chambre 4', img: 'chambre', amb: 'interieur',
    desc: 'Une chambre qui sent le rhum renversé et le papier peint mouillé. Le lit a l\'air d\'avoir perdu une bagarre.',
    zones: [
      { id: 'miroir', t: 'Le miroir', x: 54.8, y: 0, l: 9.2, h: 25.8, go: 'miroir_1' },
      { id: 'bouteilles', t: 'Bouteilles vides', x: 86.2, y: 47.6, l: 10.2, h: 22.2, go: 'bouteilles_1' },
      { id: 'cravate', t: 'Une cravate par terre', x: 36.9, y: 70.4, l: 13.3, h: 11.3, go: 'cravate_1', si: '!o("cravate")' },
      { id: 'armoire', t: 'L\'armoire', x: 30.3, y: 0, l: 18.9, h: 39.4, go: 'armoire_1' },
      { id: 'fenetre', t: 'La fenêtre', x: 2.3, y: 4.8, l: 10.3, h: 38.6, go: 'fenetre_1' },
      { id: 'lit', t: 'Le lit (dormir)', x: 52, y: 30, l: 30, h: 40, go: 'lit_1' },
      { id: 'porte', t: 'Descendre au bar', x: 19.9, y: 0, l: 7.6, h: 36.6, sortie: 'bar' },
    ] },
  bar: { nom: 'Le Phare Borgne — le bar', img: 'bar', amb: 'bar',
    desc: 'Du zinc, des tabourets, un juke-box qui ne joue qu\'un disque. Dehors, la grève fait un bruit de mer.',
    zones: [
      { id: 'odile', t: 'Odile Ferrand', x: 67.3, y: 29, l: 7.9, h: 22.9, go: 'odile_1', perso: 'odile' },
      { id: 'castagne', t: 'Hélène Castagne', x: 61.1, y: 59.5, l: 7.7, h: 23.6, go: 'castagne_1', perso: 'castagne', si: '(h>=480&&h<720)||(h>=1080&&h<1380)' },
      { id: 'iris_bar', t: 'Lt Iris Vannier', x: 9.7, y: 0.7, l: 5.8, h: 32.6, go: 'iris_rencontre', perso: 'iris', si: '!f.iris && h>=540' },
      { id: 'jukebox', t: 'Le juke-box', x: 25.3, y: 2.9, l: 8.9, h: 23.6, go: 'jukebox_1' },
      { id: 'vers_gazette', t: 'Rue des Cordiers : la Gazette du Port', x: 0, y: 12, l: 7, h: 30, sortie: 'gazette', si: 'f.sait_gazette' },
      { id: 'escalier', t: 'Monter à la chambre', x: 84.2, y: 56.6, l: 15.8, h: 21.5, sortie: 'chambre' },
      { id: 'sortie_quai', t: 'Sortir sur le quai', x: 9.7, y: 0.7, l: 5.8, h: 32.6, sortie: 'quai', si: 'f.iris' },
      { id: 'sortie_quai2', t: 'Sortir sur le quai', x: 9.7, y: 0.7, l: 5.8, h: 32.6, go: 'sortie_sans_iris', si: '!f.iris' },
    ] },
  quai: { nom: 'Quai des Écluses — l\'écluse n°3', img: 'quai', amb: 'quai',
    desc: 'La porte aval de l\'écluse n°3, sa passerelle de planches, le cabestan rouillé, la petite maison de l\'éclusière. Le vent sent le gasoil et le varech.',
    zones: [
      { id: 'corps', t: 'La bâche', x: 1, y: 27, l: 17, h: 16, go: 'corps_1', si: '!(j>1||h>=1200)' },
      { id: 'corps_vide', t: 'Là où était le corps', x: 1, y: 27, l: 17, h: 16, go: 'corps_parti', si: 'j>1||h>=1200' },
      { id: 'passerelle', t: 'La passerelle', x: 0, y: 52, l: 23, h: 30, go: 'passerelle_1' },
      { id: 'cabestan', t: 'Le cabestan aval', x: 32.3, y: 43.4, l: 7.3, h: 15.4, go: 'cabestan_1' },
      { id: 'sas', t: 'Le sas', x: 22, y: 80, l: 34, h: 18, go: 'sas_1' },
      { id: 'cabane', t: 'La maison de l\'éclusière', x: 52, y: 6, l: 46, h: 56, go: 'cabane_porte' },
      { id: 'vers_piquet', t: 'Vers l\'entrepôt et le piquet de grève', x: 0, y: 0, l: 14, h: 18, sortie: 'piquet' },
      { id: 'vers_bar', t: 'Retourner au Phare Borgne', x: 86, y: 80, l: 14, h: 20, sortie: 'bar' },
    ] },
  piquet: { nom: 'Quai des Écluses — l\'entrepôt', img: 'piquet', amb: 'quai',
    desc: 'L\'entrepôt de la Compagnie, fermé par la grève. Un brasero, une banderole, des hommes qui attendent. En contrebas, la péniche « Constance » dort dans le sas.',
    zones: [
      { id: 'grevistes', t: 'Le piquet de grève', x: 52, y: 22, l: 31, h: 35, go: 'grevistes_1' },
      { id: 'vigiles', t: 'Les vigiles de la Compagnie', x: 44.4, y: 4.9, l: 14.5, h: 26.5, go: 'vigiles_1', si: 'f.ev_vigiles' },
      { id: 'lulu', t: 'Lulu', x: 74.1, y: 44.8, l: 4.9, h: 18.2, go: 'lulu_1', perso: 'lulu', si: 'h>=540&&h<1260' },
      { id: 'peniche', t: 'La péniche « Constance »', x: 0, y: 55, l: 72, h: 45, go: 'peniche_1' },
      { id: 'vers_ecluse', t: 'Vers l\'écluse et la passerelle', x: 86, y: 70, l: 14, h: 22, sortie: 'quai' },
      { id: 'vers_syndicat', t: 'Aller à la Bourse du travail', x: 0, y: 0, l: 14, h: 18, sortie: 'syndicat', si: 'f.sait_morel' },
    ] },
  maison: { nom: 'Chez Marthe — la maison de l\'éclusière', img: 'maison', amb: 'interieur',
    desc: 'Une pièce unique qui sent la soupe aux poireaux et le charbon. Tout est propre, rangé, usé. Sauf les gants.',
    zones: [
      { id: 'marthe', t: 'Marthe Kerjean', x: 69.2, y: 38, l: 6.6, h: 29.6, go: 'marthe_1', perso: 'marthe', si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)' },
      { id: 'photo', t: 'La photo au mur', x: 64.5, y: 9, l: 7, h: 18, go: 'maison_photo' },
      { id: 'gants', t: 'Des gants qui sèchent', x: 76.3, y: 46.5, l: 5, h: 10, go: 'maison_gants' },
      { id: 'poele', t: 'Le poêle', x: 80.1, y: 40, l: 13.2, h: 30, go: 'maison_poele' },
      { id: 'fenetre', t: 'La fenêtre', x: 0, y: 13, l: 11.4, h: 32.9, go: 'maison_fenetre' },
      { id: 'table', t: 'La table', x: 43.8, y: 40, l: 20.8, h: 19, go: 'maison_table' },
      { id: 'lit', t: 'Le lit', x: 16.1, y: 17.3, l: 28.5, h: 26, go: 'maison_lit' },
      { id: 'sortie', t: 'Ressortir sur le quai', x: 84, y: 78, l: 16, h: 22, sortie: 'quai' },
    ] },
  gazette: { nom: 'La Gazette du Port — rue des Cordiers', img: 'gazette', amb: 'interieur',
    desc: 'Une salle qui sent l\'encre, le pétrole et le café brûlé. Au fond, la rotative dort. Une seule machine à écrire tape encore.',
    zones: [
      { id: 'simone', t: 'Simone Arnaud', x: 52.5, y: 52, l: 7, h: 24, go: 'simone_1', perso: 'simone', si: 'h>=600 && h<1380' },
      { id: 'rotative', t: 'La rotative', x: 21, y: 0, l: 37, h: 48, go: 'gazette_rotative' },
      { id: 'archives', t: 'Les archives', x: 0, y: 3, l: 8, h: 45, go: 'gazette_archives' },
      { id: 'epreuves', t: 'Les épreuves de demain', x: 70, y: 3, l: 28, h: 22, go: 'gazette_epreuves' },
      { id: 'bureau2', t: 'Le bureau du rédacteur en chef', x: 76, y: 55, l: 17, h: 20, go: 'gazette_redac' },
      { id: 'sortie', t: 'Retourner au Phare Borgne', x: 0, y: 70, l: 14, h: 30, sortie: 'bar' },
    ] },
  syndicat: { nom: 'Bourse du travail — local des dockers', img: 'syndicat', amb: 'interieur',
    desc: 'Des chaises, de la fumée, une banderole : « LES QUAIS SONT À CEUX QUI LES PORTENT ». Un poêle ronfle comme un vieux chien.',
    zones: [
      { id: 'morel', t: 'Bastien Morel', x: 53.6, y: 28.3, l: 9.2, h: 27.3, go: 'morel_1', perso: 'morel', si: 'h>=480&&h<1260' },
      { id: 'registre', t: 'Le registre des assemblées', x: 36.0, y: 39.3, l: 17.3, h: 17.1, go: 'registre_1' },
      { id: 'tableau', t: 'Le tableau noir', x: 0.1, y: 0, l: 15.7, h: 31.8, go: 'tableau_1' },
      { id: 'dockers', t: 'Deux dockers', x: 51.9, y: 72.6, l: 20.9, h: 24.7, go: 'dockers_1' },
      { id: 'poele', t: 'Le poêle', x: 89.3, y: 23.3, l: 10.1, h: 48.0, go: 'poele_1' },
      { id: 'vers_quai', t: 'Retourner au quai', x: 86, y: 78, l: 14, h: 22, sortie: 'piquet' },
    ] },
};

// Personnages rendus à part, affichés quand ils sont là (même condition que leur zone)
const IRIS_LA = 'f.iris && h>=480 && h<1320';
const CALQUES = {
  chambre: [{ img: 'chambre_heros', si: 'true' }],
  bar: [{ img: 'bar_castagne', zone: 'castagne' }, { img: 'bar_heros', si: 'true' }, { img: 'bar_iris', si: IRIS_LA }],
  quai: [{ img: 'quai_heros', si: 'true' }, { img: 'quai_iris', si: IRIS_LA }],
  piquet: [{ img: 'piquet_vigiles', zone: 'vigiles' }, { img: 'piquet_lulu', zone: 'lulu' }, { img: 'piquet_heros', si: 'true' }, { img: 'piquet_iris', si: IRIS_LA }],
  gazette: [{ img: 'gazette_simone', zone: 'simone' }, { img: 'gazette_heros', si: 'true' }, { img: 'gazette_iris', si: IRIS_LA }],
  maison: [{ img: 'maison_marthe', zone: 'marthe' }, { img: 'maison_heros', si: 'true' }, { img: 'maison_iris', si: IRIS_LA + ' && f.marthe_invite' }],
  syndicat: [{ img: 'syndicat_heros', si: 'true' }, { img: 'syndicat_iris', si: IRIS_LA }],
};

// Orbes : voix qui veulent parler d'un endroit (affichées si le test passif réussit)
const ORBES = {
  chambre: [{ c: 'chimie', d: 8, x: 78, y: 62, go: 'orbe_chimie_chambre', une: 'orbe_cc' }, { c: 'frisson', d: 10, x: 7, y: 20, go: 'orbe_frisson_fenetre', une: 'orbe_ff' }],
  quai: [{ c: 'brume', d: 10, x: 14, y: 70, go: 'orbe_brume_ecluse', une: 'orbe_be' }, { c: 'perception', d: 12, x: 36, y: 41, go: 'orbe_perception_cabestan', une: 'orbe_pc' }],
  piquet: [{ c: 'pave', d: 10, x: 60, y: 6, go: 'orbe_pave_quai', une: 'orbe_pq' }],
  bar: [{ c: 'chimie', d: 9, x: 58, y: 36, go: 'orbe_chimie_bar', une: 'orbe_cb' }],
  syndicat: [{ c: 'pave', d: 9, x: 52, y: 5, go: 'orbe_pave_syndicat', une: 'orbe_ps' }],
  maison: [{ c: 'brume', d: 9, x: 25, y: 9, go: 'orbe_brume_maison', une: 'orbe_bm' }, { c: 'mecanique', d: 11, x: 84, y: 72, go: 'orbe_mecanique_maison', une: 'orbe_mm' }],
  gazette: [{ c: 'imagination', d: 10, x: 40, y: 10, go: 'orbe_imagination_gazette', une: 'orbe_ig' }, { c: 'memoire', d: 11, x: 4, y: 30, go: 'orbe_memoire_gazette', une: 'orbe_mg' }],
};

// Reconstitution à trous (façon The Case of the Golden Idol) : chaque mot s'obtient par un indice (« par »), les leurres aussi.
// Texte : {n} = trou n° n, dont la bonne réponse est RECONST.juste[n].
const RECONST = {
  texte: 'Vers {0}, Gaspard Leduc quitte {1} pour aller {2} chez {3}. En repartant, il traverse la passerelle : quelqu\'un a {4}, il tombe dans le sas. Il est encore vivant. Pendant qu\'il nage, {5} tourne la manivelle et {6} : le courant le plaque contre les vannes. Sa montre s\'arrête à {7}.',
  juste: ['1 h 20', 'la Gazette', 'tout avouer', 'Marthe Kerjean', 'décroché la chaîne', 'Marthe Kerjean', 'vide le sas', '1 h 47'],
  types: ['heure', 'lieu', 'but', 'qui', 'acte', 'qui', 'acte', 'heure'],
  mots: [
    { m: '1 h 20', type: 'heure', par: 'i("confession")' }, { m: '1 h 47', type: 'heure', par: 'i("montre")' },
    { m: 'minuit et demi', type: 'heure', par: 'i("enveloppe")' }, { m: '23 h', type: 'heure', par: 'i("passage_tabac")' }, { m: '1 h 30', type: 'heure', par: 'i("alibi_morel")' },
    { m: 'la Gazette', type: 'lieu', par: 'i("confession")' }, { m: 'le Phare Borgne', type: 'lieu', par: 'true' }, { m: 'la Bourse du travail', type: 'lieu', par: 'f.sait_morel' },
    { m: 'tout avouer', type: 'but', par: 'i("confession")' }, { m: 'toucher son argent', type: 'but', par: 'i("enveloppe")||i("calepin")' }, { m: 'cuver sa bière', type: 'but', par: 'true' },
    { m: 'Marthe Kerjean', type: 'qui', par: 'f.marthe_parle||i("lumiere")' }, { m: 'Bastien Morel', type: 'qui', par: 'f.sait_morel' }, { m: 'Hélène Castagne', type: 'qui', par: 'f.castagne_vue||i("enveloppe")' }, { m: 'deux dockers', type: 'qui', par: 'i("passage_tabac")' },
    { m: 'décroché la chaîne', type: 'acte', par: 'i("chaine")' }, { m: 'vide le sas', type: 'acte', par: 'i("sas_nuit")' }, { m: 'remplit le sas', type: 'acte', par: 'i("sas_nuit")' },
    { m: 'poussé dans le dos', type: 'acte', par: 'true' }, { m: 'glissé, ivre', type: 'acte', par: 'true' },
  ],
};
// Tableau en liège : la piste que sert vraiment chaque indice (jamais affichée ; confirmée par groupes de trois, comme Obra Dinn)
const PISTE_JUSTE = { graisse: 'marthe', gants_gras: 'marthe', lumiere: 'marthe', loic: 'marthe', rapport_brule: 'marthe', confession: 'marthe', chaine: 'marthe', sas_nuit: 'marthe',
  ecchymoses: 'morel', passage_tabac: 'morel', alibi_morel: 'morel', enveloppe: 'castagne', calepin: 'castagne', alibi_castagne: 'castagne', rapport: 'castagne' };

// Pistes du carnet (façon journal de Disco Elysium) : apparaissent quand « si » devient vrai, se cochent quand « fait » devient vrai
const PISTES = [
  { id: 'corps', t: 'Examiner le corps sous la bâche', si: 'f.iris', fait: 'f.corps_vu' },
  { id: 'chaine', t: 'Comprendre comment il est tombé de la passerelle', si: 'f.corps_vu', fait: 'i("chaine")' },
  { id: 'sas', t: 'Le sas a été vidé cette nuit : par qui ?', si: 'i("sas_nuit")', fait: 'i("graisse")||i("gants_gras")' },
  { id: 'lulu', t: 'Le gamin aux journaux a peut-être vu quelque chose', si: 'f.corps_vu', fait: 'i("lumiere")||f.lulu_fache' },
  { id: 'eclusiere', t: 'Parler à l\'éclusière, Marthe Kerjean', si: 'i("lumiere")||i("graisse")', fait: 'f.marthe_parle' },
  { id: 'maison', t: 'Voir l\'intérieur de la maison de l\'éclusière', si: 'f.marthe_parle', fait: 'f.cabane_fouillee' },
  { id: 'dossier', t: 'Que contenait le dossier gris de Leduc ?', si: 'i("rapport")||i("calepin")', fait: 'i("rapport_brule")||i("confession")' },
  { id: 'morel', t: 'Interroger Bastien Morel à la Bourse du travail', si: 'f.sait_morel', fait: 'f.morel_vu' },
  { id: 'castagne', t: 'Interroger Hélène Castagne, de la Compagnie', si: 'f.castagne_vue||i("enveloppe")', fait: 'f.castagne_vue' },
  { id: 'gazette', t: 'La Gazette du Port, rue des Cordiers', si: 'f.sait_gazette', fait: 'f.simone_vue' },
  { id: 'rapport', t: 'Faire le point avec Iris (le rapport)', si: 'i("noyade") && Object.keys(G.ind).length >= 6', fait: 'f.marthe_nie||G.fin' },
];

const D = {
// ================================================================ RÉVEIL
reveil: { t: [
  'narr|Le noir. Puis, quelque part au fond du noir, une voix.',
  'brume|Tu es là ? Bien. Ne bouge pas trop vite. Il y a un monde de l\'autre côté de tes paupières, et il ne t\'aime pas beaucoup ce matin.',
  'chimie|Il te faut quelque chose. Un fond de bouteille. N\'importe quoi qui brûle.',
  'endurance|Ton foie fait un bruit de vieux moteur. Ton cœur aussi.',
  'narr|Tu ouvres les yeux. Un plafond jauni. Une ampoule nue. Une odeur de rhum et de pluie.',
  'memoire|Une question simple : comment tu t\'appelles ?',
  'narr|…',
  'memoire|Rien. Il n\'y a rien. Ni nom, ni ville, ni hier. Juste un grand quai vide dans ta tête.',
], o: [
  { t: 'Se lever d\'un coup.', chk: { c: 'endurance', d: 8, ok: 'reveil_debout', ko: 'reveil_chute' } },
  { t: 'Rester allongé et écouter la ville.', go: 'reveil_ecoute' },
  { t: '« Je suis… quelqu\'un. Forcément. »', go: 'reveil_quelquun' },
] },
reveil_ecoute: { t: [
  'pave|Des sirènes de bateaux, au loin. Des voix d\'hommes en colère, plus près. La ville est un ventre qui gronde.',
  'pave|Les dockers sont en grève. Ça, tu le sais sans le savoir : c\'est dans l\'air, comme l\'odeur du gasoil.',
], fx: { th: 'brume' }, o: [{ t: 'Se lever, maintenant.', chk: { c: 'endurance', d: 8, ok: 'reveil_debout', ko: 'reveil_chute' } }] },
reveil_quelquun: { t: [
  'eloquence|Excellent raisonnement. Un « quelqu\'un » se réveille rarement dans le lit de personne.',
  'instinct|Il y a un pistolet sous ton oreiller. Un pistolet de service. Ça te dit quelque chose ?',
], fx: { obj: 'pistolet', th: 'insigne' }, o: [{ t: 'Se lever.', chk: { c: 'endurance', d: 8, ok: 'reveil_debout', ko: 'reveil_chute' } }] },
reveil_debout: { t: ['narr|Tu te lèves. Le parquet tangue, puis se décide à rester immobile. Victoire.'], fx: { xp: 5 }, o: [{ t: 'Regarder autour de toi.', go: 'fin' }] },
reveil_chute: { t: ['narr|Tes jambes ont un autre avis. Tu t\'écroules entre le lit et la table de nuit. Une bouteille roule sous l\'armoire.', 'cuir|Ça ira. Ça va toujours, à la fin.'], fx: { pv: -1 }, o: [{ t: 'Se relever, plus lentement.', go: 'fin' }] },

// ================================================================ CHAMBRE
miroir_1: { t: [
  'narr|Dans le miroir, un homme d\'une cinquantaine d\'années. Barbe de trois jours, yeux gonflés, une cicatrice blanche au sourcil.',
  'miroir|Salut.',
  '?brume:9|Le reflet attend. Il a l\'air de savoir des choses.',
  '?compassion:11|Il a l\'air triste. Pas de la tristesse d\'un matin : de la tristesse d\'une vie.',
], o: [
  { t: '« Qui es-tu ? »', go: 'miroir_qui', une: 1 },
  { t: 'Essayer d\'avoir l\'air d\'un policier.', chk: { c: 'autorite', d: 10, ok: 'miroir_flic_ok', ko: 'miroir_flic_ko' }, une: 1 },
  { t: 'Faire une grimace.', go: 'miroir_grimace', une: 1 },
  { t: 'Se détourner.', go: 'fin' },
] },
miroir_qui: { t: ['miroir|Toi, crétin.', 'memoire|Il a raison. Ce n\'est pas très utile, mais il a raison.'], o: [{ t: 'Revenir.', go: 'miroir_1' }] },
miroir_flic_ok: { t: ['narr|Tu redresses les épaules, tu fronces le sourcil. Ça vient tout seul. Le pli est là, profond, comme une habitude.', 'instinct|Tu as fait ça des milliers de fois. Devant des suspects, des veuves, des miroirs.'], fx: { xp: 10, mo: 1 }, o: [{ t: 'Revenir.', go: 'miroir_1' }] },
miroir_flic_ko: { t: ['narr|Tu as l\'air d\'un homme qui a perdu un pari contre une bouteille. Ce que tu es.'], fx: { mo: -1 }, o: [{ t: 'Revenir.', go: 'miroir_1' }] },
miroir_grimace: { t: ['narr|Le reflet te rend la grimace, mais avec un temps de retard.', 'frisson|… Non. Tu as dû rêver.'], o: [{ t: 'Revenir.', go: 'miroir_1' }] },

bouteilles_1: { t: [
  'narr|Trois bouteilles de rhum « Cap-Horn », vides. Une quatrième, couchée, garde un fond ambré.',
  'chimie|Un fond. Un tout petit fond. Pour remettre les rouages en place.',
  'volonte|Ou alors tu ne le bois pas. Juste pour voir.',
], o: [
  { t: 'Boire le fond.', go: 'bouteilles_bu', une: 1, si: '!f.sobre' },
  { t: 'Le verser dans la flasque pour plus tard.', go: 'bouteilles_flasque', une: 1, si: '!f.flasque' },
  { t: 'Non. Pas ce matin.', go: 'bouteilles_non', une: 1, si: '!f.bu' },
  { t: 'Laisser les bouteilles.', go: 'fin' },
] },
bouteilles_bu: { t: ['narr|Le rhum descend comme un clou chauffé à blanc. Le monde se remet d\'aplomb, un peu de travers.', 'chimie|Voilà. Voilà. Tu vois bien que ça va mieux.'], fx: { mo: 1, pv: -1, f: { bu: 1 } }, o: [{ t: 'Revenir.', go: 'bouteilles_1' }] },
bouteilles_flasque: { t: ['narr|Il y a une flasque cabossée dans la poche de ton veston. Tu y verses le fond, d\'une main qui tremble à peine.'], fx: { obj: 'flasque', f: { flasque: 1 } }, o: [{ t: 'Revenir.', go: 'bouteilles_1' }] },
bouteilles_non: { t: ['volonte|Bien. C\'est petit, c\'est ridicule, c\'est une victoire.'], fx: { th: 'sobre', f: { sobre: 1 }, xp: 5 }, o: [{ t: 'Revenir.', go: 'bouteilles_1' }] },

cravate_1: { t: ['narr|Une cravate violette, à motif d\'aurore boréale. Elle a passé la nuit par terre, et elle en est fière.', 'panache|Ça, c\'est une cravate. Ça, c\'est une déclaration.'], o: [
  { t: 'La mettre.', go: 'cravate_mise' }, { t: 'La laisser là.', go: 'fin' }] },
cravate_mise: { t: ['narr|Tu fais un nœud. Il est de travers. Il est parfait.'], fx: { obj: 'cravate', porte: 'cravate' }, o: [{ t: 'Revenir.', go: 'fin' }] },

armoire_1: { t: [
  'narr|L\'armoire grince. Dedans : un imperméable gris, lourd, qui pend comme un noyé. Dans la poche, une boîte d\'allumettes « Le Phare Borgne ».',
  '?perception:10|Dans la doublure, un portefeuille. Deux réals, un ticket de tram, et une carte de la Préfecture maritime avec un nom presque effacé : « …ZARE VAL… ».',
], o: [
  { t: 'Prendre l\'imperméable.', go: 'armoire_imper', si: '!o("imper")' },
  { t: 'Prendre l\'argent du portefeuille.', go: 'armoire_argent', si: 'c("perception")+6>=10 && !f.portefeuille' },
  { t: 'Refermer.', go: 'fin' },
] },
armoire_imper: { t: ['narr|Il te tombe sur les épaules comme une vieille habitude.', 'instinct|Maintenant, tu ressembles à quelque chose.'], fx: { obj: 'imper', porte: 'imper' }, o: [{ t: 'Revenir.', go: 'armoire_1' }] },
armoire_argent: { t: ['narr|Deux réals. C\'est tout ce que tu possèdes au monde.', 'memoire|« Zare Val ». Lazare ? Valère ? Ça ne réveille rien. Pas encore.'], fx: { r: 2, f: { portefeuille: 1 }, i_: 'nom' }, o: [{ t: 'Revenir.', go: 'armoire_1' }] },

fenetre_1: { t: [
  'narr|Par la fenêtre : le quai, la grue rouillée, une écluse, et une petite foule autour d\'une bâche verte posée au bord de l\'eau.',
  'instinct|Une bâche au bord de l\'eau, avec des gens autour qui ne s\'approchent pas. Tu connais cette forme. Tout flic la connaît.',
  '?geometrie:10|Sous la bâche, quelque chose de la taille d\'un homme. Les pieds dépassent. Une chaussure manque.',
], o: [{ t: 'Fermer les yeux un instant.', go: 'fin' }] },
lit_1: { t: ['narr|Le lit défait. Tu pourrais dormir. Mais on ne dort ici que la nuit, et seulement si la nuit est payée.'], o: [
  { t: 'Dormir jusqu\'au lendemain (10 réals la nuit).', go: '!dormir', si: 'h>=1140' },
  { t: 'Pas maintenant.', go: 'fin' }] },
orbe_brume_maison: { t: ['brume|Le ciré jaune, au clou. Il bouge un peu quand la porte s\'ouvre, comme si quelqu\'un allait l\'enfiler.', 'brume|Elle le laisse là pour qu\'il ait quelque chose à mettre en rentrant.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },
orbe_mecanique_maison: { t: ['mecanique|Sous le poêle, une boîte de graisse consistante, couvercle ouvert. Le doigt qui l\'a entamée y a laissé sa trace. Graisse marine, la même que celle des treuils.', 'mecanique|On ne graisse pas un cabestan la nuit pour le plaisir. On le graisse pour qu\'il ne grince pas.'], fx: { xp: 5, f: { graisse_maison: 1 } }, o: [{ t: '…', go: 'fin' }] },
orbe_imagination_gazette: { t: ['imagination|La rotative rêve. Elle rêve en colonnes de plomb, à l\'envers, de droite à gauche. Elle rêve de ton nom, en corps douze, en bas de page.', 'imagination|Ou en corps soixante-douze, en haut. Ça dépend de toi.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },
orbe_memoire_gazette: { t: ['memoire|L\'odeur de l\'encre. Tu as déjà été ici. Une autre nuit, un autre noyé, une autre femme qui tapait à deux doigts.', 'memoire|Tu lui avais promis quelque chose. Tu ne sais plus quoi. Elle, elle sait sûrement.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },
orbe_chimie_chambre: { t: ['chimie|Sous le lit. Un paquet de cigarettes « Phare ». À moitié plein. Tu l\'avais caché à toi-même, hier soir. Malin.'], fx: { obj: 'cigarettes', n: 3 }, o: [{ t: 'Merci, Chimie.', go: 'fin' }] },
orbe_frisson_fenetre: { t: ['frisson|Le vent passe sous la fenêtre avec un petit sifflement. Il vient de l\'écluse. Il a peur, lui aussi.', 'frisson|Quelqu\'un, dans ce quartier, n\'a pas dormi cette nuit. Quelqu\'un a fait une chose qu\'on ne défait pas.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },

// ================================================================ BAR — ODILE
odile_1: { t: [
  { si: 'f.odile_vu && G.porte.cravate && !f.mr_odile_cravate', l: 'odile|Tiens, la cravate. Celle d\'hier soir. Vous l\'avez retrouvée sous le lit, j\'imagine. Elle sent encore le rhum.' },
  { si: 'f.odile_vu && f.bu && !f.mr_odile_bu', l: 'odile|Vous avez déjà bu, vous. Ça se sent jusqu\'ici. À votre place, je mangerais quelque chose.' },
  { si: '!f.odile_vu', l: 'narr|Une femme d\'une soixantaine d\'années essuie un verre qui n\'en demande pas tant. Chignon roux, bras de lutteuse.' },
  { si: '!f.odile_vu', l: 'odile|Tiens. Le chanteur. Vous voulez votre note tout de suite ou après le café ?' },
  { si: 'f.odile_vu', l: 'odile|Encore vous. Il vous faut quoi ?' },
], fx: { f: { odile_vu: 1 } }, o: [
  { t: '« Le chanteur ? »', go: 'odile_chanson', une: 1 },
  { t: '« Quelle note ? »', go: 'odile_note', si: '!f.dette_connue' },
  { t: 'Payer la chambre (10 réals).', go: 'odile_paye', si: 'f.dette_connue && !f.paye_j'+'' + ' && r>=10' },
  { t: '« Qui est mort, dehors ? »', go: 'odile_mort', une: 1 },
  { t: '« Vous connaissiez Gaspard Leduc ? »', go: 'odile_leduc', si: 'f.nom_victime', une: 1 },
  { t: '« Leduc était ici hier soir ? »', go: 'odile_hier', si: 'f.nom_victime', une: 1 },
  { t: '« À quelle heure fermez-vous la porte ? »', go: 'odile_porte', si: 'f.soupcon_castagne', une: 1 },
  { t: '« Et Marthe, l\'éclusière ? »', go: 'odile_marthe', si: 'f.marthe_vue', une: 1 },
  { t: 'Demander un café.', go: 'odile_cafe', une: 1 },
  { t: 'S\'éloigner du comptoir.', go: 'fin' },
] },
odile_chanson: { t: [
  'odile|Hier soir. Debout sur mon comptoir. « La fille de Brest », les neuf couplets. Vous avez cassé deux verres et le miroir des toilettes, et vous avez pleuré au septième couplet.',
  'odile|Les dockers ont applaudi. Ça faisait longtemps qu\'ils n\'avaient pas applaudi un flic.',
  'comedie|Elle ne ment pas. Elle a l\'air presque attendrie, ce qui est pire.',
], fx: { th: 'chanson' }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_note: { t: [
  'odile|Trois nuits, les consommations, le miroir. Trente-deux réals. Je vous fais grâce des verres.',
  'odile|La nuit, c\'est dix réals. Payés d\'avance, à partir de ce soir. Sinon vous dormez sur la péniche avec les rats.',
], fx: { f: { dette_connue: 1 }, tache: ['payer', 'Trouver de quoi payer la chambre (10 réals la nuit)'] }, o: [
  { t: '« Je suis de la police. »', chk: { c: 'autorite', d: 12, ok: 'odile_note_flic', ko: 'odile_note_flic_ko' }, une: 1 },
  { t: '« Je paierai. Promis. »', go: 'odile_1' }] },
odile_note_flic: { t: ['odile|… C\'est vrai que vous avez la tête de l\'emploi. Bon. La dette attendra la fin de votre enquête. Mais la nuit, c\'est toujours dix.'], fx: { xp: 10 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_note_flic_ko: { t: ['odile|Et moi je suis la reine de Saba. Trente-deux réals, monsieur l\'agent.'], fx: { mo: -1 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_paye: { t: ['narr|Tu poses dix réals sur le zinc. Odile les fait disparaître avec une dextérité de prestidigitatrice.', 'odile|La chambre est à vous ce soir.'], fx: { r: -10, f: { paye_j: 1 } }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_mort: { t: [
  'odile|Gaspard Leduc. Contremaître de la Compagnie des Bassins. On l\'a repêché dans le sas à l\'aube. C\'est pour ça qu\'ils vous ont envoyé, non ? Vous êtes arrivé lundi. Avant le mort.',
  'deduction|Avant le mort ? Alors tu n\'étais pas là pour lui. Tu étais là pour autre chose — et tu as tout oublié, y compris ça.',
  'odile|Votre collègue vous cherche depuis huit heures. Une petite dame en bleu, avec des lunettes rondes. Elle a l\'air de quelqu\'un qui ne boit pas.',
], fx: { f: { nom_victime: 1 }, tache: ['enquete', 'Enquêter sur la mort de Gaspard Leduc'] }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_leduc: { t: [
  'odile|Je le connaissais comme on connaît la pluie. Il buvait ici depuis vingt ans. Avant, c\'était un docker comme les autres. Puis la Compagnie l\'a fait contremaître, et il a arrêté de payer ses tournées.',
  'odile|Personne ne l\'aimait. Mais personne ne le détestait assez pour le noyer, si vous voulez mon avis. Les dockers lui crachaient dessus, c\'est tout.',
  '?pave:11|Elle dit « personne » mais elle pense à quelqu\'un. Ses yeux sont allés vers la fenêtre — vers la petite maison de l\'éclusière.',
], fx: { xp: 5 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_hier: { t: [
  'odile|Il est arrivé vers minuit, avec un dossier sous le bras, gris, à élastique. Il a bu deux cognacs. Il avait déjà un œil au beurre noir.',
  'odile|La dame de la Compagnie, Mme Castagne, est descendue le rejoindre à minuit et demi. Elle lui a glissé une enveloppe. Il l\'a comptée sous la table, l\'imbécile, comme si on ne voyait rien.',
  'odile|Il est parti vers une heure moins dix. Avec son dossier. Et il chantonnait.',
  'instinct|Un dossier. Une enveloppe. Un homme qui chantonne avant de mourir. Note tout ça.',
], fx: { i: ['rapport', 'enveloppe'], f: { soupcon_castagne: 1 }, xp: 10 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_porte: { t: [
  'odile|À une heure pile. Je tire le verrou et je monte la clef avec moi. Ça fait trente ans que c\'est comme ça, grève ou pas grève.',
  'odile|Mme Castagne est montée juste avant. J\'ai entendu sa porte, et puis sa machine à écrire, jusqu\'à trois heures. Elle tape comme on cloue un cercueil.',
  'deduction|Alors la dame de la Compagnie n\'est pas ressortie. À moins de passer par la fenêtre, en tailleur, d\'un deuxième étage.',
], fx: { i: ['alibi_castagne'], xp: 10 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_marthe: { t: [
  'odile|Marthe… C\'est une brave femme. Son garçon, Loïc, est mort l\'an dernier dans cette fichue écluse. Une porte a cédé pendant qu\'il réparait la crapaudine. Il avait vingt-deux ans.',
  'odile|La Compagnie a dit « accident, fatalité, bois de mauvaise qualité ». Elle a touché une pension de rien du tout. Depuis, elle tient l\'écluse toute seule et elle ne parle plus à personne.',
  'compassion|La voix d\'Odile s\'est cassée sur « vingt-deux ans ». Tout le quartier porte ce garçon.',
], fx: { i: ['loic'], xp: 10 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
odile_cafe: { t: ['narr|Un café noir comme une nuit sans lune. Il te remet un peu de monde dans le crâne.', 'odile|Celui-là, c\'est la maison qui l\'offre. Pour le septième couplet.'], fx: { mo: 1 }, o: [{ t: 'Revenir.', go: 'odile_1' }] },
orbe_chimie_bar: { t: ['chimie|Derrière le comptoir. La bouteille de cognac de Leduc, avec sa marque au crayon gras. Elle est à moitié pleine. Il n\'en aura plus besoin.', 'volonte|Il n\'en aura plus besoin, et toi non plus.'], o: [
  { t: 'En voler une gorgée quand Odile a le dos tourné.', chk: { c: 'panache', d: 10, ok: 'orbe_chimie_bar_ok', ko: 'orbe_chimie_bar_ko' } },
  { t: 'Laisser la bouteille du mort tranquille.', go: 'fin', fx: { xp: 5 } }] },
orbe_chimie_bar_ok: { t: ['narr|Une gorgée, vive comme un pickpocket. Le cognac d\'un mort a un goût de noisette.'], fx: { mo: 2, pv: -1 }, o: [{ t: '…', go: 'fin' }] },
orbe_chimie_bar_ko: { t: ['odile|Pas touche. C\'est la bouteille de Gaspard. Vous boirez à sa santé quand vous aurez trouvé qui l\'a mis dans l\'eau.'], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },
jukebox_1: { t: ['narr|Un seul disque : « Les marins de Port-Vérane », par Les Frères Ancelin. Il est rayé au milieu du refrain.', '?imagination:9|La rayure tombe toujours sur le même mot : « revenir ». Revenir, revenir, revenir.'], o: [
  { t: 'Mettre une pièce (1 réal).', go: 'jukebox_joue', si: 'r>=1', une: 1 }, { t: 'Laisser.', go: 'fin' }] },
jukebox_joue: { t: ['narr|La chanson remplit le bar. Odile s\'arrête d\'essuyer. Dans un coin, un vieux docker chante faux. Tu te sens, pendant trois minutes, chez toi.'], fx: { r: -1, mo: 2 }, o: [{ t: '…', go: 'fin' }] },
sortie_sans_iris: { t: ['narr|Tu poses la main sur la porte. Au même moment, elle s\'ouvre de l\'autre côté.'], o: [{ t: '…', go: 'iris_rencontre' }] },

// ================================================================ IRIS
iris_rencontre: { t: [
  'narr|Une femme d\'une trentaine d\'années, imperméable bleu marine, lunettes rondes, un carnet à la main. Elle te regarde comme on regarde une scène de crime : avec méthode.',
  'iris|Lieutenant Iris Vannier, neuvième brigade. On m\'a dit que vous seriez « en état ». J\'ai dû mal entendre.',
  'iris|Vous êtes l\'inspecteur Valette, de la Préfecture maritime. Lazare Valette. Arrivé lundi pour un dossier sur les fraudes de la Compagnie des Bassins. Et ce matin, vous avez un mort sur les bras.',
  'memoire|Lazare Valette. Le nom tombe dans le vide de ta tête comme une pièce dans un puits. Pas de bruit au fond.',
], fx: { f: { iris: 1, nom: 1, nom_victime: 1 }, xp: 10, tache: ['enquete', 'Enquêter sur la mort de Gaspard Leduc'] }, o: [
  { t: '« Je ne me souviens de rien. Même pas de mon nom. »', go: 'iris_verite' },
  { t: '« Évidemment. Je vous attendais. » (mentir)', chk: { c: 'comedie', d: 11, ok: 'iris_mensonge_ok', ko: 'iris_mensonge_ko' } },
] },
iris_verite: { t: [
  'iris|… Ah.',
  'narr|Elle écrit quelque chose dans son carnet. Longtemps.',
  'iris|Bien. Alors on fait comme d\'habitude : on regarde, on écoute, on note. Vous n\'avez pas besoin de mémoire pour ça. Moi, j\'en ai pour deux.',
  'compassion|Elle n\'a pas ri. Elle n\'a pas soupiré. Elle a juste tourné la page de son carnet. Cette femme est une bénédiction.',
], fx: { f: { iris_sait: 1 }, mo: 1 }, o: [{ t: '« Allons voir le corps. »', go: 'iris_go' }] },
iris_mensonge_ok: { t: ['iris|Bien sûr. Moi aussi, je vous attendais. Depuis huit heures.', 'iris|Allons voir le corps avant que la Compagnie ne décide que c\'est un accident.'], fx: { xp: 10 }, o: [{ t: 'La suivre.', go: 'iris_go' }] },
iris_mensonge_ko: { t: ['iris|Vous avez boutonné votre veston de travers et vous ne savez pas qui je suis. Je le vois à vos yeux.', 'iris|Ce n\'est pas grave. On fera avec ce qui reste de vous.'], fx: { f: { iris_sait: 1 }, mo: -1 }, o: [{ t: '« Allons voir le corps. »', go: 'iris_go' }] },
iris_go: { t: ['iris|Je serai avec vous jusqu\'à ce soir. À dix heures, je rentre dormir : un de nous deux doit avoir les idées claires demain.'], o: [{ t: 'Sortir sur le quai.', go: '@quai' }] },
iris_conseil: { t: [
  { si: 'f.bu && !f.mr_iris_bu', l: 'iris|Vous sentez le rhum. Je ne dirai rien au préfet. Cette fois.' },
  { si: 'G.porte.cravate && !f.mr_iris_cravate', l: 'iris|… Cette cravate. Non. Je n\'ai rien dit.' },
  { si: 'f.voix_mort', l: 'iris|Tout à l\'heure, vous parliez au mort. À voix basse. Je l\'ai noté, mais je n\'ai pas su quoi écrire à côté.' },
  { si: '!i("noyade")', l: 'iris|Commençons par le corps. Un mort, ça ne ment pas, ça n\'a juste pas beaucoup de vocabulaire.' },
  { si: 'i("noyade") && !i("chaine")', l: 'iris|Il est tombé de quelque part. Regardez la passerelle et la chaîne de sécurité.' },
  { si: 'i("chaine") && !i("sas_nuit")', l: 'iris|L\'écluse elle-même m\'intrigue. Est-ce qu\'elle a servi cette nuit ? Regardez le niveau de l\'eau, les murs du sas.' },
  { si: 'i("sas_nuit") && !i("lumiere")', l: 'iris|Quelqu\'un a forcément vu quelque chose. Ce gamin, là, qui vend des journaux, il traîne partout.' },
  { si: 'i("lumiere") && !i("gants_gras") && !i("rapport_brule")', l: 'iris|Il faudrait entrer chez l\'éclusière. Avec son accord, de préférence. De préférence.' },
  { si: 'i("lumiere") && (i("gants_gras")||i("rapport_brule"))', l: 'iris|Je crois que vous savez. Moi aussi. Quand vous serez prêt, faites-moi votre rapport.' },
  'iris|Et payez votre chambre. Je ne veux pas avoir à vous chercher sur la péniche.',
], o: [
  { t: '« Faisons le point. » (le rapport)', go: 'rapport_debut', si: 'i("noyade")' },
  { t: '« Que pensez-vous de la grève ? »', go: 'iris_greve', une: 1 },
  { t: '« Qu\'est-ce que vous savez de moi ? »', go: 'iris_moi', une: 1 },
  { t: 'Merci, lieutenant.', go: 'fin' }] },
iris_greve: { t: [
  'iris|Je pense que les dockers ont de bonnes raisons et de mauvaises méthodes, et que la Compagnie a de mauvaises raisons et d\'excellents avocats.',
  'iris|Je pense aussi que ça ne nous regarde pas. Nous, on cherche qui a tué un homme. Le reste, c\'est la politique.',
  'pave|Tout regarde la politique, ici. Même l\'eau du sas a un avis.',
], o: [
  { t: '« Les dockers ont raison, point. »', go: 'iris_1', fx: { cv: 'poing' } },
  { t: '« Une grève, c\'est un désordre. Il faut y mettre fin. »', go: 'iris_1', fx: { cv: 'poigne' } },
  { t: '« La Compagnie fait vivre le port. Il faut la laisser travailler. »', go: 'iris_1', fx: { cv: 'marche' } },
  { t: '« Vous avez raison. Il faut garder la mesure. »', go: 'iris_1', fx: { cv: 'mesure' } }] },
iris_1: { t: ['iris|Hm.', 'narr|Elle note. Tu ne sauras jamais quoi.'], o: [{ t: 'Revenir.', go: 'iris_conseil' }] },
iris_moi: { t: [
  'iris|Votre dossier tient en une page. Vingt-six ans de service. Deux citations pour bravoure. Une suspension pour « comportement ». Divorcé. Une adresse à Port-Vérane-Haut que personne n\'a jamais vue habitée.',
  'iris|Et une note du préfet : « Excellent enquêteur quand il est sobre. » C\'est souligné deux fois.',
  'volonte|Deux fois. Tu sens le trait de crayon sur ta peau.',
], fx: { mo: -1, xp: 5 }, o: [{ t: 'Revenir.', go: 'iris_conseil' }] },

// ================================================================ CASTAGNE
castagne_1: { t: [
  { si: 'f.castagne_vue && G.porte.cravate && !f.mr_cast', l: 'castagne|Votre cravate est… audacieuse. Je suppose que la Préfecture maritime ne l\'a pas fournie.' },
  { si: '!f.castagne_vue', l: 'narr|Une femme en tailleur gris, cheveux blonds tirés, une tasse de thé qu\'elle ne boit pas. Devant elle, un journal plié au carré et un stylo-plume.' },
  { si: '!f.castagne_vue', l: 'castagne|Hélène Castagne, Compagnie des Bassins, service du contentieux. Vous devez être l\'inspecteur dont toute la pension parle. Asseyez-vous, si vous tenez assis.' },
  { si: 'f.castagne_vue', l: 'castagne|Inspecteur. Encore une question, je suppose.' },
], fx: { f: { castagne_vue: 1 } }, o: [
  { t: '« Que fait le contentieux de la Compagnie dans une pension de dockers ? »', go: 'castagne_pourquoi', une: 1 },
  { t: '« Parlez-moi de Gaspard Leduc. »', go: 'castagne_leduc', une: 1, si: 'f.nom_victime' },
  { t: '« Vous lui avez donné une enveloppe hier soir. »', go: 'castagne_enveloppe', si: 'i("enveloppe")', une: 1 },
  { t: '« Où étiez-vous cette nuit à deux heures ? »', go: 'castagne_alibi', si: 'i("montre")||i("sas_nuit")', une: 1 },
  { t: '« Il avait un dossier sur les portes de l\'écluse. »', go: 'castagne_rapport', si: 'i("rapport_brule")||i("calepin")', une: 1 },
  { t: '« La Compagnie a raison de tenir bon face aux grévistes. »', go: 'castagne_flatter', une: 1 },
  { t: 'Prendre congé.', go: 'fin' }] },
castagne_pourquoi: { t: [
  'castagne|La grève coûte quarante mille réals par jour à la Compagnie. Je compte. Je négocie. Je fais en sorte que les choses rentrent dans l\'ordre.',
  'castagne|Et maintenant, je m\'assure qu\'un malheureux accident ne devienne pas un prétexte à désordre.',
  '?comedie:12|« Malheureux accident » : elle a préparé l\'expression. Elle l\'a peut-être tapée à la machine.',
], o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_leduc: { t: [
  'castagne|Un employé fidèle. Vingt ans de maison. Il buvait, comme tous ici. Il a dû glisser de la passerelle en rentrant chez lui. Les dockers ont décroché la chaîne pour nous narguer, ce n\'est pas la première fois.',
  'castagne|La Compagnie prendra en charge les obsèques. Nous sommes une famille.',
  'imagination|Une famille où l\'on se fait repêcher dans un sas à l\'aube. Charmante.',
], fx: { f: { sait_morel: 1, sait_gazette: 1 } }, o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_enveloppe: { t: [
  'castagne|…',
  'narr|Elle repose sa tasse. Très doucement.',
  'castagne|Une prime. Leduc avait rendu des services pendant la grève. Des listes. Qui vient au piquet, qui n\'y vient pas. La Compagnie récompense la loyauté.',
  'deduction|Un mouchard. Leduc vendait les noms des grévistes. Voilà de quoi donner à Morel et à ses hommes une très bonne raison de le haïr.',
], fx: { f: { leduc_mouchard: 1, sait_morel: 1 }, xp: 10 }, o: [
  { t: '« Une prime. Bien sûr. » (la menacer)', chk: { c: 'autorite', d: 13, ok: 'castagne_menace_ok', ko: 'castagne_menace_ko', mod: [['i("calepin")', 2, 'Le calepin de Leduc']] } },
  { t: 'Revenir.', go: 'castagne_1' }] },
castagne_menace_ok: { t: ['castagne|… D\'accord. Ce n\'était pas seulement pour les listes. Gaspard disait avoir « des papiers anciens » qui pouvaient gêner la Compagnie. Je l\'ai payé pour qu\'il me les remette. Il devait me les apporter ce matin. Il ne l\'a jamais fait.', 'castagne|Je n\'ai rien à voir avec sa mort. J\'avais besoin de lui vivant, inspecteur. Vivant et cupide.'], fx: { f: { castagne_papiers: 1 }, xp: 15 }, o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_menace_ko: { t: ['castagne|Inspecteur Valette. J\'ai déjeuné avec votre préfet le mois dernier. Voulez-vous vraiment continuer sur ce ton ?', 'frisson|Le sol se dérobe un peu. Cette femme a des amis plus grands que toi.'], fx: { mo: -1 }, o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_alibi: { t: ['castagne|Dans ma chambre. Je tapais mon rapport quotidien au siège. Demandez à votre logeuse : elle ferme tout à une heure comme une geôlière.'], fx: { f: { soupcon_castagne: 1 } }, o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_rapport: { t: [
  'castagne|Je ne vois pas de quoi vous parlez.',
  '?sangfroid:10|Son pouce s\'est crispé sur le stylo-plume. Une goutte d\'encre est tombée sur le journal. Elle sait exactement de quoi tu parles.',
  'castagne|Et même si un tel document existait, ce serait un document interne, appartenant à la Compagnie. Toute diffusion serait un vol.',
], fx: { f: { castagne_sait_rapport: 1 } }, o: [{ t: 'Revenir.', go: 'castagne_1' }] },
castagne_flatter: { t: ['castagne|Enfin un homme raisonnable dans ce quartier. Si un jour la police ne vous suffit plus, la Compagnie paie bien ceux qui comprennent.', 'narr|Elle fait glisser deux billets sous la soucoupe. Cinq réals.'], fx: { cv: 'marche' }, o: [
  { t: 'Prendre les billets.', go: 'castagne_1', fx: { r: 5, cv: 'marche' } }, { t: 'Les laisser.', go: 'castagne_1', fx: { xp: 5 } }] },

// ================================================================ QUAI — CORPS
corps_1: { t: [
  'narr|La bâche verte. Deux agents en pèlerine montent la garde, l\'air de s\'ennuyer à mourir. En dessous, la forme d\'un homme. Une chaussure dépasse.',
  { si: 'f.iris', l: 'iris|Le légiste passe à six heures. D\'ici là, il est à nous.' },
], o: [
  { t: 'Soulever la bâche.', chk: { c: 'cuir', d: 8, ok: 'corps_regarde', ko: 'corps_nausee' }, si: '!f.corps_vu' },
  { t: 'Regarder le corps.', go: 'corps_regarde', si: 'f.corps_vu' },
  { t: 'Laisser le mort tranquille.', go: 'fin' }] },
corps_nausee: { t: ['narr|L\'odeur — l\'eau croupie, le gasoil, la mort — te monte au visage. Tu te retournes juste à temps pour vomir dans le sas.', 'iris|Prenez votre temps.'], fx: { pv: -1, f: { corps_vu: 1 } }, o: [{ t: 'Recommencer.', go: 'corps_regarde' }] },
corps_regarde: { t: [
  'narr|Gaspard Leduc. Cinquante-cinq ans, gros, chauve, le visage bleu et gonflé. Un costume du dimanche trempé, une seule chaussure. Ses doigts sont crispés.',
  'corps|…',
  '?perception:10|Une écume blanchâtre au coin des lèvres. De la vase sous les ongles.',
  '?geometrie:11|Les doigts écorchés. Il s\'est accroché à quelque chose de rugueux en tombant — de la pierre, le bord du bajoyer.',
  '?brume:12|Il a eu le temps d\'avoir peur. Beaucoup de temps. L\'eau tournait.',
], fx: { f: { corps_vu: 1 } }, o: [
  { t: 'Examiner la bouche et les poumons.', chk: { c: 'memoire', d: 10, ok: 'corps_noyade', ko: 'corps_noyade_ko' }, une: 1 },
  { t: 'Examiner le visage et le torse.', go: 'corps_coups', une: 1 },
  { t: 'Fouiller les poches.', go: 'corps_poches', une: 1 },
  { t: 'Regarder sa montre.', chk: { c: 'perception', d: 9, ok: 'corps_montre', ko: 'corps_montre_ko' }, une: 1 },
  { t: 'Parler au mort.', go: 'corps_parler', si: 'c("brume")>=4', une: 1 },
  { t: 'Rabattre la bâche.', go: 'fin' }] },
corps_noyade: { t: [
  'memoire|L\'écume, c\'est l\'air des poumons mêlé à l\'eau. On ne la trouve que chez les gens qui respiraient encore sous l\'eau. Tu as lu ça quelque part, dans une autre vie.',
  'deduction|Il était vivant quand il est tombé. Ce n\'est pas un corps jeté à l\'eau : c\'est un homme qui s\'est noyé.',
], fx: { i: ['noyade'], xp: 15, th: 'noye' }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_noyade_ko: { t: ['memoire|De l\'écume. C\'est… un signe de quelque chose. De quoi ? La page est blanche.', 'iris|Écume aux lèvres : noyade, il respirait en tombant. Je l\'ai lu dans le manuel, moi aussi.'], fx: { i: ['noyade'] }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_coups: { t: [
  'narr|Tu ouvres la chemise. Des ecchymoses jaunes et violettes sur les côtes, une autre à la mâchoire.',
  '?geometrie:9|Des coups de poing, donnés de face, par quelqu\'un de droitier et de lourd. Les bleus ont eu le temps de virer : plusieurs heures avant la mort.',
  'instinct|Une correction. Pas un meurtre. Ceux qui tuent n\'ont pas besoin de cogner autant.',
], fx: { i: ['ecchymoses'], f: { sait_morel: 1 }, xp: 10 }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_poches: { t: [
  'narr|Un mouchoir. Un paquet de tabac détrempé. Une clef plate. Pas de portefeuille, pas de papiers — mais dans la poche intérieure, un petit calepin noir gonflé d\'eau.',
  '?perception:11|Les pages sont collées, mais lisibles en partie : des dates, des sommes. « H.C. — 200 ». « H.C. — 200 ». Tous les mois depuis un an. Une page arrachée.',
  'deduction|H.C. Hélène Castagne ? On lui versait de l\'argent tous les mois. Pour quoi ?',
], fx: { obj: 'calepin', i: ['calepin'], f: { soupcon_castagne: 1 }, xp: 15 }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_montre: { t: ['narr|Une montre de gousset en laiton. Le verre est embué de l\'intérieur. Les aiguilles sont arrêtées : une heure quarante-sept.', 'deduction|L\'eau est entrée dans le boîtier quand il est tombé. Une heure quarante-sept. Voilà ton heure.'], fx: { i: ['montre'], xp: 10 }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_montre_ko: { t: ['narr|Une montre de gousset, embuée. Tu ne distingues pas les aiguilles.', 'iris|Une heure quarante-sept, je crois. Elle s\'est arrêtée dans l\'eau.'], fx: { i: ['montre'] }, o: [{ t: 'Continuer l\'examen.', go: 'corps_regarde' }] },
corps_parler: { t: [
  'toi|Gaspard. Qu\'est-ce qui s\'est passé ?',
  'corps|L\'eau baissait. Je marchais sur la passerelle, avec mon argent, avec mes papiers. La chaîne n\'était pas là. Et l\'eau baissait, baissait, et elle m\'a tiré.',
  'corps|Quelqu\'un tournait la manivelle. Je l\'entendais. Clic. Clic. Clic. Comme une horloge.',
  'sangfroid|Tu parles à un mort. Iris te regarde. Reprends-toi.',
], fx: { xp: 10, mo: -1, f: { voix_mort: 1 } }, o: [{ t: '…', go: 'corps_regarde' }] },
corps_parti: { t: ['narr|Le légiste a emporté Leduc. Il ne reste qu\'une flaque plus sombre que les autres et une chaussure que personne n\'a voulu ramasser.'], o: [{ t: '…', go: 'fin' }] },

// ================================================================ QUAI — PASSERELLE, CABESTAN, SAS
passerelle_1: { t: [
  'narr|Une passerelle de planches posée sur la porte aval de l\'écluse. Un garde-corps d\'un seul côté. De l\'autre, une chaîne de sécurité devrait barrer le vide. Elle pend, inerte, accrochée au poteau par un seul bout.',
  '?frisson:9|En dessous, quatre mètres de vide jusqu\'à l\'eau du sas. Si l\'écluse est vide, c\'est huit.',
], o: [
  { t: 'Examiner la chaîne.', chk: { c: 'mecanique', d: 10, ok: 'chaine_ok', ko: 'chaine_ko', mod: [['o("gants")&&f.gants_portes', 1, 'Gants de docker']] }, une: 1 },
  { t: 'Marcher sur la passerelle comme Leduc.', chk: { c: 'panache', d: 9, ok: 'passerelle_marche', ko: 'passerelle_glisse' }, une: 1 },
  { t: 'Reconstituer la chute.', chk: { c: 'geometrie', d: 12, ok: 'passerelle_chute', ko: 'passerelle_chute_ko', mod: [['i("noyade")', 1, 'Il s\'est noyé'], ['i("chaine")', 1, 'La chaîne décrochée']] }, une: 1 },
  { t: 'Revenir.', go: 'fin' }] },
chaine_ok: { t: [
  'narr|Les maillons sont intacts. Le crochet aussi. Rien n\'a cédé : la chaîne a été décrochée — on a soulevé le linguet, de la main, de l\'intérieur du crochet.',
  'mecanique|Il faut savoir comment ça marche. Le linguet est dur, rouillé, il faut le pousser vers le haut d\'un coup sec. Quelqu\'un de l\'écluse. Quelqu\'un d\'habitué.',
], fx: { i: ['chaine'], xp: 15 }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },
chaine_ko: { t: ['narr|Une chaîne. Un crochet. De la rouille. Cassée ? Décrochée ? Tu tires dessus, elle te reste dans la main.', 'iris|Le crochet est intact. On l\'a ouverte, elle ne s\'est pas cassée.'], fx: { i: ['chaine'] }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },
passerelle_marche: { t: ['narr|Tu marches sur les planches mouillées, les bras un peu écartés. Au milieu, la passerelle vibre : la porte d\'écluse en dessous gémit sous la pression de l\'eau.', 'panache|De nuit, ivre, avec un dossier sous le bras ? On peut traverser. Si personne ne touche à rien.'], fx: { xp: 5 }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },
passerelle_glisse: { t: ['narr|Ton pied part sur une planche moussue. Tu te rattrapes au garde-corps, le cœur au bord des lèvres. En dessous, l\'eau noire attend.', 'frisson|Voilà. Voilà ce qu\'il a vu. Mais lui n\'avait pas de garde-corps du bon côté.'], fx: { pv: -1, mo: -1 }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },
passerelle_chute: { t: [
  'geometrie|Il marchait vers la rive nord. Il est tombé côté sas, du côté sans chaîne, et il s\'est écorché les doigts sur le bajoyer : il était encore conscient, il a essayé de se retenir.',
  'geometrie|Mais un homme qui tombe dans un sas plein en ressort à la nage. Il y a des échelles tous les dix mètres. Alors le sas n\'était pas plein. Il se vidait — et l\'eau qui se vide fait un tourbillon contre les vannes.',
  'deduction|Quelqu\'un a vidé l\'écluse pendant qu\'il était dans l\'eau. Ou juste avant qu\'il traverse.',
], fx: { f: { theorie_vidange: 1 }, xp: 20 }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },
passerelle_chute_ko: { t: ['geometrie|Il est tombé. Vers le bas. C\'est à peu près tout ce que tu peux affirmer pour le moment.'], fx: { mo: -1 }, o: [{ t: 'Revenir.', go: 'passerelle_1' }] },

cabestan_1: { t: [
  'narr|Le cabestan aval : un tambour de fonte, une roue, une grande manivelle. C\'est lui qui ouvre les vannes de la porte aval et vide le sas vers le bassin.',
  '?mecanique:9|Il faut une bonne minute de manivelle pour vider le sas. Et ça claque à chaque tour : un cliquet, comme une horloge.',
], o: [
  { t: 'Examiner la manivelle.', chk: { c: 'perception', d: 11, ok: 'cabestan_graisse', ko: 'cabestan_rien', mod: [['f.orbe_pc', 3, 'Perception a remarqué un reflet']] }, une: 1 },
  { t: 'Essayer de la tourner.', chk: { c: 'carrure', d: 10, ok: 'cabestan_tourne', ko: 'cabestan_dur' }, une: 1 },
  { t: 'Revenir.', go: 'fin' }] },
cabestan_graisse: { t: ['narr|La poignée de la manivelle brille. Une graisse noire, épaisse, toute fraîche — elle colle encore aux doigts. Le reste du mécanisme est couvert d\'une rouille sèche de plusieurs semaines.', 'mecanique|On a graissé la poignée et l\'axe, et seulement eux. Pour que ça tourne vite. Et sans bruit.'], fx: { i: ['graisse'], xp: 15 }, o: [{ t: 'Revenir.', go: 'cabestan_1' }] },
cabestan_rien: { t: ['narr|De la rouille, de la fonte, des fientes de mouette. Rien qui te parle.'], o: [{ t: 'Revenir.', go: 'cabestan_1' }] },
cabestan_tourne: { t: ['narr|La manivelle tourne, étonnamment souple. Clic. Clic. Clic. Quelque part sous tes pieds, une vanne gronde et l\'eau du sas commence à tourner.', 'frisson|Clic. Clic. Clic. Comme une horloge. Arrête. Arrête tout de suite.'], fx: { xp: 5, f: { clic_entendu: 1 } }, o: [{ t: 'Revenir.', go: 'cabestan_1' }] },
cabestan_dur: { t: ['narr|Tu forces. Tes reins protestent. La manivelle tourne d\'un quart de tour et te revient dans le ventre.'], fx: { pv: -1 }, o: [{ t: 'Revenir.', go: 'cabestan_1' }] },
orbe_perception_cabestan: { t: ['perception|Là-bas. Le cabestan. Quelque chose brille sur la manivelle, comme de l\'huile au soleil. Le reste de la machine est terne.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },

sas_1: { t: [
  'narr|Le sas de l\'écluse : un long bassin de pierre entre deux portes de bois. La péniche « Constance » y dort, amarrée, en attendant que la grève finisse. L\'eau est verte et calme.',
], o: [
  { t: 'Regarder les murs du sas.', chk: { c: 'geometrie', d: 10, ok: 'sas_ligne', ko: 'sas_rien', mod: [['f.theorie_vidange', 2, 'Ta théorie de la vidange']] }, une: 1 },
  { t: 'Regarder l\'eau.', go: 'sas_eau', une: 1 },
  { t: 'Revenir.', go: 'fin' }] },
sas_ligne: { t: [
  'narr|Sur les bajoyers de pierre, au-dessus du niveau actuel, une ligne sombre et humide. Plus haut encore, la vieille ligne de mousse sèche, celle du niveau normal.',
  'geometrie|L\'écluse a été remplie puis vidée cette nuit. La pierre n\'a pas eu le temps de sécher. Or aucun bateau ne passe : la grève a tout arrêté depuis dix jours.',
  'deduction|Qui fait un éclusage en pleine nuit, sans bateau ? Celui qui tient les clefs de l\'écluse.',
], fx: { i: ['sas_nuit'], xp: 15, f: { soupcon_marthe: 1 } }, o: [{ t: 'Revenir.', go: 'sas_1' }] },
sas_rien: { t: ['narr|De la pierre. De la mousse. Des algues. Un sas.'], o: [{ t: 'Revenir.', go: 'sas_1' }] },
sas_eau: { t: ['narr|Dans l\'eau verte flottent un mégot, une plume de goéland et un bout de papier gris détrempé, coincé contre la coque de la péniche.', '?perception:10|Le papier porte un tampon : « Compagnie des Bassins — Service technique ». Le reste a fondu.'], fx: { f: { papier_eau: 1 } }, o: [{ t: 'Revenir.', go: 'sas_1' }] },
orbe_brume_ecluse: { t: [
  'ecluse|Tu m\'écoutes, toi. Les autres ne m\'écoutent jamais.',
  'ecluse|J\'ai les portes pourries, inspecteur. Le bois boit l\'eau depuis vingt ans. L\'an dernier, j\'ai lâché un garçon. Il réparait ma crapaudine. Je ne voulais pas.',
  'ecluse|Cette nuit, quelqu\'un m\'a fait respirer. Remplir, vider. Au milieu de la nuit. Une main que je connais bien.',
  'brume|C\'est une écluse. Les écluses ne parlent pas. Mais tu as entendu ce que tu as entendu.',
], fx: { xp: 10, f: { soupcon_marthe: 1 } }, o: [{ t: '…', go: 'fin' }] },
orbe_pave_quai: { t: ['pave|La ville retient son souffle. Les dockers attendent que quelqu\'un paie pour Leduc — pas pour qu\'on venge le mouchard, mais pour qu\'on ne leur colle pas le mort sur le dos.', 'pave|Si tu accuses le syndicat, le quartier brûle. Si tu accuses la Compagnie, c\'est toi qui brûles.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },
peniche_1: { t: ['narr|La « Constance », péniche de charbon, coque noire, rouf blanc écaillé. Une lampe brûle dans le rouf : le marinier y vit avec un chat et une radio.', '?pave:10|Le marinier ne parlera pas aux flics. Mais il a dû entendre l\'eau bouger, cette nuit : sa coque a dû descendre de deux mètres.'], o: [
  { t: 'Frapper au rouf.', chk: { c: 'persuasion', d: 11, ok: 'peniche_ok', ko: 'peniche_ko' }, une: 1 }, { t: 'Revenir.', go: 'fin' }] },
peniche_ok: { t: ['narr|Un vieux marinier en tricot entrouvre la porte. Le chat passe entre ses jambes.', 'narr|« Cette nuit ? Je dormais. Et puis le bateau s\'est mis à descendre, d\'un coup, et les amarres ont grincé comme des violons. J\'ai regardé l\'heure : deux heures moins le quart. J\'ai cru à une crue à l\'envers. »', 'narr|« Je suis pas sorti. On sort pas, la nuit, quand l\'écluse bouge toute seule. »'], fx: { i: ['sas_nuit'], xp: 15, f: { marinier: 1 } }, o: [{ t: 'Le remercier.', go: 'fin' }] },
peniche_ko: { t: ['narr|« Police ? J\'ai rien vu, j\'ai rien entendu, j\'ai un chat. Bonne journée. »', 'narr|La porte claque.'], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },

// ================================================================ LULU
lulu_1: { t: [
  { si: 'f.lulu_vu && G.pens.chanson && !f.mr_lulu', l: 'lulu|« Oh la fille de Brest, oh la fille de Brest… » Tout le quai la chante depuis hier, chef. T\'es célèbre.' },
  { si: 'f.lulu_vu && G.porte.lunettes', l: 'lulu|Les lunettes de soleil, sous la pluie ? T\'as l\'air d\'un chanteur de bal, chef.' },
  { si: '!f.lulu_vu', l: 'narr|Un gamin de quinze ans, casquette trop grande, écharpe rouge, une pile de « Gazette du Port » sous le bras. Il te regarde de bas en haut, puis de haut en bas, et ricane.' },
  { si: '!f.lulu_vu', l: 'lulu|Hé, c\'est le flic qui chante ! « La fille de Brest, oh la fille de Brest »… T\'as une sale tête, chef. Tu veux le journal ? Y a ta photo nulle part dedans.' },
  { si: 'f.lulu_vu', l: 'lulu|Re-chef. La Gazette, c\'est toujours un demi-réal.' },
], fx: { f: { lulu_vu: 1 } }, o: [
  { t: 'Acheter un journal (1 réal).', go: 'lulu_journal', si: 'r>=1', une: 1 },
  { t: '« Tu étais où cette nuit ? »', go: 'lulu_nuit', une: 1 },
  { t: '« Tu as vu Leduc, hier soir ? »', go: 'lulu_leduc', une: 1, si: 'f.nom_victime' },
  { t: '« Qui tient l\'écluse ? »', go: 'lulu_ecluse', une: 1 },
  { t: '« Dis-moi ce que tu as vu à deux heures. » (insister)', chk: { c: 'autorite', d: 11, ok: 'lulu_vu_ok', ko: 'lulu_vu_ko', mod: [['f.journal_achete', 2, 'Tu lui as acheté un journal']] }, si: 'f.lulu_nuit_ment && !i("lumiere")', une: 1 },
  { t: '« Je ne vais pas te faire d\'ennuis. Raconte. » (doucement)', chk: { c: 'compassion', d: 10, ok: 'lulu_vu_ok', ko: 'lulu_vu_ko2', mod: [['f.journal_achete', 2, 'Tu lui as acheté un journal'], ['i("loic")', 1, 'Tu sais pour Loïc']] }, si: 'f.lulu_nuit_ment && !i("lumiere")', une: 1 },
  { t: 'Le laisser vendre ses journaux.', go: 'fin' }] },
lulu_journal: { t: ['lulu|Merci, chef ! T\'es moins radin que t\'en as l\'air.', 'narr|À la une : « GRÈVE : LA COMPAGNIE NE CÉDERA PAS ». En page 3 : « Un contremaître retrouvé noyé à l\'écluse 3. La thèse de l\'accident privilégiée. »', 'pave|« Privilégiée » par qui ? Le journal appartient à un cousin du directeur de la Compagnie. Tout le monde le sait.', 'pave|Mais l\'article n\'est pas signé. Et la fille qui fait les faits divers, Arnaud, on dit qu\'elle ne lâche jamais rien. La Gazette est rue des Cordiers, derrière le Phare.'], fx: { r: -1, f: { journal_achete: 1, sait_gazette: 1 } }, o: [{ t: 'Revenir.', go: 'lulu_1' }] },
lulu_nuit: { t: ['lulu|Au lit, chef. Comme un enfant sage. J\'ai rien vu, j\'ai dormi comme une souche.', '?comedie:9|Il ment. Il ment mal, en plus : il a regardé la maison de l\'éclusière en disant « rien ».'], fx: { f: { lulu_nuit_ment: 1 } }, o: [{ t: 'Revenir.', go: 'lulu_1' }] },
lulu_leduc: { t: ['lulu|Le gros Gaspard ? Il sortait du Phare vers une heure, avec un dossier gris et l\'air content. Il m\'a même donné une pièce, ce radin. Première fois en quinze ans.', 'lulu|Plus tôt, vers onze heures, Fanch et Tonio, les gars de Morel, l\'ont coincé derrière l\'entrepôt. Ils l\'ont secoué un peu. Il l\'avait mérité, ce mouchard.'], fx: { i: ['rapport', 'passage_tabac'], f: { sait_morel: 1 }, xp: 10 }, o: [{ t: 'Revenir.', go: 'lulu_1' }] },
lulu_ecluse: { t: ['lulu|La vieille Marthe. Elle habite la maison au bord, là. Elle fait tout toute seule depuis que Loïc est mort. Loïc, c\'était… il m\'apprenait à pêcher.', 'compassion|Sa voix a changé. Il a remonté son écharpe sur son menton.'], fx: { f: { marthe_vue: 1 }, xp: 5 }, o: [{ t: 'Revenir.', go: 'lulu_1' }] },
lulu_vu_ok: { t: [
  'lulu|…',
  'lulu|Bon. Je dormais pas. Je regardais les bateaux depuis le toit de l\'entrepôt, je fais ça quand j\'arrive pas à dormir.',
  'lulu|Vers deux heures, y avait de la lumière chez Marthe. Et quelqu\'un au cabestan, là-bas. Avec un châle. Ça tournait la manivelle. Clic, clic, clic, on entendait d\'en haut.',
  'lulu|Je dirai rien à personne d\'autre. Marthe, c\'est la mère de Loïc. Tu comprends, chef ?',
], fx: { i: ['lumiere'], xp: 20 }, o: [{ t: '« Je comprends. »', go: 'lulu_1' }] },
lulu_vu_ko: { t: ['lulu|T\'es pas mon père. T\'es même pas un vrai flic, t\'as dormi sur le comptoir. Salut !', 'narr|Il file entre les caisses avec ses journaux.'], fx: { mo: -1, f: { lulu_fache: 1 } }, o: [{ t: '…', go: 'fin' }] },
lulu_vu_ko2: { t: ['lulu|Rien du tout, je te dis. Lâche-moi, chef.', 'compassion|Il a peur. Pas de toi : pour quelqu\'un.'], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },

// ================================================================ MARTHE
cabane_porte: { t: [
  { si: 'j==2 && h>=840 && h<960', l: 'narr|La porte est fermée à clef. Un mot punaisé : « Au marché. Retour 4 h. M.K. »' },
  { si: '!(j==2 && h>=840 && h<960)', l: 'narr|Une petite maison de brique peinte, un toit de tôle, une fenêtre éclairée même en plein jour. Une odeur de soupe et de charbon.' },
], o: [
  { t: 'Entrer. Elle t\'a dit que tu pouvais.', go: '@maison', si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)' },
  { t: 'Frapper.', go: 'marthe_1', si: '!(j==2 && h>=840 && h<960)' },
  { t: 'Crocheter la serrure pendant son absence.', chk: { c: 'mecanique', d: 12, rouge: 1, ok: 'cabane_entre', ko: 'cabane_entre_ko' }, si: 'j==2 && h>=840 && h<960 && !f.cabane_fouillee' },
  { t: 'Revenir.', go: 'fin' }] },
cabane_entre: { t: ['narr|La serrure cède avec un soupir. Tu entres.', { si: 'f.iris', l: 'iris|Je n\'ai rien vu. Je regarde les mouettes. Faites vite.' }], fx: { f: { cabane_fouillee: 1 } }, o: [{ t: 'Entrer.', go: '@maison' }] },
cabane_entre_ko: { t: ['narr|Le crochet casse dans la serrure. Un voisin crie depuis la péniche. Tu t\'éloignes en sifflotant, mal.', { si: 'f.iris', l: 'iris|Vous auriez pu demander, vous savez. Aux gens, on peut demander.' }], fx: { mo: -1, f: { cabane_ratee: 1 } }, o: [{ t: '…', go: 'fin' }] },
cabane_gants: { t: ['narr|De la graisse noire, épaisse. La même que sur la manivelle du cabestan.', { si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', l: '?comedie:10|Marthe a vu ton regard. Elle remue sa soupe un peu plus fort, sans se retourner.' }], fx: { i: ['gants_gras'], xp: 15 }, o: [{ t: 'Les reposer.', go: 'fin' }] },
cabane_pages: { t: ['narr|Tu te brûles les doigts mais tu sauves trois feuillets roussis. Papier à en-tête de la Compagnie des Bassins, service technique.', 'narr|« Inspection de l\'écluse n°3. Portes amont et aval : bois pourri à cœur, crapaudines fendues. Risque de rupture. Remplacement urgent. — G. Leduc, contremaître. 14 mars 1976. »', 'narr|En travers, à l\'encre rouge : « Classer. Pas de budget. H.C. »', { si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', l: 'marthe|… Gardez-les. Ça ne le ramènera pas.' }, 'deduction|Mars 1976. Loïc est mort en 1977, écrasé par une porte qui a cédé. La Compagnie savait. Leduc savait. Et il a vendu son silence pendant un an.'], fx: { i: ['rapport_brule'], xp: 25 }, o: [{ t: 'Plier les feuillets dans ta poche.', go: 'fin' }] },
cabane_pages_ko: { t: ['narr|Tu tends la main, une bûche s\'effondre, les pages partent en flammes devant toi. Il te reste un coin de papier : « …Leduc, contremaî… ».'], fx: { pv: -1, mo: -1 }, o: [{ t: 'Souffler sur tes doigts.', go: 'fin' }] },

maison_photo: { t: ['narr|Au mur, la photo d\'un jeune homme qui rit, en ciré jaune, sur cette même écluse. Au crayon, dans la marge : « Loïc, 1975 ».', { si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', l: 'marthe|Il riait tout le temps. Même le jour où… Non. Laissez ça.' }, '?compassion:9|Le ciré jaune pend encore au clou, près du lit. Personne ne l\'a décroché depuis un an.', 'brume|Une bougie brûle sous la photo. En plein jour. On ne veille pas un mort pendant un an sans que quelque chose, à la fin, se mette à bouger.'], fx: { i: ['loic'] }, o: [{ t: '…', go: 'fin' }] },
maison_gants: { t: ['narr|Près du poêle, sur un tabouret, une paire de gants de laine noircis, raides comme du carton.'], o: [
  { t: 'Les prendre et les examiner.', go: 'cabane_gants', si: '!i("gants_gras")' },
  { t: 'Laisser.', go: 'fin' }] },
maison_poele: { t: ['narr|Le poêle ronfle. La petite porte rougeoie.', { si: '!i("rapport_brule")', l: 'narr|Dans les cendres, des pages qui n\'ont pas fini de brûler. Un en-tête imprimé se recroqueville.' }, { si: 'i("rapport_brule")', l: 'narr|Il ne reste que des cendres. Tu as déjà ce qu\'il y avait à prendre.' }], o: [
  { t: 'Sortir les pages du poêle.', chk: { c: 'reflexes', d: 9, rouge: 1, ok: 'cabane_pages', ko: 'cabane_pages_ko' }, une: 1, si: '!i("rapport_brule")' },
  { t: 'Tendre les mains vers la chaleur.', go: 'maison_chaleur', une: 1 },
  { t: 'Laisser.', go: 'fin' }] },
maison_chaleur: { t: ['narr|La chaleur remonte dans tes manches. Une minute, tu oublies pourquoi tu es là.', 'volonte|Une minute. Pas deux.'], fx: { mo: 1 }, o: [{ t: '…', go: 'fin' }] },
maison_fenetre: { t: ['narr|Par la fenêtre, le cabestan aval. À dix pas. Juste en face.', 'geometrie|De cette chaise, près de la vitre, elle voit la manivelle sans se lever. Et la passerelle. Et quiconque la traverse, la nuit, en rentrant du Phare Borgne.', '?deduction:11|Il y a un creux dans le coussin de la chaise. Quelqu\'un s\'assoit ici souvent, longtemps. On ne guette pas une écluse : on guette un homme.'], fx: { f: { guet: 1 } }, o: [{ t: '…', go: 'fin' }] },
maison_table: { t: ['narr|Une toile cirée rouge, une soupière, une seule assiette.', { si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', l: 'marthe|Il en reste. Il en reste toujours. Je fais pour deux. L\'habitude.' }, '?chimie:8|Pas une bouteille dans toute la maison. Elle n\'a même pas ça pour tenir.'], o: [
  { t: 'Reprendre de la soupe.', go: 'maison_soupe', si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', une: 1 },
  { t: '…', go: 'fin' }] },
maison_soupe: { t: ['narr|Elle te ressert sans un mot. C\'est chaud. C\'est bon. Tu as un peu honte.'], fx: { pv: 1 }, o: [{ t: '…', go: 'fin' }] },
maison_lit: { t: ['narr|Un lit étroit, fait au carré. Sur la chaise, un châle de laine plié en quatre.', '?perception:10|Les franges du châle sont encore humides, et raides de sel. Il a pris la pluie et les embruns. Cette nuit, la pluie a commencé vers une heure et demie.'], fx: { f: { lit_vu: 1 } }, o: [
  { t: 'Toucher le châle.', go: 'maison_chale', si: '!f.chale_humide' },
  { t: '…', go: 'fin' }] },
maison_chale: { t: ['narr|Humide. Froid. Ça sent l\'eau du bassin, pas la pluie de la ville.', { si: 'f.marthe_invite && !(j==2 && h>=840 && h<960)', l: 'marthe|Posez ça.' }, 'frisson|Elle est sortie cette nuit. Près de l\'eau.'], fx: { f: { chale_humide: 1 }, xp: 10 }, o: [{ t: 'Le reposer.', go: 'fin' }] },

marthe_1: { t: [
  { si: 'f.marthe_parle && G.pens.chanson', l: 'marthe|C\'est vous qui chantiez « La fille de Brest » au Phare ? Loïc la chantait aussi. Faux, comme vous.' },
  { si: '!f.marthe_parle', l: 'narr|Une femme maigre, la soixantaine, un foulard bleu sur les cheveux gris, un châle de laine. Ses mains sont noires jusqu\'aux poignets.' },
  { si: '!f.marthe_parle', l: 'marthe|Police. Je me disais bien. Entrez pas, j\'ai pas fait le ménage. Demandez ce que vous voulez, d\'ici.' },
  { si: 'f.marthe_parle', l: 'marthe|Encore vous.' },
], fx: { f: { marthe_parle: 1, marthe_vue: 1 } }, o: [
  { t: '« Vous avez vu quelque chose cette nuit ? »', go: 'marthe_nuit', une: 1 },
  { t: '« Parlez-moi de l\'écluse. »', go: 'marthe_ecluse', une: 1 },
  { t: '« Vos mains sont noires. »', go: 'marthe_mains', une: 1, si: 'i("graisse")' },
  { t: '« Je suis désolé pour votre fils. »', go: 'marthe_loic', si: 'i("loic")', une: 1 },
  { t: '« L\'écluse a été vidée cette nuit. Vous seule avez les clefs. »', go: 'marthe_sas', si: 'i("sas_nuit")', une: 1 },
  { t: '« Je peux entrer ? »', chk: { c: 'persuasion', d: 13, ok: 'marthe_entrer', ko: 'marthe_entrer_ko', mod: [['i("loic")', 2, 'Tu sais pour Loïc'], ['f.poing_dit', 1, 'Tu as pris le parti des dockers']] }, si: '!f.cabane_fouillee', une: 1 },
  { t: 'Prendre congé.', go: 'fin' }] },
marthe_nuit: { t: ['marthe|J\'ai dormi. À mon âge, quand on dort, on dort.', '?comedie:10|Trop vite. La phrase était prête, comme celle de Castagne. Tout le monde a préparé ses phrases, dans ce quartier.', '?compassion:9|Elle n\'a pas dormi. Ça se voit aux yeux, aux mains. Elle n\'a peut-être pas dormi depuis un an.'], o: [{ t: 'Revenir.', go: 'marthe_1' }] },
marthe_ecluse: { t: ['marthe|C\'est la plus vieille du port. Mon père l\'a tenue, mon mari l\'a tenue, mon fils devait la tenir. Elle est fatiguée. Le bois est fatigué. La Compagnie dit que tout va bien.', 'marthe|Quand on remplit, ça prend quatre minutes. Quand on vide, une. Il faut graisser souvent, sinon ça grince à réveiller les morts.', 'mecanique|Elle parle de son écluse comme d\'une vieille vache. Elle la connaît dans le noir.'], fx: { th: 'geometre' }, o: [{ t: 'Revenir.', go: 'marthe_1' }] },
marthe_mains: { t: ['marthe|C\'est la graisse. J\'ai graissé le cabestan ce matin. C\'est mon travail.', '?perception:11|Ce matin ? La graisse de ses mains a eu le temps de sécher et de craqueler dans les plis. Elle date d\'hier, d\'avant l\'aube.'], fx: { f: { marthe_ment_graisse: 1 } }, o: [{ t: 'Revenir.', go: 'marthe_1' }] },
marthe_loic: { t: ['marthe|…', 'marthe|Il avait vingt-deux ans. Il voulait se marier en juin. La porte est tombée sur lui pendant qu\'il réparait le pivot, et la Compagnie a envoyé une couronne de fleurs et un chèque de quatre cents réals. Quatre cents.', 'marthe|Allez-vous-en, maintenant.'], fx: { i: ['loic'], mo: -1, xp: 10 }, o: [{ t: 'Partir.', go: 'fin' }] },
marthe_sas: { t: ['marthe|Personne n\'a touché à mon écluse.', 'narr|Elle a dit ça en regardant le cabestan, pas toi.', 'frisson|Elle a peur. Ou alors, elle est fatiguée d\'avoir peur.'], o: [{ t: 'Revenir.', go: 'marthe_1' }] },
marthe_entrer: { t: ['marthe|… Entrez. Essuyez vos pieds. Vous voulez de la soupe ? Personne ne mange ma soupe, depuis.', 'narr|Elle te sert une assiette. Tu la manges. Elle te regarde manger comme on regarde un fils.'], fx: { pv: 1, mo: 1, f: { cabane_fouillee: 1, marthe_invite: 1 } }, o: [{ t: 'Regarder la pièce pendant qu\'elle remue la soupe.', go: '@maison' }] },
marthe_entrer_ko: { t: ['marthe|Non.', 'narr|La porte se referme. Doucement. C\'est pire que si elle avait claqué.'], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },

// ================================================================ LA GAZETTE
simone_1: { t: [
  { si: '!f.simone_vue', l: 'narr|Une femme d\'une trentaine d\'années, cheveux courts, manches retroussées, tape à deux doigts sans regarder le clavier. Un crayon derrière chaque oreille.' },
  { si: '!f.simone_vue', l: 'simone|Simone Arnaud, la Gazette. Si vous venez pour la grève, prenez un numéro. Si vous venez pour le noyé, asseyez-vous.' },
  { si: 'f.simone_vue', l: 'simone|L\'inspecteur sans mémoire. Du nouveau ?' },
  { si: '!f.mr_simone_iris && f.iris', l: 'simone|Et vous avez amené la lieutenante du commissariat central. On vous a mis une nounou, inspecteur ?' },
  '?pave:9|La seule personne du quartier qui n\'a pas peur de la Compagnie. Ou qui fait très bien semblant.',
], fx: { f: { simone_vue: 1 } }, o: [
  { t: '« Leduc est venu vous voir, cette nuit-là. »', chk: { c: 'persuasion', d: 12, ok: 'simone_leduc', ko: 'simone_leduc_ko', mod: [['i("calepin")', 2, 'Tu lui montres le calepin de Leduc'], ['f.gazette_franc', 1, 'Tu lui as parlé franchement'], ['G.porte.cravate', -1, 'Cette cravate']] }, si: '!i("confession")', une: 1 },
  { t: '« Que dit la Gazette de la grève ? »', go: 'simone_greve', une: 1 },
  { t: '« Parlez-moi de Loïc Kerjean. »', go: 'simone_loic', si: 'i("loic")', une: 1 },
  { t: '« Je ne me souviens de rien. Même pas de mon nom. Je n\'ai que ce dossier. »', go: 'simone_franc', si: '!f.gazette_franc', une: 1 },
  { t: '« Si je vous apporte la vérité, vous l\'imprimez ? »', go: 'simone_imprime', si: 'i("confession")||i("rapport_brule")', une: 1 },
  { t: 'Prendre congé.', go: 'fin' }] },
simone_franc: { t: ['simone|…Vous êtes sérieux.', 'narr|Elle arrête de taper. Pour la première fois, elle te regarde vraiment.', 'simone|Un flic qui avoue qu\'il ne sait rien. C\'est la meilleure nouvelle de la semaine.', 'compassion|Elle a baissé la garde d\'un cran. Pas plus.'], fx: { f: { gazette_franc: 1 }, xp: 5 }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
simone_leduc: { t: ['simone|… Bon. Vous ne l\'avez pas entendu de moi.', 'simone|Il est venu à une heure moins le quart. Saoul, mais pas comme d\'habitude : un saoul triste. Un dossier gris sous le bras.', 'simone|Il voulait me vendre « la vérité sur l\'écluse 3 ». Cinq cents réals. Je ne paie pas les gens qu\'on a déjà payés pour se taire.', 'simone|Alors il a ri. Il a dit : « Tant pis. Je vais la donner pour rien, à la seule personne qui la mérite. » Et il est parti vers les écluses. Il était une heure vingt.', 'deduction|La seule personne qui la mérite. Celle qui a perdu quelque chose à cause de ce dossier.', 'brume|Il n\'est pas allé se cacher. Il est allé se confesser.'], fx: { i: ['confession'], xp: 20 }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
simone_leduc_ko: { t: ['simone|Mes sources sont mes sources. Même quand elles sont mortes. Surtout quand elles sont mortes.', 'volonte|Elle a fermé une porte. Il y a peut-être une meilleure façon de frapper : lui montrer ce que tu as, ou ce que tu n\'as pas.'], fx: { mo: -1 }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
simone_greve: { t: ['simone|La Compagnie veut reprendre le quai mercredi soir. Si elle y arrive, la grève est finie, et l\'affaire Leduc avec : « close par la direction ».', 'simone|Un contremaître mort en pleine grève, c\'est pratique. Les dockers disent que c\'est la Compagnie, la Compagnie dit que c\'est les dockers. Personne ne veut que ce soit autre chose.', 'eloquence|Elle te teste. Elle veut savoir si tu cherches un coupable ou une vérité.'], fx: { f: { sait_morel: 1 } }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
simone_loic: { t: ['simone|Mars 1977. J\'ai écrit l\'article moi-même. La Compagnie a fait dire que le petit avait « commis une imprudence ». Mon rédacteur en chef a coupé tout le reste.', 'simone|Sa mère est venue ici, le lendemain. Elle n\'a pas pleuré. Elle a demandé si quelqu\'un savait, avant. Je n\'ai pas su quoi lui répondre.', '?compassion:10|Simone n\'a pas oublié non plus. Le coin d\'une vieille coupure dépasse du tiroir du haut.'], fx: { xp: 5 }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
simone_imprime: { t: ['simone|Si c\'est vrai, si c\'est solide, et si ça tient debout devant un avocat de la Compagnie : oui. En première page.', 'simone|Mais je vous préviens, inspecteur. La vérité, une fois imprimée, elle ne choisit pas qui elle écrase.', 'compassion|Elle pense à Marthe. Elle aussi, elle a deviné.'], fx: { f: { gazette_ok: 1 } }, o: [{ t: 'Revenir.', go: 'simone_1' }] },
gazette_archives: { t: ['narr|Des boîtes de carton empilées, une par mois, depuis 1952. L\'odeur du papier qui jaunit.', '?memoire:9|Mars 1977. Tu ne sais pas pourquoi cette date. Ta main, elle, a l\'air de savoir.'], o: [
  { t: 'Chercher mars 1977.', go: 'gazette_article', si: '!f.article_loic' },
  { t: 'Refermer.', go: 'fin' }] },
gazette_article: { t: ['narr|« DRAME À L\'ÉCLUSE N°3 — UN JEUNE ÉCLUSIER ÉCRASÉ PAR UNE PORTE. » Une photo floue : un ciré jaune sous une bâche.', 'narr|En bas de colonne, une phrase soulignée deux fois au crayon : « La Compagnie des Bassins assure que l\'ouvrage avait été inspecté et jugé sûr. »', 'deduction|Inspecté. Par qui ? Par le contremaître de l\'écluse. Par Gaspard Leduc.'], fx: { i: ['loic'], f: { article_loic: 1 }, xp: 10 }, o: [{ t: 'Remettre la boîte.', go: 'fin' }] },
gazette_rotative: { t: ['narr|La rotative dort. Un monstre de fonte, de rouleaux et d\'encre, qui sent le pétrole et le plomb.', '?mecanique:10|Elle est calée pour un tirage de nuit, encre faite, papier engagé. Quelqu\'un attend de pouvoir imprimer quelque chose de gros.', 'imagination|Demain, ton nom sortira peut-être de cette gueule noire. Ou celui d\'une vieille femme.'], o: [{ t: '…', go: 'fin' }] },
gazette_epreuves: { t: ['narr|Les épreuves de demain sèchent sur un fil : « GRÈVE : LA COMPAGNIE NE CÉDERA PAS ». En bas de page, un entrefilet laissé blanc, et au crayon : « LEDUC — attendre la police ? »', 'autorite|Elle t\'attend. Toi. C\'est presque flatteur.'], o: [{ t: '…', go: 'fin' }] },
gazette_redac: { t: ['narr|Le bureau du rédacteur en chef. Vide. Une tasse froide, un cendrier plein, une lettre à en-tête de la Compagnie : « …concernant nos annonces pour l\'année prochaine… »', 'pave|La Compagnie paie les annonces. La Compagnie paie tout. Sauf Simone Arnaud, apparemment.'], o: [{ t: '…', go: 'fin' }] },

// ================================================================ MOREL & SYNDICAT
grevistes_1: { t: ['narr|Une vingtaine de dockers autour d\'un brasero, sous la banderole « LES QUAIS SONT À CEUX QUI LES PORTENT ». Ils se taisent quand tu approches.', 'grevistes|C\'est le flic qui chante. Va voir Morel, à la Bourse du travail, si t\'as des questions. Nous, on a rien à dire.'], fx: { f: { sait_morel: 1 } }, o: [
  { t: '« Courage, camarades. »', go: 'grevistes_poing', une: 1 },
  { t: '« Rentrez chez vous. Le travail reprendra. »', go: 'grevistes_poigne', une: 1 },
  { t: 'Partir vers la Bourse du travail.', go: '@syndicat' }, { t: 'Revenir.', go: 'fin' }] },
grevistes_poing: { t: ['grevistes|… Un flic qui dit « camarades ». On aura tout vu.', 'narr|Quelqu\'un te tend un quart de café brûlant.'], fx: { cv: 'poing', mo: 1, f: { poing_dit: 1 } }, o: [{ t: '…', go: 'fin' }] },
grevistes_poigne: { t: ['narr|Un crachat atterrit à vingt centimètres de ta chaussure. Il n\'était pas là par hasard.'], fx: { cv: 'poigne', mo: -1 }, o: [{ t: '…', go: 'fin' }] },
morel_1: { t: [
  { si: 'f.morel_vu && (G.cv.poing||0)>=2', l: 'morel|On m\'a dit qu\'un flic parlait de nous comme de « camarades ». Je voulais voir ça de près.' },
  { si: 'f.morel_vu && (G.cv.poigne||0)>=2', l: 'morel|Il paraît que vous voulez « mettre fin au désordre ». Asseyez-vous loin du poêle, inspecteur. Il fait chaud pour les gens comme vous.' },
  { si: '!f.morel_vu', l: 'narr|Un colosse chauve à barbe noire, assis au bout de la table comme au bout du monde. Une tasse de café disparaît dans sa main.' },
  { si: '!f.morel_vu', l: 'morel|Bastien Morel, secrétaire du syndicat des dockers. Vous venez me mettre Leduc sur le dos, inspecteur ? Allez-y. Tout le monde attend que vous le fassiez.' },
  { si: 'f.morel_vu', l: 'morel|Inspecteur.' },
], fx: { f: { morel_vu: 1 } }, o: [
  { t: '« Où étiez-vous cette nuit ? »', go: 'morel_alibi', une: 1 },
  { t: '« Vos hommes ont frappé Leduc à onze heures. »', go: 'morel_tabac', si: 'i("passage_tabac")||i("ecchymoses")', une: 1 },
  { t: '« Leduc vendait vos noms à la Compagnie. »', go: 'morel_mouchard', si: 'f.leduc_mouchard', une: 1 },
  { t: '« Et l\'écluse ? Les portes ? »', go: 'morel_portes', une: 1 },
  { t: '« Je suis avec vous. La Compagnie est pourrie. »', go: 'morel_poing', une: 1 },
  { t: '« Votre grève tue ce port. »', go: 'morel_poigne', une: 1 },
  { t: 'Prendre congé.', go: 'fin' }] },
morel_alibi: { t: ['morel|Ici. L\'assemblée a fini à une heure et demie. Ensuite on a bu, à douze, jusqu\'à ce que le jour se lève. Le registre est là, sur la table, signé. Douze bouches pour vous le dire.'], fx: { f: { morel_alibi_dit: 1 } }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
morel_tabac: { t: ['morel|Oui. Fanch et Tonio. Je leur ai dit de lui faire peur, pas de le casser. Un mouchard, ça se secoue, ça se jette pas à l\'eau. On n\'est pas la Compagnie.', 'morel|Mettez-moi les menottes pour ça si vous voulez. Mais je l\'ai pas tué. Et mes gars non plus : ils étaient ici à une heure, ils ont signé.', 'comedie|Il dit vrai. Il a l\'air presque soulagé de l\'avouer.'], fx: { i: ['passage_tabac'], xp: 10 }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
morel_mouchard: { t: ['morel|Je le savais. Tout le monde le savait. Trois gars ont été renvoyés à cause de ses listes. Si j\'avais voulu le tuer, je l\'aurais fait il y a six mois.', 'morel|Et puis vous voulez savoir ? Je suis presque content qu\'il soit mort. Mais je l\'ai pas aidé à mourir. Il y a une différence. Elle compte, chez nous.'], fx: { xp: 5 }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
morel_portes: { t: ['morel|Les portes de la 3 sont pourries depuis dix ans. On l\'a écrit à la Compagnie quatre fois. Le petit Kerjean est mort dessous l\'an dernier. C\'est pour ça aussi qu\'on fait grève : pour qu\'il y en ait pas un autre.', 'morel|Leduc était contremaître de la 3. S\'il y avait un papier sur ces portes, c\'est lui qui l\'avait écrit, ou lui qui l\'avait enterré.'], fx: { i: ['loic'], xp: 10, f: { marthe_vue: 1 } }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
morel_poing: { t: ['morel|Un flic qui parle comme un tract. Vous êtes malade ou vous êtes sincère ?', 'narr|Il rit. Toute la salle rit. Ce n\'est pas méchant.'], fx: { cv: 'poing', f: { poing_dit: 1 } }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
morel_poigne: { t: ['morel|Ce port tuait déjà avant la grève, inspecteur. Il tuait juste en silence.', 'narr|La salle se tait. Tu sens les regards comme des crochets.'], fx: { cv: 'poigne', mo: -1 }, o: [{ t: 'Revenir.', go: 'morel_1' }] },
registre_1: { t: ['narr|Un registre noir, à colonnes. Hier : « Assemblée générale, 21 h – 1 h 30. Présents : 46. » Douze signatures sous la mention « Veillée au local jusqu\'à l\'aube », dont celles de Morel, de François « Fanch » Le Goff et d\'Antonio « Tonio » Ruiz.', '?deduction:9|Morel, Fanch et Tonio étaient ici à 1 h 47. Si le registre ne ment pas, ils ne sont pas tes hommes.'], fx: { i: ['alibi_morel'], xp: 10 }, o: [{ t: 'Revenir.', go: 'fin' }] },
tableau_1: { t: ['narr|À la craie : « REVENDICATIONS : 1. Salaires +12 %. 2. Réembauche des 3 renvoyés. 3. REMPLACEMENT DES PORTES DE L\'ÉCLUSE 3 — PLUS JAMAIS ÇA. » En dessous, quelqu\'un a dessiné une croix et écrit « Loïc ».'], fx: { i: ['loic'] }, o: [{ t: '…', go: 'fin' }] },
dockers_1: { t: ['narr|Deux dockers jouent aux cartes. Le plus large a les jointures écorchées.', 'narr|« Fanch. Et lui, c\'est Tonio. Oui, on l\'a secoué, le gros. Il pleurait comme un veau. On l\'a laissé derrière l\'entrepôt, debout, avec ses deux yeux. Après on est venus ici, et on a pas bougé. »'], fx: { i: ['passage_tabac'] }, o: [{ t: '…', go: 'fin' }] },
poele_1: { t: ['narr|Un poêle en fonte qui ronfle. Tu tends les mains. La chaleur remonte dans tes bras comme une bonne nouvelle.'], fx: { mo: 1 }, o: [{ t: '…', go: 'fin' }] },
orbe_pave_syndicat: { t: ['pave|Ces hommes ont peur de toi, et ils ont raison : un flic peut finir leur grève en une phrase. « Le syndicat a tué Leduc. » Une phrase, et tout s\'effondre.', 'pave|Ils ont peur, mais ils te regardent quand même dans les yeux. Ce n\'est pas le regard de coupables.'], fx: { xp: 5 }, o: [{ t: '…', go: 'fin' }] },

// ================================================================ LE RAPPORT À IRIS (façon Overboard : sujet par sujet, marques contre chacun)
// Compteurs : f.m_marthe, f.m_morel, f.m_castagne, f.m_accident ; faits établis : f.r_noyade, r_heure, r_chaine, r_vidange, r_loic, r_silence.
rapport_debut: { t: [
  'iris|Bien. On fait comme au commissariat : je pose les sujets dans l\'ordre, vous me dites ce que vous en tirez, et je joue l\'avocat du diable.',
  'iris|À la fin, je vous dirai si votre dossier tient debout. S\'il ne tient pas, on retournera chercher. Personne n\'est arrêté sur une intuition.',
  'instinct|Elle ne te donnera pas la réponse. Elle va juste te regarder construire, pierre par pierre, et pousser sur celles qui bougent.',
], fx: { f: { m_marthe: 0, m_morel: 0, m_castagne: 0, m_accident: 0, r_noyade: 0, r_heure: 0, r_chaine: 0, r_vidange: 0, r_loic: 0, r_silence: 0, morel_blanchi: 0, castagne_blanchie: 0 }, oublie: 'rap_' }, o: [
  { t: 'Commencer.', go: 'rap_cause' }, { t: '« Pas encore. »', go: 'fin' }] },
rap_cause: { t: ['iris|Un. Comment est-il mort ?'], o: [
  { t: 'Noyé, et vivant en tombant : l\'écume aux lèvres, les doigts écorchés sur la pierre.', go: 'rap_cause_ok', si: 'i("noyade")', fx: { f: { r_noyade: 1 } } },
  { t: 'Battu à mort, puis jeté à l\'eau.', go: 'rap_cause_coups_objection', si: 'i("ecchymoses") && i("noyade")' },
  { t: 'Battu à mort, puis jeté à l\'eau.', go: 'rap_heure', si: 'i("ecchymoses") && !i("noyade")', fx: { plus: { m_morel: 1 } } },
  { t: 'Il a glissé, saoul comme une barrique.', go: 'rap_heure', fx: { plus: { m_accident: 1 } } }] },
rap_cause_ok: { t: ['iris|D\'accord. Un homme qui se noie, pas un cadavre qu\'on jette. Noté.'], o: [{ t: 'Continuer.', go: 'rap_heure' }] },
rap_cause_coups_objection: { t: ['iris|L\'écume dit le contraire : il respirait sous l\'eau. Et les bleus avaient viré au jaune, ils datent de plusieurs heures.', 'iris|Les coups ne l\'ont pas tué. Je raye.', 'volonte|Elle a raison. Encaisse.'], fx: { f: { r_noyade: 1 } }, o: [{ t: 'Continuer.', go: 'rap_heure' }] },
rap_heure: { t: ['iris|Deux. Quand ?'], o: [
  { t: 'À 1 h 47 : sa montre s\'est arrêtée quand l\'eau y est entrée.', go: 'rap_coups', si: 'i("montre")', fx: { f: { r_heure: 1 } } },
  { t: 'Peu après une heure : il a quitté le Phare Borgne vers une heure moins dix.', go: 'rap_coups', si: 'i("rapport") && !i("montre")', fx: { f: { r_heure: 1 } } },
  { t: '« Je ne sais pas. Dans la nuit. »', go: 'rap_heure_flou' }] },
rap_heure_flou: { t: ['iris|Sans heure, aucun alibi ne veut rien dire. Ni pour, ni contre. Retenez ça.'], o: [{ t: 'Continuer.', go: 'rap_coups' }] },
rap_coups: { t: ['iris|Trois. Les bleus sur le corps. Quelqu\'un l\'a frappé, cette nuit-là.'], o: [
  { t: 'Les dockers de Morel. Ils l\'ont secoué, et ils sont revenus finir le travail.', go: 'rap_coups_objection', si: '(i("passage_tabac")||i("ecchymoses")) && i("alibi_morel") && f.r_heure' },
  { t: 'Les dockers de Morel. Ils l\'ont secoué, et ils sont revenus finir le travail.', go: 'rap_castagne', si: '(i("passage_tabac")||i("ecchymoses")) && !(i("alibi_morel") && f.r_heure)', fx: { plus: { m_morel: 2 } } },
  { t: 'Une correction, pas un meurtre : à 1 h 47, Morel et ses hommes signaient le registre de la Bourse du travail.', go: 'rap_coups_blanchi', si: 'i("alibi_morel") && f.r_heure' },
  { t: '« Je n\'en sais pas assez. Passons. »', go: 'rap_castagne' }] },
rap_coups_objection: { t: ['iris|À 1 h 47, Fanch, Tonio et Morel signaient le registre de l\'assemblée, devant quarante personnes. C\'est vous qui me l\'avez appris.', 'iris|Une correction, d\'accord. Un meurtre, non. Je raye Morel.'], fx: { f: { morel_blanchi: 1 }, mo: -1 }, o: [{ t: 'Continuer.', go: 'rap_castagne' }] },
rap_coups_blanchi: { t: ['iris|Bien vu. Un mouchard secoué à onze heures, des grévistes qui veillent ensemble jusqu\'à l\'aube. Morel a un mobile, pas d\'occasion.'], fx: { f: { morel_blanchi: 1 }, xp: 10 }, o: [{ t: 'Continuer.', go: 'rap_castagne' }] },
rap_castagne: { t: ['iris|Quatre. La Compagnie. Mme Castagne n\'est pas ici pour la vue sur le port.'], o: [
  { t: 'Elle le payait pour se taire. Elle l\'a fait taire pour de bon.', go: 'rap_castagne_objection', si: '(i("enveloppe")||i("calepin")) && i("alibi_castagne")' },
  { t: 'Elle le payait pour se taire. Elle l\'a fait taire pour de bon.', go: 'rap_chute', si: '(i("enveloppe")||i("calepin")) && !i("alibi_castagne")', fx: { plus: { m_castagne: 2 } } },
  { t: 'Elle avait besoin de lui vivant : il devait lui apporter ses « papiers » ce matin. Et à une heure, Odile l\'a enfermée.', go: 'rap_castagne_blanchie', si: 'i("alibi_castagne") && (f.castagne_papiers || i("enveloppe"))' },
  { t: 'Elle n\'aurait pas sali ses gants elle-même. Elle a payé quelqu\'un.', go: 'rap_chute', si: 'f.castagne_vue', fx: { plus: { m_castagne: 1 } } },
  { t: '« Passons. »', go: 'rap_chute' }] },
rap_castagne_objection: { t: ['iris|Odile tire le verrou à une heure et monte la clef. Castagne a tapé à la machine jusqu\'à trois. Elle n\'a pas sauté par la fenêtre en tailleur.', 'iris|Elle est coupable de beaucoup de choses. Pas de celle-là. Je raye.'], fx: { f: { castagne_blanchie: 1 }, mo: -1 }, o: [{ t: 'Continuer.', go: 'rap_chute' }] },
rap_castagne_blanchie: { t: ['iris|D\'accord. Un mort ne rend pas de papiers. Elle est la seule dans ce quartier à avoir perdu de l\'argent avec lui.'], fx: { f: { castagne_blanchie: 1 }, xp: 10 }, o: [{ t: 'Continuer.', go: 'rap_chute' }] },
rap_chute: { t: ['iris|Cinq. Comment tombe-t-on d\'une passerelle qu\'on traverse depuis vingt ans ?'], o: [
  { t: 'La chaîne de sécurité n\'a pas cassé : on l\'a décrochée, de la main.', go: 'rap_vidange', si: 'i("chaine")', fx: { f: { r_chaine: 1 } } },
  { t: 'Il était ivre. Il a glissé.', go: 'rap_chute_accident' }] },
rap_chute_accident: { t: ['iris|Peut-être. Mais un homme qui tombe dans un sas plein en ressort par l\'échelle. Il y en a tous les dix mètres.', 'iris|À moins qu\'on ne sache pas autre chose. Continuons.'], fx: { plus: { m_accident: 1 } }, o: [{ t: 'Continuer.', go: 'rap_qui' }] },
rap_vidange: { t: ['iris|Une chaîne décrochée. Et ensuite ? Il aurait pu remonter.'], o: [
  { t: 'Le sas a été vidé pendant qu\'il était dans l\'eau. L\'eau qui part fait un tourbillon contre les vannes.', go: 'rap_qui', si: 'i("sas_nuit")||f.theorie_vidange', fx: { f: { r_vidange: 1 }, xp: 10 } },
  { t: '« Je ne sais pas. »', go: 'rap_qui' }] },
rap_qui: { t: [{ si: 'f.r_vidange', l: 'iris|Six. Vider une écluse de nuit, en une minute, sans lumière dans le quartier : qui sait faire ça ?' }, { si: '!f.r_vidange', l: 'iris|Six. Qui était sur ce quai à 1 h 47 ?' }], o: [
  { t: 'La manivelle du cabestan aval a été graissée de frais. Quelqu\'un s\'en est servi cette nuit.', go: 'rap_qui_note', si: 'i("graisse")', une: 1, fx: { plus: { m_marthe: 1 } } },
  { t: 'Les gants de Marthe Kerjean sont pleins de cette même graisse.', go: 'rap_qui_note', si: 'i("gants_gras")', une: 1, fx: { plus: { m_marthe: 1 } } },
  { t: 'Lulu a vu de la lumière chez l\'éclusière à deux heures, et un châle au cabestan.', go: 'rap_qui_note', si: 'i("lumiere")', une: 1, fx: { plus: { m_marthe: 1 } } },
  { t: 'Son châle était trempé d\'eau du bassin. Elle est sortie cette nuit, près du sas.', go: 'rap_qui_note', si: 'f.chale_humide', une: 1, fx: { plus: { m_marthe: 1 } } },
  { t: 'Le marinier de la « Constance » a senti son bateau descendre vers deux heures moins le quart.', go: 'rap_qui_note', si: 'i("sas_nuit") && f.marinier', une: 1 },
  { t: 'Un docker de Morel. Ils connaissent tous les écluses.', go: 'rap_qui_objection_morel', si: 'f.morel_blanchi', une: 1 },
  { t: 'Un docker de Morel. Ils connaissent tous les écluses.', go: 'rap_qui_note', si: '!f.morel_blanchi', une: 1, fx: { plus: { m_morel: 1 } } },
  { t: 'C\'est tout pour ce point.', go: 'rap_mobile' }] },
rap_qui_note: { t: ['narr|Iris écrit. Elle souligne quelque chose deux fois.'], o: [{ t: 'Continuer.', go: 'rap_qui' }] },
rap_qui_objection_morel: { t: ['iris|On vient de dire que les hommes de Morel étaient à la Bourse du travail. Ne revenez pas en arrière parce que ça vous arrange.'], fx: { mo: -1 }, o: [{ t: 'Continuer.', go: 'rap_qui' }] },
rap_mobile: { t: ['iris|Sept. Pourquoi ? Un meurtre comme ça, ça se prépare. Il faut une raison qui tienne des mois.'], o: [
  { t: 'Le fils de Marthe, Loïc, est mort l\'an dernier sous une porte de cette écluse.', go: 'rap_mobile_note', si: 'i("loic")', une: 1, fx: { plus: { m_marthe: 1 }, f: { r_loic: 1 } } },
  { t: 'Leduc savait que les portes allaient céder un an avant l\'accident, et il s\'est tu contre l\'argent de la Compagnie.', go: 'rap_mobile_note', si: 'i("rapport_brule")||(i("calepin") && i("loic"))', une: 1, fx: { plus: { m_marthe: 1 }, f: { r_silence: 1 } } },
  { t: 'Cette nuit-là, Leduc est allé tout avouer à Marthe. Il venait de dire à la Gazette qu\'il donnerait la vérité « à la seule personne qui la mérite ».', go: 'rap_mobile_note', si: 'i("confession")', une: 1, fx: { plus: { m_marthe: 1 }, f: { r_silence: 1 } } },
  { t: 'Leduc vendait les noms des grévistes à la Compagnie.', go: 'rap_mobile_note', si: 'f.leduc_mouchard', une: 1, fx: { plus: { m_morel: 1 } } },
  { t: 'Leduc faisait chanter la Compagnie avec ses vieux papiers.', go: 'rap_mobile_note', si: 'f.castagne_papiers||i("calepin")', une: 1, fx: { plus: { m_castagne: 1 } } },
  { t: 'C\'est tout.', go: 'rap_verdict' }] },
rap_mobile_note: { t: ['narr|Iris tourne une page de son carnet.'], o: [{ t: 'Continuer.', go: 'rap_mobile' }] },
rap_verdict: { t: [
  'iris|Bien. Je relis.',
  { si: 'f.r_noyade', l: 'iris|Il s\'est noyé, vivant.' },
  { si: 'f.r_heure', l: 'iris|On a une heure.' },
  { si: 'f.reconst_ok', l: 'iris|Et votre reconstitution tient debout d\'un bout à l\'autre. Je l\'ai recopiée mot pour mot.' },
  { si: 'f.morel_blanchi', l: 'iris|Morel a frappé, il n\'a pas tué.' },
  { si: 'f.castagne_blanchie', l: 'iris|Castagne a payé, elle n\'a pas tué.' },
  { si: 'f.r_chaine && f.r_vidange', l: 'iris|Quelqu\'un a décroché la chaîne et vidé le sas pendant qu\'il traversait.' },
  { si: 'f.m_marthe>=2', l: 'iris|Et tout ce qui touche à la manivelle et au mobile mène à la même porte : celle de l\'éclusière.' },
  { si: 'f.m_marthe>=3 && f.r_vidange && (f.r_loic||f.r_silence) && f.m_marthe>(f.m_morel||0) && f.m_marthe>(f.m_castagne||0)', l: 'iris|… Ça tient. Je n\'aime pas ça, mais ça tient.' },
  { si: '!(f.m_marthe>=3 && f.r_vidange && (f.r_loic||f.r_silence)) && (f.m_morel||0)>=2 && !f.morel_blanchi && (f.m_morel||0)>=(f.m_castagne||0)', l: 'iris|Votre dossier pointe vers Morel. Des coups, un mobile. Mais pas d\'heure, pas de méthode. Je vous préviens : c\'est ce que la Compagnie veut entendre.' },
  { si: '!(f.m_marthe>=3 && f.r_vidange && (f.r_loic||f.r_silence)) && (f.m_castagne||0)>=2 && !f.castagne_blanchie && (f.m_castagne||0)>(f.m_morel||0)', l: 'iris|Votre dossier pointe vers Castagne. Un mobile, de l\'argent. Pas une preuve qu\'elle était sur ce quai.' },
], o: [
  { t: 'Aller frapper chez Marthe. Ensemble.', go: 'marthe_aveu', si: 'f.m_marthe>=3 && f.r_vidange && (f.r_loic||f.r_silence) && f.m_marthe>(f.m_morel||0) && f.m_marthe>(f.m_castagne||0)' },
  { t: 'Aller frapper chez Marthe quand même.', go: 'marthe_nie', si: 'f.m_marthe>=1 && !(f.m_marthe>=3 && f.r_vidange && (f.r_loic||f.r_silence) && f.m_marthe>(f.m_morel||0) && f.m_marthe>(f.m_castagne||0))' },
  { t: 'Arrêter Bastien Morel.', go: 'fin_morel', si: '(f.m_morel||0)>=2 && !f.morel_blanchi' },
  { t: 'Accuser Hélène Castagne.', go: 'fin_castagne', si: '(f.m_castagne||0)>=2 && !f.castagne_blanchie' },
  { t: 'Conclure à un accident.', go: 'fin_accident' },
  { t: '« Le dossier est trop mince. Je retourne chercher. »', go: 'rap_retour' }] },
rap_retour: { t: [
  'iris|Bonne décision. Je garde mes notes.',
  { si: '!i("chaine")', l: 'iris|Regardez la passerelle. La chaîne.' },
  { si: 'i("chaine") && !(i("sas_nuit")||f.theorie_vidange)', l: 'iris|Le sas lui-même : est-ce qu\'il a servi cette nuit ?' },
  { si: 'f.r_vidange && !(i("graisse")||i("gants_gras")||i("lumiere"))', l: 'iris|Il nous faut quelqu\'un à la manivelle. Une trace, un témoin.' },
  { si: '(i("graisse")||i("lumiere")) && !(i("loic") && (i("rapport_brule")||i("calepin")))', l: 'iris|Il nous manque le pourquoi. Les gens du quartier savent des choses sur cette écluse.' },
], o: [{ t: 'Retourner enquêter.', go: 'fin' }] },
marthe_nie: { t: ['marthe|Moi ? Une vieille femme ? Vous avez des preuves, ou juste votre mal de tête ?', { si: '!(f.r_loic||f.r_silence)', l: 'marthe|Et pourquoi j\'aurais fait ça, hein ? Pour de l\'argent ? Regardez ma maison.' }, 'iris|Elle a raison. Il nous manque quelque chose : le comment, le pourquoi, ou quelqu\'un qui l\'a vue. On reviendra.', 'volonte|Ça fait mal. Mais ce n\'est pas fini.'], fx: { mo: -2, f: { marthe_nie: 1 } }, o: [{ t: 'Repartir.', go: 'fin' }] },
marthe_aveu: { t: [
  'narr|Marthe ouvre avant que tu frappes. Elle a mis son plus beau foulard. Elle a l\'air de quelqu\'un qui attendait le car.',
  'toi|Vous avez décroché la chaîne. Vous avez attendu qu\'il traverse, avec son dossier et son argent. Et vous avez tourné la manivelle.',
  { si: 'i("confession")', l: 'toi|Il est venu chez vous à une heure et demie. Il vous a tout dit, le rapport, l\'argent. Il croyait que ça le soulagerait.' },
  { si: 'i("lumiere")', l: 'toi|On vous a vue. Une lampe chez vous, à deux heures, et un châle au cabestan.' },
  { si: 'i("gants_gras")', l: 'toi|Vos gants sont pleins de la graisse que vous avez mise sur la manivelle, pour qu\'elle tourne vite.' },
  'marthe|… Il est venu me voir à une heure et quart. Saoul. Il voulait me vendre le papier. Le rapport de 1976. Il disait que la Compagnie le paierait plus cher, mais que « pour la mère du petit », il faisait un prix.',
  'marthe|Il savait. Il savait depuis un an que les portes allaient tomber. Il a pris leur argent, et Loïc est allé réparer le pivot, et la porte est tombée.',
  'marthe|J\'ai pris le papier. Je lui ai dit de rentrer par la passerelle, que c\'était plus court. Et j\'ai décroché la chaîne pendant qu\'il pissait contre le mur. Et j\'ai tourné.',
  'marthe|Une minute. Ça prend une minute, de vider. Il a crié pendant toute la minute.',
  'compassion|Tu as mal. Pour elle, pour le garçon, même un peu pour le gros homme qui criait. Ça ne change rien. Ça ne devrait rien changer.',
], fx: { xp: 50 }, o: [
  { t: 'L\'arrêter, et faire publier le rapport.', go: 'fin_marthe_publie', si: 'i("rapport_brule")' },
  { t: 'L\'arrêter, et remettre le rapport à Castagne contre la réparation des portes.', go: 'fin_marthe_marche', si: 'i("rapport_brule")' },
  { t: 'L\'arrêter. Simplement.', go: 'fin_marthe_arrete' },
  { t: 'Lui dire de partir. Ce soir. Vous n\'avez rien vu.', go: 'fin_marthe_fuite' }] },

// ================================================================ FINS
fin_accident: { t: ['iris|Un accident. Bien.', 'narr|Elle referme son carnet. Elle ne te regarde plus.', 'narr|Le lendemain, la Gazette titre : « L\'ACCIDENT DE L\'ÉCLUSE 3 : LA POLICE CONFIRME. » La Compagnie loue ton « professionnalisme ». La grève tient encore une semaine, puis cède. Les portes ne sont pas remplacées.', 'narr|Au printemps, une porte de l\'écluse n°3 tombe sur un marinier. Il s\'appelait Yvon. Il avait un chat.'], fx: { fin: 'accident' } },
fin_morel: { t: ['narr|Morel se laisse passer les menottes sans un mot. Dehors, les dockers regardent passer la voiture en silence. Le silence dure deux jours. Puis le quartier s\'embrase : vitrines, barricades, gendarmes à cheval.', 'narr|Le juge relâche Morel au bout de trois semaines, faute de preuves : quarante-six personnes l\'ont vu présider l\'assemblée. Mais la grève est brisée, les meneurs sont renvoyés, et la Compagnie a eu ce qu\'elle voulait.', 'iris|Vous savez ce qui me fait le plus peur, Valette ? C\'est que vous n\'ayez même pas eu besoin d\'être payé pour ça.'], fx: { fin: 'morel' } },
fin_castagne: { t: ['narr|Hélène Castagne t\'écoute jusqu\'au bout, puis elle demande à téléphoner. Une heure plus tard, ton préfet est au bout du fil. Elle a un alibi en béton, des avocats en acier et des amis en or.', 'narr|Tu es suspendu le soir même pour « accusations sans fondement contre une entreprise d\'utilité publique ». La vraie coupable n\'est jamais inquiétée. La grève s\'éteint dans l\'hiver.', 'narr|Il te reste une cravate violette et une chambre que tu ne peux plus payer.'], fx: { fin: 'castagne' } },
fin_marthe_publie: { t: ['narr|Marthe te tend les poignets. Iris l\'aide à mettre son manteau.', { si: '!f.gazette_ok', l: 'narr|Le soir même, tu donnes les feuillets roussis à Lulu. « Pour qui tu sais. Pas pour la Gazette : pour le journal des grévistes. » Le lendemain, la ronéo du syndicat en tire deux mille exemplaires. « LA COMPAGNIE SAVAIT. »' },
  { si: 'f.gazette_ok', l: 'narr|Le soir même, tu poses les feuillets roussis sur le bureau de Simone Arnaud. Elle les lit deux fois, sans rien dire, puis elle met la rotative en marche. À l\'aube, la Gazette sort avec six colonnes à la une : « LA COMPAGNIE SAVAIT ». Le rédacteur en chef apprend la nouvelle en achetant son propre journal.' }, 'narr|La grève gagne en neuf jours. Les portes de l\'écluse 3 sont remplacées au printemps, en chêne neuf. Castagne est mutée dans une filiale à l\'étranger. Au procès, le jury accorde à Marthe les circonstances atténuantes ; elle prend huit ans.', 'iris|C\'était la bonne chose à faire, Valette. Ça ne veut pas dire que c\'était une bonne chose.', 'narr|Tu rentres au Phare Borgne. Odile t\'offre un verre. Tu le regardes longtemps. Puis tu demandes un café.'], fx: { fin: 'publie' } },
fin_marthe_marche: { t: ['narr|Tu arrêtes Marthe. Puis tu montes voir Castagne avec les feuillets roussis.', 'castagne|Vous êtes plus raisonnable que vous n\'en avez l\'air. Les portes seront remplacées. Discrètement. Et vous recevrez une lettre de félicitations de votre préfet.', 'narr|Les portes sont changées en mars. La grève, elle, est perdue : les trois renvoyés ne sont jamais réembauchés. Personne ne sait jamais que la Compagnie savait.', 'narr|Marthe prend douze ans. Tu reçois la lettre de félicitations. Tu ne l\'ouvres pas.'], fx: { fin: 'marche' } },
fin_marthe_arrete: { t: ['narr|Marthe te tend les poignets. Iris l\'aide à mettre son manteau.', 'narr|L\'affaire est close en trois jours : une veuve à moitié folle, un contremaître ivre, une vengeance. La Gazette en fait un drame de quartier. La Compagnie envoie une couronne.', 'narr|Au procès, Marthe ne dit pas un mot sur les portes. Elle prend douze ans. Les portes de l\'écluse 3 tiennent encore, pour l\'instant.', 'iris|Vous avez trouvé le coupable. Je n\'en suis pas sûre, que vous ayez trouvé la vérité.'], fx: { fin: 'arrete' } },
fin_marthe_fuite: { t: ['iris|… Valette.', 'toi|Je n\'ai rien vu, lieutenant. Et vous regardiez les mouettes.', 'narr|Iris te regarde longtemps. Puis elle range son carnet dans sa poche, et elle ne le ressort pas.', 'narr|Le lendemain, la maison de l\'éclusière est vide. Le dossier Leduc est classé « accident ». La Compagnie n\'est jamais inquiétée, la grève s\'épuise. Mais au printemps, une carte postale arrive au Phare Borgne, de Brest. Pas de signature. Une écluse dessinée au crayon, et un mot : « Merci. »', 'iris|Je demanderai ma mutation, je crois. Ne le prenez pas personnellement.'], fx: { fin: 'fuite' } },
// ================================================================ L'HORLOGE AVANCE (événements à 2, 4 et 6 quartiers)
ev_affiche: { t: ['narr|Au loin, la cloche de la capitainerie. Un gamin passe en courant avec un seau de colle et un rouleau d\'affiches.', 'narr|Sur le premier mur venu : « COMPAGNIE DES BASSINS — REPRISE DU TRAVAIL JEUDI. LES GRÉVISTES SERONT REMPLACÉS. »', 'pave|La ville a changé de respiration. Quelque part, on compte les jours à rebours, et ce n\'est pas toi qui tiens le compte.', { si: 'f.iris', l: 'iris|Jeudi. Ça nous laisse deux jours. Après ça, plus personne ne voudra répondre à un policier.' }], o: [{ t: '…', go: 'fin' }] },
ev_voiture: { t: ['narr|Une voiture noire remonte le quai au pas, sans phares. À l\'arrière, derrière la vitre embuée, un visage de femme. Castagne. Elle ne te regarde pas : elle regarde l\'écluse.', 'frisson|La voiture ralentit à la hauteur du cabestan. Puis elle repart. Quelqu\'un fait l\'inventaire.', { si: 'f.iris', l: 'iris|Mon commissaire a appelé le Phare Borgne. Il veut mon rapport demain soir, « quel qu\'il soit ». Il a insisté sur « quel qu\'il soit ».' }, { si: '!f.iris', l: 'volonte|Personne ne viendra t\'aider. Avance.' }], fx: { tache: ['rapport_demain', 'Rendre le rapport avant mercredi, 20 h (fais le point avec Iris).'] }, o: [{ t: '…', go: 'fin' }] },
ev_vigiles: { t: ['narr|Trois coups de cloche. Des vigiles en ciré noir descendent d\'un camion et se postent devant l\'entrepôt, matraque à la ceinture. Le brasero du piquet fume plus fort, comme pour répondre.', 'autorite|Ils ne te saluent pas. Ils ont reçu des ordres qui passent au-dessus de toi.', { si: 'f.iris', l: 'iris|Plus que quelques heures, Valette. Ce soir, il faudra que je dise quelque chose. Je préférerais que ce soit vrai.' }], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },

vigiles_1: { t: ['narr|Deux hommes en ciré noir, la matraque à la ceinture, plantés devant le rideau de fer. Ils ne te regardent pas. Ils regardent les dockers.', 'vigile|Circulez, monsieur. Ordre de la direction.', '?pave:9|Pas des gars du port. Des chaussures de ville, des mains sans cals. On les a fait venir d\'ailleurs.'], o: [
  { t: '« Police. C\'est moi qui donne les ordres, sur une scène de crime. »', chk: { c: 'autorite', d: 12, ok: 'vigiles_ok', ko: 'vigiles_ko' }, une: 1 },
  { t: 'Circuler.', go: 'fin' }] },
vigiles_ok: { t: ['vigile|…', 'narr|Le plus grand recule d\'un pas. Juste un.', 'vigile|On attend vingt heures. Après, c\'est plus votre quai. Madame Castagne a dit qu\'à vingt heures, l\'affaire serait « close ».', 'autorite|Un pas. Tu prends.'], fx: { mo: 1, xp: 5 }, o: [{ t: '…', go: 'fin' }] },
vigiles_ko: { t: ['narr|Il ne répond même pas. Il sourit, et regarde ailleurs. C\'est la pire des réponses.'], fx: { mo: -1 }, o: [{ t: '…', go: 'fin' }] },

fin_delai: { t: ['narr|À huit heures du soir, trois camions de la Compagnie s\'arrêtent sur le quai. Des vigiles en ciré noir. Castagne, un parapluie, un papier du préfet : l\'affaire Leduc est « close par la direction », le quai « repris en main ».', 'narr|Le piquet de grève est dispersé à coups de matraque. Ton enquête s\'arrête là, sur un quai mouillé, sans conclusion.', 'iris|On a été trop lents, Valette. Ou alors, on n\'a jamais vraiment eu le choix.'], fx: { fin: 'delai' } },
agonie_pv: { t: ['narr|Le monde se met à tourner. Ton cœur cogne contre tes côtes comme un poing contre une porte.', 'endurance|Maintenant. Il faut quelque chose maintenant, ou c\'est fini.'], o: [
  { t: 'Avaler une aspirine.', go: 'fin', fx: { use: 'aspirine' }, si: 'o("aspirine")' }, { t: 'Laisser faire.', go: 'mort_pv' }] },
agonie_mo: { t: ['narr|Tout devient gris. Pourquoi continuer ? Pour qui ?', 'volonte|Accroche-toi à quelque chose. N\'importe quoi.'], o: [
  { t: 'Allumer une cigarette.', go: 'fin', fx: { use: 'cigarettes' }, si: 'o("cigarettes")' }, { t: 'Boire à la flasque.', go: 'fin', fx: { use: 'flasque' }, si: 'o("flasque")' },
  { t: 'Laisser tomber.', go: 'mort_mo' }] },
mort_pv: { t: ['narr|Ton cœur fait un bruit de moteur noyé, puis plus de bruit du tout. Tu tombes sur le pavé mouillé. Au-dessus de toi, une mouette, puis le visage d\'Iris, puis rien.', 'endurance|On avait dit qu\'il fallait faire attention. On l\'avait dit.'], fx: { fin: 'mort' } },
mort_mo: { t: ['narr|Tu t\'assois sur un bollard. Tu enlèves ta cravate. Tu poses ton pistolet de service à côté de toi, sur la pierre.', 'volonte|C\'est fini. Tu n\'y crois plus. Le métier, la ville, toi. Tu prendras le premier train pour nulle part.', 'narr|Quand Iris te retrouve, tu es déjà loin. L\'enquête est confiée à un autre. Il conclut à un accident.'], fx: { fin: 'abandon' } },

// ================================================================ NUITS ET JOURS
nuit_pension: { t: ['narr|Tu montes l\'escalier, tu tombes sur le lit tout habillé. Le sommeil vient d\'un coup, comme une porte d\'écluse.'], o: [{ t: 'Dormir.', go: '!lendemain' }] },
nuit_peniche: { t: ['narr|Odile te barre l\'escalier. Pas de dix réals, pas de chambre. Tu dors sur la péniche, dans la cale à charbon, avec les rats et le chat du marinier.', 'cuir|Le froid te rentre dans les os. Tu te réveilleras courbaturé et noir de charbon.'], fx: { pv: -1, mo: -1 }, o: [{ t: 'Dormir quand même.', go: '!lendemain' }] },
reve_2: { t: [
  'narr|Tu rêves d\'une écluse qui se vide. L\'eau descend, descend, et au fond il n\'y a pas de vase : il y a ta propre chambre, avec ton propre lit, et quelqu\'un dedans qui a ton visage.',
  'brume|Il dit : « Tu cherches qui a tourné la manivelle. Tu ne cherches jamais qui a laissé les portes pourrir. »',
  'narr|Tu te réveilles. Il pleut. C\'est le deuxième jour.',
  { si: 'f.iris', l: 'narr|En bas, Iris t\'attend déjà, une tasse de thé à la main. Le légiste confirme : noyade, vers deux heures, coups de poing anciens de quelques heures.' },
], fx: { i: ['noyade'] }, o: [{ t: 'Se lever.', go: 'fin' }] },
reve_3: { t: [
  'narr|Tu ne rêves de rien. C\'est presque pire.',
  'narr|En bas, Hélène Castagne prend son thé debout, en manteau. Elle te lance sans te regarder : « Ce soir à huit heures, la Compagnie reprend le quai, avec l\'accord du préfet. Votre enquête aura une conclusion d\'ici là, ou elle n\'en aura pas. »',
  'instinct|Aujourd\'hui, avant huit heures du soir. Après, c\'est fini.',
], fx: { tache: ['delai', 'Conclure l\'enquête avant 20 h (dire à Iris : « Faisons le point »)'] }, o: [{ t: 'Se lever.', go: 'fin' }] },
};
