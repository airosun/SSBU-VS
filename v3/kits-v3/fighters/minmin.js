// Min Min
'use strict';
module.exports = {
  id: 'minmin',
  num: '76',
  name: 'Min Min',
  w: 104,
  grab: 'Tether',
  smash: 14,
  thr: 10,
  s1: {
    name: 'Punch',
    type: 'A',
    cost: 2,
    dmg: '16 | 11 + 11 | 28',
    sh: [ 1, 1, 3 ],
    text: 'Uses the equipped Arm, then cycles: Dragon (16 + Burn), Ram-Ram (two hits of 11), Megawatt (28, recoil 8 to Min Min).'
  },
  s2: {
    name: 'ARMS Change',
    type: 'B',
    cost: 1,
    dmg: 0,
    sh: 0,
    text: 'Pick which Arm is equipped on the next Punch.'
  },
  passive: {
    name: 'Powered Up Dragon',
    text: 'After Min Min wins a Grab with the Dragon Arm equipped, the Dragon is Powered Up: the next Dragon Punch counts as both a Close Attack and a Projectile, cannot be reflected or countered, and deals +8.'
  },
  fs: { name: 'ARMS Rush', dmg: 17, br: false, text: 'Lock Shield.' }
};
