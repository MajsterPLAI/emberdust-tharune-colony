/* Żaropył — moduł JS 2/22: 02-art-sprites.js
   malowane sprite'y budynków, ludzi i ryjowca (grafika chroniona).
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- grafika profesjonalna: malowane sprite'y jak w K&M ----------
   Budynki, ludzie i ryjowiec to pre-renderowane, ręcznie malowane
   sprite'y (assets/spr-*.webp) w stylu grafiki intro: piaskowiec,
   patynowana turkusowa miedź, bursztynowe okna, złota godzina.
   Rysowanie wektorowe zostaje tylko jako fallback, dopóki sprite
   się nie wczyta. Skala budynku liczona z rzutu footprintu 2x2,
   więc sprite trzyma się planszy także przy obrocie kamery. */
var SPRITES = {};
/* grafika rdzenia osady wczytana po pierwszym rysowaniu menu ma
   od razu wejść w kadr (budynki, tekstury terenu), a nie dopiero
   przy rzadkim odświeżeniu mapy pod nakładką (~0,9 s) — inaczej
   pierwszy stabilny kadr pokazuje teren bez budynków. Tylko przy
   otwartym menu startowym; w grze pętla rysuje i tak co klatkę. */
var _assetRedrawTimer=null;
function assetLoadedRedraw(){
  /* Grafiki z GitHub Pages dochodzą seriami (38 plików rdzenia):
     wcześniej każdy onload wymuszał pełny draw() z przekadrowaniem
     menu, a każda tekstura terenu dodatkowo pełny wypiek planszy
     (kilka canvasów 1960×1400) — na telefonie setki MB alokacji
     canvasu w pierwszych sekundach i presja GPU, po której render
     wpadał w awaryjny tryb z gołymi rombami. Redraw sklejamy do
     jednego po serii wczytań; teren wypieka się raz, z teksturami. */
  if(_assetRedrawTimer) return;
  _assetRedrawTimer=setTimeout(function(){
    _assetRedrawTimer=null;
    var ov=document.getElementById('ovStart');
    if(ov&&!ov.hidden&&typeof menuCamPreview==='function') menuCamPreview();
  },160);
}
function loadSprite(name){
  if(SPRITES[name]) return SPRITES[name];
  var img = new Image();
  img.decoding = 'async';
  img.onload = assetLoadedRedraw;
  img.src = 'assets/spr-' + name + '.webp';
  SPRITES[name] = img;
  return img;
}
/* Na start tylko rdzeń lenna i ludzie, których widać od razu.
   Budynki późnych plansz i warianty wojska doczytują się, gdy
   scenariusz je odblokuje albo gdy stary zapis je postawił —
   wcześniej telefon dekodował wszystkie 60 sprite'ów naraz. */
['warehouse','house','wind','cistern','refinery','bakery','greenhouse','quarry',
 'barracks','tower','construction','worm','porter','builder','knight','spearman',
 'archer','raider','porter-1','porter-2','porter-3','porter-4','porter-5','porter-6'
].forEach(loadSprite);
/* malowane tekstury terenu i sprite'y roślinności/głazów — ten sam
   poziom detali co budynki; po wczytaniu warstwa terenu wypieka się od nowa */
var TEX = {}, PROPIMG = {}, terrainDirty = true;
['rock','sand','road','cliff'].forEach(function(name){
  var img = new Image();
  img.onload = function(){ terrainDirty = true; assetLoadedRedraw(); };
  img.src = 'assets/tex-' + name + '.webp';
  TEX[name] = img;
});
['pine','acacia','bush','agave','grass','boulders','spire','crystal','deadtree'].forEach(function(name){
  var img = new Image();
  img.onload = assetLoadedRedraw;
  img.src = 'assets/prop-' + name + '.webp';
  PROPIMG[name] = img;
});
function texReady(name){ var i=TEX[name]; return !!(i && i.complete && i.naturalWidth > 0); }
function propReady(name){ var i=PROPIMG[name]; return !!(i && i.complete && i.naturalWidth > 0); }
var bgArt = new Image(); bgArt.src = 'assets/intro-keyart.webp';
var bgArtSoft = null; /* przyciemniona/rozmyta kopia intro na tło planszy */
bgArt.onload = function(){
  try{
    var bw0 = PERF_MOBILE?960:1280, bh0 = bw0*9/16;
    var c = document.createElement('canvas'); c.width = bw0; c.height = bh0;
    var g = c.getContext('2d');
    g.filter = 'brightness(0.52) saturate(0.88) blur(1.6px)';
    g.drawImage(bgArt, -12, -12, bw0+24, bh0+24);
    g.filter = 'none';
    bgArtSoft = c;
    assetLoadedRedraw(); /* tło doliny wchodzi w kadr menu od razu */
  }catch(e){ bgArtSoft = null; }
};
function spriteReady(name){
  var img = SPRITES[name]||loadSprite(name);
  return !!(img && img.complete && img.naturalWidth > 0);
}
/* Malowane sprite'y mają 480–640 px, a na telefonie w widoku całej
   mapy budynek zajmuje ~50 px bitmapy, ludzik ~22 px. Skalowanie
   oryginału co klatkę dla kilkudziesięciu budynków i ludzików to
   główny koszt rasteryzacji późnej planszy. Na telefonie trzymamy
   więc kopie przeskalowane raz do kubełka bliskiego rozmiarowi na
   ekranie (ta sama grafika, wysoka jakość skalowania); przy dużym
   zoomie wraca oryginał. Cache ma limit i czyści się przy zmianie
   kubełków zooma, więc nie rośnie bez końca. */
var _scaledSpriteCache=(typeof Map!=='undefined')?new Map():null; /* LRU 200, bez czyszczenia całości */
var _scaledUseSeq=0; /* stempel użycia kopii: trafienie nie rusza Mapy (delete+set na ludzika co klatkę) */
function scaledSprite(name,img,destW,destH){
  if(!PERF_MOBILE||!img||!img.naturalWidth) return img;
  var zoom=(typeof cam!=='undefined'&&cam&&cam.zoom)||1;
  var pxW=Math.abs(destW)*DPR*zoom, pxH=Math.abs(destH)*DPR*zoom;
  if(pxW>=img.naturalWidth*0.42||pxH>=img.naturalHeight*0.42) return img;
  /* kopia 1,3× większa niż ekran: końcowe pomniejszenie w drawImage
     działa jak supersampling AA, zamiast resamplingu 1:1 (miękkość) */
  var step=pxH<64?4:8;
  var bw=Math.max(step,Math.ceil(pxW*1.3/step)*step);
  var bh=Math.max(step,Math.ceil(pxH*1.3/step)*step);
  var key=name+'|'+bw+'x'+bh;
  var hit=_scaledSpriteCache?_scaledSpriteCache.get(key):null;
  if(hit&&(!hit.width||!hit.height)){ _scaledSpriteCache.delete(key); hit=null; }
  if(hit){ hit._used=++_scaledUseSeq; return hit; }
  var c=document.createElement('canvas'); c.width=bw; c.height=bh;
  var g=c.getContext('2d');
  g.imageSmoothingEnabled=true;
  try{ g.imageSmoothingQuality='high'; }catch(e){}
  g.drawImage(img,0,0,bw,bh);
  c._used=++_scaledUseSeq;
  if(_scaledSpriteCache){
    _scaledSpriteCache.set(key,c);
    while(_scaledSpriteCache.size>200){
      /* najstarsza kopia po stemplu użycia; skan tylko przy
         wypieku nowej kopii ponad limit, nie przy trafieniu */
      var _ok=null,_ou=Infinity;
      _scaledSpriteCache.forEach(function(v,k){
        if((v._used||0)<_ou){ _ou=v._used||0; _ok=k; }
      });
      if(_ok==null) break;
      var _oc=_scaledSpriteCache.get(_ok);
      if(_oc){ _oc.width=0; _oc.height=0; }
      _scaledSpriteCache.delete(_ok);
    }
  }
  return c;
}
function spriteSourceSize(img){
  return [img.naturalWidth||img.width,img.naturalHeight||img.height];
}
/* Głębia bez ruszania malowanych sprite'ów: to, co bliżej kamery, jest
   trochę większe i cieplejsze, dal planszy mniejsza i przygaszona mgłą.
   Skala liczona z viewDepth, więc przy obrocie kamery budynek rośnie,
   gdy plansza przybliża go do widza — jak w prawdziwym rzucie 3D. */
function depthK(x,y){
  if(typeof viewDepth!=='function'||typeof cam==='undefined') return 1;
  var d=viewDepth(x,y), span=(GW+GH)*0.5;
  return clamp(1+d/span*0.075,0.925,1.075);
}
function depthFilter(x,y){
  if(PERF_MOBILE) return null; /* głębia zostaje w skali i cieniu */
  var k=depthK(x,y);
  if(Math.abs(k-1)<0.012) return null;
  var bright=(0.90+(k-0.925)/0.15*0.16).toFixed(3);
  var sat=(0.86+(k-0.925)/0.15*0.22).toFixed(3);
  return 'brightness('+bright+') saturate('+sat+')';
}
/* szerokość sprite'a budynku w jednostkach TW (footprint 2x2 = 2.0) */
var SPRITE_W = {warehouse:2.62, house:2.58, wind:2.05, cistern:2.52, refinery:2.58,
  bakery:2.52, greenhouse:2.56, quarry:2.62, barracks:2.72, tower:1.95, construction:2.62,
  studnia:2.45, akwedukt:2.70, fontanna:2.50, sad:2.62, spichlerz:2.55, mlyn:2.28,
  wedzarnia:2.52, pasieka:2.58, ciesielnia:2.58, cegielnia:2.58, kuznia:2.42,
  warsztat:2.62, szklarnia:2.50, destylarnia:2.34, mennica:2.52, karczma:2.48,
  targ:2.64, kaplica:2.36, szkola:2.46, laznia:2.54, teatr:2.62, ratusz:2.44,
  dzwonnica:2.08, baszta:2.46, palisada:2.62, lazaret:2.58, stajnia:2.58,
  obserwatorium:2.38, pomnik:2.42, latarnia:2.02, zbrojownia:2.46};
/* Rysuje malowany sprite budynku zakotwiczony podstawą w środku
   footprintu. Przy obrocie kamery budynek przechodzi przez węższy
   profil i pokazuje drugą stronę (lustro), więc nie jest płaską
   naklejką. Zwraca {cx, cy, roofY, w, h} do nakładek. */
/* Cień budynku na telefonie: jedna pre-renderowana elipsa gradientowa
   skalowana pod każdy budynek — bez tworzenia gradientu co klatkę
   dla każdego budynku z osobna. Ten sam miękki cień, zero kosztu. */
var _shadowSprite=null;
function buildingShadowSprite(){
  if(_shadowSprite) return _shadowSprite;
  var c=document.createElement('canvas'); c.width=160; c.height=80;
  var g=c.getContext('2d');
  g.translate(80,40); g.scale(1,0.5);
  var gr=g.createRadialGradient(0,0,4,0,0,80);
  gr.addColorStop(0,'rgba(38,20,7,0.36)');
  gr.addColorStop(0.62,'rgba(38,20,7,0.20)');
  gr.addColorStop(1,'rgba(38,20,7,0)');
  g.fillStyle=gr; g.beginPath(); g.arc(0,0,80,0,7); g.fill();
  _shadowSprite=c; return c;
}
function drawBuildingSprite(type, bx, by, alpha, opts){
  var img = SPRITES[type];
  var cx = bx + 0.5, cy = by + 0.5;
  var c = iso(cx, cy);
  var corners = [[cx-1,cy-1],[cx+1,cy-1],[cx+1,cy+1],[cx-1,cy+1]].map(function(p){ return iso(p[0],p[1]); });
  var xs = corners.map(function(p){ return p[0]; });
  var projW = Math.max.apply(null, xs) - Math.min.apply(null, xs);
  var rotK = 0.72 + 0.28 * clamp(projW / (2 * TW), 0.7, 1.15);
  var ang = (typeof cam !== 'undefined' && cam) ? cam.angle : 0;
  var profileK = 0.80 + 0.20 * Math.abs(Math.cos(ang));
  var flip = Math.cos(ang) < 0 ? -1 : 1;
  var dk = depthK(cx, cy);
  var w = TW * (SPRITE_W[type] || 2.55) * rotK * profileK * dk;
  var h = w * img.naturalHeight / img.naturalWidth;
  img = scaledSprite(type,img,w,h);
  var baseY = c[1] + TW * 0.54 + ((opts && opts.bobY) || 0);
  /* długi miękki cień bryły: kierunek przeciwnie do słońca w świecie,
     długość rośnie z wysokością sprite'a — wieża rzuca dłuższy cień
     niż chata, a przy obrocie kamery cień wędruje razem z planszą */
  if(!opts || opts.castShadow !== false){
    var shA = iso(cx + 0.85, cy + 0.68), shB = iso(cx, cy);
    var sdx = shA[0] - shB[0], sdy = shA[1] - shB[1];
    var sLen = Math.sqrt(sdx*sdx + sdy*sdy) || 1;
    var cast = clamp(h * 0.34, TW * 0.35, TW * 1.15);
    ctx.save();
    if(alpha != null) ctx.globalAlpha = alpha;
    ctx.translate(c[0], baseY - TW * 0.06);
    ctx.rotate(Math.atan2(sdy, sdx));
    if(PERF_MOBILE){
      /* współdzielony sprite cienia zamiast gradientu per budynek */
      ctx.drawImage(buildingShadowSprite(), -w * 0.10, -w * 0.20,
        cast + w * 0.62, w * 0.40);
    } else {
      var shGrad = ctx.createLinearGradient(0, 0, cast + w * 0.42, 0);
      shGrad.addColorStop(0, 'rgba(38,20,7,0.34)');
      shGrad.addColorStop(1, 'rgba(38,20,7,0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse((cast + w * 0.42) / 2, 0, (cast + w * 0.42) / 2, w * 0.20, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  if(alpha != null) ctx.globalAlpha = alpha;
  var bFilter = PERF_MOBILE ? null : ((opts && opts.filter) || depthFilter(cx, cy));
  if(bFilter){ try{ ctx.filter = bFilter; }catch(e){} }
  if(opts && opts.reveal != null){
    var reveal = clamp(opts.reveal, 0, 1);
    ctx.beginPath();
    ctx.rect(c[0] - w / 2 - 2, baseY - h * reveal, w + 4, h * reveal + 2);
    ctx.clip();
  }
  ctx.translate(c[0], 0);
  ctx.scale(flip, 1);
  ctx.drawImage(img, -w / 2, baseY - h, w, h);
  ctx.restore();
  return {cx:c[0], cy:c[1], roofY:baseY - h, w:w, h:h};
}
/* Sprite postaci: stopy zakotwiczone w punkcie (x,y) świata.
   Jedna malowana poza jest animowana jak marionetka z ciężarem:
   nogi zostają na ziemi i tylko pracują sprężyną kolan, tułów unosi się
   w locie kroku, kołysze na boki, pochyla od przyspieszenia i ładunku,
   a obrót w drugą stronę przechodzi przez wąski profil zamiast
   natychmiastowego odbicia lustrzanego. */
function drawFigureSprite(name, x, y, heightTW, dir, bob, lean, alpha, pose){
  var img = SPRITES[name];
  var c = iso(x, y);
  var h = TW * heightTW * depthK(x, y);
  var w = h * img.naturalWidth / img.naturalHeight * ((pose && pose.widthK) || 1);
  img = scaledSprite(name,img,w,h);
  var srcW = img.naturalWidth||img.width, srcH = img.naturalHeight||img.height;
  ctx.save();
  if(alpha != null) ctx.globalAlpha = alpha;
  var fFilter = PERF_MOBILE ? null : ((pose && pose.filter) || depthFilter(x, y));
  if(fFilter){ try{ ctx.filter = fFilter; }catch(e){} }
  if(!pose){
    ctx.translate(c[0], c[1] + TW * 0.10 - (bob || 0));
    if(lean) ctx.rotate(lean);
    ctx.scale(dir < 0 ? -1 : 1, 1);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    return c;
  }
  var groundY = c[1] + TW * 0.10 + ((pose && pose.elevY) || 0);
  var face = pose.face != null ? pose.face : (dir < 0 ? -1 : 1);
  if(pose.heading != null){
    /* kierunek marszu w rzucie kamery: profil zwęża się, gdy postać
       idzie w głąb albo ku kamerze, a lustro następuje w najwęższym
       ustawieniu — obrót planszy obraca też ludziki */
    var ang = (typeof cam !== 'undefined' && cam) ? cam.angle : 0;
    var hu = Math.cos(pose.heading + ang), hv = Math.sin(pose.heading + ang);
    var screenX = (hu - hv) / 1.414, front = (hu + hv) / 1.414;
    face = (screenX < 0 ? -1 : 1) * (0.58 + 0.42 * Math.abs(screenX));
    if(front < -0.45 && !pose.filter && !PERF_MOBILE){ try{ ctx.filter = 'brightness(0.84) saturate(0.92)'; }catch(e){} }
  }
  if(Math.abs(face) < 0.16) face = face < 0 ? -0.16 : 0.16;
  var hipFrac = pose.hipFrac || 0.60, overlap = 0.035;
  var legScale = pose.legScale != null ? pose.legScale : 1;
  var squash = pose.squash != null ? pose.squash : 1;
  /* nogi: dolny wycinek sprite'a, podeszwa zawsze na ziemi */
  ctx.save();
  ctx.translate(c[0] + (pose.sway || 0) * 0.35, groundY);
  ctx.scale(face, 1);
  ctx.transform(1, 0, pose.legSkew || 0, legScale, 0, 0);
  var legSrcY = srcH * (hipFrac - overlap);
  var legSrcH = srcH * (1 - hipFrac + overlap);
  var legDstH = h * (1 - hipFrac + overlap);
  ctx.drawImage(img, 0, legSrcY, srcW, legSrcH,
    -w / 2, -legDstH, w, legDstH);
  ctx.restore();
  /* tułów: obrót wokół bioder, uniesienie tylko górnej połowy ciała */
  ctx.save();
  var hipY = groundY - h * (1 - hipFrac) * legScale - (pose.bob || 0);
  ctx.translate(c[0] + (pose.sway || 0), hipY);
  /* tułów kontruje biodra: przy kroku obraca się przeciwnie do miednicy,
     więc sylwetka ma masę i skręt kręgosłupa, nie jest sztywną naklejką */
  ctx.rotate((pose.roll || 0) - Math.sin(pose.gait || 0) * 0.030 * (pose.move || 0));
  ctx.scale(face, squash);
  var torsoSrcH = srcH * (hipFrac + overlap);
  var torsoDstH = h * (hipFrac + overlap);
  ctx.drawImage(img, 0, 0, srcW, torsoSrcH,
    -w / 2, -torsoDstH + h * overlap, w, torsoDstH);
  ctx.restore();
  ctx.restore();
  return c;
}
/* Wariant malowanej postaci: tragarze i tragarzki mają po trzy różne
   twarze/stroje, banici trzy sylwetki, włócznicy i łucznicy po dwie
   dodatkowe. Wybór jest stały dla imienia, więc Anka zawsze wygląda
   jak Anka, a nie zmienia twarzy co klatkę. */
function figureSpriteFor(u, role){
  var variants = null;
  if(role === 'porter'){
    var female = (typeof FEMALE_NAMES !== 'undefined') && FEMALE_NAMES.indexOf(u.name) >= 0;
    variants = female ? ['porter-1','porter-3','porter-5'] : ['porter-2','porter-4','porter-6'];
  } else if(role === 'raider'){
    variants = ['raider','raider-1','raider-2'];
  } else if(role === 'spearman'){
    variants = ['spearman','spearman-2','spearman-1'];
  } else if(role === 'archer'){
    variants = ['archer','archer-2','archer-1'];
  }
  if(!variants) return role === 'hero' ? 'knight' : role;
  if(u._sprVariant == null){
    var seed = (u.name || role) + '|' + Math.round((u.y || 0) * 10) + '|' +
      Math.round(((u.bob || 0) % 6.28) * 100);
    u._sprVariant = (typeof hashStr === 'function' ? hashStr(seed) : seed.length) % variants.length;
  }
  var chosen = variants[u._sprVariant % variants.length];
  return spriteReady(chosen) ? chosen : (role === 'hero' ? 'knight' : role);
}
/* Ładunek na ramieniu malowanego tragarza: worek, beczka albo skrzynia
   z deskami i okuciami, kołysząca się za ciałem. Na telefonie kształt
   ładunku wypiekany jest raz na typ (6 typów) i rysowany jednym
   drawImage z obrotem kołysania — zamiast kilkunastu ścieżek na
   każdego tragarza co klatkę. */
var _cargoCache={}, _badgeCache={};
function cargoSprite(cargo){
  var hit=_cargoCache[cargo];
  if(hit) return hit;
  var canvas=document.createElement('canvas'); canvas.width=72; canvas.height=72;
  var g=canvas.getContext('2d');
  g.translate(36,36); g.scale(3,3);
  var realCtx=ctx, realTW=TW; ctx=g; TW=44;
  try{ drawCargoShape(cargo); }finally{ ctx=realCtx; TW=realTW; }
  _cargoCache[cargo]=canvas;
  return canvas;
}
function cargoBadgeSprite(color){
  var hit=_badgeCache[color];
  if(hit) return hit;
  var canvas=document.createElement('canvas'); canvas.width=48; canvas.height=48;
  var g=canvas.getContext('2d');
  g.translate(24,24); g.scale(3,3);
  var realTW=TW; TW=44;
  g.fillStyle='rgba(20,10,5,0.82)';
  g.beginPath(); g.arc(0,0,TW*0.115,0,7); g.fill();
  g.fillStyle=color;
  g.beginPath(); g.arc(0,0,TW*0.082,0,7); g.fill();
  g.fillStyle='rgba(255,255,255,0.75)';
  g.beginPath(); g.arc(-TW*0.03,-TW*0.03,TW*0.026,0,7); g.fill();
  TW=realTW;
  _badgeCache[color]=canvas;
  return canvas;
}
function drawCargoSprite(u, c, hh, dir, pose, cargo){
  if(!cargo) return;
  var sway = (pose.sway || 0) + (u.cargoSway || 0) * TW * 0.07;
  var x = c[0] - dir * TW * 0.21 + sway;
  var y = c[1] + TW * 0.10 - TW * hh * 0.80 - (pose.bob || 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir * 0.06 + Math.sin((u.gait || 0) - 0.7) * 0.05 * (pose.move || 0));
  if(PERF_MOBILE){
    var box=TW*24/44;
    ctx.drawImage(cargoSprite(cargo),-box/2,-box/2,box,box);
    ctx.restore();
    return;
  }
  drawCargoShape(cargo);
  ctx.restore();
}
function drawCargoShape(cargo){
  var U = TW / 30;
  var s = TW * 0.34;
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,8,0.45)';
  ctx.shadowBlur = PERF_MOBILE ? 0 : 3 * U;
  ctx.shadowOffsetY = 2 * U;
  if(cargo === 'water'){
    if(PERF_MOBILE){ ctx.fillStyle = '#1d9c8e'; }
    else {
      var bg = ctx.createLinearGradient(-s/2, 0, s/2, 0);
      bg.addColorStop(0, '#0f5f56'); bg.addColorStop(0.45, '#35d8c6'); bg.addColorStop(1, '#14665e');
      ctx.fillStyle = bg;
    }
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 0.52, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(62,40,20,0.85)'; ctx.lineWidth = 1.8 * U;
    [-0.30, 0, 0.30].forEach(function(fy){
      ctx.beginPath(); ctx.ellipse(0, s * fy, s * 0.42, s * 0.10, 0, 0, Math.PI); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-s * 0.16, -s * 0.20, s * 0.10, s * 0.20, -0.3, 0, 7); ctx.fill();
  } else if(cargo === 'grain' || cargo === 'raw' || cargo === 'food'){
    var col = cargo === 'grain' ? ['#e8c96a','#a97f2e'] :
      (cargo === 'food' ? ['#9ed06a','#4e7a34'] : ['#ffb446','#a85a18']);
    if(PERF_MOBILE){ ctx.fillStyle = col[1]; }
    else {
      var sg = ctx.createRadialGradient(-s * 0.16, -s * 0.22, 1, 0, 0, s * 0.62);
      sg.addColorStop(0, col[0]); sg.addColorStop(1, col[1]);
      ctx.fillStyle = sg;
    }
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.48);
    ctx.quadraticCurveTo(-s * 0.52, -s * 0.18, -s * 0.46, s * 0.22);
    ctx.quadraticCurveTo(-s * 0.40, s * 0.54, 0, s * 0.54);
    ctx.quadraticCurveTo(s * 0.42, s * 0.54, s * 0.46, s * 0.18);
    ctx.quadraticCurveTo(s * 0.50, -s * 0.20, s * 0.16, -s * 0.48);
    ctx.quadraticCurveTo(0, -s * 0.36, -s * 0.16, -s * 0.48);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(74,48,20,0.8)'; ctx.lineWidth = 1.7 * U;
    ctx.beginPath(); ctx.moveTo(-s * 0.20, -s * 0.40); ctx.lineTo(s * 0.20, -s * 0.40); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,223,0.5)'; ctx.lineWidth = 1.3 * U;
    ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.18, s * 0.28, s * 0.05, s * 0.42); ctx.stroke();
  } else {
    if(PERF_MOBILE){ ctx.fillStyle = '#8a5f31'; }
    else {
      var cg = ctx.createLinearGradient(-s/2, -s/2, s/2, s/2);
      cg.addColorStop(0, '#b9824e'); cg.addColorStop(0.55, '#8a5f31'); cg.addColorStop(1, '#654321');
      ctx.fillStyle = cg;
    }
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(-s/2, -s/2, s, s, s * 0.10); else ctx.rect(-s/2, -s/2, s, s);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(52,32,14,0.9)'; ctx.lineWidth = 2 * U; ctx.stroke();
    ctx.strokeStyle = 'rgba(62,40,20,0.75)'; ctx.lineWidth = 1.5 * U;
    [-0.17, 0.17].forEach(function(fx){
      ctx.beginPath(); ctx.moveTo(s * fx, -s/2); ctx.lineTo(s * fx, s/2); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(-s/2, -s * 0.17); ctx.lineTo(s/2, -s * 0.17); ctx.stroke();
    ctx.fillStyle = cargo === 'stone' ? '#d8c8ec' : '#ff8f2e';
    ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.13, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(-s * 0.04, s * 0.07, s * 0.045, 0, 7); ctx.fill();
  }
  ctx.restore();
}
/* Cień kontaktowy: przy postawieniu stopy jest ciemny i zwarty,
   w locie kroku jaśniejszy i bardziej rozlany; prędkość rozciąga go
   wzdłuż ruchu na ekranie, a ładunek dociska sylwetkę do ziemi. */
function drawGroundShadow(u, c, wTW, hTW, baseAlpha){
  var spd = u.speedCur || 0;
  var air = u.air || 0;
  var mass = (typeof cargoMass === 'function') ? cargoMass(u) : 1;
  var screenVx = (u.vx || 0) - (u.vy || 0);
  /* długi cień postaci przeciwnie do słońca: wydłuża się w locie kroku
     i przy ładunku, skraca przy kontakcie stopy z ziemią */
  var lsSh=(typeof lightScreen==='function')?lightScreen():[-0.6,0];
  /* tryb termiczny: długi cień postaci znika, cień kontaktowy
     zostaje — ludzik nadal stoi na ziemi, ubywa drawImage na byt */
  if(typeof lightScreen === 'function'&&
     !(PERF_MOBILE&&typeof PERF_TIER!=='undefined'&&PERF_TIER>0)){
    var ls0 = lsSh, ll = Math.sqrt(ls0[0]*ls0[0] + ls0[1]*ls0[1]) || 1;
    var castLen = TW * (0.42 + air * 0.22) * (0.85 + mass * 0.15);
    ctx.save();
    ctx.translate(c[0], c[1] + TW * 0.10 + (u.elev || 0) * TW * 0.14);
    ctx.rotate(Math.atan2(-ls0[1] / ll * 0.42, -ls0[0] / ll));
    /* długi cień ze współdzielonego sprite'a, alfa niesie jasność —
       bez gradientu na każdą postać co klatkę */
    ctx.globalAlpha = clamp(baseAlpha * 1.5 * (1 - air * 0.35), 0, 1);
    ctx.drawImage(buildingShadowSprite(), -castLen * 0.08, -TW * hTW * 0.72,
      castLen * 1.16, TW * hTW * 1.44);
    ctx.restore();
  }
  ctx.save();
  /* cień pada przeciwnie do słońca i obraca się razem z kamerą */
  ctx.translate(c[0] - lsSh[0] * TW * 0.13 + screenVx * TW * 0.016, c[1] + TW * 0.10 + (u.elev || 0) * TW * 0.14 + Math.abs(lsSh[1]) * TW * 0.03);
  ctx.rotate(clamp(screenVx * 0.030, -0.11, 0.11));
  var stretch = 1 + clamp(spd / 3, 0, 1) * 0.20;
  /* na telefonie jedna elipsa kontaktowa o sumarycznej ciemności
     zamiast dwóch nakładanych — przy rozmiarze postaci na ekranie
     różnica jest niewidoczna, a to 80 wypełnień mniej na klatkę */
  var contactAlpha=PERF_MOBILE
    ? baseAlpha*(1-air*0.30)*(0.88+mass*0.10)+baseAlpha*0.30*(1-air*0.55)
    : baseAlpha*(1-air*0.30)*(0.88+mass*0.10);
  ctx.fillStyle = 'rgba(40,20,7,' + clamp(contactAlpha,0,1).toFixed(3) + ')';
  ctx.beginPath();
  ctx.ellipse(0, 0, TW * wTW * stretch * (1 + air * 0.10),
    TW * hTW * (1 + air * 0.18), 0, 0, 7);
  ctx.fill();
  if(!PERF_MOBILE){
    ctx.fillStyle = 'rgba(30,16,6,' + (baseAlpha * 0.55 * (1 - air * 0.55)).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(-TW * 0.03, 0, TW * wTW * 0.58 * stretch, TW * hTW * 0.62, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

