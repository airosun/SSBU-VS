// Pit
'use strict';
module.exports = {
  id: 'pit',
  num: '28',
  name: 'Pit',
  w: 96,
  grab: 'Regular',
  speed: 4,
  smash: 13,
  thr: 7,
  s1: {
    name: 'Palutena Bow',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Steerable arrow: 2 shots of 6.'
  },
  s2: {
    name: 'Guardian Orbitars',
    type: 'R+S',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Reflects Projectiles back and blocks Attacks like a Shield (uses Pit's own shield levels, so it can break)."
  },
  passive: null,
  fs: { name: 'Lightning Chariot', dmg: 18, br: false, text: 'Weaken 5.' }
};
