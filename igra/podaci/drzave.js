// Države za Nation War. Odvojene su od naroda iz World Wara.
// Nova država: dodaj datoteku u mapu drzave i upiši je ovdje, pa pokreni "npm test".
import hrvatska from './drzave/hrvatska.js';
import bih from './drzave/bih.js';
import britanija from './drzave/britanija.js';
import italija from './drzave/italija.js';
import egipat from './drzave/egipat.js';
import kina from './drzave/kina.js';
import sad from './drzave/sad.js';
import rusija from './drzave/rusija.js';

export const DRZAVE = Object.fromEntries([hrvatska, bih, britanija, italija, egipat, kina, sad, rusija].map((d) => [d.id, d]));
