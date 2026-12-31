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
  08-audio.js               efekty WebAudio i muzyka składana w kodzie
  09-units.js               ruch jednostek, tragarze, budowniczy
  10-commands-economy.js    komendy gracza, ekonomia i potrzeby
  11-ai-combat.js           ryjowiec, banici, wojsko, przeciwnik SI
  12-story-simulation.js    kronika, Brama, Echo Talu, krok symulacji, samouczek
  13-input-camera.js        kamera (obrót, zoom), mysz i dotyk
  14-ui-build-hud.js        wybór, pasek budowy, HUD, minimapa
  15-ui-menu-save-narrator.js  menu/intro, autosave, lektor (głos chroniony)
  16-render-terrain.js      malowany teren, wypiek warstw, klify, złoża
  17-render-props.js        roślinność i głazy
  18-render-walls.js        faktury ścian budynków
  19-render-buildings.js    detal budynków w stylu intro
  20-render-draw.js         culling i główna funkcja draw()
  20b-fog-exploration.js    mgła wojny: odkrywanie planszy 48×34 (jak w K&M)
  21-main-loop.js           start gry, pętla: stały tick symulacji, płynny render
  22-i18n.js                tłumaczenia PL/EN
assets/spr-*.webp, prop-*.webp, tex-*.webp   grafiki
assets/narrator-v3-*.mp3                     nagrania lektora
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

## Szybka lista regresji po zmianie

Start gry → kampania → postaw budynek przy drodze → tragarze noszą
surowce → obrót i zoom kamery → zapis i wczytanie → koniec misji.
Sprawdzić na szerokości telefonu i komputera, bez błędów w konsoli.
