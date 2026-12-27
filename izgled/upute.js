// Tekst pravila i slike kretanja figura za početni izbornik.
// Dopuštena polja računa isti kod kao i u igri, pa slike uvijek odgovaraju pravilima.
import { FIGURE, KRALJ_NA_KONJU } from '../igra/podaci/figure.js';
import { doseg, KRUGOVA_DO_REMIJA, SEKUNDI_PO_KRUGU } from '../igra/pravila.js';
import { NAJMANJE_SEKUNDI, NAJVISE_SEKUNDI } from '../igra/zajednicko.js';
import { P, figuraSvg } from './ploca.js';

const BOJE = [{ boja: '#1d6b45' }, { boja: '#a3243b' }]; // moja i protivnička vojska
const boje = (tip) => [{ ...BOJE[0], kraljSkace: tip === 'kraljNaKonju' }, BOJE[1]];
const KOPNO = Array(7).fill('#######');

// Posebni primjeri; ostale figure stoje same na sredini kopna.
const PRIMJERI = {
  O: { ostale: [{ tip: 'P', igrac: 1, r: 3, c: 4 }, { tip: 'P', igrac: 0, r: 1, c: 3 }] },
  B: { teren: ['~~~~~~~', '~~~~~~~', '~##~~~~', '~##~~~~', '~~~~~~~', '~~~~###', '~~~~###'] },
  G: { teren: KOPNO.map(() => '####~~~') },
  P: { ostale: [{ tip: 'K', igrac: 0, r: 4, c: 3 }, { tip: 'S', igrac: 1, r: 2, c: 4 }] },
};
const DODATAK = {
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
  const ploca = s.teren.flatMap((red, r) => [...red].map((x, c) => `<rect x="${c * P}" y="${r * P}" width="${P}" height="${P}" fill="${x === '#' ? ['#e6c48f', '#d8b078'][(r + c) % 2] : ['#3a7fb0', '#32739f'][(r + c) % 2]}"/>`)).join('');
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
const natrag = '<div class="dno"><button class="glavni" data-vrijednost="natrag">Natrag</button></div>';

export const uputeFigure = () => `${naslov('Kretanje figura')}
  <p class="tiho">Zelena je tvoja figura, a crvena protivnička. Žuta točka je polje na koje figura može, a crveni krug figura koju može uzeti. „Ravno“ znači gore, dolje, lijevo ili desno.</p>
  <ul class="upute-figure">${popisFigura().map(([tip, f]) => `<li>${slika(tip)}<div><h3><svg class="znak" viewBox="0 0 56 56" aria-hidden="true">${figuraSvg({ tip: tip === 'kraljNaKonju' ? 'K' : tip, igrac: 0 }, boje(tip))}</svg>${f.ime[0].toUpperCase() + f.ime.slice(1)}</h3><p>${f.opis} ${DODATAK[tip] ?? ''}</p></div></li>`).join('')}</ul>
  <p>Figure ne prelaze s istočnog ruba karte na zapadni ni obrnuto.</p>${natrag}`;

export const uputePravila = () => `${naslov('Pravila igre')}
  <h3>Cilj</h3>
  <p>Pobjeđuje igrač čiji kralj posljednji ostane na ploči.</p>
  <h3>Krug</h3>
  <ul>
    <li>Svi istovremeno i potajno odaberu potez. Svatko ima samo jedan potez po krugu.</li>
    <li>Za odabir imaš ${SEKUNDI_PO_KRUGU} sekundi, osim ako je prije početka igre upisano drukčije (od ${NAJMANJE_SEKUNDI} do ${NAJVISE_SEKUNDI}). U online igri to upisuje onaj tko je napravio sobu.</li>
    <li>Zatim se potezi odigraju jedan po jedan, redom prednosti.</li>
    <li>Tko ne odabere na vrijeme, preskače krug.</li>
    <li>Istom figurom ne smiješ igrati dva puta zaredom, osim kraljem.</li>
  </ul>
  <h3>Red prednosti</h3>
  <p>Prije igra onaj tko ima više uzetih figura. Ako je jednako, gleda se redom:</p>
  <ol><li>čiji je kralj bliže suncu</li><li>čiji je kralj istočnije</li><li>čiji je kralj južnije</li></ol>
  <h3>Kad se ploča promijeni prije tvojeg poteza</h3>
  <ul>
    <li>Ako ti je figura uzeta ili joj je put zatvoren, potez propada.</li>
    <li>Ako je meta pobjegla, figura svejedno dolazi na to polje.</li>
    <li>Ako je na to polje došla protivnička figura, uzimaš je. Samo pješaku koji ide ravno potez tada propada.</li>
  </ul>
  <h3>Karta</h3>
  <p>Što je više igrača, to je karta veća. Za 2-7 igrača postoji i karta bez Amerika. Na najvećoj karti može se birati svih 12 naroda.</p>
  <h3>Kopno i more</h3>
  <p>Plava polja su more, a sva ostala kopno. Figura u jednom potezu smije samo jednom prijeći s kopna na more ili s mora na kopno. </p>
  <p>Kad brod dođe do kopna, staje na prvom kopnenom polju i postaje stražar. Kad stražar uđe u more, postaje brod.</p>
  <h3>Sunce</h3>
  <ul>
    <li>Svaki krug ide jedno polje na zapad i preskače figure pred sobom. Kad dođe do kraja, vraća se na istok.</li>
    <li>Figure ne mogu stati na sunce ni proći kroz njega.</li>
  </ul>
  <h3>Promocija pješaka</h3>
  <p>Kad sunce preskoči točno jednu figuru i to je pješak, on se promovira. Na kopnu igrač bira figuru, osim kralja i broda. Na moru pješak postaje brod.</p>
  <h3>Uzimanje kralja</h3>
  <ul>
    <li>Nema šaha ni mata: kralja treba uzeti kao svaku drugu figuru.</li>
    <li>Tko uzme kralja, preuzima cijelu preostalu vojsku tog igrača, ali i dalje ima jedan potez po krugu.</li>
  </ul>
  <h3>Kraj bez pobjednika</h3>
  <p>Nakon ${KRUGOVA_DO_REMIJA} krugova zaredom bez uzimanja igra je neriješena.</p>
  <p class="tiho">Nema rokade ni en passanta.</p>${natrag}`;
