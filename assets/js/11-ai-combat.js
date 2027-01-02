/* Żaropył — moduł JS 11/22: 11-ai-combat.js
   ryjowiec, banici, garnizon i wojsko, przeciwnik SI, mechaniki.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- ryjowiec (SI) ----------
   sleep -> stir (hałas >= 70, ostrzeżenie) -> hunt -> leave.
   Poluje na najbliższego tragarza na popielisku; skała go zatrzymuje. */
function wormSteer(w,tx,ty,maxSpeed,accel,dt){
  /* masa ryjowca: prędkość jest wektorem, zmiana ma limit przyspieszenia,
     więc bestia skręca łukiem i przestrzeliwuje cel, zamiast zawracać w miejscu */
  if(w.vx==null){ w.vx=0; w.vy=0; }
  var dx=tx-w.x, dy=ty-w.y, d=Math.sqrt(dx*dx+dy*dy)||0.001;
  var desVx=dx/d*maxSpeed, desVy=dy/d*maxSpeed;
  var dvx=desVx-w.vx, dvy=desVy-w.vy;
  var dvLen=Math.sqrt(dvx*dvx+dvy*dvy), maxDv=accel*dt;
  if(dvLen>maxDv){ dvx*=maxDv/dvLen; dvy*=maxDv/dvLen; }
  w.vx+=dvx; w.vy+=dvy;
  w.x+=w.vx*dt; w.y+=w.vy*dt;
  return Math.sqrt(w.vx*w.vx+w.vy*w.vy);
}
function wormTrail(w){
  var last=w.trail[0];
  if(!last||dist(w.x,w.y,last[0],last[1])>0.14){
    w.trail.unshift([w.x,w.y]);
    if(w.trail.length>90) w.trail.pop();
  }
}
function updateWorm(dt){
  var w=S.worm;
  /* jeden przebieg po tragarzach zamiast filter()+forEach co tick:
     potrzebny jest tylko pierwszy na popielisku, ich liczba i
     najbliższy cel polowania — bez tablicy alokowanej 60-180×/s */
  var sandCount=0, firstSand=null, huntTarget=null, huntDist=1e9;
  for(var spi=0;spi<S.porters.length;spi++){
    var spp=S.porters[spi];
    if(!isSand(Math.round(spp.x),Math.round(spp.y))) continue;
    sandCount++; if(!firstSand) firstSand=spp;
    var spd=dist(w.x,w.y,spp.x,spp.y);
    if(spd<huntDist){ huntDist=spd; huntTarget=spp; }
  }
  if(w.state==='sleep'||w.state==='stir'){
    /* progi zatrzaskujemy na poziomie osiągniętym przed zanikiem:
       dokładnie 70/85/100% nie może zniknąć w tym samym ticku,
       zanim gra zdąży pokazać drżenie, wstrzymać zbiór albo
       zapamiętać, że telegraf ma skończyć się polowaniem */
    S.noise=clamp(S.noise,0,100);
    var noisePeak=S.noise;
    S.noise=Math.max(0,S.noise-((sandCount?0.35:1.75)+(bldFx().noiseDecay||0)+((S.mods&&S.mods.wormCalm)||0))*dt);
    if(noisePeak>=55&&!S.flags.noiseWarn55){
      S.flags.noiseWarn55=true;
      log('◉ Hałas '+Math.round(noisePeak)+'% — ryjowiec nasłuchuje. Przy 70% popielisko zacznie drżeć, przy 100% zapoluje.',true);
    }
    if(S.noise<40) S.flags.noiseWarn55=false;
    if(!S.harvestPaused&&noisePeak>=85){
      S.harvestPaused=true;
      if(typeof retreatRawGatherers==='function') retreatRawGatherers();
      log('Za głośno na popielisku — zbieracze wracają na skałę, a zbiór stoi, aż hałas spadnie do 55%.',true);
    }
    if(S.harvestPaused&&S.noise<=55){ S.harvestPaused=false; log('Ciszej na popielisku. Zbieracze wracają po żaropył.'); }
    if(noisePeak>=100) w.huntPending=true;
    if(noisePeak>=70&&w.state==='sleep'){
      w.state='stir'; w.timer=0;
      var t0=firstSand||{x:20,y:8};
      /* ryjowiec budzi się pod popieliskiem PRZY zbieraczach (pierścień
         6-8 pól), nie na wschodniej krawędzi planszy 48x34 — inaczej
         polowanie kończyło się, zanim bestia doszła do ludzi */
      var spawnPt=null;
      for(var sa=0;sa<16&&!spawnPt;sa++){
        var ang=sa/16*Math.PI*2, rad=6+(sa%3);
        var sx2=Math.round(t0.x+Math.cos(ang)*rad), sy2=Math.round(t0.y+Math.sin(ang)*rad);
        if(inMap(sx2,sy2)&&isSand(sx2,sy2)) spawnPt=[sx2,sy2];
      }
      if(!spawnPt) spawnPt=[clamp(Math.round(t0.x)+7,1,GW-2),clamp(Math.round(t0.y),1,GH-2)];
      w.x=spawnPt[0]; w.y=spawnPt[1]; w.trail=[]; w.vx=0; w.vy=0;
      S.warnBanner={txt:'⚠ Popielisko drży — ryjowiec się budzi. Ucisz zbieraczy!',at:[w.x,w.y],until:S.t+10};
      S.lastAttack=[w.x,w.y];
      log('Popielisko drży… coś wielkiego się budzi. Zbieracze, uważajcie!',true);
      if(S.started&&!S.over&&(typeof fogExplored!=='function'||fogExplored(w.x,w.y))) alarmFocus(w.x,w.y);
    }
    if(w.state==='stir'){
      w.timer+=dt;
      var tt=firstSand;
      if(tt){ w.tx=tt.x; w.ty=tt.y; }
      var d0=dist(w.x,w.y,w.tx,w.ty);
      var stirSp=d0>2.2?wormSteer(w,w.tx,w.ty,0.55,0.7,dt):0;
      wormTrail(w);
      if(Math.random()<dt*(4+stirSp*10)) puff(w.x,w.y,1,'#e8c188',0.9);
      if(S.noise<45){ w.state='sleep'; w.huntPending=false; w.trail=[]; log('Drżenie ustało. Ryjowiec zasnął z powrotem.'); return; }
      /* telegraf: bestia nigdy nie poluje z zaskoczenia — minimum
         6 s drżenia popieliska, w tym czasie zbieracze stoją (85%)
         i można odwołać ich dzwonem albo poczekać na ciszę.
         Osiągnięte 100% zostaje zapamiętane: lekki spadek hałasu
         podczas telegrafu nie kasuje polowania, ale zejście
         poniżej 85% przed końcem drżenia daje graczowi ratunek. */
      if(w.timer>=6&&(S.noise>=100||(w.huntPending&&S.noise>=85))){
        w.state='hunt'; w.huntPending=false; w.timer=0; sfx('worm',w.x,w.y,1); sfx('alarm',w.x,w.y,0.8);
        log('RYJOWIEC! Zbieracze na popielisku są celem — uciekajcie na skałę!',true); narrate('wormHunt'); S.lastAttack=[w.x,w.y]; addTrauma(0.35); haptic([30,40,30]);
      }
    }
    return;
  }
  w.timer+=dt;
  var target=huntTarget,bd=huntDist;
  if(w.state==='hunt'&&target){ w.tx=target.x; w.ty=target.y; }
  if(w.state==='hunt'&&(!target||w.timer>34)){ w.state='leave'; log('Ryjowiec stracił trop i odchodzi pod popielisko.'); }
  if(w.state==='leave'){
    /* odchodzi ku najbliższej krawędzi popieliska, nie przez całą mapę */
    var dL=w.x+2, dR=GW+1-w.x, dU=w.y+2, dD=GH+1-w.y;
    if(dL<=dR&&dL<=dU&&dL<=dD){ w.tx=-2; w.ty=w.y; }
    else if(dR<=dU&&dR<=dD){ w.tx=GW+1; w.ty=w.y; }
    else if(dU<=dD){ w.tx=w.x; w.ty=-2; }
    else { w.tx=w.x; w.ty=GH+1; }
  }
  /* polowanie falami: rozpęd, ślizg i ponowny rozpęd jak wielkie zwierzę */
  var sp=w.state==='hunt'?1.22+0.38*Math.max(0,Math.sin(w.timer*1.15)):2.1;
  var wormSp=wormSteer(w,w.tx,w.ty,sp,w.state==='hunt'?1.05:1.5,dt);
  wormTrail(w);
  if(Math.random()<dt*(5+wormSp*9)) puff(w.x,w.y,2,'#e8c188',1.1);
  if(w.state==='hunt'&&target&&bd<0.65){
    dropJob(target);
    S.porters.splice(S.porters.indexOf(target),1);
    if(S.selected&&S.selected.ref===target) S.selected=null;
    S.stats.eaten++; S.lastHurtT=S.t;
    puff(target.x,target.y,16,'#ff8a5a',1.6);
    log('Ryjowiec pożarł tragarza! Domy przyślą następcę za chwilę.',true);
    S.respawn.push(16);
    S.noise=35; w.state='leave';
  }
  if(w.state==='leave'&&(w.x<-0.2||w.x>GW-0.8||w.y<-0.2||w.y>GH-0.8||w.timer>20)){ w.state='sleep'; w.trail=[]; w.vx=0; w.vy=0; if(S.noise>45)S.noise=45; }
}

/* ---------- banici i obrona (SI) ----------
   Banici z popielisk podchodzą do składu, kradną żaropył albo wodę
   i uciekają na wschód. Wieża rycerza strzela w zasięgu;
   ranny banita porzuca łup i ucieka. Najazd jest zapowiadany. */
/* Każdy najazd — z harmonogramu, rywala, dyrektora endless, bramy
   czy odmowy myta — ogłasza się tak samo: baner kryzysu prowadzi
   stuknięciem do składu (punkt obrony, zawsze odkryty), a kamera
   ataku zna miejsce banitów, gdy są w zasięgu wzroku. Dawniej
   najazdy spoza harmonogramu spawnowały się po cichu albo baner
   prowadził do miejsca poprzedniego ataku. Liczy też statystyki. */
function announceRaiders(spawned,txt){
  if(!spawned||!spawned.length) return;
  S.stats.raids++;
  var wh=firstBuilding('warehouse');
  var wx=wh?wh.x+0.5:9, wy=wh?wh.y+0.5:8;
  var lead=spawned[0];
  var seen=(typeof fogExplored!=='function'||fogExplored(lead.x,lead.y));
  S.warnBanner={txt:txt,at:[wx,wy],until:S.t+12};
  S.lastAttack=seen?[lead.x,lead.y]:[wx,wy];
  sfx('horn',wx,wy,0.9); haptic([25,35,25]);
}
function updateRaids(dt){
  if(S.over) return;
  /* harmonogram tylko przy włączonych najazdach, ale banici już
     obecni na planszy (rywal, zapis, dyrektor) zawsze się ruszają,
     a wieże strzelają — inaczej w trybie spokojnym z rywalem
     banita stał zamrożony w miejscu na zawsze, z banerem kryzysu */
  if(S.raidsOn&&!S.raidWarned&&S.t>=S.nextRaidT-12){
    S.raidWarned=true;
    var whWarn=firstBuilding('warehouse');
    var wx=whWarn?whWarn.x+0.5:9, wy=whWarn?whWarn.y+0.5:8;
    S.warnBanner={txt:'⚠ Banici zbliżają się do składów — przygotuj wieżę i wojsko',at:[wx,wy],until:S.t+12};
    S.lastAttack=[wx,wy];
    log('Zwiadowcy donoszą: banici z popielisk zbliżają się do składów!',true); sfx('horn',wx,wy,1);
  }
  if(S.raidsOn&&S.t>=S.nextRaidT){
    S.raidWarned=false; S.raidCount++;
    var count=clamp(1+Math.floor(S.spice/45)-(S.raidWeaken||0),1,
      3+(S.endless?Math.min(3,Math.floor(S.endless.stage/2)):0)); /* ♾ dalej = liczniejsze najazdy */
    S.raidWeaken=0;
    var spawned=[];
    for(var i=0;i<count;i++) spawned.push(spawnRaider(i));
    sfx('alarm',GW-3,8,1);
    announceRaiders(spawned,'⚠ BANICI ('+count+') idą po składy — przycisk ⚔ Do broni wysyła wojsko jednym stuknięciem');
    log('BANICI! Idą po składy'+(buildingsOf('tower').length?' — wieża do boju!':' — nie masz wieży rycerza!'),true); narrate('attack');
    S.nextRaidT=S.t+110+((S.mods&&S.mods.raidGap)||0);
  }
  /* wieże */
  buildingsOf('tower').forEach(function(tw){
    tw.coolT-=dt;
    if(tw.coolT>0) return;
    var cx=tw.x+0.5, cy=tw.y+0.5, best=null, bd=towerRange();
    S.raiders.forEach(function(r){
      if(r.state==='flee'&&!r.loot) return;
      var d=dist(cx,cy,r.x,r.y);
      if(d<bd){ bd=d; best=r; }
    });
    if(best){
      tw.coolT=1.1;
      launchProjectile(cx,cy,1.75,best,9.5,1,null); sfx('arrow',cx,cy,0.9);
    }
  });
  /* banici */
  for(var ri=S.raiders.length-1;ri>=0;ri--){
    var r=S.raiders[ri];
    if(r.flash>0) r.flash-=dt;
    /* granice lenna (Rise of Nations): wyniszczenie i morale (Total War) */
    if(r.state==='approach'&&inTerritory(r.x,r.y)){
      r.attrT=(r.attrT||0)+dt;
      if(r.attrT>=7){ r.attrT=0; log('Banita słabnie w granicach lenna — wyniszczenie robi swoje.'); hurtRaider(r,1,null); if(S.raiders.indexOf(r)<0) continue; }
    }
    if(r.state==='approach'&&r.hp<r.maxhp&&!r.broke){
      var nearSoldiers=0;
      for(var nsi=0;nsi<S.soldiers.length;nsi++)
        if(dist(S.soldiers[nsi].x,S.soldiers[nsi].y,r.x,r.y)<2.3) nearSoldiers++;
      if(nearSoldiers>=3){ r.broke=true; log('Morale banity pękło — otoczony przez wojsko, ucieka!'); raiderFlee(r); }
    }
    if(r.state==='approach'){
      if(followPath(r,dt,1.7*(inTerritory(r.x,r.y)?0.82:1)*(1-(bldFx().raiderSlow||0)))){
        var w=(r.targetWh&&S.buildings.indexOf(r.targetWh)>=0)?r.targetWh:firstBuilding('warehouse');
        if(w&&dist(r.x,r.y,w.x+0.5,w.y+0.5)<2.6){
          if(S.spice>=5){ S.spice-=5; r.loot='spice'; r.amount=5; }
          else if(S.water>=5){ var take=Math.min(10,S.water); S.water-=take; r.loot='water'; r.amount=take; }
          else if(S.food>0){ var takeF=Math.min(8,S.food); S.food-=takeF; r.loot='food'; r.amount=takeF; }
          S.stats.stolen+=r.amount; S.lastHurtT=S.t; S.lastAttack=[r.x,r.y];
          log(r.loot?('Banita ukradł '+({spice:'5 żaropyłu',water:'wodę',food:'żywność'}[r.loot])+' ze składu i ucieka!')
                    :'Banita nie znalazł w składzie nic do ukradzenia i ucieka!',true);
          raiderFlee(r);
        } else raiderFlee(r);
      }
    } else if(r.state==='flee'){
      if(followPath(r,dt,2.05*(inTerritory(r.x,r.y)?0.90:1)*(1-(bldFx().raiderSlow||0)))){
        if(r.x>=GW-1.2){
          S.raiders.splice(ri,1);
          if(r.loot) log('Banita uciekł z łupem na popieliska.',true);
        } else raiderFlee(r); /* ścieżka urwała się w środku mapy: wyznacz nową */
      }
    }
    /* bezpiecznik zaklinowania banity: narożnik między budynkami albo
       trasa przecięta nową budową nie mogą zostawić banity na zawsze
       w miejscu z banerem „BANICI W KOLONII”. Po 5 s bez ruchu
       przeliczamy trasę; druga porażka kończy najazd ucieczką,
       a uciekający bez drogi znika w popiele (łup wraca do składu). */
    if(S.raiders.indexOf(r)>=0){
      if((r.speedCur||0)<0.08) r.stuckT=(r.stuckT||0)+dt; else r.stuckT=0;
      if(r.stuckT>5){
        r.stuckT=0; r.repaths=(r.repaths||0)+1;
        if(r.repaths>=2){
          if(r.state==='approach'){ log('Banita zgubił drogę do składu i zawraca na popieliska.'); raiderFlee(r); r.repaths=0; }
          else {
            if(r.loot==='spice') S.spice+=r.amount;
            if(r.loot==='water') S.water=Math.min(waterCap(),S.water+r.amount);
            if(r.loot==='food') S.food=Math.min(foodCap(),S.food+r.amount);
            S.raiders.splice(S.raiders.indexOf(r),1);
            log('Banita zniknął w popiele bez drogi ucieczki'+(r.loot?' — łup wrócił do składu':'')+'.');
          }
        } else if(r.state==='approach'){
          var tw2=(r.targetWh&&S.buildings.indexOf(r.targetWh)>=0)?r.targetWh:firstBuilding('warehouse');
          var rp=tw2?bfs(r.x,r.y,anyWalk,function(x,yy){
            return adjacentTiles(tw2.x,tw2.y).some(function(t){return t[0]===x&&t[1]===yy;});
          }):null;
          if(rp&&rp.length>1) setPath(r,rp); else raiderFlee(r);
        } else raiderFlee(r);
      }
    }
  }
}
var ARROW_G=8.5; /* grawitacja strzały w kaflach/s² */
function launchProjectile(x,y,z,target,speed,dmg,from){
  /* balistyka: łucznik wyprzedza cel o jego prędkość, strzała leci
     łukiem pod grawitacją i może chybić, gdy cel zmieni kierunek */
  var dx=target.x-x, dy=target.y-y, d=Math.sqrt(dx*dx+dy*dy)||0.1;
  var T=clamp(d/speed,0.18,0.95);
  var aimX=target.x+(target.vx||0)*T*0.92;
  var aimY=target.y+(target.vy||0)*T*0.92;
  S.projectiles.push({x:x,y:y,z:z,
    vx:(aimX-x)/T, vy:(aimY-y)/T,
    vz:(0.55-z)/T+0.5*ARROW_G*T,
    t:0,T:T,tx:target,dmg:dmg||1,from:from||null});
}
function updateProjectiles(dt){
  for(var pi=S.projectiles.length-1;pi>=0;pi--){
    var pr=S.projectiles[pi];
    pr.t+=dt;
    pr.vz-=ARROW_G*dt;
    pr.x+=pr.vx*dt; pr.y+=pr.vy*dt; pr.z+=pr.vz*dt;
    if(pr.t>=pr.T||pr.z<=0.04){
      S.projectiles.splice(pi,1);
      var tgt=pr.tx;
      if(tgt&&S.raiders.indexOf(tgt)>=0&&dist(pr.x,pr.y,tgt.x,tgt.y)<0.62){
        var vl=Math.sqrt(pr.vx*pr.vx+pr.vy*pr.vy)||1;
        tgt.kx=(tgt.kx||0)+pr.vx/vl*1.5;  /* odrzut od impetu strzały */
        tgt.ky=(tgt.ky||0)+pr.vy/vl*1.5;
        hurtRaider(tgt,pr.dmg||1,pr.from||null);
      } else {
        puff(pr.x,pr.y,3,'rgba(216,186,146,0.7)',0.5); /* strzała w ziemię */
      }
    }
  }
}
function spawnRaider(i){
  /* cel: losowy skład (wschodni skład też wymaga obrony), spawn:
     pierścień popieliska 9-12 pól od celu, z prawdziwą trasą BFS —
     banici nie idą już 23 s przez pustą wschodnią połowę planszy */
  var whs=buildingsOf('warehouse');
  var w=whs.length?whs[Math.floor(simRandom()*whs.length)]:null;
  var cx=w?w.x+0.5:9, cy=w?w.y+0.5:8;
  var best=null;
  /* każdy banita z najazdu startuje z innego miejsca pierścienia:
     dawniej wszyscy wybierali ten sam pierwszy kandydat i najazd
     wyglądał jak jedna postać, aż separacja ich rozsunęła */
  var ang0=[0,0.6,-0.6,1.1,-1.1,1.5][(i||0)%6]; /* rozrzut w łuku wschodnim, nie za plecami kolonii */
  for(var a=0;a<24&&!best;a++){
    /* kandydaci zostają w łuku wschodnim: obrót o pełne koło przy
       odrzuconym polu stawiał banitę za plecami kolonii (zachód) */
    var ang=clamp(ang0+((a%5)-2)*0.28+simRandom()*0.15,-1.55,1.55),
        rad=9+((a+(i||0))%4);
    var sx=Math.round(cx+Math.cos(ang)*rad), sy=Math.round(cy+Math.sin(ang)*rad*0.8);
    if(!inMap(sx,sy)||buildingAt(sx,sy)) continue;
    var crowded=false;
    for(var ci=0;ci<S.raiders.length;ci++)
      if(dist(S.raiders[ci].x,S.raiders[ci].y,sx,sy)<1.6){ crowded=true; break; }
    if(crowded) continue;
    if(w){
      var path=bfs(sx,sy,anyWalk,function(x,yy){
        return adjacentTiles(w.x,w.y).some(function(t){return t[0]===x&&t[1]===yy;});
      });
      if(path&&path.length>=6) best={x:sx,y:sy,path:path};
    } else best={x:sx,y:sy,path:null};
  }
  if(!best) best={x:GW-1,y:clamp(7+i,1,GH-2),path:null};
  var _rhp=3+(S.endless&&S.endless.stage>=3?1:0)+(S.endless&&S.endless.stage>=6?1:0);
  var r={x:best.x,y:best.y,path:[],state:'approach',hp:_rhp,maxhp:_rhp,loot:null,amount:0,
    bob:simRandom()*6,dir:-1,flash:0,ownerId:1,name:'Banita Seweryna',targetWh:w};
  if(best.path) setPath(r,best.path);
  else if(w){
    var p2=bfs(r.x,r.y,anyWalk,function(x,yy){
      return adjacentTiles(w.x,w.y).some(function(t){return t[0]===x&&t[1]===yy;});
    });
    if(p2) setPath(r,p2);
  }
  S.raiders.push(r);
  return r;
}
function raiderFlee(r){
  r.state='flee';
  var path=bfs(r.x,r.y,anyWalk,function(x,y){ return x>=GW-1; });
  if(path&&path.length>1) setPath(r,path);
  else if(Math.round(r.x)>=GW-1) r.path=[[GW+1,r.y]]; /* już na krawędzi: wychodzi z mapy */
  else r.path=[[GW-1,clamp(Math.round(r.y),0,GH-1)],[GW+1,clamp(Math.round(r.y),0,GH-1)]];
}
function hurtRaider(r,dmg,killer){
  if(S.raiders.indexOf(r)<0) return false;
  r.hp-=dmg; r.flash=0.25; sfx('sword',r.x,r.y,0.95);
  if(killer){ /* odrzut od ciosu w zwarciu */
    var kdx=r.x-killer.x, kdy=r.y-killer.y, kd=Math.sqrt(kdx*kdx+kdy*kdy)||1;
    r.kx=(r.kx||0)+kdx/kd*1.7; r.ky=(r.ky||0)+kdy/kd*1.7;
  }
  puff(r.x,r.y,4,'#ffb59d',0.8);
  if(r.hp<=0){
    if(r.loot==='spice'){ S.spice+=r.amount; }
    if(r.loot==='water'){ S.water=Math.min(waterCap(),S.water+r.amount); }
    if(r.loot==='food'){ S.food=Math.min(foodCap(),S.food+r.amount); }
    S.stats.raidersStopped++;
    if(killer&&killer.hero) heroXP(2);
    log((killer?killer.name+' powalił banitę':'Banita powalony')+(r.loot?' i odzyskał łup':'')+'.');
    if(killer&&killer.kills!=null){
      killer.kills++;
      if(killer.kills===2){ killer.maxhp+=2; killer.hp=Math.min(killer.maxhp,killer.hp+2); log(killer.name+' zostaje weteranem garnizonu (+2 zdrowia).'); }
      if(killer.kills===4){ killer.dmgBonus=(killer.dmgBonus||0)+1; log(killer.name+' zostaje czempionem Tharune (+1 obrażeń)!'); }
    }
    S.raiders.splice(S.raiders.indexOf(r),1);
    if(S.spice>=S.goal) endGame(true);
    return true;
  } else if(r.state==='approach'&&r.hp<=1){
    log('Ranny banita zawraca na popieliska!');
    raiderFlee(r);
  }
  return false;
}

/* ---------- garnizon i wojsko ----------
   Koszary przy drodze szkolą do 3 żołnierzy na koszary; typ rekruta
   (rycerz / włócznik / łucznik) wybiera gracz. Sterowanie jak w RTS:
   wybór pojedynczy i grupowy, marsz w szyku, natarcie, patrol,
   trzymanie pozycji, atak na cel, odwrót i leczenie przy składzie,
   postawy bojowe oraz rozkaz dla całego garnizonu. */
function spawnSoldier(home,type){
  type=UNIT_TYPES[type]?type:'knight';
  var def=UNIT_TYPES[type];
  var ent=entranceTile(home);
  var sx=ent?ent[0]:home.x+0.5, sy=ent?ent[1]:home.y+2;
  S.nameSeq=(S.nameSeq||0)+1;
  var hpBonus=0;
  var s={name:SOLDIER_NAMES[(S.nameSeq-1)%SOLDIER_NAMES.length],type:type,
         x:sx,y:sy,path:[],hp:def.hp+hpBonus,maxhp:def.hp+hpBonus,home:home,state:'guard',cool:0,hitCool:0,
         bob:simRandom()*6,dir:1,ownerId:0,flash:0,order:null,anchor:null,stance:'defensive',
         patrolIdx:0,repathT:0,kills:0,dmgBonus:0,healT:0};
  S.soldiers.push(s);
  return s;
}
function soldierRank(s){ return s.kills>=4?'czempion':(s.kills>=2?'weteran':'rekrut'); }
function nearestFreeTile(tx,ty){
  tx=clamp(Math.round(tx),0,GW-1); ty=clamp(Math.round(ty),0,GH-1);
  if(!buildingAt(tx,ty)) return [tx,ty];
  for(var r=1;r<5;r++)
    for(var dy=-r;dy<=r;dy++) for(var dx=-r;dx<=r;dx++){
      var nx=tx+dx, ny=ty+dy;
      if(inMap(nx,ny)&&!buildingAt(nx,ny)) return [nx,ny];
    }
  return [tx,ty];
}
function soldierGoTo(s,tx,ty){
  var t=nearestFreeTile(tx,ty);
  var path=bfs(s.x,s.y,anyWalk,function(x,y){return x===t[0]&&y===t[1];});
  if(path){ setPath(s,path); return true; }
  /* cel odcięty budynkami (np. stuknięcie w mgłę za pierścieniem
     domów): idź najbliżej, jak się da, zamiast pchać się w mur
     w nieskończoność po prostej przez budynki */
  var near=bfs(s.x,s.y,anyWalk,function(x,y){return dist(x,y,tx,ty)<=2.2;});
  if(near&&near.length>1){ setPath(s,near); return true; }
  s.path=[]; return false;
}
function formationOffsets(n,formation){
  var offs=[],i;
  if(formation==='wedge'){
    var row=0,col=0;
    for(i=0;i<n;i++){
      offs.push([(col-row/2)*0.85,row*0.8]);
      col++; if(col>row){ row++; col=0; }
    }
  } else if(formation==='circle'){
    for(i=0;i<n;i++){
      var a=i/Math.max(1,n)*Math.PI*2, r=n<=4?0.55:0.95;
      offs.push([Math.cos(a)*r,Math.sin(a)*r]);
    }
  } else { /* linia: szeregi po 4 */
    for(i=0;i<n;i++) offs.push([((i%4)-Math.min(3,n-1)/2)*0.85,Math.floor(i/4)*0.8]);
  }
  return offs;
}
function orderSoldiers(list,kind,x,y,x2,y2){
  list=list.filter(function(s){return S.soldiers.indexOf(s)>=0;});
  if(!list.length) return false;
  if(!orderSoldiers._keepQueue) list.forEach(function(s){ s.orderQueue=[]; });
  var offs=formationOffsets(list.length,S.formation);
  list.forEach(function(s,i){
    s.path=[]; s.repathT=0;
    if(kind==='move'||kind==='attackmove'){
      var tx=clamp(x+offs[i][0],0,GW-1), ty=clamp(y+offs[i][1],0,GH-1);
      s.order={kind:kind,x:tx,y:ty}; s.anchor=[tx,ty];
    } else if(kind==='patrol'){
      s.order={kind:'patrol',x:clamp(x+offs[i][0]*0.5,0,GW-1),y:clamp(y+offs[i][1]*0.5,0,GH-1),
               x2:clamp(x2+offs[i][0]*0.5,0,GW-1),y2:clamp(y2+offs[i][1]*0.5,0,GH-1),leg:0};
      s.anchor=[s.order.x,s.order.y];
    } else if(kind==='hold'||kind==='stop'){
      s.order={kind:'hold',x:s.x,y:s.y}; s.anchor=[s.x,s.y];
    } else if(kind==='retreat'){
      var w=nearestWarehouse(s.x,s.y);
      var rx=w?w.x+0.5+offs[i][0]:8, ry=w?w.y+2.6+offs[i][1]:10;
      s.order={kind:'retreat',x:rx,y:ry}; s.anchor=[rx,ry];
    }
  });
  if(x!=null) pulse(x,y,kind==='attackmove'?'#ff8f2e':'#35d8c6');
  sfx('horn',x!=null?x:8,y!=null?y:8,0.55);
  return true;
}
function selectSoldiers(list,additive){
  list=list.filter(function(s){return S.soldiers.indexOf(s)>=0;});
  if(list.length&&S.tool&&typeof setTool==='function') setTool(null); /* pasek rozkazów nad mapą */
  if(additive){
    list.forEach(function(s){ if(S.selSoldiers.indexOf(s)<0) S.selSoldiers.push(s); });
  } else S.selSoldiers=list.slice();
  if(S.selSoldiers.length===1){
    var s=S.selSoldiers[0];
    S.selected={kind:'soldier',ref:s,name:s.hero?('★ Ser Radomir — kasztelan (poziom '+s.level+')'):(UNIT_TYPES[s.type].name+' '+s.name),body:soldierStatus(s)};
  } else if(S.selSoldiers.length>1){
    S.selected={kind:'squad',ref:S.selSoldiers[0],name:'Oddział: '+S.selSoldiers.length+' żołnierzy',body:squadStatus()};
  }
  refreshArmyButtons();
}
function soldierStatus(s){
  var def=UNIT_TYPES[s.type];
  if(s.hero) return 'Bohater lenna, poziom '+s.level+' (doświadczenie: '+s.xp+'). Zdrowie: '+Math.ceil(s.hp)+'/'+s.maxhp+
    ' · obrażenia: '+(def.dmg+(s.dmgBonus||0))+'. Aura: wojsko w pobliżu szybciej maszeruje i częściej blokuje ciosy. '+
    'Rozkazy: Idź · Atakuj · Trzymaj (pasek nad mapą). Przy składzie ranni leczą się sami.';
  var ord=s.order?({move:'idzie na wskazane miejsce',attackmove:'atakuje po drodze',patrol:'patrol między punktami',
    hold:'trzyma pozycję',retreat:'wraca bronić składu',attack:'ściga wskazanego banitę'}[s.order.kind]||s.order.kind)
    :({guard:'warta przy składzie',patrol:'patrol garnizonu',attack:'polowanie na banitów',rally:'zbiórka'}[S.militaryMode]||S.militaryMode);
  return def.name+' '+s.name+' ('+soldierRank(s)+', zabójstw: '+s.kills+'). Zdrowie: '+Math.ceil(s.hp)+'/'+s.maxhp+
    ' · obrażenia: '+(def.dmg+(s.dmgBonus||0))+' · zasięg: '+(s.type==='archer'?'daleki (łuk)':(s.type==='spearman'?'włócznia':'wręcz'))+
    '. Rozkaz: '+ord+'. Postawa: '+({aggressive:'agresywna',defensive:'obronna',hold:'trzyma pozycję'}[s.stance]||s.stance)+
    '. Rozkazy: Idź · Atakuj · Trzymaj (pasek nad mapą).';
}
function squadStatus(){
  var counts={knight:0,spearman:0,archer:0,hero:0},hp=0,max=0;
  S.selSoldiers.forEach(function(s){ counts[s.type]++; hp+=s.hp; max+=s.maxhp; });
  return (counts.hero?'★ kasztelan · ':'')+'Rycerze: '+counts.knight+' · włócznicy: '+counts.spearman+' · łucznicy: '+counts.archer+
    '. Zdrowie oddziału: '+Math.ceil(hp)+'/'+max+'. Trzy rozkazy nad mapą: Idź (M) · Atakuj (N) · Trzymaj (H).';
}
/* limit wojska: 3 żołnierzy na koszary. Gdy limit blokuje
   specjalistę świata (cel misji albo wybrany typ rekruta), gra
   mówi to wprost i prowadzi do kolejnych koszar, zamiast po
   cichu nie szkolić (blokada misji 11-20 bez wyjaśnienia). */
function armyLimitInfo(){
  var barracks=buildingsOf('barracks').length;
  var queued=S.queue.filter(function(q){
    return q.kind==='building'&&q.type==='barracks';}).length;
  var count=S.soldiers.filter(function(x){return !x.hero;}).length;
  var cap=barracks*3;
  return {barracks:barracks,queued:queued,count:count,cap:cap,
    full:barracks>0&&count>=cap};
}
function specialistBlocked(){
  var info=armyLimitInfo();
  if(!info.full) return null;
  var basic=['knight','spearman','archer'];
  if(basic.indexOf(S.trainType)<0)
    return {info:info,type:S.trainType};
  if(S.mission&&typeof missionById==='function'){
    var m=missionById(S.mission);
    if(m) for(var i=0;i<m.obj.length;i++){
      var parts=objParts(m.obj[i]);
      if(parts.kind==='unit'&&objState(m,'m'+i,parts)!=='done')
        return {info:info,type:parts.type};
    }
  }
  return null;
}
function armyLimitWarningTxt(blocked){
  var def=UNIT_TYPES[blocked.type]||UNIT_TYPES.knight;
  return '⚠ Limit wojska '+blocked.info.count+'/'+blocked.info.cap+
    ' — '+def.name+' nie ruszy ze szkoleniem. Zbuduj kolejne koszary (+3 miejsca)'+
    (blocked.info.queued?' (koszary już w kolejce budowy)':'')+'.';
}
function warnArmyLimitIfFull(){
  var blocked=specialistBlocked();
  if(!blocked) return false;
  hintFlash(armyLimitWarningTxt(blocked));
  return true;
}
function updateMilitary(dt){
  var _blocked=specialistBlocked();
  if(_blocked&&!S.flags.armyFullWarned){
    S.flags.armyFullWarned=true;
    log(armyLimitWarningTxt(_blocked),true);
    hintFlash(armyLimitWarningTxt(_blocked));
  } else if(!_blocked) S.flags.armyFullWarned=false;
  /* szkolenie: typ wybiera gracz, koszt tylko w żywności;
     sieroty po rozebranych koszarach adoptują nowe, limit liczony globalnie */
  var barracks=buildingsOf('barracks');
  barracks.forEach(function(bk){
    S.soldiers.forEach(function(s){
      if(!s.home&&!s.hero&&S.soldiers.filter(function(x){return x.home===bk;}).length<3) s.home=bk;
    });
  });
  barracks.forEach(function(bk){
    var mine=S.soldiers.filter(function(s){return s.home===bk;}).length;
    if(mine>=3||S.soldiers.filter(function(x){return !x.hero;}).length>=barracks.length*3||!buildingConnected(bk)) return;
    bk.trainT-=dt*(1+(bldFx().train||0))*(S.food<=0?0.72:1);
    if(bk.trainT<=0){
      var def=UNIT_TYPES[S.trainType]||UNIT_TYPES.knight;
      if(S.food>=def.cost){
        S.food-=def.cost; bk.trainT=16;
        S.recruitFoodNet=(S.recruitFoodNet||0)+def.cost;
        var ns=spawnSoldier(bk,S.trainType);
        if(bk.rally) orderSoldiers([ns],'move',bk.rally[0],bk.rally[1]);
        log(def.name+' '+ns.name+' ukończył szkolenie w koszarach ('+(mine+1)+'/3).');
      } else bk.trainT=4;
    }
  });
  var warehouse=firstBuilding('warehouse');
  var rally=warehouse?[warehouse.x+0.5,warehouse.y+2.6]:[8,10];
  var patrolPts=[[14,9],[11,7],[10,10],[12,9]];
  var hungerMul=(S.food<=0?0.72:1);
  for(var i=S.soldiers.length-1;i>=0;i--){
    var s=S.soldiers[i], def2=UNIT_TYPES[s.type];
    if(s.flash>0)s.flash-=dt;
    if(s.cool>0)s.cool-=dt;
    if(s.hitCool>0)s.hitCool-=dt;
    s.repathT-=dt;
    /* leczenie przy składzie/koszarach, gdy nie walczy */
    var nearHome=(warehouse&&dist(s.x,s.y,warehouse.x+0.5,warehouse.y+0.5)<3.2)||
      (s.home&&dist(s.x,s.y,s.home.x+0.5,s.home.y+0.5)<3.2);
    if(nearHome&&s.hp<s.maxhp&&S.food>0){
      s.healT+=dt;
      if(s.healT>=2.5){ s.healT=0; s.hp=Math.min(s.maxhp,s.hp+1); puff(s.x,s.y,2,'#82e28d',0.4); }
    }
    /* zasięg wykrywania wroga: rozkaz + postawa */
    var aggro;
    if(s.order&&s.order.kind==='attack') aggro=99;
    else if(s.order&&s.order.kind==='attackmove') aggro=7;
    else if(s.order&&(s.order.kind==='move'||s.order.kind==='retreat')) aggro=def2.range+0.4;
    else if(s.order&&s.order.kind==='hold') aggro=def2.range+0.35;
    else aggro=5.5; /* warta przy składzie broni okolicy */
    var foe=null,fd=aggro;
    if(s.order&&s.order.kind==='attack'&&s.order.target&&S.raiders.indexOf(s.order.target)>=0){
      foe=s.order.target; fd=dist(s.x,s.y,foe.x,foe.y);
    } else {
      if(s.order&&s.order.kind==='attack') s.order=null; /* cel już padł */
      S.raiders.forEach(function(r){ var d=dist(s.x,s.y,r.x,r.y); if(d<fd){fd=d;foe=r;} });
    }
    if(foe){
      s.state='fight';
      s.dir=(foe.x-foe.y)>(s.x-s.y)?1:-1;
      if(fd>def2.range){
        if(s.stance==='hold'||(s.order&&s.order.kind==='hold')){
          s.path=[]; settleUnit(s,dt); /* pozycja: hamuje i czeka, nie zamarza */
        } else {
          if(s.repathT<=0){ s.repathT=0.7; soldierGoTo(s,foe.x,foe.y); }
          followPath(s,dt,def2.speed*1.12*hungerMul*(nearHero(s)?1.10:1)*(1+(bldFx().soldier||0)));
          if(isSand(Math.round(s.x),Math.round(s.y))) S.noise=Math.min(100,S.noise+0.30*S.noiseMul*dt);
        }
      } else {
        s.path=[]; settleUnit(s,dt);
        if(s.cool<=0){
          s.cool=def2.cool/(S.food<=0?0.85:1); s.attackT=0.34;
          if(s.type==='archer'){
            launchProjectile(s.x,s.y,0.9,foe,8.5,def2.dmg+(s.dmgBonus||0),s);
            sfx('arrow',s.x,s.y,0.9);
          } else {
            puff(foe.x,foe.y,3,'#e8ecf2',0.7);
            hurtRaider(foe,def2.dmg+(s.dmgBonus||0),s);
          }
        }
        /* banita oddaje tylko w zwarciu */
        if(foe&&S.raiders.indexOf(foe)>=0&&fd<1.05&&s.hitCool<=0){
          s.hitCool=1.25;
          /* osłona terenu (Company of Heroes) i aura bohatera (Warcraft III) */
          var blockChance=(soldierInCover(s)?0.40:0)+(nearHero(s)&&!s.hero?0.25:0);
          if(blockChance>0&&simRandom()<blockChance){
            sfx('shield',s.x,s.y,0.95); puff(s.x,s.y,3,'#e8ecf2',0.6);
            s.kx=(s.kx||0)+(s.x-foe.x)*0.7; s.ky=(s.ky||0)+(s.y-foe.y)*0.7;
          } else {
          s.hp-=1; s.flash=0.25; sfx('shield',s.x,s.y,0.95);
          var hdx=s.x-foe.x, hdy=s.y-foe.y, hd=Math.sqrt(hdx*hdx+hdy*hdy)||1;
          s.kx=(s.kx||0)+hdx/hd*1.4; s.ky=(s.ky||0)+hdy/hd*1.4;
          if(s.hp<=0){
            puff(s.x,s.y,12,'#c9ccd2',1.2);
            if(s.hero){ S.heroRespawn=30; S.heroLevel=s.level; S.heroXp=s.xp;
              log('★ Ser Radomir poległ! Kronika wstrzymuje oddech — kasztelan wróci przy składzie za 30 s.',true); }
            else log(def2.name+' '+s.name+' poległ w obronie lenna. Koszary wyszkolą następcę.',true);
            S.lastHurtT=S.t;
            S.selSoldiers=S.selSoldiers.filter(function(x){return x!==s;});
            if(S.selected&&S.selected.ref===s)S.selected=null;
            S.soldiers.splice(i,1);
            continue;
          }
          }
        }
      }
      continue;
    }
    /* brak wroga: wykonaj rozkaz */
    var dest=null;
    if(s.order){
      if(s.order.kind==='patrol'){
        dest=s.order.leg===0?[s.order.x2,s.order.y2]:[s.order.x,s.order.y];
      } else dest=[s.order.x,s.order.y];
      s.state=s.order.kind;
    } else if(S.militaryMode==='patrol'){ dest=patrolPts[s.patrolIdx%patrolPts.length]; s.state='patrol'; }
    else if(S.militaryMode==='attack'){ dest=[14,9]; s.state='attack'; }
    else { dest=[rally[0]+((i%3)-1)*1.1,rally[1]+Math.floor(i/3)*0.9]; s.state=S.militaryMode; }
    if(dest&&dist(s.x,s.y,dest[0],dest[1])>0.55&&!(s.order&&s.order.arrived&&!s.path.length)){
      if(!s.path.length&&s.repathT<=0){ s.repathT=1.2; soldierGoTo(s,dest[0],dest[1]); }
      /* bezpiecznik zaklinowania żołnierza (jak u tragarzy): 5 s bez
         ruchu mimo trasy = przelicz drogę, druga porażka = trzymaj
         pozycję tu, gdzie stoi, zamiast pchać się w mur bez końca */
      if(s.path.length&&(s.speedCur||0)<0.08) s.stuckT=(s.stuckT||0)+dt; else s.stuckT=0;
      if(s.stuckT>5){
        s.stuckT=0; s.repaths=(s.repaths||0)+1;
        if(s.repaths>=2||!soldierGoTo(s,dest[0],dest[1])){
          s.repaths=0; s.path=[];
          if(s.order&&(s.order.kind==='move'||s.order.kind==='attackmove'||s.order.kind==='retreat')){
            s.order={kind:'hold',x:s.x,y:s.y}; s.anchor=[s.x,s.y];
            log((s.hero?'★ Kasztelan':def2.name+' '+s.name)+' nie ma drogi do celu — trzyma pozycję tutaj.',true);
          }
        }
      }
      if(followPath(s,dt,def2.speed*hungerMul*(nearHero(s)?1.10:1)*(1+(bldFx().soldier||0)))){
        s.repaths=0;
        if(s.order&&(s.order.kind==='move'||s.order.kind==='attackmove'||s.order.kind==='retreat')&&
           dist(s.x,s.y,dest[0],dest[1])>1.5)
          log((s.hero?'★ Kasztelan':def2.name+' '+s.name)+' nie ma drogi do celu — trzyma pozycję tutaj.',true);
        if(s.order&&s.order.kind==='patrol') s.order.leg=s.order.leg===0?1:0;
        else if(s.order&&(s.order.kind==='move'||s.order.kind==='retreat')){ if(s.orderQueue&&s.orderQueue.length){ var nq=s.orderQueue.shift(); s.order={kind:'move',x:nq[0],y:nq[1]}; s.anchor=[nq[0],nq[1]]; s.path=[]; s.repathT=0; } else s.order={kind:'hold',x:s.x,y:s.y}; }
        else if(s.order&&s.order.kind==='attackmove'){ s.order.arrived=true; }
        else if(!s.order&&S.militaryMode==='patrol') s.patrolIdx++;
      }
      if(isSand(Math.round(s.x),Math.round(s.y))) S.noise=Math.min(100,S.noise+0.22*S.noiseMul*dt);
    } else {
      s.path=[];
      if(s.order&&s.order.kind==='patrol'&&s.repathT<=0){ s.order.leg=s.order.leg===0?1:0; s.repathT=1.6; }
      else if(s.order&&(s.order.kind==='move'||s.order.kind==='retreat')){ if(s.orderQueue&&s.orderQueue.length){ var nq2=s.orderQueue.shift(); s.order={kind:'move',x:nq2[0],y:nq2[1]}; s.anchor=[nq2[0],nq2[1]]; s.path=[]; s.repathT=0; } else { if(dist(s.x,s.y,s.order.x,s.order.y)>1.5) log((s.hero?'★ Kasztelan':def2.name+' '+s.name)+' nie ma drogi do celu — trzyma pozycję tutaj.',true); s.order={kind:'hold',x:s.x,y:s.y}; } }
      else if(!s.order&&S.militaryMode==='patrol'&&s.repathT<=0){ s.patrolIdx++; s.repathT=2.5; }
      settleUnit(s,dt);
    }
  }
  S.selSoldiers=S.selSoldiers.filter(function(s){return S.soldiers.indexOf(s)>=0;});
}
function setMilitaryMode(mode){
  S.militaryMode=mode;
  S.soldiers.forEach(function(s){ s.order=null; s.path=[]; s.repathT=0; });
  log('Rozkaz garnizonu: '+({guard:'warta przy składzie',patrol:'patrol wschodniej drogi',
    attack:'polowanie na banitów',rally:'zbiórka przy składzie'}[mode]||mode)+'.');
}
function refreshArmyButtons(){
  document.querySelectorAll('#trainBtns button').forEach(function(b){
    b.classList.toggle('on',b.dataset.train===S.trainType);
  });
    var stances=S.selSoldiers.map(function(s){return s.stance;});
    document.querySelectorAll('#orderBtns button').forEach(function(b){
    b.classList.toggle('on',S.pendingOrder===b.dataset.order);
  });
  if(typeof refreshOrderBar==='function') refreshOrderBar();
}

/* ---------- przeciwnik: adaptacyjna SI / gracz 2 (hot-seat) ----------
   Rywal-lennik ściga się o tę samą daninę. SI obserwuje styl gracza
   (ekspansja / obrona / gospodarka / rush), szacuje skill z tempa
   daniny i skaluje trudność: słabszy gracz dostaje oddech, mocny —
   presję. Pamięć stylu (PLAYER_PROFILE) przechodzi między grami sesji.
   W hot-seat te same akcje wykonuje gracz 2 (playerId=1). */
function classifyStyle(){
  var m=S.metrics;
  if(m.firstSpiceT!=null&&m.firstSpiceT<80) return 'rush na daninę';
  if(m.towers>=2&&m.towers>=m.economy) return 'obronny';
  if(m.economy>=3) return 'gospodarczy';
  if(m.roads>26||m.builds>=7) return 'ekspansywny';
  return 'zrównoważony';
}
function rivalTributeCost(){ return 25+15*Math.min(4,S.rival.tributeUses||0); }
function rivalAction(kind,byAI){
  var r=S.rival, cost={raid:40,stir:30,tribute:rivalTributeCost(),feast:20}[kind];
  if(S.opponent==='none'||S.over||r.influence<cost) return false;
  /* danina z przycisku nie omija ekonomii w kółko: cooldown 45 s
     i rosnący koszt każdego kolejnego użycia */
  if(kind==='tribute'&&((r.tributeCd||0)>0||(r.convoyT||0)>0)) return false;
  /* spokojny rozwój znaczy „bez banitów” także dla rywala: akcja
     nie kosztuje wpływu, a gracz 2 dostaje powód w dzienniku */
  if(kind==='raid'&&!S.raidsOn){
    if(!byAI) log('Spokojny rozwój: banici nie przychodzą w tym trybie — najazd rywala niedostępny.',true);
    return false;
  }
  r.influence-=cost;
  var who=byAI?'Rywal':'Gracz 2';
  if(kind==='raid'){
    var n=S.spice>=30?2:1, spawnedR=[];
    for(var i=0;i<n;i++) spawnedR.push(spawnRaider(i));
    announceRaiders(spawnedR,'⚠ '+who+' wysyła banitów ('+n+') na twoje składy — ⚔ Do broni!');
    log(who+' wysyła banitów na twoje składy!',true); narrate('attack');
  } else if(kind==='stir'){
    S.noise=clamp(S.noise+38,0,100);
    log(who+' hałasuje na popielisku — ryjowiec się budzi!',true);
  } else if(kind==='tribute'){
    /* danina rywala nie teleportuje się do składu: karawana jedzie
       20 s jak tragarze gracza i dopiero wtedy dokłada +4 */
    r.tributeUses=(r.tributeUses||0)+1; r.tributeCd=45;
    r.convoyT=20;
    log(who+' wysyła karawanę daniny — dotrze do jego składu za 20 s.',true);
  } else if(kind==='feast'){
    r.feast=45; log(who+' urządza ucztę rycerzy — jego ludzie pracują szybciej.');
  }
  if(r.spice>=S.goal) endGame(false,'rival');
  return true;
}
function updateOpponent(dt){
  if(S.opponent==='none'||S.over) return;
  var r=S.rival;
  /* Gracz pierwszy zgromadził daninę: wyścig jest rozstrzygnięty,
     nawet jeśli cele wojskowe/budowlane misji jeszcze trwają.
     Postęp i karawana rywala zamarzają; może nadal szkodzić
     najazdem/hałasem, a kradzież poniżej celu wznawia wyścig. */
  var raceLocked=S.spice>=S.goal;
  if(raceLocked&&!r.raceLocked){
    r.raceLocked=true;
    log('✦ Danina zgromadzona przed rywalem — wyścig rozstrzygnięty. Dokończ cele misji i strzeż składu przed kradzieżą.');
  } else if(!raceLocked&&r.raceLocked){
    r.raceLocked=false;
    log('⚠ Danina spadła poniżej celu — wyścig z rywalem znów trwa!',true);
  }
  r.influence=Math.min(100,r.influence+1.10*dt);
  if(raceLocked) return;
  if(r.tributeCd>0) r.tributeCd-=dt;
  if(r.convoyT>0){
    r.convoyT-=dt;
    if(r.convoyT<=0){
      r.convoyT=0;
      r.spice=Math.min(S.goal,r.spice+4);
      log('Karawana rywala dotarła: jego danina '+Math.floor(r.spice)+'/'+S.goal+'.',true);
      if(r.spice>=S.goal){ endGame(false,'rival'); return; }
    }
  }
  if(r.feast>0) r.feast-=dt;
  /* tempo daniny rywala: playtest symulacją pokazał, że baza goal/700
     plus dokładki wygrywała z dobrym graczem w ~8 min. Teraz rywal też
     ma rozbieg jak prawdziwe lenno: pełne tempo po 5 minutach, baza
     ~16 min, skalowana skillem gracza. */
  var rate=(S.goal/1200)*r.difficulty*(r.feast>0?1.3:1)*clamp(0.22+S.t/640,0.22,1)*((S.mods&&S.mods.rivalMul)||1);
  if(S.opponent==='ai') r.spice=Math.min(S.goal,r.spice+rate*dt);
  else r.spice=Math.min(S.goal,r.spice+rate*0.45*dt); /* hot-seat: resztę robi gracz 2 */
  if(r.spice>=S.goal){ endGame(false,'rival'); return; }
  [[0.50,'warn50'],[0.75,'warn75'],[0.90,'warn90']].forEach(function(th){
    if(!r[th[1]]&&r.spice>=S.goal*th[0]){
      r[th[1]]=true;
      var leadTxt=S.spice>=r.spice
        ? 'prowadzisz o '+Math.floor(S.spice-r.spice)
        : 'rywal prowadzi o '+Math.ceil(r.spice-S.spice);
      log('♞ Rywal ma '+Math.floor(r.spice)+'/'+S.goal+' daniny ('+
        Math.round(th[0]*100)+'%) — '+leadTxt+'.',th[0]>=0.75);
      if(th[0]>=0.90)
        S.warnBanner={txt:'♞ Rywal blisko daniny: '+Math.floor(r.spice)+'/'+S.goal+' — przyspiesz hutę i tragarzy!',
          at:null,until:S.t+10};
    }
  });
  if(S.opponent!=='ai') return;
  r.thinkT-=dt; r.actT-=dt;
  if(r.thinkT<=0){
    r.thinkT=3;
    S.metrics.style=classifyStyle();
    var mins=Math.max(0.6,S.t/60);
    var playerRate=S.spice/mins;                 /* danina na minutę */
    var expected=S.goal/9;
    S.metrics.skill=clamp(playerRate/expected,0,1.4);
    var lead=(S.spice-r.spice)/S.goal;           /* dodatni = gracz prowadzi */
    /* skalowanie trudności: rubber-band w rozsądnych granicach */
    var target=0.60+0.45*S.metrics.skill+clamp(lead,-0.25,0.35)*0.75;
    if(PLAYER_PROFILE.games>0) target=target*0.8+(0.8+PLAYER_PROFILE.avgRate*0.10)*0.2;
    r.difficulty+=(clamp(target,0.55,1.12)-r.difficulty)*0.25;
    /* wybór kontrstrategii na styl gracza */
    if(S.water<20) r.strategy='atak na wodę';
    else if(S.metrics.style==='obronny') r.strategy='wyścig daniny (omija wieże)';
    else if(S.metrics.style==='rush na daninę'||S.noise>55) r.strategy='budzenie ryjowca';
    else if(lead>0.18) r.strategy='presja banitów';
    else if(lead<-0.18) r.strategy='oddech dla gracza';
    else r.strategy='rozbudowa lenna';
  }
  if(r.actT<=0){
    r.actT=18+simRandom()*10;
    if(S.t<55) return;                            /* spokojny start */
    if(r.strategy==='atak na wodę'||r.strategy==='presja banitów') rivalAction('raid',true);
    else if(r.strategy==='budzenie ryjowca') rivalAction('stir',true);
    else if(r.strategy==='wyścig daniny (omija wieże)') rivalAction(simRandom()<0.7?'tribute':'feast',true);
    else if(r.strategy==='rozbudowa lenna') rivalAction(simRandom()<0.5?'tribute':'feast',true);
    /* 'oddech dla gracza': świadomie nie atakuje */
  }
}



/* ---------- inspiracje z TOP gier lat 2000 (wdrożone mechaniki) ----------
   Warcraft III: bohater i aura · Age of Empires II: dzwon, wolny
   tragarz, skok do ataku · Age of Mythology: łaska i moce ·
   Rise of Nations: granice i wyniszczenie · Civilization IV:
   edykty i złoty wiek · Company of Heroes/Total War: osłona i
   morale · Stronghold/Anno: popularność · Supreme Commander:
   kolejka rozkazów Alt+klik. Kod i świat własne. */
function heroUnit(){ for(var i=0;i<S.soldiers.length;i++) if(S.soldiers[i].hero) return S.soldiers[i]; return null; }
function spawnHero(){
  var w=firstBuilding('warehouse');
  var hx=w?w.x+2.5:11, hy=9; /* przy wschodniej drodze — widać go od razu */
  var lvl=S.heroLevel||1;
  var s={name:'Ser Radomir',type:'hero',hero:true,level:lvl,xp:S.heroXp||0,
    x:hx,y:hy,path:[],hp:15+(lvl-1)*3,maxhp:15+(lvl-1)*3,home:null,state:'guard',cool:0,hitCool:0,
    bob:0,dir:1,ownerId:0,flash:0,order:{kind:'hold',x:hx,y:hy},anchor:[hx,hy],stance:'defensive',
    patrolIdx:0,repathT:0,kills:0,dmgBonus:lvl>=3?1:0,healT:0,orderQueue:[]};
  S.soldiers.push(s);
  return s;
}
function heroXP(n){
  var h=heroUnit(); if(!h) return;
  h.xp+=n; S.heroXp=h.xp;
  var thresholds=[0,3,7,12,18,26];
  while(h.level<thresholds.length-1&&h.xp>=thresholds[h.level]){
    h.level++; S.heroLevel=h.level;
    h.maxhp+=3; h.hp=Math.min(h.maxhp,h.hp+4);
    if(h.level===3) h.dmgBonus=(h.dmgBonus||0)+1;
    pulse(h.x,h.y,'#ffd9a0'); puff(h.x,h.y,14,'#ffd9a0',1.2); sfx('complete',h.x,h.y,0.9);
    log('★ Ser Radomir osiąga poziom '+h.level+'! Aura kasztelana rośnie w siłę.');
  }
}
function nearHero(s){
  if(s.hero) return false;
  var h=heroUnit(); return !!h&&dist(s.x,s.y,h.x,h.y)<3.6;
}
function soldierInCover(s){
  if(!isRock(Math.round(s.x),Math.round(s.y))) return false;
  for(var i=0;i<S.buildings.length;i++){
    var b=S.buildings[i];
    if(b.built&&dist(s.x,s.y,b.x+0.5,b.y+0.5)<1.85) return true;
  }
  return false;
}
/* granice lenna */
function territoryRadius(b){
  return b.type==='warehouse'?4.4:(b.type==='tower'?3.6:(b.type==='barracks'?3.4:(b.type==='house'?2.4:0)));
}
/* cache budynków terytorium (środek + r² + referencja) w domknięciu:
   inTerritory wołane dla każdego tragarza i banity co tick skanowało
   wszystkie budynki z łańcuchem porównań typów. Lista odbudowuje się
   tylko po zmianie budynków (identyczność tablicy / _bldVersion /
   długość — jak siatka kolizji w 09-units.js; nowa gra i wczytanie
   zapisu podmieniają tablicę, postawienie/rozebranie podbija wersję).
   Wynik identyczny: te same środki, promienie i porównanie kwadratów,
   a `built` sprawdzane na żywo na referencji budynku. Domknięcie,
   nie zmienne globalne: harness Node pokazał, że cache w globalach
   był wolniejszy od starego skanu, a w zmiennych lokalnych ~13×
   szybszy (200 tys. wywołań, późna gra; kierunek, nie telefon). */
var inTerritory=(function(){
  var cacheFor=null,cacheVer=-1,cacheLen=-1,list=[];
  return function(x,y){
    if(cacheFor!==S.buildings||cacheVer!==_bldVersion||
       cacheLen!==S.buildings.length){
      cacheFor=S.buildings; cacheVer=_bldVersion;
      cacheLen=S.buildings.length; list.length=0;
      for(var i=0;i<S.buildings.length;i++){
        var b=S.buildings[i];
        var r=b.type==='warehouse'?4.4:(b.type==='tower'?3.6:
          (b.type==='barracks'?3.4:(b.type==='house'?2.4:0)));
        if(r) list.push([b.x+0.5,b.y+0.5,r*r,b]);
      }
    }
    for(var j=0;j<list.length;j++){
      var e=list[j];
      if(!e[3].built) continue;
      var dx=x-e[0], dy=y-e[1];
      if(dx*dx+dy*dy<e[2]) return true;
    }
    return false;
  };
})();
function drawTerritoryVector(){
  S.buildings.forEach(function(b){
    var r=territoryRadius(b);
    if(!b.built||!r||b.type==='house') return;
    var cx=b.x+0.5, cy=b.y+0.5;
    if(typeof inView==='function'&&!inView(cx,cy,r)) return;
    ctx.beginPath();
    for(var i=0;i<=36;i++){
      var a=i/36*Math.PI*2, c=iso(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
      if(i===0)ctx.moveTo(c[0],c[1]); else ctx.lineTo(c[0],c[1]);
    }
    ctx.closePath();
    ctx.fillStyle='rgba(232,172,92,0.055)'; ctx.fill();
    ctx.strokeStyle='rgba(232,172,92,0.38)'; ctx.lineWidth=1.6; ctx.setLineDash([7,6]); ctx.stroke(); ctx.setLineDash([]);
  });
}
/* dzwon alarmowy i pomocnicy kamery */
function hidePorter(p){
  var w=nearestWarehouse(p.x,p.y)||firstBuilding('warehouse');
  p.phase='hide';
  if(w){
    var path=pathToBuilding(p,w,walkFor(p));
    if(path) setPath(p,path); else p.path=[[w.x+0.5,w.y+2.4]];
  } else p.path=[];
}
function toggleAlarm(){
  if(S.over||!S.started) return;
  S.alarm=!S.alarm;
  if(S.alarm){
    S.porters.forEach(function(p){ if(p.phase!=='flee'){ dropJob(p); hidePorter(p); } });
    if(S.soldiers.length) orderSoldiers(S.soldiers,'retreat');
    sfx('horn',8,8,1);
    log('🔔 DZWON ALARMOWY! Tragarze chowają się przy składzie, wojsko wraca bronić lenna.',true);
    hintFlash('🔔 Alarm — tragarze schowani przy składzie.');
  } else {
    S.porters.forEach(function(p){ if(p.phase==='hide'){ p.phase='idle'; p.path=[]; } });
    S.jobT=0; sfx('ui');
    log('🔔 Alarm odwołany — tragarze wracają do pracy.');
  }
}
function centerCam(x,y){
  /* cel liczony dla docelowego kąta kamery, nie bieżącego w połowie
     sprężyny obrotu — inaczej alarm/cel lądował obok środka kadru,
     a kotwica obrotu dokładała własny przesuw (jak przy camFit) */
  var savedAngle=cam.angle; cam.angle=cam.tAngle;
  var c=iso(x,y);
  cam.angle=savedAngle;
  var safe=(typeof camSafeRect==='function')?camSafeRect():
    {x:0,y:0,w:STAGE_W,h:STAGE_H};
  cam.ttx=safe.x+safe.w/2-c[0]*cam.tz;
  cam.tty=safe.y+safe.h/2-c[1]*cam.tz;
  clampCam();
  if(typeof camLockTarget==='function') camLockTarget();
}
function findIdlePorter(){
  var idle=S.porters.filter(function(p){return p.phase==='idle'&&!p.job;});
  if(!idle.length){ hintFlash('Wszyscy tragarze pracują — żaden nie jest wolny.'); return; }
  S.idleIdx=(S.idleIdx+1)%idle.length;
  var p=idle[S.idleIdx];
  S.selSoldiers=[]; refreshArmyButtons();
  S.selected={kind:'porter',ref:p,name:'Tragarz '+p.name,body:porterStatus(p)};
  centerCam(p.x,p.y); pulse(p.x,p.y,'#9ed06a');
  hintFlash('Wolny tragarz: '+p.name+' ('+idle.length+' wolnych).');
}
function alarmFocus(x,y){
  /* alarm sam prowadzi kamerę do problemu i oznacza go pierścieniem */
  if(cam.tz<1.3) cam.tz=1.3;
  centerCam(x,y);
  pulse(x,y,'#ff6250'); pulse(x,y,'#ffd9a0');
}
function jumpToAttack(){
  var at=S.alarmTarget||S.lastAttack;
  if(!at){ hintFlash('Spokojnie — nie było jeszcze ataku.'); return; }
  if(typeof fogExplored==='function'&&!fogExplored(at[0],at[1])){
    hintFlash('⚠ Zagrożenie jest jeszcze w mgle wojny — przygotuj wieżę i wojsko przy składzie.');
    return;
  }
  alarmFocus(at[0],at[1]);
  /* baner kryzysu zasobów prowadzi do działania, nie tylko kamery:
     brak oranżerii/wieży rosy uzbraja narzędzie budowy od razu,
     bo chip celu jest wtedy schowany pod banerem alarmu */
  if(S.food<=0&&!buildingsOf('greenhouse').length&&
     !S.queue.some(function(q){return q.kind==='building'&&q.type==='greenhouse';})&&
     typeof setTool==='function'){
    setTool('greenhouse');
    hintFlash('🍞 Postaw oranżerię przy drodze — duch budynku pokazuje dobre miejsce.');
    return;
  }
  if(S.water<=0&&!buildingsOf('wind').length&&
     !S.queue.some(function(q){return q.kind==='building'&&q.type==='wind';})&&
     typeof setTool==='function'){
    setTool('wind');
    hintFlash('💧 Postaw wieżę rosy przy drodze — duch budynku pokazuje dobre miejsce.');
    return;
  }
  hintFlash('⚠ Kamera pokazuje miejsce ataku albo alarmu.');
}
/* Obrona jednym stuknięciem (przycisk ⚔ Do broni w pasku akcji):
   dawniej obrona na telefonie to stuknięcie banera (kamera), otwarcie
   paneli, zakładka Wojsko, „Zaznacz wszystkich”, rozkaz Atakuj
   i stuknięcie celu — 6 stuknięć, gdy banici już kradną. Teraz jedno
   stuknięcie wysyła całe wojsko rozkazem Atakuj na banitę najbliżej
   składu i prowadzi kamerę do składu. Bez wojska przycisk mówi
   wprost, co zbudować, zamiast milczeć. */
function defendColony(){
  if(!S||S.over||!S.started) return false;
  if(!S.raiders.length){ jumpToAttack(); return false; }
  var wh=firstBuilding('warehouse');
  var wx=wh?wh.x+0.5:9, wy=wh?wh.y+0.5:8;
  var target=null,bd=1e9;
  for(var i=0;i<S.raiders.length;i++){
    var d=dist(wx,wy,S.raiders[i].x,S.raiders[i].y);
    if(d<bd){ bd=d; target=S.raiders[i]; }
  }
  alarmFocus(wx,wy);
  if(!S.soldiers.length){
    hintFlash('⚠ Brak wojska! Zbuduj wieżę rycerza albo koszary przy drodze — dzwon alarmowy schowa tragarzy.');
    return false;
  }
  /* bez zaznaczania oddziału: pasek rozkazów ukryłby pasek akcji
     z dzwonem alarmowym, a obrona ma zostać przy mapie */
  orderSoldiers(S.soldiers.slice(),'attackmove',target.x,target.y);
  hintFlash('⚔ Do broni! Całe wojsko ('+S.soldiers.length+') atakuje banitów przy składzie.');
  log('⚔ Do broni! Wojsko rusza na banitów przy składzie.',true);
  return true;
}
/* kamienie milowe daniny: tylko informacja w dzienniku, bez
   przerywania gry wyborem edyktu ani buffem złotego wieku */
function checkMilestones(){
  var tiers=[0.25,0.50,0.75], labels=['Ćwierć daniny','Połowa daniny','Trzy czwarte daniny'];
  while((S.milestoneTier||0)<3&&S.spice>=S.goal*tiers[S.milestoneTier]){
    log('✦ '+labels[S.milestoneTier]+': '+S.spice+'/'+S.goal+' żaropyłu w składzie.');
    S.milestoneTier++;
  }
}
/* nastroje poddanych: wewnętrzny wpływ na tempo pracy, bez osobnego panelu */
function computePopularity(){
  var houses=buildingsOf('house').length, towers=buildingsOf('tower').length, barracks=buildingsOf('barracks').length;
  var bakery=buildingsOf('bakery').length>0, greenhouse=buildingsOf('greenhouse').length>0;
  var cap=waterCap(), why=[];
  var pop=52;
  if(bakery){ pop+=12; why.push('świeży chleb +12'); }
  else if(greenhouse){ pop+=6; why.push('kłosy z oranżerii +6'); }
  else why.push('brak własnej żywności');
  var waterPart=clamp(S.water/Math.max(1,cap)*14-4,-4,10); pop+=waterPart;
  why.push(S.water<18?'pragnienie straszy':'woda w cysternach');
  if(S.food>25){ pop+=8; why.push('pełne spichlerze +8'); }
  else if(S.food>10) pop+=3;
  else { pop-=12; why.push('głód −12'); }
  pop+=Math.min(8,houses*2); if(houses>1) why.push('chaty dla rodzin');
  var fear=towers*2+barracks*2; pop-=fear;
  if(fear) why.push('respekt przed garnizonem −'+fear);
  if(S.worm.state==='hunt'){ pop-=10; why.push('ryjowiec poluje −10'); }
  S.popularity=clamp(Math.round(pop),5,98);
  S.popWhy=why.join(' · ');
  return S.popularity;
}
function updateInspirations(dt){
  if(S.heroRespawn>0){
    S.heroRespawn-=dt;
    if(S.heroRespawn<=0&&!heroUnit()){
      var h=spawnHero(); pulse(h.x,h.y,'#ffd9a0'); sfx('horn',h.x,h.y,0.9);
      log('★ Ser Radomir wraca do lenna! Kasztelan znów prowadzi wojsko.');
    }
  }
  S.popT-=dt;
  if(S.popT<=0){ S.popT=1; computePopularity(); }
}

