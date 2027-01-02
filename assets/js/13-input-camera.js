/* Żaropył — moduł JS 13/22: 13-input-camera.js
   kamera (obrót, zoom) oraz wejście: mysz i dotyk.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- kamera i wejście (mysz + dotyk) ----------
   Płynna kamera RTS: swobodny obrót o dowolny kąt (przytrzymaj Q/E,
   przyciski ⟲⟳ albo skręt dwoma palcami), przesuwanie z bezwładnością,
   zoom do kursora. Rzut izometryczny liczony z kąta kamery, więc
   budynki pokazują właściwe fasady przy każdym ustawieniu. */
var cam={zoom:1,tx:0,ty:0,tz:1,ttx:0,tty:0,angle:0,tAngle:0,velX:0,velY:0,rotVel:0,zoomVel:0,angleVel:0};
var keysHeld={};
var MAP_CX=(GW-1)/2, MAP_CY=(GH-1)/2;
/* cos/sin kąta kamery liczone raz na zmianę kąta, nie przy każdym
   iso(): rysunek woła iso() tysiące razy na klatkę (złoża, klify,
   podwórka, ludziki), a trygonometria była czystym kosztem. */
var _rotAngle=null,_rotC=1,_rotS=0;
function rotTrig(){
  if(_rotAngle!==cam.angle){ _rotAngle=cam.angle; _rotC=Math.cos(cam.angle); _rotS=Math.sin(cam.angle); }
}
function rotUV(x,y){
  rotTrig();
  var dx=x-MAP_CX, dy=y-MAP_CY;
  return [dx*_rotC-dy*_rotS, dx*_rotS+dy*_rotC];
}
/* viewDepth/iso liczą u/v w zmiennych lokalnych, bez tablicy
   z rotUV: rysunek woła je dla każdego bytu, propa i kafla
   w każdej klatce, a dwie tablice na wywołanie to dziesiątki
   tysięcy alokacji na sekundę i praca dla GC telefonu w środku
   rysowania. Te same wzory co rotUV, wynik co do bitu ten sam.
   isoInto pisze do reużywanego punktu wywołującego (inView,
   prostokąty mgły) — zero alokacji, gdy wynik nie musi żyć. */
function viewDepth(x,y){
  rotTrig();
  var dx=x-MAP_CX, dy=y-MAP_CY;
  var u=dx*_rotC-dy*_rotS, v=dx*_rotS+dy*_rotC;
  return u+v;
}
function iso(x,y){
  rotTrig();
  var dx=x-MAP_CX, dy=y-MAP_CY;
  var u=dx*_rotC-dy*_rotS, v=dx*_rotS+dy*_rotC;
  return [OX+(u-v)*TW/2, OY+(u+v)*TH/2];
}
function isoInto(x,y,out){
  rotTrig();
  var dx=x-MAP_CX, dy=y-MAP_CY;
  var u=dx*_rotC-dy*_rotS, v=dx*_rotS+dy*_rotC;
  out[0]=OX+(u-v)*TW/2; out[1]=OY+(u+v)*TH/2;
  return out;
}
function screenToBase(mx,my){ return [(mx-cam.tx)/cam.zoom,(my-cam.ty)/cam.zoom]; }
function pickTileFloat(mx,my){
  var b=screenToBase(mx,my);
  var du=(b[0]-OX)/(TW/2), dv=(b[1]-OY)/(TH/2);
  var u=(du+dv)/2, v=(dv-du)/2;
  rotTrig();
  return [MAP_CX+u*_rotC+v*_rotS, MAP_CY-u*_rotS+v*_rotC];
}
function pickTile(mx,my){
  var t=pickTileFloat(mx,my);
  return [Math.round(t[0]),Math.round(t[1])];
}
function rotateCamBy(dAngle){ cam.tAngle+=dAngle; }
function rotateCam(dir){ rotateCamBy(dir*Math.PI/2); }
/* bliższy zoom: malowane sprite'y budynków i postaci są w wysokiej
   rozdzielczości, więc przy 5× na telefonie widać twarze, fryzury,
   dachówki, beczki i detale fasad */
function zoomMax(){ return STAGE_W<700?5.2:4.4; }
/* Widoczny prostokąt planszy: canvas minus nakładki, które naprawdę
   zasłaniają mapę (chip celu/alarmu/kroniki u góry, pasek stawiania
   albo rozkazów u dołu). Kamera portretowa kadruje w tym prostokącie,
   nie w całym canvasie — inaczej osada ląduje pod chipem, a cała mapa
   pod paskiem Postaw. Pomiar jest cache'owany na 350 ms, bo clampCam()
   działa przy każdym ruchu palca i nie może wymuszać layoutu co klatkę. */
var _safeRectCache=null,_safeRectAt=0,_safeRectStage='';
function camSafeRect(){
  var stageKey=STAGE_W+'x'+STAGE_H;
  var now=performance.now();
  if(_safeRectCache&&_safeRectStage===stageKey&&now-_safeRectAt<350)
    return _safeRectCache;
  var rect={x:6,y:6,w:Math.max(40,STAGE_W-12),h:Math.max(40,STAGE_H-12)};
  try{
    var cvR=cv.getBoundingClientRect();
    var sx=cvR.width>0?STAGE_W/cvR.width:1;
    var sy=cvR.height>0?STAGE_H/cvR.height:1;
    var top=6,bottom=STAGE_H-6;
    /* Nakładki klasyfikujemy po położeniu, nie po nazwie: chip
       odkryć siedzi przy dole planszy i ma ograniczać dół kadru,
       a nie spychać całą mapę pod siebie jako „górna” belka. */
    ['goalChip','banner','storyChip','compass','placeBar','orderBar']
    .forEach(function(id){
      var el=document.getElementById(id);
      if(!el||el.hidden) return;
      var r=el.getBoundingClientRect();
      if(r.bottom<=cvR.top||r.top>=cvR.bottom||r.width<=0||r.height<=0)
        return;
      var mid=(r.top+r.bottom)/2;
      if(mid<cvR.top+cvR.height/2)
        top=Math.max(top,(r.bottom-cvR.top)*sy+8);
      else
        bottom=Math.min(bottom,(r.top-cvR.top)*sy-8);
    });
    if(bottom-top>=120){ rect.y=top; rect.h=bottom-top; }
  }catch(e){}
  _safeRectCache=rect; _safeRectAt=now; _safeRectStage=stageKey;
  return rect;
}
function camSafeCenter(){
  var r=camSafeRect();
  return [r.x+r.w/2,r.y+r.h/2];
}
/* zoomMin() jest wołane co klatkę (sprężyna zooma w updateCam),
   a wynik zależy tylko od ćwiartki obrotu, rozmiaru planszy
   i bezpiecznego prostokąta — cache na kluczu z tych wartości
   zdejmuje trzy bboxy i alokacje z każdej klatki telefonu.
   Zmiana chipa/paska zmienia safe.w/h, więc klucz sam się
   unieważnia; obrót przez granicę ćwiartki też. */
var _fitZoomKey='',_fitZoomVal=0;
function wholeMapFitZoom(){
  /* baza = najbliższa orientacja kardynalna (0°/90°/180°/270°),
     nie zawsze północ: po obrocie planszy o 180° fit ma zostać
     w tej ćwiartce, a nie obracać planszy z powrotem o 225° */
  var baseIdx=Math.round(cam.tAngle/(Math.PI/2));
  var safe=camSafeRect();
  var key=baseIdx+'|'+GW+'x'+GH+'|'+TW+'|'+TH+'|'+OX+'|'+OY+
    '|'+safe.w+'x'+safe.h;
  if(_fitZoomKey===key) return _fitZoomVal;
  var base=baseIdx*(Math.PI/2), best=0;
  for(var k=-1;k<=1;k++){
    var bb=mapBBoxAt(base+k*Math.PI/4);
    var z=Math.min(safe.w/Math.max(1,bb.maxX-bb.minX),
      safe.h/Math.max(1,bb.maxY-bb.minY));
    if(z>best) best=z;
  }
  _fitZoomKey=key; _fitZoomVal=best;
  return best;
}
function zoomMin(){
  /* podłoga zoomu wynika z kadru całej mapy na tym ekranie:
     nie da się oddalić tak, by plansza była znaczkiem w mgle,
     ale cały fit zawsze pozostaje osiągalny. */
  var fit=wholeMapFitZoom();
  return clamp(fit*0.92,0.12,0.38);
}
function mapBBoxAt(angle){
  /* ciasny bbox samej planszy (kafle -0,5..GW-0,5), nie pustej
     otoczki: przy „całej mapie” każdy procent zoomu ma znaczenie,
     zwłaszcza na pionowym telefonie. Góra dostaje zapas na dachy.
     Liczony analitycznie z rzutu izometrycznego (u−v i u+v to
     funkcje liniowe dx/dy, ekstrema na końcach przedziałów),
     bez tablic narożników i bez podmieniania cam.angle —
     clampCam() woła to przy każdym ruchu kamery. Wynik zgodny
     z dawnym liczeniem narożników co do 1e-6 (harness, kąty co
     5°, plansze 48×34…76×58). Pivot obrotu MAP_CX/MAP_CY jest
     stały także po chunkach endless, więc przedziały dx/dy
     nie są symetryczne przy większej mapie. */
  var c=Math.cos(angle), s=Math.sin(angle);
  var dx0=-0.5-MAP_CX, dx1=GW-0.5-MAP_CX;
  var dy0=-0.5-MAP_CY, dy1=GH-0.5-MAP_CY;
  var a=c-s, b=-(s+c);   /* u−v = a·dx + b·dy */
  var d=c+s, e=c-s;      /* u+v = d·dx + e·dy */
  var pMin=(a>=0?a*dx0:a*dx1)+(b>=0?b*dy0:b*dy1);
  var pMax=(a>=0?a*dx1:a*dx0)+(b>=0?b*dy1:b*dy0);
  var qMin=(d>=0?d*dx0:d*dx1)+(e>=0?e*dy0:e*dy1);
  var qMax=(d>=0?d*dx1:d*dx0)+(e>=0?e*dy1:e*dy0);
  return {minX:OX+pMin*TW/2-TW*0.55, maxX:OX+pMax*TW/2+TW*0.55,
          minY:OY+qMin*TH/2-TW*1.15, maxY:OY+qMax*TH/2+TW*0.45};
}
function clampCam(){
  cam.tz=clamp(cam.tz,zoomMin(),zoomMax());
  /* granice z rzutu planszy przy bieżącym kącie: mapa zawsze trzyma
     się kadru (nie ląduje mała w rogu nad pustą mgłą), a przy dużym
     zoomie kamera nadal dojeżdża do rubieży za mgłą */
  var bb=mapBBoxAt(cam.tAngle), z=cam.tz, safe=camSafeRect();
  cam.ttx=clamp(cam.ttx,safe.x+safe.w*0.12-bb.maxX*z,
    safe.x+safe.w*0.88-bb.minX*z);
  cam.tty=clamp(cam.tty,safe.y+safe.h*0.10-bb.maxY*z,
    safe.y+safe.h*0.90-bb.minY*z);
}
function zoomAt(mx,my,factor){
  var before=screenToBase(mx,my);
  cam.tz=clamp(cam.tz*factor,zoomMin(),zoomMax());
  cam.ttx=mx-before[0]*cam.tz;
  cam.tty=my-before[1]*cam.tz;
  clampCam();
}
/* Programowy cel kamery (camFit, centerCam) jest już policzony dla
   docelowego kąta, zooma i środka. Kotwica obrotu w updateCam()
   (punkt świata spod środka ekranu zostaje pod środkiem) służy
   obrotowi ręcznemu (⟲⟳, Q/E, skręt palcami), gdzie cel przesuwu
   się nie zmienia. Przy camFit zmieniają się wszystkie naraz, więc
   kotwica dopisywała swój przesuw do ttx/tty i psuła kadr:
   pierwsze stuknięcie kompasu po obrocie o 45° lądowało przesunięte
   o 74–121 px (plansza węższa, przycięta z boku), a dopiero drugie
   — gdy kąt już się ustalił i kotwica nie działała — kadrowało
   idealnie (diagnoza liczbowa, runda pages19). Blokada trzyma cel
   do ustalenia sprężyn; ręczny obrót/pan/zoom zmienia cel i sam
   ją zdejmuje, więc sterowanie gracza działa jak dawniej. */
var _camTargetLock=null;
function camLockTarget(){
  _camTargetLock={angle:cam.tAngle,tx:cam.ttx,ty:cam.tty,tz:cam.tz};
}
function camTargetLockActive(){
  if(!_camTargetLock) return false;
  if(Math.abs(cam.tAngle-_camTargetLock.angle)>1e-6||
     Math.abs(cam.ttx-_camTargetLock.tx)>0.6||
     Math.abs(cam.tty-_camTargetLock.ty)>0.6||
     Math.abs(cam.tz-_camTargetLock.tz)>1e-6){
    _camTargetLock=null; return false; /* gracz przejął kamerę */
  }
  if(Math.abs(cam.tAngle-cam.angle)<0.0004&&
     Math.abs(cam.tz-cam.zoom)<0.0004){
    _camTargetLock=null; return false; /* sprężyny ustalone */
  }
  return true;
}
function camFit(){
  /* Cała plansza w kadrze (⌂ / Home / kompas). Na pionowym
     telefonie romb 48×34 ustawiony kardynalnie wypełnia szerokość,
     ale zajmuje tylko wąski pas wysokości i wygląda jak znaczek
     w czarnej mgle. Dlatego wybieramy spośród najbliższej
     orientacji kardynalnej i ±45° od niej ten kąt, który daje
     największy zoom przy zachowaniu CAŁEJ planszy w kadrze;
     kompas pokazuje obrót igłą. Na szerokim ekranie wygrywa
     orientacja kardynalna, jak dotąd północ przy starcie. */
  /* stuknięcie kompasu tuż po zmianie UI (postawienie budynku,
     chip celu zmienił wysokość) nie może kadrować na cache'u
     safe-recta sprzed zmiany — plansza lądowała wtedy mała
     w środku pustego tła i dopiero drugie stuknięcie pomagało.
     camHome() czyści ten cache od dawna; camFit() też musi. */
  _safeRectCache=null;
  var base=Math.round(cam.tAngle/(Math.PI/2))*(Math.PI/2);
  var safe=camSafeRect(), best=null;
  [base,base+Math.PI/4,base-Math.PI/4].forEach(function(angle){
    var bb=mapBBoxAt(angle);
    var bw=Math.max(1,bb.maxX-bb.minX), bh=Math.max(1,bb.maxY-bb.minY);
    var z=Math.min(safe.w*0.985/bw,safe.h*0.97/bh);
    /* orientacja kardynalna ma małą premię: obracamy tylko, gdy
       zysk jest realny. Przy równym zoomie (np. 45° i 135° dają
       ten sam bbox) wygrywa kąt bliższy bieżącemu — plansza nie
       obraca się o zbędne 90° tylko dlatego, że kandydat był
       wcześniej na liście. */
    var score=z*(angle===base?1.04:1)*
      (1-0.002*Math.abs(angle-cam.tAngle)/(Math.PI/4));
    if(!best||score>best.score) best={angle:angle,bb:bb,zoom:z,score:score};
  });
  cam.tAngle=best.angle;
  cam.tz=clamp(best.zoom,zoomMin(),2.2);
  cam.ttx=safe.x+safe.w/2-(best.bb.minX+best.bb.maxX)/2*cam.tz;
  cam.tty=safe.y+safe.h/2-(best.bb.minY+best.bb.maxY)/2*cam.tz;
  cam.velX=0; cam.velY=0; cam.rotVel=0;
  clampCam();
  camLockTarget(); /* kotwica obrotu nie rusza policzonego kadru */
}
/* start mobilny: arkusz zajmuje dół ekranu, więc kamera menu pokazuje
   osadę w widocznym pasku mapy nad arkuszem, nie pusty horyzont.
   Kadr liczymy z rzeczywistej geometrii po ułożeniu layoutu, nie ze
   stałego procentu wysokości: uproszczony arkusz startowy zaczyna się
   ok. 60% wysokości (nie 43%), a po „Więcej opcji” albo z przyciskiem
   „Kontynuuj” rośnie — stały kadr zostawiał szeroki czarny pas mgły
   między osadą a arkuszem. Mierzymy więc arkusz, canvas i listwę
   zasobów, środek odkrytej osady stawiamy w środku widocznego paska
   między listwą a górną krawędzią arkusza, a zoom dobieramy do
   wysokości paska, żeby odkryta ziemia go wypełniała. */
/* proporcje malowanych sprite'ów budynków (wys./szer. plików
   spr-*.webp): przy pierwszym kadrze menu grafiki mogą jeszcze nie
   być wczytane (naturalWidth=0), a dach i tak ma się zmieścić —
   bez tego kadr liczony przed load ucinał dachy u góry paska */
var _menuSpriteAspect={warehouse:.942,house:.648,wind:1.488,cistern:.823,
  refinery:.923,bakery:.947,greenhouse:.916,quarry:.856,barracks:.791,
  tower:1.684,construction:.773,studnia:.867,akwedukt:.854,fontanna:.94,
  sad:.892,spichlerz:.943,mlyn:1.021,wedzarnia:.998,pasieka:.803,
  ciesielnia:.869,cegielnia:.972,kuznia:1.071,warsztat:.763,szklarnia:.909,
  destylarnia:1.071,mennica:.983,karczma:1.024,targ:.774,kaplica:1.114,
  szkola:1.075,laznia:.994,teatr:.83,ratusz:1.094,dzwonnica:1.208,
  baszta:.947,palisada:.854,lazaret:.904,stajnia:.974,obserwatorium:1.198,
  pomnik:1.026,latarnia:1.388,zbrojownia:1.071};
function menuSettlementBBox(){
  /* bbox odkrytej ziemi wokół osady (rdzeń do ~10 pól od składu):
     dalszy zwiad i chunk-i endless nie oddalają kadru menu od osady,
     a skan mgły idzie tylko przy przekadrowaniu menu, nie co klatkę */
  var bb={minX:1e9,minY:1e9,maxX:-1e9,maxY:-1e9}, found=false;
  if(typeof fogExploredArr!=='undefined'&&fogExploredArr){
    for(var y=0;y<GH;y++)for(var x=0;x<GW;x++){
      if(!fogExploredArr[y*GW+x]) continue;
      var dx=x-9, dy=y-8;
      if(dx*dx+dy*dy>100) continue;
      var p=iso(x,y);
      if(p[0]<bb.minX)bb.minX=p[0]; if(p[0]>bb.maxX)bb.maxX=p[0];
      if(p[1]<bb.minY)bb.minY=p[1]; if(p[1]>bb.maxY)bb.maxY=p[1];
      found=true;
    }
  }
  if(!found){ /* mgła jeszcze niegotowa: kadr na samą osadę startową */
    var a=iso(3.5,2.5), b=iso(16.5,13.5);
    bb={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),
        maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};
  }
  /* romb kafla u góry; u dołu NIE dokładamy klifu ani skrajnych
     kafli odkrytej ziemi: dół kadru ma wyznaczać jasny teren
     w zasięgu wzroku, nie przyciemniona mgłą pamięci ziemia ani
     wschodni korytarz drogi poza prawą krawędzią ekranu — inaczej
     pod osadą zostaje szeroki ciemny pas mgły nad arkuszem, choć
     bbox formalnie dochodzi do arkusza */
  bb.minX-=TW*0.55; bb.maxX+=TW*0.55;
  bb.minY-=TH*0.5;
  var visMaxY=null;
  if(typeof fogVisibleArr!=='undefined'&&fogVisibleArr){
    for(var vy=0;vy<GH;vy++)for(var vx=0;vx<GW;vx++){
      if(!fogVisibleArr[vy*GW+vx]) continue;
      var vdx=vx-9, vdy=vy-8;
      if(vdx*vdx+vdy*vdy>100) continue;
      var vp=iso(vx,vy);
      if(visMaxY===null||vp[1]>visMaxY) visMaxY=vp[1];
    }
  }
  /* południowa krawędź wzroku leży na popielisku pod klifem
     płaskowyżu i tonie w gradiencie mgły — kotwicą dołu jest
     podnóże klifu osady, ok. 1,2·TW powyżej krawędzi wzroku,
     inaczej między jasnym płaskowyżem a arkuszem zostaje pas mgły */
  bb.maxY=(visMaxY!==null?visMaxY:bb.maxY)+TH*0.5-TW*1.2;
  /* dachy budynków rdzenia osady: prostokąt malowanego sprite'a
     jak w drawBuildingFull (kąt kamery 0 w menu), z zapasową
     proporcją pliku, dopóki grafika się nie wczyta */
  bb.coreMinX=1e9; bb.coreMaxX=-1e9;
  if(typeof S!=='undefined'&&S&&S.buildings){
    S.buildings.forEach(function(bd){
      var ddx=bd.x+0.5-9, ddy=bd.y+0.5-8;
      if(ddx*ddx+ddy*ddy>196) return;
      var c=iso(bd.x+0.5,bd.y+0.5);
      var img=(typeof SPRITES!=='undefined'&&SPRITES)?SPRITES[bd.type]:null;
      var aspect=(img&&img.naturalWidth>0)?img.naturalHeight/img.naturalWidth
        :(_menuSpriteAspect[bd.type]||0.95);
      var dk=(typeof depthK==='function')?depthK(bd.x+0.5,bd.y+0.5):1;
      var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[bd.type])||2.55)*dk;
      var roofY=c[1]+TW*0.54-w*aspect-TW*0.16;
      if(roofY<bb.minY)bb.minY=roofY;
      if(c[0]-w/2<bb.coreMinX)bb.coreMinX=c[0]-w/2;
      if(c[0]+w/2>bb.coreMaxX)bb.coreMaxX=c[0]+w/2;
    });
  }
  if(bb.coreMaxX<bb.coreMinX){ bb.coreMinX=bb.minX; bb.coreMaxX=bb.maxX; }
  return bb;
}
var _menuCamFraming=false;
var _menuStripKey='';
function menuCamPreview(){
  if(window.innerWidth>700) return;
  var ov=document.getElementById('ovStart');
  if(!ov||ov.hidden) return; /* resize w grze nie rusza kamery gracza */
  /* pierwszy kadr menu liczony synchronicznie, w tej samej klatce
     co pierwsze rysowanie mapy: arkusz jest już w DOM, wymuszamy
     layout i dopiero mierzymy — bez czekania na load, fonty ani
     strażnika geometrii (ten zostaje tylko jako zabezpieczenie).
     resize() w trakcie kadrowania nie rysuje mapy starą kamerą. */
  void ov.offsetHeight;
  _menuCamFraming=true;
  try{ if(typeof resize==='function') resize(true); }
  finally{ _menuCamFraming=false; }
  var sheetEl=ov.querySelector('.sheet');
  if(sheetEl) void sheetEl.offsetHeight;
  cam.angle=0; cam.tAngle=0;
  cam.velX=0; cam.velY=0; cam.rotVel=0; cam.zoomVel=0; cam.angleVel=0;
  var sheet=ov.querySelector('.sheet');
  var cvR=cv.getBoundingClientRect();
  var shR=sheet?sheet.getBoundingClientRect():null;
  var tb=document.getElementById('topbar');
  var tbR=tb?tb.getBoundingClientRect():null;
  /* widoczny pasek mapy w pikselach viewportu: od dołu listwy
     zasobów (canvas zaczyna się tuż pod nią) do górnej krawędzi
     arkusza; bez arkusza albo przy arkuszu poniżej canvasu pasek
     kończy się na dole canvasu */
  var stripTopVp=Math.max(cvR.top,tbR?tbR.bottom:cvR.top);
  var stripBotVp=Math.min(cvR.bottom,shR?shR.top:cvR.bottom);
  _menuStripKey=[Math.round(stripTopVp),Math.round(stripBotVp),
    Math.round(cvR.top),window.innerWidth,window.innerHeight].join('|');
  if(stripBotVp-stripTopVp<70){ /* arkusz prawie na cały ekran */
    stripTopVp=cvR.top;
    stripBotVp=Math.min(cvR.bottom,stripTopVp+Math.max(70,window.innerHeight*0.18));
  }
  /* przeliczenie na współrzędne canvasu (STAGE_W/H). Kadr jest
     kotwiczony, nie centrowany: wizualny dół odkrytej ziemi
     (kafel + klif) ląduje tuż nad arkuszem — zostaje tylko cienki
     gradient mgły ~10 px, bez szerokiego czarnego pasa — a zoom
     dopasowany do wysokości bboxa (dachy + teren + klif) trzyma
     dachy pod górną krawędzią paska. Dzięki kotwicy kadr jest
     poprawny od pierwszego rysowania, także gdy arkusz zmieni
     wysokość o kilka pikseli po wczytaniu fontów: dół dalej
     dochodzi do arkusza, a dachy nie wychodzą za pasek. */
  var sy=cvR.height>0?STAGE_H/cvR.height:1;
  var stripTop=(stripTopVp-cvR.top)*sy, stripBot=(stripBotVp-cvR.top)*sy;
  var topGap=8, botGap=10;
  var availH=Math.max(48,stripBot-stripTop-topGap-botGap);
  var bb=menuSettlementBBox();
  var bh=Math.max(1,bb.maxY-bb.minY);
  /* sufit 4,55: bbox to już wizualny rdzeń (dachy + płaskowyż),
     więc przy 390×844 osada wypełnia pasek jak bohater, a dachy
     i podnóże klifu mieszczą się w nim w całości; przy wyższym
     pasku nadwyżka zostaje jako niebo nad dachami, dół dalej
     trzyma się arkusza */
  var coreW=Math.max(1,(bb.coreMaxX||bb.maxX)-(bb.coreMinX||bb.minX));
  cam.tz=clamp(Math.min(availH/bh,(STAGE_W-12)/coreW,4.55),
    zoomMin(),zoomMax());
  cam.ttx=STAGE_W/2-((bb.coreMinX||bb.minX)+(bb.coreMaxX||bb.maxX))/2*cam.tz;
  cam.tty=(stripBot-botGap)-bb.maxY*cam.tz;
  /* gdyby bbox przy minimalnym zoomie i tak nie mieścił się
     w pasku (bardzo niski pasek), dachy mają pierwszeństwo:
     teren schodzi pod arkusz zamiast zostawiać pas mgły */
  var topY=bb.minY*cam.tz+cam.tty;
  if(topY<stripTop+topGap) cam.tty+=stripTop+topGap-topY;
  /* rdzeń osady (budynki przy składzie) nie może wyjechać bokiem
     poza ekran, gdy odkryta ziemia jest szersza niż pasek */
  if(typeof S!=='undefined'&&S&&S.buildings&&S.buildings.length){
    var cMin=1e9,cMax=-1e9;
    S.buildings.forEach(function(bd){
      var ddx=bd.x+0.5-9, ddy=bd.y+0.5-8;
      if(ddx*ddx+ddy*ddy>196) return;
      var p=iso(bd.x+0.5,bd.y+0.5);
      if(p[0]-TW*1.35<cMin)cMin=p[0]-TW*1.35;
      if(p[0]+TW*1.35>cMax)cMax=p[0]+TW*1.35;
    });
    if(cMax>cMin){
      var lo=6-cMax*cam.tz, hi=STAGE_W-6-cMin*cam.tz;
      if(lo<=hi) cam.ttx=clamp(cam.ttx,lo,hi);
    }
  }
  clampCam();
  cam.zoom=cam.tz; cam.tx=cam.ttx; cam.ty=cam.tty;
  /* jeden rysunek od razu po przekadrowaniu: pętla pod nakładką
     rysuje rzadko (~0,9 s), a arkusz zmienił wysokość teraz.
     Sam ruch kamery nie wypieka tła od nowa (cache terenu). */
  if(typeof draw==='function'&&typeof S!=='undefined'&&S){
    try{ draw(); }catch(e){}
  }
}
/* przekadrowanie po zmianie wysokości arkusza, sklejone do jednej
   klatki: „Więcej opcji”, pojawienie się „Kontynuuj”, obrót telefonu
   i resize nie mierzą layoutu co klatkę ani przy przeciąganiu */
var _menuCamQueued=false,_menuCamTimer=null;
function menuCamPreviewSoon(){
  if(_menuCamQueued) return;
  _menuCamQueued=true;
  var done=false;
  function run(){
    if(done) return;
    done=true; _menuCamQueued=false;
    if(_menuCamTimer){ clearTimeout(_menuCamTimer); _menuCamTimer=null; }
    menuCamPreview();
  }
  requestAnimationFrame(run);
  /* zapas na przydławiony rAF pod nakładką (telefon oszczędza
     baterię w menu, a kadr ma się poprawić od razu po zmianie
     arkusza, nie przy następnym odświeżeniu mapy) */
  _menuCamTimer=setTimeout(run,80);
}
(function(){
  var ov=document.getElementById('ovStart');
  var sheet=ov?ov.querySelector('.sheet'):null;
  if(typeof ResizeObserver!=='undefined'){
    /* arkusz i listwa zasobów zmieniają się też bez kliknięcia:
       fonty po wczytaniu, język, dolny pasek aplikacji, powrót
       z intro — pasek mapy między nimi zmienia wtedy wysokość */
    /* synchronicznie przed następną klatką: zmiana rozmiaru arkusza
       (fonty, Kontynuuj, dolny pasek) nie może zostawić starego
       kadru do czasu rAF/timera — pierwszy stabilny kadr ma być
       poprawny od razu. Pomiar tylko przy otwartym menu. */
    var ro=new ResizeObserver(function(){ menuCamPreview(); });
    if(sheet) ro.observe(sheet);
    var tb=document.getElementById('topbar');
    if(tb) ro.observe(tb);
  }
  /* zmiana geometrii okna (obrót, pasek przeglądarki, zmiana
     viewportu) przekadrowuje synchronicznie w tej samej klatce —
     inaczej pierwszy kadr po zmianie pokazuje stary, zły kadr do
     czasu rAF/timera. Pomiar tylko przy otwartym menu mobilnym
     (menuCamPreview samo wraca w grze i na desktopie). */
  window.addEventListener('resize',function(){ menuCamPreview(); });
  window.addEventListener('orientationchange',function(){ menuCamPreview(); });
  window.addEventListener('load',function(){ menuCamPreview(); });
  if(document.fonts&&document.fonts.ready&&document.fonts.ready.then)
    document.fonts.ready.then(function(){ menuCamPreview(); });
  /* strażnik późnych zmian layoutu w menu: pasek przeglądarki,
     fonty i dolny pasek aplikacji potrafią przesunąć arkusz albo
     listwę bez resize i bez zmiany rozmiaru arkusza. Trzy odczyty
     rect co 350 ms tylko przy otwartym arkuszu startowym i tylko
     przekadrowanie, gdy pasek mapy zmienił się o ponad 3 px —
     żadnych pomiarów co klatkę ani podczas przeciągania. */
  setInterval(function(){
    if(window.innerWidth>700||!ov||ov.hidden) return;
    var cvR=cv.getBoundingClientRect();
    var shR=sheet?sheet.getBoundingClientRect():null;
    var tb=document.getElementById('topbar');
    var tbR=tb?tb.getBoundingClientRect():null;
    var key=[Math.round(Math.max(cvR.top,tbR?tbR.bottom:cvR.top)),
      Math.round(Math.min(cvR.bottom,shR?shR.top:cvR.bottom)),
      Math.round(cvR.top),window.innerWidth,window.innerHeight].join('|');
    if(key!==_menuStripKey) menuCamPreview();
  },350);
})();
function settlementCoreBBox(){
  var wh=(typeof firstBuilding==='function')?firstBuilding('warehouse'):null;
  var cx=wh?wh.x+0.5:9, cy=wh?wh.y+0.5:8;
  var bb={minX:1e9,minY:1e9,maxX:-1e9,maxY:-1e9}, found=false;
  if(typeof S!=='undefined'&&S&&S.buildings){
    S.buildings.forEach(function(bd){
      if(dist(bd.x+0.5,bd.y+0.5,cx,cy)>13) return;
      var c=iso(bd.x+0.5,bd.y+0.5);
      var img=(typeof SPRITES!=='undefined'&&SPRITES)?SPRITES[bd.type]:null;
      var aspect=(img&&img.naturalWidth>0)?img.naturalHeight/img.naturalWidth
        :(_menuSpriteAspect[bd.type]||0.95);
      var dk=(typeof depthK==='function')?depthK(bd.x+0.5,bd.y+0.5):1;
      var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[bd.type])||2.55)*dk;
      var baseY=c[1]+TW*0.54;
      bb.minX=Math.min(bb.minX,c[0]-w/2);
      bb.maxX=Math.max(bb.maxX,c[0]+w/2);
      bb.minY=Math.min(bb.minY,baseY-w*aspect-TW*0.16);
      bb.maxY=Math.max(bb.maxY,baseY+TH*0.8);
      found=true;
    });
  }
  if(!found){
    var a=iso(4,3), b=iso(13,13);
    bb={minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),
      maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};
  }
  return bb;
}
function camHome(){
  /* Start na osadzie, cała mapa pod kompasem. Zoom wynika z rozmiaru
     kafla i bboxa rdzenia osady w bezpiecznym prostokącie, nie ze
     stałej 2,8/53%: ten sam kadr działa w portrecie, po obrocie
     telefonu i przy pasku stawiania. resize(true) najpierw, żeby
     nie kadrować rozmiarem sprzed zamknięcia arkusza startowego. */
  if(typeof resize==='function') resize(true);
  _safeRectCache=null;
  cam.tAngle=Math.round(cam.tAngle/(Math.PI*2))*Math.PI*2;
  cam.angle=cam.tAngle;
  var safe=camSafeRect(), bb=settlementCoreBBox();
  var bw=Math.max(1,bb.maxX-bb.minX), bh=Math.max(1,bb.maxY-bb.minY);
  var desired=(STAGE_W<700?40:42)/Math.max(1,TW);
  var fit=Math.min(safe.w*0.94/bw,safe.h*0.88/bh);
  cam.tz=clamp(Math.min(desired,fit),zoomMin(),zoomMax());
  cam.ttx=safe.x+safe.w/2-(bb.minX+bb.maxX)/2*cam.tz;
  cam.tty=safe.y+safe.h/2-(bb.minY+bb.maxY)/2*cam.tz;
  cam.velX=0; cam.velY=0; cam.rotVel=0;
  clampCam();
  cam.zoom=cam.tz; cam.tx=cam.ttx; cam.ty=cam.tty;
}
/* Punkt świata pod środkiem bezpiecznego prostokąta dla kamery
   docelowej — resize/orientacja zachowują ten punkt i pozorną
   wielkość kafla zamiast zostawiać planszę w przypadkowym miejscu. */
function camTargetCenterWorld(){
  var safe=camSafeRect();
  var bx=(safe.x+safe.w/2-cam.ttx)/cam.tz;
  var by=(safe.y+safe.h/2-cam.tty)/cam.tz;
  var du=(bx-OX)/(TW/2), dv=(by-OY)/(TH/2);
  var u=(du+dv)/2, v=(dv-du)/2;
  var c=Math.cos(cam.tAngle), s=Math.sin(cam.tAngle);
  return [MAP_CX+u*c+v*s,MAP_CY-u*s+v*c];
}
function camSetTargetCenterWorld(world,zoom){
  cam.tz=clamp(zoom,zoomMin(),zoomMax());
  var saved=cam.angle; cam.angle=cam.tAngle;
  var p=iso(world[0],world[1]);
  cam.angle=saved;
  var safe=camSafeRect();
  cam.ttx=safe.x+safe.w/2-p[0]*cam.tz;
  cam.tty=safe.y+safe.h/2-p[1]*cam.tz;
  clampCam();
}
/* Start gry/misji/zapisu: kamera na osadzie od razu i jeszcze raz
   po ułożeniu layoutu (arkusz startowy znika, pasek przeglądarki
   chowa się, canvas dostaje docelowy rozmiar). Powtórka działa
   tylko, gdy gracz w międzyczasie nie ruszył kamery ani alarm
   jej nie przejął — cel kamery musi być ten sam co po starcie.
   Bez tego na telefonie (GitHub Pages) pierwszy kadr potrafił
   zostać na pustej/czarnej planszy przy żywym HUD. */
var _camHomeSoonToken=0;
function camHomeSoon(){
  camHome();
  var tok=++_camHomeSoonToken;
  var want={tx:cam.ttx,ty:cam.tty,tz:cam.tz};
  [60,240,700].forEach(function(ms){
    setTimeout(function(){
      if(tok!==_camHomeSoonToken) return;
      if(!S||!S.started||S.over) return;
      if(Math.abs(cam.ttx-want.tx)>2||Math.abs(cam.tty-want.ty)>2||
         Math.abs(cam.tz-want.tz)>0.01) return; /* gracz/alarm przejął kamerę */
      camHome();
      want={tx:cam.ttx,ty:cam.tty,tz:cam.tz};
      if(typeof draw==='function'){ try{ draw(); }catch(e){} }
    },ms);
  });
}
function updateCam(dt){
  if(dt<=0)return;
  /* przytrzymane klawisze: obrót i przesuwanie */
  var rot=0;
  if(keysHeld.q)rot-=1;
  if(keysHeld.e)rot+=1;
  if(rot)cam.tAngle+=rot*1.55*dt;
  var panX=0,panY=0,panSp=560*dt;
  /* edge-pan jak w KaM Remake i klasycznych RTS (tylko mysz, delikatnie) */
  if(mousePos&&!dragState&&S&&S.started&&!S.tool&&
     !(typeof fullOverlayOpen==='function'&&fullOverlayOpen())){
    var m=16, es=620*dt;
    if(mousePos[0]<m)panX+=es*(1-mousePos[0]/m);
    if(mousePos[0]>STAGE_W-m)panX-=es*(1-(STAGE_W-mousePos[0])/m);
    if(mousePos[1]<m)panY+=es*(1-mousePos[1]/m);
    if(mousePos[1]>STAGE_H-m)panY-=es*(1-(STAGE_H-mousePos[1])/m);
  }
  if(keysHeld.a||keysHeld.arrowleft)panX+=panSp;
  if(keysHeld.d||keysHeld.arrowright)panX-=panSp;
  if(keysHeld.w||keysHeld.arrowup)panY+=panSp;
  if(keysHeld.s||keysHeld.arrowdown)panY-=panSp;
  if(panX||panY){ cam.ttx+=panX; cam.tty+=panY; clampCam(); }
  /* bezwładność obrotu: skręt dwoma palcami albo puszczenie Q/E
     dokręca planszę z tarciem, jak ciężki stół z makietą */
  if(!dragState&&Math.abs(cam.rotVel)>0.02&&!rot){
    cam.tAngle+=cam.rotVel*dt;
    cam.rotVel*=Math.pow(0.06,dt);
  } else if(rot){
    cam.rotVel=rot*1.55;
  }
  /* bezwładność po przeciągnięciu */
  if(!dragState&& (Math.abs(cam.velX)>4||Math.abs(cam.velY)>4)){
    cam.ttx+=cam.velX*dt; cam.tty+=cam.velY*dt; clampCam();
    var damp=Math.pow(0.02,dt);
    cam.velX*=damp; cam.velY*=damp;
  }
  /* podczas przeciągania/szczypania kamera idzie 1:1 za palcem —
     bez gumowego opóźnienia plansza nie pływa i nie trzęsie się pod ręką */
  var direct=(typeof dragState!=='undefined')&&dragState&&
    (dragState.mode==='pinch'||(dragState.mode==='maybePan'&&dragState.moved));
  /* kotwica obrotu: punkt świata pod środkiem ekranu przed zmianą
     kąta ma zostać pod środkiem po obrocie (⟲⟳, kompas, Q/E) */
  var anchorWorld=(!direct&&Math.abs(cam.tAngle-cam.angle)>0.0004&&
    !camTargetLockActive())
    ? pickTileFloat(STAGE_W/2,STAGE_H/2) : null;
  var anchorTx=cam.tx, anchorTy=cam.ty, anchorAngle=cam.angle;
  if(direct){
    cam.tx=cam.ttx; cam.ty=cam.tty; cam.zoom=cam.tz; cam.angle=cam.tAngle;
    cam.zoomVel=0; cam.angleVel=0;
  } else {
    /* sprężyny kamery: obrót i zoom dochodzą z lekkim, fizycznym
       przesterowaniem (masa obiektywu), przesuw krytycznie tłumiony */
    var kP=1-Math.exp(-dt*10);
    cam.angleVel+=((cam.tAngle-cam.angle)*52-cam.angleVel*13.5)*dt;
    cam.angle+=cam.angleVel*dt;
    cam.zoomVel+=((cam.tz-cam.zoom)*46-cam.zoomVel*12.2)*dt;
    cam.zoom=clamp(cam.zoom+cam.zoomVel*dt,zoomMin()*0.92,zoomMax()*1.04);
    cam.tx+=(cam.ttx-cam.tx)*kP;
    cam.ty+=(cam.tty-cam.ty)*kP;
    /* dociągnij do celu, gdy różnica jest podpikselowa — inaczej kamera
       nigdy się nie zatrzymuje i obraz drży o ułamki piksela */
    if(Math.abs(cam.ttx-cam.tx)<0.05)cam.tx=cam.ttx;
    if(Math.abs(cam.tty-cam.ty)<0.05)cam.ty=cam.tty;
    if(Math.abs(cam.tz-cam.zoom)<0.0004&&Math.abs(cam.zoomVel)<0.002){cam.zoom=cam.tz;cam.zoomVel=0;}
    if(Math.abs(cam.tAngle-cam.angle)<0.0004&&Math.abs(cam.angleVel)<0.002){cam.angle=cam.tAngle;cam.angleVel=0;}
    if(anchorWorld&&Math.abs(cam.angle-anchorAngle)>0.00001){
      /* kompensacja tylko obrotu: oczekiwany przesuw (pan) zostaje,
         punkt świata spod środka wraca pod środek ekranu */
      var expTx=anchorTx+(cam.ttx-anchorTx)*kP;
      var expTy=anchorTy+(cam.tty-anchorTy)*kP;
      var ap=iso(anchorWorld[0],anchorWorld[1]);
      var adx=STAGE_W/2-(ap[0]*cam.zoom+expTx);
      var ady=STAGE_H/2-(ap[1]*cam.zoom+expTy);
      cam.tx+=adx; cam.ty+=ady; cam.ttx+=adx; cam.tty+=ady;
      clampCam();
    }
  }
  if(updateCam._na==null||Math.abs(updateCam._na-cam.angle)>0.0004){
    updateCam._na=cam.angle;
    /* igła kompasu raz, nie getElementById w każdej klatce obrotu */
    if(!updateCam._needle)
      updateCam._needle=document.getElementById('compassNeedle');
    if(updateCam._needle)
      updateCam._needle.style.transform='rotate('+(-cam.angle*180/Math.PI)+'deg)';
  }
}
function canvasPos(e){
  var r=cv.getBoundingClientRect();
  return [e.clientX-r.left, e.clientY-r.top];
}
/* Stuknięcie trafia DOKŁADNIE w pole pod palcem — duch pojawia się tam,
   gdzie gracz stuknął, bez zgadywania przesunięcia. Tylko podczas
   przeciągania ducha celujemy nad palec, żeby budynek było widać
   spod dłoni; po puszczeniu duch zostaje na pokazanym polu. */
function aimTile(e,p){ return pickTile(p[0],p[1]); }
var lastPointerPos=null;
/* chwyt ducha za dach: sylwetka ducha sięga ekranowo nad kafle za
   placem, więc sam test kafla gubił przeciąganie zaczęte na dachu */
function ghostSpriteHit(p){
  if(!placeLock||!S.tool) return false;
  var cx=placeLock[0]+0.5, cy=placeLock[1]+0.5, c=iso(cx,cy);
  var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[S.tool])||2.55);
  var img=(typeof SPRITES!=='undefined'&&SPRITES)?SPRITES[S.tool]:null;
  var aspect=(img&&img.naturalWidth>0)?img.naturalHeight/img.naturalWidth:0.95;
  var h=w*aspect, baseY=c[1]+TW*0.54;
  var sx=c[0]*cam.zoom+cam.tx;
  var top=(baseY-h)*cam.zoom+cam.ty, bottom=baseY*cam.zoom+cam.ty;
  return p[1]>=top&&p[1]<=bottom&&Math.abs(p[0]-sx)<=w*0.45*cam.zoom;
}
function dragTile(e,p){
  if(e.pointerType==='touch') return pickTile(p[0],p[1]-58);
  return pickTile(p[0],p[1]);
}
/* Śledzenie palców gestu: kolejność dotknięć trzyma tablica id,
   pozycje mutują się w miejscu. Ruch palca na telefonie leci
   60–120×/s, więc bez Object.keys/map i nowego obiektu pozycji
   na każdy ruch — mniej alokacji i pracy GC w środku gestu.
   Gest szczypania używa dwóch pierwszych palców; trzeci palec
   (przypadkowy dotyk dłonią) nie zabija gestu, a po podniesieniu
   jednego palca ze szczypania pozostały dalej przesuwa mapę,
   zamiast być martwy do podniesienia ręki (pages32). */
var pointers={}, pointerIds=[], dragState=null, lastTap=null;
function trackPointer(id,x,y){
  var pt=pointers[id];
  if(!pt){ pt={x:x,y:y}; pointers[id]=pt; pointerIds.push(id); }
  else { pt.x=x; pt.y=y; }
  return pt;
}
function untrackPointer(id){
  if(!pointers[id]) return;
  delete pointers[id];
  var i=pointerIds.indexOf(id);
  if(i>=0) pointerIds.splice(i,1);
}
function cancelDragTimer(ds){
  if(ds&&ds.longTimer){ clearTimeout(ds.longTimer); ds.longTimer=null; }
}
function startPinch(){
  var a=pointers[pointerIds[0]], b=pointers[pointerIds[1]];
  if(!a||!b){ dragState=null; return; }
  dragState={mode:'pinch',idA:pointerIds[0],idB:pointerIds[1],
    pinchD:dist(a.x,a.y,b.x,b.y),
    pinchA:Math.atan2(b.y-a.y,b.x-a.x),
    pinchMid:[(a.x+b.x)/2,(a.y+b.y)/2],
    pinchT:performance.now()};
}
/* po szczypaniu jeden palec zostaje na planszy: przechodzi
   w przesuwanie mapy od bieżącej pozycji (moved=true, więc
   puszczenie nie wybiera obiektu jak stuknięcie) */
function resumePanAfterPinch(){
  var pt=pointers[pointerIds[0]];
  if(!pt){ dragState=null; return; }
  var t=pickTile(pt.x,pt.y);
  dragState={mode:'maybePan',sx:pt.x,sy:pt.y,cx:pt.x,cy:pt.y,
    lx:pt.x,ly:pt.y,lt:performance.now(),tile:t,lastTile:t,
    moved:true,button:0,vx:0,vy:0,pointerType:'touch',
    grabGhost:false,panned:true,fromPinch:true};
}
/* koniec jednego palca w trakcie szczypania: dwa palce dalej
   szczypią (nowa para bez skoku kamery), jeden przesuwa mapę,
   zero kończy gest. Zwraca true, gdy gest był szczypaniem. */
function endPinchPointer(){
  if(!dragState||dragState.mode!=='pinch') return false;
  if(pointerIds.length>=2) startPinch();
  else if(pointerIds.length===1) resumePanAfterPinch();
  else dragState=null;
  return true;
}
function clearPointers(){
  cancelDragTimer(dragState);
  pointers={}; pointerIds.length=0; dragState=null;
}
var placeLock=null, pendingRally=false; /* duch budynku zatwierdzany przyciskiem Postaw */
/* Ostatnie DOBRE pole ducha. Mysz prowadzi ducha za kursorem, więc
   droga kursora do przycisku ✓ Postaw przecinała kafle pod panelem
   (często mgłę): duch lądował na złym polu, pasek robił się czerwony,
   a pierwszy klik „Postaw” tylko ratował ducha zamiast budować
   (gra od zera 31.12). Wejście kursora na pasek przywraca ostatnie
   dobre pole, więc jeden klik buduje. */
var lastGoodGhost=null;
var lastPointerType=(window.matchMedia&&window.matchMedia('(pointer:fine)').matches)?'mouse':'touch';
/* dobre miejsca pod bieżące narzędzie: zielone = przy drodze do składu,
   bursztynowe = wolne, ale odcięte. Liczone przy wyborze narzędzia
   i po postawieniu, rysowane co klatkę spod ducha. */
var placeTiles=[], placeTilesAt=0, placeSpots=[], placeSpotsKey='';
function placeSpotSignature(){
  if(!S||!S.tool||S.tool==='demolish'||S.tool==='road') return '';
  var safeC=camSafeCenter(), c=pickTile(safeC[0],safeC[1]);
  var d=DEFS[S.tool];
  var afford=(S.water>=(d.cost||0)&&S.stone>=(d.stone||0))?1:0;
  return S.tool+'|'+planStateHash()+'|'+afford+'|'+
    Math.round(c[0]/3)+','+Math.round(c[1]/3);
}
function refreshPlaceTiles(){
  placeTiles=[]; placeSpots=[]; placeTilesAt=performance.now();
  placeSpotsKey=placeSpotSignature();
  if(!S||!S.tool||S.tool==='demolish'||S.tool==='road') return;
  /* zamiast zalewać planszę siatką dobrych pól, pokazujemy tylko
     kilka proponowanych miejsc (te same, po których chodzi ⟳ Inne).
     Dawna lista placeTiles dla całej planszy nie była już nigdzie
     rysowana, a jej liczenie przy wyborze narzędzia i malowaniu
     dróg przycinało późną planszę — kandydaci liczą się raz. */
  if(typeof ghostCandidates==='function') placeSpots=ghostCandidates(S.tool);
}
function refreshPlaceTilesSoon(){
  if(performance.now()-placeTilesAt>160) refreshPlaceTiles();
  else if(!refreshPlaceTilesSoon._t)
    refreshPlaceTilesSoon._t=setTimeout(function(){
      refreshPlaceTilesSoon._t=null; refreshPlaceTiles();
    },170);
}
/* Duch startuje na naprawdę dobrym polu, nie tylko najbliższym:
   punktacja łączy odległość od środka widoku, długość automatycznej
   drogi (przy sieci = najlepiej), zwartość kolonii (bliżej istniejących
   budynków = krótsze trasy tragarzy). Lista kandydatów zasila też
   przycisk ⟳ Inne — kolejne dobre miejsca bez polowania po mapie. */
function ghostCandidates(tool,near){
  var safeC=(typeof camSafeCenter==='function')?camSafeCenter():
    [STAGE_W/2,STAGE_H/2];
  var c=near||pickTile(safeC[0],safeC[1]);
  var distF=(tool==='warehouse')?null:roadDistField(null);
  var blockers=S.buildings.concat(S.queue.filter(function(q){
    return q.kind==='building';
  }));
  var warehouses=buildingsOf('warehouse');
  var scored=[], fallback=[];
  for(var y=0;y<GH-1;y++)for(var x=0;x<GW-1;x++){
    var info=placementInfo(tool,x,y);
    if(!info.ok) continue;
    var roughAuto=0;
    if(distF){
      roughAuto=1e9;
      adjacentTiles(x,y).forEach(function(t){
        if(inMap(t[0],t[1])&&distF[t[1]*GW+t[0]]<roughAuto)
          roughAuto=distF[t[1]*GW+t[0]];
      });
      /* miejsce poza zasięgiem auto-drogi nie jest „dobrym
         miejscem”, ale na ciasnej mapie lepszy budowalny plac bez
         drogi niż żaden: trafia na listę awaryjną i wraca tylko,
         gdy nie ma ani jednego miejsca z drogą */
      if(roughAuto>AUTO_ROAD_MAX){
        fallback.push({x:x,y:y,roughAuto:roughAuto,
          score:dist(x+0.5,y+0.5,c[0],c[1])*0.34+
            (info.connected!==false?0:6),
          connected:!!info.connected,fallback:true});
        continue;
      }
    }
    /* Malowany sprite jest szerszy niż plac 2×2, więc duch tuż przy
       istniejącym budynku wygląda, jakby na niego nachodził, choć
       kafle są wolne. Kandydaci dostają karę za brak odstępu od
       budynków i placów budowy; zwartość kolonii nadal pomaga, ale
       dopiero po zachowaniu czytelnej przerwy między bryłami. */
    var nearB=6, clearancePenalty=0, minGap=99;
    blockers.forEach(function(b){
      var d=dist(x+0.5,y+0.5,b.x+0.5,b.y+0.5);
      if(d<nearB) nearB=d;
      var gapX=Math.max(0,Math.max(b.x-(x+2),x-(b.x+2)));
      var gapY=Math.max(0,Math.max(b.y-(y+2),y-(b.y+2)));
      var gap=Math.sqrt(gapX*gapX+gapY*gapY);
      if(gap<minGap) minGap=gap;
      if(gap<1) clearancePenalty+=(1-gap)*9;
      if(d<5.0) clearancePenalty+=(5.0-d)*5.5;
    });
    var score=dist(x+0.5,y+0.5,c[0],c[1])*0.34
      +roughAuto*1.35
      +Math.abs(Math.min(nearB,7)-5)*0.35+clearancePenalty
      +(minGap<0.95?(0.95-minGap)*6:0)
      -(info.connected!==false?2.5:0);
    if(tool==='warehouse'){
      var access=warehouseAccessInfo(x,y);
      if(!access.ok) continue;
      var nearestWh=1e9;
      warehouses.forEach(function(w){
        nearestWh=Math.min(nearestWh,dist(x+0.5,y+0.5,w.x+0.5,w.y+0.5));
      });
      /* nowy skład ma skracać trasy, nie dublować stary: premiujemy
         wyjścia drogowe i popielisko/złoże w okolicy, karzemy
         przyklejenie do istniejącego składu */
      score+=Math.max(0,7-nearestWh)*1.6
        -Math.min(4,access.roadable)*0.7
        -Math.min(18,access.sandNear)*0.10
        -Math.min(80,access.depositNear)*0.025;
      scored.push({x:x,y:y,score:score,autoLen:0,minGap:minGap,
        connected:true,access:access});
    } else {
      scored.push({x:x,y:y,score:score,roughAuto:roughAuto,
        minGap:minGap,connected:!!info.connected});
    }
  }
  scored.sort(function(a,b){return a.score-b.score;});
  /* luz od brył jest tylko karą w punktacji, nie twardym filtrem:
     dawny filtr „roomy” usuwał wszystkie ciasne, lecz poprawne
     miejsca, gdy istniało luźne miejsce z nieważną auto-drogą —
     na ciasnej mapie „Znajdź dobre miejsce” zwracało pustkę */
  if(tool!=='warehouse'){
    /* Walidacja właściwa: plan liczony z wyłączeniem footprintu
       kandydata. Wstępne pole odległości mogło prowadzić drogę przez
       przyszły budynek; takie miejsce nie trafia na pierścień ani
       pod ducha. Sprawdzamy tylko czołówkę, żeby telefon nie liczył
       BFS dla każdego wolnego placu. */
    var validated=[], fullPlans=0;
    for(var vi=0;vi<scored.length&&validated.length<10&&vi<140;vi++){
      var cand0=scored[vi];
      /* Szybka walidacja na wspólnym polu odległości: rekonstrukcja
         trasy z wyłączeniem footprintu kandydata. Gdy się uda,
         długość jest optymalna także przy wyłączeniu (wspólne pole
         jest relaksacją, a trasa osiąga jego odległość bez wchodzenia
         na footprint). Pełny BFS z wyłączeniem liczymy tylko, gdy
         rekonstrukcja się nie uda (trasa wspólna szła przez przyszły
         budynek) — dawniej 28 pełnych BFS przycinało wybór budynku
         na telefonie. Wynik walidacji identyczny. */
      var plan=null;
      if(distF){
        var excl=[cand0.x,cand0.y], bestT=null, bd=1e9;
        adjacentTiles(cand0.x,cand0.y).forEach(function(t){
          if(!roadableTile(t[0],t[1],excl)) return;
          var td=distF[t[1]*GW+t[0]];
          if(td<bd){ bd=td; bestT=t; }
        });
        if(bestT&&bd<=AUTO_ROAD_MAX)
          plan=bd===0?[]:planFromField(distF,bestT[0],bestT[1],excl);
      }
      if(!plan){
        if(fullPlans>=40) continue; /* limit pełnych BFS na telefon */
        fullPlans++;
        plan=planAutoRoad(cand0.x,cand0.y);
      }
      if(!plan) continue;
      cand0.autoLen=plan.length;
      cand0.score+=(plan.length-cand0.roughAuto)*1.35;
      validated.push(cand0);
    }
    scored=validated.sort(function(a,b){return a.score-b.score;});
    if(!scored.length&&fallback.length){
      /* ciasna mapa: żadne miejsce z auto-drogą, ale budowalne
         place istnieją — duch staje na najlepszym z nich, a pasek
         uczciwie ostrzega o braku drogi zamiast udawać pustkę */
      scored=fallback.sort(function(a,b){return a.score-b.score;})
        .slice(0,10);
      scored.forEach(function(cand){ cand.autoLen=-1; });
    }
  }
  var out=[];
  [3.1,1.5].forEach(function(minDist){
    scored.forEach(function(cand){
      if(out.length>=7) return;
      var far=out.every(function(o){
        return dist(o[0],o[1],cand.x,cand.y)>=minDist;});
      if(far){
        var spot=[cand.x,cand.y];
        spot.autoLen=(cand.autoLen==null?0:cand.autoLen);
        spot.connected=!!cand.connected;
        spot.fallback=!!cand.fallback;
        spot.score=cand.score;
        out.push(spot);
      }
    });
  });
  return out;
}
function findGhostStart(tool,near){
  var cands=ghostCandidates(tool,near);
  if(cands.length) return cands[0];
  /* Brak kandydata zwykle znaczy „nie stać cię” albo brak odkrytej
     skały przy drodze. Duch nadal nie może startować na budynku:
     wybieramy najbliższy wolny plac 2×2, a pasek stawiania powie,
     czemu nie da się go jeszcze postawić. */
  var c=near||pickTile(STAGE_W/2,STAGE_H/2), best=null, bestScore=1e9;
  for(var y=0;y<GH-1;y++)for(var x=0;x<GW-1;x++){
    var blocked=0, road=0, sand=0;
    for(var dy=0;dy<2;dy++)for(var dx=0;dx<2;dx++){
      if(buildingAt(x+dx,y+dy)||queuedAt(x+dx,y+dy)) blocked++;
      if(isRoad(x+dx,y+dy)) road++;
      if(isSand(x+dx,y+dy)) sand++;
    }
    var score=blocked*100+road*35+sand*25+dist(x+0.5,y+0.5,c[0],c[1]);
    if(score<bestScore){ bestScore=score; best=[x,y]; }
  }
  return best||[clamp(c[0],0,GW-2),clamp(c[1],0,GH-2)];
}
/* ⟳ Inne: następne dobre miejsce z listy kandydatów */
function cycleGhostSpot(){
  if(!S.tool||S.tool==='road'||S.tool==='demolish') return;
  var cands=ghostCandidates(S.tool);
  if(!cands.length){ hintFlash('Brak wolnego dobrego miejsca dla: '+DEFS[S.tool].name+'.'); return; }
  var idx=-1;
  if(placeLock) cands.forEach(function(cand,i){
    if(cand[0]===placeLock[0]&&cand[1]===placeLock[1]) idx=i;
  });
  var next=cands[(idx+1)%cands.length];
  placeLock=[next[0],next[1]]; S.hover=[next[0],next[1]];
  if(next.fallback)
    hintFlash('⚠ Na tej ciasnej mapie nie ma wolnego miejsca z auto-drogą — duch stoi na budowalnym polu bez pewnej drogi do składu.');
  else clearHintFlash();
  pulse(next[0]+0.5,next[1]+0.5,'#82e28d'); haptic(10);
  refreshPlaceTiles(); refreshPlaceBar();
}
/* stuknięcie tuż obok dobrego pola: duch sam przeskakuje na najbliższe
   wolne dobre miejsce zamiast tylko odmawiać */
function snapGhostNear(x,y,reason){
  if(!S.tool||S.tool==='road'||S.tool==='demolish') return false;
  /* przyciągamy tylko do zwalidowanych dobrych miejsc: wolny plac
     bez auto-drogi nie może udawać dobrego tylko dlatego, że jest
     najbliżej palca */
  var cands=ghostCandidates(S.tool,[x,y]).filter(function(cand){
    return dist(cand[0],cand[1],x,y)<=3.2;
  });
  if(!cands.length) return false;
  cands.sort(function(a,b){
    return dist(a[0],a[1],x,y)-dist(b[0],b[1],x,y)||a.score-b.score;
  });
  var best=cands[0];
  placeLock=[best[0],best[1]]; S.hover=[best[0],best[1]];
  pulse(best[0]+0.5,best[1]+0.5,'#82e28d');
  refreshPlaceTiles(); refreshPlaceBar();
  if(reason){
    /* komunikat mówi o dwóch różnych polach wprost: tamto było złe
       (np. mgła), to pod duchem jest odkryte — inaczej pasek
       „przy drodze ✓” wyglądał na sprzeczny z „mgła nie” */
    var roadOk=best.connected||best.autoLen>=0;
    hintFlash('Tam nie postawisz — '+reason+'. Duch stoi teraz na odkrytym polu '+
      (roadOk?'przy drodze do składu ✓.':'bez pewnej drogi do składu ⚠ — pasek poniżej ostrzega.'));
  }
  return true;
}
var boxMode=false, mousePos=null, lastGroupKey='', lastGroupT=0;
var hintTimer=null, hintFlashUntil=0;
function hintFlash(msg){
  var h=document.getElementById('hint');
  h.innerHTML=msg; h.classList.add('flash');
  document.body.classList.remove('hint-hide');
  hintFlashUntil=performance.now()+2600;
  if(hintTimer){ clearTimeout(hintTimer); hintTimer=null; }
  hintTimer=setTimeout(function(){ hintTimer=null; hintFlashUntil=0; h.classList.remove('flash'); refreshHint(); },2600);
}
function clearHintFlash(){
  var h=document.getElementById('hint');
  if(hintTimer){ clearTimeout(hintTimer); hintTimer=null; }
  hintFlashUntil=0;
  if(h) h.classList.remove('flash');
  refreshHint();
}
function restoreGoodGhost(){
  if(!S||!S.tool||S.tool==='road'||S.tool==='demolish'||!placeLock) return;
  if(placementInfo(S.tool,placeLock[0],placeLock[1]).ok) return;
  var back=(lastGoodGhost&&lastGoodGhost.tool===S.tool&&
    placementInfo(S.tool,lastGoodGhost.x,lastGoodGhost.y).ok)
    ? [lastGoodGhost.x,lastGoodGhost.y] : findGhostStart(S.tool,placeLock);
  if(back&&placementInfo(S.tool,back[0],back[1]).ok){
    placeLock=[back[0],back[1]]; S.hover=[back[0],back[1]];
    clearHintFlash();
    refreshPlaceTiles(); refreshPlaceBar();
  }
}
function refreshHint(){
  if(performance.now()<hintFlashUntil){ document.body.classList.remove('hint-hide'); return; }
  /* telefon/tablet: podpowiedź to toast na mapie; gdy działa pasek
     Postaw/Rozkazy albo karta wyboru, toast ustępuje im miejsca */
  var hintBusy=!!(S.tool||S.pendingOrder||pendingRally||S.selSoldiers.length);
  document.body.classList.toggle('hint-hide',hintBusy);
  /* domyślna podpowiedź sama znika z mapy po kilku sekundach */
  if(hintTimer){ clearTimeout(hintTimer); hintTimer=null; }
  if(!hintBusy) hintTimer=setTimeout(function(){
    if(!document.getElementById('hint').classList.contains('flash'))
      document.body.classList.add('hint-hide');
  },7000);
  var toolHint=S.tool?HINTS[S.tool]:null;
  var narrow=window.matchMedia&&window.matchMedia('(max-width:980px)').matches;
  document.getElementById('hint').innerHTML=toolHint||
    (pendingRally?'⚑ Stuknij pole, w którym mają zbierać się rekruci z tych koszar.':
    (S.pendingOrder?(S.pendingOrder==='attackmove'?'⚔ Atakuj: stuknij cel — oddział walczy po drodze.':'➜ Idź: stuknij miejsce docelowe. Oddział nie ściga banitów.'):
    (S.selSoldiers.length?'Oddział: '+S.selSoldiers.length+' żołnierzy.':
    (narrow?'Stuknij obiekt · przeciągaj mapę · podwójne stuknięcie przybliża · skręt dwoma palcami obraca.':
    'Stuknięcie wybiera obiekt · przeciąganie przesuwa · skręt dwoma palcami obraca planszę · szczypanie przybliża.'))));
}
/* tooltip tylko na żądanie: Alt, przytrzymanie kursora ~0,7 s
   albo długie dotknięcie — plansza zostaje czysta */
var tipState={x:0,y:0,tile:null,since:0,shown:false,alt:false,longPress:false};
function hideTooltip(){ document.getElementById('tooltip').hidden=true; tipState.shown=false; }
/* dymek nie przeżywa dotknięcia innego elementu niż plansza:
   menu ☰, szuflada, pasek budowy i przyciski kamery chowają go
   od razu (pages27 — wcześniej wracał po zamknięciu menu).
   Stuknięcie planszy chowa go w obsłudze canvasu poniżej. */
document.addEventListener('pointerdown',function(e){
  if(e.target!==cv) hideTooltip();
},true);
function noteHover(p,t,pointerType){
  var key=t?t[0]+','+t[1]:'';
  if(key!==tipState.key||dist(p[0],p[1],tipState.x,tipState.y)>26){
    tipState.key=key; tipState.since=performance.now(); tipState.shown=false;
    if(!tipState.alt) hideTooltip();
  }
  tipState.x=p[0]; tipState.y=p[1]; tipState.tile=t; tipState.pointerType=pointerType;
  if(tipState.alt&&t) updateTooltip(p,t,pointerType);
}
function tooltipTick(){
  if(tipState.shown||!tipState.tile||tipState.pointerType==='touch') return;
  if(performance.now()-tipState.since>700&&S.hover){
    tipState.shown=true;
    updateTooltip([tipState.x,tipState.y],tipState.tile,tipState.pointerType);
  }
}
cv.addEventListener('pointerdown',function(e){
  e.preventDefault();
  cv.setPointerCapture&&e.pointerId!=null&&cv.setPointerCapture(e.pointerId);
  var p=canvasPos(e), t=aimTile(e,p);
  lastPointerPos=p;
  trackPointer(e.pointerId,p[0],p[1]);
  hideTooltip(); tipState.longPress=false;
  cam.velX=0; cam.velY=0;
  if(pointerIds.length===2){
    /* drugi palec zaczyna szczypanie: timer długiego dotknięcia
       pierwszego palca musi zgasnąć, inaczej dymek wyskakuje
       w środku szczypania, gdy palce stoją w miejscu */
    cancelDragTimer(dragState);
    cam.rotVel=0;
    startPinch();
    return;
  }
  if(pointerIds.length>2) return; /* trzeci palec: gest trwa dalej */
  if(e.button===2){
    /* prawy przycisk ma jedno znaczenie: rozkaz zaznaczonego wojska
       (albo wyjście z trybu budowy/rozkazu, gdy wojska nie zaznaczono) */
    if(S.tool){ setTool(null); return; }
    if(S.pendingOrder||pendingRally){ S.pendingOrder=null; pendingRally=false; refreshArmyButtons(); refreshHint(); return; }
    if(S.selSoldiers.length&&inMap(t[0],t[1])){
      var rd=(typeof describeAtScreen==='function')?describeAtScreen(p,t):describeTile(t);
      if(rd&&rd.kind==='raider') dispatchCommand({type:'attackTarget',target:rd.ref});
      else dispatchCommand({type:'order',kind:'move',x:t[0],y:t[1]});
      hintFlash('Rozkaz przyjęty: '+(rd&&rd.kind==='raider'?'atak na banitę':'idź')+'.');
    }
    return;
  }
  lastPointerType=e.pointerType||'touch';
  var panMode=(e.button===1)||(!S.tool);
  var wantBox=!S.tool&&e.button===0&&(boxMode||e.shiftKey);
  /* chwyt ducha: przeciąganie zaczęte na budynku przesuwa budynek,
     przeciąganie zaczęte gdzie indziej przesuwa mapę — jak w grach
     mobilnych, bez trybów do zgadywania */
  var grabGhost=!!(e.pointerType!=='mouse'&&S.tool&&S.tool!=='road'&&S.tool!=='demolish'&&placeLock&&
    ((t[0]>=placeLock[0]-1&&t[0]<=placeLock[0]+2&&t[1]>=placeLock[1]-1&&t[1]<=placeLock[1]+2)||
     (typeof ghostSpriteHit==='function'&&ghostSpriteHit(p))));
  dragState={mode:wantBox?'box':(panMode?'maybePan':'tool'),sx:p[0],sy:p[1],cx:p[0],cy:p[1],lx:p[0],ly:p[1],lt:performance.now(),
             tile:t,lastTile:t,moved:false,button:e.button,vx:0,vy:0,pointerType:e.pointerType,
             grabGhost:grabGhost,panned:false};
  if(e.pointerType==='touch'){
    dragState.longTimer=setTimeout(function(){
      if(dragState&&!dragState.moved){
        tipState.longPress=true; tipState.shown=true;
        updateTooltip(p,t,'mouse');
      }
    },560);
  }
  if(S.tool==='road'||S.tool==='demolish'){
    dragState.mode='paint';
    /* Drogi nie malujemy jeszcze przy dotknięciu: stuknięcie ma
       najpierw zwalidować całą trasę i zamówić ją od sieci do celu.
       Dawniej cel trafiał do kolejki przed trasą, budowniczy stawiał
       odizolowane pole, a przy braku trasy pole zostawało mimo
       komunikatu, że droga nie dojdzie. Przeciągnięcie maluje ręcznie. */
    if(S.tool==='demolish') paintAt(t,t);
  }
  /* duch budynku nie skacze przy samym dotknięciu: przesuwa go dopiero
     stuknięcie (przy puszczeniu) albo przeciągnięcie za budynek */
});
cv.addEventListener('pointermove',function(e){
  var p=canvasPos(e);
  lastPointerPos=p;
  mousePos=e.pointerType==='mouse'?p:null;
  var pt=pointers[e.pointerId];
  if(pt){ pt.x=p[0]; pt.y=p[1]; }
  if(dragState&&dragState.mode==='pinch'){
    var pa2=pointers[dragState.idA], pb2=pointers[dragState.idB];
    if(pa2&&pb2){
      var d=dist(pa2.x,pa2.y,pb2.x,pb2.y);
      var midX=(pa2.x+pb2.x)/2, midY=(pa2.y+pb2.y)/2;
      if(dragState.pinchD) zoomAt(midX,midY,d/dragState.pinchD);
      /* skręt dwoma palcami = obrót planszy o ten sam kąt */
      var pa=Math.atan2(pb2.y-pa2.y,pb2.x-pa2.x);
      var dA=pa-dragState.pinchA;
      while(dA>Math.PI)dA-=Math.PI*2;
      while(dA<-Math.PI)dA+=Math.PI*2;
      cam.tAngle+=dA; dragState.pinchA=pa;
      var nowP=performance.now(), dtP=Math.max(8,nowP-(dragState.pinchT||nowP))/1000;
      dragState.pinchT=nowP;
      cam.rotVel=clamp((cam.rotVel||0)*0.6+(dA/dtP)*0.4,-3.2,3.2);
      /* przesunięcie środka szczypania przesuwa kamerę */
      cam.ttx+=midX-dragState.pinchMid[0];
      cam.tty+=midY-dragState.pinchMid[1];
      dragState.pinchMid[0]=midX; dragState.pinchMid[1]=midY;
      clampCam();
      dragState.pinchD=d;
    }
    return;
  }
  /* kafel pod palcem liczymy tylko, gdy ktoś go użyje: mysz
     (duch, dymek) albo malowanie drogi/rozbiórki. Samo
     przesuwanie mapy palcem nie potrzebuje kafla co ruch. */
  var t=(e.pointerType==='mouse'||
    (dragState&&dragState.mode==='paint'))?aimTile(e,p):null;
  var aimT=t;
  if(e.pointerType==='mouse'){
    lastPointerType='mouse';
    var hoverChanged=!S.hover||S.hover[0]!==aimT[0]||S.hover[1]!==aimT[1];
    S.hover=inMap(aimT[0],aimT[1])?aimT:null;
    /* mysz: duch podąża za kursorem, klik stawia — klasyczne RTS.
       Pasek stawiania odświeżamy tylko przy zmianie pola; zmiany
       zasobów i tak nanosi odświeżenie HUD kilka razy na sekundę,
       a ruch myszy w obrębie pola nie musi mielić DOM. */
    var ghostMoved=false;
    if(S.tool&&S.tool!=='road'&&S.tool!=='demolish'&&inMap(aimT[0],aimT[1])&&
       (!placeLock||placeLock[0]!==aimT[0]||placeLock[1]!==aimT[1])){
      placeLock=[aimT[0],aimT[1]]; ghostMoved=true;
    }
    noteHover(p,aimT,e.pointerType);
    if(S.tool&&(ghostMoved||hoverChanged)) refreshPlaceBar();
  }
  if(!dragState) return;
  var dx=p[0]-dragState.lx, dy=p[1]-dragState.ly;
  var now=performance.now(), dtm=Math.max(8,now-dragState.lt)/1000;
  if(Math.abs(p[0]-dragState.sx)+Math.abs(p[1]-dragState.sy)>7){
    dragState.moved=true;
    if(dragState.longTimer){ clearTimeout(dragState.longTimer); dragState.longTimer=null; }
    hideTooltip();
  }
  if(dragState.mode==='box'){
    dragState.cx=p[0]; dragState.cy=p[1];
  } else if(dragState.mode==='paint'){
    if(inMap(t[0],t[1])) paintAt(dragState.lastTile,t);
    dragState.lastTile=t;
  } else if(dragState.mode==='tool'&&dragState.moved&&dragState.grabGhost&&
      S.tool&&S.tool!=='road'&&S.tool!=='demolish'){
    /* przeciąganie za budynek: duch idzie nad palcem, żeby było go
       widać; po puszczeniu zostaje na pokazanym polu i czeka na Postaw */
    var gt=dragTile(e,p);
    if(inMap(gt[0],gt[1])&&(!placeLock||placeLock[0]!==gt[0]||placeLock[1]!==gt[1])){
      placeLock=[gt[0],gt[1]]; S.hover=[gt[0],gt[1]];
      refreshPlaceBar();
    }
  } else if((dragState.mode==='maybePan'||dragState.mode==='tool')&&dragState.moved){
    dragState.panned=true;
    cam.ttx+=dx; cam.tty+=dy; clampCam();
    /* prędkość bezwładności uśredniona z kilku ruchów — ostatni, czasem
       przypadkowy segment nie wyrzuca kamery po puszczeniu palca */
    dragState.vx=(dragState.vx||0)*0.65+(dx/dtm)*0.35;
    dragState.vy=(dragState.vy||0)*0.65+(dy/dtm)*0.35;
    cv.style.cursor='grabbing';
  }
  dragState.lx=p[0]; dragState.ly=p[1]; dragState.lt=now;
});
function placementHint(t){ refreshPlaceBar(); }
function paintAt(from,to){
  if(S.tool==='road'){
    paintRoadLine(from[0],from[1],to[0],to[1]);
    refreshPlaceTilesSoon();
  } else if(S.tool==='demolish'){
    if(from[0]===to[0]&&from[1]===to[1]&&typeof spriteHitAt==='function'&&lastPointerPos){
      var dh=spriteHitAt(lastPointerPos[0],lastPointerPos[1]);
      if(dh&&dh.kind==='building'){ dispatchCommand({type:'demolish',x:dh.ref.x,y:dh.ref.y}); return; }
    }
    var steps=Math.max(Math.abs(to[0]-from[0]),Math.abs(to[1]-from[1]),1);
    for(var i=0;i<=steps;i++){
      var x=Math.round(from[0]+(to[0]-from[0])*i/steps), y=Math.round(from[1]+(to[1]-from[1])*i/steps);
      if(isRoad(x,y)) dispatchCommand({type:'demolish',x:x,y:y});
      else if(i===steps) dispatchCommand({type:'demolish',x:x,y:y});
    }
  }
}
cv.addEventListener('pointerup',function(e){
  var p=canvasPos(e), t=aimTile(e,p);
  untrackPointer(e.pointerId);
  cv.style.cursor=S.tool?'crosshair':'grab';
  if(!dragState) return;
  /* palec podniesiony ze szczypania: gest przechodzi dalej
     (szczypanie nową parą albo przesuwanie jednym palcem),
     a nie umiera do podniesienia całej ręki */
  if(endPinchPointer()) return;
  var ds=dragState; dragState=null;
  cancelDragTimer(ds);
  if(tipState.longPress){ tipState.longPress=false; return; }
  if(ds.button===2) return;
  if(ds.mode==='box'){
    boxMode=false; /* ramka tylko Shift+przeciąganie; przycisku ramki nie ma */
    var x0=Math.min(ds.sx,ds.cx||p[0]),x1=Math.max(ds.sx,ds.cx||p[0]);
    var y0=Math.min(ds.sy,ds.cy||p[1]),y1=Math.max(ds.sy,ds.cy||p[1]);
    if(x1-x0<10&&y1-y0<10){ /* Shift+klik: dodaj żołnierza do wyboru */
      var dd=(typeof describeAtScreen==='function')?describeAtScreen(p,t):null;
      if(dd&&dd.kind==='soldier') selectSoldiers([dd.ref],true);
      else if(typeof selectAtScreen==='function') selectAtScreen(p,t);
      else selectAt(t);
      return;
    }
    var picked=S.soldiers.filter(function(so){
      var c=iso(so.x,so.y), sx=c[0]*cam.zoom+cam.tx, sy=c[1]*cam.zoom+cam.ty;
      return sx>=x0&&sx<=x1&&sy>=y0&&sy<=y1;
    });
    if(picked.length){ selectSoldiers(picked,e.shiftKey); hintFlash('⬚ Zaznaczono żołnierzy: '+picked.length+'.'); haptic(15); }
    else hintFlash('⬚ Ramka pusta — przeciągnij ją wokół swoich żołnierzy.');
    return;
  }
  if(ds.mode==='paint'){
    /* stuknięcie narzędziem drogi (bez przeciągania): cała trasa do sieci
       składu wytycza się sama; przeciąganie nadal maluje ręcznie */
    if(S.tool==='road'&&!ds.moved&&inMap(ds.tile[0],ds.tile[1])){
      var ri2=placementInfo('road',ds.tile[0],ds.tile[1]);
      var route=ri2.ok?planRoadToTile(ds.tile[0],ds.tile[1]):null;
      if(route&&route.length){
        var beforeQ=S.queue.length;
        route.forEach(function(rt){ dispatchCommand({type:'place',tool:'road',x:rt[0],y:rt[1]}); });
        if(S.queue.length>beforeQ){
          pushUndo('Droga: '+(S.queue.length-beforeQ)+' pól',S.queue.slice(beforeQ));
          hintFlash('✓ Droga wytyczona sama: '+(S.queue.length-beforeQ)+' pól do sieci składu.');
          sfx('place',ds.tile[0],ds.tile[1],0.8); haptic(14);
        }
      } else if(route&&route.length===0){
        hintFlash('✓ To pole jest już połączone z siecią składu albo droga jest zamówiona.');
      } else if(!ri2.ok){
        hintFlash('Tu nie postawisz drogi — '+ri2.reason+'.');
      } else {
        hintFlash('Tu droga nie dojdzie po skale albo jest za daleko od sieci — przeciągnij ją ręcznie bliżej składu.');
      }
    }
    refreshPlaceTiles(); refreshPlaceBar(); return;
  }
  if(ds.moved&&ds.mode==='tool'&&ds.grabGhost&&S.tool&&S.tool!=='road'&&S.tool!=='demolish'){
    /* przeciągnij budynek i puść: dobre pole stawia od razu (z auto-drogą),
       złe zostawia ducha i powód w pasku — bez osobnego stukania Postaw */
    if(placeLock){
      var gi=placementInfo(S.tool,placeLock[0],placeLock[1]);
      if(gi.ok&&((S.tool==='warehouse'&&!warehouseAccessInfo(placeLock[0],placeLock[1]).ok)||(S.tool!=='warehouse'&&!cachedPlanAutoRoad(S.tool,placeLock[0],placeLock[1])))){
        refreshPlaceBar();
        hintFlash('⚠ To miejsce nie ma pewnego połączenia drogowego. Stuknij ✓ Postaw tylko, jeśli świadomie chcesz budynek bezczynny do czasu dociągnięcia drogi.');
        return;
      }
      if(gi.ok){ confirmPlace(); return; }
      if(snapGhostNear(placeLock[0],placeLock[1],gi.reason)){ haptic(12); return; }
      pulse(placeLock[0]+0.5,placeLock[1]+0.5,'#ff6250');
      haptic(30); shakePlaceBar();
      hintFlash('Tu nie postawisz — '+gi.reason+'.');
    }
    refreshPlaceBar();
    return;
  }
  if(ds.moved&&(ds.mode==='maybePan'||ds.mode==='tool')){
    /* przeciąganie mapy (także w trybie budowy, gdy nie chwytamy ducha) */
    var stale=performance.now()-ds.lt>90;  /* palec stał przed puszczeniem */
    cam.velX=stale?0:clamp(ds.vx||0,-950,950);   /* bezwładność kamery */
    cam.velY=stale?0:clamp(ds.vy||0,-950,950);
    return;
  }
  if(ds.mode==='tool'&&S.tool&&S.tool!=='road'&&S.tool!=='demolish'){
    if(!inMap(t[0],t[1])) return;
    placeLock=[t[0],t[1]]; S.hover=[t[0],t[1]];
    var info=placementInfo(S.tool,t[0],t[1]);
    /* jedno stuknięcie/klik w dobre pole stawia budynek od razu, razem
       z automatyczną drogą; złe pole tylko przesuwa ducha i mówi, czemu
       nie. Cofnij (↩) ratuje pomyłkę, a tryb stawiania kończy się
       po postawieniu — drugie stuknięcie nie stawia kopii. */
    if(info.ok&&((S.tool==='warehouse'&&!warehouseAccessInfo(t[0],t[1]).ok)||(S.tool!=='warehouse'&&!cachedPlanAutoRoad(S.tool,t[0],t[1])))){
      refreshPlaceBar();
      hintFlash('⚠ To miejsce nie ma pewnego połączenia drogowego. Stuknij ✓ Postaw tylko, jeśli świadomie chcesz budynek bezczynny do czasu dociągnięcia drogi.');
      return;
    }
    if(info.ok){ confirmPlace(); return; }
    if(snapGhostNear(t[0],t[1],info.reason)){ haptic(12); return; }
    pulse(t[0]+0.5,t[1]+0.5,'#ff6250');
    haptic(30); shakePlaceBar(); sfx('error',t[0],t[1],0.7);
    hintFlash('Tu nie postawisz — '+info.reason+'.');
    refreshPlaceBar();
    return;
  }
  if(ds.mode==='maybePan'&&!ds.moved){
    /* podwójne stuknięcie: kamera przybliża do palca albo wraca —
       gest znany z map mobilnych, bez szukania przycisków +/− */
    var nowTap=performance.now();
    if(ds.pointerType==='touch'&&lastTap&&nowTap-lastTap.t<340&&
       dist(p[0],p[1],lastTap.x,lastTap.y)<52&&!S.pendingOrder&&!pendingRally){
      lastTap=null;
      zoomAt(p[0],p[1],cam.tz<1.9?1.9:0.53);
      haptic(10);
      return;
    }
    lastTap={t:nowTap,x:p[0],y:p[1]};
    /* stuknięcie ma jedno znaczenie: wybór obiektu. Wyjątki to tylko
       jawnie włączone tryby: oczekujący rozkaz albo punkt zbiórki. */
    if(!inMap(t[0],t[1])&&!(typeof spriteHitAt==='function'&&spriteHitAt(p[0],p[1]))) return;
    var d0=(typeof describeAtScreen==='function')?describeAtScreen(p,t):describeTile(t);
    if(pendingRally&&S.selected&&S.selected.kind==='building'&&S.selected.ref.type==='barracks'){
      S.selected.ref.rally=[t[0],t[1]]; pendingRally=false;
      var rb=document.getElementById('btnRally'); if(rb)rb.classList.remove('on');
      pulse(t[0],t[1],'#35d8c6');
      hintFlash('⚑ Punkt zbiórki koszar ustawiony — nowi rekruci pójdą tam sami.');
      return;
    }
    if(S.pendingOrder&&S.selSoldiers.length){
      if(S.pendingOrder==='attackmove'&&d0&&d0.kind==='raider'){
        dispatchCommand({type:'attackTarget',target:d0.ref});
        hintFlash('⚔ Atak! Oddział ściga banitę.');
      } else {
        dispatchCommand({type:'order',kind:S.pendingOrder,x:t[0],y:t[1]});
        hintFlash(S.pendingOrder==='attackmove'?'⚔ Atakuj! Oddział walczy po drodze.':'➜ Idź! Oddział idzie na wskazane miejsce.');
      }
      S.pendingOrder=null; refreshArmyButtons(); refreshHint();
      return;
    }
    if(d0&&d0.kind==='soldier'){
      selectSoldiers([d0.ref],e.shiftKey);
      pulse(t[0],t[1],'#35d8c6');
      hintFlash((d0.ref.hero?'★ Ser Radomir':UNIT_TYPES[d0.ref.type].name+' '+d0.ref.name)+' gotowy do rozkazu.');
      return;
    }
    if(typeof selectAtScreen==='function') selectAtScreen(p,t); else selectAt(t);
    refreshHint();
  }
});
/* system anuluje dotyk (powiadomienie, gest systemowy): ten sam
   porządek co przy podniesieniu palca, ale bez wyboru obiektu —
   timer dymka gaśnie, a pozostały palec dalej steruje kamerą */
cv.addEventListener('pointercancel',function(e){
  untrackPointer(e.pointerId);
  hideTooltip(); tipState.longPress=false;
  cv.style.cursor=S.tool?'crosshair':'grab';
  if(endPinchPointer()) return;
  cancelDragTimer(dragState);
  dragState=null;
});
cv.addEventListener('pointerleave',function(){ S.hover=null; mousePos=null; hideTooltip(); });
cv.addEventListener('contextmenu',function(e){ e.preventDefault(); });
cv.addEventListener('wheel',function(e){
  e.preventDefault();
  var p=canvasPos(e);
  zoomAt(p[0],p[1],Math.exp(-e.deltaY*0.0016));
},{passive:false});
window.addEventListener('keydown',function(e){
  /* Escape zamyka kronikę/kodeks/rozdział, także gdy pod spodem jest menu startu */
  if(e.key==='Escape'){
    if(!document.getElementById('ovStoryEvent').hidden){ e.preventDefault(); closeStoryEvent(false); return; }
    if(!document.getElementById('ovChronicle').hidden){ e.preventDefault(); closeOverlay('ovChronicle'); return; }
    if(!document.getElementById('ovRules').hidden){ e.preventDefault(); closeOverlay('ovRules'); return; }
    if(!document.getElementById('ovPause').hidden){ e.preventDefault(); closePauseMenu(); return; }
    if(!document.getElementById('ovStart').hidden&&S.started&&!S.over){ e.preventDefault(); closeStartMenu(); return; }
  }
  /* skróty gry nie działają pod menu/kroniką/końcem gry — spacja nie
     odblokowuje pauzy pod overlayem, narzędzia nie wybierają się w tle */
  if(document.querySelector('.overlay:not([hidden])')) return;
  if(e.target&&e.target.tagName==='INPUT') return; /* suwak muzyki: strzałki należą do niego */
  var k=e.key.toLowerCase();
  if(e.key==='Alt'){ e.preventDefault(); tipState.alt=true; if(tipState.tile)updateTooltip([tipState.x,tipState.y],tipState.tile,'mouse'); }
  if(S.tool&&k.indexOf('arrow')===0){
    /* budowanie z klawiatury: strzałki przesuwają ducha, Enter stawia */
    e.preventDefault();
    if(!S.hover) S.hover=[Math.round(MAP_CX),Math.round(MAP_CY)];
    var dxy={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
    S.hover=[clamp(S.hover[0]+dxy[0],0,GW-1),clamp(S.hover[1]+dxy[1],0,GH-1)];
    if(S.tool!=='road'&&S.tool!=='demolish') placeLock=[S.hover[0],S.hover[1]];
    placementHint.key=null; placementHint(S.hover); refreshPlaceBar();
    return;
  }
  if(S.tool&&e.key==='Enter'){
    e.preventDefault();
    if(!placeLock&&S.hover) placeLock=[S.hover[0],S.hover[1]];
    confirmPlace();
    return;
  }
  if(['q','e','w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].indexOf(k)>=0){
    keysHeld[k]=true;
    if(k.indexOf('arrow')===0)e.preventDefault();
    return;
  }
  if((e.ctrlKey||e.metaKey)&&k==='z'){ e.preventDefault(); doUndo(); return; }
  if(k==='g'&&!S.tool){ placeBeacon(); return; }
  if(k==='r'){
    /* R: w trybie budowy inne dobre miejsce, poza nim powrót do
       ostatniego narzędzia — budowanie seryjne bez arkusza */
    if(S.tool&&S.tool!=='road'&&S.tool!=='demolish') cycleGhostSpot();
    else if(lastTool) setTool(lastTool);
    return;
  }
  if(e.key==='Tab'&&S.started&&!S.over){
    /* Tab: cykl szybkich narzędzi (polecane + ostatnie) */
    e.preventDefault();
    var recT=recommendedTool();
    var cyc=(recT?[recT.tool]:[]).concat(quickTools.filter(function(t){return !recT||t!==recT.tool;})).slice(0,4);
    var ci=cyc.indexOf(S.tool);
    var ni=e.shiftKey?(ci<=0?cyc.length-1:ci-1):((ci+1)%cyc.length);
    setTool(cyc[ni]);
    return;
  }
  if((e.ctrlKey||e.altKey)&&['7','8','9'].indexOf(e.key)>=0){
    e.preventDefault();
    if(e.ctrlKey){ S.groups[e.key]=S.selSoldiers.slice(); hintFlash('Grupa '+e.key+' zapisana: '+S.selSoldiers.length+' żołnierzy. Alt+'+e.key+' przywołuje, podwójnie centruje kamerę.'); }
    else if(S.groups[e.key]&&S.groups[e.key].length){
      selectSoldiers(S.groups[e.key],false);
      var nowG=performance.now();
      if(lastGroupKey===e.key&&nowG-lastGroupT<480&&S.selSoldiers.length){
        var ax=0,ay=0; S.selSoldiers.forEach(function(so){ax+=so.x;ay+=so.y;});
        centerCam(ax/S.selSoldiers.length,ay/S.selSoldiers.length);
        hintFlash('Grupa '+e.key+' — kamera na oddziale.');
      } else hintFlash('Grupa '+e.key+': '+S.selSoldiers.length+' żołnierzy gotowych.');
      lastGroupKey=e.key; lastGroupT=nowG;
    }
    return;
  }
  if(e.key==='Escape'){
    /* czysty Esc w trakcie misji = menu gry; z narzędziem, zaznaczeniem
       albo otwartą szufladą Esc najpierw je zamyka, jak dotąd */
    var _dirty=S.tool||S.selected||(S.selSoldiers&&S.selSoldiers.length)||S.pendingOrder||
      document.body.classList.contains('build-open')||document.body.classList.contains('side-open');
    if(!_dirty&&S.started&&!S.over&&typeof openPauseMenu==='function'){ openPauseMenu(); return; }
    setBuildOpen(false); setTool(null); S.selected=null; S.selSoldiers=[]; S.pendingOrder=null; pendingRally=false; refreshArmyButtons(); refreshHint(); hideTooltip();
  }
  else if(k==='f'&&S.soldiers.length){ selectSoldiers(S.soldiers,false); hintFlash('Całe wojsko zaznaczone: '+S.selSoldiers.length+'.'); }
  else if(['m','n'].indexOf(k)>=0&&S.selSoldiers.length){
    S.pendingOrder={m:'move',n:'attackmove'}[k]; refreshArmyButtons(); refreshHint();
  }
  else if(k==='b'){ toggleAlarm(); }
  else if(k==='i'){ findIdlePorter(); }
  else if(k==='v'){ jumpToAttack(); }
  else if(k==='h'&&S.selSoldiers.length){ S.pendingOrder=null; dispatchCommand({type:'order',kind:'hold'}); refreshArmyButtons(); hintFlash('🛡 Oddział trzyma pozycję.'); }
  else if(e.key===' '){ e.preventDefault(); togglePause(); }
  else if(e.key==='['||e.key===']'){
    var speeds=[1,2,3], si=speeds.indexOf(S.speed);
    si=clamp(si+(e.key===']'?1:-1),0,speeds.length-1);
    S.speed=speeds[si];
    document.querySelectorAll('.spd').forEach(function(x){ x.classList.toggle('on',+x.dataset.spd===S.speed); });
    hintFlash('Tempo gry: '+S.speed+'×');
  }
  else if(e.key===','&&S.opponent==='hotseat') dispatchCommand({type:'rival',kind:'raid',playerId:1});
  else if(e.key==='.'&&S.opponent==='hotseat') dispatchCommand({type:'rival',kind:'stir',playerId:1});
  else if(e.key==='/'&&S.opponent==='hotseat') dispatchCommand({type:'rival',kind:'tribute',playerId:1});
  else if(e.key==='Home'){ e.preventDefault(); camFit(); }
  else if(TOOL_KEYS.indexOf(e.key)>=0){ var tool=TOOL_ORDER[TOOL_KEYS.indexOf(e.key)]; if(tool) setTool(S.tool===tool?null:tool); }
  else if(e.key==='+'||e.key==='=') zoomAt(STAGE_W/2,STAGE_H/2,1.25);
  else if(e.key==='-') zoomAt(STAGE_W/2,STAGE_H/2,0.8);
});
window.addEventListener('keyup',function(e){
  keysHeld[e.key.toLowerCase()]=false;
  if(e.key==='Alt'){ tipState.alt=false; hideTooltip(); }
});
window.addEventListener('blur',function(){
  keysHeld={}; tipState.alt=false; tipState.longPress=false;
  hideTooltip();
  /* utrata fokusu w środku przeciągania nie zostawia martwego
     gestu, który przy powrocie przesuwa mapę bez palca */
  clearPointers();
});
document.getElementById('camIn').addEventListener('click',function(){ zoomAt(STAGE_W/2,STAGE_H/2,1.35); });
document.getElementById('camOut').addEventListener('click',function(){ zoomAt(STAGE_W/2,STAGE_H/2,0.74); });
document.getElementById('camFit').addEventListener('click',camFit);
/* jeden przycisk kamery (⌖): rozwija ⟲⟳−⌂+, sam zwija się po chwili
   bezczynności, żeby plansza była czysta; gesty (szczypanie, skręt,
   przeciąganie) działają zawsze, bez rozwijania */
(function(){
  var box=document.getElementById('camBtns'), grp=document.getElementById('camGroup'),
      tog=document.getElementById('camToggle'), timer=null;
  if(!box||!grp||!tog) return;
  function setOpen(open){
    grp.hidden=!open;
    box.classList.toggle('open',open);
    tog.setAttribute('aria-expanded',open?'true':'false');
    if(timer){ clearTimeout(timer); timer=null; }
    if(open) timer=setTimeout(function(){ setOpen(false); },5000);
  }
  tog.addEventListener('click',function(){ setOpen(grp.hidden); });
  grp.addEventListener('pointerdown',function(){
    if(timer){ clearTimeout(timer); timer=setTimeout(function(){ setOpen(false); },5000); }
  });
})();
(function(){
  var comp=document.getElementById('compass'), cDrag=null;
  comp.addEventListener('pointerdown',function(e){
    cDrag={x:e.clientX,moved:false};
    comp.setPointerCapture&&e.pointerId!=null&&comp.setPointerCapture(e.pointerId);
  });
  comp.addEventListener('pointermove',function(e){
    if(!cDrag) return;
    var dx=e.clientX-cDrag.x;
    if(Math.abs(dx)>3) cDrag.moved=true;
    if(cDrag.moved){ cam.tAngle+=dx*0.012; cDrag.x=e.clientX; }
  });
  comp.addEventListener('pointerup',function(){
    if(cDrag&&!cDrag.moved) camFit(); /* stuknięcie: cała mapa i północ */
    cDrag=null;
  });
  comp.addEventListener('pointercancel',function(){ cDrag=null; });
})();
function placeBeacon(){
  var t=pickTile(STAGE_W/2,STAGE_H/2);
  if(!inMap(t[0],t[1])) t=[Math.round(MAP_CX),Math.round(MAP_CY)];
  S.beacon={x:t[0],y:t[1],t:S.t}; pulse(t[0],t[1],'#ffd9a0'); haptic(12);
  hintFlash('⚑ Znacznik postawiony — widać go na mapie i minimapie.');
}
document.getElementById('btnUndo').addEventListener('click',doUndo);
/* confirmPlace żyje w module 14 (UI budowy), ładowanym po tym module —
   odwołanie odroczone do kliknięcia, jak przy setTool poniżej */
document.getElementById('btnPlaceOk').addEventListener('click',function(){ confirmPlace(); });
document.getElementById('placeBar').addEventListener('pointerenter',function(e){
  if(e.pointerType==='mouse') restoreGoodGhost();
});
document.getElementById('btnPlaceAlt').addEventListener('click',cycleGhostSpot);
document.getElementById('btnPlaceCancel').addEventListener('click',function(){
  setTool(null);
  hintFlash('Tryb stawiania zakończony — stuknięcie mapy wybiera obiekt.');
});
document.getElementById('banner').addEventListener('click',jumpToAttack);
document.getElementById('goalChip').addEventListener('click',function(){
  if(!currentGoal) return;
  /* pages41: cel rekrutacji i zagadki prowadzi do panelu, zanim
     kamera cokolwiek wycentruje — wcześniej chip celu unit/puzzle
     tylko centrował skład i wyglądał na martwy. Chip kryzysu
     wody/żywności i chip budowy idą dalej starą ścieżką. */
  if(currentGoal.armyFull){
    /* limit wojska blokuje specjalistę: chip od razu uzbraja
       narzędzie koszar zamiast otwierać panel bez wyjścia */
    setTool('barracks');
    if(typeof warnArmyLimitIfFull==='function') warnArmyLimitIfFull();
    return;
  }
  if(currentGoal.objKind==='unit'&&currentGoal.unitType){
    if(window.__showSideTab) window.__showSideTab('wojsko');
    if(window.__openSideDrawer) window.__openSideDrawer();
    document.body.classList.add('side-tall');
    if(typeof refreshWorldTrainBtn==='function') refreshWorldTrainBtn();
    S.trainType=currentGoal.unitType;
    refreshArmyButtons();
    var def=UNIT_TYPES[currentGoal.unitType];
    if(def) log('Koszary będą szkolić: '+def.name+' ('+def.cost+' żywności, '+def.desc+').');
    var unitType=currentGoal.unitType;
    requestAnimationFrame(function(){
      var tb=document.querySelector('#trainBtns button[data-train="'+
        unitType+'"]');
      if(tb&&tb.scrollIntoView) tb.scrollIntoView({block:'center'});
    });
    return;
  }
  if(currentGoal.objKind==='puzzle'){
    if(window.__showSideTab) window.__showSideTab('wiecej','brama');
    if(window.__openSideDrawer) window.__openSideDrawer();
    document.body.classList.add('side-tall');
    if(typeof renderPuzzle==='function') renderPuzzle();
    requestAnimationFrame(function(){
      var box=document.getElementById('puzzleBox');
      if(box&&box.scrollIntoView) box.scrollIntoView({block:'start'});
    });
    return;
  }
  if(currentGoal.at) centerCam(currentGoal.at[0],currentGoal.at[1]);
  if(currentGoal.action==='scout'){
    /* diagnostyka braku złoża prowadzi od razu do zwiadu: kasztelan
       zaznaczony, rozkaz ➜ Idź uzbrojony, gracz wskazuje kierunek */
    var hero=(typeof heroUnit==='function')?heroUnit():null;
    if(hero){
      setTool(null);
      selectSoldiers([hero],false);
      S.pendingOrder='move';
      refreshArmyButtons(); refreshHint();
      hintFlash('🔭 Zwiad: stuknij miejsce na wschodniej drodze albo w mgle, dokąd ma pójść kasztelan.');
      return;
    }
  }
  if(currentGoal.tool) setTool(currentGoal.tool);
  else if(!currentGoal.at){
    if(window.__showSideTab) window.__showSideTab('cel');
    if(window.__openSideDrawer) window.__openSideDrawer();
  }
});
document.getElementById('btnRally').addEventListener('click',function(){
  pendingRally=!pendingRally;
  this.classList.toggle('on',pendingRally);
  refreshHint();
});
function holdRotate(id,dir){
  /* stuknięcie obraca planszę o 45°, przytrzymanie obraca płynnie */
  var el=document.getElementById(id), timer=null,last=0,downAt=0,held=false;
  function step(now){
    if(!timer)return;
    var dt=Math.min(0.05,(now-last)/1000); last=now;
    if(now-downAt>240){ held=true; cam.tAngle+=dir*1.55*dt; }
    timer=requestAnimationFrame(step);
  }
  el.addEventListener('pointerdown',function(e){
    e.preventDefault();
    downAt=performance.now(); last=downAt; held=false;
    timer=requestAnimationFrame(step);
  });
  function end(ev){
    if(timer)cancelAnimationFrame(timer); timer=null;
    if(ev.type==='pointerup'&&!held&&performance.now()-downAt<=400)
      cam.tAngle+=dir*Math.PI/4;
  }
  ['pointerup','pointerleave','pointercancel'].forEach(function(ev){
    el.addEventListener(ev,end);
  });
}
holdRotate('camRotL',-1);
holdRotate('camRotR',1);
/* panel wojska: rekrut i trzy rozkazy */
document.querySelectorAll('#trainBtns button').forEach(function(b){
  b.addEventListener('click',function(){
    S.trainType=b.dataset.train; refreshArmyButtons();
    log('Koszary będą szkolić: '+UNIT_TYPES[S.trainType].name+' ('+UNIT_TYPES[S.trainType].cost+' żywności, '+UNIT_TYPES[S.trainType].desc+').');
    if(typeof warnArmyLimitIfFull==='function') warnArmyLimitIfFull();
  });
});
document.getElementById('btnSelAll').addEventListener('click',function(){
  selectSoldiers(S.soldiers,false);
  hintFlash(S.selSoldiers.length?('Zaznaczono żołnierzy: '+S.selSoldiers.length+'.'):'Brak wojska — zbuduj koszary przy drodze.');
});
document.querySelectorAll('#orderBtns button, #orderBar button[data-order]').forEach(function(b){
  b.addEventListener('click',function(){
    var kind=b.dataset.order;
    if(!S.selSoldiers.length){ hintFlash('Najpierw stuknij żołnierza, aby go zaznaczyć.'); return; }
    if(kind==='move'||kind==='attackmove'){
      S.pendingOrder=S.pendingOrder===kind?null:kind; refreshArmyButtons(); refreshHint();
    } else {
      S.pendingOrder=null;
      dispatchCommand({type:'order',kind:kind});
      refreshArmyButtons();
      hintFlash('🛡 Oddział trzyma pozycję.');
    }
  });
});
/* kronika i kodeks */
document.getElementById('btnStory').addEventListener('click',function(){ openOverlay('ovChronicle'); });
document.getElementById('btnRules').addEventListener('click',function(){ openOverlay('ovRules'); });
document.getElementById('btnChronOpen').addEventListener('click',function(){ openOverlay('ovChronicle'); });
document.getElementById('btnRulesOpen').addEventListener('click',function(){ openOverlay('ovRules'); });
var bro2=document.getElementById('btnRulesOpen2');
if(bro2) bro2.addEventListener('click',function(){ openOverlay('ovRules'); });
document.getElementById('btnStoryStart').addEventListener('click',function(){ openOverlay('ovChronicle'); });
document.getElementById('btnRulesStart').addEventListener('click',function(){ openOverlay('ovRules'); });
document.getElementById('btnChronicleClose').addEventListener('click',function(){ closeOverlay('ovChronicle'); });
document.querySelectorAll('[data-close-overlay]').forEach(function(b){
  b.addEventListener('click',function(){ closeOverlay(b.dataset.closeOverlay); });
});
document.getElementById('btnRulesClose').addEventListener('click',function(){ closeOverlay('ovRules'); });
document.getElementById('btnStoryEventNext').addEventListener('click',function(){ closeStoryEvent(true); });
document.getElementById('btnStoryEventLater').addEventListener('click',function(){ closeStoryEvent(false); });
document.getElementById('storyChip').addEventListener('click',openStoryEvent);
document.getElementById('btnAlarm').addEventListener('click',toggleAlarm);
document.getElementById('btnIdle').addEventListener('click',findIdlePorter);
document.getElementById('btnAttackPing').addEventListener('click',function(){
  /* w trakcie najazdu przycisk broni jednym stuknięciem (⚔ Do broni),
     poza najazdem prowadzi kamerę do ostatniego ataku jak dawniej */
  if(S&&S.raiders&&S.raiders.length&&typeof defendColony==='function') defendColony();
  else jumpToAttack();
});
document.getElementById('btnHeroSel').addEventListener('click',function(){
  var h=heroUnit();
  if(h){ selectSoldiers([h],false); centerCam(h.x,h.y); hintFlash('★ Ser Radomir zaznaczony.'); }
  else hintFlash('Kasztelan wraca przy składzie za '+Math.ceil(S.heroRespawn)+' s.');
});
/* minimapa ma jedno znaczenie: stuknięcie i przeciąganie przesuwają kamerę */
(function(){
  var mm=document.getElementById('minimap'), down=false;
  function mmTile(e){ var r=mm.getBoundingClientRect();
    return [(e.clientX-r.left)/r.width*GW-0.5,(e.clientY-r.top)/r.height*GH-0.5]; }
  function mmCam(e){ var w=mmTile(e), c=iso(w[0],w[1]);
    cam.ttx=STAGE_W/2-c[0]*cam.tz; cam.tty=STAGE_H/2-c[1]*cam.tz; clampCam(); }
  mm.addEventListener('pointerdown',function(e){
    e.preventDefault(); mm.setPointerCapture&&mm.setPointerCapture(e.pointerId);
    if(e.button===2) return;
    down=true; mmCam(e);
  });
  mm.addEventListener('pointermove',function(e){ if(down) mmCam(e); });
  ['pointerup','pointercancel'].forEach(function(ev){ mm.addEventListener(ev,function(){down=false;}); });
  mm.addEventListener('contextmenu',function(e){e.preventDefault();});
})();

