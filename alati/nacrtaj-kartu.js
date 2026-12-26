// Sprema početni položaj velike karte kao sliku karta-svijeta.svg.
import { writeFileSync } from 'node:fs';
import { novaIgra } from '../igra/pravila.js';
import { KARTE } from '../igra/podaci/karte.js';
import { nacrtajPlocu } from '../izgled/ploca.js';

const opis = KARTE.svijet12;
const s = novaIgra({ karta: opis.karta, igraci: opis.narodi, figure: opis.razmjestaj });
writeFileSync(new URL('../karta-svijeta.svg', import.meta.url), nacrtajPlocu(s, opis));
console.log('Spremljeno: karta-svijeta.svg');
