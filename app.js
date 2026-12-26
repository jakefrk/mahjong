(function () {
  const E = window.Engine, F = window.Faces, $ = id => document.getElementById(id);
  const KEY = 'mahjong-v1', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIZES = {
    s: ['Relaxed', 'Big tiles, and you can never get stuck'],
    m: ['Classic', 'A few more tiles to think about'],
    l: ['Challenge', 'Tall stacks and smaller tiles'],
  };
  const TABLES = { jade: 'Jade', blue: 'Blue', plum: 'Plum', clay: 'Clay' };

  // ---- saved state ----
  let S = { size: 's', table: 'jade', sound: true, shade: true, wins: 0, welcomed: false, games: {} };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or off */ } };

  let G, nb, els = [], sel = null, streak = 0;

  function startLevel(level) {
    const b = E.newBoard(S.size, level);
    S.games[S.size] = { level, name: b.name, tiles: b.tiles, past: [] };
    open(true);
  }
  function open(deal) {
    G = S.games[S.size];
    if (!G) return startLevel(1);
    render(deal);
    save();
    if (!G.tiles.some(t => t.on)) startLevel(G.level + 1);
    else checkStuck();
  }

  // ---- drawing ----
  const tileHTML = f => `<div class="tile">${F.svg(f)}</div>`;
  function render(deal) {
    nb = E.neighbours(G.tiles);
    sel = null;
    $('board').innerHTML = '';
    els = G.tiles.map((t, i) => {
      const b = document.createElement('button');
      b.className = 'tile' + (deal && !calm ? ' deal' : '');
      b.style.zIndex = t.z * 1000 + t.y * 10 + t.x;
      if (deal) b.style.animationDelay = t.z * 140 + t.y * 9 + 'ms';
      b.innerHTML = F.svg(t.f);
      b.onclick = () => tap(i);
      b.onanimationend = e => { if (e.animationName !== 'pulse') b.classList.remove('deal', 'no'); };
      $('board').append(b);
      return b;
    });
    layout();
    refresh();
  }
  function layout() {
    const box = $('board'), T = E.T, ts = G.tiles, D = 0.12, R = 1.3;
    // extents in tile widths / heights; each layer is nudged up and left by the tile's thickness
    const x0 = Math.min(...ts.map(t => t.x / T - t.z * D)), x1 = Math.max(...ts.map(t => t.x / T - t.z * D)) + 1 + D;
    const y0 = Math.min(...ts.map(t => (t.y / T) * R - t.z * D)), y1 = Math.max(...ts.map(t => (t.y / T) * R - t.z * D)) + R + D;
    const w = Math.min(box.clientWidth / (x1 - x0), box.clientHeight / (y1 - y0), 84);
    box.style.setProperty('--w', w + 'px');
    box.style.setProperty('--h', w * R + 'px');
    box.style.setProperty('--d', w * D + 'px');
    const ox = (box.clientWidth - (x1 - x0) * w) / 2 - x0 * w, oy = (box.clientHeight - (y1 - y0) * w) / 2 - y0 * w;
    ts.forEach((t, i) => {
      els[i].style.left = ox + (t.x / T - t.z * D) * w + 'px';
      els[i].style.top = oy + ((t.y / T) * R - t.z * D) * w + 'px';
    });
  }
  function refresh() {
    const alive = G.tiles.map(t => t.on);
    G.tiles.forEach((t, i) => {
      const free = t.on && E.isFree(nb, alive, i);
      els[i].hidden = !t.on;
      els[i].style.display = t.on ? '' : 'none';
      els[i].classList.toggle('blocked', !free);
      els[i].classList.toggle('sel', i === sel);
      els[i].setAttribute('aria-label', F.name(t.f) + (free ? '' : ', blocked'));
    });
    const n = alive.filter(Boolean).length;
    $('title').textContent = 'Board ' + G.level;
    $('shape').textContent = G.name;
    $('left').textContent = n + ' tiles left';
    $('undo').disabled = !G.past.length;
    document.documentElement.dataset.table = S.table;
    document.body.classList.toggle('shade', S.shade);
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--felt-deep').trim();
  }
  const clearHint = () => els.forEach(e => e.classList.remove('hinted'));
  let toastTimer;
  function toast(msg) {
    $('toast').textContent = msg;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2400);
  }

  // ---- playing ----
  function tap(i) {
    const alive = G.tiles.map(t => t.on);
    if (!alive[i]) return;
    if (!E.isFree(nb, alive, i)) {
      els[i].classList.remove('no'); void els[i].offsetWidth; els[i].classList.add('no');
      toast(nb[i].up.some(j => alive[j]) ? 'There’s a tile on top of that one' : 'That one is blocked on both sides');
      return sound('no');
    }
    if (sel === i) { sel = null; sound('tap'); return refresh(); }
    if (sel === null || !E.matches(G.tiles[sel].f, G.tiles[i].f)) {
      sel = i; sound('tap');
      return refresh();
    }
    const a = sel;
    sel = null;
    clearHint();
    fly(a, i);
    G.tiles[a].on = G.tiles[i].on = false;
    G.past.push([a, i]);
    streak++;
    sound('match');
    refresh();
    if (!G.tiles.some(t => t.on)) return win();
    save();
    checkStuck();
  }
  function checkStuck() {
    if (E.freePairs(G.tiles, nb, G.tiles.map(t => t.on)).length) return;
    $('stuck-undo').hidden = !G.past.length;
    setTimeout(() => show('dlg-stuck'), 500);
  }
  function undo() {
    const last = G.past.pop();
    if (!last) return;
    clearHint();
    streak = 0;
    if (last.length === 2) { last.forEach(i => { G.tiles[i].on = true; }); sel = null; refresh(); }
    else { G.tiles = last[0]; render(false); }
    sound('tap');
    save();
    checkStuck();
  }
  function hint() {
    const h = E.hint(G.tiles);
    if (!h) return checkStuck();
    clearHint();
    sel = null;
    refresh();
    h.pair.forEach(i => els[i].classList.add('hinted'));
    sound('tap');
  }
  function shuffle() {
    G.past.push([G.tiles]);
    G.tiles = E.reshuffle(S.size, G.level, G.tiles, Math.random);
    render(true);
    sound('shuffle');
    save();
  }
  function win() {
    S.wins++;
    const level = G.level, name = G.name;
    $('win-tiles').innerHTML = ['f1', 'gR', 'f3'].map(tileHTML).join('');
    $('win-title').textContent = ['Beautifully done!', 'Lovely!', 'Wonderful!', 'You did it!', 'Well played!'][S.wins % 5];
    $('win-text').textContent = `You cleared board ${level}, ${name}. That makes ${S.wins} ${S.wins === 1 ? 'board' : 'boards'} finished.`;
    save(); // an empty board on reload simply moves on to the next level
    setTimeout(() => { sound('win'); petals(); }, 350);
    setTimeout(() => show('dlg-win'), calm ? 400 : 1300);
  }

  // ---- effects ----
  function fly(a, b) {
    if (calm) return;
    const ra = els[a].getBoundingClientRect(), rb = els[b].getBoundingClientRect(), w = ra.width;
    const mx = (ra.left + rb.left) / 2, my = (ra.top + rb.top) / 2;
    const dir = ra.left <= rb.left ? -1 : 1;
    [[a, ra, dir], [b, rb, -dir]].forEach(([i, r, d]) => {
      const c = els[i].cloneNode(true);
      c.className = 'tile fly';
      c.setAttribute('aria-hidden', 'true');
      $('board').append(c);
      const x = mx + d * w * 0.52 - r.left, y = my - r.top;
      c.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x + d * w * 0.5}px,${y}px) scale(1.12)`, opacity: 1, offset: 0.5, easing: 'ease-in' },
        { transform: `translate(${x}px,${y}px) scale(1.12)`, opacity: 1, offset: 0.72 },
        { transform: `translate(${x}px,${y}px) scale(1.3)`, opacity: 0 },
      ], { duration: 520, easing: 'ease-out' }).onfinish = () => c.remove();
    });
  }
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
      const scale = [523, 587, 659, 784, 880, 1047];
      if (kind === 'tap') note(1500, 0, 0.05, 0.08, 'triangle');
      if (kind === 'no') note(190, 0, 0.12, 0.12, 'triangle');
      if (kind === 'match') { const f = scale[(streak - 1) % 6]; note(1700, 0.1, 0.05, 0.1, 'triangle'); note(f, 0.12, 0.6, 0.16); note(f * 1.5, 0.2, 0.7, 0.1); }
      if (kind === 'shuffle') for (let i = 0; i < 9; i++) note(1100 + Math.random() * 900, i * 0.05, 0.05, 0.07, 'triangle');
      if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.13, 0.9, 0.15));
    } catch (e) { /* sound is optional */ }
  }

  // ---- menus ----
  const show = id => { if (!document.querySelector('dialog[open]')) { $(id).showModal(); $(id).scrollTop = 0; } };
  const closeAll = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  function sync() {
    document.querySelectorAll('[data-sizes] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === S.size));
    document.querySelectorAll('#tables button').forEach(b => b.setAttribute('aria-pressed', b.dataset.table === S.table));
    $('opt-sound').checked = S.sound;
    $('opt-shade').checked = S.shade;
    $('wins').textContent = S.wins ? `Boards finished: ${S.wins}` : '';
  }
  document.querySelectorAll('[data-sizes]').forEach(box => Object.entries(SIZES).forEach(([k, [name, text]]) => {
    const b = document.createElement('button');
    b.dataset.size = k;
    b.innerHTML = `${name}<span>${text}</span>`;
    b.onclick = () => {
      if (S.size !== k) { S.size = k; sync(); open(true); }
      if (box.closest('#dlg-menu')) closeAll();
    };
    box.append(b);
  }));
  Object.entries(TABLES).forEach(([k, name]) => {
    const b = document.createElement('button');
    b.dataset.table = k;
    b.textContent = name;
    b.onclick = () => { S.table = k; save(); sync(); refresh(); };
    $('tables').append(b);
  });
  function help(first) {
    closeAll();
    $('pick-size').hidden = !first;
    show('dlg-help');
  }
  $('demo-match').innerHTML = ['b3', 'b3'].map(tileHTML).join('');
  $('demo-flowers').innerHTML = ['f1', 'f3', 's2', 's4'].map(tileHTML).join('');
  $('undo').onclick = undo;
  $('hint').onclick = hint;
  $('shuffle').onclick = shuffle;
  $('menu').onclick = () => { sync(); show('dlg-menu'); };
  $('new').onclick = () => { closeAll(); startLevel(G.level + 1); sound('shuffle'); };
  $('restart').onclick = () => { closeAll(); startLevel(G.level); sound('shuffle'); };
  $('help').onclick = () => help(false);
  $('install-skip').onclick = () => help(true);
  $('opt-sound').onchange = e => { S.sound = e.target.checked; save(); sound('match'); };
  $('opt-shade').onchange = e => { S.shade = e.target.checked; save(); refresh(); };
  $('stuck-shuffle').onclick = () => { closeAll(); shuffle(); };
  $('stuck-undo').onclick = () => { closeAll(); undo(); };
  $('next').onclick = () => { closeAll(); startLevel(G.level + 1); sound('shuffle'); };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = closeAll; });
  $('dlg-stuck').oncancel = $('dlg-win').oncancel = e => e.preventDefault();
  $('dlg-help').onclose = () => { S.welcomed = true; save(); };

  new ResizeObserver(() => G && layout()).observe($('board'));
  sync();
  open(true);
  // Safari and the Home Screen app keep separate saves, so suggest installing before the first game.
  const inSafari = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  if (!S.welcomed) inSafari ? show('dlg-install') : help(true);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
