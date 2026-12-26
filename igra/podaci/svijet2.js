import { terenSOkvirom } from './pomocno.js';

// Mala karta svijeta za 2 igrača: Amerike protiv Azije.
// Oko kopna je okvir mora, da brodovi mogu oploviti cijelu kartu.
// Brojevi su bez okvira; terenSOkvirom i polja(…, 1) pomiču sve za jedno polje.
const KOPNO = [
  '1-3,5,8-12',
  '0-3,6-13',
  '1-3,8-10,12',
  '2,6-11',
  '3,6-7,9,11',
  '3-4,7,11',
  '3-4,7-8,11-12',
  '3,7,11-12',
  '3,13',
];

export const NARODI2 = [
  { ime: 'Maje', boja: '#1c7048', bodovi: 40, vojska: 'KDDLLLLPP', brodova: 4, kopno: '1:0-3 2:1-3 3:2 4:3', more: '3:3 4:2,4 2:4' },
  { ime: 'Kina', boja: '#98205f', bodovi: 40, vojska: 'KDTTTGGPP', brodova: 5, kopno: '1:10-12 2:8-10 3:9-11', more: '2:11 3:12 4:8,10,12' },
];

export const SVIJET2 = {
  id: 'svijet2',
  sirina: 16,
  visina: 11,
  okvir: 1,
  teren: terenSOkvirom(KOPNO, 14),
  kontinent(red, stupac) {
    const r = red - 1, c = stupac - 1;
    if (r === 0 && c === 5) return 'led';
    if (c <= 4) return r <= 3 ? 'sjAmerika' : 'juAmerika';
    if (c >= 11 && r >= 5) return 'oceanija';
    if (r >= 3 && c <= 8 && !(r === 3 && c === 8)) return 'afrika';
    if (c <= 7) return 'europa';
    return 'azija';
  },
};
