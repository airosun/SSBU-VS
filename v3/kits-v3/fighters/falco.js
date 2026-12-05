// Falco
'use strict';
module.exports = {
  id: 'falco',
  num: '20',
  name: 'Falco',
  w: 82,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 8,
  s1: { name: 'Blaster', type: 'P', cost: 1, dmg: 8, sh: 1, text: 'Three quick shots. Cheap. Staggers.' },
  s2: {
    name: 'Reflector',
    type: 'R',
    cost: 2,
    dmg: 2,
    sh: 0,
    text: 'Reflects Projectiles back. Against an Attack it trades: Falco takes the hit and deals 2.'
  },
  passive: null,
  fs: { name: 'Team Star Fox', dmg: 18, br: false, text: 'Stagger + Paralyze.' }
};
