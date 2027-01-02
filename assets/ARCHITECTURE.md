# Żaropył — architektura kodu

Logika gry (ekonomia, kampania, zagrożenia, balans i audyt sensu) jest
opisana w `assets/LOGIKA_GRY.md` — aktualizuj ją przy każdej zmianie
balansu, misji albo budynku.

Gra była jednym plikiem `index.html` (~15 200 linii). Teraz `index.html`
(~430 linii) zawiera tylko strukturę strony i ładuje moduły tematyczne.
Podział był mechaniczny: granice modułów to istniejące sekcje kodu,
a kolejność ładowania jest identyczna jak dawna kolejność w pliku,
więc zachowanie gry się nie zmieniło.

## Układ plików

```
index.html                  struktura strony + lista modułów (kolejność!)
assets/css/                 style, 5 warstw kaskady (późniejsze nadpisują wcześniejsze)
  01-base.css               zmienne, układ, pasek zasobów, nakładki
  02-skin-hud.css           skórka RTS, kronika/kodeks, zwarty HUD
  03-mobile-build.css       lektor kinowy, start mobilny, stawianie budynków
  04-campaign-map.css       kampania, mapa jako bohater, szuflada paneli
  05-mobile-final.css       dopracowania mobilne, warstwy nakładek
assets/js/                  logika gry, moduły ładowane w kolejności numerów
  01-core.js                stałe planszy, profil wydajności telefonu
  02-art-sprites.js         malowane sprite'y (grafika chroniona — nie podmieniać)
  03-art-characters.js      wektorowy zastępnik postaci do czasu wczytania sprite'a
  04-data-scenarios.js      DANE: scenariusze, tryby, misje kampanii, postacie
  04b-decisions.js          drzewo decyzji kampanii: gałęzie, reputacja, wydarzenia
  05-world-terrain.js       generowanie terenu ze scenariusza
  06-data-buildings.js      DANE: ikony i rejestr budynków (koszty, łańcuchy)
  07-state-paths.js         stan gry, sieć dróg, ścieżki BFS, dziennik
  08-audio.js               efekty WebAudio, muzyka z plików OGG
                            (stemy menu/baza/bojowy), synteza jako fallback
  09-units.js               ruch jednostek, tragarze, budowniczy
  10-commands-economy.js    komendy gracza, ekonomia i potrzeby
  11-ai-combat.js           ryjowiec, banici, wojsko, przeciwnik SI
  12-story-simulation.js    kronika, Brama, Echo Talu, krok symulacji, samouczek
  13-input-camera.js        kamera (obrót, zoom), mysz i dotyk
  14-ui-build-hud.js        wybór, pasek budowy, HUD, minimapa
  15-ui-menu-save-narrator.js  menu/bramka intro, autosave, lektor (głos chroniony)
  16-render-terrain.js      malowany teren, wypiek warstw, klify, złoża
  17-render-props.js        roślinność i głazy
  18-render-walls.js        faktury ścian budynków
  19-render-buildings.js    detal budynków w stylu intro
  20-render-draw.js         culling i główna funkcja draw()
  20b-fog-exploration.js    mgła wojny (jak w K&M): czarne nieodkryte,
                            przyciemniona pamięć, jasny wzrok; własne
                            budynki/ludzie zawsze nad mgłą (moduł 20),
                            budowanie tylko na odkrytej (moduł 07),
                            minimapa z % odkrycia (moduł 14)
  21-main-loop.js           start gry, pętla: stały tick symulacji, płynny render
  22-i18n.js                tłumaczenia PL/EN
  23-endless-multiplayer.js ♾ endless: chunki mapy z seeda, dyrektor
                            zdarzeń SI, frakcje chunków, duch rywala
                            i kod ZAR1 (multiplayer asynchroniczny)
  24-gate-synergy.js        ◉ Brama jako rdzeń synergii: pary budynków
                            przy wrotach, rezonans, ładunek adresu,
                            wydarzenia i decyzja aktywacji wrót
  25-discoveries.js         ✦ odkrycia 2–3 na misję/chunk, kodeks,
                            biomy światów, łańcuch broni, dziedziczenie
                            i łączenie światów (misja 4 / misja 9)
  26-worlds-11-20.js        światy misji 11–20: budynki, jednostki,
                            zagadki, klimaty, filmiki intro
  27-gate-raids.js          ⚔ wyprawy łupieżcze przez wrota od
                            misji 5: oddział, łup do daniny, straty,
                            reputacja, czujność światów i odwet;
                            pages37: lekka arena bitwy w panelu
                            Bramy (osobny canvas, rozkazy szturm/
                            odwrót, wynik wpływa na łup i straty);
                            pages38: niespodzianki areny (pusty
                            świat, pościg przez wrota, skarbiec,
                            burza popiołu, zasadzka, jeńcy,
                            artefakt) w stanie i zapisie wyprawy
assets/spr-*.webp, prop-*.webp, tex-*.webp   grafiki
assets/music-menu/base/combat.ogg            stemy muzyki OGG (pages43,
                                             render offline z modułu 08)
assets/narrator-v3-*.mp3                     nagrania lektora PL (chronione)
assets/narrator-en-*.mp3                     nagrania lektora EN tym samym
                                             głosem (intro, alarmy, endless)
assets/*.md                                  dokumentacja: LOGIKA_GRY,
                                             EKONOMIA, PRZEBIEG_GRY,
                                             POSTACIE_BUDOWLE,
                                             STEROWANIE_EKRANY — aktualizować
                                             przy każdej zmianie
```

## Zasady pracy z modułami

- **Kolejność numerów = kolejność ładowania** w `index.html`. Nie zmieniać
  jej bez powodu: moduły późniejsze korzystają z wcześniejszych, a w CSS
  późniejsze warstwy celowo nadpisują wcześniejsze.
- Moduły to klasyczne skrypty ze wspólną przestrzenią nazw (tak działa
  hosting statyczny gry — bez bundlera i bez `type="module"`). Nazwy
  funkcji i zmiennych globalnych muszą pozostać unikalne w całej grze.
- Kod wykonywany od razu przy ładowaniu modułu może odwoływać się tylko
  do modułów wcześniejszych. Odwołanie do późniejszego modułu (np.
  `confirmPlace` z modułu 14 w module 13) musi siedzieć wewnątrz funkcji
  wywoływanej później — w dawnym jednym pliku ratowało to wynoszenie
  deklaracji funkcji, po podziale już nie.
- Nowy budynek, misja albo plansza to wpis w module danych
  (`04-data-scenarios.js` / `06-data-buildings.js`), nie nowy kod symulacji.
- Nowy moduł: plik z kolejnym numerem w odpowiednim miejscu listy
  w `index.html` + wpis w tym dokumencie.
- Grafiki sprite'ów i głos lektora są zatwierdzone przez właściciela gry —
  nie zastępować ich rysunkiem wektorowym ani innym głosem.
- Endless (moduł 23) rośnie chunkami: GW/GH zmieniają się w trakcie gry,
  więc każdy nowy bufor zależny od rozmiaru mapy musi umieć powstać od
  nowa po zmianie wymiarów (BFS, siatki budynków/dróg, mgła, wypiek
  terenu — rozdzielczość wypieku spada z polem mapy dla telefonu).
  Nowa gra zawsze wraca do 48×34. Chunk jest deterministyczny z seeda,
  więc autosave odtwarza teren replayem kierunków chunków.

## Szybka lista regresji po zmianie

Start mobilny (3 karty + wielkie Graj) → kampania → mgła: czarna
nieodkryta, przyciemniona pamięć, jasny wzrok, własne budynki na
jasno, minimapa z % odkrycia, budowa w mgle odrzucona → postaw
budynek przy drodze (etapy budowy, kurz) → tragarze noszą, budynki
pracują (dym, woda, koła) → Brama: synergie i karty odkryć →
tragarze noszą surowce → obrót i zoom kamery → zapis i wczytanie
(odkryta ziemia wraca) → koniec misji.
Sprawdzić na szerokości telefonu (390 px) i komputera, bez błędów
w konsoli.

Aktualizacja 31.12.2026: moduł 25 trzyma `MISSION_WORLDS` (stały
świat misji 4–10, m9 = `zlaczone`) i gwarantuje kartę świata wśród
odkryć; biom wchodzi w klucz wypieku terenu (moduł 16, tint ziemi,
m9 ćwiartkami) i skład flory (moduł 17). Zbrojownia (`zbrojownia`)
to budynek katalogu dostępny tylko z kartą odkrycia (moduł 06,
sprite `spr-zbrojownia.webp`).

Aktualizacja 31.12.2026 (czarna plansza na GitHub Pages + język
z linku): screenshot z telefonu pokazywał żywy HUD/menu i pustą,
ciemną planszę (kolor tła CSS canvasu = bitmapa niepomalowana
albo wyczyszczona resize'em). Start gry/misji/zapisu ustawia teraz
kamerę na osadzie przez `camHomeSoon()` (moduł 13): `camHome()`
najpierw wymusza `resize(true)`, a kadr powtarza się po 60/240/
700 ms, o ile gracz ani alarm nie przejęli kamery. `resize()`
(moduł 14) po zmianie rozmiaru canvasu przerysowuje od razu
zawsze, pętla (moduł 21) łapie błędy symulacji/rysunku i maluje
dalej, a utrata kontekstu canvasu (`contextlost/restored`)
kończy się repaintem osady. Linki CSS/JS w `index.html` mają
`?v=…` — **przy każdej publikacji na GitHub Pages podnieś tę
wersję we wszystkich linkach naraz**, inaczej cache telefonu
miesza stary JS z nowym HTML. Parametr `?lang=en` / `?lang=pl`
w linku ustawia język startu (wygrywa z zapisem na urządzeniu
i zapisuje wybór; inna wartość ignorowana): EN nazywa się
**Emberdust: Tharune Colony** (tytuł dokumentu, ekran startowy,
intro), PL bez zmian **Żaropył — Lenno Tharune**. Sprite'y
i lektor bez zmian.

Aktualizacja 31.12.2026 (pusta fioletowa plansza na telefonie,
EN, cel „Connect the smelter…”): fioletowy gradient malował
tylko awaryjny catch pętli, więc `draw()` padał co klatkę,
a catch zamalowywał nawet narysowany teren. Render jest teraz
odporny na awarię jednej warstwy: moduł 20 rysuje każdą
warstwę i każdy byt przez `safeLayer()` (błąd mgły, atmosfery
albo jednego budynku nie kasuje planszy, stan ctx wraca do
kamery), a gdy główny `draw()` padnie mimo to, pętla (moduł 21)
rysuje `drawEmergencyBoard()` — teren i malowane sprite'y
budynków wprost, nigdy sam gradient. Watchdog co ~2 s wykrywa
utratę kontekstu canvasu bez zdarzenia i serię błędów warstw:
`invalidateRenderCaches()` wypieka teren/mgłę/tło/kompozyty od
nowa; powrót z tła wymusza `resize(true)` + repaint. Wczytanie
zapisu (moduł 15) sanityzuje byty: nieznany typ budynku albo
współrzędne NaN wypadają z zapisu zamiast wysadzać render,
kamera kontynuacji startuje na północ. Wszystkie linki CSS/JS
mają jedną wersję `?v=20261231-pages6` — przy publikacji
podnoś ją we wszystkich naraz. Sprite'y i lektor bez zmian.
Test: świeży zapis → misja 1 → huta → przeładowanie →
Kontynuuj (EN) na szerokości telefonu; plansza z terenem
i budynkami, bez błędów konsoli.

Aktualizacja 31.12.2026 (goła plansza z rombów na GitHub Pages,
bez tekstur, roślin i ludzików): przyczyną nie był brak grafik,
tylko awaryjny render maskujący błąd — catch pętli unieważniał
wszystkie cache'e i malował `drawEmergencyBoard()` (romby +
kropki ludzi) nawet na poprawnie narysowaną malowaną planszę,
a watchdog kasował cache'e po każdym błędzie warstwy, wymuszając
ciężkie wypieki terenu i presję GPU w pętli. Dodatkowo każdy
`onload` grafiki z Pages wymuszał pełny redraw i wypiek terenu
(setki MB alokacji canvasu przy starcie). Teraz: awaryjna plansza
maluje się tylko, gdy nic się nie narysowało (`_drawPainted`,
`drawOrEmergency()` w module 21), watchdog reaguje tylko na
utratę kontekstu canvasu, redraw po wczytaniu grafik jest
sklejany do jednego (`assetLoadedRedraw`, moduł 02), canvasy
pośrednie wypieku terenu/dróg są zwalniane od razu, zerowe
bitmapy cache'ów nie trafiają do `drawImage`, a brak
budowniczego/ryjowca/list bytów w starym zapisie nie wysadza
`draw()` poza `safeLayer()`. Przycisk EN to „Play — mission N”
(etykieta budowana w języku gry w module 15; tłumacz modułu 22
normalizuje twardą spację `&nbsp;`, która omijała słownik).
Wszystkie linki CSS/JS mają wersję `?v=20261231-pages6`.
Sprite'y i lektor bez zmian. Przy publikacji na GitHub Pages
wgraj WSZYSTKIE zmienione pliki (index.html, moduły 02, 15, 16,
17, 18, 19, 20, 20b, 21, 22 i oba ARCHITECTURE*.md), nie tylko
index — mieszane wersje modułów wracają do gołej planszy.

Aktualizacja 31.12.2026 (goła plansza na GitHub Pages MIMO
wdrożenia pages6/7 — prawdziwa przyczyna): porównanie repo
(MajsterPLAI/emberdust-tharune-colony, drzewo main + pliki
z Pages) z lokalnymi wykazało, że tekstury NIE brakują:
`tex-cliff/rock/sand/road.webp`, wszystkie `prop-*.webp`
i sprite'y ludzi są w repo i bajt w bajt identyczne
z lokalnymi, ścieżki `assets/…` są poprawne, a `index.html`
z Pages był już w wersji pages7 (nie cache). Wdrożenie było
natomiast MIESZANE: nowy index i nowe moduły renderu 16–21,
ale 14 plików w starszej wersji (m.in. `01-core.js` 2312 B
zamiast 3330 B i `13-input-camera.js` 40192 B zamiast
56444 B; ponadto 04, 04b, 06, 07, 11, 12, 14, CSS 02/03/05
i oba LOGIKA/LOGIC) oraz 18 plików brakujących w repo
(`spr-zbrojownia.webp`, 9× `narrator-en-*.mp3` endless/alarmów
i 8 plików .md PL/EN). Stary `01-core.js` nie ma
`renderSS`/`sharpCtx`/`dprBoost`, więc nowy `draw()` (moduł 20)
padał na `sharpCtx(ctx)` przed pierwszą warstwą, teren nigdy
się nie wypiekał (`renderSS` w module 16), a plansza awaryjna
malowała gołe romby `#a06a3c`/`#d9b47e` ze sprite'ami budynków
i kropkami ludzi — dokładnie kadr z telefonu. Stary moduł 13
nie ma też `camHomeSoon`, wołanego bez osłony w module 15.
Naprawa: `index.html` definiuje zapasowe `renderSS`,
`sharpCtx`, `dprBoost`/`dprBoostBlockedUntil` i `camHomeSoon`
przed modułami (aktualne moduły 01/13 nadpisują je identyczną
logiką), więc mieszana wersja plików nie kasuje już planszy;
wszystkie linki CSS/JS mają wersję `?v=20261231-pages8`.
Test: lokalna symulacja mieszanej wersji (12 plików JS/CSS
podmienionych na te faktycznie opublikowane na Pages) —
plansza maluje się z teksturami, roślinami, ludzikami i mgłą
na widoku telefonu, bez błędów konsoli. Sprite'y i lektor
bez zmian. **Przy publikacji pages8 wgraj WSZYSTKIE pliki
i zweryfikuj repo względem lokalnych (lista plików i rozmiarów
musi się zgadzać), zwłaszcza 14 plików starszych i 18
brakujących wymienionych wyżej — samo „wdrożenie sukces”
nie dowodzi, że w repo jest ta sama wersja co lokalnie.**

## Moduł 26: światy misji 11–20 (31.12.2026)

`assets/js/26-worlds-11-20.js` (ładowany po module 25, wersja
`?v=20261231-pages13`): zagadki światów w karcie Bramy
(`#puzzleBox`, stan `S.puzzle` w autosave), zdarzenia klimatyczne
plansz (tick z `storyTick()` modułu 12 co 0,8 s), przycisk
unikalnej jednostki w `#trainBtns`, rejestracja kwestii lektora
`world-m11..m20`/`puzzleSolved`/`greatBurrower` w
`NARRATOR_LINES`, filmiki intro światów (`assets/intro-m11..m20.mp4`,
osobny plik na misję; napisy i lektor PL/EN, pauza/pomiń, odprawa
po filmiku; przycisk ponownego odtworzenia w szczegółach misji),
rejestracja tłumaczeń EN nowych treści w `EN_DICT`. Dane misji,
plansz i jednostek: moduł 04; budynki i dostępność narzędzi:
moduł 06 (`WORLD_TOOLS`); decyzje/wydarzenia m11–m20 i epilogi
finału: moduł 04b; biomy i dziedziczenie: moduł 25; flora: 17;
style zagadki/filmiku: `assets/css/04-campaign-map.css`.

Aktualizacja 02.01.2027 (pages43): muzyka gra z plików OGG
(`assets/music-menu.ogg` 16 taktów preload, `music-base.ogg`
i `music-combat.ogg` po 64 takty w tym samym tempie/długości,
bojowy leniwie), wyrenderowanych offline z `scheduleMusicStep`
modułu 08 (warstwy `MUSIC_RENDER_LAYER`: menu/base/combat/full;
ogon pogłosu overlap-add na początek pętli, szczyt −1 dB,
zestaw 2,6 MB). Elementy loop przez MediaElementSource do
gainu muzyki, crossfade menu↔gra i rampa bojowa co 250 ms;
synteza proceduralna to fallback (lookahead 1,05 s).
Bramka intro: klasa `intro-gate-pending` na `<html>` z flagi
`zaropyl-intro-seen-v1` przed pierwszym malowaniem, logika
w module 15, style na końcu CSS 05; bramka przed autosave
i modalem decyzji. Wersja zasobów `?v=20270102-pages43`
we wszystkich linkach CSS/JS i plikach muzyki.
