/* Żaropył — moduł JS 3/22: 03-art-characters.js
   wektorowy zastępnik postaci, dopóki sprite się nie wczyta.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- wygląd postaci (zastępnik wektorowy) ----------
   Główna grafika postaci to malowane sprite'y z wariantami twarzy
   (figureSpriteFor). Poniższy proceduralny szkielet zostaje wyłącznie
   jako awaryjny zastępnik, zanim sprite się wczyta. */
var FEMALE_NAMES=['Anka','Celina','Ela','Gosia','Iga','Kasia','Marta','Ola','Róża','Tola',
  'Hanka','Jagna','Wanda','Zofia','Mila','Nela'];
var lookSeq=0;
function hashStr(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function rngFrom(seed){ var a=seed>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; var t=a;
  t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296; }; }
function pick(r,arr){ return arr[Math.floor(r()*arr.length)%arr.length]; }
function identityFor(u,role){
  if(u._look&&u._look.role===role) return u._look;
  var named=u.name&&u.name!=='Banita Seweryna';
  var seed=hashStr((named?u.name:('banita'+(++lookSeq)))+'|'+role);
  var r=rngFrom(seed);
  var female=FEMALE_NAMES.indexOf(u.name)>=0;
  var skins=['#f0c8a8','#eec39a','#e0aa78','#d9a878','#c98f5f','#b97f52','#8a5a3a'];
  var hairs=['#2c1a0e','#4a2c14','#6e4525','#8a5a30','#b97f3e','#d8b98a','#8a3b30','#5a5a5e','#d8d2c4','#17100c'];
  var tunics=['#6e5a8c','#2a7a8c','#5d8a3e','#b06228','#8a3b30','#3f6391','#7a5230','#655876','#1d8f84','#93331c','#c9a84e','#4a6e5e'];
  var darks=['#40241c','#33241a','#4a2c2e','#2e3440','#3d3428','#503030','#24382e','#3a2c4e'];
  var trims=['#f3e2c7','#e8ac5c','#35d8c6','#ff8f2e','#c9ccd2','#9ed06a','#ffd9a0'];
  var look={role:role,female:female,
    skin:pick(r,skins),hair:pick(r,hairs),
    tunic:role==='raider'?pick(r,darks):(role==='builder'?'#c05a2e':pick(r,tunics)),
    trim:pick(r,trims),trousers:pick(r,['#4a3421','#3d2a16','#5a4632','#2e3440','#6e5236','#40342a']),
    scarf:r()<0.55?pick(r,trims):null,
    pattern:Math.floor(r()*5), /* 0 gładki 1 paski 2 szarfa 3 fartuch 4 łaty */
    hK:0.92+r()*0.17,bulk:0.84+r()*0.42,shoulderK:0.85+r()*0.38,
    belly:r(),legK:0.43+r()*0.09,headK:0.90+r()*0.20,
    eyeGap:0.34+r()*0.22,browTilt:(r()-0.5)*0.9,nose:0.7+r()*0.8,
    mouth:Math.floor(r()*3),freckles:r()<0.30,scar:r()<0.16,
    beard:(!female&&role!=='archer'&&r()<0.42)?Math.floor(r()*3):-1,
    skirt:(female&&role==='porter'&&r()<0.6),
    cloak:(role==='hero'||(role==='knight'&&r()<0.5)||(role==='raider'&&r()<0.4)),
    cloakCol:pick(r,['#7a3b2e','#1d5f56','#4a2c4e','#6e2f16','#2a4a5e']),
    tabard:pick(r,['#1d8f84','#8a3b30','#3f6391','#5d8a3e','#655876','#93331c']),
    armor:pick(r,['#c9ccd2','#b9c0c9','#d8d2c4','#a8b2ba','#c9b896']),
    plume:pick(r,['#c05a2e','#35d8c6','#ffd9a0','#ff6250','#9ed06a']),
    shieldCol:pick(r,['#35d8c6','#e8ac5c','#8a3b30','#3f6391','#5d8a3e']),
    emblem:Math.floor(r()*3),helm:Math.floor(r()*3)};
  if(role==='hero'){ look.skin='#eec39a'; look.hair='#4a2c14'; look.beard=1; look.hK=1.06;
    look.bulk=1.12; look.shoulderK=1.18; look.tabard='#1d8f84'; look.cloak=true; look.cloakCol='#7a3b2e'; }
  if(role==='builder'){ look.skin='#e0aa78'; look.hair='#6e4525'; look.beard=2; look.bulk=1.15; look.shoulderK=1.12; }
  var hairStyles=female?['long','bun','braid','ponytail','curly','scarf','veil','short']
                       :['short','spiky','mohawk','curly','bald','cap','scarf','ponytail'];
  look.hairStyle=pick(r,hairStyles);
  if(role==='builder') look.hairStyle='cap';
  if(role==='knight'||role==='hero') look.hairStyle='helmet';
  if(role==='spearman') look.hairStyle=r()<0.6?'cap':'helmet';
  if(role==='archer') look.hairStyle='hood';
  if(role==='raider') look.hairStyle=r()<0.65?'hood':pick(r,['mohawk','scarf','spiky','long']);
  look.mask=(role==='raider'&&r()<0.7);
  u._look=look;
  return look;
}
function drawFigure3D(u,role,hh,pose,cargo){
  var look=identityFor(u,role);
  var c=iso(u.x,u.y), groundY=c[1]+TW*0.10;
  var heading=(u.heading!=null)?u.heading:((u.dir||1)<0?Math.PI:0);
  var hx=Math.cos(heading), hy=Math.sin(heading);
  var ca=Math.cos(cam.angle), sa=Math.sin(cam.angle);
  var hu=hx*ca-hy*sa, hv=hx*sa+hy*ca;
  var front=clamp((hu+hv)/1.414,-1,1);          /* 1 = twarzą do kamery, -1 = plecami */
  var faceX=clamp((hu-hv)/1.414,-1,1);          /* składowa pozioma kierunku patrzenia */
  var sx=-hy, sy=hx;                            /* oś barków w świecie */
  var su=sx*ca-sy*sa, sv=sx*sa+sy*ca;
  var sideDepth=(su+sv)/1.414;                  /* + = strona + bliżej kamery */
  var nearSign=sideDepth>=0?1:-1;
  var H=TW*hh*look.hK, bob=pose.bob||0, move=pose.move||0;
  var gait=(u.gait!=null)?u.gait:(u.bob||0);
  var legH=H*look.legK, torsoH=H*0.335, headR=H*0.096*look.headK;
  var hipZ=legH+bob*0.45, shoulderZ=hipZ+torsoH, headZ=shoulderZ+headR*1.02;
  var shW=0.165*hh*look.shoulderK*look.bulk;    /* połowa szerokości barków (pola) */
  var hipW=0.085*hh*look.bulk;
  function delta(wx,wy){ var du=wx*ca-wy*sa, dv=wx*sa+wy*ca;
    return [(du-dv)*TW/2,(du+dv)*TH/2]; }
  function P(sideOff,fwdOff,z){
    var d=delta(sx*sideOff+hx*fwdOff, sy*sideOff+hy*fwdOff);
    var zf=clamp(z/H,0,1.15);
    var shift=(pose.sway||0)*zf+(pose.roll||0)*H*0.5*zf*zf;
    return [c[0]+d[0]+shift, groundY+d[1]-z];
  }
  function limb(a,b,c2,color,width){
    ctx.strokeStyle=color; ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.lineWidth=width;
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c2[0],c2[1]); ctx.stroke();
  }
  var ls=lightScreen();
  var soldier=(role==='knight'||role==='spearman'||role==='archer'||role==='hero');
  var torsoCol=soldier?look.armor:look.tunic;
  if(u.flash>0) torsoCol='#ffb59d';
  var stride=0.17*hh*move*(0.7+clamp((u.speedCur||0)/2,0,0.6));
  var working=(u.phase==='build'||u.phase==='harvesting');
  var fighting=(u.state==='fight'||u.attackT>0);
  var atkP=u.attackT>0?1-clamp(u.attackT/0.34,0,1):0;
  var atkCurve=u.attackT>0?Math.sin(atkP*Math.PI):0;
  /* --- pozy rąk (przesunięcia wzdłuż osi ciała) --- */
  function handPose(sign){
    var swing=Math.sin(gait+(sign>0?Math.PI:0))*0.10*hh*move;
    var fwd=swing, side=sign*(shW+0.035*hh), z=hipZ+H*0.05+Math.cos(gait+(sign>0?Math.PI:0))*H*0.02*move;
    if(cargo&&sign===nearSign){ side=sign*(shW+0.10*hh); fwd=0.01; z=shoulderZ+H*0.13; }
    else if(working){
      var wp=u.workPhase||0;
      fwd=0.20*hh; side=sign*shW*0.72;
      z=hipZ+H*(0.16+0.20*Math.sin(wp*Math.PI*2+(sign>0?0:0.6)));
    } else if(role==='archer'&&fighting){
      if(sign===nearSign){ fwd=0.30*hh; side=sign*shW*0.5; z=shoulderZ-H*0.02; }
      else { fwd=-0.06*hh; side=sign*shW*0.8; z=shoulderZ-H*0.05; }
    } else if(soldier&&sign===nearSign){
      fwd=(0.10+0.22*atkCurve)*hh; side=sign*(shW+0.02*hh);
      z=hipZ+H*(0.14+0.30*atkCurve)+(fighting?H*0.10:0);
    } else if(soldier&&sign!==nearSign){
      fwd=0.13*hh; side=sign*(shW+0.05*hh); z=hipZ+H*0.20; /* ręka tarczy/łuku */
    } else if(role==='raider'){
      fwd=swing+(fighting?0.16*hh*atkCurve:0.04*hh);
      z=hipZ+H*(0.08+(fighting?0.22*atkCurve:0));
    } else if(u.cargo||cargo){
      fwd=swing*0.6;
    }
    return P(side,fwd,z);
  }
  /* --- nogi --- */
  function legPose(sign){
    var ph=gait+(sign>0?0:Math.PI);
    var footFwd=Math.sin(ph)*stride;
    var footZ=Math.max(0,Math.cos(ph))*H*0.075*move;
    if(!move) footFwd=sign*0.012*hh;
    var hip=P(sign*hipW,0,hipZ);
    var foot=P(sign*(hipW+0.012*hh),footFwd,footZ);
    var knee=P(sign*(hipW+0.02*hh),footFwd*0.45+0.045*hh*(0.4+move),hipZ*0.52+footZ*0.4);
    return {hip:hip,knee:knee,foot:foot,footFwd:footFwd};
  }
  var legs={}; legs[nearSign]=legPose(nearSign); legs[-nearSign]=legPose(-nearSign);
  var hands={}; hands[nearSign]=handPose(nearSign); hands[-nearSign]=handPose(-nearSign);
  function drawLeg(sign){
    var L=legs[sign], far=sign!==nearSign;
    var col=shade(look.trousers,far?0.72:1.0);
    limb(L.hip,L.knee,L.foot,col,H*0.085*look.bulk);
    /* but ze skierowanym palcem w stronę marszu */
    var toeD=delta(hx*0.085*hh,hy*0.085*hh);
    ctx.strokeStyle=shade('#2e1f12',far?0.75:1); ctx.lineWidth=H*0.055; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(L.foot[0],L.foot[1]);
    ctx.lineTo(L.foot[0]+toeD[0],L.foot[1]+toeD[1]); ctx.stroke();
    if(soldier&&role!=='archer'){ /* nagolenica */
      ctx.strokeStyle=shade(look.armor,far?0.7:1.02); ctx.lineWidth=H*0.095*look.bulk;
      ctx.beginPath(); ctx.moveTo(L.knee[0],L.knee[1]);
      ctx.lineTo(lerpPt(L.knee,L.foot,0.55)[0],lerpPt(L.knee,L.foot,0.55)[1]); ctx.stroke();
    }
  }
  function drawArm(sign){
    var far=sign!==nearSign;
    var sh=P(sign*shW,0.01*hh,shoulderZ-H*0.02);
    var hand=hands[sign];
    var elbow=lerpPt(sh,hand,0.5);
    var outD=delta(sx*sign*0.05*hh,sy*sign*0.05*hh);
    elbow=[elbow[0]+outD[0],elbow[1]+outD[1]+H*0.045];
    var sleeve=shade(soldier?look.tabard:look.tunic,far?0.70:1.0);
    limb(sh,elbow,hand,sleeve,H*0.078*look.bulk);
    /* przedramię i dłoń */
    ctx.strokeStyle=shade(look.skin,far?0.78:1); ctx.lineWidth=H*0.052; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(lerpPt(elbow,hand,0.45)[0],lerpPt(elbow,hand,0.45)[1]);
    ctx.lineTo(hand[0],hand[1]); ctx.stroke();
    ctx.fillStyle=shade(look.skin,far?0.78:1);
    ctx.beginPath(); ctx.arc(hand[0],hand[1],H*0.038,0,7); ctx.fill();
    if(soldier){ /* naramiennik */
      ctx.fillStyle=shade(look.armor,far?0.72:1.08);
      ctx.beginPath(); ctx.ellipse(sh[0],sh[1],H*0.075*look.bulk,H*0.058,0,0,7); ctx.fill();
      ctx.strokeStyle='rgba(40,30,26,0.55)'; ctx.lineWidth=1; ctx.stroke();
    }
    return hand;
  }
  /* płaszcz za plecami (przy widoku z tyłu zakrywa tułów — rysowany później) */
  function drawCloak(over){
    if(!look.cloak) return;
    var flutter=Math.sin(S.t*5.2+gait)*H*0.03*(0.4+move);
    var tl=P(-shW*1.05,-0.07*hh,shoulderZ), tr=P(shW*1.05,-0.07*hh,shoulderZ);
    var bl=P(-shW*1.25,-0.16*hh,H*0.10+flutter), br=P(shW*1.25,-0.16*hh,H*0.10-flutter);
    var bm=P(0,-0.20*hh,H*0.06+flutter*0.5);
    ctx.fillStyle=shade(look.cloakCol,over?0.92:0.78);
    ctx.beginPath(); ctx.moveTo(tl[0],tl[1]); ctx.lineTo(tr[0],tr[1]);
    ctx.lineTo(br[0],br[1]); ctx.quadraticCurveTo(bm[0],bm[1]+H*0.05,bl[0],bl[1]);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=shade(look.trim,0.8); ctx.lineWidth=Math.max(1,H*0.016);
    ctx.beginPath(); ctx.moveTo(bl[0],bl[1]);
    ctx.quadraticCurveTo(bm[0],bm[1]+H*0.05,br[0],br[1]); ctx.stroke();
  }
  /* ładunek na ramieniu: prawdziwa skrzynia/beczka/worek w rzucie świata */
  function drawCargo(){
    if(!cargo) return;
    var colMap={water:'#1d8f84',food:'#6da344',stone:'#a99ab8',grain:'#c9a84e',raw:'#c96a28',spice:'#ff8f2e'};
    var col=colMap[cargo]||'#ff8f2e';
    var off=delta(sx*nearSign*(shW+0.13*hh),sy*nearSign*(shW+0.13*hh));
    var wx=u.x+sx*nearSign*(shW+0.13*hh), wy=u.y+sy*nearSign*(shW+0.13*hh);
    var z0=shoulderZ-H*0.04;
    if(cargo==='water'){
      cylinder3(wx,wy,0.105*hh,z0,z0+H*0.24,col,'#35d8c6');
    } else if(cargo==='grain'||cargo==='raw'){
      var cc=[c[0]+off[0],groundY+off[1]-z0-H*0.10];
      var grd=ctx.createRadialGradient(cc[0]-H*0.05,cc[1]-H*0.06,1,cc[0],cc[1],H*0.17);
      grd.addColorStop(0,shade(col,1.25)); grd.addColorStop(1,shade(col,0.68));
      ctx.fillStyle=grd;
      ctx.beginPath(); ctx.ellipse(cc[0],cc[1],H*0.115,H*0.135,faceX*0.18,0,7); ctx.fill();
      ctx.fillStyle=shade(col,0.8);
      ctx.beginPath(); ctx.ellipse(cc[0],cc[1]-H*0.135,H*0.045,H*0.035,0,0,7); ctx.fill();
    } else {
      box3(wx,wy,0.105*hh,0.105*hh,z0,z0+H*0.22,col,shade(col,1.18),{texture:'plank',seed:0.4});
    }
  }
  /* --- kolejność głębi wewnątrz postaci --- */
  drawLeg(-nearSign);
  if(front>=-0.25) drawCloak(false);
  drawArm(-nearSign);
  if(cargo&&front<0.2) drawCargo(); /* ładunek na plecach widać zza tułowia */
  /* tułów: bryła z barkami, talią i brzuchem, cieniowana od słońca */
  var shL=P(-shW,0.015*hh,shoulderZ), shR=P(shW,0.015*hh,shoulderZ);
  var waW=shW*(0.72+look.belly*0.30);
  var waL=P(-waW,0.03*hh,hipZ+H*0.10), waR=P(waW,0.03*hh,hipZ+H*0.10);
  var hpL=P(-hipW*1.25,0,hipZ-H*0.03), hpR=P(hipW*1.25,0,hipZ-H*0.03);
  var neck=P(0,0.02*hh,shoulderZ+H*0.015);
  function torsoPath(){
    ctx.beginPath();
    ctx.moveTo(shL[0],shL[1]);
    ctx.quadraticCurveTo(neck[0],neck[1]-H*0.02,shR[0],shR[1]);
    ctx.quadraticCurveTo(waR[0]+H*0.02*look.belly,waR[1],hpR[0],hpR[1]);
    ctx.lineTo(hpL[0],hpL[1]);
    ctx.quadraticCurveTo(waL[0]-H*0.02*look.belly,waL[1],shL[0],shL[1]);
    ctx.closePath();
  }
  var tGrad=ctx.createLinearGradient(neck[0]-H*0.22,0,neck[0]+H*0.22,0);
  var litSide=ls[0]>=0?1:-1;
  tGrad.addColorStop(0,shade(torsoCol,litSide<0?1.22:0.62));
  tGrad.addColorStop(0.5,shade(torsoCol,front<-0.3?0.82:1.0));
  tGrad.addColorStop(1,shade(torsoCol,litSide>0?1.22:0.62));
  torsoPath(); ctx.fillStyle=tGrad; ctx.fill();
  ctx.strokeStyle='rgba(34,20,12,0.55)'; ctx.lineWidth=Math.max(1,H*0.014); ctx.stroke();
  /* wzór ubrania / tabard / fartuch — przycięte do tułowia, tylko z przodu */
  ctx.save(); torsoPath(); ctx.clip();
  if(front>-0.35){
    if(soldier){
      var tw2=H*0.105*look.bulk*(0.55+0.45*Math.abs(front));
      ctx.fillStyle=shade(look.tabard,0.95);
      ctx.beginPath();
      ctx.moveTo(neck[0]-tw2,neck[1]); ctx.lineTo(neck[0]+tw2,neck[1]);
      ctx.lineTo(neck[0]+tw2*0.82,hpL[1]); ctx.lineTo(neck[0],hpL[1]+H*0.07);
      ctx.lineTo(neck[0]-tw2*0.82,hpL[1]); ctx.closePath(); ctx.fill();
      /* godło na tabardzie */
      ctx.fillStyle=look.trim;
      var ex=neck[0], ey=neck[1]+torsoH*0.42, es=H*0.052;
      if(look.emblem===0){ ctx.beginPath(); ctx.moveTo(ex,ey-es);
        ctx.quadraticCurveTo(ex+es*0.8,ey+es*0.3,ex,ey+es);
        ctx.quadraticCurveTo(ex-es*0.8,ey+es*0.3,ex,ey-es); ctx.fill(); }
      else if(look.emblem===1){ ctx.fillRect(ex-es*0.28,ey-es,es*0.56,es*2);
        ctx.fillRect(ex-es,ey-es*0.28,es*2,es*0.56); }
      else { ctx.beginPath(); for(var si=0;si<8;si++){ var sang=si*Math.PI/4-Math.PI/2;
        var srr=si%2?es*0.45:es; var spx=ex+Math.cos(sang)*srr, spy=ey+Math.sin(sang)*srr;
        if(si===0)ctx.moveTo(spx,spy); else ctx.lineTo(spx,spy); } ctx.closePath(); ctx.fill(); }
      if(role==='knight'||role==='hero'){ /* płyty zbroi */
        ctx.strokeStyle='rgba(70,76,86,0.55)'; ctx.lineWidth=Math.max(1,H*0.013);
        [0.3,0.55,0.8].forEach(function(k){
          ctx.beginPath(); ctx.moveTo(shL[0],shL[1]+torsoH*k);
          ctx.quadraticCurveTo(neck[0],neck[1]+torsoH*(k+0.08),shR[0],shR[1]+torsoH*k); ctx.stroke();
        });
      }
    } else if(look.pattern===1){ /* paski */
      ctx.fillStyle=shade(look.trim,0.9);
      [0.28,0.52,0.76].forEach(function(k){
        ctx.fillRect(neck[0]-H*0.3,neck[1]+torsoH*k,H*0.6,H*0.045);
      });
    } else if(look.pattern===2){ /* szarfa na ukos */
      ctx.strokeStyle=look.trim; ctx.lineWidth=H*0.075;
      ctx.beginPath(); ctx.moveTo(shL[0],shL[1]+H*0.02); ctx.lineTo(hpR[0],hpR[1]); ctx.stroke();
    } else if(look.pattern===3){ /* fartuch */
      ctx.fillStyle='rgba(243,226,199,0.94)';
      ctx.beginPath();
      ctx.moveTo(neck[0]-H*0.09,neck[1]+torsoH*0.18); ctx.lineTo(neck[0]+H*0.09,neck[1]+torsoH*0.18);
      ctx.lineTo(neck[0]+H*0.13,hpL[1]+H*0.05); ctx.lineTo(neck[0]-H*0.13,hpL[1]+H*0.05);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(122,84,46,0.7)'; ctx.lineWidth=1; ctx.stroke();
    } else if(look.pattern===4){ /* łaty */
      ctx.fillStyle=shade(look.trim,0.85);
      ctx.fillRect(neck[0]-H*0.14,neck[1]+torsoH*0.55,H*0.09,H*0.09);
      ctx.fillRect(neck[0]+H*0.05,neck[1]+torsoH*0.25,H*0.07,H*0.07);
    }
  }
  /* obszycie dołu tuniki */
  ctx.strokeStyle=shade(look.trim,0.9); ctx.lineWidth=H*0.028;
  ctx.beginPath(); ctx.moveTo(hpL[0],hpL[1]-H*0.015); ctx.lineTo(hpR[0],hpR[1]-H*0.015); ctx.stroke();
  ctx.restore();
  /* pas z klamrą i sakiewką */
  var beltY=hipZ+H*0.085, beltL=P(-waW*1.02,0.035*hh,beltY), beltR=P(waW*1.02,0.035*hh,beltY);
  ctx.strokeStyle='#3d2a16'; ctx.lineWidth=H*0.052; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(beltL[0],beltL[1]); ctx.lineTo(beltR[0],beltR[1]); ctx.stroke();
  if(front>-0.3){
    var buck=P(0,0.06*hh,beltY);
    ctx.fillStyle='#c9a84e'; ctx.fillRect(buck[0]-H*0.032,buck[1]-H*0.032,H*0.064,H*0.064);
    var pouch=P(nearSign*waW*0.95,0.05*hh,beltY-H*0.07);
    ctx.fillStyle=shade('#7a5230',0.95);
    ctx.beginPath(); ctx.ellipse(pouch[0],pouch[1],H*0.05,H*0.062,0,0,7); ctx.fill();
  }
  if(look.skirt){ /* spódnica: inna sylwetka */
    var skL=P(-hipW*1.3,0,hipZ+H*0.06), skR=P(hipW*1.3,0,hipZ+H*0.06);
    var skBL=P(-hipW*2.1,0.02*hh,H*0.16), skBR=P(hipW*2.1,0.02*hh,H*0.16);
    var skGrad=ctx.createLinearGradient(skL[0],0,skR[0],0);
    skGrad.addColorStop(0,shade(look.tunic,litSide<0?1.15:0.66));
    skGrad.addColorStop(1,shade(look.tunic,litSide>0?1.15:0.66));
    ctx.fillStyle=skGrad;
    ctx.beginPath(); ctx.moveTo(skL[0],skL[1]); ctx.lineTo(skR[0],skR[1]);
    ctx.lineTo(skBR[0],skBR[1]); ctx.lineTo(skBL[0],skBL[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=shade(look.trim,0.9); ctx.lineWidth=H*0.024;
    ctx.beginPath(); ctx.moveTo(skBL[0],skBL[1]); ctx.lineTo(skBR[0],skBR[1]); ctx.stroke();
  }
  if(front<-0.25) drawCloak(true);
  drawLeg(nearSign);
  if(cargo&&front>=0.2) drawCargo();
  var nearHand=drawArm(nearSign);
  /* --- broń i tarcza --- */
  var dirS=faceX>=0?1:-1;
  if(role==='knight'||role==='hero'||role==='spearman'){
    /* tarcza na dalszej ręce */
    var shC=P(-nearSign*(shW+0.10*hh),0.10*hh,hipZ+H*0.20);
    var shWid=H*0.17*(0.45+0.55*Math.abs(front))+H*0.03, shHei=H*0.34;
    ctx.fillStyle=shade(look.shieldCol,0.92);
    ctx.beginPath();
    ctx.moveTo(shC[0]-shWid,shC[1]-shHei*0.5); ctx.lineTo(shC[0]+shWid,shC[1]-shHei*0.5);
    ctx.quadraticCurveTo(shC[0]+shWid,shC[1]+shHei*0.22,shC[0],shC[1]+shHei*0.55);
    ctx.quadraticCurveTo(shC[0]-shWid,shC[1]+shHei*0.22,shC[0]-shWid,shC[1]-shHei*0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,240,210,0.20)';
    ctx.fillRect(shC[0]-shWid,shC[1]-shHei*0.5,shWid*0.7,shHei*0.9);
    ctx.strokeStyle='#e8ac5c'; ctx.lineWidth=Math.max(1.2,H*0.022); ctx.stroke();
    ctx.strokeStyle=shade(look.tabard,0.8); ctx.lineWidth=H*0.045;
    ctx.beginPath(); ctx.moveTo(shC[0],shC[1]-shHei*0.5); ctx.lineTo(shC[0],shC[1]+shHei*0.4);
    ctx.moveTo(shC[0]-shWid*0.8,shC[1]-shHei*0.12); ctx.lineTo(shC[0]+shWid*0.8,shC[1]-shHei*0.12); ctx.stroke();
  }
  if(role==='knight'||role==='hero'){
    var swingA=fighting?(-1.9+2.6*atkCurve):0.55;
    var bladeLen=H*0.52;
    var tip=[nearHand[0]+Math.cos(swingA)*bladeLen*dirS,nearHand[1]+Math.sin(swingA)*bladeLen*0.9];
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=H*0.04; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(nearHand[0]-dirS*H*0.05,nearHand[1]+H*0.04); ctx.lineTo(nearHand[0],nearHand[1]); ctx.stroke();
    var bGrad=ctx.createLinearGradient(nearHand[0],nearHand[1],tip[0],tip[1]);
    bGrad.addColorStop(0,'#aeb6c0'); bGrad.addColorStop(0.6,'#eef2f8'); bGrad.addColorStop(1,'#ffffff');
    ctx.strokeStyle=bGrad; ctx.lineWidth=H*0.045;
    ctx.beginPath(); ctx.moveTo(nearHand[0],nearHand[1]); ctx.lineTo(tip[0],tip[1]); ctx.stroke();
    ctx.strokeStyle='#c9a84e'; ctx.lineWidth=H*0.035;
    ctx.beginPath(); ctx.moveTo(nearHand[0]-H*0.05,nearHand[1]-H*0.05*dirS);
    ctx.lineTo(nearHand[0]+H*0.05,nearHand[1]+H*0.05*dirS); ctx.stroke();
  } else if(role==='spearman'){
    var thrust=fighting?atkCurve*H*0.22:0;
    var sTop=[nearHand[0]+dirS*(H*0.16+thrust),nearHand[1]-H*0.72];
    var sBot=[nearHand[0]-dirS*H*0.10,nearHand[1]+H*0.42];
    ctx.strokeStyle='#5a3a1e'; ctx.lineWidth=H*0.038; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(sBot[0],sBot[1]); ctx.lineTo(sTop[0],sTop[1]); ctx.stroke();
    ctx.fillStyle='#eef2f8';
    ctx.beginPath(); ctx.moveTo(sTop[0]+dirS*H*0.03,sTop[1]-H*0.16);
    ctx.lineTo(sTop[0]+dirS*H*0.075,sTop[1]+H*0.02); ctx.lineTo(sTop[0]-dirS*H*0.03,sTop[1]+H*0.02);
    ctx.closePath(); ctx.fill();
    var wv=Math.sin(S.t*7+gait)*H*0.03;
    ctx.fillStyle=look.plume;
    ctx.beginPath(); ctx.moveTo(sTop[0],sTop[1]+H*0.06);
    ctx.lineTo(sTop[0]-dirS*H*0.20,sTop[1]+H*0.13+wv);
    ctx.lineTo(sTop[0],sTop[1]+H*0.20); ctx.closePath(); ctx.fill();
  } else if(role==='archer'){
    var bowHand=hands[nearSign];
    ctx.strokeStyle='#8a5f31'; ctx.lineWidth=H*0.04; ctx.lineCap='round';
    ctx.beginPath(); ctx.arc(bowHand[0]-dirS*H*0.10,bowHand[1],H*0.34,
      dirS>0?-1.15:Math.PI-1.15,dirS>0?1.15:Math.PI+1.15,dirS<0); ctx.stroke();
    var pull=fighting?Math.max(0,Math.sin(S.t*4.2+gait))*H*0.10:0;
    ctx.strokeStyle='rgba(243,226,199,0.92)'; ctx.lineWidth=Math.max(1,H*0.016);
    ctx.beginPath();
    ctx.moveTo(bowHand[0]+dirS*H*0.20,bowHand[1]-H*0.31);
    ctx.lineTo(bowHand[0]-dirS*pull,bowHand[1]);
    ctx.lineTo(bowHand[0]+dirS*H*0.20,bowHand[1]+H*0.31); ctx.stroke();
    if(fighting){
      ctx.strokeStyle='#eef2f8'; ctx.lineWidth=H*0.024;
      ctx.beginPath(); ctx.moveTo(bowHand[0]-dirS*pull,bowHand[1]);
      ctx.lineTo(bowHand[0]+dirS*H*0.34,bowHand[1]); ctx.stroke();
    }
    /* kołczan na plecach */
    var qv=P(-nearSign*shW*0.7,-0.10*hh,shoulderZ-H*0.06);
    ctx.save(); ctx.translate(qv[0],qv[1]); ctx.rotate(dirS*0.45);
    ctx.fillStyle='#6e4525'; ctx.fillRect(-H*0.05,-H*0.16,H*0.10,H*0.30);
    ctx.strokeStyle='#e8dcc4'; ctx.lineWidth=H*0.02;
    for(var ai=0;ai<3;ai++){ ctx.beginPath();
      ctx.moveTo(-H*0.03+ai*H*0.03,-H*0.16); ctx.lineTo(-H*0.045+ai*H*0.035,-H*0.27); ctx.stroke(); }
    ctx.restore();
  } else if(role==='raider'){
    var kAng=fighting?(-0.6+1.8*atkCurve):0.7;
    var kTip=[nearHand[0]+Math.cos(kAng)*H*0.30*dirS,nearHand[1]+Math.sin(kAng)*H*0.26];
    ctx.strokeStyle='#eef2f8'; ctx.lineWidth=H*0.038; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(nearHand[0],nearHand[1]); ctx.lineTo(kTip[0],kTip[1]); ctx.stroke();
    if(u.loot){ /* worek łupu na plecach */
      var sack=P(-nearSign*shW*0.8,-0.13*hh,shoulderZ-H*0.10);
      ctx.fillStyle=u.loot==='spice'?'#ff8f2e':(u.loot==='food'?'#6da344':'#1d8f84');
      ctx.beginPath(); ctx.ellipse(sack[0],sack[1],H*0.11,H*0.13,0.2,0,7); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(sack[0]-H*0.04,sack[1]-H*0.05,H*0.04,H*0.05,0,0,7); ctx.fill();
    }
  }
  /* --- głowa: kula z gradientem, twarz zależna od obrotu --- */
  var headC=P(0,0.02*hh,headZ);
  var hrx=headR*(0.80+0.20*Math.abs(front)), hry=headR*1.10;
  /* szyja i szalik */
  ctx.fillStyle=shade(look.skin,0.82);
  ctx.fillRect(headC[0]-headR*0.34,headC[1]+hry*0.55,headR*0.68,headR*0.55);
  if(look.scarf&&!soldier){
    ctx.fillStyle=shade(look.scarf,0.95);
    ctx.beginPath(); ctx.ellipse(headC[0],headC[1]+hry*0.92,headR*0.95,headR*0.42,0,0,7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headC[0]-dirS*headR*0.7,headC[1]+hry*0.95);
    ctx.lineTo(headC[0]-dirS*headR*1.15,headC[1]+hry*1.9+Math.sin(S.t*4+gait)*headR*0.12);
    ctx.lineTo(headC[0]-dirS*headR*0.35,headC[1]+hry*1.35);
    ctx.closePath(); ctx.fill();
  }
  var hGrad=ctx.createRadialGradient(headC[0]+ls[0]*hrx*0.55,headC[1]-hry*0.45,hrx*0.2,
    headC[0],headC[1],hrx*1.35);
  hGrad.addColorStop(0,shade(look.skin,1.18));
  hGrad.addColorStop(0.65,shade(look.skin,front<-0.3?0.85:1.0));
  hGrad.addColorStop(1,shade(look.skin,0.66));
  ctx.fillStyle=hGrad;
  ctx.beginPath(); ctx.ellipse(headC[0],headC[1],hrx,hry,0,0,7); ctx.fill();
  ctx.strokeStyle='rgba(90,52,30,0.45)'; ctx.lineWidth=Math.max(0.8,H*0.011); ctx.stroke();
  if(front>0.15){ /* uszy */
    ctx.fillStyle=shade(look.skin,0.88);
    [-1,1].forEach(function(sgn){
      ctx.beginPath(); ctx.ellipse(headC[0]+sgn*hrx*0.98,headC[1]+hry*0.08,headR*0.20,headR*0.28,0,0,7); ctx.fill();
    });
  }
  var faceOff=faceX*hrx*0.42;
  if(front>-0.30){
    /* oczy: dwoje z przodu, jedno w profilu */
    var eyeY=headC[1]-hry*0.08, eyeR=Math.max(0.9,headR*0.11);
    ctx.fillStyle='#2c1a0e';
    if(Math.abs(front)>0.28){
      [-1,1].forEach(function(sgn){
        ctx.beginPath(); ctx.arc(headC[0]+faceOff+sgn*hrx*look.eyeGap,eyeY,eyeR,0,7); ctx.fill();
      });
      /* brwi o indywidualnym nachyleniu */
      ctx.strokeStyle=shade(look.hair,0.9); ctx.lineWidth=Math.max(1,headR*0.13); ctx.lineCap='round';
      [-1,1].forEach(function(sgn){
        var bx=headC[0]+faceOff+sgn*hrx*look.eyeGap;
        ctx.beginPath();
        ctx.moveTo(bx-hrx*0.20,eyeY-hry*0.30+sgn*look.browTilt*headR*0.10);
        ctx.lineTo(bx+hrx*0.20,eyeY-hry*0.34-sgn*look.browTilt*headR*0.10);
        ctx.stroke();
      });
    } else {
      ctx.beginPath(); ctx.arc(headC[0]+faceOff+dirS*hrx*0.28,eyeY,eyeR,0,7); ctx.fill();
      ctx.strokeStyle=shade(look.hair,0.9); ctx.lineWidth=Math.max(1,headR*0.13); ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(headC[0]+faceOff+dirS*hrx*0.05,eyeY-hry*0.32);
      ctx.lineTo(headC[0]+faceOff+dirS*hrx*0.48,eyeY-hry*0.36+look.browTilt*headR*0.12);
      ctx.stroke();
    }
    /* nos: garb w profilu, cień z przodu */
    ctx.strokeStyle='rgba(140,84,48,0.85)'; ctx.lineWidth=Math.max(1,headR*0.12); ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(headC[0]+faceOff+dirS*hrx*0.10*look.nose,eyeY+hry*0.10);
    ctx.lineTo(headC[0]+faceOff+dirS*hrx*0.30*look.nose,eyeY+hry*0.38);
    ctx.lineTo(headC[0]+faceOff+dirS*hrx*0.08,eyeY+hry*0.48);
    ctx.stroke();
    if(look.freckles&&front>0.2){
      ctx.fillStyle='rgba(140,84,48,0.65)';
      [[-0.45,0.30],[-0.28,0.42],[0.30,0.40],[0.48,0.28],[0.05,0.46]].forEach(function(fp){
        ctx.beginPath(); ctx.arc(headC[0]+faceOff+fp[0]*hrx,headC[1]+fp[1]*hry,Math.max(0.7,headR*0.055),0,7); ctx.fill();
      });
    }
    if(look.scar&&front>0.1){
      ctx.strokeStyle='rgba(190,110,90,0.9)'; ctx.lineWidth=Math.max(1,headR*0.09);
      ctx.beginPath();
      ctx.moveTo(headC[0]+faceOff-hrx*0.55,eyeY-hry*0.25);
      ctx.lineTo(headC[0]+faceOff-hrx*0.38,eyeY+hry*0.35); ctx.stroke();
    }
    /* usta: uśmiech / prosta linia / szeroki grymas */
    if(!look.mask&&look.beard<0){
      ctx.strokeStyle='rgba(120,62,42,0.95)'; ctx.lineWidth=Math.max(1,headR*0.12); ctx.lineCap='round';
      var my=headC[1]+hry*0.62, mx=headC[0]+faceOff;
      ctx.beginPath();
      if(look.mouth===0) ctx.arc(mx,my-hry*0.16,hrx*0.34,0.35,Math.PI-0.35);
      else if(look.mouth===1){ ctx.moveTo(mx-hrx*0.26,my); ctx.lineTo(mx+hrx*0.26,my); }
      else ctx.arc(mx,my-hry*0.22,hrx*0.44,0.2,Math.PI-0.2);
      ctx.stroke();
    }
    if(look.mask){ /* zasłona banity */
      ctx.fillStyle=shade(look.tunic,0.75);
      ctx.beginPath();
      ctx.ellipse(headC[0]+faceOff*0.6,headC[1]+hry*0.52,hrx*0.92,hry*0.52,0,0.15,Math.PI-0.15);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle=shade(look.trim,0.8); ctx.lineWidth=Math.max(1,headR*0.10);
      ctx.beginPath(); ctx.moveTo(headC[0]-hrx*0.9,headC[1]+hry*0.30);
      ctx.lineTo(headC[0]+hrx*0.9,headC[1]+hry*0.30); ctx.stroke();
    }
    if(look.beard>=0&&!look.mask){
      ctx.fillStyle=shade(look.hair,0.92);
      var bLen=[0.55,0.95,1.35][look.beard];
      ctx.beginPath();
      ctx.ellipse(headC[0]+faceOff*0.75,headC[1]+hry*(0.55+bLen*0.28),
        hrx*0.78,hry*bLen*0.52,0,0.1,Math.PI-0.1);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(255,240,210,0.16)';
      ctx.beginPath(); ctx.ellipse(headC[0]+faceOff*0.75-hrx*0.25,headC[1]+hry*0.75,
        hrx*0.22,hry*bLen*0.30,0.3,0,7); ctx.fill();
    }
  }
  /* --- fryzura / nakrycie głowy --- */
  var hairCol=shade(look.hair,front<-0.3?0.88:1.0);
  var hs=look.hairStyle;
  ctx.fillStyle=hairCol;
  if(hs==='helmet'){
    var helmCol=role==='hero'?'#e8dcc4':look.armor;
    var hg=ctx.createLinearGradient(headC[0]-hrx,0,headC[0]+hrx,0);
    hg.addColorStop(0,shade(helmCol,litSide<0?1.25:0.65));
    hg.addColorStop(0.5,shade(helmCol,1.05));
    hg.addColorStop(1,shade(helmCol,litSide>0?1.25:0.65));
    ctx.fillStyle=hg;
    ctx.beginPath(); ctx.ellipse(headC[0],headC[1]-hry*0.10,hrx*1.06,hry*0.92,0,Math.PI,0);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(headC[0]-hrx*1.06,headC[1]-hry*0.16,hrx*2.12,hry*0.20);
    ctx.strokeStyle='rgba(50,44,40,0.6)'; ctx.lineWidth=1; ctx.stroke();
    if(front>-0.3){ /* nosal i wizjer */
      ctx.fillStyle=shade(helmCol,0.8);
      ctx.fillRect(headC[0]+faceOff-headR*0.11,headC[1]-hry*0.10,headR*0.22,hry*0.62);
    }
    /* pióropusz o własnym kolorze, faluje z ruchem */
    ctx.fillStyle=look.plume;
    var plSway=Math.sin(S.t*6+gait)*headR*0.16*(0.4+move)-faceX*headR*0.3;
    ctx.beginPath();
    ctx.moveTo(headC[0]-headR*0.16,headC[1]-hry*0.92);
    ctx.quadraticCurveTo(headC[0]+plSway,headC[1]-hry*1.85,headC[0]-dirS*headR*0.85+plSway,headC[1]-hry*1.25);
    ctx.quadraticCurveTo(headC[0]-headR*0.30,headC[1]-hry*1.05,headC[0]+headR*0.20,headC[1]-hry*0.90);
    ctx.closePath(); ctx.fill();
    if(role==='hero'){ ctx.strokeStyle='#c9a84e'; ctx.lineWidth=headR*0.16;
      ctx.beginPath(); ctx.moveTo(headC[0]-hrx*1.02,headC[1]-hry*0.30);
      ctx.lineTo(headC[0]+hrx*1.02,headC[1]-hry*0.30); ctx.stroke(); }
  } else if(hs==='hood'){
    ctx.fillStyle=shade(role==='raider'?look.tunic:'#1d5f4a',0.92);
    ctx.beginPath();
    ctx.ellipse(headC[0]-faceX*hrx*0.18,headC[1]-hry*0.08,hrx*1.22,hry*1.18,0,Math.PI*0.92,Math.PI*2.08);
    ctx.lineTo(headC[0]+hrx*1.05,headC[1]+hry*1.15);
    ctx.lineTo(headC[0]-hrx*1.05,headC[1]+hry*1.15);
    ctx.closePath(); ctx.fill();
    /* cień kaptura na czole */
    ctx.fillStyle='rgba(20,12,8,0.30)';
    ctx.beginPath(); ctx.ellipse(headC[0]+faceOff*0.5,headC[1]-hry*0.42,hrx*0.85,hry*0.34,0,Math.PI,0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=shade(look.trim,0.85); ctx.lineWidth=Math.max(1,headR*0.12);
    ctx.beginPath(); ctx.ellipse(headC[0]-faceX*hrx*0.18,headC[1]-hry*0.08,hrx*1.22,hry*1.18,0,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
  } else if(hs==='cap'){
    ctx.fillStyle=shade(role==='builder'?'#e8ac5c':look.trim,0.95);
    ctx.beginPath(); ctx.ellipse(headC[0],headC[1]-hry*0.34,hrx*1.04,hry*0.72,0,Math.PI,0);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(headC[0]-hrx*1.04,headC[1]-hry*0.40,hrx*2.08,hry*0.20);
    /* daszek w stronę patrzenia */
    ctx.beginPath();
    ctx.ellipse(headC[0]+faceX*hrx*1.05,headC[1]-hry*0.30,hrx*0.55,hry*0.16,faceX*0.25,0,7);
    ctx.fill();
  } else if(hs==='scarf'){
    ctx.fillStyle=shade(look.scarf||look.trim,0.95);
    ctx.beginPath(); ctx.ellipse(headC[0],headC[1]-hry*0.26,hrx*1.08,hry*0.82,0,Math.PI,0);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(headC[0]-hrx*1.08,headC[1]-hry*0.34,hrx*2.16,hry*0.26);
    ctx.beginPath(); ctx.arc(headC[0]-dirS*hrx*0.95,headC[1]-hry*0.30,headR*0.30,0,7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headC[0]-dirS*hrx*0.95,headC[1]-hry*0.15);
    ctx.lineTo(headC[0]-dirS*hrx*1.25,headC[1]+hry*0.95+Math.sin(S.t*4+gait)*headR*0.1);
    ctx.lineTo(headC[0]-dirS*hrx*0.55,headC[1]+hry*0.45);
    ctx.closePath(); ctx.fill();
  } else if(hs==='veil'){
    ctx.fillStyle=shade(look.trim,0.92);
    ctx.beginPath(); ctx.ellipse(headC[0],headC[1]-hry*0.18,hrx*1.14,hry*1.05,0,Math.PI*0.95,Math.PI*2.05);
    ctx.lineTo(headC[0]+hrx*1.10,headC[1]+hry*1.55);
    ctx.lineTo(headC[0]-hrx*1.10,headC[1]+hry*1.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(53,216,198,0.85)';
    ctx.fillRect(headC[0]-hrx*1.05,headC[1]-hry*0.52,hrx*2.10,hry*0.20);
  } else if(hs==='bald'){
    ctx.fillStyle='rgba(255,255,255,0.38)';
    ctx.beginPath(); ctx.ellipse(headC[0]+ls[0]*hrx*0.38,headC[1]-hry*0.62,hrx*0.34,hry*0.20,-0.4,0,7); ctx.fill();
    ctx.fillStyle=hairCol;
    [-1,1].forEach(function(sgn){
      ctx.beginPath(); ctx.ellipse(headC[0]+sgn*hrx*0.92,headC[1]+hry*0.05,headR*0.24,hry*0.42,0,0,7); ctx.fill();
    });
  } else {
    /* włosy: czapa + wariant */
    if(hs==='long'||hs==='braid'||hs==='ponytail'||front<-0.3){
      var backLen=hs==='long'?2.1:(front<-0.3?1.5:1.1);
      ctx.beginPath();
      ctx.ellipse(headC[0]-faceX*hrx*0.22,headC[1]+hry*0.28,hrx*1.08,hry*backLen*0.62,0,Math.PI*0.9,Math.PI*2.1);
      ctx.lineTo(headC[0]+hrx*0.95,headC[1]+hry*backLen*0.72);
      ctx.quadraticCurveTo(headC[0],headC[1]+hry*(backLen*0.72+0.22),headC[0]-hrx*0.95,headC[1]+hry*backLen*0.72);
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(headC[0]-faceX*hrx*0.10,headC[1]-hry*0.30,hrx*1.03,hry*0.78,0,Math.PI,0);
    ctx.closePath(); ctx.fill();
    /* grzywka */
    if(front>-0.2){
      ctx.beginPath();
      ctx.ellipse(headC[0]+faceOff*0.7,headC[1]-hry*0.52,hrx*0.88,hry*0.34,0,Math.PI,0);
      ctx.closePath(); ctx.fill();
    }
    if(hs==='spiky'){
      for(var spi=-2;spi<=2;spi++){
        ctx.beginPath();
        ctx.moveTo(headC[0]+spi*hrx*0.36-hrx*0.20,headC[1]-hry*0.78);
        ctx.lineTo(headC[0]+spi*hrx*0.40,headC[1]-hry*(1.35-Math.abs(spi)*0.14));
        ctx.lineTo(headC[0]+spi*hrx*0.36+hrx*0.20,headC[1]-hry*0.78);
        ctx.closePath(); ctx.fill();
      }
    } else if(hs==='mohawk'){
      ctx.beginPath();
      ctx.moveTo(headC[0]-hrx*0.20,headC[1]-hry*0.55);
      ctx.quadraticCurveTo(headC[0]-faceX*hrx*0.3,headC[1]-hry*1.75,headC[0]+hrx*0.22,headC[1]-hry*0.60);
      ctx.quadraticCurveTo(headC[0],headC[1]-hry*0.95,headC[0]-hrx*0.20,headC[1]-hry*0.55);
      ctx.closePath(); ctx.fill();
    } else if(hs==='curly'){
      for(var ci2=0;ci2<7;ci2++){
        var cang=Math.PI*(0.08+ci2*0.14);
        ctx.beginPath();
        ctx.arc(headC[0]+Math.cos(cang)*hrx*0.82,headC[1]-Math.sin(cang)*hry*0.78,headR*0.34,0,7);
        ctx.fill();
      }
    } else if(hs==='bun'){
      ctx.beginPath(); ctx.arc(headC[0]-faceX*hrx*0.55,headC[1]-hry*1.02,headR*0.46,0,7); ctx.fill();
      ctx.fillStyle=look.trim;
      ctx.beginPath(); ctx.arc(headC[0]-faceX*hrx*0.55,headC[1]-hry*1.02,headR*0.16,0,7); ctx.fill();
    } else if(hs==='ponytail'){
      ctx.beginPath();
      ctx.moveTo(headC[0]-faceX*hrx*0.6,headC[1]-hry*0.85);
      ctx.quadraticCurveTo(headC[0]-dirS*hrx*1.35,headC[1]+hry*0.3+Math.sin(S.t*5+gait)*headR*0.14,
        headC[0]-dirS*hrx*0.95,headC[1]+hry*1.55);
      ctx.quadraticCurveTo(headC[0]-dirS*hrx*0.45,headC[1]+hry*0.5,headC[0]-faceX*hrx*0.25,headC[1]-hry*0.55);
      ctx.closePath(); ctx.fill();
    } else if(hs==='braid'){
      for(var bi3=0;bi3<4;bi3++){
        ctx.beginPath();
        ctx.ellipse(headC[0]+nearSign*hrx*0.92+(bi3%2?headR*0.10:-headR*0.10),
          headC[1]+hry*(0.35+bi3*0.42),headR*0.30,headR*0.36,0,0,7);
        ctx.fill();
      }
      ctx.fillStyle=look.trim;
      ctx.beginPath(); ctx.arc(headC[0]+nearSign*hrx*0.92,headC[1]+hry*2.05,headR*0.17,0,7); ctx.fill();
    }
  }
  return headC;
}

function hash(x,y){ var n = Math.sin(x*127.1+y*311.7)*43758.5453; return n-Math.floor(n); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function dist(ax,ay,bx,by){ var dx=ax-bx, dy=ay-by; return Math.sqrt(dx*dx+dy*dy); }
function simRandom(){ /* mulberry32 — deterministyczny RNG symulacji */
  S.rngState = (S.rngState + 0x6D2B79F5) >>> 0;
  var t = S.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

