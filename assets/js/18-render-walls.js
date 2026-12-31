/* Żaropył — moduł JS 18/22: 18-render-walls.js
   faktury ścian budynków w duchu sprite'ów RTS.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* --- faktury ścian w duchu sprite'ów RTS: warstwy, dither, kontur, światło --- */
function facePt(pts,u,v){ return lerpPt(lerpPt(pts[0],pts[1],u),lerpPt(pts[3],pts[2],u),v); }
function ptsQuad(pts,u0,u1,v0,v1,fill,stroke){
  polyPts([facePt(pts,u0,v0),facePt(pts,u1,v0),facePt(pts,u1,v1),facePt(pts,u0,v1)],fill,stroke,1);
}
function ptsLine(pts,u0,v0,u1,v1,style,width){
  var a=facePt(pts,u0,v0), b=facePt(pts,u1,v1);
  ctx.strokeStyle=style; ctx.lineWidth=width||1; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
}
function speckle(pts,seed,n,light){
  /* dithering jak w ręcznie malowanych sprite'ach: drobne punkty łamią płaski kolor */
  for(var i=0;i<n;i++){
    var u=hash(seed*91+i*3.7,seed*57+i), v=hash(seed*31+i,seed*83+i*5.3);
    var q=facePt(pts,u,v);
    ctx.fillStyle=(i%3===0)?(light||'rgba(255,240,210,0.13)'):'rgba(42,24,16,0.13)';
    ctx.fillRect(q[0],q[1],1.6,1.6);
  }
}
function wallTexture(pts,dir,kind,seed){
  seed=(seed==null?0.4:seed)+({'-x':0.11,'-y':0.23,'+y':0.37,'+x':0.53}[dir]||0);
  var i,j,u,v;
  if(kind==='stone'||kind==='brick'){
    var rows=kind==='brick'?9:6;
    for(var r=0;r<rows;r++){
      var v0=r/rows, v1=(r+1)/rows, uu=(r%2)*-0.09;
      var guard=0;
      while(uu<1&&guard++<9){
        var w=kind==='brick'?0.16:(0.17+hash(seed*40+r*7+guard,seed*19+r)*0.20);
        var tone=hash(seed*71+r*13+guard*3,seed*29+guard);
        ptsQuad(pts,Math.max(0,uu+0.008),Math.min(1,uu+w-0.008),v0+0.012,v1-0.012,
          tone>0.62?'rgba(255,238,210,0.14)':(tone<0.3?'rgba(40,24,22,0.16)':'rgba(255,255,255,0.03)'),
          kind==='brick'?'rgba(70,36,26,0.45)':'rgba(52,38,36,0.42)');
        /* górna krawędź kamienia łapie światło, dolna daje cień fugi */
        ptsLine(pts,Math.max(0,uu+0.01),v0+0.03,Math.min(1,uu+w-0.01),v0+0.03,'rgba(255,240,214,0.20)',1);
        uu+=w;
      }
    }
    if(kind==='stone'){
      /* ciosy narożne: większe, jaśniejsze bloki naprzemiennie w narożach */
      for(var q2=0;q2<rows;q2++){
        if(q2%2===0){ ptsQuad(pts,0,0.10,q2/rows,(q2+1)/rows,'rgba(255,242,218,0.20)','rgba(52,38,36,0.55)');
                       ptsQuad(pts,0.90,1,q2/rows,(q2+1)/rows,'rgba(255,242,218,0.13)','rgba(52,38,36,0.55)'); }
        else { ptsQuad(pts,0,0.065,q2/rows,(q2+1)/rows,'rgba(255,242,218,0.13)','rgba(52,38,36,0.5)');
               ptsQuad(pts,0.935,1,q2/rows,(q2+1)/rows,'rgba(255,242,218,0.20)','rgba(52,38,36,0.55)'); }
      }
      /* otwory po rusztowaniu (putlogi) i zacieki pod okapem */
      [0.26,0.52,0.78].forEach(function(hu){ ptsQuad(pts,hu,hu+0.035,0.13,0.20,'rgba(28,18,16,0.75)'); });
      for(i=0;i<3;i++){ u=0.18+hash(seed*13+i,seed*7)*0.64;
        ptsLine(pts,u,0.02,u+(hash(seed+i,seed)-0.5)*0.03,0.30+hash(seed,seed+i)*0.4,'rgba(46,32,28,0.20)',2.2); }
      /* resztki wapiennej pobiały i mech przy ziemi */
      ptsQuad(pts,0.14+seed%0.2,0.42+seed%0.2,0.30,0.55,'rgba(250,240,222,0.10)');
      for(i=0;i<7;i++){ var mp=facePt(pts,hash(seed*3+i,seed),0.90+hash(seed,seed*5+i)*0.08);
        ctx.fillStyle='rgba(53,150,132,0.35)'; ctx.beginPath(); ctx.ellipse(mp[0],mp[1],3.4,1.7,0,0,7); ctx.fill(); }
    }
    speckle(pts,seed,16);
  } else if(kind==='timber'){
    /* mur pruski: pola plecionki z gliną między słupami, ryglami i zastrzałami */
    var bays=[[0.03,0.36],[0.36,0.68],[0.68,0.97]];
    bays.forEach(function(bay,bi){
      for(var pr=0;pr<2;pr++){
        var pv0=pr?0.55:0.07, pv1=pr?0.93:0.49;
        var tone2=hash(seed*47+bi*7+pr,seed*23+bi);
        ptsQuad(pts,bay[0]+0.015,bay[1]-0.015,pv0,pv1,
          tone2>0.55?'rgba(255,244,220,0.13)':'rgba(120,82,48,0.10)');
        /* poziome witki plecionki prześwitujące spod gliny */
        for(var wk=1;wk<4;wk++)
          ptsLine(pts,bay[0]+0.03,pv0+(pv1-pv0)*wk/4,bay[1]-0.03,pv0+(pv1-pv0)*wk/4,'rgba(122,84,46,0.20)',1);
      }
    });
    /* pęknięcia gliny */
    for(i=0;i<2;i++){ u=0.16+hash(seed*17+i,seed)*0.66; v=0.18+hash(seed,seed*11+i)*0.5;
      ptsLine(pts,u,v,u+0.05,v+0.12,'rgba(96,64,36,0.45)',1);
      ptsLine(pts,u+0.05,v+0.12,u+0.02,v+0.22,'rgba(96,64,36,0.4)',1); }
    var beamW=Math.max(2.4,TW*0.062), beamCol='rgba(66,38,18,0.95)', beamHi='rgba(214,164,104,0.55)';
    function beam(u0,v0,u1,v1,w){ ptsLine(pts,u0,v0,u1,v1,beamCol,w||beamW);
      ptsLine(pts,u0,v0-0.012,u1,v1-0.012,beamHi,1.1); }
    beam(0.01,0.045,0.99,0.045);            /* oczep */
    beam(0.01,0.955,0.99,0.955,beamW*1.15); /* podwalina */
    beam(0.01,0.52,0.99,0.52,beamW*0.8);    /* rygiel */
    [0.035,0.36,0.68,0.965].forEach(function(pu){ beam(pu,0.03,pu,0.97); }); /* słupy */
    beam(0.05,0.50,0.34,0.08,beamW*0.72);   /* zastrzały */
    beam(0.95,0.50,0.70,0.08,beamW*0.72);
    beam(0.05,0.54,0.34,0.94,beamW*0.72);
    beam(0.95,0.54,0.70,0.94,beamW*0.72);
    /* kołki w złączach ciesielskich */
    [0.035,0.36,0.68,0.965].forEach(function(pu){ [0.045,0.52,0.955].forEach(function(pv){
      var pp=facePt(pts,pu,pv); ctx.fillStyle='#2e1a0c';
      ctx.beginPath(); ctx.arc(pp[0],pp[1],1.7,0,7); ctx.fill();
      ctx.fillStyle='rgba(255,226,180,0.7)'; ctx.beginPath(); ctx.arc(pp[0]-0.6,pp[1]-0.6,0.7,0,7); ctx.fill();
    });});
    speckle(pts,seed,10);
  } else if(kind==='plank'){
    for(i=0;i<6;i++){
      u=i/6;
      ptsQuad(pts,u+0.006,u+1/6-0.006,0.01,0.99,
        hash(seed*37+i,seed)>0.5?'rgba(255,238,206,0.10)':'rgba(48,28,14,0.10)','rgba(52,32,16,0.5)');
      ptsLine(pts,u+0.05,0.06,u+0.035,0.94,'rgba(70,44,22,0.30)',1); /* słój */
      if(hash(seed+i*3,seed*7)>0.55){ var kp=facePt(pts,u+0.09,0.25+hash(seed,seed+i)*0.5);
        ctx.strokeStyle='rgba(62,38,18,0.55)'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.ellipse(kp[0],kp[1],2.2,3,0,0,7); ctx.stroke(); }
    }
    [0.16,0.84].forEach(function(bv){ /* listwy z gwoździami */
      ptsQuad(pts,0.01,0.99,bv-0.035,bv+0.035,'rgba(74,46,22,0.55)');
      for(j=0;j<6;j++){ var np=facePt(pts,(j+0.5)/6,bv); ctx.fillStyle='#241610';
        ctx.beginPath(); ctx.arc(np[0],np[1],1.3,0,7); ctx.fill(); }
    });
    speckle(pts,seed,8);
  }
}

function box3(cx,cy,hx,hy,z0,z1,wall,roof,opts){
  opts=opts||{};
  var corners={};
  [[-hx,-hy,'a'],[hx,-hy,'b'],[hx,hy,'c'],[-hx,hy,'d']].forEach(function(k){
    corners[k[2]+'0']=proj(cx+k[0],cy+k[1],z0);
    corners[k[2]+'1']=proj(cx+k[0],cy+k[1],z1);
  });
  var faces=[
    {dir:'-y',pts:[corners.a1,corners.b1,corners.b0,corners.a0],fc:[cx,cy-hy]},
    {dir:'+x',pts:[corners.b1,corners.c1,corners.c0,corners.b0],fc:[cx+hx,cy]},
    {dir:'+y',pts:[corners.c1,corners.d1,corners.d0,corners.c0],fc:[cx,cy+hy]},
    {dir:'-x',pts:[corners.d1,corners.a1,corners.a0,corners.d0],fc:[cx-hx,cy]}
  ];
  var centerDepth=viewDepth(cx,cy);
  faces.forEach(function(f){ f.depth=viewDepth(f.fc[0],f.fc[1]); f.visible=f.depth>centerDepth+0.01; });
  faces.filter(function(f){return f.visible;})
       .sort(function(a,b){return a.depth-b.depth;})
       .forEach(function(f){
         polyPts(f.pts,shade(wall,faceShade(f.dir)),'rgba(38,22,18,0.72)',1.25);
         /* pionowy gradient światła: góra łapie słońce, dół tonie w cieniu gruntu */
         var gy0=Math.min(f.pts[0][1],f.pts[1][1]), gy1=Math.max(f.pts[2][1],f.pts[3][1]);
         if(gy1-gy0>4){
           var grd=ctx.createLinearGradient(0,gy0,0,gy1);
           grd.addColorStop(0,'rgba(255,238,205,'+(0.16*faceShade(f.dir)).toFixed(3)+')');
           grd.addColorStop(0.55,'rgba(255,238,205,0)');
           grd.addColorStop(1,'rgba(26,14,10,0.24)');
           polyPts(f.pts,grd);
         }
         if(opts.texture) wallTexture(f.pts,f.dir,opts.texture,opts.seed);
         /* okluzja przy ziemi i światło na górnej krawędzi */
         var ao=[lerpPt(f.pts[0],f.pts[3],0.66),lerpPt(f.pts[1],f.pts[2],0.66),f.pts[2],f.pts[3]];
         polyPts(ao,'rgba(38,20,14,0.20)');
         ctx.strokeStyle='rgba(255,232,196,0.42)'; ctx.lineWidth=1.3;
         ctx.beginPath(); ctx.moveTo(f.pts[0][0],f.pts[0][1]); ctx.lineTo(f.pts[1][0],f.pts[1][1]); ctx.stroke();
         if(opts.corbels){ /* kroksztyny pod okapem/blankami */
           for(var ci=0;ci<5;ci++) ptsQuad(f.pts,0.06+ci*0.19,0.13+ci*0.19,0.0,0.09,'rgba(70,48,34,0.85)','rgba(38,22,18,0.6)');
         }
         if(opts.plinth){
           /* kamienny cokół z bloków, z wysuniętą górną listwą */
           var p=[lerpPt(f.pts[0],f.pts[3],0.84),lerpPt(f.pts[1],f.pts[2],0.84),f.pts[2],f.pts[3]];
           polyPts(p,'rgba(74,56,62,0.72)');
           for(var bi=0;bi<5;bi++)
             ptsQuad(f.pts,bi*0.2+0.008,bi*0.2+0.192,0.855,0.99,
               bi%2?'rgba(255,238,214,0.10)':'rgba(30,20,24,0.14)','rgba(40,28,32,0.55)');
           ptsLine(f.pts,0,0.84,1,0.84,'rgba(255,238,214,0.4)',1.6);
         }
       });
  if(roof){
    var top=[corners.a1,corners.b1,corners.c1,corners.d1];
    polyPts(top,roof,'rgba(38,22,18,0.72)',1.25);
    if(opts.roofTexture==='plank'){
      for(var ri=1;ri<5;ri++) ptsLine(top,ri/5,0.02,ri/5,0.98,'rgba(52,32,16,0.4)',1);
      speckle(top,opts.seed||0.4,10);
    } else if(opts.roofTexture==='stone'){
      for(var rj=1;rj<4;rj++){ ptsLine(top,0,rj/4,1,rj/4,'rgba(40,28,36,0.4)',1);
                                ptsLine(top,rj/4,0,rj/4,1,'rgba(40,28,36,0.32)',1); }
    }
  }
  var ctr=proj(cx,cy,0), top2=proj(cx,cy,z1);
  return {cx:ctr[0],cy:ctr[1],roofY:top2[1],w:TW*hx*2,faces:faces,corners:corners};
}

function roofPrism(cx,cy,hx,hy,zBase,zRidge,axis,color,material,gableColor,seed){
  /* stromy dach dwuspadowy; axis 'x' = kalenica wzdłuż osi x.
     Materiał jak w średniowieczu: strzecha, gont, dachówka, łupek. */
  material=material||'shingle'; seed=seed==null?0.4:seed;
  var e=0.11; hx+=e; hy+=e;
  var A=[cx-hx,cy-hy],B=[cx+hx,cy-hy],C=[cx+hx,cy+hy],D=[cx-hx,cy+hy],R1,R2;
  if(axis==='x'){ R1=[cx-hx,cy]; R2=[cx+hx,cy]; } else { R1=[cx,cy-hy]; R2=[cx,cy+hy]; }
  function P(p,z){ return proj(p[0],p[1],z); }
  var slopes=axis==='x'
    ?[{pts:[P(A,zBase),P(B,zBase),P(R2,zRidge),P(R1,zRidge)],fc:[cx,cy-hy/2],sh:1.08},
      {pts:[P(C,zBase),P(D,zBase),P(R1,zRidge),P(R2,zRidge)],fc:[cx,cy+hy/2],sh:0.82}]
    :[{pts:[P(B,zBase),P(C,zBase),P(R2,zRidge),P(R1,zRidge)],fc:[cx+hx/2,cy],sh:0.74},
      {pts:[P(D,zBase),P(A,zBase),P(R1,zRidge),P(R2,zRidge)],fc:[cx-hx/2,cy],sh:1.12}];
  var gables=axis==='x'
    ?[{pts:[P(B,zBase),P(C,zBase),P(R2,zRidge)],fc:[cx+hx,cy],sh:0.80,gable:true},
      {pts:[P(D,zBase),P(A,zBase),P(R1,zRidge)],fc:[cx-hx,cy],sh:1.04,gable:true}]
    :[{pts:[P(A,zBase),P(B,zBase),P(R1,zRidge)],fc:[cx,cy-hy],sh:1.0,gable:true},
      {pts:[P(C,zBase),P(D,zBase),P(R2,zRidge)],fc:[cx,cy+hy],sh:0.88,gable:true}];
  var cd=viewDepth(cx,cy);
  gables.concat(slopes)
    .filter(function(f){ return viewDepth(f.fc[0],f.fc[1])>cd-0.6; })
    .sort(function(a,b){ return viewDepth(a.fc[0],a.fc[1])-viewDepth(b.fc[0],b.fc[1]); })
    .forEach(function(f){
      var pts=f.pts, i, j;
      if(f.gable){
        /* szczyt: ściana (nie dach) z więźbą — słup, zastrzały, jętką i okienkiem */
        polyPts(pts,shade(gableColor||color,f.sh),'rgba(38,22,18,0.72)',1.25);
        var apex=pts[2], bl=pts[0], br=pts[1], bc=lerpPt(bl,br,0.5);
        ctx.strokeStyle='rgba(66,38,18,0.9)'; ctx.lineWidth=Math.max(1.8,TW*0.045); ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(apex[0],apex[1]); ctx.lineTo(bc[0],bc[1]); ctx.stroke();
        var q1=lerpPt(bl,br,0.22), q2=lerpPt(bl,br,0.78), mid=lerpPt(apex,bc,0.45);
        ctx.lineWidth=Math.max(1.3,TW*0.032);
        ctx.beginPath(); ctx.moveTo(mid[0],mid[1]); ctx.lineTo(q1[0],q1[1]);
        ctx.moveTo(mid[0],mid[1]); ctx.lineTo(q2[0],q2[1]); ctx.stroke();
        var c1=lerpPt(bl,apex,0.42), c2=lerpPt(br,apex,0.42);
        ctx.beginPath(); ctx.moveTo(c1[0],c1[1]); ctx.lineTo(c2[0],c2[1]); ctx.stroke();
        var vent=lerpPt(apex,bc,0.34);
        ctx.fillStyle='rgba(30,18,12,0.9)';
        ctx.beginPath(); ctx.ellipse(vent[0],vent[1],3.2*(TW/44),4.2*(TW/44),0,0,7); ctx.fill();
        ctx.strokeStyle='rgba(232,196,150,0.8)'; ctx.lineWidth=1.2; ctx.stroke();
        /* wiatrownice na krawędziach szczytu */
        ctx.strokeStyle='rgba(58,34,16,0.95)'; ctx.lineWidth=Math.max(2,TW*0.05);
        ctx.beginPath(); ctx.moveTo(bl[0],bl[1]); ctx.lineTo(apex[0],apex[1]); ctx.lineTo(br[0],br[1]); ctx.stroke();
        return;
      }
      polyPts(pts,shade(color,f.sh),'rgba(38,22,18,0.72)',1.25);
      /* pts: [okapL, okapR, kalenicaR, kalenicaL]; v=0 okap, v=1 kalenica */
      if(material==='thatch'){
        for(i=0;i<=30;i++){ /* źdźbła biegnące w dół połaci */
          var tu=i/30+(hash(seed*13+i,seed)-0.5)*0.012;
          ptsLine(pts,tu,0.03,tu+(hash(seed,seed*7+i)-0.5)*0.02,0.97,
            i%3?'rgba(74,50,20,0.34)':'rgba(255,226,170,0.30)',1.15);
        }
        [0.30,0.55,0.79].forEach(function(bv){ ptsLine(pts,0,bv,1,bv,'rgba(74,50,20,0.30)',2); });
        /* gruba krawędź okapu ze zwisającą strzechą */
        ptsQuad(pts,0,1,0,0.075,'rgba(58,38,16,0.55)');
        for(i=0;i<16;i++){ var fp=facePt(pts,(i+0.5)/16,0);
          ctx.strokeStyle='rgba(84,58,24,0.8)'; ctx.lineWidth=1.4;
          ctx.beginPath(); ctx.moveTo(fp[0],fp[1]); ctx.lineTo(fp[0]+(hash(seed+i,seed)-0.5)*3,fp[1]+4.5*(TW/44)); ctx.stroke(); }
        /* kalenica owinięta słomą, przeszyta witkami */
        ptsQuad(pts,0,1,0.90,1,'rgba(255,230,180,0.28)');
        for(i=0;i<9;i++) ptsLine(pts,i/9,0.90,(i+0.7)/9,1,'rgba(74,50,20,0.55)',1.3);
      } else if(material==='tile'){
        for(i=0;i<=14;i++) ptsLine(pts,i/14,0.02,i/14,0.98,'rgba(60,26,18,0.38)',1.6);
        for(i=1;i<6;i++){ ptsLine(pts,0,i/6,1,i/6,'rgba(60,26,18,0.42)',1.6);
                          ptsLine(pts,0,i/6+0.018,1,i/6+0.018,'rgba(255,214,180,0.22)',1); }
        speckle(pts,seed+f.sh,12);
      } else if(material==='slate'){
        for(var sr=0;sr<6;sr++) for(var sc2=0;sc2<7;sc2++){
          var su=(sc2+(sr%2)*0.5)/7;
          if(su>0.97) continue;
          ptsQuad(pts,su+0.006,Math.min(1,su+1/7-0.006),sr/6+0.01,(sr+1)/6-0.01,
            hash(seed*31+sr*7+sc2,seed)>0.5?'rgba(255,255,255,0.10)':'rgba(16,20,30,0.14)','rgba(24,28,40,0.45)');
        }
      } else if(material==='metal'){
        for(i=1;i<6;i++) ptsLine(pts,i/6,0.01,i/6,0.99,'rgba(24,32,44,0.5)',1.4);
        [0.33,0.66].forEach(function(mv){ ptsLine(pts,0,mv,1,mv,'rgba(24,32,44,0.45)',1.4); });
        for(i=0;i<12;i++){ var rp=facePt(pts,(i%6+0.5)/6,0.12+Math.floor(i/6)*0.7);
          ctx.fillStyle='rgba(220,235,250,0.65)'; ctx.beginPath(); ctx.arc(rp[0],rp[1],1.2,0,7); ctx.fill(); }
        ptsQuad(pts,0,1,0.55,0.72,'rgba(190,225,255,0.10)');
      } else { /* gont drewniany */
        for(var gr=0;gr<7;gr++){
          ptsLine(pts,0,gr/7,1,gr/7,'rgba(42,24,14,0.5)',1.7);
          ptsLine(pts,0,gr/7+0.02,1,gr/7+0.02,'rgba(255,232,196,0.20)',1);
          for(j=0;j<8;j++){ var gu=(j+(gr%2)*0.5)/8;
            if(gu<1) ptsLine(pts,gu,gr/7,gu,(gr+1)/7,'rgba(42,24,14,0.34)',1);
            if(hash(seed*41+gr*9+j,seed*3)>0.72)
              ptsQuad(pts,gu+0.01,Math.min(1,gu+0.11),gr/7+0.015,(gr+1)/7-0.015,'rgba(255,238,206,0.13)');
          }
        }
        speckle(pts,seed+f.sh,10);
      }
      /* cień okapu + deska okapowa */
      ptsQuad(pts,0,1,0,0.055,'rgba(30,14,10,0.30)');
      ptsLine(pts,0,0.012,1,0.012,'rgba(52,32,16,0.9)',2.2);
    });
  /* belka kalenicowa i sterczyny na końcach */
  var r1=P(R1,zRidge),r2=P(R2,zRidge), U=TW/44;
  ctx.strokeStyle='rgba(58,34,16,0.95)'; ctx.lineWidth=Math.max(2.2,TW*0.055); ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(r1[0],r1[1]); ctx.lineTo(r2[0],r2[1]); ctx.stroke();
  ctx.strokeStyle='rgba(255,232,196,0.45)'; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(r1[0],r1[1]-1.4); ctx.lineTo(r2[0],r2[1]-1.4); ctx.stroke();
  [r1,r2].forEach(function(rp){
    ctx.fillStyle='#4a2c14';
    ctx.beginPath(); ctx.moveTo(rp[0],rp[1]-9*U); ctx.lineTo(rp[0]+3*U,rp[1]-3*U);
    ctx.lineTo(rp[0],rp[1]); ctx.lineTo(rp[0]-3*U,rp[1]-3*U); ctx.closePath(); ctx.fill();
  });
}
function cylinder3(cx,cy,r,z0,z1,color,topColor){
  var c0=proj(cx,cy,z0), c1=proj(cx,cy,z1), rx=r*TW, ry=r*TH;
  ctx.fillStyle=shade(color,0.82);
  ctx.beginPath();
  ctx.ellipse(c1[0],c1[1],rx,ry,0,Math.PI,0);
  ctx.lineTo(c0[0]+rx,c0[1]);
  ctx.ellipse(c0[0],c0[1],rx,ry,0,0,Math.PI);
  ctx.closePath(); ctx.fill();
  /* błysk i cień walca podążają za słońcem przy obrocie kamery */
  var lsx=lightScreen()[0];
  ctx.fillStyle='rgba(255,240,210,0.22)';
  ctx.fillRect(c1[0]+lsx*rx*0.55-rx*0.17,c1[1],rx*0.34,c0[1]-c1[1]);
  ctx.fillStyle='rgba(30,20,16,0.24)';
  ctx.fillRect(c1[0]-lsx*rx*0.62-rx*0.25,c1[1],rx*0.5,c0[1]-c1[1]);
  if(r>0.2){ /* obręcze i szwy zbiornika */
    [0.3,0.62].forEach(function(k){
      ctx.strokeStyle='rgba(35,38,44,0.75)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(c1[0],c1[1]+(c0[1]-c1[1])*k,rx,ry,0,0.12,Math.PI-0.12); ctx.stroke();
    });
    ctx.strokeStyle='rgba(30,20,16,0.30)'; ctx.lineWidth=1;
    [-0.5,0,0.5].forEach(function(k){
      ctx.beginPath(); ctx.moveTo(c1[0]+k*rx,c1[1]+ry*0.5); ctx.lineTo(c1[0]+k*rx,c0[1]-ry*0.2); ctx.stroke();
    });
  }
  ctx.fillStyle=topColor||shade(color,1.12);
  ctx.beginPath(); ctx.ellipse(c1[0],c1[1],rx,ry,0,0,7); ctx.fill();
  ctx.strokeStyle='rgba(45,28,30,0.55)'; ctx.lineWidth=1.1; ctx.stroke();
  return {cx:c0[0],cy:c0[1],roofY:c1[1]};
}
function dome3(cx,cy,r,zBase,h,color,alpha){
  var c=proj(cx,cy,zBase);
  ctx.globalAlpha=alpha==null?1:alpha;
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.ellipse(c[0],c[1],r*TW,h,0,Math.PI,0); ctx.closePath(); ctx.fill();
  var lsx2=lightScreen()[0];
  ctx.fillStyle='rgba(20,14,18,0.20)';
  ctx.beginPath(); ctx.ellipse(c[0]-lsx2*r*TW*0.45,c[1]-h*0.30,r*TW*0.52,h*0.62,lsx2*0.4,0,7); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(c[0]+lsx2*r*TW*0.34,c[1]-h*0.55,r*TW*0.30,h*0.34,lsx2*0.5,0,7); ctx.fill();
  ctx.globalAlpha=1;
  return c;
}
function faceQuad(face,u0,u1,v0,v1,fill,stroke){
  /* prostokąt na ścianie: u wzdłuż ściany, v od góry (0) do dołu (1) */
  var top=lerpPt(face.pts[0],face.pts[1],0), bot=lerpPt(face.pts[3],face.pts[2],0);
  function pt(u,v){ return lerpPt(lerpPt(face.pts[0],face.pts[1],u),lerpPt(face.pts[3],face.pts[2],u),v); }
  polyPts([pt(u0,v0),pt(u1,v0),pt(u1,v1),pt(u0,v1)],fill,stroke,1);
}
function frontFaces(g){ return g.faces.filter(function(f){return f.visible;})
  .sort(function(a,b){return b.depth-a.depth;}); }

function doorAndWindows(g,b,doorColor,style){
  /* Wejście jak w K&M: drzwi na ścianie od strony drogi, kamienny próg,
     ścieżka do drogi rysowana w drawBuilding; tu detal samej fasady. */
  var faces=frontFaces(g); if(!faces.length) return;
  var ent=entranceTile(b), doorDir=null, U=TW/44;
  if(ent){
    var dx=ent[0]-(b.x+0.5), dy=ent[1]-(b.y+0.5);
    doorDir=Math.abs(dx)>Math.abs(dy)?(dx>0?'+x':'-x'):(dy>0?'+y':'-y');
  }
  var lit=(b.seed||0.4)>0.3;
  function shutterWindow(f,u0){
    var u1=u0+0.15;
    /* okiennice z desek ze skośną listwą */
    [[u0-0.085,u0-0.012],[u1+0.012,u1+0.085]].forEach(function(sh){
      ptsQuad(f.pts,sh[0],sh[1],0.285,0.545,'rgba(96,62,34,0.92)','rgba(42,26,14,0.8)');
      ptsLine(f.pts,sh[0]+0.01,0.53,sh[1]-0.01,0.30,'rgba(52,32,16,0.8)',1.6);
      ptsLine(f.pts,(sh[0]+sh[1])/2,0.29,(sh[0]+sh[1])/2,0.54,'rgba(52,32,16,0.45)',1);
    });
    ptsQuad(f.pts,u0-0.018,u1+0.018,0.265,0.565,'#4a2c14');           /* rama */
    ptsQuad(f.pts,u0,u1,0.285,0.545,lit?'#ffdf9e':'#54687c');        /* szyba */
    ptsQuad(f.pts,u0,u0+0.07,0.285,0.41,lit?'rgba(255,248,220,0.75)':'rgba(200,225,240,0.35)');
    ptsQuad(f.pts,u0+0.078,u1,0.42,0.545,lit?'rgba(255,170,80,0.55)':'rgba(30,42,56,0.35)');
    ptsLine(f.pts,u0+0.075,0.285,u0+0.075,0.545,'#4a2c14',2);        /* krzyż okienny */
    ptsLine(f.pts,u0,0.415,u1,0.415,'#4a2c14',2);
    ptsQuad(f.pts,u0-0.03,u1+0.03,0.565,0.605,'rgba(210,190,160,0.95)','rgba(70,52,40,0.7)'); /* parapet */
    if((b.seed||0.4)>0.55){ /* doniczka z ziołami na parapecie */
      var hp=facePt(f.pts,u0+0.075,0.565);
      ctx.fillStyle='#9c4a24'; ctx.beginPath();
      ctx.moveTo(hp[0]-5*U,hp[1]); ctx.lineTo(hp[0]+5*U,hp[1]); ctx.lineTo(hp[0]+3.4*U,hp[1]+5*U); ctx.lineTo(hp[0]-3.4*U,hp[1]+5*U);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(70,150,80,0.95)'; ctx.lineWidth=1.5;
      for(var hb=-2;hb<=2;hb++){ ctx.beginPath(); ctx.moveTo(hp[0]+hb*2*U,hp[1]);
        ctx.quadraticCurveTo(hp[0]+hb*3*U,hp[1]-5*U,hp[0]+hb*4*U,hp[1]-7*U+Math.abs(hb)*U); ctx.stroke(); }
    }
  }
  function arrowSlit(f,u){
    ptsQuad(f.pts,u-0.045,u+0.045,0.20,0.52,'rgba(216,196,164,0.95)','rgba(70,52,40,0.75)');
    ptsQuad(f.pts,u-0.016,u+0.016,0.235,0.50,'#17100c');
    ptsQuad(f.pts,u-0.045,u+0.045,0.345,0.385,'#17100c'); /* poprzeczka krzyża strzelniczego */
  }
  faces.forEach(function(f,fi){
    var isDoorFace=(f.dir===doorDir)||(fi===0&&!faces.some(function(x){return x.dir===doorDir;}));
    if(isDoorFace){
      var big=(style==='gate');
      var du0=big?0.30:0.395, du1=big?0.70:0.605, dv0=big?0.24:0.36;
      /* kamienny portal: ościeża i łuk z klińców */
      ptsQuad(f.pts,du0-0.055,du1+0.055,dv0-0.085,1.0,'rgba(216,196,164,0.96)','rgba(70,52,40,0.8)');
      for(var vi=0;vi<7;vi++){ var vu=du0-0.04+vi*(du1-du0+0.08)/6;
        ptsLine(f.pts,vu,dv0-0.085,vu+(vu<0.5?-0.012:0.012),dv0-0.01,'rgba(90,68,50,0.75)',1.3); }
      ptsQuad(f.pts,du0-0.02,du1+0.02,dv0-0.03,1.0,'#2c1a0e');
      /* drzwi z pionowych desek */
      ptsQuad(f.pts,du0,du1,dv0,1.0,doorColor||'#3d2410');
      var boards=big?6:4;
      for(var bi2=1;bi2<boards;bi2++)
        ptsLine(f.pts,du0+(du1-du0)*bi2/boards,dv0+0.01,du0+(du1-du0)*bi2/boards,0.99,'rgba(20,12,6,0.65)',1.3);
      ptsLine(f.pts,du0+0.02,dv0+0.03,du0+0.02,0.97,'rgba(255,226,180,0.28)',1.2);
      /* żelazne zawiasy pasowe z nitami i kołatka */
      [dv0+0.10,0.78].forEach(function(hv){
        ptsQuad(f.pts,du0+0.005,du0+(du1-du0)*0.62,hv,hv+0.035,'#23262c');
        for(var ni=0;ni<3;ni++){ var np=facePt(f.pts,du0+0.03+ni*(du1-du0)*0.24,hv+0.017);
          ctx.fillStyle='#9aa2ac'; ctx.beginPath(); ctx.arc(np[0],np[1],1.25,0,7); ctx.fill(); }
      });
      var ring=facePt(f.pts,du1-0.045,(dv0+1)/2+0.06);
      ctx.strokeStyle='#c9ccd2'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.arc(ring[0],ring[1],3.4*U,0,7); ctx.stroke();
      ctx.fillStyle='#23262c'; ctx.beginPath(); ctx.arc(ring[0],ring[1]-3.6*U,1.7*U,0,7); ctx.fill();
      /* próg i stopień z kamienia */
      ptsQuad(f.pts,du0-0.07,du1+0.07,0.985,1.045,'rgba(198,178,148,0.98)','rgba(70,52,40,0.8)');
      ptsQuad(f.pts,du0-0.11,du1+0.11,1.045,1.09,'rgba(150,130,104,0.9)');
      /* latarnia przy drzwiach, migocze */
      var lp=facePt(f.pts,Math.min(0.93,du1+0.13),dv0+0.05);
      var flick=0.75+0.25*Math.sin(S.t*11+(b.seed||0.4)*20)+0.12*Math.sin(S.t*23);
      ctx.strokeStyle='#2c1a0e'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.moveTo(lp[0]-6*U,lp[1]-8*U); ctx.lineTo(lp[0],lp[1]-8*U); ctx.lineTo(lp[0],lp[1]-4*U); ctx.stroke();
      var lg=ctx.createRadialGradient(lp[0],lp[1],1,lp[0],lp[1],13*U);
      lg.addColorStop(0,'rgba(255,196,110,'+(0.55*flick)+')'); lg.addColorStop(1,'rgba(255,160,60,0)');
      ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lp[0],lp[1],13*U,0,7); ctx.fill();
      ctx.fillStyle='#2c1a0e'; ctx.fillRect(lp[0]-3.4*U,lp[1]-4.5*U,6.8*U,9*U);
      ctx.fillStyle='rgba(255,214,140,'+flick+')'; ctx.fillRect(lp[0]-2.2*U,lp[1]-3.2*U,4.4*U,6.4*U);
      if(style!=='slit'&&!big) shutterWindow(f,0.10);
    } else if(style==='slit'){
      arrowSlit(f,0.30); arrowSlit(f,0.70);
    } else {
      shutterWindow(f,0.13); shutterWindow(f,0.72);
    }
  });
}
function bannerPole(x,y,z0,z1,color,emblem){
  var a=proj(x,y,z0), b=proj(x,y,z1), U=TW/44;
  ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
  var wave=Math.sin(S.t*5+x)*2.4*U, dir=Math.cos(cam.angle)>=0?1:-1;
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(b[0],b[1]);
  ctx.lineTo(b[0]+dir*15*U,b[1]+3.5*U+wave);
  ctx.lineTo(b[0]+dir*11*U,b[1]+8*U+wave*0.6);
  ctx.lineTo(b[0],b[1]+8*U);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(45,24,10,0.6)'; ctx.lineWidth=1; ctx.stroke();
  if(emblem){ ctx.fillStyle=emblem; ctx.beginPath(); ctx.arc(b[0]+dir*5*U,b[1]+4*U,2.2*U,0,7); ctx.fill(); }
}
function crateAt(x,y,z,color){
  var g=box3(x,y,0.16,0.16,z,z+TW*0.20,color,shade(color,1.15),{texture:'plank',seed:x*0.37+y*0.61,roofTexture:'plank'});
  frontFaces(g).forEach(function(f){ /* ukośna listwa wzmacniająca */
    ptsLine(f.pts,0.04,0.92,0.96,0.08,'rgba(52,32,16,0.65)',2.2);
  });
}
function barrelAt(x,y,color){
  var c=proj(x,y,0), U=TW/44, h=TW*0.26, rx=0.145*TW, ry=0.145*TH;
  ctx.fillStyle='rgba(58,30,10,0.30)';
  ctx.beginPath(); ctx.ellipse(c[0]+3*U,c[1]+2*U,rx*1.05,ry*0.8,0,0,7); ctx.fill();
  cylinder3(x,y,0.145,0,h,color,shade(color,1.22));
  /* klepki i żelazne obręcze */
  ctx.strokeStyle='rgba(52,32,16,0.45)'; ctx.lineWidth=1;
  [-0.62,-0.3,0,0.3,0.62].forEach(function(k){
    ctx.beginPath(); ctx.moveTo(c[0]+k*rx,c[1]-h+ry*0.4); ctx.lineTo(c[0]+k*rx*1.04,c[1]-ry*0.2); ctx.stroke();
  });
  [0.22,0.55,0.88].forEach(function(k){
    ctx.strokeStyle='rgba(35,38,44,0.9)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(c[0],c[1]-h*k,rx*(k===0.55?1.05:0.99),ry*(k===0.55?1.05:0.99),0,0.15,Math.PI-0.15); ctx.stroke();
  });
  ctx.strokeStyle='rgba(52,32,16,0.5)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(c[0]-rx*0.8,c[1]-h-ry*0.35); ctx.lineTo(c[0]+rx*0.8,c[1]-h+ry*0.35); ctx.stroke();
}
function sackAt(x,y,color){
  var c=proj(x,y,0), U=TW/44;
  ctx.fillStyle='rgba(58,30,10,0.28)';
  ctx.beginPath(); ctx.ellipse(c[0]+3*U,c[1]+2*U,8*U,3.4*U,0,0,7); ctx.fill();
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.ellipse(c[0],c[1]-6*U,7.4*U,7*U,0,0,7); ctx.fill();
  ctx.strokeStyle='rgba(70,50,28,0.6)'; ctx.lineWidth=1.2; ctx.stroke();
  ctx.fillStyle=shade(color,0.82);
  ctx.beginPath(); ctx.ellipse(c[0]+2.6*U,c[1]-5*U,4.4*U,6*U,0,0,7); ctx.fill();
  ctx.fillStyle='rgba(255,244,220,0.4)';
  ctx.beginPath(); ctx.ellipse(c[0]-2.8*U,c[1]-9*U,2.8*U,3.6*U,-0.4,0,7); ctx.fill();
  ctx.strokeStyle='rgba(70,50,28,0.8)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(c[0]-3*U,c[1]-12*U); ctx.quadraticCurveTo(c[0],c[1]-14.5*U,c[0]+3*U,c[1]-12*U); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c[0],c[1]-13.4*U); ctx.lineTo(c[0]+1.6*U,c[1]-16*U); ctx.stroke();
}
function woodpileAt(x,y){
  var U=TW/44;
  [[-0.16,0],[0.02,0],[0.20,0],[-0.07,0.13],[0.11,0.13],[0.02,0.26]].forEach(function(k,ki){
    var c=proj(x+k[0],y, TW*k[1]);
    ctx.fillStyle=ki%2?'#8a5f31':'#7a4e26';
    ctx.beginPath(); ctx.ellipse(c[0],c[1]-5*U,7.6*U,5.4*U,0,0,7); ctx.fill();
    ctx.strokeStyle='rgba(52,32,16,0.7)'; ctx.lineWidth=1.1; ctx.stroke();
    ctx.strokeStyle='rgba(232,196,150,0.75)';
    ctx.beginPath(); ctx.ellipse(c[0],c[1]-5*U,4.6*U,3.1*U,0,0,7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(c[0],c[1]-5*U,1.9*U,1.3*U,0,0,7); ctx.stroke();
  });
}
function wattleFence(x0,y0,x1,y1){
  /* pleciony płot: kołki i przeplatane witki, jak przy chatach i ogrodach */
  var U=TW/44, n=Math.max(3,Math.round(dist(x0,y0,x1,y1)/0.22));
  for(var row=0;row<3;row++){
    ctx.strokeStyle=row%2?'rgba(122,84,46,0.95)':'rgba(96,64,34,0.95)';
    ctx.lineWidth=2.1*U; ctx.lineCap='round';
    ctx.beginPath();
    for(var i=0;i<=n;i++){
      var wx=x0+(x1-x0)*i/n, wy=y0+(y1-y0)*i/n;
      var c=proj(wx,wy,TW*(0.07+row*0.075)+((i+row)%2?1.6*U:-1.6*U));
      if(i===0)ctx.moveTo(c[0],c[1]); else ctx.lineTo(c[0],c[1]);
    }
    ctx.stroke();
  }
  for(var p2=0;p2<=n;p2+=2){
    var px=x0+(x1-x0)*p2/n, py=y0+(y1-y0)*p2/n;
    var a=proj(px,py,0), b2=proj(px,py,TW*0.30);
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.6*U;
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b2[0],b2[1]); ctx.stroke();
    ctx.fillStyle='#7a5230'; ctx.beginPath(); ctx.arc(b2[0],b2[1],1.8*U,0,7); ctx.fill();
  }
}
function chimneyAt(x,y,z0,z1,w,kind){
  box3(x,y,w,w,z0,z1,kind==='brick'?'#9c5a3c':'#8a6a52',null,{texture:kind||'stone',seed:x*0.43+y*0.29});
  box3(x,y,w+0.045,w+0.045,z1,z1+TW*0.045,'#6e5236','#57402a',{texture:'stone',seed:x+y});
  cylinder3(x,y,w*0.55,z1+TW*0.04,z1+TW*0.16,'#7d4a28','#3d2410');
}
function buttressAt(x,y,ox,oy,h){
  /* przypora: skośny kamienny wspornik przy ścianie wieży */
  var a=proj(x+ox,y+oy,0), b=proj(x,y,0), c=proj(x,y,h), d=proj(x+ox*0.55,y+oy*0.55,h*0.55);
  polyPts([a,b,c,d],'rgba(122,94,70,0.98)','rgba(52,38,32,0.7)');
  ctx.strokeStyle='rgba(52,38,32,0.45)'; ctx.lineWidth=1;
  for(var i=1;i<4;i++){ var p1=lerpPt(a,d,i/4), p2=lerpPt(b,c,i/4);
    ctx.beginPath(); ctx.moveTo(p1[0],p1[1]); ctx.lineTo(p2[0],p2[1]); ctx.stroke(); }
  ctx.strokeStyle='rgba(255,238,214,0.5)'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(d[0],d[1]); ctx.lineTo(c[0],c[1]); ctx.stroke();
}
function stonePileAt(x,y,n,seed){
  var U=TW/44;
  for(var i=0;i<(n||7);i++){
    var px=x+(hash(seed*17+i,seed)-0.5)*0.55, py=y+(hash(seed,seed*23+i)-0.5)*0.4;
    var c=proj(px,py,0), r=(3.4+hash(seed+i,seed*3)*3.6)*U;
    ctx.fillStyle=i%2?'#9a8892':'#7d6a72';
    ctx.beginPath(); ctx.moveTo(c[0]-r,c[1]); ctx.lineTo(c[0]-r*0.3,c[1]-r*0.95);
    ctx.lineTo(c[0]+r*0.55,c[1]-r*0.8); ctx.lineTo(c[0]+r,c[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,240,220,0.28)';
    ctx.beginPath(); ctx.moveTo(c[0]-r,c[1]); ctx.lineTo(c[0]-r*0.3,c[1]-r*0.95); ctx.lineTo(c[0],c[1]-r*0.2); ctx.closePath(); ctx.fill();
  }
}
function winRect(x,y,w,h){ ctx.fillStyle='#ffe2a0'; ctx.fillRect(x,y,w,h); ctx.fillStyle='rgba(255,255,255,0.55)'; ctx.fillRect(x,y,w,1.6); }
function drawBuildingShape(b,ghost){
  var cx=b.x+0.5, cy=b.y+0.5, t=S.t, U=TW/44, g;
  var seed=b.seed||0.4;
  if(b.type==='warehouse'){
    g=box3(cx,cy,0.88,0.88,0,TW*0.62,'#b08a5c',null,{texture:'stone',plinth:true,seed:seed});
    roofPrism(cx,cy,0.88,0.88,TW*0.62,TW*1.12,'x','#3f6391','slate','#a8845a',seed);
    /* panele słoneczne na dachu + maszt kupiecki */
    var sp=proj(cx-0.4,cy+0.45,TW*0.95);
    ctx.fillStyle='#2a4a6e'; ctx.fillRect(sp[0]-13*U,sp[1]-5*U,26*U,9*U);
    ctx.strokeStyle='rgba(160,220,255,0.7)'; ctx.lineWidth=1;
    for(var pi=1;pi<4;pi++){ ctx.beginPath(); ctx.moveTo(sp[0]-13*U+pi*6.5*U,sp[1]-5*U); ctx.lineTo(sp[0]-13*U+pi*6.5*U,sp[1]+4*U); ctx.stroke(); }
    doorAndWindows(g,b,'#33200e','gate');
    /* wyciąg towarowy: belka z kołem, lina i hak nad rampą */
    var hb1=proj(cx+0.25,cy+0.80,TW*0.86), hb2=proj(cx+0.25,cy+1.28,TW*0.92);
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=3.4*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(hb1[0],hb1[1]); ctx.lineTo(hb2[0],hb2[1]); ctx.stroke();
    var brace=proj(cx+0.25,cy+0.86,TW*0.55);
    ctx.lineWidth=2*U; ctx.beginPath(); ctx.moveTo(brace[0],brace[1]); ctx.lineTo(hb2[0],hb2[1]); ctx.stroke();
    var swayH=Math.sin(S.t*1.15+seed*9)*3*U;
    ctx.strokeStyle='#2c1a0e'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(hb2[0],hb2[1]); ctx.lineTo(hb2[0]+swayH,hb2[1]+TW*0.34); ctx.stroke();
    ctx.strokeStyle='#8a8f96'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(hb2[0],hb2[1]+2*U,3.6*U,0,7); ctx.stroke();
    ctx.beginPath(); ctx.arc(hb2[0]+swayH,hb2[1]+TW*0.36,3*U,0.4,5.4); ctx.stroke();
    /* rampa załadunkowa z desek i worki daniny */
    var rpA=proj(cx-0.62,cy+0.90,0), rpB=proj(cx+0.62,cy+0.90,0), rpC=proj(cx+0.62,cy+1.34,0), rpD=proj(cx-0.62,cy+1.34,0);
    polyPts([rpA,rpB,rpC,rpD],'rgba(140,102,62,0.95)','rgba(62,40,20,0.7)');
    for(var rpi=1;rpi<6;rpi++){ var rl1=lerpPt(rpA,rpB,rpi/6), rl2=lerpPt(rpD,rpC,rpi/6);
      ctx.strokeStyle='rgba(62,40,20,0.55)'; ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.moveTo(rl1[0],rl1[1]); ctx.lineTo(rl2[0],rl2[1]); ctx.stroke(); }
    sackAt(cx-0.82,cy+1.05,'#c9a84e'); sackAt(cx-0.55,cy+1.18,'#b8944a');
    bannerPole(cx,cy,TW*1.05,TW*1.42,'#ff8f2e','#fff3df');
    crateAt(cx+0.95,cy+0.55,0,'#8a5a30'); crateAt(cx+0.95,cy+0.55,TW*0.20,'#a9743f');
    barrelAt(cx-0.95,cy+0.6,'#7d5230');
    g.roofY=proj(cx,cy,TW*1.12)[1];
  } else if(b.type==='house'){
    g=box3(cx-0.28,cy-0.1,0.55,0.55,0,TW*0.42,'#e0c298',null,{texture:'timber',plinth:true,seed:seed});
    roofPrism(cx-0.28,cy-0.1,0.55,0.55,TW*0.42,TW*0.86,'y','#d9a84e','thatch','#e8c98a',seed);
    var g2=box3(cx+0.48,cy+0.42,0.42,0.42,0,TW*0.34,'#d8b98a',null,{texture:'timber',seed:seed+0.31});
    roofPrism(cx+0.48,cy+0.42,0.42,0.42,TW*0.34,TW*0.66,'x','#c98f3e','thatch','#e8c98a',seed+0.2);
    doorAndWindows(g,b,'#4a2c14');
    /* komin z dymem + ogródek kryształów */
    chimneyAt(cx-0.55,cy-0.35,TW*0.55,TW*0.92,0.11,'stone');
    woodpileAt(cx+0.72,cy-0.55);
    wattleFence(cx-1.0,cy+0.95,cx+0.15,cy+0.95);
    barrelAt(cx-0.92,cy-0.55,'#6e7a8c');
    for(var cr=0;cr<3;cr++){
      var cp=proj(cx-0.8+cr*0.28,cy+0.85,0);
      ctx.fillStyle='rgba(53,216,198,0.85)';
      ctx.beginPath(); ctx.moveTo(cp[0]-3*U,cp[1]); ctx.lineTo(cp[0],cp[1]-9*U-cr*2*U); ctx.lineTo(cp[0]+3.4*U,cp[1]); ctx.closePath(); ctx.fill();
    }
    g.roofY=proj(cx,cy,TW*0.82)[1];
  } else if(b.type==='wind'){
    g=box3(cx,cy,0.52,0.52,0,TW*1.02,'#c4beb2',null,{texture:'stone',plinth:true,seed:seed,corbels:true});
    roofPrism(cx,cy,0.52,0.52,TW*1.02,TW*1.34,'x','#177e73','tile','#9fb8b2',seed);
    buttressAt(cx-0.52,cy+0.52,-0.30,0.30,TW*0.62);
    buttressAt(cx+0.52,cy+0.52,0.30,0.30,TW*0.62);
    doorAndWindows(g,b,'#1d5f56','slit');
    /* zbiornik rosy i rura */
    cylinder3(cx+0.72,cy+0.55,0.30,0,TW*0.42,'#177e73','#35d8c6');
    var rp1=proj(cx+0.3,cy+0.3,TW*0.72), rp2=proj(cx+0.72,cy+0.55,TW*0.42);
    ctx.strokeStyle='#1d8f84'; ctx.lineWidth=3*U;
    ctx.beginPath(); ctx.moveTo(rp1[0],rp1[1]); ctx.lineTo(rp2[0],rp2[1]); ctx.stroke();
    /* żagle łapacza mgły */
    var hub=proj(cx,cy,TW*1.34), ang=t*1.7+seed*6;
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.6*U;
    for(var i=0;i<4;i++){
      var a=ang+i*Math.PI/2;
      var ex=hub[0]+Math.cos(a)*TW*0.46, ey=hub[1]+Math.sin(a)*TW*0.46;
      ctx.beginPath(); ctx.moveTo(hub[0],hub[1]); ctx.lineTo(ex,ey); ctx.stroke();
      ctx.fillStyle='rgba(248,236,214,0.95)';
      ctx.beginPath(); ctx.moveTo(ex,ey);
      ctx.lineTo(ex+Math.cos(a+1.25)*TW*0.22,ey+Math.sin(a+1.25)*TW*0.22);
      ctx.lineTo(hub[0]+Math.cos(a)*TW*0.18,hub[1]+Math.sin(a)*TW*0.18);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(90,58,30,0.6)'; ctx.lineWidth=1; ctx.stroke();
      ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.6*U;
    }
    ctx.strokeStyle='rgba(122,84,46,0.65)'; ctx.lineWidth=1;
    for(var si2=0;si2<4;si2++){ var sa=ang+si2*Math.PI/2;
      ctx.beginPath(); ctx.moveTo(hub[0]+Math.cos(sa)*TW*0.20,hub[1]+Math.sin(sa)*TW*0.20);
      ctx.lineTo(hub[0]+Math.cos(sa+0.42)*TW*0.34,hub[1]+Math.sin(sa+0.42)*TW*0.34); ctx.stroke(); }
    ctx.fillStyle='#c05a2e'; ctx.beginPath(); ctx.arc(hub[0],hub[1],4.4*U,0,7); ctx.fill();
    ctx.fillStyle='#7a3b1e'; ctx.beginPath(); ctx.arc(hub[0],hub[1],1.8*U,0,7); ctx.fill();
    if(b.barrels>0) for(var bb=0;bb<b.barrels;bb++) barrelAt(cx-0.85+bb*0.34,cy+0.75,'#1d8f84');
    g.roofY=hub[1]-TW*0.2;
  } else if(b.type==='cistern'){
    g=box3(cx,cy,0.86,0.86,0,TW*0.20,'#96754e','#6e5236',{texture:'stone',plinth:true,seed:seed,roofTexture:'stone'});
    cylinder3(cx,cy,0.72,TW*0.20,TW*0.52,'#7d8aa0','#3fa9e0');
    var wc=proj(cx,cy,TW*0.52);
    ctx.fillStyle='rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(wc[0]-TW*0.2,wc[1]-2,TW*0.24,TW*0.07,-0.25,0,7); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,'+(0.35+0.25*Math.sin(t*2.6))+')'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.ellipse(wc[0],wc[1],TW*0.44,TW*0.15,0,0.3,2.4); ctx.stroke();
    /* łuk wodociągu i zawór */
    var ap=proj(cx+0.85,cy+0.4,0);
    ctx.strokeStyle='#5f4666'; ctx.lineWidth=3.4*U;
    ctx.beginPath(); ctx.moveTo(ap[0],ap[1]); ctx.lineTo(ap[0],ap[1]-TW*0.5);
    ctx.quadraticCurveTo(ap[0],ap[1]-TW*0.66,ap[0]-TW*0.3,ap[1]-TW*0.6); ctx.stroke();
    ctx.fillStyle='#35d8c6'; ctx.beginPath(); ctx.arc(ap[0],ap[1]-TW*0.34,3.6*U,0,7); ctx.fill();
    /* drewniana pokrywa na połowie cembrowiny, wiadro i koryto */
    ctx.fillStyle='rgba(122,84,46,0.96)';
    ctx.beginPath(); ctx.ellipse(wc[0],wc[1],TW*0.72,TW*0.36,0,Math.PI*1.02,Math.PI*1.98); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(62,40,20,0.7)'; ctx.lineWidth=1.2;
    for(var cvi=-2;cvi<=2;cvi++){ ctx.beginPath();
      ctx.moveTo(wc[0]+cvi*TW*0.24,wc[1]-TW*0.30+Math.abs(cvi)*2*U);
      ctx.lineTo(wc[0]+cvi*TW*0.24,wc[1]-1*U); ctx.stroke(); }
    var bk=proj(cx-0.88,cy+0.72,0);
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2.4*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(bk[0],bk[1]); ctx.lineTo(bk[0],bk[1]-TW*0.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bk[0],bk[1]-TW*0.52); ctx.lineTo(bk[0]+TW*0.30,bk[1]-TW*0.44); ctx.stroke();
    ctx.strokeStyle='#2c1a0e'; ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.moveTo(bk[0]+TW*0.30,bk[1]-TW*0.44); ctx.lineTo(bk[0]+TW*0.30,bk[1]-TW*0.24); ctx.stroke();
    ctx.fillStyle='#6e5236'; ctx.beginPath();
    ctx.moveTo(bk[0]+TW*0.30-6*U,bk[1]-TW*0.24); ctx.lineTo(bk[0]+TW*0.30+6*U,bk[1]-TW*0.24);
    ctx.lineTo(bk[0]+TW*0.30+4.4*U,bk[1]-TW*0.24+9*U); ctx.lineTo(bk[0]+TW*0.30-4.4*U,bk[1]-TW*0.24+9*U);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='#35d8c6'; ctx.beginPath(); ctx.ellipse(bk[0]+TW*0.30,bk[1]-TW*0.24,6*U,2.2*U,0,0,7); ctx.fill();
    box3(cx+0.55,cy+1.02,0.42,0.16,0,TW*0.14,'#7a5a38','#35d8c6',{texture:'plank',seed:seed});
    g.roofY=wc[1]-TW*0.1;
  } else if(b.type==='refinery'){
    g=box3(cx-0.15,cy,0.72,0.80,0,TW*0.55,'#6e4a3a',null,{texture:'stone',plinth:true,seed:seed});
    roofPrism(cx-0.15,cy,0.72,0.80,TW*0.55,TW*0.92,'y','#93331c','tile','#7a4a34',seed);
    /* komin huty */
    box3(cx+0.62,cy-0.45,0.20,0.20,0,TW*1.28,'#9c5a3c',null,{texture:'brick',seed:seed+0.17});
    box3(cx+0.62,cy-0.45,0.26,0.26,TW*1.28,TW*1.34,'#6e4525','#4a2c14',{texture:'stone',seed:seed});
    [0.38,0.78,1.12].forEach(function(bz){ box3(cx+0.62,cy-0.45,0.215,0.215,TW*bz,TW*bz+3.2,'#2c2f36',null,{}); });
    var glow=0.65+0.35*Math.sin(t*4.4);
    var fp=proj(cx-0.15,cy+0.82,TW*0.22);
    ctx.fillStyle='rgba(255,138,42,'+(0.35*glow+0.45)+')';
    ctx.beginPath(); ctx.ellipse(fp[0],fp[1],TW*0.20,TW*0.16,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,230,180,'+(0.5*glow+0.4)+')';
    ctx.beginPath(); ctx.ellipse(fp[0],fp[1],TW*0.10,TW*0.08,0,0,7); ctx.fill();
    doorAndWindows(g,b,'#2e1a0c');
    /* kadź z roztopionym żaropyłem + sztabki */
    cylinder3(cx+0.68,cy+0.62,0.30,0,TW*0.30,'#5f3a20','rgba(255,138,42,'+(0.6+0.3*glow)+')');
    if(b.raw>0){
      var rp=proj(cx-0.95,cy+0.65,0);
      ctx.fillStyle='#c96a28'; ctx.beginPath(); ctx.ellipse(rp[0],rp[1],TW*0.22,TW*0.11,0,0,7); ctx.fill();
      ctx.fillStyle='#ff8f2e'; ctx.beginPath(); ctx.ellipse(rp[0]-3,rp[1]-5*U,TW*0.13,TW*0.07,0,0,7); ctx.fill();
    }
    if(b.refined>=5) for(var rb=0;rb<Math.min(3,Math.floor(b.refined/5));rb++)
      crateAt(cx-0.95+rb*0.36,cy-0.75,0,'#c96a28');
    /* miechy pompujące w rytmie paleniska i hałda żużla */
    var bel=proj(cx+0.95,cy-0.05,0), pump=0.5+0.5*Math.sin(t*3.1+seed*8);
    ctx.fillStyle='#7a4e26';
    ctx.beginPath(); ctx.moveTo(bel[0]-13*U,bel[1]-4*U); ctx.lineTo(bel[0]+4*U,bel[1]-13*U-pump*5*U);
    ctx.lineTo(bel[0]+13*U,bel[1]-7*U-pump*5*U); ctx.lineTo(bel[0]-4*U,bel[1]+1*U); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(52,32,16,0.8)'; ctx.lineWidth=1.4; ctx.stroke();
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2.4*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(bel[0]+10*U,bel[1]-9*U-pump*5*U); ctx.lineTo(bel[0]+19*U,bel[1]-16*U-pump*8*U); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bel[0]-12*U,bel[1]-5*U); ctx.lineTo(bel[0]-19*U,bel[1]-8*U); ctx.stroke();
    stonePileAt(cx-0.85,cy-0.72,8,seed+2.2);
    woodpileAt(cx+0.72,cy+0.95);
    bannerPole(cx-0.15,cy,TW*0.88,TW*1.18,'#c05a2e','#ffd9a0');
    g.roofY=proj(cx,cy,TW*1.28)[1];
  } else if(b.type==='greenhouse'){
    g=box3(cx,cy,0.86,0.86,0,TW*0.22,'#a8845a','#4e3a22',{texture:'stone',plinth:true,seed:seed});
    /* grządki: ciemne bruzdy ziemi pod roślinami */
    for(var bd=0;bd<3;bd++){
      var bA=proj(cx-0.68,cy-0.48+bd*0.48,TW*0.225), bB=proj(cx+0.68,cy-0.48+bd*0.48,TW*0.225),
          bC=proj(cx+0.68,cy-0.22+bd*0.48,TW*0.225), bD=proj(cx-0.68,cy-0.22+bd*0.48,TW*0.225);
      polyPts([bA,bB,bC,bD],'rgba(62,40,24,0.92)');
      ctx.strokeStyle='rgba(140,102,62,0.8)'; ctx.lineWidth=1.3;
      var bM1=lerpPt(bA,bD,0.5), bM2=lerpPt(bB,bC,0.5);
      ctx.beginPath(); ctx.moveTo(bM1[0],bM1[1]); ctx.lineTo(bM2[0],bM2[1]); ctx.stroke();
    }
    /* uprawy pod kopułą */
    for(var pl=0;pl<6;pl++){
      var px=cx-0.55+(pl%3)*0.55, py=cy-0.35+Math.floor(pl/3)*0.7;
      var pp=proj(px,py,TW*0.22), ph=TW*(0.30+0.06*Math.sin(t*2+pl*1.7));
      ctx.fillStyle=pl%2?'#5da244':'#7ab84e';
      ctx.beginPath(); ctx.ellipse(pp[0],pp[1]-ph*0.45,TW*0.15,ph*0.55,0,0,7); ctx.fill();
      ctx.fillStyle='#e8c96a';
      ctx.beginPath(); ctx.ellipse(pp[0],pp[1]-ph*0.95,TW*0.055,ph*0.22,0,0,7); ctx.fill();
    }
    var dc=dome3(cx,cy,0.80,TW*0.22,TW*0.62,'rgba(110,210,130,0.9)',0.40);
    ctx.strokeStyle='rgba(225,255,242,0.85)'; ctx.lineWidth=1.7;
    for(var rib=-2;rib<=2;rib++){
      ctx.beginPath();
      ctx.ellipse(dc[0],dc[1],TW*0.80*Math.cos(rib*0.42),TW*0.62,0,Math.PI,0);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(dc[0],dc[1],TW*0.80,TW*0.62,0,Math.PI,0); ctx.stroke();
    if(b.crates>0) for(var cb=0;cb<b.crates;cb++) crateAt(cx+0.95,cy+0.45-cb*0.4,0,'#6da344');
    g.roofY=dc[1]-TW*0.62;
  } else if(b.type==='bakery'){
    g=box3(cx,cy,0.78,0.78,0,TW*0.48,'#e0c298',null,{texture:'timber',plinth:true,seed:seed});
    roofPrism(cx,cy,0.78,0.78,TW*0.48,TW*0.94,'x','#b85c38','tile','#e0c298',seed);
    chimneyAt(cx+0.55,cy-0.4,TW*0.42,TW*1.02,0.15,'brick');
    doorAndWindows(g,b,'#4a2c14');
    /* szyld z bochenkiem + worki kłosów */
    var sg=proj(cx,cy+0.95,TW*0.52);
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(sg[0],sg[1]-14*U); ctx.lineTo(sg[0],sg[1]); ctx.stroke();
    ctx.fillStyle='#e8ac5c'; ctx.beginPath(); ctx.ellipse(sg[0],sg[1]+5*U,8*U,6*U,0,0,7); ctx.fill();
    ctx.strokeStyle='#a9743f'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(sg[0]-4*U,sg[1]+2*U); ctx.lineTo(sg[0]+4*U,sg[1]+8*U);
    ctx.moveTo(sg[0]+4*U,sg[1]+2*U); ctx.lineTo(sg[0]-4*U,sg[1]+8*U); ctx.stroke();
    /* kopulasty piec chlebowy przy ścianie, z łukowym otworem */
    dome3(cx-0.92,cy-0.42,0.34,0,TW*0.44,'#a8845a',1);
    var ov=proj(cx-0.92,cy-0.10,TW*0.10);
    ctx.fillStyle='#241207'; ctx.beginPath(); ctx.ellipse(ov[0],ov[1],7.5*U,8.5*U,0,Math.PI,0); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,150,60,'+(0.55+0.35*Math.sin(t*5.2))+')';
    ctx.beginPath(); ctx.ellipse(ov[0],ov[1]-1.5*U,4.6*U,4.2*U,0,Math.PI,0); ctx.closePath(); ctx.fill();
    woodpileAt(cx+0.85,cy+0.88);
    sackAt(cx-0.95,cy+0.95,'#e3d3ae');
    if(b.grain>0) for(var gb=0;gb<Math.min(3,b.grain);gb++) barrelAt(cx-0.95+gb*0.34,cy+0.7,'#c9a84e');
    if(b.crates>0) for(var fb=0;fb<Math.min(2,b.crates);fb++) crateAt(cx+0.95,cy+0.55-fb*0.4,0,'#a9743f');
    g.roofY=proj(cx,cy,TW*0.94)[1];
  } else if(b.type==='quarry'){
    g=box3(cx,cy,0.90,0.90,0,TW*0.16,'#7d6ba8','#5a4a7d',{texture:'stone',plinth:true,seed:seed,roofTexture:'stone'});
    /* tarasy wyrobiska */
    box3(cx-0.25,cy-0.25,0.55,0.55,TW*0.16,TW*0.30,'#a99ab8','#7d6a96',{texture:'stone',seed:seed+0.2,roofTexture:'stone'});
    box3(cx-0.45,cy-0.45,0.32,0.32,TW*0.30,TW*0.44,'#bcaecc','#8a7a96',{texture:'stone',seed:seed+0.4,roofTexture:'stone'});
    /* żuraw A */
    var l1=proj(cx-0.7,cy+0.75,0), l2=proj(cx+0.75,cy+0.55,0), apex=proj(cx,cy+0.1,TW*1.02);
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=3.2*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(l1[0],l1[1]); ctx.lineTo(apex[0],apex[1]); ctx.lineTo(l2[0],l2[1]); ctx.stroke();
    var sway=Math.sin(t*1.3)*4*U, hookY=apex[1]+TW*0.42;
    ctx.strokeStyle='#3d2a16'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(apex[0],apex[1]); ctx.lineTo(apex[0]+sway,hookY); ctx.stroke();
    ctx.fillStyle='#d8c8ec'; ctx.fillRect(apex[0]+sway-8*U,hookY,16*U,11*U);
    ctx.strokeStyle='rgba(70,54,90,0.7)'; ctx.lineWidth=1; ctx.strokeRect(apex[0]+sway-8*U,hookY,16*U,11*U);
    /* drabina na taras, gruz i taczka z blokiem */
    var ld1=proj(cx+0.42,cy+0.78,0), ld2=proj(cx+0.18,cy+0.30,TW*0.34);
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.4*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(ld1[0]-5*U,ld1[1]); ctx.lineTo(ld2[0]-5*U,ld2[1]);
    ctx.moveTo(ld1[0]+5*U,ld1[1]); ctx.lineTo(ld2[0]+5*U,ld2[1]); ctx.stroke();
    ctx.lineWidth=1.7*U;
    for(var ldi=1;ldi<5;ldi++){ var lp1=lerpPt([ld1[0]-5*U,ld1[1]],[ld2[0]-5*U,ld2[1]],ldi/5),
      lp2=lerpPt([ld1[0]+5*U,ld1[1]],[ld2[0]+5*U,ld2[1]],ldi/5);
      ctx.beginPath(); ctx.moveTo(lp1[0],lp1[1]); ctx.lineTo(lp2[0],lp2[1]); ctx.stroke(); }
    stonePileAt(cx-0.88,cy+0.72,9,seed+4.1);
    var wc2=proj(cx+0.88,cy+0.85,0);
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2.2*U;
    ctx.beginPath(); ctx.moveTo(wc2[0]-12*U,wc2[1]-9*U); ctx.lineTo(wc2[0]+10*U,wc2[1]-12*U);
    ctx.moveTo(wc2[0]+10*U,wc2[1]-12*U); ctx.lineTo(wc2[0]+16*U,wc2[1]-16*U); ctx.stroke();
    ctx.fillStyle='#8a5f31'; ctx.beginPath();
    ctx.moveTo(wc2[0]-12*U,wc2[1]-9*U); ctx.lineTo(wc2[0]+10*U,wc2[1]-12*U);
    ctx.lineTo(wc2[0]+6*U,wc2[1]-4*U); ctx.lineTo(wc2[0]-8*U,wc2[1]-2*U); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#c9bcd8'; ctx.fillRect(wc2[0]-6*U,wc2[1]-15*U,13*U,7*U);
    ctx.strokeStyle='#3d2a16'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(wc2[0]-9*U,wc2[1]-1*U,4.4*U,0,7); ctx.stroke();
    if(b.blocks>0) for(var kb=0;kb<b.blocks;kb++) crateAt(cx+0.85,cy-0.55+kb*0.42,0,'#a99ab8');
    g.roofY=apex[1];
  } else if(b.type==='tower'){
    g=box3(cx,cy,0.50,0.50,0,TW*1.08,'#939cab',null,{texture:'stone',plinth:true,seed:seed,corbels:true});
    buttressAt(cx-0.50,cy+0.50,-0.34,0.34,TW*0.72);
    buttressAt(cx+0.50,cy+0.50,0.34,0.34,TW*0.72);
    /* blanki */
    [[-0.5,-0.5],[0,-0.5],[0.5,-0.5],[0.5,0],[0.5,0.5],[0,0.5],[-0.5,0.5],[-0.5,0]].forEach(function(k){
      box3(cx+k[0]*0.92,cy+k[1]*0.92,0.11,0.11,TW*1.08,TW*1.24,'#7d8798','#4e5866',{texture:'stone',seed:seed+k[0]});
    });
    box3(cx,cy,0.58,0.58,TW*1.02,TW*1.10,'#8a5f31','#6e4525',{});
    doorAndWindows(g,b,'#33200e','slit');
    /* rycerz z tarczą i włócznią */
    var gy=proj(cx,cy,TW*1.10), bobY=Math.sin(t*2.2)*1.2*U;
    ctx.fillStyle='#7a3b2e';
    ctx.beginPath(); ctx.moveTo(gy[0]-5*U,gy[1]); ctx.lineTo(gy[0]-3.4*U,gy[1]-11*U+bobY);
    ctx.lineTo(gy[0]+3.4*U,gy[1]-11*U+bobY); ctx.lineTo(gy[0]+5*U,gy[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#c9ccd2'; ctx.beginPath(); ctx.arc(gy[0],gy[1]-14.5*U+bobY,4*U,0,7); ctx.fill();
    ctx.fillStyle='#c05a2e'; ctx.beginPath(); ctx.ellipse(gy[0],gy[1]-17.5*U+bobY,2*U,4.4*U,0.4,0,7); ctx.fill();
    ctx.fillStyle='#35d8c6';
    ctx.beginPath(); ctx.moveTo(gy[0]-9*U,gy[1]-11*U+bobY); ctx.lineTo(gy[0]-3.5*U,gy[1]-11*U+bobY);
    ctx.lineTo(gy[0]-4.5*U,gy[1]-2*U); ctx.lineTo(gy[0]-6.2*U,gy[1]+1.5*U); ctx.lineTo(gy[0]-8*U,gy[1]-2*U);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#e8ac5c'; ctx.lineWidth=1.4; ctx.stroke();
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2*U;
    ctx.beginPath(); ctx.moveTo(gy[0]+5.5*U,gy[1]-1*U); ctx.lineTo(gy[0]+9*U,gy[1]-19*U+bobY); ctx.stroke();
    ctx.fillStyle='#e8ecf2';
    ctx.beginPath(); ctx.moveTo(gy[0]+9*U,gy[1]-23*U+bobY); ctx.lineTo(gy[0]+11*U,gy[1]-18*U+bobY); ctx.lineTo(gy[0]+7.4*U,gy[1]-17.4*U+bobY); ctx.closePath(); ctx.fill();
    bannerPole(cx-0.42,cy-0.42,TW*1.10,TW*1.52,'#35d8c6','#7a3b2e');
    /* antena z migającą lampą */
    var an=proj(cx+0.42,cy-0.42,TW*1.10);
    ctx.strokeStyle='#8a8f96'; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(an[0],an[1]); ctx.lineTo(an[0],an[1]-20*U); ctx.stroke();
    ctx.fillStyle='rgba(255,90,70,'+(0.35+0.65*Math.abs(Math.sin(t*2.8)))+')';
    ctx.beginPath(); ctx.arc(an[0],an[1]-21*U,2.6*U,0,7); ctx.fill();
    g.roofY=gy[1]-TW*0.55;
  } else if(b.type==='barracks'){
    /* koszary: kamienny dwór wojenny, palisada, plac ćwiczeń */
    g=box3(cx,cy-0.18,0.82,0.66,0,TW*0.52,'#c0a075',null,{texture:'stone',plinth:true,seed:seed});
    roofPrism(cx,cy-0.18,0.82,0.66,TW*0.52,TW*0.96,'x','#a83226','tile','#c0a075',seed);
    /* wieżyczki narożne */
    [[-0.82,-0.78],[0.82,-0.78]].forEach(function(k){
      box3(cx+k[0],cy+k[1]+0.06,0.17,0.17,0,TW*0.78,'#a8845a',null,{texture:'stone',seed:seed+k[0]*0.3});
      roofPrism(cx+k[0],cy+k[1]+0.06,0.19,0.19,TW*0.78,TW*1.02,'x','#4e5a6e','slate','#a8845a',seed);
    });
    doorAndWindows(g,b,'#33200e');
    /* tarcza herbowa nad bramą */
    var sh=proj(cx,cy+0.62,TW*0.40);
    ctx.fillStyle='#35d8c6';
    ctx.beginPath(); ctx.moveTo(sh[0]-7*U,sh[1]-8*U); ctx.lineTo(sh[0]+7*U,sh[1]-8*U);
    ctx.lineTo(sh[0]+5.5*U,sh[1]+4*U); ctx.lineTo(sh[0],sh[1]+9*U); ctx.lineTo(sh[0]-5.5*U,sh[1]+4*U);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#e8ac5c'; ctx.lineWidth=1.8; ctx.stroke();
    ctx.strokeStyle='#7a3b2e'; ctx.lineWidth=2.4*U;
    ctx.beginPath(); ctx.moveTo(sh[0],sh[1]-8*U); ctx.lineTo(sh[0],sh[1]+7*U);
    ctx.moveTo(sh[0]-6*U,sh[1]-2*U); ctx.lineTo(sh[0]+6*U,sh[1]-2*U); ctx.stroke();
    /* palisada od frontu: zaostrzone pale różnej wysokości, rygle, brama w środku */
    for(var pal=0;pal<11;pal++){
      if(pal===5) continue; /* prześwit bramy */
      var ph=(15+hash(seed*7+pal,seed)*4)*U;
      var pp2=proj(cx-1.05+pal*0.21,cy+1.02,0);
      ctx.fillStyle=pal%2?'#7d5630':'#654322';
      ctx.beginPath();
      ctx.moveTo(pp2[0]-3.6*U,pp2[1]); ctx.lineTo(pp2[0]-3.6*U,pp2[1]-ph+4*U);
      ctx.lineTo(pp2[0],pp2[1]-ph); ctx.lineTo(pp2[0]+3.6*U,pp2[1]-ph+4*U);
      ctx.lineTo(pp2[0]+3.6*U,pp2[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(46,28,14,0.65)'; ctx.lineWidth=1; ctx.stroke();
      ctx.strokeStyle='rgba(232,196,150,0.4)';
      ctx.beginPath(); ctx.moveTo(pp2[0]-1.6*U,pp2[1]-2*U); ctx.lineTo(pp2[0]-1.6*U,pp2[1]-ph+5*U); ctx.stroke();
    }
    [-8,-13].forEach(function(ry){
      var ra=proj(cx-1.08,cy+1.04,0), rb=proj(cx+1.08,cy+1.04,0);
      ctx.strokeStyle='rgba(74,46,22,0.95)'; ctx.lineWidth=2.6*U; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(ra[0],ra[1]+ry*U); ctx.lineTo(rb[0],rb[1]+ry*U); ctx.stroke();
    });
    /* słupy bramne z pochodniami */
    [-0.16,0.16].forEach(function(gx2){
      var gp2=proj(cx+gx2,cy+1.02,0);
      ctx.fillStyle='#4a2c14'; ctx.fillRect(gp2[0]-2.6*U,gp2[1]-21*U,5.2*U,21*U);
      var fl=0.8+0.2*Math.sin(t*13+gx2*40);
      var fg=ctx.createRadialGradient(gp2[0],gp2[1]-24*U,1,gp2[0],gp2[1]-24*U,12*U);
      fg.addColorStop(0,'rgba(255,190,100,'+(0.6*fl)+')'); fg.addColorStop(1,'rgba(255,140,50,0)');
      ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(gp2[0],gp2[1]-24*U,12*U,0,7); ctx.fill();
      ctx.fillStyle='#ffb84e'; ctx.beginPath();
      ctx.ellipse(gp2[0],gp2[1]-24*U,2.6*U,4.4*U*fl,0,0,7); ctx.fill();
      ctx.fillStyle='#fff0c0'; ctx.beginPath();
      ctx.ellipse(gp2[0],gp2[1]-23*U,1.3*U,2.4*U*fl,0,0,7); ctx.fill();
    });
    /* plac ćwiczeń: kukła i stojak z włóczniami */
    var dm=proj(cx+0.78,cy+0.55,0);
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2.6*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(dm[0],dm[1]); ctx.lineTo(dm[0],dm[1]-17*U);
    ctx.moveTo(dm[0]-7*U,dm[1]-12*U); ctx.lineTo(dm[0]+7*U,dm[1]-12*U); ctx.stroke();
    ctx.fillStyle='#c9a84e'; ctx.beginPath(); ctx.ellipse(dm[0],dm[1]-10*U,5*U,7*U,0,0,7); ctx.fill();
    ctx.fillStyle='#8a3b30'; ctx.beginPath(); ctx.arc(dm[0],dm[1]-8*U,2.6*U,0,7); ctx.fill();
    for(var sp3=0;sp3<3;sp3++){
      var spp=proj(cx-0.85+sp3*0.16,cy+0.55,0);
      ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=1.8*U;
      ctx.beginPath(); ctx.moveTo(spp[0],spp[1]); ctx.lineTo(spp[0]+3*U,spp[1]-19*U); ctx.stroke();
      ctx.fillStyle='#e8ecf2';
      ctx.beginPath(); ctx.moveTo(spp[0]+3*U,spp[1]-23*U); ctx.lineTo(spp[0]+5.4*U,spp[1]-18*U); ctx.lineTo(spp[0]+0.8*U,spp[1]-18*U); ctx.closePath(); ctx.fill();
    }
    /* namiot obozowy */
    var tp=proj(cx-0.72,cy-0.72,0);
    ctx.fillStyle='#8a7a52';
    ctx.beginPath(); ctx.moveTo(tp[0]-13*U,tp[1]); ctx.lineTo(tp[0],tp[1]-15*U); ctx.lineTo(tp[0]+13*U,tp[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#6e6242';
    ctx.beginPath(); ctx.moveTo(tp[0],tp[1]-15*U); ctx.lineTo(tp[0]+13*U,tp[1]); ctx.lineTo(tp[0]+3*U,tp[1]); ctx.closePath(); ctx.fill();
    bannerPole(cx,cy-0.18,TW*0.92,TW*1.34,'#7a3b2e','#35d8c6');
    g.roofY=proj(cx,cy,TW*1.02)[1];
  } else {
    /* nowe budynki: bryła wg kształtu z DEFS, kolor tożsamości, szyld cechowy */
    var ndef=DEFS[b.type]||{}, ncol=ndef.color||'#c05a2e', nshape=ndef.shape||'hall';
    if(nshape==='tower'){
      g=box3(cx,cy,0.50,0.50,0,TW*1.05,'#b8a888',null,{texture:'stone',plinth:true,seed:seed});
      roofPrism(cx,cy,0.56,0.56,TW*1.05,TW*1.48,'x',ncol,'tile','#b8a888',seed);
    } else if(nshape==='dome'){
      g=box3(cx,cy,0.82,0.82,0,TW*0.50,'#c9a876',null,{texture:'timber',plinth:true,seed:seed});
      cylinder3(cx,cy,0.64,TW*0.50,TW*0.92,ncol,'#ffe2a0');
      var dtop=proj(cx,cy,TW*1.08);
      ctx.fillStyle=ncol; ctx.beginPath(); ctx.arc(dtop[0],dtop[1],5*U,0,7); ctx.fill();
    } else if(nshape==='arch'){
      g=box3(cx,cy,0.88,0.70,0,TW*0.55,'#bfae94',null,{texture:'stone',plinth:true,seed:seed});
      roofPrism(cx,cy,0.88,0.70,TW*0.55,TW*0.98,'x',ncol,'tile','#bfae94',seed);
      var a1=proj(cx-0.88,cy+0.70,0), a2=proj(cx+0.88,cy+0.70,0);
      ctx.strokeStyle=ncol; ctx.lineWidth=4*U;
      ctx.beginPath(); ctx.moveTo(a1[0],a1[1]); ctx.quadraticCurveTo((a1[0]+a2[0])/2,a1[1]-TW*0.85,a2[0],a2[1]); ctx.stroke();
    } else if(nshape==='mill'){
      g=box3(cx,cy,0.62,0.62,0,TW*0.80,'#c9a876',null,{texture:'timber',plinth:true,seed:seed});
      roofPrism(cx,cy,0.62,0.62,TW*0.80,TW*1.12,'x',ncol,'thatch','#c9a876',seed);
      var hub2=proj(cx,cy,TW*1.12), ang2=t*1.4+seed*6;
      ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.6*U;
      for(var mi=0;mi<4;mi++){ var ma=ang2+mi*Math.PI/2;
        ctx.beginPath(); ctx.moveTo(hub2[0],hub2[1]);
        ctx.lineTo(hub2[0]+Math.cos(ma)*TW*0.44,hub2[1]+Math.sin(ma)*TW*0.44); ctx.stroke();
        ctx.fillStyle='rgba(248,236,214,0.95)';
        ctx.beginPath(); ctx.moveTo(hub2[0]+Math.cos(ma)*TW*0.44,hub2[1]+Math.sin(ma)*TW*0.44);
        ctx.lineTo(hub2[0]+Math.cos(ma+1.2)*TW*0.20,hub2[1]+Math.sin(ma+1.2)*TW*0.20);
        ctx.lineTo(hub2[0]+Math.cos(ma)*TW*0.16,hub2[1]+Math.sin(ma)*TW*0.16);
        ctx.closePath(); ctx.fill(); }
      ctx.fillStyle=ncol; ctx.beginPath(); ctx.arc(hub2[0],hub2[1],4.4*U,0,7); ctx.fill();
    } else if(nshape==='crystal'){
      g=box3(cx,cy,0.84,0.84,0,TW*0.42,'#a8845a',null,{texture:'stone',plinth:true,seed:seed});
      [[-0.45,0.25,0.75],[0,0,1.15],[0.48,0.3,0.62],[0.25,-0.4,0.85],[-0.3,-0.42,0.55]].forEach(function(k){
        var kp=proj(cx+k[0],cy+k[1],TW*0.42);
        ctx.fillStyle=ncol; ctx.globalAlpha=0.92;
        ctx.beginPath(); ctx.moveTo(kp[0]-9*U,kp[1]); ctx.lineTo(kp[0],kp[1]-TW*k[2]*0.62);
        ctx.lineTo(kp[0]+9*U,kp[1]); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1;
        ctx.strokeStyle='rgba(255,243,223,0.7)'; ctx.lineWidth=1.2;
        ctx.beginPath(); ctx.moveTo(kp[0],kp[1]-TW*k[2]*0.62); ctx.lineTo(kp[0]+3*U,kp[1]); ctx.stroke();
      });
    } else {
      g=box3(cx,cy,0.85,0.75,0,TW*0.58,'#c9a876',null,{texture:'timber',plinth:true,seed:seed});
      roofPrism(cx,cy,0.85,0.75,TW*0.58,TW*1.04,seed>0.5?'x':'y',ncol,'tile','#c9a876',seed);
    }
    doorAndWindows(g,b,'#3d2410');
    bannerPole(cx,cy,TW*0.92,TW*1.28,ncol,'#fff3df');
    g.roofY=proj(cx,cy,TW*1.30)[1];
  }
  return g;
}
function drawShapeFlipped(b,ghost){ return drawBuildingShape(b,ghost); }

/* Podwórko wypiekane raz na budynek i rysowane jednym drawImage:
   wersja wektorowa (płyty, żwir, kępki, ścieżka do wejścia) kosztowała
   kilkadziesiąt ścieżek canvasu na budynek co klatkę. Cache odświeża
   się tylko, gdy zmieni się wejście (drogi), kąt kamery po ustaleniu,
   rozmiar planszy albo kubełek zoomu; podczas obrotu planszy rysujemy
   wektorowo, żeby nie wypiekać co klatkę. Wygląd identyczny. */
var _yardCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
function drawYard(b){
  if(!_yardCache||Math.abs(cam.angle-cam.tAngle)>0.002){ drawYardVector(b); return false; }
  var ent=entranceTile(b);
  var ss=renderSS(3,4); /* podwórko: mały kompozyt, ostry przy zbliżeniu */
  var key=b.type+'|'+(b.seed||0.4)+'|'+(ent?ent[0]+','+ent[1]:'-')+'|'+
    cam.angle.toFixed(4)+'|'+TW.toFixed(2)+'|'+ss+'|'+
    Math.round(OX)+'x'+Math.round(OY); /* początek iso() jak w kompozycie budynku */
  var hit=_yardCache.get(b);
  if(hit&&(!hit.canvas||!hit.canvas.width)) hit=null;
  if(hit&&hit.key===key){
    ctx.drawImage(hit.canvas,hit.minX,hit.minY,hit.canvas.width/ss,hit.canvas.height/ss);
    return true;
  }
  var cx=b.x+0.5, cy=b.y+0.5, minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
  [[cx-1.45,cy-1.45],[cx+1.45,cy-1.45],[cx+1.45,cy+1.45],[cx-1.45,cy+1.45],
   ent?[ent[0],ent[1]]:[cx,cy]].forEach(function(p){
    var q=proj(p[0],p[1],0);
    if(q[0]<minX)minX=q[0]; if(q[0]>maxX)maxX=q[0];
    if(q[1]<minY)minY=q[1]; if(q[1]>maxY)maxY=q[1];
  });
  var pad=TW*0.55;
  minX-=pad; minY-=pad; maxX+=pad; maxY+=pad;
  var canvas=document.createElement('canvas');
  canvas.width=Math.max(2,Math.ceil((maxX-minX)*ss));
  canvas.height=Math.max(2,Math.ceil((maxY-minY)*ss));
  var g=canvas.getContext('2d');
  g.setTransform(ss,0,0,ss,-minX*ss,-minY*ss);
  var realCtx=ctx; ctx=g;
  /* cień bryły na ziemi wypiekany razem z podwórkiem: ta sama kolejność
     warstw (podwórko → cień → sprite), a co klatkę o 3 wypełnienia mniej
     na budynek */
  try{ drawYardVector(b); drawBuildingGroundShadow(b); }finally{ ctx=realCtx; }
  if(hit&&hit.canvas){ hit.canvas.width=0; hit.canvas.height=0; }
  _yardCache.set(b,{key:key,canvas:canvas,minX:minX,minY:minY});
  ctx.drawImage(canvas,minX,minY,canvas.width/ss,canvas.height/ss);
  return true;
}
/* aureola światła okien: jeden współdzielony sprite zamiast
   createRadialGradient na budynek co klatkę */
var _haloSprite=null;
function haloSprite(){
  if(_haloSprite) return _haloSprite;
  var c=document.createElement('canvas'); c.width=256; c.height=180;
  var g=c.getContext('2d');
  g.translate(128,90); g.scale(1,180/256);
  var gr=g.createRadialGradient(0,0,2,0,0,128);
  gr.addColorStop(0,'rgba(255,190,105,0.08)');
  gr.addColorStop(1,'rgba(255,190,105,0)');
  g.fillStyle=gr; g.beginPath(); g.arc(0,0,128,0,7); g.fill();
  _haloSprite=c; return c;
}
function drawYardVector(b){
  /* Podwórko budynku jak w klasycznych RTS: ubita ziemia/płyty wokół
     footprintu, miękko wtapiające się w teren, ścieżka do wejścia przy drodze. */
  var cx=b.x+0.5, cy=b.y+0.5, U=TW/44, seed=b.seed||0.4;
  var dirt={warehouse:'rgba(122,92,58,',house:'rgba(112,88,54,',barracks:'rgba(104,80,52,',
    quarry:'rgba(110,96,110,',refinery:'rgba(96,66,44,',greenhouse:'rgba(96,104,58,'}[b.type]||'rgba(114,88,56,';
  [[1.30,0.09],[1.20,0.14]].forEach(function(layer){
    var r=layer[0];
    polyPts([proj(cx-r,cy-r,0),proj(cx+r,cy-r,0),proj(cx+r,cy+r,0),proj(cx-r,cy+r,0)],dirt+layer[1]+')');
  });
  /* płyty kamienne podwórka z fugami i wytartymi miejscami */
  for(var gy=-1;gy<2;gy++) for(var gx=-1;gx<2;gx++){
    if(hash(seed*19+gx*3,seed*23+gy*5)<0.42) continue;
    var px=cx+gx*0.62+(hash(seed+gx,seed+gy)-0.5)*0.14, py=cy+gy*0.62+(hash(seed+gy,seed+gx)-0.5)*0.14;
    var c=proj(px,py,0);
    ctx.fillStyle=hash(seed*7+gx,seed+gy)>0.5?'rgba(198,178,148,0.34)':'rgba(88,66,44,0.30)';
    ctx.beginPath(); ctx.ellipse(c[0],c[1],TW*0.20,TH*0.20,0,0,7); ctx.fill();
    ctx.strokeStyle='rgba(62,44,28,0.28)'; ctx.lineWidth=1; ctx.stroke();
  }
  /* żwir, kępki przy narożach, ślady kół/taczek */
  for(var i=0;i<14;i++){
    var qx=cx+(hash(seed*31+i*3,seed)-0.5)*2.3, qy=cy+(hash(seed,seed*37+i*5)-0.5)*2.3;
    var qc=proj(qx,qy,0);
    ctx.fillStyle=i%3?'rgba(60,40,24,0.35)':'rgba(255,240,214,0.28)';
    ctx.beginPath(); ctx.ellipse(qc[0],qc[1],2.4*U,1.5*U,0,0,7); ctx.fill();
  }
  [[-1.18,-1.18],[1.18,-1.05],[-1.12,1.18],[1.15,1.15]].forEach(function(k,ki){
    if(hash(seed*13+ki,seed)<0.3) return;
    var tc=proj(cx+k[0],cy+k[1],0);
    ctx.strokeStyle='rgba(92,130,96,0.70)'; ctx.lineWidth=1.5;
    for(var bl=-2;bl<=2;bl++){ ctx.beginPath(); ctx.moveTo(tc[0]+bl*2*U,tc[1]);
      ctx.quadraticCurveTo(tc[0]+bl*3*U,tc[1]-6*U,tc[0]+bl*4.4*U,tc[1]-(9-Math.abs(bl)*1.6)*U); ctx.stroke(); }
  });
  /* ścieżka z kamieni od drzwi do drogi (wejście budynku) */
  var ent=entranceTile(b);
  if(ent){
    var ex=ent[0], ey=ent[1];
    var dx=ex-cx, dy=ey-cy, dl=Math.sqrt(dx*dx+dy*dy)||1;
    var sx=cx+dx/dl*0.72, sy=cy+dy/dl*0.72;
    ctx.strokeStyle='rgba(150,116,72,0.55)'; ctx.lineWidth=TW*0.30; ctx.lineCap='round';
    var pa=proj(sx,sy,0), pb=proj(ex,ey,0);
    ctx.beginPath(); ctx.moveTo(pa[0],pa[1]); ctx.lineTo(pb[0],pb[1]); ctx.stroke();
    for(var st=0;st<4;st++){
      var tt=st/3, stx=sx+(ex-sx)*tt+(hash(seed+st,seed)-0.5)*0.10, sty=sy+(ey-sy)*tt+(hash(seed,seed+st)-0.5)*0.10;
      var sc2=proj(stx,sty,0);
      ctx.fillStyle=st%2?'rgba(206,188,156,0.92)':'rgba(178,158,128,0.92)';
      ctx.beginPath(); ctx.ellipse(sc2[0],sc2[1],TW*0.17,TH*0.17,0,0,7); ctx.fill();
      ctx.strokeStyle='rgba(80,60,40,0.55)'; ctx.lineWidth=1; ctx.stroke();
      ctx.fillStyle='rgba(255,246,224,0.35)';
      ctx.beginPath(); ctx.ellipse(sc2[0]-3*U,sc2[1]-2*U,TW*0.08,TH*0.07,0,0,7); ctx.fill();
    }
  }
}

