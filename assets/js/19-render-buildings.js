/* Żaropył — moduł JS 19/22: 19-render-buildings.js
   detal budynków w stylu grafiki intro.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- detal budynków w stylu intro ----------
   Złota godzina Tharune: kopuły z patynowanej miedzi, turkusowe rury,
   bursztynowe okna, markizy, latarnie, skrzynie i beczki jak na
   grafice intro — nakładane na bryły budynków. */
function lanternAt(x,y,z){
  var U=TW/44, c=proj(x,y,z), fl=0.85+0.15*Math.sin(S.t*11+x*17+y*13);
  ctx.strokeStyle='#3d2a16'; ctx.lineWidth=1.8*U;
  ctx.beginPath(); ctx.moveTo(c[0],c[1]+10*U); ctx.lineTo(c[0],c[1]); ctx.stroke();
  var g=ctx.createRadialGradient(c[0],c[1]-3*U,1,c[0],c[1]-3*U,15*U);
  g.addColorStop(0,'rgba(255,196,110,'+(0.55*fl)+')'); g.addColorStop(1,'rgba(255,150,60,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c[0],c[1]-3*U,15*U,0,7); ctx.fill();
  ctx.fillStyle='#2c1f14'; ctx.fillRect(c[0]-3.4*U,c[1]-8*U,6.8*U,9*U);
  ctx.fillStyle='rgba(255,205,120,'+(0.85*fl)+')'; ctx.fillRect(c[0]-2.4*U,c[1]-7*U,4.8*U,7*U);
  ctx.fillStyle='#1d8f84';
  ctx.beginPath(); ctx.moveTo(c[0]-4.6*U,c[1]-8*U); ctx.lineTo(c[0],c[1]-12*U); ctx.lineTo(c[0]+4.6*U,c[1]-8*U); ctx.closePath(); ctx.fill();
}
function awningAt(cx,cy,z,w,colorA,colorB){
  var U=TW/44;
  var a=proj(cx-w,cy,z), b=proj(cx+w,cy,z), c2=proj(cx+w,cy+0.34,z-TW*0.10), d=proj(cx-w,cy+0.34,z-TW*0.10);
  var stripes=6;
  for(var i=0;i<stripes;i++){
    var p1=lerpPt(a,b,i/stripes), p2=lerpPt(a,b,(i+1)/stripes);
    var p3=lerpPt(d,c2,(i+1)/stripes), p4=lerpPt(d,c2,i/stripes);
    polyPts([p1,p2,p3,p4],i%2?colorA:colorB,'rgba(62,40,20,0.45)');
  }
  ctx.strokeStyle='rgba(62,40,20,0.7)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(d[0],d[1]); ctx.lineTo(c2[0],c2[1]); ctx.stroke();
  for(var j=0;j<=stripes;j++){
    var e=lerpPt(d,c2,j/stripes);
    ctx.fillStyle=j%2?colorA:colorB;
    ctx.beginPath(); ctx.arc(e[0],e[1]+1.5*U,2.6*U,0,Math.PI); ctx.fill();
  }
}
function glowWindow(x,y,z,w,h){
  var U=TW/44, c=proj(x,y,z);
  var g=ctx.createRadialGradient(c[0],c[1],1,c[0],c[1],13*U);
  g.addColorStop(0,'rgba(255,190,100,0.5)'); g.addColorStop(1,'rgba(255,150,60,0)');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c[0],c[1],13*U,0,7); ctx.fill();
  ctx.fillStyle='#3d2410';
  ctx.beginPath();
  ctx.moveTo(c[0]-w*U,c[1]+h*U); ctx.lineTo(c[0]-w*U,c[1]-h*0.4*U);
  ctx.quadraticCurveTo(c[0],c[1]-h*1.5*U,c[0]+w*U,c[1]-h*0.4*U);
  ctx.lineTo(c[0]+w*U,c[1]+h*U); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,205,120,'+(0.82+0.14*Math.sin(S.t*3.1+x*9))+')';
  ctx.beginPath();
  ctx.moveTo(c[0]-(w-1.4)*U,c[1]+(h-1.2)*U); ctx.lineTo(c[0]-(w-1.4)*U,c[1]-h*0.35*U);
  ctx.quadraticCurveTo(c[0],c[1]-h*1.3*U,c[0]+(w-1.4)*U,c[1]-h*0.35*U);
  ctx.lineTo(c[0]+(w-1.4)*U,c[1]+(h-1.2)*U); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(61,36,16,0.85)'; ctx.lineWidth=1.2*U;
  ctx.beginPath(); ctx.moveTo(c[0],c[1]-h*1.2*U); ctx.lineTo(c[0],c[1]+h*U);
  ctx.moveTo(c[0]-w*U,c[1]+h*0.2*U); ctx.lineTo(c[0]+w*U,c[1]+h*0.2*U); ctx.stroke();
}
function copperPipe(x0,y0,z0,x1,y1,z1){
  var U=TW/44, a=proj(x0,y0,z0), b=proj(x1,y1,z1);
  ctx.strokeStyle='#0f5f56'; ctx.lineWidth=4.2*U; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
  ctx.strokeStyle='#35d8c6'; ctx.lineWidth=2.2*U;
  ctx.beginPath(); ctx.moveTo(a[0],a[1]-1.2*U); ctx.lineTo(b[0],b[1]-1.2*U); ctx.stroke();
  [0.25,0.55,0.85].forEach(function(t){
    var c=lerpPt(a,b,t);
    ctx.fillStyle='#e8ac5c'; ctx.beginPath(); ctx.arc(c[0],c[1],2.2*U,0,7); ctx.fill();
  });
}
function drawIntroDetail(b){
  var cx=b.x+0.5, cy=b.y+0.5, U=TW/44, seed=b.seed||0.4;
  if(b.type==='warehouse'){
    awningAt(cx+0.18,cy+0.90,TW*0.52,0.52,'#e07b24','#f3e2c7');
    glowWindow(cx-0.55,cy+0.90,TW*0.34,4.6,6.5);
    glowWindow(cx+0.62,cy+0.90,TW*0.34,4.6,6.5);
    copperPipe(cx+0.86,cy+0.2,TW*0.10,cx+0.86,cy+0.2,TW*0.72);
    lanternAt(cx-1.02,cy+1.02,0); lanternAt(cx+1.02,cy+1.02,0);
    crateAt(cx-1.0,cy+0.35,0,'#8a5a30'); barrelAt(cx+1.0,cy+0.42,'#1d8f84');
  } else if(b.type==='house'){
    awningAt(cx-0.28,cy+0.48,TW*0.40,0.40,'#c05a2e','#f3e2c7');
    glowWindow(cx-0.62,cy+0.48,TW*0.26,3.8,5.4);
    glowWindow(cx+0.48,cy+0.86,TW*0.22,3.6,5);
    lanternAt(cx+0.05,cy+1.05,0);
    /* donice z turkusową zielenią jak na intro */
    [-0.85,0.85].forEach(function(dx){
      var c=proj(cx+dx,cy+0.92,0);
      ctx.fillStyle='#a85a34'; ctx.beginPath();
      ctx.moveTo(c[0]-5*U,c[1]-6*U); ctx.lineTo(c[0]+5*U,c[1]-6*U);
      ctx.lineTo(c[0]+3.6*U,c[1]); ctx.lineTo(c[0]-3.6*U,c[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(70,140,120,0.9)'; ctx.lineWidth=1.7*U;
      for(var bl=-2;bl<=2;bl++){ ctx.beginPath(); ctx.moveTo(c[0]+bl*1.8*U,c[1]-6*U);
        ctx.quadraticCurveTo(c[0]+bl*3*U,c[1]-12*U,c[0]+bl*4.2*U,c[1]-(15-Math.abs(bl)*2)*U); ctx.stroke(); }
    });
  } else if(b.type==='wind'){
    /* turkusowa klatka łapacza rosy jak wieża na intro */
    var hub=proj(cx,cy,TW*1.34);
    ctx.strokeStyle='rgba(29,156,142,0.95)'; ctx.lineWidth=2.4*U;
    ctx.beginPath(); ctx.ellipse(hub[0],hub[1],TW*0.40,TW*0.34,0,0,7); ctx.stroke();
    ctx.strokeStyle='rgba(53,216,198,0.75)'; ctx.lineWidth=1.7*U;
    for(var i=-2;i<=2;i++){
      ctx.beginPath(); ctx.ellipse(hub[0],hub[1],Math.abs(TW*0.40*Math.cos(i*0.5)),TW*0.34,0,0,7); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(hub[0],hub[1],TW*0.40,TW*0.13,0,0,7); ctx.stroke();
    copperPipe(cx-0.54,cy+0.3,TW*0.08,cx-0.54,cy+0.3,TW*0.95);
    glowWindow(cx,cy+0.54,TW*0.62,3.6,6);
    lanternAt(cx-0.95,cy+0.95,0);
  } else if(b.type==='cistern'){
    copperPipe(cx-0.62,cy-0.2,TW*0.30,cx-0.1,cy+0.25,TW*0.46);
    copperPipe(cx+0.72,cy+0.55,TW*0.10,cx+0.72,cy+0.55,TW*0.55);
    awningAt(cx+0.35,cy+0.92,TW*0.44,0.42,'#2f7fc4','#f3e2c7');
    lanternAt(cx-1.0,cy+0.95,0); lanternAt(cx+1.0,cy+0.95,0);
    barrelAt(cx-0.95,cy+0.35,'#1d8f84'); crateAt(cx+0.98,cy+0.30,0,'#7d6242');
  } else if(b.type==='refinery'){
    /* poziome zbiorniki, rury i rząd rozżarzonych okien paleniska */
    cylinder3(cx+0.72,cy-0.05,0.24,TW*0.34,TW*0.62,'#7d4a30','#c96a28');
    copperPipe(cx+0.62,cy-0.45,TW*1.05,cx+0.72,cy-0.05,TW*0.62);
    copperPipe(cx+0.40,cy+0.55,TW*0.28,cx+0.68,cy+0.62,TW*0.30);
    [-0.62,-0.15,0.32].forEach(function(dx,i){
      glowWindow(cx+dx,cy+0.82,TW*0.36,4.2,5.6);
    });
    lanternAt(cx-1.02,cy+1.0,0);
    crateAt(cx+1.0,cy+0.95,0,'#5f3a20'); barrelAt(cx-1.0,cy+0.30,'#8a4a30');
  } else if(b.type==='greenhouse'){
    /* turkusowe żebra i ciepłe wnętrze kopuły */
    var dc=proj(cx,cy,TW*0.22);
    var g=ctx.createRadialGradient(dc[0],dc[1]-TW*0.2,2,dc[0],dc[1]-TW*0.2,TW*0.75);
    g.addColorStop(0,'rgba(255,205,120,0.30)'); g.addColorStop(1,'rgba(255,205,120,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(dc[0],dc[1]-TW*0.2,TW*0.75,0,7); ctx.fill();
    ctx.strokeStyle='rgba(29,156,142,0.9)'; ctx.lineWidth=2.2*U;
    ctx.beginPath(); ctx.ellipse(dc[0],dc[1],TW*0.82,TW*0.20,0,0,Math.PI); ctx.stroke();
    copperPipe(cx-0.86,cy+0.4,TW*0.06,cx-0.86,cy+0.4,TW*0.42);
    lanternAt(cx+0.98,cy+0.98,0);
    crateAt(cx-0.98,cy+0.85,0,'#6da344');
  } else if(b.type==='bakery'){
    awningAt(cx,cy+0.80,TW*0.46,0.55,'#c05a2e','#f3e2c7');
    glowWindow(cx-0.52,cy+0.80,TW*0.28,4.2,5.8);
    glowWindow(cx+0.52,cy+0.80,TW*0.28,4.2,5.8);
    lanternAt(cx-0.98,cy+1.0,0); lanternAt(cx+0.98,cy+1.0,0);
    sackAt(cx+0.92,cy+0.55,'#e3d3ae');
  } else if(b.type==='quarry'){
    lanternAt(cx-1.0,cy+1.0,0); lanternAt(cx+1.0,cy+1.0,0);
    crateAt(cx-0.98,cy+0.30,0,'#655876'); barrelAt(cx+0.98,cy+0.35,'#7d6242');
    /* turkusowy kryształ w ścianie wyrobiska */
    var cc=proj(cx-0.45,cy-0.45,TW*0.44);
    ctx.fillStyle='rgba(53,216,198,0.92)';
    ctx.beginPath(); ctx.moveTo(cc[0]-5*U,cc[1]); ctx.lineTo(cc[0],cc[1]-17*U); ctx.lineTo(cc[0]+5*U,cc[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(cc[0],cc[1]-17*U); ctx.lineTo(cc[0]+5*U,cc[1]); ctx.lineTo(cc[0],cc[1]); ctx.closePath(); ctx.fill();
  } else if(b.type==='tower'){
    glowWindow(cx,cy+0.52,TW*0.72,3.2,6.4);
    glowWindow(cx,cy+0.52,TW*0.38,3.2,5.6);
    copperPipe(cx+0.52,cy+0.25,TW*0.08,cx+0.52,cy+0.25,TW*0.85);
    lanternAt(cx-0.9,cy+0.95,0); lanternAt(cx+0.9,cy+0.95,0);
  } else if(b.type==='barracks'){
    awningAt(cx,cy+0.50,TW*0.48,0.46,'#7a3b2e','#f3e2c7');
    glowWindow(cx-0.55,cy+0.50,TW*0.30,4,5.6);
    glowWindow(cx+0.55,cy+0.50,TW*0.30,4,5.6);
    crateAt(cx-1.0,cy+0.55,0,'#6e4525'); barrelAt(cx+1.0,cy+0.55,'#7a3b2e');
  }
}

function drawGuildSign(b){
  /* Szyld cechowy jak w średniowiecznym mieście: słup przy narożniku
     podwórka, tablica w kolorze budynku i duży kremowy znak zawodu.
     Z daleka widać kolor, z bliska znak — budynek nie zlewa się z chatami. */
  var id=IDENTITY[b.type]; if(!id) return;
  var cx=b.x+0.5, cy=b.y+0.5, U=TW/44;
  /* maszt nad kalenicą: szyld zawsze widoczny, sąsiad go nie zasłoni */
  var base=proj(cx,cy,TW*0.85), top=proj(cx,cy,TW*(id.mast||1.72));
  ctx.strokeStyle='#4a2c14'; ctx.lineWidth=3.4*U; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(base[0],base[1]); ctx.lineTo(top[0],top[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(top[0]-13*U,top[1]); ctx.lineTo(top[0]+13*U,top[1]); ctx.stroke();
  var sway=Math.sin(S.t*2.1+b.x*1.7+b.y)*1.6*U;
  var bx=top[0]+sway, by=top[1]+16*U, w=15.5*U, h=15.5*U;
  ctx.strokeStyle='rgba(44,26,12,0.9)'; ctx.lineWidth=1.6*U;
  ctx.beginPath();
  ctx.moveTo(top[0]-10*U,top[1]); ctx.lineTo(bx-w+3*U,by-h);
  ctx.moveTo(top[0]+10*U,top[1]); ctx.lineTo(bx+w-3*U,by-h);
  ctx.stroke();
  /* tablica: drewniana rama, pole w kolorze tożsamości */
  ctx.fillStyle='#4a2c14';
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(bx-w-2.6*U,by-h-2.6*U,(w+2.6*U)*2,(h+2.6*U)*2,5*U);
  else ctx.rect(bx-w-2.6*U,by-h-2.6*U,(w+2.6*U)*2,(h+2.6*U)*2);
  ctx.fill();
  ctx.fillStyle=id.color;
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(bx-w,by-h,w*2,h*2,4*U); else ctx.rect(bx-w,by-h,w*2,h*2);
  ctx.fill();
  ctx.strokeStyle='rgba(255,243,223,0.75)'; ctx.lineWidth=1.4*U; ctx.stroke();
  /* znak zawodu, kremowy, rysowany grubą kreską */
  ctx.strokeStyle='#fff3df'; ctx.fillStyle='#fff3df';
  ctx.lineWidth=3*U; ctx.lineCap='round'; ctx.lineJoin='round';
  var s=id.sign;
  if(s==='coin'){
    ctx.beginPath(); ctx.arc(bx,by,8.6*U,0,7); ctx.stroke();
    ctx.beginPath();
    for(var i=0;i<5;i++){ var a=-Math.PI/2+i*Math.PI*4/5;
      var px=bx+Math.cos(a)*6.4*U, py=by+Math.sin(a)*6.4*U;
      if(i===0)ctx.moveTo(px,py); else ctx.lineTo(px,py); }
    ctx.closePath(); ctx.fill();
  } else if(s==='house'){
    ctx.beginPath(); ctx.moveTo(bx-9*U,by-1*U); ctx.lineTo(bx,by-10*U); ctx.lineTo(bx+9*U,by-1*U); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx-6*U,by-2*U); ctx.lineTo(bx-6*U,by+9*U); ctx.lineTo(bx+6*U,by+9*U); ctx.lineTo(bx+6*U,by-2*U); ctx.stroke();
    ctx.fillRect(bx-2.2*U,by+2*U,4.4*U,7*U);
  } else if(s==='drop'){
    ctx.beginPath();
    ctx.moveTo(bx,by-11*U);
    ctx.quadraticCurveTo(bx+8*U,by-1*U,bx+7*U,by+4*U);
    ctx.quadraticCurveTo(bx+6*U,by+10*U,bx,by+10*U);
    ctx.quadraticCurveTo(bx-6*U,by+10*U,bx-7*U,by+4*U);
    ctx.quadraticCurveTo(bx-8*U,by-1*U,bx,by-11*U);
    ctx.fill();
  } else if(s==='wave'){
    [-5,3].forEach(function(dy){
      ctx.beginPath();
      for(var i2=0;i2<=16;i2++){ var wx=bx-10*U+i2*1.25*U, wy=by+dy*U+Math.sin(i2/16*Math.PI*2)*3.4*U;
        if(i2===0)ctx.moveTo(wx,wy); else ctx.lineTo(wx,wy); }
      ctx.stroke();
    });
  } else if(s==='flame'){
    ctx.beginPath();
    ctx.moveTo(bx+2*U,by-12*U);
    ctx.quadraticCurveTo(bx+9*U,by-4*U,bx+8*U,by+3*U);
    ctx.quadraticCurveTo(bx+7*U,by+10*U,bx,by+10*U);
    ctx.quadraticCurveTo(bx-8*U,by+10*U,bx-8*U,by+2*U);
    ctx.quadraticCurveTo(bx-8*U,by-4*U,bx-3*U,by-7*U);
    ctx.quadraticCurveTo(bx-3*U,by-2*U,bx,by-1*U);
    ctx.quadraticCurveTo(bx-1*U,by-7*U,bx+2*U,by-12*U);
    ctx.fill();
  } else if(s==='wheat'){
    ctx.beginPath(); ctx.moveTo(bx,by+11*U); ctx.lineTo(bx,by-11*U); ctx.stroke();
    [-8,-3,2].forEach(function(dy){
      ctx.beginPath(); ctx.ellipse(bx-4.6*U,by+dy*U,3.4*U,5.4*U,-0.6,0,7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx+4.6*U,by+dy*U,3.4*U,5.4*U,0.6,0,7); ctx.fill();
    });
  } else if(s==='bread'){
    ctx.beginPath(); ctx.ellipse(bx,by+1*U,10*U,7.4*U,0,0,7); ctx.fill();
    ctx.strokeStyle=id.color; ctx.lineWidth=2.2*U;
    [-5,0,5].forEach(function(dx){
      ctx.beginPath(); ctx.moveTo(bx+(dx-2.4)*U,by-3.4*U); ctx.lineTo(bx+(dx+2.4)*U,by+3.4*U); ctx.stroke();
    });
  } else if(s==='block'){
    ctx.beginPath();
    ctx.moveTo(bx,by-10*U); ctx.lineTo(bx+9*U,by-5*U); ctx.lineTo(bx+9*U,by+6*U);
    ctx.lineTo(bx,by+11*U); ctx.lineTo(bx-9*U,by+6*U); ctx.lineTo(bx-9*U,by-5*U);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx-9*U,by-5*U); ctx.lineTo(bx,by); ctx.lineTo(bx+9*U,by-5*U);
    ctx.moveTo(bx,by); ctx.lineTo(bx,by+11*U);
    ctx.stroke();
  } else if(s==='shield'){
    ctx.beginPath();
    ctx.moveTo(bx-8*U,by-10*U); ctx.lineTo(bx+8*U,by-10*U); ctx.lineTo(bx+8*U,by+1*U);
    ctx.quadraticCurveTo(bx+8*U,by+8*U,bx,by+11*U);
    ctx.quadraticCurveTo(bx-8*U,by+8*U,bx-8*U,by+1*U);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=id.color; ctx.lineWidth=2.6*U;
    ctx.beginPath(); ctx.moveTo(bx,by-8*U); ctx.lineTo(bx,by+8*U);
    ctx.moveTo(bx-6*U,by-3*U); ctx.lineTo(bx+6*U,by-3*U); ctx.stroke();
  } else if(s==='swords'){
    [[-1,1],[1,-1]].forEach(function(d){
      ctx.beginPath(); ctx.moveTo(bx+d[0]*8*U,by+9*U); ctx.lineTo(bx+d[1]*7*U,by-8*U); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx+d[1]*7*U,by-12*U); ctx.lineTo(bx+d[1]*10*U,by-6*U); ctx.lineTo(bx+d[1]*4.4*U,by-6.4*U); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx+d[0]*5*U,by+5*U); ctx.lineTo(bx+d[0]*11*U,by+11*U); ctx.stroke();
    });
  }
}
function drawIdleIcon(key,x,y,r){
  /* mini-piktogram przyczyny przestoju rysowany kreską — czytelny
     także tam, gdzie czcionka emoji nie ma tych znaków */
  var u=r/11;
  ctx.save(); ctx.translate(x,y); ctx.lineCap='round'; ctx.lineJoin='round';
  ctx.strokeStyle='#fff3df'; ctx.fillStyle='#fff3df'; ctx.lineWidth=1.9*u;
  if(key==='road'){ /* przerwany łańcuch połączenia ze składem */
    ctx.beginPath(); ctx.ellipse(-3.4*u,3.4*u,4.6*u,2.9*u,-0.7,0,7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3.4*u,-3.4*u,4.6*u,2.9*u,-0.7,0,7); ctx.stroke();
    ctx.strokeStyle='#ff6250'; ctx.lineWidth=2.2*u;
    ctx.beginPath(); ctx.moveTo(-6.5*u,-6.5*u); ctx.lineTo(6.5*u,6.5*u); ctx.stroke();
  } else if(key==='water'){
    ctx.fillStyle='#35d8c6';
    ctx.beginPath(); ctx.moveTo(0,-7*u);
    ctx.bezierCurveTo(4.6*u,-1.5*u,6*u,1.6*u,6*u,3.4*u);
    ctx.bezierCurveTo(6*u,6.8*u,3.4*u,8*u,0,8*u);
    ctx.bezierCurveTo(-3.4*u,8*u,-6*u,6.8*u,-6*u,3.4*u);
    ctx.bezierCurveTo(-6*u,1.6*u,-4.6*u,-1.5*u,0,-7*u); ctx.fill();
  } else if(key==='grain'){
    ctx.strokeStyle='#e8c96a';
    ctx.beginPath(); ctx.moveTo(0,8*u); ctx.lineTo(0,-6*u); ctx.stroke();
    for(var i=0;i<3;i++){ var gy=(-5+i*3.4)*u;
      ctx.beginPath(); ctx.moveTo(0,gy+2.6*u); ctx.quadraticCurveTo(-5.4*u,gy+0.6*u,-5.8*u,gy-2.8*u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,gy+2.6*u); ctx.quadraticCurveTo(5.4*u,gy+0.6*u,5.8*u,gy-2.8*u); ctx.stroke(); }
  } else if(key==='raw'){ /* kilof */
    ctx.beginPath(); ctx.arc(0,1.5*u,7.6*u,Math.PI*1.12,Math.PI*1.88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,-5.4*u); ctx.lineTo(0,7.6*u); ctx.stroke();
  } else if(key==='full'){ /* skrzynia */
    ctx.strokeRect(-6.4*u,-4.6*u,12.8*u,10.4*u);
    ctx.beginPath(); ctx.moveTo(-6.4*u,-1.2*u); ctx.lineTo(6.4*u,-1.2*u);
    ctx.moveTo(0,-4.6*u); ctx.lineTo(0,5.8*u); ctx.stroke();
  } else if(key==='work'){ /* kosz tragarza: czeka na robotę */
    ctx.strokeStyle='#e8ac5c';
    ctx.beginPath(); ctx.arc(0,-1*u,6.2*u,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7*u,-1*u); ctx.lineTo(7*u,-1*u); ctx.lineTo(5.2*u,7.4*u); ctx.lineTo(-5.2*u,7.4*u); ctx.closePath();
    ctx.fillStyle='rgba(138,95,49,0.95)'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle='rgba(255,243,223,0.75)'; ctx.lineWidth=1.4*u;
    [-3.4,0,3.4].forEach(function(dx){
      ctx.beginPath(); ctx.moveTo(dx*u,-0.6*u); ctx.lineTo(dx*0.78*u,7*u); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(-6.2*u,3.2*u); ctx.lineTo(6.2*u,3.2*u); ctx.stroke();
  } else if(key==='food'){ /* bochenek */
    ctx.fillStyle='#e8ac5c';
    ctx.beginPath(); ctx.ellipse(0,1.4*u,7.4*u,5.2*u,0,Math.PI,0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(90,50,20,0.85)'; ctx.lineWidth=1.6*u;
    [-3.6,0,3.6].forEach(function(dx){
      ctx.beginPath(); ctx.moveTo((dx-1.4)*u,-2.6*u); ctx.lineTo((dx+1.4)*u,0.6*u); ctx.stroke(); });
  }
  ctx.restore();
}
/* Pełny kompozyt budynku na telefon: podwórko + cień na ziemi +
   miękki cień bryły + malowany sprite + aureola okien wypiekane raz
   na budynek (klucz: typ, seed, wejście, kąt kamery, rozmiar, zoom)
   i rysowane jednym drawImage zamiast czterech warstw co klatkę.
   Błysk po zbudowaniu i obrót kamery wracają do ścieżki na żywo. */
var _buildingFullCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
var _buildingFullOrder=[]; /* budynki z kompozytem: budżet pikselowy (niżej) */
var _buildingFullPx=0;
var _buildingUseSeq=0; /* stempel ostatniego użycia kompozytu (LRU bez splice co klatkę) */
var _bldGeom={cx:0,cy:0,roofY:0,w:0,h:0}; /* reużywana geometria: drawBuilding czyta ją od razu */
var _bldPt=[0,0];
function drawBuildingFull(b){
  var cx=b.x+0.5, cy=b.y+0.5;
  isoInto(cx,cy,_bldPt);
  var ccx=_bldPt[0], ccy=_bldPt[1];
  var ent=entranceTile(b);
  var ss=renderSS(3.5,4); /* budynek: ss rośnie z zoomem — koniec miękkich sprite'ów */
  /* Składowe klucza porównywane liczbowo, bez stringa na budynek
     w każdej klatce. OX/OY w kluczu: kompozyt wypiekany jest
     w współrzędnych planszy z początkiem iso() — zmiana wysokości
     viewportu (pasek przeglądarki, obrót, pierwszy kadr przed
     ustaleniem rozmiaru) przesuwała OY przy tym samym TW
     i budynki lądowały kilkaset pikseli nad terenem, choć kamera
     była poprawna */
  var kSeed=b.seed||0.4, kEntX=ent?ent[0]:-1, kEntY=ent?ent[1]:-1;
  var kAng=Math.round(cam.angle*1000), kTw=Math.round(TW*2);
  var kOx=Math.round(OX), kOy=Math.round(OY);
  var img=SPRITES[b.type];
  var minCx=1e18, maxCx=-1e18;
  for(var ci=0;ci<4;ci++){
    isoInto(cx+((ci===1||ci===2)?1:-1),cy+(ci>=2?1:-1),_bldPt);
    if(_bldPt[0]<minCx)minCx=_bldPt[0];
    if(_bldPt[0]>maxCx)maxCx=_bldPt[0];
  }
  var projW=maxCx-minCx;
  var rotK=0.72+0.28*clamp(projW/(2*TW),0.7,1.15);
  var profileK=0.80+0.20*Math.abs(Math.cos(cam.angle));
  var dk=depthK(cx,cy);
  var w=TW*(SPRITE_W[b.type]||2.55)*rotK*profileK*dk;
  var h=w*img.naturalHeight/img.naturalWidth;
  var baseY=ccy+TW*0.54;
  var hit=_buildingFullCache?_buildingFullCache.get(b):null;
  if(hit&&(!hit.canvas||!hit.canvas.width)) hit=null;
  if(!hit||hit.kType!==b.type||hit.kSeed!==kSeed||hit.kEntX!==kEntX||
     hit.kEntY!==kEntY||hit.kAng!==kAng||hit.kTw!==kTw||hit.ss!==ss||
     hit.kOx!==kOx||hit.kOy!==kOy){
    if(hit&&hit.canvas){ hit.canvas.width=0; hit.canvas.height=0; }
    var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
    [[cx-1.45,cy-1.45],[cx+1.45,cy-1.45],[cx+1.45,cy+1.45],[cx-1.45,cy+1.45],
     ent?[ent[0],ent[1]]:[cx,cy]].forEach(function(p){
      var q=proj(p[0],p[1],0);
      if(q[0]<minX)minX=q[0]; if(q[0]>maxX)maxX=q[0];
      if(q[1]<minY)minY=q[1]; if(q[1]>maxY)maxY=q[1];
    });
    var pad=TW*0.55, cast=clamp(h*0.34,TW*0.35,TW*1.15);
    minX=Math.min(minX-pad,ccx-w/2-cast*0.75-4);
    maxX=Math.max(maxX+pad,ccx+w/2+cast*0.75+4);
    minY=Math.min(minY-pad,baseY-h-4);
    maxY=maxY+pad;
    var canvas=document.createElement('canvas');
    canvas.width=Math.max(2,Math.ceil((maxX-minX)*ss));
    canvas.height=Math.max(2,Math.ceil((maxY-minY)*ss));
    var g=canvas.getContext('2d');
    sharpCtx(g);
    g.setTransform(ss,0,0,ss,-minX*ss,-minY*ss);
    var realCtx=ctx; ctx=g;
    try{
      drawYardVector(b);
      drawBuildingGroundShadow(b);
      var shA=iso(cx+0.85,cy+0.68), shB=iso(cx,cy);
      ctx.save();
      ctx.translate(ccx,baseY-TW*0.06);
      ctx.rotate(Math.atan2(shA[1]-shB[1],shA[0]-shB[0]));
      ctx.drawImage(buildingShadowSprite(),-w*0.10,-w*0.20,cast+w*0.62,w*0.40);
      ctx.restore();
      ctx.save();
      /* lekkie wyostrzenie malowanego sprite'a przy wypieku (raz, nie co
         klatkę): kontrast + nasycenie podbijają krawędzie dachów i okien */
      try{ ctx.filter='contrast(1.07) saturate(1.06)'; }catch(e){}
      ctx.translate(ccx,0);
      ctx.scale(Math.cos(cam.angle)<0?-1:1,1);
      ctx.drawImage(img,-w/2,baseY-h,w,h);
      ctx.restore();
      ctx.drawImage(haloSprite(),ccx-TW*1.35,ccy-TW*1.30,TW*2.7,TW*1.9);
    }finally{ ctx=realCtx; }
    hit={kType:b.type,kSeed:kSeed,kEntX:kEntX,kEntY:kEntY,kAng:kAng,
      kTw:kTw,kOx:kOx,kOy:kOy,canvas:canvas,minX:minX,minY:minY,ss:ss,
      px:canvas.width*canvas.height,used:++_buildingUseSeq};
    if(_buildingFullCache){
      var prevHit=_buildingFullCache.get(b);
      if(prevHit&&prevHit.px) _buildingFullPx-=prevHit.px;
      _buildingFullCache.set(b,hit);
      _buildingFullPx+=hit.px;
      if(!prevHit) _buildingFullOrder.push(b);
      /* Budżet pikselowy zamiast sztywnego limitu 16 sztuk: późna
         osada przy oddaleniu ma 60+ budynków w kadrze i limit 16
         wypiekał kompozyty od nowa co klatkę (LRU bez trafień) —
         rysowanie szło w setki ms i telefon przycinał najmocniej
         właśnie w spoczynku. Kompozyt na telefonie to ~20–150 tys.
         px zależnie od zooma i TW, więc budżet 14 Mpx trzyma całą
         widoczną osadę, a na dużym ekranie przy zbliżeniu (kompozyt
         ~0,4 Mpx) nadal ogranicza pamięć. Kolejność LRU niesie
         stempel użycia (hit.used), nie pozycja na liście: trafienie
         w cache nie robi już indexOf+splice na każdy budynek
         w każdej klatce (przy 113 budynkach to był skan O(n²)
         z przesuwaniem tablicy), a najstarszy kompozyt szuka się
         tylko przy wypieku ponad budżet. */
      while(_buildingFullPx>14000000&&_buildingFullOrder.length>16){
        var oi2=0, oUsed=Infinity;
        for(var oj=0;oj<_buildingFullOrder.length;oj++){
          var oh2=_buildingFullCache.get(_buildingFullOrder[oj]);
          var ou=oh2?oh2.used:0;
          if(ou<oUsed){ oUsed=ou; oi2=oj; }
        }
        var ob=_buildingFullOrder[oi2];
        _buildingFullOrder.splice(oi2,1);
        var oh=_buildingFullCache.get(ob);
        if(oh){
          if(oh.px) _buildingFullPx-=oh.px;
          if(oh.canvas){ oh.canvas.width=0; oh.canvas.height=0; }
        }
        _buildingFullCache.delete(ob);
      }
    }
  } else {
    hit.used=++_buildingUseSeq;
  }
  ctx.drawImage(hit.canvas,hit.minX,hit.minY,hit.canvas.width/hit.ss,hit.canvas.height/hit.ss);
  _bldGeom.cx=ccx; _bldGeom.cy=ccy; _bldGeom.roofY=baseY-h;
  _bldGeom.w=w; _bldGeom.h=h;
  return _bldGeom;
}
function drawBuildingGroundShadow(b){
  var cx=b.x+0.5, cy=b.y+0.5;
  /* cień rzucany przez bryłę: obrys podstawy przesunięty przeciwnie do
     słońca (+x/+y w świecie), więc obraca się razem z planszą */
  var shOff=(b.type==='tower'||b.type==='wind')?0.62:0.42;
  var a0=iso(cx-0.95,cy-0.95),a1=iso(cx+0.95,cy-0.95),a2=iso(cx+0.95,cy+0.95),a3=iso(cx-0.95,cy+0.95);
  var b0=iso(cx-0.95+shOff,cy-0.95+shOff*0.8),b1=iso(cx+0.95+shOff,cy-0.95+shOff*0.8),
      b2=iso(cx+0.95+shOff,cy+0.95+shOff*0.8),b3=iso(cx-0.95+shOff,cy+0.95+shOff*0.8);
  ctx.fillStyle='rgba(42,22,8,0.30)';
  ctx.beginPath();
  ctx.moveTo(a0[0],a0[1]); ctx.lineTo(a1[0],a1[1]); ctx.lineTo(a2[0],a2[1]); ctx.lineTo(a3[0],a3[1]);
  ctx.lineTo(b3[0],b3[1]); ctx.lineTo(b2[0],b2[1]); ctx.lineTo(b1[0],b1[1]); ctx.lineTo(b0[0],b0[1]);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(42,22,8,0.16)';
  ctx.beginPath();
  ctx.moveTo(b0[0],b0[1]); ctx.lineTo(b1[0],b1[1]); ctx.lineTo(b2[0],b2[1]); ctx.lineTo(b3[0],b3[1]);
  ctx.closePath(); ctx.fill();
  var sc=iso(cx+0.10,cy+0.10);
  ctx.fillStyle='rgba(46,24,8,0.34)';
  ctx.beginPath(); ctx.ellipse(sc[0],sc[1],TW*0.98,TH*0.98,0,0,7); ctx.fill();
}
/* ---------- życie działających budynków ----------
   Lekkie animacje nad malowanymi sprite'ami (sprite'y święte, nic ich
   nie zastępuje): dym z kominów, iskry huty, rosa wieży, fale wody,
   obracające się skrzydła młyna, światło okien, ruch przy wejściu.
   Cząstki są deterministyczne z czasu gry i seeda budynku — zero
   stanu i alokacji; rysowane tylko dla budynków w kadrze (culling
   w draw()), mniej na telefonie, pauza przy reduced-motion.
   Przestój gasi animację: widać produkcję, nie dekorację. */
var LIFE_SMOKE={refinery:[0.30,0.16,'70,58,54',1],bakery:[0.30,0.20,'196,182,168',0.7],
  house:[0.26,0.22,'210,198,184',0.55],karczma:[0.28,0.20,'205,190,172',0.6],
  wedzarnia:[0.24,0.18,'150,138,128',0.85],cegielnia:[0.30,0.16,'176,140,118',0.9],
  kuznia:[0.28,0.18,'120,112,108',0.7],laznia:[0.22,0.20,'220,232,238',0.6],
  destylarnia:[0.26,0.16,'190,226,222',0.55],mennica:[0.28,0.18,'180,164,140',0.6]};
var LIFE_WATER={cistern:1,studnia:1,fontanna:1,akwedukt:1,laznia:1,szklarnia:1};
var LIFE_GLOW={house:1,karczma:1,warehouse:1,targ:1,kaplica:1,szkola:1,lazaret:1,ratusz:1};
function lifePuffs(x,y,t,seed,n,rise,drift,r0,col,alpha){
  for(var i=0;i<n;i++){
    var ph=((t*0.16+seed+i/n)%1+1)%1;
    var px=x+drift*ph*TW+Math.sin(t*1.3+seed*9+i*2.1)*TW*0.03*ph;
    var py=y-rise*ph*TW;
    var r=(r0+ph*TW*0.30);
    ctx.fillStyle='rgba('+col+','+(alpha*(1-ph)*Math.min(1,ph*5)).toFixed(3)+')';
    ctx.beginPath(); ctx.arc(px,py,r,0,7); ctx.fill();
  }
}
function drawBuildingLife(b,g,ent,working){
  if(REDUCED_MOTION||DETAIL<=0||!working) return;
  var t=S.t, seed=hash(b.x*3.1,b.y*7.7), U=TW/44;
  /* tryb termiczny zdejmuje też cząstki życia budynków (dym/iskry):
     sprite i ikona przestoju zostają, ubywa tylko drobnicy */
  var n=PERF_MOBILE?((typeof PERF_TIER!=='undefined'&&PERF_TIER>0)?2:3):5;
  var sm=LIFE_SMOKE[b.type];
  if(sm) lifePuffs(g.cx+g.w*sm[0]*0.5,g.roofY+g.h*sm[1],t,seed,n,1.15,0.35,TW*0.07,sm[2],0.34*sm[3]+0.10);
  if(b.type==='refinery'||b.type==='kuznia'||b.type==='zbrojownia'||b.type==='latarnia'){
    /* iskry żaropyłu nad paleniskiem */
    for(var i=0;i<n+2;i++){
      var ph=((t*0.55+seed+i/(n+2))%1+1)%1;
      var sx=g.cx+g.w*0.15+Math.sin(seed*20+i*2.4+t*2)*TW*0.10*ph;
      var sy=g.roofY+g.h*0.30-ph*TW*0.85;
      ctx.fillStyle='rgba(255,'+(140+Math.round(90*(1-ph)))+',60,'+(0.85*(1-ph)).toFixed(2)+')';
      ctx.beginPath(); ctx.arc(sx,sy,Math.max(0.8,(2.2-ph*1.4)*U),0,7); ctx.fill();
    }
    var fl=0.5+0.5*Math.sin(t*7+seed*13);
    ctx.fillStyle='rgba(255,143,46,'+(0.10+0.08*fl).toFixed(3)+')';
    ctx.beginPath(); ctx.ellipse(g.cx,g.cy-TW*0.18,TW*0.62,TW*0.34,0,0,7); ctx.fill();
  }
  if(b.type==='wind'||b.type==='destylarnia'||b.type==='szklarnia'){
    /* rosa skrapla się i spada z żagli/kopuły turkusowymi kroplami */
    for(var d=0;d<n;d++){
      var dp=((t*0.30+seed+d/n)%1+1)%1;
      var dx=g.cx+(hash(d,seed*31)-0.5)*g.w*0.55;
      var dy=g.roofY+g.h*0.12+dp*g.h*0.55;
      ctx.fillStyle='rgba(120,240,224,'+(0.75*(1-dp)).toFixed(2)+')';
      ctx.beginPath(); ctx.arc(dx,dy,Math.max(0.8,1.9*U),0,7); ctx.fill();
    }
  }
  if(b.type==='mlyn'){
    /* skrzydła młyna obracają się nad dachem */
    var mx=g.cx+g.w*0.18,my=g.roofY+g.h*0.20,mr=TW*0.52,ma=t*0.9+seed*6;
    ctx.strokeStyle='rgba(243,226,199,0.88)'; ctx.lineWidth=3.2*U; ctx.lineCap='round';
    for(var bl=0;bl<4;bl++){
      var ba=ma+bl*Math.PI/2;
      ctx.beginPath(); ctx.moveTo(mx,my);
      ctx.lineTo(mx+Math.cos(ba)*mr,my+Math.sin(ba)*mr*0.92); ctx.stroke();
    }
    ctx.fillStyle='#5a3a1e'; ctx.beginPath(); ctx.arc(mx,my,3.4*U,0,7); ctx.fill();
  }
  if(LIFE_WATER[b.type]){
    /* fale na wodzie i błysk słońca */
    for(var wv=0;wv<2;wv++){
      var wp=((t*0.4+seed+wv/2)%1+1)%1;
      ctx.strokeStyle='rgba(140,225,255,'+(0.55*(1-wp)).toFixed(2)+')';
      ctx.lineWidth=1.8*U;
      ctx.beginPath();
      ctx.ellipse(g.cx,g.cy-TW*0.10,TW*(0.18+wp*0.5),TW*(0.07+wp*0.2),0,0,7);
      ctx.stroke();
    }
    if(b.type==='fontanna'){
      for(var fj=0;fj<n;fj++){
        var fp=((t*0.8+seed+fj/n)%1+1)%1;
        var fx=g.cx+(hash(fj,seed*17)-0.5)*TW*0.5;
        var fy=g.roofY+g.h*0.34-Math.sin(fp*Math.PI)*TW*0.42;
        ctx.fillStyle='rgba(170,235,255,'+(0.8*(1-fp)).toFixed(2)+')';
        ctx.beginPath(); ctx.arc(fx,fy,Math.max(0.8,1.8*U),0,7); ctx.fill();
      }
    }
  }
  if(b.type==='greenhouse'||b.type==='sad'||b.type==='pasieka'){
    /* pyłki i pszczoły nad zielenią */
    for(var pp=0;pp<n;pp++){
      var pa=t*(0.7+pp*0.13)+seed*9+pp*2.2;
      var px2=g.cx+Math.cos(pa)*TW*0.55, py2=g.cy-TW*0.55+Math.sin(pa*1.7)*TW*0.16;
      ctx.fillStyle=b.type==='pasieka'?'rgba(255,214,90,0.9)':'rgba(190,255,170,0.75)';
      ctx.beginPath(); ctx.arc(px2,py2,Math.max(0.8,1.7*U),0,7); ctx.fill();
    }
  }
  if(b.type==='quarry'||b.type==='ciesielnia'||b.type==='warsztat'){
    /* kurz pracy przy kamieniu i drewnie */
    lifePuffs(g.cx-TW*0.2,g.cy-TW*0.12,t*1.6,seed,PERF_MOBILE?2:3,0.4,0.22,TW*0.06,'216,196,168',0.30);
  }
  if(b.type==='tower'||b.type==='barracks'||b.type==='baszta'||b.type==='dzwonnica'||b.type==='ratusz'){
    /* proporzec na szczycie trzepocze na wietrze */
    var fx2=g.cx, fy2=g.roofY+TW*0.06, wv2=Math.sin(t*6+seed*8)*3*U;
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=2*U;
    ctx.beginPath(); ctx.moveTo(fx2,fy2); ctx.lineTo(fx2,fy2-TW*0.42); ctx.stroke();
    ctx.fillStyle=(IDENTITY[b.type]&&IDENTITY[b.type].color)||'#c05a2e';
    ctx.beginPath(); ctx.moveTo(fx2,fy2-TW*0.42);
    ctx.lineTo(fx2+TW*0.34,fy2-TW*0.34+wv2);
    ctx.lineTo(fx2,fy2-TW*0.24); ctx.closePath(); ctx.fill();
  }
  if(LIFE_GLOW[b.type]){
    /* światło okien oddycha, nie świeci jak neon */
    var gl=0.5+0.5*Math.sin(t*2.2+seed*11);
    ctx.fillStyle='rgba(255,205,120,'+(0.07+0.06*gl).toFixed(3)+')';
    ctx.beginPath(); ctx.ellipse(g.cx,g.cy-TW*0.34,TW*0.72,TW*0.42,0,0,7); ctx.fill();
  }
  if(ent){
    /* ruch przy wejściu: latarnia i kurz kroków tragarzy */
    var ep=iso(ent[0],ent[1]);
    var lf=0.5+0.5*Math.sin(t*9+seed*17);
    ctx.fillStyle='rgba(255,196,110,'+(0.35+0.30*lf).toFixed(2)+')';
    ctx.beginPath(); ctx.arc(ep[0],ep[1]-TW*0.30,Math.max(1.2,2.6*U),0,7); ctx.fill();
    ctx.fillStyle='rgba(255,196,110,'+(0.08+0.05*lf).toFixed(3)+')';
    ctx.beginPath(); ctx.arc(ep[0],ep[1]-TW*0.30,TW*0.20,0,7); ctx.fill();
    if(b.type==='warehouse'||b.type==='targ')
      lifePuffs(ep[0],ep[1],t*1.3,seed+0.37,2,0.22,0.15,TW*0.045,'222,204,176',0.26);
  }
}
function drawBuilding(b){
  /* budynek o typie spoza rejestru (zapis ze starszej wersji):
     malowany plac budowy zamiast wyjątku co klatkę */
  if(!b||!DEFS[b.type]||!isFinite(b.x)||!isFinite(b.y)){
    if(b&&isFinite(b.x)&&isFinite(b.y)&&spriteReady('construction'))
      drawBuildingSprite('construction',b.x,b.y,0.96,{});
    return;
  }
  var cx=b.x+0.5, cy=b.y+0.5, t=S.t, U=TW/44;
  var bc=iso(cx,cy), g;
  /* budynek to malowany sprite z detalami (piaskowiec, turkusowa
     miedź, bursztynowe okna) — ten sam, który widać w menu budowy.
     Wektorowa bryła zostaje wyłącznie jako awaryjny zastępnik na
     krótką chwilę, zanim grafika się wczyta. */
  var composite=false;
  if(spriteReady(b.type)&&PERF_MOBILE&&!(b.flash>0)&&Math.abs(cam.angle-cam.tAngle)<=0.002){
    g=drawBuildingFull(b); composite=true;
  } else if(spriteReady(b.type)){
    if(!drawYard(b)) drawBuildingGroundShadow(b);
    var flashFilter=b.flash>0?'brightness('+(1+0.55*clamp(b.flash,0,1)).toFixed(2)+') saturate(1.12)':null;
    g=drawBuildingSprite(b.type,b.x,b.y,1,{filter:flashFilter});
  } else {
    if(!drawYard(b)) drawBuildingGroundShadow(b);
    ctx.save(); ctx.translate(bc[0],bc[1]); ctx.scale(1.22,1.22); ctx.translate(-bc[0],-bc[1]);
    g=drawShapeFlipped(b);
    ctx.restore();
    g.roofY=bc[1]+(g.roofY-bc[1])*1.22;
  }
  if(b.flash>0) ringAt(cx,cy,2.3,'rgba(130,226,141,'+clamp(b.flash,0,1)+')',3);
  /* ciepłe światło okien: delikatna aureola u podstawy budynku
     (w kompozycie telefonicznym jest już wypieczona ze sprite'em) */
  if(!composite)
    ctx.drawImage(haloSprite(),bc[0]-TW*1.35,bc[1]-TW*0.35-TW*0.95,TW*2.7,TW*1.9);
  /* flaga wejścia przy drodze — tu tragarze odbierają i oddają towary */
  var connInfo=buildingConnInfo(b), ent=connInfo.ent;
  var showFlag=S.tool||(S.selected&&S.selected.ref===b)||!connInfo.conn;
  if(ent&&showFlag){
    var ep=iso(ent[0],ent[1]), U2=TW/44;
    ctx.strokeStyle='#4a2c14'; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.moveTo(ep[0],ep[1]); ctx.lineTo(ep[0],ep[1]-15*U2); ctx.stroke();
    ctx.fillStyle=connInfo.conn?'#82e28d':'#ff6250';
    var wv2=Math.sin(S.t*5+b.x)*1.6*U2;
    ctx.beginPath(); ctx.moveTo(ep[0],ep[1]-15*U2);
    ctx.lineTo(ep[0]+9*U2,ep[1]-12.5*U2+wv2); ctx.lineTo(ep[0],ep[1]-10*U2);
    ctx.closePath(); ctx.fill();
  }
  /* ikona przyczyny przestoju: ⛓ droga · 💧 woda · 🌾 kłosy ·
     ⛏ surowiec · 📦 pełny · 🍞 żywność (opis po stuknięciu budynku) */
  var idleR=buildingIdleReason(b);
  /* życie budynku tylko gdy naprawdę pracuje (droga + brak przestoju) */
  drawBuildingLife(b,g,ent,connInfo.conn&&!idleR);
  if(idleR){
    var bx2=g.cx+TW*0.44, by2=g.roofY-4*U, br=Math.min(Math.max(10,11*U),13*uiZ());
    if(idleR.sev==='bad'){
      ctx.strokeStyle='rgba(255,98,80,'+(0.55+0.35*Math.sin(t*5))+')'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(bx2,by2,br+3.5+1.6*Math.sin(t*5),0,7); ctx.stroke();
    }
    ctx.fillStyle='rgba(24,12,5,0.92)';
    ctx.beginPath(); ctx.arc(bx2,by2,br,0,7); ctx.fill();
    ctx.strokeStyle=idleR.sev==='bad'?'#ff6250':'#ffb446'; ctx.lineWidth=2; ctx.stroke();
    drawIdleIcon(idleR.key,bx2,by2,br);
  }
  /* pasek produkcji */
  if((S.selected&&S.selected.ref===b)&&(b.type==='wind'||b.type==='greenhouse'||b.type==='refinery'||b.type==='quarry'||b.type==='bakery'||b.type==='barracks')){
    var frac=b.type==='wind'?1-b.prodT/13:(b.type==='greenhouse'?1-b.prodT/19:
      (b.type==='quarry'?1-b.prodT/16:(b.type==='bakery'?(b.grain>=1?b.procT/9:0):
      (b.type==='barracks'?1-clamp(b.trainT,0,16)/16:(b.raw>=5?b.procT/7.5:0)))));
    ctx.fillStyle='rgba(20,10,5,0.72)'; ctx.fillRect(g.cx-17*U,g.cy+5*U,34*U,5*U);
    ctx.fillStyle=b.type==='wind'||b.type==='barracks'?'#35d8c6':(b.type==='greenhouse'?'#9ed06a':(b.type==='quarry'?'#d8c8ec':(b.type==='bakery'?'#e8ac5c':'#ff8f2e')));
    ctx.fillRect(g.cx-17*U,g.cy+5*U,34*U*clamp(frac,0,1),5*U);
  }
  /* nazwa przy najechaniu / wyborze */
  var showName=(S.selected&&S.selected.ref===b);
  if(showName){
    var lz=uiZ();
    ctx.font='700 '+(12.5*lz)+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
    var label=DEFS[b.type].name, w=ctx.measureText(label).width+14*lz;
    ctx.fillStyle='rgba(24,12,5,0.9)';
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(g.cx-w/2,g.roofY-26*lz,w,20*lz,7*lz); else ctx.rect(g.cx-w/2,g.roofY-26*lz,w,20*lz);
    ctx.fill();
    ctx.fillStyle='#f5e6cb'; ctx.fillText(label,g.cx,g.roofY-26*lz+14*lz);
  }
}
function drawConstruction(q){
  /* Plac budowy jak w średniowieczu i K&M, etapami:
     wytyczenie sznurem -> fundament -> ściany -> więźba -> rusztowanie i żuraw. */
  var cx=q.x+0.5, cy=q.y+0.5, U=TW/44;
  if(q.kind==='road'){
    ctx.strokeStyle='rgba(255,240,210,'+(0.65+0.3*Math.sin(S.t*5))+')';
    ctx.setLineDash([5,4]); ctx.lineWidth=2;
    tileQuadPath(q.x,q.y,0.46); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,240,210,0.20)';
    tileQuadPath(q.x,q.y,0.46); ctx.fill();
    /* kołki i sznur wytyczający trasę drogi */
    var rc=iso(q.x,q.y);
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2;
    [[-0.42,-0.42],[0.42,-0.42],[0.42,0.42],[-0.42,0.42]].forEach(function(k){
      var kp=iso(q.x+k[0],q.y+k[1]);
      ctx.beginPath(); ctx.moveTo(kp[0],kp[1]); ctx.lineTo(kp[0],kp[1]-8*U); ctx.stroke();
    });
    stonePileAt(q.x+0.38,q.y+0.38,4,q.x*0.7+q.y);
    if(!REDUCED_MOTION&&DETAIL>0){
      var rdc=iso(q.x,q.y);
      lifePuffs(rdc[0],rdc[1],S.t*1.5,hash(q.x,q.y),2,0.3,0.2,TW*0.05,'222,204,176',0.30);
    }
    return;
  }
  var pr=q.progress||0, seed=(q.x*0.37+q.y*0.61)%1;
  /* wyrównany plac z ubitej ziemi i wykop fundamentowy */
  polyPts([proj(cx-1.28,cy-1.28,0),proj(cx+1.28,cy-1.28,0),proj(cx+1.28,cy+1.28,0),proj(cx-1.28,cy+1.28,0)],
    'rgba(122,92,58,0.42)');
  polyPts([proj(cx-0.98,cy-0.98,0),proj(cx+0.98,cy-0.98,0),proj(cx+0.98,cy+0.98,0),proj(cx-0.98,cy+0.98,0)],
    'rgba(84,60,38,0.55)');
  /* kołki ze sznurem wyznaczające obrys budynku */
  var stakePts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(k){ return proj(cx+k[0],cy+k[1],TW*0.16); });
  ctx.strokeStyle='rgba(243,226,199,0.9)'; ctx.lineWidth=1.3; ctx.setLineDash([4,3]);
  ctx.beginPath(); stakePts.forEach(function(sp2,i){ if(i===0)ctx.moveTo(sp2[0],sp2[1]); else ctx.lineTo(sp2[0],sp2[1]); });
  ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(k){
    var a=proj(cx+k[0],cy+k[1],0), b2=proj(cx+k[0],cy+k[1],TW*0.20);
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.6*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b2[0],b2[1]); ctx.stroke();
  });
  if(spriteReady('construction')){
    /* malowany plac budowy: rusztowanie, żuraw i mury wyłaniają się
       od fundamentu wraz z postępem, a pod nim prześwituje gotowy
       budynek docelowy — widać, co rośnie, bez wektorowych pudełek */
    var reveal=0.34+0.66*clamp(pr,0,1);
    if(spriteReady(q.type))
      drawBuildingSprite(q.type,q.x,q.y,0.20+0.26*clamp(pr,0,1),{reveal:reveal});
    var cg2=drawBuildingSprite('construction',q.x,q.y,0.96,{reveal:reveal});
    var ctr2=proj(cx,cy,0);
    /* kurz budowy i iskry młotka budowniczego; etap widać po nazwie:
       fundament -> rusztowanie -> ściany -> dach */
    if(!REDUCED_MOTION&&DETAIL>0){
      lifePuffs(ctr2[0]-TW*0.35,ctr2[1]+TW*0.16,S.t*1.4,seed,PERF_MOBILE?3:5,0.55,0.3,TW*0.07,'224,202,170',0.34);
      lifePuffs(ctr2[0]+TW*0.42,ctr2[1]+TW*0.10,S.t*1.1,seed+0.53,PERF_MOBILE?2:4,0.45,0.25,TW*0.06,'210,188,156',0.28);
      var hitPh=(S.t*1.4+seed)%1;
      if(hitPh<0.18){
        var hx=ctr2[0]+(hash(seed*7,Math.floor(S.t*1.4))-0.5)*TW*1.1;
        var hy=ctr2[1]-TW*(0.25+reveal*0.9);
        ctx.strokeStyle='rgba(255,232,190,'+(0.8*(1-hitPh/0.18)).toFixed(2)+')';
        ctx.lineWidth=1.8*U; ctx.lineCap='round';
        for(var sp=0;sp<4;sp++){
          var sa=sp*Math.PI/2+seed*5;
          ctx.beginPath(); ctx.moveTo(hx,hy);
          ctx.lineTo(hx+Math.cos(sa)*TW*0.13,hy+Math.sin(sa)*TW*0.09); ctx.stroke();
        }
      }
    }
    ctx.fillStyle='rgba(20,10,5,0.78)'; ctx.fillRect(ctr2[0]-19*U,ctr2[1]+9*U,38*U,6*U);
    ctx.fillStyle='#e8ac5c'; ctx.fillRect(ctr2[0]-19*U,ctr2[1]+9*U,38*U*clamp(pr,0,1),6*U);
    var pz3=uiZ(), stage3=pr<0.25?'Fundament':(pr<0.5?'Rusztowanie':(pr<0.8?'Ściany':'Dach'));
    var lab3=stage3+' · '+Math.round(clamp(pr,0,1)*100)+'%';
    ctx.font='800 '+(11.5*pz3)+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
    var lw3=ctx.measureText(lab3).width+12*pz3;
    var ly3=cg2.cy+TW*0.54-cg2.h*reveal-8*pz3;
    ctx.fillStyle='rgba(20,10,5,0.82)';
    if(ctx.roundRect){ ctx.beginPath(); ctx.roundRect(ctr2[0]-lw3/2,ly3-13*pz3,lw3,17*pz3,8*pz3); ctx.fill(); }
    else ctx.fillRect(ctr2[0]-lw3/2,ly3-13*pz3,lw3,17*pz3);
    ctx.fillStyle='#ffd9a0'; ctx.fillText(lab3,ctr2[0],ly3);
    return;
  }
  /* fundament z kamieni, potem rosnące ściany (zastępnik do czasu wczytania sprite'a) */
  box3(cx,cy,0.90,0.90,0,TW*0.10,'#7d6a96','#5f4e78',{texture:'stone',seed:seed,roofTexture:'stone'});
  if(pr>0.08){
    var wallH=TW*(0.10+0.45*Math.min(1,pr/0.75));
    var wg=box3(cx,cy,0.80,0.80,TW*0.10,wallH,pr>0.4?'#d8b98a':'#b08a5c',null,
      {texture:pr>0.4?'timber':'stone',seed:seed,plinth:true});
    /* nierówna korona muru w budowie: wystające kamienie/belki */
    if(pr<0.78) frontFaces(wg).forEach(function(f,fi){
      for(var wi=0;wi<5;wi++){
        if(hash(seed*17+wi+fi*7,seed)<0.35) continue;
        ptsQuad(f.pts,0.06+wi*0.19,0.17+wi*0.19,-0.07-((wi+fi)%3)*0.03,0.01,
          pr>0.4?'rgba(122,84,46,0.95)':'rgba(150,124,96,0.95)','rgba(52,38,32,0.6)');
      }
    });
  }
  /* rusztowanie: słupy, poprzeczki, pomost z desek i drabina */
  ctx.strokeStyle='rgba(90,58,30,0.95)'; ctx.lineCap='round';
  var scafH=TW*(0.42+0.40*Math.min(1,pr+0.25));
  [[-1.02,-1.02],[1.02,-1.02],[1.02,1.02],[-1.02,1.02],[0,1.02],[1.02,0]].forEach(function(k){
    var a=proj(cx+k[0],cy+k[1],0), b2=proj(cx+k[0],cy+k[1],scafH);
    ctx.lineWidth=2.6*U; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b2[0],b2[1]); ctx.stroke();
  });
  [0.38,0.72,1.0].forEach(function(lv){
    var z=scafH*lv;
    var pts=[proj(cx-1.02,cy-1.02,z),proj(cx+1.02,cy-1.02,z),proj(cx+1.02,cy+1.02,z),proj(cx-1.02,cy+1.02,z)];
    ctx.lineWidth=lv===1?2.4*U:1.8*U;
    ctx.beginPath(); pts.forEach(function(sp3,i){ if(i===0)ctx.moveTo(sp3[0],sp3[1]); else ctx.lineTo(sp3[0],sp3[1]); });
    ctx.closePath(); ctx.stroke();
  });
  /* pomost roboczy od frontu */
  var deckZ=scafH*0.72;
  polyPts([proj(cx-1.02,cy+0.80,deckZ),proj(cx+1.02,cy+0.80,deckZ),
           proj(cx+1.02,cy+1.06,deckZ),proj(cx-1.02,cy+1.06,deckZ)],'rgba(150,110,66,0.92)','rgba(62,40,20,0.7)');
  for(var dpi=1;dpi<7;dpi++){
    var dl1=proj(cx-1.02+dpi*0.29,cy+0.80,deckZ), dl2=proj(cx-1.02+dpi*0.29,cy+1.06,deckZ);
    ctx.strokeStyle='rgba(62,40,20,0.55)'; ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(dl1[0],dl1[1]); ctx.lineTo(dl2[0],dl2[1]); ctx.stroke();
  }
  /* skośne stężenia rusztowania */
  ctx.strokeStyle='rgba(90,58,30,0.8)'; ctx.lineWidth=1.8*U;
  var br1=proj(cx-1.02,cy+1.02,0), br2=proj(cx,cy+1.02,scafH*0.72),
      br3=proj(cx+1.02,cy+1.02,0), br4=proj(cx,cy+1.02,scafH*0.72);
  ctx.beginPath(); ctx.moveTo(br1[0],br1[1]); ctx.lineTo(br2[0],br2[1]);
  ctx.moveTo(br3[0],br3[1]); ctx.lineTo(br4[0],br4[1]); ctx.stroke();
  /* więźba dachowa w ostatnim etapie */
  if(pr>0.70){
    var r1=proj(cx-0.88,cy,TW*1.02), r2=proj(cx+0.88,cy,TW*1.02);
    var t1=proj(cx-0.88,cy-0.88,TW*0.60), t2=proj(cx+0.88,cy-0.88,TW*0.60),
        t3=proj(cx+0.88,cy+0.88,TW*0.60), t4=proj(cx-0.88,cy+0.88,TW*0.60);
    ctx.strokeStyle='rgba(110,70,36,0.98)'; ctx.lineWidth=2.8*U;
    ctx.beginPath(); ctx.moveTo(r1[0],r1[1]); ctx.lineTo(r2[0],r2[1]);
    ctx.moveTo(t4[0],t4[1]); ctx.lineTo(r1[0],r1[1]); ctx.lineTo(t1[0],t1[1]);
    ctx.moveTo(t3[0],t3[1]); ctx.lineTo(r2[0],r2[1]); ctx.lineTo(t2[0],t2[1]); ctx.stroke();
    ctx.lineWidth=1.9*U;
    for(var ri2=1;ri2<5;ri2++){ /* krokwie */
      var rx2=cx-0.88+ri2*0.352;
      var ra=proj(rx2,cy+0.88,TW*0.60), rb=proj(rx2,cy,TW*1.02), rc2=proj(rx2,cy-0.88,TW*0.60);
      ctx.beginPath(); ctx.moveTo(ra[0],ra[1]); ctx.lineTo(rb[0],rb[1]); ctx.lineTo(rc2[0],rc2[1]); ctx.stroke();
    }
    if(pr>0.86){ /* połowa połaci już kryta strzechą/gontem */
      polyPts([t4,proj(cx,cy+0.88,TW*0.60),proj(cx,cy,TW*1.02),r1],'rgba(150,106,58,0.88)');
      for(var thi=0;thi<8;thi++){
        var th1=lerpPt(t4,proj(cx,cy+0.88,TW*0.60),thi/8), th2=lerpPt(r1,proj(cx,cy,TW*1.02),thi/8);
        ctx.strokeStyle='rgba(84,58,24,0.5)'; ctx.lineWidth=1.1;
        ctx.beginPath(); ctx.moveTo(th1[0],th1[1]); ctx.lineTo(th2[0],th2[1]); ctx.stroke();
      }
    }
  }
  /* żuraw budowlany z kołowrotem i kamieniem na linie */
  var cBase1=proj(cx+1.22,cy+0.72,0), cBase2=proj(cx+0.78,cy+1.22,0), cApex=proj(cx+1.0,cy+0.72,TW*1.06);
  ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=3*U;
  ctx.beginPath(); ctx.moveTo(cBase1[0],cBase1[1]); ctx.lineTo(cApex[0],cApex[1]); ctx.lineTo(cBase2[0],cBase2[1]); ctx.stroke();
  var lift=0.35+0.30*Math.sin(S.t*0.9+seed*12), sway=Math.sin(S.t*1.4+seed*7)*3.5*U;
  var hookY=cApex[1]+TW*lift;
  ctx.strokeStyle='#2c1a0e'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.moveTo(cApex[0],cApex[1]); ctx.lineTo(cApex[0]+sway,hookY); ctx.stroke();
  ctx.fillStyle='#c9bcd8'; ctx.fillRect(cApex[0]+sway-8*U,hookY,16*U,10*U);
  ctx.strokeStyle='rgba(70,54,90,0.8)'; ctx.lineWidth=1; ctx.strokeRect(cApex[0]+sway-8*U,hookY,16*U,10*U);
  var drum=proj(cx+1.06,cy+1.02,TW*0.16);
  ctx.fillStyle='#7a5230'; ctx.beginPath(); ctx.ellipse(drum[0],drum[1],8*U,5.4*U,0,0,7); ctx.fill();
  ctx.strokeStyle='#4a2c14'; ctx.lineWidth=1.6; ctx.stroke();
  /* materiały: stos kamieni, belki, koryto z zaprawą, snopki strzechy */
  stonePileAt(cx-1.12,cy+0.78,8,seed+1.3);
  crateAt(cx+1.08,cy-0.72,0,'#a99ab8'); barrelAt(cx-1.08,cy-0.78,'#7d5230');
  for(var bm=0;bm<3;bm++){
    var ba=proj(cx-1.22,cy-0.15+bm*0.17,TW*0.05+bm*2*U), bb=proj(cx-0.55,cy-0.42+bm*0.17,TW*0.05+bm*2*U);
    ctx.strokeStyle=bm%2?'#8a5f31':'#75502a'; ctx.lineWidth=4.4*U; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(ba[0],ba[1]); ctx.lineTo(bb[0],bb[1]); ctx.stroke();
    ctx.strokeStyle='rgba(232,196,150,0.6)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(ba[0],ba[1]-1.8*U); ctx.lineTo(bb[0],bb[1]-1.8*U); ctx.stroke();
  }
  var tr=proj(cx+0.72,cy+1.18,0);
  ctx.fillStyle='#6e5236'; ctx.beginPath();
  ctx.moveTo(tr[0]-13*U,tr[1]-5*U); ctx.lineTo(tr[0]+13*U,tr[1]-5*U);
  ctx.lineTo(tr[0]+9*U,tr[1]+3*U); ctx.lineTo(tr[0]-9*U,tr[1]+3*U); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#cfc4ae'; ctx.beginPath(); ctx.ellipse(tr[0],tr[1]-5*U,12.4*U,3.6*U,0,0,7); ctx.fill();
  for(var sn=0;sn<3;sn++){
    var snp=proj(cx-0.72+sn*0.30,cy+1.22,0);
    ctx.fillStyle=sn%2?'#c9a84e':'#b8944a';
    ctx.beginPath(); ctx.moveTo(snp[0]-6*U,snp[1]); ctx.lineTo(snp[0],snp[1]-15*U); ctx.lineTo(snp[0]+6*U,snp[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(110,80,32,0.7)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(snp[0]-3.4*U,snp[1]-6*U); ctx.lineTo(snp[0]+3.4*U,snp[1]-6*U); ctx.stroke();
  }
  var ctr=proj(cx,cy,0);
  ctx.fillStyle='rgba(20,10,5,0.78)'; ctx.fillRect(ctr[0]-19*U,ctr[1]+9*U,38*U,6*U);
  ctx.fillStyle='#e8ac5c'; ctx.fillRect(ctr[0]-19*U,ctr[1]+9*U,38*U*pr,6*U);
  var pz2=uiZ(), lab2=Math.round(pr*100)+'%';
  ctx.font='800 '+(11.5*pz2)+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
  var lw2=ctx.measureText(lab2).width+12*pz2, ly2=proj(cx,cy,TW*1.22)[1];
  ctx.fillStyle='rgba(20,10,5,0.82)';
  if(ctx.roundRect){ ctx.beginPath(); ctx.roundRect(ctr[0]-lw2/2,ly2-13*pz2,lw2,17*pz2,8*pz2); ctx.fill(); }
  else ctx.fillRect(ctr[0]-lw2/2,ly2-13*pz2,lw2,17*pz2);
  ctx.fillStyle='#ffd9a0';
  ctx.fillText(lab2,ctr[0],ly2);
}
/* Poza postaci z fizyki: faza kroku, prędkość, przechył, ładunek.
   Kontakt stopy (sin fazy = 0) = ciało najniżej i kolana ugięte;
   środek kroku = tułów najwyżej, nogi wyprostowane, cień jaśniejszy. */
var _pose={bob:0,sway:0,roll:0,air:0,move:0,gait:0,elevY:0,face:1,
  squash:1,legScale:1,legSkew:0,heading:null,widthK:0,filter:null};
function figurePose(u,liftScale){
  var U=TW/30;
  var gait=u.gait!=null?u.gait:(u.bob||0);
  var spd=u.speedCur||0;
  var move=u.animMove!=null?u.animMove:clamp(spd/1.3,0,1);
  var air=Math.abs(Math.sin(gait))*move;
  var load=cargoMass(u)-1;
  var land=u.landT>0?clamp(u.landT/0.18,0,1):0;
  var bob=air*(1.05+spd*0.52)*(liftScale||1)*U;
  bob+=(u.bobZ||0)*TW*0.55; /* ugięcie sprężyny ciężaru po kontakcie stopy */
  bob+=Math.sin(S.t*2.0+u.x*1.7+u.y)*(1-move)*0.38*U; /* oddech w spoczynku */
  var sway=Math.sin(gait)*(1.35+spd*0.50)*(1+load*0.55)*U*move;
  sway+=Math.sin(S.t*0.85+u.y*2.1)*(1-move)*0.55*U; /* przenoszenie ciężaru */
  sway+=(u.cargoSway||0)*3.2*U+(u.lean||0)*2.6*U; /* przechył skrętu przesuwa biodra */
  var roll=Math.sin(gait)*0.040*move*(1+load*0.8)
    +(u.lean||0)*0.24+(u.tilt||0)*(u.dir||1)*0.17;
  /* poza w reużywanym obiekcie: rysunek woła to dla każdego
     ludzika w każdej klatce, a wywołujący zużywa pozę od razu
     (dokłada heading/widthK/filter — resetowane tutaj, żeby
     błysk jednego ludzika nie przeszedł na następnego) */
  var P=_pose;
  P.bob=bob; P.sway=sway; P.roll=roll; P.air=air; P.move=move;
  P.gait=gait; P.elevY=(u.elev||0)*TW*0.14;
  P.face=u.face!=null?u.face:(u.dir||1);
  P.squash=1-(1-air)*0.034*move-land*0.060+air*0.018+(u.bobZ||0)*0.55
    +clamp(spd-1.6,0,1.4)*0.012*move; /* rozciągnięcie przy szybkim biegu */
  P.legScale=1+(air-0.45)*0.046*move-land*0.050-(u.bobZ||0)*0.35;
  P.legSkew=Math.sin(gait)*0.030*move+(u.lean||0)*0.05;
  P.heading=null; P.widthK=0; P.filter=null;
  return P;
}
function easeInOut(t){ return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2; }
/* Narzędzie pracy rysowane nad sprite'em w tej samej fazie cyklu,
   która wyzwala dźwięk i kurz: młotek z łukiem zamachu i błyskiem
   uderzenia, piła z posuwem i trocinami, motyka przy żaropyłu. */
function drawWorkTool(u,c,hh){
  var dir=u.dir||1, U=TW/30;
  var p=u.workPhase||0, kind=u.workKind||'hammer';
  var groundY=c[1]+TW*0.10;
  ctx.save();
  ctx.lineCap='round';
  if(kind==='hammer'||kind==='dig'){
    var swing;
    if(p<0.45) swing=-0.85+0.25*easeInOut(p/0.45);       /* zamach w tył */
    else if(p<0.62) swing=-0.60+1.55*Math.pow((p-0.45)/0.17,1.6); /* uderzenie */
    else swing=0.95-0.55*easeInOut((p-0.62)/0.38);       /* odbicie */
    var handX=c[0]+dir*TW*0.20, handY=groundY-TW*hh*0.52;
    var toolLen=TW*(kind==='dig'?0.46:0.40);
    var ang=(dir>0?0:Math.PI)+dir*(swing-0.55);
    var headX=handX+Math.cos(ang)*toolLen;
    var headY=handY+Math.sin(ang)*toolLen*0.82;
    /* łuk ruchu podczas szybkiego uderzenia */
    if(p>0.45&&p<0.66){
      ctx.strokeStyle='rgba(255,230,190,0.35)'; ctx.lineWidth=2.2*U;
      ctx.beginPath(); ctx.arc(handX,handY,toolLen,
        (dir>0?-1.15:Math.PI-0.40),(dir>0?0.40:Math.PI+1.15),dir<0); ctx.stroke();
    }
    ctx.strokeStyle='#6e4525'; ctx.lineWidth=3.0*U;
    ctx.beginPath(); ctx.moveTo(handX,handY); ctx.lineTo(headX,headY); ctx.stroke();
    ctx.save(); ctx.translate(headX,headY); ctx.rotate(ang+Math.PI/2);
    if(kind==='dig'){
      ctx.fillStyle='#8a8f96';
      ctx.beginPath(); ctx.moveTo(-7*U,-2*U); ctx.lineTo(7*U,-2*U);
      ctx.lineTo(2*U,6*U); ctx.lineTo(-2*U,6*U); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle='#9aa2ac'; ctx.fillRect(-7.5*U,-3.4*U,15*U,6.8*U);
      ctx.fillStyle='rgba(255,255,255,0.35)'; ctx.fillRect(-7.5*U,-3.4*U,15*U,2*U);
    }
    ctx.restore();
    if(u.workHitT>0){
      var hitA=clamp(u.workHitT/0.16,0,1);
      ctx.strokeStyle=kind==='dig'?'rgba(255,180,90,'+(0.85*hitA)+')':'rgba(255,236,200,'+(0.9*hitA)+')';
      ctx.lineWidth=2*U;
      for(var hi=0;hi<5;hi++){
        var ha=-Math.PI*0.85+hi*0.42;
        ctx.beginPath();
        ctx.moveTo(headX+Math.cos(ha)*4*U,headY+Math.sin(ha)*4*U);
        ctx.lineTo(headX+Math.cos(ha)*(9+hitA*5)*U,headY+Math.sin(ha)*(9+hitA*5)*U);
        ctx.stroke();
      }
    }
  } else if(kind==='saw'){
    var stroke=Math.sin(p*Math.PI*2);
    var sawX=c[0]+dir*TW*0.34+stroke*dir*TW*0.085;
    var sawY=groundY-TW*hh*0.30;
    /* deska na kozłach pod piłą */
    ctx.strokeStyle='#7a5230'; ctx.lineWidth=4.5*U;
    ctx.beginPath(); ctx.moveTo(c[0]+dir*TW*0.10,sawY+5*U);
    ctx.lineTo(c[0]+dir*TW*0.58,sawY+5*U); ctx.stroke();
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.4*U;
    ctx.beginPath();
    ctx.moveTo(c[0]+dir*TW*0.16,sawY+6*U); ctx.lineTo(c[0]+dir*TW*0.13,groundY);
    ctx.moveTo(c[0]+dir*TW*0.52,sawY+6*U); ctx.lineTo(c[0]+dir*TW*0.55,groundY);
    ctx.stroke();
    /* brzeszczot z zębami i uchwyt */
    ctx.save(); ctx.translate(sawX,sawY); ctx.scale(dir,1);
    ctx.fillStyle='#c9ccd2';
    ctx.beginPath(); ctx.moveTo(-TW*0.20,-4.5*U); ctx.lineTo(TW*0.20,-2.5*U);
    ctx.lineTo(TW*0.20,2.5*U);
    for(var ti=8;ti>=-8;ti--) ctx.lineTo(ti*TW*0.025,2.5*U+((ti%2)?2.2*U:0));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='#6e4525'; ctx.fillRect(-TW*0.27,-6*U,TW*0.075,12*U);
    ctx.restore();
  }
  ctx.restore();
}
var CARGO_BADGE_COL={water:'#35d8c6',food:'#9ed06a',stone:'#d8c8ec',
  grain:'#e8c96a',raw:'#c96a28',spice:'#ff8f2e'};
function drawUnit(u,isBuilder){
  var c=iso(u.x,u.y), U=TW/30;
  var spd=u.speedCur||0;
  var gait=u.gait!=null?u.gait:u.bob;
  var pose=figurePose(u,isBuilder?0.92:1);
  var bob=pose.bob;
  var leg=Math.sin(gait)*(1.7+spd*1.0)*U*pose.move;
  var leanX=(u.lean||0)*5.2*U+(u.tilt||0)*(u.dir||1)*7*U;
  var sprName=isBuilder?'builder':'porter';
  if(true){ /* malowana postać: własna twarz, fryzura, strój i sylwetka */
    if(u._figScale==null)
      u._figScale=0.94+hash((u.name||'x').length*3.1,(u.name||'x').charCodeAt(0)||7)*0.12;
    var scaleVar=u._figScale;
    var hh=(isBuilder?1.16:1.12)*scaleVar;
    drawGroundShadow(u,c,0.32,0.125,0.45);
    ctx.strokeStyle=isBuilder?'rgba(255,180,70,0.85)':'rgba(53,216,198,0.75)';
    ctx.lineWidth=Math.max(1.6,TW*0.045);
    ctx.beginPath(); ctx.ellipse(c[0],c[1]+TW*0.10,TW*0.30,TW*0.125,0,0,7); ctx.stroke();
    /* praca i noszenie zmieniają pozę tułowia, stopy zostają na ziemi */
    var dir=u.dir||1, wp=u.workPhase||0;
    if(isBuilder&&u.phase==='build'){
      if(u.workKind==='saw'){
        pose.roll+=dir*(0.10+Math.sin(wp*Math.PI*2)*0.045);
        pose.sway+=dir*Math.sin(wp*Math.PI*2)*TW*0.030;
        pose.squash*=0.985;
      } else if(wp<0.45){
        pose.roll-=dir*0.075*easeInOut(wp/0.45); /* zamach: ciężar w tył */
      } else if(wp<0.62){
        pose.roll+=dir*(-0.075+0.20*Math.pow((wp-0.45)/0.17,1.6));
      } else {
        pose.roll+=dir*0.125*(1-easeInOut((wp-0.62)/0.38));
        if(u.workHitT>0) pose.squash*=1-0.035*clamp(u.workHitT/0.16,0,1);
      }
    } else if(u.phase==='harvesting'){
      if(wp<0.45) pose.roll-=dir*0.05*easeInOut(wp/0.45);
      else if(wp<0.58) pose.roll+=dir*(-0.05+0.17*Math.pow((wp-0.45)/0.13,1.5));
      else pose.roll+=dir*0.12*(1-easeInOut((wp-0.58)/0.42));
      pose.squash*=0.975;
    }
    if(u.cargo){
      /* ładunek na ramieniu: tułów pochylony w przód i skompensowany
         w stronę przeciwną do skrzyni, krok krótszy i cięższy */
      pose.roll+=dir*0.045;
      pose.sway-=dir*TW*0.012;
    }
    if(u.liftT>0){
      var liftP=1-clamp(u.liftT/0.5,0,1);
      var bend=Math.sin(liftP*Math.PI);
      pose.roll+=dir*0.16*bend; pose.squash*=1-0.07*bend; pose.bob-=bend*2.2*U;
    }
    if(u.setDownT>0){
      var downP=1-clamp(u.setDownT/0.45,0,1);
      var bend2=Math.sin(downP*Math.PI);
      pose.roll+=dir*0.15*bend2; pose.squash*=1-0.06*bend2; pose.bob-=bend2*2.0*U;
    }
    var shownCargo=u.cargo||(u.setDownT>0?u.lastCargo:null);
    pose.heading=(u.facing!=null?u.facing:u.heading);
    if(u._figWidth==null)
      u._figWidth=0.92+hash((u.name||'x').charCodeAt(0)||7,(u.name||'x').length*5.3)*0.18;
    pose.widthK=u._figWidth;
    if(u.flash>0) pose.filter='brightness('+(1+0.6*clamp(u.flash,0,1)).toFixed(2)+')';
    var figureName=figureSpriteFor(u,sprName);
    if(spriteReady(figureName)){
      drawFigureSprite(figureName,u.x,u.y,hh,dir,pose.bob,pose.roll,1,pose);
      if(!isBuilder&&shownCargo) drawCargoSprite(u,c,hh,dir,pose,shownCargo);
    } else {
      drawFigure3D(u,isBuilder?'builder':'porter',hh,pose,isBuilder?null:shownCargo);
    }
    if((isBuilder&&u.phase==='build')||u.phase==='harvesting')
      drawWorkTool(u,c,hh);
    if(!isBuilder&&shownCargo){
      /* znak ładunku nad skrzynią; kołysze się z opóźnieniem za ciałem */
      var cargoCol=CARGO_BADGE_COL[shownCargo]||'#ff8f2e';
      var badgeA=u.cargo?1:clamp(u.setDownT/0.45,0,1);
      var bx2=c[0]-dir*TW*0.30+pose.sway+(u.cargoSway||0)*TW*0.07;
      var by2=c[1]-TW*hh-pose.bob-TW*0.06+Math.sin(gait-0.7)*1.6*U*pose.move;
      ctx.globalAlpha=badgeA;
      if(PERF_MOBILE){
        var badgeBox=TW*16/44;
        ctx.drawImage(cargoBadgeSprite(cargoCol),bx2-badgeBox/2,by2-badgeBox/2,badgeBox,badgeBox);
      } else {
        ctx.fillStyle='rgba(20,10,5,0.82)';
        ctx.beginPath(); ctx.arc(bx2,by2,TW*0.115,0,7); ctx.fill();
        ctx.fillStyle=cargoCol;
        ctx.beginPath(); ctx.arc(bx2,by2,TW*0.082,0,7); ctx.fill();
        ctx.fillStyle='rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(bx2-TW*0.03,by2-TW*0.03,TW*0.026,0,7); ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    if(u.phase==='flee'){
      ctx.fillStyle='#ff6250'; ctx.font='bold '+(13*U*uiZ())+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
      ctx.fillText('!',c[0],c[1]-TW*hh-bob-TW*0.10);
    } else if(!isBuilder&&u.phase==='idle'&&!u.job&&S.started&&!S.over){
      /* ikona potrzeby zamiast dymka myśli: kosz = czeka na robotę,
         kropla/bochenek = lenno bez wody/żywności (jak ikony budynków) */
      var needKey=(S.water<=0)?'water':((S.food<=0)?'food':'work');
      var qz=uiZ(), br2=Math.min(Math.max(9,10.5*(TW/44)),12*qz);
      var bx3=c[0]+TW*0.24, by3=c[1]-TW*hh-bob-TW*0.22+Math.sin(S.t*3+u.x*2)*TW*0.03;
      ctx.fillStyle='rgba(24,12,5,0.92)';
      ctx.beginPath(); ctx.arc(bx3,by3,br2,0,7); ctx.fill();
      ctx.strokeStyle=needKey==='work'?'#ffb446':'#ff6250'; ctx.lineWidth=1.8; ctx.stroke();
      drawIdleIcon(needKey,bx3,by3,br2);
    }
    return;
  }
  var female=['Anka','Celina','Ela','Gosia','Iga','Kasia','Marta','Ola','Róża','Tola'].indexOf(u.name)>=0;
  drawGroundShadow(u,c,0.29,0.13,0.45);
  c=[c[0]+leanX*0.35+pose.sway,c[1]+TW*0.10];
  /* nogi: biodra pracują z tułowiem, stopy trzymają ziemię */
  ctx.strokeStyle='#4a3421'; ctx.lineWidth=2.4*U; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(c[0]-1.5*U,c[1]-5*U-bob); ctx.lineTo(c[0]-2*U+leg,c[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c[0]+1.5*U,c[1]-5*U-bob); ctx.lineTo(c[0]+2*U-leg,c[1]); ctx.stroke();
  ctx.fillStyle='#2e1f12';
  ctx.fillRect(c[0]-3.6*U+leg,c[1]-1.7*U,3.6*U,1.8*U);
  ctx.fillRect(c[0]+0.6*U-leg,c[1]-1.7*U,3.6*U,1.8*U);
  ctx.strokeStyle='rgba(216,196,164,0.75)'; ctx.lineWidth=1.1*U;
  ctx.beginPath(); ctx.moveTo(c[0]-2.6*U+leg*0.7,c[1]-3.6*U); ctx.lineTo(c[0]-1.2*U+leg*0.7,c[1]-2.4*U);
  ctx.moveTo(c[0]+1.2*U-leg*0.7,c[1]-3.6*U); ctx.lineTo(c[0]+2.6*U-leg*0.7,c[1]-2.4*U); ctx.stroke();
  var robe=isBuilder?'#c05a2e':'#6e5a8c';
  if(!isBuilder&&u.cargo==='water') robe='#2a7a8c';
  if(!isBuilder&&u.cargo==='food') robe='#5d8a3e';
  if(!isBuilder&&(u.cargo==='raw'||u.cargo==='spice')) robe='#b06228';
  if(!isBuilder&&u.cargo==='stone') robe='#655876';
  if(!isBuilder&&u.cargo==='grain') robe='#8a7a3e';
  if(u.phase==='flee') robe='#a03a30';
  ctx.fillStyle=robe;
  ctx.beginPath();
  ctx.moveTo(c[0]-5.6*U,c[1]-3*U-bob); ctx.lineTo(c[0]-3.8*U,c[1]-13*U-bob);
  ctx.lineTo(c[0]+3.8*U,c[1]-13*U-bob); ctx.lineTo(c[0]+5.6*U,c[1]-3*U-bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(34,20,10,0.55)'; ctx.lineWidth=1.1*U; ctx.stroke();
  ctx.fillStyle='rgba(255,240,210,0.35)';
  ctx.fillRect(c[0]-3.8*U+leanX*0.4,c[1]-13*U-bob,2.6*U,10*U);
  if(female&&!isBuilder){
    /* spódnica i fartuch tragarzki */
    ctx.fillStyle=shade(robe,0.82);
    ctx.beginPath();
    ctx.moveTo(c[0]-4.2*U+leanX*0.3,c[1]-8*U-bob); ctx.lineTo(c[0]+4.2*U+leanX*0.3,c[1]-8*U-bob);
    ctx.lineTo(c[0]+6.4*U,c[1]-2.4*U-bob*0.5); ctx.lineTo(c[0]-6.4*U,c[1]-2.4*U-bob*0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(243,226,199,0.92)';
    ctx.beginPath();
    ctx.moveTo(c[0]-2.8*U+leanX*0.3,c[1]-9.5*U-bob); ctx.lineTo(c[0]+2.8*U+leanX*0.3,c[1]-9.5*U-bob);
    ctx.lineTo(c[0]+3.6*U,c[1]-3.4*U-bob*0.5); ctx.lineTo(c[0]-3.6*U,c[1]-3.4*U-bob*0.5);
    ctx.closePath(); ctx.fill();
  }
  /* pasek torby przez pierś i rękawy */
  ctx.strokeStyle='rgba(61,42,22,0.85)'; ctx.lineWidth=1.7*U;
  ctx.beginPath(); ctx.moveTo(c[0]-3.6*U+leanX*0.4,c[1]-12.6*U-bob);
  ctx.lineTo(c[0]+4.2*U+leanX*0.2,c[1]-6.2*U-bob); ctx.stroke();
  /* fałdy tuniki, obszycie i pas z sakiewką */
  ctx.strokeStyle='rgba(30,18,10,0.35)'; ctx.lineWidth=1*U;
  ctx.beginPath(); ctx.moveTo(c[0]-1.6*U,c[1]-12*U-bob); ctx.lineTo(c[0]-2.6*U,c[1]-3.6*U-bob);
  ctx.moveTo(c[0]+1.8*U,c[1]-12*U-bob); ctx.lineTo(c[0]+2.8*U,c[1]-3.6*U-bob); ctx.stroke();
  ctx.strokeStyle='rgba(232,196,150,0.8)'; ctx.lineWidth=1.3*U;
  ctx.beginPath(); ctx.moveTo(c[0]-5.3*U,c[1]-3.6*U-bob); ctx.lineTo(c[0]+5.3*U,c[1]-3.6*U-bob); ctx.stroke();
  ctx.fillStyle='#3d2a16'; ctx.fillRect(c[0]-4.4*U,c[1]-7.5*U-bob,8.8*U,1.8*U);
  ctx.fillStyle='#c9a84e'; ctx.fillRect(c[0]-1.1*U,c[1]-7.7*U-bob,2.2*U,2.2*U);
  ctx.fillStyle='#7a5230'; ctx.beginPath();
  ctx.ellipse(c[0]+4.6*U,c[1]-5.4*U-bob+Math.sin(u.bob)*0.8*U,2.1*U,2.6*U,0,0,7); ctx.fill();
  /* ręce */
  ctx.strokeStyle=shade(robe,0.85); ctx.lineWidth=2.2*U;
  var armSwing=Math.sin(gait)*2.6*U*pose.move;
  ctx.beginPath(); ctx.moveTo(c[0]-3.6*U,c[1]-11*U-bob); ctx.lineTo(c[0]-5.4*U,c[1]-6*U-bob+armSwing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c[0]+3.6*U,c[1]-11*U-bob); ctx.lineTo(c[0]+5.4*U,c[1]-6*U-bob-armSwing); ctx.stroke();
  /* głowa, twarz i nakrycie — wariant zależy od imienia postaci */
  var skinTones=['#eec39a','#d9a878','#c98f5f','#f0c8a8'];
  var skin=skinTones[Math.floor(hash((u.name||'x').length*3.7,(u.name||'x').charCodeAt(0)||7)*4)%4];
  ctx.fillStyle=skin; ctx.beginPath(); ctx.arc(c[0],c[1]-16*U-bob,4*U,0,7); ctx.fill();
  ctx.fillStyle='#2c1a0e';
  ctx.beginPath(); ctx.arc(c[0]+(u.dir||1)*1.5*U,c[1]-16.2*U-bob,0.65*U,0,7); ctx.fill();
  ctx.strokeStyle='rgba(120,72,40,0.8)'; ctx.lineWidth=0.9*U;
  ctx.beginPath(); ctx.arc(c[0]+(u.dir||1)*1.1*U,c[1]-14.2*U-bob,1.5*U,0.25,1.9); ctx.stroke();
  /* szalik lenna w kolorze ładunku + rękawice */
  ctx.fillStyle=shade(robe,1.25);
  ctx.beginPath(); ctx.ellipse(c[0],c[1]-12.6*U-bob,4.4*U,1.9*U,0,0,7); ctx.fill();
  ctx.fillStyle='#4a3421';
  ctx.beginPath(); ctx.arc(c[0]-5.4*U,c[1]-6*U-bob+armSwing,1.7*U,0,7); ctx.fill();
  ctx.beginPath(); ctx.arc(c[0]+5.4*U,c[1]-6*U-bob-armSwing,1.7*U,0,7); ctx.fill();
  if(female&&!isBuilder){
    ctx.fillStyle='#6e3a24';
    ctx.beginPath(); ctx.arc(c[0]-4.4*U+leanX*0.5,c[1]-19.4*U-bob,2.6*U,0,7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(c[0]+leanX*0.5,c[1]-18.2*U-bob,4.8*U,3*U,0,Math.PI,0); ctx.fill();
    ctx.fillStyle='#35d8c6'; ctx.fillRect(c[0]-4.8*U+leanX*0.5,c[1]-18.6*U-bob,9.6*U,1.5*U);
  } else {
    ctx.fillStyle=isBuilder?'#e8ac5c':'#f3e2c7';
    ctx.beginPath(); ctx.ellipse(c[0]+leanX*0.5,c[1]-18.6*U-bob,5.2*U,2.5*U,0,Math.PI,0); ctx.fill();
    ctx.fillRect(c[0]-5.2*U+leanX*0.5,c[1]-18.8*U-bob,10.4*U,1.5*U);
  }
  if(isBuilder){
    /* broda Tomasza i pas narzędziowy z młotkiem */
    ctx.fillStyle='#6e4525';
    ctx.beginPath(); ctx.ellipse(c[0]+(u.dir||1)*1.2*U,c[1]-13.4*U-bob,3.1*U,2.9*U,0,0,7); ctx.fill();
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=1.8*U;
    ctx.beginPath(); ctx.moveTo(c[0]-5*U,c[1]-6.4*U-bob); ctx.lineTo(c[0]-7.4*U,c[1]-2.8*U-bob); ctx.stroke();
    ctx.fillStyle='#8a8f96'; ctx.fillRect(c[0]-9*U,c[1]-4.6*U-bob,3.6*U,2.4*U);
  }
  /* kaptur opadający na plecy i cień twarzy */
  ctx.fillStyle=shade(robe,0.78);
  ctx.beginPath(); ctx.moveTo(c[0]-(u.dir||1)*3.4*U,c[1]-17*U-bob);
  ctx.lineTo(c[0]-(u.dir||1)*6.2*U,c[1]-10*U-bob+Math.sin(u.bob)*1.1*U);
  ctx.lineTo(c[0]-(u.dir||1)*2.6*U,c[1]-11.5*U-bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(120,72,40,0.55)';
  ctx.beginPath(); ctx.arc(c[0]+(u.dir||1)*1.7*U,c[1]-15.6*U-bob,1.15*U,0,7); ctx.fill();
  /* ładunek nad głową — czytelny z daleka */
  if(!isBuilder&&u.cargo){
    var swayC=Math.sin(gait-0.7)*(0.8+spd*0.55)*U*pose.move+(u.cargoSway||0)*5*U;
    var lx=c[0]+(u.dir||1)*6.5*U+swayC, ly=c[1]-19*U-bob+Math.abs(Math.cos(u.bob))*0.9*U;
    if(u.cargo==='water'){ ctx.fillStyle='#1d8f84'; ctx.fillRect(lx-3.5*U,ly-4*U,7*U,8.5*U); ctx.fillStyle='#35d8c6'; ctx.fillRect(lx-3.5*U,ly-4*U,7*U,2.6*U); }
    else if(u.cargo==='food'){ ctx.fillStyle='#6da344'; ctx.fillRect(lx-4*U,ly-3.5*U,8*U,7.5*U); ctx.fillStyle='#9ed06a'; ctx.fillRect(lx-4*U,ly-3.5*U,8*U,2.6*U); }
    else if(u.cargo==='stone'){ ctx.fillStyle='#a99ab8'; ctx.fillRect(lx-4*U,ly-3.5*U,8*U,7*U); ctx.fillStyle='#d8c8ec'; ctx.fillRect(lx-4*U,ly-3.5*U,8*U,2.6*U); }
    else if(u.cargo==='grain'){ ctx.fillStyle='#c9a84e'; ctx.beginPath(); ctx.ellipse(lx,ly,4*U,5.4*U,0,0,7); ctx.fill(); ctx.fillStyle='#e8c96a'; ctx.beginPath(); ctx.ellipse(lx-1*U,ly-2*U,2*U,2.6*U,0,0,7); ctx.fill(); }
    else if(u.cargo==='raw'){ ctx.fillStyle='#c96a28'; ctx.beginPath(); ctx.ellipse(lx,ly,4.8*U,5.6*U,0,0,7); ctx.fill(); ctx.fillStyle='#ff8f2e'; ctx.beginPath(); ctx.ellipse(lx-1*U,ly-2*U,2.4*U,2.8*U,0,0,7); ctx.fill(); }
    else { ctx.fillStyle='#ff8f2e'; ctx.fillRect(lx-4*U,ly-4*U,8*U,8*U); ctx.fillStyle='#ffc46b'; ctx.fillRect(lx-4*U,ly-4*U,8*U,2.8*U); }
    ctx.strokeStyle='rgba(45,24,10,0.6)'; ctx.lineWidth=1; ctx.strokeRect(lx-4*U,ly-4*U,8*U,8*U);
  }
  if(isBuilder&&u.phase==='build'){
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.2*U;
    var sw=Math.sin(u.bob*1.4)*5*U;
    ctx.beginPath(); ctx.moveTo(c[0]+4*U,c[1]-11*U-bob); ctx.lineTo(c[0]+10*U,c[1]-16*U-bob+sw); ctx.stroke();
    ctx.fillStyle='#8a8f96'; ctx.fillRect(c[0]+8*U,c[1]-18*U-bob+sw,5*U,3.4*U);
  }
  if(u.phase==='harvesting'){
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2*U;
    var dig=Math.sin(u.bob*1.6)*4*U;
    ctx.beginPath(); ctx.moveTo(c[0]+4*U,c[1]-10*U); ctx.lineTo(c[0]+9*U,c[1]-3*U+dig); ctx.stroke();
  }
}
var SOLDIER_PALETTE={
  hero:{cloak:'#7a3b2e',armor:'#e8dcc4',tabard:'#1d8f84',shield:'#e8ac5c',plume:'#ffd9a0'},
  knight:{cloak:'#7a3b2e',armor:'#c9ccd2',tabard:'#1d8f84',shield:'#35d8c6',plume:'#c05a2e'},
  spearman:{cloak:'#5d4a2e',armor:'#a8845a',tabard:'#8a3b30',shield:'#c9a84e',plume:'#e8ac5c'},
  archer:{cloak:'#1d5f4a',armor:'#2a6e5e',tabard:'#14524a',shield:'#35d8c6',plume:'#35d8c6'}
};
function drawSoldier(s){
  var c=iso(s.x,s.y), U=TW/30;
  var gaitS=s.gait!=null?s.gait:s.bob;
  var pose=figurePose(s,0.88);
  var bob=pose.bob;
  var leg=Math.sin(gaitS)*(2.6+(s.speedCur||0)*0.75)*U*pose.move;
  c=[c[0]+(s.tilt||0)*(s.dir||1)*5*U,c[1]];
  var dir=s.dir||1, type=s.type||'knight';
  var palette=SOLDIER_PALETTE[type]||SOLDIER_PALETTE.knight;
  if(true){ /* żołnierz 3D: hełm, tabard, tarcza i broń w rzucie świata */
    /* malowany żołnierz; w walce wypada do przodu z każdym ciosem */
    if(s.hero) ringAt(s.x,s.y,1.15+0.08*Math.sin(S.t*4),'rgba(255,217,160,0.9)',2.6);
    drawGroundShadow(s,c,0.34,0.13,0.47);
    ctx.strokeStyle=s.hero?'rgba(255,217,160,0.95)':'rgba(130,226,141,0.85)';
    ctx.lineWidth=Math.max(1.8,TW*0.05);
    ctx.beginPath(); ctx.ellipse(c[0],c[1]+TW*0.10,TW*0.32,TW*0.135,0,0,7); ctx.stroke();
    /* wypad dokładnie z ciosem/strzałem, nie z zegarem rysunku */
    var atkP=s.attackT>0?1-clamp(s.attackT/0.34,0,1):1;
    var atkCurve=s.attackT>0?Math.sin(atkP*Math.PI):0;
    var lunge=(type==='archer'?-0.35:1)*atkCurve*TW*0.085*dir;
    pose.roll+=dir*atkCurve*(type==='archer'?-0.05:0.11);
    pose.sway+=lunge;
    if(s.state==='fight'&&!s.attackT) pose.squash*=0.985; /* gotowość bojowa */
    var sH=type==='hero'?1.42:(type==='knight'?1.22:1.18);
    pose.heading=(s.facing!=null?s.facing:s.heading);
    if(s._figWidth==null)
      s._figWidth=0.94+hash((s.name||'x').charCodeAt(0)||7,(s.name||'x').length*4.1)*0.14;
    pose.widthK=s._figWidth;
    if(s.flash>0) pose.filter='brightness('+(1+0.6*clamp(s.flash,0,1)).toFixed(2)+')';
    else if(s.hero) pose.filter='brightness(1.10) saturate(1.08)';
    var soldierSprite=figureSpriteFor(s,type);
    if(spriteReady(soldierSprite))
      drawFigureSprite(soldierSprite,s.x,s.y,sH,dir,pose.bob,pose.roll,1,pose);
    else
      drawFigure3D(s,type,sH,pose,null);
    if(s.hero){ ctx.fillStyle='#ffd9a0'; ctx.font='bold '+(15*U*uiZ())+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center'; ctx.fillText('★'+s.level,c[0],c[1]-TW*sH-bob-TW*0.34); }
    if(soldierInCover(s)){ ctx.fillStyle='rgba(130,226,141,0.95)'; ctx.font='bold '+(11*U*uiZ())+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center'; ctx.fillText('🛡',c[0]+TW*0.34,c[1]-TW*sH*0.72-bob); }
    if(s.flash>0){
      ctx.strokeStyle='rgba(255,98,80,'+clamp(s.flash*3,0,0.9)+')'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.ellipse(c[0],c[1]-TW*sH*0.48,TW*0.34,TW*sH*0.52,0,0,7); ctx.stroke();
    }
    if(s.kills>=2){
      ctx.strokeStyle=s.kills>=4?'#ffd9a0':'#e8ecf2'; ctx.lineWidth=1.9*U; ctx.lineCap='round';
      var ranks2=s.kills>=4?2:1;
      for(var ri2=0;ri2<ranks2;ri2++){
        var ry2=c[1]-TW*sH-bob-TW*0.10-ri2*TW*0.10;
        ctx.beginPath(); ctx.moveTo(c[0]-TW*0.11,ry2); ctx.lineTo(c[0],ry2-TW*0.085); ctx.lineTo(c[0]+TW*0.11,ry2); ctx.stroke();
      }
    }
    if(s.hp<s.maxhp||S.selSoldiers.indexOf(s)>=0){
      var bw2=TW*0.62, byy=c[1]-TW*sH-bob-TW*0.30;
      ctx.fillStyle='rgba(20,10,5,0.78)'; ctx.fillRect(c[0]-bw2/2,byy,bw2,TW*0.09);
      ctx.fillStyle=s.hp/s.maxhp>0.35?'#82e28d':'#ff6250';
      ctx.fillRect(c[0]-bw2/2,byy,bw2*clamp(s.hp/s.maxhp,0,1),TW*0.09);
    }
    return;
  }
  ctx.fillStyle='rgba(58,30,10,0.36)';
  ctx.beginPath(); ctx.ellipse(c[0]+2.5*U,c[1]+2*U,9*U,3.8*U,0,0,7); ctx.fill();
  /* nogi: nagolenice rycerza, owijacze włócznika, lekkie buty łucznika */
  ctx.strokeStyle=type==='knight'?'#5a6068':(type==='spearman'?'#6e5236':'#3d4a3a');
  ctx.lineWidth=2.8*U; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(c[0]-1.8*U,c[1]-5.5*U-bob); ctx.lineTo(c[0]-2.4*U+leg,c[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c[0]+1.8*U,c[1]-5.5*U-bob); ctx.lineTo(c[0]+2.4*U-leg,c[1]); ctx.stroke();
  ctx.fillStyle='#2e1f12';
  ctx.fillRect(c[0]-4.2*U+leg,c[1]-1.8*U,4*U,1.9*U);
  ctx.fillRect(c[0]+0.6*U-leg,c[1]-1.8*U,4*U,1.9*U);
  if(type!=='knight'){
    ctx.strokeStyle='rgba(216,196,164,0.8)'; ctx.lineWidth=1.1*U;
    ctx.beginPath(); ctx.moveTo(c[0]-3.2*U+leg*0.7,c[1]-3.8*U); ctx.lineTo(c[0]-1.4*U+leg*0.7,c[1]-2.4*U);
    ctx.moveTo(c[0]+1.4*U-leg*0.7,c[1]-3.8*U); ctx.lineTo(c[0]+3.2*U-leg*0.7,c[1]-2.4*U); ctx.stroke();
  }
  /* płaszcz z falowaniem */
  ctx.fillStyle=s.flash>0?'#ff9a80':palette.cloak;
  var flutter=Math.sin(S.t*6+gaitS)*(0.8+1.4*pose.move)*U;
  ctx.beginPath();
  ctx.moveTo(c[0]-dir*4*U,c[1]-14*U-bob);
  ctx.quadraticCurveTo(c[0]-dir*(9*U+flutter),c[1]-7*U-bob,c[0]-dir*7*U,c[1]-1.5*U-bob*0.4);
  ctx.lineTo(c[0]-dir*2*U,c[1]-3*U-bob); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(255,220,170,0.35)'; ctx.lineWidth=1.1*U;
  ctx.beginPath(); ctx.moveTo(c[0]-dir*4*U,c[1]-13*U-bob);
  ctx.quadraticCurveTo(c[0]-dir*(8*U+flutter),c[1]-7*U-bob,c[0]-dir*6.4*U,c[1]-2.4*U); ctx.stroke();
  /* tułów: zbroja / kaftan z tabardem i godłem kropli */
  ctx.fillStyle=s.flash>0?'#ffb59d':palette.armor;
  ctx.beginPath();
  ctx.moveTo(c[0]-5*U,c[1]-4*U-bob); ctx.lineTo(c[0]-4.2*U,c[1]-14*U-bob);
  ctx.lineTo(c[0]+4.2*U,c[1]-14*U-bob); ctx.lineTo(c[0]+5*U,c[1]-4*U-bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(70,76,86,0.8)'; ctx.lineWidth=1.1; ctx.stroke();
  if(type==='knight'){
    ctx.strokeStyle='rgba(90,96,104,0.75)';
    [-11.5,-9,-6.5].forEach(function(yy){
      ctx.beginPath(); ctx.moveTo(c[0]-4.4*U,c[1]+yy*U-bob); ctx.lineTo(c[0]+4.4*U,c[1]+yy*U-bob); ctx.stroke();
    });
    /* naramienniki */
    ctx.fillStyle='#aeb6c0';
    ctx.beginPath(); ctx.ellipse(c[0]-4.6*U,c[1]-13.4*U-bob,2.6*U,2*U,0,0,7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(c[0]+4.6*U,c[1]-13.4*U-bob,2.6*U,2*U,0,0,7); ctx.fill();
  }
  ctx.fillStyle=palette.tabard;
  ctx.beginPath();
  ctx.moveTo(c[0]-2.6*U,c[1]-14*U-bob); ctx.lineTo(c[0]+2.6*U,c[1]-14*U-bob);
  ctx.lineTo(c[0]+2.2*U,c[1]-4.5*U-bob); ctx.lineTo(c[0],c[1]-2.6*U-bob); ctx.lineTo(c[0]-2.2*U,c[1]-4.5*U-bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ffd9a0';
  ctx.beginPath(); ctx.moveTo(c[0],c[1]-12.4*U-bob);
  ctx.quadraticCurveTo(c[0]+1.9*U,c[1]-9.6*U-bob,c[0],c[1]-7.8*U-bob);
  ctx.quadraticCurveTo(c[0]-1.9*U,c[1]-9.6*U-bob,c[0],c[1]-12.4*U-bob); ctx.fill();
  /* pas i sakiewka */
  ctx.fillStyle='#3d2a16'; ctx.fillRect(c[0]-4.6*U,c[1]-6.4*U-bob,9.2*U,1.8*U);
  ctx.fillStyle='#c9a84e'; ctx.fillRect(c[0]-1.1*U,c[1]-6.6*U-bob,2.2*U,2.2*U);
  var thrust=s.state==='fight'?Math.max(0,Math.sin(S.t*7+s.x))*4.5*U:0;
  if(type==='archer'){
    /* kołczan na plecach, łuk w ręku, cięciwa naciągana w walce */
    ctx.fillStyle='#6e4525';
    ctx.save(); ctx.translate(c[0]-dir*5.4*U,c[1]-11*U-bob); ctx.rotate(dir*0.5);
    ctx.fillRect(-2*U,-6*U,4*U,11*U); ctx.restore();
    ctx.strokeStyle='#e8dcc4'; ctx.lineWidth=1.3*U;
    for(var ai=0;ai<3;ai++){
      ctx.beginPath(); ctx.moveTo(c[0]-dir*(6.6-ai*1.4)*U,c[1]-17*U-bob);
      ctx.lineTo(c[0]-dir*(5.4-ai*1.4)*U,c[1]-12*U-bob); ctx.stroke();
    }
    var bx=c[0]+dir*6.4*U, by=c[1]-10.5*U-bob;
    ctx.strokeStyle='#8a5f31'; ctx.lineWidth=2.2*U;
    ctx.beginPath(); ctx.arc(bx-dir*3*U,by,8.6*U,dir>0?-1.15:Math.PI-1.15,dir>0?1.15:Math.PI+1.15,dir<0); ctx.stroke();
    var pull=s.state==='fight'?Math.max(0,Math.sin(S.t*4.2+s.x))*3.4*U:0;
    ctx.strokeStyle='rgba(243,226,199,0.9)'; ctx.lineWidth=1.1*U;
    ctx.beginPath();
    ctx.moveTo(bx+dir*4.6*U,by-7.8*U); ctx.lineTo(bx-dir*pull,by); ctx.lineTo(bx+dir*4.6*U,by+7.8*U); ctx.stroke();
    if(s.state==='fight'){
      ctx.strokeStyle='#eef2f8'; ctx.lineWidth=1.6*U;
      ctx.beginPath(); ctx.moveTo(bx-dir*pull,by); ctx.lineTo(bx+dir*8*U,by); ctx.stroke();
    }
    /* kaptur łucznika i twarz */
    ctx.fillStyle='#eec39a'; ctx.beginPath(); ctx.arc(c[0],c[1]-16.6*U-bob,4*U,0,7); ctx.fill();
    ctx.fillStyle='#2c1a0e'; ctx.beginPath(); ctx.arc(c[0]+dir*1.6*U,c[1]-16.8*U-bob,0.7*U,0,7); ctx.fill();
    ctx.fillStyle='#1d5f4a';
    ctx.beginPath(); ctx.arc(c[0],c[1]-17.4*U-bob,5*U,Math.PI*0.95,Math.PI*2.05); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(c[0]-dir*4.6*U,c[1]-18*U-bob);
    ctx.lineTo(c[0]-dir*7*U,c[1]-11*U-bob+flutter); ctx.lineTo(c[0]-dir*2.6*U,c[1]-12.4*U-bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#35d8c6'; ctx.lineWidth=1.4*U;
    ctx.beginPath(); ctx.arc(c[0],c[1]-17.4*U-bob,5*U,Math.PI*1.05,Math.PI*1.95); ctx.stroke();
  } else {
    /* tarcza: herbowa rycerza, okrągła włócznika */
    var shx=c[0]-dir*6.4*U, shy=c[1]-9*U-bob;
    ctx.fillStyle=palette.shield;
    if(type==='knight'){
      ctx.beginPath(); ctx.moveTo(shx-4.4*U,shy-5.5*U); ctx.lineTo(shx+4.4*U,shy-5.5*U);
      ctx.lineTo(shx+3.6*U,shy+3.5*U); ctx.lineTo(shx,shy+7*U); ctx.lineTo(shx-3.6*U,shy+3.5*U);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(shx,shy,5.6*U,0,7); ctx.fill();
      ctx.fillStyle='#8a5f31'; ctx.beginPath(); ctx.arc(shx,shy,2*U,0,7); ctx.fill();
    }
    ctx.strokeStyle='#e8ac5c'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.strokeStyle='#7a3b2e'; ctx.lineWidth=2*U;
    ctx.beginPath(); ctx.moveTo(shx,shy-5.5*U); ctx.lineTo(shx,shy+5.5*U);
    ctx.moveTo(shx-3.8*U,shy-1*U); ctx.lineTo(shx+3.8*U,shy-1*U); ctx.stroke();
    if(type==='knight'){
      /* miecz: zamach w walce, opuszczony w marszu */
      var swing=s.state==='fight'?Math.sin(S.t*7+s.x)*0.9:0.25;
      var hx2=c[0]+dir*5*U, hy2=c[1]-10*U-bob;
      var ex2=hx2+dir*Math.cos(swing)*11*U, ey2=hy2-Math.sin(swing)*11*U-4*U;
      ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.4*U;
      ctx.beginPath(); ctx.moveTo(hx2-dir*2.4*U,hy2+2.4*U); ctx.lineTo(hx2,hy2); ctx.stroke();
      ctx.strokeStyle='#eef2f8'; ctx.lineWidth=2.6*U;
      ctx.beginPath(); ctx.moveTo(hx2,hy2); ctx.lineTo(ex2,ey2); ctx.stroke();
      ctx.strokeStyle='#c9a84e'; ctx.lineWidth=2*U;
      ctx.beginPath(); ctx.moveTo(hx2-dir*1.6*U,hy2-2.6*U); ctx.lineTo(hx2+dir*1.6*U,hy2+2.6*U); ctx.stroke();
      /* hełm z pióropuszem i wizjerem */
      ctx.fillStyle='#e8ecf2'; ctx.beginPath(); ctx.arc(c[0],c[1]-17.2*U-bob,4.3*U,0,7); ctx.fill();
      ctx.fillStyle='#9aa2ac'; ctx.fillRect(c[0]-4.3*U,c[1]-17.6*U-bob,8.6*U,2*U);
      ctx.fillStyle='#2a2e36'; ctx.fillRect(c[0]-2.6*U,c[1]-16.8*U-bob,5.2*U,1.3*U);
      ctx.fillRect(c[0]-0.7*U,c[1]-18.6*U-bob,1.4*U,4.6*U);
      ctx.fillStyle=palette.plume;
      ctx.beginPath(); ctx.ellipse(c[0]-dir*1*U,c[1]-21.4*U-bob,2.2*U,4.6*U,dir*0.5,0,7); ctx.fill();
    } else {
      /* długa włócznia z proporcem */
      var hx=c[0]+dir*5*U, hy=c[1]-10*U-bob;
      ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.2*U;
      ctx.beginPath(); ctx.moveTo(hx-dir*2*U,hy+8*U); ctx.lineTo(hx+dir*(5*U+thrust),hy-15*U-thrust*0.5); ctx.stroke();
      ctx.fillStyle='#eef2f8';
      var txp=hx+dir*(5*U+thrust), typ=hy-15*U-thrust*0.5;
      ctx.beginPath(); ctx.moveTo(txp+dir*1.6*U,typ-5*U); ctx.lineTo(txp+dir*3.2*U,typ+0.6*U); ctx.lineTo(txp-dir*0.6*U,typ+0.8*U); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#35d8c6';
      var wv=Math.sin(S.t*7+s.x)*1.6*U;
      ctx.beginPath(); ctx.moveTo(txp,typ+3*U); ctx.lineTo(txp-dir*7*U,typ+5.4*U+wv); ctx.lineTo(txp,typ+8*U); ctx.closePath(); ctx.fill();
      /* czapka futrzana i broda włócznika */
      ctx.fillStyle='#d9a878'; ctx.beginPath(); ctx.arc(c[0],c[1]-16.6*U-bob,4*U,0,7); ctx.fill();
      ctx.fillStyle='#4a2c14';
      ctx.beginPath(); ctx.ellipse(c[0]+dir*0.8*U,c[1]-13.8*U-bob,3*U,2.6*U,0,0,7); ctx.fill();
      ctx.fillStyle='#2c1a0e'; ctx.beginPath(); ctx.arc(c[0]+dir*1.6*U,c[1]-16.8*U-bob,0.7*U,0,7); ctx.fill();
      ctx.fillStyle='#6e5236';
      ctx.beginPath(); ctx.ellipse(c[0],c[1]-19.4*U-bob,5*U,2.8*U,0,Math.PI,0); ctx.fill();
      ctx.fillRect(c[0]-5*U,c[1]-19.6*U-bob,10*U,2.2*U);
    }
  }
  /* ranga: chevrony weterana/czempiona */
  if(s.kills>=2){
    ctx.strokeStyle=s.kills>=4?'#ffd9a0':'#c9ccd2'; ctx.lineWidth=1.8*U;
    var ranks=s.kills>=4?2:1;
    for(var ri=0;ri<ranks;ri++){
      var ry=c[1]-24.5*U-bob-ri*3*U;
      ctx.beginPath(); ctx.moveTo(c[0]-3.4*U,ry); ctx.lineTo(c[0],ry-2.6*U); ctx.lineTo(c[0]+3.4*U,ry); ctx.stroke();
    }
  }
  if(s.hp<s.maxhp||S.selSoldiers.indexOf(s)>=0){
    ctx.fillStyle='rgba(20,10,5,0.75)'; ctx.fillRect(c[0]-10*U,c[1]-27*U-bob,20*U,3.8*U);
    ctx.fillStyle=s.hp/s.maxhp>0.35?'#82e28d':'#ff6250';
    ctx.fillRect(c[0]-10*U,c[1]-27*U-bob,20*U*clamp(s.hp/s.maxhp,0,1),3.8*U);
  }
}
function drawRaider(r){
  var c=iso(r.x,r.y), U=TW/30;
  var pose=figurePose(r,1.05);
  var bob=pose.bob;
  if(true){ /* malowany banita: kaptur, zasłona i worek łupu */
    drawGroundShadow(r,c,0.32,0.12,0.45);
    var rDir=r.dir||-1;
    if(r.loot) pose.roll+=rDir*0.05; /* worek łupu ciągnie sylwetkę */
    pose.heading=(r.facing!=null?r.facing:r.heading);
    pose.widthK=0.94+hash(Math.round((r.y||0)*7),Math.round(((r.bob||0)%6.28)*31))*0.14;
    if(r.flash>0) pose.filter='brightness('+(1+0.6*clamp(r.flash,0,1)).toFixed(2)+')';
    var raiderSprite=figureSpriteFor(r,'raider');
    if(spriteReady(raiderSprite))
      drawFigureSprite(raiderSprite,r.x,r.y,1.14,rDir,pose.bob,pose.roll,1,pose);
    else
      drawFigure3D(r,'raider',1.0,pose,null);
    if(r.flash>0){
      ctx.strokeStyle='rgba(255,98,80,'+clamp(r.flash*3,0,0.9)+')'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.ellipse(c[0],c[1]-TW*0.48,TW*0.34,TW*0.52,0,0,7); ctx.stroke();
    }
    if(r.loot){
      ctx.fillStyle='#ffb446'; ctx.font='bold '+(14*U*uiZ())+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
      ctx.fillText('!',c[0],c[1]-TW*1.12-bob);
    }
    /* trójkąt wroga: kształt, nie tylko kolor (czytelność daltonistów) */
    var ty2=c[1]-TW*1.42-bob+Math.sin(S.t*5+r.x)*TW*0.03;
    ctx.fillStyle='#ff6250'; ctx.strokeStyle='rgba(60,20,10,0.85)'; ctx.lineWidth=1.4;
    ctx.beginPath(); ctx.moveTo(c[0]-TW*0.13,ty2); ctx.lineTo(c[0]+TW*0.13,ty2); ctx.lineTo(c[0],ty2+TW*0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
    var rbw=TW*0.58;
    ctx.fillStyle='rgba(20,10,5,0.78)'; ctx.fillRect(c[0]-rbw/2,c[1]-TW*1.24-bob,rbw,TW*0.085);
    ctx.fillStyle='#ff6250';
    ctx.fillRect(c[0]-rbw/2,c[1]-TW*1.24-bob,rbw*clamp(r.hp/(r.maxhp||3),0,1),TW*0.085);
    return;
  }
  ctx.fillStyle='rgba(58,30,10,0.34)';
  ctx.beginPath(); ctx.ellipse(c[0]+2*U,c[1]+2*U,8*U,3.6*U,0,0,7); ctx.fill();
  ctx.strokeStyle='#33241a'; ctx.lineWidth=2.4*U; ctx.lineCap='round';
  var leg=Math.sin(r.gait!=null?r.gait:r.bob)*3.6*U;
  ctx.beginPath(); ctx.moveTo(c[0]-1.5*U,c[1]-5*U-bob); ctx.lineTo(c[0]-2*U+leg,c[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c[0]+1.5*U,c[1]-5*U-bob); ctx.lineTo(c[0]+2*U-leg,c[1]); ctx.stroke();
  ctx.fillStyle=r.flash>0?'#ff8a70':'#6e2f28';
  ctx.beginPath();
  ctx.moveTo(c[0]-5.8*U,c[1]-3*U-bob); ctx.lineTo(c[0]-4*U,c[1]-13.5*U-bob);
  ctx.lineTo(c[0]+4*U,c[1]-13.5*U-bob); ctx.lineTo(c[0]+5.8*U,c[1]-3*U-bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='#3d1c16'; ctx.fillRect(c[0]-4.6*U,c[1]-7.5*U-bob,9.2*U,2*U);
  ctx.fillStyle='#b97f52'; ctx.beginPath(); ctx.arc(c[0],c[1]-16.4*U-bob,4*U,0,7); ctx.fill();
  ctx.fillStyle='#40241c';
  ctx.beginPath(); ctx.ellipse(c[0],c[1]-18.4*U-bob,5.4*U,3.4*U,0,Math.PI,0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(c[0]-5*U,c[1]-18*U-bob); ctx.lineTo(c[0]-7.4*U,c[1]-10*U-bob);
  ctx.lineTo(c[0]-3*U,c[1]-11.6*U-bob); ctx.closePath(); ctx.fill();
  ctx.fillRect(c[0]-4.4*U,c[1]-15.6*U-bob,8.8*U,3.4*U);   /* zasłona twarzy */
  ctx.fillStyle='#ffb446';
  ctx.beginPath(); ctx.arc(c[0]-1.8*U,c[1]-16.8*U-bob,0.75*U,0,7); ctx.fill();
  ctx.beginPath(); ctx.arc(c[0]+1.8*U,c[1]-16.8*U-bob,0.75*U,0,7); ctx.fill();
  /* pas z nożem i sakwą */
  ctx.fillStyle='#7a5230'; ctx.beginPath();
  ctx.ellipse(c[0]-4.8*U,c[1]-5.2*U-bob,2.2*U,2.8*U,0,0,7); ctx.fill();
  var stab=r.state==='approach'?Math.sin(S.t*8+r.bob)*2.4*U:0;
  ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=2.2*U;
  ctx.beginPath(); ctx.moveTo(c[0]+4.6*U,c[1]-8.6*U-bob); ctx.lineTo(c[0]+7*U,c[1]-10.6*U-bob+stab*0.4); ctx.stroke();
  ctx.strokeStyle='#eef2f8'; ctx.lineWidth=2*U;
  ctx.beginPath(); ctx.moveTo(c[0]+7*U,c[1]-10.6*U-bob+stab*0.4); ctx.lineTo(c[0]+10.6*U,c[1]-13.4*U-bob+stab); ctx.stroke();
  if(r.loot){
    var lx=c[0]-7*U, ly=c[1]-16*U-bob;
    ctx.fillStyle=r.loot==='spice'?'#ff8f2e':(r.loot==='food'?'#6da344':'#1d8f84');
    ctx.beginPath(); ctx.ellipse(lx,ly,4.6*U,5.4*U,0,0,7); ctx.fill();
    ctx.fillStyle='#fff3df'; ctx.font='bold '+(10*U*uiZ())+'px "Alegreya Sans",sans-serif'; ctx.textAlign='center';
    ctx.fillText('!',lx,ly-8*U);
  }
  /* pasek zdrowia */
  ctx.fillStyle='rgba(20,10,5,0.75)'; ctx.fillRect(c[0]-9*U,c[1]-25*U-bob,18*U,3.6*U);
  ctx.fillStyle='#ff6250'; ctx.fillRect(c[0]-9*U,c[1]-25*U-bob,18*U*clamp(r.hp/(r.maxhp||3),0,1),3.6*U);
}
function drawWorm(){
  var w=S.worm; if(w.state==='sleep') return;
  var U=TW/44, stir=w.state==='stir';
  for(var i=w.trail.length-1;i>=0;i-=3){
    var p=w.trail[i];
    /* ślad ciała faluje w bok jak u prawdziwego robaka: segmenty
       przesuwają się sinusoidalnie prostopadle do toru */
    var pNext=w.trail[Math.max(0,i-3)]||p;
    var tdx=pNext[0]-p[0], tdy=pNext[1]-p[1], tl=Math.sqrt(tdx*tdx+tdy*tdy)||1;
    var und=Math.sin(S.t*5.2-i*0.55)*0.10*(1-i/Math.max(1,w.trail.length));
    var c=iso(p[0]+(-tdy/tl)*und,p[1]+(tdx/tl)*und);
    var r=(13*(1-i/Math.max(1,w.trail.length))+3)*U*(stir?0.75:1)*depthK(p[0],p[1]);
    ctx.fillStyle='rgba(150,124,150,'+(stir?0.4:0.55)+')';
    ctx.beginPath(); ctx.ellipse(c[0],c[1],r*1.5,r*0.62,0,0,7); ctx.fill();
  }
  if(stir) return;   /* tylko kopiec — ryjowiec jeszcze pod popiołem */
  if(spriteReady('worm')){
    /* gigantyczny malowany łuk ryjowca jak na intro, z chmurą pyłu;
       kołysze się i przechyla w stronę polowania */
    var wc=iso(w.x,w.y);
    var wImg=SPRITES.worm;
    var ww=TW*4.9*depthK(w.x,w.y), wh=ww*wImg.naturalHeight/wImg.naturalWidth;
    wImg=scaledSprite('worm',wImg,ww,wh);
    var wDir=(w.tx-w.x)-(w.ty-w.y)>=0?1:-1;
    var wSpeed=Math.sqrt((w.vx||0)*(w.vx||0)+(w.vy||0)*(w.vy||0));
    var rise=Math.sin(S.t*2.6)*TW*0.10+clamp(wSpeed-0.8,0,1.6)*TW*0.05;
    /* cień ryjowca: im wyżej łuk nad popieliskiem, tym cień szerszy
       i jaśniejszy — wysokość widać bez patrzenia na sprite */
    ctx.fillStyle='rgba(46,24,8,'+(0.42-clamp(rise/TW,0,0.3)*0.45).toFixed(3)+')';
    ctx.beginPath(); ctx.ellipse(wc[0]+TW*0.3,wc[1]+TW*0.26,TW*(2.1+clamp(rise/TW,0,0.3)*1.4),TW*0.55,0,0,7); ctx.fill();
    ctx.save();
    ctx.translate(wc[0],wc[1]+TW*0.30-rise);
    ctx.rotate((Math.sin(S.t*1.8)*0.022+clamp(wSpeed*0.012,0,0.03))*wDir);
    ctx.scale(wDir,1);
    ctx.drawImage(wImg,-ww/2,-wh,ww,wh);
    ctx.restore();
    return;
  }
  for(var j=Math.min(w.trail.length-1,46);j>=0;j-=4){
    var pp=w.trail[j], cc=iso(pp[0],pp[1]);
    var rr=(11*(1-j/70)+4)*U, lift=Math.sin(S.t*6-j*0.35)*2.4*U;
    ctx.fillStyle=j%8?'#5f4e78':'#7d6a96';
    ctx.beginPath(); ctx.ellipse(cc[0],cc[1]-rr*0.55+lift,rr,rr*0.78,0,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,220,180,0.35)';
    ctx.beginPath(); ctx.ellipse(cc[0]-rr*0.3,cc[1]-rr*0.88+lift,rr*0.45,rr*0.3,0,0,7); ctx.fill();
    ctx.strokeStyle='rgba(70,34,18,0.5)'; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.ellipse(cc[0],cc[1]-rr*0.55+lift,rr,rr*0.78,0,0.3,2.6); ctx.stroke();
  }
  var hc=iso(w.x,w.y);
  /* opancerzona głowa ryjowca: płyty, rogi, świecące oczy */
  ctx.fillStyle='#5f4e78';
  ctx.beginPath(); ctx.ellipse(hc[0],hc[1]-11*U,17*U,13*U,0,0,7); ctx.fill();
  ctx.fillStyle='#7d6a96';
  ctx.beginPath(); ctx.ellipse(hc[0]-4*U,hc[1]-16*U,11*U,7*U,-0.3,0,7); ctx.fill();
  ctx.fillStyle='#4c3e62';
  for(var pl2=0;pl2<3;pl2++){
    ctx.beginPath();
    ctx.ellipse(hc[0]+(pl2-1)*9*U,hc[1]-20*U+Math.abs(pl2-1)*3*U,5.5*U,3.4*U,0,0,7); ctx.fill();
  }
  ctx.fillStyle='#e8dcc4';
  [[-1,0],[1,0]].forEach(function(sd){
    ctx.beginPath();
    ctx.moveTo(hc[0]+sd[0]*13*U,hc[1]-17*U);
    ctx.quadraticCurveTo(hc[0]+sd[0]*22*U,hc[1]-24*U,hc[0]+sd[0]*20*U,hc[1]-31*U);
    ctx.quadraticCurveTo(hc[0]+sd[0]*16*U,hc[1]-23*U,hc[0]+sd[0]*10*U,hc[1]-20*U);
    ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle='#ffb446';
  ctx.beginPath(); ctx.arc(hc[0]-6.5*U,hc[1]-12*U,2.6*U,0,7); ctx.fill();
  ctx.beginPath(); ctx.arc(hc[0]+6.5*U,hc[1]-12*U,2.6*U,0,7); ctx.fill();
  ctx.fillStyle='#2a1408';
  ctx.beginPath(); ctx.ellipse(hc[0],hc[1]-4*U,8.5*U,4.6*U,0,0,7); ctx.fill();
  ctx.fillStyle='#f3e2c7';
  for(var k=0;k<6;k++){
    var tx2=hc[0]+(k-2.5)*3*U;
    ctx.beginPath(); ctx.moveTo(tx2-1.4*U,hc[1]-7.6*U); ctx.lineTo(tx2,hc[1]-3.4*U); ctx.lineTo(tx2+1.4*U,hc[1]-7.6*U); ctx.closePath(); ctx.fill();
  }
}
/* etykiety i odznaki na mapie mają stały rozmiar ekranowy: bez tego
   przy przybliżeniu dymek „13%” rósł razem z zoomem i zasłaniał planszę */
function uiZ(){ return 1/Math.max(1,cam.zoom); }
/* Brama Popielisk: starożytny kamienny pierścień na końcu wschodniej
   drogi. Śpi przygaszona; podczas ekspedycji wnętrze świeci turkusem,
   a znaki adresu wirują po obwodzie. */
function drawPortal(){
  var sc=SCENARIOS[S.scenario]; if(!sc) return;
  var gx=(sc.roadEnd||20)+1, gy=9;
  if(!inMap(gx,gy)) return;
  var c=iso(gx,gy), U=TW/44;
  var active=!!S.expedition||!!S.gateRaid;
  var gateTier=(typeof gateSynergy==='function')?gateSynergy().tier:0;
  var pulse=0.5+0.5*Math.sin(S.t*(active?5:1.6+gateTier*0.7));
  ctx.save();
  ctx.translate(c[0],c[1]-TW*0.72);
  /* cień i podstawa z głazów */
  ctx.fillStyle='rgba(30,16,6,0.35)';
  ctx.beginPath(); ctx.ellipse(0,TW*0.74,TW*0.72,TW*0.20,0,0,7); ctx.fill();
  /* wnętrze: tafla energii */
  var grad=ctx.createRadialGradient(0,0,2,0,0,TW*0.78);
  grad.addColorStop(0,'rgba(190,255,240,'+(active?0.75:0.22+0.10*pulse)+')');
  grad.addColorStop(0.7,'rgba(53,216,198,'+(active?0.55:0.14+0.07*pulse)+')');
  grad.addColorStop(1,'rgba(23,126,115,0.05)');
  ctx.fillStyle=grad;
  ctx.beginPath(); ctx.ellipse(0,0,TW*0.62,TW*0.78,0,0,7); ctx.fill();
  if(active||gateTier>0){
    ctx.strokeStyle='rgba(190,255,240,'+(active?0.55:0.18+gateTier*0.10)+')'; ctx.lineWidth=1.6*U;
    for(var ri=0;ri<(active?3:gateTier);ri++){
      ctx.beginPath();
      ctx.ellipse(0,0,TW*(0.22+ri*0.17),TW*(0.28+ri*0.21),0,S.t*2+ri,S.t*2+ri+4.2);
      ctx.stroke();
    }
  }
  /* kamienny pierścień z segmentów */
  for(var si=0;si<14;si++){
    var a0=si/14*Math.PI*2, a1=(si+0.82)/14*Math.PI*2;
    ctx.strokeStyle=si%2?'#6e5a44':'#8a7458';
    ctx.lineWidth=TW*0.17; ctx.lineCap='butt';
    ctx.beginPath(); ctx.ellipse(0,0,TW*0.70,TW*0.87,0,a0,a1); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,217,160,0.75)'; ctx.lineWidth=1.6*U;
  ctx.beginPath(); ctx.ellipse(0,0,TW*0.79,TW*0.96,0,0,7); ctx.stroke();
  /* znaki adresu po obwodzie */
  ctx.fillStyle=active?'#befff0':'rgba(255,217,160,0.85)';
  ctx.font='700 '+Math.round(11*U)+'px "Chakra Petch",sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  var glyphs=((S.expedition?SCENARIOS[S.expedition.dest].addr:
    (S.gateRaid?SCENARIOS[S.gateRaid.dest].addr:sc.addr))||'◉ △ ≋ ♜').split(' ');
  var lockedN=S.expedition?dialLockedCount():(S.gateRaid?4:0);
  for(var gi=0;gi<8;gi++){
    var ga=gi/8*Math.PI*2+(active&&lockedN>=4?S.t*0.7:0);
    var isLocked=active&&(gi%4)<lockedN;
    ctx.fillStyle=isLocked?'#befff0':(active?'rgba(255,217,160,0.45)':'rgba(255,217,160,0.85)');
    if(isLocked){ ctx.shadowColor='rgba(53,216,198,0.9)'; ctx.shadowBlur=PERF_MOBILE?0:8; }
    ctx.fillText(glyphs[gi%glyphs.length],
      Math.cos(ga)*TW*0.70,Math.sin(ga)*TW*0.87);
    ctx.shadowBlur=0;
  }
  ctx.restore();
}
