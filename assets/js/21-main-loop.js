/* Żaropył — moduł JS 21/22: 21-main-loop.js
   zakładki szuflady, start gry i pętla: stały tick, płynny render.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- zakładki szuflady: mniej informacji naraz ----------
   „Więcej” to pięć sekcji przełączanych chipami, jedna widoczna
   naraz — szuflada nigdy nie zamienia się w długą stronę kart. */
(function(){
  var tabs=document.querySelectorAll('.sideTabs button[data-tab]');
  var moreTabs=document.querySelectorAll('.moreTabs button[data-more-tab]');
  var curMore='logistyka';
  function showTab(name,more){
    if(more) curMore=more;
    tabs.forEach(function(b){ var on=b.dataset.tab===name; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false'); });
    moreTabs.forEach(function(b){ var on=b.dataset.moreTab===curMore; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false'); });
    document.querySelectorAll('#side [data-panel]').forEach(function(c){
      c.hidden=c.dataset.panel!==name||(name==='wiecej'&&c.dataset.more&&c.dataset.more!==curMore);
    });
    var side=document.getElementById('side');
    if(side) side.scrollTop=0;
    if(name==='cel') drawMinimap();
  }
  tabs.forEach(function(b){ b.addEventListener('click',function(){ showTab(b.dataset.tab); }); });
  moreTabs.forEach(function(b){ b.addEventListener('click',function(){ showTab('wiecej',b.dataset.moreTab); }); });
  window.__showSideTab=showTab;
})();

/* ---------- pętla: stały tick symulacji, płynny render ---------- */
/* Jedyny punkt awaryjnego rysunku: plansza awaryjna (gołe romby)
   wolno malować TYLKO, gdy draw() nie zdążył narysować terenu
   ani bytów. Wcześniej każdy catch zamalowywał nią malowaną
   planszę z roślinami i ludzikami — dokładnie kadr z telefonu
   na GitHub Pages — a catch w frame() dodatkowo unieważniał
   wszystkie cache'e przed nią, więc nawet wypieczony teren
   znikał i zostawały romby z kropkami ludzi. */
function drawOrEmergency(){
  try{ draw(); }
  catch(e){
    if(!drawOrEmergency._err){ drawOrEmergency._err=true; console.error(e); }
    if(!(typeof _drawPainted!=='undefined'&&_drawPainted)&&
       typeof drawEmergencyBoard==='function') drawEmergencyBoard();
  }
}
newGame();
resize();
menuCamPreview();
setTimeout(function(){ resize(); if(!S.started) menuCamPreview(); },60);
setTimeout(function(){ if(!S.started) menuCamPreview(); },400);
/* Telefon potrafi zgubić kontekst canvasu pod presją pamięci GPU
   (duże wypieki terenu/sprite'ów): bitmapa znika i widać samo
   ciemne tło CSS przy żywym HUD. preventDefault pozwala kontekst
   odzyskać, a po odzyskaniu wymuszamy rozmiar i repaint osady. */
cv.addEventListener('contextlost',function(e){ e.preventDefault(); });
cv.addEventListener('contextrestored',function(){
  /* wszystkie wypieczone warstwy mogły zniknąć z GPU: wypiekamy
     je od nowa, inaczej plansza zostaje pusta przy żywym HUD */
  if(typeof invalidateRenderCaches==='function') invalidateRenderCaches();
  else { terrainDirty=true; fogCanvasDirty=true; }
  resize(true);
  if(S&&S.started&&typeof camHomeSoon==='function') camHomeSoon();
  drawOrEmergency();
});
/* Powrót z tła na telefonie (blokada ekranu, inna aplikacja):
   bitmapa canvasu potrafi wrócić pusta albo w starym rozmiarze
   po schowaniu paska przeglądarki. Wymuszamy rozmiar i repaint
   od razu, nie przy następnej klatce rAF. */
document.addEventListener('visibilitychange',function(){
  if(document.hidden) return;
  resize(true);
  drawOrEmergency();
});
setTool(null);
updateHUD();
/* mapa widoczna nad arkuszem startowym od pierwszej klatki, nie
   dopiero po cyklu dławienia rAF pod nakładką; po wczytaniu grafik
   rysujemy raz jeszcze, żeby sprite'y zastąpiły zastępniki */
drawOrEmergency();
window.addEventListener('load',function(){
  if(fullOverlayOpen()){ drawOrEmergency(); }
});
var last=performance.now(), hudT=0, accumulator=0, visT=0; /* visT: czas animacji rysunku; S.t: tylko symulacja */
/* Interpolacja renderu: symulacja idzie stałym krokiem 1/60, ale ekran
   odświeża się np. 120×/s albo nierówno pod obciążeniem — bez interpolacji
   ludziki poruszają się skokami i cała plansza wygląda, jakby się trzęsła.
   Rysujemy pozycje pomiędzy poprzednim a bieżącym krokiem symulacji. */
var _moversList=[],_savedList=[],_savedPool=[],_moverGroups=[null,null,null,null,null];
var _interpKeys=[['gait','_pgait'],['lean','_plean'],['tilt','_ptilt'],['face','_pface'],
  ['cargoSway','_psway'],['animMove','_pmove'],['air','_pair'],['elev','_pelev'],['bobZ','_pbobZ']];
function snapshotMovers(){
  var list=_moversList; list.length=0;
  if(S.builder)list.push(S.builder);
  if(S.worm)list.push(S.worm);
  /* tablica grup reużywana między klatkami, jak pule poniżej */
  var groups=_moverGroups;
  groups[0]=S.porters; groups[1]=S.soldiers; groups[2]=S.raiders;
  groups[3]=S.projectiles; groups[4]=S.parts;
  for(var gi=0;gi<groups.length;gi++)
    for(var gj=0;gj<groups[gi].length;gj++) list.push(groups[gi][gj]);
  for(var i=0;i<list.length;i++){
    var m=list[i];
    m._px=m.x; m._py=m.y;
    m._pgait=m.gait; m._plean=m.lean; m._ptilt=m.tilt;
    m._pface=m.face; m._psway=m.cargoSway; m._pmove=m.animMove; m._pair=m.air;
    m._pfacing=m.facing; m._pelev=m.elev; m._pbobZ=m.bobZ;
  }
  return list;
}
var drawMsEma=8, slowFrames=0, lastFrameAt=0;
/* elementy nakładek raz, nie getElementById ×9 + tablica
   i domknięcie w każdej klatce pętli na telefonie */
var _overlayEls=null;
function fullOverlayOpen(){
  if(!_overlayEls)
    _overlayEls=['ovStart','ovPause','ovRules','ovChronicle','ovEnd',
      'ovIntro','ovDecision','ovTree','ovStoryEvent'].map(function(id){
        return document.getElementById(id);
      });
  for(var i=0;i<_overlayEls.length;i++)
    if(_overlayEls[i]&&!_overlayEls[i].hidden) return true;
  return false;
}
function frame(now){
  /* karta ukryta albo pełnoekranowy overlay (start, kodeks, koniec,
     intro): pętla rAF stoi, budzi się rzadkim timerem i rysuje mapę
     raz na ~0,9 s pod overlayem. Telefon nie grzeje się w menu,
     a po zamknięciu overlaya gra wraca w maks. 200 ms. */
  if(document.hidden||fullOverlayOpen()){
    last=now; lastFrameAt=now; accumulator=0;
    if(!document.hidden&&now-(window._lastOverlayDraw||0)>900){
      window._lastOverlayDraw=now;
      drawOrEmergency();
    }
    setTimeout(function(){ requestAnimationFrame(frame); },document.hidden?400:200);
    return;
  }
  requestAnimationFrame(frame);
  /* 120 Hz na telefonie to dwa razy więcej pracy i ciepła bez
     widocznej różnicy w RTS — rysujemy maks. 60 klatek/s, a gdy
     rysowanie robi się ciężkie (>14 ms), telefon schodzi do ~32 FPS
     zamiast grzać się i przycinać nieregularnie */
  var frameGap=(PERF_MOBILE&&drawMsEma>14)?31:15.5;
  if(now-lastFrameAt<frameGap) return;
  var frameDt=(now-lastFrameAt)/1000; lastFrameAt=now;
  if(frameDt>0&&frameDt<0.5)
    PERF_STATS.fps=PERF_STATS.fps?PERF_STATS.fps*0.92+(1/frameDt)*0.08:1/frameDt;
  var dt=Math.min(0.06,(now-last)/1000); last=now;
  trauma=Math.max(0,trauma-dt*1.9);
  /* Błąd symulacji/kamery w jednej klatce nie może zostawić
     pustego canvasu („czarna plansza”, HUD żyje, mapa nie):
     łapiemy go, zerujemy akumulator i rysujemy dalej osadę.
     Pierwszy błąd idzie do konsoli, kolejne są ciche, żeby
     telefon nie płacił za logowanie co klatkę. */
  try{ updateCam(dt); tooltipTick(); }
  catch(e){ if(!frame._camErr){ frame._camErr=true; console.error(e); } }
  /* migawka interpolacji tylko, gdy symulacja naprawdę ruszy:
     w pauzie/po końcu gry alpha=1 i lista nie jest używana,
     a snapshot przepisywał pozycje wszystkich ludzików co klatkę */
  var movers=(!S.paused&&!S.over)?snapshotMovers():null, alpha=1;
  if(!S.paused&&!S.over){
    accumulator+=dt*S.speed;
    var step=1/60, guard=0;
    try{
      while(accumulator>=step&&guard<14){ stepSim(step); accumulator-=step; guard++; }
    }catch(e){
      if(!frame._simErr){ frame._simErr=true; console.error(e); }
      accumulator=0; guard=14;
    }
    if(guard>=14){ accumulator=0; alpha=1; }
    else alpha=clamp(accumulator/step,0,1);
    visT=S.t;
  } else {
    /* pauza/menu: zegar gry stoi (najazdy, cooldowny lektora i czas końca
       nie rosną), rusza się tylko animacja wody, ognia i dymu na rysunku */
    accumulator=0; visT+=dt*0.35;
  }
  var saved=null, realT=S.t;
  if(alpha<1){
    saved=_savedList; saved.length=0;
    for(var i=0;i<movers.length;i++){
      var u=movers[i], px=u._px==null?u.x:u._px, py=u._py==null?u.y:u._py;
      var sv=_savedPool[i];
      if(!sv){ sv={}; _savedPool[i]=sv; }
      sv.u=u; sv.x=u.x; sv.y=u.y; sv.gait=u.gait; sv.lean=u.lean; sv.tilt=u.tilt;
      sv.face=u.face; sv.cargoSway=u.cargoSway; sv.animMove=u.animMove; sv.air=u.air;
      sv.facing=u.facing; sv.elev=u.elev; sv.bobZ=u.bobZ;
      saved.push(sv);
      u.x=px+(u.x-px)*alpha; u.y=py+(u.y-py)*alpha;
      /* faza kroku i przechyły też między krokami symulacji,
         inaczej przy 120 Hz ciało drga względem płynnej pozycji */
      for(var ki=0;ki<_interpKeys.length;ki++){
        var kk=_interpKeys[ki][0], pk=_interpKeys[ki][1];
        if(u[pk]!=null&&u[kk]!=null) u[kk]=u[pk]+(u[kk]-u[pk])*alpha;
      }
      if(u._pfacing!=null&&u.facing!=null){
        var df=u.facing-u._pfacing;
        while(df>Math.PI)df-=Math.PI*2;
        while(df<-Math.PI)df+=Math.PI*2;
        u.facing=u._pfacing+df*alpha;
      }
    }
  }
  /* pod pełnym menu/kodeksem mapa jest niewidoczna — nie rysuj jej,
     symulacja i HUD działają dalej, telefon odpoczywa */
  var drawStart=performance.now();
  S.t=visT;
  /* błąd draw() poza safeLayer nie zamalowuje narysowanej
     planszy i nie unieważnia cache'ów: unieważnianie co kilka
     sekund wymuszało pełne wypieki terenu na telefonie, a plansza
     awaryjna po nim pokazywała gołe romby bez tekstur, roślin
     i ludzików (kadr z GitHub Pages). Awaryjny render tylko,
     gdy nic się nie narysowało — patrz drawOrEmergency(). */
  drawOrEmergency();
  S.t=realT;
  /* watchdog renderu telefonu, raz na ~2 s: TYLKO utrata kontekstu
     canvasu bez zdarzenia (presja pamięci GPU) = wypieki od nowa
     i repaint osady. Błąd pojedynczej warstwy jest już izolowany
     przez safeLayer i nie może kasować wszystkich cache'ów —
     to była pętla: błąd warstwy → invalidate → ciężki wypiek →
     presja GPU → kolejny błąd i goła plansza. */
  if(now-(frame._watchAt||0)>2000){
    frame._watchAt=now;
    var ctxLost=false;
    try{ ctxLost=!!(ctx.isContextLost&&ctx.isContextLost()); }catch(e){}
    if(ctxLost){
      if(typeof invalidateRenderCaches==='function') invalidateRenderCaches();
      resize(true);
      drawOrEmergency();
    }
  }
  var drawMs=performance.now()-drawStart;
  PERF_STATS.frames++;
  if(saved){
    saved.forEach(function(sv){
      sv.u.x=sv.x; sv.u.y=sv.y; sv.u.gait=sv.gait; sv.u.lean=sv.lean;
      sv.u.tilt=sv.tilt; sv.u.face=sv.face; sv.u.cargoSway=sv.cargoSway;
      sv.u.animMove=sv.animMove; sv.u.air=sv.air;
      sv.u.facing=sv.facing; sv.u.elev=sv.elev; sv.u.bobZ=sv.bobZ;
    });
  }
  /* adaptacyjna jakość: gdy rysowanie trwa za długo (telefon), obniż
     rozdzielczość canvasu krokami — płynność ważniejsza niż ostrość,
     a szarpanie znika. W górę nie wracamy, żeby nie oscylować. */
  drawMsEma=drawMsEma*0.92+drawMs*0.08;
  PERF_STATS.drawMs=drawMsEma;
  /* tryb termiczny (PERF_TIER, 01-core): ta sama granica 14 ms co
     zejście do ~32 FPS, ale z histerezą czasową — pojedyncza ciężka
     klatka (wypiek terenu po drodze) nie zdejmuje winiety i HUD,
     dopiero ~1,5 s trwałego obciążenia; powrót po ~3 s lekkości.
     Telefon, który raz się nagrzał, nie wraca od razu do pełnego
     obciążenia tylko dlatego, że jedna klatka była tania. */
  if(PERF_MOBILE){
    if(PERF_TIER===0&&drawMsEma>14){
      frame._tierHot=(frame._tierHot||0)+frameDt;
      if(frame._tierHot>1.5){ PERF_TIER=1; frame._tierHot=0; frame._tierCool=0; }
    } else if(PERF_TIER===0) frame._tierHot=0;
    else if(drawMsEma<9){
      frame._tierCool=(frame._tierCool||0)+frameDt;
      if(frame._tierCool>3){ PERF_TIER=0; frame._tierCool=0; frame._tierHot=0; }
    } else frame._tierCool=0;
  }
  /* sam czas JS rysowania nie widzi rasteryzacji GPU/CPU po draw():
     gdy klatki realnie wypadają poza rytm mimo umiarkowanego JS,
     też schodzimy z DPR, zamiast trzymać telefon w przycinkach */
  var rasterSlow=PERF_MOBILE&&drawMsEma>10&&frameDt>0.034;
  if((drawMsEma>20||rasterSlow)&&dprCap>1){
    if(++slowFrames>30){ slowFrames=0; dprCap=Math.max(1,dprCap-0.25);
      dprBoost=0; dprBoostBlockedUntil=performance.now()+30000; resize(true); }
  } else slowFrames=0;
  /* DPR boost przy zbliżeniu: przy zoomie widać mniej planszy (culling),
     więc telefon może rysować gęściej i budynki są ostre; przy oddaleniu
     wraca lżejszy canvas. Histereza + blokada po przycince = bez oscylacji. */
  if(PERF_MOBILE&&typeof cam!=='undefined'){
    var wantBoost=(cam.zoom>=1.5&&drawMsEma<14&&performance.now()>dprBoostBlockedUntil)?0.5:0;
    if(cam.zoom<1.15) wantBoost=0;
    else if(dprBoost>0&&cam.zoom>=1.15&&drawMsEma<18) wantBoost=0.5;
    /* przełączaj dopiero, gdy zoom się ustali — bez realokacji canvasu w środku szczypania */
    if(wantBoost!==dprBoost&&Math.abs(cam.tz-cam.zoom)<0.03){ dprBoost=wantBoost; resize(true); }
  }
  hudT-=dt;
  if(hudT<=0){ hudT=PERF_MOBILE?(PERF_TIER>0?0.5:0.25):0.15; updateHUD(); }
  if(S.started&&!S.paused&&!S.over){ autosaveT+=dt; if(autosaveT>=(PERF_MOBILE?15:10)){ autosaveT=0; scheduleAutosave(); } }
}
requestAnimationFrame(frame);
