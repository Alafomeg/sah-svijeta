// Računalo protiv računala u Nation Waru: npm run turnir
// Svaki par igra 20 partija, a svaka država u paru počinje 10 puta. Drugi broj: npm run turnir -- 40
// Rezultat je uvijek isti, jer je slučajnost zadana brojem partije.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { DRZAVE } from '../igra/podaci/drzave.js';
import { novaNation, odigrajPotez, promoviraj, potezRacunalaNation, PROMOCIJA_RACUNALA } from '../igra/nationwar.js';

export function slucajnost(sjeme) {
  let x = sjeme >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const PAROVI = Object.keys(DRZAVE).flatMap((a, i, svi) => svi.slice(i + 1).map((b) => [a, b]));

// Vraća { pobjednik: id države ili null, krugova, uzimanja }.
export function odigrajPartiju(par, prvi, sjeme) {
  const slucajno = slucajnost(sjeme);
  let s = novaNation(par, prvi);
  while (!s.kraj) {
    s = odigrajPotez(s, potezRacunalaNation(s, slucajno)).stanje;
    if (s.promocija !== null) s = promoviraj(s, PROMOCIJA_RACUNALA);
  }
  return { pobjednik: s.kraj.remi ? null : par[s.kraj.pobjednik], krugova: s.krug };
}

if (!isMainThread) {
  parentPort.on('message', ({ p, n }) => parentPort.postMessage({ p, n, ...odigrajPartiju(PAROVI[p], n % 2, p * 1000 + n) }));
} else if (process.argv[1]?.endsWith('turnir.js')) {
  const partija = Number(process.argv[2] ?? 20);
  const red = PAROVI.flatMap((_, p) => Array.from({ length: partija }, (_, n) => ({ p, n })));
  const svi = [];
  const pocetak = Date.now();
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, availableParallelism() - 1)) }, () => new Promise((ok, greska) => {
    const w = new Worker(new URL(import.meta.url), { workerData });
    const dalje = () => (red.length ? w.postMessage(red.shift()) : w.terminate().then(ok));
    w.on('message', (x) => { svi.push(x); dalje(); });
    w.on('error', greska);
    dalje();
  })));
  const ime = (id) => DRZAVE[id].ime;
  const tablica = Object.keys(DRZAVE).map((id) => {
    const moje = svi.filter((x) => PAROVI[x.p].includes(id));
    const pobjeda = moje.filter((x) => x.pobjednik === id).length;
    const remija = moje.filter((x) => !x.pobjednik).length;
    return { Država: ime(id), Partija: moje.length, Pobjeda: pobjeda, Poraza: moje.length - pobjeda - remija, Remija: remija, 'Pobjeda %': Math.round((100 * pobjeda) / moje.length) };
  }).sort((a, b) => b.Pobjeda - a.Pobjeda);
  console.table(tablica);
  console.log('Po parovima (pobjede prve : pobjede druge, remiji):');
  PAROVI.forEach(([a, b], p) => {
    const x = svi.filter((y) => y.p === p);
    const n = (id) => x.filter((y) => y.pobjednik === id).length;
    console.log(`  ${ime(a)} - ${ime(b)}  ${n(a)} : ${n(b)}, ${n(null)}`);
  });
  const prvi = svi.filter((x) => x.pobjednik && x.pobjednik === PAROVI[x.p][x.n % 2]).length;
  const rijesene = svi.filter((x) => x.pobjednik).length;
  console.log(`Pobijedio je onaj tko počinje: ${prvi} od ${rijesene} riješenih. Prosječno krugova: ${Math.round(svi.reduce((a, x) => a + x.krugova, 0) / svi.length)}. Partija: ${svi.length}, trajalo ${Math.round((Date.now() - pocetak) / 1000)} s.`);
}
