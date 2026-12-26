// node test.js [games] [seed] - plays full games and checks every rule along the way.
// Seeds are independent, so run them side by side:  for i in 1 2 3 4; do node test.js 250 $i & done; wait
const E = require('./engine.js'), assert = require('assert');
const N = +process.argv[2] || 250, SEED = +process.argv[3] || 1;
let a = SEED * 99991;
const rand = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// the card itself
E.PATTERNS.forEach(p => {
  assert.equal(p.groups.reduce((s, g) => s + g[1], 0), 14, E.LINES[p.line].h);
  p.need.forEach(([t, small, big]) => { assert(small <= E.copies(t)); assert(small + big <= E.copies(t) + 8); });
});
// an independent, slower check that a hand really is a mahjong: fill each group tile by tile
function legalWin(hand, exps, groups) {
  const h = hand.slice(), g = groups.map(x => x.slice());
  for (const e of exps) { const i = g.findIndex(x => x[0] === e.t && x[1] === e.tiles.length); if (i < 0) return false; g.splice(i, 1); }
  g.sort((x, y) => x[1] - y[1]);
  for (const [t, n] of g) for (let k = 0; k < n; k++) {
    let i = h.indexOf(t);
    if (i < 0 && n >= 3) i = h.indexOf(E.J);
    if (i < 0) return false;
    h.splice(i, 1);
  }
  return !h.length;
}
function audit(G) {
  const all = [...G.wall, ...G.hands.flat(), ...G.exps.flat().flatMap(e => e.tiles), ...G.discards.map(d => d.t)];
  assert.equal(all.length, 152);
  const c = {}; all.forEach(t => { c[t] = (c[t] || 0) + 1; });
  E.TYPES.forEach((_, i) => assert.equal(c[i], E.copies(i)));
  G.exps.flat().forEach(e => assert(e.tiles.length >= 3 && e.tiles.every(t => t === e.t || t === E.J)));
  G.hands.forEach((h, s) => {
    const n = h.length + G.exps[s].reduce((x, e) => x + e.tiles.length, 0);
    assert.equal(n, (s === G.turn && G.phase === 'discard') || (G.win && G.win.seat === s) ? 14 : G.step < 7 && s === G.east ? 14 : 13, G.phase + ' seat ' + s);
  });
}
const S = { wins: [0, 0, 0, 0], wall: 0, lines: {}, turns: 0, asks: 0, tips: 0, selfPick: 0, slow: 0, exposures: 0 };
for (let g = 0; g < N; g++) {
  let G = E.newGame(g % 4, rand);
  const careless = g % 2, throwOne = () => {
    const h = G.hands[0].filter(t => t !== E.J);
    return careless && h.length && rand() < 0.3 ? h[Math.floor(rand() * h.length)] : E.worst(G, 0, 1)[0];
  };
  while (G.phase !== 'over') {
    G = JSON.parse(JSON.stringify(G)); // it must survive being saved at any point
    const t0 = Date.now();
    if (G.phase === 'pass') E.pass(G, E.worst(G, 0, G.step === 6 ? g % 4 : E.blindOK(G.step) ? 3 - (g % 3) : 3).filter(t => t !== E.J));
    else if (G.phase === 'more') E.moreCharleston(G, g % 3 > 0);
    else if (G.phase === 'draw') { E.draw(G); S.turns++; }
    else if (G.phase === 'discard') {
      if (G.turn === 0) {
        E.swaps(G, 0).slice(0, 1).forEach(x => E.swap(G, 0, ...x));
        if (E.winning(G.hands[0], G.exps[0])) E.finish(G, 0, false);
        else {
          const t = throwOne(), tip = E.coach(G, [t]);
          if (tip) {
            S.tips++;
            assert(G.hands[0].includes(tip.spare) && tip.spare !== t);
            assert(tip.why === 'joker' || tip.goal.groups.some(q => q.t === t));
            assert.equal(tip.goal.groups.reduce((s, q) => s + q.n - q.have - (q.jokers || 0), 0), tip.goal.away);
          }
          E.discard(G, t);
        }
      } else E.botTurn(G, rand);
    } else if (G.phase === 'claim') {
      const r = E.settle(G);
      if (r.ask) {
        S.asks++;
        const best = r.ask.calls.filter(o => o.away < E.judge(G, 0).best)[0];
        E.settle(G, r.ask.win ? { win: true } : best ? { call: best } : {});
      }
    }
    S.slow = Math.max(S.slow, Date.now() - t0);
    audit(G);
  }
  S.exposures += G.exps.flat().length;
  if (G.win) {
    assert(legalWin(G.hands[G.win.seat], G.exps[G.win.seat], G.win.groups), 'false mahjong');
    if (E.LINES[G.win.line].closed) assert(!G.exps[G.win.seat].length, 'exposed a concealed hand');
    S.wins[G.win.seat]++; if (G.win.from === null) S.selfPick++;
    const l = E.LINES[G.win.line].section.name; S.lines[l] = (S.lines[l] || 0) + 1;
  } else S.wall++;
}
console.log(JSON.stringify({ hands: E.LINES.length, patterns: E.PATTERNS.length, games: N, ...S, turns: Math.round(S.turns / N), asks: +(S.asks / N).toFixed(1), tips: +(S.tips / N).toFixed(1), exposures: +(S.exposures / N).toFixed(1) }));
