/* Żaropył — moduł JS 15/22: 15-ui-menu-save-narrator.js
   menu i intro, autosave, lektor filmowy (głos chroniony).
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- sterowanie grą / menu / intro ---------- */
var btnPause=document.getElementById('btnPause');
function togglePause(){
  if(S.over) return;
  S.paused=!S.paused;
  btnPause.textContent=S.paused?'▶':'❚❚';
  btnPause.classList.toggle('on',S.paused);
}
function startGame(withTutorial,forceNew){
  /* bramka intro ma pierwszeństwo przed startem i autosave */
  if(typeof introGatePending==='function'&&introGatePending()){
    showIntroGate(false); return;
  }
  var changed=S.scenario!==chosenScenario||S.mode!==chosenMode||S.opponent!==chosenOpponent||
    (S.mission||null)!==(chosenMission||null)||
    /* ♾ przełączenie endless/seeda w menu też zaczyna nową grę */
    (!!S.endless)!==(typeof chosenEndless!=='undefined'&&!!chosenEndless&&!chosenMission)||
    (S.endless&&typeof chosenSeed!=='undefined'&&chosenSeed&&chosenSeed!==S.endless.seed);
  var _freshStart=forceNew||S.over||!S.started||changed;
  /* niepodjęta decyzja kasztelana po misji blokuje świeży start:
     wraca jako modal (wybór albo świadome pominięcie z potwierdzeniem),
     zamiast ginąć w clearPendingDecision poniżej. Przyciski ekranu
     końca misji uzbrajają pominięcie wcześniej i czyszczą oczekiwanie
     dopiero po drugim, świadomym stuknięciu. */
  if(_freshStart&&typeof pendingPostDecision==='function'&&pendingPostDecision()){
    if(typeof showPendingPostDecision==='function') showPendingPostDecision();
    return;
  }
  document.getElementById('ovStart').hidden=true;
  document.getElementById('ovEnd').hidden=true;
  document.getElementById('ovIntro').hidden=true;
  stopIntroAudio();
  if(_freshStart){
    /* świadomy start nowej gry/misji kończy oczekiwanie na decyzję
       z poprzedniego ekranu (przeładowanie strony go nie kasuje) */
    if(typeof clearPendingDecision==='function') clearPendingDecision();
    logEl.innerHTML='';
    newGame(chosenScenario,chosenMode,chosenOpponent,chosenMission);
    clearAutosave();
    /* nowa gra/misja zaczyna w tempie 1× i od góry ekranu: wcześniej
       3× z poprzedniej rozgrywki przechodziło na start misji, a strona
       zostawała przewinięta po menu i ucinała HUD */
    S.speed=1;
    document.querySelectorAll('.spd').forEach(function(x){
      x.classList.toggle('on',+x.dataset.spd===1); });
    try{ window.scrollTo(0,0); }catch(e){}
    /* tooltip i hover z poprzedniej misji nie przechodzą na nową planszę */
    if(typeof hideTooltip==='function') hideTooltip();
    if(typeof tipState!=='undefined'){
      tipState.tile=null; tipState.key=null; tipState.shown=false;
      tipState.alt=false; tipState.longPress=false;
    }
    S.hover=null;
    setTool(null); cam.angle=0; cam.tAngle=0; resize(); camHomeSoon(); /* kamera na osadzie także po ułożeniu layoutu */
  }
  S.started=true;
  if(_freshStart&&typeof applyStartSystems==='function') applyStartSystems();
  document.getElementById('goalLab').textContent=S.goal;
  updateChronCard();
  refreshBuildCatalog();
  /* pierwsze 60 sekund bez instrukcji: narzędzie huty wybrane,
     dobre pola przy drodze świecą na zielono, cel mówi resztę */
  if(!withTutorial&&S.t<5&&!buildingsOf('refinery').length&&
     !S.queue.some(function(q){return q.kind==='building'&&q.type==='refinery';}))
    setTool('refinery');
  /* kronika czeka pod 📜 — start gry nie zatrzymuje się na modalu */
  if(!S.storySeen['nadanie']) S.storySeen['nadanie']=true;
  S.paused=false; btnPause.textContent='❚❚'; btnPause.classList.remove('on');
  if(withTutorial) startTutorial(); else if(!S.tool) stopTutorial();
  refreshHint(); updateHUD();
}
function startMission(i,showBrief){
  if(!missionUnlocked(i)) return;
  var m=CAMPAIGN[i];
  chosenMissionIdx=i; chosenMission=m.id;
  chosenScenario=m.map; chosenMode=m.mode; chosenOpponent=m.opp;
  buildSelectors();
  startGame(false,true);
  /* przejście z ekranu zwycięstwa pokazuje odprawę nowej misji;
     start z menu kampanii nie dubluje jej, bo cele widać w menu */
  if(showBrief&&S.started&&!S.over&&typeof showMissionBriefing==='function')
    showMissionBriefing(m);
}
/* Cache podglądów plansz: podgląd zależy tylko od scenariusza, a
   buildSelectors() wołane jest przy ładowaniu (kilka razy, moduły
   15/25/26), przy każdym kliku selektora i po misji — wcześniej
   każde wywołanie regenerowało teren wszystkich 20 plansz
   (genTerrain ×20) i ustawiało terrainDirty, nawet w zakładce
   kampanii, gdzie siatka plansz jest ukryta. Na telefonie to był
   zacinający się start menu i przycinka przy zmianie opcji.
   Teraz: podgląd rysujemy raz na planszę do canvasu 128×92
   i kopiujemy drawImage, a w zakładce kampanii w ogóle go nie
   rysujemy (panel wolnej gry jest wtedy ukryty; po przełączeniu
   na wolną grę buildSelectors rysuje podglądy z cache'u). */
var _mapPreviewCache={};
/* Pierwsze otwarcie wolnej gry generuje podglądy progresywnie:
   kilka od razu (widoczny rząd kart), reszta w porcjach między
   klatkami — stuknięcie karty trybu nie zamraża telefonu na
   czas 20 generatorów terenu. Zadania dla kart usuniętych
   z DOM (przebudowa siatki) są pomijane, a po starcie gry
   kolejka czeka do następnego otwarcia menu. */
var _previewJobs=[], _previewTimer=0;
function queueMapPreview(canvas,sc,id){
  if(id&&_mapPreviewCache[id]){
    canvas.getContext('2d').drawImage(_mapPreviewCache[id],0,0);
    return;
  }
  var g=canvas.getContext('2d');
  g.fillStyle='#241610'; g.fillRect(0,0,canvas.width,canvas.height);
  _previewJobs.push({canvas:canvas,sc:sc,id:id});
}
function schedulePreviewJobs(){
  if(_previewTimer||!_previewJobs.length) return;
  var run=function(){ _previewTimer=0; processPreviewJobs(4); schedulePreviewJobs(); };
  _previewTimer=(typeof requestIdleCallback==='function')
    ? requestIdleCallback(run,{timeout:120})
    : setTimeout(run,30);
}
function processPreviewJobs(budget){
  var start=document.getElementById('ovStart');
  if(start&&start.hidden) return; /* gra ruszyła: podglądy poczekają */
  while(budget>0&&_previewJobs.length){
    var job=_previewJobs.shift();
    if(job.canvas.isConnected===false) continue;
    drawMapPreview(job.canvas,job.sc,job.id);
    budget--;
  }
}
function drawMapPreview(canvas,sc,id){
  if(id&&_mapPreviewCache[id]){
    canvas.getContext('2d').drawImage(_mapPreviewCache[id],0,0);
    return;
  }
  var target=canvas;
  if(id){
    target=document.createElement('canvas');
    target.width=canvas.width; target.height=canvas.height;
  }
  drawMapPreviewFresh(target,sc);
  if(id){
    _mapPreviewCache[id]=target;
    canvas.getContext('2d').drawImage(target,0,0);
  }
}
function drawMapPreviewFresh(canvas,sc){
  /* podgląd planszy z prawdziwego generatora terenu: skała, popielisko,
     złoża żaropyłu i droga startowa; stan gry wraca po rysowaniu */
  var saved={rock:rock,spiceAmt:spiceAmt,spiceMax:spiceMax,SPICE_START:SPICE_START,
             valleyMask:valleyMask,passTiles:passTiles,gw:GW,gh:GH};
  GW=48; GH=34; /* podgląd zawsze bazowa plansza, też po grze endless */
  genTerrain(sc);
  var g=canvas.getContext('2d'), cw=canvas.width/GW, ch=canvas.height/GH;
  g.fillStyle='#241610'; g.fillRect(0,0,canvas.width,canvas.height);
  for(var y=0;y<GH;y++)for(var x=0;x<GW;x++){
    g.fillStyle=rock[y][x]?'#a06a3c':'#d9b47e';
    g.fillRect(x*cw,y*ch,cw+0.5,ch+0.5);
    if(spiceAmt[y][x]>0){
      g.fillStyle='rgba(255,143,46,'+(0.45+Math.min(0.55,spiceAmt[y][x]/60))+')';
      g.fillRect(x*cw+0.5,y*ch+0.5,cw-1,ch-1);
    }
  }
  if(sc.tint){ g.fillStyle=sc.tint; g.fillRect(0,0,canvas.width,canvas.height); }
  /* podgląd tylko lekko przyciemniony na pograniczu: plansze mają
     być odróżnialne w menu (zablokowane poznasz po kłódce i nazwie),
     a mgła wojny zaczyna się dopiero w grze */
  for(var fy=0;fy<GH;fy++)for(var fx=0;fx<GW;fx++){
    var fd=Math.min(dist(fx,fy,10,8.6),Math.abs(fy-9)+Math.max(0,fx-(sc.roadEnd||15))*0.7);
    var fa=clamp((fd-11)/14,0,0.34);
    if(fa>0){ g.fillStyle='rgba(9,7,18,'+fa+')'; g.fillRect(fx*cw,fy*ch,cw+0.5,ch+0.5); }
  }
  g.fillStyle='#7a5a3c';
  for(var rx=5;rx<=(sc.roadEnd||15);rx++) g.fillRect(rx*cw,9*ch+ch/2-1,cw,2);
  g.fillStyle='#e07b24'; g.fillRect(8*cw,7*ch,cw*2-1,ch*2-1);
  g.strokeStyle='rgba(36,22,16,0.85)'; g.strokeRect(8*cw+0.5,7*ch+0.5,cw*2-2,ch*2-2);
  rock=saved.rock; spiceAmt=saved.spiceAmt; spiceMax=saved.spiceMax;
  SPICE_START=saved.SPICE_START; valleyMask=saved.valleyMask; passTiles=saved.passTiles;
  GW=saved.gw; GH=saved.gh;
  terrainDirty=true;
}
function buildSelectors(){
  /* zakładki startu */
  document.querySelectorAll('#startTabs button').forEach(function(b){
    var on=b.dataset.starttab===startTab;
    b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false');
  });
  document.getElementById('campaignPanel').hidden=startTab!=='campaign';
  document.getElementById('freePanel').hidden=startTab!=='free';
  /* kampania: postęp, lista misji, szczegóły wybranej */
  var doneCount=CAMPAIGN.filter(function(m){return CAMP.done[m.id];}).length;
  var starCount=CAMPAIGN.reduce(function(s,m){return s+(CAMP.stars[m.id]||0);},0);
  document.getElementById('campProgress').textContent=
    '⚔ Kampania: misje '+doneCount+'/'+CAMPAIGN.length+' · gwiazdki '+starCount+'/'+(CAMPAIGN.length*3)+
    ' · adresy bram: '+Object.keys(SCENARIOS).filter(mapUnlocked).length+'/'+Object.keys(SCENARIOS).length;
  if(!missionUnlocked(chosenMissionIdx)) chosenMissionIdx=0;
  var list=document.getElementById('missionList'); list.innerHTML='';
  CAMPAIGN.forEach(function(m,i){
    var unlocked=missionUnlocked(i), done=!!CAMP.done[m.id];
    var b=document.createElement('button');
    b.type='button';
    b.className='missionBtn'+(i===chosenMissionIdx?' on':'')+(done?' done':'')+(unlocked?'':' locked');
    b.innerHTML='<span class="mNum">'+(unlocked?(done?'✓':(i+1)):'🔒')+'</span>'+
      '<span><span class="mTitle">Misja '+(i+1)+': '+m.title+'</span>'+
      '<span class="mSub">'+m.act+
      (m.title===SCENARIOS[m.map].name?'':' · '+SCENARIOS[m.map].name)+
      ' · danina misji '+
      (m.goal+((typeof campMods==='function')?campMods(i).goal:0))+' · '+MODES[m.mode].name+
      (m.opp==='ai'?' · rywal Kazimir':'')+
      (unlocked?'':' · 🔒 '+missionLockReason(i))+'</span></span>'+
      '<span class="mStars">'+starsText(CAMP.stars[m.id]||0)+'</span>';
    b.addEventListener('click',function(){
      if(!unlocked){
        document.getElementById('campProgress').textContent=
          '🔒 Misja '+(i+1)+' „'+m.title+'”: '+missionLockReason(i)+'.';
        return;
      }
      chosenMissionIdx=i;
      /* po wyborze lista zwija się sama: cele i start wracają na ekran */
      var mp=document.getElementById('campaignPanel');
      if(mp&&window.innerWidth<=700) mp.classList.remove('missions-open');
      buildSelectors();
    });
    list.appendChild(b);
  });
  var m=CAMPAIGN[chosenMissionIdx], who=CHARACTERS[m.who];
  var detail=document.getElementById('missionDetail');
  detail.innerHTML='<div class="mdHead"><div class="mdPort">'+portraitSVG(m.who)+'</div>'+
    '<div style="min-width:0"><h3>Misja '+(chosenMissionIdx+1)+': '+m.title+'</h3>'+
    '<p class="mdWho">'+who.name+' · '+SCENARIOS[m.map].name+' · adres bramy '+SCENARIOS[m.map].addr+' · '+MODES[m.mode].name+
    (m.opp==='ai'?' · rywal: baron Kazimir':'')+'</p></div></div>'+
    '<p class="mdBrief">'+m.brief+'</p>'+
    ((typeof MISSION_WORLDS!=='undefined'&&MISSION_WORLDS[m.id]&&
      typeof BIOMES!=='undefined'&&BIOMES[MISSION_WORLDS[m.id]])
      ? '<p class="fine">◉ Świat za bramą: <b>'+BIOMES[MISSION_WORLDS[m.id]].ico+' '+
        BIOMES[MISSION_WORLDS[m.id]].name+'</b> — '+
        BIOMES[MISSION_WORLDS[m.id]].chunk+'; zagrożenie: '+
        BIOMES[MISSION_WORLDS[m.id]].threat+
        '. Plansza przybierze barwę i florę tego świata, a jego karta będzie wśród odkryć misji.</p>'
      : (chosenMissionIdx<3
        ? '<p class="fine">◉ Misje 1–3 uczą podstaw lenna. Pierwszy inny świat otworzy brama w misji 4, a łączenie światów w jedno lenno nastąpi w misji 9.</p>'
        : ''))+
    '<p class="fine">Danina misji: <b>'+(m.goal+campMods(chosenMissionIdx).goal)+'</b>'+
    (campMods(chosenMissionIdx).goal?' (bazowa '+m.goal+', decyzje z wcześniejszych misji '+(campMods(chosenMissionIdx).goal>0?'+':'')+campMods(chosenMissionIdx).goal+')':'')+
    ' · plansza w wolnej grze: danina '+SCENARIOS[m.map].goal+
    (m.mode==='wyzwanie'?' · tryb wyzwanie: banici wcześniej i hałas ×1,2 (cel misji bez mnożnika)':'')+
    '. Cele główne muszą być spełnione naraz na końcu misji.</p>'+
    (modsSummary(campMods(chosenMissionIdx)).length
      ? '<p class="fine">🌳 Skutki decyzji z wcześniejszych misji: '+modsSummary(campMods(chosenMissionIdx)).join(' · ')+'.</p>' : '')+
    '<ul class="objList">'+m.obj.map(function(o){
      return '<li>🎯 '+objLabel(objParts(o),m.goal+campMods(chosenMissionIdx).goal)+'</li>';
    }).join('')+m.opt.map(function(o){
      return '<li class="opt">★ Cel dodatkowy: '+objParts(o).txt+'</li>';
    }).join('')+'</ul>'+
    '<div class="mdActions"><button class="bigbtn" id="btnStartMission" type="button">▶ &nbsp;'+
    (CAMP.done[m.id]?'Zagraj misję jeszcze raz':'Rozpocznij misję')+'</button></div>';
  document.getElementById('btnStartMission').addEventListener('click',function(){
    startMission(chosenMissionIdx);
  });
  /* samouczek na wierzchu kampanii, nie schowany w wolnej grze */
  var tutBtn=document.createElement('button');
  tutBtn.type='button'; tutBtn.id='btnTutorialMission';
  tutBtn.textContent='🎓 Samouczek — naucz się obiegu krok po kroku';
  tutBtn.addEventListener('click',function(){
    var mm=CAMPAIGN[chosenMissionIdx];
    chosenMission=mm.id; chosenScenario=mm.map; chosenMode=mm.mode; chosenOpponent=mm.opp;
    startGame(true,true);
  });
  detail.querySelector('.mdActions').appendChild(tutBtn);
  var resetBtn=document.createElement('button');
  resetBtn.type='button'; resetBtn.className='ghostbtn'; resetBtn.id='btnResetCampaign';
  resetBtn.textContent='🌳 Nowa kampania od zera';
  resetBtn.addEventListener('click',function(){
    if(resetBtn.dataset.armed){
      resetCampaign(); chosenMissionIdx=0; buildSelectors();
    } else {
      resetBtn.dataset.armed='1';
      resetBtn.textContent='⚠ Na pewno? Postęp, gwiazdki i decyzje znikną. Kliknij jeszcze raz.';
      setTimeout(function(){ delete resetBtn.dataset.armed;
        resetBtn.textContent='🌳 Nowa kampania od zera'; },4000);
    }
  });
  if(typeof renderDecisionTree==='function') renderDecisionTree();
  /* reset kampanii na wierzchu panelu kampanii (gra od zera 31.12:
     schowany w przewijanym drzewie był nie do znalezienia, więc stary
     zapis przeciekał do „nowej” gry) */
  var campTop=document.querySelector('.campaignTop');
  /* buildSelectors wołane wielokrotnie: stary przycisk resetu musi
     zniknąć przed wstawieniem nowego, inaczej menu rośnie o kopie */
  var oldReset=document.getElementById('btnResetCampaign');
  if(oldReset) oldReset.remove();
  if(campTop) campTop.appendChild(resetBtn);
  else detail.querySelector('.mdActions').appendChild(resetBtn);
  /* zwijana lista misji (telefon): jedna karta wybranej misji na wierzchu */
  var mToggle=document.getElementById('btnMissionListToggle');
  var mPanel=document.getElementById('campaignPanel');
  if(mToggle&&mPanel){
    var mTxt=document.getElementById('missionListToggleTxt');
    if(mTxt) mTxt.textContent='Misje kampanii';
    mToggle.setAttribute('aria-expanded',mPanel.classList.contains('missions-open')?'true':'false');
    if(!mToggle._wired){
      mToggle._wired=true;
      mToggle.addEventListener('click',function(){
        var open=mPanel.classList.toggle('missions-open');
        mToggle.setAttribute('aria-expanded',open?'true':'false');
      });
    }
  }
  /* wolna gra: siatka plansz z podglądem i zamkami kampanii */
  if(!mapUnlocked(chosenScenario)) chosenScenario='lenno';
  var grid=document.getElementById('mapGrid'); grid.innerHTML='';
  Object.keys(SCENARIOS).forEach(function(id){
    var sc=SCENARIOS[id], unlocked=mapUnlocked(id);
    var card=document.createElement('button');
    card.type='button';
    card.className='mapCard'+(id===chosenScenario?' on':'')+(unlocked?'':' locked');
    card.innerHTML=(unlocked?'':'<span class="mapLock">🔒</span>')+
      '<canvas width="128" height="92" aria-hidden="true"></canvas>'+
      '<span class="mapName">'+sc.name+'</span>'+
      '<span class="mapMeta">'+sc.addr+' · '+sc.diff+' · danina '+sc.goal+(sc.lateTools?' · dodatki':'')+
      (unlocked?'':' · misja '+(mapUnlockMission(id)+1))+'</span>';
    card.title=unlocked?sc.desc:'Odblokuj w kampanii: misja '+(mapUnlockMission(id)+1)+
      ' „'+CAMPAIGN[mapUnlockMission(id)].title+'”';
    card.addEventListener('click',function(){
      if(!unlocked){
        var unlockInfo=document.getElementById('mapUnlockInfo');
        unlockInfo.textContent=
          '🔒 „'+sc.name+'” odblokuje kampania — misja '+(mapUnlockMission(id)+1)+
          ' „'+CAMPAIGN[mapUnlockMission(id)].title+'”.';
        unlockInfo.scrollIntoView({behavior:'smooth',block:'nearest'});
        return;
      }
      chosenScenario=id; chosenMission=null; buildSelectors();
    });
    grid.appendChild(card);
    /* podgląd tylko, gdy panel wolnej gry jest widoczny: w zakładce
       kampanii siatka jest ukryta, a generowanie 20 terenów przy
       każdym buildSelectors() zacinało menu na telefonie */
    if(startTab==='free') queueMapPreview(card.querySelector('canvas'),sc,id);
  });
  /* pierwsze podglądy od razu, reszta progresywnie między klatkami */
  if(startTab==='free'){ processPreviewJobs(6); schedulePreviewJobs(); }
  function row(elId,registry,chosen,setter){
    var el=document.getElementById(elId); el.innerHTML='';
    Object.keys(registry).forEach(function(id){
      var b=document.createElement('button');
      b.type='button'; b.className='selbtn'+(id===chosen?' on':'');
      b.innerHTML='<b>'+registry[id].name+'</b>'+registry[id].desc;
      b.addEventListener('click',function(){ setter(id); buildSelectors(); });
      el.appendChild(b);
    });
  }
  row('modeRow',MODES,chosenMode,function(id){chosenMode=id;chosenMission=null;});
  row('opponentRow',OPPONENTS,chosenOpponent,function(id){chosenOpponent=id;chosenMission=null;});
  if(typeof syncEndlessUI==='function') syncEndlessUI(); /* ♾ toggle/seed (moduł 23) */
  if(typeof syncModeCards==='function') syncModeCards();
}
document.querySelectorAll('#startTabs button').forEach(function(b){
  b.addEventListener('click',function(){ startTab=b.dataset.starttab; buildSelectors(); });
});
/* start mobilny: 3 karty trybu + jedno wielkie Graj, reszta pod
   „Więcej opcji”. Karty sterują tym samym stanem co zakładki i
   przełącznik endless — zero drugiej logiki startu. */
/* pages29: etykieta i działanie wielkiego przycisku zawsze idą za
   wybraną zakładką/trybem, nie za samym istnieniem zapisu. Kampania
   z zapisem kampanii kontynuuje ten zapis; wolna gra i Endless
   zawsze startują nową grę w swoim trybie, a kontynuacja ich zapisu
   zostaje drugim przyciskiem tylko w tej zakładce, której zapis
   faktycznie wznawia. Każdy tryb ma własny slot autosave, więc
   start wolnej gry nie kasuje zapisu kampanii. */
function currentModeCard(){
  if(startTab==='campaign') return 'campaign';
  return (typeof chosenEndless!=='undefined'&&chosenEndless)?'endless':'free';
}
function syncModeCards(){
  var mode=currentModeCard();
  document.querySelectorAll('#modeCards button').forEach(function(b){
    var on=b.dataset.modecard===mode;
    b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false');
  });
  var sum=document.getElementById('modeSummary'), big=document.getElementById('btnBigPlay');
  /* przycisk kontynuacji pokazuje tylko zapis bieżącego trybu;
     refreshContinueBtn zwraca ten zapis albo null */
  var saveHere=(typeof refreshContinueBtn==='function')?refreshContinueBtn():null;
  var hasSave=!!saveHere;
  var bigContinues=hasSave&&mode==='campaign';
  if(sum){
    if(mode==='campaign'){
      var m=CAMPAIGN[chosenMissionIdx];
      sum.textContent='⚔ Misja '+(chosenMissionIdx+1)+': '+m.title+' · danina '+(m.goal+campMods(chosenMissionIdx).goal)+' żaropyłu · '+SCENARIOS[m.map].name;
    } else if(mode==='endless'){
      sum.textContent='♾ Endless: etapy daniny bez końca, mapa rośnie chunkami z seeda, dyrektor SI i duch rywala. Przegrywasz tylko, gdy lenno wyschnie.';
    } else {
      sum.textContent='🗺 '+SCENARIOS[chosenScenario].name+' · '+MODES[chosenMode].name+' · '+OPPONENTS[chosenOpponent].name+' · danina '+SCENARIOS[chosenScenario].goal;
    }
  }
  /* drugi przycisk kontynuacji tylko tam, gdzie wielki przycisk
     nie kontynuuje: wolna gra/Endless z własnym zapisem */
  document.body.classList.toggle('start-save-secondary',!!(hasSave&&!bigContinues));
  /* drugi przycisk „Kontynuuj” zmienia wysokość arkusza: kamera
     menu przekadrowuje osadę w nowy, niższy pasek mapy */
  if(typeof menuCamPreview==='function') menuCamPreview(); /* synchronicznie: arkusz zmienił wysokość teraz, kadr ma być poprawny w tej klatce */
  /* etykieta od razu w języku gry (moduł 22 ładuje się po tym,
     więc LANG czytamy w czasie wywołania): EN ma „Play”, nie
     polskie „Graj” przeoczone przez słownik przez twardą spację */
  var en=(typeof LANG!=='undefined'&&LANG==='en');
  if(big) big.innerHTML=bigContinues?(en?'▶ &nbsp;Continue campaign save':'▶ &nbsp;Kontynuuj zapis kampanii')
    :(mode==='campaign'?('▶ &nbsp;'+(en?'Play — mission ':'Graj — misja ')+(chosenMissionIdx+1))
      :(mode==='endless'?('▶ &nbsp;'+(en?'Play — Endless':'Graj — Endless'))
        :('▶ &nbsp;'+(en?'Play — free play':'Graj — wolna gra'))));
}
document.querySelectorAll('#modeCards button').forEach(function(b){
  b.addEventListener('click',function(){
    var mode=b.dataset.modecard;
    if(mode==='campaign'){ startTab='campaign'; }
    else{
      startTab='free'; chosenMission=null;
      if(typeof chosenEndless!=='undefined') chosenEndless=(mode==='endless');
    }
    buildSelectors();
  });
});
document.getElementById('btnBigPlay').addEventListener('click',function(){
  /* działanie dokładnie jak etykieta: kontynuacja tylko w kampanii
     z zapisem kampanii, w pozostałych trybach nowa gra tego trybu */
  var cont=document.getElementById('btnContinue');
  if(currentModeCard()==='campaign'&&cont&&!cont.hidden){ cont.click(); return; }
  if(startTab==='campaign'){
    var sm=document.getElementById('btnStartMission');
    if(sm) sm.click();
  } else document.getElementById('btnPlay').click();
});
document.getElementById('btnMoreStart').addEventListener('click',function(){
  var open=document.body.classList.toggle('start-more');
  this.setAttribute('aria-expanded',open?'true':'false');
  this.textContent=open?'⚙ Mniej opcji':'⚙ Więcej opcji: misje, plansze, seed, przeciwnik';
  /* arkusz rośnie/maleje: osada ma dalej wypełniać pasek nad nim */
  if(typeof menuCamPreview==='function') menuCamPreview(); /* synchronicznie: arkusz zmienił wysokość teraz, kadr ma być poprawny w tej klatce */
});
/* wybrana misja startowa: pierwsza nieukończona odblokowana */
for(var _mi=0;_mi<CAMPAIGN.length;_mi++){
  if(missionUnlocked(_mi)&&!CAMP.done[CAMPAIGN[_mi].id]){ chosenMissionIdx=_mi; break; }
  chosenMissionIdx=_mi;
}
/* klucze slotów przed pierwszym buildSelectors(): syncModeCards
   od razu pyta o zapis bieżącego trybu, żeby wielki przycisk miał
   dobrą etykietę już przy pierwszym malowaniu menu */
var AUTOSAVE_KEYS={campaign:'zaropyl-autosave-v4',
  free:'zaropyl-autosave-free-v4',endless:'zaropyl-autosave-endless-v4'};
var _autosaveCache={}, _legacyMigratedRaw=null;
buildSelectors();

/* ---------- autosave: co ok. 15 s na telefonie, 10 s na komputerze,
   okresowy w wolnej chwili (idle), wymuszony od razu — na tym urządzeniu ----------
   Zapisuje cały stan lenna (budynki, ludzi, złoża, czas), a referencje
   tragarz->budynek, budowniczy->zamówienie i żołnierz->cel zamienia na
   indeksy, żeby po wczytaniu wskazywały te same obiekty. Każdy tryb
   (kampania / wolna gra / Endless) ma własny slot: nowa gra kasuje
   tylko zapis swojego trybu, zapis kampanii przeżywa wolną grę.
   Stary wspólny slot v4 to dziś slot kampanii; zapis wolnej gry
   albo Endless znaleziony pod starym kluczem migruje do swojego. */
var autosaveT=0;
/* Okresowy autosave poza krytyczną klatką: serializacja dużego
   stanu Endless (~210–270 kB) to 7–14 ms w jednym skoku (pomiar
   pages34), a pętla wołała ją wprost w rAF — jedna zgubiona
   klatka co 15 s na telefonie. Teraz zapis czeka na idle slice
   przeglądarki (limit 2 s, potem i tak się wykonuje); bez
   requestIdleCallback (starsze Safari) setTimeout też ląduje
   między klatkami, nie w środku rysowania. Zapisy wymuszone
   (decyzja, wyjście, pagehide, schowanie karty) idą dalej
   synchronicznie przez autosave() i kasują oczekujący idle,
   żeby ten sam stan nie zapisywał się drugi raz. Format i
   częstość bez zmian — stare zapisy wczytują się jak dotąd. */
var _autosaveIdleId=0;
function scheduleAutosave(){
  if(_autosaveIdleId) return;
  var run=function(){ _autosaveIdleId=0; autosave(); };
  if(typeof requestIdleCallback==='function')
    _autosaveIdleId=requestIdleCallback(run,{timeout:2000});
  else
    _autosaveIdleId=setTimeout(run,0);
}
function cancelScheduledAutosave(){
  if(!_autosaveIdleId) return;
  if(typeof cancelIdleCallback==='function'){
    try{ cancelIdleCallback(_autosaveIdleId); }catch(e){}
  }
  clearTimeout(_autosaveIdleId);
  _autosaveIdleId=0;
}
function saveModeOf(st){ return st.mission?'campaign':(st.endless?'endless':'free'); }
function currentGameMode(){ return (S&&S.mission)?'campaign':((S&&S.endless)?'endless':'free'); }
var _lastAutosaveAt=0,_lastAutosaveSig='';
function autosave(force){
  cancelScheduledAutosave(); /* zapis teraz = oczekujący idle zbędny */
  if(!S||!S.started||S.over) return;
  /* visibilitychange i pagehide przychodzą zwykle parą: drugi
     zapis tego samego stanu to drugie synchroniczne JSON.stringify
     całego lenna (~125 kB) dokładnie w chwili zamykania gry */
  var sig=[S.t,S.tick,S.buildings.length,S.queue.length,Object.keys(S.roads).length,
    S.spice,Math.round(S.water*10),Math.round(S.food*10),Math.round(S.stone*10),
    S.porters.length,S.soldiers.length,S.raiders.length].join('|');
  var nowMs=Date.now();
  if(!force&&sig===_lastAutosaveSig&&nowMs-_lastAutosaveAt<2000) return;
  _lastAutosaveSig=sig; _lastAutosaveAt=nowMs;
  try{
    /* mapa referencji zamiast indexOf dla każdego obiektu stanu:
       na późnej planszy autosave nie skanuje budynków/kolejki
       setki razy w jednym synchronicznym zapisie */
    var refMap=(typeof Map!=='undefined')?new Map():null;
    if(refMap){
      S.buildings.forEach(function(b,i){ refMap.set(b,{__b:i}); });
      S.queue.forEach(function(q,i){ refMap.set(q,{__q:i}); });
      S.raiders.forEach(function(r,i){ refMap.set(r,{__r:i}); });
    }
    var skip={selected:1,selSoldiers:1,groups:1,hover:1,tool:1,pendingOrder:1,
      patrolFirst:1,floats:1,parts:1,pulses:1,projectiles:1,storyQueue:1,commandLog:1};
    /* kamera też jest stanem gry: po wczytaniu gracz wraca na ten
       sam kadr i obrót planszy, a nie na kąt 0 i środek osady.
       Rozmiar sceny zapisujemy razem, żeby tx/ty dało się przeskalować
       na inny ekran (obrót telefonu, pasek przeglądarki). */
    var json=JSON.stringify({v:4,at:Date.now(),spiceAmt:spiceAmt,
      fog:(typeof serializeFog==='function'?serializeFog():''),
      cam:(typeof cam!=='undefined'&&isFinite(cam.angle)&&isFinite(cam.tx))?
        {angle:cam.tAngle,tx:cam.tx,ty:cam.ty,zoom:cam.tz,sw:STAGE_W,sh:STAGE_H}:null,
      S:S},function(k,v){
      if(skip[k]) return undefined;
      if(k==='tut') return {active:false,step:0};
      if(refMap&&v&&typeof v==='object'&&!Array.isArray(this)){
        var ref=refMap.get(v); if(ref) return ref;
      }
      return v;
    });
    localStorage.setItem(AUTOSAVE_KEYS[saveModeOf(S)],json);
  }catch(e){ /* brak miejsca / tryb prywatny: gra działa dalej bez zapisu */ }
}
/* cache parsowania per slot (_autosaveCache przy kluczach wyżej):
   syncModeCards pyta o zapis przy każdym odświeżeniu menu, a JSON
   zapisu ma ~125 kB — na telefonie nie parsujemy go w kółko,
   dopóki surowy wpis się nie zmieni */
function parseAutosaveRaw(raw){
  try{
    var d=JSON.parse(raw);
    if(!d||d.v!==4||!d.S||d.S.over||!SCENARIOS[d.S.scenario]||!d.spiceAmt) return null;
    /* uszkodzony albo częściowy zapis nie może wysadzić gry po
       stuknięciu „Kontynuuj”: wymagamy rdzenia stanu, resztę
       uzupełnia normalizacja przy wczytaniu */
    var st=d.S;
    if(!Array.isArray(st.buildings)||!Array.isArray(st.porters)||
       !Array.isArray(st.soldiers)||!Array.isArray(st.raiders)||
       !Array.isArray(st.queue)||!st.roads||typeof st.roads!=='object'||
       !st.builder||typeof st.builder!=='object'||
       !st.worm||typeof st.worm!=='object') return null;
    if(!Array.isArray(d.spiceAmt)) return null;
    /* zapis sprzed większej planszy ma złoża 32×23: przyjmujemy go
       i dokładamy pogranicze z generatora przy wczytaniu */
    var oldMap=d.spiceAmt.length===23&&d.spiceAmt[0]&&d.spiceAmt[0].length===32;
    if(!oldMap){
      /* ♾ zapis endless ma większą mapę (chunki): wymiary z S.endless */
      var ew=(st.endless&&st.endless.gw)||48, eh=(st.endless&&st.endless.gh)||34;
      if(d.spiceAmt.length!==eh) return null;
      for(var y=0;y<eh;y++)
        if(!Array.isArray(d.spiceAmt[y])||d.spiceAmt[y].length!==ew) return null;
    }
    return d;
  }catch(e){ return null; }
}
function readAutosaveSlot(mode){
  var key=AUTOSAVE_KEYS[mode]; if(!key) return null;
  var raw=null;
  try{ raw=localStorage.getItem(key); }catch(e){ return null; }
  if(!raw){ delete _autosaveCache[key]; return null; }
  var c=_autosaveCache[key];
  if(c&&c.raw===raw) return c.d;
  var d=parseAutosaveRaw(raw);
  /* zapis w slocie innego trybu nie jest zapisem tego trybu:
     stary wspólny slot mógł trzymać wolną grę pod kluczem kampanii */
  if(d&&saveModeOf(d.S)!==mode) d=null;
  _autosaveCache[key]={raw:raw,d:d};
  return d;
}
function migrateLegacyAutosave(){
  /* zapis sprzed slotów per tryb leży pod kluczem kampanii; jeśli to
     wolna gra albo Endless, przenieś go do jego slotu raz, zamiast
     kasować przy starcie kampanii albo pokazywać w złej zakładce */
  var raw=null;
  try{ raw=localStorage.getItem(AUTOSAVE_KEYS.campaign); }catch(e){ return; }
  if(!raw||raw===_legacyMigratedRaw) return;
  _legacyMigratedRaw=raw;
  var d=parseAutosaveRaw(raw);
  if(!d) return;
  var mode=saveModeOf(d.S);
  if(mode==='campaign') return;
  try{
    if(!localStorage.getItem(AUTOSAVE_KEYS[mode]))
      localStorage.setItem(AUTOSAVE_KEYS[mode],raw);
    localStorage.removeItem(AUTOSAVE_KEYS.campaign);
    delete _autosaveCache[AUTOSAVE_KEYS.campaign];
  }catch(e){}
}
function readAutosave(mode){
  migrateLegacyAutosave();
  return readAutosaveSlot(mode||currentModeCard());
}
function clearAutosave(mode){
  /* nowa gra i koniec gry kasują tylko slot swojego trybu */
  var key=AUTOSAVE_KEYS[mode||currentGameMode()];
  try{ localStorage.removeItem(key); }catch(e){}
  delete _autosaveCache[key];
  refreshContinueBtn();
}
function refreshContinueBtn(){
  var b=document.getElementById('btnContinue'); if(!b) return null;
  /* menu otwarte w trakcie gry musi mieć drogę powrotną: „Kontynuuj
     zapis” wtedy znika, więc pokazuje się „Wróć do gry” */
  var back=document.getElementById('btnBackToGame');
  if(back) back.hidden=!(S&&S.started&&!S.over);
  /* kontynuacja tylko dla zapisu wybranej zakładki/trybu: zapis
     kampanii nie pokazuje się w wolnej grze i odwrotnie */
  var d=(S&&S.started&&!S.over)?null:readAutosave(currentModeCard());
  if(!d){
    b.hidden=true;
    if(typeof menuCamPreview==='function') menuCamPreview(); /* synchronicznie: arkusz zmienił wysokość teraz, kadr ma być poprawny w tej klatce */
    return null;
  }
  var mm=Math.floor(d.S.t/60), ss=Math.floor(d.S.t%60);
  b.hidden=false;
  var mSave=d.S.mission?missionById(d.S.mission):null;
  b.textContent='▶ Kontynuuj zapis'+(mSave?' — misja „'+mSave.title+'”':(d.S.endless?' — ♾ endless etap '+d.S.endless.stage+', seed „'+d.S.endless.seed+'”':' — wolna gra „'+SCENARIOS[d.S.scenario].name+'”'))+' — '+mm+':'+(ss<10?'0':'')+ss+', żaropył '+Math.floor(d.S.spice)+'/'+d.S.goal;
  /* przycisk kontynuacji podnosi arkusz: kadr osady za nim podąża */
  if(typeof menuCamPreview==='function') menuCamPreview(); /* synchronicznie: arkusz zmienił wysokość teraz, kadr ma być poprawny w tej klatce */
  return d;
}
function loadAutosave(){
  if(typeof introGatePending==='function'&&introGatePending()){
    showIntroGate(false); return false;
  }
  var d=readAutosave(currentModeCard()); if(!d) return false;
  chosenScenario=d.S.scenario; chosenMode=d.S.mode; chosenOpponent=d.S.opponent;
  chosenMission=d.S.mission||null;
  if(chosenMission) chosenMissionIdx=CAMPAIGN.indexOf(missionById(chosenMission));
  /* ♾ zapis endless: ten sam seed i odtworzenie chunków w tej samej
     kolejności daje identyczny teren; złoża i mgła wracają z zapisu */
  if(typeof chosenEndless!=='undefined'){
    chosenEndless=!!(d.S.endless&&!chosenMission);
    if(d.S.endless) chosenSeed=d.S.endless.seed;
    if(typeof syncEndlessUI==='function') syncEndlessUI();
  }
  buildSelectors();
  GW=48; GH=34;
  var _scLoad=SCENARIOS[chosenScenario];
  if(d.S.endless&&!chosenMission){
    _scLoad={}; for(var _lk in SCENARIOS[chosenScenario]) _scLoad[_lk]=SCENARIOS[chosenScenario][_lk];
    _scLoad.seed=d.S.endless.seedNum;
  }
  genTerrain(_scLoad);
  S=d.S;
  if(S.endless&&!S.mission&&typeof expandEndlessChunk==='function'){
    (S.endless.dirs||[]).forEach(function(dir,i){ expandEndlessChunk(dir,i+1,true); });
  }
  if(d.spiceAmt.length===GH&&d.spiceAmt[0]&&d.spiceAmt[0].length===GW){
    spiceAmt=d.spiceAmt;
    for(var _sy=0;_sy<GH;_sy++) for(var _sx=0;_sx<GW;_sx++)
      spiceMax[_sy][_sx]=Math.max(spiceMax[_sy][_sx],spiceAmt[_sy][_sx]);
  } else {
    /* migracja zapisu 32×23: stare złoża wracają na swoje pola,
       pogranicze większej planszy zostaje z generatora */
    for(var oy=0;oy<d.spiceAmt.length&&oy<GH;oy++)
      for(var ox=0;ox<d.spiceAmt[oy].length&&ox<GW;ox++)
        spiceAmt[oy][ox]=d.spiceAmt[oy][ox];
  }
  /* starsze zapisy v4 mogły nie mieć pól dokładanych później:
     brakujące tablice/obiekty wracają jako puste, liczby jako
     bezpieczne wartości, zamiast undefined w środku symulacji */
  ['respawn','history'].forEach(function(k){ if(!Array.isArray(S[k])) S[k]=[]; });
  /* odkrycia/świat/ładunek bramy: stare zapisy bez tych pól wracają
     z pustymi kartami zamiast undefined w panelu Bramy */
  if(!Array.isArray(S.discoveries)) S.discoveries=[];
  S.discoveries=S.discoveries.filter(function(id){ return typeof id==='string'; });
  /* endless/duch z zapisu: uszkodzone pola nie mogą wysadzić panelu
     ani tempa ducha (NaN w porównaniu postępu) */
  if(S.endless){
    if(!Array.isArray(S.endless.dirs)) S.endless.dirs=[];
    if(!Array.isArray(S.endless.factions)) S.endless.factions=[];
    if(!(S.endless.stage>=1)||!isFinite(S.endless.stage)) S.endless.stage=1;
    if(typeof S.endless.seed!=='string'||!S.endless.seed) S.endless.seed='tharune-7';
    var _gh=S.endless.ghost;
    if(_gh&&(!( _gh.stage>=1)||!isFinite(_gh.spice)||!isFinite(_gh.t)||
       _gh.spice<0||_gh.t<0)) S.endless.ghost=null;
  }
  if(typeof S.biome!=='string') S.biome=null;
  if(typeof S.gateCharge!=='number'||!isFinite(S.gateCharge)) S.gateCharge=0;
  /* wyprawy łupieżcze (moduł 27): stary zapis bez pól wraca czysty,
     uszkodzona wyprawa nie może zgubić żołnierzy ani wysadzić panelu */
  ['gateRaidCd','gateRaids','raidRetaliationT','raidRetaliationN'].forEach(function(k){
    if(typeof S[k]!=='number'||!isFinite(S[k])||S[k]<0) S[k]=0; });
  S.raidRepApplied=!!S.raidRepApplied;
  S.raidPursuit=!!S.raidPursuit&&S.raidRetaliationT>0;
  if(S.gateRaid){
    var _gr=S.gateRaid;
    if(!SCENARIOS[_gr.dest]||!Array.isArray(_gr.units)||!_gr.units.length||
       !isFinite(_gr.t)||!isFinite(_gr.total)||!isFinite(_gr.power)||
       !isFinite(_gr.defense)) S.gateRaid=null;
    else{
      _gr.units=_gr.units.filter(function(u){
        return u&&typeof u.name==='string'&&UNIT_TYPES[u.type]&&
          isFinite(u.hp)&&isFinite(u.maxhp)&&u.maxhp>0; });
      if(!_gr.units.length) S.gateRaid=null;
      else{
        _gr.t=clamp(_gr.t,1,600); _gr.total=clamp(_gr.total,_gr.t,600);
        /* arena bitwy jedzie z wyprawą; uszkodzona odpada i moduł 27
           odtwarza ją w ticku, żołnierze nie giną przez zapis */
        var _ar=_gr.arena;
        /* niespodzianka areny (pages38): pusty świat ma pustą listę
           obrońców i defMax 0 — to poprawny zapis, nie uszkodzenie;
           arena pages37 bez pól zdarzenia wraca jako 'none' */
        if(!_ar||!Array.isArray(_ar.atk)||!Array.isArray(_ar.def)||
           _ar.atk.length!==_gr.units.length||
           (!_ar.def.length&&_ar.event!=='empty')||
           !isFinite(_ar.loot)||!isFinite(_ar.defMax)||_ar.defMax<0)
          delete _gr.arena;
        else{
          _ar.loot=clamp(_ar.loot,0,1);
          if(['approach','fight','retreat','done','empty'].indexOf(_ar.phase)<0)
            _ar.phase='fight';
          if(_ar.stance!=='assault') _ar.stance='advance';
          _ar.retreated=!!_ar.retreated;
          if(['none','empty','pursuit','vault','storm','ambush',
              'settlers','artifact'].indexOf(_ar.event)<0){
            _ar.event='none'; _ar.eventShown=true;
          }
          _ar.eventShown=!!_ar.eventShown;
          if(_ar.event==='empty'&&_ar.eventShown){
            _ar.def=[]; _ar.defMax=0; _ar.loot=0;
            if(_ar.phase!=='retreat') _ar.phase='empty';
          }
          _ar.lootMul=clamp(isFinite(_ar.lootMul)?_ar.lootMul:1,0.2,3);
          _ar.defDmgMul=clamp(isFinite(_ar.defDmgMul)?_ar.defDmgMul:1,0.2,3);
          _ar.speedMul=clamp(isFinite(_ar.speedMul)?_ar.speedMul:1,0.2,2);
          _ar.settlers=clamp(Math.round(isFinite(_ar.settlers)?_ar.settlers:0),0,2);
          if(!(isFinite(_ar.defHp)&&_ar.defHp>0))
            _ar.defHp=_ar.def.length?_ar.defMax/_ar.def.length:10;
          _ar.atk.concat(_ar.def).forEach(function(u){
            if(!u||!isFinite(u.hp)||!isFinite(u.maxhp)||u.maxhp<=0){
              if(u){ u.hp=1; u.maxhp=1; u.dead=false; }
            }
            if(u){
              u.x=clamp(isFinite(u.x)?u.x:0.5,0,1);
              u.y=clamp(isFinite(u.y)?u.y:0.7,0,1);
              u.cool=0; u.flash=0; u.dead=!!u.dead||u.hp<=0;
            }
          });
        }
      }
    }
  }
  ['missionDone','storySeen','connRoads'].forEach(function(k){
    if(!S[k]||typeof S[k]!=='object') S[k]={}; });
  if(!S.rival||typeof S.rival!=='object')
    S.rival={spice:0,influence:34,strategy:'rozpoznanie',difficulty:1,thinkT:4,actT:14,feast:0};
  ['spice','influence','difficulty','thinkT','actT','feast',
   'tributeUses','tributeCd','convoyT'].forEach(function(k){
    if(typeof S.rival[k]!=='number'||!isFinite(S.rival[k]))
      S.rival[k]=(k==='influence'?34:(k==='difficulty'?1:0));
  });
  S.rival.raceLocked=!!S.rival.raceLocked;
  S.rival.warn50=!!S.rival.warn50||S.rival.spice>=S.goal*0.50;
  S.rival.warn75=!!S.rival.warn75||S.rival.spice>=S.goal*0.75;
  S.rival.warn90=!!S.rival.warn90||S.rival.spice>=S.goal*0.90;
  if(S.spice>S.goal) S.spice=S.goal;
  if(!S.metrics||typeof S.metrics!=='object')
    S.metrics={builds:0,roads:0,towers:0,economy:0,firstSpiceT:null,style:'nieznany',skill:0.5};
  if(!S.stats||typeof S.stats!=='object')
    S.stats={loads:0,eaten:0,built:0,raids:0,stolen:0,raidersStopped:0,rawDelivered:0,foodDelivered:0};
  if(!S.flags||typeof S.flags!=='object') S.flags={};
  if(!Array.isArray(S.worm.trail)) S.worm.trail=[];
  if(!Array.isArray(S.builder.path)) S.builder.path=[];
  ['t','tick','water','food','stone','spice','noise','morale','goal'].forEach(function(k){
    if(typeof S[k]!=='number'||!isFinite(S[k])) S[k]=(k==='goal'?40:(k==='morale'?85:0)); });
  if(!(S.speed>0)) S.speed=1;
  if(!S.missionDone) S.missionDone={};
  if(S.maxNoise==null) S.maxNoise=S.noise||0;
  function rb(v){ return (v&&v.__b!=null)?(S.buildings[v.__b]||null):v; }
  S.porters.forEach(function(p){
    if(p.job){ p.job.from=rb(p.job.from); p.job.to=rb(p.job.to);
      if(!p.job.to||(p.job.kind!=='raw'&&!p.job.from)){ p.job=null; p.cargo=null; p.amount=0; p.phase='idle'; p.path=[]; } }
  });
  if(S.builder&&S.builder.job&&S.builder.job.__q!=null) S.builder.job=S.queue[S.builder.job.__q]||null;
  S.raiders.forEach(function(r){ r.targetWh=rb(r.targetWh); });
  if(!S.mods&&S.mission&&typeof campMods==='function') S.mods=campMods(CAMPAIGN.indexOf(missionById(S.mission)));
  S.soldiers.forEach(function(so){
    so.home=rb(so.home);
    if(so.order&&so.order.target&&so.order.target.__r!=null) so.order.target=S.raiders[so.order.target.__r]||null;
    if(so.order&&so.order.kind==='attack'&&!so.order.target) so.order=null;
  });
  /* sanityzacja zapisu: byt o nieznanym typie (stara wersja gry)
     albo współrzędnych NaN wysadzał draw() w każdej klatce —
     HUD żył, plansza była pustym fioletowym gradientem. Takie
     byty wypadają z zapisu, reszta lenna gra dalej. Referencje
     (job/home/target) rozwiązane wyżej czyścimy po filtrowaniu. */
  function _fin(v){ return typeof v==='number'&&isFinite(v); }
  function _inBoard(x,y){ return _fin(x)&&_fin(y)&&x>=-2&&y>=-2&&x<GW+2&&y<GH+2; }
  S.buildings=S.buildings.filter(function(b){
    return b&&typeof b.type==='string'&&DEFS[b.type]&&_inBoard(b.x,b.y);
  });
  S.queue=S.queue.filter(function(q){
    return q&&_inBoard(q.x,q.y)&&
      (q.kind==='road'||(q.kind==='building'&&DEFS[q.type]));
  });
  ['porters','soldiers','raiders'].forEach(function(k){
    S[k]=S[k].filter(function(u){ return u&&_inBoard(u.x,u.y); });
  });
  if(!_inBoard(S.builder.x,S.builder.y)){ S.builder.x=10; S.builder.y=10; S.builder.job=null; S.builder.path=[]; }
  if(!_inBoard(S.worm.x,S.worm.y)){ S.worm.x=GW-6; S.worm.y=GH-6; S.worm.state='sleep'; }
  S.porters.forEach(function(p){
    if(p.job&&((p.job.to&&S.buildings.indexOf(p.job.to)<0)||
               (p.job.from&&S.buildings.indexOf(p.job.from)<0))){
      p.job=null; p.cargo=null; p.amount=0; p.phase='idle'; p.path=[];
    }
    if(!Array.isArray(p.path)) p.path=[];
  });
  if(S.builder.job&&S.queue.indexOf(S.builder.job)<0){ S.builder.job=null; S.builder.phase='idle'; S.builder.path=[]; }
  S.soldiers.forEach(function(so){
    if(so.home&&S.buildings.indexOf(so.home)<0) so.home=null;
    if(so.order&&so.order.target&&S.raiders.indexOf(so.order.target)<0) so.order=null;
    if(!Array.isArray(so.path)) so.path=[];
  });
  S.raiders.forEach(function(r){
    if(r.targetWh&&S.buildings.indexOf(r.targetWh)<0) r.targetWh=null;
    if(!Array.isArray(r.path)) r.path=[];
  });
  Object.keys(S.roads).forEach(function(k){
    var p=k.split(','), rx=+p[0], ry=+p[1];
    if(!_fin(rx)||!_fin(ry)||rx<0||ry<0||rx>=GW||ry>=GH) delete S.roads[k];
  });
  S.selected=null; S.selSoldiers=[]; S.groups={}; S.tool=null; S.hover=null; S.pendingOrder=null;
  /* pola celowo pomijane w autosave muszą wrócić jako puste, nie undefined:
     bez commandLog dispatchCommand wyrzucał błąd przy każdej budowie */
  S.commandLog=[]; S.patrolFirst=null;
  /* zapis sprzed cięcia: edykty, moce i złoty wiek nie wracają do gry */
  delete S.edicts; delete S.edictPending; delete S.goldenT; delete S.favor;
  delete S.powerCd; delete S.warCryT; delete S.warCryCd;
  if(S.milestoneTier==null) S.milestoneTier=S.edictTier||0;
  delete S.edictTier;
  S.formation='line';
  S.soldiers.forEach(function(so){ so.stance='defensive';
    if(so.order&&(so.order.kind==='retreat'||so.order.kind==='patrol'))
      so.order={kind:'hold',x:so.x,y:so.y}; });
  S.floats=[]; S.parts=[]; S.pulses=[]; S.projectiles=[]; S.storyQueue=[]; S.tut={active:false,step:0};
  S.connDirty=true; S.started=true; S.over=false; terrainDirty=true;
  if(typeof restoreFog==='function'&&!restoreFog(d.fog)&&typeof deriveFogFromState==='function')
    deriveFogFromState();
  if(typeof resetNarrator==='function') resetNarrator();
  if(typeof resetEchoState==='function') resetEchoState();
  if(typeof undoStack!=='undefined'){ undoStack=[]; var _ub=document.getElementById('btnUndo'); if(_ub)_ub.hidden=true; }
  if(typeof trendHist!=='undefined'){ trendHist=[]; prevSpiceHud=S.spice; }
  document.getElementById('ovStart').hidden=true;
  document.getElementById('ovEnd').hidden=true;
  document.getElementById('goalLab').textContent=S.goal;
  setTool(null); cam.velX=0; cam.velY=0; cam.rotVel=0; cam.zoomVel=0; cam.angleVel=0;
  resize();
  /* kadr z zapisu (kąt, przesunięcie, zoom) przeskalowany na bieżący
     rozmiar sceny; stary zapis bez kamery wraca na osadę jak dotąd */
  var _sc=d.cam;
  if(_sc&&isFinite(_sc.angle)&&isFinite(_sc.tx)&&isFinite(_sc.ty)&&
     isFinite(_sc.zoom)&&_sc.zoom>0&&_sc.sw>0&&_sc.sh>0){
    cam.angle=cam.tAngle=_sc.angle;
    cam.zoom=cam.tz=clamp(_sc.zoom,0.2,3);
    cam.tx=cam.ttx=_sc.tx*(STAGE_W/_sc.sw);
    cam.ty=cam.tty=_sc.ty*(STAGE_H/_sc.sh);
  } else {
    cam.angle=0; cam.tAngle=0;
    camHomeSoon(); /* kamera na osadzie także po ułożeniu layoutu */
  }
  updateChronCard(); refreshBuildCatalog();
  if(typeof renderDiscoveries==='function') renderDiscoveries();
  /* podświetlenia tempa i priorytetów logistyki zgodne z zapisem */
  document.querySelectorAll('.spd').forEach(function(x){
    x.classList.toggle('on',+x.dataset.spd===S.speed); });
  document.querySelectorAll('#prioBtns button').forEach(function(x){
    x.classList.toggle('on',x.dataset.prio===S.priority); });
  S.paused=false; btnPause.textContent='❚❚'; btnPause.classList.remove('on');
  stopTutorial(); refreshHint(); updateHUD();
  log('Wczytano autosave lenna. Powodzenia, kasztelanie!');
  /* przeładowanie na modalu wydarzenia: ten sam wybór wraca od razu */
  if(typeof restorePendingDecision==='function') restorePendingDecision();
  return true;
}
document.getElementById('btnContinue').addEventListener('click',function(){ loadAutosave(); });
/* Cykl życia telefonu: schowanie gry (blokada ekranu, inna aplikacja)
   zapisuje stan i usypia cały dźwięk — wiatr, muzyka i pogłos nie
   pracują w tle i nie grzeją telefonu. Powrót wznawia kontekst
   tylko, jeśli grał przed schowaniem; intro pauzuje i wraca
   w tym samym miejscu, a krótki alarm lektora nie wraca po czasie. */
var _acWasRunning=false,_introWasPlaying=false;
document.addEventListener('visibilitychange',function(){
  if(document.hidden){
    autosave();
    _acWasRunning=!!(AC&&AC.state==='running');
    if(AC&&AC.state==='running'){ try{ AC.suspend(); }catch(e){} }
    if(typeof resetNarrator==='function') resetNarrator(true);
    var ia=document.getElementById('narrator');
    _introWasPlaying=!!(ia&&!ia.paused&&!document.getElementById('ovIntro').hidden);
    if(_introWasPlaying){
      ia.pause(); introPausedAt=ia.currentTime;
      syncIntroButtons(true);
    }
  } else {
    if(_acWasRunning&&AC&&AC.state==='suspended'){
      try{ var pr=AC.resume(); if(pr&&pr.catch) pr.catch(function(){}); }catch(e){}
    }
    _acWasRunning=false;
    if(_introWasPlaying){
      _introWasPlaying=false;
      var ib=document.getElementById('narrator');
      if(ib&&!document.getElementById('ovIntro').hidden){
        introPausedAt=0;
        var pr2=ib.play(); if(pr2&&pr2.catch) pr2.catch(function(){});
        syncIntroButtons(false);
      }
    }
  }
});
window.addEventListener('pagehide',autosave);
refreshContinueBtn();
/* przeładowanie na ekranie końca misji przed decyzją po misji:
   ten sam wybór wraca nad ekranem startowym (decyzja w trakcie
   misji wraca po „Kontynuuj”, gdy autosave jest wczytany).
   Bramka intro ma pierwszeństwo: przy pierwszym starcie modal
   decyzji czeka, aż gracz obejrzy albo pominie intro. */
if(!introGatePending()&&typeof restorePendingDecision==='function')
  restorePendingDecision();

/* priorytety logistyki */
document.querySelectorAll('#prioBtns button').forEach(function(b){
  b.addEventListener('click',function(){
    S.priority=b.dataset.prio;
    document.querySelectorAll('#prioBtns button').forEach(function(x){x.classList.toggle('on',x===b);});
    log('Priorytet tragarzy: '+b.textContent.trim()+'.');
    S.jobT=0;
  });
});
/* akcje gracza 2 (hot-seat) */
document.querySelectorAll('#rivalBtns button').forEach(function(b){
  b.addEventListener('click',function(){
    if(S.opponent==='hotseat') dispatchCommand({type:'rival',kind:b.dataset.act,playerId:1});
  });
});
btnPause.addEventListener('click',togglePause);
document.querySelectorAll('.spd').forEach(function(b){
  b.addEventListener('click',function(){
    S.speed=+b.dataset.spd;
    document.querySelectorAll('.spd').forEach(function(x){x.classList.toggle('on',x===b);});
  });
});
function syncSoundBtn(){
  var b=document.getElementById('btnSound');
  b.textContent=soundMuted?'🔇':'🔊';
  b.classList.toggle('on',!soundMuted);
  b.setAttribute('aria-pressed',soundMuted?'false':'true');
  b.title=soundMuted?'Efekty wyciszone — kliknij, by włączyć':'Efekty: budowa, kroki, walka, wiatr — kliknij, by wyciszyć';
}
document.getElementById('btnSound').addEventListener('click',function(){
  audioInit(); soundMuted=!soundMuted;
  if(masterGain) masterGain.gain.value=soundMuted?0:((typeof narratorBusy!=='undefined'&&narratorBusy)?0.15:0.5);
  syncSoundBtn(); saveAudioPrefs();
  if(!soundMuted) sfx('ui');
});
syncSoundBtn();
/* suwak muzyki: osobny od efektów, panel przy przycisku ♪ */
(function(){
  var btn=document.getElementById('btnMusic');
  var panel=document.getElementById('musicPanel');
  var range=document.getElementById('musicRange');
  var val=document.getElementById('musicVal');
  range.value=Math.round(musicVol*100);
  function sync(){
    val.textContent=range.value+'%';
    btn.classList.toggle('on',+range.value>0);
    btn.style.opacity=+range.value>0?'1':'0.55';
  }
  btn.addEventListener('click',function(ev){
    ev.stopPropagation();
    audioInit();
    var open=panel.hidden;
    panel.hidden=!open;
    btn.setAttribute('aria-expanded',open?'true':'false');
    if(open) range.focus();
  });
  panel.addEventListener('click',function(ev){ ev.stopPropagation(); });
  range.addEventListener('input',function(){
    audioInit();
    setMusicVolume(+range.value/100);
    sync(); saveAudioPrefs();
  });
  document.addEventListener('click',function(){
    if(!panel.hidden){ panel.hidden=true; btn.setAttribute('aria-expanded','false'); }
  });
  document.addEventListener('keydown',function(ev){
    if(ev.key==='Escape'&&!panel.hidden){
      panel.hidden=true; btn.setAttribute('aria-expanded','false'); btn.focus();
    }
  });
  sync();
})();
var menuWasPaused=false;
function closeStartMenu(){
  document.getElementById('ovStart').hidden=true;
  if(S.started&&!S.over&&!menuWasPaused){
    S.paused=false;
    btnPause.textContent='❚❚'; btnPause.classList.remove('on');
  }
}
function frontierMissionIdx(){
  for(var i=0;i<CAMPAIGN.length;i++)
    if(missionUnlocked(i)&&!CAMP.done[CAMPAIGN[i].id]) return i;
  return CAMPAIGN.length-1;
}
function openStartMenu(wasPaused){
  if(typeof introGatePending==='function'&&introGatePending()){
    showIntroGate(false); return;
  }
  if(typeof hideTooltip==='function') hideTooltip();
  /* menu proponuje front kampanii, nie ostatnio powtarzaną misję:
     po powtórce misji 1 przy zapisie na misji 11 menu znów
     proponowało misję 1 (gra od zera 31.12) */
  if(startTab==='campaign') chosenMissionIdx=frontierMissionIdx();
  refreshContinueBtn(); buildSelectors();
  menuWasPaused=(wasPaused!=null)?!!wasPaused:!!S.paused;
  document.getElementById('ovStart').hidden=false;
  if(!S.over) S.paused=true;
  /* nad arkuszem menu ma być osada, nie puste tło/mgła z miejsca,
     gdzie kamera stała w grze */
  if(window.innerWidth<=700&&typeof menuCamPreview==='function') menuCamPreview();
  else if(typeof centerCam==='function') centerCam(10.4,8.6);
}
/* ---------- menu gry w trakcie misji (☰ Menu / Esc) ----------
   Pauza z wyjściem, której brakowało na telefonie: wróć do gry,
   zmiana trybu (kampania / endless / wolna gra), restart misji,
   zapis i wyjście do menu głównego oraz ustawienia (tempo, efekty,
   muzyka, lektor, język). Gra stoi na czas menu; zamknięcie wraca
   do stanu pauzy sprzed otwarcia. Ustawienia klikają te same
   przyciski paska sterowania — jedna logika, zero drugiej kopii. */
var pauseWasPaused=false;
function pauseModeNow(){
  return S.mission?'campaign':(S.endless?'endless':'free');
}
function syncPauseMenu(){
  var mm=Math.floor(S.t/60), ss=Math.floor(S.t%60);
  var clock=mm+':'+(ss<10?'0':'')+ss;
  var where;
  if(S.mission){
    var mi=CAMPAIGN.indexOf(missionById(S.mission));
    where='Misja '+(mi+1)+': '+missionById(S.mission).title+
      ' · danina '+Math.floor(S.spice)+'/'+S.goal+' · czas '+clock;
  } else if(S.endless){
    where='♾ Endless · etap '+S.endless.stage+' · danina '+
      Math.floor(S.spice)+'/'+S.goal+' · czas '+clock;
  } else {
    where='🗺 Wolna gra · '+SCENARIOS[S.scenario].name+' · '+
      MODES[S.mode].name+' · '+OPPONENTS[S.opponent].name+
      ' · danina '+Math.floor(S.spice)+'/'+S.goal+' · czas '+clock;
  }
  document.getElementById('pauseWhere').textContent=where;
  var mode=pauseModeNow();
  document.querySelectorAll('[data-pausemode]').forEach(function(b){
    b.classList.toggle('on',b.dataset.pausemode===mode);
  });
  document.querySelectorAll('[data-pausespeed]').forEach(function(b){
    b.classList.toggle('on',+b.dataset.pausespeed===S.speed);
  });
  var sb=document.getElementById('btnPauseSound');
  sb.textContent=soundMuted?'🔇':'🔊';
  sb.classList.toggle('on',!soundMuted);
  sb.setAttribute('aria-pressed',soundMuted?'false':'true');
  var nb=document.getElementById('btnPauseNarrator');
  nb.classList.toggle('on',narratorOn);
  nb.setAttribute('aria-pressed',narratorOn?'true':'false');
  var mr=document.getElementById('musicRange'), pr=document.getElementById('pauseMusicRange');
  pr.value=mr.value;
  document.getElementById('pauseMusicVal').textContent=mr.value+'%';
  document.getElementById('btnPauseLang').textContent=
    (typeof LANG!=='undefined'&&LANG==='en')?'PL':'EN';
  var rb=document.getElementById('btnPauseRestart');
  delete rb.dataset.armed; rb.classList.remove('armed');
  rb.innerHTML='↻ Zacznij od nowa';
}
function openPauseMenu(){
  if(typeof hideTooltip==='function') hideTooltip();
  if(!S.started||S.over){ openStartMenu(); return; }
  pauseWasPaused=!!S.paused;
  S.paused=true;
  btnPause.textContent='▶'; btnPause.classList.add('on');
  document.body.classList.remove('ctrl-open','build-open');
  syncPauseMenu();
  document.getElementById('ovPause').hidden=false;
  document.getElementById('btnPauseResume').focus();
}
function closePauseMenu(){
  document.getElementById('ovPause').hidden=true;
  if(S.started&&!S.over&&!pauseWasPaused){
    S.paused=false;
    btnPause.textContent='❚❚'; btnPause.classList.remove('on');
  }
}
/* wybór w menu głównym zgodny z bieżącą grą (wyjście / zmiana trybu) */
function syncChosenFromGame(){
  chosenScenario=S.scenario; chosenMode=S.mode; chosenOpponent=S.opponent;
  chosenMission=S.mission||null;
  if(chosenMission) chosenMissionIdx=CAMPAIGN.indexOf(missionById(chosenMission));
  if(typeof chosenEndless!=='undefined') chosenEndless=!!(S.endless&&!chosenMission);
  if(S.endless&&typeof chosenSeed!=='undefined') chosenSeed=S.endless.seed;
  startTab=chosenMission?'campaign':'free';
}
document.getElementById('btnHelp').addEventListener('click',openPauseMenu);
document.getElementById('btnPauseResume').addEventListener('click',closePauseMenu);
document.getElementById('ovPause').addEventListener('click',function(e){
  if(e.target===this) closePauseMenu();
});
document.querySelectorAll('[data-pausemode]').forEach(function(b){
  b.addEventListener('click',function(){
    /* zmiana trybu w trakcie misji: menu główne z wybranym trybem,
       bieżąca gra czeka pod „Wróć do gry”, dopóki nie wystartujesz
       nowej — start nowej gry zastępuje bieżącą */
    syncChosenFromGame();
    var mode=b.dataset.pausemode;
    if(mode==='campaign'){ startTab='campaign'; }
    else{
      startTab='free'; chosenMission=null;
      if(typeof chosenEndless!=='undefined') chosenEndless=(mode==='endless');
    }
    document.getElementById('ovPause').hidden=true;
    openStartMenu(pauseWasPaused);
  });
});
document.getElementById('btnPauseRestart').addEventListener('click',function(){
  if(!this.dataset.armed){
    this.dataset.armed='1'; this.classList.add('armed');
    this.innerHTML='⚠ Na pewno?<small>bieżąca gra zacznie się od nowa</small>';
    var self=this;
    setTimeout(function(){ if(self.dataset.armed) syncPauseMenu(); },4000);
    return;
  }
  document.getElementById('ovPause').hidden=true;
  if(S.mission){ startMission(CAMPAIGN.indexOf(missionById(S.mission))); return; }
  syncChosenFromGame();
  startGame(false,true);
});
document.getElementById('btnPauseExit').addEventListener('click',function(){
  /* zapis i wyjście: autosave zostaje, menu główne pokazuje
     „Kontynuuj zapis”, a bieżąca gra nie jest już „trwająca” */
  autosave(true);
  syncChosenFromGame();
  document.getElementById('ovPause').hidden=true;
  S.started=false; S.paused=true;
  btnPause.textContent='▶'; btnPause.classList.add('on');
  openStartMenu(true);
});
document.querySelectorAll('[data-pausespeed]').forEach(function(b){
  b.addEventListener('click',function(){
    var t=document.querySelector('.spd[data-spd="'+b.dataset.pausespeed+'"]');
    if(t) t.click();
    syncPauseMenu();
  });
});
document.getElementById('btnPauseSound').addEventListener('click',function(){
  document.getElementById('btnSound').click(); syncPauseMenu();
});
document.getElementById('btnPauseNarrator').addEventListener('click',function(){
  document.getElementById('btnNarrator').click(); syncPauseMenu();
});
document.getElementById('btnPauseLang').addEventListener('click',function(){
  document.getElementById('btnLang').click(); syncPauseMenu();
});
document.getElementById('pauseMusicRange').addEventListener('input',function(){
  var mr=document.getElementById('musicRange');
  mr.value=this.value;
  mr.dispatchEvent(new Event('input',{bubbles:true}));
  document.getElementById('pauseMusicVal').textContent=this.value+'%';
});
document.getElementById('btnPausePanels').addEventListener('click',function(){
  closePauseMenu();
  if(window.__openSideDrawer) window.__openSideDrawer();
});
document.getElementById('btnPauseStory').addEventListener('click',function(){
  if(typeof openOverlay==='function') openOverlay('ovChronicle');
});
document.getElementById('btnPauseRules').addEventListener('click',function(){
  if(typeof openOverlay==='function') openOverlay('ovRules');
});
document.getElementById('btnBackToGame').addEventListener('click',closeStartMenu);
document.getElementById('ovStart').addEventListener('click',function(e){
  /* stuknięcie w mapę nad arkuszem wraca do trwającej gry */
  if(e.target===this&&S.started&&!S.over) closeStartMenu();
});
document.getElementById('btnExpedition').addEventListener('click',sendExpedition);
document.querySelectorAll('#expTeam button').forEach(function(b){
  b.addEventListener('click',function(){ expTeam=b.dataset.team; renderExpedition(true); });
});
var _btnBottleneck=document.getElementById('btnBottleneck');
if(_btnBottleneck) _btnBottleneck.addEventListener('click',function(){
  if(bottleneckAt){ centerCam(bottleneckAt[0]+0.5,bottleneckAt[1]+0.5);
    pulse(bottleneckAt[0]+0.5,bottleneckAt[1]+0.5,'#ffd9a0');
    if(window.__closeSideDrawer) window.__closeSideDrawer();
  } else hintFlash('Drogi drożne — brak zatorów do pokazania.');
});
var _btnEcho=document.getElementById('btnEcho');
if(_btnEcho) _btnEcho.addEventListener('click',startEcho);
document.querySelectorAll('.echoPads button').forEach(function(b){
  b.addEventListener('click',function(){ echoTap(+b.dataset.echo); });
});
document.getElementById('btnPlay').addEventListener('click',function(){
  /* „Graj” w wolnej grze to zawsze nowa gra: wcześniej ta sama
     konfiguracja po cichu wznawiała bieżącą rozgrywkę (budynki,
     zasoby i czas przechodziły na „nowy” start). Powrót do gry
     ma własne przyciski: „Wróć do gry” i „Kontynuuj zapis”. */
  chosenMission=null; startGame(false,true);
});
document.getElementById('btnTutorial').addEventListener('click',function(){
  chosenMission=null; startGame(true);
});
document.getElementById('btnAgain').addEventListener('click',function(){
  /* powtórka też nie kasuje niepodjętej decyzji po cichu */
  if(typeof guardPendingPostDecision==='function'&&
     guardPendingPostDecision(this)) return;
  document.getElementById('ovEnd').hidden=true;
  if(S.mission){
    var mi=CAMPAIGN.indexOf(missionById(S.mission));
    startMission(mi); return;
  }
  logEl.innerHTML='';
  if(S.endless&&typeof chosenSeed!=='undefined') chosenSeed=S.endless.seed; /* ten sam świat jeszcze raz */
  newGame(chosenScenario,chosenMode,chosenOpponent,null); S.started=true; clearAutosave();
  document.getElementById('goalLab').textContent=S.goal;
  setTool(null); cam.angle=0; cam.tAngle=0; resize(); camHomeSoon(); /* kamera na osadzie także po ułożeniu layoutu */
  S.paused=false; btnPause.textContent='❚❚'; btnPause.classList.remove('on');
});
document.getElementById('btnEndMenu').addEventListener('click',function(){
  document.getElementById('ovEnd').hidden=true;
  startTab='campaign';
  if(typeof frontierMissionIdx==='function') chosenMissionIdx=frontierMissionIdx();
  buildSelectors(); refreshContinueBtn();
  document.getElementById('ovStart').hidden=false;
  /* decyzja nie znika w menu: wraca jako modal nad menu kampanii
     (wybór albo świadome pominięcie), start nowej gry jej nie kasuje */
  if(typeof pendingPostDecision==='function'&&pendingPostDecision()&&
     typeof showPendingPostDecision==='function') showPendingPostDecision();
});
document.getElementById('tutNext').addEventListener('click',tutAdvance);
document.getElementById('tutSkip').addEventListener('click',function(){
  stopTutorial(); setTool(null);
  log('Samouczek pominięty. Cel: danina '+S.goal+' żaropyłu w składzie.');
});


/* ---------- lektor jak z filmu ----------
   Głęboki głos zwiastuna (ok. 98 Hz zamiast dawnych 140 Hz), wolne
   tempo, pauzy w kwestiach, kompresja i pogłos kamiennej sali.
   Intro ma podkład: niski dron, wiatr i bęben pod każdą kwestią,
   przyciszenie tła pod głosem. Ten sam głos komentuje zdarzenia;
   kolejka, cooldown na każde zdarzenie, wyłącznik w pasku u góry. */
/* Lektor PL/EN: polskie nagrania (narrator-v3-*.mp3) są chronione
   i niezmieniane. Angielskie kwestie nagrano tym samym głębokim,
   filmowym głosem władcy (Boomy Mountain) z tą samą obróbką:
   wolne tempo, kompresja i pogłos kamiennej sali, a intro z tym
   samym podkładem (dron, wiatr, bęben pod kwestią). Pliki
   narrator-en-*.mp3 przełączają się językiem gry. */
var NARRATOR_EN_RECORDED=true;
function narratorLang(){ return (typeof LANG!=='undefined'&&LANG==='en')?'en':'pl'; }
var NARRATOR_LINES={
  /* lektor tylko przy ważnych alarmach; intro ma własny głos.
     Reszta zdarzeń mówi obrazem: banner, chip celu, ikony przestoju. */
  attack:{file:'assets/narrator-v3-attack.mp3',text:'Kasztelanie! Banici atakują składy. Do broni!',cd:60,
    en:{file:'assets/narrator-en-attack.mp3',text:'Castellan! Bandits are attacking the stores. To arms!'}},
  wormHunt:{file:'assets/narrator-v3-worm-hunt.mp3',text:'Ryjowiec poluje! Zbieracze — uciekajcie na skałę!',cd:60,
    en:{file:'assets/narrator-en-worm-hunt.mp3',text:'The burrower hunts! Gatherers — run for the rock!'}},
  waterEmpty:{file:'assets/narrator-v3-water-empty.mp3',text:'Woda się skończyła. To ostatnie chwile lenna. Ratuj je!',cd:90,
    en:{file:'assets/narrator-en-water-empty.mp3',text:'The water is gone. These are the colony’s last moments. Save it!'}},
  win:{file:'assets/narrator-v3-win.mp3',text:'Danina przyjęta. Lenno Tharune... należy do ciebie, kasztelanie.',cd:9999,
    en:{file:'assets/narrator-en-win.mp3',text:'The tribute is accepted. The Tharune Colony... is yours, castellan.'}},
  lose:{file:'assets/narrator-v3-lose.mp3',text:'Lenno upadło. A kronika... zamyka się przedwcześnie.',cd:9999,
    en:{file:'assets/narrator-en-lose.mp3',text:'The colony has fallen. And the chronicle... closes too soon.'}}
};
var narratorOn=AUDIO_PREFS.narrator, narratorQueue=[], narratorBusy=false, narratorLast={};
var narratorGen=0;
function resetNarrator(keepLast){
  narratorGen++;
  if(!keepLast) narratorLast={};
  narratorQueue=[]; narratorBusy=false;
  var a=document.getElementById('eventNarrator');
  if(a){
    if(a._narrDone){ a.removeEventListener('ended',a._narrDone); a.removeEventListener('error',a._narrDone); a._narrDone=null; }
    if(a.pause) a.pause();
  }
  if(typeof duckGameAudio==='function') duckGameAudio(false);
}
function narrate(id){
  if(!narratorOn||!NARRATOR_LINES[id]) return;
  var now=S?S.t:0;
  if(narratorLast[id]!=null&&now-narratorLast[id]<NARRATOR_LINES[id].cd) return;
  /* cooldown dopiero, gdy kwestia naprawdę wejdzie do kolejki:
     odrzucony duplikat/limit nie może uciszyć późniejszego alarmu */
  if(narratorQueue.length>=3||narratorQueue.indexOf(id)>=0) return;
  narratorLast[id]=now;
  if(narratorLang()==='en'&&!NARRATOR_EN_RECORDED){
    log('🎙 Chronicler: “'+NARRATOR_LINES[id].en.text+'” (EN voice recording pending)');
    return;
  }
  if(narratorLang()!=='en'&&!NARRATOR_LINES[id].file){
    /* kwestia tylko tekstowa po polsku (endless): kronikarz w dzienniku */
    log('🎙 Kronikarz: „'+NARRATOR_LINES[id].text+'”');
    return;
  }
  narratorQueue.push(id);
  playNextNarration();
}
function duckGameAudio(on){
  /* jak w filmie: efekty, wiatr i muzyka schodzą pod głos lektora */
  musicDuck=!!on;
  if(!AC) return;
  if(musicGain) musicGain.gain.setTargetAtTime(musicGainValue(),AC.currentTime,on?0.10:0.45);
  if(!masterGain) return;
  var target=soundMuted?0:(on?0.15:0.5), t=AC.currentTime;
  masterGain.gain.cancelScheduledValues(t);
  masterGain.gain.setTargetAtTime(target,t,on?0.08:0.35);
}
function playNextNarration(){
  if(narratorBusy||!narratorQueue.length||!narratorOn) return;
  var id=narratorQueue.shift();
  var a=document.getElementById('eventNarrator');
  if(!a) return;
  narratorBusy=true;
  var gen=++narratorGen;
  var line=narratorLang()==='en'?NARRATOR_LINES[id].en:NARRATOR_LINES[id];
  a.src=line.file;
  log(narratorLang()==='en'
    ? '🎙 Chronicler: “'+line.text+'”'
    : '🎙 Kronikarz: „'+line.text+'”');
  duckGameAudio(true);
  var finished=false;
  var done=function(){ if(finished||gen!==narratorGen) return; finished=true;
    narratorBusy=false; a.removeEventListener('ended',done); a.removeEventListener('error',done);
    if(a._narrDone===done) a._narrDone=null;
    if(narratorQueue.length) playNextNarration(); else duckGameAudio(false); };
  a._narrDone=done;
  a.addEventListener('ended',done);
  a.addEventListener('error',done);
  var pr=a.play();
  if(pr&&pr.catch) pr.catch(function(){ done(); });
  setTimeout(function(){ if(gen===narratorGen&&narratorBusy&&a.paused) done(); },12000);
}
function syncNarratorBtn(){
  var b=document.getElementById('btnNarrator');
  b.classList.toggle('on',narratorOn);
  b.setAttribute('aria-pressed',narratorOn?'true':'false');
  b.style.opacity=narratorOn?'1':'0.55';
}
document.getElementById('btnNarrator').addEventListener('click',function(){
  narratorOn=!narratorOn;
  syncNarratorBtn(); saveAudioPrefs();
  this.textContent='🎙';
  this.title=narratorOn?'Lektor włączony: intro i ważne alarmy — kliknij, by wyłączyć':'Lektor wyłączony — kliknij, by włączyć';
  if(!narratorOn){
    resetNarrator(true);
    log('Lektor wyłączony.');
  } else log('Lektor włączony — odezwie się tylko przy ważnych alarmach.');
});
syncNarratorBtn();
if(!narratorOn) document.getElementById('btnNarrator').title='Lektor wyłączony — kliknij, by włączyć';

/* intro z narratorem: animowana grafika + głos + napisy.
   pages43: przy pierwszym starcie (brak flagi
   zaropyl-intro-seen-v1) pełnoekranowa bramka zastępuje menu:
   wielkie „Obejrzyj intro z głosem” / „Watch the intro” i wyraźne
   „Pomiń intro” / „Skip intro” od pierwszej sekundy, przełącznik
   PL/EN na bramce. Jedno stuknięcie odblokowuje audio (wymóg
   przeglądarek). Obejrzenie, pominięcie i zakończenie zapisują
   flagę i prowadzą do menu; odrzucone audio.play() nie udaje
   odtwarzania — bramka zostaje z prośbą o ponowne stuknięcie,
   a flaga nie jest zapisywana. Bramka ma pierwszeństwo przed
   autosave i modalem decyzji kasztelana. Obecni gracze bez
   flagi widzą ją raz. Intro da się puścić ponownie z menu. */
var INTRO_SEEN_KEY='zaropyl-intro-seen-v1';
function introGatePending(){
  try{ return !localStorage.getItem(INTRO_SEEN_KEY); }
  catch(e){ return document.documentElement.classList.contains('intro-gate-pending'); }
}
function markIntroSeen(){
  try{ localStorage.setItem(INTRO_SEEN_KEY,'1'); }catch(e){}
  document.documentElement.classList.remove('intro-gate-pending');
}
function introLangEn(){ return narratorLang()==='en'; }
function syncIntroGateLang(){
  var en=introLangEn();
  var title=document.getElementById('introGateTitle');
  var sub=document.getElementById('introGateSub');
  var text=document.getElementById('introGateText');
  var watch=document.getElementById('btnIntroGateWatch');
  var skip=document.getElementById('btnIntroGateSkip');
  var retry=document.getElementById('introGateRetry');
  var lang=document.getElementById('btnLangIntroGate');
  if(title) title.textContent=en?'EMBERDUST':'ŻAROPYŁ';
  if(sub) sub.textContent=en?'Tharune Colony':'Lenno Tharune';
  if(text) text.textContent=en
    ?'Overlord Auron Vey grants you the colony and demands a tribute of emberdust. Hear his voice before you build the first smelter.'
    :'Senior Auron Vey oddaje ci lenno i żąda daniny żaropyłu. Posłuchaj jego głosu, zanim zbudujesz pierwszą hutę.';
  if(watch) watch.innerHTML=en?'▶ &nbsp;Watch the intro':'▶ &nbsp;Obejrzyj intro z głosem';
  if(skip) skip.textContent=en?'Skip intro →':'Pomiń intro →';
  if(retry) retry.textContent=en
    ?'The voice could not start. Tap again to watch the intro.'
    :'Nie udało się uruchomić głosu. Stuknij jeszcze raz, aby obejrzeć intro.';
  if(lang) lang.textContent=en?'PL':'EN';
  var menuBtn=document.getElementById('btnIntro');
  if(menuBtn) menuBtn.innerHTML=en?'▶ &nbsp;Watch the intro':'▶ &nbsp;Obejrzyj intro z głosem';
  syncIntroButtons(introPausedAt>0);
}
function syncIntroButtons(paused){
  var en=introLangEn();
  var pause=document.getElementById('introPause');
  var skip=document.getElementById('introSkip');
  if(pause) pause.textContent=paused
    ?(en?'▶ Resume':'▶ Wznów')
    :(en?'❚❚ Pause':'❚❚ Pauza');
  if(skip) skip.textContent=en?'Skip intro →':'Pomiń intro →';
  var t1=document.querySelector('#introTitle .t1');
  var t2=document.querySelector('#introTitle .t2');
  if(t1) t1.textContent=en?'EMBERDUST':'ŻAROPYŁ';
  if(t2) t2.textContent=en?'Tharune Colony':'Lenno Tharune';
}
function showIntroGate(retry){
  document.documentElement.classList.add('intro-gate-pending');
  document.getElementById('ovIntro').hidden=true;
  document.getElementById('ovStart').hidden=true;
  var ovDecision=document.getElementById('ovDecision');
  if(ovDecision) ovDecision.hidden=true;
  var r=document.getElementById('introGateRetry');
  if(r) r.hidden=!retry;
  syncIntroGateLang();
  var watch=document.getElementById('btnIntroGateWatch');
  if(watch&&watch.focus) watch.focus({preventScroll:true});
}
function finishIntroGate(){
  markIntroSeen();
  document.getElementById('ovIntro').hidden=true;
  document.getElementById('ovStart').hidden=false;
  refreshContinueBtn();
  buildSelectors();
  /* dopiero teraz autosave/decyzja: niepodjęta decyzja kasztelana
     wraca jako modal nad menu, zapis czeka pod „Kontynuuj” */
  if(typeof restorePendingDecision==='function') restorePendingDecision();
}
var INTRO_LINES=[
  'Na krańcu świata... gdzie woda jest życiem, a popiół pamięta dawne lasy... leży lenno Tharune.',
  'Ja, Auron Vey, oddaję je w twoje ręce, kasztelanie. W zamian żądam daniny: żaropyłu.',
  'Buduj drogi. Wysyłaj tragarzy na popieliska. I gromadź żaropył, zanim kupcy zamkną sezon.',
  'Karm swoich poddanych. Strzeż składów przed banitami Czarnego Seweryna.',
  'Lecz pamiętaj... każdy krok na popielisku niesie się echem. A pod popiołem... śpi ryjowiec.',
  'Zgromadź daninę, zanim wyschnie ostatnia cysterna. Zawiedziesz — lenno przejdzie w inne ręce.'
];
/* starty kwestii w nagraniu (s) — napisy idą za głosem, nie za znakami */
var INTRO_LINES_EN=[
  'At the edge of the world... where water is life, and ash remembers ancient forests... lies the Tharune Colony.',
  'I, Auron Vey, place it in your hands, castellan. In return I demand tribute: emberdust.',
  'Build roads. Send porters onto the ashlands. And gather emberdust before the merchants close the season.',
  'Feed your subjects. Guard the stores against Black Seweryn’s bandits.',
  'But remember... every step on the ashlands echoes. And beneath the ash... the burrower sleeps.',
  'Gather the tribute before the last cistern runs dry. Fail — and the colony passes to other hands.'
];
var INTRO_AUDIO_EN='assets/narrator-en-intro.mp3'; /* nagrane tym samym głosem */
var INTRO_TIMES=[0.9,9.58,18.06,27.12,33.75,43.33];
/* starty kwestii w angielskim nagraniu (s) — napisy idą za głosem EN */
var INTRO_TIMES_EN=[0.9,11.68,21.64,31.44,38.44,47.33];
var introTimer=null, introStart=0, introPausedAt=0, introLineIdx=-1;
var introFromGate=false, introPlaying=false, introFinished=true;
function introDuration(){
  var a=document.getElementById('narrator');
  return (a&&isFinite(a.duration)&&a.duration>5)?a.duration:(narratorLang()==='en'?59.6:52.8);
}
function playIntro(fromGate){
  introFromGate=!!fromGate;
  introFinished=false;
  introPlaying=false;
  if(typeof audioInit==='function') audioInit();
  document.getElementById('ovStart').hidden=true;
  document.documentElement.classList.remove('intro-gate-pending');
  var ov=document.getElementById('ovIntro');
  ov.hidden=false;
  var img=document.getElementById('introImg');
  img.style.animation='none'; void img.offsetWidth; img.style.animation='';
  var a=document.getElementById('narrator');
  introStart=performance.now(); introPausedAt=0; introLineIdx=-1;
  document.getElementById('introSub').textContent='';
  document.getElementById('introBar').style.width='0%';
  syncIntroButtons(false);
  duckGameAudio(true);
  if(!a){ introPlayRejected(); return; }
  a.src=narratorLang()==='en'?INTRO_AUDIO_EN:'assets/narrator-v3-intro.mp3';
  try{ a.currentTime=0; }catch(e){}
  var pr;
  try{ pr=a.play(); }catch(e){ pr=null; introPlayRejected(); return; }
  if(pr&&pr.then){
    pr.then(function(){
      if(introFinished) return;
      introPlaying=true;
      introStart=performance.now();
      if(introTimer) clearInterval(introTimer);
      introTimer=setInterval(updateIntro,120);
      updateIntro();
    }).catch(function(){ introPlayRejected(); });
  } else {
    introPlaying=true;
    if(introTimer) clearInterval(introTimer);
    introTimer=setInterval(updateIntro,120);
    updateIntro();
  }
}
function introPlayRejected(){
  /* głos nie ruszył: nie udajemy odtwarzania napisami, flaga
     zostaje niezapisana, bramka wraca z prośbą o stuknięcie */
  introPlaying=false;
  introFinished=true;
  if(introTimer){ clearInterval(introTimer); introTimer=null; }
  duckGameAudio(false);
  if(introFromGate&&introGatePending()){
    showIntroGate(true);
  } else {
    document.getElementById('ovIntro').hidden=true;
    document.getElementById('ovStart').hidden=false;
    if(typeof hintFlash==='function')
      hintFlash(introLangEn()
        ?'🎙 The intro voice could not start — tap Watch the intro again.'
        :'🎙 Głos intro nie ruszył — stuknij jeszcze raz „Obejrzyj intro z głosem”.');
  }
}
function updateIntro(){
  if(introFinished) return;
  var a=document.getElementById('narrator');
  var dur=introDuration();
  var t=a?a.currentTime:0;
  if(introPausedAt) t=introPausedAt;
  var times=narratorLang()==='en'?INTRO_TIMES_EN:INTRO_TIMES;
  var idx=0;
  for(var i=0;i<times.length;i++) if(t>=times[i]-0.15) idx=i;
  if(idx!==introLineIdx){
    introLineIdx=idx;
    var sub=document.getElementById('introSub');
    sub.classList.add('fade');
    (function(line){ setTimeout(function(){
      if(!introFinished){ sub.textContent=line; sub.classList.remove('fade'); }
    },190); })((narratorLang()==='en'?INTRO_LINES_EN:INTRO_LINES)[idx]);
  }
  document.getElementById('introBar').style.width=clamp(t/dur*100,0,100)+'%';
  if(introPlaying&&!introPausedAt&&t>=dur-0.15) endIntro();
}
function stopIntroAudio(){
  var a=document.getElementById('narrator');
  if(a&&a.pause) a.pause();
  introPlaying=false;
  if(typeof duckGameAudio==='function'&&!narratorBusy) duckGameAudio(false);
  if(introTimer){ clearInterval(introTimer); introTimer=null; }
}
function endIntro(){
  if(introFinished&&document.getElementById('ovIntro').hidden) return;
  introFinished=true;
  stopIntroAudio();
  document.getElementById('ovIntro').hidden=true;
  if(introFromGate||introGatePending()){
    introFromGate=false;
    finishIntroGate();
  } else {
    document.getElementById('ovStart').hidden=false;
  }
}
document.getElementById('btnIntro').addEventListener('click',function(){ playIntro(false); });
document.getElementById('introSkip').addEventListener('click',endIntro);
document.getElementById('introPause').addEventListener('click',function(){
  var a=document.getElementById('narrator');
  if(a&&!a.paused){
    a.pause(); introPausedAt=a.currentTime; introPlaying=false;
    syncIntroButtons(true);
  } else if(a){
    var pr;
    try{ pr=a.play(); }catch(e){ pr=null; }
    if(pr&&pr.catch) pr.catch(function(){
      introPausedAt=a.currentTime||introPausedAt;
      introPlaying=false;
      syncIntroButtons(true);
    });
    if(pr&&pr.then) pr.then(function(){
      introPausedAt=0; introPlaying=true; syncIntroButtons(false);
    });
    else { introPausedAt=0; introPlaying=true; syncIntroButtons(false); }
  }
});
var _narratorEl=document.getElementById('narrator');
if(_narratorEl) _narratorEl.addEventListener('ended',function(){
  if(!document.getElementById('ovIntro').hidden) endIntro();
});
document.getElementById('btnIntroGateWatch').addEventListener('click',function(){
  playIntro(true);
});
document.getElementById('btnIntroGateSkip').addEventListener('click',function(){
  introFromGate=false;
  introFinished=true;
  stopIntroAudio();
  finishIntroGate();
});
/* przełącznik PL/EN na bramce obsługuje moduł 22 (setLang),
   który po zmianie woła syncIntroGateLang() */
/* pierwszy start: bramka zamiast menu (klasa z <head> już ją
   pokazuje; tu synchronizujemy język i chowamy modal decyzji) */
if(introGatePending()) showIntroGate(false);
else syncIntroGateLang();


/* Licznik graczy/wizyt (darmowy, bez konta): Abacus hit counter.
   Prywatność: wysyłamy wyłącznie nazwę licznika — bez cookies,
   bez identyfikatorów, bez danych o grze. „Gracz” liczy się raz
   na przeglądarkę (flaga localStorage), „wizyta” przy każdym
   otwarciu menu. Gdy sieć/usługa niedostępna, linia znika po cichu. */
(function visitCounter(){
  var el=document.getElementById('visitStats');
  if(!el||typeof fetch!=='function') return;
  var base='https://abacus.jasoncameron.dev/hit/zaropyl-emberdust-tharune/';
  var get='https://abacus.jasoncameron.dev/get/zaropyl-emberdust-tharune/';
  function num(u){
    return fetch(u,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer'})
      .then(function(r){ return r.ok?r.json():null; })
      .then(function(j){ return j&&typeof j.value==='number'?j.value:null; })
      .catch(function(){ return null; });
  }
  var first=false;
  try{
    first=!localStorage.getItem('zaropyl-counted-v1');
    if(first) localStorage.setItem('zaropyl-counted-v1','1');
  }catch(e){}
  Promise.all([
    num(base+'visits'),
    num((first?base:get)+'players')
  ]).then(function(vals){
    if(vals[0]==null&&vals[1]==null) return;
    var fmt=function(n){ return n==null?'—':String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' '); };
    el.textContent='👥 Gracze: '+fmt(vals[1])+' · wizyty: '+fmt(vals[0]);
    el.hidden=false;
  });
})();
