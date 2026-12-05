// Young Link
'use strict';
module.exports = {
  id: 'ylink',
  num: '22',
  name: 'Young Link',
  w: 88,
  grab: 'Tether',
  speed: 4,
  smash: 14,
  thr: 8,
  s1: { name: 'Fire Arrow', type: 'P', cost: 2, dmg: 13, sh: 1, text: 'Burn: 1 per turn for 2 turns.' },
  s2: {
    name: 'Boomerang',
    type: 'P',
    cost: 2,
    dmg: '11 + 11',
    sh: 1,
    text: 'Hits going out this turn, and again coming back a turn after the next.'
  },
  passive: null,
  fs: { name: 'Triforce Slash', dmg: 20, br: false, text: 'Stagger.' }
};
