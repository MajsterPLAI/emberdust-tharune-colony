# Żaropył — ekonomia

Aktualizować przy każdej zmianie balansu, budynku, synergii lub odkrycia.
Pełna logika: `LOGIKA_GRY.md`; wersja EN: `ECONOMY_EN.md`.

## Zasoby
Woda, żywność, budulec i żaropył (danina). Ludzie piją i jedzą;
morale steruje tempem pracy. Daninę noszą wyłącznie tragarze po
drogach — brama ani odkrycia jej nie teleportują.

## Łańcuchy produkcji
- Żaropył: popielisko → huta → skład (danina).
- Żywność: oranżeria (kłosy) → piekarnia → skład; sad, pasieka, młyn
  dokładają paczki noszone przez tragarzy.
- Woda: wieża rosy (beczki) → cysterna/skład; studnia, akwedukt,
  fontanna, destylarnia dokładają paczki i pojemność.
- Budulec: kamieniołom (bloki) → skład; cegielnia, ciesielnia,
  mennica dokładają paczki.
- Broń: ruda (kamieniołom) → huta → kuźnia → zbrojownia (karta
  odkrycia) → koszary; pełny łańcuch: szkolenie +10% ekstra.

## Efekty budynków (fx)
Dodatki działają tylko przy drodze do składu; suma przez `bldFx()`
z limitami (praca, produkcja, tragarze, wojsko, morale, cisza itd.).
Do tej samej sumy wchodzą synergie Bramy (moduł 24), karty odkryć
i biom świata (moduł 25) — jeden system limitów chroni balans.

## Synergie Bramy
Pary łańcucha przy pierścieniu budzą rezonans (uśpiona → śpiewająca):
Karawana bramna, Rosa wrót, Spichlerz światów, Kuźnia pierścienia,
Pieśń Talu, Straż wrót. Ładunek adresu (0–3) z ekspedycji otwiera
bogatsze chunki endless.

## Mgła a ekonomia
Budować, kłaść drogi (też auto-drogę) i zbierać żaropył można tylko
na odkrytej ziemi — nieodkryte złoża i skały za czarną mgłą nie
istnieją dla tragarzy, dopóki zwiad ich nie odsłoni. Wieże i
obserwatorium to inwestycja w zasięg wzroku, nie tylko obrona.

## Odkrycia i światy
2–3 karty tylko na misję/chunk: zbrojownia, jednostki, ekonomia,
światy (wodny, zielony, lodowy, wulkaniczny) z własną ekonomią
i zagrożeniem. Misje 1–3 bez kart światów, misja 4 pierwszy inny
świat, misja 9 łączenie światów w jedno lenno (dziedziczenie
zapasów, ludzi i budynków).

Aktualizacja 31.12.2026: Zbrojownia pierścienia jest budynkiem z karty
odkrycia (18 wody + 5 budulca, tylko etap z kartą): szkolenie +8%,
wojsko +4%; sama karta +4%/+2%, pełen łańcuch broni (z postawioną
zbrojownią) dokłada +10% szkolenia. Światy misji są stałe (m4 wodny,
m5 zielony, m6/m8 wulkaniczny, m7 lodowy, m9 połączone: pojemność
wody +20, żywność dłużej, ciszej, produkcja +3%, morale +3).
