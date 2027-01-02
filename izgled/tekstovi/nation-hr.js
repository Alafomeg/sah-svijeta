// Pravila Nation Wara na hrvatskom, za prozor s uputama. Engleska su u nation-en.js.
export default ({ remi }) => `
  <h3>Cilj</h3>
  <p>Dva igrača, dvije države. Pobjeđuje tko uzme protivničkog kralja. Nema šaha ni mata.</p>
  <h3>Potezi</h3>
  <ul>
    <li>Igrate naizmjence, po jedan potez. Tko počinje, odlučuje ždrijeb.</li>
    <li>Dodirni svoju figuru, pa označeno polje. Potez se odmah odigra.</li>
    <li>Istom figurom smiješ igrati više puta zaredom.</li>
    <li>Nema sunca ni reda prednosti.</li>
  </ul>
  <h3>Karta</h3>
  <ul>
    <li>Dvije države spojene su sredinama stranica, onako kako leže na karti svijeta: bočno ili gore-dolje. Svaka vojska vrijedi 40 bodova.</li>
    <li>Crno-siva polja su neutralno kopno, kao treća država između vas.</li>
    <li>Kopno države, more i neutralno kopno tri su vrste polja. U jednom potezu vrstu smiješ promijeniti samo jednom.</li>
    <li>Zato preko neutralnih polja ne možeš odmah u drugu državu: u jednom potezu staneš na neutralno polje, a u idućem ideš dalje.</li>
    <li>Brod koji stane na neutralno polje postaje stražar.</li>
  </ul>
  <h3>Kretanje</h3>
  <p>Figure, kopno, more i brodovi rade isto kao u World Waru. Razlika je samo kod pješaka:</p>
  <ul>
    <li>Naprijed, prema protivničkoj državi, pješak smije uvijek. Ukoso naprijed uvijek smije uzeti figuru.</li>
    <li>Natrag i u stranu smije samo ako se udaljava od svojeg kralja.</li>
  </ul>
  <h3>Promocija pješaka</h3>
  <p>Pješak se promovira kad stane na zadnje kopneno polje svojeg reda u protivničkoj državi. Kad su države spojene gore-dolje, gleda se stupac umjesto reda. Biraš figuru, osim kralja i broda.</p>
  <h3>Vrijeme</h3>
  <p>Svaki igrač ima svoj sat. Kod 5 + 3 ima 5 minuta za cijelu partiju i dobiva 3 sekunde nakon svakog poteza. Kome istekne vrijeme, gubi. Dok se potez prikazuje, satovi stoje.</p>
  <h3>Premove</h3>
  <p>Dok računalo razmišlja, dodirni svoju figuru i polje. Potez se odigra čim dođeš na red. Ako tada nije dopušten, poništava se. Pješak koji se promovira postaje dama. Dodir na ploču poništava premove.</p>
  <h3>Neriješeno</h3>
  <p>Nakon ${remi} krugova bez uzimanja. Krug je po jedan potez oba igrača.</p>`;
