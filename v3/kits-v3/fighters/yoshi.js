// Yoshi
'use strict';
module.exports = {
  id: 'yoshi',
  num: '05',
  name: 'Yoshi',
  w: 104,
  grab: 'Tether',
  speed: 4,
  smash: 14,
  thr: 11,
  s1: {
    name: 'Egg Lay',
    type: 'CG',
    cost: 2,
    dmg: 3,
    sh: 0,
    text: "The opponent becomes an Egg: they still pick normally next turn, but Yoshi's next action is guaranteed to land (if it would lose, both effects happen)."
  },
  s2: {
    name: 'Yoshi Bomb',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: 2,
    text: 'Ground pound: Armor 3 on the way down.'
  },
  passive: { name: 'Egg Shield', text: 'His Shield cannot be Shield Poked.' },
  fs: { name: 'Stampede!', dmg: 19, br: false, text: 'Armor 4 next turn.' }
};
