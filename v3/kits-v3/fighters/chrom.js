// Chrom
'use strict';
module.exports = {
  id: 'chrom',
  num: '25e',
  name: 'Chrom',
  w: 95,
  grab: 'Regular',
  speed: 3,
  smash: 16,
  thr: 8,
  s1: {
    name: 'Flare Blade',
    type: 'A',
    cost: 3,
    dmg: [ 11, 15, 19, 24 ],
    sh: [ 1, 1, 2, 'BREAK' ],
    text: 'Charge levels 0-3: every basic win adds a level; using it resets to 0. At full charge it breaks the shield outright.'
  },
  s2: { name: 'Counter', type: 'C', cost: 2, dmg: 16, sh: 0, text: 'Deals 16 to an Attacker.' },
  passive: null,
  fs: { name: 'Awakening Aether', dmg: 18, br: false, text: 'Heal 4. Flare Blade is fully charged.' }
};
