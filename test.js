// node test.js [boards per size] [sizes] - checks every board is legal and can be won.
// Sizes are independent, so run them side by side:  for s in s m l; do node test.js 2000 $s & done; wait
const E = require('./engine.js'), assert = require('assert');
const N = +process.argv[2] || 2000;
for (const size of process.argv[3] || 'sml') {
  const counts = {}, shapes = new Set(); let min = 999, max = 0, sum = 0, worst = 0, stuck = 0, dead = 0, maxZ = 0;
  for (let level = 1; level <= N; level++) {
    const t0 = Date.now(), b = E.newBoard(size, level);
    worst = Math.max(worst, Date.now() - t0);
    const { tiles, order } = b, nb = E.neighbours(tiles), alive = tiles.map(() => true);
    // no overlaps, and every raised tile is fully supported
    tiles.forEach((t, i) => {
      maxZ = Math.max(maxZ, t.z);
      tiles.forEach((o, j) => assert(i === j || o.z !== t.z || Math.abs(o.x - t.x) >= 4 || Math.abs(o.y - t.y) >= 4, 'overlap'));
      if (t.z) {
        let area = 0;
        for (const o of tiles) if (o.z === t.z - 1)
          area += Math.max(0, 4 - Math.abs(o.x - t.x)) * Math.max(0, 4 - Math.abs(o.y - t.y));
        assert.equal(area, 16, 'floating tile');
      }
    });
    // replay the known solution under the real rules
    for (const [a, c] of order) {
      assert(E.isFree(nb, alive, a) && E.isFree(nb, alive, c) && E.matches(tiles[a].f, tiles[c].f));
      alive[a] = alive[c] = false;
    }
    assert(!alive.some(Boolean));
    // random careless play; when stuck, shuffle, and the result must be winnable
    let cur = tiles.map(t => ({ ...t })), first = true, guard = 0, r = E.rng(level);
    while (cur.some(t => t.on)) {
      const n2 = E.neighbours(cur), al = cur.map(t => t.on);
      const p = E.freePairs(cur, n2, al);
      if (p.length) { const [a, c] = p[Math.floor(r() * p.length)]; cur[a].on = cur[c].on = false; continue; }
      if (first) { stuck++; first = false; }
      const k = cur.filter(t => t.on).map(t => t.f).sort().join();
      cur = E.reshuffle(size, level, cur, r);
      assert.equal(cur.map(t => t.f).sort().join(), k, 'shuffle changed tiles');
      assert(E.freePairs(cur, E.neighbours(cur), cur.map(() => true)).length, 'shuffle left no moves');
      assert(++guard < 60, 'shuffle never ends');
    }
    sum += tiles.length; min = Math.min(min, tiles.length); max = Math.max(max, tiles.length);
    counts[b.name] = (counts[b.name] || 0) + 1;
    shapes.add(tiles.map(t => [t.x, t.y, t.z]).join(';'));
  }
  if (size === 's') assert.equal(stuck, 0, 'relaxed boards must never get stuck');
  console.log(size, { boards: N, distinctLayouts: shapes.size, min, max, avg: +(sum / N).toFixed(1), layers: maxZ + 1, worstMs: worst, carelessPlayStuck: (100 * stuck / N).toFixed(0) + '%' }, counts);
}
