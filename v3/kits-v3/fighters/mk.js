// Meta Knight
'use strict';
module.exports = {
  id: 'mk',
  num: '27',
  name: 'Meta Knight',
  w: 80,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 8,
  s1: { name: 'Mach Tornado', type: 'A', cost: 2, dmg: 16, sh: 1, text: 'Spinning multi-hit.' },
  s2: {
    name: 'Drill Rush',
    type: 'A',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'Rushing drill: wins Attack clashes outright.'
  },
  passive: null,
  fs: {
    name: 'Darkness Illusion',
    dmg: 20,
    br: false,
    text: 'Ignores Armor. Meta Knight gains 1 meter.'
  }
};
