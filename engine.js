// Board generator and rules. No DOM in here, so test.js can run it in Node.
// A tile is 4x4 units; positions are integers, which allows half-tile offsets.
(function (root) {
  const T = 4;

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Bottom-layer outlines. Rows are centred, so odd/even rows interlock.
  const SHAPES = {
    s: {
      'Lantern': 'XX/XXXX/XXXXXX/XXXXXX/XXXX/XX',
      'Butterfly': 'XX..XX/XXXXXX/XXXX/XXXX/XXXXXX/XX..XX',
      'Hourglass': 'XXXXXX/XXXX/XXX/XXX/XXXX/XXXXXX',
      'Garden Gate': 'XXXXXX/XXXXXX/XX..XX/XX..XX/XX..XX',
      'Fan': 'XXXXXX/XXXXXX/XXXXX/XXXX/XXX/XX',
      'Pagoda': 'XX/XXXX/XXX/XXXXX/XXXX/XXXXXX',
      'Bridge': 'XXXX/XXXXXX/XXXXXX/XX..XX/XX..XX',
      'Full Moon': 'XXX/XXXXX/XXXXXX/XXXXX/XXX',
      'Bell': 'XX/XXXX/XXXX/XXXXX/XXXXXX/XX',
      'Tea Table': 'XXXXXX/XXXXXX/XXXX/XXXXXX/XXXXXX',
      'Lotus': 'X.XX.X/XXXXXX/XXXXXX/XXXX/XX',
      'Blossom': 'XX.XX/XXXXX/XXX/XXXXX/XX.XX',
    },
    m: {
      'Lantern': 'XXX/XXXXX/XXXXXXX/XXXXXXX/XXXXXXX/XXXXX/XXX',
      'Butterfly': 'XX...XX/XXX.XXX/XXXXXXX/XXXXX/XXXXXXX/XXX.XXX/XX...XX',
      'Hourglass': 'XXXXXXX/XXXXXX/XXXX/XXX/XXXX/XXXXXX/XXXXXXX',
      'Garden Gate': 'XXXXXXX/XXXXXXX/XXXXXXX/XX...XX/XX...XX/XXX.XXX/XXX.XXX',
      'Fan': 'XXXXX/XXXXXXX/XXXXXXX/XXXXXX/XXXXX/XXXX/XXX',
      'Pagoda': 'XXX/XXXXX/XXXX/XXXXXX/XXXXX/XXXXXXX/XXXXXXX',
      'Bridge': 'XXXXX/XXXXXXX/XXXXXXX/XXXXXXX/XX.X.XX/XX.X.XX/XX.X.XX',
      'Full Moon': 'XXX/XXXXXX/XXXXXXX/XXXXXXX/XXXXXXX/XXXXXX/XXX',
      'Bell': 'XXX/XXXX/XXXXX/XXXXX/XXXXXX/XXXXXXX/XXXXXXX/XX',
      'Tea Table': 'XXXXXXX/XXXXXXX/XXXXX/XXXXX/XXXXX/XXXXXXX/XXXXXXX',
      'Lotus': 'X.XXX.X/XXXXXXX/XXXXXXX/XXXXXXX/XXXXX/XXXX/XXX',
      'Blossom': 'XXX.XXX/XXXXXXX/XXXXX/XXXX/XXXXX/XXXXXXX/XXX.XXX',
      'Dragon Boat': 'XX...XX/XXX.XXX/XXXXXXX/XXXXXXX/XXXXXXX/XXXXXX/XXXXX',
      'Courtyard': 'XXXXXXX/XXXXXXX/XXX.XXX/XX...XX/XXX.XXX/XXXXXXX/XXXXXXX',
    },
    l: {
      'Lantern': 'XXXX/XXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXX/XXXX',
      'Butterfly': 'XXX..XXX/XXXXXXXX/XXXXXXXX/XXXXXX/XXXXXX/XXXXXXXX/XXXXXXXX/XXX..XXX',
      'Hourglass': 'XXXXXXXX/XXXXXXX/XXXXXX/XXXX/XXXX/XXXXXX/XXXXXXX/XXXXXXXX',
      'Garden Gate': 'XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXX..XXX/XXX..XXX/XXX..XXX/XXX..XXX',
      'Fan': 'XXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXX/XXXXXX/XXXXX/XXXX',
      'Pagoda': 'XXXX/XXXXXX/XXXXX/XXXXXXX/XXXXXX/XXXXXXXX/XXXXXXX/XXXXXXXX',
      'Bridge': 'XXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XX.XX.XX/XX.XX.XX/XX.XX.XX',
      'Full Moon': 'XXXX/XXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXX/XXXX',
      'Bell': 'XXXX/XXXXX/XXXXXX/XXXXXX/XXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XX',
      'Tea Table': 'XXXXXXXX/XXXXXXXX/XXXXXX/XXXXXX/XXXXXX/XXXXXX/XXXXXXXX/XXXXXXXX',
      'Lotus': 'XX.XX.XX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXX/XXXXXX/XXXXX/XXXX',
      'Blossom': 'XXX..XXX/XXXXXXXX/XXXXXXX/XXXXXX/XXXXXX/XXXXXXX/XXXXXXXX/XXX..XXX',
      'Dragon Boat': 'XX....XX/XXX..XXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXXX/XXXXXXX/XXXXXX',
      'Courtyard': 'XXXXXXXX/XXXXXXXX/XXXXXXXX/XXX..XXX/XXX..XXX/XXXXXXXX/XXXXXXXX/XXXXXXXX',
    },
  };
  // min/max tiles, and how many of the 36 designs to use per pair on the board.
  // variety 1 means every pair is unique, so no choice can ever be a wrong one.
  const SIZES = {
    s: { min: 34, max: 44, variety: 1, layers: 3 },
    m: { min: 60, max: 72, variety: 0.8, layers: 4 },
    l: { min: 94, max: 112, variety: 0.62, layers: 5 },
  };

  // rows: Map(y -> [[start,end], ...]) of filled spans
  function spansOf(tiles) {
    const rows = new Map();
    for (const t of tiles) (rows.get(t.y) || rows.set(t.y, []).get(t.y)).push(t.x);
    for (const [y, xs] of rows) {
      xs.sort((a, b) => a - b);
      const spans = [];
      for (const x of xs) {
        const last = spans[spans.length - 1];
        if (last && last[1] === x) last[1] = x + T;
        else spans.push([x, x + T]);
      }
      rows.set(y, spans);
    }
    return rows;
  }
  function intersect(a, b) {
    const out = [];
    for (const [s, e] of a) for (const [s2, e2] of b) {
      const lo = Math.max(s, s2), hi = Math.min(e, e2);
      if (hi - lo >= T) out.push([lo, hi]);
    }
    return out;
  }

  function nextLayer(r, below, z, cx, cy) {
    const rows = spansOf(below);
    const ys = [...rows.keys()].sort((a, b) => a - b);
    const half = r() < 0.4;                 // sit across two rows, or directly on one
    const inset = pick(r, [0, 2, 2, 4]);    // how far to step in from the edge
    const style = pick(r, ['full', 'full', 'full', 'split', 'diamond', 'bands']);
    let out = [];
    ys.forEach((y, i) => {
      let spans = rows.get(y), yy = y;
      if (half) {
        if (ys[i + 1] !== y + T) return;
        spans = intersect(spans, rows.get(y + T));
        yy = y + T / 2;
      }
      for (const [s, e] of spans) {
        const n = Math.floor((e - s - 2 * inset) / T);
        if (n < 1) continue;
        const start = (s + e - n * T) / 2;
        for (let k = 0; k < n; k++) out.push({ x: start + k * T, y: yy, z });
      }
    });
    const maxY = Math.max(1, ...out.map(t => Math.abs(t.y - cy)));
    const maxX = Math.max(1, ...out.map(t => Math.abs(t.x - cx)));
    if (maxY > 6 && r() < 0.7) out = out.filter(t => Math.abs(t.y - cy) < maxY);
    if (style === 'split') out = out.filter(t => Math.abs(t.x - cx) >= T);
    if (style === 'bands') out = out.filter(t => Math.round(Math.abs(t.y - cy) / T) % 2 === 0);
    if (style === 'diamond') out = out.filter(t => Math.abs(t.x - cx) / maxX + Math.abs(t.y - cy) / maxY <= 1.05);
    return out;
  }

  function buildLayout(size, r) {
    const cfg = SIZES[size];
    for (;;) {
      const name = pick(r, Object.keys(SHAPES[size]));
      let rows = SHAPES[size][name].split('/');
      if (r() < 0.25 && !/Pagoda|Bell|Lotus|Gate|Bridge|Fan|Boat/.test(name)) rows = rows.reverse();
      const W = Math.max(...rows.map(s => s.length));
      const cx = (W * T - T) / 2, cy = (rows.length * T - T) / 2;
      let layer = [];
      rows.forEach((row, y) => [...row].forEach((c, i) => {
        if (c === 'X') layer.push({ x: ((W - row.length) * T) / 2 + i * T, y: y * T, z: 0 });
      }));
      let tiles = layer.slice();
      for (let z = 1; z < cfg.layers && tiles.length < cfg.max; z++) {
        layer = nextLayer(r, layer, z, cx, cy);
        if (!layer.length) break;
        const room = cfg.max - tiles.length;
        if (layer.length > room) {
          // Trim mirrored pairs from the outside in, so the board stays symmetrical.
          const d = t => Math.abs(t.x - cx) * 1.01 + Math.abs(t.y - cy) * 1.3 + (t.y > cy ? 0.1 : 0);
          layer.sort((a, b) => d(a) - d(b));
          layer = layer.slice(0, room);
          const has = new Set(layer.map(t => t.x + ',' + t.y));
          layer = layer.filter(t => has.has(2 * cx - t.x + ',' + t.y));
        }
        tiles = tiles.concat(layer);
      }
      if (tiles.length % 2) {
        const covered = t => tiles.some(o => o.z === t.z + 1 && Math.abs(o.x - t.x) < T && Math.abs(o.y - t.y) < T);
        const mid = tiles.filter(t => t.x === cx && !covered(t)).sort((a, b) => b.z - a.z)[0];
        if (!mid) continue;
        tiles.splice(tiles.indexOf(mid), 1);
      }
      if (tiles.length < cfg.min || tiles.length > cfg.max) continue;
      if (!peel(tiles, r)) continue;
      return { name, tiles };
    }
  }

  // For each tile, who sits on it, and who touches it left and right.
  function neighbours(tiles) {
    return tiles.map(t => {
      const n = { up: [], left: [], right: [] };
      tiles.forEach((o, j) => {
        if (Math.abs(o.y - t.y) >= T) return;
        if (o.z > t.z && Math.abs(o.x - t.x) < T) n.up.push(j);
        else if (o.z === t.z && o.x === t.x - T) n.left.push(j);
        else if (o.z === t.z && o.x === t.x + T) n.right.push(j);
      });
      return n;
    });
  }
  const isFree = (nb, alive, i) => {
    const n = nb[i];
    return !n.up.some(j => alive[j]) && !(n.left.some(j => alive[j]) && n.right.some(j => alive[j]));
  };
  function freeList(nb, alive) {
    const out = [];
    for (let i = 0; i < nb.length; i++) if (alive[i] && isFree(nb, alive, i)) out.push(i);
    return out;
  }

  // Take the whole board apart two free tiles at a time. Faces dealt along this
  // order are guaranteed to be solvable. Returns null if the shape can't be cleared.
  function peel(tiles, r) {
    const nb = neighbours(tiles);
    for (let attempt = 0; attempt < 40; attempt++) {
      const alive = tiles.map(() => true), order = [];
      for (;;) {
        const free = freeList(nb, alive);
        if (free.length < 2) break;
        const w = new Map(free.map(i => [i, tiles[i].z * attempt * 0.05 + r()]));
        free.sort((a, b) => w.get(b) - w.get(a));
        order.push([free[0], free[1]]);
        alive[free[0]] = alive[free[1]] = false;
      }
      if (order.length * 2 === tiles.length) return order;
    }
    return null;
  }

  // c = characters, b = bamboo, d = dots, winds, dragons, f = flowers, s = seasons
  const SUITS = [];
  for (const s of 'cbd') for (let i = 1; i <= 9; i++) SUITS.push(s + i);
  SUITS.push('wE', 'wS', 'wW', 'wN', 'gR', 'gG', 'gW');
  const keyOf = f => (f[0] === 'f' || f[0] === 's' ? f[0] : f);
  const matches = (a, b) => keyOf(a) === keyOf(b);

  function dealFaces(size, pairs, r) {
    const keys = shuffle(r, SUITS.concat('f', 's'));
    const n = Math.min(keys.length, Math.max(Math.ceil(pairs / 2), Math.ceil(pairs * SIZES[size].variety)));
    const use = keys.slice(0, n), out = [];
    for (let i = 0; i < pairs; i++) {
      const k = use[i % n];
      out.push(k.length === 1 ? k + (1 + Math.floor(r() * 4)) : k);
    }
    return shuffle(r, out);
  }

  const seedFor = (size, level) => (level * 7919 + { s: 11, m: 500009, l: 900001 }[size]) >>> 0;
  function newBoard(size, level) {
    const r = rng(seedFor(size, level));
    for (let i = 0; i < 20; i++) r();
    const { name, tiles } = buildLayout(size, r);
    const order = peel(tiles, r) || peel(tiles, r);
    const faces = dealFaces(size, order.length, r);
    order.forEach(([a, b], i) => { tiles[a].f = tiles[b].f = faces[i]; });
    tiles.forEach(t => { t.on = true; });
    return { name, tiles, order };
  }

  // Re-deal what's left so that it can definitely be finished.
  function reshuffle(size, level, tiles, r) {
    const left = tiles.filter(t => t.on);
    const byKey = {};
    left.forEach(t => (byKey[keyOf(t.f)] = byKey[keyOf(t.f)] || []).push(t.f));
    const pairs = [];
    for (const k in byKey) {
      byKey[k].sort();
      for (let i = 0; i < byKey[k].length; i += 2) pairs.push([byKey[k][i], byKey[k][i + 1]]);
    }
    shuffle(r, pairs);
    let spots = left.map(({ x, y, z }) => ({ x, y, z }));
    let order = peel(spots, r);
    if (!order) {
      // What's left is a dead shape (e.g. one tile on top of its match), so
      // lay the tiles out afresh on part of the original board.
      const full = newBoard(size, level);
      const last = full.order.slice(-pairs.length).flat();
      spots = last.map(i => { const { x, y, z } = full.tiles[i]; return { x, y, z }; });
      order = spots.map((_, i) => i).filter(i => i % 2 === 0).map(i => [i, i + 1]);
    }
    order.forEach(([a, b], i) => { spots[a].f = pairs[i][0]; spots[b].f = pairs[i][1]; });
    spots.forEach(t => { t.on = true; });
    return spots;
  }

  function freePairs(tiles, nb, alive) {
    const free = freeList(nb, alive), out = [];
    for (let i = 0; i < free.length; i++)
      for (let j = i + 1; j < free.length; j++)
        if (matches(tiles[free[i]].f, tiles[free[j]].f)) out.push([free[i], free[j]]);
    return out;
  }

  // Look for a pair that leads to a full win; otherwise return any open pair.
  function hint(tiles, ms = 60) {
    const nb = neighbours(tiles), start = tiles.map(t => t.on);
    const first = freePairs(tiles, nb, start);
    if (!first.length) return null;
    const end = Date.now() + ms;
    let left0 = start.filter(Boolean).length;
    do {
      const alive = start.slice();
      let left = left0, opening = null;
      for (;;) {
        const p = freePairs(tiles, nb, alive);
        if (!p.length) break;
        const m = p[Math.floor(Math.random() * p.length)];
        opening = opening || m;
        alive[m[0]] = alive[m[1]] = false;
        left -= 2;
      }
      if (!left) return { pair: opening, winning: true };
    } while (Date.now() < end);
    return { pair: first[Math.floor(Math.random() * first.length)], winning: false };
  }

  root.Engine = { T, SUITS, SHAPES, rng, newBoard, reshuffle, neighbours, isFree, freePairs, matches, keyOf, hint };
  if (typeof module !== 'undefined') module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
