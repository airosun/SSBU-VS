// Simon
'use strict';
module.exports = {
  id: 'simon',
  num: '66',
  name: 'Simon',
  w: 107,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Cross',
    type: 'P',
    cost: 2,
    dmg: '11 + 11',
    sh: 1,
    text: 'Boomerang: hits going out, and again a turn after the next.'
  },
  s2: { name: 'Holy Water', type: 'P', cost: 2, dmg: 10, sh: 1, text: 'Burn: 2 per turn for 2 turns.' },
  passive: null,
  fs: { name: 'Grand Cross', dmg: 13, br: false, text: 'Burn 2 (3 turns) + Stagger.' }
};
