// Početni zaslon: gumbi i ljestvice. Što koji gumb radi, određuje igra.js.
import { IME_IGRE } from '../igra/ime.js';
import { $, cisti } from './prikaz.js';
import { t, prevedi, priPromjeniJezika } from './jezik.js';
import { mozeCijeliZaslon, natpisZaslona } from './zaslon.js';
import { NACIJE, DRZAVE, VELICINE, nationWar, worldWar } from './podaci/ljestvice.js';

// Slike se traže po imenu bez nastavka, pa mogu biti svg, png, jpg ili webp (vidi IZGLED.md).
const slika = (ime, klasa = '') => `<img class="${klasa}" src="izgled/slike/${ime}" alt="" draggable="false">`;
const ikona = (ime) => slika('ikona-' + ime, 'ikona');

// Što je igrač odabrao; ostaje i kad se promijeni jezik ili završi partija.
const izbor = { poredak: 'ukupno', nacija: '', velicina: '', kartica: 'nation' };

const nacin = (radnja, klasa, slicica, naslov, podnaslov = '') => `<button class="nacin ${klasa}" data-radnja="${radnja}">${ikona(slicica)}<span><strong>${naslov}</strong>${podnaslov ? `<small>${podnaslov}</small>` : ''}</span></button>`;
const mali = (radnja, slicica, natpis) => `<button class="mali" data-radnja="${radnja}">${ikona(slicica)}<span>${natpis}</span></button>`;
const izbornik = (id, natpis, opcije) => `<label>${natpis}<select id="${id}">${opcije}</select></label>`;
const opcija = (vrijednost, natpis, odabrana) => `<option value="${vrijednost}"${vrijednost === odabrana ? ' selected' : ''}>${natpis}</option>`;
const opcijeNacija = (odabrana, popis = NACIJE) => popis.map((n) => [n, prevedi(n)]).sort((a, b) => a[1].localeCompare(b[1])).map(([n, ime]) => opcija(n, ime, odabrana)).join('');
const kartica = (ime, natpis) => `<button role="tab" id="kartica-${ime}" aria-controls="ljestvica-${ime}" aria-selected="${izbor.kartica === ime}" data-kartica="${ime}">${natpis}</button>`;

function nacrtaj() {
  $('pocetna').innerHTML = `
    <div class="pozadina"></div>
    <header class="logo">${slika('logo')}<h1>${IME_IGRE}</h1></header>
    <div class="sredina-zaslona">
      <div class="likovi">${slika('konj')}${slika('slon')}</div>
      <nav class="nacini">
        ${nacin('nation', 'zlatni', 'macevi', 'NATION WAR', t`1 na 1`)}
        ${nacin('world', 'zeleni', 'globus', 'WORLD WAR', t`3+ igrača`)}
        ${nacin('classic', 'plavi', 'skakac', 'CLASSIC CHESS', t`1 na 1`)}
        ${nacin('pravila', 'ljubicasti', 'pravila', t`PRAVILA`)}
      </nav>
      <nav class="mali-gumbi">
        ${mali('igraci', 'igraci', t`Igrači`)}${mali('postignuca', 'postignuca', t`Postignuća`)}${mali('statistika', 'statistika', t`Statistika`)}${mali('postavke', 'postavke', t`Postavke`)}
      </nav>
    </div>
    <div class="kartice" role="tablist" aria-label="${t`Ljestvice`}">${kartica('nation', 'Nation War')}${kartica('world', 'World War')}</div>
    <section class="ljestvica" id="ljestvica-nation" aria-labelledby="naslov-nation">
      <header>${ikona('kruna')}<h2 id="naslov-nation">${t`Nation War ljestvica`}</h2>
        ${izbornik('poredak', t`Poredaj po`, opcija('ukupno', t`Ukupni ELO`, izbor.poredak) + opcija('classic', 'Classic Chess', izbor.poredak) + `<optgroup label="${t`Nacija`}">${opcijeNacija(izbor.poredak, DRZAVE)}</optgroup>`)}</header>
      <div class="tablica" tabindex="0" role="region" aria-labelledby="naslov-nation"></div>
    </section>
    <section class="ljestvica" id="ljestvica-world" aria-labelledby="naslov-world">
      <header>${ikona('globus')}<h2 id="naslov-world">${t`World War junaci`}</h2>
        ${izbornik('nacija', t`Nacija`, opcija('', t`Sve`, izbor.nacija) + opcijeNacija(izbor.nacija))}
        ${izbornik('velicina', t`Veličina karte`, opcija('', t`Sve`, izbor.velicina) + Object.entries(VELICINE).map(([v, ime]) => opcija(v, prevedi(ime), izbor.velicina)).join(''))}</header>
      <div class="tablica" tabindex="0" role="region" aria-labelledby="naslov-world"></div>
    </section>
    ${mozeCijeliZaslon ? `<button class="gumb-zaslona" data-zaslon="gumb">${ikona('zaslon')}<span data-zaslon="natpis">${natpisZaslona()}</span></button>` : ''}`;
  prikaziKarticu();
  crtajNation();
  crtajWorld();
}

function prikaziKarticu() {
  $('pocetna').dataset.prikazana = izbor.kartica;
  for (const b of $('pocetna').querySelectorAll('[data-kartica]')) b.setAttribute('aria-selected', b.dataset.kartica === izbor.kartica);
}

// ---------- ljestvice ----------

// Prva tri mjesta imaju medalju i veći red (klase mjesto-1 do mjesto-3), ostali su jednaki.
function tablica(retci, stupci) {
  if (!retci.length) return `<p class="prazno">${t`Još nema igrača za ovaj izbor.`}</p>`;
  return `<table><thead><tr><th scope="col">${t`Mjesto`}</th><th scope="col">${t`Ime`}</th>${stupci.map(([naslov]) => `<th scope="col">${naslov}</th>`).join('')}</tr></thead>
    <tbody>${retci.map((x, i) => `<tr data-igrac-id="${cisti(x.id)}"${i < 3 ? ` class="mjesto-${i + 1}"` : ''}><td>${i < 3 ? `<span class="medalja">${slika('medalja-' + (i + 1))}<b>${i + 1}</b></span>` : i + 1}</td><td>${cisti(x.ime)}</td>${stupci.map(([, vrijednost]) => `<td>${cisti(vrijednost(x))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const ELO = ['ELO', (x) => x.elo];
const nacijaIgraca = (x) => (x.nacija ? prevedi(x.nacija) : '–');

// Ako igrač brzo mijenja izbor, vrijedi samo zadnji odgovor.
const zadnji = {};
async function crtaj(ime, dohvati, stupci) {
  const upit = (zadnji[ime] = Symbol(ime));
  let html;
  try { html = tablica(await dohvati(), stupci); } catch { html = `<p class="prazno">${t`Ljestvica trenutačno nije dostupna.`}</p>`; }
  const mjesto = $('ljestvica-' + ime).querySelector('.tablica');
  if (zadnji[ime] !== upit) return;
  mjesto.innerHTML = html;
  mjesto.scrollTop = 0;
}
const crtajNation = () => crtaj('nation', () => nationWar(izbor.poredak), [ELO, [t`Najbolja nacija`, nacijaIgraca]]);
const crtajWorld = () => crtaj('world', () => worldWar({ nacija: izbor.nacija, velicina: izbor.velicina }), [ELO, [t`Najbolja nacija`, nacijaIgraca], [t`Najbolja karta`, (x) => prevedi(VELICINE[x.velicina])]]);

// ---------- radnje ----------

// radnje je objekt { ime gumba: funkcija }.
export function pripremiPocetnu(radnje) {
  nacrtaj();
  priPromjeniJezika(nacrtaj);
  $('pocetna').onclick = (e) => {
    const b = e.target.closest('[data-radnja], [data-kartica]');
    if (b?.dataset.radnja) radnje[b.dataset.radnja]();
    else if (b) {
      izbor.kartica = b.dataset.kartica;
      prikaziKarticu();
    }
  };
  $('pocetna').onchange = (e) => {
    izbor[e.target.id] = e.target.value;
    if (e.target.id === 'poredak') crtajNation();
    else crtajWorld();
  };
}

export function pokaziPocetnu() {
  $('igra').hidden = true;
  $('pocetna').hidden = false;
}
