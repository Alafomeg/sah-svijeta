// Crta ploču kao SVG sliku iz stanja igre. Ne zna pravila, samo prikazuje.
import { SIMBOLI, STIL_SIMBOLA } from './simboli.js';
import { FIGURE } from '../igra/podaci/figure.js';

export const P = 56; // veličina polja
export const RUB = 40;
const BOJE = { led: '#e6eef2', sjAmerika: '#d9a066', juAmerika: '#7fb069', europa: '#a9b665', afrika: '#e2bd62', azija: '#cf9180', oceanija: '#b592bd' };

// Polje kopna sa zaobljenim uglovima ondje gdje izlazi na more.
function oblikKopna(kopno, r, c) {
  const R = 17;
  const x = c * P, y = r * P;
  const z = (dr, dc) => !kopno(r + dr, c) && !kopno(r, c + dc) && !kopno(r + dr, c + dc) ? R : 0;
  const [a, b, d, e] = [z(-1, -1), z(-1, 1), z(1, 1), z(1, -1)];
  return `M${x + a} ${y}H${x + P - b}q${b} 0 ${b} ${b}V${y + P - d}q0 ${d} ${-d} ${d}H${x + e}q${-e} 0 ${-e} ${-e}V${y + a}q0 ${-a} ${a} ${-a}z`;
}

const stupac = (c) => (c < 26 ? String.fromCharCode(97 + c) : 'a' + String.fromCharCode(71 + c));

// More, kopno, crta sunca i oznake polja. Ne mijenja se tijekom igre.
export function podloga(karta) {
  const { sirina, visina } = karta;
  const kopno = (r, c) => karta.teren[r]?.[c] === '#';
  const S = sirina * P, V = visina * P;
  const oblici = [], ploha = [], sah = [];
  for (let r = 0; r < visina; r++) for (let c = 0; c < sirina; c++) {
    if (kopno(r, c)) {
      const d = oblikKopna(kopno, r, c);
      oblici.push(d);
      ploha.push(`<path d="${d}" fill="${BOJE[karta.kontinent(r, c)]}"/>`);
      if ((r + c) % 2) sah.push(`<path d="${d}" fill="#fff" opacity=".27"/>`);
    } else if ((r + c) % 2) sah.push(`<rect x="${c * P}" y="${r * P}" width="${P}" height="${P}" fill="#fff" opacity=".075"/>`);
  }
  const obala = oblici.join('');
  const sredina = (visina - 1) / 2;
  const oznake = [
    ...Array.from({ length: sirina }, (_, c) => `<text x="${c * P + P / 2}" y="${V + 26}">${stupac(c)}</text>`),
    ...Array.from({ length: visina }, (_, r) => `<text x="-20" y="${r * P + P / 2 + 6}">${visina - r}</text>`),
  ].join('');
  return `<defs><linearGradient id="more" x2="0" y2="1"><stop stop-color="#2b6590"/><stop offset=".5" stop-color="#3a86b4"/><stop offset="1" stop-color="#28618c"/></linearGradient><clipPath id="okvir"><rect width="${S}" height="${V}" rx="10"/></clipPath></defs>
<g clip-path="url(#okvir)"><rect width="${S}" height="${V}" fill="url(#more)"/>
<path d="${obala}" fill="none" stroke="#8fd0e6" stroke-width="22" stroke-linejoin="round" opacity=".28"/>
<path d="${obala}" fill="none" stroke="#c9ecf3" stroke-width="11" stroke-linejoin="round" opacity=".5"/>
<path d="${obala}" fill="none" stroke="#6b5232" stroke-width="4" stroke-linejoin="round"/>
${ploha.join('')}${sah.join('')}
<rect y="${sredina * P}" width="${S}" height="${P}" fill="#ffe066" opacity=".13"/>
<path d="M0 ${sredina * P}H${S}M0 ${(sredina + 1) * P}H${S}" stroke="#ffe066" stroke-width="2.5" stroke-dasharray="10 7" opacity=".85"/></g>
<rect width="${S}" height="${V}" rx="10" fill="none" stroke="#d8b974" stroke-width="4"/>${oznake}`;
}

// Unutrašnjost jedne figure, u polju 56 × 56.
export function figuraSvg(f, narodi) {
  const kralj = f.tip === 'K';
  const znak = kralj && narodi[f.igrac].kraljSkace ? 'kraljNaKonju' : f.tip;
  if (kralj) { // veći od ostalih, sa zlatnim znakom i dvostrukim zlatnim rubom
    return `<circle cx="28" cy="28" r="31" fill="#ffd54a" opacity=".45"/><circle cx="28" cy="28" r="26" fill="${narodi[f.igrac].boja}" stroke="#ffd54a" stroke-width="5"/><circle cx="28" cy="28" r="28.5" fill="none" stroke="#1b1b22" stroke-width="1"/><g class="simbol kraljevski" transform="translate(5.500 4.500) scale(.94)">${SIMBOLI[znak]}</g>`;
  }
  return `<circle cx="28" cy="29.5" r="25" fill="#000" opacity=".28"/><circle cx="28" cy="28" r="24.5" fill="${narodi[f.igrac].boja}" stroke="#fff8e6" stroke-width="1.5"/><g class="simbol" transform="translate(10 9.5) scale(.75)">${SIMBOLI[znak]}</g>`;
}

export const SUNCE = `<g transform="translate(28 28)" fill="#ffb300" stroke="#a85b00" stroke-width="1.2">${Array.from({ length: 12 }, (_, i) => `<path d="m-4-17 4-9 4 9z" transform="rotate(${i * 30})"/>`).join('')}<circle r="15" fill="#ffd23e"/></g>`;

export const STIL_PLOCE = `${STIL_SIMBOLA}
text{fill:#c9d6df;font:18px Georgia,serif;text-anchor:middle}`;

// Cijela slika s popisom naroda i figura, za spremanje u datoteku.
export function nacrtajPlocu(s, { karta, narodi }) {
  const S = s.sirina * P, V = s.visina * P;
  const naPolju = (o, sadrzaj) => `<g transform="translate(${o.c * P} ${o.r * P})">${sadrzaj}</g>`;
  const legenda = narodi.map((n, i) => `<g transform="translate(${(i % 6) * 280} ${V + 62 + Math.floor(i / 6) * 38})"><circle cx="13" cy="0" r="12" fill="${n.boja}" stroke="#fff8e6"/><text x="34" y="7" class="ime">${n.ime} (${n.bodovi})</text></g>`).join('');
  const nazivi = Object.entries(FIGURE).map(([t, f], i) => `<g transform="translate(${i * 152} ${V + 134})"><g class="simbol" transform="scale(.8)">${SIMBOLI[t]}</g><text x="44" y="26" class="ime">${f.ime}</text></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-RUB} ${-RUB / 2} ${S + 2 * RUB} ${V + 210}">
<style>${STIL_PLOCE}
.ime{text-anchor:start;font-size:20px;fill:#f4ecd8}</style>
<rect x="${-RUB}" y="${-RUB / 2}" width="${S + 2 * RUB}" height="${V + 210}" fill="#16222d"/>
${podloga(karta)}${s.figure.map((f) => naPolju(f, figuraSvg(f, narodi))).join('')}${naPolju(s.sunce, SUNCE)}${legenda}${nazivi}</svg>`;
}
