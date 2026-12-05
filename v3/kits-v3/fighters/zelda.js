// Zelda
'use strict';
module.exports = {
  id: 'zelda',
  num: '17',
  name: 'Zelda',
  w: 85,
  grab: 'Regular',
  speed: 2,
  smash: 13,
  thr: 8,
  s1: {
    name: "Nayru's Love",
    type: 'R',
    cost: 2,
    dmg: 11,
    sh: 0,
    text: 'Reflects Projectiles. Against an Attack it trades: Zelda takes the hit and deals 11.'
  },
  s2: { name: 'Phantom Slash', type: 'A', cost: 2, dmg: 17, sh: 2, text: 'A phantom knight charges in.' },
  passive: null,
  fs: { name: 'Triforce of Wisdom', dmg: 15, br: false, text: '23 if the opponent is below 40 HP.' }
};
