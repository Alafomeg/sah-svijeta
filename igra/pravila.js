// MOZAK IGRE: samo pravila, bez izgleda i bez interneta.
// Isti kod kasnije koriste i preglednik i server.
// Stanje igre je običan objekt, a funkcije ga nikad ne mijenjaju, nego vraćaju novo.
import { FIGURE, KRALJ_NA_KONJU, PROMOCIJE, RAVNO, DIJAGONALNO } from './podaci/figure.js';

export const VERZIJA_PRAVILA = '0.8';
export const SEKUNDI_PO_KRUGU = 40;
export const KRUGOVA_DO_REMIJA = 30;

// ---------- pomoćne funkcije ----------

const kopija = (x) => structuredClone(x);
export const udaljenost = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
const isto = (a, b) => a.r === b.r && a.c === b.c;
// Razmak u terenu znači da tog polja nema (Nation War, pokraj manje države).
const naPloci = (s, r, c) => r >= 0 && c >= 0 && r < s.visina && c < s.sirina && s.teren[r][c] !== ' ';
const jeSunce = (s, r, c) => s.sunce.r === r && s.sunce.c === c;
// Vrste polja: '#' kopno, '~' more, '.' neutralno kopno (postoji samo u Nation Waru).
export const jeKopno = (s, r, c) => s.teren[r][c] !== '~';
export const figuraNa = (s, r, c) => s.figure.find((f) => f.r === r && f.c === c) ?? null;
export const opisFigure = (s, f) => (f.tip === 'K' && s.igraci[f.igrac].kraljSkace ? KRALJ_NA_KONJU : FIGURE[f.tip]);
export const kraljOd = (s, igrac) => s.figure.find((f) => f.tip === 'K' && f.igrac === igrac) ?? null;

// Naziv polja: stupci a, b ... z, aa, ab ...; redovi se broje od juga.
export function nazivPolja(s, { r, c }) {
  const slova = c < 26 ? String.fromCharCode(97 + c) : 'a' + String.fromCharCode(97 + c - 26);
  return slova + (s.visina - r);
}

// ---------- početak igre ----------

// figure: [{ tip, igrac, r, c }], igraci: [{ ime, kraljSkace? }]
export function novaIgra({ karta, igraci, figure, sunce }) {
  if (karta.visina % 2 === 0) throw new Error('Broj paralela mora biti neparan.');
  const s = {
    verzija: VERZIJA_PRAVILA,
    karta: karta.id,
    sirina: karta.sirina,
    visina: karta.visina,
    teren: karta.teren,
    krug: 1,
    krugovaBezUzimanja: 0,
    igraci: igraci.map((i) => ({ ime: i.ime, kraljSkace: !!i.kraljSkace, ziv: true, uzeo: 0, zadnjaFigura: null })),
    figure: figure.map((f, id) => ({ id, tip: f.tip, igrac: f.igrac, r: f.r, c: f.c })),
    sunce: { r: -1, c: -1 },
    promocija: null, // id pješaka koji čeka izbor figure
    kraj: null, // { pobjednik } ili { remi: true }
  };
  const zauzeto = new Set();
  for (const f of s.figure) {
    const kljuc = f.r + ',' + f.c;
    if (!naPloci(s, f.r, f.c) || zauzeto.has(kljuc)) throw new Error('Neispravno polje figure ' + f.tip);
    if (f.tip === 'B' && jeKopno(s, f.r, f.c)) throw new Error('Brod mora početi na moru.');
    zauzeto.add(kljuc);
  }
  s.igraci.forEach((_, i) => {
    if (s.figure.filter((f) => f.tip === 'K' && f.igrac === i).length !== 1) throw new Error('Svaki igrač mora imati jednog kralja.');
  });
  s.sunce = sunce ?? najistocnijeSlobodno(s, sredina(s), -1);
  return s;
}

// ---------- kretanje ----------

// Vraća true ako se na putu vrsta polja promijeni najviše jednom i put ne ide preko sunca.
// Neutralno polje je zasebna vrsta: s njega se u istom potezu ne može dalje na kopno države ni na more.
function putDopusten(s, od, koraci) {
  let { r, c } = od;
  let vrsta = s.teren[r][c];
  let promjena = 0;
  for (const [dr, dc] of koraci) {
    r += dr;
    c += dc;
    if (!naPloci(s, r, c) || jeSunce(s, r, c)) return false;
    if (s.teren[r][c] !== vrsta) {
      vrsta = s.teren[r][c];
      promjena++;
    }
  }
  return promjena <= 1;
}

// Sva polja do kojih figura može doći. Ne uključuje polja s vlastitim figurama.
// "nadji" je način traženja figure na polju; alati mogu dati brži.
export function doseg(s, f, nadji = figuraNa) {
  if (f.tip === 'P') return dosegPjesaka(s, f, nadji);
  const opis = opisFigure(s, f);
  const cilj = [];
  const dodaj = (r, c) => {
    if (nadji(s, r, c)?.igrac !== f.igrac) cilj.push({ r, c });
  };

  if (opis.kretanje === 'skok') {
    for (const smjer of RAVNO) {
      for (const strana of [1, -1]) {
        const bocno = [smjer[1] * strana, smjer[0] * strana];
        const ravno = Array(opis.ravno).fill(smjer);
        const r = f.r + smjer[0] * opis.ravno + bocno[0];
        const c = f.c + smjer[1] * opis.ravno + bocno[1];
        // Dovoljno je da je dopušten jedan od dva puta.
        if (putDopusten(s, f, [...ravno, bocno]) || putDopusten(s, f, [bocno, ...ravno])) dodaj(r, c);
      }
    }
    return cilj;
  }

  for (const [dr, dc] of opis.smjerovi) {
    let preskoceno = 0;
    let vrsta = s.teren[f.r][f.c];
    let promjena = 0;
    for (let k = 1; k <= (opis.domet ?? Infinity); k++) {
      const r = f.r + dr * k;
      const c = f.c + dc * k;
      if (!naPloci(s, r, c) || jeSunce(s, r, c)) break;
      const polje = s.teren[r][c];
      if (opis.naKopnu && jeKopno(s, r, c)) { // iskrcavanje: samo prvo polje obale
        dodaj(r, c);
        break;
      }
      if (polje !== vrsta) {
        vrsta = polje;
        promjena++;
      }
      if (promjena > 1) break;
      const zauzeto = nadji(s, r, c) !== null;

      if (opis.kretanje === 'svako2') {
        if (k % 2 === 0) dodaj(r, c);
      } else if (opis.kretanje === 'preko') {
        if (preskoceno === 1) dodaj(r, c);
        if (zauzeto) preskoceno++;
        if (preskoceno > 1) break;
      } else {
        dodaj(r, c);
        if (zauzeto) break;
      }
    }
  }
  return cilj;
}

// Smjer prema protivničkoj državi u Nation Waru. U World Waru strane nema, pa nema ni smjera naprijed.
function naprijed(s, igrac) {
  const { strana } = s.igraci[igrac];
  if (!strana) return null;
  const k = strana === 'L' ? 1 : -1;
  return s.okomito ? [k, 0] : [0, k];
}

// Pješak se mora udaljavati od svojeg kralja. U Nation Waru naprijed smije uvijek.
function dosegPjesaka(s, f, nadji) {
  const kralj = kraljOd(s, f.igrac);
  if (!kralj) return [];
  const sada = udaljenost(f, kralj);
  const cilj = [];
  const dalje = (r, c) => udaljenost({ r, c }, kralj) > sada;
  const smjer = naprijed(s, f.igrac);
  const jeNaprijed = (dr, dc) => smjer !== null && dr * smjer[0] + dc * smjer[1] === 1;
  const slobodno = (r, c) => naPloci(s, r, c) && !jeSunce(s, r, c) && !nadji(s, r, c);

  for (const [dr, dc] of RAVNO) {
    const r = f.r + dr;
    const c = f.c + dc;
    if (!slobodno(r, c)) continue;
    if (jeNaprijed(dr, dc) || dalje(r, c)) cilj.push({ r, c });
    // Pješak uz kralja smije i dva polja.
    if (sada === 1 && slobodno(r + dr, c + dc) && dalje(r + dr, c + dc) && putDopusten(s, f, [[dr, dc], [dr, dc]])) {
      cilj.push({ r: r + dr, c: c + dc });
    }
  }
  for (const [dr, dc] of DIJAGONALNO) {
    const r = f.r + dr;
    const c = f.c + dc;
    if (!naPloci(s, r, c) || !(jeNaprijed(dr, dc) || dalje(r, c))) continue;
    const meta = nadji(s, r, c);
    if (meta && meta.igrac !== f.igrac) cilj.push({ r, c });
  }
  return cilj;
}

// Smije li igrač ovom figurom igrati ovaj krug?
export function smijeIgrati(s, igrac, f) {
  return f.igrac === igrac && (f.tip === 'K' || s.igraci[igrac].zadnjaFigura !== f.id);
}

export function dopusteniPotezi(s, igrac) {
  if (s.kraj || s.promocija !== null || !s.igraci[igrac]?.ziv) return [];
  return s.figure
    .filter((f) => smijeIgrati(s, igrac, f))
    .flatMap((f) => doseg(s, f).map((na) => ({ figura: f.id, na })));
}

// Provjera koju kasnije radi server. Vraća null ako je potez u redu, inače poruku.
export function greskaPoteza(s, igrac, potez) {
  const dopusteni = dopusteniPotezi(s, igrac);
  if (potez === null) return dopusteni.length ? 'Preskočiti smije samo igrač bez dopuštenog poteza.' : null;
  const na = potez?.na;
  return na && dopusteni.some((p) => p.figura === potez.figura && isto(p.na, na)) ? null : 'Potez nije dopušten.';
}

// ---------- red prednosti ----------

export function redPrednosti(s) {
  return s.igraci
    .map((igrac, i) => ({ i, igrac, kralj: kraljOd(s, i) }))
    .filter((x) => x.igrac.ziv)
    .sort((a, b) =>
      b.igrac.uzeo - a.igrac.uzeo || // 1. više uzetih figura
      udaljenost(a.kralj, s.sunce) - udaljenost(b.kralj, s.sunce) || // 2. bliže suncu
      b.kralj.c - a.kralj.c || // 3. istočnije
      b.kralj.r - a.kralj.r) // 4. južnije
    .map((x) => x.i);
}

// ---------- krug ----------

// potezi: { [igrac]: { figura, na: { r, c } } }. Tko nije u popisu, preskače krug (isteklo vrijeme).
// Vraća { stanje, dogadaji }; događaji služe za prikaz i animacije.
export function odigrajKrug(staro, potezi) {
  if (staro.kraj) throw new Error('Igra je završena.');
  if (staro.promocija !== null) throw new Error('Prvo treba odabrati promociju.');
  for (const [i, p] of Object.entries(potezi)) {
    const greska = p && greskaPoteza(staro, Number(i), p);
    if (greska) throw new Error(`${staro.igraci[i]?.ime ?? i}: ${greska}`);
  }

  const s = kopija(staro);
  const dogadaji = [];
  let uzimanja = 0;

  for (const i of redPrednosti(staro)) {
    const igrac = s.igraci[i];
    const potez = potezi[i];
    if (!igrac.ziv) {
      dogadaji.push({ vrsta: 'propao', igrac: i, razlog: 'kralj je uzet' });
      continue;
    }
    igrac.zadnjaFigura = null;
    if (!potez) {
      dogadaji.push({ vrsta: 'preskok', igrac: i });
      continue;
    }
    const f = s.figure.find((x) => x.id === potez.figura);
    if (!f) {
      dogadaji.push({ vrsta: 'propao', igrac: i, razlog: 'figura je uzeta' });
      continue;
    }
    // Pješak koji je krenuo uzeti figuru dolazi na polje i ako je meta pobjegla.
    const pjesakUzima = f.tip === 'P' && f.r !== potez.na.r && f.c !== potez.na.c;
    if (!pjesakUzima && !doseg(s, f).some((p) => isto(p, potez.na))) {
      dogadaji.push({ vrsta: 'propao', igrac: i, razlog: 'put je zatvoren' });
      continue;
    }

    const meta = figuraNa(s, potez.na.r, potez.na.c);
    const od = { r: f.r, c: f.c };
    if (meta) {
      s.figure = s.figure.filter((x) => x !== meta);
      igrac.uzeo++;
      uzimanja++;
    }
    f.r = potez.na.r;
    f.c = potez.na.c;
    igrac.zadnjaFigura = f.id;
    const dogadaj = { vrsta: 'potez', igrac: i, figura: f.id, od, na: { ...potez.na }, uzeta: meta?.id ?? null };
    const postaje = FIGURE[f.tip][jeKopno(s, f.r, f.c) ? 'naKopnu' : 'naMoru'];
    if (postaje) f.tip = dogadaj.postaje = postaje;
    dogadaji.push(dogadaj);

    if (meta?.tip === 'K') {
      const gubitnik = meta.igrac;
      s.igraci[gubitnik].ziv = false;
      for (const x of s.figure) if (x.igrac === gubitnik) x.igrac = i;
      dogadaji.push({ vrsta: 'kraljUzet', igrac: i, gubitnik });
      const zivi = s.igraci.filter((x) => x.ziv).length;
      if (zivi === 1) {
        s.kraj = { pobjednik: i };
        dogadaji.push({ vrsta: 'pobjeda', igrac: i });
        return { stanje: s, dogadaji };
      }
    }
  }

  pomakniSunce(s, dogadaji);
  s.krug++;
  s.krugovaBezUzimanja = uzimanja ? 0 : s.krugovaBezUzimanja + 1;
  if (s.krugovaBezUzimanja >= KRUGOVA_DO_REMIJA) {
    s.kraj = { remi: true };
    s.promocija = null;
    dogadaji.push({ vrsta: 'remi' });
  }
  return { stanje: s, dogadaji };
}

// ---------- sunce i promocija ----------

const sredina = (s) => (s.visina - 1) / 2;

// Najistočnije slobodno polje u redu, istočno od stupca "zapadnaGranica".
function najistocnijeSlobodno(s, r, zapadnaGranica) {
  for (let c = s.sirina - 1; c > zapadnaGranica; c--) if (!figuraNa(s, r, c)) return { r, c };
  return null;
}

function pomakniSunce(s, dogadaji) {
  const od = { ...s.sunce };
  const preskocene = [];
  let na = null;

  for (let c = od.c - 1; c >= 0; c--) {
    const f = figuraNa(s, od.r, c);
    if (!f) {
      na = { r: od.r, c };
      break;
    }
    preskocene.push(f);
  }

  if (!na) {
    // Kraj karte: natrag na istok srednje paralele, a niže samo ako je puna.
    const redovi = [];
    for (let r = sredina(s); r < s.visina; r++) redovi.push(r);
    for (let r = sredina(s) - 1; r >= 0; r--) redovi.push(r);
    for (const r of redovi) {
      na = najistocnijeSlobodno(s, r, r === od.r ? od.c : -1);
      if (na) break;
    }
    if (!na) na = od;
    else preskocene.push(...s.figure.filter((f) => f.r === na.r && f.c > na.c));
  }

  s.sunce = na;
  dogadaji.push({ vrsta: 'sunce', od, na: { ...na }, preskoceno: preskocene.map((f) => f.id) });

  if (preskocene.length === 1 && preskocene[0].tip === 'P') {
    const p = preskocene[0];
    if (jeKopno(s, p.r, p.c)) {
      s.promocija = p.id;
      dogadaji.push({ vrsta: 'cekaPromociju', igrac: p.igrac, figura: p.id });
    } else {
      p.tip = 'B';
      dogadaji.push({ vrsta: 'promocija', igrac: p.igrac, figura: p.id, tip: 'B' });
    }
  }
}

export function odaberiPromociju(staro, igrac, tip) {
  const p = staro.figure.find((f) => f.id === staro.promocija);
  if (!p || p.igrac !== igrac) throw new Error('Ovaj igrač nema promociju.');
  if (!PROMOCIJE.includes(tip)) throw new Error('U tu figuru pješak se ne može promovirati.');
  const s = kopija(staro);
  s.figure.find((f) => f.id === p.id).tip = tip;
  s.promocija = null;
  return s;
}
