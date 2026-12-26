(function () {
  const E = window.Engine, F = window.Faces, $ = id => document.getElementById(id);
  const KEY = 'mahjong-v2', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- saved state ----
  let S = { sound: true, game: null };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first visit */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or off */ } };

  let G, nb, els = [], sel = null, streak = 0;
  let moveId = 0, tip = null;   // tip: advice about the latest move

  function startLevel(level) {
    const b = E.newBoard(level);
    S.game = { level, tiles: b.tiles, past: [] };
    open(true);
  }
  function open(deal) {
    G = S.game;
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
    clearTip();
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
    $('undo').disabled = !G.past.length;
  }
  const clearHint = () => els.forEach(e => e.classList.remove('hinted'));
  // ---- playing ----
  function tap(i) {
    const alive = G.tiles.map(t => t.on);
    if (!alive[i]) return;
    if (tip) { clearHint(); clearTip(); }
    if (!E.isFree(nb, alive, i)) {
      els[i].classList.remove('no'); void els[i].offsetWidth; els[i].classList.add('no');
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
    clearTip();
    askCoach([a, i]);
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
  const stuck = () => G.tiles.some(t => t.on) && !E.freePairs(G.tiles, nb, G.tiles.map(t => t.on)).length;
  function checkStuck() {
    if (!stuck()) return;
    $('stuck-undo').hidden = !G.past.length;
    $('stuck-tip').innerHTML = '';
    setTimeout(() => stuck() && show('dlg-stuck'), 500);
  }

  // ---- coaching ----
  let coach = null;
  try {
    coach = new Worker('coach.js');
    coach.onmessage = e => { if (e.data.tip && e.data.id === moveId) showTip(e.data.tip); };
  } catch (e) { /* the game is fine without it */ }
  function askCoach(pair) {
    if (coach) coach.postMessage({ id: moveId, tiles: G.tiles, pair });
  }
  function clearTip() {
    moveId++;
    tip = null;
    $('tip').hidden = true;
  }
  function showTip(t) {
    tip = t;
    const html = window.tipHTML(t, G.tiles[t.better[0]].f);
    if (stuck()) { $('stuck-tip').innerHTML = html; return; }
    // Sit on the half of the screen away from the tiles being talked about.
    const mid = t.better.reduce((s, i) => s + G.tiles[i].y, 0) / 2, ys = G.tiles.map(q => q.y);
    $('tip').className = mid > (Math.min(...ys) + Math.max(...ys)) / 2 ? 'top' : 'bottom';
    $('tip').innerHTML = html + '<button>Undo · Cofnij</button>';
    $('tip').querySelector('button').onclick = e => { e.stopPropagation(); undo(); };
    $('tip').hidden = false;
    clearHint();
    t.better.forEach(i => els[i].classList.add('hinted'));
  }
  $('tip').onclick = () => { clearHint(); clearTip(); };

  function undo() {
    const last = G.past.pop(), better = tip && tip.better;
    if (!last) return;
    clearHint();
    clearTip();
    streak = 0;
    if (last.length === 2) { last.forEach(i => { G.tiles[i].on = true; }); sel = null; refresh(); }
    else { G.tiles = last[0]; render(false); }
    if (better) better.forEach(i => els[i].classList.add('hinted'));
    sound('tap');
    save();
    checkStuck();
  }
  function hint() {
    const h = E.hint(G.tiles);
    if (!h) return checkStuck();
    clearHint();
    clearTip();
    sel = null;
    refresh();
    h.pair.forEach(i => els[i].classList.add('hinted'));
    sound('tap');
  }
  function shuffle() {
    G.past.push([G.tiles]);
    G.tiles = E.reshuffle(G.level, G.tiles, Math.random);
    render(true);
    sound('shuffle');
    save();
  }
  function win() {
    $('win-tiles').innerHTML = ['f1', 'gR', 'f3'].map(tileHTML).join('');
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
  $('undo').onclick = undo;
  $('hint').onclick = hint;
  $('shuffle').onclick = () => { closeAll(); shuffle(); };
  $('back').onclick = closeAll;
  $('menu').onclick = () => { $('opt-sound').checked = S.sound; show('dlg-menu'); };
  $('new').onclick = () => { closeAll(); startLevel(G.level + 1); sound('shuffle'); };
  $('opt-sound').onchange = e => { S.sound = e.target.checked; save(); sound('match'); };
  $('stuck-shuffle').onclick = () => { closeAll(); shuffle(); };
  $('stuck-undo').onclick = () => { closeAll(); undo(); };
  $('next').onclick = () => { closeAll(); startLevel(G.level + 1); sound('shuffle'); };
  $('dlg-stuck').oncancel = $('dlg-win').oncancel = e => e.preventDefault();

  new ResizeObserver(() => G && layout()).observe($('board'));
  open(true);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
