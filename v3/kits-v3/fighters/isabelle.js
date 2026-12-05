// Isabelle
'use strict';
module.exports = {
  id: 'isabelle',
  num: '68',
  name: 'Isabelle',
  w: 88,
  grab: 'Regular',
  speed: 4,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Pocket',
    type: 'R',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Empty: absorbs a Projectile (no damage) and stores it. Holding one: throws it back as a Projectile for that attack's damage and effects. One at a time."
  },
  s2: { name: 'Fishing Rod', type: 'CG', cost: 2, dmg: 16, sh: 0, text: 'Command grab: hooks them in.' },
  passive: {
    name: 'Grab-activated Pocket',
    text: 'Her Grab beats Projectiles: she pockets it (stored just like Pocket) instead of losing to it.'
  },
  fs: { name: 'Dream Town Hall', dmg: 15, br: false, text: 'Heal 5.' }
};
