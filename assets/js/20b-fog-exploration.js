/* Żaropył — moduł JS 20b: mgła wojny i odkrywanie mapy (jak w K&M).
   Mgła leży tam, gdzie nie było jeszcze ludzików: nieodkryty teren
   jest czarny, odkryty poza zasięgiem wzroku zostaje w pamięci
   wyraźnie przyciemniony, a w zasięgu wzroku jest jasny. Własne
   budynki i ludzie są ZAWSZE widoczni — mgła kryje teren i wrogów,
   nie osadę (renderer dorysowuje ich nad mgłą, gdy mgła przykrywa
   część sylwetki sprite'a: wysoki dach sięga ekranowo kilka kafli
   za budynek, poza jego własny zasięg wzroku). Banici i ryjowiec
   wychodzą z mgły —
   widać ich dopiero, gdy wejdą w zasięg wzroku.
   Zwiad: kasztelan i wojsko widzą najdalej, wieże jeszcze dalej.
   Moduł ładowany przed pętlą główną (21), po rendererze (20):
   funkcje wołane są w czasie gry, nie przy ładowaniu. */
"use strict";
var fogExploredArr=null, fogVisibleArr=null, _fogVisNext=null;
/* lista kafli dróg do stempla mgły, cache'owana do zmiany sieci:
   Object.keys + split każdego klucza co odświeżenie mgły (320 ms)
   na późnej planszy to setki stringów tylko po to, by odczytać
   te same współrzędne */
var _fogRoadTiles=null,_fogRoadTilesFor=null,_fogRoadTilesVer=-1;
function fogRoadTiles(){
  var ver=(typeof _roadVersion!=='undefined')?_roadVersion:0;
  if(_fogRoadTiles&&_fogRoadTilesFor===S.roads&&_fogRoadTilesVer===ver)
    return _fogRoadTiles;
  _fogRoadTiles=[];
  if(S&&S.roads) Object.keys(S.roads).forEach(function(k){
    var p=k.split(',');
    _fogRoadTiles.push([+p[0],+p[1]]);
  });
  _fogRoadTilesFor=S?S.roads:null; _fogRoadTilesVer=ver;
  return _fogRoadTiles;
}
var fogExploredCount=0, fogMilestone=0, fogLastUpdate=0, fogCanvas=null, fogCanvasDirty=true;
var _fogSuppressLog=true, _fogLastDiscoveryT=-999;
function fogIdx(x,y){ return y*GW+x; }
function fogExplored(x,y){
  x=Math.round(x); y=Math.round(y);
  if(!inMap(x,y)||!fogExploredArr) return false;
  return !!fogExploredArr[fogIdx(x,y)];
}
function fogVisible(x,y){
  x=Math.round(x); y=Math.round(y);
  if(!inMap(x,y)||!fogVisibleArr) return false;
  return !!fogVisibleArr[fogIdx(x,y)];
}
function fogExploredPct(){
  return Math.round(100*fogExploredCount/(GW*GH));
}
var _fogRows=[0.32,0.52,0.70,0.86,1.0]; /* stałe wiersze próbki, nie tablica na wywołanie */
function fogCoversSprite(cx,halfW,topY,botY){
  /* Czy mgła leży pod którąkolwiek częścią sylwetki sprite'a.
     Sprite stoi pionowo: jego wierzchołek leży ekranowo nad kaflami
     kilka pól ZA bytem (dach budynku 5,5–7,8 kafla za środkiem,
     przy zasięgu wzroku budynku 5), więc test promienia wokół
     kafla bytu nigdy nie wykrywał mgły na dachu — własny kafel
     i otoczenie są jasne, a mgła pamięci i tak przygaszała
     wierzchołek. Próbkujemy więc trapez sylwetki (zwęża się ku
     górze jak dach/głowa) wierszami i odwracamy rzut izometryczny
     na kafle pod punktami próbki. Margines boczny łapie miękką
     krawędź mgły: wygładzana warstwa wchodzi gradientem na
     połowę jasnego kafla przy granicy wzroku. */
  if(!fogVisibleArr) return false;
  rotTrig();
  for(var ri=0;ri<_fogRows.length;ri++){
    var f=_fogRows[ri], sy=botY+(topY-botY)*f;
    var hw=halfW*(1-0.42*f)+TW*0.14;
    for(var ci=-2;ci<=2;ci++){
      var sx=cx+ci*0.5*hw;
      var du=(sx-OX)/(TW/2), dv=(sy-OY)/(TH/2);
      var u=(du+dv)/2, v=(dv-du)/2;
      var tx=Math.round(MAP_CX+u*_rotC+v*_rotS);
      var ty=Math.round(MAP_CY-u*_rotS+v*_rotC);
      if(tx>=0&&ty>=0&&tx<GW&&ty<GH&&!fogVisibleArr[ty*GW+tx]) return true;
    }
  }
  return false;
}
var _fogCoverPt=[0,0]; /* reużywany punkt rzutu: test mgły nie alokuje */
function fogBuildingCovered(type,bx,by){
  /* geometria jak w drawBuildingSprite/drawBuildingFull, żeby test
     trzymał się prawdziwego prostokąta malowanego sprite'a.
     Szerokość rzutu footprintu z czterech narożników liczona
     w zmiennych lokalnych: wcześniej tablica narożników, dwa
     .map i Math.max.apply na każdy budynek w każdej klatce. */
  var cx=bx+0.5, cy=by+0.5;
  isoInto(cx,cy,_fogCoverPt);
  var centerX=_fogCoverPt[0], centerY=_fogCoverPt[1];
  var img=(typeof SPRITES!=='undefined'&&SPRITES)?SPRITES[type]:null;
  var aspect=(img&&img.naturalWidth>0)?img.naturalHeight/img.naturalWidth:0.95;
  var minX=1e18, maxX=-1e18;
  for(var ci=0;ci<4;ci++){
    isoInto(cx+((ci===1||ci===2)?1:-1),cy+(ci>=2?1:-1),_fogCoverPt);
    if(_fogCoverPt[0]<minX)minX=_fogCoverPt[0];
    if(_fogCoverPt[0]>maxX)maxX=_fogCoverPt[0];
  }
  var projW=maxX-minX;
  var rotK=0.72+0.28*clamp(projW/(2*TW),0.7,1.15);
  var profileK=0.80+0.20*Math.abs(Math.cos(cam.angle));
  var w=TW*((typeof SPRITE_W!=='undefined'&&SPRITE_W[type])||2.55)*rotK*profileK*depthK(cx,cy);
  var h=w*aspect, baseY=centerY+TW*0.54;
  /* +0,45 TW nad dach: proporzec, ikona przestoju i początek dymu
     też mają być jasne, nie przygaszone mgłą zza budynku */
  return fogCoversSprite(centerX,w/2,baseY-h-TW*0.45,baseY);
}
function fogUnitCovered(x,y,heightTW){
  isoInto(x,y,_fogCoverPt);
  /* +0,26 TW nad głowę: ikona potrzeby/poziomu kasztelana */
  return fogCoversSprite(_fogCoverPt[0],TW*0.34,_fogCoverPt[1]-TW*(heightTW+0.26),_fogCoverPt[1]+TW*0.12);
}
function fogStamp(arr,cx,cy,r,val){
  var x0=Math.max(0,Math.floor(cx-r)), x1=Math.min(GW-1,Math.ceil(cx+r));
  var y0=Math.max(0,Math.floor(cy-r)), y1=Math.min(GH-1,Math.ceil(cy+r));
  var r2=r*r;
  for(var y=y0;y<=y1;y++) for(var x=x0;x<=x1;x++){
    var dx=x-cx, dy=y-cy;
    if(dx*dx+dy*dy<=r2) arr[fogIdx(x,y)]=val;
  }
}
function fogBuildingSight(b){
  if(b.type==='obserwatorium') return 10;
  if(b.type==='tower'||b.type==='baszta'||b.type==='latarnia') return 8.5;
  if(b.type==='warehouse') return 6;
  return 5;
}
function resetFog(){
  /* mapa endless mogła zmienić rozmiar: bufory wypieku mgły o starym
     rozmiarze muszą powstać od nowa, inaczej mgła nie trzyma kafli */
  if(_fogSmall&&(_fogSmall.width!==GW||_fogSmall.height!==GH)){
    _fogSmall=null; _fogSmallCtx=null; _fogImg=null; _fogClassPrev=null; fogCanvas=null;
  }
  fogExploredArr=new Uint8Array(GW*GH);
  fogVisibleArr=new Uint8Array(GW*GH);
  _fogVisNext=new Uint8Array(GW*GH);
  fogExploredCount=0; fogMilestone=0; fogCanvasDirty=true;
  _fogSuppressLog=true; _fogLastDiscoveryT=-999;
  /* znana ziemia na start: korytarz wzdłuż startowych dróg, żeby
     pierwsze złoża przy końcu wschodniej drogi były odkryte —
     dalej zaczyna się mgła i zwiad ma sens od pierwszej minuty.
     Wokół startowych budynków (skład, chaty, wieża rosy) grunt jest
     odkryty szerzej niż zasięg wzroku: osada stoi na znanej ziemi,
     a nie zawiesza się nad czarną mgłą z oderwanymi klifami.
     Budować nadal można tylko na odkrytej skale. */
  if(S&&S.roads) fogRoadTiles().forEach(function(p){
    fogStamp(fogExploredArr,p[0],p[1],3.0,1);
  });
  if(S&&S.buildings) S.buildings.forEach(function(b){
    fogStamp(fogExploredArr,b.x+0.5,b.y+0.5,fogBuildingSight(b)+2.0,1);
  });
  updateFog(true);
  _fogSuppressLog=false;
}
function fogRevealArea(cx,cy,r){
  /* zwiad bramy / Talu: odkrywa obszar na stałe (pamięć mapy) */
  if(!fogExploredArr) resetFog();
  fogStamp(fogExploredArr,cx,cy,r,1);
  fogCanvasDirty=true;
  updateFog(true);
}
function revealAllFog(){
  if(!fogExploredArr) resetFog();
  fogExploredArr.fill(1);
  fogCanvasDirty=true;
  updateFog(true);
}
function updateFog(force){
  if(!S) return;
  if(!fogExploredArr){ resetFog(); return; }
  var now=performance.now();
  /* telefon: mgła odświeża się co ~320 ms zamiast 180 ms — krawędź
     wzroku podąża za ludźmi bez widocznej różnicy, a wypieków
     warstwy mgły jest prawie o połowę mniej */
  if(!force&&now-fogLastUpdate<(PERF_MOBILE?320:180)) return;
  fogLastUpdate=now;
  _fogVisNext.fill(0);
  var i,b;
  for(i=0;i<S.buildings.length;i++){
    b=S.buildings[i];
    if(b.built) fogStamp(_fogVisNext,b.x+0.5,b.y+0.5,fogBuildingSight(b),1);
  }
  for(i=0;i<S.queue.length;i++){
    var q=S.queue[i];
    fogStamp(_fogVisNext,q.x+0.5,q.y+0.5,4,1);
  }
  if(S.builder) fogStamp(_fogVisNext,S.builder.x,S.builder.y,4,1);
  for(i=0;i<S.porters.length;i++)
    fogStamp(_fogVisNext,S.porters[i].x,S.porters[i].y,3.4,1);
  for(i=0;i<S.soldiers.length;i++){
    var so=S.soldiers[i];
    fogStamp(_fogVisNext,so.x,so.y,so.hero?6:5,1);
  }
  /* własna sieć dróg jest znana ziemiom lenna */
  if(S.roads) fogRoadTiles().forEach(function(p){
    fogStamp(_fogVisNext,p[0],p[1],1.6,1);
  });
  var changed=fogCanvasDirty, discoveredSpice=null;
  for(i=0;i<GW*GH;i++){
    if(_fogVisNext[i]!==fogVisibleArr[i]) changed=true;
    if(_fogVisNext[i]&&!fogExploredArr[i]){
      fogExploredArr[i]=1; changed=true;
      if(!discoveredSpice&&spiceAmt[(i/GW)|0]&&spiceAmt[(i/GW)|0][i%GW]>=24)
        discoveredSpice=[i%GW,(i/GW)|0];
    }
  }
  var tmp=fogVisibleArr; fogVisibleArr=_fogVisNext; _fogVisNext=tmp;
  var count=0;
  for(i=0;i<GW*GH;i++) if(fogExploredArr[i]) count++;
  fogExploredCount=count;
  if(changed&&!fogCanvasDirty){
    /* tylko kafle, których klasa (widoczny/pamięć/nieodkryty) się
       zmieniła, idą do wypieku — reszta warstwy zostaje jak była */
    _fogDirtyBox=null;
    if(_fogClassPrev) for(i=0;i<GW*GH;i++){
      var cls=fogVisibleArr[i]?0:(fogExploredArr[i]?1:2);
      if(cls!==_fogClassPrev[i]){
        var fx=i%GW, fy=(i/GW)|0;
        if(!_fogDirtyBox) _fogDirtyBox={x0:fx,y0:fy,x1:fx,y1:fy};
        else{
          if(fx<_fogDirtyBox.x0)_fogDirtyBox.x0=fx;
          if(fy<_fogDirtyBox.y0)_fogDirtyBox.y0=fy;
          if(fx>_fogDirtyBox.x1)_fogDirtyBox.x1=fx;
          if(fy>_fogDirtyBox.y1)_fogDirtyBox.y1=fy;
        }
      }
    }
    if(_fogDirtyBox||!_fogClassPrev) bakeFogCanvas();
  } else if(fogCanvasDirty) bakeFogCanvas();
  if(!_fogSuppressLog&&S.started&&!S.over){
    if(discoveredSpice&&S.t-_fogLastDiscoveryT>25){
      _fogLastDiscoveryT=S.t;
      log('✦ Zwiad odkrył bogate złoże żaropyłu! Tragarze ruszą tam, gdy droga dojdzie w pobliże.');
      pulse(discoveredSpice[0],discoveredSpice[1],'#ff8f2e');
    }
    var tiers=[35,55,75,90];
    while(fogMilestone<tiers.length&&fogExploredPct()>=tiers[fogMilestone]){
      log('🗺 Odkryto '+tiers[fogMilestone]+'% planszy. '+
        (fogMilestone<2?'Za mgłą leżą nowe skały i złoża — wysyłaj kasztelana i wojsko na zwiad.':
         'Lenno zna już prawie całą ziemię Tharune.'));
      fogMilestone++;
    }
  }
}
/* px na kafel w wypieczonej warstwie mgły: telefon dostaje połowę
   rozdzielczości (600×432 zamiast 1200×864) — po wygładzeniu
   i transformacji izometrycznej wygląda tak samo, a rasteryzacja
   wypieku i rysowania mgły co klatkę jest 4× tańsza */
var FOG_TS=(typeof PERF_MOBILE!=='undefined'&&PERF_MOBILE)?12:24;
var _fogSmall=null,_fogSmallCtx=null,_fogImg=null,_fogClassPrev=null,_fogDirtyBox=null;
function fogWritePixel(x,y){
  var i=fogIdx(x,y), o=i*4, h=hash(x*3.1,y*7.7), d=_fogImg.data;
  _fogClassPrev[i]=fogVisibleArr[i]?0:(fogExploredArr[i]?1:2);
  if(fogVisibleArr[i]){ d[o]=0; d[o+1]=0; d[o+2]=0; d[o+3]=0; }
  else if(fogExploredArr[i]){
    /* pamięć terenu: grunt i drogi widać spod przyciemnienia, ale
       różnica wobec jasnego zasięgu wzroku ma być oczywista na
       telefonie — wcześniej alfa 92 zlewała pamięć z widokiem
       i mgła wyglądała na zgubioną */
    d[o]=22+h*9; d[o+1]=16+h*7; d[o+2]=30+h*10; d[o+3]=158;
  } else {
    /* nieodkryte: alfa 255 nadal kryje teren i wrogów w całości,
       ale kolor to ciepły popiół z dryfami i rzadkimi iskrami
       żaropyłu, nie czysta czerń — na pionowym telefonie dolna
       trzecia część kadru i widok całej mapy tonęły w czarnym
       prostokącie, choć pod mgłą jest dolina z tła. Wzór liczy
       się tylko przy wypieku (hash + pasma dryfu), co klatkę
       rysuje się ta sama warstwa co dotąd. */
    var drift=0.5+0.5*Math.sin(x*0.31+y*0.19+1.7);
    var ember=hash(x*5.3+9.1,y*3.7+4.2)>0.945?1:0;
    d[o]=24+h*13+drift*9+ember*46;
    d[o+1]=16+h*8+drift*5+ember*20;
    d[o+2]=19+h*9+drift*4;
    d[o+3]=255;
  }
}
function bakeFogCanvas(){
  if(!fogCanvasDirty&&!_fogDirtyBox) return;
  var bakeStart=performance.now();
  var full=fogCanvasDirty||!fogCanvas||!_fogClassPrev;
  fogCanvasDirty=false;
  /* mała mapa 1 px/kafel, powiększona z wygładzaniem = miękkie
     krawędzie mgły bez gradientów co klatkę; bufory reużywane,
     bez alokacji canvasu i ImageData przy każdym wypieku */
  if(!_fogSmall){
    _fogSmall=document.createElement('canvas');
    _fogSmall.width=GW; _fogSmall.height=GH;
    _fogSmallCtx=_fogSmall.getContext('2d');
    _fogImg=_fogSmallCtx.createImageData(GW,GH);
    _fogClassPrev=new Uint8Array(GW*GH).fill(255);
  }
  var W=(GW+2)*FOG_TS, H=(GH+2)*FOG_TS;
  if(!fogCanvas){ fogCanvas=document.createElement('canvas'); fogCanvas.width=W; fogCanvas.height=H; }
  var g=fogCanvas.getContext('2d');
  /* obszar do przerysowania w pikselach warstwy: cały przy pełnym
     wypieku, a przy przyrostowym tylko zmienione kafle z marginesem
     2 kafli na wygładzanie. Rysujemy ten sam obraz co przy pełnym
     wypieku, ale przycięty clipem — filtrowanie identyczne,
     rasteryzacja tylko zmienionego prostokąta. */
  var dx0=0,dy0=0,dx1=W,dy1=H;
  if(full){
    for(var y=0;y<GH;y++) for(var x=0;x<GW;x++) fogWritePixel(x,y);
    _fogSmallCtx.putImageData(_fogImg,0,0);
  } else {
    var bx0=Math.max(0,_fogDirtyBox.x0-2), by0=Math.max(0,_fogDirtyBox.y0-2);
    var bx1=Math.min(GW-1,_fogDirtyBox.x1+2), by1=Math.min(GH-1,_fogDirtyBox.y1+2);
    for(var yy=by0;yy<=by1;yy++) for(var xx=bx0;xx<=bx1;xx++) fogWritePixel(xx,yy);
    _fogSmallCtx.putImageData(_fogImg,0,0,bx0,by0,bx1-bx0+1,by1-by0+1);
    dx0=Math.max(0,FOG_TS*0.5+bx0*FOG_TS-FOG_TS);
    dy0=Math.max(0,FOG_TS*0.5+by0*FOG_TS-FOG_TS);
    dx1=Math.min(W,FOG_TS*0.5+(bx1+1)*FOG_TS+FOG_TS);
    dy1=Math.min(H,FOG_TS*0.5+(by1+1)*FOG_TS+FOG_TS);
  }
  _fogDirtyBox=null;
  g.save();
  g.beginPath(); g.rect(dx0,dy0,dx1-dx0,dy1-dy0); g.clip();
  g.clearRect(dx0,dy0,dx1-dx0,dy1-dy0);
  g.imageSmoothingEnabled=true;
  g.drawImage(_fogSmall,FOG_TS*0.5,FOG_TS*0.5,GW*FOG_TS,GH*FOG_TS);
  /* brzegi planszy: mgła gaśnie ku horyzontowi zamiast ostrego
     prostokąta; gradienty w pełnych współrzędnych, wypełnienie
     tylko przerysowywanego prostokąta */
  g.globalCompositeOperation='destination-out';
  var edge=FOG_TS*0.5, grad;
  grad=g.createLinearGradient(0,0,0,edge);
  grad.addColorStop(0,'rgba(0,0,0,1)'); grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad; g.fillRect(dx0,dy0,dx1-dx0,Math.min(dy1,edge)-dy0>0?Math.min(dy1,edge)-dy0:0);
  grad=g.createLinearGradient(0,H,0,H-edge);
  grad.addColorStop(0,'rgba(0,0,0,1)'); grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad; g.fillRect(dx0,Math.max(dy0,H-edge),dx1-dx0,dy1-Math.max(dy0,H-edge)>0?dy1-Math.max(dy0,H-edge):0);
  grad=g.createLinearGradient(0,0,edge,0);
  grad.addColorStop(0,'rgba(0,0,0,1)'); grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad; g.fillRect(dx0,dy0,Math.min(dx1,edge)-dx0>0?Math.min(dx1,edge)-dx0:0,dy1-dy0);
  grad=g.createLinearGradient(W,0,W-edge,0);
  grad.addColorStop(0,'rgba(0,0,0,1)'); grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=grad; g.fillRect(Math.max(dx0,W-edge),dy0,dx1-Math.max(dx0,W-edge)>0?dx1-Math.max(dx0,W-edge):0,dy1-dy0);
  g.globalCompositeOperation='source-over';
  g.restore();
  if(typeof PERF_STATS!=='undefined'){
    PERF_STATS.fogBakes++;
    var ms=performance.now()-bakeStart;
    PERF_STATS.fogMs=PERF_STATS.fogMs?PERF_STATS.fogMs*0.85+ms*0.15:ms;
  }
}
function drawFog(){
  updateFog(false);
  if(fogCanvas&&(!fogCanvas.width||!fogCanvas.height)){ fogCanvas=null; fogCanvasDirty=true; }
  if(!fogCanvas) bakeFogCanvas();
  if(!fogCanvas||!fogCanvas.width) return;
  /* ta sama transformacja afiniczna co malowany grunt: mgła obraca
     się z planszą i trzyma się kafli przy obrocie kamery */
  var p0=iso(-1,-1), px=iso(0,-1), py=iso(-1,0);
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.transform((px[0]-p0[0])/FOG_TS,(px[1]-p0[1])/FOG_TS,
                (py[0]-p0[0])/FOG_TS,(py[1]-p0[1])/FOG_TS,p0[0],p0[1]);
  /* tylko wycinek warstwy w kadrze (z marginesem kafla na miękką
     krawędź): przy zbliżeniu na osadę cała warstwa mgły to kilka
     razy większy prostokąt niż ekran telefonu, a GPU i tak
     rasteryzuje go co klatkę */
  var fsx=clamp((_viewMinX+0.2)*FOG_TS,0,fogCanvas.width);
  var fsy=clamp((_viewMinY+0.2)*FOG_TS,0,fogCanvas.height);
  var fsx2=clamp((_viewMaxX+1.8)*FOG_TS,0,fogCanvas.width);
  var fsy2=clamp((_viewMaxY+1.8)*FOG_TS,0,fogCanvas.height);
  if(fsx2>fsx&&fsy2>fsy)
    ctx.drawImage(fogCanvas,fsx,fsy,fsx2-fsx,fsy2-fsy,fsx,fsy,fsx2-fsx,fsy2-fsy);
  ctx.restore();
}
/* zapis: odkryta ziemia jako ciąg znaków 0/1 (1,6 kB) */
function serializeFog(){
  if(!fogExploredArr) return '';
  var out='';
  for(var i=0;i<fogExploredArr.length;i++) out+=fogExploredArr[i]?'1':'0';
  return out;
}
function restoreFog(str){
  if(!str||str.length!==GW*GH) return false;
  fogExploredArr=new Uint8Array(GW*GH);
  fogVisibleArr=new Uint8Array(GW*GH);
  _fogVisNext=new Uint8Array(GW*GH);
  for(var i=0;i<str.length;i++) fogExploredArr[i]=str.charAt(i)==='1'?1:0;
  fogCanvasDirty=true; _fogSuppressLog=true;
  updateFog(true);
  _fogSuppressLog=false;
  /* kamienie milowe odkrycia nie wracają po wczytaniu zapisu */
  var tiers=[35,55,75,90];
  fogMilestone=0;
  while(fogMilestone<tiers.length&&fogExploredPct()>=tiers[fogMilestone]) fogMilestone++;
  return true;
}
function deriveFogFromState(){
  /* zapis sprzed mgły wojny: znana jest ziemia wokół osady, dróg
     i ludzi, reszta większej planszy czeka na zwiad */
  resetFog();
  if(S&&S.roads) fogRoadTiles().forEach(function(p){
    fogStamp(fogExploredArr,p[0],p[1],3.0,1);
  });
  if(S) S.buildings.forEach(function(b){
    fogStamp(fogExploredArr,b.x+0.5,b.y+0.5,fogBuildingSight(b)+2,1);
  });
  fogCanvasDirty=true;
  _fogSuppressLog=true; updateFog(true); _fogSuppressLog=false;
}
