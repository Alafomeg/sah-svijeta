import { terenSOkvirom } from './pomocno.js';

// Srednja karta svijeta za 3 do 7 igrača, s okvirom mora kao i mala karta.
const KOPNO = [
  '2-4,6-7,13-18',
  '0-3,5,9-18',
  '2-5,9-16',
  '2-4,9,11-15,17',
  '3-4,9-10,12-15',
  '4,8-11,13,15,17',
  '5-6,10-11,13,16',
  '5-7,10-11,17',
  '5-6,10,16-18',
  '5,16-18',
  '5,19',
];

export const NARODI7 = [
  { ime: 'Sijuksi', boja: '#9c3d1e', bodovi: 40, vojska: 'KDDSSSSLLG', brodova: 1, kopno: '0:2-4 1:1-3 2:2-5', more: '3:1' },
  { ime: 'Inke', boja: '#642d96', bodovi: 40, vojska: 'KDDLLEEG', brodova: 4, kopno: '6:5-6 7:5-7 8:5-6 9:5', more: '7:4 8:4,7 9:6' },
  { ime: 'Rim', boja: '#b01a2e', bodovi: 40, vojska: 'KDDTT', brodova: 6, kopno: '2:9-11 3:9,11', more: '2:7-8 3:7-8,10 4:7' },
  { ime: 'Egipat', boja: '#7d5c00', bodovi: 40, vojska: 'KDTOOOLS', brodova: 4, kopno: '5:8-11 6:10-11 7:10-11', more: '6:8-9 7:9 8:11' },
  { ime: 'Indija', boja: '#bd4b0c', bodovi: 40, vojska: 'KDDNN', brodova: 8, kopno: '2:13 3:13 4:13 5:13 6:13', more: '6:14 7:12-14 8:12-14 6:15' },
  { ime: 'Kina', boja: '#98205f', bodovi: 40, vojska: 'KDTTTOGG', brodova: 4, kopno: '1:15-17 2:15-16 3:15 4:15 5:15', more: '2:17-18 3:16 4:16' },
  { ime: 'Polinežani', boja: '#3a3aa6', bodovi: 40, vojska: 'KDDLLLP', brodova: 6, kopno: '7:17 8:16-18 9:16-18', more: '7:16,18 8:15,19 9:15,19' },
];

export const SVIJET7 = {
  id: 'svijet7',
  sirina: 22,
  visina: 13,
  okvir: 1,
  teren: terenSOkvirom(KOPNO, 20),
  kontinent(red, stupac) {
    const r = red - 1, c = stupac - 1;
    if (r === 0 && (c === 6 || c === 7)) return 'led';
    if (c <= 5 && r <= 5) return 'sjAmerika';
    if (c <= 7) return 'juAmerika';
    if (r >= 7 && c >= 16) return 'oceanija';
    if (c <= 11 && r >= 4) return 'afrika';
    if (c <= 11 && !(r === 3 && c === 11)) return 'europa';
    return 'azija';
  },
};
