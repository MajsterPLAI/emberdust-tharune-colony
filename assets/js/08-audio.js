/* Żaropył — moduł JS 8/22: 08-audio.js
   efekty dźwiękowe WebAudio i muzyka składana w kodzie.
   Klasyczny skrypt ładowany w kolejności numerów (assets/ARCHITECTURE.md). */
"use strict";
/* ---------- dźwięk: synteza WebAudio, bez plików ----------
   Budowa (młotek/piła), kroki na skale i popielisku, walka (stal, strzała,
   róg), ambient (wiatr płaskowyżu, odległe dzwonki kupców), UI (drewno).
   AudioContext startuje dopiero po geście gracza; przycisk 🔊 wycisza. */
var AC=null, masterGain=null, musicGain=null, musicVerb=null, noiseBuf=null, soundMuted=false, ambientOn=false;
var musicVol=0.55, musicDuck=false, musicTimer=null, musicStep=0, musicNextT=0, musicIntensity=0.12, lastFluteFreq=0;
/* preferencje dźwięku przeżywają odświeżenie strony (ten sam magazyn co autosave) */
var AUDIO_PREFS={muted:false,music:0.55,narrator:true};
try{
  var _ap=JSON.parse(localStorage.getItem('zaropyl-audio-prefs')||'null');
  if(_ap){
    AUDIO_PREFS.muted=!!_ap.muted;
    if(typeof _ap.music==='number') AUDIO_PREFS.music=clamp(_ap.music,0,1);
    AUDIO_PREFS.narrator=_ap.narrator!==false;
  }
}catch(e){}
soundMuted=AUDIO_PREFS.muted; musicVol=AUDIO_PREFS.music;
function saveAudioPrefs(){
  AUDIO_PREFS.muted=soundMuted; AUDIO_PREFS.music=musicVol;
  if(typeof narratorOn!=='undefined') AUDIO_PREFS.narrator=narratorOn;
  try{ localStorage.setItem('zaropyl-audio-prefs',JSON.stringify(AUDIO_PREFS)); }catch(e){}
}
var sfxLast={}, ambientTimer=null;
function audioInit(){
  if(AC){ if(AC.state==='suspended') AC.resume(); return; }
  var Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx) return;
  AC=new Ctx();
  var comp=AC.createDynamicsCompressor();
  comp.threshold.value=-18; comp.knee.value=18; comp.ratio.value=10;
  comp.attack.value=0.003; comp.release.value=0.24;
  /* głośnik telefonu podbija górę pasma — delikatny shelf zdejmuje pisk,
     nie ruszając środka, gdzie gra lutnia i głos lektora */
  var tame=AC.createBiquadFilter(); tame.type='highshelf';
  tame.frequency.value=5200; tame.gain.value=-7;
  comp.connect(tame); tame.connect(AC.destination);
  masterGain=AC.createGain(); masterGain.gain.value=soundMuted?0:0.5;
  masterGain.connect(comp);
  /* muzyka ma własną szynę: suwak niezależny od efektów,
     przyciszenie tylko pod głos lektora */
  musicGain=AC.createGain(); musicGain.gain.value=musicGainValue();
  musicGain.connect(comp);
  musicVerb=AC.createConvolver();
  var irLen=Math.floor(AC.sampleRate*1.9), ir=AC.createBuffer(2,irLen,AC.sampleRate);
  for(var ch=0;ch<2;ch++){ var id=ir.getChannelData(ch);
    for(var ii=0;ii<irLen;ii++) id[ii]=(Math.random()*2-1)*Math.pow(1-ii/irLen,2.6); }
  musicVerb.buffer=ir;
  var verbGain=AC.createGain(); verbGain.gain.value=0.20;
  musicVerb.connect(verbGain); verbGain.connect(musicGain);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
  var data=noiseBuf.getChannelData(0), last=0;
  for(var i=0;i<data.length;i++){ var w=Math.random()*2-1; last=(last+0.02*w)/1.02; data[i]=(w*0.55+last*2.2)*0.6; }
  startAmbient();
  startMusic();
}
function startAmbient(){
  if(!AC||ambientOn) return; ambientOn=true;
  /* wiatr nad płaskowyżem: filtrowany szum z wolną modulacją */
  var src=AC.createBufferSource(); src.buffer=noiseBuf; src.loop=true;
  var lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; lp.Q.value=0.6;
  var g=AC.createGain(); g.gain.value=0.045;
  var lfo=AC.createOscillator(); lfo.frequency.value=0.07;
  var lfoG=AC.createGain(); lfoG.gain.value=0.028;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  var lfo2=AC.createOscillator(); lfo2.frequency.value=0.045;
  var lfo2G=AC.createGain(); lfo2G.gain.value=190;
  lfo2.connect(lfo2G); lfo2G.connect(lp.frequency);
  src.connect(lp); lp.connect(g); g.connect(masterGain);
  src.start(); lfo.start(); lfo2.start();
  /* odległe dzwonki karawany kupieckiej i obcy śpiew wiatru w skałach */
  (function chime(){
    ambientTimer=setTimeout(chime,document.hidden?30000:(6000+Math.random()*9000));
    if(!AC||soundMuted||document.hidden) return;
    var notes=[587.33,622.25,698.46,880,932.33]; /* dzwonki w tonacji muzyki */
    var f=notes[Math.floor(Math.random()*notes.length)];
    tone(f,1.6,'sine',0.013,null,(Math.random()-0.5)*1.2,0);
  })();
}
/* ---------- muzyka: lutnia, flet i bęben, składana w kodzie ----------
   „Karawana": 32 takty 6/8 w d-moll harmonicznym (augmentowana
   sekunda Bb–Cis daje pustynny kolor), temat–wariacja–most–powrót.
   Lutnia to synteza Karplusa–Stronga (szarpana struna), flet ma
   oddech i wibrato, bęben ramowy dum/tek z shakerem. Warstwa bojowa
   (gęstszy bęben, ostinato, szybszy puls) wchodzi płynnie przy
   ataku i schodzi po nim — ta sama kompozycja, nie inny utwór. */
function musicGainValue(){
  return Math.pow(musicVol,1.6)*0.72*(musicDuck?0.35:1);
}
function setMusicVolume(v){
  musicVol=clamp(v,0,1);
  if(AC&&musicGain)
    musicGain.gain.setTargetAtTime(musicGainValue(),AC.currentTime,0.06);
}
function mtof(m){ return 440*Math.pow(2,(m-69)/12); }
function musicOut(pan){
  var g=AC.createGain();
  if(AC.createStereoPanner){
    var p=AC.createStereoPanner(); p.pan.value=pan||0;
    g.connect(p); p.connect(musicGain);
    var send=AC.createGain(); send.gain.value=0.55;
    p.connect(send); send.connect(musicVerb);
  } else { g.connect(musicGain); g.connect(musicVerb); }
  return g;
}
/* Lutnia liczona raz na ton do bufora. Wcześniej struna była pętlą
   DelayNode+filtr ze sprzężeniem, do której wpadał 60 ms szumu:
   szum krążył i sumował się do 2-4x pełnej skali (przester i pisk
   na głośniku telefonu), a dla tonów powyżej ~375 Hz opóźnienie
   krótsze niż kwant renderowania (128 próbek) fałszowało wysokość.
   Bufor z klasycznym Karplusem-Strongiem gra czysto i zawsze w tonacji. */
var luteCache={};
function luteBuffer(midi){
  if(luteCache[midi]) return luteCache[midi];
  var freq=mtof(midi), sr=AC.sampleRate, dur=1.9;
  var len=Math.floor(sr*dur), buf=AC.createBuffer(1,len,sr), d=buf.getChannelData(0);
  var N=Math.max(2,Math.round(sr/freq));
  var ring=new Float32Array(N), last=0;
  for(var i=0;i<N;i++){ var w=Math.random()*2-1; last=last*0.55+w*0.45; ring[i]=last; }
  /* tłumienie dobrane do tonu: wyższe struny gasną szybciej, jak prawdziwe */
  var damp=Math.exp(-3.4/(freq*1.15)), idx=0, peak=0;
  for(var n=0;n<len;n++){
    var cur=ring[idx], nxt=ring[(idx+1)%N];
    var v=damp*0.5*(cur+nxt);
    ring[idx]=v; d[n]=cur;
    if(Math.abs(cur)>peak) peak=Math.abs(cur);
    idx=(idx+1)%N;
  }
  var norm=peak>0?0.82/peak:1, fade=Math.floor(sr*0.06);
  for(var m=0;m<len;m++){
    var g=m>len-fade?(len-m)/fade:1;
    d[m]*=norm*g;
  }
  luteCache[midi]=buf;
  return buf;
}
function lutePluck(midi,t,vel,pan){
  var src=AC.createBufferSource(); src.buffer=luteBuffer(midi);
  /* miękki atak palca zamiast twardego szarpnięcia kostką */
  var lp=AC.createBiquadFilter(); lp.type='lowpass';
  lp.frequency.value=2600; lp.Q.value=0.4;
  var out=musicOut(pan); out.gain.value=vel*0.62;
  src.connect(lp); lp.connect(out);
  src.start(t); src.stop(t+2.0);
}
function fluteNote(midi,t,dur,vel){
  var freq=mtof(midi);
  var out=musicOut(0.12);
  var lp=AC.createBiquadFilter(); lp.type='lowpass';
  lp.frequency.value=Math.min(2400,freq*3); lp.Q.value=0.5; lp.connect(out);
  var g=AC.createGain(); g.gain.value=0; g.connect(lp);
  var o=AC.createOscillator(); o.type='sine';
  if(lastFluteFreq>0){
    o.frequency.setValueAtTime(lastFluteFreq,t);
    o.frequency.exponentialRampToValueAtTime(freq,t+0.08);
  } else o.frequency.setValueAtTime(freq,t);
  lastFluteFreq=freq;
  var o2=AC.createOscillator(); o2.type='triangle'; o2.frequency.value=freq*2;
  var g2=AC.createGain(); g2.gain.value=0.045;
  o.connect(g); o2.connect(g2); g2.connect(g);
  var vib=AC.createOscillator(); vib.frequency.value=5.1;
  var vibG=AC.createGain(); vibG.gain.setValueAtTime(0,t);
  vibG.gain.linearRampToValueAtTime(freq*0.006,t+Math.min(0.45,dur*0.6));
  vib.connect(vibG); vibG.connect(o.frequency);
  var breath=AC.createBufferSource(); breath.buffer=noiseBuf; breath.loop=true;
  var bf=AC.createBiquadFilter(); bf.type='bandpass';
  bf.frequency.value=freq*2.4; bf.Q.value=1.6;
  var bg=AC.createGain(); bg.gain.value=vel*0.05;
  breath.connect(bf); bf.connect(bg); bg.connect(lp);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(vel,t+0.14);
  g.gain.setTargetAtTime(vel*0.82,t+0.12,Math.max(0.08,dur*0.35));
  g.gain.setTargetAtTime(0.0001,t+Math.max(0.10,dur-0.16),0.07);
  o.start(t); o2.start(t); vib.start(t); breath.start(t,Math.random()*0.6);
  var stopT=t+dur+0.35;
  o.stop(stopT); o2.stop(stopT); vib.stop(stopT); breath.stop(stopT);
}
function frameDrum(kind,t,vel){
  var out=musicOut(kind==='dum'?-0.08:0.10);
  if(kind==='dum'){
    var o=AC.createOscillator(), g=AC.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(158,t);
    o.frequency.exponentialRampToValueAtTime(72,t+0.24);
    g.gain.setValueAtTime(vel,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.34);
    o.connect(g); g.connect(out); o.start(t); o.stop(t+0.4);
    var n=AC.createBufferSource(); n.buffer=noiseBuf; n.loop=true;
    var nf=AC.createBiquadFilter(); nf.type='lowpass'; nf.frequency.value=900;
    var ng=AC.createGain(); ng.gain.setValueAtTime(vel*0.35,t);
    ng.gain.exponentialRampToValueAtTime(0.0001,t+0.09);
    n.connect(nf); nf.connect(ng); ng.connect(out);
    n.start(t,Math.random()*0.6); n.stop(t+0.12);
  } else if(kind==='tek'){
    var n2=AC.createBufferSource(); n2.buffer=noiseBuf; n2.loop=true;
    var f2=AC.createBiquadFilter(); f2.type='bandpass';
    f2.frequency.value=1450; f2.Q.value=1.1;
    var g3=AC.createGain(); g3.gain.setValueAtTime(vel,t);
    g3.gain.exponentialRampToValueAtTime(0.0001,t+0.075);
    n2.connect(f2); f2.connect(g3); g3.connect(out);
    n2.start(t,Math.random()*0.6); n2.stop(t+0.1);
    var o3=AC.createOscillator(), g4=AC.createGain();
    o3.type='sine'; o3.frequency.value=330;
    g4.gain.setValueAtTime(vel*0.4,t);
    g4.gain.exponentialRampToValueAtTime(0.0001,t+0.07);
    o3.connect(g4); g4.connect(out); o3.start(t); o3.stop(t+0.1);
  } else { /* grzechotka */
    var n3=AC.createBufferSource(); n3.buffer=noiseBuf; n3.loop=true;
    var f3=AC.createBiquadFilter(); f3.type='bandpass'; f3.frequency.value=3800; f3.Q.value=0.8;
    var g5=AC.createGain(); g5.gain.setValueAtTime(0,t);
    g5.gain.linearRampToValueAtTime(vel,t+0.018);
    g5.gain.exponentialRampToValueAtTime(0.0001,t+0.07);
    n3.connect(f3); f3.connect(g5); g5.connect(out);
    n3.start(t,Math.random()*0.6); n3.stop(t+0.1);
  }
}
/* Kompozycja „Karawana": 32 takty 6/8 w d-moll harmonicznym, cztery
   części — temat, wariacja z ozdobnikami, jaśniejszy most w F-dur
   (lutnia prowadzi, flet harmonizuje) i powrót tematu z cichym
   oddechem przed finałem. Tempo żwawe (ósemka 0,27 s), bęben
   galopuje dum–tek, shaker trzyma puls także w spokoju, bas lutni
   chodzi korzeń–kwinta–dźwięk prowadzący. Warstwa bojowa dokłada
   gęsty bęben, ostinato i flet oktawę wyżej — ten sam utwór, więcej ognia. */
var MUSIC_CHORDS=[
  /* A: temat */        [50,57,62,65],[50,57,62,65],[46,53,58,62],[43,50,55,58],
                        [50,57,62,65],[46,53,58,62],[43,50,55,58],[45,52,57,61],
  /* A2: wariacja */    [50,57,62,65],[50,57,62,65],[46,53,58,62],[43,50,55,58],
                        [53,57,60,65],[46,53,58,62],[43,50,55,58],[45,52,57,61],
  /* B: most w F */     [53,57,60,65],[53,57,60,65],[46,53,58,62],[53,57,60,65],
                        [43,50,55,58],[50,57,62,65],[46,53,58,62],[45,52,57,61],
  /* A3: powrót */      [50,57,62,65],[50,57,62,65],[46,53,58,62],[43,50,55,58],
                        [50,57,62,65],[50,57,62,65],[45,52,57,61],[50,57,62,65]
];
/* melodia prowadząca: [takt, ósemka, midi, długość w ósemkach] */
var MUSIC_LEAD=[
  [0,0,74,3],[0,3,73,1],[0,4,74,2],  [1,0,77,3],[1,3,76,1],[1,4,74,2],
  [2,0,70,3],[2,3,69,3],              [3,0,67,2],[3,2,70,2],[3,4,69,2],
  [4,0,74,3],[4,3,73,1],[4,4,74,2],  [5,0,70,2],[5,2,74,2],[5,4,73,2],
  [6,0,70,3],[6,3,69,1],[6,4,67,2],  [7,0,69,3],[7,3,73,3],
  [8,0,74,1],[8,1,74,1],[8,2,77,2],[8,4,76,2],
  [9,0,77,1],[9,1,79,1],[9,2,81,2],[9,4,79,2],
  [10,0,77,3],[10,3,74,3],            [11,0,70,2],[11,2,73,2],[11,4,74,2],
  [12,0,77,2],[12,2,76,2],[12,4,74,2],[13,0,70,2],[13,2,74,2],[13,4,77,2],
  [14,0,76,3],[14,3,73,1],[14,4,74,2],[15,0,69,2],[15,2,73,2],[15,4,76,2],
  [16,0,77,3],[16,3,81,3],            [17,0,79,2],[17,2,77,2],[17,4,76,2],
  [18,0,74,3],[18,3,77,3],            [19,0,76,2],[19,2,74,2],[19,4,73,2],
  [20,0,70,3],[20,3,74,3],            [21,0,69,2],[21,2,73,2],[21,4,74,2],
  [22,0,70,2],[22,2,69,2],[22,4,67,2],[23,0,69,6],
  [24,0,74,3],[24,3,73,1],[24,4,74,2],[25,0,77,3],[25,3,76,1],[25,4,74,2],
  [26,0,70,3],[26,3,69,3],            [27,0,67,2],[27,2,70,2],[27,4,69,2],
  [28,0,74,6],                        [30,0,69,2],[30,2,73,2],[30,4,76,2],
  [31,0,74,6]
];
var MUSIC_STEP=0.27; /* bieżąca długość ósemki (boju trochę szybciej) */
function musicTargetIntensity(){
  if(typeof S==='undefined'||!S||!S.started||S.paused||S.over) return 0.12;
  if(S.alarm||(S.raiders&&S.raiders.length>0)||(S.worm&&S.worm.state==='hunt')) return 1;
  if(S.raidWarned) return 0.55;
  if(S.queue&&S.queue.length) return 0.30; /* budowa = więcej życia w muzyce */
  return 0.16;
}
function scheduleMusicStep(step,t){
  var bar=Math.floor(step/6)%32, beat=step%6;
  var chord=MUSIC_CHORDS[bar], next=MUSIC_CHORDS[(bar+1)%32];
  var inten=musicIntensity;
  var combat=clamp((inten-0.22)/0.78,0,1);
  var section=Math.floor(bar/8);            /* 0 temat, 1 wariacja, 2 most, 3 powrót */
  var breakdown=(bar===28||bar===29)&&combat<0.4; /* oddech przed finałem */
  var build=bar===30;
  /* frazowa dynamika: crescendo przez część, kulminacja w moście */
  var swell=(0.84+0.26*Math.sin(Math.PI*((bar%8)+beat/6)/8))*(section===2?1.10:1);
  if(breakdown) swell*=0.55;
  if(build) swell*=1.12;
  var sd=MUSIC_STEP;
  /* --- lutnia: bas chodzi, arpeggio tańczy, akord na początku części --- */
  if(beat===0){
    lutePluck(chord[0],t,0.46*swell*(1+combat*0.3),-0.10);
    if(bar%8===0||bar===31){ /* rozłożony akord jak uderzenie w struny */
      lutePluck(chord[1],t+0.02,0.30*swell,-0.16);
      lutePluck(chord[2],t+0.04,0.28*swell,-0.05);
      lutePluck(chord[3],t+0.06,0.26*swell,0.05);
    }
  }
  if(beat===3&&!breakdown) lutePluck(chord[1],t,0.34*swell*(1+combat*0.25),-0.10);
  if(beat===5&&!breakdown){ /* dźwięk prowadzący do następnego akordu */
    var lead=next[0]+(next[0]>chord[0]?-1:(next[0]<chord[0]?1:7));
    lutePluck(lead,t,0.24*swell,-0.08);
  }
  var arpPat=section%2===0?[2,3,2,1,3,2]:[3,2,1,2,3,1];
  if(beat!==0&&beat!==3){
    var sparse=breakdown||(beat===1&&section===0&&bar%2===1&&combat<0.3);
    if(!sparse)
      lutePluck(chord[arpPat[beat]]+12,t,[0,0.20,0.26,0,0.22,0.18][beat]*swell*(0.85+combat*0.5),-0.18);
  }
  /* synkopowane echo na „i" po drugiej ósemce — w wariacji, moście i boju */
  if(beat===2&&(section===1||section===2||combat>0.35)&&!breakdown)
    lutePluck(chord[3]+12,t+sd/2,0.15*swell*(0.7+combat*0.6),0.14);
  if(combat>0.25&&beat%2===0) /* bojowe ostinato w rejestrze basu */
    lutePluck(chord[0]+12,t,0.20*combat,-0.06);
  /* --- melodia: flet prowadzi, w moście lutnia przejmuje temat --- */
  for(var i=0;i<MUSIC_LEAD.length;i++){
    var n=MUSIC_LEAD[i];
    if(n[0]!==bar||n[1]!==beat) continue;
    var dur=n[3]*sd*0.96, vel=(0.105+combat*0.035)*swell;
    if(section===2&&combat<0.6){
      lutePluck(n[2],t,0.42*swell,0.10);
      if(n[3]>=2) lutePluck(n[2],t+sd*1.5,0.16*swell,0.16); /* echo karawany */
      fluteNote(n[2]-4,t,dur,vel*0.55);                      /* harmonia tercją niżej */
    } else {
      /* ozdobnik przed długą nutą w wariacji i powrocie */
      if(n[3]>=3&&section!==0&&combat<0.6)
        fluteNote(n[2]+2,t,dur*0.32,vel*0.5);
      fluteNote(n[2],t+(n[3]>=3&&section!==0?0.07:0),dur,vel);
      if(section===1&&n[3]>=3) /* odpowiedź lutni: ta sama nuta, ciszej, po chwili */
        lutePluck(n[2]-12,t+sd*2,0.20*swell,0.18);
      if(combat>0.55&&n[3]>=3) /* w boju flet śpiewa oktawę wyżej */
        fluteNote(n[2]+12,t+sd*2,sd*0.9,0.045*combat);
    }
  }
  /* --- bęben ramowy: galop karawany, shaker trzyma puls --- */
  var peace=1-combat*0.45;
  if(!breakdown){
    if(beat===0) frameDrum('dum',t,(0.36*peace+0.30*combat)*swell);
    if(beat===3) frameDrum('tek',t,(0.16*peace+0.22*combat)*swell);
    if(beat===5&&(section>0||bar%2===1||combat>0.2))
      frameDrum('dum',t,(0.13*peace+0.18*combat)*swell);
    if(beat===2&&(section===1||section===2||combat>0.3))
      frameDrum('tek',t,(0.11*peace+0.16*combat)*swell);
    if(beat===4&&combat>0.25) frameDrum('tek',t,0.18*combat);
    if(beat===1&&combat>0.45) frameDrum('dum',t,0.16*combat);
    /* shaker: każda ósemka, akcent na mocnych, w boju też na „i" */
    frameDrum('shaker',t,((beat%3===0?0.026:0.015)*peace+0.030*combat)*swell);
    if(combat>0.4||section===2)
      frameDrum('shaker',t+sd/2,(0.012*peace+0.020*combat)*swell);
    /* przejście bębna na końcu każdej części */
    if(bar%8===7&&beat>=3){
      frameDrum('tek',t,0.10+0.05*(beat-3)+0.10*combat);
      frameDrum('tek',t+sd/2,0.13+0.05*(beat-3)+0.10*combat);
    }
    if(build&&beat%2===0) frameDrum('dum',t,0.20+0.06*beat);
  } else if(beat===0) {
    frameDrum('dum',t,0.16); /* w oddechu tylko serce bębna */
  }
}
function startMusic(){
  if(!AC||musicTimer) return;
  musicNextT=AC.currentTime+0.08;
  /* rekurencyjny timer zamiast stałego interwału: widoczna gra
     planuje nuty co 80 ms, schowana karta budzi się tylko co
     sekundę, żeby sprawdzić powrót — telefon nie pracuje w tle */
  var tick=function(){
    musicTimer=setTimeout(tick,document.hidden?1000:80);
    if(!AC) return;
    var target=musicTargetIntensity();
    musicIntensity+=(target-musicIntensity)*0.075;
    if(document.hidden||AC.state!=='running'){
      musicNextT=AC.currentTime+0.08;
      return;
    }
    if(musicNextT<AC.currentTime-0.05) musicNextT=AC.currentTime+0.05;
    var guard=0;
    while(musicNextT<AC.currentTime+0.45&&guard++<4){
      /* bojowe tempo odrobinę szybsze — puls przyspiesza z zagrożeniem */
      MUSIC_STEP=0.27-0.028*clamp((musicIntensity-0.22)/0.78,0,1);
      if(musicVol>0.005) scheduleMusicStep(musicStep,musicNextT);
      musicStep=(musicStep+1)%192;
      musicNextT+=MUSIC_STEP;
    }
  };
  musicTimer=setTimeout(tick,80);
}
function panVolFor(x,y){
  if(x==null||typeof iso!=='function') return {pan:0,vol:1};
  try{
    var c=iso(x,y), sx=c[0]*(cam?cam.zoom:1)+(cam?cam.tx:0), sy=c[1]*(cam?cam.zoom:1)+(cam?cam.ty:0);
    var pan=clamp((sx/STAGE_W)*2-1,-0.85,0.85);
    var dx=sx-STAGE_W/2, dy=sy-STAGE_H/2;
    var d=Math.sqrt(dx*dx+dy*dy)/Math.max(STAGE_W,STAGE_H);
    return {pan:pan,vol:clamp(1.15-d*1.15,0.12,1)};
  }catch(e){ return {pan:0,vol:1}; }
}
function outNode(pan,vol){
  var g=AC.createGain(); g.gain.value=vol;
  if(AC.createStereoPanner){ var p=AC.createStereoPanner(); p.pan.value=pan||0; g.connect(p); p.connect(masterGain); }
  else g.connect(masterGain);
  return g;
}
function tone(freq,dur,type,vol,slideTo,pan,delay){
  if(!AC||soundMuted) return;
  var t0=AC.currentTime+(delay||0);
  var o=AC.createOscillator(), g=outNode(pan,0);
  o.type=type||'sine'; o.frequency.setValueAtTime(freq,t0);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t0+dur);
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(vol,t0+Math.min(0.02,dur*0.25));
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g); o.start(t0); o.stop(t0+dur+0.05);
}
function noiseHit(dur,freq,type,vol,pan,delay,q){
  if(!AC||soundMuted) return;
  var t0=AC.currentTime+(delay||0);
  var src=AC.createBufferSource(); src.buffer=noiseBuf; src.loop=true;
  src.playbackRate.value=0.8+Math.random()*0.45;
  var f=AC.createBiquadFilter(); f.type=type||'bandpass'; f.frequency.value=freq; f.Q.value=q||0.9;
  var g=outNode(pan,0);
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(vol,t0+0.008);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  src.connect(f); f.connect(g); src.start(t0,Math.random()*0.7); src.stop(t0+dur+0.05);
}
var SFX_MIN={stepStone:0.14,stepSand:0.14,hammer:0.18,saw:0.34,harvest:0.4,ui:0.03,sword:0.09,shield:0.09,arrow:0.09};
var sfxVoices=[];
function sfx(name,x,y,volMul){
  if(!AC||soundMuted) return;
  var now=performance.now()/1000, min=SFX_MIN[name]||0.05;
  if(sfxLast[name]&&now-sfxLast[name]<min) return;
  sfxVoices=sfxVoices.filter(function(t){return now-t<0.25;});
  if(sfxVoices.length>=10&&name!=='alarm'&&name!=='horn') return;
  sfxVoices.push(now);
  sfxLast[name]=now;
  var pv=panVolFor(x,y), pan=pv.pan, v=pv.vol*(volMul==null?1:volMul);
  var rnd=0.92+Math.random()*0.16;
  if(name==='ui'){ noiseHit(0.05,1500,'bandpass',0.06*v,pan,0,1.4); tone(520*rnd,0.07,'triangle',0.055*v,380,pan,0); }
  else if(name==='select'){ tone(660*rnd,0.09,'sine',0.04*v,880,pan,0); }
  else if(name==='place'){ noiseHit(0.13,320,'lowpass',0.30*v,pan,0,0.7); tone(150*rnd,0.16,'sine',0.22*v,82,pan,0); noiseHit(0.05,1800,'bandpass',0.07*v,pan,0.01,2); }
  else if(name==='error'){ tone(170,0.20,'triangle',0.09*v,128,pan,0); tone(128,0.24,'triangle',0.08*v,96,pan,0.10); }
  else if(name==='demolish'){ noiseHit(0.55,520,'lowpass',0.34*v,pan,0,0.6); noiseHit(0.4,1500,'bandpass',0.12*v,pan,0.05,1); tone(96,0.5,'sine',0.24*v,48,pan,0.02); }
  else if(name==='hammer'){ noiseHit(0.06,1400*rnd,'bandpass',0.13*v,pan,0,1.6); tone(235*rnd,0.10,'triangle',0.13*v,140,pan,0); }
  else if(name==='saw'){ noiseHit(0.34,760*rnd,'bandpass',0.055*v,pan,0,2.6); noiseHit(0.30,980*rnd,'bandpass',0.045*v,pan,0.17,2.6); }
  else if(name==='stepStone'){ noiseHit(0.055,950*rnd,'bandpass',0.045*v,pan,0,1.1); tone(170*rnd,0.05,'sine',0.03*v,120,pan,0); }
  else if(name==='stepSand'){ noiseHit(0.11,620*rnd,'lowpass',0.08*v,pan,0,0.8); }
  else if(name==='pickup'){ noiseHit(0.12,640,'bandpass',0.11*v,pan,0,1.6); tone(300*rnd,0.14,'triangle',0.06*v,210,pan,0); }
  else if(name==='deliver'){ noiseHit(0.14,420,'lowpass',0.22*v,pan,0,0.8); tone(180*rnd,0.16,'sine',0.16*v,105,pan,0); }
  else if(name==='splash'){ noiseHit(0.30,900,'bandpass',0.11*v,pan,0,0.7); noiseHit(0.22,1700,'bandpass',0.035*v,pan,0.04,0.7); }
  else if(name==='coin'){ tone(1175,0.22,'sine',0.06*v,null,pan,0); tone(1568,0.30,'sine',0.05*v,null,pan,0.07); }
  else if(name==='harvest'){ noiseHit(0.20,1250*rnd,'bandpass',0.06*v,pan,0,1.8); noiseHit(0.16,1700*rnd,'bandpass',0.035*v,pan,0.09,2); }
  else if(name==='complete'){ [392,523.25,659.25].forEach(function(f,i){ tone(f,0.55,'triangle',0.11*v,null,pan,i*0.11); }); tone(1046.5,0.8,'sine',0.05*v,null,pan,0.34); noiseHit(0.2,800,'bandpass',0.04*v,pan,0,1); }
  else if(name==='sword'){ noiseHit(0.14,2200*rnd,'bandpass',0.07*v,pan,0,1.2); tone(1560*rnd,0.22,'triangle',0.035*v,1420,pan,0.03); }
  else if(name==='shield'){ tone(620*rnd,0.30,'triangle',0.08*v,560,pan,0); tone(940*rnd,0.22,'sine',0.06*v,830,pan,0); noiseHit(0.10,1400,'bandpass',0.08*v,pan,0,1.6); }
  else if(name==='arrow'){ noiseHit(0.24,1900,'bandpass',0.07*v,pan,0,1.8); }
  else if(name==='horn'){ [196,294].forEach(function(f){ tone(f,1.15,'triangle',0.11*v,f*1.01,pan,0); tone(f*2,0.9,'sine',0.03*v,f*2.02,pan,0); }); noiseHit(0.5,600,'bandpass',0.03*v,pan,0,1); }
  else if(name==='worm'){ tone(44,1.8,'sine',0.42*v,31,pan,0); noiseHit(1.5,130,'lowpass',0.30*v,pan,0,0.7); }
  else if(name==='alarm'){ tone(740,0.16,'triangle',0.10*v,null,pan,0); tone(740,0.16,'triangle',0.10*v,null,pan,0.22); }
  else if(name==='win'){ [392,523.25,659.25,783.99].forEach(function(f,i){ tone(f,1.1,'triangle',0.13*v,null,pan,i*0.16); }); tone(1046.5,1.6,'sine',0.10*v,null,pan,0.68); }
  else if(name==='lose'){ [392,349.23,311.13,261.63].forEach(function(f,i){ tone(f,1.0,'triangle',0.12*v,f*0.99,pan,i*0.24); }); }
}
document.addEventListener('pointerdown',function(){ audioInit(); },true);
document.addEventListener('keydown',function(){ audioInit(); },true);
document.addEventListener('click',function(ev){
  var b=ev.target&&ev.target.closest?ev.target.closest('button'):null;
  if(b&&b.id!=='btnSound') sfx('ui');
},true);


