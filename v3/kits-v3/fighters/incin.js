// Incineroar
'use strict';
module.exports = {
  id: 'incin',
  num: '69',
  name: 'Incineroar',
  w: 116,
  grab: 'Regular',
  speed: 1,
  smash: 18,
  thr: 13,
  s1: {
    name: 'Alolan Whip',
    type: 'CG',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Command grab: whips them in. Gain Charge 3.'
  },
  s2: {
    name: 'Revenge',
    type: 'C',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: 'Deals 6 to an Attacker. Next win is powered up (+8). A successful Grab cancels the boost.'
  },
  passive: null,
  fs: {
    name: 'Max Malicious Moonsault',
    dmg: 17,
    br: false,
    text: '23 instead if Incineroar has less HP than the opponent.'
  }
};
