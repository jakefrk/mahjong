// node test-coach.js [boards] [seed] - how often tips appear, how long they take, and whether they are true.
const E = require('./engine.js'), assert = require('assert');
const N = +process.argv[2] || 60;
{
  let tips = 0, moves = 0, worst = 0, won = 0, wonAdvised = 0; const why = {}, SEED = +process.argv[3] || 0, r = E.rng(SEED);
  for (const advised of [false, true]) for (let level = 1; level <= N; level++) {
    const tiles = E.newBoard(SEED * 1000 + level).tiles, nb = E.neighbours(tiles);
    for (;;) {
      const p = E.freePairs(tiles, nb, tiles.map(t => t.on));
      if (!p.length) break;
      let m = p[Math.floor(r() * p.length)];
      const t0 = Date.now(), tip = E.coach(tiles, m, r);
      worst = Math.max(worst, Date.now() - t0);
      if (tip) {
        const [a, b] = tip.better;
        assert(p.some(q => q.includes(a) && q.includes(b)), 'tip must be a legal move');
        if (tip.why === 'trap') assert.equal(tip.odds[1], 0, 'a trap must really be unwinnable');
        if (tip.sameKind) assert(tip.choices === 3 || tip.choices === 4);
        if (advised) m = tip.better;
        else { tips++; why[tip.why] = (why[tip.why] || 0) + 1; }
      }
      if (!advised) moves++;
      tiles[m[0]].on = tiles[m[1]].on = false;
    }
    if (!tiles.some(t => t.on)) advised ? wonAdvised++ : won++;
  }
  console.log(JSON.stringify({ tipsPerBoard: +(tips / N).toFixed(2), movesPerBoard: +(moves / N).toFixed(0), worstMs: worst, wonCareless: won / N, wonTakingTips: wonAdvised / N, why }));
}
