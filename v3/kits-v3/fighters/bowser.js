// Bowser
'use strict';
module.exports = {
  id: 'bowser',
  num: '14',
  name: 'Bowser',
  w: 135,
  grab: 'Regular',
  speed: 1,
  smash: 18,
  thr: 12,
  s1: {
    name: 'Flying Slam',
    type: 'CG',
    cost: 3,
    dmg: 22,
    sh: 0,
    text: 'Command grab: carries them up and slams down.'
  },
  s2: {
    name: 'Bowser Bomb',
    type: 'A',
    cost: 2,
    dmg: 18,
    sh: 3,
    text: 'Armored dive. Hits for 18 and also deals 4 to a Grab-type action that would have caught him (Bowser takes no damage from a Grab that loses to it).'
  },
  passive: {
    name: 'Tough Guy',
    text: 'Armors through attacks: Bowser takes no damage on an Attack clash (the opponent still takes full). His Attacks clash with weak projectiles (under 8 damage)'
  },
  fs: { name: 'Giga Bowser Punch', dmg: 20, br: true, text: 'Breaks the shield outright.' }
};
