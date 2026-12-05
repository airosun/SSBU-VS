// Palutena
'use strict';
module.exports = {
  id: 'palutena',
  num: '54',
  name: 'Palutena',
  w: 91,
  grab: 'Regular',
  speed: 3,
  smash: 16,
  thr: 8,
  s1: {
    name: 'Autoreticle',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: "Homing shots: can't be dodged by sidestepping (always counts as landing against Attack-type moves that win)."
  },
  s2: {
    name: 'Counter / Reflect Barrier',
    type: 'C+R',
    cost: 2,
    dmg: 13,
    sh: 0,
    text: 'Deals 13 to an Attacker and reflects Projectiles back.'
  },
  passive: null,
  fs: { name: 'Black Hole Laser', dmg: 17, br: false, text: 'Drain 3.' }
};
