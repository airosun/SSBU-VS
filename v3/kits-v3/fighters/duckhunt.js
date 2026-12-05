// Duck Hunt
'use strict';
module.exports = {
  id: 'duckhunt',
  num: '59',
  name: 'Duck Hunt',
  w: 86,
  grab: 'Regular',
  speed: 2,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Trick Shot',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Kicks the can and shoots it. Always hits for 12; 1/8 chance the can detonates for 18.'
  },
  s2: {
    name: 'Wild Gunman',
    type: 'P',
    cost: 2,
    dmg: '11 | 20 | 7 x 2-3',
    sh: [ 1, 2, 1 ],
    text: 'Random Gunman with equal odds. Red Scarf: 11 + Burn. Lanky: 20. Black Coat: 2-3 shots of 7.'
  },
  passive: null,
  fs: {
    name: 'NES Zapper Posse',
    dmg: 21,
    br: false,
    text: 'Three shots of 7 (Armor reduces each shot).'
  }
};
