// Nation War na jednom uređaju: izbor država i partija naizmjence, protiv čovjeka ili računala.
import { DRZAVE } from '../igra/podaci/drzave.js';
import { novaNation, odigrajPotez, promoviraj, istekloVrijemeNation, poljaPremoveaNation, potezRacunalaNation, spojiDrzave, PROMOCIJA_RACUNALA, VERZIJA_NATION } from '../igra/nationwar.js';
import { nazivPolja, greskaPoteza } from '../igra/pravila.js';
import { ZADANO_VRIJEME } from '../igra/vremena.js';
import { izborVremena, pripremiIzborVremena, natpisSata, cekanjeRacunala } from './vrijeme.js';
import { $, igra, cekaj, postaviPlocu, crtajFigure, crtajPanel, poruka, gumbi, prozor, pitajPromociju, zaustaviSat, biraj, prekiniBiranje, dopustiNajavu, uzmiNajavu, prikaziNajavu, zatvoriProzor, pokaziVojsku, prikaziKrug, narod, nazivFigure, tekstKraja, mojIgrac } from './prikaz.js';
import { t, prevedi } from './jezik.js';

const SPREMISTE = 'sah-svijeta-nation';
const NAJVISE_ZAPISA = 12;
let racunalo = true; // vodi li računalo drugog igrača
let partija = 0; // raste s novom partijom, da stara stane
let uTijeku = false;
let vrijeme = null; // [sekundi, dodatak], ili null u partiji spremljenoj dok satova još nije bilo
let ostalo = [0, 0]; // milisekundi za svakog igrača
let tece = null; // čiji sat teče i kad je zadnji put pogledan: { igrac, od }
let otkucavanje = null;

function spremi() {
  try { localStorage.setItem(SPREMISTE, JSON.stringify({ s: igra.s, racunalo, zapis: igra.zapis, vrijeme, ostalo })); } catch { /* bez spremanja igra i dalje radi */ }
}
// Dok je igra zatvorena, satovi stoje.
addEventListener('pagehide', () => {
  if (!uTijeku || igra.s.kraj) return;
  protekni();
  spremi();
});
export function procitajNation() {
  try {
    const x = JSON.parse(localStorage.getItem(SPREMISTE));
    if (x?.s?.verzija !== VERZIJA_NATION || !x.s.igraci.every((i) => DRZAVE[i.drzava])) return null;
    // Ako je karta u međuvremenu promijenjena u editoru, stara partija više ne odgovara ploči.
    return String(spojiDrzave(...x.s.igraci.map((i) => i.drzava)).teren) === String(x.s.teren) ? x : null;
  } catch { return null; }
}
export function prekiniNation() {
  partija++;
  ugasi();
  prekiniBiranje();
  localStorage.removeItem(SPREMISTE);
}

// ---------- satovi ----------

function protekni() {
  if (!tece) return;
  const sada = performance.now();
  ostalo[tece.igrac] = Math.max(0, ostalo[tece.igrac] - (sada - tece.od));
  tece.od = sada;
}
function crtajSatove() {
  $('satovi').hidden = !vrijeme || !uTijeku && !igra.s?.kraj;
  if (!vrijeme) return;
  $('satovi').innerHTML = [0, 1].map((i) => `<div class="igrac-saha${!igra.s.kraj && igra.s.naPotezu === i ? ' na-potezu' : ''}"><span>${narod(i)}</span><span class="sat-saha${ostalo[i] < 10000 ? ' malo' : ''}" role="timer">${natpisSata(ostalo[i])}</span></div>`).join('');
}
// Sat teče dok igrač bira, a stoji dok se potez prikazuje.
function pokreniSatIgraca(i) {
  if (vrijeme) tece = { igrac: i, od: performance.now() };
  crtajSatove();
}
function zaustaviSatIgraca() {
  protekni();
  tece = null;
}
function ugasi() {
  uTijeku = false;
  tece = null;
  clearInterval(otkucavanje);
  uzmiNajavu();
  $('satovi').hidden = true;
}

// ---------- partija ----------

function pocni(uIzbornik) {
  const { s } = igra;
  const karta = spojiDrzave(...s.igraci.map((x) => x.drzava));
  igra.opis = {
    naizmjence: true,
    karta: { ...karta, kontinent: (r, c) => (karta.vlasnik[r][c] === 'L' ? 'lijevaDrzava' : 'desnaDrzava') },
    narodi: s.igraci.map((x) => DRZAVE[x.drzava]),
  };
  igra.imena = ['', racunalo ? t`Računalo` : ''];
  igra.gotovi = [];
  mojIgrac.i = racunalo ? 0 : null;
  zaustaviSat();
  postaviPlocu();
  uTijeku = true;
  clearInterval(otkucavanje);
  otkucavanje = setInterval(() => {
    if (!tece) return;
    protekni();
    if (ostalo[tece.igrac]) crtajSatove();
    else isteklo(uIzbornik);
  }, 100);
  spremi();
  igraj(uIzbornik);
}

export function nastaviNation(x, uIzbornik) {
  igra.s = x.s;
  igra.zapis = x.zapis;
  racunalo = x.racunalo;
  vrijeme = x.vrijeme ?? null;
  ostalo = x.ostalo ?? [0, 0];
  pocni(uIzbornik);
}

// Vraća false ako se igrač predomislio.
export async function novaNationPartija(uIzbornik) {
  const izbor = [...new Set(['hrvatska', 'italija', ...Object.keys(DRZAVE)])].filter((id) => DRZAVE[id]).slice(0, 2);
  let protivRacunala = true;
  let odabranoVrijeme = ZADANO_VRIJEME;
  const popis = Object.values(DRZAVE).map((d) => [d.id, prevedi(d.ime)]).sort((a, b) => a[1].localeCompare(b[1]));
  const vojska = (id) => Object.entries(DRZAVE[id].vojska).map(([tip, n]) => `${n} × ${nazivFigure(tip)}`).join(', ');
  // Država koju je odabrao drugi igrač ne može se odabrati.
  const biranje = (i, natpis) => `<label><span><span class="boja" style="background:${DRZAVE[izbor[i]].boja}"></span>${natpis}</span><select data-drzava-igraca="${i}">${popis.map(([id, ime]) => `<option value="${id}"${id === izbor[i] ? ' selected' : ''}${id === izbor[1 - i] ? ' disabled' : ''}>${ime}</option>`).join('')}</select></label>
    <p class="tiho">${vojska(izbor[i])}</p>`;
  const nacrt = () => `<h2>Nation War</h2>
    <p>${t`Igrate naizmjence. Pobjeđuje onaj tko uzme protivničkog kralja.`}</p>
    <label>${t`Protivnik`} <select id="protivnik"><option value="racunalo"${protivRacunala ? ' selected' : ''}>${t`Računalo`}</option><option value="covjek"${protivRacunala ? '' : ' selected'}>${t`Čovjek na ovom uređaju`}</option></select></label>
    ${biranje(0, protivRacunala ? t`Tvoja država` : t`Prvi igrač`)}
    ${biranje(1, protivRacunala ? t`Računalo` : t`Drugi igrač`)}
    <p class="tiho">${t`Tko počinje, odlučuje ždrijeb.`}</p>
    ${izborVremena(odabranoVrijeme)}
    <div class="dno"><button class="glavni" data-vrijednost="ok">${t`Počni igru`}</button><button class="sirok" data-vrijednost="">${t`Natrag`}</button></div>`;
  const d = $('prozor');
  const odgovor = prozor(nacrt());
  const pripremi = () => pripremiIzborVremena(d, (v) => { odabranoVrijeme = v; });
  d.scrollTop = 0;
  pripremi();
  d.onchange = (e) => {
    const i = e.target.dataset.drzavaIgraca;
    if (i) izbor[i] = e.target.value;
    else protivRacunala = e.target.value === 'racunalo';
    const fokus = i ? `[data-drzava-igraca="${i}"]` : '#protivnik';
    const mjesto = d.scrollTop;
    d.innerHTML = nacrt();
    d.scrollTop = mjesto;
    pripremi();
    d.querySelector(fokus).focus();
  };
  if (!(await odgovor)) return false;
  racunalo = protivRacunala;
  igra.s = novaNation(izbor, Math.random() < 0.5 ? 0 : 1);
  igra.zapis = [];
  vrijeme = odabranoVrijeme;
  ostalo = [vrijeme[0] * 1000, vrijeme[0] * 1000];
  pocni(uIzbornik);
  if (innerWidth <= 760) pokaziVojsku(racunalo ? 0 : igra.s.naPotezu);
  return true;
}

// Dok je računalo na potezu, igrač smije najaviti svoj.
function mozdaDopustiNajavu() {
  if (racunalo && igra.s.naPotezu === 1 && igra.s.promocija === null && !igra.s.kraj) dopustiNajavu(0, (f) => poljaPremoveaNation(igra.s, f));
}

async function igraj(uIzbornik) {
  const moja = ++partija;
  const prekinuto = () => moja !== partija;
  let najavljeno = { potez: null, figura: null };
  while (!igra.s.kraj) {
    crtajFigure(igra.s);
    crtajPanel();
    const i = igra.s.naPotezu;
    const vodiRacunalo = racunalo && i === 1;
    let bezPitanja = vodiRacunalo; // računalo i premove uvijek uzimaju damu
    if (igra.s.promocija === null) {
      let potez;
      pokreniSatIgraca(i);
      if (vodiRacunalo) {
        mozdaDopustiNajavu();
        gumbi();
        prikaziNajavu();
        await cekaj(50); // da se prvo nacrta zadnji potez
        if (prekinuto()) return;
        potez = potezRacunalaNation(igra.s);
        await cekaj(cekanjeRacunala(vrijeme ? ostalo[i] : Infinity));
        if (prekinuto()) return;
        najavljeno = uzmiNajavu();
      } else {
        const premove = najavljeno.potez;
        if (premove && !greskaPoteza(igra.s, i, premove)) {
          potez = premove;
          bezPitanja = true;
        } else {
          const ostala = !premove && igra.s.figure.some((f) => f.id === najavljeno.figura) ? najavljeno.figura : null;
          potez = await biraj(i, ostala);
        }
        najavljeno = { potez: null, figura: null };
      }
      if (prekinuto()) return;
      zaustaviSatIgraca();
      if (vrijeme && !ostalo[i]) return isteklo(uIzbornik);
      const prije = igra.s;
      const stariZapis = igra.zapis;
      const rezultat = odigrajPotez(prije, potez ?? null);
      igra.s = rezultat.stanje;
      if (vrijeme && igra.s.promocija === null) ostalo[i] += vrijeme[1] * 1000;
      crtajSatove();
      mozdaDopustiNajavu();
      await prikaziKrug(prije, rezultat.dogadaji, prekinuto);
      if (prekinuto()) return;
      igra.zapis = [...igra.zapis, ...stariZapis].slice(0, NAJVISE_ZAPISA); // najnoviji je prvi
      if (!igra.s.kraj) spremi();
    }
    if (igra.s.promocija !== null) {
      const p = igra.s.figure.find((f) => f.id === igra.s.promocija);
      let tip = PROMOCIJA_RACUNALA;
      if (!bezPitanja) {
        pokreniSatIgraca(i);
        tip = await pitajPromociju();
        if (prekinuto()) return;
        zaustaviSatIgraca();
        if (vrijeme && !ostalo[i]) return isteklo(uIzbornik);
      }
      igra.s = promoviraj(igra.s, tip);
      if (vrijeme) ostalo[i] += vrijeme[1] * 1000;
      igra.zapis.unshift(t`${narod(p.igrac)}: pješak na ${nazivPolja(igra.s, p)} postaje ${nazivFigure(tip)}`);
      if (!igra.s.kraj) spremi();
    }
  }
  zavrsi(uIzbornik);
}

function isteklo(uIzbornik) {
  partija++; // zaustavlja petlju u igraj()
  prekiniBiranje();
  if ($('prozor').open) zatvoriProzor();
  igra.s = istekloVrijemeNation(igra.s);
  zavrsi(uIzbornik);
}

function zavrsi(uIzbornik) {
  ugasi();
  crtajFigure(igra.s);
  crtajPanel();
  crtajSatove();
  localStorage.removeItem(SPREMISTE);
  poruka(tekstKraja(), igra.s.kraj.vrijeme ? t`Isteklo je vrijeme` : '');
  gumbi([t`Nova igra`, uIzbornik, true]);
}
