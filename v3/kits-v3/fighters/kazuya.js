// Kazuya
'use strict';
module.exports = {
  id: 'kazuya',
  num: '81',
  name: 'Kazuya',
  w: 113,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 12,
  s1: {
    name: 'Devil Blaster',
    type: 'P',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'Laser. Hits twice in Rage Drive (14 + 6).'
  },
  s2: {
    name: "Heaven's Door",
    type: 'CG',
    cost: 3,
    dmg: 20,
    sh: 0,
    text: "Command grab. In Rage Drive the FIRST Heaven's Door deals more damage (30)."
  },
  passive: {
    name: 'Rage',
    text: "At low HP (45 or less) Kazuya enters Rage Drive: all his hits deal +2 and the first Heaven's Door is doubled. Rage Drive ends once he whiffs/misses 3 times or takes 25 more damage."
  },
  fs: {
    name: 'Final Blaster',
    dmg: 15,
    br: false,
    text: 'Kazuya enters Rage Drive (if not already in it).'
  }
};
