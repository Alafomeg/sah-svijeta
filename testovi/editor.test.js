// Editor karata: provjera države, spremanje u datoteke i to da nije dostupan izvana.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { napraviEditor } from '../alati/editor/server.js';
import { napraviServer } from '../server/server.js';
import { automatskiRazmjestaj, brojPolja, greskaOblika, jacina, noviId, obrezi, upozorenja, zaIgru } from '../alati/editor/drzava.js';
import { SVE_DRZAVE } from '../igra/podaci/drzave.js';
import { IZVORNE_KARTE } from '../igra/podaci/karte.js';
import { uredi } from '../igra/podaci/pomocno.js';
import * as svijet from '../alati/editor/svijet.js';

const PROJEKT = fileURLToPath(new URL('..', import.meta.url));
// Ispravna država: 8 × 5, jačina 40.
const proba = () => ({
  id: 'proba', ime: 'Proba', boja: '#123456',
  karta: ['KKKKKKKM', 'KKKKKKKM', 'KKKKKKKM', 'KKKKKKKM', 'KKKKKKKM'],
  figure: [['K', 3, 3], ['D', 1, 1], ['D', 1, 2], ['D', 1, 3], ['T', 2, 1], ['B', 1, 8], ['B', 2, 8], ['B', 3, 8], ['P', 5, 5], ['P', 5, 6]],
});
const tekstovi = (d) => upozorenja(d).map((x) => x.tekst).join(' | ');

test('sadašnje države nemaju upozorenja, a automatski razmještaj je potpun', () => {
  for (const [id, d] of Object.entries(SVE_DRZAVE)) {
    const figure = d.figure ?? automatskiRazmjestaj(id, SVE_DRZAVE);
    assert.deepEqual(upozorenja({ ...d, figure }), [], d.ime);
    assert.deepEqual(zaIgru({ ...d, figure }).vojska, Object.fromEntries(Object.entries(zaIgru({ ...d, figure }).vojska).map(([t]) => [t, d.vojska[t]])));
    assert.deepEqual(zaIgru({ ...d, figure }).kralj, d.kralj);
  }
});

test('brojači i svako upozorenje', () => {
  const d = proba();
  assert.deepEqual([jacina(d), brojPolja(d), upozorenja(d)], [40, { kopno: 35, more: 5, ukupno: 40 }, []]);
  const s = (promjena) => ({ ...d, ...promjena });
  assert.match(tekstovi(s({ figure: d.figure.slice(0, -2) })), /Jačina vojske je 38/);
  assert.match(tekstovi(s({ figure: d.figure.slice(1) })), /Nema kralja/);
  const dva = upozorenja(s({ figure: [...d.figure, ['K', 4, 4]] }));
  assert.deepEqual([dva.length, dva[0].polja, dva[0].tesko], [1, [[3, 3], [4, 4]], true]);
  const naMoru = upozorenja(s({ figure: d.figure.map((f) => (f[0] === 'T' ? ['T', 4, 8] : f)) }));
  assert.deepEqual([naMoru.length, naMoru[0].polja], [1, [[4, 8]]]);
  assert.match(tekstovi(s({ figure: d.figure.map((f) => (f[2] === 8 && f[1] === 1 ? ['B', 4, 4] : f)) })), /Brod je na kopnu/);
  assert.match(tekstovi(s({ karta: d.karta.map((x, r) => (r === 0 ? '.' + x.slice(1) : x)) })), /na neutralnom polju/);
  assert.deepEqual(upozorenja(s({ karta: ['KK'], figure: [['K', 1, 1], ['D', 1, 2]] })).map((x) => x.tekst), ['Jačina vojske je 9, a mora biti 40.']); // broj polja nije ograničen
  const odvojeno = upozorenja(s({ karta: [...d.karta, '........', 'KK......'] }));
  assert.deepEqual([odvojeno.length, odvojeno[0].polja], [1, [[7, 1], [7, 2]]]);
});

test('oblik podataka, oznaka i obrezivanje praznih rubova', () => {
  const d = proba();
  assert.equal(greskaOblika(d), null);
  for (const x of [{ id: '../x' }, { ime: '<b>x</b>' }, { ime: '' }, { boja: 'red' }, { karta: ['KK', 'K'] }, { karta: ['KX'] }, { figure: [['X', 1, 1]] }, { figure: [['P', 9, 9]] }, { figure: [['P', 1, 1], ['T', 1, 1]] }]) assert.ok(greskaOblika({ ...d, ...x }), JSON.stringify(x));
  assert.equal(noviId('Čile đak', []), 'ciledak');
  assert.equal(noviId('Kina', ['kina', 'kina2']), 'kina3');
  assert.equal(noviId('Con', []), 'conx');
  const o = obrezi({ ...d, karta: ['..........', ...d.karta.map((x) => '.' + x + '.')], figure: d.figure.map(([t, r, c]) => [t, r + 1, c + 1]) });
  assert.deepEqual([o.karta, o.figure], [d.karta, d.figure]);
});

async function uKopiji(radi) {
  const mapa = await mkdtemp(join(tmpdir(), 'editor-'));
  await mkdir(join(mapa, 'igra', 'podaci'), { recursive: true });
  await cp(join(PROJEKT, 'igra/podaci/drzave'), join(mapa, 'igra/podaci/drzave'), { recursive: true });
  await cp(join(PROJEKT, 'igra/podaci/drzave.js'), join(mapa, 'igra/podaci/drzave.js'));
  await writeFile(join(mapa, 'package.json'), '{"type":"module"}');
  const server = napraviEditor({ mapa });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const adresa = `http://127.0.0.1:${server.address().port}`;
  const zovi = async (radnja, podaci = {}, zaglavlja = {}) => {
    const o = await fetch(`${adresa}/api/${radnja}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: adresa, ...zaglavlja }, body: JSON.stringify(podaci) });
    return { status: o.status, ...(await o.json()) };
  };
  let broj = 0;
  const popis = async () => (await import(pathToFileURL(join(mapa, 'igra/podaci/drzave.js')).href + '?' + broj++));
  try { await radi({ mapa, adresa, zovi, popis }); } finally {
    await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
    await rm(mapa, { recursive: true, force: true });
  }
}

test('spremanje: neispravna ostaje skica, ispravna ide u igru, a stara verzija u kopije', () => uKopiji(async ({ mapa, zovi, popis }) => {
  const put = join(mapa, 'igra/podaci/drzave/proba.js');
  const skica = join(mapa, 'alati/editor/skice/proba.js');
  const d = proba();
  assert.equal((await zovi('spremi', { drzava: { ...d, figure: [] } })).vrsta, 'skica');
  assert.ok(existsSync(skica) && !existsSync(put));
  assert.ok(!Object.hasOwn((await popis()).DRZAVE, 'proba'));
  const x = await zovi('spremi', { drzava: { ...d, imeEn: "Test d'or" } });
  assert.equal(x.vrsta, 'igra');
  assert.ok(existsSync(put) && !existsSync(skica));
  const uIgri = (await popis()).DRZAVE.proba;
  assert.deepEqual([uIgri.figure, uIgri.karta, uIgri.kralj, uIgri.vojska, uIgri.imeEn], [d.figure, d.karta, [3, 3], { D: 3, T: 1, B: 3, P: 2 }, "Test d'or"]);
  // Neutralni rubovi ostaju kakvi su nacrtani.
  const sRubom = { ...d, karta: ['.........', ...d.karta.map((x) => x + '.')], figure: d.figure.map(([t, r, c]) => [t, r + 1, c]) };
  assert.equal((await zovi('spremi', { drzava: { ...sRubom, id: 'rub', ime: 'Rub' } })).vrsta, 'igra');
  assert.deepEqual((await popis()).DRZAVE.rub.karta, sRubom.karta);
  // Skica postojeće države ne dira igru.
  const prije = await readFile(put, 'utf8');
  assert.equal((await zovi('spremi', { drzava: { ...d, figure: d.figure.slice(0, 3) } })).vrsta, 'skica');
  assert.equal(await readFile(put, 'utf8'), prije);
  // Kopije: prazna skica i verzija iz igre, svaka jednom.
  await zovi('spremi', { drzava: { ...d, boja: '#654321' } });
  const { kopije } = await zovi('kopije', { id: 'proba' });
  assert.deepEqual(kopije.map((k) => [k.vrsta, k.drzava.figure?.length ?? 0]).sort(), [['igra', 10], ['skica', 0], ['skica', 3]]);
  assert.equal((await readdir(join(mapa, 'alati/editor/kopije/proba'))).length, 3);
  assert.match((await zovi('spremi', { drzava: { ...d, id: 'druga' } })).greska, /već postoji/);
  assert.match((await zovi('spremi', { drzava: { ...d, id: '../../x' } })).greska, /oznaka/);
}));

test('spremanje postojeće države mijenja samo nju', () => uKopiji(async ({ mapa, zovi, popis }) => {
  const stari = await readFile(join(mapa, 'igra/podaci/drzave/hrvatska.js'), 'utf8');
  const figure = automatskiRazmjestaj('hrvatska', SVE_DRZAVE);
  assert.equal((await zovi('spremi', { drzava: { ...SVE_DRZAVE.hrvatska, figure } })).vrsta, 'igra');
  const nove = (await popis()).SVE_DRZAVE;
  assert.deepEqual(Object.keys(nove), Object.keys(SVE_DRZAVE));
  assert.deepEqual(nove, { ...SVE_DRZAVE, hrvatska: { ...SVE_DRZAVE.hrvatska, figure } });
  const kopije = await readdir(join(mapa, 'alati/editor/kopije/hrvatska'));
  assert.equal(await readFile(join(mapa, 'alati/editor/kopije/hrvatska', kopije[0]), 'utf8'), stari);
}));

test('sakrivanje: nema je u igri, a može se vratiti', () => uKopiji(async ({ zovi, popis }) => {
  assert.equal((await zovi('sakrij', { id: 'kina', skrivena: true })).status, 200);
  const a = await popis();
  assert.ok(!Object.hasOwn(a.DRZAVE, 'kina') && Object.hasOwn(a.SVE_DRZAVE, 'kina'));
  await zovi('sakrij', { id: 'kina', skrivena: false });
  for (const id of Object.keys(SVE_DRZAVE).slice(2)) assert.equal((await zovi('sakrij', { id, skrivena: true })).status, 200, id);
  assert.match((await zovi('sakrij', { id: Object.keys(SVE_DRZAVE)[0], skrivena: true })).greska, /barem dvije/);
}));

test('isprobavanje koristi nespremljenu kartu i ne mijenja datoteke', () => uKopiji(async ({ mapa, adresa, zovi }) => {
  const x = await zovi('isprobaj', { drzava: proba(), protivnik: 'kina' });
  const podaci = await (await fetch(adresa + x.adresa + 'igra/podaci/drzave.js')).text();
  assert.match(podaci, /"proba"/);
  assert.match(await (await fetch(adresa + x.adresa)).text(), /src="pokreni\.js"/);
  assert.equal((await fetch(adresa + x.adresa + 'izgled/igra.js')).status, 200);
  assert.ok(!existsSync(join(mapa, 'igra/podaci/drzave/proba.js')));
  assert.match((await zovi('isprobaj', { drzava: { ...proba(), figure: [] }, protivnik: 'kina' })).greska, /upozorenja/);
}));

test('editor nije dostupan izvana ni na serveru igre', () => uKopiji(async ({ adresa, zovi }) => {
  assert.equal((await zovi('drzave', {}, { origin: 'http://zlo.example' })).status, 403);
  assert.equal((await zovi('drzave', {}, { 'content-type': 'text/plain' })).status, 403);
  const status = await new Promise((ok) => request(adresa + '/', { headers: { host: 'zlo.example' } }, (o) => { o.resume(); ok(o.statusCode); }).end());
  assert.equal(status, 403);
  const igra = napraviServer();
  await new Promise((ok) => igra.listen(0, '127.0.0.1', ok));
  try {
    const u = `http://127.0.0.1:${igra.address().port}`;
    for (const x of ['/editor', '/editor.js', '/alati/editor/index.html', '/alati/editor/server.js', '/izgled/%2e%2e/alati/editor/index.html']) assert.equal((await fetch(u + x)).status, 404, x);
    assert.equal((await fetch(u + '/api/spremi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 404);
  } finally { await new Promise((ok) => { igra.close(ok); igra.closeAllConnections(); }); }
}));

test('skice država svijeta: ispravan oblik, različita imena', async () => {
  const mapa = new URL('../alati/editor/skice/', import.meta.url);
  const imena = (await readdir(mapa)).filter((x) => x.endsWith('.js'));
  const skice = await Promise.all(imena.map(async (x) => [x, (await import(new URL(x, mapa))).default]));
  for (const [ime, d] of skice) {
    assert.equal(ime, d.id + '.js');
    assert.ok(!greskaOblika(d), ime);
  }
  assert.equal(new Set(skice.map(([, d]) => d.ime.toLowerCase())).size, skice.length);
});

// ---------- World War ----------

const mali = () => svijet.izIgre(IZVORNE_KARTE.svijet2);
const s2 = IZVORNE_KARTE.svijet2;

test('World War: izvorne karte prolaze kroz editor nepromijenjene', () => {
  for (const k of Object.values(IZVORNE_KARTE)) {
    const d = svijet.izIgre(k), nova = uredi(k, d);
    assert.deepEqual([svijet.greskaOblika(d, k), svijet.upozorenja(d), svijet.napadiNaKralja(d, k)], [null, [], []], k.naziv);
    assert.deepEqual(nova.karta.teren, [...k.karta.teren]);
    assert.ok(nova.karta.teren.every((red, r) => [...red].every((x, c) => x === '~' || nova.karta.kontinent(r, c) === k.karta.kontinent(r, c))));
    nova.narodi.forEach((n, i) => {
      const s = k.narodi[i], slova = (x) => [...x].sort().join('');
      assert.deepEqual([n.ime, n.boja, n.bodovi, n.brodova, !!n.kraljSkace, slova(n.vojska), n.vojska[0]], [s.ime, s.boja, s.bodovi, s.brodova, !!s.kraljSkace, slova(s.vojska), 'K']);
    });
    const figure = (x) => x.razmjestaj.map((f) => [f.igrac, f.tip, f.r, f.c].join()).sort();
    assert.deepEqual(figure(nova), figure(k));
  }
});

test('World War: svako upozorenje i napad na kralja', () => {
  const s = (radi) => { const d = structuredClone(mali()); radi(d); return d; };
  const tekst = (d) => svijet.upozorenja(d).map((x) => x.tekst).join('\n');
  const nadji = (d, tip) => d.narodi[0].figure.find((f) => f[0] === tip);
  const kopno = (d) => { const zauzeto = new Set(d.narodi.flatMap((n) => n.figure.map((f) => f[1] + ',' + f[2]))); for (const [r, x] of d.karta.entries()) for (const [c, y] of [...x].entries()) if (y !== '.' && !zauzeto.has((r + 1) + ',' + (c + 1))) return [r + 1, c + 1]; };
  assert.match(tekst(s((d) => d.karta.push(d.karta[0]))), /mora biti neparan/);
  assert.match(tekst(s((d) => { d.narodi[0].figure = d.narodi[0].figure.filter((f) => f[0] !== 'K'); })), /Maje: nema kralja/);
  assert.match(tekst(s((d) => { d.narodi[0].figure.push(['K', ...kopno(d)]); })), /kraljeva je 2/);
  assert.match(tekst(s((d) => { d.narodi[0].bodovi = 41; })), /jačina vojske je 40, a zadano je 41/);
  assert.match(tekst(s((d) => { const b = nadji(d, 'B'); b[0] = 'G'; })), /na moru smije biti samo brod/);
  assert.match(tekst(s((d) => { const b = nadji(d, 'B'); [b[1], b[2]] = kopno(d); })), /brod je na kopnu/);
  // Jezero od jednog polja usred kopna.
  const j = { id: 'svijet2', karta: ['.........', '.EEE.....', '.E.E.....', '.EEE.....', '.........'], narodi: [{ ime: 'Maje', bodovi: 2, figure: [['K', 2, 2], ['B', 3, 3]] }, { ime: 'Kina', bodovi: 2, figure: [['K', 4, 4], ['B', 1, 9]] }] };
  assert.match(tekst(j), /Maje: brod je u zatvorenom moru/);
  // Top napada kralja; kočija tek preko figure trećeg naroda.
  const k = { narodi: [{}, {}, {}] };
  const red = (...figure) => ({ karta: ['EEEEEE'], narodi: figure.map(([ime, ...f]) => ({ ime, figure: f })) });
  assert.equal(svijet.napadiNaKralja(red(['a', ['K', 1, 1]], ['b', ['T', 1, 6]], ['c']), k).length, 1);
  assert.equal(svijet.napadiNaKralja(red(['a', ['K', 1, 1]], ['b', ['T', 1, 6]], ['c', ['P', 1, 3]]), k).length, 1); // treći narod možda ne igra
  assert.equal(svijet.napadiNaKralja(red(['a', ['K', 1, 1]], ['b', ['O', 1, 6]], ['c']), k).length, 0);
  assert.equal(svijet.napadiNaKralja(red(['a', ['K', 1, 1]], ['b', ['O', 1, 6]], ['c', ['P', 1, 3]]), k).length, 1);
  // Neispravan oblik.
  for (const radi of [(d) => { d.id = 'x'; }, (d) => { d.karta[0] = 'x'; }, (d) => { d.narodi.pop(); }, (d) => { d.narodi[0].ime = "'"; }, (d) => { d.narodi[0].bodovi = 1.5; }, (d) => { nadji(d, 'B')[1] = 99; }, (d) => { d.narodi[1].figure.push([...nadji(d, 'B')]); }]) assert.ok(svijet.greskaOblika(s(radi), s2));
});

test('World War: spremanje, skica, kopije i povratak na izvornu kartu', () => uKopiji(async ({ mapa, zovi }) => {
  const put = join(mapa, 'igra/podaci/svjetovi/svijet2.js'), skica = join(mapa, 'alati/editor/skice-svijeta/svijet2.js');
  let broj = 0;
  const uIgri = async () => (await import(pathToFileURL(join(mapa, 'igra/podaci/svjetovi.js')).href + '?' + broj++)).SVJETOVI;
  const d = mali();
  d.karta = d.karta.map((x) => x + '.');
  let x = await zovi('spremiSvijet', { svijet: d });
  assert.deepEqual([x.vrsta, await uIgri()], ['igra', { svijet2: d }]);
  assert.equal(x.svjetovi.length, Object.keys(IZVORNE_KARTE).length);
  const prije = await readFile(put, 'utf8');
  const losa = structuredClone(d);
  losa.narodi[0].figure = [];
  x = await zovi('spremiSvijet', { svijet: losa });
  assert.ok(x.vrsta === 'skica' && existsSync(skica) && (await readFile(put, 'utf8')) === prije);
  // Izvorna karta: datoteka se makne, a promijenjena ostane u kopijama.
  x = await zovi('spremiSvijet', { svijet: mali() });
  assert.deepEqual([x.vrsta, await uIgri(), existsSync(put), existsSync(skica)], ['izvorna', {}, false, false]);
  const { kopije } = await zovi('kopijeSvijeta', { id: 'svijet2' });
  assert.deepEqual(kopije.map((k) => k.vrsta).sort(), ['igra', 'skica']);
  assert.match((await zovi('spremiSvijet', { svijet: { ...d, id: '../x' } })).greska, /ne postoji/);
  assert.match((await zovi('kopijeSvijeta', { id: '__proto__' })).greska, /ne postoji/);
}));

test('World War: isprobavanje ne mijenja datoteke', () => uKopiji(async ({ mapa, adresa, zovi }) => {
  const x = await zovi('isprobajSvijet', { svijet: mali(), broj: 2, narod: 'Kina' });
  const dohvati = async (put) => (await fetch(adresa + x.adresa + put)).text();
  assert.match(await dohvati('igra/podaci/svjetovi.js'), /"svijet2"/);
  assert.match(await dohvati('igra/podaci/drzave.js'), /SVE_DRZAVE/);
  assert.match(await dohvati('pokreni.js'), /'sah-svijeta', JSON/);
  assert.ok(!existsSync(join(mapa, 'igra/podaci/svjetovi')));
  assert.match((await zovi('isprobajSvijet', { svijet: mali(), broj: 3, narod: 'Kina' })).greska, /igrača/);
  assert.match((await zovi('isprobajSvijet', { svijet: mali(), broj: 2, narod: 'Rim' })).greska, /narod/);
  assert.equal((await fetch(adresa + '/svijet')).status, 200);
}));
