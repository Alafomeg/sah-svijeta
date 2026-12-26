// Sprema početni položaj velike karte kao sliku karta-svijeta.svg.
// Druga karta: node alati/nacrtaj-kartu.js svijet5 slika.svg
import { writeFileSync } from 'node:fs';
import { novaIgra } from '../igra/pravila.js';
import { KARTE } from '../igra/podaci/karte.js';
import { nacrtajPlocu } from '../izgled/ploca.js';

const [id = 'svijet12', ime = 'karta-svijeta.svg'] = process.argv.slice(2);
const opis = KARTE[id];
const s = novaIgra({ karta: opis.karta, igraci: opis.narodi, figure: opis.razmjestaj });
writeFileSync(process.argv[3] ?? new URL('../karta-svijeta.svg', import.meta.url), nacrtajPlocu(s, opis));
console.log('Spremljeno: ' + ime);
