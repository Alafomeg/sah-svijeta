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
