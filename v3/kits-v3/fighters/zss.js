// Zero Suit Samus
'use strict';
module.exports = {
  id: 'zss',
  num: '29',
  name: 'Zero Suit Samus',
  w: 80,
  grab: 'Tether',
  speed: 4,
  smash: 12,
  thr: 7,
  s1: { name: 'Paralyzer', type: 'P', cost: 2, dmg: 6, sh: 0, text: 'Paralyze: no meter next turn.' },
  s2: { name: 'Plasma Whip', type: 'CG', cost: 3, dmg: 20, sh: 0, text: 'Command grab: whips them in.' },
  passive: null,
  fs: { name: 'Zero Laser', dmg: 15, br: false, text: 'Paralyze + Lock Shield.' }
};
