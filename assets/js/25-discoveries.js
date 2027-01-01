/* Żaropył — moduł JS 25: ✦ odkrycia, dziedziczenie lenna, biomy światów.
   Po misji nie robisz tego samego: lenno dziedziczy część budynków,
   ludzi i zapasów, a każda misja i chunk endless losuje 2–3
   wyjątkowe odkrycia tylko na ten etap — budynki, jednostki, łańcuch
   broni i światy przez wrota (wodny, zielony, lodowy, wulkaniczny)
   z własną ekonomią, zagrożeniami i synergiami z bramą.
   Karty odkryć widać w panelu Więcej → Brama, a kodeks odkryć
   pamięta wszystko, co już widziałeś. Efekty przez bldFx() i limity. */
"use strict";
var DISCOVERIES=[
 {id:'zbrojownia',ico:'⚔',kind:'łańcuch broni',name:'Zbrojownia pierścienia',
  desc:'odblokowuje budynek Zbrojowni w katalogu budowy: ruda → huta → kuźnia → zbrojownia → koszary; postawiona: szkolenie +8%, wojsko +4%, pełny łańcuch dokłada +10% szkolenia',
  fx:{train:0.04,soldier:0.02},gate:'Kuźnia pierścienia przy wrotach wzmacnia zbrojownię.'},
 {id:'jezdcy',ico:'♞',kind:'jednostka',name:'Jeźdźcy popielisk',
  desc:'muły bojowe z pogranicza: wojsko +10% szybciej, tragarze +3%',
  fx:{soldier:0.10,porter:0.03},gate:'Straż wrót daje jeźdźcom adresy popielisk.'},
 {id:'procarze',ico:'◎',kind:'jednostka',name:'Procarze Talu',
  desc:'sojusznicy spod popiołu: zasięg wież +0,4, hałas cichnie szybciej',
  fx:{tower:0.4,noiseDecay:0.10},gate:'Pieśń Talu przy wrotach przywołuje procarzy.'},
 {id:'straznicy',ico:'◉',kind:'jednostka',name:'Strażnicy wrót',
  desc:'garnizon pierścienia: banici 6% wolniej, zasięg wież +0,2',
  fx:{raiderSlow:0.06,tower:0.2},gate:'Synergia Straż wrót podwaja ich czujność.'},
 {id:'ruda',ico:'⛏',kind:'ekonomia',name:'Żyła rudy meteorytowej',
  desc:'kamieniołomy trafiają na żelazo z nieba: budowniczy +6%, produkcja +3%',
  fx:{builder:0.06,prod:0.03},gate:'Adres bramy wskazuje żyłę w nowym chunku.'},
 {id:'karawana',ico:'⚖',kind:'ekonomia',name:'Karawana światów',
  desc:'kupcy zza bramy na stałe w lenna: tragarze +7%, morale +3',
  fx:{porter:0.07,morale:3},gate:'Karawana bramna przy wrotach rośnie w siłę.'},
 {id:'krysztal',ico:'✦',kind:'ekonomia',name:'Kryształ gwiezdny',
  desc:'odłamek pierścienia w warsztatach: produkcja +5%, praca +3%',
  fx:{prod:0.05,work:0.03},gate:'Rezonans bramy ładuje kryształ.'},
 {id:'medycy',ico:'✚',kind:'jednostka',name:'Medycy Elowen',
  desc:'polowy lazaret przy drodze: morale +5, żywność starcza dłużej',
  fx:{morale:5,eatSave:0.03},gate:'Kaplica przy wrotach niesie ich pieśń.'},
 {id:'wodny',ico:'≋',kind:'świat',name:'Świat wodny: Morze Rosy',biome:'wodny',
  desc:'mgły znad morza rosy: pojemność wody +40, produkcja +3%; wilgoć przyciąga banitów',
  fx:{waterCap:40,prod:0.03},gate:'Rosa wrót łączy lenno z morzem.'},
 {id:'zielony',ico:'🌿',kind:'świat',name:'Zielony świat: Ogrody Talu',biome:'zielony',
  desc:'zielone ogrody za bramą: żywność starcza dłużej, morale +4',
  fx:{eatSave:0.06,morale:4},gate:'Talu otwiera ogrody rezonującej bramie.'},
 {id:'lodowy',ico:'❄',kind:'świat',name:'Lodowy świat: Cisza lodu',biome:'lodowy',
  desc:'mróz tłumi popieliska: hałas cichnie znacznie szybciej, picie zużywa mniej wody',
  fx:{noiseDecay:0.20,drinkSave:0.05},gate:'Lód na pierścieniu śpiewa ciszej.'},
 {id:'wulkaniczny',ico:'🌋',kind:'świat',name:'Świat wulkaniczny: Kuźnia głębi',biome:'wulkaniczny',
  desc:'żar głębi pod kuźniami: produkcja +6%, szkolenie +6%; ziemia drży głośniej',
  fx:{prod:0.06,train:0.06},gate:'Kuźnia pierścienia czerpie z głębi.'}
];
/* tint = barwa ziemi planszy tego świata (moduł 16 wypieka ją w teren,
   flora w module 17) — świat widać od pierwszego spojrzenia, nie tylko
   w logu; sprite'y budynków i ludzi zostają bez zmian */
var BIOMES={
 wodny:{name:'Świat wodny: Morze Rosy',ico:'≋',fx:{waterCap:30,prod:0.02},
   tint:'rgba(38,140,170,0.20)',
   chunk:'mgły Morza Rosy: +22 wody w cysternach',threat:'wilgoć przyciąga banitów'},
 zielony:{name:'Zielony świat: Ogrody Talu',ico:'🌿',fx:{eatSave:0.04,morale:3},
   tint:'rgba(64,150,80,0.20)',
   chunk:'ogrody Talu: +18 żywności od sojusznika',threat:'zapach ogrodów budzi ryjowca'},
 lodowy:{name:'Lodowy świat: Cisza lodu',ico:'❄',fx:{noiseDecay:0.16,drinkSave:0.04},
   tint:'rgba(190,220,240,0.24)',
   chunk:'cisza lodu: hałas −24%',threat:'mróz spowalnia prace na zewnątrz'},
 wulkaniczny:{name:'Świat wulkaniczny: Kuźnia głębi',ico:'🌋',fx:{prod:0.05,train:0.04},
   tint:'rgba(190,64,32,0.20)',
   chunk:'kuźnia głębi: +18 budulca i bogatsze złoża',threat:'ziemia drży: hałas +14%'},
 /* misja 9: nie kolejny biom, tylko wszystkie światy pod jednym
    sztandarem — barwa planszy miesza cztery światy ćwiartkami */
 burzowy:{name:'Świat burzy: Pustynia burz',ico:'🌪',fx:{prod:0.03,porter:0.03},
   tint:'rgba(232,180,90,0.20)',
   chunk:'wiatr pustyni: produkcja i tragarze szybsi',threat:'burze zasypują zapasy'},
 glebinowy:{name:'Świat głębi: Kopalnie głębin',ico:'⛏',fx:{builder:0.04,noiseDecay:0.08},
   tint:'rgba(70,52,96,0.20)',
   chunk:'chodniki głębi: budowa szybsza i ciszej',threat:'zawały grożą zapasom'},
 handlowy:{name:'Świat handlu: Miasto Gildii',ico:'✦',fx:{morale:3,porter:0.03},
   tint:'rgba(255,170,70,0.16)',
   chunk:'kontrakty miasta: morale i ruch kupców',threat:'Kazimir ściga się o daninę'},
 oblezny:{name:'Świat oblężenia: Twierdza',ico:'♜',fx:{tower:0.3,raiderSlow:0.04},
   tint:'rgba(88,94,116,0.18)',
   chunk:'mury twierdzy: wieże dalej widzą',threat:'fale banitów Seweryna'},
 frakcyjny:{name:'Świat frakcji: Arena sztandarów',ico:'⚔',fx:{morale:3,train:0.04},
   tint:'rgba(150,60,90,0.16)',
   chunk:'sztandary frakcji: morale i szkolenie',threat:'wojna frakcji i wyścig Kazimira'},
 zlaczone:{name:'Jedno lenno: światy połączone',ico:'🏰',
   fx:{waterCap:20,eatSave:0.03,noiseDecay:0.08,prod:0.03,morale:3},
   tint:'rgba(255,170,80,0.10)',
   chunk:'dorobek światów przechodzi pod jeden sztandar',
   threat:'Kazimir i banici idą wcześniej niż zwykle'}
};
/* stały świat każdej misji od 4 wzwyż (korekta Mar): misja 4 to
   pierwszy inny świat — wodny, potem zielony, wulkaniczny i lodowy,
   a misja 9 łączy światy w jedno lenno. Karta tego świata zawsze
   jest wśród odkryć misji, więc gracz wie, dokąd otworzyła się brama. */
var MISSION_WORLDS={m4:'wodny',m5:'zielony',m6:'wulkaniczny',
  m7:'lodowy',m8:'wulkaniczny',m9:'zlaczone',m10:'wodny',
  m11:'lodowy',m12:'wulkaniczny',m13:'wodny',m14:'burzowy',
  m15:'glebinowy',m16:'handlowy',m17:'oblezny',m18:'zielony',
  m19:'frakcyjny',m20:'zlaczone'};
function missionWorld(){
  return (S&&S.mission&&MISSION_WORLDS[S.mission])||null;
}
function discoveryById(id){
  for(var i=0;i<DISCOVERIES.length;i++) if(DISCOVERIES[i].id===id) return DISCOVERIES[i];
  return null;
}
function codexLoad(){
  try{ return JSON.parse(localStorage.getItem('zaropyl-codex')||'[]'); }catch(e){ return []; }
}
function codexAdd(ids){
  var codex=codexLoad(), changed=false;
  ids.forEach(function(id){ if(codex.indexOf(id)<0){ codex.push(id); changed=true; } });
  if(changed){ try{ localStorage.setItem('zaropyl-codex',JSON.stringify(codex)); }catch(e){} }
  return codex;
}
function missionNum(){
  if(!S||!S.mission||typeof CAMPAIGN==='undefined') return 0;
  for(var i=0;i<CAMPAIGN.length;i++) if(CAMPAIGN[i].id===S.mission) return i+1;
  return 0;
}
/* korekta Mar: inne światy i łączenie lenna później — misje 1–3 uczą
   podstaw (bez kart światów), misja 4 to pierwszy inny świat,
   misja 9 łączy światy w jedno lenno */
function worldsUnlocked(){
  return !S||!S.mission||missionNum()>=4;
}
function seededPick(seedStr,count){
  var h=2166136261;
  for(var i=0;i<seedStr.length;i++){ h^=seedStr.charCodeAt(i); h=Math.imul(h,16777619); }
  var pool=DISCOVERIES.filter(function(d){
    return worldsUnlocked()||d.kind!=='świat';
  }), out=[];
  while(out.length<count&&pool.length){
    h=Math.imul(h^ (h>>>13),1274126177)>>>0;
    out.push(pool.splice(h%pool.length,1)[0].id);
  }
  return out;
}
function drawDiscoveries(seedStr,label,forceWorld){
  var count=2+(seededPick(seedStr+'#n',1)[0].length%2);
  S.discoveries=seededPick(seedStr,count);
  /* świat misji/chunka ma swoją kartę na pewno: przy łączeniu światów
     (misja 9) wchodzą karty wodna i zielona, reszta losuje się dalej */
  var forced=forceWorld==='zlaczone'?['wodny','zielony']:
    (forceWorld&&discoveryById(forceWorld)?[forceWorld]:[]);
  forced.forEach(function(id){
    if(S.discoveries.indexOf(id)>=0) return;
    var slot=S.discoveries.length-1;
    while(slot>0&&forced.indexOf(S.discoveries[slot])>=0) slot--;
    S.discoveries[slot]=id;
  });
  if(forced.length&&S.discoveries.length<3&&forceWorld==='zlaczone')
    S.discoveries.push(seededPick(seedStr+'#extra',3)
      .filter(function(id){return S.discoveries.indexOf(id)<0;})[0]);
  codexAdd(S.discoveries);
  S.discoveries.forEach(function(id){
    var d=discoveryById(id);
    log('✦ KARTA ODKRYCIA ('+label+'): '+d.ico+' '+d.name+' — '+d.desc+'.');
  });
  hintFlash('✦ Odkrycia na ten etap: '+S.discoveries.map(function(id){
    var d=discoveryById(id); return d.ico+' '+d.name; }).join(' · ')+' (panel Więcej → Brama)');
  renderDiscoveries();
  /* karta Zbrojowni odblokowuje budynek w katalogu od razu */
  if(typeof refreshBuildCatalog==='function') refreshBuildCatalog();
}
function biomeFor(seedNum,stage){
  var keys=['wodny','zielony','lodowy','wulkaniczny']; /* chunki endless: światy z kartami odkryć */
  var h=Math.imul((seedNum||1)^(stage*2654435761),1274126177)>>>0;
  return keys[h%keys.length];
}
function weaponChain(){
  var has=function(t){ return S.buildings.some(function(b){return b.built&&b.type===t;}); };
  var stages=[
    {name:'ruda (kamieniołom)',ok:has('quarry')},
    {name:'huta żaropyłu',ok:has('refinery')},
    {name:'kuźnia',ok:has('kuznia')||has('cegielnia')},
    {name:'zbrojownia (budynek z odkrycia)',ok:has('zbrojownia')},
    {name:'koszary',ok:has('barracks')}];
  return {stages:stages,full:stages.every(function(s){return s.ok;})};
}
function discoveryFx(){
  var fx={};
  if(!S) return fx;
  /* wołane z bldFx() przy każdym przeliczeniu efektów (co 0,5 s):
     pętle for i cache'owane klucze fx zamiast forEach/Object.keys,
     kolejność dodawania bez zmian (pages26) */
  var disc=S.discoveries||[];
  for(var i=0;i<disc.length;i++){
    var d=discoveryById(disc[i]); if(!d) continue;
    var keys=d._fxKeys||(d._fxKeys=Object.keys(d.fx));
    for(var j=0;j<keys.length;j++){ var k=keys[j]; fx[k]=(fx[k]||0)+d.fx[k]; }
  }
  /* pełny łańcuch broni jednym skanem budynków: weaponChain()
     buduje listę etapów z nazwami pod UI, a tu liczy się tylko
     .full — ten sam warunek, bez alokacji co przeliczenie */
  var hasQ=false,hasR=false,hasK=false,hasZ=false,hasB=false;
  var blds=S.buildings||[];
  for(var wi=0;wi<blds.length;wi++){
    var wb=blds[wi]; if(!wb.built) continue;
    if(wb.type==='quarry') hasQ=true;
    else if(wb.type==='refinery') hasR=true;
    else if(wb.type==='kuznia'||wb.type==='cegielnia') hasK=true;
    else if(wb.type==='zbrojownia') hasZ=true;
    else if(wb.type==='barracks') hasB=true;
  }
  if(hasQ&&hasR&&hasK&&hasZ&&hasB)
    fx.train=(fx.train||0)+0.10;
  if(S.biome&&BIOMES[S.biome]){
    var bm=BIOMES[S.biome], bf=bm.fx;
    var bkeys=bm._fxKeys||(bm._fxKeys=Object.keys(bf));
    for(var bi=0;bi<bkeys.length;bi++){ var bk=bkeys[bi]; fx[bk]=(fx[bk]||0)+bf[bk]; }
  }
  return fx;
}
/* ---------- dziedziczenie lenna między misjami ---------- */
function saveInheritance(){
  if(!S||!S.mission) return;
  var snap={
    from:S.mission,
    buildings:S.buildings.filter(function(b){return b.built;}).map(function(b){return b.type;}),
    porters:S.porters.length, soldiers:S.soldiers.length,
    water:Math.floor(S.water), food:Math.floor(S.food),
    stone:Math.floor(S.stone), spice:S.spice};
  try{ localStorage.setItem('zaropyl-inherit',JSON.stringify(snap)); }catch(e){}
}
function applyInheritance(){
  if(!S||!S.mission) return;
  if(missionNum()<9) return; /* łączenie lenna dopiero w misji 9 */
  var snap=null;
  try{ snap=JSON.parse(localStorage.getItem('zaropyl-inherit')||'null'); }catch(e){}
  if(!snap||snap.from===S.mission) return;
  var notes=[];
  var merge=missionNum()>=9;
  var wAdd=Math.min(merge?55:30,Math.round(snap.water*(merge?0.6:0.35)));
  var fAdd=Math.min(merge?48:26,Math.round(snap.food*(merge?0.6:0.35)));
  var sAdd=Math.min(merge?38:20,Math.round(snap.stone*(merge?0.65:0.4)));
  if(wAdd>0){ S.water=Math.min(waterCap(),S.water+wAdd); notes.push('+'+wAdd+' wody'); }
  if(fAdd>0){ S.food=Math.min(foodCap(),S.food+fAdd); notes.push('+'+fAdd+' żywności'); }
  if(sAdd>0){ S.stone+=sAdd; notes.push('+'+sAdd+' budulca'); }
  var extraPorters=clamp(Math.floor(snap.porters/3),0,merge?5:3);
  for(var i=0;i<extraPorters;i++) spawnPorter(8.5,9);
  if(extraPorters) notes.push('+'+extraPorters+' tragarzy z dawnego lenna');
  /* część budynków zostaje: do dwóch, przy drodze do składu,
     z dociągniętą automatyczną drogą — nowa misja dokłada problem,
     nie kasuje dorobku */
  var prefer=['icecistern','lavaforge','boatport','stormmill','deepmine','guildbank','keep','greengate','arena','bakery','greenhouse','cistern','quarry','refinery','tower','barracks','zbrojownia','house','wind'];
  var inherited=[];
  prefer.forEach(function(type){
    if(inherited.length>=(merge?4:2)) return;
    if(snap.buildings.indexOf(type)<0) return;
    if(type==='wind'&&buildingsOf('wind').length) return;
    var wh=firstBuilding('warehouse'); if(!wh) return;
    var best=null,bd=1e9;
    for(var y=1;y<GH-1;y++)for(var x=1;x<GW-1;x++){
      var info=placementInfo(type,x,y);
      if(!info.ok) continue;
      var d=dist(x,y,wh.x,wh.y);
      if(d<bd){ bd=d; best=[x,y,info]; }
    }
    if(!best) return;
    var plan=(typeof planAutoRoad==='function')?planAutoRoad(best[0],best[1]):null;
    if(plan&&plan.length){ plan.forEach(function(t){ S.roads[t[0]+','+t[1]]=true; });
      _roadVersion++; /* cache isRoad/łączności musi widzieć nowe drogi */ }
    var nb=makeBuilding(type,best[0],best[1]);
    nb.flash=1;
    S.buildings.push(nb); _bldVersion++; S.connDirty=true; terrainDirty=true;
    inherited.push(DEFS[type].name);
  });
  if(inherited.length) notes.push('budynki po dawnym lenna: '+inherited.join(', '));
  if(notes.length){
    log('🏰 ŁĄCZENIE ŚWIATÓW W JEDNO LENNO: dorobek dawnych światów przechodzi pod jeden sztandar — '+notes.join(' · ')+'.');
    hintFlash('🏰 Łączenie światów w jedno lenno: '+notes.join(' · '));
  }
}
/* start gry/misji/endless: odkrycia na ten etap + dziedzictwo */
function applyStartSystems(){
  if(!S||!S.started) return;
  if(S.mission){
    applyInheritance();
    var mw=missionWorld();
    drawDiscoveries('mission:'+S.mission,'misja',mw);
    if(worldsUnlocked()){
      S.biome=mw||biomeFor(hashStr(S.mission),missionNum());
      terrainDirty=true; /* barwa i flora planszy świata (moduły 16–17) */
      var bb=BIOMES[S.biome];
      log('◉ '+(missionNum()===4?'PIERWSZY INNY ŚWIAT: ':'Świat za bramą: ')+
        bb.ico+' '+bb.name+' — '+bb.chunk+'; zagrożenie: '+bb.threat+'.');
      if(missionNum()===9)
        log('🏰 Misja 9: światy łączą się w jedno lenno — dziedzictwo, synergie wrót i odkrycia działają razem.');
      renderDiscoveries();
    } else {
      log('⚔ Misje 1–3 uczą podstaw lenna. Inne światy otworzy brama w misji 4, a łączenie światów w jedno lenno nastąpi w misji 9.');
    }
  } else if(S.endless){
    S.biome=biomeFor(S.endless.seedNum,1);
    terrainDirty=true;
    drawDiscoveries('endless:'+S.endless.seed+':1','endless etap 1',S.biome);
    log('◉ Brama wskazuje pierwszy świat: '+BIOMES[S.biome].ico+' '+BIOMES[S.biome].name+
      ' — '+BIOMES[S.biome].chunk+'; uwaga: '+BIOMES[S.biome].threat+'.');
  } else {
    S.biome=null;
    drawDiscoveries('free:'+S.scenario+':'+Math.floor(S.t),'wolna gra');
  }
  renderDiscoveries();
}
/* nowy chunk endless: nowy biom świata i świeże karty odkryć */
function applyChunkSystems(stage){
  if(!S||!S.endless) return;
  S.biome=biomeFor(S.endless.seedNum,stage);
  terrainDirty=true; /* nowy świat = nowa barwa i flora całej planszy */
  var b=BIOMES[S.biome];
  if(S.biome==='wodny') S.water=Math.min(waterCap(),S.water+22);
  else if(S.biome==='zielony') S.food=Math.min(foodCap(),S.food+18);
  else if(S.biome==='lodowy') S.noise=Math.max(0,S.noise-24);
  else if(S.biome==='wulkaniczny'){ S.stone+=18; S.noise=clamp(S.noise+14,0,100); }
  log('◉ NOWY ŚWIAT ZA CHUNKIEM: '+b.ico+' '+b.name+' — '+b.chunk+'; zagrożenie: '+b.threat+'.');
  drawDiscoveries('endless:'+S.endless.seed+':'+stage,'endless etap '+stage,S.biome);
}
/* ---------- karty odkryć i kodeks w panelu Bramy ---------- */
function renderDiscoveries(){
  var box=document.getElementById('discBox'); if(!box||!S) return;
  var codex=codexLoad();
  var chain=weaponChain();
  var html='<h4>✦ Odkrycia tego etapu</h4>';
  if(S.biome&&BIOMES[S.biome])
    html+='<p class="fine">Świat za bramą: <b>'+BIOMES[S.biome].ico+' '+BIOMES[S.biome].name+
      '</b> — '+BIOMES[S.biome].chunk+'; zagrożenie: '+BIOMES[S.biome].threat+'.</p>';
  html+='<div class="discGrid">'+(S.discoveries||[]).map(function(id){
    var d=discoveryById(id); if(!d) return '';
    return '<div class="discCard"><b>'+d.ico+' '+d.name+'</b><span class="discKind">'+d.kind+
      ' · tylko ten etap</span><p>'+d.desc+'</p><p class="discGate">◉ '+d.gate+'</p></div>';
  }).join('')+'</div>';
  html+='<p class="fine">⚔ Łańcuch broni: '+chain.stages.map(function(s){
    return (s.ok?'✓ ':'○ ')+s.name; }).join(' → ')+
    (chain.full?' — pełny łańcuch: szkolenie +10% ekstra.':
      ((S.discoveries||[]).indexOf('zbrojownia')>=0&&
       !S.buildings.some(function(b){return b.type==='zbrojownia';})
        ?' — postaw Zbrojownię z katalogu budowy (✦ odkrycie tego etapu).':''))+'</p>';
  html+='<h4>📖 Kodeks odkryć ('+codex.length+'/'+DISCOVERIES.length+')</h4>'+
    '<p class="fine">'+DISCOVERIES.map(function(d){
      return codex.indexOf(d.id)>=0?(d.ico+' '+d.name):'？ nieznane odkrycie';
    }).join(' · ')+'</p>';
  box.innerHTML=html;
}
/* szczegóły misji w menu pokazują świat misji (moduł 15 ładuje się
   przed tym modułem, więc odświeżamy listę raz po załadowaniu) */
if(typeof buildSelectors==='function') buildSelectors();
