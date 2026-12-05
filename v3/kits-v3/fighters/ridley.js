// Ridley
'use strict';
module.exports = {
  id: 'ridley',
  num: '65',
  name: 'Ridley',
  w: 107,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 12,
  s1: {
    name: 'Space Pirate Rush',
    type: 'CG',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Command grab: the pirates drag them in.'
  },
  s2: {
    name: 'Skewer',
    type: 'A',
    cost: 2,
    dmg: 18,
    sh: 2,
    text: 'Tail stab. 1/6 chance to pin: Stagger next turn.'
  },
  passive: null,
  fs: { name: 'Plasma Scream', dmg: 20, br: false, text: 'The opponent loses 2 meter.' }
};
