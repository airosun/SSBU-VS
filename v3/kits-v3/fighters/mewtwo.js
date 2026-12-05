// Mewtwo
'use strict';
module.exports = {
  id: 'mewtwo',
  num: '24',
  name: 'Mewtwo',
  w: 79,
  grab: 'Regular',
  speed: 3,
  smash: 13,
  thr: 9,
  s1: {
    name: 'Shadow Ball',
    type: 'P',
    cost: 2,
    dmg: [ 10, 14, 18, 22 ],
    sh: [ 1, 1, 2, 2 ],
    text: 'Charge levels 0-3: every basic win adds a level. Firing resets it.'
  },
  s2: {
    name: 'Confusion',
    type: 'R',
    cost: 2,
    dmg: 3,
    sh: 0,
    text: 'Reflects Projectiles back. Against an Attack it trades: deals 3 and the attacker is Staggered next turn.'
  },
  passive: null,
  fs: {
    name: 'Psystrike',
    dmg: 20,
    br: true,
    text: 'Stagger (2 turns) + Paralyze. Breaks the shield outright.'
  }
};
