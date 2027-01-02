// Jednokratno: iz stvarnih granica radi karte država svijeta kao skice bez figura.
//   node alati/editor/iz-granica.js put/do/ne_10m_admin_0_countries.geojson
// Zapisuje i igra/podaci/polozaji.js: gdje je koja država na karti svijeta.
// Podaci: Natural Earth (naturalearthdata.com), javno vlasništvo. Postojeće države i skice se ne diraju.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { noviId, obrezi, zapisDrzave, zaIgru, greskaOblika } from './drzava.js';

// 193 članice UN-a, a zatim Vatikan, Palestina, Kosovo i Tajvan.
const SVE = ('AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW VA PS XK TW').split(' ');
const IMAM = ['HR', 'BA', 'GB', 'IT', 'EG', 'CN', 'US', 'RU'];
const IMENA = { MM: ['Mjanmar', 'Myanmar'], CD: ['DR Kongo', 'DR Congo'], CG: ['Republika Kongo', 'Republic of the Congo'], PS: ['Palestina', 'Palestine'], AE: ['Ujedinjeni Arapski Emirati', 'United Arab Emirates'], CI: ['Obala Bjelokosti', 'Ivory Coast'], VA: ['Vatikan', 'Vatican City'], TR: ['Turska', 'Turkey'], HK: null };
const SPOJI = { SOL: 'SO', CYN: 'CY', CNM: 'CY', ESB: 'CY', WSB: 'CY' };
// Dijelovi koji su predaleko da bi stali na istu kartu, kao [od duljine, do duljine, od širine, do širine] onoga što ostaje.
const OSTAJE = {
  FR: [-6, 10, 41, 52], ES: [-10, 5, 35.9, 44], PT: [-10, -6, 36, 43], NL: [3, 8, 50, 54], NO: [4, 32, 57, 71.5], DK: [7, 16, 54, 58], EC: [-82, -75, -6, 2],
  CL: [-76, -66, -57, -17], CR: [-86, -82, 8, 12], CO: [-80, -66, -5, 13], VE: [-74, -59, 0, 13], AU: [112, 154, -44, -10], NZ: [166, 179, -48, -34], ZA: [16, 33, -35, -22],
  JP: [128.5, 146, 30, 46], IN: [68, 98, 6.5, 36], BR: [-75, -34, -34, 6], YE: [42, 54.6, 12, 19.5], GQ: [8, 12, 0.8, 4], MU: [57, 58, -21, -19], SC: [55, 56.2, -5, -4],
  AO: [11.5, 25, -19, -5.5], AZ: [46.2, 51, 38, 42], MY: [99, 120, 0, 8], KI: [172, 177.5, -3, 4], TL: [124.8, 128, -10, -8],
};

const RAD = Math.PI / 180;
const geo = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const poligoni = []; // { kod, prstenovi: [[[duljina, širina]]] }
for (const f of geo.features) {
  const { ADM0_A3, ISO_A2_EH, TYPE } = f.properties;
  const kod = SPOJI[ADM0_A3] ?? (ADM0_A3 === 'BRI' || TYPE === 'Dependency' && ISO_A2_EH === 'BR' ? '-' : ISO_A2_EH);
  for (const p of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) poligoni.push({ kod, prstenovi: p });
}
const unutar = (x, y, prstenovi) => {
  let da = false;
  for (const p of prstenovi) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) da = !da;
  }
  return da;
};
// Krim je po UN-u dio Ukrajine, a u ovim podacima je uz Rusiju.
for (const p of poligoni) if (p.kod === 'RU' && unutar(34.3, 45.2, p.prstenovi)) p.kod = 'UA';

const vektor = ([l, f]) => [Math.cos(f * RAD) * Math.cos(l * RAD), Math.cos(f * RAD) * Math.sin(l * RAD), Math.sin(f * RAD)];
const sredina = (tocke) => {
  const z = [0, 0, 0];
  for (const t of tocke) vektor(t).forEach((x, i) => { z[i] += x; });
  return [Math.atan2(z[1], z[0]) / RAD, Math.atan2(z[2], Math.hypot(z[0], z[1])) / RAD];
};
const kut = (a, b) => Math.acos(Math.min(1, Math.max(-1, a.reduce((z, x, i) => z + x * b[i], 0))));
for (const p of poligoni) {
  p.centar = vektor(sredina(p.prstenovi[0]));
  p.polumjer = Math.max(...p.prstenovi[0].map((t) => kut(p.centar, vektor(t))));
}
// Ravnina koja čuva površine, u kilometrima.
const projekcija = ([l0, f0]) => ([l, f]) => {
  const [a, b, d] = [f * RAD, f0 * RAD, (l - l0) * RAD];
  const k = 6371 * Math.sqrt(2 / Math.max(1e-6, 1 + Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(d)));
  return [k * Math.cos(a) * Math.sin(d), k * (Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(d))];
};
const povrsina = (p) => Math.abs(p.reduce((z, t, i) => { const u = p[(i + 1) % p.length]; return z + t[0] * u[1] - u[0] * t[1]; }, 0)) / 2;
function pojednostavni(p, korak) {
  const x = [p[0]];
  for (const t of p) if (Math.hypot(t[0] - x.at(-1)[0], t[1] - x.at(-1)[1]) >= korak) x.push(t);
  return x;
}
const rub = (tocke) => [Math.min(...tocke.map((t) => t[0])), Math.max(...tocke.map((t) => t[0])), Math.min(...tocke.map((t) => t[1])), Math.max(...tocke.map((t) => t[1]))];

const UZORAKA = 8; // po strani polja
const CETIRI = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function dijeloviDrzave(kod, o = OSTAJE[kod]) {
  return poligoni.filter((p) => {
    const [l, f] = sredina(p.prstenovi[0]);
    return p.kod === kod && (!o || (l >= o[0] && l <= o[1] && f >= o[2] && f <= o[3]));
  });
}

// Težište na običnoj karti svijeta, na kojoj je Amerika lijevo, a Oceanija desno: [duljina, širina].
function polozaj(kod) {
  let A = 0, X = 0, Y = 0;
  for (const p of dijeloviDrzave(kod, kod === 'US' ? [-125, -66, 24, 50] : undefined)) {
    const t = p.prstenovi[0].map(([l, f]) => [l < -150 ? l + 360 : l, Math.sin(f * RAD)]);
    let a = 0, x = 0, y = 0;
    t.forEach((u, i) => {
      const v = t[(i + 1) % t.length], k = u[0] * v[1] - v[0] * u[1];
      a += k / 2; x += (u[0] + v[0]) * k / 6; y += (u[1] + v[1]) * k / 6;
    });
    const z = Math.sign(a);
    A += a * z; X += x * z; Y += y * z;
  }
  return [X / A, Math.asin(Y / A) / RAD].map((n) => Math.round(n * 100) / 100);
}

function napraviKartu(kod) {
  const moji = dijeloviDrzave(kod);
  // Središte karte je sredina okvira, da duga obala s puno točaka ne povuče kartu.
  let p0 = projekcija(sredina(moji.flatMap((p) => p.prstenovi[0])));
  const s0 = sredina(moji.flatMap((p) => p.prstenovi[0]));
  const [x1, x2, y1, y2] = rub(moji.flatMap((p) => p.prstenovi[0].map(p0)));
  const centar = [s0[0] + (x1 + x2) / 2 / (111.2 * Math.cos(s0[1] * RAD)), s0[1] + (y1 + y2) / 2 / 111.2];
  p0 = projekcija(centar);
  const ravni = moji.map((p) => p.prstenovi.map((r) => r.map(p0)));
  const A = ravni.reduce((z, p) => z + povrsina(p[0]) - p.slice(1).reduce((a, r) => a + povrsina(r), 0), 0);
  const okvir = rub(ravni.flatMap((p) => p[0]));
  const sirina = okvir[1] - okvir[0], visina = okvir[3] - okvir[2];
  // Veće države imaju više polja, ali ne razmjerno: kao i na postojećim kartama.
  const cilj = Math.max(12, Math.round(33 * (A / 50000) ** 0.19));
  const polje = Math.max(Math.sqrt(A / cilj), Math.max(sirina, visina) / 20);
  const moje = ravni.map((p) => p.map((r) => pojednostavni(r, polje / 25)).filter((r, i) => i === 0 || r.length > 2));
  const c0 = vektor(centar), doseg = (Math.hypot(sirina, visina) / 2 + 3 * polje) / 6371;
  const tudje = poligoni.filter((p) => p.kod !== kod && kut(c0, p.centar) < doseg + p.polumjer).map((p) => p.prstenovi.map((r) => pojednostavni(r.map(p0), polje / 12)).filter((r, i) => i === 0 || r.length > 2));
  const okviri = (svi) => svi.map((p) => ({ p, o: rub(p[0]) }));
  const mojiO = okviri(moje), tudjiO = okviri(tudje);
  const u = (svi, x, y) => svi.some(({ p, o: q }) => x >= q[0] && x <= q[1] && y >= q[2] && y <= q[3] && unutar(x, y, p));

  // Mreža se pomakne tako da polja budu što punija ili što praznija.
  const kolona = Math.ceil(sirina / polje) + 5, redova = Math.ceil(visina / polje) + 5;
  const pokrij = (dx, dy, n) => Array.from({ length: redova }, (_, r) => Array.from({ length: kolona }, (_, c) => {
    let m = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m += u(mojiO, dx + (c + (i + 0.5) / n) * polje, dy - (r + (j + 0.5) / n) * polje);
    return m / (n * n);
  }));
  let naj = null;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const dx = okvir[0] - (2 + i / 4) * polje, dy = okvir[3] + (2 + j / 4) * polje;
    const nejasno = pokrij(dx, dy, 4).flat().reduce((z, x) => z + Math.min(x, 1 - x), 0);
    if (!naj || nejasno < naj.nejasno) naj = { dx, dy, nejasno };
  }
  const { dx, dy } = naj;
  const pokrivenost = pokrij(dx, dy, UZORAKA);
  // I najmanji otok nešto znači, makar ga uzorci promašili.
  for (const p of moje) for (const [x, y] of p[0]) {
    const r = Math.floor((dy - y) / polje), c = Math.floor((x - dx) / polje);
    if (pokrivenost[r]?.[c] === 0) pokrivenost[r][c] = 0.001;
  }
  const sve = pokrivenost.flatMap((red, r) => red.map((x, c) => ({ x, r, c }))).filter((a) => a.x > 0).sort((a, b) => b.x - a.x);
  const karta = Array.from({ length: redova }, () => Array(kolona).fill('.'));
  let kopna = 0;
  for (const { x, r, c } of sve) if (x >= 0.45 || kopna < cilj * 0.75) { karta[r][c] = 'K'; kopna++; }

  const mozeMore = Array.from({ length: redova }, (_, r) => Array.from({ length: kolona }, (_, c) => {
    if (karta[r][c] === 'K') return false;
    let kopno = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) kopno += u(tudjiO, dx + (c + (i + 0.5) / 4) * polje, dy - (r + (j + 0.5) / 4) * polje);
    return 1 - kopno / 16 - pokrivenost[r][c] >= 0.45 || (kopno === 0 && pokrivenost[r][c] > 0 && pokrivenost[r][c] < 0.45);
  }));
  // Jezero ili uvala bez izlaza na more nije more: more mora dodirivati rub mreže ili biti veliko.
  const imaPut = Array.from({ length: redova }, () => Array(kolona).fill(false));
  for (let r = 0; r < redova; r++) for (let c = 0; c < kolona; c++) {
    if (!mozeMore[r][c] || imaPut[r][c]) continue;
    const dio = [[r, c]], vidio = new Set([r + ',' + c]);
    for (const [a, b] of dio) for (const [e, f] of CETIRI) {
      const k = (a + e) + ',' + (b + f);
      if (mozeMore[a + e]?.[b + f] && !vidio.has(k)) { vidio.add(k); dio.push([a + e, b + f]); }
    }
    if (dio.length >= 3) for (const [a, b] of dio) imaPut[a][b] = true;
  }
  for (let r = 0; r < redova; r++) for (let c = 0; c < kolona; c++) {
    if (imaPut[r][c] && [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => karta[r + a]?.[c + b] === 'K'))) karta[r][c] = 'M';
  }

  // Povezivanje: najkraći put vlastitim kopnom ili morem. Što se tako ne može povezati, ne ostaje.
  for (;;) {
    const dijelovi = [];
    const oznaka = karta.map((red) => red.map(() => -1));
    karta.forEach((red, r) => red.forEach((x, c) => {
      if (x === '.' || oznaka[r][c] >= 0) return;
      const dio = [[r, c]];
      oznaka[r][c] = dijelovi.length;
      for (const [a, b] of dio) for (const [e, f] of CETIRI) {
        if ((karta[a + e]?.[b + f] ?? '.') === '.' || oznaka[a + e][b + f] >= 0) continue;
        oznaka[a + e][b + f] = dijelovi.length;
        dio.push([a + e, b + f]);
      }
      dijelovi.push(dio);
    }));
    if (dijelovi.length < 2) break;
    const kopnaU = (d) => d.filter(([r, c]) => karta[r][c] === 'K').length;
    const glavni = dijelovi.indexOf([...dijelovi].sort((a, b) => kopnaU(b) - kopnaU(a) || b.length - a.length)[0]);
    const udaljenost = new Map(dijelovi[glavni].map(([r, c]) => [r + ',' + c, { d: 0, od: null }]));
    const red = [...udaljenost].map(([k]) => ({ k, d: 0 }));
    let kraj = null;
    while (red.length) {
      red.sort((a, b) => a.d - b.d);
      const { k, d } = red.shift();
      if (d > udaljenost.get(k).d) continue;
      const [r, c] = k.split(',').map(Number);
      if (oznaka[r][c] >= 0 && oznaka[r][c] !== glavni) { kraj = k; break; }
      for (const [e, f] of CETIRI) {
        const a = r + e, b = c + f;
        if (a < 0 || b < 0 || a >= redova || b >= kolona) continue;
        const cijena = karta[a][b] !== '.' ? 0.01 : pokrivenost[a][b] > 0 ? 0.6 : mozeMore[a][b] ? 1 : Infinity;
        const n = d + cijena, q = a + ',' + b;
        if (n < (udaljenost.get(q)?.d ?? Infinity)) { udaljenost.set(q, { d: n, od: k }); red.push({ k: q, d: n }); }
      }
    }
    if (kraj) {
      for (let k = kraj; k; k = udaljenost.get(k).od) {
        const [r, c] = k.split(',').map(Number);
        if (karta[r][c] === '.') karta[r][c] = pokrivenost[r][c] > 0 && !mozeMore[r][c] ? 'K' : 'M';
      }
    } else dijelovi.forEach((d, i) => { if (i !== glavni) for (const [r, c] of d) karta[r][c] = '.'; });
  }
  return karta.map((x) => x.join(''));
}

// Tamne, međusobno različite boje na kojima se bijele figure dobro vide.
function boja(i) {
  const h = (i * 137.508) % 360, s = 0.62, l = 0.27 + (i % 3) * 0.04;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return '#' + [0, 8, 4].map((n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0')).join('');
}

const hr = new Intl.DisplayNames('hr', { type: 'region' }), en = new Intl.DisplayNames('en', { type: 'region' });
const ocisti = (x) => x.replace(/’/g, "'").replace(/&/g, 'and').replace(/\s*\(.*\)/, '');
const mapa = fileURLToPath(new URL('./skice/', import.meta.url));
const izlaz = process.argv[3] ?? mapa;
mkdirSync(izlaz, { recursive: true });
const zauzeti = [];
const polozaji = { hrvatska: polozaj('HR'), bih: polozaj('BA'), britanija: polozaj('GB'), italija: polozaj('IT'), egipat: polozaj('EG'), kina: polozaj('CN'), sad: polozaj('US'), rusija: polozaj('RU') };
let dodano = 0;
SVE.forEach((kod, i) => {
  if (IMAM.includes(kod)) return;
  const [ime, imeEn] = IMENA[kod] ?? [ocisti(hr.of(kod)), ocisti(en.of(kod))];
  const id = noviId(ime, zauzeti);
  zauzeti.push(id);
  polozaji[id] = polozaj(kod);
  const put = izlaz.replace(/[\\/]?$/, '/') + id + '.js';
  if (existsSync(put) || existsSync(new URL(`../../igra/podaci/drzave/${id}.js`, import.meta.url))) return console.log('preskačem, već postoji:', ime);
  const d = obrezi({ id, ime, imeEn, boja: boja(i), karta: napraviKartu(kod), figure: [] });
  const greska = greskaOblika(d);
  if (greska) throw new Error(`${ime}: ${greska}`);
  writeFileSync(put, zapisDrzave(zaIgru(d)));
  dodano++;
});
writeFileSync(new URL('../../igra/podaci/polozaji.js', import.meta.url), `// Središte svake države na karti svijeta: [zemljopisna duljina, širina]. Po tome se zna kojom se stranicom države spajaju.
// Zapisuje alati/editor/iz-granica.js iz granica projekta Natural Earth. Duljina iznad 180 je Oceanija istočno od datumske granice.
export const POLOZAJI = {
${Object.entries(polozaji).map(([id, x]) => `  ${id}: [${x.join(', ')}],\n`).join('')}};
`);
console.log('Dodano skica:', dodano);
