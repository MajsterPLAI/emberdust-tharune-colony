/* Żaropył — moduł JS 23: ♾ endless + multiplayer asynchroniczny.
   Mapa rośnie chunkami generowanymi deterministycznie z seeda świata
   (wschód / południe), każdy chunk niesie skały z groblą, bogatsze
   złoża, frakcję i silniejsze zagrożenia. Dyrektor zdarzeń SI dobiera
   zdarzenia do stylu gracza i stanu lenna, rywal rośnie z etapami.
   Multiplayer: wspólny seed + duch rywala + kod wyniku ZAR1 (wyścig
   asynchroniczny) oraz istniejący hot-seat. Sieciowy multiplayer na
   żywo wymagałby serwera — statyczny hosting go nie daje; granica
   pod lockstep już istnieje (deterministyczny seed, dispatchCommand
   z playerId, dziennik komend), więc UI mówi o tym wprost.
   Malowane sprite'y i polskie nagrania lektora bez zmian: kwestie
   endless po angielsku nagrano tym samym głosem władcy. */
"use strict";
var chosenEndless=false, chosenSeed='', ghostTarget=null;
var ENDLESS_CHUNK_E=14, ENDLESS_CHUNK_S=10;
var ENDLESS_MAX_GW=104, ENDLESS_MAX_GH=74; /* limit pamięci telefonu */
var ENDLESS_FACTIONS=[
  {id:'gildia', name:'Gildia kupców', ico:'⚖',
   desc:'karawany Gildii dowożą budulec i żywność co jakiś czas'},
  {id:'talu', name:'Talu spod popiołu', ico:'◉',
   desc:'pieśń ciszy: hałas na popielisku cichnie szybciej'},
  {id:'lud', name:'Lud pogranicza', ico:'🏠',
   desc:'osadnicy z pogranicza podnoszą morale lenna'},
  {id:'senior', name:'Senior Auron', ico:'☉',
   desc:'senior przysyła zapasy wody i żywności na nowy etap'},
  {id:'seweryn', name:'Czarny Seweryn', ico:'♞',
   desc:'banici znają te złoża: bogatszy żaropył, ale najazdy nie słabną'},
  {id:'kazimir', name:'Baron Kazimir', ico:'♜',
   desc:'rywal zakłada lenno za nowym chunkem i przyspiesza'}
];
/* kwestie lektora pod endless/multiplayer — po angielsku nagrane
   tym samym filmowym głosem (narrator-en-endless-*.mp3); po polsku
   tekst kronikarza, istniejące nagrania PL nietknięte */
var NARRATOR_ENDLESS_TEXTS={
  stage:'Etap domknięty, kasztelanie. Za mgłą czeka nowa ziemia — i nowe kłopoty.',
  chunk:'Zwiadowcy wracają z wieścią: popieliska nie mają końca. Lenno rośnie.',
  rivalStage:'Kazimir był szybszy. Senior patrzy. Następny etap należy do ciebie.',
  ghost:'Duch rywala idzie tym samym szlakiem. Dogonisz go, kasztelanie?',
  director:'Tharune nie śpi. Coś się szykuje za popieliskami…'
};
function endlessRng(seedNum,stage,dir){
  var a=(seedNum^(stage*2654435761)^(dir==='E'?0x9e3779b9:0x85ebca6b))>>>0;
  return function(){
    a=(a+0x6D2B79F5)>>>0;
    var t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
var NARRATOR_ENDLESS_TEXTS_EN={
  stage:'The stage is complete, castellan. Beyond the fog waits new land — and new trouble.',
  chunk:'The scouts return with news: the ashlands have no end. The colony grows.',
  rivalStage:'Kazimir was faster. The overlord is watching. The next stage is yours.',
  ghost:'A rival’s ghost walks the same trail. Will you catch him, castellan?',
  director:'Tharune does not sleep. Something is brewing beyond the ashlands…'
};
function endlessNarrText(id){
  return (typeof LANG!=='undefined'&&LANG==='en')
    ? NARRATOR_ENDLESS_TEXTS_EN[id] : NARRATOR_ENDLESS_TEXTS[id];
}
/* kwestie endless/multiplayer: po angielsku nagrane tym samym głosem
   (narrator-en-endless-*.mp3) i grane przez kolejkę lektora; po polsku
   bez zmian — tekst kronikarza w dzienniku (file:null) */
var ENDLESS_NARR_FILES={
  stage:'assets/narrator-en-endless-stage.mp3',
  chunk:'assets/narrator-en-endless-chunk.mp3',
  rivalStage:'assets/narrator-en-endless-rival.mp3',
  ghost:'assets/narrator-en-endless-ghost.mp3',
  director:'assets/narrator-en-endless-director.mp3'
};
if(typeof NARRATOR_LINES!=='undefined'){
  Object.keys(ENDLESS_NARR_FILES).forEach(function(id){
    NARRATOR_LINES['endless_'+id]={file:null,text:NARRATOR_ENDLESS_TEXTS[id],cd:20,
      en:{file:ENDLESS_NARR_FILES[id],text:NARRATOR_ENDLESS_TEXTS_EN[id]}};
  });
}
function narrateEndless(id){
  if(typeof narratorOn!=='undefined'&&!narratorOn){
    log('🎙 '+(typeof LANG!=='undefined'&&LANG==='en'
      ? 'Chronicler: “'+endlessNarrText(id)+'”'
      : 'Kronikarz: „'+endlessNarrText(id)+'”'));
    return;
  }
  if(typeof narrate==='function') narrate('endless_'+id);
}
function endlessFactionFor(seedNum,stage,dir){
  var r=endlessRng(seedNum,stage,dir+'F')();
  return ENDLESS_FACTIONS[Math.floor(r*ENDLESS_FACTIONS.length)%ENDLESS_FACTIONS.length];
}
function endlessHasFaction(id){
  return !!(S&&S.endless&&S.endless.factions.indexOf(id)>=0);
}
/* ---------- chunk mapy z seeda ----------
   Rozszerza tablice terenu o pas na wschodzie (E) albo południu (S).
   Deterministyczny: ten sam seed + numer chunka + kierunek daje ten
   sam teren u każdego gracza i po wczytaniu autosave (replay). */
function expandEndlessChunk(dir,chunkNo,replay){
  if(!S||!S.endless) return null;
  var oldGW=GW, oldGH=GH;
  var addE=dir==='E'?ENDLESS_CHUNK_E:0, addS=dir==='S'?ENDLESS_CHUNK_S:0;
  if(dir==='E'&&GW+addE>ENDLESS_MAX_GW) return null;
  if(dir==='S'&&GH+addS>ENDLESS_MAX_GH) return null;
  var rng=endlessRng(S.endless.seedNum,chunkNo,dir);
  GW+=addE; GH+=addS;
  var x,y;
  for(y=0;y<oldGH;y++){
    for(x=oldGW;x<GW;x++){
      rock[y].push(false); spiceAmt[y].push(0); spiceMax[y].push(0);
      valleyMask[y].push(false); SPICE_START[y].push(0);
    }
  }
  for(y=oldGH;y<GH;y++){
    rock.push([]); spiceAmt.push([]); spiceMax.push([]);
    valleyMask.push([]); SPICE_START.push([]);
    for(x=0;x<GW;x++){
      rock[y].push(false); spiceAmt[y].push(0); spiceMax[y].push(0);
      valleyMask[y].push(false); SPICE_START[y].push(0);
    }
  }
  var x0=dir==='E'?oldGW:0, y0=dir==='S'?oldGH:0;
  var wStrip=dir==='E'?addE:GW, hStrip=dir==='S'?addS:GH;
  /* skalne masywy w nowym pasie: miejsce pod skład i budynki */
  var massifs=[], mi;
  var nMass=dir==='E'?3:3;
  for(mi=0;mi<nMass;mi++){
    var cx=x0+2+rng()*(wStrip-4), cy=y0+2+rng()*(hStrip-4);
    if(dir==='E') cy=3+rng()*(GH-6);
    if(dir==='S') cx=3+rng()*(GW-6);
    massifs.push([cx,cy,2.6+rng()*1.8,2.2+rng()*1.5]);
  }
  massifs.forEach(function(m){
    for(y=y0;y<GH;y++) for(x=x0;x<GW;x++){
      var dx=(x-m[0])/m[2], dy=(y-m[1])/m[3];
      if(dx*dx+dy*dy+(hash(x+chunkNo*31,y+S.endless.seedNum%71)-0.5)*0.20<1){
        rock[y][x]=true; valleyMask[y][x]=false; spiceAmt[y][x]=0;
      }
    }
  });
  /* grobla (2 rzędy skały) od starej ziemi do pierwszego masywu:
     budowniczy chodzi tylko po skale, więc chunk musi być osiągalny */
  function carve2(x,y){
    for(var dy=0;dy<=1;dy++) for(var dx=0;dx<=1;dx++)
      if(inMap(x+dx,y+dy)){ rock[y+dy][x+dx]=true; valleyMask[y+dy][x+dx]=false; spiceAmt[y+dy][x+dx]=0; }
  }
  var target=massifs[0];
  /* kotwica grobli: najbliższa istniejąca skała starej mapy względem
     wejścia do chunka — grobla musi łączyć się ze skałą kolonii,
     inaczej wisi odcięta pasem popieliska */
  var entryX=dir==='E'?oldGW:clamp(Math.round(target[0]),1,GW-3);
  var entryY=dir==='E'?clamp(Math.round(target[1]),1,GH-3):oldGH;
  var anchor=null,ad=1e18;
  for(y=0;y<(dir==='E'?GH:oldGH);y++) for(x=0;x<(dir==='E'?oldGW:GW);x++){
    if(!rock[y][x]) continue;
    var dd=(x-entryX)*(x-entryX)+(y-entryY)*(y-entryY);
    if(dd<ad){ ad=dd; anchor=[x,y]; }
  }
  if(!anchor) anchor=[Math.max(0,entryX-1),Math.max(0,entryY-1)];
  var px=anchor[0], py=anchor[1];
  var tx=Math.round(target[0])-1, ty=Math.round(target[1])-1;
  var guard=0;
  while((px!==tx||py!==ty)&&guard++<600){
    carve2(px,py);
    if(px<tx)px++; else if(px>tx)px--;
    else if(py<ty)py++; else if(py>ty)py--;
  }
  carve2(tx,ty);
  /* złoża: dalej = bogaciej; frakcja Seweryna dokłada gęstości */
  var faction=endlessFactionFor(S.endless.seedNum,chunkNo,dir);
  var richMul=faction.id==='seweryn'?1.35:1;
  var fields=[], fi;
  for(fi=0;fi<3;fi++){
    var fx=x0+1.5+rng()*(wStrip-3), fy=y0+1.5+rng()*(hStrip-3);
    if(dir==='E') fy=2+rng()*(GH-4);
    if(dir==='S') fx=2+rng()*(GW-4);
    fields.push([fx,fy,1.9+rng()*0.9,Math.round((30+chunkNo*5)*richMul)]);
  }
  fields.push([dir==='E'?GW-2.5:3+rng()*(GW-6),
               dir==='S'?GH-2.5:3+rng()*(GH-6),2.1,
               Math.round((44+chunkNo*6)*richMul)]);
  fields.forEach(function(f){
    for(y=y0;y<GH;y++) for(x=x0;x<GW;x++){
      if(rock[y][x]) continue;
      if(dist(x,y,f[0],f[1])<f[2])
        spiceAmt[y][x]=Math.max(spiceAmt[y][x],
          Math.round(f[3]+hash(x*3+S.endless.seedNum%13,y*3)*26));
    }
  });
  for(y=y0;y<GH;y++) for(x=x0;x<GW;x++){
    spiceMax[y][x]=spiceAmt[y][x]; SPICE_START[y][x]=spiceAmt[y][x];
    if(!rock[y][x]&&spiceAmt[y][x]===0&&hash(x+chunkNo,y*3)>0.72)
      valleyMask[y][x]=true;
  }
  /* bufory zależne od rozmiaru mapy: BFS, siatki, mgła, wypieki */
  _bfsPrev=new Int16Array(GW*GH); _bfsSeen=new Int32Array(GW*GH);
  _bfsQueue=new Int16Array(GW*GH); _bfsGen=0;
  _bldVersion++; _roadVersion++;
  if(typeof fogExploredArr!=='undefined'&&fogExploredArr){
    var nExp=new Uint8Array(GW*GH), nVis=new Uint8Array(GW*GH);
    for(y=0;y<oldGH;y++) for(x=0;x<oldGW;x++){
      nExp[y*GW+x]=fogExploredArr[y*oldGW+x];
      nVis[y*GW+x]=fogVisibleArr[y*oldGW+x];
    }
    fogExploredArr=nExp; fogVisibleArr=nVis; _fogVisNext=new Uint8Array(GW*GH);
    _fogSmall=null; _fogSmallCtx=null; _fogImg=null; _fogClassPrev=null;
    fogCanvas=null; fogCanvasDirty=true;
  }
  S.connDirty=true; terrainDirty=true;
  S.endless.gw=GW; S.endless.gh=GH;
  if(!replay){
    S.endless.dirs.push(dir);
    if(S.endless.factions.indexOf(faction.id)<0) S.endless.factions.push(faction.id);
    applyFactionArrival(faction);
    log('🗺 Nowy chunk '+(dir==='E'?'na wschodzie':'na południu')+
      ' (mapa '+GW+'×'+GH+'): skały z groblą, bogatsze złoża za mgłą. '+
      faction.ico+' Frakcja chunka: '+faction.name+' — '+faction.desc+'.');
    narrateEndless('chunk');
  }
  return {dir:dir,faction:faction};
}
function applyFactionArrival(f){
  if(f.id==='senior'){
    S.water=Math.min(waterCap(),S.water+26);
    S.food=Math.min(foodCap(),S.food+18);
    log('☉ Senior przysyła zapasy na nowy etap: +26 wody, +18 żywności.');
  } else if(f.id==='gildia'){
    S.stone+=16; log('⚖ Gildia otwiera faktorii na pograniczu: +16 budulca.');
  } else if(f.id==='kazimir'&&S.opponent!=='none'){
    S.rival.difficulty=Math.min(1.35,S.rival.difficulty+0.06);
    log('♜ Kazimir zakłada lenno za chunkem — jego tempo rośnie.',true);
  } else if(f.id==='seweryn'){
    log('♞ Seweryn zna te popieliska. Złoża bogate, ale składy strzeż podwójnie.',true);
  }
}
/* gdy mapa doszła do limitu telefonu: etap odsłania świeże złoża
   na znanej ziemi zamiast rosnąć bez końca w pamięci */
function endlessRenewFields(chunkNo){
  var rng=endlessRng(S.endless.seedNum,chunkNo,'R'), placed=0, guard=0;
  while(placed<3&&guard++<300){
    var x=18+Math.floor(rng()*(GW-20)), y=2+Math.floor(rng()*(GH-4));
    if(rock[y][x]) continue;
    for(var dy=-2;dy<=2;dy++) for(var dx=-2;dx<=2;dx++){
      var nx=x+dx, ny=y+dy;
      if(inMap(nx,ny)&&!rock[ny][nx]&&dist(nx,ny,x,y)<2.2){
        spiceAmt[ny][nx]=Math.max(spiceAmt[ny][nx],Math.round(36+chunkNo*4+rng()*22));
        spiceMax[ny][nx]=spiceAmt[ny][nx];
      }
    }
    placed++;
  }
  terrainDirty=true;
  log('🗺 Kraniec znanej ziemi (limit mapy na telefonie): wiatr odsłonił świeże złoża żaropyłu na pograniczu. Etapy i zagrożenia trwają dalej.');
}
/* ---------- etapy: danina / rywal domykają etap, nie grę ---------- */
function endlessStageComplete(playerWon,reason){
  var e=S.endless, oldGoal=S.goal;
  var step=40+e.stage*10;
  if(playerWon){
    S.water=Math.min(waterCap(),S.water+20);
    S.food=Math.min(foodCap(),S.food+16);
    S.stone+=14;
    log('♾ ETAP '+e.stage+' DOMKNIĘTY: danina '+oldGoal+' przyjęta. '+
      'Nagroda seniora: +20 wody, +16 żywności, +14 budulca.');
    narrateEndless('stage');
    sfx('complete',8,8,1);
  } else {
    var tax=Math.min(15,S.spice);
    S.spice-=tax;
    log('♾ Rywal domknął etap '+e.stage+' pierwszy! Podatek karawany: −'+tax+
      ' żaropyłu. Gra toczy się dalej — następny etap jest twój.',true);
    narrateEndless('rivalStage');
    if(S.raidsOn) announceRaiders([spawnRaider(0)],
      '⚠ Banici idą po składy po etapie rywala — ⚔ Do broni!');
  }
  e.stage++;
  S.goal=oldGoal+step;
  S.milestoneTier=0;
  if(S.opponent!=='none')
    S.rival.difficulty=Math.min(1.35,S.rival.difficulty+0.04);
  var dir=(e.dirs.length%2===0)?'E':'S';
  var chunk=expandEndlessChunk(dir,e.dirs.length+1,false);
  if(!chunk){
    var other=dir==='E'?'S':'E';
    chunk=expandEndlessChunk(other,e.dirs.length+1,false);
    if(chunk) dir=other;
    if(!chunk) endlessRenewFields(e.stage);
  }
  if(chunk&&typeof gateEnrichChunk==='function') gateEnrichChunk(dir);
  if(typeof applyChunkSystems==='function') applyChunkSystems(e.stage);
  e.directorT=Math.min(e.directorT,45);
  hintFlash('♾ Etap '+e.stage+': nowa danina '+S.goal+' żaropyłu. Mapa: '+GW+'×'+GH+'.');
  var wh=firstBuilding('warehouse');
  if(wh) pulse(wh.x+0.5,wh.y+0.5,'#ff8f2e');
  refreshEndlessPanel(true);
  if(typeof autosave==='function') autosave(true);
}
/* ---------- dyrektor zdarzeń SI ----------
   Czyta styl gracza (classifyStyle), zasoby, hałas i armię, po czym
   waży zdarzenia tak, by kontrować to, co gracz zaniedbuje:
   rush -> hałas, obrona -> wyścig/karawana, gospodarka -> susza
   i najazd, ekspansja -> osadnicy/kontrakt. Żadne zdarzenie nie
   kończy gry samo — każde ma odpowiedź w istniejących systemach. */
function endlessDirectorEvent(){
  var e=S.endless, style=classifyStyle();
  var towers=buildingsOf('tower').length, houses=buildingsOf('house').length;
  var evs=[
    {id:'drought', w:S.water>38?3:0.4, run:function(){
      var loss=Math.min(18,Math.round(S.water*0.18));
      S.water=Math.max(1,S.water-loss);
      log('☀ Susza na pograniczu: −'+loss+' wody. Wieże rosy i cysterna to odpowiedź, kasztelanie.',true);
    }},
    {id:'caravan', w:(S.food<26||S.stone<16)?3.2:1, run:function(){
      if(S.food<26){ S.food=Math.min(foodCap(),S.food+20); log('⚖ Karawana Gildii: +20 żywności za gościnę na pograniczu.'); }
      else { S.stone+=18; log('⚖ Karawana Gildii: +18 budulca z kamieniołomów seniora.'); }
    }},
    {id:'scouts', w:S.raidsOn?(style==='obronny'?1.2:2.6):0, run:function(){
      var n=1+Math.min(3,Math.floor(e.stage/2)), spawnedD=[];
      for(var i=0;i<n;i++) spawnedD.push(spawnRaider(i));
      announceRaiders(spawnedD,'⚠ Zwiadowcy Seweryna ('+n+') idą po składy — ⚔ Do broni!');
      log('♞ Zwiadowcy Seweryna ('+n+') wychodzą z mgły po składy!',true);
      narrateEndless('director');
    }},
    {id:'worm', w:S.noise<58?(style==='rush na daninę'?3.4:1.8):0.3, run:function(){
      S.noise=clamp(S.noise+26,0,100);
      log('◉ Popielisko drży bez powodu… hałas +26%. Ucisz zbieraczy albo ryzykuj.',true);
    }},
    {id:'echo', w:S.noise>34?2.8:0.8, run:function(){
      S.noise=Math.max(0,S.noise-30);
      S.morale=clamp(S.morale+6,0,100);
      log('◉ Echo Talu niesie pieśń ciszy: hałas −30%, morale +6.');
    }},
    {id:'contract', w:S.spice>22?2.2:0.4, run:function(){
      S.spice-=5; S.stone+=20;
      log('⚖ Kontrakt Gildii: −5 żaropyłu, +20 budulca. Danina poczeka, mury nie.');
    }},
    {id:'settlers', w:(houses>=2&&S.food>20)?2.4:0.5, run:function(){
      S.food=Math.max(0,S.food-10);
      var wh=firstBuilding('warehouse');
      spawnPorter(wh?wh.x+0.5:8.5,wh?wh.y+2.4:9);
      log('🏠 Osadnicy z pogranicza: +1 tragarz (−10 żywności na powitanie).');
    }},
    {id:'gate', w:(typeof gateSynergy==='function'&&gateSynergy().tier>=1)?1.2+gateSynergy().tier:0.25, run:function(){
      if(typeof gateAddCharge==='function') gateAddCharge(1,'aktywacja wrót');
      var gr=simRandom();
      if(gr<0.4){ S.stone+=14; log('◉ Handel przez wrota: kupcy zza bramy zostawiają +14 budulca i adres nowego chunka.'); }
      else if(gr<0.75){ S.noise=Math.max(0,S.noise-24); S.morale=clamp(S.morale+5,0,100);
        log('◉ Talu śpiewa przez bramę: hałas −24%, morale +5. Sojusznik odpowiada na rezonans.'); }
      else { S.noise=clamp(S.noise+16,0,100);
        log('◉ Brama przyciąga uwagę: hałas +16%, zwiadowcy Seweryna znają adres lenna.',true);
        if(S.raidsOn) announceRaiders([spawnRaider(0)],
          '⚠ Zwiadowcy Seweryna idą po składy przez bramę — ⚔ Do broni!'); }
    }},
    {id:'storm', w:S.water<34?2.6:1, run:function(){
      S.water=Math.min(waterCap(),S.water+16);
      S.noise=Math.max(0,S.noise-14);
      log('≋ Sztorm rosy nad płaskowyżem: +16 wody, hałas −14%.');
    }}
  ];
  var total=0; evs.forEach(function(ev){ total+=ev.w; });
  var roll=simRandom()*total, pick=evs[0];
  for(var i=0;i<evs.length;i++){ roll-=evs[i].w; if(roll<=0){ pick=evs[i]; break; } }
  e.events++;
  pick.run();
}
/* decyzje dyrektora: co drugie zdarzenie to wybór gracza z widoczną
   konsekwencją (przyciski w panelu Więcej → Rywal, 45 s na decyzję,
   potem wchodzi wariant domyślny). Rejestr po id, więc oczekująca
   decyzja przeżywa autosave. */
var ENDLESS_DECISIONS={
  contract:{title:'⚖ Kontrakt Gildii',text:'Lira Voss: „Pięć żaropyłu dziś, dwadzieścia budulca od razu. Albo trzymaj daninę i buduj z tego, co masz.”',
    opts:[{label:'Przyjmij: −5 żaropyłu, +20 budulca',run:function(){ S.spice=Math.max(0,S.spice-5); S.stone+=20; return 'Kontrakt przyjęty: mury rosną, danina poczeka.'; }},
          {label:'Odrzuć: danina ważniejsza (+4 morale)',run:function(){ S.morale=clamp(S.morale+4,0,100); return 'Kontrakt odrzucony. Poddani widzą kasztelana, który nie sprzedaje daniny.'; }}]},
  settlers:{title:'🏠 Osadnicy na pograniczu',text:'Rodziny z popielisk proszą o przyjęcie. Nakarmisz je, dostaniesz tragarza; odeślesz — morale lenna ucierpi.',
    opts:[{label:'Przyjmij: −12 żywności, +1 tragarz',run:function(){ S.food=Math.max(0,S.food-12); var wh=firstBuilding('warehouse'); spawnPorter(wh?wh.x+0.5:8.5,wh?wh.y+2.4:9); return 'Osadnicy przyjęci: nowy tragarz rusza do pracy.'; }},
          {label:'Odeślij: +8 żywności od wdzięcznych kupców, −5 morale',run:function(){ S.food=Math.min(foodCap(),S.food+8); S.morale=clamp(S.morale-5,0,100); return 'Osadnicy odeszli dalej. Kupcy płacą za spokój, ludzie pamiętają.'; }}]},
  ration:{title:'☀ Susza i racje wody',text:'Matka Elowen: „Możemy racjonować wodę i przeczekać, albo pić do woli i ryzykować pustą cysternę.”',
    opts:[{label:'Racjonuj: −6 morale, hałas −10% (cisza przy studniach)',run:function(){ S.morale=clamp(S.morale-6,0,100); S.noise=Math.max(0,S.noise-10); return 'Racje wprowadzone. Lenno pije mniej i pracuje ciszej.'; }},
          {label:'Pełne racje: −14 wody, +6 morale',run:function(){ S.water=Math.max(1,S.water-14); S.morale=clamp(S.morale+6,0,100); return 'Pełne racje. Ludzie piją, morale rośnie, cysterna maleje.'; }}]},
  toll:{title:'♞ Myto Seweryna',text:'Posłaniec banitów: „Pięć żaropyłu myta, a popieliska będą spokojne. Albo przyjdą po składy.”',
    opts:[{label:'Zapłać myto: −5 żaropyłu, cisza na popielisku',run:function(){ S.spice=Math.max(0,S.spice-5); S.noise=Math.max(0,S.noise-20); return 'Myto zapłacone. Banici znikają w popiele.'; }},
          {label:'Odmów: banici przyjdą, garnizon do broni',run:function(){ if(S.raidsOn) announceRaiders([spawnRaider(0),spawnRaider(1)],
      '⚠ Banici idą po myto — ⚔ Do broni!'); return 'Odmowa! Banici idą po składy — wieża i wojsko, do broni.'; }}]},
  echo:{title:'◉ Pieśń Talu',text:'Echo spod popiołu układa się w dwie melodie: ciszy albo odwagi. Którą zaśpiewają twoi ludzie?',
    opts:[{label:'Pieśń ciszy: hałas −35%',run:function(){ S.noise=Math.max(0,S.noise-35); return 'Pieśń ciszy niesie się po popieliskach. Ryjowiec śpi głębiej.'; }},
          {label:'Pieśń odwagi: +10 morale',run:function(){ S.morale=clamp(S.morale+10,0,100); return 'Pieśń odwagi. Tragarze idą szybciej, głowy wyżej.'; }}]}
};
function endlessDirectorDecision(){
  var e=S.endless;
  if(e.pending&&ENDLESS_DECISIONS[e.pending.id]) return; /* jedna naraz */
  var ids=Object.keys(ENDLESS_DECISIONS);
  /* dobór pod stan lenna: susza przy niskiej wodzie, myto przy daninie */
  var id;
  if(S.water<34) id='ration';
  else if(S.spice>25&&S.raidsOn) id='toll';
  else if(typeof gateSynergy==='function'&&gateSynergy().tier>=1&&simRandom()<0.45) id='gate';
  else if(S.noise>45) id='echo';
  else id=ids[Math.floor(simRandom()*ids.length)];
  e.pending={id:id,until:S.t+45};
  e.events++;
  var d=ENDLESS_DECISIONS[id];
  log('🧭 DECYZJA DYREKTORA: '+d.title+' — wybierz w panelu Więcej → Rywal (45 s, potem wariant pierwszy).',true);
  hintFlash('🧭 Decyzja dyrektora: '+d.title+' — panel Więcej → Rywal.');
  sfx('horn',8,8,0.7);
  refreshEndlessPanel(true);
}
function endlessResolveDecision(idx,expired){
  var e=S.endless;
  if(!e||!e.pending) return;
  var d=ENDLESS_DECISIONS[e.pending.id];
  e.pending=null;
  if(!d) return;
  var opt=d.opts[clamp(idx||0,0,d.opts.length-1)];
  var result=opt.run();
  log('🧭 '+d.title+': '+(expired?'czas minął, wchodzi wariant pierwszy. ':'')+result);
  refreshEndlessPanel(true);
}
var _endlessPanelT=0;
function updateEndless(dt){
  if(!S||!S.endless||S.over||!S.started) return;
  var e=S.endless;
  if(e.expandCd>0) e.expandCd-=dt;
  /* frakcje pasywne: małe, czytelne efekty, bez teleportu daniny */
  if(endlessHasFaction('talu')&&S.noise>0) S.noise=Math.max(0,S.noise-0.14*dt);
  if(endlessHasFaction('lud')) S.morale=clamp(S.morale+0.05*dt,0,96);
  if(endlessHasFaction('gildia')){
    e.gildiaT=(e.gildiaT||110)-dt;
    if(e.gildiaT<=0){ e.gildiaT=120; S.stone+=8;
      log('⚖ Karawana faktorii Gildii: +8 budulca.'); }
  }
  /* zwiad też otwiera świat: odkryta większość planszy = nowy chunk */
  if(e.expandCd<=0&&typeof fogExploredPct==='function'&&fogExploredPct()>=78){
    var dir=(e.dirs.length%2===0)?'E':'S';
    var chunk=expandEndlessChunk(dir,e.dirs.length+1,false);
    if(!chunk) chunk=expandEndlessChunk(dir==='E'?'S':'E',e.dirs.length+1,false);
    e.expandCd=chunk?90:240;
    if(chunk) hintFlash('🗺 Zwiad odsłonił nowy chunk mapy ('+GW+'×'+GH+').');
  }
  if(e.pending&&S.t>=e.pending.until) endlessResolveDecision(0,true);
  e.directorT-=dt;
  if(e.directorT<=0){
    e.directorT=Math.max(55,105-e.stage*5)+simRandom()*25;
    /* co drugie zdarzenie dyrektora to decyzja gracza, nie automat */
    if(e.events%2===1&&!e.pending) endlessDirectorDecision();
    else endlessDirectorEvent();
  }
  _endlessPanelT-=dt;
  if(_endlessPanelT<=0){ _endlessPanelT=1; refreshEndlessPanel(false); }
}
/* ---------- duch rywala i kod wyniku (async multiplayer) ---------- */
function endlessGhostSpice(){
  var e=S.endless; if(!e) return 0;
  if(e.ghost&&e.ghost.t>20){
    var pace=e.ghost.spice/e.ghost.t;
    return Math.min(S.goal,pace*S.t);
  }
  var rate=(SCENARIOS[S.scenario].goal/780)*(0.85+hash(e.seedNum%997,7)*0.5);
  return Math.min(S.goal,rate*S.t*clamp(0.3+S.t/500,0.3,1));
}
function endlessShareCode(){
  var e=S.endless;
  return 'ZAR1.'+e.seed+'.'+S.scenario+'.'+S.mode+'.'+S.opponent+
    '.'+e.stage+'.'+Math.floor(S.spice)+'.'+Math.floor(S.t);
}
function escHtml(v){
  return String(v).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function parseShareCode(txt){
  var p=String(txt||'').trim().split('.');
  if(p.length!==8||p[0]!=='ZAR1') return null;
  /* seed z cudzego kodu trafia do UI: tylko bezpieczny alfabet,
     jak w polu seeda — kod ze znacznikami HTML jest odrzucany */
  if(!/^[A-Za-z0-9_-]{1,24}$/.test(p[1])) return null;
  if(!SCENARIOS[p[2]]||!MODES[p[3]]||!OPPONENTS[p[4]]) return null;
  /* liczby ściśle całkowite i w granicach prawdziwej gry: dawniej
     parseInt przyjmował „5x” jako 5, a etap 999999 i żaropył
     999999999 w 1 s robiły ducha nie do dogonienia i psuły panel */
  if(!/^\d{1,3}$/.test(p[5])||!/^\d{1,6}$/.test(p[6])||!/^\d{1,7}$/.test(p[7]))
    return null;
  var stage=+p[5], spice=+p[6], t=+p[7];
  if(stage<1||stage>99||spice>100000||t>604800) return null;
  if(spice>0&&t<20) return null; /* tempo ducha liczy się od 20 s */
  return {seed:p[1],scenario:p[2],mode:p[3],opponent:p[4],
          stage:stage,spice:spice,t:t};
}
function refreshEndlessPanel(force){
  var box=document.getElementById('endlessInfo');
  if(!box) return;
  if(!S||!S.endless){ box.hidden=true; return; }
  /* panel schowany w szufladzie nie buduje HTML co sekundę: na
     telefonie to stringi i map/filter frakcji w tle gry, a decyzja
     dyrektora i tak ogłasza się banerem i dziennikiem */
  if(!force&&window.innerWidth<=700&&
     !document.body.classList.contains('side-open')) return;
  box.hidden=false;
  var e=S.endless;
  if(!chosenSeed) chosenSeed=e.seed; /* losowy seed wraca do menu i kodu */
  var ghost=Math.floor(endlessGhostSpice());
  var ahead=S.spice>=ghost;
  var fac=e.factions.map(function(id){
    var f=ENDLESS_FACTIONS.filter(function(x){return x.id===id;})[0];
    return f?f.ico+' '+f.name:id;
  }).join(' · ')||'jeszcze żadna — pierwszy chunk po etapie 1';
  var pendHtml='';
  if(e.pending&&ENDLESS_DECISIONS[e.pending.id]){
    var pd=ENDLESS_DECISIONS[e.pending.id];
    pendHtml='<div class="eDecision"><b>🧭 '+pd.title+'</b> <span class="fine">('+
      Math.max(0,Math.ceil(e.pending.until-S.t))+' s)</span><br>'+pd.text+
      '<div class="eCode">'+pd.opts.map(function(o,i){
        return '<button type="button" class="ghostbtn" data-edec="'+i+'">'+o.label+'</button>';
      }).join('')+'</div></div>';
  }
  var html=pendHtml+'<b>♾ Endless · etap '+e.stage+'</b> · seed „'+escHtml(e.seed)+'” · mapa '+GW+'×'+GH+
    ' · chunków: '+e.dirs.length+'<br>'+
    'Danina etapu: '+S.spice+'/'+S.goal+
    (S.opponent!=='none'?' · rywal: '+Math.floor(S.rival.spice)+'/'+S.goal:'')+'<br>'+
    '👻 Duch rywala: '+ghost+' żaropyłu — '+(ahead?'prowadzisz o '+(S.spice-ghost):'duch prowadzi o '+(ghost-S.spice))+
    (e.ghost?' (kod znajomego: etap '+e.ghost.stage+', '+e.ghost.spice+' żaropyłu w '+
      Math.floor(e.ghost.t/60)+':'+(e.ghost.t%60<10?'0':'')+(e.ghost.t%60)+
      ', tempo '+(e.ghost.t>0?(e.ghost.spice/e.ghost.t*60).toFixed(1):'0')+'/min; '+
      'twoje tempo '+(S.t>20?(S.spice/S.t*60).toFixed(1):'—')+'/min)'
      :' (tempo z seeda)')+'<br>'+
    'Frakcje chunków: '+fac+'<br>'+
    '<span class="fine">Dyrektor SI: zdarzeń '+e.events+' · styl gracza: '+S.metrics.style+
    ' · następne zdarzenie za ~'+Math.max(0,Math.ceil(e.directorT/5)*5)+' s</span><br>'+
    '<span class="eNarr">🎙 „'+endlessNarrText('ghost')+'”</span>'+
    '<span class="fine"> (tekst lektora do nagrania tym samym głosem)</span>'+
    '<div class="eCode"><input id="endlessCodeOut" readonly value="'+escHtml(endlessShareCode())+
    '" aria-label="Twój kod ducha rywala"><button type="button" class="ghostbtn" id="btnCodeCopy">Kopiuj kod</button></div>'+
    '<span class="fine">Wyślij kod znajomemu: wczyta ten sam seed i będzie ścigał twojego ducha. '+
    'Sieciowy multiplayer na żywo nie działa w wersji statycznej; hot-seat działa na jednym urządzeniu.</span>';
  if(force||box._html!==html){
    box._html=html; box.innerHTML=html;
    box.querySelectorAll('[data-edec]').forEach(function(b){
      b.addEventListener('click',function(){ endlessResolveDecision(+b.dataset.edec,false); });
    });
    var btn=document.getElementById('btnCodeCopy');
    if(btn) btn.addEventListener('click',function(){
      var inp=document.getElementById('endlessCodeOut');
      inp.select();
      var done=function(){ btn.textContent='✓ Skopiowano'; };
      if(navigator.clipboard&&navigator.clipboard.writeText)
        navigator.clipboard.writeText(inp.value).then(done,function(){ try{document.execCommand('copy');done();}catch(err){} });
      else { try{document.execCommand('copy');done();}catch(err){} }
    });
  }
}
/* ---------- UI menu: toggle, seed, import kodu ---------- */
function syncEndlessUI(){
  document.querySelectorAll('#endlessRow button').forEach(function(b){
    b.classList.toggle('on',(b.dataset.endless==='1')===!!chosenEndless);
  });
  var box=document.getElementById('endlessBox');
  if(box) box.hidden=!chosenEndless;
  var inp=document.getElementById('seedInput');
  if(inp&&document.activeElement!==inp) inp.value=chosenSeed||'';
}
(function wireEndlessUI(){
  document.querySelectorAll('#endlessRow button').forEach(function(b){
    b.addEventListener('click',function(){
      chosenEndless=b.dataset.endless==='1';
      chosenMission=null;
      syncEndlessUI();
      /* wielki przycisk i kontynuacja idą za trybem także po
         przełączeniu endless w „Więcej opcji”, nie tylko kartami */
      if(typeof syncModeCards==='function') syncModeCards();
    });
  });
  var inp=document.getElementById('seedInput');
  if(inp) inp.addEventListener('input',function(){
    chosenSeed=inp.value.trim().replace(/[^A-Za-z0-9_-]/g,'').slice(0,24);
    if(inp.value!==chosenSeed) inp.value=chosenSeed;
    ghostTarget=null;
    var gi=document.getElementById('ghostInfo'); if(gi) gi.textContent='';
  });
  var rnd=document.getElementById('btnSeedRandom');
  if(rnd) rnd.addEventListener('click',function(){
    chosenSeed='tharune-'+Math.floor(Math.random()*90000+10000);
    ghostTarget=null; syncEndlessUI();
  });
  var imp=document.getElementById('btnCodeImport');
  if(imp) imp.addEventListener('click',function(){
    var code=document.getElementById('codeInput').value;
    var g=parseShareCode(code), gi=document.getElementById('ghostInfo');
    if(!g){
      if(gi) gi.textContent='⚠ Nieprawidłowy kod — oczekuję formatu ZAR1.seed.plansza.tryb.przeciwnik.etap.żaropył.czas.';
      return;
    }
    ghostTarget=g; chosenSeed=g.seed; chosenEndless=true; chosenMission=null;
    chosenScenario=g.scenario; chosenMode=g.mode; chosenOpponent=g.opponent;
    if(typeof buildSelectors==='function') buildSelectors();
    syncEndlessUI();
    if(gi) gi.textContent='👻 Duch wczytany: seed „'+g.seed+'”, etap '+g.stage+', żaropył '+
      g.spice+' w '+Math.floor(g.t/60)+':'+(g.t%60<10?'0':'')+(g.t%60)+
      '. Naciśnij „Graj” — ten sam świat, wyścig z duchem.';
    narrateEndless('ghost');
  });
  syncEndlessUI();
})();
