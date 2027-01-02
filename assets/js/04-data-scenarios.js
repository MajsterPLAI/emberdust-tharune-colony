/* Żaropył — moduł JS 4/22: 04-data-scenarios.js
   dane: scenariusze, tryby, misje kampanii, postacie i kronika.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- scenariusze i tryby (dane, nie kod) ---------- */
/* plansze: 20 misji kampanii = 20 różnych plansz, każda to inny układ
   skały i popieliska, własny klimat (tint ziemi + flora), nie tylko seed.
   Parametry terenu: elipsa płaskowyżu, wschodnia ostoja (outcrop) z grzędą
   (isthmusY), dodatkowe masywy (extraRock), groble (ridges: [y,x1,x2]
   albo ['v',x,y1,y2]), doliny popieliska (valleys), wąwóz z przełęczą
   (gorgeDX/noGorge), złoża (fields) i bogate złoże (richField).
   lateTools odblokowuje dodatkowe budynki rzemiosła i obrony. */
var SCENARIOS = {
  lenno:  {name:'Płaskowyż Tharune', diff:'Średnia', tint:'rgba(255,190,110,0.05)', flora:'step', addr:'☉ △ ≋ ♜', desc:'Przełęcz, doliny popieliska i drugie złoże na wschodzie. Danina 100.',
           goal:100, water:84, food:36, stone:34, seed:20261230, raidT:150,
           rockCx:11.5, rockCy:10.5, rockRx:11.5, rockRy:9.0, roadEnd:24,
           outcrop:[26.5,17.5,3.6,2.8], isthmusY:16,
           fields:[[27,4.5,2.4],[27.5,10.5,2.2],[20,20.5,2.2],[27,13.5,1.8],[15,1.8,1.9],[24,2.5,1.7]]},
  dolina: {name:'Dolina rosy', diff:'Łatwa', tint:'rgba(64,150,116,0.13)', flora:'rosa', addr:'≋ ❋ ☽ △', desc:'Szeroka skała, złoża blisko drogi i dużo wody na start. Danina 70.',
           goal:70, water:96, food:44, stone:40, seed:31415, raidT:190,
           rockCx:12, rockCy:11, rockRx:12, rockRy:9.5, roadEnd:20, noGorge:true,
           extraRock:[[25.5,11,4.6,5.2]],
           valleys:[[24,19.5,4.2,2.2],[22,2.2,4.6,1.9]],
           fields:[[22,6,2.2],[23,15.5,2.2],[18,3,2.0],[15,20.5,2.0],[27,4,1.8]],
           richField:[28.5,18.5,2.2]},
  solne:  {name:'Popielne równiny', diff:'Średnia', tint:'rgba(246,240,222,0.17)', flora:'sol', addr:'☀ ♨ ≋ ○', desc:'Bogate złoża blisko, ale banici przychodzą wcześniej. Danina 80.',
           goal:80, water:76, food:30, stone:30, seed:77123, raidT:105,
           rockCx:10.5, rockCy:10.5, rockRx:10.0, rockRy:8.2, roadEnd:22,
           outcrop:[25,5.5,3.4,2.6], isthmusY:6,
           fields:[[24,12,2.5],[25,18,2.4],[16,20.5,2.1],[26,8.5,1.9],[13,1.8,1.8]]},
  wyspy:  {name:'Wyspy popielisk', diff:'Średnia', tint:'rgba(52,138,160,0.11)', flora:'wyspy', addr:'≋ ≋ ♆ △', desc:'Skalne wyspy połączone groblami. Drugi skład na wyspie skraca trasy. Danina 90.',
           goal:90, water:84, food:36, stone:36, seed:90210, raidT:150,
           rockCx:10, rockCy:11, rockRx:9, rockRy:8, roadEnd:19, noGorge:true,
           extraRock:[[24,4.5,4.2,3.0],[25,18,4.4,3.2],[27.5,11,3.4,3.6]],
           ridges:[[4,15,24],[17,15,25],[10,19,27]],
           valleys:[[20.5,11,3.2,4.6]],
           fields:[[21,7.5,2.2],[21,14.5,2.2],[28,6.5,1.8],[16,20.5,2.0],[13,1.8,1.8]],
           richField:[29,20,2.0]},
  granica:{name:'Granica seniora', diff:'Trudna', tint:'rgba(92,80,146,0.11)', flora:'granica', addr:'♜ ☉ ⚔ ≋', desc:'Dodatkowe budynki rzemiosła i obrony, danina 140, woda na wagę złota.',
           goal:140, water:68, food:42, stone:44, seed:4451, raidT:175, lateTools:true,
           rockCx:12.5, rockCy:11, rockRx:12.5, rockRy:9.4, roadEnd:26,
           outcrop:[27.5,18,3.4,2.7], isthmusY:17,
           fields:[[28,4,2.2],[28.5,11,2.3],[21,20.8,2.0],[28,7.5,1.7],[17,1.6,1.8],[24,21,1.6]]},
  kanion: {name:'Kanion Seweryna', diff:'Trudna', tint:'rgba(204,72,38,0.13)', flora:'kanion', addr:'△ △ ☾ ♨', desc:'Wąski pas skały między dolinami. Mało miejsca, bogaty wschód, banici blisko. Danina 110.',
           goal:110, water:80, food:34, stone:38, seed:66613, raidT:120,
           rockCx:11, rockCy:10.5, rockRx:11, rockRy:6.2, roadEnd:25, gorgeDX:-3,
           extraRock:[[26.5,10.5,4.4,5.4]],
           outcrop:[27,18.5,3.4,2.6], isthmusY:15,
           valleys:[[16,1.2,7,2.8],[16,21.2,7,2.8]],
           fields:[[28.5,5,2.3],[29,13,2.1],[23,20.5,2.0],[18,19.5,1.8],[18,2.5,1.8]],
           richField:[29.5,18,2.0]},
  forteca:{name:'Twierdza Kazimira', diff:'Bardzo trudna', tint:'rgba(88,94,116,0.15)', flora:'forteca', addr:'♜ ♜ ☉ ⚔', desc:'Wielka skała, skąpe złoża daleko na wschodzie i dodatki obrony. Danina 130.',
           goal:130, water:76, food:40, stone:48, seed:777001, raidT:135, lateTools:true, gorgeDX:2,
           rockCx:13, rockCy:11, rockRx:12.5, rockRy:9.6, roadEnd:27,
           outcrop:[28,4,3.0,2.6], isthmusY:5,
           valleys:[[10,19.5,5,2.4],[22,2.6,4.4,1.9]],
           fields:[[29.5,9.5,2.0],[29.5,15,2.0],[20,21,1.9],[26,20.5,1.8],[15,1.6,1.7]],
           richField:[29.5,19,1.9]},
  krater: {name:'Krater ryjowca', diff:'Bardzo trudna', tint:'rgba(42,34,58,0.17)', flora:'krater', addr:'◉ ≋ ☾ ♨', desc:'Bogate złoże w kraterze popieliska pośrodku skały. Blisko, ale głośno. Danina 120.',
           goal:120, water:92, food:44, stone:42, seed:424242, raidT:160, lateTools:true, noGorge:true,
           rockCx:12, rockCy:11, rockRx:12, rockRy:9.5, roadEnd:21,
           extraRock:[[27.5,11,3.8,6.0]],
           ridges:[[5,19,27],[16,19,27]],
           valleys:[[20.5,11,4.4,4.1]],
           fields:[[20.5,11,2.7],[23.5,8,1.9],[23.5,14,1.9],[28,2.8,1.8],[15,20.5,2.0]],
           richField:[20.5,11,2.1]},
  korona: {name:'Korona Aurona', diff:'Bardzo trudna', tint:'rgba(255,158,48,0.13)', flora:'korona', addr:'☀ ♜ ☉ ♜', desc:'Dwa skalne ramiona korony i korytarz popieliska między nimi. Bogate złoże na samym wschodzie. Danina 150.',
           goal:150, water:72, food:44, stone:52, seed:909090, raidT:130, lateTools:true, noGorge:true,
           rockCx:11, rockCy:11, rockRx:10.5, rockRy:8.6, roadEnd:21,
           extraRock:[[26.5,4,4.2,3.2],[26.5,18.5,4.2,3.0]],
           ridges:[[4,18,24],[17,18,24],['v',24,2,7],['v',24,14,20]],
           valleys:[[19,11,3.6,3.4],[13,20.8,5,2.2]],
           fields:[[20.5,5.5,2.2],[20.5,16.5,2.2],[27.5,11,2.2],[17,2.2,1.8],[17,20.5,1.8]],
           richField:[30,11,1.9]},
  sygnal: {name:'Archipelag sygnału', diff:'Średnia', tint:'rgba(36,178,172,0.13)', flora:'sygnal', addr:'☽ ≋ ◉ ❋', desc:'Pierścień skalnych wysp wokół laguny popieliska. Groble łączą wyspy, złoża leżą w lagunach. Danina 100.',
           goal:100, water:96, food:48, stone:40, seed:112358, raidT:175, noGorge:true,
           rockCx:10.5, rockCy:11, rockRx:9.5, rockRy:8.4, roadEnd:18,
           extraRock:[[22,3.5,3.2,2.4],[27.5,6.5,2.9,2.6],[27.5,15.5,2.9,2.6],[22,19.5,3.2,2.4],[23.5,11.5,2.4,2.2]],
           ridges:[[4,15,21],[18,15,21],[10,16,22],['v',26,5,8],['v',26,13,16]],
           valleys:[[19.5,11,2.8,3.2]],
           fields:[[23,7.5,2.1],[23,15,2.1],[28.5,3,1.7],[28.5,20,1.7],[16,2.2,1.8],[16,20.5,1.8]],
           richField:[29.5,11,2.0]}  ,
  /* ---------- światy misji 11-20 (akty IV-VI): każdy świat ma własną
     planszę, klimat, unikalny budynek i jednostkę (moduły 06/26) ---------- */
  lodowa: {name:'Cisza lodu', diff:'Trudna', tint:'rgba(190,220,240,0.22)', flora:'lodowy', addr:'❄ ≋ ☽ △', desc:'Zamarzająca woda i śnieżne groble. Lodowa cysterna trzyma zapas, gdy mróz ścina wieże rosy. Danina 110.',
           goal:110, water:88, food:40, stone:42, seed:111213, raidT:170, lateTools:true, noGorge:true,
           rockCx:11.5, rockCy:11, rockRx:11, rockRy:9.2, roadEnd:22,
           extraRock:[[26,5,4.0,3.0],[27,17.5,4.2,3.0]],
           ridges:[[5,18,24],[16,18,25]],
           valleys:[[21,11,3.4,4.4]],
           fields:[[24.5,8,2.2],[24.5,14.5,2.2],[17,20.5,2.0],[28.5,3.5,1.8],[15,2,1.8]],
           richField:[29.5,20,2.0]},
  wulkan: {name:'Kuźnia głębi', diff:'Trudna', tint:'rgba(190,64,32,0.18)', flora:'wulkaniczny', addr:'♨ △ ☀ ♜', desc:'Lawowe drogi i gorące złoża. Lawowa kuźnia zamienia żar głębi w tempo szkolenia. Danina 120.',
           goal:120, water:90, food:52, stone:48, seed:121314, raidT:140, lateTools:true, gorgeDX:-2,
           rockCx:11, rockCy:10.5, rockRx:11, rockRy:8.6, roadEnd:24,
           outcrop:[27.5,18,3.6,2.8], isthmusY:16,
           valleys:[[17,2,6,2.6],[20,20.8,5,2.2]],
           fields:[[27,5,2.3],[28,11.5,2.2],[22,20.5,2.0],[18,19,1.8],[15,1.8,1.8]],
           richField:[29.5,18.5,2.0]},
  ocean:  {name:'Morze Rosy', diff:'Średnia', tint:'rgba(38,140,170,0.20)', flora:'wodny', addr:'≋ ♆ ☽ ❋', desc:'Wyspy, przypływy i łodzie tragarzy. Port łodzi skraca trasy między wyspami. Danina 110.',
           goal:110, water:98, food:46, stone:40, seed:131415, raidT:165, lateTools:true, noGorge:true,
           rockCx:10, rockCy:11, rockRx:9.2, rockRy:8.4, roadEnd:19,
           extraRock:[[23.5,4,4.2,3.0],[24.5,18.5,4.4,3.2],[28.5,11,3.2,3.8]],
           ridges:[[4,15,22],[17,15,23],[10,17,26]],
           valleys:[[20,11,3.0,4.2]],
           fields:[[21,7.5,2.2],[21.5,15,2.2],[29,5.5,1.8],[16,20.5,2.0],[13,1.8,1.8]],
           richField:[29.5,19.5,2.0]},
  burza:  {name:'Pustynia burz', diff:'Trudna', tint:'rgba(232,180,90,0.18)', flora:'burza', addr:'☀ ≋ △ ○', desc:'Burze piaskowe przesuwają złoża. Burzowy młyn mieli kłosy wiatrem, który niszczy drogi. Danina 120.',
           goal:120, water:74, food:40, stone:44, seed:141516, raidT:130, lateTools:true,
           rockCx:11, rockCy:11, rockRx:10.6, rockRy:8.8, roadEnd:23,
           outcrop:[26.5,5.5,3.6,2.8], isthmusY:6,
           valleys:[[19,19.5,5,2.4],[22,2.4,4.6,2.0]],
           fields:[[25,12,2.4],[26,18,2.3],[17,20.5,2.0],[27,8.5,1.9],[14,1.8,1.8]],
           richField:[29.5,15,2.0]},
  kopalnie:{name:'Kopalnie głębin', diff:'Trudna', tint:'rgba(70,52,96,0.20)', flora:'kopalnie', addr:'△ ◉ ☾ ♜', desc:'Podziemne chodniki i kryształowe żyły. Kopalnia głębinowa daje budulec spod ziemi. Danina 130.',
           goal:130, water:82, food:44, stone:52, seed:151617, raidT:150, lateTools:true, noGorge:true,
           rockCx:12, rockCy:11, rockRx:12, rockRy:9.4, roadEnd:21,
           extraRock:[[27,6,3.8,3.4],[27,16.5,3.8,3.4]],
           ridges:[[6,19,25],[15,19,25]],
           valleys:[[21.5,11,3.2,3.6]],
           fields:[[24,9,2.2],[24,13.5,2.2],[28.5,11,2.0],[16,20.5,2.0],[15,1.8,1.8]],
           richField:[29.5,20,2.0]},
  miasto: {name:'Miasto Gildii', diff:'Trudna', tint:'rgba(255,170,70,0.15)', flora:'miasto', addr:'✦ ♜ ☉ ≋', desc:'Handel, kontrakty i wyścig z Kazimirem o daninę. Bank Gildii płaci budulcem za porządek w składach. Danina 140.',
           goal:140, water:86, food:48, stone:50, seed:161718, raidT:155, lateTools:true, gorgeDX:1,
           rockCx:12.5, rockCy:11, rockRx:12.4, rockRy:9.4, roadEnd:25,
           outcrop:[28,17.5,3.4,2.7], isthmusY:16,
           valleys:[[11,20,5,2.2],[23,2.4,4.4,1.9]],
           fields:[[28.5,5,2.2],[29,11,2.2],[21,20.8,2.0],[17,1.6,1.8],[25,20.5,1.7]],
           richField:[29.5,19,1.9]},
  oblezenie:{name:'Oblężenie twierdzy', diff:'Bardzo trudna', tint:'rgba(88,94,116,0.18)', flora:'forteca', addr:'♜ ⚔ ☉ △', desc:'Seweryn oblega twierdzę falami banitów. Twierdza z tarczownikami trzyma przełęcz. Danina 130.',
           goal:130, water:80, food:46, stone:56, seed:171819, raidT:105, lateTools:true, gorgeDX:-1,
           rockCx:12, rockCy:11, rockRx:12, rockRy:9.2, roadEnd:24,
           outcrop:[27.5,4.5,3.2,2.6], isthmusY:5,
           valleys:[[16,20.5,6,2.4],[21,2,4.6,2.0]],
           fields:[[28,10,2.2],[28.5,15.5,2.1],[20,20.8,1.9],[15,1.6,1.8],[26,20.5,1.7]],
           richField:[29.5,19,1.9]},
  ogrody: {name:'Ogrody Talu', diff:'Średnia', tint:'rgba(64,150,80,0.20)', flora:'zielony', addr:'❋ ≋ ◉ ☽', desc:'Zielony świat za wrotami zieleni. Druidzi Talu uczą ciszy, a ogrody karmią lenno. Danina 120.',
           goal:120, water:96, food:52, stone:42, seed:181920, raidT:180, lateTools:true, noGorge:true,
           rockCx:11.5, rockCy:11, rockRx:11.4, rockRy:9.4, roadEnd:21,
           extraRock:[[26,11,4.6,5.6]],
           ridges:[[5,18,25],[16,18,25]],
           valleys:[[20.5,11,3.0,3.8]],
           fields:[[23.5,7,2.2],[23.5,15,2.2],[28.5,3.5,1.8],[16,20.5,2.0],[15,1.8,1.8]],
           richField:[29.5,19,2.0]},
  frakcje:{name:'Wojna frakcji', diff:'Bardzo trudna', tint:'rgba(150,60,90,0.16)', flora:'frakcje', addr:'⚔ ♜ ✦ ◉', desc:'Senior, Gildia, Lud i Talu żądają wyboru strony. Arena frakcji rozstrzyga spory bez wojny domowej. Danina 150.',
           goal:150, water:92, food:56, stone:52, seed:191920, raidT:120, lateTools:true, gorgeDX:2,
           rockCx:12, rockCy:11, rockRx:12, rockRy:9.4, roadEnd:26,
           outcrop:[28,18,3.4,2.7], isthmusY:17,
           valleys:[[12,2,5,2.2],[22,20.5,5,2.2]],
           fields:[[28.5,4.5,2.2],[29,11,2.2],[21,20.8,2.0],[17,1.6,1.8],[25,20.5,1.7]],
           richField:[29.5,19,1.9]},
  tron:   {name:'Tron światów', diff:'Bardzo trudna', tint:'rgba(255,170,80,0.14)', flora:'zlaczone', addr:'☀ ❄ ♨ ❋', desc:'Finał: wszystkie światy pod jednym sztandarem i wielki ryjowiec pod tronem. Danina 170.',
           goal:170, water:104, food:62, stone:60, seed:202122, raidT:115, lateTools:true, noGorge:true,
           rockCx:11.5, rockCy:11, rockRx:11.6, rockRy:9.6, roadEnd:22,
           extraRock:[[26.5,4,4.2,3.0],[26.5,18.5,4.2,3.0],[28.5,11,3.0,3.4]],
           ridges:[[4,18,24],[17,18,24],[10,19,27]],
           valleys:[[20,11,3.2,3.6]],
           fields:[[23.5,6.5,2.3],[23.5,15.5,2.3],[29,3,1.8],[16,20.5,2.0],[15,1.8,1.8]],
           richField:[29.5,20,2.0]}
};
var MODES = {
  spokojny:{name:'Spokojny rozwój', desc:'bez banitów, ryjowiec śpi głębiej', raids:false, noiseMul:0.65, goalMul:1},
  standard:{name:'Standard', desc:'banici i ryjowiec jak zwykle', raids:true, noiseMul:1, goalMul:1},
  wyzwanie:{name:'Wyzwanie', desc:'banici wcześniej, hałas ×1,2; w wolnej grze danina +20%', raids:true, noiseMul:1.2, goalMul:1.2, raidMul:0.65}
};
var chosenScenario='lenno', chosenMode='standard', chosenOpponent='none';
var chosenMission=null, chosenMissionIdx=0, startTab='campaign';
var OPPONENTS={
  none:  {name:'Solo', desc:'tylko ty, senior i ryjowiec'},
  ai:    {name:'Komputer adaptacyjny', desc:'rywal-lennik uczy się twojego stylu i skaluje trudność'},
  hotseat:{name:'2 graczy (hot-seat)', desc:'gracz 2 gra rywalem: przyciski albo klawisze , . /'}
};

/* ---------- kampania: misje, cele, gwiazdki, odblokowane plansze ----------
   Każda misja to plansza + tryb + opowieść + cele główne (bez nich danina
   nie kończy misji) i dwa cele dodatkowe na gwiazdki. Ukończenie misji
   odblokowuje następną misję i jej planszę w wolnej grze. Postęp zapisuje
   się na tym urządzeniu, tak jak autosave gry. */
var CAMPAIGN=[
 {id:'m1',req:[],act:'Akt I',map:'lenno',mode:'spokojny',opp:'none',goal:40,who:'auron',title:'Nadanie lenna',
  brief:'Auron Vey nadaje ci płaskowyż Tharune: „Skała, popieliska i ludzie, którzy chcą pić. Przywieź mi pierwszą daninę, a lenno będzie twoje.” Banici jeszcze śpią — naucz się obiegu: huta, droga, tragarze, skład.',
  epi:'Pierwsza danina przyjęta. Lira Voss zamyka księgę i po raz pierwszy pisze twoje imię bez wahania.',
  obj:[['spice',40,'Zgromadź daninę: 40 żaropyłu w składzie'],
       ['build','refinery',1,'Zbuduj hutę żaropyłu przy drodze'],
       ['build','greenhouse',1,'Zbuduj oranżerię: żywność dla poddanych']],
  opt:[['time',420,'Ukończ misję w 7 minut'],
       ['build','house',2,'Rozbuduj osadę: 2 chaty poddanych']]},
 {id:'m2',req:['m1'],act:'Akt I',map:'dolina',mode:'spokojny',opp:'none',goal:50,who:'elowen',title:'Dolina rosy',
  brief:'Matka Elowen prowadzi cię do doliny, gdzie rosa zbiera się sama: „Tu lenno rośnie jak ogród, kasztelanie. Ale ogród też trzeba podlewać — i nie budzić tego, co śpi pod popiołem.” Złoże żaropyłu leży przy końcu wschodniej drogi; oranżerię postaw, zanim nowe chaty zwiększą zużycie żywności.',
  epi:'Dolina kwitnie, cysterny pełne, a ryjowiec nawet nie drgnął. Elowen dopisuje rozdział o kasztelanie-ogrodniku.',
  obj:[['spice',50,'Zgromadź daninę: 50 żaropyłu'],
       ['build','cistern',1,'Zbuduj cysternę: zapas wody na budowę'],
       ['build','greenhouse',1,'Zbuduj oranżerię: żywność przed nowymi chatami'],
       ['build','house',2,'Osiedl ludzi: 2 chaty poddanych']],
  opt:[['quiet',45,'Cisza: hałas nigdy nie przekroczy 45%'],
       ['food',55,'Pełne spichlerze: 55 żywności w zapasie']]},
 {id:'m3',req:['m2'],act:'Akt I',map:'solne',mode:'standard',opp:'none',goal:80,who:'lira',title:'Popielne równiny',
  brief:'Lira Voss wskazuje równiny usłane żaropyłem: „Bogactwo leży na wierzchu, kasztelanie. Problem w tym, że Seweryn też to widzi.” Złoża są blisko, banici jeszcze bliżej.',
  epi:'Równiny oddały daninę, a banici odeszli z pustymi rękami. Gildia płaci złotem gwiezdnym.',
  obj:[['spice',80,'Zgromadź daninę: 80 żaropyłu'],
       ['build','bakery',1,'Zbuduj piekarnię: kłosy w podwójną żywność'],
       ['build','quarry',1,'Zbuduj kamieniołom: budulec na rozbudowę']],
  opt:[['time',780,'Ukończ misję w 13 minut'],
       ['noStolen',0,'Nic nie ukradziono: żaden banita nie wyniósł łupu']]},
 {id:'m4',req:['m3'],act:'Akt II',map:'wyspy',mode:'standard',opp:'none',goal:90,who:'tomasz',title:'Wyspy popielisk',
  brief:'Brama Popielisk otwiera się po raz pierwszy na inny świat: Morze Rosy zalewa wyspy mgłą i turkusem, a jego karta odkrycia czeka w panelu Bramy. Tomasz z Ciosu mierzy groble między wyspami: „Każda wyspa to osobne lenno, kasztelanie. Postaw drugi skład na wschodniej wyspie, a tragarze przestaną tracić dzień na marsz.”',
  epi:'Groble tętnią życiem, a wschodnia wyspa ma własny skład. Tomasz wbija ostatni palik i uśmiecha się pod wąsem.',
  obj:[['spice',90,'Zgromadź daninę: 90 żaropyłu'],
       ['build','warehouse',2,'Postaw drugi skład kupiecki na wyspie'],
       ['build','tower',1,'Zbuduj wieżę rycerza nad groblą']],
  opt:[['roads',55,'Sieć dróg: co najmniej 55 pól drogi'],
       ['porters',8,'Zespół tragarzy: co najmniej 8 ludzi do noszenia']]},
 {id:'m5',req:['m3'],act:'Akt II',map:'granica',mode:'standard',opp:'none',goal:120,who:'auron',title:'Granica seniora',
  brief:'Głos Aurona wraca z orbity: „Na granicy moich ziem zbudujesz więcej niż lenno — zbudujesz warsztaty i obronę godną seniora.” Ta misja odblokowuje dodatkowe budynki rzemiosła i obrony na stałe — zostaną z tobą w każdej kolejnej misji i w wolnej grze.',
  epi:'Granica stoi: warsztaty dymią, baszty patrzą na popieliska. Senior milczy — a to u niego pochwała.',
  obj:[['spice',120,'Zgromadź daninę: 120 żaropyłu'],
       ['build','house',3,'Miasteczko: 3 chaty poddanych'],
       ['build','barracks',1,'Zbuduj koszary: garnizon granicy']],
  opt:[['time',1200,'Ukończ misję w 20 minut'],
       ['quiet',85,'Spokojna granica: hałas poniżej 85%']]},
 {id:'m6',req:['m4','m5'],act:'Akt II',map:'kanion',mode:'standard',opp:'none',goal:110,who:'seweryn',title:'Kanion Seweryna',
  brief:'Kanion jest wąski, a Czarny Seweryn zna w nim każdy kamień. „Twoje składy, moja danina” — śmieje się z popielisk. Odpowiesz wieżami, garnizonem i szybką daniną.',
  epi:'Seweryn cofa się w głąb popielisk. Kanion należy do ciebie, a przełęcz strzeże dwóch wież.',
  obj:[['spice',110,'Zgromadź daninę: 110 żaropyłu'],
       ['build','tower',2,'Obstaw kanion: 2 wieże rycerza'],
       ['soldiers',3,'Wystaw garnizon: co najmniej 3 żołnierzy']],
  opt:[['raiders',4,'Powal co najmniej 4 banitów'],
       ['noStolen',0,'Nic nie ukradziono: składy nietknięte']]},
 {id:'m7',req:['m6'],act:'Akt III',map:'forteca',mode:'standard',opp:'ai',goal:120,who:'kazimir',title:'Twierdza Kazimira',
  brief:'Baron Kazimir zakłada własne lenno za wschodnimi popieliskami i ściga się z tobą o daninę. Złoża są daleko, ale twierdza z basztami i garnizonem wytrzyma wszystko.',
  epi:'Kazimir dostarcza daninę drugi. Jego list jest krótki i bardzo uprzejmy — co znaczy, że jest wściekły.',
  obj:[['spice',120,'Zgromadź daninę przed Kazimirem: 120 żaropyłu'],
       ['soldiers',6,'Silny garnizon: co najmniej 6 żołnierzy (dwoje koszar)'],
       ['build','tower',3,'Twierdza: 3 wieże rycerza']],
  opt:[['noEaten',0,'Nikt nie zginął: ryjowiec nie pożarł żadnego tragarza'],
       ['raiders',6,'Powal co najmniej 6 banitów']]},
 {id:'m8',req:['m6'],act:'Akt III',map:'krater',mode:'standard',opp:'none',goal:120,who:'elowen',title:'Krater ryjowca',
  brief:'W kraterze żaropył leży tak gęsto, że świeci nocą. Matka Elowen ostrzega: „To nie złoże, kasztelanie. To spiżarnia ryjowca. Bierz szybko i cicho — albo nie bierz wcale.”',
  epi:'Krater oddał daninę, a bestia spała dalej. Elowen gasi lampę kroniki i szepcze: „Cisza to też broń.” A pod popiołem coś powtarza rytm twoich wież — jakby odpowiadało.',
  obj:[['spice',120,'Zgromadź daninę: 120 żaropyłu'],
       ['build','cistern',2,'Zapas na oblężenie: 2 cysterny'],
       ['build','house',3,'Osada nad kraterem: 3 chaty poddanych']],
  opt:[['quiet',70,'Cisza w kraterze: hałas nigdy nie przekroczy 70%'],
       ['noEaten',0,'Nikt nie zginął: żaden tragarz pożarty']]},
 {id:'m9',req:['m7','m8'],act:'Akt III',map:'korona',mode:'wyzwanie',opp:'ai',goal:150,who:'auron',title:'Ostatnia danina',
  brief:'Światy łączą się w jedno lenno: dorobek dawnych misji — zapasy, tragarze i budynki — przechodzi pod jeden sztandar, a ziemia Korony nosi barwy wszystkich światów naraz. Finał na Koronie Aurona: dwa skalne ramiona i korytarz popieliska między nimi, a najbogatsze złoże na samym wschodzie. Auron żąda daniny większej niż kiedykolwiek, Kazimir ściga się o nią z tobą, a banici idą wcześniej niż zwykle. Wszystko, czego nauczyłeś się na Tharune, przyda się teraz naraz.',
  epi:'„Radomirze, kasztelanie Tharune. Danina przyjęta. Lenno jest twoje — na zawsze.” Kronika zamyka się, a pod popiołem ryjowiec śpi dalej.',
  obj:[['spice',150,'Zgromadź ostatnią daninę: 150 żaropyłu'],
       ['build','warehouse',2,'Dwa składy kupieckie na ramionach korony'],
       ['soldiers',6,'Garnizon finału: co najmniej 6 żołnierzy (dwoje koszar)']],
  opt:[['time',1500,'Ukończ finał w 25 minut'],
       ['noStolen',0,'Nic nie ukradziono: składy nietknięte do końca']]},
 {id:'m10',req:['m9'],act:'Akt III',map:'sygnal',mode:'standard',opp:'none',goal:100,who:'talu',title:'Samotny sygnał',
  brief:'Po daninie senior milknie, a na orbicie zostaje jeden statek osadników z kończącą się wodą i żywnością. Jesteś sam na archipelagu sygnału, pierścieniu wysp wokół laguny popieliska — i nie całkiem sam: spod popiołu odpowiada echo, które powtarza rytm twoich wież rosy. Naucz się rozmawiać z Talu eksperymentami, zgromadź zapasy i uratuj kolonię.',
  epi:'Statek osadników dostaje wodę, żywność i żaropył na drogę. A z popielisk płynie ostatni sygnał, już nie echo, lecz zdanie: „Słyszę cię. Do zobaczenia, kasztelanie.” Kolonia uratowana — przez samotnego człowieka i obcego sojusznika.',
  obj:[['build','wind',3,'Eksperyment I — nasłuch: 3 wieże rosy jako uszy lenna'],
       ['build','warehouse',2,'Eksperyment II — odpowiedź: drugi skład jako latarnia sygnału'],
       ['food',40,'Zapasy dla kolonii: 40 żywności w składach'],
       ['spice',100,'Ratunek kolonii: 100 żaropyłu na drogę statku']],
  opt:[['quiet',70,'Delikatna rozmowa: hałas nigdy nie przekroczy 70%'],
       ['noEaten',0,'Nikt nie zginął: żaden tragarz pożarty']],
  ally:[
   {obj:0,effect:'reveal',title:'Pierwsze echo',
    text:'Wieże rosy nucą na wietrze — i popielisko odpowiada tym samym rytmem, tylko wolniej. To nie ryjowiec. To ktoś, kto słucha. Talu pokazuje ci, gdzie żaropył leży najgęściej: złoże podświetla się na mapie.'},
   {obj:1,effect:'calm',title:'Wspólne słowa',
    text:'Drugi skład świeci jak latarnia, a echo wraca już nie rytmem, lecz tonami: woda, cisza, dom. Talu uczy twoich ludzi pieśni ciszy — hałas na popielisku rośnie odtąd wyraźnie wolniej.'},
   {obj:2,title:'Obietnica',
    text:'„Jedzenie dla waszych. Woda dla waszych. My pomożemy nieść.” Talu rozumie już, po co gromadzisz zapasy. Została tylko danina ratunkowa dla statku osadników.'}
  ]} ,
 /* ---------- akty IV-VI: światy za bramą, zagadki i unikalne
    budynki/jednostki każdego świata (moduł 26) ---------- */
 {id:'m11',req:['m10'],act:'Akt IV',map:'lodowa',mode:'standard',opp:'none',goal:110,who:'elowen',title:'Cisza lodu',
  brief:'Brama otwiera adres, którego nie ma w kronice: świat, gdzie woda zamarza w wieżach rosy, a popielisko śpi pod śniegiem. Elowen szepcze: „Lód pamięta każdy krok, kasztelanie. Zbuduj lodową cysternę, wyszkol lodowych zwiadowców i rozwiąż zagadkę glyphów wrót w panelu Więcej → Brama.” Mróz co jakiś czas ścina zapasy wody — cysterna go powstrzymuje.',
  epi:'Lód oddał daninę, a zwiadowcy wrócili z mapą zamarzniętych złóż. Pod śniegiem coś oddycha wolniej niż ryjowiec.',
  obj:[['spice',110,'Zgromadź daninę: 110 żaropyłu'],
       ['build','icecistern',1,'Zbuduj lodową cysternę przeciw mrozowi'],
       ['unit','frostscout',2,'Wyszkol 2 lodowych zwiadowców (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę glyphów wrót (panel Więcej → Brama)']],
  opt:[['quiet',70,'Cisza lodu: hałas nigdy nie przekroczy 70%'],
       ['time',1500,'Ukończ misję w 25 minut']]},
 {id:'m12',req:['m10'],act:'Akt IV',map:'wulkan',mode:'standard',opp:'none',goal:120,who:'tomasz',title:'Kuźnia głębi',
  brief:'Drugi adres prowadzi w żar: lawowe drogi, gorące złoża i ziemia, która drży głośniej niż popielisko. Tomasz ociera pot: „Lawowa kuźnia, kasztelanie, i lawowi górnicy do niej. A zawory lawy ustawisz zagadką w panelu Bramy — pomyłka kosztuje hałas.” Wstrząsy co jakiś czas dokładają budulca i hałasu; kuźnia je ujarzmia.',
  epi:'Kuźnia głębi płonie równym ogniem, a danina płynie jak lawa: powoli i nie do zatrzymania.',
  obj:[['spice',120,'Zgromadź daninę: 120 żaropyłu'],
       ['build','lavaforge',1,'Zbuduj lawową kuźnię'],
       ['unit','lavaminer',2,'Wyszkol 2 lawowych górników (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę zaworów lawy (panel Więcej → Brama)']],
  opt:[['raiders',4,'Powal co najmniej 4 banitów'],
       ['noEaten',0,'Nikt nie zginął: żaden tragarz pożarty']]},
 {id:'m13',req:['m11','m12'],act:'Akt IV',map:'ocean',mode:'standard',opp:'none',goal:110,who:'lira',title:'Morze Rosy',
  brief:'Lód i ogień nauczyły cię adresów, więc brama pokazuje Morze Rosy: wyspy, przypływy i tragarzy, którzy wolą łodzie od grobli. Lira liczy: „Port łodzi i żeglarze, kasztelanie. A bezpieczną trasę przez przypływ wyznaczy zagadka mapy pływów.” Przypływ co jakiś czas przynosi wodę i żywność — port łapie go w całości.',
  epi:'Łodzie tragarzy kołyszą się przy porcie, a danina dopłynęła sucha. Morze Rosy zna już twoje imię.',
  obj:[['spice',110,'Zgromadź daninę: 110 żaropyłu'],
       ['build','boatport',1,'Zbuduj port łodzi tragarzy'],
       ['unit','sailor',2,'Wyszkol 2 żeglarzy tragarzy (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę mapy pływów (panel Więcej → Brama)']],
  opt:[['roads',60,'Sieć dróg i grobli: co najmniej 60 pól drogi'],
       ['food',50,'Pełne spichlerze: 50 żywności w zapasie']]},
 {id:'m14',req:['m13'],act:'Akt V',map:'burza',mode:'standard',opp:'none',goal:120,who:'seweryn',title:'Pustynia burz',
  brief:'Na pustyni burz złoża wędrują z wiatrem, a Seweryn śmieje się z wydm: „Twoje drogi, mój piasek!” Burzowy młyn mieli kłosy tym samym wiatrem, burzowi jeźdźcy ścigają banitów przez burzę, a zagadka karawany wskaże ukrytą żyłę żaropyłu. Burze co jakiś czas zasypują zapasy — młyn zamienia je w żywność.',
  epi:'Burza przeszła, młyn mieli dalej, a karawana znalazła żyłę, której nie było na żadnej mapie.',
  obj:[['spice',120,'Zgromadź daninę: 120 żaropyłu'],
       ['build','stormmill',1,'Zbuduj burzowy młyn'],
       ['unit','stormrider',2,'Wyszkol 2 burzowych jeźdźców (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę drogi karawany (panel Więcej → Brama)']],
  opt:[['noStolen',0,'Nic nie ukradziono: składy nietknięte'],
       ['time',1500,'Ukończ misję w 25 minut']]},
 {id:'m15',req:['m13'],act:'Akt V',map:'kopalnie',mode:'standard',opp:'none',goal:130,who:'tomasz',title:'Kopalnie głębin',
  brief:'Pod kryształowymi wzgórzami ciągną się chodniki starsze niż lenno. Tomasz stuka w skałę: „Kopalnia głębinowa da budulec bez kamieniołomu, a kopacze z lampami zejdą tam, gdzie tragarz nie dojdzie. Tylko stemple chodnika ustaw zagadką — zły układ i strop siada.” Zawały co jakiś czas grożą zapasom; kopalnia je uprzedza.',
  epi:'Chodniki trzymają, kryształy świecą w wózkach, a danina wyjechała z głębi na powierzchnię.',
  obj:[['spice',130,'Zgromadź daninę: 130 żaropyłu'],
       ['build','deepmine',1,'Zbuduj kopalnię głębinową'],
       ['unit','digger',2,'Wyszkol 2 kopaczy głębin (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę stempli chodnika (panel Więcej → Brama)']],
  opt:[['quiet',75,'Cisza w głębi: hałas nigdy nie przekroczy 75%'],
       ['porters',10,'Zespół tragarzy: co najmniej 10 ludzi do noszenia']]},
 {id:'m16',req:['m14','m15'],act:'Akt V',map:'miasto',mode:'standard',opp:'ai',goal:140,who:'lira',title:'Miasto Gildii',
  brief:'Gildia buduje miasto na skrzyżowaniu adresów i zaprasza dwóch kasztelanów: ciebie i Kazimira. Lira otwiera księgę: „Bank Gildii, kupcy strażnicy i szyfr kroniki, kasztelanie. Kto pierwszy zgromadzi daninę, ten pisze cennik miasta.” Kontrakty co jakiś czas płacą budulcem — bank je mnoży.',
  epi:'Cennik miasta pisze twoja ręka. Kazimir płaci za nocleg w karczmie, którą sam chciał kupić.',
  obj:[['spice',140,'Zgromadź daninę przed Kazimirem: 140 żaropyłu'],
       ['build','guildbank',1,'Zbuduj bank Gildii'],
       ['unit','merchant',2,'Wyszkol 2 kupców strażników (koszary)'],
       ['puzzle',1,'Rozwiąż szyfr kroniki Gildii (panel Więcej → Brama)']],
  opt:[['food',60,'Miejskie spichlerze: 60 żywności w zapasie'],
       ['noStolen',0,'Nic nie ukradziono: bank i składy nietknięte']]},
 {id:'m17',req:['m16'],act:'Akt VI',map:'oblezenie',mode:'wyzwanie',opp:'none',goal:130,who:'odon',title:'Oblężenie twierdzy',
  brief:'Seweryn zebrał wszystkie bandy popielisk i oblega twierdzę na przełęczy. Odon zapina pas: „Twierdza, tarczownicy i sygnały oblężenia z zagadki, kasztelanie. Banici idą wcześniej i częściej — danina musi wyjść pod osłoną murów.” Fale oblężenia co jakiś czas uderzają w składy; twierdza je łamie.',
  epi:'Oblężenie złamane, przełęcz wolna, a Seweryn cofa się z ostatnim sztandarem. Twierdza stoi.',
  obj:[['spice',130,'Zgromadź daninę pod oblężeniem: 130 żaropyłu'],
       ['build','keep',1,'Zbuduj twierdzę na przełęczy'],
       ['unit','shieldbearer',3,'Wyszkol 3 tarczowników (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę sygnałów oblężenia (panel Więcej → Brama)']],
  opt:[['raiders',8,'Powal co najmniej 8 banitów'],
       ['soldiers',6,'Silny garnizon: co najmniej 6 żołnierzy']]},
 {id:'m18',req:['m16'],act:'Akt VI',map:'ogrody',mode:'standard',opp:'none',goal:120,who:'talu',title:'Ogrody Talu',
  brief:'Wrota zieleni otwierają się tylko dla tych, którzy nauczyli się słuchać. Za nimi Ogrody Talu: żywność rośnie sama, a cisza ma smak rosy. Talu odpowiada tonami: wrota zieleni, druidzi i zagadka tonów ogrodu czekają. Zapach ogrodów co jakiś czas budzi ryjowca — druidzi go usypiają.',
  epi:'Ogrody oddały daninę i nasiona na drogę. Talu żegna cię zdaniem, nie echem: „Rośnij, kasztelanie.”',
  obj:[['spice',120,'Zgromadź daninę: 120 żaropyłu'],
       ['build','greengate',1,'Zbuduj wrota zieleni'],
       ['unit','druid',2,'Wyszkol 2 druidów zieleni (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę tonów ogrodu (panel Więcej → Brama)']],
  opt:[['quiet',65,'Ogrodowa cisza: hałas nigdy nie przekroczy 65%'],
       ['noEaten',0,'Nikt nie zginął: żaden tragarz pożarty']]},
 {id:'m19',req:['m17','m18'],act:'Akt VI',map:'frakcje',mode:'wyzwanie',opp:'ai',goal:150,who:'kazimir',title:'Wojna frakcji',
  brief:'Senior, Gildia, Lud i Talu żądają, byś wybrał stronę, a Kazimir już wybrał swoją. Arena frakcji rozstrzygnie spór chorążymi i daniną, nie wojną domową. Zagadka sztandarów w panelu Bramy ustawi twoje barwy — reputacja z całej kampanii zdecyduje, kto stanie za tobą.',
  epi:'Sztandary frakcji wiszą obok siebie, nie naprzeciw. Kazimir składa broń i po raz pierwszy kłania się bez ironii.',
  obj:[['spice',150,'Zgromadź daninę przed Kazimirem: 150 żaropyłu'],
       ['build','arena',1,'Zbuduj arenę frakcji'],
       ['unit','standardbearer',2,'Wyszkol 2 chorążych frakcji (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę sztandarów (panel Więcej → Brama)']],
  opt:[['soldiers',6,'Garnizon frakcji: co najmniej 6 żołnierzy'],
       ['noStolen',0,'Nic nie ukradziono: składy nietknięte']]},
 {id:'m20',req:['m19'],act:'Finał światów',map:'tron',mode:'wyzwanie',opp:'ai',goal:170,who:'auron',title:'Tron światów',
  brief:'Wszystkie adresy prowadzą w jedno miejsce: tron światów nad gniazdem wielkiego ryjowca. Auron mówi po raz ostatni: „Lód, ogień, morze, burza, głębia, miasto, twierdza i ogród — przyprowadź je wszystkie, kasztelanie. Postaw tron, wyszkol pogromców ryjowca i rozwiąż zagadkę czterech glyphów. Danina, jakiej nie widziała kronika.” Wstrząsy wielkiego ryjowca co jakiś czas budzą popielisko — tron i pogromcy go uspokoją.',
  epi:'Wielki ryjowiec zasypia pod tronem światów, a cztery kryształy świecą jednym światłem. Kronika Elowen kończy się zdaniem: „Lenno Tharune stało się domem światów.”',
  obj:[['spice',170,'Zgromadź daninę światów: 170 żaropyłu'],
       ['build','worldthrone',1,'Postaw tron światów'],
       ['unit','slayer',3,'Wyszkol 3 pogromców ryjowca (koszary)'],
       ['puzzle',1,'Rozwiąż zagadkę czterech glyphów (panel Więcej → Brama)']],
  opt:[['time',1800,'Ukończ finał światów w 30 minut'],
       ['noEaten',0,'Nikt nie zginął: żaden tragarz pożarty']]}

];
var CAMP_KEY='zaropyl-campaign-v1';
function campLoad(){
  try{
    var d=JSON.parse(localStorage.getItem(CAMP_KEY)||'null');
    if(d&&typeof d==='object') return {done:d.done||{},stars:d.stars||{},
      decisions:d.decisions||{},rep:d.rep||{senior:0,gildia:0,lud:0,talu:0},
      /* oczekująca decyzja (modal wydarzenia albo ekran końca misji):
         przeładowanie strony wraca do tego samego wyboru; stare
         zapisy bez tego pola migrują z null */
      pendingDecision:(d.pendingDecision&&typeof d.pendingDecision==='object'&&
        d.pendingDecision.key)?d.pendingDecision:null};
  }catch(e){}
  return {done:{},stars:{},decisions:{},rep:{senior:0,gildia:0,lud:0,talu:0},
    pendingDecision:null};
}
var CAMP=campLoad();
function campSave(){ try{ localStorage.setItem(CAMP_KEY,JSON.stringify(CAMP)); }catch(e){} }
function missionUnlocked(i){
  var req=CAMPAIGN[i].req||[];
  return req.every(function(id){ return !!CAMP.done[id]; });
}
function missionLockReason(i){
  var missing=(CAMPAIGN[i].req||[]).filter(function(id){ return !CAMP.done[id]; });
  if(!missing.length) return '';
  return 'ukończ najpierw: '+missing.map(function(id){
    var m=missionById(id); return '„'+(m?m.title:id)+'”';
  }).join(' i ');
}
function availableMissions(){
  return CAMPAIGN.map(function(m,i){return i;})
    .filter(function(i){ return missionUnlocked(i)&&!CAMP.done[CAMPAIGN[i].id]; });
}
function mapUnlocked(mapId){
  for(var i=0;i<CAMPAIGN.length;i++)
    if(CAMPAIGN[i].map===mapId&&missionUnlocked(i)) return true;
  return false;
}
function mapUnlockMission(mapId){
  for(var i=0;i<CAMPAIGN.length;i++) if(CAMPAIGN[i].map===mapId) return i;
  return 0;
}
function missionById(id){
  for(var i=0;i<CAMPAIGN.length;i++) if(CAMPAIGN[i].id===id) return CAMPAIGN[i];
  return null;
}
function starsText(n){
  /* pusta gwiazdka to ☆, nie przygaszona ★: czytnik ekranu i test
     tekstowy widzą wtedy prawdziwe 2/3, a nie „★★★” */
  var s='<span role="img" aria-label="'+n+' z 3 gwiazdek">';
  for(var i=0;i<3;i++) s+=i<n?'★':'<span class="off" aria-hidden="true">☆</span>';
  return s+'</span>';
}
/* cele misji: wartość bieżąca, zaliczenie i opis postępu.
   Cele zwykłe zaliczają się na stałe (S.missionDone), ograniczenia
   (czas, cisza, brak strat) ocenia się na bieżąco i na końcu misji. */
function objParts(o){
  if(o[0]==='build'||o[0]==='unit')
    return {kind:o[0],type:o[1],n:o[2],txt:o[3]};
  return {kind:o[0],n:o[1],txt:o[2]};
}
function objValue(p){
  switch(p.kind){
    case 'spice': return S.spice;
    case 'build': return buildingsOf(p.type).length;
    case 'unit': return S.soldiers.filter(function(x){return x.type===p.type;}).length;
    case 'puzzle': return (S.puzzle&&S.puzzle.solved)?1:0;
    case 'soldiers': return S.soldiers.length;
    case 'porters': return S.porters.length;
    case 'people': return peopleCount();
    case 'food': return Math.floor(S.food);
    case 'water': return Math.floor(S.water);
    case 'raiders': return S.stats.raidersStopped;
    case 'raids': return S.stats.raids;
    case 'roads': return Object.keys(S.roads).length;
  }
  return 0;
}
function objIsConstraint(p){
  return p.kind==='time'||p.kind==='quiet'||p.kind==='noEaten'||p.kind==='noStolen';
}
function objDoneNow(p){
  if(p.kind==='time') return S.t<=p.n;
  if(p.kind==='quiet') return (S.maxNoise||0)<p.n;
  if(p.kind==='noEaten') return S.stats.eaten===0;
  if(p.kind==='noStolen') return S.stats.stolen===0;
  if(p.kind==='spice') return S.spice>=(S.goal||p.n); /* cel efektywny po decyzjach */
  return objValue(p)>=p.n;
}
function objState(mission,idx,p){
  /* 'done' | 'failed' | 'open' — dla listy celów i gwiazdek */
  if(objIsConstraint(p)) return objDoneNow(p)?'open':'failed';
  /* cele główne są żywe jak danina: muszą być spełnione w chwili
     ukończenia misji, rozbiórka budynku cofa cel (bez zatrzasku) */
  return objDoneNow(p)?'done':'open';
}
/* Etykieta celu z efektywną daniną: tekst misji ma liczbę bazową,
   a decyzje z wcześniejszych misji mogą ją zmienić — nagłówek, cel
   i podsumowanie muszą pokazywać tę samą liczbę (gra od zera 31.12:
   nagłówek 50, cel 40). goalOverride dla menu (poza grą). */
function objLabel(p,goalOverride){
  if(p.kind!=='spice') return p.txt;
  var g=(goalOverride!=null)?goalOverride:((typeof S!=='undefined'&&S&&S.goal)?S.goal:p.n);
  return p.txt.replace(/\d+/,g);
}
function objProgressTxt(p){
  if(p.kind==='time'){
    var left=Math.max(0,Math.ceil(p.n-S.t));
    return S.t<=p.n?'zostało '+Math.floor(left/60)+':'+(left%60<10?'0':'')+(left%60):'czas minął';
  }
  if(p.kind==='quiet') return 'hałas maks. '+Math.round(S.maxNoise||0)+'% / '+p.n+'%';
  if(p.kind==='noEaten') return S.stats.eaten===0?'nikt nie zginął':'pożarci: '+S.stats.eaten;
  if(p.kind==='noStolen') return S.stats.stolen===0?'składy nietknięte':'ukradziono: '+S.stats.stolen;
  if(p.kind==='spice'){ var g=S.goal||p.n; return Math.min(objValue(p),g)+'/'+g; }
  /* bez przycinania do celu: 57/40 żywności mówi prawdę, 40/40 przy
     faktycznych 57 wyglądało na błąd licznika */
  return objValue(p)+'/'+p.n;
}
function missionMainDone(mission){
  return mission.obj.every(function(o,i){
    return objState(mission,'m'+i,objParts(o))==='done';
  });
}
function missionStars(mission){
  var stars=1;
  mission.opt.forEach(function(o){
    if(objDoneNow(objParts(o))) stars++;
  });
  return Math.min(3,stars);
}

/* ---------- postacie i kronika (cała historia lenna) ----------
   Portrety postaci: malowane, szczegółowe obrazy
   assets/portrait-<id>.webp (560×672) — wczesne średniowiecze
   spotyka kosmos, ta sama paleta co keyart i sprite'y budynków.
   Parametry skin/hair/cloth/emblem opisują tożsamość postaci
   (kolory, godło, atrybut) i dawny wektorowy zastępnik poniżej. */
var CHARACTERS={
  auron:{name:'Auron Vey',role:'Senior gwiezdny, władca Tharune',skin:'#d9a878',hair:'#e8e2d4',hairStyle:'beard',cloth:'#4a2c4e',trim:'#e8ac5c',emblem:'sun',quote:'„Lenno to nie dar. Lenno to próba.”',
    bio:'Władca, którego głos słyszysz w intro. Nadał ci płaskowyż Tharune i żąda daniny żaropyłu, zanim kupcy Gildii zamkną sezon. Sprawiedliwy, ale bezlitosny dla tych, którzy zawodzą.'},
  kasztelan:{name:'Ser Radomir',role:'Kasztelan Tharune — to ty',skin:'#eec39a',hair:'#4a2c14',hairStyle:'short',cloth:'#1d8f84',trim:'#e8ac5c',emblem:'drop',quote:'„Droga, woda, mur. W tej kolejności.”',
    bio:'Młodszy syn ubogiego rodu rycerskiego. Senior dał mu jedno lenno i jedną szansę: udowodnić, że z gołej skały da się wykrzesać daninę i utrzymać ludzi przy życiu.'},
  odon:{name:'Odon Żelazny',role:'Marszałek garnizonu',skin:'#c98f5f',hair:'#2c2f36',hairStyle:'beard',cloth:'#7a3b2e',trim:'#c9ccd2',emblem:'sword',quote:'„Rycerz bez rozkazu to tylko człowiek w żelazie.”',
    bio:'Stary żołnierz, który szkoli twoje wojsko w koszarach. Zna każdego rekruta po imieniu i każdego banitę po śladach na popielisku.'},
  lira:{name:'Lira Voss',role:'Faktorka Gildii kupców gwiezdnych',skin:'#f0c8a8',hair:'#8a3b30',hairStyle:'bun',cloth:'#5d6d84',trim:'#ff8f2e',emblem:'coin',quote:'„Żaropył w składzie to jedyna poezja, którą uznaję.”',
    bio:'Przedstawicielka Gildii, która odbiera daninę w składzie kupieckim. Płaci złotem gwiezdnym, nie znosi spóźnień i dokładnie wie, ile wart jest twój płaskowyż.'},
  tomasz:{name:'Tomasz z Ciosu',role:'Mistrz budowniczy',skin:'#e0aa78',hair:'#6e4525',hairStyle:'cap',cloth:'#c05a2e',trim:'#f3e2c7',emblem:'hammer',quote:'„Kamień na kamień, a lenno samo rośnie.”',
    bio:'Jeden człowiek, jedna taczka i cały plac budowy. Stawia wszystko: od drogi po koszary. Gdy budowniczy nie dojdzie na plac, zamówienie wraca do ciebie z kosztami.'},
  elowen:{name:'Matka Elowen',role:'Kapłanka rosy i kronikarka',skin:'#e8b890',hair:'#d8d2c4',hairStyle:'veil',cloth:'#2a7a8c',trim:'#35d8c6',emblem:'drop',quote:'„Słuchaj popieliska, zanim ono usłyszy ciebie.”',
    bio:'Opiekunka wież rosy i autorka kroniki lenna. To ona ostrzega przed ryjowcem i zapisuje każdy rozdział twoich rządów.'},
  seweryn:{name:'Czarny Seweryn',role:'Wódz banitów z popielisk',skin:'#b97f52',hair:'#17100c',hairStyle:'hood',cloth:'#40241c',trim:'#ff6250',emblem:'knife',quote:'„Twoje składy, moja danina.”',
    bio:'Były tragarz, który uciekł na popieliska i zebrał wokół siebie głodnych. Jego banici kradną żaropył, wodę i żywność — i uciekają tam, gdzie ryjowiec śpi.'},
  kazimir:{name:'Baron Kazimir Vey',role:'Rywal-lennik, kuzyn seniora',skin:'#eec39a',hair:'#2c1a0e',hairStyle:'short',cloth:'#655876',trim:'#b9a7c9',emblem:'sun',quote:'„Tharune zasługuje na lepszego kasztelana. Mnie.”',
    bio:'Ambitny kuzyn Aurona, który ściga się z tobą o daninę. Obserwuje twój styl rządów i dobiera kontrtaktykę — im lepiej grasz, tym mocniej naciska.'},
  talu:{name:'Talu',role:'Słuchacz popielisk — obcy sojusznik',skin:'#7fc9b8',hair:'#35d8c6',hairStyle:'crystal',cloth:'#2a4a5e',trim:'#35d8c6',emblem:'echo',quote:'„Słyszę cię. Słyszysz mnie? To już rozmowa.”',
    bio:'Istota z kryształu i dźwięku, która żyje pod popieliskami dłużej niż lenno Tharune. Nie mówi głosem — odpowiada rytmem, tonem i echem wież rosy. Uczy się twojego języka tak, jak ty uczysz się jej: eksperyment po eksperymencie.'}
};
var STORY=[
 {id:'nadanie',chapter:'Rozdział I',title:'Nadanie lenna',who:'auron',when:'Początek gry',
  text:'Auron Vey, senior gwiezdny, wzywa cię przed tron z bazaltu i miedzi. „Radomirze, nadaję ci płaskowyż Tharune. Skała, popieliska i ludzie, którzy chcą pić. Przywieź mi daninę żaropyłu, zanim Gildia zamknie sezon — a lenno będzie twoje na zawsze. Zawiedziesz, oddam je Kazimirowi.” Statek kupców już czeka na orbicie.'},
 {id:'huta',chapter:'Rozdział II',title:'Pierwszy ogień huty',who:'tomasz',when:'Zbuduj hutę żaropyłu',
  text:'Tomasz z Ciosu wbija palik przy wschodniej drodze i spluwa w dłonie. „Tu stanie huta, kasztelanie. Tragarze pójdą drogą, wyjdą na popielisko po surowiec i wrócą tą samą trasą. Bez drogi do składu ani jeden worek nie ruszy — taka jest zasada lenna od stu lat.”'},
 {id:'pierwszy',chapter:'Rozdział III',title:'Pierwszy żaropył',who:'lira',when:'Pierwsza danina w składzie',
  text:'Lira Voss waży pierwszą skrzynię żaropyłu i po raz pierwszy się uśmiecha. „Pięć jednostek. Mało, ale prawdziwe. Gildia płaci za to, co leży w składzie, kasztelanie — nie za obietnice. Dowoź dalej, a senior usłyszy twoje imię w dobrym towarzystwie.”'},
 {id:'garnizon',chapter:'Rozdział IV',title:'Przysięga garnizonu',who:'odon',when:'Zbuduj koszary',
  text:'Odon Żelazny ustawia rekrutów przed koszarami: rycerzy w zbrojach, włóczników, łuczników z turkusowymi piórami. „Od dziś wojsko słucha twoich rozkazów, kasztelanie. Idź, Atakuj, Trzymaj — trzy rozkazy, a oni je wykonają. Tylko pamiętaj: głodny żołnierz maszeruje wolniej.”'},
 {id:'banici',chapter:'Rozdział V',title:'Cień Czarnego Seweryna',who:'seweryn',when:'Pierwszy najazd banitów',
  text:'Zwiadowcy przynoszą wieść z popielisk: Czarny Seweryn zebrał banitów i idzie po twoje składy. „Kasztelan karmi Gildię, a my głodujemy pod popiołem — tak mówi Seweryn. Wieża, garnizon i szybki pościg, kasztelanie. Ranny banita ucieka, zabity oddaje łup.”'},
 {id:'ryjowiec',chapter:'Rozdział VI',title:'Przebudzenie ryjowca',who:'elowen',when:'Ryjowiec budzi się po raz pierwszy',
  text:'Matka Elowen kładzie dłoń na ciepłym popiele i milknie. „Słyszysz? Popielisko oddycha. Każdy krok tragarza i każdy pościg wojska niesie się echem do ryjowca. Gdy hałas dojdzie do stu procent, bestia zapoluje — a skała będzie jedynym schronieniem twoich ludzi.”'},
 {id:'polowa',chapter:'Rozdział VII',title:'Połowa daniny',who:'kazimir',when:'Zgromadź połowę daniny',
  text:'Posłaniec przynosi list z pieczęcią barona Kazimira: „Drogi kuzynie kasztelanie, słyszę, że twoje składy rosną. Moje rosną szybciej. Senior patrzy na nas obu — a Tharune jest za małe dla dwóch ambicji.” Rywal przyspiesza. Ty też musisz.'},
 {id:'final',chapter:'Rozdział VIII',title:'Danina seniora',who:'auron',when:'Zgromadź całą daninę',
  text:'Ostatnia skrzynia żaropyłu ląduje w składzie, a Lira Voss zamyka księgę Gildii. Głos Aurona Veya niesie się z orbity jak grzmot: „Radomirze, kasztelanie Tharune. Danina przyjęta. Lenno jest twoje — strzeż go, karm ludzi i pamiętaj, kto ci je nadał.” Pod popiołem ryjowiec śpi dalej.'}
];
var SOLDIER_NAMES=['Borys','Witold','Gniewosz','Mścisław','Dobrogost','Jaromir','Leszek','Przemysł','Siemowit','Wojsław','Zbigniew','Racibor','Świętopełk','Boruta','Czcibor','Dzierżek'];
var PORTER_NAMES=['Anka','Bartek','Celina','Dawid','Ela','Franek','Gosia','Heniek','Iga','Józek','Kasia','Leon','Marta','Natan','Ola','Piotr','Róża','Staszek','Tola','Wacek'];
/* typy wojska: koszt, zdrowie, obrażenia, zasięg, szybkość */
var UNIT_TYPES={
  knight:{name:'Rycerz',cost:4,hp:9,dmg:1,range:0.95,cool:0.95,speed:2.25,desc:'wytrzymały, miecz i tarcza'},
  spearman:{name:'Włócznik',cost:3,hp:6,dmg:1,range:1.30,cool:0.80,speed:2.60,desc:'szybki, długa włócznia'},
  archer:{name:'Łucznik',cost:3,hp:4,dmg:1,range:3.60,cool:1.50,speed:2.45,desc:'strzela z daleka, kruchy'},
  hero:{name:'Kasztelan',cost:0,hp:15,dmg:2,range:1.05,cool:1.00,speed:2.55,desc:'kasztelan: prowadzi wojsko, aura obronna'},
  /* jednostki unikalne światów misji 11-20: szkolone w koszarach
     tylko w swoim świecie (i po jego ukończeniu), malowane sprite'y
     spr-<typ>.webp jak reszta wojska */
  frostscout:{name:'Lodowy zwiadowca',cost:3,hp:5,dmg:1,range:1.45,cool:0.75,speed:3.05,desc:'szybki zwiad po śniegu, długa włócznia'},
  lavaminer:{name:'Lawowy górnik',cost:4,hp:8,dmg:1,range:0.95,cool:0.90,speed:2.35,desc:'kilof i żaroodporne rękawice, twardy w zwarciu'},
  sailor:{name:'Żeglarz tragarz',cost:3,hp:6,dmg:1,range:1.10,cool:0.85,speed:2.70,desc:'noszący skrzynie marynarz, szybki na groblach'},
  stormrider:{name:'Burzowy jeździec',cost:4,hp:6,dmg:1,range:1.20,cool:0.70,speed:3.25,desc:'najszybszy pościg przez burzę piaskową'},
  digger:{name:'Kopacz głębin',cost:4,hp:9,dmg:1,range:0.95,cool:1.00,speed:2.20,desc:'łopata, lampa i broda: mur w chodniku'},
  merchant:{name:'Kupiec strażnik',cost:4,hp:6,dmg:1,range:1.05,cool:0.85,speed:2.55,desc:'księga i miecz: broni składów i kontraktów'},
  shieldbearer:{name:'Tarczownik',cost:5,hp:13,dmg:1,range:0.95,cool:1.05,speed:2.05,desc:'wielka tarcza: najtwardszy mur garnizonu'},
  druid:{name:'Druid zieleni',cost:4,hp:5,dmg:1,range:2.60,cool:1.25,speed:2.50,desc:'kostur Talu: razi z daleka, usypia popielisko'},
  standardbearer:{name:'Chorąży frakcji',cost:4,hp:8,dmg:1,range:1.15,cool:0.95,speed:2.45,desc:'sztandar frakcji: morale oddziału rośnie'},
  slayer:{name:'Pogromca ryjowca',cost:6,hp:12,dmg:2,range:1.35,cool:1.00,speed:2.60,desc:'wielka włócznia z kryształem żaropyłu'}
};
var portraitSeq=0;
function portraitSVG(kind){
  /* malowane portrety postaci kroniki (nie sprite'y z mapy) */
  if(CHARACTERS[kind]){
    return '<img class="charPortrait" src="assets/portrait-'+kind+'.webp" alt="Portret: '+
      CHARACTERS[kind].name+'" decoding="async">';
  }
  /* malowane sprite'y dla jednostek i budynków z mapy */
  if(['knight','spearman','archer','porter','builder','raider','warehouse','house',
      'wind','cistern','refinery','bakery','greenhouse','quarry','barracks','tower',
      'studnia','akwedukt','fontanna','sad','spichlerz','mlyn','wedzarnia','pasieka',
      'ciesielnia','cegielnia','kuznia','warsztat','szklarnia','destylarnia','mennica',
      'karczma','targ','kaplica','szkola','laznia','teatr','ratusz','dzwonnica','baszta',
      'palisada','lazaret','stajnia','obserwatorium','pomnik','latarnia',
      'icecistern','lavaforge','boatport','stormmill','deepmine','guildbank','keep',
      'greengate','arena','worldthrone','frostscout','lavaminer','sailor','stormrider',
      'digger','merchant','shieldbearer','druid','standardbearer','slayer',
      'porter-1','porter-2','porter-3','porter-4','porter-5','porter-6',
      'raider-1','raider-2','spearman-1','spearman-2','archer-1','archer-2'].indexOf(kind)>=0){
    return '<img class="sprPortrait" src="assets/spr-'+kind+'.webp" alt="">';
  }
  /* kind: id postaci z CHARACTERS albo typ jednostki/człowieka z mapy */
  var c=CHARACTERS[kind];
  if(!c){
    var presets={
      knight:{name:'Rycerz',skin:'#eec39a',hair:'#4a2c14',hairStyle:'helm',cloth:'#8f97a3',trim:'#35d8c6',emblem:'sword'},
      spearman:{name:'Włócznik',skin:'#d9a878',hair:'#2c1a0e',hairStyle:'cap',cloth:'#7a3b2e',trim:'#e8ac5c',emblem:'spear'},
      archer:{name:'Łucznik',skin:'#f0c8a8',hair:'#6e4525',hairStyle:'hood2',cloth:'#2a6e5e',trim:'#35d8c6',emblem:'bow'},
      porter:{name:'Tragarz',skin:'#eec39a',hair:'#4a2c14',hairStyle:'scarf',cloth:'#6e5a8c',trim:'#f3e2c7',emblem:'sack'},
      builder:{name:'Budowniczy',skin:'#e0aa78',hair:'#6e4525',hairStyle:'cap',cloth:'#c05a2e',trim:'#f3e2c7',emblem:'hammer'},
      raider:{name:'Banita',skin:'#b97f52',hair:'#17100c',hairStyle:'hood',cloth:'#40241c',trim:'#ff6250',emblem:'knife'}
    };
    c=presets[kind]||presets.porter;
  }
  var uid='p'+(++portraitSeq)+kind;
  /* niebo i krajobraz zależne od postaci: zmierzch banity, świt kapłanki… */
  var skies={
    seweryn:['#3a1e33','#7a3040','#c96a4a'], elowen:['#173a44','#2a6e7a','#d9a86a'],
    auron:['#1c1436','#4a2c5e','#b98a5a'],  lira:['#2c2440','#6e4a5e','#e0a86a'],
    odon:['#33241c','#6e4030','#c98a5a'],   tomasz:['#3a2a1a','#8a5a34','#e8b878'],
    kasztelan:['#1e3440','#3a6e6a','#e8c088'], kazimir:['#262038','#55486e','#b9a7c9']
  };
  var sky=skies[kind]||['#3a2a3e','#6e4450','#d99a68'];
  var emblem='';
  if(c.emblem==='sun') emblem='<circle cx="50" cy="88" r="6.4" fill="#ffd9a0"/><g stroke="#ffd9a0" stroke-width="2.2" stroke-linecap="round"><path d="M50 75v-5M50 101v5M37 88h-5M63 88h5M41 79l-3.6-3.6M59 79l3.6-3.6M41 97l-3.6 3.6M59 97l3.6 3.6"/></g>';
  else if(c.emblem==='drop') emblem='<path d="M50 76c5.6 6.6 8.4 10.4 8.4 15a8.4 8.4 0 1 1-16.8 0c0-4.6 2.8-8.4 8.4-15z" fill="#35d8c6"/><ellipse cx="46.6" cy="90" rx="2.2" ry="3.6" fill="rgba(255,255,255,0.55)"/>';
  else if(c.emblem==='sword') emblem='<path d="M50 72v24M42.5 89h15" stroke="#eef2f8" stroke-width="3.6" stroke-linecap="round"/><path d="M50 71l-3.8 7.6h7.6z" fill="#eef2f8"/><circle cx="50" cy="98.5" r="2.6" fill="#e8ac5c"/>';
  else if(c.emblem==='spear') emblem='<path d="M42 101L58 74" stroke="#8a5f31" stroke-width="3.8" stroke-linecap="round"/><path d="M58.5 67l2.8 9.6-8.6-2z" fill="#eef2f8"/>';
  else if(c.emblem==='bow') emblem='<path d="M40 69q17 17 0 34" fill="none" stroke="#8a5f31" stroke-width="3.8"/><path d="M40 69v34" stroke="#f3e2c7" stroke-width="1.5"/><path d="M36 86h21M51.5 80.5L58 86l-6.5 5.5" stroke="#eef2f8" stroke-width="2.4" fill="none"/>';
  else if(c.emblem==='coin') emblem='<circle cx="50" cy="88" r="10.4" fill="#ff8f2e" stroke="#ffd9a0" stroke-width="2.8"/><path d="M50 81.4l2 4.3 4.7.6-3.5 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.5-3.2 4.7-.6z" fill="#fff3df"/>';
  else if(c.emblem==='hammer') emblem='<path d="M41 99L57.5 80" stroke="#8a5f31" stroke-width="4.6" stroke-linecap="round"/><rect x="49" y="65" width="17" height="10.4" rx="2" fill="#c9ccd2" transform="rotate(38 57.5 70)"/><rect x="49" y="65" width="17" height="3.4" rx="1.6" fill="#eef2f8" transform="rotate(38 57.5 70)"/>';
  else if(c.emblem==='knife') emblem='<path d="M41 99L59 76" stroke="#eef2f8" stroke-width="3.6" stroke-linecap="round"/><path d="M59.5 69.5l1.8 11.4-10.4-2.8z" fill="#eef2f8"/><path d="M39 93l7.6 7.6" stroke="#8a5f31" stroke-width="3.8" stroke-linecap="round"/>';
  else if(c.emblem==='echo') emblem='<g fill="none" stroke="#35d8c6" stroke-linecap="round"><circle cx="50" cy="88" r="3" fill="#35d8c6" stroke="none"/><path d="M42 80a11 11 0 0 0 0 16M58 80a11 11 0 0 1 0 16" stroke-width="2.6"/><path d="M36.5 74.5a19 19 0 0 0 0 27M63.5 74.5a19 19 0 0 1 0 27" stroke-width="2.2" opacity="0.65"/></g>';
  else emblem='<ellipse cx="50" cy="90" rx="10.4" ry="12" fill="#c9a84e"/><path d="M43.5 80q6.5-5.6 13 0M44 88q6 3 12 0M44.5 96q5.5 2.6 11 0" stroke="#8a6a2e" stroke-width="2.4" fill="none"/>';
  var hair='', hairShade='rgba(0,0,0,0.28)';
  if(c.hairStyle==='beard') hair=
    '<path d="M29 40q21-25 42 0l-3.4-15.4Q50 13 32.4 24.6z" fill="'+c.hair+'"/>'+
    '<path d="M33 50q17 30 34 0l-3.6 22.4Q50 82 36.6 72.4z" fill="'+c.hair+'"/>'+
    '<path d="M40 58q2 10 5 15M50 61v14M60 58q-2 10-5 15" stroke="'+hairShade+'" stroke-width="2" fill="none"/>';
  else if(c.hairStyle==='bun') hair=
    '<circle cx="50" cy="16.5" r="8.6" fill="'+c.hair+'"/><path d="M44 12q6-4 12 0" stroke="rgba(255,230,200,0.4)" stroke-width="2.2" fill="none"/>'+
    '<path d="M28.5 42q21.5-26 43 0l-4.4-14.4Q50 16.4 32.9 27.6z" fill="'+c.hair+'"/>'+
    '<path d="M28.5 42q-1.6 14 3 24l5-2q-4-12-3.4-22zM71.5 42q1.6 14-3 24l-5-2q4-12 3.4-22z" fill="'+c.hair+'"/>';
  else if(c.hairStyle==='veil') hair=
    '<path d="M24.5 70q-5.5-46 25.5-50.5Q80.5 24 75.5 70l-11 4.6q4.6-38-14.5-42.6Q30.9 36.6 35.5 74.6z" fill="#e8e2d4"/>'+
    '<path d="M30 34q-2 20 1.6 36M70 34q2 20-1.6 36" stroke="rgba(120,110,90,0.45)" stroke-width="2.2" fill="none"/>'+
    '<path d="M35.5 30q14.5-8 29 0" stroke="'+c.trim+'" stroke-width="2.6" fill="none"/>';
  else if(c.hairStyle==='hood'||c.hairStyle==='hood2'){
    var hoodCol=c.hairStyle==='hood'?'#40241c':'#2a6e5e';
    hair='<path d="M22.5 74q-7-52 27.5-56.5Q84.5 22 77.5 74l-13 3.4q5.6-40-14.5-44.9Q30.4 37.4 35.5 77.4z" fill="'+hoodCol+'"/>'+
    '<path d="M29 30q-3.4 22 .6 42M71 30q3.4 22-.6 42" stroke="rgba(0,0,0,0.35)" stroke-width="2.6" fill="none"/>'+
    '<path d="M35.5 32.5q14.5-9.6 29 0" stroke="rgba(255,220,180,0.35)" stroke-width="2.4" fill="none"/>';
  }
  else if(c.hairStyle==='crystal') hair=
    '<g fill="#35d8c6" opacity="0.92"><path d="M50 6l5.5 24h-11z"/><path d="M36 14l8 17-9.5 3z" opacity="0.75"/><path d="M64 14l-8 17 9.5 3z" opacity="0.75"/><path d="M27 26l9 11-8 5z" opacity="0.55"/><path d="M73 26l-9 11 8 5z" opacity="0.55"/></g>'+
    '<path d="M30 40q20-13 40 0" stroke="rgba(190,255,240,0.65)" stroke-width="2.4" fill="none"/>';
  else if(c.hairStyle==='cap') hair=
    '<path d="M27.5 37q22.5-21 45 0l2 6.4h-49z" fill="#8a5f31"/>'+
    '<path d="M34 27q16-9 32 0" stroke="rgba(255,230,200,0.35)" stroke-width="2.4" fill="none"/>'+
    '<rect x="23.5" y="41.5" width="53" height="5.4" rx="2.4" fill="#6e4525"/>';
  else if(c.hairStyle==='scarf') hair=
    '<path d="M27.5 39q22.5-23 45 0l-2 8.6h-41z" fill="#f3e2c7"/>'+
    '<path d="M32 32q18-10 36 0" stroke="rgba(160,120,70,0.5)" stroke-width="2.2" fill="none"/>'+
    '<path d="M68.5 43l8.4 19-9.4 3.2-4.2-17z" fill="#e8d9ba"/>';
  else if(c.hairStyle==='helm') hair=
    '<path d="M27.5 45q0-27.5 22.5-27.5T72.5 45l-6.4 4.4H33.9z" fill="url(#'+uid+'m)"/>'+
    '<rect x="27.5" y="43" width="45" height="6.4" rx="2" fill="#9aa2ac"/>'+
    '<path d="M50 17.5q10.5-12.5 4.2-18.5Q66.5 5 62.4 19.6z" fill="#c05a2e"/>';
  else hair=
    '<path d="M28.5 42q21.5-26 43 0l-4.4-15Q50 15.6 32.9 27z" fill="'+c.hair+'"/>'+
    '<path d="M36 28q14-8.6 28 0" stroke="rgba(255,230,200,0.30)" stroke-width="2.4" fill="none"/>';
  /* maska banity: tkanina z fałdami i trokiem, nie czarny prostokąt */
  var mask=c.hairStyle==='hood'?
    '<path d="M31.5 49.5q18.5-4.6 37 0l-1.8 13.6q-16.7 5-33.4 0z" fill="#2c1a12"/>'+
    '<path d="M38 48.6l1 13M50 47.6v14.6M62 48.6l-1 13" stroke="rgba(255,220,180,0.16)" stroke-width="2"/>'+
    '<path d="M31.5 51l-6.4-3M68.5 51l6.4-3" stroke="#2c1a12" stroke-width="2.6"/>':'';
  var stars='';
  for(var si=0;si<14;si++){
    var sx=(hash(si*3.1,kind.length)*92+4).toFixed(1), sy=(hash(si*7.7,2.3)*44+3).toFixed(1);
    stars+='<circle cx="'+sx+'" cy="'+sy+'" r="'+(si%4===0?1.5:0.9)+'" fill="#fff3df" opacity="'+(0.35+hash(si,9.1)*0.55).toFixed(2)+'"/>';
  }
  return '<svg viewBox="0 0 100 120" role="img" aria-label="Portret: '+c.name+'">'+
    '<defs>'+
    '<linearGradient id="'+uid+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+sky[0]+'"/><stop offset="0.58" stop-color="'+sky[1]+'"/><stop offset="1" stop-color="'+sky[2]+'"/></linearGradient>'+
    '<radialGradient id="'+uid+'f" cx="0.38" cy="0.34" r="0.85"><stop offset="0" stop-color="'+c.skin+'"/><stop offset="0.72" stop-color="'+c.skin+'"/><stop offset="1" stop-color="rgba(96,52,30,0.55)"/></radialGradient>'+
    '<linearGradient id="'+uid+'c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+c.cloth+'"/><stop offset="0.42" stop-color="'+c.cloth+'"/><stop offset="1" stop-color="rgba(10,5,2,0.62)"/></linearGradient>'+
    '<linearGradient id="'+uid+'m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6ebf2"/><stop offset="0.5" stop-color="#aab3bf"/><stop offset="1" stop-color="#6e7784"/></linearGradient>'+
    '<radialGradient id="'+uid+'v" cx="0.5" cy="0.42" r="0.78"><stop offset="0.62" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(8,4,2,0.5)"/></radialGradient>'+
    '</defs>'+
    '<rect width="100" height="120" fill="url(#'+uid+'s)"/>'+stars+
    '<circle cx="81" cy="19" r="10.5" fill="rgba(255,238,200,0.28)"/><circle cx="81" cy="19" r="7.6" fill="#f0e2c4"/>'+
    '<circle cx="78.4" cy="16.6" r="1.5" fill="rgba(160,140,110,0.5)"/><circle cx="84" cy="21.6" r="1.1" fill="rgba(160,140,110,0.45)"/>'+
    /* mesy i wydmy popieliska za plecami */
    '<path d="M0 78l14-16h16l6 8h14l8-12h20l10 12h12v50H0z" fill="rgba(36,20,26,0.55)"/>'+
    '<path d="M0 94q26-13 52-6t48-4v36H0z" fill="rgba(24,13,10,0.72)"/>'+
    /* tułów: strój z fałdami, kołnierz i pas godła */
    '<path d="M12 120q3.4-36.5 38-40.5Q84.6 83.5 88 120z" fill="url(#'+uid+'c)"/>'+
    '<path d="M12 120q3.4-36.5 38-40.5l-6 40.5z" fill="rgba(255,240,210,0.13)"/>'+
    '<path d="M26 96q-2.4 12-1.4 24M74 96q2.4 12 1.4 24" stroke="rgba(0,0,0,0.30)" stroke-width="2.4" fill="none"/>'+
    '<path d="M37.5 80.5h25l-3.6 39.5H41.1z" fill="'+c.trim+'" opacity="0.92"/>'+
    '<path d="M37.5 80.5h25l-.8 8h-23.4z" fill="rgba(255,255,255,0.20)"/>'+
    '<path d="M34 79.5q16 8.6 32 0l-3.4 7q-12.6 6-25.2 0z" fill="rgba(20,10,5,0.55)"/>'+emblem+
    /* szyja z cieniem pod brodą, twarz z modelunkiem */
    '<rect x="42.6" y="60" width="14.8" height="17" rx="5.4" fill="'+c.skin+'"/>'+
    '<path d="M42.6 60h14.8v7.4q-7.4 4-14.8 0z" fill="rgba(96,52,30,0.42)"/>'+
    '<ellipse cx="30.8" cy="47" rx="3.4" ry="5" fill="'+c.skin+'"/><ellipse cx="69.2" cy="47" rx="3.4" ry="5" fill="'+c.skin+'"/>'+
    '<ellipse cx="50" cy="45.5" rx="19.4" ry="22.6" fill="url(#'+uid+'f)"/>'+
    '<ellipse cx="38.6" cy="55" rx="4.6" ry="3" fill="rgba(196,110,80,0.30)"/>'+
    '<ellipse cx="61.4" cy="55" rx="4.6" ry="3" fill="rgba(150,80,55,0.26)"/>'+
    '<ellipse cx="42.8" cy="45.6" rx="3.3" ry="2.5" fill="#fdf6ea"/><ellipse cx="57.2" cy="45.6" rx="3.3" ry="2.5" fill="#fdf6ea"/>'+
    '<circle cx="42.8" cy="45.8" r="1.85" fill="#3a2412"/><circle cx="57.2" cy="45.8" r="1.85" fill="#3a2412"/>'+
    '<circle cx="43.5" cy="45" r="0.62" fill="#fff"/><circle cx="57.9" cy="45" r="0.62" fill="#fff"/>'+
    '<path d="M39.4 43.2q3.4-2 6.8 0M53.8 43.2q3.4-2 6.8 0" stroke="rgba(60,36,20,0.65)" stroke-width="1.5" fill="none"/>'+
    '<path d="M37.6 39.6q5.2-3.2 10.4-.6M52 39q5.2-2.6 10.4.6" stroke="'+c.hair+'" stroke-width="2.7" stroke-linecap="round" fill="none"/>'+
    '<path d="M50 47.6v6.8q-3 2.2-5.2.2" stroke="rgba(120,72,40,0.75)" stroke-width="2" fill="none"/>'+
    '<path d="M43.4 60.4q6.6 4.2 13.2 0q-6.6 2.4-13.2 0z" fill="#9c5540"/>'+
    '<path d="M43.4 60.4q6.6 4.2 13.2 0" stroke="#7c4030" stroke-width="1.8" fill="none"/>'+mask+hair+
    /* światło krawędziowe i winieta */
    '<path d="M69.5 34q3.4 14-1.4 27" stroke="rgba(255,224,178,0.5)" stroke-width="2.2" fill="none"/>'+
    '<rect width="100" height="120" fill="url(#'+uid+'v)"/>'+
    '<rect x="1.2" y="1.2" width="97.6" height="117.6" fill="none" stroke="rgba(232,172,92,0.65)" stroke-width="2"/>'+
    '<rect x="4" y="4" width="92" height="112" fill="none" stroke="rgba(232,172,92,0.28)" stroke-width="1"/></svg>';
}

/* pamięć stylu gracza w obrębie sesji (SI korzysta z niej w kolejnych grach) */
var PLAYER_PROFILE={games:0,wins:0,styles:{},avgRate:0,lastStyle:null};

