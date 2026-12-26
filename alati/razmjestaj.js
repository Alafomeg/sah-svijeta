// Slaže početni razmještaj: miješa figure unutar zemlje svakog naroda dok nijedan kralj
// nije napadnut, a mogućih uzimanja u prvom krugu bude što manje.
// Samo neke karte: node alati/razmjestaj.js svijet7 svijet12 (ostale zadrže stari razmještaj).
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { FIGURE } from '../igra/podaci/figure.js';
import { KARTE } from '../igra/podaci/karte.js';
import { polja } from '../igra/podaci/pomocno.js';
import { novaIgra, doseg, udaljenost } from '../igra/pravila.js';

const TRAJANJE_MS = 6000;
let sjeme = 7;
const slucajno = () => ((sjeme = (sjeme * 1664525 + 1013904223) >>> 0) / 2 ** 32);

// Svaka karta radi u svojoj niti.
if (isMainThread) {
  const trazene = process.argv.slice(2);
  const rezultati = await Promise.all(Object.keys(KARTE).map((id) => new Promise((ok, ne) => {
    if (trazene.length && !trazene.includes(id)) return ok({ id, figure: KARTE[id].razmjestaj, kraljevi: '- (nije mijenjano)' });
    new Worker(new URL(import.meta.url), { workerData: id }).on('message', ok).on('error', ne);
  })));
  zapisi(rezultati);
} else trazi(KARTE[workerData]);

function trazi({ karta, narodi: NARODI, igraca, redoslijed }) {
const figure = [];
const kopnene = NARODI.map((n, igrac) => {
  const k = polja(n.kopno, karta.okvir);
  const m = polja(n.more, karta.okvir);
  if (k.length !== n.vojska.length) throw new Error(`${n.ime}: ${k.length} polja, ${n.vojska.length} figura`);
  if (m.length !== n.brodova) throw new Error(`${n.ime}: ${m.length} morskih polja, ${n.brodova} brodova`);
  m.forEach((p) => figure.push({ tip: 'B', igrac, ...p }));
  return k.map((p, i) => figure.push({ tip: n.vojska[i], igrac, ...p }) - 1);
});
const s = novaIgra({ karta: karta, igraci: NARODI, figure });
s.figure.forEach((f) => {
  if (f.tip !== 'B' && karta.teren[f.r][f.c] !== '#') throw new Error('Kopnena figura u moru: ' + NARODI[f.igrac].ime);
});

// Otvoreno more: najveća povezana morska površina. Brodovi počinju samo ondje.
const ocean = (() => {
  const vidjeno = new Set();
  let najvece = new Set();
  for (let r = 0; r < karta.visina; r++) for (let c = 0; c < karta.sirina; c++) {
    if (karta.teren[r][c] === '#' || vidjeno.has(r * 100 + c)) continue;
    const dio = new Set([r * 100 + c]);
    for (const k of dio) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const a = Math.floor(k / 100) + dr, b = (k % 100) + dc;
      if (karta.teren[a]?.[b] === '~') dio.add(a * 100 + b);
    }
    dio.forEach((k) => vidjeno.add(k));
    if (dio.size > najvece.size) najvece = dio;
  }
  return najvece;
})();
for (const f of s.figure) if (f.tip === 'B' && !ocean.has(f.r * 100 + f.c)) throw new Error(NARODI[f.igrac].ime + ': brod je zarobljen');

// Početak mora biti siguran za svaki broj igrača na ovoj karti.
const postave = Array.from({ length: igraca[1] - igraca[0] + 1 }, (_, i) =>
  new Set(redoslijed.slice(0, igraca[0] + i).map((ime) => NARODI.findIndex((n) => n.ime === ime))));

function ocjena() {
  const z = { cijena: 0, kraljevi: 0, uzimanja: 0 };
  for (const p of postave) {
    const o = ocjenaPostave(p);
    for (const k in z) z[k] += o[k];
  }
  return z;
}

function ocjenaPostave(postava) {
  const figure = s.figure.filter((f) => postava.has(f.igrac));
  const ploca = new Map(figure.map((f) => [f.r * 100 + f.c, f]));
  let cijena = 0, kraljevi = 0, uzimanja = 0;
  for (const f of figure) {
    const cilj = doseg(s, f, (_, r, c) => ploca.get(r * 100 + c) ?? null);
    if (f.tip === 'P' && !cilj.length) cijena += 6;
    if (f.tip === 'K') {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (ploca.get((f.r + dr) * 100 + f.c + dc)?.igrac !== f.igrac) cijena += 3;
    }
    for (const p of cilj) {
      const meta = ploca.get(p.r * 100 + p.c);
      if (!meta) continue;
      uzimanja++;
      if (meta.tip === 'K') { kraljevi++; cijena += 2000; } else cijena += 8 + 4 * FIGURE[meta.tip].bodovi;
    }
  }
  return { cijena, kraljevi, uzimanja };
}

// Brod smije na more do 2 polja od vlastite zemlje, a barem 2 polja od tuđih figura.
const brodovi = s.figure.filter((f) => f.tip === 'B');
const zemlja = NARODI.map((n) => polja(n.kopno, karta.okvir));
function novoMjesto(b) {
  const z = zemlja[b.igrac][Math.floor(slucajno() * zemlja[b.igrac].length)];
  if (b.r === 0) return null; // brod na najsjevernijoj paraleli ostaje gdje je
  const p = { r: z.r + Math.floor(slucajno() * 5) - 2, c: z.c + Math.floor(slucajno() * 5) - 2 };
  if (p.r <= 0 || p.c < 0 || !ocean.has(p.r * 100 + p.c) || udaljenost(p, s.sunce) === 0) return null;
  return s.figure.every((f) => f === b || udaljenost(f, p) >= (f.igrac === b.igrac ? 1 : 2)) ? p : null;
}

function zamijeni(a, b) { [a.tip, b.tip] = [b.tip, a.tip]; }
const snimka = () => s.figure.map((f) => ({ tip: f.tip, igrac: f.igrac, r: f.r, c: f.c }));
let sada = ocjena();
let najbolje = { ...sada, figure: snimka() };
const pocetak = Date.now();
let koraka = 0;
while (Date.now() - pocetak < TRAJANJE_MS) {
  const t = 60 * (1 - (Date.now() - pocetak) / TRAJANJE_MS) + 0.3;
  if (slucajno() < 0.3) {
    const b = brodovi[Math.floor(slucajno() * brodovi.length)];
    const p = novoMjesto(b);
    if (!p) continue;
    const staro = { r: b.r, c: b.c };
    Object.assign(b, p);
    const nova = ocjena();
    if (nova.cijena <= sada.cijena || slucajno() < Math.exp((sada.cijena - nova.cijena) / t)) {
      sada = nova;
      if (nova.cijena < najbolje.cijena) najbolje = { ...nova, figure: snimka() };
    } else Object.assign(b, staro);
    continue;
  }
  const skup = kopnene[Math.floor(slucajno() * kopnene.length)];
  const a = s.figure[skup[Math.floor(slucajno() * skup.length)]];
  const b = s.figure[skup[Math.floor(slucajno() * skup.length)]];
  if (a.tip === b.tip) continue;
  zamijeni(a, b);
  const nova = ocjena();
  koraka++;
  if (nova.cijena <= sada.cijena || slucajno() < Math.exp((sada.cijena - nova.cijena) / t)) {
    sada = nova;
    if (nova.cijena < najbolje.cijena) najbolje = { ...nova, figure: snimka() };
  } else zamijeni(a, b);
}

parentPort.postMessage({ id: karta.id, ...najbolje });
}

function zapisi(rezultati) {
  const tekst = rezultati.map(({ id, figure }) => {
    const redovi = figure.map((f) => `    { tip: '${f.tip}', igrac: ${f.igrac}, r: ${f.r}, c: ${f.c} }, // ${KARTE[id].narodi[f.igrac].ime}`);
    return `  ${id}: [\n${redovi.join('\n')}\n  ],\n`;
  }).join('');
  writeFileSync(new URL('../igra/podaci/razmjestaj.js', import.meta.url),
    `// Početni razmještaj svih karata. Napravio ga je alati/razmjestaj.js.\nexport const RAZMJESTAJ = {\n${tekst}};\n`);
  for (const r of rezultati) console.log(`${r.id}: ${r.figure.length} figura, napadnutih kraljeva ${r.kraljevi}`);
}
