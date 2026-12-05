// Sonic
'use strict';
module.exports = {
  id: 'sonic',
  num: '38',
  name: 'Sonic',
  w: 86,
  grab: 'Regular',
  speed: 5,
  smash: 15,
  thr: 8,
  s1: {
    name: 'Homing Attack',
    type: 'A',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'If it hits a raised Shield, Sonic bounces off and gains Armor 3 next turn.'
  },
  s2: {
    name: 'Spin Dash',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: 1,
    text: 'Always wins Attack clashes. Beats Projectiles.'
  },
  passive: null,
  fs: { name: 'Super Sonic', dmg: 13, br: false, text: 'Armor 4 for 2 turns.' }
};
