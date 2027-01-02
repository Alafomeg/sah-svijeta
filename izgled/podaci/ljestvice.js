// Odakle ljestvice dobivaju podatke. Početni zaslon zna samo za nationWar() i worldWar(),
// pa se ovdje kasnije umjesto probnih podataka može pitati server.
// Oba vraćaju poredane retke: { id, ime, elo, nacija, velicina }.
import { KARTE } from '../../igra/podaci/karte.js';
import { DRZAVE as SVE_DRZAVE } from '../../igra/podaci/drzave.js';
import { PROBNI_IGRACI } from './probni-igraci.js';

export const NACIJE = KARTE.svijet12.narodi.map((n) => n.ime);
export const DRZAVE = Object.values(SVE_DRZAVE).map((d) => d.ime);
export const VELICINE = { mala: 'Mala', srednja: 'Srednja', velika: 'Velika' };
// Mala karta je do 5 igrača, srednja do 9, a velika za 10 i više.
export const velicinaKarte = (id) => (KARTE[id].igraca[1] <= 5 ? 'mala' : KARTE[id].igraca[1] <= 9 ? 'srednja' : 'velika');

const poElu = (a, b) => b.elo - a.elo || a.ime.localeCompare(b.ime, 'en', { numeric: true });

// poredak: 'ukupno', 'classic' ili ime države. Tko to nije igrao, nije na popisu.
export function poredajNationWar(igraci, poredak = 'ukupno') {
  return igraci.map(({ id, ime, nationWar, classic }) => ({
    id, ime,
    elo: poredak === 'ukupno' ? nationWar.ukupno : poredak === 'classic' ? classic : nationWar.nacije[poredak],
    nacija: Object.entries(nationWar.nacije).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  })).filter((x) => x.elo != null).sort(poElu);
}

// Bez filtra vrijedi ukupni rejting, a s filtrom najbolji rejting koji mu odgovara.
// nacija i velicina su ono u čemu je igrač najbolji među prikazanim rezultatima.
export function poredajWorldWar(igraci, { nacija = '', velicina = '' } = {}) {
  return igraci.flatMap(({ id, ime, worldWar }) => {
    const najbolji = worldWar.rezultati
      .filter(([n, v]) => (!nacija || n === nacija) && (!velicina || v === velicina))
      .sort((a, b) => b[2] - a[2])[0];
    if (!najbolji) return [];
    return [{ id, ime, elo: nacija || velicina ? najbolji[2] : worldWar.ukupno, nacija: najbolji[0], velicina: najbolji[1] }];
  }).sort(poElu);
}

export const nationWar = async (poredak) => poredajNationWar(PROBNI_IGRACI, poredak);
export const worldWar = async (filtri) => poredajWorldWar(PROBNI_IGRACI, filtri);
