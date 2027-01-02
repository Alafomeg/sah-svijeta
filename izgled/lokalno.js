// Igra na jednom uređaju: igrači si dodaju uređaj ili igraju protiv računala.
import { KARTE, VRSTE_KARTE, vrsteZa, kartaZa, postavaZa, sastavi, NAJMANJE_IGRACA, NAJVISE_IGRACA } from '../igra/podaci/karte.js';
import { novaIgra, odigrajKrug, odaberiPromociju, nazivPolja, SEKUNDI_PO_KRUGU, VERZIJA_PRAVILA } from '../igra/pravila.js';
import { potezRacunala, valjaneSekunde, PORUKA_SEKUNDE, NAJMANJE_SEKUNDI, NAJVISE_SEKUNDI } from '../igra/zajednicko.js';
import { $, igra, postaviPlocu, crtajFigure, crtajPanel, poruka, gumbi, prozor, pitajPromociju, pokreniSat, zaustaviSat, biraj, prekiniBiranje, pokaziVojsku, prikaziKrug, narod, nazivFigure, tekstKraja, mojIgrac } from './prikaz.js';
import { t, prevedi } from './jezik.js';

const SPREMISTE = 'sah-svijeta';
let ljudi = []; // ljudi[i] === true ako igrača vodi čovjek
let sekundi = SEKUNDI_PO_KRUGU; // 0 znači bez sata
let potezi = {};
let partija = 0; // raste s novom partijom, da stara stane

function spremi() {
  try {
    localStorage.setItem(SPREMISTE, JSON.stringify({ s: igra.s, narodi: igra.opis.indeksi, ljudi, sekundi, zapis: igra.zapis, potezi }));
  } catch { /* bez spremanja igra i dalje radi */ }
}

export function procitajSpremljeno() {
  try {
    const x = JSON.parse(localStorage.getItem(SPREMISTE));
    // Ako je karta u međuvremenu promijenjena u editoru, stara partija više ne odgovara ploči.
    return x?.s?.verzija === VERZIJA_PRAVILA && String(KARTE[x.s.karta]?.karta.teren) === String(x.s.teren) ? x : null;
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
  ({ ljudi, sekundi = SEKUNDI_PO_KRUGU, potezi } = x);
  igra.s = x.s;
  igra.zapis = x.zapis;
  igra.opis = sastavi(x.s.karta, x.narodi);
  pocni(uIzbornik);
}

// Vraća false ako se igrač predomislio.
export async function novaLokalna(uIzbornik) {
  let broj = 2;
  let vrsta = 'svijet';
  let narodi = []; // ime naroda za svakog igrača
  let vodi = [true]; // vodi[i] === true ako igrača vodi čovjek
  const vrste = () => vrsteZa(broj).filter((x) => x !== 'auto');
  const noviNarodi = () => {
    if (!vrste().includes(vrsta)) vrsta = 'svijet';
    narodi = postavaZa(broj, [], vrsta).narodi.map((n) => n.ime);
  };
  noviNarodi();
  let upis = String(SEKUNDI_PO_KRUGU);
  let saSatom = true;
  const nacrt = () => `<h2>${t`Na ovom uređaju`}</h2>
    <label>${t`Broj igrača`} <select id="broj">${Array.from({ length: NAJVISE_IGRACA - NAJMANJE_IGRACA + 1 }, (_, i) => i + NAJMANJE_IGRACA).map((n) => `<option${n === broj ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    ${vrste().length ? `<label>${t`Karta`} <select id="vrsta">${vrste().map((x) => `<option value="${x}"${x === vrsta ? ' selected' : ''}>${prevedi(VRSTE_KARTE[x])}</option>`).join('')}</select></label>` : ''}
    <p class="tiho">${t`Igra se na karti: ${prevedi(kartaZa(broj, vrsta).naziv)}`}</p>
    ${narodi.map((ime, i) => {
      const svi = kartaZa(broj, vrsta).narodi;
      return `<div class="red-igraca"><span class="boja" style="background:${svi.find((n) => n.ime === ime).boja}"></span><select data-narod-igraca="${i}" aria-label="${t`Narod igrača ${i + 1}`}">${svi.map((n) => `<option value="${n.ime}"${n.ime === ime ? ' selected' : ''}>${prevedi(n.ime)}</option>`).join('')}</select><select data-igrac="${i}" aria-label="${t`Tko vodi igrača ${i + 1}`}"><option value="1">${t`Čovjek`}</option><option value=""${vodi[i] ? '' : ' selected'}>${t`Računalo`}</option></select></div>`;
    }).join('')}
    <label>${t`Igra na vrijeme`} <input type="checkbox" id="sa-satom"${saSatom ? ' checked' : ''}></label>
    <label><span>${t`Sekundi za potez`} <span class="tiho">(${NAJMANJE_SEKUNDI}-${NAJVISE_SEKUNDI})</span></span><input id="sekundi" class="broj" inputmode="numeric" maxlength="3" autocomplete="off" value="${upis}"></label>
    <p class="greska" role="alert"></p>
    <button class="glavni" data-vrijednost="ok">${t`Počni igru`}</button><button class="sirok" data-vrijednost="">${t`Natrag`}</button>`;
  const d = $('prozor');
  const odgovor = prozor(nacrt());
  d.onchange = (e) => {
    const { igrac, narodIgraca } = e.target.dataset;
    if (igrac) return void (vodi[igrac] = !!e.target.value);
    if (e.target.id === 'broj') broj = Number(e.target.value);
    else if (e.target.id === 'vrsta') vrsta = e.target.value;
    else if (!narodIgraca) return;
    if (narodIgraca) { // ako je narod zauzet, dva igrača se zamijene
      const drugi = narodi.indexOf(e.target.value);
      if (drugi >= 0) narodi[drugi] = narodi[narodIgraca];
      narodi[narodIgraca] = e.target.value;
    } else noviNarodi();
    const mjesto = d.scrollTop;
    d.innerHTML = nacrt();
    d.scrollTop = mjesto;
    d.oninput();
  };
  d.oninput = () => {
    upis = d.querySelector('#sekundi').value.replace(/\D/g, '');
    saSatom = d.querySelector('#sa-satom').checked;
    const uRedu = !saSatom || valjaneSekunde(Number(upis));
    d.querySelector('#sekundi').disabled = !saSatom;
    d.querySelector('[data-vrijednost=ok]').disabled = !uRedu;
    d.querySelector('.greska').textContent = uRedu ? '' : prevedi(PORUKA_SEKUNDE);
  };
  if (!(await odgovor)) return false;
  ljudi = narodi.map((_, i) => !!vodi[i]);
  sekundi = saSatom ? Number(upis) : 0;
  const opis = postavaZa(broj, narodi, vrsta);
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
          await prozor(`<h2>${narod(i)}</h2><p>${t`Predaj uređaj ovom igraču. Ostali ne gledaju.`}</p><button class="glavni" data-vrijednost="ok">${t`Spreman sam`}</button>`);
          if (prekinuto()) return;
        }
        if (innerWidth <= 760) pokaziVojsku(i);
        const izbor = biraj(i);
        if (sekundi) pokreniSat(sekundi * 1000, prekiniBiranje, true);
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
      igra.zapis.push(t`${narod(p.igrac)}: pješak na ${nazivPolja(igra.s, p)} postaje ${nazivFigure(tip)}`);
      spremi();
    }
  }
  crtajFigure(igra.s);
  crtajPanel();
  localStorage.removeItem(SPREMISTE);
  poruka(tekstKraja());
  gumbi([t`Nova igra`, uIzbornik, true]);
}
