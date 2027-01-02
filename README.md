# Chess World War

Šah na karti svijeta za 2 do 12 igrača. Svi potajno odaberu potez, a zatim se odigraju redom prednosti.

- [PRAVILA.md](PRAVILA.md): sva pravila
- [IZGLED.md](IZGLED.md): slike, boje i fontovi, za dizajnera
- [KARTE.md](KARTE.md): karte i početni razmještaj

## Pokretanje

| Naredba | Što radi |
|---|---|
| `npm start` | igra samo na ovom računalu, http://localhost:5173 |
| `npm run mreza` | igra i za mobitele na istom Wi-Fi-ju |
| `npm test` | sve automatske provjere |
| `npm run editor` | editor karata za Nation War, samo na ovom računalu, http://localhost:5180 |
| `npm run turnir` | računalo protiv računala u Nation Waru, s tablicom pobjeda po državama |
| `npm run razmjestaj` | ponovno slaže početni razmještaj nakon promjene karte ili vojske |
| `npm run dokumenti` | zatim osvježava KARTE.md i popis vojski u PRAVILA.md |

## Editor karata

Pokreni ga dvoklikom na `Editor karata.cmd` ili naredbom `npm run editor`. Ugasi ga zatvaranjem prozora ili s Ctrl + C.

- Ispravna država sprema se u `igra/podaci/drzave`, a neispravna kao skica u `alati/editor/skice`. Skica ne mijenja igru.
- Karte ostalih država svijeta su skice bez figura. U igru ulaze kad im postaviš vojsku i spremiš ih. Napravljene su naredbom `node alati/editor/iz-granica.js <datoteka>` iz granica projekta Natural Earth (javno vlasništvo). Naredba preskače države koje već postoje.
- Na vrhu se bira Nation War ili World War. Promijenjena karta World Wara sprema se u `igra/podaci/svjetovi` i zamjenjuje izvornu, a skica je u `alati/editor/skice-svijeta`. Izvorne karte ostaju netaknute i mogu se vratiti.
- Nakon promjene karte World Wara ponovno pokreni server igre, da je vide i online sobe.
- Stare verzije su u `alati/editor/kopije` i `alati/editor/kopije-svijeta`. Ne šalju se na GitHub.
- Nakon promjene vojski pokreni `npm run dokumenti` da se osvježi popis u PRAVILA.md.
- Server igre ne šalje mapu `alati`, pa editor nije dostupan na Renderu.

## Mape

- `igra`: pravila, figure i karte
- `izgled`: ono što igrač vidi
- `server`: online sobe
- `testovi`: automatske provjere

## Internet

Render čita `render.yaml`. Nova verzija objavljuje se u Renderu gumbom Manual Deploy. Tada se prekidaju partije u tijeku.
