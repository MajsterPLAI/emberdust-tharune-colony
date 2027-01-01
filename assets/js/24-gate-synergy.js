/* Żaropył — moduł JS 24: ◉ Brama Popielisk jako rdzeń synergii.
   Oryginalny pomysł gry: pierścień na końcu wschodniej drogi nie jest
   tylko przyciskiem ekspedycji. Budynki postawione przy wrotach i
   domknięte łańcuchy produkcji budzą rezonans bramy; adresy znaków
   otwierają bogatsze chunki endless, ekspedycje wracają z ładunkiem
   adresu, Talu odpowiada na pieśń ciszy, a dyrektor SI reaguje na
   aktywację wrót handlem, sojusznikiem albo zagrożeniem.
   Efekty wchodzą przez bldFx() (te same limity co dodatki), więc
   synergia wzmacnia łańcuchy, ale nie zastępuje tragarzy ani daniny. */
"use strict";
var GATE_RADIUS=6.5;
var GATE_PAIRS=[
  {id:'handel',name:'Karawana bramna',a:['warehouse'],b:['targ','spichlerz','karczma'],
   fx:{porter:0.05,morale:2},desc:'skład + targ/spichlerz przy wrotach: tragarze +5%, morale +2'},
  {id:'woda',name:'Rosa wrót',a:['wind'],b:['cistern','akwedukt','studnia','fontanna','destylarnia'],
   fx:{prod:0.04,noiseDecay:0.08},desc:'wieża rosy + zapas wody przy wrotach: produkcja +4%, ciszej na popielisku'},
  {id:'zywnosc',name:'Spichlerz światów',a:['greenhouse','sad'],b:['bakery','mlyn','spichlerz','pasieka'],
   fx:{prod:0.04,eatSave:0.04},desc:'oranżeria/sad + piekarnia/młyn przy wrotach: produkcja +4%, żywność starcza dłużej'},
  {id:'ogien',name:'Kuźnia pierścienia',a:['refinery'],b:['kuznia','zbrojownia','mennica','cegielnia','ciesielnia'],
   fx:{prod:0.05,train:0.05},desc:'huta + kuźnia/mennica przy wrotach: produkcja +5%, szkolenie +5%'},
  {id:'cisza',name:'Pieśń Talu',a:['kaplica','dzwonnica'],b:['house','karczma','szkola','lazaret'],
   fx:{noiseDecay:0.15,morale:2},desc:'kaplica/dzwonnica + domy przy wrotach: Talu śpiewa ciszej, morale +2'},
  {id:'straz',name:'Straż wrót',a:['tower','baszta'],b:['barracks','palisada','stajnia'],
   fx:{tower:0.3,raiderSlow:0.04},desc:'wieża/baszta + koszary/palisada przy wrotach: zasięg wież +0,3, banici wolniej'}
];
function gateTile(){
  var sc=(typeof SCENARIOS!=='undefined'&&S)?SCENARIOS[S.scenario]:null;
  return [(sc&&sc.roadEnd||20)+1,9];
}
var _gateCache=null,_gateAt=-9,_gateFor=null,_gateCount=-1;
function gateSynergy(){
  if(!S||!S.buildings) return {pairs:[],tier:0,fx:{},near:0};
  if(_gateCache&&_gateFor===S&&S.t-_gateAt<0.5&&_gateCount===S.buildings.length)
    return _gateCache;
  var gt=gateTile(), nearTypes={}, allTypes={}, near=0;
  /* pętle for zamiast forEach/some/Object.keys co przeliczenie
     (co 0,5 s, przez bldFx): te same pary i sumy, bez domknięć
     i alokacji list kluczy na telefonie (pages26) */
  var blds=S.buildings;
  for(var bi=0;bi<blds.length;bi++){
    var b=blds[bi];
    if(!b.built||!buildingConnected(b)) continue;
    allTypes[b.type]=true;
    if(dist(b.x+0.5,b.y+0.5,gt[0],gt[1])<=GATE_RADIUS){ nearTypes[b.type]=true; near++; }
  }
  var pairs=[], fx={};
  for(var pi=0;pi<GATE_PAIRS.length;pi++){
    var p=GATE_PAIRS[pi];
    var aNear=false,bNear=false,aAll=false,bAll=false;
    for(var ai=0;ai<p.a.length;ai++){
      if(nearTypes[p.a[ai]]) aNear=true;
      if(allTypes[p.a[ai]]) aAll=true;
    }
    for(var bj=0;bj<p.b.length;bj++){
      if(nearTypes[p.b[bj]]) bNear=true;
      if(allTypes[p.b[bj]]) bAll=true;
    }
    /* synergia: oba końce łańcucha istnieją i co najmniej jeden
       stoi przy wrotach — brama wzmacnia to, co lenno już robi */
    if(aAll&&bAll&&(aNear||bNear)){
      pairs.push(p);
      var pkeys=p._fxKeys||(p._fxKeys=Object.keys(p.fx));
      for(var pk=0;pk<pkeys.length;pk++){ var k=pkeys[pk]; fx[k]=(fx[k]||0)+p.fx[k]; }
    }
  }
  var tier=pairs.length>=4?3:(pairs.length>=2?2:(pairs.length>=1?1:0));
  /* rezonans sam w sobie: praca i produkcja rosną z poziomem bramy */
  if(tier>0){ fx.work=(fx.work||0)+0.015*tier; fx.prod=(fx.prod||0)+0.01*tier; }
  _gateCache={pairs:pairs,tier:tier,fx:fx,near:near};
  _gateAt=S.t; _gateFor=S; _gateCount=S.buildings.length;
  return _gateCache;
}
function gateTierName(tier){
  return ['uśpiona','przebudzona','rezonująca','śpiewająca'][clamp(tier||0,0,3)];
}
function gateSynergySummary(){
  var g=gateSynergy();
  if(!g.pairs.length)
    return '◉ Brama '+gateTierName(g.tier)+': postaw przy wrotach parę łańcucha '+
      '(skład+targ, wieża rosy+cysterna, oranżeria+piekarnia, huta+kuźnia, '+
      'kaplica+domy, wieża+koszary), by obudzić synergie.';
  return '◉ Brama '+gateTierName(g.tier)+' (poziom '+g.tier+'/3): '+
    g.pairs.map(function(p){return p.name;}).join(' · ')+
    '. Ładunek adresu: '+(S.gateCharge||0)+'/3'+
    (S.endless?' — następny chunk endless będzie bogatszy.':'.');
}
/* ładunek adresu: ekspedycja i wzrost rezonansu ładują bramę;
   w endless ładunek otwiera bogatszy chunk, poza endless zamienia
   się w wydarzenie (handel / Talu / zagrożenie) */
function gateAddCharge(n,why){
  if(!S||S.over) return;
  S.gateCharge=clamp((S.gateCharge||0)+n,0,3);
  if(why) log('◉ Brama: +'+n+' ładunku adresu ('+why+'). Razem '+S.gateCharge+'/3.');
  var gt=gateTile(); pulse(gt[0],gt[1],'#35d8c6');
}
function gateExpeditionReturned(team){
  gateAddCharge(1,'ekspedycja wróciła');
  if(typeof biomeFor==='function'&&typeof hashStr==='function'&&expDest&&
     (typeof worldsUnlocked!=='function'||worldsUnlocked())){
    var destBiome=biomeFor(hashStr(expDest),1), bb=BIOMES[destBiome];
    if(destBiome==='wodny') S.water=Math.min(waterCap(),S.water+14);
    else if(destBiome==='zielony') S.food=Math.min(foodCap(),S.food+12);
    else if(destBiome==='lodowy') S.noise=Math.max(0,S.noise-14);
    else if(destBiome==='wulkaniczny') S.stone+=12;
    log('◉ Świat docelowy to '+bb.ico+' '+bb.name+': '+bb.chunk+'.');
  }
  var g=gateSynergy();
  /* aktywacja wrót budzi świat po drugiej stronie: dyrektor reaguje */
  var roll=simRandom();
  if(g.tier>=2&&roll<0.38){
    S.noise=Math.max(0,S.noise-22); S.morale=clamp(S.morale+5,0,100);
    log('◉ Talu odpowiada przez bramę pieśnią ciszy: hałas −22%, morale +5. Sojusznik słyszy rezonans lenna.');
  } else if(roll<0.68){
    var st=10+Math.round(simRandom()*10); S.stone+=st;
    log('◉ Kupcy zza bramy dokładają do wymiany: +'+st+' budulca. Handel przez wrota kwitnie przy rezonującej bramie.');
  } else if(S.raidsOn&&roll>0.86){
    announceRaiders([spawnRaider(0)],'⚠ Zwiadowca Seweryna przeszedł przez bramę — ⚔ Do broni!');
    log('◉ Coś przeszło za drużyną przez bramę: zwiadowca Seweryna zna teraz adres lenna. Straż wrót, do broni!',true);
    narrate('attack');
  }
}
function gateEnrichChunk(dir){
  /* adres znaków otwiera chunk: ładunek zamienia się w bogatsze złoża
     w nowym pasie mapy (wołane po expandEndlessChunk) */
  if(!S||!S.endless||!(S.gateCharge>0)) return false;
  var charge=S.gateCharge; S.gateCharge=0;
  var added=0;
  for(var y=0;y<GH;y++)for(var x=0;x<GW;x++){
    var inNew=(dir==='E')?(x>=GW-ENDLESS_CHUNK_E):(y>=GH-ENDLESS_CHUNK_S);
    if(inNew&&spiceAmt[y][x]>0&&!rock[y][x]){
      var bonus=Math.round(spiceAmt[y][x]*(0.25*charge));
      spiceAmt[y][x]+=bonus; spiceMax[y][x]+=bonus; added+=bonus;
    }
  }
  log('◉ Adres bramy otworzył chunk: ładunek '+charge+'/3 zamieniony w bogatsze złoża żaropyłu (+'+added+' w nowym pasie).');
  hintFlash('◉ Brama otworzyła bogatszy chunk endless.');
  return true;
}
/* decyzja dyrektora powiązana z bramą (endless): wybór gracza,
   konsekwencje widoczne, rejestr jak inne decyzje */
if(typeof ENDLESS_DECISIONS!=='undefined'){
  ENDLESS_DECISIONS.gate={title:'◉ Aktywacja wrót',
    text:'Pierścień śpiewa adresem, którego nikt nie wybierał. Po drugiej stronie ktoś odpowiada: kupcy, Talu — albo zwiadowcy Seweryna.',
    opts:[
      {label:'Otwórz na handel: +18 budulca, hałas +12% (ruch przy bramie)',
       run:function(){ S.stone+=18; S.noise=clamp(S.noise+12,0,100); gateAddCharge(1,'handel przez wrota');
         return 'Karawana zza bramy rozładowana. Popieliska słyszą ruch wrót.'; }},
      {label:'Zaśpiewaj z Talu: hałas −30%, morale +6',
       run:function(){ S.noise=Math.max(0,S.noise-30); S.morale=clamp(S.morale+6,0,100); gateAddCharge(1,'pieśń Talu');
         return 'Pieśń ciszy przechodzi przez pierścień. Ryjowiec śpi głębiej.'; }},
      {label:'Zamknij i wzmocnij straż: −8 żywności, banici wolniej przez etap',
       run:function(){ S.food=Math.max(0,S.food-8); S.gateGuardT=240;
         return 'Wrota zamknięte, straż przy pierścieniu. Adres lenna zostaje tajemnicą.'; }}]};
}
