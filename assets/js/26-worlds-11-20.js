/* Żaropył — moduł JS 26: światy misji 11-20 (akty IV-VI).
   Każdy świat ma własną zagadkę logiczną w panelu Bramy, okresowe
   zdarzenie świata (mróz, wstrząs, przypływ, burza...), unikalny
   budynek i jednostkę (dane: moduły 04/06) oraz filmik intro
   z malowanymi sprite'ami budynku i jednostki, kwestią lektora
   PL/EN tym samym głosem (Boomy Mountain) i napisami.
   Zagadka jest celem głównym misji: zła odpowiedź kosztuje hałas
   i morale, dobra prowadzi dalej; rozwiązanie daje nagrodę świata. */
"use strict";
var WORLD_MISSION_BUILDING={m11:'icecistern',m12:'lavaforge',m13:'boatport',
  m14:'stormmill',m15:'deepmine',m16:'guildbank',m17:'keep',m18:'greengate',
  m19:'arena',m20:'worldthrone'};
var WORLD_MISSION_UNIT={m11:'frostscout',m12:'lavaminer',m13:'sailor',
  m14:'stormrider',m15:'digger',m16:'merchant',m17:'shieldbearer',
  m18:'druid',m19:'standardbearer',m20:'slayer'};
var WORLD_SCENARIO_MISSION={lodowa:'m11',wulkan:'m12',ocean:'m13',burza:'m14',
  kopalnie:'m15',miasto:'m16',oblezenie:'m17',ogrody:'m18',frakcje:'m19',tron:'m20'};
function worldMissionId(){
  if(!S) return null;
  if(S.mission&&WORLD_MISSION_BUILDING[S.mission]) return S.mission;
  return WORLD_SCENARIO_MISSION[S.scenario]||null;
}
/* jawne tłumaczenie tekstów światów 11-20 w miejscu renderu:
   panel zagadki i logi nie czekają na obserwatora DOM modułu 22,
   więc EN pokazuje tytuł, pytanie i odpowiedzi od razu po angielsku,
   a po przełączeniu języka panel rysuje się od nowa (html zależy
   od języka, więc porównanie box._html wykrywa zmianę) */
function trW(s){
  return (typeof LANG!=='undefined'&&LANG==='en'&&typeof trText==='function')
    ?trText(s):s;
}
function langIsEn(){ return typeof LANG!=='undefined'&&LANG==='en'; }
/* ---------- zagadki światów: 3 kroki logiki, wskazówka w pytaniu ----------
   steps: [pytanie, [opcje], indeks dobrej]; reward: opis + fx jak
   wydarzenia decyzji (applyEventFx) albo reveal złoża. */
var WORLD_PUZZLES={
 m11:{title:'Zagadka glyphów wrót',ico:'❄',
  intro:'Na lodowym pierścieniu świecą cztery glyphy. Kronika Elowen mówi: woda płynie od księżyca do słońca, a trójkąt zawsze stoi przed falą.',
  steps:[
   ['Który glyph otwiera adres lodu jako pierwszy? Kronika: „księżyc budzi wodę”.',
    ['☀ słońce','☽ księżyc','♜ wieża'],1],
   ['Drugi znak: trójkąt stoi przed falą, więc po księżycu idzie…',
    ['≋ fala','△ trójkąt','☀ słońce'],1],
   ['Ostatnie dwa znaki w kolejności wody: fala płynie ku słońcu.',
    ['☀ potem ≋','≋ potem ☀','△ potem ☽'],1]],
  rewardTxt:'Glyphy układają się w adres lodu: +18 wody z topniejącej cysterny i cisza na lodzie.',
  fx:{water:18,noise:-15}},
 m12:{title:'Zagadka zaworów lawy',ico:'♨',
  intro:'Trzy zawory kanału lawy: czerwony podwaja żar, czarny go połowi, mosiężny dodaje jeden. Kuźnia potrzebuje żaru dokładnie 6, start to 1. Do dwójki prowadzą dwie drogi — obie są dobre.',
  steps:[
   ['Żar = 1. Który zawór pierwszy, by dojść do 6 w trzech ruchach?',
    /* czerwony (1×2=2) i mosiężny (1+1=2) oba prowadzą do 6:
       1→2→3→6 — żadna z tych dróg nie jest błędem */
    ['czerwony (×2)','czarny (÷2)','mosiężny (+1)'],[0,2]],
   ['Żar = 2. Drugi ruch do szóstki w dwóch krokach:',
    ['czerwony (×2)','mosiężny (+1)','czarny (÷2)'],1],
   ['Żar = 3. Ostatni ruch:',
    ['mosiężny (+1)','czarny (÷2)','czerwony (×2)'],2]],
  rewardTxt:'Zawory ustawione: lawa płynie równo, +16 budulca z lawowych bloków.',
  fx:{stone:16}},
 m13:{title:'Zagadka mapy pływów',ico:'≋',
  intro:'Mapa pływów: przy księżycu w pełni przypływ idzie kanałem wschodnim, przy wietrze z południa grobla południowa tonie, a mewy zawsze lecą nad bezpieczną wodą.',
  steps:[
   ['Księżyc w pełni, wiatr z południa. Którą drogą płyną łodzie?',
    ['groblą południową','kanałem wschodnim','przez lagunę zachodnią'],1],
   ['Mewy krążą nad wyspą północną. Co to znaczy dla żeglarzy?',
    ['bezpieczna woda przy wyspie północnej','sztorm nad wyspą północną','banici na wyspie północnej'],0],
   ['Przypływ cofa się o świcie. Kiedy łodzie wracają do portu?',
    ['w południe','o zmierzchu','przed świtem, z odpływem'],2]],
  rewardTxt:'Trasa pływów wyznaczona: +16 żywności i +12 wody przypływa do portu.',
  fx:{food:16,water:12}},
 m14:{title:'Zagadka drogi karawany',ico:'🌪',
  intro:'Karawana zostawiła znaki: trzy kamienie oznaczają wodę, jeden kamień — wydmę, a cień skały o świcie wskazuje ukrytą żyłę.',
  steps:[
   ['Na rozdrożu: trzy kamienie w lewo, jeden w prawo. Gdzie woda?',
    ['w prawo','w lewo','prosto'],1],
   ['Cień skały o świcie pada na zachód. Żyła leży po stronie…',
    ['wschodniej, naprzeciw cienia','zachodniej, w cieniu','północnej'],0],
   ['Burza idzie z południa. Karawana chowa się…',
    ['na szczycie wydmy','za skałą od strony północnej','na otwartej równinie'],1]],
  rewardTxt:'Karawana odnaleziona, a ukryta żyła żaropyłu odsłonięta na mapie.',
  fx:{food:10},reveal:true},
 m15:{title:'Zagadka stempli chodnika',ico:'⛏',
  intro:'Kopacze stemplują chodnik: strop trzyma się na trzech stemplach, najgrubszy idzie pod najcięższą skałę, a lampa nigdy nie stoi przy prochu kryształowym.',
  steps:[
   ['Ile stempli potrzebuje jeden przęsłowy odcinek chodnika?',
    ['jeden','dwa','trzy'],2],
   ['Najcięższa skała wisi nad środkiem. Najgrubszy stempel idzie…',
    ['pod środek stropu','przy wejściu','przy wyjściu'],0],
   ['Gdzie kopacz stawia lampę?',
    ['przy kryształach','daleko od kryształów, przy ścianie','na stemplu'],1]],
  rewardTxt:'Chodnik trzyma jak skała: +18 budulca wyjeżdża wózkami z głębi.',
  fx:{stone:18}},
 m16:{title:'Szyfr kroniki Gildii',ico:'✦',
  intro:'Księga Gildii szyfruje ceny: słońce to 10, fala to 3, wieża to 5. Kontrakt wart jest słońce i dwie fale, minus wieża.',
  steps:[
   ['Ile wart jest kontrakt: ☀ + ≋ + ≋ − ♜?',
    ['11','16','21'],0],
   ['Kazimir płaci dwiema wieżami i falą. Ile to razem?',
    ['10','13','16'],1],
   ['Bank przyjmuje tylko sumy parzyste. Która wpłata przejdzie?',
    /* sumy 13 / 15 / 18 — dokładnie jedna parzysta (pages41:
       dawne ♜+≋=8 też było parzyste, a zagadka je odrzucała) */
    ['☀ + ≋','☀ + ♜','☀ + ♜ + ≋'],2]],
  rewardTxt:'Szyfr złamany: bank wypłaca +18 budulca i +10 żywności z kontraktu.',
  fx:{stone:18,food:10}},
 m17:{title:'Zagadka sygnałów oblężenia',ico:'♜',
  intro:'Sygnały twierdzy: jeden dzwon to zbiórka, dwa to mur północny, trzy to wycieczka. Róg odpowiada tylko na dwa dzwony.',
  steps:[
   ['Banici idą od północy. Ile razy dzwoni dzwonnica?',
    ['raz','dwa razy','trzy razy'],1],
   ['Odon chce wycieczki tarczowników. Sygnał:',
    ['trzy dzwony','jeden dzwon','sam róg'],0],
   ['Róg odpowiada z przełęczy. Co usłyszał garnizon?',
    ['zbiórkę','mur północny','wycieczkę'],1]],
  rewardTxt:'Sygnały działają: następny najazd o banitę słabszy, morale +5.',
  fx:{raidWeaken:1,morale:5}},
 m18:{title:'Zagadka tonów ogrodu',ico:'❋',
  intro:'Talu uczy tonów ogrodu: niski ton to woda, średni to dom, wysoki to cisza. Zdanie ogrodu brzmi: woda, dom, cisza.',
  steps:[
   ['Pierwszy ton zdania ogrodu:',
    ['wysoki','niski','średni'],1],
   ['Drugi ton, po wodzie:',
    ['średni (dom)','niski (woda)','wysoki (cisza)'],0],
   ['Ostatni ton zdania:',
    ['niski','średni','wysoki (cisza)'],2]],
  rewardTxt:'Ogród odpowiada zdaniem: hałas −30, morale +6, +12 żywności.',
  fx:{noise:-30,morale:6,food:12}},
 m19:{title:'Zagadka sztandarów',ico:'⚔',
  intro:'Cztery sztandary: słońce seniora, moneta Gildii, dom ludu, echo Talu. Pochód areny idzie tak: senior otwiera arenę, po nim ci, którzy karmią lenno, na końcu ci, którzy słuchają popieliska. Moneta Gildii zostaje przy bramie — płaci, ale w pochodzie nie idzie.',
  steps:[
   ['Kto otwiera arenę frakcji?',
    ['Gildia','senior','Talu'],1],
   ['Po seniorze idą ci, którzy karmią lenno:',
    ['lud','Gildia','Talu'],0],
   ['Na końcu ci, którzy słuchają popieliska:',
    ['senior','Gildia','Talu'],2]],
  rewardTxt:'Sztandary ustawione: morale +8 i +14 budulca od frakcji.',
  fx:{morale:8,stone:14}},
 m20:{title:'Zagadka czterech glyphów',ico:'☀',
  intro:'Tron światów pyta czterema glyphami: lód ❄, ogień ♨, morze ≋, ogród ❋. Kronika światów: najpierw to, co zamarza, potem to, co płynie, potem to, co rośnie, na końcu to, co płonie — bo ogień budzi ryjowca.',
  steps:[
   ['Pierwszy glyph tronu:',
    ['♨ ogień','❄ lód','❋ ogród'],1],
   ['Drugi glyph, po lodzie płynie…',
    ['≋ morze','♨ ogień','❄ lód'],0],
   ['Trzeci glyph rośnie, czwarty płonie. Kolejność końca:',
    ['♨ potem ❋','❋ potem ♨','≋ potem ❋'],1]],
  rewardTxt:'Cztery glyphy świecą jednym światłem: hałas −35, morale +8, wielki ryjowiec śpi głębiej.',
  fx:{noise:-35,morale:8}}
};
function puzzleState(){
  if(!S.puzzle||typeof S.puzzle!=='object')
    S.puzzle={step:0,solved:false,mission:null};
  var mid=worldMissionId();
  if(S.puzzle.mission!==mid){
    S.puzzle={step:0,solved:false,mission:mid};
  }
  /* uszkodzony/nieaktualny zapis nie może zablokować kampanii:
     krok poza zakresem wraca na ostatni krok zagadki, zamiast
     wyrzucać błąd przy każdym renderze i zostawiać martwe
     przyciski (bloker misji 12 zgłoszony na pages38) */
  var pz=mid?WORLD_PUZZLES[mid]:null;
  if(pz&&!S.puzzle.solved){
    if(!(S.puzzle.step>=0)) S.puzzle.step=0;
    if(S.puzzle.step>=pz.steps.length) S.puzzle.step=pz.steps.length-1;
  }
  return S.puzzle;
}
/* kliknięcia odpowiedzi obsługuje JEDNA delegacja na document,
   nie listenery dopinane do przycisków przy renderze: przyciski
   mogą zostać odtworzone (render, tłumaczenie EN, przeładowanie
   panelu), a odpowiedź i tak trafia do puzzleAnswer. Dawny
   handler wisiał tylko na przyciskach z ostatniego renderu —
   gdy DOM panelu zmienił się bez zmiany cache'u html, przyciski
   wyglądały normalnie, ale nie reagowały (misja 12, PL i EN). */
var _puzzleClickBound=false;
function bindPuzzleClicks(){
  if(_puzzleClickBound) return;
  _puzzleClickBound=true;
  document.addEventListener('click',function(ev){
    var t=ev.target;
    var b=(t&&t.closest)?t.closest('#puzzleBox [data-puzzle-opt]'):null;
    if(!b) return;
    ev.preventDefault();
    /* fokus klawiatury zostaje na klikniętym przycisku: tapnięcie
       na telefonie samo fokusu nie ustawia, a po dobrej odpowiedzi
       panel rysuje nowe przyciski — puzzleAnswer wraca fokusem
       na przycisk o tym samym indeksie w kolejnym kroku */
    if(b.focus) b.focus({preventScroll:true});
    puzzleAnswer(+b.dataset.puzzleOpt,b);
  });
}
function renderPuzzle(){
  var box=document.getElementById('puzzleBox');
  if(!box) return;
  bindPuzzleClicks();
  var mid=worldMissionId();
  if(!mid||!S.started){ box.innerHTML=''; box._html=null; return; }
  var pz=WORLD_PUZZLES[mid], st=puzzleState();
  var html='<h4>'+pz.ico+' '+trW(pz.title)+'</h4><p class="fine">'+trW(pz.intro)+'</p>';
  if(st.solved){
    html+='<p class="puzzleDone" tabindex="-1">✓ '+trW('Zagadka rozwiązana.')+' '+trW(pz.rewardTxt)+'</p>';
  } else {
    var step=pz.steps[st.step];
    var en=langIsEn();
    html+='<p class="puzzleStep">'+(en?'Step ':'Krok ')+(st.step+1)+(en?' of ':' z ')+pz.steps.length+': '+trW(step[0])+'</p>'+
      '<div class="puzzleOpts">'+step[1].map(function(o,i){
        return '<button type="button" data-puzzle-opt="'+i+'">'+trW(o)+'</button>';
      }).join('')+'</div>'+
      '<p class="fine">'+trW('Zła odpowiedź: hałas +6 i morale −2. Zagadka jest celem głównym misji.')+'</p>';
  }
  /* samonaprawa: cache html zgodny, ale przycisków brak w DOM
     (panel wyczyszczony z zewnątrz) = render od nowa */
  var wantBtns=st.solved?0:pz.steps[st.step][1].length;
  if(box._html!==html||
     box.querySelectorAll('[data-puzzle-opt]').length!==wantBtns){
    box._html=html; box.innerHTML=html;
  }
}
function puzzleAnswer(i,btn){
  var mid=worldMissionId(); if(!mid) return;
  var pz=WORLD_PUZZLES[mid], st=puzzleState();
  if(st.solved) return;
  var step=pz.steps[st.step];
  if(!step) return;
  /* krok może mieć kilka poprawnych odpowiedzi (zawory misji 12:
     czerwony i mosiężny oba dają 1→2→3→6) */
  var correct=Array.isArray(step[2])?step[2].indexOf(i)>=0:i===step[2];
  if(!correct){
    S.noise=clamp(S.noise+6,0,100);
    S.morale=clamp(S.morale-2,18,100);
    log('🧩 Zagadka świata: zła odpowiedź. Popielisko odpowiada echem — hałas +6, morale −2.',true);
    try{ sfx('error',8,8,0.6); haptic(20); }catch(e){}
    var box=document.getElementById('puzzleBox');
    if(box){ box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    if(btn&&btn.focus) btn.focus({preventScroll:true});
    return;
  }
  st.step++;
  try{ sfx('complete',8,8,0.5); }catch(e){}
  if(st.step<pz.steps.length){
    log('🧩 Zagadka świata: dobry krok ('+st.step+'/'+pz.steps.length+').');
    renderPuzzle();
    focusPuzzleOpt(i);
    return;
  }
  st.solved=true;
  if(typeof applyEventFx==='function') applyEventFx({fx:pz.fx});
  if(pz.reveal){
    var bx=0,by=0,bv=-1;
    for(var yy=0;yy<GH;yy++)for(var xx=0;xx<GW;xx++)
      if(spiceAmt[yy][xx]>bv){ bv=spiceAmt[yy][xx]; bx=xx; by=yy; }
    if(typeof fogRevealArea==='function') fogRevealArea(bx,by,6);
    pulse(bx,by,'#ff8f2e');
    if(typeof alarmFocus==='function') alarmFocus(bx,by);
  }
  log('🧩 Zagadka rozwiązana: '+pz.title+'! '+pz.rewardTxt);
  hintFlash('🧩 Zagadka świata rozwiązana: '+pz.rewardTxt);
  if(typeof narrate==='function') narrate('puzzleSolved');
  if(typeof autosave==='function') autosave(true);
  renderPuzzle();
  focusPuzzleOpt(i);
  if(typeof checkMission==='function') checkMission();
}
/* po przerysowaniu panelu fokus wraca na przycisk o indeksie
   klikniętej odpowiedzi (albo na komunikat rozwiązania), zamiast
   ginąć na body — klawiatura i czytnik ekranu nie gubią miejsca */
function focusPuzzleOpt(i){
  var box=document.getElementById('puzzleBox');
  if(!box) return;
  var target=box.querySelector('[data-puzzle-opt="'+i+'"]')||
    box.querySelector('[data-puzzle-opt="0"]')||
    box.querySelector('.puzzleDone');
  if(target&&target.focus) target.focus({preventScroll:true});
}

/* ---------- zdarzenia światów: klimat planszy co ~75 s ----------
   Bez unikalnego budynku świata zdarzenie kosztuje zapasy/hałas,
   z budynkiem zamienia się w korzyść. Małe liczby, pierwszy raz
   po 90 s — klimat, nie softlock. */
var WORLD_EVENTS={
 m11:{name:'Mróz ścina wieże rosy',bad:{water:-7},badTxt:'mróz ścina wieże rosy: −7 wody (lodowa cysterna by to powstrzymała)',
      good:{water:6},goodTxt:'lodowa cysterna topi zapas: +6 wody mimo mrozu'},
 m12:{name:'Wstrząs głębi',bad:{noise:10},badTxt:'wstrząs głębi budzi popielisko: hałas +10 (lawowa kuźnia ujarzmia wstrząsy)',
      good:{stone:8},goodTxt:'lawowa kuźnia łapie wstrząs w bloki: +8 budulca'},
 m13:{name:'Przypływ Morza Rosy',bad:{food:5},badTxt:'przypływ przynosi trochę żywności: +5 (port łodzi łapie go w całości)',
      good:{water:10,food:8},goodTxt:'port łodzi łapie przypływ: +10 wody i +8 żywności'},
 m14:{name:'Burza piaskowa',bad:{food:-6},badTxt:'burza zasypuje zapasy: −6 żywności (burzowy młyn mieli w burzy)',
      good:{food:9},goodTxt:'burzowy młyn mieli wiatrem burzy: +9 żywności'},
 m15:{name:'Zawał w chodniku',bad:{stone:-6},badTxt:'zawał zasypuje chodnik: −6 budulca na odgruzowanie (kopalnia uprzedza zawały)',
      good:{stone:10},goodTxt:'kopalnia głębinowa wyprzedza zawał: +10 budulca z nowej żyły'},
 m16:{name:'Kontrakt miasta',bad:{stone:5},badTxt:'kontrakt miasta płaci: +5 budulca (bank Gildii mnoży kontrakty)',
      good:{stone:12,food:6},goodTxt:'bank Gildii mnoży kontrakt: +12 budulca i +6 żywności'},
 m17:{name:'Fala oblężenia',bad:{noise:8},badTxt:'fala oblężenia pod murami: hałas +8 (twierdza łamie fale)',
      good:{morale:4},goodTxt:'twierdza łamie falę oblężenia: morale +4'},
 m18:{name:'Zapach ogrodów',bad:{noise:10},badTxt:'zapach ogrodów budzi ryjowca: hałas +10 (wrota zieleni go usypiają)',
      good:{noise:-12,food:6},goodTxt:'wrota zieleni śpiewają ciszę: hałas −12 i +6 żywności z ogrodu'},
 m19:{name:'Spór frakcji',bad:{morale:-4},badTxt:'spór frakcji na rynku: morale −4 (arena rozstrzyga spory)',
      good:{morale:5},goodTxt:'arena frakcji rozstrzyga spór bez wojny: morale +5'},
 m20:{name:'Oddech wielkiego ryjowca',bad:{noise:12},badTxt:'wielki ryjowiec oddycha pod tronem: hałas +12 (tron światów go uspokaja)',
      good:{noise:-10,morale:3},goodTxt:'tron światów uspokaja wielkiego ryjowca: hałas −10, morale +3'}
};
function worldTick(dt){
  if(!S||!S.started||S.over) return;
  renderPuzzle();
  refreshWorldTrainBtn();
  var mid=worldMissionId();
  if(!mid) return;
  if(S.worldEventT==null) S.worldEventT=90;
  S.worldEventT-=dt;
  if(S.worldEventT>0) return;
  S.worldEventT=75;
  var ev=WORLD_EVENTS[mid]; if(!ev) return;
  var hasB=buildingsOf(WORLD_MISSION_BUILDING[mid]).some(function(b){return b.built;});
  var fx=hasB?ev.good:ev.bad;
  if(typeof applyEventFx==='function') applyEventFx({fx:fx});
  log((hasB?'✦ ':'⚠ ')+(langIsEn()?'World: ':'Świat: ')+trW(ev.name)+
      ' — '+trW(hasB?ev.goodTxt:ev.badTxt)+'.',!hasB);
  if(mid==='m20'&&!hasB&&typeof narrate==='function') narrate('greatBurrower');
}
/* ---------- jednostka unikalna świata w panelu wojska ---------- */
function worldUnitAvailable(){
  var mid=worldMissionId();
  if(mid) return WORLD_MISSION_UNIT[mid];
  /* po ukończeniu misji jednostka zostaje w koszarach wszędzie */
  var done=Object.keys(WORLD_MISSION_UNIT).filter(function(m){
    return typeof CAMP!=='undefined'&&CAMP.done&&CAMP.done[m]; });
  return done.length?WORLD_MISSION_UNIT[done[done.length-1]]:null;
}
function refreshWorldTrainBtn(){
  var box=document.getElementById('trainBtns');
  if(!box||!S) return;
  var unit=worldUnitAvailable();
  var key=(unit||'')+'|'+(langIsEn()?'en':'pl');
  if(box._worldUnit===key){
    if(unit&&S.trainType!==unit&&
       ['knight','spearman','archer'].indexOf(S.trainType)<0&&
       Object.keys(WORLD_MISSION_UNIT).map(function(m){return WORLD_MISSION_UNIT[m];})
         .indexOf(S.trainType)>=0)
      S.trainType='knight';
    return;
  }
  box._worldUnit=key;
  var old=box.querySelector('[data-world-train]');
  if(old) old.remove();
  if(!unit) return;
  var def=UNIT_TYPES[unit];
  var b=document.createElement('button');
  b.type='button'; b.dataset.train=unit; b.dataset.worldTrain='1';
  b.innerHTML='✦ '+trW(def.name)+'<small>'+def.cost+' '+
    (langIsEn()?'food':'żywności')+' · '+trW(def.desc)+'</small>';
  b.addEventListener('click',function(){
    S.trainType=unit; refreshArmyButtons();
    log('Koszary będą szkolić: '+def.name+' ('+def.cost+' żywności, '+def.desc+').');
    if(typeof warnArmyLimitIfFull==='function') warnArmyLimitIfFull();
  });
  box.appendChild(b);
  loadSprite(unit);
  if(typeof refreshArmyButtons==='function') refreshArmyButtons();
}
/* panel zagadki w karcie Bramy + skrót z karty celu */
(function(){
  var exp=document.getElementById('expCard');
  if(exp&&!document.getElementById('puzzleBox')){
    var div=document.createElement('div');
    div.id='puzzleBox'; div.className='puzzleBox';
    /* zagadka jest celem głównym misji 11-20, więc stoi na górze
       karty Bramy (zaraz pod nagłówkiem), a nie na jej końcu za
       ekspedycjami, odkryciami i echem — na telefonie była wtedy
       ~1800 px pod krawędzią szuflady i wyglądała na uciętą */
    exp.insertBefore(div,exp.children[1]||null);
  }
  bindPuzzleClicks();
  var goalCard=document.querySelector('#side .card[data-panel="cel"]');
  if(goalCard&&!document.getElementById('btnPuzzleOpen')){
    var btn=document.createElement('button');
    btn.type='button'; btn.id='btnPuzzleOpen'; btn.className='drawerWideBtn';
    btn.textContent='🧩 Zagadka świata (panel Bramy)';
    btn.addEventListener('click',function(){
      if(window.__showSideTab) window.__showSideTab('wiecej','brama');
      if(window.__openSideDrawer) window.__openSideDrawer();
      /* cała zagadka i wszystkie odpowiedzi na ekranie telefonu:
         szuflada rozwija się do wysokiej, a panel zagadki sam
         przewija się pod nagłówek szuflady */
      document.body.classList.add('side-tall');
      renderPuzzle();
      requestAnimationFrame(function(){
        var box=document.getElementById('puzzleBox');
        if(box&&box.scrollIntoView) box.scrollIntoView({block:'start'});
      });
    });
    goalCard.appendChild(btn);
  }
})();

/* ---------- lektor światów: nowe kwestie PL/EN tym samym głosem ----------
   Nagrania narrator-v3-world-m11..m20 + puzzle + great-burrower
   i narrator-en-* tym samym głębokim głosem Boomy Mountain,
   z tą samą obróbką (kompresja, pogłos sali, głośność) co reszta. */
var WORLD_NARRATOR={
 m11:['Za bramą... cisza lodu. Woda zamarza, kasztelanie, lecz lenno nie może wyschnąć.',
      'Beyond the gate... the silence of ice. Water freezes, castellan, but the colony must not run dry.'],
 m12:['Kuźnia głębi płonie pod ziemią. Ujarzmij lawę, zanim ziemia obudzi ryjowca.',
      'The Deep Forge burns beneath the earth. Tame the lava before the ground wakes the burrower.'],
 m13:['Morze Rosy niesie łodzie tragarzy. Przypływ jest drogą... dla tych, którzy znają jego mapę.',
      'The Sea of Dew carries the porter boats. The tide is a road... for those who know its chart.'],
 m14:['Pustynia burz przesuwa złoża z wiatrem. Słuchaj karawany, kasztelanie, nie piasku.',
      'The Storm Desert moves its deposits with the wind. Listen to the caravan, castellan, not the sand.'],
 m15:['Pod kryształami ciągną się chodniki starsze niż lenno. Schodź cicho... głębia słucha.',
      'Beneath the crystals run tunnels older than the fief. Descend quietly... the deep is listening.'],
 m16:['Miasto Gildii pisze cennik światów. Kazimir już trzyma pióro. Wyprzedź go, kasztelanie.',
      'The Guild City writes the price list of worlds. Kazimir already holds the pen. Outrun him, castellan.'],
 m17:['Twierdza stoi, a Seweryn idzie falami. Mury, tarczownicy... i danina pod oblężeniem.',
      'The fortress stands, and Seweryn comes in waves. Walls, shieldbearers... and tribute under siege.'],
 m18:['Wrota zieleni otwierają się dla tych, którzy słuchają. Ogrody Talu czekają, kasztelanie.',
      'The Green Gate opens for those who listen. The Gardens of Talu await, castellan.'],
 m19:['Cztery frakcje, jeden tron i dwa sztandary. Wybierz stronę, kasztelanie... albo połącz je wszystkie.',
      'Four factions, one throne and two banners. Choose a side, castellan... or unite them all.'],
 m20:['Tron światów stoi nad gniazdem wielkiego ryjowca. Przyprowadź wszystkie światy... i bądź cicho razem z nimi.',
      'The Throne of Worlds stands above the great burrower’s nest. Bring all the worlds... and be silent together with them.']
};
if(typeof NARRATOR_LINES!=='undefined'){
  Object.keys(WORLD_NARRATOR).forEach(function(mid){
    NARRATOR_LINES['world-'+mid]={
      file:'assets/narrator-v3-world-'+mid+'.mp3',text:WORLD_NARRATOR[mid][0],cd:9999,
      en:{file:'assets/narrator-en-world-'+mid+'.mp3',text:WORLD_NARRATOR[mid][1]}};
  });
  NARRATOR_LINES.puzzleSolved={
    file:'assets/narrator-v3-puzzle.mp3',
    text:'Zagadka rozwiązana. Brama pamięta twój adres, kasztelanie.',cd:30,
    en:{file:'assets/narrator-en-puzzle.mp3',
        text:'The riddle is solved. The gate remembers your address, castellan.'}};
  NARRATOR_LINES.greatBurrower={
    file:'assets/narrator-v3-great-burrower.mp3',
    text:'Wielki ryjowiec oddycha pod tronem. Cisza, kasztelanie... cisza jest bronią.',cd:180,
    en:{file:'assets/narrator-en-great-burrower.mp3',
        text:'The great burrower breathes beneath the throne. Silence, castellan... silence is a weapon.'}};
}
/* ---------- filmik intro świata ----------
   Pełnoekranowa sekwencja jak intro gry: malowany budynek i jednostka
   świata na tle jego barwy, powolny najazd kamery, pierścień bramy,
   kwestia lektora PL/EN z napisami, pauza i pominięcie. Gra stoi
   w pauzie do końca filmiku, potem wraca odprawa misji. */
var _cineTimer=null,_cineAudio=null,_cineDone=null;
function worldCinematic(mid,onDone){
  var mission=missionById(mid);
  if(!mission){ if(onDone) onDone(); return; }
  var sc=SCENARIOS[mission.map];
  var en=(typeof LANG!=='undefined'&&LANG==='en');
  var ov=document.getElementById('ovWorldIntro');
  if(!ov){
    ov=document.createElement('div');
    ov.id='ovWorldIntro'; ov.className='overlay'; ov.hidden=true;
    ov.innerHTML='<div id="worldIntroStage">'+
      '<video id="worldIntroVideo" muted playsinline preload="auto"></video>'+
      '<div id="worldIntroBg"></div><div id="worldIntroRing" aria-hidden="true">◉</div>'+
      '<img id="worldIntroBuilding" alt=""><img id="worldIntroUnit" alt="">'+
      '<div id="worldIntroShade"></div>'+
      '<div id="worldIntroTitle"><div class="t1"></div><div class="t2"></div></div>'+
      '<div id="worldIntroSub"></div>'+
      '<div id="worldIntroBarWrap"><div id="worldIntroBar"></div></div>'+
      '<div id="worldIntroBtns"><button id="worldIntroPause" type="button">❚❚ Pauza</button>'+
      '<button id="worldIntroSkip" type="button">Pomiń filmik →</button></div></div>';
    document.body.appendChild(ov);
    document.getElementById('worldIntroSkip').addEventListener('click',endWorldCinematic);
    document.getElementById('worldIntroPause').addEventListener('click',function(){
      var vid=document.getElementById('worldIntroVideo');
      if(_cineAudio&&!_cineAudio.paused){
        _cineAudio.pause(); if(vid)vid.pause(); this.textContent='▶ Wznów';
        if(_cineTimer){ clearInterval(_cineTimer); _cineTimer=null; }
      } else if(_cineAudio){
        var pr=_cineAudio.play(); if(pr&&pr.catch)pr.catch(function(){});
        if(vid){ var vp=vid.play(); if(vp&&vp.catch)vp.catch(function(){}); }
        this.textContent='❚❚ Pauza'; startCineProgress();
      }
    });
  }
  _cineDone=onDone||null;
  var idx=CAMPAIGN.indexOf(mission);
  ov.querySelector('#worldIntroBg').style.background=
    'radial-gradient(ellipse at 50% 38%, '+(sc.tint||'rgba(255,170,80,0.15)')+
    ' 0%, rgba(24,14,10,0.92) 62%, #120a08 100%), '+
    'linear-gradient(180deg,#2c1a2e 0%,#4a2c2e 55%,#1c100c 100%)';
  var bImg=ov.querySelector('#worldIntroBuilding');
  var uImg=ov.querySelector('#worldIntroUnit');
  bImg.src='assets/spr-'+WORLD_MISSION_BUILDING[mid]+'.webp';
  uImg.src='assets/spr-'+WORLD_MISSION_UNIT[mid]+'.webp';
  [bImg,uImg].forEach(function(im){
    im.style.animation='none'; void im.offsetWidth; im.style.animation='';
  });
  /* osobny plik filmiku dla każdego świata; sprite'y zostają jako
     tło awaryjne, gdyby wideo nie ruszyło */
  var vid=ov.querySelector('#worldIntroVideo');
  vid.src='assets/intro-'+mid+'.mp4';
  vid.currentTime=0;
  var vpr=vid.play(); if(vpr&&vpr.catch)vpr.catch(function(){});
  vid.onplaying=function(){ ov.classList.add('videoOn'); };
  var tr=function(t){ return (en&&typeof trText==='function')?trText(t):t; };
  ov.querySelector('#worldIntroTitle .t1').textContent=
    (en?'MISSION ':'MISJA ')+(idx+1)+' · '+tr(mission.title).toUpperCase();
  ov.querySelector('#worldIntroTitle .t2').textContent=
    tr(sc.name)+' · '+sc.addr+' · '+tr(DEFS[WORLD_MISSION_BUILDING[mid]].name)+
    ' + '+tr(UNIT_TYPES[WORLD_MISSION_UNIT[mid]].name);
  ov.querySelector('#worldIntroSub').textContent=
    WORLD_NARRATOR[mid][en?1:0];
  ov.querySelector('#worldIntroPause').textContent='❚❚ Pauza';
  ov.querySelector('#worldIntroSkip').textContent=en?'Skip film →':'Pomiń filmik →';
  ov.hidden=false;
  if(S&&S.started){ S.paused=true;
    var bp=document.getElementById('btnPause');
    if(bp){ bp.textContent='▶'; bp.classList.add('on'); } }
  if(typeof duckGameAudio==='function') duckGameAudio(true);
  _cineAudio=new Audio('assets/narrator-'+(en?'en':'v3')+'-world-'+mid+'.mp3');
  _cineAudio.addEventListener('ended',endWorldCinematic);
  _cineAudio.addEventListener('error',function(){
    /* brak nagrania nie blokuje gry: napisy zostają 7 s */
    setTimeout(endWorldCinematic,7000);
  });
  if(typeof narratorOn!=='undefined'&&!narratorOn){
    setTimeout(endWorldCinematic,7000);
  } else {
    var pr=_cineAudio.play();
    if(pr&&pr.catch) pr.catch(function(){ setTimeout(endWorldCinematic,7000); });
  }
  startCineProgress();
}
function startCineProgress(){
  if(_cineTimer) clearInterval(_cineTimer);
  var bar=document.getElementById('worldIntroBar');
  var t0=performance.now();
  _cineTimer=setInterval(function(){
    var dur=(_cineAudio&&isFinite(_cineAudio.duration)&&_cineAudio.duration>2)
      ?_cineAudio.duration:8.5;
    var t=(_cineAudio&&_cineAudio.currentTime>0)?_cineAudio.currentTime
      :(performance.now()-t0)/1000;
    if(bar) bar.style.width=clamp(t/dur*100,0,100)+'%';
    if(t>=dur+0.4) endWorldCinematic();
  },120);
}
function endWorldCinematic(){
  var ov=document.getElementById('ovWorldIntro');
  if(!ov||ov.hidden) return;
  ov.hidden=true; ov.classList.remove('videoOn');
  var vid=document.getElementById('worldIntroVideo');
  if(vid){ vid.pause(); vid.removeAttribute('src'); vid.load(); }
  if(_cineTimer){ clearInterval(_cineTimer); _cineTimer=null; }
  if(_cineAudio){ _cineAudio.pause(); _cineAudio=null; }
  if(typeof duckGameAudio==='function') duckGameAudio(false);
  var done=_cineDone; _cineDone=null;
  if(done) done();
  else if(S&&S.started&&!S.over){
    S.paused=false;
    var bp=document.getElementById('btnPause');
    if(bp){ bp.textContent='❚❚'; bp.classList.remove('on'); }
  }
}
/* start misji 11-20: najpierw filmik świata, potem odprawa */
if(typeof startMission==='function'){
  var _startMissionOrig=startMission;
  startMission=function(i,showBrief){
    var m=CAMPAIGN[i];
    if(m&&WORLD_MISSION_BUILDING[m.id]&&missionUnlocked(i)){
      _startMissionOrig(i,false);
      if(S&&S.started&&!S.over){
        worldCinematic(m.id,function(){
          if(showBrief&&typeof showMissionBriefing==='function')
            showMissionBriefing(m);
          else if(S&&S.started&&!S.over){
            S.paused=false;
            var bp=document.getElementById('btnPause');
            if(bp){ bp.textContent='❚❚'; bp.classList.remove('on'); }
          }
          renderPuzzle(); refreshWorldTrainBtn();
          hintFlash('🧩 Zagadka świata czeka w panelu Więcej → Brama. Jednostka świata: panel Wojsko.');
        });
        return;
      }
      return;
    }
    _startMissionOrig(i,showBrief);
  };
}
/* przycisk filmiku w szczegółach misji 11-20 */
if(typeof buildSelectors==='function'){
  var _buildSelectorsOrig=buildSelectors;
  buildSelectors=function(){
    _buildSelectorsOrig();
    var m=CAMPAIGN[chosenMissionIdx];
    var actions=document.querySelector('#missionDetail .mdActions');
    if(m&&WORLD_MISSION_BUILDING[m.id]&&actions&&
       !actions.querySelector('[data-world-film]')){
      var b=document.createElement('button');
      b.type='button'; b.className='ghostbtn'; b.dataset.worldFilm='1';
      b.textContent='🎬 Filmik intro świata — lektor i napisy';
      b.addEventListener('click',function(){ worldCinematic(m.id,null); });
      actions.appendChild(b);
    }
  };
  buildSelectors();
}

/* ---------- EN: tłumaczenia światów 11-20 ----------
   Rejestrujemy frazy w EN_DICT i przebudowujemy indeks fraz, żeby
   obserwator DOM i napisy canvasa tłumaczyły nowe teksty tak samo
   jak resztę gry. */
var EN_SCENARIO_DESC={
 lodowa:'Freezing water and snowy causeways. The ice cistern holds stores when frost seals the dew towers. Tribute 110.',
 wulkan:'Lava roads and hot deposits. The lava forge turns deep heat into training pace. Tribute 120.',
 ocean:'Islands, tides and porter boats. The boat port shortens routes between islands. Tribute 110.',
 burza:'Sandstorms move the deposits. The storm mill grinds grain with the wind that destroys roads. Tribute 120.',
 kopalnie:'Underground tunnels and crystal veins. The deep mine gives stone from beneath the earth. Tribute 130.',
 miasto:'Trade, contracts and a tribute race with Kazimir. The Guild bank pays stone for orderly stores. Tribute 140.',
 oblezenie:'Seweryn besieges the fortress in bandit waves. The fortress with shieldbearers holds the pass. Tribute 130.',
 ogrody:'The green world beyond the green gate. Druids of Talu teach silence, and the gardens feed the fief. Tribute 120.',
 frakcje:'Overlord, Guild, People and Talu demand a side. The faction arena settles disputes without civil war. Tribute 150.',
 tron:'Finale: all worlds under one banner and the great burrower beneath the throne. Tribute 170.'
};

(function(){
  if(typeof EN_DICT==='undefined') return;
  var EN={
  'Akt IV':'Act IV','Akt V':'Act V','Akt VI':'Act VI','Finał światów':'Finale of Worlds',
  '🧩 Zagadka świata (panel Bramy)':'🧩 World riddle (Gate panel)',
  '🎬 Filmik intro świata — lektor i napisy':'🎬 World intro film — narrator and subtitles',
  'Pomiń filmik →':'Skip film →',
  '🧩 Zagadka świata czeka w panelu Więcej → Brama. Jednostka świata: panel Wojsko.':
    '🧩 The world riddle waits in the More panel → Gate. World unit: Army panel.',
  /* plansze światów */
  'Cisza lodu':'Silence of Ice','Kuźnia głębi':'Deep Forge','Morze Rosy':'Sea of Dew',
  'Pustynia burz':'Storm Desert','Kopalnie głębin':'Deep Mines','Miasto Gildii':'Guild City',
  'Oblężenie twierdzy':'Siege of the Fortress','Ogrody Talu':'Gardens of Talu',
  'Wojna frakcji':'War of Factions','Tron światów':'Throne of Worlds',
  /* budynki unikalne */
  'Lodowa cysterna':'Ice Cistern','Lawowa kuźnia':'Lava Forge','Port łodzi':'Boat Port',
  'Burzowy młyn':'Storm Mill','Kopalnia głębinowa':'Deep Mine','Bank Gildii':'Guild Bank',
  'Twierdza':'Fortress','Wrota zieleni':'Green Gate','Arena frakcji':'Faction Arena',
  'Tron światów':'Throne of Worlds',
  /* jednostki unikalne */
  'Lodowy zwiadowca':'Ice Scout','Lawowy górnik':'Lava Miner','Żeglarz tragarz':'Sailor Porter',
  'Burzowy jeździec':'Storm Rider','Kopacz głębin':'Deep Digger','Kupiec strażnik':'Merchant Guard',
  'Tarczownik':'Shieldbearer','Druid zieleni':'Green Druid','Chorąży frakcji':'Faction Standard-Bearer',
  'Pogromca ryjowca':'Burrower-Slayer',
  'szybki zwiad po śniegu, długa włócznia':'fast snow scout, long spear',
  'kilof i żaroodporne rękawice, twardy w zwarciu':'pickaxe and heatproof gauntlets, tough in melee',
  'noszący skrzynie marynarz, szybki na groblach':'crate-carrying sailor, fast on causeways',
  'najszybszy pościg przez burzę piaskową':'fastest pursuit through a sandstorm',
  'łopata, lampa i broda: mur w chodniku':'shovel, lamp and beard: a wall in the tunnel',
  'księga i miecz: broni składów i kontraktów':'ledger and sword: guards stores and contracts',
  'wielka tarcza: najtwardszy mur garnizonu':'great shield: the garrison’s toughest wall',
  'kostur Talu: razi z daleka, usypia popielisko':'staff of Talu: strikes from afar, calms the ashlands',
  'sztandar frakcji: morale oddziału rośnie':'faction banner: squad morale rises',
  'wielka włócznia z kryształem żaropyłu':'great spear with an emberdust crystal',
  /* cele misji 11-20 */
  'Zgromadź daninę: 110 żaropyłu':'Gather the tribute: 110 emberdust',
  'Zgromadź daninę: 120 żaropyłu':'Gather the tribute: 120 emberdust',
  'Zgromadź daninę: 130 żaropyłu':'Gather the tribute: 130 emberdust',
  'Zgromadź daninę przed Kazimirem: 140 żaropyłu':'Gather the tribute before Kazimir: 140 emberdust',
  'Zgromadź daninę pod oblężeniem: 130 żaropyłu':'Gather the tribute under siege: 130 emberdust',
  'Zgromadź daninę przed Kazimirem: 150 żaropyłu':'Gather the tribute before Kazimir: 150 emberdust',
  'Zgromadź daninę światów: 170 żaropyłu':'Gather the tribute of worlds: 170 emberdust',
  'Zbuduj lodową cysternę przeciw mrozowi':'Build an ice cistern against the frost',
  'Zbuduj lawową kuźnię':'Build a lava forge',
  'Zbuduj port łodzi tragarzy':'Build a porter boat port',
  'Zbuduj burzowy młyn':'Build a storm mill',
  'Zbuduj kopalnię głębinową':'Build a deep mine',
  'Zbuduj bank Gildii':'Build a Guild bank',
  'Zbuduj twierdzę na przełęczy':'Build a fortress on the pass',
  'Zbuduj wrota zieleni':'Build a green gate',
  'Zbuduj arenę frakcji':'Build a faction arena',
  'Postaw tron światów':'Raise the Throne of Worlds',
  'Wyszkol 2 lodowych zwiadowców (koszary)':'Train 2 ice scouts (barracks)',
  'Wyszkol 2 lawowych górników (koszary)':'Train 2 lava miners (barracks)',
  'Wyszkol 2 żeglarzy tragarzy (koszary)':'Train 2 sailor porters (barracks)',
  'Wyszkol 2 burzowych jeźdźców (koszary)':'Train 2 storm riders (barracks)',
  'Wyszkol 2 kopaczy głębin (koszary)':'Train 2 deep diggers (barracks)',
  'Wyszkol 2 kupców strażników (koszary)':'Train 2 merchant guards (barracks)',
  'Wyszkol 3 tarczowników (koszary)':'Train 3 shieldbearers (barracks)',
  'Wyszkol 2 druidów zieleni (koszary)':'Train 2 green druids (barracks)',
  'Wyszkol 2 chorążych frakcji (koszary)':'Train 2 faction standard-bearers (barracks)',
  'Wyszkol 3 pogromców ryjowca (koszary)':'Train 3 burrower-slayers (barracks)',
  'Rozwiąż zagadkę glyphów wrót (panel Więcej → Brama)':'Solve the gate glyph riddle (More panel → Gate)',
  'Rozwiąż zagadkę zaworów lawy (panel Więcej → Brama)':'Solve the lava valve riddle (More panel → Gate)',
  'Rozwiąż zagadkę mapy pływów (panel Więcej → Brama)':'Solve the tide chart riddle (More panel → Gate)',
  'Rozwiąż zagadkę drogi karawany (panel Więcej → Brama)':'Solve the caravan road riddle (More panel → Gate)',
  'Rozwiąż zagadkę stempli chodnika (panel Więcej → Brama)':'Solve the tunnel prop riddle (More panel → Gate)',
  'Rozwiąż szyfr kroniki Gildii (panel Więcej → Brama)':'Crack the Guild chronicle cipher (More panel → Gate)',
  'Rozwiąż zagadkę sygnałów oblężenia (panel Więcej → Brama)':'Solve the siege signal riddle (More panel → Gate)',
  'Rozwiąż zagadkę tonów ogrodu (panel Więcej → Brama)':'Solve the garden tone riddle (More panel → Gate)',
  'Rozwiąż zagadkę sztandarów (panel Więcej → Brama)':'Solve the banner riddle (More panel → Gate)',
  'Rozwiąż zagadkę czterech glyphów (panel Więcej → Brama)':'Solve the four-glyph riddle (More panel → Gate)',
  'Cisza lodu: hałas nigdy nie przekroczy 70%':'Silence of ice: noise never above 70%',
  'Sieć dróg i grobli: co najmniej 60 pól drogi':'Road and causeway network: at least 60 road tiles',
  'Pełne spichlerze: 50 żywności w zapasie':'Full granaries: 50 food in store',
  'Cisza w głębi: hałas nigdy nie przekroczy 75%':'Silence in the deep: noise never above 75%',
  'Zespół tragarzy: co najmniej 10 ludzi do noszenia':'Porter team: at least 10 carriers',
  'Miejskie spichlerze: 60 żywności w zapasie':'City granaries: 60 food in store',
  'Nic nie ukradziono: bank i składy nietknięte':'Nothing stolen: bank and stores untouched',
  'Powal co najmniej 8 banitów':'Down at least 8 bandits',
  'Ogrodowa cisza: hałas nigdy nie przekroczy 65%':'Garden silence: noise never above 65%',
  'Garnizon frakcji: co najmniej 6 żołnierzy':'Faction garrison: at least 6 soldiers',
  'Ukończ finał światów w 30 minut':'Finish the finale of worlds in 30 minutes',
  /* zagadki: tytuły i interfejs */
  'Zagadka glyphów wrót':'Gate Glyph Riddle','Zagadka zaworów lawy':'Lava Valve Riddle',
  'Zagadka mapy pływów':'Tide Chart Riddle','Zagadka drogi karawany':'Caravan Road Riddle',
  'Zagadka stempli chodnika':'Tunnel Prop Riddle','Szyfr kroniki Gildii':'Guild Chronicle Cipher',
  'Zagadka sygnałów oblężenia':'Siege Signal Riddle','Zagadka tonów ogrodu':'Garden Tone Riddle',
  'Zagadka sztandarów':'Banner Riddle','Zagadka czterech glyphów':'Four-Glyph Riddle',
  'Zła odpowiedź: hałas +6 i morale −2. Zagadka jest celem głównym misji.':
    'Wrong answer: noise +6 and morale −2. The riddle is a main mission goal.',
  'Zagadka rozwiązana.':'Riddle solved.',
  '🧩 Zagadka świata: zła odpowiedź. Popielisko odpowiada echem — hałas +6, morale −2.':
    '🧩 World riddle: wrong answer. The ashlands echo back — noise +6, morale −2.',
  /* światy-biomy */
  'Świat burzy: Pustynia burz':'Storm World: Storm Desert',
  'Świat głębi: Kopalnie głębin':'Deep World: Deep Mines',
  'Świat handlu: Miasto Gildii':'Trade World: Guild City',
  'Świat oblężenia: Twierdza':'Siege World: Fortress',
  'Świat frakcji: Arena sztandarów':'Faction World: Arena of Banners'
  };
  Object.keys(EN).forEach(function(k){ EN_DICT[k]=EN[k]; });
  /* odprawy i epilogi misji 11-20 w całości */
  var EN_MISSIONS={
   m11:['The gate opens an address that is not in the chronicle: a world where water freezes in the dew towers and the ashlands sleep under snow. Elowen whispers: “Ice remembers every step, castellan. Build an ice cistern, train ice scouts and solve the gate glyph riddle in the More panel → Gate.” Frost sometimes seals your water stores — the cistern stops it.',
        'The ice gave up its tribute, and the scouts returned with a map of frozen deposits. Beneath the snow something breathes more slowly than the burrower.'],
   m12:['The second address leads into heat: lava roads, hot deposits and ground that trembles louder than the ashlands. Tomasz wipes the sweat: “A lava forge, castellan, and lava miners for it. And you will set the lava valves with the riddle in the Gate panel — a mistake costs noise.” Tremors sometimes add stone and noise; the forge tames them.',
        'The Deep Forge burns with a steady fire, and the tribute flows like lava: slowly and unstoppably.'],
   m13:['Ice and fire taught you the addresses, so the gate shows the Sea of Dew: islands, tides and porters who prefer boats to causeways. Lira counts: “A boat port and sailors, castellan. And the safe tide route will be set by the tide chart riddle.” The tide sometimes brings water and food — the port catches it whole.',
        'Porter boats rock at the port, and the tribute arrived dry. The Sea of Dew knows your name now.'],
   m14:['In the Storm Desert deposits wander with the wind, and Seweryn laughs from the dunes: “Your roads, my sand!” The storm mill grinds grain with the same wind, storm riders chase bandits through the storm, and the caravan riddle will point to a hidden vein of emberdust. Storms sometimes bury stores — the mill turns them into food.',
        'The storm has passed, the mill keeps grinding, and the caravan found a vein that was on no map.'],
   m15:['Beneath the crystal hills run tunnels older than the fief. Tomasz taps the rock: “A deep mine will give stone without a quarry, and diggers with lamps will go where no porter can. Only set the tunnel props by the riddle — a wrong layout and the roof settles.” Cave-ins sometimes threaten stores; the mine warns of them.',
        'The tunnels hold, crystals glow in the carts, and the tribute rode up from the deep to the surface.'],
   m16:['The Guild builds a city at the crossing of addresses and invites two castellans: you and Kazimir. Lira opens the ledger: “A Guild bank, merchant guards and the chronicle cipher, castellan. Whoever gathers the tribute first writes the city price list.” Contracts sometimes pay in stone — the bank multiplies them.',
        'Your hand writes the city price list. Kazimir pays for a night at the inn he wanted to buy himself.'],
   m17:['Seweryn has gathered every band of the ashlands and besieges the fortress on the pass. Odon tightens his belt: “A fortress, shieldbearers and the siege signals from the riddle, castellan. Bandits come earlier and oftener — the tribute must leave under the walls’ cover.” Siege waves sometimes strike the stores; the fortress breaks them.',
        'The siege is broken, the pass is free, and Seweryn retreats with his last banner. The fortress stands.'],
   m18:['The Green Gate opens only for those who have learned to listen. Beyond it, the Gardens of Talu: food grows by itself and silence tastes of dew. Talu answers in tones: the green gate, druids and the garden tone riddle await. The scent of the gardens sometimes wakes the burrower — druids put it to sleep.',
        'The gardens gave tribute and seeds for the road. Talu bids you farewell with a sentence, not an echo: “Grow, castellan.”'],
   m19:['The overlord, the Guild, the People and Talu demand you choose a side, and Kazimir has already chosen his. The faction arena will settle the dispute with standard-bearers and tribute, not civil war. The banner riddle in the Gate panel will set your colours — reputation from the whole campaign decides who stands behind you.',
        'The faction banners hang side by side, not opposite. Kazimir lays down his arms and bows without irony for the first time.'],
   m20:['All addresses lead to one place: the Throne of Worlds above the great burrower’s nest. Auron speaks for the last time: “Ice, fire, sea, storm, deep, city, fortress and garden — bring them all, castellan. Raise the throne, train burrower-slayers and solve the four-glyph riddle. A tribute the chronicle has never seen.” The great burrower’s tremors sometimes wake the ashlands — the throne and the slayers will calm it.',
        'The great burrower falls asleep beneath the Throne of Worlds, and four crystals shine with one light. Elowen’s chronicle ends with a sentence: “The Tharune fief became a home of worlds.”']
  };
  Object.keys(EN_MISSIONS).forEach(function(mid){
    var m=missionById(mid); if(!m) return;
    EN_DICT[m.brief]=EN_MISSIONS[mid][0];
    EN_DICT[m.epi]=EN_MISSIONS[mid][1];
  });
  /* opisy plansz, budynków i zagadek: frazy z danych modułów */
  Object.keys(SCENARIOS).forEach(function(id){
    var sc=SCENARIOS[id];
    if(EN_SCENARIO_DESC[id]) EN_DICT[sc.desc]=EN_SCENARIO_DESC[id];
  });
  if(typeof EN_PHRASE_RE!=='undefined'){ EN_PHRASE_RE=null; }
  if(typeof trCache!=='undefined'&&trCache.clear) trCache.clear();
})();

/* EN: pełne teksty zagadek (wstępy, kroki, opcje, nagrody) */
(function(){
  if(typeof EN_DICT==='undefined') return;
  var EN_PUZZLES={
   m11:['Four glyphs glow on the ice ring. Elowen’s chronicle says: water flows from the moon to the sun, and the triangle always stands before the wave.',
     [['Which glyph opens the ice address first? The chronicle: “the moon wakes the water”.',['☀ sun','☽ moon','♜ tower']],
      ['Second sign: the triangle stands before the wave, so after the moon comes…',['≋ wave','△ triangle','☀ sun']],
      ['The last two signs in water order: the wave flows toward the sun.',['☀ then ≋','≋ then ☀','△ then ☽']]],
     'The glyphs form the ice address: +18 water from the melting cistern and silence on the ice.'],
   m12:['Three lava channel valves: red doubles the heat, black halves it, brass adds one. The forge needs heat of exactly 6, starting from 1. Two roads lead to two — both are right.',
     [['Heat = 1. Which valve first to reach 6 in three moves?',['red (×2)','black (÷2)','brass (+1)']],
      ['Heat = 2. Second move toward six in two steps:',['red (×2)','brass (+1)','black (÷2)']],
      ['Heat = 3. Last move:',['brass (+1)','black (÷2)','red (×2)']]],
     'Valves set: lava flows evenly, +16 building material from lava blocks.'],
   m13:['The tide chart: at full moon the tide runs through the eastern channel, with a south wind the southern causeway drowns, and gulls always fly over safe water.',
     [['Full moon, south wind. Which way do the boats sail?',['the southern causeway','the eastern channel','the western lagoon']],
      ['Gulls circle over the northern island. What does that mean for sailors?',['safe water by the northern island','a storm over the northern island','bandits on the northern island']],
      ['The tide ebbs at dawn. When do the boats return to port?',['at noon','at dusk','before dawn, with the ebb']]],
     'Tide route charted: +16 food and +12 water sail into port.'],
   m14:['The caravan left signs: three stones mean water, one stone a dune, and a rock’s shadow at dawn points to a hidden vein.',
     [['At the crossroads: three stones to the left, one to the right. Where is water?',['to the right','to the left','straight on']],
      ['At dawn the rock’s shadow falls west. The vein lies on the…',['eastern side, opposite the shadow','western side, in the shadow','northern side']],
      ['A storm comes from the south. The caravan shelters…',['on the dune top','behind the rock on its northern side','on the open plain']]],
     'Caravan found, and the hidden emberdust vein revealed on the map.'],
   m15:['Diggers prop the tunnel: the roof holds on three props, the thickest goes under the heaviest rock, and the lamp never stands by crystal powder.',
     [['How many props does one tunnel span need?',['one','two','three']],
      ['The heaviest rock hangs over the middle. The thickest prop goes…',['under the middle of the roof','by the entrance','by the exit']],
      ['Where does the digger put the lamp?',['by the crystals','far from the crystals, by the wall','on a prop']]],
     'The tunnel holds like rock: +18 building material rides out of the deep in carts.'],
   m16:['The Guild ledger ciphers prices: sun is 10, wave is 3, tower is 5. A contract is worth a sun and two waves, minus a tower.',
     [['What is the contract worth: ☀ + ≋ + ≋ − ♜?',['11','16','21']],
      ['Kazimir pays with two towers and a wave. How much is that?',['10','13','16']],
      ['The bank accepts only even sums. Which deposit passes?',['☀ + ≋','☀ + ♜','☀ + ♜ + ≋']]],
     'Cipher cracked: the bank pays +18 building material and +10 food from the contract.'],
   m17:['Fortress signals: one bell is muster, two is the northern wall, three is a sally. The horn answers only two bells.',
     [['Bandits come from the north. How many times does the bell tower ring?',['once','twice','three times']],
      ['Odon wants a shieldbearer sally. The signal:',['three bells','one bell','the horn alone']],
      ['The horn answers from the pass. What did the garrison hear?',['muster','northern wall','sally']]],
     'Signals work: the next raid is one bandit weaker, morale +5.'],
   m18:['Talu teaches garden tones: low is water, middle is home, high is silence. The garden sentence reads: water, home, silence.',
     [['First tone of the garden sentence:',['high','low','middle']],
      ['Second tone, after water:',['middle (home)','low (water)','high (silence)']],
      ['Last tone of the sentence:',['low','middle','high (silence)']]],
     'The garden answers in a sentence: noise −30, morale +6, +12 food.'],
   m19:['Four banners: the overlord’s sun, the Guild coin, the People’s home, Talu’s echo. The arena procession goes: the overlord opens the arena, then those who feed the fief, last those who listen to the ashlands. The Guild coin stays at the gate — it pays, but does not walk in the procession.',
     [['Who opens the faction arena?',['the Guild','the overlord','Talu']],
      ['After the overlord come those who feed the fief:',['the People','the Guild','Talu']],
      ['Last come those who listen to the ashlands:',['the overlord','the Guild','Talu']]],
     'Banners set: morale +8 and +14 building material from the factions.'],
   m20:['The Throne of Worlds asks with four glyphs: ice ❄, fire ♨, sea ≋, garden ❋. The chronicle of worlds: first what freezes, then what flows, then what grows, last what burns — for fire wakes the burrower.',
     [['First glyph of the throne:',['♨ fire','❄ ice','❋ garden']],
      ['Second glyph: after ice flows…',['≋ sea','♨ fire','❄ ice']],
      ['The third glyph grows, the fourth burns. The ending order:',['♨ then ❋','❋ then ♨','≋ then ❋']]],
     'Four glyphs shine with one light: noise −35, morale +8, the great burrower sleeps deeper.']
  };
  Object.keys(EN_PUZZLES).forEach(function(mid){
    var pz=WORLD_PUZZLES[mid], en=EN_PUZZLES[mid];
    EN_DICT[pz.intro]=en[0];
    EN_DICT[pz.rewardTxt]=en[2];
    pz.steps.forEach(function(step,i){
      EN_DICT[step[0]]=en[1][i][0];
      step[1].forEach(function(opt,j){ EN_DICT[opt]=en[1][i][1][j]; });
    });
  });
  EN_DICT['Krok']='Step'; EN_DICT['z']='of';
  if(typeof EN_PHRASE_RE!=='undefined') EN_PHRASE_RE=null;
  if(typeof trCache!=='undefined'&&trCache.clear) trCache.clear();
})();

/* EN: decyzje po misjach 10-19, wydarzenia misji 11-20, epilogi
   światów, zdarzenia światów, opisy budynków i biomów — pełne
   tłumaczenie tytułów i odpowiedzi (opcji), nie tylko terminów.
   Rejestracja czyta polskie źródła z modułów 04b/06/25, więc klucze
   słownika zawsze zgadzają się z danymi gry. */
(function(){
  if(typeof EN_DICT==='undefined') return;
  function regDecision(def,en){
    if(!def||!en) return;
    EN_DICT[def.title]=en[0];
    EN_DICT[def.text]=en[1];
    def.options.forEach(function(o,i){
      if(!en[2][i]) return;
      EN_DICT[o.title]=en[2][i][0];
      EN_DICT[o.desc]=en[2][i][1];
    });
  }
  var EN_DECISIONS={
   'po-m10':['Addresses that are not in the chronicle',
    'The ship is saved, and the gate shows addresses from beyond the chronicle: ice and fire wait as the first worlds. Talu asks in tones who you will be beyond the gate.',
    [['Explorer of worlds','You go beyond the gate for knowledge: builders faster, supplies at the start of later missions.'],
     ['Keeper of addresses','The addresses are the fief’s secret: raids rarer, the overlord appreciates discretion.'],
     ['Merchant of worlds','The Guild finances expeditions beyond the gate with stone and food. Tributes grow.']]],
   'po-m11':['Ice or fire',
    'Elowen closes the chronicle of ice: “The Silence of Ice taught us to listen. Now decide what you will take into the fire.”',
    [['Silence of Ice','Noise grows more slowly forever, the burrower sleeps deeper.'],
     ['Stores from the ice','Frozen cisterns melt into a water reserve for later missions.'],
     ['Scouts’ map','Ice scouts know the roads of worlds: an extra porter at the start.']]],
   'po-m12':['Heat of the forge',
    'Tomasz stills the bellows: “The Deep Forge can forge weapons, tools or Guild gold. Choose, castellan.”',
    [['Weapons for the garrison','The castellan is stronger; Kazimir and the bandits hesitate longer.'],
     ['Builders’ tools','Building in later missions is clearly faster.'],
     ['Guild gold','Stone and food at the start, tributes grow.']]],
   'po-m13':['An open port or a closed one',
    'Lira looks at the boats: “The Sea of Dew can be a trade route, a settlers’ road, or the fief’s secret.”',
    [['Trade route','Merchants pay with supplies at the start of later missions.'],
     ['Settlers of the sea','New people sail in by boat: a porter and morale.'],
     ['Secret of the sea','The sea address stays in the chronicle of silence: noise grows more slowly.']]],
   'po-m14':['Wind of the desert',
    'From the dunes returns the echo of Seweryn’s laughter. The Storm Desert is yours — decide whether it will be a mill, an outpost or a caravan market.',
    [['Storm outpost','Riders patrol the dunes: raids rarer and later.'],
     ['Mills for the people','Food and morale at the start of later missions.'],
     ['Caravan market','The Guild pays stone for the route through the desert.']]],
   'po-m15':['The deep beneath the fief',
    'Tomasz takes off his lamp helmet: “The tunnels can give stone, shelter or silence. What do you choose, castellan?”',
    [['Mining the deep','Stone at the start of later missions, louder in the ashlands.'],
     ['Shelter in the deep','People have somewhere to flee the burrower: morale and water.'],
     ['Silence of the deep','Diggers teach the fief silence: noise slower, the beast sleeps deeper.']]],
   'po-m16':['The city price list',
    'Lira closes the city ledger: “The price list is yours, castellan. The question is whether the city will be a bank, a home or a fortress of trade.”',
    [['City-bank','Contracts pay with supplies, tributes grow.'],
     ['City-home','Settlers from the whole city: porters and morale.'],
     ['The overlord’s privilege','The overlord recognises the city as a hereditary fief: a smaller tribute.']]],
   'po-m17':['After the siege',
    'Odon counts the arrows in the wall: “The fortress held. Now decide: hunt Seweryn, rebuild the pass, or take the bandits into the garrison.”',
    [['Hunt for Seweryn','Raids weaken for a long time, the overlord appreciates the victory.'],
     ['Rebuild the pass','Stone and builders for later missions.'],
     ['Amnesty for bandits','Bandits join the garrison: morale and a porter.']]],
   'po-m18':['Seeds of the garden',
    'Talu gives you seeds in a crystal hand. In tones she asks: will you sow them in the fief, give them to the Guild, or leave them to the garden?',
    [['Sowing in the fief','Food and morale grow in later missions.'],
     ['Alliance of the garden','The garden’s silence carries through the gate: noise much slower.'],
     ['Trade in seeds','The Guild pays stone and water for garden seeds.']]],
   'po-m19':['Banners side by side',
    'Kazimir lays down his arms in the arena: “The factions have chosen, cousin. There remains the Throne of Worlds and the great burrower. The question is under whose banner you will wake it.” This decision sets the finale of worlds.',
    [['Banner of the overlord','The overlord releases part of the finale tribute and adds water.'],
     ['Banner of the People','The people of the worlds stand behind you: porters and morale for the finale.'],
     ['Banner of the Guild','The Guild finances the finale with supplies. The tribute grows.'],
     ['Banner of Talu','The song of silence carries the finale: noise much slower, a smaller tribute.']]]
  };
  if(typeof DECISIONS!=='undefined')
    Object.keys(EN_DECISIONS).forEach(function(k){ regDecision(DECISIONS[k],EN_DECISIONS[k]); });
  var EN_EVENTS={
   m11:['Frost on the towers',
    'The dew towers freeze in the middle of the night. Elowen holds a block of ice: “Melt with the reserve, wait for the thaw, or listen to what the ice says?”',
    [['Melt the ice cistern','+14 water from the ice, morale −3 for the night work.'],
     ['Wait for the thaw','Silence on the ice: noise −20.'],
     ['Sell ice to the Guild','+12 stone for ice crystals.']]],
   m12:['Tremor of the deep',
    'The earth trembles, and heat sprays from the lava channel. Tomasz shouts: “The valves, castellan! Tame it, use it, or flee to the rock?”',
    [['Tame the lava','Noise −20, morale +3. The forge burns more evenly.'],
     ['Use the heat','+14 stone from lava blocks, noise +15.'],
     ['Shelter the people','Morale +5, −8 food for the halt.']]],
   m13:['Tide of the century',
    'The Sea of Dew rises higher than the causeways. Lira counts the boats: “Catch the tide, protect the stores, or send sailors for supplies?”',
    [['Catch the tide','+16 water and +8 food from the sea.'],
     ['Protect the stores','Morale +4, noise −10.'],
     ['Sailors for supplies','+14 food from the islanders.']]],
   m14:['Caravan in the storm',
    'A Guild caravan is lost in the sandstorm, and Seweryn has already seen it. Rescue it, trade, or set a trap for the bandits?',
    [['Rescue the caravan','−8 water for the caravan folk, morale +6.'],
     ['Trade in the storm','+16 stone for water and a road through the dunes.'],
     ['Trap for Seweryn','The next raid is one bandit weaker.']]],
   m15:['A voice in the tunnel',
    'From the deep of the tunnel returns the echo of steps no one took. Tomasz dims the lamp: “Listen, dig on, or close the tunnel?”',
    [['Listen to the deep','Noise −25. The echo answers in Talu’s rhythm.'],
     ['Dig on','+16 stone, noise +15.'],
     ['Close the tunnel','Morale +4, people sleep more peacefully.']]],
   m16:['Kazimir’s offer',
    'Kazimir proposes a partnership: a shared bank, a shared tribute, a shared city. Lira looks at you over the ledger.',
    [['Accept the partnership','+18 stone, but Kazimir’s tribute speeds up.'],
     ['Refuse','Morale +5. The city sees a firm hand.'],
     ['Buy out the shares','−14 food for the envoys’ feast: Kazimir’s tribute falls back by 10.']]],
   m17:['Sally beyond the walls',
    'Odon proposes a night sally of shieldbearers beyond the fortress walls. The risk is great, the reward greater.',
    [['Send the sally','The next raid is one bandit weaker, morale +3.'],
     ['Hold the walls','Noise −15, morale +2.'],
     ['Ransom for the besiegers','−14 food. The raid is delayed by a minute.']]],
   m18:['Fruit of the garden',
    'The garden trees bear fruit in a single night. Talu asks in tones: gather for the fief, leave for the birds of silence, or send through the gate?',
    [['Gather for the fief','+18 food from the garden.'],
     ['Leave for the birds of silence','Noise −30, morale +4.'],
     ['Send through the gate','+14 stone from merchants beyond the gate.']]],
   m19:['Envoys of the factions',
    'Envoys of the four factions wait in the arena. Kazimir is already speaking. Your turn, castellan.',
    [['Speak to the people','Morale +8.'],
     ['Contract with the Guild','+18 stone, Kazimir’s tribute falls back by 6.'],
     ['Song with Talu','Noise −25.']]],
   m20:['Breath of the great burrower',
    'Beneath the Throne of Worlds the earth breathes. Auron speaks quietly: “This is not an alarm, castellan. It is a question whether the worlds can be silent together.”',
    [['Silence of worlds','Noise −35, morale +5.'],
     ['Feast of worlds','−16 food, morale +10.'],
     ['Tribute of worlds','+20 stone from all the worlds, noise +10.']]]
  };
  if(typeof MISSION_EVENTS!=='undefined')
    Object.keys(EN_EVENTS).forEach(function(k){ regDecision(MISSION_EVENTS[k],EN_EVENTS[k]); });
  /* epilogi finału światów według najsilniejszej frakcji */
  if(typeof EPILOGUES_WORLDS!=='undefined'){
    var EN_EPI_WORLDS={
     senior:'The Throne of Worlds recognises the overlord, and Auron Vey proclaims Tharune the hereditary fief of every gate address. The great burrower sleeps beneath the throne, and the chronicle closes with the overlord’s seal.',
     gildia:'The Throne of Worlds becomes an exchange of addresses: Lira Voss opens factorials on every world, and tribute flows by boat, caravan and gate. The great burrower sleeps, because trade has learned silence.',
     lud:'The Throne of Worlds belongs to the people of all worlds: the fief council sits beside the castellan, and the great burrower sleeps beneath a city that carries its own water and food through the gate.',
     talu:'The Throne of Worlds sings in four tones at once. Talu sits beside the castellan and speaks in a sentence, not an echo: “The worlds hear one another. See you soon, castellan.” The great burrower sleeps deepest of all.'
    };
    Object.keys(EN_EPI_WORLDS).forEach(function(k){
      if(EPILOGUES_WORLDS[k]) EN_DICT[EPILOGUES_WORLDS[k]]=EN_EPI_WORLDS[k];
    });
  }
  /* zdarzenia klimatyczne światów (log co ~75 s) */
  var EN_WORLD_EVENTS={
   m11:['Frost seals the dew towers','frost seals the dew towers: −7 water (an ice cistern would stop it)','the ice cistern melts its reserve: +6 water despite the frost'],
   m12:['Tremor of the deep','a tremor of the deep wakes the ashlands: noise +10 (a lava forge tames tremors)','the lava forge catches the tremor in blocks: +8 stone'],
   m13:['Tide of the Sea of Dew','the tide brings a little food: +5 (a boat port catches it whole)','the boat port catches the tide: +10 water and +8 food'],
   m14:['Sandstorm','the storm buries the stores: −6 food (a storm mill grinds in the storm)','the storm mill grinds with the storm wind: +9 food'],
   m15:['Cave-in in the tunnel','a cave-in buries the tunnel: −6 stone to clear it (the mine warns of cave-ins)','the deep mine gets ahead of the cave-in: +10 stone from a new vein'],
   m16:['City contract','a city contract pays: +5 stone (a Guild bank multiplies contracts)','the Guild bank multiplies the contract: +12 stone and +6 food'],
   m17:['Siege wave','a siege wave beneath the walls: noise +8 (the fortress breaks waves)','the fortress breaks the siege wave: morale +4'],
   m18:['Scent of the gardens','the scent of the gardens wakes the burrower: noise +10 (the green gate puts it to sleep)','the green gate sings silence: noise −12 and +6 food from the garden'],
   m19:['Faction dispute','a faction dispute in the market: morale −4 (the arena settles disputes)','the faction arena settles the dispute without war: morale +5'],
   m20:['Breath of the great burrower','the great burrower breathes beneath the throne: noise +12 (the Throne of Worlds calms it)','the Throne of Worlds calms the great burrower: noise −10, morale +3']
  };
  Object.keys(EN_WORLD_EVENTS).forEach(function(mid){
    var ev=WORLD_EVENTS[mid], en=EN_WORLD_EVENTS[mid];
    if(!ev) return;
    EN_DICT[ev.name]=en[0]; EN_DICT[ev.badTxt]=en[1]; EN_DICT[ev.goodTxt]=en[2];
  });
  /* opisy i wygląd unikalnych budynków światów */
  var EN_BUILDING_DESC={
   icecistern:['ice world: +70 water capacity, water packs of 4 (porters), frost does not seal the stores','snow dome, icicles and ice crystals by the well curb'],
   lavaforge:['fire world: training +12%, production +4%, tremors tamed','basalt walls, a lava channel and heatproof leather bellows'],
   boatport:['sea world: porters +8%, food packs of 4 (porters), the tide caught whole','wooden pier, a sailing boat and barrels on the quay'],
   stormmill:['storm world: food packs of 4 (porters), production +4%, the storm grinds instead of destroying','great windmill sails and sacks of grain by the door'],
   deepmine:['deep world: stone packs of 4 (porters), builders +6%','a shaft with a winch, carts on rails and crystals in the rock'],
   guildbank:['trade world: stone packs of 4 (porters), morale +3, contracts multiplied','stone counting-house, scales and a vault behind iron doors'],
   keep:['siege world: tower range +0.6, bandits 8% slower, waves broken','thick wall, battlements, red banners and a spike palisade'],
   greengate:['garden world: morale +5, noise fades faster, the burrower sleeps','stone ring in ivy, dew runes and garden lanterns'],
   arena:['faction world: morale +4, training +8%','arena palisade, a stand and turquoise banners against red'],
   worldthrone:['finale: morale +6, production +5%, the great burrower calmed','pavilion on four pillars with world crystals and a throne']
  };
  if(typeof DEFS!=='undefined')
    Object.keys(EN_BUILDING_DESC).forEach(function(t){
      if(!DEFS[t]) return;
      EN_DICT[DEFS[t].desc]=EN_BUILDING_DESC[t][0];
      if(DEFS[t].craft) EN_DICT[DEFS[t].craft]=EN_BUILDING_DESC[t][1];
    });
  /* biomy światów misji 11-20: nazwy, chunki i zagrożenia */
  var EN_BIOMES={
   lodowy:['Ice World: Silence of Ice','silence of ice: noise −24%','frost slows outdoor work'],
   wulkaniczny:['Volcanic World: Deep Forge','deep forge: +18 stone and richer deposits','the earth trembles: noise +14%'],
   wodny:['Water World: Sea of Dew','mists of the Sea of Dew: +22 water in cisterns','damp attracts bandits'],
   burzowy:['Storm World: Storm Desert','desert wind: production and porters faster','storms bury the stores'],
   glebinowy:['Deep World: Deep Mines','deep tunnels: building faster and quieter','cave-ins threaten the stores'],
   handlowy:['Trade World: Guild City','city contracts: morale and merchant traffic','Kazimir races for the tribute'],
   oblezny:['Siege World: Fortress','fortress walls: towers see further','Seweryn’s bandit waves'],
   zielony:['Green World: Gardens of Talu','gardens of Talu: +18 food from the ally','the scent of the gardens wakes the burrower'],
   frakcyjny:['Faction World: Arena of Banners','faction banners: morale and training','faction war and Kazimir’s race'],
   zlaczone:['One Fief: Worlds United','the worlds’ legacy passes under one banner','Kazimir and the bandits come earlier than usual']
  };
  if(typeof BIOMES!=='undefined')
    Object.keys(EN_BIOMES).forEach(function(k){
      var b=BIOMES[k]; if(!b) return;
      EN_DICT[b.name]=EN_BIOMES[k][0];
      EN_DICT[b.chunk]=EN_BIOMES[k][1];
      EN_DICT[b.threat]=EN_BIOMES[k][2];
    });
  /* brakujące cele dodatkowe, etykiety blokad i frazy logów zagadki */
  var EN_EXTRA={
   'Ukończ misję w 25 minut':'Finish the mission in 25 minutes',
   'Silny garnizon: co najmniej 6 żołnierzy':'Strong garrison: at least 6 soldiers',
   'reputacja Seniora co najmniej 6':'overlord reputation at least 6',
   'reputacja Seniora co najmniej 8':'overlord reputation at least 8',
   'reputacja Talu co najmniej 6':'Talu reputation at least 6',
   'reputacja Talu co najmniej 8':'Talu reputation at least 8',
   'powal co najmniej 8 banitów w tej misji':'down at least 8 bandits in this mission',
   'ukończ misję z hałasem poniżej 70%':'finish the mission with noise below 70%',
   'ukończ misję bez żadnej kradzieży':'finish the mission with nothing stolen',
   '🧩 Zagadka świata: dobry krok':'🧩 World riddle: good step',
   'Zagadka rozwiązana':'Riddle solved',
   '🧩 Zagadka świata rozwiązana':'🧩 World riddle solved',
   'lenno, danina i honor':'fief, tribute and honour',
   'kontrakty, zapasy i budulec':'contracts, supplies and stone',
   'morale, ludzie i wolne miasto':'morale, people and a free city',
   'cisza, echo i przymierze':'silence, echo and alliance',
   'Senior Auron':'Overlord Auron'
  };
  Object.keys(EN_EXTRA).forEach(function(k){ EN_DICT[k]=EN_EXTRA[k]; });
  /* dynamiczne fragmenty: blokada decyzji i skutki decyzji */
  if(typeof EN_PATTERNS!=='undefined'){
    EN_PATTERNS.push(
     [/🔒 Wymaga: (.+) \(masz (\d+)\)\./g,'🔒 Requires: $1 (you have $2).'],
     [/woda na start \+(\d+)/g,'starting water +$1'],
     [/żywność na start \+(\d+)/g,'starting food +$1'],
     [/budulec na start \+(\d+)/g,'starting stone +$1'],
     [/tragarze na start \+(\d+)/g,'starting porters +$1'],
     [/danina ([+-]\d+)/g,'tribute $1'],
     [/morale ([+-]\d+)/g,'morale $1'],
     [/hałas ×([\d,]+)/g,'noise ×$1'],
     [/pierwszy najazd ([+-]\d+) s/g,'first raid $1 s'],
     [/najazdy co \+(\d+) s rzadziej/g,'raids every +$1 s less often'],
     [/rywal ×([\d,]+)/g,'rival ×$1'],
     [/budowa ×([\d,]+)/g,'building ×$1'],
     [/kasztelan \+(\d+) poziom/g,'castellan +$1 level'],
     [/ryjowiec śpi głębiej/g,'the burrower sleeps deeper']);
  }
  if(typeof EN_PHRASE_RE!=='undefined') EN_PHRASE_RE=null;
  if(typeof trCache!=='undefined'&&trCache.clear) trCache.clear();
  /* ekran startu budowany przed rejestracją słownika światów:
     przebuduj selektory i przetłumacz istniejący DOM jeszcze raz,
     żeby tytuły misji 11-20 były po angielsku od pierwszego kadru */
  if(typeof buildSelectors==='function') buildSelectors();
  if(typeof i18nWalk==='function'&&typeof LANG!=='undefined'&&LANG==='en')
    i18nWalk(document.body);
})();
