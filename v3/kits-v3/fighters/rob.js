// R.O.B.
'use strict';
module.exports = {
  id: 'rob',
  num: '42',
  name: 'R.O.B.',
  w: 106,
  grab: 'Regular',
  speed: 2,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Robo Beam',
    type: 'P',
    cost: 2,
    dmg: [ 0, 11, 16, 22 ],
    sh: [ 0, 1, 1, 2 ],
    text: 'Charge stages 0-3. Starts at stage 3 and recharges 1 stage per turn (not on the turn it fires). Firing drains it to 0 and it cannot fire at stage 0. (Charge lives inside the Special; R.O.B. has no passive.)'
  },
  s2: {
    name: 'Arm Rotor',
    type: 'R+A',
    cost: 2,
    dmg: 15,
    sh: 1,
    text: 'Spinning arms: 2 hits. Reflects projectiles back.'
  },
  passive: null,
  fs: {
    name: 'Guided Robo Beam',
    dmg: 21,
    br: true,
    text: 'Ignores Armor. Robo Beam refills to stage 3. Breaks the shield outright.'
  }
};
