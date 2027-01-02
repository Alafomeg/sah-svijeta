import test from 'node:test';
import assert from 'node:assert/strict';
import { poljaPremoveaNation, istekloVrijemeNation } from '../igra/nationwar.js';
import { FIGURE } from '../igra/podaci/figure.js';
import { DRZAVE, SVE_DRZAVE } from '../igra/podaci/drzave.js';
import { upozorenja, zaIgru } from '../alati/editor/drzava.js';
import { spojiDrzave, novaNation, napadiNaKralja, odigrajPotez, promoviraj, poljePromocije, potezRacunalaNation, raspored } from '../igra/nationwar.js';
import { doseg, dopusteniPotezi, figuraNa, udaljenost } from '../igra/pravila.js';
import { PAROVI, odigrajPartiju, slucajnost } from '../alati/turnir.js';

const broj = (popis, x) => popis.filter((y) => y === x).length;
// Kad država bude mnogo, provjerava se ravnomjeran uzorak parova. Sigurnost kralja provjerava Provjeri sve u editoru.
const uzorak = PAROVI.filter((_, i) => i % Math.ceil(PAROVI.length / 40) === 0);

test('sve države: jačina 40, kralj na kopnu i vojska stane na kartu', () => {
  assert.ok(Object.keys(DRZAVE).length >= 2);
  for (const [id, d] of Object.entries(SVE_DRZAVE)) {
    assert.equal(d.id, id);
    if (d.figure) assert.deepEqual([upozorenja(d), zaIgru(d)], [[], d]); // spremljeno u editoru
    assert.equal(Object.entries(d.vojska).reduce((a, [tip, n]) => a + FIGURE[tip].bodovi * n, 0), 40, d.ime);
    assert.equal(new Set(d.karta.map((r) => r.length)).size, 1, d.ime);
    assert.equal(d.karta[d.kralj[0] - 1][d.kralj[1] - 1], 'K', d.ime);
    const polja = [...d.karta.join('')];
    assert.ok(polja.every((x) => 'KM.'.includes(x)));
    const { B = 0, ...kopnene } = d.vojska;
    assert.ok(Object.values(kopnene).reduce((a, n) => a + n, 1) <= broj(polja, 'K') && B <= broj(polja, 'M'), d.ime);
  }
});

test('svi parovi: karta su dva cijela pravokutnika, a vojske su na svojem', () => {
  const n = Object.keys(DRZAVE).length;
  assert.equal(PAROVI.length, (n * (n - 1)) / 2);
  for (const [a, b] of uzorak) {
    const k = spojiDrzave(a, b);
    assert.deepEqual(spojiDrzave(b, a), k); // redoslijed biranja ne mijenja kartu
    // Svako polje iz editora je na karti, a drugih polja nema.
    assert.equal(k.dijelovi.length, 2);
    let polja = 0;
    for (const [id, oznaka] of [[k.lijeva, 'L'], [k.desna, 'D']]) DRZAVE[id].karta.forEach((red, r) => [...red].forEach((x, c) => {
      const p = k.pocetak[id];
      assert.equal(k.teren[p.r + r][p.c + c], { K: '#', M: '~', '.': '.' }[x]);
      assert.equal(k.vlasnik[p.r + r][p.c + c], x === '.' ? '.' : oznaka);
      polja++;
    }));
    assert.equal(k.teren.join('').replaceAll(' ', '').length, polja, k.id);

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
      });
    }
  }
  assert.throws(() => novaNation(['kina', 'kina'], 0), /različite/);
});

test('spremljeni položaji vrijede točno, na obje strane, a druga vojska se slaže sama', () => {
  const k = SVE_DRZAVE.kina;
  const figure = [['K', 6, 5], ['T', 5, 1], ['T', 5, 2], ['T', 5, 3], ['B', 4, 15], ['B', 5, 15], ...Array.from({ length: 21 }, (_, i) => ['P', i < 10 ? 7 : 8, i < 10 ? i + 2 : i - 7])];
  for (const podaci of [{ ...SVE_DRZAVE, kina: { ...k, kralj: [6, 5], figure } }]) for (const drugi of Object.keys(podaci)) {
    if (drugi === 'kina') continue;
    const s = novaNation([drugi, 'kina'], 0, podaci);
    const { r, c } = s.pocetak.kina;
    assert.deepEqual(s.figure.filter((f) => f.igrac === 1).map((f) => [f.tip, f.r - r + 1, f.c - c + 1]), figure);
    assert.ok(s.figure.some((f) => f.igrac === 0 && f.tip === 'K'));
  }
});

test('napadiNaKralja pronalazi tko odmah uzima kralja', () => {
  const s = ploca(['########'], [['K', 0, 0, 0], ['K', 1, 0, 7], ['T', 0, 0, 2], ['P', 1, 0, 1]]);
  assert.deepEqual(napadiNaKralja(s).map((x) => [x.igrac, x.figura.tip]), [[0, 'T']]);
});

// Mala ploča: prvi igrač je lijevo.
function ploca(teren, figure, vlasnik = teren.map((x) => [...x].map((y, c) => (y === '.' ? '.' : c < x.length / 2 ? 'L' : 'D')).join(''))) {
  const s = novaNation(['hrvatska', 'kina'], 0);
  s.igraci[0].strana = 'L';
  s.igraci[1].strana = 'D';
  return { ...s, teren, vlasnik, sirina: teren[0].length, visina: teren.length, figure: figure.map(([tip, igrac, r, c], id) => ({ id, tip, igrac, r, c })) };
}
const moze = (s, id, r, c) => doseg(s, s.figure[id]).some((p) => p.r === r && p.c === c);

test('neutralna polja: vrsta polja mijenja se najviše jednom u potezu', () => {
  // Top ide udesno po jednom redu; zadnji stupac je '1' ako na to polje smije.
  for (const [red, smije] of [
    ['#..', '11'], // država, neutralno, neutralno
    ['#.#', '10'], // preko neutralnog ne može u državu
    ['#.~', '10'], ['#~.', '10'], ['~.~', '10'], ['~.#', '10'], ['.~.', '10'], ['.#.', '10'],
    ['.##', '11'], ['.~~', '11'], ['~..', '11'], ['.#~', '10'], ['.~#', '10'],
    ['##~', '11'], ['#~#', '10'], ['~#~', '10'], // kopno i more kao i prije
  ]) {
    const s = ploca([red, '#'.repeat(3)], [['K', 0, 1, 0], ['K', 1, 1, 2], ['T', 0, 0, 0]]);
    assert.equal([1, 2].map((c) => (moze(s, 2, 0, c) ? '1' : '0')).join(''), smije, red);
  }
  // Iz Hrvatske u Italiju: prvo na neutralno, pa u idućem potezu dalje.
  let s = ploca(['##..##', '######'], [['K', 0, 1, 0], ['K', 1, 1, 5], ['D', 0, 0, 1], ['P', 1, 1, 4]]);
  assert.ok(moze(s, 2, 0, 3) && !moze(s, 2, 0, 4));
  s = odigrajPotez(s, { figura: 2, na: { r: 0, c: 3 } }).stanje;
  assert.ok(moze(s, 2, 0, 5) && moze(s, 2, 0, 1)); // s neutralnog smije u obje države
});

test('neutralna polja: lovac preko mora i figure koje skaču', () => {
  const s = ploca(['#####', '#~###', '##.##', '###.#', '#####'], [['K', 0, 4, 0], ['K', 1, 0, 4], ['L', 0, 0, 0]]);
  assert.ok(moze(s, 2, 1, 1) && !moze(s, 2, 2, 2)); // kopno, more, neutralno
  // Skakač i slon: dovoljan je jedan dopušten put.
  const skok = (teren, tip) => moze(ploca(teren, [['K', 0, 2, 0], ['K', 1, 2, 3], [tip, 0, 0, 0]]), 2, 1, tip === 'S' ? 2 : 3);
  assert.ok(skok(['#..#', '###.', '####'], 'S')); // drugi put ide samo kopnom
  assert.ok(!skok(['#..#', '..##', '####'], 'S'));
  assert.ok(skok(['#..#', '#...', '####'], 'S'));
  assert.ok(!skok(['#.##', '#.##', '####'], 'E'));
  // Deva i kočija ne mogu preskočiti neutralno polje u drugu državu.
  for (const [tip, red] of [['N', '#.##'], ['O', '#.##']]) {
    const x = ploca([red, '####'], [['K', 0, 1, 0], ['K', 1, 1, 3], [tip, 0, 0, 0], ['P', 1, 0, 1]]);
    assert.ok(!moze(x, 2, 0, 2), tip);
  }
});

test('brod na neutralnom polju staje i postaje stražar, a stražar ostaje stražar', () => {
  const s = ploca(['#..~~', '#####'], [['K', 0, 1, 0], ['K', 1, 1, 4], ['G', 0, 0, 0], ['B', 1, 0, 4]]);
  const tip = (x, id) => x.figure.find((f) => f.id === id).tip;
  let x = odigrajPotez(s, { figura: 2, na: { r: 0, c: 1 } });
  assert.deepEqual([tip(x.stanje, 2), x.dogadaji[0].postaje], ['G', undefined]);
  assert.ok(moze(x.stanje, 3, 0, 2) && !moze(x.stanje, 3, 0, 1));
  x = odigrajPotez(x.stanje, { figura: 3, na: { r: 0, c: 2 } });
  assert.deepEqual([tip(x.stanje, 3), x.dogadaji[0].postaje], ['G', 'G']);
});

test('neutralno polje na kraju reda nije polje promocije', () => {
  const s = ploca(['####..', '######'], [['K', 0, 1, 0], ['K', 1, 1, 5]]);
  assert.equal(poljePromocije(s, 0, 0), 3);
});

test('12 × 12 i 5 × 5 spajaju se sredinama stranica, bez dodatnih polja', () => {
  const d = (id, n) => ({ id, ime: id, karta: Array(n).fill('K'.repeat(n)), figure: [['K', 1, 1]] });
  const bocno = spojiDrzave('hrvatska', 'italija', { hrvatska: d('hrvatska', 5), italija: d('italija', 12) });
  assert.deepEqual([bocno.sirina, bocno.visina, bocno.okomito, bocno.pocetak], [17, 12, false, { italija: { r: 0, c: 0 }, hrvatska: { r: 3, c: 12 } }]);
  assert.deepEqual([bocno.teren[2], bocno.teren[3], bocno.teren[7], bocno.teren[8]], ['#'.repeat(12) + ' '.repeat(5), '#'.repeat(17), '#'.repeat(17), '#'.repeat(12) + ' '.repeat(5)]);
  const okomito = spojiDrzave('egipat', 'italija', { egipat: d('egipat', 5), italija: d('italija', 12) });
  assert.deepEqual([okomito.sirina, okomito.visina, okomito.okomito, okomito.pocetak], [12, 17, true, { italija: { r: 0, c: 0 }, egipat: { r: 12, c: 3 } }]);
  // Skica: Britanija 5 × 5 i Malta 3 × 3.
  const skica = spojiDrzave('britanija', 'malta', { britanija: d('britanija', 5), malta: d('malta', 3) });
  assert.deepEqual(skica.teren, [...Array(5).fill('#####'), ...Array(3).fill(' ### ')]);
  const mala = spojiDrzave('hrvatska', 'italija', { hrvatska: d('hrvatska', 1), italija: d('italija', 12) });
  assert.equal(mala.teren.filter((x) => x.endsWith('#')).length, 1);
});

test('strane su kao na karti svijeta', () => {
  for (const [prva, druga, okomito] of [
    ['italija', 'hrvatska', false], ['italija', 'egipat', true], ['hrvatska', 'egipat', true], ['rusija', 'kina', true], ['sad', 'kina', false], ['sad', 'rusija', false],
    ['portugal', 'spanjolska', false], ['britanija', 'francuska', true], ['kanada', 'sad', true], ['norveska', 'svedska', false], ['australija', 'novizeland', false], ['cile', 'argentina', false], ['sad', 'samoa', false], ['fidzi', 'samoa', false],
    ['hrvatska', 'izmisljena', false], ['sad2', 'kina', false],
  ]) for (const par of [[prva, druga], [druga, prva]]) assert.deepEqual(raspored(...par), { prva, druga, okomito }, par.join());
});

test('pokraj manje države nema polja, pa nijedna figura onuda ne prolazi', () => {
  const s = ploca(['### ', '####', '### '], [['K', 0, 2, 0], ['K', 1, 1, 3], ['D', 0, 0, 2], ['S', 0, 0, 1]]);
  assert.ok(!moze(s, 2, 0, 3) && !moze(s, 3, 2, 3) && moze(s, 3, 1, 3)); // L-potez smije kad jedan put postoji
  for (const f of s.figure) assert.ok(doseg(s, f).every((p) => s.teren[p.r][p.c] !== ' '));
});

test('okomito spajanje: promocija se gleda po stupcu', () => {
  const s = { ...ploca(['##', '##', '##', '#~'], [['K', 0, 0, 0], ['K', 1, 3, 0], ['P', 0, 1, 1]], ['LL', 'LL', 'DD', 'DD']), okomito: true };
  assert.deepEqual([0, 1].map((c) => [poljePromocije(s, 0, c), poljePromocije(s, 1, c)]), [[3, 0], [2, 0]]);
  assert.equal(odigrajPotez(s, { figura: 2, na: { r: 2, c: 1 } }).stanje.promocija, 2);
});

test('pješak naprijed smije uvijek, a natrag i u stranu samo dalje od kralja', () => {
  const polja = (s, id) => doseg(s, s.figure[id]).map((p) => p.r + ',' + p.c).sort();
  const prazno = Array(7).fill('#######');
  // Kralj je dva polja ispred pješaka: naprijed mu se približava, a natrag udaljava.
  let s = ploca(prazno, [['K', 0, 3, 4], ['K', 1, 0, 6], ['P', 0, 3, 2]]);
  assert.deepEqual(polja(s, 2), ['3,1', '3,3']);
  // Kralj je iza pješaka: natrag ne smije, a u stranu samo ako se udalji.
  s = ploca(prazno, [['K', 0, 3, 0], ['K', 1, 0, 6], ['P', 0, 3, 3]]);
  assert.deepEqual(polja(s, 2), ['3,4']);
  // Desna država ide ulijevo.
  s = ploca(prazno, [['K', 0, 0, 0], ['K', 1, 3, 2], ['P', 1, 3, 4]]);
  assert.deepEqual(polja(s, 2), ['3,3', '3,5']);
  // Ukoso naprijed uzima i prema kralju, ukoso natrag samo dalje od njega. Zauzeto polje ravno naprijed ne uzima.
  s = ploca(prazno, [['K', 0, 3, 5], ['K', 1, 0, 6], ['P', 0, 3, 2], ['P', 1, 2, 3], ['P', 1, 3, 3], ['P', 1, 2, 1]]);
  assert.deepEqual(polja(s, 2), ['2,1', '2,3', '3,1']);
  s = ploca(prazno, [['K', 0, 3, 0], ['K', 1, 0, 6], ['P', 0, 3, 3], ['P', 1, 2, 2]]);
  assert.deepEqual(polja(s, 2), ['3,4']);
  // Gornja država ide dolje, a donja gore.
  s = { ...ploca(prazno, [['K', 0, 4, 3], ['K', 1, 2, 5], ['P', 0, 2, 3], ['P', 1, 4, 5]]), okomito: true };
  assert.deepEqual([polja(s, 2), polja(s, 3)], [['1,3', '3,3'], ['3,5', '5,5']]);
  // Bez strana (World War) vrijedi samo udaljavanje od kralja.
  s = ploca(prazno, [['K', 0, 3, 4], ['K', 1, 0, 6], ['P', 0, 3, 2]]);
  s.igraci.forEach((i) => delete i.strana);
  assert.deepEqual(polja(s, 2), ['3,1']);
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
test('računalo protiv računala: partije završe', () => {
  uzorak.forEach((par, i) => {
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
