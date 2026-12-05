// Sheik
'use strict';
module.exports = {
  id: 'sheik',
  num: '16',
  name: 'Sheik',
  w: 78,
  grab: 'Regular',
  speed: 5,
  smash: 11,
  thr: 7,
  s1: {
    name: 'Needle Storm',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Three needles of 4 (Armor reduces each).'
  },
  s2: { name: 'Bouncing Fish', type: 'A', cost: 2, dmg: 16, sh: 1, text: 'Diving kick.' },
  passive: null,
  fs: { name: 'Sheikah Dance', dmg: 16, br: false, text: 'Weaken 6.' }
};
