/* Żaropył — moduł JS 12/22: 12-story-simulation.js
   kronika, Brama Popielisk, Echo Talu, krok symulacji, samouczek.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- kronika: rozdziały odblokowywane czynami gracza ---------- */
function storyUnlock(id){
  if(S.storySeen[id]) return;
  /* rozdziały nie wyskakują jeden po drugim: kolejny czeka, aż
     poprzedni chip zostanie przeczytany albo minie 25 s gry
     (gra od zera 31.12: rozdziały II i III naraz) */
  if(id!=='final'&&S.storyQueue.length&&S.t-(S.storyLastT||-99)<25) return;
  S.storyLastT=S.t;
  var ch=null;
  STORY.forEach(function(c){ if(c.id===id) ch=c; });
  if(!ch) return;
  S.storySeen[id]=true;
  S.storyQueue.push(ch);
  log('📜 Kronika: '+ch.chapter+' — '+ch.title+'. Czytaj chipem nad mapą, gdy będziesz gotowy.');
  /* rozdział zgłasza się chipem i czeka — nigdy nie zasłania gry
     w środku najazdu ani nie zatrzymuje czasu bez zgody gracza */
  refreshStoryChip();
  sfx('complete',8,8,0.45);
  updateChronCard();
}
function refreshStoryChip(){
  var chip=document.getElementById('storyChip');
  if(!chip) return;
  var show=S.storyQueue.length>0&&S.started&&!S.over&&
    document.getElementById('ovStoryEvent').hidden;
  chipState.story=show;
  if(show){
    var ch=S.storyQueue[0];
    var key=ch.id+':'+S.storyQueue.length;
    if(chipState.storyKey!==key){ chipState.storyKey=key; chipState.storySince=performance.now(); }
    var txt=ch.chapter+': '+ch.title+(S.storyQueue.length>1?' (+'+(S.storyQueue.length-1)+')':'');
    if(chip._txt!==txt){ chip._txt=txt; document.getElementById('storyChipTxt').textContent=txt; }
  }
  syncChips();
}
var storyWasPaused=false, storyBriefing=false;
function openStoryEvent(){
  if(!S.storyQueue.length) return;
  storyBriefing=false;
  var laterBtn=document.getElementById('btnStoryEventLater');
  var doneBtn=document.getElementById('btnStoryEventNext');
  if(laterBtn){ laterBtn.hidden=false; laterBtn.textContent='Później'; }
  if(doneBtn) doneBtn.textContent='Dalej — do dzieła';
  var ch=S.storyQueue[0];
  var who=CHARACTERS[ch.who];
  document.getElementById('storyEventKicker').textContent=ch.chapter+' · Kronika lenna';
  document.getElementById('storyEventTitle').textContent=ch.title;
  document.getElementById('storyEventWho').textContent=who.name+' — '+who.role;
  document.getElementById('storyEventText').textContent=ch.text;
  document.getElementById('storyEventQuote').textContent=who.quote;
  document.getElementById('storyPortrait').innerHTML=portraitSVG(ch.who);
  document.getElementById('ovStoryEvent').hidden=false;
  /* pauza tylko na czas czytania i tylko, gdy gracz sam otworzył arkusz */
  storyWasPaused=S.paused;
  S.paused=true;
  var bp=document.getElementById('btnPause');
  bp.textContent='▶'; bp.classList.add('on');
  refreshStoryChip();
}
function showNextStoryEvent(){ refreshStoryChip(); }
/* Odprawa po przejściu z ekranu zwycięstwa: ten sam arkusz co
   kronika, ale zamknięcie nie usuwa rozdziału z kolejki. Gra stoi
   w pauzie, dopóki kasztelan nie powie „Dalej — do dzieła”. */
function showMissionBriefing(mission){
  if(!mission) return;
  storyBriefing=true;
  var who=CHARACTERS[mission.who]||CHARACTERS.elowen;
  var idx=CAMPAIGN.indexOf(mission);
  document.getElementById('storyEventKicker').textContent=
    'Odprawa · Misja '+(idx+1)+' z '+CAMPAIGN.length+' · '+mission.act;
  document.getElementById('storyEventTitle').textContent=mission.title;
  document.getElementById('storyEventWho').textContent=who.name+' — '+who.role;
  document.getElementById('storyEventText').textContent=mission.brief+
    '\n\nCele główne:\n'+mission.obj.map(function(o){
      return '• '+objLabel(objParts(o)); }).join('\n')+
    (mission.opt.length?'\n\nCele dodatkowe:\n'+mission.opt.map(function(o){
      return '★ '+objLabel(objParts(o)); }).join('\n'):'');
  document.getElementById('storyEventQuote').textContent=who.quote;
  document.getElementById('storyPortrait').innerHTML=portraitSVG(mission.who);
  var laterBtn=document.getElementById('btnStoryEventLater');
  var doneBtn=document.getElementById('btnStoryEventNext');
  if(laterBtn) laterBtn.hidden=true;
  if(doneBtn) doneBtn.textContent='Dalej — do dzieła';
  document.getElementById('ovStoryEvent').hidden=false;
  storyWasPaused=false;
  S.paused=true;
  var bp=document.getElementById('btnPause');
  bp.textContent='▶'; bp.classList.add('on');
  refreshStoryChip();
}
function closeStoryEvent(done){
  document.getElementById('ovStoryEvent').hidden=true;
  if(storyBriefing) storyBriefing=false;
  else if(done!==false) S.storyQueue.shift(); /* „Później" zostawia rozdział w chipie */
  if(S.started&&!S.over&&!storyWasPaused){
    S.paused=false;
    var bp=document.getElementById('btnPause');
    bp.textContent='❚❚'; bp.classList.remove('on');
  }
  refreshStoryChip();
  updateChronCard();
}
/* cele kampanii są ŻYWE jak danina: muszą być spełnione naraz
   w chwili ukończenia misji. Rozbiórka budynku albo utrata ludzi
   cofa cel i gra mówi o tym wprost (koniec zatrzasku z audytu).
   S.missionDone pamięta tylko powiadomienia i jednorazowe efekty Talu. */
function checkMission(){
  if(!S.mission||S.over) return;
  var mission=missionById(S.mission); if(!mission) return;
  if(!S.missionDone) S.missionDone={};
  mission.obj.forEach(function(o,i){
    var p=objParts(o), key=mission.id+':m'+i;
    if(p.kind!=='spice'&&S.missionDone[key]&&!objDoneNow(p)){
      S.missionDone[key]=false;
      log('⚠ Cel misji przestał być spełniony: '+objLabel(p)+' ('+objProgressTxt(p)+'). Musi być spełniony na końcu misji.',true);
    }
    if(p.kind!=='spice'&&!S.missionDone[key]&&objDoneNow(p)){
      S.missionDone[key]=true;
      log('🎯 Cel misji spełniony: '+objLabel(p)+'.');
      sfx('complete',8,8,0.5);
      /* obcy sojusznik: każdy eksperyment komunikacyjny to odpowiedź Talu
         i konkretna pomoc, nie tylko wpis w kronice */
      (mission.ally||[]).forEach(function(a){
        if(a.obj!==i) return;
        if(S.missionDone[mission.id+':ally'+i]) return;
        S.missionDone[mission.id+':ally'+i]=true;
        if(a.effect==='reveal'){
          var bx=0,by=0,bv=-1;
          for(var yy=0;yy<GH;yy++)for(var xx=0;xx<GW;xx++)
            if(spiceAmt[yy][xx]>bv){ bv=spiceAmt[yy][xx]; bx=xx; by=yy; }
          for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){
            var tx=bx+dx,ty=by+dy;
            if(inMap(tx,ty)&&!rock[ty][tx]) spiceAmt[ty][tx]=Math.round(spiceAmt[ty][tx]*1.5)+10;
          }
          if(typeof fogRevealArea==='function') fogRevealArea(bx,by,6);
          pulse(bx,by,'#35d8c6'); pulse(bx,by,'#ff8f2e');
          if(typeof alarmFocus==='function') alarmFocus(bx,by);
          log('◉ Talu pokazuje najbogatsze złoże żaropyłu — kamera prowadzi tam, a złoże jest bogatsze, niż myślałeś.');
        } else if(a.effect==='calm'){
          S.noiseMul*=0.65; S.noise=Math.max(0,S.noise-25);
          log('◉ Pieśń ciszy Talu: hałas na popielisku rośnie odtąd o 35% wolniej, a ryjowiec śpi głębiej.');
        }
        S.storyQueue.push({chapter:'Sygnał z popielisk',title:a.title,who:mission.who,text:a.text});
        refreshStoryChip(); updateChronCard();
      });
    }
  });
  if(S.spice>=S.goal&&missionMainDone(mission)) endGame(true);
}
/* ---------- Brama Popielisk: adresy światów i ekspedycje ----------
   Starożytny pierścień na końcu wschodniej drogi. Każda plansza ma adres
   z czterech znaków; kampania odblokowuje adresy, a ekspedycja przez bramę
   wraca z łupem z innego świata. Koszt i czas chronią przed spamem:
   15 wody + 20 żywności, ok. 90 s podróży, czasem opóźnienie. */
var expDest=null, expTeam='handel';
/* Drużyny bramy (inspiracja: zespoły przechodzące przez wrota
   i samotna misja naukowa — pomysły, nie kopie): zwiad wraca
   z mapą i ciszą, handel z zapasami, naukowcy z wiedzą.
   Żadna drużyna nie przywozi żaropyłu do daniny — daninę noszą
   tragarze po drogach, to rdzeń gry. */
var EXP_TEAMS={
  zwiad:{name:'Zwiad',t:60},
  handel:{name:'Handel',t:90},
  nauka:{name:'Naukowcy',t:110}
};
function expeditionDests(){
  return Object.keys(SCENARIOS).filter(function(id){
    return id!==S.scenario&&mapUnlocked(id);
  });
}
function dialLockedCount(){
  var e=S.expedition;
  if(!e) return 0;
  var elapsed=e.total-e.t;
  return Math.min(4,Math.floor(elapsed/1.1)+ (elapsed>0?1:0));
}
function sendExpedition(){
  if(!S.started||S.over||S.expedition) return;
  if(S.gateRaid){ hintFlash('◉ Brama zajęta: oddział łupieżczy jest za bramą. Poczekaj na jego powrót.'); return; }
  var dest=expDest&&expeditionDests().indexOf(expDest)>=0?expDest:expeditionDests()[0];
  if(!dest){ hintFlash('◉ Brama milczy: najpierw odblokuj kolejną planszę w kampanii, by poznać jej adres.'); return; }
  if((S.expeditionCd||0)>0){ hintFlash('◉ Brama stygnie po poprzedniej ekspedycji — poczekaj '+Math.ceil(S.expeditionCd)+' s.'); return; }
  if(S.water<15||S.food<20){
    hintFlash('◉ Ekspedycja potrzebuje 15 wody i 20 żywności na drogę.');
    sfx('error',8,8,0.7); return;
  }
  S.water-=15; S.food-=20;
  checkWaterWarning();
  var team=EXP_TEAMS[expTeam]||EXP_TEAMS.handel;
  S.expedition={dest:dest,team:expTeam,t:team.t,total:team.t,delayed:false,dialAnnounced:0};
  var sc=SCENARIOS[S.scenario];
  log('◉ Wybieranie adresu '+SCENARIOS[dest].addr+' — znaki blokują się po kolei. Drużyna: '+team.name+'.');
  hintFlash('◉ Brama: adres '+sc.addr+' → '+SCENARIOS[dest].addr+' ('+SCENARIOS[dest].name+')');
  sfx('complete',sc.roadEnd||20,9,0.8); haptic(18);
  pulse((sc.roadEnd||20)+1,9,'#35d8c6');
  renderExpedition(true);
}
function expeditionReward(e){
  var dest=SCENARIOS[e.dest], gain='';
  if(e.team==='zwiad'){
    var bx=0,by=0,bv=-1;
    for(var yy=0;yy<GH;yy++)for(var xx=0;xx<GW;xx++)
      if(spiceAmt[yy][xx]>bv){ bv=spiceAmt[yy][xx]; bx=xx; by=yy; }
    S.noise=Math.max(0,S.noise-18);
    if(typeof fogRevealArea==='function') fogRevealArea(bx,by,6);
    pulse(bx,by,'#35d8c6');
    if(typeof alarmFocus==='function') alarmFocus(bx,by);
    gain='mapę najbogatszego złoża (kamera prowadzi tam) i ciszę na popielisku (−18 hałasu)';
  } else if(e.team==='nauka'){
    S.insight=(S.insight||0)+1;
    if(S.insight%3===1){ S.noiseMul*=0.88; gain='wiedzę o popieliskach: hałas rośnie odtąd o 12% wolniej'; }
    else if(S.insight%3===2){ S.workBoostT=180; gain='lepszą organizację pracy: tempo +15% przez 3 minuty'; }
    else { S.morale=Math.min(100,S.morale+10); gain='opowieści z innego świata: morale +10'; }
  } else {
    if(simRandom()<0.5){ var st=16+Math.round(simRandom()*12); S.stone+=st; gain='+'+st+' budulca od kupców zza bramy'; }
    else { var fd=18+Math.round(simRandom()*12); S.food=Math.min(foodCap(),S.food+fd); gain='+'+fd+' żywności od kupców zza bramy'; }
  }
  log('◉ Ekspedycja wraca przez bramę ze świata „'+dest.name+'” ('+dest.addr+'): '+gain+'.');
  if(typeof gateExpeditionReturned==='function') gateExpeditionReturned(e.team);
  hintFlash('◉ Ekspedycja wróciła: '+gain+'.');
}
function expeditionTick(dt){
  if(S.expeditionCd>0) S.expeditionCd-=dt;
  if(S.gateGuardT>0) S.gateGuardT-=dt;
  if(S.workBoostT>0) S.workBoostT-=dt;
  var e=S.expedition;
  if(!e) return;
  e.t-=dt;
  var locked=dialLockedCount();
  if(locked>(e.dialAnnounced||0)){
    e.dialAnnounced=locked;
    var glyphs=(SCENARIOS[e.dest].addr||'').split(' ');
    if(locked<=4) log('◉ Znak '+(glyphs[locked-1]||'')+' zablokowany ('+locked+'/4).');
    if(locked===4) hintFlash('◉ Adres zablokowany — brama otwarta. Drużyna w drodze.');
    renderExpedition(true);
  }
  if(e.t>0){
    if(!e.delayed&&!e.delayChecked&&e.t<e.total/2){ e.delayChecked=true;
      if(simRandom()<0.10){ e.delayed=true; e.t+=40;
      log('◉ Ekspedycja spóźnia się: po drugiej stronie bramy burza popieliskowa. Wrócą później, cali i zdrowi.',true);
      }
    }
    return;
  }
  S.expedition=null; S.expeditionCd=60;
  expeditionReward(e);
  sfx('complete',8,8,0.9);
  var wh=firstBuilding('warehouse');
  if(wh) pulse(wh.x+0.5,wh.y+0.5,'#35d8c6');
  renderExpedition(true);
}
function renderExpedition(force){
  var box=document.getElementById('expDest'); if(!box||!S) return;
  var dests=expeditionDests();
  if(!expDest||dests.indexOf(expDest)<0) expDest=dests[0]||null;
  var locked=S.expedition?dialLockedCount():(S.gateRaid?4:0);
  var key=[S.scenario,dests.join(','),expDest,expTeam,locked,
    S.expedition?Math.ceil(S.expedition.t/5):0,
    S.gateRaid?Math.ceil(S.gateRaid.t/5):0,
    Math.ceil((S.expeditionCd||0)/5),S.water>=15,S.food>=20].join('|');
  if(!force&&box._k===key) return;
  box._k=key;
  box.innerHTML='';
  if(!dests.length){
    box.innerHTML='<p class="fine" style="grid-column:1/-1">Znasz tylko adres tego świata ('+
      (SCENARIOS[S.scenario].addr||'')+'). Ukończ misję kampanii, by poznać adres kolejnej planszy.</p>';
  } else dests.forEach(function(id){
    var b=document.createElement('button');
    b.type='button'; b.className=id===expDest?'on':'';
    b.innerHTML=SCENARIOS[id].addr+'<br>'+SCENARIOS[id].name;
    b.addEventListener('click',function(){ expDest=id; renderExpedition(true); });
    box.appendChild(b);
  });
  document.querySelectorAll('#expTeam button').forEach(function(b){
    var on=b.dataset.team===expTeam;
    b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false');
    b.disabled=!!S.expedition||!!S.gateRaid;
  });
  var glyphs=((S.expedition?SCENARIOS[S.expedition.dest].addr:
    (S.gateRaid?SCENARIOS[S.gateRaid.dest].addr:
    (expDest?SCENARIOS[expDest].addr:SCENARIOS[S.scenario].addr)))||'◉ △ ≋ ♜').split(' ');
  document.querySelectorAll('.dialGlyph').forEach(function(g,i){
    g.textContent=glyphs[i]||'◉';
    g.classList.toggle('locked',i<locked);
  });
  var btn=document.getElementById('btnExpedition');
  var info=document.getElementById('expInfo');
  if(S.expedition){
    btn.disabled=true;
    btn.textContent=locked<4?('◉ Wybieranie adresu… znak '+locked+'/4')
      :('◉ Drużyna w drodze — powrót za '+Math.ceil(S.expedition.t)+' s');
    info.textContent='Brama otwarta na adres '+SCENARIOS[S.expedition.dest].addr+
      ' ('+SCENARIOS[S.expedition.dest].name+'), drużyna: '+(EXP_TEAMS[S.expedition.team]||{}).name+
      '. Pierścień na końcu wschodniej drogi świeci turkusem.';
  } else if(S.gateRaid){
    btn.disabled=true;
    btn.textContent='⚔ Brama zajęta wyprawą łupieżczą — powrót za '+Math.ceil(S.gateRaid.t)+' s';
    info.textContent='Oddział grabi świat „'+SCENARIOS[S.gateRaid.dest].name+
      '”. Ekspedycja pokojowa poczeka na powrót wojska.';
  } else if((S.expeditionCd||0)>0){
    btn.disabled=true;
    btn.textContent='◉ Brama stygnie — '+Math.ceil(S.expeditionCd)+' s';
    info.textContent='Znaki adresu gasną powoli. Następna ekspedycja, gdy pierścień ostygnie.';
  } else {
    btn.disabled=!dests.length;
    btn.textContent='◉ Wybierz adres i wyślij drużynę (15 wody, 20 żywności)';
    info.textContent='Adres tego świata: '+(SCENARIOS[S.scenario].addr||'')+
      '. Zwiad wraca z mapą i ciszą, handel z zapasami, naukowcy z wiedzą. Ekspedycje pokojowe daniny nie przywożą — żaropył do daniny daje dopiero grabież wojska (od misji 5).';
  }
  if(typeof gateSynergySummary==='function')
    info.textContent+=' '+gateSynergySummary();
  if(typeof renderGateRaid==='function') renderGateRaid();
}
/* ---------- Echo Talu: eksperyment komunikacyjny ----------
   Samotna misja i obcy sojusznik: Talu odpowiada trzema tonami,
   gracz powtarza sekwencję na padach. Sukces to konkretna pomoc
   i krok w nauce wspólnego języka, porażka nic nie kosztuje. */
var echoState={seq:[],step:0,playing:false,cdUntil:0,learned:0};
var echoGen=0;
var ECHO_FREQS=[262,392,587];
function echoPad(i,lit){
  var pad=document.querySelector('.echoPads button[data-echo="'+i+'"]');
  if(!pad) return;
  pad.classList.toggle('lit',!!lit);
}
function resetEchoState(){
  echoGen++;
  echoState={seq:[],step:0,playing:false,cdUntil:0,learned:0};
  document.querySelectorAll('.echoPads button').forEach(function(b){
    b.disabled=true; b.classList.remove('lit');
  });
  var btn=document.getElementById('btnEcho');
  if(btn) btn.disabled=false;
  var info=document.getElementById('echoInfo');
  if(info) info.textContent='Spod popiołu odpowiada echo. Wyślij sygnał, posłuchaj trzech tonów i powtórz je w tej samej kolejności — tak uczycie się wspólnego języka.';
}
function echoTone(i,delay){
  var gen=echoGen;
  if(typeof tone==='function') tone(ECHO_FREQS[i],0.42,'sine',0.16,null,0,delay||0);
  setTimeout(function(){ if(gen===echoGen) echoPad(i,true); },(delay||0)*1000);
  setTimeout(function(){ if(gen===echoGen) echoPad(i,false); },(delay||0)*1000+380);
}
function startEcho(){
  var info=document.getElementById('echoInfo'), btn=document.getElementById('btnEcho');
  if(echoState.playing) return;
  if(S.t<echoState.cdUntil){
    if(info) info.textContent='Talu odpoczywa po rozmowie. Następny sygnał za '+Math.ceil(echoState.cdUntil-S.t)+' s. Nauczone słowa: '+echoState.learned+'.';
    return;
  }
  echoState.seq=[0,1,2].map(function(){ return Math.floor(simRandom()*3); });
  echoState.step=0; echoState.playing=true;
  document.querySelectorAll('.echoPads button').forEach(function(b){ b.disabled=true; });
  if(btn) btn.disabled=true;
  if(info) info.textContent='Słuchaj… Talu odpowiada trzema tonami.';
  echoState.seq.forEach(function(n,i){ echoTone(n,0.35+i*0.55); });
  var gen=echoGen;
  setTimeout(function(){
    if(gen!==echoGen||!echoState.playing) return;
    document.querySelectorAll('.echoPads button').forEach(function(b){ b.disabled=false; });
    if(info) info.textContent='Twoja kolej: powtórz trzy tony w tej samej kolejności.';
  },0.35*1000+3*550+250);
}
function echoTap(i){
  if(!echoState.playing) return;
  echoTone(i,0);
  var info=document.getElementById('echoInfo'), btn=document.getElementById('btnEcho');
  if(i!==echoState.seq[echoState.step]){
    echoState.playing=false; echoState.step=0;
    document.querySelectorAll('.echoPads button').forEach(function(b){ b.disabled=true; });
    if(btn) btn.disabled=false;
    if(info) info.textContent='Echo się urwało — to był inny ton. Spróbuj jeszcze raz, Talu jest cierpliwy.';
    return;
  }
  echoState.step++;
  if(echoState.step<3){
    if(info) info.textContent='Dobrze. Ton '+echoState.step+' z 3 — słuchaj dalej w pamięci.';
    return;
  }
  echoState.playing=false; echoState.learned++;
  echoState.cdUntil=S.t+90;
  document.querySelectorAll('.echoPads button').forEach(function(b){ b.disabled=true; });
  if(btn) btn.disabled=false;
  var reward='';
  if(echoState.learned%3===1){ S.noise=Math.max(0,S.noise-20); reward='Nauczone słowo: „cisza”. Talu nuci pieśń ciszy: hałas −20.'; }
  else if(echoState.learned%3===2){ S.morale=Math.min(100,S.morale+8); reward='Nauczone słowo: „dom”. Morale +8.'; }
  else { S.workBoostT=Math.max(S.workBoostT||0,120); reward='Nauczone słowo: „woda”. Wspólny rytm pracy: tempo +15% przez 2 minuty.'; }
  log('◉ Echo Talu powtórzone bez błędu. Nauczone słowa: '+echoState.learned+'. '+reward);
  if(info) info.textContent='Rozmowa udana! Nauczone słowa: '+echoState.learned+'. '+reward+' Następny sygnał za 90 s.';
  sfx('complete',8,8,0.7); haptic(14);
}
function storyTick(dt){
  if(S.noise>(S.maxNoise||0)) S.maxNoise=S.noise;
  S.storyT-=dt;
  if(S.storyT>0||!S.started||S.over) return;
  S.storyT=0.8;
  /* zanik zużycia dróg co 0,8 s, nie co tick symulacji: wcześniej
     0,92^60/s kasowało licznik, zanim pole drogi zdążyło zebrać
     6 przejść, więc ostrzeżenie o zatorze nigdy się nie pokazywało,
     a Object.keys leciało 60×/s na telefonie */
  if(S.roadUse) Object.keys(S.roadUse).forEach(function(k){
    S.roadUse[k]*=0.92; if(S.roadUse[k]<0.4) delete S.roadUse[k];
  });
  checkMission();
  if(typeof checkMissionEvent==='function') checkMissionEvent();
  if(typeof worldTick==='function') worldTick(0.8);
  expeditionTick(0.8);
  if(typeof gateRaidTick==='function') gateRaidTick(0.8);
  renderExpedition();
  if(buildingsOf('refinery').length) storyUnlock('huta');
  if(S.flags.firstSpice) storyUnlock('pierwszy');
  if(buildingsOf('barracks').length) storyUnlock('garnizon');
  if(S.stats.raids>0||S.raiders.length) storyUnlock('banici');
  if(S.worm.state==='stir'||S.worm.state==='hunt') storyUnlock('ryjowiec');
  if(S.spice>=S.goal/2) storyUnlock('polowa');
  updateChronCard();
}
function updateChronCard(){
  var el=document.getElementById('chronInfo');
  if(!el) return;
  var done=STORY.filter(function(c){return S.storySeen[c.id];});
  var next=STORY.filter(function(c){return !S.storySeen[c.id];})[0];
  el.textContent='Rozdziały: '+done.length+'/'+STORY.length+
    (done.length?' · ostatni: '+done[done.length-1].title:'')+
    (next?' · następny: '+next.title+' ('+next.when.toLowerCase()+')':' · kronika kompletna');
}
function renderChronicle(){
  var body=document.getElementById('chronicleBody');
  body.innerHTML=STORY.map(function(ch){
    var seen=!!S.storySeen[ch.id], who=CHARACTERS[ch.who];
    return '<div class="chapter'+(seen?'':' locked')+'"><div class="who">'+ch.chapter+' · '+
      (seen?who.name:'jeszcze nieodkryty')+'</div><h4>'+ch.title+'</h4>'+
      (seen?'<p>'+ch.text+'</p>':'<p><i>Odblokowanie: '+ch.when+'.</i></p>')+'</div>';
  }).join('');
  var campEl=document.getElementById('campChronicle');
  if(campEl) campEl.innerHTML=CAMPAIGN.map(function(m,i){
    var unlocked=missionUnlocked(i), done=!!CAMP.done[m.id];
    return '<div class="chapter'+(unlocked?'':' locked')+'"><div class="who">Misja '+(i+1)+' · '+
      SCENARIOS[m.map].name+' · adres '+SCENARIOS[m.map].addr+' · '+starsText(CAMP.stars[m.id]||0)+'</div><h4>'+
      (unlocked?m.title:'🔒 '+m.title)+'</h4>'+
      (unlocked?'<p>'+m.brief+'</p><p><i>'+(done?'Ukończona. ':'')+'Cele: '+
        m.obj.map(function(o){return objLabel(objParts(o));}).join(' · ')+'.</i></p>'
        :'<p><i>Odblokowanie: ukończ misję '+i+' „'+CAMPAIGN[i-1].title+'”.</i></p>')+'</div>';
  }).join('');
  document.getElementById('charGrid').innerHTML=Object.keys(CHARACTERS).map(function(id){
    var c=CHARACTERS[id];
    return '<div class="charCard"><div class="port">'+portraitSVG(id)+'</div><b>'+c.name+'</b>'+
      '<div class="role">'+c.role+'</div><p>'+c.bio+'</p><p class="quote">'+c.quote+'</p></div>';
  }).join('');
}
function openOverlay(id){
  if(id==='ovChronicle') renderChronicle();
  document.getElementById(id).hidden=false;
  if(S.started&&!S.over) S.paused=true;
}
function closeOverlay(id){
  document.getElementById(id).hidden=true;
  var startOpen=!document.getElementById('ovStart').hidden;
  var pauseOpen=!document.getElementById('ovPause').hidden;
  if(S.started&&!S.over&&!startOpen&&!pauseOpen&&document.getElementById('ovStoryEvent').hidden){
    S.paused=false;
    var bp=document.getElementById('btnPause');
    bp.textContent='❚❚'; bp.classList.remove('on');
  }
}

/* ---------- krok symulacji / koniec gry ---------- */
var _porterScratch=[];
var _tickGroups=[null,null,null], _builderGroup=[];
function compactInPlace(arr,keep){
  var w=0;
  for(var i=0;i<arr.length;i++) if(keep(arr[i])) arr[w++]=arr[i];
  arr.length=w;
}
function stepSim(dt){
  if(S.over) return;
  S.t+=dt; S.tick++;
  /* odrzut po trafieniu wchodzi w prędkość ciała: postać ślizga się,
     hamuje tarciem i dokańcza krok zamiast przesuwać się osobnym torem */
  /* bez alokacji co tick (concat/slice/filter 60-180x/s budziły GC
     na telefonie i dawały przycinki mimo lekkiego rysowania):
     tablice grup reużywane, tylko podmieniamy ich zawartość */
  _tickGroups[0]=S.porters; _tickGroups[1]=S.soldiers; _tickGroups[2]=S.raiders;
  _builderGroup[0]=S.builder; _builderGroup.length=S.builder?1:0;
  for(var tg=-1;tg<3;tg++){
    var tgroup=tg<0?_builderGroup:_tickGroups[tg];
    for(var ti=0;ti<tgroup.length;ti++){
      var u=tgroup[ti]; if(!u) continue;
      initMotion(u);
      if(u.kx||u.ky){ u.vx+=u.kx; u.vy+=u.ky; u.kx=0; u.ky=0; }
      if(u.liftT>0)u.liftT=Math.max(0,u.liftT-dt);
      if(u.setDownT>0)u.setDownT=Math.max(0,u.setDownT-dt);
      if(u.workHitT>0)u.workHitT=Math.max(0,u.workHitT-dt);
      if(u.attackT>0)u.attackT=Math.max(0,u.attackT-dt);
    }
  }
  updateEconomy(dt);
  updateBuilder(dt);
  /* migawka tragarzy w reużywanej tablicy: kolejność aktualizacji
     jak dawniej (slice), ale bez alokacji co tick */
  _porterScratch.length=0;
  for(var pi2=0;pi2<S.porters.length;pi2++) _porterScratch.push(S.porters[pi2]);
  for(var pi3=0;pi3<_porterScratch.length;pi3++) updatePorter(_porterScratch[pi3],dt);
  updateWorm(dt);
  updateRaids(dt);
  updateProjectiles(dt);
  updateMilitary(dt);
  storyTick(dt);
  updateOpponent(dt);
  if(typeof updateEndless==='function') updateEndless(dt); /* ♾ dyrektor SI i chunki (moduł 23) */
  updateInspirations(dt);
  compactInPlace(S.floats,function(f){ f.t+=dt; return f.t<1.6; });
  compactInPlace(S.parts,function(p){
    p.t+=dt;
    var windX=0.30+Math.sin(S.t*0.7)*0.10, windY=-0.13;
    var drag=p.debris?0.55:1.9;
    p.vx+=(windX-p.vx)*Math.min(1,drag*dt);
    p.vy+=(windY-p.vy)*Math.min(1,drag*dt);
    if(p.debris) p.vz-=4.6*dt;
    else p.vz+=(0.42-p.vz)*Math.min(1,1.8*dt); /* wyporność dymu */
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.z=(p.z||0)+p.vz*dt;
    if(p.z<0){ p.z=0; if(p.debris){ p.vz*=-0.38; p.vx*=0.68; p.vy*=0.68; } }
    return p.t<p.life;
  });
  separateCharacters(dt);
  compactInPlace(S.pulses,function(p){ p.t+=dt; return p.t<0.9; });
  S.histT-=dt;
  if(S.histT<=0){ S.histT=5; S.history.push({t:S.t,water:S.water,food:S.food,spice:S.spice}); if(S.history.length>240)S.history.shift(); }
  tutorialTick();
}
function drawEndChart(){
  var c=document.getElementById('endChart'); if(!c||!S.history.length)return;
  var g=c.getContext('2d'), W=c.width,H=c.height;
  g.clearRect(0,0,W,H);
  g.strokeStyle='rgba(232,172,92,0.25)'; g.lineWidth=1;
  for(var i=1;i<4;i++){ g.beginPath(); g.moveTo(0,H*i/4); g.lineTo(W,H*i/4); g.stroke(); }
  var maxV=Math.max(S.goal,waterCap(),foodCap(),1), maxT=Math.max(30,S.history[S.history.length-1].t);
  [['water','#35d8c6'],['food','#9ed06a'],['spice','#ff8f2e']].forEach(function(pair){
    g.strokeStyle=pair[1]; g.lineWidth=2.4; g.beginPath();
    S.history.forEach(function(h,j){
      var x=h.t/maxT*(W-16)+8, y=H-8-clamp(h[pair[0]]/maxV,0,1)*(H-18);
      if(j===0)g.moveTo(x,y); else g.lineTo(x,y);
    });
    g.stroke();
  });
}
function endGame(won,reason){
  if(S.over) return;
  /* ♾ endless: danina i rywal nie kończą gry — domykają etap,
     mapa rośnie o chunk (moduł 23). Kończy tylko wyschnięcie. */
  if(S.endless&&!S.mission&&(won||reason==='rival')&&
     typeof endlessStageComplete==='function'){
    endlessStageComplete(won,reason); return;
  }
  /* danina gotowa, ale cele główne misji jeszcze nie: gra toczy się dalej,
     a chip celu pokazuje, czego brakuje (checkMission domknie misję) */
  if(won&&S.mission){
    var _m=missionById(S.mission);
    if(_m&&!missionMainDone(_m)){
      if(!S.flags.missionWait){
        S.flags.missionWait=true;
        var missing=_m.obj.filter(function(o,i){
          return objState(_m,'m'+i,objParts(o))!=='done';
        }).map(function(o){ return objLabel(objParts(o)); });
        log('✦ Danina zgromadzona! Misja „'+_m.title+'” wymaga jeszcze: '+missing.join(' · ')+'.');
        hintFlash('✦ Danina gotowa — dokończ cele misji: '+missing.join(' · '));
      }
      return;
    }
  }
  S.over=true; S.won=won; S.paused=true;
  /* narzędzie i tooltip nie zostają pod ekranem końca; HUD odświeżamy
     przed overlayem, żeby licznik daniny zgadzał się z podsumowaniem */
  if(typeof setTool==='function') setTool(null);
  if(typeof hideTooltip==='function') hideTooltip();
  S.pendingOrder=null;
  if(typeof revealAllFog==='function') revealAllFog(); /* koniec misji odsłania całą planszę */
  if(typeof clearAutosave==='function') clearAutosave();
  if(won) S.storySeen['final']=true;
  document.getElementById('ovStoryEvent').hidden=true; S.storyQueue=[]; refreshStoryChip();
  var mm=Math.floor(S.t/60), ss=Math.floor(S.t%60);
  var rivalWon=!won&&reason==='rival';
  /* pamięć SI: zapisz styl i tempo gracza na kolejne gry sesji */
  PLAYER_PROFILE.games++;
  if(won) PLAYER_PROFILE.wins++;
  S.metrics.style=classifyStyle();
  PLAYER_PROFILE.styles[S.metrics.style]=(PLAYER_PROFILE.styles[S.metrics.style]||0)+1;
  PLAYER_PROFILE.lastStyle=S.metrics.style;
  var rateNow=S.spice/Math.max(0.6,S.t/60);
  PLAYER_PROFILE.avgRate=PLAYER_PROFILE.avgRate?PLAYER_PROFILE.avgRate*0.6+rateNow*0.4:rateNow;
  document.getElementById('endTitle').textContent=won?'DANINA PRZYJĘTA ✦':(rivalWon?'RYWAL BYŁ SZYBSZY':'LENNO WYSCHŁO');
  document.getElementById('endSub').textContent=won?S.goal+' żaropyłu dla seniora':(rivalWon?'rywal zgromadził daninę pierwszy':'woda się skończyła');
  document.getElementById('endText').textContent=won
    ? STORY[STORY.length-1].text+' Lira Voss płaci złotem gwiezdnym, Odon Żelazny salutuje garnizonem, a Matka Elowen dopisuje ostatni rozdział kroniki.'
    : rivalWon
    ? 'Baron Kazimir dostarczył daninę przed tobą, a Auron Vey dotrzymał słowa: lenno przechodzi w inne ręce. Odon odprowadza garnizon, Lira zamyka księgę, a kronika kończy się przedwcześnie. Następnym razem: krótsze trasy tragarzy, piekarnia wcześniej, wieża i koszary przy składzie.'
    : 'Ostatnia cysterna wyschła, a wieże rosy nie nadążyły. Matka Elowen gasi lampę kroniki, poddani porzucają płaskowyż, a głos seniora milknie. Następnym razem: więcej wież rosy, cysterna wcześniej i krótsze trasy tragarzy.';
  document.getElementById('endStats').textContent='Czas: '+mm+':'+(ss<10?'0':'')+ss+' · żaropył: '+S.spice+'/'+S.goal+
    (S.opponent!=='none'?' · rywal: '+Math.floor(S.rival.spice)+'/'+S.goal:'')+
    ' · twój styl: '+S.metrics.style+' · dostaw daniny: '+S.stats.loads+
    ' · zbudowano: '+S.stats.built+' · najazdów: '+S.stats.raids+' · banitów powalonych: '+S.stats.raidersStopped+' · tragarzy pożartych: '+S.stats.eaten;
  /* kampania: gwiazdki, odblokowanie następnej misji i planszy */
  var endMissionEl=document.getElementById('endMission');
  /* panel decyzji mieszka teraz na górze ekranu końca (index.html);
     czyścimy go przed każdym końcem gry, a wygrana misja renderuje
     go od nowa — przegrana/wolna gra nie pokazują starego wyboru */
  var endDecisionEl=document.getElementById('endDecision');
  if(endDecisionEl) endDecisionEl.innerHTML='';
  var endNextEl=document.getElementById('endNextBtns');
  if(endNextEl) endNextEl.innerHTML=''; /* przycisk poprzedniej misji nie zostaje pod decyzją */
  ['btnAgain','btnEndMenu'].forEach(function(id){
    var b=document.getElementById(id);
    if(b){ delete b.dataset.skipDecisionArmed; b.classList.remove('armed'); }
  });
  var mission=S.mission?missionById(S.mission):null;
  if(mission){
    var mi=CAMPAIGN.indexOf(mission);
    document.getElementById('btnAgain').textContent='↻  Powtórz misję';
    if(won){
      var stars=missionStars(mission);
      var availBefore=availableMissions();
      if(typeof saveInheritance==='function') saveInheritance();
      CAMP.done[mission.id]=true;
      CAMP.stars[mission.id]=Math.max(CAMP.stars[mission.id]||0,stars);
      campSave();
      document.getElementById('endTitle').textContent='MISJA UKOŃCZONA ✦';
      document.getElementById('endSub').textContent='Misja '+(mi+1)+' z '+CAMPAIGN.length+': '+mission.title+' · '+mission.act;
      document.getElementById('endText').textContent=
        (mission.id==='m10'&&typeof EPILOGUES!=='undefined')
          ? EPILOGUES[dominantFaction()]
          : (mission.id==='m20'&&typeof EPILOGUES_WORLDS!=='undefined')
            ? EPILOGUES_WORLDS[dominantFaction()] : mission.epi;
      var avail=availableMissions();
      var newly=avail.filter(function(i){ return availBefore.indexOf(i)<0; });
      /* Następna misja = bezpośredni następcy ukończonej misji, nie
         front kampanii: przy starym zapisie powtórka misji 1
         proponowała misję 11 zamiast 2 (gra od zera 31.12). */
      var successors=CAMPAIGN.map(function(m,i){return i;}).filter(function(i){
        return (CAMPAIGN[i].req||[]).indexOf(mission.id)>=0&&missionUnlocked(i);
      });
      var nextList=successors.length?successors:avail;
      var unlockedTxt='';
      if(nextList.length){
        unlockedTxt=(newly.length
          ? 'Odblokowano: '+newly.map(function(i){
              return 'misję '+(i+1)+' „'+CAMPAIGN[i].title+'”'+
                (CAMPAIGN[i].map!==mission.map&&CAMPAIGN[i].title!==SCENARIOS[CAMPAIGN[i].map].name?' i planszę „'+SCENARIOS[CAMPAIGN[i].map].name+'”':'');
            }).join(' oraz ')+'. '
          : '')+(nextList.length>1
            ? 'Drzewo się rozgałęzia: wybierz, którą gałęzią idziesz dalej — kolejność zmienia kolejne decyzje.'
            : 'Następna misja czeka.');
      } else {
        unlockedTxt='Kampania ukończona w całości — wszystkie plansze są twoje w wolnej grze. Tharune należy do ciebie, kasztelanie.';
      }
      /* przycisk następnej misji widać od razu pod decyzją:
         do wyboru gałęzi jest wyłączony z wyjaśnieniem, a jedno
         stuknięcie opcji decyzji odblokowuje go natychmiast */
      var renderNext=function(){
        var box=document.getElementById('endNextBtns');
        if(!box) return;
        box.innerHTML='';
        var pending=(typeof pendingPostDecision==='function')&&
          !!pendingPostDecision();
        if(pending&&nextList.length){
          var note=document.createElement('p');
          note.className='fine endNextNote';
          note.textContent='🌳 Wybierz gałąź decyzji powyżej — następna misja odblokuje się od razu po jednym stuknięciu.';
          box.appendChild(note);
        }
        nextList.forEach(function(i){
          var b=document.createElement('button');
          b.type='button'; b.className='bigbtn';
          b.textContent='▶  Misja '+(i+1)+': '+CAMPAIGN[i].title+' ('+CAMPAIGN[i].act+')';
          if(pending){
            b.disabled=true;
            b.setAttribute('aria-disabled','true');
            b.title='Najpierw wybierz gałąź decyzji kasztelana';
          }
          b.addEventListener('click',function(){
            if(typeof guardPendingPostDecision==='function'&&
               guardPendingPostDecision(b)) return;
            startMission(i,true);
          });
          box.appendChild(b);
        });
      };
      window._renderNextMissions=renderNext;
      endMissionEl.innerHTML='<div class="emStars">'+starsText(stars)+'</div>'+
        '<div class="emTitle">'+mission.title+(mission.title===SCENARIOS[mission.map].name?'':' · '+SCENARIOS[mission.map].name)+'</div>'+
        '<ul class="objList">'+mission.obj.map(function(o,i){
          var p=objParts(o);
          return '<li class="done">✓ '+objLabel(p)+' <span class="fine">('+objProgressTxt(p)+')</span></li>';
        }).join('')+mission.opt.map(function(o){
          var p=objParts(o), ok=objDoneNow(p);
          return '<li class="opt '+(ok?'done':'failed')+'">'+(ok?'★':'☆')+' '+objLabel(p)+
            ' <span class="fine">('+objProgressTxt(p)+')</span></li>';
        }).join('')+'</ul><p style="margin:8px 0 0">'+unlockedTxt+'</p>';
      endMissionEl.hidden=false;
      if(typeof renderPostMissionDecision==='function')
        renderPostMissionDecision(mission,document.getElementById('endDecision'),
          function(){ if(window._renderNextMissions) window._renderNextMissions();
                      if(typeof buildSelectors==='function') buildSelectors(); });
      renderNext(); /* widoczna od razu, także przed decyzją */
    } else {
      var _nb=document.getElementById('endNextBtns'); if(_nb) _nb.innerHTML='';
      document.getElementById('endText').textContent=
        'Misja „'+mission.title+'” nie powiodła się. '+document.getElementById('endText').textContent;
      endMissionEl.innerHTML='<div class="emTitle">Cele misji: '+mission.title+'</div>'+
        '<ul class="objList">'+mission.obj.map(function(o,i){
          var p=objParts(o), st=objState(mission,'m'+i,p);
          return '<li class="'+(st==='done'?'done':'')+'">'+(st==='done'?'✓':'○')+' '+objLabel(p)+
            ' <span class="fine">('+objProgressTxt(p)+')</span></li>';
        }).join('')+'</ul>';
      endMissionEl.hidden=false;
    }
    if(typeof buildSelectors==='function') buildSelectors();
  } else {
    endMissionEl.hidden=true;
    var _nb2=document.getElementById('endNextBtns'); if(_nb2) _nb2.innerHTML='';
    document.getElementById('btnAgain').textContent='↻  Zagraj jeszcze raz';
  }
  sfx(won?'win':'lose');
  if(typeof resetNarrator==='function') resetNarrator(true);
  narrate(won?'win':'lose');
  drawEndChart();
  if(typeof updateHUD==='function') updateHUD();
  var ovEnd=document.getElementById('ovEnd');
  /* pasek „następna misja / powtórz / menu” stoi tuż pod decyzją,
     przed epilogiem i wykresem: na telefonie widać go bez
     przewijania arkusza zwycięstwa */
  var _endBtns=document.getElementById('endBtns');
  var _endDecision=document.getElementById('endDecision');
  if(_endBtns&&_endDecision&&_endDecision.parentNode)
    _endDecision.parentNode.insertBefore(_endBtns,_endDecision.nextSibling);
  ovEnd.hidden=false;
  /* arkusz końca zawsze od góry: decyzja kasztelana (na górze)
     widoczna bez przewijania w ciemno, także na telefonie */
  var endSheet=ovEnd.querySelector('.sheet');
  if(endSheet) endSheet.scrollTop=0;
  ovEnd.scrollTop=0;
}

/* ---------- samouczek ----------
   Kroki wykrywają prawdziwy stan gry i same przechodzą dalej.
   Podświetlenia rysuje renderer na podstawie tutHighlights().      */
var TUT_STEPS=[
  {title:'Witaj na Tharune', manual:true,
   text:'Cel: zgromadź daninę żaropyłu w składzie, zanim skończy się woda. Pomarańczowe pola na popielisku to żaropył, skała to jedyne miejsce budowy. Kliknij „Dalej”.'},
  {title:'Zbuduj hutę przy drodze', tool:'refinery',
   text:'Narzędzie huty jest już wybrane, a duch stoi na dobrym polu przy drodze. Stuknij ✓ Postaw — pierścienie na mapie pokazują inne dobre miejsca, a ⟳ Inne przenosi tam ducha.',
   check:function(){ return buildingsOf('refinery').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='refinery';}); }},
  {title:'Droga to życie lenna',
   text:'Budowniczy stawia hutę. Gdy skończy, sprawdź ikonę nad budynkiem: ⛓ znaczy brak drogi do składu i przestój. Drogę malujesz przeciągnięciem po skale.',
   check:function(){ var r=firstBuilding('refinery'); return !!r&&buildingConnected(r); }},
  {title:'Tragarze ruszają po żaropył',
   text:'Zobacz przerywane trasy: tragarze idą drogą do huty, wychodzą na popielisko, zbierają surowy żaropył i wracają. Ruch na popielisku podnosi hałas — ryjowiec nasłuchuje.',
   check:function(){ return S.stats.rawDelivered>0; }},
  {title:'Hutnictwo i skład',
   text:'Huta przerabia 5 surowca na 5 gotowego żaropyłu, a tragarz zanosi go do składu. Tak domyka się obieg: pole → huta → skład.',
   check:function(){ return S.spice>0; }},
  {title:'Woda i żywność', tool:'greenhouse',
   text:'Poddani piją i jedzą, a morale wpływa na tempo pracy. Zbuduj oranżerię na dobrym polu przy drodze, a potem wieża rosy albo cysternę, gdy wody zacznie brakować.',
   check:function(){ return buildingsOf('greenhouse').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='greenhouse';}); }},
  {title:'Obrona składów', tool:'tower',
   text:'Banici z popielisk przyjdą po składy — najazd jest zapowiadany w dzienniku. Wieża rycerza przy składzie albo wschodniej drodze ich odstraszy. Możesz też pominąć ten krok.',
   check:function(){ return buildingsOf('tower').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='tower';}); }},
  {title:'Dalej radzisz sobie sam', manual:true,
   text:'Domy dają tragarzy, ale każdy pije i je. Wojsko ma 3 rozkazy nad mapą: Idź, Atakuj, Trzymaj. Chip 🎯 zawsze pokazuje jeden następny cel. Powodzenia!'}
];
function startTutorial(){
  S.tut={active:true,step:0};
  showTutStep();
}
function stopTutorial(){
  S.tut.active=false;
  document.getElementById('tut').hidden=true;
}
function showTutStep(){
  var box=document.getElementById('tut');
  if(!S.tut.active||S.tut.step>=TUT_STEPS.length){ stopTutorial(); return; }
  var st=TUT_STEPS[S.tut.step];
  box.hidden=false;
  document.getElementById('tutStep').textContent='Samouczek · krok '+(S.tut.step+1)+' z '+TUT_STEPS.length;
  document.getElementById('tutTitle').textContent=st.title;
  document.getElementById('tutText').textContent=st.text;
  document.getElementById('tutNext').textContent=st.manual?(S.tut.step===TUT_STEPS.length-1?'Gram!':'Dalej →'):'Pomiń krok →';
  var dots='';
  for(var i=0;i<TUT_STEPS.length;i++) dots+='<i class="'+(i<S.tut.step?'done':(i===S.tut.step?'on':''))+'"></i>';
  document.getElementById('tutDots').innerHTML=dots;
  if(st.tool) setTool(st.tool);
}
function tutAdvance(){
  S.tut.step++;
  if(S.tut.step>=TUT_STEPS.length){ stopTutorial(); log('Samouczek ukończony. Powodzenia, lenniko!'); return; }
  showTutStep();
}
function tutorialTick(){
  if(!S.tut||!S.tut.active) return;
  var st=TUT_STEPS[S.tut.step];
  if(st&&st.check&&st.check()) tutAdvance();
}
function tutHighlights(){
  /* przy aktywnym narzędziu prowadzą duch i pierścienie proponowanych
     miejsc — grube podświetlenia samouczka tylko by je dublowały */
  if(S.tool) return [];
  /* pola/budynki do podświetlenia: samouczek albo pierwszy cel gry */
  if(!S.tut||!S.tut.active){
    if(S.started&&!S.over&&S.tool==='refinery'&&S.t<180&&
       !buildingsOf('refinery').length&&
       !S.queue.some(function(q){return q.kind==='building'&&q.type==='refinery';})){
      var out0=[];
      [[11,7],[12,7],[11,10],[9,10]].forEach(function(t){
        if(placementInfo('refinery',t[0],t[1]).ok) out0.push({x:t[0]+0.5,y:t[1]+0.5,r:1.35,color:'#82e28d'});
      });
      return out0;
    }
    return [];
  }
  var step=S.tut.step, out=[];
  if(step===0){
    var w=firstBuilding('warehouse'); if(w) out.push({x:w.x+0.5,y:w.y+0.5,r:1.5,color:'#35d8c6'});
    out.push({x:19.5,y:7.5,r:1.8,color:'#ff8f2e'});
  } else if(step===1){
    [[11,7],[12,7],[11,10],[9,10]].forEach(function(t){
      if(placementInfo('refinery',t[0],t[1]).ok) out.push({x:t[0]+0.5,y:t[1]+0.5,r:1.35,color:'#82e28d'});
    });
  } else if(step===2){
    var r=firstBuilding('refinery');
    if(r) out.push({x:r.x+0.5,y:r.y+0.5,r:1.5,color:buildingConnected(r)?'#82e28d':'#ff6250'});
  } else if(step===5){
    [[9,10],[7,10],[11,10],[5,7]].forEach(function(t){
      if(placementInfo('greenhouse',t[0],t[1]).ok) out.push({x:t[0]+0.5,y:t[1]+0.5,r:1.35,color:'#9ed06a'});
    });
  } else if(step===6){
    [[11,7],[13,7],[11,10],[7,10]].forEach(function(t){
      if(placementInfo('tower',t[0],t[1]).ok) out.push({x:t[0]+0.5,y:t[1]+0.5,r:1.35,color:'#e8ac5c'});
    });
  }
  return out;
}

