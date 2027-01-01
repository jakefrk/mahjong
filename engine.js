// American Mahjong: rules, hand evaluation and computer players. No DOM, so test.js can run it in Node.
// Seats: 0 = you, 1 = right, 2 = across, 3 = left. Play moves to the right.
(function (root) {
  const CARD = root.CARD || require('./card.js');
  // Tiles: c1-c9 craks, b1-b9 bams, d1-d9 dots, wN wE wW wS, gR gG gW (soap), F, J
  const TYPES = [];
  for (const s of 'cbd') for (let i = 1; i <= 9; i++) TYPES.push(s + i);
  TYPES.push('wN', 'wE', 'wW', 'wS', 'gR', 'gG', 'gW', 'F', 'J');
  const ID = Object.fromEntries(TYPES.map((t, i) => [t, i]));
  const J = ID.J, copies = i => (i >= ID.F ? 8 : 4);
  const DRAGON = { c: 'gR', b: 'gG', d: 'gW' };

  // ---- expand the card into every concrete hand ----
  const LINES = [];
  CARD.forEach(sec => sec.hands.forEach(x => LINES.push({ ...x, section: sec })));
  const PATTERNS = [];
  LINES.forEach((line, li) => {
    const seen = new Set();
    const digits = (line.h.match(/[1-9]/g) || [1]).map(Number);
    const top = line.slide ? 9 - Math.max(...digits) : 0;
    for (const suits of ['cbd', 'cdb', 'bcd', 'bdc', 'dcb', 'dbc']) for (let up = 0; up <= top; up++) {
      const groups = [];
      for (const word of line.h.split(' ')) {
        const m = /^([0-9FNEWSD]+)([abc]?)$/.exec(word), suit = suits['abc'.indexOf(m[2])];
        const tile = ch => ch === 'F' ? 'F' : ch === '0' ? 'gW' : 'NEWS'.includes(ch) ? 'w' + ch : ch === 'D' ? DRAGON[suit] : suit + (+ch + up);
        const same = [...m[1]].every(ch => ch === m[1][0]);
        if (same) groups.push([ID[tile(m[1][0])], m[1].length]);
        else for (const ch of m[1]) groups.push([ID[tile(ch)], 1]);
      }
      const key = groups.map(g => g.join()).sort().join(';');
      if (seen.has(key)) continue;
      seen.add(key);
      PATTERNS.push({ line: li, text: line.h.replace(/[1-9]/g, d => +d + up), closed: !!line.closed, groups, need: compact(groups) });
    }
  });
  // per tile: how many must be natural (singles, pairs) and how many may be jokers (3 or more)
  function compact(groups) {
    const m = new Map();
    for (const [t, n] of groups) {
      const e = m.get(t) || m.set(t, [t, 0, 0]).get(t);
      e[n < 3 ? 1 : 2] += n;
    }
    return [...m.values()];
  }

  // ---- evaluation ----
  const count = tiles => { const c = new Array(TYPES.length).fill(0); for (const t of tiles) c[t]++; return c; };
  // Groups still to be filled after laying the exposures onto a pattern, or null if they don't fit.
  function remaining(p, exps) {
    if (!exps.length) return p.need;
    if (p.closed) return null;
    const left = p.groups.slice();
    for (const e of exps) {
      const i = left.findIndex(g => g[0] === e.t && g[1] === e.tiles.length);
      if (i < 0) return null;
      left.splice(i, 1);
    }
    return compact(left);
  }
  // unseen[t]: copies this player cannot see. Returns how much each tile matters, and the closest hands.
  function evaluate(hand, exps, unseen, wantTop) {
    const c = count(hand), jokers = c[J], use = new Array(TYPES.length).fill(0);
    let total = 0, best = 99; const top = [];
    for (const p of PATTERNS) {
      const need = remaining(p, exps);
      if (!need) continue;
      let small = 0, big = 0, luck = 1;
      for (const [t, s, b] of need) {
        const us = Math.min(c[t], s), ub = Math.min(c[t] - us, b), ms = s - us, mb = b - ub;
        small += ms; big += mb;
        if (ms) luck *= unseen[t] < ms ? 0 : 0.35 + 0.65 * Math.min(1, unseen[t] / (ms * 3));
        if (mb) luck *= 0.45 + 0.55 * Math.min(1, unseen[t] / mb);
      }
      if (!luck) continue;
      const away = small + Math.max(0, big - jokers);
      if (away < best) best = away;
      const w = Math.pow(5, -away) * Math.pow(0.7, small) * luck * (p.closed ? 0.6 : 1);
      total += w;
      for (const [t, s, b] of need) if (c[t] && c[t] <= s + b) use[t] += w;
      if (wantTop) top.push({ p, away, w });
    }
    if (total) for (let i = 0; i < use.length; i++) use[i] /= total;
    use[J] = 1;
    top.sort((a, b) => a.away - b.away || b.w - a.w);
    return { best, use, total, top };
  }
  function winning(hand, exps) {
    if (hand.length + exps.reduce((s, e) => s + e.tiles.length, 0) !== 14) return null;
    const c = count(hand);
    let win = null;
    for (const p of PATTERNS) {
      const need = remaining(p, exps);
      if (!need) continue;
      let small = 0, big = 0;
      for (const [t, s, b] of need) { const us = Math.min(c[t], s); small += s - us; big += b - Math.min(c[t] - us, b); }
      if (!small && big <= c[J] && (!win || LINES[p.line].v > LINES[win.line].v)) win = p;
    }
    return win;
  }
  function unseenBy(G, seat) {
    const u = TYPES.map((_, i) => copies(i));
    const see = t => { u[t]--; };
    G.hands[seat].forEach(see);
    G.discards.forEach(d => see(d.t));
    G.exps.forEach(es => es.forEach(e => e.tiles.forEach(see)));
    return u;
  }
  const judge = (G, seat, wantTop) => evaluate(G.hands[seat], G.exps[seat], unseenBy(G, seat), wantTop);

  // Tiles worth giving up, least useful first. Never a joker unless there is nothing else.
  function worst(G, seat, n, ev = judge(G, seat)) {
    const u = unseenBy(G, seat);
    return G.hands[seat].slice().sort((a, b) => (a === J) - (b === J) || ev.use[a] - ev.use[b] || u[a] - u[b] || a - b).slice(0, n);
  }

  // ---- a game ----
  const ORDER = (a, b) => rank(a) - rank(b) || a - b;
  const rank = t => (t === J ? 0 : t === ID.F ? 1 : 2);
  const sortHand = h => h.sort(ORDER);
  // Once you have arranged your own tiles, they stay put and new ones arrive at the end.
  const tidy = (G, seat) => { if (seat || !G.manual) sortHand(G.hands[seat]); };
  const take = (hand, t) => { const i = hand.indexOf(t); if (i < 0) throw Error('missing tile ' + TYPES[t]); hand.splice(i, 1); };

  function newGame(east, rand = Math.random) {
    const wall = [];
    TYPES.forEach((_, i) => { for (let k = 0; k < copies(i); k++) wall.push(i); });
    for (let i = wall.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [wall[i], wall[j]] = [wall[j], wall[i]]; }
    const hands = [0, 1, 2, 3].map(s => sortHand(wall.splice(0, s === east ? 14 : 13)));
    return { east, wall, hands, exps: [[], [], [], []], discards: [], turn: east, phase: 'pass', step: 0, fresh: [], last: null, win: null };
  }

  // The Charleston: right, across, left; then, if you like, left, across, right; then a courtesy pass.
  const PASSES = [1, 2, 3, 3, 2, 1, 2];
  const blindOK = step => step === 2 || step === 5;
  // mine: tiles you pass. Fewer than 3 is allowed on a blind pass (made up from what is
  // coming to you) and on the courtesy pass.
  function pass(G, mine) {
    const off = PASSES[G.step], courtesy = G.step === 6;
    const out = [0, 1, 2, 3].map(s => (s === 0 ? mine.slice() : courtesy ? (s === 2 ? worst(G, s, mine.length) : []) : worst(G, s, 3)));
    // a bot must keep its jokers
    out.forEach((o, s) => { if (o.includes(J)) throw Error('joker passed by ' + s); o.forEach(t => take(G.hands[s], t)); });
    const from = (4 - off) % 4;
    if (blindOK(G.step)) while (out[0].length < 3) out[0].push(out[from].splice(0, 1)[0]);
    out.forEach((o, s) => G.hands[(s + off) % 4].push(...o));
    G.fresh = out[from].slice();
    G.hands.forEach((_, s) => tidy(G, s));
    G.step++;
    if (G.step === 3) G.phase = 'more';
    else if (G.step === 7) G.phase = 'discard';
  }
  function moreCharleston(G, yes) { G.phase = 'pass'; if (!yes) G.step = 6; }

  function draw(G) {
    if (!G.wall.length) { G.phase = 'over'; return; }
    const t = G.wall.shift();
    G.hands[G.turn].push(t);
    tidy(G, G.turn);
    G.fresh = G.turn === 0 ? [t] : [];
    G.phase = 'discard';
  }
  // Exposed jokers that this player could swap for the real tile.
  function swaps(G, seat) {
    const out = [];
    G.exps.forEach((es, s) => es.forEach((e, i) => { if (e.tiles.includes(J) && G.hands[seat].includes(e.t)) out.push([s, i]); }));
    return out;
  }
  function swap(G, seat, s, i) {
    const e = G.exps[s][i];
    take(G.hands[seat], e.t);
    e.tiles[e.tiles.indexOf(J)] = e.t;
    G.hands[seat].push(J);
    tidy(G, seat);
    if (seat === 0) G.fresh = [J];
  }
  function discard(G, t) {
    take(G.hands[G.turn], t);
    G.last = { t, by: G.turn };
    G.discards.push(G.last);
    if (G.turn === 0) G.fresh = [];
    G.phase = 'claim';
  }

  // Ways a player may call the last discard: sizes that fit the card with what they already show.
  function calls(G, seat) {
    const { t, by } = G.last, hand = G.hands[seat];
    if (by === seat || t === J) return [];
    const c = count(hand), u = unseenBy(G, seat), out = [];
    for (let n = 3; n <= 6; n++) {
      if (c[t] + c[J] < n - 1) break;
      const tiles = [t];
      for (let k = 0; k < n - 1; k++) tiles.push(k < c[t] ? t : J);
      const rest = hand.slice();
      tiles.slice(1).forEach(x => take(rest, x));
      const ev = evaluate(rest, G.exps[seat].concat({ t, tiles }), u);
      if (ev.best < 99) out.push({ n, tiles, away: ev.best, total: ev.total, naturals: c[t] });
    }
    return out;
  }
  const canWinOn = (G, seat) => G.last.by !== seat && G.last.t !== J && winning(G.hands[seat].concat(G.last.t), G.exps[seat]);
  function botCall(G, seat) {
    const now = judge(G, seat);
    if (now.best > 5) return null;
    return calls(G, seat).filter(o => o.away < now.best && o.total > now.total * 1.5).sort((a, b) => b.total - a.total)[0] || null;
  }
  // What you get asked about: any legal call with a pair, or with one tile and a joker if it helps.
  function yourCalls(G) {
    const now = judge(G, 0).best;
    return calls(G, 0).filter(o => o.naturals >= 2 || (o.naturals === 1 && o.away <= now));
  }

  // Who takes the discard? Mahjong beats an exposure; ties go to the next player in turn.
  // Returns { ask } if it depends on you, otherwise applies the result.
  function settle(G, you) {
    const order = [1, 2, 3].map(k => (G.last.by + k) % 4);
    for (const s of order) if (canWinOn(G, s)) {
      if (s === 0) { if (!you) return { ask: { win: true, calls: yourCalls(G) } }; if (you.win) return finish(G, 0, true); }
      else return finish(G, s, true);
    }
    for (const s of order) {
      if (s === 0) {
        if (!you) { const c = yourCalls(G); if (c.length) return { ask: { win: false, calls: c } }; }
        else if (you.call) return expose(G, 0, you.call);
      } else { const c = botCall(G, s); if (c) return expose(G, s, c); }
    }
    G.turn = order[0];
    G.phase = 'draw';
    return {};
  }
  function expose(G, seat, call) {
    call.tiles.slice(1).forEach(x => take(G.hands[seat], x));
    G.exps[seat].push({ t: G.last.t, tiles: call.tiles.slice() });
    G.discards.pop();
    G.turn = seat;
    G.fresh = [];
    G.phase = 'discard';
    return { exposed: seat };
  }
  function finish(G, seat, onDiscard) {
    if (onDiscard) { G.hands[seat].push(G.last.t); G.discards.pop(); tidy(G, seat); }
    const p = winning(G.hands[seat], G.exps[seat]);
    if (!p) throw Error('not a mahjong');
    G.win = { seat, line: p.line, groups: p.groups, from: onDiscard ? G.last.by : null };
    G.phase = 'over';
    return { won: seat };
  }
  // A computer player's turn, after drawing or calling.
  function botTurn(G, rand = Math.random) {
    const s = G.turn;
    let sw;
    while ((sw = swaps(G, s)[0])) swap(G, s, ...sw);
    if (winning(G.hands[s], G.exps[s])) return finish(G, s, false);
    // Friendly opponents: now and then they throw something they could have used.
    const w = worst(G, s, 3).filter(t => t !== J || G.hands[s].every(x => x === J));
    discard(G, w[rand() < 0.18 ? Math.floor(rand() * w.length) : 0]);
    return {};
  }

  // ---- coach ----
  // Called with the game as it was before you gave up these tiles. Speaks up only when one of
  // them clearly mattered and another tile clearly did not.
  function coach(G, gone) {
    const ev = judge(G, 0, true), hand = G.hands[0];
    if (!ev.top.length) return null;
    const left = hand.slice();
    gone.forEach(t => take(left, t));
    const spare = left.filter(t => t !== J && ev.use[t] < 0.06).sort((a, b) => ev.use[a] - ev.use[b])[0];
    if (spare === undefined) return null;
    if (gone.includes(J)) return { why: 'joker', gone: J, spare, goal: goal(G, ev) };
    const bad = gone.slice().sort((a, b) => ev.use[b] - ev.use[a])[0];
    if (ev.use[bad] < 0.5) return null;
    const g = goal(G, ev, bad);
    return g ? { why: 'needed', gone: bad, spare, goal: g } : null;
  }
  // The closest hand (optionally one that needs `tile`), marked with what you have.
  function goal(G, ev, tile) {
    const c = count(G.hands[0]);
    const x = ev.top.find(e => tile === undefined || (e.away <= ev.best && remaining(e.p, G.exps[0]).some(([t, s, b]) => t === tile && c[t] <= s + b)));
    return x ? layOut(G, x) : null;
  }
  function layOut(G, { p, away }) {
    const c = count(G.hands[0]), used = G.exps[0].slice();
    const groups = p.groups.map(([t, n]) => ({ t, n, have: 0 }));
    for (const e of used) { const g = groups.find(q => q.t === e.t && q.n === e.tiles.length && !q.have); g.have = g.n; g.shown = true; }
    // naturals go to singles and pairs first, since jokers can't
    for (const g of groups.slice().sort((a, b) => (a.n >= 3) - (b.n >= 3))) if (!g.shown) { g.have = Math.min(c[g.t], g.n); c[g.t] -= g.have; }
    let jokers = c[J];
    for (const g of groups.slice().sort((a, b) => a.n - a.have - (b.n - b.have))) if (g.n >= 3) { g.jokers = Math.min(jokers, g.n - g.have); jokers -= g.jokers; }
    return { away, line: p.line, text: p.text, groups };
  }
  // What to say about a discard you are being asked about: the best call, or null for no.
  function advise(G, options) {
    const now = judge(G, 0).best;
    return options.filter(o => o.away < now).sort((a, b) => a.away - b.away || b.total - a.total)[0] || null;
  }
  function closest(G, n) {
    const out = [], seen = new Set();
    for (const e of judge(G, 0, true).top) {
      if (seen.has(e.p.line)) continue;
      seen.add(e.p.line);
      out.push(layOut(G, e));
      if (out.length === n) break;
    }
    return out;
  }

  root.Engine = { TYPES, ID, J, LINES, PATTERNS, PASSES, blindOK, copies, newGame, pass, moreCharleston, draw, swaps, swap, discard, calls, yourCalls, settle, finish, botTurn, winning, judge, worst, coach, closest, advise, sortHand };
  if (typeof module !== 'undefined') module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
