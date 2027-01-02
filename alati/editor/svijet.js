// Zajedničko za editor karata World Wara i njegov server: oblik karte, provjere i zapis u datoteku.
// Karta u editoru: { id, karta: redovi slova, narodi: [{ ime, bodovi, figure: [[tip, red, stupac]] }] }
// Slova su kontinenti iz igra/podaci/pomocno.js, točka je more, a polja se broje od 1.
import { FIGURE } from '../../igra/podaci/figure.js';
import { KONTINENTI, uredi } from '../../igra/podaci/pomocno.js';
import { doseg, novaIgra } from '../../igra/pravila.js';

export const NAJVECA_KARTA = 40;
const SLOVO = Object.fromEntries(Object.entries(KONTINENTI).map(([slovo, ime]) => [ime, slovo]));

export const jacina = (n) => n.figure.reduce((a, [tip]) => a + FIGURE[tip].bodovi, 0);

// Karta iz igre u obliku za editor.
export const izIgre = (k) => ({
  id: k.karta.id,
  karta: k.karta.teren.map((red, r) => [...red].map((x, c) => (x === '#' ? SLOVO[k.karta.kontinent(r, c)] : '.')).join('')),
  narodi: k.narodi.map((n, i) => ({ ime: n.ime, bodovi: n.bodovi, figure: k.razmjestaj.filter((f) => f.igrac === i).map((f) => [f.tip, f.r + 1, f.c + 1]) })),
});

// Dvije karte su iste i kad su figure drukčije poredane.
const poredana = (d) => JSON.stringify([d.karta, d.narodi.map((n) => [n.ime, n.bodovi, n.figure.map(String).sort()])]);
export const iste = (a, b) => poredana(a) === poredana(b);

// Podatak koji uopće nije ova karta odbija se. Vraća poruku ili null.
export function greskaOblika(d, izvorna) {
  if (!d || typeof d !== 'object' || d.id !== izvorna?.karta.id) return 'Takva karta ne postoji.';
  const { karta, narodi } = d;
  if (!Array.isArray(karta) || !karta.length || karta.length > NAJVECA_KARTA || !karta.every((x) => typeof x === 'string' && /^[.LSJEFAO]+$/.test(x) && x.length === karta[0].length && x.length <= NAJVECA_KARTA)) return 'Neispravna karta.';
  if (!Array.isArray(narodi) || narodi.length !== izvorna.narodi.length || !narodi.every((n, i) => n?.ime === izvorna.narodi[i].ime)) return 'Neispravni narodi.';
  const zauzeto = new Set();
  for (const n of narodi) {
    if (!Number.isInteger(n.bodovi) || n.bodovi < 1 || n.bodovi > 200) return `${n.ime}: jačina mora biti cijeli broj od 1 do 200.`;
    if (!Array.isArray(n.figure)) return 'Neispravne figure.';
    for (const f of n.figure) {
      if (!Array.isArray(f) || f.length !== 3 || !Object.hasOwn(FIGURE, f[0]) || !Number.isInteger(f[1]) || !Number.isInteger(f[2]) || f[1] < 1 || f[1] > karta.length || f[2] < 1 || f[2] > karta[0].length) return 'Neispravne figure.';
      if (zauzeto.has(f[1] + ',' + f[2])) return 'Dvije figure su na istom polju.';
      zauzeto.add(f[1] + ',' + f[2]);
    }
  }
  return null;
}

// Najveća povezana morska površina. Brod izvan nje bio bi zarobljen.
function otvorenoMore(karta) {
  const videno = new Set();
  let najvece = new Set();
  karta.forEach((red, r) => [...red].forEach((x, c) => {
    if (x !== '.' || videno.has(r * 100 + c)) return;
    const dio = new Set([r * 100 + c]);
    for (const k of dio) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const a = Math.floor(k / 100) + dr, b = (k % 100) + dc;
      if (karta[a]?.[b] === '.') dio.add(a * 100 + b);
    }
    dio.forEach((k) => videno.add(k));
    if (dio.size > najvece.size) najvece = dio;
  }));
  return najvece;
}

// Zbog ovih upozorenja karta ostaje skica. Vraća [{ tekst, polja }].
export function upozorenja(d) {
  const sva = [];
  const dodaj = (tekst, polja = []) => sva.push({ tekst, polja });
  const more = otvorenoMore(d.karta);
  if (d.karta.length % 2 === 0) dodaj(`Broj redova je ${d.karta.length}, a mora biti neparan jer sunce ide srednjim redom.`);
  else {
    const sredina = (d.karta.length + 1) / 2;
    if (d.narodi.flatMap((n) => n.figure).filter((f) => f[1] === sredina).length >= d.karta[0].length) dodaj(`U srednjem redu (${sredina}) nema slobodnog polja za sunce.`);
  }
  for (const n of d.narodi) {
    const j = jacina(n);
    if (j !== n.bodovi) dodaj(`${n.ime}: jačina vojske je ${j}, a zadano je ${n.bodovi}.`);
    const kraljevi = n.figure.filter(([tip]) => tip === 'K');
    if (!kraljevi.length) dodaj(`${n.ime}: nema kralja.`);
    if (kraljevi.length > 1) dodaj(`${n.ime}: kraljeva je ${kraljevi.length}, a mora biti točno jedan.`, kraljevi.map(([, r, c]) => [r, c]));
    for (const [tip, r, c] of n.figure) {
      const naMoru = d.karta[r - 1][c - 1] === '.', gdje = `red ${r}, stupac ${c}`;
      if (tip !== 'B' && naMoru) dodaj(`${n.ime}: na moru smije biti samo brod, a ovdje je ${FIGURE[tip].ime} (${gdje}).`, [[r, c]]);
      else if (tip === 'B' && !naMoru) dodaj(`${n.ime}: brod je na kopnu (${gdje}).`, [[r, c]]);
      else if (tip === 'B' && !more.has((r - 1) * 100 + c - 1)) dodaj(`${n.ime}: brod je u zatvorenom moru (${gdje}).`, [[r, c]]);
    }
  }
  return sva;
}

// Tko u prvom krugu može uzeti kralja, u bilo kojem izboru naroda: [{ tekst, polja }].
// Gledaju se po dva naroda, jer treći napad može samo zakloniti. Iznimka je kočija, kojoj i treći služi za preskakanje.
export function napadiNaKralja(d, izvorna) {
  const s = {
    sirina: d.karta[0].length, visina: d.karta.length, teren: d.karta.map((x) => x.replace(/[^.]/g, '#').replaceAll('.', '~')), sunce: { r: -9, c: -9 },
    igraci: izvorna.narodi.map((n) => ({ kraljSkace: !!n.kraljSkace })),
    figure: d.narodi.flatMap((n, igrac) => n.figure.map(([tip, r, c]) => ({ tip, igrac, r: r - 1, c: c - 1 }))),
  };
  const ploca = new Map(s.figure.map((f) => [f.r * 100 + f.c, f]));
  const svi = [];
  for (const k of s.figure) if (k.tip === 'K') for (const f of s.figure) {
    if (f.igrac === k.igrac) continue;
    const dr = k.r - f.r, dc = k.c - f.c, daleko = Math.max(Math.abs(dr), Math.abs(dc));
    if (dr && dc && Math.abs(dr) !== Math.abs(dc) && daleko > 3) continue;
    const samoNjih = (_, r, c) => {
      const x = ploca.get(r * 100 + c);
      return x && (x.igrac === f.igrac || x.igrac === k.igrac) ? x : null;
    };
    const dohvaca = (nadji) => doseg(s, f, nadji).some((p) => p.r === k.r && p.c === k.c);
    let napada = dohvaca(samoNjih);
    if (!napada && f.tip === 'O' && (!dr || !dc)) {
      // Bez svojih i njegovih figura na putu, dovoljna je jedna figura bilo kojeg trećeg naroda.
      for (let i = 1; i < daleko && !napada; i++) {
        const x = ploca.get((f.r + Math.sign(dr) * i) * 100 + f.c + Math.sign(dc) * i);
        if (x && x.igrac !== f.igrac && x.igrac !== k.igrac) napada = dohvaca((_, r, c) => (r === x.r && c === x.c ? x : samoNjih(_, r, c)));
      }
    }
    if (napada) svi.push({ tekst: `Kralj se može uzeti u prvom krugu: ${d.narodi[f.igrac].ime} (${FIGURE[f.tip].ime}) uzima kralja naroda ${d.narodi[k.igrac].ime}.`, polja: [[f.r + 1, f.c + 1], [k.r + 1, k.c + 1]] });
  }
  return svi;
}

// Početak partije za isprobavanje: izabrani narod vodi čovjek, a ostale računalo.
export function partija(d, izvorna, broj, narod) {
  const k = uredi(izvorna, d);
  const imena = [...new Set([narod, ...k.redoslijed])].slice(0, broj);
  const indeksi = imena.map((ime) => k.narodi.findIndex((n) => n.ime === ime));
  const figure = k.razmjestaj.filter((f) => indeksi.includes(f.igrac)).map((f) => ({ ...f, igrac: indeksi.indexOf(f.igrac) }));
  return { s: novaIgra({ karta: k.karta, igraci: indeksi.map((i) => k.narodi[i]), figure }), narodi: indeksi, ljudi: imena.map((_, i) => i === 0), sekundi: 0, zapis: [], potezi: {} };
}

// Sadržaj datoteke jedne karte.
export function zapisSvijeta(d) {
  const figure = (n) => n.figure.map(([t, r, c]) => `['${t}', ${r}, ${c}]`);
  const uRedove = (x) => Array.from({ length: Math.ceil(x.length / 6) }, (_, i) => `      ${x.slice(i * 6, i * 6 + 6).join(', ')},\n`).join('');
  return `// Točka je more, a slova su kopno: L led, S Sjeverna Amerika, J Južna Amerika, E Europa, F Afrika, A Azija, O Oceanija.
// Figure su na polju [red odozgo, stupac slijeva], brojeći od 1. Ovu datoteku zapisuje editor karata (npm run editor).
export default {
  id: '${d.id}',
  karta: [
${d.karta.map((x) => `    '${x}',\n`).join('')}  ],
  narodi: [
${d.narodi.map((n) => `    { ime: '${n.ime}', bodovi: ${n.bodovi}, figure: [\n${uRedove(figure(n))}    ] },\n`).join('')}  ],
};
`;
}
