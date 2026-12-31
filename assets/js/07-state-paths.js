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
    var seedTxt=(typeof chosenSeed!=='undefined'&&chosenSeed)?String(chosenSeed).trim():'';
    if(!seedTxt) seedTxt='tharune-'+Math.floor(Math.random()*90000+10000);
    endlessInit={seed:seedTxt,seedNum:hashStr(seedTxt),stage:1,dirs:[],
      factions:[],directorT:75,expandCd:0,gw:GW,gh:GH,events:0,
      ghost:(typeof ghostTarget!=='undefined'&&ghostTarget&&ghostTarget.seed===seedTxt)?ghostTarget:null};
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
    rival:{spice:0,influence:34,strategy:'rozpoznanie',difficulty:1,thinkT:4,actT:14,feast:0},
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
    stats:{loads:0, eaten:0, built:0, raids:0, stolen:0, raidersStopped:0, rawDelivered:0, foodDelivered:0},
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
      mission.obj.map(function(o){return objParts(o).txt;}).join(' · ')+'.');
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
function roadDistField(exclude){
  ensureConn();
  var distF=[], buckets=[], maxD=GW+GH+2, x, y;
  for(y=0;y<GH;y++){ distF.push([]); for(x=0;x<GW;x++) distF[y].push(1e9); }
  for(var i=0;i<=maxD;i++) buckets.push([]);
  function seed(sx,sy,d){
    if(!roadableTile(sx,sy,exclude)) return;
    if(d<distF[sy][sx]){ distF[sy][sx]=d; buckets[d].push([sx,sy]); }
  }
  Object.keys(S.connRoads||{}).forEach(function(k){
    var p=k.split(','); seed(+p[0],+p[1],0);
  });
  buildingsOf('warehouse').forEach(function(w){
    adjacentTiles(w.x,w.y).forEach(function(t){ seed(t[0],t[1],roadTileCost(t[0],t[1])); });
  });
  for(var d=0;d<=maxD;d++){
    while(buckets[d].length){
      var cur=buckets[d].pop(), cx=cur[0], cy=cur[1];
      if(distF[cy][cx]<d) continue;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(dd){
        var nx=cx+dd[0], ny=cy+dd[1];
        if(!roadableTile(nx,ny,exclude)) return;
        var nd=d+roadTileCost(nx,ny);
        if(nd<distF[ny][nx]&&nd<=maxD){ distF[ny][nx]=nd; buckets[nd].push([nx,ny]); }
      });
    }
  }
  return distF;
}
function planFromField(distF,sx,sy,exclude){
  if(!inMap(sx,sy)) return null;
  var d=distF[sy][sx];
  if(d>=1e9||d>AUTO_ROAD_MAX) return null;
  var path=[], cx=sx, cy=sy, guard=0;
  while(distF[cy][cx]>0&&guard++<80){
    if(roadTileCost(cx,cy)>0) path.push([cx,cy]);
    var best=null,bd=distF[cy][cx];
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(dd){
      var nx=cx+dd[0], ny=cy+dd[1];
      if(!roadableTile(nx,ny,exclude)) return;
      if(distF[ny][nx]<bd){ bd=distF[ny][nx]; best=[nx,ny]; }
    });
    if(!best) return null;
    cx=best[0]; cy=best[1];
  }
  if(distF[cy][cx]>0) return null;
  path.reverse(); /* od sieci składu w stronę budynku: budowniczy idzie na zewnątrz */
  return path;
}
/* trasa drogi do budynku na polu (x,y): [] = już przy sieci, null = za daleko
   albo brak przejścia po skale */
function planAutoRoad(x,y){
  var exclude=[x,y], distF=roadDistField(exclude), best=null,bd=1e9;
  adjacentTiles(x,y).forEach(function(t){
    if(!roadableTile(t[0],t[1],exclude)) return;
    if(distF[t[1]][t[0]]<bd){ bd=distF[t[1]][t[0]]; best=t; }
  });
  if(!best) return null;
  if(bd===0) return [];
  return planFromField(distF,best[0],best[1],exclude);
}
var _planCache={key:'',plan:null};
function cachedPlanAutoRoad(tool,x,y){
  var rh=0; for(var rk in S.roads){ var rp=rk.split(','); rh=(rh*31+(+rp[0])*57+(+rp[1]))>>>0; }
  var bh=0; S.buildings.forEach(function(b){ bh=(bh*31+b.x*57+b.y+(b.built?7:0))>>>0; });
  var key=tool+'|'+x+','+y+'|'+S.queue.length+'|'+rh+'|'+bh;
  if(_planCache.key!==key){ _planCache.key=key; _planCache.plan=planAutoRoad(x,y); }
  return _planCache.plan;
}
var _roadPlanCache={key:'',plan:null};
function cachedRoadPlan(x,y){
  var rh=0; for(var rk in S.roads){ var rp=rk.split(','); rh=(rh*31+(+rp[0])*57+(+rp[1]))>>>0; }
  var key=x+','+y+'|'+S.queue.length+'|'+rh+'|'+S.buildings.length;
  if(_roadPlanCache.key!==key){ _roadPlanCache.key=key; _roadPlanCache.plan=planRoadToTile(x,y); }
  return _roadPlanCache.plan;
}
/* droga do wskazanego pola (stuknięcie narzędziem drogi): cała trasa sama */
function planRoadToTile(x,y){
  if(!roadableTile(x,y,null)) return null;
  var distF=roadDistField(null);
  if(distF[y][x]===0) return [];
  return planFromField(distF,x,y,null);
}

/* ---------- ścieżki (BFS) ---------- */
/* BFS na tablicach typowanych z pieczęcią generacji: wcześniej każdy
   węzeł budował klucze tekstowe 'x,y', tablicę [x,y] i tablicę kierunków,
   a przydział zleceń woła BFS dziesiątki razy co 0,35 s (przy 3x co
   ~0,12 s) — to był skok obciążenia i przycinka na telefonie.
   Kolejność sąsiadów i semantyka celu bez zmian: trasy identyczne. */
var _bfsPrev=new Int16Array(GW*GH),_bfsSeen=new Int32Array(GW*GH),
    _bfsQueue=new Int16Array(GW*GH),_bfsGen=0;
function bfs(sx,sy,walkable,isGoal){
  sx=Math.round(sx); sy=Math.round(sy);
  if(!inMap(sx,sy)) return null;
  _bfsGen++;
  var qHead=0,qTail=0,start=sy*GW+sx;
  _bfsQueue[qTail++]=start; _bfsSeen[start]=_bfsGen; _bfsPrev[start]=-1;
  while(qHead<qTail){
    var cur=_bfsQueue[qHead++], cx=cur%GW, cy=(cur/GW)|0;
    if(isGoal(cx,cy)){
      var path=[],node=cur;
      while(node!==-1){ path.push([node%GW,(node/GW)|0]); node=_bfsPrev[node]; }
      path.reverse();
      return path;
    }
    if(cx+1<GW){ var n1=cur+1;
      if(_bfsSeen[n1]!==_bfsGen&&(walkable(cx+1,cy)||isGoal(cx+1,cy))){
        _bfsSeen[n1]=_bfsGen; _bfsPrev[n1]=cur; _bfsQueue[qTail++]=n1; } }
    if(cx>0){ var n2=cur-1;
      if(_bfsSeen[n2]!==_bfsGen&&(walkable(cx-1,cy)||isGoal(cx-1,cy))){
        _bfsSeen[n2]=_bfsGen; _bfsPrev[n2]=cur; _bfsQueue[qTail++]=n2; } }
    if(cy+1<GH){ var n3=cur+GW;
      if(_bfsSeen[n3]!==_bfsGen&&(walkable(cx,cy+1)||isGoal(cx,cy+1))){
        _bfsSeen[n3]=_bfsGen; _bfsPrev[n3]=cur; _bfsQueue[qTail++]=n3; } }
    if(cy>0){ var n4=cur-GW;
      if(_bfsSeen[n4]!==_bfsGen&&(walkable(cx,cy-1)||isGoal(cx,cy-1))){
        _bfsSeen[n4]=_bfsGen; _bfsPrev[n4]=cur; _bfsQueue[qTail++]=n4; } }
  }
  return null;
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
  return bfs(unit.x,unit.y,walk,function(x,y){
    for(var i=0;i<adj.length;i++) if(adj[i][0]===x&&adj[i][1]===y) return true;
    return false;
  });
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
  if(S.parts.length>(PERF_MOBILE?56:110)) return;
  if(PERF_MOBILE) n=Math.max(1,Math.ceil(n/2));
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

