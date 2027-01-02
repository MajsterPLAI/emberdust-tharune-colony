/* Żaropył — moduł JS 27: ⚔ wyprawy łupieżcze przez wrota (od misji 5).
   Decyzja gracza (Mar, 02.01.2027): droga grabieży MOŻE zastąpić
   ekonomię. Oddział wojska przechodzi przez Bramę Popielisk na inny
   świat o znanym adresie i wraca po czasie z łupem — w tym żaropyłem
   liczonym wprost do daniny — albo z ranami i stratami. Ceną są:
   prowiant na drogę, garnizon osłabiony na czas wyprawy, czujność
   światów rosnąca po każdej grabieży, reputacja frakcji i ryzyko
   zapowiedzianego odwetu banitów. Kasztelan zostaje w lenna.
   Malowane sprite'y i lektor bez zmian: oddział znika w pierścieniu
   i wraca przy nim tymi samymi sylwetkami, bez nowych kwestii.
   pages38: niespodzianki areny — pusty świat bez łupu i walki,
   pościg wrogiego oddziału przez wrota do osady, skarbiec bez
   straży, burza popiołu, zasadzka, jeńcy/osadnicy i artefakt
   bramy. Zdarzenie losuje się przy wysyłce, ujawnia po wejściu
   na arenę (dziennik + status areny) i jedzie w zapisie wyprawy;
   trwająca wyprawa ze starszego zapisu nie dostaje zdarzenia
   wstecz (event 'none'), żeby zapis się nie zmienił pod graczem. */
"use strict";
var raidSize=4; /* wybrany rozmiar oddziału: 2 / 4 / 6 (najsilniejsi) */
function gateRaidUnlocked(){
  if(!S) return false;
  if(S.mission){
    var m=missionById(S.mission);
    return !!m&&CAMPAIGN.indexOf(m)>=4; /* misja 5 i dalej */
  }
  /* wolna gra i endless: gdy kampania otworzyła misję 5 */
  return typeof missionUnlocked==='function'&&missionUnlocked(4);
}
function raidSoldierPower(s){
  var def=UNIT_TYPES[s.type]||UNIT_TYPES.knight;
  return (def.dmg+(s.dmgBonus||0))*2+(s.maxhp||def.hp)*0.35+(s.kills||0)*0.3;
}
function raidAvailable(){
  if(!S||!S.soldiers) return [];
  return S.soldiers.filter(function(s){ return !s.hero; })
    .sort(function(a,b){ return raidSoldierPower(b)-raidSoldierPower(a); });
}
function raidDefense(dest){
  var sc=SCENARIOS[dest]; if(!sc) return 0;
  /* obrona świata rośnie z jego daniną i z czujnością po grabieżach */
  return 8+(sc.goal||80)/12+((S&&S.gateRaids)||0)*1.2;
}
function raidSquad(){
  return raidAvailable().slice(0,Math.min(raidSize,6));
}
function raidSquadPower(squad){
  var p=0; squad.forEach(function(s){ p+=raidSoldierPower(s); }); return p;
}
function raidLootEstimate(dest,n){
  var def=raidDefense(dest);
  return {spice:Math.round(def*0.9+n*2),food:n*5,water:n*4,
          stone:Math.round(def*0.5)};
}
function raidDuration(dest){ return Math.round(70+raidDefense(dest)*2.2); }
function sendGateRaid(){
  if(!S||!S.started||S.over) return;
  if(!gateRaidUnlocked()){
    hintFlash('⚔ Wyprawy łupieżcze przez wrota otwiera misja 5 kampanii.');
    return;
  }
  if(S.gateRaid){ hintFlash('⚔ Oddział łupieżczy jest już za bramą.'); return; }
  if(S.expedition){
    hintFlash('◉ Brama zajęta: drużyna ekspedycji jest w drodze. Poczekaj na jej powrót.');
    return;
  }
  if((S.gateRaidCd||0)>0){
    hintFlash('⚔ Brama stygnie po wyprawie łupieżczej — poczekaj '+Math.ceil(S.gateRaidCd)+' s.');
    return;
  }
  var dest=expDest&&expeditionDests().indexOf(expDest)>=0?expDest:expeditionDests()[0];
  if(!dest){
    hintFlash('⚔ Brama milczy: najpierw poznaj adres innego świata w kampanii.');
    return;
  }
  var squad=raidSquad();
  if(squad.length<2){
    hintFlash('⚔ Wyprawa łupieżcza potrzebuje co najmniej 2 żołnierzy (bez kasztelana). Zbuduj koszary i wyszkol wojsko.');
    sfx('error',8,8,0.7); return;
  }
  var foodCost=squad.length*3, waterCost=squad.length*2;
  if(S.food<foodCost||S.water<waterCost){
    hintFlash('⚔ Prowiant na wyprawę: '+foodCost+' żywności i '+waterCost+' wody ('+squad.length+' żołnierzy).');
    sfx('error',8,8,0.7); return;
  }
  S.food-=foodCost; S.water-=waterCost;
  checkWaterWarning();
  /* oddział znika z planszy: migawki żołnierzy jadą w stanie wyprawy
     (czyste dane, zapis gry je przeżywa), home jako indeks budynku */
  var units=squad.map(function(s){
    return {name:s.name,type:s.type,hp:s.hp,maxhp:s.maxhp,kills:s.kills||0,
      dmgBonus:s.dmgBonus||0,homeIdx:s.home?S.buildings.indexOf(s.home):-1};
  });
  squad.forEach(function(s){
    var i=S.soldiers.indexOf(s); if(i>=0) S.soldiers.splice(i,1);
  });
  S.selSoldiers=(S.selSoldiers||[]).filter(function(s){
    return S.soldiers.indexOf(s)>=0; });
  if(S.selected&&S.selected.kind==='soldier'&&
     S.soldiers.indexOf(S.selected.ref)<0) S.selected=null;
  var dur=raidDuration(dest);
  S.gateRaid={dest:dest,units:units,t:dur,total:dur,
    power:raidSquadPower(squad),defense:raidDefense(dest)};
  S.gateRaid.arena=arenaMake(S.gateRaid,true);
  raidArenaVisible=true; /* arena bitwy otwiera się przy wysyłce */
  S.gateRaids=(S.gateRaids||0)+1;
  S.noise=clamp(S.noise+8,0,100);
  var sc=SCENARIOS[dest];
  log('⚔ Wyprawa łupieżcza rusza przez bramę na świat „'+sc.name+'” ('+sc.addr+'): '+
    units.length+' żołnierzy, siła '+Math.round(S.gateRaid.power)+
    ' przeciw obronie '+Math.round(S.gateRaid.defense)+
    '. Powrót za ok. '+dur+' s — garnizon lenna jest teraz słabszy.');
  hintFlash('⚔ Oddział za bramą: '+sc.name+'. Powrót za ok. '+dur+' s. Arenę bitwy widać w panelu Bramy — rozkazy: szturm albo odwrót.');
  var gt=gateTile(); pulse(gt[0],gt[1],'#ff8f2e'); pulse(gt[0],gt[1],'#35d8c6');
  sfx('horn',gt[0],gt[1],0.8); haptic(18);
  renderExpedition(true); renderGateRaid(true);
  arenaScrollIntoView();
}
function gateRaidReturn(r){
  var sc=SCENARIOS[r.dest]||SCENARIOS[S.scenario];
  /* wynik areny (rozbita obrona + zagarnięty łup) zastępuje dawny
     losowy stosunek sił; bez areny (bardzo stary zapis) wraca los */
  var arena=(r.arena&&Array.isArray(r.arena.atk)&&r.arena.atk.length)
    ?r.arena:null;
  /* niespodzianka areny liczy się tylko, gdy zdążyła się ujawnić:
     odwrót przed ujawnieniem omija zdarzenie (decyzja gracza) */
  var ev=(arena&&arena.eventShown&&arena.event)?arena.event:'none';
  var emptyWorld=ev==='empty';
  var ratio=arena
    ?0.30+1.05*arenaScore(arena)+(simRandom()*0.16-0.08)
    :r.power/Math.max(1,r.defense)+(simRandom()*0.5-0.25);
  var tier,mul,woundCh,woundDmg,deathCh,label;
  if(ratio>=1.15){ tier=3; mul=1.3; woundCh=0.25; woundDmg=1; deathCh=0.02;
    label='Triumf grabieży'; }
  else if(ratio>=0.85){ tier=2; mul=1.0; woundCh=0.45; woundDmg=2; deathCh=0.06;
    label='Udany łup'; }
  else if(ratio>=0.6){ tier=1; mul=0.55; woundCh=0.65; woundDmg=2; deathCh=0.14;
    label='Kosztowny łup'; }
  else { tier=0; mul=0.15; woundCh=0.8; woundDmg=3; deathCh=0.22;
    label='Oddział odparty'; }
  if(emptyWorld){ tier=1; mul=0; label='Pusty świat'; }
  var est=raidLootEstimate(r.dest,r.units.length);
  /* czujność już doliczona przy wysyłce nie zawyża łupu wstecz */
  var jitter=0.9+simRandom()*0.2;
  if(arena) mul*=0.30+0.70*clamp(arena.loot,0,1);
  /* zdarzenie areny w łupie: skarbiec i zasadzka płacą więcej,
     burza popiołu mniej, pusty świat nic */
  if(ev==='vault') mul*=1.45;
  else if(ev==='ambush') mul*=1.15;
  else if(ev==='storm') mul*=0.80;
  else if(emptyWorld) mul=0;
  var loot={spice:Math.round(est.spice*mul*jitter),
            food:Math.round(est.food*mul),
            water:Math.round(est.water*mul),
            stone:Math.round(est.stone*mul)};
  if(ev==='artifact') loot.spice+=6; /* odłamki artefaktu do daniny */
  var gt=gateTile(), survivors=[], fallen=[];
  r.units.forEach(function(u,i){
    var dead,dmg=0;
    if(emptyWorld){ dead=false; dmg=0; } /* pusty świat: bez walki, bez strat */
    else if(arena&&arena.atk[i]){
      /* rany i polegli wprost z areny: kto padł tam, nie wraca;
         obrażenia proporcjonalne do utraconego zdrowia, odwrót
         łagodzi rany ocalałych */
      var au=arena.atk[i];
      dead=au.dead||au.hp<=0;
      if(!dead){
        var lost=1-clamp(au.hp/au.maxhp,0,1);
        dmg=Math.round(lost*u.maxhp*0.55*(arena.retreated?0.6:1));
        if(lost>0.05&&dmg<1) dmg=1;
        if(u.hp-dmg<1) dmg=Math.max(0,u.hp-1);
      }
    } else {
      dead=simRandom()<deathCh;
      if(!dead&&simRandom()<woundCh)
        dmg=1+Math.floor(simRandom()*woundDmg);
      if(!dead&&u.hp-dmg<=0) dead=true;
    }
    if(dead){ fallen.push(u); return; }
    var home=(u.homeIdx>=0&&S.buildings[u.homeIdx]&&
      S.buildings[u.homeIdx].type==='barracks')?S.buildings[u.homeIdx]:null;
    var s={name:u.name,type:UNIT_TYPES[u.type]?u.type:'knight',
      x:gt[0]+(i%3-1)*0.55,y:gt[1]+1.1+Math.floor(i/3)*0.55,path:[],
      hp:Math.max(1,u.hp-dmg),maxhp:u.maxhp,home:home,state:'guard',
      cool:0,hitCool:0,bob:simRandom()*6,dir:-1,ownerId:0,flash:0,
      order:null,anchor:null,stance:'defensive',patrolIdx:0,repathT:0,
      kills:(u.kills||0)+(!emptyWorld&&tier>=2?1:0),dmgBonus:u.dmgBonus||0,healT:0,
      wounded:dmg};
    S.soldiers.push(s); survivors.push(s);
  });
  if(!survivors.length){
    loot={spice:0,food:0,water:0,stone:0};
    tier=0; label='Oddział odparty';
  }
  var wounded=survivors.filter(function(s){ return s.wounded>0; }).length;
  survivors.forEach(function(s){ delete s.wounded; });
  S.spice=Math.min(S.goal,S.spice+loot.spice);
  S.food=Math.min(foodCap(),S.food+loot.food);
  S.water=Math.min(waterCap(),S.water+loot.water);
  S.stone+=loot.stone;
  /* pusty świat kosztuje tylko prowiant i czas: morale bez zmian */
  if(!emptyWorld)
    S.morale=clamp(S.morale+(tier>=2?4:(tier===1?0:-6))-fallen.length*3,0,100);
  S.stats.gateRaids=(S.stats.gateRaids||0)+1;
  S.stats.gateLootSpice=(S.stats.gateLootSpice||0)+loot.spice;
  S.stats.gateFallen=(S.stats.gateFallen||0)+fallen.length;
  if(ev!=='none') S.stats.gateEvents=(S.stats.gateEvents||0)+1;
  /* jeńcy/osadnicy z areny dołączają do lenna jako tragarze przy
     bramie — tylko, gdy ktoś z oddziału wrócił, by ich przyprowadzić */
  var joinedNames=[];
  if(ev==='settlers'&&survivors.length&&typeof spawnPorter==='function'){
    var joinN=clamp(arena.settlers||1,1,2);
    for(var ji=0;ji<joinN;ji++){
      spawnPorter(gt[0],gt[1]+1.6);
      joinedNames.push(S.porters[S.porters.length-1].name);
    }
    S.morale=clamp(S.morale+3,0,100);
  }
  if(ev==='artifact'&&survivors.length)
    S.morale=clamp(S.morale+2,0,100);
  /* reputacja: pierwsza wyprawa misji waży na kampanii, kolejne
     kosztują tylko morale — grabieży nie da się farmić na reputację */
  var repTxt='';
  /* pusty świat nie jest grabieżą: reputacja i jej jednorazowość
     zostają nietknięte na pierwszą prawdziwą wyprawę misji */
  if(emptyWorld){ /* bez reputacji */ }
  else if(S.mission&&!S.raidRepApplied){
    S.raidRepApplied=true;
    if(typeof CAMP!=='undefined'){
      if(!CAMP.rep) CAMP.rep={senior:0,gildia:0,lud:0,talu:0};
      if(tier>=1) CAMP.rep.senior=(CAMP.rep.senior||0)+1;
      CAMP.rep.lud=(CAMP.rep.lud||0)-1;
      CAMP.rep.talu=(CAMP.rep.talu||0)-1;
      if(typeof campSave==='function') campSave();
      repTxt=' Reputacja kampanii: '+(tier>=1?'Senior +1 · ':'')+'Lud −1 · Talu −1.';
    }
  } else if(S.mission){
    S.morale=clamp(S.morale-2,0,100);
    repTxt=' Kolejna grabież w tej misji: morale −2.';
  }
  var evTxt='';
  if(ev==='vault') evTxt=' Skarbiec bez straży oddał łup bez walki o każdą skrzynię.';
  else if(ev==='storm') evTxt=' Burza popiołu spowolniła bitwę i uszczupliła łup.';
  else if(ev==='ambush') evTxt=' Zasadzka kosztowała krew, ale łup obrońców został w rękach oddziału.';
  else if(ev==='settlers'&&joinedNames.length)
    evTxt=' Uwolnieni jeńcy dołączają do lenna jako tragarze: '+
      joinedNames.join(', ')+' (morale +3).';
  else if(ev==='artifact'&&survivors.length)
    evTxt=' Artefakt zza wrót: +6 żaropyłu z odłamków i podwójny ładunek bramy (morale +2).';
  if(emptyWorld){
    log('◉ Pusty świat: oddział wraca ze świata „'+sc.name+
      '” bez łupu, bez walki i bez strat — wróciło '+survivors.length+'/'+
      r.units.length+'. Straciliśmy tylko prowiant i czas; adres okazał się martwy.');
    hintFlash('◉ Pusty świat: bez łupu i bez strat. Tylko prowiant i czas.');
  } else {
    log('⚔ '+label+': oddział wraca ze świata „'+sc.name+'” z łupem: +'+
      loot.spice+' żaropyłu do daniny, +'+loot.food+' żywności, +'+loot.water+
      ' wody, +'+loot.stone+' budulca. Wróciło '+survivors.length+'/'+r.units.length+
      (wounded?', rannych: '+wounded:'')+
      (fallen.length?'. Polegli: '+fallen.map(function(u){return u.name;}).join(', '):'')+
      '.'+evTxt+repTxt, fallen.length>0||tier===0);
    hintFlash('⚔ '+label+': +'+loot.spice+' żaropyłu'+
      (fallen.length?', poległo '+fallen.length:'')+'.');
  }
  pulse(gt[0],gt[1],'#ff8f2e');
  sfx(emptyWorld?'horn':(tier>=1?'complete':'error'),gt[0],gt[1],0.9); haptic([20,40,20]);
  /* odwet: im częściej grabisz i im większy łup, tym pewniejszy;
     zapowiedziany z wyprzedzeniem, żeby obrona była decyzją gracza */
  /* pościg przez wrota: wrogi oddział z areny idzie za naszym
     przez bramę — zapowiedziany najazd przy bramie/składzie za
     ok. 20 s, liczebność z ocalałych obrońców areny; gdy obrona
     padła co do jednego albo oddział nie wrócił, pościgu nie ma.
     Pościg zastępuje losowy odwet tej wyprawy. */
  var pursuitN=0;
  if(ev==='pursuit'&&survivors.length&&arena&&Array.isArray(arena.def)){
    var defAlive=arena.def.filter(function(d){ return !d.dead; }).length;
    if(defAlive>0) pursuitN=clamp(defAlive,2,4);
  }
  if(pursuitN){
    var pT=20;
    if(S.raidRetaliationT>0){ /* wcześniejszy odwet: łączymy, nie gubimy */
      pT=Math.min(S.raidRetaliationT,pT);
      pursuitN=Math.max(S.raidRetaliationN||0,pursuitN);
    }
    S.raidRetaliationT=pT; S.raidRetaliationN=pursuitN; S.raidPursuit=true;
    log('⚠ POŚCIG PRZEZ WROTA: wrogi oddział ze świata „'+sc.name+
      '” wraca za naszym przez bramę — najazd przy bramie i składzie za ok. '+
      Math.round(pT)+' s ('+pursuitN+
      ' napastników). Garnizon do broni: broń składu!',true);
    hintFlash('⚠ Pościg przez wrota za ok. '+Math.round(pT)+' s — garnizon do składu!');
    sfx('alarm',gt[0],gt[1],0.9);
  }
  var revengeCh=clamp(0.22+((S.gateRaids||1)-1)*0.10+(tier===3?0.12:0),0,0.68);
  if(!emptyWorld&&!pursuitN&&simRandom()<revengeCh){
    S.raidRetaliationT=40+Math.round(simRandom()*25);
    S.raidRetaliationN=clamp(1+Math.floor(r.units.length/2)+
      Math.floor(((S.gateRaids||1)-1)/2),2,5);
    log('⚠ Świat „'+sc.name+'” nie zapomni grabieży: odwet banitów za ok. '+
      Math.round(S.raidRetaliationT)+' s ('+S.raidRetaliationN+
      ' napastników). Przygotuj wieżę i garnizon przy składzie!',true);
  }
  if(!emptyWorld&&typeof gateAddCharge==='function'){
    if(ev==='artifact'&&survivors.length)
      gateAddCharge(2,'artefakt zza wrót');
    else gateAddCharge(1,'wyprawa łupieżcza wróciła');
  }
  if(S.spice>=S.goal&&typeof endGame==='function') endGame(true);
}
function gateRaidTick(dt){
  if(!S||!S.started||S.over) return;
  if(S.gateRaidCd>0) S.gateRaidCd-=dt;
  if(S.raidRetaliationT>0){
    S.raidRetaliationT-=dt;
    if(S.raidRetaliationT<=0){
      var n=S.raidRetaliationN||2;
      var pursuit=!!S.raidPursuit;
      S.raidRetaliationT=0; S.raidRetaliationN=0; S.raidPursuit=false;
      var spawned=[];
      if(pursuit){
        /* pościg wychodzi wprost z pierścienia wrót i idzie po
           skład — alarm i baner kryzysu wskazują bramę, garnizon
           broni składu jak przy każdym najeździe banitów */
        for(var pi=0;pi<n;pi++) spawned.push(spawnGatePursuer(pi));
        announceRaiders(spawned,'⚠ POŚCIG PRZEZ WROTA ('+n+') — wrogi oddział przy bramie idzie po skład, garnizon do broni!');
        var gt2=gateTile();
        if(S.warnBanner) S.warnBanner.at=[gt2[0],gt2[1]];
        S.lastAttack=[gt2[0],gt2[1]];
        pulse(gt2[0],gt2[1],'#ff5040');
        log('⚠ Pościg przez wrota: '+n+' napastników wyszło z pierścienia '+
          'i idzie po skład. Broń składu garnizonem i wieżą!',true);
      } else {
        for(var i=0;i<n;i++) spawned.push(spawnRaider(i));
        announceRaiders(spawned,'⚠ ODWET za grabież przez wrota ('+n+') — banici idą po składy!');
        log('⚠ Odwet za wyprawę łupieżczą: '+n+' banitów idzie po składy. '+
          'Grabież ma swoją cenę, kasztelanie.',true);
      }
    }
  }
  var r=S.gateRaid;
  if(r){
    arenaStep(r,dt);
    r.t-=dt;
    if(r.t<=0){
      S.gateRaid=null; S.gateRaidCd=45;
      gateRaidReturn(r);
      renderExpedition(true);
    }
  }
  renderGateRaid();
}
function spawnGatePursuer(i){
  /* napastnik pościgu: ta sama sylwetka i logika banity, ale start
     przy pierścieniu wrót i trasa BFS do najbliższego składu */
  var gt=gateTile();
  var whs=(typeof buildingsOf==='function')?buildingsOf('warehouse'):[];
  var w=null,bd=1e9;
  whs.forEach(function(b){
    var d=dist(b.x+0.5,b.y+0.5,gt[0],gt[1]);
    if(d<bd){ bd=d; w=b; }
  });
  var sx=clamp(gt[0]+(i%3-1),1,GW-2), sy=clamp(gt[1]+1+Math.floor(i/3),1,GH-2);
  var hp=3+(S.endless&&S.endless.stage>=3?1:0)+(S.endless&&S.endless.stage>=6?1:0);
  var r={x:sx,y:sy,path:[],state:'approach',hp:hp,maxhp:hp,loot:null,amount:0,
    bob:simRandom()*6,dir:-1,flash:0,ownerId:1,name:'Pościg zza wrót',targetWh:w};
  if(w&&typeof bfs==='function'&&typeof anyWalk==='function'){
    var path=bfs(sx,sy,anyWalk,function(x,yy){
      return adjacentTiles(w.x,w.y).some(function(t){return t[0]===x&&t[1]===yy;});
    });
    if(path&&typeof setPath==='function') setPath(r,path);
  }
  S.raiders.push(r);
  return r;
}
function renderGateRaidPanel(force){
  var info=document.getElementById('raidInfo');
  var btn=document.getElementById('btnGateRaid');
  if(!info||!btn||!S) return;
  var unlocked=gateRaidUnlocked();
  var dest=(typeof expDest!=='undefined'&&expDest&&
    expeditionDests().indexOf(expDest)>=0)?expDest:expeditionDests()[0];
  var avail=raidAvailable().length;
  var squad=raidSquad();
  var key=[unlocked,dest,raidSize,avail,squad.length,
    S.gateRaid?Math.ceil(S.gateRaid.t/5):0,Math.ceil((S.gateRaidCd||0)/5),
    Math.ceil((S.raidRetaliationT||0)/5),!!S.raidPursuit,
    S.gateRaid&&S.gateRaid.arena?S.gateRaid.arena.event+'/'+
      (S.gateRaid.arena.eventShown?1:0):'',!!S.expedition,
    S.food>=squad.length*3,S.water>=squad.length*2,S.gateRaids||0].join('|');
  if(!force&&info._k===key) return;
  info._k=key;
  document.querySelectorAll('#raidSize button').forEach(function(b){
    var on=+b.dataset.raidSize===raidSize;
    b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false');
    b.disabled=!!S.gateRaid||!unlocked;
  });
  if(!unlocked){
    info.textContent='🔒 Od misji 5 kampanii wojsko może przejść przez wrota '+
      'i grabić inne światy: łup z żaropyłem do daniny może zastąpić ekonomię, '+
      'ale oddział wraca z ranami, a ograbiony świat może się zemścić.';
    btn.disabled=true;
    btn.textContent='⚔ Wyprawy łupieżcze od misji 5';
    return;
  }
  if(S.gateRaid){
    var r=S.gateRaid, sc=SCENARIOS[r.dest];
    var evShown=r.arena&&r.arena.eventShown&&r.arena.event&&r.arena.event!=='none';
    info.textContent='⚔ Oddział ('+r.units.length+' żołnierzy) grabi świat „'+
      sc.name+'” — powrót za '+Math.ceil(r.t)+' s. Garnizon lenna jest słabszy, '+
      'a brama zajęta.'+
      (evShown?' Niespodzianka areny: '+arenaEventTitle(r.arena.event)+'.':'')+
      (S.raidRetaliationT>0?(S.raidPursuit
        ?' ⚠ Pościg przez wrota za ok. '+Math.ceil(S.raidRetaliationT)+' s!'
        :' ⚠ Odwet banitów za ok. '+Math.ceil(S.raidRetaliationT)+' s!'):'');
    btn.disabled=true;
    btn.textContent='⚔ Oddział za bramą — powrót za '+Math.ceil(r.t)+' s';
    return;
  }
  if(!dest){
    info.textContent='⚔ Poznaj najpierw adres innego świata w kampanii, '+
      'a wojsko będzie mogło go grabić przez wrota.';
    btn.disabled=true;
    btn.textContent='⚔ Brak znanego adresu świata';
    return;
  }
  var def=raidDefense(dest), power=raidSquadPower(squad);
  var est=raidLootEstimate(dest,Math.max(2,squad.length));
  var verdict=power>=def*1.15?'siła wyraźnie większa od obrony':
    (power>=def*0.85?'siła porównywalna z obroną':
    (power>=def*0.6?'obrona silniejsza — łup kosztowny':'obrona dużo silniejsza — grozi odparcie'));
  info.textContent='⚔ Cel: świat „'+SCENARIOS[dest].name+'” (adres wybrany powyżej), '+
    'obrona '+Math.round(def)+((S.gateRaids||0)?' (czujność światów +'+
    Math.round((S.gateRaids||0)*1.2)+' po '+S.gateRaids+' grabieżach)':'')+
    '. Oddział: '+squad.length+'/'+avail+' żołnierzy, siła '+Math.round(power)+
    ' — '+verdict+'. Szacowany łup: ok. '+est.spice+' żaropyłu do daniny, '+
    est.food+' żywności, '+est.water+' wody, '+est.stone+' budulca. '+
    'Wyprawa ok. '+raidDuration(dest)+' s; ranni i polegli możliwi, odwet banitów możliwy. '+
    'Za wrotami czekają niespodzianki: pusty świat bez łupu, pościg wroga przez wrota, '+
    'skarbiec bez straży, burza popiołu, zasadzka, jeńcy albo artefakt bramy. '+
    (S.mission&&!S.raidRepApplied
      ?'Pierwsza wyprawa w misji: reputacja Senior +1 (przy łupie), Lud −1, Talu −1.'
      :'Kasztelan zostaje bronić lenna.')+
    (S.raidRetaliationT>0?(S.raidPursuit
      ?' ⚠ Pościg przez wrota za ok. '+Math.ceil(S.raidRetaliationT)+' s!'
      :' ⚠ Odwet banitów za ok. '+Math.ceil(S.raidRetaliationT)+' s!'):'');
  var busy=!!S.expedition||(S.gateRaidCd||0)>0||squad.length<2||
    S.food<squad.length*3||S.water<squad.length*2;
  btn.disabled=busy;
  btn.textContent=S.expedition?'◉ Brama zajęta ekspedycją':
    ((S.gateRaidCd||0)>0?'⚔ Brama stygnie — '+Math.ceil(S.gateRaidCd)+' s':
    (squad.length<2?'⚔ Potrzeba co najmniej 2 żołnierzy':
    '⚔ Wyślij oddział na grabież ('+(squad.length*3)+' żywności, '+
      (squad.length*2)+' wody)'));
}
function renderGateRaid(force){
  renderGateRaidPanel(force);
  renderRaidArena();
}
/* przyciski panelu Bramy i skrót z panelu Wojska */
(function(){
  var btn=document.getElementById('btnGateRaid');
  if(btn) btn.addEventListener('click',sendGateRaid);
  document.querySelectorAll('#raidSize button').forEach(function(b){
    b.addEventListener('click',function(){
      raidSize=+b.dataset.raidSize||4; renderGateRaid(true);
    });
  });
  var jump=document.getElementById('btnGateRaidJump');
  if(jump) jump.addEventListener('click',function(){
    if(window.__showSideTab) window.__showSideTab('wiecej','brama');
    if(window.__openSideDrawer) window.__openSideDrawer();
    renderExpedition(true); renderGateRaid(true);
  });
})();

/* ---------- arena bitwy wyprawy łupieżczej ----------
   Lekka arena innego świata w panelu Bramy: mała plansza, te same
   malowane sprite'y żołnierzy i obrońców (warianty banitów),
   skład świata i pierścień wrót — bez pełnej mapy i bez nowych
   grafik. Bitwa toczy się sama w ticku wyprawy (0,8 s), rysunek
   areny chodzi osobnym, rzadkim rAF tylko gdy arena jest widoczna
   (20 klatek/s, w trybie termicznym 10), więc telefon nie płaci
   za nią w osadzie. Gracz wydaje dwa rozkazy: szturm (więcej
   łupu, więcej strat) i odwrót (wcześniejszy powrót, mniej łupu
   i strat). Wynik areny — rozbita obrona i zagarnięty łup —
   wchodzi w rozliczenie powrotu (gateRaidReturn), a stan areny
   jedzie w zapisie gry razem z wyprawą.
   Niespodzianki (pages38) losują się przy wysyłce i ujawniają
   po ok. 3,6 s na arenie — dziennik, status areny i rysunek:
   pusty świat 10% (bez obrońców i łupu, powrót bez strat),
   pościg 12% (wrogi oddział atakuje i wraca za naszym przez
   wrota), skarbiec bez straży 10% (mniej obrońców, więcej
   łupu), burza popiołu 10% (bitwa wolniejsza, łup mniejszy),
   zasadzka 8% (więcej i silniejszych obrońców, łup większy),
   jeńcy/osadnicy 6% (tragarze dołączają do lenna), artefakt
   bramy 6% (+6 żaropyłu, podwójny ładunek), bez zdarzenia 38%.
   Odwrót przed ujawnieniem omija niespodziankę. */
var raidArenaVisible=false,_arenaRaf=0,_arenaLastDraw=0;
var ARENA_EVENTS=['none','empty','pursuit','vault','storm','ambush','settlers','artifact'];
function arenaRollEvent(){
  var roll=simRandom();
  if(roll<0.38) return 'none';
  if(roll<0.48) return 'empty';
  if(roll<0.60) return 'pursuit';
  if(roll<0.70) return 'vault';
  if(roll<0.80) return 'storm';
  if(roll<0.88) return 'ambush';
  if(roll<0.94) return 'settlers';
  return 'artifact';
}
function arenaEventTitle(ev){
  return {empty:'◉ Pusty świat',pursuit:'⚠ Pościg przez wrota',
    vault:'✦ Skarbiec bez straży',storm:'🌫 Burza popiołu',
    ambush:'⚔ Zasadzka',settlers:'🧺 Jeńcy i osadnicy',
    artifact:'◉ Artefakt bramy'}[ev]||'';
}
function arenaEventDesc(ev){
  return {
    empty:'◉ Pusty świat: ani obrońców, ani składu, ani łupu — oddział przeszukuje martwy adres i wraca bez walki i bez strat.',
    pursuit:'⚠ Pościg przez wrota: wrogi oddział atakuje na arenie i pójdzie za naszym przez wrota do osady — po powrocie zapowiedziany najazd przy bramie i składzie.',
    vault:'✦ Skarbiec bez straży: obrońcy uciekli, skarbiec stoi otworem — łup zagarnia się szybciej i jest większy.',
    storm:'🌫 Burza popiołu: bitwa toczy się wolniej, łup zagarnia się trudniej i będzie mniejszy.',
    ambush:'⚔ Zasadzka: obrońcy czekali w ukryciu — jest ich więcej i biją mocniej, ale ich łup jest większy.',
    settlers:'🧺 Jeńcy i osadnicy: przy składzie czekają uwolnieni ludzie — wrócą z oddziałem i dołączą do lenna jako tragarze.',
    artifact:'◉ Artefakt bramy: przy składzie leży artefakt wrót — odłamki żaropyłu i podwójny ładunek bramy po powrocie.'
  }[ev]||'';
}
function arenaMake(r,fresh){
  var def=r.defense||10;
  var n=Math.max(2,Math.min(8,Math.round(def/5)));
  var defHp=(14+def*1.6)/n;
  var atk=r.units.map(function(u,i){
    return {i:i,type:u.type,name:u.name,hp:u.hp*5,maxhp:u.maxhp*5,
      x:0.10+ (i%2)*0.035,y:0.56+ (i%3)*0.13,cool:simRandom()*0.8,flash:0,dead:false};
  });
  var dfn=[];
  for(var j=0;j<n;j++) dfn.push({hp:defHp,maxhp:defHp,
    x:0.76+(j%2)*0.045,y:0.54+(j%3)*0.14,cool:simRandom()*0.8,flash:0,
    dead:false,variant:j%3});
  return {atk:atk,def:dfn,stance:'advance',loot:0,phase:'approach',
    t:0,defMax:defHp*n,defHp:defHp,retreated:false,
    /* świeża wyprawa losuje niespodziankę; arena odtwarzana ze
       starego zapisu dostaje 'none' — trwająca wyprawa bez zmian */
    event:fresh?arenaRollEvent():'none',eventShown:false,
    lootMul:1,defDmgMul:1,speedMul:1,settlers:0};
}
function arenaEnsure(r){
  if(!r.arena||!Array.isArray(r.arena.atk)||!Array.isArray(r.arena.def)||
     !r.arena.atk.length||(!r.arena.def.length&&r.arena.event!=='empty'))
    r.arena=arenaMake(r,false);
  var a=r.arena;
  /* arena z zapisu pages37 (bez pól zdarzenia): bez niespodzianki,
     wyprawa toczy się dalej dokładnie jak przed aktualizacją */
  if(ARENA_EVENTS.indexOf(a.event)<0){ a.event='none'; a.eventShown=true; }
  if(typeof a.eventShown!=='boolean') a.eventShown=a.event==='none';
  if(!(a.lootMul>0)||!isFinite(a.lootMul)) a.lootMul=1;
  if(!(a.defDmgMul>0)||!isFinite(a.defDmgMul)) a.defDmgMul=1;
  if(!(a.speedMul>0)||!isFinite(a.speedMul)) a.speedMul=1;
  if(!(a.settlers>=0)||!isFinite(a.settlers)) a.settlers=0;
  if(!(a.defHp>0)||!isFinite(a.defHp))
    a.defHp=a.def.length?a.defMax/a.def.length:10;
  return a;
}
function arenaDefFrac(a){
  var hp=0; a.def.forEach(function(d){ if(!d.dead) hp+=Math.max(0,d.hp); });
  return a.defMax>0?hp/a.defMax:0;
}
function arenaScore(a){
  if(a.event==='empty'&&a.eventShown) return 0;
  return 0.65*(1-arenaDefFrac(a))+0.35*clamp(a.loot,0,1);
}
function arenaAddDefenders(a,count,x0){
  for(var j=0;j<count;j++){
    a.def.push({hp:a.defHp,maxhp:a.defHp,
      x:x0+(j%2)*0.045,y:0.54+(j%3)*0.14,cool:0.4+simRandom()*0.6,
      flash:0,dead:false,variant:(a.def.length+j)%3});
    a.defMax+=a.defHp;
  }
}
function arenaRevealEvent(r,a){
  a.eventShown=true;
  var ev=a.event, sc=SCENARIOS[r.dest];
  if(ev==='none') return;
  if(ev==='empty'){
    a.def=[]; a.defMax=0; a.loot=0; a.phase='empty'; a.stance='advance';
    r.t=Math.min(r.t,12); /* przeszukanie martwego adresu i powrót */
  } else if(ev==='pursuit'){
    arenaAddDefenders(a,clamp(Math.ceil(r.units.length/2),2,3),0.84);
    a.defDmgMul=1.15;
  } else if(ev==='vault'){
    a.def=a.def.slice(0,Math.max(1,Math.ceil(a.def.length/2)));
    a.defMax=0; a.def.forEach(function(d){ a.defMax+=d.maxhp; });
    a.lootMul=1.55; a.loot=clamp(a.loot+0.18,0,1);
  } else if(ev==='storm'){
    a.speedMul=0.62; a.lootMul=0.65;
  } else if(ev==='ambush'){
    arenaAddDefenders(a,2,0.58);
    a.defDmgMul=1.35; a.lootMul=1.15;
  } else if(ev==='settlers'){
    a.settlers=r.units.length>=4?2:1;
    a.loot=clamp(a.loot+0.10,0,1);
  } else if(ev==='artifact'){
    a.lootMul=1.10;
  }
  log(arenaEventDesc(ev)+' Świat „'+sc.name+'”.',ev==='pursuit'||ev==='ambush');
  hintFlash(arenaEventTitle(ev)+' — arena bitwy w panelu Bramy.');
  var gt=gateTile();
  sfx(ev==='pursuit'||ev==='ambush'?'alarm':'horn',gt[0],gt[1],0.75);
  haptic(ev==='pursuit'?[20,40,20]:14);
  renderGateRaid(true);
}
function arenaStep(r,dt){
  var a=arenaEnsure(r);
  if(a.phase==='done') return;
  a.t+=dt;
  /* niespodzianka ujawnia się po wejściu na arenę, zanim padną
     pierwsze ciosy (walka od 4 s); odwrót przedtem ją omija */
  if(!a.eventShown&&a.t>=3.6&&a.phase!=='retreat')
    arenaRevealEvent(r,a);
  if(a.phase==='empty'){
    /* pusty świat: oddział przeszukuje martwy adres i wraca do
       wrót — bez obrońców, bez łupu, bez strat */
    a.loot=0;
    a.atk.forEach(function(u){
      if(u.dead) return;
      var tx=r.t>5?0.52+(u.i%3)*0.05:0.08+(u.i%2)*0.035;
      if(u.x<tx) u.x=Math.min(tx,u.x+dt*0.045);
      else if(u.x>tx) u.x=Math.max(tx,u.x-dt*0.055);
    });
    return;
  }
  var assault=a.stance==='assault';
  var sdt=dt*(a.speedMul||1); /* burza popiołu spowalnia bitwę */
  var defFrac=arenaDefFrac(a);
  var defBroken=a.def.length>0&&defFrac<0.30;
  if(a.phase==='approach'&&a.t>4) a.phase='fight';
  if(a.phase==='retreat'){
    a.atk.forEach(function(u){ if(!u.dead) u.x=Math.max(0.06,u.x-dt*0.055); });
    if(a.event==='pursuit'&&a.eventShown)
      a.def.forEach(function(d){
        if(!d.dead) d.x=Math.max(0.20,d.x-dt*0.040); /* pościg do wrót */
      });
    return;
  }
  /* łup: garść w walce, pełny zagarnięcie po złamaniu obrony;
     zdarzenie skaluje tempo zagarniania (skarbiec/burza/zasadzka) */
  var lootRate=(defBroken?(assault?1/19:1/30):(1-defFrac)/110+1/300)*(a.lootMul||1);
  a.loot=clamp(a.loot+dt*lootRate,0,1);
  function nearest(u,list){
    var best=null,bd=1e9;
    list.forEach(function(v){
      if(v.dead) return;
      var d=Math.abs(v.x-u.x)+Math.abs(v.y-u.y)*0.6;
      if(d<bd){ bd=d; best=v; }
    });
    return best;
  }
  a.atk.forEach(function(u){
    if(u.dead) return;
    u.flash=Math.max(0,u.flash-dt);
    var tgt=nearest(u,a.def);
    if(!tgt||defBroken){
      /* obrona złamana: oddział zagarnia łup przy składzie */
      var lx=0.66+(u.i%3)*0.03;
      if(u.x<lx) u.x=Math.min(lx,u.x+sdt*0.045);
      return;
    }
    var def=UNIT_TYPES[u.type]||UNIT_TYPES.knight;
    var range=u.type==='archer'?0.27:0.062;
    var dx=tgt.x-u.x;
    if(Math.abs(dx)>range) u.x+=Math.sign(dx)*sdt*(assault?0.052:0.038);
    u.y+=(tgt.y-u.y)*Math.min(1,sdt*0.55);
    u.cool-=sdt;
    if(Math.abs(dx)<=range+0.01&&u.cool<=0&&a.phase==='fight'){
      u.cool=0.85+simRandom()*0.3;
      var dmg=(def.dmg+(r.units[u.i]?r.units[u.i].dmgBonus||0:0))*
        0.145*(assault?1.45:1)*(0.8+simRandom()*0.4);
      tgt.hp-=dmg*0.85; tgt.flash=0.22;
      if(tgt.hp<=0){ tgt.hp=0; tgt.dead=true; }
    }
  });
  if(!defBroken) a.def.forEach(function(d){
    if(d.dead) return;
    d.flash=Math.max(0,d.flash-dt);
    var tgt=nearest(d,a.atk);
    if(!tgt) return;
    var dx=tgt.x-d.x;
    if(Math.abs(dx)>0.062) d.x+=Math.sign(dx)*sdt*0.030;
    d.y+=(tgt.y-d.y)*Math.min(1,sdt*0.5);
    d.cool-=sdt;
    if(Math.abs(dx)<=0.072&&d.cool<=0&&a.phase==='fight'){
      d.cool=0.9+simRandom()*0.3;
      var dmg=(0.072+(r.defense||10)*0.0048)*(assault?1.6:1)*
        (a.defDmgMul||1)*(0.8+simRandom()*0.4);
      tgt.hp-=dmg; tgt.flash=0.22;
      if(tgt.hp<=0){ tgt.hp=0; tgt.dead=true; }
    }
  });
  var atkAlive=a.atk.some(function(u){ return !u.dead; });
  if(!atkAlive){ a.phase='done'; a.loot=0; r.t=Math.min(r.t,5); return; }
  if(defBroken&&a.loot>=1) r.t=Math.min(r.t,6); /* łup zagarnięty: powrót */
}
function raidOrderAssault(){
  if(!S||!S.gateRaid) return;
  var a=arenaEnsure(S.gateRaid);
  if(a.phase==='retreat'||a.phase==='done'||a.phase==='empty') return;
  a.stance=a.stance==='assault'?'advance':'assault';
  log(a.stance==='assault'
    ?'🔥 Szturm na arenie: oddział prze naprzód — więcej łupu, więcej strat.'
    :'⚔ Oddział wraca do spokojnego natarcia na arenie.');
  sfx('horn',8,8,0.6); haptic(14);
  renderGateRaid(true);
}
function raidOrderRetreat(){
  if(!S||!S.gateRaid) return;
  var a=arenaEnsure(S.gateRaid);
  if(a.phase==='retreat'||a.phase==='done') return;
  a.phase='retreat'; a.retreated=true; a.stance='advance';
  a.loot=clamp(a.loot*0.9,0,1);
  S.gateRaid.t=Math.min(S.gateRaid.t,7);
  log('↩ Odwrót z areny: oddział wycofuje się do wrót z tym, co zdążył zagarnąć — mniej łupu, mniej strat.');
  sfx('horn',8,8,0.6); haptic(14);
  renderGateRaid(true);
}
function arenaPhaseText(a,r){
  var defAlive=a.def.filter(function(d){ return !d.dead; }).length;
  var atkAlive=a.atk.filter(function(u){ return !u.dead; }).length;
  var phase=a.phase==='empty'?'Oddział przeszukuje martwy adres i wraca do wrót.'
    :a.phase==='approach'?'Oddział wychodzi z wrót i rusza na skład świata.'
    :a.phase==='retreat'?(a.event==='pursuit'&&a.eventShown
      ?'Odwrót: oddział wycofuje się do wrót, a wrogi oddział rusza za nim w pościg.'
      :'Odwrót: oddział wycofuje się do wrót.')
    :a.phase==='done'?'Oddział poległ na arenie.'
    :arenaDefFrac(a)<0.30?'Obrona złamana — oddział zagarnia łup przy składzie.'
    :a.stance==='assault'?'Szturm: oddział prze naprzód pod ogniem obrońców.'
    :'Bitwa przy składzie świata toczy się sama.';
  var evTxt=(a.eventShown&&a.event&&a.event!=='none')
    ?arenaEventDesc(a.event)+' ':'';
  return evTxt+phase+' Obrońcy: '+defAlive+'/'+a.def.length+
    ' · oddział: '+atkAlive+'/'+a.atk.length+
    ' · zagarnięty łup: '+Math.round(clamp(a.loot,0,1)*100)+'%'+
    ' · powrót za '+Math.ceil(r.t)+' s.';
}
function arenaScrollIntoView(){
  /* po renderze panelu układ jeszcze się ustawia — przewijamy
     w następnej klatce, inaczej arena ląduje pod kreską szuflady */
  setTimeout(function(){
    var ab=document.getElementById('raidArenaBox');
    if(ab&&!ab.hidden&&ab.scrollIntoView) ab.scrollIntoView({block:'start'});
  },260);
}
function renderRaidArena(){
  var box=document.getElementById('raidArenaBox');
  var watch=document.getElementById('btnRaidWatch');
  if(!box||!watch) return;
  var r=S&&S.gateRaid;
  if(!r){
    box.hidden=true; watch.hidden=true; raidArenaVisible=false;
    return;
  }
  var a=arenaEnsure(r);
  box.hidden=!raidArenaVisible;
  watch.hidden=raidArenaVisible;
  var info=document.getElementById('raidArenaInfo');
  if(info) info.textContent=arenaPhaseText(a,r);
  var btnA=document.getElementById('btnRaidAssault');
  var btnR=document.getElementById('btnRaidRetreat');
  var locked=a.phase==='retreat'||a.phase==='done';
  if(btnA){
    btnA.disabled=locked||a.phase==='empty';
    btnA.classList.toggle('on',a.stance==='assault');
    btnA.setAttribute('aria-pressed',a.stance==='assault'?'true':'false');
  }
  if(btnR) btnR.disabled=locked;
  if(raidArenaVisible) arenaLoopStart();
}
function arenaLoopStart(){
  if(_arenaRaf) return;
  var step=function(now){
    _arenaRaf=0;
    if(!raidArenaVisible||!S||!S.gateRaid) return;
    var gap=(typeof PERF_TIER!=='undefined'&&PERF_TIER>0)?100:50;
    if(!document.hidden&&now-_arenaLastDraw>=gap){
      _arenaLastDraw=now;
      drawRaidArena(now/1000);
    }
    _arenaRaf=requestAnimationFrame(step);
  };
  _arenaRaf=requestAnimationFrame(step);
}
function drawRaidArena(now){
  var cvA=document.getElementById('raidArena');
  if(!cvA||!S||!S.gateRaid) return;
  var r=S.gateRaid, a=arenaEnsure(r);
  var cssW=cvA.clientWidth||640;
  if(cssW<50) return;
  var dpr=Math.min(typeof DPR!=='undefined'?DPR:1,1.5);
  var W=Math.round(cssW*dpr), H=Math.round(cssW*0.58*dpr);
  if(cvA.width!==W||cvA.height!==H){ cvA.width=W; cvA.height=H; }
  var g=cvA.getContext('2d');
  g.setTransform(dpr,0,0,dpr,0,0);
  var w=cssW, h=cssW*0.58;
  var ev=(a.eventShown&&a.event)?a.event:'none';
  /* tło innego świata: grafika intro + malowana ziemia z tekstur */
  if(typeof bgArtSoft!=='undefined'&&bgArtSoft)
    g.drawImage(bgArtSoft,0,0,w,h*0.62);
  else { g.fillStyle='#3a2438'; g.fillRect(0,0,w,h*0.62); }
  var gy=h*0.42;
  if(typeof TEX!=='undefined'&&TEX.sand&&TEX.sand.naturalWidth)
    g.drawImage(TEX.sand,0,gy,w,h-gy);
  else { g.fillStyle='#a87a48'; g.fillRect(0,gy,w,h-gy); }
  g.fillStyle='rgba(60,32,14,0.25)';
  g.fillRect(0,gy,w,2);
  function px(x){ return x*w; }
  function py(y){ return gy+(y-0.42)*(h-gy)/0.62; }
  function spr(img,x,y,height,flip,alpha){
    if(!img||!img.naturalWidth) return;
    var iw=height*img.naturalWidth/img.naturalHeight;
    g.save();
    if(alpha!=null) g.globalAlpha=alpha;
    g.translate(px(x),py(y));
    if(flip) g.scale(-1,1);
    g.drawImage(img,-iw/2,-height,iw,height);
    g.restore();
  }
  /* roślinność i głazy świata z istniejących propów, stałe miejsca;
     pusty świat jest martwy: tylko głazy i suche drzewo, bez składu */
  if(typeof PROPIMG!=='undefined'){
    if(ev==='empty'){
      spr(PROPIMG.deadtree,0.62,0.54,h*0.34,false,0.95);
      spr(PROPIMG.boulders,0.44,0.90,h*0.16,false,1);
      spr(PROPIMG.boulders,0.82,0.72,h*0.20,false,0.9);
    } else {
      spr(PROPIMG.acacia,0.30,0.52,h*0.34,false,0.95);
      spr(PROPIMG.pine,0.55,0.50,h*0.30,false,0.9);
      spr(PROPIMG.boulders,0.44,0.90,h*0.16,false,1);
      spr(PROPIMG.crystal,0.63,0.55,h*0.20,false,1);
      spr(PROPIMG.bush,0.20,0.88,h*0.14,false,1);
    }
  }
  /* pierścień wrót po lewej, skład świata po prawej (nie na pustym) */
  if(typeof loadSprite==='function'){
    spr(loadSprite('greengate'),0.075,0.72,h*0.52,false,1);
    if(ev!=='empty') spr(loadSprite('warehouse'),0.875,0.70,h*0.56,false,1);
  }
  if(ev==='pursuit'){
    /* czerwony pierścień alarmu wokół wrót: wróg pójdzie tędy za nami */
    g.strokeStyle='rgba(255,80,64,'+(0.45+0.35*Math.sin(now*5))+')';
    g.lineWidth=3;
    g.beginPath();
    g.ellipse(px(0.075),py(0.72)-h*0.26,h*0.17,h*0.29,0,0,7);
    g.stroke();
  }
  /* stos łupu przy składzie: kryształy żaropyłu i skrzynie;
     skarbiec bez straży ma ich więcej, artefakt świeci przy składzie */
  if(ev!=='empty'&&typeof PROPIMG!=='undefined')
    spr(PROPIMG.crystal,0.685,0.74,h*(ev==='artifact'?0.26:0.17),false,
      0.55+0.45*clamp(a.loot,0,1));
  if(ev==='artifact'){
    g.fillStyle='rgba(53,216,198,'+(0.16+0.10*Math.sin(now*4))+')';
    g.beginPath();
    g.ellipse(px(0.685),py(0.74)-h*0.13,h*0.11,h*0.16,0,0,7);
    g.fill();
  }
  if(ev!=='empty'&&typeof cargoSprite==='function'&&(a.loot>0.05||ev==='vault')){
    var cs=cargoSprite('spice'), box=h*0.13;
    g.drawImage(cs,px(0.715)-box/2,py(0.78)-box,box,box);
    if(ev==='vault'){
      g.drawImage(cs,px(0.665)-box/2,py(0.84)-box,box,box);
      g.drawImage(cs,px(0.745)-box/2,py(0.86)-box,box,box);
    }
  }
  if(ev==='settlers'&&typeof loadSprite==='function'){
    /* uwolnieni jeńcy/osadnicy czekają przy składzie (tragarze) */
    spr(loadSprite('porter'),0.615,0.84,h*0.26,false,1);
    if((a.settlers||1)>1) spr(loadSprite('porter-2'),0.655,0.88,h*0.26,false,1);
  }
  function unit(u,img,flip,height){
    if(u.dead){
      spr(img,u.x,u.y,height*0.55,flip,0.45);
      return;
    }
    var bob=Math.abs(Math.sin(now*5+u.x*20))*h*0.012;
    var lunge=u.cool>0.62?h*0.02:0;
    spr(img,u.x+(flip?-1:1)*lunge/w,u.y,height+bob,flip,1);
    if(u.flash>0){
      g.fillStyle='rgba(255,90,60,'+(u.flash*1.6)+')';
      g.beginPath();
      g.ellipse(px(u.x),py(u.y)-height*0.5,height*0.20,height*0.42,0,0,7);
      g.fill();
    }
    /* pasek zdrowia */
    var bw=h*0.16, frac=clamp(u.hp/u.maxhp,0,1);
    g.fillStyle='rgba(20,10,5,0.78)';
    g.fillRect(px(u.x)-bw/2,py(u.y)-height-h*0.035,bw,4);
    g.fillStyle=frac>0.35?'#82e28d':'#ff6250';
    g.fillRect(px(u.x)-bw/2,py(u.y)-height-h*0.035,bw*frac,4);
  }
  var units=[];
  a.def.forEach(function(d){
    units.push({u:d,img:typeof loadSprite==='function'
      ?loadSprite(['raider','raider-1','raider-2'][d.variant]):null,
      flip:true,height:h*0.30});
  });
  a.atk.forEach(function(u){
    units.push({u:u,img:typeof loadSprite==='function'
      ?loadSprite(u.type):null,flip:false,height:h*0.32});
  });
  units.sort(function(p,q){ return p.u.y-q.u.y; });
  units.forEach(function(e){ unit(e.u,e.img,e.flip,e.height); });
  if(ev==='storm'){
    /* burza popiołu: przyciemnienie i smugi popiołu (stała liczba,
       pozycje z czasu — bez alokacji cząstek na telefonie) */
    g.fillStyle='rgba(52,40,44,0.30)';
    g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(216,196,178,0.55)';
    g.lineWidth=2;
    g.beginPath();
    for(var si=0;si<26;si++){
      var sx=((si*0.173+now*0.55)%1.15-0.08)*w;
      var sy=((si*0.291)%1)*h;
      g.moveTo(sx,sy); g.lineTo(sx-w*0.07,sy+h*0.035);
    }
    g.stroke();
  }
}
(function(){
  var watch=document.getElementById('btnRaidWatch');
  if(watch) watch.addEventListener('click',function(){
    raidArenaVisible=true; renderGateRaid(true); arenaScrollIntoView();
  });
  var hide=document.getElementById('btnRaidHide');
  if(hide) hide.addEventListener('click',function(){
    raidArenaVisible=false; renderGateRaid(true);
  });
  var btnA=document.getElementById('btnRaidAssault');
  if(btnA) btnA.addEventListener('click',raidOrderAssault);
  var btnR=document.getElementById('btnRaidRetreat');
  if(btnR) btnR.addEventListener('click',raidOrderRetreat);
})();
