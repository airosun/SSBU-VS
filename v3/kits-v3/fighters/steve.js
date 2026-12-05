// Steve
'use strict';
module.exports = {
  id: 'steve',
  num: '77',
  name: 'Steve',
  w: 92,
  grab: 'Tether',
  speed: 2,
  smash: 17,
  thr: 9,
  s1: {
    name: 'Mine / Craft / Block',
    type: 'B',
    cost: 1,
    dmg: 0,
    sh: 0,
    text: 'Mine: upgrades your tool tier by one and refills its durability. Already Diamond? He places a Block instead (blocks Attacks and Projectiles for one turn at no shield cost, one use).'
  },
  s2: { name: 'Minecart', type: 'A', cost: 2, dmg: 18, sh: 2, text: 'Rides in: beats Projectiles.' },
  passive: {
    name: 'Crafting',
    text: 'Tools: Fists (-3 damage), Wood (+0, 4 wins), Stone (+2, 4), Iron (+4, 3), Diamond (+6, 3). Each win spends 1 durability; at 0 Steve is back on Fists until he Mines again.'
  },
  fs: { name: 'House of Boom', dmg: 17, br: false, text: 'Tools upgrade one tier.' }
};
