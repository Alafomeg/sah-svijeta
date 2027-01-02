// CLASSIC CHESS: pravila običnog šaha i računalni igrač. Odvojeno od pravila ostalih igara.
// Ploča je popis od 64 broja, od a8 do h1. Bijele figure su pozitivne, crne negativne:
// 1 pješak, 2 skakač, 3 lovac, 4 top, 5 dama, 6 kralj, 0 prazno.
// Boja je 1 (bijeli) ili -1 (crni).

export const VERZIJA_SAHA = 'sah-1';
export const [P, S, L, T, D, K] = [1, 2, 3, 4, 5, 6];
export const POCETAK = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const SLOVA = '.pnbrqk';
export const nazivPolja = (i) => 'abcdefgh'[i % 8] + (8 - (i >> 3));
const polje = (x) => 'abcdefgh'.indexOf(x[0]) + 8 * (8 - Number(x[1]));

// Položaj iz zapisa FEN, uobičajenog u šahu.
export function izFen(fen) {
  const [figure, red, rokade, ep, pola] = fen.split(' ');
  const ploca = [];
  for (const x of figure.replaceAll('/', '')) {
    if (/\d/.test(x)) ploca.push(...Array(Number(x)).fill(0));
    else ploca.push(SLOVA.indexOf(x.toLowerCase()) * (x === x.toLowerCase() ? -1 : 1));
  }
  return { ploca, red: red === 'w' ? 1 : -1, rokade: rokade === '-' ? '' : rokade, ep: ep === '-' ? -1 : polje(ep), pola: Number(pola ?? 0) };
}

// ---------- kretanje ----------

const SKOKOVI = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const RAVNO = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const KOSO = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SVE = [...RAVNO, ...KOSO];
// Unaprijed izračunato: za svako polje popis zraka (popisa polja) u svakom smjeru.
const zrake = (smjerovi, domet = 8) => Array.from({ length: 64 }, (_, i) => smjerovi.map(([dr, dc]) => {
  const niz = [];
  for (let k = 1, r = (i >> 3) + dr, c = (i % 8) + dc; k <= domet && r >= 0 && r < 8 && c >= 0 && c < 8; k++, r += dr, c += dc) niz.push(r * 8 + c);
  return niz;
}).filter((x) => x.length));
const PUT = { [S]: zrake(SKOKOVI, 1), [L]: zrake(KOSO), [T]: zrake(RAVNO), [D]: zrake(SVE), [K]: zrake(SVE, 1) };

// Napada li igrač te boje zadano polje?
export function napadnuto(ploca, i, boja) {
  for (const [x] of PUT[S][i]) if (ploca[x] === S * boja) return true;
  for (const [x] of PUT[K][i]) if (ploca[x] === K * boja) return true;
  const r = i + 8 * boja, c = i % 8; // pješak napada iz reda iza polja
  if (r >= 0 && r < 64 && ((c > 0 && ploca[r - 1] === P * boja) || (c < 7 && ploca[r + 1] === P * boja))) return true;
  for (const [vrsta, put] of [[L, PUT[L]], [T, PUT[T]]]) {
    for (const zraka of put[i]) for (const x of zraka) {
      const f = ploca[x] * boja;
      if (f === vrsta || f === D) return true;
      if (ploca[x]) break;
    }
  }
  return false;
}
export const uSahu = (s, boja = s.red) => napadnuto(s.ploca, s.ploca.indexOf(K * boja), -boja);

// Potezi po kretanju figura; kralj još može ostati u šahu.
function kretanja(s, samoUzimanja = false) {
  const { ploca, red } = s;
  const svi = [];
  const pjesak = (od, na) => {
    if (na < 8 || na > 55) for (const prom of [D, T, L, S]) svi.push({ od, na, prom });
    else svi.push({ od, na });
  };
  for (let od = 0; od < 64; od++) {
    const f = ploca[od] * red;
    if (f <= 0) continue;
    if (f === P) {
      const naprijed = od - 8 * red, c = od % 8;
      for (const dc of [-1, 1]) {
        const na = naprijed + dc;
        if (c + dc >= 0 && c + dc < 8 && (ploca[na] * red < 0 || na === s.ep)) pjesak(od, na);
      }
      if (!ploca[naprijed] && (!samoUzimanja || naprijed < 8 || naprijed > 55)) {
        pjesak(od, naprijed);
        if ((od >> 3) === (red === 1 ? 6 : 1) && !ploca[naprijed - 8 * red]) svi.push({ od, na: naprijed - 8 * red });
      }
      continue;
    }
    for (const zraka of PUT[f][od]) for (const na of zraka) {
      const meta = ploca[na] * red;
      if (meta > 0) break;
      if (meta < 0 || !samoUzimanja) svi.push({ od, na });
      if (meta) break;
    }
  }
  if (!samoUzimanja) {
    const e = red === 1 ? 60 : 4;
    const [kratka, duga] = red === 1 ? ['K', 'Q'] : ['k', 'q'];
    const slobodno = (...x) => x.every((i) => !ploca[i]);
    const sigurno = (...x) => x.every((i) => !napadnuto(ploca, i, -red));
    if (s.rokade.includes(kratka) && slobodno(e + 1, e + 2) && sigurno(e, e + 1, e + 2)) svi.push({ od: e, na: e + 2 });
    if (s.rokade.includes(duga) && slobodno(e - 1, e - 2, e - 3) && sigurno(e, e - 1, e - 2)) svi.push({ od: e, na: e - 2 });
  }
  return svi;
}

const CUVA_ROKADU = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };

// Novi položaj nakon poteza. Ne provjerava je li dopušten.
function nakon(s, { od, na, prom }) {
  const ploca = s.ploca.slice();
  const f = ploca[od], vrsta = f * s.red;
  const uzima = ploca[na] !== 0 || (vrsta === P && na === s.ep);
  ploca[na] = prom ? prom * s.red : f;
  ploca[od] = 0;
  if (vrsta === P && na === s.ep) ploca[na + 8 * s.red] = 0;
  if (vrsta === K && Math.abs(na - od) === 2) { // rokada pomiče i topa
    const [topOd, topNa] = na > od ? [od + 3, od + 1] : [od - 4, od - 1];
    ploca[topNa] = ploca[topOd];
    ploca[topOd] = 0;
  }
  let rokade = s.rokade;
  if (rokade) for (const x of (CUVA_ROKADU[od] ?? '') + (CUVA_ROKADU[na] ?? '')) rokade = rokade.replace(x, '');
  return { ploca, red: -s.red, rokade, ep: vrsta === P && Math.abs(na - od) === 16 ? (od + na) / 2 : -1, pola: uzima || vrsta === P ? 0 : s.pola + 1 };
}

export const dopusteni = (s) => kretanja(s).filter((p) => !uSahu(nakon(s, p), s.red));

// Polja na koja igrač koji čeka smije najaviti potez (premove). Zapreke se ne gledaju,
// jer ih protivnikov potez može maknuti. Je li potez dopušten, provjerava se tek kad dođe na red.
export function poljaPremovea(s, od) {
  const boja = -s.red, vrsta = s.ploca[od] * boja;
  if (vrsta <= 0) return [];
  if (vrsta === P) {
    const c = od % 8, naprijed = od - 8 * boja;
    return [naprijed, ...((od >> 3) === (boja === 1 ? 6 : 1) ? [naprijed - 8 * boja] : []), ...(c > 0 ? [naprijed - 1] : []), ...(c < 7 ? [naprijed + 1] : [])];
  }
  const polja = PUT[vrsta][od].flat();
  if (vrsta === K) {
    if (s.rokade.includes(boja === 1 ? 'K' : 'k')) polja.push(od + 2);
    if (s.rokade.includes(boja === 1 ? 'Q' : 'q')) polja.push(od - 2);
  }
  return polja;
}
// Najavljeni potez ako je sada dopušten, inače null. Pješak postaje dama.
export const ostvariPremove = (s, { od, na }) => dopusteni(s).find((p) => p.od === od && p.na === na && (!p.prom || p.prom === D)) ?? null;

// ---------- partija ----------

// Isti položaj: ista ploča, igrač na potezu, rokade i stvarna mogućnost en passanta.
function kljuc(s) {
  const ep = s.ep >= 0 && dopusteni(s).some((p) => p.na === s.ep && s.ploca[p.od] * s.red === P) ? s.ep : -1;
  return [s.ploca.join(''), s.red, s.rokade, ep].join('/');
}

export function novaPartija(fen = POCETAK) {
  const s = { verzija: VERZIJA_SAHA, ...izFen(fen), zapis: [], zadnji: null, kraj: null };
  s.povijest = [kljuc(s)];
  return s;
}

// Zapis poteza, npr. Sf3 ili exd5. slova su oznake figura S, L, T, D, K na jeziku igrača.
export function oznaka(s, p, slova) {
  const vrsta = Math.abs(s.ploca[p.od]);
  const poslije = nakon(s, p);
  const sah = uSahu(poslije) ? (dopusteni(poslije).length ? '+' : '#') : '';
  if (vrsta === K && Math.abs(p.na - p.od) === 2) return (p.na > p.od ? 'O-O' : 'O-O-O') + sah;
  const uzima = s.ploca[p.na] || (vrsta === P && p.na === s.ep) ? 'x' : '';
  const na = nazivPolja(p.na);
  if (vrsta === P) return (uzima ? nazivPolja(p.od)[0] + 'x' : '') + na + (p.prom ? '=' + slova[p.prom - 2] : '') + sah;
  // Ako na to polje može i druga ista figura, piše se odakle ide.
  const druge = dopusteni(s).filter((x) => x.na === p.na && x.od !== p.od && s.ploca[x.od] === s.ploca[p.od]).map((x) => nazivPolja(x.od));
  const [stupac, red] = nazivPolja(p.od);
  const odakle = !druge.length ? '' : !druge.some((x) => x[0] === stupac) ? stupac : !druge.some((x) => x[1] === red) ? red : stupac + red;
  return slova[vrsta - 2] + odakle + uzima + na + sah;
}

function premaloFigura(ploca) {
  const ostale = ploca.flatMap((f, i) => (f && Math.abs(f) !== K ? [{ vrsta: Math.abs(f), boja: ((i >> 3) + i) % 2 }] : []));
  if (ostale.length < 2) return ostale.every((x) => x.vrsta === S || x.vrsta === L);
  return ostale.every((x) => x.vrsta === L && x.boja === ostale[0].boja); // samo lovci na istoj boji polja
}

// Vraća novo stanje. kraj je { pobjednik: 1, -1 ili 0, razlog }.
export function odigraj(s, potez) {
  if (s.kraj) throw new Error('Igra je završena.');
  const p = dopusteni(s).find((x) => x.od === potez.od && x.na === potez.na && x.prom === potez.prom);
  if (!p) throw new Error('Potez nije dopušten.');
  const x = { ...s, ...nakon(s, p), zapis: [...s.zapis, oznaka(s, p, 'SLTDK')], zadnji: p, kraj: null };
  x.povijest = [...s.povijest, kljuc(x)];
  if (!dopusteni(x).length) x.kraj = uSahu(x) ? { pobjednik: s.red, razlog: 'mat' } : { pobjednik: 0, razlog: 'pat' };
  else if (premaloFigura(x.ploca)) x.kraj = { pobjednik: 0, razlog: 'figure' };
  else if (x.povijest.filter((y) => y === x.povijest.at(-1)).length >= 3) x.kraj = { pobjednik: 0, razlog: 'ponavljanje' };
  else if (x.pola >= 100) x.kraj = { pobjednik: 0, razlog: 'pedeset' };
  return x;
}

// Kome istekne vrijeme, gubi. Ako protivnik ima samo kralja, neriješeno je.
export function istekloVrijeme(s, boja) {
  const samKralj = s.ploca.every((f) => f * -boja <= 0 || f * -boja === K);
  return { ...s, kraj: { pobjednik: samKralj ? 0 : -boja, razlog: 'vrijeme' } };
}
export const predaja = (s, boja) => ({ ...s, kraj: { pobjednik: -boja, razlog: 'predaja' } });

// ---------- računalo ----------

const VRIJEDI = [0, 100, 320, 330, 500, 900, 0];
const sredina = (i) => 3.5 - Math.max(Math.abs((i >> 3) - 3.5), Math.abs((i % 8) - 3.5)); // 0 rub, 3 sredina

// Koliko položaj vrijedi za igrača na potezu.
function procjena(s) {
  let zbroj = 0, teske = 0;
  for (const f of s.ploca) if (Math.abs(f) > P && Math.abs(f) < K) teske += VRIJEDI[Math.abs(f)];
  const zavrsnica = teske < 2600;
  for (let i = 0; i < 64; i++) {
    const f = s.ploca[i];
    if (!f) continue;
    const boja = Math.sign(f), vrsta = f * boja;
    const naprijed = boja === 1 ? 7 - (i >> 3) : i >> 3; // koliko je redova od svojeg ruba
    let v = VRIJEDI[vrsta];
    if (vrsta === P) v += naprijed * (zavrsnica ? 14 : 5) + ([3, 4].includes(i % 8) ? naprijed * 5 : 0);
    else if (vrsta === S) v += sredina(i) * 14;
    else if (vrsta === L) v += sredina(i) * 8 + (naprijed ? 10 : 0);
    else if (vrsta === T) v += naprijed === 6 ? 20 : 0;
    else if (vrsta === D) v += sredina(i) * 3;
    else v += zavrsnica ? sredina(i) * 14 : (naprijed ? -naprijed * 25 : 0) + ([1, 2, 6].includes(i % 8) ? 25 : 0);
    zbroj += v * boja;
  }
  return zbroj * s.red;
}

const MAT = 100000;
class Isteklo extends Error {}

function poredaj(s, potezi) {
  const v = (p) => (s.ploca[p.na] ? 10 * VRIJEDI[Math.abs(s.ploca[p.na])] - VRIJEDI[Math.abs(s.ploca[p.od])] + 10000 : 0) + (p.prom === D ? 9000 : 0);
  return potezi.map((p) => [v(p), p]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

function trazi(s, dubina, alfa, beta, odKorijena, rok) {
  if (performance.now() > rok) throw new Isteklo();
  const mirno = dubina <= 0;
  if (mirno) { // dalje gledamo samo uzimanja, da ne stanemo usred izmjene
    const sada = procjena(s);
    if (sada >= beta || dubina < -6) return sada;
    alfa = Math.max(alfa, sada);
  }
  let ima = false;
  for (const p of poredaj(s, kretanja(s, mirno))) {
    const x = nakon(s, p);
    if (uSahu(x, s.red)) continue;
    ima = true;
    const v = -trazi(x, dubina - 1, -beta, -alfa, odKorijena + 1, rok);
    if (v >= beta) return v;
    alfa = Math.max(alfa, v);
  }
  if (!ima && !mirno) return uSahu(s) ? -MAT + odKorijena : 0;
  return alfa;
}

// Traži sve dublje dok ne istekne zadano vrijeme.
export function potezRacunala(s, milisekundi = 300, slucajno = Math.random, najdublje = 5) {
  const rok = performance.now() + milisekundi;
  let potezi = poredaj(s, dopusteni(s));
  let najbolji = potezi[0] ?? null;
  // Mala slučajnost, da partije ne budu iste.
  const sum = new Map(potezi.map((p) => [p, slucajno() * 12]));
  try {
    for (let dubina = 1; dubina <= najdublje; dubina++) {
      const ocjene = [];
      let alfa = -Infinity;
      for (const p of potezi) {
        const x = nakon(s, p);
        const ponovljeno = s.povijest?.includes(kljuc(x));
        const v = (ponovljeno ? 0 : -trazi(x, dubina - 1, -Infinity, -alfa + 12, 1, rok)) + sum.get(p);
        ocjene.push([v, p]);
        alfa = Math.max(alfa, v);
      }
      ocjene.sort((a, b) => b[0] - a[0]);
      potezi = ocjene.map((x) => x[1]);
      najbolji = potezi[0];
      if (ocjene[0][0] > MAT - 100) break;
    }
  } catch (e) { if (!(e instanceof Isteklo)) throw e; }
  return najbolji;
}
