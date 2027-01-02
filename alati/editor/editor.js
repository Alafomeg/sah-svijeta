// Editor karata. Provjere i oblik podataka su u drzava.js, a čitanje i pisanje datoteka u server.js.
import { FIGURE } from '/igra/podaci/figure.js';
import { novaNation, spojiDrzave, napadiNaKralja } from '/igra/nationwar.js';
import { P, RUB, podloga, figuraSvg, STIL_PLOCE } from '/izgled/ploca.js';
import en from '/izgled/tekstovi/en.js';
import { JACINA, NAJVECA_KARTA, automatskiRazmjestaj, brojPolja, greskaOblika, jacina, noviId, upozorenja, zaIgru, IME } from '/drzava.js';

const $ = (id) => document.getElementById(id);
const kopija = (x) => structuredClone(x);
const TERENI = { K: 'kopno', M: 'more', '.': 'izvan' };
// U Nation Waru pješak ide drukčije nego u World Waru, za koji je opis u figure.js.
const OPIS_PJESAKA = 'Jedno polje naprijed uvijek, a natrag i u stranu samo dalje od svojeg kralja (dva ako stoji uz njega). Uzima dijagonalno.';
const SLOVO = { kopno: 'K', more: 'M', izvan: '.' };

document.head.append(Object.assign(document.createElement('style'), { textContent: STIL_PLOCE }));

// id -> { id, igra, skica, d, proslost, buducnost, spremljeno }
//   d: ono što se uređuje; spremljeno: isto to kao tekst kakvo je na disku (null za novu državu)
//   automatski: igra još sama slaže vojsku, a d.figure je samo prijedlog
const drzave = new Map();
let sada = null; // otvorena država
let alat = 'ruka'; // kopno, more, izvan, ruka, gumica ili oznaka figure
let protivnik = '';

const snimka = (d) => JSON.stringify([d.ime, d.imeEn ?? '', d.boja, d.karta, d.figure]);
const promijenjena = (x) => snimka(x.d) !== x.spremljeno;

// ---------- server ----------

async function zovi(radnja, podaci = {}) {
  let o;
  try {
    o = await fetch('/api/' + radnja, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(podaci) });
  } catch { throw new Error('Editor ne odgovara. Pokreni ga ponovno (npm run editor), a ovu stranicu ne zatvaraj da ne izgubiš izmjene.'); }
  const x = await o.json();
  if (!o.ok) throw new Error(x.greska);
  return x;
}
function obavijesti(tekst, lose = false) {
  $('obavijest').textContent = tekst;
  $('obavijest').className = lose ? 'lose' : '';
}
// Radnja gumba: svaku grešku pokaži.
const radnja = (f) => async (...x) => { try { await f(...x); } catch (e) { obavijesti(e.message, true); } };

const podaciIgre = () => Object.fromEntries([...drzave.values()].filter((x) => x.igra).map((x) => [x.id, x.igra]));

// Usklađuje popis s diskom. Nespremljene izmjene ostalih država ostaju.
function primi(popis, osvjeziOtvorenu) {
  const igra = Object.fromEntries(popis.filter((x) => x.igra).map((x) => [x.id, x.igra]));
  for (const { id, igra: izIgre, skica } of popis) {
    const x = drzave.get(id);
    if (x) Object.assign(x, { igra: izIgre, skica });
    if (x && id !== osvjeziOtvorenu) continue;
    const izvor = skica ?? izIgre;
    const automatski = !izvor.figure;
    const d = { id, ime: izvor.ime, imeEn: izvor.imeEn ?? '', boja: izvor.boja, karta: [...izvor.karta], figure: kopija(izvor.figure ?? automatskiRazmjestaj(id, igra)) };
    if (x) {
      if (snimka(d) !== snimka(x.d)) x.proslost.push(snimka(x.d));
      Object.assign(x, { d, automatski, spremljeno: snimka(d) });
    } else drzave.set(id, { id, igra: izIgre, skica, d, automatski, proslost: [], buducnost: [], spremljeno: snimka(d) });
  }
}

// ---------- izmjene ----------

// Jedna izmjena je jedan korak za Poništi.
function izmijeni(radi) {
  const prije = snimka(sada.d);
  radi(sada.d);
  zabiljezi(prije);
}
function zabiljezi(prije) {
  if (snimka(sada.d) !== prije) {
    sada.proslost.push(prije);
    sada.buducnost = [];
    obavijesti('');
  }
  crtaj();
}
function vrati(odakle, kamo) {
  if (!odakle.length) return;
  kamo.push(snimka(sada.d));
  primijeni(odakle.pop());
}
function primijeni(tekst) {
  const [ime, imeEn, boja, karta, figure] = JSON.parse(tekst);
  Object.assign(sada.d, { ime, imeEn, boja, karta, figure });
  obavijesti('');
  crtaj();
}
const ponisti = () => vrati(sada.proslost, sada.buducnost);
const ponovi = () => vrati(sada.buducnost, sada.proslost);

const figuraNa = (r, c) => sada.d.figure.find((f) => f[1] === r && f[2] === c);
const obrisi = (r, c) => { sada.d.figure = sada.d.figure.filter((f) => f[1] !== r || f[2] !== c); };
function oboji(r, c, x) {
  const red = sada.d.karta[r - 1];
  sada.d.karta[r - 1] = red.slice(0, c - 1) + x + red.slice(c);
}
function postavi(tip, r, c) {
  obrisi(r, c);
  sada.d.figure.push([tip, r, c]);
}
// Na zauzetom polju figure se zamijene.
function premjesti([r1, c1], [r2, c2]) {
  const a = figuraNa(r1, c1), b = figuraNa(r2, c2);
  if (b) [b[1], b[2]] = [r1, c1];
  [a[1], a[2]] = [r2, c2];
}
function promijeniRub(rub, n) {
  const { karta } = sada.d;
  const okomito = rub === 'gore' || rub === 'dolje';
  const sadaIma = okomito ? karta.length : karta[0].length;
  if (sadaIma + n < 1 || sadaIma + n > NAJVECA_KARTA) return obavijesti(`Karta može imati od 1 do ${NAJVECA_KARTA} redova i stupaca.`, true);
  const naPocetku = rub === 'gore' || rub === 'lijevo';
  izmijeni((d) => {
    if (okomito) {
      const prazan = '.'.repeat(karta[0].length);
      if (n > 0) d.karta = naPocetku ? [prazan, ...karta] : [...karta, prazan];
      else d.karta = naPocetku ? karta.slice(1) : karta.slice(0, -1);
    } else d.karta = karta.map((x) => (n > 0 ? (naPocetku ? '.' + x : x + '.') : naPocetku ? x.slice(1) : x.slice(0, -1)));
    const k = okomito ? 1 : 2;
    d.figure = d.figure.map((f) => { const g = [...f]; if (naPocetku) g[k] += n; return g; })
      .filter((f) => f[1] >= 1 && f[1] <= d.karta.length && f[2] >= 1 && f[2] <= d.karta[0].length);
  });
}

// ---------- crtanje ----------

const bezKvacica = (x) => x.toLowerCase().replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '');
function nadjene() {
  const t = bezKvacica($('trazi').value.trim());
  return [...drzave.values()].filter((x) => [x.d.ime, x.d.imeEn || (en[x.d.ime] ?? '')].some((ime) => bezKvacica(ime).includes(t)));
}

const svg = (tip, boja) => `<svg viewBox="0 0 56 56" aria-hidden="true">${figuraSvg({ tip, igrac: 0 }, [{ boja }])}</svg>`;

function crtaj() {
  const { d } = sada;
  const losa = upozorenja(d);
  const j = jacina(d), n = brojPolja(d);

  const popis = nadjene();
  $('popis').replaceChildren(...popis.map((x) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const boja = Object.assign(document.createElement('span'), { className: 'boja' });
    boja.style.background = x.d.boja;
    const stanje = !x.igra ? (x.skica ? 'skica, nije u igri' : 'nova, nije spremljena') : [x.igra.skrivena ? 'sakrivena' : 'u igri', x.skica && 'ima skicu'].filter(Boolean).join(', ');
    b.append(boja, x.d.ime + (promijenjena(x) ? ' *' : ''), Object.assign(document.createElement('small'), { textContent: stanje + (promijenjena(x) && x.spremljeno ? ', nespremljene izmjene' : '') }));
    b.setAttribute('aria-current', x === sada);
    b.dataset.drzava = x.id;
    b.onclick = () => otvori(x.id);
    li.append(b);
    return li;
  }));
  if (!popis.length) $('popis').innerHTML = '<li>Nema takve države.</li>';

  $('brojaci').innerHTML = `<span class="${j === JACINA ? '' : 'lose'}">Jačina vojske: <b>${j} / ${JACINA}</b></span><span>Kopno: <b>${n.kopno}</b></span><span>More: <b>${n.more}</b></span><span>Ukupno polja: <b>${n.ukupno}</b></span>`;
  for (const [id, x] of [['ime', d.ime], ['ime-en', d.imeEn], ['boja', d.boja]]) if (document.activeElement !== $(id) || id === 'boja') $(id).value = x;
  $('ime-en').placeholder = en[d.ime] ?? 'isto kao ime'; // ovo igra koristi ako se ništa ne upiše
  $('ponisti').disabled = !sada.proslost.length;
  $('ponovi').disabled = !sada.buducnost.length;
  $('spremi').textContent = losa.length ? 'Spremi kao skicu' : 'Spremi';
  $('sakrij').textContent = sada.igra?.skrivena ? 'Vrati u igru' : 'Sakrij iz igre';
  $('sakrij').disabled = !sada.igra;

  // ploča
  const sporna = new Set(losa.flatMap((x) => x.polja.map(String)));
  const redova = d.karta.length, stupaca = d.karta[0].length;
  const ploca = $('ploca');
  const sirina = $('sredina').clientWidth - 300;
  ploca.style.setProperty('--polje', `${Math.max(22, Math.min(46, Math.floor(sirina / stupaca)))}px`);
  ploca.style.gridTemplateColumns = `repeat(${stupaca}, auto)`;
  ploca.innerHTML = d.karta.map((red, r) => [...red].map((x, c) => {
    const f = figuraNa(r + 1, c + 1);
    return `<div data-r="${r + 1}" data-c="${c + 1}" class="${TERENI[x]}${(r + c) % 2 ? ' svijetlo' : ''}${sporna.has(`${r + 1},${c + 1}`) ? ' sporno' : ''}" title="red ${r + 1}, stupac ${c + 1}${f ? ': ' + FIGURE[f[0]].ime : ''}">${f ? svg(f[0], d.boja) : ''}</div>`;
  }).join('')).join('');

  $('upozorenja').innerHTML = (sada.automatski && !promijenjena(sada) ? '<li>Položaji figura još nisu spremljeni, pa ih igra slaže sama i ovisno o protivniku. Ovo je prijedlog. Kad spremiš, igra koristi točno ove položaje.</li>' : '')
    + (losa.length ? losa.map((x) => `<li class="lose">${x.tekst}</li>`).join('') : '<li>Sve je u redu.</li>');

  $('figure').innerHTML = Object.entries(FIGURE).map(([tip, f]) => `<button data-alat="${tip}" title="${tip === 'P' ? OPIS_PJESAKA : f.opis}">${svg(tip, d.boja)}<span>${f.ime}<br><small>vrijedi ${f.bodovi}<br>na ploči: ${d.figure.filter((x) => x[0] === tip).length}</small></span></button>`).join('');
  for (const b of document.querySelectorAll('[data-alat]')) b.setAttribute('aria-pressed', b.dataset.alat === alat);

  // protivnik i spojene karte
  const moguci = [...drzave.values()].filter((x) => x.igra && x !== sada);
  if (!moguci.some((x) => x.id === protivnik)) protivnik = '';
  $('protivnik').replaceChildren(new Option('odaberi…', ''), ...moguci.map((x) => new Option(x.igra.ime + (x.igra.skrivena ? ' (sakrivena)' : ''), x.id, false, x.id === protivnik)));
  const tesko = losa.some((x) => x.tesko);
  $('isprobaj').disabled = !protivnik || tesko;
  $('isprobaj').title = tesko ? 'Prvo ispravi upozorenja.' : protivnik ? '' : 'Prvo odaberi protivnika.';
  crtajSpojeno(tesko);
}

// Otvorena država kakva bi sada bila u igri. Netaknuta automatska ostaje automatska.
const samaSeSlaze = () => sada.automatski && !promijenjena(sada) && !!sada.igra;
const sOtvorenom = () => ({ ...podaciIgre(), ...(samaSeSlaze() ? {} : { [sada.id]: zaIgru(sada.d) }) });

function crtajSpojeno(tesko) {
  $('spojeno').hidden = !protivnik;
  if (!protivnik) return;
  const podaci = sOtvorenom();
  $('naslov-spojeno').textContent = `${sada.d.ime} i ${podaci[protivnik].ime}`;
  const mjesto = $('spojena-karta');
  try {
    const karta = spojiDrzave(sada.id, protivnik, podaci);
    karta.kontinent = (r, c) => (karta.vlasnik[r][c] === 'L' ? 'lijevaDrzava' : 'desnaDrzava');
    // Dok ima težih upozorenja, pokazuje se karta bez figura.
    const s = tesko ? null : novaNation([sada.id, protivnik], 0, podaci);
    const napadi = s ? napadiNaKralja(s) : [];
    mjesto.innerHTML = `${tesko ? '<p class="lose">Figure se ovdje vide kad ispraviš upozorenja.</p>' : ''}${napadi.length ? `<p class="lose">${opisNapada(s, napadi, podaci)}</p>` : ''}<svg viewBox="${-RUB} -12 ${karta.sirina * P + RUB + 12} ${karta.visina * P + 48}">${podloga(karta)}${(s?.figure ?? []).map((f) => `<g transform="translate(${f.c * P} ${f.r * P})">${figuraSvg(f, [podaci[sada.id], podaci[protivnik]])}</g>`).join('')}</svg>`;
  } catch (e) { mjesto.innerHTML = `<p class="lose">${e.message}</p>`; }
}

const opisNapada = (s, napadi, podaci) => 'Kralj se može uzeti prvim potezom: ' + [...new Set(napadi.map((x) => `${podaci[s.igraci[x.igrac].drzava].ime} (${FIGURE[x.figura.tip].ime})`))].join(', ') + '.';

// ---------- miš ----------

let potez = null; // { vrsta: 'boja' | 'gumica' | 'figura' | 'nova', ... }

const poljeIspod = (e) => {
  const x = document.elementFromPoint(e.clientX, e.clientY)?.closest('#ploca > div');
  return x ? [Number(x.dataset.r), Number(x.dataset.c)] : null;
};
const element = ([r, c]) => $('ploca').querySelector(`[data-r="${r}"][data-c="${c}"]`);

function pokaziDuha(e, tip) {
  let duh = $('duh');
  if (!duh) {
    duh = Object.assign(document.createElement('div'), { id: 'duh', innerHTML: svg(tip, sada.d.boja) });
    document.body.append(duh);
  }
  duh.style.left = e.clientX + 'px';
  duh.style.top = e.clientY + 'px';
  document.querySelector('#ploca .iznad')?.classList.remove('iznad');
  const p = poljeIspod(e);
  if (p) element(p).classList.add('iznad');
}

// Potez bojanja ili brisanja preko jednog polja. Ploča se odmah vidi promijenjena.
function prijedji(p) {
  if (potez.vrsta === 'boja') {
    oboji(...p, SLOVO[alat]);
    element(p).classList.remove(...Object.keys(SLOVO));
    element(p).classList.add(alat);
  } else {
    obrisi(...p);
    element(p).innerHTML = '';
  }
}

$('ploca').onpointerdown = (e) => {
  const p = poljeIspod(e);
  if (!p || potez) return;
  e.preventDefault();
  document.activeElement?.blur?.();
  if (e.button === 2) return izmijeni(() => obrisi(...p));
  if (e.button !== 0) return;
  const prije = snimka(sada.d);
  if (figuraNa(...p) && alat !== 'gumica') potez = { vrsta: 'figura', od: p, x: e.clientX, y: e.clientY, tip: figuraNa(...p)[0], prije };
  else if (alat === 'gumica' || Object.hasOwn(SLOVO, alat)) {
    potez = { vrsta: alat === 'gumica' ? 'gumica' : 'boja', zadnje: p, prije };
    prijedji(p);
  } else if (Object.hasOwn(FIGURE, alat)) izmijeni(() => postavi(alat, ...p));
};
$('ploca').oncontextmenu = (e) => e.preventDefault();

$('figure').onpointerdown = (e) => {
  const b = e.target.closest('[data-alat]');
  if (!b || e.button !== 0 || potez) return;
  potez = { vrsta: 'nova', tip: b.dataset.alat, x: e.clientX, y: e.clientY, prije: snimka(sada.d) };
};

addEventListener('pointermove', (e) => {
  if (!potez) return;
  if (potez.vrsta === 'figura' || potez.vrsta === 'nova') {
    if (!potez.vuce && Math.hypot(e.clientX - potez.x, e.clientY - potez.y) < 5) return;
    potez.vuce = true;
    if (potez.od) element(potez.od).classList.add('nosim');
    return pokaziDuha(e, potez.tip);
  }
  const p = poljeIspod(e);
  if (!p) return;
  // Brz miš preskoči polja, pa se popune i ona između.
  const [r0, c0] = potez.zadnje;
  const n = Math.max(Math.abs(p[0] - r0), Math.abs(p[1] - c0));
  for (let k = 1; k <= n; k++) prijedji([Math.round(r0 + ((p[0] - r0) * k) / n), Math.round(c0 + ((p[1] - c0) * k) / n)]);
  potez.zadnje = p;
});

addEventListener('pointerup', (e) => {
  if (!potez) return;
  const x = potez;
  potez = null;
  $('duh')?.remove();
  const p = poljeIspod(e);
  if (x.vrsta === 'nova') {
    if (!x.vuce) return; // običan klik bira alat
    if (p) postavi(x.tip, ...p);
  } else if (x.vrsta === 'figura') {
    if (x.vuce) { if (p) premjesti(x.od, p); } // pušteno izvan ploče: ostaje gdje je bila
    else if (Object.hasOwn(SLOVO, alat)) oboji(...x.od, SLOVO[alat]);
    else if (Object.hasOwn(FIGURE, alat)) postavi(alat, ...x.od);
  }
  zabiljezi(x.prije);
});
addEventListener('pointercancel', () => {
  if (!potez) return;
  const { prije } = potez;
  potez = null;
  $('duh')?.remove();
  primijeni(prije);
});

document.querySelector('aside').onclick = (e) => {
  const b = e.target.closest('[data-alat]');
  if (!b) return;
  alat = b.dataset.alat;
  crtaj();
};

// ---------- gumbi ----------

function otvori(id) {
  sada = drzave.get(id);
  obavijesti('');
  crtaj();
}

for (const b of document.querySelectorAll('[data-rub]')) b.onclick = () => promijeniRub(b.dataset.rub, Number(b.dataset.n));
$('ponisti').onclick = ponisti;
$('ponovi').onclick = ponovi;

// Upis imena i boje: jedan korak za Poništi od početka do kraja upisa.
for (const [id, polje] of [['ime', 'ime'], ['ime-en', 'imeEn'], ['boja', 'boja']]) {
  let prije = null;
  $(id).oninput = () => {
    prije ??= { drzava: sada, tekst: snimka(sada.d) };
    sada.d[polje] = $(id).value;
    if (id === 'boja') crtaj();
  };
  $(id).onchange = () => {
    if (prije?.drzava === sada) zabiljezi(prije.tekst);
    prije = null;
  };
}

const spremi = radnja(async () => {
  document.activeElement?.blur?.();
  const d = { ...sada.d, ime: sada.d.ime.trim(), imeEn: sada.d.imeEn.trim() || undefined };
  const greska = greskaOblika(d);
  if (greska) return obavijesti(greska, true);
  const { id } = sada;
  const { vrsta, drzave: popis } = await zovi('spremi', { drzava: d });
  primi(popis, id);
  crtaj();
  if (vrsta === 'skica') return obavijesti(`Spremljeno kao skica. ${drzave.get(id).igra ? 'U igri ostaje prijašnja verzija' : 'Država još nije u igri'} dok ne ispraviš upozorenja.`, true);
  obavijesti(`Spremljeno u igru: igra/podaci/drzave/${id}.js`);
  provjeriSve();
});
$('spremi').onclick = spremi;

$('sakrij').onclick = radnja(async () => {
  const skrivena = !sada.igra.skrivena;
  primi((await zovi('sakrij', { id: sada.id, skrivena })).drzave);
  crtaj();
  obavijesti(skrivena ? `${sada.igra.ime} se više ne nudi u igri.` : `${sada.igra.ime} je opet u igri.`);
});

// Prozor s obrascem ili popisom. Vraća ono što vrati gumb, ili null.
function prozor(sadrzaj) {
  const d = $('prozor');
  d.replaceChildren(sadrzaj);
  d.showModal();
  return new Promise((ok) => {
    d.onclose = () => ok(d.odgovor ?? null);
    d.odgovor = null;
  });
}
const zatvori = (x) => { $('prozor').odgovor = x; $('prozor').close(); };

async function pitajIme(naslov, ime, boja) {
  const f = document.createElement('form');
  f.innerHTML = '<h2></h2><label>Ime <input name="ime" maxlength="40" required></label><label>Boja <input name="boja" type="color"></label><p class="lose" role="alert"></p><button class="glavni">Dodaj</button> <button type="button">Odustani</button>';
  f.querySelector('h2').textContent = naslov;
  f.ime.value = ime;
  f.boja.value = boja;
  f.querySelector('[type=button]').onclick = () => zatvori(null);
  f.onsubmit = (e) => {
    e.preventDefault();
    const x = f.ime.value.trim();
    const greska = !IME.test(x) ? 'Ime smije imati slova, brojeve, razmak, točku, crticu i apostrof.' : [...drzave.values()].some((y) => y.d.ime.toLowerCase() === x.toLowerCase()) ? 'Država s tim imenom već postoji.' : '';
    f.querySelector('.lose').textContent = greska;
    if (!greska) zatvori({ ime: x, boja: f.boja.value });
  };
  return prozor(f);
}
function dodaj(odgovor, karta, figure) {
  if (!odgovor) return;
  const id = noviId(odgovor.ime, [...drzave.keys()]);
  const d = { id, ime: odgovor.ime, imeEn: '', boja: odgovor.boja, karta, figure };
  drzave.set(id, { id, igra: null, skica: null, d, automatski: false, proslost: [], buducnost: [], spremljeno: null });
  $('trazi').value = '';
  otvori(id);
  $('popis').querySelector('[aria-current=true]').scrollIntoView({ block: 'nearest' });
}
$('trazi').oninput = () => crtaj();
$('nova').onclick = async () => dodaj(await pitajIme('Nova država', '', '#7a3b8f'), Array(8).fill('.'.repeat(10)), []);
$('kopiraj').onclick = async () => {
  const { d } = sada;
  dodaj(await pitajIme(`Kopija države ${d.ime}`, `${d.ime} 2`.slice(-40), d.boja), [...d.karta], kopija(d.figure));
};

$('prijasnja').onclick = radnja(async () => {
  const { kopije } = await zovi('kopije', { id: sada.id });
  const x = document.createElement('div');
  x.innerHTML = '<h2>Prijašnje verzije</h2><p class="tiho">Odabrana verzija se otvori u editoru. U igru ide tek kad je spremiš, a možeš je i poništiti.</p><ul></ul><button type="button">Zatvori</button>';
  x.querySelector(':scope > button').onclick = () => zatvori(null);
  for (const k of kopije) {
    const b = document.createElement('button');
    const [dan, sat] = k.vrijeme.split('_');
    const figure = k.drzava.figure;
    b.textContent = `${dan.split('-').reverse().map(Number).join('. ')}. u ${sat.replaceAll('-', ':')}, ${k.vrsta === 'igra' ? 'iz igre' : 'skica'}: ${figure ? `jačina ${jacina(k.drzava)}` : 'automatski razmještaj'}, polja ${brojPolja(k.drzava).ukupno}`;
    b.onclick = () => zatvori(k);
    const li = document.createElement('li');
    li.append(b);
    x.querySelector('ul').append(li);
  }
  if (!kopije.length) x.querySelector('ul').innerHTML = '<li>Još nema starih verzija. Prva nastaje kad spremiš izmjenu.</li>';
  const k = await prozor(x);
  if (!k) return;
  const s = k.drzava;
  const figure = s.figure ?? automatskiRazmjestaj(sada.id, { ...podaciIgre(), [sada.id]: s });
  izmijeni((d) => Object.assign(d, { ime: s.ime, imeEn: s.imeEn ?? '', boja: s.boja, karta: [...s.karta], figure: kopija(figure) }));
  obavijesti('Vraćena je prijašnja verzija. Klikni Spremi da je zadržiš.');
});

// ---------- isprobavanje ----------

$('protivnik').onchange = () => { protivnik = $('protivnik').value; crtaj(); };

$('isprobaj').onclick = radnja(async () => {
  const kartica = open('', '_blank'); // odmah, inače je preglednik blokira
  try {
    const d = { ...sada.d, ime: sada.d.ime.trim(), imeEn: sada.d.imeEn.trim() || undefined };
    const { adresa } = await zovi('isprobaj', { drzava: d, automatski: samaSeSlaze(), protivnik });
    if (!kartica) throw new Error('Preglednik je blokirao novu karticu. Dopusti skočne prozore za ovu stranicu.');
    kartica.location = adresa;
  } catch (e) {
    kartica?.close();
    throw e;
  }
});

function provjeriSve() {
  const mjesto = $('parovi');
  const podaci = sOtvorenom();
  const tesko = !samaSeSlaze() && upozorenja(sada.d).some((x) => x.tesko);
  if (tesko && sada.igra) podaci[sada.id] = sada.igra;
  else if (tesko) delete podaci[sada.id];
  const ids = Object.keys(podaci).filter((id) => !podaci[id].skrivena || id === sada.id);
  const sporni = [];
  let parova = 0;
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => {
    parova++;
    try {
      const s = novaNation([a, b], 0, podaci);
      const napadi = napadiNaKralja(s);
      if (napadi.length) sporni.push([a, b, opisNapada(s, napadi, podaci)]);
    } catch (e) { sporni.push([a, b, e.message]); }
  }));
  mjesto.innerHTML = `${tesko ? `<p class="lose">Otvorena država ima upozorenja, pa je ${sada.igra ? 'provjerena njezina verzija iz igre' : 'izostavljena'}.</p>` : ''}<p class="${sporni.length ? 'lose' : ''}"><b>${sporni.length ? `Spornih parova: ${sporni.length} od ${parova}` : `Svi parovi su u redu (${parova}).`}</b></p><ul></ul>`;
  for (const [a, b, opis] of sporni) {
    const gumb = document.createElement('button');
    gumb.append(Object.assign(document.createElement('b'), { textContent: `${podaci[a].ime} i ${podaci[b].ime}` }), document.createElement('br'), opis);
    gumb.onclick = () => {
      if (sada.id !== a && sada.id !== b) sada = drzave.get(a);
      protivnik = sada.id === a ? b : a;
      crtaj();
      $('spojeno').scrollIntoView();
    };
    const li = document.createElement('li');
    li.append(gumb);
    mjesto.querySelector('ul').append(li);
  }
}
$('provjeri').onclick = radnja(async () => provjeriSve());

// ---------- tipke i izlaz ----------

addEventListener('keydown', (e) => {
  if ($('prozor').open || potez) return;
  const tipka = e.key.toLowerCase();
  if (e.key === 'Escape') { alat = 'ruka'; return crtaj(); }
  if (!e.ctrlKey && !e.metaKey) return;
  if (tipka === 's') { e.preventDefault(); return void spremi(); }
  if (e.target.matches('input:not([type=color])')) return; // u polju za upis vrijedi obično poništavanje
  if (tipka === 'z' && !e.shiftKey) { e.preventDefault(); ponisti(); }
  if (tipka === 'y' || (tipka === 'z' && e.shiftKey)) { e.preventDefault(); ponovi(); }
});
addEventListener('beforeunload', (e) => { if ([...drzave.values()].some(promijenjena)) e.preventDefault(); });
addEventListener('resize', () => sada && !potez && crtaj());

radnja(async () => {
  primi((await zovi('drzave')).drzave);
  otvori(drzave.keys().next().value);
})();
