'use strict';
/* 15/12 : univers de Bannières & Sortilèges (textes seulement : rien n'entre dans les règles, l'équilibre ni les sauvegardes).
   Inspiré de la façon dont Heroes III et Olden Era racontent leur monde : une chronique courte, une devise et une histoire par
   faction, une ligne par héros, par créature et par lieu de la carte. Tout est original. */
var LORE={
 monde:{nom:'Valcendre',
  intro:[
   'Il y a trois siècles, les quatre peuples de Valcendre jurèrent la Concorde des Bannières sur le Graal d’Ascalon : tant que la coupe resterait cachée, aucun ne lèverait l’épée contre les autres.',
   'L’hiver dernier, un moine du Bastion a vu des pèlerins de toutes les couleurs relever les obélisques oubliés. Chacun garde un fragment de la carte du Graal. La Concorde est morte avec la rumeur.',
   'Depuis, les cartographes ne suffisent plus : les terres se redessinent à chaque printemps, les monstres sortent des forêts, et chaque seigneur rêve d’être celui qui boira dans la coupe.'],
  devise:'Qui tient le Graal tient Valcendre.'},
 factions:{
  bastion:{devise:'Par l’acier et par l’aube.',
   histoire:'Héritiers des rois d’Ascalon, les seigneurs du Bastion gardent les plaines du centre derrière des remparts blancs. L’Ordre de l’Aube y forme les croisés, et les moines y prient encore pour une Concorde que plus personne ne respecte. On dit que leurs anges ne descendent que pour ceux qui n’ont jamais menti.'},
  sylve:{devise:'Les racines se souviennent.',
   histoire:'Elfes, nains et centaures ont mêlé leurs serments sous les chênes du Bois-Ancien. La Sylve ne bâtit pas : elle fait pousser. Ses tréants ont vu tomber la première pierre du Bastion, et ses dragons verts dorment sur les falaises depuis la fondation du monde.'},
  necro:{devise:'Rien ne se perd. Tout se relève.',
   histoire:'Quand la peste grise vida les vallées de l’est, l’Ordre du Linceul refusa d’enterrer ses morts. La Nécropole est née de ce refus : des cités de cryptes où les ancêtres servent encore. Ses nécromanciens disent que le Graal ne donne pas la vie, mais qu’il empêche de la perdre.'},
  horde:{devise:'Le plus fort parle, les autres écoutent.',
   histoire:'Les clans des Terres rouges n’ont jamais signé la Concorde : ils l’ont seulement tolérée. Gobelins, orques et ogres suivent le chef qui a la plus grosse hache et le plus long souffle. Leurs chamans écoutent le grondement des béhémoths pour savoir quand marcher sur les royaumes.'}},
 heros:{
  Aldric:'Fils d’un forgeron, adoubé sur le champ de bataille de Montclair.',Gauvain:'Ne recule jamais, même quand il le faudrait.',
  Roland:'Porte l’épée de son grand-père, ébréchée à la bataille du Gué.',Mélisende:'Première dame admise dans l’Ordre de l’Aube.',
  Bérénice:'Soigne les blessés des deux camps, à la colère des généraux.',Isolde:'A juré de retrouver le Graal pour fermer les obélisques.',
  Clothilde:'Ancienne copiste : elle connaît chaque carte du royaume.',Tristan:'Prêtre errant, aussi doué pour les sermons que pour la masse.',
  Sylvara:'Ses flèches tombent avant qu’on entende la corde.',Elanor:'A grandi parmi les centaures et parle leur langue.',
  Faelan:'Dernier gardien des sentiers du nord.',Thalia:'Suit les traces d’un dragon vert disparu depuis vingt ans.',
  Ysoria:'Fait pousser des ronces là où passent ses ennemis.',Liriel:'Garde dans une fiole la sève du premier chêne.',
  Maëlis:'Entend les arbres se plaindre de la guerre.',Elwyn:'Druide du cercle de pierres, plus vieux qu’il n’en a l’air.',
  Grokar:'A battu trois chefs de clan le même jour.',Urgash:'Compte ses victoires sur les dents de son collier.',
  Brakka:'Ne monte jamais à cheval : ses loups le portent.',Thorga:'Chef de guerre des Terres rouges, plus rusée que ses rivaux.',
  Mokar:'Entend les tambours avant qu’ils ne battent.',Rhazag:'Chaman aveugle qui voit par les yeux des rocs.',
  Sharna:'Fait trembler la terre quand elle chante.',Velka:'A dompté un béhémoth à mains nues, dit la légende.',
  Corbin:'Mort à la bataille du Gué, revenu le soir même.',Lazare:'Chevalier du Linceul qui cherche le nom qu’il a oublié.',
  Séverine:'Commande les morts comme une reine commande sa cour.',Ambroise:'Son cheval n’a plus de chair depuis un siècle.',
  Malachie:'Collectionne les crânes des grands généraux.',Ombeline:'Ne parle qu’aux défunts : les vivants l’ennuient.',
  Morgane:'Ancienne guérisseuse qui a refusé de laisser mourir.',Nérée:'Lit l’avenir dans la poussière des ossuaires.'},
 creatures:{
  piquier:'Paysans en armes, tenus par la discipline plus que par le courage.',archer:'Recrutés dans les villages : ils tirent sur tout ce qui menace leurs champs.',
  griffon:'Nichent dans les tours du Bastion et défendent leur nid comme ils défendraient leur seigneur.',croise:'Chevaliers de l’Ordre de l’Aube, en armure bénie.',
  moine:'Ils prient, puis ils frappent avec la lumière.',cavalier:'La charge des Lices a brisé plus d’une armée.',ange:'Messagers de l’aube : on n’en voit qu’une fois par génération.',
  centaure:'Gardiens des clairières, plus rapides que le vent.',nain:'Venus des montagnes pour forger les lames de la Sylve.',elfe:'Deux flèches pour chaque battement de cœur.',
  pegase:'Montures des messagers de la Sylve.',treant:'Les plus vieux arbres du Bois-Ancien, qui marchent quand on les fâche.',licorne:'Sa corne guérit ; sa colère tue.',
  dragonvert:'Endormis sur les falaises depuis l’aube du monde.',
  squelette:'Soldats d’autrefois, qui n’ont jamais quitté leur poste.',zombie:'Lents, sans peur, sans fin.',spectre:'Le froid qui passe sous les portes.',
  vampire:'Nobles du Linceul qui boivent la vie de leurs ennemis.',liche:'Mages qui ont vendu leur mort au lieu de leur âme.',chevnoir:'Leur malédiction voyage avec leur lame.',
  dragonos:'Le squelette d’un dragon, relevé par mille nécromanciens.',
  gobelin:'Nombreux, voleurs et toujours affamés.',chevloup:'Gobelins juchés sur des loups des steppes.',orque:'Lanceurs de haches des Terres rouges.',
  ogre:'Assez fort pour porter un bœuf, assez bête pour essayer.',roc:'Oiseaux géants qui enlèvent les chevaux dans les plaines.',cyclope:'Lancent des rochers aussi gros qu’eux.',
  behemoth:'Quand un béhémoth s’éveille, les clans se mettent en marche.',
  loup:'Meutes des forêts sombres, affamées en hiver.',troll:'Ses blessures se referment pendant qu’on le frappe.',wyverne:'Cousines venimeuses des dragons.'},
 lieux:{
  moulin:'Le meunier ne demande pas de quel royaume vous venez.',puits:'On dit qu’une naïade y a laissé son reflet.',
  autel:'Les anciens y gravaient leurs exploits avant la Concorde.',pierre:'Des runes que personne ne sait plus lire… sauf ceux qui touchent la pierre.',
  arbre:'Ses fruits ont le goût de ce qu’on ignore encore.',tour:'Bâtie pour guetter les dragons, elle guette maintenant les armées.',
  sanctuaire:'Un ermite y recopie les sorts depuis cent ans.',ecurie:'Des chevaux frais pour qui paie… ou pour qui sait parler aux palefreniers.',
  feu:'Les cendres sont encore tièdes : quelqu’un est parti en hâte.',habitation:'Des créatures du voisinage s’y abritent chaque semaine.',
  fontaine:'Une pièce, un vœu, et parfois le vœu se réalise.',obelisque:'Gravé d’une partie de la carte du Graal, comme le jurent les pèlerins.'},
 epilogues:{bastion:'Les cloches d’Ascalon sonnent sur toutes les plaines : la bannière d’acier flotte de nouveau sur Valcendre, et la Concorde porte désormais un seul nom.',
  sylve:'Les racines ont recouvert les ruines des anciens remparts. Sous les chênes du Bois-Ancien, on chante déjà la saison où la Sylve a repris le monde.',
  necro:'Le silence s’étend sur Valcendre. Les morts gardent les routes, et plus personne n’ose demander ce qu’est devenue la Concorde.',
  horde:'Les tambours des Terres rouges résonnent jusqu’à la mer. Les clans n’ont signé aucun traité : ils ont simplement pris tout le reste.'},
 rumeurs:['On dit que les obélisques gardent chacun un morceau de la carte du Graal.','Un berger jure avoir vu une lueur dorée sous les ruines d’Ascalon.','Les marchands se plaignent : les gardes des cols réclament leur part.','Sous les chênes du Bois-Ancien, les dryades chantent plus fort à chaque nouvelle lune.','Dans les Terres rouges, on parie sur le prochain chef de la Horde.','Les fossoyeurs de la Nécropole ne dorment plus la nuit, paraît-il.','Un vieux soldat raconte que la Concorde des Bannières tenait mieux quand le vin était moins cher.','Les forgerons du Bastion n’ont jamais eu autant de commandes.','Quelqu’un a vu des renards rôder autour des mines abandonnées.','On murmure qu’un dragon dort sous les montagnes de l’est.','Les puits enchantés seraient l’œuvre des premiers mages de Valcendre.','Le meunier ne donne qu’une fois par semaine, mais il donne bien.'],
 chargement:['Les peintres colorent le monde…','Les cartographes effacent leurs anciennes cartes…','Les obélisques sortent de terre…','Les clans des Terres rouges se rassemblent…',
  'Les cloches du Bastion sonnent l’alerte…','Les tréants s’étirent après l’hiver…','Les cryptes de la Nécropole s’entrouvrent…','Les pèlerins se mettent en route vers le Graal…']
};
/* fenêtre « Chroniques de Valcendre » (accueil et menu) */
function chroniques(){const M=LORE.monde;
 return fenetre(`<h2>Chroniques de ${M.nom}</h2><p style="font-style:italic;opacity:.85">« ${M.devise} »</p>${M.intro.map(p=>`<p>${p}</p>`).join('')}
 ${FACS.map(f=>{const L=LORE.factions[f];return`<h3 style="margin:14px 0 2px">${FAC[f].nom} <span style="font-weight:normal;font-style:italic;font-size:.85em;opacity:.8">— ${L.devise}</span></h3><p>${L.histoire}</p>`;}).join('')}`,[{t:'Fermer',or:true}],{init:f=>{/* 15/12 (graphiste) : fond plus opaque (les crédits de l'accueil transparaissaient), texte qui défile au téléphone */f.parentElement.style.background='rgba(8,5,2,.88)';f.style.maxHeight='88vh';f.style.overflowY='auto';}});}
function epilogue(fac){return (LORE.epilogues&&LORE.epilogues[fac])||'';}/* 15/12 : épilogue de la faction gagnante (écran de fin) */
function rumeur(k){const R=LORE.rumeurs||[];return R.length?R[((k%R.length)+R.length)%R.length]:'';}/* 15/12 : rumeur de taverne, choisie par la semaine et la ville (aucun tirage du jeu) */
function loreHeros(nom){return (LORE.heros&&LORE.heros[nom])||'';}
function loreCre(c){const L=LORE.creatures||{};return L[c]||L[String(c).replace(/2$/,'')]||'';}/* créatures améliorées : ligne de la forme de base */
function loreLieu(b){return (LORE.lieux&&LORE.lieux[b])||'';}
if(typeof module!=='undefined')module.exports={LORE};
