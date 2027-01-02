// Editor karata World Wara. Provjere i oblik podataka su u svijet.js, a čitanje i pisanje datoteka u server.js.
import { FIGURE } from '/igra/podaci/figure.js';
import { KONTINENTI } from '/igra/podaci/pomocno.js';
import { figuraSvg, STIL_PLOCE } from '/izgled/ploca.js';
import { BOJE } from '/izgled/tema-ploce.js';
import { NAJVECA_KARTA, iste, jacina, napadiNaKralja, upozorenja } from '/svijet.js';

const $ = (id) => document.getElementById(id);
const kopija = (x) => structuredClone(x);
const IMENA_POLJA = { '.': 'More', E: 'Europa', A: 'Azija', F: 'Afrika', S: 'Sjeverna Amerika', J: 'Južna Amerika', O: 'Oceanija', L: 'Led' };
const BOJA_POLJA = { '.': BOJE.moreSredina, ...Object.fromEntries(Object.entries(KONTINENTI).map(([x, ime]) => [x, BOJE[ime]])) };
const jePolje = (x) => x.startsWith('polje');

document.head.append(Object.assign(document.createElement('style'), { textContent: STIL_PLOCE }));

// id -> { ...podaci sa servera (naziv, igraca, narodi, redoslijed, izvorna, igra, skica), d, spremljeno, proslost, buducnost }
//   d: ono što se uređuje; spremljeno: isto to kao tekst kakvo je na disku
const karte = new Map();
let sada = null; // otvorena karta
let narod = 0; // narod čije se figure stavljaju
let alat = 'ruka'; // ruka, gumica, oznaka figure ili 'polje' i slovo polja
let zaIgru = { narod: '', broj: 0 }; // izbor za isprobavanje

const snimka = (d) => JSON.stringify([d.karta, d.narodi]);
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
const radnja = (f) => async (...x) => { try { await f(...x); } catch (e) { obavijesti(e.message, true); } };

// Usklađuje popis s diskom. Nespremljene izmjene ostalih karata ostaju.
function primi(popis, osvjeziOtvorenu) {
  for (const x of popis) {
    const staro = karte.get(x.id);
    if (staro && x.id !== osvjeziOtvorenu) { Object.assign(staro, x); continue; }
    const d = kopija(x.skica ?? x.igra ?? x.izvorna);
    karte.set(x.id, { proslost: [], buducnost: [], ...staro, ...x, d, spremljeno: snimka(d) });
  }
}

// ---------- izmjene ----------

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
function primijeni(tekst) {
  [sada.d.karta, sada.d.narodi] = JSON.parse(tekst);
  obavijesti('');
  crtaj();
}
function vrati(odakle, kamo) {
  if (!odakle.length) return;
  kamo.push(snimka(sada.d));
  primijeni(odakle.pop());
}
const ponisti = () => vrati(sada.proslost, sada.buducnost);
const ponovi = () => vrati(sada.buducnost, sada.proslost);

// Figura na polju: { narod, f } ili null. f je [tip, red, stupac].
function figuraNa(r, c) {
  for (const [i, n] of sada.d.narodi.entries()) {
    const f = n.figure.find((x) => x[1] === r && x[2] === c);
    if (f) return { narod: i, f };
  }
  return null;
}
const obrisi = (r, c) => { for (const n of sada.d.narodi) n.figure = n.figure.filter((f) => f[1] !== r || f[2] !== c); };
function oboji(r, c, x) {
  const red = sada.d.karta[r - 1];
  sada.d.karta[r - 1] = red.slice(0, c - 1) + x + red.slice(c);
}
function postavi(tip, r, c) {
  obrisi(r, c);
  sada.d.narodi[narod].figure.push([tip, r, c]);
}
// Na zauzetom polju figure se zamijene.
function premjesti([r1, c1], [r2, c2]) {
  const a = figuraNa(r1, c1).f, b = figuraNa(r2, c2)?.f;
  if (b) [b[1], b[2]] = [r1, c1];
  [a[1], a[2]] = [r2, c2];
}
function promijeniRub(rub, n) {
  const { karta } = sada.d;
  const okomito = rub === 'gore' || rub === 'dolje', naPocetku = rub === 'gore' || rub === 'lijevo';
  const sadaIma = okomito ? karta.length : karta[0].length;
  if (sadaIma + n < 1 || sadaIma + n > NAJVECA_KARTA) return obavijesti(`Karta može imati od 1 do ${NAJVECA_KARTA} redova i stupaca.`, true);
  izmijeni((d) => {
    const more = '.'.repeat(karta[0].length);
    if (okomito) d.karta = n > 0 ? (naPocetku ? [more, ...karta] : [...karta, more]) : naPocetku ? karta.slice(1) : karta.slice(0, -1);
    else d.karta = karta.map((x) => (n > 0 ? (naPocetku ? '.' + x : x + '.') : naPocetku ? x.slice(1) : x.slice(0, -1)));
    for (const x of d.narodi) {
      x.figure = x.figure.map((f) => { const g = [...f]; if (naPocetku) g[okomito ? 1 : 2] += n; return g; })
        .filter((f) => f[1] >= 1 && f[1] <= d.karta.length && f[2] >= 1 && f[2] <= d.karta[0].length);
    }
  });
}

// ---------- crtanje ----------

const svg = (tip, i) => `<svg viewBox="0 0 56 56" aria-hidden="true">${figuraSvg({ tip, igrac: i }, sada.narodi)}</svg>`;
const oznaka = (boja) => `<span class="boja" style="background:${boja}"></span>`;
const izvornaZaProvjeru = () => ({ narodi: sada.narodi });

function crtaj() {
  const { d } = sada;
  const losa = upozorenja(d), napadi = napadiNaKralja(d, izvornaZaProvjeru());
  const kopno = d.karta.join('').replaceAll('.', '').length, ukupno = d.karta.length * d.karta[0].length;

  $('popis').innerHTML = [...karte.values()].map((x) => {
    const stanje = [x.igra ? 'promijenjena' : 'izvorna', x.skica && 'ima skicu', promijenjena(x) && 'nespremljene izmjene'].filter(Boolean).join(', ');
    return `<li><button data-karta="${x.id}" aria-current="${x === sada}">${x.naziv}${promijenjena(x) ? ' *' : ''}<small>${x.igraca[0] === x.igraca[1] ? x.igraca[0] : x.igraca.join('-')} igrača, ${x.d.karta[0].length} × ${x.d.karta.length}</small><small>${stanje}</small></button></li>`;
  }).join('');

  $('brojaci').innerHTML = `<span>${sada.naziv}</span><span>Kopno: <b>${kopno}</b></span><span>More: <b>${ukupno - kopno}</b></span><span>Redova: <b>${d.karta.length}</b></span><span>Stupaca: <b>${d.karta[0].length}</b></span>`;
  $('ponisti').disabled = !sada.proslost.length;
  $('ponovi').disabled = !sada.buducnost.length;
  $('spremi').textContent = losa.length ? 'Spremi kao skicu' : 'Spremi';

  // ploča
  const sporna = new Set([...losa, ...napadi].flatMap((x) => x.polja.map(String)));
  const redova = d.karta.length, stupaca = d.karta[0].length, sredina = redova % 2 ? (redova + 1) / 2 : 0;
  const naPolju = new Map(d.narodi.flatMap((n, i) => n.figure.map((f) => [f[1] + ',' + f[2], { narod: i, f }])));
  const ploca = $('ploca');
  ploca.style.setProperty('--polje', `${Math.max(20, Math.min(44, Math.floor(($('sredina').clientWidth - 45) / stupaca)))}px`);
  ploca.style.gridTemplateColumns = `repeat(${stupaca}, auto)`;
  ploca.innerHTML = d.karta.map((red, r) => [...red].map((x, c) => {
    const kljuc = `${r + 1},${c + 1}`, p = naPolju.get(kljuc);
    return `<div data-r="${r + 1}" data-c="${c + 1}" class="${sporna.has(kljuc) ? 'sporno' : ''}${r + 1 === sredina ? ' put-sunca' : ''}" style="background:${BOJA_POLJA[x]}" title="red ${r + 1}, stupac ${c + 1}: ${IMENA_POLJA[x]}${p ? `, ${d.narodi[p.narod].ime} ${FIGURE[p.f[0]].ime}` : ''}">${p ? svg(p.f[0], p.narod) : ''}</div>`;
  }).join('')).join('');

  $('upozorenja').innerHTML = [...losa.map((x) => x.tekst), ...napadi.map((x) => x.tekst)].map((x) => `<li class="lose">${x}</li>`).join('') || '<li>Sve je u redu.</li>';

  // narodi i figure
  $('narodi').innerHTML = d.narodi.map((n, i) => {
    const j = jacina(n);
    return `<button data-narod="${i}" aria-pressed="${i === narod}">${oznaka(sada.narodi[i].boja)}${n.ime} <small class="${j === n.bodovi ? '' : 'lose'}">${j} / ${n.bodovi}</small></button>`;
  }).join('');
  const moj = d.narodi[narod];
  if (document.activeElement !== $('bodovi')) $('bodovi').value = moj.bodovi;
  $('figure').innerHTML = Object.entries(FIGURE).map(([tip, f]) => `<button data-alat="${tip}" title="${f.opis}">${svg(tip, narod)}<span>${f.ime}<br><small>vrijedi ${f.bodovi}<br>na ploči: ${moj.figure.filter((x) => x[0] === tip).length}</small></span></button>`).join('');
  $('polja').innerHTML = Object.entries(IMENA_POLJA).map(([x, ime]) => `<button data-alat="polje${x}"><span class="uzorak" style="background:${BOJA_POLJA[x]}"></span>${ime}</button>`).join('');
  for (const b of document.querySelectorAll('[data-alat]')) b.setAttribute('aria-pressed', b.dataset.alat === alat);

  // isprobavanje
  if (!sada.redoslijed.includes(zaIgru.narod)) zaIgru.narod = sada.redoslijed[0];
  zaIgru.broj = Math.min(sada.igraca[1], Math.max(sada.igraca[0], zaIgru.broj));
  $('narod').replaceChildren(...sada.redoslijed.map((ime) => new Option(ime, ime, false, ime === zaIgru.narod)));
  $('broj').replaceChildren(...Array.from({ length: sada.igraca[1] - sada.igraca[0] + 1 }, (_, i) => sada.igraca[0] + i).map((n) => new Option(n, n, false, n === zaIgru.broj)));
  $('isprobaj').disabled = losa.length > 0;
  $('isprobaj').title = losa.length ? 'Prvo ispravi upozorenja.' : '';
}

// ---------- miš ----------

let potez = null; // { vrsta: 'boja' | 'gumica' | 'figura' | 'nova', ... }

const poljeIspod = (e) => {
  const x = document.elementFromPoint(e.clientX, e.clientY)?.closest('#ploca > div');
  return x ? [Number(x.dataset.r), Number(x.dataset.c)] : null;
};
const element = ([r, c]) => $('ploca').querySelector(`[data-r="${r}"][data-c="${c}"]`);

function pokaziDuha(e, tip, i) {
  let duh = $('duh');
  if (!duh) {
    duh = Object.assign(document.createElement('div'), { id: 'duh', innerHTML: svg(tip, i) });
    document.body.append(duh);
  }
  duh.style.left = e.clientX + 'px';
  duh.style.top = e.clientY + 'px';
  document.querySelector('#ploca .iznad')?.classList.remove('iznad');
  const p = poljeIspod(e);
  if (p) element(p).classList.add('iznad');
}

// Bojanje ili brisanje preko jednog polja. Ploča se odmah vidi promijenjena.
function prijedji(p) {
  if (potez.vrsta === 'boja') {
    oboji(...p, alat.slice(5));
    element(p).style.background = BOJA_POLJA[alat.slice(5)];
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
  const prije = snimka(sada.d), ondje = figuraNa(...p);
  if (ondje && alat !== 'gumica') potez = { vrsta: 'figura', od: p, x: e.clientX, y: e.clientY, tip: ondje.f[0], narod: ondje.narod, prije };
  else if (alat === 'gumica' || jePolje(alat)) {
    potez = { vrsta: alat === 'gumica' ? 'gumica' : 'boja', zadnje: p, prije };
    prijedji(p);
  } else if (Object.hasOwn(FIGURE, alat)) izmijeni(() => postavi(alat, ...p));
};
$('ploca').oncontextmenu = (e) => e.preventDefault();

$('figure').onpointerdown = (e) => {
  const b = e.target.closest('[data-alat]');
  if (!b || e.button !== 0 || potez) return;
  potez = { vrsta: 'nova', tip: b.dataset.alat, narod, x: e.clientX, y: e.clientY, prije: snimka(sada.d) };
};

addEventListener('pointermove', (e) => {
  if (!potez) return;
  if (potez.vrsta === 'figura' || potez.vrsta === 'nova') {
    if (!potez.vuce && Math.hypot(e.clientX - potez.x, e.clientY - potez.y) < 5) return;
    potez.vuce = true;
    if (potez.od) element(potez.od).classList.add('nosim');
    return pokaziDuha(e, potez.tip, potez.narod);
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
    else if (jePolje(alat)) oboji(...x.od, alat.slice(5));
    else if (Object.hasOwn(FIGURE, alat)) postavi(alat, ...x.od);
    else narod = x.narod;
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

// ---------- gumbi ----------

document.querySelector('aside').onclick = (e) => {
  const b = e.target.closest('[data-alat], [data-narod]');
  if (!b) return;
  if (b.dataset.alat) alat = b.dataset.alat;
  else narod = Number(b.dataset.narod);
  crtaj();
};
$('popis').onclick = (e) => {
  const b = e.target.closest('[data-karta]');
  if (b) otvori(b.dataset.karta);
};
function otvori(id) {
  sada = karte.get(id);
  narod = 0;
  obavijesti('');
  crtaj();
}
for (const b of document.querySelectorAll('[data-rub]')) b.onclick = () => promijeniRub(b.dataset.rub, Number(b.dataset.n));
$('ponisti').onclick = ponisti;
$('ponovi').onclick = ponovi;
$('bodovi').onchange = () => {
  const n = Number($('bodovi').value);
  $('bodovi').blur();
  if (!Number.isInteger(n) || n < 1 || n > 200) { crtaj(); return obavijesti('Jačina mora biti cijeli broj od 1 do 200.', true); }
  izmijeni((d) => { d.narodi[narod].bodovi = n; });
};
$('narod').onchange = () => { zaIgru.narod = $('narod').value; };
$('broj').onchange = () => { zaIgru.broj = Number($('broj').value); };

const spremi = radnja(async () => {
  document.activeElement?.blur?.();
  const { id } = sada;
  const { vrsta, svjetovi } = await zovi('spremiSvijet', { svijet: sada.d });
  primi(svjetovi, id);
  sada = karte.get(sada.id);
  crtaj();
  if (vrsta === 'skica') return obavijesti(`Spremljeno kao skica. U igri ostaje ${sada.igra ? 'prijašnja' : 'izvorna'} verzija dok ne ispraviš upozorenja.`, true);
  const napad = napadiNaKralja(sada.d, izvornaZaProvjeru()).length ? ' Pazi: neki se kralj može uzeti u prvom krugu.' : '';
  obavijesti((vrsta === 'izvorna' ? 'U igri je opet izvorna karta.' : `Spremljeno u igru: igra/podaci/svjetovi/${id}.js`) + napad, !!napad);
});
$('spremi').onclick = spremi;

$('prijasnja').onclick = radnja(async () => {
  const { kopije } = await zovi('kopijeSvijeta', { id: sada.id });
  const verzije = [...kopije.map((k) => {
    const [dan, sat] = k.vrijeme.split('_');
    return [`${dan.split('-').reverse().map(Number).join('. ')}. u ${sat.replaceAll('-', ':')}, ${k.vrsta === 'igra' ? 'iz igre' : 'skica'}`, k.drzava];
  }), ['Izvorna karta', sada.izvorna]];
  const prozor = $('prozor');
  prozor.innerHTML = '<h2>Prijašnje verzije</h2><p class="tiho">Odabrana verzija se otvori u editoru. U igru ide tek kad je spremiš, a možeš je i poništiti.</p><ul></ul><button type="button">Zatvori</button>';
  prozor.querySelector(':scope > button').onclick = () => prozor.close();
  for (const [natpis, v] of verzije) {
    const b = Object.assign(document.createElement('button'), { textContent: natpis + (iste(v, sada.d) ? ' (ista kao sada)' : '') });
    b.onclick = () => {
      prozor.close();
      izmijeni((d) => Object.assign(d, kopija(v)));
      obavijesti('Vraćena je odabrana verzija. Klikni Spremi da je zadržiš.');
    };
    const li = document.createElement('li');
    li.append(b);
    prozor.querySelector('ul').append(li);
  }
  prozor.showModal();
});

$('isprobaj').onclick = radnja(async () => {
  const kartica = open('', '_blank'); // odmah, inače je preglednik blokira
  try {
    const { adresa } = await zovi('isprobajSvijet', { svijet: sada.d, ...zaIgru });
    if (!kartica) throw new Error('Preglednik je blokirao novu karticu. Dopusti skočne prozore za ovu stranicu.');
    kartica.location = adresa;
  } catch (e) {
    kartica?.close();
    throw e;
  }
});

// ---------- tipke i izlaz ----------

addEventListener('keydown', (e) => {
  if ($('prozor').open || potez) return;
  const tipka = e.key.toLowerCase();
  if (e.key === 'Escape') { alat = 'ruka'; return crtaj(); }
  if (!e.ctrlKey && !e.metaKey) return;
  if (tipka === 's') { e.preventDefault(); return void spremi(); }
  if (e.target.matches('input')) return; // u polju za upis vrijedi obično poništavanje
  if (tipka === 'z' && !e.shiftKey) { e.preventDefault(); ponisti(); }
  if (tipka === 'y' || (tipka === 'z' && e.shiftKey)) { e.preventDefault(); ponovi(); }
});
addEventListener('beforeunload', (e) => { if ([...karte.values()].some(promijenjena)) e.preventDefault(); });
addEventListener('resize', () => sada && !potez && crtaj());

radnja(async () => {
  primi((await zovi('svjetovi')).svjetovi);
  otvori(karte.keys().next().value);
})();
