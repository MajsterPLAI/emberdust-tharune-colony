# Żaropył / Emberdust: Tharune Colony — logika gry

> Dokument opisuje **stan faktyczny kodu** na 31.12.2026 (po naprawie
> niespójności z audytu i wdrożeniu drzewa decyzji kampanii),
> a nie życzenia projektowe. Liczby pochodzą z modułów danych i symulacji
> w `assets/js/`. Układ plików i zasady pracy z kodem opisuje osobno
> `assets/ARCHITECTURE.md`. Na końcu tego pliku jest audyt sensu logiki:
> co działa dobrze, co jest niespójne i co warto poprawić w pierwszej
> kolejności. **Przy każdej zmianie balansu, misji albo budynku aktualizuj
> ten plik w tym samym commicie/edycji** — inaczej znów „zginie” prawda
> o grze i zostanie tylko kod.

## 1. Czym jest gra

Przeglądarkowa strategia czasu rzeczywistego w duchu Knights and Merchants:
średniowieczne lenno na obcej planecie. Gracz jest kasztelanem Ser Radomirem.
Senior gwiezdny Auron Vey nadał mu płaskowyż Tharune i żąda **daniny
żaropyłu** zgromadzonej w składzie kupieckim, zanim lenno wyschnie.

Trzy zdania, które trzymają całą grę:

1. **Budować można tylko na skale, żaropył leży na popielisku (piasku).**
2. **Nic nie teleportuje się do magazynu** — tragarze fizycznie noszą wodę,
   żywność, budulec i żaropył, a po skale chodzą tylko drogami. Budynek bez
   drogi do składu stoi bezczynnie.
3. **Praca na popielisku robi hałas**, a hałas budzi ryjowca, który poluje
   na tragarzy. Skała jest schronieniem.

Do tego: ludzie piją i jedzą, banici kradną ze składów, wojsko broni lenna,
a plansza 48×34 pól jest zakryta mgłą wojny i odkrywana zwiadem.

## 2. Pętla rozgrywki

```
zwiad (kasztelan/wojsko) → odkryta skała i złoża
        ↓
droga + budynek przy drodze (budowniczy stawia, koszt z góry)
        ↓
tragarze: pole żaropyłu → huta → skład   = danina rośnie
        ↓
woda (wieże rosy) i żywność (oranżeria/piekarnia) utrzymują ludzi
        ↓
hałas / banici / rywal przeszkadzają → wieże, wojsko, cisza, alarm
        ↓
danina + cele misji = wygrana;  brak wody 45 s albo rywal pierwszy = porażka
```

### Start każdej gry

- Plansza 48×34, osada na zachodzie, wschód i południe za mgłą.
- Gotowe budynki: **skład kupiecki, chaty poddanych, wieża rosy**.
- Gotowa sieć dróg: wschodnia droga (długość zależy od planszy, `roadEnd`)
  plus krótkie odnogi do startowych budynków.
- Ludzie: **4 tragarzy, 1 budowniczy (Tomasz z Ciosu), kasztelan-bohater**.
  HUD pokazuje 6 poddanych (tragarze + żołnierze z kasztelanem + 1).
- Zasoby startowe zależą od planszy (woda 68–96, żywność 30–48,
  budulec 30–52, żaropył 0). Morale startowe 85, popularność 52.
- Tempo gry: pauza, 1×, 2×, 3×. Symulacja ma stały tick, render jest płynny.

### Wygrana i porażka

- **Wolna gra:** wygrana po zgromadzeniu daniny planszy (× mnożnik trybu).
- **Kampania:** danina to za mało — muszą być spełnione **wszystkie cele
  główne misji naraz w chwili ukończenia**. Wszystkie cele są żywe jak
  danina (bez zatrzasku): rozbiórka huty, utrata żołnierzy albo kradzież
  żaropyłu cofa cel, a dziennik mówi o tym wprost. Jednorazowe są tylko
  efekty eksperymentów Talu w misji 10.
- **Porażka:** woda = 0 przez 45 s (licznik pragnienia; powrót wody powyżej
  zera resetuje go do 45) albo rywal zgromadzi daninę pierwszy.
- Brak żywności **nie kończy gry** — obniża morale i spowalnia wojsko.
  Budynków nie da się zniszczyć najazdem; banici tylko kradną, ryjowiec
  zabija wyłącznie tragarzy na popielisku.

## 3. Zasoby i ekonomia

| Zasób | Skąd | Dokąd / na co | Limit |
|---|---|---|---|
| Woda | wieża rosy: beczka **8 co 9 s** (bufor 4 beczki); dodatki dają stały dopływ | picie ludzi, koszt budowy, oranżeria (1/skrzynię), ekspedycja | 80 + 60/skład + 90/cysterna (+ dodatki); start 140 |
| Żywność | oranżeria: skrzynia kłosów **co 12 s** (bufor 3, żywność 10 bez piekarni); przez piekarnię: 1 skrzynia kłosów → **2 skrzynie po 10** | jedzenie ludzi, szkolenie wojska (3–4/os.), ekspedycja | 80 (+ spichlerz/wędzarnia) |
| Budulec (kamień) | kamieniołom: blok **4 co 16 s** (bufor 2) | koszt budowy budynków | bez limitu; zlecenia transportu gasną przy ≥ 80 |
| Żaropył surowy | złoże na popielisku: tragarz zbiera **5** w 3,4 s kopania | huta | bufor huty: zamówienia do ~16 w potoku |
| Żaropył gotowy (danina) | huta: **5 surowca → 5 gotowego w 7,5 s** (bufor 15) | skład kupiecki = postęp misji | limit = cel daniny; dostawy gotowej daniny gasną po osiągnięciu celu |

Wszystkie ilości w transporcie są „paczkami” tragarza: woda 8, żywność 7,
kłosy 1 skrzynia, budulec 4, surowiec 5, danina 5. Produkcja budynku działa
tylko, gdy budynek jest **podłączony drogą do składu**; bufor 2 paczek
oznacza, że budynek bez odbioru tragarzy szybko staje.

### Zużycie i morale

- Picie: co 19 s ubywa tyle wody, ilu jest ludzi (tragarze + żołnierze
  z kasztelanem + 1). Start: 6/19 s ≈ **19 wody/min**.
- Jedzenie: co 26 s ubywa tyle żywności, ilu jest ludzi. Start ≈ **14/min**.
- Jedna wieża rosy produkuje do 53 wody/min, jedna oranżeria do 50 żywności/min bez piekarni (100 przez piekarnię); wąskim gardłem są kursy tragarzy, więc priorytety dostaw liczą czas do wyczerpania zapasów. Dawniej: wieża 48/min, oranżeria 30
  żywności/min (60/min przez piekarnię) — **produkcja z zapasem pokrywa
  zużycie; prawdziwym kosztem wody jest budowa** (6–20 wody/budynek).
- Morale dąży co sekundę do celu: baza 88; woda < 30: −10, woda < 15: −28;
  żywność < 12: −14, żywność = 0: −34; świeża strata (45 s): −16;
  polowanie ryjowca: −10; popularność dokłada od −9 do +12; budynki morale
  dokładają swoje. Zakres 18–100, zmiana maks. +1,4/−2,2 na sekundę.
- Tempo pracy = `0,62 + 0,38 × morale/100` (przy morale 85 ≈ 0,94;
  przy 18 ≈ 0,69; przy 100 = 1,00), razy bonusy budynków i ewentualny
  +15% z ekspedycji/Echa. Wpływa na prędkość tragarzy i budowniczego,
  kopanie, hutę i piekarnię.
- Popularność (52 na starcie) liczy się z: piekarnia +12 / oranżeria +6,
  zapas wody, pełne spichlerze +8, głód −12, chaty +2 (maks. +8),
  wieże i koszary −2 każda („respekt”), polowanie ryjowca −10.
  Zakres 5–98. Wpływa tylko przez morale.

### Priorytety logistyki

Gracz wybiera priorytet: równowaga / woda / żywność / danina. Bazowa
kolejność zleceń tragarzy (niżej = wcześniej): danina 30, surowiec 35,
żywność 40, kłosy 45, woda 50, budulec 60. Wybrany priorytet obniża swoją
grupę o 22. Kryzysy same wskakują na górę: woda < 14: −45, woda < 26: −32, woda < 42: −18;
żywność < 8: −40, żywność < 16: −16; budulec < 6: −25. Dodatkowo działa
anty-głodzenie łańcucha: przy ≥ 2 wolnych tragarzach jedno zlecenie daniny
i jedno surowca wchodzą na początek kolejki niezależnie od priorytetów.

## 4. Budynki

Każdy budynek zajmuje **2×2 pola skały**, koszt (woda + budulec) płaci się
z góry przy zamówieniu, a stawia go jeden budowniczy z kolejki FIFO.
Droga kosztuje 0 i stawia się 0,8 s/pole. Rozbiórka gotowego budynku nie
zwraca kosztów; anulowanie zamówienia w kolejce zwraca całość. Ostatniego
składu nie da się rozebrać.

### Rdzeń: 12 narzędzi (zawsze dostępne)

| Budynek | Woda | Kamień | Czas | Działanie |
|---|---:|---:|---:|---|
| Droga | 0 | 0 | 0,8 s | tragarze chodzą po skale tylko drogami |
| Wieża rosy | 12 | 2 | 8 s | beczka wody 8 co 9 s (bufor 4) |
| Cysterna | 8 | 2 | 7 s | +90 pojemności wody |
| Kamieniołom | 6 | 1 | 8 s | blok budulca 4 co 16 s |
| Huta żaropyłu | 16 | 3 | 10 s | 5 surowca → 5 daniny w 7,5 s |
| Oranżeria kłosów | 10 | 2 | 8 s | skrzynia kłosów co 12 s (koszt 1 wody, tylko gdy wody > 2; bufor 3) |
| Piekarnia | 10 | 2 | 8 s | 1 skrzynia kłosów → 2 skrzynie żywności w 9 s |
| Chaty poddanych | 10 | 2 | 8 s | +2 tragarzy (piją i jedzą) |
| Wieża rycerza | 12 | 3 | 9 s | strzała co 1,1 s, zasięg 4,6 pola, obrażenia 1 |
| Skład kupiecki | 20 | 4 | 12 s | +60 pojemności wody, cel dostaw daniny; własna sieć dróg |
| Koszary wojska | 14 | 4 | 11 s | szkolą do 3 żołnierzy na koszary |
| Rozbiórka | 0 | 0 | — | usuwa drogę, budynek albo zamówienie |

Łańcuchy produkcji (dane `CHAINS`): popielisko → huta → skład (danina);
oranżeria → piekarnia → skład (żywność; bez piekarni kłosy idą prosto jako
żywność 7, a gdy piekarnia ma już 3 skrzynie kłosów w potoku, nadmiar też
idzie prosto do składu); kamieniołom → skład (budulec);
wieża rosy → najbliższa cysterna albo skład (woda).

### Dodatki późnych plansz (20 budynków)

Odblokowane misją 5 (Granica seniora) **na stałe** — zostają w każdej
kolejnej misji i w wolnej grze; plansze z flagą `lateTools` (Granica,
Twierdza, Krater, Korona) mają je od razu. Działają tylko podłączone
drogą; efekty sumują się z limitami (praca maks. +25%,
tragarze +35%, budowniczy +35%, żołnierze +30%, szkolenie +60%,
produkcja +30%, morale +18, zasięg wież +1,6, zanik hałasu +0,9,
oszczędność picia/jedzenia po 35%, spowolnienie banitów 25%).

| Budynek | Koszt woda/kamień | Efekt |
|---|---|---|
| Studnia głębinowa | 14/3 | +3 wody/min |
| Akwedukt | 18/5 | +60 pojemności wody, +1,2 wody/min |
| Sad kryształowy | 14/2 | +2,4 żywności/min |
| Spichlerz | 15/4 | +70 pojemności żywności, jedzenie −10% |
| Młyn żarowy | 17/3 | +1,8 żywności/min, produkcja +4% |
| Wędzarnia | 13/3 | +30 pojemności żywności, +1,2/min, morale +2 |
| Pasieka popielna | 12/2 | +1,5 żywności/min |
| Warsztat ciesielski | 13/2 | budowniczy +8%, +0,9 budulca/min |
| Cegielnia | 14/3 | +2,1 budulca/min |
| Kuźnia | 16/4 | szkolenie +15%, praca +2% |
| Warsztat tragarzy | 13/2 | tragarze +7% |
| Szklarnia kryształów | 18/4 | produkcja +6% |
| Destylarnia rosy | 17/3 | +2,4 wody/min |
| Mennica Gildii | 20/5 | +1,2 budulca/min |
| Targ kupiecki | 16/3 | +1,2 żywności/min |
| Szkoła kasztelana | 16/4 | praca +5% |
| Baszta łuczników | 18/5 | zasięg wież +0,5 |
| Palisada graniczna | 14/4 | banici 6% wolniej |
| Lazaret | 16/4 | wojsko leczy się samo (0,03 HP/s) |
| Stajnia | 17/4 | wojsko +8%, tragarze +3% |

### Dodatki morale i ciszy (przywrócone) oraz wycięte (6 budynków)

Fontanna (+4 morale), karczma (+6 morale), kaplica rosy (+5 morale,
hałas cichnie +0,18/s) i dzwonnica ciszy (hałas cichnie +0,30/s,
+3 morale) wróciły do katalogu dodatków — mechaniki morale i zaniku
hałasu znów żyją. Wycięte zostają: łaźnia, teatr, ratusz,
obserwatorium, pomnik i latarnia (`CUT_TOOLS`); definicje zostają,
żeby stare zapisy z postawionymi budynkami działały.

**Pasywne dodatki nie teleportują zasobów.** Studnia, sad, cegielnia,
mennica itd. gromadzą produkcję w buforze budynku (maks. 2 paczki po 4),
a do zapasów trafia ona dopiero na plecach tragarza, jak każda inna
dostawa. Budynek bez drogi do składu nie produkuje i nie dostaje tragarzy.

## 5. Drogi, łączność i budowanie

- Sieć dróg składu: BFS od pól przyległych do każdego składu. Budynek jest
  podłączony, gdy którekolwiek pole obok jego footprintu 2×2 należy do sieci.
  **Każdy skład tworzy własną sieć** — drugi skład na wyspie działa od razu,
  bez drogi do pierwszego. Zasoby (woda/żywność/budulec/danina) są jednak
  **globalną pulą**, więc dostawa do dowolnego składu zasila całe lenno.
- Budować i kłaść drogi można tylko na **odkrytej** skale (mgła wojny).
  Duch budynku pokazuje, czy miejsce jest przy sieci; budynek bez drogi
  można postawić, ale będzie stał bezczynnie (ikona ⛓).
- **Automatyczna droga:** przy zamówieniu budynku gra sama zamawia
  najkrótszą drogę do sieci składu (maks. 18 nowych pól), budowniczy
  dociąga ją przed budynkiem. Dalej niż 18 pól trzeba dociągnąć ręcznie.
- Jeden budowniczy, kolejka FIFO z **priorytetem gracza**: każde zamówienie
  z listy kolejki można przenieść przyciskiem „⬆ priorytet” na początek
  (za bieżącą budowę), zamiast czekać na całe FIFO. Decyzje kampanii mogą
  też przyspieszyć budowę (terminator Tomasza). Budowniczy chodzi po skale (nie tylko drogami), prędkość
  2,7 pola/s × tempo pracy. Gdy nie dojdzie do placu, zamówienie anuluje się
  ze zwrotem kosztów (bezpieczniki po 30 s i 2 próbach).
- Cofanie (Ctrl+Z / przycisk) działa tylko na zamówienia jeszcze
  w kolejce, ze zwrotem kosztów; historia cofania trzyma 12 pozycji.


## 6. Ludzie: tragarze i sterowanie nimi

Tragarzami **nie steruje się ręcznie** — przydział zleceń jest automatyczny
(co 0,35 s), jak w K&M. Gracz steruje nimi pośrednio: drogami, priorytetami
logistyki, dzwonem alarmowym i liczbą chat.

- Zlecenie powstaje dopiero, gdy **cała trasa istnieje**: odbiór i dostawa
  potwierdzone przed rezerwacją towaru. Budynek odcięty od składu nie
  dostaje tragarzy wcale. Rezerwacje (resB/resF/resS/resR, inRaw, inGrain)
  zapobiegają podwójnemu odbiorowi tej samej paczki.
- Zbiór surowca: tragarz idzie drogą do huty, wychodzi na popielisko do
  złoża wybranego BFS-em po prawdziwej trasie (tylko odkryte pola ze
  złożem ≥ 5; 5 jednostek rezerwuje się od razu), kopie 3,4 s i wraca.
  Huta zamawia 2 zbieraczy, gdy w potoku < 10 surowca, 1 gdy < 16, potem 0.
  Łącznie zbieraczy maks. połowa liczby tragarzy (min. 2).
- Prędkość tragarza 2,35 pola/s × tempo pracy × 1,08 w granicach lenna
  × bonusy budynków. Po skale tylko drogami, po popielisku dowolnie
  (i głośno). Wolni tragarze wracają pod skład.
- Pełne magazyny nie generują zleceń: woda wozi się tylko przy zapasie
  < pojemność − 8, żywność przy < pojemność − 7, budulec przy < 80.
- Bezpiecznik zaklinowania: tragarz stojący 7 s z trasą przelicza drogę
  albo oddaje zlecenie; ładunek wraca do źródła, nic nie znika.
- Alarm (dzwon): tragarze rzucają zlecenia i chowają się przy składzie,
  wojsko wraca bronić; ponowny dzwon odwołuje alarm.
- Pożarty tragarz: następcę przysyłają chaty po 16 s (jeśli istnieje choć
  jedna chata). Chaty nie mają limitu tragarzy — każda daje +2, ale każdy
  pije i je, więc populacja sama się ogranicza kosztami utrzymania.

## 7. Zagrożenia

### Hałas i ryjowiec

- Hałas rośnie: kopanie **+1,7/s** na zbieracza, chodzenie tragarza po
  popielisku +0,42/s, wojsko na popielisku +0,22–0,30/s. Mnożnik trybu:
  spokojny 0,65, standard 1, wyzwanie 1,2 (Echo Talu: ×0,65 na stałe).
- Hałas cichnie: 0,55/s, gdy ktoś stoi na popielisku, 1,75/s, gdy popielisko
  jest puste (+ bonusy budynków, w praktyce niedostępne — patrz wycięte).
- Progi: 55% ostrzeżenie; **70% ryjowiec się budzi** (drżenie, min. 6 s
  telegrafu — nigdy nie poluje z zaskoczenia); **85% zbieracze wstrzymują
  zbiór** (nowe zlecenia surowca gasną do spadku ≤ 55%); **100% polowanie**
  (osiągnięte 100% jest zapamiętane, ale zejście poniżej 85% przed końcem
  drżenia ratuje gracza). Zejście poniżej 45% usypia ryjowca z powrotem.
- Ryjowiec budzi się **pod popieliskiem przy zbieraczach** (pierścień
  6–8 pól od najbliższego tragarza na popielisku), nie na wschodniej
  krawędzi planszy 48×34 — powiększenie planszy nie osłabia już zagrożenia.
- Polowanie: cel to najbliższy tragarz na popielisku; prędkość falami
  1,22–1,60 pola/s (tragarz ucieka 2,6, więc na otwartym zwykle ucieknie;
  ginie, gdy ryjowiec podejdzie na < 0,65 pola). Po pożarciu hałas spada
  do 35 i bestia odchodzi ku najbliższej krawędzi. Bez celu albo po 34 s
  polowanie się kończy. Tragarze na popielisku sami uciekają na najbliższą drogę.

### Banici

- Najazdy zapowiadane 12 s wcześniej. Pierwszy najazd: czas planszy
  (`raidT` 105–190 s, tryb wyzwanie ×0,65, decyzje kampanii mogą go
  przesunąć), potem **co 110 s** (+ przerwa z decyzji). Liczba banitów:
  1 + danina/45, maks. 3. HP 3, prędkość 1,7 (ucieczka 2,05).
- Banici spawnują się w pierścieniu popieliska 9–12 pól od **losowego
  składu** (z prawdziwą trasą BFS), nie na wschodniej krawędzi planszy.
  Każdy idzie do swojego składu — wschodni skład też wymaga obrony —
  i kradnie:
  5 żaropyłu, albo do 10 wody, albo do 8 żywności — w tej kolejności —
  i ucieka na wschód. Zabity oddaje łup. Przy HP 1 zawraca sam.
- Wieże strzelają do banitów w zasięgu (nie do uciekających bez łupu).
  Strzały mają balistykę: wyprzedzenie celu, grawitacja, mogą chybić.
- Granice lenna (promień: skład 4,4, wieża 3,6, koszary 3,4, chaty 2,4):
  banita w granicach porusza się wolniej (×0,82, ucieczka ×0,90)
  i co 7 s traci 1 HP („wyniszczenie”). Ranny banita otoczony przez
  ≥ 3 żołnierzy łamie morale i ucieka.

## 8. Wojsko i kasztelan

| Jednostka | Koszt żywności | HP | Obrażenia | Zasięg | Szybkość | Uwagi |
|---|---:|---:|---:|---:|---:|---|
| Rycerz | 4 | 9 | 1 | 0,95 | 2,25 | wytrzymały |
| Włócznik | 3 | 6 | 1 | 1,30 | 2,60 | szybki |
| Łucznik | 3 | 4 | 1 | 3,60 | 2,45 | strzała co 1,5 s, kruchy |
| Kasztelan (bohater) | — | 15 (+3/poziom) | 2 (+1 od 3. poziomu) | 1,05 | 2,55 | aura: żołnierze w promieniu 3,6 idą +10% szybciej i mają 25% szans bloku |

- Koszary podłączone drogą szkolą automatycznie wybrany typ rekruta:
  pierwszy po 3 s, następni co 16 s, limit 3 na koszary (globalnie).
  Brak żywności wstrzymuje szkolenie. Żołnierze bez koszar („sieroty”)
  są adoptowani przez nowe koszary.
- Rozkazy: **Idź** (marsz, nie ściga), **Atakuj** (marsz z walką po drodze,
  zasięg wykrywania 7), atak na wskazanego banitę, **Trzymaj** (pozycja),
  patrol między dwoma punktami, odwrót do składu, kolejka rozkazów
  (Alt+klik), grupy Ctrl/Alt+7/8/9, szyk: linia / klin / krąg,
  postawy: agresywna / obronna / trzyma pozycję. Rozkaz garnizonu:
  warta / patrol / polowanie / zbiórka.
- Walka: żołnierz ściga wroga w zasięgu wykrywania zależnym od rozkazu
  (warta 5,5). Banita oddaje 1 obrażenie co 1,25 s tylko w zwarciu;
  osłona terenu (skała przy budynku) daje 40% szans bloku, aura bohatera
  +25%. Głód (żywność = 0) spowalnia wojsko do 72%.
- Leczenie: przy składzie/koszarach +1 HP co 2,5 s (gdy jest żywność),
  lazaret leczy wszędzie powoli. Rangi: 2 zabójstwa = weteran (+2 HP),
  4 = czempion (+1 obrażeń).
- Kasztelan zdobywa XP: +1 za dostawę daniny, +2 za zabitego banitę;
  progi poziomów 3/7/12/18/26. Po śmierci wraca przy składzie po 30 s
  z zachowanym poziomem. Kasztelan jest też głównym zwiadowcą (wzrok 6).

## 9. Rywal: SI adaptacyjna i hot-seat

- Rywal-lennik (baron Kazimir) ściga się o tę samą daninę. Jego danina
  rośnie w tempie `cel/1200` na sekundę × trudność × rozbieg
  (22% na starcie, pełne tempo po ~10,7 min), czyli baza to ok. 16–20 min
  do celu. Uczta daje ×1,3 na 45 s.
- Akcje rywala kosztują wpływy (start 34, regeneracja 1,1/s, maks. 100):
  najazd banitów 40, budzenie ryjowca (+38 hałasu) 30, karawana daniny
  (+4 po 20 s jazdy; koszt 25 i rośnie o 15 co użycie, cooldown 45 s),
  uczta 20.
- SI co 3 s klasyfikuje styl gracza (rush / obronny / gospodarczy /
  ekspansywny / zrównoważony), szacuje skill z tempa daniny i skaluje
  trudność w granicach 0,55–1,12 (rubber-band: prowadzący gracz dostaje
  presję, przegrywający oddech i brak ataków). Kontrstrategie: atak na
  wodę, wyścig daniny przeciw wieżom, budzenie ryjowca przeciw rushowi,
  presja banitów przy prowadzeniu gracza. Pierwsze 55 s SI nie atakuje.
- Pamięć stylu i tempa gracza przechodzi między grami **w obrębie sesji**
  (nie zapisuje się na dysku).
- Hot-seat: gracz 2 wykonuje te same akcje przyciskami albo klawiszami
  `,` (najazd), `.` (ryjowiec), `/` (karawana); jego danina sama rośnie
  w 45% tempa SI, resztę robią akcje. Sieciowego multiplayera nie ma;
  komendy gracza idą przez `dispatchCommand` z `playerId`, co jest
  przygotowaną granicą pod przyszły multiplayer.


## 10. Plansze, teren i mgła wojny

- Teren generuje się deterministycznie z seeda planszy: elipsa płaskowyżu
  z szumem brzegu, wschodnia ostoja z grzędą, dodatkowe masywy, groble
  między wyspami, doliny popieliska, wąwóz z przełęczą na wschodniej
  drodze (y=9). Złoża zwykłe: 16–38 na pole; bogate złoże: 30–54 na pole.
- Gwarancje grywalności: startowa osada i droga zawsze na skale; jeśli
  z końca drogi osiągalne złoża mają < 400 żaropyłu, generator wycina
  kanał popieliska na wschód.
- **Pogranicze za mgłą**: masywy na wschodzie i południu połączone
  groblami (2 rzędy skały), bogate złoża 28–66 na pole — dalej = gęściej.
  Trzy układy wg seeda planszy (klasyczny wschód+południe, ściana
  wschodnia, archipelag południa) z przesuwanymi groblami i rozmiarami
  masywów, więc każda misja ma inny szkielet pogranicza. Generator
  gwarantuje łączność: masyw odcięty od osady dostaje dogroblę w kształcie
  L (budowniczy chodzi tylko po skale).
- Mgła wojny: mgła leży tam, gdzie nie było ludzików — nieodkryte =
  pełna czerń (teren i wrogowie niewidoczni), odkryte poza wzrokiem =
  wyraźnie przyciemniona pamięć, w zasięgu wzroku = jasne. Własne
  budynki, place budowy i ludzie są zawsze widoczni na jasno:
  renderer dorysowuje ich nad mgłą, gdy mgła przykrywa część
  sylwetki sprite'a (wysoki dach sięga ekranowo kilka kafli za
  budynek, poza jego własny zasięg wzroku, więc test samego kafla
  nie wystarczał i mgła przygaszała wierzchołki) — mgła kryje teren
  i wrogów, nie osadę. Wzrok: budynki 5
  (skład 6, wieża/baszta/latarnia 8,5, obserwatorium 10), budowniczy
  4, tragarz 3,4, żołnierz 5, kasztelan 6, drogi 1,6. Start: odkryty
  korytarz wzdłuż startowych dróg (promień 3) oraz grunt wokół
  startowych budynków w promieniu wzroku +2 pola — osada stoi na
  znanej ziemi, reszta planszy za mgłą, a minimapa pokazuje procent
  odkrycia (czarne = nieodkryte, przyciemnione = pamięć, jasne =
  wzrok, własne budynki i ludzie zawsze na jasno). Banici i ryjowiec
  wychodzą z mgły: widać ich tylko w zasięgu wzroku. Koniec gry
  odsłania całą planszę. Na telefonie warstwa mgły ma połowę
  rozdzielczości, odświeża się co ~320 ms i wypieka tylko zmieniony
  obszar. Zapis trzyma odkrytą ziemię; chunk endless dokłada nowe
  kafle jako nieodkryte.
- Budować, kłaść drogi i zbierać żaropył można tylko na odkrytej ziemi,
  więc zwiad kasztelanem/wojskiem jest częścią ekonomii, nie ozdobą.
  Gwarancja startu (naprawa softlocka misji 2/6/10, 2026-12-31):
  generator terenu zawsze kładzie kieszeń popieliska ze złożem tuż za
  końcem wschodniej drogi, odkrytą od startu, więc pierwsza huta ma
  surowiec bez zwiadu; tragarze idący po niego odsłaniają kolejne pola.
  Gdy mimo to połączona huta nie ma osiągalnego odkrytego złoża (np. po
  rozbiórce dróg), chip celu i przyczyna przestoju huty mówią wprost
  o zwiadzie albo dociągnięciu drogi — gra nie milknie w softlocku.
- Podpowiedzi mają jedno źródło prawdy: chip celu, panel zadań i ★
  w docku pokazują ten sam następny krok (samouczek ma pierwszeństwo),
  a powody rekomendacji rozróżniają brak budynku od niskiego zapasu.
  Ludzie nie blokują zamówienia budynku — po budowie ustępują spod
  bryły, więc auto-spot nie staje się „zajęty” przez tragarza.
- Wybór obiektu idzie po sylwetce malowanego sprite'a (dach, postać),
  nie tylko po kaflu pod palcem; banita wybieralny tylko w zasięgu
  wzroku. Wydarzenia decyzyjne w misjach odpalają się od postępu
  daniny, nie samego czasu/hałasu, więc szybka ani cicha gra ich
  nie omija.

### Plansze (wolna gra; kampania nadpisuje cel i tryb)

| Plansza | Trudność | Danina | Woda/żywność/kamień | Pierwszy najazd | Dodatki |
|---|---|---:|---|---:|---|
| Płaskowyż Tharune (`lenno`) | Średnia | 100 | 84/36/34 | 150 s | — |
| Dolina rosy (`dolina`) | Łatwa | 70 | 96/44/40 | 190 s | — |
| Popielne równiny (`solne`) | Średnia | 80 | 76/30/30 | 105 s | — |
| Wyspy popielisk (`wyspy`) | Średnia | 90 | 84/36/36 | 150 s | — |
| Granica seniora (`granica`) | Trudna | 140 | 68/42/44 | 175 s | tak |
| Kanion Seweryna (`kanion`) | Trudna | 110 | 80/34/38 | 120 s | — |
| Twierdza Kazimira (`forteca`) | Bardzo trudna | 130 | 76/40/48 | 135 s | tak |
| Krater ryjowca (`krater`) | Bardzo trudna | 120 | 92/44/42 | 160 s | tak |
| Korona Aurona (`korona`) | Bardzo trudna | 150 | 72/44/52 | 130 s | tak |
| Archipelag sygnału (`sygnal`) | Średnia | 100 | 96/48/40 | 175 s | — |

Każda plansza ma inny układ skały i popielisk, klimat (tint ziemi + flora)
i adres Bramy z czterech znaków. Plansze odblokowuje kampania: ukończenie
misji odblokowuje następną misję i jej planszę w wolnej grze.

### Tryby

| Tryb | Banici | Hałas | Danina |
|---|---|---|---|
| Spokojny rozwój | brak | ×0,65 | ×1 |
| Standard | tak | ×1 | ×1 |
| Wyzwanie | wcześniej (×0,65 czasu) | ×1,2 | ×1,2 (tylko wolna gra) |

## 11. Kampania nieliniowa: drzewo decyzji (10 misji, 4 akty)

Kampania **nie jest linią**. Misje tworzą graf wymagań (`req` w danych),
akty II i III mają gałęzie równoległe, a kolejność wyboru gracza zmienia
kolejne decyzje:

```
Akt I:   m1 Nadanie → m2 Dolina → m3 Równiny
Akt II:  m4 Wyspy ┐
                  ├→ m6 Kanion
         m5 Granica ┘   (kolejność m4/m5 wybiera gracz)
Akt III: m7 Twierdza ┐
                     ├→ m9 Ostatnia danina (150, tryb wyzwanie)
         m8 Krater   ┘   (kolejność m7/m8 wybiera gracz)
Finał:   m10 Samotny sygnał — epilog wg najsilniejszej frakcji
```

**Decyzje kasztelana** (moduł `04b-decisions.js`, dane `DECISIONS`
i `MISSION_EVENTS`):

- Po każdej misji m1–m9: decyzja z 3 gałęziami (finał m9: 4). Część
  gałęzi wymaga stylu ukończenia misji (cisza <70%, brak kradzieży,
  ≥4 powalonych banitów) albo reputacji frakcji.
- W trakcie każdej misji: jedno wydarzenie decyzyjne (wędrowiec, susza,
  posłaniec Seweryna, sztorm, inspekcja, jeniec, list Kazimira, echo
  krateru, oferta Gildii, sygnał statku) z natychmiastowym skutkiem
  na planszy; nie wraca przy powtórce misji.
- **Reputacja 4 frakcji**: Senior Auron, Gildia kupców, Lud Tharune,
  Talu spod popiołu. Wybory ją zmieniają, a najsilniejsza frakcja
  wybiera epilog misji 10 (4 warianty).
- **Trwałe modyfikatory kolejnych misji** (`campMods()`): danina ±,
  woda/żywność/budulec na start, dodatkowi tragarze, morale, mnożnik
  hałasu, opóźnienie i przerwa najazdów, tempo rywala, szybkość budowy,
  poziom kasztelana, głębszy sen ryjowca. Panel kampanii pokazuje drzewo,
  reputację i aktywne skutki; szczegóły misji pokazują daninę efektywną
  (bazowa + decyzje) osobno od daniny planszy w wolnej grze.
- Wybór jest trwały w kampanii; inną gałąź poznaje się przez
  „Nową kampanię” (reset postępu, gwiazdek i decyzji, z potwierdzeniem).
- **Oczekująca decyzja przeżywa przeładowanie strony**
  (`CAMP.pendingDecision` w tym samym zapisie kampanii): reload na
  modalu wydarzenia w trakcie misji wraca do tego samego wyboru po
  „Kontynuuj” (także dla starych autosave z `eventShown=true`), a
  reload na ekranie końca misji przed decyzją po misji pokazuje ten
  sam wybór nad ekranem startowym. Na telefonie drzewo decyzji
  otwiera się jako osobny pełny arkusz z przycisku przy liście misji.
- **Decyzja po misji jest widoczna przed przejściem dalej**
  (naprawa BUG 1 z raportu testu telefonu, 2026-12-31): panel decyzji
  (`#endDecision`) stoi na górze ekranu końca misji, pod tytułem
  i przed epilogiem/wykresem, a arkusz zawsze otwiera się od góry —
  na 390×844 opcje widać bez przewijania w ciemno. Przyciski
  następnej misji pojawiają się dopiero po wyborze, a „Powtórz
  misję” / start nowej gry z menu nie kasują niepodjętej decyzji po
  cichu: pierwsze stuknięcie uzbraja ostrzeżenie, drugie świadomie
  pomija decyzję (bez reputacji i modów); w panelu i w modalu po
  przeładowaniu jest też osobne „Pomiń decyzję” z potwierdzeniem.
  Wyjście do menu pokazuje decyzję jako modal nad menu kampanii.
  (Legacy przycisk „Następna misja” był widoczny mimo `hidden`, bo
  `.bigbtn{display:block}` przebijało atrybut — naprawione regułą
  `.bigbtn[hidden]{display:none}`.)
  Zapis bez zmian: `zaropyl-campaign-v1` / `zaropyl-autosave-v4`.
- **Tryb stawiania kończy się po postawieniu budynku** (UWAGA 4
  z raportu): po „✓ Postaw” (też stuknięcie dobrego pola i puszczenie
  przeciąganego ducha) pasek stawiania znika i drugie stuknięcie mapy
  wybiera obiekt zamiast stawiać kopię; anulowanie „✕ Zakończ” też
  kończy tryb z komunikatem. Droga i rozbiórka (malowanie) zostają
  aktywne. Przyciski 🔊/🎙 w menu ☰ mają nazwy dostępne
  (`aria-label` PL/EN, UWAGA 5 z raportu).

Gwiazdki: 1 za ukończenie + po 1 za każdy cel dodatkowy (maks. 3,
zapisywany najlepszy wynik). Postęp, gwiazdki, decyzje i reputacja
zapisują się na urządzeniu (`localStorage`, klucz `zaropyl-campaign-v1`;
stare zapisy bez drzewa migrują z pustymi decyzjami). Cele dodatkowe
typu ograniczenie (czas, cisza, brak strat) ocenia się na końcu misji;
cisza patrzy na maksymalny hałas z całej misji. Tryb „wyzwanie” w misji 9
przyspiesza banitów i hałas; mnożnik daniny ×1,2 działa tylko w wolnej
grze, a cel misji 9 (150) równa się daninie planszy Korona Aurona.

| # | Misja (plansza, tryb, rywal) | Danina | Cele główne | Cele dodatkowe (gwiazdki) |
|---|---|---:|---|---|
| 1 | Nadanie lenna (lenno, spokojny) | 40 | huta, oranżeria | ≤10 min; 2 chaty |

Misja 1 startuje z +20 żywności ponad planszę (56), żeby realizacja celów po kolei (huta → oranżeria) nie kończyła się kryzysem głodu przed pierwszą oranżerią.
| 2 | Dolina rosy (dolina, spokojny) | 50 | cysterna, oranżeria, 2 chaty | hałas <70%; 40 żywności |
| 3 | Popielne równiny (solne, standard) | 80 | piekarnia, kamieniołom | ≤13 min; nic nie ukradziono |
| 4 | Wyspy popielisk (wyspy, standard) | 90 | 2 składy, wieża | ≥55 pól drogi; ≥8 tragarzy |
| 5 | Granica seniora (granica, standard) | 120 | 3 chaty, koszary | ≤20 min; hałas <85% |
| 6 | Kanion Seweryna (kanion, standard) | 110 | 2 wieże, 3 żołnierzy | powal 4 banitów; nic nie ukradziono |
| 7 | Twierdza Kazimira (forteca, standard, SI) | 120 | 6 żołnierzy, 3 wieże | nikt nie pożarty; powal 6 banitów |
| 8 | Krater ryjowca (krater, standard) | 120 | 2 cysterny, 3 chaty | hałas <70%; nikt nie pożarty |
| 9 | Ostatnia danina (korona, wyzwanie, SI) | 150 | 2 składy, 6 żołnierzy | ≤25 min; nic nie ukradziono |
| 10 | Samotny sygnał (sygnal, standard) | 100 | 3 wieże rosy, 2 składy, 40 żywności | hałas <70%; nikt nie pożarty |

Misja 10 to epilog po daninie: ratunek statku osadników i rozmowa
z Talu, obcym sojusznikiem spod popiołu. Cele główne są eksperymentami
komunikacyjnymi i dają konkretną pomoc: 3 wieże rosy → Talu pokazuje
i wzmacnia najbogatsze złoże (+50% i +10 na polach 3×3, odkrywa obszar);
drugi skład → pieśń ciszy (hałas rośnie 35% wolniej, −25 od razu);
40 żywności → obietnica pomocy. Dodatkowo minigra **Echo Talu**: powtórz
3 tony w kolejności; sukces co 90 s daje kolejno hałas −20, morale +8,
tempo pracy +15% na 2 min; porażka nic nie kosztuje.

### Historia i postacie

Kronika ma 8 rozdziałów odblokowywanych czynami (nadanie lenna, pierwsza
huta, pierwszy żaropył, koszary, pierwszy najazd, przebudzenie ryjowca,
połowa daniny, danina seniora). Rozdział zgłasza się chipem i czeka —
nie przerywa gry; otwarcie pauzuje czas na czas czytania. Postacie:
Auron Vey (senior), Ser Radomir (gracz), Odon Żelazny (marszałek),
Lira Voss (Gildia), Tomasz z Ciosu (budowniczy), Matka Elowen (kapłanka
rosy, kronikarka), Czarny Seweryn (banici), Baron Kazimir (rywal),
Talu (obcy sojusznik). Każda postać ma malowany portret
`assets/portrait-<id>.webp` (szczegóły: `POSTACIE_BUDOWLE.md`).
Lektor filmowy komentuje intro, ataki, ryjowca,
brak wody, wygraną i porażkę; da się go wyłączyć.

### Brama Popielisk (ekspedycje)

Pierścień na końcu wschodniej drogi. Ekspedycja do odblokowanej planszy
kosztuje 15 wody + 20 żywności, potem brama stygnie 60 s; 10% szans na
opóźnienie +40 s. Drużyny: **Zwiad** (60 s: odkrywa najbogatsze złoże,
hałas −18), **Handel** (90 s: +16–28 budulca albo +18–30 żywności),
**Naukowcy** (110 s: cyklicznie hałas −12% na stałe / praca +15% na 3 min /
morale +10). Ekspedycje pokojowe żaropyłu do daniny nie przywożą —
noszą go tragarze. Wyjątkiem jest grabież wojska (niżej).

### Wyprawy łupieżcze przez wrota (od misji 5, moduł 27)

Decyzja gracza: **droga grabieży może zastąpić ekonomię**. W panelu
Więcej → Brama (skrót też z panelu Wojska) gracz wybiera adres świata
i rozmiar oddziału 2/4/6 (najsilniejsi żołnierze, bez kasztelana).
Prowiant 3 żywności + 2 wody na żołnierza, wyprawa ok. 95–120 s
(70 + obrona×2,2), hałas +8, garnizon w tym czasie słabszy, brama
zajęta (ekspedycja i grabież wykluczają się), po powrocie stygnie
45 s. Obrona świata = 8 + danina planszy/12 + czujność (1,2 za każdą
poprzednią grabież w tej grze); siła żołnierza = obrażenia×2 +
zdrowie×0,35 + zabójstwa×0,3. Wynik z losowym ±0,25 stosunku sił:
triumf (≥1,15, łup ×1,3), udany łup (≥0,85, ×1), kosztowny
(≥0,6, ×0,55), odparcie (<0,6, ×0,15). Łup bazowy: żaropył
obrona×0,9 + 2/żołnierza **wprost do daniny**, żywność 5, woda 4
i budulec obrona/2 na oddział. Rany i polegli zależą od wyniku
(szansa śmierci 2–22% na żołnierza), ocalali przy łupie zyskują
zabójstwo (rangi weteran/czempion), morale +4/0/−6 i −3 za
poległego. Pierwsza wyprawa misji zmienia reputację kampanii
(Senior +1 przy łupie, Lud −1, Talu −1), kolejne kosztują morale
−2 — reputacji nie da się farmić. Odwet: szansa 22% + 10% za każdą
poprzednią grabież (+12% po triumfie, maks. 68%), zapowiedziany
40–65 s wcześniej, 2–5 banitów na składy. W wolnej grze i endless
wyprawy otwiera odblokowana misja 5 kampanii. Oddział w drodze jest
migawką w stanie gry (`S.gateRaid`), więc autosave go przeżywa;
stary zapis bez pól wraca czysty. Sprite'y i lektor bez zmian.

Arena bitwy (pages37): po wysyłce panel Bramy pokazuje lekką arenę
innego świata — mała plansza, te same malowane sprite'y żołnierzy
i obrońców (warianty banitów), pierścień wrót i skład świata, bez
pełnej mapy. Bitwa toczy się sama w ticku wyprawy (0,8 s):
oddział wychodzi z wrót, walczy z obrońcami przy składzie i po
złamaniu obrony (poniżej 30% zdrowia obrońców) zagarnia łup do
pełnej puli. Rozkazy gracza: **szturm** (przełączalny: szybsze
łamanie obrony i zagarnianie, ale obrońcy ranią mocniej) oraz
**odwrót** (powrót skrócony do maks. 7 s, łup −10%, rany ocalałych
×0,6, dalszych strat nie ma). „Wróć do osady” chowa arenę — bitwa
idzie dalej sama, wraca się przyciskiem „Oglądaj arenę bitwy”.
Wynik areny = 0,65×(1 − zdrowie obrony) + 0,35×zagarnięty łup
zastępuje dawny losowy stosunek sił przy powrocie (stosunek
0,30 + 1,05×wynik ± 0,08), łup dodatkowo skaluje się z zagarniętą
częścią (0,30 + 0,70×łup), a rany/polegli wynikają wprost z bitwy:
poległy na arenie nie wraca, obrażenia proporcjonalne do utraconego
zdrowia areny; gdy nikt nie przeżyje, łupu nie ma. Arena rysuje
się osobnym canvasem tylko gdy widoczna (20 klatek/s, w trybie
termicznym 10, pauza przy ukrytej karcie, DPR maks. 1,5), więc nie
obciąża rysowania osady. Stan areny jedzie w zapisie
(`S.gateRaid.arena`, walidowany i clampowany przy wczytaniu;
uszkodzona lub brakująca arena odtwarza się w ticku wyprawy).

Niespodzianki areny (pages38): zdarzenie losuje się przy wysyłce
i ujawnia po ok. 3,6 s na arenie (dziennik, status areny, rysunek;
odwrót przed ujawnieniem je omija). Bez zdarzenia 38%. **Pusty
świat 10%**: arena bez obrońców, składu i łupu, oddział przeszukuje
martwy adres i wraca po maks. 12 s bez walki i bez strat — kosztuje
tylko prowiant i czas (morale, reputacja i jej jednorazowość oraz
ładunek bramy bez zmian, bez odwetu). **Pościg przez wrota 12%**:
wrogi oddział (+2–3 obrońców, obrażenia ×1,15) atakuje na arenie,
przy odwrocie rusza za naszym do wrót, a po powrocie ocalałych
obrońców zapowiedziany najazd 2–4 napastników wychodzi wprost
z pierścienia wrót po skład za ok. 20 s (alarm, baner kryzysu na
bramę, obrona garnizonem i wieżą jak przy banitach; zastępuje
losowy odwet, łączy się z wcześniejszym odwetem; gdy obrona padła
co do jednego albo nikt nie wrócił, pościgu nie ma). **Skarbiec
bez straży 10%**: połowa obrońców, zagarnianie ×1,55 i łup powrotu
×1,45. **Burza popiołu 10%**: bitwa ×0,62 tempa, zagarnianie
×0,65, łup powrotu ×0,80, smugi popiołu na arenie. **Zasadzka 8%**:
+2 obrońców bliżej oddziału, obrażenia obrońców ×1,35,
zagarnianie ×1,15, łup powrotu ×1,15. **Jeńcy/osadnicy 6%**:
1 tragarz (oddział 4+ : 2) dołącza do lenna przy bramie po
powrocie ocalałych, morale +3. **Artefakt bramy 6%**: zagarnianie
×1,10, +6 żaropyłu z odłamków, podwójny ładunek bramy, morale +2.
Zdarzenie i mnożniki jadą w zapisie (`arena.event/eventShown/
lootMul/defDmgMul/speedMul/settlers`, walidowane i clampowane;
pusty świat z pustą listą obrońców jest poprawnym zapisem).
Trwająca wyprawa z zapisu pages37 nie dostaje zdarzenia wstecz
(`event:'none'`) — toczy się jak przed aktualizacją. Sprite'y
i lektor bez zmian (te same sylwetki, bez nowych kwestii).

Wydajność renderu (pages37): zbiór bytów dorysowywanych nad mgłą
(przykryte budynki/ludzie i byty przed ich fasadami) liczy się
przed pierwszym przebiegiem rysowania, więc każdy byt rysuje się
raz — wcześniej kaskada mgły rysowała prawie całą osadę dwa razy.
Kompozyty budynków/propów i kopie sprite'ów używają LRU po stemplu
użycia zamiast przesuwania tablic, klucze kompozytów budynków są
liczbowe, a prostokąty mgły i obiekty pozy/geometrii są reużywane —
mniej alokacji w `draw()`. W trybie termicznym życie budynków ma
mniej cząstek, a postaci nie rysują długiego cienia. Jakość
wypieków kompozytów `high` i mgła (własne byty jaśni nad mgłą)
bez zmian; digest symulacji przed/po identyczny.

### Samouczek

8 kroków wykrywających prawdziwy stan gry: cel → huta przy drodze → droga
i łączność → tragarze i hałas → hutnictwo → woda i żywność → obrona →
samodzielność. Kroki można pominąć; chip 🎯 zawsze pokazuje następny cel.

## 12. Sterowanie i zapis

- Dotyk/mysz: stuknięcie wybiera, duch budynku + „Postaw / Inne / Zakończ”,
  przeciąganie maluje drogę, kamera: przeciąganie, pinch-zoom, obrót
  przyciskami (plansza obraca się o 90°), minimapa.
- Klawiatura: `1–9 0 Z X` narzędzia, strzałki + Enter budowanie z klawiatury,
  `Q/E` obrót, `WASD`/strzałki kamera, `F` całe wojsko, `M` Idź, `N` Atakuj,
  `H` Trzymaj, `B` dzwon, `I` wolny tragarz, `V` skok do ataku, `G` znacznik,
  `R` inne miejsce/ostatnie narzędzie, `Tab` szybkie narzędzia,
  `[` `]` tempo, spacja pauza, Ctrl+Z cofanie, `Home` cała plansza, `+/−` zoom.
- Autosave co ok. 15 s na telefonie i co ok. 10 s na komputerze, okresowy
  w wolnej chwili między klatkami (idle), wymuszony od razu przy wyjściu,
  ważnych decyzjach i zamknięciu strony, na urządzeniu
  (`zaropyl-autosave-v4`): cały stan lenna, złoża i mgła; referencje
  zamieniane na indeksy. Nowa gra i koniec gry kasują zapis. Kampania
  zapisuje się osobno. Nie ma zapisu w chmurze ani kont.
- Determinizm: RNG symulacji (mulberry32) startuje z seeda planszy;
  ta sama plansza zawsze generuje ten sam teren. Część efektów wizualnych
  używa `Math.random` i nie wpływa na wynik.


## 13. Audyt sensu logiki (31.12.2026)

### Werdykt

**Rdzeń ma sens i trzyma się kupy.** Jedna zasada („skała = budowa,
popielisko = żaropył i hałas, droga = życie”) napędza ekonomię, obronę
i zwiad jednocześnie, a kampania uczy systemów po jednym na misję:
obieg → woda/ludzie → piekarnia i kamieniołom → drugi skład → dodatki
i koszary → obrona kanionu → rywal → cisza → finał → epilog z Talu.
Ekspedycje pokojowe i Echo celowo nie dają żaropyłu; od misji 5
rdzeń ekonomii może natomiast zastąpić grabież wojska przez wrota
(decyzja gracza, z ryzykiem strat, reputacji i odwetu — moduł 27).
Problemy są w liczbach i kilku niespójnościach, nie w pomyśle.

### Bilans w liczbach (dlaczego gra działa tak, jak działa)

- **Wąskim gardłem daniny jest hałas i transport, nie huta.** Huta
  przerabia 40/min, ale jeden zbieracz dowozi ok. 5 surowca na cykl
  25–40 s (marsz + kopanie), a hałas pozwala w długim okresie na
  ok. 15–20 żaropyłu/min. Danina 100 to więc ok. 6–8 min samego zbioru
  po rozruchu — czasy gwiazdek (10–25 min) są osiągalne z zapasem.
- **Dwóch kopaczy naraz** podnosi hałas netto o ok. +2,85/s, czyli od zera
  do wstrzymania zbioru (85%) w ok. 30 s kopania. Gra wymusza pracę
  pulsami: zbiór → cisza → zbiór. To jest zamierzony rytm, ale druga
  i trzecia huta dają mniej, niż gracz oczekuje, bo limit zbieraczy
  (połowa tragarzy) i hałas rosną wolniej niż liczba hut.
- **Woda i żywność mają dużą nadwyżkę produkcji.** Startowe zużycie to
  ok. 19 wody/min i 14 żywności/min, a jedna wieża rosy daje do 48/min,
  oranżeria 30/min (60 przez piekarnie). Presja wody bierze się prawie
  wyłącznie z kosztów budowy, a żywność nigdy nie kończy gry. Skutek:
  cysterna, piekarnia i spichlerz są bardziej „dla zasady i popularności”
  niż z konieczności, a porażka z pragnienia grozi głównie przy spamie
  budową bez wież rosy.
- **Obrona szybko staje się łatwa.** Banita ma 3 HP, wieża zadaje
  1 obrażenie co 1,1 s w zasięgu 4,6, do tego kasztelan, wojsko
  i wyniszczenie w granicach lenna. Najazd to maks. 3 banitów co 110 s
  i kradzież 5 żaropyłu — po postawieniu wieży przy składzie banici są
  bardziej podatkiem niż zagrożeniem. Prawdziwym zagrożeniem zostaje
  ryjowiec i czas.
- **Rywal jest celowo wolny** (baza ok. 16–20 min do celu, trudność
  maks. 1,12). Dobry gracz wygra wyścig prawie zawsze; SI działa jako
  zegar presji i przeszkadzajka, nie jako równy przeciwnik. To pasuje do
  kampanii, ale w wolnej grze „wyzwanie + SI” nie jest jeszcze wyzwaniem.

### Niespójności z audytu — naprawione 31.12.2026

Wszystkie 9 punktów naprawiono razem z wdrożeniem drzewa decyzji:
1. spawn zagrożeń przy akcji (ryjowiec 6–8 pól od zbieraczy, banici
   9–12 pól od składu, polowanie 34 s); 2. misja 9: danina 150 = plansza,
   mnożnik wyzwania tylko w wolnej grze, panel pokazuje obie liczby;
3. dodatki odblokowane misją 5 na stałe; 4. cele główne żywe jak danina;
5. pasywne dodatki gromadzą paczki, noszą je tragarze; 6. banici idą do
losowego składu (wschodni wymaga obrony); 7. fontanna, karczma, kaplica
i dzwonnica wróciły do katalogu; 8. trzy układy pogranicza + gwarancja
łączności grobli; 9. priorytet kolejki budowy (⬆) i decyzje przyspieszające
budowę. Poniższa lista zostaje jako zapis diagnozy.

### Niespójności do naprawy (kolejność = ważność) — diagnoza historyczna

1. **Ryjowiec i banici spawnują się na wschodniej krawędzi planszy 48×34**
   (x = 47), choć osada i złoża leżą w zachodniej połowie. Banita idzie
   do składu ok. 23 s po „najazdzie”, a ryjowiec w fazie drżenia porusza
   się 0,55 pola/s i w polowaniu ma 26 s na dojście ze wschodu do zbieraczy
   — często nie zdąży zagrozić, zanim hałas opadnie. Powiększenie planszy
   osłabiło oba zagrożenia. Naprawa: spawn bliżej aktywnych złóż/osady
   albo dłuższe polowanie.
2. **Misja 9 gra w trybie „wyzwanie”, ale mnożnik daniny ×1,2 nie działa**,
   bo cel misji (145) nadpisuje cel planszy. Opis planszy Korona Aurona
   mówi „danina 150”, misja wymaga 145, a brief mówi o daninie „większej
   niż kiedykolwiek”. Podobnie opisy plansz w wolnej grze (100/140/130)
   różnią się od celów misji 1/5/7 (40/120/120) — gracz widzi dwie liczby.
3. **Dodatki budowlane znikają po misji 5.** Brief mówi, że Granica
   seniora „odblokowuje” dodatkowe budynki, ale w misjach 6 i 10
   (kanion, sygnał — plansze bez `lateTools`) katalog znów kurczy się
   do 12 narzędzi. Albo odblokowanie ma być trwałe od misji 5, albo
   tekst ma mówić „na tej planszy dostępne są dodatki”.
4. **Cele misji zaliczają się na stałe, poza daniną.** Można zbudować
   55 pól drogi, 2 składy albo zgromadzić 40 żywności, zaliczyć cel
   i potem wszystko rozebrać/zjeść — misja i tak się domknie, gdy dowiezie
   się daninę. Danina jako jedyna musi być obecna na końcu. To jest
   wygodne dla gracza, ale niespójne; warto zdecydować świadomie.
5. **Pasywne efekty dodatków omijają rdzeń gry.** Studnia, sad, cegielnia,
   mennica itd. dokładają wodę/żywność/budulec prosto do globalnej puli,
   bez tragarzy i bez drogi transportu (droga jest wymagana tylko jako
   „podłączenie”). Zasada „nic się nie teleportuje” obowiązuje rdzeń,
   a dodatki ją łamią. Przy 20 dodatkach to już drugi, równoległy system
   ekonomii.
6. **Globalne pule i dowolny skład.** Dostawa do drugiego składu zasila
   całe lenno, a banici idą zawsze do pierwszego składu, więc wschodni
   skład jest bezpieczny i nie wymaga obrony. Misja 4 uczy drugiego
   składu jako skrótu tras, ale logistycznie to teleport między wyspami.
7. **10 wyciętych budynków zostawia martwe mechaniki.** Morale z budynków,
   szybszy zanik hałasu i zasięg obserwatorium prawie nie istnieją
   w grze, choć system morale/popularności jest rozbudowany. Albo wrócić
   z częścią (kaplica/dzwonnica dla hałasu), albo uprościć morale.
8. **Pogranicze jest takie samo na każdej planszy.** Masywy i złoża lekko
   przesuwa seed, ale groble mają stałe współrzędne, więc wschód i południe
   każdej misji mają ten sam szkielet. „Każda misja inna plansza” działa
   w zachodniej połowie, słabiej za mgłą.
9. **Jeden budowniczy i kolejka FIFO** to ukryty limit rozwoju: auto-droga
   18 pól + budynek potrafi zająć kolejkę na ok. 25 s, a gracz nie może
   zmienić priorytetu zamówień. Przy większym lennie budowa, nie ekonomia,
   staje się głównym czekaniem.

### Co działa dobrze i czego nie ruszać

- Telegraf ryjowca (min. 6 s drżenia, progi 55/70/85/100 z ostrzeżeniami)
  — zagrożenie jest czytelne i sprawiedliwe.
- Zlecenia tragarzy tylko przy istniejącej całej trasie + rezerwacje
  + anty-głodzenie łańcucha daniny — logistyka nie zacina się po cichu.
- Brama i Echo bez żaropyłu; kampania ucząca po jednym systemie;
  gwiazdki za ciszę i brak strat nagradzają styl, nie tylko szybkość.
- Malowane sprite'y budynków i ludzików oraz głos lektora — zatwierdzone,
  nie zastępować wektorowymi bryłami ani innym głosem.

### Rekomendacja na następny krok

Najpierw punkt 1 (spawn zagrożeń po powiększeniu planszy) i punkt 2–3
(spójność tekstów kampanii z kodem), bo to błędy względem intencji.
Dopiero potem balans: podnieść zużycie wody/żywności albo obniżyć
produkcję wieży rosy i oranżerii, jeśli lenno ma naprawdę walczyć
o przetrwanie, a nie tylko o tempo daniny.

## 14. ♾ Endless, dyrektor SI i multiplayer (31.12.2026)

- **Endless** to opcja wolnej gry (nie kampanii). Danina i rywal nie
  kończą gry: domykają **etap**, cel rośnie o `40 + etap×10`, a mapa
  rośnie o **chunk** (wschód +14 kolumn / południe +10 wierszy na
  przemian), generowany deterministycznie z seeda świata: masywy skały
  z groblą do starej ziemi, złoża bogatsze z odległością, frakcja
  chunka. Chunk odsłania też zwiad przy ≥78% odkrytej planszy.
  Limit mapy 104×74 (pamięć telefonu; rozdzielczość wypieku terenu
  spada z polem mapy) — po limicie etapy odsłaniają świeże złoża.
  Przegrana tylko przez wyschnięcie. Wygrany etap: +20 wody, +16
  żywności, +14 budulca; etap rywala: podatek −15 żaropyłu i najazd.
- **Frakcje chunków** (z seeda): Gildia (karawany budulca), Talu
  (szybszy zanik hałasu), Lud (morale), Senior (zapasy), Seweryn
  (bogatsze złoża, presja najazdów), Kazimir (rywal przyspiesza).
  Najazdy rosną z etapem (liczba do 6, HP banitów +1 od etapu 3 i 6),
  trudność rywala +0,04/etap (maks. 1,35).
- **Dyrektor zdarzeń SI** co ~55–130 s waży zdarzenia pod styl gracza
  i stan lenna: susza, karawana, zwiadowcy Seweryna, niespokojny
  ryjowiec, echo Talu, kontrakt Gildii, osadnicy, sztorm rosy.
  Kontrowanie: rush dostaje hałas, obrona wyścig/karawanę, gospodarka
  suszę i najazdy — grind jedną strategią przestaje działać. Co drugie
  zdarzenie to **decyzja gracza** (kontrakt Gildii, osadnicy, racje
  wody, myto Seweryna, pieśń Talu): dwa warianty z konsekwencją
  w panelu Więcej → Rywal, 45 s na wybór, potem wariant pierwszy;
  oczekująca decyzja przeżywa autosave (rejestr po id).
- **Multiplayer:** działa wspólny **seed** (ten sam teren bazowy
  i chunki), **duch rywala** (tempo z seeda albo z kodu znajomego)
  i **kod wyniku ZAR1.seed.plansza.tryb.przeciwnik.etap.żaropył.czas**
  do wymiany (wyścig asynchroniczny) oraz hot-seat na jednym
  urządzeniu. **Sieciowy multiplayer na żywo nie działa** w wersji
  statycznej (brak serwera); granica pod lockstep istnieje
  (deterministyczny seed, `dispatchCommand` z `playerId`, dziennik).
- **Lektor PL/EN:** polskie nagrania `narrator-v3-*.mp3` bez zmian.
  Wersja EN ma nagrania `narrator-en-*.mp3` tym samym głębokim głosem
  władcy (intro z podkładem, alarmy, kwestie endless/multiplayer),
  przełączane językiem gry (`NARRATOR_EN_RECORDED=true`, moduł 15);
  napisy intro EN idą za własnymi czasami kwestii (`INTRO_TIMES_EN`).
- **Zapis:** autosave trzyma `S.endless` (seed, etap, kierunki
  chunków, frakcje, wymiary); wczytanie odtwarza teren replayem
  chunków, złoża i mgła wracają z zapisu.

## 15. Gdzie co mieszka w kodzie

| Temat | Moduł |
|---|---|
| Plansze, tryby, kampania, postacie, kronika, typy wojska | `assets/js/04-data-scenarios.js` |
| Drzewo decyzji: gałęzie, reputacja, modyfikatory, wydarzenia | `assets/js/04b-decisions.js` |
| Generowanie terenu i złóż | `assets/js/05-world-terrain.js` |
| Budynki: koszty, dodatki, wycięte, łańcuchy | `assets/js/06-data-buildings.js` |
| Stan gry, łączność dróg, auto-droga, ścieżki | `assets/js/07-state-paths.js` |
| Tragarze, zlecenia, budowniczy | `assets/js/09-units.js` |
| Komendy, budowanie, ekonomia, potrzeby, morale | `assets/js/10-commands-economy.js` |
| Ryjowiec, banici, wojsko, bohater, rywal SI | `assets/js/11-ai-combat.js` |
| Cele misji, Brama, Echo Talu, koniec gry, samouczek | `assets/js/12-story-simulation.js` |
| Kamera i sterowanie | `assets/js/13-input-camera.js` |
| HUD, pasek budowy, priorytety | `assets/js/14-ui-build-hud.js` |
| Menu, autosave, lektor | `assets/js/15-ui-menu-save-narrator.js` |
| Mgła wojny | `assets/js/20b-fog-exploration.js` |
| Pętla gry | `assets/js/21-main-loop.js` |
| Endless, dyrektor SI, duch rywala, kod ZAR1 | `assets/js/23-endless-multiplayer.js` |
| Synergie Bramy, rezonans, ładunek adresu | `assets/js/24-gate-synergy.js` |
| Odkrycia, kodeks, biomy, łańcuch broni, dziedziczenie | `assets/js/25-discoveries.js` |
| Animacje budowy i pracy budynków | `assets/js/19-render-buildings.js` (`drawBuildingLife`, `drawConstruction`) |
| Start mobilny: 3 karty + wielkie Graj | `index.html` + `assets/js/15-ui-menu-save-narrator.js` + `assets/css/05-mobile-final.css` |

## 16. Brama-synergie, odkrycia, światy i łączenie lenna (31.12.2026)

- **Brama jako rdzeń synergii (moduł 24):** pary łańcucha z co najmniej
  jednym budynkiem przy pierścieniu (promień 6,5 pola) i oboma końcami
  w lenna budzą rezonans: Karawana bramna (skład+targ), Rosa wrót
  (wieża rosy+cysterna), Spichlerz światów (oranżeria+piekarnia),
  Kuźnia pierścienia (huta+kuźnia), Pieśń Talu (kaplica+domy), Straż
  wrót (wieża+koszary). Poziomy: uśpiona/przebudzona/rezonująca/
  śpiewająca. Efekty przez `bldFx()` z limitami; łańcuchy produkcji
  wzmacniane bramą, daniny brama nie przywozi.
- **Ładunek adresu:** ekspedycje i aktywacja wrót ładują bramę (0–3).
  W endless adres znaków otwiera bogatszy chunk; powrót ekspedycji i
  dyrektor SI reagują handlem, sojusznikiem Talu albo zagrożeniem
  (zwiadowca Seweryna); decyzja dyrektora „Aktywacja wrót” ma trzy
  warianty z konsekwencją.
- **Odkrycia (moduł 25):** każda misja i chunk endless losuje 2–3 karty
  tylko na ten etap z puli 12: zbrojownia (łańcuch broni), jednostki
  (jeźdźcy, procarze Talu, strażnicy wrót, medycy), ekonomia (ruda,
  karawana, kryształ) i światy. Karty i kodeks odkryć: panel
  Więcej → Brama. Losowanie deterministyczne z seeda misji/etapu.
- **Światy/biomy:** wodny (Morze Rosy), zielony (Ogrody Talu), lodowy
  (Cisza lodu), wulkaniczny (Kuźnia głębi) — własna ekonomia (fx),
  bonus chunka i zagrożenie. W endless biom zmienia się co chunk,
  ekspedycja wraca z bonusem świata docelowego.
- **Kolejność kampanii (korekta Mar):** misje 1–3 uczą podstaw (karty
  bez światów), **misja 4 = pierwszy inny świat**, **misja 9 = łączenie
  światów w jedno lenno**: dopiero wtedy dziedziczenie przenosi część
  zapasów, tragarzy i do czterech budynków (z auto-drogą) pod jeden
  sztandar. Wcześniej każda misja zaczyna od podstaw.
- **Łańcuch broni:** ruda (kamieniołom) → huta → kuźnia → zbrojownia
  (karta odkrycia) → koszary; pełny łańcuch dokłada +10% szkolenia.
  Postęp łańcucha widać w panelu Bramy.
- **Animacje:** budowa etapami (fundament → rusztowanie → ściany →
  dach, kurz, iskry młotka, budowniczy przy pracy) na malowanych
  sprite'ach; działające budynki: dym, iskry huty, rosa wieży, fale
  wody, skrzydła młyna, światło okien, proporce, ruch przy wejściach.
  Przestój gasi animację. Cząstki deterministyczne, tylko w kadrze
  (culling), mniej na telefonie, pauza przy reduced-motion.
- **Start i sterowanie mobilne:** jeden ekran — 3 karty (Kampania /
  Endless / Wolna gra), podsumowanie, wielkie Graj, reszta pod
  „Więcej opcji”. Podwójne stuknięcie przybliża kamerę, cele dotyku
  min. 44–54 px, szybkie cofanie ↩ po zamówieniu, duch budynku
  z auto-drogą i znakiem ✓/!/✗.

### Doprecyzowanie światów i Zbrojowni (31.12.2026, etap „według planu”)

- **Stały świat misji:** m4 wodny (Morze Rosy, pierwszy inny świat),
  m5 zielony, m6 wulkaniczny, m7 lodowy, m8 wulkaniczny,
  m9 `zlaczone` (łączenie światów w jedno lenno), m10 wodny.
  Mapa `MISSION_WORLDS` w module 25; karta świata misji jest zawsze
  wśród 2–3 odkryć, a w misji 9 wchodzą karty wodna i zielona.
  W endless karta biomu chunka też jest gwarantowana.
- **Świat widać na planszy:** biom barwi ziemię (tint wypiekany raz
  w bazę terenu, moduł 16; misja 9 miesza cztery światy ćwiartkami)
  i zmienia skład flory (moduł 17). Sprite'y budynków i ludzi bez
  zmian. Zmiana biomu unieważnia bazę terenu przez klucz wypieku.
- **Zbrojownia to budynek:** karta odkrycia odblokowuje Zbrojownię
  pierścienia w katalogu budowy tylko na ten etap (18 wody + 5
  budulca, szkolenie +8%, wojsko +4%, iskry kuźni w animacji pracy,
  synergia Kuźnia pierścienia). Pełen łańcuch broni wymaga
  postawionej zbrojowni, nie samej karty; karta sama daje +4%/+2%.
- **Zapis:** autosave normalizuje `discoveries`/`biome`/`gateCharge`
  (stare zapisy bez pól), a panel Bramy i katalog budowy odświeżają
  się po wczytaniu. Szczegóły misji w menu pokazują świat za bramą.

### Test na telefonie (31.12.2026, „sam testuj na tel”)

- **Przebieg testu (widok telefonu 390×844, dotyk):** start mobilny
  → misja 1 → postawienie huty żaropyłu (przycisk Postaw) → obrót
  i przybliżenie kamery → tempo 2×/3×, pauza/wznowienie → szuflada
  paneli (cele aktualizują się: huta 1/1, odkryto 22%) → huta
  zbudowana, rozdział kroniki → przeładowanie strony: autosave
  oferuje „Kontynuuj zapis”. Bez błędów konsoli, bez poziomego
  przewijania, cele dotyku ≥44 px.
- **Znaleziony błąd startu:** po stuknięciu karty Endless/Wolna gra
  wielki przycisk nadal kontynuował zapis kampanii, bo zapis
  nadpisywał wybór trybu, a osobny przycisk zapisu był na telefonie
  schowany. Poprawka: dopóki gracz nie wybierze karty, wielki
  przycisk kontynuuje zapis; po wyborze karty gra wybrany tryb,
  a zapis wraca jako drugi przycisk nad kartami
  (`modeCardPicked`, klasa `start-save-secondary`).
- **Znacznik kolejki budowy** (⏳ n) na przycisku Buduj chował się
  pod paskiem podpowiedzi; przeniesiony do środka przycisku.
- **Nadal wymaga fizycznego telefonu:** realne FPS i nagrzewanie
  pod obciążeniem późnej planszy — w grze jest licznik
  „Wydajność: FPS · rysowanie ms · canvas · profil telefon”
  (panel Więcej), do zgłoszenia liczb, gdyby przycinało.

### Goła plansza na GitHub Pages mimo pages6/7 (31.12.2026)

- **Diagnoza:** nie brak tekstur, nie ścieżki, nie cache.
  `tex-*.webp`, `prop-*.webp` i sprite'y ludzi są w repo
  identyczne z lokalnymi, a index z Pages był już pages7.
  W repo zostało 14 plików w starszej wersji (m.in.
  `01-core.js` bez `renderSS`/`sharpCtx`/`dprBoost` i
  `13-input-camera.js` bez `camHomeSoon`) oraz brakuje
  18 plików (`spr-zbrojownia.webp`, 9× `narrator-en-*.mp3`,
  8× .md). Nowy render padał na `sharpCtx(ctx)` przed
  pierwszą warstwą, więc widać było tylko planszę awaryjną:
  gołe romby, sprite'y budynków i kropki ludzi.
- **Naprawa:** zapasowe definicje `renderSS`, `sharpCtx`,
  `dprBoost` i `camHomeSoon` w `index.html` przed modułami
  (aktualne moduły nadpisują je tą samą logiką), wersja
  linków `?v=20261231-pages8`. Plansza maluje się z teksturami
  nawet przy mieszanej wersji plików — sprawdzone symulacją
  z plikami faktycznie opublikowanymi na Pages (widok
  telefonu, bez błędów konsoli). Sprite'y i lektor bez zmian.
- **Publikacja pages8:** wgrać wszystkie pliki i porównać
  repo z lokalnymi (nazwy + rozmiary), zwłaszcza 14 starszych
  i 18 brakujących; dopiero zgodna lista dowodzi wdrożenia.

### Naprawy po teście kampanii EN (31.12.2026, pages10)

- **EN bez mieszania w połowie zdania:** tłumacz najpierw zastępuje
  znane frazy ze słownika wewnątrz dłuższych komunikatów (cel
  z postępem `(0/1)`, status `(w budowie ⏳)`, decyzja
  „tytuł — opis”), potem wzorce dynamiczne, znów frazy i dopiero
  pojedyncze terminy. Warianty bez emoji obsługują chip celu,
  który ikonę pokazuje osobno. Dopisano komunikaty diagnostyki,
  odprawy, paska stawiania, statystyk końca misji i gwiazdek;
  atrybut `alt` portretów też jest tłumaczony.
- **Duch budynku:** kandydaci preferują co najmniej pole luzu od
  budynków i placów budowy oraz większą odległość od brył, bo
  malowany sprite jest szerszy niż plac 2×2. Fallback nie startuje
  na budynku. Stuknięcie złego pola mówi prawdziwy powód
  („Tu nie postawisz — miejsce zajęte…”), przycisk na złym polu
  nazywa się „Znajdź dobre miejsce”, a auto-droga jest opisana
  wprost: „Droga dociągnie się sama: N pól”, „Postaw z drogą”,
  „trasa tragarzy: N pól”. Znak ✓ nad duchem zgadza się z paskiem
  także przy auto-drodze.
- **Diagnostyka daniny:** jedna funkcja `tributeDiagnosis()` zasila
  chip, panel zadań i rekomendację docka. Rozróżnia brak huty,
  kolejkę budowy, brak drogi, brak osiągalnego złoża (chip uzbraja
  zwiad kasztelana), alarm, hałas/ryjowca, surowiec w drodze,
  przerób, gotowy żaropył bez tragarza, brak wolnych tragarzy
  i płynącą daninę z prognozą. Nie każe budować kolejnej huty,
  gdy wąskim gardłem jest inny etap.
- **Balans misji 2:** danina 60→50, oranżeria jest celem głównym
  przed chatami, start +12 żywności, odprawa mówi o złożu przy
  końcu wschodniej drogi. Chip ostrzega o żywności na podstawie
  czasu do wyczerpania zapasów, zanim morale spadnie: oranżeria
  przed chatami, piekarnia przy większej populacji.
- **Kamera całej mapy:** `camFit()` porównuje północ i ±45°
  i wybiera kadr z największym zoomem przy całej planszy;
  na pionowym telefonie obrót o 45° daje wyraźnie większy romb
  planszy, igła kompasu pokazuje obrót. Bbox planszy jest ciasny.
- **Ekran zwycięstwa i przejścia:** usunięto legacy przycisk
  „Następna misja” z HTML/JS; jedyną drogą dalej są przyciski
  konkretnych misji po decyzji. Stary przycisk poprzedniej misji
  jest czyszczony przed decyzją. Przyciski końca są w normalnym
  przepływie, statystyki się zawijają, HUD odświeża się przed
  overlayem, pusta gwiazdka to ☆ z aria-label „2 z 3 gwiazdek”,
  a tytuł misji nie dubluje nazwy planszy. Przejście z ekranu
  zwycięstwa pokazuje odprawę nowej misji (brief, cele główne
  i dodatkowe) w pauzie; tooltip i narzędzie z poprzedniej misji
  nie przechodzą na nową planszę poza zamierzonym duchem huty.
- **Czytelność:** drogi mają ciemniejszą aureolę i mocniejsze
  koleiny, podwórka budynków są mniejsze i cichsze. Przyciski
  budowy i szybki dock mają znaki cechowe (huta 🔥, kamieniołom
  ▦ itd.) w kolorze budynku. Malowane sprite'y i lektor bez zmian.
- **Test kampanii EN (390×844):** misja 1 ukończona w 3:26 czasu
  gry, 2/3 gwiazdki, danina 40/40; decyzja widoczna na górze,
  jeden przycisk misji 2, odprawa misji 2. Misja 2 ukończona
  w 4:01, 3/3 gwiazdki, danina 100/50, żywność 49/80, morale
  94%, maks. hałas 12%; kolejność huta → cysterna → oranżeria →
  chata bez zastoju daniny i bez kryzysu żywności. Potem odprawa
  misji 3 i kamera całej mapy. Bez błędów konsoli i poziomego
  przewijania. Fizyczny telefon, FPS/nagrzewanie, pinch/twist
  i audio na ucho nadal wymagają sprawdzenia na urządzeniu.

### Runda pages11 — mgła popieliska i mniej overdraw (31.12.2026)

- **Test (390×844, dotyk):** kampania misja 1 (prowadzone stawianie
  huty, koszt pobrany, cel przeszedł na oranżerię), kamera całej mapy
  kompasem, wolna gra ze startu menu (duch huty i pasek stawiania).
  Bez błędów konsoli. Znalezione: dolna trzecia część kadru osady
  i widok całej mapy tonęły w czystej czerni mgły (UWAGA 3 raportu
  telefonu), choć pod spodem jest malowana dolina.
- **Mgła żarowa:** nieodkryte kafle nadal mają alfę 255 (teren
  i wrogowie niewidoczni), ale kolor to ciepły popiół z pasmami
  dryfu i rzadkimi iskrami żaropyłu, liczony tylko przy wypieku
  warstwy mgły; pamięć terenu cieplejsza. Zero kosztu co klatkę.
- **Kadr osady na telefonie:** `camHome()` zoom 2,7→2,8 i środek
  osady na 53% wysokości canvasu (dachy rosną w górę od podstawy),
  więc pod osadą zostaje mniej pustej mgły, a u góry horyzont.
- **Mniej overdraw:** wypiek terenu, warstwa mgły oraz wypieczone
  klify/terytorium rysują tylko wycinek w kadrze zamiast całej
  bitmapy planszy; winieta atmosfery znika na telefonie, gdy
  rysowanie przekracza 16 ms (EMA), zamiast dokładać pełnoekranową
  warstwę do przycinek. Wygląd bez zmian, sprite'y i lektor bez zmian.
- **Wersja linków:** `?v=20261231-pages11` we wszystkich CSS/JS.
  Nadal do sprawdzenia na fizycznym telefonie: FPS, nagrzewanie,
  pinch/twist i audio na ucho. Nic nie publikowano na zewnątrz.


### Runda pages12 — priorytety testu kampanii 3–10 (31.12.2026)

- **Sugerowane miejsca i auto-droga są walidowane naprawdę.** Pierścienie,
  duch, przycisk „Inne” i przyciąganie palca używają tylko miejsc, dla
  których istnieje plan auto-drogi liczony z wyłączeniem placu 2×2
  przyszłego budynku (maks. 18 nowych pól). Miejsce, którego teoretyczna
  droga szła przez własny plac, nie jest już sugerowane. Pierścienie
  odświeżają się po zmianie kolejki, dróg, budynków, mgły, zasobów
  i kadru. Skład jest walidowany inaczej: musi mieć co najmniej dwa
  drogowe wyjścia na odkrytą skałę, a kandydatury premiują pobliskie
  popielisko/złoża i odległość od istniejącego składu. Stuknięcie
  odciętego miejsca nie stawia budynku po cichu — wymaga świadomego
  ✓ Postaw. Stuknięcie drogi najpierw waliduje i planuje trasę, kolejkuje
  ją od sieci do celu i przy braku trasy nie zostawia samotnego pola.
- **Kamera portretowa liczy widoczny prostokąt planszy.** Chip celu,
  kompas, chip odkryć oraz paski stawiania/rozkazów ograniczają kadr
  według rzeczywistego położenia. Menu dopasowuje szerokość rdzenia
  osady (wieża rosy nie jest ucinana), start misji kadruje bbox osady,
  cała mapa mieści się między nakładkami, dolny limit zoomu wynika
  z dopasowania całej mapy, a zmiana rozmiaru/orientacji zachowuje
  środek świata i pozorny rozmiar pola.
- **Limit daniny i wyścig rywala.** Danina gracza zatrzymuje się na celu
  (koniec historycznego 100/50), gotowe dostawy gasną, a HUD stale
  pokazuje rywala, prowadzenie i karawanę. Ostrzeżenia rywala przy
  50/75/90%. Gdy gracz pierwszy osiągnie cel, postęp i karawana rywala
  zamarzają do dokończenia pozostałych celów; kradzież poniżej celu
  wznawia wyścig. HUD mówi wtedy, że danina jest gotowa, ale banici
  nadal mogą ją ukraść.
- **Pętla wody misji 7.** Misja 7 startuje z +12 wody (88 przed
  modyfikatorami kampanii), bufor wieży rosy ma 3 beczki, beczki wchodzą
  do kolejki tragarzy wcześniej (<42/<26/<14), a rezerwa łańcucha daniny
  działa już przy 2 wolnych tragarzach. Chip diagnozuje brak wieży,
  wieżę bez drogi, beczki bez tragarza, pełny bufor, prawie pełne
  zbiorniki i spadający zapas. Oranżeria kosztuje 1 wody/skrzynię
  w kodzie, HUD i EN.
- **Głód i hałas mają jawne konsekwencje.** Głód zgłasza się raz
  (koniec spamu co 26 s), chip/HUD pokazują tempo pracy, wolniejsze
  wojsko i brak leczenia; szkolenie ×0,72, ataki żołnierzy wolniejsze
  o współczynnik 0,85, a powrót żywności ≥12 domyka komunikat.
  Hałas jest ograniczony do 100%; przy 85% obecni zbieracze surowca
  wracają na skałę, zbiór wraca przy ≤55%, HUD pokazuje progi 55/70/85%.
- **EN:** poprawiono karawanę rywala +4 (nie +6), podlewanie oranżerii
  1 wody oraz komunikaty auto-drogi, składu, rywala, wody, głodu
  i hałasu; test złożonych komunikatów w Node nie zostawia polskich
  wstawek w sprawdzonych zdaniach. Sprite'y i lektor bez zmian.
  Wersja linków: `?v=20261231-pages12`.
- **Licznik graczy/wizyt:** menu pokazuje „👥 Gracze: N · wizyty: M”
  z darmowego licznika Abacus (bez konta i cookies; gracz liczony raz
  na przeglądarkę flagą localStorage, wizyta przy każdym otwarciu).
  Wysyłana jest wyłącznie nazwa licznika; brak sieci = brak linii.

## 12. Akty IV–VI: misje 11–20, światy, zagadki (31.12.2026)

Kampania ma 20 misji. Po misji 10 graf idzie dalej gałęziami:
Akt IV — m11 Cisza lodu i m12 Kuźnia głębi równolegle, potem
m13 Morze Rosy; Akt V — m14 Pustynia burz i m15 Kopalnie głębin
równolegle, potem m16 Miasto Gildii (wyścig z Kazimirem);
Akt VI — m17 Oblężenie twierdzy i m18 Ogrody Talu równolegle,
potem m19 Wojna frakcji; finał światów m20 Tron światów nad
gniazdem wielkiego ryjowca. Każda misja ma własną planszę 48×34,
daninę 110–170 i cztery cele główne: daninę, unikalny budynek
świata, unikalną jednostkę świata (koszary, panel Wojsko) oraz
zagadkę świata. Dwa cele dodatkowe dają gwiazdki jak wcześniej.

- **Unikalne budynki** (katalog budowy, kategoria podstawowe,
  dostępne w swojej misji, na swojej planszy i po ukończeniu
  misji): lodowa cysterna (zapas wody), lawowa kuźnia (tempo
  szkolenia), port łodzi (tragarze i żywność), burzowy młyn
  (żywność), kopalnia głębinowa (budulec), bank Gildii (budulec
  i morale), twierdza (obrona), wrota zieleni (morale i cisza),
  arena frakcji (morale i szkolenie), tron światów (morale
  i produkcja). Wszystkie mają malowane sprite'y
  `spr-<typ>.webp` w stylu dotychczasowych grafik.
- **Unikalne jednostki** (przycisk w panelu Wojsko, malowane
  sprite'y): lodowy zwiadowca, lawowy górnik, żeglarz tragarz,
  burzowy jeździec, kopacz głębin, kupiec strażnik, tarczownik,
  druid zieleni (dystans), chorąży frakcji, pogromca ryjowca
  (obrażenia ×2). Koszary szkolą maks. 3 żołnierzy na budynek,
  więc cele 3 tarczowników/pogromców mieszczą się w jednych
  koszarach, o ile nie zajmą ich inne jednostki.
- **Zagadki światów** (panel Więcej → Brama, skrót z karty celu):
  3 kroki logiki z podpowiedzią w pytaniu — glyphy wrót, zawory
  lawy (arytmetyka żaru), mapa pływów, droga karawany (odsłania
  ukryte złoże), stemple chodnika, szyfr kroniki Gildii, sygnały
  oblężenia, tony ogrodu, sztandary frakcji, cztery glyphy tronu.
  Zła odpowiedź: hałas +6, morale −2, próba tego samego kroku od
  nowa. Rozwiązanie: nagroda świata (zapasy/cisza/morale) i cel
  misji. Stan zagadki zapisuje się w autosave.
- **Zdarzenia światów:** co ok. 75 s (pierwsze po 90 s) plansza
  zgłasza klimat — mróz, wstrząs głębi, przypływ, burza, zawał,
  kontrakt, fala oblężenia, zapach ogrodów, spór frakcji, oddech
  wielkiego ryjowca. Bez unikalnego budynku kosztują zapasy albo
  hałas; z budynkiem zamieniają się w korzyść. Małe liczby, bez
  softlocka.
- **Filmiki intro światów:** każda misja 11–20 ma osobny plik
  `assets/intro-m11.mp4` … `intro-m20.mp4` (9 s, malowany budynek
  i jednostka świata, pierścień bramy, najazd kamery), odtwarzany
  przy starcie misji z kwestią lektora PL/EN i napisami; pauza
  i pominięcie, potem odprawa misji. Ponowne odtworzenie:
  przycisk w szczegółach misji w menu kampanii.
- **Lektor:** 24 nowe nagrania tym samym głosem Boomy Mountain
  i tą samą obróbką co reszta: `narrator-v3-world-m11..m20.mp3`,
  `narrator-v3-puzzle.mp3`, `narrator-v3-great-burrower.mp3`
  oraz odpowiedniki `narrator-en-*`. Istniejące nagrania bez zmian.
- **Decyzje i wydarzenia:** decyzje po m10–m19 (po m19 wybór
  sztandaru frakcji) i wydarzenia w trakcie m11–m20 działają
  przez istniejący system reputacji i modyfikatorów. Epilog m20
  zależy od dominującej frakcji (`EPILOGUES_WORLDS`).
- **Test kampanii 11–20 (31.12.2026):** headless Chrome, każda
  misja startowana po kolei z odblokowaną kampanią: filmik
  z właściwym plikiem MP4, zła odpowiedź zagadki (+6 hałasu),
  rozwiązanie zagadki, dostępność budynku w katalogu, przycisk
  jednostki, wyszkolenie wymaganej liczby, danina i wygrana,
  decyzja po misji odblokowująca kolejną gałąź; m20 ukończona.
  Bez błędów konsoli gry (tylko zewnętrzne fonty/licznik offline).
  Wersja linków: `?v=20261231-pages13`.
- **Zakres decyzji (pages15):** modyfikatory decyzji (`campMods`)
  liczą się tylko z misji przed bieżącą — powtórka wczesnej misji
  przy zaawansowanym zapisie ma bazową daninę i zapasy, a „następna
  misja” to bezpośredni następca ukończonej. Nowa kampania od zera
  czyści też autosave i dziedziczenie światów. Kopanie hałasuje
  2,6/s, kroki na popielisku 0,6/s, zanik przy zbieraczach 0,35/s.
- **Anty-irytacje i wydajność (pages19):** bez zmian balansu,
  sprite'ów i lektora. Wybór budynku nie przycina już telefonu:
  pole odległości auto-drogi to płaska tablica typowana z siatkami
  drogowości liczonymi raz (5,4→0,35 ms w harnessie Node),
  walidacja kandydatów ducha idzie na wspólnym polu (pełny BFS
  tylko, gdy trasa przecina footprint), `ghostCandidates`
  165→~11 ms, skład 45→~11 ms — kandydaci i trasy identyczne
  jak przed zmianą. Odcisk stanu planu cache'owany na wersjach
  dróg/budynków/kolejki/mgły (0,55→0,003 ms), cache planów to
  słownik (pierścienie miejsc nie mielą jednego wpisu), walidacja
  pierścieni tylko przy zmianie stanu. Późna gra: kolizje
  z budynkami z wczesnym odrzucaniem (36% CPU symulacji w profilu),
  geometria `followPath` w reużywanych buforach, omijanie bez
  concat listy ludzi, `cargoMass` bez obiektu-słownika — tick
  późnego Endless ~25% tańszy w harnessie, stan symulacji po
  300 s identyczny co do pozycji i ekonomii.
- **Najazdy, ryjowiec i duch rywala (pages20):** bez zmian balansu,
  sprite'ów i lektora. Naprawione przyczyny, nie objawy:
  - w trybie spokojnym najazd rywala spawnował banitę, którego
    `updateRaids` nigdy nie ruszało (wczesny powrót przy
    `!raidsOn`) — banita stał w miejscu bez końca. Teraz harmonogram
    działa tylko przy włączonych najazdach, ale istniejący banici
    i wieże zawsze się aktualizują, a najazd rywala w trybie
    spokojnym jest blokowany bez kosztu wpływu (przycisk hot-seat
    wyłączony, komunikat w dzienniku).
  - najazdy spoza harmonogramu (rywal, dyrektor Endless, brama,
    odmowa myta) nie miały banera albo baner wskazywał stary punkt
    ataku. Wspólne `announceRaiders()` pokazuje liczbę banitów,
    prowadzi stuknięciem do składu, ustawia `lastAttack` na lidera
    (gdy odkryty) albo skład, gra róg i liczy statystykę najazdów.
  - banici jednego najazdu startowali z tego samego pola; teraz
    rozrzut w łuku wschodnim (kandydaci nie obracają się już na
    zachód za plecy kolonii) i unikanie sąsiadów <1,6 pola.
  - watchdog zaklinowania: banita 5 s bez ruchu przelicza trasę,
    druga porażka kończy podejście ucieczką; uciekający bez drogi
    znika w popiele, łup wraca do składu. Żołnierz bez drogi idzie
    najbliżej celu, jak się da, potem trzyma pozycję z komunikatem
    „nie ma drogi do celu” zamiast pchać się w mur.
  - obrona jednym stuknięciem: w trakcie najazdu przycisk w pasku
    akcji zmienia się na czerwone `⚔ Do broni` i wysyła całe wojsko
    rozkazem ataku na banitę najbliżej składu (wcześniej ok. 6
    stuknięć przez panele). Bez wojska mówi wprost, co zbudować.
    Klawisz `V` nadal tylko prowadzi kamerę.
  - kryzys jednym rzutem oka: trwały baner braku żywności (praca %,
    wojsko wolniejsze, brak leczenia), drugi kryzys dokleja się do
    pierwszego (`· 🍞 głód`, `· 💧 brak wody`); stuknięcie banera
    zasobów uzbraja narzędzie oranżerii/wieży rosy, gdy ich brak.
  - ryjowiec: `updateWorm` bez `filter/forEach` co tick (jeden
    przebieg), pożarty tragarz zawsze ma następcę po 16 s — z chaty,
    a bez chaty ze składu (wcześniej rozbiórka chaty kasowała go
    po cichu).
  - duch rywala ZAR1: ścisła walidacja kodu (etap 1–99, żaropył
    ≤100000, czas ≤604800 s, liczby całkowite — `5x` odrzucane),
    seed sanityzowany do alfabetu kodu, duch działa tylko przy tym
    samym seedzie/planszy/trybie/przeciwniku; wyścig widoczny jako
    chip `👻 duch N · …` na mapie (podpis zasobu `.sub` jest ukryty
    w CSS, więc wcześniejszy dopisek przy daninie był niewidoczny),
    panel Endless pokazuje tempo ducha i gracza w `/min`, schowany
    panel nie buduje HTML co sekundę. Zapis sanityzuje pola ducha.
  - EN: nowe banery, przycisk obrony, chip ducha i placeholdery
    seed/kodu tłumaczą się bez polskich wstawek (wzorce akceptują
    tekst po etapie fraz, np. `⚔ To arms`).
  - Testy harness Node (ms porównawcze, nie telefoniczne): wolna
    gra standard+AI wygrana w 672 s (danina 100/100, 18 najazdów,
    37 spawnów, skradzione 25, powalonych 19, maks. bezruch banity
    4 s, ryjowiec sleep/stir/hunt/leave, hałas maks. 100%); Endless
    `tharune-7` z duchem 1200 s (etap 3, danina 155/210, eksport
    `ZAR1.tharune-7.lenno.standard.ai.3.155.1200`, duch 210),
    zapis 56 910 B → wczytanie zgodne co do czasu/daniny/etapu/
    tragarzy/budynków/mapy 62×44/ducha, dalsze 300 s do śmierci
    kolonii z pragnienia i głodu (bot nie odbudował zapasów);
    kampania m1 ukończona w 137 s (40/40); Endless `worm-3`
    wyzwanie 900 s (etap 3, 190/230, 10 najazdów, 24 spawny,
    maks. bezruch 1,7 s). Limity tablic trzymane (parts ≤58,
    floats ≤4, pulses ≤5, projectiles ≤2, history ≤240).
- **Kolizje budynków w domknięciu (pages24):** bez zmian balansu,
  sprite'ów i lektora. Stan siatki `collisionCandidates` przeniesiony
  ze zmiennych globalnych do domknięcia (jak cache `inTerritory`
  pages22): funkcja wołana dla każdego ludzika co tick robi jeden
  odczyt komórki, a kosztowały ją odczyty globali. Siatka, zakresy
  i kolejność kandydatów bez zmian — test porównawczy vs pełny skan
  różnica 0, digest symulacji po 420/600 s identyczny co do bitu.
  Harness Node: 550 tys. wywołań 2037→556 ms, profil 10,0%→2,9%
  self-time (liczby harnessu, nie telefoniczne).
- **Rzut i mgła bez alokacji (pages25):** `viewDepth`/`iso` liczą
  u/v w zmiennych lokalnych zamiast dwóch tablic z `rotUV` na
  wywołanie, `isoInto` pisze do reużywanego punktu (`inView`,
  prostokąty i test mgły na sylwetce), zajęte kafle to `Set`
  kluczy liczbowych, propy sprawdzają drogę siatką `isRoad`,
  a separacja ciał reużywa tablicę grup. Te same wzory i ta sama
  kolejność bytów — digest symulacji harnessu (m1, wolna gra
  300/600 s) identyczny co do bitu, wygląd i balans bez zmian.
- **Podglądy map i efekty bez regeneracji (pages26):** podgląd
  planszy w menu rysuje się raz na scenariusz do canvasu 128×92
  (cache + `drawImage`), w zakładce kampanii wcale, a pierwsze
  otwarcie wolnej gry generuje je progresywnie w porcjach —
  `buildSelectors()` nie woła już `genTerrain` ×20 przy ładowaniu
  i każdym kliku opcji. `isRock`/`isSand` mają granice planszy
  inline (bez `inMap`), a `bldFx`/`gateSynergy`/`discoveryFx`
  przeliczają się pętlami for z cache'owanymi kluczami fx.
  Digest symulacji harnessu (m1, m2, wolna gra) identyczny co
  do bitu, balans i wygląd bez zmian.
- **Paczka anty-irytacji (pages27):** dymek (tooltip) znika przy
  dotknięciu dowolnego elementu poza planszą, otwarciu menu ☰,
  szuflady paneli, arkusza budowy i zmianie narzędzia — nie wraca
  już po zamknięciu menu. Decyzja kasztelana jest idempotentna:
  `applyDecision` odmawia ponownego zastosowania tej samej
  decyzji, a przyciski opcji gasną po pierwszym stuknięciu, więc
  dwuklik nie dokłada reputacji ani skutków drugi raz. Zagadka
  świata (misje 11–20) stoi na górze karty Bramy, a skrót
  „🧩 Zagadka świata” rozwija szufladę i przewija panel zagadki
  pod jej nagłówek — cała treść i odpowiedzi mieszczą się na
  widoku telefonu bez poziomego przewijania. „Graj” w wolnej
  grze zawsze zaczyna nową grę (wcześniej ta sama konfiguracja
  po cichu wznawiała bieżącą rozgrywkę); powrót do gry zostaje
  pod „Wróć do gry” i „Kontynuuj zapis”. Podgląd budowy
  (duch, komunikat, `✓ Postaw`) zweryfikowano bez zmian kodu:
  wszystkie trzy czytają to samo `placeLock` i `placementInfo`,
  obrót kamery nie zmienia pola ducha, a pasek odświeża się
  z HUD co najwyżej co 0,5 s. Balans, cele, daniny, sprite'y
  i lektor bez zmian.
- **Kadrowanie w pionie i liczniki EN (pages28):** kadrowanie
  startu misji 1 i wolnej gry na 390×844 zweryfikowano pomiarem
  i nie zmieniono: canvas 382×686 px (98% szerokości i 81%
  wysokości ekranu), kamera pod kątem 0° przy zoomie ~3,0,
  rdzeń osady 209×146 px na x 90–299, y 359–513 — pod chipem
  celu (dół 141 px) i nad paskiem stawiania (góra 723 px),
  centrum lenna (skład) w punkcie (250, 467), nic nie zasłania
  budynków startowych ani ducha. Cała plansza pod kompasem
  (`camFit`) obraca się o 45° celowo, bo romb 48×34 daje wtedy
  większy zoom: plansza 365×269 px (94% szerokości) zamiast
  365×192 px kardynalnie. Naprawiono natomiast liczniki menu
  w wersji EN, które pokazywały polskie napisy: napis wizyt
  („Gracze/wizyty”) nie ma polskich znaków i strażnik w
  `trTextInner` zwracał go przed wzorcami tłumaczeń, a licznik
  kampanii tracił wzorzec, bo fraza „⚔ Kampania” zamieniała się
  wcześniej na „⚔ Campaign” i EN pokazywało „Campaign: misje …
  gwiazdki … addresses bram”. Strażnik zna teraz słowa
  gracze/wizyty/misje/gwiazdki/bram, a wzorzec kampanii łapie
  formę po zamianie frazy; brak liczby z licznika wizyt („—”)
  też się tłumaczy. Balans, sprite'y i lektor bez zmian.
- **Wielki przycisk startu i sloty zapisu (pages29):** etykieta i
  działanie wielkiego przycisku menu wynikają wyłącznie z wybranej
  zakładki/trybu i zapisu tego trybu: kampania z zapisem kampanii
  kontynuuje go („Kontynuuj zapis kampanii”), wolna gra i Endless
  zawsze startują nową grę swojego trybu, a ich kontynuacja jest
  drugim przyciskiem tylko w tej zakładce. Autosave ma osobny slot
  na tryb (kampania zachowuje stary klucz `zaropyl-autosave-v4`,
  wolna gra i Endless własne); nowa gra i koniec gry kasują tylko
  slot swojego trybu, więc start wolnej gry nie kasuje zapisu
  kampanii. Zapis sprzed slotów znaleziony pod kluczem kampanii
  migruje do slotu swojego trybu. Odczyt zapisu jest cache'owany
  per slot (surowy wpis), żeby odświeżanie menu nie parsowało
  ~125 kB JSON przy każdej zmianie zakładki. Język startu
  (?lang=en/pl wygrywa z zapisanym wyborem) rozstrzyga skrypt w
  `<head>`: tytuł dokumentu i statyczny ekran startowy EN są
  angielskie od pierwszego malowania, a polskie oryginały węzłów
  przejmuje moduł 22, więc powrót do PL działa bez regresji.
  Balans, sprite'y i lektor bez zmian.
- **Pierwsza minuta i wczesne ostrzeżenia (pages30):** audyt
  390×844 potwierdził, że menu (mapa bohaterem), chip pierwszego
  kroku („Zbuduj hutę…”, nie sama danina), duch budynku i cele
  dotyku ≥44 px działają, ale znalazł dwie luki. (1) Ostrzeżenie
  o żywności wymagało postawionej huty: gracz ignorujący
  prowadzony krok widział przy żywności 12/80 nadal tylko cel
  huty, bez słowa o głodzie za ~1 min. Teraz chip ostrzega
  o końcu żywności z ETA i prowadzi do oranżerii także bez huty
  (próg 24 / 1,75 min, żeby startowy chip huty nie znikał od
  razu; z hutą jak dotąd 34 / 2,5 min), a ostrzeżenia
  o żywności przebijają wyścig z rywalem. Woda bez zmian:
  baner poniżej 30, chip kryzysowy poniżej 24 z diagnozą pętli.
  (2) Cel budowy już zamówiony w wystarczającej liczbie nie
  uzbraja dalej narzędzia: po „✓ Postaw” chip „huta w budowie”
  i ★ w docku nie zapraszają do drugiej huty — stuknięcie chipa
  pokazuje plac budowy, a dock poleca następny budynek
  (oranżerię). Gdy kolejka nie domyka celu (np. 1 z 2 chat),
  narzędzie zostaje do domówienia brakującej sztuki. Balans,
  sprite'y, lektor, sloty zapisu i liczniki EN bez zmian.
- **Gesty bez martwych stanów (pages32):** wejście dotykowe
  (`13-input-camera.js`) śledzi palce tablicą id z pozycjami
  mutowanymi w miejscu — ruch palca (60–120×/s) nie alokuje już
  obiektu pozycji ani list `Object.keys` w szczypaniu, a kafel
  pod palcem liczy się tylko dla myszy i malowania, nie przy
  samym przesuwaniu mapy. Pasek stawiania myszy odświeża się
  przy zmianie pola (zasoby nanosi HUD), igła kompasu jest
  cache'owana, edge-pan nie robi `querySelector` co klatkę.
  Naprawione stany martwe: podniesienie palca ze szczypania
  przechodzi w przesuwanie pozostałym palcem, trzeci palec nie
  kończy gestu (szczypanie trwa na pozostałej parze bez skoku),
  `pointercancel` i blur czyszczą gest wraz z timerem dymka,
  a drugi palec gasi timer długiego dotknięcia pierwszego.
  Balans, sprite'y i lektor bez zmian.
- **Koszt symulacji późnej osady (pages33):** pomiar harnessu CDP
  (headless Chrome, widok 390×844 — nie fizyczny telefon) w dużym
  stanie Endless etap 9: mapa maks. 104×74, 113 budynków (wszystkie
  podłączone), 1533 pola dróg, 64 tragarzy, 37 żołnierzy z bohaterem,
  16 banitów; rozgrzewka 180 ticków, pomiar 600 ticków kroku 1/60.
  Przed zmianą mediana 2,24 ms/tick (przy 3× to 180 ticków/s, czyli
  ~0,40 s CPU na sekundę gry już na desktopowym Chrome), a profil
  samplujący pokazał największy klaster w pathfindingu: `bfs` 10,5%
  + `isRoad` 7,9% + `pathToBuilding` 2,8% + domknięcia callbacków
  (anonimowe 12,6%), przy 11,6 wywołaniach BFS na tick i 0,54 ms/tick
  w samym BFS; `assignJobs` kosztował 0,114 ms/tick, czyli ~2,9 ms
  skoku co 0,35 s. Autosave dużego stanu (~268 kB JSON) to 12–17 ms
  co 15 s na telefonie, serializacja mgły ~0,1 ms — nie one były
  wąskim gardłem. Naprawa jedną paczką, bez zmiany zasad, ekonomii,
  prędkości ani balansu: (1) `bfs` memoizuje wyniki callbacków
  `walkable`/`isGoal` pieczęcią generacji na tablicach typowanych
  (callbacki są czyste — zależą tylko od kafla; wcześniej każdy kafel
  był pytany do 5 razy), a cele będące zestawem kafli (wejścia
  budynków w `pathToBuilding`) idą przez `bfsToTiles` z pieczęcią
  celu zamiast liniowego skanu pól wejścia; (2) `assignRawJob` szuka
  złoża tym samym BFS na tablicach typowanych zamiast kluczy
  tekstowych `'x,y'` w obiektach; (3) `assignJobs` zbiera listy
  budynków jednym przebiegiem zamiast ośmiu `buildingsOf()` i
  `nearestWarehouse()` filtrującego składy przy każdym zleceniu,
  a sortowanie wolnych tragarzy liczy odległości raz na zlecenie
  zamiast dwóch `dist()` na każde porównanie. Kolejność przeszukiwania,
  zleceń i remisów bez zmian: harness porównawczy ze starą
  implementacją dał 0 różnic na 1200 BFS, 300 `pathToBuilding`
  i 40 `assignRawJob`, a stan po 600 tickach jest identyczny jak
  przed zmianą. Po zmianie mediana 1,64 ms/tick (−27%), BFS
  0,33 ms/tick (−39%), `assignJobs` 0,081 ms/tick (skok ~2,0 ms),
  profil 1800 ticków 3,78 → 2,73 ms/tick. Następny kandydat na
  osobną rundę: `followPath` (~20% self-time) i separacja ciał
  (~7%) — indeks przestrzenny jednostek. Balans, sprite'y i lektor
  bez zmian.
- **Koszt renderu i skok autosave (pages34):** pomiar tym samym
  harnessem (headless Chrome 390×844, DPR 1,75 — nie fizyczny
  telefon; rasteryzacja CPU zawyża liczby bezwzględne, proporcje
  są miarodajne) w dużym stanie Endless etap 9: mapa 104×74,
  113 budynków, 1136 dróg, 64 tragarzy, 37 żołnierzy, 16 banitów,
  mgła odkryta w całości (7696 pól). Render klatki przy typowym
  kadrze telefonu (zoom 1,78): mediana 119 ms (obrót 0°), 93 ms
  (45°), 105 ms (90°) — wielokrotnie droższy niż symulacja
  (mediana 1,3 ms/tick) i autosave (mediana 6,6 ms, p95 13,5 ms,
  211 kB, co 15 s na telefonie; sam zapis do localStorage
  ~0,5 ms, serializacja mgły ~0,1 ms, reszta to JSON.stringify).
  Warianty krańcowe (wyłączanie warstw): byty ~78 ms, propy
  ~19 ms, grunt ~11 ms, mgła ~10 ms, atmosfera ~12 ms, a samo
  `imageSmoothingQuality='high'` na kontekście klatki podwajało
  koszt (124 → 66 ms przy 'low', 87 ms przy 'medium').
  Naprawa jedną paczką, bez zmiany zasad/ekonomii/balansu i bez
  zmiany formatu zapisu: (1) klatka na telefonie rysuje z jakością
  skalowania 'medium', a wypieki kompozytów budynków/propów
  zostają 'high' — kompozyty są wypiekane w rozdzielczości
  bliskiej urządzeniu (renderSS), więc blit co klatkę jest ~1:1
  i 'high' nie dokładał ostrości (diff pikseli medium vs high:
  średnia 0,5/255, 0% pikseli powyżej 16/255; desktop bez zmian,
  dalej 'high'); (2) okresowy autosave czeka na idle slice
  (`requestIdleCallback`, limit 2 s; fallback `setTimeout`)
  zamiast wykonywać się w środku klatki rAF — zapisy wymuszone
  (decyzja, wyjście, pagehide, schowanie karty) dalej synchroniczne
  i kasują oczekujący idle. Po zmianie tym samym harnessem:
  render 87/66/73 ms (−28% w każdym obrocie), hash stanu po
  600 tickach identyczny jak przed zmianą, autosave ten sam
  rozmiar (211441 B) i format, zapis/wczytanie dużego stanu 1:1,
  stary zapis bez pól cam/discoveries/biome/gateCharge wczytuje
  się i gra dalej, idle zapisuje dokładnie raz i nie synchronicznie.
  Sprite'y, lektor PL/EN i mgła wojny bez zmian.
- **Indeks przestrzenny omijania (pages39):** omijanie w `followPath`
  nie skanuje już wszystkich ludzi dla każdego ludzika (117×117
  sprawdzeń/tick w późnej osadzie, ~0,43 z 0,59 ms/tick samego
  `followPath` w harnessie 390×844). Siatka komórek 1,6 pola
  buduje się raz na tick (`S.tick` + tożsamości/długości grup;
  spawn/śmierć/powrót z wyprawy w trakcie ticku = przebudowa),
  zapytanie ma promień 1,21 + 0,30 zapasu na dryf pozycji,
  kandydaci są sortowani do dawnego porządku grup, więc wynik jest
  identyczny co do bitu (digest 600 ticków `6171b225`, gęsty tłum
  3×3 `ab9b5b33`). Po zmianie `followPath` 0,17–0,18 ms/tick
  (−70%), razem z separacją 0,24–0,25 ms/tick (−63%). Separacja
  ciał świadomie została na pełnym skanie par (~0,05 ms/tick):
  siatka nie była szybsza, a w skrajnym tłumie korekty par
  przekraczają zapas promienia. Małe osady (<28 ludzi) skanują
  wprost. Balans, sprite'y i lektor bez zmian.
- **Handler zagadek światów (pages40):** krytyczny bloker z testu
  live pages38 — przyciski zagadki zaworów lawy w misji 12
  „Kuźnia głębi” (czerwony/czarny/mosiężny) nie reagowały w PL
  ani EN, także po przeładowaniu i restarcie misji. Przyczyna
  w konstrukcji handlera: listenery były dopinane tylko do
  przycisków z ostatniego renderu panelu, a render był pomijany,
  gdy cache html się zgadzał — przyciski odtworzone/wyczyszczone
  poza renderem wyglądały normalnie, ale były martwe. Teraz
  kliknięcia odpowiedzi obsługuje jedna delegacja na `document`
  (`#puzzleBox [data-puzzle-opt]`), render sam się naprawia, gdy
  w DOM brakuje przycisków mimo zgodnego cache'u, czyszczenie
  panelu kasuje cache, a krok zagadki spoza zakresu (uszkodzony
  zapis) wraca na ostatni krok zamiast blokować kampanię.
  Działa dla wszystkich zagadek misji 11–20, nie tylko zaworów.
  Balans, sprite'y i lektor bez zmian.
- **Chip celu rekrutacji/zagadki i szyfr Gildii (pages41):** dwa
  błędy z inspekcji pages40. (1) Martwy chip celu: cel misji typu
  `unit`/`puzzle` dostawał tylko `at` składu, więc stuknięcie chipa
  jedynie centrowało kamerę na składzie. Teraz cel niesie
  `objKind`/`unitType` i nie ma miejsca na mapie, a handler chipa
  obsługuje te cele przed centrowaniem: `unit` otwiera szufladę
  Wojsko (wysoką), wybiera wymaganą jednostkę rekrutacji
  (`S.trainType` + przycisk w `#trainBtns` zaznaczony i przewinięty
  w kadr), `puzzle` otwiera Więcej→Brama, rozwija szufladę
  (`side-tall`) i przewija do `#puzzleBox`. Chip kryzysu
  wody/żywności i chip budowy działają jak dotychczas. (2) Szyfr
  kroniki Gildii (misja 16, krok 3): opcje dawały sumy 13, 8 i 18
  przy słońce=10, fala=3, wieża=5, a uznawana była tylko trzecia,
  choć 8 też jest parzysta. Druga opcja to teraz ☀+♜=15, więc
  sumy to 13/15/18 i dokładnie jedna jest parzysta — spójnie
  w danych PL i EN, pozostałe kroki bez zmian. Balans, ekonomia,
  sprite'y i lektor bez zmian.
- **Muzyka „Karawana światów” i naprawy pages42:** kompozycja
  proceduralna rośnie z 32 do 64 taktów 6/8 (ok. 1:45 pętli):
  temat w d-moll harmonicznym, wariacja, most w F-dur, noc Talu
  w a-moll (chór bez słów, połowiczny bęben), wschód bramy
  w g-moll, powrót tematu, drugi most i finał z oddechem.
  Do lutni, fletu i bębna ramowego dochodzą smyczki (podkład
  akordowy), wiolonczela (korzeń akordu), chór Talu, kaskada
  harfy na wejścia części, talerz na przełomy i bęben wojenny
  w warstwie bojowej; flet ma rytmiczne echo skał (delay 1,5
  ósemki), pogłos sali jest dłuższy i ciemniejszy, a tempo
  wygładza się między menu (wolniej, bez galopu bębna), nocą,
  grą i bojem (najszybciej). Groove 6/8 i deterministyczna
  humanizacja z numeru kroku. Lektor PL/EN i sprite'y bez zmian.
  Zagadki: zawory misji 12 przyjmują obie drogi do szóstki
  (czerwony→mosiężny→czerwony i mosiężny→mosiężny→czerwony,
  krok może mieć kilka poprawnych odpowiedzi), wskazówka
  sztandarów misji 19 zgadza się z wymaganą kolejnością
  senior→lud→Talu (Gildia płaci przy bramie, nie idzie
  w pochodzie), a fokus klawiatury po odpowiedzi wraca na
  przycisk o tym samym indeksie albo komunikat rozwiązania.
  Ekonomia późnych misji: priorytety tragarzy liczone z czasu
  do wyczerpania wody/żywności (nie z samej liczby zapasu),
  rezerwa daniny ustępuje w kryzysie przetrwania, polecane
  budynki skalują się z ludnością i przebijają cel misji,
  chip kryzysu woła o drugą oranżerię także przy piekarni,
  wieża rosy daje beczkę co 9 s (bufor 4), oranżeria skrzynię
  kłosów co 12 s (bufor 3, podlewanie do zapasu ponad 2),
  skrzynia żywności to 10 (piekarnia: 1 skrzynia kłosów →
  2 skrzynie po 10), zapasy startowe misji 12/19/20 podniesione.
  Limit wojska (3 na koszary) blokujący specjalistę pokazuje
  wyraźne ostrzeżenie w panelu Wojsko, nad koszarami, przy
  wyborze rekruta i na chipie celu, który prowadzi wtedy do
  budowy kolejnych koszar. Ekran zwycięstwa: przycisk
  następnej misji widać od razu pod decyzją (wyłączony
  z wyjaśnieniem do wyboru gałęzi), jedno stuknięcie opcji
  odblokowuje go, pominięcie decyzji tylko świadomym
  przyciskiem w panelu, a panel decyzji jest kompaktowy na
  telefonie, więc decyzja i następna misja mieszczą się na
  390×844 bez przewijania. Budowa: luz od brył jest tylko
  karą w punktacji kandydatów (nie twardym filtrem), walidacja
  auto-drogi jest adaptacyjna, a na ciasnej mapie bez miejsca
  z auto-drogą duch staje na budowalnym polu z ostrzeżeniem
  o braku drogi; komunikat po przesunięciu ducha mówi wprost
  o dwóch polach („tam mgła — tu odkryte pole przy drodze ✓”).
  Tooltip budynku pozycjonowany z rzeczywistego rozmiaru
  treści, nad wskaźnikiem w dolnej połowie sceny, z rezerwą
  na dolny pasek. EN: nowe komunikaty limitu wojska,
  ekonomii, budowy i ekranu zwycięstwa mają wzorce tłumaczeń.
- **Muzyka z plików OGG, bramka intro i EN decyzji (pages43):**
  diagnoza przycinania muzyki: synteza na żywo planowała nuty
  timerem 80 ms na głównym wątku przy lookahead 0,45 s, na
  telefonie spóźnienia 350–373 ms planowały nuty po czasie,
  126–199 węzłów audio/s i convolver 2,8 s stereo obciążały
  wątek. Teraz „Karawana światów” gra z zapętlonych plików
  OGG wyrenderowanych offline (OfflineAudioContext) z tego
  samego `scheduleMusicStep`: stem menu `music-menu.ogg`
  (16 taktów, 25,92 s, preload od razu), podstawowy
  `music-base.ogg` i bojowy `music-combat.ogg` (po 64 takty,
  103,68 s, to samo tempo 0,27 s/ósemkę i długość, grają
  w fazie; bojowy ładowany leniwie przy starcie gry). Ogon
  pogłosu zawinięty overlap-add na początek pętli, szczyt
  znormalizowany do −1 dB, OGG Vorbis q4 (faktycznie
  86–94 kbps na tym materiale), zestaw 2,6 MB. Elementy
  `audio loop` idą przez MediaElementSource do gainu muzyki
  (bez dekodowania pętli do AudioBuffer, 36,6 MB RAM/plik);
  crossfade menu↔gra, rampa stemu bojowego od
  `musicTargetIntensity` (alarm = pełna warstwa), ducking
  lektora i suwak głośności bez zmian, sterowanie stemami
  co 250 ms bez planowania nut na głównym wątku. Synteza
  proceduralna zostaje fallbackiem przy błędzie pliku albo
  braku obsługi OGG, z lookahead podniesionym do 1,05 s.
  Bramka intro przy pierwszym starcie: brak flagi
  `zaropyl-intro-seen-v1` pokazuje pełnoekranową bramkę
  zamiast menu (grafika, tytuł, wielkie „Obejrzyj intro
  z głosem” / „Watch the intro”, wyraźne „Pomiń intro” /
  „Skip intro” od pierwszej sekundy, przełącznik PL/EN);
  obecni gracze bez flagi widzą ją raz. Stuknięcie odblokowuje
  audio, PL gra `narrator-v3-intro.mp3` (52,8 s), EN
  `narrator-en-intro.mp3` (59,6 s), napisy zsynchronizowane
  z głosem, pauza/wznowienie, pominięcie i naturalne
  zakończenie zapisują flagę i prowadzą do menu. Odrzucone
  `audio.play()` nie udaje odtwarzania: bramka zostaje
  z prośbą o ponowne stuknięcie, flaga niezapisana. Bramka
  ma pierwszeństwo przed autosave i modalem decyzji
  kasztelana (wracają po jej rozstrzygnięciu), a przycisk
  intro w menu stoi tuż pod wielkim „Graj”. EN: modal
  decyzji kasztelana przetłumaczony w całości — nagłówek
  „Castellan’s decision · after the mission …”, tytuł, rola,
  tekst, opcje ze skutkami i reputacją frakcji, pominięcie
  i stopka (przyczyna: dynamiczny nagłówek bez polskich
  znaków omijał strażnika tłumacza). Malowane sprite'y
  i głos lektora PL/EN bez zmian. Wersja zasobów pages43,
  nic nie publikowano na GitHub.
