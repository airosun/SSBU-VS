// Link
'use strict';
module.exports = {
  id: 'link',
  num: '03',
  name: 'Link',
  w: 104,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 10,
  s1: {
    name: 'Bow and Arrows',
    type: 'P',
    cost: 2,
    dmg: [ 13, 16, 19, 22 ],
    sh: 1,
    text: '+3 per consecutive Arrow landed (max 3 stacks). A missed Arrow resets the streak; turns without an Arrow do not.'
  },
  s2: {
    name: 'Remote Bomb',
    type: 'P',
    cost: 2,
    dmg: 4,
    sh: 1,
    text: 'Throws a bomb that sticks. Next turn it detonates for 14 (ignores shield) wherever the fight is. One at a time.'
  },
  passive: null,
  fs: {
    name: 'Ancient Bow & Arrow',
    dmg: 21,
    br: true,
    text: 'Ignores Armor, Weaken and damage reduction. Breaks the shield outright.'
  }
};
