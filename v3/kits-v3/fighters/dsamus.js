// Dark Samus
'use strict';
module.exports = {
  id: 'dsamus',
  num: '04e',
  name: 'Dark Samus',
  w: 108,
  grab: 'Tether',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Charge Shot',
    type: 'P',
    cost: 2,
    dmg: [ 9, 13, 17, 22 ],
    sh: [ 1, 1, 2, 2 ],
    text: 'Charge levels 0-3: every basic win adds a level. Firing resets the charge, win or lose.'
  },
  s2: {
    name: 'Bomb',
    type: 'A',
    cost: 2,
    dmg: 10,
    sh: 1,
    text: "Morph Ball bomb. Leaves a mine: the opponent's next Attack-type action takes 4 extra damage to themselves."
  },
  passive: null,
  fs: {
    name: 'Phazon Laser',
    dmg: 14,
    br: false,
    text: 'Burn 2 (2 turns) + Drain 2. Charge Shot is fully charged.'
  }
};
