// Pravila za Classic Chess na hrvatskom. Engleska su u sah-en.js.
export default `
  <p>Vrijede uobičajena pravila šaha, s rokadom, en passantom i promocijom.</p>
  <h3>Kako se igra</h3>
  <ul>
    <li>Dodirni svoju figuru, pa označeno polje. Potez se odmah odigra.</li>
    <li>Za rokadu pomakni kralja dva polja prema topu.</li>
  </ul>
  <h3>Premove</h3>
  <p>Dok računalo razmišlja, dodirni svoju figuru i polje. Potez se odigra čim dođeš na red. Ako tada nije dopušten, poništava se. Pješak na kraju ploče postaje dama. Dodir na ploču poništava premove.</p>
  <h3>Vrijeme</h3>
  <p>Svaki igrač ima svoj sat. Kod 5 + 3 ima 5 minuta za cijelu partiju i dobiva 3 sekunde nakon svakog poteza. Kome istekne vrijeme, gubi. Ako protivnik ima samo kralja, neriješeno je.</p>
  <h3>Neriješeno</h3>
  <ul>
    <li>Pat: igrač nije u šahu, a nema dopušten potez.</li>
    <li>Isti položaj po treći put.</li>
    <li>Po 50 poteza oba igrača bez uzimanja i pomaka pješaka.</li>
    <li>Premalo figura za mat.</li>
  </ul>`;
