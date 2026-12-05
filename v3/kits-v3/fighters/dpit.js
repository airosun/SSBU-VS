// Dark Pit
'use strict';
module.exports = {
  id: 'dpit',
  num: '28e',
  name: 'Dark Pit',
  w: 96,
  grab: 'Regular',
  speed: 4,
  smash: 13,
  thr: 7,
  s1: {
    name: 'Electroshock Arm',
    type: 'R+A',
    cost: 2,
    dmg: 16,
    sh: 1,
    text: 'Reflects Projectiles back and also acts as a Close Attack.'
  },
  s2: {
    name: 'Guardian Orbitars',
    type: 'R+S',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Reflects Projectiles back and blocks Attacks like a Shield (uses Dark Pit's shield levels, so it can break)."
  },
  passive: null,
  fs: {
    name: 'Dark Pit Staff',
    dmg: 21,
    br: true,
    text: 'Ignores Armor and Weaken. Breaks the shield outright.'
  }
};
