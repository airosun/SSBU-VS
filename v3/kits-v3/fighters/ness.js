// Ness
'use strict';
module.exports = {
  id: 'ness',
  num: '10',
  name: 'Ness',
  w: 94,
  grab: 'Tether',
  speed: 4,
  smash: 13,
  thr: 9,
  s1: { name: 'PK Fire', type: 'P', cost: 2, dmg: 10, sh: 1, text: 'Burn: 2 per turn for 2 turns.' },
  s2: {
    name: 'PSI Magnet',
    type: 'R',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Absorbs Projectiles: no damage, and Ness heals 6.'
  },
  passive: null,
  fs: { name: 'PK Starstorm', dmg: 12, br: false, text: 'Burn 2 (5 turns): the stars keep falling.' }
};
