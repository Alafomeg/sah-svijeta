// Pravila igre na hrvatskom, za prozor s uputama. Engleska su u pravila-en.js.
export default ({ sekundi, najmanje, najvise, remi }) => `  <h3>Cilj</h3>
  <p>Pobjeđuje igrač čiji kralj posljednji ostane na ploči.</p>
  <h3>Krug</h3>
  <ul>
    <li>Svi istovremeno i potajno odaberu potez. Svatko ima samo jedan potez po krugu.</li>
    <li>Za odabir imaš ${sekundi} sekundi, osim ako je prije početka igre upisano drukčije (od ${najmanje} do ${najvise}). U online igri to upisuje onaj tko je napravio sobu.</li>
    <li>Zatim se potezi odigraju jedan po jedan, redom prednosti.</li>
    <li>Tko ne odabere na vrijeme, preskače krug.</li>
    <li>Istom figurom ne smiješ igrati dva puta zaredom, osim kraljem.</li>
  </ul>
  <h3>Red prednosti</h3>
  <p>Prije igra onaj tko ima više uzetih figura. Ako je jednako, gleda se redom:</p>
  <ol><li>čiji je kralj bliže suncu</li><li>čiji je kralj istočnije</li><li>čiji je kralj južnije</li></ol>
  <h3>Kad se ploča promijeni prije tvojeg poteza</h3>
  <ul>
    <li>Ako ti je figura uzeta ili joj je put zatvoren, potez propada.</li>
    <li>Ako je meta pobjegla, figura svejedno dolazi na to polje.</li>
    <li>Ako je na to polje došla protivnička figura, uzimaš je. Samo pješaku koji ide ravno potez tada propada.</li>
  </ul>
  <h3>Karta</h3>
  <p>Što je više igrača, to je karta veća. Za 2-7 igrača postoji i karta bez Amerika. Na najvećoj karti može se birati svih 12 naroda.</p>
  <h3>Kopno i more</h3>
  <p>Plava polja su more, a sva ostala kopno. Figura u jednom potezu smije samo jednom prijeći s kopna na more ili s mora na kopno.</p>
  <p>Kad brod dođe do kopna, staje na prvom kopnenom polju i postaje stražar. Kad stražar uđe u more, postaje brod.</p>
  <h3>Sunce</h3>
  <ul>
    <li>Svaki krug ide jedno polje na zapad i preskače figure pred sobom. Kad dođe do kraja, vraća se na istok.</li>
    <li>Figure ne mogu stati na sunce ni proći kroz njega.</li>
  </ul>
  <h3>Promocija pješaka</h3>
  <p>Kad sunce preskoči točno jednu figuru i to je pješak, on se promovira. Na kopnu igrač bira figuru, osim kralja i broda. Na moru pješak postaje brod.</p>
  <h3>Uzimanje kralja</h3>
  <ul>
    <li>Nema šaha ni mata: kralja treba uzeti kao svaku drugu figuru.</li>
    <li>Tko uzme kralja, preuzima cijelu preostalu vojsku tog igrača, ali i dalje ima jedan potez po krugu.</li>
  </ul>
  <h3>Kraj bez pobjednika</h3>
  <p>Nakon ${remi} krugova zaredom bez uzimanja igra je neriješena.</p>
  <p class="tiho">Nema rokade ni en passanta.</p>`;
