// One-off: writes a Speed rating (1-5) into every fighter file. Approximate Smash Ultimate run-speed tiers; edit freely in the /kits editor.
const fs = require('fs'), path = require('path');
const T = {
  5: 'sonic sheik falcon pikachu pichu fox greninja',
  4: 'yoshi diddy joker zss ylink falco ness lucas pit dpit ken mk mac isabelle peach daisy mario wario',
  3: 'luigi link samus dsamus marth lucina roy chrom robin palutena ryu cloud corrin bayo byleth megaman pacman villager wft sora kazuya terry mewtwo simon richter tlink wolf sora hero inkling lucario banjo minmin sheik ridley snake plant',
  2: 'ike shulk gnw seph ics kirby steve olimar rob doc duckhunt zelda rosa mk',
  1: 'bowser dk ganon dedede krool bjr jiggly incin',
};
const FORM = { squirtle: 4, ivysaur: 2, charizard: 2, pyra: 3, mythra: 4 };
const sp = {}; for (const k of [1, 2, 3, 4, 5]) for (const id of T[k].split(' ')) sp[id] = +k;   // later tiers win for duplicates: 5>4>3>2>1 order below
for (const k of [1, 2, 3, 4, 5]) for (const id of T[k].split(' ')) if (sp[id] !== k && !(id in {}) ) {}
const dir = path.join(__dirname, '../v3/kits-v3/fighters');
for (const f of fs.readdirSync(dir)) {
  const id = f.replace('.js', ''); let s = fs.readFileSync(path.join(dir, f), 'utf8');
  if (/\bspeed:/.test(s)) continue;
  if (/forms:/.test(s)) s = s.replace(/^(\s+)(\w+): \{\n(\s+)name: '([^']+)',/gm, (m, i, key, j, nm) => FORM[key] ? `${m}\n${j}speed: ${FORM[key]},` : m);
  else s = s.replace(/^(  grab: '[^']+',)$/m, `$1\n  speed: ${sp[id] || 3},`);
  fs.writeFileSync(path.join(dir, f), s);
}
