// Čitanje kratkih zapisa: "1-3,7" su stupci 1, 2, 3 i 7, a "4:1-3" su ti stupci u retku 4.
function raspon(tekst) {
  return tekst.split(',').flatMap((dio) => {
    const [a, b = a] = dio.split('-').map(Number);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

// "pomak" je širina morskog okvira karte.
export function polja(tekst, pomak = 0) {
  if (!tekst) return [];
  return tekst.split(' ').flatMap((dio) => {
    const [r, s] = dio.split(':');
    return raspon(s).map((c) => ({ r: Number(r) + pomak, c: c + pomak }));
  });
}

export function teren(redovi, sirina) {
  return redovi.map((redak) => {
    const kopno = new Set(raspon(redak));
    return Array.from({ length: sirina }, (_, c) => (kopno.has(c) ? '#' : '~')).join('');
  });
}

// Kao teren, ali s jednim redom i stupcem mora sa svake strane.
export function terenSOkvirom(redovi, sirina) {
  const more = '~'.repeat(sirina + 2);
  return [more, ...teren(redovi, sirina).map((r) => `~${r}~`), more];
}

// Karta nacrtana slovima kontinenata; točka je more.
export const KONTINENTI = { L: 'led', S: 'sjAmerika', J: 'juAmerika', E: 'europa', F: 'afrika', A: 'azija', O: 'oceanija' };
export function nacrtana(id, redovi) {
  const sirina = redovi[0].length;
  redovi.forEach((x, r) => {
    if (x.length !== sirina || /[^.LSJEFAO]/.test(x)) throw new Error(`${id}: neispravan redak ${r}`);
  });
  return { id, sirina, visina: redovi.length, teren: redovi.map((x) => x.replace(/[^.]/g, '#').replaceAll('.', '~')), kontinent: (r, c) => KONTINENTI[redovi[r][c]] };
}

// Izvorna karta (k) s izmjenama iz editora (d): novi teren, vojske i početni položaji. Narodi ostaju isti.
export function uredi(k, d) {
  return {
    ...k,
    karta: nacrtana(d.id, d.karta),
    narodi: k.narodi.map(({ kopno, more, ...n }, i) => {
      const tipovi = d.narodi[i].figure.map(([tip]) => tip);
      return { ...n, bodovi: d.narodi[i].bodovi, vojska: tipovi.filter((x) => x !== 'B').sort((a, b) => (b === 'K') - (a === 'K')).join(''), brodova: tipovi.filter((x) => x === 'B').length };
    }),
    razmjestaj: d.narodi.flatMap((n, igrac) => n.figure.map(([tip, r, c]) => ({ tip, igrac, r: r - 1, c: c - 1 }))),
  };
}
