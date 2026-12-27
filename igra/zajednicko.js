// Stvari koje trebaju i pregledniku i serveru, a nisu pravila igre.
import { FIGURE } from './podaci/figure.js';
import { dopusteniPotezi, figuraNa } from './pravila.js';

// Koliko sekundi za potez igrači smiju upisati.
export const NAJMANJE_SEKUNDI = 10;
export const NAJVISE_SEKUNDI = 600;
export const valjaneSekunde = (n) => Number.isInteger(n) && n >= NAJMANJE_SEKUNDI && n <= NAJVISE_SEKUNDI;
export const PORUKA_SEKUNDE = `Vrijeme za potez mora biti od ${NAJMANJE_SEKUNDI} do ${NAJVISE_SEKUNDI} sekundi.`;

// Koliko milisekundi traje prikaz jednog događaja i cijelog kruga.
export const brzinaPrikaza = (broj) => (broj > 8 ? 380 : 650);
export const trajanjePrikaza = (dogadaji) => dogadaji.length * brzinaPrikaza(dogadaji.length) + 500;

// Jednostavno računalo: najradije uzima najvrjedniju figuru, inače igra nasumično.
export function potezRacunala(s, i) {
  const vrijednost = (p) => {
    const m = figuraNa(s, p.na.r, p.na.c);
    return m ? (m.tip === 'K' ? 100 : FIGURE[m.tip].bodovi) : 0;
  };
  return dopusteniPotezi(s, i).map((p) => ({ p, v: vrijednost(p) + Math.random() })).sort((a, b) => b.v - a.v)[0]?.p ?? null;
}
