"use strict";
// Audible annunciations, synthesized from scratch: no recorded voice or
// tone is shipped (CONTRIBUTING: no proprietary sounds). Voice alerts are
// a small formant synthesizer over the alert vocabulary of the Pilot's
// Guide (190-00498-04 Rev. A App. A p.478, sec.6 Tables 6-6/6-11, sec.2
// altitude/minimums, sec.7 AP disconnect); tones are plain oscillators
// with the guide's timing where it gives one and [U] where it does not.
// Everything renders to PCM here, in plain JS, so the same code plays in
// the browser shell, is handed to package hosts, and is testable in Node.
//
// What fires when is core logic (state.js/svt.js/bezel.js); this file is
// only the catalogue, the queue they push to, and the synthesis.

// --- Catalogue: every audible annunciation the guide describes for the
// systems this trainer models. `src` is the guide page/table; phrases in
// quotes are the guide's own wording.
const AUDIO_CATALOGUE=[
 {id:"minimums",kind:"voice",text:"Minimums, minimums",src:"p.76, App.A p.478"},
 {id:"vertical-track",kind:"voice",text:"Vertical track",src:"App.A p.478 (1 min to TOD, VNV on)"},
 {id:"traffic",kind:"voice",text:"Traffic",src:"p.70, p.330 (TIS); TAS says it twice, p.340"},
 {id:"traffic-na",kind:"voice",text:"Traffic not available",src:"App.A p.478; TIS wording p.330"},
 {id:"terrain-warning",kind:"voice",text:"Warning; Terrain, Terrain",src:"Table 6-6 (Terrain-SVS)"},
 {id:"obstacle-warning",kind:"voice",text:"Warning; Obstacle, Obstacle",src:"Table 6-6"},
 {id:"terrain-caution",kind:"voice",text:"Caution; Terrain, Terrain",src:"Table 6-6"},
 {id:"obstacle-caution",kind:"voice",text:"Caution; Obstacle, Obstacle",src:"Table 6-6"},
 {id:"pull-up",kind:"voice",text:"Pull up",src:"Table 6-11 (TAWS EDR warning)"},
 {id:"terrain-ahead-pull-up",kind:"voice",text:"Terrain ahead, pull up; Terrain ahead, pull up",src:"Table 6-11 default"},
 {id:"obstacle-ahead-pull-up",kind:"voice",text:"Obstacle ahead, pull up; Obstacle ahead, pull up",src:"Table 6-11 default"},
 {id:"terrain-ahead",kind:"voice",text:"Terrain ahead; Terrain ahead",src:"Table 6-11 default"},
 {id:"obstacle-ahead",kind:"voice",text:"Obstacle ahead; Obstacle ahead",src:"Table 6-11 default"},
 {id:"too-low-terrain",kind:"voice",text:"Too low, terrain",src:"Table 6-11 (PDA/NCR alt)"},
 {id:"five-hundred",kind:"voice",text:"Five hundred",src:"p.324 (TAWS, no annunciation)"},
 {id:"sink-rate",kind:"voice",text:"Sink rate",src:"Table 6-11 (EDR caution)"},
 {id:"dont-sink",kind:"voice",text:"Don't sink",src:"Table 6-11 default (NCR)"},
 {id:"terrain-test-ok",kind:"voice",text:"Terrain system test OK",src:"Table 6-8"},
 {id:"terrain-failure",kind:"voice",text:"Terrain system failure",src:"Table 6-8/6-9"},
 {id:"terrain-na",kind:"voice",text:"Terrain system not available",src:"Table 6-9"},
 {id:"terrain-available",kind:"voice",text:"Terrain system available",src:"Table 6-9"},
 {id:"taws-test-ok",kind:"voice",text:"TAWS system test OK",src:"Table 6-13"},
 {id:"taws-failure",kind:"voice",text:"TAWS system failure",src:"Table 6-13"},
 {id:"taws-na",kind:"voice",text:"TAWS not available",src:"sec.6 TAWS status"},
 {id:"taws-available",kind:"voice",text:"TAWS available",src:"sec.6 TAWS status"},
 {id:"tas-test-passed",kind:"voice",text:"TAS system test passed",src:"sec.6 TAS test"},
 {id:"tas-test-failed",kind:"voice",text:"TAS system test failed",src:"sec.6 TAS test"},
 {id:"cas-warning",kind:"tone",text:"Continuous tone until acknowledged",src:"App.A p.474 (LOW VOLTS inhibited on ground)"},
 {id:"cas-caution",kind:"tone",text:"Single tone",src:"App.A p.474-475"},
 {id:"alt-alert",kind:"tone",text:"Altitude alert tone (1000 ft to go; leaving +/-200 ft)",src:"p.76 (GFC 700 only)"},
 {id:"ap-disconnect",kind:"tone",text:"AP disconnect alert (manual 2 s; automatic until acknowledged)",src:"p.378"},
 {id:"ann-test",kind:"tone",text:"Annunciation test tone",src:"sec.3 ANN TEST softkey"},
 {id:"marker",kind:"tone",text:"Marker beacon tones O/M/I",src:"sec.4 marker receiver; AIM patterns"},
 {id:"nav-ident",kind:"tone",text:"NAV Morse identifier",src:"sec.4 NAV VOL/ID"},
 {id:"stall",kind:"tone",text:"Stall warning horn (aircraft, not G1000)",src:"POH; guide p.463 muting note"},
];
const audioCatalogue=()=>AUDIO_CATALOGUE.map(a=>({...a}));

// --- Event queue. Core pushes {id,kind,text,prio,at}; the shell (or a
// package host) drains and plays. Continuous sounds (CAS warning tone,
// automatic AP disconnect, marker, Morse ident, stall horn) are not
// queued: audioChannels() in state.js reports what should be sounding
// now, and the player gates oscillators on it.
let _audioQ=[];
function audioPush(ev){ if(_audioQ.length>24)_audioQ.splice(0,_audioQ.length-24);
 _audioQ.push({prio:1,...ev}); return ev; }
function audioSay(id,text,opts={}){ return audioPush({id,kind:"voice",text:text||id,...opts}); }
function audioTone(id,opts={}){ return audioPush({id,kind:"tone",...opts}); }
function drainAudioEvents(){ const q=_audioQ; _audioQ=[]; return q; }
function peekAudioEvents(){ return _audioQ.slice(); }
function clearAudioEvents(){ _audioQ=[]; }

// --- Formant voice -------------------------------------------------------
// Phonemes: [F1,F2,F3] Hz (male), duration s, kind. Vowel formants are
// the usual Peterson/Barney-style averages; consonants are approximations
// [I] -- the guide gives words, not acoustics. Female voice: higher f0
// and formants scaled up, as the guide's MALE/FEMALE setup choice
// (App.A p.478) implies a different voice, not just a pitch shift.
const PH={
 IY:{f:[270,2290,3010],d:.11,k:"v"},IH:{f:[390,1990,2550],d:.09,k:"v"},
 EH:{f:[530,1840,2480],d:.10,k:"v"},AE:{f:[660,1720,2410],d:.13,k:"v"},
 AA:{f:[730,1090,2440],d:.12,k:"v"},AO:{f:[570,840,2410],d:.13,k:"v"},
 UH:{f:[440,1020,2240],d:.09,k:"v"},UW:{f:[300,870,2240],d:.12,k:"v"},
 AH:{f:[640,1190,2390],d:.09,k:"v"},ER:{f:[490,1350,1690],d:.12,k:"v"},
 AY:{f:[730,1090,2440],g:[390,1990,2550],d:.17,k:"v"},
 AW:{f:[730,1090,2440],g:[440,1020,2240],d:.17,k:"v"},
 OY:{f:[570,840,2410],g:[390,1990,2550],d:.17,k:"v"},
 EY:{f:[530,1840,2480],g:[390,1990,2550],d:.15,k:"v"},
 OW:{f:[570,840,2410],g:[440,1020,2240],d:.15,k:"v"},
 M:{f:[250,1000,2200],d:.08,k:"n"},N:{f:[250,1400,2400],d:.07,k:"n"},
 NG:{f:[250,1200,2300],d:.09,k:"n"},
 L:{f:[360,1300,2600],d:.08,k:"l"},R:{f:[470,1200,1700],d:.09,k:"l"},
 W:{f:[300,700,2200],d:.08,k:"l"},Y:{f:[270,2100,2900],d:.07,k:"l"},
 S:{f:[0,6000,8000],d:.13,k:"f"},Z:{f:[0,5000,7500],d:.11,k:"fv"},
 SH:{f:[0,3500,6000],d:.14,k:"f"},ZH:{f:[0,3000,5500],d:.12,k:"fv"},
 F:{f:[0,5500,7500],d:.11,k:"f"},V:{f:[300,1200,2400],d:.09,k:"fv"},
 TH:{f:[0,6000,8000],d:.10,k:"f"},DH:{f:[300,1400,2400],d:.08,k:"fv"},
 HH:{f:[500,1500,2500],d:.07,k:"h"},
 P:{f:[0,1200,2400],d:.09,k:"s"},B:{f:[250,1000,2300],d:.08,k:"sv"},
 T:{f:[0,1800,2800],d:.09,k:"s"},D:{f:[250,1400,2500],d:.08,k:"sv"},
 K:{f:[0,1500,2500],d:.10,k:"s"},G:{f:[250,1300,2400],d:.09,k:"sv"},
 CH:{f:[0,3500,6000],d:.15,k:"f"},JH:{f:[300,2500,3500],d:.13,k:"fv"},
};
// The alert vocabulary, spelled phonetically. Anything outside it is
// skipped word by word rather than guessed at.
const WORDS={
 minimums:"M IH N AH M AH M Z",vertical:"V ER T IH K AH L",track:"T R AE K",
 traffic:"T R AE F IH K",not:"N AA T",available:"AH V EY L AH B AH L",
 warning:"W AO R N IH NG",caution:"K AO SH AH N",terrain:"T EH R EY N",
 obstacle:"AA B S T AH K AH L",pull:"P UH L",up:"AH P",ahead:"AH HH EH D",
 sink:"S IH NG K",rate:"R EY T","don't":"D OW N T",too:"T UW",low:"L OW",
 five:"F AY V",hundred:"HH AH N D R AH D",system:"S IH S T AH M",
 test:"T EH S T",ok:"OW K EY",failure:"F EY L Y ER",taws:"T AO Z",
 tas:"T AE S",advisory:"AE D V AY Z ER IY",passed:"P AE S T",failed:"F EY L D",tis:"T IH S",
 stall:"S T AO L",altitude:"AE L T AH T UW D",
};
function voicePhonemes(text){
 const out=[];
 for(const raw of String(text).toLowerCase().split(/[\s;]+/)){
  const w=raw.replace(/[^a-z']/g,""); if(!w)continue;
  if(w.endsWith(",")){}
  const ph=WORDS[w]; if(!ph)continue;
  ph.split(" ").forEach((p,i)=>out.push({p,wordStart:i===0}));
  if(/[,;]$/.test(raw))out.push({p:"_",pause:.16});
 }
 return out;
}
// Render one phrase to mono PCM. Deterministic (seeded noise), so tests
// can assert on it and hosts can cache by text+gender.
function renderVoice(text,opts={}){
 const sr=opts.sampleRate||22050,female=/^f/i.test(opts.gender||"FEMALE");
 const f0base=female?196:112,fscale=female?1.16:1;
 const seq=voicePhonemes(text);
 const total=seq.reduce((a,s)=>a+(s.pause||PH[s.p].d),0)+.08;
 const out=new Float32Array(Math.ceil(total*sr));
 // Klatt-style cascade of three two-pole resonators.
 const R=[.0,.0,.0],A=[0,0,0],B=[0,0,0],C=[0,0,0],y1=[0,0,0],y2=[0,0,0];
 const bw=[90,110,170];
 function setFormants(f){ for(let i=0;i<3;i++){ const fr=Math.min(f[i]*fscale,sr*.46);
   R[i]=Math.exp(-Math.PI*bw[i]/sr);
   B[i]=2*R[i]*Math.cos(2*Math.PI*fr/sr); C[i]=-R[i]*R[i];
   A[i]=1-B[i]-C[i]; } }
 let seed=22222; const noise=()=>{ seed=(seed*1103515245+12345)&0x7fffffff;
   return seed/0x40000000-1; };
 let phase=0,lp=0,prevF=null,idx=0,wordIdx=-1;
 const words=seq.filter(s=>s.wordStart).length||1;
 for(const s of seq){
  if(s.p==="_"){ idx+=Math.round(s.pause*sr); prevF=null; continue; }
  const ph=PH[s.p],n=Math.round(ph.d*sr);
  if(s.wordStart)wordIdx++;
  // Pitch: declination across the phrase, small accent on each word.
  const decl=1-.12*(wordIdx/Math.max(words-1,1)||0);
  for(let i=0;i<n&&idx<out.length;i++,idx++){
   const t=i/n;
   // Formants glide from the previous phoneme (or to a diphthong target).
   const from=prevF||ph.f,to=ph.g&&t>.45?ph.g:ph.f,gt=ph.g?t:Math.min(t/.45,1);
   const f=[0,1,2].map(j=>from[j]+(to[j]-from[j])*(ph.g?gt:gt*gt*(3-2*gt)));
   if(i%16===0)setFormants(f.map(v=>Math.max(v,120)));
   const accent=s.wordStart?1+.06*Math.sin(Math.PI*Math.min(t*1.4,1)):1;
   const f0=f0base*decl*accent*(ph.k==="v"?1:.96);
   phase+=f0/sr; if(phase>=1)phase-=1;
   // Glottal-ish source: pulse train through a one-pole tilt filter.
   const pulse=phase<f0/sr?1:0;
   lp+=.32*((pulse?1:-.12)-lp);
   let src=0,amp=1;
   if(ph.k==="v"||ph.k==="n"||ph.k==="l"){ src=lp*2.4; amp=ph.k==="v"?1:ph.k==="n"?.55:.7; }
   else if(ph.k==="fv"||ph.k==="sv"){ src=lp*1.1+noise()*.35; amp=.8; }
   else if(ph.k==="f"){ src=noise()*.9; amp=.75; }
   else if(ph.k==="h"){ src=noise()*.4+lp*.8; amp=.7; }
   else if(ph.k==="s"){ // closure, then burst/aspiration
     src=t<.55?0:noise()*(t<.7?1:.45); amp=.9; }
   // Fricatives bypass the low formants: shape noise by a crude
   // one-pole highpass whose corner follows F2 instead.
   let x=src;
   if(ph.k==="f"||ph.k==="h"){ x=src; }
   else for(let j=0;j<3;j++){ const y=A[j]*x+B[j]*y1[j]+C[j]*y2[j];
     y2[j]=y1[j]; y1[j]=y; x=y; }
   const env=Math.min(i/(sr*.012),1)*Math.min((n-i)/(sr*.015),1);
   out[idx]=x*amp*Math.max(env,0);
  }
  prevF=ph.g||ph.f;
 }
 // Normalize to a sane peak; leave headroom for the player's gain.
 let peak=0; for(const v of out)peak=Math.max(peak,Math.abs(v));
 if(peak>0){ const g=.82/peak; for(let i=0;i<out.length;i++)out[i]*=g; }
 return out;
}

// --- Tones ---------------------------------------------------------------
function tonePcm(freq,dur,sr=22050,shape="sine"){
 const n=Math.round(dur*sr),out=new Float32Array(n);
 for(let i=0;i<n;i++){ const t=i/sr,env=Math.min(i/(sr*.01),1)*Math.min((n-i)/(sr*.03),1);
  const ph=2*Math.PI*freq*t;
  out[i]=env*.6*(shape==="square"?Math.sign(Math.sin(ph))*.55:Math.sin(ph)); }
 return out;
}
function patternPcm(freq,segments,sr=22050){ // segments: [onSec,offSec][]
 const total=segments.reduce((a,s)=>a+s[0]+s[1],0),out=new Float32Array(Math.round(total*sr));
 let at=0;
 for(const[on,off]of segments){ const seg=tonePcm(freq,on,sr);
   out.set(seg,at); at+=Math.round((on+off)*sr); }
 return out;
}
// One-shot tone events by catalogue id. Frequencies/durations the guide
// does not state are [U]: chosen plain and distinct, not claimed exact.
function renderTone(id,sr=22050){
 switch(id){
  case "cas-caution": return tonePcm(880,.45,sr);
  case "alt-alert": return tonePcm(1046,.35,sr);
  case "ann-test": return tonePcm(880,.7,sr);
  case "ap-disconnect": // 2 s manual alert [p.378]; pattern [U]
   return patternPcm(740,[[.18,.12],[.18,.12],[.18,.12],[.18,.12],[.18,.12],[.18,.12],[.18,0]],sr);
  default: return tonePcm(880,.3,sr);
 }
}
// Continuous channels, rendered as seamless loops for the player.
// Marker patterns are the standard AIM ones (outer 400 Hz dashes,
// middle 1300 Hz dot/dash, inner 3000 Hz dots); the guide names the
// three tones (sec.4) without frequencies.
function renderChannelLoop(kind,sr=22050){
 switch(kind){
  case "cas-warning": return tonePcm(950,1,sr); // continuous [App.A]
  case "cas-warning-chime": return patternPcm(950,[[.35,1.65]],sr); // DA40: chime every 2 s [AFMS]
  case "ap-disconnect-auto":
   return patternPcm(740,[[.18,.12],[.18,.12],[.18,.12],[.18,.42]],sr);
  case "marker-O": return patternPcm(400,[[.25,.25],[.25,.25]],sr);
  case "marker-M": return patternPcm(1300,[[.1,.1],[.3,.3]],sr);
  case "marker-I": return patternPcm(3000,Array(6).fill([.07,.0967]),sr);
  case "stall": return tonePcm(620,1,sr,"square"); // horn [U]
  default: return tonePcm(880,1,sr);
 }
}
const MORSE={A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",
 I:"..",J:".---",K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",
 R:".-.",S:"...",T:"-",U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",
 0:"-----",1:".----",2:"..---",3:"...--",4:"....-",5:".....",6:"-....",
 7:"--...",8:"---..",9:"----."};
function morsePcm(ident,sr=22050){ // NAV ident tone, ~1020 Hz [U], dit 90 ms
 const segs=[];
 for(const ch of String(ident).toUpperCase()){ const code=MORSE[ch]; if(!code)continue;
   for(const s of code)segs.push([s==="."?.09:.27,.09]);
   segs.push([0,.18]); }
 segs.push([0,1.2]); // pause before it repeats
 return patternPcm(1020,segs,sr);
}
function renderAudioEvent(ev,opts={}){
 const sr=opts.sampleRate||22050;
 return ev.kind==="voice"?renderVoice(ev.text,{gender:opts.gender,sampleRate:sr})
   :renderTone(ev.id,sr);
}
if(typeof globalThis!=="undefined")Object.assign(globalThis,
 {AUDIO_CATALOGUE,audioCatalogue,audioPush,audioSay,audioTone,
  drainAudioEvents,peekAudioEvents,clearAudioEvents,renderVoice,
  renderTone,renderChannelLoop,morsePcm,renderAudioEvent,voicePhonemes});
