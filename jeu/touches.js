/* Touches du clavier. Le code du jeu parle toujours de la touche d'origine (« KeyT » = hutte) ;
   from() traduit la touche pressée vers elle, name() donne le nom à afficher pour la touche choisie par le joueur. */
(function () {
'use strict';
const GROUPS = [
  [tr('Caméra'), [['KeyW', tr('Avancer')], ['KeyS', tr('Reculer')], ['KeyA', tr('Aller à gauche')], ['KeyD', tr('Aller à droite')], ['KeyQ', tr('Tourner à gauche')], ['KeyE', tr('Tourner à droite')], ['Space', tr('Chamane')], ['KeyH', tr('Base')], ['Tab', tr('Carte de la planète')]]],
  [tr('Troupes'), [['KeyO', tr('Arrêter')], ['KeyM', tr('Patrouiller')], ['Period', tr('Escorter la chamane')], ['KeyF', tr('Fidèles inactifs')], ['KeyB', tr('Choisir des habitants')], ['KeyZ', tr('Groupe 1')], ['KeyX', tr('Groupe 2')], ['KeyC', tr('Groupe 3')], ['KeyV', tr('Groupe 4')]]],
  [tr('Bâtir'), [['KeyT', tr('Hutte')], ['KeyY', tr('Tour')], ['KeyU', tr('Camp guerrier')], ['KeyI', tr('Fosse à feu')], ['KeyG', tr('Temple')], ['KeyJ', tr('Repaire')], ['KeyK', tr('Port')], ['KeyL', tr('Ballons')], ['KeyR', tr('Tourner le bâtiment')]]],
  [tr('Partie'), [['KeyP', tr('Pause')], ['KeyN', tr('Changer d’onglet')]]]
];
const DEF = new Set(GROUPS.flatMap(q => q[1].map(a => a[0]))), AZERTY = { KeyQ: 'A', KeyA: 'Q', KeyW: 'Z', KeyZ: 'W', Semicolon: 'M', KeyM: ',', Period: ':' }, WORD = { Space: tr('Espace'), Tab: 'Tab', Backspace: tr('Retour arrière'), Enter: tr('Entrée'), CapsLock: tr('Verr. maj'), Delete: tr('Suppr'), Insert: 'Inser', Home: 'Home', End: 'End', PageUp: 'Page ↑', PageDown: 'Page ↓' };
let map = {}, seen = {}, save = () => {};
const phys = d => map[d] || d;
window.Touches = {
  GROUPS, init(o, s) { map = o.keys || (o.keys = {}); seen = o.knames || (o.knames = {}); save = s; },
  from(code) { for (const d in map) if (map[d] === code) return d; return DEF.has(code) && map[code] ? '' : code; },
  name(d) { const p = phys(d); return WORD[p] || seen[p] || (LANG === 'fr' && AZERTY[p]) || (/^(Key|Digit)(.)$/.exec(p) || [])[2] || p.replace('Numpad', 'Num ').replace('Backquote', '²').replace('Period', '.').replace('IntlBackslash', '<'); },
  free: code => !!code && !/^(Escape|Digit\d|Arrow|F\d+$|Shift|Control|Alt|Meta|OS|ContextMenu|PrintScreen|Unidentified)/.test(code), // chiffres : sorts ; flèches : caméra
  bind(d, p) { const o = [...DEF].find(q => q !== d && phys(q) === p), was = phys(d); map[d] = p; if (o) map[o] = was; for (const q in map) if (map[q] === q) delete map[q]; save(); return o || null; },
  reset() { for (const q in map) delete map[q]; save(); }, changed: () => Object.keys(map).length > 0,
  learn(code, key) { // le clavier réel corrige le nom affiché : AZERTY, QWERTY, QWERTZ…
    if (!code || WORD[code] || !key || key.length !== 1 || key === ' ' || /^Digit|^Numpad/.test(code)) return false; const n = key.toUpperCase(); if (this.nameOf(code) === n) return false; seen[code] = n; save(); return true;
  },
  nameOf: p => seen[p] || (LANG === 'fr' && AZERTY[p]) || (/^Key(.)$/.exec(p) || [])[1] || ''
};
})();
