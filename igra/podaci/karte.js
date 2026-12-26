// Popis svih karata. Nova karta se dodaje ovdje, pa se pokrene "npm run razmjestaj".
import { SVIJET2, NARODI2 } from './svijet2.js';
import { SVIJET7, NARODI7 } from './svijet7.js';
import { SVIJET12, NARODI12 } from './svijet12.js';
import { RAZMJESTAJ } from './razmjestaj.js';

// igraca: za koliko je igrača karta. redoslijed: ako igrača ima manje nego naroda,
// igraju prvi narodi s ovog popisa, tako da budu raspoređeni po cijeloj karti.
export const KARTE = {
  svijet2: { naziv: 'Mali svijet', igraca: [2, 2], karta: SVIJET2, narodi: NARODI2, redoslijed: ['Maje', 'Kina'], razmjestaj: RAZMJESTAJ.svijet2 },
  svijet7: { naziv: 'Srednji svijet', igraca: [3, 7], karta: SVIJET7, narodi: NARODI7, redoslijed: ['Sijuksi', 'Kina', 'Egipat', 'Polinežani', 'Inke', 'Indija', 'Rim'], razmjestaj: RAZMJESTAJ.svijet7 },
  svijet12: { naziv: 'Veliki svijet', igraca: [8, 12], karta: SVIJET12, narodi: NARODI12, redoslijed: ['Sijuksi', 'Kina', 'Egipat', 'Polinežani', 'Inke', 'Rim', 'Mongoli', 'Indija', 'Maje', 'Vikinzi', 'Perzija', 'Mali'], razmjestaj: RAZMJESTAJ.svijet12 },
};
export const NAJMANJE_IGRACA = 2;
export const NAJVISE_IGRACA = 12;

// Karta i narodi za zadani broj igrača. Odabrani narodi (imena) sigurno igraju,
// a ostatak se popunjava po redoslijedu karte.
export function postavaZa(broj, odabrani = []) {
  const [id, k] = Object.entries(KARTE).find(([, x]) => broj >= x.igraca[0] && broj <= x.igraca[1]) ?? [];
  if (!id) throw new Error('Igra je za 2 do 12 igrača.');
  const imena = [...new Set([...odabrani, ...k.redoslijed])].filter((ime) => k.redoslijed.includes(ime));
  return sastavi(id, imena.slice(0, broj).map((ime) => k.narodi.findIndex((n) => n.ime === ime)));
}

// indeksi[i] je narod koji vodi igrač i.
export function sastavi(id, indeksi) {
  const k = KARTE[id];
  return {
    id,
    indeksi,
    naziv: k.naziv,
    karta: k.karta,
    narodi: indeksi.map((n) => k.narodi[n]),
    razmjestaj: (k.razmjestaj ?? []).filter((f) => indeksi.includes(f.igrac)).map((f) => ({ ...f, igrac: indeksi.indexOf(f.igrac) })),
  };
}
