// Corrin
'use strict';
module.exports = {
  id: 'corrin',
  num: '62',
  name: 'Corrin',
  w: 98,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 9,
  s1: {
    name: 'Dragon Fang Shot',
    type: 'P',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'A charged fang shot. On a win it Weakens the opponent 2 (next win -2).'
  },
  s2: {
    name: 'Counter Surge',
    type: 'C',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Deals 16 to an Attacker. If it lands, Corrin gains Charge 3.'
  },
  passive: null,
  fs: { name: 'Torrential Roar', dmg: 17, br: false, text: 'Lock Attack + Weaken 3.' }
};
