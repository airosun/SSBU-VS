// Samus
'use strict';
module.exports = {
  id: 'samus',
  num: '04',
  name: 'Samus',
  w: 108,
  grab: 'Tether',
  speed: 3,
  smash: 15,
  thr: 10,
  s1: {
    name: 'Charge Shot',
    type: 'P',
    cost: 2,
    dmg: [ 9, 13, 17, 22 ],
    sh: [ 1, 1, 2, 2 ],
    text: 'Charge levels 0-3: every basic win adds a level. Firing resets the charge, win or lose.'
  },
  s2: {
    name: 'Missile',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Homing missile. 1/8 chance it is a Super Missile: 20 and shield damage 2.'
  },
  passive: null,
  fs: { name: 'Zero Laser', dmg: 11, br: false, text: 'Burn 3 (3 turns). Charge Shot is fully charged.' }
};
