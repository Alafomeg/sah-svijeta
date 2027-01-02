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
    <li>Dvije države spojene su u jednu kartu. Svaka vojska vrijedi 40 bodova.</li>
    <li>Tamna polja su izvan karte. Na njima se ne može stati niti proći preko njih.</li>
    <li>Samo skakač, slon i deva smiju ih preskočiti.</li>
  </ul>
  <h3>Kretanje</h3>
  <p>Figure, kopno, more i brodovi rade isto kao u World Waru.</p>
  <h3>Promocija pješaka</h3>
  <p>Pješak se promovira kad stane na zadnje kopneno polje svojeg reda u protivničkoj državi. Biraš figuru, osim kralja i broda.</p>
  <h3>Vrijeme</h3>
  <p>Svaki igrač ima svoj sat. Kod 5 + 3 ima 5 minuta za cijelu partiju i dobiva 3 sekunde nakon svakog poteza. Kome istekne vrijeme, gubi. Dok se potez prikazuje, satovi stoje.</p>
  <h3>Premove</h3>
  <p>Dok računalo razmišlja, dodirni svoju figuru i polje. Potez se odigra čim dođeš na red. Ako tada nije dopušten, poništava se. Pješak koji se promovira postaje dama. Dodir na ploču poništava premove.</p>
  <h3>Neriješeno</h3>
  <p>Nakon ${remi} krugova bez uzimanja. Krug je po jedan potez oba igrača.</p>`;
