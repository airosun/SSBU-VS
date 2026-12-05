// Ryu
'use strict';
module.exports = {
  id: 'ryu',
  num: '60',
  name: 'Ryu',
  w: 103,
  grab: 'Regular',
  speed: 3,
  smash: 16,
  thr: 9,
  s1: {
    name: 'Hadoken',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'Fireball. Charged by a prior win: +3 (max +3).'
  },
  s2: { name: 'Shoryuken', type: 'A', cost: 2, dmg: 17, sh: 1, text: 'Wins Attack clashes outright.' },
  passive: null,
  fs: { name: 'Shin Shoryuken', dmg: 21, br: true, text: 'Breaks the shield outright.' }
};
