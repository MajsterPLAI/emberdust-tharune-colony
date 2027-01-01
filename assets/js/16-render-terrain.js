/* Żaropył — moduł JS 16/22: 16-render-terrain.js
   rysowanie: malowany teren, wypiek warstw, klify, złoża żaropyłu.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- rysowanie ---------- */
function diamond(cx,cy,w,h){ ctx.beginPath(); ctx.moveTo(cx,cy-h/2); ctx.lineTo(cx+w/2,cy); ctx.lineTo(cx,cy+h/2); ctx.lineTo(cx-w/2,cy); ctx.closePath(); }
function shade(hex,f){
  var n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  r=clamp(Math.round(r*f),0,255);g=clamp(Math.round(g*f),0,255);b=clamp(Math.round(b*f),0,255);
  return 'rgb('+r+','+g+','+b+')';
}
var _bgCache=null,_bgCacheKey='',_bgLastKey='';
function drawBgArt(g){
  g.fillStyle=bgGrad||'#241a2e'; g.fillRect(0,0,STAGE_W,STAGE_H);
  if(bgArtSoft){
    /* ten sam świat co intro: pustynna dolina i osada za planszą,
       przyciemniona, żeby płaskowyż i budynki grały pierwsze skrzypce;
       lekka paralaksa za kamerą daje głębię jak w profesjonalnym RTS */
    /* paralaksa: tło przesuwa się wolniej niż plansza i rośnie tylko
       ułamek zooma planszy, więc przybliżenie czuć jak zjazd kamery
       w dolinę, a obrót planszy obraca też horyzont za nią */
    var bgZoom=1+clamp(cam.zoom-1,0,4)*0.055;
    var bw=STAGE_W*1.16*bgZoom, bh=bw*bgArtSoft.height/bgArtSoft.width;
    if(bh<STAGE_H*1.16*bgZoom){ bh=STAGE_H*1.16*bgZoom; bw=bh*bgArtSoft.width/bgArtSoft.height; }
    var px=(STAGE_W-bw)/2 - clamp(cam.tx,-420,420)*0.085 - Math.sin(cam.angle)*46;
    var py=(STAGE_H-bh)/2 - clamp(cam.ty,-320,320)*0.065 + Math.cos(cam.angle)*10-10;
    g.drawImage(bgArtSoft,px,py,bw,bh);
    /* gradient cienia tła tworzony raz na rozmiar planszy, nie co klatkę */
    if(!drawBackground._shade||drawBackground._shadeH!==STAGE_H){
      var shadeG=g.createLinearGradient(0,0,0,STAGE_H);
      shadeG.addColorStop(0,'rgba(26,14,32,0.34)');
      shadeG.addColorStop(0.45,'rgba(26,14,32,0.10)');
      shadeG.addColorStop(1,'rgba(20,10,24,0.52)');
      drawBackground._shade=shadeG; drawBackground._shadeH=STAGE_H;
    }
    g.fillStyle=drawBackground._shade; g.fillRect(0,0,STAGE_W,STAGE_H);
    return true;
  }
  return false;
}
function drawBackground(){
  /* Tło+cień to jedna wypieczona warstwa zamiast trzech pełnoekranowych
     rysowań co klatkę. Klucz cache'u jest kwantyzowany (pozycja kamery
     co 28 px, zoom/kąt co 1/40), a warstwa ma zapas na krawędziach:
     podczas przesuwania mapy rysujemy tę samą warstwę z przesunięciem
     paralaksy, zamiast wypiekać ją od nowa co klatkę. */
  if(bgArtSoft&&PERF_MOBILE){
    var PAD=36;
    var qtx=Math.round(cam.tx/28)*28, qty=Math.round(cam.ty/28)*28;
    var key=Math.round(STAGE_W)+'x'+Math.round(STAGE_H)+'|'+DPR+'|'+
      qtx+'|'+qty+'|'+Math.round(cam.zoom*40)+'|'+Math.round(cam.angle*40);
    var bgBusy=(typeof dragState!=='undefined'&&dragState)||
      Math.abs(cam.angle-cam.tAngle)>0.002||Math.abs(cam.rotVel||0)>0.02;
    if(_bgCache&&_bgCacheKey!==key&&bgBusy){
      /* podczas przeciągania/obrotu rysujemy starą warstwę z offsetem
         paralaksy; wypiek dopiero, gdy kamera stanie */
      var dx0=-(cam.tx-qtx)*0.085, dy0=-(cam.ty-qty)*0.065;
      ctx.drawImage(_bgCache,-PAD+dx0,-PAD+dy0,STAGE_W+PAD*2,STAGE_H+PAD*2);
      return;
    }
    if(!_bgCache||_bgCacheKey!==key){
      if(_bgCache){ _bgCache.width=0; _bgCache.height=0; } /* zwolnij starą warstwę */
      var c=document.createElement('canvas');
      c.width=Math.max(2,Math.round((STAGE_W+PAD*2)*DPR));
      c.height=Math.max(2,Math.round((STAGE_H+PAD*2)*DPR));
      var g=c.getContext('2d');
      g.scale(DPR,DPR);
      g.translate(PAD,PAD);
      drawBgArt(g);
      _bgCache=c; _bgCacheKey=key; _bgLastKey=key;
    }
    var dx=-(cam.tx-qtx)*0.085, dy=-(cam.ty-qty)*0.065;
    ctx.drawImage(_bgCache,-PAD+dx,-PAD+dy,STAGE_W+PAD*2,STAGE_H+PAD*2);
    return;
  }
  if(drawBgArt(ctx)) return;
  var sun=ctx.createRadialGradient(STAGE_W*0.07,STAGE_H*0.02,8,STAGE_W*0.07,STAGE_H*0.02,STAGE_W*0.8);
  sun.addColorStop(0,'rgba(255,196,116,0.30)'); sun.addColorStop(1,'rgba(255,196,116,0)');
  ctx.fillStyle=sun; ctx.fillRect(0,0,STAGE_W,STAGE_H);
  /* gwiazdy i dwa księżyce Tharune */
  ctx.fillStyle='rgba(255,240,220,0.75)';
  for(var i=0;i<(DETAIL===0?36:70);i++){
    var sx=hash(i,7)*STAGE_W, sy=hash(i,13)*STAGE_H*0.34, sr=hash(i,29)*1.4+0.4;
    ctx.globalAlpha=0.14+0.34*Math.abs(Math.sin(S.t*0.7+i));
    ctx.beginPath(); ctx.arc(sx,sy,sr,0,7); ctx.fill();
  }
  ctx.globalAlpha=1;
  var mx=STAGE_W*(0.90-0.10*Math.sin(cam.angle)),my=STAGE_H*0.10,mr=Math.min(34,STAGE_W*0.035);
  ctx.fillStyle='#e8dcc4'; ctx.beginPath(); ctx.arc(mx,my,mr,0,7); ctx.fill();
  ctx.fillStyle='rgba(180,160,140,0.55)';
  ctx.beginPath(); ctx.arc(mx-mr*0.3,my-mr*0.2,mr*0.18,0,7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx+mr*0.35,my+mr*0.3,mr*0.13,0,7); ctx.fill();
  ctx.strokeStyle='rgba(232,220,196,0.5)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(mx,my,mr*1.7,mr*0.42,-0.32,0,7); ctx.stroke();
  ctx.fillStyle='#cdb8d8'; ctx.beginPath(); ctx.arc(STAGE_W*0.80,STAGE_H*0.055,mr*0.42,0,7); ctx.fill();
  /* dalekie mesy */
  ctx.fillStyle='rgba(96,64,96,0.42)';
  ctx.beginPath(); ctx.moveTo(0,STAGE_H*0.30);
  var peaks=[[0.06,0.20],[0.13,0.27],[0.22,0.16],[0.30,0.25],[0.72,0.18],[0.80,0.26],[0.90,0.15],[1,0.24]];
  peaks.forEach(function(pp){ ctx.lineTo(STAGE_W*pp[0],STAGE_H*pp[1]); ctx.lineTo(STAGE_W*(pp[0]+0.035),STAGE_H*0.30); });
  ctx.lineTo(STAGE_W,STAGE_H*0.30); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(74,48,74,0.36)';
  ctx.beginPath(); ctx.moveTo(0,STAGE_H*0.36);
  for(var j=0;j<=10;j++) ctx.lineTo(STAGE_W*j/10,STAGE_H*(0.33+0.035*Math.sin(j*1.7)));
  ctx.lineTo(STAGE_W,STAGE_H*0.42); ctx.lineTo(0,STAGE_H*0.42); ctx.closePath(); ctx.fill();
}
/* Złota godzina + mgiełka + winieta to cztery pełnoekranowe wypełnienia
   gradientem co klatkę — na telefonie czysty overdraw. Wypiekamy je raz
   w jedną warstwę (na telefonie w połowie rozdzielczości, gradienty są
   miękkie) i rysujemy jednym drawImage; odświeża się tylko przy zmianie
   rozmiaru planszy. Wygląd identyczny, koszt ~1/4. */
var _atmoCache=null,_atmoKey='';
function atmosphereOverlay(){
  var key=Math.round(STAGE_W)+'x'+Math.round(STAGE_H);
  if(_atmoCache&&_atmoKey===key) return _atmoCache;
  if(_atmoCache){ _atmoCache.width=0; _atmoCache.height=0; }
  var k=PERF_MOBILE?0.5:1;
  var w=Math.max(2,Math.round(STAGE_W*k)), h=Math.max(2,Math.round(STAGE_H*k));
  var c=document.createElement('canvas'); c.width=w; c.height=h;
  var g=c.getContext('2d');
  g.scale(k,k);
  var gold=g.createRadialGradient(STAGE_W*0.08,STAGE_H*0.02,10,STAGE_W*0.08,STAGE_H*0.02,STAGE_W*0.95);
  gold.addColorStop(0,'rgba(255,196,110,0.20)'); gold.addColorStop(0.55,'rgba(255,160,80,0.07)'); gold.addColorStop(1,'rgba(255,140,60,0)');
  g.fillStyle=gold; g.fillRect(0,0,STAGE_W,STAGE_H);
  g.fillStyle='rgba(255,170,80,0.05)'; g.fillRect(0,0,STAGE_W,STAGE_H);
  /* mgiełka atmosferyczna słabsza niż dawniej: przy silniejszej
     budynki u góry kadru wyglądały, jakby stały za mgłą wojny,
     a własne budynki mają być zawsze jasne */
  var haze=g.createLinearGradient(0,0,0,STAGE_H*0.55);
  haze.addColorStop(0,'rgba(242,208,172,0.08)');
  haze.addColorStop(1,'rgba(242,208,172,0)');
  g.fillStyle=haze; g.fillRect(0,0,STAGE_W,STAGE_H*0.55);
  var vg=g.createRadialGradient(STAGE_W/2,STAGE_H/2,STAGE_H*0.42,STAGE_W/2,STAGE_H/2,STAGE_W*0.72);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(12,5,2,0.22)');
  g.fillStyle=vg; g.fillRect(0,0,STAGE_W,STAGE_H);
  _atmoCache=c; _atmoKey=key;
  return c;
}
function tileQuadPath(x,y,inset){
  var i=inset==null?0.5:inset;
  var a=iso(x-i,y-i),b=iso(x+i,y-i),c=iso(x+i,y+i),d=iso(x-i,y+i);
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(d[0],d[1]); ctx.closePath();
  return [a,b,c,d];
}

/* ---------- malowany teren: tekstury na poziomie sprite'ów budynków ----------
   Plansza NIE jest już rysowana romb po rombie. Cała powierzchnia gruntu
   (płyty piaskowca płaskowyżu, popielisko, bruk dróg, podwórka, osypiska,
   plamy żaropyłu) jest wypiekana raz w jedną ciągłą warstwę w przestrzeni
   świata z malowanych tekstur (assets/tex-*.webp, ten sam styl i paleta co
   budynki), a co klatkę rysowana jednym przekształceniem afinicznym rzutu
   izometrycznego — więc obraca się z kamerą, nie ma szwów kafli i jest
   szybka. Warstwa odświeża się tylko, gdy zmieni się droga albo budynek.
   Klify (ściany pionowe) rysowane są co klatkę z tekstury warstw skalnych,
   bo ich widoczność zależy od kąta kamery. Roślinność i głazy to malowane
   sprite'y (assets/prop-*.webp) w sortowaniu głębi razem z jednostkami. */
var TERRAIN_TS = 96; /* px na kafel w wypieczonej warstwie */
var terrainCanvas = null, propCache = null;
var terrainBase = null, terrainBaseKey = '', terrainTsCap = 96, terrainLastBake = 0;
function desiredTerrainTS(){
  var w=(typeof STAGE_W!=='undefined'&&STAGE_W)||900;
  /* plansza 48×34: niższy TS trzyma wypiek w tej samej pamięci co
     dawniej 32×23 — telefon nie płaci za większą mapę przycinkami */
  var ts=w<=700?40:(w<=1150?52:64);
  if(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4) ts=Math.min(ts,52);
  /* ♾ mapa endless rośnie chunkami: rozdzielczość wypieku spada
     z polem mapy, więc canvas terenu trzyma stałą pamięć telefonu */
  if(GW*GH>48*34) ts=Math.max(22,Math.round(ts*Math.sqrt(48*34/(GW*GH))));
  return Math.min(ts,terrainTsCap);
}
function bakeCanvas(w,h){ var c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function blurredCopy(c,px){
  /* miękka maska przez pomniejszenie i powiększenie: na telefonie
     ctx.filter blur na warstwie 3000x2300 przycinał grę przy każdej drodze */
  var f=Math.max(2,px*0.85);
  var sw=Math.max(8,Math.ceil(c.width/f)), sh=Math.max(8,Math.ceil(c.height/f));
  var small=bakeCanvas(sw,sh), sg=small.getContext('2d');
  sg.imageSmoothingEnabled=true;
  sg.drawImage(c,0,0,sw,sh);
  var mid=bakeCanvas(Math.ceil(c.width/2),Math.ceil(c.height/2)), mg2=mid.getContext('2d');
  mg2.imageSmoothingEnabled=true;
  mg2.drawImage(small,0,0,mid.width,mid.height);
  var out=bakeCanvas(c.width,c.height), g=out.getContext('2d');
  g.imageSmoothingEnabled=true;
  g.drawImage(mid,0,0,out.width,out.height);
  small.width=0; small.height=0; mid.width=0; mid.height=0; /* pośrednie zwolnione od razu */
  return out;
}
function tintedMask(mask,color){
  var c=bakeCanvas(mask.width,mask.height), g=c.getContext('2d');
  g.fillStyle=color; g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='destination-in'; g.drawImage(mask,0,0);
  mask.width=0; mask.height=0; /* maska pośrednia nie żyje dłużej niż wypiek */
  return c;
}
function fillTexture(g,name,color,repTiles,W,H,phaseX,phaseY){
  if(!texReady(name)){ g.fillStyle=color; g.fillRect(0,0,W,H); return; }
  var rep=repTiles*TERRAIN_TS, img=TEX[name];
  var sx=-(((phaseX||0)%rep)+rep)%rep, sy=-(((phaseY||0)%rep)+rep)%rep;
  for(var y=sy;y<H;y+=rep) for(var x=sx;x<W;x+=rep)
    g.drawImage(img,x,y,rep+1,rep+1);
}
function bakeBlotches(g,W,H,count,colors,seedBase,offX,offY,fullW,fullH){
  /* offX/offY/fullW/fullH: wypiek fragmentu planszy (patch) rysuje te
     same plamy w tych samych miejscach co wypiek całości */
  for(var i=0;i<count;i++){
    var bx=hash(i*1.71+seedBase,seedBase)*(fullW||W)-(offX||0),
        by=hash(seedBase,i*2.33+seedBase)*(fullH||H)-(offY||0);
    var br=(1.1+hash(i*3.1,seedBase*2)*3.4)*TERRAIN_TS;
    var col=colors[i%colors.length];
    var grad=g.createRadialGradient(bx,by,br*0.1,bx,by,br);
    grad.addColorStop(0,col+(0.05+hash(i,seedBase)*0.06)+')');
    grad.addColorStop(1,col+'0)');
    g.fillStyle=grad;
    g.beginPath(); g.ellipse(bx,by,br,br*(0.55+hash(i*7,seedBase)*0.4),hash(i,seedBase*3)*3,0,7); g.fill();
  }
}
function bakeTerrainBase(W,H,TS){
  var x, y, i;
  function X(wx){ return (wx+1)*TS; }
  function Y(wy){ return (wy+1)*TS; }
  var main=bakeCanvas(W,H), g=main.getContext('2d');

  /* 1. popielisko: malowany piasek z falami wiatru na całej planszy */
  fillTexture(g,'sand','#d9ab70',5.2,W,H,0,0);
  g.fillStyle='rgba(244,226,194,0.10)'; g.fillRect(0,0,W,H);
  bakeBlotches(g,W,H,64,['rgba(196,138,84,','rgba(236,208,168,','rgba(168,118,96,','rgba(128,146,134,'],11.3);

  /* 2. plamy żaropyłu: rozgrzany, pomarańczowy piasek pod złożami */
  for(y=0;y<GH;y++) for(x=0;x<GW;x++){
    if(!spiceMax[y][x]) continue;
    var scx=X(x), scy=Y(y);
    var sg=g.createRadialGradient(scx,scy,TS*0.08,scx,scy,TS*0.85);
    sg.addColorStop(0,'rgba(255,132,36,0.34)');
    sg.addColorStop(0.55,'rgba(255,120,30,0.16)');
    sg.addColorStop(1,'rgba(255,120,30,0)');
    g.fillStyle=sg;
    g.beginPath(); g.ellipse(scx,scy,TS*0.85,TS*0.85,0,0,7); g.fill();
    for(i=0;i<26;i++){
      var px=scx+(hash(x*17+i,y*7)-0.5)*TS*1.1, py=scy+(hash(x*7,y*17+i)-0.5)*TS*1.1;
      g.fillStyle=i%3?'rgba(255,150,50,0.55)':'rgba(214,92,18,0.55)';
      g.beginPath(); g.arc(px,py,1.4+hash(i,x+y)*2.4,0,7); g.fill();
    }
  }

  /* 2b. doliny popieliska: ciemniejszy, ubity piasek w zagłębieniach */
  for(y=0;y<GH;y++) for(x=0;x<GW;x++){
    if(!valleyMask[y]||!valleyMask[y][x]||rock[y][x]) continue;
    var vg=g.createRadialGradient(X(x),Y(y),TS*0.06,X(x),Y(y),TS*0.72);
    vg.addColorStop(0,'rgba(96,62,38,0.30)');
    vg.addColorStop(1,'rgba(96,62,38,0)');
    g.fillStyle=vg;
    g.beginPath(); g.ellipse(X(x),Y(y),TS*0.72,TS*0.72,0,0,7); g.fill();
  }
  /* 3. płaskowyż: maska skały o poszarpanym brzegu, cień i płyty piaskowca */
  var rockMask=bakeCanvas(W,H), mg=rockMask.getContext('2d');
  mg.fillStyle='#fff';
  for(y=0;y<GH;y++) for(x=0;x<GW;x++){
    if(!rock[y][x]) continue;
    mg.beginPath();
    var corners=[[-0.54,-0.54],[0.54,-0.54],[0.54,0.54],[-0.54,0.54]];
    corners.forEach(function(cn,ci){
      var jx=(hash(x*5+ci*3,y*3)-0.5)*0.13, jy=(hash(x*3,y*5+ci*3)-0.5)*0.13;
      var vx=X(x+cn[0]+jx), vy=Y(y+cn[1]+jy);
      if(ci===0) mg.moveTo(vx,vy); else mg.lineTo(vx,vy);
    });
    mg.closePath(); mg.fill();
  }
  /* miękki cień płaskowyżu na popielisku + przyciemnienie u podnóża */
  g.drawImage(tintedMask(blurredCopy(rockMask,26),'rgba(96,60,34,0.34)'),0,0);
  g.drawImage(tintedMask(blurredCopy(rockMask,13),'rgba(70,42,24,0.40)'),TS*0.10,TS*0.16);
  var rockLayer=bakeCanvas(W,H), rg=rockLayer.getContext('2d');
  fillTexture(rg,'rock','#a06a3c',5.4,W,H,137,89);
  rg.fillStyle='rgba(124,58,28,0.13)'; rg.fillRect(0,0,W,H);
  bakeBlotches(rg,W,H,46,['rgba(150,84,44,','rgba(238,196,140,','rgba(110,90,84,','rgba(64,120,110,'],27.9);
  for(i=0;i<110;i++){ /* nawiany pył osiadający na płytach skały */
    var dux=hash(i*1.93,31.7)*W, duy=hash(37.1,i*1.61)*H, dur=(0.35+hash(i,43.3)*0.9)*TS;
    var dug=rg.createRadialGradient(dux,duy,dur*0.1,dux,duy,dur);
    dug.addColorStop(0,'rgba(238,210,168,'+(0.10+hash(i,47.9)*0.13)+')');
    dug.addColorStop(1,'rgba(238,210,168,0)');
    rg.fillStyle=dug;
    rg.beginPath(); rg.ellipse(dux,duy,dur,dur*0.6,hash(i,53.1)*3,0,7); rg.fill();
  }
  rg.globalCompositeOperation='destination-in';
  rg.drawImage(blurredCopy(rockMask,4),0,0);
  g.drawImage(rockLayer,0,0);
  /* canvasy pośrednie wypieku (1960×1400 na telefonie) zwalniamy
     od razu, nie zostawiamy ich GC/GPU do nieokreślonego czasu */
  rockLayer.width=0; rockLayer.height=0;
  rockMask.width=0; rockMask.height=0;

  /* 4. brzeg płaskowyżu: osypisko kamieni, nawiany popiół, ciemna szczelina */
  var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  for(y=0;y<GH;y++) for(x=0;x<GW;x++){
    if(!rock[y][x]) continue;
    dirs.forEach(function(d,di){
      var nx=x+d[0], ny=y+d[1];
      if(inMap(nx,ny)&&rock[ny][nx]) return;
      var ax=X(x+d[0]*0.5-d[1]*0.5), ay=Y(y+d[1]*0.5-d[0]*0.5);
      var bx=X(x+d[0]*0.5+d[1]*0.5), by=Y(y+d[1]*0.5+d[0]*0.5);
      g.strokeStyle='rgba(66,40,22,0.38)'; g.lineWidth=3; g.lineCap='round';
      g.beginPath(); g.moveTo(ax,ay); g.lineTo(bx,by); g.stroke();
      g.strokeStyle='rgba(255,232,196,0.30)'; g.lineWidth=1.6;
      g.beginPath(); g.moveTo(ax-d[0]*3,ay-d[1]*3); g.lineTo(bx-d[0]*3,by-d[1]*3); g.stroke();
      for(var si=0;si<9;si++){
        var t=hash(x*11+si*3+di,y*7+si), off=0.04+hash(si*7+di,x+y)*0.30;
        var sx2=ax+(bx-ax)*t+d[0]*off*TS, sy2=ay+(by-ay)*t+d[1]*off*TS;
        var sr=(0.028+hash(si,x*3+y)*0.05)*TS*(1-off*1.4);
        g.fillStyle=['#8a6a52','#6e5040','#a8846a','#7a4a34'][si%4];
        g.beginPath(); g.ellipse(sx2,sy2,sr,sr*0.72,hash(si,di)*3,0,7); g.fill();
        g.fillStyle='rgba(255,240,214,0.35)';
        g.beginPath(); g.ellipse(sx2-sr*0.3,sy2-sr*0.3,sr*0.42,sr*0.28,0,0,7); g.fill();
      }
      for(var ai=0;ai<5;ai++){
        var at=hash(x*7+ai+di*3,y*11+ai), aoff=0.05+hash(ai*5,x-y)*0.26;
        var axx=ax+(bx-ax)*at-d[0]*aoff*TS, ayy=ay+(by-ay)*at-d[1]*aoff*TS;
        g.fillStyle='rgba(234,206,168,'+(0.16+hash(ai,x+y)*0.20)+')';
        g.beginPath(); g.ellipse(axx,ayy,TS*0.13,TS*0.09,hash(ai,di)*3,0,7); g.fill();
      }
    });
  }

  /* 7. drobnica: żwir, kamyki, suche źdźbła, spękania popieliska */
  for(i=0;i<1500;i++){
    var gx=hash(i*1.37,3.1)*(GW-0.4)+0.2, gy=hash(7.7,i*1.91)*(GH-0.4)+0.2;
    var tx=Math.round(gx), ty=Math.round(gy);
    if(!inMap(tx,ty)) continue;
    var onRock=rock[ty][tx];
    if(i%5===0&&!onRock&&!spiceMax[ty][tx]){
      /* kępka suchych źdźbeł */
      g.strokeStyle='rgba(168,128,62,0.55)'; g.lineWidth=1.6; g.lineCap='round';
      for(var bl=-2;bl<=2;bl++){
        g.beginPath(); g.moveTo(X(gx)+bl*2.2,Y(gy));
        g.quadraticCurveTo(X(gx)+bl*3.4,Y(gy)-TS*0.09,X(gx)+bl*5,Y(gy)-TS*0.13+Math.abs(bl)*2);
        g.stroke();
      }
    } else {
      var pr=(0.016+hash(i,9.3)*0.034)*TS;
      g.fillStyle=onRock?(i%3?'rgba(70,44,26,0.40)':'rgba(255,238,206,0.32)')
                        :(i%3?'rgba(122,88,62,0.42)':'rgba(255,246,224,0.40)');
      g.beginPath(); g.ellipse(X(gx),Y(gy),pr,pr*0.7,hash(i,4.4)*3,0,7); g.fill();
    }
  }
  for(i=0;i<46;i++){
    var kx=hash(i*2.71,13.7)*(GW-1)+0.5, ky=hash(17.3,i*1.53)*(GH-1)+0.5;
    if(!inMap(Math.round(kx),Math.round(ky))||rock[Math.round(ky)][Math.round(kx)]) continue;
    g.strokeStyle='rgba(110,78,58,0.30)'; g.lineWidth=1.7; g.lineCap='round';
    g.beginPath(); g.moveTo(X(kx-0.3),Y(ky-0.18));
    g.lineTo(X(kx-0.06),Y(ky+0.03)); g.lineTo(X(kx+0.16),Y(ky-0.12)); g.lineTo(X(kx+0.34),Y(ky+0.10));
    g.stroke();
  }

  /* 7b. klimat planszy: każda misja ma własną barwę ziemi, żeby plansze
     różniły się od pierwszego spojrzenia, nie tylko układem skały */
  var scTint=(typeof S!=='undefined'&&S&&SCENARIOS[S.scenario])?SCENARIOS[S.scenario].tint:null;
  if(scTint){ g.fillStyle=scTint; g.fillRect(0,0,W,H); }
  /* 7c. świat za bramą barwi całą planszę (moduł 25): wodny turkusem,
     zielony zielenią, lodowy bielą, wulkaniczny czerwienią; misja 9
     miesza cztery światy ćwiartkami — łączenie lenna widać na ziemi.
     Wypiekane raz w bazę terenu, zero kosztu na klatkę. */
  var biomeNow=(typeof S!=='undefined'&&S)?S.biome:null;
  if(biomeNow==='zlaczone'&&typeof BIOMES!=='undefined'){
    [['wodny',0,0],['zielony',W/2,0],['lodowy',0,H/2],['wulkaniczny',W/2,H/2]]
    .forEach(function(q){
      g.fillStyle=BIOMES[q[0]].tint; g.fillRect(q[1],q[2],W/2,H/2);
    });
    g.fillStyle=BIOMES.zlaczone.tint; g.fillRect(0,0,W,H);
  } else if(biomeNow&&typeof BIOMES!=='undefined'&&BIOMES[biomeNow]){
    g.fillStyle=BIOMES[biomeNow].tint; g.fillRect(0,0,W,H);
  }

  /* 8. przyciemnienie brzegów planszy i przycięcie do prostokąta mesy */
  var edge=TS*0.9;
  [[0,0,0,edge],[0,H,0,H-edge]].forEach(function(gr){
    var lg=g.createLinearGradient(gr[0],gr[1],gr[2],gr[3]);
    lg.addColorStop(0,'rgba(50,30,20,0.30)'); lg.addColorStop(1,'rgba(50,30,20,0)');
    g.fillStyle=lg; g.fillRect(0,Math.min(gr[1],gr[3]),W,edge);
  });
  [[0,0,edge,0],[W,0,W-edge,0]].forEach(function(gr){
    var lg=g.createLinearGradient(gr[0],gr[1],gr[2],gr[3]);
    lg.addColorStop(0,'rgba(50,30,20,0.30)'); lg.addColorStop(1,'rgba(50,30,20,0)');
    g.fillStyle=lg; g.fillRect(Math.min(gr[0],gr[2]),0,edge,H);
  });
  var clipMask=bakeCanvas(W,H), cmg=clipMask.getContext('2d');
  cmg.fillStyle='#fff';
  cmg.fillRect(X(-0.5),Y(-0.5),GW*TS,GH*TS);
  g.globalCompositeOperation='destination-in';
  g.drawImage(blurredCopy(clipMask,2),0,0);
  g.globalCompositeOperation='source-over';
  clipMask.width=0; clipMask.height=0;

  return main;
}
/* ---------- przyrostowy wypiek terenu ----------
   Droga albo budynek nie wypieka już całej planszy (kilka warstw
   pełnoplanszowych canvasów = hitch przy budowie na telefonie).
   Trzymamy migawkę dróg i budynków z ostatniego wypieku; przy zmianie
   przerysowujemy tylko prostokąt wokół zmiany: baza, drogi i podwórka
   w tym obszarze, w tej samej kolejności co wypiek całości. Pełen
   wypiek zostaje na start scenariusza, zmianę rozdzielczości i
   wczytanie tekstury drogi. Podwórko (apron) budynku jest cache'owane
   per budynek, aureola to współdzielony sprite gradientu. */
var _bakedRoads=null,_bakedBldgs=null,_bakedTS=0,_bakedRoadTex=null;
var _apronCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
var _terrainHaloSprite=null;
function terrainHaloSprite(){
  if(_terrainHaloSprite) return _terrainHaloSprite;
  var c=bakeCanvas(192,192), g=c.getContext('2d');
  var gr=g.createRadialGradient(96,96,26,96,96,96);
  gr.addColorStop(0,'rgba(104,76,46,0.30)');
  gr.addColorStop(1,'rgba(104,76,46,0)');
  g.fillStyle=gr; g.beginPath(); g.arc(96,96,96,0,7); g.fill();
  _terrainHaloSprite=c; return c;
}
function buildingApronCanvas(b,TS,ox,oy){
  var size=Math.ceil(2.55*TS);
  var key='apron2|'+TS+'|'+(texReady('road')?1:0)+'|'+b.x+','+b.y;
  if(_apronCache){
    var hit=_apronCache.get(b);
    if(hit&&hit.key===key) return hit.canvas;
  }
  var apron=bakeCanvas(size,size), apg=apron.getContext('2d');
  fillTexture(apg,'road','#8a6a48',1.65,size,size,ox,oy);
  apg.globalCompositeOperation='destination-in';
  apg.fillStyle='#fff'; apg.beginPath();
  var inset=(1.275-1.15)*TS;
  if(apg.roundRect) apg.roundRect(inset,inset,2.30*TS,2.30*TS,0.30*TS);
  else apg.rect(inset,inset,2.30*TS,2.30*TS);
  apg.fill();
  if(_apronCache) _apronCache.set(b,{key:key,canvas:apron});
  return apron;
}
function drawBuildingApron(g,b,TS){
  var cx=b.x+0.5, cy=b.y+0.5;
  var px=(cx+1)*TS, py=(cy+1)*TS;
  g.drawImage(terrainHaloSprite(),px-TS*1.3,py-TS*1.3,TS*2.6,TS*2.6);
  var ox=(cx-1.275+1)*TS, oy=(cy-1.275+1)*TS;
  g.globalAlpha=0.24;
  g.drawImage(buildingApronCanvas(b,TS,ox,oy),ox,oy);
  g.globalAlpha=1;
}
function drawRoadsLayer(g,TS,W,H,clip){
  var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  function X(wx){ return (wx+1)*TS; }
  function Y(wy){ return (wy+1)*TS; }
  var roadTiles=Object.keys(S.roads).map(function(k){
    var p=k.split(','); return [parseInt(p[0],10),parseInt(p[1],10)];
  });
  if(clip){
    var ex=TS*1.3;
    roadTiles=roadTiles.filter(function(t){
      var px=X(t[0]), py=Y(t[1]);
      return px>=clip.x-ex&&px<=clip.x+clip.w+ex&&py>=clip.y-ex&&py<=clip.y+clip.h+ex;
    });
  }
  if(!roadTiles.length) return;
  var ox0=clip?clip.x:0, oy0=clip?clip.y:0;
  var mw=clip?clip.w:W, mh=clip?clip.h:H;
  var roadMask=bakeCanvas(mw,mh), rmg=roadMask.getContext('2d');
  rmg.fillStyle='#fff';
  function maskRect(cx,cy,w,h,r){
    var rx=X(cx-w/2)-ox0, ry=Y(cy-h/2)-oy0, rw=w*TS, rh=h*TS, rr=r*TS;
    rmg.beginPath();
    if(rmg.roundRect) rmg.roundRect(rx,ry,rw,rh,rr); else rmg.rect(rx,ry,rw,rh);
    rmg.fill();
  }
  roadTiles.forEach(function(t){
    maskRect(t[0],t[1],0.92,0.92,0.20);
    if(isRoad(t[0]+1,t[1])) maskRect(t[0]+0.5,t[1],1.0,0.90,0.10);
    if(isRoad(t[0],t[1]+1)) maskRect(t[0],t[1]+0.5,0.90,1.0,0.10);
  });
  /* aureola ubitej ziemi pod brukiem */
  g.drawImage(tintedMask(blurredCopy(roadMask,13),'rgba(72,48,28,0.68)'),ox0,oy0);
  var roadLayer=bakeCanvas(mw,mh), rdg=roadLayer.getContext('2d');
  fillTexture(rdg,'road','#8a6a48',1.65,mw,mh,53+ox0,31+oy0);
  rdg.fillStyle='rgba(74,48,28,0.18)'; rdg.fillRect(0,0,mw,mh);
  bakeBlotches(rdg,mw,mh,30,['rgba(70,48,28,','rgba(240,214,170,'],41.7,ox0,oy0,W,H);
  rdg.globalCompositeOperation='destination-in';
  rdg.drawImage(blurredCopy(roadMask,3),0,0);
  g.drawImage(roadLayer,ox0,oy0);
  roadLayer.width=0; roadLayer.height=0;
  roadMask.width=0; roadMask.height=0;
  /* koleiny wozów i wytarty środek, wzdłuż połączeń sieci */
  g.lineCap='round';
  roadTiles.forEach(function(t){
    [[1,0],[0,1]].forEach(function(d){
      if(!isRoad(t[0]+d[0],t[1]+d[1])) return;
      [-0.17,0.17].forEach(function(off){
        g.strokeStyle='rgba(52,34,18,0.44)'; g.lineWidth=TS*0.09;
        g.beginPath();
        g.moveTo(X(t[0]-d[1]*off),Y(t[1]-d[0]*off));
        g.lineTo(X(t[0]+d[0]-d[1]*off),Y(t[1]+d[1]-d[0]*off));
        g.stroke();
        g.strokeStyle='rgba(255,240,210,0.13)'; g.lineWidth=TS*0.03;
        g.beginPath();
        g.moveTo(X(t[0]-d[1]*(off-0.045)),Y(t[1]-d[0]*(off-0.045)));
        g.lineTo(X(t[0]+d[0]-d[1]*(off-0.045)),Y(t[1]+d[1]-d[0]*(off-0.045)));
        g.stroke();
      });
      g.strokeStyle='rgba(246,226,188,0.08)'; g.lineWidth=TS*0.16;
      g.beginPath(); g.moveTo(X(t[0]),Y(t[1])); g.lineTo(X(t[0]+d[0]),Y(t[1]+d[1])); g.stroke();
    });
    /* kamienne krawężniki tam, gdzie droga się kończy z boku */
    dirs.forEach(function(d,di){
      if(isRoad(t[0]+d[0],t[1]+d[1])) return;
      for(var ei=0;ei<4;ei++){
        var et=-0.34+ei*0.23+(hash(t[0]*7+ei,t[1]+di)-0.5)*0.05;
        var ex2=X(t[0]+d[0]*0.47+(d[1]?et:0)), ey2=Y(t[1]+d[1]*0.47+(d[0]?et:0));
        var er=TS*(0.045+hash(ei,t[0]+t[1])*0.02);
        g.fillStyle=(ei+di)%2?'#8a7458':'#6e5844';
        g.beginPath(); g.ellipse(ex2,ey2,er,er*0.78,hash(ei,di)*3,0,7); g.fill();
        g.fillStyle='rgba(255,242,216,0.40)';
        g.beginPath(); g.ellipse(ex2-er*0.3,ey2-er*0.32,er*0.45,er*0.3,0,0,7); g.fill();
      }
    });
  });
}
function drawPassBoulders(g,TS){
  function X(wx){ return (wx+1)*TS; }
  function Y(wy){ return (wy+1)*TS; }
  passTiles.forEach(function(t,pi){
    if(pi!==0) return;
    [[-0.15,-1.15],[0.25,1.15]].forEach(function(off){
      var px=X(t[0]+off[0]), py=Y(t[1]+off[1]);
      for(var si2=0;si2<5;si2++){
        var sr2=(0.10+hash(si2,pi+off[1])*0.13)*TS;
        var sx3=px+(hash(si2*3,off[1])-0.5)*TS*0.55, sy3=py+(hash(si2,off[0]*7)-0.5)*TS*0.4;
        g.fillStyle=['#7a5a44','#5f4636','#93765a'][si2%3];
        g.beginPath(); g.ellipse(sx3,sy3,sr2,sr2*0.78,hash(si2,9)*3,0,7); g.fill();
        g.fillStyle='rgba(255,240,214,0.38)';
        g.beginPath(); g.ellipse(sx3-sr2*0.3,sy3-sr2*0.32,sr2*0.45,sr2*0.3,0,0,7); g.fill();
      }
    });
  });
}
function bakeTerrain(){
  if(!S||!rock.length) return;
  var bakeT0=performance.now();
  TERRAIN_TS=desiredTerrainTS();
  var TS=TERRAIN_TS, W=(GW+1)*TS, H=(GH+1)*TS;
  /* baza (piasek, skała, złoża, drobnica) nie zmienia się w trakcie gry:
     wypiekana raz na scenariusz, potem tylko drogi i podwórka na wierzchu */
  var baseKey=S.scenario+'|'+(S.biome||'')+'|'+TS+'|'+GW+'x'+GH+'|'+(S.endless?S.endless.seed:'')+
    '|'+(texReady('sand')?1:0)+(texReady('rock')?2:0);
  var baseChanged=!terrainBase||terrainBaseKey!==baseKey;
  if(baseChanged){
    var _oldBase=terrainBase;
    terrainBase=bakeTerrainBase(W,H,TS);
    if(_oldBase&&_oldBase!==terrainBase){ _oldBase.width=0; _oldBase.height=0; }
    terrainBaseKey=baseKey;
    buildPropCache();
  }
  var roadTex=texReady('road')?1:0;
  var canPatch=!!(terrainCanvas&&!baseChanged&&_bakedTS===TS&&_bakedRoads&&
    _bakedRoadTex===roadTex&&terrainCanvas.width===W&&terrainCanvas.height===H);
  var changed=[];
  if(canPatch){
    var k,p;
    for(k in S.roads) if(!_bakedRoads[k]){ p=k.split(','); changed.push([+p[0],+p[1]]); }
    for(k in _bakedRoads) if(!S.roads[k]){ p=k.split(','); changed.push([+p[0],+p[1]]); }
    var curB={};
    S.buildings.forEach(function(b){ curB[b.type+','+b.x+','+b.y]=true; });
    for(k in curB) if(!_bakedBldgs[k]){ p=k.split(','); changed.push([+p[1]+0.5,+p[2]+0.5]); }
    for(k in _bakedBldgs) if(!curB[k]){ p=k.split(','); changed.push([+p[1]+0.5,+p[2]+0.5]); }
  }
  if(canPatch&&changed.length){
    /* patch: tylko okolica zmiany (margines na aureolę drogi,
       koleiny do sąsiada, krawężniki i podwórko budynku) */
    var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
    changed.forEach(function(t){
      if(t[0]<minX)minX=t[0]; if(t[0]>maxX)maxX=t[0];
      if(t[1]<minY)minY=t[1]; if(t[1]>maxY)maxY=t[1];
    });
    var rx=Math.max(0,Math.floor((minX-2.7+1)*TS));
    var ry=Math.max(0,Math.floor((minY-2.7+1)*TS));
    var rx2=Math.min(W,Math.ceil((maxX+2.7+1)*TS));
    var ry2=Math.min(H,Math.ceil((maxY+2.7+1)*TS));
    var rect={x:rx,y:ry,w:rx2-rx,h:ry2-ry};
    var g=terrainCanvas.getContext('2d');
    g.save();
    g.beginPath(); g.rect(rect.x,rect.y,rect.w,rect.h); g.clip();
    g.drawImage(terrainBase,rect.x,rect.y,rect.w,rect.h,rect.x,rect.y,rect.w,rect.h);
    drawRoadsLayer(g,TS,W,H,rect);
    drawPassBoulders(g,TS);
    S.buildings.forEach(function(b){
      var px=(b.x+1.5)*TS, py=(b.y+1.5)*TS, r=TS*1.6;
      if(px+r<rect.x||px-r>rect.x+rect.w||py+r<rect.y||py-r>rect.y+rect.h) return;
      drawBuildingApron(g,b,TS);
    });
    g.restore();
  } else if(!canPatch){
    var main=bakeCanvas(W,H), mg=main.getContext('2d');
    mg.drawImage(terrainBase,0,0);
    drawRoadsLayer(mg,TS,W,H,null);
    drawPassBoulders(mg,TS);
    S.buildings.forEach(function(b){ drawBuildingApron(mg,b,TS); });
    if(terrainCanvas&&terrainCanvas!==main){ terrainCanvas.width=0; terrainCanvas.height=0; }
    terrainCanvas=main;
    if(!propCache) buildPropCache();
  }
  /* migawka do następnego patcha */
  _bakedRoads={};
  for(var rk in S.roads) _bakedRoads[rk]=true;
  _bakedBldgs={};
  S.buildings.forEach(function(b){ _bakedBldgs[b.type+','+b.x+','+b.y]=true; });
  _bakedTS=TS; _bakedRoadTex=roadTex;
  terrainDirty=false;
  terrainLastBake=performance.now();
  /* adaptacja: jeśli wypiek dalej przycina, zejdź z rozdzielczością */
  if(terrainLastBake-bakeT0>240&&terrainTsCap>40){
    terrainTsCap-=12; terrainDirty=true;
  }
}
function drawGroundPlane(){
  if(terrainDirty&&(!terrainCanvas||performance.now()-terrainLastBake>140)) bakeTerrain();
  if(!terrainCanvas||!terrainCanvas.width||!terrainCanvas.height){
    terrainCanvas=null; terrainDirty=true; return;
  }
  var p0=iso(-1,-1), px=iso(0,-1), py=iso(-1,0);
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.transform((px[0]-p0[0])/TERRAIN_TS,(px[1]-p0[1])/TERRAIN_TS,
                (py[0]-p0[0])/TERRAIN_TS,(py[1]-p0[1])/TERRAIN_TS,p0[0],p0[1]);
  /* tylko wycinek wypieku w kadrze (margines kafla na aureole):
     wypiek terenu telefonu to ~2000×1440, a przy zbliżeniu na
     osadę ekran pokazuje jego mały fragment — rysowanie całości
     co klatkę to czysty overdraw i próbkowanie tekstury poza
     kadrem. Wycinek w tych samych współrzędnych, wygląd bez zmian. */
  var tsx=clamp((_viewMinX+0.2)*TERRAIN_TS,0,terrainCanvas.width);
  var tsy=clamp((_viewMinY+0.2)*TERRAIN_TS,0,terrainCanvas.height);
  var tsx2=clamp((_viewMaxX+1.8)*TERRAIN_TS,0,terrainCanvas.width);
  var tsy2=clamp((_viewMaxY+1.8)*TERRAIN_TS,0,terrainCanvas.height);
  if(tsx2>tsx&&tsy2>tsy)
    ctx.drawImage(terrainCanvas,tsx,tsy,tsx2-tsx,tsy2-tsy,tsx,tsy,tsx2-tsx,tsy2-tsy);
  ctx.restore();
}

/* ---------- klify: ściany warstw skalnych pod płaskowyżem i mesą ---------- */
var _cliffGradCache={};
function drawCliffSegment(A,B,height,along,dirKey,tiles){
  var dx=B[0]-A[0], dy=B[1]-A[1], len=Math.sqrt(dx*dx+dy*dy);
  if(len<2) return;
  /* segment całkowicie poza kadrem (współrzędne bazowe planszy) */
  if(Math.max(A[0],B[0])<_baseMinX||Math.min(A[0],B[0])>_baseMaxX||
     Math.max(A[1],B[1])+height<_baseMinY||Math.min(A[1],B[1])>_baseMaxY) return;
  var nx=-dy/len, ny=dx/len;
  if(ny<0){ nx=-nx; ny=-ny; } /* normalna na zewnątrz, w dół ekranu */
  var shadeF=clamp(0.96-nx*0.32,0.60,1.14); /* światło z lewej-góry */
  ctx.save();
  ctx.transform(dx,dy,0,height,A[0],A[1]);
  if(texReady('cliff')){
    /* scalony segment kilku kafli bierze proporcjonalnie szerszy wycinek
       tekstury, więc warstwy skalne nie rozciągają się w poziomie */
    var img=TEX.cliff, sw=Math.min(560,240*(tiles||1)), sh=220;
    /* ciągłość warstw wzdłuż ściany: sąsiednie segmenty biorą sąsiednie
       fragmenty tekstury, zamiast losowych wycinków ze szwami co kafel */
    var rangeX=Math.max(1,img.naturalWidth-sw), rangeY=Math.max(1,img.naturalHeight-sh);
    var sx=((along*118)%rangeX+rangeX)%rangeX;
    var sy=(dirKey*71+hash(dirKey,1.3)*24)%rangeY;
    ctx.drawImage(img,sx,sy,sw,sh,-0.03,-0.02,1.06,1.04);
  } else {
    ctx.fillStyle='#8a5638'; ctx.fillRect(0,0,1,1);
  }
  var gradKey=Math.round(shadeF*20);
  var grad=_cliffGradCache[gradKey];
  if(!grad){
    grad=ctx.createLinearGradient(0,0,0,1);
    grad.addColorStop(0,'rgba(255,232,196,'+(0.22*shadeF)+')');
    grad.addColorStop(0.28,'rgba(20,12,10,'+clamp(0.34-0.30*shadeF,0,0.34)+')');
    grad.addColorStop(1,'rgba(28,15,12,0.46)');
    _cliffGradCache[gradKey]=grad;
  }
  ctx.fillStyle=grad; ctx.fillRect(0,0,1,1);
  if(shadeF<0.92){
    ctx.fillStyle='rgba(38,24,32,'+((0.92-shadeF)*0.55)+')';
    ctx.fillRect(0,0,1,1);
  }
  ctx.restore();
  ctx.strokeStyle='rgba(255,234,198,0.55)';
  ctx.lineWidth=Math.max(1.2,TW*0.035); ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(A[0],A[1]); ctx.lineTo(B[0],B[1]); ctx.stroke();
  ctx.strokeStyle='rgba(44,25,15,0.38)';
  ctx.beginPath(); ctx.moveTo(A[0],A[1]+height); ctx.lineTo(B[0],B[1]+height); ctx.stroke();
}
function drawCliffsVector(){
  var x,y;
  /* Klify rysowane scalonymi odcinkami: wcześniej każdy kafel krawędzi
     to osobny drawImage tekstury + gradient + dwa obrysy, razem
     150-250 segmentów co klatkę — najdroższa część rysunku na telefonie.
     Sąsiednie kafle tej samej ściany łączą się w odcinek do 4 kafli
     (mesa: 3), tekstura bierze proporcjonalnie szerszy wycinek, więc
     wygląd ściany zostaje, a liczba rysowań spada kilkukrotnie. */
  var D=TH*2.6, cd=viewDepth((GW-1)/2,(GH-1)/2);
  var mesaEdges=[
    {a:[-0.5,GH-0.5],b:[GW-0.5,GH-0.5]},
    {a:[GW-0.5,GH-0.5],b:[GW-0.5,-0.5]},
    {a:[GW-0.5,-0.5],b:[-0.5,-0.5]},
    {a:[-0.5,-0.5],b:[-0.5,GH-0.5]}
  ];
  mesaEdges.forEach(function(ed,ei){
    var mid=[(ed.a[0]+ed.b[0])/2,(ed.a[1]+ed.b[1])/2];
    if(viewDepth(mid[0],mid[1])<cd-0.01) return;
    var segs=Math.round(Math.abs(ed.b[0]-ed.a[0])+Math.abs(ed.b[1]-ed.a[1]));
    for(var s=0;s<segs;s+=3){
      var sEnd=Math.min(segs,s+3), span=sEnd-s;
      var A=iso(ed.a[0]+(ed.b[0]-ed.a[0])*s/segs, ed.a[1]+(ed.b[1]-ed.a[1])*s/segs);
      var B=iso(ed.a[0]+(ed.b[0]-ed.a[0])*sEnd/segs, ed.a[1]+(ed.b[1]-ed.a[1])*sEnd/segs);
      drawCliffSegment(A,B,D,s+ei*3,ei,span);
      /* osypisko u podnóża mesy łamie prostą linię podstawy klifu */
      if(Math.max(A[0],B[0])<_baseMinX||Math.min(A[0],B[0])>_baseMaxX||
         Math.max(A[1],B[1])+D<_baseMinY||Math.min(A[1],B[1])>_baseMaxY) continue;
      for(var ts2=0;ts2<span*2;ts2++){
        var tile=s+Math.floor(ts2/2), sub=ts2%2;
        if(hash(tile*3+sub,ei*7)<0.3) continue;
        var tp2=lerpPt(A,B,(Math.floor(ts2/2)+0.22+sub*0.5+(hash(tile+sub,ei)-0.5)*0.2)/span);
        var tr2=(3.2+hash(tile,ei+sub)*3.6)*(TW/44);
        ctx.fillStyle=sub?'rgba(92,64,52,0.85)':'rgba(122,90,70,0.85)';
        ctx.beginPath();
        ctx.moveTo(tp2[0]-tr2,tp2[1]+D+2);
        ctx.lineTo(tp2[0]-tr2*0.15,tp2[1]+D-tr2*0.9);
        ctx.lineTo(tp2[0]+tr2,tp2[1]+D+2);
        ctx.closePath(); ctx.fill();
      }
    }
  });
  /* urwiska płaskowyżu na granicy skały i popieliska: przebiegi
     współliniowych krawędzi w jednym kierunku, maks. 4 kafle */
  var cliffH=TH*1.30;
  function talus(A,B,x,y,di){
    for(var si=0;si<3;si++){
      if(hash(x*5+si+di,y*3)<0.25) continue;
      var tp=lerpPt(A,B,0.16+si*0.34+(hash(x+si,y*3+di)-0.5)*0.14);
      if(tp[0]<_baseMinX||tp[0]>_baseMaxX||tp[1]+cliffH<_baseMinY||tp[1]>_baseMaxY) continue;
      var tr=(2.4+hash(x+si*3,y+di)*2.8)*(TW/44);
      ctx.fillStyle=si%2?'rgba(96,72,66,0.85)':'rgba(128,98,82,0.85)';
      ctx.beginPath();
      ctx.moveTo(tp[0]-tr,tp[1]+cliffH+1.5);
      ctx.lineTo(tp[0]-tr*0.2,tp[1]+cliffH-tr*0.85);
      ctx.lineTo(tp[0]+tr,tp[1]+cliffH+1.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(255,240,214,0.30)';
      ctx.beginPath();
      ctx.moveTo(tp[0]-tr,tp[1]+cliffH+1.5);
      ctx.lineTo(tp[0]-tr*0.2,tp[1]+cliffH-tr*0.85);
      ctx.lineTo(tp[0]+tr*0.25,tp[1]+cliffH+1.5);
      ctx.closePath(); ctx.fill();
    }
  }
  /* skan krawędzi tylko w kadrze (+ margines na segment i osypisko):
     podczas obrotu kamery klify rysują się wektorowo co klatkę, a na
     mapie endless 104×74 pełny skan to ~15 tys. testów krawędzi na
     klatkę, choć telefon widzi ułamek planszy. Przy wypieku warstwy
     granice widoku są rozciągnięte na całą planszę (bakeBaseLayer),
     więc wypiek dalej obejmuje wszystko. */
  var cvx0=Math.max(0,Math.floor(_viewMinX)-3), cvx1=Math.min(GW-1,Math.ceil(_viewMaxX)+3);
  var cvy0=Math.max(0,Math.floor(_viewMinY)-3), cvy1=Math.min(GH-1,Math.ceil(_viewMaxY)+3);
  [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d,di){
    /* tylna krawędź zależy tylko od kierunku i kąta kamery */
    if(viewDepth(d[0]*0.5,d[1]*0.5)<viewDepth(0,0)-0.01) return;
    function isEdge(x,y){
      if(!rock[y][x]) return false;
      var nx=x+d[0], ny=y+d[1];
      return inMap(nx,ny)&&!rock[ny][nx];
    }
    if(d[0]!==0){
      for(x=cvx0;x<=cvx1;x++){
        y=cvy0;
        while(y<=cvy1){
          if(!isEdge(x,y)){ y++; continue; }
          var y0=y;
          while(y<=cvy1&&isEdge(x,y)&&y-y0<4) y++;
          var y1=y-1, X=x+d[0]*0.5;
          var A=iso(X,d[0]>0?y0-0.5:y1+0.5), B=iso(X,d[0]>0?y1+0.5:y0-0.5);
          drawCliffSegment(A,B,cliffH,y0,di+1,y1-y0+1);
          for(var ty=y0;ty<=y1;ty++)
            talus(iso(X,ty-d[0]*0.5),iso(X,ty+d[0]*0.5),x,ty,di);
        }
      }
    } else {
      for(y=cvy0;y<=cvy1;y++){
        x=cvx0;
        while(x<=cvx1){
          if(!isEdge(x,y)){ x++; continue; }
          var x0=x;
          while(x<=cvx1&&isEdge(x,y)&&x-x0<4) x++;
          var x1=x-1, Y=y+d[1]*0.5;
          var A2=iso(d[1]>0?x0-0.5:x1+0.5,Y), B2=iso(d[1]>0?x1+0.5:x0-0.5,Y);
          drawCliffSegment(A2,B2,cliffH,x0,di+1,x1-x0+1);
          for(var tx=x0;tx<=x1;tx++)
            talus(iso(tx-d[1]*0.5,Y),iso(tx+d[1]*0.5,Y),tx,y,di);
        }
      }
    }
  });
}

/* ---------- statyczne warstwy planszy wypiekane raz ----------
   Klify i okręgi terytorium nie zmieniają się między klatkami, dopóki
   kamera stoi: wcześniej to dziesiątki segmentów tekstury, gradientów,
   obrysów i trójkątów osypiska co klatkę. Przy ustalonym kącie kamery
   wypiekamy je raz w przestrzeń planszy i rysujemy jednym drawImage;
   podczas obrotu planszy wraca rysowanie wektorowe, żeby nie wypiekać
   co klatkę. Wygląd identyczny. */
function bakeBaseLayer(drawFn,padBottom,mobileCap){
  var ss=renderSS(mobileCap||1.5,3); /* wielka warstwa całej planszy: sufit zależy od rodzaju */
  var corners=[iso(-1.5,-1.5),iso(GW+0.5,-1.5),iso(-1.5,GH+0.5),iso(GW+0.5,GH+0.5)];
  var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
  corners.forEach(function(p){
    if(p[0]<minX)minX=p[0]; if(p[0]>maxX)maxX=p[0];
    if(p[1]<minY)minY=p[1]; if(p[1]>maxY)maxY=p[1];
  });
  var pad=TW*1.2;
  minX-=pad; minY-=pad; maxX+=pad; maxY+=pad+(padBottom||0);
  var canvas=document.createElement('canvas');
  canvas.width=Math.max(2,Math.ceil((maxX-minX)*ss));
  canvas.height=Math.max(2,Math.ceil((maxY-minY)*ss));
  var g=canvas.getContext('2d');
  g.setTransform(ss,0,0,ss,-minX*ss,-minY*ss);
  var realCtx=ctx; ctx=g;
  var sv=[_baseMinX,_baseMaxX,_baseMinY,_baseMaxY,_viewMinX,_viewMaxX,_viewMinY,_viewMaxY];
  _baseMinX=_viewMinX=-1e9; _baseMaxX=_viewMaxX=1e9;
  _baseMinY=_viewMinY=-1e9; _baseMaxY=_viewMaxY=1e9;
  try{ drawFn(); }finally{
    ctx=realCtx;
    _baseMinX=sv[0]; _baseMaxX=sv[1]; _baseMinY=sv[2]; _baseMaxY=sv[3];
    _viewMinX=sv[4]; _viewMaxX=sv[5]; _viewMinY=sv[6]; _viewMaxY=sv[7];
  }
  return {canvas:canvas,minX:minX,minY:minY,ss:ss};
}
function drawBakedLayer(layer){
  if(!layer||!layer.canvas||!layer.canvas.width||!layer.canvas.height) return;
  /* przytnij warstwę całej planszy (klify, terytorium) do kadru:
     przy zbliżeniu na telefonie większość jej bitmapy leży poza
     ekranem, a drawImage całości płaci za nią co klatkę */
  var dw=layer.canvas.width/layer.ss, dh=layer.canvas.height/layer.ss;
  var ix=Math.max(layer.minX,_baseMinX), iy=Math.max(layer.minY,_baseMinY);
  var ix2=Math.min(layer.minX+dw,_baseMaxX), iy2=Math.min(layer.minY+dh,_baseMaxY);
  if(ix2<=ix||iy2<=iy) return;
  ctx.drawImage(layer.canvas,
    (ix-layer.minX)*layer.ss,(iy-layer.minY)*layer.ss,
    (ix2-ix)*layer.ss,(iy2-iy)*layer.ss,
    ix,iy,ix2-ix,iy2-iy);
}
var _cliffLayer=null,_cliffLayerKey='';
function drawCliffs(){
  if(Math.abs(cam.angle-cam.tAngle)>0.002){ drawCliffsVector(); return; }
  var ss=renderSS(2,3); /* klify: tekstura skał przy zbliżeniu, sufit 2 chroni pamięć */
  var key=S.scenario+'|'+terrainBaseKey+'|'+cam.angle.toFixed(3)+'|'+
    Math.round(TW*2)+'|'+ss+'|'+(texReady('cliff')?1:0)+'|'+
    Math.round(OX)+'x'+Math.round(OY); /* warstwa w współrzędnych iso() */
  if(!_cliffLayer||_cliffLayerKey!==key){
    if(_cliffLayer){ _cliffLayer.canvas.width=0; _cliffLayer.canvas.height=0; }
    _cliffLayer=bakeBaseLayer(drawCliffsVector,TH*2.8,2);
    _cliffLayerKey=key;
  }
  drawBakedLayer(_cliffLayer);
}
var _territoryLayer=null,_territoryLayerKey='';
function drawTerritory(){
  if(Math.abs(cam.angle-cam.tAngle)>0.002){ drawTerritoryVector(); return; }
  var ss=renderSS(1.5,3); /* terytorium to miękkie okręgi — niski sufit wystarcza */
  var sig='';
  for(var i=0;i<S.buildings.length;i++){
    var b=S.buildings[i];
    if(b.built&&territoryRadius(b)) sig+=b.type+','+b.x+','+b.y+';';
  }
  if(!sig) return;
  var key=sig+'|'+cam.angle.toFixed(3)+'|'+Math.round(TW*2)+'|'+ss+'|'+
    Math.round(OX)+'x'+Math.round(OY);
  if(!_territoryLayer||_territoryLayerKey!==key){
    if(_territoryLayer){ _territoryLayer.canvas.width=0; _territoryLayer.canvas.height=0; }
    _territoryLayer=bakeBaseLayer(drawTerritoryVector,0);
    _territoryLayerKey=key;
  }
  drawBakedLayer(_territoryLayer);
}

/* ---------- złoża żaropyłu: fasetowane kryształy nad wypieczoną plamą ---------- */
var _spiceGlow=null;
function spiceGlowSprite(){
  if(_spiceGlow) return _spiceGlow;
  var c=document.createElement('canvas'); c.width=128; c.height=128;
  var g=c.getContext('2d');
  var gr=g.createRadialGradient(64,64,2,64,64,64);
  gr.addColorStop(0,'rgba(255,150,50,0.44)');
  gr.addColorStop(1,'rgba(255,150,50,0)');
  g.fillStyle=gr; g.fillRect(0,0,128,128);
  _spiceGlow=c; return c;
}
/* układ kryształów pola liczony raz (hash pozycji jest stały),
   co klatkę zmienia się tylko skala od ilości surowca */
var _spiceShardCache={};
function spiceShards(x,y){
  var key=x+','+y, hit=_spiceShardCache[key];
  if(hit) return hit;
  var shards=[];
  for(var s3=0;s3<5;s3++){
    shards.push({
      ox:(hash(x*13+s3,y*3)-0.5)*0.54, oy:(hash(x*3,y*13+s3)-0.5)*0.54,
      szK:(7.5+hash(s3,x+y)*7.5)/44,
      lean:(hash(s3*7,x-y)-0.5)*0.55, tone:hash(x+s3*3,y-s3), idx:s3
    });
  }
  var order=shards.slice().sort(function(a,b){ return a.oy-b.oy; });
  hit={shards:shards,order:order};
  _spiceShardCache[key]=hit;
  var _sk=Object.keys(_spiceShardCache);
  if(_sk.length>512) delete _spiceShardCache[_sk[0]]; /* LRU-ish: najstarszy wypada */
  return hit;
}
/* Kryształy złoża wypiekane raz na pole i kubełek ilości surowca:
   wersja wektorowa to do 5 kryształów × (cień + 2 fasety + 2 obrysy)
   na każde z ~78 pól co klatkę — najdroższa warstwa późnej planszy.
   Poświata i błysk zostają rysowane na żywo (alfa/błysk bez kubełków),
   więc wygląd się nie zmienia.
   Sprite wypiekany jest w przestrzeni LOKALNEJ pola (środek pola = 0,0),
   a co klatkę stawiany na bieżącym iso(x,y). Wcześniej wypiek trzymał
   bezwzględną pozycję z kąta kamery w chwili wypieku i nie miał kąta
   w kluczu cache'u, więc przy obrocie kamery plansza obracała się pod
   kryształami, a żaropył zostawał w starym miejscu i „latał za kamerą”
   zamiast trzymać się swojego pola. */
var _spiceTileCache=(typeof Map!=='undefined')?new Map():null; /* LRU, nie czyszczenie całości */
function spiceTileSprite(x,y,frac){
  var bucket=Math.round(frac*16);
  var ss=renderSS(3,4); /* kryształy żaropyłu: mały sprite, wysoki supersampling */
  var key=x+','+y+'|'+bucket+'|'+Math.round(TW*2)+'|'+ss;
  var hit=_spiceTileCache?_spiceTileCache.get(key):null;
  if(hit&&(!hit.canvas||!hit.canvas.width)){ _spiceTileCache.delete(key); hit=null; }
  if(hit){ _spiceTileCache.delete(key); _spiceTileCache.set(key,hit); return hit; }
  var minX=-TW*0.62, maxX=TW*0.62, minY=-TW*0.58, maxY=TW*0.32;
  var canvas=document.createElement('canvas');
  canvas.width=Math.max(2,Math.ceil((maxX-minX)*ss));
  canvas.height=Math.max(2,Math.ceil((maxY-minY)*ss));
  var g=canvas.getContext('2d');
  g.setTransform(ss,0,0,ss,-minX*ss,-minY*ss);
  var realCtx=ctx; ctx=g;
  try{
    /* poświata wypiekana z kryształami (alfa z kubełka ilości) */
    ctx.globalAlpha=(0.20+0.24*(bucket/16))/0.44;
    ctx.drawImage(spiceGlowSprite(),-TW*0.58,-TH*0.58,TW*1.16,TH*1.16);
    ctx.globalAlpha=1;
    drawSpiceShards(x,y,bucket/16);
  }finally{ ctx=realCtx; }
  hit={canvas:canvas,minX:minX,minY:minY,ss:ss};
  if(_spiceTileCache){
    _spiceTileCache.set(key,hit);
    while(_spiceTileCache.size>560){
      var _oldKey=_spiceTileCache.keys().next().value;
      var _old=_spiceTileCache.get(_oldKey);
      if(_old&&_old.canvas){ _old.canvas.width=0; _old.canvas.height=0; }
      _spiceTileCache.delete(_oldKey);
    }
  }
  return hit;
}
function drawSpiceTile(x,y){
  var c=iso(x,y), cx=c[0], cy=c[1], h=hash(x,y);
  var frac=spiceMax[y][x]?spiceAmt[y][x]/spiceMax[y][x]:0;
  var spr=spiceTileSprite(x,y,frac);
  ctx.drawImage(spr.canvas,cx+spr.minX,cy+spr.minY,spr.canvas.width/spr.ss,spr.canvas.height/spr.ss);
  if(Math.sin(S.t*2.4+x*1.3+y*2.1)>0.86){
    ctx.fillStyle='rgba(255,240,200,0.9)';
    var gx=cx+(h-0.5)*TW*0.5, gy=cy-TH*0.30;
    ctx.fillRect(gx-0.8,gy-4,1.6,8); ctx.fillRect(gx-4,gy-0.8,8,1.6);
  }
}
function drawSpiceShards(x,y,frac){
  /* tylko do wypieku sprite'a: pozycje kryształów względem środka pola
     (rzut przesunięcia przy kącie 0), bez iso() i bez kąta kamery —
     sprite jest billboardem stawianym co klatkę na iso(x,y), jak
     malowane sprite'y budynków, więc obrót kamery nie odkleja go
     od pola ani nie wymusza ponownego wypieku */
  var n=Math.round(2+3*frac), layout=spiceShards(x,y);
  layout.order.forEach(function(sh){
    if(sh.idx>=n) return;
    var sp=[(sh.ox-sh.oy)*TW/2,(sh.ox+sh.oy)*TH/2], sz=sh.szK*TW*(0.60+0.40*frac), tipX=sp[0]+sh.lean*sz;
    ctx.fillStyle='rgba(110,54,16,0.42)';
    ctx.beginPath(); ctx.ellipse(sp[0]+sz*0.45,sp[1]+sz*0.22,sz*0.95,sz*0.34,0,0,7); ctx.fill();
    ctx.fillStyle=sh.tone>0.5?'#f08a1d':'#dd7012';
    ctx.beginPath();
    ctx.moveTo(sp[0]-sz*0.52,sp[1]); ctx.lineTo(tipX,sp[1]-sz*1.30);
    ctx.lineTo(sp[0]+sz*0.10,sp[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(110,48,8,0.85)'; ctx.lineWidth=1.1; ctx.stroke();
    ctx.fillStyle=sh.tone>0.5?'#b84a0c':'#96400a';
    ctx.beginPath();
    ctx.moveTo(sp[0]+sz*0.10,sp[1]); ctx.lineTo(tipX,sp[1]-sz*1.30);
    ctx.lineTo(sp[0]+sz*0.58,sp[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(110,48,8,0.85)'; ctx.stroke();
    ctx.strokeStyle='rgba(255,214,150,0.55)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(tipX,sp[1]-sz*1.30); ctx.lineTo(sp[0]-sz*0.18,sp[1]-sz*0.10); ctx.stroke();
  });
}

