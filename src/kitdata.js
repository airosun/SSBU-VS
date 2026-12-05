// Kit text shown by the client (kit panels, fighter grid). Built straight from the v3 kit module so edits show up everywhere.
'use strict';
const KM = require('../v3/kits-v3');
const OLD = require('../data/kits.json');
const NAME = { A: 'Attack', S: 'Shield', G: 'Grab', TG: 'Tether Grab', P: 'Projectile', CG: 'Command Grab', C: 'Counter', R: 'Reflector', B: 'Buff' };
const typeText = t => String(t).split('+').map(x => NAME[x] || x).join(' + ');
const { ENERGY, ENERGY_NOTE } = require('./fighters');
// Specials that are energy-based Projectiles say so (Mr. Game & Watch's Oil Panic absorbs only those)
const sk = (s, id, slot) => { const e = id && ENERGY[id] && ENERGY[id]['s' + slot], note = id && ENERGY_NOTE[id] && ENERGY_NOTE[id]['s' + slot];
  return { name: s.name, type: typeText(s.type), cost: s.cost, text: s.text + (note ? ' ' + note : e === true ? ' Energy-based.' : '') }; };
const fsText = f => `${f.dmg} damage${f.text ? '. ' + f.text : ''}${f.br ? '' : ' Can be blocked, costing the shield 4 levels.'}`;
const KITS = KM.FIGHTERS.map(d => {
  const old = OLD.find(x => x.id === d.id) || {};
  const der = KM.derive(d), st = x => ({ hp: x.hp, attack: x.attack, grabDmg: x.grabDmg, speed: x.speed });
  const forms = d.forms ? Object.entries(d.forms).map(([k, f]) => ({ form: f.name, passive: f.passive ? { name: f.passive.name, text: f.passive.text } : null, stats: st(der.forms[k]), skills: [sk(f.s1, d.id, 1), sk(f.s2, d.id, 2)] })) : null;
  const skills = forms ? forms[0].skills : [sk(d.s1, d.id, 1), sk(d.s2, d.id, 2)];
  return { id: d.id, num: d.num, name: d.name, series: old.series || '', passive: d.passive ? { name: d.passive.name, text: d.passive.text } : null,
    stats: forms ? forms[0].stats : st(der), skills, forms, skill: skills[0], finalSmash: d.fs.name, finalSmashText: fsText(d.fs) };
});
module.exports = { KITS, typeText };
