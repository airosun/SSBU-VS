// Wolf
'use strict';
module.exports = {
  id: 'wolf',
  num: '44',
  name: 'Wolf',
  w: 92,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: { name: 'Blaster', type: 'P', cost: 1, dmg: 8, sh: 1, text: 'Three quick shots. Cheap. Staggers.' },
  s2: {
    name: 'Reflector',
    type: 'R',
    cost: 2,
    dmg: 4,
    sh: 0,
    text: 'Reflects Projectiles back. Against an Attack it trades: Wolf takes the hit and deals 4.'
  },
  passive: null,
  fs: { name: 'Team Star Wolf', dmg: 14, br: false, text: 'Weaken 4 + Stagger.' }
};
