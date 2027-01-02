# Pravila igre

Verzija 0.8 (prije testiranja s igračima)

## 1. Cilj

Pobjeđuje igrač čiji je kralj posljednji ostao na ploči. Igra 2-12 igrača.

## 2. Ploča

- Ploča prikazuje svijet. Svako je polje **kopno** ili **more**, a raspored podsjeća na kontinente.
- Plava polja su more, a polja svih ostalih boja, i bijela, su kopno. Boje kopna su samo izgled i ne mijenjaju pravila.
- Karte su u datoteci KARTE.md, a slika velike karte je karta-svijeta.png (i karta-svijeta.svg).
- Zapad je lijevo, istok desno, sjever gore, jug dolje. Polje a1 je najjugozapadnije.
- Broj paralela (vodoravnih redova) uvijek je **neparan**, pa uvijek postoji točno jedna srednja paralela.
- Figure ne mogu prijeći s istočnog ruba na zapadni ni obrnuto. To može samo sunce.

Početne veličine, koje se mogu promijeniti nakon testiranja:

| Igrača | Karta | Širina × visina | Naroda na izbor |
|---|---|---|---|
| 2 | Mali svijet | 16 × 11 | 2 |
| 3 | Svijet za 3 igrača | 18 × 11 | 4 |
| 4 | Svijet za 4 igrača | 20 × 11 | 5 |
| 5 | Svijet za 5 igrača | 20 × 13 | 6 |
| 6-7 | Srednji svijet | 22 × 13 | 7 |
| 8-9 | Prošireni svijet | 26 × 15 | 10 |
| 10-12 | Veliki svijet | 30 × 17 | 12 |
| 2-3 | Mali svijet bez Amerika | 16 × 11 | 5 |
| 4-5 | Svijet za 4-5 igrača bez Amerika | 20 × 13 | 7 |
| 6-7 | Srednji svijet bez Amerika | 24 × 15 | 9 |

- Sve karte osim velike imaju okvir mora, da brodovi mogu oploviti cijelu kartu. Na svim kartama brodovi počinju na otvorenom moru.
- Za 2-7 igrača postoji i karta **bez Amerika**, samo s narodima Europe, Afrike, Azije i Oceanije. U online sobi karta je obično automatska: Amerike su na njoj samo ako netko odabere Sijukse, Maje ili Inke.
- Domaćin može kartu odabrati i sam: cijeli svijet, bez Amerika ili najveću kartu. Na najvećoj se može birati svih 12 naroda, koliko god bilo igrača.
- Ako igrača ima manje nego naroda na karti, igraju narodi raspoređeni po cijeloj karti. U online sobi svatko može odabrati bilo koji slobodan narod s te karte, a tko ne odabere, dobiva ga ždrijebom.

## 3. Tijek kruga

1. Svi igrači istovremeno i potajno biraju jedan potez. Imaju **40 sekundi**.
2. Server otkriva poteze i odigrava ih jedan po jedan, redom prednosti.
3. Na kraju kruga pomiče se sunce.

Tko ne odabere potez na vrijeme, preskače krug. Namjerno preskakanje dopušteno je samo igraču koji nema nijedan dopušten potez.

### Red prednosti

Prije igra onaj tko:

1. ima više uzetih figura
2. ako je jednako: čiji je kralj bliže suncu
3. ako je jednako: čiji je kralj istočnije
4. ako je jednako: čiji je kralj južnije

Udaljenost se svugdje mjeri u **kraljevim koracima**, tj. brojem poteza koji bi kralju trebali na praznoj ploči.

Primjer sa skice, uz jednako uzetih figura: crni i zeleni kralj udaljeni su od sunca 2 koraka, a bijeli 3. Crni je istočnije od zelenoga, pa je red: crni, zeleni, bijeli.

### Ako se ploča promijeni prije mog poteza

- Ako je moja figura uzeta, potez propada.
- Ako je put zatvoren, potez propada. Isto vrijedi ako kočija više nema figuru koju bi preskočila.
- Ako je meta pobjegla, figura svejedno dolazi na to polje. To vrijedi i za pješaka koji je krenuo uzeti figuru.
- Pješak smije odabrati dijagonalu samo ako je meta ondje pri biranju, ali na polje dolazi i ako ona pobjegne.
- Ako je na odredište došla protivnička figura, uzimam je. Iznimka je pješak koji ide ravno: njegov potez propada.
- Ako je igraču uzet kralj prije njegova poteza, njegov potez propada.
- Ako se dvije figure međusobno napadaju, prva po redu prednosti uzima drugu, a potez druge propada. Zamjene mjesta nema, ni za pješake.

### Ista figura

Igrač ne smije dva puta zaredom igrati istom figurom, osim kraljem.

## 4. Sunce

- Sunce je na ploči od početka igre. Neuništivo je.
- Kreće na najistočnijem slobodnom polju srednje paralele.
- Svaki krug ide jedno polje prema zapadu. Ako su pred njim figure, preskače ih i staje na prvo slobodno polje zapadno.
- Ako prema zapadu više nema slobodnog polja, pojavljuje se na najistočnijem slobodnom polju iste paralele.
- Samo ako na paraleli nema slobodnog mjesta, spušta se na iduću nižu paralelu, na najistočnije slobodno polje. U sljedećem se prolazu vraća na srednju ako ondje ima mjesta.
- Figure ne mogu stati na sunce, proći kroz njega ni preskočiti ga.

## 5. Kopno i more

- Figura u jednom potezu smije **najviše jednom** promijeniti vrstu polja.
- Dopušteno: kopno-kopno, more-more, kopno pa more, more pa kopno.
- Zabranjeno: kopno-more-kopno i more-kopno-more.
- Pravilo gleda sva polja na putu, i kad figura preskače druge figure.
- Skakač i slon do cilja imaju više mogućih putova. Dovoljno je da je jedan dopušten.
- Udaljenost od obale nije važna.

Primjeri sa skice:

| Put | Dopušteno |
|---|---|
| kopno, more, more, more | da |
| kopno, kopno, kopno | da |
| more, more, kopno | da |
| more, more, more | da |
| kopno, more, more, kopno | ne |
| kopno, more, kopno, more | ne |
| more, kopno, kopno, more | ne |

## 6. Figure

| Figura | Bodovi | Kretanje | Preskače figure |
|---|---|---|---|
| Kralj | - | jedno polje u svim smjerovima | ne |
| Mongolski kralj | - | kao skakač; znak mu je konj s krunom | da |
| Dama | 9 | ravno i dijagonalno, neograničeno | ne |
| Top | 5 | ravno, neograničeno | ne |
| Lovac | 3 | dijagonalno, neograničeno | ne |
| Skakač | 3 | u obliku slova L (2 + 1) | da |
| Slon | 3 | 3 polja ravno, zatim 1 bočno | da |
| Kočija | 4 | ravno, neograničeno, i to samo preko točno jedne figure; staje bilo gdje iza nje | da, obavezno |
| Deva | 3 | ravno, na svako drugo polje, neograničeno | da |
| Stražar | 2 | jedno polje ravno; kad uđe u more, postaje brod | ne |
| Brod | 2 | po moru kao dama; na kopnu staje na prvom polju i postaje stražar | ne |
| Pješak | 1 | vidi niže | ne |

„Ravno“ znači sjever, jug, istok ili zapad, bez dijagonala.

### Pješak

- Ide jedno polje ravno, u bilo kojem smjeru, ako se time **poveća udaljenost od njegova kralja**.
- Kad god stoji do svojega kralja, smije ići i dva polja ravno.
- Uzima dijagonalno, jedno polje, i pritom se također mora udaljiti od kralja.
- Dijagonalan potez smije odabrati samo ako je na tom polju protivnička figura u trenutku biranja.

Primjeri sa skice (kralj je u središtu računanja, bez kopna i mora):

- Pješak je dijagonalno do kralja, sjeverozapadno. Ide na sjever ili zapad. Uzima na sjeverozapadu, sjeveroistoku i jugozapadu.
- Pješak je 3 polja istočno i 1 sjeverno od kralja. Ide samo na istok. Uzima na sjeveroistoku i jugoistoku.

### Mongoli

- Cijela mongolska vojska su skakači (konji).
- I mongolski kralj kreće se kao skakač. Za sve ostalo vrijede ista pravila kao za druge kraljeve.
- Udaljenost od sunca i od pješaka mjeri se i za njega u običnim kraljevim koracima.

### Brod i stražar

- Brod smije doploviti do kopna, ali staje na prvom kopnenom polju. Ondje postaje stražar.
- Stražar koji uđe u more postaje brod.
- Obje figure pritom smiju uzeti protivničku figuru.
- Pretvorena figura i dalje je ista figura, pa se njome ne smije igrati u idućem krugu.

### Promocija

- Pješak se promovira kad sunce u jednom pomaku preskoči **točno jednu figuru** i ta je figura taj pješak.
- Ako sunce odjednom preskoči više figura, nitko se ne promovira.
- Pješak na kopnu postaje figura po izboru igrača, osim kralja i broda.
- Pješak na moru postaje brod.

### Čega nema

- **Nema en passanta.**
- **Nema rokade.**

## 7. Uzimanje kralja

- Šah i šah-mat ne završavaju igru. Kralja treba uzeti kao svaku drugu figuru.
- Igrač nije obavezan braniti kralja od napada.
- Tko uzme kralja, preuzima svu preostalu vojsku tog igrača.
- I s više vojski ima samo jedan potez po krugu.
- Preuzeti pješaci udaljavaju se od kralja novog vlasnika.
- Uzeti kralj broji se kao jedna uzeta figura. Preuzete figure ne broje se kao uzete.

## 8. Remi

Igra završava neriješeno nakon 30 krugova zaredom bez ijednog uzimanja.

## 9. Početne vojske

- Vrijednost vojske ovisi o početnom položaju: sredina karte (Rim, Perzija) 49 bodova, kutovi (Sijuksi, Inke, Kina, Polinežani) 33, ostali 40. To vrijedi za veliku kartu; na ostalima svi imaju 40. Mongoli svugdje imaju 39, jer 13 konja vrijedi 39 bodova. Kralj se ne računa.
- Vojske se mogu razlikovati. Slažemo ih unaprijed, a igrač dobiva vojsku svojeg naroda.
- Broj figura nije propisan i može se razlikovati od naroda do naroda.
- Kopnene figure počinju samo na kopnu, a brodovi samo na moru.

Vojske predstavljaju stvarne narode iz raznih razdoblja povijesti. Broj figura uključuje kralja.

Mali svijet:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Maje | 40 | 13 | 2 dame, 4 lovca, 4 broda, 2 pješaka |
| Kina | 40 | 14 | dama, 3 topa, 2 stražara, 5 brodova, 2 pješaka |

Svijet za 3 igrača:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Maje | 40 | 13 | 2 dame, 4 lovca, 4 broda, 2 pješaka |
| Inke | 40 | 12 | 2 dame, 2 lovca, 2 deve, stražar, 4 broda |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Kina | 40 | 14 | dama, 3 topa, 2 stražara, 5 brodova, 2 pješaka |

Svijet za 4 igrača:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Maje | 40 | 13 | 2 dame, 4 lovca, 4 broda, 2 pješaka |
| Inke | 40 | 12 | 2 dame, 2 lovca, 2 deve, stražar, 4 broda |
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Kina | 40 | 14 | dama, 3 topa, 2 stražara, 5 brodova, 2 pješaka |

Svijet za 5 igrača:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Sijuksi | 40 | 11 | 2 dame, 2 lovca, 4 skakača, stražar, brod |
| Inke | 40 | 12 | 2 dame, 2 lovca, 2 deve, stražar, 4 broda |
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Mongoli | 39 | 14 | 13 skakača |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Srednji svijet:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Sijuksi | 40 | 11 | 2 dame, 2 lovca, 4 skakača, stražar, brod |
| Inke | 40 | 12 | 2 dame, 2 lovca, 2 deve, stražar, 4 broda |
| Rim | 40 | 11 | 2 dame, 2 topa, 6 brodova |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Kina | 40 | 12 | dama, 3 topa, kočija, 2 stražara, 4 broda |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Prošireni svijet:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Sijuksi | 40 | 11 | 2 dame, 2 lovca, 4 skakača, stražar, brod |
| Inke | 40 | 12 | 2 dame, 2 lovca, 2 deve, stražar, 4 broda |
| Vikinzi | 40 | 14 | dama, 2 topa, lovac, 2 skakača, 5 brodova, 2 pješaka |
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Perzija | 40 | 9 | 2 dame, top, 2 kočije, skakač, slon, deva |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Mongoli | 39 | 14 | 13 skakača |
| Kina | 40 | 12 | dama, 3 topa, kočija, 2 stražara, 4 broda |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Veliki svijet:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Sijuksi | 33 | 14 | dama, lovac, 4 skakača, 2 stražara, 5 pješaka |
| Maje | 40 | 13 | 2 dame, 4 lovca, stražar, 3 broda, 2 pješaka |
| Inke | 33 | 14 | dama, 3 lovca, 2 deve, 2 stražara, 5 pješaka |
| Vikinzi | 40 | 14 | dama, 2 topa, lovac, 2 skakača, 5 brodova, 2 pješaka |
| Rim | 49 | 12 | 2 dame, 3 topa, 2 kočije, 4 broda |
| Mali | 40 | 13 | dama, 2 topa, 2 lovca, skakač, 6 brodova |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Perzija | 49 | 12 | 2 dame, top, 2 kočije, skakač, 2 slona, 3 deve |
| Indija | 40 | 11 | 2 dame, top, 3 slona, 4 broda |
| Mongoli | 39 | 14 | 13 skakača |
| Kina | 33 | 12 | 3 topa, kočija, 2 stražara, 5 brodova |
| Polinežani | 33 | 15 | dama, 3 lovca, stražar, 4 broda, 5 pješaka |

Mali svijet bez Amerika:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Kina | 40 | 14 | dama, 3 topa, 2 stražara, 5 brodova, 2 pješaka |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Svijet za 4-5 igrača bez Amerika:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Perzija | 40 | 9 | 2 dame, top, 2 kočije, skakač, slon, deva |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Mongoli | 39 | 14 | 13 skakača |
| Kina | 40 | 12 | dama, 3 topa, kočija, 2 stražara, 4 broda |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Srednji svijet bez Amerika:

| Narod | Bodovi | Figura | Uz kralja ima |
|---|---|---|---|
| Vikinzi | 40 | 14 | dama, 2 topa, lovac, 2 skakača, 5 brodova, 2 pješaka |
| Rim | 40 | 10 | 2 dame, 2 topa, 2 lovca, 3 broda |
| Mali | 40 | 13 | dama, 2 topa, 2 lovca, skakač, 6 brodova |
| Egipat | 40 | 12 | dama, top, 3 kočije, lovac, skakač, 4 broda |
| Perzija | 40 | 9 | 2 dame, top, 2 kočije, skakač, slon, deva |
| Indija | 40 | 13 | 2 dame, 2 slona, 8 brodova |
| Mongoli | 39 | 14 | 13 skakača |
| Kina | 40 | 12 | dama, 3 topa, kočija, 2 stražara, 4 broda |
| Polinežani | 40 | 13 | 2 dame, 3 lovca, 6 brodova, pješak |

Sijuksi, Maje i Inke nemaju topove ni slonove.

Svaki narod počinje na svojem dijelu karte, a oblik početnog položaja prati oblik zemlje. Točna polja su u datoteci KARTE.md. U početnom položaju nijedan kralj nije napadnut.

## 10. Online igra

- Server provjerava svaki potez. Tuđi odabir nitko ne vidi prije odigravanja kruga.
- Za odabir poteza ima 40 sekundi. Onaj tko je napravio sobu (domaćin) može prije početka upisati drugo vrijeme, od 10 do 600 sekundi. Broj poteza je uvijek isti: jedan po krugu.
- Tko ne odabere na vrijeme, preskače krug.
- Tko ostane bez veze, može se vratiti. Prvi krug ga čekamo do isteka vremena, a zatim ne zadržava ostale.
- Tko izađe iz igre, ne može se vratiti. Figure mu ostaju na ploči i ne miču se, a kralja i dalje treba uzeti.
- Za promociju igrač ima 20 sekundi, a inače pješak postaje dama.

## 11. Pojedinosti koje se još mogu promijeniti

U igri zasad vrijedi ovako:

1. Potez koji je propao ne računa se kao potez tom figurom, pa se njome smije igrati i u idućem krugu.
2. Red prednosti izračunava se jednom, na početku kruga, i svi ga vide prije biranja.
3. Savezi među igračima su dopušteni, ali pobjednik je samo jedan.
4. Kad sunce prelazi sa zapadnog na istočni rub, za promociju se računaju sve figure preskočene u tom pomaku.

## 12. Nation War

Nation War je igra 1 na 1, na jednom uređaju ili protiv računala. Gdje ovdje ne piše drukčije, vrijede pravila World Wara (kretanje figura, kopno, more i brodovi).

### Tijek igre

- Prije partije svaki igrač bira jednu državu. Dvije iste nisu dopuštene. Države su odvojene od naroda iz World Wara.
- Igra se naizmjence, po jedan potez. Tko počinje, odlučuje ždrijeb.
- Nema sunca ni reda prednosti.
- Potez se odigra čim igrač dodirne figuru pa polje, bez potvrde.
- Svaki igrač ima svoj sat, s istim vremenima kao u Classic Chessu (poglavlje 13). Kome istekne vrijeme, gubi. Dok se potez prikazuje i dok je igra zatvorena, satovi stoje.
- Premove protiv računala radi kao u Classic Chessu: igrač najavi jedan potez, a odigra se čim dođe na red, ako je tada dopušten. Pješak pritom postaje dama.
- Istom figurom smije se igrati više puta zaredom.
- Igrač koji nema nijedan dopušten potez preskače potez.
- Pobjeđuje tko uzme protivničkog kralja. Nema šaha ni mata.
- Neriješeno je nakon 30 krugova bez uzimanja. Krug je po jedan potez oba igrača.

### Karta

- Karta je spoj dva pravokutnika, točno onakva kakvi su u editoru. Dodatnih polja nema: pokraj manje države ploča ne postoji.
- Spajaju se sredinama stranica. Ako se ne mogu točno poravnati, manja je pola polja više ili lijevo.
- Stranica se bira prema karti svijeta. Ako su države udaljenije u smjeru istok-zapad, spajaju se bočno, a inače gore-dolje. Hrvatska je zato desno od Italije, a Egipat ispod nje.
- Gleda se obična karta svijeta, s Amerikom lijevo i Oceanijom desno. Središta država su u `igra/podaci/polozaji.js`. Izmišljena država nema mjesto na karti, pa se spaja bočno, po abecedi.
- Crno-siva polja su neutralno kopno, kao treća država. Vojske ne počinju na njima.
- Kopno države, more i neutralno kopno tri su vrste polja. U jednom potezu vrsta se smije promijeniti najviše jednom, i kad figura preskače polja ili druge figure.
- Brod na neutralnom polju staje na prvom polju i postaje stražar, kao na svakom kopnu. Stražar ostaje stražar.
- Neutralno polje nije polje promocije.

| Put u jednom potezu | Dopušteno |
|---|---|
| država, neutralno, neutralno | da |
| neutralno, država | da |
| more, neutralno | da |
| neutralno, more | da |
| država, neutralno, druga država | ne |
| država, neutralno, ista država | ne |
| država, more, neutralno | ne |
| more, neutralno, more | ne |

- Država može imati koliko god polja.

### Kretanje pješaka

- Naprijed, prema protivničkoj državi, pješak smije uvijek, i kad se time približava svojem kralju. Ukoso naprijed uvijek smije uzeti figuru.
- Natrag i u stranu smije samo ako se udaljava od svojeg kralja, kao u World Waru. Isto vrijedi za uzimanje ukoso natrag.
- Dva polja smije samo pješak uz kralja, kao u World Waru.
- Kad su države spojene gore-dolje, naprijed je dolje za gornju državu, a gore za donju.

### Promocija pješaka

Pješak se promovira kad stane na zadnje kopneno polje svojeg reda gledano prema protivniku, ako je to polje u protivničkoj državi. Kad su države spojene gore-dolje, umjesto reda gleda se stupac. Igrač bira figuru, osim kralja i broda. Računalo uzima damu.

### Države i vojske

Svaka vojska vrijedi 40 i ima još kralja. Kopnene figure počinju na kopnu, a brodovi na moru svoje države. Država uređena u editoru karata ima točno zadane položaje, iste protiv svakog protivnika. Ostale imaju zadano samo polje kralja, a figure im se slažu same: na najbliža polja, pješaci sprijeda. U početnom položaju nitko u prvom potezu ne bi smio moći uzeti kralja. To provjerava gumb Provjeri sve u editoru.

| Država | Vojska |
|---|---|
| Hrvatska | 1 × dama, 2 × top, 2 × lovac, 2 × skakač, 3 × brod, 3 × pješak |
| Bosna i Hercegovina | 1 × dama, 1 × top, 3 × lovac, 4 × skakač, 5 × pješak |
| Velika Britanija | 1 × dama, 2 × lovac, 12 × brod, 1 × pješak |
| Italija | 1 × dama, 7 × lovac, 5 × brod |
| Egipat | 1 × dama, 3 × kočija, 4 × deva, 2 × brod, 3 × pješak |
| Kina | 3 × top, 2 × brod, 21 × pješak |
| SAD | 1 × dama, 4 × top, 3 × brod, 5 × pješak |
| Rusija | 1 × dama, 3 × top, 1 × lovac, 1 × skakač, 10 × pješak |

Karte su u mapi `igra/podaci/drzave`, svaka u svojoj datoteci. Uređuju se u editoru karata: `npm run editor`.

### Kasnije, s računima (još nije programirano)

Svaki igrač bira 3 različite države po prioritetu: 1., 2. i 3.

1. Uspoređuje se 1. mjesto obojice igrača, pa 2., pa 3.
2. Na prvom mjestu gdje se razlikuju svatko dobiva svoju državu s tog mjesta.
3. Ako su sve tri iste, igrač s manjim rejtingom dobiva 1. državu, a drugi igrač 2.
4. Ako je i rejting jednak, server ždrijeba tko dobiva 1., a tko 2. državu.

Tada dolazi i otključavanje država.

## 13. Classic Chess

Običan šah na jednom uređaju ili protiv računala, s uobičajenim pravilima: rokada, en passant, promocija, šah, mat i pat. Figure su bijele i crne. Pravila su u `igra/sah.js`, odvojena od ostalih igara.

| Vrsta | Vremena |
|---|---|
| Bullet | 1 min, 1 + 1, 2 + 1, 30 sek, 20 sek + 1 |
| Blitz | 3 min, 3 + 2, 5 min, 5 + 3 (zadano) |
| Rapid | 10 min, 10 + 5, 15 + 10, 20 min, 30 min, 60 min |

- Prvi broj je vrijeme svakog igrača za cijelu partiju, a drugi sekunde koje dobiva nakon svakog svojeg poteza.
- Kome istekne vrijeme, gubi. Ako protivnik ima samo kralja, neriješeno je.
- Neriješeno je i kod pata, istog položaja po treći put, 50 poteza bez uzimanja i pomaka pješaka te kad nema dovoljno figura za mat. To igra prepozna sama.
- Dok je igra zatvorena, satovi stoje.
- Igrač bira boju ploče: jednu od gotovih ili vlastite dvije boje. Može je mijenjati i za vrijeme partije.
- **Premove:** protiv računala igrač može odabrati jedan potez unaprijed, dok računalo razmišlja. Odigra se čim dođe na red. Ako tada nije dopušten, poništava se. Pješak pritom postaje dama. Kad dva čovjeka igraju na istom uređaju, premovea nema.
- Računalo s potezom pričeka najviše oko 2 sekunde, a kad ima malo vremena kraće, da igrač stigne odabrati premove.
