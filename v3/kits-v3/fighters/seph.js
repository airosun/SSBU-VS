// Sephiroth
'use strict';
module.exports = {
  id: 'seph',
  num: '78',
  name: 'Sephiroth',
  w: 79,
  grab: 'Regular',
  speed: 2,
  smash: 17,
  thr: 11,
  s1: {
    name: 'Flare / Megaflare / Gigaflare',
    type: 'P',
    cost: 2,
    dmg: [ 11, 16, 22 ],
    sh: [ 1, 1, 2 ],
    text: 'Charge levels 0-2: every basic win adds a level (Flare, Megaflare, Gigaflare). Using it resets to Flare.'
  },
  s2: {
    name: 'Scintilla',
    type: 'C',
    cost: 2,
    dmg: 20,
    sh: 0,
    text: 'Deals 20 to an Attacker. Stops Projectiles (no damage, not reflected).'
  },
  passive: {
    name: 'Winged Form',
    text: 'At low HP (30 or less) he goes One-Winged: all his hits deal +4 and he wins Attack clashes outright (quicker).'
  },
  fs: {
    name: 'Supernova',
    dmg: 16,
    br: false,
    text: 'Two random effects from: Stagger, Paralyze, Lock (random action), Weaken 5.'
  }
};
