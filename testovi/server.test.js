import test from 'node:test';
import assert from 'node:assert/strict';
import { napraviServer } from '../server/server.js';
import { dopusteniPotezi } from '../igra/pravila.js';
import { KARTE } from '../igra/podaci/karte.js';
import { IME_IGRE } from '../igra/ime.js';

const BRZO = { prikaz: () => 1, promocija: 40, sekunda: 5 }; // krug od 40 "sekundi" traje 200 ms
const cekaj = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function sServerom(vrijeme, radi) {
  const server = napraviServer({ vrijeme });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}`;
  const zovi = async (radnja, x) => {
    const o = await fetch(`${url}/api/${radnja}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) });
    return { status: o.status, ...(await o.json()) };
  };
  // Igrač koji sluša sobu; zadnji je najnoviji prikaz.
  const slusaj = async (tko) => {
    const prekid = new AbortController();
    const o = await fetch(`${url}/api/slusaj`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(tko), signal: prekid.signal });
    const x = { ...tko, zadnji: null, svi: [], kad: () => {}, prekini: () => prekid.abort() };
    (async () => {
      let ostatak = '';
      const citac = new TextDecoder();
      for await (const dio of o.body) {
        const redovi = (ostatak + citac.decode(dio, { stream: true })).split('\n');
        ostatak = redovi.pop();
        for (const r of redovi.filter((y) => y.startsWith('data: ')).map((y) => y.slice(6))) { x.zadnji = JSON.parse(r); x.svi.push(r); x.kad(x.zadnji); }
      }
    })().catch(() => {});
    return x;
  };
  const dok = async (uvjet, opis) => {
    const t = Date.now();
    while (!uvjet()) {
      if (Date.now() - t > 15000) throw new Error('Predugo čekanje: ' + opis);
      await cekaj(3);
    }
  };
  try { await radi({ url, zovi, slusaj, dok }); } finally {
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
  }
}

async function novaSoba({ zovi, slusaj }, ljudi, racunala = 0) {
  const prvi = await zovi('soba', { ime: 'Igrač 1' });
  const igraci = [await slusaj({ kod: prvi.kod, kljuc: prvi.kljuc })];
  for (let i = 2; i <= ljudi; i++) {
    const x = await zovi('udji', { kod: prvi.kod.toLowerCase(), ime: 'Igrač ' + i });
    igraci.push(await slusaj({ kod: x.kod, kljuc: x.kljuc }));
  }
  if (racunala) assert.equal((await zovi('postavke', { ...igraci[0], zadnji: 0, svi: 0, racunala })).status, 200);
  return igraci;
}
const tko = ({ kod, kljuc }) => ({ kod, kljuc });

test('čekaonica: pravila ulaska i domaćina', () => sServerom({}, async (h) => {
  const [a, b] = await novaSoba(h, 2);
  assert.match((await h.zovi('udji', { kod: 'XXXXX', ime: 'A' })).greska, /ne postoji/);
  assert.match((await h.zovi('udji', { kod: a.kod, ime: 'igrač 1' })).greska, /već u sobi/);
  assert.match((await h.zovi('udji', { kod: a.kod, ime: '  ' })).greska, /ime/);
  assert.match((await h.zovi('kreni', tko(b))).greska, /domaćin/);
  assert.match((await h.zovi('postavke', { ...tko(a), racunala: 11 })).greska, /Previše/);
  assert.match((await h.zovi('kreni', { kod: a.kod, kljuc: 'krivi' })).greska, /Nisi/);
  for (const sekundi of [9, 601, 40.5, '60', null, -1]) assert.match((await h.zovi('postavke', { ...tko(a), sekundi })).greska, /od 10 do 600/, String(sekundi));
  assert.match((await h.zovi('postavke', { ...tko(b), sekundi: 60 })).greska, /domaćin/);
  for (const sekundi of [10, 600, 75]) assert.equal((await h.zovi('postavke', { ...tko(a), sekundi })).status, 200);
  await h.dok(() => b.zadnji.sekundi === 75, 'svi vide novo vrijeme');
  await h.zovi('napusti', tko(a));
  await h.dok(() => b.zadnji.domacin === 0 && b.zadnji.igraci.length === 1, 'novi domaćin');
  assert.match((await h.zovi('kreni', tko(b))).greska, /2 igrača/);
}));

test('biranje naroda u sobi', () => sServerom({}, async (h) => {
  const [a, b, c] = await novaSoba(h, 3, 1);
  const biraj = (x, narod) => h.zovi('narod', { ...tko(x), narod });
  assert.equal((await biraj(a, 'Rim')).status, 200);
  assert.match((await biraj(b, 'Rim')).greska, /već odabran/);
  assert.match((await biraj(b, 'Mali')).greska, /nema na ovoj karti/);
  assert.match((await biraj(b, { x: 1 })).greska, /nema na ovoj karti/);
  await biraj(b, 'Indija');
  await biraj(b, 'Inke'); // predomislio se, Indija je opet slobodna
  assert.equal((await biraj(c, 'Indija')).status, 200);
  assert.equal((await biraj(c, null)).status, 200);
  await h.zovi('kreni', tko(a));
  await h.dok(() => [a, b, c].every((x) => x.zadnji?.status === 'igra'), 'početak');
  const narod = (x) => KARTE[x.zadnji.karta].narodi[x.zadnji.narodi[x.zadnji.ja]].ime;
  assert.equal(narod(a), 'Rim');
  assert.equal(narod(b), 'Inke');
  assert.ok(!['Rim', 'Inke'].includes(narod(c)));
  assert.equal(new Set(a.zadnji.narodi).size, 4);
  assert.equal(new Set([a, b, c].map((x) => x.zadnji.ja)).size, 3);
  assert.match((await biraj(a, 'Kina')).greska, /već počela/);
}));

test('izbor naroda ostaje zapamćen kad ga nova karta nema', () => sServerom({}, async (h) => {
  const [a, b] = await novaSoba(h, 2);
  await h.zovi('narod', { ...tko(a), narod: 'Maje' });
  await h.zovi('postavke', { ...tko(a), racunala: 4 });
  assert.equal((await h.zovi('narod', { ...tko(b), narod: 'Kina' })).status, 200);
  await h.zovi('kreni', tko(a)); // Maja nema na srednjoj karti: ždrijeb, i karta je bez Amerika
  await h.dok(() => a.zadnji?.status === 'igra' && b.zadnji?.status === 'igra', 'početak');
  assert.equal(a.zadnji.narodi.length, 6);
  assert.equal(KARTE[b.zadnji.karta].narodi[b.zadnji.narodi[b.zadnji.ja]].ime, 'Kina');
}));

test('izbor karte u sobi', () => sServerom({}, async (h) => {
  const [a, b] = await novaSoba(h, 2);
  const biraj = (x, narod) => h.zovi('narod', { ...tko(x), narod });
  for (const vrsta of ['x', 'toString', 5, null]) assert.match((await h.zovi('postavke', { ...tko(a), vrsta })).greska, /ne postoji/);
  assert.match((await h.zovi('postavke', { ...tko(b), vrsta: 'bez' })).greska, /domaćin/);
  assert.equal((await biraj(a, 'Rim')).status, 200);
  assert.match((await biraj(b, 'Maje')).greska, /nije na istoj karti/);
  assert.equal((await h.zovi('postavke', { ...tko(a), vrsta: 'velika' })).status, 200);
  assert.equal((await biraj(b, 'Maje')).status, 200);
  await h.zovi('kreni', tko(a));
  await h.dok(() => [a, b].every((x) => x.zadnji?.status === 'igra'), 'početak');
  assert.equal(a.zadnji.karta, 'svijet12');
  const narod = (x) => KARTE[x.zadnji.karta].narodi[x.zadnji.narodi[x.zadnji.ja]].ime;
  assert.deepEqual([narod(a), narod(b)], ['Rim', 'Maje']);
}));

test('server ne šalje svoje datoteke ni tuđe tajne', () => sServerom({}, async (h) => {
  for (const put of ['/server/server.js', '/package.json', '/igra/../server/soba.js', '/igra/%2e%2e/package.json', '/igra/..%5cpackage.json']) {
    assert.equal((await fetch(h.url + put)).status, 404, put);
  }
  assert.equal((await fetch(h.url + '/')).status, 200);
  assert.deepEqual(await (await fetch(h.url + '/zdravlje')).json(), { radi: true });
  const [a, b] = await novaSoba(h, 2);
  await h.zovi('kreni', tko(a));
  await h.dok(() => a.zadnji?.status === 'igra' && b.zadnji?.status === 'igra', 'početak');
  const p = dopusteniPotezi(a.zadnji.s, a.zadnji.ja)[0];
  assert.equal((await h.zovi('potez', { ...tko(a), krug: 1, potez: p })).status, 200);
  await h.dok(() => b.zadnji.igraci[a.zadnji.ja].predao, 'oznaka da je predao');
  assert.ok(!b.svi.some((x) => x.includes(a.kljuc) || x.includes('potezi') || x.includes('"na":{"r"')), 'potez se ne vidi prije odigravanja');
  assert.match((await h.zovi('potez', { ...tko(a), krug: 1, potez: p })).greska, /već predan/);
  assert.match((await h.zovi('potez', { ...tko(b), krug: 1, potez: p })).greska, /nije dopušten/, 'tuđa figura');
  assert.match((await h.zovi('potez', { ...tko(b), krug: 2, potez: p })).greska, /završio/);
  assert.match((await h.zovi('potez', { ...tko(b), krug: 1, potez: null })).greska, /Preskočiti/);
  assert.match((await h.zovi('potez', { ...tko(b), krug: 1, potez: { figura: 1 } })).greska, /nije dopušten/);
  const q = dopusteniPotezi(b.zadnji.s, b.zadnji.ja)[0];
  await h.zovi('potez', { ...tko(b), krug: 1, potez: q });
  await h.dok(() => a.zadnji.s.krug === 2 && b.zadnji.s.krug === 2, 'krug 2');
  assert.deepEqual(a.zadnji.s, b.zadnji.s, 'svi vide isto stanje');
}));

for (const [ljudi, racunala] of [[2, 0], [3, 0], [5, 0], [7, 0], [8, 0], [12, 0], [1, 1], [2, 8]]) {
  test(`cijela partija: ${ljudi} ljudi i ${racunala} računala`, () => sServerom(BRZO, async (h) => {
    const igraci = await novaSoba(h, ljudi, racunala);
    let x = ljudi * 100 + racunala;
    const slucajno = (n) => (x = (x * 48271) % 2147483647) % n;
    for (const ig of igraci) {
      let zadnjiKrug = 0;
      ig.kad = (v) => {
        if (v.status !== 'igra' || !v.s.igraci[v.ja].ziv) return;
        if (v.s.promocija !== null) {
          if (v.s.figure.find((f) => f.id === v.s.promocija).igrac === v.ja) h.zovi('promocija', { ...tko(ig), krug: v.s.krug, tip: 'T' }).catch(() => {});
        } else if (zadnjiKrug !== v.s.krug) {
          zadnjiKrug = v.s.krug;
          const p = dopusteniPotezi(v.s, v.ja);
          const uzima = p.filter((q) => v.s.figure.some((f) => f.r === q.na.r && f.c === q.na.c));
          const izbor = uzima.length ? uzima : p;
          h.zovi('potez', { ...tko(ig), krug: v.s.krug, potez: izbor.length ? izbor[slucajno(izbor.length)] : null }).catch(() => {});
        }
      };
    }
    await h.zovi('kreni', tko(igraci[0]));
    await h.dok(() => igraci.every((i) => i.zadnji?.status === 'kraj'), 'kraj partije');
    const v = igraci[0].zadnji;
    assert.equal(v.igraci.length, ljudi + racunala);
    assert.ok(v.s.kraj.remi || v.s.igraci.filter((y) => y.ziv).length === 1);
  }));
}

test('odspojeni igrač: krug mu istekne, više ga ne čekamo i može se vratiti', () => sServerom({ prikaz: () => 1, sekunda: 10 }, async (h) => {
  const [a, b] = await novaSoba(h, 2);
  await h.zovi('kreni', tko(a));
  await h.dok(() => a.zadnji?.status === 'igra', 'početak');
  b.prekini();
  const igraj = () => h.zovi('potez', { ...tko(a), krug: a.zadnji.s.krug, potez: dopusteniPotezi(a.zadnji.s, a.zadnji.ja).find((p) => !a.zadnji.s.figure.some((f) => f.r === p.na.r && f.c === p.na.c)) });
  let t = Date.now();
  await igraj();
  await h.dok(() => a.zadnji.s.krug === 2, 'istek prvog kruga');
  assert.ok(Date.now() - t > 200, 'prvi put ga čekamo do kraja');
  t = Date.now();
  await igraj();
  await h.dok(() => a.zadnji.s.krug === 3, 'drugi krug');
  assert.ok(Date.now() - t < 200, 'drugi put ga ne čekamo');
  const opet = await h.slusaj(tko(b));
  await h.dok(() => opet.zadnji, 'povratak');
  assert.equal(opet.zadnji.s.krug, 3);
  // Kad svi odu, igra stoji.
  a.prekini(); opet.prekini();
  await cekaj(900);
  const vracen = await h.slusaj(tko(a));
  await h.dok(() => vracen.zadnji, 'nastavak');
  assert.equal(vracen.zadnji.s.krug, 3);
  assert.ok(vracen.zadnji.ostaloMs > 300);
}));

test('stranica: ime igre i slike bez nastavka', () => sServerom({}, async ({ url }) => {
  const stranica = await (await fetch(url)).text();
  assert.ok(stranica.includes(`<title>${IME_IGRE}</title>`));
  assert.ok(!stranica.includes('{{'));
  const slika = await fetch(url + '/izgled/slike/logo');
  assert.deepEqual([slika.status, slika.headers.get('content-type')], [200, 'image/svg+xml; charset=utf-8']);
  for (const x of ['/izgled/slike/nema', '/izgled/slike/..%2f..%2fpackage', '/izgled/stil', '/package.json', '/izgled/slike']) assert.equal((await fetch(url + x)).status, 404, x);
}));
