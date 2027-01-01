/* Żaropył — moduł JS 5/22: 05-world-terrain.js
   generowanie terenu planszy ze scenariusza.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- teren (generowany ze scenariusza) ---------- */
var rock = [], spiceAmt = [], spiceMax = [], SPICE_START = [];
var valleyMask = [], passTiles = [];
function genTerrain(sc){
  rock=[]; spiceAmt=[]; spiceMax=[]; valleyMask=[]; passTiles=[];
  for(var y=0;y<GH;y++){ rock.push([]); spiceAmt.push([]); spiceMax.push([]);
    for(var x=0;x<GW;x++){
      var dx=(x-sc.rockCx)/sc.rockRx, dy=(y-sc.rockCy)/sc.rockRy;
      var d=dx*dx+dy*dy + (hash(x+sc.seed%97,y)-0.5)*0.22;
      var isR=d<1;
      if(sc.outcrop){ /* wschodnia ostoja: osobny skalny masyw na drugi skład */
        var ox=(x-sc.outcrop[0])/sc.outcrop[2], oy=(y-sc.outcrop[1])/sc.outcrop[3];
        if(ox*ox+oy*oy+(hash(x,y+sc.seed%89)-0.5)*0.18<1) isR=true;
        /* skalna grzęda: wąski przesmyk, którym budowniczy dojdzie do ostoi */
        if(Math.abs(y-sc.isthmusY)<=0.6&&x>sc.rockCx+sc.rockRx*0.55&&x<sc.outcrop[0]) isR=true;
        if(y===sc.isthmusY+1&&x>sc.rockCx+sc.rockRx*0.75&&x<sc.outcrop[0]-1) isR=true;
      }
      if(sc.extraRock) sc.extraRock.forEach(function(m){
        var mx=(x-m[0])/m[2], my=(y-m[1])/m[3];
        if(mx*mx+my*my+(hash(x+31,y+sc.seed%71)-0.5)*0.18<1) isR=true;
      });
      rock[y].push(isR); spiceAmt[y].push(0); spiceMax[y].push(0);
    }
  }
  /* porządkowanie brzegu płaskowyżu: samotne skały na popielisku znikają,
     a dziury piasku w środku skały się zasklepiają — inaczej marnują
     miejsce pod budynki 2×2 i wyglądają jak błędy mapy */
  for(var pass=0;pass<2;pass++){
    var nextRock=rock.map(function(r){ return r.slice(); });
    for(var cy2=0;cy2<GH;cy2++) for(var cx2=0;cx2<GW;cx2++){
      var nRock=0;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(dd){
        var nx=cx2+dd[0], ny=cy2+dd[1];
        if(inMap(nx,ny)&&rock[ny][nx]) nRock++;
      });
      if(rock[cy2][cx2]&&nRock<=1) nextRock[cy2][cx2]=false;
      if(!rock[cy2][cx2]&&nRock>=3) nextRock[cy2][cx2]=true;
    }
    rock=nextRock;
  }
  /* ===== mapa ciekawsza niż pudełko: doliny, przełęcz, drugie złoże =====
     Dolina popieliska wcina się w płaskowyż od południa, wąwóz przecina
     wschodnią część skały i zostawia jedną przełęcz na drodze (y=9) oraz
     grzędę do ostoi — droga na wschód ma gardło, które warto bronić. */
  for(var vy=0;vy<GH;vy++){ valleyMask.push([]); for(var vx=0;vx<GW;vx++) valleyMask[vy].push(false); }
  function carveValley(cx,cy,rx2,ry2){
    for(var y3=0;y3<GH;y3++) for(var x3=0;x3<GW;x3++){
      var ex=(x3-cx)/rx2, ey=(y3-cy)/ry2;
      if(ex*ex+ey*ey+(hash(x3+9,y3+4)-0.5)*0.30<1){ rock[y3][x3]=false; valleyMask[y3][x3]=true; }
    }
  }
  (sc.valleys||[[15.5,18.5,5.2,2.6],[19.5,3.2,4.4,2.0]]).forEach(function(v){
    carveValley(v[0],v[1],v[2],v[3]);
  });
  var gorgeX=Math.min(GW-9,(sc.roadEnd||20)-4+(sc.gorgeDX||0));
  if(!sc.noGorge) for(var gy=2;gy<GH-2;gy++){
    if(Math.abs(gy-9)<=1) continue;              /* przełęcz na wschodniej drodze */
    if(sc.isthmusY!=null&&Math.abs(gy-sc.isthmusY)<=1) continue; /* grzęda do ostoi */
    if(rock[gy][gorgeX]){ rock[gy][gorgeX]=false; valleyMask[gy][gorgeX]=true; }
    if(hash(gorgeX,gy)>0.45&&rock[gy][gorgeX+1]){ rock[gy][gorgeX+1]=false; valleyMask[gy][gorgeX+1]=true; }
  }
  passTiles=sc.noGorge?[]:[[gorgeX,9],[gorgeX,8],[gorgeX,10]];
  /* groble między wyspami: dwa rzędy skały, budowniczy dojdzie, a droga
     zmieści się obok wieży; kładzione po dolinach, żeby ich nie przecięły */
  (sc.ridges||[]).forEach(function(rg){
    if(rg[0]==='v'){
      for(var ry=rg[2];ry<=rg[3];ry++) for(var rx=rg[1];rx<=rg[1]+1;rx++)
        if(inMap(rx,ry)){ rock[ry][rx]=true; valleyMask[ry][rx]=false; }
    } else {
      for(var ry2=rg[0];ry2<=rg[0]+1;ry2++) for(var rx2=rg[1];rx2<=rg[2];rx2++)
        if(inMap(rx2,ry2)){ rock[ry2][rx2]=true; valleyMask[ry2][rx2]=false; }
    }
  });
  sc.fields.forEach(function(f){
    for(var y2=0;y2<GH;y2++) for(var x2=0;x2<GW;x2++){
      if(rock[y2][x2]) continue;
      if(dist(x2,y2,f[0],f[1])<f[2])
        spiceAmt[y2][x2]=Math.max(spiceAmt[y2][x2], Math.round(16+hash(x2*3+sc.seed%13,y2*3)*22));
    }
  });
  /* drugie złoże: bogatsze, za przełęczą na południowym wschodzie —
     nagroda za drogę przez gardło i obronę trasy tragarzy */
  var rich=sc.richField||[GW-3.2,GH-3.4,2.3];
  for(var y4=0;y4<GH;y4++) for(var x4=0;x4<GW;x4++){
    if(rock[y4][x4]) continue;
    var dd2=dist(x4,y4,rich[0],rich[1]);
    if(dd2<rich[2]) spiceAmt[y4][x4]=Math.max(spiceAmt[y4][x4],Math.round(30+hash(x4*5,y4*5)*24));
  }
  /* gwarancja: startowa lenno na skale, droga wschodnia wychodzi na popielisko */
  [[5,4],[6,4],[5,5],[6,5],[8,7],[9,7],[8,8],[9,8],[5,10],[6,10],[5,11],[6,11],
   [5,6],[6,6],[7,6],[8,6],[9,6],[10,6],[10,7],[10,8],[7,7],[7,8],
   [5,9],[6,9],[7,9],[8,9],[9,9],[10,9],[11,9],[12,9],[13,9],[14,9],[15,9],
   [11,7],[12,7],[11,8],[12,8]].forEach(function(t){ rock[t[1]][t[0]]=true; spiceAmt[t[1]][t[0]]=0; });
  /* wschodnia droga dochodzi do brzegu większego płaskowyżu,
     a tuż za nią zaczyna się popielisko ze złożami */
  passTiles.forEach(function(t){ if(inMap(t[0],t[1])){ rock[t[1]][t[0]]=true; valleyMask[t[1]][t[0]]=false; spiceAmt[t[1]][t[0]]=0; } });
  var roadEnd=sc.roadEnd||15;
  for(var rx2=16;rx2<=roadEnd;rx2++){ rock[9][rx2]=true; spiceAmt[9][rx2]=0; }
  if(inMap(roadEnd+1,9)){
    rock[9][roadEnd+1]=false; rock[8][roadEnd+1]=false; rock[10][roadEnd+1]=false;
    spiceAmt[9][roadEnd+1]=0;
  }
  /* gwarancja grywalności: tragarze muszą dojść drogą i popieliskiem do
     sensownego złoża. Gdy skała odcina złoża (zamknięte kieszenie piasku),
     wschodnia droga kończy się kanałem popieliska przez płaskowyż. */
  (function(){
    var seen={},q=[],qHead=0,reachSpice=0;
    for(var rx3=5;rx3<=roadEnd;rx3++){ seen[rx3+',9']=true; q.push([rx3,9]); }
    while(qHead<q.length){
      var c=q[qHead++]; reachSpice+=spiceAmt[c[1]][c[0]];
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var nx=c[0]+d[0],ny=c[1]+d[1];
        if(inMap(nx,ny)&&!seen[nx+','+ny]&&!rock[ny][nx]){ seen[nx+','+ny]=true; q.push([nx,ny]); }
      });
    }
    if(reachSpice<400){
      for(var cx3=roadEnd+1;cx3<GW;cx3++){
        rock[9][cx3]=false; valleyMask[9][cx3]=true;
        if(cx3>=GW-4&&spiceAmt[9][cx3]<20) spiceAmt[9][cx3]=20+Math.round(hash(cx3,9)*16);
        if(inMap(cx3,8)&&hash(cx3,8)>0.4){ rock[8][cx3]=false; valleyMask[8][cx3]=true; }
        if(inMap(cx3,10)&&hash(cx3,10)>0.4){ rock[10][cx3]=false; valleyMask[10][cx3]=true; }
      }
    }
  })();
  /* ===== pogranicze za mgłą: wschód i południe większej planszy =====
     Stara część planszy (osada, droga, pierwsze złoża) zostaje bez zmian,
     a za nią leżą nowe skalne masywy połączone groblami i bogate złoża —
     nagroda za zwiad kasztelanem/wojskiem i drugi skład na rubieżach.
     Układ przesuwa się z seedem scenariusza, więc każda plansza ma inne
     pogranicze. Groble (2 rzędy skały) pozwalają dociągnąć drogę. */
  (function(){
    var seedK=(sc.seed%997)/997;
    function jx(k,amp){ return (hash(seedK*13.7,k*3.1)-0.5)*2*amp; }
    function jy(k,amp){ return (hash(k*7.3,seedK*17.9)-0.5)*2*amp; }
    var massifs=[
      [39+jx(1,2.2), 7+jy(1,1.8), 4.6+jx(11,0.9),3.4+jy(11,0.7)],   /* wschód-północ */
      [41+jx(2,2.2),20+jy(2,2.0), 5.0+jx(12,0.9),4.0+jy(12,0.8)],   /* wschód-południe */
      [14+jx(3,2.6),28+jy(3,1.5), 6.0+jx(13,1.1),3.4+jy(13,0.6)],   /* południe pod osadą */
      [30+jx(4,2.4),29+jy(4,1.5), 5.2+jx(14,1.0),3.2+jy(14,0.6)],   /* południowy wschód */
      [45+jx(15,0.8), 3.5+jy(15,0.8), 2.6,2.2],                      /* narożnik NE */
      [45+jx(16,0.8),30.5+jy(16,0.8), 2.6,2.4]                       /* narożnik SE */
    ];
    massifs.forEach(function(m,mi){
      for(var y5=0;y5<GH;y5++) for(var x5=0;x5<GW;x5++){
        var mx=(x5-m[0])/m[2], my=(y5-m[1])/m[3];
        if(mx*mx+my*my+(hash(x5+mi*31,y5+sc.seed%71)-0.5)*0.20<1){
          rock[y5][x5]=true; valleyMask[y5][x5]=false; spiceAmt[y5][x5]=0;
        }
      }
    });
    function causewayH(y6,xa,xb){
      for(var yy=y6;yy<=y6+1;yy++) for(var xx=xa;xx<=xb;xx++)
        if(inMap(xx,yy)){ rock[yy][xx]=true; valleyMask[yy][xx]=false; spiceAmt[yy][xx]=0; }
    }
    function causewayV(x6,ya,yb){
      for(var xx=x6;xx<=x6+1;xx++) for(var yy=ya;yy<=yb;yy++)
        if(inMap(xx,yy)){ rock[yy][xx]=true; valleyMask[yy][xx]=false; spiceAmt[yy][xx]=0; }
    }
    /* trzy układy pogranicza wg seeda planszy + przesunięcia grobli:
       wschód i południe nie mają już tego samego szkieletu na każdej
       misji (audyt logiki pkt 8). Groble są długie i zachodzą na
       masywy, więc łączność skały zostaje zachowana w każdym układzie. */
    var layout=Math.abs(sc.seed)%3;
    var gy1=13+Math.floor(hash(seedK*5.1,1.7)*5);      /* 13-17 */
    var gx1=36+Math.floor(hash(2.9,seedK*7.3)*5);      /* 36-40 */
    var gx2=10+Math.floor(hash(seedK*9.7,3.3)*6);      /* 10-15 */
    var gy2=25+Math.floor(hash(4.1,seedK*11.3)*4);     /* 25-28 */
    if(layout===0){            /* klasyczny: wschód + południe */
      causewayH(gy1,26,42);
      causewayV(gx1,8,20);
      causewayV(gx2,19,29);
      causewayH(gy2,16,32);
      causewayV(40,23,30);
    } else if(layout===1){     /* ściana wschodnia: pionowy mur masywów */
      causewayV(gx1,4,29);
      causewayH(gy1,24,42);
      causewayH(gy2,14,40);
      causewayV(gx2,19,29);
    } else {                   /* archipelag południa: łańcuch wysp */
      causewayH(gy1,26,42);
      causewayV(gx1,8,20);
      causewayH(gy2,8,34);
      causewayV(gx2+8,20,29);
      causewayV(40,22,30);
      causewayH(21+Math.floor(hash(seedK*3.7,8.9)*4),30,43);
    }
    /* bogate złoża pogranicza: dalej = gęściej, opłaca się zwiad */
    var frontierFields=[
      [35+jx(5,1.5),12+jy(5,1.5),2.6,30],
      [44+jx(6,1.2),14+jy(6,1.5),2.4,34],
      [22+jx(7,1.8),26+jy(7,1.2),2.4,30],
      [37+jx(8,1.5),26+jy(8,1.2),2.8,40],
      [45, 8.5,1.9,36],
      [ 6,27+jy(9,1.5),2.2,28],
      [33+jx(10,1.5), 4+jy(10,1.2),2.2,28]
    ];
    frontierFields.forEach(function(f){
      for(var y7=0;y7<GH;y7++) for(var x7=0;x7<GW;x7++){
        if(rock[y7][x7]) continue;
        if(dist(x7,y7,f[0],f[1])<f[2])
          spiceAmt[y7][x7]=Math.max(spiceAmt[y7][x7],
            Math.round(f[3]+hash(x7*3+sc.seed%13,y7*3)*26));
      }
    });
    /* ciemniejsze doliny popieliska na pograniczu, dla czytelności terenu */
    [[34,18,4.5,3.0],[24,31,5.0,2.2],[43,24,3.4,2.6]].forEach(function(v){
      for(var y8=0;y8<GH;y8++) for(var x8=0;x8<GW;x8++){
        if(rock[y8][x8]) continue;
        var ex=(x8-v[0])/v[2], ey=(y8-v[1])/v[3];
        if(ex*ex+ey*ey+(hash(x8+9,y8+4)-0.5)*0.30<1) valleyMask[y8][x8]=true;
      }
    });
  })();
  /* gwarancja łączności pogranicza: budowniczy chodzi tylko po skale,
     więc każdy masyw wschodu/południa musi mieć groblę do osady.
     Gdy układ planszy odcina masyw (np. Popielne równiny), generator
     dokłada groblę w kształcie L od najbliższej osiągalnej skały. */
  (function(){
    function reachable(){
      var seen={},q=[[8,9]]; seen['8,9']=true;
      while(q.length){
        var c=q.pop();
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
          var nx=c[0]+d[0],ny=c[1]+d[1],k=nx+','+ny;
          if(inMap(nx,ny)&&rock[ny][nx]&&!seen[k]){ seen[k]=true; q.push([nx,ny]); }
        });
      }
      return seen;
    }
    for(var guard=0;guard<8;guard++){
      var seen=reachable(), target=null;
      for(var y9=0;y9<GH&&!target;y9++) for(var x9=0;x9<GW;x9++)
        if(rock[y9][x9]&&!seen[x9+','+y9]&&(x9>=33||y9>=24)){ target=[x9,y9]; break; }
      if(!target) break;
      var from=null,bd=1e9;
      Object.keys(seen).forEach(function(k){
        var c=k.split(','), d=dist(+c[0],+c[1],target[0],target[1]);
        if(d<bd){ bd=d; from=[+c[0],+c[1]]; }
      });
      if(!from) break;
      var cx=from[0],cy=from[1];
      function carve(x,y){
        for(var dy=0;dy<=1;dy++) for(var dx=0;dx<=1;dx++)
          if(inMap(x+dx,y+dy)){ rock[y+dy][x+dx]=true; valleyMask[y+dy][x+dx]=false; spiceAmt[y+dy][x+dx]=0; }
      }
      while(cx!==target[0]){ carve(cx,cy); cx+=target[0]>cx?1:-1; }
      while(cy!==target[1]){ carve(cx,cy); cy+=target[1]>cy?1:-1; }
      carve(cx,cy);
    }
  })();
  /* gwarancja startowego złoża (softlock misji 2/6/10, test kampanii
     2026-12-31): tragarze zbierają tylko z ODKRYTYCH pól, a mgła na
     starcie sięga ~3 pola od wschodniej drogi. Gdy najbliższe pole
     żaropyłu leżało dalej, huta stała bez surowca i żadna podpowiedź
     nie mówiła o zwiadzie. Kieszeń popieliska tuż za końcem drogi
     (odkryta od startu) zawsze niesie startowy zapas; tragarze idący
     po niego odsłaniają wzrokiem kolejne pola, więc łańcuch nie staje. */
  (function(){
    var re2=sc.roadEnd||15;
    [[re2+1,8],[re2+1,10],[re2+2,8],[re2+2,10]].forEach(function(t){
      if(!inMap(t[0],t[1])) return;
      rock[t[1]][t[0]]=false; valleyMask[t[1]][t[0]]=true;
      if(spiceAmt[t[1]][t[0]]<26)
        spiceAmt[t[1]][t[0]]=26+Math.round(hash(t[0]*3+sc.seed%13,t[1]*3)*10);
    });
    if(inMap(re2+1,9)){ rock[9][re2+1]=false; valleyMask[9][re2+1]=true; }
  })();
  for(var sy=0;sy<GH;sy++) for(var sx=0;sx<GW;sx++) spiceMax[sy][sx]=spiceAmt[sy][sx];
  SPICE_START = spiceAmt.map(function(r){ return r.slice(); });
}
function inMap(x,y){ return x>=0&&y>=0&&x<GW&&y<GH; }
/* isRock/isSand wołane są dla każdego ludzika co tick symulacji
   i dla kafli w rysowaniu — granice planszy inline zamiast
   wywołania inMap (profil harnessu pages26: inMap ~4% self-time).
   Wynik identyczny co do bitu. */
function isRock(x,y){ return x>=0&&y>=0&&x<GW&&y<GH&&rock[y][x]; }
function isSand(x,y){ return x>=0&&y>=0&&x<GW&&y<GH&&!rock[y][x]; }

