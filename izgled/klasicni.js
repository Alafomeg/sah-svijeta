// Classic Chess na jednom uređaju: izbor vremena i boja, ploča i satovi. Pravila su u igra/sah.js.
import { novaPartija, dopusteni, poljaPremovea, ostvariPremove, odigraj, potezRacunala, istekloVrijeme, predaja, uSahu, nazivPolja, VERZIJA_SAHA, P, S, L, T, D, K } from '../igra/sah.js';
import { $, cekaj, prozor, zatvoriProzor, poruka, gumbi, zaustaviSat, nazivFigure } from './prikaz.js';
import { SIMBOLI } from './simboli.js';
import { BOJE_SAHA } from './tema-ploce.js';
import { zvukPoteza } from './zvuk.js';
import { izborVremena, pripremiIzborVremena, natpisSata, cekanjeRacunala } from './vrijeme.js';
import { ZADANO_VRIJEME } from '../igra/vremena.js';
import { t, prevedi } from './jezik.js';

const SPREMISTE = 'sah-svijeta-klasicni';
const SPREMISTE_BOJA = 'sah-svijeta-boje-saha';
const TIP = { [P]: 'P', [S]: 'S', [L]: 'L', [T]: 'T', [D]: 'D', [K]: 'K' };
const RAZMISLJANJE = 350; // najviše milisekundi za računanje poteza

let x = null; // partija: { s, vrijeme: [sekundi, dodatak], ostalo: { 1: ms, '-1': ms }, racunalo: 1, -1 ili 0, dolje: 1 ili -1 }
let odabrano = null;
let premove = null; // { od, na }: potez najavljen dok računalo razmišlja
let zadnjiOtkucaj = 0;
let sat = null;
let partija = 0; // raste s novom partijom, da stara stane
let uIzbornik = () => {};

// ---------- spremanje ----------

function spremi() {
  if (!x || x.s.kraj) return;
  try { localStorage.setItem(SPREMISTE, JSON.stringify(x)); } catch { /* bez spremanja igra i dalje radi */ }
}
addEventListener('pagehide', spremi); // dok je igra zatvorena, satovi stoje

export function procitajKlasicni() {
  try {
    const y = JSON.parse(localStorage.getItem(SPREMISTE));
    return y?.s?.verzija === VERZIJA_SAHA ? y : null;
  } catch { return null; }
}
export function prekiniKlasicni() {
  partija++;
  clearInterval(sat);
  x = null;
  localStorage.removeItem(SPREMISTE);
}

// ---------- boje ploče ----------

const valjanaBoja = (b) => /^#[0-9a-f]{6}$/i.test(b);
let boje = BOJE_SAHA[0].boje;
try {
  const y = JSON.parse(localStorage.getItem(SPREMISTE_BOJA));
  if (Array.isArray(y) && y.length === 2 && y.every(valjanaBoja)) boje = y;
} catch { /* ostaju zadane */ }

function postaviBoje(nove) {
  boje = nove;
  $('igra').style.setProperty('--svijetlo-polje', boje[0]);
  $('igra').style.setProperty('--tamno-polje', boje[1]);
  try { localStorage.setItem(SPREMISTE_BOJA, JSON.stringify(boje)); } catch { /* izbor vrijedi do zatvaranja */ }
}

const uzorak = ([a, b]) => `background:conic-gradient(${b} 25%, ${a} 0 50%, ${b} 0 75%, ${a} 0)`;
const izborBoja = () => `<div class="boje-ploce" role="group" aria-label="${t`Boja ploče`}">${BOJE_SAHA.map((y, i) => `<button type="button" data-boje="${i}" aria-pressed="${y.boje.join() === boje.join()}" aria-label="${prevedi(y.ime)}" title="${prevedi(y.ime)}"><span style="${uzorak(y.boje)}"></span></button>`).join('')}</div>
  <div class="vlastite-boje"><label>${t`Svijetla polja`} <input type="color" data-boja="0" value="${boje[0]}"></label><label>${t`Tamna polja`} <input type="color" data-boja="1" value="${boje[1]}"></label></div>`;

// Isti izbor radi u prozoru prije partije i pokraj ploče.
function pripremiIzborBoja(mjesto) {
  const osvjezi = () => {
    for (const b of mjesto.querySelectorAll('[data-boje]')) b.setAttribute('aria-pressed', BOJE_SAHA[b.dataset.boje].boje.join() === boje.join());
    for (const b of mjesto.querySelectorAll('[data-boja]')) b.value = boje[b.dataset.boja];
  };
  for (const b of mjesto.querySelectorAll('[data-boje]')) b.onclick = () => { postaviBoje(BOJE_SAHA[b.dataset.boje].boje); osvjezi(); };
  for (const b of mjesto.querySelectorAll('[data-boja]')) b.oninput = () => { postaviBoje(boje.map((y, i) => (i === Number(b.dataset.boja) ? b.value : y))); osvjezi(); };
}

// ---------- prije partije ----------

// Vraća false ako se igrač predomislio.
export async function novaKlasicna(natrag) {
  const izbor = { vrijeme: ZADANO_VRIJEME, protivnik: 'racunalo', boja: 'zdrijeb' };
  const opcija = (v, natpis, odabrana) => `<option value="${v}"${v === odabrana ? ' selected' : ''}>${natpis}</option>`;
  const odgovor = prozor(`<h2>Classic Chess</h2>
    <label>${t`Protivnik`} <select id="protivnik">${opcija('racunalo', t`Računalo`, izbor.protivnik)}${opcija('covjek', t`Čovjek na ovom uređaju`, izbor.protivnik)}</select></label>
    <label id="moja-boja">${t`Tvoje figure`} <select id="boja-figura">${opcija('zdrijeb', t`Slučajno`, izbor.boja)}${opcija('1', t`Bijele`, izbor.boja)}${opcija('-1', t`Crne`, izbor.boja)}</select></label>
    ${izborVremena(izbor.vrijeme)}
    <h3>${t`Boja ploče`}</h3>${izborBoja()}
    <div class="dno"><button class="glavni" data-vrijednost="ok">${t`Počni igru`}</button><button class="sirok" data-vrijednost="">${t`Natrag`}</button></div>`);
  const d = $('prozor');
  d.scrollTop = 0;
  pripremiIzborBoja(d);
  pripremiIzborVremena(d, (v) => { izbor.vrijeme = v; });
  d.onchange = (e) => {
    if (e.target.id === 'protivnik') izbor.protivnik = e.target.value;
    if (e.target.id === 'boja-figura') izbor.boja = e.target.value;
    d.querySelector('#moja-boja').hidden = izbor.protivnik !== 'racunalo';
  };
  if (!(await odgovor)) return false;
  const protivRacunala = izbor.protivnik === 'racunalo';
  const moja = !protivRacunala ? 1 : izbor.boja === 'zdrijeb' ? (Math.random() < 0.5 ? 1 : -1) : Number(izbor.boja);
  const ms = izbor.vrijeme[0] * 1000;
  nastaviKlasicni({ s: novaPartija(), vrijeme: izbor.vrijeme, ostalo: { 1: ms, '-1': ms }, racunalo: protivRacunala ? -moja : 0, dolje: moja }, natrag);
  return true;
}

export function nastaviKlasicni(spremljeno, natrag) {
  x = spremljeno;
  uIzbornik = natrag;
  odabrano = premove = null;
  const moja = ++partija;
  zaustaviSat();
  $('pocetna').hidden = true;
  $('igra').hidden = false;
  $('igra').dataset.nacin = 'sah';
  postaviBoje(boje);
  const naslov = $('zapis').previousElementSibling;
  naslov.dataset.tekst = 'Potezi';
  naslov.textContent = t`Potezi`;
  $('sah').innerHTML = `${traka(-x.dolje)}<div id="polja"></div>${traka(x.dolje)}`;
  $('izbor-boja').innerHTML = izborBoja();
  pripremiIzborBoja($('izbor-boja'));
  crtaj();
  zadnjiOtkucaj = performance.now();
  clearInterval(sat);
  sat = setInterval(otkucaj, 100);
  spremi();
  racunaloIgra(moja);
}

// ---------- satovi ----------

const imeBoje = (boja) => (boja === 1 ? t`Bijeli` : t`Crni`);
const traka = (boja) => `<div class="igrac-saha" data-strana="${boja}"><span class="kruzic ${boja === 1 ? 'bijela' : 'crna'}"></span><span>${imeBoje(boja)}${x.racunalo === boja ? ` <span class="tiho">(${t`Računalo`})</span>` : ''}</span><span class="sat-saha" role="timer"></span></div>`;

function crtajSatove() {
  for (const el of $('sah').querySelectorAll('.igrac-saha')) {
    const boja = Number(el.dataset.strana);
    const natpis = el.querySelector('.sat-saha');
    natpis.textContent = natpisSata(x.ostalo[boja]);
    natpis.classList.toggle('malo', x.ostalo[boja] < 10000);
    el.classList.toggle('na-potezu', !x.s.kraj && x.s.red === boja);
  }
}
// Skida proteklo vrijeme igraču na potezu. Vraća false ako mu je isteklo.
function protekni() {
  const sada = performance.now();
  x.ostalo[x.s.red] = Math.max(0, x.ostalo[x.s.red] - (sada - zadnjiOtkucaj));
  zadnjiOtkucaj = sada;
  return x.ostalo[x.s.red] > 0;
}
function otkucaj() {
  if (!x || x.s.kraj) return;
  if (!protekni()) zavrsi(istekloVrijeme(x.s, x.s.red));
  else crtajSatove();
}

// ---------- ploča ----------

const figura = (f) => `<svg viewBox="0 0 48 48" class="figura-saha ${f > 0 ? 'bijela' : 'crna'}" aria-hidden="true"><g class="simbol">${SIMBOLI[TIP[Math.abs(f)]]}</g></svg>`;

function crtaj() {
  const { s } = x;
  const cekam = !s.kraj && s.red === x.racunalo;
  const ciljevi = odabrano === null ? [] : cekam ? poljaPremovea(s, odabrano) : dopusteni(s).filter((p) => p.od === odabrano).map((p) => p.na);
  const kraljUSahu = uSahu(s) ? s.ploca.indexOf(K * s.red) : -1;
  // Gumbi polja ostaju isti cijelu partiju, da se dodir ne izgubi ako računalo baš tada povuče.
  if (!$('polja').children.length) $('polja').innerHTML = '<button></button>'.repeat(64);
  [...$('polja').children].forEach((b, k) => {
    const i = x.dolje === 1 ? k : 63 - k;
    const f = s.ploca[i];
    const naziv = nazivPolja(i);
    const klase = [((i >> 3) + i) % 2 ? 'tamno' : 'svijetlo', i === odabrano && 'odabrano-polje', ciljevi.includes(i) && (f ? 'moze-uzeti' : 'moze-stati'), s.zadnji && (i === s.zadnji.od || i === s.zadnji.na) && 'zadnji-potez', i === kraljUSahu && 'u-sahu', premove && (i === premove.od || i === premove.na) && 'premove'].filter(Boolean).join(' ');
    b.className = klase;
    b.dataset.polje = i;
    b.setAttribute('aria-label', naziv + (f ? `, ${imeBoje(Math.sign(f))}: ${nazivFigure(TIP[Math.abs(f)])}` : ''));
    b.innerHTML = `${f ? figura(f) : ''}${k % 8 === 0 ? `<i class="red-polja">${naziv[1]}</i>` : ''}${k > 55 ? `<i class="stupac-polja">${naziv[0]}</i>` : ''}`;
  });
  $('krug').textContent = t`Potez ${Math.floor(s.zapis.length / 2) + 1}`;
  // Slova figura u zapisu ovise o jeziku: S L T D K ili N B R Q K.
  const slova = t`SLTDK`;
  const zapis = s.zapis.map((z) => z.replace(/[SLTDK]/g, (y) => slova['SLTDK'.indexOf(y)]));
  $('zapis').innerHTML = zapis.length
    ? Array.from({ length: Math.ceil(zapis.length / 2) }, (_, i) => `<li>${i + 1}. ${zapis[2 * i]} ${zapis[2 * i + 1] ?? ''}</li>`).reverse().join('')
    : `<li class="tiho">${t`Još nema poteza.`}</li>`;
  crtajSatove();
  if (s.kraj) {
    const razlozi = { mat: t`Šah-mat`, pat: t`Pat: nema dopuštenog poteza`, vrijeme: t`Isteklo je vrijeme`, predaja: t`Predaja`, ponavljanje: t`Isti položaj tri puta`, pedeset: t`50 poteza bez uzimanja i pomaka pješaka`, figure: t`Premalo figura za mat` };
    poruka(s.kraj.pobjednik ? t`Pobjednik: ${imeBoje(s.kraj.pobjednik)}` : t`Neriješeno`, razlozi[s.kraj.razlog]);
    gumbi([t`Nova igra`, uIzbornik, true]);
  } else {
    poruka(t`Na potezu: ${imeBoje(s.red)}` + (kraljUSahu >= 0 ? ` <strong>${t`Šah!`}</strong>` : ''), premove ? t`Premove: ${nazivPolja(premove.od)} → ${nazivPolja(premove.na)}. Dodirni ploču za poništavanje.` : cekam ? t`Računalo razmišlja… Možeš unaprijed odabrati svoj potez.` : t`Dodirni figuru, pa polje.`);
    gumbi([t`Predaj partiju`, predajPartiju]);
  }
}

function zavrsi(s) {
  x.s = s;
  odabrano = premove = null;
  clearInterval(sat);
  localStorage.removeItem(SPREMISTE);
  if ($('prozor').open) zatvoriProzor();
  crtaj();
}

function povuci(potez) {
  if (!protekni()) return zavrsi(istekloVrijeme(x.s, x.s.red));
  const igrao = x.s.red;
  const uzima = x.s.ploca.filter(Boolean).length;
  const s = odigraj(x.s, potez);
  zvukPoteza(s.ploca.filter(Boolean).length < uzima);
  // Figura odabrana dok je računalo razmišljalo ostaje odabrana, ako je još na ploči.
  if (igrao !== x.racunalo || s.ploca[odabrano] * s.red <= 0) odabrano = null;
  if (s.kraj) return zavrsi(s);
  x.ostalo[igrao] += x.vrijeme[1] * 1000;
  x.s = s;
  spremi();
  if (premove && igrao === x.racunalo) {
    const najavljen = ostvariPremove(s, premove);
    premove = odabrano = null;
    if (najavljen) return povuci(najavljen);
  }
  crtaj();
  racunaloIgra(partija);
}

async function racunaloIgra(moja) {
  if (x.s.kraj || x.s.red !== x.racunalo) return;
  const ostalo = x.ostalo[x.racunalo];
  await cekaj(50); // da se prvo nacrta zadnji potez
  if (moja !== partija || x.s.kraj) return;
  const potez = potezRacunala(x.s, Math.min(RAZMISLJANJE, ostalo / 40));
  await cekaj(cekanjeRacunala(ostalo));
  if (moja !== partija || x.s.kraj) return;
  povuci(potez);
}

$('sah').onclick = async (e) => {
  const b = e.target.closest('[data-polje]');
  if (!b || !x || x.s.kraj) return;
  const i = Number(b.dataset.polje);
  if (x.s.red === x.racunalo) { // potez unaprijed
    if (premove) premove = odabrano = null; // svaki dodir poništava najavljeni
    else if (odabrano !== null && poljaPremovea(x.s, odabrano).includes(i)) {
      premove = { od: odabrano, na: i };
      odabrano = null;
    } else odabrano = x.s.ploca[i] * -x.racunalo > 0 && i !== odabrano ? i : null;
    return crtaj();
  }
  const moguci = odabrano === null ? [] : dopusteni(x.s).filter((p) => p.od === odabrano && p.na === i);
  if (moguci.length === 1) return povuci(moguci[0]);
  if (moguci.length) { // promocija
    const moja = partija;
    const stanje = x.s;
    const prom = await prozor(`<h2>${t`Promocija`}</h2><div class="promocije">${moguci.map((p) => `<button data-vrijednost="${p.prom}">${figura(p.prom * x.s.red)}${nazivFigure(TIP[p.prom])}</button>`).join('')}</div>`, true);
    if (prom && moja === partija && x.s === stanje) povuci(moguci.find((p) => p.prom === Number(prom)));
    return;
  }
  odabrano = x.s.ploca[i] * x.s.red > 0 && i !== odabrano ? i : null;
  crtaj();
};

async function predajPartiju() {
  const moja = partija;
  // Protiv računala predaje čovjek, a inače onaj tko je na potezu.
  const boja = x.racunalo ? -x.racunalo : x.s.red;
  const da = await prozor(`<h2>${t`Predati partiju?`}</h2><p>${t`Gubi: ${imeBoje(boja)}`}</p><button class="glavni" data-vrijednost="da">${t`Predaj partiju`}</button><button class="sirok" data-vrijednost="">${t`Nastavi igrati`}</button>`, true);
  if (da && moja === partija && !x.s.kraj) zavrsi(predaja(x.s, boja));
}
