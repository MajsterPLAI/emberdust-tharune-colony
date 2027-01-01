# Żaropył — postacie i budowle

Aktualizować przy każdej zmianie jednostek, budynków lub animacji.
Wersja EN: `CHARACTERS_BUILDINGS_EN.md`. Malowane sprite'y i głos
lektora są chronione — animacje dokładają życie nad sprite'ami,
nigdy ich nie zastępują.

## Ludzie
Tragarze noszą ładunki drogami (woda, kłosy, żywność, budulec, surowy
i gotowy żaropył), budowniczy stawia budynki etapami, kasztelan
(bohater) prowadzi wojsko. Wojsko: rycerz, włócznik, łucznik —
szkolone w koszarach za żywność, łańcuch broni wzmacnia szkolenie.
Jednostki z kart odkryć: jeźdźcy popielisk, procarze Talu, strażnicy
wrót, medycy Elowen (efekty na etap, nie osobne sprite'y).

## Portrety postaci
Wszystkie 9 postaci kroniki ma malowane, szczegółowe portrety
(olej/gwasz, wczesne średniowiecze + kosmos, paleta keyartu):
`assets/portrait-auron.webp`, `portrait-kasztelan.webp` (Ser Radomir),
`portrait-odon.webp`, `portrait-lira.webp`, `portrait-tomasz.webp`,
`portrait-elowen.webp`, `portrait-seweryn.webp`, `portrait-kazimir.webp`
i `portrait-talu.webp` (560×672, ok. 50–74 KB). Pokazują się w kartach
postaci kroniki, wydarzeniach fabularnych, decyzjach, briefingu misji
i przy zaznaczeniu kasztelana na mapie (`portraitSVG()` w
`04-data-scenarios.js`, klasa `.charPortrait`). Tożsamość zgodna
z parametrami postaci: kolory strojów, godła i atrybuty (słońce Aurona,
kropla Radomira i Elowen, miecz Odona, moneta Liry, młot Tomasza,
nóż Seweryna, srebrne słońce Kazimira, kryształ Talu). Dawne płaskie
portrety wektorowe zostały zastąpione; sprite'y budynków i ludzików
na mapie oraz głos lektora bez zmian.

## Budynki
Rdzeń 12 narzędzi zawsze dostępny; dodatki odblokowuje kampania
(misja 5 na stałe). Każdy budynek działa tylko przy drodze do składu;
przestój pokazuje ikonę przyczyny i gasi animację pracy.

## Mgła a postacie i budowle
Własne budynki, place budowy i ludzie są zawsze rysowani na jasno
nad mgłą — mgła kryje nieodkryty teren i wrogów (banici i ryjowiec
widoczni tylko w zasięgu wzroku), a odkryty teren przyciemnia poza
wzrokiem. Ludzie i budynki dają wzrok: kasztelan 6, żołnierz 5,
budowniczy 4, tragarz 3,4; budynki 5 (skład 6, wieże 8,5,
obserwatorium 10).

## Animacje
Budowa: fundament → rusztowanie → ściany → dach (nazwa etapu i %),
kurz, iskry młotka, budowniczy przy pracy. Praca: dym z kominów,
iskry huty i kuźni, rosa wieży, fale i fontanna wody, skrzydła młyna,
pyłki oranżerii i pszczoły pasieki, proporce wież, światło okien,
latarnia i kurz przy wejściach. Cząstki deterministyczne z czasu gry,
tylko budynki w kadrze (culling), mniej na telefonie, pauza przy
prefers-reduced-motion.

## Lektor
PL: `narrator-v3-*.mp3` (chronione). EN: `narrator-en-*.mp3` tym samym
głębokim głosem władcy — intro z podkładem (dron, wiatr, bęben),
alarmy i kwestie endless/multiplayer; przełącza język gry.

Aktualizacja 31.12.2026: Zbrojownia pierścienia to budowalny budynek
wyłącznie z karty odkrycia na dany etap (malowany sprite w stylu
kuźni, iskry przy pracy); poza etapem z kartą znika z katalogu.

## Budynki i jednostki światów 11–20 (31.12.2026)

Malowane sprite'y `spr-<typ>.webp`, jak reszta grafik gry.

| Misja | Budynek | Efekt | Jednostka | Rola |
|---|---|---|---|---|
| m11 Cisza lodu | Lodowa cysterna | zapas wody +70, woda | Lodowy zwiadowca | szybki zwiad |
| m12 Kuźnia głębi | Lawowa kuźnia | szkolenie +12% | Lawowy górnik | twardy w zwarciu |
| m13 Morze Rosy | Port łodzi | tragarze +8%, żywność | Żeglarz tragarz | szybki na groblach |
| m14 Pustynia burz | Burzowy młyn | żywność, produkcja | Burzowy jeździec | najszybszy pościg |
| m15 Kopalnie głębin | Kopalnia głębinowa | budulec, budowniczowie | Kopacz głębin | mur w chodniku |
| m16 Miasto Gildii | Bank Gildii | budulec, morale +3 | Kupiec strażnik | broni składów |
| m17 Oblężenie | Twierdza | obrona wież, spowalnia najazdy | Tarczownik | najtwardszy mur |
| m18 Ogrody Talu | Wrota zieleni | morale +5, cisza | Druid zieleni | razi z daleka |
| m19 Wojna frakcji | Arena frakcji | morale +4, szkolenie | Chorąży frakcji | sztandar oddziału |
| m20 Tron światów | Tron światów | morale +6, produkcja | Pogromca ryjowca | obrażenia ×2 |
