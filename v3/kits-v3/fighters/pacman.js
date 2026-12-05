// Pac-Man
'use strict';
module.exports = {
  id: 'pacman',
  num: '55',
  name: 'Pac-Man',
  w: 95,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Bonus Fruit',
    type: 'P',
    cost: 2,
    dmg: [
       8, 10, 12, 14,
      16, 18, 20, 24
    ],
    sh: [
      1, 1, 1, 1,
      1, 1, 2, 2
    ],
    text: 'Cherry through Key. The fruit advances one step each turn since it was last thrown; throwing resets it to Cherry.'
  },
  s2: {
    name: 'Power Pellet',
    type: 'B',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Pac-Man eats a Pellet: for the next 2 turns his hits deal +5 and he can't be Staggered."
  },
  passive: null,
  fs: { name: 'Super PAC-MAN', dmg: 18, br: false, text: 'Bonus Fruit jumps straight to Key (+8).' }
};
