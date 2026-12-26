// Igra na jednom uređaju: igrači si dodaju uređaj ili igraju protiv računala.
import { KARTE, postavaZa, sastavi, NAJMANJE_IGRACA, NAJVISE_IGRACA } from '../igra/podaci/karte.js';
import { novaIgra, odigrajKrug, odaberiPromociju, nazivPolja, SEKUNDI_PO_KRUGU, VERZIJA_PRAVILA } from '../igra/pravila.js';
import { potezRacunala } from '../igra/zajednicko.js';
import { $, igra, postaviPlocu, crtajFigure, crtajPanel, poruka, gumbi, prozor, pitajPromociju, pokreniSat, zaustaviSat, biraj, prekiniBiranje, pokaziVojsku, prikaziKrug, narod, nazivFigure, tekstKraja, mojIgrac } from './prikaz.js';

const SPREMISTE = 'sah-svijeta';
let ljudi = []; // ljudi[i] === true ako igrača vodi čovjek
let saSatom = true;
let potezi = {};
let partija = 0; // raste s novom partijom, da stara stane

function spremi() {
  try {
    localStorage.setItem(SPREMISTE, JSON.stringify({ s: igra.s, narodi: igra.opis.indeksi, ljudi, saSatom, zapis: igra.zapis, potezi }));
  } catch { /* bez spremanja igra i dalje radi */ }
}

export function procitajSpremljeno() {
  try {
    const x = JSON.parse(localStorage.getItem(SPREMISTE));
    return x?.s?.verzija === VERZIJA_PRAVILA && KARTE[x.s.karta] ? x : null;
  } catch { return null; }
}

export function prekiniLokalno() {
  partija++;
  prekiniBiranje();
  zaustaviSat();
  localStorage.removeItem(SPREMISTE);
}

function pocni(uIzbornik) {
  igra.imena = [];
  igra.gotovi = [];
  mojIgrac.i = null;
  postaviPlocu();
  spremi();
  igraj(uIzbornik);
}

export function nastaviLokalno(x, uIzbornik) {
  ({ ljudi, saSatom, potezi } = x);
  igra.s = x.s;
  igra.zapis = x.zapis;
  igra.opis = sastavi(x.s.karta, x.narodi);
  pocni(uIzbornik);
}

// Vraća false ako se igrač predomislio.
export async function novaLokalna(uIzbornik) {
  let broj = 2;
  const nacrt = () => `<h2>Na ovom uređaju</h2>
    <label>Broj igrača <select id="broj">${Array.from({ length: NAJVISE_IGRACA - NAJMANJE_IGRACA + 1 }, (_, i) => i + NAJMANJE_IGRACA).map((n) => `<option${n === broj ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <p class="tiho">Karta: ${postavaZa(broj).naziv}</p>
    ${postavaZa(broj).narodi.map((n, i) => `<label><span><span class="boja" style="background:${n.boja}"></span>${n.ime}</span><select data-igrac="${i}"><option value="1">Čovjek</option><option value=""${i ? ' selected' : ''}>Računalo</option></select></label>`).join('')}
    <label>Sat od ${SEKUNDI_PO_KRUGU} sekundi <input type="checkbox" id="sa-satom" checked></label>
    <button class="glavni" data-vrijednost="ok">Počni igru</button><button class="sirok" data-vrijednost="">Natrag</button>`;
  const d = $('prozor');
  const odgovor = prozor(nacrt());
  d.onchange = (e) => {
    if (e.target.id !== 'broj') return;
    broj = Number(e.target.value);
    d.innerHTML = nacrt();
  };
  if (!(await odgovor)) return false;
  ljudi = [...d.querySelectorAll('[data-igrac]')].map((x) => !!x.value);
  saSatom = d.querySelector('#sa-satom').checked;
  const opis = postavaZa(broj);
  igra.opis = opis;
  igra.s = novaIgra({ karta: opis.karta, igraci: opis.narodi, figure: opis.razmjestaj });
  igra.zapis = [];
  potezi = {};
  pocni(uIzbornik);
  return true;
}

async function igraj(uIzbornik) {
  const moja = ++partija;
  const prekinuto = () => moja !== partija;
  while (!igra.s.kraj) {
    crtajFigure(igra.s);
    crtajPanel();
    const zivi = igra.s.igraci.flatMap((x, i) => (x.ziv ? [i] : []));
    const biraju = zivi.filter((i) => ljudi[i]);
    if (igra.s.promocija === null) {
      for (const i of biraju) {
        if (i in potezi) continue;
        if (biraju.length > 1) {
          poruka('');
          await prozor(`<h2>${narod(i)}</h2><p>Predaj uređaj ovom igraču. Ostali ne gledaju.</p><button class="glavni" data-vrijednost="ok">Spreman sam</button>`);
          if (prekinuto()) return;
        }
        if (innerWidth <= 760) pokaziVojsku(i);
        const izbor = biraj(i);
        if (saSatom) pokreniSat(SEKUNDI_PO_KRUGU * 1000, prekiniBiranje, true);
        const p = await izbor;
        if (prekinuto()) return;
        zaustaviSat();
        potezi[i] = p ?? null;
        spremi();
      }
      for (const i of zivi) if (!ljudi[i]) potezi[i] = potezRacunala(igra.s, i);
      const prije = igra.s;
      const rezultat = odigrajKrug(prije, potezi);
      igra.s = rezultat.stanje;
      potezi = {};
      spremi();
      await prikaziKrug(prije, rezultat.dogadaji, prekinuto);
      if (prekinuto()) return;
    }
    if (igra.s.promocija !== null) {
      const p = igra.s.figure.find((f) => f.id === igra.s.promocija);
      const tip = ljudi[p.igrac] ? await pitajPromociju() : 'D';
      if (prekinuto()) return;
      igra.s = odaberiPromociju(igra.s, p.igrac, tip);
      igra.zapis.push(`${narod(p.igrac)}: pješak na ${nazivPolja(igra.s, p)} postaje ${nazivFigure(tip)}`);
      spremi();
    }
  }
  crtajFigure(igra.s);
  crtajPanel();
  localStorage.removeItem(SPREMISTE);
  poruka(tekstKraja());
  gumbi(['Nova igra', uIzbornik, true]);
}
