// Ulaz u igru: početni zaslon i što rade njegovi gumbi.
import { $, prozor } from './prikaz.js';
import { novaLokalna, nastaviLokalno, prekiniLokalno, procitajSpremljeno } from './lokalno.js';
import { novaNationPartija, nastaviNation, prekiniNation, procitajNation } from './nationwar.js';
import { novaKlasicna, nastaviKlasicni, prekiniKlasicni, procitajKlasicni } from './klasicni.js';
import { udjiUSobu, spojiSe, izadjiIzSobe, imaSobu } from './online.js';
import { uputePravila, uputeNation, uputeSah, uputeFigure } from './upute.js';
import { pripremiPocetnu, pokaziPocetnu } from './pocetna.js';
import { zvukUkljucen, postaviZvuk } from './zvuk.js';
import { t, JEZICI, trenutniJezik, postaviJezik, prevediStranicu } from './jezik.js';

let online = false;

function izbornik() {
  online = false;
  pokaziPocetnu();
}

const natrag = () => `<button class="sirok" data-vrijednost="">${t`Natrag`}</button>`;

async function worldWar() {
  for (;;) {
    const x = await prozor(`<h2>World War</h2><p>${t`Svi potajno odaberu potez, a zatim se odigraju redom prednosti. Pobjeđuje onaj čiji kralj ostane posljednji.`}</p>
      <button class="glavni" data-vrijednost="online">${t`Igraj online`}</button>
      <button class="sirok" data-vrijednost="lokalno">${t`Igraj na ovom uređaju`}</button>
      <p class="tiho">${t`Za 3 do 12 igrača. Za isprobavanje se može igrati i s 2.`}</p>${natrag()}`);
    if (!x) return;
    if (x === 'online' && (await udjiUSobu(izbornik))) return void (online = true);
    if (x === 'lokalno' && (await novaLokalna(izbornik))) return;
  }
}

async function pravila() {
  for (;;) {
    const x = await prozor(`<h2>${t`Pravila`}</h2>
      <button class="sirok" data-vrijednost="pravila">${t`Pravila igre World War`}</button>
      <button class="sirok" data-vrijednost="nation">${t`Pravila igre Nation War`}</button>
      <button class="sirok" data-vrijednost="sah">${t`Pravila igre Classic Chess`}</button>
      <button class="sirok" data-vrijednost="figure">${t`Kretanje figura`}</button>${natrag()}`);
    if (!x) return;
    await prozor({ pravila: uputePravila, nation: uputeNation, sah: uputeSah, figure: uputeFigure }[x]());
  }
}

async function postavke() {
  const nacrt = () => `<h2>${t`Postavke`}</h2>
    <label>${t`Zvuk`} <input type="checkbox" id="postavka-zvuk"${zvukUkljucen() ? ' checked' : ''}></label>
    <label>${t`Jezik`} <select id="postavka-jezik">${Object.entries(JEZICI).map(([x, ime]) => `<option value="${x}"${x === trenutniJezik() ? ' selected' : ''}>${ime}</option>`).join('')}</select></label>
    <button class="glavni" data-vrijednost="">${t`Gotovo`}</button>`;
  const odgovor = prozor(nacrt());
  $('prozor').onchange = (e) => {
    if (e.target.id === 'postavka-zvuk') postaviZvuk(e.target.checked);
    if (e.target.id !== 'postavka-jezik') return;
    postaviJezik(e.target.value);
    $('prozor').innerHTML = nacrt();
    $('postavka-jezik').focus();
  };
  await odgovor;
}

const uskoro = (naslov) => () => prozor(`<h2>${naslov()}</h2><p>${t`Uskoro`}</p><button class="glavni" data-vrijednost="">${t`U redu`}</button>`);

pripremiPocetnu({
  world: worldWar,
  pravila,
  postavke,
  nation: () => novaNationPartija(izbornik),
  classic: () => novaKlasicna(izbornik),
  igraci: uskoro(() => t`Igrači`),
  postignuca: uskoro(() => t`Postignuća`),
  statistika: uskoro(() => t`Statistika`),
});
prevediStranicu();

$('izlaz').onclick = async () => {
  if ($('prozor').open) return;
  const x = await prozor(`<h2>${online ? t`Izaći iz igre?` : t`Završiti partiju?`}</h2>
    <p>${online ? t`Tvoja vojska ostaje na ploči, ali se više ne miče i ne možeš se vratiti.` : t`Ova partija će se izgubiti.`}</p>
    <button class="glavni" data-vrijednost="da">${online ? t`Izađi` : t`Završi`}</button><button class="sirok" data-vrijednost="">${t`Nastavi igrati`}</button>`, true);
  if (!x) return;
  if (online) await izadjiIzSobe();
  else {
    prekiniLokalno();
    prekiniNation();
    prekiniKlasicni();
  }
  izbornik();
};

// Poveznica prijatelja (?soba=KOD), povratak u sobu, spremljena partija ili početni zaslon.
const kod = new URLSearchParams(location.search).get('soba')?.toUpperCase().slice(0, 5) ?? '';
const soba = imaSobu(kod);
const spremljeno = procitajSpremljeno();
const spremljenNation = procitajNation();
const spremljenKlasicni = procitajKlasicni();
if (soba) {
  online = true;
  spojiSe(soba, izbornik);
} else if (kod) {
  pokaziPocetnu();
  online = await udjiUSobu(izbornik, kod);
  if (!online) {
    history.replaceState(null, '', location.pathname);
    izbornik();
  }
} else if (spremljeno) nastaviLokalno(spremljeno, izbornik);
else if (spremljenNation) nastaviNation(spremljenNation, izbornik);
else if (spremljenKlasicni) nastaviKlasicni(spremljenKlasicni, izbornik);
else izbornik();
