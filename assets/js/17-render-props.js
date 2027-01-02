/* Żaropył — moduł JS 17/22: 17-render-props.js
   roślinność i głazy: malowane sprite'y dekoracji.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- roślinność i głazy: malowane sprite'y jak budynki ---------- */
var PROP_W={pine:1.55,acacia:1.85,bush:0.98,agave:0.88,grass:0.64,
            boulders:1.08,spire:0.98,crystal:0.68,deadtree:1.38};
/* flora planszy: wagi rodzajów w trzech warstwach (wysokie / kamienne /
   niskie) i na skale — dolina rosy jest zielona, równiny solne blade
   i kamieniste, krater kryształowy, archipelag turkusowy itd. */
var FLORA={
  step:   {tall:[['spire',1],['deadtree',1],['acacia',1.2]], stone:[['crystal',1],['boulders',1.4]], low:[['bush',3],['agave',3],['grass',4]], rock:[['grass',4],['bush',2],['pine',0.8]]},
  rosa:   {tall:[['acacia',2],['deadtree',0.4],['spire',0.4]], stone:[['crystal',0.8],['boulders',0.6]], low:[['grass',6],['bush',4],['agave',1]], rock:[['grass',5],['bush',3],['pine',2.4]]},
  sol:    {tall:[['spire',1.6],['deadtree',1.2],['acacia',0.3]], stone:[['crystal',2.2],['boulders',2.4]], low:[['grass',1.4],['agave',1.6],['bush',0.8]], rock:[['grass',2],['bush',1],['pine',0.3]]},
  wyspy:  {tall:[['acacia',1.8],['spire',0.8],['deadtree',0.6]], stone:[['crystal',1.2],['boulders',1.2]], low:[['agave',4],['bush',2.4],['grass',2.6]], rock:[['grass',3],['bush',2.4],['pine',0.7]]},
  granica:{tall:[['deadtree',1.6],['spire',1.2],['acacia',0.5]], stone:[['boulders',1.8],['crystal',0.7]], low:[['bush',3],['grass',3],['agave',1.6]], rock:[['pine',2.2],['grass',3],['bush',1.6]]},
  kanion: {tall:[['spire',2.2],['deadtree',1.4],['acacia',0.4]], stone:[['boulders',2.4],['crystal',0.6]], low:[['agave',3.4],['bush',1.6],['grass',1.8]], rock:[['grass',2.4],['bush',1.4],['pine',0.5]]},
  forteca:{tall:[['spire',1.4],['deadtree',1],['acacia',0.4]], stone:[['boulders',2.2],['crystal',0.5]], low:[['bush',2.6],['grass',2.6],['agave',1.2]], rock:[['pine',2.6],['grass',2.6],['bush',1.4]]},
  krater: {tall:[['spire',1.8],['deadtree',1.2],['acacia',0.3]], stone:[['crystal',2.6],['boulders',1.4]], low:[['grass',2],['agave',2],['bush',1.2]], rock:[['grass',2.2],['bush',1.2],['pine',0.4]]},
  korona: {tall:[['acacia',2],['spire',1],['deadtree',0.5]], stone:[['crystal',1.8],['boulders',1.2]], low:[['grass',3.6],['bush',3],['agave',1.6]], rock:[['grass',3.4],['bush',2],['pine',1.2]]},
  sygnal: {tall:[['acacia',1.4],['spire',0.8],['deadtree',0.4]], stone:[['crystal',2.4],['boulders',0.9]], low:[['grass',4.4],['bush',2.6],['agave',1.8]], rock:[['grass',4],['bush',2.2],['pine',1]]},
  /* flora światów za bramą (moduł 25) — te same malowane propy,
     inny skład: wodny gęsty i zielony, lodowy sosnowy i kamienny,
     wulkaniczny kryształowy, połączony miesza wszystko */
  wodny:  {tall:[['acacia',2.4],['deadtree',0.2],['spire',0.3]], stone:[['crystal',1.4],['boulders',0.5]], low:[['grass',7],['bush',5],['agave',0.6]], rock:[['grass',6],['bush',3.4],['pine',1.6]]},
  zielony:{tall:[['acacia',2.2],['pine',1.2],['deadtree',0.2]], stone:[['crystal',0.7],['boulders',0.6]], low:[['grass',7],['bush',5.4],['agave',0.5]], rock:[['grass',5.4],['bush',3.6],['pine',2.8]]},
  lodowy: {tall:[['pine',2.6],['spire',1.2],['deadtree',0.8]], stone:[['boulders',2.4],['crystal',1.2]], low:[['grass',2],['bush',1.4],['agave',0.4]], rock:[['pine',3.2],['grass',2],['bush',1]]},
  wulkaniczny:{tall:[['spire',2.4],['deadtree',1.6],['acacia',0.2]], stone:[['crystal',2.8],['boulders',2.2]], low:[['agave',3.6],['grass',1.2],['bush',0.8]], rock:[['grass',1.6],['bush',0.8],['pine',0.3]]},
  burza:  {tall:[['spire',2.0],['deadtree',1.4],['acacia',0.3]], stone:[['boulders',2.0],['crystal',1.0]], low:[['agave',3.6],['grass',1.4],['bush',0.8]], rock:[['grass',2.0],['bush',1.2],['pine',0.4]]},
  kopalnie:{tall:[['spire',2.2],['deadtree',1.2],['acacia',0.3]], stone:[['crystal',3.0],['boulders',1.8]], low:[['grass',1.8],['agave',1.6],['bush',1.0]], rock:[['grass',2.0],['bush',1.2],['pine',0.6]]},
  miasto: {tall:[['acacia',1.8],['pine',1.0],['spire',0.6]], stone:[['boulders',1.2],['crystal',1.0]], low:[['grass',4.0],['bush',3.0],['agave',1.2]], rock:[['grass',3.6],['bush',2.4],['pine',1.4]]},
  frakcje:{tall:[['deadtree',1.6],['spire',1.4],['acacia',0.6]], stone:[['boulders',2.0],['crystal',1.2]], low:[['bush',2.6],['grass',2.6],['agave',1.6]], rock:[['pine',2.0],['grass',2.6],['bush',1.6]]},
  burzowy:{tall:[['spire',2.0],['deadtree',1.4],['acacia',0.3]], stone:[['boulders',2.0],['crystal',1.0]], low:[['agave',3.6],['grass',1.4],['bush',0.8]], rock:[['grass',2.0],['bush',1.2],['pine',0.4]]},
  glebinowy:{tall:[['spire',2.2],['deadtree',1.2],['acacia',0.3]], stone:[['crystal',3.0],['boulders',1.8]], low:[['grass',1.8],['agave',1.6],['bush',1.0]], rock:[['grass',2.0],['bush',1.2],['pine',0.6]]},
  handlowy:{tall:[['acacia',1.8],['pine',1.0],['spire',0.6]], stone:[['boulders',1.2],['crystal',1.0]], low:[['grass',4.0],['bush',3.0],['agave',1.2]], rock:[['grass',3.6],['bush',2.4],['pine',1.4]]},
  oblezny:{tall:[['spire',1.6],['deadtree',1.2],['acacia',0.4]], stone:[['boulders',2.4],['crystal',0.6]], low:[['bush',2.4],['grass',2.4],['agave',1.4]], rock:[['pine',2.4],['grass',2.6],['bush',1.4]]},
  frakcyjny:{tall:[['deadtree',1.6],['spire',1.4],['acacia',0.6]], stone:[['boulders',2.0],['crystal',1.2]], low:[['bush',2.6],['grass',2.6],['agave',1.6]], rock:[['pine',2.0],['grass',2.6],['bush',1.6]]},
  zlaczone:{tall:[['acacia',1.6],['pine',1.2],['spire',1.2],['deadtree',0.6]], stone:[['crystal',1.8],['boulders',1.4]], low:[['grass',4.6],['bush',3.2],['agave',1.8]], rock:[['grass',3.6],['bush',2.2],['pine',1.8]]}
};
function pickFlora(list,h2){
  var tot=0,i; for(i=0;i<list.length;i++) tot+=list[i][1];
  var r=h2*tot;
  for(i=0;i<list.length;i++){ r-=list[i][1]; if(r<=0) return list[i][0]; }
  return list[list.length-1][0];
}
function buildPropCache(){
  propCache=[];
  var scNow=(typeof S!=='undefined'&&S&&SCENARIOS[S.scenario])?SCENARIOS[S.scenario]:null;
  var flora=(typeof S!=='undefined'&&S&&S.biome&&FLORA[S.biome])||
    FLORA[scNow&&scNow.flora]||FLORA.step; /* świat za bramą wygrywa z planszą */
  var seedOff=scNow?(scNow.seed%997)/997:0; /* układ roślinności inny na każdej planszy */
  for(var y=0;y<GH;y++) for(var x=0;x<GW;x++){
    var h=hash(x*31+7+seedOff*13.7,y*17+3+seedOff*7.3), h2=hash(x*13+1+seedOff*5.1,y*29+5+seedOff*11.9);
    var ox=(hash(x*7+2,y*3+1)-0.5)*0.46, oy=(hash(x*3+1,y*7+2)-0.5)*0.46;
    var kind=null, scale=0.85+h2*0.4;
    if(!rock[y][x]){
      if(spiceMax[y][x]>0) continue;
      var nearRock=false, nearSpice=false;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var nx=x+d[0], ny=y+d[1];
        if(!inMap(nx,ny)) return;
        if(rock[ny][nx]) nearRock=true;
        if(spiceMax[ny][nx]>0) nearSpice=true;
      });
      var bonus=nearRock?0.055:0;
      if(h>0.972) kind=pickFlora(flora.tall,h2);
      else if(h>0.942) kind=nearSpice?'crystal':pickFlora(flora.stone,h2);
      else if(h>0.868-bonus) kind=pickFlora(flora.low,h2);
      else if(h>0.838-bonus){ kind='grass'; scale*=0.78; }
    } else {
      var edge=false;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        if(inMap(x+d[0],y+d[1])&&!rock[y+d[1]][x+d[0]]) edge=true;
      });
      if(h>0.9935) kind=pickFlora(flora.rock,h2);
      else if(edge&&h>0.928){ kind=pickFlora(flora.rock,h2); scale*=0.82; }
      else if(h>0.976){ kind='grass'; scale*=0.72; }
    }
    if(kind) propCache.push({x:x+ox,y:y+oy,tx:x,ty:y,kind:kind,key:x+','+y,
      w:PROP_W[kind]*scale,flip:h2>0.5?-1:1,seed:h});
  }
}
/* Kompozyt propa (cień + malowany sprite) wypiekany raz na rodzaj,
   odbicie i kąt kamery: na telefonie jeden drawImage zamiast dwóch
   na każdą roślinę/głaz. Kołysanie trawy zostaje (obrót kompozytu
   wokół podstawy; cień kołysze się o ułamek piksela razem z nią). */
/* limit LRU: kąt kamery po skręcie dwoma palcami jest dowolny,
   więc bez limitu każdy nowy kąt zostawiał komplet canvasów
   kompozytów w pamięci telefonu na całą sesję. Kąt kwantyzujemy
   do ~5°: przy ~1,4° płynny obrót planszy wypiekał komplet
   kompozytów propów niemal co klatkę (cień drzewa o 5° nie
   różni się widocznie), a cache trzyma maks. 54 wpisy:
   9 rodzajów × 2 odbicia × 3 kąty. */
var _propCompCache=(typeof Map!=='undefined')?new Map():null;
var PROP_COMP_MAX=54;
var _propUseSeq=0; /* stempel użycia kompozytu: trafienie nie rusza Mapy na każdy prop */
var _propPt=[0,0];
function propComposite(p){
  var angQ=Math.round(cam.angle/0.09)*0.09;
  /* ss z zooma: prop rysowany w skali TW/44, więc potrzeba
     (TW/44)*zoom*DPR; dawniej stałe 1,5 rozmywało drzewa przy zbliżeniu */
  var ssB=Math.min(3.5,Math.max(1.5,Math.round((TW/44)*cam.zoom*DPR*2)/2));
  var key=p.kind+'|'+p.flip+'|'+angQ.toFixed(3)+'|'+ssB;
  var hit=_propCompCache?_propCompCache.get(key):null;
  if(hit&&(!hit.canvas||!hit.canvas.width)){ _propCompCache.delete(key); hit=null; }
  if(hit){ hit.used=++_propUseSeq; return hit; }
  var img=PROPIMG[p.kind];
  var tall=(p.kind==='pine'||p.kind==='acacia'||p.kind==='deadtree'||p.kind==='spire');
  var w0=44*PROP_W[p.kind], h0=w0*img.naturalHeight/img.naturalWidth;
  var minX=-w0*1.18, maxX=w0*1.18, minY=-h0-4, maxY=w0*0.50;
  var canvas=document.createElement('canvas');
  canvas.width=Math.ceil((maxX-minX)*ssB);
  canvas.height=Math.ceil((maxY-minY)*ssB);
  var g=canvas.getContext('2d');
  sharpCtx(g);
  g.setTransform(ssB,0,0,ssB,-minX*ssB,-minY*ssB);
  var realCtx=ctx,realTW=TW,realTH=TH,realOX=OX,realOY=OY;
  ctx=g; TW=44; TH=22; OX=0; OY=0;
  try{
    var psh=iso(0.8,0.64), psh0=iso(0,0);
    var pdx=psh[0]-psh0[0], pdy=psh[1]-psh0[1], pl=Math.sqrt(pdx*pdx+pdy*pdy)||1;
    var pCast=w0*(tall?0.62:0.34);
    ctx.save();
    ctx.rotate(Math.atan2(pdy/pl,pdx/pl));
    ctx.globalAlpha=tall?0.95:0.72;
    ctx.drawImage(buildingShadowSprite(),-w0*0.08,-w0*0.14,pCast+w0*0.38,w0*0.28);
    ctx.restore();
    ctx.save();
    ctx.scale(p.flip,1);
    ctx.drawImage(img,-w0/2,-h0,w0,h0);
    ctx.restore();
  }finally{ ctx=realCtx; TW=realTW; TH=realTH; OX=realOX; OY=realOY; }
  hit={canvas:canvas,minX:minX,minY:minY,ss:ssB,w0:w0,used:++_propUseSeq};
  if(_propCompCache){
    _propCompCache.set(key,hit);
    while(_propCompCache.size>PROP_COMP_MAX){
      var _pk=null,_pu=Infinity;
      _propCompCache.forEach(function(v,k){
        if((v.used||0)<_pu){ _pu=v.used||0; _pk=k; }
      });
      if(_pk==null) break;
      var _pv=_propCompCache.get(_pk);
      if(_pv&&_pv.canvas){ _pv.canvas.width=0; _pv.canvas.height=0; }
      _propCompCache.delete(_pk);
    }
  }
  return hit;
}
function drawPropSprite(p){
  if(!propReady(p.kind)) return;
  if(PERF_MOBILE&&Math.abs(cam.angle-cam.tAngle)<=0.002){
    var comp=propComposite(p);
    isoInto(p.x,p.y,_propPt);
    var tall0=(p.kind==='pine'||p.kind==='acacia'||p.kind==='deadtree'||p.kind==='spire');
    var sway0=(p.kind==='grass'||p.kind==='bush')?Math.sin(S.t*1.6+p.seed*23)*0.014:
             (tall0&&p.kind!=='spire'?Math.sin(S.t*0.9+p.seed*17)*0.008:0);
    var scaleK=TW*p.w*depthK(p.x,p.y)/comp.w0;
    if(sway0){
      ctx.save();
      ctx.translate(_propPt[0],_propPt[1]+TW*0.07);
      ctx.rotate(sway0);
      ctx.drawImage(comp.canvas,comp.minX*scaleK,comp.minY*scaleK,
        comp.canvas.width/comp.ss*scaleK,comp.canvas.height/comp.ss*scaleK);
      ctx.restore();
    } else {
      /* bez kołysania (głazy, kryształy, agawy, iglice): jeden
         drawImage z przesunięciem zamiast save/translate/restore
         na każdy prop w każdej klatce */
      ctx.drawImage(comp.canvas,_propPt[0]+comp.minX*scaleK,
        _propPt[1]+TW*0.07+comp.minY*scaleK,
        comp.canvas.width/comp.ss*scaleK,comp.canvas.height/comp.ss*scaleK);
    }
    return;
  }
  var img=PROPIMG[p.kind], c=iso(p.x,p.y);
  var w=TW*p.w*depthK(p.x,p.y), h=w*img.naturalHeight/img.naturalWidth;
  img=scaledSprite('prop-'+p.kind,img,w,h);
  var tall=(p.kind==='pine'||p.kind==='acacia'||p.kind==='deadtree'||p.kind==='spire');
  /* cień roślinności też przeciwnie do słońca i dłuższy dla wysokich */
  var psh=iso(p.x+0.8,p.y+0.64), psh0=iso(p.x,p.y);
  var pdx=psh[0]-psh0[0], pdy=psh[1]-psh0[1], pl=Math.sqrt(pdx*pdx+pdy*pdy)||1;
  var pCast=w*(tall?0.62:0.34);
  ctx.save();
  ctx.translate(c[0],c[1]+TW*0.07);
  ctx.rotate(Math.atan2(pdy/pl,pdx/pl));
  /* współdzielony sprite cienia zamiast gradientu na każdą roślinę */
  ctx.globalAlpha=tall?0.95:0.72;
  ctx.drawImage(buildingShadowSprite(),-w*0.08,-w*0.14,pCast+w*0.38,w*0.28);
  ctx.restore();
  var sway=(p.kind==='grass'||p.kind==='bush')?Math.sin(S.t*1.6+p.seed*23)*0.014:
           (tall&&p.kind!=='spire'?Math.sin(S.t*0.9+p.seed*17)*0.008:0);
  ctx.save();
  var pFilter=depthFilter(p.x,p.y);
  if(pFilter){ try{ ctx.filter=pFilter; }catch(e){} }
  ctx.translate(c[0],c[1]+TW*0.07);
  if(sway) ctx.rotate(sway);
  ctx.scale(p.flip,1);
  ctx.drawImage(img,-w/2,-h,w,h);
  ctx.restore();
}
function drawRoutes(){
  /* czysta plansza: trasę widać tylko dla wybranego tragarza/rycerza */
  if(!S.selected)return;
  ctx.lineWidth=Math.max(1.8,TW*0.05); ctx.setLineDash([6,6]);
  ctx.lineDashOffset=-S.t*26;
  if(S.selected.kind==='porter'){
    var pp=S.selected.ref;
    if(pp.job&&pp.path&&pp.path.length){
      ctx.strokeStyle=pp.job.kind==='water'?'rgba(53,216,198,0.9)':
        (pp.job.kind==='food'||pp.job.kind==='grain'?'rgba(158,208,106,0.9)':'rgba(255,143,46,0.9)');
      ctx.beginPath();
      var c0=iso(pp.x,pp.y); ctx.moveTo(c0[0],c0[1]-2);
      pp.path.forEach(function(wp){ var c=iso(wp[0],wp[1]); ctx.lineTo(c[0],c[1]-2); });
      ctx.stroke();
    }
  } else if(S.selected.kind==='soldier'||S.selected.kind==='squad'){
    S.selSoldiers.forEach(function(so){
      if(so.path&&so.path.length){
        ctx.strokeStyle=so.order&&so.order.kind==='attackmove'?'rgba(255,143,46,0.9)':'rgba(53,216,198,0.85)';
        ctx.beginPath();
        var sc=iso(so.x,so.y); ctx.moveTo(sc[0],sc[1]-2);
        so.path.forEach(function(wp){ var c=iso(wp[0],wp[1]); ctx.lineTo(c[0],c[1]-2); });
        ctx.stroke();
      }
      if(so.order&&(so.order.kind==='move'||so.order.kind==='attackmove'||so.order.kind==='patrol')){
        var dc=iso(so.order.x,so.order.y);
        ctx.setLineDash([]);
        ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(dc[0],dc[1]); ctx.lineTo(dc[0],dc[1]-16); ctx.stroke();
        ctx.fillStyle=so.order.kind==='attackmove'?'#ff8f2e':'#35d8c6';
        ctx.beginPath(); ctx.moveTo(dc[0],dc[1]-16); ctx.lineTo(dc[0]+10,dc[1]-12.5); ctx.lineTo(dc[0],dc[1]-9); ctx.closePath(); ctx.fill();
        ctx.setLineDash([6,6]);
      }
    });
  }
  ctx.setLineDash([]); ctx.lineDashOffset=0;
}
function ringAt(x,y,r,color,width){
  /* okrąg w świecie gry — przy obrocie kamery zachowuje kształt rzutu */
  ctx.strokeStyle=color; ctx.lineWidth=width||2.4;
  ctx.beginPath();
  for(var i=0;i<=30;i++){
    var a=i/30*Math.PI*2;
    var c=iso(x+Math.cos(a)*r/2,y+Math.sin(a)*r/2);
    if(i===0)ctx.moveTo(c[0],c[1]); else ctx.lineTo(c[0],c[1]);
  }
  ctx.stroke();
}
function drawHighlights(){
  tutHighlights().forEach(function(h){
    var pulseR=h.r*(1+0.09*Math.sin(S.t*4.5));
    ringAt(h.x,h.y,pulseR,h.color,3);
    var c=iso(h.x,h.y);
    ctx.fillStyle=h.color;
    var bobY=c[1]-TH*1.9+Math.sin(S.t*4.5)*3;
    ctx.beginPath(); ctx.moveTo(c[0]-7,bobY); ctx.lineTo(c[0]+7,bobY); ctx.lineTo(c[0],bobY+10); ctx.closePath(); ctx.fill();
  });
  if(S.hover&&inMap(S.hover[0],S.hover[1])&&!S.tool){
    ctx.strokeStyle='rgba(255,240,210,0.75)'; ctx.lineWidth=2;
    tileQuadPath(S.hover[0],S.hover[1],0.49); ctx.stroke();
  }
  if(S.selected){
    var d=S.selected, x,y,r=1.5;
    if(d.kind==='building'){ x=d.ref.x+0.5; y=d.ref.y+0.5; r=2.15; }
    else if(d.kind==='tile'){ x=d.ref[0]; y=d.ref[1]; r=1.15; }
    else { x=d.ref.x; y=d.ref.y; r=0.85; }
    ringAt(x,y,r*(1+0.05*Math.sin(S.t*5)),'rgba(53,216,198,0.95)',2.6);
  }
  S.selSoldiers.forEach(function(so){
    ringAt(so.x,so.y,0.95*(1+0.06*Math.sin(S.t*5)),'rgba(130,226,141,0.95)',2.4);
  });
  if(S.patrolFirst) ringAt(S.patrolFirst[0],S.patrolFirst[1],1.1,'rgba(53,216,198,0.95)',2.6);
  if(S.beacon){
    var bc2=iso(S.beacon.x,S.beacon.y), wv=Math.sin(S.t*6)*2;
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(bc2[0],bc2[1]); ctx.lineTo(bc2[0],bc2[1]-30); ctx.stroke();
    ctx.fillStyle='#ffd9a0';
    ctx.beginPath(); ctx.moveTo(bc2[0],bc2[1]-30); ctx.lineTo(bc2[0]+17,bc2[1]-25+wv); ctx.lineTo(bc2[0],bc2[1]-19); ctx.closePath(); ctx.fill();
    ringAt(S.beacon.x,S.beacon.y,1.0+0.12*Math.sin(S.t*4),'rgba(255,217,160,0.8)',2);
  }
  S.buildings.forEach(function(b){
    if(b.type==='barracks'&&b.rally){
      var rc2=iso(b.rally[0],b.rally[1]);
      ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(rc2[0],rc2[1]); ctx.lineTo(rc2[0],rc2[1]-22); ctx.stroke();
      ctx.fillStyle='#35d8c6';
      ctx.beginPath(); ctx.moveTo(rc2[0],rc2[1]-22); ctx.lineTo(rc2[0]+13,rc2[1]-18); ctx.lineTo(rc2[0],rc2[1]-14); ctx.closePath(); ctx.fill();
    }
  });
  S.pulses.forEach(function(p){
    var k=p.t/0.9;
    ctx.globalAlpha=1-k;
    ringAt(p.x,p.y,0.7+k*2.3,p.color,3*(1-k)+1);
  });
  ctx.globalAlpha=1;
}
/* proponowane miejsca pod narzędzie: kilka cichych pierścieni zamiast
   siatki zalewającej planszę. Duch, jego obrys i znak ✓/!/✗ mówią,
   czy tu postawisz; stuknięcie w dowolne dobre pole nadal stawia. */
var _placeTilesCache={key:'',valid:[]};
function drawPlaceTiles(){
  if(!S.tool||S.tool==='demolish'||S.tool==='road'||!placeSpots.length) return;
  var a=0.34+0.14*Math.sin(S.t*3.2);
  /* pierścień liczony przy wyborze narzędzia nie może zostać na polu,
     które w międzyczasie przestało być dobre (kolejka budowy, droga,
     mgła): walidujemy plac i prawdziwy plan auto-drogi, a dla składu
     wyjścia drogowe z jego własnej sieci. Walidacja tylko przy
     zmianie stanu (odcisk planu + stać/nie stać + lista miejsc),
     nie co klatkę rysunku — pierścienie pulsują dalej co klatkę. */
  var def=DEFS[S.tool];
  var afford=(S.water>=(def.cost||0)&&S.stone>=(def.stone||0))?1:0;
  var spotsKey='';
  for(var si=0;si<placeSpots.length;si++)
    spotsKey+=placeSpots[si][0]+','+placeSpots[si][1]+';';
  var cacheKey=S.tool+'|'+planStateHash()+'|'+afford+'|'+spotsKey;
  if(_placeTilesCache.key!==cacheKey){
    var valid=[];
    for(var vi=0;vi<placeSpots.length;vi++){
      var vp=placeSpots[vi];
      if(!placementInfo(S.tool,vp[0],vp[1]).ok) continue;
      if(S.tool==='warehouse'){
        if(!warehouseAccessInfo(vp[0],vp[1]).ok) continue;
      } else if(!cachedPlanAutoRoad(S.tool,vp[0],vp[1])) continue;
      valid.push(vp);
    }
    _placeTilesCache.key=cacheKey; _placeTilesCache.valid=valid;
  }
  for(var i=0;i<_placeTilesCache.valid.length;i++){
    var pt=_placeTilesCache.valid[i];
    if(placeLock&&pt[0]===placeLock[0]&&pt[1]===placeLock[1]) continue;
    var c=iso(pt[0]+0.5,pt[1]+0.5);
    var sx=c[0]*cam.zoom+cam.tx, sy=c[1]*cam.zoom+cam.ty;
    if(sx<-90||sy<-90||sx>STAGE_W+90||sy>STAGE_H+90) continue;
    ringAt(pt[0]+0.5,pt[1]+0.5,1.9,'rgba(255,217,160,'+a+')',2);
    ctx.fillStyle='rgba(255,217,160,'+(a+0.18)+')';
    ctx.beginPath(); ctx.arc(c[0],c[1],Math.max(2.2,TW*0.055),0,7); ctx.fill();
  }
}
/* Podgląd trasy tragarzy dla ducha budynku: droga od wejścia budynku
   do składu (istniejąca + ta, którą budowniczy dociągnie sam),
   a najruchliwsze pole trasy zaznaczone jako wąskie gardło.
   Wynik cache'owany jak plan auto-drogi — BFS nie idzie co klatkę. */
var _ghostRouteCache={key:'',route:null};
function ghostRouteInfo(tool,x,y){
  var plan=cachedPlanAutoRoad(tool,x,y);
  var key=tool+'|'+x+','+y+'|'+planStateHash();
  var route=null;
  if(_ghostRouteCache.key===key) route=_ghostRouteCache.route;
  else {
  var wh=nearestWarehouse(x,y)||firstBuilding('warehouse');
  if(wh&&tool!=='warehouse'){
    var planSet={};
    (plan||[]).forEach(function(t){ planSet[t[0]+','+t[1]]=true; });
    var starts=adjacentTiles(x,y).filter(function(t){
      return isRoad(t[0],t[1])||planSet[t[0]+','+t[1]];
    });
    var goals={};
    adjacentTiles(wh.x,wh.y).forEach(function(t){
      if(isRoad(t[0],t[1])||planSet[t[0]+','+t[1]]) goals[t[0]+','+t[1]]=true;
    });
    if(starts.length&&Object.keys(goals).length){
      var walk=function(wx,wy){ return isRoad(wx,wy)||!!planSet[wx+','+wy]; };
      var path=null;
      starts.forEach(function(st){
        var cand=bfs(st[0],st[1],walk,function(gx,gy){ return !!goals[gx+','+gy]; });
        if(cand&&(!path||cand.length<path.length)) path=cand;
      });
      if(path) route={path:path,bottleneck:null,bottleneckUse:0};
    }
  }
  _ghostRouteCache.key=key; _ghostRouteCache.route=route;
  }
  /* trasa może być z cache'u, ale ruch na drogach zmienia się co
     chwilę — wąskie gardło liczymy zawsze z bieżącego roadUse */
  if(route&&route.path){
    var bottleneck=null,bv=0;
    route.path.forEach(function(t){
      var v=(S.roadUse&&S.roadUse[t[0]+','+t[1]])||0;
      if(v>bv){ bv=v; bottleneck=t; }
    });
    route.bottleneck=bv>=6?bottleneck:null;
    route.bottleneckUse=bv;
  }
  return route;
}
function drawGhost(){
  drawPlaceTiles();
  var at=placeLock||S.hover;
  if(!S.tool||!at||S.over) return;
  var x=at[0],y=at[1], info=placementInfo(S.tool,x,y);
  var ghostPlan=(info.ok&&S.tool!=='road'&&S.tool!=='demolish')?cachedPlanAutoRoad(S.tool,x,y):null;
  var col=!info.ok?'rgba(255,98,80,':((info.connected===false&&!ghostPlan)?'rgba(255,180,70,':'rgba(130,226,141,');
  if(S.tool==='road'){
    /* podgląd całej trasy przed stuknięciem: jasne pola to droga,
       która wytyczy się sama do sieci składu */
    var rplan=info.ok?cachedRoadPlan(x,y):null;
    if(rplan&&rplan.length){
      rplan.forEach(function(t,i){
        ctx.fillStyle='rgba(236,211,162,'+(0.55+0.18*Math.sin(S.t*4-i*0.7))+')';
        tileQuadPath(t[0],t[1],0.46); ctx.fill();
        ctx.strokeStyle='rgba(255,217,160,0.95)'; ctx.lineWidth=1.8;
        tileQuadPath(t[0],t[1],0.46); ctx.stroke();
      });
      ringAt(x,y,1.7+0.2*Math.sin(S.t*5),'rgba(130,226,141,0.95)',2.6);
    }
    ctx.fillStyle=col+'0.42)';
    tileQuadPath(x,y,0.49); ctx.fill();
    ctx.strokeStyle=col+'0.95)'; ctx.lineWidth=2.4;
    tileQuadPath(x,y,0.49); ctx.stroke();
    return;
  }
  if(S.tool==='demolish'){
    var db=buildingAt(x,y);
    if(db){
      ctx.fillStyle='rgba(255,98,80,0.30)';
      tileQuadPath(db.x+0.5,db.y+0.5,1.0); ctx.fill();
      ctx.strokeStyle='rgba(255,98,80,0.95)'; ctx.lineWidth=3;
      tileQuadPath(db.x+0.5,db.y+0.5,1.0); ctx.stroke();
    } else {
      ctx.fillStyle=col+'0.42)';
      tileQuadPath(x,y,0.49); ctx.fill();
      ctx.strokeStyle=col+'0.95)'; ctx.lineWidth=2.4;
      tileQuadPath(x,y,0.49); ctx.stroke();
    }
    return;
  }
  /* automatyczna droga: dokładna trasa, którą budowniczy dociągnie sam,
     rysowana jako jasne pola drogi pod duchem — widać pakiet przed zakupem */
  if(info.ok){
    var plan=cachedPlanAutoRoad(S.tool,x,y);
    if(plan&&plan.length){
      plan.forEach(function(t,i){
        ctx.fillStyle='rgba(236,211,162,'+(0.55+0.18*Math.sin(S.t*4-i*0.7))+')';
        tileQuadPath(t[0],t[1],0.46); ctx.fill();
        ctx.strokeStyle='rgba(255,217,160,0.95)'; ctx.lineWidth=1.8;
        tileQuadPath(t[0],t[1],0.46); ctx.stroke();
      });
      var last=plan[plan.length-1];
      ringAt(last[0],last[1],1.7+0.2*Math.sin(S.t*5),'rgba(130,226,141,0.95)',2.6);
    } else if(info.connected===false&&!plan){
      ctx.strokeStyle='rgba(255,180,70,0.9)'; ctx.lineWidth=2.6*uiZ()+1;
      ctx.setLineDash([7,6]); ctx.lineDashOffset=-S.t*26;
      var a2=iso(x+0.5,y+0.5);
      ctx.beginPath(); ctx.arc(a2[0],a2[1],TW*1.5,0,7); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  /* trasa tragarzy: przerywana linia po drogach do składu,
     wąskie gardło pulsuje na bursztynowo ze znakiem ⚠ */
  if(info.ok){
    var gr2=ghostRouteInfo(S.tool,x,y);
    if(gr2&&gr2.path.length>1){
      ctx.save();
      ctx.strokeStyle='rgba(53,216,198,0.85)';
      ctx.lineWidth=Math.max(2,TW*0.07)/(cam.zoom||1);
      ctx.setLineDash([7,6]); ctx.lineDashOffset=-S.t*26;
      ctx.beginPath();
      gr2.path.forEach(function(t,i){
        var pc=iso(t[0],t[1]);
        if(i===0) ctx.moveTo(pc[0],pc[1]); else ctx.lineTo(pc[0],pc[1]);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if(gr2.bottleneck){
        var bc3=iso(gr2.bottleneck[0],gr2.bottleneck[1]);
        var br2=TW*0.42*(1+0.14*Math.sin(S.t*5));
        ctx.strokeStyle='rgba(255,180,70,0.98)'; ctx.lineWidth=3/(cam.zoom||1);
        ctx.beginPath(); ctx.arc(bc3[0],bc3[1],br2,0,7); ctx.stroke();
        ctx.fillStyle='#ffd9a0';
        ctx.font='bold '+Math.max(13,TW*0.42)+'px "Alegreya Sans",sans-serif';
        ctx.textAlign='center';
        ctx.fillText('⚠',bc3[0],bc3[1]-br2-3);
      }
      ctx.restore();
    }
  }
  /* obrys placu 2×2: gruby w pikselach ekranu (nie świata), ciemna
     podkładka pod jasny kolor i narożniki jak celownik — na jasnym
     piasku telefonu duch nie może być zieloną plamą */
  var lw=Math.max(2.6,3.4/(cam.zoom||1));
  ctx.fillStyle=col+'0.20)';
  tileQuadPath(x+0.5,y+0.5,1.0); ctx.fill();
  ctx.strokeStyle='rgba(24,12,5,0.85)'; ctx.lineWidth=lw+2.2/(cam.zoom||1);
  tileQuadPath(x+0.5,y+0.5,1.0); ctx.stroke();
  ctx.strokeStyle=col+'0.98)'; ctx.lineWidth=lw;
  tileQuadPath(x+0.5,y+0.5,1.0); ctx.stroke();
  [[x-0.5,y-0.5],[x+1.5,y-0.5],[x+1.5,y+1.5],[x-0.5,y+1.5]].forEach(function(cn){
    var cp=iso(cn[0],cn[1]), r2=TW*0.34;
    ctx.strokeStyle='#fff3df'; ctx.lineWidth=lw;
    ctx.beginPath();
    ctx.moveTo(cp[0]-r2,cp[1]); ctx.lineTo(cp[0],cp[1]-r2*0.5); ctx.lineTo(cp[0]+r2,cp[1]);
    ctx.stroke();
  });
  /* miękki cień pod duchem: budynek „wisi" nad placem, gotowy do postawienia */
  var cc=iso(x+0.5,y+0.5);
  ctx.fillStyle='rgba(30,16,6,0.35)';
  ctx.beginPath();
  ctx.ellipse(cc[0],cc[1]+TW*0.30,TW*0.92,TW*0.30,0,0,7);
  ctx.fill();
  var bobY=REDUCED_MOTION?0:Math.sin(S.t*2.6)*TW*0.035;
  /* duch to ten sam malowany sprite co gotowy budynek,
     półprzezroczysty i lekko unoszący się nad placem */
  if(spriteReady(S.tool)){
    drawBuildingSprite(S.tool,x,y,0.94,{bobY:-TW*0.06-bobY});
  } else {
    ctx.save();
    ctx.translate(0,-TW*0.06-bobY);
    ctx.globalAlpha=0.78;
    ctx.translate(cc[0],cc[1]); ctx.scale(1.22,1.22); ctx.translate(-cc[0],-cc[1]);
    drawShapeFlipped({type:S.tool,x:x,y:y,barrels:0,crates:0,blocks:0,grain:0,raw:0,refined:0,prodT:6,procT:0,flash:0,seed:0.4},true);
    ctx.globalAlpha=1;
    ctx.restore();
  }
  /* znak ✓/!/✗ nad duchem: stan nie tylko kolorem. Auto-droga
     znaczy „połączone po postawieniu”, więc nie wolno pokazywać !
     przy pasku mówiącym, że droga dociągnie się sama. */
  var ghostWarn=info.ok&&info.connected===false&&!ghostPlan;
  var gp=iso(x+1.55,y-0.25);
  var gr=Math.min(13,Math.max(8,TW*0.24))*uiZ();
  ctx.fillStyle=!info.ok?'#c73e2a':(ghostWarn?'#d98a1c':'#3f9e4d');
  ctx.beginPath(); ctx.arc(gp[0],gp[1]-TW*0.72-bobY,gr,0,7); ctx.fill();
  ctx.strokeStyle='#fff3df'; ctx.lineWidth=2.2*uiZ()+0.6; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.font='bold '+(gr*1.4)+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
  ctx.fillText(!info.ok?'✗':(ghostWarn?'!':'✓'),gp[0],gp[1]-TW*0.72-bobY+gr*0.5);
}

/* Bryły 3D w przestrzeni siatki: ściany, dachy i faktury rysowane
   z rzutowania izometrycznego, więc obrót kamery pokazuje inne fasady.
   Światło stałe w świecie: ściany -x/-y jaśniejsze, +x najciemniejsza. */
function proj(x,y,z){ var c=iso(x,y); return [c[0],c[1]-(z||0)]; }
function polyPts(pts,fill,stroke,lw){
  ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.closePath();
  if(fill){ ctx.fillStyle=fill; ctx.fill(); }
  if(stroke){ ctx.strokeStyle=stroke; ctx.lineWidth=lw||1; ctx.stroke(); }
}
function lerpPt(a,b,t){ return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }
function faceShade(dir){ return dir==='-x'?1.10:(dir==='-y'?1.0:(dir==='+y'?0.88:0.72)); }
/* słońce stoi w świecie po stronie -x/-y; jego rzut na ekran zmienia się
   z obrotem kamery i prowadzi błyski na kopułach, walcach i twarzach */
var _lightCache={angle:null,v:[0,0]};
function lightScreen(){
  if(_lightCache.angle===cam.angle) return _lightCache.v;
  var c=Math.cos(cam.angle), sn=Math.sin(cam.angle);
  var u=-0.82*c+0.57*sn, v=-0.82*sn-0.57*c; /* kierunek DO słońca po obrocie */
  _lightCache.angle=cam.angle;
  _lightCache.v=[(u-v)/1.42,(u+v)/1.42];
  return _lightCache.v;
}

