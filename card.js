// The card: original hands in the American style (not the National Mah Jongg League's card).
//
// Each hand is a list of groups adding up to 14 tiles.
//   1-9 numbers, F flower, N E W S winds, D the dragon that goes with a suit, 0 = Soap (white dragon)
//   a b c after a group = three different suits (any suits)
//   mixed groups such as 2468a or NEWS are single tiles
// slide: numbers may all move up together. closed: must stay concealed until mahjong.
(function (root) {
  const slide = true, closed = true;
  root.CARD = [
    { name: '2026', pl: 'Rok 2026', hands: [
      { h: 'FFFF 2026a 222b 666b', v: 25 },
      { h: 'FF 2222a 0000 6666a', v: 25 },
      { h: 'FFFFFF 2026a 2026b', v: 40 },
    ] },
    { name: 'Evens', pl: 'Parzyste', hands: [
      { h: '22a 44a 666a 888a DDDDa', v: 25 },
      { h: 'FF 2222a 44b 66b 8888a', v: 25 },
      { h: '2222a 4444b 6666a 88b', v: 25 },
      { h: '22a 444a 44b 666b 8888c', v: 25 },
      { h: 'FFFF 2468a 222b 888b', v: 30 },
      { h: '222a 444a 666b 888b DDc', v: 30, closed },
    ] },
    { name: 'Odds', pl: 'Nieparzyste', hands: [
      { h: '11a 333a 5555a 777a 99a', v: 25 },
      { h: '1111a 33b 55b 77b 9999a', v: 25 },
      { h: '111a 33a 5555b 77c 999c', v: 25 },
      { h: 'FF 111a 99a 111b 9999b', v: 25 },
      { h: '111a 333a 555b 777b 99c', v: 30, closed },
    ] },
    { name: '3 6 9', pl: '3 6 9', hands: [
      { h: '333a 666a 6666b 9999b', v: 25 },
      { h: 'FF 3333a 66b 99b 3333c', v: 25 },
      { h: '33a 66a 99a 3333b 9999c', v: 25 },
      { h: 'FFFF 369a 666b 9999c', v: 30 },
      { h: 'FF 333a 666b 999c DDDc', v: 30, closed },
    ] },
    { name: 'Runs', pl: 'Kolejne liczby', hands: [
      { h: '11a 222a 3333a 444a 55a', v: 25, slide },
      { h: '111a 2222a 333a DDDDa', v: 25, slide },
      { h: 'FF 1111a 2222b 3333c', v: 25, slide },
      { h: '1111a 22b 33b 44b 5555a', v: 25, slide },
      { h: '11a 22a 333b 444b 5555c', v: 25, slide },
      { h: 'FFFF 1234a 555b 666b', v: 30, slide },
      { h: '111a 222a 333b 444b DDc', v: 30, slide, closed },
    ] },
    { name: 'Same number', pl: 'Ta sama liczba', hands: [
      { h: 'FF 1111a 1111b 1111c', v: 25, slide },
      { h: 'FFFF 111a 1111b 111c', v: 25, slide },
      { h: '1111a DDDa 1111b DDDb', v: 25, slide },
      { h: 'FF 11a 111b 111c DDDDa', v: 30, slide },
    ] },
    { name: 'Winds and Dragons', pl: 'Wiatry i smoki', hands: [
      { h: 'FF NNNN EE WW SSSS', v: 25 },
      { h: 'FFFF NN EEE WWW SS', v: 25 },
      { h: 'FF DDDDa DDDDb DDDDc', v: 25 },
      { h: 'NEWS DDDa DDDb DDDDc', v: 25 },
      { h: 'NNNN SSSS 11a 22a 33a', v: 25, slide },
      { h: 'EEEE WWWW 11a 11b 11c', v: 25, slide },
      { h: 'FF NEWS 1111a DDDDa', v: 30, slide },
      { h: 'FF NNN EEE WWW SSS', v: 30, closed },
    ] },
    { name: 'Quints', pl: 'Piątki', hands: [
      { h: '11111a 2222b 33333a', v: 40, slide },
      { h: '11111a 1111b 11111c', v: 40, slide },
      { h: 'FFFFF DDDDa 11111b', v: 40, slide },
      { h: '333a 666a 999a DDDDDa', v: 40 },
      { h: 'FFFF 13579a 99999b', v: 45 },
    ] },
    { name: 'Singles and Pairs', pl: 'Pojedyncze i pary', hands: [
      { h: '11a 22a 33a 44a 55a 66a 77a', v: 50, slide, closed },
      { h: 'FF 11a 22a 33a 11b 22b 33b', v: 50, slide, closed },
      { h: 'FF 33a 66a 99a 33b 66b 99b', v: 50, closed },
      { h: 'NN EE WW SS DDa DDb DDc', v: 50, closed },
      { h: 'FF 2468a 2468b 2468c', v: 50, closed },
      { h: 'FF 13579a 13579b 11c', v: 50, closed },
    ] },
  ];
  if (typeof module !== 'undefined') module.exports = root.CARD;
})(typeof window !== 'undefined' ? window : globalThis);
