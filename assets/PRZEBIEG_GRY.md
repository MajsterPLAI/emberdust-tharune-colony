# Żaropył — przebieg gry

Aktualizować przy każdej zmianie kampanii, endless, bramy lub odkryć.
Wersja EN: `GAME_FLOW_EN.md`; pełna logika: `LOGIKA_GRY.md`.

## Start
Telefon: jeden ekran — 3 karty (Kampania / Endless / Wolna gra),
podsumowanie wyboru, wielkie Graj; misje, plansze, seed i przeciwnik
pod „Więcej opcji”. Kontynuacja zapisu ma pierwszeństwo na przycisku.

## Kampania (10 misji, drzewo decyzji)
Misje 1–3 uczą podstaw: droga, huta, tragarze, woda, żywność, obrona.
Karty odkryć bez światów. **Misja 4: pierwszy inny świat** przez
Bramę Popielisk (biom misji, karty światów, ekspedycje z bonusem
świata docelowego). **Misja 9: łączenie światów w jedno lenno** —
dziedziczenie zapasów, tragarzy i do czterech budynków z auto-drogą.
Decyzje po misjach zmieniają kolejne (reputacja frakcji, modyfikatory).

## Endless i multiplayer
Etapy daniny bez końca; mapa rośnie chunkami z seeda (wschód/południe),
każdy chunk: frakcja, biom świata i świeże karty odkryć. Dyrektor SI
dobiera zdarzenia i decyzje (w tym aktywację wrót) do stylu gracza.
Multiplayer asynchroniczny: wspólny seed, duch rywala, kod ZAR1;
hot-seat na jednym urządzeniu. Sieciowy na żywo wymaga serwera.

## Mgła wojny w przebiegu gry
Plansza 48×34: osada na zachodzie na odkrytej ziemi, wschód i
południe w czarnej mgle. Odkryty teren poza wzrokiem przyciemnia
się jak pamięć, w zasięgu wzroku jest jasny; własne budynki i
ludzie zawsze widoczni. Budować i zbierać można tylko na odkrytej
ziemi, więc zwiad kasztelanem/wojskiem otwiera nowe skały i złoża;
minimapa pokazuje procent odkrycia. Chunk endless dokłada ziemię
w mgle.

## Brama w przebiegu gry
Adresy znaków odblokowuje kampania; ekspedycje (zwiad/handel/naukowcy)
wracają z łupem, ładunkiem adresu i wydarzeniem: handel, sojusznik
Talu albo zagrożenie. Synergie par przy pierścieniu wzmacniają
łańcuchy przez całą grę. Od misji 5 panel Bramy (i skrót z panelu
Wojska) otwiera wyprawy łupieżcze: oddział wojska grabi inny świat
i wraca z łupem liczonym do daniny albo z ranami i stratami;
pierwsza wyprawa misji waży na reputacji, a ograbiony świat może
wysłać zapowiedziany odwet. Grabież może zastąpić ekonomię —
to decyzja gracza, nie wymóg misji. Bitwę widać na arenie innego
świata w panelu Bramy (pages37): toczy się sama, rozkazy szturm
i odwrót zmieniają łup, rany i poległych, a gracz może wrócić do
osady i zostawić bitwę samą sobie. Od pages38 za wrotami czekają
niespodzianki areny: pusty świat bez łupu i walki, wrogi oddział
wracający za naszym przez wrota do osady, skarbiec bez straży,
burza popiołu, zasadzka, jeńcy dołączający do lenna i artefakt
bramy — zdarzenie widać na arenie i w dzienniku.

Aktualizacja 31.12.2026: świat każdej misji od 4 jest stały i widoczny
na planszy (barwa ziemi + flora): m4 Morze Rosy, m5 Ogrody Talu,
m6/m8 Kuźnia głębi, m7 Cisza lodu, m9 światy połączone ćwiartkami
barw w jedno lenno, m10 Morze Rosy. Menu misji pokazuje świat za
bramą przed startem.

Aktualizacja 31.12.2026 (akty IV–VI): kampania ma 20 misji.
Po ratunku kolonii (m10) brama otwiera adresy światów: lód (m11)
i ogień (m12) równolegle, morze (m13), burza (m14) i głębia (m15)
równolegle, miasto Gildii (m16), oblężenie (m17) i ogrody Talu
(m18) równolegle, wojna frakcji (m19) i finał na Tronie światów
(m20) nad wielkim ryjowcem. Każda misja: własna plansza, filmik
intro świata z lektorem, unikalny budynek i jednostka, zagadka
świata w panelu Bramy, zdarzenia klimatu planszy, decyzja po
misji. Test kampanii 11–20 w headless Chrome przeszedł w całości.

Aktualizacja 02.01.2027 (pages43): gra zaczyna się bramką
intro z głosem seniora (obejrzyj albo pomiń, PL/EN), muzyka
„Karawana światów” gra z zapętlonych plików OGG ze stemem
bojowym wchodzącym przy alarmie, a modal decyzji kasztelana
w wersji EN jest w całości po angielsku.
