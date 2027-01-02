/* Żaropył — moduł JS 9/22: 09-units.js
   ruch jednostek, tragarze i przydział zadań, budowniczy.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- ruch jednostki po ścieżce ----------
   Fizyka postaci jak w dobrym RTS, nie teleport między kaflami:
   - prędkość i przyspieszenie są wektorami z limitem szarpnięcia (jerk),
     osobnym napędem, hamulcem i przyczepnością boczną na zakręcie;
   - sterowanie z wyprzedzeniem (pure pursuit): postać celuje w punkt
     przed sobą na trasie, więc zakręty są łukami, a nie łamaną;
   - profil prędkości liczony z drogi hamowania do celu i do każdego
     nadchodzącego zakrętu (ostrzejszy zakręt = wolniej, wcześniej);
   - masa ładunku, opór popieliska i pragnienie zmieniają przyspieszenie,
     hamowanie, promień skrętu i długość kroku — płynnie, nie skokowo;
   - omijanie predykcyjne: postać widzi, kto wejdzie jej w drogę,
     ustępuje w prawo i zwalnia za wolniejszym zamiast go przepychać;
   - kolizja z budynkiem to koło o ścianę: ślizg wzdłuż muru bez
     zaczepiania o narożniki;
   - krok ma fazę z przebytej drogi: postawienie stopy = kurz i dźwięk,
     lot kroku = uniesienie tułowia, stopy zostają na ziemi. */
function cargoMass(u){
  /* bez obiektu-słownika na każde wywołanie: followPath i separacja
     ciał wołają to dla każdego ludzika co tick symulacji */
  if(u.cargo){
    if(u.cargo==='stone') return 1.45;
    if(u.cargo==='water') return 1.38;
    if(u.cargo==='spice') return 1.28;
    if(u.cargo==='raw') return 1.24;
    if(u.cargo==='food') return 1.18;
    if(u.cargo==='grain') return 1.10;
    return 1.20;
  }
  if(u.loot) return 1.22;
  return 1;
}
function initMotion(u){
  if(u.vx!=null) return;
  u.vx=0; u.vy=0; u.ax=0; u.ay=0;
  u.heading=(u.dir<0?Math.PI:0); u.lean=0; u.leanV=0; u.tilt=0; u.tiltV=0;
  u.speedCur=0; u.animMove=0; u.air=0; u.face=u.dir||1;
  u.lane=(hash(u.x*3.1+((u.name||'').length*1.7),u.y*7.7)-0.5)*0.28;
  u.gait=u.bob||0; u.footIdx=Math.floor(u.gait/Math.PI); u.footSide=1;
  u.stepLen=0.47+hash((u.name||'x').length*2.3,(u.name||'x').charCodeAt(0)||7)*0.10;
  u.surfMul=1; u.grip=1; u.thirstMul=1;
  u.cargoSway=0; u.cargoSwayV=0; u.landT=0;
  u.facing=u.heading; u.faceVel=0;      /* tułów obraca się z bezwładnością, nie skacze za prędkością */
  u.elev=isSand(Math.round(u.x),Math.round(u.y))?1:0; /* popielisko leży niżej niż płaskowyż */
  u.bobZ=0; u.bobZV=0;                  /* sprężyna ciężaru ciała po postawieniu stopy */
  u.onRockPrev=isRock(Math.round(u.x),Math.round(u.y));
}
function springTo(u,key,vkey,target,stiff,damp,dt){
  var v=(u[vkey]||0)+((target-(u[key]||0))*stiff-(u[vkey]||0)*damp)*dt;
  u[vkey]=v; u[key]=(u[key]||0)+v*dt;
}
var _gaitExpDt=-1,_gaitExp=1; /* exp(-dt*9) cache'owane na dt: ta sama wartość co do bitu */
function advanceGait(u,dt,travel,onSand){
  if(u.vx==null) initMotion(u);
  var speed=travel/Math.max(dt,0.001);
  var fleeing=(u.phase==='flee'||u.state==='flee');
  var stepLen=u.stepLen*(u.cargo?0.87:1)*(onSand?0.90:1)*(fleeing?1.12:1);
  if(travel>0.0001) u.gait+=travel/stepLen*Math.PI;
  /* obrót tułowia: sprężyna kątowa z limitem prędkości skrętu zależnym
     od masy i przyczepności — z ładunkiem na popielisku zawrót trwa,
     na drodze bez ładunku postać obraca się żwawo */
  if(u.facing==null){ u.facing=u.heading||0; u.faceVel=0; }
  var dFace=(u.heading||0)-u.facing;
  while(dFace>Math.PI)dFace-=Math.PI*2;
  while(dFace<-Math.PI)dFace+=Math.PI*2;
  var mass=cargoMass(u); /* raz na wywołanie: ładunek nie zmienia się w trakcie kroku */
  var turnRate=(onSand?4.6:6.4)/Math.sqrt(mass)*(speed>0.15?1:0.55);
  var dFace26=dFace*26, tr3=turnRate*3;
  u.faceVel+=(dFace26<-tr3?-tr3:(dFace26>tr3?tr3:dFace26))*dt;
  if(dt!==_gaitExpDt){ _gaitExpDt=dt; _gaitExp=Math.exp(-dt*9); }
  u.faceVel*=_gaitExp;
  u.facing+=clamp(u.faceVel,-turnRate,turnRate)*dt;
  /* wysokość terenu: zejście z płaskowyżu na popielisko opada płynnie,
     wspinaczka z powrotem wolniej — ciało czuje różnicę poziomów */
  var elevTarget=onSand?1:0;
  u.elev=(u.elev||0)+(elevTarget-(u.elev||0))*Math.min(1,dt*(elevTarget>(u.elev||0)?5.5:3.2));
  var idx=Math.floor(u.gait/Math.PI);
  if(idx!==u.footIdx){
    u.footIdx=idx; u.footSide*=-1;
    /* impuls ciężaru przy kontakcie stopy: sprężyna tułowia ugina się
       proporcjonalnie do prędkości i masy ładunku */
    var sp22=speed/2.2;
    u.bobZV=(u.bobZV||0)-(sp22<0?0:(sp22>1?1:sp22))*(0.55+mass*0.35);
    if(speed>0.72){
      /* kurz i dźwięk dokładnie przy postawieniu stopy, na przemian
         lewa/prawa, lekko za osią ciała — nie spod środka sylwetki */
      var hx=Math.cos(u.heading), hy=Math.sin(u.heading);
      var fx=u.x+hx*0.05-hy*u.footSide*0.10;
      var fy=u.y+hy*0.05+hx*u.footSide*0.10;
      if(Math.random()<(onSand?0.80:0.34))
        puff(fx,fy,1,onSand?'rgba(222,192,150,0.65)':'rgba(198,168,128,0.5)',0.20);
      var sp26=speed/2.6;
      sfx(onSand?'stepSand':'stepStone',fx,fy,
        (sp26<0.32?0.32:(sp26>1?1:sp26))*(u.cargo?1.18:0.9));
    }
  }
  /* sprężyna ciężaru: ugięcie i odbicie tułowia między krokami */
  u.bobZV=((u.bobZV||0)+(-(u.bobZ||0)*120-(u.bobZV||0)*13)*dt);
  var bobZNew=(u.bobZ||0)+u.bobZV*dt;
  u.bobZ=bobZNew<-0.09?-0.09:(bobZNew>0.05?0.05:bobZNew);
  var sp155=speed/1.55;
  u.air=Math.abs(Math.sin(u.gait))*(sp155<0?0:(sp155>1?1:sp155));
  var sp130=speed/1.30;
  var moveTarget=sp130<0?0:(sp130>1?1:sp130);
  u.animMove+=(moveTarget-u.animMove)*Math.min(1,dt*(moveTarget>u.animMove?7.5:5));
  /* obrót sylwetki przez profil, nie lustrzany przeskok */
  u.face+=((u.dir||1)-u.face)*Math.min(1,dt*8.5);
  if(Math.abs(u.face)<0.16) u.face=u.face<0?-0.16:0.16;
  if(u.landT>0) u.landT=Math.max(0,u.landT-dt);
}
/* siatka kolizji budynków: resolveBuildingCollision była najgorętszą
   funkcją symulacji późnej gry (36% CPU w profilu harnessu), bo każdy
   ludzik co tick skanował wszystkie budynki. Budynki stoją w miejscu,
   więc raz na zmianę listy (_bldVersion / długość / nowa gra) wkładamy
   je do komórek 4×4 pola, poszerzonych o zasięg wypchnięcia: ludzik
   sprawdza tylko swoją komórkę. Lista komórki zachowuje kolejność
   S.buildings, a poszerzenie o 2,5 pola pokrywa przesunięcie ciała
   po wypchnięciu z sąsiedniego budynku (maks. ~1,23 pola), więc
   wynik jest identyczny jak przy pełnym skanie — harness porównawczy
   (losowe osady, ludziki w bryłach i na krawędziach) daje różnicę 0.
   Poza siatką (rzadkie pozycje za mapą) wraca pełny skan. */
/* Stan siatki w domknięciu, nie w zmiennych globalnych (pages24):
   collisionCandidates wołane jest dla każdego ludzika co tick
   (followPath/settleUnit + separacja ciał) i w profilu harnessu
   po pages22 nadal miało ~10-11% self-time, choć sama robota to
   jeden odczyt komórki — reszta to kilkanaście odczytów zmiennych
   globalnych (_coll*, GW/GH, S.buildings, _bldVersion) na wywołanie.
   Ten sam zabieg co cache inTerritory w pages22. Siatka, zakresy
   komórek i kolejność kandydatów bez zmian, więc wynik identyczny
   co do bitu; globalne zostają tylko S, GW, GH i _bldVersion,
   czytane raz na wywołanie do zmiennych lokalnych. */
var collisionCandidates=(function(){
  var grid=null, gridFor=null, gridVer=-1, gridLen=-1,
      gridGW=0, gridGH=0, gridCols=0;
  return function collisionCandidates(u){
    var blds=S.buildings, gw=GW, gh=GH;
    if(u.x<-8||u.y<-8||u.x>=gw+8||u.y>=gh+8)
      return blds;
    if(!grid||gridFor!==blds||gridVer!==_bldVersion||
       gridLen!==blds.length||gridGW!==gw||gridGH!==gh){
      var cols=Math.ceil((gw+16)*0.25);
      var rows=Math.ceil((gh+16)*0.25);
      grid=new Array(cols*rows); gridCols=cols;
      gridFor=blds; gridVer=_bldVersion;
      gridLen=blds.length; gridGW=gw; gridGH=gh;
      for(var i=0;i<blds.length;i++){
        var b=blds[i];
        var x0=Math.max(0,Math.floor((b.x-3.23+8)*0.25));
        var x1=Math.min(cols-1,Math.floor((b.x+4.23+8)*0.25));
        var y0=Math.max(0,Math.floor((b.y-3.23+8)*0.25));
        var y1=Math.min(rows-1,Math.floor((b.y+4.23+8)*0.25));
        for(var cy=y0;cy<=y1;cy++) for(var cx=x0;cx<=x1;cx++){
          var idx=cy*cols+cx;
          if(!grid[idx]) grid[idx]=[];
          grid[idx].push(b);
        }
      }
    }
    var gx=Math.floor((u.x+8)*0.25);
    var gy=Math.floor((u.y+8)*0.25);
    return grid[gy*gridCols+gx]||null;
  };
})();
function resolveBuildingCollision(u){
  if(!S||!S.buildings) return;
  var r=0.23;
  var cand=collisionCandidates(u);
  if(!cand) return;
  for(var i=0;i<cand.length;i++){
    var b=cand[i];
    if(u.x<=b.x-0.73||u.x>=b.x+1.73||u.y<=b.y-0.73||u.y>=b.y+1.73)
      continue;
    var minX=b.x-0.5, maxX=b.x+1.5, minY=b.y-0.5, maxY=b.y+1.5;
    var cx=u.x<minX?minX:(u.x>maxX?maxX:u.x);
    var cy=u.y<minY?minY:(u.y>maxY?maxY:u.y);
    var dx=u.x-cx, dy=u.y-cy, d2=dx*dx+dy*dy;
    if(d2>=r*r) continue;
    if(d2>0.000001){
      var d=Math.sqrt(d2), nx=dx/d, ny=dy/d;
      u.x=cx+nx*r; u.y=cy+ny*r;
      var vn=(u.vx||0)*nx+(u.vy||0)*ny;
      if(vn<0){
        u.vx-=vn*nx; u.vy-=vn*ny; /* ślizg wzdłuż muru */
        /* tarcie o ścianę: składowa styczna gaśnie, ciało dostaje
           szarpnięcie w bok i ładunek się kołysze — mur czuć w ruchu */
        var vt=(u.vx||0)*(-ny)+(u.vy||0)*nx;
        var fric=clamp(-vn*0.22,0,0.30);
        u.vx-=(-ny)*vt*fric; u.vy-=nx*vt*fric;
        u.leanV=(u.leanV||0)+clamp(vn*1.4,-0.9,0.9);
        u.cargoSwayV=(u.cargoSwayV||0)+clamp(-vn*0.8,-0.6,0.6);
        if(-vn>0.85&&typeof puff==='function'&&Math.random()<0.5)
          puff(u.x,u.y,1,'rgba(216,186,146,0.55)',0.3);
        var slide=((u.lane||0)>=0?1:-1)*0.16;
        u.vx+=-ny*slide; u.vy+=nx*slide; /* narożnik nie więzi postaci */
      }
    } else {
      /* środek wewnątrz bryły (np. budynek postawiony na postaci):
         wypchnięcie najkrótszą drogą */
      var pushL=u.x-minX, pushR=maxX-u.x, pushU=u.y-minY, pushD=maxY-u.y;
      var m=Math.min(pushL,pushR,pushU,pushD);
      if(m===pushL){ u.x=minX-r; if(u.vx>0)u.vx=0; }
      else if(m===pushR){ u.x=maxX+r; if(u.vx<0)u.vx=0; }
      else if(m===pushU){ u.y=minY-r; if(u.vy>0)u.vy=0; }
      else { u.y=maxY+r; if(u.vy<0)u.vy=0; }
    }
  }
}
function settleUnit(u,dt){
  /* postać bez trasy dalej ma ciało: wytraca prędkość tarciem,
     dokańcza krok i prostuje sylwetkę zamiast zamarzać w pół ruchu */
  initMotion(u);
  var onSand=isSand(Math.round(u.x),Math.round(u.y));
  u.grip+=((onSand?0.58:1)-u.grip)*Math.min(1,dt*5);
  u.surfMul+=((onSand?0.62:1)-u.surfMul)*Math.min(1,dt*5);
  var fr=Math.exp(-dt*(onSand?8.6:6.4)/Math.sqrt(cargoMass(u)));
  u.vx*=fr; u.vy*=fr; u.ax*=fr; u.ay*=fr;
  if(Math.abs(u.vx)<0.025)u.vx=0;
  if(Math.abs(u.vy)<0.025)u.vy=0;
  var ox=u.x, oy=u.y;
  u.x+=u.vx*dt; u.y+=u.vy*dt;
  resolveBuildingCollision(u);
  u.speedCur=Math.sqrt(u.vx*u.vx+u.vy*u.vy);
  if(u.speedCur>0.10){
    u.heading=Math.atan2(u.vy,u.vx);
    var sd=u.vx-u.vy;
    if(sd>0.16)u.dir=1; else if(sd<-0.16)u.dir=-1;
  }
  springTo(u,'lean','leanV',0,42,11,dt);
  springTo(u,'tilt','tiltV',u.speedCur*0.012,42,11,dt);
  springTo(u,'cargoSway','cargoSwayV',0,30,7.5,dt);
  advanceGait(u,dt,dist(ox,oy,u.x,u.y),onSand);
  return true;
}
/* Indeks przestrzenny ludzików (pages39): omijanie w followPath
   skanowało wszystkich ludzi dla każdego ludzika co tick
   (117×117 sprawdzeń w późnej osadzie, ~0,43 z 0,59 ms/tick
   samego followPath w harnessie).
   Siatka komórek 1,6 pola buduje się raz na tick symulacji
   (klucz: S.tick + tożsamości i długości grup; spawn/śmierć/
   powrót z wyprawy w trakcie ticku wymusza przebudowę) i zwraca
   tylko sąsiadów z promienia zapytania poszerzonego o zapas na
   dryf pozycji w obrębie ticku (ruch ≤0,06 pola): kandydaci
   nadmiarowi odpadają na tych samych
   dokładnych sprawdzeniach co dawniej, a kolejność przetwarzania
   odtwarza sortowanie po dawnym porządku grup, więc wynik jest
   identyczny co do bitu (digest harnessu 600 ticków, też w gęstym
   tłumie 3×3). Małe osady (<28 ludzi) idą dawnym skanem wprost —
   siatka nie ma tam czego oszczędzać. Sprite'y bez zmian. */
var _ugTick=-1,_ugP=null,_ugS=null,_ugR=null,_ugB=null;
var _ugPL=-1,_ugSL=-1,_ugRL=-1;
var _ugUnits=[],_ugCand=[],_avoidList=[];
var _numCmp=function(a,b){ return a-b; };
var _ugBuckets=null,_ugUsed=[],_ugCols=0,_ugRows=0,_ugGW=0,_ugGH=0;
function unitGridEnsure(){
  var p=S.porters,s=S.soldiers,r=S.raiders,b=S.builder||null;
  var tick=(S.tick|0);
  if(_ugBuckets&&_ugTick===tick&&_ugP===p&&_ugS===s&&_ugR===r&&_ugB===b&&
     _ugPL===p.length&&_ugSL===s.length&&_ugRL===r.length)
    return _ugUnits.length;
  _ugTick=tick; _ugP=p; _ugS=s; _ugR=r; _ugB=b;
  _ugPL=p.length; _ugSL=s.length; _ugRL=r.length;
  if(!_ugBuckets||_ugGW!==GW||_ugGH!==GH){
    _ugGW=GW; _ugGH=GH;
    _ugCols=Math.ceil((GW+16)/1.6); _ugRows=Math.ceil((GH+16)/1.6);
    _ugBuckets=new Array(_ugCols*_ugRows);
    _ugUsed.length=0;
  }
  for(var ui=0;ui<_ugUsed.length;ui++) _ugBuckets[_ugUsed[ui]].length=0;
  _ugUsed.length=0;
  var units=_ugUnits;
  units.length=0;
  /* porządek omijania: tragarze, wojsko, banici, budowniczy */
  var i;
  for(i=0;i<p.length;i++) units.push(p[i]);
  for(i=0;i<s.length;i++) units.push(s[i]);
  for(i=0;i<r.length;i++) units.push(r[i]);
  if(b) units.push(b);
  for(i=0;i<units.length;i++){
    var u=units[i];
    var cx=Math.floor((u.x+8)/1.6); if(cx<0)cx=0; else if(cx>=_ugCols)cx=_ugCols-1;
    var cy=Math.floor((u.y+8)/1.6); if(cy<0)cy=0; else if(cy>=_ugRows)cy=_ugRows-1;
    var idx=cy*_ugCols+cx, bucket=_ugBuckets[idx];
    if(!bucket){ bucket=[]; _ugBuckets[idx]=bucket; }
    if(bucket.length===0) _ugUsed.push(idx);
    bucket.push(i);
  }
  return units.length;
}
function unitGridQuery(x,y,radius){
  var cand=_ugCand; cand.length=0;
  var cx0=Math.floor((x-radius+8)/1.6); if(cx0<0)cx0=0; else if(cx0>=_ugCols)cx0=_ugCols-1;
  var cx1=Math.floor((x+radius+8)/1.6); if(cx1<0)cx1=0; else if(cx1>=_ugCols)cx1=_ugCols-1;
  var cy0=Math.floor((y-radius+8)/1.6); if(cy0<0)cy0=0; else if(cy0>=_ugRows)cy0=_ugRows-1;
  var cy1=Math.floor((y+radius+8)/1.6); if(cy1<0)cy1=0; else if(cy1>=_ugRows)cy1=_ugRows-1;
  for(var cy=cy0;cy<=cy1;cy++) for(var cx=cx0;cx<=cx1;cx++){
    var bucket=_ugBuckets[cy*_ugCols+cx];
    if(bucket) for(var i=0;i<bucket.length;i++) cand.push(bucket[i]);
  }
  return cand;
}
var _fpPts=new Float64Array(256), _fpSeg=new Float64Array(128);
function followPath(u,dt,speed){
  initMotion(u);
  if(!u.path||!u.path.length) return settleUnit(u,dt);
  /* zaliczanie punktów pośrednich: bliskość albo minięcie płaszczyzny
     zakrętu — bez orbitowania wokół środka kafla */
  while(u.path.length>1){
    var wp0=u.path[0], wp1=u.path[1];
    var wpDx=u.x-wp0[0], wpDy=u.y-wp0[1];
    var d0=Math.sqrt(wpDx*wpDx+wpDy*wpDy);
    var passedPlane=wpDx*(wp1[0]-wp0[0])+wpDy*(wp1[1]-wp0[1])>0;
    if(d0<0.26||(passedPlane&&d0<0.55)) u.path.shift(); else break;
  }
  var onSand=isSand(Math.round(u.x),Math.round(u.y));
  var mass=cargoMass(u), sqrtMass=Math.sqrt(mass);
  u.grip+=((onSand?0.58:1)-u.grip)*Math.min(1,dt*5);
  u.surfMul+=((onSand?0.62:1)-u.surfMul)*Math.min(1,dt*5);
  u.thirstMul+=(((S&&S.water<=0)?0.62:1)-u.thirstMul)*Math.min(1,dt*2.5);
  var liftMul=1;
  if(u.liftT>0){ var liftF=u.liftT/0.5;
    liftMul=0.30+0.70*(1-(liftF<0?0:(liftF>1?1:liftF))); }
  var vmax=speed*u.surfMul*u.thirstMul*liftMul*(1-(mass-1)*0.30);
  var accel=(onSand?2.45:4.05)/sqrtMass;
  var brake=accel*(onSand?1.45:1.82);
  var latAccel=(onSand?3.1:5.3)/sqrtMass;
  var curSpeed=Math.sqrt(u.vx*u.vx+u.vy*u.vy);
  /* geometria trasy z osobistym pasem ruchu; cel końcowy bez
     przesunięcia. Punkty i długości segmentów w reużywanych
     buforach: dawniej każdy ludzik co tick alokował tablicę punktów
     i [x,y] na każdy waypoint trasy — przy 24 tragarzach dziesiątki
     tysięcy alokacji na sekundę symulacji i praca dla GC telefonu.
     Matematyka identyczna, followPath nie jest rekurencyjne. */
  var nPts=u.path.length;
  if(nPts>_fpSeg.length){
    _fpSeg=new Float64Array(nPts*2); _fpPts=new Float64Array(nPts*4);
  }
  /* profil hamowania uwzględnia czas narastania hamulca (jerk),
     inaczej postać dojeżdża do celu z pełną prędkością */
  var brakeProfile=brake*0.24;
  /* geometrię liczymy tylko do punktu, za którym dalsze punkty trasy
     nie mają już wpływu na ten tick: profil zakrętów patrzy 2,6 pola
     w przód, punkt sterowania ≤0,8, a hamowanie do celu przestaje
     ograniczać prędkość, gdy vStop(remaining)≥vmax — powyżej tego
     progu (z zapasem 0,25 pola) min(vmax,vStop)=vmax niezależnie od
     dokładnej reszty trasy, need=look i remaining<0,17 jest fałszem
     tak samo jak przy pełnej trasie. Długie trasy tragarzy (20+ pól)
     kosztowały geometrię wszystkich punktów co tick każdego ludzika;
     wynik co do bitu jak przy pełnym liczeniu (harness porównawczy). */
  var remNeed=2.6;
  if(vmax>0.10){
    var remStop=(vmax-0.10)*(vmax-0.10)/(2*brakeProfile)+0.045+0.25;
    if(remStop>remNeed) remNeed=remStop;
  }
  var remaining=0, prevX=u.x, prevY=u.y, nCalc=nPts;
  for(var i=0;i<nPts;i++){
    var raw=u.path[i], px=raw[0], py=raw[1];
    if(i<nPts-1){
      var sdx=raw[0]-prevX, sdy=raw[1]-prevY, sl=Math.sqrt(sdx*sdx+sdy*sdy)||1;
      px+=(-sdy/sl)*u.lane; py+=(sdx/sl)*u.lane;
    }
    var segDx=px-prevX, segDy=py-prevY;
    var seg=Math.sqrt(segDx*segDx+segDy*segDy);
    _fpPts[i*2]=px; _fpPts[i*2+1]=py; _fpSeg[i]=seg; remaining+=seg;
    prevX=px; prevY=py;
    if(i<nPts-1&&remaining>remNeed){ nCalc=i+1; break; }
  }
  /* profil prędkości: hamowanie do celu i do nadchodzących zakrętów */
  var targetSpeed=vmax;
  var vStop=Math.sqrt(2*brakeProfile*Math.max(0,remaining-0.045))+(remaining>0.24?0.10:0);
  targetSpeed=Math.min(targetSpeed,vStop);
  var distToVertex=0;
  for(var vi=0;vi<nCalc-1;vi++){
    distToVertex+=_fpSeg[vi];
    if(distToVertex>2.6) break;
    var ax0=vi===0?u.x:_fpPts[(vi-1)*2], ay0=vi===0?u.y:_fpPts[(vi-1)*2+1];
    var inX=_fpPts[vi*2]-ax0, inY=_fpPts[vi*2+1]-ay0;
    var outX=_fpPts[(vi+1)*2]-_fpPts[vi*2], outY=_fpPts[(vi+1)*2+1]-_fpPts[vi*2+1];
    var turn=Math.abs(Math.atan2(outY,outX)-Math.atan2(inY,inX));
    if(turn>Math.PI) turn=Math.PI*2-turn;
    if(turn<0.35) continue;
    var turnF=1-turn/Math.PI*0.64;
    var vTurn=vmax*(turnF<0.34?0.34:(turnF>1?1:turnF));
    vTurn=Math.min(vTurn,Math.sqrt(latAccel*0.78/Math.max(0.35,turn)));
    var allowed=Math.sqrt(vTurn*vTurn+2*brakeProfile*Math.max(0,distToVertex-0.10));
    targetSpeed=Math.min(targetSpeed,allowed);
  }
  /* punkt sterowania przed postacią na trasie (pure pursuit) */
  var lookRaw=0.40+curSpeed*0.17;
  var look=(lookRaw<0.44?0.44:(lookRaw>0.80?0.80:lookRaw))*(u.cargo?0.90:1)*(onSand?0.90:1);
  var lastRaw=u.path[nPts-1];
  var carrotX=lastRaw[0], carrotY=lastRaw[1];
  var need=Math.min(look,remaining);
  var cx0=u.x, cy0=u.y;
  for(var ci=0;ci<nCalc;ci++){
    if(need<=_fpSeg[ci]||ci===nCalc-1){
      var fRaw=_fpSeg[ci]>0.0001?need/_fpSeg[ci]:0;
      var f=fRaw<0?0:(fRaw>1?1:fRaw);
      carrotX=cx0+(_fpPts[ci*2]-cx0)*f;
      carrotY=cy0+(_fpPts[ci*2+1]-cy0)*f;
      break;
    }
    need-=_fpSeg[ci]; cx0=_fpPts[ci*2]; cy0=_fpPts[ci*2+1];
  }
  var tdx=carrotX-u.x, tdy=carrotY-u.y;
  var td=Math.sqrt(tdx*tdx+tdy*tdy)||0.001;
  var dirX=tdx/td, dirY=tdy/td;
  /* omijanie predykcyjne i jazda za wolniejszym; grupy w tej samej
     kolejności co dawniej (tragarze, wojsko, banici, budowniczy).
     Późna osada bierze sąsiadów z indeksu przestrzennego (promień
     1,21 + 0,30 zapasu na dryf w ticku), mała skanuje wprost;
     lista kandydatów jest ta sama i w tej samej kolejności. */
  var avoidX=0, avoidY=0;
  var ux=u.x, uy=u.y, uvx=u.vx, uvy=u.vy; /* ciało nie rusza się w tej pętli */
  var others=_avoidList; others.length=0;
  if(S&&S.porters.length+S.soldiers.length+S.raiders.length+(S.builder?1:0)>=28){
    unitGridEnsure();
    var cand=unitGridQuery(ux,uy,1.51);
    cand.sort(_numCmp);
    for(var ci2=0;ci2<cand.length;ci2++) others.push(_ugUnits[cand[ci2]]);
  } else if(S){
    for(var gi=0;gi<3;gi++){
      var grp=gi===0?S.porters:gi===1?S.soldiers:S.raiders;
      for(var oi2=0;oi2<grp.length;oi2++) others.push(grp[oi2]);
    }
    if(S.builder) others.push(S.builder);
  }
  for(var oi=0;oi<others.length;oi++){
    var o=others[oi]; if(o===u) continue;
    var rx=o.x-ux, ry=o.y-uy;
    if(rx>1.21||rx<-1.21||ry>1.21||ry<-1.21) continue; /* na pewno rd²>1,44 jak dawniej */
    var rd2=rx*rx+ry*ry;
    if(rd2>1.44) continue;
    var rd=Math.sqrt(rd2)||0.001;
    var rvx=(o.vx||0)-uvx, rvy=(o.vy||0)-uvy;
    var tcaRaw=-(rx*rvx+ry*rvy)/Math.max(0.04,rvx*rvx+rvy*rvy);
    var tca=tcaRaw<0?0:(tcaRaw>0.55?0.55:tcaRaw);
    var cpx=rx+rvx*tca, cpy=ry+rvy*tca;
    var cd=Math.sqrt(cpx*cpx+cpy*cpy);
    if(cd<0.54&&rd<1.2){
      /* ustąp w prawo względem własnego kierunku, mocniej im bliżej zderzenia */
      var side=(dirX*cpy-dirY*cpx)>=0?-1:1;
      var strength=(0.54-cd)/0.54*(1.15-tca*0.9);
      avoidX+=(-dirY*side)*strength*1.05;
      avoidY+=(dirX*side)*strength*1.05;
    }
    if(rd<0.50){
      avoidX-=rx/rd*(0.50-rd)*1.7;
      avoidY-=ry/rd*(0.50-rd)*1.7;
    }
    /* ktoś dokładnie przed nami: nie przepychaj, trzymaj odstęp */
    var ahead=rx*dirX+ry*dirY;
    var lateral=Math.abs(rx*(-dirY)+ry*dirX);
    if(ahead>0.05&&ahead<0.85&&lateral<0.34){
      var oSpeedAlong=(o.vx||0)*dirX+(o.vy||0)*dirY;
      var followCap=Math.max(0.32,oSpeedAlong+(ahead-0.40)*2.1);
      targetSpeed=Math.min(targetSpeed,followCap);
    }
  }
  var avoidLen=Math.sqrt(avoidX*avoidX+avoidY*avoidY);
  if(avoidLen>1.15){ avoidX*=1.15/avoidLen; avoidY*=1.15/avoidLen; }
  var desVx=dirX*targetSpeed+avoidX;
  var desVy=dirY*targetSpeed+avoidY;
  /* docelowe przyspieszenie: napęd/hamulec wzdłuż, przyczepność w poprzek */
  var dvx=desVx-u.vx, dvy=desVy-u.vy;
  var targetAx, targetAy;
  if(curSpeed>0.08){
    var fx=u.vx/curSpeed, fy=u.vy/curSpeed;
    var dvLong=dvx*fx+dvy*fy;
    var longRaw=dvLong/(dvLong<0?0.07:0.22);
    var long=longRaw<-brake?-brake:(longRaw>accel?accel:longRaw);
    var latRaw=(-dvx*fy+dvy*fx)/0.14;
    var lat=latRaw<-latAccel?-latAccel:(latRaw>latAccel?latAccel:latRaw);
    targetAx=fx*long-fy*lat; targetAy=fy*long+fx*lat;
  } else {
    targetAx=dvx/0.22; targetAy=dvy/0.22;
    var taLen=Math.sqrt(targetAx*targetAx+targetAy*targetAy);
    if(taLen>accel){ targetAx*=accel/taLen; targetAy*=accel/taLen; }
  }
  /* limit szarpnięcia: przyspieszenie narasta jak mięsień, nie jak przełącznik */
  var jerk=(onSand?14:23)/sqrtMass;
  var dax=targetAx-u.ax, day=targetAy-u.ay;
  var daLen=Math.sqrt(dax*dax+day*day), maxDa=jerk*dt;
  if(daLen>maxDa){ dax*=maxDa/daLen; day*=maxDa/daLen; }
  u.ax+=dax; u.ay+=day;
  u.vx+=u.ax*dt; u.vy+=u.ay*dt;
  var newSpeed=Math.sqrt(u.vx*u.vx+u.vy*u.vy);
  var speedCap=vmax*1.05+0.08;
  if(newSpeed>speedCap){
    var capF=speedCap/newSpeed; u.vx*=capF; u.vy*=capF; newSpeed=speedCap;
  }
  if(newSpeed>0.06) u.heading=Math.atan2(u.vy,u.vx);
  var hx=Math.cos(u.heading), hy=Math.sin(u.heading);
  var longAcc=u.ax*hx+u.ay*hy, latAcc=-u.ax*hy+u.ay*hx;
  /* sylwetka na sprężynach: pochylenie od napędu, przechył od skrętu,
     ładunek kołysze się z opóźnieniem i lekkim przesterowaniem.
     springTo rozwinięte inline (te same wzory): trzy wywołania przez
     klucze tekstowe na ludzika co tick były widocznym kosztem profilu */
  var tiltRaw=longAcc*0.034;
  var tiltTarget=(tiltRaw<-0.14?-0.14:(tiltRaw>0.18?0.18:tiltRaw))
    +newSpeed*0.014*(u.cargo?1.35:1);
  var tiltVNew=(u.tiltV||0)+((tiltTarget-(u.tilt||0))*(u.cargo?26:40)
    -(u.tiltV||0)*(u.cargo?8.5:11))*dt;
  u.tiltV=tiltVNew; u.tilt=(u.tilt||0)+tiltVNew*dt;
  var leanRaw=latAcc*0.040;
  var leanTarget=leanRaw<-0.44?-0.44:(leanRaw>0.44?0.44:leanRaw);
  var leanVNew=(u.leanV||0)+((leanTarget-(u.lean||0))*(u.cargo?24:38)
    -(u.leanV||0)*(u.cargo?8:10.5))*dt;
  u.leanV=leanVNew; u.lean=(u.lean||0)+leanVNew*dt;
  var swayRaw=-latAcc*0.10;
  var swayTarget=swayRaw<-0.55?-0.55:(swayRaw>0.55?0.55:swayRaw);
  var swayVNew=(u.cargoSwayV||0)+((swayTarget-(u.cargoSway||0))*22
    -(u.cargoSwayV||0)*6.2)*dt;
  u.cargoSwayV=swayVNew; u.cargoSway=(u.cargoSway||0)+swayVNew*dt;
  var screenDx=u.vx-u.vy;
  if(screenDx>0.14)u.dir=1; else if(screenDx<-0.14)u.dir=-1;
  var ox=u.x, oy=u.y;
  u.x+=u.vx*dt; u.y+=u.vy*dt;
  resolveBuildingCollision(u);
  /* zejście z klifu poza rampą drogi: krótkie ugięcie kolan i kurz */
  var onRockNow=isRock(Math.round(u.x),Math.round(u.y));
  if(onRockNow!==u.onRockPrev){
    if(!isRoad(Math.round(u.x),Math.round(u.y))&&newSpeed>0.85){
      u.vx*=0.94; u.vy*=0.94; u.landT=0.18;
      puff(u.x,u.y,2,'rgba(216,186,146,0.6)',0.35);
    }
    u.onRockPrev=onRockNow;
  }
  u.speedCur=Math.sqrt(u.vx*u.vx+u.vy*u.vy);
  var travDx=u.x-ox, travDy=u.y-oy;
  advanceGait(u,dt,Math.sqrt(travDx*travDx+travDy*travDy),onSand);
  /* dojście bez dociskania do celu: koniec trasy zgłaszamy z miejsca,
     w którym ciało naprawdę jest, a resztę prędkości gasi tarcie */
  var finalX=lastRaw[0], finalY=lastRaw[1];
  var ndDx=u.x-finalX, ndDy=u.y-finalY;
  var nd=Math.sqrt(ndDx*ndDx+ndDy*ndDy);
  var passedFinal=(u.x-finalX)*dirX+(u.y-finalY)*dirY>0;
  if(nd<0.13||(remaining<0.17&&u.speedCur<0.50)||(passedFinal&&nd<0.38)){
    u.path=[];
    return true;
  }
  return false;
}
function separateCharacters(dt){
  /* miękka separacja ciał po kroku symulacji: nikt nie stoi w nikim,
     cięższy z ładunkiem ustępuje mniej, korekta jest ograniczona,
     więc tłum rozsuwa się płynnie zamiast drgać */
  if(!S) return;
  /* reużywana lista w tej samej kolejności co dawniej (budowniczy,
     tragarze, wojsko, banici) — bez concat co tick symulacji */
  var list=_sepList; list.length=0;
  if(S.builder) list.push(S.builder);
  /* tablica grup reużywana: separacja idzie co tick symulacji,
     a [porters,soldiers,raiders] alokowało się 60-180×/s */
  _sepGroups[0]=S.porters; _sepGroups[1]=S.soldiers; _sepGroups[2]=S.raiders;
  for(var gi2=0;gi2<3;gi2++){
    var grp2=_sepGroups[gi2]||[];
    for(var gj=0;gj<grp2.length;gj++) list.push(grp2[gj]);
  }
  /* separacja zostaje na pełnym skanie par (pages39): odrzucenie
     dalekiej pary to dwa mnożenia (~0,05 ms/tick przy 117 ludziach),
     a siatka z sortowaniem kandydatów nie była szybsza i w skrajnie
     gęstym tłumie korekty par potrafią przesunąć ciało dalej niż
     zapas promienia zapytania — skan jest tu i tani, i dokładny */
  for(var i=0;i<list.length;i++){
    initMotion(list[i]);
    for(var j=i+1;j<list.length;j++){
      var a=list[i], b=list[j];
      var dx=b.x-a.x, dy=b.y-a.y, d2=dx*dx+dy*dy;
      var minD=0.42;
      if(d2>=minD*minD||d2<0.000001) continue;
      var d=Math.sqrt(d2), nx=dx/d, ny=dy/d, overlap=minD-d;
      var invA=1/cargoMass(a), invB=1/cargoMass(b), invSum=invA+invB;
      var corr=Math.min(overlap*0.55,0.030);
      a.x-=nx*corr*(invA/invSum); a.y-=ny*corr*(invA/invSum);
      b.x+=nx*corr*(invB/invSum); b.y+=ny*corr*(invB/invSum);
      var relVn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      if(relVn<0){
        var impulse=-relVn*0.72/invSum;
        a.vx-=nx*impulse*invA; a.vy-=ny*impulse*invA;
        b.vx+=nx*impulse*invB; b.vy+=ny*impulse*invB;
        /* zderzenie ramionami: przechył i kołysanie ładunku zamiast
           czystego przesunięcia — tłum ma ciała, nie punkty */
        if(-relVn>0.35){
          var bump=clamp(-relVn*0.55,0,0.85);
          a.leanV=(a.leanV||0)-bump*invA; b.leanV=(b.leanV||0)+bump*invB;
          a.cargoSwayV=(a.cargoSwayV||0)+bump*0.5*invA;
          b.cargoSwayV=(b.cargoSwayV||0)-bump*0.5*invB;
          a.bobZV=(a.bobZV||0)-bump*0.22; b.bobZV=(b.bobZV||0)-bump*0.22;
        }
      }
    }
  }
  for(var li=0;li<list.length;li++) resolveBuildingCollision(list[li]);
}
var _sepList=[], _sepGroups=[null,null,null];
function setPath(u,path){ u.path=path?path.slice(1):[]; return !!path; }

/* ---------- tragarze: przydział zadań ----------
   Zasada obiegu: zadanie powstaje dopiero, gdy CAŁA trasa istnieje:
   droga/huta -> pole żaropyłu -> z powrotem do huty,
   huta -> skład, łapacz -> zbiornik, oranżeria -> skład.
   Budynek bez drogi do składu nie dostaje tragarzy wcale.        */
function jobPriority(kind){
  /* priorytety towarów (Widelands/KaM): gracz ustawia w panelu logistyki,
     a krytyczne braki same wskakują na górę kolejki */
  /* surowy żaropył tuż za gotową daniną: playtest pokazał, że przy raw
     na końcu kolejki tragarze wozili wodę i żywność w kółko, a huty
     stały puste mimo pełnych składów */
  var base={spice:30,raw:35,food:40,grain:45,water:50,stone:60}[kind]||80;
  if(S.priority==='water'&&kind==='water') base-=22;
  if(S.priority==='food'&&(kind==='food'||kind==='grain')) base-=22;
  if(S.priority==='spice'&&(kind==='spice'||kind==='raw')) base-=22;
  /* Priorytet przetrwania liczony z czasu do wyczerpania zapasów,
     nie z samej liczby: w późnych misjach 14 ludzi wypija 42 wody
     w niecałe 2 minuty, więc próg „42" budził tragarzy za późno
     i spirala wody domykała się mimo wież rosy. Gdy zapasu starczy
     na mniej niż ~3 minuty picia/jedzenia, woda i żywność idą
     przed daniną; rezerwa daniny niżej ustępuje wtedy kryzysowi. */
  var people=(typeof peopleCount==='function')?peopleCount():6;
  var waterEta=S.water/Math.max(1,people*60/19);
  var foodEta=S.food/Math.max(1,people*60/26);
  if(kind==='water'&&(S.water<14||waterEta<1.2)) base-=48;
  else if(kind==='water'&&(S.water<26||waterEta<2.2)) base-=36;
  else if(kind==='water'&&(S.water<42||waterEta<3.5)) base-=30;
  else if(kind==='water'&&waterEta<5) base-=16;
  if((kind==='food'||kind==='grain')&&(S.food<8||foodEta<1.2)) base-=44;
  else if((kind==='food'||kind==='grain')&&(S.food<16||foodEta<2.2)) base-=30;
  else if((kind==='food'||kind==='grain')&&foodEta<3.5) base-=28;
  else if((kind==='food'||kind==='grain')&&foodEta<5) base-=16;
  if(kind==='stone'&&S.stone<6) base-=25;
  return base;
}
/* bufory sortowania wolnych tragarzy (assignJobs nie jest rekurencyjne) */
var _idleDist=[],_idleOrder=[],_idleCopy=[];
function assignJobs(){
  if(S.alarm){ S.openJobs=0; return; }
  var idle=S.porters.filter(function(p){return p.phase==='idle'&&!p.job;});
  if(!idle.length) return;
  var warehouse=firstBuilding('warehouse'); if(!warehouse) return;
  ensureConn();
  /* pages33: listy budynków jednym przebiegiem zamiast ośmiu
     buildingsOf() (filter po wszystkich budynkach) i nearestWarehouse()
     filtrującego składy przy każdym generowanym zleceniu. Kolejność
     list = kolejność S.buildings, jak w buildingsOf, a generowanie
     zleceń idzie w tej samej kolejności co dawniej, więc kolejka
     zleceń i przydziały są identyczne. */
  var refineries=[],greenhouses=[],bakeriesAll=[],quarries=[],
      cisternsAll=[],winds=[],warehouses=[];
  for(var bi=0;bi<S.buildings.length;bi++){
    var bb=S.buildings[bi];
    if(!bb.built) continue;
    if(bb.type==='refinery') refineries.push(bb);
    else if(bb.type==='greenhouse') greenhouses.push(bb);
    else if(bb.type==='bakery') bakeriesAll.push(bb);
    else if(bb.type==='quarry') quarries.push(bb);
    else if(bb.type==='cistern') cisternsAll.push(bb);
    else if(bb.type==='wind') winds.push(bb);
    else if(bb.type==='warehouse') warehouses.push(bb);
  }
  function nearestWh(x,y){
    var best=null,bd=1e9;
    for(var wi=0;wi<warehouses.length;wi++){
      var w=warehouses[wi], d=dist(x,y,w.x+0.5,w.y+0.5);
      if(d<bd){ bd=d; best=w; }
    }
    return best;
  }
  var jobs=[];
  refineries.forEach(function(rf){
    if(!buildingConnected(rf)||S.spice>=S.goal) return;
    var avail=Math.floor((rf.refined-rf.resR)/5);
    for(var i=0;i<avail;i++) jobs.push({kind:'spice',from:rf,to:nearestWh(rf.x,rf.y)||warehouse});
  });
  /* łańcuch żywności: oranżeria -> (piekarnia) -> skład; bez piekarni kłosy = żywność */
  var bakeries=bakeriesAll.filter(function(b){return buildingConnected(b);});
  function nearestBakery(x,y){
    var best=null,bd=1e9;
    bakeries.forEach(function(b){
      if(b.grain+b.inGrain>=3) return;
      var d=dist(x,y,b.x,b.y); if(d<bd){bd=d;best=b;}
    });
    return best;
  }
  /* pełne składy nie generują zadań: wożenie wody przy pełnej cysternie
     tylko blokowało tragarzy potrzebnych hutom */
  var foodRoom=S.food<foodCap()-7, waterRoom=S.water<waterCap()-8;
  greenhouses.forEach(function(gh){
    if(!buildingConnected(gh)) return;
    for(var i=0;i<gh.crates-gh.resF;i++){
      var bk2=nearestBakery(gh.x,gh.y);
      if(bk2) jobs.push({kind:'grain',from:gh,to:bk2});
      else if(foodRoom) jobs.push({kind:'food',from:gh,to:nearestWh(gh.x,gh.y)||warehouse});
    }
  });
  bakeriesAll.forEach(function(bk){
    if(!buildingConnected(bk)||!foodRoom) return;
    for(var i=0;i<bk.crates-bk.resF;i++) jobs.push({kind:'food',from:bk,to:nearestWh(bk.x,bk.y)||warehouse});
  });
  quarries.forEach(function(q){
    if(!buildingConnected(q)||S.stone>=80) return;
    for(var i=0;i<q.blocks-q.resS;i++) jobs.push({kind:'stone',from:q,to:nearestWh(q.x,q.y)||warehouse});
  });
  var cisterns=cisternsAll.filter(function(b){return buildingConnected(b);});
  winds.forEach(function(w){
    if(!buildingConnected(w)||!waterRoom) return;
    var dest=warehouse,bd=dist(w.x,w.y,warehouse.x,warehouse.y);
    cisterns.forEach(function(c){
      var d=dist(w.x,w.y,c.x,c.y); if(d<bd){bd=d;dest=c;}
    });
    for(var i=0;i<w.barrels-w.resB;i++) jobs.push({kind:'water',from:w,to:dest});
  });
  /* dodatki (studnia, sad, cegielnia…) nie teleportują zasobów:
     gromadzą paczki 4 w buforze, a tragarze noszą je jak resztę */
  S.buildings.forEach(function(b){
    if(!b.built||!buildingConnected(b)) return;
    var d=DEFS[b.type]; if(!d||!d.fx) return;
    if(!b.fxBuf) b.fxBuf={}; if(!b.fxRes) b.fxRes={};
    ['water','food','stone'].forEach(function(kind){
      if(!d.fx[kind]) return;
      if(kind==='water'&&!waterRoom) return;
      if(kind==='food'&&!foodRoom) return;
      if(kind==='stone'&&S.stone>=80) return;
      var avail=Math.floor(((b.fxBuf[kind]||0)-(b.fxRes[kind]||0))/4);
      for(var i=0;i<avail;i++)
        jobs.push({kind:kind,fx:true,amount:4,from:b,to:nearestWh(b.x,b.y)||warehouse});
    });
  });
  refineries.forEach(function(rf){
    if(!buildingConnected(rf)) return;            /* bez drogi: zero zbieraczy, zero hałasu */
    if(S.worm.state==='hunt'||S.harvestPaused) return;
    var pipeline=rf.raw+rf.inRaw;
    var want=pipeline<10?2:(pipeline<16?1:0);
    for(var i=0;i<want;i++) jobs.push({kind:'raw',to:rf});
  });
  var rawCap=Math.max(2,Math.floor(S.porters.length/2)), rawSeen=0;
  jobs=jobs.filter(function(j){ return j.kind!=='raw'||++rawSeen<=rawCap; });
  jobs.forEach(function(j){ j.prio=jobPriority(j.kind); });
  jobs.sort(function(a,b){return a.prio-b.prio;});
  /* anty-głodzenie łańcucha: przy kilku wolnych tragarzach jedno
     zlecenie daniny i jedno surowca wchodzą na początek kolejki —
     ale nie w kryzysie przetrwania (woda/żywność na <2 minuty),
     bo wtedy rezerwa daniny sama napędzała spiralę głodu */
  var peopleNow=(typeof peopleCount==='function')?peopleCount():6;
  var survivalCrisis=S.water/Math.max(1,peopleNow*60/19)<2||
    S.food/Math.max(1,peopleNow*60/26)<2;
  if(idle.length>=3&&!survivalCrisis){
    ['spice','raw'].forEach(function(kind,ki){
      var idx=jobs.findIndex(function(j){return j.kind===kind;});
      if(idx>ki+1){ var jj=jobs.splice(idx,1)[0]; jobs.splice(ki+1,0,jj); }
    });
  } else if(idle.length===2&&!survivalCrisis){
    /* rezerwa daniny także przy dwóch wolnych i każdym priorytecie:
       jeden niesie wodę/żywność, drugi nie pozwala łańcuchowi
       daniny stanąć tylko dlatego, że zapasy weszły w strefę alarmu */
    var sIdx=jobs.findIndex(function(j){return j.kind==='spice'||j.kind==='raw';});
    if(sIdx>1){ var sj=jobs.splice(sIdx,1)[0]; jobs.splice(1,0,sj); }
  }
  S.openJobs=jobs.length;
  for(var j=0;j<jobs.length&&idle.length;j++){
    var job=jobs[j], ok=false;
    /* piekarnia nie przyjmie więcej kłosów, niż ma miejsca — rezerwacje
       kolejnych tragarzy z tego samego cyklu też się liczą */
    if(job.kind==='grain'&&job.to.grain+job.to.inGrain>=5) continue;
    /* najbliższy wolny tragarz bierze zlecenie (mniej pustych przebiegów);
       gdy nie dojdzie (np. odcięty drogą), próbują kolejni wolni —
       inaczej jeden zablokowany tragarz wstrzymywał wszystkie zlecenia */
    var anchor=job.from||job.to;
    /* odległości raz na zlecenie, nie dwa dist() na każde porównanie
       sortowania (przy 26 wolnych to ~240 wywołań na zlecenie).
       Sortowanie indeksów jest stabilne i porównuje te same wartości,
       więc kolejność prób i remisów jest identyczna jak dawniej. */
    var ax=anchor.x+0.5, ay=anchor.y+0.5;
    _idleDist.length=idle.length; _idleOrder.length=idle.length;
    for(var ii=0;ii<idle.length;ii++){
      _idleDist[ii]=dist(idle[ii].x,idle[ii].y,ax,ay);
      _idleOrder[ii]=ii;
    }
    _idleOrder.sort(function(a,b){ return _idleDist[a]-_idleDist[b]; });
    _idleCopy.length=idle.length;
    for(var ij=0;ij<idle.length;ij++) _idleCopy[ij]=idle[_idleOrder[ij]];
    for(var ik=0;ik<idle.length;ik++) idle[ik]=_idleCopy[ik];
    for(var pi=0;pi<idle.length&&!ok;pi++){
      var p=idle[pi];
      if(job.kind==='raw'){
        ok=assignRawJob(p,job);
      } else {
        var pFrom=pathToBuilding(p,job.from,walkFor(p));
        if(pFrom){
          var fromTile=pFrom[pFrom.length-1];
          var pDrop=pathToBuilding({x:fromTile[0],y:fromTile[1]},job.to,roadWalk);
          if(pDrop){                               /* odbiór i dostawa potwierdzone przed rezerwacją */
            if(job.fx){ if(!job.from.fxRes)job.from.fxRes={}; job.from.fxRes[job.kind]=(job.from.fxRes[job.kind]||0)+job.amount; }
            else if(job.kind==='water') job.from.resB++;
            else if(job.kind==='food'||job.kind==='grain') job.from.resF++;
            else if(job.kind==='stone') job.from.resS++;
            else job.from.resR+=5;
            if(job.kind==='grain') job.to.inGrain++;
            p.job=job; p.phase='toPickup'; setPath(p,pFrom); ok=true;
          }
        }
      }
      if(ok) idle.splice(pi,1);
    }
  }
  idle.forEach(function(p){
    if(dist(p.x,p.y,warehouse.x+0.5,warehouse.y+2)>2.5 && !p.path.length){
      var path=pathToBuilding(p,warehouse,walkFor(p));
      if(path) setPath(p,path);
    }
  });
}
function assignRawJob(p,job){
  /* trasa: tragarz -> pole drogi przy huty -> pole żaropyłu -> huta.
     Złoże wybiera BFS po prawdziwej trasie (droga + popielisko), nie
     odległość w linii prostej: playtest pokazał, że najbliższe złoże
     w zamkniętej kieszeni piasku zatrzymywało daninę na zawsze, choć
     dalej leżały bogate, osiągalne pola. */
  var refTiles=connectedRoadTilesFor(job.to);
  if(!refTiles.length) return false;
  /* pages33: ten sam BFS na tablicach typowanych zamiast kluczy
     tekstowych 'x,y' w obiektach prev/seen i tablicy kierunków
     alokowanej na każdy węzeł. Kolejność ziaren, kolejki i sąsiadów
     (+x, −x, +y, −y) bez zmian, więc wybrane złoże i trasa out
     są identyczne; bufory współdzielone z bfs() (nie ma rekurencji:
     pathToBuilding wołane jest dopiero po zakończeniu tego BFS). */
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
  var gen=_bfsGen, qHead=0, qTail=0, fieldIdx=-1;
  for(var ti=0;ti<refTiles.length;ti++){
    var t=refTiles[ti];
    if(t[0]<0||t[1]<0||t[0]>=GW||t[1]>=GH) continue;
    var tIdx=t[1]*GW+t[0];
    if(_bfsSeen[tIdx]!==gen){
      _bfsSeen[tIdx]=gen; _bfsPrev[tIdx]=-1; _bfsQueue[qTail++]=tIdx;
    }
  }
  while(qHead<qTail&&fieldIdx<0){
    var cur=_bfsQueue[qHead++], cx=cur%GW, cy=(cur/GW)|0;
    if(spiceAmt[cy][cx]>=5&&!isRoad(cx,cy)&&
       (typeof fogExplored!=='function'||fogExplored(cx,cy))){ fieldIdx=cur; break; }
    for(var dir=0;dir<4;dir++){
      var nx=cx, ny=cy, nIdx;
      if(dir===0){ if(cx+1>=GW) continue; nx=cx+1; nIdx=cur+1; }
      else if(dir===1){ if(cx<=0) continue; nx=cx-1; nIdx=cur-1; }
      else if(dir===2){ if(cy+1>=GH) continue; ny=cy+1; nIdx=cur+GW; }
      else { if(cy<=0) continue; ny=cy-1; nIdx=cur-GW; }
      if(_bfsSeen[nIdx]===gen||!porterWalk(nx,ny)) continue;
      if(typeof fogExplored==='function'&&!fogExplored(nx,ny)) continue;
      _bfsSeen[nIdx]=gen; _bfsPrev[nIdx]=cur; _bfsQueue[qTail++]=nIdx;
    }
  }
  if(fieldIdx<0) return false;
  var field=[fieldIdx%GW,(fieldIdx/GW)|0];
  var out=[],nodeIdx=fieldIdx;
  while(nodeIdx!==-1){ out.push([nodeIdx%GW,(nodeIdx/GW)|0]); nodeIdx=_bfsPrev[nodeIdx]; }
  out.reverse();
  var refTile=out[0];
  var back=pathToBuilding({x:field[0],y:field[1]},job.to,function(x,y){
    return porterWalk(x,y)&&(typeof fogExplored!=='function'||fogExplored(x,y));
  });
  if(!back) return false;                            /* powrót też musi istnieć, zanim ruszy */
  var leg1=pathBetween([Math.round(p.x),Math.round(p.y)],refTile,walkFor(p));
  if(!leg1) return false;
  job.field=field; job.refTile=refTile; job.outPath=out;
  job.to.inRaw+=5; spiceAmt[field[1]][field[0]]-=5;   /* rezerwacja złoża */
  p.job=job;
  if(leg1.length<=1){ p.phase='toField'; setPath(p,out); }
  else { p.phase='toRefinery'; setPath(p,leg1); }
  return true;
}
/* czy z sieci dróg połączonych hut da się dojść odkrytym terenem do
   złoża ≥5 — jedna prawda dla chipa kryzysowego i przyczyny przestoju
   huty (softlock misji 2: huta stała, a chip kazał budować cysternę).
   Wynik cache'owany na sekundę; BFS po planszy 48×34 jest tani. */
var _fieldReachCache={at:0,total:0,any:false};
function reachableFieldInfo(){
  var now=performance.now();
  if(now-_fieldReachCache.at<1000) return _fieldReachCache;
  var seen={},q=[],qHead=0,total=0;
  buildingsOf('refinery').forEach(function(r){
    if(!r.built) return;
    connectedRoadTilesFor(r).forEach(function(t){
      var k=t[0]+','+t[1];
      if(!seen[k]){ seen[k]=true; q.push(t); }
    });
  });
  while(qHead<q.length){
    var cur=q[qHead++];
    if(spiceAmt[cur[1]][cur[0]]>=5&&!isRoad(cur[0],cur[1])) total+=spiceAmt[cur[1]][cur[0]];
    var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(var i=0;i<4;i++){
      var nx=cur[0]+dirs[i][0],ny=cur[1]+dirs[i][1],k2=nx+','+ny;
      if(!inMap(nx,ny)||seen[k2]||!porterWalk(nx,ny)) continue;
      if(typeof fogExplored==='function'&&!fogExplored(nx,ny)) continue;
      seen[k2]=true; q.push([nx,ny]);
    }
  }
  _fieldReachCache={at:now,total:total,any:total>=5};
  return _fieldReachCache;
}
function porterArrived(p){
  var job=p.job; if(!job){ p.phase='idle'; return; }
  if(p.phase==='toRefinery'){
    p.phase='toField'; setPath(p,job.outPath);
    if(!p.path.length) porterArrived(p);
    return;
  }
  if(p.phase==='toField'){ p.phase='harvesting'; p.harvestT=3.4/workFactor(); p.workPhase=0; p.workKind='dig'; return; }
  if(p.phase==='toPickup'){
    if(job.fx){
      if(!job.from.fxBuf)job.from.fxBuf={}; if(!job.from.fxRes)job.from.fxRes={};
      job.from.fxBuf[job.kind]=Math.max(0,(job.from.fxBuf[job.kind]||0)-job.amount);
      job.from.fxRes[job.kind]=Math.max(0,(job.from.fxRes[job.kind]||0)-job.amount);
      p.cargo=job.kind; p.amount=job.amount;
    }
    else if(job.kind==='water'){ job.from.barrels--; job.from.resB--; p.cargo='water'; p.amount=8; }
    else if(job.kind==='food'){ job.from.crates--; job.from.resF--; p.cargo='food'; p.amount=10; }
    else if(job.kind==='grain'){ job.from.crates--; job.from.resF--; p.cargo='grain'; p.amount=1; }
    else if(job.kind==='stone'){ job.from.blocks--; job.from.resS--; p.cargo='stone'; p.amount=4; }
    else { job.from.refined-=5; job.from.resR-=5; p.cargo='spice'; p.amount=5; }
    p.liftT=0.5; /* ugięcie kolan i powolny start pod ciężarem */
    sfx(job.kind==='water'?'splash':'pickup',p.x,p.y,0.8);
    var path=pathToBuilding(p,job.to,walkFor(p));
    if(!path){ restoreCargo(p); dropJob(p); return; }
    p.phase='toDrop'; setPath(p,path);
    if(!p.path.length) porterArrived(p);
    return;
  }
  if(p.phase==='toDrop'){
    if(p.cargo==='water'){
      var before=S.water; S.water=Math.min(waterCap(),S.water+p.amount);
      floatText(p.x,p.y-0.6,'+'+Math.round(S.water-before)+' wody','#35d8c6');
      if(S.water>=waterCap()-0.5&&before<waterCap()-0.5) log('Zbiorniki pełne — zbuduj cysternę, by nie marnować wody.');
    } else if(p.cargo==='food'){
      var bf=S.food; S.food=Math.min(foodCap(),S.food+p.amount); S.stats.foodDelivered++;
      floatText(p.x,p.y-0.6,'+'+Math.round(S.food-bf)+' żywności','#9ed06a');
    } else if(p.cargo==='raw'){
      job.to.raw+=p.amount; job.to.inRaw-=p.amount; S.stats.rawDelivered++;
      floatText(p.x,p.y-0.6,'+5 surowca','#ffb066');
      if(!S.flags.firstRaw){ S.flags.firstRaw=true; log('Pierwszy surowy żaropył trafił do huty.'); }
    } else if(p.cargo==='grain'){
      job.to.grain+=1; job.to.inGrain-=1;
      floatText(p.x,p.y-0.6,'kłosy do piekarni','#e8c96a');
    } else if(p.cargo==='stone'){
      S.stone+=p.amount;
      floatText(p.x,p.y-0.6,'+4 budulca','#d8c8ec');
    } else if(p.cargo==='spice'){
      var spiceBefore=S.spice;
      S.spice=Math.min(S.goal,S.spice+p.amount); S.stats.loads++;
      floatText(p.x,p.y-0.6,'+'+Math.round(S.spice-spiceBefore)+' żaropyłu','#ff8f2e');
      if(!S.flags.firstSpice){ S.flags.firstSpice=true; S.metrics.firstSpiceT=S.t; log('Pierwszy żaropył w składzie kupieckim. Danina rośnie!'); }
      if(!S.flags.half&&S.spice>=S.goal/2){ S.flags.half=true; log('Połowa daniny: '+S.spice+'/'+S.goal+' żaropyłu.'); }
      heroXP(1); checkMilestones();
      if(S.spice>=S.goal) endGame(true);
    }
    sfx(p.cargo==='spice'?'coin':(p.cargo==='water'?'splash':'deliver'),p.x,p.y,0.9);
    p.lastCargo=p.cargo; p.setDownT=0.45;
    p.cargo=null; p.amount=0; p.job=null; p.phase='idle';
  }
}
function restoreCargo(p){
  /* ładunek wraca do źródła — nic nie znika, gdy droga zniknie w trakcie */
  if(!p.job||!p.cargo) return;
  if(p.job.fx){ if(!p.job.from.fxBuf)p.job.from.fxBuf={};
    p.job.from.fxBuf[p.cargo]=(p.job.from.fxBuf[p.cargo]||0)+p.amount; }
  else if(p.cargo==='water') p.job.from.barrels++;
  else if(p.cargo==='food'||p.cargo==='grain') p.job.from.crates++;
  else if(p.cargo==='stone') p.job.from.blocks++;
  else if(p.cargo==='spice') p.job.from.refined+=5;
  else if(p.cargo==='raw'&&p.job.field) spiceAmt[p.job.field[1]][p.job.field[0]]+=5;
  p.cargo=null; p.amount=0;
}
function dropJob(p){
  var job=p.job;
  if(job){
    /* rezerwacje potoku muszą wrócić do zera, inaczej huta/piekarnia
       na zawsze myślą, że surowiec jest w drodze i przestają zamawiać */
    if(job.kind==='raw'&&job.to) job.to.inRaw=Math.max(0,job.to.inRaw-5);
    if(job.kind==='grain'&&job.to) job.to.inGrain=Math.max(0,job.to.inGrain-1);
    if(p.phase==='toPickup'){
      if(job.fx){ if(job.from.fxRes) job.from.fxRes[job.kind]=Math.max(0,(job.from.fxRes[job.kind]||0)-job.amount); }
      else if(job.kind==='water') job.from.resB--;
      else if(job.kind==='food'||job.kind==='grain') job.from.resF--;
      else if(job.kind==='stone') job.from.resS--;
      else if(job.kind==='spice') job.from.resR-=5;
    }
    if(job.kind==='raw'){
      var ph=p.phase==='flee'?p.prevPhase:p.phase;
      if((ph==='toRefinery'||ph==='toField'||ph==='harvesting')&&job.field)
        spiceAmt[job.field[1]][job.field[0]]+=5;   /* niezebrane złoże wraca na pole */
      else if(p.cargo==='raw') restoreCargo(p);
    } else if(p.cargo) restoreCargo(p);
  }
  p.job=null; p.cargo=null; p.amount=0; p.phase='idle'; p.path=[]; p.prevPhase=null;
}
/* 85% hałasu: nie tylko nowe zlecenia surowca gasną. Tragarze już
   idący po żaropył albo kopiący oddają rezerwację złoża i wracają
   ku hucie/składowi; niosący gotowy surowiec dokańczają dostawę,
   bo ich ruch oddala ich od popieliska. */
function retreatRawGatherers(){
  S.porters.forEach(function(p){
    if(!p.job||p.job.kind!=='raw') return;
    if(p.phase!=='toRefinery'&&p.phase!=='toField'&&p.phase!=='harvesting')
      return;
    var home=p.job.to||firstBuilding('warehouse');
    dropJob(p);
    if(home){
      var path=pathToBuilding(p,home,porterWalk);
      if(path) setPath(p,path);
    }
  });
}
function updatePorter(p,dt){
  /* bezpiecznik zaklinowania: tragarz, który od 7 s prawie się nie rusza
     mimo trasy, przelicza drogę do celu albo oddaje zlecenie — inaczej
     jeden narożnik między budynkami zatrzymywał cały łańcuch dostaw */
  if(p.job&&p.path&&p.path.length&&(p.phase==='toPickup'||p.phase==='toDrop'||
     p.phase==='toRefinery'||p.phase==='toField')){
    if((p.speedCur||0)<0.08) p.stuckT=(p.stuckT||0)+dt; else p.stuckT=0;
    if(p.stuckT>7){
      p.stuckT=0;
      var target=(p.phase==='toPickup'||p.phase==='toRefinery')?(p.job.from||p.job.to):p.job.to;
      var repath=target?pathToBuilding(p,target,walkFor(p)):null;
      if(repath&&repath.length>1) setPath(p,repath);
      else if(p.cargo){ if(typeof restoreCargo==='function') restoreCargo(p); dropJob(p); }
      else dropJob(p);
      return;
    }
  } else p.stuckT=0;
  if(p.phase==='hide'){ if(p.path.length) followPath(p,dt,2.7); else settleUnit(p,dt); return; }
  if(S.alarm&&p.phase!=='flee'){ dropJob(p); hidePorter(p); return; }
  if(S.worm.state==='hunt'&&p.phase!=='flee'&&isSand(Math.round(p.x),Math.round(p.y))){
    var esc=bfs(p.x,p.y,porterWalk,function(x,y){return isRoad(x,y);});
    if(esc){ p.prevPhase=p.phase; p.phase='flee'; setPath(p,esc); log('Tragarz ucieka na skałę!',true); }
  }
  if(p.phase==='flee'){
    if(followPath(p,dt,2.6)){
      if(p.cargo&&p.job){
        var dp=pathToBuilding(p,p.job.to,roadWalk);
        if(dp){ p.phase='toDrop'; p.prevPhase=null; setPath(p,dp); if(!p.path.length) porterArrived(p); }
        else dropJob(p);
      } else dropJob(p);
    }
    return;
  }
  if(p.phase==='harvesting'){
    settleUnit(p,dt);
    if(p.job&&p.job.field){
      var fdx=(p.job.field[0]-p.x)-(p.job.field[1]-p.y);
      if(Math.abs(fdx)>0.12) p.dir=fdx>0?1:-1;
    }
    p.harvestT-=dt; p.bob+=dt*12;
    S.noise=Math.min(100,S.noise+2.6*S.noiseMul*dt); /* kopanie słychać: przy 1,7 hałas nie przekraczał 2% i ryjowiec był dekoracją */
    /* cykl kopania: zamach, wbicie narzędzia, wyrwanie grudki —
       kurz, dźwięk i iskrzenie żaropyłu dokładnie w momencie wbicia */
    var prevDig=p.workPhase||0;
    p.workPhase=prevDig+dt*workFactor()/0.82;
    if(prevDig<0.58&&p.workPhase>=0.58){
      p.workHitT=0.16;
      puff(p.x+(p.dir||1)*0.28,p.y,2,'#ffcf9a',0.45);
      sfx('harvest',p.x,p.y,0.75);
    }
    if(p.workPhase>=1) p.workPhase-=1;
    if(p.harvestT<=0){
      p.cargo='raw'; p.amount=5; p.liftT=0.5;
      var path=pathToBuilding(p,p.job.to,porterWalk);
      if(!path){ dropJob(p); return; }
      p.phase='toDrop'; setPath(p,path);
    }
    return;
  }
  if(p.path.length){
    var _tk=Math.round(p.x)+','+Math.round(p.y);
    if(p._tileKey!==_tk){
      p._tileKey=_tk;
      if(isRoad(Math.round(p.x),Math.round(p.y))){
        if(!S.roadUse) S.roadUse={};
        S.roadUse[_tk]=(S.roadUse[_tk]||0)+1;
      }
    }
    if(isSand(Math.round(p.x),Math.round(p.y))) S.noise=Math.min(100,S.noise+0.6*S.noiseMul*dt);
    if(followPath(p,dt,2.35*workFactor()*(inTerritory(p.x,p.y)?1.08:1)*(1+(bldFx().porter||0)))) porterArrived(p);
  } else if(p.job&&(p.phase==='toRefinery'||p.phase==='toField'||p.phase==='toPickup'||p.phase==='toDrop')){
    porterArrived(p);
  } else settleUnit(p,dt);
}

/* ---------- budowniczy ---------- */
function updateBuilder(dt){
  var b=S.builder;
  if(b.phase==='idle'){
    if(!S.queue.length){ settleUnit(b,dt); return; }
    b.job=S.queue[0];
    var q=b.job, path;
    if(q.kind==='road'){
      path=bfs(b.x,b.y,builderWalk,function(x,y){return x===q.x&&y===q.y;});
    } else {
      path=bfs(b.x,b.y,builderWalk,function(x,y){
        /* miejsce pracy musi być wolną skałą: cel wewnątrz innego budynku
           więził budowniczego w narożniku między murami na zawsze */
        return builderWalk(x,y)&&
          Math.abs(x-(q.x+0.5))+Math.abs(y-(q.y+0.5))<=2.01&&!(x>=q.x&&x<q.x+2&&y>=q.y&&y<q.y+2);
      });
    }
    if(!path){
      log('Budowniczy nie może dojść do placu budowy — zamówienie anulowane ze zwrotem kosztów.',true);
      if(q.kind==='building'){ S.water=Math.min(waterCap(),S.water+DEFS[q.type].cost); S.stone+=(DEFS[q.type].stone||0); S.buildWaterNet=(S.buildWaterNet||0)-DEFS[q.type].cost; }
      S.queue.shift(); b.job=null; return;
    }
    setPath(b,path); b.phase='go'; b.goT=0;
    if(!b.path.length){ b.phase='build'; b.buildT=0; b.workPhase=0; b.workKind='hammer'; }
    return;
  }
  if(b.phase==='go'){
    /* bezpiecznik: budowniczy zaklinowany między budynkami przelicza trasę,
       a po dwóch próbach zamówienie wraca ze zwrotem zamiast wisieć w kolejce */
    b.goT=(b.goT||0)+dt;
    if(b.goT>30){
      var qg=b.job; qg.retries=(qg.retries||0)+1;
      if(qg.retries>2){
        S.queue.shift();
        if(qg.kind==='building'){ S.water=Math.min(waterCap(),S.water+DEFS[qg.type].cost); S.stone+=(DEFS[qg.type].stone||0); S.buildWaterNet=(S.buildWaterNet||0)-DEFS[qg.type].cost; }
        log('Budowniczy nie mógł dojść do placu — zamówienie anulowane ze zwrotem kosztów.',true);
      }
      b.job=null; b.phase='idle'; b.path=[]; b.goT=0;
      return;
    }
    if(followPath(b,dt,2.7*workFactor()*(1+(bldFx().builder||0))*((S.mods&&S.mods.builderMul)||1))){ b.phase='build'; b.buildT=0; b.workPhase=0; b.workKind='hammer'; }
    return;
  }
  if(b.phase==='build'){
    var q2=b.job;
    settleUnit(b,dt);
    var jobCx=q2.kind==='road'?q2.x:q2.x+0.5, jobCy=q2.kind==='road'?q2.y:q2.y+0.5;
    var faceDx=(jobCx-b.x)-(jobCy-b.y);
    if(Math.abs(faceDx)>0.12) b.dir=faceDx>0?1:-1;
    var workRate=workFactor()*(1+(bldFx().builder||0))*((S.mods&&S.mods.builderMul)||1);
    b.buildT+=dt*workRate; b.bob+=dt*11*workRate;
    /* praca w cyklach narzędzia, nie losowe machanie:
       młotek = zamach, uderzenie, odbicie; piła = dwa posuwy.
       Dźwięk, kurz i błysk uderzenia wypadają w tej samej klatce
       co kontakt narzędzia z materiałem. Budynek: serie młotka
       przeplatane piłą; droga: samo ubijanie młotem. */
    if(!b.workKind) b.workKind='hammer';
    var prevPhase=b.workPhase||0;
    var cycleDur=b.workKind==='saw'?1.08:0.74;
    b.workPhase=prevPhase+dt*workRate/cycleDur;
    var contactX=b.x+(jobCx-b.x)*0.38, contactY=b.y+(jobCy-b.y)*0.38;
    if(b.workKind==='hammer'){
      if(prevPhase<0.62&&b.workPhase>=0.62){
        b.workHitT=0.16; b.landT=0.10;
        puff(contactX,contactY,3,'#d8b98a',0.55);
        sfx('hammer',contactX,contactY,0.95);
      }
    } else {
      if((prevPhase<0.04&&b.workPhase>=0.04)||(prevPhase<0.54&&b.workPhase>=0.54)){
        puff(contactX,contactY,1,'rgba(232,214,170,0.8)',0.35);
        sfx('saw',contactX,contactY,0.8);
      }
    }
    if(b.workPhase>=1){
      b.workPhase-=1;
      if(q2.kind!=='road') b.workKind=b.workKind==='hammer'?'saw':'hammer';
    }
    var need=q2.kind==='road'?DEFS.road.time:DEFS[q2.type].time;
    q2.progress=clamp(b.buildT/need,0,1);
    if(b.buildT>=need){
      S.queue.shift(); S.stats.built++;
      if(q2.kind==='road'){ S.roads[q2.x+','+q2.y]=true; _roadVersion++; S.connDirty=true; terrainDirty=true; sfx('place',q2.x,q2.y,0.8); }
      else{
        var nb=makeBuilding(q2.type,q2.x,q2.y);
        S.buildings.push(nb); _bldVersion++; S.connDirty=true; terrainDirty=true;
        pulse(nb.x+0.5,nb.y+0.5,'#82e28d'); sfx('complete',nb.x+0.5,nb.y+0.5,1); 
        log('Gotowe: '+DEFS[q2.type].name+'.');
        if(q2.type==='refinery'&&!S.flags.refinery){
          S.flags.refinery=true;
          if(buildingConnected(nb)) log('Tragarze ruszą trasą huta → pole żaropyłu → huta. Uważaj na hałas!');
          else log('Huta nie ma drogi do składu — tragarze nie ruszą, dopóki nie dociągniesz drogi.',true);
        }
        if(q2.type==='house'){ spawnPorter(nb.x+0.5,nb.y+2); spawnPorter(nb.x+1.5,nb.y+2); log('Nowi poddani: +2 tragarzy. Pamiętaj, że piją i jedzą.'); }
        if(q2.type==='wind') log('Wieża rosy skrapla wodę — tragarze będą nosić beczki.');
        if(q2.type==='greenhouse') log('Oranżeria uprawia kłosy — bez piekarni trafiają prosto do składu jako żywność.');
        if(q2.type==='tower') log('Rycerz na wieży. Banici będą mieli trudniej.');
            if(q2.type==='barracks'){ log('Koszary gotowe — Odon Żelazny szkoli wojsko (do 3 na koszary). Typ rekruta i rozkazy: panel Garnizon.'); }
        if(q2.type==='quarry') log('Kamieniołom ruszył — tragarze noszą budulec do składu.');
        if(q2.type==='bakery') log('Piekarnia ruszyła — kłosy z oranżerii zamieni w podwójną żywność.');
      }
      b.job=null; b.phase='idle';
    }
  }
}

