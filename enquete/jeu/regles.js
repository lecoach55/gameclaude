// Écluse n°3 — règles : attributs, compétences (voix intérieures), difficultés, pensées, objets, archétypes.
'use strict';
const ATTRS = {
  esprit: { nom: 'ESPRIT', coul: '#6fb3d2', desc: 'Raisonner, savoir, convaincre par les mots.' },
  ame:    { nom: 'ÂME',    coul: '#a78bd6', desc: 'Sentir les autres et soi-même. Tenir debout.' },
  chair:  { nom: 'CHAIR',  coul: '#d0645a', desc: 'Le corps : sa force, ses appétits, ses peurs.' },
  geste:  { nom: 'GESTE',  coul: '#dcb85a', desc: 'Voir, réagir, manier les choses et les machines.' },
};
const COMP = {
  deduction:   { a: 'esprit', nom: 'Déduction',   desc: 'Relier les faits. Voir la faille dans un récit.' },
  memoire:     { a: 'esprit', nom: 'Mémoire',     desc: 'Tout ce que tu as lu, entendu, oublié — sauf ton propre nom.' },
  eloquence:   { a: 'esprit', nom: 'Éloquence',   desc: 'Argumenter. Gagner un débat, même contre toi-même.' },
  comedie:     { a: 'esprit', nom: 'Comédie',     desc: 'Mentir avec aplomb. Sentir quand on te ment.' },
  imagination: { a: 'esprit', nom: 'Imagination', desc: 'Voir ce qui n\'est pas là. L\'art, les possibles.' },
  geometrie:   { a: 'esprit', nom: 'Géométrie du crime', desc: 'Reconstituer une scène : angles, chutes, trajectoires.' },
  volonte:     { a: 'ame', nom: 'Volonté',        desc: 'Ne pas s\'effondrer. Chaque point = un point de Moral.' },
  brume:       { a: 'ame', nom: 'Brume intérieure', desc: 'Les intuitions qui n\'ont pas de mots. Parfois, les objets te parlent.' },
  compassion:  { a: 'ame', nom: 'Compassion',     desc: 'Comprendre ce que l\'autre ressent. Et en souffrir un peu.' },
  autorite:    { a: 'ame', nom: 'Autorité',       desc: 'Imposer le respect. Exiger qu\'on te réponde.' },
  instinct:    { a: 'ame', nom: 'Instinct de flic', desc: 'Ce que ferait un vrai policier. Le métier qui revient.' },
  persuasion:  { a: 'ame', nom: 'Persuasion',     desc: 'Charmer, flatter, faire dire oui.' },
  endurance:   { a: 'chair', nom: 'Endurance',    desc: 'Encaisser. Chaque point = un point de Santé.' },
  cuir:        { a: 'chair', nom: 'Cuir épais',   desc: 'Supporter la douleur, le froid, la vue des morts.' },
  carrure:     { a: 'chair', nom: 'Carrure',      desc: 'Force brute. Soulever, pousser, intimider.' },
  chimie:      { a: 'chair', nom: 'Chimie',       desc: 'Alcool, tabac, cachets : ton corps sait ce qu\'il veut.' },
  pave:        { a: 'chair', nom: 'Le Pavé',      desc: 'Sentir la ville dans tes os : ses humeurs, ses rumeurs.' },
  frisson:     { a: 'chair', nom: 'Frisson',      desc: 'La peur qui sauve. Le danger avant qu\'il arrive.' },
  oeil:        { a: 'geste', nom: 'Œil-main',     desc: 'Viser, lancer, attraper au vol.' },
  perception:  { a: 'geste', nom: 'Perception',   desc: 'Remarquer. Les détails, les odeurs, les sons.' },
  reflexes:    { a: 'geste', nom: 'Réflexes',     desc: 'Réagir avant de penser. Esquiver.' },
  panache:     { a: 'geste', nom: 'Panache',      desc: 'L\'élégance du geste. Grimper, sauter, frimer.' },
  mecanique:   { a: 'geste', nom: 'Mécanique',    desc: 'Serrures, treuils, rouages : comment marchent les machines.' },
  sangfroid:   { a: 'geste', nom: 'Sang-froid',   desc: 'Garder un visage de marbre. Ne rien trahir.' },
};
const ORDRE = { esprit: [], ame: [], chair: [], geste: [] };
for (const k in COMP) ORDRE[COMP[k].a].push(k);

const DIFF = [[6, 'Trivial'], [8, 'Facile'], [10, 'Moyen'], [12, 'Ardu'], [13, 'Redoutable'], [14, 'Légendaire'], [15, 'Héroïque'], [16, 'Divin'], [18, 'Impossible']];
function nomDiff(d) { let n = DIFF[0][1]; for (const [v, t] of DIFF) if (d >= v) n = t; return n; }

const ARCHETYPES = {
  penseur: { nom: 'Le Penseur', a: { esprit: 5, ame: 3, chair: 2, geste: 2 }, sig: 'deduction', desc: 'Un cerveau qui tourne trop vite dans un corps qui ne suit plus.' },
  ecorche: { nom: 'L\'Écorché', a: { esprit: 2, ame: 5, chair: 2, geste: 3 }, sig: 'brume', desc: 'Il sent tout : les gens, la ville, les choses. Ça fait mal.' },
  brute:   { nom: 'La Brute', a: { esprit: 2, ame: 2, chair: 5, geste: 3 }, sig: 'carrure', desc: 'Un mètre quatre-vingt-dix de mauvaises décisions. Solide.' },
};

// Pensées du Grenier : effet pendant la réflexion (pend), effet final (fin), durée en minutes de jeu
const PENSEES = {
  insigne: { nom: 'L\'insigne fantôme', duree: 120, pend: { autorite: -1 }, fin: { instinct: 1, autorite: 1 },
    q: 'Tu as un pistolet de service, une carte de tram et un trou à la place de ton nom. Qu\'est-ce qui fait un flic, au juste ?',
    r: 'Un flic, c\'est quelqu\'un qui revient. Chaque matin, sans insigne s\'il le faut. Tu reviens. Instinct de flic +1, Autorité +1.' },
  noye: { nom: 'Le noyé qui avait soif', duree: 180, pend: { compassion: -1 }, fin: { geometrie: 2 },
    q: 'Un homme qui connaît l\'eau par cœur ne tombe pas dedans par hasard. Alors l\'eau est venue le chercher. Comment ?',
    r: 'L\'eau ne vient chercher personne. On la fait venir. Tu vois désormais les chutes comme des courbes sur du papier millimétré. Géométrie du crime +2.' },
  brume: { nom: 'L\'homme dans la brume', duree: 240, pend: { sangfroid: -1 }, fin: { brume: 1, pave: 1 },
    q: 'Quelqu\'un marche derrière toi depuis ce matin. Il porte ton manteau. Il a ta démarche. Il a peut-être ton nom.',
    r: 'C\'était toi, hier. Il ne te veut pas de mal : il veut juste que tu l\'écoutes. Brume intérieure +1, Le Pavé +1.' },
  sobre: { nom: 'Sobriété de façade', duree: 150, pend: { chimie: 1, volonte: -1 }, fin: { volonte: 1, chimie: -1 },
    q: 'Et si, juste aujourd\'hui, tu ne buvais pas ? Juste pour voir à quoi ressemble le monde quand il ne tangue pas.',
    r: 'Le monde ne tangue plus. Il est plus laid, plus net. Tu tiens debout. Volonté +1, Chimie −1.' },
  chanson: { nom: 'La chanson de la nuit dernière', duree: 90, pend: { comedie: -1 }, fin: { panache: 1, comedie: 1 },
    q: 'Tu as chanté, paraît-il. Debout sur le comptoir. Quelque chose sur une fille de Brest et un bateau qui ne revient pas.',
    r: 'Si tu as pu chanter ça devant tout un bar, tu peux mentir à n\'importe qui. Panache +1, Comédie +1.' },
  geometre: { nom: 'Géomètre des marées', duree: 180, pend: { eloquence: -1 }, fin: { mecanique: 1, geometrie: 1 },
    q: 'Une écluse, c\'est un escalier pour bateaux. Une marche, deux portes, un ventre qui se remplit et se vide. Qui tient la clef de l\'escalier ?',
    r: 'Tu vois l\'écluse comme une horloge à eau : chaque niveau est une heure. Mécanique +1, Géométrie du crime +1.' },
  poing: { nom: 'Le Poing levé', duree: 200, pend: { sangfroid: -1 }, fin: { pave: 1, persuasion: 1 }, cv: 'poing',
    q: 'Les dockers ont raison. Ils ont toujours eu raison. Le monde est un quai où quelques-uns regardent les autres porter.',
    r: 'Tu sais maintenant à qui appartient la ville : à ceux qui la portent sur le dos. Les grévistes le sentent. Le Pavé +1, Persuasion +1.' },
  poigne: { nom: 'La Poigne', duree: 200, pend: { compassion: -1 }, fin: { autorite: 2 }, cv: 'poigne',
    q: 'Le désordre est une maladie. Un port a besoin d\'une main ferme, et cette main, aujourd\'hui, c\'est la tienne.',
    r: 'Ta main est ferme. Ta voix aussi. Autorité +2 (et la Compassion qui revient, à moitié).' },
  marche: { nom: 'L\'Homme du marché', duree: 200, pend: { compassion: -1 }, fin: { persuasion: 1 }, cv: 'marche',
    q: 'Tout s\'achète, même la vérité. Surtout la vérité. Pourquoi est-ce que tu es encore pauvre, alors ?',
    r: 'Tu gagnes 1 réal chaque fois que tu défends la Compagnie ou l\'argent. Persuasion +1.' },
  mesure: { nom: 'La Juste Mesure', duree: 200, pend: { eloquence: -1 }, fin: { eloquence: 1, compassion: 1 }, cv: 'mesure',
    q: 'Ni le Poing ni la Poigne. Il y a forcément un chemin au milieu, pavé de bonnes intentions et de compromis tièdes.',
    r: 'Tu as trouvé le milieu. Il est confortable et un peu triste. Éloquence +1, Compassion +1.' },
};

const OBJETS = {
  cravate:  { nom: 'Cravate « Aurore boréale »', type: 'habit', bonus: { panache: 1, chimie: 1 }, desc: 'Violette, tachée de rhum. Elle a du caractère.' },
  imper:    { nom: 'Imperméable de flic', type: 'habit', bonus: { instinct: 1, frisson: 1 }, desc: 'Lourd, humide, il sent le tabac froid et la pluie d\'hier.' },
  gants:    { nom: 'Gants de docker', type: 'habit', bonus: { carrure: 1, mecanique: 1, panache: -1 }, desc: 'Du cuir épais, des taches de graisse noire.' },
  lunettes: { nom: 'Lunettes de soleil fêlées', type: 'habit', bonus: { comedie: 1, perception: -1 }, desc: 'Personne ne voit tes yeux. Toi, tu vois moins bien.' },
  aspirine: { nom: 'Aspirine', type: 'soin', soin: { pv: 1 }, desc: 'Rend 1 point de Santé.' },
  cigarettes: { nom: 'Cigarettes « Phare »', type: 'soin', soin: { mo: 1 }, desc: 'Rend 1 point de Moral.' },
  flasque:  { nom: 'Flasque de rhum', type: 'soin', soin: { mo: 2, pv: -1 }, desc: 'Rend 2 de Moral, coûte 1 de Santé.' },
  pistolet: { nom: 'Pistolet de service', type: 'objet', desc: 'Chargé. Ça au moins, tu ne l\'as pas perdu.' },
  calepin:  { nom: 'Calepin du noyé', type: 'objet', desc: 'Trouvé dans la poche de Leduc. Des chiffres, des noms, une page arrachée.' },
  cles:     { nom: 'Trousseau de l\'écluse', type: 'objet', desc: 'Les clefs de la cabane de manœuvre. Prises — ou empruntées.' },
};
const CONVICTIONS = { poing: 'le Poing (syndicats)', poigne: 'la Poigne (ordre)', marche: 'le Marché (argent)', mesure: 'la Mesure (compromis)' };
