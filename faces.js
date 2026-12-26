// Draws the 42 tile designs as SVG symbols, on a 60 x 78 tile face.
(function () {
  const RED = '#c0272d', GREEN = '#17734a', BLUE = '#1d4e96', INK = '#22303c', GOLD = '#d99a1c';
  const HAN = '"Songti TC","Songti SC","PingFang TC","PingFang SC","Noto Serif TC",serif';
  const LAT = '-apple-system,"Helvetica Neue",Arial,sans-serif';
  const corner = (s, c) => `<text x="4" y="17.5" font-family='${LAT}' font-size="18" font-weight="700" fill="${c}">${s}</text>`;
  const han = (s, x, y, size, c) => `<text x="${x}" y="${y}" lang="zh-Hant" text-anchor="middle" font-family='${HAN}' font-size="${size}" font-weight="800" stroke="${c}" stroke-width=".7" fill="${c}">${s}</text>`;
  const petals = (n, cx, cy, rx, ry, off, c, extra = '') => Array.from({ length: n }, (_, i) =>
    `<ellipse cx="${cx}" cy="${cy - off}" rx="${rx}" ry="${ry}" fill="${c}" ${extra} transform="rotate(${(360 / n) * i} ${cx} ${cy})"/>`).join('');

  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.66}" fill="none" stroke="#fffaf0" stroke-width="${r * 0.17}"/><circle cx="${x}" cy="${y}" r="${r * 0.26}" fill="#fffaf0"/>`;
  const G = GREEN, R = RED, B = BLUE;
  const DOTS = {
    2: [[33, 26, 10.5, G], [33, 56, 10.5, B]],
    3: [[23, 27, 8.5, B], [33, 45, 8.5, R], [44, 63, 8.5, G]],
    4: [[23, 32, 9, B], [45, 32, 9, G], [23, 59, 9, G], [45, 59, 9, B]],
    5: [[21, 29, 7.8, B], [47, 29, 7.8, G], [34, 45, 7.8, R], [21, 61, 7.8, G], [47, 61, 7.8, B]],
    6: [[24, 27, 7.6, G], [44, 27, 7.6, G], [24, 46, 7.6, R], [44, 46, 7.6, R], [24, 64, 7.6, R], [44, 64, 7.6, R]],
    7: [[23, 16, 6.2, G], [35, 24, 6.2, G], [47, 32, 6.2, G], [25, 49, 6.8, R], [43, 49, 6.8, R], [25, 65, 6.8, R], [43, 65, 6.8, R]],
    8: [15, 31, 47, 63].flatMap(y => [[27, y, 6.9, B], [45, y, 6.9, B]]),
    9: [[27, G], [46, R], [65, B]].flatMap(([y, c]) => [[17, y, 6.4, c], [33, y, 6.4, c], [49, y, 6.4, c]]),
  };
  const bigDot = () => `<circle cx="32" cy="44" r="21" fill="${GREEN}"/><circle cx="32" cy="44" r="17.5" fill="#fffaf0"/>${petals(8, 32, 44, 4, 6, 10, BLUE)}<circle cx="32" cy="44" r="6" fill="${RED}"/><circle cx="32" cy="44" r="2" fill="#fffaf0"/>`;

  const stick = (x, y, c, h = 20) => `<g fill="${c}"><rect x="${x - 2.6}" y="${y - h / 2}" width="5.2" height="${h}" rx="2"/><rect x="${x - 4}" y="${y - h / 2}" width="8" height="3.6" rx="1.8"/><rect x="${x - 4}" y="${y - 1.8}" width="8" height="3.6" rx="1.8"/><rect x="${x - 4}" y="${y + h / 2 - 3.6}" width="8" height="3.6" rx="1.8"/></g><rect x="${x - 0.6}" y="${y - h / 2 + 4.6}" width="1.2" height="${h - 9.2}" fill="#fffaf0" opacity=".65"/>`;
  const BAM = {
    2: [[33, 25, G, 23], [33, 56, B, 23]],
    3: [[33, 25, G, 23], [22, 56, B, 23], [44, 56, B, 23]],
    4: [[24, 32, G, 23], [44, 32, B, 23], [24, 60, B, 23], [44, 60, G, 23]],
    5: [[21, 32, G], [47, 32, B], [34, 45, R], [21, 60, B], [47, 60, G]],
    6: [[19, 33, G, 23], [33, 33, G, 23], [47, 33, G, 23], [19, 60, B, 23], [33, 60, B, 23], [47, 60, B, 23]],
    7: [[34, 15, R, 17], [19, 41, G, 18], [34, 41, B, 18], [49, 41, G, 18], [19, 63, G, 18], [34, 63, B, 18], [49, 63, G, 18]],
  };
  const eight = () => {
    const s = (x, y, a, c) => `<g transform="rotate(${a} ${x} ${y})">${stick(x, y, c, 21)}</g>`;
    return s(17, 34, 0, G) + s(28, 34, 28, G) + s(39, 34, -28, G) + s(50, 34, 0, G) + s(17, 61, 0, B) + s(28, 61, -28, B) + s(39, 61, 28, B) + s(50, 61, 0, B);
  };
  const nine = () => [[29, R], [48, B], [67, G]].flatMap(([y, c]) => [19, 34, 49].map(x => stick(x, y, c, 16.5))).join('');
  const bird = () => `
    <path d="M34 50 C44 54 50 62 52 72 C43 71 36 66 31 58Z" fill="${BLUE}"/>
    <path d="M31 52 C37 59 40 66 39 74 C32 71 28 64 26 56Z" fill="${RED}"/>
    <path d="M26 53 C28 61 27 68 23 74 C18 68 18 60 20 53Z" fill="${GREEN}"/>
    <path d="M18 30 C15 44 20 57 31 57 C42 57 46 47 43 38 C40 42 34 41 31 35 C29 30 29 27 28 25Z" fill="${GREEN}"/>
    <path d="M30 42 C36 48 44 46 50 38 C52 49 44 57 34 55 C29 53 28 47 30 42Z" fill="${GOLD}"/>
    <circle cx="25" cy="26" r="8" fill="${GREEN}"/><path d="M18 24 L9 28 L18 30Z" fill="${GOLD}"/>
    <circle cx="23" cy="25" r="2.6" fill="#fff"/><circle cx="22.6" cy="25" r="1.3" fill="${INK}"/>
    <path d="M27 18 C28 12 32 10 35 11 C34 15 32 18 30 20Z" fill="${RED}"/>`;

  const stem = `<path d="M31 46 C33 58 30 66 27 74" stroke="${GREEN}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M31 63 C38 56 46 57 50 60 C45 67 37 68 31 63Z" fill="${GREEN}"/>`;
  const ART = {
    f1: stem + petals(5, 32, 36, 8, 8.5, 10, '#e0567e') + `<circle cx="32" cy="36" r="5" fill="${GOLD}"/>`,
    f2: stem + petals(6, 32, 36, 5, 10, 10, '#7a4fb0') + `<circle cx="32" cy="36" r="4.5" fill="#f6d25a"/>`,
    f3: stem + petals(14, 32, 36, 3.2, 9, 12, '#e8a013') + petals(9, 32, 36, 2.8, 6, 6, '#f6c544') + `<circle cx="32" cy="36" r="3.6" fill="#a75a10"/>`,
    f4: stem + petals(8, 32, 36, 5.4, 9, 10, '#d13a32') + petals(6, 32, 36, 3.6, 5.5, 5, '#ee7a5c') + `<circle cx="32" cy="36" r="3.4" fill="#f6d25a"/>`,
    s1: `<path d="M32 72 V40" stroke="${GREEN}" stroke-width="4" stroke-linecap="round"/><path d="M32 48 C18 48 11 38 11 28 C24 27 32 35 32 48Z" fill="#3f9d55"/><path d="M32 42 C32 28 41 21 53 21 C53 34 45 42 32 42Z" fill="${GREEN}"/>`,
    s2: petals(12, 32, 45, 2.6, 5.5, 21, '#ee8b1b') + `<circle cx="32" cy="45" r="13" fill="#f4b41f"/>`,
    s3: `<path d="M32 70 V54" stroke="#8a3d14" stroke-width="3" stroke-linecap="round"/><path d="M32 18 L37 29 L45 25 L43 37 L55 36 L48 45 L52 51 L38 54 L32 60 L26 54 L12 51 L16 45 L9 36 L21 37 L19 25 L27 29Z" fill="#cf4b1c"/><path d="M32 26 V56 M32 48 L20 42 M32 48 L44 42" stroke="#ffd9a8" stroke-width="1.6" fill="none"/>`,
    s4: `<g stroke="#2c7fc0" stroke-width="3.4" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map(a => `<path d="M32 46 V24 M32 32 L26 26 M32 32 L38 26" transform="rotate(${a} 32 46)"/>`).join('')}</g>`,
  };

  const NUM = '一二三四五六七八九';
  const faces = {};
  for (let i = 1; i <= 9; i++) {
    faces['c' + i] = corner(i, INK) + han(NUM[i - 1], 35, 37, 27, BLUE) + han('萬', 33, 70, 32, RED);
    faces['d' + i] = corner(i, INK) + (i === 1 ? bigDot() : DOTS[i].map(a => dot(...a)).join(''));
    faces['b' + i] = corner(i, INK) + (i === 1 ? bird() : i === 8 ? eight() : i === 9 ? nine() : BAM[i].map(a => stick(...a)).join(''));
  }
  [['E', '東'], ['S', '南'], ['W', '西'], ['N', '北']].forEach(([l, h]) => { faces['w' + l] = corner(l, INK) + han(h, 32, 62, 43, INK); });
  faces.gR = han('中', 30, 58, 50, RED);
  faces.gG = han('發', 30, 57, 48, GREEN);
  faces.gW = `<rect x="11" y="13" width="38" height="52" rx="4" fill="none" stroke="${BLUE}" stroke-width="5"/><rect x="18" y="20" width="24" height="38" rx="2" fill="none" stroke="${BLUE}" stroke-width="2"/>`;
  Object.assign(faces, ART);

  const SUIT = { c: 'Character', b: 'Bamboo', d: 'Dot' };
  const NAMES = {
    wE: 'East Wind', wS: 'South Wind', wW: 'West Wind', wN: 'North Wind', gR: 'Red Dragon', gG: 'Green Dragon', gW: 'White Dragon',
    f1: 'Plum flower', f2: 'Orchid flower', f3: 'Chrysanthemum flower', f4: 'Peony flower',
    s1: 'Spring season', s2: 'Summer season', s3: 'Autumn season', s4: 'Winter season',
  };
  const el = document.createElement('div');
  el.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(faces).map(([k, v]) => `<symbol id="f-${k}" viewBox="1 2 58 75">${v}</symbol>`).join('')}</defs></svg>`;
  document.body.prepend(el.firstChild);
  window.Faces = {
    all: Object.keys(faces),
    name: f => NAMES[f] || `${f[1]} ${SUIT[f[0]]}`,
    svg: f => `<svg viewBox="0 0 60 78" aria-hidden="true"><use href="#f-${f}"/></svg>`,
  };
})();
