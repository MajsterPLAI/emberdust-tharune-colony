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
function inView(x,y,extra){
  /* test w przestrzeni ekranu, nie kafli: prostokąt kafli dla widoku
     izometrycznego na wysokim telefonie obejmował prawie całą planszę
     (rogi rombu), więc culling nie działał. Marginesy jak w
     computeViewBounds: sprite wystaje w górę od podstawy. */
  var c=iso(x,y);
  var sx=c[0]*cam.zoom+cam.tx, sy=c[1]*cam.zoom+cam.ty;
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
var _occupiedTiles={},_occupiedKeys=[];
function markOccupied(ox,oy){
  var ok2=ox+','+oy;
  if(!_occupiedTiles[ok2]){ _occupiedTiles[ok2]=true; _occupiedKeys.push(ok2); }
}
function pushEnt(d,kind,ref){
  var e=_entPool[_ents.length];
  if(!e){ e={d:0,kind:'',ref:null}; _entPool[_ents.length]=e; }
  e.d=d; e.kind=kind; e.ref=ref;
  _ents.push(e);
}
/* Prostokąty ekranowe budynków dorysowanych nad mgłą: byt stojący
   PRZED takim budynkiem (większa głębia) i zachodzący na jego
   prostokąt musi zostać dorysowany po nim, inaczej fasada przykryje
   np. tragarza przy wejściu. Prostokąt przybliżony, z głębią bytu. */
var _fogRedrawRects=[];
function fogEntRect(e){
  var r=e.ref, c, halfW, top, bot;
  if(e.kind==='building'||e.kind==='construction'){
    c=iso(r.x+0.5,r.y+0.5); halfW=TW*1.42; top=c[1]-TW*3.05; bot=c[1]+TW*0.62;
  } else if(e.kind==='prop'){
    c=iso(r.x,r.y); halfW=TW*(r.w||1)*0.55; top=c[1]-TW*1.95; bot=c[1]+TW*0.12;
  } else if(e.kind==='worm'){
    c=iso(r.x,r.y); halfW=TW*1.7; top=c[1]-TW*1.95; bot=c[1]+TW*0.42;
  } else {
    c=iso(r.x,r.y); halfW=TW*0.40; top=c[1]-TW*1.72; bot=c[1]+TW*0.16;
  }
  return [c[0]-halfW,top,c[0]+halfW,bot,e.d];
}
function fogRectHit(rect,depth){
  for(var i=0;i<_fogRedrawRects.length;i++){
    var q=_fogRedrawRects[i];
    if(depth>q[4]&&rect[0]<q[2]&&rect[2]>q[0]&&rect[1]<q[3]&&rect[3]>q[1]) return true;
  }
  return false;
}
function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  sharpCtx(ctx); /* wysokiej jakości skalowanie sprite'ów, bez miękkości */
  computeViewBounds();
  /* tło malowane zawsze: gdyby warstwa tła padła (np. canvas
     wypieku odrzucony przez GPU telefonu), plansza dostaje
     gradient nieba zamiast pustej bitmapy i czarnego kadru */
  try{ drawBackground(); }
  catch(e){
    ctx.fillStyle=bgGrad||'#2c1c30';
    ctx.fillRect(0,0,STAGE_W,STAGE_H);
  }
  ctx.save();
  var shx=0,shy=0;
  if(trauma>0.01&&!REDUCED_MOTION){
    var sh=trauma*trauma*9;
    shx=Math.sin(performance.now()*0.09)*sh; shy=Math.cos(performance.now()*0.11)*sh*0.7;
  }
  ctx.translate(cam.tx+shx,cam.ty+shy);
  ctx.scale(cam.zoom,cam.zoom);
  var x,y;
  /* malowana powierzchnia gruntu jedną warstwą + klify z tekstury skał */
  drawGroundPlane();
  drawCliffs();
  /* złoża żaropyłu tylko w widocznym fragmencie siatki i znaczniki
     dróg odciętych od sieci składu (lista z cache'u łączności) */
  var sx0=Math.max(0,Math.floor(_viewMinX)), sx1=Math.min(GW-1,Math.ceil(_viewMaxX));
  var sy0=Math.max(0,Math.floor(_viewMinY)), sy1=Math.min(GH-1,Math.ceil(_viewMaxY));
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
  var scPortal=SCENARIOS[S.scenario];
  if(scPortal&&inView((scPortal.roadEnd||20)+1,9)&&(typeof fogExplored!=='function'||fogExplored((scPortal.roadEnd||20)+1,9))) drawPortal();
  drawTerritory();
  drawRoutes();
  drawHighlights();
  for(var qi=0;qi<S.queue.length;qi++){
    var qq=S.queue[qi];
    if(inView(qq.x+0.5,qq.y+0.5)) drawConstruction(qq);
  }
  /* byty w sortowaniu głębi, tylko widoczne; pula bez domknięć */
  _ents.length=0;
  var i;
  for(i=0;i<S.buildings.length;i++){
    var b=S.buildings[i];
    if(inView(b.x+0.5,b.y+0.5)) pushEnt(viewDepth(b.x+0.5,b.y+0.5)+0.6,'building',b);
  }
  /* zajętość pól raz na klatkę: wcześniej każdy prop skanował
     liniowo wszystkie budynki i kolejkę budowy */
  for(i=0;i<_occupiedKeys.length;i++) delete _occupiedTiles[_occupiedKeys[i]];
  _occupiedKeys.length=0;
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
    if(S.roads[pr.key]||_occupiedTiles[pr.key]) continue;
    pushEnt(viewDepth(pr.x,pr.y),'prop',pr);
  }
  for(i=0;i<S.porters.length;i++){
    var p=S.porters[i];
    if(inView(p.x,p.y)) pushEnt(viewDepth(p.x,p.y),'porter',p);
  }
  for(i=0;i<S.soldiers.length;i++){
    var so=S.soldiers[i];
    if(inView(so.x,so.y)) pushEnt(viewDepth(so.x,so.y),'soldier',so);
  }
  for(i=0;i<S.raiders.length;i++){
    var r=S.raiders[i];
    /* banici wychodzą z mgły: widać ich tylko w zasięgu wzroku */
    if(inView(r.x,r.y)&&(typeof fogVisible!=='function'||fogVisible(r.x,r.y)))
      pushEnt(viewDepth(r.x,r.y),'raider',r);
  }
  if(inView(S.builder.x,S.builder.y))
    pushEnt(viewDepth(S.builder.x,S.builder.y),'builder',S.builder);
  if(inView(S.worm.x,S.worm.y,2)&&(typeof fogVisible!=='function'||fogVisible(S.worm.x,S.worm.y)))
    pushEnt(viewDepth(S.worm.x,S.worm.y)+0.4,'worm',S.worm);
  _ents.sort(function(a,b){return a.d-b.d;});
  for(i=0;i<_ents.length;i++){
    var e=_ents[i];
    if(e.kind==='building') drawBuilding(e.ref);
    else if(e.kind==='prop') drawPropSprite(e.ref);
    else if(e.kind==='porter') drawUnit(e.ref,false);
    else if(e.kind==='soldier') drawSoldier(e.ref);
    else if(e.kind==='raider') drawRaider(e.ref);
    else if(e.kind==='builder') drawUnit(e.ref,true);
    else drawWorm();
  }
  /* pociski wieży */
  for(i=0;i<S.projectiles.length;i++){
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
  if(typeof drawFog==='function') drawFog();
  /* własne budynki i ludzie nigdy za mgłą: mgła kryje nieodkryty
     teren i wrogów, a odkryty teren przyciemnia poza wzrokiem —
     osada ma być jasna. Wysoki sprite sięga ekranowo nad kafle
     kilka pól za bytem, poza jego własny zasięg wzroku, więc mgła
     pamięci przygaszała dachy i ikony nad głowami, choć kafel bytu
     był jasny. Nad mgłą dorysowujemy każdy własny byt, którego
     sylwetkę mgła faktycznie przykrywa (fogBuildingCovered /
     fogUnitCovered próbkują trapez sprite'a). W głębi osady wzrok
     sąsiadów przykrywa kafle za dachami i dorysowanie jest puste —
     telefon nie płaci za podwójne rysowanie całej osady. Byty przed
     dorysowanym budynkiem wracają na wierzch (fogRectHit), żeby
     fasada nie przykryła tragarza przy wejściu ani drzewa z przodu. */
  if(typeof fogBuildingCovered==='function'){
    _fogRedrawRects.length=0;
    for(var qi2=0;qi2<S.queue.length;qi2++){
      var qq2=S.queue[qi2];
      if(inView(qq2.x+0.5,qq2.y+0.5)&&
         (fogBuildingCovered(qq2.type,qq2.x,qq2.y)||
          fogBuildingCovered('construction',qq2.x,qq2.y))){
        drawConstruction(qq2);
        _fogRedrawRects.push(fogEntRect({kind:'construction',ref:qq2,
          d:viewDepth(qq2.x+0.5,qq2.y+0.5)+0.6}));
      }
    }
    for(i=0;i<_ents.length;i++){
      var e2=_ents[i], redraw=false;
      if(e2.kind==='building')
        redraw=fogBuildingCovered(e2.ref.type,e2.ref.x,e2.ref.y);
      else if(e2.kind==='porter')
        redraw=fogUnitCovered(e2.ref.x,e2.ref.y,1.12);
      else if(e2.kind==='soldier')
        redraw=fogUnitCovered(e2.ref.x,e2.ref.y,1.42);
      else if(e2.kind==='builder')
        redraw=fogUnitCovered(e2.ref.x,e2.ref.y,1.16);
      if(!redraw&&_fogRedrawRects.length&&fogRectHit(fogEntRect(e2),e2.d))
        /* drzewo w pamięci terenu zostaje przyciemnione mgłą;
           jasne drzewo, wróg w zasięgu wzroku i własny ludzik
           przed fasadą wracają na wierzch */
        redraw=e2.kind!=='prop'||fogVisible(e2.ref.tx,e2.ref.ty);
      if(!redraw) continue;
      if(e2.kind==='building'){
        drawBuilding(e2.ref);
        _fogRedrawRects.push(fogEntRect(e2));
      }
      else if(e2.kind==='prop') drawPropSprite(e2.ref);
      else if(e2.kind==='porter') drawUnit(e2.ref,false);
      else if(e2.kind==='soldier') drawSoldier(e2.ref);
      else if(e2.kind==='raider') drawRaider(e2.ref);
      else if(e2.kind==='builder') drawUnit(e2.ref,true);
      else drawWorm();
    }
  }
  drawGhost();
  for(i=0;i<S.parts.length;i++){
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
  ctx.restore();
  if(dragState&&dragState.mode==='box'){
    var bx0=Math.min(dragState.sx,dragState.cx),bx1=Math.max(dragState.sx,dragState.cx);
    var by0=Math.min(dragState.sy,dragState.cy),by1=Math.max(dragState.sy,dragState.cy);
    ctx.fillStyle='rgba(53,216,198,0.14)'; ctx.fillRect(bx0,by0,bx1-bx0,by1-by0);
    ctx.strokeStyle='rgba(53,216,198,0.95)'; ctx.lineWidth=2; ctx.setLineDash([7,5]);
    ctx.strokeRect(bx0,by0,bx1-bx0,by1-by0); ctx.setLineDash([]);
  }
  /* złota godzina jak na grafice intro + mgiełka + winieta: jedna
     wypieczona warstwa zamiast czterech pełnoekranowych gradientów */
  ctx.drawImage(atmosphereOverlay(),0,0,STAGE_W,STAGE_H);
  if(S.worm.state==='hunt'){
    ctx.fillStyle='rgba(255,60,35,'+(0.08+0.05*Math.sin(S.t*7))+')';
    ctx.fillRect(0,0,STAGE_W,STAGE_H);
  }
  /* pierwszy plan: pył popieliska między kamerą a planszą przesuwa się
     szybciej niż plansza (paralaksa w drugą stronę niż tło) — trzy
     warstwy głębi: horyzont, plansza, pył przy obiektywie */
  if(DETAIL>0&&!REDUCED_MOTION){
    for(var fm=0;fm<(PERF_MOBILE?6:16);fm++){
      var fz2=0.5+hash(fm,21.7)*0.9;
      var fx2=((hash(fm,3.9)*STAGE_W+S.t*(9+fz2*14)-cam.tx*0.16*fz2)%(STAGE_W+60)+STAGE_W+60)%(STAGE_W+60)-30;
      var fy2=((hash(fm,9.4)*STAGE_H+Math.sin(S.t*0.6+fm*2.3)*14-cam.ty*0.12*fz2)%(STAGE_H+40)+STAGE_H+40)%(STAGE_H+40)-20;
      ctx.globalAlpha=0.05+fz2*0.07;
      ctx.fillStyle='rgba(255,226,188,1)';
      ctx.beginPath(); ctx.arc(fx2,fy2,1.1+fz2*1.9,0,7); ctx.fill();
    }
    ctx.globalAlpha=1;
  }
}


