/* Żaropył — moduł JS 10/22: 10-commands-economy.js
   komendy gracza (granica pod multiplayer), ekonomia i potrzeby.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- komendy gracza (granica pod multiplayer) ---------- */
function dispatchCommand(cmd){
  cmd.tick=S.tick;
  if(cmd.playerId==null) cmd.playerId=0;
  /* autosave nie zapisuje commandLog — po wczytaniu zapisu lista musi
     istnieć, inaczej każda komenda (budowa!) wyrzuca błąd i nic się
     nie stawia */
  if(!S.commandLog) S.commandLog=[];
  S.commandLog.push(cmd);
  if(S.commandLog.length>800) S.commandLog.splice(0,S.commandLog.length-800);
  if(cmd.type==='place') return applyPlace(cmd.tool,cmd.x,cmd.y);
  if(cmd.type==='demolish') return applyDemolish(cmd.x,cmd.y);
  if(cmd.type==='rival') return rivalAction(cmd.kind,false);
  if(cmd.type==='military'){ setMilitaryMode(cmd.mode); return true; }
  if(cmd.type==='order'){ return orderSoldiers(cmd.soldiers||S.selSoldiers,cmd.kind,cmd.x,cmd.y,cmd.x2,cmd.y2); }
  if(cmd.type==='attackTarget'&&cmd.target){
    (cmd.soldiers||S.selSoldiers).forEach(function(s){
      s.order={kind:'attack',target:cmd.target}; s.path=[]; s.repathT=0;
    });
    pulse(cmd.target.x,cmd.target.y,'#ff6250'); sfx('horn',cmd.target.x,cmd.target.y,0.6);
    return true;
  }
  if(cmd.type==='moveSoldier'&&cmd.soldier&&S.soldiers.indexOf(cmd.soldier)>=0){
    return orderSoldiers([cmd.soldier],'move',cmd.x,cmd.y);
  }
  return false;
}
/* cofanie ostatniego zamówienia: mały przycisk przy podpowiedzi pod mapą, bez dymka nad mapą */
var undoStack=[];
function pushUndo(label,items){
  var now=performance.now(), last=undoStack[undoStack.length-1];
  if(last&&label.indexOf('Droga:')===0&&last.label.indexOf('Droga:')===0&&now-last.at<1500){
    last.items=last.items.concat(items); last.at=now;
    last.label='Droga: '+last.items.length+' pól';
    showUndoToast(last.label); return;
  }
  undoStack.push({label:label,items:items,at:now});
  if(undoStack.length>12)undoStack.shift();
  showUndoToast(label);
}
function showUndoToast(label){
  var b=document.getElementById('btnUndo'); if(!b)return;
  b.hidden=false;
  b.title='Cofnij: '+label+' (Ctrl+Z)';
  b.setAttribute('aria-label','Cofnij ostatnie zamówienie: '+label);
  clearTimeout(showUndoToast._t);
  showUndoToast._t=setTimeout(function(){b.hidden=true;},6000);
}
function hideUndoBtn(){
  var b=document.getElementById('btnUndo'); if(b)b.hidden=true;
  clearTimeout(showUndoToast._t);
}
function doUndo(){
  var u=undoStack.pop(); if(!u){ hintFlash('Nie ma czego cofać.'); return; }
  var refunded=0;
  u.items.forEach(function(q){
    var i=S.queue.indexOf(q); if(i<0)return;
    S.queue.splice(i,1);
    if(S.builder.job===q){ S.builder.job=null; S.builder.phase='idle'; S.builder.path=[]; }
    if(q.kind==='building'){ S.water=Math.min(waterCap(),S.water+DEFS[q.type].cost); S.stone+=(DEFS[q.type].stone||0); S.buildWaterNet=(S.buildWaterNet||0)-DEFS[q.type].cost; refunded++; }
    if(q.kind==='road') refunded++;
  });
  if(undoStack.length) showUndoToast(undoStack[undoStack.length-1].label); else hideUndoBtn();
  if(refunded){ hintFlash('Cofnięto: '+u.label+' (zwrot kosztów).'); sfx('place',8,8,0.6); }
  else hintFlash('Za późno na cofnięcie — budowa już ruszyła albo skończona.');
  updateHUD();
}
function placeAt(x,y){
  if(!S.tool||S.over) return false;
  if(S.tool==='demolish') return dispatchCommand({type:'demolish',x:x,y:y});
  return dispatchCommand({type:'place',tool:S.tool,x:x,y:y});
}
function applyPlace(tool,x,y){
  if(!toolAvailable(tool)) return false;
  var info=placementInfo(tool,x,y);
  if(tool==='road'){
    if(!info.ok) return false;
    S.queue.push({kind:'road',x:x,y:y,progress:0,ownerId:0}); sfx('place',x,y,0.55);
    S.metrics.roads++;
    return true;
  }
  if(!info.ok){ log('Tu nie zbudujesz: '+info.reason+'.',true); pulse(x+0.5,y+0.5,'#ff6250'); sfx('error',x,y,0.9); return false; }
  /* budynek z drogą w jednym: najkrótsza droga do sieci składu zamawia się
     sama, przed budynkiem — budowniczy najpierw dociąga drogę, potem stawia
     budynek już podłączony. Cofnięcie obejmuje cały pakiet. */
  var autoRoad=planAutoRoad(x,y);
  S.water-=DEFS[tool].cost; S.stone-=(DEFS[tool].stone||0);
  checkWaterWarning();
  S.buildWaterNet=(S.buildWaterNet||0)+DEFS[tool].cost;
  S.metrics.builds++;
  if(tool==='tower') S.metrics.towers++;
  if(tool==='quarry'||tool==='bakery'||tool==='greenhouse'||tool==='cistern') S.metrics.economy++;
  var items=[];
  if(autoRoad&&autoRoad.length){
    autoRoad.forEach(function(t){
      var rq={kind:'road',x:t[0],y:t[1],progress:0,ownerId:0,auto:true};
      S.queue.push(rq); items.push(rq);
    });
    S.metrics.roads+=autoRoad.length;
  }
  var qItem={kind:'building',type:tool,x:x,y:y,progress:0,ownerId:0}; S.queue.push(qItem); items.push(qItem);
  sfx('place',x+0.5,y+0.5,1); haptic(18);
  if(typeof pushUndo==='function')
    pushUndo('Zamówiono: '+DEFS[tool].name+(autoRoad&&autoRoad.length?' + droga ×'+autoRoad.length:''),items);
  pulse(x+0.5,y+0.5,'#ffd9a0');
  if(autoRoad&&autoRoad.length)
    log('Zamówiono: '+DEFS[tool].name+' + droga ×'+autoRoad.length+' dociągnie się sama do składu. Budowniczy rusza.');
  else if(info.connected)
    log('Zamówiono: '+DEFS[tool].name+'. Budowniczy rusza.');
  else if(autoRoad&&autoRoad.length===0)
    log('Zamówiono: '+DEFS[tool].name+' — połączy się zamówioną drogą. Budowniczy rusza.');
  else if(tool==='warehouse'&&!warehouseAccessInfo(x,y).ok)
    log('Zamówiono: '+DEFS[tool].name+' — UWAGA: skład bez wyjść drogowych. Dociągnij drogi do odkrytej skały obok, inaczej sieć składu będzie bezużyteczna!',true);
  else
    log('Zamówiono: '+DEFS[tool].name+' — UWAGA: za daleko od sieci dróg, automatyczna droga nie sięga. Dociągnij drogę ręcznie, inaczej budynek będzie stać bezczynnie!',true);
  return true;
}
function applyDemolish(x,y){
  var b=buildingAt(x,y);
  if(b){
    if(b.type==='warehouse'&&buildingsOf('warehouse').length<=1){ log('Ostatniego składu nie rozbierzesz.',true); return false; }
    S.buildings.splice(S.buildings.indexOf(b),1); _bldVersion++; terrainDirty=true;
    S.porters.forEach(function(p){ if(p.job&&(p.job.from===b||p.job.to===b)) dropJob(p); });
    S.soldiers.forEach(function(s){ if(s.home===b)s.home=null; });
    if(S.water>waterCap()){ S.water=waterCap(); log('Pojemność wody spadła — nadmiar przepadł.'); }
    if(S.selected&&S.selected.ref===b) S.selected=null;
    S.connDirty=true; sfx('demolish',x,y,1);
    log('Rozebrano: '+DEFS[b.type].name+'.');
    return true;
  }
  if(isRoad(x,y)){
    delete S.roads[x+','+y]; _roadVersion++; S.connDirty=true; terrainDirty=true;
    log('Droga usunięta.');
    return true;
  }
  var q=queuedAt(x,y);
  if(q){
    S.queue.splice(S.queue.indexOf(q),1);
    if(S.builder.job===q){ S.builder.job=null; S.builder.phase='idle'; S.builder.path=[]; }
    if(q.kind==='building'){ S.water=Math.min(waterCap(),S.water+DEFS[q.type].cost); S.stone+=(DEFS[q.type].stone||0); S.buildWaterNet=(S.buildWaterNet||0)-DEFS[q.type].cost; }
    log('Anulowano zamówienie (zwrot wody).');
    return true;
  }
  return false;
}
function paintRoadLine(x0,y0,x1,y1){
  /* interpolacja: szybkie przeciągnięcie nie zostawia dziur w drodze */
  var steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1), placed=0, before=S.queue.length;
  for(var i=0;i<=steps;i++){
    var x=Math.round(x0+(x1-x0)*i/steps), y=Math.round(y0+(y1-y0)*i/steps);
    if(dispatchCommand({type:'place',tool:'road',x:x,y:y})) placed++;
  }
  if(placed&&typeof pushUndo==='function')
    pushUndo('Droga: '+placed+' pól',S.queue.slice(before));
  return placed;
}
function snapshotState(){
  return JSON.stringify({
    tick:S.tick,t:S.t,scenario:S.scenario,mode:S.mode,goal:S.goal,priority:S.priority,water:S.water,food:S.food,stone:S.stone,spice:S.spice,noise:S.noise,morale:S.morale,
    roads:Object.keys(S.roads),
    buildings:S.buildings.map(function(b){return {type:b.type,x:b.x,y:b.y,ownerId:b.ownerId,raw:b.raw,refined:b.refined,barrels:b.barrels,crates:b.crates};}),
    porters:S.porters.map(function(p){return {x:p.x,y:p.y,phase:p.phase,cargo:p.cargo,ownerId:p.ownerId};}),
    commands:S.commandLog.length
  });
}

/* ---------- ekonomia i potrzeby ----------
   Poziomy logiki, każdy czytelny na pasku u góry:
   1) woda — picie i budowa; zero wody = odliczanie do końca,
   2) żywność — oranżeria -> skrzynie -> skład; głód obniża morale,
   3) morale — woda + żywność + bezpieczeństwo; wpływa na tempo pracy,
   4) łańcuch żaropyłu — pole -> huta -> skład (cel 100).     */
/* wczesny alarm wody niezależnie od przyczyny spadku: picie,
   budowa i ekspedycja mają ostrzegać od razu po przekroczeniu 30,
   a nie dopiero przy następnym ticku picia */
function checkWaterWarning(){
  if(S.water>=42) S.flags.waterWarn30=false;
  if(S.started&&S.water<30&&S.water>0&&!S.flags.waterWarn30){
    S.flags.waterWarn30=true;
    var windW=firstBuilding('wind');
    S.warnBanner={txt:'💧 Woda poniżej 30 — wieża rosy albo cysterna, zanim lenno wyschnie',
      at:windW?[windW.x+0.5,windW.y+0.5]:null,until:S.t+12};
    log('💧 Ostrzeżenie: wody zostało '+Math.round(S.water)+'. Postaw wieżę rosy albo cysternę, zanim lenno wyschnie.',true);
  }
  if(S.started&&S.water<=0) narrate('waterEmpty');
}
function updateEconomy(dt){
  S.buildings.forEach(function(b){
    if(!b.built) return;
    if(b.flash>0) b.flash-=dt;
    if(b.type==='wind'&&buildingConnected(b)){
      b.prodT-=dt*(1+(bldFx().prod||0));
      if(b.prodT<=0){ b.prodT=9; if(b.barrels<4){ b.barrels++; floatText(b.x+0.5,b.y-0.4,'beczka wody','#35d8c6'); } }
    }
    if(b.type==='greenhouse'&&buildingConnected(b)){
      b.prodT-=dt*(1+(bldFx().prod||0));
      if(b.prodT<=0){
        b.prodT=12;
        /* podlewanie gaśnie dopiero przy prawie pustym zbiorniku:
           dawny próg 8 domykał spiralę (mało wody = brak żywności
           = wolniejsza praca = jeszcze mniej wody) */
        if(b.crates<3&&S.water>2){ S.water-=1; b.crates++; floatText(b.x+0.5,b.y-0.4,'skrzynia kłosów','#e8c96a'); }
        else if(S.water<=2) floatText(b.x+0.5,b.y-0.4,'oranżeria czeka na wodę','#ffb59d');
      }
    }
    if(b.type==='quarry'&&buildingConnected(b)){
      b.prodT-=dt*(1+(bldFx().prod||0));
      if(b.prodT<=0){ b.prodT=16; if(b.blocks<2){ b.blocks++; floatText(b.x+0.5,b.y-0.4,'blok budulca','#d8c8ec'); } }
    }
    if(b.type==='bakery'){
      /* piekarnia bez kłosów nie stoi po cichu: po 25 s przestoju
         dziennik mówi wprost, co jest wąskim gardłem łańcucha */
      if(b.built&&buildingConnected(b)&&b.grain<1&&b.crates<=2){
        b.idleT=(b.idleT||0)+dt;
        if(b.idleT>25&&!b.idleWarned){
          b.idleWarned=true;
          var ghN=buildingsOf('greenhouse').length, bkN=buildingsOf('bakery').length;
          log('🌾 Piekarnia stoi bez kłosów od 25 s: '+ghN+' oranżerii nie wykarmi '+bkN+
            ' piekarni. Zbuduj oranżerię przy drodze albo rozbierz nadmiarową piekarnię.',true);
          hintFlash('🌾 Piekarnia bez kłosów — brakuje oranżerii do wykarmienia piekarni.');
        }
      } else { b.idleT=0; b.idleWarned=false; }
      /* łańcuch: 1 skrzynia kłosów -> 2 skrzynie żywności */
      if(b.grain>=1&&b.crates<=2&&buildingConnected(b)){
        b.procT+=dt*workFactor()*(1+(bldFx().prod||0));
        if(b.procT>=9){ b.procT=0; b.grain-=1; b.crates+=2; floatText(b.x+0.5,b.y-0.5,'świeży wypiek ×2','#e8ac5c'); }
      } else b.procT=0;
    }
    /* dym z kominów rodzi się w symulacji, nie w rysunku: wcześniej
       draw() dokładał cząstki co klatkę także w pauzie i menu,
       a tempo zależało od FPS telefonu */
    if(b.type==='bakery'&&buildingConnected(b)&&Math.random()<dt*0.7)
      puff(b.x+1.05,b.y+0.1,1,'rgba(238,230,220,0.75)',0.16);
    if(b.type==='house'&&Math.random()<dt*0.25)
      puff(b.x-0.05,b.y+0.15,1,'rgba(238,230,220,0.7)',0.14);
    if(b.type==='refinery'){
      if(b.raw>=5&&b.refined<15&&buildingConnected(b)){
        b.procT+=dt*workFactor()*(1+(bldFx().prod||0));
        if(Math.random()<dt*3) puff(b.x+1.2,b.y+0.2,1,'#cfb49a',0.35);
        if(b.procT>=7.5){ b.procT=0; b.raw-=5; b.refined+=5; floatText(b.x+0.5,b.y-0.5,'żaropył gotowy','#ff8f2e'); }
      } else b.procT=0;
    }
  });
  /* nowe budynki: stałe dopływy i leczenie wojska */
  var fx=bldFx();
  /* dodatki produkują do bufora budynku (maks. 2 paczki po 4);
     do zapasów trafiają dopiero na plecach tragarza (assignJobs) */
  S.buildings.forEach(function(b){
    if(!b.built) return;
    var d=DEFS[b.type]; if(!d||!d.fx) return;
    if(!buildingConnected(b)) return;
    if(!b.fxBuf) b.fxBuf={};
    ['water','food','stone'].forEach(function(kind){
      if(d.fx[kind]) b.fxBuf[kind]=Math.min(8,(b.fxBuf[kind]||0)+d.fx[kind]*dt);
    });
  });
  if(fx.heal) S.soldiers.forEach(function(so){ if(so.hp<so.maxhp) so.hp=Math.min(so.maxhp,so.hp+fx.heal*dt); });
  /* picie i żywność */
  S.drinkT+=dt;
  if(S.drinkT>=19){
    S.drinkT=0;
    S.water=Math.max(0,S.water-peopleCount()*(1-(bldFx().drinkSave||0)));
    if(S.water<18&&S.water>0){ log('Wody jest mało ('+Math.round(S.water)+'). Wieże rosy muszą nadążyć!',true); }
  }
  checkWaterWarning();
  S.eatT+=dt;
  if(S.eatT>=26){
    S.eatT=0;
    if(S.food>0) S.food=Math.max(0,S.food-peopleCount()*(1-(bldFx().eatSave||0)));
    if(S.food>0&&S.food<12&&!S.flags.foodLowWarned){
      S.flags.foodLowWarned=true;
      log('Jedzenia jest mało ('+Math.round(S.food)+'). Oranżeria musi nadążyć.',true);
    }
    if(S.food>=18) S.flags.foodLowWarned=false;
  }
  if(S.started&&S.food<=0&&!S.flags.hungerWarned){
    S.flags.hungerWarned=true;
    S.warnBanner={txt:'🍞 Głód — praca i wojsko zwalniają, ranni się nie leczą. Oranżeria i piekarnia przy drodze!',
      at:(function(){var gh=firstBuilding('greenhouse')||firstBuilding('bakery');
        return gh?[gh.x+0.5,gh.y+0.5]:null;})(),until:S.t+12};
    log('🍞 Głód: morale spada, praca i szkolenie zwalniają, wojsko maszeruje wolniej i ranni się nie leczą. Zbuduj oranżerię przy drodze!',true);
  }
  if(S.flags.hungerWarned&&S.food>=12){
    S.flags.hungerWarned=false;
    log('🍞 Żywność wraca do składów — głód ustępuje, morale i tempo pracy odbudują się.');
  }
  if(S.water<=0){ S.thirst-=dt; if(S.thirst<=0) endGame(false); }
  else S.thirst=45;
  /* morale dąży do poziomu wynikającego z potrzeb i bezpieczeństwa */
  S.moraleT-=dt;
  if(S.moraleT<=0){
    S.moraleT=1;
    var target=88;
    if(S.water<15) target-=28; else if(S.water<30) target-=10;
    if(S.food<=0) target-=34; else if(S.food<12) target-=14;
    if(S.t-S.lastHurtT<45) target-=16;              /* świeża strata boli */
    if(S.worm.state==='hunt') target-=10;
    target+=clamp((S.popularity-50)/4,-9,12);       /* popularność (Stronghold/Anno) */
    target+=(bldFx().morale||0); /* karczma, kaplica, teatr… */
    target=clamp(target,18,100);
    S.morale+=clamp(target-S.morale,-2.2,1.4);
  }
  /* odrodzenie tragarzy */
  for(var i=S.respawn.length-1;i>=0;i--){
    S.respawn[i]-=dt;
    if(S.respawn[i]<=0){
      S.respawn.splice(i,1);
      /* następca przychodzi zawsze: z chaty, a bez chaty ze składu —
         dawniej rozbiórka ostatniej chaty w trakcie odliczania
         kasowała następcę po cichu i lenno traciło tragarza na stałe */
      var h=firstBuilding('house')||firstBuilding('warehouse');
      if(h){ spawnPorter(h.x+0.5,h.y+2); log('Nowy tragarz dołączył do lenna.'); }
    }
  }
  /* zmiany łączności: budynek podłączony/odcięty drogą */
  S.connT-=dt;
  if(S.connT<=0){
    S.connT=0.6; ensureConn();
    S.buildings.forEach(function(b){
      if(b.type==='warehouse') return;
      var c=buildingConnected(b);
      if(b.connKnown===null){ b.connKnown=c; return; }
      if(c&&!b.connKnown){ b.connKnown=true; b.flash=1.2; log(DEFS[b.type].name+' podłączona do składu — tragarze mogą ruszać.'); pulse(b.x+0.5,b.y+0.5,'#82e28d'); }
      if(!c&&b.connKnown){ b.connKnown=false; log(DEFS[b.type].name+' odcięta od składu! Dociągnij drogę.',true); }
    });
  }
  S.jobT-=dt;
  if(S.jobT<=0){ S.jobT=0.35; assignJobs(); }
}

