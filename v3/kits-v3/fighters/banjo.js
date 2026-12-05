// Banjo & Kazooie
'use strict';
module.exports = {
  id: 'banjo',
  num: '73',
  name: 'Banjo & Kazooie',
  w: 106,
  grab: 'Regular',
  speed: 3,
  smash: 16,
  thr: 9,
  s1: {
    name: 'Wonderwing',
    type: 'A',
    cost: 2,
    dmg: 20,
    sh: 2,
    text: 'Armored dash attack: 5 uses per fight. Armor 2 on the turn it is used (the hit you take is reduced by 2).'
  },
  s2: {
    name: 'Rear Egg',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Kazooie fires an egg straight back. Also lands on a Close Attack that beats it: if Banjo loses to an Attack or Grab this turn, the egg still hits for 6.'
  },
  passive: null,
  fs: {
    name: 'The Mighty Jinjonator',
    dmg: 22,
    br: true,
    text: 'Regain 1 Wonderwing use. Breaks the shield outright.'
  }
};
