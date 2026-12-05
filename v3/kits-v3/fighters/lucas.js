// Lucas
'use strict';
module.exports = {
  id: 'lucas',
  num: '37',
  name: 'Lucas',
  w: 94,
  grab: 'Tether',
  speed: 4,
  smash: 15,
  thr: 8,
  s1: { name: 'PK Freeze', type: 'P', cost: 2, dmg: 12, sh: 1, text: 'Freeze: 2 per turn for 2 turns.' },
  s2: {
    name: 'PSI Magnet',
    type: 'R',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Absorbs Projectiles: no damage, and Lucas heals 6.'
  },
  passive: null,
  fs: { name: 'PK Starstorm', dmg: 12, br: false, text: 'Burn 3 (2 turns) + Heal 3.' }
};
