// Lokalni server editora karata: npm run editor
// Sluša samo na ovom računalu. Server igre (i Render) ne zna za njega i ne šalje mapu alati.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { napraviServer } from '../../server/server.js';
import { IZVORNE_KARTE } from '../../igra/podaci/karte.js';
import * as svijet from './svijet.js';
import { ID, greskaOblika, upozorenja, zaIgru, zapisDrzave } from './drzava.js';

const PROJEKT = fileURLToPath(new URL('../..', import.meta.url));
const OVDJE = fileURLToPath(new URL('.', import.meta.url));
const PORT = 5180;
const STRANICA = { '/': ['index.html', 'text/html'], '/editor.js': ['editor.js', 'text/javascript'], '/editor.css': ['editor.css', 'text/css'], '/drzava.js': ['drzava.js', 'text/javascript'],
  '/svijet': ['svijet.html', 'text/html'], '/svijet-editor.js': ['svijet-editor.js', 'text/javascript'], '/svijet.js': ['svijet.js', 'text/javascript'] };
const NAJVECI_ZAHTJEV = 200000;
class Greska extends Error {}

// mapa: gdje su podaci. U provjerama je to privremena kopija.
export function napraviEditor({ mapa = PROJEKT } = {}) {
  const uIgri = join(mapa, 'igra', 'podaci', 'drzave');
  const popis = join(mapa, 'igra', 'podaci', 'drzave.js');
  const skice = join(mapa, 'alati', 'editor', 'skice');
  const kopije = join(mapa, 'alati', 'editor', 'kopije');
  // Karte World Wara: promijenjene, njihov popis, skice i kopije.
  const svjetovi = join(mapa, 'igra', 'podaci', 'svjetovi');
  const popisSvjetova = join(mapa, 'igra', 'podaci', 'svjetovi.js');
  const skiceSvijeta = join(mapa, 'alati', 'editor', 'skice-svijeta');
  const kopijeSvijeta = join(mapa, 'alati', 'editor', 'kopije-svijeta');
  const isprobavanja = new Map(); // broj -> { podaci, igraci } ili { svjetovi, partija }
  let zadnjiBroj = 0;
  const igra = napraviServer();

  // ---------- datoteke ----------

  async function ucitaj(put) {
    if (!existsSync(put)) return null;
    // Sadržaj u adresi: promijenjena datoteka se učita ponovno.
    const oznaka = createHash('sha1').update(await readFile(put)).digest('hex');
    try {
      return (await import(`${pathToFileURL(put).href}?${oznaka}`)).default;
    } catch (e) { throw new Greska(`Datoteka se ne može pročitati: ${put} (${e.message})`); }
  }
  const datotekaIgre = (id) => join(uIgri, id + '.js');
  const skica = (id) => join(skice, id + '.js');

  // Prvo u pomoćnu datoteku, pa preimenovanje: prekid usred pisanja ne može pokvariti staru.
  async function zapisi(put, tekst) {
    await writeFile(put + '.novo', tekst);
    await rename(put + '.novo', put);
  }

  // Redoslijed država kao u drzave.js, a nove na kraj.
  async function idIgre() {
    const poznati = [...(await readFile(popis, 'utf8')).matchAll(/from '\.\/drzave\/([a-z0-9]+)\.js'/g)].map((x) => x[1]);
    return poznati.filter((id) => existsSync(datotekaIgre(id)));
  }
  async function upisiUPopis(id) {
    const svi = await idIgre();
    if (svi.includes(id)) return;
    svi.push(id);
    const ime = (x) => (x === id || !/^(hrvatska|bih|britanija|italija|egipat|kina|sad|rusija)$/.test(x) ? 'd_' + x : x);
    await zapisi(popis, `// Države za Nation War. Odvojene su od naroda iz World Wara.
// Popis dopunjava editor karata (npm run editor). Ručno: dodaj datoteku u mapu drzave i ovdje je uvezi i upiši.
${svi.map((x) => `import ${ime(x)} from './drzave/${x}.js';\n`).join('')}
export const SVE_DRZAVE = Object.fromEntries([${svi.map(ime).join(', ')}].map((d) => [d.id, d]));
// Ono što se nudi u igri: bez država koje su u editoru sakrivene.
export const DRZAVE = Object.fromEntries(Object.entries(SVE_DRZAVE).filter(([, d]) => !d.skrivena));
`);
  }

  async function sve() {
    const ids = await idIgre();
    const samoSkice = existsSync(skice) ? (await readdir(skice)).filter((x) => x.endsWith('.js')).map((x) => x.slice(0, -3)).filter((x) => !ids.includes(x)) : [];
    return Promise.all([...ids, ...samoSkice].map(async (id) => ({ id, igra: ids.includes(id) ? await ucitaj(datotekaIgre(id)) : null, skica: await ucitaj(skica(id)) })));
  }

  // Kopija stare verzije, osim ako je ista takva već spremljena.
  async function kopiraj(id, mjesto = join(kopije, id), datoteke = [[datotekaIgre(id), 'igra'], [skica(id), 'skica']]) {
    await mkdir(mjesto, { recursive: true });
    for (const [put, vrsta] of datoteke) {
      if (!existsSync(put)) continue;
      const sadrzaj = await readFile(put, 'utf8');
      const stare = (await readdir(mjesto)).sort();
      if ((await Promise.all(stare.map((x) => readFile(join(mjesto, x), 'utf8')))).includes(sadrzaj)) continue;
      const d = new Date();
      const dva = (x, n = 2) => String(x).padStart(n, '0');
      const vrijeme = `${d.getFullYear()}-${dva(d.getMonth() + 1)}-${dva(d.getDate())}_${dva(d.getHours())}-${dva(d.getMinutes())}-${dva(d.getSeconds())}-${dva(d.getMilliseconds(), 3)}`;
      await writeFile(join(mjesto, `${vrijeme}_${vrsta}.js`), sadrzaj);
    }
  }

  const procitajKopije = async (mjesto) => {
    const imena = existsSync(mjesto) ? (await readdir(mjesto)).filter((x) => x.endsWith('.js')).sort().reverse() : [];
    return Promise.all(imena.map(async (ime) => ({ vrijeme: ime.slice(0, 19), vrsta: ime.includes('_skica') ? 'skica' : 'igra', drzava: await ucitaj(join(mjesto, ime)) })));
  };

  // ---------- karte World Wara ----------

  const datotekaSvijeta = (id) => join(svjetovi, id + '.js');
  const skicaSvijeta = (id) => join(skiceSvijeta, id + '.js');
  const sviSvjetovi = () => Promise.all(Object.entries(IZVORNE_KARTE).map(async ([id, k]) => ({
    id, naziv: k.naziv, igraca: id === 'svijet12' ? [2, 12] : k.igraca, redoslijed: k.redoslijed,
    narodi: k.narodi.map((n) => ({ ime: n.ime, boja: n.boja, kraljSkace: !!n.kraljSkace })),
    izvorna: svijet.izIgre(k), igra: await ucitaj(datotekaSvijeta(id)), skica: await ucitaj(skicaSvijeta(id)),
  })));
  async function zapisiPopisSvjetova() {
    const ids = Object.keys(IZVORNE_KARTE).filter((id) => existsSync(datotekaSvijeta(id)));
    await zapisi(popisSvjetova, `// Karte World Wara promijenjene u editoru karata (npm run editor). Zamjenjuju izvorne iz karte.js.
// Ovu datoteku zapisuje editor.
${ids.map((id) => `import ${id} from './svjetovi/${id}.js';\n`).join('')}export const SVJETOVI = {${ids.length ? ` ${ids.join(', ')} ` : ''}};
`);
  }
  const izvornaZa = (id) => (typeof id === 'string' && Object.hasOwn(IZVORNE_KARTE, id) ? IZVORNE_KARTE[id] : null);
  function provjeriSvijet(d) {
    const greska = svijet.greskaOblika(d, izvornaZa(d?.id));
    if (greska) throw new Greska(greska);
    return { id: d.id, karta: d.karta, narodi: d.narodi.map(({ ime, bodovi, figure }) => ({ ime, bodovi, figure })) };
  }

  function provjeriOblik(d) {
    const greska = greskaOblika(d);
    if (greska) throw new Greska(greska);
    return d;
  }
  function provjeriId(id) {
    if (!ID.test(id ?? '')) throw new Greska('Neispravna oznaka države.');
    return id;
  }

  // ---------- radnje ----------

  const radnje = {
    drzave: async () => ({ drzave: await sve() }),

    // Ispravna država ide u igru, a neispravna samo u skicu. Tada u igri ostaje stara verzija.
    async spremi({ drzava }) {
      provjeriOblik(drzava);
      const { id } = drzava;
      const postojece = await sve();
      if (postojece.some((x) => x.id !== id && [x.igra?.ime, x.skica?.ime].some((ime) => ime?.toLowerCase() === drzava.ime.toLowerCase()))) throw new Greska(`Država s imenom ${drzava.ime} već postoji.`);
      const stara = postojece.find((x) => x.id === id);
      const nova = zaIgru({ ...drzava, skrivena: !!(stara?.igra ?? stara?.skica)?.skrivena });
      const ispravna = !upozorenja(nova).length;
      await kopiraj(id);
      if (ispravna) {
        const x = nova;
        await zapisi(datotekaIgre(id), zapisDrzave(x));
        await upisiUPopis(id);
        await rm(skica(id), { force: true }); // stara skica je u kopijama
      } else {
        await mkdir(skice, { recursive: true });
        await zapisi(skica(id), zapisDrzave(nova));
      }
      return { vrsta: ispravna ? 'igra' : 'skica', drzave: await sve() };
    },

    async sakrij({ id, skrivena }) {
      provjeriId(id);
      const svi = await sve();
      const x = svi.find((y) => y.id === id);
      if (!x?.igra) throw new Greska('Ova država još nije u igri.');
      if (skrivena && svi.filter((y) => y.igra && !y.igra.skrivena && y.id !== id).length < 2) throw new Greska('U igri moraju ostati barem dvije države.');
      await kopiraj(id);
      await zapisi(datotekaIgre(id), zapisDrzave({ ...x.igra, skrivena: !!skrivena }));
      if (x.skica) await zapisi(skica(id), zapisDrzave({ ...x.skica, skrivena: !!skrivena }));
      return { drzave: await sve() };
    },

    async kopije({ id }) {
      return { kopije: await procitajKopije(join(kopije, provjeriId(id))) };
    },

    // Partija s onim što je sada u editoru, i kad nije spremljeno. Datoteke igre se ne mijenjaju.
    async isprobaj({ drzava, automatski, protivnik }) {
      provjeriOblik(drzava);
      if (upozorenja(drzava).some((x) => x.tesko) && !automatski) throw new Greska('Prvo ispravi upozorenja.');
      const podaci = Object.fromEntries((await sve()).filter((x) => x.igra).map((x) => [x.id, x.igra]));
      if (!podaci[protivnik] || protivnik === drzava.id) throw new Greska('Odaberi protivničku državu.');
      if (!automatski) podaci[drzava.id] = zaIgru(drzava);
      isprobavanja.set(++zadnjiBroj, { podaci, igraci: [drzava.id, protivnik] });
      isprobavanja.delete(zadnjiBroj - 20);
      return { adresa: `/isprobaj/${zadnjiBroj}/` };
    },

    // ---------- World War ----------

    svjetovi: async () => ({ svjetovi: await sviSvjetovi() }),

    // Kao i kod država: karta s upozorenjima ostaje skica. Karta jednaka izvornoj ne treba svoju datoteku.
    async spremiSvijet({ svijet: d }) {
      const nova = provjeriSvijet(d);
      const { id } = nova;
      await kopiraj(id, join(kopijeSvijeta, id), [[datotekaSvijeta(id), 'igra'], [skicaSvijeta(id), 'skica']]);
      let vrsta = 'skica';
      if (svijet.upozorenja(nova).length) {
        await mkdir(skiceSvijeta, { recursive: true });
        await zapisi(skicaSvijeta(id), svijet.zapisSvijeta(nova));
      } else {
        vrsta = svijet.iste(nova, svijet.izIgre(IZVORNE_KARTE[id])) ? 'izvorna' : 'igra';
        if (vrsta === 'igra') {
          await mkdir(svjetovi, { recursive: true });
          await zapisi(datotekaSvijeta(id), svijet.zapisSvijeta(nova));
          await zapisiPopisSvjetova();
        } else if (existsSync(datotekaSvijeta(id))) {
          // Prvo popis, da ni na trenutak ne upućuje na datoteku koje nema. Stara verzija je u kopijama.
          await rename(datotekaSvijeta(id), datotekaSvijeta(id) + '.staro');
          await zapisiPopisSvjetova();
          await rm(datotekaSvijeta(id) + '.staro', { force: true });
        }
        await rm(skicaSvijeta(id), { force: true });
      }
      return { vrsta, svjetovi: await sviSvjetovi() };
    },

    async kopijeSvijeta({ id }) {
      if (!izvornaZa(id)) throw new Greska('Takva karta ne postoji.');
      return { kopije: await procitajKopije(join(kopijeSvijeta, id)) };
    },

    async isprobajSvijet({ svijet: d, broj, narod }) {
      const nova = provjeriSvijet(d);
      if (svijet.upozorenja(nova).length) throw new Greska('Prvo ispravi upozorenja.');
      const x = (await sviSvjetovi()).find((y) => y.id === nova.id);
      if (!Number.isInteger(broj) || broj < x.igraca[0] || broj > x.igraca[1]) throw new Greska(`Na ovoj karti igra od ${x.igraca[0]} do ${x.igraca[1]} igrača.`);
      if (!x.redoslijed.includes(narod)) throw new Greska('Odaberi narod s ove karte.');
      isprobavanja.set(++zadnjiBroj, { svjetovi: { [nova.id]: nova }, partija: svijet.partija(nova, IZVORNE_KARTE[nova.id], broj, narod) });
      isprobavanja.delete(zadnjiBroj - 20);
      return { adresa: `/isprobaj/${zadnjiBroj}/` };
    },
  };

  // ---------- isprobavanje ----------

  // Obična igra, samo s drugim podacima država i partijom koja odmah počinje.
  async function isprobavanje(zahtjev, odgovor, broj, ostatak) {
    const x = isprobavanja.get(Number(broj));
    const posalji = (vrsta, tekst) => odgovor.writeHead(200, { 'content-type': vrsta + '; charset=utf-8', 'cache-control': 'no-store' }).end(tekst);
    if (!x) return odgovor.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Ovo isprobavanje više ne postoji. Pokreni ga ponovno iz editora.');
    if (ostatak === '/') {
      const stranica = await readFile(join(PROJEKT, 'index.html'), 'utf8');
      const { IME_IGRE } = await import('../../igra/ime.js');
      return posalji('text/html', stranica.replaceAll('{{IME_IGRE}}', IME_IGRE).replace('src="izgled/igra.js"', 'src="pokreni.js"'));
    }
    if (x.svjetovi) {
      if (ostatak === '/igra/podaci/svjetovi.js') return posalji('text/javascript', `export const SVJETOVI = ${JSON.stringify(x.svjetovi)};\n`);
      if (ostatak === '/pokreni.js') return posalji('text/javascript', `// Nova partija se spremi kao započeta, pa je igra sama nastavi.
for (const x of ['sah-svijeta-nation', 'sah-svijeta-klasicni']) localStorage.removeItem(x);
if (!localStorage.getItem('sah-svijeta-jezik')) localStorage.setItem('sah-svijeta-jezik', 'hr');
localStorage.setItem('sah-svijeta', JSON.stringify(${JSON.stringify(x.partija)}));
await import('./izgled/igra.js');
`);
    }
    if (ostatak === '/igra/podaci/drzave.js' && x.podaci) return posalji('text/javascript', `export const SVE_DRZAVE = ${JSON.stringify(x.podaci)};\nexport const DRZAVE = SVE_DRZAVE;\n`);
    if (ostatak === '/pokreni.js') return posalji('text/javascript', `// Nova partija se spremi kao započeta, pa je igra sama nastavi.
import { novaNation } from './igra/nationwar.js';
for (const x of ['sah-svijeta', 'sah-svijeta-klasicni']) localStorage.removeItem(x);
if (!localStorage.getItem('sah-svijeta-jezik')) localStorage.setItem('sah-svijeta-jezik', 'hr');
localStorage.setItem('sah-svijeta-nation', JSON.stringify({ s: novaNation(${JSON.stringify(x.igraci)}, Math.random() < 0.5 ? 0 : 1), racunalo: true, zapis: [], vrijeme: null, ostalo: [0, 0] }));
await import('./izgled/igra.js');
`);
    zahtjev.url = ostatak;
    igra.emit('request', zahtjev, odgovor);
  }

  // ---------- server ----------

  let red = Promise.resolve(); // spremanja idu jedno po jedno
  const server = createServer(async (zahtjev, odgovor) => {
    const json = (status, x) => odgovor.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(x));
    try {
      // Druga stranica u pregledniku ne smije preko editora pisati po disku.
      const domacin = zahtjev.headers.host ?? '';
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(domacin)) return json(403, { greska: 'Editor radi samo na ovom računalu.' });
      const put = new URL(zahtjev.url, 'http://x').pathname;
      if (zahtjev.method === 'POST' && put.startsWith('/api/')) {
        if (zahtjev.headers.origin !== `http://${domacin}` || !zahtjev.headers['content-type']?.startsWith('application/json')) return json(403, { greska: 'Zahtjev nije iz editora.' });
        const radnja = put.slice(5);
        if (!Object.hasOwn(radnje, radnja)) return json(404, { greska: 'Nepoznata radnja.' });
        let tekst = '';
        for await (const dio of zahtjev.setEncoding('utf8')) {
          tekst += dio;
          if (tekst.length > NAJVECI_ZAHTJEV) return json(413, { greska: 'Zahtjev je prevelik.' });
        }
        let podaci;
        try { podaci = JSON.parse(tekst); } catch { throw new Greska('Neispravan zahtjev.'); }
        const rezultat = red.then(() => radnje[radnja](podaci ?? {}));
        red = rezultat.catch(() => {});
        return json(200, await rezultat);
      }
      if (zahtjev.method !== 'GET') return json(405, { greska: 'Nije dopušteno.' });
      if (Object.hasOwn(STRANICA, put)) {
        const [ime, vrsta] = STRANICA[put];
        return odgovor.writeHead(200, { 'content-type': vrsta + '; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'" }).end(await readFile(join(OVDJE, ime)));
      }
      const [, broj, ostatak] = put.match(/^\/isprobaj\/(\d+)(\/.*)$/) ?? [];
      if (broj) return await isprobavanje(zahtjev, odgovor, broj, ostatak);
      igra.emit('request', zahtjev, odgovor); // moduli igre koje koristi i editor
    } catch (e) {
      if (!(e instanceof Greska)) console.error(e);
      if (odgovor.headersSent) odgovor.end();
      else json(e instanceof Greska ? 400 : 500, { greska: e instanceof Greska ? e.message : `Greška: ${e.message}` });
    }
  });
  server.on('close', () => igra.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.RENDER) throw new Error('Editor radi samo na vlastitom računalu.');
  const adresa = `http://localhost:${PORT}`;
  const otvori = () => {
    if (process.argv.includes('--otvori') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', adresa], { stdio: 'ignore', windowsHide: true });
  };
  napraviEditor().on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.log(`Editor je već pokrenut: ${adresa}`);
    otvori();
    process.exitCode = 0;
    setTimeout(() => process.exit(), 500);
  }).listen(PORT, '127.0.0.1', () => {
    console.log(`Editor karata je na ${adresa}\nZa gašenje pritisni Ctrl + C ili zatvori ovaj prozor.`);
    otvori();
  });
}
