// Forces Parry and checks that the parry reveal is delivered and the following stun turn waits for it.
process.env.PORT = process.env.PORT || '3922';
const E = require('../src/engine'); E.RULES.PARRY = 1;
require('../server.js');
const { io } = require('socket.io-client');
const s = io('http://localhost:' + process.env.PORT, { auth: { pid: 'parry-test' } });
const seen = {}; let t0 = Date.now(), parryAt = 0, nextAt = 0, parryTurn = 0;
s.on('connect', () => s.emit('cpu', { name: 'T' }));
s.on('lobby', () => s.emit('pick', { id: 'mario' }));
s.on('state', st => {
  const rv = st.reveal;
  if (rv && !seen[rv.turn]) {
    seen[rv.turn] = Date.now();
    if ((rv.fx || []).some(f => f.kind === 'parry') && !parryAt) { parryAt = Date.now(); parryTurn = rv.turn; console.log('parry reveal on turn', rv.turn, JSON.stringify(rv.fx)); }
    else if (parryAt && rv.turn === parryTurn + 1 && !nextAt) { nextAt = Date.now(); const gap = nextAt - parryAt; console.log('next reveal after', gap, 'ms (' + rv.acts.map(a => a.title).join(' / ') + ')'); console.log(gap >= 4000 ? 'ok' : 'FAIL'); process.exit(gap >= 4000 ? 0 : 1); }
  }
  if (st.over) { console.log('game over without parry'); process.exit(2); }
  if (st.waiting || st.mustWait) return;
  if (st.actions.length === 1 && st.actions[0].kind === 'stun') return;
  const sh = st.actions.find(a => a.type === 'S') || st.actions[0];
  setTimeout(() => s.emit('act', { kind: sh.kind, type: sh.type, turn: st.turn }), 5);
});
setTimeout(() => { console.log('timeout'); process.exit(3); }, 60000);
