// Server igre: šalje stranicu i vodi online sobe.
//   npm start        samo ovo računalo
//   npm run mreza    i drugi uređaji na istoj mreži (npr. mobiteli na istom Wi-Fi-ju)
// Na Renderu se pokreće prema datoteci render.yaml.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Soba, Greska } from './soba.js';
import { IME_IGRE } from '../igra/ime.js';

const MAPA = fileURLToPath(new URL('..', import.meta.url));
const VRSTE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const SLIKE = ['.webp', '.png', '.jpg', '.svg']; // ovim se redom traži slika kad je zatražena bez nastavka
const JAVNO = ['igra', 'izgled', 'index.html']; // server i testovi se ne šalju van
const SLOVA = 'ABCDEFGHJKLMNPRSTUVZ'; // bez slova koja se lako zamijene
const NAJVISE_SOBA = 500;
const NAJVECI_ZAHTJEV = 4096;
const SAT = 3600000;
const ZASTITA = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

// Iza posrednika (Render) svi zahtjevi dolaze s njegove adrese, a prava je u zaglavlju.
// Zaglavlje se može lažirati, pa služi samo za ograničavanje broja zahtjeva.
function adresaOd(zahtjev, izaPosrednika) {
  const prava = izaPosrednika && zahtjev.headers['x-forwarded-for']?.split(',')[0].trim();
  return prava || zahtjev.socket.remoteAddress;
}

// Slike u izgled/slike traže se po imenu bez nastavka, pa ih dizajner može zamijeniti drugom vrstom.
async function pronadji(ime) {
  if (extname(ime) || !ime.startsWith(join('izgled', 'slike') + sep)) return { ime, sadrzaj: await readFile(join(MAPA, ime)) };
  for (const nastavak of SLIKE) {
    try { return { ime: ime + nastavak, sadrzaj: await readFile(join(MAPA, ime + nastavak)) }; } catch { /* sljedeća vrsta */ }
  }
  throw new Error('nema slike');
}

export function napraviServer({ vrijeme, izaPosrednika = false } = {}) {
  const sobe = new Map();
  const brojac = new Map(); // adresa -> broj zahtjeva u ovoj minuti

  function noviKod() {
    for (;;) {
      const kod = Array.from({ length: 5 }, () => SLOVA[randomInt(SLOVA.length)]).join('');
      if (!sobe.has(kod)) return kod;
    }
  }
  function soba(kod) {
    const x = sobe.get(String(kod ?? '').trim().toUpperCase());
    if (!x) throw new Greska('Soba ne postoji ili je istekla.');
    return x;
  }

  const radnje = {
    soba({ ime, sekundi }) {
      if (sobe.size >= NAJVISE_SOBA) throw new Greska('Server je pun, pokušaj kasnije.');
      const x = new Soba(noviKod(), { sekundi, vrijeme });
      const kljuc = x.udji(ime);
      sobe.set(x.kod, x);
      return { kod: x.kod, kljuc };
    },
    udji({ kod, ime }) {
      const x = soba(kod);
      return { kod: x.kod, kljuc: x.udji(ime) };
    },
    postavke: ({ kod, kljuc, racunala, sekundi, vrsta }) => soba(kod).promijeniPostavke(String(kljuc), { racunala, sekundi, vrsta }),
    narod: ({ kod, kljuc, narod }) => soba(kod).odaberiNarod(kljuc, narod ?? null),
    kreni: ({ kod, kljuc }) => soba(kod).kreni(kljuc),
    potez: ({ kod, kljuc, krug, potez }) => soba(kod).predaj(kljuc, { krug, potez }),
    promocija: ({ kod, kljuc, krug, tip }) => soba(kod).promocija(kljuc, { krug, tip }),
    napusti({ kod, kljuc }) {
      const x = soba(kod);
      x.napusti(kljuc);
      if (!x.domacin) {
        x.zatvori();
        sobe.delete(x.kod);
      }
    },
  };

  async function procitaj(zahtjev) {
    if (!zahtjev.headers['content-type']?.startsWith('application/json')) throw new Greska('Neispravan zahtjev.');
    let tekst = '';
    for await (const dio of zahtjev) {
      tekst += dio;
      if (tekst.length > NAJVECI_ZAHTJEV) throw new Greska('Zahtjev je prevelik.');
    }
    try {
      const x = JSON.parse(tekst);
      if (x && typeof x === 'object') return x;
    } catch { /* ispod */ }
    throw new Greska('Neispravan zahtjev.');
  }

  // Otvorena veza (Server-Sent Events): "data:" je jedan prikaz igre, a ":" znači da je veza živa.
  function slusaj(odgovor, { kod, kljuc }) {
    const x = soba(kod);
    x.igrac(kljuc);
    odgovor.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
    const odspoji = x.spoji(kljuc, (prikaz) => odgovor.write(`data: ${JSON.stringify(prikaz)}\n\n`));
    const otkucaj = setInterval(() => odgovor.write(':\n\n'), 15000);
    odgovor.on('close', () => {
      clearInterval(otkucaj);
      odspoji();
    });
  }

  async function datoteka(zahtjev, odgovor) {
    const put = decodeURIComponent(new URL(zahtjev.url, 'http://x').pathname);
    const trazeno = normalize(put === '/' ? 'index.html' : put.slice(1));
    if (!JAVNO.includes(trazeno.split(sep)[0])) throw new Error('nije javno');
    const { ime, sadrzaj } = await pronadji(trazeno);
    odgovor.writeHead(200, { 'content-type': (VRSTE[extname(ime)] ?? 'text/plain') + '; charset=utf-8', 'cache-control': 'no-cache', ...ZASTITA });
    odgovor.end(ime === 'index.html' ? sadrzaj.toString().replaceAll('{{IME_IGRE}}', IME_IGRE) : sadrzaj);
  }

  const server = createServer(async (zahtjev, odgovor) => {
    const json = (status, x) => odgovor.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(x));
    if (zahtjev.url === '/zdravlje') return json(200, { radi: true }); // ovako Render provjerava radi li server
    if (zahtjev.method !== 'POST') return datoteka(zahtjev, odgovor).catch(() => odgovor.writeHead(404).end('Nije pronađeno'));
    try {
      const adresa = adresaOd(zahtjev, izaPosrednika);
      brojac.set(adresa, (brojac.get(adresa) ?? 0) + 1);
      if (brojac.get(adresa) > 600) return json(429, { greska: 'Previše zahtjeva, pričekaj minutu.' });
      const radnja = zahtjev.url.replace('/api/', '');
      const podaci = await procitaj(zahtjev);
      if (radnja === 'slusaj') return slusaj(odgovor, podaci);
      if (!Object.hasOwn(radnje, radnja)) return json(404, { greska: 'Nepoznata radnja.' });
      json(200, radnje[radnja](podaci) ?? {});
    } catch (e) {
      if (!(e instanceof Greska)) console.error(e);
      if (odgovor.headersSent) odgovor.end();
      else json(e instanceof Greska ? 400 : 500, { greska: e instanceof Greska ? e.message : 'Greška na serveru.' });
    }
  });

  // Posrednik ponovno koristi veze, pa ih ne smijemo zatvoriti prije njega.
  server.keepAliveTimeout = 120000;
  server.headersTimeout = 125000;

  const minuta = setInterval(() => brojac.clear(), 60000);
  const ciscenje = setInterval(() => {
    // Prazna čekaonica se briše nakon 10 minuta, a partija bez igrača nakon 2 sata.
    for (const x of sobe.values()) if (!x.netkoSpojen && Date.now() - x.zadnjaAktivnost > (x.status === 'cekanje' ? SAT / 6 : 2 * SAT)) {
      x.zatvori();
      sobe.delete(x.kod);
    }
  }, 10 * 60000);
  server.on('close', () => {
    clearInterval(minuta);
    clearInterval(ciscenje);
    sobe.forEach((x) => x.zatvori());
  });
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mreza = process.argv.includes('--mreza');
  const port = Number(process.env.PORT ?? 5173);
  napraviServer({ izaPosrednika: !!process.env.RENDER }).listen(port, mreza ? '0.0.0.0' : '127.0.0.1', () => {
    console.log(`Igra je na http://localhost:${port}`);
    if (!mreza || process.env.RENDER) return;
    for (const a of Object.values(networkInterfaces()).flat()) {
      if (a.family === 'IPv4' && !a.internal) console.log(`Za druge uređaje na istoj mreži: http://${a.address}:${port}`);
    }
  });
}
