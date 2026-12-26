// Popis svih figura. Želiš li promijeniti vrijednost ili dodati figuru, kreni odavde.
//
// kretanje:
//   klizi   - ide u zadanim smjerovima, najviše "domet" polja, dok ne naiđe na figuru
//   skok    - "ravno" polja naprijed i 1 bočno, preskače figure
//   preko   - ide ravno, ali mora preskočiti točno jednu figuru
//   svako2  - staje na svako drugo polje, preskače figure
//   pjesak  - posebna pravila u pravila.js
//
// naKopnu / naMoru: u što se figura pretvori kad stane na kopno ili na more.
// Figura s oznakom naKopnu staje na prvom kopnenom polju.

const RAVNO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIJAGONALNO = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const SVE = [...RAVNO, ...DIJAGONALNO];

export const FIGURE = {
  K: { ime: 'kralj', opis: 'Jedno polje u svim smjerovima. Jedini smije igrati dva puta zaredom.', bodovi: 0, kretanje: 'klizi', smjerovi: SVE, domet: 1 },
  D: { ime: 'dama', opis: 'Ravno i dijagonalno, koliko god želi.', bodovi: 9, kretanje: 'klizi', smjerovi: SVE, domet: Infinity },
  T: { ime: 'top', opis: 'Ravno, koliko god želi.', bodovi: 5, kretanje: 'klizi', smjerovi: RAVNO, domet: Infinity },
  O: { ime: 'kočija', opis: 'Ravno, ali mora preskočiti točno jednu figuru.', bodovi: 4, kretanje: 'preko', smjerovi: RAVNO },
  L: { ime: 'lovac', opis: 'Dijagonalno, koliko god želi.', bodovi: 3, kretanje: 'klizi', smjerovi: DIJAGONALNO, domet: Infinity },
  S: { ime: 'skakač', opis: 'Slovo L: 2 polja ravno i 1 bočno. Preskače figure.', bodovi: 3, kretanje: 'skok', ravno: 2 },
  N: { ime: 'slon', opis: '3 polja ravno i 1 bočno. Preskače figure.', bodovi: 3, kretanje: 'skok', ravno: 3 },
  E: { ime: 'deva', opis: 'Ravno, na svako drugo polje. Preskače figure.', bodovi: 3, kretanje: 'svako2', smjerovi: RAVNO },
  G: { ime: 'stražar', opis: 'Jedno polje ravno. Kad uđe u more, postaje brod.', bodovi: 2, kretanje: 'klizi', smjerovi: RAVNO, domet: 1, naMoru: 'B' },
  B: { ime: 'brod', opis: 'Po moru kao dama. Na kopnu staje na prvom polju i postaje stražar.', bodovi: 2, kretanje: 'klizi', smjerovi: SVE, domet: Infinity, naKopnu: 'G' },
  P: { ime: 'pješak', opis: 'Jedno polje ravno, dalje od svojeg kralja (dva ako stoji uz njega). Uzima dijagonalno.', bodovi: 1, kretanje: 'pjesak' },
};

// Kralj naroda s oznakom kraljSkace (Mongoli).
export const KRALJ_NA_KONJU = { ...FIGURE.S, ime: 'kralj', opis: 'Kreće se kao skakač: 2 polja ravno i 1 bočno, preskače figure. Smije igrati dva puta zaredom.', bodovi: 0 };

// U što se pješak na kopnu može promovirati. Na moru uvijek postaje brod.
export const PROMOCIJE = ['D', 'T', 'O', 'L', 'S', 'N', 'E', 'G'];
export { RAVNO, DIJAGONALNO };
