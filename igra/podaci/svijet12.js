import { teren } from './pomocno.js';

// Velika karta svijeta za 12 igrača.
// Svaki redak popisuje stupce u kojima je KOPNO (0 = krajnji zapad). Sve ostalo je more.
// Prvi redak je krajnji sjever.
const KOPNO = [
  '7,9-11,22',
  '0-6,8,10-11,15-16,19-27',
  '0-6,8,10,12,14-28',
  '3-9,13,15-25,27',
  '4-8,14-17,19-24,26',
  '4-7,13,15-24,26',
  '5-7,13,17-24',
  '5-6,8,13-16,18,20-23',
  '6,12-17,20-21,23-24,26',
  '7-9,13-18,20-21,23-24',
  '7-10,15-17,21,25,27',
  '7-11,15-17,27',
  '8-10,15-16,18,24-26',
  '8-10,15-16,23-27',
  '8-9,15,23,25-26,29',
  '8,26,28',
  '8',
];

// kopno / more: polja na kojima vojska počinje, zapisana kao "redak:stupci"
// vojska: slova figura iz figure.js (brodovi se pišu odvojeno, kao broj)
export const NARODI12 = [
  { ime: 'Sijuksi', boja: '#9c3d1e', bodovi: 33, vojska: 'KDLSSSSGGPPPPP', brodova: 0, kopno: '1:1-5 2:2-6 3:3-6', more: '' },
  { ime: 'Maje', boja: '#1c7048', bodovi: 40, vojska: 'KDDLLLLGPP', brodova: 3, kopno: '5:4-7 6:5-7 7:5-6 8:6', more: '7:7 8:5,7' },
  { ime: 'Inke', boja: '#642d96', bodovi: 33, vojska: 'KDLLLEEGGPPPPP', brodova: 0, kopno: '10:7-9 11:7-10 12:8-10 13:8-10 14:8', more: '' },
  { ime: 'Vikinzi', boja: '#1d3f86', bodovi: 40, vojska: 'KDTTSSLPP', brodova: 5, kopno: '1:10-11,15-16 2:10,12,14-16', more: '0:14 1:13-14 2:11,13' },
  { ime: 'Rim', boja: '#b01a2e', bodovi: 49, vojska: 'KDDTTTOO', brodova: 4, kopno: '4:14-17 5:13,15-17', more: '4:12-13 5:12,14' },
  { ime: 'Mali', boja: '#2d2d2d', bodovi: 40, vojska: 'KDTTLLS', brodova: 6, kopno: '7:13-14 8:12-14 9:13-14', more: '7:12 8:11 9:11-12 10:13-14' },
  { ime: 'Egipat', boja: '#7d5c00', bodovi: 40, vojska: 'KDTOOOLS', brodova: 4, kopno: '7:16 8:16-17 9:16-18 10:16-17', more: '7:17 8:18 10:18 11:18' },
  { ime: 'Perzija', boja: '#0a6d78', bodovi: 49, vojska: 'KDDTOOSNNEEE', brodova: 0, kopno: '2:19-21 3:19-21 4:19-21 5:19-21', more: '' },
  { ime: 'Indija', boja: '#bd4b0c', bodovi: 40, vojska: 'KDDTNNN', brodova: 4, kopno: '7:20-21 8:20-21 9:20-21 10:21', more: '8:22 9:22 10:20,22' },
  { ime: 'Mongoli', boja: '#4a5a1c', bodovi: 39, kraljSkace: true, vojska: 'KSSSSSSSSSSSSS', brodova: 0, kopno: '1:22-27 2:23-28 3:24-25', more: '' },
  { ime: 'Kina', boja: '#98205f', bodovi: 33, vojska: 'KTTTOGG', brodova: 5, kopno: '4:23-24 5:23-24 6:23-24 7:23', more: '4:25 5:25 6:25 7:24-25' },
  { ime: 'Polinežani', boja: '#3a3aa6', bodovi: 33, vojska: 'KDLLLGPPPPP', brodova: 4, kopno: '12:24-26 13:23-27 14:23,25-26', more: '12:27 13:28 14:24,27' },
];

export const SVIJET12 = {
  id: 'svijet12',
  sirina: 30,
  visina: 17,
  // '#' je kopno, '~' je more
  teren: teren(KOPNO, 30),
  // samo za boje na slici
  kontinent(r, c) {
    if ((r <= 2 && c >= 9 && c <= 11) || r === 0) return 'led';
    if (c <= 9 && r <= 8) return 'sjAmerika';
    if (c <= 11) return 'juAmerika';
    if ((r >= 11 && c >= 23) || (r === 10 && c === 27)) return 'oceanija';
    if (c <= 18 && (r >= 8 || (r === 7 && c <= 16) || (r === 6 && c === 13))) return 'afrika';
    if (c <= 18 && r <= 5 && !(r === 5 && c === 17)) return 'europa';
    return 'azija';
  },
};
