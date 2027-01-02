/* Żaropył — moduł JS 7/22: 07-state-paths.js
   stan gry, sieć dróg, automatyczna droga, ścieżki BFS, dziennik.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- stan gry ---------- */
var S;
function newGame(scenarioId,modeId,opponentId,missionId){
  var sc=SCENARIOS[scenarioId||chosenScenario]||SCENARIOS.lenno;
  var md=MODES[modeId||chosenMode]||MODES.standard;
  var mission=missionId?missionById(missionId):null;
  /* ♾ endless (moduł 23): mapa mogła urosnąć chunkami w poprzedniej
     grze — każda nowa gra zaczyna od bazowych 48×34, a chunkami
     rośnie tylko tryb endless w wolnej grze (nie kampania).
     Seed świata zmienia teren bazowy i wszystkie chunki, więc ten
     sam seed u znajomego daje ten sam świat (duch rywala). */
  GW=48; GH=34;
  if(_bfsPrev.length!==GW*GH){
    _bfsPrev=new Int16Array(GW*GH); _bfsSeen=new Int32Array(GW*GH);
    _bfsQueue=new Int16Array(GW*GH); _bfsGen=0;
  }
  var endlessInit=null, scEff=sc;
  if(!mission&&typeof chosenEndless!=='undefined'&&chosenEndless){
    /* seed zawsze w alfabecie kodu ZAR1 (bez kropek i spacji),
       inaczej własny kod ducha nie dałby się wczytać u znajomego */
    var seedTxt=(typeof chosenSeed!=='undefined'&&chosenSeed)
      ?String(chosenSeed).trim().replace(/[^A-Za-z0-9_-]/g,'').slice(0,24):'';
    if(!seedTxt) seedTxt='tharune-'+Math.floor(Math.random()*90000+10000);
    /* duch tylko przy tym samym świecie: seed, plansza, tryb
       i przeciwnik z kodu — zmiana planszy po imporcie nie może
       po cichu ścigać ducha z innej gry */
    var ghostOk=(typeof ghostTarget!=='undefined'&&ghostTarget&&
      ghostTarget.seed===seedTxt&&
      ghostTarget.scenario===(scenarioId||chosenScenario)&&
      ghostTarget.mode===(modeId||chosenMode)&&
      ghostTarget.opponent===(opponentId||chosenOpponent))?ghostTarget:null;
    endlessInit={seed:seedTxt,seedNum:hashStr(seedTxt),stage:1,dirs:[],
      factions:[],directorT:75,expandCd:0,gw:GW,gh:GH,events:0,
      ghost:ghostOk};
    scEff={}; for(var _k in sc) scEff[_k]=sc[_k];
    scEff.seed=endlessInit.seedNum;
  }
  genTerrain(scEff);
  S = {
    t:0, tick:0, speed:1, paused:true, over:false, won:false, started:false,
    scenario:scenarioId||chosenScenario, mode:modeId||chosenMode,
    opponent:opponentId||chosenOpponent, mission:mission?mission.id:null,
    endless:endlessInit,
    missionDone:{}, maxNoise:0, expedition:null, expeditionCd:0,
    gateRaid:null, gateRaidCd:0, gateRaids:0, raidRepApplied:false,
    raidRetaliationT:0, raidRetaliationN:0, raidPursuit:false, /* wyprawy łupieżcze + pościg przez wrota (moduł 27) */
    rival:{spice:0,influence:34,strategy:'rozpoznanie',difficulty:1,thinkT:4,actT:14,feast:0,
      tributeUses:0,tributeCd:0,convoyT:0,warn50:false,warn75:false,warn90:false},
    metrics:{builds:0,roads:0,towers:0,economy:0,firstSpiceT:null,style:'nieznany',skill:0.5},
    goal:mission?mission.goal:Math.round(sc.goal*md.goalMul), noiseMul:md.noiseMul, raidsOn:md.raids,
    priority:'balanced',
    rngState:(endlessInit?endlessInit.seedNum:sc.seed)>>>0,
    water:sc.water, food:sc.food, stone:sc.stone, spice:0, noise:0, thirst:45, morale:85,
    buildings:[], roads:{}, queue:[], porters:[], soldiers:[], raiders:[], projectiles:[],
    militaryMode:'guard', trainType:'knight', selSoldiers:[], pendingOrder:null, patrolFirst:null,
    formation:'line', groups:{}, storySeen:{}, storyQueue:[], storyT:0, nameSeq:0,
    floats:[], parts:[], pulses:[],
    tool:null, hover:null, selected:null,
    worm:{state:'sleep', x:GW-2, y:10, tx:GW-6, ty:10, trail:[], timer:0},
    respawn:[], drinkT:0, eatT:0, jobT:0, connT:0, moraleT:0,
    nextRaidT:Math.round(sc.raidT*(md.raidMul||1)), raidWarned:false, harvestPaused:false, raidCount:0, lastHurtT:-999,
    stats:{loads:0, eaten:0, built:0, raids:0, stolen:0, raidersStopped:0, rawDelivered:0, foodDelivered:0, gateRaids:0, gateLootSpice:0, gateFallen:0, gateEvents:0},
    flags:{refinery:false, firstRaw:false, firstSpice:false, warned70:false, half:false},
    alarm:false, lastAttack:null, idleIdx:0, milestoneTier:0,
    heroRespawn:0, heroLevel:1, heroXp:0, popularity:52, popWhy:'', popT:0,
    commandLog:[], connDirty:true, connRoads:{}, history:[], histT:0, beacon:null,
    discoveries:[], biome:null, gateCharge:0, /* odkrycia, świat za bramą, ładunek adresu (moduły 24–25) */
    buildWaterNet:0, recruitFoodNet:0, /* jednorazowe wydatki — bilans HUD je pomija */
    tut:{active:false, step:0}
  };
  function addB(type,x,y){ var b=makeBuilding(type,x,y); S.buildings.push(b); return b; }
  addB('warehouse',8,7);
  addB('house',5,4);
  addB('wind',5,10);
  var r;
  for(r=5;r<=(sc.roadEnd||15);r++) S.roads[r+',9']=true;
  for(r=5;r<=7;r++)  S.roads[r+',6']=true;
  for(r=6;r<=9;r++)  S.roads['7,'+r]=true;
  S.roads['8,6']=true; S.roads['9,6']=true; S.roads['10,6']=true; S.roads['10,7']=true; S.roads['10,8']=true;
  for(var i=0;i<4;i++) spawnPorter(8.5,9);
  S.builder={name:'Tomasz z Ciosu',x:7,y:9,path:[],job:null,buildT:0,phase:'idle',bob:0,dir:1,ownerId:0};
  S.mods=null; S.eventShown=false;
  /* Misja 1 uczy obiegu huta -> oranżeria: zapas żywności ma starczyć
     na spokojną realizację celów po kolei, bez kryzysu głodu przed
     pierwszą oranżerią (6 ludzi je 1/26 s: 36 żywności = ~2,5 min) */
  if(mission&&mission.id==='m1') S.food+=20;
  /* Misja 2 dokłada cysternę, oranżerię i chaty: +12 żywności daje
     czas postawić oranżerię przed chatami bez zjazdu morale do zera */
  if(mission&&mission.id==='m2') S.food+=12;
  /* Misja 7 wymaga dwóch koszar i trzech wież, zanim danina ruszy
     pełnym tempem. +12 wody to jedna beczka i pół zapasu na etap
     budowy; nie usuwa presji rywala, ale pętla wieża rosy →
     tragarz → skład ma czas domknąć się przed kryzysem. */
  if(mission&&mission.id==='m7') S.water+=12;
  if(mission&&typeof applyCampMods==='function') applyCampMods();
  spawnHero();
  if(S.opponent==='ai'&&PLAYER_PROFILE.games>0){
    S.rival.difficulty=clamp(0.8+PLAYER_PROFILE.avgRate*0.10,0.75,1.3);
    log('Rywal pamięta twój styl: '+(PLAYER_PROFILE.lastStyle||'nieznany')+' ('+PLAYER_PROFILE.games+' gier). Dostosuje taktykę.');
  }
  terrainDirty=true;
  /* nowa gra = czysty lektor i cofanie: cooldowny i zamówienia z poprzedniej
     rozgrywki nie mogą blokować komentarzy ani cofać cudzych budów */
  if(typeof resetNarrator==='function') resetNarrator();
  if(typeof resetEchoState==='function') resetEchoState();
  if(typeof undoStack!=='undefined'){ undoStack=[];
    var _ut=document.getElementById('btnUndo'); if(_ut)_ut.hidden=true; }
  if(typeof trendHist!=='undefined'){ trendHist=[]; prevSpiceHud=0; }
  if(mission){
    log('⚔ Misja kampanii: '+mission.title+
      (mission.title===sc.name?'':' ('+sc.name+')')+'. Cele: '+
      mission.obj.map(function(o){return objLabel(objParts(o));}).join(' · ')+'.');
  } else if(S.endless){
    log('♾ Endless: '+sc.name+', seed „'+S.endless.seed+'”. Etap 1: danina '+S.goal+
      ' — potem mapa urośnie o chunk, a cel wzrośnie. Koniec gry tylko przez wyschnięcie.');
    if(S.endless.ghost) log('👻 Duch rywala na tym seedzie: etap '+S.endless.ghost.stage+
      ', żaropył '+S.endless.ghost.spice+' w czasie '+Math.floor(S.endless.ghost.t/60)+':'+
      (Math.floor(S.endless.ghost.t%60)<10?'0':'')+Math.floor(S.endless.ghost.t%60)+'. Pobić go!');
  } else log('Lenno nadane: '+sc.name+'. Zbuduj hutę żaropyłu przy drodze.');
  if(typeof resetFog==='function') resetFog();
  if(typeof refreshBuildCatalog==='function') refreshBuildCatalog();
}
function makeBuilding(type,x,y){
  return {type:type,x:x,y:y,built:true,ownerId:0,barrels:0,crates:0,blocks:0,grain:0,prodT:6,raw:0,refined:0,procT:0,trainT:3,
          resB:0,resR:0,resF:0,resS:0,resG:0,inRaw:0,inGrain:0,coolT:0,connKnown:null,flash:0,fxBuf:{},fxRes:{},
          seed:hash(x*7+type.length,y*13)};
}
function spawnPorter(x,y){
  S.nameSeq=(S.nameSeq||0)+1;
  S.porters.push({name:PORTER_NAMES[(S.nameSeq-1)%PORTER_NAMES.length],x:x+(simRandom()-0.5)*0.6,y:y+(simRandom()-0.5)*0.4,path:[],job:null,phase:'idle',
    cargo:null,amount:0,harvestT:0,bob:simRandom()*6,dir:1,ownerId:0,prevPhase:null});
}
function waterCap(){ var c=80; S.buildings.forEach(function(b){ if(!b.built)return; if(b.type==='cistern')c+=90; if(b.type==='warehouse')c+=60; }); return c+(bldFx().waterCap||0); }
function foodCap(){ return 80+(typeof S!=='undefined'&&S&&S.buildings?(bldFx().foodCap||0):0); }
function peopleCount(){ return S.porters.length+S.soldiers.length+1; }
function workFactor(){ return (0.62+0.38*(S.morale/100))*(1+(bldFx().work||0))*((S.workBoostT>0)?1.15:1); }
/* siatka pól budynków: buildingAt jest wołane z BFS (anyWalk,
   builderWalk) dla każdego węzła trasy — liniowy skan budynków
   mnożył koszt przydziału zleceń na telefonie. Odbudowa tylko po
   postawieniu/rozebraniu budynku (_bldVersion) lub nowej grze. */
var _bldVersion=0,_bldGrid=null,_bldGridFor=null,_bldGridVer=-1;
function buildingAt(x,y){
  if(!inMap(x,y)) return null;
  if(_bldGridFor!==S.buildings||_bldGridVer!==_bldVersion){
    _bldGrid=new Array(GW*GH); _bldGridFor=S.buildings; _bldGridVer=_bldVersion;
    for(var i=0;i<S.buildings.length;i++){ var b=S.buildings[i];
      for(var dy=0;dy<2;dy++) for(var dx=0;dx<2;dx++){
        var gx=b.x+dx, gy=b.y+dy;
        if(gx>=0&&gy>=0&&gx<GW&&gy<GH&&!_bldGrid[gy*GW+gx]) _bldGrid[gy*GW+gx]=b;
      } }
  }
  return _bldGrid[y*GW+x]||null;
}
function queuedAt(x,y){ for(var i=0;i<S.queue.length;i++){ var q=S.queue[i]; if(q.kind==='building'&&x>=q.x&&x<q.x+2&&y>=q.y&&y<q.y+2) return q; if(q.kind==='road'&&q.x===x&&q.y===y) return q; } return null; }
var _roadVersion=0,_roadGrid=null,_roadGridFor=null,_roadGridVer=-1;
function isRoad(x,y){
  if(!inMap(x,y)) return false;
  if(_roadGridFor!==S.roads||_roadGridVer!==_roadVersion){
    _roadGrid=new Uint8Array(GW*GH); _roadGridFor=S.roads; _roadGridVer=_roadVersion;
    for(var k in S.roads){ var c=k.indexOf(',');
      var rx=+k.slice(0,c), ry=+k.slice(c+1);
      if(rx>=0&&ry>=0&&rx<GW&&ry<GH) _roadGrid[ry*GW+rx]=1; }
  }
  return !!_roadGrid[y*GW+x];
}
function firstBuilding(type){ for(var i=0;i<S.buildings.length;i++) if(S.buildings[i].type===type&&S.buildings[i].built) return S.buildings[i]; return null; }
function buildingsOf(type){ return S.buildings.filter(function(b){return b.type===type&&b.built;}); }
function nearestWarehouse(x,y){
  var best=null,bd=1e9;
  buildingsOf('warehouse').forEach(function(w){ var d=dist(x,y,w.x+0.5,w.y+0.5); if(d<bd){bd=d;best=w;} });
  return best;
}

/* ---------- łączność drogowa (cache) ---------- */
function adjacentTiles(x,y){ /* pola przyległe do footprintu 2x2, tylko boki */
  return [[x-1,y],[x-1,y+1],[x+2,y],[x+2,y+1],[x,y-1],[x+1,y-1],[x,y+2],[x+1,y+2]];
}
function refreshConnectivity(){
  S.connRoads={};
  var q=[], qHead=0;
  buildingsOf('warehouse').forEach(function(w){
    adjacentTiles(w.x,w.y).forEach(function(t){
      if(isRoad(t[0],t[1])&&!S.connRoads[t[0]+','+t[1]]){ S.connRoads[t[0]+','+t[1]]=true; q.push(t); }
    });
  });
  while(qHead<q.length){
    var c=q[qHead++];
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
      var nx=c[0]+d[0], ny=c[1]+d[1];
      if(isRoad(nx,ny)&&!S.connRoads[nx+','+ny]){ S.connRoads[nx+','+ny]=true; q.push([nx,ny]); }
    });
  }
  S.connDirty=false;
  connVersion++;
}
function ensureConn(){ if(S.connDirty) refreshConnectivity(); }
/* Wynik łączności i wejścia budynku cache'owany do następnej zmiany
   sieci dróg (connVersion): rysunek pytał o to każdy budynek co
   klatkę, alokując tablice sąsiadów i filtrując je od zera.
   WeakMap, więc cache nie trafia do autosave'a. */
var connVersion=0;
var _connCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
function buildingConnInfo(b){
  ensureConn();
  if(_connCache){
    var hit=_connCache.get(b);
    if(hit&&hit.v===connVersion) return hit;
  }
  var adj=adjacentTiles(b.x,b.y), connTiles=[], roadTiles=[];
  for(var i=0;i<adj.length;i++){
    var t=adj[i];
    if(S.connRoads[t[0]+','+t[1]]) connTiles.push(t);
    if(isRoad(t[0],t[1])) roadTiles.push(t);
  }
  var tiles=connTiles.length?connTiles:roadTiles, ent=null, bd=1e9;
  for(var j=0;j<tiles.length;j++){
    var d=dist(b.x+0.5,b.y+0.5,tiles[j][0],tiles[j][1]);
    if(d<bd){ bd=d; ent=tiles[j]; }
  }
  var info={v:connVersion,conn:b.type==='warehouse'||connTiles.length>0,
            connTiles:connTiles,ent:ent};
  if(_connCache) _connCache.set(b,info);
  return info;
}
function buildingConnected(b){
  if(b.type==='warehouse') return true;
  return buildingConnInfo(b).conn;
}
function connectedRoadTilesFor(b){
  return buildingConnInfo(b).connTiles;
}
function entranceTile(b){ /* wejście budynku: najbliższa droga sieci (jak pattern entry w KaM) */
  return buildingConnInfo(b).ent;
}
function roadConnectsAt(x,y){ /* czy nowa droga w tym miejscu połączy się z siecią składu */
  ensureConn();
  if(S.connRoads[x+','+y]) return true;
  var near=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
  for(var i=0;i<near.length;i++) if(S.connRoads[near[i][0]+','+near[i][1]]) return true;
  var w=firstBuilding('warehouse');
  if(w&&adjacentTiles(w.x,w.y).some(function(t){return t[0]===x&&t[1]===y;})) return true;
  return false;
}
function placementInfo(tool,x,y){
  /* wspólna prawda dla ducha budynku, podpowiedzi i walidacji komend */
  if(tool==='road'){
    if(!inMap(x,y)) return {ok:false,reason:'poza mapą'};
    if(typeof fogExplored==='function'&&!fogExplored(x,y))
      return {ok:false,reason:'nieodkryta ziemia w mgle wojny — najpierw wyślij zwiad: kasztelana albo wojsko (rozkaz ➜ Idź)'};
    if(isSand(x,y)) return {ok:false,reason:'drogi buduje się tylko na skale — na popielisko tragarze wychodzą z końca drogi'};
    if(isRoad(x,y)) return {ok:false,reason:'tu już jest droga'};
    if(buildingAt(x,y)) return {ok:false,reason:'pole zajęte przez budynek'};
    if(queuedAt(x,y)) return {ok:false,reason:'droga już zamówiona'};
    return {ok:true,connected:roadConnectsAt(x,y),
            reason:roadConnectsAt(x,y)?'połączona z siecią składu':'odcięta od sieci — dociągnij ją do istniejącej drogi'};
  }
  if(tool==='demolish') return {ok:true,reason:'stuknij drogę, budynek albo plac budowy'};
  var def=DEFS[tool];
  /* ludzie NIE blokują zamówienia budynku (test kampanii: proponowane
     dobre pole stawało się „zajęte”, bo tragarz wszedł na nie przed
     stuknięciem ✓ Postaw, a banita w mgle zdradzał się komunikatem).
     Po ukończeniu budowy resolveBuildingCollision wypycha postacie
     spod bryły, więc plac z człowiekiem jest bezpieczny. */
  for(var dy=0;dy<2;dy++)for(var dx=0;dx<2;dx++){
    var tx=x+dx,ty=y+dy;
    if(!inMap(tx,ty)) return {ok:false,reason:'poza mapą'};
    if(typeof fogExplored==='function'&&!fogExplored(tx,ty))
      return {ok:false,reason:'nieodkryta ziemia w mgle wojny — najpierw wyślij zwiad: kasztelana albo wojsko (rozkaz ➜ Idź)'};
    if(isSand(tx,ty)) return {ok:false,reason:'budować można tylko na skale (wolne pole 2×2)'};
    if(isRoad(tx,ty)) return {ok:false,reason:'na drodze nie zbudujesz — wybierz wolną skałę obok'};
    if(buildingAt(tx,ty)||queuedAt(tx,ty)) return {ok:false,reason:'miejsce zajęte'};
  }
  if(S.water<def.cost) return {ok:false,connected:false,reason:'za mało wody (koszt '+def.cost+')'};
  if(S.stone<(def.stone||0)) return {ok:false,connected:false,reason:'za mało budulca (koszt '+(def.stone||0)+' kamienia — zbuduj kamieniołom)'};
  ensureConn();
  var connected=adjacentTiles(x,y).some(function(t){ return !!S.connRoads[t[0]+','+t[1]]; });
  if(tool==='warehouse') connected=true;
  return {ok:true,connected:connected,
          reason:connected?'przy drodze do składu — tragarze dojdą':'BRAK drogi do składu — budynek będzie stał bezczynnie, dopóki nie dociągniesz drogi'};
}
function canPlace(type,x,y){ return placementInfo(type,x,y).ok; }

/* ---------- automatyczna droga: budynek z drogą w jednym ----------
   Pole odległości od sieci składu (0-1 BFS): istniejące i zamówione drogi
   kosztują 0, nowe pole drogi 1. Z niego wynika najkrótsza trasa, którą
   budowniczy dociągnie sam po postawieniu budynku — gracz nie musi już
   osobno malować drogi do każdego budynku. Limit długości chroni przed
   kolejką na pół mapy przy budynku postawionym na drugim końcu lenna. */
var AUTO_ROAD_MAX=18;
function roadableTile(x,y,exclude){
  if(!inMap(x,y)||!isRock(x,y)) return false;
  if(typeof fogExplored==='function'&&!fogExplored(x,y)&&!isRoad(x,y)) return false;
  if(exclude&&x>=exclude[0]&&x<exclude[0]+2&&y>=exclude[1]&&y<exclude[1]+2) return false;
  if(buildingAt(x,y)) return false;
  var q=queuedAt(x,y);
  if(q&&q.kind==='building') return false;
  return true;
}
function roadTileCost(x,y){
  if(isRoad(x,y)) return 0;
  var q=queuedAt(x,y);
  return (q&&q.kind==='road')?0:1;
}
/* Pole odległości jako płaska Int16Array (indeks y*GW+x, wartownik
   30000 = nieosiągalne), kubełki z indeksami pól, sąsiedzi bez
   tablic kierunków i domknięć. Dawna wersja (tablica tablic, [x,y]
   na każdy węzeł, [[1,0],…].forEach na każdy węzeł) kosztowała
   ~5,4 ms w Node na jedno pole, a walidacja kandydatów ducha
   liczyła ich 28 — wybór budynku przycinał telefon na ~165 ms
   w Node (na telefonie więcej). Semantyka i trasy bez zmian. */
var DIST_UNREACHABLE=30000;
function roadDistField(exclude){
  ensureConn();
  var W=GW, H=GH, N=W*H, maxD=W+H+2;
  var distF=new Int16Array(N); distF.fill(DIST_UNREACHABLE);
  /* siatki drogowości i kosztu liczone raz na pole, z tych samych
     cache'ów co roadableTile()/roadTileCost() (skała, mgła, budynki,
     kolejka, drogi): BFS nie woła już czterech funkcji z liniowym
     skanem kolejki na każdego sąsiada każdego węzła */
  buildingAt(0,0); isRoad(0,0); /* odśwież siatki budynków i dróg */
  var roadable=new Uint8Array(N), cost=new Uint8Array(N);
  var fogArr=(typeof fogExploredArr!=='undefined'&&fogExploredArr&&
    fogExploredArr.length===N)?fogExploredArr:null;
  var queueB=new Uint8Array(N), queueR=new Uint8Array(N);
  for(var qi=0;qi<S.queue.length;qi++){
    var q=S.queue[qi];
    if(q.kind==='road'){ if(q.x>=0&&q.y>=0&&q.x<W&&q.y<H) queueR[q.y*W+q.x]=1; }
    else if(q.kind==='building'){
      for(var qdy=0;qdy<2;qdy++)for(var qdx=0;qdx<2;qdx++){
        var qx=q.x+qdx, qy=q.y+qdy;
        if(qx>=0&&qy>=0&&qx<W&&qy<H) queueB[qy*W+qx]=1;
      }
    }
  }
  for(var y=0;y<H;y++){
    var rockRow=rock[y], base=y*W;
    for(var x=0;x<W;x++){
      var idx=base+x;
      cost[idx]=(_roadGrid[idx]||queueR[idx])?0:1;
      if(!rockRow[x]) continue;
      if(!(fogArr&&fogArr[idx])&&!_roadGrid[idx]) continue;
      if(_bldGrid[idx]||queueB[idx]) continue;
      roadable[idx]=1;
    }
  }
  if(exclude){
    for(var edy=0;edy<2;edy++)for(var edx=0;edx<2;edx++){
      var ex=exclude[0]+edx, ey=exclude[1]+edy;
      if(ex>=0&&ey>=0&&ex<W&&ey<H) roadable[ey*W+ex]=0;
    }
  }
  var buckets=new Array(maxD+1);
  for(var i=0;i<=maxD;i++) buckets[i]=[];
  function seed(sx,sy,d){
    if(sx<0||sy<0||sx>=W||sy>=H) return;
    var idx=sy*W+sx;
    if(!roadable[idx]) return;
    if(d<distF[idx]){ distF[idx]=d; buckets[d].push(idx); }
  }
  for(var k in (S.connRoads||{})){
    var c=k.indexOf(','); seed(+k.slice(0,c),+k.slice(c+1),0);
  }
  buildingsOf('warehouse').forEach(function(w){
    adjacentTiles(w.x,w.y).forEach(function(t){
      if(t[0]>=0&&t[1]>=0&&t[0]<W&&t[1]<H)
        seed(t[0],t[1],cost[t[1]*W+t[0]]);
    });
  });
  for(var d=0;d<=maxD;d++){
    var bucket=buckets[d];
    while(bucket.length){
      var cur=bucket.pop(), cx=cur%W, cy=(cur/W)|0;
      if(distF[cur]<d) continue;
      if(cx+1<W) relax(cur+1);
      if(cx>0) relax(cur-1);
      if(cy+1<H) relax(cur+W);
      if(cy>0) relax(cur-W);
    }
  }
  function relax(nidx){
    if(!roadable[nidx]) return;
    var nd=d+cost[nidx];
    if(nd<distF[nidx]&&nd<=maxD){ distF[nidx]=nd; buckets[nd].push(nidx); }
  }
  return distF;
}
function planFromField(distF,sx,sy,exclude){
  if(!inMap(sx,sy)) return null;
  var d=distF[sy*GW+sx];
  if(d>=DIST_UNREACHABLE||d>AUTO_ROAD_MAX) return null;
  var path=[], cx=sx, cy=sy, guard=0, seen={};
  while(distF[cy*GW+cx]>0&&guard++<GW*GH){
    seen[cx+','+cy]=true;
    if(roadTileCost(cx,cy)>0) path.push([cx,cy]);
    /* Poprzednik spełnia dist[poprzednik] + koszt(bieżące pole)
       = dist[bieżące]. Dla zamówionej drogi koszt wynosi 0, więc
       poprzednik może mieć TĘ SAMĄ odległość. Dawny warunek
       „ściśle mniejsza odległość” gubił prawidłowe trasy przez
       kolejkę budowy i zgłaszał brak auto-drogi. Zbiór odwiedzonych
       pól chroni rekonstrukcję przed cyklem na plateau kosztu 0. */
    var want=distF[cy*GW+cx]-roadTileCost(cx,cy), best=null, bestScore=1e18;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(dd){
      var nx=cx+dd[0], ny=cy+dd[1];
      if(!roadableTile(nx,ny,exclude)||seen[nx+','+ny]) return;
      if(distF[ny*GW+nx]!==want) return;
      /* przy remisie idziemy ku istniejącej sieci, nie w bok po
         zamówionych polach o tym samym koszcie */
      var score=(isRoad(nx,ny)?0:1000)+distF[ny*GW+nx]*10+
        Math.abs(nx-sx)+Math.abs(ny-sy);
      if(score<bestScore){ bestScore=score; best=[nx,ny]; }
    });
    if(!best) return null;
    cx=best[0]; cy=best[1];
  }
  if(distF[cy*GW+cx]>0) return null;
  path.reverse(); /* od sieci składu w stronę budynku: budowniczy idzie na zewnątrz */
  return path;
}
/* trasa drogi do budynku na polu (x,y): [] = już przy sieci, null = za daleko
   albo brak przejścia po skale */
function planAutoRoad(x,y){
  var exclude=[x,y], distF=roadDistField(exclude), best=null,bd=1e9;
  adjacentTiles(x,y).forEach(function(t){
    if(!roadableTile(t[0],t[1],exclude)) return;
    var td=distF[t[1]*GW+t[0]];
    if(td<bd){ bd=td; best=t; }
  });
  if(!best) return null;
  if(bd===0) return [];
  return planFromField(distF,best[0],best[1],exclude);
}
/* Pełny odcisk stanu, od którego zależy plan drogi: istniejące
   drogi, DOKŁADNA kolejka (rodzaj/typ/pole, nie sama długość),
   budynki i odkryta ziemia. Zamiana zamówienia na inne przy tej
   samej długości kolejki albo odsłonięcie mgły nie może zostawić
   starego planu auto-drogi, pierścieni ani trasy tragarzy. */
var _pshCache={forS:null,key:'',hash:''};
function planStateHash(){
  /* Cache odcisku na wersjach stanu: hash jest wołany co klatkę
     przy duchu budynku (cachedPlanAutoRoad w rysunku i pasku
     stawiania), a pełny skan mgły+dróg kosztował ~0,55 ms w Node.
     Drogi i budynki mają liczniki wersji (_roadVersion/_bldVersion
     rosną przy każdej zmianie), odkryta ziemia w jednej grze tylko
     rośnie, więc jej licznik wykrywa zmianę, a kolejka jest krótka
     i jej sygnatura liczy się wprost. Nowa gra/wczytanie = nowy
     obiekt S = cache nieważny. Wartość hasha bez zmian. */
  var qSig='';
  for(var qi=0;qi<S.queue.length;qi++){
    var q=S.queue[qi];
    qSig+=q.kind+':'+(q.type||'')+':'+q.x+','+q.y+';';
  }
  var cacheKey=GW+'x'+GH+'|'+_roadVersion+'|'+_bldVersion+'|'+qSig+'|'+
    ((typeof fogExploredCount!=='undefined')?fogExploredCount:0);
  if(_pshCache.forS===S&&_pshCache.key===cacheKey) return _pshCache.hash;
  var h=2166136261;
  function mix(n){ h^=(n|0); h=Math.imul(h,16777619)>>>0; }
  function mixStr(s){ s=String(s||''); for(var i=0;i<s.length;i++) mix(s.charCodeAt(i)); }
  mix(GW); mix(GH);
  for(var rk in S.roads){ var rp=rk.split(','); mix(+rp[0]+1); mix(+rp[1]+101); }
  mix(7919);
  S.queue.forEach(function(q){
    mixStr(q.kind); mixStr(q.type||''); mix(q.x+1); mix(q.y+101);
  });
  mix(104729);
  S.buildings.forEach(function(b){
    mixStr(b.type); mix(b.x+1); mix(b.y+101); mix(b.built?1:0);
  });
  if(typeof fogExploredArr!=='undefined'&&fogExploredArr){
    mix(1299709);
    for(var fi=0;fi<fogExploredArr.length;fi++) if(fogExploredArr[fi]) mix(fi+1);
  }
  var hash=h.toString(36);
  _pshCache.forS=S; _pshCache.key=cacheKey; _pshCache.hash=hash;
  return hash;
}
/* Słownik planów zamiast jednego wpisu: rysunek pierścieni
   proponowanych miejsc waliduje do 7 pól co klatkę, a jednokrotny
   cache mielił się między nimi i liczył BFS auto-drogi dla każdego
   pierścienia w każdej klatce trybu budowy. Słownik czyści się przy
   zmianie odcisku stanu, więc plany nigdy nie są starsze niż stan. */
var _planCacheMap={}, _planCacheHash='', _planCacheSize=0;
function cachedPlanAutoRoad(tool,x,y){
  var hash=planStateHash();
  if(hash!==_planCacheHash){
    _planCacheHash=hash; _planCacheMap={}; _planCacheSize=0;
  }
  var key=tool+'|'+x+','+y;
  if(Object.prototype.hasOwnProperty.call(_planCacheMap,key))
    return _planCacheMap[key];
  var plan=planAutoRoad(x,y);
  if(_planCacheSize>96){ _planCacheMap={}; _planCacheSize=0; }
  _planCacheMap[key]=plan; _planCacheSize++;
  return plan;
}
var _roadPlanCache={key:'',plan:null};
function cachedRoadPlan(x,y){
  var key=x+','+y+'|'+planStateHash();
  if(_roadPlanCache.key!==key){ _roadPlanCache.key=key; _roadPlanCache.plan=planRoadToTile(x,y); }
  return _roadPlanCache.plan;
}
/* droga do wskazanego pola (stuknięcie narzędziem drogi): cała trasa sama */
function planRoadToTile(x,y){
  if(!roadableTile(x,y,null)) return null;
  var distF=roadDistField(null);
  if(distF[y*GW+x]===0) return [];
  return planFromField(distF,x,y,null);
}
/* Skład sam tworzy sieć, więc auto-droga do starego składu nie jest
   warunkiem użyteczności. Warunkiem jest miejsce, z którego da się
   wyprowadzić drogi i obsłużyć okolicę: co najmniej dwa odkryte,
   drogowe pola przy footprintcie. Zwraca też sygnały jakości do
   punktacji sugerowanych miejsc (popielisko/złoże w pobliżu). */
function warehouseAccessInfo(x,y){
  /* bezpośrednie siatki zamiast wywołań na każde z ~108 pól:
     ghostCandidates('warehouse') woła to dla każdego wolnego placu
     i wybór składu przycinał telefon. Semantyka jak roadableTile
     z wyłączeniem footprintu (pola przyległe są poza nim) oraz
     skanu okna 10×10 po odkrytej ziemi. */
  var roadable=0, sandNear=0, depositNear=0;
  buildingAt(0,0); isRoad(0,0);
  var fogArr=(typeof fogExploredArr!=='undefined'&&fogExploredArr&&
    fogExploredArr.length===GW*GH)?fogExploredArr:null;
  var adj=[[x-1,y],[x-1,y+1],[x+2,y],[x+2,y+1],
           [x,y-1],[x+1,y-1],[x,y+2],[x+1,y+2]];
  for(var ai=0;ai<8;ai++){
    var ax=adj[ai][0], ay=adj[ai][1];
    if(ax<0||ay<0||ax>=GW||ay>=GH) continue;
    var aidx=ay*GW+ax;
    if(!rock[ay][ax]) continue;
    if(!(fogArr&&fogArr[aidx])&&!_roadGrid[aidx]) continue;
    if(_bldGrid[aidx]) continue;
    var q=queuedAt(ax,ay);
    if(q&&q.kind==='building') continue;
    roadable++;
  }
  var y0=Math.max(0,y-4), y1=Math.min(GH-1,y+5);
  var x0=Math.max(0,x-4), x1=Math.min(GW-1,x+5);
  for(var yy=y0;yy<=y1;yy++){
    var rockRow=rock[yy], spiceRow=spiceAmt[yy], base=yy*GW;
    for(var xx=x0;xx<=x1;xx++){
      if(!(fogArr&&fogArr[base+xx])) continue;
      if(!rockRow[xx]) sandNear++;
      if(spiceRow&&spiceRow[xx]>=5) depositNear+=spiceRow[xx];
    }
  }
  return {ok:roadable>=2,roadable:roadable,sandNear:sandNear,
    depositNear:depositNear};
}

/* ---------- ścieżki (BFS) ---------- */
/* BFS na tablicach typowanych z pieczęcią generacji: wcześniej każdy
   węzeł budował klucze tekstowe 'x,y', tablicę [x,y] i tablicę kierunków,
   a przydział zleceń woła BFS dziesiątki razy co 0,35 s (przy 3x co
   ~0,12 s) — to był skok obciążenia i przycinka na telefonie.
   Kolejność sąsiadów i semantyka celu bez zmian: trasy identyczne.
   pages33: w późnej osadzie (Endless etap 9, mapa 104×74, 113 budynków,
   64 tragarzy) harness zmierzył klaster BFS (bfs+isRoad+pathToBuilding+
   domknięcia walkable/isGoal) na ~25% ticka symulacji: każdy kafel był
   pytany o walkable/isGoal do 5 razy (4 sąsiadów + zdjęcie z kolejki),
   a isGoal z pathToBuilding skanował liniowo pola wejścia budynku.
   Teraz wynik obu callbacków jest memoizowany pieczęcią generacji
   (callbacki są czyste: zależą tylko od kafla), a cele będące zestawem
   kafli (wejścia budynków) idą przez bfsToTiles z pieczęcią celu.
   Kolejność przeszukiwania ta sama, więc trasy identyczne co do kafla. */
var _bfsPrev=new Int16Array(GW*GH),_bfsSeen=new Int32Array(GW*GH),
    _bfsQueue=new Int16Array(GW*GH),_bfsGen=0;
var _bfsWalkStamp=new Int32Array(0),_bfsWalkVal=new Int8Array(0),
    _bfsGoalStamp=new Int32Array(0),_bfsGoalVal=new Int8Array(0),
    _bfsGoalSet=new Int32Array(0);
function bfsRun(sx,sy,walkable,isGoal,goalTiles){
  sx=Math.round(sx); sy=Math.round(sy);
  if(!inMap(sx,sy)) return null;
  var N=GW*GH;
  if(_bfsWalkStamp.length!==N){
    _bfsWalkStamp=new Int32Array(N); _bfsWalkVal=new Int8Array(N);
    _bfsGoalStamp=new Int32Array(N); _bfsGoalVal=new Int8Array(N);
    _bfsGoalSet=new Int32Array(N);
  }
  if(_bfsGen>1000000000){
    _bfsSeen.fill(0); _bfsWalkStamp.fill(0);
    _bfsGoalStamp.fill(0); _bfsGoalSet.fill(0); _bfsGen=0;
  }
  _bfsGen++;
  var gen=_bfsGen;
  if(goalTiles){
    for(var gi=0;gi<goalTiles.length;gi++){
      var gt=goalTiles[gi];
      if(gt[0]>=0&&gt[1]>=0&&gt[0]<GW&&gt[1]<GH) _bfsGoalSet[gt[1]*GW+gt[0]]=gen;
    }
  }
  var qHead=0,qTail=0,start=sy*GW+sx;
  _bfsQueue[qTail++]=start; _bfsSeen[start]=gen; _bfsPrev[start]=-1;
  while(qHead<qTail){
    var cur=_bfsQueue[qHead++], cx=cur%GW, cy=(cur/GW)|0;
    var curGoal;
    if(goalTiles) curGoal=_bfsGoalSet[cur]===gen;
    else if(_bfsGoalStamp[cur]===gen) curGoal=!!_bfsGoalVal[cur];
    else{
      curGoal=!!isGoal(cx,cy);
      _bfsGoalStamp[cur]=gen; _bfsGoalVal[cur]=curGoal?1:0;
    }
    if(curGoal){
      var path=[],node=cur;
      while(node!==-1){ path.push([node%GW,(node/GW)|0]); node=_bfsPrev[node]; }
      path.reverse();
      return path;
    }
    /* sąsiedzi w tej samej kolejności co dawniej: +x, −x, +y, −y;
       walkable/isGoal liczone raz na kafel, potem odczyt pieczęci */
    for(var dir=0;dir<4;dir++){
      var nx=cx, ny=cy, nIdx;
      if(dir===0){ if(cx+1>=GW) continue; nx=cx+1; nIdx=cur+1; }
      else if(dir===1){ if(cx<=0) continue; nx=cx-1; nIdx=cur-1; }
      else if(dir===2){ if(cy+1>=GH) continue; ny=cy+1; nIdx=cur+GW; }
      else { if(cy<=0) continue; ny=cy-1; nIdx=cur-GW; }
      if(_bfsSeen[nIdx]===gen) continue;
      var canWalk;
      if(_bfsWalkStamp[nIdx]===gen) canWalk=!!_bfsWalkVal[nIdx];
      else{
        canWalk=!!walkable(nx,ny);
        _bfsWalkStamp[nIdx]=gen; _bfsWalkVal[nIdx]=canWalk?1:0;
      }
      if(!canWalk){
        var nGoal;
        if(goalTiles) nGoal=_bfsGoalSet[nIdx]===gen;
        else if(_bfsGoalStamp[nIdx]===gen) nGoal=!!_bfsGoalVal[nIdx];
        else{
          nGoal=!!isGoal(nx,ny);
          _bfsGoalStamp[nIdx]=gen; _bfsGoalVal[nIdx]=nGoal?1:0;
        }
        if(!nGoal) continue;
      }
      _bfsSeen[nIdx]=gen; _bfsPrev[nIdx]=cur; _bfsQueue[qTail++]=nIdx;
    }
  }
  return null;
}
function bfs(sx,sy,walkable,isGoal){
  return bfsRun(sx,sy,walkable,isGoal,null);
}
function bfsToTiles(sx,sy,walkable,tiles){
  return bfsRun(sx,sy,walkable,null,tiles);
}
function porterWalk(x,y){ return isRoad(x,y)||isSand(x,y); }   /* skała tylko drogą, popielisko wolny i głośny */
function roadWalk(x,y){ return isRoad(x,y); }
function anyWalk(x,y){ return !buildingAt(x,y); }              /* banici chodzą wszędzie poza budynkami */
function walkFor(p){
  if(isSand(Math.round(p.x),Math.round(p.y))) return porterWalk;
  if(isRoad(Math.round(p.x),Math.round(p.y))) return roadWalk;
  /* tragarz uwięziony na skale (np. po rozbiórce drogi pod nogami):
     wolno mu dojść do najbliższej drogi, ale nie ciąć przez skałę dalej */
  var px=p.x, py=p.y;
  return function(x,y){ return isRoad(x,y)||isSand(x,y)||dist(px,py,x,y)<=2.2; };
}
function builderWalk(x,y){ return isRock(x,y)&&!buildingAt(x,y); }
function pathToBuilding(unit,b,walk){
  var adj=adjacentTiles(b.x,b.y).filter(function(t){ return isRoad(t[0],t[1]); });
  return bfsToTiles(unit.x,unit.y,walk,adj);
}
function pathBetween(a,b,walk){
  return bfs(a[0],a[1],walk,function(x,y){ return x===b[0]&&y===b[1]; });
}

/* ---------- dziennik / efekty ---------- */
var logEl=document.getElementById('log');
function log(msg,warn){
  var li=document.createElement('li'); li.textContent=msg; if(warn)li.className='warn';
  logEl.insertBefore(li,logEl.firstChild);
  while(logEl.children.length>6) logEl.removeChild(logEl.lastChild);
}
var REDUCED_MOTION=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var trauma=0;
function addTrauma(n){ if(!REDUCED_MOTION) trauma=Math.min(1,trauma+n); }
function haptic(ms){ if(!REDUCED_MOTION&&navigator.vibrate) try{navigator.vibrate(ms);}catch(e){} }
function floatText(x,y,txt,color){
  /* pro tip juice: tylko ważne liczby, max 6 naraz — plansza zostaje czysta */
  if(!/^\+/.test(txt)&&txt.indexOf('gotowy')<0&&txt.indexOf('wypiek')<0) return;
  if(S.floats.length>=6) S.floats.shift();
  S.floats.push({x:x,y:y,txt:txt,color:color||'#ffd9a0',t:0});
}
function puff(x,y,n,color,spread){
  /* cząstki z fizyką: gruz leci balistycznie i odbija się od ziemi,
     dym/kurz ma wyporność, opór powietrza i dryf z wiatrem płaskowyżu */
  if(S.parts.length>(PERF_MOBILE?(PERF_TIER>0?28:56):110)) return;
  if(PERF_MOBILE) n=Math.max(1,Math.ceil(n/(PERF_TIER>0?4:2)));
  var debris=(spread||0.7)>1.0;
  for(var i=0;i<n;i++){
    var ang=Math.random()*Math.PI*2, sp=(0.25+Math.random()*0.75)*(spread||0.7);
    S.parts.push({x:x,y:y,z:0.10+Math.random()*0.14,
      vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp,
      vz:debris?0.9+Math.random()*1.5:0.22+Math.random()*0.42,
      size:debris?1.3+Math.random()*1.5:2.1+Math.random()*2.1,
      debris:debris,t:0,life:0.7+Math.random()*0.9,color:color});
  }
}
function pulse(x,y,color){ S.pulses.push({x:x,y:y,t:0,color:color||'#ffd9a0'}); }

