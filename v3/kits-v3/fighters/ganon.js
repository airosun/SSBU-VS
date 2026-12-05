// Ganondorf
'use strict';
module.exports = {
  id: 'ganon',
  num: '23',
  name: 'Ganondorf',
  w: 118,
  grab: 'Regular',
  speed: 1,
  smash: 21,
  thr: 14,
  s1: {
    name: 'Warlock Punch',
    type: 'A',
    cost: 3,
    dmg: 28,
    sh: 3,
    text: 'Instant KO if the hit would leave them under 20 HP. Takes full damage in an Attack clash (not half). End lag only if it misses.'
  },
  s2: {
    name: 'Flame Choke',
    type: 'CG',
    cost: 2,
    dmg: 18,
    sh: 0,
    text: 'Command grab: chokes them in a dark flame.'
  },
  passive: null,
  fs: {
    name: 'Ganon, The Demon King',
    dmg: 19,
    br: false,
    text: "Stagger. Ganondorf can't be Staggered or Locked next turn."
  }
};
