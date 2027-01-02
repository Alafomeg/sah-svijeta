// NATION WAR: spajanje dviju država, razmještaj vojski i igra naizmjence.
// Kretanje figura je isto kao u World Waru (pravila.js). Bez izgleda i bez interneta.
import { FIGURE, PROMOCIJE } from './podaci/figure.js';
import { SVE_DRZAVE } from './podaci/drzave.js';
import { POLOZAJI } from './podaci/polozaji.js';
import { doseg, dopusteniPotezi, greskaPoteza, figuraNa, jeKopno, udaljenost, odaberiPromociju, KRUGOVA_DO_REMIJA } from './pravila.js';

export const VERZIJA_NATION = 'nation-2';

// U što se figura pretvori na tom polju, ili undefined. Neutralno polje je kopno.
const pretvorba = (s, tip, r, c) => FIGURE[tip][jeKopno(s, r, c) ? 'naKopnu' : 'naMoru'];

// ---------- spajanje karata ----------

// Kopija države (npr. sad2) je na istom mjestu kao izvorna.
const mjesto = (id) => POLOZAJI[id] ?? POLOZAJI[id.replace(/\d+$/, '')];

// Kako su dvije države položene na karti svijeta: { prva, druga, okomito }.
// prva je zapadnija, a kod okomitog spajanja sjevernija. Odlučuje smjer u kojem su udaljenije.
// Izmišljena država nema mjesto na karti, pa se spaja bočno, po abecedi.
export function raspored(a, b) {
  const [x, y] = [a, b].sort();
  const p = mjesto(x), q = mjesto(y);
  if (!p || !q) return { prva: x, druga: y, okomito: false };
  const istok = (q[0] - p[0]) * Math.cos(((p[1] + q[1]) / 2) * Math.PI / 180), sjever = q[1] - p[1];
  const okomito = Math.abs(sjever) > Math.abs(istok);
  return (okomito ? sjever > 0 : istok < 0) ? { prva: y, druga: x, okomito } : { prva: x, druga: y, okomito };
}

// Spaja dvije države: dva cijela pravokutnika iz editora dodiruju se sredinama stranica, bez dodatnih polja.
// Rezultat ne ovisi o redoslijedu kojim su zadane.
// drzave: podaci država; editor karata ovdje daje i one koje još nisu spremljene.
//   lijeva, desna: kod okomitog spajanja to su gornja i donja
//   teren: '#' kopno, '~' more, '.' neutralno kopno, ' ' nema polja
//   vlasnik: 'L' polje lijeve države, 'D' desne, '.' neutralno, ' ' nema polja
export function spojiDrzave(a, b, drzave = SVE_DRZAVE) {
  if (a === b) throw new Error('Države moraju biti različite.');
  const { prva: lijeva, druga: desna, okomito } = raspored(a, b);
  const L = drzave[lijeva].karta, D = drzave[desna].karta;
  const visina = okomito ? L.length + D.length : Math.max(L.length, D.length);
  const sirina = okomito ? Math.max(L[0].length, D[0].length) : L[0].length + D[0].length;
  const sredina = (cijelo, dio) => Math.floor((cijelo - dio) / 2);
  const pocetak = okomito
    ? { [lijeva]: { r: 0, c: sredina(sirina, L[0].length) }, [desna]: { r: L.length, c: sredina(sirina, D[0].length) } }
    : { [lijeva]: { r: sredina(visina, L.length), c: 0 }, [desna]: { r: sredina(visina, D.length), c: L[0].length } };
  const teren = Array.from({ length: visina }, () => Array(sirina).fill(' '));
  const vlasnik = Array.from({ length: visina }, () => Array(sirina).fill(' '));
  for (const [karta, { r: r0, c: c0 }, tko] of [[L, pocetak[lijeva], 'L'], [D, pocetak[desna], 'D']]) {
    karta.forEach((red, r) => [...red].forEach((x, c) => {
      teren[r + r0][c + c0] = { K: '#', M: '~', '.': '.' }[x];
      vlasnik[r + r0][c + c0] = x === '.' ? '.' : tko;
    }));
  }
  return {
    id: `${lijeva}-${desna}`, lijeva, desna, okomito, sirina, visina, pocetak,
    dijelovi: [[lijeva, L], [desna, D]].map(([id, k]) => ({ ...pocetak[id], visina: k.length, sirina: k[0].length })),
    teren: teren.map((x) => x.join('')), vlasnik: vlasnik.map((x) => x.join('')),
  };
}

// ---------- razmještaj ----------

// Naprijed (prema protivniku) idu pješaci, pa lake figure, a najjače su straga.
const RED_NAPRIJED = ['P', 'G', 'S', 'N', 'E', 'L', 'O', 'T', 'D'];

function pocetnaVojska(karta, id, d) {
  const { r: r0, c: c0 } = karta.pocetak[id];
  // Položaji iz editora vrijede točno kako su spremljeni. Bez njih se vojska slaže sama.
  if (d.figure) return { zadana: true, figure: d.figure.map(([tip, r, c]) => ({ tip, r: r0 + r - 1, c: c0 + c - 1 })) };
  const kralj = { r: r0 + d.kralj[0] - 1, c: c0 + d.kralj[1] - 1 };
  // naprijed: koliko je polje blizu protivniku; bocno: položaj po drugoj osi
  const [os, druga] = karta.okomito ? ['r', 'c'] : ['c', 'r'];
  const naprijed = (x) => x[os] * (id === karta.lijeva ? 1 : -1);
  const bocno = (x) => x[druga];
  const najblize = (vrsta) => d.karta.flatMap((red, r) => [...red].flatMap((x, c) => (x === vrsta ? [{ r: r + r0, c: c + c0 }] : [])))
    .filter((x) => x.r !== kralj.r || x.c !== kralj.c)
    .sort((a, b) => udaljenost(a, kralj) - udaljenost(b, kralj) || Math.hypot(a.r - kralj.r, a.c - kralj.c) - Math.hypot(b.r - kralj.r, b.c - kralj.c) || naprijed(b) - naprijed(a) || bocno(a) - bocno(b));
  const kopnene = RED_NAPRIJED.flatMap((tip) => Array(d.vojska[tip] ?? 0).fill(tip));
  const kopno = najblize('K'), more = najblize('M');
  const brodova = d.vojska.B ?? 0;
  if (kopnene.length > kopno.length || brodova > more.length) throw new Error('Vojska ne stane na kartu: ' + d.ime);
  const mjesta = kopno.slice(0, kopnene.length).sort((a, b) => naprijed(b) - naprijed(a) || Math.abs(bocno(a) - bocno(kralj)) - Math.abs(bocno(b) - bocno(kralj)) || bocno(a) - bocno(b));
  return {
    kralj,
    figure: [{ tip: 'K', ...kralj }, ...kopnene.map((tip, i) => ({ tip, ...mjesta[i] })), ...more.slice(0, brodova).map((x) => ({ tip: 'B', ...x }))],
    // Sva polja na koja figura smije ako je treba premjestiti, od najbližeg kralju.
    slobodna: { K: kopno, M: more },
  };
}

const vrijednost = (tip) => (tip === 'K' ? 1000 : FIGURE[tip].bodovi);

// Koliko je položaj opasan: figure koje se mogu uzeti prvim potezom, a kralj iznad svega.
function opasnost(s) {
  let zbroj = 0;
  for (const i of [0, 1]) {
    const mete = new Set();
    for (const f of s.figure) if (f.igrac === i) for (const na of doseg(s, f)) mete.add(figuraNa(s, na.r, na.c));
    for (const m of mete) if (m) zbroj += vrijednost(m.tip);
  }
  return zbroj;
}

// Ako netko prvim potezom može uzeti figuru, vojske se malo preslože. Uvijek isto za isti par.
function smiri(s, vojske) {
  let sada = opasnost(s);
  for (let krug = 0; sada && krug < 6; krug++) {
    let najbolje = null;
    for (const f of s.figure) {
      if (f.tip === 'K') continue;
      const v = vojske[f.igrac];
      if (v.zadana) continue;
      const moguca = v.slobodna[f.tip === 'B' ? 'M' : 'K'].filter((x) => udaljenost(x, v.kralj) <= 4);
      for (const na of moguca) {
        const drugi = figuraNa(s, na.r, na.c);
        if (drugi === f || drugi?.tip === f.tip) continue;
        const od = { r: f.r, c: f.c };
        Object.assign(f, na);
        if (drugi) Object.assign(drugi, od);
        const nova = opasnost(s) + udaljenost(f, v.kralj) / 100;
        if (nova < (najbolje?.nova ?? sada)) najbolje = { f, drugi, od, na, nova };
        Object.assign(f, od);
        if (drugi) Object.assign(drugi, na);
      }
    }
    if (!najbolje) return;
    Object.assign(najbolje.f, najbolje.na);
    if (najbolje.drugi) Object.assign(najbolje.drugi, najbolje.od);
    sada = Math.floor(najbolje.nova);
  }
}

const razmjestaji = new WeakMap(); // spojena karta i razmještaj računaju se jednom po paru

function pripremi(a, b, drzave) {
  const kljuc = [a, b].sort().join();
  if (!razmjestaji.has(drzave)) razmjestaji.set(drzave, new Map());
  const parovi = razmjestaji.get(drzave);
  if (!parovi.has(kljuc)) {
    const karta = spojiDrzave(a, b, drzave);
    const strane = [karta.lijeva, karta.desna];
    const vojske = strane.map((id) => pocetnaVojska(karta, id, drzave[id]));
    const s = { ...stanje(karta), igraci: [{ strana: 'L' }, { strana: 'D' }], figure: vojske.flatMap((v, igrac) => v.figure.map((f) => ({ ...f, igrac }))) };
    smiri(s, vojske);
    parovi.set(kljuc, { karta, figure: s.figure.map(({ igrac, ...f }) => ({ ...f, drzava: strane[igrac] })) });
  }
  return parovi.get(kljuc);
}

// ---------- partija ----------

// Isti oblik stanja kao u World Waru, pa kretanje i prikaz rade s njim bez promjena.
const stanje = (karta) => ({
  verzija: VERZIJA_NATION, karta: karta.id, sirina: karta.sirina, visina: karta.visina, teren: karta.teren, vlasnik: karta.vlasnik, okomito: karta.okomito, pocetak: karta.pocetak,
  krug: 1, polupoteza: 0, bezUzimanja: 0, sunce: { r: -9, c: -9 }, promocija: null, kraj: null,
});

// drzave: [id prvog igrača, id drugog]; prvi: tko počinje (0 ili 1).
export function novaNation(drzave, prvi, podaci = SVE_DRZAVE) {
  const { karta, figure } = pripremi(...drzave, podaci);
  return {
    ...stanje(karta),
    naPotezu: prvi,
    igraci: drzave.map((id) => ({ ime: podaci[id].ime, drzava: id, strana: id === karta.lijeva ? 'L' : 'D', kraljSkace: false, ziv: true, uzeo: 0, zadnjaFigura: null })),
    figure: figure.map(({ drzava, ...f }, id) => ({ id, ...f, igrac: drzave.indexOf(drzava) })),
  };
}

// Tko u početnom položaju prvim potezom može uzeti kralja: [{ igrac, figura }]. Prazno je u redu.
export const napadiNaKralja = (s) => [0, 1].flatMap((i) => dopusteniPotezi(s, i)
  .filter((p) => figuraNa(s, p.na.r, p.na.c)?.tip === 'K')
  .map((p) => ({ igrac: i, figura: s.figure.find((f) => f.id === p.figura) })));

// Zadnje kopneno polje država gledano prema protivniku (neutralna se ne broje), ako je u njegovoj državi. Inače null.
// Gleda se red i vraća stupac, a kod okomitog spajanja gleda se stupac i vraća red.
export function poljePromocije(s, igrac, linija) {
  const lijevi = s.igraci[igrac].strana === 'L';
  const polja = s.okomito ? s.teren.map((x) => x[linija]).join('') : s.teren[linija];
  const k = lijevi ? polja.lastIndexOf('#') : polja.indexOf('#');
  if (k < 0) return null;
  return (s.okomito ? s.vlasnik[k][linija] : s.vlasnik[linija][k]) === (lijevi ? 'D' : 'L') ? k : null;
}
const naPromociji = (s, f) => f.tip === 'P' && (s.okomito ? poljePromocije(s, f.igrac, f.c) === f.r : poljePromocije(s, f.igrac, f.r) === f.c);

function zavrsiPotez(s) {
  s.polupoteza++;
  s.krug = Math.floor(s.polupoteza / 2) + 1;
  s.naPotezu = 1 - s.naPotezu;
  if (s.bezUzimanja >= 2 * KRUGOVA_DO_REMIJA) s.kraj = { remi: true };
  return s;
}

// potez: { figura, na: { r, c } }, ili null ako igrač nema nijedan dopušten potez.
// Vraća { stanje, dogadaji } kao u World Waru. Ako je s.promocija postavljena, isti igrač još bira figuru.
export function odigrajPotez(staro, potez) {
  if (staro.kraj) throw new Error('Igra je završena.');
  if (staro.promocija !== null) throw new Error('Prvo treba odabrati promociju.');
  const i = staro.naPotezu;
  const greska = greskaPoteza(staro, i, potez);
  if (greska) throw new Error(greska);
  const s = structuredClone(staro);
  if (!potez) {
    s.bezUzimanja++;
    return { stanje: zavrsiPotez(s), dogadaji: [{ vrsta: 'preskok', igrac: i }] };
  }
  const f = s.figure.find((x) => x.id === potez.figura);
  const od = { r: f.r, c: f.c };
  const meta = figuraNa(s, potez.na.r, potez.na.c);
  if (meta) s.figure = s.figure.filter((x) => x !== meta);
  s.bezUzimanja = meta ? 0 : s.bezUzimanja + 1;
  if (meta) s.igraci[i].uzeo++;
  f.r = potez.na.r;
  f.c = potez.na.c;
  const dogadaj = { vrsta: 'potez', igrac: i, figura: f.id, od, na: { r: f.r, c: f.c }, uzeta: meta?.id ?? null };
  const postaje = pretvorba(s, f.tip, f.r, f.c);
  if (postaje) f.tip = dogadaj.postaje = postaje;
  if (meta?.tip === 'K') {
    s.igraci[meta.igrac].ziv = false;
    s.kraj = { pobjednik: i };
    return { stanje: s, dogadaji: [dogadaj] };
  }
  if (naPromociji(s, f)) {
    s.promocija = f.id;
    return { stanje: s, dogadaji: [dogadaj] };
  }
  return { stanje: zavrsiPotez(s), dogadaji: [dogadaj] };
}

export function promoviraj(staro, tip) {
  if (!PROMOCIJE.includes(tip)) throw new Error('U tu figuru pješak se ne može promovirati.');
  return zavrsiPotez(odaberiPromociju(staro, staro.naPotezu, tip));
}

// Igraču na potezu isteklo je vrijeme, pa gubi.
export const istekloVrijemeNation = (s) => ({ ...s, kraj: { pobjednik: 1 - s.naPotezu, vrijeme: true } });

// Polja na koja igrač koji čeka smije figurom f najaviti potez (premove):
// sva na koja će moći barem nakon jednog protivnikovog poteza.
export function poljaPremoveaNation(s, f) {
  const nadjena = new Map();
  const dodaj = (nadji) => { for (const p of doseg(s, f, nadji)) nadjena.set(p.r * s.sirina + p.c, { r: p.r, c: p.c }); };
  dodaj();
  const ploca = new Map(s.figure.map((x) => [x.r * s.sirina + x.c, x]));
  for (const x of s.figure) {
    if (x.igrac === f.igrac) continue;
    for (const na of doseg(s, x)) {
      if (na.r === f.r && na.c === f.c) continue; // tada figure f više nema
      dodaj((_, r, c) => (r === na.r && c === na.c ? x : r === x.r && c === x.c ? null : ploca.get(r * s.sirina + c) ?? null));
    }
  }
  return [...nadjena.values()];
}

// ---------- računalo ----------

// Gleda svoj potez, najbolji protivnikov odgovor i može li uzvratiti. slucajno se u provjerama zadaje.
export function potezRacunalaNation(staro, slucajno = Math.random) {
  const s = { ...staro, figure: staro.figure.map((f) => ({ ...f })) };
  const ja = s.naPotezu, on = 1 - ja;
  const ploca = Array.from({ length: s.visina }, () => Array(s.sirina).fill(null));
  for (const f of s.figure) ploca[f.r][f.c] = f;
  const nadji = (_, r, c) => ploca[r]?.[c] ?? null;
  const potezi = (i) => s.figure.filter((f) => f.igrac === i && !f.uzeta).flatMap((f) => doseg(s, f, nadji).map((na) => ({ f, na })));
  const kralj = s.figure.find((f) => f.tip === 'K' && f.igrac === on);
  const moj = s.figure.find((f) => f.tip === 'K' && f.igrac === ja);

  // Odigra potez na radnoj ploči, izračuna i vrati sve natrag.
  function probaj({ f, na }, radi) {
    const { r, c, tip } = f;
    const meta = ploca[na.r][na.c];
    ploca[r][c] = null;
    ploca[na.r][na.c] = f;
    if (meta) meta.uzeta = true;
    f.r = na.r;
    f.c = na.c;
    f.tip = pretvorba(s, tip, f.r, f.c) ?? tip;
    let dobitak = meta ? vrijednost(meta.tip) : 0;
    if (naPromociji(s, f)) {
      f.tip = 'D';
      dobitak += 8;
    }
    const x = radi(dobitak);
    Object.assign(f, { r, c, tip });
    if (meta) meta.uzeta = false;
    ploca[na.r][na.c] = meta;
    ploca[r][c] = f;
    return x;
  }
  const napada = (i, meta) => s.figure.some((f) => f.igrac === i && !f.uzeta && doseg(s, f, nadji).some((p) => p.r === meta.r && p.c === meta.c));

  const moji = potezi(ja);
  const pobjeda = moji.find(({ na }) => ploca[na.r][na.c] === kralj);
  if (pobjeda) return { figura: pobjeda.f.id, na: pobjeda.na };
  let najbolji = null;
  for (const p of moji) {
    const prije = udaljenost(p.f, kralj);
    const ocjena = probaj(p, (dobitak) => {
      const odgovori = potezi(on);
      let gubitak = 0;
      for (const o of odgovori) {
        const meta = ploca[o.na.r][o.na.c];
        if (!meta) continue;
        if (meta === moj) return -1000;
        const uzeo = vrijednost(meta.tip);
        if (uzeo <= gubitak) continue;
        // Ako mogu uzvratiti, gubim samo razliku.
        gubitak = Math.max(gubitak, probaj(o, () => uzeo - (napada(ja, o.f) ? vrijednost(o.f.tip) : 0)));
      }
      // Napad na kralja: ako nijedan odgovor ne pomaže, to je pobjeda.
      let sah = 0;
      if (napada(ja, kralj)) sah = odgovori.some((o) => probaj(o, () => !napada(ja, kralj) )) ? 0.4 : 500;
      return dobitak - gubitak + sah;
    });
    const priblizavanje = p.f.tip === 'K' ? 0 : (prije - udaljenost(p.na, kralj)) * 0.06;
    const ukupno = ocjena + priblizavanje + slucajno() * 0.3;
    if (!najbolji || ukupno > najbolji.ukupno) najbolji = { ukupno, potez: { figura: p.f.id, na: p.na } };
  }
  return najbolji?.potez ?? null;
}

// Računalo uvijek uzima damu.
export const PROMOCIJA_RACUNALA = 'D';
export { dopusteniPotezi };
