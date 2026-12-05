// King Dedede
'use strict';
module.exports = {
  id: 'dedede',
  num: '39',
  name: 'King Dedede',
  w: 127,
  grab: 'Regular',
  speed: 1,
  smash: 20,
  thr: 12,
  s1: {
    name: 'Gordo Throw',
    type: 'P',
    cost: 2,
    dmg: 20,
    sh: 2,
    text: 'Loses to Attack: the Gordo is sent back and Dedede takes 12.'
  },
  s2: {
    name: 'Jet Hammer',
    type: 'A',
    cost: 3,
    dmg: 26,
    sh: 3,
    text: 'Charged hammer swing. End lag only if it misses.'
  },
  passive: null,
  fs: { name: 'Dede-rush', dmg: 19, br: false, text: 'Stagger (trapped in the Gordo cage).' }
};
