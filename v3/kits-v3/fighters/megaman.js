// Mega Man
'use strict';
module.exports = {
  id: 'megaman',
  num: '46',
  name: 'Mega Man',
  w: 102,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 9,
  s1: {
    name: 'Metal Blade',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'Thrown in a chosen direction: also lands on Attackers who rush in (they take 5 on a loss).'
  },
  s2: {
    name: 'Leaf Shield',
    type: 'B',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Surrounds Mega Man with 4 leaves. Each leaf gives Armor 1 and +1 damage; every loss pops one leaf.'
  },
  passive: null,
  fs: { name: 'Mega Legends', dmg: 19, br: false, text: 'Weaken 4.' }
};
