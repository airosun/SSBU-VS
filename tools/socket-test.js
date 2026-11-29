// Plays full CPU matches over real sockets for a list of fighters (human side picks random legal actions).
const { io } = require('socket.io-client');
const ids = process.argv.slice(2);
const url = 'http://localhost:' + (process.env.PORT || 3111);
function play(id) {
  return new Promise(res => {
    const s = io(url, { auth: { pid: 'test-' + id + Math.random() } });
    let turns = 0, done = false, lastTurn = 0, sawWT = false;
    const fin = (r) => { if (!done) { done = true; s.close(); res({ id, ...r }); } };
    const timer = setTimeout(() => fin({ ok: false, why: 'timeout', turns }), 20000);
    s.on('connect', () => s.emit('cpu', { name: 'T' }));
    s.on('lobby', () => s.emit('pick', { id }));
    s.on('err', m => { if (!/Witch Time/.test(m)) console.log(id, 'err', m); });
    s.on('state', st => {
      if (st.slowed || st.peek || st.mustWait) sawWT = true;
      if (st.over) { clearTimeout(timer); return fin({ ok: true, turns: st.turn, sawWT }); }
      if (st.waiting || st.mustWait || lastTurn === st.turn && st.waiting) return;
      if (st.actions.length === 1 && st.actions[0].kind === 'stun') return;
      const l = st.actions; const sk = l.find(a => a.kind === 'skill');
      const a = sk && Math.random() < 0.6 ? sk : l[Math.floor(Math.random() * l.length)];
      lastTurn = st.turn; turns++;
      setTimeout(() => s.emit('act', { kind: a.kind, type: a.type, turn: st.turn, swap: Math.random() < 0.5 }), 5);
    });
  });
}
(async () => { let bad = 0; for (const id of ids) { const r = await play(id); console.log(JSON.stringify(r)); if (!r.ok) bad++; } console.log(bad ? bad + ' BAD' : 'all matches finished'); process.exit(bad ? 1 : 0); })();
