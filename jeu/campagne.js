/* Sporée : ce qui donne du goût à la campagne. Les objectifs (trois étoiles par planète) et la voix des chamanes. */
(function () {
'use strict';
const min = s => tr`${Math.round(s / 60)} minutes`, T = g => g.tribes[0];
/* Un objectif : n(arg) son intitulé ; v(g) sa valeur ; max : à ne pas dépasser, sinon : à atteindre */
const KINDS = {
  time:  { n: a => tr`Gagner en moins de ${min(a)}`, v: g => g.time, max: 1, show: v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` },
  sham:  { n: a => a ? tr`Perdre ta chamane ${a} fois au plus` : tr('Ne jamais perdre ta chamane'), v: g => T(g).shDead || 0, max: 1 },
  lost:  { n: a => tr`Ne pas perdre plus de ${a} unités`, v: g => T(g).lost, max: 1 },
  huts:  { n: a => a ? tr`Perdre ${a} huttes au plus` : tr('Ne perdre aucune hutte'), v: g => T(g).hutsLost || 0, max: 1 },
  drown: { n: a => a ? tr`Pas plus de ${a} noyés` : tr('Aucun noyé'), v: g => T(g).drowned || 0, max: 1 },
  spr:   { n: () => tr('Tenir toutes les sources en même temps'), v: g => T(g).allSpr ? 1 : 0 },
  rite:  { n: a => a > 1 ? tr`Terminer ${a} rituels aux totems` : tr('Terminer un rituel au totem'), v: g => T(g).rites || 0 },
  sealed: { n: a => tr`Refermer ${a} failles`, v: g => T(g).sealed || 0 },
  stolen: { n: a => tr`Voler ${a} véhicules`, v: g => T(g).stolen || 0 },
  cut:   { n: a => tr`Couper ${a} bûches au plus`, v: g => T(g).cut || 0, max: 1 },
  posts: { n: a => tr`Abattre ${a} avant-postes`, v: g => T(g).posts || 0 },
  conv:  { n: a => tr`Rallier ${a} unités`, v: g => T(g).converted },
  pop:   { n: a => tr`Atteindre ${a} habitants`, v: g => T(g).topPop || 0 }
};
const PLANETS = [
  [['time', 1020], ['sham', 0], ['conv', 20]], [['time', 900], ['spr', 1], ['lost', 60]], [['time', 1020], ['rite', 1], ['sham', 0]], [['time', 1020], ['spr', 1], ['huts', 0]],
  [['time', 1200], ['rite', 1], ['lost', 80]], [['time', 1320], ['spr', 1], ['cut', 170]], [['time', 1020], ['lost', 60], ['sham', 2]], [['huts', 0], ['sham', 1], ['rite', 1]],
  [['drown', 3], ['pop', 100], ['sham', 1]], [['time', 1620], ['rite', 2], ['posts', 2]], [['time', 1620], ['sealed', 4], ['sham', 1]], [['time', 1920], ['posts', 2], ['rite', 1]],
  [['time', 1620], ['spr', 1], ['sham', 2]], [['time', 2520], ['spr', 1], ['sham', 3]],
  [['time', 1320], ['drown', 0], ['sham', 2]], [['time', 1800], ['sham', 2], ['stolen', 2]]
];
/* État de chaque objectif : ok (acquis), ko (raté), ou en cours. À la victoire, les limites respectées deviennent acquises. */
function state(g, m, won) {
  return PLANETS[m].map(([k, a]) => { const K = KINDS[k], v = K.v(g), over = v > a; return { text: K.n(a), ok: K.max ? !!won && !over : v >= a, ko: K.max ? over : !!won && v < a, val: K.max ? K.show ? K.show(v) : v ? tr`${v} pour l’instant` : '' : a > 1 ? `${Math.min(a, v)}/${a}` : '' }; });
}
const names = m => PLANETS[m].map(([k, a]) => KINDS[k].n(a));

/* ---------- Voix : une chamane par espèce, un caractère par tempérament ---------- */
const SHAMANS = [tr('Délicia'), tr('Muscaria'), tr('Cibaria'), tr('Orellane'), tr('Édulis'), tr('Esculenta'), tr('Comata'), tr('Pura')];
const MIND = [null,
  { nom: tr('la Furieuse'), trait: tr('Rancunière : brûle une hutte ou abats sa chamane, et elle accourt.') },
  { nom: tr('la Patiente'), trait: tr('Elle laisse venir, encaisse, puis contre-attaque dès que ton assaut faiblit.') },
  { nom: tr('la Sournoise'), trait: tr('Elle surveille ton armée et frappe quand elle est loin de chez toi.') }];
const LINES = [null, {
  hello: [tr('Encore une petite qui pousse sur MON sol.'), tr('Profite de ton petit coin. Il ne durera pas.'), tr('Je sens l’humus frais. Je sens la bagarre.')],
  attack: [tr('Assez attendu. On y va !'), tr('Mes guerrières ont faim.'), tr('Ouvre grand ta porte, on arrive !')],
  grudge: [tr('Tu as brûlé chez MOI ? J’arrive.'), tr('Ça, tu vas le payer. Tout de suite.'), tr('Personne ne me fait ça deux fois !')],
  repel: [tr('Ce n’était qu’un échauffement !'), tr('Bah. J’en ai plein d’autres.'), tr('Tu as eu de la chance. De la CHANCE !')],
  dead: [tr('Aïe ! Je reviens, et je reviens fâchée.'), tr('Tu crois que ça m’arrête ?')], kill: [tr('Une chamane de moins sous mes bottes !'), tr('C’est tout ? Déçue.')],
  other: [tr('Une de moins. À ton tour.'), tr('La place se libère. Pour moi.')], last: [tr('Si je tombe, je tombe chez toi !')], yield: [tr('Bon. D’accord. Tu cognes bien.')], big: [tr('On m’entend d’ici jusqu’à l’autre pôle !')]
}, {
  hello: [tr('Bonjour, voisine. Nous avons tout notre temps.'), tr('Que tes huttes soient pleines. Les miennes le seront.'), tr('Plante, arrose, attends. Tu verras.')],
  attack: [tr('Le moment est mûr.'), tr('Nous voici nombreuses. Tu devrais nous rejoindre.'), tr('C’est l’heure de la récolte.')],
  counter: [tr('Tu es essoufflée ? Alors c’est à moi.'), tr('Merci pour la visite. Je te raccompagne.'), tr('Tu as tout dépensé. Pas moi.')],
  repel: [tr('Rien ne presse. Nous reviendrons.'), tr('Une saison perdue, voilà tout.')],
  dead: [tr('Je repousserai. Je repousse toujours.'), tr('Ce n’est qu’un hiver.')], kill: [tr('Repose-toi un peu. Tu cours trop.'), tr('Les tiens ont l’air perdus. Je peux les accueillir.')],
  other: [tr('Elle était trop pressée.'), tr('Son sol sera fertile.')], last: [tr('Même le vieux mycélium sait mordre.')], yield: [tr('Prends soin des miens. Ils mangent bien.')], big: [tr('Regarde comme nous avons poussé.')]
}, {
  hello: [tr('Je te vois. Toi, pas encore.'), tr('Quelle jolie base. Mal gardée, mais jolie.'), tr('Ne te retourne pas.')],
  attack: [tr('Chut. Tu n’entends rien ?'), tr('Un petit cadeau, à ta porte.'), tr('Tu regardais ailleurs, non ?')],
  far: [tr('Ton armée est bien loin de chez toi…'), tr('Qui garde tes huttes, là, tout de suite ?'), tr('Belle promenade ? Moi aussi, j’en fais une.')],
  repel: [tr('Je voulais juste voir.'), tr('J’ai appris ce que je voulais savoir.')],
  dead: [tr('Tu as frappé une illusion. Presque.'), tr('Bien visé. Je m’en souviendrai.')], kill: [tr('Elle parlait trop fort.'), tr('Oh. Elle était seule ?')],
  other: [tr('Je l’avais prévenue. Enfin, non.'), tr('Plus que quelques témoins.')], last: [tr('Je n’avais pas prévu ça. Bravo.')], yield: [tr('Je me rends. Vraiment. Cette fois.')], big: [tr('Il y a plus de mes espions chez toi que tu ne crois.')]
}];
const role = (m, w) => m === 'ally' ? w === 2 ? tr('Ton alliée. Attaquée de deux côtés, elle compte sur toi.') : tr('Elle veut la citadelle du centre. Tu passes après.') : ROLE[m];
const ROLE = { flee: tr('Elle t’attend sur son île, et enverra ses barques sur ton refuge.'), solo: tr('Elle reste chez elle, mais ne te laissera pas approcher.'), race: tr('Elle veut l’Armageddon avant toi, et priera dès qu’elle aura une troupe.'), league: tr('Liguée contre toi avec les deux autres : quand l’une attaque, toutes attaquent.'), captives: tr('Ses guerrières gardent une partie des enclos.'), siege: tr('Elle t’assiège, par vagues de plus en plus fortes.') };
Object.assign(LINES[2], { ally: [tr('Voisine, on m’attaque de deux côtés. Aide-moi, et je m’en souviendrai.')], help: [tr('Elles sont à ma porte ! Viens vite !'), tr('Mes huttes brûlent. Où es-tu ?'), tr('Je tiens, mais plus pour longtemps.')], thanks: [tr('Une de moins. Je te dois un verger entier.')], saved: [tr('La citadelle est debout. Grâce à toi.')], league: [tr('J’ai longtemps attendu. C’est aujourd’hui.')] });
Object.assign(LINES[1], { league: [tr('On s’est mises d’accord, pour une fois : toi d’abord.')], race: [tr('Ce totem est à MOI. Pousse-toi.')] }); Object.assign(LINES[3], { league: [tr('Trois contre une. J’ai préparé le terrain.')], race: [tr('J’ai déjà commencé à prier. Tu n’avais pas vu ?')] }); LINES[2].race = [tr('Prier demande de la patience. J’en ai plus que toi.')];
LINES[1].hunt = [tr('Mes prisonnières ! Rattrapez-les, toutes !'), tr('Encore une cage ouverte ? Là, je me fâche.')]; LINES[3].hunt = [tr('Une cage s’ouvre, et je l’entends. Cours.'), tr('Tu laisses des traces, tu sais.')]; LINES[2].hunt = [tr('Ramenez-les-moi. Doucement, mais ramenez-les.')];
window.Campagne = { role, PLANETS, KINDS, state, names, SHAMANS, MIND, LINES, MAX: PLANETS.length * 3 };
})();
