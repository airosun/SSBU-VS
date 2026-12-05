// Applies an export from the /kits editor page back onto the v3/kits-v3 module files.
// Usage: node tools/import-kits-v3.js kits-v3-edits.json
'use strict';
const fs = require('fs'), path = require('path'), util = require('util');
const dir = path.join(__dirname, '../v3/kits-v3');
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let changed = 0;
for (const f of data.fighters) {
  const file = path.join(dir, 'fighters', f.id + '.js');
  const head = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n')[0] : `// ${f.name}`;
  const body = util.inspect(f, { depth: null, breakLength: 110, compact: 3, maxArrayLength: null, maxStringLength: null });
  const text = `${head}\n'use strict';\nmodule.exports = ${body};\n`;
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { fs.writeFileSync(file, text); changed++; }
}
// global numbers
const cp = path.join(dir, 'config.js'); let c = fs.readFileSync(cp, 'utf8'); const k = data.config || {};
const set = (re, val) => { c = c.replace(re, (_, a) => a + val); };
if (k.ATTACK_SCALE != null) set(/(ATTACK_SCALE: )[\d.]+/, k.ATTACK_SCALE);
if (k.GRAB_SCALE != null) set(/(GRAB_SCALE: )[\d.]+/, k.GRAB_SCALE);
if (k.POKE_MAX_SHIELD != null) set(/(maxShieldLevel: )\d+/, k.POKE_MAX_SHIELD);
if (k.POKE_CHANCE_DENOM != null) set(/(SHIELD_POKE: \{[\s\S]*?chance: )1 \/ \d+/, '1 / ' + k.POKE_CHANCE_DENOM);
if (k.CLASH_SPEED_PER != null) set(/(clashReducePerPoint: )[\d.]+/, k.CLASH_SPEED_PER);
if (k.CLASH_SPEED_CAP != null) set(/(clashReduceCap: )[\d.]+/, k.CLASH_SPEED_CAP);
fs.writeFileSync(cp, c);
console.log(`updated ${changed} fighter file(s) + config. Run: node tools/check-kits-v3.js && node tools/build-kits-page.js`);
