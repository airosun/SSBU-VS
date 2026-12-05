// SSBU VS! v3 — kit module (DRAFT for editing; nothing in the live game reads this file yet).
// Every fighter has 5 default actions: Attack, Grab, Shield, Special 1, Special 2 (+ Final Smash at 8 meter).
// EDIT FREELY: numbers, text, types, costs. Run `node tools/check-kits-v3.js` after editing to validate.
'use strict';

// ---------------------------------------------------------------------------------------------
// 1. GLOBAL RULES / SCALING
// ---------------------------------------------------------------------------------------------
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

// Action types. Interactions are UNCHANGED from v2 (see the Affinity tab in SSBU-VS.xlsx).
// A Close Attack, P Projectile (Ranged), G Grab, CG Command Grab, TG Tether Grab (a Command Grab that also beats Projectiles), S Shield, C Counter, R Reflector, B Buff.
const TYPES = { A: 'Close Attack', P: 'Projectile', G: 'Grab', CG: 'Command Grab', TG: 'Tether Grab', S: 'Shield', C: 'Counter', R: 'Reflector', B: 'Buff' };
const BEATS = {
  A: ['G', 'CG', 'TG', 'R', 'B'], P: ['A', 'G', 'CG', 'C', 'B'], C: ['A'], S: ['A', 'P'], R: ['P'],
  G: ['C', 'R', 'B', 'S'], CG: ['C', 'R', 'B', 'S'], TG: ['P', 'C', 'R', 'B', 'S'], B: [],
};
// Hybrid Specials list two types joined by '+' (e.g. 'R+S'): they count as both for what they beat and what beats them.

// Final Smash: blocked = 4 shield levels unless `br: true` (breaks the shield outright). All can be blocked.
// Shorthands used below. SP(name, type, cost, dmg, shieldDmg, text). dmg/shieldDmg can be arrays for charge levels.
const SP = (name, type, cost, dmg, sh, text) => ({ name, type, cost, dmg, sh, text });
const FS = (name, dmg, text, br = false) => ({ name, dmg, br, text });
const PS = (name, text) => ({ name, text });

const FIGHTERS = [];
// fighter({ id, num, name, w: weight, grab: 'Regular'|'Tether', smash: F-smash %, thr: throw %, s1, s2, passive?, fs, ... })
const fighter = o => FIGHTERS.push(o);

// ---------------------------------------------------------------------------------------------
// 2. FIGHTERS (spreadsheet order = alphabetical; `num` is the Smash roster number)
//    Special 1 / Special 2 are the two highlighted Specials in your sheet (left-to-right column order).
//    Damage anchors: Smash % x ~1.1 for Specials; "little" ~6, "okay" ~11, "good" ~16, "big" ~20, "massive" ~28.
//    Passives exist ONLY for the fighters your sheet lists one for; everyone else has passive: null.
// ---------------------------------------------------------------------------------------------
fighter({ id: 'banjo', num: '73', name: 'Banjo & Kazooie', w: 106, grab: 'Regular', smash: 16, thr: 9,
  s1: SP('Wonderwing', 'A', 2, 20, 2, 'Armored dash attack: 5 uses per fight. Armor 2 on the turn it is used (the hit you take is reduced by 2).'),
  s2: SP('Rear Egg', 'P', 2, 12, 1, 'Kazooie fires an egg straight back. Also lands on a Close Attack that beats it: if Banjo loses to an Attack or Grab this turn, the egg still hits for 6.'),
  passive: null,
  fs: FS('The Mighty Jinjonator', 22, 'Regain 1 Wonderwing use. Breaks the shield outright.', true) });
fighter({ id: 'bayo', num: '63', name: 'Bayonetta', w: 81, grab: 'Regular', smash: 15, thr: 9,
  s1: SP('Heel Slide / After Burner Kick', 'A', 2, '9 + 9', 1, 'Heel Slide for 9; if it wins, After Burner Kick follows for 9 more (the second kick also hits a raised Shield for 1 level).'),
  s2: SP('Witch Time', 'C', 2, 0, 0, 'Bayonetta takes 2 damage and gains Charge 9 (next win +9). If the Counter wins, Witch Time covers the next two turns: you see the opponent\'s pick before choosing yours.'),
  passive: PS('Bullet Arts', 'Her Attack and Heel Slide fire extra bullets: +2 damage on every hit that also lands (without shield cost) through a raised Shield.'),
  fs: FS('Infernal Climax', 15, 'Paralyze next turn. Gain Charge 6. Witch Time is active for the next two turns.') });
fighter({ id: 'bowser', num: '14', name: 'Bowser', w: 135, grab: 'Regular', smash: 18, thr: 12,
  s1: SP('Flying Slam', 'CG', 3, 22, 0, 'Command grab: carries them up and slams down.'),
  s2: SP('Bowser Bomb', 'A', 2, 18, 2, 'Armored dive. Hits for 18 and also deals 4 to a Grab-type action that would have caught him (Bowser takes no damage from a Grab that loses to it).'),
  passive: PS('Tough Guy', 'Armors through attacks: Bowser takes 3 less damage from every Attack-type and Projectile hit, and takes no damage on an Attack clash (the opponent still takes full).'),
  fs: FS('Giga Bowser Punch', 20, 'Breaks the shield outright.', true) });
fighter({ id: 'bjr', num: '58', name: 'Bowser Jr.', w: 108, grab: 'Regular', smash: 14, thr: 8,
  s1: SP('Clown Kart Dash', 'A', 2, 16, 1, 'Dash that passes through Projectiles: beats Projectiles (and loses to nothing a regular Close Attack doesn\'t lose to).'),
  s2: SP('Mechakoopa', 'P', 2, 2, 0, 'Sticks a Mechakoopa on the enemy: explodes for 16 after 3 turns (ignores shield). If the carrier wins an exchange it passes to the other player. One out at a time.'),
  passive: PS('Junior Clown Car', 'While in the Clown Car, Bowser Jr. takes 2 less damage from every hit. A single hit of 15+ (before reduction) wrecks the car for 3 turns.'),
  fs: FS('Shadow Mario Paint', 13, 'Weaken 4 + Lock Attack. Also latches a Mechakoopa onto the opponent.') });
fighter({ id: 'byleth', num: '75', name: 'Byleth', w: 97, grab: 'Regular', smash: 18, thr: 9,
  s1: SP('Failnaught', 'P', 2, 14, 1, 'Bow shot. 1/6 chance of a critical hit: 20 damage instead.'),
  s2: SP('Areadbhar', 'A', 2, 16, 1, 'Long spear. 1/6 chance of a critical hit (tipper): 24 instead.'),
  passive: null,
  fs: FS('Progenitor God Ruptured Heaven', 18, 'Ignores Armor.') });
fighter({ id: 'falcon', num: '11', name: 'Captain Falcon', w: 104, grab: 'Regular', smash: 17, thr: 9,
  s1: SP('Falcon Punch', 'A', 3, 28, 3, 'Instant KO if the hit would leave them under 20 HP. End lag only if it misses: you cannot select an action next turn.'),
  s2: SP('Falcon Kick', 'A', 2, 16, 2, 'Flaming kick. On a win, burns the opponent for 1 per turn for 2 turns. End lag only if it misses (you cannot act next turn).'),
  passive: null,
  fs: FS('Blue Falcon', 20, 'Breaks the shield outright.', true) });
fighter({ id: 'chrom', num: '25e', name: 'Chrom', w: 95, grab: 'Regular', smash: 16, thr: 8,
  s1: SP('Flare Blade', 'A', 3, [11, 15, 19, 24], [1, 1, 2, 'BREAK'], 'Charge levels 0-3: every basic win adds a level; using it resets to 0. At full charge it breaks the shield outright.'),
  s2: SP('Counter', 'C', 2, 16, 0, 'Deals 16 to an Attacker.'),
  passive: null,
  fs: FS('Awakening Aether', 18, 'Heal 4. Flare Blade is fully charged.') });
fighter({ id: 'cloud', num: '61', name: 'Cloud', w: 100, grab: 'Regular', smash: 18, thr: 8,
  s1: SP('Cross Slash', 'A', 2, 13, 1, 'At full Limit it becomes Limit Cross Slash: 26 damage, shield damage 2, costs 0, spends the Limit.'),
  s2: SP('Limit Charge / Finishing Touch', 'B', 1, 0, 0, 'Limit Charge (Buff, cost 1): +3 Limit. At full Limit it becomes Finishing Touch (Close Attack, cost 2): 30 damage, shield damage 3, spends the Limit.'),
  passive: PS('Limit Gauge', 'Limit fills 0-6: +1 each time Cloud picks an Attack-type action and +1 for each hit he takes (also fillable with Limit Charge). At 6 the gauge is Full (Limit Cross Slash / Finishing Touch).'),
  fs: FS('Omnislash', 18, 'Limit is refilled to full.') });
fighter({ id: 'corrin', num: '62', name: 'Corrin', w: 98, grab: 'Regular', smash: 17, thr: 9,
  s1: SP('Dragon Fang Shot', 'P', 2, 14, 1, 'A charged fang shot. On a win it Weakens the opponent 2 (next win -2).'),
  s2: SP('Counter Surge', 'C', 2, 16, 0, 'Deals 16 to an Attacker. If it lands, Corrin gains Charge 3.'),
  passive: null,
  fs: FS('Torrential Roar', 17, 'Lock Attack + Weaken 3.') });
fighter({ id: 'daisy', num: '13e', name: 'Daisy', w: 89, grab: 'Regular', smash: 15, thr: 8,
  s1: SP('Toad', 'C', 2, 13, 0, 'Deals 13 to an Attacker.'),
  s2: SP('Daisy Bomber', 'A', 2, 14, 1, 'Flying bomber dash. 1/8 chance it spikes: +6 damage.'),
  passive: null,
  fs: FS('Daisy Blossom', 11, 'Heal 9.') });
fighter({ id: 'dpit', num: '28e', name: 'Dark Pit', w: 96, grab: 'Regular', smash: 13, thr: 7,
  s1: SP('Electroshock Arm', 'R+A', 2, 16, 1, 'Reflects Projectiles back and also acts as a Close Attack.'),
  s2: SP('Guardian Orbitars', 'R+S', 2, 0, 0, 'Reflects Projectiles back and blocks Attacks like a Shield (uses Dark Pit\'s shield levels, so it can break).'),
  passive: null,
  fs: FS('Dark Pit Staff', 21, 'Ignores Armor and Weaken. Breaks the shield outright.', true) });
fighter({ id: 'dsamus', num: '04e', name: 'Dark Samus', w: 108, grab: 'Tether', smash: 15, thr: 9,
  s1: SP('Charge Shot', 'P', 2, [9, 13, 17, 22], [1, 1, 2, 2], 'Charge levels 0-3: every basic win adds a level. Firing resets the charge, win or lose.'),
  s2: SP('Bomb', 'A', 2, 10, 1, 'Morph Ball bomb. Leaves a mine: the opponent\'s next Attack-type action takes 4 extra damage to themselves.'),
  passive: null,
  fs: FS('Phazon Laser', 14, 'Burn 2 (2 turns) + Drain 2. Charge Shot is fully charged.') });
fighter({ id: 'diddy', num: '36', name: 'Diddy Kong', w: 90, grab: 'Regular', smash: 14, thr: 9,
  s1: SP('Monkey Flip', 'CG', 2, 16, 0, 'Grabs, then trips them: Staggered next turn.'),
  s2: SP('Banana Peel', 'B', 1, 0, 0, 'Drops a Peel. The opponent\'s next Attack-type or Grab-type action trips on it: they take 8 and are Staggered next turn. One Peel at a time.'),
  passive: null,
  fs: FS('Hyper Rocketbarrel', 19, 'Gain 1 meter.') });
fighter({ id: 'dk', num: '02', name: 'Donkey Kong', w: 127, grab: 'Regular', smash: 20, thr: 12,
  s1: SP('Giant Punch', 'A', 3, [12, 16, 20, 25], [1, 1, 2, 3], 'Charge levels 0-3: every win adds a level; using it resets to 0.'),
  s2: SP('Headbutt', 'A', 2, 14, 1, 'Buries them: they cannot pick Shield next turn.'),
  passive: PS('Cargo Throws', 'Stronger throws: his Grab and Grab-type Specials deal +5 damage.'),
  fs: FS('Jungle Rush', 12, 'Stagger + Paralyze. Giant Punch is fully charged.') });
fighter({ id: 'doc', num: '18', name: 'Dr. Mario', w: 98, grab: 'Regular', smash: 14, thr: 9,
  s1: SP('Super Sheet', 'R', 2, 5, 0, 'Reflects Projectiles back at full damage. Against an Attack it trades: Doc takes the hit and deals 5.'),
  s2: SP('Dr. Tornado', 'A', 2, 15, 1, 'Spinning multi-hit: 3 hits of 5 (Armor reduces each hit).'),
  passive: null,
  fs: FS('Doctor Finale', 15, 'Heal 5.') });
fighter({ id: 'duckhunt', num: '59', name: 'Duck Hunt', w: 86, grab: 'Regular', smash: 14, thr: 8,
  s1: SP('Trick Shot', 'P', 2, 12, 1, 'Kicks the can and shoots it. Always hits for 12; 1/8 chance the can detonates for 18.'),
  s2: SP('Wild Gunman', 'P', 2, '11 | 20 | 7 x 2-3', [1, 2, 1], 'Random Gunman with equal odds. Red Scarf: 11 + Burn. Lanky: 20. Black Coat: 2-3 shots of 7.'),
  passive: null,
  fs: FS('NES Zapper Posse', 21, 'Three shots of 7 (Armor reduces each shot).') });
fighter({ id: 'falco', num: '20', name: 'Falco', w: 82, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Blaster`, 'P', 1, 8, 1, `Three quick shots. Cheap.`),
  s2: SP(`Reflector`, 'R', 2, 2, 0, `Reflects Projectiles back. Against an Attack it trades: Falco takes the hit and deals 2.`),
  passive: null,
  fs: FS(`Team Star Fox`, 18, `Stagger + Paralyze.`) });
fighter({ id: 'fox', num: '07', name: 'Fox', w: 77, grab: 'Regular', smash: 13, thr: 8,
  s1: SP(`Blaster`, 'P', 1, 8, 1, `Three quick shots. Cheap.`),
  s2: SP(`Reflector`, 'R', 2, 6, 0, `Reflects Projectiles back. Against an Attack it trades: Fox takes the hit and deals 6.`),
  passive: null,
  fs: FS(`Team Star Fox`, 17, `Lock Shield. Gain Charge 3.`) });
fighter({ id: 'ganon', num: '23', name: 'Ganondorf', w: 118, grab: 'Regular', smash: 21, thr: 14,
  s1: SP(`Warlock Punch`, 'A', 3, 28, 3, `Instant KO if the hit would leave them under 20 HP. Takes full damage in an Attack clash (not half). End lag only if it misses.`),
  s2: SP(`Flame Choke`, 'CG', 2, 18, 0, `Command grab: chokes them in a dark flame.`),
  passive: null,
  fs: FS(`Ganon, The Demon King`, 19, `Stagger. Ganondorf can't be Staggered or Locked next turn.`) });
fighter({ id: 'greninja', num: '50', name: 'Greninja', w: 88, grab: 'Regular', smash: 12, thr: 8,
  s1: SP(`Water Shuriken`, 'P', 2, 12, 1, `Throws a shuriken. Every win while holding it grows it: +2 damage per charge level (max +6), reset on throw.`),
  s2: SP(`Substitute`, 'C', 2, 13, 0, `Deals 13 to an Attacker.`),
  passive: null,
  fs: FS(`Secret Ninja Attack`, 20, `Stagger.`) });
fighter({ id: 'hero', num: '72', name: 'Hero', w: 101, grab: 'Regular', smash: 16, thr: 9,
  s1: SP(`Frizz / Frizzle / Kafrizz`, 'P', 2, [10, 15, 22], [1, 1, 2], `Fire spell; the tier is the strongest you can pay for with MP: Frizz (2 MP) 10, Frizzle (4 MP) 15 + Burn, Kafrizz (8 MP) 22 + Burn. Can be reflected back at Hero.`),
  s2: SP(`Command Selection`, 'B', 2, 0, 0, `Rolled when you lock in; acts as the rolled command. Equal odds except Kamikaze (5%). Spells (projectile): Sizz 11, Sizzle 11 + Burn, Bang 13, Kaboom 13 + small Burn, Snooze (Stagger), Whack 3 (1/6 KO under 20 HP), Magic Burst (damage = MP x 2, uses all MP). Slashes (attack): Flame Slash 16 + Burn, Kacrackle Slash 16 + Freeze, Metal Slash 3 (KOs a Metal Hero), Hatchet Man 28 + end lag, Thwack 3 (1/12 KO), Kamikaze (massive, KOs Hero too). Buffs: Psyche Up (next win +10), Oomph (+3 for 3 turns), Accelerate (+1 meter for 3 turns), Kaclang (metal: no damage next turn, can't act), Heal (+14 HP). Bounce (reflector).`),
  passive: PS(`MP Gauge`, `MP 0-10, starts full. Frizz/Frizzle/Kafrizz and Magic Burst spend MP; Hero regains +2 MP each time he picks an Attack-type action and +1 every turn. Frizz-line is unusable below 2 MP.`),
  fs: FS(`Gigaslash`, 21, `No extra effect.`) });
fighter({ id: 'ics', num: '15', name: 'Ice Climbers', w: 92, grab: 'Regular', smash: 13, thr: 10,
  s1: SP(`Belay`, 'A', 2, 9, 1, `Rope climb that carries them up. Both Climbers gain Armor 2 next turn.`),
  s2: SP(`Blizzard`, 'P', 2, 13, 1, `Freeze: 2 per turn for 2 turns. If Nana is KO'd the blizzard is only half the freeze.`),
  passive: PS(`Nana / Popo`, `Both are active, so each has less HP than a solo fighter (Popo 56, Nana 36 of the 92 total). Nana's partner bonus: every win deals +3 while she is alive. After 52 total damage Nana is KO'd: the +3 bonus is gone and Blizzard/Belay lose their second Climber (Blizzard freeze 1 turn shorter).`),
  fs: FS(`Iceberg`, 12, `Frozen 3 (3 turns) from frostbite.`) });
fighter({ id: 'ike', num: '32', name: 'Ike', w: 107, grab: 'Regular', smash: 18, thr: 11,
  s1: SP(`Aether`, 'A', 2, 18, 2, `Leaps up and slashes down: beats Projectiles (jumps over them). 1/6 chance to heal Ike 4.`),
  s2: SP(`Counter`, 'C', 2, 16, 0, `Deals 16 to an Attacker.`),
  passive: null,
  fs: FS(`Great Aether`, 16, `Heal 6.`) });
fighter({ id: 'incin', num: '69', name: 'Incineroar', w: 116, grab: 'Regular', smash: 18, thr: 13,
  s1: SP(`Alolan Whip`, 'CG', 2, 16, 0, `Command grab: whips them in. Gain Charge 3.`),
  s2: SP(`Revenge`, 'C', 2, 6, 0, `Deals 6 to an Attacker. Next win is powered up (+8). A successful Grab cancels the boost.`),
  passive: null,
  fs: FS(`Max Malicious Moonsault`, 17, `23 instead if Incineroar has less HP than the opponent.`) });
fighter({ id: 'inkling', num: '64', name: 'Inkling', w: 94, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Splat Roller`, 'A', 2, 14, 1, `Rolls through. Coats the enemy with 2 Ink.`),
  s2: SP(`Splat Bomb`, 'P', 2, 16, 1, `Coats the enemy with 3 Ink.`),
  passive: PS(`Ink Tank`, `Her hits coat the enemy in Ink: +1 stack per landed hit (max 5). Each stack adds +1 damage to every hit Inkling lands and the enemy takes +1 per stack from her. Ink loses one stack per turn.`),
  fs: FS(`Killer Wail`, 20, `Covers the opponent in 3 Ink.`) });
fighter({ id: 'isabelle', num: '68', name: 'Isabelle', w: 88, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Pocket`, 'R', 2, 0, 0, `Empty: absorbs a Projectile (no damage) and stores it. Holding one: throws it back as a Projectile for that attack's damage and effects. One at a time.`),
  s2: SP(`Fishing Rod`, 'CG', 2, 16, 0, `Command grab: hooks them in.`),
  passive: PS(`Grab-activated Pocket`, `Her Grab beats Projectiles: she pockets it (stored just like Pocket) instead of losing to it.`),
  fs: FS(`Dream Town Hall`, 15, `Heal 5.`) });
fighter({ id: 'jiggly', num: '12', name: 'Jigglypuff', w: 68, grab: 'Regular', smash: 13, thr: 7,
  s1: SP(`Sing`, 'P', 2, 3, 0, `Falls asleep: the opponent is Staggered next turn.`),
  s2: SP(`Rest`, 'A', 3, 28, 3, `Instant KO if the hit would leave them under 20 HP. End lag only if it misses. Only worth it if it lands.`),
  passive: null,
  fs: FS(`Puff Up`, 20, `Lock Attack. Breaks the shield outright.`, true) });
fighter({ id: 'joker', num: '71', name: 'Joker', w: 93, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Eiha / Eigaon`, 'P', 2, [12, 20], [1, 2], `Curse spell. 1/8 chance to Curse: Weaken 3. With Arsene out it becomes Eigaon (20).`),
  s2: SP(`Rebel's Guard / Tetrakarn / Makarakarn`, 'C', 2, 0, 0, `Absorbs all damage from the hit it faces (even if it loses) and adds it to the Rebellion gauge. With Arsene out it becomes Tetrakarn (20 to an Attacker) or Makarakarn (reflects Projectiles): counts as Counter + Reflector.`),
  passive: PS(`Rebellion Gauge`, `Gauge 0-30: +1 every turn and +damage absorbed by Rebel's Guard (also fillable manually). At 30 Arsene is summoned for 3 turns: Joker's wins deal +4 and the Specials upgrade as above. The gauge empties on summon.`),
  fs: FS(`All-Out Attack`, 16, `22 while Arsene is out; Arsene stays 2 more turns.`) });
fighter({ id: 'kazuya', num: '81', name: 'Kazuya', w: 113, grab: 'Regular', smash: 17, thr: 12,
  s1: SP(`Devil Blaster`, 'P', 2, 14, 1, `Laser. Hits twice in Rage Drive (14 + 6).`),
  s2: SP(`Heaven's Door`, 'CG', 3, 20, 0, `Command grab. In Rage Drive the FIRST Heaven's Door deals double (40).`),
  passive: PS(`Rage`, `At low HP (35 or less) Kazuya enters Rage Drive: all his hits deal +2 and the first Heaven's Door is doubled. Rage Drive ends once he whiffs/misses 3 times or takes 25 more damage.`),
  fs: FS(`Final Blaster`, 15, `Kazuya enters Rage Drive (if not already in it).`) });
fighter({ id: 'ken', num: '60e', name: 'Ken', w: 103, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Tatsumaki Senpukyaku`, 'A', 2, 20, 2, `Spinning kick.`),
  s2: SP(`Focus Attack`, 'A', 2, 14, 2, `Armor 6 this turn (takes 6 less). On a win the opponent is Staggered next turn.`),
  passive: null,
  fs: FS(`Shinryuken`, 17, `Stagger + Paralyze.`) });
fighter({ id: 'dedede', num: '39', name: 'King Dedede', w: 127, grab: 'Regular', smash: 20, thr: 12,
  s1: SP(`Gordo Throw`, 'P', 2, 20, 2, `Loses to Attack: the Gordo is sent back and Dedede takes 20.`),
  s2: SP(`Jet Hammer`, 'A', 3, 26, 3, `Charged hammer swing. End lag only if it misses.`),
  passive: null,
  fs: FS(`Dede-rush`, 19, `Stagger (trapped in the Gordo cage).`) });
fighter({ id: 'krool', num: '67', name: 'King K. Rool', w: 133, grab: 'Regular', smash: 20, thr: 13,
  s1: SP(`Blunderbuss`, 'P', 2, 15, 1, `Cannonball. If the opponent also picks a Projectile, K. Rool inhales it (their shot does nothing).`),
  s2: SP(`Gut Check`, 'C+R', 2, 13, 0, `Deals 13 to an Attacker and reflects Projectiles back.`),
  passive: PS(`Belly Super Armor`, `Every Attack-type action he uses has Armor 3 (takes 3 less damage that turn).`),
  fs: FS(`Blast-o-Matic`, 23, `K. Rool takes Recoil 3. Breaks the shield outright.`, true) });
fighter({ id: 'kirby', num: '06', name: 'Kirby', w: 79, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Inhale`, 'CG', 2, 6, 0, `Copies the opponent's Special (the one they just used, else their Special 1) into this slot. Lost after 2 losses or if Kirby Taunts.`),
  s2: SP(`Stone`, 'S', 2, 10, 0, `Blocks like a Shield without using shield levels (can't be poked) and deals 10 to a Close Attacker it blocks. Loses to Grabs.`),
  passive: PS(`Copy Abilities`, `Inhale copies the enemy's Special. Taking 2 losses or choosing the new Taunt action removes the copied ability. Taunt is an extra basic action for Kirby only: it does nothing (counts as a Buff) and gains 0 meter.`),
  fs: FS(`Ultra Sword`, 16, `Heal 5.`) });
fighter({ id: 'link', num: '03', name: 'Link', w: 104, grab: 'Regular', smash: 15, thr: 10,
  s1: SP(`Bow and Arrows`, 'P', 2, [13, 16, 19, 22], 1, `+3 per consecutive Arrow landed (max 3 stacks). A missed Arrow resets the streak; turns without an Arrow do not.`),
  s2: SP(`Remote Bomb`, 'P', 2, 4, 1, `Throws a bomb that sticks. Next turn it detonates for 14 (ignores shield) wherever the fight is. One at a time.`),
  passive: null,
  fs: FS(`Ancient Bow & Arrow`, 21, `Ignores Armor, Weaken and damage reduction. Breaks the shield outright.`, true) });
fighter({ id: 'mac', num: '49', name: 'Little Mac', w: 87, grab: 'Regular', smash: 18, thr: 9,
  s1: SP(`Straight Lunge / KO Uppercut`, 'A', 2, [14, 28], [1, 3], `Straight Lunge 14. With the KO gauge full it becomes KO Uppercut: 28, unblockable (ignores Shield), instant KO under 20 HP, end lag only if it misses, and it LOSES to Grab. Spends the gauge.`),
  s2: SP(`Slip Counter`, 'C', 2, 12, 0, `Deals 12 to an Attacker and Mac slips away unharmed.`),
  passive: PS(`Power Meter`, `KO gauge 0-4: +1 for every hit he lands and every hit he takes. Full gauge enables KO Uppercut. If Mac is grabbed before using it the gauge empties.`),
  fs: FS(`Giga Mac Rush`, 20, `Gain 1 gauge. Breaks the shield outright.`, true) });
fighter({ id: 'lucario', num: '41', name: 'Lucario', w: 92, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Aura Sphere`, 'P', 2, 13, 1, `Aura boosts it like any win.`),
  s2: SP(`Double Team`, 'C', 2, 13, 0, `Deals 13 to an Attacker. Aura boosts it like any win.`),
  passive: PS(`Aura`, `The more damage he has taken the stronger he is: +1 to every win per 20 HP missing (max +5).`),
  fs: FS(`Aura Storm`, 16, `+1 for every 10 HP Lucario is missing (max +10).`) });
fighter({ id: 'lucas', num: '37', name: 'Lucas', w: 94, grab: 'Tether', smash: 15, thr: 8,
  s1: SP(`PK Freeze`, 'P', 2, 12, 1, `Freeze: 2 per turn for 2 turns.`),
  s2: SP(`PSI Magnet`, 'R', 2, 0, 0, `Absorbs Projectiles: no damage, and Lucas heals 6.`),
  passive: null,
  fs: FS(`PK Starstorm`, 12, `Burn 3 (2 turns) + Heal 3.`) });
fighter({ id: 'lucina', num: '21e', name: 'Lucina', w: 90, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Shield Breaker`, 'A', 2, 16, [1, 2, 3], `Charges like Eruption: each basic win adds a level (max 3), reset on use. Only at full charge does it break the shield outright.`),
  s2: SP(`Counter`, 'C', 2, 16, 0, `Deals 16 to an Attacker.`),
  passive: null,
  fs: FS(`Critical Hit`, 21, `KO if it leaves them under 15 HP. Fully charges Shield Breaker. Breaks the shield outright.`, true) });
fighter({ id: 'luigi', num: '09', name: 'Luigi', w: 97, grab: 'Tether', smash: 14, thr: 8,
  s1: SP(`Fireball`, 'P', 2, 8, 1, `Bouncing fireball.`),
  s2: SP(`Green Missile`, 'A', 2, 13, [1, 2], `1/8 chance to Misfire: 22 instead.`),
  passive: null,
  fs: FS(`Poltergust G-00`, 14, `Drain 2, and Luigi gains the meter he drained.`) });
fighter({ id: 'mario', num: '01', name: 'Mario', w: 98, grab: 'Regular', smash: 14, thr: 9,
  s1: SP(`Fireball`, 'P', 2, 9, 1, `Bouncing fireball.`),
  s2: SP(`Cape`, 'R', 2, 6, 0, `Reflects Projectiles back at full damage and effects. Against an Attack it trades: Mario takes the hit and deals 6, and the opponent is Weakened 3.`),
  passive: null,
  fs: FS(`Mario Finale`, 15, `Burn 3 (2 turns).`) });
fighter({ id: 'marth', num: '21', name: 'Marth', w: 90, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Shield Breaker`, 'A', 2, 16, [1, 2, 3], `Charges like Eruption: each basic win adds a level (max 3), reset on use. 1/8 chance of a tipper crit (24). Only at full charge does it break the shield outright.`),
  s2: SP(`Counter`, 'C', 2, 16, 0, `Deals 16 to an Attacker. 1/8 tipper crit (24).`),
  passive: null,
  fs: FS(`Critical Hit`, 23, `KO if it leaves them under 20 HP. Fully charges Shield Breaker. Breaks the shield outright.`, true) });
fighter({ id: 'megaman', num: '46', name: 'Mega Man', w: 102, grab: 'Regular', smash: 14, thr: 9,
  s1: SP(`Metal Blade`, 'P', 2, 13, 1, `Thrown in a chosen direction: also lands on Attackers who rush in (they take 5 on a loss).`),
  s2: SP(`Leaf Shield`, 'B', 2, 0, 0, `Surrounds Mega Man with 4 leaves. Each leaf gives Armor 1 and +1 damage; every loss pops one leaf.`),
  passive: null,
  fs: FS(`Mega Legends`, 19, `Weaken 4.`) });
fighter({ id: 'mk', num: '27', name: 'Meta Knight', w: 80, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Mach Tornado`, 'A', 2, 16, 1, `Spinning multi-hit.`),
  s2: SP(`Drill Rush`, 'A', 2, 14, 1, `Rushing drill: wins Attack clashes outright.`),
  passive: null,
  fs: FS(`Darkness Illusion`, 20, `Ignores Armor. Meta Knight gains 1 meter.`) });
fighter({ id: 'mewtwo', num: '24', name: 'Mewtwo', w: 79, grab: 'Regular', smash: 13, thr: 9,
  s1: SP(`Shadow Ball`, 'P', 2, [10, 14, 18, 22], [1, 1, 2, 2], `Charge levels 0-3: every basic win adds a level. Firing resets it.`),
  s2: SP(`Confusion`, 'R', 2, 3, 0, `Reflects Projectiles back. Against an Attack it trades: deals 3 and the attacker is Staggered next turn.`),
  passive: null,
  fs: FS(`Psystrike`, 20, `Stagger (2 turns) + Paralyze. Breaks the shield outright.`, true) });
fighter({ id: 'minmin', num: '76', name: 'Min Min', w: 104, grab: 'Tether', smash: 14, thr: 10,
  s1: SP(`Punch`, 'A', 2, '16 | 11 + 11 | 28', [1, 1, 3], `Uses the equipped Arm, then cycles: Dragon (16 + Burn), Ram-Ram (two hits of 11), Megawatt (28, recoil 8 to Min Min).`),
  s2: SP(`ARMS Change`, 'B', 1, 0, 0, `Pick which Arm is equipped on the next Punch.`),
  passive: PS(`Powered Up Dragon`, `After Min Min wins a Grab with the Dragon Arm equipped, the Dragon is Powered Up: the next Dragon Punch counts as both a Close Attack and a Projectile, cannot be reflected or countered, and deals +8.`),
  fs: FS(`ARMS Rush`, 17, `Lock Shield.`) });
fighter({ id: 'gnw', num: '26', name: 'Mr. Game & Watch', w: 75, grab: 'Regular', smash: 14, thr: 9,
  s1: SP(`Judge`, 'A', 2, '3 | 6 | 9 | 11 | 16 | 16 | 16 | 16 | 28', [1, 1, 1, 1, 1, 1, 1, 1, 3], `Rolls 1-9: 1 min damage + 4 recoil; 2-4 rising damage; 5 good + 25% Shock; 6 good + Burn; 7 good + heals 6; 8 good + Freeze; 9 massive (instant KO under 20 HP).`),
  s2: SP(`Oil Panic`, 'R', 2, 0, 0, `Absorbs Projectiles (no damage) and stores their damage as oil. With oil stored, using it releases the oil as an Attack for 1.5x the stored damage (max 24). Empty: just absorbs.`),
  passive: null,
  fs: FS(`Octopus`, 15, `Lock Grab + Drain 1.`) });
fighter({ id: 'ness', num: '10', name: 'Ness', w: 94, grab: 'Tether', smash: 13, thr: 9,
  s1: SP(`PK Fire`, 'P', 2, 10, 1, `Burn: 2 per turn for 2 turns.`),
  s2: SP(`PSI Magnet`, 'R', 2, 0, 0, `Absorbs Projectiles: no damage, and Ness heals 6.`),
  passive: null,
  fs: FS(`PK Starstorm`, 12, `Burn 2 (5 turns): the stars keep falling.`) });
fighter({ id: 'olimar', num: '40', name: 'Olimar', w: 79, grab: 'Tether', smash: 12, thr: 8,
  s1: SP(`Pikmin Pluck`, 'B', 1, 0, 0, `Plucks a random Pikmin and adds it to the line (max 3).`),
  s2: SP(`Pikmin Throw`, 'P', 2, 11, 1, `Throws the first Pikmin in the line. Red: Burn. White: Poison. Yellow: 1/8 Paralyze. Blue: +4 damage and 1 Freeze. Purple: no status, double damage (22).`),
  passive: PS(`Pikmin`, `Each Pikmin following him gives his wins +1 (max +3); a Purple Pikmin gives +4 instead. Blue Pikmin make his throws and Grab hit +4 harder. Red, Yellow and White Pikmin put their element (fire/electric/poison) on his Pikmin Throw.`),
  fs: FS(`End of Day`, 20, `Olimar gains 3 Pikmin.`) });
fighter({ id: 'pacman', num: '55', name: 'Pac-Man', w: 95, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Bonus Fruit`, 'P', 2, [8, 10, 12, 14, 16, 18, 20, 24], [1, 1, 1, 1, 1, 1, 2, 2], `Cherry through Key. The fruit advances one step each turn since it was last thrown; throwing resets it to Cherry.`),
  s2: SP(`Power Pellet`, 'B', 2, 0, 0, `Pac-Man eats a Pellet: for the next 2 turns his hits deal +5 and he can't be Staggered.`),
  passive: null,
  fs: FS(`Super PAC-MAN`, 18, `Bonus Fruit jumps straight to Key (+8).`) });
fighter({ id: 'palutena', num: '54', name: 'Palutena', w: 91, grab: 'Regular', smash: 16, thr: 8,
  s1: SP(`Autoreticle`, 'P', 2, 12, 1, `Homing shots: can't be dodged by sidestepping (always counts as landing against Attack-type moves that win).`),
  s2: SP(`Counter / Reflect Barrier`, 'C+R', 2, 13, 0, `Deals 13 to an Attacker and reflects Projectiles back.`),
  passive: null,
  fs: FS(`Black Hole Laser`, 17, `Drain 3.`) });
fighter({ id: 'peach', num: '13', name: 'Peach', w: 89, grab: 'Regular', smash: 14, thr: 9,
  s1: SP(`Toad`, 'C', 2, 13, 0, `Deals 13 to an Attacker.`),
  s2: SP(`Vegetable`, 'P', 2, '11 | 13 | 17 | 22 | 5 | 28', [1, 1, 2, 2, 'BREAK', 'BREAK'], `Random item: Turnip 50% = 11, Winky Face 20% = 13, Dot Eyes 10% = 17, Stitch Face 10% = 22, Mr. Saturn 5% = 5 + instant shield break, Bob-omb 5% = 28 + instant shield break.`),
  passive: null,
  fs: FS(`Peach Blossom`, 12, `The opponent falls asleep (Stagger + Paralyze next turn). Peach heals 5.`) });
fighter({ id: 'pichu', num: '19', name: 'Pichu', w: 62, grab: 'Regular', smash: 11, thr: 7,
  s1: SP(`Thunder Jolt`, 'P', 2, 13, 1, `1/8 chance to Paralyze. Pichu takes Recoil 2.`),
  s2: SP(`Thunder`, 'P', 3, 22, 2, `1/8 chance to Paralyze. Pichu takes Recoil 4. Pichu's Attack and Specials all have recoil (Grab excepted).`),
  passive: null,
  fs: FS(`Volt Tackle`, 22, `Paralyze. Pichu takes Recoil 3.`) });
fighter({ id: 'pikachu', num: '08', name: 'Pikachu', w: 79, grab: 'Regular', smash: 13, thr: 8,
  s1: SP(`Thunder Jolt`, 'P', 2, 12, 1, `1/8 chance to Paralyze.`),
  s2: SP(`Thunder`, 'P', 3, 22, 2, `1/8 chance to Paralyze.`),
  passive: null,
  fs: FS(`Volt Tackle`, 18, `Paralyze (2 turns).`) });
fighter({ id: 'plant', num: '70', name: 'Piranha Plant', w: 112, grab: 'Regular', smash: 17, thr: 10,
  s1: SP(`Ptooie`, 'P', 2, 14, 1, `Spits a spiked ball.`),
  s2: SP(`Poison Breath`, 'P', 2, 12, 1, `Poison: 2 per turn for 2 turns.`),
  passive: null,
  fs: FS(`Petey Piranha`, 15, `Lock Grab + Stagger.`) });
fighter({ id: 'pit', num: '28', name: 'Pit', w: 96, grab: 'Regular', smash: 13, thr: 7,
  s1: SP(`Palutena Bow`, 'P', 2, 12, 1, `Steerable arrow: 2 shots of 6.`),
  s2: SP(`Guardian Orbitars`, 'R+S', 2, 0, 0, `Reflects Projectiles back and blocks Attacks like a Shield (uses Pit's own shield levels, so it can break).`),
  passive: null,
  fs: FS(`Lightning Chariot`, 18, `Weaken 5.`) });
// Pokémon Trainer: one fighter, three Pokémon. Pokémon Change (Special 2 on every Pokémon) swaps to the one you pick. HP is one shared pool (average of Squirtle 75 / Ivysaur 96 / Charizard 116).
const PCHANGE = SP(`Pokémon Change`, 'B', 1, 0, 0, `Swap to the Pokémon of your choice; it takes over from next turn. Each Pokémon keeps its own Attack and Grab numbers.`);
fighter({ id: 'pt', num: '33', name: 'Pokémon Trainer', w: 96, grab: 'Regular',
  forms: {
    squirtle: { name: 'Squirtle', w: 75, grab: 'Regular', smash: 12, thr: 7,
      s1: SP(`Waterfall`, 'A', 2, 14, 1, `Rising water column: also beats Projectiles that are fired at it point-blank (counts as an Attack for clashes).`), s2: PCHANGE },
    ivysaur: { name: 'Ivysaur', w: 96, grab: 'Tether', smash: 14, thr: 8,
      s1: SP(`Razor Leaf`, 'P', 2, 12, 1, `Fires leaves: 3 hits of 4.`), s2: PCHANGE },
    charizard: { name: 'Charizard', w: 116, grab: 'Regular', smash: 16, thr: 10,
      s1: SP(`Flare Blitz`, 'A', 2, 24, 2, `Charizard takes Recoil 6.`), s2: PCHANGE },
  },
  passive: null,
  fs: FS(`Triple Finish`, 21, `All three Pokémon attack. The active Pokémon doesn't change.`) });
// Pyra / Mythra: one fighter, two Aegis forms. HP is one shared pool (both weigh 98).
fighter({ id: 'pyra', num: '79', name: 'Pyra / Mythra', w: 98, grab: 'Regular',
  forms: {
    pyra: { name: 'Pyra', w: 98, grab: 'Regular', smash: 15, thr: 9,
      s1: SP(`Flame Nova`, 'A', 2, 24, 2, `Burn: 2 per turn for 2 turns.`), s2: SP(`Swap to Mythra`, 'B', 1, 0, 0, `Switch to Mythra from next turn.`) },
    mythra: { name: 'Mythra', w: 98, grab: 'Regular', smash: 12, thr: 8,
      s1: SP(`Lightning Buster`, 'P', 2, 15, 1, `Rapid shots: 3 hits of 5.`), s2: SP(`Swap to Pyra`, 'B', 1, 0, 0, `Switch to Pyra from next turn.`) },
  },
  passive: null,
  fs: FS(`Burning Sword / Sacred Arrow`, 14, `Pyra: Burning Sword, 14 + Burn 3 (2 turns). Mythra: Sacred Arrow, 12 + Stagger + gain 2 meter.`) });
fighter({ id: 'rob', num: '42', name: 'R.O.B.', w: 106, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Robo Beam`, 'P', 2, [0, 11, 16, 22], [0, 1, 1, 2], `Charge stages 0-3. Starts at stage 3 and recharges 1 stage per turn (not on the turn it fires). Firing drains it to 0 and it cannot fire at stage 0. (Charge lives inside the Special; R.O.B. has no passive.)`),
  s2: SP(`Arm Rotor`, 'A', 2, 15, 1, `Spinning arms: 2 hits.`),
  passive: null,
  fs: FS(`Guided Robo Beam`, 21, `Ignores Armor. Robo Beam refills to stage 3. Breaks the shield outright.`, true) });
fighter({ id: 'richter', num: '66e', name: 'Richter', w: 107, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Axe`, 'P', 2, 14, 1, `Thrown in an arc.`),
  s2: SP(`Holy Water`, 'P', 2, 10, 1, `Burn: 2 per turn for 2 turns.`),
  passive: null,
  fs: FS(`Grand Cross`, 12, `Burn 4 (1 turn) + Heal 3.`) });
fighter({ id: 'ridley', num: '65', name: 'Ridley', w: 107, grab: 'Regular', smash: 17, thr: 12,
  s1: SP(`Space Pirate Rush`, 'CG', 2, 16, 0, `Command grab: the pirates drag them in.`),
  s2: SP(`Skewer`, 'A', 2, 18, 2, `Tail stab. 1/6 chance to pin: Stagger next turn.`),
  passive: null,
  fs: FS(`Plasma Scream`, 20, `The opponent loses 2 meter.`) });
fighter({ id: 'robin', num: '56', name: 'Robin', w: 95, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Thunder`, 'P', 2, 13, 1, `Spell tome. 1/8 chance to Paralyze.`),
  s2: SP(`Nosferatu`, 'CG', 2, 6, 0, `Drains 1 meter from the enemy and heals Robin 5.`),
  passive: null,
  fs: FS(`Pair Up`, 20, `Robin's next 2 wins deal +3. Heals 4.`) });
fighter({ id: 'rosa', num: '48', name: 'Rosalina & Luma', w: 82, grab: 'Regular', smash: 13, thr: 9,
  s1: SP(`Luma Shot`, 'P', 2, '8 + Luma HP (max 18)', [1, 2], `Cannot be used while Luma is KO'd.`),
  s2: SP(`Gravitational Pull`, 'TG', 2, 6, 0, `Pulls them off balance: Staggered next turn. Tether Grab (also beats Projectiles).`),
  passive: PS(`Luma`, `Luma has 18 HP and takes 1/3 of every hit meant for Rosalina (rounded up). When KO'd he respawns after 3 turns. No Luma Shot while he is KO'd.`),
  fs: FS(`Grand Star`, 10, `Luma is fully restored (and returns if KO'd).`) });
fighter({ id: 'roy', num: '25', name: 'Roy', w: 95, grab: 'Regular', smash: 17, thr: 9,
  s1: SP(`Double-Edge Dance`, 'A', 2, '6 + 6 + 6', 1, `Up to three hits; each hit a separate hit (Armor reduces each).`),
  s2: SP(`Counter`, 'C', 2, 16, 0, `Deals 16 to an Attacker plus a small Burn (1 per turn for 2 turns).`),
  passive: null,
  fs: FS(`Critical Hit`, 18, `Burn 4 (1 turn).`) });
fighter({ id: 'ryu', num: '60', name: 'Ryu', w: 103, grab: 'Regular', smash: 16, thr: 9,
  s1: SP(`Hadoken`, 'P', 2, 13, 1, `Fireball. Charged by a prior win: +3 (max +3).`),
  s2: SP(`Shoryuken`, 'A', 2, 17, 1, `Wins Attack clashes outright.`),
  passive: null,
  fs: FS(`Shin Shoryuken`, 21, `Breaks the shield outright.`, true) });
fighter({ id: 'samus', num: '04', name: 'Samus', w: 108, grab: 'Tether', smash: 15, thr: 10,
  s1: SP(`Charge Shot`, 'P', 2, [9, 13, 17, 22], [1, 1, 2, 2], `Charge levels 0-3: every basic win adds a level. Firing resets the charge, win or lose.`),
  s2: SP(`Missile`, 'P', 2, 12, 1, `Homing missile. 1/8 chance it is a Super Missile: 20 and shield damage 2.`),
  passive: null,
  fs: FS(`Zero Laser`, 11, `Burn 3 (3 turns). Charge Shot is fully charged.`) });
fighter({ id: 'seph', num: '78', name: 'Sephiroth', w: 79, grab: 'Regular', smash: 17, thr: 11,
  s1: SP(`Flare / Megaflare / Gigaflare`, 'P', 2, [11, 16, 22], [1, 1, 2], `Charge levels 0-2: every basic win adds a level (Flare, Megaflare, Gigaflare). Using it resets to Flare.`),
  s2: SP(`Scintilla`, 'C', 2, 20, 0, `Deals 20 to an Attacker. Stops Projectiles (no damage, not reflected).`),
  passive: PS(`Winged Form`, `At low HP (30 or less) he goes One-Winged: all his hits deal +4 and he wins Attack clashes outright (quicker).`),
  fs: FS(`Supernova`, 16, `Two random effects from: Stagger, Paralyze, Lock (random action), Weaken 5.`) });
fighter({ id: 'sheik', num: '16', name: 'Sheik', w: 78, grab: 'Regular', smash: 11, thr: 7,
  s1: SP(`Needle Storm`, 'P', 2, 12, 1, `Three needles of 4 (Armor reduces each).`),
  s2: SP(`Bouncing Fish`, 'A', 2, 16, 1, `Diving kick.`),
  passive: null,
  fs: FS(`Sheikah Dance`, 16, `Weaken 6.`) });
fighter({ id: 'shulk', num: '57', name: 'Shulk', w: 97, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Monado Arts`, 'B', 2, 0, 0, `Pick an Art for 3 turns: Speed (+1 meter per turn, wins -2), Shield (take 3 less, wins -2), Buster (wins +4, take +3). You may switch early, but an Art you've used can't be re-picked until its 3 turns pass and it refreshes.`),
  s2: SP(`Vision`, 'C', 2, 16, 0, `Deals 16 to an Attacker. Shulk sees it coming: he takes no damage from that Attack.`),
  passive: null,
  fs: FS(`Chain Attack`, 16, `Charge 4 (next win +4).`) });
fighter({ id: 'simon', num: '66', name: 'Simon', w: 107, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Cross`, 'P', 2, '11 + 11', 1, `Boomerang: hits going out, and again a turn after the next.`),
  s2: SP(`Holy Water`, 'P', 2, 10, 1, `Burn: 2 per turn for 2 turns.`),
  passive: null,
  fs: FS(`Grand Cross`, 13, `Burn 2 (3 turns) + Stagger.`) });
fighter({ id: 'snake', num: '31', name: 'Snake', w: 106, grab: 'Regular', smash: 17, thr: 10,
  s1: SP(`Remote Missile`, 'P', 2, 12, 1, `Guided missile. 1/8 chance it's a Nikita boost: 18.`),
  s2: SP(`C4`, 'P', 2, 2, 0, `Sticks a C4 on the enemy: explodes for 24 after 3 turns (ignores shield), or at once if Snake lands another C4. If the carrier wins an exchange it passes back.`),
  passive: null,
  fs: FS(`Covering Fire`, 10, `Burn 5 (2 turns): missiles keep landing. Sticks a C4 on the opponent.`) });
fighter({ id: 'sonic', num: '38', name: 'Sonic', w: 86, grab: 'Regular', smash: 15, thr: 8,
  s1: SP(`Homing Attack`, 'A', 2, 13, 1, `If it hits a raised Shield, Sonic bounces off and gains Armor 3 next turn.`),
  s2: SP(`Spin Dash`, 'A', 2, 16, 1, `Always wins Attack clashes. Beats Projectiles.`),
  passive: null,
  fs: FS(`Super Sonic`, 13, `Armor 4 for 2 turns.`) });
fighter({ id: 'sora', num: '82', name: 'Sora', w: 85, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Magic`, 'P', 2, 13, 1, `Cycles after a win: Firaga (Burn) -> Thundaga (Shock) -> Blizzaga (Freeze).`),
  s2: SP(`Counterattack`, 'C', 2, 16, 0, `Deals 16 to an Attacker and Sora dodges the hit.`),
  passive: null,
  fs: FS(`Sealing the Keyhole`, 17, `Drain 2.`) });
fighter({ id: 'steve', num: '77', name: 'Steve', w: 92, grab: 'Tether', smash: 17, thr: 9,
  s1: SP(`Mine / Craft / Block`, 'B', 1, 0, 0, `Mine: upgrades your tool tier by one and refills its durability. Already Diamond? He places a Block instead (blocks Attacks and Projectiles for one turn at no shield cost, one use).`),
  s2: SP(`Minecart`, 'A', 2, 18, 2, `Rides in: beats Projectiles.`),
  passive: PS(`Crafting`, `Tools: Fists (-3 damage), Wood (+0, 4 wins), Stone (+2, 4), Iron (+4, 3), Diamond (+6, 3). Each win spends 1 durability; at 0 Steve is back on Fists until he Mines again.`),
  fs: FS(`House of Boom`, 17, `Tools upgrade one tier.`) });
fighter({ id: 'terry', num: '74', name: 'Terry', w: 108, grab: 'Regular', smash: 17, thr: 10,
  s1: SP(`Power Wave / Power Geyser`, 'P', 2, [12, 24], [1, 2], `Power Wave 12. In GO! you may instead pick Power Geyser (cost 4): 24.`),
  s2: SP(`Power Dunk / Buster Wolf`, 'A', 3, [20, 30], [2, 3], `Power Dunk 20. In GO! you may instead pick Buster Wolf (cost 5): 30.`),
  passive: PS(`Go!`, `At low HP (35 or less) Terry enters GO!: he can additionally use Power Geyser and Buster Wolf (they do not replace his other Specials and cost more).`),
  fs: FS(`Triple Wolf`, 18, `24 while Terry is in GO!. Breaks the shield outright.`, true) });
fighter({ id: 'tlink', num: '43', name: 'Toon Link', w: 91, grab: 'Tether', smash: 14, thr: 8,
  s1: SP(`Hero's Bow`, 'P', 2, 13, 1, `Fast arrow.`),
  s2: SP(`Bomb`, 'P', 2, 10, 1, `Thrown bomb: 1/8 chance to detonate a second time for 6.`),
  passive: null,
  fs: FS(`Triforce Slash`, 18, `Lock Shield.`) });
fighter({ id: 'villager', num: '45', name: 'Villager', w: 92, grab: 'Regular', smash: 14, thr: 9,
  s1: SP(`Pocket`, 'R', 2, 0, 0, `Empty: absorbs a Projectile (no damage) and stores it. Holding one: throws it back as a Projectile for that attack's damage and effects. One at a time.`),
  s2: SP(`Timber`, 'B', 1, '0 | 8 | 22', 0, `Three steps over three uses: plant a sapling (Buff), chop it (Attack 8), then Timber! the tree falls (Attack 22, shield damage 2). Progress is lost if Villager takes 15+ in one hit.`),
  passive: PS(`Grab-activated Pocket`, `His Grab beats Projectiles: he pockets it (stored just like Pocket) instead of losing to it.`),
  fs: FS(`Dream Home`, 18, `Armor 6 next turn.`) });
fighter({ id: 'wario', num: '30', name: 'Wario', w: 107, grab: 'Regular', smash: 16, thr: 10,
  s1: SP(`Chomp`, 'CG', 2, 13, 0, `Command grab. Heals Wario 5.`),
  s2: SP(`Wario Waft`, 'A', 2, [4, 10, 16, 24], [0, 1, 1, 2], `The Waft gauge (0-3) fills by 1 every turn. Using it spends the gauge: damage depends on the level.`),
  passive: null,
  fs: FS(`Wario-Man`, 20, `Wario becomes Wario-Man for 2 turns: his wins deal +3.`) });
fighter({ id: 'wft', num: '47', name: 'Wii Fit Trainer', w: 96, grab: 'Regular', smash: 14, thr: 8,
  s1: SP(`Sun Salutation`, 'P', 2, 12, 1, `Beam of light. Each basic win adds +2 (max +6); firing resets it.`),
  s2: SP(`Deep Breathing`, 'B', 2, 0, 0, `Heals 5. For the next 2 turns your wins deal +3.`),
  passive: null,
  fs: FS(`Wii Fit`, 15, `Heal 4 and gain Charge 4.`) });
fighter({ id: 'wolf', num: '44', name: 'Wolf', w: 92, grab: 'Regular', smash: 15, thr: 9,
  s1: SP(`Blaster`, 'P', 1, 8, 1, `Three quick shots. Cheap.`),
  s2: SP(`Reflector`, 'R', 2, 4, 0, `Reflects Projectiles back. Against an Attack it trades: Wolf takes the hit and deals 4.`),
  passive: null,
  fs: FS(`Team Star Wolf`, 14, `Weaken 4 + Stagger.`) });
fighter({ id: 'yoshi', num: '05', name: 'Yoshi', w: 104, grab: 'Tether', smash: 14, thr: 11,
  s1: SP(`Egg Lay`, 'CG', 2, 3, 0, `The opponent becomes an Egg: they still pick normally next turn, but Yoshi's next action is guaranteed to land (if it would lose, both effects happen).`),
  s2: SP(`Yoshi Bomb`, 'A', 2, 16, 2, `Ground pound: Armor 3 on the way down.`),
  passive: PS(`Egg Shield`, `His Shield cannot be Shield Poked.`),
  fs: FS(`Stampede!`, 19, `Armor 4 next turn.`) });
fighter({ id: 'ylink', num: '22', name: 'Young Link', w: 88, grab: 'Tether', smash: 14, thr: 8,
  s1: SP(`Fire Arrow`, 'P', 2, 13, 1, `Burn: 1 per turn for 2 turns.`),
  s2: SP(`Boomerang`, 'P', 2, '11 + 11', 1, `Hits going out this turn, and again coming back a turn after the next.`),
  passive: null,
  fs: FS(`Triforce Slash`, 20, `Stagger.`) });
fighter({ id: 'zelda', num: '17', name: 'Zelda', w: 85, grab: 'Regular', smash: 13, thr: 8,
  s1: SP(`Nayru's Love`, 'R', 2, 11, 0, `Reflects Projectiles. Against an Attack it trades: Zelda takes the hit and deals 11.`),
  s2: SP(`Phantom Slash`, 'A', 2, 17, 2, `A phantom knight charges in.`),
  passive: null,
  fs: FS(`Triforce of Wisdom`, 15, `23 if the opponent is below 40 HP.`) });
fighter({ id: 'zss', num: '29', name: 'Zero Suit Samus', w: 80, grab: 'Tether', smash: 12, thr: 7,
  s1: SP(`Paralyzer`, 'P', 2, 6, 0, `Paralyze: no meter next turn.`),
  s2: SP(`Plasma Whip`, 'CG', 3, 20, 0, `Command grab: whips them in.`),
  passive: null,
  fs: FS(`Zero Laser`, 15, `Paralyze + Lock Shield.`) });

// ---------------------------------------------------------------------------------------------
// 3. DERIVED STATS (computed from the numbers above; override per fighter with `hp`, `atk`, `grabDmg`)
// ---------------------------------------------------------------------------------------------
function derive(f) {
  const base = f.forms ? Object.values(f.forms)[0] : f;
  const hp = f.hp ?? CONFIG.hpFromWeight(f.w);
  const mk = x => ({ grab: x.grab, attack: x.atk ?? Math.round(x.smash * CONFIG.ATTACK_SCALE), grabDmg: x.grabDmg ?? Math.round(x.thr * CONFIG.GRAB_SCALE) });
  const out = { hp };
  if (f.forms) { out.forms = {}; for (const k in f.forms) out.forms[k] = mk(f.forms[k]); } else Object.assign(out, mk(f));
  return out;
}
const BY_ID = Object.fromEntries(FIGHTERS.map(f => [f.id, f]));
module.exports = { CONFIG, TYPES, BEATS, FIGHTERS, BY_ID, derive };
