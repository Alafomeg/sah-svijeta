import test from 'node:test';
import assert from 'node:assert/strict';
import { poljaPremoveaNation, istekloVrijemeNation } from '../igra/nationwar.js';
import { FIGURE } from '../igra/podaci/figure.js';
import { DRZAVE } from '../igra/podaci/drzave.js';
import { spojiDrzave, novaNation, odigrajPotez, promoviraj, poljePromocije, potezRacunalaNation, NAJMANJE_DODIRA } from '../igra/nationwar.js';
import { doseg, dopusteniPotezi, figuraNa, udaljenost } from '../igra/pravila.js';
import { PAROVI, odigrajPartiju, slucajnost } from '../alati/turnir.js';

const broj = (popis, x) => popis.filter((y) => y === x).length;

test('osam država: jačina 40, kralj na kopnu i vojska stane na kartu', () => {
  assert.equal(Object.keys(DRZAVE).length, 8);
  for (const [id, d] of Object.entries(DRZAVE)) {
    assert.equal(d.id, id);
    assert.equal(Object.entries(d.vojska).reduce((a, [tip, n]) => a + FIGURE[tip].bodovi * n, 0), 40, d.ime);
    assert.equal(new Set(d.karta.map((r) => r.length)).size, 1, d.ime);
    assert.equal(d.karta[d.kralj[0] - 1][d.kralj[1] - 1], 'K', d.ime);
    const polja = [...d.karta.join('')];
    assert.ok(polja.every((x) => 'KM.'.includes(x)));
    const { B = 0, ...kopnene } = d.vojska;
    assert.ok(Object.values(kopnene).reduce((a, n) => a + n, 1) <= broj(polja, 'K') && B <= broj(polja, 'M'), d.ime);
  }
});

test('svih 28 parova: karta je spojena, vojske su na svojem i kralj je siguran', () => {
  assert.equal(PAROVI.length, 28);
  for (const [a, b] of PAROVI) {
    const k = spojiDrzave(a, b);
    assert.deepEqual(spojiDrzave(b, a), k); // redoslijed biranja ne mijenja kartu
    const polja = k.teren.flatMap((red, r) => [...red].flatMap((x, c) => (x === '.' ? [] : [{ r, c }])));
    const imena = new Set(polja.map((p) => p.r + ',' + p.c));
    const red = ['' + polja[0].r + ',' + polja[0].c];
    const posjeceno = new Set(red);
    while (red.length) {
      const [r, c] = red.pop().split(',').map(Number);
      for (const x of [`${r + 1},${c}`, `${r - 1},${c}`, `${r},${c + 1}`, `${r},${c - 1}`]) {
        if (imena.has(x) && !posjeceno.has(x)) { posjeceno.add(x); red.push(x); }
      }
    }
    assert.equal(posjeceno.size, imena.size, k.id + ' nije spojena');

    // Nijedno polje države nije izgubljeno, a dodirnih redova ima barem 4.
    const vlasnik = [...k.vlasnik.join('')];
    for (const [id, oznaka] of [[k.lijeva, 'L'], [k.desna, 'D']]) assert.equal(broj(vlasnik, oznaka), [...DRZAVE[id].karta.join('')].filter((x) => x !== '.').length, k.id);
    const dodir = k.vlasnik.filter((x) => /L\+*D/.test(x)).length;
    assert.ok(dodir >= NAJMANJE_DODIRA && dodir === k.dodirnihRedova, k.id);

    for (const [prva, druga] of [[a, b], [b, a]]) for (const prvi of [0, 1]) {
      const s = novaNation([prva, druga], prvi);
      assert.equal(new Set(s.figure.map((f) => f.r + ',' + f.c)).size, s.figure.length);
      s.igraci.forEach((igrac, i) => {
        const d = DRZAVE[igrac.drzava];
        const moje = s.figure.filter((f) => f.igrac === i);
        for (const [tip, n] of Object.entries({ ...d.vojska, K: 1 })) assert.equal(moje.filter((f) => f.tip === tip).length, n, k.id + tip);
        assert.equal(moje.length, Object.values(d.vojska).reduce((x, n) => x + n, 1));
        for (const f of moje) {
          assert.equal(s.vlasnik[f.r][f.c], igrac.strana, k.id);
          assert.equal(s.teren[f.r][f.c], f.tip === 'B' ? '~' : '#', k.id);
        }
        const kralj = moje.find((f) => f.tip === 'K');
        const pocetak = k.pocetak[igrac.drzava];
        assert.deepEqual([kralj.r - pocetak.r + 1, kralj.c - pocetak.c + 1], d.kralj);
        assert.ok(dopusteniPotezi(s, i).length > 0);
        for (const p of dopusteniPotezi(s, i)) assert.notEqual(figuraNa(s, p.na.r, p.na.c)?.tip, 'K', `${k.id}: ${igrac.ime} odmah uzima kralja`);
        // Barem jedan red mora imati polje promocije.
        assert.ok(s.teren.some((_, r) => poljePromocije(s, i, r) !== null), k.id);
      });
    }
  }
  assert.throws(() => novaNation(['kina', 'kina'], 0), /različite/);
});

// Mala ploča: prvi igrač je lijevo.
function ploca(teren, figure, vlasnik = teren.map((x) => [...x].map((y, c) => (y === '.' ? '.' : c < x.length / 2 ? 'L' : 'D')).join(''))) {
  const s = novaNation(['hrvatska', 'kina'], 0);
  s.igraci[0].strana = 'L';
  s.igraci[1].strana = 'D';
  return { ...s, teren, vlasnik, sirina: teren[0].length, visina: teren.length, figure: figure.map(([tip, igrac, r, c], id) => ({ id, tip, igrac, r, c })) };
}
const moze = (s, id, r, c) => doseg(s, s.figure[id]).some((p) => p.r === r && p.c === c);

test('praznina: ne može se stati ni proći, a figure koje skaču smiju preko nje', () => {
  const s = ploca(['####.####', '####.####', '#########', '####.####'], [['K', 0, 3, 0], ['K', 1, 3, 8], ['T', 0, 0, 3], ['S', 0, 1, 3], ['E', 0, 1, 2], ['L', 0, 3, 2], ['O', 0, 0, 0], ['N', 0, 1, 1]]);
  for (const f of s.figure) assert.ok(doseg(s, f).every((p) => s.teren[p.r][p.c] !== '.'), f.tip);
  assert.ok(!moze(s, 2, 0, 5)); // top ne prolazi
  assert.ok(moze(s, 3, 0, 5) && moze(s, 3, 2, 5)); // skakač preskače
  assert.ok(!moze(s, 4, 1, 4) && moze(s, 4, 1, 6)); // deva: svako drugo polje
  assert.ok(moze(s, 5, 2, 3) && !moze(s, 5, 0, 5)); // lovac ne prolazi dijagonalno
  assert.ok(!moze(s, 6, 0, 5)); // kočija ne prolazi
  assert.ok(moze(s, 7, 0, 4) === false && moze(s, 7, 2, 4)); // slon
});

test('naizmjence, ista figura smije dvaput, a uzimanje kralja završava partiju', () => {
  let s = ploca(['########'], [['K', 0, 0, 0], ['K', 1, 0, 7], ['T', 0, 0, 2], ['P', 1, 0, 6]]);
  s = odigrajPotez(s, { figura: 2, na: { r: 0, c: 3 } }).stanje;
  assert.equal(s.naPotezu, 1);
  assert.throws(() => odigrajPotez(s, { figura: 2, na: { r: 0, c: 4 } }), /nije dopušten/);
  assert.throws(() => odigrajPotez(s, null), /Preskočiti/);
  s = odigrajPotez(s, { figura: 3, na: { r: 0, c: 5 } }).stanje;
  assert.deepEqual([s.naPotezu, s.krug, s.igraci[0].uzeo], [0, 2, 0]);
  s = odigrajPotez(s, { figura: 2, na: { r: 0, c: 5 } }).stanje;
  assert.deepEqual([s.igraci[0].uzeo, s.bezUzimanja], [1, 0]);
  s = odigrajPotez(s, { figura: 1, na: { r: 0, c: 6 } }).stanje;
  s = odigrajPotez(s, { figura: 2, na: { r: 0, c: 6 } }).stanje;
  assert.deepEqual(s.kraj, { pobjednik: 0 });
  assert.equal(dopusteniPotezi(s, 1).length, 0);
});

test('promocija na zadnjem kopnenom polju reda, samo u protivničkoj državi', () => {
  const teren = ['#######~', '###~~~~~', '########'];
  const s = ploca(teren, [['K', 0, 2, 0], ['K', 1, 2, 7], ['P', 0, 0, 5], ['P', 0, 1, 1]]);
  assert.deepEqual([0, 1, 2].map((r) => poljePromocije(s, 0, r)), [6, null, 7]);
  assert.deepEqual([0, 1, 2].map((r) => poljePromocije(s, 1, r)), [0, 0, 0]);
  const x = odigrajPotez(s, { figura: 2, na: { r: 0, c: 6 } }).stanje;
  assert.deepEqual([x.promocija, x.naPotezu], [2, 0]);
  assert.throws(() => odigrajPotez(x, null), /promociju/);
  assert.throws(() => promoviraj(x, 'K'), /ne može/);
  const y = promoviraj(x, 'T');
  assert.deepEqual([y.figure.find((f) => f.id === 2).tip, y.naPotezu, y.promocija], ['T', 1, null]);
  const z = odigrajPotez(s, { figura: 3, na: { r: 1, c: 2 } }).stanje; // kraj kopna, ali u vlastitoj državi
  assert.equal(z.promocija, null);
});

test('neriješeno nakon 30 krugova bez uzimanja', () => {
  let s = ploca(['#########'], [['K', 0, 0, 0], ['K', 1, 0, 8]]);
  for (let i = 0; i < 60; i++) {
    assert.equal(s.kraj, null);
    const kralj = s.figure[s.naPotezu];
    s = odigrajPotez(s, { figura: kralj.id, na: { r: 0, c: kralj.c + ([0, 7].includes(kralj.c) ? 1 : -1) } }).stanje;
  }
  assert.deepEqual(s.kraj, { remi: true });
});

test('računalo uzima kralja kad može i ne ostavlja svojeg u opasnosti', () => {
  const s = ploca(['########', '########'], [['K', 0, 0, 0], ['K', 1, 0, 7], ['T', 0, 0, 3], ['D', 1, 1, 3]]);
  assert.deepEqual(potezRacunalaNation(s, slucajnost(1)), { figura: 2, na: { r: 0, c: 7 } });
  const o = ploca(['########', '########', '########'], [['K', 0, 0, 0], ['K', 1, 2, 7], ['T', 1, 0, 5]]);
  for (let i = 0; i < 10; i++) {
    const { stanje } = odigrajPotez(o, potezRacunalaNation(o, slucajnost(i)));
    assert.ok(!dopusteniPotezi(stanje, 1).some((p) => figuraNa(stanje, p.na.r, p.na.c)?.tip === 'K'));
  }
  assert.equal(udaljenost({ r: 0, c: 0 }, { r: 2, c: 7 }), 7);
});

// Cijeli turnir (20 partija po paru) je "npm run turnir"; ovdje samo da svaki par odigra do kraja.
test('računalo protiv računala: svaki par završi partiju', () => {
  PAROVI.forEach((par, i) => {
    const x = odigrajPartiju(par, i % 2, i);
    assert.ok(x.pobjednik === null || par.includes(x.pobjednik));
  });
});

test('premove: svaki potez dopušten nakon protivnikovog može se najaviti', () => {
  let x = 5;
  const r = (n) => (x = (x * 48271) % 2147483647) % n;
  for (const par of [['sad', 'rusija'], ['egipat', 'kina'], ['britanija', 'bih']]) {
    let s = novaNation(par, 0);
    for (let k = 0; k < 40 && !s.kraj; k++) {
      const ja = 1 - s.naPotezu;
      const mete = new Map(s.figure.filter((f) => f.igrac === ja).map((f) => [f.id, new Set(poljaPremoveaNation(s, f).map((p) => p.r + ',' + p.c))]));
      const svi = dopusteniPotezi(s, s.naPotezu);
      s = odigrajPotez(s, svi.length ? svi[r(svi.length)] : null).stanje;
      if (s.kraj) break;
      if (s.promocija !== null) s = promoviraj(s, 'D');
      for (const p of dopusteniPotezi(s, ja)) assert.ok(mete.get(p.figura).has(p.na.r + ',' + p.na.c));
    }
  }
});

test('kome istekne vrijeme, gubi', () => {
  assert.deepEqual(istekloVrijemeNation(novaNation(['sad', 'rusija'], 1)).kraj, { pobjednik: 0, vrijeme: true });
});
