# Izgled igre

Upute za dizajnera. Slike, boje, fontovi i veličine mijenjaju se bez diranja koda igre.

## Zamjena slika

Sve slike su u mapi `izgled/slike`. Sadašnje su jednostavne zamjene.

1. Napravi sliku s **istim imenom** kao u popisu. Vrsta smije biti `webp`, `png`, `jpg` ili `svg`.
2. Stavi je u `izgled/slike` i obriši staru s istim imenom.
3. Osvježi stranicu.

Ako ostanu dvije s istim imenom, vrijedi prva po ovom redu: webp, png, jpg, svg.

**Na slikama nema teksta ni gumba.** Ime igre, natpisi i brojevi na medaljama pravi su tekst preko slike, jer se prevode i mijenjaju. Sve osim pozadine treba imati prozirnu podlogu.

Druga veličina neće ništa pokvariti: slika se smanji ili poveća da stane, bez razvlačenja. Najbolje je zadržati isti omjer širine i visine.

| Ime | Veličina (px) | Što je |
|---|---|---|
| `pozadina` | 1920 × 1080 | pozadina preko cijelog zaslona; na mobitelu se vidi samo sredina |
| `logo` | 960 × 260 | ukrasna podloga ispod imena igre; sredina mora ostati mirna da se ime čita |
| `konj` | 480 × 480 | lijevi lik, gleda udesno |
| `slon` | 480 × 480 | desni lik s krunom, gleda ulijevo |
| `medalja-1` | 96 × 128 | zlatna medalja; broj dolazi na sredinu kruga, 84 px od vrha |
| `medalja-2` | 96 × 128 | srebrna medalja, isto |
| `medalja-3` | 96 × 128 | brončana medalja, isto |
| `ikona-macevi` | 96 × 96 | gumb Nation War |
| `ikona-globus` | 96 × 96 | gumb World War i desna ljestvica |
| `ikona-skakac` | 96 × 96 | gumb Classic Chess |
| `ikona-pravila` | 96 × 96 | gumb Rules |
| `ikona-kruna` | 96 × 96 | lijeva ljestvica |
| `ikona-igraci` | 96 × 96 | gumb Players |
| `ikona-postignuca` | 96 × 96 | gumb Achievements |
| `ikona-statistika` | 96 × 96 | gumb Stats |
| `ikona-postavke` | 96 × 96 | gumb Settings |
| `ikona-zaslon` | 96 × 96 | gumb Full screen |

## Boje, fontovi i veličine

- `izgled/tema.css`: početni zaslon, igra i prozori. Uz svaku skupinu piše čemu služi. Na dnu su veličine za mobitel.
- `izgled/tema-ploce.js`: boje ploče i figura, i ploče koje se nude u Classic Chessu (`BOJE_SAHA`).
- Boja svakog naroda je uz narod, u mapi `igra/podaci`.

Novi font (`woff2`) stavi u mapu `izgled/fontovi`, dodaj ga na vrh datoteke `tema.css` s `@font-face` i upiši njegovo ime u `--font-pocetna`.

## Ostalo

- `izgled/pocetna.css` je raspored početnog zaslona, a `izgled/stil.css` raspored igre. Ploča običnog šaha je u `izgled/klasicni.css`.
- Ime igre piše samo u `igra/ime.js`.
- Tekstovi su u mapi `izgled/tekstovi`.
- Podaci ljestvica su probni, u `izgled/podaci/probni-igraci.js`.
