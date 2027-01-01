/* Żaropył — moduł JS 6/22: 06-data-buildings.js
   dane: ikony i rejestr budynków (koszty, łańcuchy produkcji).
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- ikony: spójne mini-budynki 3D izometryczne (własne SVG) ----------
   Każdy rysunek: ściana lewa jasna, prawa ciemna, dach, znak rozpoznawczy.
   Ta sama paleta i światło z lewej co budynki na mapie. */
function isoIcon(wallL,wallR,roof,extra){
  return '<svg viewBox="0 0 48 40" aria-hidden="true">'+
    '<polygon points="6,20 24,29 24,37 6,28" fill="'+wallL+'"/>'+
    '<polygon points="42,20 24,29 24,37 42,28" fill="'+wallR+'"/>'+
    '<polygon points="24,11 42,20 24,29 6,20" fill="'+roof+'"/>'+(extra||'')+'</svg>';
}
function roofIcon(wallL,wallR,roof,extra){ /* stromy dach, mur pruski i rzędy gontu — jak budynki na mapie */
  return '<svg viewBox="0 0 48 40" aria-hidden="true">'+
    '<polygon points="8,22 24,30 24,37 8,29" fill="'+wallL+'"/>'+
    '<polygon points="40,22 24,30 24,37 40,29" fill="'+wallR+'"/>'+
    '<path d="M12 24v9M16 26v9M20 28v9M28 28v9M32 26v9M36 24v9M8 25.5l16 8M40 25.5L24 33.5" stroke="rgba(66,38,18,0.75)" stroke-width="1.3"/>'+
    '<path d="M10 22l6-7M38 22l-6-7" stroke="rgba(66,38,18,0.6)" stroke-width="1.2"/>'+
    '<polygon points="24,5 42,22 24,30" fill="'+roof+'"/>'+
    '<polygon points="24,5 6,22 24,30" fill="'+roof+'" opacity="0.78"/>'+
    '<path d="M15 13.5l9 8.5M33 13.5l-9 8.5M10.5 18l13.5 9M37.5 18L24 27" stroke="rgba(40,22,12,0.4)" stroke-width="1.1" fill="none"/>'+
    '<path d="M24 5v25" stroke="rgba(255,232,196,0.35)" stroke-width="1"/>'+
    '<polygon points="24,5 42,22 40,22 24,30 8,22 6,22" fill="rgba(0,0,0,0.12)"/>'+(extra||'')+'</svg>';
}
var ICONS = {
  road:'<svg viewBox="0 0 48 40" aria-hidden="true"><polygon points="24,6 44,20 24,34 4,20" fill="#54381e"/><polygon points="24,10 39,20 24,30 9,20" fill="#ecd3a2"/><path d="M14 17l20 6M34 17L14 23" stroke="rgba(96,66,36,0.65)" stroke-width="2"/><circle cx="18" cy="20" r="1.8" fill="#b99a6e"/><circle cx="30" cy="20" r="1.8" fill="#b99a6e"/><circle cx="24" cy="15" r="1.6" fill="#cdb086"/><circle cx="24" cy="25" r="1.6" fill="#cdb086"/></svg>',
  wind:roofIcon('#c4beb2','#8d968e','#177e73','<path d="M24 14L14 4M24 14l10-10M24 14L14 24M24 14l10 10" stroke="#f3e2c7" stroke-width="2.4"/><circle cx="24" cy="14" r="2.6" fill="#35d8c6"/><path d="M24 30c2.4 2.8 3.6 4.6 3.6 6.4a3.6 3.6 0 1 1-7.2 0c0-1.8 1.2-3.6 3.6-6.4z" fill="#35d8c6"/>'),
  cistern:isoIcon('#8a7a68','#5f5044','#6e5a44','<ellipse cx="24" cy="20" rx="13" ry="6" fill="#2f7fc4"/><ellipse cx="24" cy="19" rx="10" ry="4.4" fill="#3fa9e0"/><path d="M24 8v7" stroke="#4a2c14" stroke-width="1.8"/><rect x="20.5" y="14" width="7" height="5" fill="#7a5230"/>'),
  refinery:roofIcon('#6e4a3a','#4e3226','#93331c','<rect x="32" y="6" width="5" height="13" fill="#6e4525"/><rect x="31" y="4" width="7" height="3" fill="#4a2c14"/><circle cx="24" cy="27" r="4.4" fill="#ff8f2e"/><circle cx="24" cy="27" r="2.2" fill="#ffd9a0"/>'),
  greenhouse:roofIcon('#a97f52','#7d5a34','#2e8c4e','<path d="M12 24q12-16 24 0M16 26q8-11 16 0M24 12v14" stroke="rgba(190,255,230,0.75)" stroke-width="1.6" fill="none"/><path d="M18 33q1-6 4-8M27 33q-1-6-4-8" stroke="#9ed06a" stroke-width="2" fill="none"/>'),
  house:roofIcon('#e0c298','#b8945e','#d9a84e','<rect x="21.5" y="29" width="5" height="8" fill="#4a2c14"/><rect x="13" y="27" width="4" height="4" fill="#ffe2a0"/><rect x="31" y="27" width="4" height="4" fill="#ffe2a0"/><path d="M8 22l16 8M40 22L24 30" stroke="#5a3a1e" stroke-width="1.6"/>'),
  tower:'<svg viewBox="0 0 48 40" aria-hidden="true"><polygon points="15,16 24,21 24,37 15,32" fill="#939cab"/><polygon points="33,16 24,21 24,37 33,32" fill="#646e7d"/><polygon points="13,13 24,7 35,13 24,19" fill="#7d8798"/><path d="M15 13v-4h4v3h4v-3h4v3h4v-3h4v4" fill="#7d8798" stroke="rgba(40,26,16,0.5)"/><rect x="21.5" y="26" width="5" height="8" fill="#3d2410"/><path d="M24 7V1" stroke="#4a2c14" stroke-width="1.6"/><polygon points="24,1 32,3 24,5" fill="#c05a2e"/></svg>',
  warehouse:roofIcon('#c09058','#8a6238','#3f6391','<path d="M19 37v-7a5 5 0 0 1 10 0v7z" fill="#3d2410"/><rect x="8" y="24" width="32" height="3" fill="#ff8f2e" opacity="0.9"/><path d="M24 5V0" stroke="#4a2c14" stroke-width="1.6"/><polygon points="24,0 33,2.4 24,4.8" fill="#ff8f2e"/>'),
  quarry:isoIcon('#7d6ba8','#5a4a7d','#655876','<rect x="12" y="24" width="10" height="7" fill="#a99ab8"/><rect x="26" y="24" width="10" height="7" fill="#8a7a9e"/><rect x="19" y="17" width="10" height="7" fill="#d8c8ec"/><path d="M38 30V10M38 10L26 16M26 16v4" stroke="#5a3a1e" stroke-width="2" fill="none"/>'),
  bakery:roofIcon('#e0c298','#b8945e','#b85c38','<rect x="33" y="8" width="5" height="11" fill="#8a5a30"/><circle cx="24" cy="28" r="4.6" fill="#e8ac5c"/><path d="M21 25l6 6M27 25l-6 6" stroke="#a9743f" stroke-width="1.6"/>'),
  barracks:roofIcon('#c0a075','#8a6e4a','#a83226','<path d="M8 34v-7M13 36v-7M35 36v-7M40 34v-7" stroke="#5a3a1e" stroke-width="2.6"/><path d="M19 24l10 10M29 24L19 34" stroke="#e8dcc4" stroke-width="2.2"/><circle cx="24" cy="29" r="3" fill="#c05a2e"/>'),
  demolish:roofIcon('#a97f52','#7d5a34','#5f3a20','<path d="M14 8q12-4 20 4M24 12l-3 8" stroke="#8a8f96" stroke-width="3" fill="none"/><path d="M21 20l-6 12" stroke="#5a3a1e" stroke-width="3"/><path d="M30 26l4 4M34 26l-4 4" stroke="#ff6250" stroke-width="2.4"/>')
};

/* ---------- definicje budynków (rejestr danych: koszt, łańcuch) ---------- */
var DEFS = {
  road:      {name:'Droga',          cost:0,  stone:0, time:0.8, desc:'tragarze chodzą po skale tylko drogami', craft:'ubita ziemia, kamienne krawężniki i koleiny wozów'},
  wind:      {name:'Wieża rosy',     cost:12, stone:2, time:8,   desc:'skrapla wodę: beczka 8 co ~10 s', craft:'mur z łamanego kamienia, przypory narożne, gontowy dach i żagle z płótna na drewnianej ramie'},
  cistern:   {name:'Cysterna',       cost:8, stone:2, time:7,   desc:'+90 pojemności wody', craft:'kamienny pierścień cembrowiny, drewniana pokrywa z desek i wiadro na linie'},
  quarry:    {name:'Kamieniołom',    cost:6,  stone:1, time:8,   desc:'budulec: blok 4 co ~16 s', craft:'tarasy wyrobiska, drewniany żuraw z kołowrotem i kliny do łupania bloków'},
  refinery:  {name:'Huta żaropyłu',  cost:16, stone:3, time:10,  desc:'przerabia surowy żaropył na daninę', craft:'kamienne ściany, ceglany komin z żelaznymi obręczami, łukowe palenisko i miechy'},
  greenhouse:{name:'Oranżeria kłosów',cost:10,stone:2, time:8,   desc:'kłosy: skrzynia co ~14 s', craft:'kamienny cokół, drewniane żebra kopuły i grządki pod szkłem'},
  bakery:    {name:'Piekarnia',      cost:10, stone:2, time:8,   desc:'kłosy → 2× żywność (łańcuch!)', craft:'mur pruski: słupy, rygle i zastrzały, pola z plecionki oblepionej gliną, dach z gontu'},
  house:     {name:'Chaty poddanych',cost:10, stone:2, time:8,   desc:'+2 tragarzy (piją i jedzą!)', craft:'podwalina na kamiennym cokole, ściany z plecionki i gliny, strzecha z kalenicą owiniętą słomą'},
  tower:     {name:'Wieża rycerza',  cost:12, stone:3, time:9,   desc:'rycerz odstrasza banitów', craft:'gruby mur kamienny, otwory strzelnicze, kroksztyny i blanki na koronie wieży'},
  warehouse: {name:'Skład kupiecki', cost:20, stone:4, time:12,  desc:'+60 wody, skład daniny', craft:'kamienny spichlerz z ciosami w narożach, wyciągiem towarowym i rampą załadunkową'},
  barracks:  {name:'Koszary wojska',cost:14, stone:4, time:11,  desc:'szkolą rycerzy, włóczników i łuczników', craft:'kamienny dwór wojenny za palisadą z zaostrzonych pali, plac ćwiczeń i namiot obozowy'},
  demolish:  {name:'Rozbiórka',      cost:0,  stone:0, time:0,   desc:'usuwa drogę lub budynek', craft:'rozbiórka ręczna: kilof, dźwignie i odzyskiwanie budulca'}
};
var TOOL_ORDER = ['road','wind','cistern','quarry','refinery','greenhouse','bakery','house','tower','warehouse','barracks','demolish'];
/* tożsamość wizualna budynku: własny kolor + znak cechowy na szyldzie,
   ten sam kolor na minimapie i pasku budowy — typ rozpoznajesz z daleka,
   a nie dopiero po kliknięciu. Chaty są jedyne ze złotą strzechą. */
var IDENTITY = {
  warehouse:{color:'#e07b24', sign:'coin'},    /* pomarańczowy znak kupców, dach łupkowy */
  house:    {color:'#d9a84e', sign:'house'},   /* złota strzecha, domowy znak */
  wind:     {color:'#19b8a6', sign:'drop', mast:2.08},    /* turkus: wieża rosy */
  cistern:  {color:'#2f7fc4', sign:'wave'},    /* błękit: zapas wody */
  refinery: {color:'#e2481e', sign:'flame'},   /* czerwień ognia huty */
  greenhouse:{color:'#58b368',sign:'wheat'},   /* zieleń oranżerii */
  bakery:   {color:'#b85c38', sign:'bread'},   /* terakota piekarni */
  quarry:   {color:'#9a86c8', sign:'block'},   /* fiolet kamieniołomu */
  tower:    {color:'#7f8ea3', sign:'shield', mast:2.02},  /* stalowa szarość wieży */
  barracks: {color:'#a83226', sign:'swords'}   /* głęboka czerwień koszar */
};

/* ---------- 30 nowych budynków: dane + efekty (fx) ----------
   Każdy działa tylko przy drodze do składu, jak reszta lenna.
   fx sumuje bldFx() z limitami, żeby spam jednym budynkiem
   nie łamał balansu. Kategorie porządkują pasek budowy. */
var BUILD_CATS=[['podstawowe','⭐ Podstawowe'],['woda','💧 Woda i żywność'],
  ['rzemioslo','🔨 Rzemiosło'],['miasto','🏘 Zaplecze'],['wojsko','⚔ Obrona']];
/* [typ, nazwa, kategoria, woda, kamień, czas, kształt, kolor, znak, opis, budowa, fx] */
var NEW_BUILDINGS=[
 ['studnia','Studnia głębinowa','woda',14,3,9,'arch','#2f7fc4','wave','woda: paczki 4 co ~80 s, noszą tragarze','głęboka cembrowina, kołowrót i wiadra na łańcuchu',{water:0.05}],
 ['akwedukt','Akwedukt','woda',18,5,12,'arch','#35a8c6','wave','+60 pojemności wody, paczki wody 4 noszą tragarze','kamienne łuki i rynna z patynowanej miedzi',{waterCap:60,water:0.02}],
 ['fontanna','Fontanna seniora','woda',16,4,10,'dome','#3fa9e0','drop','morale +4, paczki wody 4 noszą tragarze','misa z piaskowca i turkusowy obelisk rosy',{morale:4,water:0.015}],
 ['sad','Sad kryształowy','woda',14,2,9,'crystal','#58b368','wheat','żywność: paczki 4, noszą tragarze','rzędy kryształowych drzew owocowych pod siatką rosy',{food:0.04}],
 ['spichlerz','Spichlerz','woda',15,4,10,'hall','#d9a84e','bread','+70 pojemności żywności, jedzenie starcza na dłużej','grube ściany, wentylowane okiennice i worki kłosów',{foodCap:70,eatSave:0.10}],
 ['mlyn','Młyn żarowy','woda',17,3,11,'mill','#e8ac5c','wheat','paczki żywności 4 (tragarze) i szybsza produkcja','skrzydła z płótna i kamienie młyńskie z bazaltu',{food:0.03,prod:0.04}],
 ['wedzarnia','Wędzarnia','woda',13,3,9,'hall','#b85c38','flame','+30 pojemności żywności, paczki 4 (tragarze), morale +2','dymna izba z hakami i zapasem ziół popieliskowych',{foodCap:30,food:0.02,morale:2}],
 ['pasieka','Pasieka popielna','woda',12,2,8,'dome','#e8c96a','coin','paczki żywności 4, noszą tragarze','ule z plecionki i kwitnące krzewy agawy',{food:0.025}],
 ['ciesielnia','Warsztat ciesielski','rzemioslo',13,2,9,'hall','#a9743f','block','budowniczy +8% szybciej, paczki budulca 4 (tragarze)','piły, strugi i stosy belek na kozłach',{builder:0.08,stone:0.015}],
 ['cegielnia','Cegielnia','rzemioslo',14,3,10,'hall','#c05a2e','flame','budulec: paczki 4, noszą tragarze','piec kręgowy i formy do cegieł z gliny popieliskowej',{stone:0.035}],
 ['kuznia','Kuźnia','rzemioslo',16,4,11,'hall','#8a8f96','swords','szkolenie wojska +15%, praca +2%','palenisko, miechy i kowadło z meteorytowego żelaza',{train:0.15,work:0.02}],
 ['warsztat','Warsztat tragarzy','rzemioslo',13,2,9,'hall','#6e5a8c','block','tragarze +7% szybciej','lekkie kosze, pasy i wózki na szerokich kołach',{porter:0.07}],
 ['szklarnia','Szklarnia kryształów','rzemioslo',18,4,12,'dome','#35d8c6','drop','produkcja wież, oranżerii i kamieniołomów +6%','kopuła z kryształowego szkła i rynny rosy',{prod:0.06}],
 ['destylarnia','Destylarnia rosy','rzemioslo',17,3,11,'tower','#19b8a6','drop','woda: paczki 4, noszą tragarze','miedziane alembiki i chłodnice z turkusu',{water:0.04}],
 ['mennica','Mennica Gildii','rzemioslo',20,5,13,'hall','#ff8f2e','coin','budulec z przetopu żużla: paczki 4 (tragarze)','prasy mennicze i skarbiec za żelaznymi drzwiami',{stone:0.02}],
 ['karczma','Karczma','miasto',15,3,10,'hall','#c98f3e','house','morale +6','dębowe ławy, beczki i szyld z żaropyłem',{morale:6}],
 ['targ','Targ kupiecki','miasto',16,3,10,'arch','#e07b24','coin','żywność od kupców: paczki 4 (tragarze)','kramy Gildii pod płóciennymi daszkami',{food:0.02}],
 ['kaplica','Kaplica rosy','miasto',15,4,11,'tower','#2a7a8c','drop','morale +5, hałas szybciej cichnie','wieżyczka z dzwonem rosy i witraż z turkusu',{morale:5,noiseDecay:0.18}],
 ['szkola','Szkoła kasztelana','miasto',16,4,11,'hall','#7f8ea3','house','tempo pracy +5%','tablice, mapy lenna i ławki dla młodych poddanych',{work:0.05}],
 ['laznia','Łaźnia','miasto',14,3,10,'dome','#3fa9e0','wave','morale +4, picie zużywa mniej wody','kamienne wanny i piec na żaropyłowe brykiety',{morale:4,drinkSave:0.12}],
 ['teatr','Teatr wędrowny','miasto',15,3,10,'arch','#a8326e','coin','morale +7','scena z desek, kurtyna i maski seniorów',{morale:7}],
 ['ratusz','Ratusz lenna','miasto',30,8,16,'tower','#655876','shield','praca +4%, morale +3','wieża zegarowa i sala rady kasztelana',{work:0.04,morale:3}],
 ['dzwonnica','Dzwonnica ciszy','miasto',18,5,12,'tower','#9a86c8','shield','hałas cichnie znacznie szybciej, morale +3','gruby mur tłumiący i dzwon o niskim tonie',{noiseDecay:0.30,morale:3}],
 ['baszta','Baszta łuczników','wojsko',18,5,12,'tower','#a83226','shield','zasięg wież rycerza +0,5 pola','blanki, strzelnice i zapas strzał z piórami turkusu',{tower:0.5}],
 ['palisada','Palisada graniczna','wojsko',14,4,10,'arch','#7d5630','swords','banici poruszają się 6% wolniej','zaostrzone pale i rów z kolcami agawy',{raiderSlow:0.06}],
 ['lazaret','Lazaret','wojsko',16,4,11,'hall','#e8e2d4','house','wojsko samo leczy rany w lenna','łóżka, zioła Elowen i czysta woda w beczkach',{heal:0.03}],
 ['stajnia','Stajnia','wojsko',17,4,11,'hall','#8a6238','swords','wojsko +8% szybciej, tragarze +3%','boksy, siodła i wozy zaprzężone w muły popieliskowe',{soldier:0.08,porter:0.03}],
 ['obserwatorium','Obserwatorium','wojsko',28,7,15,'dome','#4a2c4e','coin','zasięg wież +0,3','kopuła z mosiężnym teleskopem Gildii',{tower:0.3}],
 ['pomnik','Pomnik seniora','wojsko',24,8,15,'crystal','#e8ac5c','coin','morale +5','obelisk z bazaltu ze złotym słońcem Aurona',{morale:5}],
 ['latarnia','Latarnia żaropyłu','wojsko',26,6,14,'tower','#ff8f2e','flame','zasięg wież +0,4, morale +2','wieża z płomieniem żaropyłu widocznym z popielisk',{tower:0.4,morale:2}],
 /* ✦ budynek wyłącznie z karty odkrycia (moduł 25): w katalogu tylko
    w etapie, w którym wylosowano Zbrojownię pierścienia */
 ['zbrojownia','Zbrojownia pierścienia','podstawowe',18,5,12,'hall','#a83226','swords','✦ odkrycie: szkolenie +8%, wojsko +4% (łańcuch broni)','stojaki włóczni i łuków, skórzane tarcze i kuźnia pierścienia',{train:0.08,soldier:0.04}],
 /* ✦ budynki unikalne światów misji 11-20: w katalogu tylko w swoim
    świecie (po ukończeniu misji także w wolnej grze), malowane
    sprite'y spr-<typ>.webp, efekty przez fx jak dodatki */
 ['icecistern','Lodowa cysterna','podstawowe',16,4,11,'dome','#7fc9e8','wave','świat lodu: +70 pojemności wody, paczki wody 4 (tragarze), mróz nie ścina zapasów','śnieżna kopuła, sople i kryształy lodu przy cembrowinie',{waterCap:70,water:0.03}],
 ['lavaforge','Lawowa kuźnia','podstawowe',18,5,12,'hall','#e2481e','flame','świat ognia: szkolenie +12%, produkcja +4%, wstrząsy ujarzmione','bazaltowe ściany, kanał lawy i miechy z żaroodpornej skóry',{train:0.12,prod:0.04}],
 ['boatport','Port łodzi','podstawowe',17,4,11,'arch','#2f7fc4','wave','świat morza: tragarze +8%, paczki żywności 4 (tragarze), przypływ w całości','drewniany pomost, łódź z żaglem i beczki na nabrzeżu',{porter:0.08,food:0.025}],
 ['stormmill','Burzowy młyn','podstawowe',16,3,11,'mill','#e8c96a','wheat','świat burzy: paczki żywności 4 (tragarze), produkcja +4%, burza mieli zamiast niszczyć','wielkie żagle wiatraka i worki kłosów przy drzwiach',{food:0.035,prod:0.04}],
 ['deepmine','Kopalnia głębinowa','podstawowe',18,5,13,'crystal','#9a86c8','block','świat głębi: budulec paczki 4 (tragarze), budowniczy +6%','szyb z kołowrotem, wózki na szynach i kryształy w skale',{stone:0.04,builder:0.06}],
 ['guildbank','Bank Gildii','podstawowe',20,5,13,'hall','#ff8f2e','coin','świat handlu: budulec paczki 4 (tragarze), morale +3, kontrakty mnożone','kamienna kantorownia, waga i skarbiec za żelaznymi drzwiami',{stone:0.03,morale:3}],
 ['keep','Twierdza','podstawowe',24,7,15,'tower','#7f8ea3','shield','świat oblężenia: zasięg wież +0,6, banici 8% wolniej, fale łamane','gruby mur, blanki, czerwone sztandary i palisada kolców',{tower:0.6,raiderSlow:0.08}],
 ['greengate','Wrota zieleni','podstawowe',20,5,13,'arch','#58b368','drop','świat ogrodu: morale +5, hałas cichnie szybciej, ryjowiec śpi','kamienny pierścień w bluszczu, runy rosy i latarnie ogrodu',{morale:5,noiseDecay:0.22}],
 ['arena','Arena frakcji','podstawowe',20,5,13,'arch','#a8326e','swords','świat frakcji: morale +4, szkolenie +8%','palisada areny, trybuna i sztandary turkusu przeciw czerwieni',{morale:4,train:0.08}],
 ['worldthrone','Tron światów','podstawowe',30,9,17,'crystal','#e8ac5c','coin','finał: morale +6, produkcja +5%, wielki ryjowiec uspokojony','pawilon na czterech filarach z kryształami światów i tronem',{morale:6,prod:0.05}]
];
NEW_BUILDINGS.forEach(function(n){
  DEFS[n[0]]={name:n[1],cat:n[2],cost:n[3],stone:n[4],time:n[5],shape:n[6],color:n[7],
              desc:n[9],craft:n[10],fx:n[11]};
  IDENTITY[n[0]]={color:n[7],sign:n[8]};
  var SIGN_GLYPH={wave:'≋',drop:'💧',wheat:'🌾',bread:'🍞',flame:'🔥',coin:'✦',
    block:'▦',swords:'⚔',house:'⌂',shield:'🛡'};
  ICONS[n[0]]=roofIcon('#c9a876','#9a7a4e',n[7],
    '<circle cx="24" cy="26" r="7" fill="rgba(24,12,5,0.85)"/>'+
    '<text x="24" y="30.5" text-anchor="middle" font-size="9.5" fill="#fff3df">'+(SIGN_GLYPH[n[8]]||'✦')+'</text>');
  TOOL_ORDER.push(n[0]);
});
/* ===== katalog po dissie agentów =====
   Główny tryb ma 12 narzędzi (10 budynków + droga + rozbiórka).
   Funkcjonalne dodatki odblokowuje dopiero późny scenariusz
   Granica seniora. Teatr, pomnik i dekoracje morale (+2%) są
   usunięte z katalogu na stałe; definicje zostają tylko po to,
   żeby stare zapisy z już postawionymi budynkami dalej działały. */
var CORE_TOOLS=['road','wind','cistern','quarry','refinery','greenhouse','bakery','house','tower','warehouse','barracks','demolish'];
var LATE_TOOLS=['studnia','akwedukt','fontanna','sad','spichlerz','mlyn','wedzarnia','pasieka',
  'ciesielnia','cegielnia','kuznia','warsztat','szklarnia','destylarnia','mennica',
  'karczma','targ','kaplica','szkola','dzwonnica','baszta','palisada','lazaret','stajnia'];
var CUT_TOOLS=['laznia','teatr','ratusz','obserwatorium','pomnik','latarnia'];
function lateToolsUnlocked(){
  /* dodatki odblokowane misją 5 zostają na stałe: kolejne misje
     i wolna gra nie tracą katalogu (niespójność z audytu logiki) */
  if(typeof CAMP!=='undefined'&&CAMP.done&&CAMP.done['m5']) return true;
  return !!(typeof S!=='undefined'&&S&&SCENARIOS[S.scenario]&&SCENARIOS[S.scenario].lateTools);
}
/* budynki unikalne światów 11-20: typ -> misja, która go otwiera.
   Dostępny w swojej misji, na swojej planszy w wolnej grze i po
   ukończeniu misji wszędzie (jak dodatki z misji 5). */
var WORLD_TOOLS={icecistern:'m11',lavaforge:'m12',boatport:'m13',stormmill:'m14',
  deepmine:'m15',guildbank:'m16',keep:'m17',greengate:'m18',arena:'m19',worldthrone:'m20'};
var WORLD_TOOL_MAP={icecistern:'lodowa',lavaforge:'wulkan',boatport:'ocean',
  stormmill:'burza',deepmine:'kopalnie',guildbank:'miasto',keep:'oblezenie',
  greengate:'ogrody',arena:'frakcje',worldthrone:'tron'};
function toolAvailable(t){
  if(WORLD_TOOLS[t]){
    if(typeof S!=='undefined'&&S&&(S.mission===WORLD_TOOLS[t]||
       S.scenario===WORLD_TOOL_MAP[t])) return true;
    return !!(typeof CAMP!=='undefined'&&CAMP.done&&CAMP.done[WORLD_TOOLS[t]]);
  }
  if(t==='zbrojownia')
    return !!(typeof S!=='undefined'&&S&&S.discoveries&&
      S.discoveries.indexOf('zbrojownia')>=0);
  if(CORE_TOOLS.indexOf(t)>=0) return true;
  if(CUT_TOOLS.indexOf(t)>=0) return false;
  return lateToolsUnlocked()&&LATE_TOOLS.indexOf(t)>=0;
}
function refreshBuildCatalog(){
  if(typeof toolBtns==='undefined'||!toolBtns||!toolBtns.road) return;
  var late=toolAvailable('studnia');
  if(typeof catsRow!=='undefined'&&catsRow) catsRow.style.display=late?'':'none';
  if(!late) buildCat='podstawowe';
  setBuildCat(buildCat);
  var head=document.querySelector('#buildHead .bhTitle');
  var disc=toolAvailable('zbrojownia');
  if(head) head.textContent=late?'🔨 Budowa — rdzeń + dodatki (odblokowane na stałe)'+(disc?' + ✦ Zbrojownia':''):'🔨 Budowa — 12 narzędzi lenna'+(disc?' + ✦ Zbrojownia pierścienia':'');
}
/* suma efektów nowych budynków (tylko podłączone drogą), z limitami */
var _fxCache=null,_fxAt=-9,_fxCount=-1,_fxFor=null;
/* limity efektów jako płaska lista par raz, nie obiekt + Object.keys
   przy każdym przeliczeniu (co 0,5 s gry, profil pages26) */
var _fxCaps=[['work',0.25],['porter',0.35],['builder',0.35],['soldier',0.30],
  ['train',0.60],['prod',0.30],['morale',18],['tower',1.6],['noiseDecay',0.9],
  ['drinkSave',0.35],['eatSave',0.35],['raiderSlow',0.25]];
function bldFx(){
  if(!S||!S.buildings) return {};
  if(_fxCache&&_fxFor===S&&S.t-_fxAt<0.5&&_fxCount===S.buildings.length) return _fxCache;
  var fx={}, blds=S.buildings;
  /* pętle for i cache'owane listy kluczy fx zamiast forEach +
     Object.keys na budynek: kolejność dodawania ta sama, więc
     sumy identyczne co do bitu, tylko bez alokacji co przeliczenie */
  for(var i=0;i<blds.length;i++){
    var b=blds[i];
    if(!b.built) continue;
    var d=DEFS[b.type]; if(!d||!d.fx) continue;
    if(!buildingConnected(b)) continue;
    var keys=d._fxKeys||(d._fxKeys=Object.keys(d.fx));
    for(var j=0;j<keys.length;j++){ var k=keys[j]; fx[k]=(fx[k]||0)+d.fx[k]; }
  }
  if(typeof discoveryFx==='function'){
    var dfx=discoveryFx(), dkeys=Object.keys(dfx);
    for(var di=0;di<dkeys.length;di++){ var dk=dkeys[di]; fx[dk]=(fx[dk]||0)+dfx[dk]; }
  }
  if(typeof gateSynergy==='function'){
    var gfx=gateSynergy().fx, gkeys=Object.keys(gfx);
    for(var gi=0;gi<gkeys.length;gi++){ var gk=gkeys[gi]; fx[gk]=(fx[gk]||0)+gfx[gk]; }
    if(S.gateGuardT>0) fx.raiderSlow=(fx.raiderSlow||0)+0.08;
  }
  for(var ci=0;ci<_fxCaps.length;ci++){
    var ck=_fxCaps[ci][0];
    if(fx[ck]>_fxCaps[ci][1]) fx[ck]=_fxCaps[ci][1];
  }
  _fxCache=fx; _fxAt=S.t; _fxCount=S.buildings.length; _fxFor=S;
  return fx;
}

/* łańcuchy produkcji jako dane: wejście -> budynek -> wyjście */
var CHAINS = [
  {from:'popielisko', via:'refinery', to:'warehouse', ware:'spice'},
  {from:'greenhouse', via:'bakery',   to:'warehouse', ware:'food'},
  {from:'quarry',     via:null,       to:'warehouse', ware:'stone'},
  {from:'wind',       via:null,       to:'cistern',   ware:'water'}
];
var TOWER_RANGE = 4.6;
function towerRange(){ return TOWER_RANGE+(typeof bldFx==='function'?(bldFx().tower||0):0); }

