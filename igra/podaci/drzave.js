// Države za Nation War. Odvojene su od naroda iz World Wara.
// Popis dopunjava editor karata (npm run editor). Ručno: dodaj datoteku u mapu drzave i ovdje je uvezi i upiši.
import hrvatska from './drzave/hrvatska.js';
import bih from './drzave/bih.js';
import britanija from './drzave/britanija.js';
import italija from './drzave/italija.js';
import egipat from './drzave/egipat.js';
import kina from './drzave/kina.js';
import sad from './drzave/sad.js';
import rusija from './drzave/rusija.js';

export const SVE_DRZAVE = Object.fromEntries([hrvatska, bih, britanija, italija, egipat, kina, sad, rusija].map((d) => [d.id, d]));
// Ono što se nudi u igri: bez država koje su u editoru sakrivene.
export const DRZAVE = Object.fromEntries(Object.entries(SVE_DRZAVE).filter(([, d]) => !d.skrivena));
