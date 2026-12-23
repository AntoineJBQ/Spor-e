/* Sporée : ce qui donne du goût à la campagne. Les objectifs (trois étoiles par planète) et la voix des chamanes. */
(function () {
'use strict';
const min = s => `${Math.round(s / 60)} minutes`, T = g => g.tribes[0];
/* Un objectif : n(arg) son intitulé ; v(g) sa valeur ; max : à ne pas dépasser, sinon : à atteindre */
const KINDS = {
  time:  { n: a => `Gagner en moins de ${min(a)}`, v: g => g.time, max: 1, show: v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` },
  sham:  { n: a => a ? `Perdre ta chamane ${a} fois au plus` : 'Ne jamais perdre ta chamane', v: g => T(g).shDead || 0, max: 1 },
  lost:  { n: a => `Ne pas perdre plus de ${a} unités`, v: g => T(g).lost, max: 1 },
  huts:  { n: a => a ? `Perdre ${a} huttes au plus` : 'Ne perdre aucune hutte', v: g => T(g).hutsLost || 0, max: 1 },
  drown: { n: a => a ? `Pas plus de ${a} noyés` : 'Aucun noyé', v: g => T(g).drowned || 0, max: 1 },
  spr:   { n: () => 'Tenir toutes les sources en même temps', v: g => T(g).allSpr ? 1 : 0 },
  rite:  { n: a => a > 1 ? `Terminer ${a} rituels aux totems` : 'Terminer un rituel au totem', v: g => T(g).rites || 0 },
  posts: { n: a => `Abattre ${a} avant-postes`, v: g => T(g).posts || 0 },
  conv:  { n: a => `Rallier ${a} unités`, v: g => T(g).converted },
  pop:   { n: a => `Atteindre ${a} habitants`, v: g => T(g).topPop || 0 }
};
const PLANETS = [
  [['time', 900], ['sham', 0], ['conv', 20]], [['time', 780], ['spr', 1], ['lost', 60]], [['time', 900], ['rite', 1], ['sham', 0]], [['time', 900], ['spr', 1], ['huts', 0]],
  [['time', 1080], ['rite', 1], ['lost', 80]], [['time', 1200], ['spr', 1], ['sham', 0]], [['time', 900], ['lost', 60], ['sham', 2]], [['huts', 0], ['sham', 1], ['rite', 1]],
  [['drown', 3], ['pop', 100], ['sham', 1]], [['time', 1500], ['rite', 2], ['posts', 2]], [['time', 1500], ['spr', 1], ['sham', 1]], [['time', 1800], ['posts', 2], ['rite', 1]],
  [['time', 1500], ['spr', 1], ['sham', 2]], [['time', 2400], ['spr', 1], ['sham', 3]]
];
/* État de chaque objectif : ok (acquis), ko (raté), ou en cours. À la victoire, les limites respectées deviennent acquises. */
function state(g, m, won) {
  return PLANETS[m].map(([k, a]) => { const K = KINDS[k], v = K.v(g), over = v > a; return { text: K.n(a), ok: K.max ? !!won && !over : v >= a, ko: K.max ? over : !!won && v < a, val: K.max ? K.show ? K.show(v) : v ? `${v} pour l’instant` : '' : a > 1 ? `${Math.min(a, v)}/${a}` : '' }; });
}
const names = m => PLANETS[m].map(([k, a]) => KINDS[k].n(a));

/* ---------- Voix : une chamane par espèce, un caractère par tempérament ---------- */
const SHAMANS = ['Délicia', 'Muscaria', 'Cibaria', 'Orellane', 'Édulis', 'Esculenta', 'Comata', 'Pura'];
const MIND = [null,
  { nom: 'la Furieuse', trait: 'Rancunière : brûle une hutte ou abats sa chamane, et elle accourt.' },
  { nom: 'la Patiente', trait: 'Elle laisse venir, encaisse, puis contre-attaque dès que ton assaut faiblit.' },
  { nom: 'la Sournoise', trait: 'Elle surveille ton armée et frappe quand elle est loin de chez toi.' }];
const LINES = [null, {
  hello: ['Encore une petite qui pousse sur MON sol.', 'Profite de ton petit coin. Il ne durera pas.', 'Je sens l’humus frais. Je sens la bagarre.'],
  attack: ['Assez attendu. On y va !', 'Mes guerrières ont faim.', 'Ouvre grand ta porte, on arrive !'],
  grudge: ['Tu as brûlé chez MOI ? J’arrive.', 'Ça, tu vas le payer. Tout de suite.', 'Personne ne me fait ça deux fois !'],
  repel: ['Ce n’était qu’un échauffement !', 'Bah. J’en ai plein d’autres.', 'Tu as eu de la chance. De la CHANCE !'],
  dead: ['Aïe ! Je reviens, et je reviens fâchée.', 'Tu crois que ça m’arrête ?'], kill: ['Une chamane de moins sous mes bottes !', 'C’est tout ? Déçue.'],
  other: ['Une de moins. À ton tour.', 'La place se libère. Pour moi.'], last: ['Si je tombe, je tombe chez toi !'], yield: ['Bon. D’accord. Tu cognes bien.'], big: ['On m’entend d’ici jusqu’à l’autre pôle !']
}, {
  hello: ['Bonjour, voisine. Nous avons tout notre temps.', 'Que tes huttes soient pleines. Les miennes le seront.', 'Plante, arrose, attends. Tu verras.'],
  attack: ['Le moment est mûr.', 'Nous voici nombreuses. Tu devrais nous rejoindre.', 'C’est l’heure de la récolte.'],
  counter: ['Tu es essoufflée ? Alors c’est à moi.', 'Merci pour la visite. Je te raccompagne.', 'Tu as tout dépensé. Pas moi.'],
  repel: ['Rien ne presse. Nous reviendrons.', 'Une saison perdue, voilà tout.'],
  dead: ['Je repousserai. Je repousse toujours.', 'Ce n’est qu’un hiver.'], kill: ['Repose-toi un peu. Tu cours trop.', 'Les tiens ont l’air perdus. Je peux les accueillir.'],
  other: ['Elle était trop pressée.', 'Son sol sera fertile.'], last: ['Même le vieux mycélium sait mordre.'], yield: ['Prends soin des miens. Ils mangent bien.'], big: ['Regarde comme nous avons poussé.']
}, {
  hello: ['Je te vois. Toi, pas encore.', 'Quelle jolie base. Mal gardée, mais jolie.', 'Ne te retourne pas.'],
  attack: ['Chut. Tu n’entends rien ?', 'Un petit cadeau, à ta porte.', 'Tu regardais ailleurs, non ?'],
  far: ['Ton armée est bien loin de chez toi…', 'Qui garde tes huttes, là, tout de suite ?', 'Belle promenade ? Moi aussi, j’en fais une.'],
  repel: ['Je voulais juste voir.', 'J’ai appris ce que je voulais savoir.'],
  dead: ['Tu as frappé une illusion. Presque.', 'Bien visé. Je m’en souviendrai.'], kill: ['Elle parlait trop fort.', 'Oh. Elle était seule ?'],
  other: ['Je l’avais prévenue. Enfin, non.', 'Plus que quelques témoins.'], last: ['Je n’avais pas prévu ça. Bravo.'], yield: ['Je me rends. Vraiment. Cette fois.'], big: ['Il y a plus de mes espions chez toi que tu ne crois.']
}];
const role = (m, w) => m === 'ally' ? w === 2 ? 'Ton alliée. Attaquée de deux côtés, elle compte sur toi.' : 'Elle veut la citadelle du centre. Tu passes après.' : ROLE[m];
const ROLE = { race: 'Elle veut l’Armageddon avant toi, et priera dès qu’elle aura une troupe.', league: 'Liguée contre toi avec les deux autres : quand l’une attaque, toutes attaquent.', captives: 'Ses guerrières gardent une partie des enclos.', siege: 'Elle t’assiège, par vagues de plus en plus fortes.' };
Object.assign(LINES[2], { ally: ['Voisine, on m’attaque de deux côtés. Aide-moi, et je m’en souviendrai.'], help: ['Elles sont à ma porte ! Viens vite !', 'Mes huttes brûlent. Où es-tu ?', 'Je tiens, mais plus pour longtemps.'], thanks: ['Une de moins. Je te dois un verger entier.'], saved: ['La citadelle est debout. Grâce à toi.'], league: ['J’ai longtemps attendu. C’est aujourd’hui.'] });
Object.assign(LINES[1], { league: ['On s’est mises d’accord, pour une fois : toi d’abord.'], race: ['Ce totem est à MOI. Pousse-toi.'] }); Object.assign(LINES[3], { league: ['Trois contre une. J’ai préparé le terrain.'], race: ['J’ai déjà commencé à prier. Tu n’avais pas vu ?'] }); LINES[2].race = ['Prier demande de la patience. J’en ai plus que toi.'];
window.Campagne = { role, PLANETS, KINDS, state, names, SHAMANS, MIND, LINES, MAX: PLANETS.length * 3 };
})();
