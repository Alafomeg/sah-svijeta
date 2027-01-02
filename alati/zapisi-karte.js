// Nakon promjene karata ili razmještaja: osvježi KARTE.md i popis vojski u PRAVILA.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { KARTE } from '../igra/podaci/karte.js';
import { DRZAVE } from '../igra/podaci/drzave.js';
import { FIGURE } from '../igra/podaci/figure.js';
import { nazivPolja } from '../igra/pravila.js';

const MALO = { D: 'dame', T: 'topa', O: 'kočije', L: 'lovca', S: 'skakača', N: 'slona', E: 'deve', G: 'stražara', B: 'broda', P: 'pješaka' };
const RED = [...'KDTOLSNEGBP'];
const raspon = ([a, b]) => (a === b ? `${a}` : `${a}-${b}`);
const mnozina = (t, n) => (n === 1 ? FIGURE[t].ime : `${n} ${n < 5 ? MALO[t] : { B: 'brodova' }[t] ?? MALO[t]}`);
const url = (ime) => new URL('../' + ime, import.meta.url);
const vojske = [], polozaji = [], velicine = [];

for (const o of Object.values(KARTE)) {
  const { karta } = o;
  velicine.push(`| ${raspon(o.igraca)} | ${o.naziv} | ${karta.sirina} × ${karta.visina} | ${o.narodi.length} |`);
  const redovi = o.narodi.map((n, i) => {
    const m = {};
    for (const f of o.razmjestaj) if (f.igrac === i) (m[f.tip] ??= []).push(nazivPolja(karta, f));
    const tipovi = RED.filter((t) => m[t]);
    return {
      vojska: `| ${n.ime} | ${n.bodovi} | ${tipovi.reduce((z, t) => z + m[t].length, 0)} | ${tipovi.filter((t) => t !== 'K').map((t) => mnozina(t, m[t].length)).join(', ')} |`,
      polozaj: `| ${n.ime} | ${tipovi.map((t) => `${FIGURE[t].ime} ${m[t].join(' ')}`).join('; ')} |`,
    };
  });
  vojske.push(`${o.naziv}:\n\n| Narod | Bodovi | Figura | Uz kralja ima |\n|---|---|---|---|\n${redovi.map((x) => x.vojska).join('\n')}\n\n`);
  const slika = karta.teren.map((x, r) => (r === (karta.visina - 1) / 2 ? '> ' : '  ') + x).join('\n');
  polozaji.push(`## ${o.naziv}, ${karta.sirina} × ${karta.visina} (igrača: ${raspon(o.igraca)})\n\n\`\`\`\n${slika}\n\`\`\`\n\n| Narod | Figure i polja |\n|---|---|\n${redovi.map((x) => x.polozaj).join('\n')}\n\n`);
}

writeFileSync(url('KARTE.md'), `# Karte\n\n\`#\` je kopno, \`~\` je more. Sjever je gore, zapad lijevo. Strelica \`>\` označava paralelu po kojoj ide sunce.\nStupci su a-z pa aa-ad od zapada prema istoku, a redovi se broje od juga prema sjeveru.\n\n${polozaji.join('')}Slika velike karte: karta-svijeta.png\n`);

function zamijeni(tekst, od, do_, novo) {
  const a = tekst.indexOf(od), b = tekst.indexOf(do_, a);
  if (a < 0 || b < 0) throw new Error('U PRAVILA.md nema: ' + (a < 0 ? od : do_));
  return tekst.slice(0, a) + novo + tekst.slice(b);
}
let p = readFileSync(url('PRAVILA.md'), 'utf8');
p = zamijeni(p, '| Igrača | Karta |', '\n\n', `| Igrača | Karta | Širina × visina | Naroda na izbor |\n|---|---|---|---|\n${velicine.join('\n')}`);
p = zamijeni(p, 'Broj figura uključuje kralja.\n\n', 'Sijuksi, Maje i Inke nemaju', 'Broj figura uključuje kralja.\n\n' + vojske.join(''));
p = zamijeni(p, '| Država | Vojska |', '\n\n', `| Država | Vojska |\n|---|---|\n${Object.values(DRZAVE).map((d) => `| ${d.ime} | ${RED.filter((t) => d.vojska[t]).map((t) => `${d.vojska[t]} × ${FIGURE[t].ime}`).join(', ')} |`).join('\n')}`);
writeFileSync(url('PRAVILA.md'), p);
console.log('Osvježeno: KARTE.md i PRAVILA.md');
