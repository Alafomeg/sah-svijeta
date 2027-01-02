import test from 'node:test';
import assert from 'node:assert/strict';
import { novaIgra, doseg, dopusteniPotezi, greskaPoteza, redPrednosti, odigrajKrug, odaberiPromociju, nazivPolja, figuraNa, KRUGOVA_DO_REMIJA } from '../igra/pravila.js';
import { FIGURE } from '../igra/podaci/figure.js';
import { SVJETOVI } from '../igra/podaci/svjetovi.js';
import * as svijet from '../alati/editor/svijet.js';
import { KARTE, IZVORNE_KARTE, VRSTE_KARTE, vrsteZa, kartaZa, ponudjeniNarodi, mozeOdabrati, postavaZa, sastavi } from '../igra/podaci/karte.js';

const pocetak = ({ karta, narodi, razmjestaj }) => novaIgra({ karta, igraci: narodi, figure: razmjestaj });

// Mala ploča iz slike: '#' kopno, '~' more. Figure: 'K0@r,c' = kralj igrača 0.
function ploca(teren, figure, { sunce } = {}) {
  const f = figure.split(' ').map((x) => {
    const [, tip, igrac, r, c] = x.match(/^(\w)(\d+)@(\d+),(\d+)$/);
    return { tip, igrac: +igrac, r: +r, c: +c };
  });
  const n = Math.max(...f.map((x) => x.igrac)) + 1;
  return novaIgra({
    karta: { id: 'test', sirina: teren[0].length, visina: teren.length, teren },
    igraci: Array.from({ length: n }, (_, i) => ({ ime: 'I' + i })), figure: f, sunce,
  });
}
const kopno = (v, s) => Array(v).fill('#'.repeat(s));
const id = (s, r, c) => s.figure.find((f) => f.r === r && f.c === c).id;
const polja = (s, r, c) => doseg(s, s.figure.find((f) => f.r === r && f.c === c)).map((p) => p.r + ',' + p.c).sort();
const potez = (s, r, c, r2, c2) => ({ figura: id(s, r, c), na: { r: r2, c: c2 } });
const SUNCE = { sunce: { r: 0, c: 0 } };

test('pješak: oba primjera sa skice', () => {
  const s = ploca(kopno(9, 9), 'K0@4,3 P0@3,2 P0@3,3 P0@3,6 P0@4,6 K1@8,8 S1@2,1 S1@2,3 S1@4,1 S1@2,7 S1@4,7', SUNCE);
  // uz kralja: 1 ili 2 polja na sjever i zapad, uzimanje na tri strane
  assert.deepEqual(polja(s, 3, 2), ['1,2', '2,1', '2,2', '2,3', '3,0', '3,1', '4,1']);
  assert.deepEqual(polja(s, 3, 6), ['2,7', '3,7', '4,7']);
});

test('pješak ne ide dijagonalno bez mete', () => {
  const s = ploca(kopno(7, 7), 'K0@3,1 P0@3,4 K1@6,6', SUNCE);
  assert.deepEqual(polja(s, 3, 4), ['3,5']);
});

test('kopno i more: svih 7 strelica sa skice', () => {
  const vodoravno = (red) => {
    const s = ploca([red + '#', '#'.repeat(red.length + 1), '#'.repeat(red.length + 1)], `T0@0,0 K0@2,0 K1@2,${red.length}`, { sunce: { r: 1, c: red.length } });
    return doseg(s, s.figure[0]).some((p) => p.r === 0 && p.c === red.length - 1);
  };
  for (const r of ['#~~~', '###', '~~#', '~~~']) assert.equal(vodoravno(r), true, r);
  for (const r of ['#~~#', '#~#~', '~##~']) assert.equal(vodoravno(r), false, r);
});

test('skakač i slon: dovoljan je jedan dopušten put', () => {
  // Preko sredine je more, a drugi put je sav po kopnu.
  const s = ploca(['#####', '~####', '#####', '#####', '#####'], 'S0@2,0 N0@3,0 K0@4,4 K1@0,4', { sunce: { r: 4, c: 3 } });
  assert.ok(polja(s, 2, 0).includes('0,1'));
  assert.ok(polja(s, 3, 0).includes('0,1'));
  const z = ploca(['#####', '~~###', '#####', '#####', '#####'], 'S0@2,0 K0@4,4 K1@0,4', { sunce: { r: 4, c: 3 } });
  assert.ok(!polja(z, 2, 0).includes('0,1'));
});

test('kočija mora preskočiti točno jednu figuru', () => {
  const s = ploca(kopno(3, 9), 'O0@0,0 P0@0,2 S1@0,5 S1@0,7 K0@2,0 K1@2,8', { sunce: { r: 1, c: 8 } });
  assert.deepEqual(polja(s, 0, 0), ['0,3', '0,4', '0,5']);
});

test('mongolski kralj kreće se kao skakač i smije dva puta zaredom', () => {
  const s = novaIgra({
    karta: { id: 'test', sirina: 7, visina: 7, teren: kopno(7, 7) },
    igraci: [{ ime: 'Mongoli', kraljSkace: true }, { ime: 'Kina' }],
    figure: [{ tip: 'K', igrac: 0, r: 3, c: 3 }, { tip: 'P', igrac: 0, r: 2, c: 3 }, { tip: 'K', igrac: 1, r: 1, c: 4 }], sunce: { r: 0, c: 0 },
  });
  assert.deepEqual(polja(s, 3, 3), ['1,2', '1,4', '2,1', '2,5', '4,1', '4,5', '5,2', '5,4']);
  assert.deepEqual(polja(s, 1, 4), ['0,3', '0,4', '0,5', '1,3', '1,5', '2,3', '2,4', '2,5']);
  const { stanje } = odigrajKrug(s, { 0: potez(s, 3, 3, 4, 5) });
  assert.ok(dopusteniPotezi(stanje, 0).some((p) => p.figura === id(stanje, 4, 5)));
  assert.deepEqual(odigrajKrug(s, { 0: potez(s, 3, 3, 1, 4) }).stanje.kraj, { pobjednik: 0 });
});

test('Mongoli su na svakoj karti samo konji i kralj na konju', () => {
  const s = Object.values(IZVORNE_KARTE).flatMap((k) => k.narodi.filter((n) => n.ime === 'Mongoli'));
  assert.equal(s.length, 5);
  for (const n of s) assert.ok(n.kraljSkace && /^KS{13}$/.test(n.vojska) && !n.brodova);
});

test('deva staje na svako drugo polje i preskače', () => {
  const s = ploca(kopno(3, 9), 'E0@0,0 P0@0,1 S1@0,4 K0@2,0 K1@2,8', { sunce: { r: 1, c: 8 } });
  assert.deepEqual(polja(s, 0, 0), ['0,2', '0,4', '0,6', '0,8']);
});

test('stražar ide samo ravno, brod po moru i do prvog kopnenog polja', () => {
  const s = ploca(['~~~#~', '~~~#~', '#####'], 'B0@0,0 G0@2,2 K0@2,0 K1@2,4', { sunce: { r: 1, c: 4 } });
  assert.deepEqual(polja(s, 0, 0), ['0,1', '0,2', '0,3', '1,0', '1,1']);
  assert.deepEqual(polja(s, 2, 2), ['1,2', '2,1', '2,3']);
});

test('brod na kopnu postaje stražar, a stražar na moru brod', () => {
  const s = ploca(['~~~##', '~~~##', '#####'], 'B0@0,0 G1@1,3 S1@0,3 K0@2,0 K1@2,4', { sunce: { r: 1, c: 4 } });
  const { stanje, dogadaji } = odigrajKrug(s, { 0: potez(s, 0, 0, 0, 3), 1: potez(s, 1, 3, 1, 2) });
  assert.equal(figuraNa(stanje, 0, 3).tip, 'G'); // uzeo skakača i iskrcao se
  assert.equal(figuraNa(stanje, 1, 2).tip, 'B');
  assert.deepEqual(dogadaji.filter((d) => d.vrsta === 'potez').map((d) => d.postaje).sort(), ['B', 'G']);
  assert.equal(stanje.igraci[0].uzeo, 1);
  // I dalje je to ista figura, pa ne smije igrati dva puta zaredom.
  assert.ok(!dopusteniPotezi(stanje, 0).some((p) => p.figura === id(stanje, 0, 3)));
});

test('sunce se ne može proći, uzeti ni preskočiti', () => {
  const s = ploca(kopno(3, 7), 'T0@0,0 E0@1,1 K0@2,0 K1@2,6', { sunce: { r: 0, c: 3 } });
  assert.ok(!polja(s, 0, 0).some((p) => ['0,3', '0,4'].includes(p)));
  const e = ploca(kopno(3, 7), 'E0@0,2 K0@2,0 K1@2,6', { sunce: { r: 0, c: 3 } });
  assert.ok(!polja(e, 0, 2).includes('0,4'));
});

test('red prednosti: primjer sa skice (crni, zeleni, bijeli)', () => {
  // 0 = bijeli, 1 = zeleni, 2 = crni
  const s = ploca(kopno(17, 25), 'K0@10,11 K1@5,12 K2@5,16', { sunce: { r: 7, c: 14 } });
  assert.deepEqual(redPrednosti(s), [2, 1, 0]);
  s.igraci[0].uzeo = 1;
  assert.deepEqual(redPrednosti(s), [0, 2, 1]);
  const j = ploca(kopno(9, 9), 'K0@2,6 K1@6,6', { sunce: { r: 4, c: 4 } });
  assert.deepEqual(redPrednosti(j), [1, 0], 'kad je sve jednako, prvi je južniji');
});

test('dva pješaka se napadaju: prvi uzima, drugom potez propada', () => {
  const s = ploca(kopno(9, 9), 'K0@7,7 P0@5,5 K1@1,1 P1@4,4', { sunce: { r: 8, c: 8 } });
  const { stanje, dogadaji } = odigrajKrug(s, { 0: potez(s, 5, 5, 4, 4), 1: potez(s, 4, 4, 5, 5) });
  assert.equal(stanje.igraci[0].uzeo, 1);
  assert.equal(stanje.figure.length, 3);
  assert.equal(dogadaji.find((d) => d.igrac === 1).razlog, 'figura je uzeta');
});

test('pobjegla meta: pješak i top svejedno dolaze na polje', () => {
  const s = ploca(kopno(9, 9), 'K1@7,7 S1@4,4 K0@1,1 P0@3,3', { sunce: { r: 8, c: 8 } });
  const { stanje } = odigrajKrug(s, { 1: potez(s, 4, 4, 6, 3), 0: potez(s, 3, 3, 4, 4) });
  assert.ok(stanje.figure.some((f) => f.tip === 'P' && f.r === 4 && f.c === 4));
  assert.equal(stanje.igraci[0].uzeo, 0);
});

test('zatvoren put: potez propada; figura na odredištu se uzima', () => {
  const s = ploca(kopno(5, 9), 'K1@3,8 T1@4,4 K0@4,0 T0@0,0 P1@2,7', { sunce: { r: 4, c: 8 } });
  const zatvoren = odigrajKrug(s, { 1: potez(s, 4, 4, 0, 4), 0: potez(s, 0, 0, 0, 7) });
  assert.equal(zatvoren.dogadaji.find((d) => d.igrac === 0).razlog, 'put je zatvoren');
  assert.equal(zatvoren.stanje.igraci[0].zadnjaFigura, null, 'propali potez ne zaključava figuru');
  const uzima = odigrajKrug(s, { 1: potez(s, 4, 4, 0, 4), 0: potez(s, 0, 0, 0, 4) });
  assert.equal(uzima.stanje.igraci[0].uzeo, 1);
});

test('ista figura ne smije dva puta zaredom, osim kralja', () => {
  let s = ploca(kopno(7, 7), 'K0@6,0 T0@0,0 K1@6,6', { sunce: { r: 3, c: 6 } });
  const top = id(s, 0, 0);
  s = odigrajKrug(s, { 0: potez(s, 0, 0, 0, 1), 1: potez(s, 6, 6, 5, 6) }).stanje;
  assert.match(greskaPoteza(s, 0, { figura: top, na: { r: 0, c: 2 } }), /nije dopušten/);
  assert.equal(greskaPoteza(s, 1, potez(s, 5, 6, 6, 6)), null);
  s = odigrajKrug(s, { 0: potez(s, 6, 0, 5, 0) }).stanje;
  assert.equal(greskaPoteza(s, 0, { figura: top, na: { r: 0, c: 2 } }), null);
});

test('uzimanje kralja: vojska prelazi, gubitnikov potez propada, broji se jedna figura', () => {
  const s = ploca(kopno(7, 9), 'K0@0,8 T0@0,0 K1@6,0 T1@5,5 P1@4,1 K2@6,8', { sunce: { r: 3, c: 8 } });
  const { stanje, dogadaji } = odigrajKrug(s, { 0: potez(s, 0, 0, 6, 0), 1: potez(s, 5, 5, 5, 6) });
  assert.equal(stanje.igraci[1].ziv, false);
  assert.equal(stanje.igraci[0].uzeo, 1);
  assert.equal(stanje.figure.filter((f) => f.igrac === 0).length, 4);
  assert.equal(stanje.figure.find((f) => f.tip === 'T' && f.c === 5).r, 5);
  assert.equal(dogadaji.find((d) => d.igrac === 1).razlog, 'kralj je uzet');
  assert.equal(stanje.kraj, null);
  assert.ok(dopusteniPotezi(stanje, 0).some((p) => p.figura === id(stanje, 5, 5)), 'osvojena figura može igrati');
});

test('zadnji kralj pobjeđuje', () => {
  const s = ploca(kopno(5, 5), 'K0@4,4 T0@0,0 K1@0,3', { sunce: { r: 2, c: 4 } });
  assert.deepEqual(odigrajKrug(s, { 0: potez(s, 0, 0, 0, 3) }).stanje.kraj, { pobjednik: 0 });
});

test('sunce: ide na zapad, preskače, vraća se na istok i spušta se kad je red pun', () => {
  let s = ploca(kopno(3, 4), 'K0@0,0 K1@0,3');
  assert.deepEqual(s.sunce, { r: 1, c: 3 });
  const put = [];
  for (let i = 0; i < 4; i++) { s = odigrajKrug(s, {}).stanje; put.push(s.sunce.c); }
  assert.deepEqual(put, [2, 1, 0, 3]);
  s = ploca(kopno(3, 4), 'K0@0,0 K1@0,3 S0@1,1 S0@1,2', { sunce: { r: 1, c: 3 } });
  assert.deepEqual(odigrajKrug(s, {}).stanje.sunce, { r: 1, c: 0 });
  s = ploca(kopno(3, 4), 'K0@0,0 K1@0,3 S0@1,0 S0@1,1 S0@1,2', { sunce: { r: 1, c: 3 } });
  s = odigrajKrug(s, {}).stanje;
  assert.deepEqual(s.sunce, { r: 2, c: 3 }, 'red je pun, ide niže');
  for (let i = 0; i < 4; i++) s = odigrajKrug(s, {}).stanje;
  assert.deepEqual(s.sunce, { r: 1, c: 3 }, 'u sljedećem prolazu natrag na sredinu');
});

test('promocija: samo ako sunce preskoči točno jednog pješaka', () => {
  let s = ploca(kopno(3, 5), 'K0@0,0 K1@0,4 P0@1,3');
  s = odigrajKrug(s, {}).stanje;
  assert.equal(s.promocija, id(s, 1, 3));
  assert.throws(() => odigrajKrug(s, {}), /promociju/);
  assert.throws(() => odaberiPromociju(s, 0, 'K'));
  assert.throws(() => odaberiPromociju(s, 1, 'D'));
  s = odaberiPromociju(s, 0, 'D');
  assert.equal(s.figure.find((f) => f.r === 1).tip, 'D');

  const dva = odigrajKrug(ploca(kopno(3, 5), 'K0@0,0 K1@0,4 P0@1,3 P1@1,2'), {}).stanje;
  assert.equal(dva.promocija, null);
  const more = odigrajKrug(ploca(['#####', '#~~~~', '#####'], 'K0@0,0 K1@0,4 P0@1,3'), {}).stanje;
  assert.equal(more.figure.find((f) => f.r === 1).tip, 'B');
  assert.equal(more.promocija, null);
});

test('remi nakon 30 krugova bez uzimanja; preskakanje samo bez poteza', () => {
  let s = ploca(kopno(5, 5), 'K0@0,0 K1@4,4');
  assert.match(greskaPoteza(s, 0, null), /Preskočiti/);
  for (let i = 0; i < KRUGOVA_DO_REMIJA; i++) {
    assert.equal(s.kraj, null);
    s = odigrajKrug(s, {}).stanje;
  }
  assert.deepEqual(s.kraj, { remi: true });
});

test('nedopušten potez se odbija, a staro stanje ostaje netaknuto', () => {
  const s = ploca(kopno(7, 7), 'K0@6,0 T0@0,0 K1@6,6', { sunce: { r: 3, c: 6 } });
  const prije = JSON.stringify(s);
  assert.throws(() => odigrajKrug(s, { 1: potez(s, 0, 0, 0, 1) }), /nije dopušten/);
  odigrajKrug(s, { 0: potez(s, 0, 0, 0, 1) });
  assert.equal(JSON.stringify(s), prije);
});

for (let n = 2; n <= 12; n++) test(`${n} igrača: svi narodi postoje i nijedan kralj nije napadnut`, () => {
  for (const vrsta of Object.keys(VRSTE_KARTE)) {
    const opis = postavaZa(n, [], vrsta);
    const s = pocetak(opis);
    assert.equal(new Set(opis.narodi.map((x) => x.ime)).size, n);
    if (!SVJETOVI[opis.id]) for (let i = 0; i < n; i++) for (const p of dopusteniPotezi(s, i)) assert.notEqual(figuraNa(s, p.na.r, p.na.c)?.tip, 'K');
  }
});

test('brodovi na svim kartama počinju na otvorenom moru, a sve karte osim velike imaju okvir mora', () => {
  for (const { karta, razmjestaj } of Object.values(IZVORNE_KARTE)) {
    const more = [razmjestaj.find((f) => f.tip === 'B')];
    const vidjeno = new Set([more[0].r + ',' + more[0].c]);
    for (const p of more) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const [r, c] = [p.r + dr, p.c + dc];
      if (karta.teren[r]?.[c] === '~' && !vidjeno.has(r + ',' + c)) { vidjeno.add(r + ',' + c); more.push({ r, c }); }
    }
    for (const f of razmjestaj) if (f.tip === 'B') assert.ok(vidjeno.has(f.r + ',' + f.c), karta.id);
    if (karta.id !== 'svijet12') assert.ok(/^~+$/.test(karta.teren[0]) && /^~+$/.test(karta.teren.at(-1)) && karta.teren.every((x) => x[0] === '~' && x.at(-1) === '~'));
  }
});

test('karte promijenjene u editoru su ispravne', () => {
  for (const [id, d] of Object.entries(SVJETOVI)) assert.deepEqual([d.id, svijet.greskaOblika(d, IZVORNE_KARTE[id]), svijet.upozorenja(d)], [id, null, []]);
});

for (const opis of Object.values(IZVORNE_KARTE)) test(opis.naziv + ': teren, bodovi i siguran početak', () => {
  const s = pocetak(opis);
  const NARODI = opis.narodi;
  assert.ok(s.figure.filter((f) => f.r === 0 && NARODI[f.igrac].ime === 'Vikinzi').length <= 1);
  for (const f of s.figure) assert.equal(s.teren[f.r][f.c], f.tip === 'B' ? '~' : '#', nazivPolja(s, f));
  NARODI.forEach((n, i) => {
    const moje = s.figure.filter((f) => f.igrac === i);
    assert.equal(moje.reduce((z, f) => z + FIGURE[f.tip].bodovi, 0), n.bodovi, n.ime);
    assert.equal(moje.length, n.vojska.length + n.brodova, n.ime);
    if (['Sijuksi', 'Maje', 'Inke'].includes(n.ime)) assert.ok(!moje.some((f) => 'TN'.includes(f.tip)));
    for (const p of dopusteniPotezi(s, i)) {
      assert.notEqual(s.figure.find((f) => f.r === p.na.r && f.c === p.na.c)?.tip, 'K', n.ime + ' napada kralja');
    }
  });
});

for (const opis of Object.values(KARTE)) test(opis.naziv + ': nasumične partije ne pokvare stanje', () => {
  for (let partija = 1; partija <= 3; partija++) {
    let x = partija;
    const slucajno = (n) => (x = (x * 48271) % 2147483647) % n;
    let s = pocetak(opis);
    for (let k = 0; k < 80 && !s.kraj; k++) {
      const potezi = {};
      s.igraci.forEach((_, i) => {
        const p = dopusteniPotezi(s, i);
        if (p.length) potezi[i] = p[slucajno(p.length)];
      });
      s = odigrajKrug(s, potezi).stanje;
      if (s.promocija !== null) s = odaberiPromociju(s, s.figure.find((f) => f.id === s.promocija).igrac, 'D');
      const zauzeto = new Set(s.figure.map((f) => f.r + ',' + f.c));
      assert.equal(zauzeto.size, s.figure.length);
      assert.ok(!zauzeto.has(s.sunce.r + ',' + s.sunce.c));
      s.igraci.forEach((ig, i) => assert.equal(s.figure.filter((f) => f.igrac === i && f.tip === 'K').length, ig.ziv ? 1 : 0));
      for (const f of s.figure) {
        assert.ok(s.igraci[f.igrac].ziv);
        if (f.tip === 'B') assert.equal(s.teren[f.r][f.c], '~');
        if (f.tip === 'G') assert.equal(s.teren[f.r][f.c], '#');
      }
    }
  }
});

// U sobi igrači slobodno biraju narode, pa svaki izbor mora biti siguran.
test('izbor karte: bez Amerika dok nitko ne odabere njihov narod', () => {
  const amerika = ['Sijuksi', 'Maje', 'Inke'];
  for (let n = 2; n <= 7; n++) {
    assert.ok(kartaZa(n).bezAmerika && kartaZa(n, 'bez').bezAmerika && !kartaZa(n, 'svijet').bezAmerika);
    assert.ok(!kartaZa(n, 'bez').narodi.some((x) => amerika.includes(x.ime)));
    const svijet = kartaZa(n, 'svijet').narodi.map((x) => x.ime);
    for (const ime of svijet) assert.equal(!kartaZa(n, 'auto', [ime]).bezAmerika, amerika.includes(ime), n + ' ' + ime);
    // Tko je birao na karti s Amerikama, ostaje na karti i kad se Amerike maknu.
    for (const ime of svijet) if (!amerika.includes(ime)) assert.ok(kartaZa(n, 'bez').redoslijed.includes(ime), n + ' ' + ime);
    assert.deepEqual(vrsteZa(n), ['auto', 'svijet', 'bez', 'velika']);
  }
  assert.ok(kartaZa(7, 'bez').narodi.length === 9);
  assert.deepEqual(vrsteZa(9), ['svijet', 'velika']);
  assert.deepEqual(vrsteZa(10), []);
  for (let n = 2; n <= 12; n++) assert.equal(ponudjeniNarodi(n, 'velika').length, 12);
  for (let n = 10; n <= 12; n++) assert.equal(ponudjeniNarodi(n, 'auto').length, 12);
  // Rima nema na maloj karti s Amerikama, pa uz njega nitko ne može odabrati Maje.
  assert.equal(mozeOdabrati(2, 'auto', ['Rim'], 'Maje'), false);
  assert.equal(mozeOdabrati(2, 'auto', ['Kina'], 'Maje'), true);
});

test('ni u jednoj kombinaciji naroda kralj nije napadnut na početku', () => {
  let kombinacija = 0;
  for (const [ime, k] of Object.entries(IZVORNE_KARTE)) for (let m = 1; m < 2 ** k.narodi.length; m++) {
    const indeksi = k.narodi.map((_, i) => i).filter((i) => (m >> i) & 1);
    // Najveća karta može se odabrati za bilo koji broj igrača.
    if (indeksi.length < (ime === 'svijet12' ? 2 : k.igraca[0]) || indeksi.length > k.igraca[1]) continue;
    const s = pocetak(sastavi(ime, indeksi, IZVORNE_KARTE));
    const mjesta = new Map(s.figure.map((f) => [f.r * 100 + f.c, f]));
    const nadji = (_, r, c) => mjesta.get(r * 100 + c) ?? null;
    for (const f of s.figure) for (const p of doseg(s, f, nadji)) {
      assert.notEqual(nadji(s, p.r, p.c)?.tip, 'K', ime + ' ' + indeksi);
    }
    kombinacija++;
  }
  assert.equal(kombinacija, 4358);
});
