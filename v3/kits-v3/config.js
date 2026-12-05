// Global rules and scaling for SSBU VS! v3. Edit numbers here; every fighter file reads them through index.js.
'use strict';

const CONFIG = {
  // Stats come from Smash Ultimate. HP = Ultimate weight (Pichu 62 … Bowser 135). Change hpFromWeight to compress the spread, e.g. w => Math.round(50 + w / 2).
  hpFromWeight: w => w,
  // Basic Attack damage = round(F-smash % x ATTACK_SCALE); basic Grab damage = round(best throw % x GRAB_SCALE). `atk` / `grabDmg` on a fighter override the formula.
  ATTACK_SCALE: 0.7,
  GRAB_SCALE: 1.1,
  METER_MAX: 8, FINAL_SMASH_COST: 8, METER_PER_HIT: 1,      // same as v2 (Specials spend Smash Meter; no meter gained on a turn you use a Special unless a kit says so)
  SPECIAL_COST: { S1: 2, S2: 2 },                            // defaults; each Special lists its own cost
  SHIELD: {
    levels: 5, recharge: 1,                                  // +1 level per turn Shield isn't used; breaks at 0, then refills fully
    whiffCost: [1, 2, 3],                                    // Shield that whiffs (vs Shield/Counter/Reflector/Buff): consecutive whiffs cost 1, 2, then break
    blockedHitCost: 'the hit\'s own shield damage',          // Grabs cost nothing when you lose to them
    fsShieldDamage: 4,                                       // Final Smash blocked = 4 levels (or 'BREAK' where a kit says so)
  },
  PARRY: { chance: 1 / 8, effect: 'A successful block has a 1/8 chance to be a Perfect Parry: shield fully refills and you get a free attack next turn.' },
  // NEW in v3 -------------------------------------------------------------------------------
  // Speed rating 1-5 per fighter (from Smash run speed). Faster fighters take less in Attack clashes and gain bonus meter.
  SPEED: {
    clashReducePerPoint: 1,        // in an Attack clash, the hit you take is reduced by this much per Speed point you have over the attacker...
    clashReduceCap: 3,             // ...up to this many points of difference
    meterEvery: { 5: 3, 4: 4 },    // Speed 5 gains +1 meter every 3rd turn, Speed 4 every 4th (others get none)
  },
  SHIELD_POKE: {
    maxShieldLevel: 2,          // only possible when the defender has 2 or fewer shield levels left
    chance: 1 / 8,              // chance per blocked hit
    appliesTo: ['A', 'P'],      // Close Attacks and Projectiles (basic Attack, Specials of those types). Grabs already beat Shield; Final Smashes are not pokes.
    damageMult: 1.0,            // the poke deals the move's full damage...
    shieldDamage: 'normal',     // ...and the shield still takes the move's normal shield damage ('none' to spare it)
    notPokeable: ['yoshi'],     // Yoshi's Egg Shield (passive)
    parryFirst: true,           // a 1/8 Perfect Parry roll is made first; if it parries, no poke
    text: 'At 2 shield or lower, each Attack/Projectile that hits a raised Shield has a 1/8 chance to Shield Poke: it ignores the block and deals its full damage (the shield still takes its normal damage).',
  },
};

// What happens to HP when a multi-form fighter swaps (Pokémon Trainer, Pyra / Mythra).
// Each form has its own max HP (from its own weight); the swap keeps the HP PERCENTAGE: newHp = round(oldHp / oldMax * newMax), min 1 while alive.
CONFIG.FORM_SWAP = { hp: 'percent', rounding: 'round', minWhileAlive: 1, koRule: 'active form at 0 HP = the whole fighter is defeated', text: 'Each form has its own HP. When you swap, the new form comes in with the same HP percentage the old form had. If the active form reaches 0 HP the whole fighter is defeated.' };

module.exports = CONFIG;
