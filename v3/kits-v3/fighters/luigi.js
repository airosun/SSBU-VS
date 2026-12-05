// Luigi
'use strict';
module.exports = {
  id: 'luigi',
  num: '09',
  name: 'Luigi',
  w: 97,
  grab: 'Tether',
  speed: 3,
  smash: 14,
  thr: 8,
  s1: { name: 'Fireball', type: 'P', cost: 2, dmg: 8, sh: 1, text: 'Bouncing fireball.' },
  s2: {
    name: 'Green Missile',
    type: 'A',
    cost: 2,
    dmg: 13,
    sh: [ 1, 2 ],
    text: '1/8 chance to Misfire: 22 instead.'
  },
  passive: null,
  fs: {
    name: 'Poltergust G-00',
    dmg: 14,
    br: false,
    text: 'Drain 2, and Luigi gains the meter he drained.'
  }
};
