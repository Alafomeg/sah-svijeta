// K = kopno, M = more, . = izvan karte. Kralj i figure su na polju [red odozgo, stupac slijeva], brojeći od 1.
// Ovu datoteku zapisuje editor karata (npm run editor).
export default {
  id: 'bih',
  ime: 'Bosna i Hercegovina',
  boja: '#1f4fa3',
  kralj: [3, 3],
  vojska: { D: 1, T: 1, L: 3, S: 4, P: 5 },
  karta: [
    'KKKK',
    'KKKK',
    'KKKK',
    'KKKK',
    'MKKK',
  ],
  figure: [
    ['K', 3, 3],
    ['P', 3, 1],
    ['P', 2, 1],
    ['P', 4, 1],
    ['P', 4, 4],
    ['P', 1, 2],
    ['S', 4, 2],
    ['S', 1, 4],
    ['S', 4, 3],
    ['S', 1, 3],
    ['L', 2, 2],
    ['L', 3, 4],
    ['L', 2, 4],
    ['T', 3, 2],
    ['D', 2, 3],
  ],
};
