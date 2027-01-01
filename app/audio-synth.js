"use strict";
// Audible annunciations. The real unit plays recordings of a human
// voice, so voice alerts are pre-rendered human-like clips (Kokoro-82M,
// Apache-2.0; app/voice-clips.js, tools/render-voice-clips.py) speaking
// the Pilot's Guide wording (190-00498-04 Rev. A App. A p.478, sec.6
// Tables 6-6/6-11, sec.2 altitude/minimums, sec.7 AP disconnect) -- no
// Garmin audio. Tones are plain oscillators rendered to PCM here, with
// the guide's timing where it gives one and [U] where it does not.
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

// --- Voice clips ---------------------------------------------------------
// One MP3 per catalogue voice id per gender. The trainer page loads
// app/voice-clips.js before this file; package hosts opt in with
// registerVoiceClips(await import("g1000-trainer/audio")) so the
// ~0.5 MB of clips stays out of the core bundle. Decoding is the
// player's job (WebAudio decodeAudioData; hosts get the bytes).
let _voiceClips=typeof VOICE_CLIPS!=="undefined"?VOICE_CLIPS:null;
function registerVoiceClips(data){
 const d=data&&data.default?data.default:data;
 const clips=d&&d.VOICE_CLIPS?d.VOICE_CLIPS:d;
 if(!clips||!clips.female||!clips.male)
   throw new TypeError("registerVoiceClips: pass the g1000-trainer/audio module");
 _voiceClips=clips; return Object.keys(clips.female).length; }
function voiceClip(id,gender){
 const g=/^m/i.test(gender||"")?"male":"female";
 const b64=(_voiceClips&&_voiceClips[g]||{})[id];
 if(!b64)return null;
 let bytes;
 if(typeof atob==="function"){ const bin=atob(b64); bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i); }
 else bytes=new Uint8Array(Buffer.from(b64,"base64"));
 return {id,gender:g,mime:"audio/mpeg",bytes};
}
function voiceClipIds(gender){
 const g=/^m/i.test(gender||"")?"male":"female";
 return Object.keys((_voiceClips&&_voiceClips[g])||{});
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
// Tones render to PCM; voice events are clips (voiceClip), not PCM --
// there is no synchronous MP3 decoder in browsers or Node, and faking
// one with a formant synth is how we got unintelligible alerts.
function renderAudioEvent(ev,opts={}){
 if(ev.kind==="voice")throw new Error("voice alert "+ev.id+" is a clip: use voiceClip()");
 return renderTone(ev.id,opts.sampleRate||22050);
}
if(typeof globalThis!=="undefined")Object.assign(globalThis,
 {AUDIO_CATALOGUE,audioCatalogue,audioPush,audioSay,audioTone,
  drainAudioEvents,peekAudioEvents,clearAudioEvents,voiceClip,voiceClipIds,registerVoiceClips,
  renderTone,renderChannelLoop,morsePcm,renderAudioEvent});
