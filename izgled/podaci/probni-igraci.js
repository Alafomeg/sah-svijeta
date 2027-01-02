// PROBNI podaci za ljestvice na početnom zaslonu. Kasnije ih zamjenjuje baza s računima.
//   id         stalna oznaka igrača, za budući profil
//   nationWar  ukupno: rejting u svim Nation War partijama; nacije: rejting sa svakom nacijom kojom je igrao
//   classic    rejting u običnom šahu, null ako ga nije igrao
//   worldWar   ukupno: rejting u svim World War partijama;
//              rezultati: [nacija, veličina karte, rejting] za ono što je igrao
// U nationWar su države (igra/podaci/drzave.js), a u worldWar narodi (igra/podaci/karte.js). Pišu se kao u igri,
// a veličine su mala, srednja i velika.
export const PROBNI_IGRACI = [
  { id: 'p1', ime: 'Player 1', nationWar: { ukupno: 1640, nacije: { Hrvatska: 1655, Italija: 1580, Kina: 1490 } }, classic: 1510, worldWar: { ukupno: 1665, rezultati: [['Vikinzi', 'srednja', 1680], ['Rim', 'mala', 1550], ['Rim', 'velika', 1605]] } },
  { id: 'p2', ime: 'Player 2', nationWar: { ukupno: 1595, nacije: { Italija: 1610, Egipat: 1560 } }, classic: 1720, worldWar: { ukupno: 1555, rezultati: [['Rim', 'srednja', 1570], ['Egipat', 'mala', 1530]] } },
  { id: 'p3', ime: 'Player 3', nationWar: { ukupno: 1570, nacije: { Rusija: 1590, 'Velika Britanija': 1515, Hrvatska: 1470 } }, classic: 1455, worldWar: { ukupno: 1505, rezultati: [['Perzija', 'srednja', 1520], ['Mongoli', 'mala', 1480]] } },
  { id: 'p4', ime: 'Player 4', nationWar: { ukupno: 1540, nacije: { Kina: 1550, Rusija: 1535 } }, classic: null, worldWar: { ukupno: 1710, rezultati: [['Mongoli', 'velika', 1725], ['Kina', 'srednja', 1640], ['Mongoli', 'mala', 1600]] } },
  { id: 'p5', ime: 'Player 5', nationWar: { ukupno: 1525, nacije: { Hrvatska: 1540, Egipat: 1500 } }, classic: 1580, worldWar: { ukupno: 1530, rezultati: [['Mongoli', 'mala', 1545], ['Mali', 'velika', 1510]] } },
  { id: 'p6', ime: 'Player 6', nationWar: { ukupno: 1510, nacije: { Rusija: 1520, SAD: 1505 } }, classic: 1630, worldWar: { ukupno: 1440, rezultati: [['Inke', 'mala', 1450], ['Sijuksi', 'srednja', 1435]] } },
  { id: 'p7', ime: 'Player 7', nationWar: { ukupno: 1490, nacije: { 'Bosna i Hercegovina': 1500, Hrvatska: 1485 } }, classic: 1390, worldWar: { ukupno: 1630, rezultati: [['Polinežani', 'velika', 1650], ['Vikinzi', 'srednja', 1590]] } },
  { id: 'p8', ime: 'Player 8', nationWar: { ukupno: 1475, nacije: { 'Velika Britanija': 1495, Italija: 1460 } }, classic: 1540, worldWar: { ukupno: 1480, rezultati: [['Vikinzi', 'velika', 1490], ['Indija', 'mala', 1465]] } },
  { id: 'p9', ime: 'Player 9', nationWar: { ukupno: 1460, nacije: { SAD: 1470, Kina: 1440 } }, classic: null, worldWar: { ukupno: 1580, rezultati: [['Maje', 'mala', 1600], ['Kina', 'velika', 1540]] } },
  { id: 'p10', ime: 'Player 10', nationWar: { ukupno: 1445, nacije: { Rusija: 1465, Egipat: 1430 } }, classic: 1475, worldWar: { ukupno: 1465, rezultati: [['Egipat', 'velika', 1475], ['Sijuksi', 'srednja', 1460]] } },
  { id: 'p11', ime: 'Player 11', nationWar: { ukupno: 1420, nacije: { 'Velika Britanija': 1435 } }, classic: 1610, worldWar: { ukupno: 1425, rezultati: [['Perzija', 'velika', 1430]] } },
  { id: 'p12', ime: 'Player 12', nationWar: { ukupno: 1405, nacije: { SAD: 1415, SAD: 1395 } }, classic: 1350, worldWar: { ukupno: 1410, rezultati: [['Inke', 'velika', 1420], ['Maje', 'mala', 1400]] } },
];
