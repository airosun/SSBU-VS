// Pichu
'use strict';
module.exports = {
  id: 'pichu',
  num: '19',
  name: 'Pichu',
  w: 62,
  grab: 'Regular',
  speed: 5,
  smash: 11,
  thr: 7,
  s1: {
    name: 'Thunder Jolt',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: '1/8 chance to Paralyze. Pichu takes Recoil 2.'
  },
  s2: {
    name: 'Thunder',
    type: 'P',
    cost: 3,
    dmg: 22,
    sh: 2,
    text: '1/8 chance to Paralyze. Pichu takes Recoil 4.'
  },
  passive: { name: 'Recoil', text: "Pichu's Attack and Specials all have recoil (Grab excepted)." },
  fs: { name: 'Volt Tackle', dmg: 22, br: false, text: 'Paralyze. Pichu takes Recoil 3.' }
};
