// Action types and who beats whom. UNCHANGED from v2 (see the Affinity tab in SSBU-VS.xlsx), plus Tether Grab.
'use strict';

const TYPES = { A: 'Close Attack', P: 'Projectile', G: 'Grab', CG: 'Command Grab', TG: 'Tether Grab', S: 'Shield', C: 'Counter', R: 'Reflector', B: 'Buff' };
const BEATS = {
  A: ['G', 'CG', 'TG', 'R', 'B'], P: ['A', 'G', 'CG', 'C', 'B'], C: ['A'], S: ['A', 'P'], R: ['P'],
  G: ['C', 'R', 'B', 'S'], CG: ['C', 'R', 'B', 'S'], TG: ['P', 'C', 'R', 'B', 'S'], B: [],
};
// Hybrid Specials list two types joined by '+' (e.g. 'R+S'): they count as both for what they beat and what beats them.

module.exports = { TYPES, BEATS };
