# Żaropył — raport testu na widoku telefonu 390×844

Data: 31 grudnia 2026, ok. 12:20–12:45 CET. Środowisko: sonda przeglądarkowa
audytu artefaktu (widok telefonu 390×844, dotyk), nie fizyczny telefon.
Malowane sprite'y budynków i ludzików oraz głos lektora bez zmian.
Nic nie publikowano na zewnątrz. Zgodnie z zasadą „najpierw diagnoza,
potem »teraz zmień«” w tym przebiegu nie zmieniano kodu gry — raport
jest podstawą do decyzji o poprawkach.

## Co przetestowano i wynik

1. **Start** — ekran startowy telefonu: Kampania / Endless / Wolna gra,
   „▶ Graj — misja 1” jednym stuknięciem. Plansza z malowanymi sprite'ami
   widoczna od razu, bez czarnego ekranu. OK.
2. **Kampania, misja 1 „Nadanie lenna”** — prowadzone stawianie huty
   żaropyłu (✓ Postaw / ⟳ Inne / ✕ Zakończ), koszt pobrany (woda 84→68,
   budulec 34→31), cel przeszedł na oranżerię, oranżeria postawiona
   z banera celu. OK.
3. **Ruch ludzików/tragarzy** — po ~45 s danina 20/40, po kolejnych
   ~55 s 40/40; tragarze widoczni na planszy, popup „+7 żywności”.
   Misja ukończona w 2:18, 2 gwiazdki, wykres lenna, odblokowana misja 2. OK.
4. **Cel misji** — baner „Następny cel” zawsze na górze, stuknięcie
   zaczyna realizację (prowadzone stawianie). OK.
5. **Menu ☰** — pełnoekranowe: Wróć do gry, zmiana trybu, restart,
   Zapisz i wyjdź, tempo 1×/2×/3×, dźwięk, muzyka, lektor, język,
   panele, kronika, zasady. OK (uwaga a11y niżej).
6. **Zapis i Kontynuuj po przeładowaniu** — ☰ → „Zapisz i wyjdź” →
   przeładowanie strony → „▶ Kontynuuj zapis” przywróciło misję 2
   (danina 0/60, budulec 40, cel huty). OK.
7. **Kamera** — panel Kamery: obrót w lewo/prawo działa (plansza obraca
   się, kompas reaguje), „Cała mapa” działa, zoom +/- obecny.
   Szczypania i skrętu dwoma palcami sonda nie umie — nieprzetestowane.
8. **Mgła wojny** — osada i własne budynki jasne nad mgłą, reszta
   przyciemniona; panel Celu: „odkryto 18–20%”. OK.
9. **Decyzja kasztelana / drzewo decyzji** — drzewo widoczne w menu
   kampanii (10 misji, gałęzie aktów II–III, reputacja 4 frakcji).
   Decyzja po misji 1 istnieje, ale patrz BUG 1 — łatwo ją zgubić.
10. **Wolna gra** — start z menu ☰, prowadzone stawianie huty, danina
    planszy. OK.
11. **Endless** — start z menu ☰, inna (zieleńsza) plansza, cel huty,
    mgła 18%. Rozrost mapy chunkami w krótkim teście nieosiągalny.
12. **Błędy konsoli** — zero błędów i ostrzeżeń we wszystkich krokach
    (jedyny zewnętrzny request: fonty Google, blokowane w audycie —
    na opublikowanej stronie ładują się normalnie).

## Bugi i uwagi (kroki odtworzenia)

### BUG 1 (ważny): decyzja kasztelana ginie po „Następna misja”
Kroki: ukończ misję 1 na telefonie → ekran „MISJA UKOŃCZONA” →
stuknij widoczny od razu przycisk „▶ Następna misja”.
Skutek: misja 2 startuje od razu, a panel decyzji („🌳 Pierwsza danina,
pierwszy wybór”, renderowany w `12-story-simulation.js` do `#endDecision`)
jest na telefonie **pod zgięciem ekranu**, pod przyciskami. Start nowej
misji wywołuje `clearPendingDecision()` (`15-ui-menu-save-narrator.js`),
więc niepodjęta decyzja kasuje się bezpowrotnie — bez reputacji i modów
na kolejne misje. Przeładowanie strony decyzję ratuje (modal wraca),
ale naturalny przycisk „Następna misja” ją niszczy.
Propozycja: przenieść panel decyzji nad przyciski końca misji albo
zablokować „Następna misja” do czasu wyboru (z widocznym powodem).

### UWAGA 2: „Cała mapa” nie wypełnia ekranu telefonu
Kroki: Kamera → Cała mapa. Plansza zajmuje ok. 1/4 szerokości ekranu
w środku czarnej mgły; dopasowanie zoomu liczone jest jak pod duży
stage, nie pod 390 px. Propozycja: fit do szerokości viewportu.

### UWAGA 3: dolna część canvasu to czarna pustka w domyślnym kadrze
Canvas ma 382×686, a romb planszy zajmuje górne ~55%; dolne ~35%
ekranu to czerń. Domyślny zoom/kadr na telefonie mógłby być większy
albo wyśrodkowany w pionie. (Może być świadomy kadr pod szufladę
paneli — do decyzji Mar.)

### UWAGA 4: tryb stawiania zostaje po postawieniu budynku
Po „✓ Postaw” pasek stawiania tego samego budynku zostaje aktywny;
drugie stuknięcie stawia drugą hutę i pobiera koszt ponownie.
Typowe dla RTS, ale przy prowadzonych celach misji może zaskoczyć.

### UWAGA 5 (a11y): przyciski 🔊 i 🎙 w menu ☰ bez nazwy
W menu gry przyciski efektów i lektora nie mają aria-label (sonda
zgłasza je jako nienazwane); w HUD desktopowym etykiety są.

## Wydajność i pamięć (analiza kodu + obserwacja)

- Profil telefonu (`01-core.js`): `PERF_MOBILE` (dotyk / ≤980 px /
  ≤4 GB RAM / ≤4 rdzenie / saveData) → DPR cap 1,75 (boost do 2,25
  przy zbliżeniu, z blokadą po przycinkach), bez `ctx.filter` na
  postaciach, limit cząstek 56, HUD co 0,25 s, autosave co 15 s.
- Wypieki canvas: teren 48×34 przy TS=40 na telefonie ≈ 2000×1440
  (~11,5 MB na warstwę RGBA); warstwy pośrednie zwalniane
  (`width=0`), patch terenu zamiast pełnego wypieku przy drodze,
  throttle wypieku 140 ms, Endless obniża TS wraz z polem mapy,
  więc pamięć wypieku jest stała.
- Cache z limitami LRU: propy, kafelki żaropyłu (340), odłamki (512),
  aprony budynków w WeakMap; stare warstwy tła/atmosfery zwalniane.
- Alokacje per klatkę: pętla ma pule obiektów (`_savedPool`,
  `_moversList`), sortowanie bytów po głębi w miejscu; HUD i minimapa
  nie rysują się co klatkę. Nie znaleziono oczywistego wycieku.
- Assetów łącznie 8,9 MB: grafiki WebP 3,9 MB, lektor MP3 3,8 MB
  (intro PL 1,1 MB + EN 1,2 MB), kod JS/CSS/HTML 1,2 MB. Na starcie
  sonda widziała 51–52 obrazów, 0 uszkodzonych.
- Odzyskiwanie po utracie kontekstu canvasu i powrocie z tła jest
  obsłużone (`contextlost/restored`, `visibilitychange`).

## Nieprzetestowane

- Fizyczny telefon: realne FPS, nagrzewanie, gesty (szczypanie, skręt
  dwoma palcami), dźwięk i lektor „na ucho”, zachowanie w webview
  Muse i na GitHub Pages.
- Długa rozgrywka: najazdy, ryjowiec, walka, misje 3–10, światy od
  misji 4, łączenie w misji 9, rozrost Endless chunkami, multiplayer
  asynchroniczny (kod ZAR1) i hot-seat.
- Decyzja wydarzeniowa w trakcie misji (modal) — nie wystąpiła
  w misji 1 w czasie testu.

## Status naprawy (31 grudnia 2026, po raporcie)

- **BUG 1 — naprawiony:** panel decyzji kasztelana (`#endDecision`)
  przeniesiony na górę ekranu końca misji (pod tytuł, przed epilog
  i wykres), arkusz otwiera się od góry, więc na 390×844 opcje widać
  bez przewijania w ciemno. Przyciski następnej misji pojawiają się
  dopiero po wyborze; „Powtórz misję”, „Następna misja” i start nowej
  gry z menu nie kasują niepodjętej decyzji po cichu — pierwsze
  stuknięcie uzbraja ostrzeżenie, drugie świadomie pomija decyzję,
  a panel/modal mają osobne „Pomiń decyzję” z potwierdzeniem.
  Wyjście do menu pokazuje decyzję jako modal nad menu kampanii.
  Przyczyna źródłowa widocznego przycisku: `.bigbtn{display:block}`
  przebijało atrybut `hidden`, więc legacy „▶ Następna misja” była
  widoczna mimo `hidden=true` — dodano `.bigbtn[hidden]{display:none}`.
- **UWAGA 4 — naprawiona:** po postawieniu budynku tryb stawiania
  kończy się sam (pasek znika, drugie stuknięcie wybiera obiekt);
  anulowanie „✕ Zakończ” też kończy tryb z komunikatem. Droga
  i rozbiórka (malowanie) bez zmian.
- **UWAGA 5 (a11y) — naprawiona:** przyciski 🔊 i 🎙 w menu ☰ mają
  `aria-label` PL/EN (te same nazwy co w HUD).
- UWAGI 2–3 (kadr „Cała mapa” / czarna pustka) bez zmian w tej rundzie.
- Zapis bez zmian: `zaropyl-autosave-v4` / `zaropyl-campaign-v1`;
  limity wydajności i cache bez zmian. Nic nie publikowano na zewnątrz.

## Runda naprawcza testu kampanii (31 grudnia 2026)

Test sondą 390×844, kampania od misji 1 do startu misji 3:

- **Softlock misji 2 — naprawiony.** Przyczyna: tragarze zbierają tylko
  z odkrytych złóż, a na starcie misji 2 (i 6 oraz 10) żadne odkryte
  złoże nie było osiągalne drogą — huta stała, danina 0/60. Generator
  terenu gwarantuje teraz kieszeń popieliska ze złożem tuż za końcem
  wschodniej drogi (odkrytą od startu) na każdej planszy; symulacja
  m1–m10: wszędzie ≥113 osiągalnego surowca na starcie. W grze po
  postawieniu huty danina rosła (25/60 po ~40 s), misja 2 ukończona.
  Zabezpieczenie: gdy połączona huta nie ma osiągalnego odkrytego
  złoża, chip celu i przyczyna przestoju huty mówią wprost o zwiadzie
  kasztelanem albo dociągnięciu drogi, zamiast milczeć.
- **Auto-spot / zajęte pole — naprawione.** Ludzie nie blokują już
  zamówienia budynku (po budowie ustępują spod bryły), więc proponowane
  pole nie staje się „zajęte” przez tragarza ani banitę w mgle.
  Pierścienie proponowanych miejsc walidowane na bieżąco, dziedziczenie
  budynków podbija wersję dróg (cache łączności). Tekst zasad poprawiony.
- **Sprzeczne podpowiedzi — ujednolicone.** ★ w docku respektuje krok
  samouczka i narzędzie bieżącego celu z chipa; powody mówią prawdę
  („lenno nie ma jeszcze oranżerii” ≠ „żywności jest mało”). Panel zadań
  misji pokazuje ten sam następny krok co chip (huta jako warunek
  wstępny, kryzysy). W misji 2 chip i dock zgodnie wskazywały cysternę.
- **Decyzja pomijana — naprawiona.** Triggery wydarzeń oparte o postęp
  daniny: m1 przy 15 żaropyłu (wcześniej czas 150 s — szybki gracz
  kończył misję przed wydarzeniem), m3/m5/m8 mają alternatywny trigger
  postępu. W teście wydarzenie m1 („Wędrowiec z popielisk”) i m2
  („Susza w dolinie”) pojawiły się przed końcem misji i pauzowały grę.
- **Hitboxy — sylwetki.** Wybór, rozkazy, rozbiórka i tooltip idą
  najpierw po sylwetce malowanego sprite'a (dach budynku, postać),
  potem po kaflu; banita tylko gdy widoczny w mgle. Sprite'y bez zmian.
  Stuknięcie w środek planszy wybrało kasztelana z paskiem rozkazów.
- **Lokalizacja EN — domknięta.** Krytyczny brak przecinka w
  `EN_PATTERNS` wywalał tłumaczenie każdego tekstu spoza słownika.
  Audyt programowy wszystkich stringów: dopisano ~450 tłumaczeń
  (decyzje, wydarzenia, odkrycia, endless/multiplayer, zasady, aria)
  i wzorce komunikatów dynamicznych. Menu, HUD (EMBERDUST/SUBJECTS),
  chip i pasek stawiania sprawdzone na żywo w EN.
- **HUD — rozjazdy naprawione.** Etykiety zasobów mieszczą się
  w kolumnach (bez ikon na telefonie, PL i EN), chip celu zostawia
  kolumnę przyciskom kamery także w trybie stawiania, przyciski końca
  misji są w normalnym przepływie i nie przykrywają celów.
- Przebieg testu: misja 1 ukończona (wydarzenie + decyzja „Zapas dla
  ludzi”), misja 2 ukończona (huta, cysterna, chaty, wydarzenie,
  decyzja „Pieśń ciszy”), start misji 3, przełączenie EN w grze.
  Bez błędów konsoli. Nadal bez fizycznego telefonu: realne FPS,
  nagrzewanie, gesty pinch/twist i audio „na ucho” do sprawdzenia
  na urządzeniu; misje 4–10, światy, Endless i multiplayer poza tą
  rundą. Sprite'y i lektor bez zmian; nic nie publikowano na zewnątrz.

## Runda pages10 — kampania EN po notatkach błędów (31.12.2026)

Widok telefonu 390×844, wersja EN, dotykowe przyciski gry:
misja 1 ukończona w 3:26 (2/3 gwiazdki, danina 40/40), decyzja
kasztelana widoczna bez przewijania, jeden przycisk misji 2,
odprawa misji 2 z celami. Misja 2: huta → cysterna → oranżeria
→ chata, ukończona w 4:01 (3/3 gwiazdki, danina 100/50,
żywność 49/80, morale 94%, maks. hałas 12%), bez zastoju daniny
i kryzysu żywności. Duch huty/oranżerii stał z odstępem od brył,
pasek mówił wprost o auto-drodze i trasie tragarzy, chip
diagnozował etap daniny. Po misji 2 odprawa misji 3 i kamera
całej mapy w kadrze ±45°. Bez błędów konsoli, bez poziomego
przewijania. Nadal do sprawdzenia na fizycznym telefonie:
FPS, nagrzewanie, pinch/twist i audio na ucho.

## Runda pages11 (31.12.2026, ok. 14:20 CET)

Widok telefonu 390×844: misja 1 (huta postawiona z paska, woda
84→68, budulec 34→31, cel oranżerii), cała mapa kompasem, wolna
gra z menu. Bez błędów konsoli. UWAGA 3 domknięta: mgła
nieodkryta to ciepły popiół z dryfami i iskrami (alfa 255, teren
nadal ukryty), kadr osady niżej i bliżej (zoom 2,8, środek 53%).
Wydajność: teren, mgła i wypieczone klify/terytorium rysują tylko
wycinek w kadrze; winieta atmosfery odpada przy rysowaniu >16 ms.
Sprite'y i lektor bez zmian; fizyczny telefon nadal do sprawdzenia.


## Runda pages12 — priorytety kampanii 3–10 (31.12.2026)

Widok telefonu 390×844 w audycie/probe: menu pokazuje całą szerokość
rdzenia osady bez uciętej wieży rosy; start misji 1 pokazuje osadę,
ducha huty i pierścień sugerowanego miejsca między chipem celu
a paskiem stawiania; kompas pokazuje całą mapę w bezpiecznym kadrze.
Bez błędów konsoli i poziomego przewijania. Testy źródłowe/Node:
składnia wszystkich modułów JS, złożone komunikaty EN auto-drogi,
rywala, wody, głodu i hałasu. Nie rozegrano w tej rundzie pełnych
misji 3–10; fizyczny telefon, FPS/nagrzewanie, pinch/twist i audio
na ucho nadal wymagają sprawdzenia na urządzeniu. Sprite'y i lektor
bez zmian; nic nie publikowano na zewnątrz.
Licznik graczy/wizyt (Abacus, bez konta) dodany do menu; w audycie
sieć zewnętrzna jest blokowana, więc linia statystyk ukrywa się
po cichu — do potwierdzenia na publicznym linku.

## Runda pages15 — notatki gry od zera (31.12.2026)

Gra od zera na wersji GitHub Pages (misje 1–2 ukończone) dała listę
usterek; naprawiono w tej rundzie, sprite'y i lektor bez zmian:

- **Klik „Postaw”** — duch podążał za kursorem aż pod panel i lądował
  w mgle, więc pierwszy klik tylko ratował ducha, a czerwony komunikat
  zostawał. Wejście kursora na pasek stawiania przywraca ostatnie
  dobre pole, komunikat błędu znika od razu po naprawie miejsca —
  jeden klik buduje.
- **Reset kampanii / następna misja** — skutki decyzji liczą się tylko
  z misji przed bieżącą, więc stary zapis nie przecieka do powtórki
  misji 1. „Następna misja” to bezpośredni następca ukończonej misji
  (nie front kampanii — wcześniej powtórka misji 1 proponowała misję
  11), menu proponuje front kampanii, a „🌳 Nowa kampania od zera”
  jest na wierzchu panelu kampanii i czyści też autosave
  i dziedziczenie światów. Decyzja podjęta wcześniej jest tak
  oznaczona, nie wygląda na narzuconą.
- **Liczby daniny** — nagłówek, cel misji, menu i podsumowanie
  pokazują tę samą efektywną daninę (wcześniej 50 w nagłówku i 40
  w celu). Żywność startowa nie przekracza pojemności (nie ma już
  92/80), postęp celów pokazuje prawdę (57/40, nie przycięte 40/40).
- **Układ pionowy** — zdublowane zakładki Kampania/Wolna gra usunięte
  (zostają karty trybów), przyciski końca misji są przed wykresem
  i statystykami, w portrecie tabletu canvas kończy się przy mapie,
  a dock i panele wchodzą na ekran bez pustej przestrzeni.
- **Napięcie misji** — kopanie i kroki na popielisku hałasują
  wyraźnie mocniej (wcześniej maks. 2% i ryjowiec był dekoracją),
  gwiazdki misji 1–2 są trudniejsze (7 minut; cisza 45%; spichlerze
  55). Rozdziały kroniki nie wyskakują jeden po drugim, a modal
  decyzji mówi wprost: jeden klik wybiera i stosuje skutki.
  „Kasztelanie” to poprawny wołacz — bez zmian.

## Runda pages16 — tryb termiczny telefonu (31.12.2026, praca w tle)

Test sondą 390×844: kampania misja 1 (huta z paska „✓ Postaw”,
tempo 2×, po ~40 s danina 15/40 i wydarzenie decyzyjne
„Wędrowiec z popielisk” przed końcem misji, chip celu przeszedł
na oranżerię), potem menu ☰ → Wolna gra → start z prowadzonym
stawianiem huty. Bez błędów konsoli i poziomego przewijania.
Sprite'y i lektor bez zmian; nic nie publikowano na zewnątrz.

- **Tryb termiczny (`PERF_TIER`)** — gdy rysowanie na telefonie
  trwale przekracza 14 ms (ok. 1,5 s, nie pojedyncza ciężka klatka
  wypieku terenu), gra zdejmuje tylko dekoracje: pełnoekranową
  winietę atmosfery, połowę cząstek (limit 56→28) i połowę
  odświeżeń HUD (0,25→0,5 s). Powrót do pełnej jakości po ok. 3 s
  rysowania poniżej 9 ms; obniżony wcześniej DPR nie wraca w górę.
  Wcześniej winieta odpadała dopiero powyżej 16 ms, a HUD i cząstki
  nie miały lżejszego trybu — telefon, który raz się nagrzał,
  trzymał pełne obciążenie do końca sesji.
- Usunięte martwe odwołanie do nieistniejącego przycisku ramki
  (`btnBoxSel`); ramka wojska to nadal Shift+przeciąganie.
- Wersja plików podniesiona do `pages16` we wszystkich linkach
  CSS/JS (ochrona przed mieszanymi wersjami z cache telefonu).
- Nadal do sprawdzenia na fizycznym telefonie: realne FPS,
  nagrzewanie, pinch/twist i audio na ucho; misje 3–20 i rozrost
  Endless poza tą rundą.

## Runda pages17–18 — kompas, alokacje i przejście kampanii 1–20 PL/EN (31.12.2026, praca w tle)

Test sondą 390×844: kampania misja 1 (huta z paska „✓ Postaw”,
danina 15/40 po ~45 s, wydarzenie „Wędrowiec z popielisk” przed
końcem misji, wybór zastosowany jednym klikiem), potem menu ☰ →
Wolna gra (prowadzone stawianie huty, chip ostrzegł o żywności
przed kryzysem). Bez błędów konsoli i poziomego przewijania.
Sprite'y i lektor bez zmian; nic nie publikowano na zewnątrz.

- **Kompas / cała mapa — naprawione.** Stuknięcie kompasu tuż po
  zmianie UI (postawienie budynku, chip celu zmienił wysokość)
  kadrowało na cache'u bezpiecznego prostokąta sprzed zmiany
  (350 ms), więc plansza lądowała mała w środku pustego tła
  i dopiero drugie stuknięcie pokazywało całą mapę w kadrze.
  `camFit()` czyści teraz ten cache tak jak `camHome()` od dawna.
  Uwaga: w sondzie pierwszy kadr po obrocie o 45° nadal jest węższy
  niż po drugim stuknięciu — do dalszej diagnozy na urządzeniu.
- **Mniej alokacji na telefonie.** Pętle bytów i kolejki budowy
  w `draw()` nie tworzą już domknięcia (IIFE) na każdy byt
  w każdej klatce — obsługa błędu warstwy wydzielona do
  `layerError()`, izolacja błędów bez zmian. Lista kluczy stanu
  w `draw()`, grupy ticku symulacji (`stepSim`) i grupy migawki
  interpolacji (`snapshotMovers`) to reużywane tablice zamiast
  nowych 60–180×/s; mniej pracy dla GC w środku rysowania.
- Wersja plików podniesiona do `pages18` we wszystkich linkach
  CSS/JS (ochrona przed mieszanymi wersjami z cache telefonu).
- Nadal do sprawdzenia na fizycznym telefonie: realne FPS,
  nagrzewanie, pinch/twist i audio na ucho; misje 3–20 i rozrost
  Endless poza tą rundą.

- **Przejście kampanii 1–20 PL/EN (harness Node + sonda).** Wszystkie
  20 misji: start, prowadzone postawienie huty i 240 s symulacji —
  danina płynie w każdej, bez softlocka i błędów; domknięcie celów
  → ekran końca → decyzja po misji → wybór działa 1–19, finał m20
  bez decyzji. Wydarzenia w misjach m1–m20 wyzwalają się i stosują
  skutki; zagadki m11–m20: zła odpowiedź nie przesuwa kroku, dobre
  rozwiązują i zaliczają cel; budynki światów mają dobre miejsca
  i stawiają się, jednostki światów są dostępne w koszarach.
  Graf odblokowań, mapy, tryby, postacie, sprite'y, filmy intro
  i lektor PL/EN światów kompletne.
- **EN — naprawione braki z przejścia:** decyzja po m5 („Warsztaty
  seniora” + opis), po m8 (opis świątyni), po m9 (cały tekst
  i etykiety reputacji Seniora/Talu), wydarzenia m4/m8 (opisy opcji)
  oraz budynki Fontanna seniora, Warsztat tragarzy i Pomnik seniora
  pokazywały polski tekst albo połowiczne tłumaczenie. Po poprawce
  audyt stringów kampanii/decyzji/wydarzeń/zagadek/budynków nie
  znajduje polskich znaków w wersji EN.

## Runda pages19 — kompas po obrocie, długa gra i anty-irytacje (31.12.2026, praca w tle)

Diagnoza kompasu liczbowo (harness Node, geometria telefonu
390×844): kotwica obrotu w `updateCam()` dopisywała własny przesuw
do celu `camFit()`, więc pierwsze stuknięcie kompasu po obrocie
lądowało przesunięte o 74–121 px (plansza przycięta z boku),
a dopiero drugie — przy ustalonym kącie — kadrowało idealnie.
Naprawa: programowy cel kamery (`camFit`, `centerCam`) jest
blokowany przed kotwicą do ustalenia sprężyn; ręczny obrót/pan/zoom
sam zdejmuje blokadę. Fit wybiera kąt spośród najbliższej
orientacji kardynalnej i ±45° od niej (po obrocie o 180° plansza
nie obraca się z powrotem do północy), przy remisie zoomu wygrywa
kąt bliższy bieżącemu. Harness: obrót 0°→45°→…→360°, fit#1 ==
fit#2 co do piksela (kąt, zoom, bbox), ręczny obrót dalej trzyma
środek. Sonda 390×844: misja 1, huta z paska „✓ Postaw” (woda
84→68, budulec 34→31), obrót ⟳ o 45° i do 90°, kompas za każdym
razem od razu cała mapa w kadrze, kadr po 1. i 2. stuknięciu
identyczny, własne budynki jasne nad mgłą, bez czarnej planszy.
Zapis → przeładowanie → „Kontynuuj zapis” przywróciło misję
z hutą i celem oranżerii; wolna gra i przełączenie EN w grze
(HUD/chip/pasek po angielsku) OK. Bez błędów konsoli i poziomego
przewijania; audyt artefaktu pass.

Długa gra harnessem Node (bot ekonomii, krok 1/60): wolna gra
standard+AI wygrana w 606 s (5 najazdów, ryjowiec stir/hunt),
Endless seed tharune-7 900 s + 300 s po wczytaniu zapisu (etap 2,
chunk 48→62 pól, 10 najazdów, zapis 65 kB, wczytanie identyczne),
kampania m1 ukończona w 151 s. Tablice z limitami trzymają się
(history 240, parts ≤57, floats ≤6, commandLog, pulses); brak
wycieków i soft-locków ekonomii — kryzysy wody/żywności mają
ostrzeżenia z ETA w HUD (bot celowo przeinwestował w chaty:
żywność 0 przez ~3 min, gra toczyła się dalej). Koszt ticku
rósł w późnej grze: 60 s symulacji 2,7 s → 9–10 s w Node (vm);
profil CPU: `resolveBuildingCollision` 36%, `followPath` 21%,
`advanceGait` 8%, `inTerritory` 4%.

Anty-irytacje (bez zmian balansu, sprite'ów i lektora):
- wybór budynku: `ghostCandidates` 165→~11 ms, skład 45→~11 ms
  (pole odległości auto-drogi 5,4→0,35 ms, walidacja kandydatów
  na wspólnym polu, pełny BFS tylko gdy trasa przecina footprint);
  kandydaci, trasy auto-drogi i trasę do pola identyczne przed/po
  (snapshot porównawczy);
- odcisk stanu planu cache'owany na wersjach (0,55→0,003 ms),
  cache planów jako słownik, walidacja pierścieni miejsc tylko
  przy zmianie stanu (nie co klatkę);
- późny tick Endless ~25% tańszy (60 s symulacji 9,5→7,4 s
  w harnessie): kolizje z wczesnym odrzucaniem, geometria
  `followPath` w reużywanych buforach, omijanie bez concat listy
  ludzi, separacja na reużywanej liście, `cargoMass` bez
  obiektu-słownika; stan symulacji po 300 s identyczny co do
  pozycji ludzików i ekonomii.
- Wersja plików `pages19` we wszystkich linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie (harness Node zawyża koszt wywołań), gesty
  pinch/twist, audio i lektor na ucho. Nic nie publikowano
  na zewnątrz.
- Sonda 390×844 (pages20): menu z mapą jako bohaterem i malowanymi
  sprite'ami (bez czarnej planszy), start misji 1 z chipem celu
  i duchem huty, postawienie huty (`✓ Postaw`, kolejka budowy),
  obrót kamery przyciskami, przeładowanie → `▶ Kontynuuj zapis`
  wraca do gry, EN w grze (menu pauzy i HUD po angielsku), import
  kodu `ZAR1.tharune-7.lenno.standard.none.1.50.300` w opcjach
  Endless i start gry z duchem; 0 błędów konsoli, brak poziomego
  przewijania. Najazdu i przycisku `⚔ Do broni` nie wymuszano
  w sondzie (pierwszy najazd po kilku minutach gry) — obrona
  jednym stuknięciem jest potwierdzona harnessem Node, nie kadrem
  z telefonu. Chip ducha dodano po sondzie, bo dopisek przy daninie
  był ukryty przez CSS `.res .sub`.
- Wersja plików `pages20` we wszystkich linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho,
  GitHub Pages. Nic nie publikowano na zewnątrz.

## Runda pages21 — wydajność późnej gry i kamery (01.01.2027, praca w tle)

Bez zmian balansu, sprite'ów i lektora; nic nie publikowano na zewnątrz.

- **Siatka kolizji budynków (`09-units.js`).** `resolveBuildingCollision`
  była najgorętszą funkcją symulacji późnej gry (36% CPU w profilu
  harnessu pages19), bo każdy ludzik co tick skanował wszystkie
  budynki. Budynki trafiają teraz do komórek 4×4 pola poszerzonych
  o zasięg wypchnięcia (odbudowa tylko po zmianie listy budynków:
  `_bldVersion`/długość/nowa gra, także po chunkach endless),
  ludzik sprawdza tylko swoją komórkę, kolejność kandydatów jak
  w `S.buildings`. Harness porównawczy (losowe gęste osady,
  ludziki w bryłach i na krawędziach, 8 ticków dryfu): różnica
  pozycji/prędkości/przechyłów względem pełnego skanu = 0.
  Benchmark Node: 60 tys. wywołań przy 56 budynkach 13,9 → 2,8 ms
  (~5×; harness zawyża koszt wywołań, kierunek jest miarodajny).
- **Kamera bez alokacji co klatkę (`13-input-camera.js`).**
  `zoomMin()` wołane co klatkę przez sprężynę zooma liczyło trzy
  bboxy planszy z tablicami narożników; teraz `wholeMapFitZoom`
  ma cache na kluczu (ćwiartka obrotu, rozmiar planszy, bezpieczny
  prostokąt — zmiana chipa/paska unieważnia klucz), a `mapBBoxAt`
  liczy bbox analitycznie z rzutu izometrycznego, bez podmieniania
  `cam.angle`. Zgodność ze starym liczeniem narożników: błąd
  maks. 4,6e-13 dla kątów co 5° i plansz 48×34…76×58 (harness).
  Kadr „całej mapy” i granice kamery bez zmian.
- **Pętla główna (`21-main-loop.js`).** Elementy nakładek
  cache'owane (wcześniej `getElementById` ×9 + tablica i domknięcie
  co klatkę); migawka interpolacji pomijana w pauzie/po końcu gry,
  gdzie alpha=1 i lista nie była używana.
- Wersja plików `pages21` we wszystkich linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho.

## Runda pages22 — followPath/advanceGait/inTerritory (01.01.2027, praca w tle)

Bez zmian balansu, sprite'ów i lektora; nic nie publikowano na zewnątrz.

- **Profil CPU po pages21** (harness Node, bot ekonomii, wolna gra
  standard+AI 0–600 s, self-time): `followPath` 26,6%, `advanceGait`
  6,7%, `inTerritory` 2,4%. Poza zakresem rundy, do rozważenia dalej:
  `collisionCandidates` 11,4% (siatka pages21; harness vm zawyża
  koszt zmiennych globalnych, kierunek miarodajny, nie telefon).
- **`followPath` (`09-units.js`).** Geometria trasy liczona tylko do
  punktu, za którym dalsze punkty nie wpływają na tick: profil
  zakrętów patrzy 2,6 pola, punkt sterowania ≤0,8, a hamowanie do
  celu przestaje ograniczać prędkość, gdy vStop(remaining)≥vmax
  (próg + zapas 0,25 pola; powyżej min(vmax,vStop)=vmax niezależnie
  od dokładnej reszty trasy). Długie trasy tragarzy nie kosztują już
  geometrii wszystkich punktów co tick. Do tego inline `dist`/`clamp`,
  sprężyny sylwetki rozwinięte inline (te same wzory, bez wywołań
  przez klucze tekstowe), omijanie z odrzucaniem pudełkowym i
  lokalnymi współrzędnymi ciała.
- **`advanceGait` (`09-units.js`).** `cargoMass` raz na wywołanie,
  inline `clamp`, `exp(-dt*9)` cache'owane na dt (ta sama wartość).
- **`inTerritory` (`11-ai-combat.js`).** Cache budynków terytorium
  (środek + r²) w domknięciu, odbudowa tylko po zmianie budynków
  (identyczność tablicy/`_bldVersion`/długość); `built` sprawdzane
  na żywo. Wariant cache w zmiennych globalnych był w harnessie
  wolniejszy od starego skanu — wycofany na rzecz domknięcia.
  Mikrobenchmark (późna gra, 200 tys. wywołań): 1322 → 95 ms (~14×,
  harness), 0 niezgodności ze starą implementacją.
- **Identyczność stanu:** digest symulacji (pozycje/prędkości/fazy/
  ładunki ludzi, budynki, zasoby, statystyki) po 420 i 600 s wolnej
  gry identyczny co do bitu przed/po. Okno późnej gry 420–600 s
  symulacji: 14,3 → 11,9 s w harnessie (~17% taniej; liczby
  harnessu, nie telefoniczne).
- **Długa symulacja harnessem:** kampania m1 wygrana w 145 s, m2
  w 140 s (bot, cele done), wolna gra standard+AI wygrana w 656 s
  (5 najazdów), Endless seed tharune-7: etap 2 i chunk 48→62 pól,
  zapis 49 kB → wczytanie digest identyczny, dalsze 300 s bez
  soft-locka (bot ostatecznie wysuszył lenno — porażka ekonomii
  bota, nie zawieszenie). Zapis/wczytanie wolnej gry po 420 s też
  digest identyczny i ten sam wynik po kolejnych 180 s.
- **Sonda 390×844:** menu z mapą bohaterem i malowanymi sprite'ami,
  misja 1 (chip celu, duch huty, `✓ Postaw`: woda 84→76 po dostawie
  beczki, budulec 34→31, chip „w budowie”), obrót kamery ×2, kompas
  od razu cała mapa w kadrze i identyczny kadr po 2. stuknięciu,
  własne budynki/ludzie jasne nad mgłą, przeładowanie →
  „Kontynuuj zapis” wraca do misji z gotową hutą i celem oranżerii,
  EN w grze (menu, HUD, chip, pasek), wolna gra i Endless startują
  z duchem huty. Misji 2 w tej rundzie nie sondowano (świeży profil
  kampanii ją blokował; harness sondy nie zastępuje) — sonda misji 2
  domknięta osobno w sekcji „Domknięcie pages22” poniżej.
  0 błędów konsoli, brak poziomego
  przewijania (audyt: overflow 0 px), audyt artefaktu pass.
- Wersja plików `pages22` we wszystkich 33 linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho.

## Domknięcie pages22 — sonda misji 2 (01.01.2027, praca w tle)

Sonda 390×844, kampania misja 2 „Dolina rosy”. Profil sondy odblokowano
bez zmiany logiki gry dla gracza: sonda audytu nie wstrzykuje
localStorage, więc misję 1 ukończono w samej sondzie (huta, oranżeria,
wydarzenie „Wędrowiec z popielisk”, danina 40/40 w 2:30, 2 gwiazdki,
decyzja „Zapas dla ludzi”) — zapis kampanii sondy ma ukończoną misję 1,
jak planowany profil testowy. Start misji 2 z menu kampanii
(„Więcej opcji” → odprawa misji 2 → „▶ Rozpocznij misję”): mapa
bohaterem z malowanymi sprite'ami, bez czarnej planszy, chip celu
„Zbuduj hutę żaropyłu przy drodze”, duch huty z pierścieniem
i paskiem „✓ Postaw / ⟳ Inne / ✕ Zakończ” (16 wody, 3 budulca, trasa
tragarzy 4 pól; start: woda 96/140, danina 0/50, żywność 68/80,
budulec 40 — skutek decyzji). Po „✓ Postaw” koszt pobrany
(budulec 40→37, woda 96→88 po dostawie beczki), chip przeszedł na cel
misji 2 „Zbuduj cysternę (0/1)”, danina zaczęła płynąć (5/50).
Obrót kamery ⟳ o 45° działa, kompas od razu pokazuje całą mapę
w kadrze (drugie stuknięcie ten sam kadr), własne budynki i ludzie
jaśni nad mgłą wojny. Zero błędów konsoli we wszystkich krokach,
brak poziomego przewijania (audyt: overflow 0 px).

- **Błąd UI wykryty sondą — naprawiony.** W rozwiniętych opcjach menu
  kampanii (`body.start-more`) panel kampanii był elastyczny
  (`flex:1; min-height:0; overflow:hidden`), więc karta misji 2
  z rzędem „Misje kampanii / Drzewo decyzji” i „Nowa kampania od zera”
  nie mieściła się w przydzielonej wysokości: przyciski odprawy
  „▶ Rozpocznij misję” i samouczka wylewały się pod karty trybów
  i były częściowo przykryte (tekst ucięty). Poprawka minimalna
  w `05-mobile-final.css`: w `start-more` panel kampanii i karta misji
  biorą naturalną wysokość (`flex:none`), przewija się cały arkusz,
  lista misji zachowuje własny limit 46dvh i scroll. Po poprawce
  sonda powtórzona: odprawa misji 2 w całości (cele główne
  i dodatkowe, przyciski nad kartami trybów, bez nakładki), start
  misji 2, duch huty i „✓ Postaw”, chip cysterny, obrót kamery
  i kompas/cała mapa — wszystko jak wyżej, zero błędów konsoli.
- Wersja plików podniesiona do `pages23` we wszystkich 33 linkach
  CSS/JS (poprawka UI; ochrona przed mieszanymi wersjami z cache).
- Bez zmian balansu, sprite'ów i lektora; nic nie publikowano
  na zewnątrz.
- **Fizyczny telefon Mar nadal niepotwierdzony:** realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho oraz
  zachowanie w webview/GitHub Pages wymagają sprawdzenia na
  urządzeniu.

## Runda pages24 — collisionCandidates w domknięciu (01.01.2027, praca w tle)

Bez zmian balansu, sprite'ów i lektora; nic nie publikowano na zewnątrz.

- **Profil potwierdzony przed zmianą** (harness Node, bot ekonomii,
  wolna gra standard+AI 0–600 s, self-time): `followPath` 24,2%,
  `collisionCandidates` 10,0% (poprzedni profil pages22: 11,4%).
- **`collisionCandidates` (`09-units.js`).** Stan siatki kolizji
  budynków przeniesiony ze zmiennych globalnych (`_coll*`) do
  domknięcia — ten sam zabieg co cache `inTerritory` w pages22.
  Funkcja wołana jest dla każdego ludzika co tick (ruch + separacja
  ciał), a jej robota to jeden odczyt komórki; resztę kosztu robiło
  kilkanaście odczytów zmiennych globalnych na wywołanie. Globalne
  zostają tylko `S`, `GW`, `GH`, `_bldVersion`, czytane raz do
  zmiennych lokalnych. Siatka 4×4, zakresy komórek i kolejność
  kandydatów bez zmian.
- **Równoważność:** test porównawczy względem pełnego skanu
  (gęste losowe osady 56 budynków, ludziki w bryłach/na krawędziach/
  poza mapą, 8 ticków dryfu): różnica pozycji/prędkości/przechyłów
  = 0. Digest symulacji wolnej gry (pozycje/prędkości/fazy/ładunki
  ludzi, budynki, zasoby, statystyki) po 420 i 600 s identyczny co
  do bitu przed/po.
- **Liczby harnessu (nie telefoniczne; vm zawyża koszt zmiennych
  globalnych, kierunek miarodajny):** mikrobenchmark 550 tys.
  wywołań przy 56 budynkach: `collisionCandidates` 2037 → 556 ms
  (~3,7×), całe `resolveBuildingCollision` 2259 → 823 ms (~2,7×).
  Profil po zmianie: `collisionCandidates` 10,0% → 2,9% self-time.
  Okno późnej gry 420–600 s: 6,6 → 6,0 s w harnessie.
- **Długa symulacja harnessem:** kampania m1 wygrana w 144 s
  (40/40), m2 w 137 s (50/50); wolna gra standard+AI 900 s bez
  zawieszenia (29 budynków, 18 tragarzy, 21 najazdów, danina 70/100
  — bot nie domknął wyścigu); Endless seed tharune-7: zapis 27 kB
  po 150 s → wczytanie digest identyczny, etap 2 i chunk 48→62 pól
  (danina etapu wymuszona w harnessie), zapis po chunku 31 kB →
  wczytanie digest identyczny, dalsze 180 s bez soft-locka. Zapis
  wolnej gry po 420 s (46 kB) też digest identyczny po wczytaniu.
  Uwaga: w osobnym biegu Endless bez wymuszenia etapu bot wysuszył
  lenno w 235 s (porażka ekonomii bota, nie zawieszenie).
- **Sonda 390×844 (emulator, NIE fizyczny telefon Mar):** menu
  z mapą bohaterem i malowanymi sprite'ami; misja 1 (świeży profil
  sondy — misja 3 zablokowana, więc sondowano misję 1; kampanię
  m1/m2 potwierdza harness): chip celu, duch huty, `✓ Postaw`
  (woda 84→68, budulec 34→31, fundament, chip „w budowie”, huta
  gotowa, danina płynie 5→15/40), obrót kamery przyciskiem ⟳,
  kompas od razu cała mapa w kadrze i ten sam kadr po 2.
  stuknięciu, własne budynki/ludzie jaśni nad mgłą, menu ☰
  i powrót, przeładowanie → „Kontynuuj zapis” wraca do misji
  z gotową hutą i chipem oranżerii, EN w grze (menu, HUD, chip,
  pasek budowy), wolna gra i Endless startują z duchem huty.
  Modal wydarzenia „Wędrowiec z popielisk” (EN) pojawił się
  w trakcie sondy i działa. Zero błędów konsoli we wszystkich
  krokach, brak poziomego przewijania (audyt: overflow 0 px),
  audyt artefaktu pass. Błędu UI w tej rundzie nie wykryto.
- Wersja plików `pages24` we wszystkich 33 linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho,
  czarna plansza GitHub Pages. Nic nie publikowano na zewnątrz.

## Runda pages25 — alokacje rzutu i mgły (01.01.2027, praca w tle)

Bez zmian balansu, sprite'ów i lektora; nic nie publikowano na zewnątrz.

- **Rzut izometryczny bez tablic (`13-input-camera.js`).**
  `viewDepth` i `iso` liczyły u/v przez `rotUV`, czyli dwie
  tablice na wywołanie, a rysunek woła je dla każdego bytu,
  propa i kafla w każdej klatce. Teraz u/v liczą się
  w zmiennych lokalnych, a nowe `isoInto(x,y,out)` pisze do
  reużywanego punktu wywołującego. Te same wzory — test
  porównawczy starych i nowych formuł dla kątów co ~6,5°
  i siatki punktów: 0 różnic co do bitu. Mikrobenchmark Node
  (liczby harnessu, nie telefoniczne): `iso` 2 mln wywołań
  73→33 ms, `inView` 76→42 ms.
- **Culling, mgła i zajętość pól (`20-render-draw.js`,
  `20b-fog-exploration.js`).** `inView` i prostokąty mgły
  używają `isoInto` z reużywanymi punktami; test mgły na
  sylwetce budynku nie buduje już tablicy narożników, dwóch
  `.map` i `Math.max.apply` na budynek co klatkę, wiersze
  próbki mgły to stała tablica. Zajęte kafle to `Set` kluczy
  liczbowych (y*256+x) zamiast kluczy tekstowych 'x,y'
  budowanych dla każdego pola budynku co klatkę, a propy
  sprawdzają drogę siatką `isRoad` (Uint8Array) zamiast
  `S.roads['x,y']`. Separacja ciał (`09-units.js`) reużywa
  tablicę grup zamiast alokować ją co tick symulacji.
- **Harness Node (bot ekonomii, krok 1/60):** kampania m1
  wygrana w 131 s (40/40), wolna gra standard+AI 600 s bez
  zawieszenia (danina 80/100, 5 najazdów, skradzione 25),
  autosave po 300 s wolnej gry 22,4 kB → wczytanie digest
  identyczny. Digest symulacji (pozycje/prędkości/fazy/
  ładunki ludzi, budynki, zasoby, statystyki) po misji 1,
  po 300 i 600 s wolnej gry identyczny co do bitu przed/po.
- **Sonda 390×844 (emulator, NIE fizyczny telefon Mar):**
  menu z mapą bohaterem i malowanymi sprite'ami, misja 1
  (chip celu, duch huty, `✓ Postaw`: woda 84→68, budulec
  34→31, chip „w budowie”), kompas od razu cała mapa
  w kadrze, własne budynki/ludzie jaśni nad mgłą, menu ☰ →
  wolna gra startuje z duchem huty, przeładowanie →
  „Kontynuuj zapis” wraca do gry. Zero błędów konsoli,
  brak poziomego przewijania (audyt: overflow 0 px),
  audyt artefaktu pass.
- Wersja plików `pages25` we wszystkich 33 linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho,
  czarna plansza GitHub Pages. Nic nie publikowano na zewnątrz.

## Runda pages26 — podglądy map w menu i przeliczenia efektów (01.01.2027, praca w tle)

Bez zmian balansu, sprite'ów i lektora; nic nie publikowano na zewnątrz.

- **Podglądy plansz (`15-ui-menu-save-narrator.js`).** Każde
  `buildSelectors()` regenerowało teren wszystkich 20 plansz
  (`genTerrain` ×20) i ustawiało `terrainDirty` — przy ładowaniu
  strony kilka razy (moduły 15/25/26), przy każdym kliku opcji
  i po misji, także w zakładce kampanii, gdzie siatka plansz jest
  ukryta. Teraz podgląd rysuje się raz na planszę do canvasu
  128×92 i kopiuje przez `drawImage`; w zakładce kampanii nie
  rysuje się wcale, a pierwsze otwarcie wolnej gry generuje
  podglądy progresywnie (6 od razu, reszta w porcjach między
  klatkami, kolejka pauzuje po starcie gry). Harness Node:
  `buildSelectors` w zakładce kampanii 1160 → 48 ms, powtórne
  otwarcie wolnej gry 1146 → 31 ms (liczby harnessu vm, nie
  telefoniczne; kierunek miarodajny).
- **`isRock`/`isSand` (`05-world-terrain.js`)** — granice planszy
  inline zamiast wywołania `inMap` (profil: `inMap` ~4%
  self-time symulacji); wynik identyczny co do bitu.
- **Przeliczenia efektów (`06`, `24`, `25`).** `bldFx`,
  `gateSynergy` i `discoveryFx` (przeliczane co 0,5 s gry)
  bez `forEach`/`some`/`Object.keys` na budynek: pętle for,
  cache'owane listy kluczy fx i płaska lista limitów; pełny
  łańcuch broni liczony jednym skanem zamiast budowania listy
  etapów pod UI. Kolejność dodawania ta sama — sumy identyczne.
- **Harness Node (bot ekonomii, krok 1/60):** kampania m1
  wygrana w 159 s (40/40), m2 w 153 s (50/50), wolna gra
  standard+AI wygrana w 503 s (100/100, 16 najazdów), Endless
  seed tharune-7 300 s bez zawieszenia, autosave 35 kB →
  wczytanie digest identyczny. Digest symulacji po m1, m2
  i wolnej grze identyczny co do bitu przed/po.
- Wersja plików `pages26` we wszystkich 33 linkach CSS/JS.
- Nadal do sprawdzenia na fizycznym telefonie Mar: realne FPS
  i nagrzewanie, gesty pinch/twist, audio i lektor na ucho,
  czarna plansza GitHub Pages. Nic nie publikowano na zewnątrz.
- **Sonda 390×844 (emulator, NIE fizyczny telefon Mar):** menu
  z mapą bohaterem i malowanymi sprite'ami, karta Wolna gra →
  „Więcej opcji” pokazuje siatkę plansz z podglądami terenu,
  start wolnej gry z duchem huty, `✓ Postaw` (budulec 34→31,
  huta w budowie 39%, chip przeszedł na oranżerię). Zero błędów
  konsoli, brak poziomego przewijania (audyt: overflow 0 px),
  audyt artefaktu pass.

## Runda pages27 (2027-01-01, emulator/harness — NIE fizyczny telefon Mar)

Pięć usterek z testu kampanii 1–20 sprawdzono w kodzie i w działającej
grze przed naprawą; naprawiono tylko istniejące:

- (a) Dymek zostawał po zamknięciu menu ☰, zmianie narzędzia i otwarciu
  szuflady — naprawione (chowa się przy dotknięciu innego elementu,
  otwarciu menu/szuflady/arkusza budowy i zmianie narzędzia).
- (b) Decyzja reagowała podwójnie na dwuklik (reputacja +2 zamiast +1)
  — naprawione (idempotentna decyzja, opcje gasną po wyborze).
- (c) Zagadka misji 11 była ~1800 px pod krawędzią szuflady (panel na
  końcu karty Bramy) — naprawione (góra karty, skrót rozwija szufladę
  i przewija do zagadki; na 390×844 panel 232–588 px w szufladzie
  107–782 px, wszystkie odpowiedzi widoczne, overflow X 0 px).
- (d) Sprzeczny podgląd budowy — nie istniała: duch, komunikat i
  `✓ Postaw` zgodne co do pola (12,10) i dozwoloności, także po obrocie
  kamery i po spadku wody poniżej kosztu (pasek: stan `bad`, przycisk
  „⟳ Znajdź dobre miejsce”); budynek stanął dokładnie na polu ducha.
- (e) Restart misji i Kontynuuj działały (świeży start: t=0, 3 budynki,
  autosave skasowany; Kontynuuj wczytał zapis misji 11 z wodą 47), ale
  „Graj” w wolnej grze przy tej samej konfiguracji wznawiało starą grę
  (t=123, woda 33) — naprawione (zawsze nowa gra: t=0, woda 84).

Harness symulacji (bot ekonomii, krok 1/60): kampania m1 wygrana
w 183 s (40/40), m2 w 230 s (55/55 z decyzjami), wolna gra
standard+AI 300 s bez zawieszenia (żaropył 10/100, 15 budynków),
autosave → wczytanie digest identyczny (529 znaków). Sonda 390×844:
menu z mapą bohaterem, start misji 1, duch huty, obrót kamery bez
zmiany pola ducha, `✓ Postaw` stawia hutę na polu ducha, menu ☰
otwarte i zamknięte, zagadka misji 11 w całości na ekranie,
przeładowanie i Kontynuuj. Zero błędów konsoli (poza offline
fontami w sandboxie), overflow 0 px. Wersja plików `pages27`
we wszystkich 33 linkach CSS/JS. FPS, nagrzewanie, gesty i audio
na fizycznym telefonie Mar nadal niepotwierdzone. Nic nie
publikowano na zewnątrz.

## Runda pages28 (2027-01-01, emulator/harness — NIE fizyczny telefon Mar)

Zakres: kadrowanie planszy w pionie + licznik EN. Oba tematy
sprawdzono przed zmianą kodu:

- **Kadrowanie startu (390×844, misja 1 i wolna gra): problem
  nie występuje, kamery nie zmieniono.** Canvas 382×686 px
  (98% szerokości, 81% wysokości ekranu), kąt kamery 0° (nie
  ukośnie), zoom ~3,0, bbox całej planszy 1684×884 px (kadr
  na osadzie, plansza wypełnia ekran), rdzeń osady 209×146 px
  na x 90–299, y 359–513, skład w (250, 467); chip celu kończy
  się na 141 px, pasek stawiania zaczyna na 723 px — HUD i dock
  nie zasłaniają centrum lenna ani ducha budynku. Kadr całej
  planszy po stuknięciu kompasu: obrót 45° celowy (większy zoom
  rombu 48×34 w pionie), plansza 365×269 px = 94% szerokości,
  osada widoczna pod chipem i nad dockiem.
- **Liczniki EN: oba były po polsku, naprawione.** Przed:
  „⚔ Campaign: misje 0/20 · gwiazdki 0/60 · addresses bram:
  1/20” oraz „👥 Gracze: 1 234 · wizyty: 56 789” (liczby
  podstawione w sondzie, bo sandbox jest offline). Przyczyny:
  strażnik tłumaczeń nie znał słów „gracze/wizyty” (napis bez
  polskich znaków wracał przed wzorcami), a fraza „⚔ Kampania”
  zamieniała się na „⚔ Campaign” przed wzorcem licznika
  kampanii. Po naprawie: „⚔ Campaign: missions 0/20 · stars
  0/60 · gate addresses: 1/20” i „👥 Players: 1 234 · visits:
  56 789”, także po przełączeniu języka PL→EN w menu; PL bez
  zmian.

Harness symulacji (bot ekonomii, krok 1/60, `updateHUD()` co
sekundę gry jak pętla): kampania m1 wygrana w 112 s (40/40),
m2 w 144 s (50/50), wolna gra standard+AI 320 s bez zawieszenia
(85/100, 20 budynków), autosave 14 kB → wczytanie digest
identyczny. Sonda 390×844 prawdziwymi stuknięciami: menu z mapą
bohaterem, start misji 1 (duch huty na polu 12,10), `✓ Postaw`
stawia hutę na polu ducha, kompas obraca do kadru całej planszy
(45°, 365×269 px), menu ☰ otwarte i zamknięte, przeładowanie
i Kontynuuj wczytuje zapis misji 1, wolna gra, wersja EN w menu
i rozgrywce (liczniki, „✓ Build”), przełączenie PL→EN.
Overflow X 0 px, zero błędów konsoli (poza offline fontami
w sandboxie). Wersja plików `pages28` we wszystkich 33 linkach
CSS/JS. Obserwacja bez zmiany: przy istniejącym autosave wielki
przycisk menu pokazuje „Kontynuuj zapis” także w zakładce
wolnej gry. FPS, nagrzewanie, gesty i audio na fizycznym
telefonie Mar nadal niepotwierdzone. Nic nie publikowano
na zewnątrz.

## Runda pages29 (2027-01-01, emulator/harness — NIE fizyczny telefon Mar)
Start gry / pierwsza minuta, 390×844, prawdziwe stuknięcia sondy:
menu z mapą bohaterem, start misji 1 wielkim przyciskiem, postawienie
huty (✓ Postaw, fundament), zapis i wyjście do menu — w kampanii
wielki przycisk „Kontynuuj zapis kampanii”, po przełączeniu na wolną
grę „Graj — wolna gra” bez kontynuacji kampanii (obserwacja z pages28
naprawiona). Start nowej wolnej gry nie skasował zapisu kampanii
(osobne sloty autosave per tryb); wolna gra i Endless mają własną
kontynuację jako drugi przycisk tylko w swojej zakładce, przełącznik
Endless w „Więcej opcji” też steruje wielkim przyciskiem. Po
przeładowaniu „Kontynuuj zapis kampanii” wznawia misję 1 z
fundamentem huty. EN: menu i rozgrywka po angielsku, po przeładowaniu
z zapisanym EN pierwszy ekran angielski od razu (EMBERDUST,
„Continue campaign save”), powrót do PL bez regresji. Overflow X
0 px, zero błędów konsoli (poza offline fontami w sandboxie). Wersja
plików `pages29` we wszystkich 33 linkach CSS/JS. FPS, nagrzewanie,
gesty i audio na fizycznym telefonie Mar nadal niepotwierdzone. Nic
nie publikowano na zewnątrz, bez wgrywania na GitHub Pages.

## Runda pages30 (2027-01-01, emulator/harness — NIE fizyczny telefon Mar)
Pierwsza minuta i wczesne ostrzeżenia, 390×844, prawdziwe
stuknięcia sondy. Audyt przed zmianą: menu z mapą bohaterem,
start misji 1 wielkim przyciskiem, chip konkretnego pierwszego
kroku („Zbuduj hutę żaropyłu przy drodze (bez niej nie ma
daniny)”), czytelny duch huty z paskiem ✓ Postaw / ⟳ Inne /
✕ Zakończ, cele dotyku ≥44 px (kompas 44, kamera 48, pasek
stawiania i dock 54). Potwierdzone usterki: (1) w wolnej grze
po zignorowaniu prowadzonego kroku (tempo 3×) przy żywności
12/80 chip nadal kazał budować hutę i nie było ostrzeżenia
o głodzie — ostrzeżenie wymagało postawionej huty; (2) po
postawieniu huty w misji 1 ★ w docku dalej polecała hutę
(chip „w budowie” uzbrajał narzędzie), zapraszając do drugiej
kopii zamiast do oranżerii. Naprawione: ostrzeżenie
o żywności z ETA działa też bez huty (próg 24 / 1,75 min)
i przebija wyścig z rywalem; cel budowy zamówiony
w wystarczającej liczbie nie uzbraja narzędzia, dock poleca
następny budynek. Retest: misja 1 (✓ Postaw, fundament, dock
★ oranżeria), zapis i wyjście, przeładowanie i „Kontynuuj
zapis kampanii” wznawia misję z kolejką budowy, wolna gra bez
huty pokazuje przy żywności 24/80 chip „Żywność skończy się
za ~2 min — zbuduj oranżerię…”, stuknięcie chipa otwiera ducha
oranżerii i ✓ Postaw ją zamawia, EN menu i rozgrywka po
angielsku (EMBERDUST, chip huty, dock). Overflow X 0 px, zero
błędów konsoli (poza offline fontami i licznikiem wizyt
w sandboxie). Wersja plików `pages30` we wszystkich 33 linkach
CSS/JS. Woda: baner poniżej 30 i chip kryzysowy poniżej 24
bez zmian — w teście bez budowy woda rosła z wieży rosy, więc
deficytu wody nie wymuszano. FPS, nagrzewanie, gesty i audio
na fizycznym telefonie Mar nadal niepotwierdzone. Nic nie
publikowano na zewnątrz, bez wgrywania na GitHub Pages.

## Późny Endless, obrót kamery, mgła i zapis — 2027-01-01 (pages31)

Widok telefonu 390×844 (headless Chromium, rasteryzacja programowa —
liczby ms są względne, fizyczny telefon nadal niepotwierdzony).
Scenariusz: kampania misja 1 (start wielkim przyciskiem, obrót
kamery, mgła 20% odkrytej, zapis przy tempie 3×, priorytecie wody,
wyciszonych efektach, wyłączonym lektorze i muzyce 33%),
przeładowanie i kontynuacja; potem Endless rozbudowany chunkami
do limitu mapy 104×74 (etap 9, 73 budynki, 48 tragarzy,
25 żołnierzy, 188 dróg, mgła 44%), obrót przy całej mapie
i zbliżeniu, zapis i wczytanie po przeładowaniu.

Potwierdzone usterki i naprawy:
(1) Cache kompozytów budynków trzymał sztywno 16 sztuk, więc
późna osada (60+ budynków w kadrze) wypiekała kompozyty od nowa
co klatkę — najmocniejsze przycinki w spoczynku, nie przy obrocie.
Teraz budżet pikselowy 14 Mpx + odświeżanie LRU przy trafieniu;
w ustalonym kadrze zero wypieków canvasu na klatkę.
(2) Kompozyty propów kwantyzowały kąt kamery co ~1,4°, więc
płynny obrót wypiekał ich komplet niemal co klatkę — teraz ~5°
i limit 54. Cache przeskalowanych sprite'ów 110 → 200, kryształów
żaropyłu 340 → 560.
(3) Skan krawędzi klifów podczas obrotu szedł po całej mapie
104×74 co klatkę — teraz tylko po kadrowanych kaflach (wypiek
warstwy nadal obejmuje całą planszę).
(4) Mgła parsowała klucze wszystkich dróg co odświeżenie —
lista kafli dróg jest cache'owana do zmiany sieci.
(5) Zapis nie zachowywał kamery: po wczytaniu kąt wracał do 0
i kadr na środek osady. Autosave trzyma teraz kąt, przesunięcie
i zoom (przeskalowane na rozmiar sceny); stare zapisy bez kamery
wracają na osadę jak dotąd.
(6) Licznik wydajności przed startem gry pokazywał „0 FPS” —
teraz „pomiar po starcie gry”.

Warstwy przy obrocie (0°, ~46°, 90°, 180°): mgła trzyma się
kafli, własne budynki i ludzie jasne nad mgłą pamięci, banita
w nieodkrytej mgle niewidoczny i poza listą rysowanych bytów.
Zapis/wczytanie zachowuje: czas, daninę, budynki, ludzi, drogi,
odkrytą mgłę, etap/seedy/chunki Endless, tempo, priorytet
logistyki, typ rekruta, efekty, muzykę, lektora i kamerę.
Wersja plików `pages31` we wszystkich 33 linkach CSS/JS.
Sprite'y i głos lektora nietknięte. Nic nie publikowano
na zewnątrz, bez wgrywania na GitHub Pages.

## Runda pages32 — gesty dwóch palców bez martwych stanów (2027-01-02, emulator/harness — NIE fizyczny telefon Mar)

Diagnoza kodu wejścia (`13-input-camera.js`) przed zmianą:
podniesienie jednego palca ze szczypania kasowało gest, więc
pozostały palec był martwy do podniesienia ręki; trzeci palec
zostawiał szczypanie w stanie, w którym ruchy były ignorowane,
a podniesienie dowolnego palca zabijało gest; `pointercancel`
nie gasił timera długiego dotknięcia, drugi palec też go nie
gasił (dymek mógł wyskoczyć w środku szczypania), a blur okna
zostawiał martwy gest. Do tego ruch palca alokował obiekt
pozycji, a szczypanie listy `Object.keys` 60–120×/s.

Naprawione: śledzenie palców tablicą id z pozycjami mutowanymi
w miejscu; podniesienie palca ze szczypania przechodzi
w przesuwanie mapy pozostałym palcem (puszczenie nie wybiera
obiektu); trzeci palec nie kończy gestu, po podniesieniu
jednego z pary szczypanie trwa na pozostałych dwóch bez skoku
kamery; `pointercancel` i blur czyszczą gest z timerem dymka;
drugi palec gasi timer długiego dotknięcia pierwszego. Kafel
pod palcem liczy się tylko dla myszy i malowania, pasek
stawiania myszy odświeża się przy zmianie pola, igła kompasu
cache'owana, edge-pan bez `querySelector` co klatkę.

Testy: harness Node na wyciągniętym kodzie pomocników gestu
(pinch → pan, trzeci palec i ponowna para bez skoku, podniesienie
dodatkowego palca, czyszczenie timera) — OK; składnia wszystkich
modułów JS OK. Sonda 390×844: menu z mapą bohaterem, misja 1
(duch huty, `✓ Postaw`, chip oranżerii, obrót kamery), decyzja
wydarzeniowa zastosowana raz (żywność 38→32, poddani 6→7,
danina płynęła 15/40), menu ☰ → wolna gra startuje z duchem
huty. Zero błędów konsoli, overflow X 0 px, audyt pass. Sonda
nie umie gestów dwoma palcami — przejścia gestu potwierdza
harness, nie kadr; pinch/twist na fizycznym telefonie Mar,
realne FPS, nagrzewanie i audio na ucho nadal niepotwierdzone.
Wersja plików `pages32` we wszystkich 33 linkach CSS/JS.
Sprite'y i lektor bez zmian; nic nie publikowano na zewnątrz,
bez wgrywania na GitHub Pages.

## Runda pages33 — koszt symulacji późnej osady (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Pomiar przed zmianą (harness CDP, headless Chrome 390×844, duży stan
Endless etap 9: mapa 104×74, 113 budynków, 1533 drogi, 64 tragarzy,
37 żołnierzy, 16 banitów; rozgrzewka 180 ticków, pomiar 600 ticków
1/60): mediana 2,24 ms/tick; profil samplujący 1800 ticków 3,78
ms/tick, największy klaster pathfinding (bfs 10,5% + isRoad 7,9% +
pathToBuilding 2,8% + domknięcia callbacków 12,6%), BFS 11,6
wywołań/tick i 0,54 ms/tick, assignJobs 0,114 ms/tick (skok ~2,9 ms
co 0,35 s). Autosave dużego stanu ~268 kB i 12–17 ms, serializacja
mgły ~0,1 ms — nie były wąskim gardłem.

Zmiana (bez zasad/ekonomii/prędkości/balansu): BFS memoizuje
walkable/isGoal pieczęcią generacji, cele-kafele przez bfsToTiles,
assignRawJob na tablicach typowanych zamiast kluczy tekstowych,
assignJobs jednym przebiegiem po budynkach i odległościami liczonymi
raz na zlecenie. Po zmianie tym samym harnessem: mediana 1,64
ms/tick (−27%), BFS 0,33 ms/tick (−39%), assignJobs 0,081 ms/tick,
profil 1800 ticków 2,73 ms/tick. Równoważność ze starą implementacją:
0 różnic na 1200 BFS, 300 pathToBuilding i 40 assignRawJob; stan po
600 tickach identyczny jak przed zmianą.

Testy: sonda 390×844 — misja 1 (start, duch huty, ✓ Postaw, obrót
kamery klawiszem E, budowniczy na fundamentach), menu ☰ → wolna gra
startuje z duchem huty; harness — duży stan Endless (obrót kamery
0°/46°/90°/180° rysuje bez błędów, zapis/wczytanie zachowuje
budynki, ludzi, drogi, mgłę 7696 pól, etap 9/seed/chunki ESESESES,
kamerę 0,7 rad i zoom 1,4, tempo 3×, priorytet wody, typ rekruta;
stary zapis bez pól cam/discoveries/biome/gateCharge wczytuje się
i gra dalej), smoke EN (?lang=en: Emberdust, misja 1, duch huty).
Zero błędów konsoli, overflow X 0 px, audyt pass. To sonda/harness,
nie fizyczny telefon Mar — realne FPS, nagrzewanie, gesty w ręku
i audio nadal niepotwierdzone. Wersja plików `pages33` we wszystkich
33 linkach CSS/JS. Sprite'y i lektor bez zmian; nic nie publikowano
na zewnątrz, bez wgrywania na GitHub Pages.

## Runda pages34 — koszt renderu i skok autosave (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Pomiar przed zmianą (harness Playwright, headless Chrome 390×844,
DPR 1,75, duży stan Endless etap 9: mapa 104×74, 113 budynków,
1136 dróg, 64 tragarzy, 37 żołnierzy, 16 banitów, mgła odkryta
7696 pól; rasteryzacja CPU zawyża liczby bezwzględne, proporcje
miarodajne): render klatki przy zoomie 1,78 mediana 119 ms
(obrót kamery 0°), 93 ms (45°), 105 ms (90°); symulacja mediana
1,3 ms/tick; autosave 211 kB, mediana 6,6 ms, p95 13,5 ms, co
15 s na telefonie (zapis do localStorage ~0,5 ms, mgła ~0,1 ms,
reszta JSON.stringify). Warianty krańcowe: byty ~78 ms, propy
~19 ms, grunt ~11 ms, mgła ~10 ms, atmosfera ~12 ms, a samo
`imageSmoothingQuality='high'` na klatce podwajało koszt
(124 → 66 ms 'low', 87 ms 'medium'; diff pikseli medium vs high:
średnia 0,5/255, 0% powyżej 16/255).

Zmiana (bez zasad/ekonomii/prędkości/balansu, format zapisu bez
zmian): klatka na telefonie skaluje 'medium', wypieki kompozytów
budynków/propów dalej 'high' (kompozyty w rozdzielczości bliskiej
urządzeniu, blit ~1:1), desktop dalej 'high'; okresowy autosave
czeka na idle slice (`requestIdleCallback`, limit 2 s, fallback
`setTimeout`) zamiast działać w środku klatki rAF, zapisy
wymuszone (decyzja, wyjście, pagehide, schowanie karty) dalej
synchroniczne i kasują oczekujący idle. Po zmianie tym samym
harnessem: render 87/66/73 ms (−28% w każdym obrocie), hash stanu
po 600 tickach identyczny, autosave 211441 B jak przed.

Testy: zapis/wczytanie dużego stanu 1:1 (budynki, ludzie, drogi,
mgła, etap/seed/chunki ESESESES), stary zapis bez pól
cam/discoveries/biome/gateCharge wczytuje się i gra dalej, idle
zapisuje dokładnie raz i nie synchronicznie, zapis wymuszony
kasuje pending; sonda 390×844 — misja 1 (start, duch huty,
✓ Postaw, fundament i budowniczy), wolna gra startuje z duchem
huty (obrót kamery 0°/45°/90° potwierdza harness, sonda nie
wykonała gestu obrotu), smoke EN (?lang=en: Emberdust, HUD EN).
Zero błędów konsoli, overflow X 0 px, audyt pass. To
sonda/harness, nie fizyczny telefon Mar — realne FPS, nagrzewanie,
gesty w ręku i audio nadal niepotwierdzone. Wersja plików
`pages34` we wszystkich 33 linkach CSS/JS. Sprite'y i lektor bez
zmian; nic nie publikowano na zewnątrz, bez wgrywania na
GitHub Pages.

## Runda pages35 — czytelny HUD, mini-cel w alarmie, teksty autosave (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Pomiar przed zmianą (harness Playwright, headless Chrome 390×844):
etykiety zasobów 8 px, wartości 12,5 px, kolumna 60 px, listwa
zasobów+sterowania 80 px, mapa (stage) 686 px wysokości, cele
sterowania 44 px, overflow X 0 px. Po zmianie: etykiety 10,5 px
(Alegreya Sans, naturalna wielkość liter), wartości 15 px, kolumny
dobrane do najszerszej wartości (poddani najszersi; „140/140”
55 px i „Emberdust” 56 px mieszczą się w kolumnie 66 px), listwa
83 px przy mapie nadal 686 px, cele 44 px, overflow X 0 px.

Zmiana: podczas alarmu baner dalej zajmuje slot chipa celu, ale
pod kompasem (slot mini-kroniki, ukrytej w alarmie) pojawia się
mini-cel 🎯 44×44 px z licznikiem postępu z tekstu celu, gdy taki
występuje; stuknięcie rozwija pełny cel na 4 s pod banerem, drugie
zwija, po alarmie wraca chip celu. Teksty autosave PL/EN w menu
głównym i pauzie ujednolicone z zachowaniem: co ok. 15 s na
telefonie, co ok. 10 s na komputerze, w wolnej chwili między
klatkami, przy wyjściu i ważnych decyzjach od razu; format zapisu
i sloty trybów bez zmian.

Testy (harness 390×844, wszystkie PASS): menu, misja 1 (start,
duch huty, ✓ Postaw, fundament w kolejce), wymuszony alarm
(baner widoczny, chip celu ukryty, mini-cel 44×44 bez kolizji
z kompasem i banerem, stuknięcie pokazuje pełny cel, po alarmie
chip celu wraca i mini-cel znika), obrót kamery klawiszem E
i stuknięcie kompasu, zapis/przeładowanie/Kontynuuj (gra wznowiona
z fundamentem), stary zapis bez pól cam/discoveries/biome/
gateCharge wczytuje się i gra dalej, wolna gra startuje z duchem
huty, smoke EN (?lang=en: EMBERDUST, etykieta Emberdust, tekst
autosave 15/10 s). Zero błędów konsoli aplikacji, overflow X 0 px.
To harness, nie fizyczny telefon Mar — realne FPS, nagrzewanie,
gesty w ręku i audio nadal niepotwierdzone. Wersja plików
`pages35` we wszystkich 33 linkach CSS/JS. Sprite'y, lektor i mgła
bez zmian; nic nie publikowano na zewnątrz, bez wgrywania na
GitHub Pages.


## Runda pages36 — wyprawy łupieżcze przez wrota (2027-01-02, wpis odtworzony w rundzie pages37)

Zakres odtworzony z kodu i dokumentacji (moduł
`assets/js/27-gate-raids.js` i integracje w modułach 07, 12, 15, 19,
22): od misji 5 kampanii (w wolnej grze/Endless po odblokowaniu
misji 5) oddział 2/4/6 najsilniejszych żołnierzy bez kasztelana
grabi świat o wybranym adresie; prowiant 3 żywności i 2 wody na
żołnierza, jedna wyprawa naraz, konflikt z ekspedycją, brama
stygnie 45 s po powrocie. Obrona świata rośnie z daniną scenariusza
i czujnością po grabieżach; łup (żaropył wprost do daniny,
żywność, woda, budulec), rany/polegli, morale, reputacja kampanii
przy pierwszej wyprawie w misji i możliwy zapowiedziany odwet
banitów. Panel Wojsko ma skrót do Więcej → Brama, a panel Bramy
pokazuje obronę, siłę, szacowany łup, czas i odliczania.

Uczciwie: dla samej rundy pages36 nie zapisano wyników harnessu ani
sondy, więc nie da się ich potwierdzić wstecznie i nie dopisujemy
wymyślonych testów. Weryfikacja wypraw wykonana w rundzie pages37
(sonda 390×844 niżej) dotyczy kodu pages37 z areną. Fizyczny
telefon Mar nadal niepotwierdzony.

## Runda pages37 — odchudzenie renderu późnej gry + arena bitwy wypraw (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Render: duży stan Endless (104×74, 113 budynków, 1655 dróg,
64 tragarzy, 37 żołnierzy, 16 banitów, mgła odkryta na 7696 pól,
zoom 1,78) mierzony tym samym harnessem CPU przed i po (mediana
40 klatek `draw()` z wymuszoną rasteryzacją; liczby bezwzględne
zawyżone przez rasteryzację CPU, proporcje miarodajne — to harness,
nie fizyczny telefon). Główna diagnoza: kaskada dorysowań nad mgłą
rysowała prawie całą osadę dwa razy (54 byty dorysowane przy tylko
8 budynkach faktycznie przykrytych mgłą). Teraz zbiór dorysowań
liczy się przed pierwszym przebiegiem i każdy byt rysuje się raz —
nad mgłą w kolejności głębi, gdy przykryty lub przed fasadą
przykrytego budynku (własne budynki/ludzie nadal jaśni nad mgłą,
mgła nadal kryje teren i wrogów). Do tego pule prostokątów mgły,
stały komparator głębi, liczbowe klucze kompozytów budynków i LRU
po stemplu użycia (budynki, propy, kopie sprite'ów) zamiast
przesuwania tablic na każde trafienie, reużywane obiekty pozy
i geometrii, mniej cząstek życia budynków i bez długiego cienia
postaci w trybie termicznym. Wypieki kompozytów nadal w jakości
`high`, sprite'y i lektor bez zmian.

Pomiar przed → po (mediana ms/klatkę, `drawImage`/klatkę):
kąt 0°: 155,4 → 119,0–127,7 ms, 1053 → 740; kąt 45°: 151,1 →
107,8–115,2 ms, 1170 → 816; kąt 90°: 107,6 → 107,4–117,8 ms,
658 → 653; zoom-out 0,62: 127,0 → 105,9–110,3 ms, 2165 → 1638.
Rozrzut ms to szum współdzielonego CPU harnessu; spadek liczby
`drawImage` jest deterministyczny (−30%/−30%/−1%/−24%). Digest
symulacji 600 ticków tego samego stanu przed i po identyczny:
`ea018528` — balans, ekonomia, prędkość i zasady bez zmian.

Arena bitwy wypraw (panel Więcej → Brama): po wysyłce oddziału
otwiera się lekka arena innego świata (osobny canvas w panelu,
istniejące malowane sprite'y żołnierzy i obrońców, pierścień wrót
i skład świata, bez pełnej mapy i nowych grafik). Bitwa toczy się
sama w ticku wyprawy; rozkazy: **szturm** (więcej łupu, więcej
strat, przełączalny) i **odwrót** (wcześniejszy powrót do 7 s,
mniej łupu i strat); „Wróć do osady” chowa arenę, bitwa idzie
dalej sama, wraca się przyciskiem „Oglądaj arenę bitwy”. Wynik
areny (rozbita obrona + zagarnięty łup) zastępuje dawny losowy
stosunek sił: łup skaluje się z zagarniętą częścią, rany i polegli
wynikają wprost z bitwy (poległy na arenie nie wraca, odwrót
łagodzi rany ocalałych). Arena rysuje się tylko gdy widoczna
(rAF 20 klatek/s, w trybie termicznym 10, pauza przy ukrytej
karcie), więc osada za nią nie płaci. Stan areny jedzie w zapisie
gry (`S.gateRaid.arena`, walidowany przy wczytaniu; stary zapis
bez areny odtwarza ją w ticku).

Testy (sonda 390×844, 22/22 PASS): menu z mapą bohaterem i kampanią
20 misji, misja 1 (duch huty, ✓ Postaw, fundament w kolejce, chip
celu), obrót kamery klawiszem E i stuknięcie kompasu (cała mapa),
zapis → przeładowanie → Kontynuuj, stary zapis bez
cam/discoveries/biome/gateCharge, wolna gra i Endless startują
z duchem huty, misja 5: panel Bramy, wysyłka oddziału, arena
otwarta i przewinięta w kadr, rozkaz szturm, bitwa do powrotu
z łupem (żaropył do daniny w statystykach), druga wyprawa:
odwrót (powrót ≤7 s), zapis w trakcie wyprawy → przeładowanie →
Kontynuuj → arena i faza odwrotu przeżywają, odwrót domyka się po
przeładowaniu. Macierz balansu areny (oddział 2/4/6 × obrona
12/18/26, szturm, odwrót): silniejszy oddział = wyższy wynik
(0,43 → 0,81), odwrót po ~25 s = mało łupu i prawie bez strat,
szturm = pełny łup szybciej kosztem większych obrażeń. Smoke EN
(?lang=en: Emberdust: Tharune Colony, arena po angielsku bez
polskich wstawek w nowych tekstach). Zero błędów konsoli aplikacji,
overflow X 0 px, brak uszkodzonych obrazów. Wersja plików
`pages37` we wszystkich 34 linkach CSS/JS (5 CSS + 29 JS; nowy
moduł 27 dodał jeden link względem pages35). Nic nie publikowano
na zewnątrz, bez GitHub Pages. Realne FPS, nagrzewanie,
pinch/twist i audio na fizycznym telefonie Mar nadal wymagają
jego sprawdzenia.

## Runda pages38 — niespodzianki areny wypraw (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Zdarzenie losuje się przy wysyłce oddziału i ujawnia po ok. 3,6 s
na arenie (dziennik, status areny, panel Bramy, rysunek canvasu);
odwrót przed ujawnieniem je omija. Pusty świat (10%): arena bez
obrońców, składu i łupu, powrót po maks. 12 s bez walki i strat —
tylko prowiant i czas (morale, reputacja, ładunek bramy i odwet
bez zmian, szturm zablokowany). Pościg przez wrota (12%): wrogi
oddział atakuje na arenie (+2–3 obrońców), a po powrocie ocalałych
obrońców zapowiedziany najazd 2–4 napastników wychodzi z pierścienia
wrót po skład za ok. 20 s (alarm, baner kryzysu na bramę, obrona
garnizonem). Skarbiec bez straży (połowa obrońców, łup ×1,45),
burza popiołu (bitwa ×0,62, łup ×0,80, smugi na canvasie), zasadzka
(+2 obrońców, obrażenia ×1,35, łup ×1,15), jeńcy/osadnicy
(1–2 tragarzy do lenna, morale +3), artefakt bramy (+6 żaropyłu,
podwójny ładunek, morale +2); bez zdarzenia 38%. Zdarzenie jedzie
w zapisie wyprawy; trwająca wyprawa z zapisu pages37 nie dostaje
zdarzenia wstecz. Sprite'y i lektor bez zmian, bez nowych przycisków.

Testy (Chromium 390×844, wymuszone zdarzenia, 35/35 PASS): misja 5
odblokowana; pusty świat (0 obrońców, 0 łupu, wszyscy wracają,
morale/reputacja/ładunek/odwet nietknięte, dziennik i arena);
pościg (dodatkowi obrońcy, zapowiedź 20 s, spawn przy bramie,
baner kryzysu); skarbiec/burza/zasadzka/jeńcy/artefakt/brak
zdarzenia (mnożniki, tragarze, ładunek); zapis w trakcie pustej
wyprawy → przeładowanie → kontynuacja → powrót bez łupu; stary
zapis areny bez pól zdarzenia (event 'none', powrót normalny);
odwrót przed ujawnieniem omija pościg; EN (?lang=en: panel, arena
pustego świata i pościgu oraz dziennik bez polskich wstawek
w nowych tekstach — przy okazji wzorce całych zdań EN idą przed
tłumaczeniem fraz, żeby zdania z liczbami nie mieszały języków).
Zero błędów strony. Wersja plików `pages38` we wszystkich 34 linkach
CSS/JS. Nic nie publikowano na zewnątrz, bez GitHub Pages. Realne
FPS, nagrzewanie i audio na fizycznym telefonie Mar nadal wymagają
jego sprawdzenia.

## Runda pages39 — indeks przestrzenny omijania ludzików (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Diagnoza z pomiaru (Chromium 390×844, tłum 117 ludzików: 64 tragarzy,
37 żołnierzy, 16 banitów + budowniczy, trasy przez planszę misji 1):
`followPath` kosztował 0,59 ms/tick, z czego samo omijanie innych
ludzi ~0,43 ms (117×117 sprawdzeń co tick; solo bez sąsiadów
0,14 ms), a separacja ciał tylko 0,05 ms/tick. Naprawa: siatka
komórek 1,6 pola budowana raz na tick symulacji (klucz `S.tick` +
tożsamości i długości grup, więc spawn/śmierć/powrót z wyprawy
w trakcie ticku wymusza przebudowę); omijanie bierze sąsiadów
z promienia 1,21 + 0,30 zapasu na dryf pozycji w ticku, kandydaci
nadmiarowi odpadają na tych samych dokładnych sprawdzeniach,
a kolejność przetwarzania odtwarza sortowanie po dawnym porządku
grup. Małe osady (<28 ludzi) idą dawnym skanem wprost. Separacja
została na pełnym skanie par: siatka z sortowaniem nie była
szybsza (odrzucenie dalekiej pary to dwa mnożenia), a w skrajnie
gęstym tłumie korekty par przesuwają ciała dalej niż zapas
promienia zapytania. Sprite'y i lektor bez zmian, balans bez zmian.

Pomiar przed → po (mediana ms/tick, ten sam harness, powtórki):
`followPath` 0,59 → 0,17–0,18 (−70%), `followPath`+separacja
0,67 → 0,24–0,25 (−63%), separacja 0,049 → 0,047–0,049 (bez zmian).
Digest pozycji/prędkości po 600 tickach identyczny przed i po
(`6171b225`), także w gęstym tłumie 3×3 pola (`ab9b5b33`) — wynik
co do bitu ten sam. Smoke: misja 1 (3600 ticków), wolna gra
(3600) i Endless (1800) z digestami identycznymi jak przed zmianą,
autosave → wczytanie → dalsze 600 ticków, spawn i śmierć ludzików
w trakcie ticku przy aktywnej siatce bez błędów i NaN. Wersja
plików `pages39` we wszystkich 34 linkach CSS/JS. Nic nie
publikowano na zewnątrz, bez GitHub Pages. Realne FPS, nagrzewanie
i audio na fizycznym telefonie Mar nadal wymagają jego sprawdzenia.

## Runda pages40 — handler zagadki zaworów lawy, misja 12 (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Bloker z testu live pages38: przyciski czerwony/czarny/mosiężny
w misji 12 „Kuźnia głębi” nie reagowały w PL ani EN. Handler
przepisany na delegację kliknięć na `document` z samonaprawą
renderu panelu (szczegóły: LOGIKA_GRY.md, pages40).

Test na widoku telefonu 390×844 (dotyk, prawdziwe tapnięcia
w przyciski, kampania odblokowana do misji 10 w zapisie testowym):
misja 12 PL — mosiężny (+1) → mosiężny (+1) → czerwony (×2),
zagadka rozwiązana, +16 budulca; misja 12 EN — brass → brass →
red, „Riddle solved”. Dodatkowo: ręczne otwarcie szuflady
Więcej → Brama bez skrótu z karty celu, przejście misji 11
i od razu misji 12, przeładowanie strony i kontynuacja
z autosave, zła odpowiedź (czerwony: hałas +6, krok bez zmian)
i przełączenie PL→EN w trakcie zagadki, odtworzenie DOM panelu
bez listenerów oraz wyczyszczenie panelu z zewnątrz (render
odtwarza 3 przyciski), uszkodzony krok zapisu (99 → ostatni
krok). Wszystkie ścieżki kończą się rozwiązaną zagadką, zero
błędów strony. Wersja plików `pages40` we wszystkich 34 linkach
CSS/JS. Nic nie publikowano na zewnątrz, bez GitHub Pages.
Sprite'y i lektor bez zmian.

## Runda pages41 — chip celu unit/puzzle i szyfr Gildii misji 16 (2027-01-02, harness/sonda — NIE fizyczny telefon Mar)

Dwa błędy z inspekcji pages40 naprawione jedną paczką (szczegóły:
LOGIKA_GRY.md, pages41): chip celu rekrutacji otwiera Wojsko
z wybraną jednostką, chip zagadki otwiera Więcej→Brama
z zagadką w kadrze, a szyfr misji 16 krok 3 ma sumy 13/15/18
i dokładnie jedną parzystą odpowiedź w PL i EN.

Test na widoku telefonu 390×844 (dotyk, prawdziwe tapnięcia,
kampania odblokowana w zapisie testowym), 40/40 sprawdzeń:
misja 11 — chip „Wyszkol 2 lodowych zwiadowców (0/2)” otwiera
szufladę Wojsko, `trainType=frostscout`, przycisk jednostki
zaznaczony i w kadrze ([19,452,132,543]); po dodaniu zwiadowców
chip zagadki otwiera Więcej→Brama, `#puzzleBox` z 3 opcjami
w kadrze ([19,232,371,588]). Misja 16 PL i EN, krok 3: opcje
☀+≋ / ☀+♜ / ☀+♜+≋, sumy 13/15/18, zła opcja odrzucona
(hałas +6, krok bez zmian), poprawna rozwiązuje. Regresja:
zawory lawy misji 12 PL i EN rozwiązane tapnięciami i nadal
rozwiązane po przeładowaniu strony i Kontynuuj; misja 1 — chip
budowy uzbraja hutę, budowa zamówiona (kolejka 1), obrót kamery
stuknięciem +45° (Δ0,785 rad); budowa budynku i drogi w mgle
zablokowana komunikatem o mgle wojny; chip kryzysu żywności
uzbraja oranżerię, chip kryzysu wody wieżę rosy, jak dotychczas;
zapis→przeładowanie→Kontynuuj wraca do misji 1; stary zapis bez
pól cam/discoveries/biome/gateCharge wczytuje się i czas gry
idzie dalej; wolna gra (plansza lenno) i Endless (seed
pages41-test) startują; smoke EN (?lang=en): tytuł Emberdust:
Tharune Colony. Overflow X 0 px, zero błędów strony (pageerror);
w konsoli harnessu tylko ERR_INTERNET_DISCONNECTED dla fontów
Google (sandbox bez sieci), bez błędów aplikacji. Wersja plików
`pages41` we wszystkich 34 linkach CSS/JS w index.html, żaden
link pages40 nie został. Nic nie publikowano na zewnątrz, bez
GitHub Pages. Fizyczny telefon Mar: niepotwierdzony — realne FPS,
nagrzewanie i audio nadal wymagają jego sprawdzenia. Sprite'y
i lektor bez zmian.

## Runda pages43 — muzyka OGG, bramka intro, EN decyzji (2027-01-02, harness 390×844 — NIE fizyczny telefon Mar)

Prawdziwe tapnięcia dotykowe (CDP Input.dispatchTouchEvent),
zero błędów konsoli: świeży start PL pokazuje bramkę zamiast
menu („Obejrzyj intro z głosem” / „Pomiń intro”), pominięcie
zapisuje flagę i pokazuje menu z przyciskiem intro tuż pod
„Graj — misja 1”, przeładowanie bez bramki. Przełącznik
PL/EN na bramce działa tapnięciami w obie strony. Obejrzenie
PL: głos `narrator-v3-intro.mp3` gra, napisy idą za głosem,
naturalne zakończenie (przyspieszone odtwarzanie ×16)
zapisuje flagę i wraca do menu. EN: bramka „Watch the intro”
/ „Skip intro”, głos `narrator-en-intro.mp3`, angielskie
napisy, pauza „▶ Resume” / wznowienie „❚❚ Pause”, pominięcie
zapisuje flagę. Odrzucone `audio.play()` (stub NotAllowedError):
bramka zostaje z prośbą o ponowne stuknięcie, flaga
niezapisana. Autosave i niepodjęta decyzja po misji czekają
za bramką; po pominięciu wraca „Kontynuuj zapis” / modal
decyzji. Muzyka: tryb file, stem menu gra od razu (gain 0,53),
baza w fazie (różnica currentTime < 12 ms), bojowy leniwy
(readyState 0 w menu), po starcie misji crossfade na bazę
(0,92), alarm podnosi stem bojowy do 0,72–0,75, ducking
lektora obniża gain muzyki 0,277 → 0,097, 4 s obserwacji
bez long tasków. Szew pętli: menu i baza zawijają się
w przeglądarce bez pauzy; zdekodowane OGG mają dokładne
długości 25,92/103,68 s, szczyt ok. −1 dB, skok szwu
≤ 0,004. Błąd pliku muzyki przełącza na syntezę proceduralną
(lookahead ~1,05 s). Modal decyzji EN w całości po angielsku
(nagłówek, opcje, skutki, reputacja, pominięcie, stopka).
Wersja zasobów pages43. Nic nie publikowano na GitHub.
Fizyczny telefon Mar: niepotwierdzony — realne brzmienie,
FPS i nagrzewanie nadal wymagają jego sprawdzenia.
Sprite'y i lektor bez zmian.
