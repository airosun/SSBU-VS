// Inkling
'use strict';
module.exports = {
  id: 'inkling',
  num: '64',
  name: 'Inkling',
  w: 94,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Splat Roller',
    type: 'A',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'Rolls through. Coats the enemy with 2 Ink.'
  },
  s2: { name: 'Splat Bomb', type: 'P', cost: 2, dmg: 16, sh: 1, text: 'Coats the enemy with 3 Ink.' },
  passive: {
    name: 'Ink Tank',
    text: 'Her hits coat the enemy in Ink: +1 stack per landed hit (max 5). Each stack adds +1 damage to every hit Inkling lands and the enemy takes +1 per stack from her. Ink loses one stack per turn.'
  },
  fs: { name: 'Killer Wail', dmg: 20, br: false, text: 'Covers the opponent in 3 Ink.' }
};
