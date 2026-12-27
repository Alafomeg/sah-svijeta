// Ulaz u igru: glavni izbornik i odabir načina igre.
import { $, prozor } from './prikaz.js';
import { novaLokalna, nastaviLokalno, prekiniLokalno, procitajSpremljeno } from './lokalno.js';
import { udjiUSobu, spojiSe, izadjiIzSobe, imaSobu } from './online.js';
import { uputePravila, uputeFigure } from './upute.js';
import { mozeCijeliZaslon, natpisZaslona } from './zaslon.js';

let online = false;

async function izbornik() {
  online = false;
  for (;;) {
    const x = await prozor(`<h1>Šah svijeta</h1><p>Svi potajno odaberu potez, a zatim se odigraju redom prednosti. Pobjeđuje onaj čiji kralj ostane posljednji.</p>
      <button class="glavni" data-vrijednost="online">Igraj online</button>
      <button class="sirok" data-vrijednost="lokalno">Igraj na ovom uređaju</button>
      <div class="par"><button data-vrijednost="pravila">Pravila igre</button><button data-vrijednost="figure">Kretanje figura</button></div>
      ${mozeCijeliZaslon ? `<button class="sirok" data-zaslon="natpis">${natpisZaslona()}</button>` : ''}`);
    if (x === 'pravila') await prozor(uputePravila());
    if (x === 'figure') await prozor(uputeFigure());
    if (x === 'online' && (await udjiUSobu(izbornik))) return (online = true);
    if (x === 'lokalno' && (await novaLokalna(izbornik))) return;
  }
}

$('izlaz').onclick = async () => {
  if ($('prozor').open) return;
  const x = await prozor(online
    ? '<h2>Izaći iz igre?</h2><p>Tvoja vojska ostaje na ploči, ali se više ne miče i ne možeš se vratiti.</p><button class="glavni" data-vrijednost="da">Izađi</button><button class="sirok" data-vrijednost="">Nastavi igrati</button>'
    : '<h2>Završiti partiju?</h2><p>Ova partija će se izgubiti.</p><button class="glavni" data-vrijednost="da">Završi</button><button class="sirok" data-vrijednost="">Nastavi igrati</button>', true);
  if (!x) return;
  if (online) await izadjiIzSobe();
  else prekiniLokalno();
  izbornik();
};

// Poveznica prijatelja (?soba=KOD), povratak u sobu, spremljena partija ili izbornik.
const kod = new URLSearchParams(location.search).get('soba')?.toUpperCase().slice(0, 5) ?? '';
const soba = imaSobu(kod);
const spremljeno = procitajSpremljeno();
if (soba) {
  online = true;
  spojiSe(soba, izbornik);
} else if (kod) {
  online = await udjiUSobu(izbornik, kod);
  if (!online) {
    history.replaceState(null, '', location.pathname);
    izbornik();
  }
} else if (spremljeno) nastaviLokalno(spremljeno, izbornik);
else izbornik();
