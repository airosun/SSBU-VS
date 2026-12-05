// Sora
'use strict';
module.exports = {
  id: 'sora',
  num: '82',
  name: 'Sora',
  w: 85,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Magic',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'Cycles after use: Firaga (Burn) -> Thundaga (Shock) -> Blizzaga (Freeze).'
  },
  s2: {
    name: 'Counterattack',
    type: 'C',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Deals 16 to an Attacker and Sora dodges the hit.'
  },
  passive: null,
  fs: { name: 'Sealing the Keyhole', dmg: 17, br: false, text: 'Drain 2.' }
};
