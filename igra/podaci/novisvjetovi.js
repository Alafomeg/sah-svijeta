// Karte između malog i srednjeg te između srednjeg i velikog svijeta.
// Karta je nacrtana slovima, s okvirom mora: točka je more, a slova su kopno:
//   L led, S Sjeverna Amerika, J Južna Amerika, E Europa, F Afrika, A Azija, O Oceanija
// kopno: polja na kojima vojska počinje, "redak:stupci", brojeno od 0 zajedno s okvirom.
// Mjesta brodova sam bira alati/razmjestaj.js.
import { nacrtana } from './pomocno.js';

const BOJA = { Sijuksi: '#9c3d1e', Maje: '#1c7048', Inke: '#642d96', Vikinzi: '#1d3f86', Rim: '#b01a2e', Egipat: '#7d5c00', Perzija: '#0a6d78', Indija: '#bd4b0c', Mongoli: '#4a5a1c', Kina: '#98205f', Polinežani: '#3a3aa6' };
const narod = (ime, vojska, brodova, kopno, ostalo) => ({ ime, boja: BOJA[ime], bodovi: 40, vojska, brodova, kopno, ...ostalo });

// Cijela vojska su konji, a kralj se kreće kao skakač. 13 konja vrijedi 39 bodova.
const mongoli = (kopno) => narod('Mongoli', 'K' + 'S'.repeat(13), 0, kopno, { bodovi: 39, kraljSkace: true });

export const SVIJET3 = nacrtana('svijet3', [
  '..................',
  '..SSS.LL..AAAAA...',
  '.SSSS...EEAAAAAA..',
  '..SSS...EEAAAAAA..',
  '...S....E.AAAAA...',
  '....J..FFF.A.A....',
  '....JJ.FFFF.A.....',
  '....JJJ.FFF....OO.',
  '....JJ..FF....OOO.',
  '....J...F......O..',
  '..................',
]);
export const NARODI3 = [
  narod('Maje', 'KDDLLLLPP', 4, '1:2-4 2:2-4 3:2-4'),
  narod('Inke', 'KDDLLEEG', 4, '5:4 6:4-5 7:4-6 8:4-5'),
  narod('Egipat', 'KDTOOOLS', 4, '5:7-9 6:7-10 7:8'),
  narod('Kina', 'KDTTTGGPP', 5, '1:12-14 2:12-15 3:13-14'),
];

export const SVIJET4 = nacrtana('svijet4', [
  '....................',
  '..SSSS.LL..AAAAAAA..',
  '.SSSSS...EEAAAAAA...',
  '..SSSS..EEEAAAAAA...',
  '...SS...E.E.AAAAA...',
  '....S..FFFF.AA.A....',
  '.....JJ.FFFF.A..A...',
  '.....JJJ.FFF.A...OO.',
  '.....JJJ.FF.....OOO.',
  '.....J...F.......O..',
  '....................',
]);
export const NARODI4 = [
  narod('Maje', 'KDDLLLLPP', 4, '1:3-5 2:3-5 3:3-5'),
  narod('Inke', 'KDDLLEEG', 4, '6:5-6 7:5-7 8:5-7'),
  narod('Rim', 'KDDTTLL', 3, '2:9-10 3:8-10 4:8,10'),
  narod('Indija', 'KDDNN', 8, '4:12-13 5:12-13 6:13'),
  narod('Kina', 'KDTTTGGPP', 5, '1:14-17 2:14-16 3:15-16'),
];

export const SVIJET5 = nacrtana('svijet5', [
  '....................',
  '...SSS.LL..AAAAAAA..',
  '.SSSSSS...EAAAAAAA..',
  '..SSSS..EEEAAAAAAA..',
  '..SSS...EEE.AAAAA...',
  '...SS......AAA.A....',
  '....S..FFFF.A..A....',
  '.....J.FFFFF..A.....',
  '.....JJJ.FFF....OO..',
  '.....JJJ.FFF...OOO..',
  '.....JJ..FF....OOO..',
  '.....J...F..........',
  '....................',
]);
export const NARODI5 = [
  narod('Sijuksi', 'KDDSSSSLLG', 1, '1:3-5 2:2-5 3:3-5'),
  narod('Inke', 'KDDLLEEG', 4, '8:5-7 9:5-7 10:5-6'),
  narod('Rim', 'KDDTTLL', 3, '2:10 3:8-10 4:8-10'),
  narod('Egipat', 'KDTOOOLS', 4, '7:8-11 8:9-11 9:10'),
  mongoli('1:12-17 2:13-17 3:14-16'),
  narod('Polinežani', 'KDDLLLP', 6, '8:16-17 9:15-17 10:15-16'),
];

export const SVIJET9 = nacrtana('svijet9', [
  '..........................',
  '...SSSS.LLL....AAAAAAAAA..',
  '.SSSSSS.LL.EE.AAAAAAAAAA..',
  '..SSSSSS..EEEEAAAAAAAAA...',
  '..SSSSS...EEEEAAAAAAAAA...',
  '...SSS...EEEE.AAAAAAAA....',
  '....SS...E.EE.AAAAAAA.A...',
  '.....S..FFFFFF.AA.AAA.....',
  '......J.FFFFFF.AA..A......',
  '......JJJ.FFFFF.A...A.....',
  '......JJJJ.FFFF.....A.OO..',
  '......JJJ..FFF......OOOO..',
  '......JJ....FF.F....OOOO..',
  '......J.....F........O..O.',
  '..........................',
]);
export const NARODI9 = [
  narod('Sijuksi', 'KDDSSSSLLG', 1, '1:3-5 2:3-5 3:3-6'),
  narod('Inke', 'KDDLLEEG', 4, '9:6-8 10:6-8 11:6-7'),
  narod('Vikinzi', 'KDTTSSLPP', 5, '1:8-10 2:9,11-12 3:10-12'),
  narod('Rim', 'KDDTTLL', 3, '5:9-12 6:9,11-12'),
  narod('Egipat', 'KDTOOOLS', 4, '8:9-12 9:10-13'),
  narod('Perzija', 'KDDTOOSNE', 0, '3:14-16 4:14-16 5:14-16'),
  narod('Indija', 'KDDNN', 8, '7:15-16 8:15-16 9:16'),
  mongoli('1:17-22 2:18-23 3:19-20'),
  narod('Kina', 'KDTTTOGG', 4, '5:19-21 6:18-20 7:19-20'),
  narod('Polinežani', 'KDDLLLP', 6, '11:21-23 12:20-23'),
];

// ---------- karte bez Amerika ----------

export const STARO3 = nacrtana('staro3', [
  '................',
  '.EEE.AAAAAAAAA..',
  '.EEEEAAAAAAAAAA.',
  '..EEEAAAAAAAAA..',
  '..E.E.AAAAAAA.A.',
  '.FFFF..AAAAA....',
  '.FFFFFF.AA.A....',
  '.FFFFFF.AA...OO.',
  '...FFF..A..OOOO.',
  '...FF......OOO..',
  '................',
]);
export const NARODI_STARO3 = [
  narod('Rim', 'KDDTTLL', 3, '1:1-3 2:1-4'),
  narod('Egipat', 'KDTOOOLS', 4, '6:2-5 7:2-5'),
  narod('Indija', 'KDDNN', 8, '6:8-9 7:8-9 8:8'),
  narod('Kina', 'KDTTTGGPP', 5, '1:11-13 2:11-14 3:12-13'),
  narod('Polinežani', 'KDDLLLP', 6, '7:13-14 8:12-14 9:12-13'),
];

export const STARO5 = nacrtana('staro5', [
  '....................',
  '.L.EEE.AAAAAAAAAAA..',
  '..EEEEEAAAAAAAAAAAA.',
  '..EEEEEAAAAAAAAAAA..',
  '.E.EE.EAAAAAAAAAA.A.',
  '...E..E.AAAAAAAAA...',
  '..FFFFF..AAAA.AAA...',
  '.FFFFFFF..AAA.AA.A..',
  '.FFFFFFFF..AA..A....',
  '...FFFFF...A....OO..',
  '....FFF........OOOO.',
  '....FF.F.......OOO..',
  '....................',
]);
export const NARODI_STARO5 = [
  narod('Rim', 'KDDTTLL', 3, '2:2-5 3:3-5'),
  narod('Egipat', 'KDTOOOLS', 4, '7:3-6 8:3-6'),
  narod('Perzija', 'KDDTOOSNE', 0, '3:8-10 4:8-10 5:8-10'),
  narod('Indija', 'KDDNN', 8, '7:11-12 8:11-12 9:11'),
  mongoli('1:11-17 2:12-17 3:14'),
  narod('Kina', 'KDTTTOGG', 4, '5:14-16 6:14-16 7:14-15'),
  narod('Polinežani', 'KDDLLLP', 6, '9:16-17 10:15-18 11:15'),
];

export const STARO7 = nacrtana('staro7', [
  '........................',
  '.LL..EEE.AAAAAAAAAAAA...',
  '.L..EEEEE.AAAAAAAAAAAA..',
  '....EEEEEAAAAAAAAAAAA...',
  '.E...EE.EAAAAAAAAAAA.A..',
  '.EE.EEEEEAAAAAAAAAAA.A..',
  '...EEE.EE.AAAAAAAAAA....',
  '...E..E....AAAA.AAA.....',
  '..FFFFFFF.A.AAA.AA.A....',
  '..FFFFFFFF...AA..A......',
  '...FFFFFFF...A....A.OO..',
  '.....FFFF..........OOOO.',
  '.....FFF..F......OOOOO..',
  '......F...........OO..O.',
  '........................',
]);
export const NARODI_STARO7 = [
  narod('Vikinzi', 'KDTTSSLPP', 5, '1:5-7 2:4-8 3:6'),
  narod('Rim', 'KDDTTLL', 3, '5:4-7 6:3-5'),
  { ...narod('Mali', 'KDTTLLS', 6, '8:2-4 9:2-4 10:3'), boja: '#2d2d2d' },
  narod('Egipat', 'KDTOOOLS', 4, '8:7-8 9:6-9 10:8-9'),
  narod('Perzija', 'KDDTOOSNE', 0, '4:10-12 5:10-12 6:10-12'),
  narod('Indija', 'KDDNN', 8, '8:12-14 9:13-14'),
  mongoli('1:12-17 2:13-18 3:15-16'),
  narod('Kina', 'KDTTTOGG', 4, '5:17-19 6:17-19 7:17-18'),
  narod('Polinežani', 'KDDLLLP', 6, '11:19-22 12:19-21'),
];
