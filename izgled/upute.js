// Prozor s pravilima (tekst je u mapi tekstovi) i slike kretanja figura za početni izbornik.
// Dopuštena polja računa isti kod kao i u igri, pa slike uvijek odgovaraju pravilima.
import { FIGURE, KRALJ_NA_KONJU } from '../igra/podaci/figure.js';
import { doseg, KRUGOVA_DO_REMIJA, SEKUNDI_PO_KRUGU } from '../igra/pravila.js';
import { NAJMANJE_SEKUNDI, NAJVISE_SEKUNDI } from '../igra/zajednicko.js';
import { P, figuraSvg } from './ploca.js';
import { BOJE as BOJE_PLOCE } from './tema-ploce.js';
import { t, prevedi, trenutniJezik } from './jezik.js';
import pravilaHr from './tekstovi/pravila-hr.js';
import pravilaEn from './tekstovi/pravila-en.js';
import nationHr from './tekstovi/nation-hr.js';
import nationEn from './tekstovi/nation-en.js';
import sahHr from './tekstovi/sah-hr.js';
import sahEn from './tekstovi/sah-en.js';

const BOJE = [{ boja: BOJE_PLOCE.moja }, { boja: BOJE_PLOCE.protivnicka }]; // moja i protivnička vojska
const boje = (tip) => [{ ...BOJE[0], kraljSkace: tip === 'kraljNaKonju' }, BOJE[1]];
const KOPNO = Array(7).fill('#######');

// Posebni primjeri; ostale figure stoje same na sredini kopna.
const PRIMJERI = {
  O: { ostale: [{ tip: 'P', igrac: 1, r: 3, c: 4 }, { tip: 'P', igrac: 0, r: 1, c: 3 }] },
  B: { teren: ['~~~~~~~', '~~~~~~~', '~##~~~~', '~##~~~~', '~~~~~~~', '~~~~###', '~~~~###'] },
  G: { teren: KOPNO.map(() => '####~~~') },
  P: { ostale: [{ tip: 'K', igrac: 0, r: 4, c: 3 }, { tip: 'S', igrac: 1, r: 2, c: 4 }] },
};
export const DODATAK = {
  O: 'Ovdje preskače po jednog pješaka na dvije strane. Staje bilo gdje iza njega.',
  G: 'Ovdje desno od njega počinje more.',
  P: 'Ovdje stoji uz kralja i može uzeti skakača. U stranu može samo dva polja, jer se s jednim ne bi udaljio od kralja.',
};

export function primjerKretanja(tip) {
  const { teren = KOPNO, ostale = [] } = PRIMJERI[tip] ?? {};
  const kraljSkace = tip === 'kraljNaKonju';
  const f = { id: 0, tip: kraljSkace ? 'K' : tip, igrac: 0, r: 3, c: 3 };
  const s = { igraci: [{ kraljSkace }, {}], sirina: 7, visina: 7, teren, sunce: { r: -9, c: -9 }, figure: [f, ...ostale.map((x, i) => ({ id: i + 1, ...x }))] };
  return { s, polja: doseg(s, f) };
}

function slika(tip) {
  const { s, polja } = primjerKretanja(tip);
  const ploca = s.teren.flatMap((red, r) => [...red].map((x, c) => `<rect x="${c * P}" y="${r * P}" width="${P}" height="${P}" fill="${x === '#' ? BOJE_PLOCE.kopno[(r + c) % 2] : BOJE_PLOCE.more[(r + c) % 2]}"/>`)).join('');
  const oznake = polja.map(({ r, c }) => {
    const uzima = s.figure.some((f) => f.r === r && f.c === c);
    return `<circle class="${uzima ? 'meta' : 'cilj'}" cx="${c * P + P / 2}" cy="${r * P + P / 2}" r="${uzima ? 25 : 11}"/>`;
  }).join('');
  const figure = s.figure.map((f) => `<g transform="translate(${f.c * P} ${f.r * P})">${figuraSvg(f, boje(tip))}</g>`).join('');
  return `<svg viewBox="0 0 ${7 * P} ${7 * P}" aria-hidden="true">${ploca}${figure}${oznake}</svg>`;
}

// Sve figure, a odmah iza kralja i mongolski kralj.
function popisFigura() {
  const [kralj, ...ostale] = Object.entries(FIGURE);
  return [kralj, ['kraljNaKonju', { ...KRALJ_NA_KONJU, ime: 'mongolski kralj' }], ...ostale];
}

const naslov = (tekst) => `<h2 tabindex="-1" autofocus>${tekst}</h2>`;
const natrag = () => `<div class="dno"><button class="glavni" data-vrijednost="natrag">${t`Natrag`}</button></div>`;

export const uputeFigure = () => `${naslov(t`Kretanje figura`)}
  <p class="tiho">${t`Zelena je tvoja figura, a crvena protivnička. Žuta točka je polje na koje figura može, a crveni krug figura koju može uzeti. „Ravno“ znači gore, dolje, lijevo ili desno.`}</p>
  <ul class="upute-figure">${popisFigura().map(([tip, f]) => [tip, f, prevedi(f.ime)]).map(([tip, f, ime]) => `<li>${slika(tip)}<div><h3><svg class="znak" viewBox="0 0 56 56" aria-hidden="true">${figuraSvg({ tip: tip === 'kraljNaKonju' ? 'K' : tip, igrac: 0 }, boje(tip))}</svg>${ime[0].toUpperCase() + ime.slice(1)}</h3><p>${prevedi(f.opis)} ${prevedi(DODATAK[tip] ?? '')}</p></div></li>`).join('')}</ul>
  <p>${t`Figure ne prelaze s istočnog ruba karte na zapadni ni obrnuto.`}</p>${natrag()}`;

export const uputePravila = () => naslov(t`Pravila igre World War`)
  + (trenutniJezik() === 'hr' ? pravilaHr : pravilaEn)({ sekundi: SEKUNDI_PO_KRUGU, najmanje: NAJMANJE_SEKUNDI, najvise: NAJVISE_SEKUNDI, remi: KRUGOVA_DO_REMIJA })
  + natrag();

export const uputeNation = () => naslov(t`Pravila igre Nation War`) + (trenutniJezik() === 'hr' ? nationHr : nationEn)({ remi: KRUGOVA_DO_REMIJA }) + natrag();

export const uputeSah = () => naslov(t`Pravila igre Classic Chess`) + (trenutniJezik() === 'hr' ? sahHr : sahEn) + natrag();
