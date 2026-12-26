// Turns the coach's finding into a short tip, in English and then Polish.
(function () {
  // Polish counts: 1 znak, 2-4 znaki, 5+ znaków
  const count = (n, one, few, many) => `${n} ${n === 1 ? one : n < 5 ? few : many}`;
  const POLISH = {
    wE: 'wiatr wschodni', wS: 'wiatr południowy', wW: 'wiatr zachodni', wN: 'wiatr północny',
    gR: 'czerwony smok', gG: 'zielony smok', gW: 'biały smok',
  };
  function names(f) {
    const n = +f[1];
    if (f[0] === 'f') return ['flowers', 'kwiaty'];
    if (f[0] === 's') return ['seasons', 'pory roku'];
    if (f[0] === 'c') return [`${n} Character${n > 1 ? 's' : ''}`, count(n, 'znak', 'znaki', 'znaków')];
    if (f[0] === 'b') return [window.Faces.name(f), count(n, 'bambus', 'bambusy', 'bambusów')];
    if (f[0] === 'd') return [`${n} Dot${n > 1 ? 's' : ''}`, count(n, 'kropka', 'kropki', 'kropek')];
    return [window.Faces.name(f), POLISH[f]];
  }
  const WHY = {
    trap: () => ['Now the last two of the tiles you matched are one above the other, so they can never be paired.',
      'Dwie ostatnie kostki takie jak Twoja para leżą teraz jedna nad drugą, więc nie da się ich połączyć w parę.'],
    opens: ([a, b]) => [`That opens ${a} new ${a === 1 ? 'tile' : 'tiles'}. Your move opened ${b || 'none'}.`,
      `To odblokowuje nowe kostki: ${a}. ${b ? `Twój ruch: ${b}.` : 'Twój ruch nie odblokował żadnej.'}`],
    tall: () => ['It takes a tile off a taller pile. Tall piles are hard to clear at the end.',
      'To zdejmuje kostkę z wyższego stosu. Wysokie stosy trudno rozebrać pod koniec gry.'],
    safe: () => ['Those are the last two of their kind, so taking them is always safe.',
      'To dwie ostatnie takie kostki, więc zawsze można je bezpiecznie wziąć.'],
    holds: (_, [a, b]) => [`Those two are holding back ${a} other ${a === 1 ? 'tile' : 'tiles'}. Yours held back ${b || 'none'}.`,
      `Ta para blokuje inne kostki: ${a}. ${b ? `Twoja blokowała: ${b}.` : 'Twoja nie blokowała żadnej.'}`],
    odds: () => ['It gives you a better chance of clearing the whole board.',
      'To daje większą szansę na ukończenie całej planszy.'],
  };
  window.tipHTML = (t, face) => {
    const [en, pl] = names(face), why = WHY[t.why](t.opens, t.held);
    const what = t.sameKind
      ? [`You had ${t.choices} of these to choose from. A different two were better.`, `Do wyboru były ${t.choices} takie kostki. Lepiej było wziąć inne dwie.`]
      : [`Better to take this pair first: ${en}.`, `Lepiej najpierw wziąć tę parę: ${pl}.`];
    return `<div class="advice"><div class="tile">${window.Faces.svg(face)}</div><div><p>${what[0]} ${why[0]}</p><p lang="pl">${what[1]} ${why[1]}</p></div></div>`;
  };
})();
