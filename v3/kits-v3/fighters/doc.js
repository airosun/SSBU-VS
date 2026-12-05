// Dr. Mario
'use strict';
module.exports = {
  id: 'doc',
  num: '18',
  name: 'Dr. Mario',
  w: 98,
  grab: 'Regular',
  speed: 2,
  smash: 14,
  thr: 9,
  s1: {
    name: 'Super Sheet',
    type: 'R',
    cost: 2,
    dmg: 5,
    sh: 0,
    text: 'Reflects Projectiles back at full damage. Against an Attack it trades: Doc takes the hit and deals 5.'
  },
  s2: {
    name: 'Dr. Tornado',
    type: 'A',
    cost: 2,
    dmg: 15,
    sh: 1,
    text: 'Spinning multi-hit: 3 hits of 5 (Armor reduces each hit).'
  },
  passive: null,
  fs: { name: 'Doctor Finale', dmg: 15, br: false, text: 'Heal 5.' }
};
