// Peach
'use strict';
module.exports = {
  id: 'peach',
  num: '13',
  name: 'Peach',
  w: 89,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 9,
  s1: { name: 'Toad', type: 'C', cost: 2, dmg: 13, sh: 0, text: 'Deals 13 to an Attacker.' },
  s2: {
    name: 'Vegetable',
    type: 'P',
    cost: 2,
    dmg: '11 | 13 | 17 | 22 | 5 | 28',
    sh: [ 1, 1, 2, 2, 'BREAK', 'BREAK' ],
    text: 'Random item: Turnip 50% = 11, Winky Face 20% = 13, Dot Eyes 10% = 17, Stitch Face 10% = 22, Mr. Saturn 5% = 5 + instant shield break, Bob-omb 5% = 28 + instant shield break.'
  },
  passive: null,
  fs: {
    name: 'Peach Blossom',
    dmg: 12,
    br: false,
    text: 'The opponent falls asleep (Stagger + Paralyze next turn). Peach heals 5.'
  }
};
