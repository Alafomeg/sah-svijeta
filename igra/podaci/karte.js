// Popis svih karata. Nova karta se dodaje ovdje, pa se pokrene "npm run razmjestaj".
import { SVIJET2, NARODI2 } from './svijet2.js';
import { SVIJET7, NARODI7 } from './svijet7.js';
import { SVIJET12, NARODI12 } from './svijet12.js';
import { SVIJET3, NARODI3, SVIJET4, NARODI4, SVIJET5, NARODI5, SVIJET9, NARODI9, STARO3, NARODI_STARO3, STARO5, NARODI_STARO5, STARO7, NARODI_STARO7 } from './novisvjetovi.js';
import { RAZMJESTAJ } from './razmjestaj.js';
import { SVJETOVI } from './svjetovi.js';
import { uredi } from './pomocno.js';

// igraca: za koliko je igrača karta. redoslijed: ako igrača ima manje nego naroda,
// igraju prvi narodi s ovog popisa, tako da budu raspoređeni po cijeloj karti.
// bezAmerika: druga karta za isti broj igrača, bez Sijuksa, Maja i Inka.
export const IZVORNE_KARTE = {
  svijet2: { naziv: 'Mali svijet', igraca: [2, 2], karta: SVIJET2, narodi: NARODI2, redoslijed: ['Maje', 'Kina'], razmjestaj: RAZMJESTAJ.svijet2 },
  svijet3: { naziv: 'Svijet za 3 igrača', igraca: [3, 3], karta: SVIJET3, narodi: NARODI3, redoslijed: ['Maje', 'Kina', 'Egipat', 'Inke'], razmjestaj: RAZMJESTAJ.svijet3 },
  svijet4: { naziv: 'Svijet za 4 igrača', igraca: [4, 4], karta: SVIJET4, narodi: NARODI4, redoslijed: ['Maje', 'Kina', 'Rim', 'Inke', 'Indija'], razmjestaj: RAZMJESTAJ.svijet4 },
  svijet5: { naziv: 'Svijet za 5 igrača', igraca: [5, 5], karta: SVIJET5, narodi: NARODI5, redoslijed: ['Sijuksi', 'Mongoli', 'Egipat', 'Polinežani', 'Inke', 'Rim'], razmjestaj: RAZMJESTAJ.svijet5 },
  svijet7: { naziv: 'Srednji svijet', igraca: [6, 7], karta: SVIJET7, narodi: NARODI7, redoslijed: ['Sijuksi', 'Kina', 'Egipat', 'Polinežani', 'Inke', 'Indija', 'Rim'], razmjestaj: RAZMJESTAJ.svijet7 },
  svijet9: { naziv: 'Prošireni svijet', igraca: [8, 9], karta: SVIJET9, narodi: NARODI9, redoslijed: ['Sijuksi', 'Kina', 'Egipat', 'Polinežani', 'Inke', 'Vikinzi', 'Mongoli', 'Indija', 'Perzija', 'Rim'], razmjestaj: RAZMJESTAJ.svijet9 },
  svijet12: { naziv: 'Veliki svijet', igraca: [10, 12], karta: SVIJET12, narodi: NARODI12, redoslijed: ['Sijuksi', 'Kina', 'Egipat', 'Polinežani', 'Inke', 'Rim', 'Mongoli', 'Indija', 'Maje', 'Vikinzi', 'Perzija', 'Mali'], razmjestaj: RAZMJESTAJ.svijet12 },
  staro3: { naziv: 'Mali svijet bez Amerika', bezAmerika: true, igraca: [2, 3], karta: STARO3, narodi: NARODI_STARO3, redoslijed: ['Rim', 'Kina', 'Egipat', 'Polinežani', 'Indija'], razmjestaj: RAZMJESTAJ.staro3 },
  staro5: { naziv: 'Svijet za 4-5 igrača bez Amerika', bezAmerika: true, igraca: [4, 5], karta: STARO5, narodi: NARODI_STARO5, redoslijed: ['Rim', 'Kina', 'Egipat', 'Polinežani', 'Mongoli', 'Indija', 'Perzija'], razmjestaj: RAZMJESTAJ.staro5 },
  staro7: { naziv: 'Srednji svijet bez Amerika', bezAmerika: true, igraca: [6, 7], karta: STARO7, narodi: NARODI_STARO7, redoslijed: ['Rim', 'Kina', 'Egipat', 'Polinežani', 'Mongoli', 'Vikinzi', 'Indija', 'Mali', 'Perzija'], razmjestaj: RAZMJESTAJ.staro7 },
};
// Karte kakve su u igri: izvorne, osim onih koje su promijenjene u editoru karata.
export const KARTE = Object.fromEntries(Object.entries(IZVORNE_KARTE).map(([id, k]) => [id, SVJETOVI[id] ? uredi(k, SVJETOVI[id]) : k]));
export const NAJMANJE_IGRACA = 2;
export const NAJVISE_IGRACA = 12;

const AMERIKA = ['Sijuksi', 'Maje', 'Inke'];

// Vrste karte koje se mogu odabrati prije igre.
export const VRSTE_KARTE = {
  auto: 'Automatski',
  svijet: 'Cijeli svijet',
  bez: 'Bez Amerika',
  velika: 'Najveća, svih 12 naroda',
};
const zaBroj = (broj, bez) => Object.values(KARTE).find((k) => !!k.bezAmerika === bez && broj >= k.igraca[0] && broj <= k.igraca[1]);

// Koje vrste imaju smisla za ovaj broj igrača.
export function vrsteZa(broj) {
  if (!zaBroj(broj, false) || zaBroj(broj, false) === KARTE.svijet12) return [];
  return zaBroj(broj, true) ? ['auto', 'svijet', 'bez', 'velika'] : ['svijet', 'velika'];
}

// Karta za broj igrača. Automatski: Amerike su na karti samo ako je netko odabrao njihov narod.
export function kartaZa(broj, vrsta = 'auto', odabrani = []) {
  const svijet = zaBroj(broj, false);
  if (!svijet) throw new Error('Igra je za 2 do 12 igrača.');
  if (vrsta === 'velika') return KARTE.svijet12;
  const bez = zaBroj(broj, true);
  if (!bez || vrsta === 'svijet') return svijet;
  if (vrsta === 'bez') return bez;
  return odabrani.some((ime) => AMERIKA.includes(ime) && svijet.redoslijed.includes(ime)) ? svijet : bez;
}

// Narodi koji se nude; kod automatske karte to su narodi s obje karte.
export function ponudjeniNarodi(broj, vrsta) {
  const svi = vrsta === 'auto' ? [...kartaZa(broj, 'svijet').narodi, ...kartaZa(broj, 'bez').narodi] : kartaZa(broj, vrsta).narodi;
  return svi.filter((n, i) => svi.findIndex((x) => x.ime === n.ime) === i);
}

// Može li se narod odabrati, a da nikome drugom izbor ne ispadne s karte?
export function mozeOdabrati(broj, vrsta, tudji, narod) {
  const nova = kartaZa(broj, vrsta, [...tudji, narod]).redoslijed;
  const sada = kartaZa(broj, vrsta, tudji).redoslijed;
  return nova.includes(narod) && tudji.every((ime) => !sada.includes(ime) || nova.includes(ime));
}

// Karta i narodi za zadani broj igrača. Odabrani narodi (imena) sigurno igraju,
// a ostatak se popunjava po redoslijedu karte.
export function postavaZa(broj, odabrani = [], vrsta = 'auto') {
  const k = kartaZa(broj, vrsta, odabrani);
  const imena = [...new Set([...odabrani, ...k.redoslijed])].filter((ime) => k.redoslijed.includes(ime));
  return sastavi(k.karta.id, imena.slice(0, broj).map((ime) => k.narodi.findIndex((n) => n.ime === ime)));
}

// indeksi[i] je narod koji vodi igrač i.
export function sastavi(id, indeksi, karte = KARTE) {
  const k = karte[id];
  return {
    id,
    indeksi,
    naziv: k.naziv,
    karta: k.karta,
    narodi: indeksi.map((n) => k.narodi[n]),
    razmjestaj: (k.razmjestaj ?? []).filter((f) => indeksi.includes(f.igrac)).map((f) => ({ ...f, igrac: indeksi.indexOf(f.igrac) })),
  };
}
