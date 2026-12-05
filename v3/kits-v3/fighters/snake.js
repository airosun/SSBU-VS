// Snake
'use strict';
module.exports = {
  id: 'snake',
  num: '31',
  name: 'Snake',
  w: 106,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 10,
  s1: {
    name: 'Remote Missile',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: "Guided missile. 1/8 chance it's a Nikita boost: 18."
  },
  s2: {
    name: 'C4',
    type: 'P',
    cost: 2,
    dmg: 2,
    sh: 0,
    text: 'Sticks a C4 on the enemy: explodes for 24 after 3 turns (ignores shield), or at once if Snake lands another C4. If the carrier wins an exchange it passes back.'
  },
  passive: null,
  fs: {
    name: 'Covering Fire',
    dmg: 10,
    br: false,
    text: 'Burn 5 (2 turns): missiles keep landing. Sticks a C4 on the opponent.'
  }
};
