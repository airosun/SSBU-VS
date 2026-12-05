// Little Mac
'use strict';
module.exports = {
  id: 'mac',
  num: '49',
  name: 'Little Mac',
  w: 87,
  grab: 'Regular',
  speed: 4,
  smash: 18,
  thr: 9,
  s1: {
    name: 'Straight Lunge / KO Uppercut',
    type: 'A',
    cost: 2,
    dmg: [ 14, 28 ],
    sh: [ 1, 3 ],
    text: 'Straight Lunge 14. With the KO gauge full it becomes KO Uppercut: 28, unblockable (ignores Shield), instant KO under 20 HP, end lag only if it misses, and it LOSES to Grab. Spends the gauge.'
  },
  s2: {
    name: 'Slip Counter',
    type: 'C',
    cost: 2,
    dmg: 12,
    sh: 0,
    text: 'Deals 12 to an Attacker and Mac slips away unharmed.'
  },
  passive: {
    name: 'Power Meter',
    text: 'KO gauge 0-4: +1 for every hit he lands and every hit he takes. Full gauge enables KO Uppercut. If Mac is grabbed before using it the gauge empties.'
  },
  fs: { name: 'Giga Mac Rush', dmg: 20, br: true, text: 'Gain 1 gauge. Breaks the shield outright.' }
};
