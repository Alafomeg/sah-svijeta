// K = kopno, M = more, . = izvan karte. Kralj i figure su na polju [red odozgo, stupac slijeva], brojeći od 1.
// Ovu datoteku zapisuje editor karata (npm run editor).
export default {
  id: 'kuba',
  ime: 'Kuba',
  imeEn: 'Cuba',
  boja: '#1e8054',
  kralj: null,
  vojska: {  },
  karta: [
    '.MMMMMMMMM..........',
    'MMKKKKKKKMMM........',
    'MKKMMKKKKKKMMM......',
    'MMMMMMMMKKKKKMMM....',
    '.......MMMMKKKKMMM..',
    '..........MMKKKKKMMM',
    '...........MMMKKKKKM',
    '.............MMMMMMM',
  ],
  figure: [
  ],
};
