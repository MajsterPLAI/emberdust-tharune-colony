/* Żaropył — moduł JS 20/22: 20-render-draw.js
   viewport culling, pula bytów i główna funkcja draw().
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- viewport culling + pula bytów ----------
   draw() rysuje tylko to, co widać (plus margines na sprite'y):
   przy zoomie telefonu większość planszy jest poza kadrem, a wcześniej
   cała scena szła przez canvas co klatkę. Lista bytów do sortowania
   głębi jest reużywana (pula obiektów), bez domknięć co klatkę. */
var _viewMinX=-1e9,_viewMaxX=1e9,_viewMinY=-1e9,_viewMaxY=1e9;
var _baseMinX=-1e9,_baseMaxX=1e9,_baseMinY=-1e9,_baseMaxY=1e9;
var _inViewPt=[0,0]; /* reużywany punkt rzutu: inView nie alokuje */
function inView(x,y,extra){
  /* test w przestrzeni ekranu, nie kafli: prostokąt kafli dla widoku
     izometrycznego na wysokim telefonie obejmował prawie całą planszę
     (rogi rombu), więc culling nie działał. Marginesy jak w
     computeViewBounds: sprite wystaje w górę od podstawy.
     Wołane dla każdego propa i bytu co klatkę, więc rzut idzie
     do reużywanego punktu (isoInto), nie nowej tablicy. */
  isoInto(x,y,_inViewPt);
  var sx=_inViewPt[0]*cam.zoom+cam.tx, sy=_inViewPt[1]*cam.zoom+cam.ty;
  var e=(extra||0)*TW*cam.zoom;
  var mSide=TW*cam.zoom*1.7+10+e, mTop=TW*cam.zoom*0.9+10+e, mBot=TW*cam.zoom*3.0+10+e;
  return sx>=-mSide&&sx<=STAGE_W+mSide&&sy>=-mTop&&sy<=STAGE_H+mBot;
}
function computeViewBounds(){
  /* Marginesy asymetryczne: sprite budynku/ludzika wystaje W GÓRĘ od
     podstawy (~2,6 TW), więc duży margines potrzebny jest pod dolną
     krawędzią ekranu, a nad górną wystarczy cień (~0,9 TW). Wcześniej
     jeden margines 3,6 TW + 48 px we wszystkie strony sprawiał, że przy
     zoomie telefonu prawie cała plansza była „w widoku” i culling
     praktycznie nie działał. */
  var mSide=TW*cam.zoom*1.7+10, mTop=TW*cam.zoom*0.9+10, mBot=TW*cam.zoom*3.0+10;
  var c0=pickTileFloat(-mSide,-mTop), c1=pickTileFloat(STAGE_W+mSide,-mTop);
  var c2=pickTileFloat(-mSide,STAGE_H+mBot), c3=pickTileFloat(STAGE_W+mSide,STAGE_H+mBot);
  _viewMinX=Math.min(c0[0],c1[0],c2[0],c3[0]);
  _viewMaxX=Math.max(c0[0],c1[0],c2[0],c3[0]);
  _viewMinY=Math.min(c0[1],c1[1],c2[1],c3[1]);
  _viewMaxY=Math.max(c0[1],c1[1],c2[1],c3[1]);
  var bm=TW*2.2;
  _baseMinX=(-cam.tx)/cam.zoom-bm; _baseMaxX=(STAGE_W-cam.tx)/cam.zoom+bm;
  _baseMinY=(-cam.ty)/cam.zoom-bm; _baseMaxY=(STAGE_H-cam.ty)/cam.zoom+bm;
}
/* drogi odcięte od sieci składu: lista cache'owana do zmiany sieci,
   nie Object.keys(S.roads) + roadConnectsAt na każdą drogę co klatkę */
var _discRoads=[],_discRoadsV=-1;
function disconnectedRoads(){
  ensureConn();
  if(_discRoadsV===connVersion) return _discRoads;
  _discRoadsV=connVersion;
  _discRoads=[];
  var keys=Object.keys(S.roads);
  for(var i=0;i<keys.length;i++){
    var pp=keys[i].split(','), rx=+pp[0], ry=+pp[1];
    if(!roadConnectsAt(rx,ry)) _discRoads.push([rx,ry]);
  }
  return _discRoads;
}
var _ents=[],_entPool=[];
/* zajęte kafle jako Set kluczy liczbowych (y*256+x; plansza
   endless rośnie do ~76 pól, więc klucz jest jednoznaczny):
   wcześniej każde pole budynku co klatkę budowało klucz tekstowy
   'x,y' — przy 30 budynkach 120 stringów na klatkę tylko po to,
   żeby sprawdzić propy. Bez Set (stary silnik) wraca słownik. */
var _occupiedTiles=(typeof Set!=='undefined')?new Set():null,_occupiedKeys=[];
function markOccupied(ox,oy){
  var ok2=oy*256+ox;
  if(_occupiedTiles){
    if(!_occupiedTiles.has(ok2)){ _occupiedTiles.add(ok2); _occupiedKeys.push(ok2); }
  } else if(!_occupiedKeys[ok2]){ _occupiedKeys[ok2]=true; }
}
function occupiedTile(tx,ty){
  if(_occupiedTiles) return _occupiedTiles.has(ty*256+tx);
  return !!_occupiedKeys[ty*256+tx];
}
function clearOccupied(){
  if(_occupiedTiles) _occupiedTiles.clear();
  _occupiedKeys.length=0;
}
function pushEnt(d,kind,ref,fog){
  var e=_entPool[_ents.length];
  if(!e){ e={d:0,kind:'',ref:null,fog:false,redraw:false}; _entPool[_ents.length]=e; }
  e.d=d; e.kind=kind; e.ref=ref; e.fog=!!fog; e.redraw=false;
  _ents.push(e);
}
function entDepthCmp(a,b){ return a.d-b.d; } /* stały komparator: bez domknięcia co klatkę */
var _queueFog=[]; /* flagi mgły kolejki budowy, równoległe do S.queue */
function updateFogLayer(){ if(typeof updateFog==='function') updateFog(false); }
/* Prostokąty ekranowe budynków dorysowanych nad mgłą: byt stojący
   PRZED takim budynkiem (większa głębia) i zachodzący na jego
   prostokąt musi zostać dorysowany po nim, inaczej fasada przykryje
   np. tragarza przy wejściu. Prostokąt przybliżony, z głębią bytu. */
var _fogRedrawRects=[],_fogRectPool=[];
var _fogRectPt=[0,0]; /* reużywany punkt rzutu jak w inView */
function fogEntRect(e,slot){
  /* prostokąty z puli: w późnej osadzie to dziesiątki tablic na
     klatkę tylko do testu przecięcia; slot<0 = prostokąt testowy
     w reużywanym buforze, slot>=0 = wpis listy dorysowań */
  var r=e.ref, halfW, top, bot;
  if(e.kind==='building'||e.kind==='construction'){
    isoInto(r.x+0.5,r.y+0.5,_fogRectPt); halfW=TW*1.42; top=_fogRectPt[1]-TW*3.05; bot=_fogRectPt[1]+TW*0.62;
  } else if(e.kind==='prop'){
    isoInto(r.x,r.y,_fogRectPt); halfW=TW*(r.w||1)*0.55; top=_fogRectPt[1]-TW*1.95; bot=_fogRectPt[1]+TW*0.12;
  } else if(e.kind==='worm'){
    isoInto(r.x,r.y,_fogRectPt); halfW=TW*1.7; top=_fogRectPt[1]-TW*1.95; bot=_fogRectPt[1]+TW*0.42;
  } else {
    isoInto(r.x,r.y,_fogRectPt); halfW=TW*0.40; top=_fogRectPt[1]-TW*1.72; bot=_fogRectPt[1]+TW*0.16;
  }
  var out;
  if(slot>=0){
    out=_fogRectPool[slot];
    if(!out){ out=[0,0,0,0,0]; _fogRectPool[slot]=out; }
  } else out=_fogTestRect;
  out[0]=_fogRectPt[0]-halfW; out[1]=top; out[2]=_fogRectPt[0]+halfW;
  out[3]=bot; out[4]=e.d;
  return out;
}
var _fogTestRect=[0,0,0,0,0];
var _fogRectEnt={kind:'',ref:null,d:0}; /* byt zastępczy placu budowy do prostokąta mgły */
function fogRectHit(rect,depth){
  for(var i=0;i<_fogRedrawRects.length;i++){
    var q=_fogRedrawRects[i];
    if(depth>q[4]&&rect[0]<q[2]&&rect[2]>q[0]&&rect[1]<q[3]&&rect[3]>q[1]) return true;
  }
  return false;
}
/* ---------- izolacja błędów warstw rysunku ----------
   Zgłoszenie z prawdziwego telefonu (GitHub Pages, EN, cel
   „Connect the smelter…”): HUD żył, a plansza była pustym
   fioletowym gradientem. Ten gradient maluje tylko awaryjny
   catch pętli głównej — czyli draw() wyrzucał wyjątek w każdej
   klatce (uszkodzony/nieznany byt z zapisu, canvas wypieku
   odrzucony przez GPU, mieszana wersja plików z cache), a catch
   zamalowywał nim nawet to, co zdążyło się narysować. Od teraz
   każda warstwa i każdy byt rysuje się w safeLayer(): błąd
   jednej warstwy (mgła, atmosfera, jeden budynek) nie kasuje
   terenu ani reszty osady, a stan ctx wraca do transformacji
   kamery sprzed warstwy. Pętla główna po błędzie rysuje planszę
   awaryjną (drawEmergencyBoard), nigdy sam gradient. */
var _drawLayerErr={}, _drawLayerErrCount=0, _drawPainted=false;
var _drawTrScreen=null, _drawTrCam=null, _drawTx=0, _drawTy=0;
function safeLayer(name,fn,insideCam){
  try{
    fn();
    if(name==='ground'||name.indexOf('ent:')===0) _drawPainted=true;
  }catch(e){ layerError(name,e,insideCam); }
}
/* obsługa błędu warstwy wydzielona z safeLayer, żeby pętle bytów
   i kolejki budowy mogły łapać błędy bez domknięcia (IIFE) na
   każdy byt w każdej klatce — na telefonie to dziesiątki alokacji
   funkcji 60×/s i praca dla GC w środku rysowania */
function layerError(name,e,insideCam){
    _drawLayerErrCount++;
    if(!_drawLayerErr[name]){
      _drawLayerErr[name]=1;
      console.error('Żaropył: warstwa rysunku "'+name+'" padła, plansza maluje się dalej:',e);
    }
    /* warstwa mogła paść w środku save/clip/filter: zdejmij jeden
       poziom stanu i przywróć transformację sprzed warstwy */
    try{ ctx.restore(); }catch(e2){}
    var tr=insideCam?_drawTrCam:_drawTrScreen;
    /* setTransform(DOMMatrix) bywa odrzucane przez starsze silniki
       telefonów: wtedy ręcznie odtwarzamy tę samą transformację,
       inaczej reszta warstw rysowałaby się bez kamery */
    var restored=false;
    if(tr&&ctx.setTransform){
      try{ ctx.setTransform(tr); restored=true; }catch(e3){}
    }
    if(!restored){
      try{
        ctx.setTransform(DPR,0,0,DPR,0,0);
        if(insideCam){ ctx.translate(_drawTx,_drawTy); ctx.scale(cam.zoom,cam.zoom); }
      }catch(e3b){}
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.shadowBlur=0;
    try{ ctx.filter='none'; }catch(e4){}
    try{ ctx.setLineDash([]); }catch(e5){}
}
/* Unieważnienie wszystkich wypieczonych warstw: po utracie
   kontekstu canvasu albo serii błędów warstw telefon wypieka
   teren, mgłę, tło i kompozyty od nowa zamiast rysować puste
   bitmapy odrzucone przez GPU. Rzadkie, tylko przy awarii. */
function invalidateRenderCaches(){
  terrainDirty=true;
  terrainCanvas=null; terrainBase=null; terrainBaseKey='';
  propCache=null;
  if(typeof fogCanvasDirty!=='undefined') fogCanvasDirty=true;
  if(typeof fogCanvas!=='undefined') fogCanvas=null;
  if(typeof _bgCache!=='undefined'&&_bgCache){
    try{ _bgCache.width=0; _bgCache.height=0; }catch(e){}
    _bgCache=null; _bgCacheKey='';
  }
  if(typeof _atmoCache!=='undefined'&&_atmoCache){
    try{ _atmoCache.width=0; _atmoCache.height=0; }catch(e){}
    _atmoCache=null; _atmoKey='';
  }
  if(typeof _cliffLayer!=='undefined'&&_cliffLayer){
    try{ _cliffLayer.canvas.width=0; _cliffLayer.canvas.height=0; }catch(e){}
    _cliffLayer=null; _cliffLayerKey='';
  }
  if(typeof _territoryLayer!=='undefined'&&_territoryLayer){
    try{ _territoryLayer.canvas.width=0; _territoryLayer.canvas.height=0; }catch(e){}
    _territoryLayer=null; _territoryLayerKey='';
  }
  if(typeof _buildingFullOrder!=='undefined'&&typeof _buildingFullCache!=='undefined'&&_buildingFullCache){
    _buildingFullOrder.forEach(function(b){
      var hit=_buildingFullCache.get(b);
      if(hit&&hit.canvas){ try{ hit.canvas.width=0; hit.canvas.height=0; }catch(e){} }
      _buildingFullCache.delete(b);
    });
    _buildingFullOrder.length=0;
    if(typeof _buildingFullPx!=='undefined') _buildingFullPx=0;
  }
  if(typeof _scaledSpriteCache!=='undefined'&&_scaledSpriteCache){
    _scaledSpriteCache.forEach(function(c){
      try{ c.width=0; c.height=0; }catch(e){}
    });
    _scaledSpriteCache.clear();
  }
  /* kompozyty propów, kryształów, podwórek i podwórkowych aureol
     też trzymają bitmapy GPU: po utracie kontekstu muszą powstać
     od nowa, inaczej drawImage zerowej/pustej bitmapy rzuca
     InvalidStateError i warstwa znika co klatkę */
  if(typeof _propCompCache!=='undefined'&&_propCompCache){
    _propCompCache.forEach(function(v){
      if(v&&v.canvas){ try{ v.canvas.width=0; v.canvas.height=0; }catch(e){} }
    });
    _propCompCache.clear();
  }
  if(typeof _spiceTileCache!=='undefined'&&_spiceTileCache){
    _spiceTileCache.forEach(function(v){
      if(v&&v.canvas){ try{ v.canvas.width=0; v.canvas.height=0; }catch(e){} }
    });
    _spiceTileCache.clear();
  }
  if(typeof _yardCache!=='undefined'&&typeof WeakMap!=='undefined')
    _yardCache=new WeakMap();
  if(typeof _apronCache!=='undefined'&&typeof WeakMap!=='undefined')
    _apronCache=new WeakMap();
  if(typeof _fogSmall!=='undefined'){ _fogSmall=null; _fogSmallCtx=null; _fogImg=null; _fogClassPrev=null; }
  if(typeof _terrainHaloSprite!=='undefined') _terrainHaloSprite=null;
  if(typeof _shadowSprite!=='undefined') _shadowSprite=null;
  if(typeof _haloSprite!=='undefined') _haloSprite=null;
  if(typeof _spiceGlow!=='undefined') _spiceGlow=null;
}
/* Plansza awaryjna: gdy główny draw() padnie mimo izolacji
   warstw, gracz ma widzieć teren i budynki, a nie pusty
   gradient. Rysuje wprost: wypieczony grunt (albo romby
   z siatki skały, gdy wypiek też padł), malowane sprite'y
   budynków i kropki ludzi. Bez mgły, atmosfery i kompozytów. */
function drawEmergencyBoard(){
  try{
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    try{ ctx.filter='none'; }catch(e){}
    ctx.fillStyle=bgGrad||'#2c1c30';
    ctx.fillRect(0,0,STAGE_W,STAGE_H);
    if(!S||typeof iso!=='function') return;
    ctx.save();
    ctx.translate(cam.tx,cam.ty);
    ctx.scale(cam.zoom,cam.zoom);
    if(typeof terrainCanvas!=='undefined'&&terrainCanvas&&terrainCanvas.width>0){
      var p0=iso(-1,-1), px=iso(0,-1), py=iso(-1,0);
      ctx.save();
      ctx.transform((px[0]-p0[0])/TERRAIN_TS,(px[1]-p0[1])/TERRAIN_TS,
                    (py[0]-p0[0])/TERRAIN_TS,(py[1]-p0[1])/TERRAIN_TS,p0[0],p0[1]);
      ctx.drawImage(terrainCanvas,0,0);
      ctx.restore();
    } else if(typeof rock!=='undefined'&&rock.length){
      for(var ey=0;ey<GH;ey++) for(var ex=0;ex<GW;ex++){
        if(!inView(ex,ey)) continue;
        var ec=iso(ex,ey);
        ctx.fillStyle=rock[ey][ex]?'#a06a3c':'#d9b47e';
        diamond(ec[0],ec[1],TW,TH); ctx.fill();
      }
    }
    (S.buildings||[]).forEach(function(b){
      if(!isFinite(b.x)||!isFinite(b.y)||!inView(b.x+0.5,b.y+0.5)) return;
      var c=iso(b.x+0.5,b.y+0.5);
      var img=(typeof SPRITES!=='undefined')?SPRITES[b.type]:null;
      if(img&&img.complete&&img.naturalWidth>0){
        var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[b.type])||2.55);
        var h=w*img.naturalHeight/img.naturalWidth;
        ctx.drawImage(img,c[0]-w/2,c[1]+TW*0.54-h,w,h);
      } else {
        ctx.fillStyle='#8a5638';
        diamond(c[0],c[1],TW*1.8,TH*1.8); ctx.fill();
        ctx.strokeStyle='rgba(36,22,16,0.85)'; ctx.stroke();
      }
    });
    ctx.fillStyle='#f5e6cb';
    (S.porters||[]).concat(S.soldiers||[]).forEach(function(u){
      if(!isFinite(u.x)||!isFinite(u.y)||!inView(u.x,u.y)) return;
      var c=iso(u.x,u.y);
      ctx.beginPath(); ctx.arc(c[0],c[1]-TW*0.3,Math.max(2,TW*0.12),0,7); ctx.fill();
    });
    ctx.restore();
  }catch(e){}
}
var _stateListKeys=['queue','buildings','porters','soldiers','raiders','projectiles','parts','floats'];
function draw(){
  /* kamera z NaN (zapis, resize w połowie obrotu) nie może
     zostawić pustej planszy: wróć na osadę */
  if(!isFinite(cam.tx)||!isFinite(cam.ty)||!isFinite(cam.zoom)||cam.zoom<=0||
     !isFinite(cam.angle)){
    if(typeof camHome==='function') camHome();
    else { cam.tx=0; cam.ty=0; cam.zoom=1; cam.angle=0; }
  }
  _drawPainted=false;
  /* stare zapisy mogły nie mieć którejś listy bytów: pusta lista
     zamiast wyjątku poza safeLayer, który kasował całą planszę.
     Lista kluczy stała poza draw(): bez alokacji tablicy i domknięcia
     w każdej klatce na telefonie */
  for(var _lk=0;_lk<_stateListKeys.length;_lk++){
    var _k=_stateListKeys[_lk];
    if(!Array.isArray(S[_k])) S[_k]=[];
  }
  if(!S.roads||typeof S.roads!=='object') S.roads={};
  ctx.setTransform(DPR,0,0,DPR,0,0);
  sharpCtx(ctx,true); /* klatka: na telefonie 'medium' (patrz sharpCtx, 01-core) */
  try{ _drawTrScreen=ctx.getTransform?ctx.getTransform():null; }catch(e){ _drawTrScreen=null; }
  computeViewBounds();
  /* tło malowane zawsze: gdyby warstwa tła padła (np. canvas
     wypieku odrzucony przez GPU telefonu), plansza dostaje
     gradient nieba zamiast pustej bitmapy i czarnego kadru */
  safeLayer('background',function(){
    try{ drawBackground(); }
    catch(e){
      ctx.fillStyle=bgGrad||'#2c1c30';
      ctx.fillRect(0,0,STAGE_W,STAGE_H);
    }
  },false);
  ctx.save();
  var shx=0,shy=0;
  if(trauma>0.01&&!REDUCED_MOTION){
    var sh=trauma*trauma*9;
    shx=Math.sin(performance.now()*0.09)*sh; shy=Math.cos(performance.now()*0.11)*sh*0.7;
  }
  _drawTx=cam.tx+shx; _drawTy=cam.ty+shy;
  ctx.translate(_drawTx,_drawTy);
  ctx.scale(cam.zoom,cam.zoom);
  try{ _drawTrCam=ctx.getTransform?ctx.getTransform():null; }catch(e){ _drawTrCam=null; }
  var x,y;
  /* zasięg wzroku odświeżony PRZED bytami (ten sam throttle co
     w drawFog, drugie wywołanie jest puste): testy przykrycia
     mgłą przy zbieraniu bytów widzą świeżą tablicę widoczności,
     więc własny byt przykryty mgłą rysuje się raz — nad mgłą —
     zamiast pod mgłą i jeszcze raz nad nią. W późnej osadzie
     większość budynków i ludzi stoi w pamięci terenu (dachy
     sięgają poza zasięg wzroku), więc podwójne rysowanie było
     najdroższą częścią klatki; końcowy obraz jest ten sam,
     bo dorysowanie nad mgłą i tak przykrywało pierwszy przebieg,
     a byty przed fasadą wracają na wierzch przez fogRectHit. */
  safeLayer('fog-update',updateFogLayer,true);
  /* malowana powierzchnia gruntu jedną warstwą + klify z tekstury skał */
  safeLayer('ground',drawGroundPlane,true);
  safeLayer('cliffs',drawCliffs,true);
  /* złoża żaropyłu tylko w widocznym fragmencie siatki i znaczniki
     dróg odciętych od sieci składu (lista z cache'u łączności) */
  var sx0=Math.max(0,Math.floor(_viewMinX)), sx1=Math.min(GW-1,Math.ceil(_viewMaxX));
  var sy0=Math.max(0,Math.floor(_viewMinY)), sy1=Math.min(GH-1,Math.ceil(_viewMaxY));
  safeLayer('spice',function(){
    for(y=sy0;y<=sy1;y++) for(x=sx0;x<=sx1;x++)
      if(spiceAmt[y][x]>0&&inView(x,y)&&(typeof fogExplored!=='function'||fogExplored(x,y))) drawSpiceTile(x,y);
    var disc=disconnectedRoads();
    for(var di=0;di<disc.length;di++){
      var rx=disc[di][0], ry=disc[di][1];
      if(!inView(rx,ry)) continue;
      var rc=iso(rx,ry);
      ctx.fillStyle='rgba(255,98,80,'+(0.65+0.35*Math.sin(S.t*5))+')';
      ctx.beginPath(); ctx.arc(rc[0],rc[1]-TH*0.32,3.2*(TW/44),0,7); ctx.fill();
      ctx.strokeStyle='rgba(60,20,10,0.8)'; ctx.lineWidth=1.2; ctx.stroke();
    }
  },true);
  var scPortal=SCENARIOS[S.scenario];
  if(scPortal&&inView((scPortal.roadEnd||20)+1,9)&&(typeof fogExplored!=='function'||fogExplored((scPortal.roadEnd||20)+1,9)))
    safeLayer('portal',drawPortal,true);
  safeLayer('territory',drawTerritory,true);
  safeLayer('routes',drawRoutes,true);
  safeLayer('highlights',drawHighlights,true);
  _queueFog.length=S.queue.length;
  for(var qi=0;qi<S.queue.length;qi++){
    var qq=S.queue[qi];
    /* plac budowy przykryty mgłą rysuje się raz, nad mgłą (niżej) */
    _queueFog[qi]=typeof fogBuildingCovered==='function'&&
      (fogBuildingCovered(qq.type,qq.x,qq.y)||
       fogBuildingCovered('construction',qq.x,qq.y));
    if(!_queueFog[qi]&&inView(qq.x+0.5,qq.y+0.5)){
      try{ drawConstruction(qq); }
      catch(e){ layerError('construction',e,true); }
    }
  }
  /* byty w sortowaniu głębi, tylko widoczne; pula bez domknięć */
  _ents.length=0;
  var i;
  var fogTest=typeof fogBuildingCovered==='function'&&
              typeof fogUnitCovered==='function';
  for(i=0;i<S.buildings.length;i++){
    var b=S.buildings[i];
    if(inView(b.x+0.5,b.y+0.5))
      pushEnt(viewDepth(b.x+0.5,b.y+0.5)+0.6,'building',b,
        fogTest&&fogBuildingCovered(b.type,b.x,b.y));
  }
  /* zajętość pól raz na klatkę: wcześniej każdy prop skanował
     liniowo wszystkie budynki i kolejkę budowy */
  clearOccupied();
  for(i=0;i<S.buildings.length;i++){
    var ob=S.buildings[i];
    markOccupied(ob.x,ob.y); markOccupied(ob.x+1,ob.y);
    markOccupied(ob.x,ob.y+1); markOccupied(ob.x+1,ob.y+1);
  }
  for(i=0;i<S.queue.length;i++){
    var oq=S.queue[i];
    if(oq.kind==='building'){
      markOccupied(oq.x,oq.y); markOccupied(oq.x+1,oq.y);
      markOccupied(oq.x,oq.y+1); markOccupied(oq.x+1,oq.y+1);
    } else markOccupied(oq.x,oq.y);
  }
  if(propCache) for(i=0;i<propCache.length;i++){
    var pr=propCache[i];
    if(!inView(pr.x,pr.y)) continue;
    if(typeof fogExplored==='function'&&!fogExplored(pr.tx,pr.ty)) continue;
    /* droga z siatki isRoad (Uint8Array), nie klucz tekstowy
       S.roads['x,y'] budowany w cache propów; zajętość liczbowo */
    if(isRoad(pr.tx,pr.ty)||occupiedTile(pr.tx,pr.ty)) continue;
    pushEnt(viewDepth(pr.x,pr.y),'prop',pr);
  }
  for(i=0;i<S.porters.length;i++){
    var p=S.porters[i];
    if(inView(p.x,p.y))
      pushEnt(viewDepth(p.x,p.y),'porter',p,fogTest&&fogUnitCovered(p.x,p.y,1.12));
  }
  for(i=0;i<S.soldiers.length;i++){
    var so=S.soldiers[i];
    if(inView(so.x,so.y))
      pushEnt(viewDepth(so.x,so.y),'soldier',so,fogTest&&fogUnitCovered(so.x,so.y,1.42));
  }
  for(i=0;i<S.raiders.length;i++){
    var r=S.raiders[i];
    /* banici wychodzą z mgły: widać ich tylko w zasięgu wzroku */
    if(inView(r.x,r.y)&&(typeof fogVisible!=='function'||fogVisible(r.x,r.y)))
      pushEnt(viewDepth(r.x,r.y),'raider',r);
  }
  /* zapis sprzed budowniczego/ryjowca nie może wysadzić draw()
     poza safeLayer — to zamalowywało całą malowaną planszę
     awaryjnymi rombami, choć teren i ludzie byli narysowani */
  if(S.builder&&isFinite(S.builder.x)&&inView(S.builder.x,S.builder.y))
    pushEnt(viewDepth(S.builder.x,S.builder.y),'builder',S.builder,
      fogTest&&fogUnitCovered(S.builder.x,S.builder.y,1.16));
  if(S.worm&&isFinite(S.worm.x)&&inView(S.worm.x,S.worm.y,2)&&(typeof fogVisible!=='function'||fogVisible(S.worm.x,S.worm.y)))
    pushEnt(viewDepth(S.worm.x,S.worm.y)+0.4,'worm',S.worm);
  _ents.sort(entDepthCmp);
  /* Zbiór bytów rysowanych nad mgłą liczony PRZED pierwszym
     przebiegiem: własne byty przykryte mgłą (e.fog) plus kaskada
     bytów przed ich fasadami (fogRectHit) — w gęstej osadzie
     8 budynków w mgle pociągało za sobą dorysowanie 54 kolejnych
     i ludzi przed nimi, czyli prawie cała osada rysowała się dwa
     razy. Teraz każdy byt z tego zbioru rysuje się raz, nad mgłą,
     w kolejności głębi; reszta raz pod mgłą. Końcowy obraz ten
     sam: dorysowanie nad mgłą i tak przykrywało pierwszy przebieg,
     a byt przed fasadą wraca na wierzch, bo jest w zbiorze za nią. */
  _fogRedrawRects.length=0;
  if(fogTest){
    for(var qi3=0;qi3<S.queue.length;qi3++){
      if(!_queueFog[qi3]) continue;
      var qq3=S.queue[qi3];
      if(!inView(qq3.x+0.5,qq3.y+0.5)) continue;
      _fogRectEnt.kind='construction'; _fogRectEnt.ref=qq3;
      _fogRectEnt.d=viewDepth(qq3.x+0.5,qq3.y+0.5)+0.6;
      _fogRedrawRects.push(fogEntRect(_fogRectEnt,_fogRedrawRects.length));
    }
    for(i=0;i<_ents.length;i++){
      var fe=_ents[i];
      if(fe.fog) fe.redraw=true;
      else if(_fogRedrawRects.length&&fogRectHit(fogEntRect(fe,-1),fe.d))
        /* drzewo w pamięci terenu zostaje przyciemnione mgłą;
           jasne drzewo, wróg w zasięgu wzroku i własny ludzik
           przed fasadą idą nad mgłę razem z budynkiem */
        fe.redraw=fe.kind!=='prop'||fogVisible(fe.ref.tx,fe.ref.ty);
      if(fe.redraw&&fe.kind==='building')
        _fogRedrawRects.push(fogEntRect(fe,_fogRedrawRects.length));
    }
  }
  /* każdy byt osobno: jeden uszkodzony budynek/ludzik z zapisu
     nie może zgasić całej osady; bez domknięcia na byt — błąd
     łapie layerError, a _drawPainted ustawiamy jak safeLayer */
  for(i=0;i<_ents.length;i++){
    var e=_ents[i];
    if(e.redraw) continue;
    try{
      if(e.kind==='building') drawBuilding(e.ref);
      else if(e.kind==='prop') drawPropSprite(e.ref);
      else if(e.kind==='porter') drawUnit(e.ref,false);
      else if(e.kind==='soldier') drawSoldier(e.ref);
      else if(e.kind==='raider') drawRaider(e.ref);
      else if(e.kind==='builder') drawUnit(e.ref,true);
      else drawWorm();
      _drawPainted=true;
    }catch(err){ layerError('ent:'+e.kind,err,true); }
  }
  /* pociski wieży */
  safeLayer('projectiles',function(){
  for(var pi=0;pi<S.projectiles.length;pi++){
    var i=pi;
    var prj=S.projectiles[i];
    if(!inView(prj.x,prj.y)) continue;
    var c=iso(prj.x,prj.y), U=TW/44;
    var headY=c[1]-(prj.z||0)*TW*0.52;
    /* cień strzały na ziemi pokazuje wysokość łuku */
    ctx.fillStyle='rgba(58,30,10,0.30)';
    ctx.beginPath(); ctx.ellipse(c[0]+3*U,c[1]+2*U,4.4*U,1.8*U,0,0,7); ctx.fill();
    /* drzewce wzdłuż wektora prędkości (rzut izometryczny + pion) */
    var svx=(prj.vx-prj.vy)*TW/2, svy=(prj.vx+prj.vy)*TH/2-(prj.vz||0)*TW*0.52;
    var sl=Math.sqrt(svx*svx+svy*svy)||1, al=12*U;
    var tailX=c[0]-svx/sl*al, tailY=headY-svy/sl*al;
    ctx.strokeStyle='#6e4525'; ctx.lineWidth=1.9*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(tailX,tailY); ctx.lineTo(c[0],headY); ctx.stroke();
    ctx.fillStyle='#eef2f8';
    ctx.beginPath(); ctx.arc(c[0],headY,1.9*U,0,7); ctx.fill();
    ctx.strokeStyle='rgba(53,216,198,0.85)'; ctx.lineWidth=1.6*U;
    ctx.beginPath();
    ctx.moveTo(tailX,tailY);
    ctx.lineTo(tailX-svy/sl*3.4*U,tailY+svx/sl*3.4*U);
    ctx.moveTo(tailX,tailY);
    ctx.lineTo(tailX+svy/sl*3.4*U,tailY-svx/sl*3.4*U);
    ctx.stroke();
  }
  },true);
  if(typeof drawFog==='function') safeLayer('fog',drawFog,true);
  /* własne budynki i ludzie nigdy za mgłą: mgła kryje nieodkryty
     teren i wrogów, a odkryty teren przyciemnia poza wzrokiem —
     osada ma być jasna. Wysoki sprite sięga ekranowo nad kafle
     kilka pól za bytem, poza jego własny zasięg wzroku, więc mgła
     pamięci przygaszała dachy i ikony nad głowami, choć kafel bytu
     był jasny. Własny byt, którego sylwetkę mgła faktycznie
     przykrywa (fogBuildingCovered / fogUnitCovered próbkują
     trapez sprite'a przy zbieraniu bytów), rysuje się raz —
     tutaj, nad mgłą — zamiast pod mgłą i jeszcze raz nad nią.
     W głębi osady wzrok sąsiadów przykrywa kafle za dachami
     i byt rysuje się w pierwszym przebiegu jak dotąd. Byty
     przed budynkiem znad mgły wracają na wierzch (fogRectHit),
     żeby fasada nie przykryła tragarza przy wejściu ani drzewa
     z przodu. */
  if(typeof fogBuildingCovered==='function') safeLayer('fog-redraw',function(){
    for(var qi2=0;qi2<S.queue.length;qi2++){
      var qq2=S.queue[qi2];
      if(_queueFog[qi2]&&inView(qq2.x+0.5,qq2.y+0.5))
        drawConstruction(qq2);
    }
    for(i=0;i<_ents.length;i++){
      var e2=_ents[i];
      if(!e2.redraw) continue;
      if(e2.kind==='building') drawBuilding(e2.ref);
      else if(e2.kind==='prop') drawPropSprite(e2.ref);
      else if(e2.kind==='porter') drawUnit(e2.ref,false);
      else if(e2.kind==='soldier') drawSoldier(e2.ref);
      else if(e2.kind==='raider') drawRaider(e2.ref);
      else if(e2.kind==='builder') drawUnit(e2.ref,true);
      else drawWorm();
      _drawPainted=true;
    }
  },true);
  safeLayer('ghost',drawGhost,true);
  safeLayer('fx',function(){
  for(var i=0;i<S.parts.length;i++){
    var pt=S.parts[i];
    if(!inView(pt.x,pt.y)) continue;
    var pc=iso(pt.x,pt.y), frac=pt.t/pt.life;
    ctx.globalAlpha=clamp(1-frac,0,1)*0.78;
    ctx.fillStyle=pt.color;
    var pr2=(pt.size||2.4)*(pt.debris?1:0.75+frac*1.15)*(TW/44);
    ctx.beginPath();
    ctx.arc(pc[0],pc[1]-3-(pt.z||0)*TW*0.52,Math.max(0.8,pr2),0,7);
    ctx.fill();
  }
  ctx.globalAlpha=1;
  if(DETAIL>0){
    ctx.fillStyle='rgba(255,232,196,0.5)';
    for(var dm=0;dm<26;dm++){
      var dmx=((hash(dm,4.7)*GW + S.t*(0.22+hash(dm,8.1)*0.3)) % GW);
      var dmy=(hash(dm,12.3)*GH + Math.sin(S.t*0.7+dm*1.7)*0.35 + GH) % GH;
      if(!inView(dmx,dmy)) continue;
      if(typeof fogExplored==='function'&&!fogExplored(dmx,dmy)) continue;
      var dc=iso(dmx,dmy);
      ctx.globalAlpha=0.10+0.16*Math.abs(Math.sin(S.t*1.3+dm*2.1));
      ctx.beginPath(); ctx.arc(dc[0],dc[1]-TW*(0.12+hash(dm,3.3)*0.3),1.15,0,7); ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  var fz=uiZ();
  ctx.font='800 '+(13.5*fz)+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
  for(i=0;i<S.floats.length;i++){
    var f=S.floats[i];
    if(!inView(f.x,f.y)) continue;
    var fc=iso(f.x,f.y);
    ctx.globalAlpha=clamp(1.5-f.t,0,1);
    ctx.fillStyle='rgba(20,10,5,0.8)'; ctx.fillText(f.txt,fc[0]+fz,fc[1]-18*fz-f.t*20+fz);
    ctx.fillStyle=f.color; ctx.fillText(f.txt,fc[0],fc[1]-18*fz-f.t*20);
  }
  ctx.globalAlpha=1;
  },true);
  ctx.restore();
  if(dragState&&dragState.mode==='box'){
    var bx0=Math.min(dragState.sx,dragState.cx),bx1=Math.max(dragState.sx,dragState.cx);
    var by0=Math.min(dragState.sy,dragState.cy),by1=Math.max(dragState.sy,dragState.cy);
    ctx.fillStyle='rgba(53,216,198,0.14)'; ctx.fillRect(bx0,by0,bx1-bx0,by1-by0);
    ctx.strokeStyle='rgba(53,216,198,0.95)'; ctx.lineWidth=2; ctx.setLineDash([7,5]);
    ctx.strokeRect(bx0,by0,bx1-bx0,by1-by0); ctx.setLineDash([]);
  }
  /* złota godzina jak na grafice intro + mgiełka + winieta: jedna
     wypieczona warstwa zamiast czterech pełnoekranowych gradientów.
     Gdy telefon już przycina (drawMsEma>16 ms), winieta jest
     pierwszą warstwą do zdjęcia — to pełnoekranowy overdraw
     czysto dekoracyjny, a płynność ważniejsza od mgiełki. */
  if(!(PERF_MOBILE&&((typeof PERF_TIER!=='undefined'&&PERF_TIER>0)||
       (typeof drawMsEma!=='undefined'&&drawMsEma>16))))
    safeLayer('atmosphere',function(){
      ctx.drawImage(atmosphereOverlay(),0,0,STAGE_W,STAGE_H);
    },false);
  if(S.worm&&S.worm.state==='hunt'){
    ctx.fillStyle='rgba(255,60,35,'+(0.08+0.05*Math.sin(S.t*7))+')';
    ctx.fillRect(0,0,STAGE_W,STAGE_H);
  }
  /* pierwszy plan: pył popieliska między kamerą a planszą przesuwa się
     szybciej niż plansza (paralaksa w drugą stronę niż tło) — trzy
     warstwy głębi: horyzont, plansza, pył przy obiektywie */
  if(DETAIL>0&&!REDUCED_MOTION) safeLayer('dust',function(){
    for(var fm=0;fm<(PERF_MOBILE?6:16);fm++){
      var fz2=0.5+hash(fm,21.7)*0.9;
      var fx2=((hash(fm,3.9)*STAGE_W+S.t*(9+fz2*14)-cam.tx*0.16*fz2)%(STAGE_W+60)+STAGE_W+60)%(STAGE_W+60)-30;
      var fy2=((hash(fm,9.4)*STAGE_H+Math.sin(S.t*0.6+fm*2.3)*14-cam.ty*0.12*fz2)%(STAGE_H+40)+STAGE_H+40)%(STAGE_H+40)-20;
      ctx.globalAlpha=0.05+fz2*0.07;
      ctx.fillStyle='rgba(255,226,188,1)';
      ctx.beginPath(); ctx.arc(fx2,fy2,1.1+fz2*1.9,0,7); ctx.fill();
    }
    ctx.globalAlpha=1;
  },false);
}


