// Diddy Kong
'use strict';
module.exports = {
  id: 'diddy',
  num: '36',
  name: 'Diddy Kong',
  w: 90,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 9,
  s1: {
    name: 'Monkey Flip',
    type: 'CG',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Grabs, then trips them: Staggered next turn.'
  },
  s2: {
    name: 'Banana Peel',
    type: 'B',
    cost: 1,
    dmg: 0,
    sh: 0,
    text: "Drops a Peel. The opponent's next Attack-type or Grab-type action trips on it: they take 8 and are Staggered next turn. One Peel at a time."
  },
  passive: null,
  fs: { name: 'Hyper Rocketbarrel', dmg: 19, br: false, text: 'Gain 1 meter.' }
};
