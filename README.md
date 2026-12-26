# Šah svijeta

Šah na karti svijeta za 2 do 12 igrača. Svi potajno odaberu potez, a zatim se odigraju redom prednosti.

- [PRAVILA.md](PRAVILA.md): sva pravila
- [KARTE.md](KARTE.md): karte i početni razmještaj

## Pokretanje

| Naredba | Što radi |
|---|---|
| `npm start` | igra samo na ovom računalu, http://localhost:5173 |
| `npm run mreza` | igra i za mobitele na istom Wi-Fi-ju |
| `npm test` | sve automatske provjere |
| `npm run razmjestaj` | ponovno slaže početni razmještaj nakon promjene karte ili vojske |
| `npm run dokumenti` | zatim osvježava KARTE.md i popis vojski u PRAVILA.md |

## Mape

- `igra`: pravila, figure i karte
- `izgled`: ono što igrač vidi
- `server`: online sobe
- `testovi`: automatske provjere

## Internet

Render čita `render.yaml`. Nova verzija objavljuje se u Renderu gumbom Manual Deploy. Tada se prekidaju partije u tijeku.
