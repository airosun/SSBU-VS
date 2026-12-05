// Mario
'use strict';
module.exports = {
  id: 'mario',
  num: '01',
  name: 'Mario',
  w: 98,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 9,
  s1: { name: 'Fireball', type: 'P', cost: 2, dmg: 9, sh: 1, text: 'Bouncing fireball.' },
  s2: {
    name: 'Cape',
    type: 'R',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: 'Reflects Projectiles back at full damage and effects. Against an Attack it trades: Mario takes the hit and deals 6, and the opponent is Weakened 3.'
  },
  passive: null,
  fs: { name: 'Mario Finale', dmg: 15, br: false, text: 'Burn 3 (2 turns).' }
};
