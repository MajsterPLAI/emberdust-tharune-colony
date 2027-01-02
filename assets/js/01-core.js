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
if(PERF_MOBILE) dprCap=1.75; /* było 1,5: canvas był rozciągany przez przeglądarkę i cała plansza miękka */
var PERF_STATS={fps:0,drawMs:0,frames:0,lastReport:0,fogBakes:0,fogMs:0};
/* Tryb termiczny telefonu: 0 = pełna jakość, 1 = oszczędzanie.
   Włącza się dopiero przy trwale długim rysowaniu (>14 ms, ta sama
   granica co zejście do ~32 FPS w pętli) i zdejmuje tylko rzeczy
   dekoracyjne: pełnoekranową winietę atmosfery, połowę cząstek
   i połowę odświeżeń HUD. Malowane sprite'y, symulacja i lektor
   bez zmian. Powrót do 0 przy rysowaniu <9 ms (histereza w pętli,
   bez oscylacji); obniżony wcześniej DPR nie wraca w górę. */
var PERF_TIER=0;
/* Ostrość przy zbliżeniu: malowane sprite'y mają 480–640 px, czyli więcej
   niż budynek zajmuje na ekranie telefonu nawet przy dużym zoomie —
   miękkość brała się z wypieków kompozytów ograniczonych do ss=1,5
   niezależnie od zooma (przy zoomie 2,2 potrzeba ss≈3,3). renderSS
   liczy supersampling z zooma i DPR, z sufitem zależnym od kosztu
   warstwy: małe kompozyty (budynek, podwórko, prop) idą wysoko, wielkie
   warstwy całej planszy (klify) ostrożniej, miękkie (terytorium) nisko.
   Kubełek co 0,5, więc szczypanie nie wypieka co klatkę. */
var dprBoost=0, dprBoostBlockedUntil=0;
function renderSS(mobileCap,desktopCap){
  var z=(typeof cam!=='undefined'&&cam&&cam.zoom)||1;
  var cap=PERF_MOBILE?mobileCap:desktopCap;
  return Math.min(cap,Math.max(1,Math.round(z*DPR*2)/2));
}
/* Jakość skalowania: wypieki kompozytów (budynek, prop) zawsze
   'high' — to tam malowany sprite schodzi do rozmiaru ekranu i
   jakość zostaje w bitmapie. Klatka na telefonie 'medium':
   kompozyty są wypiekane w rozdzielczości bliskiej urządzeniu
   (renderSS), więc blit co klatkę jest ~1:1 i 'high' nie dokłada
   ostrości, a kosztuje najwięcej ze wszystkiego w draw()
   (pomiar pages34, duży Endless 390×844: 124→87 ms/klatkę w
   harnessie CPU, diff pikseli medium vs high: 0% powyżej 16/255).
   Desktop bez zmian: klatka też 'high'. */
function sharpCtx(g,perFrame){
  g.imageSmoothingEnabled=true;
  try{ g.imageSmoothingQuality=(perFrame&&PERF_MOBILE)?'medium':'high'; }catch(e){}
}

