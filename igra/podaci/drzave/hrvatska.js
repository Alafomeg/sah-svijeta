// K = kopno, M = more, . = izvan karte. Kralj i figure su na polju [red odozgo, stupac slijeva], brojeći od 1.
// Ovu datoteku zapisuje editor karata (npm run editor).
export default {
  id: 'hrvatska',
  ime: 'Hrvatska',
  boja: '#b3202c',
  kralj: [2, 3],
  vojska: { D: 1, T: 2, L: 1, S: 1, G: 3, B: 3, P: 3 },
  karta: [
    '..KKK',
    'KKKKK',
    'KMK..',
    'MKMK.',
    'MMKMK',
  ],
  figure: [
    ['K', 2, 3],
    ['P', 1, 5],
    ['S', 1, 4],
    ['L', 2, 4],
    ['T', 2, 5],
    ['T', 4, 4],
    ['D', 1, 3],
    ['B', 3, 2],
    ['B', 4, 3],
    ['B', 4, 1],
    ['P', 4, 2],
    ['G', 2, 2],
    ['G', 5, 5],
    ['P', 5, 3],
    ['G', 3, 1],
  ],
};
