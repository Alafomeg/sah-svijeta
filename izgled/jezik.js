// Jezik igre. Tekstovi su u kodu napisani na hrvatskom, a prijevod je u tekstovi/en.js.
//   t`Krug ${broj}`   prevodi tekst napisan u kodu (ključ prijevoda je 'Krug {0}')
//   prevedi(tekst)    prevodi gotov tekst: imena naroda i figura, poruke servera
import en from './tekstovi/en.js';
import { SVE_DRZAVE } from '../igra/podaci/drzave.js';

// Države dodane u editoru nose engleski naziv u svojoj datoteci.
for (const d of Object.values(SVE_DRZAVE)) if (d.imeEn || !Object.hasOwn(en, d.ime)) en[d.ime] = d.imeEn ?? d.ime;

export const JEZICI = { en: 'English', hr: 'Hrvatski' };
const SPREMISTE = 'sah-svijeta-jezik';
let jezik = 'en';
if (typeof document !== 'undefined') {
  try {
    const x = localStorage.getItem(SPREMISTE);
    if (Object.hasOwn(JEZICI, x ?? '')) jezik = x;
  } catch { /* bez spremanja igra je na engleskom */ }
}
const slusaci = [];

export const trenutniJezik = () => jezik;
export const prevedi = (tekst) => (jezik === 'en' ? en[tekst] ?? tekst : tekst);
export function t(dijelovi, ...vrijednosti) {
  const kljuc = dijelovi.reduce((a, d, i) => `${a}{${i - 1}}${d}`);
  return prevedi(kljuc).replace(/\{(\d)\}/g, (_, i) => vrijednosti[i]);
}
export const priPromjeniJezika = (radnja) => slusaci.push(radnja);

export function postaviJezik(novi) {
  jezik = novi;
  if (typeof document === 'undefined') return;
  try { localStorage.setItem(SPREMISTE, novi); } catch { /* izbor vrijedi do zatvaranja */ }
  prevediStranicu();
  for (const radnja of slusaci) radnja();
}

// Stalni tekstovi u index.html: data-tekst je natpis, a data-oznaka opis za čitač zaslona.
export function prevediStranicu() {
  document.documentElement.lang = jezik;
  for (const x of document.querySelectorAll('[data-tekst]')) x.textContent = prevedi(x.dataset.tekst);
  for (const x of document.querySelectorAll('[data-oznaka]')) x.setAttribute('aria-label', prevedi(x.dataset.oznaka));
}
