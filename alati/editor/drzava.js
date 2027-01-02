// Zajedničko za editor i njegov server: provjera države i zapis u datoteku.
// Država je u istom obliku kao u igra/podaci/drzave: karta su redovi slova K, M i .,
// a figure su [tip, red odozgo, stupac slijeva], brojeći od 1.
import { FIGURE } from '../../igra/podaci/figure.js';
import { novaNation } from '../../igra/nationwar.js';

export const JACINA = 40;
export const NAJVECA_KARTA = 40;
export const IME = /^[\p{L}\d][\p{L}\d .'-]{0,39}$/u; // bez znakova koji bi pokvarili stranicu
export const ID = /^[a-z][a-z0-9]{0,40}$/;
const BOJA = /^#[0-9a-f]{6}$/i;

const slovo = (d, r, c) => d.karta[r - 1]?.[c - 1] ?? '.';
export const jacina = (d) => d.figure.reduce((a, [tip]) => a + FIGURE[tip].bodovi, 0);
export function brojPolja(d) {
  const sve = d.karta.join('');
  const kopno = sve.split('K').length - 1, more = sve.split('M').length - 1;
  return { kopno, more, ukupno: kopno + more };
}

// Skupine polja koja se dodiruju stranicama, od najveće.
function dijelovi(d) {
  const videno = new Set(), svi = [];
  d.karta.forEach((red, r) => [...red].forEach((x, c) => {
    if (x === '.' || videno.has(`${r + 1},${c + 1}`)) return;
    const dio = [[r + 1, c + 1]];
    videno.add(`${r + 1},${c + 1}`);
    for (const [a, b] of dio) for (const [e, f] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
      if (slovo(d, e, f) === '.' || videno.has(`${e},${f}`)) continue;
      videno.add(`${e},${f}`);
      dio.push([e, f]);
    }
    svi.push(dio);
  }));
  return svi.sort((a, b) => b.length - a.length);
}

// Sve što nije u redu: { tekst, polja: [[red, stupac]], tesko }. Teško: s time se partija ne može ni isprobati.
export function upozorenja(d) {
  const sva = [];
  const dodaj = (tekst, polja = [], tesko = false) => sva.push({ tekst, polja, tesko });
  const j = jacina(d);
  if (j !== JACINA) dodaj(`Jačina vojske je ${j}, a mora biti ${JACINA}.`);
  const kraljevi = d.figure.filter(([tip]) => tip === 'K').map(([, r, c]) => [r, c]);
  if (!kraljevi.length) dodaj('Nema kralja.', [], true);
  if (kraljevi.length > 1) dodaj(`Kraljeva je ${kraljevi.length}, a mora biti točno jedan.`, kraljevi, true);
  const odvojeni = dijelovi(d).slice(1).flat();
  if (odvojeni.length) dodaj('Karta nije spojena: označena polja su odvojena od ostatka.', odvojeni);
  for (const [tip, r, c] of d.figure) {
    const x = slovo(d, r, c), gdje = `red ${r}, stupac ${c}`;
    if (x === '.') dodaj(`Figura je na neutralnom polju: ${FIGURE[tip].ime} (${gdje}).`, [[r, c]], true);
    else if (tip === 'B' && x === 'K') dodaj(`Brod je na kopnu (${gdje}).`, [[r, c]], true);
    else if (tip !== 'B' && x === 'M') dodaj(`Na moru smije biti samo brod, a ovdje je ${FIGURE[tip].ime} (${gdje}).`, [[r, c]], true);
  }
  return sva;
}

// Podatak koji uopće nije država odbija se. Vraća poruku ili null.
export function greskaOblika(d) {
  if (!d || typeof d !== 'object' || !ID.test(d.id ?? '')) return 'Neispravna oznaka države.';
  if (typeof d.ime !== 'string' || !IME.test(d.ime)) return 'Ime smije imati do 40 znakova: slova, brojeve, razmak, točku, crticu i apostrof.';
  if (d.imeEn !== undefined && (typeof d.imeEn !== 'string' || !IME.test(d.imeEn))) return 'Englesko ime smije imati do 40 znakova: slova, brojeve, razmak, točku, crticu i apostrof.';
  if (!BOJA.test(d.boja ?? '')) return 'Neispravna boja.';
  const { karta, figure } = d;
  if (!Array.isArray(karta) || !karta.length || karta.length > NAJVECA_KARTA || !karta.every((x) => typeof x === 'string' && /^[KM.]+$/.test(x) && x.length === karta[0].length && x.length <= NAJVECA_KARTA)) return 'Neispravna karta.';
  if (!Array.isArray(figure) || !figure.every((f) => Array.isArray(f) && f.length === 3 && Object.hasOwn(FIGURE, f[0]) && Number.isInteger(f[1]) && Number.isInteger(f[2]) && f[1] >= 1 && f[1] <= karta.length && f[2] >= 1 && f[2] <= karta[0].length)) return 'Neispravne figure.';
  if (new Set(figure.map(([, r, c]) => r + ',' + c)).size !== figure.length) return 'Dvije figure su na istom polju.';
  return null;
}

// Miče prazne redove i stupce s rubova.
export function obrezi(d) {
  const puni = d.karta.flatMap((x, r) => (/[KM]/.test(x) ? [r] : []));
  if (!puni.length) return d;
  const gore = puni[0], dolje = puni.at(-1) + 1;
  const lijevo = Math.min(...puni.map((r) => d.karta[r].search(/[KM]/)));
  const desno = Math.max(...puni.map((r) => d.karta[r].search(/[KM]\.*$/))) + 1;
  return { ...d, karta: d.karta.slice(gore, dolje).map((x) => x.slice(lijevo, desno)), figure: d.figure.map(([t, r, c]) => [t, r - gore, c - lijevo]) };
}

// Dodaje ono što igra očekuje uz figure: polje kralja i broj figura u vojsci.
export function zaIgru(d) {
  const kralj = d.figure.find(([tip]) => tip === 'K')?.slice(1) ?? null;
  const vojska = {};
  for (const tip of Object.keys(FIGURE)) {
    const n = d.figure.filter((f) => f[0] === tip).length;
    if (n && tip !== 'K') vojska[tip] = n;
  }
  return { id: d.id, ime: d.ime, ...(d.imeEn ? { imeEn: d.imeEn } : {}), boja: d.boja, ...(d.skrivena ? { skrivena: true } : {}), kralj, vojska, karta: d.karta, figure: d.figure };
}

// Sadržaj datoteke jedne države. Države bez figura (još automatski razmještaj) ostaju bez njih.
export function zapisDrzave(d) {
  const tekst = (x) => `'${String(x).replace(/[\\']/g, '\\$&')}'`;
  const redovi = [`id: ${tekst(d.id)}`, `ime: ${tekst(d.ime)}`];
  if (d.imeEn) redovi.push(`imeEn: ${tekst(d.imeEn)}`);
  redovi.push(`boja: ${tekst(d.boja)}`);
  if (d.skrivena) redovi.push('skrivena: true');
  redovi.push(`kralj: ${d.kralj ? `[${d.kralj.join(', ')}]` : 'null'}`);
  redovi.push(`vojska: { ${Object.entries(d.vojska).map(([t, n]) => `${t}: ${n}`).join(', ')} }`);
  redovi.push(`karta: [\n${d.karta.map((x) => `    ${tekst(x)},\n`).join('')}  ]`);
  if (d.figure) redovi.push(`figure: [\n${d.figure.map(([t, r, c]) => `    ['${t}', ${r}, ${c}],\n`).join('')}  ]`);
  return `// K = kopno, M = more, . = izvan karte. Kralj i figure su na polju [red odozgo, stupac slijeva], brojeći od 1.
// Ovu datoteku zapisuje editor karata (npm run editor).
export default {
${redovi.map((x) => `  ${x},\n`).join('')}};
`;
}

// Oznaka nove države iz imena: samo mala slova i brojevi, i različita od postojećih.
export function noviId(ime, zauzeti) {
  let osnova = ime.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 30);
  if (!/^[a-z]/.test(osnova)) osnova = 'drzava' + osnova;
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/.test(osnova)) osnova += 'x'; // Windows ne dopušta datoteke s tim imenima
  let id = osnova;
  for (let n = 2; zauzeti.includes(id); n++) id = osnova + n;
  return id;
}

// Položaji koje državi sada daje automatski razmještaj: oni koje ima u najviše parova.
export function automatskiRazmjestaj(id, drzave) {
  const broj = new Map();
  for (const drugi of Object.keys(drzave)) {
    if (drugi === id) continue;
    const s = novaNation([id, drugi], 0, drzave);
    const { r, c } = s.pocetak[id];
    const kljuc = JSON.stringify(s.figure.filter((f) => f.igrac === 0).map((f) => [f.tip, f.r - r + 1, f.c - c + 1]));
    broj.set(kljuc, (broj.get(kljuc) ?? 0) + 1);
  }
  const najcesci = [...broj].sort((a, b) => b[1] - a[1])[0];
  return najcesci ? JSON.parse(najcesci[0]) : [];
}
