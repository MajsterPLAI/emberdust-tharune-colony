# Żaropył — ekonomia

Aktualizować przy każdej zmianie balansu, budynku, synergii lub odkrycia.
Pełna logika: `LOGIKA_GRY.md`; wersja EN: `ECONOMY_EN.md`.

## Zasoby
Woda, żywność, budulec i żaropył (danina). Ludzie piją i jedzą;
morale steruje tempem pracy. Daninę noszą tragarze po drogach;
od misji 5 żaropył do daniny przywozi też łup z wypraw łupieżczych
wojska przez wrota (moduł 27) — droga grabieży może zastąpić
ekonomię, płacąc prowiantem, stratami, czujnością światów,
reputacją i ryzykiem odwetu. Od pages37 bitwę wyprawy widać na
arenie innego świata: szturm zagarnia więcej łupu kosztem strat,
odwrót wraca wcześniej z mniejszym łupem i mniejszymi stratami —
wynik areny skaluje łup i rany powrotu. Od pages38 arena ma
niespodzianki: pusty świat (10%) zwraca oddział bez łupu i strat —
tylko prowiant i czas; pościg przez wrota (12%) sprowadza wrogi
oddział za naszym do osady (zapowiedziany najazd przy bramie
i składzie); skarbiec bez straży i zasadzka płacą więcej łupu,
burza popiołu mniej, jeńcy dołączają jako tragarze, a artefakt
bramy daje +6 żaropyłu i podwójny ładunek.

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

## Grabież jako ekonomia (od misji 5)
Oddział 2/4/6 żołnierzy: prowiant 3 żywności + 2 wody/os., ok.
95–120 s za bramą, łup bazowy ok. obrona×0,9+2/os. żaropyłu do
daniny plus żywność, woda i budulec (mnożnik wyniku ×0,15–1,3).
Przykład: 4 rycerzy przeciw obronie 18 wraca zwykle z ok. 24
żaropyłu i zapasami — porównywalnie z kilkoma minutami pracy huty,
ale garnizon jest wtedy słabszy, żołnierze mogą polec (wyszkolenie
następcy kosztuje żywność), obrony rosną o 1,2 na grabież, a odwet
banitów jest coraz pewniejszy. Szczegóły: `LOGIKA_GRY.md`.
