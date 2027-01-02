// Prijevod, ljestvice i slike početnog zaslona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import en from '../izgled/tekstovi/en.js';
import { KARTE, VRSTE_KARTE } from '../igra/podaci/karte.js';
import { FIGURE, KRALJ_NA_KONJU } from '../igra/podaci/figure.js';
import { DODATAK } from '../izgled/upute.js';
import { t, postaviJezik } from '../izgled/jezik.js';
import { PROBNI_IGRACI } from '../izgled/podaci/probni-igraci.js';
import { NACIJE, DRZAVE, VELICINE, velicinaKarte, poredajNationWar, poredajWorldWar } from '../izgled/podaci/ljestvice.js';
import { SVE_DRZAVE } from '../igra/podaci/drzave.js';
import { BOJE_SAHA } from '../izgled/tema-ploce.js';
import { IME_IGRE } from '../igra/ime.js';

const citaj = (ime) => readFileSync(new URL('../' + ime, import.meta.url), 'utf8');
const izgled = readdirSync(new URL('../izgled', import.meta.url)).filter((x) => x.endsWith('.js'));

// Svi tekstovi oblika t`...` u datoteci, s {0}, {1}... umjesto umetnutih vrijednosti.
function tekstovi(kod) {
  const svi = [];
  for (const { index } of kod.matchAll(/(?<![\w$.\\`])t`/g)) {
    let tekst = '', broj = 0, i = index + 2;
    while (kod[i] !== '`') {
      if (kod.startsWith('${', i)) {
        let dubina = 1;
        for (i += 2; dubina; i++) dubina += kod[i] === '{' ? 1 : kod[i] === '}' ? -1 : 0;
        tekst += `{${broj++}}`;
      } else tekst += kod[i++];
    }
    svi.push(tekst);
  }
  return svi;
}

test('svaki tekst ima engleski prijevod', () => {
  const svi = izgled.filter((x) => x !== 'jezik.js').flatMap((x) => tekstovi(citaj('izgled/' + x)));
  assert.ok(svi.length > 100);
  svi.push(...[...citaj('index.html').matchAll(/data-(?:tekst|oznaka)="([^"]+)"/g)].map((x) => x[1]));
  svi.push(...[...(citaj('server/server.js') + citaj('server/soba.js')).matchAll(/(?:Greska\(|greska: (?:e instanceof Greska \? e\.message : )?|: )'([^']*[a-z]\.)'/g)].map((x) => x[1]));
  const pravila = citaj('igra/pravila.js');
  svi.push(...[...pravila.matchAll(/razlog: '([^']+)'/g)].map((x) => x[1]), 'Potez nije dopušten.', 'Preskočiti smije samo igrač bez dopuštenog poteza.');
  svi.push(...Object.values(KARTE).flatMap((k) => [k.naziv, ...k.redoslijed]), ...Object.values(VRSTE_KARTE), ...Object.values(VELICINE));
  svi.push(...[...Object.values(FIGURE), KRALJ_NA_KONJU].flatMap((f) => [f.ime, f.opis]), ...Object.values(DODATAK), 'Računalo', ...DRZAVE, 'Red igranja', 'Zadnji potezi', ...BOJE_SAHA.map((x) => x.ime));
  assert.deepEqual([...new Set(svi)].filter((x) => !Object.hasOwn(en, x)), []);
  // Prijevod mora imati ista mjesta za brojeve i imena.
  const mjesta = (x) => (x.match(/\{\d\}/g) ?? []).sort().join();
  for (const [hr, prijevod] of Object.entries(en)) assert.equal(mjesta(prijevod), mjesta(hr), hr);
});

test('prijevod umeće vrijednosti', () => {
  postaviJezik('en');
  assert.equal(t`Krug ${7}`, 'Round 7');
  postaviJezik('hr');
  assert.equal(t`Krug ${7}`, 'Krug 7');
});

test('probni podaci: jedinstveni ID-ovi i samo nacije koje postoje u igri', () => {
  assert.equal(new Set(PROBNI_IGRACI.map((x) => x.id)).size, PROBNI_IGRACI.length);
  assert.equal(NACIJE.length, 12);
  for (const x of PROBNI_IGRACI) {
    for (const n of Object.keys(x.nationWar.nacije)) assert.ok(Object.values(SVE_DRZAVE).some((d) => d.ime === n), n);
    for (const [n, v] of x.worldWar.rezultati) {
      assert.ok(Object.entries(KARTE).some(([id, k]) => velicinaKarte(id) === v && k.redoslijed.includes(n)), `${x.ime}: ${n} ${v}`);
    }
  }
});

test('Nation War ljestvica: ukupno, nacija i Classic Chess', () => {
  const imena = (poredak) => poredajNationWar(PROBNI_IGRACI, poredak).map((x) => [x.ime, x.elo]);
  assert.deepEqual(imena('ukupno').slice(0, 2), [['Player 1', 1640], ['Player 2', 1595]]);
  assert.equal(imena('ukupno').length, PROBNI_IGRACI.length);
  assert.deepEqual(imena('Hrvatska'), [['Player 1', 1655], ['Player 5', 1540], ['Player 7', 1485], ['Player 3', 1470]]);
  assert.deepEqual(imena('classic').slice(0, 2), [['Player 2', 1720], ['Player 6', 1630]]);
  assert.ok(!imena('classic').some(([ime]) => ime === 'Player 4')); // nije igrao obični šah
});

test('World War ljestvica: filtri rade zasebno i zajedno', () => {
  const r = (filtri) => poredajWorldWar(PROBNI_IGRACI, filtri);
  assert.deepEqual(r().slice(0, 2).map((x) => [x.ime, x.elo, x.nacija, x.velicina]), [['Player 4', 1710, 'Mongoli', 'velika'], ['Player 1', 1665, 'Vikinzi', 'srednja']]);
  assert.ok(r({ nacija: 'Rim' }).length && r({ nacija: 'Rim' }).every((x) => x.nacija === 'Rim'));
  assert.ok(r({ velicina: 'mala' }).length && r({ velicina: 'mala' }).every((x) => x.velicina === 'mala'));
  assert.deepEqual(r({ nacija: 'Mongoli', velicina: 'mala' }).map((x) => [x.id, x.elo]), [['p4', 1600], ['p5', 1545], ['p3', 1480]]);
  assert.deepEqual(r({ nacija: 'Vikinzi', velicina: 'mala' }), []);
});

test('ime igre piše samo na jednom mjestu', () => {
  for (const x of ['index.html', 'server/server.js', 'server/soba.js', ...izgled.map((y) => 'izgled/' + y)]) assert.ok(!citaj(x).includes(IME_IGRE), x);
});

test('IZGLED.md navodi svaku sliku, i svaka postoji', () => {
  const opis = citaj('IZGLED.md');
  const slike = readdirSync(new URL('../izgled/slike', import.meta.url)).map((x) => x.replace(/\.\w+$/, ''));
  for (const x of slike) assert.ok(opis.includes('`' + x + '`'), x);
  for (const [, ime] of opis.matchAll(/^\| `([a-z0-9-]+)` \|/gm)) assert.ok(slike.includes(ime), ime);
  assert.ok(existsSync(new URL('../izgled/tema.css', import.meta.url)));
});
