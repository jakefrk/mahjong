(function () {
  const E = window.Engine, F = window.Faces, $ = id => document.getElementById(id);
  const KEY = 'american-mahjong-v1', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEAT = ['You', 'Right', 'Across', 'Left'], J = E.J;
  const name = t => F.name(E.TYPES[t]), polish = t => F.polish(E.TYPES[t]);

  let S = { sound: true, game: null, east: 0 };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first visit */ }
  let G = S.game, sel = [], ask = null, tip = null, hinted = [], timer = null;
  const save = () => { S.game = G; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage off */ } };

  // ---- drawing ----
  const tile = (t, cls = '', attrs = '') => `<div class="tile ${cls}" ${attrs}>${F.svg(E.TYPES[t])}</div>`;
  const set = (tiles, cls) => `<div class="set">${tiles.map(t => tile(t, cls)).join('')}</div>`;
  const yourTurn = () => G.phase === 'discard' && G.turn === 0;

  function render() {
    const swaps = yourTurn() ? E.swaps(G, 0).map(x => x.join()) : [];
    const exposures = s => G.exps[s].map((e, i) => `<div class="set">${e.tiles.map(t =>
      t === J && swaps.includes(s + ',' + i) ? tile(t, 'swap', `role="button" aria-label="Swap for this joker" data-swap="${s},${i}"`) : tile(t)).join('')}</div>`).join('');
    $('others').innerHTML = [3, 2, 1].map(s => `<div class="seat ${G.turn === s && G.phase !== 'pass' && G.phase !== 'more' ? 'now' : ''}"><b>${SEAT[s]}<small>${G.hands[s].length}</small></b><div class="row">${exposures(s)}</div></div>`).join('');
    $('shown').innerHTML = G.exps[0].length ? `<div class="row">${exposures(0)}</div>` : '';
    document.querySelectorAll('[data-swap]').forEach(x => { x.onclick = () => doSwap(...x.dataset.swap.split(',').map(Number)); });

    const charleston = G.phase === 'pass' || G.phase === 'more';
    if (charleston) {
      const off = E.PASSES[G.step], arrow = { 1: 'M4 12h16M13 5l7 7-7 7', 2: 'M12 20V4M5 11l7-7 7 7', 3: 'M20 12H4M11 5l-7 7 7 7' }[off];
      $('pool').innerHTML = `<div class="big">${G.phase === 'more' ? 'Second Charleston?' : `<svg viewBox="0 0 24 24"><path d="${arrow}"/></svg>${G.step === 6 ? 'Courtesy pass, 0 to 3' : 'Pass 3 ' + ['', 'right', 'across', 'left'][off]}`}</div>`;
    } else {
      const end = G.discards[G.discards.length - 1], live = end && end.t === G.last.t && end.by === G.last.by;
      $('pool').innerHTML = G.discards.map((d, i) => tile(d.t, live && i === G.discards.length - 1 ? 'last' : '')).join('');
      fitPool();
    }

    if (!drag) hand();
    bar();
  }
  function hand() {
    const fresh = new Set();
    G.fresh.forEach(t => {
      for (let k = G.hands[0].length - 1; k >= 0; k--) if (G.hands[0][k] === t && !fresh.has(k)) { fresh.add(k); break; }
    });
    $('hand').innerHTML = '';
    G.hands[0].forEach((t, i) => {
      const b = document.createElement('button');
      b.className = 'tile' + (sel.includes(i) ? ' sel' : '') + (fresh.has(i) ? ' fresh' : '') + (hinted.includes(i) ? ' hinted' : '');
      b.innerHTML = F.svg(E.TYPES[t]);
      b.setAttribute('aria-label', name(t));
      b.setAttribute('aria-pressed', sel.includes(i));
      b.onclick = () => tap(i);
      b.onpointerdown = e => grab(e, i);
      $('hand').append(b);
    });
  }
  function fitPool() {
    const n = G.discards.length, box = $('pool'), W = box.clientWidth - 12, H = box.clientHeight - 12;
    let w = innerWidth >= 700 ? 66 : 46;
    while (w > 14 && Math.ceil(n / Math.floor((W + 4) / (w + 4))) * (w * 1.3 + 4) > H) w--;
    box.style.setProperty('--w', w + 'px');
    box.style.setProperty('--h', w * 1.3 + 'px');
  }
  function bar() {
    const acts = [], add = (html, fn, cls = '', off = false) => acts.push([html, fn, cls, off]);
    let say = '';
    if (G.phase === 'pass') {
      const n = sel.length;
      if (G.step === 6) add(n ? `Pass ${n}` : 'Pass none', doPass, 'gold');
      else if (n < 3 && E.blindOK(G.step)) add(n ? `Pass ${n} + ${3 - n} blind` : 'Pass 3 blind', doPass, 'quiet');
      else add(n < 3 ? `Pick ${3 - n} more` : 'Pass', doPass, 'gold', n < 3);
    } else if (G.phase === 'more') {
      add('Yes', () => more(true), 'gold');
      add('No', () => more(false), 'quiet');
    } else if (ask) {
      say = name(G.last.t) + '?';
      if (ask.win) add('Mahjong!', () => answer({ win: true }), 'gold');
      ask.calls.forEach(c => add(set(c.tiles), () => answer({ call: c })));
      add('No', () => answer({}), 'quiet');
    } else if (yourTurn()) {
      if (E.winning(G.hands[0], G.exps[0])) add('Mahjong!', () => { E.finish(G, 0, false); go(); }, 'gold');
      if (sel.length) add('Discard', doDiscard, acts.length ? '' : 'gold');
      else if (!acts.length) say = 'Your turn';
    } else if (G.last && G.last.by && (G.phase === 'claim' || G.phase === 'draw')) say = `${SEAT[G.last.by]}: ${name(G.last.t)}`;
    $('say').textContent = say;
    $('acts').innerHTML = '';
    acts.forEach(([html, fn, cls, off]) => {
      const b = document.createElement('button');
      b.innerHTML = html; b.className = cls; b.disabled = off; b.onclick = fn;
      $('acts').append(b);
    });
  }

  // ---- moving tiles around ----
  let drag = null;
  function grab(e, i) {
    if (drag || e.button) return;
    const els = [...$('hand').children], spots = els.map(x => ({ x: x.offsetLeft, y: x.offsetTop }));
    drag = { id: e.pointerId, from: i, to: i, els, spots, x: e.clientX, y: e.clientY, moving: false };
  }
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { from, els, spots } = drag, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < 9) return;
      drag.moving = true;
      G.manual = true;
      els[from].classList.add('held');
    }
    const cx = spots[from].x + dx, cy = spots[from].y + dy;
    let near = Infinity;
    spots.forEach((s, k) => { const d = Math.hypot(s.x - cx, (s.y - cy) * 1.2); if (d < near) { near = d; drag.to = k; } });
    els.forEach((el, k) => {
      if (k === from) { el.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`; return; }
      const slot = k > from && k <= drag.to ? k - 1 : k < from && k >= drag.to ? k + 1 : k;
      el.style.transform = slot === k ? '' : `translate(${spots[slot].x - spots[k].x}px,${spots[slot].y - spots[k].y}px)`;
    });
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { from, to, els, moving } = drag;
    drag = null;
    if (!moving) return;   // a tap; the click handler takes it from here
    const order = els.map((_, k) => k);
    order.splice(e.type === 'pointerup' ? to : from, 0, ...order.splice(from, 1));
    // a tile drawn while she was dragging is waiting at the end
    for (let k = els.length; k < G.hands[0].length; k++) order.push(k);
    G.hands[0] = order.map(k => G.hands[0][k]);
    sel = sel.map(k => order.indexOf(k));
    hinted = hinted.map(k => order.indexOf(k));
    sound('tap');
    save();
    render();
  }
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  // Give up the exact tiles she picked, not just matching ones, so her order holds.
  function front(picked) {
    const h = G.hands[0];
    G.hands[0] = picked.map(k => h[k]).concat(h.filter((_, k) => !picked.includes(k)));
  }

  // ---- your moves ----
  function tap(i) {
    if (tip) closeTip(true);
    hinted = [];
    const passing = G.phase === 'pass', t = G.hands[0][i];
    if (!passing && !yourTurn()) return;
    if (passing && t === J) {
      const el = $('hand').children[i];
      el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
      return sound('no');
    }
    if (sel.includes(i)) sel = sel.filter(x => x !== i);
    else if (passing) sel = sel.length < 3 ? sel.concat(i) : sel.slice(1).concat(i);
    else sel = [i];
    sound('tap');
    render();
  }
  // Every choice she might regret goes through here, so the tip can offer to take it back.
  function commit(tiles, apply) {
    const before = JSON.stringify(G), advice = tiles.length ? E.coach(G, tiles) : null;
    sel = []; hinted = [];
    apply();
    save();
    render();
    if (advice) showAdvice(advice, before);
    else go();
  }
  const doPass = () => { const p = sel, t = p.map(i => G.hands[0][i]); sound('shuffle'); commit(t, () => { front(p); E.pass(G, t); }); };
  const doDiscard = () => { const p = sel, t = G.hands[0][p[0]]; sound('place'); commit([t], () => { front(p); E.discard(G, t); }); };
  function more(yes) { E.moreCharleston(G, yes); sound('tap'); go(); }
  function answer(a) { ask = null; E.settle(G, a); sound(a.call ? 'call' : 'tap'); go(); }
  function doSwap(s, i) { E.swap(G, 0, s, i); sel = []; hinted = []; sound('call'); go(); }

  // ---- the game runs itself until it needs you ----
  const after = (ms, fn) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  function go() {
    clearTimeout(timer);
    save();
    render();
    if (G.phase === 'over') return after(500, over);
    if (tip || G.phase === 'pass' || G.phase === 'more' || yourTurn()) return;
    if (G.phase === 'draw') after(350, () => { E.draw(G); if (G.turn === 0) sound('tap'); go(); });
    else if (G.phase === 'discard') after(850, () => { E.botTurn(G); if (G.phase === 'claim') sound('place'); go(); });
    else if (G.phase === 'claim') after(G.last.by === 0 ? 500 : 750, () => {
      const r = E.settle(G);
      if (r.ask) { ask = r.ask; sound('call'); return render(); }
      if (r.exposed) sound('call');
      go();
    });
  }
  function start() {
    G = E.newGame(S.east);
    S.east = (S.east + 1) % 4;
    sel = []; ask = null; hinted = [];
    closeTip(false);
    sound('shuffle');
    go();
  }
  function over() {
    const w = G.win;
    $('over-title').textContent = !w ? 'No winner this time' : w.seat === 0 ? 'Mahjong! Brawo!' : SEAT[w.seat] + ' has mahjong';
    $('over-body').innerHTML = w ? `<p class="nota">${notation(E.LINES[w.line].h)}</p><div class="goal">${G.exps[w.seat].map(e => set(e.tiles)).join('')}${G.hands[w.seat].map(t => set([t])).join('')}</div>` : '';
    if (w && w.seat === 0) { sound('win'); petals(); }
    show('dlg-over');
  }

  // ---- hints, coaching and the card ----
  const goalHTML = g => `<div class="goal">${g.groups.map(q => `<div class="set">${Array.from({ length: q.n }, (_, k) =>
    k < q.have ? tile(q.t) : k < q.have + (q.jokers || 0) ? tile(J) : tile(q.t, 'need')).join('')}</div>`).join('')}</div>`;
  // Where a hand lives on the card, written with her actual numbers.
  const where = g => `<p class="where">${E.LINES[g.line].section.name}: <span class="nota">${notation(g.text)}</span></p>`;
  const onCard = g => ['Show on card', () => { closeTip(false); resume(); card(g); }, 'quiet'];
  const away = n => (n === 0 ? 'Ready' : n === 1 ? '1 tile away' : n + ' tiles away');
  function showTip(html, buttons) {
    tip = true;
    $('tip').innerHTML = html + '<div class="two"></div>';
    buttons.forEach(([label, fn, cls]) => {
      const b = document.createElement('button');
      b.textContent = label; b.className = cls || ''; b.onclick = fn;
      $('tip').lastChild.append(b);
    });
    $('tip').hidden = false;
    $('tip').scrollTop = 0;
  }
  function closeTip(resume) {
    const was = tip;
    tip = null;
    $('tip').hidden = true;
    if (was && resume) go();
  }
  function showAdvice(a, before) {
    const n = a.goal.away;
    const en = a.why === 'joker'
      ? `Keep your jokers. A joker can be any tile in a group of 3 or more. Better to throw: ${name(a.spare)}.`
      : `You needed ${name(a.gone)}. It fits this hand, one of your closest (${away(n)}). Better to give up: ${name(a.spare)}.`;
    const pl = a.why === 'joker'
      ? `Jokery warto trzymać. Joker zastępuje dowolną kostkę w grupie 3 lub więcej. Lepiej oddać: ${polish(a.spare)}.`
      : `Ta kostka była potrzebna: ${polish(a.gone)}. Pasuje do tego układu, jednego z najbliższych (brakuje kostek: ${n}). Lepiej oddać: ${polish(a.spare)}.`;
    showTip(`${where(a.goal)}${goalHTML(a.goal)}<p>${en}</p><p lang="pl">${pl}</p>`, [
      ['Take back · Cofnij', () => {
        G = JSON.parse(before);
        hinted = [G.hands[0].indexOf(a.spare)];
        closeTip(true);
      }],
      ['OK', () => closeTip(true), 'quiet'],
    ]);
  }
  function hint() {
    if (tip) return closeTip(true);
    if (G.phase === 'over') return;
    const g = E.closest(G, 1)[0];
    let line = '';
    hinted = []; sel = [];
    if (yourTurn() || (G.phase === 'pass' && G.step < 6)) {
      const out = E.worst(G, 0, G.phase === 'pass' ? 3 : 1);
      const pool = G.hands[0].slice();
      out.forEach(t => { const i = pool.indexOf(t); pool[i] = -1; hinted.push(i); });
      line = `<p>${G.phase === 'pass' ? 'Pass' : 'Throw'}: ${out.map(name).join(', ')}</p><p lang="pl">Oddaj: ${out.map(polish).join(', ')}</p>`;
    }
    if (ask) {
      const c = ask.win ? null : E.advise(G, ask.calls);
      line = ask.win ? '<p><strong>Mahjong!</strong></p>'
        : c ? `<p><strong>Take it · Weź</strong></p><div class="goal">${set(c.tiles)}</div>`
        : `<p><strong>Say no · Nie bierz</strong></p><p>It doesn’t bring you closer.</p><p lang="pl">Ta kostka nie przybliża Cię do wygranej.</p>`;
    }
    clearTimeout(timer);
    render();
    showTip((g ? `<p><strong>Closest hand: ${away(g.away)}</strong></p>${where(g)}${goalHTML(g)}` : '') + line, [['OK', () => { closeTip(false); resume(); }], ...(g ? [onCard(g)] : [])]);
  }
  // Carry on after a hint without losing the highlighted tiles or a pending question.
  const resume = () => { if (ask) render(); else go(); };

  const notation = h => h.split(' ').map(w => /[abc]$/.test(w) ? `<span class="${w.slice(-1)}">${w.slice(0, -1)}</span>` : w).join(' ');
  function card(found) {
    const near = G.phase === 'over' ? [] : E.closest(G, 3);
    $('lines').innerHTML = (near.length ? `<h3>Your closest</h3>${near.map(g => `<p class="key">${away(g.away)}</p>${where(g)}${goalHTML(g)}`).join('')}` : '')
      + `<h3>All hands</h3><p class="key">Each color is a different suit. D is the dragon of that suit. 0 is Soap.</p>`
      + window.CARD.map(sec => `<h3>${sec.name}${sec.pl === sec.name ? '' : ` <small>${sec.pl}</small>`}</h3>` + sec.hands.map(x => {
        const hit = found && E.LINES[found.line].h === x.h;
        const run = x.slide ? (/[2-9]/.test(x.h) ? 'any run' : 'any number') : '';
        return `<div class="line${hit ? ' hit' : ''}"><span class="nota">${notation(x.h)}</span><small>${[run, x.closed ? 'concealed' : ''].filter(Boolean).join('<br>')}</small></div>${hit ? goalHTML(found) : ''}`;
      }).join('')).join('');
    show('dlg-card');
    const hit = document.querySelector('.line.hit');
    if (hit) hit.scrollIntoView({ block: 'center' });
  }

  // ---- effects ----
  function petals() {
    if (calm) return;
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i'), s = 10 + Math.random() * 12;
      p.className = 'petal';
      p.style.cssText = `left:${Math.random() * 100}vw;top:-30px;width:${s}px;height:${s}px;background:${['#f6a8c0', '#ffd7e2', '#f2c75c', '#fff4dc'][i % 4]}`;
      document.body.append(p);
      p.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 160 - 80}px,${innerHeight + 60}px) rotate(${Math.random() * 900}deg)` }],
        { duration: 2200 + Math.random() * 1800, delay: Math.random() * 900, easing: 'ease-in' }).onfinish = () => p.remove();
    }
  }
  let ac;
  function note(freq, at, len, vol, type = 'sine') {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + len + 0.05);
  }
  function sound(kind) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state !== 'running') ac.resume();
      if (kind === 'tap') note(1500, 0, 0.05, 0.08, 'triangle');
      if (kind === 'place') { note(1100, 0, 0.05, 0.13, 'triangle'); note(420, 0.01, 0.07, 0.1, 'triangle'); }
      if (kind === 'no') note(190, 0, 0.12, 0.12, 'triangle');
      if (kind === 'call') { note(659, 0, 0.35, 0.13); note(988, 0.1, 0.45, 0.11); }
      if (kind === 'shuffle') for (let i = 0; i < 9; i++) note(1100 + Math.random() * 900, i * 0.05, 0.05, 0.07, 'triangle');
      if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.13, 0.9, 0.15));
    } catch (e) { /* sound is optional */ }
  }

  // ---- menus ----
  const show = id => { if (!document.querySelector('dialog[open]')) { $(id).showModal(); $(id).scrollTop = 0; } };
  const closeAll = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = closeAll; });
  $('hint').onclick = hint;
  $('card').onclick = () => card();
  $('sort').onclick = () => { closeAll(); G.manual = false; E.sortHand(G.hands[0]); sel = []; hinted = []; save(); render(); };
  $('menu').onclick = () => { $('opt-sound').checked = S.sound; show('dlg-menu'); };
  $('new').onclick = $('again').onclick = () => { closeAll(); start(); };
  $('opt-sound').onchange = e => { S.sound = e.target.checked; save(); sound('tap'); };
  $('dlg-over').oncancel = e => e.preventDefault();
  new ResizeObserver(() => G && G.discards.length && fitPool()).observe($('pool'));

  if (G) go(); else start();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
