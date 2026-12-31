/* Żaropył — moduł JS 1/22: 01-core.js
   nagłówek projektu, stałe planszy, profil wydajności telefonu.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ================= ŻAROPYŁ: Lenno Tharune =================
   Oryginalna ekonomiczna strategia czasu rzeczywistego:
   wczesne średniowiecze w kosmosie — feudalna lenno, rycerze
   i kupcy gwiezdni, tragarze i łańcuchy produkcji.

   Logika (pomysły z otwartych projektów, kod własny):
   - KaM Remake / Widelands: wejście budynku przy drodze, towary
     z priorytetami i rezerwacjami, najbliższy tragarz bierze zlecenie,
     produkcja tylko przy podłączeniu do sieci dróg;
   - projekty izometryczne z GitHuba: sortowanie głębi po widoku
     kamery (obrót o 90°), budynki rysowane w przestrzeni ścian.

   Uniwersalność: SCENARIOS + MODES + DEFS (budynki/koszty/łańcuchy)
   to dane — nowa mapa, surowiec albo tryb to wpis w rejestrze,
   nie nowy kod symulacji.

   Architektura pod przyszły multiplayer (ta wersja: single-player):
   - symulacja deterministyczna: stały tick i seedowany RNG,
   - akcje gracza przez dispatchCommand({playerId, ...}) + dziennik,
   - ownerId na jednostkach/budynkach, snapshotState() serializuje stan. */

var GW = 48, GH = 34; /* duża plansza 48×34 pola: osada na zachodzie, za mgłą wschód i południe do odkrycia */
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var TW = 44, TH = 22, OX = 0, OY = 0, DPR = 1, STAGE_W = 900, STAGE_H = 560;
var DETAIL = 2, dprCap = 2; /* DETAIL: mniej drobnicy na małych ekranach; dprCap spada przy wolnym renderze */
/* Profil telefonu: gra zawiesiła telefon Mar, więc słabszy sprzęt
   dostaje lżejszy render od pierwszej klatki, a nie dopiero po
   serii przycinek: niższy DPR, bez ctx.filter na każdej postaci
   (najdroższa operacja canvasu na mobile), limit 60 FPS. */
var PERF_MOBILE = (window.matchMedia&&matchMedia('(pointer:coarse)').matches)||
  window.innerWidth<=980||(navigator.deviceMemory&&navigator.deviceMemory<=4)||
  (navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||
  (navigator.connection&&navigator.connection.saveData);
if(PERF_MOBILE) dprCap=1.5;
var PERF_STATS={fps:0,drawMs:0,frames:0,lastReport:0,fogBakes:0,fogMs:0};

