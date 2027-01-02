# Żaropył — sterowanie i ekrany

Aktualizować przy każdej zmianie wejścia, HUD lub ekranu startowego.
Wersja EN: `CONTROLS_SCREENS_EN.md`.

## Ekran startowy (telefon)
Jeden ekran: tytuł, 3 karty trybu (Kampania / Endless / Wolna gra),
podsumowanie wyboru, wielkie Graj, „Więcej opcji” (misje, plansze,
seed, kod ducha, przeciwnik), Intro/Historia/Zasady. Mapa lenna
widoczna nad szufladą. Desktop zachowuje zakładki i pełne panele.

## Kamera
Przeciąganie przesuwa (bezwładność), szczypanie przybliża, skręt
dwoma palcami obraca planszę, **podwójne stuknięcie** przybliża do
palca albo wraca. Q/E obraca, kółko zoom do kursora, kompas i ⌂
cała mapa, przyciski ⟲⟳/−/+.

## Budowanie
Wybierz narzędzie: duch malowanego budynku na dobrym polu, auto-droga
do składu rysowana przed zakupem, znak ✓/!/✗ i powód w pasku.
Jedno stuknięcie w dobre pole stawia; przeciąganie za ducha przesuwa
go nad palcem; ⟳ Inne pokazuje kolejne dobre miejsce; ↩ Cofnij cofa
ostatnie zamówienie. Droga: stuknięcie wytycza trasę samo,
przeciąganie maluje ręcznie.

## Mgła i minimapa
Czarna ziemia = nieodkryta, przyciemniona = pamięć, jasna =
zasięg wzroku; własne budynki i ludzie zawsze na jasno. Stuknięcie
w mgłę opisuje nieodkryty teren i podpowiada zwiad (kasztelan albo
wojsko, rozkaz ➜ Idź). Budowanie na nieodkrytej ziemi odrzuca
powód w pasku stawiania. Minimapa (panel Cel) pokazuje procent
odkrycia, mgłę w trzech stanach i ramkę kamery; stuknięcie
przenosi kamerę.

## Cele dotyku i panele
Przyciski min. 44 px, akcje i pasek stawiania 50–54 px. Panele:
Cel / Wojsko / Więcej (Logistyka, Brama z kartami odkryć i kodeksem,
Rywal, Kronika, Zasady). Lektor 🎙 i język EN/PL w sterowaniu.

Aktualizacja 31.12.2026: szczegóły misji w menu pokazują świat za
bramą (od misji 4), a Zbrojownia z karty odkrycia pojawia się
w katalogu budowy z oznaczeniem ✦.

Aktualizacja 01.01.2027 (pages29, start gry): wielki przycisk
zawsze odpowiada wybranej zakładce/trybowi. W kampanii z zapisem
kampanii pokazuje „Kontynuuj zapis kampanii” i wznawia ten zapis;
w wolnej grze i Endless zawsze startuje nową grę tego trybu
(„Graj — wolna gra” / „Graj — Endless”), a kontynuacja zapisu
tego trybu jest drugim przyciskiem tylko w jego zakładce. Każdy
tryb ma własny slot autosave, więc start wolnej gry ani Endless
nie kasuje zapisu kampanii. Wersja EN (?lang=en albo zapisany
wybór EN) ma angielski tytuł dokumentu i etykiety ekranu
startowego od pierwszego malowania, przed modułami JS.
Znacznik kolejki budowy ⏳ jest w środku przycisku Buduj.

Aktualizacja 31.12.2026 (ostrość i kamera): budynki, podwórka, propy i kryształy wypiekają się z supersamplingiem rosnącym z zoomem (ss do 3,5), DPR telefonu 1,75, a przy zbliżeniu (zoom ≥1,5) boost do 2,25 — malowane sprite'y bez zmian, tylko render w wyższej rozdzielczości; przy przycinkach adaptacja schodzi z DPR jak dotąd. Przyciski kamery schowane pod jednym ⌖ (rozwija ⟲⟳−⌂+, zwija się po 5 s). Nad wolnym tragarzem ikona potrzeby zamiast dymka myśli: 🧺 czeka na robotę, 💧/🍞 brak wody/żywności.

Aktualizacja 31.12.2026 (menu w grze): przycisk ☰ Menu jest zawsze
widoczny w pasku gry (telefon: obok pauzy i tempa; desktop: w rzędzie
sterowania), a Esc otwiera je z klawiatury. Menu pauzuje grę i daje:
wróć do gry, zmianę trybu (Kampania/Endless/Wolna gra — menu główne
z wybranym trybem, bieżąca gra czeka pod „Wróć do gry”), restart
misji (dwustopniowe potwierdzenie), zapis i wyjście do menu głównego
(autosave + „Kontynuuj zapis”) oraz ustawienia: tempo 1×/2×/3×,
efekty, suwak muzyki, lektor i język, a także panele, kronikę i zasady.

Aktualizacja 31.12.2026 (start na osadzie + język z linku): po
stuknięciu Graj (misja, wolna gra, endless, kontynuacja zapisu,
restart) kamera pokazuje osadę — kadr ustawia się od razu i
powtarza po ułożeniu layoutu, dopóki gracz nie ruszy kamery;
plansza nie zostaje czarna/pusta przy żywym HUD (repaint po
resize i po odzyskaniu kontekstu canvasu). Link z `?lang=en`
startuje po angielsku jako **Emberdust: Tharune Colony**, link
z `?lang=pl` po polsku jako **Żaropył — Lenno Tharune**; wybór
z linku zapisuje się na urządzeniu.

Aktualizacja 31.12.2026 (kompas, pages19): stuknięcie kompasu
(⌂/Home) pokazuje całą mapę w poprawnym kadrze od razu, także po
obrocie planszy o 45°/90°/… — wcześniej kotwica obrotu przesuwała
policzony kadr i dopiero drugie stuknięcie kadrowało idealnie.
Fit wybiera kąt spośród najbliższej orientacji kardynalnej i ±45°
od niej, więc po obrocie o 180° plansza nie obraca się z powrotem
do północy. Ręczny obrót (⟲⟳, Q/E, skręt palcami) dalej trzyma
punkt świata pod środkiem ekranu.

Aktualizacja 01.01.2027 (pages30, pierwsza minuta): chip celu
ostrzega o kończącej się żywności z ETA i prowadzi do
oranżerii także, gdy gracz nie postawił jeszcze huty (próg
24 / 1,75 min bez huty, 34 / 2,5 min z hutą), a ostrzeżenia
o żywności przebijają wyścig z rywalem. Cel budowy już
zamówiony w wystarczającej liczbie nie uzbraja narzędzia:
chip „w budowie” pokazuje plac budowy, a ★ w docku poleca
następny budynek zamiast drugiej kopii tego samego.

Aktualizacja 02.01.2027 (pages32, gesty): szczypanie i skręt
dwoma palcami nie mają martwych stanów. Podniesienie jednego
palca ze szczypania przechodzi w przesuwanie mapy pozostałym
palcem (bez wyboru obiektu przy puszczeniu), trzeci palec nie
zabija gestu — po podniesieniu jednego z pary szczypanie trwa
dalej na pozostałych dwóch bez skoku kamery. Anulowanie dotyku
przez system i utrata fokusu okna czyszczą gest i timer dymka,
a drugi palec gasi timer długiego dotknięcia pierwszego, więc
dymek nie wyskakuje w środku szczypania.

Aktualizacja 02.01.2027 (pages35, czytelny HUD i cel w alarmie):
etykiety zasobów na telefonie rosną z 8 px do 10,5 px (Alegreya
Sans, naturalna wielkość liter zamiast wersalików), a wartości
z 12,5 px do 15 px; kolumny zasobów mają szerokości dobrane do
najszerszej wartości (poddani najszersi, budulec i hałas węższe),
więc nic nie jest ucinane, wysokość listwy i cele dotykowe 44 px
bez zmian, mapa nie traci miejsca. Podczas alarmu chip celu nadal
ustępuje banerowi, ale pod kompasem pojawia się dyskretny mini-cel
🎯 44×44 px z licznikiem postępu (np. 12/40), gdy cel go zawiera;
stuknięcie rozwija pełny cel na 4 s pod banerem, drugie zwija.
Po alarmie wraca zwykły chip celu. Teksty autosave w menu i pauzie
mówią teraz zgodnie z zachowaniem: co ok. 15 s na telefonie i co
ok. 10 s na komputerze, w wolnej chwili między klatkami, a przy
wyjściu i ważnych decyzjach od razu; format zapisu bez zmian.

Aktualizacja 02.01.2027 (pages36, wyprawy łupieżcze): panel Wojsko
ma skrót „Wyprawy łupieżcze przez wrota (od misji 5)” otwierający
Więcej → Brama; tam adres świata wybiera się jak dla ekspedycji,
rozmiar oddziału przyciskami 2/4/6 (cele 52 px), a jeden przycisk
wysyła oddział. Panel pokazuje obronę, siłę oddziału, szacowany łup,
czas wyprawy i odliczanie powrotu oraz odwetu — na telefonie bez
przewijania mapy.

Aktualizacja 02.01.2027 (pages37, arena bitwy wypraw): po wysyłce
oddziału panel Bramy przewija w kadr arenę innego świata (canvas
na całą szerokość panelu, status bitwy pod nim) i trzy rozkazy
min. 56 px: „🔥 Szturm” (więcej łupu, więcej strat; drugie
stuknięcie wraca do spokojnego natarcia), „↩ Odwrót” (wcześniejszy
powrót, mniej łupu i strat) i „🏰 Wróć do osady” (bitwa toczy się
dalej sama). Po schowaniu areny w panelu Bramy pojawia się
„👁 Oglądaj arenę bitwy”, który wraca do areny i przewija ją
w kadr. Arena nie blokuje mapy ani innych paneli.

Aktualizacja 02.01.2027 (pages38, niespodzianki areny): zdarzenie
ujawnia się na arenie po ok. 3,6 s — status pod canvasem nazywa je
i opisuje skutek, dziennik dostaje ten sam komunikat, a panel Bramy
pokazuje „Niespodzianka areny: …”. Pusty świat rysuje martwą arenę
bez składu i obrońców (szturm zablokowany, odwrót działa), pościg
czerwony pierścień alarmu wokół wrót i odliczanie najazdu w panelu,
burza popiołu smugi na canvasie, jeńcy sylwetki tragarzy przy
składzie, artefakt świecący kryształ. Bez nowych przycisków.

Aktualizacja 02.01.2027 (pages43): pierwszy start bez flagi
`zaropyl-intro-seen-v1` pokazuje pełnoekranową bramkę intro
zamiast menu („Obejrzyj intro z głosem” / „Pomiń intro”,
przełącznik PL/EN); po obejrzeniu albo pominięciu wraca menu
z autosave/decyzją, a przycisk intro w menu stoi tuż pod
wielkim „Graj”. Muzyka gra z plików OGG (menu/baza/bojowy),
suwak i ducking lektora bez zmian.
