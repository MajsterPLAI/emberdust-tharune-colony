/* Żaropył — moduł JS 14/22: 14-ui-build-hud.js
   wybór i podpowiedź, pasek budowy, HUD, minimapa, rozmiar canvasu.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- wybór i podpowiedź ---------- */
function describeTile(t){
  if(!inMap(t[0],t[1])) return null;
  if(typeof fogExplored==='function'&&!fogExplored(t[0],t[1]))
    return {kind:'tile',ref:t,name:'Mgła wojny — nieodkryta ziemia',
      body:'Nie wiesz, co tu leży: skała pod drugi skład, bogate złoże żaropyłu, a może banici. Wyślij zwiad: zaznacz kasztelana albo wojsko, wybierz rozkaz ➜ Idź i stuknij w mgłę. Wieże odsłaniają okolicę na stałe.'};
  var b=buildingAt(t[0],t[1]);
  if(b) return {kind:'building',ref:b,name:DEFS[b.type].name,body:buildingStatus(b)};
  for(var i=0;i<S.porters.length;i++){
    var p=S.porters[i];
    if(Math.round(p.x)===t[0]&&Math.round(p.y)===t[1])
      return {kind:'porter',ref:p,name:'Tragarz '+(p.name||''),body:porterStatus(p)};
  }
  for(var si=0;si<S.soldiers.length;si++){
    var so=S.soldiers[si];
    if(Math.round(so.x)===t[0]&&Math.round(so.y)===t[1])
      return {kind:'soldier',ref:so,name:so.hero?'★ Ser Radomir — kasztelan':(UNIT_TYPES[so.type].name+' '+so.name),body:soldierStatus(so)};
  }
  if(Math.round(S.builder.x)===t[0]&&Math.round(S.builder.y)===t[1])
    return {kind:'builder',ref:S.builder,name:'Tomasz z Ciosu — mistrz budowniczy',
      body:S.builder.job?'Buduje: '+(S.builder.job.kind==='road'?'drogę':DEFS[S.builder.job.type].name)+'.':'Czeka na zamówienia. Wybierz budynek z paska, stuknij skałę przy drodze i potwierdź przyciskiem Postaw.'};
  for(var j=0;j<S.raiders.length;j++){
    var r=S.raiders[j];
    if(typeof fogVisible==='function'&&!fogVisible(r.x,r.y)) continue;
    if(Math.round(r.x)===t[0]&&Math.round(r.y)===t[1])
      return {kind:'raider',ref:r,name:'Banita Czarnego Seweryna',body:(r.state==='approach'?'Idzie po składy.':'Ucieka na popieliska'+(r.loot?' z łupem: '+({spice:'żaropył',water:'woda',food:'żywność'}[r.loot])+'!':'.'))+' Zdrowie: '+r.hp+'/'+r.maxhp+(S.selSoldiers.length?' Aby zaatakować: rozkaz ⚔ Atakuj i stuknij banitę.':'')};
  }
  if(spiceAmt[t[1]][t[0]]>0)
    return {kind:'tile',ref:t,name:'Pole żaropyłu',body:'Surowca na tym polu: '+spiceAmt[t[1]][t[0]]+'. Tragarze zbierają po 5 — ale hałas budzi ryjowca.'};
  if(isRoad(t[0],t[1]))
    return {kind:'tile',ref:t,name:'Droga',body:roadConnectsAt(t[0],t[1])?'Połączona z siecią składu.':'Odcięta od sieci składu — tragarze tędy nie przejdą do budynków.'};
  return {kind:'tile',ref:t,name:isRock(t[0],t[1])?'Skała':'Popielisko',
    body:isRock(t[0],t[1])?'Tu możesz budować (wolne pole 2×2 przy drodze).':'Tu leży żaropył i tu śpi ryjowiec. Nie buduj — wysyłaj tragarzy.'};
}
/* ---------- hitboxy sylwetek ----------
   Malowane sprite'y są wysokie: stuknięcie w dach trafiało w kafel ZA
   budynkiem (skała/mgła/inny obiekt), a stuknięcie w ludzika mijało
   jednostkę. Wybór idzie więc najpierw po sylwetce na ekranie — tej
   samej geometrii, którą rysuje drawBuildingSprite/drawUnit — a dopiero
   potem po kaflu. Sprite'y i ich skala bez zmian. Mgła: banita tylko
   gdy widoczny; własne budynki i ludzie zawsze wybieralni. */
function describeRef(kind,ref){
  if(kind==='building') return {kind:kind,ref:ref,name:DEFS[ref.type].name,body:buildingStatus(ref)};
  if(kind==='porter') return {kind:kind,ref:ref,name:'Tragarz '+(ref.name||''),body:porterStatus(ref)};
  if(kind==='soldier') return {kind:kind,ref:ref,
    name:ref.hero?'★ Ser Radomir — kasztelan':(UNIT_TYPES[ref.type].name+' '+ref.name),
    body:soldierStatus(ref)};
  if(kind==='builder') return {kind:kind,ref:ref,name:'Tomasz z Ciosu — mistrz budowniczy',
    body:ref.job?'Buduje: '+(ref.job.kind==='road'?'drogę':DEFS[ref.job.type].name)+'.'
      :'Czeka na zamówienia. Wybierz budynek z paska, stuknij skałę przy drodze i potwierdź przyciskiem Postaw.'};
  if(kind==='raider') return {kind:kind,ref:ref,name:'Banita Czarnego Seweryna',
    body:(ref.state==='approach'?'Idzie po składy.':'Ucieka na popieliska'+
      (ref.loot?' z łupem: '+({spice:'żaropył',water:'woda',food:'żywność'}[ref.loot])+'!':'.'))+
      ' Zdrowie: '+ref.hp+'/'+ref.maxhp+
      (S.selSoldiers.length?' Aby zaatakować: rozkaz ⚔ Atakuj i stuknij banitę.':'')};
  return null;
}
function spriteHitAt(mx,my){
  if(!S||typeof cam==='undefined') return null;
  var best=null;
  function consider(kind,ref,depth,tile){
    if(!best||depth>best.depth||(depth===best.depth&&kind!=='building'))
      best={kind:kind,ref:ref,depth:depth,tile:tile};
  }
  function inTaperedRect(cx,top,bottom,halfW,topK){
    if(my<top||my>bottom) return false;
    var f=bottom>top?(my-top)/(bottom-top):1; /* 0 = dach/głowa, 1 = podstawa */
    var hw=halfW*(topK+(1-topK)*f);
    return Math.abs(mx-cx)<=hw;
  }
  for(var i=0;i<S.buildings.length;i++){
    var b=S.buildings[i], cx=b.x+0.5, cy=b.y+0.5, c=iso(cx,cy);
    var corners=[[cx-1,cy-1],[cx+1,cy-1],[cx+1,cy+1],[cx-1,cy+1]].map(function(p){return iso(p[0],p[1]);});
    var xs=corners.map(function(p){return p[0];});
    var projW=Math.max.apply(null,xs)-Math.min.apply(null,xs);
    var rotK=0.72+0.28*clamp(projW/(2*TW),0.7,1.15);
    var profileK=0.80+0.20*Math.abs(Math.cos(cam.angle));
    var dk=(typeof depthK==='function')?depthK(cx,cy):1;
    var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[b.type])||2.55)*rotK*profileK*dk;
    var img=(typeof SPRITES!=='undefined'&&SPRITES)?SPRITES[b.type]:null;
    var aspect=(img&&img.naturalWidth>0)?img.naturalHeight/img.naturalWidth:0.95;
    var h=w*aspect, baseY=c[1]+TW*0.54;
    var sx=c[0]*cam.zoom+cam.tx;
    var top=(baseY-h)*cam.zoom+cam.ty, bottom=baseY*cam.zoom+cam.ty;
    /* węższy niż prostokąt pliku: przezroczyste rogi nie kradną
       stuknięć ziemi za budynkiem, dach zwęża się ku górze */
    if(inTaperedRect(sx,top,bottom,w*0.43*cam.zoom,0.55))
      consider('building',b,viewDepth(cx,cy)+0.6,[b.x,b.y]);
  }
  function unitHit(kind,u){
    if(!u) return;
    var c=iso(u.x,u.y), sx=c[0]*cam.zoom+cam.tx;
    var top=(c[1]-TW*1.18)*cam.zoom+cam.ty;
    var bottom=(c[1]+TW*0.16)*cam.zoom+cam.ty;
    var halfW=Math.max(TW*0.30*cam.zoom,22); /* cel dotyku ≥44 px */
    if(inTaperedRect(sx,top,bottom,halfW,0.7))
      consider(kind,u,viewDepth(u.x,u.y),[Math.round(u.x),Math.round(u.y)]);
  }
  S.porters.forEach(function(p){ unitHit('porter',p); });
  S.soldiers.forEach(function(so){ unitHit('soldier',so); });
  unitHit('builder',S.builder);
  S.raiders.forEach(function(r){
    if(typeof fogVisible==='function'&&!fogVisible(r.x,r.y)) return;
    unitHit('raider',r);
  });
  return best;
}
function describeAtScreen(p,t){
  var hit=spriteHitAt(p[0],p[1]);
  if(hit) return describeRef(hit.kind,hit.ref);
  return inMap(t[0],t[1])?describeTile(t):null;
}
function selectAtScreen(p,t){
  var hit=spriteHitAt(p[0],p[1]);
  if(!hit){ selectAt(t); return; }
  var d=describeRef(hit.kind,hit.ref);
  if(d.kind==='soldier'){ selectSoldiers([d.ref],false); pulse(hit.tile[0],hit.tile[1],'#35d8c6'); return; }
  S.selSoldiers=[]; refreshArmyButtons();
  S.selected=d;
  pulse(hit.tile[0],hit.tile[1],'#35d8c6');
}
/* współdzielone obiekty przyczyn przestoju: rysunek pyta o nie każdy
   budynek co klatkę, więc nie alokujemy nowego obiektu na odpowiedź */
var IDLE_REASONS={
  road:{icon:'⛓',key:'road',label:'brak drogi do składu — dociągnij drogę do budynku',sev:'bad'},
  windFull:{icon:'📦',key:'full',label:'pełna — beczki czekają na tragarza',sev:'warn'},
  greenFull:{icon:'📦',key:'full',label:'pełna — skrzynie kłosów czekają na tragarza',sev:'warn'},
  greenWater:{icon:'💧',key:'water',label:'brak wody do podlewania (trzeba ponad 2)',sev:'warn'},
  quarryFull:{icon:'📦',key:'full',label:'pełny — bloki czekają na tragarza',sev:'warn'},
  bakeryFull:{icon:'📦',key:'full',label:'pełna — wypieki czekają na tragarza',sev:'warn'},
  bakeryGrain:{icon:'🌾',key:'grain',label:'brak kłosów z oranżerii',sev:'warn'},
  refineryFull:{icon:'📦',key:'full',label:'pełna — gotowy żaropył czeka na tragarza',sev:'warn'},
  refineryRaw:{icon:'⛏',key:'raw',label:'brak surowego żaropyłu z popieliska',sev:'warn'},
  refineryNoField:{icon:'🔭',key:'nofield',label:'brak odkrytego złoża w zasięgu dróg — wyślij kasztelana na zwiad wzdłuż drogi albo dociągnij drogę do popieliska',sev:'bad'}
};
var _idleFoodCache={};
function buildingIdleReason(b){
  /* jedna ikona = jedna przyczyna przestoju, ta sama na mapie i w opisie */
  if(!b.built) return null;
  if(b.type!=='warehouse'&&!buildingConnected(b)) return IDLE_REASONS.road;
  if(b.type==='wind'&&b.barrels>=2) return IDLE_REASONS.windFull;
  if(b.type==='greenhouse'){
    if(b.crates>=2) return IDLE_REASONS.greenFull;
    if(S.water<=2) return IDLE_REASONS.greenWater;
  }
  if(b.type==='quarry'&&b.blocks>=2) return IDLE_REASONS.quarryFull;
  if(b.type==='bakery'){
    if(b.crates>=2) return IDLE_REASONS.bakeryFull;
    if(b.grain<1) return IDLE_REASONS.bakeryGrain;
  }
  if(b.type==='refinery'){
    if(b.refined>=15) return IDLE_REASONS.refineryFull;
    if(b.raw<5){
      /* rozróżnij „surowiec w drodze” od cichego softlocka bez złoża */
      if(b.inRaw<5&&typeof reachableFieldInfo==='function'&&!reachableFieldInfo().any)
        return IDLE_REASONS.refineryNoField;
      return IDLE_REASONS.refineryRaw;
    }
  }
  if(b.type==='barracks'){
    var blockedB=(typeof specialistBlocked==='function')?specialistBlocked():null;
    if(blockedB){
      var bk2=blockedB.type+'|'+blockedB.info.count+'/'+blockedB.info.cap;
      if(!_idleFoodCache[bk2])
        _idleFoodCache[bk2]={icon:'⚠',key:'armyfull',
          label:armyLimitWarningTxt(blockedB).replace(/^⚠ /,''),sev:'bad'};
      return _idleFoodCache[bk2];
    }
    var mine=0;
    for(var i=0;i<S.soldiers.length;i++) if(S.soldiers[i].home===b) mine++;
    var trainDef=UNIT_TYPES[S.trainType]||UNIT_TYPES.knight;
    if(mine<3&&S.food<trainDef.cost){
      var fk=trainDef.name+'|'+trainDef.cost;
      if(!_idleFoodCache[fk])
        _idleFoodCache[fk]={icon:'🍞',key:'food',label:'brak żywności na rekruta ('+trainDef.name+': '+trainDef.cost+')',sev:'warn'};
      return _idleFoodCache[fk];
    }
  }
  return null;
}
function buildingStatus(b){
  var idle=buildingIdleReason(b);
  var s=(idle?(idle.icon+' Przestój: '+idle.label+'. '):'')+DEFS[b.type].desc+'. Budowa: '+DEFS[b.type].craft+'. ';
  if(b.type==='refinery') s+='Surowy: '+b.raw+' · w drodze: '+b.inRaw+' · gotowy: '+b.refined+'.';
  if(b.type==='wind') s+='Beczki do odbioru: '+b.barrels+'.';
  if(b.type==='greenhouse') s+='Skrzynie kłosów: '+b.crates+'. Podlewanie: 1 wody/skrzynia.';
  if(b.type==='bakery') s+='Kłosy w piekarni: '+b.grain+' · wypieki do odbioru: '+b.crates+'.';
  if(b.type==='quarry') s+='Bloki budulca do odbioru: '+b.blocks+'.';
  if(b.type==='warehouse') s+='Danina żaropyłu: '+S.spice+'/'+S.goal+' · budulec: '+Math.floor(S.stone)+' · woda: '+Math.floor(S.water)+' · żywność: '+Math.floor(S.food)+'.';
  if(b.type==='house') s+='Mieszkańcy piją 1 wody/19 s i jedzą 1/26 s.';
  if(b.type==='tower') s+='Zasięg rycerza: '+towerRange().toFixed(1).replace('.',',')+' pola.';
  if(b.type==='barracks') s+='Punkt zbiórki: '+(b.rally?('⚑ pole '+b.rally[0]+','+b.rally[1]):'brak — ustaw przyciskiem ⚑ pod tym opisem')+'. Żołnierzy z tych koszar: '+S.soldiers.filter(function(x){return x.home===b;}).length+'/3. Następny rekrut: '+UNIT_TYPES[S.trainType].name+' ('+UNIT_TYPES[S.trainType].cost+' żywności). Typ i rozkazy: panel Garnizon.';
  if(b.type==='cistern') s+='Woda w lenna: '+Math.floor(S.water)+' / '+waterCap()+'.';
  return s;
}
function porterStatus(p){
  var cargo={water:'beczkę wody',food:'skrzynię żywności',grain:'skrzynię kłosów',stone:'blok budulca',raw:'surowy żaropył',spice:'gotowy żaropył'};
  var phase={idle:'czeka na zadanie',toRefinery:'idzie drogą do huty',toField:'idzie na pole żaropyłu',
    harvesting:'zbiera żaropył (hałas!)',toPickup:'idzie po ładunek',toDrop:'niesie ładunek do celu',flee:'ucieka przed ryjowcem!',hide:'schował się przed banitami (dzwon alarmowy)'};
  return 'stan: '+(phase[p.phase]||p.phase)+(p.cargo?'. Niesie: '+cargo[p.cargo]+'.':'.')+' Tragarze piją i jedzą jak wszyscy poddani.';
}
function selectAt(t){
  var d=describeTile(t);
  if(!d){ S.selected=null; S.selSoldiers=[]; refreshArmyButtons(); return; }
  if(d.kind==='soldier'){ selectSoldiers([d.ref],false); pulse(t[0],t[1],'#35d8c6'); return; }
  S.selSoldiers=[]; refreshArmyButtons();
  S.selected=d;
  pulse(t[0],t[1],'#35d8c6');
}
function updateTooltip(p,t,pointerType){
  var tip=document.getElementById('tooltip');
  if(pointerType==='touch'||!inMap(t[0],t[1])){ tip.hidden=true; return; }
  var html=null;
  if(S.tool&&S.tool!=='demolish'){
    var info=placementInfo(S.tool,t[0],t[1]);
    var autoPlan=(info.ok&&S.tool!=='road'&&typeof cachedPlanAutoRoad==='function')
      ? cachedPlanAutoRoad(S.tool,t[0],t[1]) : null;
    var reason=info.reason;
    if(info.ok&&autoPlan&&autoPlan.length)
      reason='droga dociągnie się sama: '+autoPlan.length+' pól do składu';
    html='<b>'+DEFS[S.tool].name+'</b>'+(DEFS[S.tool].cost?' · '+DEFS[S.tool].cost+' wody':'')+'<br>'+
      (info.ok?((info.connected||autoPlan)?'✓ ':'⚠ ')+reason:'✗ '+reason);
  } else {
    var d=describeAtScreen(p,t);
    if(d) html='<b>'+d.name+'</b><br>'+d.body;
  }
  if(!html){ tip.hidden=true; return; }
  tip.innerHTML=html; tip.hidden=false;
  var stage=document.getElementById('stage');
  /* pozycja z rzeczywistego rozmiaru treści: dawny stały clamp
     (szerokość 250, wysokość 90) wypuszczał długi opis budynku
     poza scenę na dolny pasek. W dolnej połowie tooltip staje
     nad wskaźnikiem, a dolna krawędź nigdy nie wchodzi w pasek. */
  var tw=tip.offsetWidth||240, th=tip.offsetHeight||60;
  var sw=stage.clientWidth, sh=stage.clientHeight;
  var dock=document.getElementById('dock');
  var reserve=0;
  if(dock&&!dock.hidden){
    var dr=dock.getBoundingClientRect(), sr=stage.getBoundingClientRect();
    if(dr.top<sr.bottom&&dr.bottom>sr.top)
      reserve=Math.max(0,sr.bottom-dr.top+6);
  }
  var left=p[0]+16;
  if(left+tw>sw-8) left=p[0]-tw-14;
  tip.style.left=clamp(left,8,Math.max(8,sw-tw-8))+'px';
  var top=(p[1]>sh*0.55)?p[1]-th-14:p[1]+16;
  tip.style.top=clamp(top,8,Math.max(8,sh-reserve-th-8))+'px';
}

/* ---------- pasek budowy ---------- */
/* telefon: budowa zwijana do arkusza pod przyciskiem Buduj; wybór
   narzędzia sam zamyka arkusz, żeby mapa znów była cała widoczna */
function setBuildOpen(open){
  if(open&&typeof hideTooltip==='function') hideTooltip();
  if(open) document.body.classList.remove('side-open','side-tall');
  document.body.classList.toggle('build-open',!!open);
  var t=document.getElementById('buildToggle');
  if(t) t.setAttribute('aria-expanded',open?'true':'false');
}
(function(){
  var t=document.getElementById('buildToggle');
  if(t) t.addEventListener('click',function(){
    setBuildOpen(!document.body.classList.contains('build-open'));
  });
  /* arkusz budowy to nakładka: zamyka go ✕ i stuknięcie w mapę pod nim */
  var bc=document.getElementById('buildClose');
  if(bc) bc.addEventListener('click',function(){ setBuildOpen(false); });
  var sc=document.getElementById('buildScrim');
  if(sc) sc.addEventListener('click',function(){ setBuildOpen(false); });
  /* ✕ na karcie wybranego obiektu (np. Skała): czyści zaznaczenie */
  var sx=document.getElementById('selClose');
  if(sx) sx.addEventListener('click',function(){
    S.selected=null; S.selSoldiers=[]; refreshArmyButtons(); refreshHint();
  });
})();
/* ☰ na telefonie/tablecie: sterowanie i panele żyją w nakładkach,
   na ekranie zostają mapa, listwa zasobów i jeden dock.
   Widoczny przycisk tempa cykluje 1×→2×→3× jednym stuknięciem. */
(function(){
  var menu=document.getElementById('btnCtrlMenu'), panels=document.getElementById('btnPanels');
  var edge=document.getElementById('sideEdgeTab'), side=document.getElementById('side');
  function sync(){
    if(menu) menu.setAttribute('aria-expanded',document.body.classList.contains('ctrl-open')?'true':'false');
    var open=document.body.classList.contains('side-open');
    if(panels) panels.setAttribute('aria-expanded',open?'true':'false');
    if(edge) edge.setAttribute('aria-expanded',open?'true':'false');
  }
  function openSide(){
    if(typeof hideTooltip==='function') hideTooltip();
    document.body.classList.add('side-open');
    document.body.classList.remove('ctrl-open','build-open');
    var bt=document.getElementById('buildToggle');
    if(bt) bt.setAttribute('aria-expanded','false');
    sync();
  }
  function closeSide(){
    document.body.classList.remove('side-open','side-tall');
    if(side){ side.classList.remove('dragging'); side.style.transform=''; }
    sync();
  }
  window.__openSideDrawer=openSide;
  window.__closeSideDrawer=closeSide;
  if(menu) menu.addEventListener('click',function(){
    /* ☰ Menu otwiera menu gry (pauza, wyjście, zmiana trybu,
       ustawienia — moduł 15), nie siatkę ikonek sterowania */
    document.body.classList.remove('ctrl-open'); sync();
    if(typeof openPauseMenu==='function') openPauseMenu();
  });
  if(panels) panels.addEventListener('click',function(){
    if(document.body.classList.contains('side-open')) closeSide(); else openSide();
  });
  if(edge) edge.addEventListener('click',openSide);
  var scrim=document.getElementById('sideScrim');
  if(scrim) scrim.addEventListener('click',closeSide);
  var closeBtn=document.getElementById('sideClose');
  if(closeBtn) closeBtn.addEventListener('click',closeSide);
  /* uchwyt szuflady: stuknięcie rozwija/zwija, przeciągnięcie
     w dół zamyka (z wysokiej najpierw wraca do połowy ekranu),
     w górę rozwija — jak szuflada w grze, nie przewijana strona */
  var handle=document.getElementById('sideHandle'), drag=null, suppressClick=0;
  if(handle&&side){
    handle.addEventListener('pointerdown',function(e){
      drag={y:e.clientY,dy:0};
      side.classList.add('dragging');
      try{ handle.setPointerCapture(e.pointerId); }catch(err){}
    });
    handle.addEventListener('pointermove',function(e){
      if(!drag) return;
      drag.dy=e.clientY-drag.y;
      var dy=Math.max(-90,Math.min(220,drag.dy));
      side.style.transform='translateY('+dy+'px)';
    });
    function endDrag(){
      if(!drag) return;
      var dy=drag.dy; drag=null;
      side.classList.remove('dragging'); side.style.transform='';
      if(Math.abs(dy)>14) suppressClick=Date.now();
      if(dy>56){
        if(document.body.classList.contains('side-tall'))
          document.body.classList.remove('side-tall');
        else closeSide();
      } else if(dy<-56) document.body.classList.add('side-tall');
    }
    handle.addEventListener('pointerup',endDrag);
    handle.addEventListener('pointercancel',endDrag);
    handle.addEventListener('click',function(){
      if(Date.now()-suppressClick<350) return;
      document.body.classList.toggle('side-tall');
    });
  }
  document.addEventListener('click',function(e){
    if(!document.body.classList.contains('ctrl-open')) return;
    if(e.target.closest&&(e.target.closest('#btnHelp')||e.target.closest('#btnStory')||e.target.closest('#btnRules'))){
      document.body.classList.remove('ctrl-open'); sync(); return;
    }
    if(e.target.closest&&!e.target.closest('#ctrls')){
      document.body.classList.remove('ctrl-open'); sync();
    }
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){ document.body.classList.remove('ctrl-open','side-open','side-tall'); sync(); }
  });
  var selCard=document.getElementById('selCard'), side=document.getElementById('side'),
      leftCol=document.getElementById('leftCol');
  function placeSelCard(){
    if(!selCard||!side||!leftCol) return;
    if(window.innerWidth<=980){ if(selCard.parentNode!==leftCol) leftCol.appendChild(selCard); }
    else if(selCard.parentNode!==side) side.appendChild(selCard);
  }
  placeSelCard();
  window.addEventListener('resize',placeSelCard);
  document.addEventListener('click',function(e){
    if(window.innerWidth>980||document.body.classList.contains('ctrl-open')) return;
    var on=e.target.closest?e.target.closest('.spd.on'):null;
    if(!on) return;
    e.preventDefault(); e.stopPropagation();
    var next=document.querySelector('.spd[data-spd="'+((+on.dataset.spd)%3+1)+'"]');
    if(next) next.click();
  },true);
})();
var TOOL_KEYS='1234567890zx'; /* 0=skład, Z=koszary, X=rozbiórka; kamera: Home, zoom: +/− */
var buildbar=document.getElementById('buildbar'), toolBtns={};
/* kategorie budowy: 12 podstawowych + 30 nowych bez zalewania ekranu */
var buildCat='podstawowe', buildCatBtns={};
var catsRow=document.createElement('div'); catsRow.className='buildCats';
BUILD_CATS.forEach(function(c){
  var cb=document.createElement('button'); cb.type='button'; cb.textContent=c[1];
  cb.className='buildCat'+(c[0]===buildCat?' on':'');
  cb.addEventListener('click',function(){ setBuildCat(c[0]); });
  catsRow.appendChild(cb); buildCatBtns[c[0]]=cb;
});
buildbar.appendChild(catsRow);
function setBuildCat(cat){
  buildCat=cat;
  BUILD_CATS.forEach(function(c){ buildCatBtns[c[0]].classList.toggle('on',c[0]===cat); });
  TOOL_ORDER.forEach(function(t){
    var show=toolAvailable(t)&&(DEFS[t].cat||'podstawowe')===cat;
    toolBtns[t].style.display=show?'':'none';
    if(show){
      if(t!=='road'&&t!=='demolish') loadSprite(t);
      var im=toolBtns[t].querySelector('img[data-src]');
      if(im){ im.src=im.dataset.src; im.removeAttribute('data-src'); }
    }
  });
}
TOOL_ORDER.forEach(function(tool,idx){
  var d=DEFS[tool], btn=document.createElement('button');
  btn.className='bbtn'; btn.type='button';
  if(IDENTITY[tool]) btn.style.borderTop='4px solid '+IDENTITY[tool].color;
  btn.title=d.name+(idx<TOOL_KEYS.length?' ('+TOOL_KEYS[idx].toUpperCase()+')':'')+' — '+d.desc;
  var iconHtml=(tool!=='road'&&tool!=='demolish')
    ? '<img data-src="assets/spr-'+tool+'.webp" alt="" loading="lazy" decoding="async">'
    : ICONS[tool];
  /* znak cechowy na przycisku: huta ma płomień, kamieniołom blok —
     podobne przemysłowe sprite'y nie muszą być zgadywane z sylwetki */
  var signGlyph={coin:'✦',house:'⌂',drop:'💧',wave:'≋',flame:'🔥',wheat:'🌾',
    bread:'🍞',block:'▦',shield:'🛡',swords:'⚔'}[(IDENTITY[tool]||{}).sign];
  btn.innerHTML=(idx<TOOL_KEYS.length?'<span class="key">'+TOOL_KEYS[idx].toUpperCase()+'</span>':'')+
    (signGlyph?'<span class="toolSign" aria-hidden="true" style="background:'+IDENTITY[tool].color+'">'+signGlyph+'</span>':'')+
    '<span class="bic">'+iconHtml+'</span><span class="nm">'+d.name+'</span>'+
    '<span class="cost">'+(d.cost?d.cost+' wody'+(d.stone?' + '+d.stone+' kam.':''):'za darmo')+'</span><span class="ds">'+d.desc+'</span>';
  btn.addEventListener('click',function(ev){
    if(ev&&ev.detail>0)btn.blur();
    var d2=DEFS[tool], miss=[];
    if(d2.cost>0&&S.water<d2.cost) miss.push('brakuje '+Math.ceil(d2.cost-S.water)+' wody');
    if((d2.stone||0)>S.stone) miss.push('brakuje '+Math.ceil((d2.stone||0)-S.stone)+' budulca (kamieniołom)');
    if(miss.length&&S.tool!==tool){
      btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
      hintFlash('<b>'+d2.name+':</b> '+miss.join(' i ')+'. Koszt: '+d2.cost+' wody'+(d2.stone?' + '+d2.stone+' kam.':'')+'.');
      sfx('error',8,8,0.7); haptic(25);
    }
    setTool(S.tool===tool?null:tool);
    if(S.tool) setBuildOpen(false); /* arkusz znika, mapa wraca na pierwszy plan */
  });
  buildbar.appendChild(btn); toolBtns[tool]=btn;
});
refreshBuildCatalog();
/* szybkie narzędzia: ostatnio używane budynki w docku pod mapą.
   Stuknięcie wybiera narzędzie (duch na dobrym polu), drugie stuknięcie
   tego samego stawia budynek na proponowanym polu — dwa stuknięcia
   zamiast otwierania arkusza budowy. */
var QUICK_SHORT={road:'Droga',wind:'Rosa',cistern:'Cysterna',quarry:'Kamienioł.',refinery:'Huta',
  greenhouse:'Oranżeria',bakery:'Piekarnia',house:'Chaty',tower:'Wieża',warehouse:'Skład',barracks:'Koszary'};
var quickTools=['refinery','greenhouse','wind','road'];
var lastTool=null;
/* Polecane narzędzie: gra sama podpowiada następny sensowny budynek
   z powodu (brak huty, mało wody/żywności, mało tragarzy) — pierwszy
   slot docku to zawsze ta podpowiedź ze znakiem ★, reszta to ostatnie
   używane. Mniej otwierania arkusza i zgadywania, co dalej. */
function countTool(t){
  if(!S) return 0;
  return buildingsOf(t).length+S.queue.filter(function(q){return q.kind==='building'&&q.type===t;}).length;
}
function recommendedTool(){
  if(!S||!S.started||S.over) return null;
  var cand=null;
  /* jedno źródło prawdy: ★ w docku nie może przeczyć chipowi celu ani
     samouczkowi (test kampanii: chip „cysterna”, dock „oranżeria, bo
     żywności mało” przy pełnym spichlerzu). Najpierw bieżący krok
     samouczka, potem narzędzie bieżącego celu z chipa. */
  if(S.tut&&S.tut.active&&typeof TUT_STEPS!=='undefined'){
    var st=TUT_STEPS[S.tut.step];
    if(st&&st.tool&&countTool(st.tool)===0)
      cand={tool:st.tool,reason:'krok samouczka: '+st.title.toLowerCase()};
  }
  /* przetrwanie skaluje się z ludnością: jedna wieża rosy i jedna
     oranżeria wystarczą 6 ludziom, ale przy 14 poddanych zapasy
     topnieją w 2 minuty — polecenie ma wtedy przebijać cel misji,
     zanim woda/żywność dojdzie do zera (spirala późnych misji) */
  if(!cand){
    var peopleR=peopleCount();
    var waterEtaR=S.water/Math.max(1,peopleR*60/19);
    var foodEtaR=S.food/Math.max(1,peopleR*60/26);
    var windsR=countTool('wind'), ghR=countTool('greenhouse'),
        bkR=countTool('bakery');
    if(waterEtaR<3.5&&windsR<Math.max(1,Math.ceil(peopleR/9)))
      cand={tool:'wind',reason:'wody starczy na ~'+Math.max(1,Math.round(waterEtaR))+
        ' min przy '+peopleR+' ludziach — kolejna wieża rosy'};
    else if(foodEtaR<3.5&&ghR>=1&&bkR===0)
      cand={tool:'bakery',reason:'żywności starczy na ~'+Math.max(1,Math.round(foodEtaR))+
        ' min przy '+peopleR+' ludziach — piekarnia podwaja kłosy'};
    else if(foodEtaR<3.5&&ghR<Math.max(1,Math.ceil(peopleR/10)))
      cand={tool:'greenhouse',reason:'żywności starczy na ~'+Math.max(1,Math.round(foodEtaR))+
        ' min przy '+peopleR+' ludziach — kolejna oranżeria'};
    else if(peopleR>=10&&windsR<2&&S.water<62)
      cand={tool:'wind',reason:peopleR+' ludzi pije szybciej, niż jedna wieża rosy zbiera — druga wieża'};
    else if(peopleR>=8&&ghR>=1&&bkR===0&&S.food<52)
      cand={tool:'bakery',reason:peopleR+' ludzi je szybciej, niż oranżeria daje kłosy — piekarnia je podwaja'};
    else if(peopleR>=12&&ghR<2&&bkR>=1&&S.food<52)
      cand={tool:'greenhouse',reason:peopleR+' ludzi potrzebuje drugiej oranżerii do piekarni'};
  }
  if(!cand&&currentGoal&&currentGoal.tool&&currentGoal.tool!=='road')
    cand={tool:currentGoal.tool,reason:'następny cel z chipa nad mapą'};
  if(!cand&&countTool('refinery')===0) cand={tool:'refinery',reason:'huta przerabia żaropył na daninę'};
  else if(!cand&&countTool('wind')===0) cand={tool:'wind',reason:'lenno nie ma jeszcze wieży rosy — woda to życie poddanych'};
  else if(!cand&&S.water<32) cand={tool:'wind',reason:'wody jest mało — wieża rosy ją zbiera'};
  else if(!cand&&countTool('greenhouse')===0) cand={tool:'greenhouse',reason:'lenno nie ma jeszcze oranżerii — poddani potrzebują żywności'};
  else if(!cand&&S.food<24) cand={tool:'greenhouse',reason:'żywności jest mało — oranżeria daje kłosy'};
  else if(!cand&&S.porters.length<=4) cand={tool:'house',reason:'mało tragarzy — chaty dają +2 ludzi'};
  else if(!cand&&countTool('quarry')===0&&S.stone<8) cand={tool:'quarry',reason:'budulca jest mało — kamieniołom go daje'};
  else if(!cand&&countTool('barracks')===0&&S.soldiers.length<3&&S.t>240) cand={tool:'barracks',reason:'wojsko obroni składy przed banitami'};
  else if(!cand&&countTool('cistern')===0&&S.water>waterCap()-18) cand={tool:'cistern',reason:'zbiorniki prawie pełne — cysterna +90 pojemności'};
  else if(!cand&&countTool('tower')===0&&S.t>420) cand={tool:'tower',reason:'wieża rycerza pilnuje składów'};
  if(cand&&typeof toolAvailable==='function'&&!toolAvailable(cand.tool)) return null;
  return cand;
}
function renderQuickTools(){
  var box=document.getElementById('quickTools'); if(!box) return;
  var rec=recommendedTool();
  var list=(rec?[rec.tool]:[]).concat(quickTools.filter(function(t){return !rec||t!==rec.tool;})).slice(0,4);
  var key=list.join(',')+'|'+(S?S.tool:'')+'|'+(rec?rec.tool+':'+rec.reason:'')+'|'+
    list.map(function(t){var d=DEFS[t];return (S&&((d.cost>0&&S.water<d.cost)||(d.stone||0)>S.stone))?'0':'1';}).join('');
  if(box._k===key) return;
  box._k=key;
  box.innerHTML='';
  TOOL_ORDER.forEach(function(t){
    if(toolBtns[t]) toolBtns[t].classList.toggle('rec',!!(rec&&rec.tool===t));
  });
  list.forEach(function(tool){
    var d=DEFS[tool], b=document.createElement('button');
    b.type='button'; b.dataset.tool=tool;
    b.className=(S&&S.tool===tool)?'on':'';
    if(rec&&rec.tool===tool) b.classList.add('rec');
    if(S&&((d.cost>0&&S.water<d.cost)||(d.stone||0)>S.stone)) b.classList.add('cant');
    b.title=d.name+(rec&&rec.tool===tool?' ★ polecane: '+rec.reason:'')+
      ' — stuknij, by wybrać; stuknij jeszcze raz, by postawić na proponowanym polu';
    b.setAttribute('aria-label',d.name+(rec&&rec.tool===tool?' (polecane: '+rec.reason+')':''));
    var qSign={coin:'✦',house:'⌂',drop:'💧',wave:'≋',flame:'🔥',wheat:'🌾',
      bread:'🍞',block:'▦',shield:'🛡',swords:'⚔'}[(IDENTITY[tool]||{}).sign];
    if(IDENTITY[tool]) b.style.borderTop='4px solid '+IDENTITY[tool].color;
    b.innerHTML=(rec&&rec.tool===tool?'<span class="qRec">★</span>':'')+
      (qSign?'<span class="toolSign qSign" aria-hidden="true" style="background:'+IDENTITY[tool].color+'">'+qSign+'</span>':'')+
      (tool==='road'?ICONS[tool]
      :'<img src="assets/spr-'+tool+'.webp" alt="">')+
      '<span class="qLab">'+(QUICK_SHORT[tool]||d.name)+'</span>';
    b.addEventListener('click',function(){
      if(S.tool===tool&&tool!=='road'){ confirmPlace(); return; }
      setTool(S.tool===tool?null:tool);
      if(S.tool) setBuildOpen(false);
    });
    box.appendChild(b);
  });
}
function noteQuickTool(tool){
  if(!tool||tool==='demolish') return;
  quickTools=[tool].concat(quickTools.filter(function(t){return t!==tool;})).slice(0,4);
  renderQuickTools();
}
renderQuickTools();
var HINTS={
  road:'<b>Droga:</b> stuknij pole, dokąd ma dojść — trasa do składu wytyczy się sama. Przeciąganie maluje ręcznie.',
  wind:'<b>Wieża rosy:</b> na skale przy drodze. Daje wodę w beczkach.',
  cistern:'<b>Cysterna:</b> +90 pojemności wody. Przy drodze.',
  quarry:'<b>Kamieniołom:</b> przy drodze. Daje budulec na budynki.',
  refinery:'<b>Huta:</b> przy drodze do składu. Przerabia surowy żaropył na daninę.',
  greenhouse:'<b>Oranżeria:</b> przy drodze. Kłosy na żywność (podlewanie: 1 wody).',
  bakery:'<b>Piekarnia:</b> przy drodze. 1 skrzynia kłosów → 2 skrzynie żywności.',
  house:'<b>Chaty:</b> +2 tragarzy. Każdy poddany pije i je.',
  tower:'<b>Wieża rycerza:</b> przy składzie lub drodze. Okrąg = zasięg.',
  warehouse:'<b>Skład kupiecki:</b> skład daniny, +60 pojemności wody.',
  barracks:'<b>Koszary:</b> przy drodze. Szkolą wojsko — rozkazy w zakładce ⚔ Wojsko.',
  demolish:'<b>Rozbiórka:</b> klikaj lub przeciągaj po drogach i budynkach.'
};
TOOL_ORDER.forEach(function(t){
  if(!HINTS[t]) HINTS[t]='<b>'+DEFS[t].name+':</b> '+DEFS[t].desc+'. Na skale przy drodze do składu.';
});
function setTool(tool){
  /* zmiana narzędzia = zmiana stanu: dymek starego pola znika */
  if(typeof hideTooltip==='function') hideTooltip();
  if(tool&&!toolAvailable(tool)){
    hintFlash('<b>'+DEFS[tool].name+'</b> nie należy do tego scenariusza — rdzeń lenna to 12 narzędzi.');
    tool=null;
  }
  S.tool=tool;
  if(tool) document.body.classList.remove('ctrl-open','side-open','side-tall');
  if(tool&&tool!=='demolish') lastTool=tool;
  var bt=document.getElementById('buildToggleTool');
  if(bt) bt.textContent=tool?(' · '+DEFS[tool].name):'';
  pendingRally=false;
  if(tool) S.pendingOrder=null;
  TOOL_ORDER.forEach(function(t){ toolBtns[t].classList.toggle('on',t===tool); });
  cv.style.cursor=tool?'crosshair':'grab';
  if(tool&&tool!=='road'&&tool!=='demolish'){
    /* duch od razu na najlepszym polu przy drodze — gracz widzi, co
       i gdzie postawi, zanim cokolwiek stuknie; zielone pola pokazują
       wszystkie dobre miejsca */
    placeLock=findGhostStart(tool);
    S.hover=[placeLock[0],placeLock[1]];
    if(typeof lastGoodGhost!=='undefined') lastGoodGhost=null;
  } else placeLock=null;
  if(typeof clearHintFlash==='function') clearHintFlash();
  refreshPlaceTiles();
  if(typeof renderQuickTools==='function') renderQuickTools();
  refreshHint(); refreshPlaceBar(); refreshOrderBar(); refreshArmyButtons();
}
function defCostTxt(d){ return d.cost?(d.cost+' wody'+(d.stone?' + '+d.stone+' kam.':'')):'za darmo'; }
function shakePlaceBar(){
  var bar=document.getElementById('placeBar');
  bar.classList.remove('shake'); void bar.offsetWidth; bar.classList.add('shake');
}
function refreshPlaceBar(){
  var bar=document.getElementById('placeBar'); if(!bar||!S) return;
  if(!S.tool){ bar.hidden=true; bar._k=null; document.body.classList.remove('placing'); return; }
  bar.hidden=false; document.body.classList.add('placing');
  var txt=document.getElementById('placeTxt'), okB=document.getElementById('btnPlaceOk'),
      cancelB=document.getElementById('btnPlaceCancel'), d=DEFS[S.tool];
  var altB=document.getElementById('btnPlaceAlt');
  if(altB) altB.hidden=(S.tool==='road'||S.tool==='demolish');
  if(bar._icoTool!==S.tool){
    bar._icoTool=S.tool;
    document.getElementById('placeIco').innerHTML=
      (S.tool==='road'||S.tool==='demolish')
        ? ICONS[S.tool]
        : '<img src="assets/spr-'+S.tool+'.webp" alt="">';
  }
  var state='', status='', recFlag=false;
  if(S.tool==='road'){
    okB.hidden=true;
    var ri=S.hover?placementInfo('road',S.hover[0],S.hover[1]):null;
    var rplan2=(ri&&ri.ok&&S.hover)?cachedRoadPlan(S.hover[0],S.hover[1]):null;
    state=ri?(ri.ok?'ok':'bad'):'';
    status=ri&&ri.ok?(ri.connected?'✓ Droga połączy się ze składem'
      :(rplan2&&rplan2.length?'✓ Trasa do składu: '+rplan2.length+' pól drogi'
        :(rplan2?'✓ Połączy się zamówioną drogą'
          :'⚠ Za daleko od sieci — stuknięcie nie wytyczy trasy, przeciągnij drogę ręcznie bliżej składu')))
      :(ri?'✗ Tu nie postawisz — '+ri.reason:'Stuknij pole, dokąd ma dojść droga');
    if(ri&&ri.ok&&!ri.connected&&!rplan2) state='warn';
  } else if(S.tool==='demolish'){
    okB.hidden=true;
    status='Stuknij budynek, drogę albo plac budowy';
  } else {
    okB.hidden=false;
    var at=placeLock||S.hover;
    if(!at){
      status='Stuknij pole na mapie';
    } else {
      var info=placementInfo(S.tool,at[0],at[1]);
      var plan=info.ok?cachedPlanAutoRoad(S.tool,at[0],at[1]):null;
      var accessBad=info.ok&&S.tool==='warehouse'&&
        !warehouseAccessInfo(at[0],at[1]).ok;
      state=!info.ok?'bad':(((info.connected===false&&!plan)||accessBad)?'warn':'ok');
      var waterLeft=S.water-(DEFS[S.tool].cost||0);
      var reserveNeed=Math.max(18,Math.ceil(peopleCount()*1.5));
      var reserveWarn=info.ok&&waterLeft<reserveNeed;
      if(reserveWarn&&state==='ok') state='warn';
      var routeInfo=info.ok?ghostRouteInfo(S.tool,at[0],at[1]):null;
      var routeTxt=routeInfo&&routeInfo.path.length>1
        ? ' · trasa tragarzy: '+routeInfo.path.length+' pól'+
          (routeInfo.bottleneck?' · ⚠ zator na trasie':'')
        : '';
      status=!info.ok?'✗ Tu nie postawisz — '+info.reason
        :(reserveWarn?'⚠ Zostanie '+Math.max(0,Math.floor(waterLeft))+' wody — rezerwa na picie!'
          :(accessBad?'⚠ Skład bez wyjść drogowych — wybierz miejsce z drogową skałą obok'
          :(plan&&plan.length?'✓ Droga dociągnie się sama: '+plan.length+' pól'
          :(info.connected===false
            ?(plan?'✓ Połączy się zamówioną drogą'
              :'⚠ Za daleko od dróg — budynek stanie bezczynnie')
            :'✓ Przy drodze do składu'))))+routeTxt;
      /* przycisk mówi, co zrobi pierwsze stuknięcie: na złym polu
         nie udaje budowy, tylko prowadzi ducha na dobre miejsce */
      okB.textContent=!info.ok?'⟳ Znajdź dobre miejsce'
        :((plan&&plan.length)?'✓ Postaw z drogą':'✓ Postaw');
      if(info.ok&&typeof lastGoodGhost!=='undefined')
        lastGoodGhost={tool:S.tool,x:at[0],y:at[1]};
    }
    var recNow=(typeof recommendedTool==='function')?recommendedTool():null;
    if(recNow&&recNow.tool===S.tool&&state==='ok') recFlag=true;
  }
  cancelB.textContent='✕ Zakończ';
  var costTxt=(window.innerWidth<=700&&d.cost)
    ? d.cost+'💧'+(d.stone?' '+d.stone+'🪨':'') : defCostTxt(d);
  var html='<div class="pName">'+(recFlag?'★ ':'')+d.name+'</div>'+
    '<div class="pStatus"><span class="pCost">'+costTxt+'</span> · '+status+'</div>';
  var key=S.tool+'|'+html+'|'+state;
  if(bar._k!==key){ bar._k=key; txt.innerHTML=html; bar.dataset.state=state; }
  /* Postaw zawsze klikalny: zły klik trzęsie paskiem i mówi, czemu nie —
     wyszarzony przycisk bez wyjaśnienia to zgadywanka */
  okB.disabled=false;
}
function confirmPlace(){
  if(!S.tool||S.tool==='road'||S.tool==='demolish'||!placeLock) return;
  var tool=S.tool, at=[placeLock[0],placeLock[1]];
  var info=placementInfo(tool,at[0],at[1]);
  if(!info.ok){
    /* duch nie może utknąć na polu, które ktoś zajął po jego wyborze:
       przeskakuje na najbliższe wolne dobre pole i czeka na Postaw */
    var moved=findGhostStart(tool,at);
    if((moved[0]!==at[0]||moved[1]!==at[1])&&placementInfo(tool,moved[0],moved[1]).ok){
      placeLock=moved; S.hover=[moved[0],moved[1]];
      if(dist(moved[0],moved[1],at[0],at[1])>5) centerCam(moved[0]+0.5,moved[1]+0.5);
      refreshPlaceTiles(); refreshPlaceBar();
      hintFlash('Tu nie postawisz — '+info.reason+'. Duch przesunięty na wolne dobre miejsce.');
      return;
    }
    shakePlaceBar();
    sfx('error',at[0],at[1],0.8); haptic(30);
    hintFlash('<b>'+DEFS[tool].name+':</b> tu nie postawisz — '+info.reason+'.');
    refreshPlaceBar();
    return;
  }
  var name=DEFS[tool].name;
  if(!placeAt(at[0],at[1])){ refreshPlaceBar(); return; }
  if(typeof noteQuickTool==='function') noteQuickTool(tool);
  var d=DEFS[tool];
  var miss=[];
  if(S.water<d.cost) miss.push('brakuje '+Math.ceil(d.cost-S.water)+' wody');
  if(S.stone<(d.stone||0)) miss.push('brakuje '+Math.ceil((d.stone||0)-S.stone)+' budulca');
  /* tryb stawiania kończy się po postawieniu budynku (raport testu
     telefonu, UWAGA 4): pasek znika, drugie stuknięcie mapy wybiera
     obiekt zamiast stawiać drugą kopię i pobierać koszt ponownie.
     Kolejny budynek wybiera się świadomie w 🔨 Buduj / szybkich
     narzędziach albo chipem celu. Droga i rozbiórka (malowanie)
     zostają aktywne jak dotąd — ich nie dotyczy confirmPlace. */
  setTool(null);
  hintFlash('✓ '+name+' zamówiona. Tryb stawiania zakończony.'+
    (miss.length?' Na kolejną '+miss.join(' i ')+'.':''));
}
function refreshOrderBar(){
  var bar=document.getElementById('orderBar'); if(!bar||!S) return;
  var show=S.selSoldiers.length>0&&!S.tool;
  bar.hidden=!show;
  document.body.classList.toggle('ordering',show);
  if(!show) return;
  document.getElementById('orderLab').textContent='⚔ '+S.selSoldiers.length;
  bar.querySelectorAll('button[data-order]').forEach(function(b){
    b.classList.toggle('on',S.pendingOrder===b.dataset.order);
  });
}
var currentGoal=null;
/* Jeden slot komunikatów nad mapą: alarm > świeży rozdział kroniki > cel.
   Kronika po 14 s zwija się do ikony 📜 pod kompasem i oddaje slot celowi,
   więc banery nigdy nie piętrzą się w kolumnę zasłaniającą mapę. */
var chipState={goal:false,story:false,storySince:0,storyKey:'',goalPeekUntil:0};
function syncChips(){
  var banner=document.getElementById('banner');
  var goal=document.getElementById('goalChip');
  var story=document.getElementById('storyChip');
  if(!banner||!goal||!story) return;
  var alarm=!banner.hidden;
  var storyFresh=chipState.story&&(!chipState.goal||performance.now()-chipState.storySince<14000);
  goal.hidden=!(chipState.goal&&!alarm&&!storyFresh);
  story.hidden=!chipState.story||alarm;
  story.classList.toggle('mini',chipState.story&&!storyFresh);
  /* pages35: podczas alarmu cel nie znika bez śladu — pod kompasem
     (slot mini-kroniki, która w alarmie i tak jest ukryta) siedzi
     dyskretny mini-cel 🎯 z postępem; stuknięcie rozwija pełny cel
     na 4 s pod banerem, po alarmie wraca zwykły chip celu */
  var mini=document.getElementById('goalMini');
  if(mini){
    var showMini=alarm&&chipState.goal;
    mini.hidden=!showMini;
    if(!showMini){ chipState.goalPeekUntil=0; mini.classList.remove('peek'); }
    else mini.classList.toggle('peek',performance.now()<chipState.goalPeekUntil);
  }
}
function refreshGoalChip(goal){
  currentGoal=goal;
  var chip=document.getElementById('goalChip'); if(!chip) return;
  chipState.goal=!!(goal&&S.started&&!S.over);
  if(chipState.goal){
    chip.classList.toggle('crisis',!!goal.crisis);
    var ico=chip.querySelector('.gIco'), txt=goal.txt,
        mIco=txt.match(/^(\p{Extended_Pictographic}️?)\s*/u);
    if(ico) ico.textContent=mIco?mIco[1]:'🎯';
    if(mIco) txt=txt.slice(mIco[0].length);
    var t=document.getElementById('goalTxt');
    if(t.textContent!==txt) t.textContent=txt;
    /* mini-cel alarmu: ta sama ikona i tekst co chip, plus licznik
       postępu wyciągnięty z tekstu celu (np. 12/40), jeśli występuje */
    var mini=document.getElementById('goalMini');
    if(mini){
      var mIcoEl=mini.querySelector('.gmIco');
      if(mIcoEl) mIcoEl.textContent=mIco?mIco[1]:'🎯';
      var prog=txt.match(/\d+\s*\/\s*\d+/);
      var progEl=document.getElementById('goalMiniProg');
      var progTxt=prog?prog[0].replace(/\s+/g,''):'';
      if(progEl&&progEl.textContent!==progTxt) progEl.textContent=progTxt;
      var miniTxt=document.getElementById('goalMiniTxt');
      if(miniTxt&&miniTxt.textContent!==txt) miniTxt.textContent=txt;
      mini.classList.toggle('crisis',!!goal.crisis);
    }
  }
  syncChips();
}
(function(){
  var mini=document.getElementById('goalMini');
  if(!mini) return;
  mini.addEventListener('click',function(){
    /* stuknięcie pokazuje pełny cel na 4 s; drugie zwija od razu */
    chipState.goalPeekUntil=performance.now()<chipState.goalPeekUntil?0:performance.now()+4000;
    syncChips();
    if(chipState.goalPeekUntil) setTimeout(syncChips,4100);
  });
})();

/* ---------- HUD ---------- */
var el={};
['rWater','rWaterSub','waterFill','rSpice','rSpiceSub','spiceFill','rFood','rFoodSub','foodFill',
 'rPop','rPopSub','rNoise','rNoiseSub','noiseFill','tasks','banner','selName','selBody',
 'resWater','resFood','resNoise','rStone','rStoneSub','logiInfo','milInfo','rivalTitle','rivalInfo','rivalFill','rivalMind','rivalBtns','goalLab','ghostChip'].forEach(function(id){el[id]=document.getElementById(id);});
if(el.ghostChip) el.ghostChip.addEventListener('click',function(){
  if(window.__openSideDrawer) window.__openSideDrawer();
});
var trendHist=[], prevSpiceHud=0;
/* bilans zasobów: próbki z ostatnich ~50 s gry (nie pauzy ani menu),
   żeby HUD mówił nie tylko „ile jest”, ale „czy nadążamy i na jak długo” */
function trendSampleAgo(sec){
  for(var i=trendHist.length-1;i>=0;i--) if(S.t-trendHist[i].t>=sec) return trendHist[i];
  return null;
}
function trendArrow(key,eps){
  var old=trendSampleAgo(8);
  if(!old) return '';
  var d=S[key]-old[key];
  /* na telefonie strzałka trendu ucinała wartość (102/140▲) —
     bilans i tak widać w panelu logistyki i podpowiedziach HUD */
  if(window.innerWidth<=700) return '';
  return d>eps?' ▲':(d<-eps?' ▼':'');
}
function ratePerMin(key){
  if(!trendHist.length) return null;
  var old=trendHist[0], dt=S.t-old.t;
  if(dt<18) return null;
  /* koszt budowy i rekrutów to wydatki jednorazowe, nie trend —
     bez korekty postawienie huty wyglądałoby jak katastrofa wodna */
  var adj=0;
  if(key==='water') adj=(S.buildWaterNet||0)-(old.spentW||0);
  if(key==='food') adj=(S.recruitFoodNet||0)-(old.spentF||0);
  return (S[key]-old[key]+adj)/dt*60;
}
function fmtRate(r){ return 'bilans '+(r>0?'+':'−')+Math.abs(Math.round(r))+'/min'; }
function fmtEta(mins){
  if(mins<1) return 'za <1 min';
  if(mins<90) return 'za ~'+Math.round(mins)+' min';
  return 'za ~'+(Math.round(mins/6)/10).toString().replace('.',',')+' h';
}
var _logiExtrasAt=0, bottleneckAt=null;
function refreshLogisticsExtras(){
  var now=performance.now();
  if(now-_logiExtrasAt<1000) return;
  _logiExtrasAt=now;
  /* wykres gospodarki (pomysł Widelands/OpenTTD: liczby w czasie,
     nie tylko stan): woda, żywność i danina z ostatnich ~50 s */
  var gc=document.getElementById('logiGraph');
  if(gc&&gc.offsetParent!==null&&trendHist.length>2){
    var g=gc.getContext('2d'), W=gc.width, H=gc.height;
    g.clearRect(0,0,W,H);
    var series=[['water','#35d8c6',waterCap()],['food','#9ed06a',foodCap()],['spice','#ff8f2e',S.goal]];
    series.forEach(function(sr){
      g.strokeStyle=sr[1]; g.lineWidth=3; g.beginPath();
      trendHist.forEach(function(pt,i){
        var x=i/(trendHist.length-1)*(W-16)+8;
        var y=H-8-clamp(pt[sr[0]]/Math.max(1,sr[2]),0,1)*(H-16);
        if(i===0) g.moveTo(x,y); else g.lineTo(x,y);
      });
      g.stroke();
    });
    g.fillStyle='rgba(245,230,203,0.85)'; g.font='700 19px "Alegreya Sans",sans-serif';
    g.fillText('💧 woda',10,22); g.fillStyle='#9ed06a'; g.fillText('🌾 żywność',110,22);
    g.fillStyle='#ff8f2e'; g.fillText('✦ danina',240,22);
  }
  /* zator dróg (pomysł OpenTTD: przepustowość sieci): najruchliwsze
     pole drogi z ostatnich chwil, przycisk prowadzi tam kamerę */
  var bi=document.getElementById('bottleneckInfo');
  if(bi){
    var best=null,bv=0;
    if(S.roadUse) Object.keys(S.roadUse).forEach(function(k){
      if(S.roadUse[k]>bv){ bv=S.roadUse[k]; best=k; }
    });
    if(best&&bv>=6){
      var bp=best.split(','); bottleneckAt=[+bp[0],+bp[1]];
      setHudText(bi,'Najruchliwsze pole drogi: '+bp[0]+','+bp[1]+' ('+Math.round(bv)+' przejść) — rozważ drugą drogę albo skład bliżej hut.');
    } else {
      bottleneckAt=null;
      setHudText(bi,'Drogi drożne — brak zatorów.');
    }
  }
  /* kolejka budowy (pomysł KaM: budowniczy i jego zamówienia
     widoczne, nie ukryte w głowie gracza) */
  var ql=document.getElementById('queueList');
  if(ql){
    var qHtml=S.queue.length?S.queue.slice(0,6).map(function(q,i){
      var nm=q.kind==='road'?'Droga':DEFS[q.type].name;
      /* priorytet kolejki: zamówienie można przenieść na początek
         (za bieżącą budowę), zamiast czekać na całe FIFO */
      return '<li><span>'+(i===0?'🔨 ':'⏳ ')+nm+'</span><span>'+(i===0?'w budowie':
        '#'+(i+1)+' <button type="button" class="qBump" data-qbump="'+i+
        '" title="Buduj jako następne">⬆ priorytet</button>')+'</span></li>';
    }).join('')+(S.queue.length>6?'<li><span>…i '+(S.queue.length-6)+' więcej</span></li>':''):'';
    if(ql._html!==qHtml){
      ql._html=qHtml; ql.innerHTML=qHtml;
      ql.querySelectorAll('[data-qbump]').forEach(function(btn){
        btn.addEventListener('click',function(){
          var i=+btn.dataset.qbump;
          if(i>0&&i<S.queue.length){
            var item=S.queue.splice(i,1)[0];
            S.queue.splice(1,0,item);
            log('⬆ Priorytet budowy: '+(item.kind==='road'?'Droga':DEFS[item.type].name)+
              ' będzie następne po bieżącej budowie.');
            ql._html=null;
          }
        });
      });
    }
  }
  /* kolejka budowniczego widoczna też na docku, bez otwierania panelu */
  var qb=document.getElementById('buildQueueBadge');
  if(qb){
    var qTxt=S.queue.length?('⏳ '+S.queue.length):'';
    if(qb._txt!==qTxt){ qb._txt=qTxt; qb.textContent=qTxt; qb.hidden=!S.queue.length; }
  }
  var pi=document.getElementById('perfInfo');
  if(pi){
    /* przed startem gry pętla stoi pod menu i FPS nie ma pomiaru:
       „0 FPS” wyglądało jak zawieszona gra, choć mapa pod menu
       rysuje się celowo raz na ~0,9 s */
    if(!PERF_STATS.frames||!S.started)
      setHudText(pi,'Wydajność: pomiar po starcie gry.');
    else
      setHudText(pi,'Wydajność: '+Math.round(PERF_STATS.fps||0)+' FPS · rysowanie '+
        (PERF_STATS.drawMs||0).toFixed(1)+' ms · mgła '+(PERF_STATS.fogMs||0).toFixed(2)+
        ' ms/wypiek · canvas '+cv.width+'×'+cv.height+
        ' · profil '+(PERF_MOBILE?'telefon (DPR ≤2,25 przy zbliżeniu, bez filtrów)':'pełny')+
        '. Jeśli gra przycina, zgłoś te liczby.');
  }
}
function setHudText(elm,txt){ if(elm&&elm._ht!==txt){ elm._ht=txt; elm.textContent=txt; } }
function setHudWidth(elm,pct){ var v=(Math.round(pct*10)/10)+'%'; if(elm&&elm._hw!==v){ elm._hw=v; elm.style.width=v; } }
/* Diagnostyka łańcucha daniny: chip nie może mówić „zbuduj hutę”,
   gdy huty już stoją, ani milczeć, gdy produkcja stoi. Zwraca jeden
   konkretny powód i następny krok; `severe` przebija cele budowy,
   zwykły status zastępuje tylko generyczny cel daniny. */
function tributeDiagnosis(spiceRate){
  if(!S||!S.started||S.over||S.spice>=S.goal) return null;
  var refs=buildingsOf('refinery').filter(function(b){return b.built;});
  var queued=S.queue.filter(function(q){return q.kind==='building'&&q.type==='refinery';});
  var wh=firstBuilding('warehouse');
  if(!refs.length&&!queued.length)
    return {txt:'🎯 Zbuduj hutę żaropyłu przy drodze (bez niej nie ma daniny)',
      tool:'refinery',at:wh?[wh.x+0.5,wh.y+0.5]:null,severe:true};
  if(!refs.length&&queued.length)
    return {txt:'🔨 Huta jest w kolejce budowy — danina ruszy, gdy budowniczy ją postawi i droga połączy ją ze składem',
      at:[queued[0].x+0.5,queued[0].y+0.5],severe:false};
  var connected=refs.filter(function(b){return buildingConnected(b);});
  if(!connected.length){
    var discRef=refs[0];
    return {txt:'⛓ Huta bez drogi do składu — dociągnij drogę do huty, inaczej tragarze nie ruszą po surowiec',
      tool:'road',at:[discRef.x+0.5,discRef.y+0.5],severe:true};
  }
  var raw=0,inRaw=0,refined=0,reserved=0;
  connected.forEach(function(b){
    raw+=b.raw||0; inRaw+=b.inRaw||0; refined+=b.refined||0; reserved+=b.resR||0;
  });
  var at=[connected[0].x+0.5,connected[0].y+0.5];
  if(S.alarm)
    return {txt:'🔔 Danina stoi: dzwon alarmowy schował tragarzy — odwołaj alarm, gdy przy składzie będzie bezpiecznie',
      at:wh?[wh.x+0.5,wh.y+0.5]:at,severe:true};
  if(S.worm.state==='hunt'||S.harvestPaused)
    return {txt:'◉ Zbiór żaropyłu wstrzymany przez hałas i ryjowca — poczekaj na ciszę, kolejna huta nie przyspieszy daniny',
      at:at,severe:true};
  var field=(typeof reachableFieldInfo==='function')?reachableFieldInfo():{any:true,total:0};
  if(raw+inRaw<5&&!field.any)
    return {txt:'🔭 Huta działa, ale tragarze nie mają odkrytego złoża w zasięgu dróg — stuknij chip, wyślij kasztelana wschodnią drogą na zwiad albo dociągnij drogę do popieliska',
      at:at,action:'scout',severe:true};
  var idle=S.porters.filter(function(p){return p.phase==='idle'&&!p.job;}).length;
  var spiceJobs=S.porters.filter(function(p){return p.job&&p.job.kind==='spice';}).length;
  var rawJobs=S.porters.filter(function(p){return p.job&&p.job.kind==='raw';}).length;
  if(refined-reserved>=5&&!spiceJobs)
    return {txt:'📦 Gotowy żaropył czeka w hucie ('+Math.floor(refined-reserved)+'), ale żaden tragarz go nie odbiera — '+
      (idle?'sprawdź drogę do składu i priorytet daniny w Logistyce':'wszyscy tragarze są zajęci; postaw chaty albo ustaw priorytet daniny'),
      tool:idle?null:'house',at:at,severe:true};
  if(raw>=5)
    return {txt:'🔥 Huta przerabia surowiec — gotowy żaropył trafi potem na plecach tragarza do składu ('+
      S.spice+'/'+S.goal+')',at:at,severe:false};
  if(inRaw>=5||rawJobs)
    return {txt:'⛏ Surowiec jest w drodze do huty ('+Math.max(inRaw,rawJobs*5)+
      ') — danina ruszy po przerobie; kolejna huta nie przyspieszy tego etapu ('+
      S.spice+'/'+S.goal+')',at:at,severe:false};
  if(refined>=5||spiceJobs)
    return {txt:'✦ Gotowy żaropył jedzie do składu — danina '+S.spice+'/'+S.goal+
      (spiceRate>0.8?' · prognoza '+fmtEta((S.goal-S.spice)/spiceRate):''),
      at:wh?[wh.x+0.5,wh.y+0.5]:at,severe:false};
  if(!idle)
    return {txt:'🧺 Danina czeka na wolnego tragarza — wszyscy są zajęci; postaw chaty albo ustaw priorytet daniny w Logistyce',
      tool:'house',at:at,severe:true};
  return {txt:'⛏ Złoże jest osiągalne, ale zbiór jeszcze nie ruszył — sprawdź priorytet daniny w Logistyce i drogę huty do składu ('+
    S.spice+'/'+S.goal+')',at:at,severe:true};
}
/* Diagnoza pętli wody: sam komunikat „woda się kończy” nie mówi,
   czy brakuje wieży, drogi, tragarza, miejsca w zbiorniku, czy
   beczki czekają w pełnym buforze. Chip pokazuje jeden powód. */
function waterDiagnosis(waterRate){
  if(!S||!S.started||S.over) return null;
  var peopleW=peopleCount();
  var waterEtaW=S.water/Math.max(1,peopleW*60/19);
  if(S.water>=42&&waterEtaW>4&&(waterRate==null||waterRate>=-2)) return null;
  var winds=buildingsOf('wind');
  var connected=winds.filter(function(b){return buildingConnected(b);});
  var queued=S.queue.some(function(q){
    return q.kind==='building'&&(q.type==='wind'||q.type==='cistern');
  });
  var eta=(waterRate!=null&&waterRate<-1)
    ? ' · koniec '+fmtEta(S.water/-waterRate) : '';
  var head='💧 Woda: '+Math.floor(S.water)+eta+' — ';
  if(!winds.length&&!queued)
    return {txt:head+'zbuduj wieżę rosy przy drodze',tool:'wind',crisis:true};
  if(winds.length&&!connected.length)
    return {txt:head+'wieża rosy bez drogi do składu — dociągnij drogę',
      tool:'road',at:[winds[0].x+0.5,winds[0].y+0.5],crisis:true};
  var barrels=0,fullBuffers=0;
  connected.forEach(function(b){
    barrels+=Math.max(0,(b.barrels||0)-(b.resB||0));
    if((b.barrels||0)>=3) fullBuffers++;
  });
  var waterJobs=S.porters.filter(function(p){
    return p.job&&p.job.kind==='water';
  }).length;
  var at=connected.length?[connected[0].x+0.5,connected[0].y+0.5]:null;
  if(S.water>=waterCap()-8)
    return {txt:head+'zbiorniki prawie pełne — cysterna zwiększy zapas na budowę',
      tool:'cistern',at:at,crisis:S.water<24};
  if(barrels>0&&!waterJobs)
    return {txt:head+'beczki czekają przy wieży ('+barrels+'), ale żaden tragarz ich nie niesie — postaw chaty albo ustaw priorytet wody',
      tool:'house',at:at,crisis:true};
  if(fullBuffers&&waterJobs)
    return {txt:head+'bufor wieży pełny — tragarze są wąskim gardłem, chaty albo druga wieża przy składzie pomogą',
      tool:'house',at:at,crisis:S.water<30};
  if(S.water<30||waterEtaW<3.5)
    return {txt:head+(connected.length
      ? 'wieża produkuje, ale przy '+peopleW+' ludziach zapas spada — druga wieża albo cysterna przed kolejną budową'
      : 'budowa wody jest w kolejce — chroń rezerwę na picie'),
      tool:connected.length?'wind':null,at:at,crisis:true};
  return null;
}
function updateHUD(){
  if(typeof renderQuickTools==='function') renderQuickTools();
  var cap=waterCap(), people=peopleCount();
  /* restart gry cofa zegar — stare próbki trzeba wyrzucić, inaczej
     bilans porównuje nową grę ze starą i tablica rośnie bez końca */
  if(trendHist.length&&trendHist[trendHist.length-1].t>S.t){ trendHist=[]; prevSpiceHud=S.spice; }
  if(S.started&&!S.paused&&!S.over)
    trendHist.push({t:S.t,water:S.water,food:S.food,spice:S.spice,
      spentW:S.buildWaterNet||0,spentF:S.recruitFoodNet||0});
  while(trendHist.length&&S.t-trendHist[0].t>50) trendHist.shift();
  var waterRate=ratePerMin('water'), foodRate=ratePerMin('food'), spiceRate=ratePerMin('spice');
  if(S.spice>prevSpiceHud){
    var rs=document.getElementById('resSpice');
    if(rs&&!REDUCED_MOTION){ rs.classList.remove('pop'); void rs.offsetWidth; rs.classList.add('pop'); }
  }
  prevSpiceHud=S.spice;
  setHudText(el.rWater,Math.floor(S.water)+'/'+cap+trendArrow('water',2));
  setHudWidth(el.waterFill,clamp(S.water/cap*100,0,100));
  setHudText(el.rWaterSub,S.water<=0?('⚠ lenno wyschnie za '+Math.ceil(S.thirst)+' s!'):
    (waterRate==null?('picie: −'+people+' / 19 s'):
    (waterRate<-1?('⚠ '+fmtRate(waterRate)+' · koniec '+fmtEta(S.water/-waterRate)):
      (fmtRate(waterRate)+' · picie −'+people+'/19 s'))));
  el.resWater.classList.toggle('alarm',S.water<18);
  setHudText(el.rSpice,S.spice+'/'+S.goal+trendArrow('spice',0.5));
  setHudWidth(el.spiceFill,clamp(S.spice/S.goal*100,0,100));
  setHudText(el.goalLab,S.goal);
  setHudText(el.rStone,Math.floor(S.stone));
  var quarries=buildingsOf('quarry').length;
  setHudText(el.rStoneSub,quarries?('kamieniołomów: '+quarries):'kamieniołom daje budulec');
  var raw=0,ref=0,inRaw=0;
  buildingsOf('refinery').forEach(function(r){raw+=r.raw;ref+=r.refined;inRaw+=r.inRaw;});
  var rivalHud='';
  if(S.opponent!=='none'){
    var rivalLead=Math.floor(S.spice-S.rival.spice);
    rivalHud=' · ♞ rywal '+Math.floor(S.rival.spice)+'/'+S.goal+
      (S.rival.raceLocked?' · wyścig rozstrzygnięty'
        :(S.rival.convoyT>0?' · karawana '+Math.ceil(S.rival.convoyT)+' s'
          :(rivalLead>0?' · prowadzisz o '+rivalLead
            :(rivalLead<0?' · rywal prowadzi o '+(-rivalLead):' · remis'))));
  }
  var missionNow=S.mission?missionById(S.mission):null;
  var tributeReadyTxt=(S.spice>=S.goal&&missionNow&&!missionMainDone(missionNow))
    ? '✓ danina gotowa — dokończ cele; banici mogą ją ukraść'
    : 'surowy '+raw+' · droga '+inRaw+' · gotowy '+ref+
      (spiceRate!=null&&S.spice<S.goal
        ? (spiceRate>0.8?(' · danina '+fmtEta((S.goal-S.spice)/spiceRate))
          : (S.flags.firstSpice?' · ⚠ dostawy stoją':''))
        : '');
  /* duch rywala widoczny na mapie jako chip pod celem, nie tylko
     w panelu Więcej → Rywal (3 stuknięcia) i nie w podpisie zasobu,
     bo .res .sub jest ukryte w CSS — wyścig ma być czytelny w grze */
  var ghostHud='';
  if(S.endless&&typeof endlessGhostSpice==='function'&&S.endless.ghost){
    var ghostNow=Math.floor(endlessGhostSpice());
    var ghostDiff=Math.floor(S.spice)-ghostNow;
    ghostHud='👻 duch '+ghostNow+(ghostDiff>0?' · prowadzisz o '+ghostDiff
      :(ghostDiff<0?' · duch prowadzi o '+(-ghostDiff):' · remis z duchem'));
  }
  setHudText(el.rSpiceSub,tributeReadyTxt+rivalHud+(ghostHud?' · '+ghostHud:''));
  if(el.ghostChip){
    if(ghostHud){ setHudText(el.ghostChip,ghostHud); el.ghostChip.hidden=false; }
    else el.ghostChip.hidden=true;
  }
  setHudText(el.rFood,Math.floor(S.food)+'/'+foodCap()+trendArrow('food',2));
  setHudWidth(el.foodFill,clamp(S.food/foodCap()*100,0,100));
  setHudText(el.rFoodSub,S.food<=0?'⚠ głód — praca '+Math.round(workFactor()*100)+'%, wojsko wolniejsze, brak leczenia':
    (foodRate==null?('żywność: −'+people+' / 26 s'):
    (foodRate<-1?('⚠ '+fmtRate(foodRate)+' · koniec '+fmtEta(S.food/-foodRate)):
      (fmtRate(foodRate)+' · jedzenie −'+people+'/26 s'))));
  el.resFood.classList.toggle('alarm',S.food<10);
  el.resFood.classList.toggle('crisis0',S.food<=0&&S.started);
  el.resWater.classList.toggle('crisis0',S.water<=0&&S.started);
  setHudText(el.rPop,people+' · '+Math.round(S.morale)+'%');
  setHudText(el.rPopSub,'tragarzy: '+S.porters.length+' · tempo pracy '+Math.round(workFactor()*100)+'%'+(S.respawn.length?' · następca w drodze':''));
  setHudText(el.rNoise,Math.round(clamp(S.noise,0,100))+'%');
  setHudWidth(el.noiseFill,clamp(S.noise,0,100));
  setHudText(el.rNoiseSub,S.worm.state==='hunt'?'RYJOWIEC POLUJE!':(S.worm.state==='stir'?'popielisko drży — ryjowiec się budzi!':
    (S.harvestPaused?'zbiór wstrzymany — wraca przy 55%'
      :(S.worm.state==='leave'?'ryjowiec odchodzi'
        :(S.noise>=55?'ryjowiec nasłuchuje — drżenie przy 70%'
          :(S.noise>=45?'ryjowiec nasłuchuje':'ryjowiec śpi'))))));
  el.resNoise.classList.toggle('alarm',S.noise>=70||S.worm.state==='hunt');
  TOOL_ORDER.forEach(function(t){
    var cant=(DEFS[t].cost>0&&S.water<DEFS[t].cost)||((DEFS[t].stone||0)>S.stone);
    toolBtns[t].classList.toggle('cant',cant);
    toolBtns[t].setAttribute('aria-disabled',cant?'true':'false');
  });
  /* baner alarmu: przy nowym kryzysie kamera sama jedzie do problemu,
     a stuknięcie banera wraca tam w każdej chwili */
  var banner=null,amber=false,alarmKey=null,alarmAt=null;
  var whB=firstBuilding('warehouse');
  if(S.worm.state==='hunt'){ banner='⚠ RYJOWIEC POLUJE — uciekajcie na skałę!'; alarmKey='worm'; alarmAt=[S.worm.x,S.worm.y]; }
  else if(S.worm.state==='stir'){ banner='⚠ Popielisko drży od wschodu — ryjowiec się budzi · hałas '+Math.round(S.noise)+'% · ucisz zbieraczy!'; amber=true; alarmKey='wormStir'; alarmAt=[S.worm.x,S.worm.y]; }
  else if(S.raiders.length){ banner='⚠ BANICI ('+S.raiders.length+') W KOLONII — ⚔ Do broni w pasku akcji!'; alarmKey='raiders';
    alarmAt=(typeof fogExplored!=='function'||fogExplored(S.raiders[0].x,S.raiders[0].y))
      ?[S.raiders[0].x,S.raiders[0].y]:(whB?[whB.x+0.5,whB.y+0.5]:null); }
  else if(S.water<=0&&!S.over){ banner='⚠ BRAK WODY — lenno wyschnie za '+Math.ceil(S.thirst)+' s'; alarmKey='water'; alarmAt=whB?[whB.x+0.5,whB.y+0.5]:null; }
  else if(S.food<=0&&S.started&&!S.over){ banner='🍞 BRAK ŻYWNOŚCI — praca '+Math.round(workFactor()*100)+'%, wojsko wolniejsze, brak leczenia'; alarmKey='food';
    var ghB=firstBuilding('greenhouse'); alarmAt=ghB?[ghB.x+0.5,ghB.y+0.5]:(whB?[whB.x+0.5,whB.y+0.5]:null); }
  else if(S.warnBanner&&S.t<S.warnBanner.until){ banner=S.warnBanner.txt; amber=true; alarmKey='warn'; alarmAt=S.warnBanner.at; }
  else if(S.alarm){ banner='🔔 Dzwon alarmowy — tragarze schowani'; amber=true; alarmAt=whB?[whB.x+0.5,whB.y+0.5]:null; }
  /* drugi kryzys nie znika pod pierwszym: głód i brak wody dokładają
     się do banera najazdu/ryjowca, żeby jeden rzut oka wystarczył */
  if(banner&&alarmKey!=='food'&&S.food<=0&&S.started&&!S.over) banner+=' · 🍞 głód';
  if(banner&&alarmKey!=='water'&&S.water<=0&&!S.over) banner+=' · 💧 brak wody';
  S.alarmTarget=alarmAt;
  if(el.banner._key!==alarmKey){
    var freshCrisis=alarmKey&&el.banner._key!==alarmKey;
    el.banner._key=alarmKey;
    if(freshCrisis&&alarmAt&&S.started&&!S.over&&
       (typeof fogExplored!=='function'||fogExplored(alarmAt[0],alarmAt[1])))
      alarmFocus(alarmAt[0],alarmAt[1]);
  }
  var bannerTxt=banner?(banner+(alarmAt?' ▸':'')):null;
  if(el.banner._txt!==bannerTxt){
    el.banner._txt=bannerTxt;
    if(bannerTxt){ setHudText(el.banner,bannerTxt); el.banner.hidden=false; el.banner.className=amber?'amber':''; }
    else el.banner.hidden=true;
  }
  /* rywal / gracz 2 + logistyka */
  if(S.opponent==='none'){
    setHudText(el.rivalTitle,'Rywal');
    setHudText(el.rivalInfo,'Gra solo — bez wyścigu o daninę.');
    setHudWidth(el.rivalFill,0); setHudText(el.rivalMind,'');
    el.rivalBtns.hidden=true;
  } else {
    setHudText(el.rivalTitle,S.opponent==='ai'?'Rywal-lennik (SI)':'Gracz 2 — rywal (hot-seat)');
    setHudText(el.rivalInfo,'Danina rywala: '+Math.floor(S.rival.spice)+' / '+S.goal+
      ' · wpływ: '+Math.floor(S.rival.influence)+'/100'+
      (S.rival.convoyT>0?' · karawana daniny w drodze: '+Math.ceil(S.rival.convoyT)+' s':''));
    setHudWidth(el.rivalFill,clamp(S.rival.spice/S.goal*100,0,100));
    setHudText(el.rivalMind,S.opponent==='ai'
      ? 'SI widzi twój styl: '+S.metrics.style+' · skill '+Math.round(S.metrics.skill*100)+
        '% · trudność ×'+S.rival.difficulty.toFixed(2)+' · taktyka: '+S.rival.strategy+
        (PLAYER_PROFILE.games?' · pamięć: '+PLAYER_PROFILE.games+' gier, styl: '+(PLAYER_PROFILE.lastStyle||'—'):'')
      : 'Gracz 2: przyciski poniżej albo klawisze , . / — wpływ odnawia się sam.');
    el.rivalBtns.hidden=S.opponent!=='hotseat';
    if(S.opponent==='hotseat'){
      var costs={raid:40,stir:30,tribute:rivalTributeCost(),feast:20};
      el.rivalBtns.querySelectorAll('button').forEach(function(b){
        b.disabled=S.rival.influence<costs[b.dataset.act]||
          (b.dataset.act==='raid'&&!S.raidsOn)||
          (b.dataset.act==='tribute'&&((S.rival.tributeCd||0)>0||(S.rival.convoyT||0)>0));
        if(b.dataset.act==='tribute'){
          var tbTxt=(S.rival.convoyT>0)
            ? '✦ Karawana daniny w drodze: '+Math.ceil(S.rival.convoyT)+' s'
            : (S.rival.tributeCd>0)
            ? '✦ Danina rywala +4 — cooldown '+Math.ceil(S.rival.tributeCd)+' s'
            : '✦ Danina rywala +4, karawana 20 s ('+costs.tribute+') /';
          if(b._txt!==tbTxt){ b._txt=tbTxt; b.textContent=tbTxt; }
        }
      });
    }
  }
  var idleN=S.porters.filter(function(pp){return pp.phase==='idle';}).length;
  setHudText(el.logiInfo,'Tragarze: '+S.porters.length+' (wolnych: '+idleN+') · otwartych zleceń: '+(S.openJobs||0)+
    ' · priorytet: '+({balanced:'równowaga',water:'woda',food:'żywność',spice:'danina'}[S.priority]||S.priority)+
    ((S.priority==='water'||S.priority==='food')?' · rezerwa: tragarz na daninę zawsze w kolejce':'')+'.');
  refreshLogisticsExtras();
  var barracksN=buildingsOf('barracks').length;
  var cnt={knight:0,spearman:0,archer:0,hero:0};
  S.soldiers.forEach(function(x){cnt[x.type]++;});
  var armyBlocked=(typeof specialistBlocked==='function')?specialistBlocked():null;
  setHudText(el.milInfo,barracksN?
    ((armyBlocked?armyLimitWarningTxt(armyBlocked)+' ':'')+
     'Koszary: '+barracksN+' · wojsko: '+(S.soldiers.length-cnt.hero)+'/'+(barracksN*3)+
     ' (♞'+cnt.knight+' ⚔'+cnt.spearman+' 🏹'+cnt.archer+')'+
     ' · zaznaczeni: '+S.selSoldiers.length+
     ' · garnizon: '+({guard:'warta przy składzie',patrol:'patrol wschodniej drogi',attack:'polowanie na banitów',rally:'zbiórka'}[S.militaryMode]||S.militaryMode)+
     (S.raiders.length?' · ⚔ banici w lennie!':'')):
    'Brak koszar — zbuduj je przy drodze (arkusz 🔨 Buduj).');
  var tw=document.getElementById('tabWojsko');
  if(tw){ var twTxt='⚔ Wojsko'+(S.soldiers.length?' ('+S.soldiers.length+')':'')+(S.raiders.length?' ⚠':'');
    if(tw._txt!==twTxt){ tw._txt=twTxt; tw.textContent=twTxt; }
    tw.classList.toggle('alert',S.raiders.length>0); }
  /* pasek akcji: tylko alarm, wolny tragarz i skok do ataku */
  var ba=document.getElementById('btnAlarm');
  if(ba){ ba.classList.toggle('on',!!S.alarm);
    var baHtml=S.alarm?'🔔 Odwołaj<small>alarm B</small>':'🔔 Dzwon<small>alarm B</small>';
    if(ba._html!==baHtml){ ba._html=baHtml; ba.innerHTML=baHtml; } }
  var bp2=document.getElementById('btnAttackPing');
  if(bp2){ bp2.classList.toggle('alert',S.raiders.length>0||S.worm.state==='hunt');
    /* przycisk mówi, co zrobi jedno stuknięcie: w najazdzie broni,
       przy ryjowcu pokazuje bestię, poza kryzysem wraca do ataku */
    var bpHtml=S.raiders.length?'⚔ Do broni<small>wojsko → banici</small>'
      :((S.worm.state==='hunt'||S.worm.state==='stir')?'◉ Ryjowiec<small>kamera V</small>'
      :'⚠ Atak<small>kamera V</small>');
    if(bp2._html!==bpHtml){ bp2._html=bpHtml; bp2.innerHTML=bpHtml;
      bp2.title=S.raiders.length?'Do broni: całe wojsko atakuje banitów przy składzie (jedno stuknięcie)'
        :'Skocz kamerą do ostatniego ataku (V)';
      bp2.setAttribute('aria-label',S.raiders.length?'Do broni — wojsko atakuje banitów':'Skocz kamerą do ataku'); } }
  var bi=document.getElementById('btnIdle');
  if(bi){ var idleN2=S.porters.filter(function(pp){return pp.phase==='idle'&&!pp.job;}).length;
    var biHtml='🧺 Wolny'+(idleN2?' ('+idleN2+')':'')+'<small>tragarz I</small>';
    if(bi._html!==biHtml){ bi._html=biHtml; bi.innerHTML=biHtml; } }
  var hi=document.getElementById('heroInfo');
  if(hi){ var hero=heroUnit();
    setHudText(hi,hero?('★ Ser Radomir, kasztelan — poziom '+hero.level+' · zdrowie '+Math.ceil(hero.hp)+'/'+hero.maxhp+
      ' · wojsko przy nim częściej blokuje ciosy')
      :('★ Kasztelan poległ — wraca przy składzie za '+Math.ceil(S.heroRespawn)+' s.')); }
  drawMinimap();
  /* zadania */
  var hasRef=buildingsOf('refinery').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='refinery';});
  var refConn=buildingsOf('refinery').some(function(r){return buildingConnected(r);});
  var hasGh=buildingsOf('greenhouse').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='greenhouse';});
  var hasTower=buildingsOf('tower').length>0||S.queue.some(function(q){return q.kind==='building'&&q.type==='tower';});
  var refB=buildingsOf('refinery')[0], whG=firstBuilding('warehouse');
  var tasks=[
    {txt:'Zbuduj hutę żaropyłu przy drodze',done:hasRef,tool:'refinery'},
    {txt:'Połącz hutę drogą ze składem',done:refConn,tool:'road',at:refB?[refB.x+0.5,refB.y+0.5]:null},
    {txt:'Dostarcz pierwszy żaropył do składu',done:S.flags.firstSpice,at:refB?[refB.x+0.5,refB.y+0.5]:null},
    {txt:'Zbuduj oranżerię: żywność dla poddanych',done:hasGh,tool:'greenhouse'},
    {txt:'Druga wieża rosy albo cysterna: zapas wody na budowę',done:buildingsOf('wind').length>=2||buildingsOf('cistern').length>0,tool:'wind'},
    {txt:'Zbuduj wieżę rycerza przeciw banitom',done:hasTower,tool:'tower'},
    {txt:'Zbuduj kamieniołom: budulec na budynki',done:buildingsOf('quarry').length>0,tool:'quarry'},
    {txt:'Zbuduj piekarnię: kłosy → podwójna żywność',done:buildingsOf('bakery').length>0,tool:'bakery'},
    {txt:'Zbuduj koszary: wojsko pod twoimi rozkazami',done:buildingsOf('barracks').length>0,tool:'barracks'},
    {txt:'Zgromadź daninę: '+S.spice+'/'+S.goal+' żaropyłu',done:S.spice>=S.goal,at:whG?[whG.x+0.5,whG.y+0.5]:null}
  ];
  /* zawsze tylko jeden następny cel — chip nad mapą i panel pokazują ten sam.
     W misji kampanii chip prowadzi do pierwszego niedokończonego celu
     głównego, a panel pokazuje wszystkie cele z postępem. */
  var nextGoal=null;
  for(var ti=0;ti<tasks.length;ti++) if(!tasks[ti].done){ nextGoal=tasks[ti]; break; }
  var diagnosis=tributeDiagnosis(spiceRate);
  var mission=S.mission?missionById(S.mission):null;
  if(mission){
    /* chip pokazuje NASTĘPNY KROK, nie cel końcowy: najpierw cele
       budowy/pracy, danina dopiero gdy reszta zrobiona (raport
       testerów: chip „Zgromadź daninę 0/40” w pierwszej minucie
       prowadził nowicjusza w ślepą uliczkę) */
    nextGoal=null;
    /* misje 2–9 nie mają huty w celach, a bez niej danina nie powstaje:
       chip kazał budować cysternę, a duch budynku pokazywał hutę —
       najpierw huta, potem cele misji (misja 10: eksperyment z wieżami
       idzie pierwszy, danina na końcu, więc jej nie przestawiamy) */
    var spiceFirst=mission.obj.length&&objParts(mission.obj[0]).kind==='spice';
    var hasRef=buildingsOf('refinery').length>0||
      S.queue.some(function(q){return q.kind==='building'&&q.type==='refinery';});
    if(spiceFirst&&diagnosis&&!hasRef)
      nextGoal=diagnosis;
    var ordered=mission.obj.map(function(o,i){return i;}).sort(function(a,b){
      var ka=objParts(mission.obj[a]).kind==='spice'?1:0;
      var kb=objParts(mission.obj[b]).kind==='spice'?1:0;
      return ka-kb||a-b;
    });
    for(var oi=0;!nextGoal&&oi<ordered.length;oi++){
      var mi2=ordered[oi], mp=objParts(mission.obj[mi2]);
      if(objState(mission,'m'+mi2,mp)!=='done'){
        if(mp.kind==='spice'&&diagnosis){ nextGoal=diagnosis; break; }
        var queuedItems=mp.kind==='build'?S.queue.filter(function(q){
          return q.kind==='building'&&q.type===mp.type;}):[];
        var queuedN=queuedItems.length;
        /* cel już zamówiony w liczbie wystarczającej do zaliczenia
           nie może dalej uzbrajać narzędzia: chip „huta w budowie”
           i ★ w docku zapraszały do postawienia drugiej huty, zamiast
           prowadzić do następnego kroku (oranżeria). Stuknięcie chipa
           pokazuje wtedy plac budowy, a dock poleca kolejny budynek.
           Gdy kolejka nie domyka celu (np. 1 z 2 chat), narzędzie
           zostaje aktywne do domówienia brakującej sztuki. */
        var queuedDone=mp.kind==='build'&&objValue(mp)+queuedN>=mp.n;
        /* cel rekrutacji (unit) i zagadki (puzzle) nie ma miejsca
           na mapie: chip ma otworzyć panel Wojsko z wybraną
           jednostką albo Więcej→Brama z zagadką, a nie centrować
           składu (pages41: martwy chip — handler widział tylko
           at składu i nie robił nic więcej) */
        var armyFullGoal=mp.kind==='unit'&&
          typeof specialistBlocked==='function'&&!!specialistBlocked();
        nextGoal={txt:'🎯 '+objLabel(mp)+' ('+(queuedN?'w budowie ⏳':objProgressTxt(mp))+')'+
            (armyFullGoal?' — ⚠ limit wojska, zbuduj kolejne koszary (+3 miejsca)':''),
          tool:armyFullGoal?'barracks':
            ((mp.kind==='build'&&!queuedDone)?mp.type:null),
          armyFull:armyFullGoal,
          objKind:mp.kind,
          unitType:mp.kind==='unit'?mp.type:null,
          at:(mp.kind==='unit'||mp.kind==='puzzle')?null
            :(queuedDone&&queuedItems.length)
            ?[queuedItems[0].x+0.5,queuedItems[0].y+0.5]
            :(whG?[whG.x+0.5,whG.y+0.5]:null)};
        break;
      }
    }
    if(!nextGoal) nextGoal={txt:'🎯 Cele misji spełnione — danina domyka misję',at:whG?[whG.x+0.5,whG.y+0.5]:null};
  } else if(nextGoal&&diagnosis&&nextGoal.txt.indexOf('Zgromadź daninę')===0){
    nextGoal=diagnosis;
  }
  /* kryzys przebija listę zadań: odcięty budynek produkcyjny, kończąca
     się woda i głód to powody, dla których lenna padają po cichu —
     chip ma wtedy mówić o nich, a nie o kolejnym budynku z listy */
  if(S.started&&!S.over){
    var disc=null, prodTypes={wind:1,greenhouse:1,quarry:1,bakery:1,refinery:1,barracks:1};
    for(var bi2=0;bi2<S.buildings.length;bi2++){
      var bb=S.buildings[bi2];
      if(bb.built&&prodTypes[bb.type]&&!buildingConnected(bb)){ disc=bb; break; }
    }
    var foodEtaMin=(foodRate!=null&&foodRate<-1)?S.food/-foodRate
      :(people>0?S.food/(people*60/26):999);
    var hasBakery=buildingsOf('bakery').length>0||
      S.queue.some(function(q){return q.kind==='building'&&q.type==='bakery';});
    var waterDiag=waterDiagnosis(waterRate);
    if(S.water<24&&waterDiag){
      nextGoal=waterDiag;
    } else if(S.food<=0){
      var gh0=buildingsOf('greenhouse')[0], bk0=buildingsOf('bakery')[0];
      nextGoal=gh0?{txt:'🍞 Głód — praca '+Math.round(workFactor()*100)+
          '%, wojsko wolniejsze, brak leczenia. Sprawdź oranżerię'+
          (bk0?' i piekarnię':' albo zbuduj piekarnię')+' przy drodze',
          tool:bk0?null:'bakery',at:[gh0.x+0.5,gh0.y+0.5],crisis:true}
        :{txt:'🍞 Głód — praca '+Math.round(workFactor()*100)+
          '%, wojsko wolniejsze, brak leczenia. Zbuduj oranżerię przy drodze',
          tool:'greenhouse',crisis:true};
    } else if(!hasGh&&((hasRef&&(S.food<34||foodEtaMin<2.5))||
        S.food<24||foodEtaMin<1.75)){
      /* wczesne ostrzeżenie z testu misji 2: chip kazał stawiać chaty,
         a dopiero przy żywności <10 mówił o oranżerii, gdy morale już
         leciało. Zapasy liczymy w minutach przy obecnej liczbie ludzi.
         pages30: ostrzeżenie nie wymaga już postawionej huty — gracz,
         który w pierwszej minucie zignorował prowadzony krok i zwiedza
         mapę, przy żywności 12/80 nadal widział tylko cel huty, bez
         słowa o głodzie za ~1 min. Bez huty próg jest niższy (24 /
         1,75 min), żeby startowy chip huty nie znikał od razu, ale
         ostrzeżenie zdążyło przed zerem z zapasem na budowę oranżerii.
         Przeżycie przebija też wyścig z rywalem poniżej. */
      nextGoal={txt:'🌾 Żywność skończy się '+fmtEta(foodEtaMin)+
        ' — zbuduj oranżerię przed kolejnymi chatami, bo więcej ludzi szybciej zjada zapasy',
        tool:'greenhouse',crisis:true};
    } else if(hasGh&&!hasBakery&&people>=8&&(S.food<20||foodEtaMin<2.2)){
      nextGoal={txt:'🍞 Żywność skończy się '+fmtEta(foodEtaMin)+
        ' przy '+people+' ludziach — zbuduj piekarnię, kłosy dadzą podwójną żywność',
        tool:'bakery',crisis:true};
    } else if(hasGh&&hasBakery&&foodEtaMin<2.6){
      /* piekarnia jest, a zapas i tak topnieje: wąskim gardłem są
         kłosy, nie wypiek — druga oranżeria, nie kolejne chaty */
      var ghB2=buildingsOf('greenhouse')[0];
      nextGoal={txt:'🌾 Żywność skończy się '+fmtEta(foodEtaMin)+
        ' przy '+people+' ludziach mimo piekarni — zbuduj drugą oranżerię, kłosów jest za mało',
        tool:'greenhouse',at:ghB2?[ghB2.x+0.5,ghB2.y+0.5]:null,crisis:true};
    } else if(S.opponent!=='none'&&!S.rival.raceLocked&&
        S.rival.spice>=S.goal*0.75&&S.rival.spice>S.spice){
      nextGoal={txt:'♞ Rywal prowadzi: '+Math.floor(S.rival.spice)+'/'+S.goal+
        ' przeciw twoim '+S.spice+' — przyspiesz hutę, tragarzy i priorytet daniny',
        at:refB?[refB.x+0.5,refB.y+0.5]:null,crisis:true};
    } else if(diagnosis&&diagnosis.severe){
      nextGoal=Object.assign({},diagnosis,{crisis:true});
    } else if(disc) nextGoal={txt:'⛓ '+DEFS[disc.type].name+' bez drogi — dociągnij drogę do składu',
      tool:'road',at:[disc.x+0.5,disc.y+0.5],crisis:true};
    else if(waterDiag&&waterDiag.crisis){
      nextGoal=waterDiag;
    } else if(S.food<10){
      var ghB=buildingsOf('greenhouse')[0]||buildingsOf('bakery')[0];
      nextGoal=ghB?{txt:'🍞 Żywność się kończy — sprawdź oranżerię i piekarnię',at:[ghB.x+0.5,ghB.y+0.5],crisis:true}
        :{txt:'🍞 Żywność się kończy — zbuduj oranżerię przy drodze',tool:'greenhouse',crisis:true};
    }
  }
  var tasksHtml;
  if(mission){
    /* ten sam następny krok co chip nad mapą (huta jako warunek
       wstępny, kryzys braku złoża/wody) — panel nie może mówić
       czegoś innego niż mapa */
    tasksHtml='<li class="now obj">⚔ Misja: '+mission.title+'</li>'+
      (nextGoal?'<li class="now">'+nextGoal.txt+'</li>':'')+
      mission.obj.map(function(o,i){
        var p=objParts(o), st=objState(mission,'m'+i,p);
        return '<li class="obj">'+(st==='done'?'✓ ':'○ ')+objLabel(p)+' <b>'+objProgressTxt(p)+'</b></li>';
      }).join('')+
      mission.opt.map(function(o){
        var p=objParts(o), st=objIsConstraint(p)?(objDoneNow(p)?'open':'failed'):(objDoneNow(p)?'done':'open');
        return '<li class="obj">'+(st==='done'?'★ ':st==='failed'?'☆ ':'★ ')+objLabel(p)+' <b>'+objProgressTxt(p)+'</b></li>';
      }).join('');
  } else {
    tasksHtml='<li class="now">'+(nextGoal?nextGoal.txt:'Danina zgromadzona — lenno triumfuje!')+'</li>';
  }
  if(el.tasks._html!==tasksHtml){ el.tasks._html=tasksHtml; el.tasks.innerHTML=tasksHtml; }
  refreshGoalChip(nextGoal);
  /* dock ★ liczony PO chipie — ta sama podpowiedź w obu miejscach */
  if(typeof renderQuickTools==='function') renderQuickTools();
  syncChips();
  /* sugerowane miejsca nie mogą zostać po zmianie kolejki, dróg,
     budynków, mgły, zasobów ani po przesunięciu kadru */
  if(S.tool&&S.tool!=='road'&&S.tool!=='demolish'&&
     typeof placeSpotSignature==='function'&&
     performance.now()-placeTilesAt>700&&
     placeSpotSignature()!==placeSpotsKey)
    refreshPlaceTiles();
  refreshPlaceBar(); refreshOrderBar();
  /* wybrany obiekt — opis i portret odświeżane na żywo */
  var portraitEl=document.getElementById('selPortrait');
  if(S.selected){
    var d=S.selected;
    if(d.kind==='building'&&S.buildings.indexOf(d.ref)<0) S.selected=null;
    else if(d.kind==='porter'&&S.porters.indexOf(d.ref)<0) S.selected=null;
    else if(d.kind==='raider'&&S.raiders.indexOf(d.ref)<0) S.selected=null;
    else if((d.kind==='soldier'||d.kind==='squad')&&S.soldiers.indexOf(d.ref)<0){ S.selected=null; S.selSoldiers=[]; }
    if(S.selected){
      if(d.kind==='squad'){ d.name='Oddział: '+S.selSoldiers.length+' żołnierzy'; d.body=squadStatus(); }
      else if(d.kind==='soldier'){ d.name=d.ref.hero?('★ Ser Radomir — kasztelan (poziom '+d.ref.level+')'):(UNIT_TYPES[d.ref.type].name+' '+d.ref.name); d.body=soldierStatus(d.ref); }
      setHudText(el.selName,d.name);
      setHudText(el.selBody,d.kind==='building'?buildingStatus(d.ref):
        (d.kind==='porter'?porterStatus(d.ref):d.body));
      var pk=(d.kind==='soldier'&&d.ref&&d.ref.hero)?'kasztelan':
        (d.kind==='soldier'||d.kind==='squad'?(d.ref?figureSpriteFor(d.ref,d.ref.type):'knight'):
        (d.kind==='porter'?figureSpriteFor(d.ref,'porter'):(d.kind==='raider'?figureSpriteFor(d.ref,'raider'):
        (d.kind==='builder'?'builder':(d.kind==='building'?d.ref.type:null)))));
      if(pk){
        if(portraitEl.dataset.kind!==pk){ portraitEl.innerHTML=portraitSVG(pk); portraitEl.dataset.kind=pk; }
        portraitEl.hidden=false;
      } else { portraitEl.hidden=true; portraitEl.dataset.kind=''; }
    }
  }
  if(!S.selected){
    setHudText(el.selName,'Nic nie wybrano');
    setHudText(el.selBody,'Stuknij budynek, człowieka albo złoże żaropyłu.');
    portraitEl.hidden=true; portraitEl.dataset.kind='';
  }
  var rallyBtn=document.getElementById('btnRally');
  if(rallyBtn){
    var isBarracks=!!(S.selected&&S.selected.kind==='building'&&S.selected.ref.type==='barracks');
    rallyBtn.hidden=!isBarracks;
    if(!isBarracks&&pendingRally){ pendingRally=false; rallyBtn.classList.remove('on'); }
    setHudText(rallyBtn,pendingRally?'⚑ Stuknij pole na mapie… (stuknij, by anulować)':'⚑ Ustaw punkt zbiórki rekrutów');
  }
  /* telefon: opis wybranego obiektu jako arkusz nad mapą (CSS .has-sel);
     przy narzędziu budowy albo rozkazach ustępuje paskom Postaw/Rozkazy */
  var showSel=!!(S.selected&&!S.tool&&!S.selSoldiers.length);
  if(document.body.classList.contains('has-sel')!==showSel)
    document.body.classList.toggle('has-sel',showSel);
  var selClose=document.getElementById('selClose');
  if(selClose) selClose.hidden=!(S.selected||S.selSoldiers.length);
}
/* ---------- minimapa (klasyka RTS) ---------- */
function drawMinimap(){
  var mm=document.getElementById('minimap'); if(!mm||!S)return;
  if(mm.offsetParent===null) return; /* zakładka schowana — nie rysuj w próżnię */
  /* na telefonie szuflada jest schowana transformacją, nie display:none —
     minimapa rysowana co 250 ms pod nią to czyste marnowanie baterii */
  if(window.innerWidth<=980&&!document.body.classList.contains('side-open')) return;
  var g=mm.getContext('2d'), W=mm.width, H=mm.height;
  var cw=W/GW, ch=H/GH, x,y;
  var fogLab=document.getElementById('fogLab');
  if(fogLab&&typeof fogExploredPct==='function')
    fogLab.textContent='· odkryto '+fogExploredPct()+'% · reszta w mgle wojny';
  g.fillStyle='#0a0714'; g.fillRect(0,0,W,H);
  for(y=0;y<GH;y++)for(x=0;x<GW;x++){
    /* minimapa też pod mgłą: czarne = nieodkryte, przyciemnione = pamięć */
    if(typeof fogExplored==='function'&&!fogExplored(x,y)) continue;
    g.fillStyle=rock[y][x]?'#a06a3c':'#d9b47e';
    g.fillRect(x*cw,y*ch,cw+0.5,ch+0.5);
    if(spiceAmt[y][x]>0){ g.fillStyle='rgba(255,143,46,0.85)'; g.fillRect(x*cw+1,y*ch+1,cw-2,ch-2); }
    if(isRoad(x,y)){ g.fillStyle='#7a5a3c'; g.fillRect(x*cw+1,y*ch+ch/2-1,cw-2,2); }
    if(typeof fogVisible==='function'&&!fogVisible(x,y)){
      /* pamięć na minimapie też wyraźnie ciemniejsza od wzroku;
         własne budynki i ludzie rysowani są potem na jasno */
      g.fillStyle='rgba(10,8,22,0.62)'; g.fillRect(x*cw,y*ch,cw+0.5,ch+0.5);
    }
  }
  S.buildings.forEach(function(b){
    g.fillStyle=(IDENTITY[b.type]||{}).color||'#f5e6cb';
    g.fillRect(b.x*cw,b.y*ch,cw*2-1,ch*2-1);
    g.strokeStyle='rgba(36,22,16,0.8)'; g.strokeRect(b.x*cw+0.5,b.y*ch+0.5,cw*2-2,ch*2-2);
  });
  function dot(u,color,r){ g.fillStyle=color; g.beginPath(); g.arc((u.x+0.5)*cw,(u.y+0.5)*ch,r,0,7); g.fill(); }
  S.porters.forEach(function(pp){ dot(pp,'#9ed06a',2); });
  S.soldiers.forEach(function(so){ dot(so,so.hero?'#ffd9a0':'#35d8c6',so.hero?4:3); g.strokeStyle='#fff3df'; g.stroke(); });
  S.raiders.forEach(function(r){
    if(typeof fogVisible!=='function'||fogVisible(r.x,r.y)) dot(r,'#ff6250',3.2);
  });
  if(S.worm.state!=='sleep'&&(typeof fogVisible!=='function'||fogVisible(S.worm.x,S.worm.y)))
    dot(S.worm,'#b9a7c9',4);
  if(S.beacon){ var bx=(S.beacon.x+0.5)*cw, by=(S.beacon.y+0.5)*ch;
    g.strokeStyle='#ffd9a0'; g.lineWidth=1.6;
    g.beginPath(); g.moveTo(bx,by); g.lineTo(bx,by-9); g.stroke();
    g.fillStyle='#ffd9a0'; g.beginPath(); g.moveTo(bx,by-9); g.lineTo(bx+7,by-6.5); g.lineTo(bx,by-4); g.closePath(); g.fill(); }
  /* alarm na minimapie jak w KaM Remake: pulsujący pierścień w miejscu ataku */
  if(S.lastAttack&&(S.raiders.length||S.worm.state==='hunt')&&
     (typeof fogExplored!=='function'||fogExplored(S.lastAttack[0],S.lastAttack[1]))){
    var px=(S.lastAttack[0]+0.5)*cw, py=(S.lastAttack[1]+0.5)*ch;
    var pr2=5+7*((S.t*1.4)%1);
    g.strokeStyle='rgba(255,98,80,'+(1-((S.t*1.4)%1))+')'; g.lineWidth=2;
    g.beginPath(); g.arc(px,py,pr2,0,7); g.stroke();
    g.fillStyle='#ff6250'; g.font='bold 10px sans-serif'; g.textAlign='center'; g.fillText('!',px,py+3.5);
  }
  /* ramka widoku kamery */
  g.strokeStyle='rgba(255,243,223,0.85)'; g.lineWidth=1.4;
  g.beginPath();
  [[0,0],[STAGE_W,0],[STAGE_W,STAGE_H],[0,STAGE_H]].forEach(function(corner,i){
    var t=pickTileFloat(corner[0],corner[1]);
    var mx=(t[0]+0.5)*cw, my=(t[1]+0.5)*ch;
    if(i===0)g.moveTo(mx,my); else g.lineTo(mx,my);
  });
  g.closePath(); g.stroke();
}

/* ---------- rozmiar canvasu ----------
   Plansza NIE przebudowuje się przy drobnych zmianach wysokości okna
   (chowanie paska przeglądarki w telefonie, pojawianie się paska
   przewijania): wcześniej każda taka zmiana resetowała canvas i
   przesuwała układ, przez co cała gra się trzęsła. Reagujemy na
   zmianę szerokości albo dużą zmianę wysokości, a canvas o tym
   samym rozmiarze zostaje nietknięty. */
var bgGrad=null, lastStageW=0, lastStageH=0;
function resize(force){
  var stage=document.getElementById('stage');
  var w=stage.clientWidth||900;
  var maxH=window.innerHeight?clamp(window.innerHeight-128,420,980):800;
  /* rozmiar kafla jak przy dawnej planszy 32×23: większa mapa nie
     kurczy osady, tylko wychodzi poza kadr i odkrywa się kamerą */
  var tw=Math.min(w/((32+23)/2+1.1),maxH/13.1);
  var h=(32+23)*(tw/2)/2+tw*2.9;
  if(w<=980&&window.innerHeight){
    /* telefon/tablet: mapa jest bohaterem — wysokość ekranu minus
       jedna listwa zasobów (~42) i jeden dock (~58); sterowanie,
       panele i budowa to nakładki na żądanie, nie stałe rzędy */
    var bp=0;
    try{ bp=Math.min(34,parseFloat(getComputedStyle(document.body).paddingBottom)||0); }catch(e){}
    h=clamp(window.innerHeight-(w<=700?158:106)-bp,320,window.innerHeight*0.90);
    /* portret szerszy niż telefon: romb planszy nie wypełnia
       wysokiej kolumny, więc canvas kończy się przy mapie, a dock
       i panele wchodzą na ekran bez pustej przestrzeni pod spodem */
    if(w>700&&window.innerHeight>w) h=Math.min(h,Math.round(w*1.02));
  }
  if(!force&&lastStageW&&Math.abs(w-lastStageW)<2&&Math.abs(h-lastStageH)<28) return;
  var preserveCam=null;
  if(typeof S!=='undefined'&&S&&S.started&&lastStageW&&
     typeof camTargetCenterWorld==='function'){
    preserveCam={world:camTargetCenterWorld(),tilePx:TW*cam.tz};
  }
  lastStageW=w; lastStageH=h;
  TW=tw; TH=TW/2;
  STAGE_W=w; STAGE_H=h;
  DETAIL=TW>=30?2:(TW>=22?1:0);
  DPR=Math.min(dprCap+(typeof dprBoost!=='undefined'?dprBoost:0),window.devicePixelRatio||1);
  var pw=Math.round(w*DPR), ph=Math.round(h*DPR);
  var sizeChanged=(cv.width!==pw||cv.height!==ph);
  if(sizeChanged){ cv.width=pw; cv.height=ph; }
  var hCss=Math.round(h)+'px';
  if(cv.style.height!==hCss) cv.style.height=hCss;
  OX=w/2;          /* środek mapy — obrót kamery kręci planszą wokół niego */
  OY=h*0.53;
  bgGrad=ctx.createLinearGradient(0,0,0,h);
  bgGrad.addColorStop(0,'#3a2440'); bgGrad.addColorStop(0.45,'#2c1c30'); bgGrad.addColorStop(1,'#1a1020');
  if(typeof _safeRectCache!=='undefined') _safeRectCache=null;
  if(preserveCam&&typeof camSetTargetCenterWorld==='function')
    camSetTargetCenterWorld(preserveCam.world,preserveCam.tilePx/Math.max(1,TW));
  else clampCam();
  /* zmiana rozmiaru canvasu czyści go do przezroczystości (widać
     samo ciemne tło CSS canvasu = „czarna plansza” przy żywym
     HUD). Pętla pod nakładką rysuje rzadko, a na telefonie rAF
     potrafi być przyduszony po starcie z GitHub Pages — przerysuj
     od razu zawsze, nie tylko pod nakładką. */
  if(sizeChanged&&typeof S!=='undefined'&&S&&typeof draw==='function'&&
     !(typeof _menuCamFraming!=='undefined'&&_menuCamFraming)){
    try{ draw(); }catch(e){}
  }
}
var resizeQueued=false;
window.addEventListener('resize',function(){
  if(resizeQueued) return; resizeQueued=true;
  requestAnimationFrame(function(){ resizeQueued=false; resize(); });
});
if(typeof ResizeObserver!=='undefined'){
  /* tylko szerokość: wysokość stage zmienia sam canvas i okienko samouczka */
  new ResizeObserver(function(){
    var w=document.getElementById('stage').clientWidth||0;
    if(Math.abs(w-lastStageW)>=2) resize();
  }).observe(document.getElementById('stage'));
}

