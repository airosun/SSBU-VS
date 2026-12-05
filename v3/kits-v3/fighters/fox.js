// Fox
'use strict';
module.exports = {
  id: 'fox',
  num: '07',
  name: 'Fox',
  w: 77,
  grab: 'Regular',
  speed: 5,
  smash: 13,
  thr: 8,
  s1: { name: 'Blaster', type: 'P', cost: 1, dmg: 8, sh: 1, text: 'Three quick shots. Cheap.' },
  s2: {
    name: 'Reflector',
    type: 'R',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: 'Reflects Projectiles back. Against an Attack it trades: Fox takes the hit and deals 6.'
  },
  passive: null,
  fs: { name: 'Team Star Fox', dmg: 17, br: false, text: 'Lock Shield. Gain Charge 3.' }
};
