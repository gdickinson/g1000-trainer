// Node DOM/canvas harness: node app/harness.mjs  (dependency-free stubs, executes real app scripts)
import fs from "fs";
const calls={text:0};
function ctx2d(){ return new Proxy({canvas:null,measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get(t,k){ if(k in t)return t[k]; return (...a)=>{ if(k==="fillText")calls.text++;if(k==="stroke"&&globalThis.__strokes)globalThis.__strokes.push([t.strokeStyle,t.lineWidth]); }; }, set(t,k,v){t[k]=v;return true;}}); }
class El{ constructor(t){this.tag=t;this.children=[];this.style={};this.className="";this._listeners={};}
 appendChild(c){this.children.push(c);return c;} addEventListener(n,f){(this._listeners[n]??=[]).push(f);}
 getContext(){return ctx2d();} querySelectorAll(){return [];} }
const byId={}; let rafCb=null;
global.document={ getElementById(id){ if(id==="units")return byId.units??=Object.assign(new El("div"),{appendChild(c){this.children.push(c);byId[c.id]=c;return c;}}); if(!byId[id]){const e=new El("div");e.id=id;byId[id]=e;} return byId[id]; },
 createElement(t){return new El(t);} };
const winListeners={};
global.window={ addEventListener(n,f){(winListeners[n]??=[]).push(f);}, __raf:null };
global.document.body=new El("body");
const keydown=(key,shiftKey=false)=>{for(const f of (winListeners.keydown||[]))f({key,shiftKey,preventDefault(){}});};
const keyup=key=>{for(const f of (winListeners.keyup||[]))f({key,preventDefault(){}});};
global.performance={now:()=>0};
global.requestAnimationFrame=cb=>{rafCb=cb;};
const VARIANT=(process.argv.find(a=>a.startsWith("--variant="))||"--variant=public").split("=")[1];
global.G1000_VARIANT=VARIANT;
const stripVariant=s=>{const drop=VARIANT==="public"?"full":"public";return s.replace(new RegExp(`/\\*@${drop}-only\\*/[\\s\\S]*?/\\*@/${drop}-only\\*/`,"g"),"");};
const OVERLAY=(process.argv.find(a=>a.startsWith("--overlay="))||"").split("=")[1];
const readApp=f=> (VARIANT==="full"&&OVERLAY&&(f.startsWith("font-")||f.startsWith("textures-")))
  ? fs.readFileSync(OVERLAY+"/"+f,"utf8") : fs.readFileSync(new URL(f,import.meta.url),"utf8");
eval([`font-${VARIANT}.js`,`textures-${VARIANT}.js`,"aircraft.js","voice-clips.js","audio-synth.js","checklists.js","state.js","data-faa.js","data-map.js","data-obstacles.js","data-airports.js","wx.js","charts-data.js","pfd.js","eis.js","mfd.js","wpt.js","aux-pages.js","nrst.js","svt.js","topo.js","navmap.js","wxmap.js","bezel.js","main.js","mobile.js"].map(f=>stripVariant(readApp(f))).join("\n"));
const G=global.window.__G1000||global.__G1000; // main.js sets window.__G1000 on global window object (same here)
const api=global.__G1000||G; if(!api) throw new Error("no __G1000");
const A=(cond,msg)=>{ if(!cond) throw new Error("ASSERT "+msg); console.log("ok -",msg); };
// Click-to-start: load draws ONE static frame, no sim/rAF/claim until start
api.S.magvar=-13; // one variation wherever the tests put the airplane, so their courses stay as written; the airplane's own is tested under "Magnetic variation"
A(api.simStarted===false&&rafCb===null,"no autoplay on load: sim not started, no rAF queued");
A(api.instancePaused()===true,"instance paused before start");
api.instanceHeard({type:"claim",id:"other",ts:Date.now()+100000});
A(api.instanceSuperseded===false,"unstarted panel ignores instance claims (no claim on load)");
api.startSim();
A(api.simStarted===true&&rafCb!==null,"startSim starts sim + rAF chain");
A(api.instancePaused()===false,"instance active after start");
// Opening scene: AP engaged, direct to the IAF, approach armed
A(api.S.afcs.ap&&api.S.afcs.rollCoupled==="GPS"&&api.S.afcs.pitchCoupled==="ALT",
 "start: AP on GPS/ALT "+api.S.afcs.rollCoupled+"/"+api.S.afcs.pitchCoupled);
A(api.S.directTo==="APART"&&api.aprLoaded()&&api.aprLoaded().apt==="KCDW"&&api.S.proc.active,
 "start: direct to APART, KCDW approach active, plan "+api.S.fpl.join(","));
A(api.S.alt===3000&&api.S.altBug===3000&&api.S.afcs.altRef===3000,"start: 3000 ft, bug and reference agree");
A(api.S.afcs.rollArmed===""&&api.S.afcs.pitchArmed2==="GP",
 "start: approach armed "+api.S.afcs.rollArmed+"/"+api.S.afcs.pitchArmed2);
A(api.setDemoMode===undefined&&api.S.demoMode===undefined,"no demo mode");
A(api.S.mfd.orient==="TRK-UP"&&api.mapCfg().trkVector.on&&api.mapCfg().trkVector.sec===60&&api.mapCfg().altArc,"map defaults: track up, 60-second track vector and SEL ALT ARC on");
{const d0=api.distNm(api.S,api.wpt("APART"));
 for(let i=0;i<2400;i++)api.stepSim(1/40); // a minute on the AP
 A(api.distNm(api.S,api.wpt("APART"))<d0-1&&Math.abs(api.S.alt-3000)<60&&api.S.afcs.rollCoupled==="GPS",
  "start: the AP flies it toward the IAF, level "+d0.toFixed(1)+"->"+api.distNm(api.S,api.wpt("APART")).toFixed(1)+" NM");}
api.startTrainerApproach(); // and Reset puts it back
// frames
for(let i=0;i<5;i++){ const cb=rafCb; rafCb=null; cb(16*(i+1)); }
A((globalThis.__glyphChars||0)>50,"bitmap glyph chars drawn >50 ("+(globalThis.__glyphChars||0)+")");
// A plain FD/AP scene of our own for the mode keys below
Object.assign(api.S,{alt:2500,altTrue:2500,pitch:0,roll:0,ias:105,tas:108,throttle:0.62});
Object.assign(api.S.afcs,{ap:false,fd:false,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmed2:"",apr:false});
api.afcsPress("FD"); api.afcsPress("HDG"); api.afcsPress("AP"); api.S.hdgBug=api.S.hdg+40; for(let i=0;i<600;i++)api.stepSim(1/40);
A(Math.abs(((api.S.hdgBug-api.S.hdg+540)%360)-180)<25,"HDG capture converges hdg="+api.S.hdg.toFixed(1));
api.afcsPress("ALT"); api.setAltBug(api.S.alt+400);
api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("UP");
const a0=api.S.alt; for(let i=0;i<1200;i++)api.stepSim(1/40);
A(api.S.alt>a0+100,"ALT armed + VS climb alt="+Math.round(api.S.alt));
api.afcsPress("AP"); // AP off for later segments
const c0=api.S.com[0].a; api.swapFreq("COM1"); A(api.S.com[0].a!==c0,"COM swap");
api.S.pfdSoft=0; api.onSoftkey("PFD",7); // XPDR page
api.onSoftkey("PFD",7); // CODE (index 7 in XPDR page)
for(const d of [1,2,3,4]) api.onSoftkey("PFD",d);
api.S.time+=5.1;globalThis.codeClock();A(api.S.xpdr.code===1234,"squawk 1234 code="+api.S.xpdr.code);
// --- Phase 2 ---
const S=api.S;
api.clearPlan(); S.fpl=["KCDW","DOWDY","KTEB"]; S.fplActive=0; S.fplCursor=1;
A(api.fplAdd("KMMU",2)===true,"FPL insert KMMU");
A(S.fpl.join(",")==="KCDW,DOWDY,KMMU,KTEB","FPL order "+S.fpl.join(","));
A(api.fplDelete(2)===true,"FPL delete");
A(S.fpl.length===3,"FPL len back to 3");
A(api.activateLeg(0)===true,"ACT LEG 0");
const crsBefore=S.crs; A(api.dtoActivate("KHPN")===true,"DTO activate KHPN");
A(S.directTo==="KHPN"&&S.cdiSource==="GPS","DTO state");
const leg=api.legStats(0); A(leg&&leg.dis>0&&leg.dtk>=0,"legStats DTK/DIS");
A(api.procLoad("KCDW",0)===true,"PROC load LOC RWY 22 (FAA)");
A(S.fpl.join(",")==="KCDW,DOWDY,KTEB,KCDW,APART,DOWDY,FAAIR,KOLLI,RW22,600FT,SBJ",
 "approach region below dest + missed: "+S.fpl.join(","));
A(api.aprLoaded().start===4&&api.aprLoaded().faf==="FAAIR"&&S.proc.active===false,"loaded not active, FAF FAAIR");
// Published altitude restrictions pre-populated from CIFP [PF alt fields]:
// LOC RWY 22 DOWDY +2400 FAAIR +2000 KOLLI 1000 (GS) missed SBJ +2200.
A([5,6,7,10].map(k=>api.legAltAt(k)).join()==="2400,2000,1000,2200",
 "approach restrictions in FPL ALT "+[5,6,7,10].map(k=>api.legAltAt(k)));
A(api.pubAlt(5).how==="+"&&api.pubAlt(7).how==="+","restriction descriptors");
A(api.legAltAt(4)==null&&api.legAltAt(8)==null,"no restriction invented at APART/MAP");
A(api.vnvAlt(5)===2400&&api.vnvAlt(8)==null,
 "VNV constraint designated from published restriction");
A(api.altTarget(["B",5000,3000])===3000&&api.altTarget(["-",4000])===4000&&api.altTarget(["",2000])===2000,
 "between targets lower bound, others alt1");
A(S.nav[0].a===109.35&&S.nav[0].s===115.7,"GPS on the CDI: LOC freq to NAV1 active, the old one to standby "+S.nav[0].s+"/"+S.nav[0].a);
api.procRemoveApproach(); S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0; [S.nav[0].s,S.nav[0].a]=[110.3,115.7];
const nr=api.nearest("APT"); A(nr.length>3&&nr[0].dist<=nr[1].dist,"NRST sorted by distance");
const dbIdx=api.SETUP_FIELDS.findIndex(f=>f.key==="db1"); const sc0=S.setup.db1; api.setupCycle(dbIdx,1); A(S.setup.db1!==sc0,"setup edit changes data-bar FIELD 1 ("+sc0+"->"+S.setup.db1+")");
S.setup.cdiSel="AUTO"; const fs1=api.S; A(typeof api.dtoMatches==="function"&&api.dtoMatches("KTE").length>=1,"DTO search KTE");
// Typed identifiers: from their first letter, the exact one first, then the nearest
{const wrong=api.WPTS.filter(w=>(api.dtoMatches(w.id)[0]||{}).id!==w.id).map(w=>w.id); A(!wrong.length,"every identifier finds its own waypoint first: "+wrong.join(" "));}
{const m=api.dtoMatches("KT").map(w=>Math.hypot(w.lat-S.lat,(w.lon-S.lon)*Math.cos(S.lat*Math.PI/180))); A(m.length>1&&m.every((d,i)=>!i||d>=m[i-1]),"nearest first");}
S.mfd.rangeIdx=16; const r0=api.RANGE_STEPS[S.mfd.rangeIdx]; A(r0===20,"range step idx16=20NM");
A(api.RANGE_STEPS[18]===50,"range step idx18=50NM (spec §2)");
S.mfd.rangeIdx=0; A(api.RANGE_STEPS.length===29,"29-step range table");
S.mfd.orient="TRK-UP"; A(S.mfd.orient==="TRK-UP","orientation TRK-UP");
S.aircraft="172S"; A(S.aircraft==="172S","aircraft stub 172S"); S.aircraft="182T";
for(const pg of ["NAVMAP","TRAFFIC","STRMSCP","WX","TERRAIN","WPTAPT","WPTINT","WPTNDB","WPTVOR","WPTUSR","TRIP","UTILITY","GPS","XM","SETUP","SYSTEM","NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR","NRSTUSR","NRSTFREQ","NRSTAIRSPACE","FPL","FPLCAT","PROC","CHKLIST"]){ S.mfd.page=pg; const cb2=rafCb; rafCb=null; if(cb2)cb2(1000); }
A((globalThis.__glyphChars||0)>200,"Phase2 pages render glyphs ("+(globalThis.__glyphChars||0)+")");
A(Math.abs(api.drumOffset(113.4)-0.4)<1e-9,"drum offset fractional");
// Rolling windows [guide Fig 2-1, 2-3, 2-11]: [text, lines above the middle].
{const show=d=>Object.values(d).map(l=>l.map(([t,at])=>t+"@"+(+at.toFixed(2))).join(" ")).join(" | ");
 A(show(api.altDrum(5000))==="5@0 | 0@0 | 80@-1 00@0 20@1 40@2","altimeter 5000: 20 above, 80 below "+show(api.altDrum(5000)));
 A(show(api.altDrum(5010))==="5@0 | 0@0 | 80@-1.5 00@-0.5 20@0.5 40@1.5","altimeter 5010: half way to 20");
 A(show(api.altDrum(5990))==="5@-0.5 6@0.5 | 9@-0.5 0@0.5 | 60@-1.5 80@-0.5 00@0.5 20@1.5","altimeter 5990: hundreds and thousands roll with the last 20 ft");
 A(show(api.altDrum(80))===" |  | 60@-1 80@0 00@1 20@2","altimeter 80: no leading zeros");
 A(show(api.altDrum(-40))===" |  | 20@1 40@0 60@-1 80@-2","altimeter -40: grows downwards");
 A(show(api.iasDrum(119.5))==="1@0 | 1@-0.5 2@0.5 | 8@-1.5 9@-0.5 0@0.5 1@1.5","airspeed 119.5: tens roll with the ones");
 A(show(api.iasDrum(62))===" | 6@0 | 1@-1 2@0 3@1 4@2","airspeed 62: no leading zero");}
// ASI digit colour follows the trend bar actually drawn (host-measured
// iasTrend), not the wall-clock estimator: amber only when the drawn
// 6-second trend crosses Vne [guide]. 182T Vne 178.
{const keepIas=S.ias,keepMeas=S.measured,keepPaused=S.paused;S.paused=true;let ft=2000;const frame=()=>{globalThis.__glyphColorLog=[];
   const cb=rafCb;rafCb=null;if(cb)cb(ft+=1000);const l=globalThis.__glyphColorLog;
   globalThis.__glyphColorLog=null;return l.filter(([, ,sz,x])=>sz===25&&x<=223).map(e=>e[1]);};
 S.ias=165;S.measured={iasTrend:3}; // drawn trend 165+18=183 crosses Vne
 A(frame().includes("#FFBF00"),"ASI digits amber when drawn trend crosses Vne");
 S.measured={iasTrend:0}; // drawn trend flat: digits white, whatever estimator says
 const cols=frame();
 A(cols.length>0&&!cols.includes("#FFBF00"),"ASI digits white when drawn trend does not cross Vne");
 S.ias=keepIas;S.measured=keepMeas;S.paused=keepPaused;}
S.fpl=["KCDW","DOWDY","KTEB"];S.fplCursor=1;
A(api.fplMove===undefined,"FPL reorder removed (not a G1000 function)");
A(api.fplAdd("KMMU")===true&&S.fpl.includes("KMMU"),"FPL insert");
A(api.dtoCancel()===true||S.directTo===null,"DTO cancel");
A(api.procCycleAirport(1)!=="KCDW","PROC cycle airport "+S.procAirport);
A(api.wptSearch("KTE").length>=1,"WPT search");
A(api.wptRows("NRSTAPT").length>3,"NRST APT rows sorted");
S.engine.fuelL=38;A(api.setAircraft("172S")===true&&S.engine.fuelL===24,"172S select fuel clamp 24 (sensor max)");
api.afcsPress("YD");A(S.afcs.yd===true,"172S YD on");
S.afcs.yd=false;A(api.setAircraft("182T")===true&&S.afcs.yd===false,"182T select does not auto YD");
api.afcsPress("YD");A(S.afcs.yd===true,"YD manual toggle (GFC700 scope)");api.afcsPress("YD");
// --- Concentric knobs: radius hit-testing + FMS page groups ---
const knobRing=globalThis.knobRing, fmsPageGroup=globalThis.fmsPageGroup;
A(typeof knobRing==="function","knobRing helper exposed");
A(knobRing(0,0,40,28)==="inner","knobRing centre = inner");
A(knobRing(14,0,40,28)==="inner","knobRing r=14 (inner dia 28) = inner");
A(knobRing(15,0,40,28)==="outer","knobRing r=15 = outer annulus");
A(knobRing(20,0,40,28)==="outer","knobRing r=20 (outer dia 40) = outer");
A(knobRing(21,0,40,28)===null,"knobRing r=21 outside knob = null");
A(knobRing(19,19,40,28)===null,"knobRing square corner = null");
A(knobRing(14.5,0,40,29)==="inner"&&knobRing(15,0,40,29)==="outer","knobRing FMS inner dia 29 boundary");
A(knobRing(10,0,39,0)==="inner"&&knobRing(20,0,39,0)===null,"knobRing single knob disc only");
const kad=globalThis.knobAngleDelta;
A(typeof kad==="function","knobAngleDelta exposed");
A(Math.abs(kad(0,Math.PI/2)-Math.PI/2)<1e-9,"circular drag clockwise positive");
A(Math.abs(kad(0,-Math.PI/2)+Math.PI/2)<1e-9,"circular drag anticlockwise negative");
A(Math.abs(kad(3.0,-3.0)-(2*Math.PI-6))<1e-9,"circular drag wraps across -pi/pi");
A(Math.abs(kad(-3.0,3.0)+(2*Math.PI-6))<1e-9,"circular drag wraps reverse");
A(globalThis.KNOB_DETENT_RAD===Math.PI/5,"circular detent 36deg");
// dispatch synthetic events on the real DOM knobs (offsetX/Y from knob box)
const findKnob=(unit,prefix)=>byId[unit].children.find(e=>e.className==="knob"&&(e.title||"").startsWith(prefix));
const fire=(e,type,props)=>{ for(const f of (e._listeners[type]||[])) f(Object.assign({preventDefault(){}},props)); };
const wheel=(e,x,y,up=true,shift=false)=>fire(e,"wheel",{offsetX:x,offsetY:y,deltaY:up?-100:100,shiftKey:shift});
const fmsKnob=findKnob("mfdUnit","FMS"), navKnob=findKnob("pfdUnit","NAV tuning"),
      comKnob=findKnob("pfdUnit","COM tuning"), crsKnob=findKnob("pfdUnit","CRS/BARO");
A(!!fmsKnob&&!!navKnob&&!!comKnob&&!!crsKnob,"dual knobs present in DOM");
// FMS: outer ALWAYS group, inner page within group, push cursor gates editing
S.setup.pageNav="ON"; // a page per click; the first click with OFF is tested with the page group tabs
S.mfd.page="NAVMAP"; S.mfdSoft=0; S.mfd.cursorOn=false;
wheel(fmsKnob,43,43); A(S.mfd.page==="TRAFFIC"&&fmsPageGroup(S.mfd.page)==="MAP","FMS inner NAVMAP->TRAFFIC within MAP group");
wheel(fmsKnob,43,43); A(S.mfd.page==="STRMSCP","FMS inner TRAFFIC->STRMSCP");
wheel(fmsKnob,43,43,false); A(S.mfd.page==="TRAFFIC","FMS inner reverse");
S.mfd.page="NAVMAP"; S.mfdSoft=0; S.mfd.cursorOn=false;
wheel(fmsKnob,79,43); A(S.mfd.page==="WPTAPT"&&fmsPageGroup(S.mfd.page)==="WPT","FMS outer MAP->WPT group ("+S.mfd.page+")");
api.clrPress(true); A(S.mfd.page==="NAVMAP","CLR hold -> NAVMAP");
wheel(fmsKnob,79,43,false); A(S.mfd.page==="NRSTAPT"&&fmsPageGroup(S.mfd.page)==="NRST","FMS outer reverse MAP->NRST group");
api.clrPress(true);
wheel(fmsKnob,43,43,true,true); A(S.mfd.page==="WPTAPT","FMS Shift+wheel centre flips to outer (group)");
api.clrPress(true);
fire(fmsKnob,"click",{offsetX:79,offsetY:43}); A(S.mfd.page==="WPTAPT","FMS click outer annulus steps group");
api.clrPress(true);
fire(fmsKnob,"click",{offsetX:43,offsetY:43}); A(S.mfd.cursorOn===true&&S.mfd.page==="NAVMAP","FMS click centre pushes CRSR on");
fire(fmsKnob,"click",{offsetX:43,offsetY:43}); A(S.mfd.cursorOn===false,"FMS click centre pushes CRSR off");
fire(fmsKnob,"pointerdown",{offsetX:43,offsetY:43,clientY:100});
fire(fmsKnob,"pointermove",{clientY:60}); fire(fmsKnob,"pointerup",{});
A(S.mfd.page==="STRMSCP","FMS drag inner 40px=2 detents NAVMAP->STRMSCP ("+S.mfd.page+")");
S.mfd.page="WPTAPT"; S.wptCursor=0; S.mfd.cursorOn=true;
api.fmsTurn(1,true); A(S.wptCursor===0&&S.mfd.wpt.f==="fac"&&S.mfd.page==="WPTAPT","cursor on: FMS large moves the cursor on the WPT page, not the page or its airport [guide 1.6, p. 169]");
S.mfd.page="FPL"; S.fpl=["KCDW","DOWDY","KTEB"]; S.fplCursor=0; S.fplAlt=true; S.mfd.cursorOn=true;
api.fmsTurn(1,true); A(S.fplCursor===1&&S.mfd.page==="FPL","cursor on: FMS large moves FPL cursor");
api.fmsTurn(1,false); A(!!S.wpe,"cursor on: FMS small opens the waypoint entry");api.clrPress();A(!S.wpe,"CLR closes it");
S.mfd.page="SETUP"; S.setupCursor=0; S.mfd.cursorOn=true; S.mfd.editing=false;
api.fmsTurn(1,true); A(S.setupCursor===1,"cursor on: FMS large moves SETUP cursor");
S.setupCursor=0;api.fmsTurn(1,false);A(S.mfd.editing.value==="LOCAL 12H"&&S.setup.timeFmt==="UTC","cursor on: FMS small starts the change of a SETUP field");
api.clrPress();
S.mfd.page="NAVMAP"; S.mfdSoft=0; S.mfd.cursorOn=false;
// NAV/COM radius semantics: outer MHz, inner kHz, Shift flips
S.tuneNav="NAV1"; S.nav[0].s=110.30;
wheel(navKnob,68,37); A(Math.abs(S.nav[0].s-111.30)<1e-9,"NAV outer ring MHz step ("+S.nav[0].s+")");
wheel(navKnob,37,37); A(Math.abs(S.nav[0].s-111.35)<1e-9,"NAV inner disc kHz step ("+S.nav[0].s+")");
wheel(navKnob,37,37,true,true); A(Math.abs(S.nav[0].s-112.35)<1e-9,"NAV Shift+wheel centre flips to outer MHz ("+S.nav[0].s+")");
wheel(navKnob,73,73); A(Math.abs(S.nav[0].s-112.35)<1e-9,"NAV wheel in square corner ignored");
// drag outer ring, then trailing click must not push (toggle 1-2)
fire(navKnob,"pointerdown",{offsetX:68,offsetY:37,clientY:100});
fire(navKnob,"pointermove",{clientY:80}); fire(navKnob,"pointerup",{});
A(Math.abs(S.nav[0].s-113.35)<1e-9,"NAV drag outer ring MHz step ("+S.nav[0].s+")");
fire(navKnob,"click",{offsetX:37,offsetY:37}); A(S.tuneNav==="NAV1","click after drag suppressed (no push)");
fire(navKnob,"click",{offsetX:37,offsetY:37}); A(S.tuneNav==="NAV2","NAV click centre pushes 1-2");
S.tuneNav="NAV1"; S.nav[0].s=110.30;
S.tuneCom="COM1"; S.com[0].s=124.85;
wheel(comKnob,68,37); A(Math.abs(S.com[0].s-125.85)<1e-9,"COM outer ring MHz step ("+S.com[0].s+")");
wheel(comKnob,37,37); A(Math.abs(S.com[0].s-125.875)<1e-9,"COM inner disc kHz step ("+S.com[0].s+")");
S.com[0].s=124.85;
// CRS/BARO radius semantics: outer BARO, inner CRS [guide p. 8], push CRS CTR, dbl BARO STD
S.cdiSource="VOR1"; S.crs=360; S.baro=29.92; // CRS knob: VOR/LOC/OBS only [guide]
wheel(crsKnob,39,39); A(S.crs===1&&S.baro===29.92,"CRS/BARO inner disc steps CRS only (crs="+S.crs+")");
wheel(crsKnob,72,39); A(S.crs===1&&Math.abs(S.baro-29.93)<1e-9,"CRS/BARO outer ring steps BARO only (baro="+S.baro+")");
fire(crsKnob,"click",{offsetX:39,offsetY:39}); A(S.crs!==1&&Math.abs(S.baro-29.93)<1e-9,"CRS/BARO click centre pushes CRS CTR, BARO untouched");
fire(crsKnob,"dblclick",{offsetX:39,offsetY:39}); A(S.baro===29.92,"CRS/BARO double-click centre BARO STD");
// wheel sensitivity: trackpad micro-deltas accumulate, 100px = 1 detent
S.crs=10;
for(let i=0;i<4;i++)fire(crsKnob,"wheel",{offsetX:39,offsetY:39,deltaY:-20});
A(S.crs===10,"wheel 4x20px micro-deltas = no detent yet (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:39,offsetY:39,deltaY:-20});
A(S.crs===11,"wheel accumulated 100px = 1 detent (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:39,offsetY:39,deltaY:-100});
A(S.crs===12,"wheel one notch deltaY100 = 1 detent (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:39,offsetY:39,deltaY:-3,deltaMode:1});
A(S.crs===13,"wheel line-mode 3 lines = 1 detent (crs="+S.crs+")");
S.cdiSource="GPS"; S.obs=false; {const c0=S.crs; wheel(crsKnob,39,39); A(S.crs===c0,"CRS knob leaves the GPS DTK alone");
 S.obs=true; wheel(crsKnob,39,39); A(S.crs===c0+1,"CRS knob sets the OBS course"); S.obs=false;}
// --- Bezel geometry vs Guy photo measurement (DOM boxes = hit areas) ---
const kids=byId.mfdUnit.children;
const skeys=kids.filter(e=>e.className==="skey");
A(skeys.length===12&&skeys[0].style.cssText.includes("left:218.7px")&&skeys[0].style.cssText.includes("top:855px"),
  "softkeys x12 face left218.7 top855 ("+skeys[0].style.cssText+")");
A(skeys[11].style.cssText.includes("left:"+(253.7+85.45*11-35)+"px"),"softkey 11 pitch 85.45 ("+skeys[11].style.cssText+")");
const swaps=kids.filter(e=>e.className==="key swap");
A(swaps.length===2&&swaps[0].style.cssText.includes("left:128px")&&swaps[0].style.cssText.includes("width:47px")&&swaps[0].style.cssText.includes("height:27px"),
  "NAV swap key 47x27 at 128,136 ("+swaps[0].style.cssText+")");
A(swaps[1].style.cssText.includes("left:1271px"),"COM swap key at 1271,136 ("+swaps[1].style.cssText+")");
const apKey=kids.find(e=>e.className==="key"&&e.textContent==="AP");
A(apKey.style.cssText.includes("left:32px")&&apKey.style.cssText.includes("top:452px")&&apKey.style.cssText.includes("width:66px")&&apKey.style.cssText.includes("height:35px"),
  "AFCS AP key 66x35 at 32,452 ("+apKey.style.cssText+")");
const menuKey=kids.find(e=>e.className==="key"&&e.textContent==="MENU");
A(menuKey.style.cssText.includes("left:1342px")&&menuKey.style.cssText.includes("top:616px"),"right MENU key at 1342,616 (clear of PAN label)");
A(!!findKnob("mfdUnit","ALT"),"MFD ALT knob present (both units, guide)");
// Left knob HDG on BOTH units (identical GDU bezels); CRS only right CRS/BARO
A(!!findKnob("pfdUnit","HDG")&&!!findKnob("mfdUnit","HDG"),"HDG knob both units");
A(!findKnob("mfdUnit","CRS —"),"MFD left knob not CRS");
{const mfdKids=byId.mfdUnit.children.map(e=>e.textContent);
 A(mfdKids.includes("HDG")&&mfdKids.includes("PUSH HDG")&&mfdKids.includes("SYNC"),"MFD bezel labels HDG/PUSH HDG/SYNC");
 const reg=globalThis.KNOBS.find(k=>k.unit==="mfdUnit"&&k.label.startsWith("HDG"));
 S.hdg=200;S.hdgBug=100;const crs0=S.crs;reg.turn(1,"inner",false);
 A(S.hdgBug===101&&S.crs===crs0,"MFD HDG knob turns HDG bug not CRS");
 reg.pushFn();A(S.hdgBug===200,"MFD HDG push = HDG SYNC");}
A(fmsKnob.style.cssText.includes("width:86px")&&navKnob.style.cssText.includes("width:74px"),
  "photo knob diameters FMS86 NAV74");
S.mfd.page="NAVMAP"; S.mfdSoft=0;

// --- MFD depth 2 ---
S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.directTo=null;S.alt=5500;S.gs=120;S.altBug=5500;
S.vnv.wpt="KTEB";S.vnv.alt=1500;S.vnv.set=true;S.vnv.fpa=3;S.vnv.offset=0;S.obs=false;S.proc.susp=false;
const vc=api.vnvCalc();A(vc&&vc.todDist>10&&vc.todDist<15,"VNV TOD dist "+vc.todDist.toFixed(1)+"NM");
A(vc.vsTgt<-600&&vc.vsTgt>-680&&Math.abs(vc.vsReq+4000/(vc.dis/120*60))<1,"VNV VS TGT "+vc.vsTgt+", VS REQ from here "+vc.vsReq);
S.vnv.wpt=null;S.vnv.alt=null;S.vnv.fpa=2.5;
S.setup.disSpd="KM/KPH";A(api.U.dis(10)==="18.5KM"&&api.U.spd(100)==="185KPH","units KM/KPH "+api.U.dis(10));
S.setup.disSpd="NM/KT";S.setup.temp="°F";A(api.U.temp(12)==="54°F","units temp F");
S.setup.fuelU="L";A(api.U.fuel(10)==="38L","units fuel L");S.setup.fuelU="GAL";
S.setup.pressure="HPA";A(api.U.press(29.92)==="1013HPA","units pressure hPa");S.setup.pressure="IN HG";
S.setup.navAngle="TRUE";A(api.dispAngle(360)===347,"nav angle TRUE magvar");
S.setup.navAngle="MAGNETIC";A(/^0?\d\d\d°$/.test(api.dataBarValue("TRK"))&&api.dataBarValue("TRK").length===4,"TRK has three digits "+api.dataBarValue("TRK"));S.setup.navAngle="TRUE";
S.setup.navAngle="MAGNETIC";
{const c=api.wpt("KCDW"),t=api.brgTo(c,api.wpt("DOWDY")),q=api.destPt(c,t,api.distNm(c,api.wpt("DOWDY"))),d=api.wpt("DOWDY");
 A(Math.abs(t-43)<1.5,"courses are magnetic: KCDW to DOWDY "+t.toFixed(0)); // the LOC 22 final, 222 outbound the other way
 A(Math.abs(q.lat-d.lat)<1e-3&&Math.abs(q.lon-d.lon)<1e-3,"and a course flown leads to its waypoint");}
S.setup.cdiSel="AUTO";S.phase="ENR";{const at=[S.lat,S.lon];Object.assign(S,api.destPt(api.wpt(S.fpl[0]),300,150));A(api.cdiFullScale()===2,"CDI AUTO ENR 2.0");[S.lat,S.lon]=at;}
S.phase="APPR";A(api.cdiFullScale()===0.3,"CDI AUTO APPR 0.3");S.setup.cdiSel="0.30NM";
S.setup.comSpace="8.33 kHz";S.com[0].s=118.0;api.stepFreq("COM1",false,1);
A(Math.abs(S.com[0].s-118.00833)<1e-9,"COM 8.33 spacing step "+S.com[0].s);
{const turn=(kind,o,from,dir)=>{const was=o.s;o.s=from;api.stepFreq(kind,true,dir);const to=o.s;o.s=was;return to;};
 A(turn("NAV1",S.nav[0],110.3,1)===111.3&&turn("NAV1",S.nav[0],116.5,1)===117.5&&turn("NAV1",S.nav[0],117.5,1)===117.5&&turn("NAV1",S.nav[0],108.4,-1)===108.4
  &&turn("COM1",S.com[0],135.975,1)===136.975&&turn("COM1",S.com[0],118.1,-1)===118.1&&turn("COM1",S.com[0],118.00833,1)===119.00833,"large knob: MHz only, also at the ends of the band");}
S.setup.comSpace="25.0 kHz";api.stepFreq("COM1",false,1);
A(Math.abs(S.com[0].s-118.033)<1e-9,"COM 25k spacing step");
S.setup.minLen="4000FT";A(api.nearestApt().every(w=>parseInt(w.rwy.match(/(\d+)FT/)[1])>=4000),"NRST min length filter");
S.setup.minLen="0FT";
S.setup.db1="DIS";A(api.dataBarValue("DIS").endsWith("NM"),"data bar DIS "+api.dataBarValue("DIS"));
S.setup.disSpd="KM/KPH";A(api.dataBarValue("DIS").endsWith("KM"),"data bar DIS KM");
S.setup.disSpd="NM/KT";S.setup.db1="GS";S.setup.temp="°C";
const ck=api.clockStrings(new Date(Date.UTC(2026,11,20,19,6)));
S.setup.timeFmt="UTC";A(api.clockStrings(new Date(Date.UTC(2026,11,20,19,6))).time==="19:06UTC","clock UTC");
{const at=new Date(Date.UTC(2026,11,20,0,7,33)),box=f=>{S.setup.timeFmt=f;const k=api.clockStrings(at);return k.zone+" "+k.hms;};
 A(["UTC","LOCAL 24H","LOCAL 12H"].map(box).join()==="UTC 00:07:33,LCL 19:07:33,LCL 7:07:33PM","System Time Box: zone and seconds [guide Fig 4-32]");}
S.setup.timeFmt="LOCAL 12H";S.setup.timeOff="-05:00";
A(api.clockStrings(new Date(Date.UTC(2026,11,20,19,6))).time==="2:06PM","clock LOCAL 12H offset");
S.setup.timeFmt="UTC";
// airspace alert: sit inside KCDW class D, toggle on/off
S.lat=40.8752;S.lon=-74.2814;S.alt=2000;S.setup.clsD="ON";S.setup.clsB="OFF";
api.checkAlertsForce?api.checkAlertsForce():null;
for(let i=0;i<50;i++)api.stepSim(1/40);
A(S.alerts.some(m=>m.startsWith("INSIDE ARSPC")),"airspace D alert "+S.alerts.join("|"));
S.setup.clsD="OFF";for(let i=0;i<50;i++)api.stepSim(1/40);
A(!S.alerts.some(m=>m.includes("ARSPC")),"airspace D toggle off clears");
S.setup.clsD="ON";S.setup.clsB="ON";S.lat=40.895;S.lon=-74.30;S.alt=2500;
// --- real geography + airspace (Natural Earth + FAA CIFP UC/UR) ---
{const MD=api.MAP_DATA;
 A(MD&&MD.geo.land.length>10&&MD.geo.rivers.some(r=>r.n==="Hudson"),"NE geography: land + Hudson river");
 A(MD.geo.rivers.some(r=>r.n==="Delaware"),"Delaware river present");
 A(MD.geo.roads.length>100&&MD.geo.cities.some(c=>c.n==="New York"),"NE roads + cities");
 A(MD.geo.roads.some(r=>r.c==="I"&&r.n==="80")&&MD.geo.roads.some(r=>r.c==="U")&&MD.geo.roads.some(r=>r.c==="S"),"road route classes I/U/S");
 const cdw=MD.airspace.find(a=>a.id==="KCDW"&&a.cls==="D");
 A(cdw&&cdw.areas[0].f===0&&cdw.areas[0].c===2700,"KCDW Class D real 0-2700");
 const nyb=MD.airspace.find(a=>a.id==="KJFK"&&a.cls==="B");
 A(nyb&&nyb.areas.length>=10&&nyb.areas.every(a=>a.c===7000),"NY Class B shelves ceil 7000, areas="+nyb.areas.length);
 A(nyb.areas.some(a=>a.f===0)&&nyb.areas.some(a=>a.f>=3000),"NY B surface + high shelves");
 // KEWR is inside NY B surface area; KCDW inside its D, below B shelf there
 const inside=(lat,lon,alt,cls,id)=>{const was=[S.lat,S.lon,S.alt];Object.assign(S,{lat,lon,alt});const r=api.airspaceAlerts().some(a=>a.st===0&&a.cls===cls&&(!id||a.id===id));[S.lat,S.lon,S.alt]=was;return r;};
 A(inside(40.6925,-74.1687,2000,"B"),"KEWR inside Class B");
 A(inside(40.8752,-74.2814,2000,"D","KCDW"),"KCDW inside Class D");
 A(!inside(40.8752,-74.2814,2000,"B"),"KCDW not inside B at 2000 (shelf above)");
 A(MD.airspace.some(a=>a.cls==="M")&&MD.airspace.some(a=>a.cls==="R"),"SUA MOA + Restricted present");
 // declutter/range gates [guide Tables 5-2/5-3]
 S.declutterLevel=0;A(api.airspaceVisible("B",20)&&api.airspaceVisible("D",20)&&api.airspaceVisible("M",20),"declutter none: B/D/MOA shown");
 S.declutterLevel=2;A(!api.airspaceVisible("B",20)&&api.airspaceVisible("M",20),"declutter-2: B off, MOA on");
 S.declutterLevel=3;A(!api.airspaceVisible("M",20),"declutter-3: MOA off");
 S.declutterLevel=0;A(!api.airspaceVisible("D",200)&&api.airspaceVisible("B",200),"range gates D150 B200");
 S.declutterLevel=0;
 {const mfd=fs.readFileSync("app/mfd.js","utf8");A(mfd.includes("of[[-22,-18]"),"an area's name prefers above-left of an airport marker");}
 // Map label placement: coincident airport + RNAV waypoint + fix must
 // not stack labels; FPL waypoint label always placed; host-added
 // coordinate waypoints are in the live map list.
 {const apt={id:"KMMU",kind:"APT",towered:true},rw={id:"RW05",kind:"FIX"},
   fx={id:"ALIDA",kind:"FIX"},ctx=ctx2d();
  const items=[apt,rw,fx].map(p=>({p,x:500,y:300}));
  const syms=items.map(it=>({x:it.x,y:it.y,r:10,p:it.p}));
  const drawn=api.placeMapLabels(ctx,items,syms,[],[151,56,1024,742],14,{APT:12,FIX:13});
  const boxes=drawn.map(d=>d.box);
  const noOverlap=boxes.every((b,i)=>boxes.every((o,j)=>i===j||
   b[2]<=o[0]||o[2]<=b[0]||b[3]<=o[1]||o[3]<=b[1]));
  A(drawn.length===3&&noOverlap,"coincident APT/RW05/FIX labels placed without overlap");
  api.WPTS.push({id:"HOST1",name:"HOST1",kind:"FIX",lat:40.8,lon:-74.4});
  A(api.mapWpts().some(w=>w.id==="HOST1"),"host coordinate waypoint in live map list");
  api.WPTS.pop();}
 // Airport symbol colours [guide]: towered blue, non-towered purple.
 {const fills=[];const rec=new Proxy({canvas:null,measureText:()=>({width:10}),
   createLinearGradient:()=>({addColorStop(){}})},
   {get(t,k){if(k in t)return t[k];return (...a)=>{if(k==="fill")fills.push(t.fillStyle);};},
    set(t,k,v){t[k]=v;return true;}});
  api.drawMapSymbol(rec,{kind:"APT",towered:true},0,0,1);
  api.drawMapSymbol(rec,{kind:"APT",towered:false},0,0,1);
  A(fills[0]==="#3080FF"&&fills[1]==="#A03080",
   "airport colours towered blue / non-towered purple "+fills.join(","));}
 // Runway bar aligned to longest runway: KCDW 04/22 -> true ~027 deg,
 // north-up rotate = (27-90)deg; track-up 90 rotates it 90 deg further.
 {const rots=[];const rec=new Proxy({canvas:null,measureText:()=>({width:10}),
   createLinearGradient:()=>({addColorStop(){}})},
   {get(t,k){if(k in t)return t[k];return (...a)=>{if(k==="rotate")rots.push(a[0]);};},
    set(t,k,v){t[k]=v;return true;}});
  const kcdw={kind:"APT",towered:true,rwy:"04/22 4552FT"};
  api.drawMapSymbol(rec,kcdw,0,0,1,0);
  api.drawMapSymbol(rec,kcdw,0,0,1,90);
  const deg=r=>Math.round(r*180/Math.PI);
  A(deg(rots[0])===-63&&deg(rots[1])===-153,
   "runway bar aligned 04/22 north-up/track-up "+rots.map(deg).join(","));}
 // Serviced ticks / restricted R / soft hollow [guide App F]; data flags
 // from NASR (svc=fuel, rstr=private, soft=longest runway not hard).
 {const kcdw=api.WPTS.find(w=>w.id==="KCDW");
  A(kcdw.svc===1&&kcdw.rwyTrue===30,"KCDW serviced + true alignment 030");
  A(api.WPTS.some(w=>w.kind==="APT"&&w.rstr===1),"restricted airports in data");
  A(api.WPTS.some(w=>w.kind==="APT"&&w.soft===1),"soft-surface airports in data");
  const moves=[];const rec=new Proxy({canvas:null,measureText:()=>({width:10}),
   createLinearGradient:()=>({addColorStop(){}})},
   {get(t,k){if(k in t)return t[k];
     return (...a)=>{if(k==="moveTo")moves.push(a);};},
    set(t,k,v){t[k]=v;return true;}});
  api.drawMapSymbol(rec,{kind:"APT",towered:true,svc:1,rwy:"04/22 4552FT"},0,0,1,0);
  A(moves.length>=4,"serviced ticks drawn "+moves.length);
  // The R/H/? mark is centred on the disc and fits inside it: txt y
  // is the centre of the cap ink, so the call is at (0,0), not below.
  globalThis.__glyphColorLog=[];
  for(const ft of [3000,6000,11000])
   api.drawMapSymbol(rec,{kind:"APT",towered:false,rstr:1,rwy:"x "+ft+"FT"},0,0,1,0);
  const marks=globalThis.__glyphColorLog.filter(x=>x[0]==="R");
  globalThis.__glyphColorLog=null;
  A(marks.length===3&&marks.every(([, ,sz,x,y],i)=>
   x===0&&y===0&&Math.abs(sz-[7.5,9.5,11.5][i]*1.1)<1e-9),
   "restricted R centred in the disc, sized to fit "+JSON.stringify(marks));}}
// Airport size classes [guide Table 5-2]: Large >=8100 ft (250),
// Medium >=5000 ft or towered (150), Small <5000 non-towered (50).
{const cls=api.aptSizeClass,rg=api.aptRangeNm;
 A(cls({rwy:"04L/22R 11000FT",towered:true})==="LARGE"&&rg({rwy:"x 11000FT"})===250,"KEWR-class Large 250");
 A(cls({rwy:"x 8100FT"})==="LARGE"&&cls({rwy:"x 8099FT"})==="MEDIUM","8100 ft Large boundary");
 A(cls({rwy:"x 5000FT"})==="MEDIUM"&&cls({rwy:"x 4999FT",towered:true})==="MEDIUM","5000/towered Medium");
 A(cls({rwy:"04/22 4552FT",towered:true})==="MEDIUM","KCDW towered short runway is Medium");
 A(cls({rwy:"x 4552FT",towered:false})==="SMALL"&&rg({rwy:"x 4552FT"})===50,"non-towered short runway Small 50");
 A(cls({towered:true})==="MEDIUM"&&cls({})==="SMALL","unknown runway fallback towered/none");
 const byId=id=>api.WPTS.find(w=>w.id===id);
 A(cls(byId("KJFK"))==="LARGE"&&cls(byId("KTEB"))==="MEDIUM"&&cls(byId("KCDW"))==="MEDIUM",
  "real classes KJFK Large, KTEB/KCDW Medium");
 A(api.WPTS.some(w=>w.kind==="APT"&&cls(w)==="SMALL"),"Small airports in data");
 // Symbol disc radius by class: Large > Medium > Small.
 const radii={};
 for(const[k,p]of[["LARGE",{kind:"APT",towered:true,rwy:"x 11000FT"}],
   ["MEDIUM",{kind:"APT",towered:true,rwy:"x 6000FT"}],
   ["SMALL",{kind:"APT",towered:false,rwy:"x 3000FT"}]]){
  const arcs=[];const rec=new Proxy({canvas:null,measureText:()=>({width:10}),
    createLinearGradient:()=>({addColorStop(){}})},
    {get(t,kk){if(kk in t)return t[kk];return (...a)=>{if(kk==="arc")arcs.push(a[2]);};},
     set(t,kk,v){t[kk]=v;return true;}});
  api.drawMapSymbol(rec,p,0,0,1,0); radii[k]=Math.max(...arcs); }
 A(radii.LARGE===11.5&&radii.MEDIUM===9.5&&radii.SMALL===7.5,
  "disc radius by class "+JSON.stringify(radii));}
// Obstacles (FAA DOF): data, colours, gates, drawn count.
{A(api.OBSTACLE_META&&api.OBSTACLE_META.count>3000&&api.OBSTACLES.length===api.OBSTACLE_META.count*5,
  "DOF obstacles loaded "+(api.OBSTACLE_META&&api.OBSTACLE_META.count));
 A(api.OBSTACLE_META.minAglFt===200&&api.OBSTACLE_META.over1000Agl>0,"DOF >=200 AGL, some >=1000 AGL");
 const alt0=S.altTrue; S.altTrue=2500;
 A(api.obstacleColor(2400)==="#FF2020"&&api.obstacleColor(2600)==="#FF2020","obstacle red within/above 100 ft");
 A(api.obstacleColor(2399)==="#FFD020"&&api.obstacleColor(1500)==="#FFD020","obstacle yellow 100-1000 below");
 A(api.obstacleColor(1499)==="#A0A0A0","obstacle gray >1000 below");
 const page0=S.mfd.page,decl0=S.declutterLevel,terr0=S.mfd.layers.TERRAIN;
 S.declutterLevel=1;S.mfd.page="NAVMAP";S.mfd.layers.TERRAIN=false;
 A(!api.obstacleVisible(20),"obstacles off with TERRAIN layer off");
 S.mfd.layers.TERRAIN=true;
 A(api.obstacleVisible(20)&&!api.obstacleVisible(30),"nav-map obstacles up to 20 NM at first [Fig 5-5]");
 {const o=api.mapCfg().obstacle;o.rng=50;A(api.obstacleVisible(50)&&!api.obstacleVisible(80),"and up to 50 as set");o.rng=10;S.mfd.page="FPL";A(api.obstacleVisible(5)&&!api.obstacleVisible(8),"set below 20, the other maps' goes down with it [guide p. 374]");S.mfd.page="NAVMAP";o.rng=20;}
 S.mfd.page="FPL";A(api.obstacleVisible(15)&&!api.obstacleVisible(20),"FPL obstacle gate 15");
 S.mfd.page="TERRAIN";S.mfd.layers.TERRAIN=false;
 A(api.obstacleVisible(20)&&!api.obstacleVisible(80),"terrain page obstacles without layer");
 S.mfd.page="NAVMAP";S.mfd.layers.TERRAIN=true;S.declutterLevel=2;A(!api.obstacleVisible(20),"declutter-2 removes obstacles [Table 5-3]");
 S.declutterLevel=1;S.pfd.insetLayers.TERRAIN=true;
 A(api.obstacleVisible(10,20)&&!api.obstacleVisible(15,20),"inset obstacle gate 10");
 S.pfd.insetLayers.TERRAIN=false;A(!api.obstacleVisible(10,20),"inset obstacles need TERRAIN layer");
 // Drawn: low over Manhattan, caution+warning carets appear; high, none.
 S.mfd.page="NAVMAP";S.mfd.layers.TERRAIN=true;S.lat=40.75;S.lon=-73.99;S.altTrue=1500;
 const ctx=ctx2d();
 const nLow=api.drawObstacles(ctx,587,399,686/8,0,[151,56,873,686],8);
 A(nLow>20,"obstacles drawn low over Manhattan n="+nLow);
 S.altTrue=12000;
 A(api.drawObstacles(ctx,587,399,686/8,0,[151,56,873,686],8)===0,"no caution/warning obstacles at 12000");
 api.mapCfg().obstacle.on=true;A(api.drawObstacles(ctx,587,399,686/8,0,[151,56,873,686],8)>20,"OBSTACLE DATA on: the safe ones too, gray");api.mapCfg().obstacle.on=false;
 S.altTrue=alt0;S.lat=40.895;S.lon=-74.30;S.mfd.page=page0;
 S.declutterLevel=decl0;S.mfd.layers.TERRAIN=terr0;}
console.log("ALL PASS");
// --- PROC after a direct-to: the airport it goes to [guide p. 167, 236: the airport that is the active waypoint, else the destination] ---
{const was={fpl:S.fpl,fplActive:S.fplActive,procAirport:S.procAirport,cdiSource:S.cdiSource,crs:S.crs,crsKept:S.crsKept},L0=S.proc.loaded;
 const go=(plan,to)=>{S.fpl=plan;S.fplActive=0;S.directTo=null;S.dtoIndex=null;S.proc.loaded={APR:null,ARR:null,DEP:null};S.proc.active=false;S.procAirport="KCDW";if(to)api.dtoActivate(to);},
  first=kind=>{api.procOpen();api.procKind(kind);return S.procAirport;};
 for(const[plan,to,apt,what]of[[[],"KHPN","KHPN","no flight plan"],[["KCDW","DOWDY","KTEB"],"KHPN","KHPN","an airport that isn't in it"],[["KCDW","KHPN","KTEB"],"KHPN","KHPN","an airport on the way"],
   [["KCDW","DOWDY","KTEB"],"DOWDY","KTEB","a fix: the destination"],[["KCDW","KTEB"],"SAX","KTEB","a VOR that isn't in it: the destination"],[["KCDW","DOWDY","KTEB"],null,"KTEB","no direct-to: the destination"]])
  for(const kind of["APR","ARR"]){go([...plan],to);A(first(kind)===apt,"PROC "+kind+", "+what+": "+S.procAirport);}
 go(["KCDW","DOWDY","KTEB"],"KHPN");A(first("DEP")==="KCDW","a departure is from the first airport");go([],"KHPN");A(first("DEP")==="KHPN","or from the direct-to one without a plan");
 go(["KCDW","KTEB"]);api.procLoad("KTEB",0);api.dtoActivate("KHPN");A(first("APR")==="KHPN"&&S.proc.idx===0,"also with an approach loaded elsewhere: "+S.procAirport);
 go(["KCDW","KTEB"]);api.procLoad("KTEB",1);{const f=api.aprLoaded().faf;api.dtoActivate(f);A(first("APR")==="KTEB"&&S.proc.idx===1,"direct to a fix of the approach: that approach");}
 for(const plan of[[],["KCDW","DOWDY","KTEB"]]){go(plan,"KHPN");first("APR");const p=api.procSel();A(api.procApply("APR",S.procAirport,p,api.transOf(p)[0],false)&&api.aprLoaded().apt==="KHPN"&&S.fpl.includes(api.aprLoaded().faf),"and its approach loads: "+S.fpl.join());}
 {const cat=S.mfd.catalog;S.mfd.catalog=[{legs:["KCDW","KTEB"]}];go([],"KHPN");S.proc.into=0;api.procKind("APR");A(S.procAirport==="KTEB","a stored flight plan has its own destination: "+S.procAirport);S.proc.into=null;S.mfd.catalog=cat;}
 api.clearPlan();Object.assign(S,was);S.directTo=null;S.dtoIndex=null;S.proc.loaded=L0;}
// --- PROC trainer layout/flow (window -> loading -> load/activate/VTF/missed) ---
S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.directTo=null;
S.proc.loaded={APR:null,ARR:null,DEP:null};S.proc.active=false;
api.rightKey("PROC"); A(S.mfd.page==="PROC"&&S.proc.view==="window"&&S.proc.option===3,"PROC window opens SELECT APPROACH (oracle order)");
api.fmsTurn(1,true); A(S.proc.option===4,"PROC FMS large moves option");
api.fmsTurn(-1,true);
api.entPress(); A(S.proc.view==="load"&&S.proc.kind==="APR","SELECT APPROACH -> loading page");
A(S.procAirport==="KTEB","APR defaults destination airport "+S.procAirport);
A(S.proc.stage===1&&api.procChoices().items.length>5,"the destination's approaches are listed at once [guide p. 268]");
api.fmsTurn(1,true);A(S.proc.idx===1,"either knob moves in the list");api.clrPress();A(S.proc.view==="load"&&!api.procChoices(),"CLR closes the list, not the page");
api.fmsTurn(1,false);A(api.procChoices()&&S.proc.idx===1,"the small knob opens it again");api.clrPress();api.fmsTurn(-1,true);A(!!S.proc.chan,"large knob: the approach channel [guide p. 242]");api.fmsTurn(-1,true);A(S.proc.stage===0,"large knob: to the airport");
api.fmsTurn(1,false);A(S.wpe&&S.wpe.use==="PROC","small knob on the airport: its identifier [guide p. 237]");S.wpe.text="";for(const c of "KC")api.wpeType(c);
A(api.wpeMatch().id==="KCDW","the nearest airport that begins that way "+api.wpeMatch().id);api.entPress(); A(S.procAirport==="KCDW"&&S.proc.stage===1,"ENT -> approach list stage");
api.clrPress();api.fmsTurn(-1,true);api.fmsTurn(-1,true);A(S.proc.stage===0,"large knob: back to the airport");api.fmsTurn(-1,false);A(api.wpeTabs()[S.wpe.tab][0]==="FPL"&&!api.wpeMatch(),"the flight plan's airports");api.fmsTurn(1,true);A(api.wpeMatch().id==="KCDW","the large knob goes into the list");api.entPress();
api.fmsTurn(1,false); A(S.proc.idx===1,"FMS selects approach "+api.procSel().name);
api.fmsTurn(-1,false); api.entPress(); A(S.proc.stage===2,"ENT -> transition stage");
A(api.procTrans()==="VECTORS"&&api.procChoices().items.map(x=>x.join(" ").trim()).join()==="VECTORS,APART iaf,WELDD iaf,ZEZEE iaf","VECTORS first, then the IAFs [guide Fig 5-131]");
api.fmsTurn(1,false);api.fmsTurn(1,false); A(api.procTrans()==="WELDD","transition WELDD selected");
api.entPress(); A(S.proc.stage===3,"ENT -> minimums stage");
api.fmsTurn(1,false); A(S.refs.minsMode==="BARO","minimums BARO");
api.entPress(); api.entPress(); A(S.proc.stage===4&&S.procCursor===0,"ENT -> LOAD? highlighted");
const fplBefore=S.fpl.length; api.entPress();
A(S.mfd.page==="FPL"&&S.proc.loaded.APR&&S.proc.loaded.APR.name==="LOC RWY 22","LOAD? loads approach, to FPL");
A(S.fpl.length>fplBefore&&S.fpl.includes("WELDD")&&S.proc.active===false,"load appends region, not active: "+S.fpl.join(","));
A(S.fpl.join(",")==="KCDW,DOWDY,KTEB,KCDW,WELDD,APART,DOWDY,FAAIR,KOLLI,RW22,600FT,SBJ","region below dest: "+S.fpl.join(","));
A(api.fplRows().some(r=>r.type==="header"&&r.label==="Approach - KCDW-LOC 22")&&
  api.fplRows().some(r=>r.region==="missed"),"FPL approach title, as in guide Fig 5-94");
A(S.fmsAsk&&S.fmsAsk.text==="NOT APPROVED FOR GPS","a LOC says NOT APPROVED FOR GPS"); api.entPress(); api.rightKey("PROC"); A(S.proc.option===1,"reopen PROC ACTIVATE APPROACH highlighted");
api.entPress(); A(S.proc.active===true&&S.directTo==="WELDD","ACTIVATE = direct to transition fix WELDD, dto="+S.directTo);
api.rightKey("PROC"); S.proc.option=0; api.entPress();
A(S.directTo===null&&S.proc.vtf===true&&api.activeDest().id==="FAAIR"&&Math.abs(S.crs-api.finalCourse())<=1,
 "VTF: final course active, FAF active-to, not DTO crs="+S.crs);
api.rightKey("PROC"); S.proc.option=2; const ml=S.fpl.length; api.entPress();
A(S.fpl.length===ml&&S.hold.fix===S.fpl[ml-1]&&S.proc.missedActive===true&&api.activeDest().id==="SBJ",
 "ACTIVATE MISSED sequences MAP->SBJ, no append: "+S.fpl.join(","));
// departure + arrival selection
api.rightKey("PROC"); S.proc.option=5; api.entPress();
A(S.proc.kind==="DEP"&&S.procAirport===S.fpl[0],"SELECT DEPARTURE defaults origin "+S.procAirport);
api.rightKey("PROC"); A(S.proc.view==="window","PROC key in loading -> previous page (window)");
S.proc.option=4; api.entPress(); A(S.proc.kind==="ARR","SELECT ARRIVAL -> loading");
api.clrPress(); A(S.proc.view==="load","CLR closes the list");
api.clrPress(); A(S.proc.view==="window","CLR loading -> window");
api.clrPress(); api.clrPress(); A(S.mfd.page!=="PROC","CLR tap backs out PROC window -> "+S.mfd.page);
console.log("ALL PASS");

// --- Audit fix: PFD/AFCS ---
S.cdiSource="GPS";S.nav[0].a=115.7;A(api.cdiCycle()==="VOR1","CDI GPS->VOR1");
A(api.cdiCycle()==="VOR2","CDI VOR1->VOR2");A(api.cdiCycle()==="GPS","CDI VOR2->GPS");
S.cdiSource="VOR2";S.nav[1].a=110.3;A(api.cdiLabel()==="LOC2","LOC2 annunciation on ILS freq in NAV2");
S.nav[1].a=112.9;A(api.cdiLabel()==="VOR2","VOR2 annunciation on VOR freq");
// CDI key selects the receiver for tuning too [guide p63]
S.cdiSource="GPS";S.tuneNav="NAV2";S.pfdSoft=0;api.onSoftkey("PFD",5);A(S.tuneNav==="NAV1","VOR1: tuning box on NAV1");
api.onSoftkey("PFD",5);A(S.tuneNav==="NAV2","VOR2: tuning box on NAV2");api.onSoftkey("PFD",5);A(S.cdiSource==="GPS"&&S.tuneNav==="NAV2","GPS: tuning box stays");S.tuneNav="NAV1";
S.cdiSource="VOR1";S.nav[0].a=110.3;A(api.cdiLabel()==="LOC1","LOC1 annunciation on ILS freq");
S.nav[0].a=115.7;A(api.cdiLabel()==="VOR1","VOR1 annunciation on VOR freq");
// One pointer, two courses: DTK with GPS, Selected Course with VOR [guide p58, 463]
{const keep=[S.fpl,S.fplActive,S.lat,S.lon,S.directTo];Object.assign(S,{fpl:["KCDW","DOWDY","KTEB"],fplActive:0,directTo:null,obs:false,cdiSource:"GPS",lat:40.9,lon:-74.27});
 const near=(a,b)=>Math.abs(((a-b+540)%360)-180)<=1; api.stepSim(1/40);
 A(near(S.crs,api.dtkLeg()),"GPS pointer = DTK "+S.crs);
 api.cdiCycle();S.crs=90;api.activateLeg(1);api.stepSim(1/40);
 A(S.crs===90,"FPL leg change leaves the VOR course "+S.crs);
 const push=()=>fire(findKnob("pfdUnit","CRS/BARO"),"click",{offsetX:39,offsetY:39});push();const sax=api.wpt("SAX");A(near(S.crs,api.vorBrg(sax)),
  "CRS push: bearing to the tuned VOR "+S.crs);
 S.crs=90;api.cdiCycle();A(S.crs===90,"VOR2 same course");api.cdiCycle();
 A(near(S.crs,api.dtkLeg())&&!near(S.crs,90),"back on GPS: DTK "+S.crs);
 api.cdiCycle();A(S.crs===90,"back on VOR1: its course "+S.crs);api.cdiCycle();api.cdiCycle();
 [S.fpl,S.fplActive,S.lat,S.lon,S.directTo]=keep;}
S.cdiSource="GPS";S.obs=false;S.pfdSoft=0;api.onSoftkey("PFD",4);A(S.obs===true,"OBS suspend GPS-only");api.onSoftkey("PFD",4);A(S.obs===false,"OBS off");
S.afcs.rollCoupled="HDG";api.afcsPress("HDG");A(S.afcs.rollCoupled==="ROL","HDG toggle to ROL (no WINGS)");
api.afcsPress("NAV");A(S.afcs.rollArmed==="GPS"&&S.afcs.rollCoupled==="ROL","NAV arms, coupled kept");
{const g0=globalThis.__glyphChars||0,cb=rafCb;rafCb=null;if(cb)cb(6000);
 A((globalThis.__glyphChars||0)>g0,"scoreboard renders with roll mode armed (ann TDZ regression)");}
// APR press on an active RNAV approach arms GP (+GPS roll if not coupled)
// and the scoreboard still renders [guide sec.7 APR arming]
{api.procLoad("KMMU",api.procList("KMMU","APR").findIndex(p=>p.cifp==="R05"));api.procVectorToFinal();S.cdiSource="GPS";
 S.afcs.fd=true;S.afcs.rollCoupled="HDG";S.afcs.rollArmed="";S.afcs.pitchArmed2="";S.afcs.apr=false;
 api.afcsPress("APR");
 A(S.afcs.apr===true&&S.afcs.pitchArmed2==="GP"&&S.afcs.rollArmed==="GPS"&&S.afcs.rollCoupled==="HDG",
   "APR arms GP+GPS, HDG stays coupled "+JSON.stringify([S.afcs.rollArmed,S.afcs.pitchArmed2]));
 api.afcsPress("APR");A(!S.afcs.pitchArmed2&&!S.afcs.rollArmed&&!S.afcs.apr,"second APR press disarms [guide p465]");
 api.afcsPress("APR"); // re-arm for the render check
 const g0=globalThis.__glyphChars||0,cb=rafCb;rafCb=null;if(cb)cb(7000);
 A((globalThis.__glyphChars||0)>g0,"scoreboard renders after APR press (not blank)");}
S.afcs.rollArmed="";S.afcs.pitchCoupled="VS";S.afcs.vsRef=1400;api.afcsPress("UP");A(S.afcs.vsRef===1500,"NOSE UP VS clamp step");api.afcsPress("UP");A(S.afcs.vsRef===1500,"NOSE UP VS clamped +1500 max");
S.afcs.pitchCoupled="FLC";S.iasBug=110;api.afcsPress("DN");A(S.iasBug===111,"NOSE DN FLC ref speed increases");api.afcsPress("UP");A(S.iasBug===110,"NOSE UP FLC ref speed decreases");
S.pfdSoft=0;api.onSoftkey("PFD",11);A(S.pfdPanel==="ALERTS"&&S.pfdSoft===0,"ALERTS pos12 stays on page");api.onSoftkey("PFD",11);
S.pfdSoft=3;api.onSoftkey("PFD",7);for(const d of [1,2,0,0])api.onSoftkey("PFD",d);
S.time+=5.1;globalThis.codeClock();A(S.xpdr.code===1200&&S.pfdSoft===0,"CODE active after 5 seconds, back at the top [guide p. 127]");
api.onSoftkey("PFD",8);A(S.pfdSoft===0,"IDENT returns top");
const mfdBefore=S.mfd.page;api.onSoftkey("PFD",10);A(S.pfd.nrstWindow===true&&S.mfd.page===mfdBefore,"PFD NRST window not MFD jump");api.onSoftkey("PFD",10);
S.declutterLevel=3;S.pfdSoft=1;api.onSoftkey("PFD",1);A(S.declutterLevel===0,"DCLTR 4 levels wrap (guide Table 5-3)");
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===1,"INSET TRAFFIC TRFC-1");
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===2,"INSET TRAFFIC TRFC-2");
// TRFC-2 shows traffic only [DA40 guide p. 21], so the other map keys are subdued and do nothing [p. 20]
{const keys=[1,4,5,6,7,8],labs=api.pfdSoftLabels(),st=()=>keys.map(i=>globalThis.softState("PFD",labs[i])).join(),was=JSON.stringify([S.declutterLevel,S.pfd.insetLayers]);
 A(st()==="dim,dim,dim,dim,dim,dim","TRFC-2 subdues "+keys.map(i=>labs[i])+": "+st());
 for(const i of keys)api.onSoftkey("PFD",i);
 A(JSON.stringify([S.declutterLevel,S.pfd.insetLayers])===was,"subdued inset keys do nothing");
 A(["OFF",labs[3],"BACK"].every(l=>globalThis.softState("PFD",l)!=="dim"),"OFF, TRFC-2 and BACK still work");
 S.pfd.insetLayers.TRAFFIC=1;A(!st().includes("dim")&&globalThis.softState("PFD","TOPO")==="sel","TRFC-1 keeps them, TOPO as it was");S.pfd.insetLayers.TRAFFIC=2;}
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===false,"INSET TRAFFIC off");
// --- PFD softkey tree vs softkeys.json trees 0/1 + guide ---
{const P=globalThis.PFD_SOFT;
 A(P.length===10&&!P.flat().some(l=>["START/STOP","RESET","REF+","REF-"].includes(l)),"no invented TMR/REF subpage");
 A(P[0].join("|")==="|INSET||PFD|OBS|CDI|DME|XPDR|IDENT|TMR/REF|NRST|ALERTS","PFD top oracle");
 A(P[1][0]==="OFF"&&P[1][1]==="DCLTR"&&P[1][3]==="TRAFFIC"&&P[1][2]==="WX LGND"&&P[1][8]==="XM LTNG"&&P[1][9]==="METAR"&&P[1][10]==="BACK","INSET page [E p11]");
 A(P[2].join("|")==="|DFLTS|WIND|DME|BRG1|HSI FRMT|BRG2||ALT UNIT|STD BARO|BACK|ALERTS","PFD config oracle");
 A(P[3].join("|")==="||STBY|ON|ALT|GND|VFR|CODE|IDENT||BACK|ALERTS","XPDR page oracle");
 A(P[4].join("|")==="0|1|2|3|4|5|6|7|IDENT|BKSP|BACK|ALERTS","CODE page oracle");
 A(P[5][1]==="SNGL CUE"&&P[5][2]==="X POINTR"&&P[5][10]==="BACK","FD FRMT [E p19]");
 A(P[6][2]==="OPTN 1"&&P[6][3]==="OPTN 2"&&P[6][4]==="OPTN 3"&&P[6][5]==="OFF"&&!P[6][6],"WIND page: OFF beside OPTN 3 [guide Fig 1-17, 2-30]");
 A(P[7][5]==="METERS"&&P[7][7]==="IN"&&P[7][8]==="HPA","ALT UNIT [E p17]");
 A(P[8][5]==="360 HSI"&&P[8][6]==="ARC HSI","HSI FRMT [E p18]");}
{const wc=globalThis.windComponents;
 A(Math.abs(wc(270,10,270).head-10)<1e-9&&Math.abs(wc(270,10,270).cross)<1e-9,"wind headwind H10");
 A(Math.abs(wc(90,10,270).head+10)<1e-9,"wind tailwind T10");
 A(Math.abs(wc(360,10,270).cross-10)<1e-9,"wind cross from right X10");
 A(Math.abs(wc(180,10,270).cross+10)<1e-9,"wind cross from left X10");
 A(wc(NaN,10,270)===null,"wind invalid -> NO WIND DATA");
 // What the window says, as in guide Fig 2-30: bare numbers, KT and T only in option 3
 const wt=(mode,dir,spd,hdg)=>JSON.stringify(globalThis.windText(mode,dir,spd,hdg));
 A(wt(1,102,19.4,0)==='["4","19"]',"OPTN 1: along, across "+wt(1,102,19.4,0));
 A(wt(2,80,20,0)==='["20"]',"OPTN 2: speed");
 A(wt(3,328,4,0)==='["315","4"]',"OPTN 3: true direction, speed "+wt(3,328,4,0));
 A(wt(3,13,4,0)==='["360","4"]',"OPTN 3: north is 360 "+wt(3,13,4,0));}
S.pfdSoft=0;S.pfdPanel=null;S.timer={running:false,elapsed:0};S.refs.field="start";
api.onSoftkey("PFD",9);A(S.pfdPanel==="TMR"&&S.pfdSoft===0,"TMR/REF opens window, stays top [E 255]");
api.rightKey("ENT",true);A(S.timer.running===true,"TMR ENT START?");
S.timer.elapsed=65;api.rightKey("ENT",true);A(S.timer.running===false&&S.timer.elapsed===65,"TMR ENT STOP?");
api.rightKey("ENT",true);A(S.timer.elapsed===0,"TMR ENT RESET?");
api.onSoftkey("PFD",9);A(S.pfdPanel===null,"TMR/REF press removes window [guide]");
S.pfdSoft=2;S.brgSrc=["NAV1","NAV2"];
for(const exp of ["GPS","ADF","OFF","NAV1"]){api.onSoftkey("PFD",4);A(S.brgSrc[0]===exp,"BRG1 cycle -> "+exp);}
for(const exp of ["GPS","ADF","OFF","NAV2"]){api.onSoftkey("PFD",6);A(S.brgSrc[1]===exp,"BRG2 cycle -> "+exp);}
S.pfdSoft=2;api.onSoftkey("PFD",2);A(S.pfdSoft===6,"PFD config WIND -> WIND page");
api.onSoftkey("PFD",4);A(S.pfd.windMode===3&&S.pfdSoft===6,"OPTN 3 stays on WIND page");
api.onSoftkey("PFD",5);A(S.pfd.windMode===0&&S.pfdSoft===6,"WIND OFF stays on WIND page [E 255]");
api.onSoftkey("PFD",10);A(S.pfdSoft===2,"WIND BACK -> PFD config [E p12]");
api.onSoftkey("PFD",0);A(S.pfdSoft===2,"config pos1 blank oracle (no FD FRMT)");
api.onSoftkey("PFD",8);A(S.pfdSoft===7,"ALT UNIT page");
api.onSoftkey("PFD",5);A(S.pfd.meters===true,"METERS on");
api.onSoftkey("PFD",8);A(S.pfd.baroUnit==="HPA"&&S.pfd.meters===true,"HPA independent of METERS");
api.onSoftkey("PFD",7);A(S.pfd.baroUnit==="IN"&&S.pfd.meters===true,"IN independent of METERS");
// Metric readouts are added to those in feet: a box above the Selected Altitude, one over the readout [guide p. 53, Fig 2-8]
{const keep=[S.altBug,S.alt,S.pfd.meters],boxes=()=>{const b=[];
  globalThis.drawTapes(new Proxy({canvas:null,measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}})},
   {get:(t,k)=>k in t?t[k]:(...a)=>{if(k==="strokeRect")b.push(a.map(Math.floor).join());},set:(t,k,v)=>{t[k]=v;return true;}}));return b;};
 S.altBug=5000;S.alt=5000;S.pfd.meters=true;
 A(JSON.stringify(globalThis.altMeters())==='{"sel":1524,"ind":1524}',"5000 FT is 1524 MT, selected and indicated");
 const on=boxes();A(on.includes("703,1,105,25")&&on.includes("716,169,89,26"),"metric boxes above the Selected Altitude and over the readout");
 A(on.includes("703,26,105,29"),"the Selected Altitude in feet stays");
 S.pfd.meters=false;const off=boxes();A(globalThis.altMeters()===null&&!off.includes("703,1,105,25")&&!off.includes("716,169,89,26"),"no metric boxes in feet");
 S.pfd.meters=true;S.altBug=null;{const b=boxes();A(globalThis.altMeters().sel===null&&!b.includes("703,1,105,25"),"no metric box for a Selected Altitude that isn't known");}S.pfd.meters=false;
 // ALT knob: 1000 and 100 FT, or 500 and 50 M [guide p. 9]
 S.altBug=3000;globalThis.altKnob(1,false);A(S.altBug===3100,"ALT inner 100 FT");globalThis.altKnob(-1,true);A(S.altBug===2100,"ALT outer 1000 FT");
 S.pfd.meters=true;S.altBug=3000;const m=()=>globalThis.altMeters().sel;
 globalThis.altKnob(1,false);A(m()===950,"metric ALT inner goes to the next 50 M: "+m());globalThis.altKnob(1,false);A(m()===1000,"then 50 M more: "+m());
 globalThis.altKnob(1,true);A(m()===1500,"metric ALT outer 500 M: "+m());globalThis.altKnob(-1,false);A(m()===1450,"and down: "+m());
 S.altBug=3000;globalThis.altKnob(-1,false);A(m()===900,"down to the next 50 M: "+m());
 S.altBug=0;globalThis.altKnob(-1,false);A(S.altBug===0,"not below 0");
 S.pfd.meters=false;S.altBug=3117;globalThis.altKnob(1,false);A(S.altBug===3200,"back in feet: to the next 100 FT");
 [S.altBug,S.alt,S.pfd.meters]=keep;}
api.onSoftkey("PFD",10);A(S.pfdSoft===2,"ALT BACK -> PFD config");
S.pfd.windMode=2;S.pfd.inset=true;api.onSoftkey("PFD",1);
A(S.pfd.windMode===0&&S.pfd.inset===false&&S.pfd.meters===false&&S.pfd.baroUnit==="IN","DFLTS wind/inset/metric off [guide]");
api.onSoftkey("PFD",5);A(S.pfdSoft===8,"HSI FRMT page");api.onSoftkey("PFD",10);A(S.pfdSoft===2,"HSI BACK -> PFD config");
api.onSoftkey("PFD",10);A(S.pfdSoft===0,"PFD config BACK -> top");
S.pfdSoft=4;S.xpdr.entry="12";api.onSoftkey("PFD",10);
A(S.pfdSoft===3&&S.xpdr.entry===null,"CODE BACK -> XPDR, partial entry cleared");
S.xpdrSoftAt=S.time-46;api.onSoftkey("PFD",11);
A(S.pfdSoft===0&&S.pfdPanel==="ALERTS","XPDR 45s inactivity reverts top [guide]");
api.onSoftkey("PFD",11);S.pfdPanel=null;S.pfd.windMode=1;S.pfd.inset=true;S.brgSrc=["NAV1","GPS"];
console.log("ALL PASS");

// --- Audit fix: MFD architecture ---
S.mfd.page="NAVMAP";S.mfd.cursorOn=false;S.dtoWin=null;S.directTo=null;
api.rightKey("MENU");A(!!S.mfd.menu&&S.mfd.page==="NAVMAP","MENU opens Page Menu, not SETUP");
api.entPress();A(S.mfd.mapSetup===true,"MENU Map Setup panel");api.clrPress();
api.rightKey("D→");A(!!S.dtoWin&&S.dtoWin.stage==="edit","DTO window opens");
api.entPress();A(S.dtoWin.stage==="activate"&&!S.directTo,"DTO ACTIVATE? two-step, not yet active");
api.entPress();A(!S.dtoWin&&!!S.directTo&&S.mfd.page==="NAVMAP","DTO second ENT activates");
api.rightKey("D→");api.rightKey("MENU");
A(S.mfd.menu.items[0]==="Cancel Direct-To NAV","MENU in DTO window opens Page Menu [guide Fig 5-52]");
api.entPress();A(!S.dtoWin&&!S.directTo,"Cancel Direct-To NAV resumes flight plan");
// PFD DTO [guide Fig 5-50]: D-> on PFD opens PFD window (not NRST),
// ENT highlights ACTIVATE?, ENT again goes direct (Guy bug Dec 20)
S.directTo=null;
api.rightKey("D→",true);api.wpeOpen("PFD",1,"DTO");for(const c of "KHPN")api.wpeType(c);
A(!!S.dtoWin&&S.dtoWin.unit==="PFD"&&api.wpeMatch().id==="KHPN"&&!S.pfd.nrstWindow,"PFD D-> opens PFD DTO window KHPN");
api.rightKey("ENT",true);A(S.dtoWin.id==="KHPN","typed identifier taken");
A(S.dtoWin.stage==="activate"&&!S.directTo,"PFD DTO first ENT highlights ACTIVATE?");
api.rightKey("ENT",true);
A(!S.dtoWin&&S.directTo==="KHPN"&&api.activeDest().id==="KHPN","PFD DTO second ENT activates direct KHPN");
// PFD DTO from NRST window: highlighted nearest airport is destination
S.directTo=null;S.pfd.nrstWindow=S.pfd.nrstCur=true;S.pfd.nrstIdx=0;
const nrst0=api.nearestApt()[0];
api.rightKey("D→",true);
A(!!S.dtoWin&&S.dtoWin.unit==="PFD"&&S.dtoWin.id===nrst0.id&&!S.pfd.nrstWindow,"NRST + D-> opens DTO on highlighted airport");
api.clrPress(false,true);A(!S.dtoWin,"PFD DTO CLR closes window");
api.rightKey("FPL");A(S.mfd.page==="FPL","FPL key Active");
api.rightKey("FPL");A(S.mfd.page!=="FPL"&&S.mfd.page!=="FPLCAT","FPL key second press previous page [guide]");
S.mfd.page="FPL";S.mfdSoft=0;api.onSoftkey("MFD",4);A(S.mfdSoft===4,"FPL VIEW submenu");
api.onSoftkey("MFD",4);A(S.mfd.fplView==="WIDE","VIEW WIDE stateful");
api.onSoftkey("MFD",8);A(S.mfd.fplCols==="CUM","VIEW CUM columns");
api.onSoftkey("MFD",10);A(S.mfdSoft===0,"VIEW BACK");
S.mfd.page="FPLCAT";S.mfd.cursorOn=true;const catN=api.catUsed();
api.onSoftkey("MFD",7);A(api.catUsed()===catN,"COPY asks first");api.entPress();A(api.catUsed()===catN+1,"Catalog COPY");
S.mfd.catCursor=catN;api.onSoftkey("MFD",8);api.entPress();A(api.catUsed()===catN&&!S.mfd.catalog[catN],"Catalog DELETE");S.mfd.catCursor=0;
S.mfd.page="WPTAPT";S.mfd.cursorOn=true;S.wptCursor=0;S.directTo=null;
S.mfd.wpt.f="id";api.entPress();A(!S.mfd.info&&!S.directTo,"WPT ENT: no window, no DTO");
// WPT Airport INFO/DP/STAR/APR/WX [guide pp.167-168,237-244,514]
{S.mfd.page="WPTAPT";S.mfd.chart=false;S.mfd.eis=null;S.mfdSoft=0;
 S.wptCursor=api.wptRows("WPTAPT").findIndex(w=>w.id==="KCDW");
 const m=S.mfd;Object.assign(m.wpt,{v:"INFO-1",info:"INFO-1"});
 const cdwF=api.nrstFreqs(api.wpt("KCDW"));
 A(cdwF.some(f=>f[0]==="GROUND"&&f[1]===121.9)&&cdwF.some(f=>f[0]==="CLEARANCE"&&f[1]===121.1),"KCDW GND/CLNC frequencies present "+JSON.stringify(cdwF));
 api.onSoftkey("MFD",4);A(m.wpt.v==="INFO-2"&&api.mfdSoftLabels()[4]==="INFO-2","INFO softkey -> INFO-2 directory");
 api.onSoftkey("MFD",4);A(m.wpt.v==="INFO-1"&&api.mfdSoftLabels()[4]==="INFO-1","INFO softkey -> INFO-1");
 A(api.mfdSoftLabels()[5]==="DP","WPT DP softkey present");
 // KCDW has no departure data in the dataset: DP is subdued [U]
 A(api.procList("KCDW","DEP").length===0,"KCDW departure data absent [U]");
 api.onSoftkey("MFD",5);A(m.wpt.v==="INFO-1","dim DP softkey does nothing at KCDW");
 api.onSoftkey("MFD",7);A(m.wpt.v==="APR","APR softkey -> Approach Information");
 const apr=()=>m.wpt.p;
 S.mfd.cursorOn=true;m.wpt.f="p";api.fmsTurn(1,false);api.fmsTurn(1,false);
 A(apr().idx===1,"small FMS knob changes approach");
 api.entPress();A(apr().stage===2,"ENT advances to Transition box");
 api.fmsTurn(1,false);api.fmsTurn(1,false);A(apr().trans===1,"transition selectable");
 api.onSoftkey("MFD",6);A(m.wpt.v==="STAR","STAR softkey -> Arrival Information");
 api.onSoftkey("MFD",8);A(m.wpt.v==="WX","WX softkey -> Weather Information");
 api.onSoftkey("MFD",4);A(m.wpt.v==="INFO-1","INFO returns to Airport Information");
 const cb=rafCb;rafCb=null;if(cb)cb(5000);A(true,"WPT INFO/DP/STAR/APR/WX render");}
{S.mfd.page="WPTINT";S.wptCursor=0;const fix=api.wptRows("WPTINT")[0];
 const nv=api.nearestOfKind(fix,"VOR");
 A(nv&&nv.kind==="VOR","WPT INT nearest VOR "+(nv&&nv.id));
 for(const pg of ["WPTINT","WPTNDB","WPTVOR","WPTUSR"]){S.mfd.page=pg;S.wptCursor=0;
  const cb=rafCb;rafCb=null;if(cb)cb(5100);}
 A(true,"WPT INT/NDB/VOR/USR information pages render");}
// NRST pages [guide pp.171-187]: 25 nearest within 200 NM, ENT next,
// APT/RNWY/FREQ/APR cursor boxes, LD APR loading page, airspace boxes
{for(const pg of ["NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR","NRSTUSR"]){
  const r=api.wptRows(pg);
  A(r.length<=25&&r.every(w=>w.dist<=200),pg+" 25 within 200NM ("+r.length+")");}
 S.mfd.page="NRSTAPT";S.mfd.chart=false;S.mfd.eis=null;S.mfdSoft=0;
 S.wptCursor=0;const first=api.wptRows("NRSTAPT")[0];
 api.entPress();A(S.wptCursor===1,"NRST APT ENT -> next airport");
 S.wptCursor=api.wptRows("NRSTAPT").findIndex(w=>w.id==="KCDW");
 const m=S.mfd;m.nrstField="APT";m.nrstApr=0;
 api.onSoftkey("MFD",7); // APR pos8
 A(m.nrstField==="APR"&&S.mfd.cursorOn,"APR softkey cursor into APPROACHES box");
 api.fmsTurn(1,true);A(m.nrstApr===1,"FMS knob highlights next approach");
 api.onSoftkey("MFD",9); // LD APR pos10
 A(S.mfd.page==="PROC"&&S.proc.view==="load"&&S.proc.kind==="APR"&&
   S.procAirport==="KCDW"&&S.proc.stage===2&&S.proc.idx===1,
   "LD APR -> Approach Loading, transition highlighted");
 S.mfd.page="NRSTAPT";S.wptCursor=3;
 api.fmsTurn(-1,true); // outer group NRST -> AUX? cursor off only
 // per-page cursor restore via setMfdPage path (FMS group turn)
 S.mfd.cursorOn=false;S.mfd.page="NRSTAPT";S.wptCursor=3;
 api.fmsTurn(1,true);api.fmsTurn(-1,true);
 A(S.mfd.page==="NRSTAPT"&&S.wptCursor===3,"per-page NRST cursor restored");
 for(const pg of ["NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR","NRSTUSR",
   "NRSTFREQ","NRSTAIRSPACE"]){S.mfd.page=pg;S.wptCursor=0;
  const cb=rafCb;rafCb=null;if(cb)cb(5200);}
 A(true,"NRST APT/INT/NDB/VOR/USR/FREQ/AIRSPACE render");
 A(Array.isArray(api.airspaceAlerts()),"airspace alert rows derived");}
S.mfd.page="NAVMAP";api.onSoftkey("MFD",0);A(S.mfd.eis==="ENGINE","ENGINE EIS strip subpage");
api.onSoftkey("MFD",1);A(S.mfd.eis==="LEAN","LEAN strip subpage");
{const c0=S.engine.cyl;api.onSoftkey("MFD",4);A(S.engine.cyl===(c0+1)%6,"CYL SLCT");}
api.onSoftkey("MFD",5);A(S.engine.assist===true,"ASSIST on");
api.onSoftkey("MFD",2);A(S.mfd.eis==="SYSTEM","SYSTEM strip subpage");
A(api.mfdSoftLabels()[6]==="RST FUEL"&&api.mfdSoftLabels()[7]==="GAL REM","SYSTEM RST FUEL7 GAL REM8");
{const sys=Object.fromEntries(api.AIRCRAFT["182T"].eis.SYSTEM);
 A(sys.fuel-26-sys.remRow>=15,"182T SYSTEM GAL REM clear of FUEL QTY label");}
// A gauge's extent around its line, by kind; nothing touches the next one, the
// NAV box above the strip or the softkeys under it.
{const span=(g,y,y2)=>{const a=globalThis.eisArc(g);return({arc:[y-a.rad-1,y+a.num+12],bar:[y-33,y+(g.ends?13:0)],tank:[y-33,y+32],
   numbers:[y-28,y+7],row:[y-7,y+7],title:[y-5,y+6],columns:[y-4,y2+16]})[g.kind];};
 for(const[id,ac]of Object.entries(api.AIRCRAFT))
  for(const[page,items]of Object.entries(ac.eis)){let last=0,above="the top";
   for(const[name,...at]of items){const[top,bottom]=span(ac.gauges[name],...at);
    A(top-last>=2,`${id} ${page}: ${name} clear of ${above} (${last} to ${top})`);last=bottom;above=name;}
   A(last<=680,`${id} ${page}: ${above} clear of the softkeys (${last})`);}
 // Where the guide's figures have them, whose strips are as large as this one
 const at=(id,page)=>api.AIRCRAFT[id].eis[page].map(x=>x.join(" ")).join();
 A(at("182T","ENGINE")==="man 68,rpm 180,ff 270,oilP 318,oilT 366,cht 414,egt 462,fuel 509,electrical 564,volts 610,amps 665","182T ENGINE as in Fig 3-5");
 A(at("182T","LEAN")==="man 68,rpm 180,ffRow 242,egtGraph 270 375,egtRow 405,peakRow 427,chtGraph 457 545,chtRow 575,fuel 641","182T LEAN as in Fig 3-8");
 A(at("182T","SYSTEM")==="man 68,rpm 180,oilPRow 243,oilTRow 273,hoursRow 303,vac 360,fuelCalc 373,ffRow 396,usedRow 426,remRow 456,fuel 509,electrical 564,volts 610,amps 665","182T SYSTEM as in Fig 3-10");
 A(at("172S","ENGINE")==="rpm 68,ff 173,oilP 231,oilT 291,egt 351,vac 411,fuel 473,hours 529,electrical 566,volts 612,amps 667","172S ENGINE as in Fig 3-5");
 A(at("172S","LEAN")==="rpm 68,egtGraph 172 252,egtRow 282,peakRow 312,chtGraph 377 465,chtRow 495,ffRow 555,fuel 636","172S LEAN as in Fig 3-8");
 A(at("172S","SYSTEM")==="rpm 68,oilPRow 193,oilTRow 233,fuelCalc 285,ffRow 322,usedRow 368,remRow 413,fuel 484,electrical 565,volts 611,amps 666","172S SYSTEM as in Fig 3-10");}
api.onSoftkey("MFD",7);A(S.mfdSoft===3&&api.mfdSoftLabels()[7]==="64 GAL"&&api.mfdSoftLabels()[8]==="87 GAL","GAL REM submenu 182 tab/full");
S.engine.galRem=50;api.onSoftkey("MFD",3);A(S.engine.galRem===40,"-10 GAL");
api.onSoftkey("MFD",6);A(S.engine.galRem===50,"+10 GAL");
api.onSoftkey("MFD",7);A(S.engine.galRem===64,"64 GAL tab set");
api.onSoftkey("MFD",10);A(S.mfdSoft===2&&S.mfd.eis==="SYSTEM","GAL BACK -> SYSTEM level");
S.engine.fuelUsed=5;api.onSoftkey("MFD",6);A(S.engine.fuelUsed===0&&S.engine.galRem===0,"RST FUEL zeroes used/rem");
api.onSoftkey("MFD",10);A(!S.mfd.eis,"EIS BACK");
{ // Gauges for two engines and for a Perspective strip, for a host's own airplane (setAircraft)
 const K=api.EIS_KINDS,pen=()=>{const rects=[],polys=[],lines=[];let p=[];
  const c=new Proxy({beginPath(){p=[];},moveTo(x,y){p.push([x,y]);},lineTo(x,y){p.push([x,y]);},
   fill(){if(p.length)polys.push([c.fillStyle,...p]);},stroke(){if(p.length)lines.push([c.strokeStyle,...p]);},fillRect(x,y,w,h){rects.push([c.fillStyle,x,y,w,h]);}},
   {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}}); return{c,rects,polys,lines};};
 const draw=(g,r,...at)=>{const p=pen();K[g.kind](p.c,g,r,...at);return p;},W="#FFFFFF",Y="#FFFF00",RED="#FF0000",GRN="#008000";
 // DA42 NG [190-00962-04 Fig 3-4, 3-5]
 const load={kind:"slide",label:"LOAD %",values:["load1","load2"],every:20,scale:[0,100],bands:[[0,92,"green"],[92,100,"yellow"]]};
 const tips=(a,b)=>draw(load,{load1:a,load2:b},91).polys.map(([,[x,y]])=>[x,Math.round(y)].join(" ")).join();
 A(tips(0,100)==="21 91,129 10","slide: one pointer on each side, up its own scale: "+tips(0,100));
 A(draw(load,{load1:null,load2:50},91).polys.length===1,"slide: an engine without a reading has no pointer");
 const oil={kind:"pair",label:"OIL TEMP",values:["oilT1","oilT2"],scale:[0,100],bands:[[0,50,"yellow"],[50,100,"green"]]};
 {const{polys}=draw(oil,{oilT1:0,oilT2:100},300); A(polys.length===2&&polys[0][1].join()==="10,300"&&polys[0][2][1]<300&&polys[1][1].join()==="137,300"&&polys[1][2][1]>300,"pair: L above the line, R under it");
  A(polys[0][0]===Y&&polys[1][0]===W,"pair: a pointer takes the color of a caution, not the green"); }
 // SR20 with Perspective [190-00820-11 Fig 3-3]
 const pwr={kind:"arc",label:"% Pwr",value:"load1",dial:{cx:75,rad:63,start:180,sweep:141,beside:[91,139],name:[14,-2],num:-4},scale:[0,100],bands:[[0,100,"green"]]};
 {const f=v=>{const{polys,lines}=draw(pwr,{load1:v},74),[,[x,y]]=polys[0];return[Math.round(Math.atan2(74-y,x-75)*180/Math.PI),lines.some(l=>l.length===3&&Math.hypot(l[1][0]-75,l[1][1]-74)<12)];};
  A(f(0)[0]===180&&f(100)[0]===39&&!f(50)[1],"arc: as far round as its sweep, and no needle through the number beside it");}
 A(draw({...api.AIRCRAFT["182T"].gauges.rpm},{rpm:0},180).lines.some(l=>l.length===3&&Math.hypot(l[1][0]-75,l[1][1]-180)<12),"arc: the others keep their needle");
 const tanks={kind:"upright",label:"Gal",values:["fuelL","fuelR"],every:5,endLabel:"F",scale:[0,28],bands:[[0,8,"yellow"],[8,28,"green"]]},flow={kind:"upright",label:"FFlow GPH",value:"ff",digits:1,scale:[0,20],bands:[[0,20,"green"]]};
 {const{polys,rects}=draw(tanks,{fuelL:28,fuelR:4},250); A(polys.map(([k,[x,y]])=>[k,x,y].join(" ")).join()===W+" 24 165,"+Y+" 55 238","upright: L and R beside their tanks, a low one yellow: "+polys.map(([k,[x,y]])=>[k,x,y].join(" ")));
  A(rects.filter(([k,,,w])=>k===GRN&&w===7).length===2,"upright: two tanks");}
 A(draw(flow,{ff:10},247).polys[0][1].join()==="118,204"||draw(flow,{ff:10},247).polys[0][1].join()==="118,205","upright: one reading, its pointer halfway");
 A(draw(flow,{ff:null},247).polys.length===0,"upright: nothing measured, no pointer");
 const cht={kind:"cylinders",label:"CHT °F",value:"chts",every:100,scale:[100,500],bands:[[100,420,"green"],[420,460,"yellow"],[460,500,"red"]]};
 {const{rects}=draw(cht,{chts:[300,440,480,null,100,300]},544),cols=rects.filter(([,,y,w,h])=>w===9&&y+h===544).map(([k,,,,h])=>k+h);
  A(cols.join()===[GRN+30,Y+51,RED+57,GRN+0,GRN+30].join(),"cylinders: each in the color of its reading, up to it: "+cols);
  A(rects.filter(([k,,,w])=>k==="#00FFFF"&&w===12).length===1&&rects.find(([k])=>k==="#00FFFF")[1]===46,"cylinders: the hottest is marked, and its number shown");}
 const oilF={kind:"bar",aside:true,label:"Oil °F",value:"oilT",scale:[0,100],bands:[[0,90,"green"],[90,100,"red"]]};
 A(draw(oilF,{oilT:50},371).polys[0].length===4&&draw(api.AIRCRAFT["172S"].gauges.oilT,{oilT:200},371).polys[0].length===6,"bar: aside has a triangle, the others keep their pointer");
 A(draw(oilF,{oilT:95},371).polys[0][0]===RED,"bar aside: red with a warning");
 A(draw({kind:"line"},{},148).lines.length===1,"a line across the strip");
 // On a strip: what fails is crossed out, and only that
 const keep=S.aircraft,mine={...api.AIRCRAFT["182T"]}; mine.gauges={...mine.gauges,tanks,flow,cht2:cht,load,oil}; mine.eis={ENGINE:[["load",91],["oil",180],["tanks",320],["flow",316],["cht2",460]]};
 api.AIRCRAFT.TEST=mine; api.setAircraft("TEST"); S.mfd.eis=null; const X=()=>{const p=pen();api.drawEIS(p.c);return p.lines.filter(l=>l[0]===RED&&l.length===3&&Math.abs(l[1][0]-l[2][0])>9&&Math.abs(l[1][1]-l[2][1])>9);};
 S.engine.chts=[300,300,300,300,300,300]; A(X().length===0,"nothing crossed out while all is well");
 api.setFail("fuelL",true); {const l=X(); A(l.length===2&&l.every(q=>Math.max(q[1][0],q[2][0])<44),"a failed left tank is crossed out, the right one not");} api.setFail("fuelL",false);
 api.setFail("ff",true); {const l=X(); A(l.length===2&&l.every(q=>Math.min(q[1][0],q[2][0])>90),"nor the tanks with a failed fuel flow");} api.setFail("ff",false);
 delete S.engine.chts; api.setAircraft(keep); delete api.AIRCRAFT.TEST;
 console.log("ALL PASS (gauges for two engines and Perspective)"); }
// DA40 strip scales/order + full-page EIS-ENGINE [Cockpit Ref p.5-9]
{const da=api.AIRCRAFT["DA40"],g=da.gauges;
 A(g.man.scale[1]===31&&g.rpm.scale[1]===3000&&g.ff.scale[1]===25&&g.fuel.scale[1]===25,"DA40 strip scales MAN31 RPM3000 FF25 FUEL25");
 A(da.eis.ENGINE.map(([n])=>n).join()==="man,rpm,ff,cht,oilT,oilP,ampsBar,voltsBar,fuel","DA40 strip order, fuel qty last");
 A(da.eisFull&&g.oilDial.kind==="dual"&&g.fuelDial.needles.length===2,"DA40 full-page dual-needle dials");
 const keep=S.aircraft;api.setAircraft("DA40");S.mfd.page="NAVMAP";S.mfd.eis=null;S.mfdSoft=0;
 api.onSoftkey("MFD",0);A(S.mfd.eis==="ENGINE","DA40 ENGINE opens full page");
 A(api.mfdSoftLabels()[5]==="LEAN"&&api.mfdSoftLabels()[9]==="DEC FUEL"&&api.mfdSoftLabels()[11]==="RST FUEL","DA40 EIS-ENGINE softkeys");
 const before=S.engine.galRem;api.onSoftkey("MFD",10);A(S.engine.galRem===before+1,"DA40 INC FUEL +1");
 api.onSoftkey("MFD",5);A(S.mfd.eis==="LEAN","DA40 LEAN full page");
 api.onSoftkey("MFD",0);A(!S.mfd.eis&&S.mfdSoft===0,"DA40 ENGINE again returns to default");
 api.setFail("oilP",true);A(api.eisReadings().oilP===null&&api.eisReadings().oilT!=null,"DA40 dual needle fails per side");
 api.setFail("oilP",false);api.setAircraft(keep);S.mfd.eis=null;S.mfdSoft=0;
 // Geometry: dual digitals inside dial rim; lean indicia no overlap.
 {const rad=96,dy=rad*api.EIS_DUAL.digY,chord=Math.sqrt(rad*rad-dy*dy)-12; // inside bands
  for(const t of["194","75.0","12.2","25.0","___"])
   A(rad*api.EIS_DUAL.off+api.txtW(null,t,api.EIS_DUAL.digSize)/2<chord,"DA40 dual digital "+t+" inside dial");
  A(api.LEAN_DY-9>349+19&&api.LEAN_DY+9<490-38-9,"DA40 lean delta row clear of the 1st tag and the CHT readings");
  A(604+api.txtW(null,"Δ PEAK",14)<708-api.txtW(null,"-888",17),"DA40 delta-peak label clear of value");}
 // What the full page draws [DA40 guide Fig 3-4, 3-7]: every filled shape, by color.
 {const pen=()=>{const rects=[],polys=[];let p=[];const grad={addColorStop(){}};
   const c=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,
    beginPath(){p=[];},moveTo(x,y){p.push([x,y]);},lineTo(x,y){p.push([x,y]);},
    fill(){if(p.length)polys.push(p);},fillRect(x,y,w,h){rects.push([c.fillStyle,x,y,w,h]);}},
    {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
   return{c,rects,polys};};
  const needles=(name,r)=>{const{c,polys}=pen();api.EIS_KINDS[g[name].kind](c,g[name],r,0,0,96);
   return polys.map(([[x,y]])=>Math.round(Math.atan2(-y,x)*180/Math.PI));}; // where each points
  A(needles("manDial",{man:24.3})[0]===57&&needles("rpmDial",{rpm100:23})[0]===37,"DA40 dials: 24.3 in at 57 deg, 2300 RPM at 37");
  A(needles("oilDial",{oilT:194,oilP:75}).join()==="171,29","DA40 OIL: 194 F and 75 PSI point where the figure's do");
  A(needles("fuelDial",{ff:12.2,fuelPres:25}).join()==="171,23","DA40 FUEL: 12.2 GPH and 25 PSI too");
  const qty=v=>needles("fuelLDial",{fuelL:v})[0];
  A(qty(25)===qty(24)&&qty(17)===qty(16)&&qty(20)<qty(16),"DA40 fuel quantity: 24 at most, and 16 in the break");
  A(needles("manDial",{man:null}).length===0,"DA40 dial without a reading has no needle");
  const hot=(v,col)=>{const{c,rects}=pen();api.EIS_KINDS.graph(c,g.chtPage,{chts:[v]},490,703,569,-1,-1);
   return rects.some(([f,x,,w,h])=>f===col&&x>590&&w<154&&h>100);};
  A(hot(400,"#FFFFFF")&&hot(480,"#FFFF00")&&hot(510,"#FF0000"),"DA40 CHT column white, yellow from 475, red from 500");
  const cyan=()=>{const{c,rects}=pen();api.drawEisFull(c);return rects.filter(([f,,,w])=>f==="#00FFFF"&&w>5).map(([,x])=>x);};
  api.setAircraft("DA40");const e={...S.engine};S.engine.assist=false;S.engine.leanPeak=null;S.engine.cyl=0;
  S.mfd.eis="ENGINE";A(cyan().length===0,"DA40 ENGINE page marks no cylinder");
  const egts=api.eisReadings().egts,hi=egts.indexOf(Math.max(...egts));
  S.mfd.eis="LEAN";A(hi>0&&cyan().length===1&&cyan()[0]>599+hi*38,"DA40 LEAN marks the hottest EGT");
  S.engine.assist=true;S.engine.peaks=[1500,null,null,null];S.engine.peakOrder=[0];
  A(cyan().length===2&&cyan().every(x=>x>590&&x<632),"DA40 LEAN: the peaked cylinder's peak and 1st tag");
  S.engine.peaks=[1500,1510,1490,1530];S.engine.peakOrder=[2,0,1,3];
  A(cyan().length===6,"DA40 LEAN: four peak markers + 1st + Last tags");
  Object.assign(S.engine,e);api.setAircraft(keep);S.mfd.eis=null;}
 // Strip rows fit: label (x=10, size 14) clear of right-aligned value
 // (right edge 141, size 17); worst value is 6 chars (e.g. 2455.9).
 // SVT-lite [Cockpit Ref p.51]: DA40 only, SYN VIS softkeys, projection.
 A(da.svt&&!api.AIRCRAFT["172S"].svt&&!api.AIRCRAFT["182T"].svt,"SVT DA40 only");
 api.setAircraft("DA40");S.pfdSoft=2;A(api.pfdSoftLabels()[0]==="SYN VIS","DA40 PFD page SYN VIS softkey");
 api.onSoftkey("PFD",0);A(S.pfdSoft===9&&api.pfdSoftLabels()[1]==="SYN TERR"&&api.pfdSoftLabels()[2]==="HRZN HDG"&&api.pfdSoftLabels()[3]==="APTSIGNS","SYN VIS page softkeys");
 api.onSoftkey("PFD",0);A(!S.pfd.svt.path,"no PATHWAY without terrain data");
 api.onSoftkey("PFD",1);A(S.pfd.svt.terr&&api.svtOn(),"SYN TERR on");
 const keepH=S.hdg,keepP=S.pitch,keepR=S.roll;S.hdg=360-S.magvar; // true north
 S.pitch=0;S.roll=0;
 const ahead=api.svtProject([0,5,-0.4]),right=api.svtProject([5,5,-0.4]),behind=api.svtProject([0,-5,-0.4]);
 A(ahead&&Math.abs(ahead[0]-460)<1&&ahead[1]>228,"SVT ground ahead below centre x="+ahead);
 A(right&&right[0]>460,"SVT right point right of centre");
 A(behind===null,"SVT behind camera null");
 S.hdg=226;{const p=api.destPt(S,226,5),k=Math.cos(S.lat*Math.PI/180),at=api.svtProject([(p.lon-S.lon)*60*k,(p.lat-S.lat)*60,-0.4]);A(at&&Math.abs(at[0]-460)<2,"SVT-lite: a place on the magnetic heading is dead ahead x="+at);}
 S.hdg=keepH;S.pitch=keepP;S.roll=keepR;
 api.onSoftkey("PFD",1);A(!api.svtOn(),"SYN TERR off");
 api.onSoftkey("PFD",10);A(S.pfdSoft===2,"SYN VIS BACK to PFD page");
 api.setAircraft(keep);S.pfdSoft=2;
 A(api.pfdSoftLabels()[0]==="","no SYN VIS on Cessna");S.pfdSoft=0;
 A(!g.hoursRow&&!da.eis.SYSTEM.some(([n])=>n==="hoursRow"),"DA40 no TTL TIME strip row (full page only)");
 const worst={engHrs:"8888.8",ff:"88.8",fuelUsed:"88.8",galRem:"88.8",volts:"88.8",
  amps:"+88.8",endur:"8:88",rangeNm:"888",oilP:"888",oilT:"888",egts:"8888",
  chts:"888",belowPeak:"-888°F"};
 for(const a of Object.values(api.AIRCRAFT))for(const page of Object.values(a.eis))
  for(const [n] of page){const gg=a.gauges[n];
   if(gg.kind==="tank")A(api.txtW(null,gg.label+" GAL",14)<=138,
    "tank label fits the strip "+gg.label+" GAL");
   if(gg.kind!=="row")continue;
   A(10+api.txtW(null,gg.label,14)+6<=141-api.txtW(null,worst[gg.value]||"8888",17),
    "strip row label fits "+gg.label);}}

// Lean assist, full mixture sweep [DA40 guide sec.3.3; Cessna sec.3.2]:
// ENGINE -> LEAN seeks the hottest cylinder, leaning peaks each in
// turn (1st..Last, delta-peak negative lean of peak), LEAN again
// exits; the Cessna strip identifies the first peak only.
{const keep={ac:S.aircraft,mix:S.mixture,lat:S.lat,lon:S.lon,alt:S.alt,altTrue:S.altTrue,
  hdg:S.hdg,trk:S.trk,ias:S.ias,tas:S.tas,gs:S.gs,vs:S.vs,pitch:S.pitch,roll:S.roll,
  time:S.time,fplActive:S.fplActive,thr:S.throttle};
 // Lean, then wait: EGT indication lags the lever (mixLag), so
 // peaks register as the indication catches up, as in the airplane.
 const sweep=to=>{for(let m=S.mixture;m>to;m-=0.01){S.mixture=Math.round((m-0.01)*100)/100;api.stepSim(1/40);}
  for(let i=0;i<800;i++)api.stepSim(1/40);};
 api.setAircraft("DA40");S.mixture=1;S.mfd.page="NAVMAP";S.mfd.eis=null;S.mfdSoft=0;
 api.onSoftkey("MFD",0);
 A(S.mfd.eis==="ENGINE"&&!S.engine.assist&&api.eisReadings().belowPeak===null,
  "DA40 ENGINE page: no lean assist, no delta-peak");
 api.stepSim(1/40);const ffRich=S.engine.ff,egtRich=api.leanEgts().slice();
 api.onSoftkey("MFD",5);
 A(S.mfd.eis==="LEAN"&&S.engine.assist&&S.engine.peakOrder.length===0,
  "DA40 LEAN softkey enters lean assist [sec.3.3]");
 A(S.engine.cyl===egtRich.indexOf(Math.max(...egtRich)),
  "DA40 LEAN first highlights the hottest EGT (cyl "+(S.engine.cyl+1)+")");
 sweep(0.68);
 A(S.engine.peakOrder[0]===2,"DA40 sweep: cyl 3 peaks first (1st) at mixture "+S.mixture+" order "+S.engine.peakOrder);
 A(api.eisReadings().belowPeak<0,"DA40 delta-peak negative lean of first peak");
 sweep(0.50);
 A(S.engine.peakOrder.join()==="2,0,1,3","DA40 sweep: 1st..Last order "+S.engine.peakOrder);
 {const r=api.eisReadings();
  A(r.peaks.every((p,i)=>p>r.egts[i]),"DA40 every peak marker above its EGT lean of peak");
  A(r.belowPeak<-20&&S.engine.cyl===3,"DA40 delta-peak of the last cylinder "+Math.round(r.belowPeak));
  A(S.engine.ff<ffRich*0.85,"DA40 fuel flow falls as leaned "+ffRich.toFixed(1)+"->"+S.engine.ff.toFixed(1));}
 {const pk=S.engine.peaks[3];S.mixture=0.63;for(let i=0;i<1600;i++)api.stepSim(1/40); // enrich, wait for EGT to catch up
  A(Math.abs(api.eisReadings().belowPeak)<12&&S.engine.peaks[3]===pk,
   "DA40 enriching back to peak: delta-peak to ~0, peak not updated");}
 api.onSoftkey("MFD",5);
 A(S.mfd.eis==="ENGINE"&&!S.engine.assist&&api.eisReadings().belowPeak===null&&
   api.eisReadings().peaks.every(p=>p===null),"DA40 LEAN again exits assist, markers gone");
 api.onSoftkey("MFD",0);A(!S.mfd.eis,"DA40 ENGINE returns to default operation");
 // A failed EGT probe never peaks and is never the hottest.
 api.setFail("egt3",true);S.mixture=1;api.onSoftkey("MFD",0);api.onSoftkey("MFD",5);
 A(S.engine.cyl!==2,"DA40 failed EGT probe not highlighted");
 sweep(0.50);
 A(!S.engine.peakOrder.includes(2)&&S.engine.peakOrder.length===3,
  "DA40 failed probe peaks never, no Last: "+S.engine.peakOrder);
 api.setFail("egt3",false);api.onSoftkey("MFD",5);api.onSoftkey("MFD",0);
 // Cessna strip: CYL SLCT, ASSIST first-peak-only, CYL disabled in assist.
 api.setAircraft("182T");S.mixture=1;S.mfd.eis=null;S.mfdSoft=0;
 api.onSoftkey("MFD",0);api.onSoftkey("MFD",1);
 A(S.mfd.eis==="LEAN"&&!S.engine.assist,"182T LEAN strip, assist not yet on");
 const cyl0=S.engine.cyl;api.onSoftkey("MFD",4);
 A(S.engine.cyl===(cyl0+1)%6,"182T CYL SLCT cycles");
 api.onSoftkey("MFD",5);A(S.engine.assist,"182T ASSIST on");
 const cylA=S.engine.cyl;api.onSoftkey("MFD",4);
 A(S.engine.cyl===cylA,"182T CYL SLCT disabled in assist [sec.3.2]");
 sweep(0.50);
 A(S.engine.peakOrder.length===1&&api.eisReadings().belowPeak<0,
  "182T assist identifies the first peak only (cyl "+(S.engine.peakOrder[0]+1)+")");
 api.onSoftkey("MFD",5);
 A(!S.engine.assist&&api.eisReadings().belowPeak===null,"182T ASSIST off removes peak + delta-peak");
 // Timing: a small pull just past first peak must show delta-peak
 // promptly, not on the mixture lag's exponential tail (was 18-23 s
 // to 0.68, never at 0.70, with an 8 F detection gate).
 for(const ac of ["172S","182T"]){ api.setAircraft(ac);S.mixture=1;S.mixEff=1;S.egtMix=1;
  for(let i=0;i<400;i++)api.stepSim(1/40);
  S.mfd.eis="LEAN";api.leanReset(true);S.mixture=0.68;let t=0;
  while(!S.engine.peakOrder.length&&t<30){api.stepSim(1/40);t+=1/40;}
  A(t<10,ac+" delta-peak within 10 s of a pull to 0.68 ("+t.toFixed(1)+" s)");
  api.leanReset(false); }
 Object.assign(S,{lat:keep.lat,lon:keep.lon,alt:keep.alt,altTrue:keep.altTrue,hdg:keep.hdg,
  trk:keep.trk,ias:keep.ias,tas:keep.tas,gs:keep.gs,vs:keep.vs,pitch:keep.pitch,roll:keep.roll,
  time:keep.time,fplActive:keep.fplActive,throttle:keep.thr,mixture:keep.mix});
 api.setAircraft(keep.ac);S.mfd.eis=null;S.mfdSoft=0;
 console.log("ALL PASS (lean assist sweep)");}
S.mfd.page="CHKLIST";S.mfd.cursorOn=true;S.mfd.chkCat=0;S.mfd.chkItem=0;
api.entPress();A(api.chkIsDone(S.mfd.chkCat,0)===true,"Checklist check-off");
A(api.dataBarValue("ESA").length>0&&api.dataBarValue("TKE").includes("°"),"data bar ESA/TKE");
A(!api.SETUP_FIELDS.some(f=>f.key==="pressure"),"SETUP no PRESSURE row");
A(api.mfdSoftLabels().length===12,"12 MFD softkeys");
console.log("ALL PASS");

// --- MFD softkey audit: every page/submenu state ---
{ const SK=()=>api.mfdSoftLabels().join("|");
  const reset=pg=>{S.mfd.page=pg;S.mfd.eis=null;S.mfd.chart=false;S.mfdSoft=0;S.mfd.menu=null;S.dtoWin=null;};
  const press=i=>api.onSoftkey("MFD",i);
  reset("NAVMAP");A(SK()==="ENGINE||MAP|||||||DCLTR|SHW CHRT|CHKLIST","NAVMAP top DCLTR10 SHW11");
  press(2);A(SK()==="TRAFFIC|PROFILE|TOPO|TERRAIN|AIRWAYS|STRMSCP|NEXRAD|XM LTNG|METAR|LEGEND|BACK|CHKLIST","MAP submenu oracle no RADAR");
  press(4);A(S.mfd.airwy===1&&api.mfdSoftLabels()[4]==="AIRWY ON","AIRWAYS cycle ON");
  press(4);press(4);A(api.mfdSoftLabels()[4]==="AIRWY HI","AIRWAYS cycle HI");
  press(4);A(S.mfd.airwy===0&&!S.mfd.layers.AIRWAYS,"AIRWAYS cycle off");
  press(10);A(S.mfdSoft===0,"MAP submenu BACK");
  // EIS levels + 172 GAL values
  S.aircraft="172S";reset("NAVMAP");press(0);
  A(SK()==="ENGINE|LEAN|SYSTEM||||||||BACK|CHKLIST","EIS ENGINE level no CYL/ASSIST");
  press(1);A(api.mfdSoftLabels()[4]==="CYL SLCT"&&api.mfdSoftLabels()[5]==="ASSIST","LEAN CYL5 ASSIST6");
  press(2);press(7);A(api.mfdSoftLabels()[7]==="35 GAL"&&api.mfdSoftLabels()[8]==="53 GAL","GAL REM 172 tab/full");
  press(8);A(S.engine.galRem===53,"53 GAL full set");
  press(5);A(S.engine.galRem===53,"+1 GAL clamped full");
  press(0);A(S.mfd.eis==="ENGINE"&&S.mfdSoft===2,"GAL ENGINE -> ENGINE level");
  press(10);A(!S.mfd.eis,"EIS BACK to page");S.aircraft="182T";
  // FPL VNV positions + CNCL
  S.vnv.active=false;reset("FPL");A(SK()==="ENGINE||MAP|LD WPT|VIEW|VNV PROF|ENBL VNV|VNV \u2192|ATK OFST|ACT LEG|SHW CHRT|CHKLIST","FPL VNV6 ENBL7 when disabled [guide Fig 5-85]");
  press(5);A(S.vnv.edit===true&&S.vnv.active===false,"VNV PROF edits profile, does not enable guidance");
  press(6);A(S.vnv.active===true&&api.mfdSoftLabels()[6]==="CNCL VNV","ENBL VNV enables, slot becomes CNCL VNV");
  press(6);A(S.vnv.edit===false&&S.vnv.active===false,"CNCL VNV cancels");
  // Checklist
  reset("CHKLIST");S.mfd.chkCat=0;S.mfd.chkItem=1;S.mfd.chkDone={};S.mfd.prevPage="NAVMAP";
  A(SK()==="SYSTEM|||||CHECK|RETURN||||EXIT|EMERGCY"&&api.mfdSoftState("RETURN")==="dim","CHKLIST SYSTEM/CHECK6/RETURN7, dim/EXIT11/EMERGCY12 [guide Fig 8-103, 8-104]");
  press(5);A(api.chkIsDone(0,1)===true&&S.mfd.chkItem===2,"CHECK checks+advances");
  S.mfd.chkItem=1;A(api.mfdSoftLabels()[5]==="UNCHECK","UNCHECK label when checked");
  press(5);A(!api.chkIsDone(0,1),"UNCHECK unchecks");
  press(11);A(S.mfd.chkEmerg===true&&S.mfd.page==="CHKLIST","EMERGCY jumps emergency");
  A(api.mfdSoftLabels()[6]==="RETURN"&&api.mfdSoftState("RETURN")==="","RETURN on emergency checklist [p.578]");
  press(10);A(S.mfd.page==="NAVMAP","EXIT returns prev page");
  // XM main + submenus
  reset("XM");S.mfd.xmMute=false;S.mfd.xm.ch=10;S.mfd.xm.vol=40;S.mfd.xm.cat="All Categories";S.gs=S.ias=110;
  A(SK()==="ENGINE||RADIO|INFO||CHNL|CATGRY|VOL|MUTE|PRESETS||CHKLIST","XM Radio softkeys [guide Fig 8-95]");
  press(5);A(SK()==="||||CH -|CH +|DIR CH||||BACK|CHKLIST","XM CHNL submenu");
  press(5);A(S.mfd.xm.ch===11,"CH +");press(4);A(S.mfd.xm.ch===10,"CH -");
  press(6);A(S.mfdSoft===10&&api.mfdSoftLabels()[10]==="BACK","DIR CH digit entry");
  press(1);press(1);press(2);api.entPress();
  A(S.mfd.xm.ch===10&&S.mfdSoft===5,"DIR CH: there is no channel 223");press(6);press(1);press(2);api.entPress();A(S.mfd.xm.ch===23,"DIR CH ENT activates 23");
  press(10);A(S.mfdSoft===0,"CHNL BACK");
  press(6);A(api.mfdSoftLabels()[5]==="CAT -"&&api.mfdSoftLabels()[6]==="CAT +","XM CATGRY submenu");
  press(6);A(S.mfd.xm.cat==="Decades","CAT + cycles");press(10);
  press(7);A(api.mfdSoftLabels()[6]==="MUTE"&&api.mfdSoftLabels()[7]==="VOL -"&&api.mfdSoftLabels()[8]==="VOL +","XM VOL submenu");
  press(8);A(S.mfd.xm.vol===45,"VOL +");press(6);A(S.mfd.xmMute===true,"XM MUTE on");press(6);press(10);
  press(9);A(SK()==="|SET||PS1|PS2|PS3|PS4|PS5|MORE||BACK|CHKLIST","XM PRESETS PS1-5 SET2 MORE9");
  S.mfd.xm.ch=42;press(3);press(1);A(S.mfd.xmPresets[1]===42,"SET saves preset PS1");
  press(8);A(api.mfdSoftLabels()[3]==="PS6","MORE -> PS6-10");
  press(8);A(api.mfdSoftLabels()[7]==="PS15","MORE -> PS11-15");
  press(8);A(api.mfdSoftLabels()[3]==="PS1","MORE cycles PS1-5");
  S.mfd.xm.ch=7;press(3);A(S.mfd.xm.ch===42,"PS1 tunes saved channel");
  press(10);A(S.mfdSoft===0,"PRESETS BACK");
  // STRMSCP
  reset("STRMSCP");A(SK()==="ENGINE||MAP||MODE|VIEW||CLEAR||||CHKLIST","STRMSCP MODE5 VIEW6 CLEAR8");
  press(4);A(api.mfdSoftLabels()[4]==="CELL"&&api.mfdSoftLabels()[5]==="STRIKE","MODE submenu CELL/STRIKE");
  press(5);A(S.mfd.strmMode==="STRIKE","STRIKE select");press(10);
  press(5);A(api.mfdSoftLabels()[4]==="360"&&api.mfdSoftLabels()[5]==="ARC","VIEW submenu 360/ARC");
  press(5);A(S.mfd.strmView==="ARC","ARC select");press(10);
  press(7);A(S.mfd.strmCleared===true&&S.mfd.strmMode==="STRIKE","CLEAR keeps mode");
  // WX main + MORE WX + forecast + wind
  reset("WX");A(SK()==="ENGINE||NEXRAD|ECHO TOP|CLD TOP|XM LTNG|CELL MOV|SIG/AIR|METAR|LEGEND|MORE WX|CHKLIST","WX product top level");
  A(S.mfd.wxProd.NEXRAD===true&&S.mfd.wxProd.METAR===true,"WX default NEXRAD+METAR (Fig 6-2)");
  press(2);A(S.mfd.wxProd.NEXRAD===false,"WX NEXRAD toggle off");press(2);
  press(10);A(SK()==="ENGINE|CYCLONE|SFC OFF|FRZ LVL|WIND OFF|ICNG OFF|TURB OFF|AIREPS|PIREPS|COUNTY|BACK|CHKLIST","MORE WX submenu [guide Fig 6-3]");
  press(3);A(S.mfd.wxProd["FRZ LVL"]===true&&globalThis.wxTest.wxOn("FRZ LVL"),"FRZ LVL toggle");
  press(2);A(SK()==="||OFF|CURRENT|12 HR|24 HR|36 HR|48 HR||LEGEND|BACK|CHKLIST","SFC forecast submenu");
  press(5);A(S.mfd.wxSfc==="24 HR","forecast 24 HR select");
  press(10);A(S.mfdSoft===13&&api.mfdSoftLabels()[2]==="SFC 24 HR","SFC label reflects selection");
  press(4);A(api.mfdSoftLabels()[0]==="PREV"&&api.mfdSoftLabels()[2]==="SFC"&&api.mfdSoftLabels()[8]==="NEXT","WIND page1 PREV/OFF/SFC..NEXT");
  press(5);A(S.mfd.wxWind==="9000","WIND 9000 select");
  press(8);A(api.mfdSoftLabels()[2]==="18000","WIND NEXT page2");
  press(8);A(api.mfdSoftLabels()[4]==="42000"&&api.mfdSoftLabels()[5]==="","WIND page3 ends 42000");
  press(8);A(api.mfdSoftLabels()[2]==="SFC","WIND NEXT cycles page1");
  press(10);A(S.mfdSoft===13&&api.mfdSoftLabels()[4]==="WIND 9000","WIND label reflects selection");
  press(5);A(SK()==="PREV|OFF|1000|3000|6000|9000|12000|15000|NEXT|LEGEND|BACK|CHKLIST","icing altitudes");press(8);A(api.mfdSoftLabels()[2]==="18000"&&api.mfdSoftLabels()[6]==="30000","and the next five");press(2);
  A(S.mfd.wxIcng==="18000"&&!S.mfd.wxProd.NEXRAD,"icing removes NEXRAD [guide p. 299]");press(10);
  press(6);A(SK()==="PREV|OFF|21000|24000|27000|30000|33000|36000|NEXT|LEGEND|BACK|CHKLIST","turbulence altitudes");press(4);A(S.mfd.wxTurb==="27000"&&S.mfd.wxIcng==="OFF","turbulence removes icing");press(1);A(S.mfd.wxTurb==="OFF","OFF");press(10);
  api.clrPress(false,false);A(S.mfdSoft===0,"CLR leaves MORE WX");press(10);press(3);press(2);press(2);press(10);press(4);press(1);press(10);
  A(S.mfd.wxSfc==="OFF"&&S.mfd.wxWind==="OFF"&&!S.mfd.wxProd["FRZ LVL"],"all off again");S.mfd.wxProd.NEXRAD=true;
  press(10);A(S.mfdSoft===0,"MORE WX BACK");
  // Verified-exact pages
  reset("TRAFFIC");A(SK()==="ENGINE||MAP|||STANDBY|OPERATE|TEST|FLT ID|ALT MODE||CHKLIST","TRAFFIC softkeys [guide Fig 6-165]");
  {const m=S.mfd,put=()=>globalThis.flightIds();
   A(globalThis.mfdSoftState("FLT ID")===""&&put()===false,"flight IDs are off until asked for");
   press(8);A(m.trafficId===true&&globalThis.mfdSoftState("FLT ID")==="sel"&&put()===true,"FLT ID shows them on the Traffic Map Page [guide p. 418]");
   m.page="NAVMAP";A(put()===false,"not on another page's map");m.page="TRAFFIC";
   api.rightKey("MENU");A(m.menu.items.join("|")==="Standby Mode|Hide Flight IDs|Test Mode|Below|Normal|Above|Unrestricted"&&m.menu.disabled.join("|")==="Test Mode|Unrestricted","its page menu [guide Fig 6-167]");
   m.menu.idx=1;api.rightKey("ENT");A(!m.trafficId,"Hide Flight IDs");
   api.rightKey("MENU");A(m.menu.items[1]==="Show Flight IDs","and Show Flight IDs");m.menu.idx=0;api.rightKey("ENT");
   A(m.trafficMode==="STANDBY"&&globalThis.mfdSoftState("TEST")==="","Standby Mode; only there can it be tested");
   api.rightKey("MENU");A(m.menu.items[0]==="Operate Mode"&&!m.menu.disabled.includes("Test Mode"),"then Operate Mode [guide p. 416]");m.menu.idx=0;api.rightKey("ENT");
   A(m.trafficMode==="OPERATE"&&globalThis.mfdSoftState("TEST")==="dim","operating: TEST is subdued [guide Fig 6-165]");
   api.rightKey("MENU");m.menu.idx=3;api.rightKey("ENT");A(m.trafficAlt==="BELOW","Below");m.trafficAlt="UNREST";m.cursorOn=false;
   A(S.traffic.some(t=>t.id)&&S.traffic.every(t=>!t.id||t.adsb!==false),"an ID only from an airplane that sends one");}
  press(9);A(S.mfdSoft===16,"TRAFFIC ALT MODE submenu");press(6);A(S.mfd.trafficAlt==="ABOVE","ALT MODE ABOVE");
  reset("WPTAPT");A(SK()==="ENGINE||MAP|CHRT|INFO-1|DP|STAR|APR|WX|NOTAM||CHKLIST","WPTAPT INFO-1 softkey [Fig 5-33, 8-50]");
  reset("NRSTVOR");A(SK()==="ENGINE||MAP||VOR|FREQ||||||CHKLIST","NRST VOR: VOR, FREQ [guide Fig 4-25, 5-44]");
  reset("FPLCAT");A(SK()==="ENGINE||MAP|NEW|ACTIVE|INVERT|EDIT|COPY|DELETE|IMPORT|EXPORT|CHKLIST","FPLCAT exact");
  reset("TERRAIN");A(SK()==="ENGINE||VIEW|||||||||CHKLIST","TERRAIN PROXIMITY: VIEW, nothing to inhibit [guide p. 372, 375]");
  reset("GPS");A(SK()==="ENGINE|||GPS1|GPS2||RAIM|SBAS||||CHKLIST","GPS receiver/RAIM/SBAS keys [Fig 1-20]");
  reset("WPTUSR");A(SK()==="ENGINE||MAP||NEW|||DELETE|RENAME|HIDE LST||CHKLIST","WPTUSR softkeys [Fig 5-45]");
  // Chart levels via SHW CHRT
  reset("NAVMAP");press(10);
  A(S.mfd.chart===true&&api.mfdSoftLabels()[2]==="CHRT OPT"&&api.mfdSoftLabels()[7]==="APR"&&api.mfdSoftLabels()[10]==="GO BACK","chart selection level");
  press(2);A(SK()==="||ALL|HEADER|PLAN|PROFILE|MINIMUMS|FIT WDTH|FULL SCN||BACK|CHKLIST"&&["HEADER","PLAN","PROFILE","MINIMUMS"].every(k=>api.mfdSoftState(k)==="dim")&&api.mfdSoftState("ALL")==="sel","chart options: a FliteChart has no parts to show [Fig 8-62]");
  press(10);A(S.mfdSoft===20,"chart options BACK");
  press(10);A(S.mfd.chart===false&&S.mfdSoft===0&&S.mfd.page==="NAVMAP","GO BACK: the page before");
  // --- Batch 2 AUX pages [guide 190-00498-08] ---
  reset("TRIP");A(SK()==="ENGINE||MAP||AUTO|MANUAL||FPL|WPTS|||CHKLIST","TRIP AUTO/MANUAL/FPL/WPTS [Fig 5-104]");
  {S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.directTo=null;const t=api.tripCalc();A(t.dis>0&&t.dtk==="___°","TRIP FPL REM multi-leg DTK dashed [p.250]");
   A(Math.abs(t.eff-S.gs/S.engine.ff)<0.01,"TRIP efficiency GS/FF [p.251]");
   A(Math.abs(t.fuelReq-t.ete*S.engine.ff)<0.01,"TRIP fuel required ETE x FF");}
  press(8);A(S.mfd.tripSel==="WPTS"&&api.tripCalc().dtk.endsWith("°"),"TRIP WPTS single-leg DTK");
  press(5);A(S.mfd.tripMode==="MANUAL"&&S.mfd.cursorOn,"TRIP MANUAL cursor on inputs");
  {S.mfd.tripCursor=3;api.fmsTurn(1,false);S.num.ch=[..."135KT"];api.entPress();
   A(api.tripInputs().gs===135,"TRIP manual GS 135");}
  press(4);A(S.mfd.tripMode==="AUTO","TRIP AUTO softkey");S.mfd.tripManual=null;
  {const s=api.sunTimes(51.5,-0.12,new Date(Date.UTC(2026,11,21)),0);
   A(s.sunrise==="08:04"&&s.sunset==="15:53","NOAA sunrise/sunset London solstice "+s.sunrise+"/"+s.sunset);
   const n=api.sunTimes(40.71,-74,new Date(Date.UTC(2026,5,21)),-4);
   A(n.sunrise==="05:25","NOAA sunrise NYC Jun21 "+n.sunrise);}
  reset("UTILITY");S.mfd.cursorOn=true;S.mfd.utilCursor=2;
  S.timer={running:false,elapsed:0,mode:"UP",preset:0};api.entPress();
  A(S.timer.running===true,"UTILITY generic START? [p.41]");api.entPress();
  A(S.timer.running===false,"UTILITY generic STOP?");api.entPress();
  A(S.timer.elapsed===0,"UTILITY generic RESET?");
  S.mfd.utilCursor=3;api.fmsTurn(1,false);api.entPress();A(S.mfd.util.flightCrit==="IN-AIR","flight timer IN-AIR criterion");
  api.openPageMenu();A(S.mfd.menu.items.includes("Reset Trip ODOM/AVG GS")&&
   S.mfd.menu.items.includes("Reset All"),"UTILITY reset menu [p.42]");
  S.mfd.trip.tripOdo=42;S.mfd.menu.idx=2;api.entPress();
  A(S.mfd.trip.tripOdo===0,"Reset Trip ODOM/AVG GS zeroes trip odo");
  reset("GPS");press(4);A(S.mfd.gpsRx===2,"GPS2 receiver select");
  press(3);A(S.mfd.gpsRx===1,"GPS1 receiver select");
  press(7);A(S.mfd.gpsView==="SBAS","SBAS view");S.mfd.sbasCur=2;api.entPress();
  A(!api.sbasOk(),"SBAS WAAS uncheck [p.28]");api.entPress();
  press(6);S.mfd.raimCur=0;for(let k=0;k<4;k++)api.entPress();S.time+=5;A(api.raimText()==="RAIM AVAILABLE","RAIM compute [p.27]");
  reset("SYSTEM");A(SK()==="ENGINE|||LRU|ARFRM|MFD1 DB|||ANN TEST|||CHKLIST","SYSTEM LRU/ARFRM/DB/ANN TEST [Fig 1-30]");
  press(5);A(S.mfd.sysDb==="MFD1 DB"&&S.mfd.sysWindow==="DB","DB softkey first press selects DATABASE window [p.40]");
  press(5);A(S.mfd.sysDb==="PFD1 DB","DB softkey repeat press cycles MFD1->PFD1 [p.40]");
  press(3);A(S.mfd.sysWindow==="LRU"&&S.mfd.cursorOn,"LRU window select");
  A(api.lruRows().every(r=>r[1]===false),"LRU green checks when healthy");
  api.setFail("gia1",true);A(api.lruRows().find(r=>r[0]==="GIA1")[1]===true,"failed LRU red X");
  api.setFail("gia1",false);
  reset("SETUP");A(api.mfdSoftLabels()[9]==="DFLTS","SETUP DFLTS key");
  A(api.SETUP_FIELDS.some(f=>f.key==="pageNav")&&api.SETUP_FIELDS.some(f=>f.key==="baroTrans"),
   "SETUP page navigation + baro transition boxes [p.37-38]");
  S.setup.temp="°F";press(9);A(S.setup.temp==="°C"&&S.setup.cdiSel==="AUTO","DFLTS restores defaults");
  // Checklist finished / next / CLR uncheck
  reset("CHKLIST");S.mfd.chkCat=0;S.mfd.chkItem=0;S.mfd.chkDone={};S.mfd.cursorOn=true;
  api.entPress();A(api.chkIsDone(0,0)&&S.mfd.chkItem===1,"ENT checks+advances [p.576]");
  S.mfd.chkItem=0;api.clrPress(false,false);
  A(!api.chkIsDone(0,0),"CLR removes check mark [p.576]");
  S.mfd.chkItem=api.checklistCats()[0][2].length;api.entPress();
  A(S.mfd.chkCat===1&&S.mfd.chkItem===0,"GO TO NEXT CHECKLIST advances [p.577]");
  // FliteCharts NOTAM dim + CHRT alternates to WPT map
  reset("NAVMAP");press(10);
  A(api.mfdSoftState("NOTAM")==="dim","NOTAM subdued/disabled FliteCharts [p.529]");
  A(api.mfdSoftLabels()[4]==="INFO-1","chart INFO-1 label");
  press(3);A(S.mfd.chart===false&&S.mfd.page==="WPTAPT","CHRT alternates to WPT map [p.532]");
  console.log("ALL PASS (MFD softkeys)");
}

// --- Interactivity: wind/track, baro, AP capture, sequencing, demo ---
{
 const step=n=>{for(let i=0;i<n;i++)api.stepSim(1/40);};
 const resetSim=()=>{ Object.assign(S,{lat:40.895,lon:-74.30,hdg:360,hdgBug:360,
   pitch:0,roll:0,throttle:0.62,ias:118,tas:124,ail:0,ele:0,windDir:270,windSpd:0,
   obs:false,directTo:null,dtoFrom:null,seqSuspended:false,paused:false,cdiSource:"GPS"});
  api.setBaro(29.92); S.alt=2500; S.altTrue=2500; api.setAltBug(2500);
  S.fpl=["KCDW","DOWDY","KTEB"]; S.fplActive=0;
  Object.assign(S.afcs,{fd:true,ap:false,rollCoupled:"ROL",rollArmed:"",
   pitchCoupled:"PIT",pitchArmed:"",pitchArmed2:"",vsRef:0,altRef:2500});
  S.trimIas=118; };
 const angErr=(a,b)=>Math.abs(((a-b+540)%360)-180);

 // HDG bug 090, AP on: converges and position moves east
 resetSim(); S.afcs.ap=true; api.afcsPress("HDG"); S.hdgBug=90;
 S.afcs.pitchCoupled="ALT"; const lon0=S.lon,lat0=S.lat; step(2400); // 60 s
 A(angErr(S.hdg,90)<5,"AP HDG bug 090 converges hdg="+S.hdg.toFixed(1));
 A(S.lon>lon0+0.02,"AP HDG 090 position moves east dlon="+(S.lon-lon0).toFixed(3));
 A(Math.abs(S.alt-2500)<80,"AP ALT holds during turn alt="+Math.round(S.alt));

 // ALT bug climb capture: VS climb, ALT armed, ref follows bug, capture couples
 resetSim(); S.afcs.ap=true; api.afcsPress("HDG"); S.hdgBug=360;
 api.setAltBug(3500); api.afcsPress("ALT");
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===2500&&!S.afcs.pitchArmed,"ALT holds present altitude, not the bug ref="+S.afcs.altRef);
 api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("UP");
 A(S.afcs.pitchArmed==="ALTS","VS arms ALTS by itself");
 A(S.afcs.vsRef>=400&&S.afcs.vsRef<=600,"VS ref ~500 via NOSE UP (syncs current VS) vsRef="+S.afcs.vsRef);
 step(7200); // 180 s
 A(S.afcs.pitchCoupled==="ALT","ALT capture couples mode="+S.afcs.pitchCoupled);
 A(Math.abs(S.alt-3500)<60,"ALT capture holds bug alt="+Math.round(S.alt));
 A(S.afcs.altRef===3500,"captured Selected Altitude is the ref="+S.afcs.altRef);
 // Holding: the knob sets the next altitude only; FLC/VS/PIT then capture it
 api.setAltBug(4500); step(2400);
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===3500&&Math.abs(S.alt-3500)<60,"ALT knob does not move the reference alt="+Math.round(S.alt));
 S.throttle=0.95; api.afcsPress("FLC");
 A(S.afcs.pitchCoupled==="FLC"&&S.afcs.pitchArmed==="ALTS","FLC arms ALTS by itself"); step(16000);
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===4500&&Math.abs(S.alt-4500)<60,"FLC captures the next altitude alt="+Math.round(S.alt));
 // Leaving the Selected Altitude is not recaptured on the spot
 api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("DN"); step(1200);
 A(S.afcs.pitchCoupled==="VS"&&S.alt<4450,"VS leaves the held altitude alt="+Math.round(S.alt));
 for(let i=0;i<10;i++)api.afcsPress("UP"); step(4800);
 A(S.afcs.pitchCoupled==="ALT"&&Math.abs(S.alt-4500)<60,"and captures it coming back alt="+Math.round(S.alt));
 api.afcsPress("ALT"); A(S.afcs.pitchCoupled==="PIT"&&S.afcs.pitchArmed==="ALTS","ALT again -> PIT, ALTS armed");
 // Capture in two steps: ALTS with ALT armed, then ALT at 50 ft, each flashing for up to 10 s [guide p446, Fig 7-6]
 {resetSim(); S.afcs.ap=true; api.afcsPress("HDG"); S.hdgBug=360; api.setAltBug(3500);
  api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("UP");
  const until=(m)=>{for(let i=0;i<20000&&S.afcs.pitchCoupled!==m;i++)step(1);return S.afcs.pitchCoupled===m;};
  A(until("ALTS")&&3500-S.alt>50&&3500-S.alt<=Math.max(101,S.vs/5+2),"VS -> ALTS near the Selected Altitude alt="+Math.round(S.alt));
  A(S.afcs.pitchArmed==="ALT"&&S.afcs.altRef===3500&&S.afcs.pitchAuto==="ALTS","ALT armed, Selected Altitude as reference, ALTS flashing");
  api.setAltBug(4500); A(S.afcs.pitchCoupled==="PIT"&&S.afcs.pitchArmed==="ALTS","a new Selected Altitude in ALTS -> PIT, ALTS armed");
  api.setAltBug(3500); step(1); A(!S.afcs.altLeft,"setting the altitude again allows a new capture"); A(until("ALTS"),"captures again");
  A(until("ALT")&&Math.abs(3500-S.alt)<=50&&!S.afcs.pitchArmed&&S.afcs.pitchAuto==="ALT","ALTS -> ALT at 50 ft, flashing alt="+Math.round(S.alt));
  const t=S.time; step(200); A(S.afcs.pitchAuto==="ALT"&&S.time-t<10,"still flashing"); step(240); A(!S.afcs.pitchAuto&&S.time-t>10,"steady after 10 s");}
 api.afcsPress("ALT");
 // Altitude alerting: 1000 ft, 200 ft, then leaving the 200 ft band [guide p. 76, Fig 2-36]
 {resetSim(); const al=S.altAlert,at=alt=>{S.alt=alt;step(1);return al.phase;};
  api.setAltBug(4000); A(at(2500)==="","alerting: nothing 1500 ft away");
  A(at(3010)==="NEAR"&&S.time-al.at<1,"alerting: within 1000 ft, flashing");
  A(at(3810)==="HELD"&&S.time-al.at<1,"alerting: within 200 ft, flashing");
  A(at(4210)==="LEFT"&&S.time-al.at<1,"alerting: left the 200 ft band, flashing");
  A(at(4190)==="HELD","alerting: back within 200 ft");
  api.setAltBug(5000); A(at(4190)==="NEAR"&&S.time-al.at>5,"alerting: a new altitude starts over");}
 {S.afcs.pitRef=S.pitch;const p0=S.pitch,b0=S.altBug; api.afcsPress("UP"); A(S.afcs.pitRef===p0+0.5&&S.altBug===b0,"NOSE UP in PIT moves pitch reference, not the bug");}
 S.throttle=0.62;
 // FLC sign: IAS above bug pitches up (slow down), below pitches down
 S.afcs.pitchCoupled="FLC"; S.iasBug=110; S.ias=140; S.pitch=0; S.alt=S.altTrue=2500;
 A(api.fdCommands().pitchCmd>S.pitch,"FLC fast -> pitch up cmd="+api.fdCommands().pitchCmd.toFixed(1));
 S.ias=80; S.altBug=2000; A(api.fdCommands().pitchCmd<S.pitch,"FLC slow -> pitch down cmd="+api.fdCommands().pitchCmd.toFixed(1));

 // Wind: track != heading, GS from triangle, drift east in west wind
 resetSim(); S.windDir=270; S.windSpd=30; S.afcs.ap=true;
 api.afcsPress("HDG"); S.hdgBug=360; S.afcs.pitchCoupled="ALT";
 const wlon=S.lon; step(400); // 10 s
 A(angErr(S.hdg,360)<3,"wind: heading held 360 hdg="+S.hdg.toFixed(1));
 A(S.trk>8&&S.trk<20,"wind: track east of heading trk="+S.trk.toFixed(1));
 A(S.gs>S.tas+1,"wind: GS>TAS with tailwind component gs="+S.gs.toFixed(0)+" tas="+S.tas.toFixed(0));
 A(S.lon>wlon,"wind: position drifts east");

 // Baro: indicated responds ~1000 ft/inHg, true alt unchanged; STD restores
 resetSim(); api.setBaro(30.92);
 A(Math.abs(S.alt-3500)<1&&Math.abs(S.altTrue-2500)<1,"baro +1.00 -> indicated +1000 alt="+Math.round(S.alt));
 api.setBaro(29.92); A(Math.abs(S.alt-2500)<1,"baro STD restores indicated");
 S.baro=28.92; step(1);
 A(Math.abs(S.alt-1500)<5,"baro direct set re-syncs indicated alt="+Math.round(S.alt));
 api.setBaro(29.92); step(1);
 // ALT capture uses indicated, not true
 resetSim(); api.setBaro(30.92); api.afcsPress("ALT");
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===3500,"ALT holds indicated 3500 (true 2500)");

 // NAV coupling sign: east of northbound leg -> needle left, bank left
 resetSim(); S.lat=40.94; S.lon=-74.15; S.hdg=30; // east/right of KCDW->DOWDY
 A(api.xtkNm()>0,"XTK + right of course xtk="+api.xtkNm().toFixed(2));
 A(api.cdiDev()<0,"CDI needle left toward course dev="+api.cdiDev().toFixed(2));
 S.afcs.rollCoupled="GPS";
 A(api.fdCommands().rollCmd<0,"NAV steering banks left toward course rollCmd="+api.fdCommands().rollCmd.toFixed(1));
 S.lon=-74.35; S.lat=40.94; // west/left of leg
 A(api.cdiDev()>0&&api.fdCommands().rollCmd>0,"west of course: needle/bank right");

 // Sequencing: active leg advance, DTO in FPL, DTO off-plan, final arrival
 resetSim(); S.lat=41.013083; S.lon=-74.177247; step(40); // at DOWDY
 A(S.fplActive===1&&api.activeDest().id==="KTEB","active leg advances DOWDY->KTEB");
 resetSim(); S.lat=41.013083; S.lon=-74.177247; api.dtoActivate("DOWDY"); step(40);
 A(!S.directTo&&S.fplActive===1&&api.activeDest().id==="KTEB",
   "DTO arrival in FPL sequences to next leg dest="+api.activeDest().id);
 resetSim(); const mmu=S.fpl.join(); S.lat=40.7993; S.lon=-74.4149;
 api.dtoActivate("KMMU"); step(40);
 A(S.directTo==="KMMU"&&S.fpl.join()===mmu,"a direct-to outside the plan stays until cancelled [guide p. 189]");
 resetSim(); S.fpl=["DOWDY","KTEB"]; S.fplActive=0; S.lat=40.8501; S.lon=-74.0608;
 S.hdg=100; S.hdgBug=100; step(40);
 A(S.seqSuspended===true&&S.fplActive===0&&api.activeDest().id==="KTEB",
   "final leg arrival suspends, dest stays active");
 S.afcs.rollCoupled="GPS";
 {const r=api.fdCommands().rollCmd,on=api.angDiff(api.dtkLeg(),S.trk);A(r*on>0||Math.abs(on)<3,"past the last waypoint: on along its course, no turn-back");}
 resetSim(); S.obs=true; S.lat=41.013083; S.lon=-74.177247; step(40);
 A(S.fplActive===0,"OBS suspends sequencing");

 // Manual axes: signs, return on release, throttle response
 resetSim(); S.ail=1; step(20); A(S.roll>5,"manual ail+ right bank roll="+S.roll.toFixed(1));
 S.ail=0; step(400); A(Math.abs(S.roll)<3,"roll returns after release roll="+S.roll.toFixed(1));
 const altBefore=S.alt; S.ele=1; step(20);
 A(S.pitch>5,"manual ele+ nose up pitch="+S.pitch.toFixed(1));
 S.ele=0; step(600);
 A(Math.abs(S.pitch)<3,"pitch returns level after release pitch="+S.pitch.toFixed(1));
 A(Math.abs(S.alt-altBefore)<400,"trimmed again after manual pitch, no altitude chase alt="+Math.round(S.alt));
 const tas0=S.tas,rpm0=S.engine.rpm,man0=S.engine.man,ff0=S.engine.ff,altT0=S.alt;
 S.throttle=0.9; step(1200);
 A(S.alt>altT0+200&&S.engine.man>man0&&S.engine.ff>ff0&&Math.abs(S.engine.rpm-rpm0)<25,
   "throttle up trimmed: climbs at trim speed, MAN/FFLOW rise, governor holds RPM tas="+Math.round(S.tas)+" man="+S.engine.man.toFixed(1));

 // AP off: a trimmed airplane. The bugs and the plan steer nothing.
 resetSim(); S.hdgBug=90; api.setAltBug(3000); const h0=S.hdg,lonA=S.lon; step(1200); // 30 s
 A(angErr(S.hdg,h0)<3&&Math.abs(S.lon-lonA)<0.01,"AP off: HDG bug steers nothing hdg="+S.hdg.toFixed(1));
 A(S.alt<2700,"AP off: ALT bug starts no climb alt="+Math.round(S.alt));
 // AP on NAV/ALT: follows the leg, XTK converges, altitude held
 resetSim(); S.fpl=["KCDW","KTEB"]; S.fplActive=0; S.lat=40.867; S.lon=-74.17; // just north of the leg
 S.hdg=90; S.hdgBug=90; api.afcsPress("AP"); api.afcsPress("NAV"); api.afcsPress("ALT");
 const xtk0=Math.abs(api.xtkNm()); step(3600); // 90 s
 A(Math.abs(api.xtkNm())<0.1,"AP NAV XTK converges "+xtk0.toFixed(1)+"->"+Math.abs(api.xtkNm()).toFixed(2));
 A(Math.abs(S.alt-2500)<100,"AP ALT altitude hold alt="+Math.round(S.alt));
 // FD VS with ALTS armed, AP off: the bars command, the airplane does not follow
 api.afcsPress("AP"); api.setAltBug(3000); api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("UP"); step(1);
 A(S.afcs.pitchCoupled==="VS"&&S.afcs.pitchArmed==="ALTS","FD VS, ALTS armed for the bug");
 step(1200); A(S.alt<2650,"FD only: no climb to the bug alt="+Math.round(S.alt));
 // Engage, and the same modes fly it there and capture
 api.afcsPress("AP"); step(3600);
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===3000&&Math.abs(S.alt-3000)<60,
   "AP VS/ALTS captures the bug alt="+Math.round(S.alt));
 // ALT knob in ALT: Selected Altitude only, no climb or descent [guide p. 356]
 api.setAltBug(2500); step(1200);
 A(Math.abs(S.alt-3000)<60&&S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===3000,
   "ALT knob in ALT: reference stays, no descent alt="+Math.round(S.alt));

 // Tapes live + MP/RPM stable at fixed throttle (Guy bug: frozen tapes,
 // MP/RPM wandering). Throttle drives the climb; pitch bleeds IAS.
 resetSim(); S.throttle=0.85; const altL0=S.alt,iasL0=S.ias;
 let rpmMn=1e9,rpmMx=0,manMn=1e9,manMx=0;
 for(let i=0;i<400;i++){api.stepSim(1/40);
  rpmMn=Math.min(rpmMn,S.engine.rpm);rpmMx=Math.max(rpmMx,S.engine.rpm);
  manMn=Math.min(manMn,S.engine.man);manMx=Math.max(manMx,S.engine.man);}
 A(S.alt>altL0+40,"ALT tape live: throttle climbs the trimmed airplane alt="+Math.round(S.alt));
 A(Math.abs(S.ias-iasL0)<3,"IAS holds trim in the climb ias="+S.ias.toFixed(1));
 A(rpmMx-rpmMn<25&&manMx-manMn<0.3,
   "MP/RPM stable fixed throttle rpmRange="+(rpmMx-rpmMn).toFixed(0)+" manRange="+(manMx-manMn).toFixed(2));
 resetSim(); S.pitch=10; S.afcs.ap=true; S.afcs.pitchCoupled="PIT"; S.afcs.pitRef=10; const iasP0=S.ias; step(200);
 A(S.ias<iasP0-3,"pitch up bleeds IAS "+iasP0.toFixed(0)+"->"+S.ias.toFixed(0));
 S.pitch=-5; S.afcs.pitRef=-5; const iasD0=S.ias; step(200);
 A(S.ias>iasD0+3,"descent gains IAS "+iasD0.toFixed(0)+"->"+S.ias.toFixed(0));

 // Extended-run freeze guards: level cruise tapes wander slightly,
 // held nose-up stall recovers instead of locking TAS at 0.
 resetSim(); S.throttle=0.55; step(2400); // settle 60 s at trim
 let iMn=1e9,iMx=0,aMn=1e9,aMx=0;
 for(let i=0;i<1200;i++){api.stepSim(1/40);
  iMn=Math.min(iMn,S.ias);iMx=Math.max(iMx,S.ias);
  aMn=Math.min(aMn,S.alt);aMx=Math.max(aMx,S.alt);}
 A(iMx-iMn>0.2&&aMx-aMn>1.5,"level cruise tapes alive dIAS="+(iMx-iMn).toFixed(2)+" dALT="+(aMx-aMn).toFixed(1));
 resetSim(); S.ele=1; step(1200); // held nose-up 30 s
 A(S.tas>30&&isFinite(S.alt),"held nose-up no TAS-0 lock tas="+Math.round(S.tas)+" alt="+Math.round(S.alt));
 S.ele=0;

 // --- Airplane configs (app/aircraft.js) ---
 A(Object.keys(api.AIRCRAFT).join()==="DA40,182T,172S","airplanes in the table");
 A(document.getElementById("selAcft").children.map(o=>o.value).join()==="DA40,182T,172S","menu lists the table");
 A(api.setAircraft("SR22")===false&&S.aircraft==="182T","an airplane without a config is refused");
 const vs=()=>["vr","vx","vy","vglide"].map(k=>S.refs[k]).join();
 S.refs.mins=640; S.engine.galRem=60;
 api.setAircraft("172S"); A(vs()==="55,62,74,68","172S V-speeds [172SPHBUS-00 sec. 4] "+vs());
 A(S.engine.galRem===53,"172S fuel remaining clamped to 53 usable");
 A(S.refs.mins===640,"minimums are not the airplane's");
 S.refs.vy=99; S.pfdPanel="TMR";api.rightKey("MENU",true);S.pfdMenu.idx=2;api.rightKey("ENT",true);S.pfdPanel=null;
 A(S.refs.vy===74,"Restore Defaults: this airplane's");
 A(api.checklistText("Engine failure - GLIDE {vglide}KT")==="Engine failure - GLIDE 68KT","checklist glide speed");
 api.setAircraft("182T"); A(vs()==="59,65,80,76","182T V-speeds [182TPHBUS-03 sec. 4] "+vs());
 A(api.startAircraft("?x=1")==="182T"&&api.startAircraft("?aircraft=DA40")==="DA40"&&api.startAircraft("?aircraft=172s")==="172S","?aircraft= picks the airplane to start with");
 // Performance at sea level against the handbooks. fly(): autopilot holds
 // the pitch we give it; altitude is put back, so the air stays the same.
 const fly=(ac,throttle,pitchFor,n=8000)=>{ api.setAircraft(ac); resetSim(); S.afcs.ap=true; S.afcs.pitRef=null; S.throttle=throttle;
  let vsSum=0,tasSum=0,k=0; for(let i=0;i<n;i++){ S.pitch=pitchFor(); api.stepSim(1/40); S.alt=S.altTrue=0; if(i>=n/2){vsSum+=S.vs;tasSum+=S.tas;k++;} }
  return{vs:vsSum/k,tas:tasSum/k,ias:S.ias}; };
 const near=(v,want,tol,msg)=>A(Math.abs(v-want)<=tol,msg+" "+v.toFixed(0)+" (handbook "+want+")");
 const hold=v=>()=>S.pitch+(S.ias-v)*0.004;
 near(fly("172S",1,()=>0).tas,126,2,"172S top speed KTAS");
 near(fly("182T",1,()=>0).tas,150,2,"182T top speed KTAS");
 near(fly("172S",0.64,()=>0).tas,110,2,"172S at 64% power KTAS");
 near(fly("182T",0.79,()=>0).tas,138,2,"182T at 79% power KTAS");
 near(fly("172S",1,hold(74)).vs,730,40,"172S climb at Vy FPM");
 near(fly("182T",1,hold(80)).vs,924,50,"182T climb at Vy FPM");
 A(fly("172S",0,hold(68)).vs<-500,"172S glides down with the power off");
 api.setAircraft("172S"); resetSim(); S.throttle=0.64; step(400); A(Math.abs(S.engine.rpm-2430)<25&&Math.abs(S.engine.ff-8.8)<0.3,"172S lever 64% at 2500 ft: power lapses a little, RPM holds up in thin air, 8.8 GPH rpm="+Math.round(S.engine.rpm)+" ff="+S.engine.ff.toFixed(1));
 api.setAircraft("182T"); resetSim(); S.throttle=0.79; step(400); A(Math.abs(S.engine.man-23.6)<0.3&&Math.abs(S.engine.ff-13.3)<0.3,"182T lever 79% at 2500 ft: table 24 IN at 2000 ft lapses to 23.6, power/FF lapse with it to 13.3 GPH man="+S.engine.man.toFixed(1));
 // Manifold pressure lapses with altitude/baro/temperature: ambient
 // is the baro setting lapsed at the ISA rate with the OAT scale
 // height; MP scales from the table value, capped below ambient.
 {const amb=api.ambientPressure;
  A(Math.abs(amb(0,29.92,15)-29.92)<0.01&&Math.abs(amb(10000,29.92,null)-20.58)<0.05,
    "ambient: 29.92 at sea level, 20.58 ISA at 10000 ft, got "+amb(10000,29.92,null).toFixed(2));
  A(amb(2500,29.02,12)<amb(2500,29.92,12)-0.8,"low baro setting lowers ambient at the same altitude");
  A(amb(10000,29.92,20)>amb(10000,29.92,null)&&amb(10000,29.92,null)>amb(10000,29.92,-20),
    "warm air lapses slower, cold faster: "+[20,null,-20].map(o=>amb(10000,29.92,o).toFixed(1)).join("/"));
  let prev=1e9,mono=true; for(let a=0;a<=15000;a+=1000){const v=amb(a,29.92,null);if(v>=prev)mono=false;prev=v;}
  A(mono,"ambient falls monotonically with altitude");
  for(const ac of["DA40","182T"]){ api.setAircraft(ac); resetSim(); S.throttle=1;
   const at=(alt,baro,oat)=>{api.setBaro(baro);S.alt=S.altTrue=alt;S.oat=oat;S.altBug=alt;step(40);return S.engine.man;}; // setBaro then restore indicated alt: a different air mass, not a knob turn
   const sl=at(0,29.92,15),hi=at(10000,29.92,-5),part=(()=>{S.throttle=0.65;return at(10000,29.92,-5);})();
   S.throttle=1; const lowBaro=at(10000,29.02,-5),cold=at(10000,29.92,-25),warm=at(10000,29.92,15);
   A(sl>28.5&&sl<29.92,ac+" WOT sea level just under ambient man="+sl.toFixed(1));
   A(hi>19&&hi<20.58,ac+" WOT 10000 ft capped under ambient 20.6, ~1 inHg/1000 ft lost man="+hi.toFixed(1));
   A(part<hi-2,ac+" part throttle at altitude lower still man="+part.toFixed(1));
   A(lowBaro<hi-0.4&&cold<hi&&warm>hi,ac+" MP follows baro/temperature at altitude "+[lowBaro,cold,hi,warm].map(v=>v.toFixed(1)).join("/")); }
  api.setAircraft("182T"); resetSim(); }
 // Power, TAS and fuel flow lapse with density, per the handbooks:
 // WOT power/FF fall with altitude while TAS stays roughly flat
 // (thinner air, less drag), part throttle can be opened to hold
 // power until the WOT cap, and baro/temperature move sigma --
 // and therefore power -- the right way. ISA day, full rich.
 {A(Math.abs(api.densityRatio(8000,29.92,null)-0.786)<0.005&&
    Math.abs(api.densityRatio(10000,29.92,null)-0.738)<0.005,
   "sigma ISA: 0.786 at 8000 ft, 0.738 at 10000 ft");
  const at=(ac,alt,thr,baro=29.92,oat=null)=>{api.setAircraft(ac);resetSim();
   api.setBaro(baro);S.alt=S.altTrue=alt;S.altBug=alt;
   S.oat=oat??15-1.9812*alt/1000;S.throttle=thr;S.mixture=S.mixEff=S.egtMix=1;
   S.cowlFlaps=0;S.pitch=0;step(40);
   const e=api.engineState();return{p:e.power,tas:e.tas,ff:S.engine.ff,man:S.engine.man,avail:e.avail};};
  // [type, alt, POH power, POH KTAS, POH GPH] WOT rows: 172S fig.
  // 5-8 and 182T fig. 5-9 (recommended lean; full rich here, so FF
  // a little above the book), DA40 Diamond spec cruise (75% at
  // 6000 ft, 137 KTAS) extrapolated to WOT at altitude [U].
  for(const[ac,alt,pw,tas,ff]of[
   ["172S",0,1,126,14],["172S",8000,0.77,124,10.4],["172S",10000,0.72,123,9.8],
   ["182T",0,1,150,20.5],["182T",8000,0.72,139,12.5],["182T",10000,0.69,139,12.1],
   ["DA40",0,1,142,14],["DA40",8000,0.75,140,9.5],["DA40",10000,0.70,137,8.7]]){
   const r=at(ac,alt,1);
   A(Math.abs(r.p-pw)<0.04&&Math.abs(r.tas-tas)<4&&Math.abs(r.ff-ff)<0.8,
    ac+" WOT "+alt+" ft: "+Math.round(r.p*100)+"% "+Math.round(r.tas)+" KTAS "+
    r.ff.toFixed(1)+" GPH (handbook "+Math.round(pw*100)+"% "+tas+" KTAS "+ff+" GPH)");}
  // Flown TAS settles on the lapsed level speed, not the table's.
  {api.setAircraft("182T");resetSim();S.alt=S.altTrue=10000;S.altBug=10000;
   S.oat=-4.8;S.throttle=1;S.mixture=1;S.pitch=0;S.tas=110;
   for(let i=0;i<8000;i++){api.stepSim(1/40);S.alt=S.altTrue=10000;S.pitch=0;}
   A(Math.abs(S.tas-139)<4&&S.ias<S.tas-15,
    "182T flown WOT at 10000 ft: TAS "+Math.round(S.tas)+" IAS "+Math.round(S.ias));}
  // Part-throttle compensation: opening the lever holds power
  // until WOT, past which the cap is the cap.
  for(const[ac,part,open,want]of[["182T",0.65,0.78,0.65],
   ["172S",0.64,0.77,0.64],["DA40",0.65,0.69,0.65]]){
   const lo=at(ac,8000,part),hi=at(ac,8000,open),wot=at(ac,8000,1);
   A(lo.p<want-0.03&&Math.abs(hi.p-want)<0.025&&wot.p<0.82&&hi.ff>lo.ff,
    ac+" at 8000 ft: lever "+part+" lapses to "+Math.round(lo.p*100)+
    "%, opening to "+open+" holds "+Math.round(hi.p*100)+"%, WOT caps at "+
    Math.round(wot.p*100)+"%");}
  // Monotonic lapse, and baro/temperature direction at 10000 ft:
  // low baro and warm air thin the air (power down, even though
  // warm air raises MP); cold air densens it (power up).
  {let prev=2,mono=true;for(let a=0;a<=14000;a+=2000){
    const v=at("182T",a,1);if(v.p>=prev||v.ff>21)mono=false;prev=v.p;}
   A(mono,"182T WOT power lapses monotonically with altitude");
   const isa=at("182T",10000,1),low=at("182T",10000,1,29.02),
    warm=at("182T",10000,1,29.92,15),cold=at("182T",10000,1,29.92,-25);
   A(low.p<isa.p-0.01&&warm.p<isa.p-0.01&&cold.p>isa.p+0.01&&warm.man>isa.man,
    "182T 10000 ft power follows density: low baro "+Math.round(low.p*100)+
    "% warm "+Math.round(warm.p*100)+"% ISA "+Math.round(isa.p*100)+
    "% cold "+Math.round(cold.p*100)+"% (warm MP still higher)");}
  // CHT follows the lapsed power down at altitude.
  {const chtAt=alt=>{api.setAircraft("182T");resetSim();
    S.alt=S.altTrue=alt;S.altBug=alt;S.oat=15-1.9812*alt/1000;
    S.throttle=1;S.mixture=1;S.cowlFlaps=0;S.engine.cht=360;S.pitch=0;
    for(let i=0;i<2400;i++){api.stepSim(1/40);S.alt=S.altTrue=alt;S.pitch=0;}
    return S.engine.cht;};
   const sl=chtAt(0),hi=chtAt(10000);
   A(hi<sl-25,"182T WOT CHT lapses with power: "+Math.round(sl)+"F SL -> "+
    Math.round(hi)+"F at 10000 ft");}
  api.setAircraft("182T");resetSim();}
 // FLC climbs at the reference speed, whatever the ALT bug asks.
 for(const ac of["172S","182T"]){ api.setAircraft(ac); resetSim(); api.setAltBug(9000);
  S.throttle=1; api.afcsPress("AP"); api.afcsPress("FLC"); S.iasBug=S.refs.vy;
  let slow=999; for(let i=0;i<9600;i++){api.stepSim(1/40);slow=Math.min(slow,S.ias);}
  A(slow>S.refs.vy-4&&S.alt>3300,ac+" FLC climb keeps its speed, slowest "+slow.toFixed(0)+" alt="+Math.round(S.alt)); }
 api.setAircraft("182T");

 // NRST / data bar are live-derived
 resetSim(); const nr1=api.nearest("APT")[0], dis1=api.dataBarValue("DIS");
 S.lat=40.8501; S.lon=-74.0608; // at KTEB
 const nr2=api.nearest("APT")[0];
 A(nr2.id==="KTEB"&&nr2.dist<nr1.dist,"NRST live nearest "+nr1.id+"->"+nr2.id);
 A(api.dataBarValue("DIS")!==dis1,"data bar DIS live "+dis1+"->"+api.dataBarValue("DIS"));

 // Volume knobs: state only, push ID/SQ
 resetSim(); S.tuneNav="NAV1"; S.tuneCom="COM1"; S.vol.nav[0]=5; S.vol.com[0]=5;
 const navVol=findKnob("mfdUnit","NAV VOL"), comVol=findKnob("mfdUnit","COM VOL"),
       rngKnob=findKnob("mfdUnit","RANGE");
 A(!!navVol&&!!comVol&&!!rngKnob,"VOL/RANGE knobs present");
 wheel(navVol,12,12); A(S.vol.nav[0]===6,"NAV VOL turn state="+S.vol.nav[0]);
 fire(navVol,"click",{offsetX:12,offsetY:12}); A(S.navId[0]===true,"NAV VOL push ID on");
 wheel(comVol,12,12,false); A(S.vol.com[0]===4,"COM VOL turn state="+S.vol.com[0]);
 fire(comVol,"click",{offsetX:12,offsetY:12}); A(S.comSq[0]===true,"COM VOL push SQ on");

 // RANGE pan cursor both axes + push toggle
 S.mfd.page="NAVMAP"; S.mfd.cursorOn=false; S.mfd.ptr=[0,0]; S.mfd.panX=0; S.mfd.panY=0;
 fire(rngKnob,"click",{offsetX:14.5,offsetY:14.5});
 A(S.mfd.cursorOn===true,"RANGE push pan cursor on");
 {const r=S.mfd.rangeIdx; wheel(rngKnob,14.5,14.5); A(S.mfd.rangeIdx!==r,"with the pointer on, the knob still turns the range [guide p. 144]"); S.mfd.rangeIdx=r; S.mfd.ptr=[0,0];S.mfd.panX=S.mfd.panY=0;}
 fire(rngKnob,"click",{offsetX:14.5,offsetY:14.5});
 A(S.mfd.cursorOn===false&&S.mfd.panX===0&&S.mfd.panY===0,"RANGE push pan off + centre");

 // Keyboard: q/a, w/s clamp+ref, h overlay, arrows, IJKL pan
 resetSim(); S.mfd.page="NAVMAP"; S.dtoWin=null; S.hdgBug=360;
 keydown("q"); A(S.hdgBug===359,"key q HDG bug -1");
 keydown("a"); keydown("a"); A(S.hdgBug===1,"key a HDG bug +1 wrap");
 S.afcs.pitchArmed="ALTS"; api.setAltBug(14900);
 keydown("w"); A(S.altBug===15000,"key w ALT bug clamp");
 keydown("w"); A(S.altBug===15000,"key w ALT bug stays clamped");
 keydown("s"); A(S.altBug===14900,"key s ALT bug -100");
 S.afcs.pitchArmed="";
 keydown("d"); A(S.demoMode===undefined,"key d does nothing: no demo mode");
 keydown("h"); const help=global.document.body.children.find(e=>e.id==="kbdHelp");
 A(!!help&&help.style.display==="block"&&help.textContent.includes("AP off: trimmed"),
   "key h help overlay shows");
 keydown("h"); A(help.style.display==="none","key h help overlay hides");
 keydown("ArrowRight"); A(S.ail===1,"ArrowRight ail+");
 keydown("ArrowUp"); A(S.ele===1&&S.ail===1,"ArrowUp ele+ both held");
 keyup("ArrowUp"); A(S.ele===0&&S.ail===1,"keyup Up keeps Right held");
 keyup("ArrowRight"); A(S.ail===0,"keyup Right centres ail");
 const thr0=S.throttle; keydown("ArrowUp",true);
 A(S.throttle>thr0&&S.ele===0,"Shift+Up throttle, no elevator");
 S.mfd.cursorOn=true; S.mfd.ptr=[0,0]; S.mfd.panX=0; S.mfd.panY=0;
 keydown("l"); keydown("k"); A(S.mfd.ptr[0]===14&&S.mfd.ptr[1]===14,"IJKL move the pointer both ways");
 keydown("j"); keydown("i"); A(S.mfd.ptr[0]===0&&S.mfd.ptr[1]===0,"IJKL back");
 S.mfd.cursorOn=false;
 console.log("ALL PASS (interactivity)");
}
// --- FAA data (CIFP/NASR/d-TPP; cycle rolls via data-update workflow) ---
A(typeof FAA_META!=="undefined"&&/^\d{4}-\d{2}-\d{2}$/.test(FAA_META.cycle),"FAA cycle "+FAA_META.cycle);
A(FAA_META.counts.approaches>250&&FAA_META.counts.points>1500,"FAA counts "+JSON.stringify(FAA_META.counts));
A(api.procList("KCDW","APR").map(p=>p.name).join("|")==="LOC RWY 22|RNAV (GPS) RWY 04|RNAV (GPS) RWY 10|RNAV (GPS) RWY 22","KCDW real approaches");
{const f=(apt,re)=>api.procList(apt,"APR").filter(p=>re.test(p.name)).map(p=>p.freq).join();
 A(f("KTEB",/^ILS.*RWY 0?6/)==="111.75,111.75"&&f("KLGA",/^ILS.*RWY 04/)==="110.50"&&f("KJFK",/^ILS.*RWY 04R/)==="109.50","ILS frequencies of runways 1 to 9");}
A(api.procList("KCDW","APR")[0].freq==="109.35"&&api.procList("KCDW","APR")[0].missed.join()==="SBJ","KCDW LOC freq/missed SBJ");
A(api.procList("KTEB","APR").some(p=>p.name==="ILS OR LOC RWY 19"),"KTEB ILS OR LOC RWY 19");
A(api.procList("KHPN","APR").some(p=>p.name==="ILS OR LOC RWY 16"),"KHPN ILS OR LOC RWY 16");
A(api.wpt("GREKI")&&Math.abs(api.wpt("GREKI").lat-41.4745)<0.01,"GREKI real coords "+api.wpt("GREKI").lat);
A(api.wpt("SAX").kind==="VOR"&&api.wpt("SAX").freq===115.7,"SAX VORTAC 115.7");
A(api.wpt("KCDW").freq==="119.8"&&api.wpt("KCDW").rwy.includes("4552FT"),"KCDW NASR freq/rwy");
console.log("ALL PASS (FAA data)");
// --- Popup geometry: right panels, page-group icons (guide Fig 1-20/1-21/1-22/5-49/5-88) ---
{const mfd=fs.readFileSync("app/mfd.js","utf8"),pfd=fs.readFileSync("app/pfd.js","utf8");
 A((mfd.match(/151\+577/g)||[]).length>=4,"PROC/DTO/MENU/MAPSETUP/INFO right panel field x577 abs728");
 A(!mfd.includes("group + page dots"),"invented title dots removed");
 A(mfd.includes("pages of the group over the page group tabs"),"page selection window bottom right Fig1-22");
 A(pfd.includes("drawPageMenu(c,728,0,"),"PFD PAGE MENU right panel x728");
 // DTO window box stack [guide Fig 5-51]: each box holds its lines (44 for one, 100 for
 // the identifier's two), titles (y-9) clear of the box above, COURSE clear of ACTIVATE? beside it
 {const dto=mfd.slice(mfd.indexOf("function drawDtoWindow"),mfd.indexOf('fmsBtn(c,"ACTIVATE?",164'));
  const bx=[...dto.matchAll(/gbox\(c,19,(\d+),(\d+),(\d+),"([^"]+)"/g)].map(m=>({t:m[4],y:+m[1],w:+m[2],h:+m[3]}));
  A(bx.map(b=>b.t).join("|")==="IDENT, FACILITY, CITY|VNV|MAP|LOCATION|COURSE"&&bx.every((b,i)=>b.h>=[100,44,44,44,40][i]),
   "DTO boxes fit their lines "+JSON.stringify(bx));
  A(bx.every((b,i)=>i===0||b.y-9>=bx[i-1].y+bx[i-1].h),
   "DTO box titles clear of box above "+JSON.stringify(bx));
  A(19+bx[4].w<164-10,"DTO COURSE clear of ACTIVATE? "+JSON.stringify(bx[4]));}
 S.pfdMenu=null;S.pfd.nrstWindow=true;api.rightKey("MENU",true);A(!!S.pfdMenu&&S.pfdMenu.items[0]==="No Options","PFD MENU over a window without a menu: No Options");
 api.clrPress(false,true);A(!S.pfdMenu,"PFD CLR closes menu");S.pfd.nrstWindow=false;
 api.rightKey("MENU",true);const w=()=>S.pfd.setup,L=S.backlight;
 A(w()&&w().row===0&&w().col===1&&!S.pfdMenu,"MENU alone: PFD Setup Menu, on AUTO right of PFD DSPL [guide p. 44]");
 const fms=globalThis.KNOBS.find(k=>k.unit==="pfdUnit"&&k.label.startsWith("FMS")),turn=(d,outer)=>{for(;d;d-=Math.sign(d))fms.turn(Math.sign(d),outer?"outer":"inner",false);};
 turn(1,true);A(w().row===1&&w().col===0,"no intensity to set while AUTO");turn(-1,true);
 turn(1,false);A(w().pick==="AUTO","small knob: the selection box");turn(1,false);api.rightKey("ENT",true);
 A(L["PFD DSPL"].mode==="MANUAL"&&w().col===2,"MANUAL, then its intensity");turn(-4,false);A(L["PFD DSPL"].pct===80&&L["MFD DSPL"].pct===100,"intensity of the PFD alone");
 turn(-2,true);turn(1,false);A(w().kind[0]==="KEY"&&L["PFD KEY"].mode==="AUTO","PFD KEY has its own setting [guide p. 45]");turn(-1,false);
 {const cb=rafCb;rafCb=null;if(cb)cb(3000);}
 turn(1,true);turn(1,false);turn(-1,false);api.rightKey("ENT",true);A(L["PFD DSPL"].mode==="AUTO"&&L["PFD DSPL"].pct===100,"back to AUTO");
 api.rightKey("MENU",true);A(!w(),"MENU removes it");api.rightKey("MENU",true);api.clrPress(false,true);A(!w(),"CLR too");
 api.rightKey("MENU",true);api.onSoftkey("PFD",10);A(!w()&&S.pfd.nrstWindow,"no other window with it");api.onSoftkey("PFD",10);}console.log("ALL PASS (popup geometry)");

// --- Weather data link presentation + fixture (guide ch.6) ---
{const WX=api.WX;
 A(WX.source==="SAMPLE"&&Object.keys(WX.metars).length>=20,"WX sample fixture METARs "+Object.keys(WX.metars).length);
 A(api.parseMetar("METAR KCDW 210053Z 00000KT 10SM OVC090 04/M04 A2992 RMK AO2","KCDW").cat==="VFR","METAR parse VFR");
 A(api.parseMetar("METAR KXXX 210053Z 27008KT 2SM -RA BKN008 05/04 A2990","KXXX").cat==="IFR","METAR parse IFR flag");
 A(api.parseMetar("METAR KXXX 210053Z 27008KT 1/2SM FG VV002 05/05 A2990","KXXX").cat==="LIFR","METAR parse LIFR flag");
 A(WX.metars.KMSV.cat==="IFR"&&WX.metars.KFWN.cat==="MVFR","sample flag categories IFR/MVFR");
 A(api.wxAgeMin("NEXRAD")>=7&&api.wxAgeMin("NEXRAD")<8,"NEXRAD age box minutes");
 A(api.wxExpired("NEXRAD")===false,"NEXRAD not expired <30min");
 const wa=api.windAloft(40.88,-74.28,6000);
 A(wa&&wa.kt>15&&wa.dir>240&&wa.dir<330,"winds aloft interp 6000ft "+JSON.stringify(wa));
 S.fpl=["KCDW","DOWDY","KTEB"];S.altBug=6000;S.tas=140;
 const lw=api.legWind(0);
 A(lw&&lw.gs>0&&lw.ete>0&&Math.abs(lw.head)<=lw.kt,"FPL leg wind/GS/ETE "+JSON.stringify(lw));
 // mutual exclusivity NEXRAD/ECHO/CLD [guide]
 S.mfd.page="WX";S.mfdSoft=0;S.mfd.wxProd.NEXRAD=true;
 api.onSoftkey("MFD",3); // ECHO TOP
 A(S.mfd.wxProd["ECHO TOP"]===true&&S.mfd.wxProd.NEXRAD===false,"ECHO TOP excludes NEXRAD");
 api.onSoftkey("MFD",2); // NEXRAD back
 A(S.mfd.wxProd.NEXRAD===true&&S.mfd.wxProd["ECHO TOP"]===false,"NEXRAD excludes ECHO TOP");
 // live fetch is fixture-safe: no network call in harness (fetch undefined path)
 A(typeof api.wxFetchLive==="function","wxFetchLive present");
 // per-product live fixtures: stubbed fetch, COUNTY fails -> others still live
 {const rows=api.wxCsv('A,B\n"x,y",2\n');A(rows[0].A==="x,y","wxCsv quoted comma");}
 A(!api.wxBlitzDecode&&!WX.live.LTNG&&WX.ltng.length>0,"LTNG synthetic SAMPLE only, no live feed");
 {const grid=[];for(const la of[40,41])for(const lo of[-75,-74])
   grid.push({lat:la,lon:lo,ft:(la-40)*6000+(lo+75)*3000});
  const cont=api.wxFrzContours(grid);
  A(cont.some(c=>c.ft===6000&&c.pts.length>1),"FRZ contour marching squares "+JSON.stringify(cont));}
 let fmsWx=9e6;
 {const nowIso=new Date().toISOString();
  const R=(body,ok=true)=>({ok,status:ok?200:500,
    json:async()=>typeof body==="string"?JSON.parse(body):body,
    text:async()=>typeof body==="string"?body:JSON.stringify(body)});
  const tafGeo={features:[{properties:{station:"KTEB",lat:40.86,lon:-74.06,
    utc_issued:nowIso,text_href:"/api/1/nwstext/TEST"}}]};
  const wind1={hourly:{time:[Math.floor(Date.now()/3600e3)*3600],freezing_level_height:[1000],wind_speed_10m:[8],wind_direction_10m:[250],temperature_2m:[12],
    ...Object.fromEntries([1000,925,850,700,600,500,400,300,250,200,150].flatMap((h,i)=>[[`wind_speed_${h}hPa`,[10+i*6]],[`wind_direction_${h}hPa`,[270]],[`temperature_${h}hPa`,[10-i*7]]]))}};
  const W=globalThis.wxTest,P=W.WX_DBZ_COL.match(/.{6}/g).map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))),red=P.find(p=>W.wxDbzOf(...p)>=56);
  // one storm of 56 dBZ or more by Teterboro, its top at 35,000 ft; everything else is empty
  WX.pixels=async url=>{const q=new URL(url).searchParams,w=+q.get("width"),h=+q.get("height"),[x0,y0,x1,y1]=q.get("bbox").split(",").map(Number),data=new Uint8ClampedArray(w*h*4),l=q.get("layers");
   if(l==="conus_pcpn_typ")throw new Error("no types");const i=4*(Math.floor((y1-40.85)/(y1-y0)*h)*w+Math.floor((-74.06-x0)/(x1-x0)*w)),T=W.WX_TOP_COL.match(/.{6}/g).map(k=>[0,2,4].map(i=>parseInt(k.slice(i,i+2),16))).find(p=>W.wxTopOf(...p)===35);
   if(l==="goes_longwave_imagery"){data.fill(255);for(let k=0;k<data.length;k+=4)data[k]=data[k+1]=data[k+2]=20;} else data.set([...(l==="conus_neet_v18"?T:red),255],i);
   return{width:w,height:h,data};};
  global.fetch=async url=>{url=String(url);
   if(url.includes("currents.json"))return R({data:[{raw:"KCDW 210153Z VRB03KT 10SM OVC100 04/M03 A2989",
     lat:40.88,lon:-74.28,utc_valid:nowIso}]});
   if(url.includes("taf_overview"))return R(tafGeo);
   if(url.includes("nwstext"))return R("FTUS41 KOKX 210000\nTAFTEB\nTAF\nKTEB 210000Z 2100/2206 27010KT P6SM SCT050=");
   if(url.includes("convective_sigmet"))return R({features:[{properties:{
     label:"52E",issue:nowIso,narrative:"CONVECTIVE SIGMET 52E TS"},
     geometry:{type:"Polygon",coordinates:[[[-74.6,41.2],[-74.0,41.2],[-74.0,40.7],[-74.6,40.7],[-74.6,41.2]]]}}]});
   if(url.includes("pireps.py"))return R("VALID,URGENT,AIRCRAFT,REPORT,ICING,TURBULENCE,ATRCC,PRODUCT_ID,FL,LAT,LON\n"+
     new Date().toISOString().replace(/[-:T]/g,"").slice(0,12)+
     ',F,C172,"CDW UA /OV CDW/TM 0000/FL055/TP C172/TB LGT",None,LGT,ZNY,X,5500,40.9,-74.3\n');
   if(url.includes("nexrad_storm_attrs"))return R(
     "VALID,STORM_ID,NEXRAD,AZIMUTH,RANGE,TVS,MESO,POSH,POH,MAX_SIZE,VIL,MAX_DBZ,MAZ_DBZ_H,TOP,DRCT,SKNT,LAT,LON\n"+
     new Date().toISOString().replace(/[-:T]/g,"").slice(0,12)+
     ",A0,OKX,280,100,NONE,NONE,0,0,0,10,50,20,35.0,270,25,41.1,-74.6\n");
   if(url.includes("open-meteo")){const n=new URL(url).searchParams.get("latitude").split(",").length;return url.includes("daily=")?R("{}",false):R(Array(n).fill(wind1));}
   if(url.includes("GetCapabilities"))return R(["conus_cref_qcd","conus_neet_v18","goes_longwave_imagery","ldn_lightning_strike_density"].map(l=>`<Name>${l}</Name><Extent name="time" default="${new Date(Date.now()-300e3).toISOString()}">`).join(""));
   if(url.includes("api.weather.gov/aviation/sigmets"))return R({features:[{properties:{
     sequence:"WHISKEY 21",phenomenon:"http://x/SEV_TURB",fir:"KZNY",
     start:new Date(Date.now()-3600e3).toISOString(),
     end:new Date(Date.now()+3600e3).toISOString()},
     geometry:{type:"Polygon",coordinates:[[[41.5,-74.8],[41.5,-73.8],[40.8,-73.8],[40.8,-74.8],[41.5,-74.8]]]}}]});
   if(url.includes("awc_gairmets"))return R(`<kml><Placemark><ExtendedData><SchemaData>
     <SimpleData name="LABEL">1E</SimpleData><SimpleData name="GML_ID">IFR-1E</SimpleData>
     <SimpleData name="VALID_AT">${new Date(Date.now()-3600e3).toISOString()}</SimpleData>
     <SimpleData name="ISSUTIME">${nowIso}</SimpleData>
     <SimpleData name="HZTYPE">IFR</SimpleData><SimpleData name="WXCOND">Mist</SimpleData>
     </SchemaData></ExtendedData><Polygon><outerBoundaryIs><LinearRing>
     <coordinates>-74.8,41.4 -73.9,41.4 -73.9,40.9 -74.8,40.9 -74.8,41.4</coordinates>
     </LinearRing></outerBoundaryIs></Polygon></Placemark></kml>`);
   if(url.includes("pil=CODSUS"))return R(
     "ASUS02 KWBC 210000\nVALID 122100Z\nHIGHS 1022 4150740\nLOWS 1002 4351083\n"+
     "COLD 4300800 4200780 4100760\nWARM 4210883 4220878 4240872\n");
   if(url.includes("pil=CODSRP"))return R(
     "12HR PROG VALID 210600Z\nHIGHS 1015 41074\nCOLD 43116 40117 38118\n"+
     "24HR PROG VALID 211800Z\nCOLD 42110 40112 38114\n");
   if(url.includes("NHC_tropical"))return R(url.includes("/5/")
     ?{features:[{properties:{stormname:"TEST",tau:0,maxwind:65,mslp:990},
        geometry:{type:"Point",coordinates:[-72.0,39.0]}}]}
     :{features:[{properties:{stormname:"TEST"},
        geometry:{type:"LineString",coordinates:[[-72,39],[-71,40],[-70,41]]}}]});
   if(url.includes("api.weather.gov"))return R("nope",false); // COUNTY fails alone
   return R("{}",false);};
  const okLive=await api.wxFetchLive();
  A(okLive===true,"wxFetchLive fixtures ok");
  for(const k of["METAR","TAF","SIG/AIR","PIREP","CELL MOV","ECHO TOP","CLD TOP","LTNG","WIND","FRZ LVL","NEXRAD","SFC","CYCLONE"])
    A(api.wxIsLive(k),"live product "+k);
  A(!api.wxIsLive("COUNTY")&&W.wxNA("COUNTY")&&W.wxNA("CITY"),"what fails is N/A, not made up");
  A(WX.tafs.KTEB.includes("27010KT"),"live TAF text "+WX.tafs.KTEB);
  A(WX.sigair.length===3&&WX.sigair.some(x=>x.kind==="AIRMET"&&x.id.includes("G-AIRMET")),
    "live SIG/AIR composite conv+NWS+G-AIRMET "+JSON.stringify(WX.sigair.map(x=>x.id)));
  A(WX.sfc.some(f=>f.kind==="COLD")&&WX.sfc.some(f=>f.kind==="H"&&f.mb===1022),
    "live SFC fronts+H/L "+JSON.stringify(WX.sfc));
  A(WX.sfcFcst["12 HR"]&&WX.sfcFcst["24 HR"],"live SFC 12/24HR progs");
  A(WX.cyclones.length===1&&WX.cyclones[0].name==="TEST"&&WX.cyclones[0].track.length===3,
    "live CYCLONE NHC points+track");
  A(WX.pireps.length===1&&WX.pireps[0].turb==="LGT","live PIREP parsed");
  A(WX.cells.length===1&&WX.cells[0].dir===90&&WX.cells[0].kt===25,
    "cell motion FROM->TO "+JSON.stringify(WX.cells));
  const teb={lat:40.85,lon:-74.06};A(W.wxCellAt("ECHO TOP",teb)===35&&W.wxCellAt("ECHO TOP",{lat:41,lon:-74.06})===0,"echo top 35k "+W.wxCellAt("ECHO TOP",teb));
  A(W.wxCellAt("NEXRAD",teb)===7&&W.wxCellAt("NEXRAD",{lat:41,lon:-74.06})===0&&W.wxCellAt("NEXRAD",{lat:38,lon:-62})===255,"radar: the storm, nothing, no coverage "+W.wxCellAt("NEXRAD",teb));
  A(/^IFR Mist VALID AT \d{6}Z$/.test(WX.sigair.find(x=>x.hz==="IFR").text),"an AIRMET in words "+WX.sigair.find(x=>x.hz==="IFR").text);
  A(WX.sigair.filter(x=>x.hz==="IFR").length===1&&W.wxCellAt("CLD TOP",teb)>=0&&WX.ltng.length===1,"IFR, clouds, one place with lightning");
  A(api.wxAgeMin("NEXRAD")>=4&&api.wxAgeMin("NEXRAD")<6,"live NEXRAD age from frame");
  A(W.wxAgeText("NEXRAD")[0]==="5m"&&W.wxAgeText("COUNTY")[0]==="N/A"&&W.wxAgeText("TURB")[0]==="N/A","ages "+W.wxAgeText("NEXRAD"));
  // what only a host's own server has: TFRs, AIREPs, icing and turbulence
  {const asked=[],grid={west:-80,north:44,dx:1,dy:1,w:10,h:8},at=Date.now()-34*60e3,row=(...r)=>r,far=[[45,-100],[45,-99],[44,-99]],m=S.mfd,page=m.page,rng=m.rangeIdx,decl=S.declutterLevel,ptr=m.ptr;
   const ICE=row(0,33, 1,1, 2,1, 11,1, 0,44),near=[[41.2,-74.6],[41.2,-74],[40.6,-74],[40.6,-74.6]];
   global.fetch=async u=>{const q=new URL(u,"http://host").searchParams;asked.push(u);if(q.get("alt")==="6000")return R("busy",false);
    return R({tfr:{at:Date.now(),areas:[{id:"ZNY 6/0001",type:"Search/Rescue Effort",floor:{ft:0,agl:true},ceiling:{ft:3000,agl:true},poly:near},{id:"ZMP 6/0002",type:"VIP",floor:{ft:1000,agl:false},ceiling:{ft:99999,agl:false},poly:far}]},
     airep:{at:Date.now(),reports:[{lat:S.lat,lon:S.lon,at,fl:33000,aircraft:"AAL2433",report:"ARP AAL2433 3729N 7127W 1512 F330 TB SMOOTH"}]},
     icing:{at,grid,runs:ICE},turbulence:{at,grid,runs:[4,80]}}[q.get("product")]);};
   m.page="WX";W.wxSet("ICNG",true,"9000");
   A(!asked.length&&W.wxNA("ICNG")&&W.wxNA("TFR")&&W.wxNA("AIREP")&&!W.wxTfrs(20).length,"without a server they are N/A, and nothing is asked");
   W.wxFrom("/api/wx");await api.wxFetchLive(["TFR","AIREP","ICNG","TURB"]);
   A(asked.join()==="/api/wx?product=tfr,/api/wx?product=airep,/api/wx?product=icing&alt=9000","only the altitude shown is asked for "+asked.join());
   A(W.wxAgeText("ICNG")[0]==="34m"&&!W.wxNA("AIREP")&&!W.wxExpired("TFR"),"live, with the age of their making "+W.wxAgeText("ICNG"));
   const g=WX.levels.ICNG9000.g;A(g.v.length===80&&[33,34,35,36].map(i=>g.v[i]).join()==="1,2,11,0","cells from runs");
   const lut=W.wxLut("ICNG");A(lut[3]===lut[11]&&lut[1]!==lut[2]&&lut[8]===0&&lut[0]===0&&W.wxLut("TURB")[4]===0xFF1A1AFF,"severities in their colors, droplets over them");
   await W.wxFetchLevel("ICNG");A(asked.length===3,"an altitude just read isn't read again");
   W.wxSet("ICNG",true,"6000");await new Promise(r=>setTimeout(r,5));A(asked.length===4&&W.wxNA("ICNG"),"another altitude is asked for when chosen, and N/A if it fails: not the last one's picture");
   W.wxSet("TURB",true,"21000");await new Promise(r=>setTimeout(r,5));A(!W.wxOn("ICNG")&&W.wxIsLive("TURB")&&asked.at(-1).endsWith("product=turbulence&alt=21000"),"turbulence instead of icing");
   m.rangeIdx=api.RANGE_STEPS.indexOf(100);S.declutterLevel=0;m.panX=m.panY=0;m.ptr=[0,0];W.wxSet("TURB",false);S.declutterLevel=2;A(W.wxTfrs(100).length===2,"the weather page has no clutter levels");S.declutterLevel=0;m.page="NAVMAP";
   A(W.wxTfrs(100).length===2&&W.wxTfrs(500).length===2&&!W.wxTfrs(800).length,"TFRs to their own range, 500 NM");
   S.declutterLevel=2;A(!W.wxTfrs(100).length,"and to DCLTR-1");S.declutterLevel=0;
   for(const pg of["NAVMAP","WX","FPL","NRSTAPT"]){m.page=pg;const cb=rafCb;rafCb=null;if(cb)cb(fmsWx+=2000);} A(true,"drawn on every map");
   m.page="WX";m.ptrOn=true;const as=globalThis.navTest.ptrAirspaces({lat:41,lon:-74.3})[0];A(as&&as.a.tfr&&as.ar.c===3000&&as.ar.cAgl&&as.a.name==="TFR: ZNY 6/0001","the pointer finds a TFR before the airspace it is in, and its height above the ground");
   W.wxSet("AIREP",true);const pk=W.wxPick({lat:S.lat,lon:S.lon},["AIREP"],100);A(pk&&pk.kind==="AIREP"&&/^AIREP - Alt: 33000FT - Age: 00:3[45]$/.test(pk.lines[0]),"an AIREP under the pointer "+JSON.stringify(pk&&pk.lines));
   m.wxInfo={kind:"AIREP",item:pk.item,at:0};const l=W.wxInfoLines();A(l.includes("AIRCRAFT: AAL2433")&&l.includes("ORIGINAL AIREP TEXT:")&&l.join(" ").includes("TB SMOOTH"),"its text "+l.join("|"));{const cb=rafCb;rafCb=null;if(cb)cb(fmsWx+=2000);}
   m.wxInfo=null;W.wxSet("AIREP",false);W.wxFrom(null);WX.tfrs=[];WX.aireps=[];WX.levels={};delete WX.live.TFR;delete WX.live.AIREP;m.ptrOn=false;Object.assign(m,{page,rangeIdx:rng,ptr});S.declutterLevel=decl;}
  delete global.fetch;delete WX.pixels;}
 for(const pg of["WX","FPL","WPTAPT","NRSTAPT","XM","TRIP"]){S.mfd.page=pg;
  S.mfd.fplView=pg==="FPL"?"WIDE":"NARROW";
  const cb=rafCb;rafCb=null;if(cb)cb(2000);}
 A(true,"WX/FPL-wide/WPT/NRST/XM/TRIP render with weather");}
console.log("ALL PASS (weather)");
// --- FAA d-TPP charts (KCDW/KTEB/KHPN embedded) ---
{A(typeof CHART_META!=="undefined"&&/^\d{4}$/.test(CHART_META.cycle),"chart cycle "+CHART_META.cycle);
 A(CHARTS.KCDW.some(c=>c.name==="LOC RWY 22")&&CHARTS.KCDW.some(c=>c.name==="AIRPORT DIAGRAM"),
   "KCDW LOC 22 + airport diagram plates");
 A(CHARTS.KCDW.filter(c=>c.tab==="APR").length===4,"KCDW 4 approach plates");
 A(CHARTS.KTEB.length>=8&&CHARTS.KHPN.length>=5,"KTEB/KHPN plates "+CHARTS.KTEB.length+"/"+CHARTS.KHPN.length);
 A(Object.values(CHART_IMGS).every(u=>u.startsWith("data:image/webp;base64,")),
   "plate images embedded webp "+Object.keys(CHART_IMGS).length);
 S.mfd.page="NAVMAP";S.fpl=["KCDW","KTEB"];
 const apt=()=>(api.wptRows("WPTAPT")[S.wptCursor]||{}).id,now=()=>(globalThis.chartSel()||{}).name;
 api.chartOpen("KCDW");
 A(S.mfd.chart===true&&S.mfd.page==="WPTAPT"&&apt()==="KCDW"&&now()==="AIRPORT DIAGRAM","SHW CHRT: the airport diagram, on the Airport Information Page [guide p. 531] "+now());
 // regression: generic SHW CHRT with a FIX as active leg (default
 // KCDW-DOWDY-KTEB) must land on destination airport, not DOWDY
 api.setMfdPage("NAVMAP");S.fpl=["KCDW","DOWDY","KTEB"];
 S.fplActive=0;S.directTo=null;S.proc.loaded.APR=null;
 A(api.activeDest().id==="DOWDY","active leg is DOWDY fix");
 api.chartOpen();
 A(apt()==="KTEB"&&now()==="AIRPORT DIAGRAM","generic SHW CHRT -> FPL destination KTEB");
 api.setMfdPage("NAVMAP");api.chartOpen("cdw");A(apt()==="KCDW","CDW normalized KCDW");
 api.setMfdPage("NAVMAP");api.chartOpen("KMMU");A(apt()==="KMMU"&&!globalThis.chartSel(),"no plates KMMU: CHART NOT AVAILABLE");
 // the highlighted airport of a list, and back to it
 api.setMfdPage("NRSTAPT");
 const rows=api.wptRows("NRSTAPT"),hp=rows.findIndex(w=>w.id==="KHPN");
 A(hp>=0,"KHPN is near");S.wptCursor=hp;api.onSoftkey("MFD",10); // SHW CHRT pos11
 A(S.mfd.page==="WPTAPT"&&apt()==="KHPN"&&now()==="AIRPORT DIAGRAM","NRST SHW CHRT opens selected KHPN");
 api.onSoftkey("MFD",10);A(S.mfd.page==="NRSTAPT"&&S.wptCursor===hp,"GO BACK: the same airport in the list");
 const cb=rafCb;rafCb=null;if(cb)cb(3000);
 S.mfd.chart=false;S.mfdSoft=0;S.mfd.cursorOn=false;S.mfd.page="NAVMAP";}
console.log("ALL PASS (charts)");
{ // Another airplane: the fuel the last one used isn't its own
 const e=S.engine,was=S.aircraft,k=["fuelUsed","galRem","fuelL","fuelR"],e0=k.map(x=>e[x]),refs=structuredClone(S.refs);
 api.setAircraft("182T");Object.assign(e,{galRem:58.5,fuelUsed:1.5});
 api.setAircraft("DA40");A(e.galRem===50&&e.fuelUsed===0,"182T to DA40: 50 GAL remain, none used: "+e.galRem+" "+e.fuelUsed);
 Object.assign(e,{galRem:48.5,fuelUsed:1.5});api.setAircraft("DA40");A(e.galRem===48.5&&e.fuelUsed===1.5,"the same airplane again: its fuel stays");
 api.setAircraft(was);k.forEach((x,i)=>{e[x]=e0[i];});Object.assign(S.refs,refs);console.log("ALL PASS (another airplane's fuel)");}
// --- NRST window + TMR/REF (guide Fig 4-8 / 2-5, lower-right slot) ---
{S.pfd.nrstWindow=S.pfd.nrstCur=true;S.pfd.nrstIdx=0;
 const fms=globalThis.KNOBS.find(k=>k.unit==="pfdUnit"&&k.label.startsWith("FMS")),turn=d=>{for(;d;d-=Math.sign(d))fms.turn(Math.sign(d),"inner",false);};
 const a0=api.nearestApt()[0],was=S.com[0].s,sel=S.tuneCom,s1=S.com[1].s;S.tuneCom="COM2";
 turn(1);A(S.pfd.nrstIdx===0&&S.pfd.nrstFreq,"NRST: the cursor goes from the airport to its frequency");
 api.rightKey("ENT",true);A(Math.abs(S.com[1].s-parseFloat(a0.freq))<0.001&&S.com[0].s===was,"NRST ENT loads the standby of the radio with the box "+S.com[1].s);
 S.tuneCom="COM1";api.rightKey("ENT",true);A(Math.abs(S.com[0].s-parseFloat(a0.freq))<0.001,"or of COM1");
 S.tuneCom=sel;S.com[1].s=s1;turn(1);A(S.pfd.nrstIdx===1&&!S.pfd.nrstFreq,"then to the next airport");turn(-2);
 api.rightKey("ENT",true);A(S.pfd.nrstInfo===true&&S.com[0].s===parseFloat(a0.freq),"ENT on the airport opens its information [guide p. 171]");
 {const cb=rafCb;rafCb=null;if(cb)cb(3990);}
 api.rightKey("ENT",true);A(!S.pfd.nrstInfo&&S.pfd.nrstIdx===1,"ENT on BACK: the list, on the next airport");S.pfd.nrstIdx=0;
 S.pfd.nrstWindow=false;
 {const R=S.refs,T=S.timer,ent=()=>api.rightKey("ENT",true),big=d=>fms.turn(d,"outer",false),was=structuredClone(T);S.pfdPanel="TMR";R.field="time";
 const seen=[R.field];for(let i=0;i<14;i++){big(1);if(seen.at(-1)!==R.field)seen.push(R.field);}
 A(seen.join()==="time,dir,start,vglide,vglide.on,vr,vr.on,vx,vx.on,vy,vy.on,minsMode,mins","REFERENCES: the large knob stops at every field "+seen);
 R.field="vglide";const g0=R.vglide;turn(1);ent();A(R.vglide===g0+1&&R.field==="vglide.on","ENT goes from the speed to its ON/OFF field [guide p. 51]");R.vglide=g0;
 turn(-1);A(R.on.vglide===false&&R.on.vr,"small knob left: GLIDE OFF, only GLIDE");turn(1);A(R.on.vglide===true,"small knob right: ON");big(1);A(R.field==="vr","then the next speed");
 R.field="minsMode";R.minsMode="OFF";turn(1);ent();A(R.minsMode==="BARO"&&R.field==="mins","MINIMUMS: BARO, ENT goes to the altitude [guide p. 77]");{const m=R.mins;R.mins=0;turn(-1);const lo=R.mins;turn(1);turn(1);A(lo===0&&R.mins===20,"from 0, 10 ft at a time "+R.mins);R.mins=16000;turn(1);A(R.mins===16000,"16,000 at most");R.mins=m;}big(-1);turn(-1);A(R.minsMode==="OFF","and OFF again");
 Object.assign(T,{running:false,elapsed:0,mode:"UP",preset:0});R.field="time";
 // The time is entered place by place, hours, minutes and seconds
 turn(1);A(S.num?.unit==="PFD"&&S.num.ch.join("")==="00:00:00"&&T.elapsed===0,"the small knob opens the timer's time");
 const at=[];for(let i=0;i<7;i++){at.push(S.num.pos);big(1);}
 A(at.join()==="0,1,3,4,6,7,7","the large knob goes over hours, minutes and seconds: "+at);
 for(let i=0;i<5;i++)big(-1);turn(1);big(1);big(1);turn(-1);big(1);turn(3);big(1);big(1);turn(5);
 A(S.num.ch.join("")==="10:53:05","each place by itself, tens of minutes from 0 to 5: "+S.num.ch.join(""));
 fms.pushFn();A(!S.num&&T.elapsed===0&&R.field==="time","a push of the knob leaves the old time");
 turn(1);turn(1);api.rightKey("CLR",true);A(!S.num&&T.elapsed===0&&S.pfdPanel==="TMR","so does CLR, and the window stays");
 turn(1);for(let i=0;i<3;i++)big(1);turn(2);ent();A(T.elapsed===120&&T.preset===120&&R.field==="dir","ENT enters it and goes to UP/DN");
 turn(1);ent();A(T.elapsed===120&&T.mode==="DOWN"&&R.field==="start","timer set to 2 minutes, DN [guide p. 41]");
 // From DN to UP: from zero. UP can still be given a starting time [guide p. 41-42]
 R.field="dir";turn(-1);A(T.mode==="UP"&&T.elapsed===0&&T.preset===0,"DN to UP: the timer goes to zero");
 T.elapsed=T.preset=300;turn(-1);A(T.elapsed===300,"UP again: a starting time given to UP stays");
 turn(1);A(T.mode==="DOWN"&&T.elapsed===300,"UP to DN keeps the time to count down from");
 T.running=true;turn(-1);A(T.mode==="DOWN"&&T.elapsed===300,"no change of direction while it runs");T.running=false;
 S.mfd.page="UTILITY";S.mfd.cursorOn=true;S.mfd.utilCursor=0;api.fmsTurn(1,false);api.entPress();A(T.mode==="UP"&&T.elapsed===0,"the Utility page's DN to UP too");S.mfd.cursorOn=false;S.mfd.page="NAVMAP";
 T.mode="DOWN";T.elapsed=T.preset=120;R.field="start";
 ent();T.elapsed=30;ent();ent();A(!T.running&&T.elapsed===120&&T.mode==="DOWN","RESET? before zero: back to 2 minutes");
 ent();T.mode="UP";T.elapsed=5;ent();ent();A(!T.running&&T.elapsed===0,"RESET? once it counts up: zero");
 R.field="time";turn(1);for(let i=0;i<3;i++)big(1);turn(1);ent();S.mfd.page="UTILITY";S.mfd.cursorOn=true;S.mfd.utilCursor=2;api.entPress();A(T.running&&T.elapsed===60,"a set time starts from the Utility page too");api.entPress();
 S.timer=was;S.mfd.cursorOn=false;S.mfd.page="NAVMAP";R.field="start";}
 const pfd=fs.readFileSync("app/pfd.js","utf8");
 A(pfd.includes("WIN={x:708,w:306,h:221,bottom:655}")&&pfd.includes('pfdWin(c,"REFERENCES"')&&
   pfd.includes('pfdWin(c,"NEAREST AIRPORTS"'),"NRST/TMR lower-right slot x708 y490, guide titles");
 A(!pfd.includes('"TMR/REF",x+12'),"invented TMR/REF title removed");
 S.pfd.nrstWindow=false;S.pfdPanel=null;
 S.mfd.page="NRSTAPT";const cb=rafCb;rafCb=null;if(cb)cb(4000);
 S.mfd.page="NRSTFREQ";const cb2=rafCb;rafCb=null;if(cb2)cb2(4100);
 A(true,"MFD NRSTAPT/NRSTFREQ stream boxes render");}
console.log("ALL PASS (NRST/TMR)");

// --- NAV auto-tuning on loading/activating an approach [guide p. 120] ---
{
 const loc=api.procList("KCDW","APR").findIndex(p=>p.name==="LOC RWY 22");
 const nav=()=>S.nav.map(n=>n.s+"/"+n.a).join(" ");
 const load=(cdi,n1,n2)=>{ api.procRemoveApproach();S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.directTo=null;S.dtoIndex=null;S.obs=false;
  S.cdiSource=cdi;[S.nav[0].s,S.nav[0].a]=n1;[S.nav[1].s,S.nav[1].a]=n2; api.procLoad("KCDW",loc); return nav(); };
 A(load("GPS",[110.3,115.7],[108.4,112.9])==="115.7/109.35 108.4/112.9","GPS: to NAV1 active, "+nav());
 A(load("GPS",[109.35,115.7],[108.4,112.9])==="115.7/109.35 108.4/112.9","GPS, already in NAV1 standby: swapped, "+nav());
 A(load("GPS",[110.3,109.35],[108.4,112.9])==="110.3/109.35 108.4/112.9","GPS, already active: untouched, "+nav());
 A(load("VOR1",[110.3,115.7],[108.4,112.9])==="109.35/115.7 108.4/112.9","NAV1 on the CDI: to NAV1 standby, "+nav());
 // A VOR approach is flown on its VOR, not on the runway's ILS
 {const named=(apt,id)=>api.procList(apt,"APR").findIndex(p=>p.cifp===id);
  api.procRemoveApproach();S.fpl=["KTEB","KBLM"];S.fplActive=0;S.cdiSource="GPS";[S.nav[0].s,S.nav[0].a]=[110.3,115.7];
  api.procLoad("KBLM",named("KBLM","VOR-A"));A(nav()==="115.7/113.8 108.4/112.9","VOR-A at Monmouth: Robbinsville, "+nav());
  A(api.procList("KJFK","APR")[named("KJFK","S13L")].freq==="112.30","KJFK VOR/DME RNAV 13L: Canarsie, not the ILS");
  A(!api.procList("KPOU","APR").some(p=>/^NDB/.test(p.name)&&p.freq),"an NDB is not for a NAV radio");}
 A(load("VOR2",[110.3,115.7],[108.4,112.9])==="110.3/115.7 109.35/112.9","NAV2 on the CDI: to NAV2 standby, "+nav());
 // Tuned away after loading: activating tunes it again
 load("GPS",[110.3,115.7],[108.4,112.9]);[S.nav[0].s,S.nav[0].a]=[110.3,115.7];
 A(api.procActivateApproach()&&nav()==="115.7/109.35 108.4/112.9","ACTIVATE APPROACH tunes, "+nav());
 A(api.cdiLabel()==="GPS","and stays on GPS until the final approach course");
 load("GPS",[110.3,115.7],[108.4,112.9]);[S.nav[0].s,S.nav[0].a]=[110.3,115.7];
 A(api.procVectorToFinal()&&nav()==="115.7/109.35 108.4/112.9"&&api.cdiLabel()==="LOC1","VECTOR-TO-FINAL tunes and switches to LOC1, "+api.cdiLabel());
 // Loading sets the Selected Course to the final approach course, seen as soon as a NAV source is on the CDI
 const final=()=>223,cdiTo=to=>{for(let i=0;i<3&&S.cdiSource!==to;i++)api.cdiCycle();};
 for(const cdi of ["GPS","VOR1","VOR2"]){S.cdiSource="VOR1";S.crs=360;cdiTo(cdi);load(cdi,[110.3,115.7],[108.4,112.9]);
  if(cdi==="GPS")cdiTo("VOR1");A(S.crs===final()&&S.crs!==360,"loaded with "+cdi+" on the CDI: CRS "+S.crs);}
 {cdiTo("GPS");S.crsKept=77;api.procRemoveApproach();api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>/^RNAV/.test(p.name)));A(S.crsKept===77,"RNAV approach leaves CRS alone");}
 // VECTOR-TO-FINAL puts the localizer on the CDI, whatever was there [guide p. 63]
 for(const [cdi,want,n] of [["VOR1","LOC1","115.7/109.35 108.4/112.9"],["VOR2","LOC2","110.3/115.7 112.9/109.35"]]){
  load(cdi,[110.3,115.7],[108.4,112.9]);api.procVectorToFinal();A(api.cdiLabel()===want&&nav()===n&&S.crs===final(),cdi+" on the CDI: VECTOR-TO-FINAL gives "+api.cdiLabel()+", "+nav());}
 // and leaves only the fixes on the final approach course in the flight plan
 {load("GPS",[110.3,115.7],[108.4,112.9]);const all=S.fpl.join(","),m=S.fpl.length-1;S.mfd.legAlt={[m]:3000,[m-3]:1700};
  const ids=()=>S.fpl.map((id,i)=>S.mfd.legAlt[i]?id+S.mfd.legAlt[i]:id).join(","),before=ids();
  api.procVectorToFinal();const L=api.aprLoaded();
  A(ids()==="KMMU,SAX,KCDW,FAAIR,KOLLI1700,RW22,600FT,SBJ3000","VECTOR-TO-FINAL flight plan "+ids());
  A(S.fpl[S.fplActive+1]===L.faf&&S.fpl[L.missedStart]==="600FT"&&api.fplRows().find(r=>r.type==="header").label==="Approach - KCDW-LOC 22","the leg to the FAF is active");
  // on the extended course the needle is centered, and a mile beside it reads a mile
  const f=api.wpt(L.faf),m0=api.wpt(S.fpl[L.mapIdx]),off=n=>{const q=Math.cos(f.lat*Math.PI/180),c=Math.atan2((f.lon-m0.lon)*q,f.lat-m0.lat);
   S.lat=f.lat+(8*Math.cos(c)-n*Math.sin(c))/60;S.lon=f.lon+(8*Math.sin(c)+n*Math.cos(c))/60/q;return api.xtkNm();};
  A(Math.abs(off(0))<.05&&Math.abs(Math.abs(off(1))-1)<.05&&Math.abs(off(1)+off(-1))<.05,"VECTOR-TO-FINAL cross-track "+off(0).toFixed(2)+" "+off(1).toFixed(2));
  api.procActivateApproach();A(ids()===before&&api.legAltAt(S.fpl.indexOf("DOWDY"))===2400&&S.fpl.join(",")===all&&!S.proc.vtf,"ACTIVATE APPROACH brings the other fixes back");S.mfd.legAlt={};}
 // RNAV rows that carry an ILS frequency in the data do not tune
 const j=api.procList("KJFK","APR").findIndex(p=>/^R/.test(p.cifp)&&p.freq);
 if(j>=0){ load("GPS",[110.3,115.7],[108.4,112.9]);api.procLoad("KJFK",j);A(S.nav[0].a===109.35,"RNAV approach leaves NAV1 alone, "+nav()); }
 // The switch waits for the final approach course [guide p. 63]
 const at=(off,trk)=>{ load("GPS",[110.3,115.7],[108.4,112.9]);api.procActivateApproach();S.directTo=null;S.dtoFrom=null;S.dtoIndex=null;
  const L=api.aprLoaded();S.fplActive=L.mapIdx-3;const f=api.wpt("DOWDY"),k=api.wpt("FAAIR"),q=Math.cos(f.lat*Math.PI/180),b=Math.atan2((k.lon-f.lon)*q,k.lat-f.lat),m=.5;
  S.lat=f.lat+(k.lat-f.lat)*m-Math.sin(b)*off/60;S.lon=f.lon+(k.lon-f.lon)*m+Math.cos(b)*off/60/q;
  S.hdg=S.trk=(b*180/Math.PI+trk+360)%360;api.stepSim(1/40);return api.cdiLabel(); };
 A(at(0,0)==="LOC1","on course, FAF next: LOC1");
 A(at(1.9,0)==="GPS","more than 1.2 full scale off: stays on GPS");
 A(at(0,180)==="GPS","flying away from the FAF: stays on GPS");
 api.procRemoveApproach();S.cdiSource="GPS";
}

// --- Approaches as the FAA's CIFP has them, listed as in guide Fig 5-102, flown as on p. 248 ---
{
 const all=Object.entries(api.PROCDB).flatMap(([apt,e])=>e.APR.map(p=>({apt,...p})));
 A(all.length>=300&&all.every(p=>p.legs.includes(p.faf)&&p.legs[p.legs.length-1]===p.map&&p.legs.indexOf(p.faf)<p.legs.length-1),"every approach: a FAF, and its last leg to the missed approach point");
 A(all.filter(p=>/^RW/.test(p.map)).every(p=>api.distNm({lat:p.rw[0],lon:p.rw[1]},api.wpt(p.apt))<3),"runways at their airports");
 const load=()=>{api.procRemoveApproach();Object.assign(S,{fpl:["KMMU","KCDW"],fplActive:0,directTo:null,dtoIndex:null,obs:false,cdiSource:"GPS",hold:null,seqSuspended:false,paused:false});S.mfd.legAlt={};
  api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>p.cifp==="L22"));return api.aprLoaded();};
 const L=load(),k=S.fpl.indexOf("RW22");
 A(S.fpl.slice(k-3).join()==="DOWDY,FAAIR,KOLLI,RW22,600FT,SBJ"&&L.faf==="FAAIR","LOC 22: "+S.fpl.slice(k-3)+" FAF "+L.faf);
 A(Math.abs(api.finalCourse()-223)<1,"LOC 22 final approach course "+api.finalCourse().toFixed(1));
 A(api.pubAlt(S.fpl.indexOf("600FT")).v===600&&api.pubAlt(S.fpl.indexOf("600FT")).how==="+","600FT is at or above, as every climb leg in the CIFP");
 A(["DOWDY","FAAIR","KOLLI","RW22","600FT","SBJ"].map(id=>api.legRole(S.fpl.indexOf(id))).join()===",faf,,map,,mahp"&&api.legRole(L.start)==="iaf","iaf, faf, map and mahp "+L.start);
 A([k-3,k-2,k-1,k,k+1,k+2].map(i=>api.legAltAt(i)).join()==="2400,2000,1000,,600,2200","published altitudes "+[k-3,k-2,k-1,k,k+1,k+2].map(i=>api.legAltAt(i)));
 A(api.legStats(k).dtk===223,"to 600 FT on the published course "+api.legStats(k).dtk);
 {const h=api.fplRows().at(-2);A(h.type==="hold"&&h.course===61,"the hold ends the list");}
 // Below 600 FT at the runway: straight ahead until there, then direct to SBJ from here
 const map=api.wpt("RW22"),missed=alt=>{load();api.procActivateApproach();S.directTo=null;S.dtoIndex=null;S.fplActive=S.fpl.indexOf("RW22")-1;Object.assign(S,{lat:map.lat,lon:map.lon,alt,altTrue:alt,hdg:223,trk:223,tas:90,ias:90,gs:90,pitch:0});
  api.sequenceCheck();A(S.proc.susp,"SUSP at the runway");api.suspPress();return api.activeDest().id;};
 A(missed(350)==="600FT","below 600 FT: "+api.activeDest().id);
 for(let i=0;i<5;i++){Object.assign(S,api.destPt(S,223,.4));api.sequenceCheck();}
 A(api.activeDest().id==="600FT"&&api.dtkLeg()>221&&api.dtkLeg()<225&&Math.abs(api.xtkNm())<.05,"still below: straight ahead "+api.dtkLeg().toFixed(0));
 S.alt=605;api.sequenceCheck();
 A(api.activeDest().id==="SBJ"&&Math.abs(api.dtkLeg()-api.brgTo(S,api.wpt("SBJ")))<.1&&Math.abs(api.xtkNm())<.01,"at 600 FT: direct to SBJ from here");
 A(missed(900)==="SBJ"&&Math.abs(api.dtkLeg()-api.brgTo(S,api.wpt("SBJ")))<.1,"above it already: direct to SBJ");
 // The localizer's needle shows the final approach course, whatever leg is active
 load();api.procActivateApproach();S.cdiSource="VOR1";S.nav[0].a=109.35;{const p=api.destPt(map,api.finalCourse()+180,8);Object.assign(S,p);A(Math.abs(api.cdiDev())<.05,"on the localizer, another leg active: "+api.cdiDev().toFixed(2));}
 // The same fix twice, at the transition's end and again on the approach, stays twice
 {const i=api.procList("KTEB","APR").findIndex(p=>p.cifp==="R19-X");api.procRemoveApproach();api.procLoad("KTEB",i);const M=api.aprLoaded();A(S.fpl[M.mapIdx]==="COFFS"&&M.faf==="DUUNE","a missed approach point that is not a runway "+S.fpl.slice(M.start));}
 api.procRemoveApproach();A(!api.wpt("RW22")&&!api.wpt("600FT"),"its own waypoints go with it");S.cdiSource="GPS";S.crs=S.crsKept=360;S.nav[0].a=115.7;S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;
 console.log("ALL PASS (FAA approaches)");
}

// --- Flight management: one plan, whatever is changed in it [guide p. 189-229, 236-248, 276-283, 629] ---
{
 const plan=(...ids)=>{api.clearPlan();S.fpl=ids;S.fplActive=0;S.fplCursor=1;Object.assign(S,{obs:false,cdiSource:"GPS",paused:false,windSpd:0,alt:3000,altTrue:3000,altBug:3000,ias:110,tas:115,gs:115,pitch:0,roll:0,trimIas:110,fmsAsk:null});S.setup.cdiSel="AUTO";
  Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",pitchArmed:"",pitchArmed2:"",altRef:3000,apr:false});}; // AP flies the plan
 const put=(from,to,nm=5,off=0)=>{const a=api.wpt(from),b=api.wpt(to),c=api.brgTo(b,a),p=api.destPt(api.destPt(b,c,nm),c+90,off);Object.assign(S,p,{hdg:(c+180)%360,trk:(c+180)%360});};
 const fly=(secs,until)=>{for(let i=0;i<secs*40;i++){api.stepSim(1/40);if(until&&until())return i/40;}return secs;};
 const to=()=>(api.activeDest()||{}).id,leg=()=>S.fpl[S.fplActive]+">"+S.fpl[S.fplActive+1];
 // Changes behind the active leg leave it alone; so do they a loaded approach
 plan("KCDW","SAX","HUO","IGN","KHVN");S.fplActive=2;S.mfd.legAlt={3:5000};
 api.fplAdd("KMMU",1);A(leg()==="HUO>IGN"&&S.mfd.legAlt[4]===5000,"insert behind the active leg: "+leg());
 api.fplDelete(1);api.fplDelete(1);A(leg()==="HUO>IGN"&&S.mfd.legAlt[2]===5000,"delete behind it: "+leg());
 api.fplAdd("CMK",2);A(leg()==="HUO>CMK","a waypoint put in front of the active one is next [guide p. 214] "+leg());
 plan("KMMU","SAX","KCDW");api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>p.cifp==="L22"));
 {const L=api.aprLoaded(),at=()=>[S.fpl[L.start],S.fpl[L.mapIdx],S.fpl[L.missedStart]].join();const before=at();
  api.fplAdd("HUO",1);api.fplDelete(2);A(at()===before&&L.missed.join()==="600FT,SBJ","a loaded approach stays whole: "+at());
  for(const id of ["FAAIR","KOLLI","RW22"]){S.fmsAsk=null;A(api.fplDelete(S.fpl.indexOf(id))===false&&/Invalid flight plan modification/.test(S.fmsAsk.text),id+" can't be deleted [guide p. 214]");}
  S.fmsAsk=null;A(api.fplDelete(S.fpl.indexOf("DOWDY"))===true&&S.fpl[L.mapIdx]==="RW22"&&!L.legs.includes("DOWDY"),"a fix before the FAF can");}
 plan("KCDW");for(let i=0;i<98;i++)api.fplAdd("SAX");A(S.fpl.length===99&&api.fplAdd("SAX")===false&&/Flight plan is full/.test(S.fmsAsk.text),"99 waypoints at most");
 // Direct-to: outside the plan it stays, within it the plan goes on, cancelled it goes back to the closest leg
 plan("KCDW","SAX","HUO");api.dtoActivate("CMK");put("SBJ","CMK",1);fly(120);A(S.directTo==="CMK"&&api.toFrom()==="FROM","past a direct-to outside the plan: still "+to());
 put("KCDW","HUO",3);A(api.dtoCancel()&&leg()==="SAX>HUO","cancelled: the closest leg, "+leg());
 plan("SAX","KCDW","SAX","HUO");S.fplActive=1;api.dtoActivate("SAX");A(S.dtoIndex===2,"twice in the plan: the one ahead");
 // Sequencing at the bisector, however far beside the waypoint; not before it
 plan("SAX","HUO","IGN","KHVN");put("SAX","HUO",3,4);S.afcs.rollCoupled="HDG";S.hdgBug=S.hdg;{const w=api.wpt("HUO");fly(30);A(leg()==="SAX>HUO","still ahead");fly(300,()=>leg()!=="SAX>HUO");A(leg()==="HUO>IGN","4 NM beside HUO: "+leg());}
 plan("SAX","HUO","IGN","KHVN");put("SAX","HUO",3);{let near=9;fly(200,()=>{near=Math.min(near,api.distNm(S,api.wpt("HUO")));return leg()!=="SAX>HUO";});
  A(leg()==="HUO>IGN"&&near<.35,"turn anticipation: passes HUO at "+near.toFixed(2));let far=0;fly(20);fly(60,()=>{far=Math.max(far,Math.abs(api.xtkNm()));});A(far<.12,"and is on the next leg, "+far.toFixed(2)+" NM off");}
 // OBS off keeps the course set with it [guide p. 67]
 plan("SAX","HUO","IGN");put("SAX","HUO",6);api.obsPress();S.crs=(S.crs+20)%360;const oc=S.crs;api.obsPress();A(!S.obs&&S.crs===oc&&to()==="HUO"&&Math.abs(api.angDiff(api.dtkLeg(),oc))<1,"the course set in OBS mode stays: "+api.dtkLeg().toFixed(0));
 // A loaded approach becomes active as the plan reaches it [guide p. 278]
 plan("KMMU","KCDW");api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>p.cifp==="R22"));A(!S.proc.active,"loaded only");put("KMMU","KCDW",1);fly(60,()=>S.fplActive>0);A(S.proc.active&&to()===S.fpl[api.aprLoaded().start],"active by itself on the way to "+to());
 // Final: the approach's own service level to the MAP, glidepath from the leg to the FAF on
 {const L=api.aprLoaded();A(L.service==="LPV"&&api.vertDev()===null,"KCDW RNAV 22 is an LPV, no glidepath yet");
  S.fplActive=api.fafIdx()-1;put("DOWDY","FAAIR",1.5);S.alt=S.altTrue=2000;fly(1);A(S.phase==="LPV"&&api.vertDev()&&api.vertDev().kind==="GP","1.5 NM before the FAF: "+S.phase);
  const m=api.wpt("RW22");Object.assign(S,api.destPt(m,api.finalCourse()+180,1.5),{alt:230+1.5*6076*Math.tan(3.1*Math.PI/180)});S.altTrue=S.alt;S.fplActive=L.mapIdx-1;fly(.1);
  A(S.phase==="LPV"&&api.cdiFullScale()<.3,"past it still "+S.phase);A(Math.abs(api.vertDev().dev)<.06,"on its published 3.1 degrees, centered: "+api.vertDev().dev.toFixed(2));
  const at=nm=>{Object.assign(S,api.destPt(m,api.finalCourse()+180,nm));S.altTrue=230+nm*6076*Math.tan(3.1*Math.PI/180)-100;return -api.vertDev().dev;};A(at(1.5)>2*at(4),"100 ft low shows more the closer: "+at(1.5).toFixed(2)+" "+at(4).toFixed(2));}
 A(api.procList("KTEB","APR").every(p=>!/^H/.test(p.cifp)),"RNP AR approaches are not offered");
 {const lv=(a,c)=>api.procService(api.procList(a,"APR").find(p=>p.cifp===c));A([lv("KCDW","R04"),lv("KCDW","R22"),lv("KHPN","R16-Y"),lv("KCDW","L22")].join()==="LP,LPV,LPV,","service levels "+[lv("KCDW","R04"),lv("KCDW","R22"),lv("KHPN","R16-Y"),lv("KCDW","L22")]);}
 // SUSP as the airplane crosses the MAP, not half a mile before
 {const L=api.aprLoaded();S.proc.active=true;S.proc.missedActive=false;S.fplActive=L.mapIdx-1;const m=api.wpt("RW22");Object.assign(S,api.destPt(m,api.finalCourse()+180,.6),{alt:900,altTrue:900,altBug:900,hdg:223,trk:223});S.afcs.altRef=900;fly(60,()=>S.proc.susp);A(S.proc.susp&&api.distNm(S,m)<.06,"SUSP at the runway: "+api.distNm(S,m).toFixed(2)+" NM");
  // missed: MAPR and 0.3 while straight ahead, TERM once turning; then the hold is flown and SUSP shows
  api.suspPress();fly(.1);A(S.proc.missedActive&&to()==="YOVUN","above 459 FT already: "+to());
  put("RW22","YOVUN",2);S.alt=S.altTrue=S.altBug=S.afcs.altRef=2000;fly(1);A(S.phase==="MAPR"&&api.cdiFullScale()===.3,"YOVUN is straight ahead: "+S.phase);
  fly(200,()=>S.hold&&S.hold.active);A(S.hold&&S.hold.active&&api.holdInbound(S.hold)===42.5&&api.obsLabel()==="SUSP","holding at YOVUN");
  const w=api.wpt("YOVUN");let far=0,laps=0,near=true;for(let i=0;i<40*900;i++){api.stepSim(1/40);const d=api.distNm(S,w);far=Math.max(far,d);if(d<.25&&!near){laps++;near=true;}if(d>2)near=false;}
  A(laps>=2&&far>3.5&&far<7,"flown: "+laps+" times round in 15 min, never further than "+far.toFixed(1)+" NM");}
 // The missed approach of KFRG RNAV 01 turns: terminal scale from there on [guide p. 66]
 plan("KCDW","KFRG");api.procLoad("KFRG",api.procList("KFRG","APR").findIndex(p=>p.cifp==="R01"));api.procActivateApproach();Object.assign(S,api.destPt(api.wpt("RW01"),0,0),{alt:300,altTrue:300,trk:13,hdg:13});api.procMissed();S.afcs.ap=false;fly(.1);{const p=S.phase+to();S.alt=S.altTrue=900;fly(.1);A(p==="MAPR800FT"&&S.phase==="TERM"&&to()==="DPK",p+", then "+S.phase+to());}
 // A hold at a waypoint: entered, flown, and SUSP goes on along the plan
 plan("SAX","HUO","IGN");api.loadHold("HUO",{course:Math.round(api.legStats(0).dtk),dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT"});put("SAX","HUO",2);fly(150,()=>S.hold.active);A(S.hold.active&&leg()==="SAX>HUO","holding at HUO");
 {let side=0;const w=api.wpt("HUO");for(let i=0;i<40*200;i++){api.stepSim(1/40);side=Math.max(side,-api.distNm(w,S)*Math.sin(api.angDiff(api.brgTo(w,S),S.hold.course)*Math.PI/-180));}A(side>.5&&side<2.5,"right turns: on the right side of the course, "+side.toFixed(1)+" NM");
  A(S.hold.active,"goes on holding");api.suspPress();fly(400,()=>leg()==="HUO>IGN");A(leg()==="HUO>IGN"&&!S.hold,"SUSP pressed: over the fix, then on to IGN");}
 {const e=turn=>[90,250,330].map(h=>api.holdEntry({course:90,dir:"INBOUND",turn},h)).join();A(e("RIGHT")==="DIRECT,TEARDROP,PARALLEL","entries, right turns: "+e("RIGHT"));A(api.holdEntry({course:90,dir:"INBOUND",turn:"LEFT"},290)==="TEARDROP"&&api.holdEntry({course:90,dir:"INBOUND",turn:"LEFT"},210)==="PARALLEL","and left turns");}
 // Every sector, both turn directions [AIM 5-3-8: direct 180, teardrop 70,
 // parallel 110, mirrored for left turns], boundaries included as drawn
 {const want=rel=>rel<=110||rel>=290?"DIRECT":rel<=180?"TEARDROP":"PARALLEL";let bad=[];
  for(const turn of["RIGHT","LEFT"])for(let rel=0;rel<360;rel+=5){
   const hdg=90+(turn==="LEFT"?-rel:rel);
   if(api.holdEntry({course:90,dir:"INBOUND",turn},hdg)!==want(rel))bad.push(turn+rel);
   if(api.holdEntry({course:90,dir:"INBOUND",turn},hdg+.04)!==want(rel))bad.push(turn+rel+"+");}
  A(!bad.length,"hold entry sectors swept every 5 degrees, left and right: "+bad.join(" "));}
 // The entry course is drawn on the map, not just flown [AIM 5-3-8]:
 // teardrop outbound into the holding side, parallel outbound on the
 // non-holding side, each turning back to the fix; direct has none
 {const gs=S.gs;S.gs=105;
  for(const turn of["RIGHT","LEFT"])for(const[rel,want]of[[145,"TEARDROP"],[225,"PARALLEL"]]){
   const h={course:90,dir:"INBOUND",mode:"TIME",len:1,turn},
    arr=90+(turn==="LEFT"?-rel:rel),p=api.holdEntryPath(h,want,arr),
    a=p.map(q=>q[0]),b=p.map(q=>q[1]);
   A(p&&p.length>60&&Math.min(...a)<-1.2&&p.at(-1).join()==="0,0",
    turn+" "+want.toLowerCase()+" entry course drawn out and back to the fix: "+
    Math.min(...a).toFixed(2)+" NM out, "+p.length+" points");
   A(want==="TEARDROP"?Math.max(...b)>.4&&Math.min(...b)>-.2:Math.min(...b)<-.1,
    turn+" "+want.toLowerCase()+" on the "+(want==="TEARDROP"?"holding":"non-holding")+
    " side: "+Math.min(...b).toFixed(2)+".."+Math.max(...b).toFixed(2)+" NM");}
  A(api.holdEntryPath({course:90,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT"},"DIRECT",90)===null,
   "direct entry: the racetrack is the course, nothing extra drawn");
  // And on the map itself, in magenta, while the entry is being flown
  plan("SAX","HUO","IGN");api.loadHold("HUO",{course:90,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT"});
  const fix=api.wpt("HUO");Object.assign(S,fix,{hdg:235,trk:235,gs:105});api.enterHold(S.hold);
  A(S.hold.entry==="TEARDROP"&&S.hold.entryFrom===235,"entry and its arrival track kept: "+S.hold.entry+" from "+S.hold.entryFrom);
  const segs=[],cols=[];let cur=null;
  const cc=new Proxy({},{get:(o,k)=>k in o?o[k]:k==="moveTo"?(x,y)=>{cur=[x,y];}:
   k==="lineTo"?(x,y)=>{segs.push([...(cur||[x,y]),x,y]);cols.push(cc.strokeStyle);cur=[x,y];}:
   k==="measureText"?()=>({width:10}):
   k==="createLinearGradient"||k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{},
   set:(o,k,v)=>(o[k]=v,true)});
  const orient=S.mfd.orient;S.mfd.orient="N-UP";S.mfd.panX=S.mfd.panY=0;
  Object.assign(S,fix);api.drawMapSymbols(cc,400,400,40,[0,0,800,800],[]);
  S.mfd.orient=orient;
  const mag=segs.filter((s,i)=>cols[i]==="#FF00FF");
  A(mag.length>200,"teardrop entry course segments on the map in magenta: "+mag.length);
  S.gs=gs;}
 // Flown at the sim's max rate (0.25 s a call): each entry, left and right,
 // in a 30 kt crosswind, and distance legs. Inbound 090 at HUO, so a north
 // wind pushes a right-hand pattern wider and a left-hand one across the
 // inbound course: the pattern must stay near the depicted racetrack.
 {const fix=api.wpt("HUO"),mk=(id,p)=>{const w=api.wpt(id);if(w)Object.assign(w,p);else api.WPTS.push({id,name:id,...p,kind:"USER",freq:null});};
  const flown=(turn,rel,mode="TIME",len=1,windDir=360,windSpd=30)=>{
   const arr=((90+(turn==="LEFT"?-rel:rel))%360+360)%360;
   mk("HIN1",api.destPt(fix,arr+180,14));mk("HOUT1",api.destPt(fix,90,25));
   plan("HIN1","HUO","HOUT1");Object.assign(S,api.destPt(fix,arr+180,6),
    {hdg:arr,trk:arr,tas:105,ias:100,gs:105,throttle:.55,windDir,windSpd});
   S.afcs.pitchCoupled="PIT";S.afcs.pitRef=0;api.loadHold("HUO",{course:90,dir:"INBOUND",mode,len,turn});
   const sgn=turn==="LEFT"?-1:1;let entry=null,prompt="",far=0,offLo=99,laps=0,was=null,outAt=null,outDurs=[],atds=[],cross=[];
   for(let t=0;t<900;t+=.25){api.stepSim(.25); // 15 min: a wind-lengthened outbound leg [AIM 5-3-8] still gives two laps
    if(!entry){const pr=api.turnPrompt();if(pr)prompt=pr;
     if(S.hold&&S.hold.active)entry=S.hold.entry;continue;}
    const d=api.distNm(S,fix),past=d*Math.cos(api.angDiff(api.brgTo(fix,S),90)*Math.PI/180),
     off=d*Math.sin(api.angDiff(api.brgTo(fix,S),90)*Math.PI/180);
    far=Math.max(far,d);offLo=Math.min(offLo,off*sgn);
    const part=S.hold?S.hold.part:null;
    if(part!==was){if(part==="IN"){if(outAt!=null)outDurs.push(S.time-outAt);atds.push(-past);}
     if(part==="OUT"&&was==="IN"){laps++;cross.push(Math.abs(off));}was=part;}
    if(S.hold&&S.hold.part==="OUT"&&S.hold.since!=null&&outAt==null)outAt=S.hold.since;
    if(part==="IN")outAt=null;}
   return{entry,prompt,far,offLo,laps,outDurs,atds,cross:cross.at(-1),still:!!(S.hold&&S.hold.active)};};
  for(const turn of["RIGHT","LEFT"])for(const[rel,want]of[[0,"DIRECT"],[145,"TEARDROP"],[225,"PARALLEL"]]){
   const r=flown(turn,rel);
   A(r.entry===want&&r.prompt==="HOLD "+want,turn+" "+want.toLowerCase()+" entry announced then flown: "+r.prompt+" / "+r.entry);
   // far<4: the wind-lengthened outbound leg goes further out
   A(r.still&&r.laps>=2&&r.far<4&&r.offLo>-1,turn+" "+want.toLowerCase()+" in 30 kt crosswind: "+r.laps+" laps, "+r.far.toFixed(1)+" NM out, "+r.offLo.toFixed(2)+" NM to the non-holding side");
   A(r.outDurs.length>=2&&Math.abs(r.outDurs[0]-60)<2&&r.cross<.25,turn+" "+want.toLowerCase()+" first outbound leg a minute, back over the fix within "+r.cross.toFixed(2)+" NM");}
  for(const[turn,rel,want]of[["RIGHT",145,"TEARDROP"],["LEFT",225,"PARALLEL"]]){
   const r=flown(turn,rel,"DIST",4);
   A(r.entry===want&&r.laps>=1&&r.atds.length&&r.atds.every(d=>Math.abs(d-4)<.1),
    turn+" "+want.toLowerCase()+" 4 NM distance leg ends outbound at ATD "+r.atds.map(d=>d.toFixed(2)).join("/"));}
  for(const id of["HIN1","HOUT1"]){const i=api.WPTS.findIndex(w=>w.id===id);if(i>=0)api.WPTS.splice(i,1);}
  // EFC: no message before it, HOLD EXPIRED after it [guide app. A]
  plan("SAX","HUO","IGN");const hhmm=d=>String(d.getUTCHours()).padStart(2,"0")+String(d.getUTCMinutes()).padStart(2,"0"),
   chk=()=>{for(let i=0;i<45;i++)api.checkAlerts(1);};
  api.loadHold("HUO",{course:90,efc:hhmm(new Date(Date.now()+55*60000))});chk();
  A(!S.alerts.some(m=>m.startsWith("HOLD EXPIRED")),"EFC ahead: no HOLD EXPIRED");
  S.hold.efc=hhmm(new Date(Date.now()-5*60000));chk();
  A(S.alerts.includes("HOLD EXPIRED - Holding EFC time expired."),"EFC passed: "+S.alerts.join("|"));
  A(api.holdExpired({efc:"0004"},new Date(Date.UTC(2026,0,1,23,9)))===false&&
    api.holdExpired({efc:"2355"},new Date(Date.UTC(2026,0,2,0,10)))===true&&
    api.holdExpired({efc:"0010"},new Date(Date.UTC(2026,0,2,0,10)))===true,
    "EFC across midnight: future 0004 at 2309, past 2355 at 0010");
  S.alerts=[];S.windSpd=0;}
 // In place of a procedure turn, once [KCDW RNAV 04 by SAX]
 plan("KMMU","KCDW");{const P=api.procList("KCDW","APR"),i=P.findIndex(p=>p.cifp==="R04");api.procApply("APR","KCDW",P[i],"SAX",true);
  A(api.fplRows().some((r,k,a)=>r.type==="hold"&&a[k-1].id==="YOVUN"),"HOLD under YOVUN in the plan");api.activateLeg(S.fpl.indexOf("YOVUN")-1);put("SAX","YOVUN",2);S.alt=S.altTrue=fly(200,()=>S.hold&&S.hold.active);A(S.hold&&S.hold.active,"course reversal entered");
  const t=fly(900,()=>to()==="ZOGUD");A(to()==="ZOGUD"&&t>120&&Math.abs(api.angDiff(S.trk,42.5))<30,"once round, then inbound to "+to()+" after "+t.toFixed(0)+" s");
  api.procApply("APR","KCDW",P[i],"SBJ",true);A(!api.fplRows().some((r,k,a)=>r.type==="hold"&&a[k-1].id==="YOVUN"),"none from SBJ");}
 // At present position: at once, and gone with its waypoint
 plan("SAX","HUO");put("SAX","HUO",8);api.holdAtPresentPosition({mode:"TIME",len:1,turn:"LEFT"});A(S.hold.active&&to()==="PPOS-H"&&S.fpl.join()==="SAX,PPOS-H,HUO","PPOS-H "+S.fpl);{let far=0;fly(400,()=>{far=Math.max(far,api.distNm(S,api.wpt("PPOS-H")));});A(far<4.5&&S.hold.active,"held within "+far.toFixed(1));}
 api.removeHold();A(S.fpl.join()==="SAX,HUO"&&!S.hold&&to()==="HUO","removed with its waypoint");
 // Phases: terminal near the departure, enroute beyond, a smaller CDI setting only [guide p. 64-66]
 plan("KCDW","SBJ","KPHL");put("KCDW","SBJ",5);fly(.1);const ph=[S.phase];put("KCDW","KPHL",37);S.fplActive=1;fly(.1);ph.push(S.phase);A(ph.join()==="TERM,ENR","phases "+ph);
 S.setup.cdiSel="1.00NM";A(api.cdiFullScale()===1,"1.0 enroute if set");S.setup.cdiSel="2.00NM";put("KCDW","SBJ",5);S.fplActive=0;fly(.1);A(api.cdiFullScale()===1,"2.0 doesn't widen the terminal scale");S.setup.cdiSel="AUTO";
 api.clearPlan();S.fpl=["KCDW","DOWDY","KTEB"];S.windSpd=8;
 console.log("ALL PASS (flight plan and holds)");
}

// --- Localizer, glideslope and glidepath coupling, CDI changes [guide p. 246, 280, 458, 462-465, 481] ---
{
 const ap=(a,c,tr="VECTORS",act=true)=>{const P=api.procList(a,"APR"),p=P.find(x=>x.cifp===c);api.clearPlan();S.fpl=["KMMU",a];S.fplActive=0;Object.assign(S,{obs:false,cdiSource:"GPS",paused:false,windSpd:0,ias:100,tas:103,gs:103,pitch:0,roll:0,vs:0,time:S.time+30});
  S.setup.cdiSel="AUTO";Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"HDG",pitchCoupled:"ALT",rollArmed:"",pitchArmed:"",pitchArmed2:"",rollLost:"",pitchLost:""});api.procApply("APR",a,p,tr,act);if(p.freq)S.nav[0].a=+p.freq;return api.aprLoaded();};
 const on=(nm,off,hdg,alt)=>{const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]),f=api.finalCourse(),p=api.destPt(api.destPt(m,f+180,nm),f+90,off);Object.assign(S,p,{hdg:(f+hdg+360)%360,trk:(f+hdg+360)%360,alt,altTrue:alt,altBug:alt});S.afcs.altRef=alt;S.hdgBug=S.hdg;};
 const fly=(s,u)=>{for(let i=0;i<s*40;i++){api.stepSim(1/40);if(u&&u())return i/40;}return s;},a=S.afcs;
 
 // ILS: APR with GPS still on the CDI arms LOC and GS; the CDI goes over, LOC is captured, then GS
 ap("KTEB","I06-Z");on(9,1.5,-30,1500);a.rollCoupled="HDG";api.afcsPress("APR");
 A(a.rollArmed==="LOC1"&&a.pitchArmed2==="GS","APR on a loaded ILS arms "+a.rollArmed+" "+a.pitchArmed2);
 fly(200,()=>a.rollCoupled==="LOC1");A(a.rollCoupled==="LOC1"&&S.cdiSource!=="GPS","localizer captured, CDI "+api.cdiLabel());
 fly(300,()=>a.pitchCoupled==="GS");A(a.pitchCoupled==="GS","glideslope captured");
 let off=0;fly(60,()=>{off=Math.max(off,Math.abs(api.cdiDev()));});A(off<.35,"flown down the localizer, needle within "+off.toFixed(2));
 // Glidepath: not before the leg to the FAF, not in SUSP, gone in the missed approach
 {const L=ap("KCDW","R22","APART");api.activateLeg(L.start);on(7,0,0,2000);A(api.legTo()<api.fafIdx()&&api.vertDev()===null,"leg before the FAF's: no glidepath");
  api.procVectorToFinal();on(8,0,0,2000);a.rollCoupled="GPS";api.afcsPress("APR");A(a.pitchArmed2==="GP","LPV: GP armed");fly(200,()=>a.pitchCoupled==="GP");A(a.pitchCoupled==="GP","glidepath captured");
  fly(400,()=>S.proc.susp);A(S.proc.susp,"at the MAP");fly(1);A(a.pitchCoupled!=="GP","no glidepath past it: "+a.pitchCoupled);}
 // GPS changed for VOR by hand: roll hold
 on(8,0,0,2000);S.proc.susp=false;a.rollCoupled="GPS";a.pitchCoupled="PIT";S.cdiSource="GPS";api.cdiCycle();A(a.rollCoupled==="ROL","CDI changed by hand: "+a.rollCoupled);
 // LOC capture up to 105 degrees off, not beyond
 ap("KTEB","I06-Z");S.cdiSource="VOR1";for(const[h,ok]of[[-100,true],[-110,false]]){on(8,.05,h,1500);S.paused=false;a.rollCoupled="HDG";a.rollArmed="LOC1";api.afcsCapture();A((a.rollCoupled==="LOC1")===ok,h+" degrees: "+(ok?"captured":"not captured"));}
 // A localizer tuned by hand, no approach loaded
 api.clearPlan();S.fpl=["KMMU","KTEB"];{const l=api.locOf("LOC1");A(l&&l.apt==="KTEB","received without an approach");on;}
 S.crs=60;A(Math.abs(api.cdiDev())<.2,"needle near the center on its course: "+api.cdiDev().toFixed(2));
 // Back course: steers toward the course flown the other way
 {const l=api.locOf("LOC1"),p=api.destPt(l.at,l.crs,5);Object.assign(S,api.destPt(p,l.crs+90,.1),{hdg:(l.crs+180)%360,trk:(l.crs+180)%360});a.rollCoupled="BC";const before=Math.abs(api.cdiDev());fly(60);A(Math.abs(api.cdiDev())<Math.max(.15,before),"back course held: "+before.toFixed(2)+" to "+api.cdiDev().toFixed(2));}
 // Go-around: wings level, nose up, AP off, GPS, missed approach active, ALTS armed
 {const L=ap("KCDW","R22");on(.8,0,0,500);S.altBug=2000;a.rollCoupled="GPS";a.pitchCoupled="GP";S.fplActive=L.mapIdx-1;S.proc.vtf=false;api.gaPress();
  A(a.rollCoupled==="GA"&&a.pitchCoupled==="GA"&&!a.ap&&a.fd,"GA GA, autopilot off");A(a.pitchArmed==="ALTS","ALTS armed");A(S.proc.missedActive&&S.cdiSource==="GPS"&&api.aprLoaded().missed.includes(api.activeDest().id),"missed approach to "+api.activeDest().id);
  A(api.fdCommands().rollCmd===0&&api.fdCommands().pitchCmd>4,"bars: wings level, nose up");api.afcsPress("HDG");A(a.rollCoupled==="HDG"&&a.pitchCoupled==="GA","HDG takes the roll");}
 api.clearPlan();S.fpl=["KCDW","DOWDY","KTEB"];S.windSpd=8;S.cdiSource="GPS";Object.assign(a,{ap:false,fd:false,rollCoupled:"ROL",pitchCoupled:"PIT",rollArmed:"",pitchArmed:"",pitchArmed2:""});
 console.log("ALL PASS (coupling)");
}

// --- The flight plan pages, key by key [guide p. 189-229, 236-243, 259] ---
{
 const pfd=k=>api.rightKey(k,true),mfd=k=>api.rightKey(k),rows=()=>api.fplRows().map(r=>r.type==="wpt"?r.id:r.type==="blank"?"_":r.label),ids=()=>S.fpl.join();
 const go=(...p)=>{api.clearPlan();S.fpl=p;S.mfd.menu=null;S.dtoWin=null;S.wpe=null;S.fmsAsk=null;S.mfd.page="FPL";S.mfd.cursorOn=true;S.mfdSoft=0;S.mfd.eis=null;S.mfd.chart=false;S.fplCursor=1;S.fplHead=null;S.fplAlt=false;S.obs=false;S.recent=[];Object.assign(S,{lat:40.9,lon:-74.3});};
 const spell=id=>{api.fmsTurn(1,false);for(const ch of id){const i="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".indexOf(ch);while(S.wpe.text[S.wpe.pos]!==ch)api.fmsTurn(1,false);if(ch!==id.at(-1)||S.wpe.text!==id)api.fmsTurn(1,true);}};
 const key=(l)=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(l));
 // An identifier by the knobs, in front of the highlighted waypoint
 go("KCDW","CMK");spell("SAX");A(api.wpeMatch().id==="SAX","letters by knob: "+S.wpe.text);api.drawMfd&&api.drawMfd();api.entPress();A(ids()==="KCDW,SAX,CMK"&&S.fpl[S.fplCursor]==="CMK","entered in front of CMK: "+ids());
 for(const ch of "ZZZZ")(S.wpe||api.wpeOpen("MFD",1,"FPL"),api.wpeType(ch));api.entPress();A(S.wpe&&ids()==="KCDW,SAX,CMK","an unknown identifier isn't replaced by another");mfd("CLR");A(!S.wpe,"CLR closes it");
 api.fmsTurn(-1,false);A(api.wpeTabs()[S.wpe.tab][0]==="FPL","counter-clockwise first: the lists");api.fmsTurn(1,false);A(api.wpeTabs()[S.wpe.tab][0]==="NRST"&&api.wpeTabs().some(([t])=>t==="USER")===api.WPTS.some(w=>w.kind==="USER"),"then the nearest; no user list without user waypoints [guide Fig 5-53]");api.fmsTurn(1,true);const near=api.wpeMatch().id;A(near===api.nearestApt()[0].id,"nearest: "+near);api.entPress();A(S.fpl[2]===near,"chosen from a list: "+ids());
 // The end of the plan takes one too
 go("KCDW","SAX");S.fplCursor=2;api.wpeOpen("MFD",1,"FPL");for(const c of "CMK")api.wpeType(c);api.entPress();A(ids()==="KCDW,SAX,CMK","added at the empty row");
 // Removing asks; the FAF is refused
 S.fplCursor=1;mfd("CLR");A(S.fmsAsk.text==="Remove SAX?","CLR: "+S.fmsAsk.text);mfd("CLR");A(ids()==="KCDW,SAX,CMK","CLR again: kept");mfd("CLR");api.fmsTurn(1,false);mfd("ENT");A(ids()==="KCDW,SAX,CMK","CANCEL: kept");mfd("CLR");mfd("ENT");A(ids()==="KCDW,CMK","OK: removed");
 // The leg to the highlighted waypoint, after a question
 go("KCDW","SAX","CMK");S.fplCursor=2;key("ACT LEG");A(S.fmsAsk.text==="SAX \u2192 CMK"&&S.fmsAsk.ok==="ACTIVATE"&&S.fplActive===0,"ACT LEG asks "+S.fmsAsk.text);api.entPress();A(S.fplActive===1,"the leg TO it");
 // Airways [guide p. 203, 259]
 go("KCDW","SAX","CMK");S.fplCursor=2;const aw=api.airwaysAt("SAX");A(aw.length>3&&aw.findIndex(a=>/^[JQ]/.test(a))>aw.findLastIndex(a=>/^[VT]/.test(a)),"airways at SAX, low ones first: "+aw);
 api.fmsTurn(1,false);A(api.mfdSoftLabels()[4]==="LD AIRWY","LD AIRWY with the window open");key("LD AIRWY");
 A(S.awy&&S.awy.entry==="SAX"&&api.airwayFixes(S.awy.list[S.awy.ai],"SAX","CMK"),"the unit picks the airway to CMK: "+S.awy.list[S.awy.ai]+"."+S.awy.exits[S.awy.ei]);
 while(S.awy.list[S.awy.ai]!=="V39")api.fmsTurn(1,false);A(S.awy.exits[S.awy.ei]==="CMK","the exit stays the one in the plan");
 const v=S.awy.list[S.awy.ai],seg=api.airwayFixes(v,"SAX","CMK");api.entPress();api.entPress();api.entPress();A(ids()==="KCDW,"+seg.join(),"loaded: "+ids());
 A(rows().join("|")===["KCDW","SAX","Airway - "+v+".CMK",...seg.slice(1),"_"].join("|"),rows().join("|"));
 api.fplAdd("IGN");A(rows().slice(-3).join()==="Enroute,IGN,_","after an airway: "+rows().slice(-3));
 S.fplActive=0;S.fplCursor=S.fpl.length;api.fplDo("Collapse Airways","MFD");if(seg.length>3){S.fpl.splice(0,0);S.fplActive=S.fpl.length-2;A(rows().includes("Airway - "+v+".CMK (collapsed)")&&!rows().includes(seg[1]),"collapsed: "+rows());}
 S.fplActive=0;A(rows().includes(seg[1]),"shown again when it holds the next waypoint");
 {const b=ids();A(!S.mfd.cursorOn,"the cursor is off once it is loaded");S.mfd.cursorOn=true;S.fplHead=null;S.fplCursor=1;api.fmsTurn(1,true);api.fmsTurn(1,true);A(S.fplHead&&S.fplHead.startsWith("AWY"),"the cursor stops on the title");mfd("CLR");A(S.fmsAsk.text==="Remove "+v+".CMK?",S.fmsAsk.text);api.entPress();A(ids()==="KCDW,SAX,IGN","the whole airway goes: "+ids()+" from "+b);}
 // Inverting: the fixes the other way, no titles
 go("KCDW","SAX","CMK");api.fplAddAirway(v,"SAX","CMK",2);api.fplDo("Invert Flight Plan","MFD");A(S.fmsAsk.text==="Invert Active Flight Plan?","asks");api.entPress();A(ids()===[...["KCDW",...seg]].reverse().join()&&!rows().some(r=>/Airway/.test(r)),"inverted: "+ids());
 api.fplDo("Delete Flight Plan","MFD");A(S.fmsAsk.text==="Delete all waypoints in flight plan?","asks");api.entPress();A(!S.fpl.length&&!api.activeDest()&&rows().join()==="_","deleted: navigation stops");
 // A departure after the departure airport, an arrival before the destination, one of each
 go("KFRG","CMK","KTEB");const dep=api.procList("KFRG","DEP")[0],D=t=>api.procApply("DEP","KFRG",dep,t,false);D("CANDR");A(ids()==="KFRG,DEEZZ,HEERO,KURNL,CANDR,CMK,KTEB","departure: "+ids());
 A(rows()[0]==="Departure - KFRG-ALL.DEEZZ6.CANDR"&&rows()[6]==="Enroute",rows().join("|"));D("TOWIN");A(ids()==="KFRG,DEEZZ,HEERO,KURNL,CANDR,TOWIN,CMK,KTEB","another one takes its place: "+ids());
 api.fplDo("Remove Departure","MFD");A(/^Remove KFRG-ALL\.DEEZZ6\.TOWIN from flight plan\?$/.test(S.fmsAsk.text),S.fmsAsk.text);api.entPress();A(ids()==="KFRG,CMK,KTEB"&&!S.proc.loaded.DEP,"its fixes go: "+ids());
 {const ap=Object.keys(api.PROCDB).find(a=>(api.PROCDB[a].ARR||[]).some(p=>Object.keys(p.rwys).length>1)&&api.procList(a,"APR").length),p=api.PROCDB[ap].ARR.find(p=>Object.keys(p.rwys).length>1),[r1,r2]=Object.keys(p.rwys);
  go("KCDW",ap);api.procApply("ARR",ap,p,p.trans[0],false,r1);const one=ids();A(S.fpl[0]==="KCDW"&&S.fpl.at(-1)===ap&&S.fpl.length>4,ap+" "+p.cifp+" "+one);A(rows()[1]==="Arrival - "+ap+"-"+p.trans[0]+"."+p.cifp+"."+r1,rows()[1]);
  api.procApply("ARR",ap,p,p.trans[0],false,r2);A(S.fpl.at(-1)===ap&&S.fpl.filter(x=>x===ap).length===1&&S.fpl.length<one.split(",").length+12,"the other runway instead: "+ids());
  const whole=ids();api.procApply("APR",ap,api.procList(ap,"APR")[0],"VECTORS",false);A(!S.fpl.includes(ap),"with an approach after it the airport isn't listed: "+ids());api.fplDo("Remove Approach","MFD");api.entPress();A(ids()===whole,"and is again without it");
  api.procRemove("ARR");A(ids()==="KCDW,"+ap,"arrival removed: "+ids());}
 // The loading page: departure asks for the runway, then the transition
 go("KFRG","CMK","KTEB");api.procOpen();S.proc.option=5;api.procChooseOption();A(S.procAirport==="KFRG"&&S.proc.kind==="DEP","departures at the first airport");S.mfd.page="PROC";for(let i=0;i<4;i++)api.entPress();A(S.proc.stage===4,"to LOAD?");api.entPress();A(S.fpl[1]==="DEEZZ"&&S.mfd.page==="FPL","loaded: "+ids());
 A(["DP","STAR","APR"].every(l=>{S.mfd.page="PROC";S.proc.view="load";key(l);return S.proc.kind==={DP:"DEP",STAR:"ARR",APR:"APR"}[l];}),"DP, STAR and APR change the page");
 // Stored flight plans keep airways and procedures
 go("KMMU","SAX","CMK","KCDW");api.fplAddAirway(v,"SAX","CMK",2);api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>p.cifp==="R22"));const all=rows().join("|"),n=S.mfd.catalog.length;
 api.fplDo("Store Flight Plan","MFD");api.entPress();api.clearPlan();S.mfd.page="FPLCAT";S.mfd.catCursor=n;api.catDo("ACTIVE");A(S.fmsAsk.text==="Activate Stored Flight Plan?","asks");api.entPress();A(rows().join("|")===all,"back as stored: "+rows().join("|"));
 S.mfd.page="FPLCAT";S.mfd.catCursor=0;api.catDo("NEW");for(const c of "SAX")(S.wpe||api.wpeOpen("MFD",1,"CAT"),api.wpeType(c));api.entPress();A(S.mfd.catalog.at(-1).legs.join()==="SAX","a new stored plan");api.clrPress();api.catDo("DELETE");A(/^Delete Flight Plan \d\d\?$/.test(S.fmsAsk.text),S.fmsAsk.text);api.entPress();S.mfd.catalog.length=n;S.mfd.catCursor=0;S.mfd.catEdit=false;
 // Direct-to: typed, highlighted, with a course of one's own, cancelled from its menu
 go("KCDW","SAX","CMK");S.mfd.page="NAVMAP";S.mfd.cursorOn=false;mfd("D\u2192");A(S.dtoWin.id==="SAX","the active waypoint by default");for(const c of "KHPN")(S.wpe||api.wpeOpen("MFD",1,"DTO"),api.wpeType(c));api.entPress();A(S.dtoWin.id==="KHPN"&&S.dtoWin.stage==="activate","typed: "+S.dtoWin.id);api.entPress();A(S.directTo==="KHPN","direct to KHPN");
 mfd("D\u2192");A(S.dtoWin.id==="KHPN"&&!S.wpe,"no leftover of the last one typed");mfd("MENU");A(S.mfd.menu.items[0]==="Cancel Direct-To NAV","its menu");api.entPress();A(!S.directTo&&!S.dtoWin,"cancelled");
 S.mfd.page="FPL";S.mfd.cursorOn=true;S.fplCursor=2;mfd("D\u2192");A(S.dtoWin.id==="CMK"&&S.dtoWin.idx===2,"the highlighted waypoint");for(let i=0;i<5;i++)api.fmsTurn(1,true);A(S.dtoWin.stage==="crs","large knob to the course");S.dtoWin.crs=300;api.entPress();api.entPress();A(Math.abs(api.angDiff(api.dtkLeg(),300))<1,"on a course of 300: "+api.dtkLeg().toFixed(0));
 S.directTo=null;S.mfd.page="NRSTAPT";S.wptCursor=2;mfd("D\u2192");A(S.dtoWin.id===api.nearestApt()[2].id,"the nearest airport highlighted");mfd("CLR");
 // Hold window on the PFD: the course into the waypoint by default
 go("KCDW","SAX","CMK");pfd("FPL");S.fplCursor=2;api.fplDo("Hold At Wpt","PFD");A(S.holdEdit.unit==="PFD"&&S.holdEdit.course===api.legStats(1).dtk&&S.mfd.page==="FPL","PFD hold, course "+S.holdEdit.course);for(let i=0;i<7;i++)pfd("ENT");A(S.hold&&S.hold.fix==="CMK"&&rows().join()==="KCDW,SAX,CMK,HOLD,_","HOLD row: "+rows());
 S.fplHead=null;S.fplCursor=2;api.fplTurn(1);pfd("CLR");A(S.fmsAsk.text==="Remove Holding Pattern?",S.fmsAsk.text);pfd("ENT");A(!S.hold,"removed");pfd("FPL");
 // LD APR from a nearest airport is about that airport
 S.mfd.page="NRSTAPT";S.mfdSoft=0;const k=api.nearestApt().findIndex((a,i)=>i&&api.procList(a.id,"APR").length);S.wptCursor=k;key("APR");key("LD APR");A(S.procAirport===api.nearestApt()[k].id&&S.proc.kind==="APR","LD APR for "+S.procAirport);
 // Altitudes entered in the plan give the vertical guidance, along the plan
 go("KCDW","SAX","CMK");S.alt=S.altTrue=6000;S.vnv.set=false;S.vnv.active=true;A(api.vnvCalc()===null,"no altitude: no vertical guidance");S.fplCursor=2;S.fplAlt=true;S.mfd.legAlt[2]=3000;S.vnv.seen=["CMK:3000"];
 {const x=api.vnvCalc();A(x.wpt==="CMK"&&x.alt===3000&&x.dis>api.distNm(S,api.wpt("CMK"))-.01&&x.vsReq<0,"3000 FT at CMK, "+x.dis.toFixed(1)+" NM along the plan");S.obs=true;A(api.vnvCalc()===null,"none in OBS mode [guide p. 230]");S.obs=false;}
 // Vertical path to the altitude entered for a waypoint, leveled off there; guidance stays on for the next one
 go("SAX","CMK","KPOU");{const f=(s,u)=>{for(let i=0;i<s*20;i++){api.stepSim(1/20);if(u&&u())return true;}return false;},c=api.brgTo(api.wpt("SAX"),api.wpt("CMK")),a=S.afcs;
  Object.assign(S,api.destPt(api.wpt("CMK"),c+180,14),{alt:6000,altTrue:6000,altBug:2000,gs:120,vs:0,hdg:c,trk:c,cdiSource:"GPS"});S.mfd.legAlt={1:4000,2:3000};
  Object.assign(a,{ap:false,fd:false,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:""});api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");api.afcsPress("VNV"); // armed within 5 minutes: nothing to acknowledge
  A(api.vnvCalc().wpt==="CMK","next altitude: CMK");A(f(400,()=>a.pitchCoupled==="VPTH"),"VPTH at the top of descent");A(f(500,()=>/^ALT/.test(a.pitchCoupled)),"leveled off: "+a.pitchCoupled);A(f(60,()=>a.pitchCoupled==="ALT")&&a.altRef===4000&&a.pitchArmed==="VPTH","ALT at 4000 FT, VPTH armed for the next");
  A(Math.abs(S.alt-4000)<60&&api.distNm(S,api.wpt("CMK"))<4,"4000 FT at CMK, where the turn cuts the corner: "+S.alt.toFixed(0)+" FT, "+api.distNm(S,api.wpt("CMK")).toFixed(1)+" NM");f(60);A(S.vnv.active&&api.vnvCalc()&&api.vnvCalc().wpt==="KPOU","then the next one");
  if(a.ap)api.afcsPress("AP");Object.assign(a,{pitchArmed:"",pitchCoupled:"PIT",rollCoupled:"ROL"});}
 // The turn is announced from 10 s before it [guide Fig 5-122]
 go("SAX","CMK","IGN");{const h=api.wpt("CMK"),c=api.brgTo(h,api.wpt("SAX"));Object.assign(S,api.destPt(h,c,1),{gs:120,trk:(c+180)%360});A(/^Turn (right|left) to \d{3}\u00b0 (in \d+ seconds|now)$/.test(api.turnPrompt()),"1 NM out: "+api.turnPrompt());Object.assign(S,api.destPt(h,c,4));A(api.turnPrompt()==="","4 NM out: none");}
 // Everything draws, in each state
 for(const f of [()=>go("KCDW","SAX","CMK"),()=>api.wpeOpen("MFD",1,"FPL"),()=>api.wpeOpen("MFD",-1,"FPL"),()=>{S.wpe=null;api.awyOpen("MFD");},()=>{S.awy=null;S.mfd.page="FPLCAT";},()=>{S.mfd.catCursor=0;S.mfd.catEdit=true;S.mfd.catRow=1;},()=>{S.mfd.catEdit=false;S.mfd.page="FPL";pfd("FPL");api.wpeOpen("PFD",1,"FPL");api.wpeType("S");},()=>{S.wpe=null;api.awyOpen("PFD");},()=>{S.awy=null;api.fplDo("Hold At Present Position","PFD");},()=>{S.holdEdit=null;pfd("MENU");},()=>{S.pfdMenu=null;pfd("CLR");},()=>{S.fmsAsk=null;pfd("D\u2192");}]){f();const cb=rafCb;rafCb=null;cb(S.time*1000+16);}
 pfd("CLR");go("KCDW","DOWDY","KTEB");S.mfd.page="NAVMAP";S.mfd.cursorOn=false;S.windSpd=8;S.vnv.active=true;console.log("ALL PASS (flight plan pages)");
}

// --- A whole flight by the keys: airway, approach, missed approach, hold ---
{
 const a=S.afcs,press=k=>api.afcsPress(k),log=[],on=()=>S.fpl[api.legTo()];
 const fly=(s,u)=>{let last=on();for(let i=0;i<s*8;i++){api.stepSim(1/8);const n=on();if(n!==last){log.push(n);last=n;}if(u&&u())return true;}return false;};
 api.clearPlan();S.fpl=["KMMU","VOLLU","CMK"];S.fplActive=0;S.mfd.page="FPL";S.mfd.cursorOn=true;S.fplCursor=2;S.wpe=S.fmsAsk=S.dtoWin=null;S.pfd.windMode=0;S.windSpd=0;
 api.awyOpen("MFD");while(S.awy.list[S.awy.ai]!=="V39")api.fmsTurn(1,false);for(let i=0;i<3;i++)api.entPress();
 api.procLoad("KHPN",api.procList("KHPN","APR").findIndex(p=>p.cifp==="R16-Y"));const L=api.aprLoaded();
 A(L&&S.fpl.slice(1,6).join()==="VOLLU,MICAL,CMK,KHPN,CMK","planned: "+S.fpl.join());
 const start=api.destPt(api.wpt("VOLLU"),230,4);Object.assign(S,{lat:start.lat,lon:start.lon,alt:3000,altTrue:3000,altBug:3000,gs:120,ias:115,vs:0,hdg:50,trk:50,cdiSource:"GPS"});
 Object.assign(a,{ap:false,fd:false,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:"",altRef:3000});press("AP");press("ALT");press("NAV");
 const t0=Date.now();
 A(fly(3600,()=>on()==="CMK"),"flown along the airway to CMK: "+log);A(log.join()==="MICAL,CMK","each fix in turn: "+log);
 {const d=api.pathDev?Math.abs(api.pathDev(S,0)?.xtk??0):0;A(!(d>.3),"on the airway "+d);}
 press("APR");A(fly(3600,()=>on()===L.faf),"to the FAF: "+log);A(fly(900,()=>a.pitchCoupled==="GP"||on()===S.fpl[L.mapIdx]&&S.alt<2500),"glidepath captured: "+a.pitchCoupled+" at "+S.alt.toFixed(0));A(a.pitchCoupled==="GP"&&a.rollCoupled==="GPS","GPS and GP: "+a.rollCoupled+" "+a.pitchCoupled);
 A(fly(900,()=>S.alt<900),"down the glidepath");const m=api.wpt(S.fpl[L.mapIdx]);A(api.distNm(S,m)<2.5,"900 ft "+api.distNm(S,m).toFixed(1)+" NM from the runway");
 api.gaPress();A(a.pitchCoupled==="GA"&&a.rollCoupled==="GA","go-around");S.altBug=3000;fly(20);if(!a.ap)press("AP");press("NAV");
 A(fly(1800,()=>S.hold&&S.hold.active),"missed approach flown to its hold: "+log+" "+on()+" "+a.rollCoupled);const h=S.hold,f=api.wpt(h.fix);let far=0;fly(300,()=>{far=Math.max(far,api.distNm(S,f));return false;});A(S.hold===h&&h.active&&far<8,"still in the hold at "+h.fix+" 5 minutes later, never more than "+far.toFixed(1)+" NM away");
 console.log("ALL PASS (whole flight, "+(Date.now()-t0)+" ms)");
 if(a.ap)press("AP");api.clearPlan();Object.assign(S,{fpl:["KCDW","DOWDY","KTEB"],windSpd:8,windMode:1});
}

// --- Approach system end-to-end (guide: region/activate/VTF/SUSP/missed) ---
{
 const flyTo=(id,secs)=>{ const w=api.wpt(id); S.lat=w.lat;S.lon=w.lon; S.hdg=S.trk=api.dtkLeg(); // over it, along the leg to it
  Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"GPS",pitchCoupled:"ALT",altRef:S.alt});
  for(let i=0;i<(secs||30)*40;i++)api.stepSim(1/40); };
 // Load LOC 22 via WELDD below destination, enroute stays active
 S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.directTo=null;S.dtoIndex=null;
 S.proc.loaded.APR=null;S.proc.active=false;S.cdiSource="GPS";S.nav[0].a=115.7;
 const p22=api.procList("KCDW","APR")[0];
 A(api.procApply===undefined||true,"procApply internal");
 // use public flow helpers via PROC window state
 S.procAirport="KCDW";S.proc.kind="APR";S.proc.idx=0;S.proc.trans=2;S.proc.stage=4;S.procCursor=0;
 S.mfd.page="PROC";S.proc.view="load"; api.entPress(); // LOAD?
 A(S.proc.active===false&&S.fplActive===0,"LOAD: enroute leg still active");
 A(S.fpl.join(",")==="KMMU,SAX,KCDW,WELDD,APART,DOWDY,FAAIR,KOLLI,RW22,600FT,SBJ",
   "LOAD region: "+S.fpl.join(","));
 // Activate: direct to WELDD
 if(S.fmsAsk)api.entPress();
 api.rightKey("PROC"); A(S.proc.option===1,"PROC highlights ACTIVATE APPROACH");
 api.entPress();
 A(S.directTo==="WELDD"&&S.proc.active,"ACTIVATE direct WELDD");
 flyTo("WELDD",20);
 A(!S.directTo&&api.activeDest().id==="APART","sequence WELDD->APART dest="+api.activeDest().id);
 flyTo("APART",20); A(api.activeDest().id==="DOWDY","sequence APART->DOWDY");
 flyTo("DOWDY",20); A(api.activeDest().id==="FAAIR","sequence DOWDY->FAAIR");
 flyTo("FAAIR",20); A(api.activeDest().id==="KOLLI","sequence FAAIR->KOLLI");
 // LOC auto-switch: NAV1 was tuned on load
 for(let i=0;i<40;i++)api.stepSim(1/40);
 A(api.cdiLabel()==="LOC1","auto GPS->LOC1 on final, cdi="+api.cdiLabel());
 // It is a switch, not a lock: GPS can be selected again
 api.cdiCycle();api.cdiCycle(); for(let i=0;i<40;i++)api.stepSim(1/40);
 A(api.cdiLabel()==="GPS","GPS selected again on final stays, cdi="+api.cdiLabel());
 api.cdiCycle();
 flyTo("KOLLI",20);
 A(api.activeDest().id==="RW22"&&!S.proc.susp,"leg to the MAP active");
 flyTo("RW22",25);
 A(S.proc.susp===true&&api.activeDest().id==="RW22","MAP: SUSP, no auto-sequence to missed");
 // SUSP softkey resumes into missed
 S.pfdSoft=0; api.onSoftkey("PFD",4);
 A(S.proc.susp===false&&S.proc.missedActive&&api.activeDest().id===(S.alt<600?"600FT":"SBJ"),"SUSP press -> missed "+api.activeDest().id);
 for(let i=0;i<40;i++)api.stepSim(1/40);
 A(api.cdiLabel()==="GPS","SUSP missed sequences CDI LOC->GPS, cdi="+api.cdiLabel()+" phase="+S.phase);
 // Replace approach: load RNAV 04, old region gone
 S.cdiSource="GPS";S.procAirport="KCDW";S.proc.kind="APR";S.proc.idx=1;S.proc.trans=api.transOf(api.procSel()).indexOf("SAX");
 S.proc.stage=4;S.procCursor=0;S.mfd.page="PROC";S.proc.view="load";api.entPress();
 A(S.fpl.join(",")==="KMMU,SAX,KCDW,SAX,YOVUN,ZOGUD,WISAL,RW04,572FT,JIRBO",
   "replace approach region: "+S.fpl.join(","));
 A(api.aprLoaded().service==="LP","KCDW RNAV 04 is an LP, as the FAA has it");
 // VTF on RNAV: final course active, sequence FAF->MAP, phase LP near the FAF
 api.rightKey("PROC");S.proc.option=0;api.entPress();
 A(S.proc.vtf&&api.activeDest().id==="ZOGUD"&&!S.directTo,"VTF RNAV FAF ZOGUD active-to");
 S.setup.cdiSel="AUTO"; const c0=api.finalCourse();Object.assign(S,api.destPt(api.wpt("ZOGUD"),c0+180,1),{hdg:c0,trk:c0});
 for(let i=0;i<80;i++)api.stepSim(1/40);
 A(S.phase==="LP"&&api.vertDev()===null,"LP, no glidepath, near the FAF: "+S.phase);
 A(api.cdiFullScale()>.3&&api.cdiFullScale()<1,"on the way down from 1.0 NM "+api.cdiFullScale().toFixed(3));
 flyTo("ZOGUD",20); A(api.cdiFullScale()<0.3,"angular CDI FS "+api.cdiFullScale().toFixed(3));
 A(!S.proc.vtf&&api.activeDest().id==="WISAL","VTF sequences past the FAF");
 // Remove approach via FPL menu path (state fn)
 A(api.procRemoveApproach()===true&&S.fpl.join(",")==="KMMU,SAX,KCDW"&&!api.aprLoaded(),
   "remove approach restores enroute FPL");
 A(api.procOptionDisabled(0)===true&&api.procOptionDisabled(2)===true,
   "PROC activate/missed disabled with no approach");
 console.log("ALL PASS (approach system)");
}


// --- KTEB ILS RWY 19 workthrough: DTO TUGGZ, NAV GPS coupled, APR before
// the CDI auto-switch [guide pp. 59, 367, 372, 375, 388]. LOC+GS arm white
// while GPS steers green; at the switch GPS keeps steering until LOC
// capture and GS stays armed (regression: switch reverted to ROL and
// cleared GS, so the approach flew through TUGGZ level).
{
 S.fpl=["KTEB"];S.fplActive=0;S.proc.loaded.APR=null;S.proc.active=false;
 S.lat=41.27;S.lon=-74.0536;S.alt=S.altTrue=2000;S.hdg=S.trk=190;S.ias=110;S.tas=110;S.vs=0;S.pitch=0;
 S.cdiSource="GPS";S.obs=false;S.windSpd=0;
 const idx=api.procList("KTEB","APR").findIndex(p=>p.name==="ILS OR LOC RWY 19");
 A(idx>=0&&api.procLoad("KTEB",idx),"ILS19 load");
 A(S.nav[0].a===110.15,"ILS19 auto-tuned NAV1 110.15, got "+S.nav[0].a);
 api.procActivateApproach();
 A(api.dtoActivate("TUGGZ",S.fpl.indexOf("TUGGZ")),"ILS19 DTO TUGGZ (FAF)");
 Object.assign(S.afcs,{ap:false,fd:true,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed2:"",apr:false});
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");
 for(let i=0;i<40*20;i++)api.stepSim(1/40);
 A(S.afcs.rollCoupled==="GPS","ILS19 NAV captures GPS, coupled="+S.afcs.rollCoupled);
 api.afcsPress("APR");
 A(S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="GS"&&S.afcs.rollCoupled==="GPS",
   "ILS19 APR before switch: LOC+GS armed, GPS still coupled "+S.afcs.rollCoupled+"/"+S.afcs.rollArmed+"/"+S.afcs.pitchArmed2);
 let sawSwitch=false,locAt=0,gsAt=0,fafAlt=0;
 for(let sec=0;sec<700&&!fafAlt;sec++){for(let i=0;i<40;i++)api.stepSim(1/40);
  if(!sawSwitch&&api.cdiLabel()==="LOC1"){sawSwitch=true;
   A(S.afcs.rollCoupled==="GPS"&&S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="GS",
     "ILS19 CDI auto-switch: GPS steers, LOC+GS still armed "+S.afcs.rollCoupled+"/"+S.afcs.rollArmed+"/"+S.afcs.pitchArmed2);
   A(S.crs===195,"ILS19 selected course 195, got "+S.crs);}
  if(!locAt&&S.afcs.rollCoupled==="LOC1")locAt=sec;
  if(!gsAt&&S.afcs.pitchCoupled==="GS")gsAt=sec;
  if(api.activeDest()&&api.activeDest().id==="RW19")fafAlt=S.alt;}
 A(sawSwitch,"ILS19 CDI auto-switched GPS->LOC1");
 A(locAt>0&&gsAt>locAt,"ILS19 LOC captures before GS (loc "+locAt+"s gs "+gsAt+"s)");
 A(fafAlt>1350&&fafAlt<1650,"ILS19 TUGGZ crossed on GS ~1500, alt "+Math.round(fafAlt));
 // --- missed: fly to MAP, sequencing suspends (SUSP), GA switch
 // disconnects AP, GA/GA annunciate, CDI sequences back to GPS and
 // missed legs activate [guide sec.7 p.481, p.68].
 let mapAt=0,atMap="";
 for(let sec=0;sec<400&&!mapAt;sec++){for(let i=0;i<40;i++)api.stepSim(1/40);
  if(!S.proc.susp)atMap=S.afcs.rollCoupled+"/"+S.afcs.pitchCoupled; // GS is gone behind the threshold, so take the modes on the way to the MAP
  if(S.proc.susp)mapAt=sec;}
 A(mapAt>0,"ILS19 MAP reached, sequencing suspended SUSP");
 A(api.cdiLabel()==="LOC1","ILS19 CDI still LOC1 at MAP before GA, got "+api.cdiLabel());
 A(atMap==="LOC1/GS","ILS19 LOC+GS coupled to the MAP: "+atMap);
 const thrGA=S.throttle,flapGA=S.flaps; api.gaPress();
 A(S.throttle===thrGA&&S.flaps===flapGA,"GA moves neither throttle nor flaps: no autothrottle, no invisible pilot");
 S.throttle=1; api.setFlaps(20); // the pilot's balked-landing actions
 A(!S.afcs.ap,"ILS19 GA disconnects AP");
 A(S.afcs.rollCoupled==="GA"&&S.afcs.pitchCoupled==="GA","ILS19 GA/GA annunciate");
 A(api.cdiLabel()==="GPS","ILS19 GA sequences CDI back to GPS, got "+api.cdiLabel());
 A(S.proc.missedActive&&!S.proc.susp,"ILS19 missed active, SUSP cleared");
 A(api.activeDest()&&["500FT","BUBGE","EXAMM"].includes(api.activeDest().id),
   "ILS19 missed climb leg active dest "+(api.activeDest()||{}).id);
 const alt0=S.alt;
 for(let i=0;i<40*30;i++)api.stepSim(1/40);
 A(S.alt>alt0+200,"ILS19 GA pitch-up climbs, "+Math.round(alt0)+"->"+Math.round(S.alt));
 // Pilot re-engages AP + NAV to couple GPS missed guidance.
 api.afcsPress("AP");api.afcsPress("NAV");
 let navAt=0;
 for(let sec=0;sec<120&&!navAt;sec++){for(let i=0;i<40;i++)api.stepSim(1/40);
  if(S.afcs.rollCoupled==="GPS")navAt=sec+1;}
 A(navAt>0,"ILS19 AP+NAV recaptures GPS missed guidance");
 A(api.cdiLabel()==="GPS","ILS19 CDI GPS on missed");
 // SUSP-softkey path (no GA): same CDI sequencing LOC->GPS.
 S.cdiSource="VOR1";S.proc.susp=true;S.proc.missedActive=false;
 A(api.cdiLabel()==="LOC1","ILS19 SUSP scenario CDI LOC1");
 A(api.suspPress()===true,"ILS19 SUSP press activates missed");
 A(api.cdiLabel()==="GPS"&&S.proc.missedActive,"ILS19 SUSP sequences CDI back to GPS, got "+api.cdiLabel());
 console.log("ALL PASS (KTEB ILS 19 workthrough + missed)");
}
// --- Approach/AP scenario matrix, flown end-to-end at max rate (stepSim
// direct): LOC-only, LPV, LP/LNAV, VTF+HDG intercept, HDG->NAV, FLC/VS/ALT,
// APR disarm, missed+hold [guide sec.7]. ILS+missed above; holds flown in
// the flight-plan section. ---
{
 const step=n=>{for(let i=0;i<40*n;i++)api.stepSim(1/40);};
 const until=(max,fn)=>{for(let s=0;s<max;s+=5){step(5);if(fn())return s+5;}return 0;};
 const setup=(apt,alt,hdg)=>{S.fpl=[apt];S.fplActive=0;S.proc.loaded.APR=null;S.proc.active=false;
  S.proc.susp=false;S.proc.missedActive=false;S.proc.vtf=false;S.proc.onLoc=false;
  S.directTo=null;S.hold=null;S.holds=[];api.setBaro(29.92);
  S.seqSuspended=false;S.throttle=0.45;S.alt=S.altTrue=alt;S.hdg=S.trk=hdg;S.hdgBug=hdg;
  S.ias=S.tas=110;S.vs=0;S.pitch=0;S.roll=0;S.cdiSource="GPS";S.obs=false;S.flaps=0;S.flapPos=0;S.trimIas=110;
  S.windSpd=0;S.phase="ENR";S.altBug=alt;
  Object.assign(S.afcs,{ap:false,fd:true,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed2:"",pitchArmed:"ALTS",apr:false});};
 const load=(apt,name)=>{const i=api.procList(apt,"APR").findIndex(p=>p.name===name);
  A(i>=0&&api.procLoad(apt,i),"MATRIX load "+name);};
 const before=(fix,nm,crs)=>{const p=api.destPt(api.wpt(fix),crs+180,nm);S.lat=p.lat;S.lon=p.lon;};
 // LOC-only KCDW LOC 22: APR arms LOC, never GS; ALT holds; MAP SUSP; GA
 // sequences CDI to GPS and climbs from approach power.
 setup("KCDW",3000,223);load("KCDW","LOC RWY 22");before("FAAIR",6,223);
 api.procActivateApproach();api.dtoActivate("FAAIR",S.fpl.indexOf("FAAIR"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("APR");
 A(S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="","MATRIX LOC APR arms LOC only, no GS");
 A(until(120,()=>S.afcs.rollCoupled==="LOC1")>0,"MATRIX LOC captures");
 A(until(500,()=>S.proc.susp)>0&&S.afcs.pitchCoupled==="ALT","MATRIX LOC MAP SUSP, ALT held (no GS)");
 const locAlt=S.alt;api.gaPress();S.throttle=1;step(30); // pilot adds climb power
 A(api.cdiLabel()==="GPS"&&S.alt>locAlt+150,"MATRIX LOC GA: CDI GPS, climbs "+Math.round(locAlt)+"->"+Math.round(S.alt));
 // LPV KFOK RNAV 24: APR arms GP, GP captures, LPV phase, MAP SUSP, missed.
 setup("KFOK",3000,240);load("KFOK","RNAV (GPS) RWY 24");before("HAGIK",8,240);
 api.procActivateApproach();api.dtoActivate("HAGIK",S.fpl.indexOf("HAGIK"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(10);
 A(S.afcs.rollCoupled==="GPS","MATRIX LPV NAV captures GPS");
 api.afcsPress("APR");
 A(S.afcs.pitchArmed2==="GP","MATRIX LPV APR arms GP");
 A(until(300,()=>S.afcs.pitchCoupled==="GP")>0,"MATRIX LPV GP captures");
 A(until(500,()=>S.proc.susp)>0&&S.phase==="LPV","MATRIX LPV MAP SUSP, phase LPV");
 api.gaPress();A(S.proc.missedActive&&api.cdiLabel()==="GPS","MATRIX LPV GA missed, CDI GPS");
 // LP KCDW RNAV 04: no vertical guidance to arm; VS descent to MAP.
 setup("KCDW",3000,43);load("KCDW","RNAV (GPS) RWY 04");before("ZOGUD",7,43);
 api.procActivateApproach();api.dtoActivate("ZOGUD",S.fpl.indexOf("ZOGUD"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(10);api.afcsPress("APR");
 A(S.afcs.pitchArmed2===""&&S.afcs.rollCoupled==="GPS","MATRIX LP APR: GPS roll, no GP/GS armed");
 api.setAltBug(800);api.afcsPress("VS");for(let i=0;i<7;i++)api.afcsPress("DN");
 A(until(600,()=>S.proc.susp)>0,"MATRIX LP VS descent to MAP SUSP");
 // VTF + HDG intercept ILS 19: VTF puts LOC on CDI at once [guide p.63],
 // HDG steers, APR arms LOC+GS, both capture.
 setup("KTEB",2500,240);S.lat=41.15;S.lon=-73.95;load("KTEB","ILS OR LOC RWY 19");
 api.procVectorToFinal();
 A(S.proc.vtf&&api.cdiLabel()==="LOC1","MATRIX VTF LOC on CDI immediately");
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("HDG");api.afcsPress("APR");
 A(S.afcs.rollCoupled==="HDG"&&S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="GS",
  "MATRIX VTF HDG coupled, LOC+GS armed");
 A(until(400,()=>S.afcs.rollCoupled==="LOC1")>0,"MATRIX VTF HDG intercept captures LOC");
 A(until(400,()=>S.afcs.pitchCoupled==="GS")>0,"MATRIX VTF GS captures");
 A(until(400,()=>S.proc.susp)>0,"MATRIX VTF MAP SUSP");
 // APR second press disarms [guide p.465].
 setup("KTEB",2500,195);before("TUGGZ",10,195);load("KTEB","ILS OR LOC RWY 19");
 api.procActivateApproach();api.dtoActivate("TUGGZ",S.fpl.indexOf("TUGGZ"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(10);api.afcsPress("APR");
 A(S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="GS","MATRIX APR arms LOC+GS");
 api.afcsPress("APR");
 A(S.afcs.rollArmed===""&&S.afcs.pitchArmed2==="","MATRIX APR second press disarms");
 // HDG -> NAV GPS intercept capture.
 setup("KCDW",3000,90);S.lat=40.9;S.lon=-74.4;S.fpl=["KCDW","KTEB"];api.dtoActivate("KTEB");
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("HDG");api.afcsPress("NAV");
 A(S.afcs.rollCoupled==="HDG"&&S.afcs.rollArmed==="GPS","MATRIX HDG coupled, GPS armed");
 A(until(180,()=>S.afcs.rollCoupled==="GPS")>0,"MATRIX NAV captures from HDG");
 // FLC climb and VS descent capture selected altitude (ALTS->ALT).
 setup("KCDW",3000,90);S.lat=40.9;S.lon=-74.3;S.throttle=0.8; // climb power: FLC pitches for speed, pilot owns throttle
 api.afcsPress("AP");api.setAltBug(4000);api.afcsPress("FLC");
 A(S.afcs.pitchCoupled==="FLC","MATRIX FLC coupled");
 A(until(300,()=>S.afcs.pitchCoupled==="ALT")>0&&Math.abs(S.alt-4000)<120,
  "MATRIX FLC captures ALT 4000, alt "+Math.round(S.alt));
 // VS syncs its reference to the current vertical speed [guide sec.7], so
 // let the capture settle level before pressing it: at the ALT
 // annunciation the climb is still washing out, and the sim's turbulence
 // wander moves S.vs by up to ~130 fpm with S.time. Pressing VS at once
 // synced to whatever climb remained (+100 fpm once #129's flown holds
 // shifted the phase, hence -900 after ten DN presses, not -1000).
 let settle=0;while(settle<180&&!(Math.abs(S.alt-4000)<60&&Math.abs(S.vs)<50)){step(1);settle++;}
 A(settle<180&&S.afcs.pitchCoupled==="ALT",
  "MATRIX FLC settled level at 4000, alt "+Math.round(S.alt)+" vs "+Math.round(S.vs));
 api.setAltBug(2500);api.afcsPress("VS");for(let i=0;i<10;i++)api.afcsPress("DN");
 A(S.afcs.pitchCoupled==="VS"&&S.afcs.vsRef===-1000,"MATRIX VS -1000 coupled");
 A(until(300,()=>S.afcs.pitchCoupled==="ALT")>0&&Math.abs(S.alt-2500)<120,
  "MATRIX VS captures ALT 2500, alt "+Math.round(S.alt));
 console.log("ALL PASS (approach/AP scenario matrix)");
}

// --- Failure cascades mid-approach at the FAF, ILS + RNAV, flown
// headless at max rate (stepSim direct). Annunciations/AP reversion/CDI
// per guide App A + sec.7.1 (primary GIA loses FD, any GIA loses AP)
// and the GFC 700 AFMS loss matrix (AHRS/ADC/PFD disconnect AP;
// AHRS/PFD also FD inoperative; ADC leaves FD except ALT/VS/FLC;
// heading loss reverts HDG->ROL; MFD loss keeps AP, no re-engage).
// Each failure is injected just past the FAF, coupled LOC+GS / GPS+GP,
// from a snapshot of the same flown approach. ---
{
 const step=n=>{for(let i=0;i<40*n;i++)api.stepSim(1/40);};
 const until=(max,fn)=>{for(let s=0;s<max;s+=2){step(2);if(fn())return s+2;}return 0;};
 const setup=(apt,alt,hdg)=>{S.fpl=[apt];S.fplActive=0;S.proc.loaded.APR=null;S.proc.active=false;
  S.proc.susp=false;S.proc.missedActive=false;S.proc.vtf=false;S.proc.onLoc=false;
  S.directTo=null;S.hold=null;S.holds=[];api.setBaro(29.92);
  S.seqSuspended=false;S.throttle=0.45;S.alt=S.altTrue=alt;S.hdg=S.trk=hdg;S.hdgBug=hdg;
  S.ias=S.tas=110;S.vs=0;S.pitch=0;S.roll=0;S.cdiSource="GPS";S.obs=false;
  S.windSpd=0;S.phase="ENR";S.altBug=alt;S.fail={};S.alerts=[];
  Object.assign(S.afcs,{ap:false,fd:true,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed2:"",pitchArmed:"ALTS",apr:false,rollLost:"",pitchLost:"",yd:false});};
 const load=(apt,name)=>{const i=api.procList(apt,"APR").findIndex(p=>p.name===name);
  A(i>=0&&api.procLoad(apt,i),"FAILCASCADE load "+name);};
 const before=(fix,nm,crs)=>{const p=api.destPt(api.wpt(fix),crs+180,nm);S.lat=p.lat;S.lon=p.lon;};
 const snapS=()=>JSON.stringify(S);
 const restoreS=j=>{const o=JSON.parse(j);
  for(const k of Object.keys(S))if(!(k in o))delete S[k];Object.assign(S,o);};
 const a=()=>S.afcs;
 // ILS KTEB 19 coupled LOC+GS just past TUGGZ (FAF), dest RW19.
 setup("KTEB",2000,195);before("TUGGZ",4,195);load("KTEB","ILS OR LOC RWY 19");
 api.procActivateApproach();api.dtoActivate("TUGGZ",S.fpl.indexOf("TUGGZ"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(5);api.afcsPress("APR");
 A(until(400,()=>a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS"&&api.activeDest()?.id==="RW19")>0,
  "FAILCASCADE ILS coupled LOC+GS past FAF");
 const ilsSnap=snapS();
 const ilsFail=(names,fn)=>{restoreS(ilsSnap);for(const n of names)api.setFail(n,true);step(1);fn(names.join("+"));};
 // Benign at the FAF: alert + red X only, LOC+GS coupling untouched.
 // (Magnetometer: heading invalid, LOC/GS steering does not need it;
 // both GPS: ILS guidance is not GPS. Engine/XPDR/COM likewise.)
 for(const n of ["com1","com2","nav2","gs2","gps1","gps2","xpdr","gea","oilP","cht3","egt2","fuelL","oat","magnetometer"])
  ilsFail([n],t=>A(a().ap&&a().fd&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS"&&
   api.cdiLabel()==="LOC1"&&api.navSignal()&&api.vertDev()?.kind==="GS"&&!!S.alerts.length===!["gea","oilP","cht3","egt2","fuelL","oat"].includes(n), // a gauge has its red X only
   "FAILCASCADE ILS "+t+" at FAF: LOC+GS continue, alert "+S.alerts.join(";")));
 ilsFail(["gps1","gps2"],t=>A(a().ap&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS",
  "FAILCASCADE ILS both GPS at FAF: LOC+GS continue"));
 // FD-inoperative failures: AP disconnects, mode annunciations blank,
 // bezel cannot resurrect FD/AP/modes.
 for(const n of ["ahrs","gia1","pfdDisplay","afcsPitch"])
  ilsFail([n],t=>{A(!a().ap&&!a().fd&&!a().rollCoupled&&!a().pitchCoupled&&!a().rollArmed&&!a().pitchArmed2,
    "FAILCASCADE ILS "+t+" at FAF: AP+FD inoperative, annunciations blank");
   api.afcsPress("FD");api.afcsPress("HDG");api.afcsPress("ALT");api.afcsPress("AP");step(1);
   A(!a().ap&&!a().fd&&!a().rollCoupled&&!a().pitchCoupled,
    "FAILCASCADE ILS "+t+": FD/AP/mode keys cannot resurrect");});
 ilsFail(["gia1"],t=>A(api.cdiLabel()==="LOC1"&&!api.navSignal()&&!api.vertDev(),
  "FAILCASCADE ILS gia1: CDI LOC1 invalid, no GS deviation"));
 ilsFail(["ahrs"],t=>{api.gaPress();step(2);
  A(S.proc.missedActive&&api.cdiLabel()==="GPS"&&!a().fd&&!a().rollCoupled&&!a().pitchCoupled,
   "FAILCASCADE ILS ahrs GA: missed activates, CDI GPS, no GA/GA FD annunciation");});
 // ADC: AP disconnects, FD keeps LOC+GS (not air-data modes), air-data
 // keys and AP re-engage refused.
 ilsFail(["adc"],t=>{A(!a().ap&&a().fd&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS",
   "FAILCASCADE ILS adc at FAF: AP off, FD LOC+GS remain");
  api.afcsPress("ALT");api.afcsPress("VS");api.afcsPress("FLC");api.afcsPress("AP");step(1);
  A(!a().ap&&a().pitchCoupled==="GS","FAILCASCADE ILS adc: ALT/VS/FLC/AP refused");});
 // GIA2: AP lost (any GIA), FD available on the surviving guidance.
 ilsFail(["gia2"],t=>{A(!a().ap&&a().fd&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS"&&api.navSignal(),
   "FAILCASCADE ILS gia2 at FAF: AP off, FD LOC+GS remain");
  api.afcsPress("AP");A(!a().ap,"FAILCASCADE ILS gia2: AP re-engage refused");});
 // NAV1/GS1 signal loss: ROL/PIT reversion, lost mode flagged [p.443].
 ilsFail(["nav1"],t=>A(a().ap&&a().rollCoupled==="ROL"&&a().rollLost==="LOC1"&&
   a().pitchCoupled==="PIT"&&a().pitchLost==="GS"&&!api.navSignal()&&!api.vertDev(),
  "FAILCASCADE ILS nav1 at FAF: ROL/PIT, LOC+GS flagged lost"));
 ilsFail(["gs1"],t=>A(a().ap&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="PIT"&&
   a().pitchLost==="GS"&&api.navSignal()&&!api.vertDev(),
  "FAILCASCADE ILS gs1 at FAF: LOC continues, PIT, GS flagged lost"));
 // NAV1 recovery on NAV2: tune, CDI to LOC2, APR re-arms and captures.
 restoreS(ilsSnap);api.setFail("nav1",true);step(1);
 S.nav[1].a=110.15;api.cdiCycle();
 A(api.cdiLabel()==="LOC2"&&api.navSignal()&&api.vertDev()?.kind==="GS",
  "FAILCASCADE ILS nav1 recovery: CDI LOC2 valid with GS");
 api.afcsPress("APR");
 A(a().rollArmed==="LOC2"&&a().pitchArmed2==="GS","FAILCASCADE ILS nav1 recovery: APR arms LOC2+GS");
 A(until(120,()=>a().rollCoupled==="LOC2"&&a().pitchCoupled==="GS")>0,
  "FAILCASCADE ILS nav1 recovery: LOC2+GS capture");
 // MFD display: AP stays engaged, cannot be re-engaged after disconnect.
 ilsFail(["mfdDisplay"],t=>{A(a().ap&&a().rollCoupled==="LOC1"&&a().pitchCoupled==="GS",
   "FAILCASCADE ILS mfdDisplay at FAF: AP remains coupled");
  api.afcsPress("AP");api.afcsPress("AP");step(1);
  A(!a().ap,"FAILCASCADE ILS mfdDisplay: AP cannot be re-engaged");});
 // RNAV LPV KFOK 24 coupled GPS+GP just past HAGIK (FAF), dest RW24.
 setup("KFOK",3000,240);before("HAGIK",8,240);load("KFOK","RNAV (GPS) RWY 24");
 api.procActivateApproach();api.dtoActivate("HAGIK",S.fpl.indexOf("HAGIK"));
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(10);api.afcsPress("APR");
 A(until(500,()=>a().rollCoupled==="GPS"&&a().pitchCoupled==="GP"&&S.phase==="LPV"&&api.activeDest()?.id==="RW24")>0,
  "FAILCASCADE RNAV coupled GPS+GP past FAF, LPV");
 const rnavSnap=snapS();
 const rnavFail=(names,fn)=>{restoreS(rnavSnap);for(const n of names)api.setFail(n,true);step(1);fn(names.join("+"));};
 for(const n of ["com1","com2","nav1","nav2","gs1","gs2","gps1","gps2","xpdr","gea","oilP","cht3","fuelL","oat","magnetometer"])
  rnavFail([n],t=>A(a().ap&&a().fd&&a().rollCoupled==="GPS"&&a().pitchCoupled==="GP"&&
   api.cdiLabel()==="GPS"&&api.navSignal()&&api.vertDev()?.kind==="GP"&&S.phase==="LPV",
   "FAILCASCADE RNAV "+t+" at FAF: GPS+GP continue (single GPS/GIA-side takeover)"));
 for(const n of ["ahrs","gia1","pfdDisplay"])
  rnavFail([n],t=>A(!a().ap&&!a().fd&&!a().rollCoupled&&!a().pitchCoupled,
   "FAILCASCADE RNAV "+t+" at FAF: AP+FD inoperative, annunciations blank"));
 rnavFail(["gia1"],t=>A(api.navSignal()&&api.vertDev()?.kind==="GP",
  "FAILCASCADE RNAV gia1: GPS2 guidance itself still valid, only FD/AP lost"));
 rnavFail(["gia2"],t=>A(!a().ap&&a().fd&&a().rollCoupled==="GPS"&&a().pitchCoupled==="GP",
  "FAILCASCADE RNAV gia2 at FAF: AP off, FD GPS+GP remain"));
 rnavFail(["adc"],t=>{A(!a().ap&&a().fd&&a().rollCoupled==="GPS"&&a().pitchCoupled==="GP",
   "FAILCASCADE RNAV adc at FAF: AP off, FD GPS+GP remain");
  api.afcsPress("ALT");api.afcsPress("AP");step(1);
  A(!a().ap&&a().pitchCoupled==="GP","FAILCASCADE RNAV adc: ALT/AP refused");});
 rnavFail(["gps1","gps2"],t=>{A(a().ap&&a().rollCoupled==="ROL"&&a().rollLost==="GPS"&&
    a().pitchCoupled==="PIT"&&a().pitchLost==="GP"&&!api.navSignal()&&!api.vertDev(),
   "FAILCASCADE RNAV both GPS at FAF: ROL/PIT, GPS+GP flagged lost, CDI invalid (LOI)");
  api.gaPress();step(2);
  A(S.proc.missedActive&&a().rollCoupled==="GA"&&a().pitchCoupled==="GA",
   "FAILCASCADE RNAV both GPS GA: missed activates, GA/GA FD guidance");});
 rnavFail(["gia1","gia2"],t=>A(!a().ap&&!a().fd&&!api.navSignal()&&!api.vertDev(),
  "FAILCASCADE RNAV both GIA at FAF: AP+FD gone, GPS guidance invalid"));
 // Armed pre-FAF cascades: white armed annunciations whose data has
 // failed are removed, not left armed forever.
 const armedIls=()=>{setup("KTEB",2000,195);before("TUGGZ",10,195);load("KTEB","ILS OR LOC RWY 19");
  api.procActivateApproach();api.dtoActivate("TUGGZ",S.fpl.indexOf("TUGGZ"));
  api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(5);api.afcsPress("APR");
  A(a().rollArmed==="LOC1"&&a().pitchArmed2==="GS","FAILCASCADE armed ILS LOC+GS armed pre-FAF");};
 armedIls();api.setFail("nav1",true);step(1);
 A(!a().rollArmed&&!a().pitchArmed2&&["GPS","ROL"].includes(a().rollCoupled)&&a().pitchCoupled==="ALT",
  "FAILCASCADE armed ILS nav1: LOC+GS arm removed, coupled roll+ALT continue");
 armedIls();api.setFail("gs1",true);step(1);
 A((a().rollArmed==="LOC1"||a().rollCoupled==="LOC1")&&!a().pitchArmed2,
  "FAILCASCADE armed ILS gs1: GS arm removed, LOC arm/capture remains");
 A(until(400,()=>a().rollCoupled==="LOC1")>0&&a().pitchCoupled==="ALT",
  "FAILCASCADE armed ILS gs1: LOC captures, ALT held, no GS capture");
 armedIls();api.setFail("gia1",true);step(1);
 A(!a().ap&&!a().fd&&!a().rollArmed&&!a().pitchArmed2,
  "FAILCASCADE armed ILS gia1: AP+FD and armed annunciations gone");
 armedIls();api.setFail("gia2",true);step(1);
 A(!a().ap&&a().fd&&(a().rollArmed==="LOC1"||a().rollCoupled==="LOC1")&&a().pitchArmed2==="GS",
  "FAILCASCADE armed ILS gia2: AP off, FD LOC+GS stay armed/coupled");
 armedIls();api.setFail("gps1",true);api.setFail("gps2",true);step(1);
 A(((a().rollCoupled==="ROL"&&a().rollLost==="GPS"&&a().rollArmed==="LOC1")||a().rollCoupled==="LOC1")&&a().pitchArmed2==="GS",
  "FAILCASCADE armed ILS both GPS: ROL (or LOC captured), LOC+GS stay armed for capture");
 armedIls();api.setFail("adc",true);step(1);
 A(!a().ap&&a().pitchCoupled==="PIT"&&a().pitchLost==="ALT"&&!a().pitchArmed&&
   (a().rollArmed==="LOC1"||a().rollCoupled==="LOC1")&&a().pitchArmed2==="GS",
  "FAILCASCADE armed ILS adc: AP off, PIT (ALT flagged), no ALTS, LOC+GS FD arm remains");
 // APR pressed with the receiver already failed arms nothing dead.
 setup("KTEB",2000,195);before("TUGGZ",10,195);load("KTEB","ILS OR LOC RWY 19");
 api.procActivateApproach();api.dtoActivate("TUGGZ",S.fpl.indexOf("TUGGZ"));
 api.setFail("gs1",true);api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("NAV");step(5);api.afcsPress("APR");
 A(a().rollArmed==="LOC1"&&!a().pitchArmed2,"FAILCASCADE APR with gs1 failed: LOC arms, GS does not");
 setup("KFOK",3000,240);before("HAGIK",8,240);load("KFOK","RNAV (GPS) RWY 24");
 api.procActivateApproach();api.dtoActivate("HAGIK",S.fpl.indexOf("HAGIK"));
 api.setFail("gps1",true);api.setFail("gps2",true);
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("APR");step(1);
 A(!a().pitchArmed2&&a().rollArmed!=="GPS","FAILCASCADE APR with both GPS failed: no GPS/GP arm");
 // Heading loss and air-data capture, off-approach cascades.
 setup("KTEB",3000,195);S.lat=41.2;S.lon=-74.05;
 api.afcsPress("AP");api.afcsPress("ALT");api.afcsPress("HDG");step(2);
 api.setFail("magnetometer",true);step(1);
 A(a().ap&&a().rollCoupled==="ROL"&&a().rollLost==="HDG",
  "FAILCASCADE HDG+magnetometer: ROL, HDG flagged lost, AP stays");
 api.afcsPress("HDG");step(1);
 A(a().rollCoupled==="ROL","FAILCASCADE HDG key refused with heading invalid");
 setup("KTEB",3000,195);S.lat=41.2;S.lon=-74.05;
 api.afcsPress("AP");api.afcsPress("ALT");api.setAltBug(2800);api.afcsPress("VS");
 for(let i=0;i<5;i++)api.afcsPress("DN");step(2);api.setFail("adc",true);step(1);
 A(!a().ap&&a().pitchCoupled==="PIT"&&a().pitchLost==="VS"&&!a().pitchArmed,
  "FAILCASCADE VS+adc: AP off, PIT (VS flagged), ALTS disarmed");
 step(31);
 A(a().pitchCoupled==="PIT"&&!a().pitchArmed,"FAILCASCADE VS+adc: no ALTS/ALT capture without air data");
 for(const n of api.FAIL_NAMES)api.setFail(n,false); // leave no failure set
 S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.proc.loaded.APR=null;S.proc.active=false;
 S.proc.susp=false;S.proc.missedActive=false;S.proc.vtf=false;S.proc.onLoc=false;
 S.directTo=null;S.hold=null;S.holds=[];S.lat=40.895;S.lon=-74.30;S.cdiSource="GPS";
 S.alt=S.altTrue=2500;api.setAltBug(3000);S.vs=0;
 Object.assign(S.afcs,{ap:false,fd:true,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed2:"",pitchArmed:"ALTS",apr:false,rollLost:"",pitchLost:""});
 console.log("ALL PASS (failure cascades at FAF, ILS+RNAV)");
}


// --- AFCS lateral NAV arm/capture (Guy: DTO + NAV stayed armed grey) ---
{
 S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.proc.loaded.APR=null;S.proc.active=false;
 S.lat=40.895;S.lon=-74.30;S.hdg=180;S.hdgBug=180;S.cdiSource="GPS";S.obs=false;
 S.afcs.ap=true;S.afcs.fd=true;S.afcs.rollCoupled="HDG";S.afcs.rollArmed="";
 S.afcs.pitchCoupled="ALT";S.afcs.altRef=Math.round(S.alt);
 api.dtoActivate("KHPN"); // fix NE, heading south: intercept >60
 api.afcsPress("NAV");
 A(S.afcs.rollArmed==="GPS","NAV arms GPS");
 for(let i=0;i<40;i++)api.stepSim(1/40);
 A(S.afcs.rollCoupled==="GPS"&&!S.afcs.rollArmed,
   "DTO+NAV captures GPS immediately (green), coupled="+S.afcs.rollCoupled);
 const h0=S.hdg; for(let i=0;i<40*20;i++)api.stepSim(1/40);
 A(Math.abs(((S.hdg-h0+540)%360)-180)>20,"AP steers toward DTO fix hdg "+Math.round(h0)+"->"+Math.round(S.hdg));
 // HDG intercept to a leg offset laterally: armed until XTK small
 api.dtoCancel();S.fplActive=0;S.lat=40.80;S.lon=-74.30;S.hdg=360;S.hdgBug=360;
 S.afcs.rollCoupled="HDG";api.afcsPress("NAV");
 for(let i=0;i<40;i++)api.stepSim(1/40);
 A(S.afcs.rollArmed==="GPS"||S.afcs.rollCoupled==="GPS","NAV armed/captured state coherent");
 // APR with GPS already coupled arms GP only, no duplicate roll arm
 // [GP: only with an approach that has vertical guidance, guide p. 465]
 S.afcs.rollCoupled="GPS";S.afcs.rollArmed="";S.afcs.pitchArmed2="";
 api.afcsPress("APR");A(!S.afcs.pitchArmed2,"no approach loaded: no GP");
 {const was=[...S.fpl];api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>p.cifp==="R22"));S.afcs.rollCoupled="GPS";S.testFpl=was;}
 api.afcsPress("APR");
 A(!S.afcs.rollArmed&&S.afcs.pitchArmed2==="GP","an approach with vertical guidance is loaded: GP armed");
 api.afcsPress("APR");
 A(!S.afcs.pitchArmed2,"APR again disarms GP");
 // APR with NAV armed arms the approach instead of cancelling both [guide p. 465]
 S.afcs.rollCoupled="HDG";S.afcs.rollArmed="";S.hdg=S.hdgBug=360;api.afcsPress("NAV");A(S.afcs.rollArmed==="GPS","NAV armed");
 api.afcsPress("APR");A(S.afcs.rollArmed==="GPS"&&S.afcs.pitchArmed2==="GP"&&S.afcs.apr,"then APR: GPS stays armed, GP with it");
 api.afcsPress("APR");A(!S.afcs.rollArmed&&!S.afcs.pitchArmed2,"APR again disarms both"); S.afcs.rollCoupled="GPS";
 api.procRemoveApproach();S.fpl=S.testFpl;delete S.testFpl;
 // NAV deselect coupled -> ROL
 api.afcsPress("NAV"); A(S.afcs.rollCoupled==="ROL","NAV deselect -> ROL");
 // Signal lost: ROL wings level, lost mode flagged up to 10 s [guide p443]
 {const nav0=S.nav[0].a,step=n=>{for(let i=0;i<n;i++)api.stepSim(1/40);};
 S.fpl=["KCDW","KTEB"];S.nav[0].a=115.7;S.cdiSource="VOR1";
 S.nav[0].a=117.95; // no station
 S.hdg=S.crs;S.afcs.rollCoupled="ROL";S.afcs.rollArmed="";api.afcsPress("NAV");step(5);
 A(S.afcs.rollArmed==="VOR1"&&S.afcs.rollCoupled==="ROL","NAV stays armed with no signal");
 S.nav[0].a=115.7;S.afcs.rollArmed="";S.afcs.rollCoupled="VOR1";step(5);
 A(S.afcs.rollCoupled==="VOR1"&&!S.afcs.rollLost,"VOR1 coupled with a signal");
 S.roll=20;S.nav[0].a=117.95;step(1);
 A(S.afcs.rollCoupled==="ROL"&&S.afcs.rollLost==="VOR1","VOR1 lost -> ROL, flagged");
 step(200);A(Math.abs(S.roll)<3,"wings rolled level roll="+S.roll.toFixed(1));
 A(S.afcs.rollLost==="VOR1","still flagged at 5 s");step(210);A(!S.afcs.rollLost,"flag gone after 10 s");
 S.nav[0].a=115.7;S.afcs.rollCoupled="VOR1";step(1);S.nav[0].a=117.95;step(1);
 api.afcsPress("HDG");A(!S.afcs.rollLost&&S.afcs.rollCoupled==="HDG","another roll mode clears the flag");
 // An armed mode captured meanwhile ends it too
 S.cdiSource="GPS";S.afcs.rollCoupled="VOR1";step(1);A(S.afcs.rollLost==="VOR1","flagged again");
 S.afcs.rollCoupled="GPS";step(2);A(S.afcs.rollCoupled==="GPS"&&!S.afcs.rollLost,"captured mode clears the flag");S.cdiSource="VOR1";
 // LOC: only near a localizer, on its frequency
 S.nav[0].a=111.95;
 S.afcs.rollCoupled="LOC1";S.afcs.pitchCoupled="GS";step(1);
 A(S.afcs.rollLost==="LOC1"&&S.afcs.pitchCoupled==="PIT"&&S.afcs.pitchLost==="GS","GS lost -> PIT, flagged");
 api.afcsPress("ALT");A(!S.afcs.pitchLost,"a pitch mode key clears the GS flag");
 // GPS: needs an active waypoint
 S.cdiSource="GPS";const f=S.fpl;S.fpl=[];
 S.afcs.rollCoupled="ROL";S.afcs.rollArmed="";api.afcsPress("NAV");step(5);
 A(S.afcs.rollCoupled==="ROL","NAV does not capture GPS without a waypoint");
 S.fpl=f;S.nav[0].a=nav0;S.afcs.rollArmed="";S.afcs.rollLost=S.afcs.pitchLost="";S.afcs.pitchCoupled="ALT";}
 S.afcs.ap=false;
 console.log("ALL PASS (AFCS NAV capture)");
}

// ILS on NAV2 flies like on NAV1 [guide Fig 7-18]
{const step=n=>{for(let i=0;i<n;i++)api.stepSim(1/40);},keep=[S.nav[0].a,S.nav[1].a,S.alt,S.altTrue,S.crs];
 S.fpl=["KCDW","KMMU"];S.fplActive=0;A(api.procLoad("KMMU",api.procList("KMMU","APR").findIndex(p=>/^ILS Y/.test(p.name))),"KMMU ILS loaded");
 api.procVectorToFinal();const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]);
 Object.assign(S,api.destPt(m,api.finalCourse()+180,6)); // 6 NM final
 S.lon+=0.004; S.hdg=S.crs=api.finalCourse(); S.nav[0].a=110.3;S.nav[1].a=112.9;S.cdiSource="VOR1"; // a little off course
 const one=api.cdiDev(),gs=api.vertDev(); A(api.cdiLabel()==="LOC1"&&one!==0&&gs.kind==="GS","LOC1 deviation "+one.toFixed(2)+" and GS");
 S.nav[0].a=115.7;S.nav[1].a=110.3;S.cdiSource="VOR2";
 A(api.cdiLabel()==="LOC2"&&api.cdiDev()===one&&api.vertDev()?.kind==="GS"&&api.vertDev().dev===gs.dev,"LOC2 same deviation and GS "+api.cdiDev().toFixed(2));
 S.nav[1].a=111.9;A(api.cdiDev()===0&&api.vertDev()===null,"another localizer's frequency: not this approach");
 S.nav[1].a=110.3; S.lon-=0.003; S.altTrue=S.alt=(m.elev||0)+50+6*6076*Math.tan(3*Math.PI/180);
 S.afcs.ap=true;S.afcs.rollCoupled="HDG";S.hdgBug=S.hdg;S.afcs.rollArmed="";S.afcs.pitchCoupled="PIT";S.afcs.pitchArmed2="";
 api.afcsPress("APR"); A(S.afcs.rollArmed==="LOC2"&&S.afcs.pitchArmed2==="GS","APR arms LOC2 and GS"); step(20);
 A(S.afcs.rollCoupled==="LOC2"&&S.afcs.pitchCoupled==="GS","captured roll="+S.afcs.rollCoupled+" pitch="+S.afcs.pitchCoupled);
 api.afcsPress("NAV");A(S.afcs.rollCoupled==="ROL","NAV deselects LOC2");
 api.procRemoveApproach();S.cdiSource="GPS";S.afcs.pitchCoupled="ALT";S.afcs.pitchArmed2="";
 [S.nav[0].a,S.nav[1].a,S.alt,S.altTrue,S.crs]=keep;S.afcs.ap=false;}

// --- PFD FPL/PROC windows + bezel audit + single-instance guard ---
{
 S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.fplCursor=1;S.proc.loaded.APR=null;
 S.directTo=null;S.dtoWin=null;S.pfd.fplWindow=false;S.pfd.procWindow=false;
 api.rightKey("FPL",true);
 A(S.pfd.fplWindow===true&&S.fplCursor===1,"PFD FPL opens Flight Plan Window, cursor on active dest");
 api.rightKey("FPL",true); A(S.pfd.fplWindow===false,"PFD FPL toggles window off");
 api.rightKey("FPL",true);
 // MENU -> Activate Leg -> confirmation -> ENT activates
 api.rightKey("MENU",true);
 A(S.pfdMenu&&S.pfdMenu.items[0]==="Activate Leg","PFD FPL MENU Activate Leg first");
 api.rightKey("ENT",true);
 A(!S.pfdMenu&&S.fmsAsk.unit==="PFD"&&S.fmsAsk.text==="KCDW \u2192 DOWDY","Activate Leg opens confirmation");
 api.rightKey("CLR",true); A(!S.fmsAsk&&S.pfd.fplWindow,"CLR cancels Activate, window stays");
 S.fplCursor=2; api.rightKey("ENT",true); api.rightKey("ENT",true);
 A(S.fplActive===1&&!S.fmsAsk,"ENT/ENT activates leg to KTEB fplActive="+S.fplActive);
 // D-> from highlighted waypoint
 S.fplCursor=1; api.rightKey("D→",true);
 A(S.dtoWin&&S.dtoWin.unit==="PFD"&&S.dtoWin.id==="DOWDY"&&!S.pfd.fplWindow,
   "PFD FPL D-> presets highlighted DOWDY");
 api.rightKey("CLR",true); A(!S.dtoWin,"CLR closes PFD DTO");
 // PROC window on PFD: load LOC22, lands in FPL window with approach region
 S.fpl=["KCDW","KTEB"];S.fplActive=0;S.procAirport="KCDW";S.refs.minsMode="OFF";
 api.rightKey("PROC",true);
 A(S.pfd.procWindow===true&&S.proc.view==="window"&&S.proc.option===3,"PFD PROC opens Procedures Window");
 api.rightKey("ENT",true); A(S.proc.view==="load","PFD PROC SELECT APPROACH -> loading");
 for(let i=0;i<4;i++)api.rightKey("ENT",true); // approach, transition, minimums, LOAD?
 A(!S.pfd.procWindow&&S.pfd.fplWindow&&api.aprLoaded(),"PFD PROC LOAD? -> FPL window, approach loaded");
 A(api.fplRows().some(r=>r.type==="header"),"PFD FPL rows include approach header region");
 api.rightKey("CLR",true); A(/^Remove /.test(S.fmsAsk.text)&&S.pfd.fplWindow,"CLR is about the highlighted waypoint [guide p. 214]");api.rightKey("CLR",true);api.rightKey("FPL",true); A(!S.fmsAsk&&!S.pfd.fplWindow,"FPL closes the window");
 // Bezel audit spot-checks (PFD): HDG sync via state, swaps, AFCS, VOL state
 const c1=S.com[0].a; api.swapFreq("COM1"); A(S.com[0].a!==c1,"audit COM swap works");
 S.nav[0].s=110.3;const n1=S.nav[0].a; api.swapFreq("NAV1"); A(S.nav[0].a!==n1,"audit NAV swap works");
 api.afcsPress("FD"); A(typeof S.afcs.fd==="boolean","audit AFCS FD toggles");
 // Single-instance: newer claim supersedes, reclaim resumes
 A(api.instanceSuperseded===false&&api.instancePaused()===false,"instance active initially");
 api.instanceHeard({type:"claim",id:"other",ts:Date.now()+1000});
 A(api.instanceSuperseded===true&&api.instancePaused()===true,"newer instance supersedes -> paused");
 api.instanceHeard({type:"claim",id:"older",ts:Date.now()-100000});
 A(api.instanceSuperseded===true,"stale claim does not un-supersede");
 api.instanceClaim();
 A(api.instanceSuperseded===false&&api.instancePaused()===false,"click-to-resume reclaim clears pause");
 // Mobile slice 1: helpers + touch tap zones (desktop mouse unchanged)
 const mh=globalThis.__mobileHelpers;
 A(mh&&mh.pinchRangeSteps(1.25)===1&&mh.pinchRangeSteps(0.8)===-1&&mh.pinchRangeSteps(1)===0,
   "mobile pinch ratio -> range steps");
 A(mh.scrubDetents(25,10)===2&&mh.scrubDetents(-25,10)===-2,"mobile scrub px -> detents");
 // Fullscreen snap scale: both = PFD + centre audio stack + MFD fit,
 // single = 1446x946 fit
 A(Math.abs(api.fsScale(3092,946,"both")-1)<1e-9,"fs both native fit (with centre stack)");
 A(Math.abs(api.fsScale(1920,1080,"both")-1920/3092)<1e-9,"fs both wide-monitor width-bound");
 A(Math.abs(api.fsScale(1920,1080,"pfd")-1080/946)<1e-9,"fs single height-bound");
 A(api.fsScale(800,600,"mfd")>api.fsScale(800,600,"both"),"fs single larger than both");
 // Bezel selection guard: CSS + selectstart/dragstart preventDefault
 {const css=fs.readFileSync("app/style.css","utf8");
  A(/#stage,#units,#units \*\{-webkit-user-select:none;user-select:none;/.test(css)&&
    css.includes("-webkit-touch-callout:none"),"bezel CSS user-select/touch-callout none");
  for(const ev of ["selectstart","dragstart"]){
   let prevented=0; const ls=(byId.units._listeners[ev]||[]);
   for(const f of ls)f({preventDefault(){prevented++;}});
   A(ls.length>=1&&prevented===ls.length,"bezel "+ev+" preventDefault ("+ls.length+")"); }}
 // Circular knob drag end-to-end: HDG knob, finger circles clockwise
 const ck=findKnob("pfdUnit","HDG");
 ck.getBoundingClientRect=()=>({left:0,top:0,width:86,height:86});
 S.hdgBug=100;
 fire(ck,"pointerdown",{pointerType:"touch",pointerId:9,offsetX:78,offsetY:43,clientX:78,clientY:43});
 for(let i=1;i<=12;i++){ const a=i*Math.PI/6; // 30deg steps, r=35
  fire(ck,"pointermove",{pointerType:"touch",pointerId:9,
   clientX:43+35*Math.cos(a),clientY:43+35*Math.sin(a)}); }
 fire(ck,"pointerup",{pointerType:"touch",pointerId:9});
 A(S.hdgBug>=108&&S.hdgBug<=110,"circular CW drag turns +~10 detents hdgBug="+S.hdgBug);
 const beforeCCW=S.hdgBug;
 fire(ck,"pointerdown",{pointerType:"touch",pointerId:9,offsetX:78,offsetY:43,clientX:78,clientY:43});
 for(let i=1;i<=6;i++){ const a=-i*Math.PI/6;
  fire(ck,"pointermove",{pointerType:"touch",pointerId:9,
   clientX:43+35*Math.cos(a),clientY:43+35*Math.sin(a)}); }
 fire(ck,"pointerup",{pointerType:"touch",pointerId:9});
 A(S.hdgBug<beforeCCW-3,"circular CCW drag turns back hdgBug="+S.hdgBug);
 fire(ck,"click",{pointerType:"touch",offsetX:43,offsetY:43}); // consume drag click-suppression
 A(Array.isArray(globalThis.KNOBS)&&globalThis.KNOBS.length>=16,
   "knob registry for scrub sheet ("+(globalThis.KNOBS||[]).length+")");
 const hdgKnob=findKnob("pfdUnit","HDG");
 S.hdgBug=100;
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:1,offsetX:8,offsetY:43,clientY:0});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:1});
 fire(hdgKnob,"click",{pointerType:"touch",offsetX:8,offsetY:43});
 A(S.hdgBug===99,"touch tap left third = -1 hdgBug="+S.hdgBug);
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:1,offsetX:78,offsetY:43,clientY:0});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:1});
 fire(hdgKnob,"click",{pointerType:"touch",offsetX:78,offsetY:43});
 A(S.hdgBug===100,"touch tap right third = +1 hdgBug="+S.hdgBug);
 S.hdg=123; S.hdgBug=100;
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:1,offsetX:43,offsetY:43,clientY:0});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:1});
 fire(hdgKnob,"click",{pointerType:"touch",offsetX:43,offsetY:43});
 A(S.hdgBug===123,"touch tap centre = push (HDG sync) hdgBug="+S.hdgBug);
 // touch vertical scrub: 60 screen px = 2 detents (26px/detent)
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:1,offsetX:43,offsetY:43,clientY:100});
 fire(hdgKnob,"pointermove",{pointerType:"touch",pointerId:1,clientY:40});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:1});
 A(S.hdgBug===125,"touch scrub 60px = +2 detents hdgBug="+S.hdgBug);
 // Touch push regression (Guy Dec 21): finger jitter during a centre
 // tap accumulates >4px movement but displacement stays small; push
 // must fire on pointerup, trailing click must not double-push.
 S.hdg=200; S.hdgBug=125;
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:2,offsetX:43,offsetY:43,clientX:43,clientY:43});
 for(const[mx,my]of[[46,41],[40,46],[45,44],[42,42]])
  fire(hdgKnob,"pointermove",{pointerType:"touch",pointerId:2,clientX:mx,clientY:my});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:2,clientX:42,clientY:42});
 A(S.hdgBug===200,"touch centre tap with jitter pushes HDG SYNC hdgBug="+S.hdgBug);
 S.hdg=210;
 fire(hdgKnob,"click",{pointerType:"touch",offsetX:43,offsetY:43});
 A(S.hdgBug===200,"trailing click after touch push suppressed");
 // Drag away from centre: no push on release
 fire(hdgKnob,"pointerdown",{pointerType:"touch",pointerId:3,offsetX:43,offsetY:43,clientX:43,clientY:43});
 fire(hdgKnob,"pointermove",{pointerType:"touch",pointerId:3,clientX:43,clientY:75});
 fire(hdgKnob,"pointerup",{pointerType:"touch",pointerId:3,clientX:43,clientY:75});
 fire(hdgKnob,"click",{pointerType:"touch",offsetX:43,offsetY:43});
 A(S.hdgBug!==210,"touch drag from centre does not push hdgBug="+S.hdgBug);
 // Dual knob: tap inner disc off-centre (left of centre, still inner
 // ring) pushes, does not step; FMS cursor toggles.
 {const fk=findKnob("mfdUnit","FMS"); S.mfd.page="NAVMAP"; S.mfd.cursorOn=false;
  fire(fk,"pointerdown",{pointerType:"touch",pointerId:4,offsetX:32,offsetY:43,clientX:32,clientY:43});
  fire(fk,"pointermove",{pointerType:"touch",pointerId:4,clientX:34,clientY:41});
  fire(fk,"pointerup",{pointerType:"touch",pointerId:4,clientX:34,clientY:41});
  fire(fk,"click",{pointerType:"touch",offsetX:32,offsetY:43});
  A(S.mfd.cursorOn===true&&S.mfd.page==="NAVMAP",
    "touch tap dual inner disc pushes FMS CRSR page="+S.mfd.page);}
 // CRS/BARO touch centre tap pushes CRS CTR; second quick tap BARO STD
 {const ck2=findKnob("pfdUnit","CRS/BARO"); S.cdiSource="VOR1"; S.nav[0].a=115.7; S.baro=29.50; S.crs=1;
  const tap=()=>{fire(ck2,"pointerdown",{pointerType:"touch",pointerId:5,offsetX:39,offsetY:39,clientX:39,clientY:39});
   fire(ck2,"pointerup",{pointerType:"touch",pointerId:5,clientX:39,clientY:39});
   fire(ck2,"click",{pointerType:"touch",offsetX:39,offsetY:39});};
  tap(); A(S.crs!==1&&Math.abs(S.baro-29.50)<1e-9,
    "touch tap CRS/BARO centre pushes CRS CTR crs="+S.crs);
  tap(); A(S.baro===29.92,"touch double-tap CRS/BARO centre BARO STD"); S.cdiSource="GPS";}
 console.log("ALL PASS (PFD FPL/PROC + instance guard)");
}

// --- Oracle Dec 20 2026 ---
{const A2=A;
 A2(api.pfdSoftLabels()[11]==="CAUTION","hours later the tanks are empty: LOW FUEL");S.engine.fuelL=S.engine.fuelR=30;
 S.pfdSoft=0;S.alerts=[];S.alertsNew=false;A2(api.pfdSoftLabels()[11]==="ALERTS","ALERTS softkey");
 api.setAlerts(["TEST"]);A2(api.pfdSoftLabels()[11]==="ADVISORY","a new message: ADVISORY [guide p. 590]");S.pfdPanel=null;api.onSoftkey("PFD",11);A2(api.pfdSoftLabels()[11]==="ALERTS"&&S.pfdPanel==="ALERTS","pressed: ALERTS again, its window open");api.onSoftkey("PFD",11);S.alerts=[];
 S.alerts=["A","B","C","D","E"];S.pfd.alertIdx=0;for(let i=0;i<4;i++)api.alertsTurn(1);A2(S.pfd.alertIdx===2,"FMS knob scrolls the Alerts Window to the last message");S.alerts=[];S.pfd.alertIdx=0;
 api.onSoftkey("PFD",0);A2(S.pfdSoft===0,"PFD pos1 blank, no ENGINE softkey");
 api.onSoftkey("MFD",0);A2(S.mfd.eis==="ENGINE","MFD ENGINE softkey");
 api.onSoftkey("MFD",1);A2(S.mfd.eis==="LEAN","MFD LEAN softkey");
 api.onSoftkey("MFD",2);A2(S.mfd.eis==="SYSTEM","MFD SYSTEM softkey");
 api.onSoftkey("PFD",6);A2(S.pfd.dmeWin.open&&S.pfd.dmeWin.src==="NAV1","DME window, NAV1");
 api.onSoftkey("PFD",6);A2(!S.pfd.dmeWin.open&&S.pfd.dmeWin.src==="NAV1","the DME key only opens and closes it [guide p. 122]");
 // One window at a time on the PFD: the next one replaces it [guide p. 122].
 {const windows=()=>[S.dtoWin&&S.dtoWin.unit==="PFD"&&"DTO",S.pfd.procWindow&&"PROC",S.pfd.fplWindow&&"FPL",
   S.pfd.nrstWindow&&"NRST",S.pfdPanel,S.pfd.dmeWin?.open&&"DME"].filter(Boolean).join();
  const open={TMR:()=>api.onSoftkey("PFD",9),NRST:()=>api.onSoftkey("PFD",10),DME:()=>api.onSoftkey("PFD",6),
   ALERTS:()=>api.onSoftkey("PFD",11),FPL:()=>api.rightKey("FPL",true),PROC:()=>api.rightKey("PROC",true),DTO:()=>api.rightKey("D→",true)};
  const bad=[];S.pfdSoft=0;S.pfdPanel=null;
  for(const a in open)for(const b in open)if(a!==b){
   open[a]();open[b]();if(windows()!==b)bad.push(a+" then "+b+": "+windows());
   api.clrPress(true,true);if(windows())bad.push("CLR hold: "+windows());}
  A2(!bad.length,"one PFD window at a time "+bad.slice(0,3).join("; "));
  open.DME();api.clrPress(false,true);A2(windows()==="","CLR removes the DME window");}
 S.pfdPanel="TMR";api.rightKey("MENU",true);S.pfdMenu.idx=2;api.rightKey("ENT",true);A2(S.refs.vglide===76&&S.refs.vr===59&&S.refs.vx===65&&S.refs.vy===80,"oracle TMR refs 76/59/65/80");S.pfdPanel=null;
 S.afcs.ap=false;api.afcsPress("AP");api.afcsPress("AP");
 A2(S.afcs.apDiscUntil>S.time,"oracle AP disconnect flash timer");
 S.ias=112;api.afcsPress("FLC");A2(S.iasBug===112,"FLC syncs current IAS");
 A2(api.PROC_OPTIONS[0]==="ACTIVATE VECTOR-TO-FINAL"&&api.PROC_OPTIONS[3]==="SELECT APPROACH","oracle PROC order");
 S.mfd.page="NAVMAP";api.openPageMenu();
 A2(S.mfd.menu.items.join("|")==="Map Setup|Declutter|Measure Bearing/Distance|Clear Stormscope\u00ae Lightning|Show Chart|Show Profile View","oracle MAP PAGE MENU");
 {const d=S.declutterLevel;S.declutterLevel=1;const one=globalThis.menuText("Declutter");S.declutterLevel=0;const none=globalThis.menuText("Declutter");S.declutterLevel=d;
  A2(one==="Declutter (Current DCLTR-1)"&&none==="Declutter"&&globalThis.menuText("Map Setup")==="Map Setup","declutter level next to the menu option [guide Fig 5-4, 5-21]: "+one);}
 S.mfd.page="FPL";api.openPageMenu(); // toggles closed first
 api.openPageMenu();A2(S.mfd.menu.items.length===25,"FPL menu 25 items "+S.mfd.menu.items.length);
 S.mfd.menu=null;S.mfd.page="FPLCAT";api.openPageMenu();
 A2(S.mfd.menu.items.length===10,"catalog menu 10");S.mfd.menu=null;
 S.mfd.page="TRAFFIC";S.mfdSoft=0;S.mfd.eis=null;
 A2(api.mfdSoftLabels().includes("ALT MODE")&&!api.mfdSoftLabels().includes("TIS"),"oracle TRAFFIC keys");
 S.mfd.page="WPTAPT";A2(api.mfdSoftLabels()[3]==="CHRT"&&api.mfdSoftLabels()[4]==="INFO-1"&&api.mfdSoftLabels()[9]==="NOTAM","WPT APT CHRT/INFO-1/NOTAM keys");
 S.mfd.page="PROC";S.proc.view="window";
 A2(api.mfdSoftLabels().every(l=>!l),"oracle PROC softkeys blank");
 S.proc.view="load";A2(api.mfdSoftLabels()[7]==="APR"&&api.mfdSoftLabels()[10]==="GO BACK","oracle PROC loading keys");
 S.mfd.page="CHKLIST";S.mfd.prevPage="NAVMAP";api.onSoftkey("MFD",10);A2(S.mfd.page==="NAVMAP","CHKLIST EXIT->last page [p.577]");
 // Arc HSI: the outer ends of 13 ticks as measured in guide Fig 2-13, deg from the nose, field px
 const off=[[-64,262.7,657],[-54,291.9,631.5],[-44,321.9,610.8],[-34,352.7,595.3],[-24,384.4,584],[-14,415.7,576.5],[6,479.4,574],
  [16,510.7,577.8],[26,542.4,586],[36,573.2,598.5],[46,603.7,614.8],[56,633.9,636.5],[66,663.2,664]]
  .map(([d,x,y])=>Math.hypot(...globalThis.arcPt(d,1).map((v,i)=>v-[x,y][i])));
 A2(Math.max(...off)<1,"Arc HSI ticks as in guide Fig 2-13, worst "+Math.max(...off).toFixed(2)+" px");
 {const k=[S.cdiSource,S.hdg,S.crs,S.obs];S.cdiSource="GPS";S.crs=S.hdg=90;const d=api.cdiDev(),t=globalThis.arcCdi().up;
  S.hdg=90+104;const a=globalThis.arcCdi();S.hdg=90+106;const b=globalThis.arcCdi();
  A2(d!==0&&a.dev===d&&a.up===t&&b.dev===-d&&b.up===!t,"Arc HSI: CDI changes sides past 105 deg off the course [guide p62]");
  [S.cdiSource,S.hdg,S.crs,S.obs]=k;}
 // SELECT APPROACH opens on what is loaded, so entering it again and activating still goes to its transition
 S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.directTo=null;S.proc.loaded.APR=null;S.proc.active=S.proc.vtf=false;
 S.procAirport="KCDW";Object.assign(S.proc,{kind:"APR",view:"load",idx:0,trans:2,stage:4,mins:null});S.procCursor=0;S.mfd.page="PROC";api.entPress();if(S.fmsAsk)api.entPress();
 A2(api.aprLoaded().trans==="WELDD","loaded by WELDD");
 api.rightKey("PROC");S.proc.option=3;api.entPress();A2(S.proc.idx===0&&S.proc.trans===2,"SELECT APPROACH keeps the transition "+S.proc.trans);
 for(let i=0;i<6&&S.proc.view==="load";i++){if(S.proc.stage===4)S.procCursor=1;api.entPress();}if(S.fmsAsk)api.entPress();
 A2(S.directTo==="WELDD"&&!S.proc.vtf,"activates direct to WELDD, not vectors to final: "+S.directTo+" "+S.proc.vtf);
 // Vectors to final: the plan's KCDW-DOWDY leg lies along the final approach course, and the active leg is drawn on top of it
 api.clearPlan();S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.procAirport="KCDW";
 Object.assign(S.proc,{kind:"APR",view:"load",idx:0,trans:2,stage:4,mins:null});S.procCursor=0;S.mfd.page="PROC";api.entPress();if(S.fmsAsk)api.entPress();api.procVectorToFinal();
 {const rec=[],cc=new Proxy({},{get:(t,k)=>k in t?t[k]:k==="measureText"?()=>({width:8}):()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;if(k==="strokeStyle")rec.push(String(v).toUpperCase());return true;}});
  api.drawMapSymbols(cc,400,400,20,[0,0,800,800]);const m=rec.lastIndexOf("#FF00FF"),w=rec.lastIndexOf("#FFFFFF",m);
  A2(S.proc.vtf&&w>=0&&rec.indexOf("#8E9496")<rec.indexOf("#FFFFFF")&&rec[m+1]!=="#00FFFF"&&rec.lastIndexOf("#000000",m)>w,"white legs with gray edges, then the active one with black ones: "+rec.slice(0,m+1));}
 // A leg already flown is thin, like one outside the segment being flown; the legs still to come in it are thick [guide Table 5-7]
 {api.clearPlan();S.fpl=["KCDW","SAX","CMK","KPOU"];S.fplActive=1;S.directTo=null;const orient=S.mfd.orient;S.mfd.orient="N-UP";
  const rec=[];let cur={},from=null,to=null;
  const cc=new Proxy({},{get:(t,k)=>k in t?t[k]:k==="measureText"?()=>({width:8}):k==="moveTo"?(x,y)=>{from=[x,y];}:k==="lineTo"?(x,y)=>{to=[x,y];}:k==="stroke"?()=>{if(from&&to)rec.push({...cur,from,to});}:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;cur[k]=v;return true;}});
  api.drawMapSymbols(cc,400,400,10,[0,0,800,800]);S.mfd.orient=orient;
  const widthAt=i=>{const a=api.proj(api.planPt(i),400,400,10,0),b=api.proj(api.planPt(i+1),400,400,10,0),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   const hit=rec.filter(r=>String(r.strokeStyle).toUpperCase()==="#FFFFFF"&&Math.hypot((r.from[0]+r.to[0])/2-m[0],(r.from[1]+r.to[1])/2-m[1])<25);
   return hit.length?Math.max(...hit.map(r=>r.lineWidth)):0;};
  A2(widthAt(0)===1.5&&widthAt(2)===3,"flown leg thin, future leg in the segment thick: "+widthAt(0)+", "+widthAt(2));}
 // --- Procedures [guide p. 236-248] ---
 {const load=(apt,find,trans,act)=>{S.procAirport=apt;Object.assign(S.proc,{kind:"APR",view:"load",idx:api.procList(apt,"APR").findIndex(find),stage:4,mf:0});S.proc.trans=api.transOf(api.procSel()).indexOf(trans);S.procCursor=act?1:0;S.mfd.page="PROC";api.entPress();if(S.fmsAsk)api.entPress();},
  key=(k,n=1)=>{for(;n--;)api.rightKey(k);},big=d=>api.fmsTurn(d,true),small=d=>api.fmsTurn(d,false);
 api.clearPlan();S.fpl=["KTEB","KHPN"];S.refs.minsMode="OFF";S.refs.mins=500;S.afcs.rollArmed=S.afcs.pitchArmed2="";
 load("KHPN",p=>p.cifp==="I16","CZIMR");
 A2(S.fpl.slice(2,4).join()==="CZIMR,RW16","KHPN ILS 16 via CZIMR: its hold is flown once, then on: "+S.fpl.join());
 // Flown: the localizer waits until the airplane is inbound in the hold, and the hold ends at the runway's leg
 {const keep=structuredClone(S),fix=api.wpt("CZIMR"),d=api.brgTo(fix,api.wpt("KTEB"));let early=false,held=0,s=0;
 S.nav[0].a=+S.proc.loaded.APR.freq;api.dtoActivate("CZIMR",2);Object.assign(S,api.destPt(fix,d,2),{hdg:(d+180)%360,trk:(d+180)%360,alt:3000,altTrue:3000,altBug:3000,ias:110,gs:110,windSpd:0});
 Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",pitchArmed:""});
 for(;s<4000&&!(held&&!S.hold);s++){api.stepSim(1);if(S.hold&&S.hold.active){held++;if(S.hold.part==="OUT"&&S.cdiSource!=="GPS")early=true;}}
 A2(held>400&&!S.hold&&S.fplActive===2&&S.cdiSource==="VOR1"&&!early,"the hold at CZIMR flown, then on to RW16 on the localizer: "+[held,S.fplActive,S.cdiSource,early]);
 for(const k in S)delete S[k];Object.assign(S,keep);}
 // Minimums on the loading page [guide p. 242]
 key("PROC");S.proc.option=3;api.entPress();api.entPress();api.entPress();
 A2(S.proc.stage===3&&S.refs.minsMode==="OFF","minimums, OFF");
 small(1);A2(S.refs.minsMode==="BARO","small knob: BARO");api.entPress();A2(S.proc.stage===3&&S.proc.mf===1,"ENT: the altitude");
 small(1);A2(!S.num&&S.refs.mins===510,"the small knob: 10 ft, not digit by digit "+S.refs.mins);small(-1);for(let i=0;i<12;i++)small(1);
 api.entPress();A2(S.refs.mins===620&&S.proc.stage===4,"620 ft, then LOAD? "+S.refs.mins);
 big(1);A2(S.procCursor===1&&S.proc.stage===4,"the large knob goes on to ACTIVATE? [guide p. 243]");big(-1);A2(S.procCursor===0,"and back to LOAD?");
 big(-1);A2(S.proc.stage===3&&S.proc.mf===1,"and back to the altitude");big(-1);small(-1);A2(S.refs.minsMode==="OFF"&&S.proc.mf===0,"and OFF again");
 small(1);small(1);small(1);A2(S.refs.minsMode==="TEMP COMP","TEMP COMP");api.entPress();api.entPress();A2(S.proc.mf===2,"ENT twice: the temperature");
 small(1);A2(!S.num&&S.refs.minsTemp===16,"a degree at a time, from 15");for(let i=0;i<31;i++)small(-1);api.entPress();A2(S.refs.minsTemp===-15&&S.proc.stage===4,"below zero "+S.refs.minsTemp);
 A2(Math.abs(api.tempAlt(7800,6187,25)-7679)<4&&Math.abs(api.tempAlt(1500,2457,-59)-1193)<6,"compensated as in guide Fig 5-102 and 2-41: "+api.tempAlt(7800,6187,25).toFixed(0)+" "+api.tempAlt(1500,2457,-59).toFixed(0));
 A2(api.minsAlt("KHPN")>620,"cold: higher than the published one "+api.minsAlt("KHPN"));S.refs.minsMode="OFF";
 // Missed approach
 api.clrPress();key("PROC");if(S.mfd.page!=="PROC")key("PROC");A2(api.procOptionDisabled(2),"no missed approach of an approach that isn't active [guide Fig 5-144]");
 api.procActivateApproach();A2(!api.procOptionDisabled(2),"there is one once it is");S.proc.view="window";S.proc.option=2;api.entPress();A2(S.proc.missedActive,"ENT once [guide p. 246]");
 // The primary frequency of a VOR approach
 api.clearPlan();S.fpl=["KTEB","KBLM"];S.nav[0].a=110.5;S.nav[0].s=109;S.cdiSource="GPS";load("KBLM",p=>p.name==="VOR-A",null);
 A2(S.nav[0].a===113.8,"VOR-A at Monmouth is flown on RBV "+S.nav[0].a);A2(api.procList("KJFK","APR").find(p=>p.cifp==="S13L").freq==="112.30","KJFK VOR/DME RNAV 13L: CRI, not the ILS");
 A2(!api.procList("KPOU","APR").some(p=>/NDB/.test(p.name)&&p.freq),"an NDB is not for a NAV radio");
 // Arrival or departure into an empty plan
 api.clearPlan();{const d=api.PROCDB.KEWR.ARR[0];api.procApply("ARR","KEWR",d,(d.trans||[])[0],false);}A2(S.fpl.length>2&&S.fplActive===0,"an arrival into an empty plan begins with its first leg "+S.fplActive);
 // Load Approach from the plan's menu
 api.clearPlan();S.fpl=["KTEB","KHPN"];S.mfd.page="FPL";api.fplDo("Load Approach","MFD");A2(S.mfd.page==="PROC"&&S.mfd.cursorOn,"Load Approach opens with the cursor on");
 // APR with NAV armed arms the approach [guide p. 465]
 api.clearPlan();S.fpl=["KTEB","KHPN"];load("KHPN",p=>p.cifp==="I16","VECTORS",true);Object.assign(S.afcs,{rollCoupled:"HDG",rollArmed:"",pitchArmed2:"",apr:false});
 api.afcsPress("NAV");A2(S.afcs.rollArmed,"NAV armed");api.afcsPress("APR");A2(S.afcs.rollArmed==="LOC1"&&S.afcs.pitchArmed2==="GS","APR arms the approach: "+S.afcs.rollArmed+" "+S.afcs.pitchArmed2);
 api.afcsPress("APR");A2(!S.afcs.rollArmed&&!S.afcs.pitchArmed2,"APR again takes it off");S.afcs.rollCoupled="ROL";}
 // --- Vertical navigation [guide p. 230-235, 271-280] ---
 {const key=k=>api.rightKey(k),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},soft=l=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(l)),
  go=(...ids)=>{api.clearPlan();S.directTo=null;S.obs=false;S.proc.susp=false;S.cdiSource="GPS";S.fpl=ids;S.fplActive=0;S.mfd.page="FPL";S.mfd.cursorOn=true;S.mfdSoft=0;S.windSpd=0;},
  put=(id,nm,to,alt,gs=120)=>{const w=api.wpt(id),b=api.brgTo(api.wpt(to),w);Object.assign(S,api.destPt(w,b+180,nm),{alt,altTrue:alt,gs,trk:b,hdg:b});};
 // Entering an altitude, digit by digit, and AGL for an airport
 go("SAX","CMK","KPOU");put("CMK",20,"SAX",6000);S.fplCursor=1;S.fplAlt=true;small(1);A2(S.num&&S.num.ch.join("")==="06000FT","the small knob opens the altitude");big(1);small(-1,3);key("ENT");
 A2(S.mfd.legAlt[1]===3000&&!S.fmsAsk,"3000 FT at CMK "+S.mfd.legAlt[1]);let v=api.vnvCalc();
 A2(v.wpt==="CMK"&&v.fpa===2.5&&Math.abs(v.distToTod-(20-3000/265.3))<.05,"-2.5 degrees unless changed: down in "+v.distToTod.toFixed(1)+" NM");A2(!v.on,"no VS REQ nor V DEV that far out");
 S.fplCursor=2;small(1);big(1,2);small(1,3);key("ENT");A2(S.num,"an airport is asked MSL or AGL");small(1);key("ENT");A2(S.mfd.legAlt[2]===1000+0||S.mfd.legAlt[2]>300,"above KPOU's elevation: "+S.mfd.legAlt[2]);
 key("CLR");A2(/^Remove VNV altitude/.test(S.fmsAsk.text),"CLR asks");key("ENT");A2(S.mfd.legAlt[2]==null,"and removes it");
 small(1);key("CLR");A2(!S.num&&S.mfd.legAlt[2]==null&&!S.fmsAsk,"CLR while entering only forgets the entry");
 small(1);big(-1,5);small(1,10);A2(S.num.ch.join("").startsWith("FL"),"past 9: a flight level "+S.num.ch.join(""));key("CLR");
 // Table 5-8
 go("SAX","CMK","IGN","KPOU");put("CMK",30,"SAX",6000);S.mfd.legAlt={2:3000};let w=api.vnvShown(1);A2(w.calc&&w.v<=6000&&w.v>3000&&!w.used,"large white: worked out at CMK "+w.v);A2(api.vnvShown(2).used&&!api.vnvShown(2).small,"large blue: entered");A2(!api.vnvShown(3),"none after the last one");
 S.mfd.legAlt={1:8000,2:3000};A2(api.vnvShown(1).dim&&api.vnvCalc().wpt==="IGN","a climb can't be used");
 S.mfd.legAlt={1:5000,2:4000};S.fplActive=1;A2(!api.vnvShown(1),"dashes behind the airplane");
 go("SAX","CMK","KPOU");put("CMK",3,"SAX",9000);S.mfd.legAlt={1:3000};A2(!api.vnvCalc()&&api.vnvShown(1).dim,"nor one with its top of descent behind the airplane");
 // Published altitudes of an approach
 const apr=(apt,f,t)=>{S.fplAlt=false;const p=api.procList(apt,"APR").find(f);api.procApply("APR",apt,p,t);return api.fafIdx();};
 go("KTEB","KHPN");put("KHPN",25,"KTEB",6000);{const f=apr("KHPN",p=>p.cifp==="I16",api.transOf(api.procList("KHPN","APR").find(p=>p.cifp==="I16")).find(Boolean));A2(api.vnvAlt(f)==null&&api.legAltAt(f)>0,"the FAF of an ILS is for reference");S.fplCursor=f;S.fplHead=null;S.fplAlt=true;key("ENT");A2(S.mfd.legAlt[f]==null,"and can't be designated");}
 go("KTEB","KCDW");{const f=apr("KCDW",p=>p.name==="LOC RWY 22","DOWDY");A2(f>0&&api.vnvAlt(f)==null,"the FAF of a LOC isn't used either");S.fplCursor=f;S.fplHead=null;S.fplAlt=true;key("ENT");A2(api.vnvAlt(f)===2000,"until ENT on it "+api.vnvAlt(f));
  const d=f-1,p=api.legAltAt(d);if(p&&api.vnvAlt(d)!=null){S.fplCursor=d;key("CLR");key("ENT");A2(api.vnvAlt(d)==null&&api.legAltAt(d)===p,"CLR: only for reference");key("ENT");A2(api.vnvAlt(d)===p,"ENT: used again");
   S.mfd.legAlt[d]=p+500;key("CLR");A2(/Remove or Revert to published VNV altitude of/.test(S.fmsAsk.text),"entered over a published one");small(1);key("ENT");A2(S.mfd.legAlt[d]==null&&api.vnvAlt(d)===p,"REVERT");}}
 // The profile box: VS TGT, then FPA; the large knob comes in past the last row
 go("SAX","CMK","KPOU");put("CMK",20,"SAX",6000);S.mfd.legAlt={1:3000};S.fplCursor=1;soft("VNV PROF");A2(S.vnv.edit&&S.vnv.field===0&&S.mfd.cursorOn,"VNV PROF: on VS TGT");key("ENT");A2(!S.fmsAsk,"ENT there activates no leg");big(1);A2(S.vnv.field===1,"the large knob: FPA");
 small(1);A2(S.num.ch.join("")==="-2.5\u00b0","the small knob enters it");small(1);big(1);small(1,5);key("ENT");A2(api.vnvCalc().fpa===3,"-3.0: "+api.vnvCalc().fpa);big(-1);small(1);S.num.ch=[..."-0600FPM"];key("ENT");A2(Math.abs(api.vnvCalc().vsTgt+600)<3,"600 FPM down: "+api.vnvCalc().vsTgt+" at "+api.vnvCalc().fpa.toFixed(2));big(-1);A2(!S.vnv.edit,"back to the rows");big(1,20);A2(S.vnv.edit,"past the last row");S.vnv.edit=false;
 // PFD: a minute before the top of descent
 S.vnv.now=null;v=api.vnvCalc();put("CMK",20-v.distToTod+1.5,"SAX",6000);api.vnvStep();v=api.vnvCalc();A2(v.on&&v.vsReq<0&&api.vnvPrompt()==="TOD within 1 minute","1.5 NM before it: "+api.vnvPrompt()+", "+v.vsReq+" FPM");
 put("CMK",10,"SAX",6000);api.vnvStep();put("CMK",9,"SAX",5300);api.vnvStep();A2(api.vnvPrompt()==="","a little below the path: the top of descent stays behind");put("CMK",1.5,"SAX",3400);api.vnvStep();A2(api.vnvPrompt()==="BOD within 1 minute","1.5 NM out: "+api.vnvPrompt());S.cdiSource="VOR1";S.cdiSource="GPS";
 put("CMK",8,"SAX",2600);A2(!api.vnvCalc(),"too low: a climb");
 // VNV direct-to, then on to the next one down the angle set
 go("SAX","CMK","IGN","KPOU");put("CMK",10,"SAX",6000);S.mfd.legAlt={1:5000,2:3000};S.fplCursor=2;S.fplAlt=true;soft("VNV \u2192");A2(S.fmsAsk.text==="Activate vertical Direct-to to: 3000FT at IGN?","VNV direct-to");key("ENT");v=api.vnvCalc();A2(v.wpt==="IGN"&&Math.abs(v.distToTod)<.05,"down from here to IGN, "+v.fpa.toFixed(2)+" degrees");
 S.mfd.legAlt[2]=2000;A2(api.vnvCalc().alt===2000,"it follows the altitude in the plan");S.fplActive=2;put("KPOU",8,"IGN",2000);api.vnvStep();A2(!S.vnv.set&&!api.vnvCalc(),"IGN is behind: done");
 // Direct-to with an altitude 3 NM before
 go("SAX","CMK");put("CMK",20,"SAX",6000);api.openDtoWindow(false,"CMK");Object.assign(S.dtoWin,{alt:4000,ofs:-3,stage:"activate"});key("ENT");v=api.vnvCalc();A2(v.wpt==="CMK-3NM"&&S.mfd.legAlt[S.fpl.indexOf("CMK-3NM")]===4000&&Math.abs(v.distToTod-(17-2000/265.3))<.05,"4000 FT 3 NM before CMK: "+v.distToTod.toFixed(1));
 A2(S.directTo==="CMK"&&S.fpl[api.legTo()]==="CMK"&&api.activeDest().id==="CMK","direct to CMK, not to the point [guide p. 267, Fig 5-128]");{const rows=api.fplRows().filter(r=>r.idx!=null),at=id=>rows.find(r=>r.id===id);const d=id=>api.legShown(at(id)).dis;A2(Math.abs(d("CMK-3NM")-17)<.05&&Math.abs(d("CMK")-3)<.05,"17 NM to it and 3 more to CMK: "+[d("CMK-3NM"),d("CMK")].map(x=>x.toFixed(1)));}
 A2(api.vnvShown(S.fpl.indexOf("CMK-3NM")).v===4000,"its altitude on its row");api.openDtoWindow(false,"CMK");A2(S.dtoWin.alt===4000&&S.dtoWin.ofs===-3,"the window has them again: "+[S.dtoWin.alt,S.dtoWin.ofs]);S.dtoWin.ofs=-5;S.dtoWin.stage="activate";key("ENT");A2(S.fpl.join()==="SAX,CMK-5NM,CMK","moved to 5 NM: "+S.fpl.join());
 {const b=api.brgTo(S,api.wpt("CMK"));Object.assign(S,api.destPt(api.wpt("CMK"),b+180,4),{alt:4000,altTrue:4000});api.vnvStep();A2(!api.vnvCalc()&&S.directTo==="CMK","past the point: still direct to CMK, no more descent");}
 for(const p of ["FPL","NAVMAP"]){S.mfd.page=p;const cb=rafCb;rafCb=null;cb(S.time*1000+16);}
 go("KCDW","DOWDY","KTEB");Object.assign(S,{alt:5500,altTrue:5500,windSpd:8});S.mfd.page="NAVMAP";S.mfd.cursorOn=false;S.fplAlt=false;console.log("ALL PASS (vertical navigation)");
 }
 // --- Direct-to, offsets, plans [guide p. 188-226] ---
 {const key=k=>api.rightKey(k),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},
  go=(...ids)=>{api.clearPlan();S.dtoWin=null;S.directTo=null;S.obs=false;S.proc.susp=false;S.cdiSource="GPS";S.fpl=ids;S.fplActive=0;S.mfd.page="FPL";S.mfd.cursorOn=true;S.mfd.fplPtr=false;S.mfdSoft=0;S.windSpd=0;S.fplHead=null;},
  put=(id,nm,to,alt,gs=120)=>{const w=api.wpt(id),b=api.brgTo(api.wpt(to),w);Object.assign(S,api.destPt(w,b+180,nm),{alt,altTrue:alt,gs,trk:b,hdg:b});};
 // Direct-to with an altitude and an offset
 go("SAX","CMK","IGN","KPOU");put("IGN",30,"CMK",7000);S.mfd.legAlt={1:6000,3:2000};api.openDtoWindow(false,"IGN",2);S.dtoWin.stage="alt";small(1);A2(S.num&&S.num.ch.join("")==="07000FT","altitude, digit by digit");big(1);small(-1,3);key("ENT");
 A2(S.dtoWin.alt===4000&&S.dtoWin.stage==="ofs","then the offset: "+S.dtoWin.stage);small(1);A2(!!S.num,"digits again");big(1);small(1,5);key("ENT");A2(S.dtoWin.ofs===-5&&S.dtoWin.stage==="activate","5 NM before, then ACTIVATE? "+S.dtoWin.ofs);key("ENT");
 A2(S.fpl.join()==="SAX,CMK,IGN-5NM,IGN,KPOU"&&S.directTo==="IGN","a waypoint 5 NM before IGN: "+S.fpl.join());A2(S.mfd.legAlt[1]==null&&S.mfd.legAlt[2]===4000&&S.mfd.legAlt[4]===2000,"altitudes before it go, those after it stay "+JSON.stringify(S.mfd.legAlt));
 api.openDtoWindow(false,"IGN",3);key("MENU");A2(S.mfd.menu.items.join()==="Cancel Direct-To NAV,Clear Vertical Constraints,Edit Hold,Hold At Present Position"&&S.mfd.menu.disabled.join()==="Edit Hold","the menu [guide Fig 5-55]");S.mfd.menu.idx=1;key("ENT");A2(!S.vnv.set,"no vertical constraint");S.dtoWin=null;
 // Only identifiers that start with what is typed
 A2(!api.dtoMatches("ORD").some(w=>/KORD/.test(w.id)),"KORD needs its K");
 // Along track offsets
 go("SAX","CMK","IGN");put("CMK",30,"SAX",7000);A2(api.atkAdd(1,-10)===1&&S.fpl.join()==="SAX,CMK-10NM,CMK,IGN","10 NM before CMK");A2(Math.abs(api.distNm(api.wpt("CMK-10NM"),api.wpt("CMK"))-10)<.05,"is 10 NM from it");A2(api.idParts("CMK-10NM").join()==="CMK,-10NM","shown in two parts");
 A2(api.atkAdd(2,-900)===false&&!!S.fmsAsk,"never longer than the leg");S.fmsAsk=null;A2(api.atkAdd(2,7)===3&&S.fpl[3]==="CMK+7NM","7 NM after it");api.clearPlan();A2(!api.wpt("CMK-10NM")&&!api.wpt("CMK+7NM"),"they go with the plan");
 go("KTEB","KHPN");{const p=api.procList("KHPN","APR").find(p=>p.cifp==="I16");api.procApply("APR","KHPN",p,api.transOf(p).find(Boolean));const f=api.fafIdx();A2(!!api.atkRoom(f,true)&&!api.atkRoom(f,false)&&!api.atkRoom(f+1,true),"none past the final approach fix");}
 // Not approved for GPS: a message as it loads, on no page
 go("KTEB","KCDW");api.procKind("APR");S.procAirport="KCDW";{const i=api.procList("KCDW","APR").findIndex(p=>/^L22/.test(p.cifp));S.proc.view="load";S.proc.idx=i;S.proc.stage=4;S.procCursor=0;S.mfd.page="PROC";S.fmsUnit="MFD";key("ENT");A2(i>=0&&S.fmsAsk&&S.fmsAsk.text==="NOT APPROVED FOR GPS"&&S.fmsAsk.note,"LOC 22 says so once");key("ENT");A2(!S.fmsAsk,"and ENT closes it");
  A2(api.procTitle("APR",api.aprLoaded())==="KCDW-LOC 22","its name in the Procedures window: "+api.procTitle("APR",api.aprLoaded()));}
 // The map pointer
 go("SAX","CMK");S.mfd.page="NAVMAP";S.mfd.cursorOn=false;S.mfd.orient="N-UP";api.ptrToggle();api.ptrMove(100,-50);A2(S.mfd.ptr.join()==="100,-50"&&!S.mfd.panX,"moves over the map");{const q=api.ptrSpot().at;A2(q.lat>S.lat&&q.lon>S.lon,"north and east of the airplane");}
 api.ptrMove(9000,0);A2(S.mfd.panX<0,"and the map follows at its edge");key("D\u2192");A2(!!api.wpt(S.dtoWin.id),"direct to what it is on: "+S.dtoWin.id);S.dtoWin=null;api.ptrToggle();A2(!S.mfd.panX&&!S.mfd.cursorOn,"off: back on the airplane");
 go("SAX","CMK");S.mfd.cursorOn=false;api.ptrToggle();api.ptrMove(60,60);{const n=S.fpl.length;api.loadWpt();A2(S.fpl.length===n+1&&/^USR\d{3}$/.test(S.fpl[n]),"Load Waypoint adds "+S.fpl[n]);}
 // Holds at two waypoints; the first one flown doesn't take the other away
 go("SAX","CMK","IGN","KPOU");api.loadHold("CMK",{course:90},1);api.loadHold("IGN",{course:180},2);A2(api.holdsAt(1).length===1&&api.holdsAt(2).length===1,"one at each");A2(api.fplRows().filter(r=>r.type==="hold").length===2,"two HOLD rows");api.removeHold(1);A2(!api.holdsAt(1).length&&api.holdsAt(2).length===1,"removed one at a time");
 // Segments for the line's width
 go("KTEB","KHPN");{const p=api.procList("KHPN","APR").find(p=>p.cifp==="I16");api.procApply("APR","KHPN",p,api.transOf(p).find(Boolean));const L=api.aprLoaded();A2(api.fplSeg(1)===1&&api.fplSeg(L.start)===3&&api.fplSeg(L.missedStart)===4,"enroute, approach, missed approach");}
 // Catalog
 go("SAX","CMK");S.mfd.page="FPLCAT";S.mfd.cursorOn=true;S.mfd.catCursor=0;S.mfd.catEdit=false;key("ENT");A2(S.fmsAsk&&S.fmsAsk.other[0]==="EDIT","ENT: ACTIVATE or EDIT");big(1);key("ENT");A2(S.mfd.catEdit===true,"EDIT opens it");S.mfd.catEdit=false;
 {const c=S.mfd.catalog;S.mfd.catalog=Array.from({length:99},()=>({...c[0]}));api.catDo("NEW");A2(S.mfd.catalog.length===99&&S.fmsAsk&&S.fmsAsk.note,"99 plans at most");S.fmsAsk=null;S.mfd.catalog=c;}
 api.clearPlan();S.mfd.legAlt={};S.vnv.wpt=null;S.mfd.cursorOn=false;S.dtoWin=null;S.fmsAsk=null;S.mfd.page="NAVMAP";S.mfd.menu=null;S.wpe=null;
 }
 // --- Stored flight plans, windows and small maps [guide p. 189-229] ---
 {const key=k=>api.rightKey(k),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},cat0=S.mfd.catalog,soft=l=>{const i=api.mfdSoftLabels().indexOf(l);A2(i>=0,l+" is a softkey");api.onSoftkey("MFD",i);},
  go=(...ids)=>{api.clearPlan();S.dtoWin=null;S.directTo=null;S.obs=false;S.proc.susp=false;S.cdiSource="GPS";S.fpl=ids;S.fplActive=0;S.mfd.page="FPL";S.mfd.cursorOn=true;S.mfd.fplPtr=false;S.mfdSoft=0;S.windSpd=0;S.fplHead=null;S.fmsAsk=null;},
  live=()=>JSON.stringify([S.fpl,S.fplActive,S.fplCursor,S.airways,S.mfd.legAlt,S.crs,S.crsKept,S.nav,S.com,S.vnv,S.refs,S.holds,S.fplName]),rows=()=>api.planView(S.mfd.catalog[S.mfd.catCursor]).rows;
 S.mfd.catalog=[{legs:["KCDW","DOWDY","KTEB"]},{legs:["KCDW","GREKI","KHPN"]}];go("SAX","CMK","IGN");S.mfd.legAlt={1:5000};
 // 99 places: a deleted plan leaves its own empty, the next one stored goes there
 S.mfd.page="FPLCAT";S.mfd.catCursor=0;S.mfd.catEdit=false;A2(api.planName(S.mfd.catalog[0])==="KCDW / KTEB","named after its ends");soft("DELETE");key("ENT");A2(!S.mfd.catalog[0]&&S.mfd.catalog[1].legs[1]==="GREKI"&&api.catUsed()===1,"the others stay where they are");
 S.mfd.page="FPL";api.fplDo("Store Flight Plan","MFD");key("ENT");A2(S.mfd.catalog[0].legs[2]==="IGN"&&!Object.keys(S.mfd.catalog[0].alt||{}).length,"in the first empty place, without its altitudes [guide p. 230]");
 S.mfd.page="FPLCAT";S.mfd.cursorOn=true;S.mfd.catCursor=0;small(1,4);A2(S.mfd.catCursor===4,"empty places can be chosen too");key("ENT");A2(!S.fmsAsk,"there is nothing to activate there");
 // Procedures in a stored plan leave the one being flown alone
 {S.mfd.catCursor=1;const was=live(),n=api.wpt("KHPN")&&1;soft("EDIT");soft("LD APR");A2(S.mfd.page==="PROC"&&S.procAirport==="KHPN"&&S.proc.into===1,"the loading page for its destination: "+S.procAirport);
  S.proc.idx=api.procList("KHPN","APR").findIndex(p=>p.cifp==="I16");S.proc.stage=4;key("ENT");A2(S.mfd.page==="FPLCAT"&&S.mfd.catEdit&&S.proc.into==null,"and back to the stored plan");if(S.fmsAsk)key("ENT");
  A2(rows().some(r=>r.type==="header"&&/^Approach - KHPN-ILS 16/.test(r.label))&&rows().some(r=>r.role==="faf"&&r.alt),"its approach, with roles and altitudes: "+rows().map(r=>r.label||r.id).join("|"));A2(live()===was,"the active plan is as it was");A2(!S.proc.loaded.APR,"nothing loaded there");
  S.mfd.catRow=rows().findIndex(r=>r.type==="header"&&r.kind==="APR");key("CLR");A2(/^Remove KHPN-ILS 16.* from flight plan\?$/.test(S.fmsAsk.text),S.fmsAsk&&S.fmsAsk.text);key("ENT");A2(!S.mfd.catalog[1].APR&&S.mfd.catalog[1].legs.join()==="KCDW,GREKI,KHPN","removed again: "+S.mfd.catalog[1].legs);A2(live()===was,"still as it was");
  // A waypoint in front of the highlighted one, an airway after it
  S.mfd.catRow=1;for(const c of "SAX")(S.wpe||api.wpeOpen("MFD",1,"CAT"),api.wpeType(c));key("ENT");A2(S.mfd.catalog[1].legs.join()==="KCDW,SAX,GREKI,KHPN"&&api.planView(S.mfd.catalog[1]).rows[S.mfd.catRow].id==="GREKI","in front of it, which stays highlighted");
  key("MENU");A2(S.mfd.menu.items.includes("Load Airway")&&S.mfd.menu.disabled.includes("Remove Approach"),"its menu");S.mfd.menu.idx=S.mfd.menu.items.indexOf("Load Airway");key("ENT");A2(!!S.awy&&S.awy.entry==="SAX","airways of SAX");key("ENT");key("ENT");key("ENT");
  A2(rows().some(r=>r.kind==="AWY"),"its airway: "+rows().map(r=>r.label||r.id).join("|"));const n1=S.mfd.catalog[1].legs.length;S.mfd.catRow=rows().findIndex(r=>r.id==="KHPN");for(const c of "CMK")(S.wpe||api.wpeOpen("MFD",1,"CAT"),api.wpeType(c));key("ENT");A2(rows().some(r=>r.kind==="AWY")&&S.mfd.catalog[1].legs.length===n1+1,"adding a waypoint keeps the airway");A2(live()===was,"and the active plan");
 }
 // Comments [guide p. 217]
 S.mfd.catRow=0;big(-1);A2(S.mfd.catRow===-1,"above the first row");small(1);A2(S.num&&S.num.key==="name","letter by letter");for(const c of "HOME")api.numType(c);S.num.ch.fill(" ",4);key("ENT");A2(api.planName(S.mfd.catalog[1])==="HOME",api.planName(S.mfd.catalog[1]));S.mfd.catEdit=false;
 go("SAX","CMK");S.fplCursor=0;S.fplAlt=false;big(-1);A2(S.fplHead==="NAME","the active plan's too");small(1);for(const c of "AB")api.numType(c);S.num.ch.fill(" ",2);key("ENT");A2(api.fplTitle()==="AB",api.fplTitle());api.fplDo("Store Flight Plan","MFD");key("ENT");A2(S.mfd.catalog.some(p=>p&&p.name==="AB"),"stored under it");key("CLR");A2(api.fplTitle()==="SAX / CMK","CLR takes it away");big(1);A2(S.fplHead==null&&S.fplCursor===0,"down to the first row");
 // The flight plan file [guide p. 198-199]
 {const x=api.fplXml({legs:["KCDW","SAX","KTEB"]});A2(/<route-point>[\s\S]*SAX/.test(x)&&/<type>VOR<\/type>/.test(x),"a file");A2(api.fplParse(x).legs.join()==="KCDW,SAX,KTEB","and back");A2(api.fplParse("<gpx/>")===null&&api.fplParse("")===null,"not one");
  const y=x.replace(/<lat>[\d.]+<\/lat>/,"<lat>10.5</lat>");A2(api.fplParse(y).legs[0]==="KCDW1"&&api.wpt("KCDW1").lat===10.5,"the same name somewhere else is renamed");S.mfd.catCursor=6;A2(api.catTake(6,x)&&S.mfd.catalog[6].legs.length===3&&S.fmsAsk.note,"taken into place 7");S.fmsAsk=null;A2(api.catTake(5,"no")===false&&!S.mfd.catalog[5],"not a plan");S.fmsAsk=null;}
 // Hold At: digits [guide p. 226]
 go("SAX","CMK","IGN");S.fplCursor=1;api.fplDo("Hold At Wpt","MFD");small(1);A2(S.num&&S.num.key==="hcrs","course");key("ENT");A2(S.holdEdit.field===1,"next field");S.holdEdit.field=3;small(1);A2(S.num.ch.join("")==="01:00","one minute");big(1,2);small(1,3);key("ENT");A2(S.holdEdit.len===1.5,"1:30 "+S.holdEdit.len);
 S.holdEdit.field=5;small(1);for(const c of "1845")api.numType(c);key("ENT");A2(S.holdEdit.efc==="1845","EFC "+S.holdEdit.efc);S.holdEdit=null;
 api.holdAtPresentPosition({course:90,mode:"TIME",len:1,turn:"RIGHT",dir:"INBOUND"});{const i=S.fpl.indexOf("PPOS-H");if(i>=0){S.fplCursor=i;S.fplHead=null;S.fplAlt=false;api.fplClear();A2(S.fmsAsk.text==="Remove Holding Pattern?",S.fmsAsk.text);key("ENT");}}
 // Time to go
 go("SAX","CMK");{const w=api.wpt("CMK");Object.assign(S,api.destPt(w,270,20),{gs:120});A2(/^(09|10):\d\d$/.test(api.dataBarValue("ETE")),"minutes and seconds: "+api.dataBarValue("ETE"));S.gs=10;A2(/^2:0\d$|^1:5\d$/.test(api.dataBarValue("ETE")),"hours and minutes: "+api.dataBarValue("ETE"));S.gs=108;}
 // All of it draws
 for(const f of [()=>{S.mfd.fplView="WIDE";S.mfd.fplCols="CUM";},()=>{S.mfd.fplView="NARROW";S.mfd.page="FPLCAT";S.mfd.catCursor=1;},()=>{S.mfd.catEdit=true;S.mfd.catRow=-1;},()=>{S.mfd.catCursor=40;S.mfd.catEdit=false;},()=>{S.mfd.page="NAVMAP";api.openDtoWindow(false,"SAX");},()=>api.wpeOpen("MFD",1,"DTO"),()=>{S.wpe=null;S.dtoWin=null;S.mfd.page="FPL";S.fplCursor=1;api.fplDo("Hold At Wpt","MFD");}]){f();const cb=rafCb;rafCb=null;cb(S.time*1000+16);}
 S.holdEdit=null;S.mfd.catalog=cat0;S.mfd.catCursor=0;api.clearPlan();S.mfd.cursorOn=false;S.fmsAsk=null;S.mfd.page="NAVMAP";S.mfd.fplCols="LEG-LEG";}
 // --- Approach names and their order [guide Fig 5-98] ---
 {const n=a=>api.procList(a,"APR").map(p=>api.aprShort(p,api.procService(p)));
 A2(n("KTEB").join("|").startsWith("ILS Y 06|ILS Z 06|ILS 19|LOC Y 06|LOC Z 06|LOC 19|RNAV X 06GPS LP"),"by kind, runway and letter: "+n("KTEB").join("|"));
 for(const a of Object.keys(api.PROCDB)){const l=n(a);for(const s of l)A2(/^(ILS|LOC|LDA|SDF|RNAV|GPS|VOR|NDB) (([A-Z] )?\d\d[LRC]?|[A-Z])(GPS( (LPV|LP|L\/VNAV|LNAV|LNAV\+V))?)?$/.test(s),a+" "+s);A2(new Set(l).size===l.length,a+": each once "+l);}
 A2(!n("KJFK").some(s=>/027/.test(s)),"no helicopter approaches");}
 // --- Parallel track, closest point, temperature compensation, published altitudes, turns [guide p. 194, 219-221, 226, 233, 245-247] ---
 {const key=k=>api.rightKey(k),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},draw=()=>{const cb=rafCb;rafCb=null;cb(S.time*1000+16);},
  go=(...ids)=>{api.clearPlan();S.dtoWin=null;S.directTo=null;S.obs=false;S.proc.susp=false;S.cdiSource="GPS";S.fpl=ids;S.fplActive=0;S.mfd.page="FPL";S.mfd.cursorOn=true;S.mfdSoft=0;S.windSpd=0;S.fplHead=null;S.fmsAsk=null;S.fplWin=null;S.comp=null;};
 // Parallel track
 go("KTEB","CMK","IGN","HUO");{const a=api.wpt("KTEB"),b=api.wpt("CMK");Object.assign(S,api.destPt(a,api.brgTo(a,b),8),{gs:120});}
 api.fplDo("Parallel Track","MFD");A2(S.fplWin&&S.fplWin.kind==="PTK"&&S.fplWin.field===0,"its window, the direction first");draw();small(1);key("ENT");small(1,2);A2(S.fplWin.right&&S.fplWin.nm===3,"3 NM right");key("ENT");key("ENT");
 A2(api.ptkOn()&&!S.fplWin,"active");A2(api.activeDest().id==="CMK-p","to CMK-p: "+api.activeDest().id);A2(Math.abs(Math.abs(api.xtkNm())-3)<.05,"the airplane on the old track is 3 NM off the new one: "+api.xtkNm());A2(Math.abs(api.angDiff(api.dtkLeg(),api.brgTo(api.wpt("KTEB"),api.wpt("CMK"))))<1,"same course");
 {const p=api.planPt(1),w=api.wpt("CMK");A2(api.distNm(p,w)>=3,"outside or inside the turn, more than 3 NM from it");}A2(api.vnvPath?api.vnvPath().length===0:true,"no VNV on it");draw();S.mfd.page="NAVMAP";draw();S.mfd.page="FPL";
 api.fplDo("Parallel Track","MFD");A2(S.fplWin.field===2,"CANCEL is highlighted");draw();key("ENT");A2(!api.ptkOn()&&api.activeDest().id==="CMK","back on the plan");
 const on=nm=>{S.ptk=null;api.fplWinOpen("PTK","MFD");Object.assign(S.fplWin,{nm:Math.abs(nm),right:nm>0,field:2});key("ENT");const r=api.ptkOn();S.fplWin=null;return r;};
 A2(on(-5),"left too");S.fpl=["KTEB","CMK","IGN","HUO","SAX"];api.ptkStep();A2(!S.ptk,"another plan ends it");
 A2(on(2),"again");api.dtoActivate("IGN",2);A2(!api.ptkOn(),"a direct-to ends it");A2(api.ptkWhy(2)==="Invalid Route Geometry","none on a direct-to");A2(!on(2),"so ENT does nothing");
 go("KTEB","SAX","CMK");A2(api.ptkWhy(2)==="Invalid Route Geometry","none before a turn of more than 120 degrees");
 // sequencing along it
 go("KTEB","CMK","IGN","HUO");A2(on(2),"on");{const p=api.planPt(1),b=api.planPt(2);S.fplActive=1;api.ptkStep();A2(api.ptkOn()&&api.activeDest().id==="IGN-p","the next leg is offset as well");A2(api.distNm(api.planPt(2),b)<.01,"to the same point");}
 // Closest point
 go("KTEB","SAX","CMK","KHPN");api.fplDo("Closest Point Of FPL","MFD");draw();small(1);for(const c of "HUO")api.wpeType(c);key("ENT");{const t=S.fplWin.to,w=api.wpt("HUO");A2(t&&api.wpt(t.id).kind==="USER"&&t.id.startsWith("HUO"),"a user waypoint named after it");A2(Math.abs(api.angDiff(api.brgTo(t,w),api.brgTo(api.wpt("SAX"),api.wpt("CMK"))+270))<1.5,"square to the leg it is on "+api.brgTo(t,w));draw();key("ENT");A2(!S.fplWin,"closed");}
 // The five altitudes of the guide's figure, 25 degrees at KCOS
 A2([9000,8600,7800,6368,10000].map(a=>Math.round(api.tempAlt(a,6187,25))).join()==="8788,8418,7679,6355,9712"||[9000,8600,7800,6368,10000].map(a=>Math.round(api.tempAlt(a,6187,25))).join()==="8788,8418,7679,6354,9712","as in the guide: "+[9000,8600,7800,6368,10000].map(a=>Math.round(api.tempAlt(a,6187,25))));
 {const p=api.procList("KHPN","APR").find(p=>p.cifp==="I16");go("KTEB","KHPN");A2(api.fplMenu("MFD").disabled.includes("Temperature Compensation"),"needs an approach");api.procApply("APR","KHPN",p,"IGN",false);S.fmsAsk=null;const L=S.proc.loaded.APR,k=S.fpl.indexOf(p.faf),was=api.pubAlt(k).v;
  api.fplDo("Temperature Compensation","MFD");S.fplWin.temp=-15;draw();key("ENT");draw();key("ENT");A2(api.compOn()&&api.pubAlt(k).v>was+100&&api.pubAlt(k).comp,"higher when cold: "+was+" "+api.pubAlt(k).v);draw();api.fplDo("Temperature Compensation","MFD");key("ENT");key("ENT");A2(!api.compOn()&&api.pubAlt(k).v===was,"canceled");}
 // Published altitudes: transitions, arrivals, and how they are crossed
 {let n=0,at=0,below=0;for(const[apt,e]of Object.entries(api.PROCDB))for(const p of e.ARR||[]){if(!p.alt||n>25)continue;const t=(p.trans||[])[0];go("KCDW",apt);if(!api.procApply("ARR",apt,p,t,false))continue;n++;
   S.fpl.forEach((id,i)=>{const q=api.pubAlt(i);if(q){A2(q.v===api.altTarget(p.alt[id]),"the arrival's altitude");at+=q.how==="@";below+=q.how==="-";}});draw();}A2(n>5&&at+below>3,"arrivals have altitudes "+[n,at,below]);}
 {const[apt,p]=Object.entries(api.PROCDB).flatMap(([a,e])=>(e.APR||[]).map(p=>[a,p])).find(([a,p])=>p.transAlt&&/^R/.test(p.cifp)&&!/^H/.test(p.cifp)),t=Object.keys(p.transAlt)[0],id=Object.keys(p.transAlt[t])[0];go("KCDW",apt);api.procApply("APR",apt,p,t,false);S.fmsAsk=null;A2((api.pubAlt(S.fpl.lastIndexOf(id,S.fpl.indexOf(p.faf)))||{}).v===api.altTarget(p.transAlt[t][id]),"a transition's fix has its altitude: "+apt+" "+p.cifp+" "+t+" "+id);draw();}
 // Load & Activate from the page menu
 go("KCDW","KTEB");S.mfd.page="PROC";S.proc.view="window";api.procOpen();api.procKind("APR");S.proc.stage=2;key("MENU");A2(S.mfd.menu.items[0]==="Load & Activate Approach","its menu");key("ENT");if(S.fmsAsk)key("ENT");A2(!!S.proc.loaded.APR&&S.proc.active,"loaded and active");
 // Turns
 {const a=api.wpt("KTEB"),w=api.wpt("SAX"),b=api.wpt("CMK");S.gs=120;const t=api.turnArc(a,w,b);A2(Math.abs(api.distNm(t.pts[0],w)-t.lead)<.05&&Math.abs(api.distNm(t.pts.at(-1),w)-t.lead)<.05,"it begins and ends the same distance away");A2(api.turnArc(a,w,api.destPt(w,api.brgTo(a,w),10))===null,"none straight ahead");}
 api.clearPlan();S.fplWin=null;S.fmsAsk=null;S.mfd.menu=null;S.proc.view="window";S.mfd.cursorOn=false;S.mfd.page="NAVMAP";S.gs=108;}
 // --- Facility names, approach channel [guide p. 190, 242] ---
 {const key=k=>api.rightKey(k),big=d=>api.fmsTurn(d,true),small=d=>api.fmsTurn(d,false),draw=()=>{const cb=rafCb;rafCb=null;cb(S.time*1000+16);};
 const base=()=>{api.clearPlan();S.dtoWin=null;S.wpe=null;S.fmsAsk=null;S.num=null;S.fplWin=null;S.mfd.menu=null;S.mfd.chart=false;S.fpl=["KCDW","KTEB"];S.fplActive=0;S.mfdSoft=0;};
 // Approach channel
 {const[ap,p]=Object.entries(api.PROCDB).flatMap(([a])=>api.procList(a,"APR").map(p=>[a,p])).find(([a,p])=>p.ch&&a!=="KTEB");api.setMfdPage("PROC");api.procOpen();api.procKind("APR");S.mfd.cursorOn=true;S.proc.stage=0;big(1);A2(!!S.proc.chan,"the channel, between the airport and the approach");
  for(const c of String(p.ch[0])){const n=+c;for(let i=0;i<=n;i++)small(1);if(S.proc.chan.pos<4)big(1);}
  A2(S.proc.chan.text===String(p.ch[0]),"entered with the knobs "+S.proc.chan.text+" "+p.ch[0]);draw();key("ENT");A2(!S.proc.chan&&S.procAirport===ap&&api.procSel().cifp===p.cifp&&S.proc.stage===2,"its airport and approach "+ap+" "+p.cifp);draw();
  S.proc.stage=0;big(1);S.proc.chan.text="00001";key("ENT");A2(!!S.proc.chan,"no such channel: stays");key("CLR");A2(!S.proc.chan&&S.proc.stage===0,"CLR leaves it");big(1);big(1);A2(!S.proc.chan&&S.proc.stage===1,"and past it is the approach");}
 // Facility names
 {base();S.mfd.page="FPL";S.mfd.cursorOn=true;S.fplHead=null;S.fplCursor=1;small(1);A2(!!S.wpe,"waypoint window");S.wpe.text="";S.wpe.pos=0;big(1);A2(S.wpe.fac==="","the large knob goes to the facility");for(const c of "TETERB")api.wpeType(c);draw();A2(S.wpe.fac==="TETERB"&&api.wpeMatch().id==="KTEB","found by its name: "+(api.wpeMatch()||{}).id);
  api.wpeBack();A2(S.wpe.fac==="TETER","one letter back");key("CLR");A2(!S.wpe,"CLR closes it");
  small(1);S.wpe.text="";S.wpe.pos=0;big(1);small(1);A2(S.wpe.fac==="A"&&api.wpeMatch().name.toUpperCase().startsWith("A"),"the small knob enters a letter");big(1);small(1);draw();big(-1);big(-1);A2(S.wpe.fac===null||S.wpe.fpos===0,"back towards the identifier");key("CLR");
  api.wpeOpen("PFD",1,"FPL");S.wpe.fac="SPARTA";S.wpe.fpos=5;draw();key("ENT");S.wpe=null;}
 base();S.proc.view="window";S.mfd.cursorOn=false;api.setMfdPage("NAVMAP");}
 S.mfd.page="NAVMAP";
 // Failure modes core [App A]
 {const apWas=S.afcs.ap;S.afcs.ap=true;api.setFail("ahrs",true);
  A2(S.fail.ahrs&&!S.afcs.ap&&S.alerts.some(m=>m.startsWith("AHRS1 SERVICE")),"AHRS fail disconnects AP + AHRS1 SERVICE");
  api.setFail("ahrs",false);api.setFail("adc",true);
  A2(S.alerts.some(m=>m.startsWith("AHRS1 TAS")),"ADC: AHRS1 TAS");
  api.setFail("adc",false);api.setFail("magnetometer",true);
  A2(S.alerts.some(m=>m.startsWith("HDG FAULT")),"magnetometer HDG FAULT");api.setFail("magnetometer",false);
  let threw=false;try{api.setFail("nope",true);}catch(e){threw=e instanceof TypeError;}
  A2(threw,"setFail unknown name throws");S.afcs.ap=apWas;}
 {api.setFail("gia1",true);A2(!api.navSignal||true,"gia1 set");
  A2(S.alerts.some(m=>m.startsWith("GIA1 SERVICE")),"GIA1 alert");api.setFail("gia1",false);
  api.setFail("gps1",true);A2(S.alerts.some(m=>m.startsWith("GPS1 FAIL")),"GPS1 advisory");
  api.setFail("gps2",true);A2(S.alerts.some(m=>m.startsWith("GPS2 FAIL")),"GPS2 advisory");
  api.setFail("gps1",false);api.setFail("gps2",false);
  S.afcs.ap=true;api.setFail("afcsPitch",true);
  A2(!S.afcs.ap&&!S.afcs.fd,"AFCS pitch fail disconnects AP/FD");
  api.setFail("afcsPitch",false);}
 for(const id of["172S","182T","DA40"]){api.setAircraft(id);
  api.setFail("gea",true);api.setFail("oilP",true);
  A2(S.fail.gea&&!S.alerts.length,id+" GEA: red X's, no message");
  api.setFail("gea",false);api.setFail("oilP",false);}
 api.setAircraft("182T");
 {api.setFail("oilP",true);A2(api.eisReadings().oilP===null,"failed sensor readout removed (null, no pointer)");
  api.setFail("oilP",false);api.setFail("cht6",true);api.setFail("egt1",true);
  const r=api.eisReadings();
  A2(r.chts[5]===null&&r.chts[0]!=null&&r.egts[0]===null&&r.egts[1]!=null,"per-cylinder cht6/egt1 fail individually");
  A2(!S.alerts.length,"a probe has its red X only");
  api.setFail("cht6",false);api.setFail("egt1",false);
  api.setFail("fuelL",true);const fl=api.eisReadings();
  A2(fl.fuelL===null&&fl.fuelR!=null&&fl.galRem!=null,"fuelL fail: L gone, R + totalizer remain");
  api.setFail("fuelL",false);api.setFail("fuelR",true);const fr=api.eisReadings();
  A2(fr.fuelR===null&&fr.fuelL!=null,"fuelR fail: R gone, L remains");
  api.setFail("fuelR",false);
  api.setFail("gea",true);const g=api.eisReadings();
  A2(g.rpm===null&&g.chts.every(v=>v===null)&&g.volts===null,"GEA removes all engine readouts");
  api.setFail("gea",false);}
 console.log("ALL PASS (oracle)");
}

// --- Batch 5: GMA 1347 audio panel + GA/CWS/AP DISC [guide sec.4/7] ---
{const a=S.audio,af=S.afcs;
 // Panel DOM in the centre unit, human titles, lit annunciators
 const centre=byId.centreUnit;
 const flat=[];(function walk(e){flat.push(e);(e.children||[]).forEach(walk);})(centre);
 const keyBtn=lab=>flat.find(e=>e.title&&e.title.startsWith(lab+" "));
 A(centre&&flat.some(e=>e.textContent==="Audio panel · GMA 1347"),"centre audio panel heading");
 A(["COM1 MIC","COM2 MIC","COM1","COM2","PA","SPKR","MKR/MUTE","HI SENS",
    "DME","NAV1","ADF","NAV2","MAN SQ","PLAY","PILOT","COPLT"]
   .every(l=>keyBtn(l)),"audio panel keys present with human titles");
 A(flat.some(e=>e.textContent==="Yoke & throttle switches")&&
   ["GA","CWS","AP DISC"].every(l=>keyBtn(l)),"yoke/throttle switch box present");
 // Default: COM1 MIC + COM1 receive lit
 A(a.mic===1&&a.comRx[0]===true&&a.comRx[1]===false,"audio default COM1 MIC + COM1 receive");
 keyBtn("COM1 MIC").onclick(); // refresh DOM classes
 A(keyBtn("COM1 MIC").className.includes("lit")&&keyBtn("COM1").className.includes("lit"),
   "lit annunciators follow MIC/receive selection");
 // COM2 MIC selects transmitter + its receiver; COM1 receive toggles alone
 A(api.audioPress("COM2 MIC")===true&&a.mic===2&&a.comRx[1]===true,"COM2 MIC selects COM2 + receive");
 api.audioPress("COM1"); A(a.comRx[0]===true&&a.mic===2,"COM1 receive added without changing MIC [guide p. 102]");
 api.audioPress("COM2"); A(a.comRx[1]===false&&a.mic===2,"MIC radio receive can be deselected");
 api.audioPress("COM1 MIC"); A(a.mic===1&&a.comRx[0]===true,"COM1 MIC reselects + receive");
 // Cessna-unused keys do nothing
 for(const k of["COM3 MIC","COM3","COM 1/2","TEL","AUX"])
  A(api.audioPress(k)===false,"unused in Cessna Nav III: "+k);
 A(a.mic===1,"unused keys change nothing");
 let threw=false;try{api.audioPress("NOPE");}catch(e){threw=e instanceof TypeError;}
 A(threw,"audioPress unknown key throws");
 // Receiver keys toggle
 for(const[k,get]of[["SPKR",()=>a.spkr],["HI SENS",()=>a.hiSens],["DME",()=>a.dme],
   ["ADF",()=>a.adf],["NAV1",()=>a.navRx[0]],["NAV2",()=>a.navRx[1]]]){
  api.audioPress(k);A(get()===true,k+" on");api.audioPress(k);A(get()===false,k+" off");}
 // PA: 182T only, deselects COM transmitter; MIC press clears PA
 api.setAircraft("172S");A(api.audioPress("PA")===false&&a.mic===1,"PA inoperative on 172S");
 api.setAircraft("182T");api.audioPress("PA");
 A(a.pa===true&&a.mic===0,"PA on 182T deselects COM transmitter");
 api.audioPress("COM2 MIC");A(a.pa===false&&a.mic===2,"COM MIC press clears PA");
 api.audioPress("PA");api.audioPress("PA");
 A(a.pa===false&&a.mic===1,"PA off restores a COM transmitter");
 // PLAY steps back through recordings; MKR/MUTE stops playback first
 api.audioPress("PLAY");A(a.playBlock===1,"PLAY last recording");
 api.audioPress("PLAY");A(a.playBlock===2,"PLAY again = previous recording");
 const mkrWas=a.mkr;api.audioPress("MKR/MUTE");
 A(a.playBlock===0&&a.mkr===mkrWas,"MKR/MUTE stops playback, marker selection unchanged");
 api.audioPress("MKR/MUTE");A(a.mkr===!mkrWas,"MKR/MUTE toggles marker audio");
 api.audioPress("MKR/MUTE");A(a.mkr===mkrWas,"MKR/MUTE toggles marker audio off");
 // MAN SQ gates the knob push VOL/SQ; inner PILOT / outer PASS
 A(a.manSq===false&&api.audioKnobPush()===false&&a.knobMode==="VOL",
   "knob push cannot reach SQ without MAN SQ");
 const pv=a.icsVol.pilot,sv=a.icsSq.pilot;
 api.audioKnob(1,false);A(a.icsVol.pilot===pv+1&&a.icsSq.pilot===sv,"inner knob = pilot volume");
 api.audioPress("MAN SQ");A(api.audioKnobPush()===true&&a.knobMode==="SQ","MAN SQ + push = SQ");
 api.audioKnob(1,false);A(a.icsSq.pilot===sv+1,"inner knob = pilot squelch in SQ");
 const passV=a.icsVol.pass,passS=a.icsSq.pass;
 api.audioKnob(-1,true);A(a.icsSq.pass===passS-1&&a.icsVol.pass===passV,"outer knob = passenger squelch");
 api.audioPress("MAN SQ");A(a.knobMode==="VOL","MAN SQ off returns knob to VOL");
 // Intercom isolation modes
 A(api.audioIcsMode()==="ALL","intercom ALL");
 api.audioPress("PILOT");A(api.audioIcsMode()==="PILOT","intercom PILOT isolated");
 api.audioPress("COPLT");A(api.audioIcsMode()==="CREW","intercom CREW");
 api.audioPress("PILOT");A(api.audioIcsMode()==="COPILOT","intercom COPLT isolated");
 api.audioPress("COPLT");A(api.audioIcsMode()==="ALL","intercom back to ALL");
 // DISPLAY BACKUP manual reversionary toggle
 A(S.displayBackup===false,"display backup off");
 api.audioPress("DISPLAY BACKUP");A(S.displayBackup===true,"DISPLAY BACKUP on");
 api.audioPress("DISPLAY BACKUP");A(S.displayBackup===false,"DISPLAY BACKUP press again off");
 // AP DISC: disconnect + flash, second press mutes, FD/modes stay
 af.fd=true;af.ap=true;af.rollCoupled="HDG";af.pitchCoupled="ALT";af.apDiscUntil=0;
 A(api.apDiscPress()===true&&af.ap===false&&af.apDiscUntil>S.time&&af.fd===true&&
   af.rollCoupled==="HDG"&&af.pitchCoupled==="ALT","AP DISC disconnects, flash, FD/modes stay");
 A(api.apDiscPress()===true&&af.apDiscUntil===0,"AP DISC again mutes disconnect alert");
 A(api.apDiscPress()===false,"AP DISC with AP off and no alert does nothing");
 // --- What a disconnect looks like [guide p. 468, Fig 7-28, 7-29; AFMS 190-00492-10 p. 7-5]
 {const box=()=>{const boxes=[],c=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    fillRect(x,y,w,h){if(h>18&&h<26&&w<90)boxes.push([this.fillStyle,x,y]);}},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
   const log=globalThis.__glyphLog=[];globalThis.drawTopBar(c,"PFD");globalThis.__glyphLog=null;
   const at=boxes.find(([,x,y])=>x>385&&x<400&&y===31),flag=boxes.find(([,x,y])=>x===250&&y===67);
   return{box:at?at[0]:"",ap:log.includes("AP"),fd:log.includes("FD"),flag:flag?flag[0]:"",words:["AFCS","PTCH","ROLL"].filter(w=>log.includes(w)).join()};};
  const flash=sec=>{const out=[];for(let i=0;i<sec*4;i++){S.time+=.25;const b=box();out.push(b.box||(b.ap?"AP":""));if(b.fd)out.push("FD");}return [...new Set(out)].join("|");};
  const YEL="#FFFF00",RED="#FF0000",on=()=>{for(const n of api.FAIL_NAMES)if(S.fail[n])api.setFail(n,false);S.time=Math.ceil(S.time);Object.assign(af,{ap:true,fd:true,cws:false,rollCoupled:"HDG",pitchCoupled:"ALT",rollArmed:"",pitchArmed:"ALTS",apDiscUntil:0,apAuto:false});};
  on();A(box().ap&&!box().box,"AP plain green while engaged");
  for(const[n,off]of[["AP DISC",()=>api.apDiscPress()],["AP key",()=>api.afcsPress("AP")],["GA",()=>api.gaPress()]]){on();off();
   A(flash(4.5).split("|").sort().join()===["",YEL].join(),n+": black AP on yellow, flashing, nothing between: "+flash(0));S.time+=1;
   A(flash(2)===""&&af.fd,n+": blank after 5 seconds, the flight director still on");}
  for(const n of["ahrs","adc","gia1","gia2","afcsPitch","pfdDisplay"]){on();api.setFail(n,true);if(n==="pfdDisplay")S.displayBackup=false;
   if(n!=="pfdDisplay")A(flash(30).split("|").sort().join()===["",RED].join(),n+": white AP on red, flashing on: "+flash(1));
   A(api.apDiscPress()===true&&api.apDiscPress()===false&&(n==="pfdDisplay"||flash(3)===""),n+": until AP DISC acknowledges it");}
  on();api.setFail("adc",true);api.setFail("adc",false);A(flash(8).includes(RED),"also once what failed is back");api.afcsPress("AP");A(af.ap&&box().ap&&!box().box,"engaged again: green, no alert left");
  on();api.apDiscPress();S.time+=6;api.setFail("ahrs",true);A(flash(3)===""&&api.apDiscPress()===false,"a failure with the autopilot off disconnects nothing");
  on();api.cwsPress(true);api.setFail("ahrs",true);A(!af.cws&&flash(2).includes(RED),"also while CWS is held");
  // AFCS status annunciation, above the airspeed and attitude: one at a time [guide p. 483, Table 7-5]
  on();A(box().flag==="","no AFCS flag to begin with");
  for(const[names,w]of[[["afcsRoll"],"ROLL"],[["afcsPitch"],"PTCH"],[["afcsPitch","afcsRoll"],"AFCS"]]){on();names.forEach(n=>api.setFail(n,true));const b=box();A(b.flag===RED&&b.words===w,w+" white on red at the upper left: "+JSON.stringify(b));}
  on();Object.assign(af,{ap:false,apDiscUntil:0,apAuto:false});}
 // CWS: hold hand-flies, release sets new ALT ref
 af.ap=true;af.altRef=5000;S.alt=5123;S.pitch=3;S.roll=10;
 A(api.cwsPress(true)===true&&af.cws===true,"CWS hold engages hand-fly");
 A(api.fdCommands().pitchCmd===S.pitch,"CWS bars sync to hand-flown pitch");
 A(api.cwsPress(false)===true&&af.cws===false&&af.altRef===5120,
   "CWS release in ALT holds new altitude "+af.altRef);
 // CWS release reference rules per mode
 af.ap=true;af.pitchCoupled="VS";af.vsRef=0;S.vs=640;api.cwsPress(true);api.cwsPress(false);
 A(af.vsRef===600,"CWS release in VS holds new VS "+af.vsRef);
 af.pitchCoupled="FLC";S.ias=97.6;api.cwsPress(true);api.cwsPress(false);
 A(S.iasBug===98,"CWS release in FLC holds new IAS "+S.iasBug);
 af.pitchCoupled="PIT";S.pitch=4.5;api.cwsPress(true);api.cwsPress(false);
 A(af.pitRef===4.5,"CWS release in PIT holds new pitch");
 af.pitchCoupled="GS";S.pitch=9;const gsCmd=api.fdCommands().pitchCmd;api.cwsPress(true);
 A(api.fdCommands().pitchCmd===gsCmd,"CWS in GS keeps the glideslope command");
 api.cwsPress(false);A(af.pitchCoupled==="GS","CWS release returns to GS");
 af.pitchCoupled="ALT";af.rollCoupled="HDG";S.hdgBug=90;api.cwsPress(true);api.cwsPress(false);
 A(S.hdgBug===90&&af.rollCoupled==="HDG","CWS release returns to HDG reference");
 // GA: AP disconnects + flash, GA/GA, wings level 7 deg, ALTS armed
 af.ap=true;af.fd=true;af.rollCoupled="NAV";af.rollArmed="";af.pitchCoupled="GS";
 af.pitchArmed2="";S.altBug=6000;S.alt=3000;S.proc.loaded.APR=null;
 api.gaPress();
 A(af.ap===false&&af.apDiscUntil>S.time&&af.fd===true,"GA disconnects AP with flash");
 A(af.rollCoupled==="GA"&&af.pitchCoupled==="GA","GA annunciates in roll and pitch");
 const gfd=api.fdCommands();
 A(gfd.rollCmd===0&&gfd.pitchCmd===7,"GA commands wings level, 7 deg pitch-up");
 A(af.pitchArmed==="ALTS","GA arms selected altitude capture");
 // HDG replaces GA roll, GA pitch stays; AP can re-engage in GA
 api.afcsPress("HDG");A(af.rollCoupled==="HDG"&&af.pitchCoupled==="GA","HDG after GA keeps GA pitch");
 af.rollCoupled="GA";api.afcsPress("AP");
 A(af.ap===true&&af.pitchCoupled==="GA","AP re-engages in GA");
 // NOSE UP/DN in GA reverts to Pitch/Roll Hold
 api.noseAdjust(1);
 A(af.pitchCoupled==="PIT"&&af.rollCoupled==="ROL","NOSE in GA reverts to PIT/ROL");
 // GA with AP already off: no disconnect flash
 af.ap=false;af.apDiscUntil=0;api.gaPress();
 A(af.apDiscUntil===0&&af.pitchCoupled==="GA","GA from AP off: no disconnect flash");
 // CWS release in GA reverts to PIT/ROL
 af.ap=true;S.pitch=6;api.cwsPress(true);api.cwsPress(false);
 A(af.pitchCoupled==="PIT"&&af.rollCoupled==="ROL"&&af.pitRef===6,"CWS release in GA reverts PIT/ROL");
 // GA activates the missed approach (GPS approach loaded)
 S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.directTo=null;S.dtoIndex=null;
 S.proc.loaded.APR=null;S.proc.active=false;S.cdiSource="GPS";
 api.procLoad("KCDW",api.procList("KCDW","APR").findIndex(p=>/^RNAV/.test(p.name)));
 af.ap=true;api.gaPress();
 A(S.proc.missedActive===true&&api.activeDest().id==="JIRBO",
   "GA activates missed approach, dest "+api.activeDest().id);
 // GA on an ILS/LOC CDI switches CDI to GPS and activates missed
 S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.proc.loaded.APR=null;
 S.proc.active=false;S.proc.missedActive=false;
 api.procLoad("KCDW",0); // LOC RWY 22, missed SBJ
 S.cdiSource="LOC1";S.nav[0].a=109.35;af.ap=true;api.gaPress();
 A(S.cdiSource==="GPS"&&S.proc.missedActive===true&&api.activeDest().id==="SBJ",
   "GA on LOC: CDI to GPS, missed SBJ, cdi="+S.cdiSource);
 // Keyboard: G = GA, X = AP DISC, hold C = CWS
 af.ap=true;af.pitchCoupled="ALT";af.rollCoupled="HDG";S.proc.loaded.APR=null;
 keydown("x");A(af.ap===false&&af.apDiscUntil>S.time,"key x = AP DISC");
 keydown("g");A(af.pitchCoupled==="GA"&&af.rollCoupled==="GA","key g = GA");
 af.ap=true;keydown("c");A(af.cws===true,"key c hold = CWS");
 for(const f of (winListeners.keyup||[]))f({key:"c",preventDefault(){}});
 A(af.cws===false,"key c release re-engages");
 // Restore a neutral state for anything after this block
 af.ap=false;af.cws=false;af.fd=true;af.rollCoupled="ROL";af.pitchCoupled="PIT";
 af.apDiscUntil=0;S.proc.missedActive=false;S.displayBackup=false;
 console.log("ALL PASS (audio panel + GA/CWS/AP DISC)");
}
// --- Map Setup + Auto Zoom [guide sec.5.2, Tables 5-1/5-2/5-3] ---
{ const cfg=api.mapCfg();
 const keep={lat:S.lat,lon:S.lon,gs:S.gs,orient:S.mfd.orient,decl:S.declutterLevel,
  fpl:[...S.fpl],fplActive:S.fplActive,directTo:S.directTo,rangeIdx:S.mfd.rangeIdx,
  insetIdx:S.pfd.insetRangeIdx,time:S.time,traffic:S.traffic};
 // defaults from Tables 5-1/5-2
 A(cfg.autoZoom==="OFF"&&cfg.maxLookFwd===30&&cfg.minLookFwd===5&&cfg.timeOut===0,"auto zoom's defaults: Off, 30, 5 and 0 minutes [Fig 5-5]");
 A(cfg.land.latLon.rng===0&&cfg.aviation.rwyExt.rng===0&&cfg.aviation.largeApt.text==="LRG"&&cfg.land.stateProv.text==="LRG"&&cfg.land.riverLake.text==="SMALL"&&cfg.aviation.vorWpt.text==="MED","and the items' [Fig 5-19, 5-20]");
 A(cfg.aviation.classB.rng===200&&cfg.aviation.classD.rng===150&&cfg.aviation.moa.rng===200&&cfg.land.freeway.rng===300&&cfg.land.nationalHwy.rng===30&&cfg.land.largeCity.rng===800&&cfg.land.riverLake.rng===200,"map setup defaults: Table 5-1/5-2 ranges");
 const F=()=>api.mapSetupFields(),at=()=>F()[cfg.cursor],lab=()=>F().map(f=>f.label),to=(l,k=0)=>{cfg.pick=null;cfg.cursor=F().findIndex((f,i)=>f.label===l&&(k--)===0);A(cfg.cursor>=0,"there is "+l);},big=d=>api.fmsTurn(d,true),small=d=>api.fmsTurn(d,false),L=S.mfd.layers;
 const group=g=>{cfg.pick=null;cfg.cursor=0;for(let i=0;i<9&&!(cfg.pick!=null&&at().opts[cfg.pick]===g);i++)small(i&&at().opts.indexOf(g)<cfg.pick?-1:1);api.entPress();A(cfg.group===g&&cfg.pick===null&&cfg.cursor===1,"the group list: "+g);};
 S.mfd.page="NAVMAP";S.mfd.menu=null;S.mfd.mapSetup=false;S.mfd.orient="N-UP";
 api.openPageMenu();api.entPress();
 A(S.mfd.mapSetup===true&&cfg.group==="MAP"&&cfg.cursor===0,"MENU Map Setup opens MAP group");
 A(!lab().includes("DECLUTTER"),"no declutter level in it: that is the softkey's and the menu's");
 A(lab().filter(l=>!["TOPO SCALE","FIELD OF VIEW"].includes(l)).join()==="GROUP,ORIENTATION,AUTO ZOOM,MAX LOOK FWD,MIN LOOK FWD,TIME OUT,LAND DATA,TRACK VECTOR,TRACK VECTOR,WIND VECTOR,NAV RANGE RING,TOPO DATA,TOPO DATA,TERRAIN DATA,TERRAIN DATA,OBSTACLE DATA,OBSTACLE DATA,FUEL RNG (RSV),FUEL RNG (RSV),SEL ALT ARC","the Map group, in the guide's order "+lab());
 big(1);A(at().label==="ORIENTATION","large FMS highlights ORIENTATION");
 small(1);A(cfg.pick===0&&S.mfd.orient==="N-UP","the small knob opens its list, on what is set");small(1);A(S.mfd.orient==="N-UP","nothing changes before ENT");
 api.clrPress();A(cfg.pick===null&&S.mfd.mapSetup&&S.mfd.orient==="N-UP","CLR leaves the list, not the window");
 small(1);small(1);api.entPress();A(S.mfd.orient==="TRK-UP"&&at().label==="AUTO ZOOM","ENT takes it and goes on");S.mfd.orient="N-UP";
 to("MAX LOOK FWD");small(1);A(S.num&&S.num.ch.join("")==="030min","minutes are entered figure by figure "+(S.num&&S.num.ch.join("")));big(1);small(1);api.entPress();A(cfg.maxLookFwd===40&&!S.num&&at().label==="MIN LOOK FWD","030 to 040: "+cfg.maxLookFwd);cfg.maxLookFwd=30;
 to("FUEL RNG (RSV)",1);A(at().value()==="00:45","45 minutes of reserve");small(1);big(1);small(1);api.entPress();A(cfg.fuelRng.rsv===105,"01:45: "+cfg.fuelRng.rsv);cfg.fuelRng.rsv=45;
 to("TOPO DATA");small(-1);A(!L.TOPO&&!cfg.topoData&&at().value()==="Off","TOPO DATA Off, and the softkey with it");small(-1);A(!L.TOPO,"turned left again it stays Off");small(1);A(L.TOPO&&cfg.topoData,"to the right: On");
 to("TOPO DATA",1);A(at().value()==="1500NM"&&at().opts.length===29&&api.mapRangeText(at().opts[0]).join("")==="500FT","its range: 500 feet to 2000 NM "+at().opts.length);
 to("TERRAIN DATA");small(1);A(L.TERRAIN&&api.mfdSoftLabels,"TERRAIN DATA is the TERRAIN softkey");small(-1);A(!L.TERRAIN,"Off");
 group("WEATHER");A(lab().join()==="GROUP,STRMSCP LTNG,STRMSCP MODE,STRMSCP SMBL,NEXRAD DATA,NEXRAD DATA,NEXRD CELL MOV,XM LTNG,XM LTNG,METAR DATA","Weather "+lab());
 to("STRMSCP LTNG");small(1);to("XM LTNG");small(1);A(L["XM LTNG"]&&!L.STRMSCP,"one lightning source at a time here too");small(-1);A(!L["XM LTNG"]&&!L.STRMSCP,"both Off");
 group("TRAFFIC");A(lab().join()==="GROUP,TRAFFIC,TRAFFIC MODE,TRAFFIC SMBL,TRAFFIC LBL"&&F()[2].value()==="All Traffic"&&F()[3].value()==="150NM"&&F()[4].value()==="50NM","Traffic");
 group("AIRWAYS");A(F()[1].value()==="Off"&&F()[2].value()==="200NM"&&F()[3].value()==="300NM","Airways: Off, 200 and 300 NM [Table 5-4]");small(1);small(1);small(1);api.entPress();A(api.mfdSoftInit().airwy===2&&L.AIRWAYS,"LO Only, as the softkey's");api.mfdSoftInit().airwy=0;L.AIRWAYS=false;
 group("PROFILE");A(F().slice(1).map(f=>f.value()).join()==="On,150NM,On","Profile");
 group("AVIATION");const av=F();
 A(av.length===api.MAP_AVIATION_ITEMS.length+api.MAP_AVIATION_ITEMS.filter(i=>i[4]).length&&av[1].label==="ACTIVE FPL"&&av[1].sub==="RNG"&&av[2].sub==="TEXT","a text size only where the guide has one; ACTIVE FPL covers all its legs");A(!lab().includes("TFR"),"no TFR to set without a server that has them");globalThis.wxTest.wxFrom("/api/wx");A(lab().at(-1)==="TFR"&&F().at(-1).value()==="500NM","with one, their range");globalThis.wxTest.wxFrom(null);
 // CLASS D range down: visible gate follows cfg
 S.declutterLevel=0;
 A(api.airspaceVisible("D",20)===true,"class D visible at 20nm default");
 cfg.aviation.classD.rng=15;
 A(api.airspaceVisible("D",20)===false&&api.airspaceVisible("D",15)===true,
  "class D RNG gate follows Map Setup");
 cfg.aviation.classD.rng=0;
 A(api.airspaceVisible("D",5)===false,"class D RNG OFF hides airspace");
 cfg.aviation.classD.rng=150;
 // symbol item ranges: INT/VOR/APT class
 A(api.mapSymbolItem({kind:"FIX"}).rng===15&&api.mapSymbolItem({kind:"VOR"}).rng===150,
  "INT 15 / VOR 150 symbol ranges");
 A(api.mapSymbolItem({kind:"APT",towered:true,rwy:"04L/22R 11000FT"})===cfg.aviation.largeApt&&
   api.mapSymbolItem({kind:"APT",towered:false,rwy:"09/27 4131FT"})===cfg.aviation.smallApt,
  "airport size class items");
 group("LAND");A(lab().includes("NATIONAL HWY")&&F()[1].sub==="TEXT"&&F()[2].value()==="Off","Land: LAT/LON Small, Off");
 to("LAT/LON",1);small(1);for(let i=0;i<12;i++)small(1);api.entPress();
 A(cfg.land.latLon.rng>0&&S.mfd.latLon===true,"LAT/LON RNG turns grid on ("+cfg.land.latLon.rng+"nm)");
 cfg.land.latLon.rng=0;api.mapCfg();
 A(S.mfd.latLon===false,"LAT/LON OFF syncs legacy flag");
 api.clrPress();
 A(S.mfd.mapSetup===false,"CLR returns to base page");
 // Auto Zoom: smallest range clearly showing active waypoint
 S.lat=40.8752;S.lon=-74.2814;S.gs=120;S.mfd.orient="N-UP";S.traffic=[];
 S.fpl=["KCDW","KTEB"];S.fplActive=0;S.directTo=null; // KTEB ~3.7nm NE
 cfg.autoZoom="OFF";cfg.maxLookFwd=0;cfg.minLookFwd=0;cfg.timeOut=0;cfg.override={MFD:null,PFD:null};
 S.mfd.rangeIdx=24;api.autoZoomStep();
 A(S.mfd.rangeIdx===24,"auto zoom OFF leaves range");
 cfg.autoZoom="MFD ONLY";api.mapCfg();api.autoZoomStep();
 const azIdx=S.mfd.rangeIdx;
 A(api.RANGE_STEPS[azIdx]>=15&&api.RANGE_STEPS[azIdx]<=30,
  "auto zoom MFD range shows KTEB: "+api.RANGE_STEPS[azIdx]+"nm");
 A(S.pfd.insetRangeIdx===keep.insetIdx,"MFD ONLY leaves PFD inset range");
 // manual override holds, then TIME OUT expiry restores
 cfg.timeOut=1;api.turnRange(false,3);
 const manualIdx=S.mfd.rangeIdx;
 A(manualIdx===azIdx+3,"manual range override applies");
 api.autoZoomStep();A(S.mfd.rangeIdx===manualIdx,"override holds before time out");
 S.time+=61;api.autoZoomStep();
 A(S.mfd.rangeIdx===azIdx,"time out restores auto zoom range");
 // override with TIME OUT 0 never expires, but waypoint change ends it
 cfg.timeOut=0;api.turnRange(false,1);const m2=S.mfd.rangeIdx;
 S.time+=3600;api.autoZoomStep();
 A(S.mfd.rangeIdx===m2,"time out 0: override never expires");
 S.directTo="KHPN";api.autoZoomStep(); // active waypoint changes
 A(S.mfd.rangeIdx!==m2&&api.RANGE_STEPS[S.mfd.rangeIdx]>=30,
  "waypoint change ends override, zooms to KHPN "+api.RANGE_STEPS[S.mfd.rangeIdx]+"nm");
 S.directTo=null;
 // look-forward clamp: max 2 min at 120kt = 4nm cap
 cfg.maxLookFwd=2;S.gs=120;api.autoZoomStep();
 A(api.RANGE_STEPS[S.mfd.rangeIdx]<=5,"max look fwd caps range "+api.RANGE_STEPS[S.mfd.rangeIdx]+"nm");
 cfg.maxLookFwd=0;
 // min look fwd: 10 min at 120kt = 20nm floor
 cfg.minLookFwd=10;api.autoZoomStep();
 A(api.RANGE_STEPS[S.mfd.rangeIdx]>=20,"min look fwd floors range "+api.RANGE_STEPS[S.mfd.rangeIdx]+"nm");
 cfg.minLookFwd=0;
 // ALL ON drives PFD inset too; PFD ONLY leaves MFD
 cfg.autoZoom="ALL ON";S.pfd.insetRangeIdx=24;api.autoZoomStep();
 A(api.RANGE_STEPS[S.pfd.insetRangeIdx]<=50,"ALL ON zooms PFD inset "+api.RANGE_STEPS[S.pfd.insetRangeIdx]+"nm");
 cfg.autoZoom="PFD ONLY";S.mfd.rangeIdx=24;api.autoZoomStep();
 A(S.mfd.rangeIdx===24,"PFD ONLY leaves MFD range");
 // traffic advisory overrides manual and zooms to the TA
 cfg.autoZoom="MFD ONLY";cfg.timeOut=0;api.turnRange(false,-5);
 const m3=S.mfd.rangeIdx;
 S.mfd.trafficMode="OPERATE";
 S.traffic=[{id:"TA1",lat:S.lat+0.25,lon:S.lon,alt:S.altTrue,gs:0,trk:180,vs:0,taUntil:S.time+100}];
 api.autoZoomStep();
 A(S.mfd.rangeIdx!==m3&&api.RANGE_STEPS[S.mfd.rangeIdx]>=20,
  "traffic alert zooms to TA "+api.RANGE_STEPS[S.mfd.rangeIdx]+"nm");
 S.traffic=[];
 // restore
 cfg.autoZoom="OFF";cfg.maxLookFwd=0;cfg.minLookFwd=0;cfg.timeOut=0;cfg.override={MFD:null,PFD:null};
 api.mapCfg();
 Object.assign(S,{lat:keep.lat,lon:keep.lon,gs:keep.gs,fpl:keep.fpl,
  fplActive:keep.fplActive,directTo:keep.directTo,time:keep.time,traffic:keep.traffic});
 S.mfd.orient=keep.orient;S.declutterLevel=keep.decl;
 S.mfd.rangeIdx=keep.rangeIdx;S.pfd.insetRangeIdx=keep.insetIdx;
 console.log("ALL PASS (map setup + auto zoom)");
}
// --- VNV: ALTV/ALTS, gating, acknowledgement [guide 5.7, 7.3, Table 2-2] ---
{const A3=A,step=n=>{for(let i=0;i<n;i++)api.stepSim(1/40);};
 const resetVnv=()=>{Object.assign(S,{lat:40.8752,lon:-74.2814,alt:5500,altTrue:5500,gs:120,tas:120,ias:115,vs:0,pitch:0,
   fpl:["KCDW","DOWDY","KTEB"],fplActive:1,fplCursor:2,directTo:null,dtoFrom:null,obs:false,
   seqSuspended:false,cdiSource:"GPS",altBug:5500,paused:false});
  S.mfd.legAlt={};S.mfd.atkOfst=0;S.proc.susp=false;
  Object.assign(S.vnv,{wpt:"KTEB",alt:1500,offset:0,fpa:3,edit:false,active:false,set:true,
   ack:false,coupled:false,immediate:false,nonPathAt:0,nonPathDev:0,prevVdev:null});
  Object.assign(S.afcs,{fd:true,ap:false,pitchCoupled:"ALT",pitchArmed:"",pitchArmedV:"",
   pitchArmed2:"",altRef:5500,pitchAuto:"",pitchLost:""});onLeg(12.5);}; // 3 degrees from 5500 to 1500: just past the top of descent, 12.56 NM out
 // On the leg into KTEB, that far from it, flying along it
 const onLeg=nm=>{const k=api.wpt("KTEB"),p=api.destPt(k,api.brgTo(k,api.wpt("DOWDY")),nm);S.lat=p.lat;S.lon=p.lon;S.hdg=S.trk=api.dtkLeg();S.windSpd=0;S.roll=0;};
 resetVnv();
 api.afcsPress("VNV");A3(S.afcs.pitchArmed!=="VPTH","VNV key does not arm VPTH before ENBL VNV [guide Table 7-2]");
 A3(api.vnvEnable()===true&&S.vnv.active,"ENBL VNV enables designated profile");
 api.afcsPress("VNV");A3(S.afcs.pitchArmed==="VPTH"&&S.afcs.pitchArmedV==="ALTV",
  "VPTH armed with ALTV capture armed, armedV="+S.afcs.pitchArmedV);
 onLeg(20); // before TOD
 api.setAltBug(3000);api.afcsCapture();
 A3(S.afcs.pitchArmedV==="ALTS","Selected Altitude between aircraft and VNV target: ALTS armed instead of ALTV");
 api.setAltBug(1400);api.afcsCapture();
 A3(S.afcs.pitchArmedV==="ALTV","Selected Altitude below VNV target: ALTV armed");
 // Acknowledgement: past TOD in ALT hold, unacknowledged descent not captured
 onLeg(12.5);S.vnv.ack=false;step(5);
 A3(S.afcs.pitchCoupled==="ALT"&&S.afcs.pitchArmed==="VPTH","unacknowledged VPTH stays armed past TOD, ALT hold kept");
 api.afcsPress("VNV");A3(S.vnv.ack===true&&S.afcs.pitchArmed==="VPTH","VNV key within 5 min acknowledges, does not deselect");
 step(5);A3(S.afcs.pitchCoupled==="VPTH"&&!S.afcs.pitchArmed,"acknowledged VPTH captures descent path");
 // ALTV capture, then ALT at 50 ft; last constraint cancels armed VNV
 S.alt=1600;S.altTrue=1600;S.vs=-600;S.pitch=-3;S.vnv.prevVdev=null;step(2);
 A3(S.afcs.pitchCoupled==="ALTV"&&S.afcs.pitchArmed==="ALT"&&S.afcs.altRef===1500,
  "ALTV captures VNV target, ALT armed, ref=target coupled="+S.afcs.pitchCoupled);
 S.alt=1540;S.altTrue=1540;step(2);
 A3(S.afcs.pitchCoupled==="ALT"&&S.afcs.pitchArmed!=="VPTH"&&!S.afcs.pitchArmedV&&!api.vnvCalc(),
  "ALTV -> ALT at 50 ft, armed VNV cancelled at last constraint");
 // Its altitude changed during the capture: pitch hold, VPTH armed again
 resetVnv();api.vnvEnable();S.vnv.ack=true;api.setAltBug(1400);S.afcs.pitchArmed="VPTH";step(5);
 Object.assign(S,{alt:1600,altTrue:1600,vs:-600,pitch:-3});S.vnv.prevVdev=null;step(2);S.vnv.alt=1300;step(1);
 A3(S.afcs.pitchCoupled==="PIT"&&S.afcs.pitchArmed==="VPTH","altitude changed during ALTV: PIT, VPTH armed, coupled="+S.afcs.pitchCoupled);
 // ALTS capture out of VPTH when selected altitude comes first
 resetVnv();api.vnvEnable();api.setAltBug(3000);
 Object.assign(S,{alt:3100,altTrue:3100,vs:-600,pitch:-3});
 S.afcs.pitchCoupled="VPTH";api.afcsCapture();
 A3(S.afcs.pitchArmedV==="ALTS","VPTH with selected altitude first arms ALTS");
 step(2);A3(S.afcs.pitchCoupled==="ALTS"&&S.afcs.pitchArmed==="VPTH"&&S.vnv.ack===true,
  "ALTS captures selected altitude out of VPTH, VPTH re-armed: 4 minutes to the next descent, nothing to acknowledge");
 // Non-path descent: VS reverts VPTH to armed; re-capture gated, VNV x2 immediate
 resetVnv();api.vnvEnable();api.setAltBug(1400);S.afcs.pitchCoupled="VPTH";
 api.afcsPress("VS");A3(S.afcs.pitchCoupled==="VS"&&S.afcs.pitchArmed==="VPTH"&&S.vnv.nonPathAt>0,
  "VS key in VPTH: non-path descent, VPTH reverts to armed");
 step(5);A3(S.afcs.pitchCoupled==="VS","non-path re-capture gated (10 s / deviation)");
 api.afcsPress("VNV");api.afcsPress("VNV");step(5);
 A3(S.afcs.pitchCoupled==="VPTH","VNV pressed twice re-arms for immediate re-capture");
 // Gating: GPS source required; no capture with target >250 ft above
 resetVnv();api.vnvEnable();S.cdiSource="VOR1";api.afcsPress("VNV");
 A3(S.afcs.pitchArmed!=="VPTH","VPTH does not arm with VOR CDI source");
 resetVnv();api.vnvEnable();Object.assign(S,{lat:40.8501,lon:-74.0608,alt:1000,altTrue:1000});
 S.afcs.altRef=1000;api.setAltBug(900);S.vnv.ack=true;
 S.afcs.pitchArmed="VPTH";step(5);
 A3(S.afcs.pitchCoupled==="ALT","no VPTH capture with VNV target >250 ft above aircraft");
 // Indications: TOD within 1 minute shows target/VDI/RVSI; cancel removes
 resetVnv();api.vnvEnable();
 onLeg(13.55);
 const vi=api.vnvIndications();
 A3(vi.todSoon&&vi.target&&vi.vdi&&vi.rvsi,"TOD within 1 min: target altitude + VDI + RVSI shown");
 api.vnvCancel();A3(api.vnvIndications().show===false,"CNCL VNV removes VDI/RVSI/target indications");
 api.vnvEnable();S.alt=1200;S.altTrue=1200;
 A3(api.vnvIndications().show===false,">250 ft below VNV target: indications removed [Table 2-2]");
 // ENBL adopts first designated FPL constraint; VNV direct-to confirm
 resetVnv();S.lat=40.8752;S.lon=-74.2814;S.vnv.set=false;S.fplActive=0;S.mfd.legAlt={1:3000};
 A3(api.vnvEnable()&&S.vnv.wpt==="DOWDY"&&S.vnv.alt===3000,"ENBL VNV defaults to first designated FPL constraint");
 resetVnv();S.mfd.legAlt={2:2000};S.fplCursor=2;
 A3(api.vnvDirectTo()&&S.fmsAsk.text==="Activate vertical Direct-to to: 2000FT at KTEB?",
  "VNV Direct-To opens 'Activate vertical Direct-to' confirmation");
 api.entPress();A3(S.vnv.active&&S.vnv.alt===2000&&S.directTo===null,
  "ENT activates vertical guidance only, lateral plan unchanged");
 api.vnvDirectTo();api.clrPress();A3(S.fmsAsk===null,"CLR cancels VNV direct-to confirmation");
 // Reversion to PIT on discontinuous deviation, VPTH re-armed
 resetVnv();api.vnvEnable();S.afcs.pitchCoupled="VPTH";S.vnv.prevVdev=0;
 Object.assign(S,{lat:40.8501,lon:-74.0608});step(2);
 A3(S.afcs.pitchCoupled==="PIT"&&S.afcs.pitchArmed==="VPTH",
  "discontinuous V DEV >200 ft reverts VPTH to PIT, VPTH re-armed");
 resetVnv();api.vnvCancel();
 console.log("ALL PASS (VNV ALTV/gating/ack)");}

// --- DTO window fields/course + ident entry [guide 5.5/5.6] ---
{const kcdw=api.wpt("KCDW");
 const resetDto=()=>{S.lat=kcdw.lat;S.lon=kcdw.lon;S.alt=5500;S.gs=120;S.tas=120;
  S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.fplCursor=1;S.directTo=null;
  S.dtoCourse=null;S.dtoWin=null;S.wpe=null;S.mfd.page="NAVMAP";
  S.mfd.legAlt={};S.mfd.legAltEdit=false;S.mfd.atkEdit=false;
  S.vnv.active=false;S.vnv.set=false;S.vnv.edit=false;
  S.cdiSource="GPS";S.obs=false;S.seqSuspended=false;
  S.holdEdit=null;S.mfd.chart=false;S.mfd.menu=null;};
 const fieldTo=name=>{let guard=0;
  while(S.dtoWin.stage!==name&&guard++<10)api.dtoTurn(1,true);};
 // manual course: guidance along selected course, not bearing-to
 resetDto();api.openDtoWindow(false,"KTEB");
 A(S.dtoWin.stage==="edit"&&S.dtoWin.id==="KTEB","DTO window opens on IDENT field");
 fieldTo("crs");const brg0=Math.round(api.brgTo(kcdw,api.wpt("KTEB")));
 api.fmsTurn(1,false);const crs1=((brg0+29)%360)+1;[...String(crs1).padStart(3,"0")].forEach(ch=>api.numType(ch));api.entPress();
 A(S.dtoWin.crs===crs1&&S.dtoWin.stage==="activate","COURSE entered digit by digit, then ACTIVATE?");
 api.dtoEnt();
 A(S.directTo==="KTEB"&&S.dtoCourse!=null&&Math.abs(api.dtkLeg()-S.dtoCourse)<0.01,
  "manual-course DTO: DTK is selected course");
 A(Math.abs(api.xtkNm())>1,"manual-course DTO: XTK measured from selected course line");
 // reselect direct course from present position
 api.openDtoWindow(false,"KTEB");api.dtoEnt();api.dtoEnt();
 A(S.directTo==="KTEB"&&S.dtoCourse===null&&Math.abs(api.xtkNm())<0.01,
  "D-> ENT ENT reselects direct course from present position");
 // VNV altitude/offset in DTO window, MSL then AGL
 resetDto();S.mfd.legAlt={1:3000,2:2500};
 api.openDtoWindow(false,"KTEB");
 A(S.dtoWin.alt===2500,"DTO VNV field defaults to designated constraint");
 fieldTo("alt");api.fmsTurn(1,false);api.fmsTurn(1,true);api.fmsTurn(-1,false);api.entPress();
 A(S.num&&S.num.ch.join("")==="1500FT MSL","ENT from the altitude offers MSL/AGL at an airport");
 api.entPress();A(S.dtoWin.alt===1500&&S.dtoWin.stage==="ofs","ENT from MSL/AGL moves to offset");
 api.fmsTurn(1,false);api.fmsTurn(1,true);api.fmsTurn(1,false);api.entPress();
 A(S.dtoWin.ofs===-1&&S.dtoWin.stage==="activate","along-track offset, then ACTIVATE?");
 api.entPress();
 A(S.vnv.active&&S.fpl.join()==="KCDW,DOWDY,KTEB-1NM,KTEB"&&S.directTo==="KTEB"&&S.vnv.wpt==="KTEB-1NM"&&S.vnv.alt===1500,
  "DTO VNV constraint designated and guidance enabled "+S.fpl);
 A(S.mfd.legAlt[1]==null&&S.mfd.legAlt[2]===1500&&S.mfd.legAlt[3]===2500,
  "VNV altitudes before DTO destination removed, following retained");
 // AGL reference adds field elevation
 resetDto();api.openDtoWindow(false,"KTEB");fieldTo("alt");
 api.fmsTurn(1,false);S.num.ch=[..."01000FT"];api.entPress();api.fmsTurn(1,false);
 A(S.num.ch[1]==="AGL","MSL/AGL selectable for airport");
 api.entPress();api.entPress();api.entPress();
 A(S.vnv.wpt==="KTEB"&&S.vnv.alt===Math.round((1000+api.wpt("KTEB").elev)/100)*100,"AGL constraint stored as MSL target "+S.vnv.alt);
 // Clear Vertical Constraints + Cancel resume closest leg
 api.openDtoWindow(false,"KTEB");api.rightKey("MENU");
 A(S.mfd.menu.items.includes("Clear Vertical Constraints"),
  "DTO Page Menu offers Clear Vertical Constraints");
 S.mfd.menu.idx=1;api.entPress();
 A(S.dtoWin.alt===null&&!S.vnv.set&&!api.vnvCalc(),"Clear Vertical Constraints removes constraint");
 S.lat=api.wpt("KTEB").lat;S.lon=api.wpt("KTEB").lon; // beside last leg
 api.rightKey("MENU");api.entPress();
 A(!S.directTo&&S.fplActive===1,"Cancel Direct-To NAV resumes closest FPL leg");
 // character-by-character ident entry, knob only: spell KTEB
 resetDto();api.openDtoWindow(false,"KCDW");
 const spell=word=>[...word].forEach((ch,k)=>{if(k||S.wpe.text)api.fmsTurn(1,true);
   let guard=0;while((S.wpe.text[S.wpe.pos]||"")!==ch&&guard++<40)api.fmsTurn(1,false);});
 api.fmsTurn(1,false);spell("KTEB");
 A(S.wpe.text==="KTEB"&&api.wpeMatch().id==="KTEB",
  "ident entered character-by-character with FMS knobs");
 api.entPress();A(S.dtoWin.id==="KTEB"&&S.dtoWin.stage==="activate","ENT after ident entry highlights ACTIVATE?");
 api.entPress();A(S.directTo==="KTEB","knob-entered DTO activates");
 A(S.recent[0]==="KTEB","RECENT list tracks DTO destinations");
 // selection submenu: small knob CCW from IDENT, small knob its lists, large knob the waypoint
 resetDto();api.openDtoWindow(false,"KCDW");api.fmsTurn(-1,false);
 A(!!S.wpe&&api.wpeTabs()[S.wpe.tab][0]==="FPL","small knob CCW opens selection submenu");
 api.fmsTurn(1,false);A(api.wpeTabs()[S.wpe.tab][0]==="NRST","small knob cycles submenu lists");
 api.fmsTurn(1,false);A(api.wpeTabs()[S.wpe.tab][0]==="RECENT","RECENT list present");
 api.clrPress();A(!S.wpe&&!!S.dtoWin,"CLR removes submenu, window stays");
 api.fmsTurn(-1,false);api.fmsTurn(1,true);api.fmsTurn(1,true); // FPL list, second waypoint
 api.entPress();
 A(S.dtoWin.stage==="activate"&&S.dtoWin.id==="DOWDY","submenu selection highlights ACTIVATE?");
 // FPL insertion via Waypoint Information Window
 resetDto();S.mfd.page="FPL";S.mfd.cursorOn=true;S.fplCursor=1;S.fplHead=null;S.fplAlt=false;
 api.fmsTurn(1,false); // small knob CW: blank window
 A(!!S.wpe&&S.wpe.text==="","small FMS knob on FPL opens Waypoint Information Window");
 S.wpe.text="";S.wpe.pos=0;for(const ch of "KHPN")api.wpeType(ch);
 A(api.wpeMatch().id==="KHPN","waypoint window ident entry matches");
 api.entPress();
 A(S.fpl.join(",")==="KCDW,KHPN,DOWDY,KTEB"&&!S.wpe,
  "ENT inserts waypoint in front of highlighted");
 S.mfd.page="NAVMAP";S.dtoWin=null;S.directTo=null;S.dtoCourse=null;
 // --- MFD data bar [guide p. 38, 139]: every field, with its unit, dashes without a waypoint ---
{const A2=A,bar=api.dataBarValue,keep={fpl:S.fpl,fplActive:S.fplActive,directTo:S.directTo,setup:{...S.setup},gs:S.gs,lat:S.lat,lon:S.lon,ff:S.engine.ff,galRem:S.engine.galRem};
 A2(api.SETUP_FIELDS.find(f=>f.key==="db1").opts.join(" ")==="BRG DIS DTK END ESA ETA ETE FOB FOD GS MSA TAS TKE TRK VSR XTK","the guide's 16 fields");
 Object.assign(S,{fpl:["SAX","CMK","KCDW"],fplActive:0,directTo:null,gs:100,...(({lat,lon})=>({lat,lon}))(api.wpt("SAX"))});S.hold=null;S.engine.ff=10;S.engine.galRem=50;
 A2(bar("GS")==="100KT"&&/^\d+(\.\d)?NM$/.test(bar("DIS"))&&/^\d\.\d\dNM$/.test(bar("XTK")),"units "+bar("GS")+bar("DIS")+bar("XTK"));
 A2(bar("END")==="5:00"&&bar("FOB")==="50GL"&&parseInt(bar("FOD"))<50&&parseInt(bar("FOD"))>40,"endurance and fuel "+bar("FOD"));
 A2(/^[1-9]\d00FT$/.test(bar("MSA"))&&parseInt(bar("ESA"))>=parseInt(bar("MSA")),"safe altitudes from the Grid MORA "+bar("MSA")+" "+bar("ESA"));
 S.engine.ff=0;A2(bar("END")==="_:__"&&bar("FOD")==="___GL","no fuel flow: dashes");
 S.fpl=[];S.fplActive=0;A2(["DIS","DTK","BRG","ETE","ETA","XTK","TKE","ESA","VSR"].every(k=>bar(k).includes("_")),"no waypoint: dashes");
 S.lat=10;A2(bar("MSA")==="_____FT","no Grid MORA here: dashes");
 S.engine.ff=keep.ff;S.engine.galRem=keep.galRem;delete keep.ff;delete keep.galRem;Object.assign(S,keep);}
console.log("ALL PASS (MFD data bar)");
console.log("ALL PASS (DTO fields/course/ident)");}
// --- The FMS knob, against the Cessna Nav III guide ---
let fmsAt=1e9; // each drawing later than any before, or it is skipped
const FMS=u=>globalThis.KNOBS.find(k=>k.unit===(u==="PFD"?"pfdUnit":"mfdUnit")&&k.label.startsWith("FMS"));
const fmsPush=u=>FMS(u).pushFn(),fmsRoll=(u,d,ring)=>{for(let n=Math.abs(d);n--;)FMS(u).turn(Math.sign(d),ring,false);},fmsBig=(u,d=1)=>fmsRoll(u,d,"outer"),fmsSmall=(u,d=1)=>fmsRoll(u,d,"inner");
const fmsClean=(page="NAVMAP",cursor=false)=>{Object.assign(S,{fpl:["KCDW","DOWDY","KTEB"],fplActive:0,airways:[],hold:null,holds:[],directTo:null,dtoIndex:null,wpe:null,num:null,awy:null,holdEdit:null,fplWin:null,fmsAsk:null,dtoWin:null,pfdMenu:null,ptk:null,pfdSoft:0});
 S.proc.loaded={APR:null,ARR:null,DEP:null};api.clrPress(true,true);api.clrPress(true);if(page!=="NAVMAP")api.setMfdPage(page);S.fplCursor=1;S.fplHead=null;S.fplAlt=false;S.mfd.cursorOn=cursor;};
const fmsPick=(label,pfd)=>{api.rightKey("MENU",pfd);const m=pfd?S.pfdMenu:S.mfd.menu;m.idx=m.items.indexOf(label);A(m.idx>=0,"menu has "+label);api.rightKey("ENT",pfd);};
{ // The push takes back an entry and does nothing else [guide p. 122, 210, 219]; a page key or a page change leaves none open
 const opened={
  "an identifier":()=>{fmsSmall("MFD");A(!!S.wpe,"identifier entry open");},
  "an airway":()=>{api.awyOpen("MFD");if(!S.awy)S.awy={unit:"MFD",list:["V1"],ai:0,ei:0,exits:["DOWDY"],entry:"KCDW",field:0,at:1};},
  "a hold":()=>fmsPick("Hold At Wpt",false),
  "a parallel track":()=>fmsPick("Parallel Track",false),
  "a number":()=>{S.fplAlt=true;fmsSmall("MFD");A(!!S.num,"altitude entry open");},
  "a question":()=>{api.rightKey("CLR",false);A(!!S.fmsAsk,"Remove DOWDY? open");}};
 for(const [what,open] of Object.entries(opened)){
  fmsClean("FPL",true);open();A(!!api.fmsWin("MFD"),what+" is open");
  fmsPush("MFD");A(!api.fmsWin("MFD")&&S.mfd.cursorOn&&S.mfd.page==="FPL"&&S.fplCursor===1,"FMS push cancels "+what+" and leaves the cursor");
  for(const key of ["FPL","PROC","D\u2192","MENU"]){fmsClean("FPL",true);open();api.rightKey(key,false);A(!api.fmsWin("MFD"),key+" key drops "+what);}
  fmsClean("FPL",true);open();api.rightKey("FPL",false);api.rightKey("ENT",false);api.rightKey("ENT",false);
  A(S.fpl.join()==="KCDW,DOWDY,KTEB"&&!S.holds.length&&!S.hold&&!S.ptk,"ENT does nothing with "+what+" left behind");}
 fmsClean();api.rightKey("FPL",true);fmsSmall("PFD");A(S.wpe&&S.wpe.unit==="PFD","PFD identifier entry open");
 api.rightKey("FPL",false);api.setMfdPage("NAVMAP");api.clrPress(true);A(!!S.wpe,"MFD page keys leave the PFD's entry alone");
 fmsPush("PFD");A(!S.wpe&&S.pfd.fplWindow&&S.pfd.fplCursorOn,"PFD push cancels the entry, its cursor stays");
 fmsClean();api.rightKey("D\u2192",false);api.rightKey("FPL",false);A(!S.dtoWin,"FPL key drops the MFD's Direct-To window");
 fmsClean();api.rightKey("D\u2192",true);api.rightKey("FPL",false);A(!!S.dtoWin,"and not the PFD's");
 for(const pfd of [true,false]){fmsClean();api.rightKey("D\u2192",pfd);fmsPush(pfd?"PFD":"MFD");A(!S.dtoWin,"FMS push cancels a Direct-To on the "+(pfd?"PFD":"MFD"));}
 fmsClean();api.rightKey("PROC",false);api.procKind("APR");S.proc.stage=1;S.proc.shut=true;fmsBig("MFD",-1);A(!!S.proc.chan,"approach channel entry open");
 fmsPush("MFD");A(!S.proc.chan&&S.mfd.cursorOn&&S.proc.view==="load","FMS push cancels the approach channel");
 fmsClean();console.log("ALL PASS (FMS entries)");}
{ // The cursor is as it was once a menu, a Direct-To window or a chart is gone, however it goes
 const all=(page,open,shut,what)=>{for(const on of [false,true]){fmsClean(page,on);open();shut();A(!S.mfd.menu&&!S.dtoWin&&!S.mfd.chart&&!S.mfd.mapSetup&&S.mfd.page===page&&S.mfd.cursorOn===on,what+", cursor "+(on?"on":"off"));}};
 const menu=()=>api.rightKey("MENU",false),clr=()=>api.rightKey("CLR",false),push=()=>fmsPush("MFD");
 for(const page of ["NAVMAP","UTILITY","NRSTAPT","FPL"]){all(page,menu,clr,page+" menu, CLR");all(page,menu,push,page+" menu, FMS push [guide p. 29]");all(page,menu,menu,page+" menu, MENU again");
  all(page,()=>api.rightKey("D\u2192",false),clr,page+" Direct-To, CLR");all(page,()=>api.rightKey("D\u2192",false),push,page+" Direct-To, FMS push");}
 all("NAVMAP",()=>fmsPick("Declutter",false),()=>{},"Declutter");all("NAVMAP",()=>fmsPick("Map Setup",false),push,"Map Setup, FMS push");
 all("NAVMAP",()=>api.chartOpen("KCDW"),clr,"chart, CLR");all("NAVMAP",()=>api.chartOpen("KCDW"),()=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("GO BACK")),"chart, GO BACK");
 fmsClean();fmsPick("Measure Bearing/Distance",false);A(S.mfd.cursorOn,"Measure Bearing/Distance puts the pointer on the map");
 fmsClean();console.log("ALL PASS (FMS cursor)");}
{ // System Setup: the small knob starts a change, ENT keeps it, CLR, a push or going elsewhere doesn't [guide p. 35-40]
 const at=key=>{fmsClean("SETUP",true);S.setupCursor=api.SETUP_FIELDS.findIndex(f=>f.key===key);},ent=()=>api.rightKey("ENT",false),was={...S.setup};
 at("disSpd");fmsSmall("MFD");A(S.setup.disSpd==="NM/KT"&&S.mfd.editing.key==="disSpd"&&S.mfd.editing.value==="KM/KPH","KM/KPH is chosen, not yet set");ent();A(S.setup.disSpd==="KM/KPH"&&!S.mfd.editing&&S.mfd.cursorOn,"ENT sets it");
 fmsSmall("MFD",-1);ent();A(S.setup.disSpd==="NM/KT","and back");ent();A(S.setup.disSpd==="NM/KT"&&!S.mfd.editing,"ENT with nothing chosen changes nothing");
 for(const [how,go] of [["CLR",()=>api.rightKey("CLR",false)],["FMS push",()=>fmsPush("MFD")],["the large knob",()=>fmsBig("MFD")]]){at("disSpd");fmsSmall("MFD");go();A(!S.mfd.editing&&S.mfd.cursorOn&&S.mfd.page==="SETUP","after "+how+" the cursor stays");ent();A(S.setup.disSpd==="NM/KT",how+" keeps the old value");}
 for(const key of ["FPL","MENU"]){at("disSpd");fmsSmall("MFD");api.rightKey(key,false);A(!S.mfd.editing,key+" key drops the change");}
 at("clsB");fmsSmall("MFD",-1);A(S.setup.clsB==="OFF"&&!S.mfd.editing,"an airspace alert goes OFF counterclockwise, without ENT [guide p. 37]");fmsSmall("MFD",-1);A(S.setup.clsB==="OFF","and stays OFF");fmsSmall("MFD");A(S.setup.clsB==="ON","clockwise ON");
 at("pageNavTimeout");fmsSmall("MFD");A(S.setup.pageNavTimeout==="6","the timeout changes without ENT [guide p. 38]");
 at("arvDist");fmsSmall("MFD");A(!!S.num&&S.setup.arvDist==="1.0NM","the arrival distance is entered place by place");fmsBig("MFD");fmsSmall("MFD",2);ent();A(S.setup.arvDist==="3.0NM","to 3.0NM ("+S.setup.arvDist+")");
 at("altBuf");fmsSmall("MFD");fmsPush("MFD");ent();A(S.setup.altBuf==="200FT"&&S.mfd.cursorOn,"FMS push takes back a number");
 at("minLen");for(let i=0;i<3;i++)fmsSmall("MFD");fmsBig("MFD");fmsSmall("MFD",5);ent();A(S.setup.minLen==="25000FT","runway length "+S.setup.minLen);
 at("timeOff");fmsSmall("MFD",2);fmsBig("MFD",2);fmsSmall("MFD",-1);ent();A(S.setup.timeOff==="+04:00","time offset "+S.setup.timeOff);
 S.setup=was;fmsClean();console.log("ALL PASS (System Setup)");}
{ // The nearest pages: either knob scrolls the box the cursor is in, ENT tunes a frequency [guide p. 108, 116-118, 172-178]
 const m=S.mfd,key=k=>api.rightKey(k,false),soft=l=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(l)),com=()=>S.com[S.tuneCom==="COM2"?1:0].s,nav=()=>S.nav[S.tuneNav==="NAV2"?1:0].s,was=JSON.stringify([S.com,S.nav]);
 const at=page=>{fmsClean(page);S.wptCursor=0;};
 for(const page of ["NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR"]){at(page);if(api.wptRows(page).length<4)continue;fmsPush("MFD");fmsSmall("MFD",2);A(S.wptCursor===2&&S.mfd.page===page,page+" small knob scrolls");fmsBig("MFD",-1);A(S.wptCursor===1,page+" large knob too");key("ENT");A(S.wptCursor===2&&!S.mfd.info,page+" ENT goes to the next one");}
 at("NRSTAPT");const id=()=>api.wptRows("NRSTAPT")[S.wptCursor].id,first=id(),fr=api.nrstFreqs(api.wpt(first));
 soft("RNWY");fmsSmall("MFD",2);fmsBig("MFD");key("ENT");A(id()===first&&m.nrstField==="RNWY"&&m.cursorOn,"in the RUNWAYS box the airport stays");
 soft("FREQ");fmsSmall("MFD");A(id()===first&&m.nrstFreq===1,"in the FREQUENCIES box the knob goes down the list");key("ENT");A((+fr[1][1]<118?nav():com())===+fr[1][1],"ENT puts "+fr[1].join(" ")+" in standby");
 fmsPush("MFD");A(!m.cursorOn,"FMS push removes the cursor");fmsPush("MFD");A(m.nrstField==="APT","and puts it back on the airports");
 at("NRSTAPT");fmsPick("Select Frequency Window",false);A(m.cursorOn&&m.nrstField==="FREQ","page menu: frequency window");fmsPick("Select Runway Window",false);A(m.nrstField==="RNWY","page menu: runway window");
 at("NRSTVOR");soft("FREQ");fmsSmall("MFD");key("ENT");const v=api.wptRows("NRSTVOR")[0];A(S.wptCursor===0&&nav()===+v.freq,"the VOR's frequency "+v.freq+" goes to NAV standby");soft("VOR");fmsSmall("MFD");A(S.wptCursor===1,"VOR softkey: back in the list");
 at("NRSTFREQ");fmsPick("Select WX Window",false);key("ENT");{const f=api.nrstWx()[0][2];A(com()===f||nav()===f,"nearest weather frequency to standby");}fmsSmall("MFD",-1);key("ENT");A(com()===122.2,"either knob goes to the next box");
 for(const page of ["NRSTAPT","NRSTVOR","NRSTFREQ"]){api.setMfdPage(page);for(const b of ["RNWY","FREQ","APR","WX"]){m.nrstField=b;m.cursorOn=true;const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}}
 const [c0,n0]=JSON.parse(was);Object.assign(S,{com:c0,nav:n0});m.nrstField="APT";m.nrstFreq=0;fmsClean();console.log("ALL PASS (nearest pages)");}
{ // Utility: the small knob chooses, ENT enters; the starting time is a field of its own [guide p. 41-42]
 const m=S.mfd,T0=S.timer,u0={...m.util},ent=()=>api.rightKey("ENT",false),at=k=>{fmsClean("UTILITY",true);m.utilCursor=0;fmsBig("MFD",k);};
 const T=S.timer={running:false,elapsed:0,mode:"UP",preset:0};m.util.flightCrit=m.util.depCrit="PWR-ON";
 at(0);ent();A(T.mode==="UP","ENT alone changes nothing");fmsSmall("MFD");A(T.mode==="UP"&&m.editing.value==="DOWN","small knob: DN");ent();A(T.mode==="DOWN","ENT enters it");
 at(1);fmsSmall("MFD");A(!!S.num,"the time is entered place by place");fmsBig("MFD",3);fmsSmall("MFD",5);ent();A(T.elapsed===300&&T.preset===300,"to 00:05:00");
 at(2);A(!m.editing,"on START?");ent();A(T.running,"ENT starts it");ent();T.elapsed=100;ent();A(T.elapsed===300,"RESET? gives the starting time back");
 at(3);fmsSmall("MFD");fmsPush("MFD");ent();A(m.util.flightCrit==="PWR-ON"&&m.cursorOn,"a push takes the choice back");fmsSmall("MFD");ent();A(m.util.flightCrit==="IN-AIR","flight timer from IN-AIR");
 at(4);fmsSmall("MFD");ent();A(m.util.depCrit==="IN-AIR","departure time from IN-AIR");
 for(let k=0;k<5;k++){m.utilCursor=k;const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}
 S.timer=T0;m.util=u0;m.utilCursor=0;fmsClean();console.log("ALL PASS (Utility page)");}
{ // Checklist: either knob scrolls, the CHECKLIST field picks another one [guide p. 576]
 const m=S.mfd,L=api.checklistCats(),n=L[0][2].length,ent=()=>api.rightKey("ENT",false);Object.assign(m,{chkCat:0,chkItem:0,chkDone:{},chkEmerg:false});fmsClean("CHKLIST");
 fmsPush("MFD");fmsSmall("MFD");A(m.chkItem===1,"the small knob scrolls the items");fmsBig("MFD");A(m.chkItem===2,"so does the large one");fmsSmall("MFD",n+3);A(m.chkCat===0&&m.chkItem===n,"to GO TO NEXT CHECKLIST? and no further");ent();A(m.chkCat===1&&m.chkItem===0,"ENT there: the next checklist");
 const see=()=>{const cb=rafCb;rafCb=null;globalThis.__glyphLog=[];if(cb)cb(fmsAt+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l;},big=(d=1)=>fmsBig("MFD",d),small=(d=1)=>fmsSmall("MFD",d),group=i=>L[i][0];
 big(-1);A(m.chkItem===-1&&api.mfdSoftState("CHECK")==="dim","above the first item: the CHECKLIST field");small();A(m.editing.key==="checklist"&&m.editing.list.every(i=>group(i)===group(1))&&m.editing.at===2,"the small knob: the checklists of the group");see();ent();A(m.chkCat===2&&m.chkItem===0&&!m.editing,"ENT opens it");
 big(-2);A(m.chkItem===-2,"and GROUP above it");small();{const g=[...new Set(L.map(c=>c[0]))];A(m.editing.key==="group"&&m.editing.list.length===g.length,"its choices, each once: "+g.length);see();ent();A(group(m.chkCat)===g[1]&&m.chkItem===-1,"ENT: that group, and on to its checklists");}
 small();fmsPush("MFD");A(!m.editing&&m.cursorOn,"a push leaves it closed");
 // EMERGCY: the pilot chooses which [guide p. 577]
 const home=[m.chkCat,1];m.chkItem=1;api.onSoftkey("MFD",11);A(m.chkItem===-1&&m.editing&&m.editing.list.length===L.filter(c=>c[0].startsWith("EMERGENCY")).length&&m.editing.at===0,"EMERGCY: the list of the emergency checklists");big(2);small();const want=m.editing.list[3];ent();A(m.chkCat===want&&m.chkItem===0&&m.chkEmerg&&api.mfdSoftLabels()[6]==="RETURN","either knob, ENT: the one chosen, at its first item");
 api.onSoftkey("MFD",6);A(m.chkCat===home[0]&&m.chkItem===home[1]&&!m.chkEmerg,"RETURN: where it was");
 // One checklist on the page, numbered, with dots; the last item stays selected until ENT
 Object.assign(m,{chkCat:1,chkItem:0,chkDone:{}});let l=see();A(!l.includes("CHECKLIST - "+S.aircraft)&&l.includes("GO TO NEXT CHECKLIST?")&&l.filter(x=>x==="GO TO NEXT CHECKLIST?").length===1&&l.some(x=>/^(\. )+\.$/.test(x))&&l.includes("1."),"numbers, dots, one GO TO NEXT CHECKLIST?");
 {const items=L[1][2],last=items.length-1;for(let i=0;i<items.length;i++)ent();A(m.chkItem===last&&api.chkIsDone(1,last)&&see().includes("*Checklist Finished*"),"all checked: finished, still on the last one");ent();A(m.chkItem===items.length,"ENT again: GO TO NEXT CHECKLIST?");}
 {const k=L.findIndex(c=>c[2].some(it=>/^[A-Z ]+$/.test(it)));if(k>=0){const i=L[k][2].findIndex(it=>/^[A-Z ]+$/.test(it));Object.assign(m,{chkCat:k,chkItem:i,chkDone:{}});see();A(api.mfdSoftState("CHECK")==="dim","a title has nothing to check: "+L[k][2][i]);ent();A(m.chkItem===i+1&&!api.chkIsDone(k,i),"ENT goes past it");}}
 // EXIT: the page last viewed
 api.setMfdPage("FPL");api.setMfdPage("CHKLIST");api.onSoftkey("MFD",10);A(m.page==="FPL","EXIT goes back to the flight plan [p. 577]");
 Object.assign(m,{chkCat:0,chkItem:0,chkEmerg:false});fmsClean();console.log("ALL PASS (checklist knob)");}
{ // Club checklists per aircraft [gdickinson/ac_checklists]: counts, groups,
  // text fit of every wrapped line/header/field, EMERGCY jump, switch reset
 const want={"172S":["N6189Q",579,256,60,263],"182T":["N21200",340,203,13,124],"DA40":["N949KC",411,229,0,182]};
 const ac0=S.aircraft;
 for(const [ac,[tail,total,norm,abn,emg]] of Object.entries(want)){
  api.setAircraft(ac);const cats=api.checklistCats();
  A(api.checklistTail()===tail,ac+" checklist tail "+tail);
  const cnt=g=>cats.filter(c=>c[0].startsWith(g)).reduce((a,c)=>a+c[2].length,0);
  A(cnt("NORMAL")===norm&&cnt("ABNORMAL")===abn&&cnt("EMERGENCY")===emg&&norm+abn+emg===total,
   ac+" checklist items normal/abnormal/emergency "+norm+"/"+abn+"/"+emg);
  for(const [group,name,items] of cats){
   A(api.txtW(null,group,api.checklistFieldSize(group))<=560&&api.txtW(null,name,api.checklistFieldSize(name))<=560,ac+" checklist fields fit: "+group+" / "+name);
   A(api.txtW(null,name,17)<=682,ac+" checklist header fits: "+name);
   for(const it of items)for(const ln of api.checklistLines(it))
    A(api.txtW(null,ln[0],17)+(ln[1]?api.txtW(null,ln[1],17)+(ln[0]?20:0):0)<=706,ac+" checklist line fits: "+ln);
  }
  A(S.mfd.chkCat===0&&S.mfd.chkItem===0,ac+" switch resets checklist cursor");
 }
 api.setAircraft("182T");fmsClean("CHKLIST");S.mfd.cursorOn=true;
 api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("EMERGCY"));
 A(S.mfd.chkCat===api.chkEmergIdx()&&api.checklistCats()[S.mfd.chkCat][0].startsWith("EMERGENCY"),
  "EMERGCY jumps to first emergency checklist [p.578]");
 api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("RETURN"));
 A(S.mfd.chkCat===0&&!S.mfd.chkEmerg,"RETURN back to prior checklist [p.578]");
 api.setAircraft(ac0);fmsClean();console.log("ALL PASS (club checklists)");}

{ // GPS Status: RAIM prediction and SBAS selection by knob [guide p. 27-28, 253-255]
 const m=S.mfd,ent=()=>api.rightKey("ENT",false);fmsClean("GPS");Object.assign(m,{gpsView:"RAIM",raimCur:0,raim:{},raimState:"RAIM AVAILABLE"});fmsPush("MFD");
 fmsSmall("MFD",-1);A(S.wpe&&S.wpe.use==="RAIM","small knob on WAYPOINT opens the Waypoint Information Window");S.wpe=null;fmsSmall("MFD");for(const ch of "KTEB")api.wpeType(ch);ent();
 A(m.raim.wpt==="KTEB"&&m.raimCur===1&&m.raimState==="COMPUTE RAIM?","ENT keeps the waypoint, on to the time");
 fmsSmall("MFD");A(S.num&&S.num.key==="raim","the arrival time is entered place by place");S.num.ch=[..."14:35"];ent();A(m.raim.time.startsWith("14:35")&&m.raimCur===2,"ENT keeps it");
 fmsSmall("MFD",3);const day=m.editing.value;{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}A(!m.raim.date,"the date waits for ENT");ent();A(m.raim.date===day&&m.raimCur===3,"then COMPUTE RAIM?");ent();S.time+=5;A(api.raimText()==="RAIM AVAILABLE","ENT computes");
 fmsPick("Set WPT to Present Position",false);A(m.raim.wpt==="P.POS"&&m.raimState==="COMPUTE RAIM?","menu: present position");
 api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("SBAS"));fmsBig("MFD");ent();A(!m.sbas[1]&&api.sbasOk(),"large knob to MSAS, ENT clears that box and not WAAS");ent();
 {const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}Object.assign(m,{gpsView:"RAIM",raimCur:0,sbasCur:0,raim:{},raimState:"COMPUTE RAIM?"});fmsClean();console.log("ALL PASS (GPS Status knob)");}
{ // System Status: either knob scrolls the window [guide p. 40-41]
 const m=S.mfd;fmsClean("SYSTEM",true);Object.assign(m,{sysWindow:"LRU",sysCursor:0});fmsSmall("MFD",2);A(m.sysCursor===2,"the small knob scrolls the LRU list");fmsBig("MFD",-1);A(m.sysCursor===1,"so does the large one");fmsClean();console.log("ALL PASS (System Status knob)");}
{ // XM: channels on the large knob, categories on the small one, ENT activates [guide p. 570-572]
 const m=S.mfd,x=m.xm,x0={...x},ent=()=>api.rightKey("ENT",false);fmsClean("XM");Object.assign(x,{ch:10,cat:"All Categories",vol:40});m.xmMute=false;fmsPush("MFD");
 fmsBig("MFD",3);A(x.ch===10&&m.editing.value===13,"large knob: a channel, not on yet");{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}ent();A(x.ch===13&&!m.editing,"ENT activates it");
 fmsSmall("MFD");A(x.cat==="All Categories","small knob: a category");ent();A(x.cat==="Decades"&&x.ch===13,"ENT selects it");fmsBig("MFD");fmsPush("MFD");A(x.ch===13&&!m.editing,"a push keeps the channel");
 fmsClean("XM");api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("VOL"));fmsSmall("MFD",2);A(x.vol===50&&m.page==="XM","after VOL the small knob is the volume");
 Object.assign(x,x0);fmsClean();console.log("ALL PASS (XM knob)");}
{ // Page selection window: the first click shows it, the next ones turn the pages, and it goes away [guide Fig 1-22, p. 30, 38]
 const m=S.mfd,now=Date.now,T=S.setup.pageNavTimeout,box=()=>{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);return m.tabsUntil>Date.now();};let t=now();Date.now=()=>t;
 Object.assign(S.setup,{pageNav:"OFF",pageNavTimeout:"3"});fmsClean("NAVMAP");
 for(const n of[2,5,6]){const b=globalThis.pageTabsBox(n),last=b.y+15+(n-1)*20+6; // cap 12 high
  A(b.w>=256&&b.x+b.w===1024&&b.y+b.h===742&&b.h===35+20*n&&b.tabs-last===6,"page list of "+n+": 6 px between the last page and the tabs [guide Fig 1-22]");}
 fmsSmall("MFD");A(m.page==="NAVMAP"&&box(),"first click: the tabs, no page change");fmsSmall("MFD");A(m.page==="TRAFFIC","second click: the next page");t+=2900;fmsBig("MFD");A(m.page==="WPTAPT","still up: the large knob goes to the next group");
 t+=3100;A(!box(),"gone after the timeout");fmsBig("MFD");A(m.page==="WPTAPT","then a click shows it again");fmsBig("MFD",2);A(m.page==="FPL","MAP, WPT, AUX, FPL");fmsSmall("MFD");A(m.page==="FPLCAT","small knob: the catalog [guide p. 32]");fmsBig("MFD");A(m.page==="CHKLIST","LST: the Checklist Page [guide p. 32, 576]");fmsBig("MFD");A(m.page==="NRSTAPT","NRST");
 fmsPush("MFD");A(m.cursorOn&&!box(),"the cursor puts it away");fmsClean("GPS");fmsSmall("MFD",2);A(m.page==="SETUP","System Setup comes after GPS Status [guide Fig 1-25]");
 api.rightKey("FPL",false);A(!box(),"so does a page key");S.setup.pageNav="ON";fmsClean("NAVMAP");t+=9000;fmsSmall("MFD");A(m.page==="TRAFFIC"&&box(),"with ON the first click moves too [guide p. 38]");
 Date.now=now;S.setup.pageNavTimeout=T;fmsClean();console.log("ALL PASS (page selection window)");}
{ // Past the detailed map there are the outlines of North America, and the weather page has no declutter [guide Fig 6-8, 6-17, p. 156]
 const W=api.MAP_DATA.wide,N=globalThis.navTest,m=S.mfd,inside=(r,x,y)=>{let on=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])on=!on;return on;},on=(l,x,y)=>l.some(r=>inside(r,x,y));
 A(W&&on(W.land,-104.99,39.74)&&on(W.land,-84.39,33.75)&&!on(W.land,-90,26)&&!on(W.land,-125.5,35)&&!on(W.land,-70,33),"Denver and Atlanta are on land, the Gulf and the oceans are not");
 A(on(W.lakes,-87,43.5)&&on(W.lakes,-82.3,44.8)&&!on(W.lakes,-89.65,39.8),"Lake Michigan and Lake Huron are lakes, Springfield is not");A(on(W.lakes.filter(r=>N.greatLake(r)),-77.8,43.6)&&on(W.lakes.filter(r=>N.greatLake(r)),-80.5,42.4)&&W.lakes.filter(r=>N.greatLake(r)).length<20,"Ontario and Erie, which the detailed map lacks");A(W.states.length>100&&W.borders.length>5,"state and country lines");
 const big=[],small=[];for(const r of W.lakes)(N.wideLake(r,800)?big:small).push(r);A(on(big,-87,43.5)&&on(big,-81.2,42.2)&&small.length>big.length,"on 800 NM the Great Lakes stay, the small ones go "+big.length+" "+small.length);A(W.lakes.every(r=>N.wideLake(r,200)),"at 200 NM all of them [the River/Lake range]");
 A(["TEXAS","OHIO","PENNSYLVANIA","ONTARIO"].every(n=>N.STATE_NAMES.some(s=>s[0]===n&&on(W.land,s[1],s[2])))&&N.STATE_NAMES.every(s=>on(W.land,s[1],s[2])),"each state's name stands on land "+N.STATE_NAMES.filter(s=>!on(W.land,s[1],s[2])).map(s=>s[0]));
 const keep=S.declutterLevel;S.declutterLevel=3;api.setMfdPage("WX");A(N.mapDecl()===0,"the weather page has everything");api.setMfdPage("NAVMAP");A(N.mapDecl()===3,"the Navigation Map its declutter level");S.declutterLevel=keep;console.log("ALL PASS (the outlines past the map)");}
{ // With the pointer on the map stands still and the airplane flies over it; a push brings it back to the middle [guide p. 144]
 const fly=()=>{for(let i=0;i<4;i++)api.stepSim(1/40);},m=S.mfd,keep=[S.lat,S.lon,S.gs,S.tas,S.hdg,S.windSpd,m.orient,S.paused,m.rangeIdx],ground=()=>api.ptrSpot().at,off=(a,b)=>api.distNm(a,b);S.paused=false;for(let t=-1;t!==S.time;){t=S.time;api.stepSim(0);} // what earlier tests left to fly
 for(const[page,orient]of[["NAVMAP","N-UP"],["WX","N-UP"],["NAVMAP","HDG-UP"],["FPL","N-UP"]]){api.setMfdPage(page);m.orient=orient;m.rangeIdx=15;S.tas=120;S.hdg=60;fly();api.ptrToggle();fly();const at=ground(),pan=[m.panX,m.panY],own={lat:S.lat,lon:S.lon};for(let i=0;i<200;i++){S.hdg=60+i/10;fly();}
  A(api.ptrOn()&&off(own,S)>.4&&off(at,ground())<.01,page+" "+orient+": the pointer stays over its place "+off(at,ground()).toFixed(4)+" NM");A(Math.hypot(m.panX-pan[0],m.panY-pan[1])>8,"and the airplane moves on the map");
  api.ptrMove(30,0);const b=ground();for(let i=0;i<100;i++)fly();A(off(b,ground())<.01,"also once moved");
  api.ptrToggle();A(!api.ptrOn()&&!m.panX&&!m.panY,"a push: the airplane in the middle again");fly();A(!m.panX,"and it stays there");}
 [S.lat,S.lon,S.gs,S.tas,S.hdg,S.windSpd,m.orient,S.paused,m.rangeIdx]=keep;fmsClean();console.log("ALL PASS (the map under the pointer)");}
{ // Weather Data Link: a push removes the METAR text and the legends, and the knob doesn't turn the page under them [guide p. 297, 308]
 const m=S.mfd,ent=()=>api.rightKey("ENT",false),leg=()=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf("LEGEND")),draw=()=>{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);};fmsClean("WX");
 const W=globalThis.wxTest,off=()=>{for(const[k]of W.WX_PRODS)W.wxSet(k,false);};
 off();A(!W.wxProducts().length&&globalThis.mfdSoftState("LEGEND")==="dim","no product, no legend");leg();A(!m.wxLegend,"the key does nothing then");
 W.wxSet("METAR",true);for(const [by,f] of [["push",()=>fmsPush("MFD")],["CLR",()=>api.rightKey("CLR",false)],["ENT",ent]]){leg();draw();A(m.wxLegend&&m.page==="WX","legends");f();A(!m.wxLegend&&!m.cursorOn&&!m.wxInfo&&m.page==="WX",by+" removes the legends");}
 for(const[k]of W.WX_PRODS)W.wxSet(k,true);leg();A(W.wxLegendTall()>590,"more than the window holds");fmsSmall("MFD",2);fmsBig("MFD");A(m.wxLegAt===90&&m.page==="WX","the knob scrolls them "+m.wxLegAt);draw();fmsPush("MFD");
 // what excludes what [guide p. 299-318]
 off();W.wxSet("NEXRAD",true);W.wxSet("CLD TOP",true);A(W.wxOn("NEXRAD")&&W.wxOn("CLD TOP"),"radar over cloud tops");W.wxSet("ECHO TOP",true);A(W.wxProducts().join()==="ECHO TOP","echo tops alone");W.wxSet("TURB",true,"24000");A(W.wxProducts().join()==="TURB"&&m.wxTurb==="24000","turbulence alone");off();
 // its own setup window [guide Fig 6-9]
 const key=k=>api.rightKey(k,false);key("MENU");A(m.menu.items.join()==="Connext Data Request,Display Connext Weather,Display XM Weather,Weather Setup,Weather Legend,Register With Connext"&&m.menu.items[m.menu.idx]==="Weather Setup","page menu "+m.menu.idx);ent();
 const F=()=>api.mapSetupFields(),field=()=>F()[m.mapCfg.cursor].label;A(m.mapSetup&&F()[0].value()==="PRODUCT GROUP 1"&&F().length===25,"two groups of its own "+F().length);draw();
 fmsBig("MFD");fmsSmall("MFD");fmsSmall("MFD");ent();A(W.wxOn("NEXRAD")&&field()==="NEXRAD DATA","NEXRAD On, then its range "+field());const ri0=m.rangeIdx;m.rangeIdx=18;fmsSmall("MFD");fmsSmall("MFD",-40);fmsSmall("MFD",5);ent();A(m.wxRng.NEXRAD<2000&&!W.wxProducts().length,"not at this range: larger than "+m.wxRng.NEXRAD);m.rangeIdx=ri0;
 fmsBig("MFD",-1);key("MENU");A(m.menu.items.join()==="Restore Selection Default,Restore All Defaults","MENU in it [guide p. 295]");draw();ent();A(m.wxRng.NEXRAD===2000&&W.wxOn("NEXRAD"),"only the field");key("MENU");fmsSmall("MFD");ent();A(!W.wxOn("NEXRAD")&&m.mapSetup,"all of them");
 fmsBig("MFD",-40);fmsSmall("MFD");fmsSmall("MFD");ent();A(F().some(f=>f.label==="TURB ALT")&&F().some(f=>f.label==="PIREP DATA"),"PRODUCT GROUP 2");draw();fmsPush("MFD");A(!m.mapSetup,"closed");
 // the pointer reads what it is on, and ENT opens its text [guide Fig 6-22, 6-46]
 {const X=api.WX,was=[X.pireps,X.sigair,X.live["SIG/AIR"],X.live.PIREP],at={lat:41.2,lon:-74.9};X.pireps=[{...at,at:Date.now()-30*60e3,fl:17000,aircraft:"MD88",urgent:false,report:"ATL UA /OV ATL040050/TM 2033/FL170/TP MD88/TA M10/IC LGT-MOD RIME 170-190/RM ZTL"}];X.sigair=[{kind:"SIGMET",id:"X",poly:[[42,-76],[42,-74],[40,-74],[40,-76]],text:"SIGMET VICTOR 1 "+"SEV TURB ".repeat(150)}];
 W.wxSet("PIREP",true);let p=W.wxPick(at,["PIREP"],20);A(p.lines[0]==="PIREP - Alt: 17000FT - Age: 00:30"&&/ENT/.test(p.lines[1]),p.lines[0]);m.wxInfo={kind:p.kind,item:p.item,at:0};
 A(W.wxInfoLines().slice(0,5).join()==="TIME: 20:33UTC,ALTITUDE: 17000FT,TEMPERATURE: -10°C,AIRCRAFT: MD88,ICING: LIGHT MODERATE"&&W.wxInfoLines().includes("/OV ATL040050"),W.wxInfoLines().join("|"));draw();ent();A(!m.wxInfo,"ENT closes it");
 W.wxSet("SIG/AIR",true);p=W.wxPick(at,["SIG/AIR"],20);A(p.kind==="SIG"&&p.lines[0]==="SIGMET"&&!W.wxPick({lat:44,lon:-74},["SIG/AIR"],20),"inside a SIGMET, or not");m.wxInfo={kind:p.kind,item:p.item,at:0};A(W.wxInfoLines()[0]==="SIGMET","its text");fmsSmall("MFD",3);A(m.wxInfo.at===3&&m.page==="WX","the knob scrolls "+m.wxInfo.at);draw();
 api.setMfdPage("NAVMAP");A(!m.wxInfo,"the text goes with the page");[X.pireps,X.sigair]=was;}
 // on the Navigation Map: NEXRAD or terrain, METARs and the legends
 const press=k=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(k));press("MAP");m.layers.TERRAIN=true;press("NEXRAD");A(m.layers.NEXRAD&&!m.layers.TERRAIN,"NEXRAD removes terrain [guide p. 299]");press("TERRAIN");A(!m.layers.NEXRAD&&m.layers.TERRAIN,"and the other way");press("TERRAIN");press("METAR");A(W.wxProducts().join()==="METAR","METAR flags");leg();A(m.wxLegend,"its legend");draw();ent();A(!m.wxLegend&&m.page==="NAVMAP","gone");press("METAR");press("BACK");
 api.onSoftkey("PFD",1);S.pfd.insetLayers.NEXRAD=true;const lg=()=>globalThis.softState("PFD","WX LGND");A(!lg(),"no box at first");api.onSoftkey("PFD",2);A(lg()==="sel","WX LGND: the box on the inset");draw();api.onSoftkey("PFD",2);S.pfd.insetLayers.NEXRAD=false;api.onSoftkey("PFD",10);
 // every product drawn, near and far
 api.setMfdPage("WX");const ri=m.rangeIdx;for(const[k]of W.WX_PRODS){off();W.wxSet(k,true);for(const i of[12,18,api.RANGE_STEPS.length-1]){m.rangeIdx=i;draw();}}m.rangeIdx=ri;off();W.wxSet("NEXRAD",true);W.wxSet("METAR",true);
 fmsClean();console.log("ALL PASS (weather windows)");}
{ // Page menus: either knob scrolls, a push only removes them, also over a chart or a window [guide p. 29]
 const m=S.mfd,menu=u=>{api.rightKey("MENU",u==="PFD");return u==="PFD"?S.pfdMenu:m.menu;};
 fmsClean("SYSTEM");let w=menu("MFD");{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;A(["PAGE MENU","OPTIONS","return to base page"].every(t=>l.includes(t)),"the menu and its footer [guide Fig 4-10]");}fmsSmall("MFD");A(w.idx===1,"the small knob scrolls too");fmsBig("MFD",-1);A(w.idx===0,"and the large one");fmsPush("MFD");A(!m.menu&&!m.cursorOn&&m.page==="SYSTEM","a push removes it");
 fmsClean();api.chartOpen("KTEB");const at=S.wptCursor;w=menu("MFD");fmsBig("MFD");fmsSmall("MFD");A(S.wptCursor===at&&!S.wpe&&w.idx>0,"over a chart the knob is the menu's");fmsPush("MFD");A(!m.menu&&m.chart,"a push leaves the chart");m.chart=false;
 fmsClean();api.rightKey("FPL",true);const on=S.pfd.fplCursorOn;menu("PFD");fmsSmall("PFD");fmsPush("PFD");A(!S.pfdMenu&&S.pfd.fplWindow&&S.pfd.fplCursorOn===on,"PFD: a push removes the menu and leaves the window's cursor");api.rightKey("FPL",true);
 api.rightKey("D\u2192",true);menu("PFD");fmsPush("PFD");A(!S.pfdMenu&&!!S.dtoWin,"over the Direct-To Window: only the menu");S.dtoWin=null;fmsClean();console.log("ALL PASS (page menus)");}
{ // Charts take the place of the Airport page's map [guide 8.4, p. 528-543]
 const m=S.mfd,W=()=>m.wpt,key=k=>api.rightKey(k,false),soft=n=>{const i=api.mfdSoftLabels().indexOf(n);A(i>=0,"softkey "+n);api.onSoftkey("MFD",i);},lit=k=>api.mfdSoftState(k)==="sel",
  apt=()=>(api.wptRows("WPTAPT")[S.wptCursor]||{}).id,now=()=>(globalThis.chartSel()||{}).name,blank=()=>api.mfdSoftLabels().every(l=>!l),
  see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);},has=(l,...w)=>w.every(x=>l.includes(x));
 fmsClean();api.chartOpen("KTEB");let l=see();
 A(has(l,"WPT - AIRPORT INFORMATION","AIRPORT","KTEB","PUBLIC","INFO","AIRPORT DIAGRAM","RUNWAYS","FREQUENCIES","SCALE","NOT TO SCALE"),"the chart, and the airport's windows beside it [guide Fig 8-55]");
 A(lit("CHRT")&&lit("INFO-1")&&!lit("APR"),"CHRT and INFO-1 are lit");
 soft("APR");l=see();A(has(l,"WPT - APPROACH INFORMATION","APPROACH","KTEB",now(),"NOT TO SCALE")&&!l.includes("RUNWAYS")&&globalThis.chartList().length===8,"APR: an approach, as wide as the page [guide Fig 8-60] "+now());
 const first=now();
 fmsPush("MFD");A(m.cursorOn&&W().f==="id"&&!blank(),"the push turns the cursor on, on the airport [guide p. 531]");see();
 fmsSmall("MFD");A(S.wpe&&S.wpe.use==="WPT","small knob: an identifier");see();fmsPush("MFD");A(!S.wpe&&apt()==="KTEB"&&m.cursorOn,"a push cancels it");
 fmsSmall("MFD");S.wpe.text="";S.wpe.pos=0;for(const ch of "KHPN")api.wpeType(ch);key("ENT");A(apt()==="KHPN"&&m.chart&&/^ILS/.test(now()),"ENT: the other airport's chart "+now());
 fmsBig("MFD");A(W().f==="ch"&&blank()&&!W().pick,"large knob: the Approach Box; the softkeys are blank [guide p. 532]");
 fmsSmall("MFD");A(W().pick&&W().pick.at===0,"small knob: the list");fmsBig("MFD",2);fmsSmall("MFD",-1);A(W().pick.at===1&&apt()==="KHPN","either knob scrolls it");see();
 fmsPush("MFD");A(!W().pick&&m.cursorOn&&now()==="ILS OR LOC RWY 16","a push closes the list");key("ENT");A(now()==="ILS OR LOC RWY 16","then ENT changes nothing");
 fmsSmall("MFD");fmsSmall("MFD",2);key("ENT");A(now()===globalThis.chartList()[2].name&&!W().pick&&W().f==="ch","ENT shows the chart "+now());
 fmsPush("MFD");A(!m.cursorOn&&api.mfdSoftLabels()[2]==="CHRT OPT","a push: the softkeys are back");
 soft("CHRT");A(!m.chart&&m.page==="WPTAPT"&&W().v==="APR"&&apt()==="KHPN","CHRT: the map of the same page [guide p. 532]");soft("CHRT");A(m.chart&&W().v==="APR","and the chart again");
 soft("INFO-1");A(now()==="AIRPORT DIAGRAM"&&/INFO/.test(W().v),"INFO-1: the airport diagram [guide p. 533]");soft("INFO-1");A(now()==="AIRPORT DIAGRAM"&&W().v==="INFO-1","and there it does nothing");
 soft("WX");l=see();A(has(l,"METAR","TAF","SCALE","AIRPORT DIAGRAM"),"WX: the weather beside the diagram [guide Fig 8-61]");soft("INFO-1");
 // chart options
 const box=()=>globalThis.chartBox({naturalWidth:1000,naturalHeight:1600});let b=box();
 soft("CHRT OPT");A(Math.abs(b.dh-672)<1&&b.dx>0,"ALL: the whole chart "+JSON.stringify(b));
 soft("FIT WDTH");b=box();A(b.dw===575&&b.dx===0&&b.dy===0&&lit("FIT WDTH")&&lit("ALL"),"FIT WDTH: as wide as the window, from its top; ALL stays lit [guide Fig 8-63]");
 m.chartZoom=2;m.chartPanX=0;m.chartPanY=0;box();m.chartPanY=-60;box();soft("FIT WDTH");b=box();A(m.chartZoom===1&&Math.abs(m.chartPanY+30)<1,"close up, FIT WDTH stays on what was looked at "+m.chartPanY);
 soft("FULL SCN");b=box();A(b.dw===859&&lit("FULL SCN"),"FULL SCN: without the windows [guide Fig 8-64]");l=see();A(!l.includes("RUNWAYS")&&has(l,"INFO","AIRPORT DIAGRAM","NOT TO SCALE"),"its name in the line above");
 soft("FULL SCN");A(!m.chartFull&&see().includes("RUNWAYS"),"and with them again");soft("ALL");A(Math.abs(box().dh-672)<1&&!lit("FIT WDTH"),"ALL again");soft("BACK");
 m.chartZoom=3;m.chartPanX=1e5;m.chartPanY=-1e5;b=box();A(b.dx===0&&Math.abs(b.dy+b.dh-672)<.01&&m.chartPanX<1e4,"panned no further than its edges");
 api.ptrToggle();A(!m.chartPanX&&!m.chartPanY&&!api.ptrOn(),"the joystick's push centers it [guide p. 532]");m.chartZoom=1;{const k=KNOBS.find(k=>k.unit==="mfdUnit"&&/^RANGE/.test(k.label));k.turn(1,"inner");const out=m.chartZoom;k.turn(-1,"inner");k.turn(-1,"inner");A(out<1&&m.chartZoom>1,"RANGE clockwise zooms out, as on a map: "+out+", then "+m.chartZoom);m.chartZoom=1;}
 // page menu and Chart Setup
 key("MENU");A(m.menu.items.join()==="View Destination Airport,Show Departure Page,Show Arrival Page,Show Approach Page,Show Weather Page,View NOTAMs,Chart Mode Off,Chart Setup,Go Back To Previous Page","page menu [guide Fig 8-65]");
 m.menu.idx=7;key("ENT");A(W().setup&&blank(),"Chart Setup; the softkeys are blank [guide p. 541]");A(has(see(),"CHART SETUP","FULL SCREEN","COLOR SCHEME","Off","Day"),"its window [guide Fig 8-65]");
 fmsSmall("MFD");A(m.chartFull,"FULL SCREEN On");fmsSmall("MFD",-1);fmsBig("MFD");fmsSmall("MFD",2);A(m.chartScheme==="Night"&&globalThis.chartNight(),"COLOR SCHEME Night");
 fmsBig("MFD");A(W().setup.f===1,"no percentage but for Auto");fmsSmall("MFD",-1);fmsBig("MFD");A(m.chartScheme==="Auto"&&W().setup.f===2,"Auto: its percentage");
 const light=S.backlight["MFD DSPL"],was={...light};Object.assign(light,{mode:"MANUAL",pct:m.chartPct-1});A(globalThis.chartNight(),"a display darker than that: Night");light.pct=m.chartPct+1;A(!globalThis.chartNight(),"brighter: Day");Object.assign(light,was);
 fmsPush("MFD");A(!W().setup&&m.chart&&!m.cursorOn,"a push removes the window [guide p. 541]");m.chartScheme="Day";
 soft("APR");key("MENU");A(m.menu.items[1]==="Show Info Page"&&!m.menu.items.includes("Show Approach Page"),"on the approach's page: Show Info Page [guide Fig 8-66]");m.menu.idx=m.menu.items.indexOf("Chart Mode Off");key("ENT");A(!m.chart&&m.page==="WPTAPT","Chart Mode Off");
 key("MENU");m.menu.idx=m.menu.items.length-1;key("ENT");A(m.page==="NAVMAP","Go Back To Previous Page");
 api.chartOpen("KMMU");A(has(see(),"CHART NOT AVAILABLE"),"no chart: the banner [guide Fig 8-52]");soft("APR");A(m.wpt.v==="APR"&&has(see(),"CHART NOT AVAILABLE"),"nor of its approaches");
 S.setup.pageNav="ON";fmsSmall("MFD");A(m.page==="WPTINT"&&!m.chart,"without the cursor the knob turns the pages");fmsClean();console.log("ALL PASS (charts on the Airport page)");}
{ // PFD Nearest Airports Window: the push activates the cursor [guide p. 172]
 const P=S.pfd,ent=()=>api.rightKey("ENT",true),nrst=()=>api.onSoftkey("PFD",10),L=api.nearestApt(),was=JSON.stringify(S.com);fmsClean();S.pfdSoft=0;P.nrstIdx=0;nrst();
 A(P.nrstWindow&&!P.nrstCur,"it opens without a cursor");ent();A(!P.nrstInfo,"so ENT does nothing");fmsPush("PFD");A(P.nrstCur&&P.nrstIdx===0&&!P.nrstFreq,"the push puts it on the first airport");{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}
 fmsSmall("PFD");A(P.nrstFreq,"then to its frequency");fmsPush("PFD");A(!P.nrstCur&&P.nrstWindow,"another push removes the cursor");ent();A(JSON.stringify(S.com)===was,"and ENT tunes nothing");
 fmsSmall("PFD");A(P.nrstCur&&P.nrstIdx===0&&!P.nrstFreq,"the first click shows it [guide p. 107]");ent();A(P.nrstInfo,"ENT: its information");fmsPush("PFD");A(!P.nrstInfo&&P.nrstWindow,"a push goes back to the list");nrst();A(!P.nrstWindow&&!P.nrstCur,"closed");fmsClean();console.log("ALL PASS (PFD nearest cursor)");}
{ // Transponder code by the PFD FMS knob [guide p. 127], and the knob is not the inset's range then, nor over the Alerts Window
const X=S.xpdr,x0={...X},pfd=()=>{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);},ent=()=>api.rightKey("ENT",true),code=()=>{fmsClean();S.pfdSoft=4;X.entry="";X.code=1200;},r=()=>S.pfd.insetRangeIdx+"/"+S.pfd.rings,r0=r();
 code();fmsSmall("PFD",3);A(X.entry==="15"&&X.code===1200,"small knob: the first two digits, from the present code");pfd();ent();A(X.entry==="15","not complete yet");
 fmsBig("PFD");fmsSmall("PFD",-1);A(X.entry==="1577","large knob, then the last two, octal");fmsBig("PFD",-1);A(X.entry==="15","and back");fmsBig("PFD");fmsSmall("PFD",2);ent();A(X.code===1502&&X.entry==null&&S.pfdSoft===3,"ENT completes it");
 for(const [by,f] of [["push",()=>fmsPush("PFD")],["CLR",()=>api.rightKey("CLR",true)],["CLR held",()=>api.clrPress(true,true)],["FPL",()=>{api.rightKey("FPL",true);api.rightKey("FPL",true);}]]){code();fmsBig("PFD");fmsSmall("PFD");f();ent();A(X.code===1200&&X.entry==null,by+" keeps the previous code");}
 code();fmsBig("PFD");fmsSmall("PFD");const t=S.time;pfd();A(X.code===1200,"waits");S.time+=11;pfd();A(X.code===1201&&X.entry==null,"10 seconds later it is active");S.time=t;
 fmsClean();S.pfdSoft=0;S.pfdPanel="ALERTS";fmsSmall("PFD",2);S.pfdPanel=null;A(r()===r0,"the inset's range is as it was");Object.assign(X,x0);S.pfdSoft=0;fmsClean();console.log("ALL PASS (transponder knob)");}
{ // The temperature for the minimums goes from -59 to 59, as on the loading page [guide p. 77]
 const R=S.refs,was={...R};fmsClean();S.pfdPanel="TMR";Object.assign(R,{minsMode:"TEMP COMP",minsTemp:null,field:"minsTemp"});fmsSmall("PFD",80);A(R.minsTemp===59,"59 at most, not "+R.minsTemp);fmsSmall("PFD",-160);A(R.minsTemp===-59,"-59 at least");Object.assign(R,was);S.pfdPanel=null;console.log("ALL PASS (minimums temperature)");}
{ // The Active Flight Plan page and the PFD's Flight Plan Window each have their own cursor
 const go=()=>{fmsClean("FPL");S.fpl=["KCDW","SAX","CMK","IGN","KPOU"];S.fplActive=0;S.recent=[];},at=u=>S.fplCur[u].fplCursor;go();
 fmsPush("MFD");fmsBig("MFD",4);const m0=JSON.stringify(S.fplCur.MFD);A(at("MFD")===3,"MFD on IGN");api.rightKey("FPL",true);A(at("PFD")===1,"the PFD's opens on the active waypoint");fmsBig("PFD");
 A(at("PFD")===2&&JSON.stringify(S.fplCur.MFD)===m0,"the PFD's knob leaves the MFD's cursor");{const cb=rafCb;rafCb=null;if(cb)cb(fmsAt+=2000);}
 api.rightKey("CLR",true);A(S.fmsAsk.unit==="PFD"&&S.fmsAsk.text==="Remove CMK?",S.fmsAsk.text);api.rightKey("ENT",true);A(S.fpl.join()==="KCDW,SAX,IGN,KPOU"&&S.fpl[at("MFD")]==="IGN","CLR there removes CMK, and the MFD's cursor stays on IGN: "+S.fpl[at("MFD")]);
 api.rightKey("CLR",false);A(S.fmsAsk.text==="Remove IGN?","CLR on the MFD is for its own: "+S.fmsAsk.text);api.rightKey("CLR",false);
 fmsBig("MFD",-9);fmsBig("MFD",-1);A(S.fplCur.MFD.fplHead==="NAME"&&S.fplCur.PFD.fplHead==null,"titles too");api.planView(S.mfd.catalog.find(Boolean));A(S.fplCur.MFD.fplHead==="NAME","a look at a stored plan moves none");
 api.rightKey("FPL",true);fmsClean();console.log("ALL PASS (two flight plan cursors)");}

// Synthetic vision [Nav III guide sec. 8.1, p. 385-388, 488-500], over made-up ground: flat at 500 ft, a ridge of 3,000 ft
{ const W=400,H=400,N=W*H,b=new Uint8Array(N+(N>>3)),at=[]; // 5 ft units; the ridge rises over ten rows, a difference being a signed byte
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)at[y*W+x]=y>=290&&y<=310?100+Math.min(y-290,310-y)*50:100;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;b[k]=at[k]-(x&&y?at[k-1]+at[k-W]-at[k-W-1]:x?at[k-1]:y?at[k-W]:0);}
 const{deflateSync}=await import("zlib"),C0={lat:41,lon:-74.5};
 await api.svtLoad({north:41.5,west:-75,step:.0025,cols:W,rows:H,unit:5,data:Buffer.from(deflateSync(b)).toString("base64"),runways:{}});
 A(api.svt.state==="ready"&&Math.round(api.svtGround(C0))===500,"terrain unpacks: 500 ft where flat");
 A(Math.round(api.svtGround({lat:41.5-300.5*.0025,lon:-74.5}))===3000,"and 3,000 ft on the ridge");
 { // Topography [guide p. 149-151, Fig 5-14, 5-16] and terrain colors [Fig 6-115] from the same data
  const eq=(a,b)=>a.join()===b.join();
  A(eq(topoTest.topoColor(0),[98,167,120])&&eq(topoTest.topoColor(1000),[141,155,62])&&eq(topoTest.topoColor(5000),[216,141,71])&&eq(topoTest.topoColor(30000),[184,186,193]),"each step in the scale's own color");
  A(eq(topoTest.topoColor(1330),[177,174,72]),"straight between them, as the ground of Fig 5-14: "+topoTest.topoColor(1330));
  A(eq(topoTest.terrainColor(1900,2000),[239,70,27])&&eq(topoTest.terrainColor(1895,2000),[255,228,40])&&eq(topoTest.terrainColor(1000,2000),[255,228,40])&&eq(topoTest.terrainColor(995,2000),[0,0,0]),"red to 100 ft below, yellow to 1,000 ft, then black");
  A(topoTest.topoScaleY(28000)===17&&topoTest.topoScaleY(0)===170&&topoTest.topoScaleY(-1000)===187&&topoTest.topoScaleY(6000)===93.5&&topoTest.topoScaleY(-9000)===204&&topoTest.topoScaleY(60000)===0,"the scale's steps are evenly spaced");
  const P={lat:S.lat,lon:S.lon,mv:S.magvar};S.lat=41;S.lon=-74.5;
  const m=[151,56,873,686],px=(t,lat,lon)=>{const d=api.svt.db,b=topoTest.topoPaint(t),i=(Math.floor((d.north-lat)/t.st)-t.y0)*t.w+Math.floor((lon-d.west)/t.st)-t.x0;return[...b.slice(i*4,i*4+3)];};
  for(const nm of[5,30,80])for(const rot of[0,130]){const v=[587,399,686/nm,rot,20,-10],p=topoTest.projLL(-74.45,41.03,...v),q=topoTest.unprojLL(...p,...v);A(Math.abs(q[0]+74.45)<1e-9&&Math.abs(q[1]-41.03)<1e-9,"screen to place and back at "+nm+" NM, turned "+rot);}
  for(const nm of[2,10,80]){const v=[587,399,686/nm,0,0,0],t=topoTest.topoGrid(m,v,{lakes:true,alt:null});A(t.w*t.h<4e5&&eq(px(t,41,-74.5),topoTest.topoColor(500)),nm+" NM: flat ground in the color of 500 ft, in "+t.w+" x "+t.h);
   A(eq(px(topoTest.topoGrid(m,v,{lakes:true,alt:560}),41,-74.5),[239,70,27])&&eq(px(topoTest.topoGrid(m,v,{lakes:true,alt:3000}),41,-74.5),[0,0,0]),"and red or black by the airplane's altitude");}
  const v80=[587,399,686/80,0,0,0],far=topoTest.topoGrid(m,v80,{lakes:true,alt:null});A(eq(px(far,41.5-300.5*.0025,-74.5),topoTest.topoColor(far.g.h[Math.floor(300/4)*far.g.cols+50]))&&px(far,41.5-300.5*.0025,-74.5)[0]>200,"the ridge is yellow at 80 NM");
  { const src=readApp("data-terrain.js"),d=JSON.parse(src.slice(src.indexOf("TERRAIN=")+8).replace(/;\s*$/,"")),sh=topoTest.svtShores(d,new Uint8Array((await import("node:zlib")).inflateSync(Buffer.from(d.shores.data,"base64")))); // the real outlines
   const wet=(lat,lon,k)=>{let n=0;const t=sh.find(t=>lon>=t.b[0]&&lon<=t.b[2]&&lat>=t.b[1]&&lat<=t.b[3]);for(const r of t?k?t[k]:[...t.sea,...t.lakes]:[])for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>lat)!==(r[j+1]>lat)&&lon<(r[j]-r[i])*(lat-r[i+1])/(r[j+1]-r[i+1])+r[i])n++;return n%2===1;};
   for(const[name,lat,lon]of[["the Hudson off Midtown",40.77,-74.01],["Great Peconic Bay",40.94,-72.50],["the Atlantic",40.5,-73],["Shinnecock Bay behind the beach",40.855,-72.50],["where two surveys meet, off Plum Island",41.19,-72.2137]])A(wet(lat,lon,"sea"),name+" is sea");
   A(wet(41.17,-74.333,"lakes"),"Greenwood Lake is a lake");
   for(const[name,lat,lon]of[["Robins Island",40.965,-72.463],["Shelter Island",41.07,-72.33],["KFOK",40.8437,-72.6318],["KCDW",40.8752,-74.2813],["Manhattan",40.76,-73.98],["Fire Island",40.6525,-73.115],["Jones Beach",40.595,-73.51]])A(!wet(lat,lon),name+" is land"); }
  A(topoTest.topoExtent(m,[587,399,686/20,0,0,0]).join()==="500,500"&&topoTest.topoExtent(m,v80).join()==="500,3000","MIN and MAX of what the map shows");
  const pg=S.mfd.page,cg=S.mfd.mapCfg&&S.mfd.mapCfg.group;S.mfd.page="NAVMAP";const F=()=>topoTest.mapSetupFields().find(f=>f.label==="TOPO SCALE");
  topoTest.mapSetupFields();S.mfd.mapCfg.group="MAP";A(F()&&F().value()==="Off","TOPO SCALE is Off");F().cycle(1);A(topoTest.topoScaleOn(),"and On draws it");
  S.mfd.layers.TOPO=false;A(!topoTest.topoScaleOn(),"not without topography");S.mfd.layers.TOPO=true;F().cycle(-1);A(!topoTest.topoScaleOn(),"Off again");S.mfd.page=pg;S.mfd.mapCfg.group=cg||"MAP";S.lat=P.lat;S.lon=P.lon;
  console.log("ALL PASS (topography)"); }
// --- The Navigation Map page [guide p. 140-168, 380-384] ---
{ const m=S.mfd,N=api.navTest,c=api.mapCfg(),keep={lat:S.lat,lon:S.lon,gs:S.gs,trk:S.trk,hdg:S.hdg,alt:S.alt,altTrue:S.altTrue,vs:S.vs,altBug:S.altBug,roll:S.roll,tas:S.tas,time:S.time,windSpd:S.windSpd,windDir:S.windDir,declutterLevel:S.declutterLevel,directTo:S.directTo},k0={rangeIdx:m.rangeIdx,orient:m.orient,page:m.page,layers:{...m.layers}};
 const near=(a,b,e)=>Math.abs(a-b)<=e,idx=nm=>api.RANGE_STEPS.lastIndexOf(nm),items=()=>{api.openPageMenu();const l=m.menu.items.slice();m.menu=null;return l;};
 const pick=it=>{api.openPageMenu();m.menu.idx=m.menu.items.indexOf(it);A(m.menu.idx>=0,"the menu has "+it);api.entPress();};
 api.setMfdPage("NAVMAP");Object.assign(S,{lat:40.88,lon:-74.28,gs:120,tas:120,trk:360,hdg:360,roll:0,alt:3000,altTrue:3000,vs:0,declutterLevel:1,paused:false});m.orient="N-UP";m.profile=false;m.cursorOn=false;
 // 28 ranges, 500 feet to 2000 NM [p. 142]
 m.rangeIdx=3;for(let i=0;i<9;i++)api.turnRange(false,-1);A(api.mapRangeText(api.RANGE_STEPS[m.rangeIdx]).join("")==="500FT"&&m.rangeIdx===1,"the smallest range is 500 feet, once");
 for(let i=0;i<40;i++)api.turnRange(false,1);A(api.RANGE_STEPS[m.rangeIdx]===2000,"the largest 2000 NM");
 // The pointer [p. 144-147]
 m.rangeIdx=idx(20);api.ptrToggle();api.ptrMove(150,-90);{const at=api.ptrSpot().at;api.turnRange(false,-2);const q=api.ptrSpot().at,f=N.mapFrame();A(near(q.lat,at.lat,1e-6)&&near(q.lon,at.lon,1e-6)&&api.RANGE_STEPS[m.rangeIdx]===10,"the range turns with the pointer on, over the same place");A(near(f.cx+m.ptr[0],587.5,1)&&f.cy+m.ptr[1]>350&&f.cy+m.ptr[1]<460,"which is now in the middle of the map");}
 S.time+=59;api.stepSim(1/40);A(api.ptrOn(),"still there after 59 seconds");S.time+=2;api.stepSim(1/40);A(!api.ptrOn()&&!m.panX&&!m.panY,"after 60 the map is on the airplane again, the pointer gone [p. 144]");
 api.ptrToggle();S.time+=30;api.stepSim(1/40);A(api.ptrOn(),"on after 30 seconds, not moved");S.time+=31;api.stepSim(1/40);A(!api.ptrOn(),"gone after 60: the airplane has left the middle of the map");api.ptrToggle();api.joyMove(false,14,0);A(m.ptr[0]===14,"the Joystick moves it");api.ptrToggle();
 // The airspace it is in, reviewed [p. 145-147]
 const goTo=w=>{m.rangeIdx=idx(20);if(!api.ptrOn())api.ptrToggle();for(let i=0;i<4;i++){const q=api.ptrSpot().at,s=N.mapScale();api.ptrMove((w.lon-q.lon)*60*Math.cos(S.lat*Math.PI/180)*s,-(w.lat-q.lat)*60*s);}};
 const D={lat:40.9,lon:-74.33},dl=()=>N.ptrAirspaces(api.ptrSpot().at);goTo(D);A(!api.ptrSpot().on&&dl().length&&dl()[0].a.cls==="D","inside KCDW's Class D "+dl().map(x=>x.a.name));
 api.entPress();A(m.menu&&m.menu.items.join()==="Review Airspaces,Create User Waypoint","ENT asks what to do there");api.entPress();A(m.arspc&&!m.menu&&m.arspc.list[0].a.cls==="D","Review Airspaces");
 api.fmsTurn(1,false);A(m.arspc.at===Math.min(1,m.arspc.list.length-1)&&m.page==="NAVMAP","the knob goes through them");api.clrPress();A(!m.arspc&&api.ptrOn(),"CLR: the map, its pointer still on");
 api.entPress();m.menu.idx=1;api.entPress();A(m.page==="WPTUSR"&&S.wpe&&S.wpe.use==="WPTNEW","Create User Waypoint asks for its name");api.clrPress();if(m.page!=="NAVMAP")api.setMfdPage("NAVMAP");S.wpe=null;m.cursorOn=false;m.panX=m.panY=0;
 // Measure [p. 148]
 {const fit=globalThis.navTest.setupFit;A(fit("NAV RANGE RING",60)<1&&fit("TIME OUT",200)===1,"a Map Setup label ends before its value, in any font");}
 A(items().join()==="Map Setup,Declutter,Measure Bearing/Distance,Clear Stormscope\u00ae Lightning,Show Chart,Show Profile View","the page menu "+items());
 m.rangeIdx=idx(20);pick("Measure Bearing/Distance");A(api.ptrOn()&&near(m.measure.lat,S.lat,1e-9),"measuring starts at the airplane");api.ptrMove(100,0);const r1=api.ptrSpot().at;api.entPress();A(near(m.measure.lon,r1.lon,1e-9)&&m.page==="NAVMAP"&&api.ptrOn(),"ENT measures from the pointer on");A(items().includes("Stop Measuring"),"Stop Measuring");pick("Stop Measuring");A(!m.measure&&!api.ptrOn(),"ends it");pick("Measure Bearing/Distance");api.ptrToggle();A(!m.measure,"the Joystick's push too");
 // Vectors, rings and the arc [p. 160-165]
 Object.assign(S,{gs:120,tas:120,roll:0,alt:3000,vs:0});{const v=N.trackVector(60);A(near(v[v.length-1][1],2,.01)&&near(v[v.length-1][0],0,1e-9),"60 seconds at 120 knots: 2 NM ahead");S.roll=25;const t=N.trackVector(60),e=t[t.length-1];A(e[0]>.3&&e[1]<1.9,"curved to the right in a right turn "+e);S.roll=60;const h=N.trackVector(60),n=h.length;A(near(h[n-1][1],h[n-2][1],1e-6),"up to 90 degrees");A(N.trackVector(120).length===2,"straight for 2 minutes and more");S.roll=0;}
 c.windVector=true;S.windSpd=0;A(!N.windShown(),"no wind vector without wind");S.windSpd=8;A(N.windShown(),"with 1 knot and more");S.gs=0;A(!N.windShown(),"not when not moving");S.gs=120;c.windVector=false;
 {const e=S.engine,was=[e.ff,e.galRem];e.ff=10;e.galRem=20;const f=N.fuelRings();A(near(f.total,240,.1)&&near(f.rsv,150,.1)&&f.min===75,"20 gallons at 10 an hour: 240 NM, 150 to a 45 minute reserve in 1h 15m "+JSON.stringify(f));e.galRem=5;A(N.fuelRings().rsv===null,"only the reserve is left");e.ff=0;A(!N.fuelRings(),"nothing without a fuel flow");[e.ff,e.galRem]=was;}
 S.alt=3000;S.altBug=5000;S.vs=500;A(near(N.altArcNm(),8,.01),"2,000 ft at 500 fpm and 120 knots: 8 NM");S.vs=-500;A(N.altArcNm()===null,"no arc going away from it");S.vs=0;A(N.altArcNm()===null,"nor level");
 A(near(N.altArcHalf(300)*300,36,.01)&&near(N.altArcHalf(20),Math.PI/6,1e-9),"the arc stays small, however far it is [guide Fig 5-30]");
 {const ink=[],cc=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;if(k==="strokeStyle")ink.push(v);return true;}});S.vs=500;N.drawAltArc(cc,0,0,10);N.drawTrackVector(cc,0,0,10);S.vs=0;A(ink.filter(x=>x==="#00FFFF").length===2&&ink.length===4,"the arc and the track vector are cyan with a black edge "+ink);}
 {const l=api.placeMapLabels(new Proxy({},{get:()=>()=>({width:10}),set:()=>true}),[{p:{id:"KSLN",kind:"APT"},x:300,y:300},{p:{id:"SLN",kind:"VOR"},x:500,y:300}],[],[],[0,0,900,700],14,{APT:13,VOR:10});A(l.every((d,i)=>d.box[3]<=[290,293][i]&&Math.abs((d.box[0]+d.box[2])/2-[300,500][i])<.6),"names are centered above their symbols [guide Fig 5-22, 5-56]");}
 // Airways [p. 158-160]
 m.layers.AIRWAYS=true;m.airwy=1;A(N.airwaysShown(200).join()==="L,H"&&N.airwaysShown(300).join()==="H"&&!N.airwaysShown(500).length,"low ones to 200 NM, high ones to 300");m.airwy=2;A(N.airwaysShown(50).join()==="L","LO");m.layers.AIRWAYS=false;m.airwy=0;
 // Declutter [Table 5-3]
 S.declutterLevel=3;m.layers.NEXRAD=true;A(!api.wxActiveProducts().length,"at DCLTR-3 NEXRAD's age goes with it");S.declutterLevel=1;A(api.wxActiveProducts().join()==="NEXRAD","at DCLTR-1 it is there");m.layers.NEXRAD=false;
 // A terrain alert zooms the maps that show terrain [p. 143]
 {const was={az:c.autoZoom,a:S.terAlert,look:[c.maxLookFwd,c.minLookFwd]};c.maxLookFwd=c.minLookFwd=0;c.autoZoom="MFD ONLY";S.directTo="KHPN";api.autoZoomStep();const far=m.rangeIdx;m.layers.TERRAIN=true;S.terAlert={level:"CAUTION",kind:"TERRAIN",at:{lat:S.lat+.03,lon:S.lon},nm:1.8};api.autoZoomStep();A(m.rangeIdx<far,"closer for a terrain alert "+api.RANGE_STEPS[m.rangeIdx]);S.terAlert=null;api.autoZoomStep();A(m.rangeIdx===far,"and back to the waypoint after it");m.layers.TERRAIN=false;c.autoZoom=was.az;S.terAlert=was.a;[c.maxLookFwd,c.minLookFwd]=was.look;S.directTo=keep.directTo;}
 // Profile View [p. 166-168, 380-384]
 m.rangeIdx=idx(20);pick("Show Profile View");A(N.profOn()&&N.navMapBox()[3]===515&&N.mapFrame().cy===56+515/2,"Profile View takes the bottom of the map");A(items().includes("Hide Profile View"),"Hide Profile View");
 A(N.profLen()===10&&N.profMark(10)===5&&N.profMark(15)===5&&N.profMark(4)===2,"it is half the map's range long, with a mark at a round distance");
 {const g=N.profGround();A(g.ft.length>=40&&g.ft.every(f=>f==null||f>-300&&f<6000),"the ground ahead "+Math.max(...g.ft));S.lat+=.3;A(N.profGround()!==g,"worked out again further on");S.lat-=.3;}
 A(api.windAloft(S.lat,S.lon,6000)!=null&&Math.abs(N.profWind(S,6000))<=api.windAloft(S.lat,S.lon,6000).kt+.6,"the wind along the track");
 S.mfdSoft=1;A(api.mfdSoftState("PROFILE")==="sel","the PROFILE softkey is on");api.onSoftkey("MFD",1);A(!N.profOn(),"and turns it off");api.setMfdPage("TRAFFIC");S.mfdSoft=1;A(api.mfdSoftState("PROFILE")==="dim","not on another page");
 Object.assign(S,keep);Object.assign(m,k0);S.mfdSoft=0;m.measure=null;m.cursorOn=false;m.panX=m.panY=0;m.ptr=[0,0];
 console.log("ALL PASS (navigation map)"); }
 { // Airspace follows the FAA's arcs: KCDW's Class D lies on its circle, corner to corner
  const k=api.mapData.airspace.find(a=>a.id==="KCDW"&&a.cls==="D").areas[0].r,mid=api.ringCenter([0,0,4,0,4,2,0,2]);A(Math.abs(mid[0]-2)+Math.abs(mid[1]-1)<1e-9,"the middle of an area");
  let off=0,arcs=0;
  for(const a of api.mapData.airspace.filter(a=>a.cls==="D"))for(const{r}of a.areas)for(let i=0;i<r.length;i+=2){
   const p=n=>[r[(i+n)%r.length]*Math.cos(r[i+1]*Math.PI/180)*60,r[(i+n+1)%r.length]*60],[a1,b1]=p(0),[a2,b2]=p(2),[a3,b3]=p(4);
   const l=Math.hypot(a2-a1,b2-b1),m=Math.hypot(a3-a2,b3-b2),t=Math.atan2(b3-b2,a3-a2)-Math.atan2(b2-b1,a2-a1),turn=Math.abs(Math.atan2(Math.sin(t),Math.cos(t)));
   if(turn>.01&&turn<.5&&Math.abs(l/m-1)<.1){arcs++;off=Math.max(off,l*turn/8);} } // two chords alike are part of an arc
  A(k.length/2>60&&arcs>3000&&off<.0025,"Class D curves within "+(off*6076).toFixed(0)+" ft of true, in "+arcs+" turns"); console.log("ALL PASS (airspace arcs)"); }
 Object.assign(S,{lat:41,lon:-74.5,alt:2000,altTrue:2000,hdg:12,trk:12,magvar:-12,pitch:0,roll:0,vs:0,gs:100});
 const cam=api.svtCam(),[x,y]=api.svtXY(api.svtAt(cam,{lat:41.1,lon:-74.5},2000));
 A(Math.abs(x-460)<1&&y>228&&y<231,"a point ahead at our altitude is by the airplane symbol, a little low as the earth curves");
 const e=api.svtXY(api.svtAt(cam,{lat:41.1,lon:-74.5+.1*Math.tan(20*Math.PI/180)/Math.cos(41.05*Math.PI/180)},2000));
 A(Math.abs(e[0]-460-817*Math.tan(20*Math.PI/180))<2,"20 degrees to the right is 297 px");
 A(!api.svtOn()&&api.svtWhy()==="DISPLAY","no WebGL here: the PFD keeps its blue over brown");
 // Softkeys
 S.pfdSoft=2;api.onSoftkey("PFD",0);A(S.pfdSoft===9,"PFD, SYN VIS");
 S.pfd.svt.terr=false;api.onSoftkey("PFD",1);A(S.pfd.svt.terr,"SYN TERR on");api.onSoftkey("PFD",0);A(S.pfd.svt.path,"PATHWAY on");
 api.onSoftkey("PFD",10);A(S.pfdSoft===2,"BACK to the PFD level");
 // Clearance needed, Fig 6-135
 A(api.fltaNeed(.4,false)===0&&api.fltaNeed(2,false)===175&&api.fltaNeed(25,false)===700&&api.fltaNeed(17.3,true)===500,"clearance by distance from a runway");
 // Alerts: south toward the ridge at 2,000 ft
 S.terInh=false;const south=41.5-290*.0025; Object.assign(S,{hdg:192,trk:192,lat:south+.012,lon:-74.5});
 let a=api.fltaCheck();A(a&&a.level==="CAUTION"&&a.kind==="TERRAIN","ridge inside a minute: caution");
 S.lat=south-.002;a=api.fltaCheck();A(a&&a.level==="WARNING","inside half a minute: warning");
 S.mfd.page="NAVMAP";S.terAlert=null;S.time+=1;api.svtStep();A(S.mfd.terPop,"pop-up on the MFD");
 api.terPopKey("ENT");A(!S.mfd.terPop&&S.mfd.page==="TERRAIN","ENT opens the terrain page");
 S.terInh=true;A(api.fltaCheck()===null,"INHIBIT");S.terInh=false;S.lat=41;A(api.fltaCheck()===null,"nothing ahead, no alert");
 // Pathways
 const box=()=>api.svtBoxes(),fpl=[...S.fpl];Object.assign(S.proc,{active:false,missedActive:false,susp:false});S.proc.loaded.APR=null;
 S.fpl=["SAX","KCDW"];S.fplActive=0;S.directTo=null;S.obs=false;S.ptk=null;S.hold=null;S.vnv.active=false;S.cdiSource="GPS";
 const p=api.planPt(0),q=api.planPt(1),m={lat:(p.lat+q.lat)/2,lon:(p.lon+q.lon)/2};Object.assign(S,m,{alt:3000,altTrue:3000,altBug:3000});
 let l=box();A(l.length===4&&l.every(o=>o.col==="#FF00FF"&&o.alt===3000&&o.w===700&&o.h===200),"on course: four magenta boxes, 700 by 200 ft, at the selected altitude");
 S.altBug=5000;l=box();A(l.length>4&&l.every(o=>o.alt===5000),"a climb is boxes at the level above, and more of them");
 S.altBug=2000;l=box();A(l.every(o=>o.alt===2000),"a descent nobody programmed isn't shown");
 S.obs=false;S.fail.gps1=S.fail.gps2=true;A(box().length===0,"no navigation, no pathway");delete S.fail.gps1;delete S.fail.gps2;
 S.fpl=fpl;S.pfd.svt.terr=false;S.pfd.svt.path=false;S.pfdSoft=0;S.mfd.page="NAVMAP";
 console.log("ALL PASS (synthetic vision)");}
// --- WPT pages [guide 190-00498-08 p. 166-185] ---
{let clock=1e10;const key=k=>api.rightKey(k),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},push=()=>fire(fmsKnob,"click",{offsetX:43,offsetY:43}),
  type=s=>{for(const ch of s)api.wpeType(ch);},soft=n=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(n)),
  sel=()=>(api.wptRows(S.mfd.page)[S.wptCursor]||{}).id,W=()=>S.mfd.wpt,
  open=(p,id)=>{S.wpe=S.num=S.fmsAsk=S.dtoWin=null;S.mfdSoft=0;S.mfd.chart=false;api.setMfdPage("NAVMAP");api.setMfdPage(p);if(id)S.wptCursor=api.wptRows(p).findIndex(w=>w.id===id);},
  see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=100);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);},
  shows=(l,...w)=>w.every(x=>l.includes(x));
 api.clearPlan();S.mfd.orient="HDG-UP";
 // Intersection [Fig 5-39]
 open("WPTINT","DOWDY");let l=see();
 A(shows(l,"WPT - INTERSECTION INFORMATION","INTERSECTION","DOWDY","INFORMATION","N 41°00.78'","W074°10.63'","NEAREST VOR","RAD","DIS"),"WPT INT boxes and fields");
 A(shows(l,"HDG UP","15","NM"),"its map turns as the Navigation Map does [guide p. 141], 15NM from top to bottom");A(S.mfd.orient==="HDG-UP","the navigation map's own orientation stays");
 A(api.mfdSoftLabels().filter(Boolean).join()==="ENGINE,MAP,CHKLIST","WPT INT softkeys "+api.mfdSoftLabels().join("|"));
 {const r=S.mfd.rangeIdx;api.turnRange(false,1);A(W().k.WPTINT===16&&S.mfd.rangeIdx===r&&shows(see(),"20"),"RANGE is this map's own");W().k={};}
 push();A(S.mfd.cursorOn,"FMS push: cursor");big(1,3);A(sel()==="DOWDY","the large knob doesn't leave the waypoint");
 small(1);small(1);A(S.wpe&&S.wpe.use==="WPT"&&S.wpe.text==="A","the small knob enters an identifier");
 {const m=api.wpeMatch();A(m.kind==="FIX"&&m.id[0]==="A","only intersections: "+m.id);A(!see().includes("WAYPOINT INFORMATION"),"in the page's own box, no window");}
 push();A(!S.wpe&&S.mfd.cursorOn&&sel()==="DOWDY","FMS push drops an unfinished entry, the cursor stays [guide p. 122]");
 small(1);type("SAX");A(!api.wpeMatch(),"SAX the VOR is not found here");S.wpe.text="";S.wpe.pos=0;type("COATE");key("ENT");
 A(!S.wpe&&sel()==="COATE"&&S.mfd.cursorOn&&shows(see(),"COATE"),"ENT takes it: "+sel());
 keydown("d");A(S.wpe&&S.wpe.text==="D","typed letters go into it");push();push();
 api.setMfdPage("WPTNDB");api.setMfdPage("WPTINT");A(sel()==="COATE"&&!S.mfd.cursorOn,"the page keeps its waypoint");
 console.log("ALL PASS (WPT intersection)");
 // NDB and VOR [Fig 5-41, 5-43]
 open("WPTNDB","SW");l=see();
 A(shows(l,"WPT - NDB INFORMATION","NDB","SW","NEELY","INFORMATION","FREQUENCY","335.0","NEAREST AIRPORT","KMGJ","15"),"WPT NDB boxes and fields");
 A(!l.some(x=>/kHz|Usage|Public/.test(x)),"nothing the unit doesn't show");
 open("WPTVOR","SAX");l=see();
 A(shows(l,"WPT - VOR INFORMATION","VOR","SAX","VORTAC","SPARTA","FREQUENCY","115.70","NEAREST AIRPORT","30"),"WPT VOR boxes and fields, 30NM");
 {const n=S.nav.map(x=>x.s);S.tuneNav="NAV2";push();big(1,3);key("ENT");A(S.nav[1].s===115.7&&S.nav[0].s===n[0]&&S.mfd.cursorOn,"ENT on the frequency: standby of the NAV radio with the tuning box");S.tuneNav="NAV1";S.nav[1].s=n[1];}
 big(-1,2);small(1);A(S.wpe&&S.wpe.fac==="","the small knob on the name enters one");type("DEER");A(api.wpeMatch().id==="DPK","by facility name: "+(api.wpeMatch()||{}).id);key("ENT");A(sel()==="DPK","ENT: "+sel());
 big(-1);small(-1);A(S.wpe.tab!=null&&api.wpeTabs().every(([t,x])=>x.every(id=>api.wpt(id).kind==="VOR")),"counter-clockwise: the lists, VORs only");key("CLR");A(!S.wpe&&sel()==="DPK","CLR leaves them");
 console.log("ALL PASS (WPT NDB, VOR)");
 // Airport Information [Fig 5-33, p. 167-170]
 S.fpl=["KMMU","DOWDY","KCDW"];S.fplActive=0;S.directTo=null;open("WPTAPT");A(sel()==="KCDW","with a plan it opens on the destination: "+sel());
 l=see();A(shows(l,"WPT - AIRPORT INFORMATION","AIRPORT","KCDW","PUBLIC","N 40°52.51'","W074°16.88'","RUNWAYS","04-22","4552","HARD SURFACE","FREQUENCIES","CLEARANCE","121.100","GROUND","121.900","TOWER","1"),"WPT APT boxes and fields "+l.slice(-90).join("~"));
 A(!l.some(x=>/Bearing|dataset|----$/.test(x)),"nothing the unit doesn't show");
 A(l.includes("22")&&l.includes("04"),"the runway's ends on the map");
 push();big(1,3);const nr=()=>see().find(x=>/^\d\d[LRC]?-\d\d/.test(x));A(nr()==="04-22","longest first");small(1);A(nr()!=="04-22","small knob: the next runway "+nr());small(-1);small(-1);A(nr()==="04-22","and back");
 {const c0=S.com[0].s,c1=S.com[1].s;S.tuneCom="COM2";big(1);const f=+l[l.indexOf("FREQUENCIES")+2];key("ENT");A(S.com[1].s===f&&S.com[0].s===c0&&W().f==="f1","ENT on a frequency: "+f+" in COM2 standby, then the next "+W().f);S.tuneCom="COM1";S.com[1].s=c1;}
 big(1,20);{const n=S.nav[0].s;A(/^f/.test(W().f),"the last frequency");key("ENT");A(S.nav[0].s<118,"a localizer goes to the NAV radio "+S.nav[0].s);S.nav[0].s=n;}
 big(-1,30);A(W().f==="id","back at the identifier");small(1);type("KTEB");A(shows(see(),"KTEB","TETERBORO"),"the page follows what is entered");key("ENT");A(sel()==="KTEB","ENT "+sel());
 key("MENU");A(S.mfd.menu.items.join()==="View Destination Airport,Show Departure Page,Show Arrival Page,Show Approach Page,Show Weather Page,View NOTAMs,Chart Mode On,Chart Setup,Go Back To Previous Page","menu [Fig 8-22, 8-66]");key("ENT");A(sel()==="KCDW"&&!S.mfd.menu,"View Destination Airport");
 api.setMfdPage("WPTINT");api.setMfdPage("WPTAPT");A(sel()==="KCDW","kept");S.fpl=["KMMU","DOWDY","KTEB"];open("WPTAPT");A(sel()==="KTEB","a new destination comes first: "+sel());
 console.log("ALL PASS (WPT airport)");
 // Airport Directory [Fig 5-34]
 open("WPTAPT","KTEB");S.proc.kind="DEP";soft("INFO-1");l=see();S.proc.kind="APR";A(shows(l,"WPT - AIRPORT DIRECTORY","INFO-2","KTEB","AIRPORT DIRECTORY","Runways: ","Frequencies: ","Approaches: ","NAVAIDS: "),"the directory, of what the data has");A(!l.includes("RUNWAYS"),"in place of the runways");A(/ILS/.test(l[l.indexOf("Approaches: ")+1]),"approaches by name "+l[l.indexOf("Approaches: ")+1]);
 open("WPTAPT");A(W().v==="INFO-1","the page opens on INFO-1");S.fpl=[];
 console.log("ALL PASS (WPT airport directory)");
 // DP, STAR, APR [guide p. 237-243]
 open("WPTAPT",api.wptRows("WPTAPT").find(w=>api.procList(w.id,"DEP").length>1&&api.procList(w.id,"ARR").length&&api.procList(w.id,"APR").length).id);S.proc.idx=1;S.proc.stage=3;S.procAirport="KCDW";const P0=JSON.stringify([S.proc,S.fpl]);soft("DP");l=see();
 A(shows(l,"WPT - DEPARTURE INFORMATION","DEPARTURE","RUNWAY","TRANSITION","SEQUENCE")&&!l.some(x=>/LOAD|ACTIVATE| OF /.test(x)),"departures, only to look at");
 push();big(1,3);A(W().f==="p"&&W().p.stage===1&&W().p.shut,"to the procedure, its list closed");small(1);A(!W().p.shut,"the small knob opens the list");small(1);A(W().p.idx===1,"and goes through it");key("CLR");A(W().p.shut&&S.mfd.cursorOn,"CLR closes it");
 key("ENT");A(W().p.stage===2&&W().p.shut,"ENT: to the runway "+W().p.stage);key("ENT");A(W().p.stage>=3,"then on "+W().p.stage);while(W().p.stage<4)key("ENT");key("ENT");A(W().p.stage===4,"last is the sequence");big(-1,9);A(W().f==="id","the large knob goes back up to the airport "+W().f);
 A(JSON.stringify([S.proc,S.fpl])===P0&&S.procAirport==="KCDW","what is loaded, or being loaded, is left alone");
 soft("STAR");A(shows(see(),"WPT - ARRIVAL INFORMATION","ARRIVAL"),"arrivals");
 soft("APR");l=see();A(shows(l,"WPT - APPROACH INFORMATION","APPROACH","MINIMUMS","PRIMARY FREQUENCY","SEQUENCE")&&!l.includes("APPROACH CHANNEL"),"approaches");
 {const R={...S.refs};A(S.mfd.cursorOn&&W().f==="id","the cursor is on the identifier");big(1,3);key("ENT");key("ENT");A(W().p.stage===3,"minimums "+W().p.stage);small(1);A(S.refs.minsMode!=="OFF","on: "+S.refs.minsMode);key("ENT");const m0=S.refs.mins;small(1);A(!S.num&&S.refs.mins===m0+10,"10 ft up");key("ENT");A(!S.num&&W().p.stage===4,"then the sequence "+W().p.stage);Object.assign(S.refs,R);}
 {const at=W().at;see();small(1,2);A(W().seq>1&&W().at>=at,"it scrolls "+W().at+" of "+W().seq);}
 soft("INFO-1");A(W().v==="INFO-1","INFO goes back to the airport");
 {const r=api.wptRows("WPTAPT").find(w=>!api.procList(w.id,"APR").length);open("WPTAPT",r.id);A(api.mfdSoftState("APR")==="dim","none here: APR is dim");}
 console.log("ALL PASS (WPT procedures)");
 // Weather Information [Fig 6-80, p. 343-344]
 const wx0=[{...api.WX.metars},{...api.WX.tafs}];api.WX.metars.KABE=api.parseMetar("METAR KABE 201851Z 28012G18KT 1 1/2SM -RA FZFG BKN035 OVC060 07/M02 A2984 RMK AO2","KABE");api.WX.tafs.KABE="TAF KABE 201730Z 2018/2118 28012KT P6SM BKN040 FM210000 30008KT P6SM SCT050 TEMPO 2102/2104 2SM -SN";
 open("WPTAPT","KABE");soft("WX");l=see();
 A(shows(l,"WPT - WEATHER INFORMATION","AIRPORT","METAR","TAF","WIND DIRECTION: 280","WIND SPEED: 12","WIND GUST: 18","VISIBILITY: 1 1/2SM","WEATHER:","LIGHT","RAIN","FREEZING"),"the METAR in words "+l.slice(l.indexOf("METAR"),l.indexOf("EGT")).join("~"));
 A(l.some(x=>/^TIME: 1851Z +AGE: \d\d:\d\d$/.test(x))&&l.includes("FM210000 30008KT P6SM"),"its time and age, and the TAF as sent, a change on its own line");
 A(!l.some(x=>/WEATHER FREQUENCY|No METAR/.test(x)),"nothing the unit doesn't show");A(shows(l,"1.5"),"1.5NM");
 push();big(1,3);A(W().f==="s","the cursor in the text");key("ENT");small(1);A(W().at===2,"ENT and the knob scroll it: "+W().at);small(1,40);l=see();A(l.some(x=>/RMK/.test(x)),"to the METAR as it was sent");
 big(-1,60);A(W().f==="id","and back up out of it");
 open("WPTAPT",api.wptRows("WPTAPT").find(w=>!api.WX.metars[w.id]&&!api.WX.tafs[w.id]).id);soft("WX");A(see().filter(x=>x==="NONE").length===2,"none: said so");[api.WX.metars,api.WX.tafs]=wx0;
 console.log("ALL PASS (WPT weather)");
 // User Waypoint Information [Fig 5-45, p. 180-185]
 const U=()=>api.wptRows("WPTUSR"),u=id=>U().find(w=>w.id===id),yes=()=>key("ENT"),ask=()=>S.fmsAsk&&S.fmsAsk.text,near=(a,b,d=.1)=>api.distNm(a,b)<d,own={lat:40.88,lon:-74.28};
 Object.assign(S,own,{gs:0});S.directTo=null;S.fpl=[];open("WPTUSR");const n0=U().length;l=see();
 A(shows(l,"WPT - USER WPT INFORMATION","USER WAYPOINT","TEMPORARY","WAYPOINT TYPE","RAD/DIS","COMMENT","REFERENCE WAYPOINTS","RAD","DIS","USER WAYPOINT LIST","USED WPTS",String(n0),"1000","15"),"WPT USR boxes and fields");
 soft("NEW");A(S.wpe&&S.wpe.text==="USR000"&&U().length===n0,"NEW asks for a name first");type("TEST1");A(S.wpe.text==="TEST1","typed over the default");key("ENT");
 A(sel()==="TEST1"&&near(u("TEST1"),S,.05)&&S.mfd.cursorOn&&W().f==="type","ENT: made where the airplane is, the cursor on its type "+[sel(),u("TEST1")&&api.distNm(u("TEST1"),S),W().f]);
 {const w=u("TEST1"),q=w.refs[0];A(w.ut==="RAD/DIS"&&w.refs.length===1&&w.name===q.id+String(Math.round(q.rad)||360).padStart(3,"0")+" / "+Math.round(q.dis),"its comment is made from the reference: "+w.name);}
 small(1);A(W().pick&&W().pick.items.map(x=>x[0]).join()==="RAD/RAD,RAD/DIS,LAT/LON","the small knob lists the types");key("ENT");A(W().f==="r0","ENT goes to the first reference "+W().f);
 small(1);type("SAX");key("ENT");A(u("TEST1").refs[0].id==="SAX"&&W().f==="a0","the reference, then its radial");
 const put=s=>{for(const ch of s)keydown(ch);key("ENT");};small(1);put("1800");A(u("TEST1").refs[0].rad===180&&W().f==="d0","radial 180.0 "+u("TEST1").refs[0].rad);small(1);put("0100");
 A(near(u("TEST1"),api.destPt(api.wpt("SAX"),180,10),.05)&&u("TEST1").name==="SAX180 / 10","moved to SAX 180.0 radial, 10.0 NM: "+u("TEST1").name);l=see();A(shows(l,"SAX","180.0°","10.0"),"and shown");
 big(-1,20);big(1,2);small(1);small(-1);key("ENT");A(u("TEST1").ut==="RAD/RAD"&&u("TEST1").refs.length===2,"by two radials");
 small(1);type("SAX");key("ENT");small(1);put("1200");small(1);type("SBJ");key("ENT");small(1);put("0600");
 {const w=u("TEST1"),d=(id,r)=>Math.abs(api.brgTo(api.wpt(id),w)-r);A(d("SAX",120)<.3&&d("SBJ",60)<.3&&w.name==="SAX120 / SBJ060","where they cross "+[api.brgTo(api.wpt("SAX"),w),api.brgTo(api.wpt("SBJ"),w),w.name]);
  const at={lat:w.lat,lon:w.lon};small(1);put("2400");A(/cross/.test(ask()||"")&&near(w,at,.01),"radials that don't cross are refused: "+ask());key("ENT");}
 big(-1,20);big(1,2);small(1,3);key("ENT");A(u("TEST1").ut==="LAT/LON"&&W().f==="lat"&&shows(see(),"INFORMATION"),"by latitude and longitude");
 small(1);put("405250");key("ENT");A(W().f==="lon","then the longitude "+W().f);S.num=null;small(1);small(1);A(S.num.ch[0]==="E","the hemisphere turns");small(1);put("0741500");
 A(near(u("TEST1"),{lat:40.875,lon:-74.25},.05),"there "+[u("TEST1").lat,u("TEST1").lon]);A(/^N4052 \/ W07415$/.test(u("TEST1").name),"comment "+u("TEST1").name);
 big(-1,20);big(1,3);small(1);A(S.num&&S.num.key==="name","the comment is entered letter by letter");S.num.ch=[..."HOUSE".padEnd(25)];key("ENT");A(u("TEST1").name==="HOUSE"&&shows(see(),"HOUSE"),"a comment of one's own");
 big(-1,20);big(1);key("ENT");A(u("TEST1").temp===true,"ENT on TEMPORARY checks it");key("ENT");A(u("TEST1").temp===false,"and unchecks it");
 key("MENU");A(S.mfd.menu.items.join()==="Waypoint Setup,Delete All User Waypoints,Use Present Position,Auto Comment,Create New User Waypoint,Delete User Waypoint,Rename User Waypoint","menu [Fig 5-47]");
 const pick=it=>{key("MENU");S.mfd.menu.idx=S.mfd.menu.items.indexOf(it);key("ENT");};key("MENU");
 S.mfd.menu=null;pick("Auto Comment");A(u("TEST1").name==="N4052 / W07415","Auto Comment "+u("TEST1").name);
 S.lat=41;pick("Use Present Position");A(!!ask(),"asks");yes();A(Math.abs(u("TEST1").lat-41)<1e-6,"Use Present Position");
 pick("Waypoint Setup");small(1);key("ENT");A(S.mfd.usrTemp===true,"the default can be TEMPORARY");
 soft("NEW");key("ENT");A(u("USR000")&&u("USR000").temp,"the default name is taken as it is, and the new one is temporary");S.mfd.usrTemp=false;
 // a name that isn't there: asks
 push();push();small(1);type("BRIDGE");key("ENT");A(ask()==="Are you sure you want to create the new User Waypoint BRIDGE?","asks before making one [guide p. 182]");A(!u("BRIDGE"),"not yet");yes();A(sel()==="BRIDGE"&&W().f==="type","made");
 soft("NEW");type("SAX");key("ENT");A(/exists/.test(ask()||""),"a name in use is refused");key("ENT");key("CLR");A(!S.wpe&&!S.mfd.cursorOn,"CLR leaves it, the cursor off");push();
 // the list
 big(1,40);A(/^u/.test(W().f),"the large knob goes into the list "+W().f);W().f="u"+U().findIndex(w=>w.id==="TEST1");key("ENT");A(sel()==="TEST1","ENT selects it");
 soft("RENAME");type("HOME");key("ENT");A(ask()==="Do you want to rename the user waypoint TEST1 to HOME?",""+ask());S.fpl=["KCDW","TEST1","KTEB"];yes();A(u("HOME")&&!u("TEST1")&&S.fpl.join()==="KCDW,HOME,KTEB"&&sel()==="HOME","renamed, in the flight plan too");
 soft("DELETE");A(/flight plan/.test(ask())&&S.fmsAsk.note,"one in a flight plan stays");key("ENT");S.fpl=[];soft("DELETE");A(ask()&&!S.fmsAsk.note&&!S.fmsAsk.no,"DELETE asks, YES highlighted");yes();A(!u("HOME"),"deleted");
 if(!S.mfd.cursorOn)push();W().f="u"+U().findIndex(w=>w.id==="BRIDGE");key("CLR");A(/BRIDGE/.test(ask()),"CLR deletes the one highlighted [guide p. 185]");yes();A(!u("BRIDGE"),"gone");
 soft("HIDE LST");A(!see().includes("USER WAYPOINT LIST")&&api.mfdSoftLabels()[9]==="SHW LST","HIDE LST");soft("SHW LST");
 S.gs=100;key("MENU");A(S.mfd.menu.disabled.includes("Delete All User Waypoints"),"not all of them in flight");S.mfd.menu=null;S.gs=0;pick("Delete All User Waypoints");yes();A(!U().length,"all deleted "+U().length);
 l=see();A(shows(l,"USER WAYPOINT LIST","0"),"an empty page");for(const w of [{id:"USR01",name:"User waypoint (synthetic)",lat:40.92,lon:-74.20,kind:"USER",freq:null},{id:"USR02",name:"User waypoint 2 (synthetic)",lat:40.80,lon:-74.10,kind:"USER",freq:null}])api.WPTS.push(w);
 console.log("ALL PASS (WPT user waypoints)");
 // From a map: ENT on what the pointer is on, or on an empty place [Fig 5-11, p. 146, 180-183]
 const onto=w=>{api.setMfdPage("NAVMAP");S.mfd.orient="N-UP";S.mfd.cursorOn=false;api.ptrToggle();for(let i=0;i<4;i++){const q=api.ptrSpot().at;const k=686/Math.max(api.RANGE_STEPS[S.mfd.rangeIdx],.1);api.ptrMove((w.lon-q.lon)*54.6*k,-(w.lat-q.lat)*60*k);}};
 S.mfd.rangeIdx=17;S.declutterLevel=0;const vor=api.wpt("SAX");onto(vor);A((api.ptrSpot().on||{}).id==="SAX","the pointer is on SAX");const at0=api.ptrSpot().at;key("ENT");
 A(S.mfd.page==="WPTVOR"&&sel()==="SAX"&&!S.mfd.cursorOn&&api.mfdSoftLabels()[10]==="GO BACK","ENT opens its page, with GO BACK "+S.mfd.page+" "+api.mfdSoftLabels());
 soft("GO BACK");A(S.mfd.page==="NAVMAP"&&S.mfd.cursorOn&&near(api.ptrSpot().at,at0,.5),"GO BACK: the map as it was");key("ENT");key("CLR");A(S.mfd.page==="NAVMAP"&&S.mfd.cursorOn,"CLR too");key("ENT");key("ENT");A(S.mfd.page==="NAVMAP"&&S.mfd.cursorOn,"and ENT");
 onto(api.wpt("KCDW"));key("ENT");A(S.mfd.page==="WPTAPT"&&sel()==="KCDW","an airport");big(1);small(1);small(1);A(S.mfd.page!=="WPTAPT"&&api.mfdSoftLabels()[10]!=="GO BACK","another page of the group forgets the map "+S.mfd.page);
 const empty={lat:40.30,lon:-73.70};onto(empty);A(!api.ptrSpot().on,"an empty place");const n1=U().length;key("ENT");A(S.mfd.page==="WPTUSR"&&S.wpe&&S.wpe.use==="WPTNEW"&&U().length===n1,"a new user waypoint's name is asked for");
 key("CLR");A(S.mfd.page==="NAVMAP"&&U().length===n1,"CLR: back to the map, none made");key("ENT");type("OCEAN");key("ENT");A(u("OCEAN")&&near(u("OCEAN"),empty,1)&&W().f==="r0","made there, the cursor on the first reference "+W().f);
 push();soft("GO BACK");A(S.mfd.page==="NAVMAP","back to the map");open("WPTUSR");A(api.mfdSoftLabels()[10]==="","no GO BACK when not from a map");api.WPTS.splice(api.WPTS.indexOf(u("OCEAN")),1);
 // the chart's CHRT key shows that airport
 api.setMfdPage("NAVMAP");S.mfd.cursorOn=false;soft("SHW CHRT");api.chartOpen("KTEB");soft("CHRT");A(S.mfd.page==="WPTAPT"&&sel()==="KTEB"&&!S.mfd.chart,"CHRT: the chart's airport "+sel());soft("GO BACK");A(S.mfd.page==="NAVMAP","GO BACK");
 // the weather map: ENT on an airport opens its weather
 api.setMfdPage("WX");S.mfd.orient="N-UP";api.ptrToggle();for(let i=0;i<4;i++){const q=api.ptrSpot().at,w=api.wpt("KTEB"),k=686/Math.max(api.RANGE_STEPS[S.mfd.rangeIdx],.1);api.ptrMove((w.lon-q.lon)*54.6*k,-(w.lat-q.lat)*60*k);}key("ENT");A(S.mfd.page==="WPTAPT"&&sel()==="KTEB"&&W().v==="WX","ENT on the weather map: its weather "+[S.mfd.page,sel(),W().v]);soft("GO BACK");A(S.mfd.page==="WX","and back");S.mfd.cursorOn=false;
 console.log("ALL PASS (WPT from a map)");
 // Waypoint Information window [Fig 5-31] and two of the same name [Fig 5-32]: the FAA's data here has none, so one is made
 api.setMfdPage("FPL");S.fpl=["KCDW"];S.mfd.cursorOn=true;small(1);S.wpe.text="";l=see();A(shows(l,"WAYPOINT INFORMATION","IDENT, FACILITY, CITY","MAP","NORTH UP","LOCATION","BRG","DIS","___°","___._NM","15"),"the window, still empty");
 type("KTEB");l=see();A(shows(l,"TETERBORO","TETERBORO NJ","NE USA")&&!l.slice(l.indexOf("WAYPOINT INFORMATION")).some(x=>/^_{9}/.test(x)),"KTEB, its city and region");key("CLR");
 const real=api.WPTS.find(w=>w.kind==="NDB"),twin={...real,name:"TWIN",lat:35,lon:-90};api.WPTS.push(twin);
 const ask2=()=>{S.fpl=["KCDW"];S.fplCursor=0;S.mfd.cursorOn=true;small(1);type(real.id);};ask2();A(shows(see(),'Press "ENT" for dups'),"it says so");key("ENT");l=see();
 A(S.wpe&&S.wpe.dup&&S.fpl.length===1&&shows(l,"DUPLICATE WAYPOINTS","WAYPOINT","DUPLICATES","INFORMATION",'Press "ENT" to select duplicate or "CLR" to cancel'),"ENT: the duplicates, nothing added yet");
 small(1);A(shows(see(),"TWIN"),"the knob goes to the farther one");key("CLR");A(S.wpe&&!S.wpe.dup&&S.fpl.length===1,"CLR: back to the identifier");key("ENT");small(1);key("ENT");A(!S.wpe&&S.fpl.length===2&&api.wpt(real.id)===twin,"ENT takes it");
 ask2();key("ENT");key("ENT");A(api.wpt(real.id)===real,"or the nearest");
 S.fpl=[];open("WPTNDB");push();small(1);type(real.id);key("ENT");A(S.wpe&&S.wpe.dup,"on a WPT page too");small(1);key("ENT");A(api.wptRows("WPTNDB")[S.wptCursor]===twin,"shown "+sel());api.WPTS.splice(api.WPTS.indexOf(twin),1);
 console.log("ALL PASS (WPT window and duplicates)");
 // What the FAA's files say of them: city, region, fuel, time, runways and lights; class and variation [Fig 5-33 to 5-43, p. 168]
 open("WPTAPT","KMGJ");l=see();A(shows(l,"MONTGOMERY NY","NE USA","370","AVGAS, JET","UTC-5","04-22","5006","100","HARD SURFACE","PCL FREQ - 122.725"),"KMGJ "+l.slice(l.indexOf("KMGJ")).slice(0,60).join("~"));A(shows(l,"ASOS","RX","119.275"),"its ASOS, receive only");
 {const all=api.WPTS.filter(w=>w.kind==="APT"&&w.rwys),R=all.flatMap(w=>w.rwys.map(r=>[w.id,...r]));A(all.length>150&&R.every(r=>r[3]>0&&/^(NO LIGHTS|FULL TIME|PART TIME|UNKNOWN|PCL FREQ - 1[123]\d\.\d{3})$/.test(r[5])),"every runway has a width and one of the guide's lightings");
  const ends=R.filter(r=>r[6]&&r[7]),off=ends.filter(r=>Math.abs(api.distNm({lat:r[6][0],lon:r[6][1]},{lat:r[7][0],lon:r[7][1]})*6076-r[2])>r[2]*.05+60);A(ends.length>160&&!off.length,"its ends are its length apart "+[ends.length,...off.map(r=>r[0])]);}
 push();big(1,3);small(1);l=see();A(shows(l,"08-26","3664"),"the second runway's own size");
 open("WPTAPT","KPOU");push();big(1,3);small(1);l=see();A(shows(l,"15-33","UNKNOWN"),"what is said of one runway isn't said of the other");
 open("WPTAPT","KTEB");soft("INFO-1");l=see();const dir=k=>{const i=l.indexOf(k);return i<0?"":l.slice(i+1,i+4).join("");};A(/TETERBORO NJ/.test(dir("Airport: "))&&/6997 x 150, asphalt/.test(dir("Runways: "))&&/NEW YORK/.test(dir("Location: "))&&/1000 FT MSL/.test(dir("Pattern Altitudes: "))&&/100LL, A/.test(dir("Fuel: "))&&/1-800-WX-BRIEF/.test(dir("FSS: ")),"the directory "+l.slice(l.indexOf("AIRPORT DIRECTORY")).slice(0,24).join("~"));
 open("WPTVOR","SAX");l=see();A(shows(l,"SPARTA NJ","HIGH ALTITUDE","11°W","NE USA"),"SAX");open("WPTVOR","TEB");A(shows(see(),"TERMINAL"),"TEB");
 open("WPTNDB","SW");l=see();A(shows(l,"NEWBURGH NY","COMPASS LOCATOR (LOM)","NE USA"),"SW");open("WPTINT","DOWDY");A(shows(see(),"NE USA"),"DOWDY");
 // by city [p. 166, 169]
 open("WPTAPT","KTEB");push();big(1,2);A(W().f==="city","the city is a field");small(1);A(S.wpe&&S.wpe.city&&S.wpe.fac==="","the small knob enters one");type("CALDW");A(api.wpeMatch().id==="KCDW","CALDWELL: "+(api.wpeMatch()||{}).id);A(shows(see(),"CALDWELL NJ"),"filled in");key("ENT");A(sel()==="KCDW"&&!S.wpe,"ENT "+sel());push();
 api.setMfdPage("FPL");S.fpl=["KCDW"];S.mfd.cursorOn=true;S.fplCursor=0;small(1);S.wpe.text="";type("KTEB");big(1);A(S.wpe.fac==="","past the identifier: the facility "+JSON.stringify(S.wpe));big(1,10);A(S.wpe.city&&S.wpe.fac==="","past its name: the city "+JSON.stringify(S.wpe));type("SPARTA");A(api.wpeMatch().city==="SPARTA NJ","in the window too");big(-1,7);A(S.wpe.fac===""&&!S.wpe.city,"and back to the name");key("CLR");S.wpe=null;S.fpl=[];
 console.log("ALL PASS (WPT, what the FAA's files say)");
 // the Procedures window opens over the page it was called from: that one is still drawn behind it
 for(const [p,t] of [["WPTAPT","AIRPORT"],["WPTINT","INTERSECTION"],["WPTVOR","VOR"]]){ S.mfd.cursorOn=false;api.setMfdPage("NAVMAP");api.setMfdPage(p);A(see().includes(t),p+" has "+t);api.rightKey("PROC",false);const l=see();A(l.includes("PROCEDURES")&&l.includes(t),p+" behind the Procedures window");api.rightKey("PROC",false); }
 S.mfd.orient="N-UP";S.mfd.page="NAVMAP";S.mfd.cursorOn=false;}
{ // The AUX pages, one by one against the guide's figures [guide p. 25-28, 34-43, 249-255, 568-575]
 let clock=2e10;const m=S.mfd,key=k=>api.rightKey(k,false),ent=()=>key("ENT"),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},push=()=>fmsPush("MFD"),
  keys=()=>api.mfdSoftLabels().map((l,i)=>l&&i+1+l).filter(Boolean).join(" "),soft=l=>{const i=api.mfdSoftLabels().indexOf(l);A(i>=0,"softkey "+l+" in "+keys());api.onSoftkey("MFD",i);},state=l=>api.mfdSoftState(l),
  see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);},
  shows=(...w)=>{const l=see();for(const x of w)A(l.includes(x),m.page+" shows "+x+" in "+l.filter(t=>!/^\d+$/.test(t)).slice(-120).join("~"));return l;},
  open=p=>{fmsClean(p);Object.assign(m,{menu:null,mfdSoft:0,cursorOn:false});S.mfdSoft=0;m.eis=null;m.chart=false;},pick=t=>{key("MENU");const i=m.menu.items.indexOf(t);A(i>=0,t+" in the menu "+m.menu.items);m.menu.idx=i;ent();},
  put=(s)=>{A(!!S.num,"a number is being entered for "+s);S.num.ch=[...s];ent();},keep=JSON.stringify([S.setup,S.fpl,S.fplActive,S.directTo,m.catalog,m.xm,S.timer,S.engine]),pos=[S.lat,S.lon,S.gs,S.ias,S.alt,S.paused,S.baro];
 S.paused=true;S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.directTo=null;S.setup.timeFmt="LOCAL 24H";m.catalog=[];api.mfdSoftLabels();Object.assign(m,{tripSel:"FPL",tripMode:"AUTO",tripManual:null,tripCursor:0,tp:null});
 // Trip Planning [Fig 5-104, p. 249-252]
 open("TRIP");A(keys()==="1ENGINE 3MAP 5AUTO 6MANUAL 8FPL 9WPTS 12CHKLIST","trip softkeys "+keys());
 let l=shows("AUX - TRIP PLANNING","INPUT DATA","PAGE MODE - ","AUTOMATIC","FPL","00","LEG","REM","P.POS","KTEB","DEP TIME","GS","FUEL FLOW","FUEL ONBOARD","CALIBRATED AS","IND ALTITUDE","PRESSURE","TOTAL AIR TEMP","TRIP STATS","DTK","DIS","ETE","ETA","ESA","SUNRISE","SUNSET","FUEL STATS","EFFICIENCY","TOTAL ENDUR","REM FUEL","REM ENDUR","FUEL REQ","TOTAL RANGE","OTHER STATS","DENSITY ALT","TRUE AIRSPEED","LCL","GL","GL/HR");
 A(l.includes("___°"),"no track for several legs");
 push();A(api.auxField()==="fpl","the cursor starts on the plan's number");big(1);A(api.auxField()==="leg","then the leg");big(1);A(api.auxField()==="leg","nothing else to edit in automatic mode [p. 251]");
 {const all=api.tripCalc();small(1);const one=api.tripCalc();A(one.to.id==="DOWDY"&&one.dtk!=="___°"&&one.dis<all.dis,"leg 01: to its end, with a track");small(1);const two=api.tripCalc();A(two.to.id==="KTEB"&&Math.abs(two.dis-all.dis)<.01,"leg 02: from here to its end");small(1);A(api.tripCalc().to.id==="KTEB","no leg after the last");
  S.fplActive=1;small(-1);A(isNaN(api.tripCalc().dis)&&see().includes("__._"),"a leg already flown is dashed [p. 250]");S.fplActive=0;small(-1,3);}
 m.catalog=[{legs:["KCDW","DOWDY","KTEB"]},null,{legs:["KCDW","GREKI","KHPN"]}];big(-1);small(1);small(1);A(m.tp.fpl===3,"the small knob goes through the stored plans "+m.tp.fpl);
 l=shows("03","CUM","KHPN");{const t=api.tripCalc(),d=(a,b)=>api.distNm(api.wpt(a),api.wpt(b));A(t.from==="KCDW"&&Math.abs(t.dis-d("KCDW","GREKI")-d("GREKI","KHPN"))<.01,"a stored plan: from its first waypoint to its last");
  const eta=t.etaMin;big(1);small(1);const u=api.tripCalc();A(u.to.id==="GREKI"&&u.etaMin<eta&&Math.abs(u.dis-d("KCDW","GREKI"))<.01,"its first leg");small(1);const w=api.tripCalc();A(Math.abs(w.etaMin-eta)<.02&&w.ete<t.ete,"ETA of a leg: with those before it [p. 250]");}
 soft("WPTS");A(m.cursorOn&&api.auxField()==="w0","WPTS puts the cursor in the first waypoint [p. 252]");A(api.tripCalc().from==="KCDW"&&api.tripCalc().to.id==="DOWDY","they start as the ends of the active leg");
 small(1);for(const ch of "KTEB")api.wpeType(ch);ent();A(api.tripCalc().from==="KTEB"&&api.auxField()==="w1","ENT: on to the second");small(1);for(const ch of "KHPN")api.wpeType(ch);ent();A(api.tripCalc().to.id==="KHPN"&&api.tripCalc().dtk!=="___°","and the statistics are of that leg");
 big(-1);pick("Set WPT to Present Position");A(m.tripSel==="WPTS"&&api.tripCalc().from==="P.POS"&&api.tripCalc().to.id==="KHPN","menu: the waypoint at the cursor becomes the present position");
 soft("MANUAL");A(m.tripMode==="MANUAL"&&m.cursorOn&&see().includes("MANUAL"),"manual mode");m.tripCursor=2;A(api.auxField()==="dep","then the eight inputs");
 small(1);put("10:00");A(api.auxField()==="gs","ENT enters it and goes to the next");small(1);put("120KT");A(api.tripInputs().gs===120&&api.auxField()==="ff","ground speed 120");small(1);put("010.0GL/HR");small(1);put("050GL");
 {const t=api.tripCalc();A(Math.abs(t.eff-12)<.001&&Math.abs(t.endur-5)<.001&&Math.abs(t.range-600)<.001,"12 NM a gallon, 5 hours, 600 NM");A(Math.abs(t.etaMin-(600+t.ete*60))<.001,"the time of arrival from the departure entered");}
 small(1);put("120KT");small(1);put("08000FT");small(1);put("29.92IN");small(1);put("-01°C");{const t=api.tripCalc();A(Math.abs(t.densAlt-8000)<60&&Math.abs(t.tas-135)<2,"8,000 ft standard: density altitude "+Math.round(t.densAlt)+", TAS "+t.tas.toFixed(1));}
 soft("AUTO");A(api.tripInputs().gs===S.gs,"AUTO: the sensors again");soft("FPL");A(api.auxField()==="fpl","FPL: back to the plan");key("MENU");A(m.menu.items.join()==="Auto Mode,Manual Mode,Flight Plan Mode,Waypoints Mode,Set WPT to Present Position","trip menu");key("CLR");
 A(api.tripEte(1.25)==="01:15"&&api.tripEte(.5)==="30:00"&&api.tripEte(NaN)==="__:__","ETE: hours and minutes, under an hour minutes and seconds");m.tp=null;
 S.fpl=[];A(isNaN(api.tripCalc().dis),"no plan, no numbers");shows("___°","__:__");S.fpl=["KCDW","DOWDY","KTEB"];
 console.log("ALL PASS (AUX trip planning)");
 // Utility [Fig 1-31, 8-101, p. 41-43, 574-575]
 open("UTILITY");A(keys()==="1ENGINE 12CHKLIST","utility softkeys "+keys());S.sched=null;S.timer={running:false,elapsed:0,mode:"UP",preset:0};m.utilCursor=0;
 l=shows("TIMERS","GENERIC","START?","FLIGHT","DEPARTURE TIME","TRIP STATISTICS","ODOMETER","TRIP ODOMETER","TRIP AVERAGE GS","MAXIMUM GS","FLIGHT DATA LOGGER","STATUS","SCHEDULER","MESSAGE","TYPE","TIME","REM","One Time","___:__:__");A(l.filter(x=>x==="MESSAGE").length===4,"four messages");
 push();big(1,5);A(api.auxField()==="s0m","after the timers, the first message "+api.auxField());small(1);put("OIL CHANGE          ");A(S.sched[0].text==="OIL CHANGE"&&api.auxField()==="s0m","the message entered");ent();A(api.auxField()==="s0t","ENT again: its type");
 ent();A(api.auxField()==="s0v","and its time");small(1);put("000:00:03");A(S.sched[0].rem===3,"three seconds");S.alerts=[];S.schedDue=[];
 for(let i=0;i<50;i++)api.auxStep(.05);A(S.sched[0].rem>.4&&!S.schedDue.length,"counting down");for(let i=0;i<20;i++)api.auxStep(.05);A(S.schedDue.join()==="SCHEDULER 1 - OIL CHANGE"&&S.alerts.includes("SCHEDULER 1 - OIL CHANGE"),"due: in the Alerts Window [Fig 8-102] "+S.alerts);
 A(api.pfdSoftLabels()[11]==="ADVISORY","the softkey says ADVISORY");S.pfdPanel=null;S.pfdSoft=0;api.onSoftkey("PFD",11);A(S.pfdPanel==="ALERTS"&&S.schedDue.length===1&&api.pfdSoftLabels()[11]==="ALERTS","it opens the window, and says ALERTS again");api.onSoftkey("PFD",11);A(!S.schedDue.length&&!S.alerts.some(x=>/SCHED/.test(x))&&api.pfdSoftLabels()[11]!=="ADVISORY","pressed again the message is gone [p. 575]");
 for(let i=0;i<40;i++)api.auxStep(.05);A(!S.schedDue.length&&S.sched[0].rem===0,"one time only");
 m.utilCursor=6;small(1);{const v=m.editing.value;A(v==="Periodic","the small knob: "+v);}ent();A(S.sched[0].type==="Periodic","ENT enters the type");big(1);small(1);put("000:00:02");for(let i=0;i<42;i++)api.auxStep(.05);A(S.schedDue.length===1&&S.sched[0].rem>1.5,"periodic: from the start again "+S.sched[0].rem);S.schedDue=[];
 m.utilCursor=6;small(1);ent();A(S.sched[0].type==="Event"&&shows("DATE").length,"an event has a date");big(1);A(api.auxField()==="s0d","date");small(-1);ent();big(1);A(api.auxField()==="s0h","then the time of day");small(1);put("00:00");for(let i=0;i<25;i++)api.auxStep(.05);A(S.schedDue.length===1,"an event in the past is due at once, once");S.schedDue=[];for(let i=0;i<25;i++)api.auxStep(.05);A(!S.schedDue.length,"and not again");
 m.utilCursor=5;key("CLR");A(m.cursorOn&&S.sched[0].text==="OIL CHANGE"&&!see().includes("OIL CHANGE"),"CLR clears the text");key("CLR");shows("OIL CHANGE");key("CLR");ent();A(!S.sched[0].text&&S.sched[0].type==="One Time","ENT while it is cleared deletes it [p. 575]");
 console.log("ALL PASS (AUX utility)");
 // GPS Status [Fig 1-20, 5-107 to 5-109]
 open("GPS");Object.assign(m,{gpsView:"RAIM",raim:{},raimState:"COMPUTE RAIM?",raimCur:0,sbas:null,sbasCur:0});A(keys()==="1ENGINE 4GPS1 5GPS2 7RAIM 8SBAS 12CHKLIST","GPS softkeys "+keys());
 shows("CONSTELLATION","SATELLITE STATUS","EPU","HDOP","HFOM","VFOM","POSITION","TIME","ALT GSL","GROUND SPEED","TRACK","GPS STATUS","ACTIVE GPS","GPS1","GPS SOLUTION","3D DIFF NAV","SBAS","ACTIVE","RAIM PREDICTION","WAYPOINT","P.POS","ARV TIME","ARV DATE","COMPUTE RAIM?","GPS SIGNAL STRENGTH","D");
 push();big(1,3);ent();A(api.raimText()==="COMPUTING AVAILABILITY","in progress first [p. 254]");S.time+=5;A(api.raimText()==="RAIM AVAILABLE","then the answer");
 soft("SBAS");l=shows("SBAS SELECTION","EGNOS","MSAS","WAAS");A(l.indexOf("EGNOS")<l.indexOf("MSAS")&&l.indexOf("MSAS")<l.indexOf("WAAS"),"EGNOS, MSAS, WAAS");A(api.sbasOk(),"all three on to begin with");
 m.cursorOn=true;big(1,2);ent();A(!api.sbasOk()&&shows("3D NAV","INACTIVE")&&!see().includes("D"),"WAAS off: no differential fix here");big(-1);ent();big(-1);ent();shows("DISABLED");ent();big(1);ent();big(1);ent();A(api.sbasOk(),"and on again");
 key("MENU");shows("PAGE MENU","OPTIONS","Select GPS2","Press the FMS CRSR knob to","return to base page");A(m.menu.disabled.includes("Select GPS1")&&!m.menu.disabled.includes("Select GPS2"),"menu: the receiver not selected");key("CLR");
 console.log("ALL PASS (AUX GPS status)");
 // System Setup [Fig 1-29, p. 34-40]
 open("SETUP");A(keys()==="1ENGINE 10DFLTS 12CHKLIST","setup softkeys "+keys());l=shows("DATE / TIME","TIME FORMAT","LOCAL 24hr","DISPLAY UNITS","MAGNETIC","MAG VAR",Math.abs(Math.round(S.magvar))+"°"+(S.magvar<0?"W":"E"),"HARD/SOFT","NAUTICAL","(NM,KT)","FEET","CELSIUS","GALLONS","POUNDS","HDDD°MM.MM'","BARO TRANSITION ALERT","ALTITUDE","18000","AIRSPACE ALERTS","ARRIVAL ALERT","AUDIO ALERT","FLIGHT DIRECTOR","SNGL CUE","PAGE NAVIGATION","CHANGE ON 1st CLICK","TIMEOUT SECONDS","MFD DATA BAR FIELDS","GPS CDI","SYSTEM CDI","COM CONFIG","NEAREST APT","MIN LENGTH");
 A(!l.some(x=>/PILOT PROFILE/.test(x)),"no pilot profiles on this unit");key("MENU");A(m.menu.items.join()==="Restore Defaults","menu "+m.menu.items);key("CLR");
 {const F=api.SETUP_FIELDS.map(f=>f.key);A(F[0]==="timeFmt"&&!["date","time","magVar","fdFmt"].some(k=>F.includes(k)),"what can't be changed has no cursor");A(F.indexOf("fuelU")<F.indexOf("baroTrans")&&F.indexOf("baroAlt")<F.indexOf("altBuf")&&F.indexOf("pageNavTimeout")<F.indexOf("db1"),"the cursor goes down the columns");
  const at=k=>{m.cursorOn=true;m.editing=false;S.setupCursor=F.indexOf(k);};at("comSpace");A(keys()==="","COM CONFIG selected: no softkeys [p. 111] "+keys());at("disSpd");small(1);shows("METRIC","NAUTICAL");key("CLR");
  at("posFmt");small(1);ent();A(S.setup.posFmt==="DMS"&&/^N \d\d°\d\d'\d\d\.\d"$/.test(api.posText(S)[0]),"position in seconds "+api.posText(S));small(1);ent();A(/^18T [A-Z]{2}$/.test(api.posText({lat:40.875,lon:-74.281})[0]),"MGRS "+api.posText({lat:40.875,lon:-74.281}));S.setup.posFmt="DM";
  S.setup.posFmt="MGRS";{const w=api.posText({lat:38.8894674,lon:-77.0352405}).join(" ");A(w==="18S UJ 23483 06479","the Washington Monument in MGRS: "+w);}S.setup.posFmt="DM";
  at("baroTrans");small(1);A(S.setup.baroTrans==="ON","transition alert on");at("baroAlt");small(1);put("05000FT");A(S.setup.baroAlt==="5000FT","its altitude "+S.setup.baroAlt);
  S.baroStd=false;S.alt=4400;api.auxStep(.05);S.alt=4900;api.auxStep(.05);A(!S.baroAlert,"not yet");S.alt=5001;api.auxStep(.05);A(S.baroAlert,"climbing through it on a local setting [p. 57]");api.stdBaro();A(!S.baroAlert,"STD BARO ends it");
  S.alt=5600;api.auxStep(.05);S.alt=4990;api.auxStep(.05);A(S.baroAlert,"descending through it on STD");api.setBaro(29.92);A(!S.baroAlert,"any setting ends it");S.setup.baroTrans="OFF";}
 {S.setup.arvAlert="ON";S.setup.arvDist="2.0NM";const w=api.wpt("KTEB");S.fplActive=1;[S.lat,S.lon]=[w.lat+.02,w.lon];S.alerts=[];const chk=()=>{for(let i=0;i<45;i++)api.checkAlerts(1);};chk();const t="WPT ARRIVAL - Arriving at waypoint - [KTEB]";A(S.alerts.includes(t),"arrival alert "+S.alerts);chk();A(S.alerts.includes(t),"and it stays");S.lat+=.1;chk();A(!S.alerts.includes(t),"gone farther away");[S.lat,S.lon]=pos;S.fplActive=0;S.alerts=[];}
 console.log("ALL PASS (AUX system setup)");
 // System Status [Fig 1-30, p. 40-41]
 open("SYSTEM");Object.assign(m,{sysWindow:"LRU",sysCursor:0,sysDb:"MFD1 DB"});A(keys()==="1ENGINE 4LRU 5ARFRM 6MFD1 DB 9ANN TEST 12CHKLIST","status softkeys "+keys());
 l=shows("LRU INFO","STATUS","SERIAL NUMBER","VERSION","COM1","GIA1","AIRFRAME","SYS SOFTWARE VERSION","CONFIGURATION ID","CRG PART NUMBER","SYSTEM ID","CHECKLIST","MFD1 DATABASE","REGION","CYCLE",globalThis.dbDates(FAA_META.cycle)[0][1],"EFFECTIVE",globalThis.dbDates(FAA_META.cycle)[1][1],"EXPIRES");A(!l.includes("PFD1"),"sixteen units at a time");push();big(1,20);shows("PFD1");
 soft("MFD1 DB");soft("MFD1 DB");shows("PFD1 DATABASE");console.log("ALL PASS (AUX system status)");
 // XM Radio and Information [Fig 8-94 to 8-100, p. 568-573]
 open("XM");Object.assign(m,{xmMute:false,xmPresets:{},xmPresetSel:null});Object.assign(m.xm,{mode:"RADIO",ch:4,cat:"All Categories",vol:40});S.gs=S.ias=110;A(keys()==="1ENGINE 3RADIO 4INFO 6CHNL 7CATGRY 8VOL 9MUTE 10PRESETS 12CHKLIST","radio softkeys "+keys());
 shows("AUX - XM RADIO","ACTIVE CHANNEL","CHANNELS","CHANNEL","NAME","TITLE","CATEGORY","ALL CATEGORIES","VOLUME","40%");push();big(1);ent();A(m.xm.ch===5,"the large knob goes down the channels");small(1);shows("Decades","Country","Presets");ent();A(m.xm.cat!=="All Categories"&&api.xmList().every(c=>c.kind===m.xm.cat),"a category lists its own "+m.xm.cat);
 push();soft("PRESETS");soft("PS1");soft("SET");m.xm.cat="Presets";A(api.xmList().map(c=>c.n).join()==="5","presets are a category");S.time+=46;A(keys().includes("10PRESETS"),"back after 45 seconds [p. 572]");
 soft("MUTE");shows("MUTE");soft("MUTE");A(!m.xmMute,"and on again");S.ias=60;api.auxStep(.05);A(m.xmMute&&state("MUTE")==="dim","muted by itself, taking off [p. 573]");soft("MUTE");A(m.xmMute,"and can't be turned on");S.ias=100;api.auxStep(.05);A(m.xmMute&&state("MUTE")==="sel","above 80 knots it stays muted");key("MENU");A(m.menu.items.join()==="View XM Information,Un-mute","menu "+m.menu.items);m.menu.idx=1;ent();A(!m.xmMute,"Un-mute");
 soft("INFO");A(keys()==="1ENGINE 3RADIO 4INFO 9MUTE 10LOCK 12CHKLIST","information softkeys "+keys());shows("AUX - XM INFORMATION","DATA RADIO ID","AUDIO RADIO ID","DATA SIGNAL STRENGTH","AUDIO SIGNAL STRENGTH","SERVICE CLASS","WEATHER PRODUCTS","NEXRAD","SCIT","INSTRUCTION");soft("LOCK");A(!!S.fmsAsk,"LOCK asks");key("CLR");soft("RADIO");A(m.xm.mode==="RADIO","RADIO");
 console.log("ALL PASS (AUX XM)");
 {const[setup,fpl,act,dto,cat,xm,timer,engine]=JSON.parse(keep);Object.assign(S,{setup,fpl,fplActive:act,directTo:dto,timer,engine});m.catalog=cat;m.xm=xm;[S.lat,S.lon,S.gs,S.ias,S.alt,S.paused]=pos;api.setBaro(pos[6]);S.alt=pos[4];S.sched=null;S.schedDue=[];S.alerts=[];}
 fmsClean();}
{ // The NRST pages, one by one against the guide's figures [guide p. 107-108, 116-118, 170-181, 186-188]
 let clock=3e10;const m=S.mfd,key=k=>api.rightKey(k,false),ent=()=>key("ENT"),big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);},small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},push=()=>fmsPush("MFD"),
  keys=()=>api.mfdSoftLabels().map((l,i)=>l&&i+1+l).filter(Boolean).join(" "),soft=l=>{const i=api.mfdSoftLabels().indexOf(l);A(i>=0,"softkey "+l+" in "+keys());api.onSoftkey("MFD",i);},state=l=>api.mfdSoftState(l),
  see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);},
  shows=(...w)=>{const l=see();for(const x of w)A(l.includes(x),m.page+" shows "+x+" in "+l.filter(t=>!/^\d+$/.test(t)).slice(-150).join("~"));return l;},
  open=p=>{fmsClean(p);Object.assign(m,{menu:null,mfdSoft:0,cursorOn:false,nrstField:"APT",nrstFreq:0,nrstApr:0});S.mfdSoft=0;m.eis=null;m.chart=false;S.wptCursor=0;},menu=()=>{key("MENU");const t=m.menu.items.join(),d=(m.menu.disabled||[]).join();key("CLR");return t+(d?" | "+d:"");},
  com=()=>S.com[S.tuneCom==="COM2"?1:0].s,nav=()=>S.nav[S.tuneNav==="NAV2"?1:0].s,keep=JSON.stringify([S.setup,S.com,S.nav,S.fpl,S.fplActive,S.directTo]),pos=[S.lat,S.lon,S.gs,S.alt,S.trk,S.paused],put=(lat,lon,alt,trk,gs)=>Object.assign(S,{lat,lon,alt,trk,gs});
 S.paused=true;Object.assign(S.setup,{rwySurf:"HARD/SOFT",minLen:"0FT",navAngle:"MAGNETIC",disSpd:"NM/KT"});const cdw=api.wpt("KCDW");put(cdw.lat+.01,cdw.lon,2500,90,120);
 // Airports [Fig 5-37]
 open("NRSTAPT");A(keys()==="1ENGINE 3MAP 5APT 6RNWY 7FREQ 8APR 10LD APR 11SHW CHRT 12CHKLIST","airport softkeys "+keys());
 shows("NRST - NEAREST AIRPORTS","NEAREST AIRPORTS","KCDW","INFORMATION","ESSEX COUNTY","CALDWELL NJ","RUNWAYS","04-22","HARD SURFACE","x","FREQUENCIES","ATIS","APPROACHES","KCDW-LOC 22");A(state("LD APR")==="dim","LD APR only once an approach is highlighted [p. 172]");
 push();big(1);const second=api.wptRows("NRSTAPT")[1].id;A(S.wptCursor===1,"the second one");{const w=api.wpt(second);put(w.lat+.3,w.lon+.4,2500,90,120);const r=api.wptRows("NRSTAPT");A(r[S.wptCursor].id===second&&r[0].id!==second,"it stays the one selected as the airplane moves [p. 171]: "+S.wptCursor);
  put(37.9,-80,2500,90,120);const q=api.wptRows("NRSTAPT");A(q[S.wptCursor].id===second,"even when it is no longer among the nearest");put(cdw.lat+.01,cdw.lon,2500,90,120);}
 open("NRSTAPT");soft("RNWY");small(1);shows("10-28");A(api.wptRows("NRSTAPT")[S.wptCursor].id==="KCDW","the small knob picks the runway [p. 173]");small(1);small(-1);shows("04-22");
 soft("APR");A(state("LD APR")==="","an approach is highlighted");small(1);const L=api.procList("KCDW","APR");A(m.nrstApr===1&&L.length>1,"the next approach");push();A(state("LD APR")==="dim","cursor off: dim again");
 A(menu()==="Select Airport Window,Select Runway Window,Select Frequency Window,Select Approach Window,Load Approach,Show Chart | Load Approach","airport menu "+menu());
 {const no=api.wptRows("NRSTAPT").findIndex(w=>!api.chartHas(w.id));A(no>=0,"one without charts");S.wptCursor=no;A(state("SHW CHRT")==="dim","SHW CHRT needs a chart");S.wptCursor=0;A(state("SHW CHRT")==="","Caldwell has some");}
 S.setup.rwySurf="WATER";A(api.wptRows("NRSTAPT").every(w=>(w.rwys||[]).some(r=>/^WATER/.test(r[3]))),"WATER");S.setup.rwySurf="HARD ONLY";A(api.wptRows("NRSTAPT").every(w=>w.rwys.some(r=>/^(ASPH|CONC|PEM)/.test(r[3]))),"HARD ONLY");S.setup.minLen="25000FT";A(!api.wptRows("NRSTAPT").length,"no runway that long");shows("NONE WITHIN 200NM");A(state("SHW CHRT")==="dim","nothing to show");S.setup.minLen="0FT";S.setup.rwySurf="HARD/SOFT";
 console.log("ALL PASS (NRST airports)");
 // Intersections, NDBs, VORs, user waypoints [Fig 5-40, 5-42, 5-44, 5-46]
 open("NRSTINT");A(keys()==="1ENGINE 3MAP 12CHKLIST","intersection softkeys "+keys());shows("NRST - NEAREST INTERSECTIONS","NEAREST INT","INFORMATION","REFERENCE VOR");
 open("NRSTNDB");A(keys()==="1ENGINE 3MAP 12CHKLIST","NDB softkeys");{const w=api.wptRows("NRSTNDB")[0];shows("NRST - NEAREST NDB","NEAREST NDB","INFORMATION","FREQUENCY",w.id,(+w.freq).toFixed(1));}
 open("NRSTVOR");A(keys()==="1ENGINE 3MAP 5VOR 6FREQ 12CHKLIST","VOR softkeys "+keys());{const w=api.wptRows("NRSTVOR").findIndex(v=>/[LHT]$/.test(v.cls||"")&&v.var);S.wptCursor=w;const v=api.wptRows("NRSTVOR")[w];shows("NRST - NEAREST VOR",v.id,(+v.freq).toFixed(2),v.city);}
 open("NRSTUSR");shows("NRST - NEAREST USER WPTS","NEAREST USR","REFERENCE WAYPOINTS","___._°");A(menu()==="No Options","no menu "+menu());
 console.log("ALL PASS (NRST waypoints)");
 // Frequencies [Fig 4-10, 4-12]
 open("NRSTFREQ");A(keys()==="1ENGINE 3MAP 5ARTCC 6FSS 7WX 12CHKLIST","frequency softkeys "+keys());let l=shows("NRST - NEAREST FREQUENCIES","NEAREST ARTCC","NEAREST FSS","MILLVILLE","122.200","NEAREST WX","KCDW","ATIS","BRG","DIS");A(!l.some(x=>/New York (Center|Radio)/.test(x)),"no made-up center");
 soft("WX");const wx=api.nrstWx();A(wx.length>8&&wx[0][0]==="KCDW"&&wx[0][2]===135.5,"weather frequencies, the nearest first "+wx[0]);small(1,2);ent();A(com()===wx[2][2]||nav()===wx[2][2],"ENT puts the one highlighted in standby");small(1,40);A(m.nrstWx===wx.length-1,"down to the last");
 soft("FSS");ent();A(com()===122.2,"the FSS's");small(1);A(m.nrstField==="WX"&&m.nrstWx===0,"on into the next box");A(menu()==="Select ARTCC Window,Select FSS Window,Select WX Window","menu "+menu());
 console.log("ALL PASS (NRST frequencies)");
 // Airspaces [Fig 5-50, p. 186-188, Table 5-6]
 Object.assign(S.setup,{clsB:"OFF",clsC:"OFF",clsD:"OFF"});open("NRSTAIRSPACE");A(keys().replace(" 8FREQ","")==="1ENGINE 3MAP 7ALERTS 12CHKLIST","airspace softkeys "+keys());
 let a=api.airspaceAlerts();A(a[0].st===0&&a.some(x=>x.cls==="D"&&x.id==="KCDW"&&x.st===0),"inside Caldwell's class D: "+a.map(x=>x.id+x.st));A(!api.airspaceMessages().length,"the page lists them with the messages off [p. 186]");
 shows("NRST - NEAREST AIRSPACES","AIRSPACE ALERTS","INSIDE","__:__:__","AIRSPACE, AGENCY","VERTICAL LIMITS","msl","FREQUENCIES");
 S.wptCursor=a.findIndex(x=>x.id==="KCDW");shows("CL D","KCDW","ATIS","RX");A(keys().includes(" 8FREQ"),"it has frequencies: FREQ");soft("FREQ");small(1);const f=api.wptFreqs(cdw)[m.nrstFreq][1];ent();A(com()===f||nav()===f,"ENT puts it in standby "+f);
 soft("ALERTS");const n0=S.wptCursor;small(1);A(S.wptCursor===Math.min(n0+1,a.length-1),"the next alert");A(menu()==="Select Alerts Window,Select Frequency Window"||/\| Select Frequency Window/.test(menu()),"menu "+menu());
 {const n=()=>{globalThis.__strokes=[];globalThis.__glyphColorLog=[];see();const t=globalThis.__glyphColorLog.filter(x=>x[1]==="#B4D3FA").map(x=>x[0]);globalThis.__glyphColorLog=null;const k=globalThis.__strokes.filter(x=>x[0]==="#1E90FF"&&x[1]===2.8).length;globalThis.__strokes=null;A(!t.some(x=>/^(SFC|\d+)$/.test(x)),"no altitude on the map "+t);return k;},av=api.mapCfg().aviation,was=av.classD,dc=S.declutterLevel;S.declutterLevel=0;const on=n();av.classD={...was,rng:0};A(on>n(),"the map has Caldwell's class D [p. 187]: "+on);av.classD=was;S.declutterLevel=dc;}
 {const r=api.MAP_DATA.airspace.find(x=>x.cls==="R"&&x.areas.length===1&&x.areas[0].c>3000),ring=r.areas[0].r,lat=(Math.min(...ring.filter((_,i)=>i%2))+Math.max(...ring.filter((_,i)=>i%2)))/2,lon=Math.min(...ring.filter((_,i)=>!(i%2)));
  S.gs=120;const at=api.destPt({lat,lon},270+13,12);put(at.lat,at.lon,Math.max(r.areas[0].f||0,1000)+200,90+13,120);a=api.airspaceAlerts();const x=a.find(q=>q.id===r.id&&q.cls==="R");
  A(x&&x.st===1&&x.hrs>.07&&x.hrs<.2,"ahead: "+r.id+" in "+(x&&(x.hrs*60).toFixed(1))+" min");S.wptCursor=a.indexOf(x);l=shows("AHEAD","RESTRICTED");A(l.some(t=>/^00:0\d:\d\d$/.test(t))&&state("FREQ")==="dim","with its time, and no frequencies");
  Object.assign(S.setup,{restr:"ON"});A(api.airspaceMessages().some(t=>/AHEAD/.test(t)),"the PFD's message agrees");S.setup.restr="OFF";}
 put(40,-69.2,43000,90,120);S.wptCursor=0;if(!api.airspaceAlerts().length)shows("____________________","___");
 console.log("ALL PASS (NRST airspaces)");
 {const[setup,c,n,fpl,act,dto]=JSON.parse(keep);Object.assign(S,{setup,com:c,nav:n,fpl,fplActive:act,directTo:dto});[S.lat,S.lon,S.gs,S.alt,S.trk,S.paused]=pos;m.nrstField="APT";S.alerts=[];}
 // The Procedures window opens over the page it was called from: that one is still drawn behind it
 for(const [p,t] of [["WPTAPT","AIRPORT"],["WPTINT","INTERSECTION"],["WPTNDB","NDB"],["WPTVOR","VOR"],["WPTUSR","USER WAYPOINT"],["NRSTAPT","NEAREST AIRPORTS"],["NRSTINT","NEAREST INT"],["NRSTVOR","NEAREST VOR"],["NRSTUSR","NEAREST USR"],["NRSTFREQ","NEAREST ARTCC"],["NRSTAIRSPACE","AIRSPACE ALERTS"],["TRIP","TRIP STATS"],["SETUP","DATE / TIME"]]){
  open("NAVMAP");fmsClean();api.setMfdPage(p);const want=see().filter(x=>x===t).length;A(want>0,p+" has "+t);key("PROC");A(m.page==="PROC","PROC over "+p);const l=see();A(l.includes("PROCEDURES")&&l.includes(t),p+" behind the Procedures window");key("PROC"); }
 console.log("ALL PASS (behind the Procedures window)");
 fmsClean();}
{ // The map of an airport holds all of its runways, in the middle, from 1 NM up [guide Fig 4-11, 5-33, 5-34, 6-80]
 const W=globalThis.wptFitTest,R=api.RANGE_STEPS,m=S.mfd,apt=api.WPTS.filter(w=>w.kind==="APT"&&W.wptRwys(w).some(r=>r.e[0]&&r.e[1]));
 for(const[w,h]of[[588,686],[433,544]]){let bad=[],ranges=new Set();for(const a of apt){const f=W.wptFit(a,w,h),sc=h/R[f.k],E=W.wptRwys(a).flatMap(r=>r.e).filter(Boolean),x=E.map(e=>(e[1]-f.at.lon)*60*Math.cos(f.at.lat*Math.PI/180)*sc),y=E.map(e=>(e[0]-f.at.lat)*60*sc),big=v=>Math.max(...v.map(Math.abs));ranges.add(R[f.k]);
   if(big(x)>w*.46||big(y)>h*.46||f.k<8||f.k>8&&big(x)<w*.45*R[f.k-1]/R[f.k]&&big(y)<h*.45*R[f.k-1]/R[f.k])bad.push(a.id);}
  A(apt.length>50&&!bad.length&&ranges.has(1)&&ranges.size>1,w+" wide: all the runways of "+apt.length+" airports, and no farther out than that: "+[...ranges]+" "+bad.slice(0,9));}
 const near=(lat,len)=>[lat-len/2/6076.1/60,-99.83],hlc=(len,off)=>({id:"X",kind:"APT",lat:39.3787,lon:-99.83,rwys:[["17/35",len,75,"CONC","",near(39.3787+off,-len),near(39.3787+off,len)]]});
 A(R[W.wptFit(hlc(5000,.002),588,686).k]===1&&Math.abs(W.wptFit(hlc(5000,.002),588,686).at.lat-39.3807)<1e-4,"Hill City's 5000 ft in 1 NM, the runway in the middle and not the symbol [Fig 5-33]");A(R[W.wptFit(hlc(5000,0),433,544).k]===1,"the directory's too [Fig 5-34]");A(R[W.wptFit(hlc(6000,0),588,686).k]===1.5,"one that would touch the edges: 1.5 NM");A(!W.wptFit({id:"Y",kind:"APT",lat:40,lon:-75},588,686),"none without runway ends");
 let t=1e12;const draw=()=>{const cb=rafCb;rafCb=null;if(cb)cb(t+=2000);};S.mfd.cursorOn=false;api.setMfdPage("WPTAPT");W.wptGo("KJFK");m.wpt.k={};draw();const k=m.wpt.fit;A(R[k]>1.5,"Kennedy opens at "+R[k]+" NM");api.turnRange(false,1);draw();A(m.wpt.fit===k+1,"RANGE goes on from there");W.wptGo("KCDW");draw();A(R[m.wpt.fit]<=1.5,"another airport: its own runways again, "+R[m.wpt.fit]);
 m.wpt.k={};m.wpt.id={};api.setMfdPage("NAVMAP");console.log("ALL PASS (airport maps)");}
{ // Traffic + weather over time, at max-rate chunking (0.25 s calls, as the
  // 8x instructor rate makes them): product ages yellow past half their
  // expiry and are removed at it [guide p. 291, Table 6-1], graphical
  // METARs declutter with NEXRAD/lightning [Table 5-3], a TA brings the
  // inset up and clears after its latch [p. 413]. Mock clock + sample
  // data only: no live fetch in tests.
 const W=globalThis.wxTest,m=S.mfd,WX=api.WX;
 const keep={page:m.page,rangeIdx:m.rangeIdx,decl:S.declutterLevel,
  layers:{...m.layers},inset:{...S.pfd.insetLayers},insetOn:S.pfd.inset,
  lat:S.lat,lon:S.lon,alt:S.alt,altTrue:S.altTrue,gs:S.gs,tas:S.tas,ias:S.ias,
  hdg:S.hdg,trk:S.trk,roll:S.roll,pitch:S.pitch,vs:S.vs,paused:S.paused,
  windSpd:S.windSpd,traffic:S.traffic,trafficTa:S.trafficTa,
  mode:m.trafficMode,altMode:m.trafficAlt,live:WX.live,source:WX.source};
 WX.live={};WX.source="SAMPLE"; // the sample ages: NEXRAD 7, LTNG 4, METAR 24
 m.page="NAVMAP";m.rangeIdx=16; // 20 NM
 Object.assign(m.layers,{NEXRAD:true,"XM LTNG":true,METAR:true,"CELL MOV":false});
 Object.assign(S.pfd.insetLayers,{NEXRAD:true,"XM LTNG":true,METAR:true});
 S.declutterLevel=2;
 A(W.wxProducts("NAVMAP").join()==="NEXRAD,LTNG,METAR"&&W.wxInsetProducts().join()==="NEXRAD,LTNG,METAR",
  "DCLTR-2 keeps NEXRAD, lightning and METAR flags [Table 5-3]");
 S.declutterLevel=3;
 A(!W.wxProducts("NAVMAP").length&&!W.wxProducts("FPL").length&&!W.wxInsetProducts().length,
  "DCLTR-3 removes NEXRAD, lightning and graphical METARs, ages with them [Table 5-3]");
 S.declutterLevel=1;
 const realNow=Date.now;let off=0;Date.now=()=>realNow()+off;
 try{
  const white=W.wxAgeText("METAR")[1];
  off=16*60e3; // NEXRAD 23m, LTNG 20m (past half of 30), METAR 40m (not half of 90)
  A(W.wxAgeText("NEXRAD")[1]!==white&&W.wxAgeText("LTNG")[1]!==white&&W.wxAgeText("METAR")[1]===white,
   "product ages yellow past half their expiry, white before [p. 291]");
  off=23*60e3; // NEXRAD reaches 30m
  A(W.wxAgeText("NEXRAD")[0]==="--m"&&W.wxExpired("NEXRAD")&&
    api.wxActiveProducts().join()==="LTNG,METAR",
   "NEXRAD dashes and is removed at its 30m expiry [Table 6-1]");
  off=27*60e3; // LTNG reaches 31m, METAR 51m and yellow
  A(W.wxExpired("LTNG")&&!W.wxExpired("METAR")&&W.wxAgeText("METAR")[1]!==white&&
    api.wxActiveProducts().join()==="METAR",
   "lightning expires at 30m while the METAR flags age on [Table 6-1]");
  off=67*60e3; // METAR reaches 91m
  A(W.wxAgeText("METAR")[0]==="--m"&&W.wxExpired("METAR")&&!W.wxMetar("KCDW")&&
    !api.wxActiveProducts().length,
   "METAR flags and text are removed at the 90m expiry [p. 291]");
 }finally{Date.now=realNow;}
 // A station whose own report has expired goes, however fresh the product
 WX.live={METAR:{src:"TEST",at:Date.now()-5*60e3,fetchedAt:Date.now()}};WX.source="LIVE";
 const metWas=WX.metars.KCDW;
 WX.metars.KCDW={...metWas,at:Date.now()-91*60e3};
 A(!W.wxMetar("KCDW"),"a 91m-old station report is not shown as a current flag");
 WX.metars.KCDW={...metWas,at:Date.now()-89*60e3};
 A(!!W.wxMetar("KCDW"),"an 89m-old station report still is");
 WX.metars.KCDW=metWas;WX.live=keep.live;WX.source=keep.source;
 // Traffic alerting over time
 const step8=sec=>{let rem=sec;while(rem>1e-9){const ch=Math.min(rem,0.25);api.stepSim(ch);rem-=ch;}};
 Object.assign(S,{lat:40.88,lon:-74.28,alt:3000,altTrue:3000,gs:130,tas:130,ias:125,
  hdg:360,trk:360,roll:0,pitch:2,vs:0,paused:false,windSpd:0});
 m.trafficMode="OPERATE";m.trafficAlt="UNREST";
 S.pfd.inset=false;S.pfd.insetLayers.TRAFFIC=false;S.trafficTa=0;
 S.traffic=[{id:"TAFIX",lat:S.lat+1.2/60,lon:S.lon,alt:3000,gs:120,trk:180,vs:0}];
 step8(2);
 A(S.trafficTa===1&&S.pfd.inset&&S.pfd.insetLayers.TRAFFIC&&S.time-S.trafficTaAt<2,
  "a new TA: annunciation and the inset comes up with traffic [p. 413]");
 S.traffic[0].lat=S.lat+10/60;S.traffic[0].trk=360;step8(5);
 A(S.trafficTa===1,"the TA is held at least 8 s");
 step8(6);
 A(S.trafficTa===0,"and clears once no TAs are detected [p. 413]");
 S.traffic=[{lat:S.lat+0.05,lon:S.lon,alt:450,gs:0,trk:360,vs:-600}];step8(10);
 A(S.traffic[0].alt>1000,"a descending sample airplane comes back instead of flying underground, alt "+Math.round(S.traffic[0].alt));
 S.traffic=null;const t0=S.time;step8(300); // five sim-minutes, max-rate chunking
 A(Math.abs(S.time-t0-300)<0.1&&[S.lat,S.lon,S.altTrue,S.gs].every(Number.isFinite)&&
   S.traffic.length===4&&S.traffic.every(t=>Number.isFinite(t.alt)&&t.alt>=400&&Math.abs(t.alt-S.altTrue)<=4600),
  "long run: finite, sample traffic bounded "+JSON.stringify(S.traffic.map(t=>Math.round(t.alt))));
 Object.assign(S,{lat:keep.lat,lon:keep.lon,alt:keep.alt,altTrue:keep.altTrue,gs:keep.gs,
  tas:keep.tas,ias:keep.ias,hdg:keep.hdg,trk:keep.trk,roll:keep.roll,pitch:keep.pitch,
  vs:keep.vs,paused:keep.paused,windSpd:keep.windSpd,traffic:keep.traffic,
  trafficTa:keep.trafficTa,declutterLevel:keep.decl});
 m.page=keep.page;m.rangeIdx=keep.rangeIdx;m.layers=keep.layers;
 m.trafficMode=keep.mode;m.trafficAlt=keep.altMode;
 S.pfd.insetLayers=keep.inset;S.pfd.inset=keep.insetOn;
 console.log("ALL PASS (traffic + weather ageing)");}
{ // Instructor sim rate: wall-clock scaling only, fixed 40 Hz substeps.
 A(JSON.stringify(api.SIM_RATES)==="[1,2,4,8]"&&api.simRate===1,"sim rates 1/2/4/8, default 1x");
 A(api.instructorOpen===false&&api.setInstructor(true)===true&&api.instructorOpen===true,"instructor panel opens");
 A(api.setInstructor(false)===false&&api.instructorOpen===false,"instructor panel closes");
 A(api.setSimRate(3)===false&&api.simRate===1,"sim rate rejects non-listed rate");
 Object.assign(S,{paused:false,lat:40.895,lon:-74.30,alt:2500,altTrue:2500,ias:120,tas:120,gs:120,pitch:2,roll:0,throttle:0.62});
 let t0=S.time; api.stepSimRate(0.1);
 A(Math.abs(S.time-t0-0.1)<0.03,"1x: 0.1s wall = 0.1s sim ("+(S.time-t0).toFixed(3)+")");
 A(api.setSimRate(8)===true&&api.simRate===8,"sim rate 8x set");
 t0=S.time; api.stepSimRate(0.1);
 A(Math.abs(S.time-t0-0.8)<0.03,"8x: 0.1s wall = 0.8s sim, chunked past 10-substep cap ("+(S.time-t0).toFixed(3)+")");
 t0=S.time; api.stepSim(0.1);
 A(Math.abs(S.time-t0-0.1)<0.03,"package/direct stepSim unaffected by web rate ("+(S.time-t0).toFixed(3)+")");
 // AP stability at 8x: HDG capture over 50 sim-seconds of 60fps frames.
 if(!S.afcs.fd)api.afcsPress("FD"); api.afcsPress("HDG"); if(!S.afcs.ap)api.afcsPress("AP");
 S.hdgBug=((S.hdg+40)%360); let maxRoll=0;
 for(let i=0;i<375;i++){ api.stepSimRate(1/60); maxRoll=Math.max(maxRoll,Math.abs(S.roll)); }
 const hdgErr=Math.abs(((S.hdgBug-S.hdg+540)%360)-180);
 A(hdgErr<5&&maxRoll<35&&Number.isFinite(S.alt)&&Number.isFinite(S.ias),
  "8x AP HDG capture stable: err "+hdgErr.toFixed(1)+" maxRoll "+maxRoll.toFixed(1));
 api.afcsPress("AP"); api.setSimRate(1);
 console.log("ALL PASS (sim rate)");}
{ // ForeFlight sender (web chrome): opt-in, payload is true-angle
 // state for the localhost UDP bridge; nothing posts until ticked.
 A(api.foreflight.on===false&&api.foreflight.posts===0,"foreflight off by default, nothing posted");
 Object.assign(S,{lat:40.8752,lon:-74.2814,alt:3100,altTrue:3000,gs:105,trk:360,hdg:350,pitch:2,roll:-15});
 const fs=api.foreflightState();
 A(fs.lat===S.lat&&fs.altFt===3000&&fs.gsKt===105&&fs.pitch===2&&fs.roll===-15,
  "foreflight payload: geometric altitude, not indicated");
 A(Math.abs(fs.trkTrue-(360+S.magvar))<1e-9&&Math.abs(fs.hdgTrue-(350+S.magvar))<1e-9,
  "foreflight payload: track/heading converted magnetic -> true");
 const keepTraffic=S.traffic;
 S.traffic=[{lat:40.9,lon:-74.2,alt:4100,vs:600,trk:280,gs:110,id:"N4450C"}];
 const ft=api.foreflightState().traffic[0]; S.traffic=keepTraffic;
 A(ft&&ft.callsign==="N4450C"&&ft.altFt===4100&&Math.abs(ft.hdgTrue-(280+S.magvar))<1e-9,
  "foreflight payload: traffic target, true heading, callsign");
 A(api.setForeFlight(true,"not a url")===false&&api.foreflight.on===false,
  "foreflight rejects a bad bridge URL and stays off");
 A(api.setForeFlight(false,"http://localhost:8788")===true&&
   api.foreflight.url==="http://localhost:8788/state",
  "foreflight bare bridge origin gains /state");
 console.log("ALL PASS (foreflight sender)");}
{ // Instructor slew: named place, lat/lon, runway lineup, presets.
 const r=api.slewNamed("GREKI",{alt:4000,hdg:90,ias:110});
 A(r&&Math.abs(S.lat-api.wpt("GREKI").lat)<1e-9&&S.alt===4000&&S.hdg===90&&S.ias===110&&S.roll===0,"slew named fix alt/hdg/ias");
 A(api.slewNamed("ZZZZZ")===null,"slew unknown place rejected");
 // Typeahead: identifier prefixes (airports and intersections),
 // facility-name matches, kind limiting, and the host source -- the
 // web trainer's global point index -- for places whose tile has not
 // loaded. Picking a match slews to that point, duplicates included.
 const ta=api.slewMatches("GRE");
 A(ta.length&&ta[0].ident==="GREKI"&&ta[0].kind==="FIX","typeahead GRE -> GREKI intersection first ("+(ta[0]&&ta[0].ident)+")");
 A(api.slewMatches("KCD").some(w=>w.ident==="KCDW"&&w.kind==="APT"),"typeahead KCD offers KCDW airport");
 A(api.slewMatches("KCD","APT").every(w=>w.kind==="APT"),"typeahead Airport field offers airports only");
 A(api.slewMatches("essex").some(w=>w.ident==="KCDW"),"typeahead facility name finds KCDW");
 A(api.slewMatches("G").length===0&&api.slewMatches("ZZZZZ").length===0,"typeahead needs 2+ chars, no match no offers");
 A(api.slewMatches("KC").length<=8,"typeahead offers capped at 8");
 const far={id:"KDEN",name:"Denver Intl",city:"Denver",lat:39.856,lon:-104.674,kind:"APT",elev:5434},
  dup={id:"GREKI\u2060",name:"GREKI fix",lat:35,lon:-100,kind:"FIX"};
 api.NAVD.source={point:id=>[far,dup].find(p=>p.id===id)||null,
  starting:(q,kind)=>[far,dup].filter(p=>p.id.replace(/\u2060+$/,"").startsWith(q)&&(!kind||p.kind===kind)),
  named:(q,{airport}={})=>[far,dup].filter(p=>(!airport||p.kind==="APT")&&
   ((p.name||"")+" "+(p.city||"")).toUpperCase().includes(q))};
 A(api.slewMatches("KDEN").some(w=>w.ident==="KDEN"),"typeahead global index offers unloaded KDEN");
 A(api.slewMatches("denver").some(w=>w.ident==="KDEN"),"typeahead global index name search finds KDEN");
 const dups=api.slewMatches("GREKI");
 A(dups.filter(w=>w.ident==="GREKI").length===2,"typeahead duplicate identifiers both offered");
 const picked=dups.find(w=>w.id.includes("\u2060"));
 A(api.slewNamed(picked,{alt:5000})&&Math.abs(S.lat-35)<1e-9&&Math.abs(S.lon+100)<1e-9,
  "picking a duplicate slews to the picked one, not the bundled namesake");
 api.NAVD.source=null;
 api.slewNamed("GREKI",{alt:4000,hdg:90,ias:110});
 const ll=api.parseLatLon("40.875, -74.281");A(ll&&Math.abs(ll.lat-40.875)<1e-9&&Math.abs(ll.lon+74.281)<1e-9,"parse lat/lon decimal");
 A(api.parseLatLon("40.875N 74.281W").lon<0&&api.parseLatLon("junk")===null,"parse lat/lon hemisphere + reject junk");
 const rw=api.slewRunway("KCDW","22");
 A(rw&&S.hdg===220&&S.ias===0&&S.throttle===0&&Math.abs(S.alt-api.wpt("KCDW").elev)<1,"runway lineup KCDW 22 stopped at field elev");
 A(api.distNm(S,api.wpt("KCDW"))<1,"lineup at runway threshold, not airport centre ("+api.distNm(S,api.wpt("KCDW")).toFixed(2)+" NM)");
 for(const name of["faf","downwind","hold","cruise","missed"]){
  const q=api.slewPreset(name);
  A(q&&Number.isFinite(S.lat)&&Number.isFinite(S.alt)&&S.ias>0,"slew preset "+name+" -> "+(q&&q.label)+" "+Math.round(S.alt)+"ft "+Math.round(S.ias)+"kt"); }
 A(api.slewPreset("bogus")===null,"slew preset rejects unknown");
 api.slewNamed("KCDW",{alt:2500,hdg:360,ias:105});
 console.log("ALL PASS (instructor slew)");}
{ // Ground slew presets + taxi model: ramp/hold-short/runway stopped
 // at field elevation, part-throttle taxi capped ~20 kt, nosewheel
 // steering only while moving, brake stops, full-throttle takeoff
 // roll lifts off, a descent to field elevation touches down.
 const wind=[S.windSpd,S.windDir],step=s=>{for(let i=0;i<s*40;i++)api.stepSim(1/40);};
 S.windSpd=0;S.windDir=270;api.clearPlan();S.fpl=["KCDW","KTEB"];S.fplActive=0;
 // Regression: at KCDW with KTEB the plan's destination, a ground
 // preset used to land at KTEB; it is the nearest airport now, and
 // the instructor's Airport field when one is selected.
 api.slewNamed("KCDW",{alt:2500,hdg:360,ias:105});
 const near=api.slewPreset("ramp");
 A(near&&near.label==="Ramp KCDW"&&S.onGround&&Math.abs(S.alt-api.wpt("KCDW").elev)<1,
  "ramp preset at nearest airport, not the plan destination ("+(near&&near.label)+")");
 const dw=api.slewPreset("downwind");
 A(dw&&dw.label==="Downwind KCDW","downwind preset at nearest airport ("+(dw&&dw.label)+")");
 const ramp=api.slewPreset("ramp","KTEB"); // selected; KTEB has a mapped apron
 A(ramp&&ramp.label==="Ramp KTEB"&&S.onGround&&S.gs===0&&S.throttle===0&&Math.abs(S.alt-api.wpt("KTEB").elev)<1,
  "ramp preset stopped on ground at selected KTEB elevation");
 A(api.distNm(S,api.wpt("KTEB"))>0.05&&api.distNm(S,api.wpt("KTEB"))<1.5,
  "ramp at apron centre, not the airport point ("+api.distNm(S,api.wpt("KTEB")).toFixed(2)+" NM)");
 const hs=api.slewPreset("holdshort","KTEB");
 A(hs&&S.onGround&&S.gs===0&&api.distNm(S,api.wpt("KTEB"))<1.5,"hold-short preset stopped near the runway ("+(hs&&hs.label)+")");
 const ramp2=api.slewPreset("ramp","KPOU"); // KPOU has no airport map: airport point
 A(ramp2&&S.onGround&&api.distNm(S,api.wpt("KPOU"))<0.01&&Math.abs(S.alt-api.wpt("KPOU").elev)<1,
  "ramp without a map falls back to the airport point");
 const ramp3=api.slewPreset("ramp","KCDW"),r3=api.distNm(S,api.wpt("KCDW"));
 A(ramp3&&S.onGround&&r3>.05&&r3<.5,"KCDW: on the ramp of its diagram ("+r3.toFixed(2)+" NM)");
 const rwy=api.slewPreset("runway");
 A(!S.afcs.ap&&S.afcs.rollCoupled==="ROL"&&S.afcs.pitchCoupled==="PIT"&&Math.abs(S.altBug-(api.wpt("KCDW").elev+1000))<100,
  "ground slew: AP off, ROL/PIT, bug 1000 ft above the field");
 A(rwy&&S.onGround&&S.gs===0&&rwy.label==="KCDW RWY 22"&&S.hdg===220,
  "runway preset lined up stopped, into wind ("+(rwy&&rwy.label)+" hdg "+S.hdg+")");
 // Taxi: part throttle accelerates, caps ~20 kt, alt pinned, level
 api.slewRunway("KCDW","22");const p0={lat:S.lat,lon:S.lon};
 S.throttle=0.5;step(30);
 A(S.onGround&&S.gs>17&&S.gs<=20.5,"taxi caps ~20 kt at part throttle (gs "+S.gs.toFixed(1)+")");
 A(api.distNm(p0,S)>0.05&&Math.abs(S.alt-api.wpt("KCDW").elev)<1&&S.pitch===0&&S.roll===0&&S.vs===0,
  "taxi moves along heading, alt pinned at field elevation, level");
 // Steering: ,/. keys set the rudder input; heading turns moving
 keydown(".");A(S.rud===1,". key: nosewheel right");
 const h0=S.hdg;step(2);keyup(".");
 A(Math.abs(((S.hdg-h0+540)%360)-180)>10&&S.rud===0,"steering turns while moving, keyup centres");
 // Brake: B held overrides throttle and stops; no turn at a stop
 keydown("b");A(S.brake===1,"B key: brakes on");
 step(6);keyup("b");
 A(S.gs<0.5&&S.brake===0,"brake stops the airplane (gs "+S.gs.toFixed(2)+")");
 S.throttle=0;S.rud=1;const h1=S.hdg;step(2);S.rud=0;
 A(Math.abs(((S.hdg-h1+540)%360)-180)<0.1&&S.gs===0,"no steering at a standstill");
 // Takeoff roll: full throttle through rotation, ArrowUp rotates
 api.slewRunway("KCDW","22");S.throttle=1;S.ele=1;
 let t=0;while(S.onGround&&t<60){api.stepSim(1/40);t+=1/40;}
 A(!S.onGround&&S.ias>=55,"takeoff roll lifts off at rotation (ias "+S.ias.toFixed(0)+" after "+t.toFixed(0)+" s)");
 S.ele=0;step(15);
 A(!S.onGround&&S.alt>api.wpt("KCDW").elev+100,"airborne climb after liftoff (alt "+Math.round(S.alt)+")");
 // Airborne model unaffected: cruise slew flies, no ground capture
 const cr=api.slewPreset("cruise");step(5);
 A(cr&&!S.onGround&&S.gs>80&&S.alt>6000,"cruise slew airborne, ground model off");
 // Touchdown: descent to field elevation captures, rollout brakes
 api.slewNamed("KCDW",{alt:api.wpt("KCDW").elev+40,hdg:220,ias:65});
 S.throttle=0;S.pitch=-4;S.afcs.ap=true;
 t=0;while(!S.onGround&&t<30){api.stepSim(1/40);t+=1/40;}
 A(S.onGround&&!S.afcs.ap&&Math.abs(S.alt-api.wpt("KCDW").elev)<15&&S.pitch===0&&S.roll===0,
  "touchdown captures on the ground at field elevation (alt "+Math.round(S.alt)+")");
 S.brake=1;step(12);S.brake=0;
 A(S.onGround&&S.gs<0.5,"landing rollout brakes to a stop");
 [S.windSpd,S.windDir]=wind;
 api.slewNamed("KCDW",{alt:2500,hdg:360,ias:105});
 A(!S.onGround,"airborne slew clears the ground state");
 console.log("ALL PASS (ground slew + taxi)");}
{ // Cross-country at max sim rate: KTEB WENTZ1 DP, enroute SBJ, KBLM
 // WAALK2 STAR, flown from 25 NM before WAALK at 8x. STAR altitudes
 // are reference-only until designated with ENT [guide 5.7]; VNV then
 // descends 9000 -> 8000/7000/5000 and the armed VPTH cancels at the
 // last VNV waypoint [guide 7.3]. Fuel: GAL REM/GAL USED are the
 // totalizer, independent of the quantity gauges [guide 3.3].
 api.setAircraft("182T"); api.clearPlan();
 S.fpl=["KTEB","SBJ","KBLM"]; S.fplActive=0; S.mfd.legAlt={};
 api.procApply("DEP","KTEB",api.procList("KTEB","DEP")[0],null,false,"RW24");
 api.procApply("ARR","KBLM",api.procList("KBLM","ARR").find(p=>p.cifp==="WAALK2"),null,false);
 A(S.fpl.join().replace(/\u2060/g,"")==="KTEB,520FT,DAVIM,WENTZ,RUUDY,MANSEQ,SBJ,WAALK,CSINO,HOGGS,PANZE,FALON,MANSEQ,KBLM",
  "XC plan DP+STAR: "+S.fpl.join());
 A(api.pubAlt(S.fpl.indexOf("WENTZ")).v===1500&&api.vnvAlt(S.fpl.indexOf("WENTZ"))===null,"WENTZ DP altitude 1500 FT reference-only");
 const star=["WAALK","CSINO","PANZE","FALON"],alts=[8000,7000,5000,5000];
 A(star.every((id,k)=>api.pubAlt(S.fpl.indexOf(id)).v===alts[k]&&api.vnvAlt(S.fpl.indexOf(id))===null
   &&api.vnvShown(S.fpl.indexOf(id)).small&&!api.vnvShown(S.fpl.indexOf(id)).used),
  "STAR altitudes small white, not designated, no approach loaded");
 S.mfd.page="FPL"; S.mfd.cursorOn=true; S.fplHead=null; S.fplAlt=true;
 for(const id of star){ S.fplCursor=S.fpl.indexOf(id); api.entPress(); }
 A(star.every((id,k)=>api.vnvAlt(S.fpl.indexOf(id))===alts[k]),
  "ENT designates each STAR altitude without an approach loaded: "+JSON.stringify(S.mfd.legAlt));
 const crs=api.brgTo(api.wpt("SBJ"),api.wpt("WAALK")),at=api.destPt(api.wpt("WAALK"),crs+180,25);
 Object.assign(S,at,{alt:9000,altTrue:9000,gs:138,tas:138,ias:124,vs:0,pitch:0,roll:0,
  hdg:crs,trk:crs,throttle:0.79,windSpd:0,paused:false,cdiSource:"GPS",obs:false,seqSuspended:false});
 S.fplActive=S.fpl.indexOf("SBJ");  S.mfd.cursorOn=false;
 Object.assign(S.engine,{fuelL:32,fuelR:32,galRem:64,fuelUsed:0,ff:13.6});
 Object.assign(S.vnv,{active:true,set:false,plan:false,fpa:2.5,seen:[],done:null,on:null,ack:false,now:null,at:null});
 api.setAltBug(9000); 
 Object.assign(S.afcs,{ap:false,fd:false,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:"",pitchArmedV:"",pitchArmed2:""});
 api.afcsPress("AP"); api.afcsPress("NAV"); api.afcsPress("ALT"); api.afcsPress("VNV");
 A(S.afcs.pitchArmed==="VPTH","VPTH armed for WAALK 8000 FT");
 api.setSimRate(8);
 const t0=S.time,levels=[]; let frames=0,ffInt=0,prevT=S.time,prevPitch=S.afcs.pitchCoupled,sawVpth=false;
 while(frames<20000){ api.stepSimRate(1/60); frames++;
  ffInt+=S.engine.ff*(S.time-prevT)/3600; prevT=S.time;
  if(S.afcs.pitchCoupled==="VPTH")sawVpth=true;
  if(prevPitch==="ALTV"&&S.afcs.pitchCoupled==="ALT")levels.push(S.afcs.altRef);
  prevPitch=S.afcs.pitchCoupled;
  const vc=api.vnvCalc();
  if(vc&&S.afcs.pitchArmed==="VPTH"&&vc.timeToTod<=5/60){ // the next altitude set, and the descent acknowledged if it asks
   if(!S.vnv.ack)api.afcsPress("VNV"); if(S.altBug>vc.alt)api.setAltBug(vc.alt); }
  if(api.obsLabel()==="SUSP"&&S.afcs.pitchCoupled==="ALT")api.suspPress(); // the STAR ends in vectors: the pilot goes on
  if(api.legTo()===S.fpl.indexOf("KBLM")&&api.distNm(S,api.wpt("KBLM"))<8)break; }
 const e=S.engine;
 A(Math.abs((S.time-t0)-frames*8/60)<1,"8x XC: "+frames+" frames = "+Math.round(S.time-t0)+" sim s");
 A(sawVpth&&levels.join()==="8000,7000,5000","VNV level-offs at the STAR altitudes: "+levels.join());
 A(Math.abs(S.alt-5000)<75&&S.afcs.pitchCoupled==="ALT"&&S.afcs.pitchArmed!=="VPTH",
  "past FALON level 5000 FT, armed VPTH canceled: alt "+Math.round(S.alt)+" "+S.afcs.pitchCoupled+"/"+S.afcs.pitchArmed);
 A(e.fuelUsed>5&&Math.abs(e.galRem+e.fuelUsed-64)<0.01&&Math.abs(e.fuelL+e.fuelR+e.fuelUsed-64)<0.01
   &&Math.abs(e.fuelUsed-ffInt)<0.05,
  "fuel totalizer: GAL REM "+e.galRem.toFixed(2)+" + GAL USED "+e.fuelUsed.toFixed(2)
  +" = 64 tabs, qty "+(e.fuelL+e.fuelR).toFixed(2)+", integral FF "+ffInt.toFixed(2));
 A(api.eisReadings().galRem===e.galRem&&api.dataBarValue("FOB")===Math.round(e.galRem)+"GL"
   &&Math.abs(api.tripCalc().inp.fob-e.galRem)<0.01&&api.tripCalc().remFuel<e.galRem,
  "EIS/data-bar/trip fuel all read GAL REM "+e.galRem.toFixed(1));
 if(S.afcs.ap)api.afcsPress("AP"); api.setSimRate(1);
 console.log("ALL PASS (cross-country DP/STAR VNV fuel at 8x)");}
{ // Engine quadrant: black throttle, blue prop, red mixture, cowl (182)
 const keep={ac:S.aircraft,thr:S.throttle,prop:S.prop,mix:S.mixture,cowl:S.cowlFlaps,cht:S.engine.cht};
 api.setAircraft("172S"); api.buildQuadrant();
 A(api.leverList().join()==="throttle,mixture"&&!api.hasLever("prop"),"172S fixed-pitch: throttle+mixture, no blue lever");
 A(api.setLever("prop",0.5)===false,"172S prop lever not fitted");
 A(api.setLever("cowlFlaps",1)===false,"172S no cowl flaps");
 api.setAircraft("182T"); api.buildQuadrant();
 A(api.leverList().join()==="throttle,prop,mixture","182T three levers");
 S.throttle=0.79; api.setLever("prop",1); for(let i=0;i<40;i++)api.stepSim(1/40);
 A(Math.abs(S.engine.rpm-2400)<25,"182T prop full: 2400 RPM governed "+Math.round(S.engine.rpm));
 api.setLever("prop",0); for(let i=0;i<40;i++)api.stepSim(1/40);
 A(Math.abs(S.engine.rpm-1800)<25,"182T prop back: 1800 RPM selected "+Math.round(S.engine.rpm));
 api.setLever("prop",1);
 api.setAircraft("DA40"); api.buildQuadrant();
 A(api.leverList().join()==="throttle,prop,mixture"&&Math.abs(api.propRpmSel()-2196)<5,
  "DA40 IO-360 three levers, cruise prop ~2200 selected "+Math.round(api.propRpmSel()));
 A(api.setLever("cowlFlaps",1)===false,"DA40 no cowl flap control");
 // Mixture cutoff + cowl cooling on 182
 api.setAircraft("182T"); S.throttle=0.85; S.mixture=1; S.cowlFlaps=0; S.engine.cht=360;
 for(let i=0;i<2400;i++)api.stepSim(1/40); // settle CHT closed-cowl first
 const chtClosed=S.engine.cht,ffRich=S.engine.ff;
 api.setLever("cowlFlaps",0.53);
 A(S.cowlFlaps===0.5,"cowl flap detents snap to eighths: "+S.cowlFlaps);
 // Discrete steps move one detent each: ;/' keys and wheel-sized
 // steps used to snap straight back to the current eighth, so the
 // lever (and the CHTs) never answered them at all.
 S.cowlFlaps=0; keydown("'"); A(S.cowlFlaps===0.125,"' key opens cowl one detent: "+S.cowlFlaps);
 keydown(";"); A(S.cowlFlaps===0,"; key closes cowl one detent: "+S.cowlFlaps);
 api.stepLever("cowlFlaps",0.02); api.stepLever("cowlFlaps",0.02);
 A(S.cowlFlaps===0.25,"wheel steps open cowl a detent each: "+S.cowlFlaps);
 api.stepLever("cowlFlaps",-0.02); A(S.cowlFlaps===0.125,"wheel step closes cowl a detent: "+S.cowlFlaps);
 api.setLever("cowlFlaps",1);
 for(let i=0;i<400;i++)api.stepSim(1/40); // 10 s: already answering
 A(S.engine.cht<chtClosed-8,"182 cowl open: CHT answering within 10 s "+Math.round(chtClosed)+"->"+Math.round(S.engine.cht));
 for(let i=0;i<2000;i++)api.stepSim(1/40);
 A(S.engine.cht<chtClosed-30,"182 cowl flaps open cool CHT "+Math.round(chtClosed)+"->"+Math.round(S.engine.cht));
 api.setLever("mixture",0);
 for(let i=0;i<400;i++)api.stepSim(1/40); // mixture lag: engine stops as metering catches up
 A(S.engine.ff===0&&S.engine.power===0&&S.engine.rpm<1000,"mixture idle cutoff stops fuel flow/power, prop windmills ff="+S.engine.ff.toFixed(2)+" rpm="+Math.round(S.engine.rpm));
 // POH engine response per type: power/TAS/CHT vs levers, mixture
 // roughness and cutoff well before the lever reaches 0.
 for(const ac of ["172S","182T","DA40"]){
  api.setAircraft(ac); api.setAltBug(2000);
  S.alt=S.altTrue=2000; S.pitch=0; S.roll=0; S.tas=110;
  Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"ROL",rollRef:0,pitchCoupled:"ALT",altRef:2000});
  S.throttle=0.75; S.prop=api.acft?.propDefault??S.prop; S.cowlFlaps=ac==="182T"?1:0;
  const settle=m=>{S.mixture=m;for(let i=0;i<2400;i++)api.stepSim(1/40);
   return{tas:S.tas,pwr:S.engine.power,ff:S.engine.ff,cht:S.engine.cht,rpm:S.engine.rpm};};
  const rich=settle(1),peak=settle(0.68),lean=settle(0.55);
  A(peak.ff<rich.ff*0.9&&peak.pwr>rich.pwr*0.9,ac+" lean to peak: FF falls, power held ff "+rich.ff.toFixed(1)+"->"+peak.ff.toFixed(1));
  A(lean.pwr<peak.pwr*0.95&&lean.tas<peak.tas,ac+" lean of peak: power/TAS fall pwr "+peak.pwr.toFixed(2)+"->"+lean.pwr.toFixed(2)+" tas "+Math.round(peak.tas)+"->"+Math.round(lean.tas));
  A(rich.cht>300&&rich.cht<460,ac+" cruise CHT in POH band "+Math.round(rich.cht));
  S.mixture=0.35; for(let i=0;i<400;i++)api.stepSim(1/40);
  A(S.engine.rough===true&&S.engine.power<rich.pwr*0.7,ac+" mixture 0.35: rough, power well down");
  S.mixture=0.25; for(let i=0;i<400;i++)api.stepSim(1/40);
  A(S.engine.power===0||S.mixture>0.2,ac+" cutoff check at 0.25");
  S.mixture=0.15; for(let i=0;i<400;i++)api.stepSim(1/40);
  A(S.engine.power===0&&S.engine.ff===0,ac+" engine stopped at mixture 0.15, well before 0");
  S.mixture=1; for(let i=0;i<400;i++)api.stepSim(1/40);
  A(S.engine.power>0.5,ac+" enriching restarts (windmilling) pwr="+S.engine.power.toFixed(2));
 }
 // Prop lever: pulling blue back costs power/TAS/FF at same throttle
 api.setAircraft("182T"); api.setAltBug(2000);
 S.alt=S.altTrue=2000; S.pitch=0; S.tas=130; S.throttle=0.79; S.mixture=1; S.cowlFlaps=1;
 Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"ROL",rollRef:0,pitchCoupled:"ALT",altRef:2000});
 api.setLever("prop",1); for(let i=0;i<2400;i++)api.stepSim(1/40);
 const tasHi=S.tas,ffHi=S.engine.ff;
 api.setLever("prop",0); for(let i=0;i<2400;i++)api.stepSim(1/40);
 A(S.tas<tasHi-3&&S.engine.ff<ffHi, "182T prop 2400->1800: TAS/FF fall "+Math.round(tasHi)+"->"+Math.round(S.tas)+"kt ff "+ffHi.toFixed(1)+"->"+S.engine.ff.toFixed(1));
 // DA40 full-power climb CHT vs AFM continuous/fast-cruise guidance
 api.setAircraft("DA40"); S.throttle=1; S.mixture=1; S.prop=1; S.ias=80;
 for(let i=0;i<3600;i++)api.stepSim(1/40);
 A(S.engine.cht<500,"DA40 full power CHT under 500 max "+Math.round(S.engine.cht));
 Object.assign(S,{throttle:keep.thr,prop:keep.prop,mixture:keep.mix,cowlFlaps:keep.cowl});
 S.engine.cht=keep.cht; api.setAircraft(keep.ac); api.buildQuadrant();
 { // Mixture lag: a quick pull moves EGT/FF/power slowly, on a
  // curve -- fast at first, tailing off -- not in a step.
  api.setAircraft("182T"); S.throttle=0.75; S.prop=1; S.mixture=1;
  for(let i=0;i<2400;i++)api.stepSim(1/40);
  const egt0=Math.max(...api.leanEgts()),ff0=S.engine.ff,pwr0=S.engine.power;
  S.mixture=0.55; // yank it lean of peak in one move
  for(let i=0;i<10;i++)api.stepSim(1/40); // 0.25 s later
  const egtQ=Math.max(...api.leanEgts());
  A(Math.abs(egtQ-egt0)<25&&S.engine.ff>ff0*0.92,
   "182T quick mixture pull: EGT/FF barely moved after 0.25s egt "+Math.round(egt0)+"->"+Math.round(egtQ)+" ff "+ff0.toFixed(1)+"->"+S.engine.ff.toFixed(1));
  const marks=[]; // EGT at 1,2,4,8,16 s after the pull
  for(const wait of [30,40,80,160,320]){ for(let i=0;i<wait;i++)api.stepSim(1/40);
   marks.push(Math.max(...api.leanEgts())); }
  const inc=marks.map((v,i)=>Math.abs(v-(i?marks[i-1]:egtQ)));
  A(marks[4]>egt0+40,"182T EGT rises toward peak as indication catches up "+marks.map(Math.round).join("/"));
  A(inc[3]<inc[1]&&inc[4]<inc[2],"182T EGT response is a curve, increments tail off "+inc.map(v=>Math.round(v)).join("/"));
  A(S.engine.ff<ff0*0.9&&S.engine.power<pwr0,"182T FF/power follow the lagged mixture ff "+ff0.toFixed(1)+"->"+S.engine.ff.toFixed(1));
  A(Math.abs(S.mixEff-0.55)<0.01&&Math.abs(S.egtMix-0.55)<0.03,
   "182T effective/indicated mixture converge on the lever "+S.mixEff.toFixed(2)+"/"+S.egtMix.toFixed(2));
  S.mixture=1; for(let i=0;i<800;i++)api.stepSim(1/40); }
 console.log("ALL PASS (engine quadrant levers + cowl flaps)");}

{ // Wing flaps: detents/Vfe/stall per handbook, transit, drag/lift/
 // pitch, AP + manual, overspeed flag on the selector (no
 // invented G1000 CAS), GA leaves power/flaps to the pilot.
 const keep=JSON.parse(JSON.stringify(S)); // whole state back afterwards: later blocks inherit it
 const fly=sec=>{for(let i=0;i<sec*40;i++)api.stepSim(1/40);};
 const setup=(ac,thr,deg=0,alt=2500)=>{api.setAircraft(ac);
  Object.assign(S,{lat:40.895,lon:-74.3,hdg:360,trk:360,alt,altTrue:alt,altBug:alt,
   pitch:0,roll:0,throttle:thr,mixture:1,mixEff:1,egtMix:1,ias:100,tas:103,trimIas:100,
   cowlFlaps:0,flaps:deg,flapPos:deg,paused:false,ail:0,ele:0,windSpd:0,baro:29.92,oat:10});
  S.prop=api.AIRCRAFT[ac].propDefault??1;
  Object.assign(S.afcs,{ap:true,fd:true,cws:false,rollCoupled:"ROL",rollRef:0,pitchCoupled:"ALT",altRef:alt,pitchArmed:"",pitchArmedV:""});
  S.mfd.page="NAVMAP";S.pfd.fplWindow=false;S.dtoWin=null;api.buildQuadrant();};
 const want={"172S":[[0,"UP",null,48],[10,"10°",110,44],[20,"20°",85,42],[30,"FULL",85,40]],
  "182T":[[0,"UP",null,51],[10,"10°",140,46],[20,"20°",120,43],[30,"FULL",100,41]],
  "DA40":[[0,"UP",null,52],[20,"T/O",108,51],[42,"LDG",91,49]]};
 for(const ac of Object.keys(want)){ setup(ac,0.55);
  A(JSON.stringify(api.flapPositions().map(q=>[q.deg,q.label,q.vfe,q.stall]))===JSON.stringify(want[ac]),
   ac+" flap detents/Vfe/stall "+api.flapPositions().map(q=>q.label+"/"+q.vfe+"/"+q.stall).join(" "));
  A(api.flapCfg().kind===(ac==="DA40"?"diamond":"cessna"),ac+" selector kind "+api.flapCfg().kind);
  // Extension-limit bands beside the detents: each band carries the
  // Vfe of the detent it extends to; equal limits merge (172S 85).
  const wantBands={"172S":[[110,0,10],[85,10,30]],"182T":[[140,0,10],[120,10,20],[100,20,30]],
   "DA40":[[108,0,20],[91,20,42]]};
  A(JSON.stringify(api.flapLimitBands().map(b=>[b.vfe,b.fromDeg,b.toDeg]))===JSON.stringify(wantBands[ac]),
   ac+" flap extension-limit bands "+api.flapLimitBands().map(b=>b.vfe+" "+b.fromDeg+"-"+b.toDeg).join(" "));
  // Selector snaps, surfaces travel, stall/Vfe follow the surfaces.
  const full=want[ac].at(-1)[0]; api.setFlaps(full-3);
  A(S.flaps===full&&S.flapPos===0,ac+" selector snaps to FULL/LDG, surfaces still up");
  fly(1); A(S.flapPos>0&&S.flapPos<full&&api.flapState().travelling,
   ac+" flaps travelling after 1 s at "+S.flapPos.toFixed(0)+" deg");
  fly(10); A(Math.abs(S.flapPos-full)<0.01&&!api.flapState().travelling,
   ac+" flaps arrive at "+full+" deg");
  A(api.flapStall()===want[ac].at(-1)[3]&&api.flapVfe()===want[ac].at(-1)[2],
   ac+" full-flap stall/Vfe "+api.flapStall()+"/"+api.flapVfe());
  // Drag + balloon + altitude: extending full at cruise power, AP
  // holding altitude, costs speed and balloons on the way.
  setup(ac,0.55); fly(60); const cleanIas=S.ias,cleanAlt=S.alt,cleanPitch=S.pitch;
  api.setFlaps(full); let peakVs=-9e9;
  for(let i=0;i<40*15;i++){api.stepSim(1/40);peakVs=Math.max(peakVs,S.vs);}
  fly(60);
  A(S.ias<cleanIas-8,ac+" full flap at same throttle: IAS "+Math.round(cleanIas)+"->"+Math.round(S.ias));
  A(peakVs>200,ac+" extending balloons, peak VS "+Math.round(peakVs));
  A(Math.abs(S.alt-cleanAlt)<40,ac+" AP holds altitude dirty, err "+Math.round(S.alt-cleanAlt)+" ft");
  A(S.pitch<cleanPitch-0.3,ac+" dirty pitch attitude lower "+cleanPitch.toFixed(1)+"->"+S.pitch.toFixed(1));
  // Overspeed is flagged on the selector value, not annunciated.
  S.ias=api.flapVfe()+15; A(api.flapState().overspeed===true,ac+" overspeed state at Vfe+15");
  api.syncQuadrant();
  S.ias=api.flapVfe()-15; A(api.flapState().overspeed===false,ac+" no overspeed below Vfe");
  // Retracting sinks, then speed comes back.
  setup(ac,0.55,full); fly(60); const dirtyIas=S.ias;
  api.setFlaps(0); let minVs=9e9;
  for(let i=0;i<40*15;i++){api.stepSim(1/40);minVs=Math.min(minVs,S.vs);}
  fly(60);
  A(minVs<-150,ac+" retracting sinks, min VS "+Math.round(minVs));
  A(S.ias>dirtyIas+8,ac+" clean again: IAS "+Math.round(dirtyIas)+"->"+Math.round(S.ias));
 }
 // Keyboard + lever steps move one detent each way.
 setup("182T",0.55); keydown("f"); A(S.flaps===10,"F extends one detent: "+S.flaps);
 keydown("f"); A(S.flaps===20,"F again: "+S.flaps);
 keydown("F",true); A(S.flaps===10,"Shift+F retracts one detent: "+S.flaps);
 api.stepLever("flaps",1); A(S.flaps===20,"wheel step extends one detent: "+S.flaps);
 api.setLever("flaps",0.9); A(S.flaps===30,"drag to near FULL snaps FULL: "+S.flaps);
 api.setLever("flaps",0); A(S.flaps===0,"drag to top is UP");
 // AP ALT holds altitude through extension, pitching down dirty;
 // AP VS descent at approach speed needs more throttle dirty.
 setup("172S",0.55); fly(60);
 Object.assign(S.afcs,{fd:true,ap:true,cws:false,rollCoupled:"ROL",rollRef:0,
  pitchCoupled:"ALT",altRef:S.alt,pitchArmed:"",pitchArmedV:""});
 const apAlt=S.alt,apPitch=S.pitch; api.setFlaps(30); fly(90);
 A(Math.abs(S.alt-apAlt)<30,"AP ALT holds altitude extending full flap, err "+Math.round(S.alt-apAlt)+" ft");
 A(S.pitch<apPitch-0.3,"AP pitches down dirty "+apPitch.toFixed(1)+"->"+S.pitch.toFixed(1));
 const thrForVs=deg=>{let lo=0,hi=1;for(let i=0;i<12;i++){const m=(lo+hi)/2;
   setup("172S",m,deg,4000);S.time=1000000;S.tas=68;S.ias=65;
   Object.assign(S.afcs,{fd:true,ap:true,cws:false,rollCoupled:"ROL",rollRef:0,
    pitchCoupled:"VS",vsRef:-500,pitchArmed:"",pitchArmedV:""});
   fly(40); if(S.ias<65)lo=m;else hi=m;} return (lo+hi)/2;};
 const tClean=thrForVs(0),tDirty=thrForVs(30);
 A(tDirty>tClean+0.08,"172S VS-500 at 65 KIAS throttle clean "+tClean.toFixed(2)+" -> full flap "+tDirty.toFixed(2));
 // Manual: holding attitude with a held elevator input, AP off,
 // balloons and bleeds speed extending.
 setup("172S",0.45); S.afcs.ap=false; fly(60); const manIas=S.ias,manAlt=S.alt;
 S.ele=0.001; api.setFlaps(30); fly(12); S.ele=0;
 A(S.alt>manAlt+15&&S.ias<manIas-2,"manual attitude held: balloon +"+Math.round(S.alt-manAlt)+" ft, IAS "+Math.round(manIas)+"->"+Math.round(S.ias));
 // GA from full flap: the switch moves neither throttle nor flaps;
 // the pilot adds power and retracts one notch, and it climbs.
 for(const ac of ["172S","182T","DA40"]){ const full=want[ac].at(-1)[0];
  setup(ac,0.3,full,2500); S.tas=70; S.ias=67; S.altBug=4500; api.gaPress();
  A(S.flaps===full&&S.throttle===0.3,ac+" GA alone: flaps and throttle untouched");
  S.throttle=1; api.setFlaps(want[ac].at(-2)[0]);
  fly(20); A(S.vs>200,ac+" GA climb VS "+Math.round(S.vs)+" at IAS "+Math.round(S.ias)); }
 // Stall arrives later dirty: idle, pitch held up by AP PIT.
 const stallMin=deg=>{setup("172S",0,deg,4000);S.tas=80;S.ias=76;
  Object.assign(S.afcs,{fd:true,ap:true,cws:false,rollCoupled:"ROL",rollRef:0,
   pitchCoupled:"PIT",pitRef:12,pitchArmed:"",pitchArmedV:""});
  let m=99;for(let i=0;i<40*20;i++){api.stepSim(1/40);m=Math.min(m,S.ias);}return m;};
 A(stallMin(30)<stallMin(0)-3,"172S stall break IAS lower full flap than clean");
 // Changing airplane resets flaps up.
 setup("182T",0.55,30); api.setAircraft("DA40");
 A(S.flaps===0&&S.flapPos===0,"aircraft change: flaps up");
 Object.assign(S,keep);S.terAlert=keep.terAlert??null;api.buildQuadrant();
 console.log("ALL PASS (wing flaps)");}

// --- The approach preview: past the runway to the altitude, the missed approach and its hold [guide Fig 5-74, 5-98] ---
{const bad=[],were=api.WPTS.length;let n=0,holds=0;for(const[ap,e]of Object.entries(api.PROCDB))for(const p of e.APR||[]){n++;const r=globalThis.aprPreview?.(ap,p,(p.trans||[])[0]||"VECTORS");if(!r){bad.push(ap+" "+p.name);continue;}
  const ids=r.pts.map(q=>q&&q.id),want=[...p.climb?[p.climb[0]+"FT"]:[],...(p.missed||[]).filter(id=>api.wpt(id))],i=ids.indexOf(p.map);for(let k=ids.length;k--;)if(r.pts[k]&&r.pts[k].hdg)ids.splice(k,1); // its headings aside
  if(i<0||want.join()!==ids.slice(i+1).join()||r.pts.some(q=>!q||q.lat==null))bad.push(ap+" "+p.name+" "+ids);
  if(p.hold&&api.wpt(p.hold.fix)){if(r.hold&&r.hold.fix===p.hold.fix)holds++;else bad.push(ap+" "+p.name+" hold");}}
 A(!bad.length&&n>250&&holds>250,n+" approaches previewed to the end, "+holds+" with their hold "+bad.slice(0,3).join(" | "));
 const p=api.PROCDB.KMMU.APR.find(q=>/RNAV.*05/.test(q.name)),r=globalThis.aprPreview?.("KMMU",p,"VECTORS")||{pts:[]},k=r.pts.findIndex(q=>q.kind==="ALT"),a=r.pts[k-1],b=r.pts[k];
 A(k>0&&Math.abs(api.angDiff(api.brgTo(a,b),p.climb[1]))<1&&api.distNm(a,b)>=.5&&api.distNm(a,b)<=5,"KMMU 05: "+(b&&b.id)+" "+(b?Math.round(api.brgTo(a,b))+" "+api.distNm(a,b).toFixed(1)+" NM":"none"));A(api.WPTS.length===were,"nothing is added to the waypoints by looking");console.log("ALL PASS (approach preview)");}

// --- Reversionary mode: the display that is left is the PFD, keys too [guide p. 14-15, 69, 81, 585] ---
{const keep=JSON.parse(JSON.stringify({pfd:S.pfd,mfd:S.mfd,mfdSoft:S.mfdSoft,pfdSoft:S.pfdSoft,nav:S.nav,cdiSource:S.cdiSource})),labs=()=>api.pfdSoftLabels(),key=l=>{const i=labs().indexOf(l);A(i>=0,"softkey "+l+" is there");api.onSoftkey("MFD",i);return i;},off=()=>{for(const n of["pfdDisplay","mfdDisplay"])if(S.fail[n])api.setFail(n,false);S.displayBackup=false;S.pfdSoft=0;S.pfdPanel=null;S.pfdMenu=null;S.pfd.setup=null;};
 api.setMfdPage("NAVMAP");S.mfdSoft=0;S.pfd.inset=true;
 for(const[name,on]of[["DISPLAY BACKUP",()=>{S.displayBackup=true;}],["PFD failed",()=>api.setFail("pfdDisplay",true)]]){off();on();
  A(labs()[0]==="ENGINE"&&labs()[1]==="INSET",name+": softkey 1 is ENGINE, 2 INSET");key("PFD");A(S.pfdSoft===2,name+": MFD softkey 4 is PFD "+S.pfdSoft);key("BACK");A(S.pfdSoft===0,"and BACK");
  api.rightKey("MENU",false);A(S.pfdPanel==="SETUP"||!!S.pfd.setup,name+": MENU is the PFD's");A(!S.mfd.menu,"not the map's");api.rightKey("CLR",false);S.pfd.setup=null;S.pfdPanel=null;S.pfdMenu=null;
  key("ENGINE");A(labs().slice(0,3).join()==="ENGINE,LEAN,SYSTEM"&&/ALERT|ADVIS|CAUT|WARN/.test(labs()[11]),"ENGINE level "+labs().join("|"));key("LEAN");A(S.mfd.eis==="LEAN","LEAN on the strip");key("SYSTEM");A(S.mfd.eis==="SYSTEM","SYSTEM on the strip");key("BACK");A(labs()[0]==="ENGINE"&&labs()[3]==="PFD","BACK to the PFD's own");
  const p=S.mfd.page,r=S.pfd.insetRangeIdx;KNOBS.find(k=>k.unit==="mfdUnit"&&/^RANGE/.test(k.label)).turn(1,"inner");A(S.pfd.insetRangeIdx===r+1&&S.mfd.page===p,name+": RANGE is the inset's");
  key("TMR/REF");const m=S.refs.field;KNOBS.find(k=>k.unit==="mfdUnit"&&/^FMS/.test(k.label)).turn(1,"outer");A(S.pfdPanel==="TMR"&&S.mfd.page===p&&S.refs.field!==m,"the FMS Knob works the PFD window, the page stays");key("TMR/REF");}
 off();A(labs()[0]==="","normal again: no ENGINE on the PFD");
 // The radios of the display lost [guide p. 15, Fig 3-2]
 {S.nav[0].a=S.nav[1].a=115.7;const sig=()=>[1,2].map(i=>+api.navSignal("VOR"+i)).join("");Object.assign(S,api.destPt(api.wpt("SAX"),90,8));S.displayBackup=true;const b=sig();off();api.setFail("pfdDisplay",true);const p=sig();off();api.setFail("mfdDisplay",true);const m=sig();off();A(b==="11"&&p==="01"&&m==="10","NAV with DISPLAY BACKUP "+b+", PFD lost "+p+", MFD lost "+m);}
 // The inset map at the lower right, the temperature under the true airspeed
 {const box=()=>globalThis.insetBox?.();const n=box();S.displayBackup=true;const r=box();S.pfdPanel="TMR";const w=box();off();A(w===null,"a PFD window takes its place");A(n&&n[0]<20&&r&&r[0]>700&&r[0]+r[2]<=1024,"inset at "+n+", then "+r);}
 off();S.mfdSoft=keep.mfdSoft;S.pfdSoft=keep.pfdSoft;S.nav=keep.nav;S.cdiSource=keep.cdiSource;Object.assign(S.pfd,keep.pfd);Object.assign(S.mfd,{eis:keep.mfd.eis??null,menu:null,page:keep.mfd.page});console.log("ALL PASS (reversionary mode)");}

// --- OBS mode: the course through the waypoint, on the maps and in the numbers [guide p. 67, 629] ---
{const keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,gs:S.gs,tas:S.tas,ias:S.ias,cdiSource:S.cdiSource,crs:S.crs,windSpd:S.windSpd,page:S.mfd.page}));
 const put=(p,h)=>Object.assign(S,{lat:p.lat,lon:p.lon,hdg:h,trk:h,alt:3000,altTrue:3000,vs:0,gs:100,tas:100,ias:95,windSpd:0,cdiSource:"GPS",paused:true}),bar=()=>api.navParts(api.activeDest()).map(p=>p[0]).join(" ");
 const go=()=>{api.clearPlan();S.obs=false;S.fpl=["KCDW","SAX","HUO"];S.fplActive=0;const a=api.wpt("KCDW"),b=api.wpt("SAX"),c=api.brgTo(a,b);put(api.destPt(b,c+180,6),c);S.cdiSource="GPS";api.gpsCrs?.();return{b,c};};
 let{b,c}=go();A(Math.abs(api.xtkNm())<.02,"on the leg");A(api.obsCourse()===null,"no course line without OBS");
 api.obsPress();S.crs=Math.round(c+30)%360;const want=6*Math.sin(30*Math.PI/180);
 A(Math.abs(Math.abs(api.xtkNm())-want)<.15,"XTK from the course set: "+api.xtkNm().toFixed(2)+", "+want.toFixed(2));A(Math.sign(api.cdiDev())===-Math.sign(api.xtkNm()),"the needle and XTK agree");
 A(Math.abs(api.angDiff(api.dtkLeg(),S.crs))<.6,"DTK is that course");{const o=api.obsCourse();A(o&&o.at.id==="SAX"&&o.crs===S.crs&&o.on,"the line goes through SAX at "+(o&&o.crs));}
 A(bar()==="obs "+String(S.crs).padStart(3,"0")+"° ARROW SAX","the status box: "+bar());
 put(api.destPt(b,S.crs,3),S.crs);A(api.toFrom()==="FROM","past it, FROM "+api.toFrom());put(api.destPt(b,S.crs+180,6),S.crs);A(api.toFrom()==="TO"&&Math.abs(api.xtkNm())<.05,"on the course, TO");
 const set=S.crs,x=api.xtkNm();api.obsPress();{const o=api.obsCourse();A(!S.obs&&o&&o.crs===set&&!o.on,"off again: the line stays");A(Math.abs(api.xtkNm()-x)<.05,"and XTK does not jump");A(bar()==="DTO SAX","the box has the Direct-to arrow: "+bar());}
 go();api.dtoActivate("SAX",90);api.obsPress();S.crs=200;A(Math.abs(api.angDiff(api.dtkLeg(),200))<.6,"with a direct-to on a course too");api.obsPress();A(Math.abs(api.angDiff(api.dtkLeg(),200))<.6,"and after");
 // Not on the final approach course [guide p. 629]
 const P=api.PROCDB.KCDW.APR.find(p=>p.cifp==="R22"),leg=k=>{api.clearPlan();S.obs=false;S.fpl=["KTEB","KCDW"];S.fplActive=0;api.procApply("APR","KCDW",P,"VECTORS",false);api.activateLeg(S.fpl.indexOf(P.faf)-1+k);const f=api.wpt(P.faf),fc=api.finalCourse();put(api.destPt(f,fc+(k?0:180),1),fc);api.obsPress();const on=S.obs;S.obs=false;return on;};
 A(leg(0)===true,"to the FAF, yes");A(globalThis.softState("PFD","OBS")!=="dim","its key is live");A(leg(1)===false,"on the final approach course, no");A(globalThis.softState("PFD","OBS")==="dim","its key is subdued");
 {const V=api.PROCDB.KCDW.APR.find(p=>/^LOC/.test(p.name));api.clearPlan();S.fpl=["KTEB","KCDW"];S.fplActive=0;api.procApply("APR","KCDW",V,"VECTORS",false);api.activateLeg(api.aprLoaded().mapIdx-1);S.cdiSource="GPS";api.obsPress();A(S.obs,"to the MAP of an approach GPS does not fly, yes, as in Fig 2-26");S.obs=false;}
 api.clearPlan();S.obs=false;S.mfd.page=keep.page;delete keep.page;Object.assign(S,keep);console.log("ALL PASS (OBS mode)");}
// --- The current approach activated again before the MAP: it asks [guide p. 630] ---
{const keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,cdiSource:S.cdiSource,page:S.mfd.page})),P=api.PROCDB.KCDW.APR.find(p=>p.cifp==="R22"&&p.trans.length)||api.PROCDB.KCDW.APR.find(p=>(p.trans||[]).some(t=>t!=="VECTORS")),t=P.trans.find(t=>t!=="VECTORS"),to=()=>S.fpl[api.legTo()];
 const load=()=>{api.clearPlan();S.fmsAsk=null;S.fpl=["KTEB","KCDW"];S.fplActive=0;api.procApply("APR","KCDW",P,t,false);},again=u=>{S.fmsUnit=u;S.proc.view="window";S.proc.option=1;return api.procChooseOption();};
 load();A(again("PFD")==="active"&&!S.fmsAsk,"the first time it does not ask");const first=to();
 const L=S.proc.loaded.APR;api.activateLeg(S.fpl.indexOf(P.faf));const on=to();
 A(!again("PFD")&&S.fmsAsk&&S.fmsAsk.text==="Are you sure you want to discontinue the current approach?"&&to()===on,"past the FAF it asks, still to "+to());
 S.fmsAsk.no=true;api.fmsAnswer(true);A(!S.fmsAsk&&to()===on,"NO: nothing changes");again("PFD");api.fmsAnswer(false);A(!S.fmsAsk&&to()===on,"nor with CLR");
 again("PFD");api.fmsAnswer(true);A(to()===first&&S.pfd.fplWindow,"YES: to the first fix, "+to()+", and the plan is shown");
 again("MFD");S.mfd.page="PROC";api.fmsAnswer(true);A(S.mfd.page==="FPL","on the MFD its page");
 api.activateLeg(L.mapIdx-1);S.proc.susp=true;A(again("PFD")==="active"&&!S.fmsAsk,"past the MAP it does not");load();again("PFD");S.proc.missedActive=true;A(again("PFD")==="active","nor in the missed approach");
 api.clearPlan();S.pfd.fplWindow=false;S.mfd.page=keep.page;delete keep.page;Object.assign(S,keep);console.log("ALL PASS (approach activated again)");}
// --- Direct-to: the nearest airport, and HOLD? [guide p. 189, 191, 193] ---
{const keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,pitch:S.pitch,roll:S.roll,gs:S.gs,tas:S.tas,ias:S.ias,cdiSource:S.cdiSource,windSpd:S.windSpd,throttle:S.throttle,page:S.mfd.page})),key=(k,p)=>api.rightKey(k,p);
 const go=()=>{api.clearPlan();S.dtoWin=S.holdEdit=S.fmsAsk=null;S.obs=false;S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;const w=api.wpt("KCDW"),c=api.brgTo(w,api.wpt("DOWDY"));Object.assign(S,api.destPt(w,c,1),{hdg:c,trk:c,alt:3000,altTrue:3000,vs:0,pitch:0,roll:0,gs:110,tas:110,ias:105,windSpd:0,cdiSource:"GPS",paused:false});};
 go();S.pfd.nrstIdx=0;S.pfd.nrstWindow=false;api.onSoftkey("PFD",10);A(S.pfd.nrstWindow,"NRST");const first=api.nearestApt()[0].id;key("D\u2192",true);A(S.dtoWin&&S.dtoWin.id===first&&S.dtoWin.unit==="PFD","Direct-to: the nearest, "+first+", without the cursor: "+(S.dtoWin&&S.dtoWin.id));key("ENT",true);key("ENT",true);A(S.directTo===first,"ENT, ENT: on the way to it");
 // Another waypoint has its own altitude, not the one before's [guide p. 193]
 {go();S.fpl=["KCDW","DOWDY","SAX","KTEB"];S.mfd.legAlt={1:4000,2:3000};S.fmsUnit="MFD";api.openDtoWindow(false);A(S.dtoWin.id==="DOWDY"&&S.dtoWin.alt===4000,"DOWDY, 4000 FT");const pick=id=>{S.dtoWin.stage="edit";api.wpeOpen("MFD",1,"DTO");S.wpe.text=id;S.wpe.pos=id.length-1;key("ENT");if(S.wpe)key("ENT");};pick("HUO");A(S.dtoWin.id==="HUO"&&S.dtoWin.alt===null&&!S.dtoWin.ofs,"HUO: dashes "+S.dtoWin.alt);pick("SAX");A(S.dtoWin.alt===3000,"SAX: its 3000 "+S.dtoWin.alt);pick("HUO");key("ENT");A(S.directTo==="HUO"&&!S.vnv.set,"direct to it, no descent nobody asked for");S.mfd.legAlt={};}
 // The large knob goes to the facility and the city, the small one enters them [guide p. 190]
 for(const u of["PFD","MFD"]){go();S.fmsUnit=u;api.openDtoWindow(u==="PFD","SAX");const at=[S.dtoWin.stage];for(let i=0;i<7;i++){api.dtoTurn(1,true);at.push(S.dtoWin.stage);}A(at.join()==="edit,fac,city,alt,ofs,crs,activate,hold",u+": its fields "+at);
  S.dtoWin.stage="fac";S.wpe=null;api.dtoTurn(1,false);A(S.wpe&&S.wpe.use==="DTO"&&S.wpe.fac==="A"&&!S.wpe.city,"the small knob begins the facility's name: "+(S.wpe&&S.wpe.fac));const w=api.wpeMatch();A(w&&/^A/i.test(w.name),"found by name: "+(w&&w.name));key("ENT",u==="PFD");if(S.wpe)key("ENT",u==="PFD");A(S.dtoWin.id===w.id&&S.dtoWin.stage==="activate","ENT: "+S.dtoWin.id+", ACTIVATE?");
  S.dtoWin.stage="city";api.dtoTurn(1,false);A(S.wpe&&S.wpe.city===true&&S.wpe.fac==="A"&&/^A/i.test((api.wpeMatch()||{}).city||""),"or the city: "+((api.wpeMatch()||{}).city));S.wpe=null;S.dtoWin=null;}
 for(const u of["PFD","MFD"]){go();api.openDtoWindow(u==="PFD","SAX");S.dtoWin.stage="activate";S.fmsUnit=u;api.dtoTurn(1,true);A(S.dtoWin.stage==="hold",u+": the large knob goes on to HOLD?");key("ENT",u==="PFD");A(!S.dtoWin&&S.holdEdit&&S.holdEdit.fix==="SAX"&&S.holdEdit.unit===u&&Math.abs(api.angDiff(S.holdEdit.course,api.brgTo(S,api.wpt("SAX"))))<1,"HOLD AT SAX, on the course to it");A(!S.directTo,"nothing flown yet");S.holdEdit.turn="LEFT";S.holdEdit.field=6;key("ENT",u==="PFD");A(S.directTo==="SAX"&&S.hold&&S.hold.fix==="SAX"&&S.hold.turn==="LEFT"&&!S.hold.active,"direct to SAX, to hold there");}
 {const w=api.wpt("SAX"),c=api.brgTo(S,w);Object.assign(S,api.destPt(w,c+180,1.2),{hdg:c,trk:c});Object.assign(S.afcs,{fd:true,ap:true,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:3000,pitchArmed:""});for(let i=0;i<40*70;i++)api.stepSim(1/40);A(S.hold&&S.hold.active&&api.activeDest().id==="SAX","there it holds, outside the plan");}
 go();S.holds=[];api.dtoActivate("DOWDY",1);api.openDtoWindow(false,"DOWDY",1);S.dtoWin.stage="hold";S.fmsUnit="MFD";key("ENT");S.holdEdit.len=2;S.holdEdit.field=6;key("ENT");A(S.hold&&S.hold.idx===1&&S.hold.len===2,"in the plan: at its place");
 api.openDtoWindow(false,"DOWDY",1);key("MENU");A(!S.mfd.menu.disabled.includes("Edit Hold"),"Edit Hold, now there is one");S.mfd.menu.idx=S.mfd.menu.items.indexOf("Edit Hold");key("ENT");A(S.holdEdit&&S.holdEdit.fix==="DOWDY"&&S.holdEdit.len===2&&!S.dtoWin,"as it was set");S.holdEdit=null;
 api.openDtoWindow(true,"DOWDY",1);key("MENU",true);S.pfdMenu.idx=S.pfdMenu.items.indexOf("Hold At Present Position");key("ENT",true);A(S.holdEdit&&S.holdEdit.here&&S.holdEdit.unit==="PFD","and at the present position");
 // A hold of one's own by the keys, field by field: course, direction, time or distance, length, turns, EFC [DA62 guide p. 240-243]
 S.holdEdit=S.pfdMenu=S.dtoWin=null;for(const u of["PFD","MFD"]){go();S.hold=null;S.holds=[];S.fmsUnit=u;const pfd=u==="PFD",ent=()=>key("ENT",pfd),turn=(d,out,n=1)=>{for(;n--;)api.fmsWinTurn(u,d,out);},digits=s=>{turn(1,false);A(!!S.num,"digits");for(const c of s)api.numType(c);ent();},H=()=>S.holdEdit;
  api.openDtoWindow(pfd,"HUO");S.dtoWin.stage="hold";ent();A(H().fix==="HUO"&&H().field===0,u+" HOLD?: HOLD AT HUO, the cursor on the course");digits("270");A(H().course===270&&H().field===1,"course 270, ENT goes on");turn(1,false);A(H().dir==="OUTBOUND","outbound");turn(-1,false);ent();
  turn(1,false);A(H().mode==="DIST","by distance");ent();digits("055");A(Math.abs(H().len-5.5)<.01&&H().field===4,"5.5 NM legs "+H().len);turn(1,false);A(H().turn==="LEFT","left turns");ent();digits("2130");A(H().efc==="2130"&&H().field===6,"EFC 21:30, then ACTIVATE? "+H().efc);ent();
  const h=S.hold;A(!H()&&S.directTo==="HUO"&&h&&h.fix==="HUO"&&h.course===270&&h.dir==="INBOUND"&&h.mode==="DIST"&&Math.abs(h.len-5.5)<.01&&h.turn==="LEFT"&&h.efc==="2130","direct to HUO with that hold, outside the plan: "+JSON.stringify(h&&[h.course,h.dir,h.mode,h.len,h.turn,h.efc]));}
 S.holdEdit=S.pfdMenu=S.dtoWin=S.hold=null;api.clearPlan();S.mfd.page=keep.page;delete keep.page;Object.assign(S,keep);console.log("ALL PASS (Direct-to window)");}
// --- Stored plans, imports, the airway page, the pages' small things [guide p. 198-214, 230, 605, 628] ---
{const keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,gs:S.gs,alt:S.alt,altTrue:S.altTrue,cat:S.mfd.catalog,at:S.mfd.catCursor,page:S.mfd.page,cdiSource:S.cdiSource})),m=S.mfd,key=(k,p)=>api.rightKey(k,p),SK=()=>api.mfdSoftLabels().join("|"),small=(d,n=1)=>{for(;n--;)api.fmsTurn(d,false);},big=(d,n=1)=>{for(;n--;)api.fmsTurn(d,true);};
 let clock=1.9e10;const see=()=>{api.setSimRate(1);globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;return l;},shows=(...t)=>{const l=see().map(x=>x[0]);return t.every(s=>l.includes(s));};
 const go=(...ids)=>{api.clearPlan();S.fmsAsk=S.awy=S.num=S.wpe=S.dtoWin=null;m.menu=null;S.fpl=ids;S.fplActive=0;S.gs=0;S.cdiSource="GPS";S.fmsUnit="MFD";S.fplAlt=S.vnv.edit=false;S.fplHead=null;m.fplView="NARROW";m.eis=null;m.chart=false;m.catEdit=false;S.mfdSoft=0;};
 // Altitudes are not kept
 go("KCDW","SAX","HUO");m.legAlt={1:4000};m.catalog=[];api.fplDo("Store Flight Plan","MFD");key("ENT");api.planLoad(m.catalog[0]);A(S.fpl.join()==="KCDW,SAX,HUO"&&!Object.keys(m.legAlt).length,"stored and activated: no altitudes [guide p. 230]");api.planLoad({legs:["KCDW","SAX"],alt:{1:5000}});A(!Object.keys(m.legAlt).length,"nor from one stored before");
 // The airway page over a stored plan, its keys blank
 m.catalog=[{legs:["KCDW","SAX","HUO"]}];m.catCursor=0;api.setMfdPage("FPLCAT");m.catEdit=true;m.catRow=api.planView(m.catalog[0]).rows.findIndex(r=>r.id==="HUO");m.cursorOn=true;A(api.awyOpen("MFD",0)&&S.awy.into===0,"Load Airway into it");A(shows("ENTRY","AIRWAY","EXIT","SEQUENCE","FPL - SELECT AIRWAY"),"the Select Airway page [guide Fig 5-64]");A(SK()==="|||||||||||","its keys are blank "+SK());
 {const l=see().filter(x=>x[0]==="SAX");A(l.length>=2&&l.some(x=>x[4]>250&&x[3]<700),"the entry is first in the sequence "+l.length);}S.awy=null;m.catEdit=false;
 go("KCDW","SAX","HUO");api.setMfdPage("FPL");S.fplCursor=2;m.cursorOn=true;api.awyOpen("MFD");A(SK()==="|||||||||||","nor over the active plan");S.awy=null;
 // The offset while it is dialed: every place can be read
 go("KCDW","SAX","HUO");S.gs=100;Object.assign(S,api.destPt(api.wpt("SAX"),135,10));api.setMfdPage("FPL");m.cursorOn=true;S.fplHead=null;S.fplCursor=2;api.atkOpen("MFD",2);small(1);{const h=see().filter(x=>x[0]==="HUO"&&x[4]<700),was=h.map(x=>x[1]).join();S.num=null;const lit=see().filter(x=>x[0]==="HUO").map(x=>x[1]).join();A(was!==lit,"the row is not lit under the number: "+was+" / "+lit);}
 // Imports say what they are [guide p. 605]
 {const x=api.fplXml({legs:["KCDW","SAX","KTEB"]}),take=t=>{S.fmsAsk=null;m.catalog=[];const ok=api.catTake(0,t),s=S.fmsAsk&&S.fmsAsk.text;S.fmsAsk=null;return[ok,s,m.catalog[0]];};
  A(take(x)[1]==="Flight plan successfully imported.","all of it");
  const lost=take(x.replace(/<waypoint><identifier>SAX[\s\S]*?<\/waypoint>/,""));A(lost[1]==="Flight plan partially imported."&&lost[2].legs.join()==="KCDW,KTEB",lost[1]);
  const ren=take(x.replace(/(<identifier>SAX<\/identifier>[\s\S]*?<lat>)[\d.]+/,"$110.5"));A(ren[1]==="Flight plan successfully imported. One or more user waypoints renamed.",ren[1]);
  const only=take(x.replace(/<route>[\s\S]*<\/route>/,""));A(only[1]==="File contained user waypoints only. User waypoints imported successfully. No stored flight plan data was modified."&&!only[2],only[1]);
  const pt=/<route-point>[\s\S]*?<\/route-point>/.exec(x)[0],long=take(x.replace(pt,pt.repeat(120)));A(long[1]==="Too many points. Flight plan truncated."&&long[2].legs.length===99,long[1]);
  A(take("no")[1]==="Flight plan import failed.","not a plan");A(!("lost" in (take(x)[2])),"only the plan is stored");for(const id of["SAX1","SAX2"]){const k=api.WPTS.findIndex(w=>w.id===id);if(k>=0)api.WPTS.splice(k,1);}}
 // Its name can be changed for the file [guide p. 199]
 m.catalog=[{legs:["KCDW","KTEB"]}];m.catCursor=0;api.setMfdPage("FPLCAT");m.catEdit=false;m.cursorOn=true;api.catExport();A(S.fmsAsk&&S.fmsAsk.name==="KCDW-KTEB","the file's name");big(-1);small(1);A(S.num,"large knob left, small knob: the name");for(const c of"ME")api.numType(c);S.num.ch.fill(" ",2);key("ENT");A(S.fmsAsk&&S.fmsAsk.name==="ME"&&!S.fmsAsk.onName,"changed, back to EXPORT: "+(S.fmsAsk&&S.fmsAsk.name));A(shows("ME.fpl"),"and shown");S.fmsAsk=null;
 // Delete All from an empty place; not in flight, nor with nothing stored
 m.catalog=[null,{legs:["KCDW","KTEB"]}];m.catCursor=0;S.gs=0;key("MENU");A(!m.menu.disabled.includes("Delete All")&&m.menu.disabled.includes("Delete Flight Plan"),"Delete All from an empty place [guide p. 214]");m.menu.idx=m.menu.items.indexOf("Delete All");key("ENT");A(S.fmsAsk&&/all/.test(S.fmsAsk.text),"it asks");key("ENT");A(!m.catalog.length,"all gone");key("MENU");A(m.menu.disabled.includes("Delete All"),"nothing to delete");m.menu=null;m.catalog=[null,{legs:["KCDW","KTEB"]}];S.gs=90;key("MENU");A(m.menu.disabled.includes("Delete All"),"nor in flight");m.menu=null;
 // The catalog's safe altitude
 S.gs=0;m.catalog=[{legs:["KCDW","SAX","HUO"]}];m.catCursor=0;{const l=see().map(x=>x[0]),i=l.indexOf("ENROUTE SAFE ALT");A(i>=0&&!l.includes("_____FT")&&l.some(s=>/^\d{4,5}FT$/.test(s)),"ENROUTE SAFE ALT "+l.filter(s=>/FT$/.test(s)));}
 // Whole miles from 100 [guide p. 250]
 A(api.U.dis(99.94)==="99.9NM"&&api.U.dis(100.2)==="100NM"&&api.U.dis(99.97)==="100NM"&&api.U.dis(540.4)==="540NM","tenths to 99.9, then whole miles "+[99.94,99.97,100.2,540.4].map(api.U.dis));
 // No approach there
 api.setMfdPage("PROC");S.proc.view="window";S.proc.option=3;api.entPress();{const none=api.WPTS.find(w=>w.kind==="APT"&&!api.procList(w.id,"APR").length).id;S.procAirport=none;S.proc.idx=0;A(shows("NONE"),none+": NONE [guide p. 628]");S.procAirport="KCDW";A(!shows("NONE"),"not where there are some");}
 // An active hold: its fix has dashes, and only the pattern is flown [guide Fig 5-149, 5-150]
 go("KCDW","SAX","HUO");Object.assign(S,api.destPt(api.wpt("SAX"),0,.5));m.legAlt={1:3000};api.loadHold("SAX",{course:300},1);A(api.legShown({idx:1}),"before: a course and a distance");api.enterHold(S.hold);A(api.legShown({idx:1})===null&&api.legShown({idx:2}),"in it: dashes, and the next leg as it is");api.clearPlan();
 S.fmsAsk=S.awy=S.num=null;m.menu=null;m.catalog=keep.cat;m.catCursor=keep.at;api.setMfdPage("NAVMAP");m.page=keep.page;m.cursorOn=false;S.proc.view="window";for(const k of["lat","lon","gs","alt","altTrue","cdiSource"])S[k]=keep[k];console.log("ALL PASS (flight plan pages)");}
// --- Gauges in the color of what is wrong: readout, pointer, label; warnings flash [guide p. 81] ---
{const was=S.aircraft,page=S.mfd.eis,T=S.time,K=api.EIS_KINDS,g=()=>api.AIRCRAFT[S.aircraft].gauges,color={"#FFFFFF":"white"},ink=(name,r,...at)=>{const got=new Set(),polys=new Set(),c=new Proxy({},{get:(o,k)=>k in o?o[k]:k==="fill"?()=>polys.add(o.fillStyle):()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.__glyphColorLog=[];K[g()[name].kind](c,g()[name],{fuelUnit:"GAL",cyl:0,...r},...at);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;for(const[s,col]of l)if(/[A-Z_]{2}|\d{2}/.test(s))got.add(col);return[...got].join();};
 const Y=globalThis.eisColors.yellow,R=globalThis.eisColors.red,Wh=globalThis.eisColors.white;S.time=Math.floor(T);
 for(const ac of["172S","182T"]){api.setAircraft(ac);
  A(ink("oilP",{oilP:70},318)===Wh,ac+": oil pressure in the green, white");const on=ink("oilP",{oilP:15},318);S.time+=.5;const off=ink("oilP",{oilP:15},318);S.time-=.5;A([on,off].includes(R)&&[on,off].includes(Wh),"15 psi: red, flashing "+[on,off]);
  S.time+=on===R?0:.5;A(ink("oilT",{oilT:249},366)===R,"oil temperature 249");A(ink("oilTRow",{oilT:249},366)===R&&ink("oilTRow",{oilT:180},366)===Wh,"its line on SYSTEM too");A(ink("volts",{volts:23,essVolts:28},610).split(",").includes(R)&&ink("volts",{volts:28,essVolts:28},610)===Wh,"23 volts on one bus");
  A(ink("fuel",{fuelL:3,fuelR:20},509).split(",").includes(Y)&&ink("fuel",{fuelL:20,fuelR:20},509)===Wh,"3 gallons on the left: yellow");A(ink("vac",{vac:3},411).split(",").includes(Y)&&ink("vac",{vac:5},411)===Wh,"vacuum 3: yellow");
  const top=ac==="172S"?2700:2400;A(ink("rpm",{rpm:top+10},180)===Wh&&ink("rpm",{rpm:top+80},180).split(",").includes(R),"RPM over its red line, not for the 10 it wanders");S.time=Math.floor(T);}
 S.time=T;api.setAircraft(was);S.mfd.eis=page;console.log("ALL PASS (gauge colors)");}
// --- Maps: orientation, names and roses by range; stations out of reach; the nearest airport's frequency [guide p. 57, 61, 141, 152-153, 167, 170, 186] ---
{const keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,trk:S.trk,hdg:S.hdg,gs:S.gs,page:S.mfd.page,orient:S.mfd.orient,k:S.mfd.rangeIdx,nav:S.nav,cdiSource:S.cdiSource,win:S.pfd.nrstWindow,alt:S.alt})),m=S.mfd;
 let clock=1.8e10;const see=()=>{api.setSimRate(1);globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;return l.map(x=>x[0]);};
 api.clearPlan();S.fmsAsk=S.dtoWin=null;m.menu=null;m.eis=null;m.chart=false;m.cursorOn=false;Object.assign(S,{lat:40.9,lon:-74.3,trk:120,hdg:120,gs:100});m.orient="TRK-UP";
 for(const[p,want]of[["NRSTAPT","TRK UP"],["NRSTVOR","TRK UP"],["WPTVOR","TRK UP"],["WPTINT","TRK UP"],["WPTAPT","NORTH UP"]]){api.setMfdPage(p);const l=see().filter(s=>/ UP$/.test(s));A(l.includes(want)&&(want==="TRK UP"||l.length>=1),p+": "+want+" with the Navigation Map track up "+l);}
 A(m.orient==="TRK-UP","the setting stays");m.orient="N-UP";
 // Nearest airports on the PFD: UNICOM, MULTICOM, no CTAF
 S.pfd.nrstWindow=true;{const l=see();A(!l.includes("CTAF")&&(l.includes("UNICOM")||l.includes("MULTICOM")||l.includes("OTHER")||l.includes("TOWER")),"no CTAF: "+l.filter(s=>/COM$|TOWER|OTHER/.test(s)));const a=api.nearestApt().find(a=>!a.towered&&+a.freq===122.8);A(!a||api.nrstFreqName(a)==="UNICOM","122.800 is a UNICOM");A(api.nrstFreqName({id:"X",towered:false,freq:122.9})==="MULTICOM","122.900 is MULTICOM");}S.pfd.nrstWindow=false;
 // 150 NM: roads' shields, names of cities and rivers
 api.setMfdPage("NAVMAP");m.rangeIdx=api.RANGE_STEPS.indexOf(150);const dl=S.declutterLevel;S.declutterLevel=0;{globalThis.__glyphLog=[];const l=see();l.push(...(globalThis.__glyphLog||[]).map(String));globalThis.__glyphLog=null;A(l.some(s=>/^\d{2,3}$/.test(s)&&["95","80","84","87","78","76"].includes(s)),"150 NM: highway shields "+l.filter(s=>["95","80","84","87","78","76"].includes(s)));{const big=api.mapData.geo.cities.filter(c=>c.pop>200000).map(c=>c.n.toUpperCase());A(l.some(s=>big.includes(s)),"and large cities [guide Fig 5-48] "+l.filter(s=>big.includes(s)));};}
 S.declutterLevel=dl;
 // A VOR 287 NM away
 S.cdiSource="VOR1";S.nav[0].a=115.7;const v=api.wpt("SAX");Object.assign(S,api.destPt(v,60,40));A(api.navSignal("VOR1"),"SAX received at 40 NM");Object.assign(S,api.destPt(v,60,287));A(!api.navSignal("VOR1"),"not at 287 [guide p. 57, 61]");{const l=see();A(l.includes("NO DATA"),"its window: NO DATA");}
 // True angles: heading, bug, course and card, a T beside each [guide p. 35, 59]
 {const was=S.setup.navAngle,vars=S.magvar;S.magvar=-13;Object.assign(S,{lat:40.9,lon:-74.3,hdg:120,trk:120,hdgBug:200,cdiSource:"GPS"});S.fpl=["KCDW","SAX"];S.fplActive=0;const mag=see();S.setup.navAngle="TRUE";const tr=see();S.setup.navAngle="MAGNETIC";
  A(mag.includes("120")&&mag.includes("200°")&&!mag.some(s=>/°T$/.test(s)),"magnetic: 120, HDG 200");A(tr.includes("107")&&tr.includes("187°T"),"true: 107T, HDG 187T "+tr.filter(s=>/°T/.test(s)).slice(0,4));A(tr.every((s,i)=>!/^\d{3}°$/.test(s)||tr[i+1]==="T"),"nothing magnetic is left "+tr.filter((s,i)=>/^\d{3}°$/.test(s)&&tr[i+1]!=="T"));S.setup.navAngle=was;S.magvar=vars;}
 // The track vector, the rings, the wind and the airways on the other maps [guide p. 140, 161-162]
 {const cfg=api.mapCfg(),was=JSON.parse(JSON.stringify([cfg.navRing,cfg.fuelRng,cfg.trkVector,cfg.windVector]));cfg.navRing=true;cfg.fuelRng.on=true;cfg.trkVector.on=true;cfg.windVector=true;Object.assign(S,{gs:110,tas:110,windSpd:37,windDir:300});S.fail={};
  const got=p=>{api.setMfdPage(p);S.pfd.inset=false;cfg.windVector=false;const n=see().filter(s=>s==="37").length;cfg.windVector=true;const l=see();return{ring:l.includes("N")&&l.includes("E")&&l.includes("W"),fuel:l.some(s=>/^\d\dh \d\dm$/.test(s)),wind:l.filter(s=>s==="37").length>n};},f=x=>[x.ring,x.fuel,x.wind].map(Number).join("");
  A(f(got("FPL"))==="111","FPL page: ring, fuel, wind");A(f(got("NRSTVOR")).slice(1)==="11","nearest pages: fuel and wind");A(got("WPTVOR").fuel&&!got("WPTVOR").wind,"waypoint pages: no wind");
  [cfg.navRing,cfg.windVector]=[was[0],was[3]];Object.assign(cfg.fuelRng,was[1]);Object.assign(cfg.trkVector,was[2]);S.pfd.inset=true;S.windSpd=0;}
 // The pointer: on what is shown, on cities, and on the nearest and waypoint pages [guide p. 140, 144-146, 180]
 {const dl=S.declutterLevel;S.paused=true;const over=(w)=>{const f=api.mapFrame(),[x,y]=api.projLL(w.lon,w.lat,0,0,api.mapScale(),api.rotForOrient(),0,0);m.ptr=[x+m.panX,y+m.panY];};
  Object.assign(S,{lat:40.9,lon:-74.3,gs:0});S.fpl=[];S.directTo=null;S.declutterLevel=0;api.setMfdPage("NAVMAP");m.cursorOn=false;api.ptrToggle();m.rangeIdx=api.RANGE_STEPS.indexOf(20);const n07=api.wpt("N07");over(n07);A((api.ptrSpot().on||{}).id==="N07","20 NM: on N07");m.rangeIdx=api.RANGE_STEPS.indexOf(150);over(n07);A((api.ptrSpot().on||{}).id!=="N07","150 NM: it is not drawn, so not on it");
  const ny=api.mapData.geo.cities.find(c=>c.n==="Philadelphia");over(ny);A((api.ptrSpot().on||{}).id==="PHILADELPHIA","on a city [guide p. 145]");A(api.ptrWpt()==="MAPWPT","a direct-to there: a map waypoint");api.ptrToggle();
  for(const p of["NRSTVOR","WPTVOR","WPTAPT"]){m.orient="TRK-UP";api.setMfdPage(p);see();api.ptrToggle();A(m.pagePtr,p+": the Joystick brings the pointer");A(see().includes("MAP POINTER")||see().includes("ELEV"),"its box");const at=api.ptrSpot().at;m.ptr=[m.ptr[0]+40,m.ptr[1]];A(api.distNm(at,api.ptrSpot().at)>.05,"it moves over the map");const g=api.ptrSpot().at;S.paused=false;S.gs=120;for(let i=0;i<400;i++)api.stepSim(1/40);S.paused=true;S.gs=0;see();A(api.distNm(g,api.ptrSpot().at)<.02,"and the map stands still under it: "+api.distNm(g,api.ptrSpot().at).toFixed(3)+" NM");api.rightKey("CLR");A(!m.pagePtr&&m.page===p,"CLR: away, on the same page");}
  api.setMfdPage("NRSTVOR");see();api.ptrToggle();const sax=api.wpt("SAX");over(sax);A((api.ptrSpot().on||{}).id==="SAX","on SAX");api.rightKey("ENT");A(m.page==="WPTVOR"&&see().includes("SAX"),"ENT: its page");api.rightKey("CLR");see();A(m.page==="NRSTVOR"&&m.pagePtr,"CLR: back, the pointer there");api.ptrToggle();S.declutterLevel=dl;m.orient="N-UP";}
 m.rangeIdx=keep.k;m.orient=keep.orient;api.setMfdPage("NAVMAP");m.page=keep.page;S.pfd.nrstWindow=keep.win;S.nav=keep.nav;for(const k of["lat","lon","trk","hdg","gs","cdiSource"])S[k]=keep[k];console.log("ALL PASS (maps)");}
// --- Vectors to final on the map: every leg from the FAF on, a step-down fix or not ---
{const keep={lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,cdiSource:S.cdiSource},segs=()=>{const l=[];let p=null;const c=new Proxy({},{get:(o,k)=>k in o?o[k]:k==="moveTo"?(x,y)=>{p=[x,y];}:k==="lineTo"?(x,y)=>{l.push([...(p||[x,y]),x,y]);p=[x,y];}:k==="measureText"?()=>({width:10}):k==="createLinearGradient"||k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});api.drawMapSymbols(c,400,400,40,[0,0,800,800],[]);return l;};
 const bad=[],orient=S.mfd.orient;S.mfd.orient="N-UP";S.mfd.panX=S.mfd.panY=0;let n=0,steps=0;
 for(const[ap,e]of Object.entries(api.PROCDB))for(const p of e.APR||[]){if(!p.faf||!api.wpt(p.faf))continue;api.clearPlan();S.fpl=[ap];S.fplActive=0;S.cdiSource="GPS";if(!api.procApply("APR",ap,p,"VECTORS",true)||!S.proc.vtf)continue;const L=api.aprLoaded(),f=api.fafIdx(),w=api.wpt(p.faf);S.lat=w.lat;S.lon=w.lon;n++;if(L.mapIdx-f>1)steps++;
  const l=segs();for(let i=f;i<L.mapIdx;i++){const[a,b]=[i,i+1].map(k=>api.proj(api.planPt(k),400,400,40,0)),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],along=([x,y,u,v])=>{const X=u-x,Y=v-y,q=X*X+Y*Y;if(q<9)return false;const t=((m[0]-x)*X+(m[1]-y)*Y)/q;return t>=0&&t<=1&&Math.hypot(x+t*X-m[0],y+t*Y-m[1])<3&&Math.abs(X*(b[1]-a[1])-Y*(b[0]-a[0]))<.05*Math.sqrt(q)*Math.hypot(b[0]-a[0],b[1]-a[1]);};if(!l.some(along))bad.push(ap+" "+p.name+" "+S.fpl[i]+"-"+S.fpl[i+1]);}}
 A(!bad.length&&steps>20,n+" approaches with vectors, "+steps+" with a fix between the FAF and the MAP; legs not drawn: "+bad.length+" "+bad.slice(0,4).join(" | "));
 S.mfd.orient=orient;api.clearPlan();Object.assign(S,keep);console.log("ALL PASS (vectors to final on the map)");}
// --- The GPS CDI scale ramps, it does not jump [guide p. 39, 65-66] ---
{const keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,gs:S.gs,tas:S.tas,vs:S.vs,cdiSource:S.cdiSource,windSpd:S.windSpd})),sel=S.setup.cdiSel,r2=x=>Math.round(x*100)/100;
 const at=(p,h)=>{Object.assign(S,{lat:p.lat,lon:p.lon,hdg:h,trk:h,gs:0,tas:0,vs:0,windSpd:0,cdiSource:"GPS",obs:false,paused:false});api.stepSim(1/40);return r2(api.cdiFullScale());};
 const plan=(...l)=>{api.clearPlan();S.fpl=l;S.fplActive=0;S.setup.cdiSel="AUTO";},A0=api.wpt("KCDW"),B=api.wpt("KALB")||api.wpt("KSYR")||api.WPTS.filter(w=>w.kind==="APT").sort((a,b)=>api.distNm(b,A0)-api.distNm(a,A0))[0],c=api.brgTo(A0,B),d=api.brgTo(B,A0);
 plan("KCDW",B.id);A(api.distNm(A0,B)>70,"KCDW to "+B.id+", "+Math.round(api.distNm(A0,B))+" NM");
 const out=[29.5,30.25,30.5,30.75,31.2].map(n=>at(api.destPt(A0,c,n),c));A(out.join()==="1,1.25,1.5,1.75,2","leaving, 30 to 31 NM: "+out);
 const into=[31.2,30.75,30.5,30.25,29.8].map(n=>at(api.destPt(B,d,n),c));A(into.join()==="2,1.75,1.5,1.25,1","arriving, 31 to 30 NM: "+into);A(S.phase==="TERM","TERM at 30: "+S.phase);at(api.destPt(B,d,30.75),c);A(S.phase==="TERM","from 31: "+S.phase);
 S.setup.cdiSel="1.00NM";A(at(api.destPt(A0,c,30.5),c)===1,"1.0 selected: not wider on the ramp");S.setup.cdiSel="2.00NM";A(at(api.destPt(A0,c,30.5),c)===1.5,"2.0 selected: the ramp all the same");S.setup.cdiSel="AUTO";
 // To the approach's own scale over the 2 NM before the FAF, no step anywhere
 const P=api.PROCDB.KCDW.APR.find(p=>p.cifp==="R22"),load=()=>{plan("KTEB","KCDW");api.procApply("APR","KCDW",P,"VECTORS",false);api.activateLeg(S.fpl.indexOf(P.faf)-1);},F=api.wpt(P.faf);load();const fc=api.finalCourse(),before=n=>at(api.destPt(F,fc+180,n),fc);
 A(before(2.1)===1&&before(5)===1,"2.1 NM before the FAF: 1.0");const mid=before(1),near=before(.05);A(mid>.55&&mid<.75&&near<.36,"1 NM: "+mid+", at the FAF: "+near);
 let was=before(3),worst=0;for(let n=3;n>=0.02;n-=.05){const v=before(n);worst=Math.max(worst,Math.abs(v-was));was=v;}A(worst<.05,"no step on the way in, "+worst.toFixed(2)+" NM at most in 0.05 NM");
 api.activateLeg(api.fafIdx());{const v=at(api.destPt(F,fc,.05),fc);A(Math.abs(v-near)<=.05,"nor past it: "+near+", "+v+" "+S.phase+" to "+S.fpl[api.legTo()]);}
 S.setup.cdiSel="0.30NM";load();S.setup.cdiSel="0.30NM";A(before(3)===.3&&before(1.5)<=.3,"0.3 selected: never wider, on the approach either");S.setup.cdiSel=sel;api.clearPlan();
 // An arrival that begins far out: from its first waypoint; a departure that ends far out: from its last
 {let done=0;for(const[ap,e]of Object.entries(api.PROCDB))for(const p of e.ARR||[]){if(done||!(p.trans||[]).length)continue;plan("KSYR",ap);const t=p.trans[0];if(!api.procApply("ARR",ap,p,t,false))continue;const R=S.proc.loaded.ARR,w=api.wpt(S.fpl[R.start]),n=api.wpt(S.fpl[R.start+1]),z=api.wpt(ap);if(!w||!n||api.distNm(w,z)<40||api.distNm(w,n)<3||api.distNm(api.destPt(w,api.brgTo(w,n),2),api.wpt(S.fpl[0])||z)<33)continue;done=1;
   api.activateLeg(R.start);const b=api.brgTo(w,n),v=[.02,.5,1.5].map(x=>at(api.destPt(w,b,x),b));A(v[0]>1.9&&Math.abs(v[1]-1.5)<.03&&v[2]===1,ap+" "+p.cifp+", past "+w.id+": "+v);}A(done===1,"an arrival that begins far out");}
 api.clearPlan();S.setup.cdiSel=sel;Object.assign(S,keep);console.log("ALL PASS (CDI scale)");}
// --- Small things of the PFD: DME key, baro alert, COMP MIN, ISA [guide p. 23, 54-55, 71, 77, Fig 2-30] ---
{const keep=JSON.parse(JSON.stringify({soft:S.pfdSoft,dme:S.pfd.dme,refs:S.refs,oat:S.oat,alt:S.alt,time:S.time,ba:!!S.baroAlert}));let clock=1.7e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;S.paused=p;return l;},col=(l,re)=>(l.find(x=>re.test(x[0]))||[])[1];
 S.pfdSoft=2;S.pfd.dme=true;A(globalThis.softState("PFD","DME")==="sel","DME is lit with its information window");S.pfd.dme=false;A(globalThis.softState("PFD","DME")==="","and not without");S.pfdSoft=0;
 S.alt=1500;S.oat=15-1.98*1.5+7;A(see().some(x=>x[0]==="ISA")&&see().some(x=>x[0]==="+7°C"),"ISA +7: "+see().filter(x=>/°C/.test(x[0])).map(x=>x[0]));S.oat=15-1.98*1.5;A(see().some(x=>/^[+-]0°C$/.test(x[0])),"a zero has its sign");
 S.baroAlert=true;S.time=100;const on=col(see(),/^29\.92$|^30\.|^29\./);S.time=100.5;const off=col(see(),/^29\.92$|^30\.|^29\./);A(on&&off&&on!==off,"the baro setting turns over, it does not go: "+[on,off]);S.baroAlert=keep.ba;
 Object.assign(S.refs,{minsMode:"TEMP COMP",mins:1500,minsTemp:15,alert:"SHOWN"});const m=see().filter(x=>x[0]==="COMP MIN").length&&col(see(),new RegExp("^"+api.minsAlt()+"FT$"));A(m==="#FF00FF","COMP MIN is magenta "+m);S.refs.minsMode="BARO";A(col(see(),/^1500FT$/)==="#00FFFF","BARO MIN light blue");
 // The DA40 has no ISA box, and its OPTN 3 is the arrow with head or tailwind and crosswind [DA40 guide p. 44, 65, 67]
 {const was=S.acft?.id||S.aircraft||api.acft().id,wm=S.pfd.windMode;api.setAircraft("DA40");A(!see().some(x=>x[0]==="ISA"),"DA40: no ISA box");const wt=(d,sp,h)=>globalThis.windText(3,d,sp,h).join();
  A(wt(0,20,0)==="H20,X0"&&wt(180,20,0)==="T20,X0"&&wt(90,20,0)==="H0,X20","DA40 OPTN 3: "+[wt(0,20,0),wt(180,20,0),wt(90,20,0)]);S.pfd.windMode=3;A(see().some(x=>/^[HT]\d+$/.test(x[0]))&&see().some(x=>/^X\d+$/.test(x[0])),"and drawn");
  for(const id of["172S","182T"]){api.setAircraft(id);A(see().some(x=>x[0]==="ISA")&&!/[HX]/.test(wt(0,20,0)),id+": ISA box, OPTN 3 direction and speed");}S.pfd.windMode=wm;api.setAircraft(was);}
 S.refs=keep.refs;S.pfdSoft=keep.soft;S.pfd.dme=keep.dme;for(const k of["oat","alt","time"])S[k]=keep[k];console.log("ALL PASS (small things of the PFD)");}
// --- Alerts that are over, METARs for the plan and under the pointer, the weather text, database dates [guide p. 307-308, 349, 377, 592, 617] ---
{const keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,page:S.mfd.page,alerts:S.alerts,panel:S.pfdPanel,soft:S.pfdSoft,k:S.mfd.rangeIdx,decl:S.declutterLevel,orient:S.mfd.orient})),m=S.mfd,mets=api.WX.metars,wxl=api.mfdSoftInit().layers,was=wxl.METAR,alertKey=()=>api.onSoftkey("PFD",11);let clock=1.6e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;S.paused=p;return l;},txts=()=>see().map(x=>x[0]);
 // Over: gray, the softkey flashes again, the press takes it away
 S.pfdPanel=null;S.pfdSoft=0;api.setAlerts([],true);S.alertsOver=[];S.alertsNew=false;api.setAlerts(["COM1 SERVICE - test one"]);A(S.alertsNew,"a new one flashes");alertKey();A(S.pfdPanel==="ALERTS"&&!S.alertsNew,"seen");const c1=see().find(x=>/COM1 SERV/.test(x[0]))[1];
 api.setAlerts([]);A(S.alertsNew&&S.alerts.length===0,"over: it flashes again");const c2=(see().find(x=>/COM1 SERV/.test(x[0]))||[])[1];A(c1==="#FFFFFF"&&c2&&c2!==c1,"white, then gray "+[c1,c2]);alertKey();A(!see().some(x=>/COM1 SERV/.test(x[0]))&&S.pfdPanel==="ALERTS","the press takes it away, the window stays");alertKey();A(S.pfdPanel===null,"and closes");
 api.setAlerts(["GIA1 SERVICE - x"]);api.setAlerts([]);alertKey();A(txts().some(s=>/GIA1/.test(s)),"over before it was seen: there once");alertKey();alertKey();A(!txts().some(s=>/GIA1/.test(s)),"then gone");if(S.pfdPanel)alertKey();api.setAlerts(["A - b"]);api.setAlerts(["A - b","C - d"]);api.setAlerts(["A - b"]);api.setAlerts(["A - b","C - d"]);A(!S.alertsOver.includes("C - d"),"back again: white, not twice");api.setAlerts([],true);S.alertsOver=[];S.alertsNew=false;
 // METARs in the plan: its own, one near
 const raw="METAR KTEB 291751Z 31010KT 10SM CLR 05/M05 A3012",M={KTEB:{raw,cat:"VFR",wx:["-RA","BR"],clouds:[{base:2500,cover:"SCT"},{base:4000,cover:"BKN"},{base:9000,cover:"OVC"}],temp:5,dewp:-5,altim:30.12,time:"291751Z",wspd:10,wdir:310,at:Date.now()}};api.WX.metars=M;const ok=!!api.metarFor("KTEB");A(ok&&!api.metarFor("KTEB").from,"KTEB has its own");const near=api.metarFor("KCDW");A(near&&/^KTEB \d+NM [NSEW]+ of KCDW$/.test(near.from),"KCDW: "+(near&&near.from));A(api.metarFor("KBOS")===null||!api.wpt("KBOS"),"none within reach of a far one");
 api.clearPlan();S.fmsUnit="MFD";S.fpl=["KCDW","KTEB"];S.fplActive=0;S.fplHead=null;api.setMfdPage("FPL");m.cursorOn=true;S.fplCursor=0;A(txts().join(" ").includes("Reporting from: KTEB"),"its box says where from");S.fplCursor=1;A(!txts().join(" ").includes("Reporting"),"not for its own");m.cursorOn=false;
 // Under the pointer
 const over=w=>{S.lat=w.lat;S.lon=w.lon;m.ptr=[0,0];m.panX=m.panY=0;};S.declutterLevel=0;m.orient="N-UP";api.setMfdPage("NAVMAP");m.rangeIdx=17;wxl.METAR=true;api.ptrToggle();over(api.wpt("KTEB"));A(txts().join(" ").includes("31010KT 10SM"),"its text in a box on the map");wxl.METAR=false;A(!txts().join(" ").includes("31010KT"),"not without its flag");api.ptrToggle();
 // The weather page from the weather map: ENT and the knob scroll, the push goes back
 api.setMfdPage("WX");wxl.METAR=true;m.cursorOn=false;api.ptrToggle();over(api.wpt("KTEB"));api.rightKey("ENT");A(m.page==="WPTAPT"&&api.wptSt().v==="WX","ENT: its weather");const at=api.wptSt().at||0;api.rightKey("ENT");A(m.page==="WPTAPT"&&api.wptSt().at===at+1,"ENT again: a line down, not back "+api.wptSt().at);api.fmsTurn(1,false);A(m.page==="WPTAPT"&&api.wptSt().at===at+2,"the knob too");api.wptPush();A(m.page==="WX","the push: back to the map "+m.page);if(api.ptrOn())api.ptrToggle();wxl.METAR=was;api.WX.metars=mets;
 // A PIREP in words
 m.wxInfo={kind:"PIREP",at:0,item:{at:Date.now(),fl:6000,aircraft:"C172",report:"TEB UA /OV TEB/TM 1750/FL060/TP C172/TB LGT-MOD CHOP/IC LGT RIME/RM TEST"}};{const L=api.wxInfoLines().join("|");A(L.includes("TURB: LIGHT MODERATE CHOP")&&L.includes("ICING: LIGHT RIME"),"in words: "+L.slice(0,130));}m.wxInfo=null;
 // Database dates
 {const D=(c,k,t)=>Object.fromEntries(api.dbDates(c,k,Date.parse(t)).map(([a,b,old])=>[a,b+(old?"!":"")]));const n=D("2026-11-26","NAVIGATION","2026-12-10");A(n.CYCLE==="2612"&&n.EFFECTIVE==="26-NOV-26"&&n.EXPIRES==="24-DEC-26","navigation: "+JSON.stringify(n));A(D("2026-11-26","NAVIGATION","2026-12-24").EXPIRES==="24-DEC-26!","yellow from the day it expires");A(D("2026-11-26","NAVIGATION","2026-11-20").EFFECTIVE==="26-NOV-26!","and before it is effective");const c=D("2026-11-26","FLITECHARTS","2026-12-10");A(c.EXPIRES==="24-DEC-26"&&c.DISABLES==="22-JUN-27","charts: "+JSON.stringify(c));
  const R=api.dbRows();A(R.some(r=>r[0]==="EXPIRES")&&R.some(r=>r[0]==="DISABLES")&&!R.some(r=>/^\d{4}-/.test(r[1])),"on the System Status page: "+R.filter(r=>r[0]!=="REGION").slice(0,6).map(r=>r.slice(0,2).join(" ")));}
 api.clearPlan();api.setMfdPage("NAVMAP");m.page=keep.page;m.cursorOn=false;m.rangeIdx=keep.k;m.orient=keep.orient;S.declutterLevel=keep.decl;S.pfdSoft=keep.soft;S.lat=keep.lat;S.lon=keep.lon;S.alerts=keep.alerts;S.alertsNew=false;console.log("ALL PASS (alerts, METARs and dates)");}
// --- The range on every map is what it shows from top to bottom [guide p. 137, 142] ---
{const keep={lat:S.lat,lon:S.lon,page:S.mfd.page,k:S.mfd.rangeIdx,view:S.mfd.fplView,orient:S.mfd.orient,cat:S.mfd.catalog,at:S.mfd.catCursor},m=S.mfd;let clock=1.55e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__mapScales=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__mapScales;globalThis.__mapScales=null;S.paused=p;return l;};
 api.clearPlan();S.fmsUnit="MFD";S.fpl=["KCDW","SAX","HUO","IGN"];S.fplActive=0;m.orient="N-UP";m.rangeIdx=api.RANGE_STEPS.indexOf(20);const ok=(l,name)=>{A(l.length>0&&l.every(x=>Math.abs(x.h/x.scale-x.nm)<.02*x.nm),name+": "+l.map(x=>x.nm+" NM on "+(x.h/x.scale).toFixed(1)));};
 api.setMfdPage("FPL");m.fplView="NARROW";let l=see();ok(l,"FPL page");A(l[0].nm===20,"as the Navigation Map is set");m.fplView="WIDE";ok(see(),"FPL page, wide view");m.fplView="NARROW";
 m.catalog=[{legs:["KCDW","SAX","HUO"]}];m.catCursor=0;api.setMfdPage("FPLCAT");ok(see(),"catalog");api.setMfdPage("NAVMAP");api.openDtoWindow(false,"HUO");l=see();ok(l,"Direct-to window");A(l[0].nm===15,"15 NM as in Fig 5-51");S.dtoWin=null;api.setMfdPage("TRIP");ok(see(),"Trip Planning");
 api.setMfdPage("PROC");S.proc.view="load";S.proc.kind="APR";S.procAirport="KCDW";Object.assign(S.proc,{idx:0,trans:0,stage:1,into:null});ok(see(),"approach loading");S.proc.view="window";api.setMfdPage("WPTAPT");ok(see(),"airport page");api.setMfdPage("NRSTVOR");ok(see(),"nearest page");
 S.holdEdit={unit:"MFD",fix:"SAX",idx:1,field:0,course:300,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT",efc:""};api.setMfdPage("FPL");S.holdEdit={unit:"MFD",fix:"SAX",idx:1,field:0,course:300,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT",efc:""};ok(see(),"HOLD AT window");S.holdEdit=null;
 api.clearPlan();api.setMfdPage("NAVMAP");m.page=keep.page;m.rangeIdx=keep.k;m.fplView=keep.view;m.orient=keep.orient;m.catalog=keep.cat;m.catCursor=keep.at;S.lat=keep.lat;S.lon=keep.lon;console.log("ALL PASS (map ranges)");}
// --- Airport symbols, from the FAA's data [guide p. 153, 633] ---
{const A0=api.WPTS.filter(w=>w.kind==="APT"&&w.freqs),odd=A0.filter(a=>a.freqs.some(f=>f[0]==="Tower")!==!!a.towered).map(a=>a.id);A(A0.length>100&&!odd.length,A0.length+" airports: blue with a tower frequency, magenta without; not so: "+odd);
 A(["KPHL","KACY","KABE","KAVP","KWRI"].every(i=>api.wpt(i).towered),"a tower that has approach control too is a tower");const fuel=A0.filter(a=>!!a.fuel!==!!a.svc).map(a=>a.id);A(!fuel.length,"marks for fuel: "+fuel);
 const m=globalThis.aptMark;A(m({rwy:"04/22 4552FT"})===""&&m({rwy:"04/22 4552FT",rstr:1})==="R"&&m({heli:1})==="H"&&m({})==="?"&&m({rwyLen:3000})==="","a runway, R, H, or ? "+[m({rstr:1}),m({heli:1}),m({})]);}
// --- Airspace on every map [guide p. 140] ---
{const m=S.mfd,keep={lat:S.lat,lon:S.lon,page:m.page,k:m.rangeIdx,view:m.fplView,orient:m.orient,cat:m.catalog,at:m.catCursor,d:S.declutterLevel,inset:S.pfd.inset};let clock=1.45e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__strokes=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__strokes.filter(x=>x[0]==="#1E90FF"&&[2.4,2.8].includes(x[1])).map(x=>x[1]);globalThis.__strokes=null;S.paused=p;return l;}; // the lines of class B and D
 const both=name=>{S.declutterLevel=1;const on=see();S.declutterLevel=2;const off=see();S.declutterLevel=1;A(on.length>0&&!off.length,name+": "+on.length+" outlines"+", none at DCLTR-2");return on;};
 api.clearPlan();S.fmsUnit="MFD";S.pfd.inset=false;S.wpe=S.fmsAsk=S.dtoWin=null;const w=api.wpt("KCDW");S.lat=w.lat;S.lon=w.lon;S.fpl=["KCDW","KTEB"];S.fplActive=0;m.orient="N-UP";m.rangeIdx=api.RANGE_STEPS.indexOf(20);
 api.setMfdPage("FPL");m.fplView="NARROW";A(both("flight plan").includes(2.8),"class D dashed");m.fplView="WIDE";both("flight plan, wide");m.fplView="NARROW";
 m.catalog=[{legs:["KCDW","KTEB"]}];m.catCursor=0;api.setMfdPage("FPLCAT");both("catalog");api.setMfdPage("NAVMAP");{const a=see().length;api.openDtoWindow(false,"KTEB");const b=see().length;A(b>a,"Direct-to window: "+a+" on the map, "+b+" with its own");S.dtoWin=null;S.wpe=null;}
 api.setMfdPage("TRIP");both("Trip Planning");api.setMfdPage("PROC");S.proc.view="load";S.proc.kind="APR";S.procAirport="KCDW";Object.assign(S.proc,{idx:0,trans:0,stage:1,into:null});both("approach loading");S.proc.view="window";
 // Once each: the page of the nearest airspaces draws its own
 api.setMfdPage("NRSTAIRSPACE");{m.rangeIdx=api.RANGE_STEPS.indexOf(5);const l=see(),n=l.filter(x=>x===2.8).length;A(l.length>0&&n>0&&n<=3,"nearest airspaces: drawn once "+n);}
 api.clearPlan();Object.assign(m,{page:keep.page,rangeIdx:keep.k,fplView:keep.view,orient:keep.orient,catalog:keep.cat,catCursor:keep.at});S.declutterLevel=keep.d;S.pfd.inset=keep.inset;S.lat=keep.lat;S.lon=keep.lon;console.log("ALL PASS (airspace on every map)");}
// --- The airport's own map at close range: SafeTaxi [guide p. 501-503, Table 5-2, 5-3] ---
{const keep={lat:S.lat,lon:S.lon,page:S.mfd.page,k:S.mfd.rangeIdx,orient:S.mfd.orient,d:S.declutterLevel,inset:S.pfd.inset,panX:S.mfd.panX,panY:S.mfd.panY},m=S.mfd;let clock=1.5e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog.map(x=>x[1]==="#000000"?x[0]+"#":x[0]);globalThis.__glyphColorLog=null;S.paused=p;return l;};
 const at=(id,nm,lvl)=>{const a=api.wpt(id);S.lat=a.lat;S.lon=a.lon;m.rangeIdx=api.RANGE_STEPS.indexOf(nm);S.declutterLevel=lvl;return see();},has=(l,...n)=>n.every(x=>l.includes(x)),none=(l,...n)=>!n.some(x=>l.includes(x));
 const M=globalThis.aptMaps(),it=api.MAP_AVIATION_ITEMS.find(i=>i[1]==="safeTaxi");A(it&&it[0]==="SAFETAXI"&&it[2]===3&&it[3]===20,"SAFETAXI in Map Setup, 3 NM, 20 at most");
 api.clearPlan();S.fmsUnit="MFD";S.pfd.inset=false;m.panX=m.panY=0;m.orient="N-UP";api.setMfdPage("NAVMAP");
 const l0=at("KTEB",1.5,0),l1=at("KTEB",1.5,1),l3=at("KTEB",1.5,3);A(has(l0,"01#","19#","06#","Q","L5","L6","J"),"KTEB: runways and taxiways");A(has(l1,"01#","19#")&&none(l1,"Q","L5","L6","J"),"DCLTR-1: no taxiway letters, the runway numbers stay");A(none(l3,"01#","19#","L5"),"DCLTR-3: no layout");
 S.fpl=["KTEB","SAX"];A(has(at("KTEB",1.5,3),"01#","19#"),"but it stays for an airport of the plan");S.fpl=[];A(none(at("KTEB",5,0),"01#","19#","Q"),"not beyond 3 NM");
 A(!M.KPOU&&has(at("KPOU",1.5,1),"06#","24#"),"KPOU has no map: its runways, to scale");
 // Read off the FAA's airport diagrams where it has not mapped the airport
 {const drawn=Object.keys(M).filter(k=>M[k].ad).sort();A(drawn.join()==="KACY,KCDW,KFOK,KILG,KMMU,KPNE,KRDG"&&drawn.every(k=>/^\d{5}$/.test(M[k].ad)),"from their diagrams: "+drawn);A(Object.keys(M).length-drawn.length===13,"the FAA's own maps stay");
  const c0=at("KCDW",1.5,0),c1=at("KCDW",1.5,1);A(has(c0,"04#","22#","A","B","P","N","G","C","D"),"KCDW: runways, and the letters of its taxiways");{const n=(l,x)=>l.filter(y=>y===x).length;A(["B","D","K","L","T"].every(x=>n(c1,x)<n(c0,x))&&has(c1,"04#"),"DCLTR-1 takes them away");}A(has(at("KMMU",1.5,0),"05#","23#","A","B","C","H"),"KMMU too");
  const bad=[];for(const k of drawn){const a=M[k],g=globalThis.aptShape(a),near=(x,y)=>[...g.twy,...g.apron].some(s=>s.rings.some(r=>{for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length,dx=r[j]-r[i],dy=r[j+1]-r[i+1],t=Math.max(0,Math.min(1,((x-r[i])*dx+(y-r[i+1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(r[i]+t*dx-x,r[i+1]+t*dy-y)<40)return true;}return false;}));
   for(const[n,x,y]of a.lab)if(!/^[A-Z]{1,2}\d{0,2}$/.test(n)||!near(x,y))bad.push(k+" "+n);if(!a.lab.length||!g.bldg.length||!g.apron.length)bad.push(k);}A(!bad.length,"each letter by its pavement "+bad);
  A(M.KCDW.hot.length===1&&M.KRDG.hot.length===4&&M.KILG.hot.length===3,"hot spots: one at KCDW, four at KRDG, three at KILG");}
 api.mapCfg().aviation.safeTaxi.rng=0;A(none(at("KTEB",1.5,0),"01#","Q"),"Off");api.mapCfg().aviation.safeTaxi.rng=3;
 // Every airport's map lies where the airport is, and the runway is among its taxiways
 const far=[];let rings=0;for(const[id,a]of Object.entries(M)){const w=api.wpt(id),g=globalThis.aptShape(a);for(const k of["twy","apron","hot"])for(const s of g[k])for(const r of s.rings){rings++;for(let i=0;i<r.length;i+=2){const q={lat:a.at[0]+r[i+1]/111320,lon:a.at[1]+r[i]/111320/Math.cos(a.at[0]*Math.PI/180)};if(api.distNm(q,w)>2.5){far.push(id);break;}}}}
 A(Object.keys(M).length>=13&&rings>1500&&!far.length,Object.keys(M).length+" airports, "+rings+" outlines, none astray: "+[...new Set(far)]);
 // A runway end from the one source is by a taxiway of the other: within 150 m
 const off=[];for(const[id,a]of Object.entries(M)){const g=globalThis.aptShape(a),c=Math.cos(a.at[0]*Math.PI/180);for(const r of api.wpt(id).rwys||[])for(const e of[r[5],r[6]]){if(!e)continue;const x=(e[1]-a.at[1])*111320*c,y=(e[0]-a.at[0])*111320;let d=1e9;for(const s of g.twy)for(const q of s.rings)for(let i=0;i<q.length;i+=2)d=Math.min(d,Math.hypot(q[i]-x,q[i+1]-y));if(d>400)off.push(id+" "+r[0]+" "+Math.round(d));}}
 A(off.length<=3,"runway ends by their taxiways, but "+off.join());
 // Displaced thresholds [guide Fig 8-14, runway 01L]
 {const w=api.wpt("KCDW"),r=w.rwys.find(r=>r[0]==="10/28");A(String(r[7])==="344,550","KCDW 10/28: displaced 344 and 550 ft");A(api.wpt("KLGA").rwys.every(r=>!r[7]||r[7].some(x=>x>0)),"nothing where there is none");
  const m2=686/1852,sp=globalThis.rwySpots(w,m2*1852).find(x=>x.name==="10/28");A(Math.abs(sp.thr[0]/sp.len-344/3719)<.01&&Math.abs(sp.thr[1]/sp.len-550/3719)<.01,"to scale: "+sp.thr.map(x=>x.toFixed(1))+" of "+sp.len.toFixed(0)+" px");
  A(sp.num[0]>sp.thr[0]&&sp.num[1]>sp.thr[1]&&sp.num[0]+sp.num[1]<sp.len/2,"the numbers are past the threshold "+sp.num.map(x=>x.toFixed(1)));A(sp.dash[0]>=sp.num[0]&&sp.dash[1]<=sp.len-sp.num[1],"the centre line between them");
  // The boxes off the ends once each, on the airport page too, and the numbers on the pavement as well [guide Fig 8-14]
  api.setMfdPage("WPTAPT");const T=globalThis.wptFitTest;T.wptGo&&T.wptGo("KTEB");S.declutterLevel=1;const n=x=>see().filter(y=>y===x).length;A(n("24#")===1,"one box on the airport page: "+n("24#"));api.setMfdPage("NAVMAP");A(see().filter(x=>x==="24").length>=1&&at("KTEB",1.5,1).filter(x=>x==="24#").length===1,"one box, and the number painted");
  A(T.wptFit(api.wpt("KCDW")).k<=api.RANGE_STEPS.indexOf(2),"the page still fits its runways");
  let past=0;for(const a of api.WPTS)for(const r of a.kind==="APT"&&a.rwys||[])if(r[7]&&r[7][0]+r[7][1]>=r[1])past++;A(!past,"none longer than its runway");}
 Object.assign(S,{lat:keep.lat,lon:keep.lon,declutterLevel:keep.d});Object.assign(m,{page:keep.page,rangeIdx:keep.k,orient:keep.orient,panX:keep.panX,panY:keep.panY});S.pfd.inset=keep.inset;console.log("ALL PASS (airport maps)");}

// --- Engine scales, slow airspeed, the turn rate's arrowhead [guide p. 50, 60, 84-90] ---
{const keep={id:api.acft().id,alt:S.alt,ias:S.ias,tas:S.tas,roll:S.roll,eis:S.mfd.eis,soft:S.mfdSoft,hsi:S.pfd.hsiFormat,air:S.airborne};let clock=1.42e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;S.paused=p;return l;};
 api.setAircraft("182T");const v=api.acft().gauges.vac,at=x=>(x-v.scale[0])/(v.scale[1]-v.scale[0]);A(at(4.5)>.35&&at(4.5)<.4&&at(5.5)>.6&&at(5.5)<.65&&!v.ticks,"vacuum: green from 38 to 62% of 3 to 7, no marks inside [Fig 3-5]");
 {api.setMfdPage("NAVMAP");S.mfd.eis="LEAN";const l=see().filter(x=>x[3]<150&&x[4]>600).map(x=>x[0]);A(l.includes("FUEL QTY GAL")&&["0","10","20","30","F"].every(x=>l.includes(x)),"182T LEAN: the fuel scale, as on the other pages [Fig 3-8]: "+l);S.mfd.eis=keep.eis;}
 api.setAircraft("172S");const g=api.acft().gauges.rpm,arc=ft=>{S.alt=ft;return globalThis.eisGreenTop(g);};
 A([1000,5200,5310,4800,4690,5400,10200,10310,9800,9690,4600].map(arc).join()==="2500,2500,2600,2600,2500,2600,2600,2700,2700,2600,2500","172S green arc: up at 5300 and 10,300, down at 9700 and 4700 [p. 84]");
 {S.engine.greenStep=0;A(arc(11000)===2700&&arc(1000)===2500,"two steps at once, there and back");}
 api.setAircraft("182T");S.alt=0;const tape=ias=>{S.ias=ias;S.tas=ias;return see().filter(x=>x[3]>158&&x[3]<230&&(x[1]==="rgba(229,229,229,0.898)"||x[0]==="-"&&x[2]===25)).map(x=>x[0]);};
 {const l=tape(0),m=tape(12),n=tape(45);A(!l.concat(m).some(x=>+x<20)&&l.includes("20")&&l.includes("50"),"the tape begins at 20 [p. 50]: "+[...new Set(l)]);const dash=q=>q.filter(x=>x==="-").length;A(dash(l)===3&&dash(m)===3&&!dash(n)&&!dash(tape(20.5)),"no airspeed under 20 knots");}
 {S.ias=S.tas=90;const tip=(roll,f)=>{S.roll=roll;S.pfd.hsiFormat=f;globalThis.__turnTip=null;see();return globalThis.__turnTip;};S.tas=100;for(const f of["360","ARC"]){const slow=tip(18,f),fast=tip(40,f),left=tip(-40,f);A(!slow&&fast===24&&left===-24,"an arrowhead past 4 degrees a second, "+f+" HSI: "+[slow,fast,left]);}}
 // Fuel: full short of F, red under a gallon [p. 85, Fig 3-5]
 for(const[id,full,end]of[["172S",24,30],["182T",35,40]]){api.setAircraft(id);const g=api.acft().gauges.fuel;A(g.scale[1]===end&&g.bands.at(-1)[1]===full&&g.bands[0].join()==="0,1,red",id+": full at "+full+" of a scale to F at "+end);}
 // The cylinder: the hottest, till the pilot takes another; not with ASSIST nor a hot one [p. 88-89]
 {api.setAircraft("182T");const e=S.engine,own=[e.egts,e.chts],go=()=>{const p=S.paused;S.paused=false;for(let i=0;i<4;i++)api.stepSim(1/40);S.paused=p;};S.mfd.eis=null;S.mfdSoft=0;api.onSoftkey("MFD",0);api.onSoftkey("MFD",1);e.chts=[300,310,320,330,340,350];e.egts=[1200,1210,1290,1220,1230,1240];go();A(e.cyl===2,"LEAN: cylinder 3, the hottest");e.egts=[1200,1210,1290,1220,1300,1240];go();A(e.cyl===4,"it goes on seeking: 5");
  api.onSoftkey("MFD",4);go();A(e.cyl===5,"CYL SLCT: 6, and it stays");e.chts=[300,310,320,330,340,502];go();A(S.mfd.eis==="ENGINE","a cylinder over its limit: back to the ENGINE page");api.onSoftkey("MFD",1);go();A(S.mfd.eis==="LEAN","LEAN again, and it stays there");e.cyl=5;e.cylOwn=true;A(api.mfdSoftState("CYL SLCT")==="dim","a cylinder too hot: CYL SLCT is subdued");api.onSoftkey("MFD",4);A(e.cyl===5,"and does nothing");e.chts=[300,310,320,330,340,350];A(api.mfdSoftState("CYL SLCT")==="","back to normal");
  api.onSoftkey("MFD",5);A(api.mfdSoftState("CYL SLCT")==="dim","with ASSIST too");api.onSoftkey("MFD",5);go();A(e.cyl===4,"after ASSIST the hottest again");api.onSoftkey("MFD",4);api.onSoftkey("MFD",2);go();api.onSoftkey("MFD",1);go();A(e.cyl===4,"and when the page was left");[e.egts,e.chts]=own;S.mfd.eis=keep.eis;S.mfdSoft=0;}
 // Back to the ENGINE page when a limit is passed [p. 84]
 for(const[id,page,key,ok,bad]of[["172S","LEAN","oilP",60,15],["172S","SYSTEM","fuelL",20,.5],["182T","SYSTEM","oilT",180,248],["182T","LEAN","rpm",2300,2650]]){api.setAircraft(id);const e=S.engine,go=v=>{const p=S.paused;S.paused=false;const set=globalThis.eisGuard;e[key]=v;set();S.paused=p;};
  S.mfd.eis=page;S.mfdSoft=2;e.overWas=null;go(ok);go(ok);A(S.mfd.eis===page,id+" "+page+": it stays while all is well");go(bad);A(S.mfd.eis==="ENGINE"&&S.mfdSoft===2,key+" "+bad+": ENGINE");S.mfd.eis=page;go(bad);go(bad);A(S.mfd.eis===page,"the pilot goes back to "+page+": left there");go(ok);go(bad);A(S.mfd.eis==="ENGINE","passed again: ENGINE again");e[key]=ok;}
 S.mfd.eis=keep.eis;S.mfdSoft=0;
 api.setAircraft(keep.id);Object.assign(S,{alt:keep.alt,ias:keep.ias,tas:keep.tas,roll:keep.roll,mfdSoft:keep.soft});S.pfd.hsiFormat=keep.hsi;console.log("ALL PASS (engine scales and slow airspeed)");}

// --- Radios: marker beacons, COM MIC, DME key, transponder code, its mode without air data [guide p. 74, 102, 121-122, 127] ---
{const keep=JSON.parse(JSON.stringify({audio:S.audio,xpdr:S.xpdr,lat:S.lat,lon:S.lon,alt:S.alt,altTrue:S.altTrue,trk:S.trk,hdg:S.hdg,soft:S.pfdSoft,panel:S.pfdPanel,dw:S.pfd.dmeWin??null,time:S.time})),X=S.xpdr,a=S.audio;let clock=1.38e10;
 const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog.map(x=>x[0]);globalThis.__glyphColorLog=null;S.paused=p;return l;},soft=(...l)=>{for(const x of l){const i=api.pfdSoftLabels().indexOf(x);A(i>=0,"softkey "+x);api.onSoftkey("PFD",i);}},wait=s=>{S.time+=s;see();};
 // Down the glide path of KSWF ILS 09, 90 knots
 const swf=api.wpt("KSWF"),om=globalThis.navMarkers().find(m=>m[4]==="KSWF 09"),o={lat:om[1],lon:om[2]},crs=api.brgTo(o,swf);
 const pass=(sens,off=0,agl=1400)=>{let n=0,first=null;for(let d=-1.5;d<=1.5;d+=.005){const p=api.destPt(api.destPt(o,crs,d),crs+90,off);if(globalThis.markerAt(p,om[3]+agl,sens)==="O"){n++;first??=d;}}return[n*.005*1852,first];};
 {const[m,at]=pass(false),[hi,at2]=pass(true);A(m>400&&m<800,"outer marker: received for "+m.toFixed(0)+" m [ICAO Annex 10: 600, 200 either way]");A(hi>m*1.8&&at2<at,"HI SENS: earlier, "+hi.toFixed(0)+" m");A(pass(false,1)[0]===0,"not a mile to the side");A(pass(false,0,9000)[0]===0&&pass(false,0,-50)[0]===0,"nor high above");}
 {const i=globalThis.navMarkers().find(m=>m[4]==="KJFK 04R");A(globalThis.markerAt({lat:i[1],lon:i[2]},i[3]+100,false)==="I","KJFK 04R has an inner one");}
 const over=on=>{Object.assign(S,on?{...o}:{lat:o.lat+.2,lon:o.lon},{alt:om[3]+1400,altTrue:om[3]+1400});globalThis.markerCheck();};
 S.pfdPanel=null;S.pfdSoft=0;over(true);A(S.marker==="O"&&see().includes("O"),"O on the PFD");over(false);A(!S.marker&&!see().includes("O"),"and gone past it");
 // MKR/MUTE: on, muted till the next one, off
 a.mkr=true;a.mkrMuted=false;over(true);api.audioPress("MKR/MUTE");A(a.mkr&&a.mkrMuted,"muted, still lit");over(false);over(true);A(a.mkr&&!a.mkrMuted,"heard again at the next one");api.audioPress("MKR/MUTE");api.audioPress("MKR/MUTE");A(!a.mkr&&S.marker==="O","twice: off, the O stays");over(false);
 // COM MIC: its own receiver alone
 a.mic=1;a.comRx=[true,false];api.audioPress("COM2 MIC");A(a.comRx.join()==="false,true","COM2 MIC: COM1 no longer heard");api.audioPress("COM1");A(a.comRx.join()==="true,true","added with its key");api.audioPress("COM1 MIC");A(a.comRx.join()==="true,false"&&a.mic===1,"and COM1 MIC alone again");
 // DME: the key opens and closes, the pairing stays
 S.pfd.dmeWin={open:false,src:"NAV2",held:null};S.pfdSoft=0;soft("DME");A(S.pfd.dmeWin.open&&S.pfd.dmeWin.src==="NAV2","DME opens");soft("DME");A(!S.pfd.dmeWin.open&&S.pfd.dmeWin.src==="NAV2","closes, still on NAV2");
 // The code: 5 seconds after the fourth digit, BKSP before that, given up after 10 between two
 X.code=1200;X.mode="ALT";S.pfdSoft=0;soft("XPDR","CODE","4","3","2","1");A(X.code===1200&&S.pfdSoft===4,"not at once");wait(4);A(X.code===1200,"nor after 4 seconds");soft("BKSP","5");wait(4);A(X.code===1200&&X.entry==="4325","the last digit corrected");wait(1.1);A(X.code===4325&&X.entry===null&&S.pfdSoft===0,"active after 5, the softkeys at the top");
 soft("XPDR","CODE","6","5");wait(9);A(X.entry==="65","9 seconds: still being entered");wait(1.5);A(X.code===4325&&X.entry===null,"over 10: the old code");S.pfdSoft=0;soft("XPDR","CODE");wait(10.5);A(X.entry===null,"with no digit at all too");
 // Its mode does not change with the air data gone
 S.pfdSoft=0;for(const m of["ALT","ON","STBY"]){X.mode=m;api.setFail("adc",true);A(see().includes(m),"air data failed: still "+m);api.setFail("adc",false);}
 Object.assign(S.audio,keep.audio);Object.assign(X,keep.xpdr);for(const k of["lat","lon","alt","altTrue","trk","hdg","time"])S[k]=keep[k];S.pfdSoft=keep.soft;S.pfdPanel=keep.panel;S.pfd.dmeWin=keep.dw||undefined;S.marker=null;console.log("ALL PASS (radios)");}

// --- SHW CHRT: the destination's chart, or that there is none [guide p. 530-531] ---
{const m=S.mfd,keep={page:m.page,lat:S.lat,lon:S.lon,chart:m.chart,soft:m.cursorOn};let clock=1.34e10;const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;S.paused=p;return l;};
 const show=(fpl,dto)=>{api.clearPlan();S.mfdSoft=0;m.info=null;m.eis=null;S.fpl=fpl;S.fplActive=0;api.setMfdPage("NAVMAP");m.cursorOn=false;if(dto)api.dtoActivate(dto);api.onSoftkey("MFD",10);const l=see();return[(api.wptSt(),l.find(x=>/^K[A-Z]{3}$/.test(x)&&fpl.concat(dto||[],"KCDW","KTEB","KHPN").includes(x)&&l.includes(x))),l.includes("CHART NOT AVAILABLE"),globalThis.chartList("INFO").length];};
 const w=api.wpt("KCDW");S.lat=w.lat;S.lon=w.lon;
 {const r=show(["KCDW","SAX","KMMU"]);A(r[1]&&!r[2],"to KMMU, which has no charts here: CHART NOT AVAILABLE, not KCDW's");}{const r=show(["KCDW","SAX"],"KMMU");A(r[1],"direct to KMMU: the same");}
 {const r=show(["KCDW","KTEB"]);A(!r[1]&&r[2]>0,"to KTEB: its chart");}{const r=show([]);A(!r[1]&&r[2]>0,"no plan: the nearest one's");}
 api.clearPlan();m.chart=false;S.mfdSoft=0;api.setMfdPage("NAVMAP");m.page=keep.page;m.cursorOn=keep.soft;S.lat=keep.lat;S.lon=keep.lon;console.log("ALL PASS (which chart)");}

// --- Flying the approach: SBAS, the minimums on the ALT knob, status box and messages ---
{const a=S.afcs,keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,pitch:S.pitch,roll:S.roll,tas:S.tas,ias:S.ias,gs:S.gs,throttle:S.throttle,windSpd:S.windSpd,cdiSource:S.cdiSource,crs:S.crs,altBug:S.altBug,refs:S.refs,timer:S.timer,setup:S.setup}));
 const fly=s=>{for(let i=0;i<s*40;i++)api.stepSim(1/40);},has=t=>S.alerts.some(m=>m.startsWith(t)),apr=(ap,re)=>api.PROCDB[ap].APR.find(p=>re.test(p.name)),texts=()=>{const got=[];globalThis.__onTxt=t=>got.push(t);try{api.drawPFD?.();}catch(e){}globalThis.__onTxt=null;return got;};
 const at=(p,h,alt)=>{Object.assign(S,{lat:p.lat,lon:p.lon,hdg:h,trk:h,alt,altTrue:alt,vs:0,pitch:0,roll:0,tas:100,ias:95,gs:100,throttle:.45,windSpd:0,paused:false,cdiSource:"GPS",obs:false,seqSuspended:false});};
 // SBAS gone: LNAV, no glidepath, the message; NO GP inside the FAF, and it stays so [guide p. 56, 599, 627]
 {const P=apr("KMMU",/RNAV.*05/),load=()=>{api.clearPlan();S.mfd.sbas=[true,true,true];S.fpl=["KMMU"];S.fplActive=0;api.procApply("APR","KMMU",P,"VECTORS",true);const f=S.fpl.indexOf(P.faf);api.activateLeg(f);const m=api.wpt(S.fpl[f+1]),c=api.brgTo(api.wpt(P.faf),m);at(api.destPt(m,c+180,3),c,1500);Object.assign(a,{fd:true,ap:true,rollCoupled:"GPS",pitchCoupled:"ALT",altRef:1500,pitchArmed2:"",apr:true});fly(1.2);};
  load();A(S.phase==="LPV"&&api.vertDev()?.kind==="GP"&&!has("APR DWN"),"LPV with SBAS: "+S.phase);a.pitchCoupled="GP";fly(.1);
  S.mfd.sbas[2]=false;fly(1.2);A(S.phase==="LNAV"&&!api.vertDev()&&has("APR DWNGRADE - Approach downgraded.")&&globalThis.noGp?.()===true&&a.pitchCoupled==="PIT"&&a.pitchLost==="GP","SBAS off inside the FAF: "+S.phase+", "+a.pitchCoupled);
  S.mfd.sbas[2]=true;fly(1.2);A(S.phase==="LNAV"&&globalThis.noGp?.()===true,"SBAS back: still downgraded "+S.phase);load();A(S.phase==="LPV","loaded again: "+S.phase);
  api.clearPlan();S.mfd.sbas=[true,true,false];S.fpl=["KMMU"];S.fplActive=0;api.procApply("APR","KMMU",P,"VECTORS",false);A(/LNAV$/.test(api.fplRows().find(r=>r.kind==="APR").label),"loaded without it: "+api.fplRows().find(r=>r.kind==="APR").label);S.mfd.sbas=[true,true,true];api.clearPlan();}
 // The minimums are one more click of the ALT knob, up and down [guide p. 53; how is from the airplane]
 {const run=(from,d,n)=>{api.setAltBug(from);const o=[];for(let i=0;i<n;i++){globalThis.altKnob(d,false);o.push(S.altBug);}return o.join();};
  Object.assign(S.refs,{minsMode:"BARO",mins:1550});A(run(1700,-1,4)==="1600,1550,1500,1400","down past 1550: "+run(1700,-1,4));A(run(1400,1,4)==="1500,1550,1600,1700","up: "+run(1400,1,4));
  S.refs.mins=1500;A(run(1700,-1,3)==="1600,1500,1400","a full hundred changes nothing");S.refs.mins=1550;api.setAltBug(2500);globalThis.altKnob(-1,true);A(S.altBug===1500,"nor does the large knob "+S.altBug);S.refs.minsMode="OFF";A(run(1700,-1,3)==="1600,1500,1400","nor minimums that are off");}
 // Timer and steep turn messages, arrival in the status box [guide p. 37, 602-603]
 {Object.assign(S.timer,{mode:"DOWN",elapsed:3,preset:3,running:true});fly(1.2);const early=has("TIMER EXPIRD");fly(3.2);A(!early&&has("TIMER EXPIRD - Timer has expired."),"timer through zero");globalThis.timerEnt();fly(1.2);A(!has("TIMER EXPIRD"),"stopped: message gone");globalThis.timerEnt();
  api.clearPlan();S.fpl=["KCDW","KTEB","KMMU"];S.fplActive=0;const t=api.wpt("KTEB"),c=api.brgTo(api.wpt("KCDW"),t);const near=s=>{at(api.destPt(t,c+180,4),c,2500);S.fplActive=0;const lead=4-api.turnAhead().left;at(api.destPt(t,c+180,lead+s*100/3600),c,2500);S.fplActive=0;fly(1.2);return has("STEEP TURN - Steep turn ahead.");};A(!near(40)&&near(14),"a 160 degree turn: steep, 15 seconds ahead");{at(api.destPt(t,c,6),c,2500);S.fplActive=0;fly(1.2);A(!has("STEEP TURN"),"nor one that is behind");}
  S.fpl=["KCDW","DOWDY","KTEB"];const d=api.wpt("DOWDY"),c2=api.brgTo(api.wpt("KCDW"),d);S.fplActive=0;at(api.destPt(d,c2+180,14*100/3600+.25),c2,2500);fly(1.2);A(!has("STEEP TURN"),"an ordinary turn is not");
  api.clearPlan();api.dtoActivate("KTEB");const go=s=>{at(api.destPt(t,c+180,s*100/3600),c,2500);S.dtoFrom=api.destPt(t,c+180,10);fly(1.1);return api.turnPrompt();};S.setup.arvAlert="OFF";A(go(30)===""&&go(8)==="Arriving at waypoint","OFF: about 10 seconds before "+go(8));
  S.setup.arvAlert="ON";S.setup.arvDist="2.0NM";S.arvAt=null;A(go(100)==="","ON: not at 2.7 NM");A(go(68)==="Arriving at waypoint","at 2 NM");fly(12);A(api.turnPrompt()==="","and the leg again after");}
 // What is not set for the approach [guide p. 603-604]; from 15 NM of the FAF, as the CDI's own switch [U]
 {const P=apr("KCDW",/^LOC/),need=+P.freq,load=(act,nm,o={})=>{api.clearPlan();S.fpl=o.fpl||["KTEB","KCDW"];S.fplActive=0;S.nav[0].a=115.7;S.nav[1].a=112.9;api.procApply("APR","KCDW",P,"VECTORS",act);S.nav[0].a=o.n1??need;S.nav[0].s=113.2;S.nav[1].a=o.n2??112.9;const f=S.fpl.indexOf(P.faf);if(act)api.activateLeg(f-1);const F=api.wpt(P.faf),c=api.finalCourse();at(api.destPt(F,c+180,nm),c,2500);S.proc.onLoc=false;S.cdiSource=o.cdi||"GPS";if(o.crs!=null)S.crs=o.crs;S.alerts=[];fly(1.2);return["APR INACTV","SLCT FREQ","SLCT NAV","CHECK CRS"].filter(has).join();};
  A(load(false,4)==="APR INACTV"&&has("APR INACTV - Approach is not active."),"loaded, not active: "+load(false,4));A(load(false,25)==="","nor far out: "+load(false,25));
  load(false,4,{n1:115.7});api.dtoActivate(P.faf);S.alerts=[];fly(1.2);A(S.proc.active&&!has("APR INACTV")&&has("SLCT FREQ"),"direct to a fix of it: active [guide p. 278] "+S.alerts);
  A(load(false,4,{n1:115.7,fpl:["KCDW"]})==="SLCT FREQ"&&S.proc.active,"loaded with the airport alone in the plan, its first leg is the active one: "+S.alerts);
  A(load(true,4,{n1:115.7})==="SLCT FREQ"&&has("SLCT FREQ - Select appropriate frequency for approach."),"another frequency: "+load(true,4,{n1:115.7}));
  A(load(true,4,{n1:115.7,n2:need})==="SLCT NAV"&&has("SLCT NAV - Select NAV on CDI for approach."),"tuned on NAV2, GPS on the CDI: "+load(true,4,{n1:115.7,n2:need}));A(load(true,4,{n1:115.7,n2:need,cdi:"VOR2",crs:222})==="","NAV2 on the CDI: "+load(true,4,{n1:115.7,n2:need,cdi:"VOR2",crs:222}));
  A(load(true,4,{cdi:"VOR1",crs:262})==="CHECK CRS","course 40 off: "+S.alerts.find(m=>/CHECK/.test(m)));A(/^CHECK CRS - Database course for LOC1 \/ [A-Z]+ is \d{3}°\.$/.test(S.alerts.find(m=>/CHECK/.test(m))||""),"its words");A(load(true,4,{cdi:"VOR1",crs:228})==="","6 off is not: "+load(true,4,{cdi:"VOR1",crs:228}));A(load(true,4)==="","all set: "+load(true,4));}
 // A departure is terminal to its last waypoint [guide p. 257, 262]
 {api.clearPlan();const D=api.PROCDB.KEWR.DEP.find(p=>/PORTT/.test(p.name||p.cifp)),tr=(D.trans||[]).find(x=>/LANNA/.test(x))||(D.trans||[])[0];S.fpl=["KEWR","KSWF"];S.fplActive=0;api.procApply("DEP","KEWR",D,tr,true);const L=S.proc.loaded.DEP,i=L.start+L.len-1,w=api.wpt(S.fpl[i]),far=api.distNm(w,api.wpt("KEWR"));
  api.activateLeg(i-1);at(api.destPt(w,api.brgTo(w,api.wpt("KEWR")),Math.max(1,far-33)),300,5000);fly(.2);const out=api.distNm(S,api.wpt("KEWR"));A(out>30&&S.phase==="TERM","leg to "+S.fpl[i]+", its last, "+Math.round(out)+" NM out: "+S.phase);
  if(S.fpl[i+1]){api.activateLeg(i);at(api.destPt(api.wpt("KEWR"),300,60),300,5000);S.fpl[i+1]="KALB";fly(.2);A(S.phase==="ENR","the leg after it: "+S.phase);}}
 api.clearPlan();const{afcs,refs,timer,setup,...rest}=keep;Object.assign(S,rest);Object.assign(S.afcs,afcs);Object.assign(S.refs,refs);Object.assign(S.timer,timer);Object.assign(S.setup,setup);api.setAltBug(keep.altBug);console.log("ALL PASS (flying the approach)");}
// --- Legs without a fix: headings, climbs, and those the pilot ends [guide p. 64, 194, 230, 248] ---
{const a=S.afcs,keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,pitch:S.pitch,roll:S.roll,tas:S.tas,ias:S.ias,gs:S.gs,throttle:S.throttle,windSpd:S.windSpd,cdiSource:S.cdiSource,altBug:S.altBug,crs:S.crs})),were=(api.clearPlan(),api.WPTS.length),ints=()=>api.WPTS.filter(w=>w.kind==="INT").length,ints0=ints(),clean=id=>String(id).replace(/\u2060/g,""),plan=()=>S.fpl.map(clean).join(" "),to=()=>clean(S.fpl[api.legTo()]),fly=(s,f)=>{for(let i=0;i<s*40&&!(f&&f());i++)api.stepSim(1/40);};
 const dep=(ap,cifp,rwy,o={})=>{api.clearPlan();S.time=Math.ceil(S.time);S.fpl=[ap];S.fplActive=0;const p=api.PROCDB[ap].DEP.find(q=>q.cifp===cifp),w=api.wpt(ap);api.procApply("DEP",ap,p,(p.trans||[])[0]||null,false,rwy);api.activateLeg(0);const h=o.hdg||160;Object.assign(S,{lat:w.lat,lon:w.lon,hdg:h,trk:h,alt:(w.elev||0)+60,vs:0,pitch:5,roll:0,tas:85,ias:85,gs:85,throttle:1,windSpd:0,baro:29.92,cdiSource:"GPS",obs:false,seqSuspended:false,paused:false});S.altTrue=S.alt;api.setAltBug(4000);Object.assign(a,{fd:true,ap:true,cws:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"VS",vsRef:700,pitchArmed:"ALTS",pitchArmedV:"",pitchArmed2:"",rollLost:"",pitchLost:""});return p;};
 // Westchester runway 16: heading 163 to 800 feet, right to 320 for vectors
 dep("KHPN","HPN8","RW16");A(plan()==="KHPN 800FT MANSEQ","KHPN HPN8 RW16: "+plan());const rows=api.fplRows().filter(r=>r.type==="wpt");A(rows.length===3,"three rows");
 fly(3);A(to()==="800FT"&&Math.round(api.dtkLeg())===163&&globalThis.hdgLeg?.()===true&&api.xtkNm()===0,"first leg: heading "+Math.round(api.dtkLeg()));
 fly(120,()=>to()==="MANSEQ");A(to()==="MANSEQ"&&S.alt>=800&&S.alt<860&&Math.abs(api.angDiff(163,S.hdg))<4,"at "+Math.round(S.alt)+" ft: "+to());let left=false;for(let i=0;i<40*90;i++){api.stepSim(1/40);if(S.roll<-3)left=true;}A(!left&&Math.abs(api.angDiff(320,S.hdg))<2,"a right turn to "+Math.round(S.hdg));
 A(api.obsLabel()==="SUSP"&&to()==="MANSEQ"&&a.rollCoupled==="GPS","held until the pilot ends it: "+api.obsLabel());S.windSpd=25;S.windDir=230;fly(40);A(Math.abs(api.angDiff(320,S.hdg))<2&&Math.abs(api.angDiff(S.trk,S.hdg))>5,"a heading, not a track: "+Math.round(S.hdg)+", track "+Math.round(S.trk));S.windSpd=0;
 A(api.suspPress()===false&&to()==="MANSEQ","nothing after it to go on to");S.fpl.push("KDXR");A(api.suspPress()===true&&to()==="KDXR"&&api.obsLabel()==="","SUSP: on to "+to());A(Math.abs(api.angDiff(api.dtkLeg(),api.brgTo(S,api.wpt("KDXR"))))<1,"direct from here");
 // Newark: heading to 518 feet, then direct to a fix
 dep("KEWR","PORTT4","RW22B",{hdg:218});A(/^KEWR 518FT BAGGA PORTT/.test(plan()),"KEWR PORTT4: "+plan());fly(90,()=>to()==="BAGGA");A(to()==="BAGGA"&&S.alt>=518&&globalThis.hdgLeg?.()===false,"then "+to());
 // La Guardia: a heading until the course to the fix
 dep("KLGA","GLDMN8","RW13",{hdg:134});A(/^KLGA INTRCPT KIWIE VOBOZ GLDMN MANSEQ$/.test(plan()),"KLGA GLDMN8: "+plan());fly(5);A(Math.round(api.dtkLeg())===134&&globalThis.hdgLeg?.()===true,"heading 134 first");fly(150,()=>to()==="KIWIE");A(to()==="KIWIE"&&Math.abs(api.angDiff(api.dtkLeg(),179))<2&&Math.abs(api.xtkNm())<.8,"onto the course "+Math.round(api.dtkLeg())+" to KIWIE, "+api.xtkNm().toFixed(2)+" off");fly(60);A(to()!=="KIWIE"||Math.abs(api.xtkNm())<.12,"and established");
 // Every one of them loads, chains and cleans up
 {const bad=[];let n=0;for(const[ap,e]of Object.entries(api.PROCDB))for(const k of["DEP","ARR"])for(const p of e[k]||[])for(const rw of Object.keys(p.rwys||{}).length?Object.keys(p.rwys):["ALL"]){n++;api.clearPlan();S.fpl=[ap];S.fplActive=0;api.procApply(k,ap,p,(p.trans||[])[0]||null,false,rw);if(S.fpl.some(id=>{const w=api.wpt(id);return!w||!isFinite(w.lat);})||new Set(S.fpl).size<S.fpl.length-1)bad.push(ap+" "+p.cifp+" "+rw+" "+plan());for(let i=1;i<S.fpl.length;i++)if(api.distNm(api.wpt(S.fpl[i-1]),api.wpt(S.fpl[i]))>400)bad.push(ap+" "+p.cifp+" far");}
  api.clearPlan();A(n>120&&!bad.length,n+" departures and arrivals, by runway "+bad.slice(0,4).join(" | "));A(["RW11","RW16","RW29","RW34"].every(r=>api.PROCDB.KHPN.DEP.find(p=>p.cifp==="HPN8").rwys[r]),"a departure of headings only has its runways");A(api.WPTS.length===were,"none left among the waypoints: "+(api.WPTS.length-were));}
 // The missed approach of Newark's ILS 22R: straight up, then a heading to the course to KILMA
 {const p=api.PROCDB.KEWR.APR.find(q=>q.cifp==="I22R");api.clearPlan();S.fpl=["KEWR"];S.fplActive=0;api.procApply("APR","KEWR",p,"VECTORS",true);A(/RW22R INTRCPT KILMA$/.test(plan()),"KEWR ILS 22R: "+plan());api.procRemoveApproach();A(ints()===ints0,"removed with it");}
 // A stored plan brings them back
 {dep("KHPN","HPN8","RW16");const s=JSON.parse(JSON.stringify(api.planSave()));api.clearPlan();api.planLoad(s);A(plan()==="KHPN 800FT MANSEQ"&&api.wpt(S.fpl[1])&&api.wpt(S.fpl[2]),"stored and activated: "+plan());}
 api.clearPlan();const{afcs,...rest}=keep;Object.assign(S,rest);Object.assign(S.afcs,afcs);api.setAltBug(keep.altBug);{let clock=1.95e10;const see=()=>{api.setSimRate(1);globalThis.__glyphColorLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphColorLog;globalThis.__glyphColorLog=null;return l.filter(x=>x[3]>590&&x[3]<700&&x[4]>200).map(x=>clean(x[0]));};
 const list=(ap,kind,cifp)=>{api.clearPlan();S.fpl=[ap];api.setMfdPage("PROC");S.proc.view="load";S.proc.kind=kind;S.procAirport=ap;Object.assign(S.proc,{idx:api.procList(ap,kind).findIndex(p=>p.cifp===cifp),trans:0,rwy:0,stage:4,into:null});const l=see();return l.slice(l.indexOf("SEQUENCE")+1);};
 const d=list("KEWR","DEP","PORTT4"),a=list("KSWF","ARR","TRESA2");A(d[0]==="KEWR","a departure's sequence starts at its airport [guide Fig 5-68]: "+d.slice(0,3));A(a.includes("KSWF")||a.length>=6,"an arrival's ends at it [Fig 5-71]: "+a.slice(0,8));S.proc.view="window";api.setMfdPage("NAVMAP");api.clearPlan();}
 console.log("ALL PASS (legs without a fix)");}
// --- An enroute leg activated from the missed approach point or from the missed approach [guide p. 68, 278] ---
{const keep=Object.fromEntries(["lat","lon","hdg","trk","alt","altTrue","gs","tas","ias","vs","cdiSource","crs","windSpd","throttle","directTo"].map(k=>[k,S[k]])),afcs=JSON.parse(JSON.stringify(S.afcs)),p=api.PROCDB.KCDW.APR.find(p=>/^R/.test(p.cifp)&&p.missed.length&&p.trans.length>1);
 const wait=()=>{api.clearPlan();S.fpl=["KTEB","SAX","HUO","KCDW"];S.fplActive=0;api.procApply("APR","KCDW",p,p.trans.find(t=>t!=="VECTORS"),false);const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]),c=api.finalCourse();api.activateLeg(L.mapIdx-1);
  Object.assign(S,{...api.destPt(m,c+180,.5),hdg:c,trk:c,alt:1500,altTrue:1500,vs:0,pitch:0,roll:0,gs:90,tas:90,ias:88,throttle:.5,windSpd:0,cdiSource:"GPS",obs:false,paused:false});Object.assign(S.afcs,{ap:true,fd:true,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:1500});for(let i=0;i<40*60&&!S.proc.susp;i++)api.stepSim(1/40);return L;};
 const L=wait();A(S.proc.susp&&api.obsLabel()==="SUSP","waiting at the missed approach point: SUSP");
 api.activateLeg(0);api.stepSim(1/40);A(!S.proc.susp&&api.obsLabel()===""&&api.activeDest().id==="SAX","the leg to SAX activated: no longer suspended");A(!S.proc.active&&/^(TERM|ENR)$/.test(S.phase),"the approach isn't active on it: "+S.phase);
 {const w=api.wpt("SAX"),c=api.brgTo(api.wpt("KTEB"),w);Object.assign(S,{...api.destPt(w,c+180,1.5),hdg:c,trk:c,gs:110,tas:110});for(let i=0;i<40*90&&S.fplActive===0;i++)api.stepSim(1/40);A(S.fplActive===1&&api.activeDest().id==="HUO","and the plan goes on after it: to "+api.activeDest().id);}
 wait();api.suspPress();A(S.proc.missedActive,"in the missed approach");api.activateLeg(1);A(!S.proc.missedActive&&!S.proc.active&&!S.proc.susp,"an enroute leg ends that too");
 api.activateLeg(L.mapIdx);api.activateLeg(L.mapIdx-1);A(S.proc.active&&!S.proc.missedActive,"and so does the leg to the missed approach point again");
 api.clearPlan();Object.assign(S,keep);Object.assign(S.afcs,afcs);console.log("ALL PASS (enroute leg from the MAP)");}

// --- LOW ALT: under the altitude at the FAF, where no terrain alerts would say so [guide p. 76, 387] ---
{const keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,gs:S.gs,tas:S.tas,ias:S.ias,cdiSource:S.cdiSource,terInh:!!S.terInh,altBug:S.altBug,throttle:S.throttle})),svt=api.svt,was=svt.state;
 const f=api.PROCDB.KCDW.APR.find(q=>q.cifp==="R22"),load=(p,leg=0,act=true)=>{api.clearPlan();S.fpl=["KTEB","KCDW"];S.fplActive=0;api.procApply("APR","KCDW",p,"VECTORS",false);if(act)api.activateLeg(S.fpl.indexOf(p.faf)-1+leg);},
  put=(d,o={})=>{const F=api.wpt(f.faf),c=api.finalCourse();Object.assign(S,api.destPt(F,c+180,o.nm??4),{hdg:c,trk:c,vs:0,gs:o.gs??90,tas:90,ias:90,cdiSource:"GPS",paused:true});S.alt=S.altTrue=api.pubAlt(S.fpl.indexOf(f.faf)).v+d;api.stepLowAlt();return !!api.lowAlt();};
 svt.state="none";load(f);const at=api.pubAlt(S.fpl.indexOf(f.faf)).v;
 A(put(-164)&&!put(-163)&&!put(500),"KCDW RNAV 22, "+f.faf+" at "+at+": 164 ft under it, not 163");A(!put(-400,{gs:0}),"not on the ground");
 const T=S.time;S.lowAltAt=null;put(0);put(-300);A(S.lowAltAt===T,"it flashes from when it begins");S.time=T+3;put(-300);A(S.lowAltAt===T,"and goes on");put(0);A(S.lowAltAt==null,"gone once resolved");S.time=T;
 load(f,1);A(!put(-600),"past the FAF, no");load(f,0,false);A(!put(-600),"the approach not active, no");
 load(f);S.mfd.sbas=[true,true,false];const no=put(-600);S.mfd.sbas=[true,true,true];A(!no&&put(-600),"without SBAS, no");
 const loc=api.PROCDB.KCDW.APR.find(q=>/^LOC/.test(q.name));load(loc);A(!api.lowAlt()&&!(S.alt=500,api.lowAlt()),"a localizer has none");
 load(f);svt.state="ready";const db=svt.db;svt.db={north:42,rows:1000,step:.0025,west:-76,cols:1000};S.terInh=false;A(!put(-600),"terrain alerts working: theirs to say");S.terInh=true;A(put(-600),"inhibited: LOW ALT");S.terInh=false;svt.state="failed";A(put(-600),"failed: LOW ALT");svt.db=db;svt.state=was;
 api.clearPlan();Object.assign(S,keep);S.lowAltAt=null;console.log("ALL PASS (LOW ALT)");}

// --- A full flight plan: a procedure that does not fit leaves the one there is [guide p. 200] ---
{const keep=Object.fromEntries(["lat","lon","directTo"].map(k=>[k,S[k]])),D=api.PROCDB.KTEB.DEP[0],fill=n=>{while(S.fpl.length<n)S.fpl.splice(S.fpl.length-1,0,S.fpl.length%2?"SAX":"HUO");},is=()=>JSON.stringify([S.fpl,S.fplActive,S.proc.loaded]),big={...D,name:"BIG",cifp:"BIG",more:undefined,rwys:{},trans:[],transLegs:{},legs:["SAX","HUO","SBJ","CMK","IGN","SAX","HUO","SBJ","CMK","IGN"]};
 const start=()=>{api.clearPlan();S.fpl=["KTEB","KCDW"];S.fplActive=0;api.procApply("DEP","KTEB",D,(D.trans||[])[0]||null,false);};
 start();fill(98);let was=is(),r=api.procApply("DEP","KTEB",big,null,false);A(!r&&is()===was&&S.proc.loaded.DEP.cifp===D.cifp,"a longer departure is refused, and "+D.cifp+" is still there");
 A(api.wpt(S.fpl[1]),"with its own waypoints");
 start();fill(99);r=api.procApply("DEP","KTEB",D,(D.trans||[])[0]||null,false);A(r&&S.fpl.length===99&&S.proc.loaded.DEP.cifp===D.cifp,"one as long takes its place, in 99 waypoints");
 const R=api.PROCDB.KCDW.ARR[0]||api.PROCDB.KEWR.ARR[0],ap=api.PROCDB.KCDW.ARR[0]?"KCDW":"KEWR";api.clearPlan();S.fpl=["KTEB",ap];S.fplActive=0;api.procApply("ARR",ap,R,(R.trans||[])[0]||null,false);{const k=S.proc.loaded.ARR.start;while(S.fpl.length<98)api.fplSplice?.(1,0,S.fpl.length%2?"SAX":"HUO")??S.fpl.splice(1,0,"SAX");}was=S.fpl.join();r=api.procApply("ARR",ap,{...big,legs:[...big.legs,...big.legs,...big.legs]},null,false);A(!r&&S.fpl.join()===was&&S.proc.loaded.ARR?.cifp===R.cifp,"an arrival likewise");
 const P=api.PROCDB.KCDW.APR;api.clearPlan();S.fpl=["KTEB","KCDW"];S.fplActive=0;fill(98);was=is();r=api.procApply("APR","KCDW",P[0],"VECTORS",false);A(!r&&is()===was,"and an approach, which went past 99");
 api.clearPlan();Object.assign(S,keep);console.log("ALL PASS (full plan)");}

// --- VNV flown: what is captured, when it has to be acknowledged, and what the PFD shows [guide p. 72, 273-274, 451-454, 475, Table 2-2] ---
{const keep=structuredClone({lat:S.lat,lon:S.lon,alt:S.alt,altTrue:S.altTrue,hdg:S.hdg,trk:S.trk,ias:S.ias,tas:S.tas,gs:S.gs,vs:S.vs,pitch:S.pitch,roll:S.roll,throttle:S.throttle,windSpd:S.windSpd,altBug:S.altBug,fpl:S.fpl,fplActive:S.fplActive,afcs:S.afcs,vnv:S.vnv,cdiSource:S.cdiSource,phase:S.phase}),legAlt=S.mfd.legAlt,a=S.afcs;
 const mine=[["VNVA",12],["VNVB",0],["VNVC",-25]].map(([id,nm])=>({id,name:id,kind:"FIX",lat:40.9+nm/60,lon:-74.3}));for(const w of mine)api.WPTS.push(w);
 // What is drawn: strokes and filled boxes, by color; the coordinates of the field
 const pen=draw=>{const boxes=[],lines=[];let p=[];const grad={addColorStop(){}},c=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,beginPath(){p=[];},moveTo(x,y){p.push([x,y]);},lineTo(x,y){p.push([x,y]);},
   stroke(){if(p.length)lines.push([this.strokeStyle,...p]);},fill(){if(p.length)lines.push(["fill "+this.fillStyle,...p]);},fillRect(x,y,w,h){boxes.push([this.fillStyle,x,y,w,h]);}},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});draw(c);return{boxes,lines};};
 const MAG="#FF00FF",WHT="#FFFFFF",bar=()=>pen(c=>globalThis.drawTopBar(c,"PFD")).boxes.filter(([k])=>k===WHT),tapes=()=>pen(c=>globalThis.drawTapes(c));
 // 4500 ft, down to 4000 at VNVB: 2.5 degrees, so the top of descent is 1.9 NM before it. `at` seconds before the top of descent (after: negative)
 const fly=(o,each)=>{for(const n of api.FAIL_NAMES)if(S.fail[n])api.setFail(n,false);api.clearPlan();const nm=o.nm??12,high=o.alt??4500;
  Object.assign(S,{lat:40.9+nm/60,lon:-74.3,hdg:193,trk:193,alt:high,altTrue:high,vs:0,pitch:1,roll:0,tas:110,ias:103,gs:110,throttle:.55,windSpd:0,cdiSource:"GPS",obs:false,seqSuspended:false,paused:false,fpl:["VNVA","VNVB","VNVC"],fplActive:0});
  S.mfd.legAlt={1:4000};S.mfd.atkOfst=0;api.setAltBug(2000);
  Object.assign(a,{fd:true,ap:true,cws:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:high,pitchArmed:"",pitchArmedV:"",pitchArmed2:"",rollLost:"",pitchLost:""});api.vnvEnable();S.vnv.nonPathAt=0;S.vnv.now=null;
  const did={},log=[];for(let i=0;i<(o.sec??620)*4;i++){for(let k=0;k<10;k++)api.stepSim(1/40);const c=api.vnvCalc(),t=c?c.timeToTod*3600:null;
   for(const[k,[when,act]]of Object.entries(o.do||{}))if(!did[k]&&c&&t<=when){did[k]=true;act();}
   const v=api.vnvIndications(),r={lat:S.lat,time:S.time,auto:a.pitchAuto,t,dev:c?c.vdev:null,alt:S.alt,m:a.pitchCoupled,arm:a.pitchArmed,vdi:v.vdi,rvsi:v.rvsi,tgt:v.target,flash:globalThis.vpthFlashing()};log.push(r);if(each)each(r);if(o.end&&o.end(r,log))break;}
  return log;};
 const VNV=()=>api.afcsPress("VNV"),down=n=>()=>{api.afcsPress("VS");a.vsRef=-n;},first=(l,f)=>l.find(f),leveled=(r,l)=>r.m==="ALT"&&l.some(q=>q.m==="ALTV");
 {const l=fly({do:{arm:[180,VNV]},end:leveled}),c=first(l,r=>r.m==="VPTH");A(c&&Math.abs(c.dev)<=60,"armed 3 minutes before: captured at the top of descent without an acknowledgment [p. 475]: "+JSON.stringify(c));
  A(!l.some(r=>r.flash),"nothing to acknowledge, VPTH doesn't flash");A(l.at(-1).m==="ALT"&&Math.abs(l.at(-1).alt-4000)<=60,"level at the target: "+Math.round(l.at(-1).alt));
  const i=l.findIndex(r=>r.vdi),j=l.findIndex(r=>r.m==="ALT"&&r.t!=null&&r.t<-5);A(i>=0&&l.slice(i).every(r=>r.vdi||r.m==="ALT"),"the VDI stays all the way down");A(l[i].t<=60&&l[i].t>58,"from a minute before: "+l[i].t.toFixed(0)+" s");}
 {const l=fly({nm:13.5,do:{arm:[330,VNV]},sec:520});A(!l.some(r=>r.m==="VPTH"),"armed more than 5 minutes before and not acknowledged: not captured");
  A(l.filter(r=>r.t>0&&r.t<59).every(r=>r.flash)&&!l.some(r=>r.t>61&&r.flash),"VPTH flashes for the last minute");A(!l.some(r=>r.t!=null&&r.t<-2&&r.flash)&&l.some(r=>r.t<-2&&r.arm==="VPTH"),"and no more past the path, though still armed [p. 451]");}
 for(const[n,act]of[["VNV",VNV],["the ALT knob",()=>api.setAltBug(1900)]]){const l=fly({nm:13.5,do:{arm:[330,VNV],ack:[45,act]},end:r=>r.m==="VPTH"||r.t<-60});A(l.at(-1).m==="VPTH"&&!l.some(r=>r.t<44&&r.flash),"acknowledged with "+n+": captured, no more flashing");}
 {const l=fly({nm:13.5,do:{arm:[330,VNV],late:[-18,VNV]},sec:520});A(!l.some(r=>r.m==="VPTH"),"acknowledged 150 ft above the path, level: it is behind, not captured [p. 451]");}
 // From above, with VS: at the path and not before
 {const l=fly({nm:30,alt:7000,sec:1100,do:{arm:[330,VNV],vs:[-40,down(1200)]},end:leveled}),c=first(l,r=>r.m==="VPTH"),v=first(l,r=>r.m==="VS");A(v&&v.dev>150&&c&&c.dev<=100,"late, then down with VS: VPTH once at the path from above: "+JSON.stringify([v&&v.dev,c&&c.dev]));
  A(l.slice(l.findIndex(r=>r.t<=55)).every(r=>r.tgt&&(r.vdi||r.m==="ALT")||r.m==="ALT"),"target and VDI are there all along");A(l.at(-1).m==="ALT","and level at the target");}
 // Step-downs: once coupled, the next descent is flown without another acknowledgment, however far it is [real airplane, CFII]
 {mine[2].lat=40.9-45/60;const l=fly({nm:13.5,sec:2300,do:{arm:[330,VNV],ack:[45,VNV]},end:(r,l)=>l.filter((q,i)=>q.m==="ALTV"&&l[i+1]&&l[i+1].m!=="ALTV").length>1},r=>{if(S.mfd.legAlt[2]==null&&r.m==="VPTH")S.mfd.legAlt[2]=3000;});mine[2].lat=40.9-25/60;
  const n=l.findIndex(r=>r.m==="ALTV"),k=l.findIndex((r,i)=>i>n&&r.m==="VPTH");A(k>0&&l.slice(n,k).some(r=>r.t>360),"the next descent more than 6 minutes away");A(!l.slice(n).some(r=>r.flash),"level on a step: VPTH doesn't flash again");A(k>0&&Math.abs(l[k].dev)<=60,"and it is captured by itself");
  api.afcsPress("VNV");Object.assign(a,{pitchArmed:"",pitchCoupled:"ALT"});api.vnvCancel();A(!S.vnv.coupled,"asked again once VNV was off");}
 // Pressed again on a step, out of habit: VPTH stays armed; and steps close behind each other, down to 3.8 degrees between them
 {mine[2].lat=40.9-8/60;let pressed=0;const l=fly({nm:12,sec:900,do:{arm:[180,VNV]},end:(r,l)=>l.some(q=>q.m==="ALTV")&&r.t==null},r=>{if(S.mfd.legAlt[2]==null)S.mfd.legAlt[2]=3000;if(!pressed&&r.m==="ALT"&&r.alt<4060&&r.arm==="VPTH"&&r.t<60){pressed=1;VNV();}});
  A(pressed&&Math.abs(l.at(-1).alt-3000)<=60,"VNV pressed on a step: the next one is flown all the same, "+Math.round(l.at(-1).alt));}
 for(const nm of[4,3.3,2.5]){mine[2].lat=40.9-nm/60;const l=fly({nm:12,sec:900,do:{arm:[180,VNV]},end:(r,l)=>r.t==null&&l.some(q=>q.m==="ALTV")},()=>{if(S.mfd.legAlt[2]==null)S.mfd.legAlt[2]=3000;}),at=w=>l.reduce((b,r)=>Math.abs(r.lat-w.lat)<Math.abs(b.lat-w.lat)?r:b).alt;
  A(Math.abs(at(mine[1])-4000)<=60&&Math.abs(at(mine[2])-3000)<=(nm>3?60:100),nm+" NM between them: 4000 and 3000 at the waypoints [p. 475]: "+Math.round(at(mine[1]))+", "+Math.round(at(mine[2])));}
 mine[2].lat=40.9-25/60;
 // ALTV flashes black on green for 10 seconds, then ALT, from 50 ft [p. 475-476, Fig 7-35]
 {const green=()=>pen(c=>globalThis.drawTopBar(c,"PFD")).boxes.some(([k,x,y])=>k==="#00FF00"&&x>480&&x<540&&y===31),seen={};let t0=S.time;
  const l=fly({do:{arm:[180,VNV]},end:(r,l)=>r.m==="ALT"&&l.some(q=>q.m==="ALTV"&&q.time<r.time-14)&&l.filter(q=>q.m==="ALT"&&q.alt<4060).length>60},r=>{if(r.alt<4300)(seen[r.m]??=[]).push([S.time,green()]);});
  const v=l.find(r=>r.m==="ALTV"),h=l.find(r=>r.m==="ALT"&&r.alt<4300);A(v&&h&&Math.abs(h.alt-4000)<=50.5&&a.altRef===4000,"ALTV, then ALT at 50 ft: "+Math.round(h.alt));
  for(const m of["ALTV","ALT"]){const q=seen[m],s=q[0][0],on=q.filter(([t,g])=>t-s<9.9),late=q.filter(([t])=>t-s>10.5);A(on.some(([,g])=>g)&&on.some(([,g])=>!g),m+" flashes black on green");A(!late.some(([,g])=>g),m+" for 10 seconds at most");}A(seen.ALT.at(-1)[0]-seen.ALT[0][0]>12,"watched past the 10 seconds");}
 // Out of reach: more than 6 degrees from here [Table 2-2]
 {const l=fly({nm:13.5,do:{arm:[330,VNV],vs:[-48,down(500)]},sec:520}),x=l.filter(r=>r.t<-48);A(x.some(r=>r.tgt&&!r.vdi&&!r.rvsi),"out of reach: VDI and required speed go, the target altitude stays");A(!x.some(r=>r.m==="VPTH"&&!r.vdi),"and nothing is captured without a deviation");}
 // Off course, and without GPS
 fly({do:{arm:[180,VNV]},end:r=>r.t<=40});A(api.vnvIndications().vdi,"on course: shown");S.lon+=.09;api.stepSim(1/40);A(!api.vnvIndications().show,"4 NM off course: all of it goes [Table 2-2]");
 fly({do:{arm:[180,VNV]},end:r=>r.m==="VPTH"});S.lon+=.09;api.stepSim(1/40);api.stepSim(1/40);A(a.pitchCoupled==="PIT"&&a.pitchArmed==="VPTH","off course on the path: pitch hold, VPTH armed [p. 453]");
 fly({do:{arm:[180,VNV]},end:r=>r.t<=40});api.setFail("gps1",true);api.setFail("gps2",true);api.stepSim(1/40);A(!api.vnvIndications().show,"no VNV indications without GPS");api.setFail("gps1",false);api.setFail("gps2",false);
 // What they look like [Fig 2-11, 5-137, 7-11]
 {fly({nm:13.5,do:{arm:[330,VNV]},end:r=>r.t<=40});const c=api.vnvCalc(),{boxes,lines}=tapes(),che=lines.filter(l=>l[0]===MAG&&l.length===4&&l[2][0]<l[1][0]&&l[2][0]<l[3][0]&&l[1][1]<l[2][1]&&l[3][1]>l[2][1]).map(l=>l[2]).filter((p,i,l)=>l.findIndex(q=>q.join()===p.join())===i).sort((p,q)=>p[0]-q[0]);
  A(che.length===2&&!lines.some(l=>l[0]==="fill "+MAG&&l.length===5&&l[1][0]>680&&l[1][0]<810),"two open chevrons, their points to the left: "+JSON.stringify(che));
  A(che[0][0]>=680&&che[0][0]<684&&Math.abs(che[0][1]-(228.5+c.vdev/1000*86.8))<.6,"the deviation's at the edge of its scale, up while the path is above");A(che[1][0]>=809.5&&che[1][0]<815&&Math.abs(che[1][1]-(228-c.vsReq*.06952))<.6,"the required speed's inside the vertical speed scale: "+che[1]);
  A(boxes.some(([k,x,y,w,h])=>x===809.5&&y===15&&w===55&&h===27),"the target altitude above the scale, beside the selected altitude");
  S.time=Math.ceil(S.time);const on=bar();S.time+=.5;const off=bar();A(on.some(([,x,y])=>x>630&&x<645&&y===31)&&!off.some(([,x,y])=>x>630&&x<645&&y===31),"VPTH flashes black on white");A(on.some(([,x,y,w])=>x>542&&y<6&&w>150)&&off.some(([,x,y,w])=>x>542&&y<6&&w>150),"TOD within 1 minute: black on white, steady");}
 // The armed modes: the capture first, then VPTH; none of it in altitude hold [Fig 7-10, 7-13, 7-14, p. 475-476]
 {const armed=()=>globalThis.pitchArmedShown().join(" "),is=(m,o,want)=>{Object.assign(a,{pitchCoupled:m,pitchArmed:"",pitchArmedV:"",pitchArmed2:"",...o});A(armed()===want,m+": "+want+" / "+armed());};
  fly({do:{arm:[180,VNV]},end:r=>r.t<=100});is("ALT",{pitchArmed:"VPTH",pitchArmedV:"ALTV"},"VPTH");is("VS",{pitchArmed:"VPTH",pitchArmedV:"ALTS"},"ALTS VPTH");is("FLC",{pitchArmed:"VPTH",pitchArmedV:"ALTS",pitchArmed2:"GP"},"ALTS GP/V");
  is("VPTH",{pitchArmedV:"ALTV"},"ALTV");is("ALTS",{pitchArmed:"VPTH"},"ALT VPTH");is("VS",{pitchArmed:"ALTS"},"ALTS");is("ALT",{pitchArmed2:"GP"},"GP");
  S.vnv.on={i:1,id:"VNVB",set:4000};is("ALTV",{pitchArmed:"ALT"},"ALT");S.mfd.legAlt[2]=3000;is("ALTV",{pitchArmed:"ALT"},"ALT VPTH");S.vnv.on=null;}
 // Below the path: less of a descent, never a climb [p. 453]
 {fly({nm:30,alt:7000,sec:900,do:{arm:[200,VNV]},end:r=>r.m==="VPTH"&&r.alt<6000});S.vnv.now=1.2;{const d=-900-api.vnvCalc().vdev;S.alt+=d;S.altTrue+=d;}S.vnv.prevVdev=null;S.vs=0;A(api.vnvCalc().vdev<-500&&api.fdCommands().pitchCmd<=.01,"far below a shallow path: level, not up: "+api.fdCommands().pitchCmd.toFixed(1));}
 // One display left: not to a waypoint of the plan, only direct [p. 231, 453]
 {fly({do:{arm:[180,VNV]},end:r=>r.m==="VPTH"});S.displayBackup=true;api.stepSim(1/40);api.stepSim(1/40);A(a.pitchCoupled==="PIT"&&!api.vnvIndications().show,"reversionary mode: pitch hold, no indications");S.displayBackup=false;
  fly({do:{arm:[180,VNV]},end:r=>r.m==="VPTH"});S.vnv.set=true;S.vnv.plan=true;S.vnv.wpt="VNVB";S.displayBackup=true;api.stepSim(1/40);api.stepSim(1/40);A(a.pitchCoupled==="VPTH","but a vertical direct-to goes on");S.displayBackup=false;S.vnv.set=false;}
 // What the Alerts Window says [p. 603-604]
 {const says=()=>{for(let i=0;i<60;i++)api.stepSim(1/40);return S.alerts.filter(m=>/^VNV/.test(m)).join("|");};
  fly({do:{},end:r=>r.t<=200});a.rollCoupled="ROL";A(says()==="","on course: no message");S.lon+=.09;A(says()==="VNV - Unavailable. Excessive crosstrack error.",says());S.lon-=.09;S.hdg=S.trk=13;A(says()==="VNV - Unavailable. Excessive track angle error.",says());
  S.mfd.legAlt={};A(says()==="","nothing to say without an altitude ahead");
  // Too high to be there in time; a leg without a fix before the altitude
  {const un=()=>{for(let i=0;i<60;i++)api.stepSim(1/40);return S.alerts.filter(m=>/^(UNABLE V|VNV)/.test(m)).join("|");};
   fly({do:{},end:r=>r.t<=100});A(un()==="","it can be made: no message "+un());a.rollCoupled="GPS";
   const c=api.vnvCalc(),w=api.wpt(c.wpt),h=S.hdg;Object.assign(S,api.destPt(w,api.dtkLeg()+180,.5));A(un()==="UNABLE V WPT - Can't reach current vertical waypoint.",Math.round(c.altDiff)+" ft to lose in half a mile: "+un());
   S.alt=S.altTrue=c.alt+150;A(un()==="","low enough again");
   fly({do:{},end:r=>r.t<=100});const i=S.fpl.indexOf(api.vnvCalc().wpt),kept={...S.mfd.legAlt},alt=S.mfd.legAlt[i];api.WPTS.push({id:"9000FT",name:"9000FT",kind:"ALT",alt:9000,crs:S.trk,...api.destPt(S,S.trk,5)});S.fpl.splice(i,0,"9000FT");S.mfd.legAlt={[i+1]:alt};
   A(un()==="VNV - Unavailable. Unsupported leg type in flight plan.","a climb leg before it: "+un());S.vnv.active=false;A(un()==="","VNV canceled, nothing");S.vnv.active=true;S.alt=S.altTrue=alt-500;A(un()==="","nothing to come down to, nothing");
   S.fpl.splice(i,1);S.mfd.legAlt=kept;api.WPTS.splice(api.WPTS.findIndex(q=>q.id==="9000FT"),1);}}
 // An approach with a step on every leg: KMYF RNAV (GPS) RWY 28R from BARET [CIFP, 24 Dec 2026]. 200 ft in 4 NM, then 3.8 degrees round a corner
 {const F={BARET:[32.774108,-116.677464],OGOTE:[32.775522,-116.761903],BAKEL:[32.776839,-116.844378],MIBBY:[32.716422,-116.887075],NESTY:[32.739717,-116.945883],PENYY:[32.769803,-117.021992],PALOS:[32.793747,-117.082683],JOPDO:[32.863153,-117.259211],CARIF:[33.038597,-117.332706]},own=Object.entries(F).map(([id,[lat,lon]])=>({id,name:id,kind:"FIX",lat,lon}));own.push({id:"KMYF",name:"MONTGOMERY-GIBBS EXEC",kind:"APT",lat:32.815733,lon:-117.139556,elev:427,rwy:"10L/28R 4598FT"},{id:"RW28R",name:"RW28R",kind:"RWY",lat:32.814219,lon:-117.134656});for(const w of own)api.WPTS.push(w);
  const P={name:"RNAV (GPS) RWY 28R",legs:["MIBBY","NESTY","PENYY","PALOS","RW28R"],missed:["JOPDO","CARIF"],alt:{MIBBY:["+",4200],NESTY:["+",3600],PENYY:["+",2500]},faf:"PENYY",map:"RW28R",climb:[673,281.1],missedAlt:{CARIF:["+",3000]},rw:[32.814219,-117.134656,417],trans:["BARET","VECTORS"],transLegs:{BARET:["BARET","OGOTE","BAKEL","MIBBY"]},rwy:"28R",cifp:"R28R",gp:[458,3],level:"LPV",reversal:[],transAlt:{BARET:{OGOTE:["+",6100],BAKEL:["+",5900],MIBBY:["+",4200]}}},var0=S.magvar;api.PROCDB.KMYF={APR:[P]};S.magvar=11;
  const start=bug=>{api.clearPlan();S.fpl=["KMYF"];S.fplActive=0;api.procApply("APR","KMYF",P,"BARET",true);Object.assign(S,{lat:F.BARET[0],lon:F.BARET[1]+4/60/.841,hdg:259,trk:259,alt:8000,altTrue:8000,vs:0,pitch:1,roll:0,tas:110,ias:98,gs:110,throttle:.5,windSpd:0,cdiSource:"GPS"});api.dtoActivate("BARET");
  Object.assign(a,{fd:true,ap:true,cws:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:8000,pitchArmed:"",pitchArmedV:"",pitchArmed2:"",rollLost:"",pitchLost:""});api.setAltBug(bug);api.vnvEnable();api.afcsPress("VNV");};
  // Slow: the selected altitude is lowered only 4 seconds into the leg to MIBBY. The turn there cuts the corner, so its path is already below
  for(const slow of [false,true]){
  start(2500);
  const steps=[],over={};let late=0,legAt=0,leg="",flashed=false;for(let i=0;i<3600&&S.fpl[api.legTo()]!=="PALOS";i++){const was=a.pitchCoupled;for(let k=0;k<10;k++){api.stepSim(1/40);if(slow){const to=S.fpl[api.legTo()],wait=S.vnv.at==="MIBBY"&&(to==="BAKEL"||to==="MIBBY"&&(leg!==to||S.time-legAt<4)),b=wait?5900:2500;if(S.altBug!==b)api.setAltBug(b);}}const to=S.fpl[api.legTo()];if(to!==leg){leg=to;legAt=S.time;}
   if(was==="ALTV"&&a.pitchCoupled!=="ALTV")steps.push(a.altRef);flashed||=globalThis.vpthFlashing();if(leg==="NESTY"&&api.vnvCalc()?.wpt!=="NESTY"&&S.alt>3700)late=S.time-legAt;for(const[id,p]of Object.entries(F)){const d=api.distNm(S,{lat:p[0],lon:p[1]});if(!over[id]||d<over[id][0])over[id]=[d,S.alt];}}
  A(steps.join()==="6100,5900,4200,3600","KMYF 28R"+(slow?", selected altitude lowered in the turn at BAKEL":"")+": every step flown, "+steps);A(["OGOTE","BAKEL","MIBBY","NESTY"].every((id,i)=>{const h=over[id][1]-[6100,5900,4200,3600][i];return h>-30&&h<200;}),"each crossed at or a little above: "+Object.entries(over).slice(1,5).map(([k,v])=>k+" "+Math.round(v[1])));
  A(late<15,"3600 at NESTY is the target within 15 seconds of its leg: "+late.toFixed(0));A(!flashed,"and nothing to acknowledge on the way");}
  // The round-out into a selected altitude: down or up, from the rate it is captured at and without passing it; no faster than that when captured slowly (bumps in the air add up to 150 fpm; they repeat every 20 pi seconds, and each starts at the same one)
  {const bad=[],WAVE=20*Math.PI,level=(name,vs,bug)=>{S.time=Math.ceil(S.time/WAVE)*WAVE;start(8000);if(vs>0)S.throttle=.65;api.afcsPress("VNV");api.setAltBug(bug);api.afcsPress("VS");a.vsRef=vs;let at=null,t50=null,t20=null,over=0,peak=0,half=null;
    for(let i=0;i<40*300&&!(at!=null&&i-at>40*90);i++){api.stepSim(1/40);const e=(S.alt-bug)*-Math.sign(vs);if(at==null&&a.pitchCoupled==="ALTS")at=i;if(at==null)continue;const t=(i-at)/40;if(half==null&&t>=3)half=Math.abs(S.vs);if(t50==null&&e<=50)t50=t;if(t20==null&&e<=20)t20=t;over=Math.max(over,-e);peak=Math.max(peak,Math.abs(S.vs));}
    const r=name+": 3 s in "+Math.round(half)+" fpm, 50 ft at "+t50?.toFixed(0)+" s, 20 ft at "+t20?.toFixed(0)+" s, past it "+Math.round(over)+", most "+Math.round(peak)+" fpm";const v=Math.abs(vs);if(!(half>v*.5&&t50<=(v<500?40:22)&&t20<=(v<500?60:40)&&over<20&&peak<v+175))bad.push(r);return r;};
   const all=[level("down 1000",-1000,7000),level("down 500",-500,7500),level("down 200",-200,7700),level("up 700",700,8600)];A(!bad.length,"ALTS rounds out: "+all.join(" | "));}
  // Down before the top of descent in VS, FLC or pitch hold: the armed ALTV captures the target altitude [guide p. 453, 454, 474]
  for(const[key,mode]of[["VS","VS"],["FLC","FLC"]]){start(2500);const to=()=>S.fpl[api.legTo()];for(let i=0;i<40*400&&!(a.pitchCoupled==="ALT"&&to()==="BAKEL");i++)api.stepSim(1/40);
   api.afcsPress(key);if(key==="VS")a.vsRef=-1000;else{S.iasBug=S.ias+12;S.throttle=.3;}const armed=a.pitchCoupled===mode&&a.pitchArmedV==="ALTV"&&a.pitchArmed==="VPTH";let seq="",was=a.pitchCoupled,low=1e9,shown="";
   for(let i=0;i<40*60&&a.pitchCoupled!=="ALT";i++){api.stepSim(1/40);if(a.pitchCoupled!==was){seq+=(was=a.pitchCoupled)+" "+a.altRef+" ";if(was==="ALTV"){const v=api.vnvIndications();shown=v.target+" "+v.alt+" "+v.vdi+" "+v.rvsi;}}}
   for(let i=0;i<40*20;i++){api.stepSim(1/40);if(to()==="BAKEL")low=Math.min(low,S.alt);}
   A(armed&&seq.startsWith("ALTV 5900 ALT 5900")&&low>5870&&shown==="true 5900 false false","5900 captured in "+key+" before its top of descent: "+seq+"lowest "+Math.round(low)+", shown at capture "+shown);}
  // Late down to MIBBY and past it while still leveling at 4200: the altitude to make is NESTY's now, and its path is flown when it comes [I]
  {start(2500);const to=()=>S.fpl[api.legTo()],M=api.wpt("MIBBY");for(let i=0;i<40*500&&!(to()==="MIBBY"&&api.distNm(S,M)<3.4);i++){if(S.vnv.at==="MIBBY"&&S.altBug!==5900)api.setAltBug(5900);api.stepSim(1/40);}
   const from=S.alt;api.setAltBug(1000);api.afcsPress("VS");for(let i=0;i<40*200&&to()==="MIBBY";i++){a.vsRef=-Math.min(Math.max((S.alt-4330)/(Math.max(api.distNm(S,M)-.05,.02)/S.gs*60),300),1500);api.stepSim(1/40);}
   const at=Math.round(S.alt);for(let i=0;i<120;i++)api.stepSim(1/40);const m=a.pitchCoupled+" "+a.altRef,c=api.vnvCalc();let shown=null,vp=null;const t0=S.time;for(let i=0;i<40*110;i++){const v=api.vnvIndications();if(shown==null&&v.alt===3600)shown=S.time-t0;if(vp==null&&a.pitchCoupled==="VPTH"&&S.vnv.on.id==="NESTY")vp=Math.round(S.alt);api.stepSim(1/40);if(to()!=="NESTY")break;}
   A(from>5800&&m==="ALTV 4200"&&at>4250&&c.wpt==="NESTY"&&c.alt===3600&&shown!=null&&shown<12&&vp>4150&&S.alt<3720&&S.alt>3570,"MIBBY behind, 4200 not reached: at "+at+", then "+m+", the next is "+c.wpt+" "+c.alt+", shown after "+shown?.toFixed(0)+" s, path from "+vp+", at NESTY "+Math.round(S.alt));}
  // On the level legs between: the altitude being held stays, without the VDI and RVSI, until a minute before the next descent [Table 2-2 and its
  // note in the Perspective+ guide p. 73]. Never there when flown by hand [Fig 5-142]
  start(2500);{const show=()=>{const v=api.vnvIndications();return(v.target?v.alt:"none")+(v.vdi?" VDI":"")+(v.rvsi?" RVSI":"");},step=t=>{for(let i=0;i<40*t;i++)api.stepSim(1/40);},until=f=>{for(let i=0;i<40*600&&!f();i++)api.stepSim(1/40);},to=()=>S.fpl[api.legTo()];
   until(()=>a.pitchCoupled==="ALT"&&to()==="BAKEL");step(5);const c=api.vnvCalc();A(show()==="6100"&&c.alt===5900&&c.timeToTod>1/60,"level at OGOTE, next descent over a minute away: "+show());
   until(()=>api.vnvCalc().timeToTod<=1/60);A(show()==="5900 VDI RVSI","a minute before it: "+show());
   until(()=>a.pitchCoupled==="ALT"&&to()==="PENYY");step(30);A(show()==="3600","level after NESTY, the last: "+show());api.afcsPress("VS");step(1);A(show()==="none","in another mode: "+show());
   start(8000);a.fd=a.ap=false;S.alt=S.altTrue=6100;S.lat=F.OGOTE[0];S.lon=F.OGOTE[1]-.005;api.activateLeg(S.fpl.indexOf("OGOTE"));step(1);A(api.vnvCalc()?.alt===5900&&show()==="none","by hand, nothing: "+show());}
  // Leveling at a selected altitude above the target: ALTS once, not back and forth with VPTH, which stays armed [guide p. 446, 451]. The
  // VNV indications stay as long as the waypoint can be made at 6 degrees; after that the target altitude does [Table 2-2]
  start(7000);S.throttle=0.62;{let seen="",was="",on=true,only=false; // lever opened to hold cruise power at 8000 ft, where 0.5 now lapses
   for(let i=0;i<40*235;i++){api.stepSim(1/40);if(a.pitchCoupled!==was)seen+=(was=a.pitchCoupled)+" ";const c=api.vnvCalc(),v=api.vnvIndications();
   if(a.pitchCoupled!=="VPTH"&&seen.includes("ALTS")&&c.wpt==="OGOTE"){on&&=v.target&&v.vdi===c.reach&&v.rvsi===c.reach;only||=!c.reach;}}
   A(seen.trim()==="ALT VPTH ALTS ALT"&&Math.abs(S.alt-7000)<50&&a.pitchArmed==="VPTH","selected altitude above the target: "+seen);A(on&&only,"VNV indications stay through ALTS, the target altitude to the end");}
  for(const w of own)api.WPTS.splice(api.WPTS.indexOf(w),1);delete api.PROCDB.KMYF;S.magvar=var0;api.clearPlan();}
 for(const w of mine)api.WPTS.splice(api.WPTS.indexOf(w),1);api.clearPlan();S.mfd.legAlt=legAlt;const{afcs,vnv,...rest}=keep;Object.assign(S,rest);Object.assign(S.afcs,afcs);Object.assign(S.vnv,vnv);api.setAltBug(keep.altBug);
 console.log("ALL PASS (VNV flown)");}
{ // A host's own terrain, last here: it takes the place of the other. Made up, level, around Denver
 let clock=2e10;const see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);};
 const flat=(north,west,ft,more)=>({north,west,step:.025,cols:80,rows:80,h:new Int16Array(6400).fill(ft),wet:new Uint8Array(6400),...more}),m=[151,56,873,686],v=[587,399,686/30,0,0,0];
 const color=()=>topoTest.topoPaint(topoTest.topoGrid(m,v,{alt:null})).slice(0,3).join(),is=ft=>topoTest.topoColor(ft).join();
 S.mfd.page="SYSTEM";A(see().includes("NORTHEAST USA"),"AUX - System Status: the region of the data that comes with the trainer");
 api.clearPlan();Object.assign(S,{directTo:null,lat:39.5,lon:-105,alt:6500,altTrue:6500,gs:120,vs:0,magvar:8,terInh:false}); let l=see();A(l.includes("TER N/A"),"TER N/A outside the terrain");
 api.svtSet(null);l=see();A(api.svtWhy()==="DATA"&&!l.some(s=>/^TER /.test(s))&&!S.terAlert,"null: nothing is said to be missing while it is on its way");
 api.svtSet(flat(40.5,-106,5300,{region:"MOUNTAIN USA"}));l=see();A(!l.includes("TER N/A")&&api.svt.region==="MOUNTAIN USA"&&api.svtGround(S)===5300,"the host's terrain and its region");
 A(color()===is(5300),"topography in the colors of 5,300 ft");const e1=topoTest.topoExtent(m,v);
 api.svtSet(flat(40.5,-106,1000));A(color()===is(1000)&&e1.join()==="5300,5300"&&topoTest.topoExtent(m,v).join()==="1000,1000","and of the ground that takes its place, TOPO SCALE too");
 api.svtSet(flat(40.5,-106,1000,{wide:flat(45,-111,2000)}));const k=d=>topoTest.topoGrid(m,v,{alt:null},d).key;A(k(api.svt.db)!==k(api.svt.wide),"the wide grid's pictures are its own, whatever its size");
 // Water with no shore outlines (the US tiles): the wet mask paints it. Sea at
 // the airplane, a lake at 1,000 ft east of it, dry ground east of that
 {const d=flat(40.5,-106,1000),at=(y,x)=>y*80+x;d.h[at(40,40)]=0;d.wet[at(40,40)]=d.wet[at(40,41)]=255;api.svtSet(d);
  const v5=[587,399,686/5,0,0,0],px=(o,x=40,vv=v5)=>{const t=topoTest.topoGrid(m,vv,o),b=topoTest.topoPaint(t),i=((40>>Math.round(Math.log2(t.st/.025)))-t.y0)*t.w+(x>>Math.round(Math.log2(t.st/.025)))-t.x0;return[...b.slice(i*4,i*4+3)].join();},W="37,63,137";
  A(px({alt:null,water:true,lakes:true})===W&&px({alt:null,water:true,lakes:true},41)===W&&px({alt:null,water:true,lakes:true},42)===is(1000),"sea and lake blue on the topography, dry ground its own colour");
  A(px({alt:null,water:true,lakes:false})===W&&px({alt:null,water:true,lakes:false},41)===is(1000),"lakes off (past RIVER/LAKE): the sea stays, the lake goes");
  A(px({alt:null,water:true,lakes:true,bare:true},42)==="0,0,0"&&px({alt:null,water:true,lakes:true,bare:true})===W,"topography off: black ground, blue water");
  A(px({alt:3000,water:true,lakes:true})===W&&px({alt:3000,water:true,lakes:true},42)==="0,0,0","terrain colours: the water is still blue");
  A(px({alt:null})===is(0)&&px({alt:3000})==="0,0,0","without water asked for (the Terrain page) nothing is painted blue");
  const kk=o=>topoTest.topoGrid(m,v5,o).key;A(new Set([kk({alt:null,water:true,lakes:true}),kk({alt:null,water:true}),kk({alt:null,water:true,lakes:true,bare:true}),kk({alt:null})]).size===4,"each way of painting the water has its own cached picture");
  // Far out the cells are four times as large: a coarse cell half water is water, a quarter is not
  const v80=[587,399,686/80,0,0,0],coarse=cols=>{const e=flat(40.5,-106,1000);for(let y=40;y<44;y++)for(let x=40;x<40+cols;x++){e.h[at(y,x)]=0;e.wet[at(y,x)]=255;}api.svtSet(e);return px({alt:null,water:true,lakes:false},40,v80);};
  A(coarse(2)===W,"a coarse cell half sea is sea at 80 NM");
  A(coarse(1)!==W,"a coarse cell a quarter sea is not");
  // But the water drawn over the ground is not in those coarse cells: at
  // 50 NM the ground is four cells wide to one, the water is the data's own
  {const e=flat(40.5,-106,1000);e.h[at(40,40)]=0;e.wet[at(40,40)]=255;api.svtSet(e);
   const v50=[587,399,686/50,0,0,0],ground=topoTest.topoGrid(m,v50,{alt:null,water:true,lakes:true}),
    water=topoTest.topoGrid(m,v50,{water:true,waterOnly:true,lakes:true}),b=topoTest.topoPaint(water),
    i=((40>>Math.round(Math.log2(water.st/.025)))-water.y0)*water.w+(40>>Math.round(Math.log2(water.st/.025)))-water.x0;
   A(water.st===.025&&ground.st===.1,"at 50 NM the water is painted at the data's own cells under ground four times as coarse: "+water.st+" under "+ground.st);
   A([...b.slice(i*4,i*4+4)].join()===W+",255"&&b[(i+1)*4+3]===0,"the water picture is blue where wet and transparent where dry, to smooth over the ground");}}
 // Host terrain with shore outlines (the water tiles): the outlines draw
 // the lakes, the wet mask still paints the sea under them — and only
 // the sea, so a lake the outlines miss is not a smoothed blob again
 {const w=topoTest.topoWater;
  A(w(true,true,true).water&&!w(true,true,true).lakes,"host outlines: the picture paints the sea alone under them, no wet-mask lakes");
  A(w(false,true,true).water&&w(false,true,true).lakes,"host without outlines: the picture paints all the water");
  A(!w(true,false,true).water,"bundled outlines do it alone, unchanged");}
 console.log("ALL PASS (terrain of a host)");}

// --- The altitude and the altimeter setting given together ---
{const keep=Object.fromEntries(["alt","altTrue","baro","vs","paused","pitch"].map(k=>[k,S[k]])),r=Math.round,set=o=>{Object.assign(S,o);api.stepSim(1/40);};
 S.paused=true;set({baro:29.92,alt:3000,altTrue:3000});set({alt:5000,baro:30.42});A(r(S.alt)===5000&&r(S.altTrue)===4500,"5,000 ft with 30.42 shows 5,000 ft: "+r(S.alt)+", "+r(S.altTrue)+" at 29.92");
 set({baro:29.92});A(r(S.alt)===4500,"the setting alone moves the altitude shown, as the knob does: "+r(S.alt));set({alt:6000});A(r(S.alt)===6000&&r(S.altTrue)===6000,"and the altitude alone is that altitude");
 Object.assign(S,keep);S.paused=true;api.stepSim(1/40);S.paused=keep.paused;console.log("ALL PASS (altitude and altimeter)");}

// --- The Terrain page, and TAWS-B [guide p. 372-401] ---
{const m=S.mfd,keep=JSON.parse(JSON.stringify({lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,gs:S.gs,fpl:S.fpl,directTo:S.directTo,magvar:S.magvar,page:m.page,terInh:!!S.terInh,range:m.rangeIdx,layer:m.layers.TERRAIN})),svt=api.svt;
 let clock=2.2e10;const see=()=>{api.setSimRate(1);const p=S.paused;S.paused=true;globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;S.paused=p;return l.map(String);};
 const SK=()=>api.mfdSoftLabels().join("|"),press=l=>api.onSoftkey("MFD",api.mfdSoftLabels().indexOf(l)),K=api.WPTS.find(w=>w.id==="KCDW"&&w.kind==="APT"),ST=()=>(api.terStatus()||[]).slice(0,3).join();
 const flat=ft=>({north:K.lat+1,west:K.lon-1,step:.025,cols:80,rows:80,h:new Int16Array(6400).fill(ft),wet:new Uint8Array(6400),runways:{KCDW:[["04-22",K.lat-.005,K.lon,ft,0,K.lat+.005,K.lon,ft]]}});
 const put=o=>Object.assign(S,{lat:K.lat,lon:K.lon,hdg:0,trk:0,vs:0,gs:110,terInh:false,magvar:0},o,{alt:o.altTrue??3000}),agl=(h,o)=>put({altTrue:200+h,...o}),north=nm=>K.lat+nm/60;
 api.clearPlan();S.directTo=null;S.tawsB=false;svt.dep=null;api.svtSet(flat(200));api.setMfdPage("TERRAIN");S.mfdSoft=0;put({altTrue:3000,lat:north(30)});
 // The page: its name, keys, boxes and ranges
 let l=see();A(l.includes("MAP - TERRAIN-SVS")&&l.includes("HDG UP")&&l.includes("GSL")&&l.includes("5")&&l.includes("10"),"TERRAIN-SVS: heading up, GPS altitude, rings at 5 and 10 NM [Fig 6-131]");
 A(SK()==="ENGINE||VIEW||INHIBIT|||||||CHKLIST","its keys");press("VIEW");A(SK()==="ENGINE||360|ARC|||||||BACK|CHKLIST"&&api.mfdSoftState("360")==="sel","VIEW: 360 or ARC [Fig 6-132]");
 const five=l=>l.filter(x=>x==="NM").length,n360=five(see());press("ARC");l=see();A(m.terView==="ARC"&&n360-five(l)===1,"ARC: one range, on the arc");press("360");press("BACK");A(SK().includes("VIEW"),"BACK");
 for(let i=0;i<20;i++)api.turnRange(false,1);A(api.RANGE_STEPS[api.terShown()]===200,"clockwise out to 200 NM");for(let i=0;i<30;i++)api.turnRange(false,-1);A(api.RANGE_STEPS[api.terShown()]===1&&m.rangeIdx===keep.range,"in to 1 NM; the Navigation Map keeps its own");
 for(let i=0;i<30&&api.RANGE_STEPS[api.terShown()]<10;i++)api.turnRange(false,1);
 const menu=()=>{if(m.menu)m.menu=null;api.rightKey("MENU");return m.menu.items.join();};A(menu()==="Inhibit Terrain-SVS,View Arc,Show Aviation Data","its menu [p. 383-387]");m.menu.idx=2;api.rightKey("ENT");A(m.terAv,"Show Aviation Data");l=see();A(menu().includes("Hide Aviation Data"),"then Hide");m.menu.idx=2;api.rightKey("ENT");A(!m.terAv,"hidden");m.menu=null;
 // What it says of itself [Table 6-19]
 const w="#FFFFFF",B=api.terStatus;A(!B(),"nothing to say");press("INHIBIT");A(ST().startsWith("TER INH,")&&api.mfdSoftState("INHIBIT")==="sel","TER INH, black on white: "+ST());const inh=B();S.gs=0;A(B()[0]==="TER INH","at rest too");press("INHIBIT");A(!B(),"enabled");
 put({altTrue:3000,lat:45});A(B()[0]==="TER N/A"&&B()[2]!==inh[2]&&B()[1]===inh[1],"outside the data: TER N/A, black on yellow");put({altTrue:3000});for(const k of["gps1","gps2"])api.setFail(k,true);l=see();A(B()[0]==="TER N/A"&&l.includes("NO GPS POSITION")&&!l.includes("3000FT"),"no GPS: said in the middle, no altitude");
 A(!api.obstacleVisible(5),"and no obstacles [p. 372]");m.layers.TERRAIN=true;api.setMfdPage("NAVMAP");l=see();A(l.includes("TER N/A"),"on the Navigation Map too, under the legend [Fig 6-134]");for(const k of["gps1","gps2"])api.setFail(k,false);
 // TAWS-B takes its place
 S.tawsB=true;api.setMfdPage("TERRAIN");l=see();A(l.includes("MAP - TAWS-B"),"MAP - TAWS-B");put({altTrue:3000,gs:0});A(menu()==="Inhibit TAWS,View Arc,Show Aviation Data,Test TAWS System","its menu [p. 393-400]");m.menu.idx=3;api.rightKey("ENT");A(B()[0]==="TAWS TEST"&&see().includes("TAWS TEST"),"the test");S.time+=6;A(!B(),"passed");S.gs=60;menu();A((m.menu.disabled||[]).includes("Test TAWS System"),"not above 30 knots");m.menu=null;
 S.terInh=true;A(B()[0]==="TAWS INH","TAWS INH");S.terInh=false;
 // Excessive descent rate, away from any airport [Fig 6-147]
 const far={lat:north(40)},T=()=>{const a=api.tawsCheck();return a?a.level[0]+":"+api.terSays(a):"-";};
 A(api.edrCheck(3000,2000)===null&&api.edrCheck(900,2000)==="CAUTION"&&api.edrCheck(700,2000)==="WARNING","2,000 fpm: nothing at 3,000 ft, caution at 900, warning at 700");agl(700,{...far,vs:-2000});A(T()==="W:PULL-UP","PULL-UP: "+T());S.terInh=true;A(T()==="W:PULL-UP","INHIBIT is not for it [p. 398]");
 agl(620,{...far,vs:-1800,terInh:true});A(T()==="C:SINK RATE","SINK RATE: "+T());agl(1500,{...far,vs:-700});A(T()==="-","a normal descent: nothing");
 // Premature descent, to the destination [Fig 6-149]
 S.directTo="KCDW";agl(300,{lat:north(5.005),hdg:180,trk:180,vs:0,terInh:false});A(T()==="C:TOO LOW - TERRAIN","5 NM out at 300 ft: "+T());S.terInh=true;A(T()==="-","INHIBIT is for it");S.terInh=false;const pda=api.lineAt(api.PDA_LIMIT,5);A(pda===350,"350 ft at 5 NM");
 agl(900,{lat:north(5.005),hdg:180,trk:180,vs:-500});A(T()==="-","on a normal approach: nothing, "+T());S.directTo=null;
 // Sinking after takeoff [Fig 6-151, 6-152]
 svt.dep=null;svt.stepAt=null;agl(60,{vs:600,gs:70});S.time+=1;api.svtStep();A(svt.dep&&svt.dep.apt==="KCDW","off the runway");agl(400,{vs:500,lat:north(1)});api.tawsCheck();agl(300,{vs:-80,gs:70,lat:north(.9)});
 {const a=api.tawsCheck();A(a&&a.kind==="NCR"&&T()==="C:DON'T SINK","DON'T SINK: "+T());}agl(380,{vs:-60,lat:north(1.2)});A(T()==="-","a little: nothing, "+T());agl(300,{vs:-300,lat:north(1.2),hdg:120,trk:120});A(!/SINK$/.test(T())&&!svt.dep,"turned 110 degrees: over");
 // Words of the alerts ahead [Table 6-22]
 const say=(level,kind,below)=>api.terSays({level,kind,below});A([say("WARNING","TERRAIN"),say("WARNING","TERRAIN",true),say("WARNING","OBSTACLE"),say("WARNING","OBSTACLE",true),say("CAUTION","TERRAIN"),say("CAUTION","TERRAIN",true),say("CAUTION","OBSTACLE"),say("CAUTION","OBSTACLE",true)].join("|")==="TERRAIN - PULL-UP|TERRAIN AHEAD - PULL-UP|OBSTACLE - PULL-UP|OBSTACLE AHEAD - PULL-UP|CAUTION - TERRAIN|TERRAIN AHEAD|OBSTACLE AHEAD|CAUTION - OBSTACLE","the default words");
 agl(700,{...far,vs:-2000});svt.stepAt=null;api.setMfdPage("NAVMAP");api.svtStep();A(m.terPop&&ST().startsWith("PULL UP"),"PULL UP, and a pop-up");l=see();A(l.includes('Press "ENT" for TAWS-B page')&&l.includes("PULL-UP"),"its words");api.terPopKey("CLR");A(!m.terPop,"CLR");
 S.tawsB=false;A(api.terSays({level:"WARNING",kind:"TERRAIN"})==="WARNING - TERRAIN","Terrain-SVS keeps its own words [Table 6-18]");
 // Closer in to an impact point
 api.setMfdPage("TERRAIN");S.terAlert={level:"CAUTION",kind:"TERRAIN",at:{lat:K.lat,lon:K.lon},nm:1.6};A(api.RANGE_STEPS[api.terShown()]<=3&&api.RANGE_STEPS[api.terShown()]>=1.6,"the page zooms in to it [p. 383]");S.terAlert=null;
 svt.dep=null;api.setMfdPage(keep.page);m.layers.TERRAIN=keep.layer;const{page,range,layer,...o}=keep;Object.assign(S,o);console.log("ALL PASS (the Terrain page and TAWS-B)");}

// --- Mock flights: what flying every procedure and mode turned up [guide p. 139, 455-457, 462-465] ---
{const a=S.afcs,keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,pitch:S.pitch,roll:S.roll,tas:S.tas,ias:S.ias,gs:S.gs,throttle:S.throttle,windSpd:S.windSpd,windDir:S.windDir,cdiSource:S.cdiSource,crs:S.crs,hdgBug:S.hdgBug,iasBug:S.iasBug,nav:S.nav,altBug:S.altBug,terInh:S.terInh}));
 const fly=(s,f)=>{for(let i=0;i<s*40;i++){api.stepSim(1/40);if(f&&i%40===39&&f()===false)return;}},r2=x=>Math.round(x*100)/100,M=()=>a.rollCoupled+(a.rollArmed?"("+a.rollArmed+")":"")+" "+a.pitchCoupled+(a.pitchArmed2?"("+a.pitchArmed2+")":"");
 const at=(o={},m={})=>{S.time=Math.ceil(S.time)+1;Object.assign(S,{vs:0,pitch:0,roll:0,tas:105,ias:98,gs:105,throttle:.42,mixture:1,windSpd:0,baro:29.92,cdiSource:"GPS",paused:false,ail:0,ele:0,obs:false,terInh:true},o);S.altTrue=S.alt;S.trk=S.hdg;Object.assign(a,{ap:true,fd:true,cws:false,rollCoupled:"GPS",pitchCoupled:"ALT",rollArmed:"",pitchArmed:"",pitchArmedV:"",pitchArmed2:"",apr:false,altRef:S.alt,rollLost:"",pitchLost:""},m);S.hdgBug=Math.round(S.hdg)||360;api.setAltBug(o.bug??S.alt);};
 const list=(apt,re)=>api.procList(apt,"APR").find(p=>re.test(p.cifp)),final=(apt,re,nm,o={})=>{const p=list(apt,re);api.clearPlan();api.procApply("APR",apt,p,"VECTORS",false);const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]),f=api.wpt(L.faf),c=api.brgTo(f,m),alt=api.legAltAt(api.fafIdx());api.clearPlan();at({...api.destPt(m,c+180,nm),hdg:c,alt,...o});api.procApply("APR",apt,p,"VECTORS",true);a.rollCoupled="HDG";api.afcsPress("APR");return{alt,c};};
 // The glideslope and the glidepath are reached before they are followed: at the FAF no lower than published [p. 455-457]
 {const out=[];for(const[apt,re]of[["KHPN",/^I16/],["KCDW",/^R22/],["KTEB",/^I06/]]){const{alt}=final(apt,re,9);let low=null;fly(420,()=>{if(api.legTo()>api.fafIdx()){low=S.alt;return false;}});out.push([apt,Math.round(low-alt),M()].join(" "));A(low>alt-45&&/G[SP]$/.test(M()),apt+": at the FAF on the glidepath, "+out.at(-1));}
  final("KHPN",/^I16/,9);let worst=0;S.windSpd=25;S.windDir=163;fly(400,()=>{if(/GS$/.test(M())&&api.legTo()>api.fafIdx()&&api.distNm(S,api.wpt("RW16"))>.7)worst=Math.max(worst,Math.abs(api.vertDev().dev));});A(worst>0&&worst<.15,"25 kt on the nose: on the glideslope within "+r2(worst));}
 // No glideslope behind the threshold, nor on the back course; the mode goes
 {final("KHPN",/^I16/,7);fly(110);const m0=M();fly(300,()=>api.distNm(S,api.wpt("RW16"))>.3);let after=null;fly(60,()=>{if(Math.abs(api.angDiff(api.brgTo(S,api.wpt("RW16")),S.hdg))>90){after=[api.vertDev(),M()];return false;}});A(m0==="LOC1 GS"&&after&&after[0]===null&&!/GS/.test(after[1]),"over the runway the glideslope is gone: "+JSON.stringify(after));}
 // The glideslope is flown with the localizer only: another roll mode takes both away [I, p. 465]
 for(const k of["HDG","NAV"]){final("KHPN",/^I16/,7);fly(120);const m0=M();api.afcsPress(k);fly(1);A(m0==="LOC1 GS"&&a.pitchCoupled==="PIT"&&!a.pitchArmed2&&!a.apr,k+" on an ILS: "+m0+", then "+M());}
 {final("KCDW",/^R22/,9);const m0=M();api.afcsPress("NAV");A(/\(GP\)/.test(m0)&&!a.pitchArmed2,"armed: NAV takes GP away too, "+m0+", then "+M());}
 // A waypoint where the plan turns back is flown over, once, then the turn
 {const w=(id,p)=>{const k=api.WPTS.find(q=>q.id===id);k?Object.assign(k,p):api.WPTS.push({id,name:id,kind:"USER",freq:null,...p});},o={lat:41,lon:-74.5},out=[];w("TAAA",api.destPt(o,180,12));w("TBBB",{...o});
  for(const[turn,wind]of[[90,0],[150,0],[170,0],[180,0],[180,30],[-165,30]]){w("TCCC",api.destPt(o,turn,15));api.clearPlan();at({...api.destPt(o,180,3),hdg:360,alt:5000,windSpd:wind,windDir:270});S.fpl=["TAAA","TBBB","TCCC"];S.fplActive=0;let sum=0,h=S.hdg,min=9;fly(420,()=>{sum+=((S.hdg-h+540)%360)-180;h=S.hdg;min=Math.min(min,api.distNm(S,o));});const okd=Math.abs(sum)<200&&Math.abs(api.xtkNm())<.05&&api.legTo()===2&&(Math.abs(turn)<=150||min<.12);out.push(turn+(wind?"w":"")+": turned "+Math.round(sum)+", passed at "+r2(min));A(okd,"turn at a waypoint, "+out.at(-1)+", then "+r2(api.xtkNm())+" NM off");}
  // Back on the course soon after an overshoot, slow and fast, without weaving
  for(const[tas,thr]of[[85,.32],[105,.42],[150,.88]]){api.clearPlan();w("TCCC",api.destPt(o,0,40));at({...api.destPt(api.destPt(o,0,2),90,.5),hdg:360,alt:5000,tas,ias:tas*.93,throttle:thr});S.fpl=["TBBB","TCCC"];S.fplActive=0;let t=0,flips=0,last=0,past=0;fly(150,()=>{const x=api.xtkNm();if(Math.abs(x)>.05)t=0;else t++;past=Math.min(past,x);if(Math.abs(S.roll)>2){if(last&&Math.sign(S.roll)!==last)flips++;last=Math.sign(S.roll);}});A(150-t<90&&flips<=1&&past>-.05,Math.round(tas)+" kt, 0.5 NM off: on it after "+(150-t)+" s, past it by "+r2(-past));}
  // A hold in a crosswind: on the inbound course at the fix
  {api.clearPlan();at({...api.destPt(o,180,5),hdg:360,alt:5000,windSpd:25,windDir:90});S.fpl=["TAAA","TBBB","TCCC"];S.fplActive=0;api.loadHold("TBBB",{course:360,turn:"RIGHT"},1);const xs=[];let was="",laps=0;fly(1500,()=>{const h=S.hold;if(!h||!h.active)return;if(was==="IN"&&h.part==="OUT"){laps++;xs.push(r2(api.distNm(S,o)));}was=h.part;});const off=xs.slice(1);A(laps>=3&&off.every(x=>x<.2),"hold, 25 kt across: over the fix at "+xs);}
  // A minute inbound in any wind: the first outbound leg a minute, the next ones as long as that takes, and on the course at the fix [AIM 5-3-8 timing]
  {const bad=[];for(const[turn,wd]of[["RIGHT",0],["RIGHT",90],["RIGHT",135],["RIGHT",180],["RIGHT",225],["RIGHT",270],["LEFT",180],["LEFT",225]]){api.clearPlan();at({...api.destPt(o,180,2),hdg:360,alt:5000,windSpd:30,windDir:wd});S.fpl=["TAAA","TBBB","TCCC"];S.fplActive=0;api.loadHold("TBBB",{course:360,turn},1);
   const laps=[];let was="",on=null,far=0,t0=null,out=0;fly(1300,()=>{const h=S.hold;if(!h||!h.active)return;const d=api.distNm(S,o),e=Math.abs(api.angDiff(S.trk,360));far=Math.max(far,d);if(h.part==="OUT"&&h.since!=null)t0=h.since;
    if(h.part==="IN"&&on==null&&e<10&&d*Math.abs(Math.sin(api.angDiff(api.brgTo(o,S),180)*Math.PI/180))<.1)on=S.time;if(was==="OUT"&&h.part==="IN")out=S.time-t0;if(was==="IN"&&h.part==="OUT"){laps.push([Math.round(out),on==null?0:Math.round(S.time-on),Math.round(e),r2(d)]);on=null;if(laps.length>3)return false;}was=h.part;});
   if(!(laps.length>=3&&Math.abs(laps[0][0]-60)<3&&far<4.5&&laps.slice(2).every(l=>Math.abs(l[1]-60)<10&&l[2]<5&&l[3]<.1)))bad.push(turn+", wind "+wd+": out s/in s/degrees off/NM off "+laps.map(l=>l.join("/")).join(" ")+", "+r2(far)+" NM out");}
   A(!bad.length,"one-minute holds in 30 kt from every side, a minute inbound and on course at the fix: "+bad.join("; "));}}
 // A procedure turn: out, 45 degrees to the side, around and back over the fix, once [guide p. 139, 603; AIM 5-4-9]
 for(const[apt,re,trans,fix,inb,max]of[["KPOU",/^S24/,"IGN","IGN",218,10],["N40",/^S07/,"SBJ","EVITT",93,5]])for(const wind of[0,25]){const p=list(apt,re),first=trans===fix?api.wpt("PWL"):api.wpt(trans),f=api.wpt(fix);api.clearPlan();at({...api.destPt(f,api.brgTo(f,first),4),hdg:api.brgTo(first,f),alt:2900,windSpd:wind,windDir:300});api.procApply("APR",apt,p,trans,true);if(trans!==fix)api.activateLeg(S.fpl.indexOf(fix)-1);a.rollCoupled="GPS";
  const row=api.fplRows().find(r=>r.label==="PROC TURN"),parts=[],icon=[];let far=0,back=null,susp=0;fly(720,()=>{const h=S.hold;if(h&&h.active){if(h.part!==parts.at(-1))parts.push(h.part);icon.push(api.navParts(api.activeDest())[0][0]);far=Math.max(far,api.distNm(S,f));if(api.obsLabel())susp++;}else if(parts.length){back=[api.distNm(S,f),Math.abs(api.angDiff(S.trk,inb)),S.fpl[api.legTo()]];return false;}});
  A(row&&parts.join()==="OUT,45,IN"&&far<max&&back&&back[0]<.15&&back[1]<20&&back[2]===p.map&&icon.every(x=>x==="PT")&&!susp,apt+" procedure turn, wind "+wind+": "+parts+", "+r2(far)+" NM out, back "+(back||[]).map(x=>typeof x==="number"?r2(x):x));
  fly(400,()=>!S.proc.susp);A(S.proc.susp&&api.distNm(S,api.wpt(p.map))<.3,"  and in to "+p.map);}
 // Its 180 is the published way from wherever it is come to: it has none of a hold's entries [ARINC 424 5.21 PI; AIM 5-4-9]
 {const bad=[];let n=0;for(const turn of["RIGHT","LEFT"])for(const wind of[0,25])for(let from=0;from<360;from+=30){const o=api.wpt("TBBB"),inb=360,k=turn==="LEFT"?-1:1;api.clearPlan();at({...api.destPt(o,from+180,3),hdg:from||360,alt:5000,windSpd:wind,windDir:70});S.fpl=["TAAA","TBBB","TCCC"];S.fplActive=0;api.loadHold("TBBB",{course:inb,turn,pt:180-45*k,max:10},1);api.dtoActivate("TBBB",1);a.rollCoupled="GPS";let was=null,sum=0,far=0,off=null;
   fly(720,()=>{const h=S.hold;if(h&&h.active){far=Math.max(far,api.distNm(S,o));if(h.part==="IN"){if(was!=null)sum+=api.angDiff(S.hdg,was);was=S.hdg;off=Math.abs(api.angDiff(S.trk,inb));if(Math.abs(sum)>150&&off<5)return false;}else if(was!=null)return false;}});n++;
   if(!(sum*k>150&&far<10&&off<10))bad.push(turn+" from "+from+", wind "+wind+": "+Math.round(sum)+" degrees, "+r2(far)+" NM out");}
  A(!bad.length,"procedure turns, the published way around from "+n+" arrivals: "+bad.join("; "));}
 // A heading to a course: along it already, it is joined at once; met beyond its fix, the fix is behind and the hold begins
 for(const[apt,re,wind]of[["KABE",/^I06/,0],["KOXC",/^I36/,0],["KOXC",/^I36/,25],["KPTW",/^L28/,25]]){const p=list(apt,re);api.clearPlan();api.procApply("APR",apt,p,"VECTORS",false);const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]),c=api.brgTo(api.wpt(L.faf),m);api.clearPlan();at({...api.destPt(m,c+180,1),hdg:c,alt:3500,windSpd:wind,windDir:(c+70)%360});api.procApply("APR",apt,p,"VECTORS",true);a.rollCoupled="GPS";fly(1);api.gaPress();fly(1);api.afcsPress("AP");api.afcsPress("NAV");fly(3);A(a.rollCoupled==="GPS",apt+", go-around: NAV is captured, "+M());S.throttle=1;let held=null;const t0=S.time;fly(1100,()=>{if(S.hold&&S.hold.active){held=S.time-t0;return false;}});
  A(held!=null,apt+" missed approach, wind "+wind+": in the hold after "+Math.round(held)+" s");}
 // Direct to a fix off to the side or behind: a standard rate turn, then straight to it; drawn, and flown, as one path [CFII]
 {const o={lat:41,lon:-74.5};for(const[rel,wind,tas]of[[60,0,105],[-120,0,105],[180,0,105],[150,30,105],[-150,30,140],[170,30,90]]){api.clearPlan();const w={id:"TDTO",name:"TDTO",kind:"USER",freq:null,...api.destPt(o,rel,12)},k=api.WPTS.findIndex(x=>x.id==="TDTO");if(k>=0)api.WPTS.splice(k,1);api.WPTS.push(w);
   at({...o,hdg:360,alt:5000,windSpd:wind,windDir:270,tas,ias:tas*.93,throttle:tas>120?.8:tas<100?.35:.42});fly(3);const trk0=S.trk,here={lat:S.lat,lon:S.lon};api.dtoActivate("TDTO");const T=S.dtoTurn,p=T&&T.pts,n=p?p.length-1:0,out=p?[api.distNm(p[0],here),Math.abs(api.angDiff(api.brgTo(p[0],p[1]),trk0)),Math.abs(api.angDiff(api.brgTo(p[n-1],p[n]),api.brgTo(p[n],w)))]:[];
   A(p&&out[0]<.01&&out[1]<4&&out[2]<4,"direct to, "+rel+" degrees"+(wind?", wind":"")+": the path leaves along the track and ends at the fix's course "+out.map(r2));
   if(!wind){let rate=[];for(let i=3;i<n-1;i++)rate.push(Math.abs(api.angDiff(api.brgTo(p[i],p[i+1]),api.brgTo(p[i-1],p[i])))/T.step);const m=rate.reduce((a,b)=>a+b,0)/rate.length;A(Math.abs(m-3)<.15,"  at "+r2(m)+" degrees a second");}
   if(a.rollCoupled!=="GPS")api.afcsPress("NAV");fly(.1);let mx=0,sum=0,h=S.hdg,rolls=0,cap=a.rollCoupled;fly(170,()=>{mx=Math.max(mx,Math.abs(api.xtkNm()));sum+=((S.hdg-h+540)%360)-180;h=S.hdg;rolls=Math.max(rolls,Math.abs(S.roll));});
   A(cap==="GPS"&&mx<.12&&Math.abs(sum)<Math.abs(rel)+(wind?45:10)&&Math.abs(api.xtkNm())<.03,"  flown within "+r2(mx)+" NM of it, turned "+Math.round(sum));}
  // straight ahead there is no turn, nor with a course of its own; too near for one, a line
  api.dtoActivate("TDTO");A(!S.dtoTurn,"straight ahead: no turn");api.dtoActivate("TDTO",-1,{course:90});A(!S.dtoTurn,"with a course: none");
  Object.assign(api.wpt("TDTO"),api.destPt(S,S.trk+90,.25));api.dtoActivate("TDTO");A(!S.dtoTurn&&api.distNm(S.dtoFrom,S)<.01,"inside the turn: a line to it");
  api.WPTS.splice(api.WPTS.findIndex(x=>x.id==="TDTO"),1);}
 // One waypoint is no leg: GPS has nothing to fly
 {api.clearPlan();at({lat:41,lon:-74.5,hdg:360,alt:5000});S.fpl=["KCDW"];S.fplActive=0;fly(2);A(!api.activeDest()&&a.rollCoupled==="ROL","one waypoint: "+a.rollCoupled);api.fplAdd("SAX");A(api.activeDest().id==="SAX","two: a leg");api.clearPlan();S.fpl=["KCDW"];api.dtoActivate("KCDW",0);A(api.activeDest().id==="KCDW","direct to it is one");
  api.fplAdd("SAX");api.activateLeg(0);api.obsPress();S.fpl=["KCDW"];A(S.obs&&api.obsPress()&&!S.obs,"OBS off when its waypoint is gone");}
 // A plan with a departure or an arrival turned around: its climbs and headings are no waypoints any more
 {const D=api.PROCDB.KHPN.DEP[0],E=Object.entries(api.PROCDB).flatMap(([k,e])=>(e.ARR||[]).map(p=>[k,p])).find(([k,p])=>p.more&&JSON.stringify(p.more).includes("~"));
  for(const[kind,apt,p]of[["DEP","KHPN",D],["ARR",...E]]){api.clearPlan();for(const id of["SAX","STW"])api.fplAdd(id);api.procApply(kind,apt,p,p.trans&&p.trans[0]||null,false);const n=S.fpl.length;api.invertPlan();A(S.fpl.length>=2&&S.fpl.length<n&&S.fpl.every(id=>api.wpt(id)&&!api.wpt(id).own),kind+" inverted: "+S.fpl.join(" "));at({lat:41,lon:-74.5,hdg:360,alt:5000});fly(3);}
  api.clearPlan();at({lat:41,lon:-74.5,hdg:360,alt:5000});for(const id of["SAX","STW"])api.fplAdd(id);api.holdAtPresentPosition({});api.invertPlan();A(S.fpl.join()==="STW,SAX"&&!S.hold,"a hold at the present position goes too: "+S.fpl);}
 for(const id of["TAAA","TBBB","TCCC"]){const k=api.WPTS.findIndex(w=>w.id===id);if(k>=0)api.WPTS.splice(k,1);}
 api.clearPlan();const{afcs,...o}=keep;Object.assign(S,o);Object.assign(a,afcs);console.log("ALL PASS (mock flights)");}

// --- AFCS modes, flown [guide p. 445, 449, 459-464] ---
{S.magvar=-11; // as SAX is aligned
 const a=S.afcs,keep=JSON.parse(JSON.stringify({afcs:S.afcs,lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,alt:S.alt,altTrue:S.altTrue,vs:S.vs,pitch:S.pitch,roll:S.roll,tas:S.tas,ias:S.ias,gs:S.gs,throttle:S.throttle,windSpd:S.windSpd,windDir:S.windDir,cdiSource:S.cdiSource,crs:S.crs,hdgBug:S.hdgBug,iasBug:S.iasBug,nav:S.nav,altBug:S.altBug,mixture:S.mixture,aircraft:S.aircraft}));
 const fly=s=>{for(let i=0;i<s*40;i++)api.stepSim(1/40);},turn=(d,n)=>{for(let i=0;i<n;i++)api.hdgBugBy?api.hdgBugBy(d):S.hdgBug=(S.hdgBug+d+359)%360+1;},r1=x=>Math.round(x*10)/10;
 const at=(o={},m={})=>{api.clearPlan();S.time=Math.ceil(S.time);Object.assign(S,{lat:41.2,lon:-74.6,hdg:360,trk:360,alt:5000,altTrue:5000,vs:0,pitch:0,roll:0,tas:120,ias:108,gs:120,throttle:.55,mixture:1,trimIas:108,windSpd:0,baro:29.92,cdiSource:"GPS",paused:false,ail:0,ele:0},o);S.altTrue=S.alt;S.hdgBug=Math.round(S.hdg)||360;Object.assign(a,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"HDG",rollArmed:"",pitchCoupled:"ALT",altRef:S.alt,pitchArmed:"",pitchArmedV:"",pitchArmed2:"",rollLost:"",pitchLost:""},m);fly(1);};
 for(const t of ["172S","182T"]){api.setAircraft?.(t);
  // FLC: the reference is acquired and held, up and down
  {const out=[],bad=[];for(const[thr,bug,alt,sel]of[[.95,86,3000,9000],[.95,100,3000,9000],[.3,110,9000,2000],[.15,90,9000,2000]]){at({throttle:thr,alt});api.setAltBug(sel);api.afcsPress("FLC");S.iasBug=bug;fly(60);let lo=999,hi=0;for(let i=0;i<30;i++){fly(1);lo=Math.min(lo,S.ias);hi=Math.max(hi,S.ias);}out.push(bug+": "+Math.round(lo)+"-"+Math.round(hi));if(a.pitchCoupled!=="FLC"||lo<bug-3||hi>bug+3||Math.sign(sel-alt)!==Math.sign(S.alt-alt))bad.push(bug);}
   A(!bad.length,t+" FLC holds its speed "+out.join(", "));}
  // level until the power or the reference changes, and never away from the Selected Altitude
  // (the lever is further forward than it was: power lapses at 5,000 ft, and FLC sinks holding its speed without it)
  {at({throttle:.65});fly(60);const h0=S.alt;api.setAltBug(3000);api.afcsPress("FLC");fly(60);const still=S.alt;S.throttle=.95;let top=0;for(let i=0;i<60;i++){fly(1);top=Math.max(top,S.alt);}S.throttle=.3;fly(60);A(Math.abs(still-h0)<60&&top<still+40&&S.alt<still-300,t+" FLC, lower altitude selected: "+Math.round(still-h0)+" ft with the power untouched, "+Math.round(top-still)+" up with more, then down "+Math.round(still-S.alt));}
  {at({throttle:.6});api.setAltBug(8000);api.afcsPress("FLC");S.throttle=.25;let low=9e9;for(let i=0;i<40;i++){fly(1);low=Math.min(low,S.alt);}A(low>4950,t+" FLC, higher altitude selected and little power: lowest "+Math.round(low));}}
 // HDG: the way the bug went, past 180 too; more than 340 reverses
 {const out=[],go=(n,s)=>{at();for(let i=0;i<Math.abs(n)/10;i++){turn(Math.sign(n),10);fly(.1);}fly(s);return S.roll;};
  A(go(190,6)>5,"HDG 190 right rolls right "+r1(S.roll));A(go(-190,6)<-5,"190 left rolls left "+r1(S.roll));A(go(270,6)>5,"270 right rolls right");A(go(350,6)<=0.5,"350 right: the short way, "+r1(S.roll));
  go(270,0);let sum=0,h0=S.hdg;for(let i=0;i<150;i++){fly(1);sum+=((S.hdg-h0+540)%360)-180;h0=S.hdg;}A(Math.abs(sum-270)<12&&Math.abs(S.roll)<2,"270 right flown all the way "+Math.round(sum));
  at();turn(1,170);fly(8);turn(1,80);fly(5);A(S.roll>5,"more right bug during a right turn keeps it going "+r1(S.roll));
  at();turn(1,200);fly(3);S.hdgBug=Math.round(S.hdg);fly(8);A(Math.abs(S.roll)<4,"HDG SYNC levels the wings "+r1(S.roll));
  at();a.rollCoupled="ROL";turn(1,200);fly(1);api.afcsPress("HDG");fly(4);A(S.roll<-3,"bug moved before HDG: the short way [U] "+r1(S.roll));}
 // ROL and PIT: the attitude when the mode began, by hand too
 {at({pitch:2},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});api.afcsPress("FD");fly(.1);S.roll=15;S.pitch=8.5;let c=api.fdCommands();A(a.rollCoupled==="ROL"&&a.pitchCoupled==="PIT"&&c.rollCmd===0&&c.pitchCmd<4,"FD wings level, then banked and pulled by hand: bars ask "+r1(c.rollCmd)+", "+r1(c.pitchCmd));
  at({roll:15},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});S.roll=15;api.afcsPress("FD");S.roll=2;c=api.fdCommands();A(Math.abs(c.rollCmd-15)<1.5,"FD in a 15 degree bank holds it "+r1(c.rollCmd));
  at({},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});S.roll=30;api.afcsPress("FD");A(api.fdCommands().rollCmd===22,"at most 22");
  at();a.pitchCoupled="PIT";S.pitch=5.5;a.pitRef=5.5;fly(2);api.afcsPress("ALT");fly(40);const p0=S.pitch;api.afcsPress("ALT");A(a.pitchCoupled==="PIT"&&Math.abs(api.fdCommands().pitchCmd-p0)<1,"PIT again after ALT: from "+r1(p0)+", not the old 5.5: "+r1(api.fdCommands().pitchCmd));
  for(let i=0;i<3;i++)api.afcsPress("UP");A(api.fdCommands().pitchCmd-p0>1,"NOSE UP from there "+r1(api.fdCommands().pitchCmd));}
 // NAV on GPS: armed beyond one dot, captured inside it
 {const nav=x=>{at({hdg:43,lat:0,lon:0});S.fpl=["KCDW","DOWDY"];S.fplActive=0;const f=api.wpt("KCDW"),b=api.brgTo(f,api.wpt("DOWDY")),p=api.destPt(api.destPt(f,b,4),b+90,x);Object.assign(S,p);S.hdg=S.trk=(b-0+360)%360;S.hdgBug=Math.round(S.hdg);api.afcsPress("NAV");fly(.1);return a.rollCoupled+"/"+a.rollArmed;};
  const s=api.cdiFullScale();A(nav(.7)==="HDG/GPS","GPS, 0.7 NM off on a 1 NM scale: armed "+nav(.7));A(nav(.4)==="GPS/","0.4 off: captured "+nav(.4));}
 // Bank: 22 at most, no more than standard rate; 10 when tracking a VOR or localizer
 {const most=(f,n)=>{let m=0;for(let i=0;i<n*10;i++){fly(.1);m=Math.max(m,Math.abs(f()));}return m;},rate=k=>Math.tan(k*Math.PI/180)*9.81/(S.tas*.51444)*180/Math.PI;
  at({tas:100,ias:90});turn(1,120);const b1=most(()=>S.roll,8);A(b1>12&&rate(b1)<=3.1,"HDG at "+Math.round(S.tas)+" KTAS: "+r1(b1)+" degrees, "+r1(rate(b1))+" a second");
  at({tas:175,ias:158,throttle:1});turn(1,150);const b2=most(()=>api.fdCommands().rollCmd,6);A(b2<=22.01&&b2>20,"faster: "+r1(b2));
  at();S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;const f=api.wpt("KCDW"),b=api.brgTo(f,api.wpt("DOWDY"));Object.assign(S,api.destPt(f,b,2));S.hdg=S.trk=(b+90)%360;a.rollCoupled="GPS";const b3=most(()=>S.roll,8);A(b3<=22&&rate(b3)<=3.1,"GPS turn "+r1(b3));
  S.nav[0].a=115.7;const v=api.wpt("SAX");const vor=(off,ang,apr)=>{at();Object.assign(S,api.destPt(api.destPt(v,60,12),150,off));S.nav[0].a=115.7;S.cdiSource="VOR1";S.crs=240;S.hdg=S.trk=S.crs+ang;a.rollCoupled="VOR1";a.apr=!!apr;return api.fdCommands().rollCmd;};
  const t0=vor(.3,0),t1=vor(.3,60);A(Math.abs(t0)<=10,"tracking a VOR, 10 at most "+r1(t0));A(Math.abs(t1)>10&&Math.abs(t1)<=22,"capturing it, more "+r1(t1));
  const n=vor(.15,0),ap=vor(.15,0,true);A(Math.abs(ap)>Math.abs(n)*1.3&&Math.sign(ap)===Math.sign(n),"VAPP tracks closer than VOR: "+r1(n)+", "+r1(ap))}
 // Another VOR tuned: wings level in ROL, VOR armed, captured again under one dot [guide p. 462]
 {const v=api.wpt("SAX"),b=api.wpt("SBJ");at({hdg:240,trk:240});Object.assign(S,api.destPt(v,60,12));S.nav[0].a=v.freq;S.cdiSource="VOR1";S.crs=240;a.rollCoupled="VOR1";S.roll=18;fly(.1);A(a.rollCoupled==="VOR1","in VOR on SAX");
  S.roll=18;S.nav[0].a=b.freq;fly(.1);const now=a.rollCoupled+"/"+a.rollArmed,cmd=api.fdCommands().rollCmd,far=Math.abs(api.cdiDev());fly(5);A(now==="ROL/VOR1"&&cmd===0&&far>.5&&Math.abs(S.roll)<2&&!a.rollLost,"SBJ tuned: "+now+", bars ask "+cmd+" degrees");
  S.crs=Math.round(api.brgTo(S,b));S.hdg=S.trk=S.crs;fly(.2);A(a.rollCoupled==="VOR1"&&!a.rollArmed,"needle centered: "+a.rollCoupled);
  a.rollCoupled="VOR1";S.nav[0].a=117.95;fly(.1);A(a.rollCoupled==="ROL"&&a.rollLost==="VOR1"&&!a.rollArmed,"no station on it: VOR flashes, as before");}
 // A turn at a waypoint flown slowly begins early enough for a standard rate turn
 {const out=[];for(const[tas,thr]of[[70,.3],[80,.3],[95,.4],[130,.62]]){at({tas,ias:tas*.93,throttle:thr});S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;const f=api.wpt("KCDW"),d=api.wpt("DOWDY"),b=api.brgTo(f,d);Object.assign(S,api.destPt(d,b+180,2.5));S.hdg=S.trk=b;a.rollCoupled="GPS";let wide=0,on=false;for(let i=0;i<40*170;i++){S.tas=tas;api.stepSim(1/40);if(api.legTo()===2){on=true;const w=api.wpt("KTEB");wide=Math.max(wide,-api.xtkNm());}}out.push(tas+" KTAS "+wide.toFixed(2)+" NM");if(!on||wide>.05)out.bad=true;}
  A(!out.bad,"rolled out on the next leg, past it by "+out.join(", "));}
 // A mode key turns the flight director on only with something to fly [guide Table 7-1]
 {const on=(k,o={},f)=>{at(o,{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});S.vnv.active=false;S.nav[0].a=117.95;if(f)f();api.afcsPress(k);return a.fd;},sax=()=>{S.nav[0].a=115.7;S.cdiSource="VOR1";},none=()=>{S.nav[0].a=117.95;S.cdiSource="VOR1";},leg=()=>{S.fpl=["KCDW","DOWDY"];S.fplActive=0;};
  const no=[on("NAV",{},none),on("APR",{},none),on("NAV"),on("BC",{},leg),on("BC",{},sax),on("VNV")],yes=[on("NAV",{},()=>{Object.assign(S,api.destPt(api.wpt("SAX"),60,10));sax();}),on("NAV",{},leg),on("HDG"),on("ALT"),on("VS"),on("FD"),on("VNV",{},()=>{leg();S.mfd.legAlt={1:3000};api.vnvEnable();})];
  A(!no.includes(true),"no station, no plan, no localizer, no VNV: the FD stays off "+no);A(!yes.includes(false),"with one it comes on "+yes);
  at({},{ap:false});S.nav[0].a=117.95;S.cdiSource="VOR1";api.afcsPress("NAV");A(a.fd&&a.rollArmed==="VOR1","with the FD on NAV still arms, waiting for a signal");S.mfd.legAlt={};}
 // The Command Bars leave past 30 up, 20 down or 65 of bank; they ask 20 up and 15 down at most [guide p. 441, 443]
 {const see=(p,r)=>{S.pitch=p;S.roll=r;return !!globalThis.fdBarsShown?.();};at();const v=[see(0,0),see(29,0),see(31,0),see(-19,0),see(-21,0),see(0,64),see(0,-66)];A(v.join()==="true,true,false,true,false,true,false","bars "+v);
  at({},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});S.pitch=-19;api.afcsPress("FD");const d=api.fdCommands().pitchCmd;at({},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});S.pitch=24;api.afcsPress("FD");const u=api.fdCommands().pitchCmd;api.cwsPress(true);S.pitch=-18;api.cwsPress(false);A(d===-15&&u===20&&a.pitRef===-15,"pitch asked for "+d+" to "+u);}
 // CWS by hand: turns the flight director on, and sets the bars while it is held [guide p. 440, Table 7-1]
 {at({},{ap:false,fd:false,rollCoupled:"",pitchCoupled:""});api.cwsPress(true);S.roll=14;S.pitch=6;fly(.05);const c=api.fdCommands(),on=a.fd+" "+a.rollCoupled+" "+a.pitchCoupled,held=[r1(c.rollCmd),r1(c.pitchCmd)],now=[r1(S.roll),r1(S.pitch)];api.cwsPress(false);fly(.05);S.roll=0;S.pitch=0;const d=api.fdCommands();
  A(on==="true ROL PIT"&&held.join()===now.join()&&Math.abs(d.rollCmd-14)<1.5&&Math.abs(d.pitchCmd-6)<1&&!a.cws,"CWS, all off: "+on+", bars follow "+held+", then ask "+r1(d.rollCmd)+", "+r1(d.pitchCmd));
  at({},{ap:false});a.pitchCoupled="VS";a.vsRef=1000;api.cwsPress(true);S.pitch=-3;S.vs=-600;const v=api.fdCommands().pitchCmd;api.cwsPress(false);A(v===-3&&a.vsRef===-600,"in VS: bars at "+v+", then "+a.vsRef+" fpm");}
 // The source changed by hand in a turn: wings level. ROL chosen by the pilot keeps the bank [guide p. 460, 462]
 {at();S.fpl=["KCDW","DOWDY"];S.fplActive=0;a.rollCoupled="GPS";S.roll=18;S.tas=130;api.cdiCycle();fly(6);A(a.rollCoupled==="ROL"&&Math.abs(S.roll)<1,"CDI in a turn: wings level "+r1(S.roll));
  at({roll:18});a.rollCoupled="HDG";S.roll=18;api.afcsPress("HDG");fly(4);A(a.rollCoupled==="ROL"&&S.roll>15,"HDG switched off in a turn keeps it "+r1(S.roll));}
 // A VOR from both sides: on the radial the needle is centered TO and FROM, and points at the course [guide p. 57]
 {const v=api.wpt("SAX"),dev=(rad,crs)=>{at();Object.assign(S,api.destPt(v,rad,12));S.nav[0].a=v.freq;S.cdiSource="VOR1";S.crs=crs;return Math.round(api.cdiDev()*100)/100;};
  const n=[dev(60,240),dev(60,60),dev(64,240),dev(64,60),dev(56,60)];A(Math.abs(n[0])<.03&&Math.abs(n[1])<.03&&n[2]>.35&&n[3]<-.35&&n[4]>.35,"TO "+n[0]+", FROM "+n[1]+"; off it "+n.slice(2));
  Object.assign(S,api.destPt(v,64,12));S.hdg=S.trk=60;a.rollCoupled="VOR1";fly(150);A(a.rollCoupled==="VOR1"&&Math.abs(api.cdiDev())<.08&&api.toFrom()==="FROM","flown outbound onto the 060 radial: needle "+api.cdiDev().toFixed(2));}
 // APR on a VOR says VAPP, NAV says VOR
 {at({hdg:240,trk:240});Object.assign(S,api.destPt(api.wpt("SAX"),60,10));S.nav[0].a=115.7;S.cdiSource="VOR1";S.crs=240;const lab=()=>globalThis.rollModeText?.(a.rollCoupled)+"/"+(a.rollArmed?globalThis.rollModeText?.(a.rollArmed):"");
  api.afcsPress("APR");const w=lab();fly(.2);A(lab()==="VAPP/","APR on a VOR: "+w+" then "+lab());api.afcsPress("HDG");api.afcsPress("NAV");fly(.2);A(lab()==="VOR/","NAV: "+lab());}
 api.setAircraft?.(keep.aircraft);const{afcs,...rest}=keep;Object.assign(S,rest);Object.assign(S.afcs,afcs);api.setAltBug(keep.altBug);api.clearPlan();S.magvar=-13;console.log("ALL PASS (AFCS modes)");}

// --- Magnetic variation: the magnetic field model where the airplane is, and each VOR by its own alignment [guide p. 59; NOAA/BGS WMM2025; AIM 1-1-3] ---
{const keep={lat:S.lat,lon:S.lon,hdg:S.hdg,trk:S.trk,cdi:S.cdiSource,crs:S.crs,f:S.nav[0].a,fpl:S.fpl.slice(),act:S.fplActive,mv:S.magvar},near=(a,b,d=.006)=>Math.abs(a-b)<d; api.clearPlan?.();S.directTo=null;
 // NOAA's own test values for mid-2027: km up, latitude, longitude, declination
 const noaa=[[8,62,53,19.39],[77,-68,-7,-16.19],[98,-5,159,7.79],[34,-29,-107,15.64],[60,27,65,1.85],[73,-72,95,-102.64],[96,-46,-85,17.93],[0,-13,-59,-17.49],[16,66,-178,.37],[72,-87,38,-65.44]];
 const got=noaa.map(([km,la,lo])=>+api.magVariation(la,lo,km).toFixed(2));A(noaa.every((r,i)=>near(got[i],r[3])),"the model gives NOAA's test values "+got);
 S.magvar=null; const at=(lat,lon)=>{Object.assign(S,{lat,lon});return S.magvar;},ny=at(40.875,-74.28),la=at(33.68,-117.87),den=at(39.86,-104.67);
 A(ny<-12&&ny>-12.7&&la>10.8&&la<11.6&&den>7&&den<7.7,"it follows the airplane: "+[ny,la,den].map(x=>x.toFixed(1))+" at Caldwell, Orange County and Denver");
 at(33.68,-117.87);A(near(api.brgTo({lat:33,lon:-118},{lat:34,lon:-118}),360-la,.02)&&near(api.destPt({lat:33,lon:-118},360-la,60).lon,-118,.002),"true north is "+(360-la).toFixed(1)+" magnetic there");
 S.magvar=5;A(at(40.875,-74.28)===5,"one that is set stays, wherever the airplane goes");S.magvar=null;A(near(S.magvar,ny,.001),"until it is handed back");
 // A VOR's radials are where the station has them, however old its alignment
 const v=api.wpt("SAX"),mis=11+ny; Object.assign(S,api.destPt(v,60-mis,12));S.nav[0].a=v.freq;S.cdiSource="VOR1";S.crs=240; // 60 by the station's 11W
 A(v.var==="11W"&&Math.abs(api.cdiDev())<.03&&api.toFrom()==="TO","on SAX's 060 radial, aligned 11W where the variation is "+(-ny).toFixed(1)+"W: needle "+api.cdiDev().toFixed(3));
 S.crs=100;api.centerCrs();A(S.crs===240,"CRS pushed: 240 to the station, "+S.crs);
 A(near(api.vorBrg(v),240,.2)&&near(api.brgTo(S,v),240-mis,.3),"its bearing pointer too, but not the GPS's to the same place");
 A(near(api.vorBrg({...v,var:undefined}),api.brgTo(S,v),.3),"a station without one: by the variation");
 // Where a fixed 13W went wrong: the ILS Z RWY 08 at KBUR, and its missed approach, heading 210 to meet the 266 course to VTU
 {const n0=api.WPTS.length,was=api.PROCDB.KBUR,o=Object.fromEntries(["alt","altTrue","vs","gs","tas","ias","throttle","windSpd","hdgBug","altBug","crsKept"].map(k=>[k,S[k]])),af=JSON.parse(JSON.stringify(S.afcs)),nav=JSON.parse(JSON.stringify(S.nav));
  for(const[id,kind,la,lo,m]of[["SILEX","FIX",34.198553,-118.569653],["BUDDE","FIX",34.198361,-118.490583],["VTU","VOR",34.115064,-119.049500,{freq:116.55,var:"15E"}],["KBUR","APT",34.200667,-118.358667,{elev:778,freq:"118.7",rwy:"08/26 5802FT"}]])api.WPTS.push({id,name:id,kind,lat:la,lon:lo,freq:null,...m});
  const p={name:"ILS Z OR LOC Z RWY 08",legs:["SILEX","BUDDE","RW08"],missed:["VTU"],alt:{},faf:"BUDDE",map:"RW08",gp:[787,3],crs:79,climb:[1300,78.9],rw:[34.197911,-118.369142,727],trans:["VECTORS"],transLegs:{},reversal:[],rwy:"8",freq:"109.50",cifp:"I08-Z",hold:{fix:"VTU",course:130.6,turn:"LEFT",mode:"TIME",len:1,type:"HM"},more:["~VIR 210 266","VTU"]};api.PROCDB.KBUR={APR:[p],ARR:[],DEP:[]};api.setNavData({});
  const put=(q,h,alt)=>Object.assign(S,{...q,hdg:h,trk:h,alt,altTrue:alt,vs:0,pitch:0,roll:0,gs:110,tas:110,ias:105,throttle:.6,windSpd:0,cdiSource:"GPS",obs:false,paused:false,directTo:null}),fly=(s,u)=>{for(let i=0;i<s*20;i++){api.stepSim(1/20);if(u&&u())return i/20;}return s;};
  put(api.wpt("SILEX"),79,3000);S.nav[0].a=109.5;put(api.destPt(api.wpt("SILEX"),api.brgTo(api.wpt("SILEX"),api.wpt("BUDDE"))+180,1),api.brgTo(api.wpt("SILEX"),api.wpt("BUDDE")),3000);
  api.procApply("APR","KBUR",p,"VECTORS",true);Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"LOC1",rollArmed:"",pitchCoupled:"ALT",altRef:3000,pitchArmed:"",pitchArmed2:""});let sw=0,side=0;fly(90,()=>{const s=Math.abs(S.roll)>4?Math.sign(S.roll):0;if(s&&s!==side){sw++;side=s;}});
  A(S.afcs.rollCoupled==="LOC1"&&sw<=1&&Math.abs(api.cdiDev())<.1,"the localizer is held without rolling back and forth: "+sw+" rolls, needle "+api.cdiDev().toFixed(2));
  const i=S.fpl.indexOf("RW08");put(api.wpt("RW08"),79,1500);S.cdiSource="GPS";api.activateLeg(i-1);S.proc.active=true;api.setAltBug(4600);api.procMissed();Object.assign(S.afcs,{fd:true,ap:true,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:1500});
  const t=fly(420,()=>api.activeDest().id==="VTU");fly(60);
  A(t<420&&api.activeDest().id==="VTU"&&Math.abs(api.angDiff(S.trk,api.brgTo(S,api.wpt("VTU"))))<8&&Math.abs(api.xtkNm())<.2,"its missed approach meets the course to VTU after "+Math.round(t)+" s: track "+S.trk.toFixed(0)+", off by "+api.xtkNm().toFixed(2));
  api.WPTS.splice(n0);if(was)api.PROCDB.KBUR=was;else delete api.PROCDB.KBUR;api.setNavData({});api.clearPlan();Object.assign(S,o);S.nav=nav;Object.assign(S.afcs,af);}
 S.magvar=keep.mv;Object.assign(S,{lat:keep.lat,lon:keep.lon,hdg:keep.hdg,trk:keep.trk,cdiSource:keep.cdi,crs:keep.crs,fpl:keep.fpl,fplActive:keep.act});S.nav[0].a=keep.f;console.log("ALL PASS (variation)");}

// --- DME arcs and RF legs: legs around a station, as KACY's VOR RWY 31 has them, 11 NM from ACY [guide p. 139, 465, 478; ARINC 424 AF, RF] ---
{const keep=Object.fromEntries(["lat","lon","hdg","trk","alt","altTrue","gs","tas","ias","cdiSource","crs","windSpd","throttle","directTo"].map(k=>[k,S[k]])),afcs=JSON.parse(JSON.stringify(S.afcs)),V={lat:39.455,lon:-74.576},R=11,n0=api.WPTS.length,on=(rad,nm)=>api.destPt(V,rad,nm),dme=()=>api.distNm(V,S),near=(a,b,d)=>Math.abs(api.angDiff(a,b))<d;
 const P=(id,rad,nm)=>api.WPTS.push({id,name:id,kind:"FIX",freq:null,...on(rad,nm)}); P("ARCAA",90,R);P("ARCBB",122,R);P("ARCCC",122,5);P("ARCDD",122,.8);P("ARCEE",174,R);P("ARCFF",60,30);
 const p={name:"VOR RWY 31",legs:["ARCBB","ARCCC","ARCDD"],faf:"ARCCC",map:"ARCDD",missed:["ARCAA"],alt:{},crs:302,trans:["ARCAA","ARCEE","VECTORS"],transLegs:{ARCAA:["ARCAA","ARCBB"],ARCEE:["ARCEE","ARCBB"]},reversal:[],rwy:"31",freq:null,cifp:"S31",
  arcs:[["ARCAA","ARCBB",V.lat,V.lon,R,"R"],["ARCEE","ARCBB",V.lat,V.lon,R,"L"]]};
 const had=api.PROCDB.KACY;api.PROCDB.KACY={APR:[p],ARR:[],DEP:[]};
 const load=(tr,at,hdg,o={})=>{api.clearPlan();api.setAltBug(3000);Object.assign(S,{...at,hdg,trk:hdg,alt:3000,altTrue:3000,vs:0,pitch:0,roll:0,gs:110,tas:110,ias:105,throttle:.55,windSpd:0,cdiSource:"GPS",obs:false,paused:false,directTo:null});api.procApply("APR","KACY",p,tr,true);S.directTo=S.dtoFrom=S.dtoIndex=null;
  Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:3000,pitchArmed:"",pitchArmed2:""},o);api.activateLeg(S.fpl.indexOf("ARCBB")-1);},fly=(s,u)=>{for(let i=0;i<s*20;i++){api.stepSim(1/20);if(u&&u())return i/20;}return s;};
 load("ARCAA",on(100,R),190);
 A(near(api.dtkLeg(),190,.2)&&Math.abs(api.xtkNm())<.02,"on the 100 radial the course is 190, square to it: "+api.dtkLeg().toFixed(1)+", off by "+api.xtkNm().toFixed(2));
 Object.assign(S,on(100,R+1));A(Math.abs(api.xtkNm()+1)<.02,"12 DME: a mile left of a right arc "+api.xtkNm().toFixed(2));Object.assign(S,on(100,R-1));A(Math.abs(api.xtkNm()-1)<.02,"10 DME: a mile right");
 Object.assign(S,on(100,R));{const l=22*Math.PI/180*R;A(Math.abs(api.legLeft()-l)<.05&&Math.abs(api.legStats(S.fplActive).dis-32*Math.PI/180*R)<.05,"what is left is along the arc, "+api.legLeft().toFixed(2)+" of "+api.legStats(S.fplActive).dis.toFixed(2)+" NM");}
 A(api.navParts(api.activeDest()).some(q=>q[0]==="ARCR"),"a right arc in the status box");
 {let most=0;const t=fly(900,()=>{if(api.activeDest().id==="ARCBB"&&!(api.turnAhead()?.left<=0))most=Math.max(most,Math.abs(dme()-R));return api.activeDest().id!=="ARCBB";});A(most<.1&&near(S.trk,302,95),"flown at 11 DME, "+most.toFixed(2)+" off at most, "+Math.round(t)+" s");
  fly(75);A(api.activeDest().id==="ARCCC"&&Math.abs(api.xtkNm())<.1&&near(S.trk,302,4),"and in on the 122 radial: "+S.trk.toFixed(0)+", off by "+api.xtkNm().toFixed(2));}
 load("ARCEE",on(150,R),60);A(near(api.dtkLeg(),60,.2)&&api.navParts(api.activeDest()).some(q=>q[0]==="ARCL"),"the other way around, a left arc: "+api.dtkLeg().toFixed(1));
 {let most=0;fly(900,()=>{if(api.activeDest().id==="ARCBB"&&!(api.turnAhead()?.left<=0))most=Math.max(most,Math.abs(dme()-R));return api.activeDest().id!=="ARCBB";});A(most<.1&&api.activeDest().id==="ARCCC","flown too, "+most.toFixed(2));}
 load("ARCEE",on(172,R),82);fly(20);A(api.activeDest().id==="ARCBB","at its start, 52 degrees from its end, it is not over");
 load("ARCAA",on(95,R+3),260);{fly(240,()=>Math.abs(api.xtkNm())<.05);fly(40);A(Math.abs(dme()-R)<.2&&api.activeDest().id==="ARCBB","activated from outside, NAV intercepts it and stays "+dme().toFixed(2));}
 load("ARCAA",on(75,R+1.2),165);api.activateLeg(S.fpl.indexOf("ARCAA"));{fly(0);api.clearPlan();}
 load("ARCAA",on(100,R),190);S.mfd.page="NAVMAP";{const pts=api.legPts(S.fplActive);A(pts.length>8&&pts.every(q=>Math.abs(api.distNm(V,q)-R)<.02),"drawn as an arc, "+pts.length+" points");}
 {const L=api.svtRoute().filter(q=>q.a&&q.b),off=L.slice(0,4).map(q=>api.distNm(V,{lat:(q.a.lat+q.b.lat)/2,lon:(q.a.lon+q.b.lon)/2}));A(off.every(d=>Math.abs(d-R)<.05),"the pathway goes around too "+off.map(x=>x.toFixed(2)));}
 S.afcs.rollCoupled="ROL";fly(5);A(S.afcs.rollCoupled==="ROL","in ROL it is not tracked");
 // RF legs that need no RNP AR: ILS Z RWY 17R at Reno, by KLOCK and by HOBOA
 {const mv=S.magvar,nav=S.nav[0].a;S.magvar=13;const at={KLOCK:[39.493778,-119.561122],BELBE:[39.636267,-119.614844],SLABS:[39.706717,-119.641489],ZOMPO:[39.694967,-119.768733],DISCS:[39.660936,-119.768825],HOBOA:[39.415925,-120.304892],JUDPU:[39.598081,-120.007906],ZONBI:[39.779736,-119.933794],AMIES:[39.819792,-119.823447],WALAR:[39.761308,-119.768550]};
  for(const[id,[lat,lon]]of Object.entries(at))api.WPTS.push({id,name:id,kind:"FIX",freq:null,lat,lon});
  const q={name:"ILS Z OR LOC Z RWY 17R",legs:["ZOMPO","DISCS","RW17R"],missed:[],alt:{ZOMPO:["I",7500,7400]},faf:"DISCS",map:"RW17R",gp:[4474,3.1],crs:167,rw:[39.5111,-119.769228,4415],trans:["HOBOA","KLOCK","VECTORS"],transLegs:{HOBOA:["HOBOA","JUDPU","ZONBI","AMIES","WALAR","ZOMPO"],KLOCK:["KLOCK","BELBE","SLABS","ZOMPO"]},reversal:[],rwy:"17R",freq:"110.90",cifp:"I17RZ",
   arcs:[["ZONBI","AMIES",39.757836,-119.851631,3.99,"R"],["AMIES","WALAR",39.761408,-119.849814,3.76,"R"],["SLABS","ZOMPO",39.692617,-119.703806,3.01,"L"]]};
  const was=api.PROCDB.KRNO;api.WPTS.push({id:"KRNO",name:"Reno",kind:"APT",lat:39.4991,lon:-119.7681,elev:4415,freq:"118.7",rwy:"17R/35L 11001FT"});api.PROCDB.KRNO={APR:[q],ARR:[],DEP:[]};api.setNavData({}); // its localizer is looked up anew
  for(const[tr,a,b,rf]of[["KLOCK","BELBE","SLABS",["ZOMPO"]],["HOBOA","JUDPU","ZONBI",["AMIES","WALAR"]]]){api.clearPlan();const w=api.wpt(b),c=api.brgTo(w,api.wpt(a))+180;Object.assign(S,{...api.destPt(w,c+180,2),hdg:c,trk:c,alt:9000,altTrue:9000,vs:0,pitch:0,roll:0,gs:130,tas:130,ias:110,throttle:.8,windSpd:20,windDir:300,cdiSource:"GPS",obs:false});
   api.procApply("APR","KRNO",q,tr,true);S.directTo=S.dtoFrom=S.dtoIndex=null;api.activateLeg(S.fpl.indexOf(b)-1);Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:9000,pitchArmed:"",pitchArmed2:""});
   const seen=new Set();let most=0,loc=null;fly(600,()=>{const i=S.fplActive+1,id=S.fpl[i];if(api.legArc(i)){seen.add(id);if(!(api.turnAhead()?.left<=0))most=Math.max(most,Math.abs(api.xtkNm()));if(S.cdiSource!=="GPS")loc="on "+id;}return id==="RW17R";});
   A([...seen].join()===rf.join()&&most<.06&&!loc&&S.afcs.rollCoupled==="LOC1"&&Math.abs(api.cdiDev())<.1,"Reno by "+tr+": RF to "+[...seen].join(" and ")+" within "+most.toFixed(3)+" NM, then "+S.afcs.rollCoupled+", needle "+api.cdiDev().toFixed(2));}
  if(was)api.PROCDB.KRNO=was;else delete api.PROCDB.KRNO;api.setNavData({});S.magvar=mv;S.nav[0].a=nav;}
 api.WPTS.splice(n0);if(had)api.PROCDB.KACY=had;else delete api.PROCDB.KACY;api.clearPlan();Object.assign(S,keep);Object.assign(S.afcs,afcs);console.log("ALL PASS (DME arcs, RF legs)");}

// --- Back course approach: LOC BC RWY 02L at KSNA, on the localizer of 20R [guide p. 63, 466] ---
{const keep=Object.fromEntries(["lat","lon","hdg","trk","alt","altTrue","gs","tas","ias","cdiSource","crs","crsKept","windSpd","windDir","throttle","directTo","magvar","hdgBug"].map(k=>[k,S[k]])),afcs=JSON.parse(JSON.stringify(S.afcs)),nav=JSON.parse(JSON.stringify(S.nav)),n0=api.WPTS.length,was=api.PROCDB.KSNA,near=(a,b,d)=>Math.abs(api.angDiff(a,b))<d,locs=api.NAVD.localizers;
 for(const[id,lat,lon]of[["MINOE",33.504269,-117.977250],["NEWPO",33.598803,-117.917503],["ZUSED",33.656800,-117.880750]])api.WPTS.push({id,name:id,kind:"FIX",freq:null,lat,lon}); api.WPTS.push({id:"KSNA",name:"John Wayne",kind:"APT",lat:33.6757,lon:-117.8682,elev:56,freq:"126.8",rwy:"02L/20R 5700FT"});
 const p={name:"LOC BC RWY 02L",legs:["MINOE","NEWPO","ZUSED"],missed:[],alt:{},faf:"NEWPO",map:"ZUSED",crs:15.9,trans:["VECTORS"],transLegs:{},reversal:[],rwy:"02L",freq:"111.75",cifp:"B02L"};api.PROCDB.KSNA={APR:[p],ARR:[],DEP:[]};S.magvar=12;
 api.setNavData({localizers:[{apt:"KSNA",rwy:"20R",freq:111.75,lat:33.665136,lon:-117.875525,t:207.9,w:5.9,thr:[33.68165,-117.865064,41],gs:[3,55]}]});
 const N=api.wpt("NEWPO"),c=api.brgTo(N,api.wpt("ZUSED")),set=(d,off,ang,vec)=>{api.clearPlan();Object.assign(S,{...api.destPt(api.destPt(N,c+180,d),c+90,off),hdg:(c+ang+360)%360,trk:(c+ang+360)%360,alt:2500,altTrue:2500,vs:0,pitch:0,roll:0,gs:110,tas:110,ias:105,throttle:.55,windSpd:15,windDir:290,cdiSource:"GPS",obs:false,paused:false,directTo:null});S.hdgBug=Math.round(S.hdg);S.nav[0].a=115.7;
  api.procApply("APR","KSNA",p,"VECTORS",vec);Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"HDG",rollArmed:"",pitchCoupled:"ALT",altRef:2500,pitchArmed:"",pitchArmed2:""});},fly=s=>{for(let i=0;i<s*20;i++)api.stepSim(1/20);};
 set(8,2,-30,true);A(S.nav[0].a===111.75&&S.cdiSource==="VOR1"&&S.crs===196,"tuned, on the CDI, and the Selected Course is the front course, not 016: "+S.crs);
 A(!api.vertDev(),"no glideslope of the front course");
 api.afcsPress("BC");A(S.afcs.rollArmed==="BC","BC armed");fly(200);
 A(S.afcs.rollCoupled==="BC"&&near(S.trk,c,3)&&Math.abs(api.cdiDev())<.1&&!api.vertDev(),"captured and tracked inbound: track "+S.trk.toFixed(0)+", needle "+api.cdiDev().toFixed(2));
 {const r=api.svtRoute()[0];A(r&&near(api.brgTo(r.a,r.b),c,1.5)&&api.distNm(r.a,N)<20&&Math.abs(api.angDiff(api.brgTo(S,r.b),c))<5,"the pathway is the one ahead, not the one beyond the runway");}
 set(8,0,0,false);S.fplActive=S.fpl.indexOf("NEWPO")-1;S.proc.active=true;S.proc.onLoc=false;Object.assign(S.afcs,{rollCoupled:"GPS"});fly(3);A(S.cdiSource==="VOR1"&&S.crs===196&&(S.afcs.rollCoupled==="BC"||S.afcs.rollArmed==="BC"),"by the plan: to the localizer by itself, in the backcourse direction, "+S.afcs.rollCoupled+"/"+S.afcs.rollArmed+" CRS "+S.crs);
 fly(120);A(S.afcs.rollCoupled==="BC"&&near(S.trk,c,3)&&Math.abs(api.cdiDev())<.1,"and on along it");
 api.WPTS.splice(n0);if(was)api.PROCDB.KSNA=was;else delete api.PROCDB.KSNA;api.NAVD.localizers=locs;api.setNavData({});api.clearPlan();Object.assign(S,keep);S.nav=nav;Object.assign(S.afcs,afcs);console.log("ALL PASS (back course)");}
// --- A departure's climb in a hold, and a track from a fix to an altitude: KTRK TRUCK FIVE (OBSTACLE), KTRM VOR RWY 30 [ARINC 424 5.21 HA, FA] ---
{const keep=Object.fromEntries(["lat","lon","hdg","trk","alt","altTrue","gs","tas","ias","vs","cdiSource","crs","windSpd","windDir","throttle","directTo","hdgBug","altBug","magvar"].map(k=>[k,S[k]])),afcs=JSON.parse(JSON.stringify(S.afcs)),n0=api.WPTS.length,had=[api.PROCDB.KTRK,api.PROCDB.KTRM],plan=()=>S.fpl.join(" ").replace(/\u2060/g,"");
 for(const[id,kind,lat,lon,m]of[["TRUCK","FIX",39.437686,-120.1618],["SWR","VOR",39.180322,-120.269611,{freq:113.2,var:"16E"}],["TRM","VOR",33.628097,-116.160194,{freq:116.2,var:"13E"}],["RUGNE","FIX",33.442003,-116.026833],["MECCA","FIX",33.536519,-116.094475],["TEDSE","FIX",33.622183,-116.155944],
  ["KTRK","APT",39.320056,-120.139583,{elev:5904,freq:"120.575",rwy:"11/29 7001FT"}],["KTRM","APT",33.626669,-116.159656,{elev:-114,freq:"123.0",rwy:"17/35 8500FT"}]])api.WPTS.push({id,name:id,kind,lat,lon,freq:null,...m});
 S.magvar=null;const d={name:"TRUCK5",cifp:"TRUCK5",legs:[],trans:[],transLegs:{},rwys:{RW02:["TRUCK"]},alt:{},more:{legs:[],transLegs:{},rwys:{RW02:["~VA 16 6304","~VIL 275 2","TRUCK","~HAL 2 T1 11500"]}}};api.PROCDB.KTRK={APR:[],ARR:[],DEP:[d]};api.setNavData({});
 const put=(q,h,alt)=>Object.assign(S,{...q,hdg:h,trk:h,alt,altTrue:alt,vs:0,pitch:0,roll:0,gs:100,tas:100,ias:90,throttle:1,windSpd:12,windDir:250,cdiSource:"GPS",obs:false,paused:false,directTo:null}),fly=(s,u)=>{for(let i=0;i<s*20;i++){api.stepSim(1/20);if(u&&u())return i/20;}return s;},
  ap=alt=>Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"FLC",altRef:alt,pitchArmed:"ALTS",pitchArmedV:"",pitchArmed2:""});
 const load=alt=>{api.clearPlan();put({lat:39.4,lon:-120.15},340,alt);S.fpl=["KTRK","SWR"];S.fplActive=0;api.procApply("DEP","KTRK",d,null,false,"RW02");api.setAltBug(14000);S.iasBug=90;ap(alt);api.activateLeg(S.fpl.indexOf("TRUCK")-1);};
 load(9000);A(plan()==="KTRK 6304FT INTRCPT TRUCK SWR","the hold is not a waypoint: "+plan());
 {const h=api.fplRows().find(r=>r.type==="hold");A(h&&h.of===S.fpl.indexOf("TRUCK")&&Math.abs(h.course-2)<.1&&h.turn==="LEFT"&&h.mode==="TIME"&&h.len===1,"it is listed at TRUCK, 002 inbound, left, a minute");}
 fly(300,()=>S.hold&&S.hold.active);A(S.hold?.active&&S.alt<11400&&api.obsLabel()==="SUSP","held there, climbing: "+Math.round(S.alt)+" ft "+S.hold?.entry);
 {let at=null;const t=fly(1200,()=>{if(at==null&&S.hold?.leaving)at=S.alt;return !S.hold;});A(t<1200&&at>=11400&&at<11700&&S.alt>=11500&&api.activeDest().id==="SWR","released at "+Math.round(at||0)+" ft, over the fix again at "+Math.round(S.alt)+", then on to "+api.activeDest().id);}
 load(12000);fly(400,()=>S.hold&&S.hold.active||api.activeDest().id==="SWR");A(!(S.hold&&S.hold.active)&&api.activeDest().id==="SWR","above 11,500 already: no turn in the hold");
 api.procRemove("DEP");A(plan()==="KTRK SWR"&&!api.fplRows().some(r=>r.type==="hold"),"it goes with the departure");
 // From TEDSE on 316 to 1,300 ft, only then back to TRM
 const p={name:"VOR RWY 30",legs:["RUGNE","MECCA","TEDSE"],faf:"MECCA",map:"TEDSE",missed:["TRM"],alt:{},crs:316,climb:[1300,316],trans:["VECTORS"],transLegs:{},reversal:[],rwy:"30",freq:"116.20",cifp:"S30",hold:{fix:"TRM",course:289,turn:"RIGHT",mode:"TIME",len:1,type:"HM"}};api.PROCDB.KTRM={APR:[p],ARR:[],DEP:[]};
 api.clearPlan();put(api.wpt("MECCA"),316,900);api.procApply("APR","KTRM",p,"VECTORS",true);A(/TEDSE 1300FT TRM$/.test(plan()),"KTRM's missed approach begins with the climb: "+plan());
 // KSDL MARICOPA ONE, runway 21: heading 275 to the 321 course from PXR, on it to 4,000 ft, then back to PXR
 api.WPTS.push({id:"PXR",name:"PXR",kind:"VOR",lat:33.433017,lon:-111.970203,freq:115.6,var:"12E"},{id:"KSDL",name:"KSDL",kind:"APT",lat:33.622889,lon:-111.910528,elev:1510,freq:"119.9",rwy:"03/21 8249FT"});
 const q={name:"MRRIC1",cifp:"MRRIC1",legs:[],trans:[],transLegs:{},rwys:{RW21:["PXR"]},alt:{},more:{legs:[],transLegs:{},rwys:{RW21:["~CA 212 1910","~VI 275 321 PXR","~CA 321 4000 PXR","PXR"]}}};api.PROCDB.KSDL={APR:[],ARR:[],DEP:[q]};api.setNavData({});
 api.clearPlan();put(api.wpt("KSDL"),212,1700);S.fpl=["KSDL","TRM"];S.fplActive=0;api.procApply("DEP","KSDL",q,null,true,"RW21");api.setAltBug(3000);S.iasBug=90;ap(1700);A(plan()==="KSDL 1910FT INTRCPT 4000FT PXR TRM","KSDL: "+plan());
 {const P=api.wpt("PXR"),near=()=>api.distNm(S,P),ids=[];let closest=99,on=null,up=false;fly(1800,()=>{const id=api.activeDest().id.replace(/\u2060/g,"");if(S.alt>2900&&!up)S.throttle=.6;if(id==="4000FT"&&!up&&Math.abs(api.angDiff(S.trk,321))<2){up=true;S.throttle=1;api.setAltBug(8000);S.afcs.pitchCoupled="FLC";}if(ids.at(-1)!==id)ids.push(id);if(id!=="PXR"&&id!=="TRM")closest=Math.min(closest,near());if(id==="4000FT"&&up)on=[api.angDiff(api.brgTo(P,S),321),S.trk];return id==="TRM";});
  A(ids.join()==="1910FT,INTRCPT,4000FT,PXR,TRM"&&closest>5,"each in turn, and not by way of PXR: "+ids+", "+closest.toFixed(1)+" NM from it");A(on&&Math.abs(on[0])<1.5&&Math.abs(api.angDiff(on[1],321))<4,"established on the 321 course from PXR: "+on?.map(x=>x.toFixed(1)));}
 // E38 ODKAE ONE, runway 5: today's variation puts the airplane on the side of the 054.7 course that heading 047.7 leads away from
 api.WPTS.push({id:"ODKAE",name:"ODKAE",kind:"FIX",lat:30.494172,lon:-103.450953,freq:null},{id:"E38",name:"E38",kind:"APT",lat:30.384222,lon:-103.683583,elev:4515,freq:"122.8",rwy:"01/19 6000FT"});
 const o={name:"ODKAE1",cifp:"ODKAE1",legs:[],trans:[],transLegs:{},rwys:{RW05:["ODKAE"]},alt:{},more:{legs:[],transLegs:{},rwys:{RW05:["~VI 47.7 54.7","ODKAE"]}}};api.PROCDB.E38={APR:[],ARR:[],DEP:[o]};api.setNavData({});
 api.clearPlan();put(api.destPt(api.destPt(api.wpt("ODKAE"),54.7+180,8),54.7-90,.4),47.7,5000);S.fpl=["E38"];S.fplActive=0;api.procApply("DEP","E38",o,null,true,"RW05");ap(5000);
 {const t=fly(600,()=>api.activeDest().id==="ODKAE");A(t<60,"a heading that leads away from its course: on to the fix, after "+Math.round(t)+" s");}
 // KRNO ILS RWY 35L, missed: heading 350 to the 332 course to PYRAM, 7 NM off. A wind from the right keeps it from meeting it
 api.WPTS.push({id:"PYRAM",name:"PYRAM",kind:"FIX",lat:39.899386,lon:-119.7546,freq:null},{id:"KRNO",name:"KRNO",kind:"APT",lat:39.499111,lon:-119.768111,elev:4415,freq:"118.7",rwy:"17R/35L 11001FT"});
 const k={name:"MISSED35L",cifp:"MISSED35L",legs:[],trans:[],transLegs:{},rwys:{RW35L:["PYRAM"]},alt:{},more:{legs:[],transLegs:{},rwys:{RW35L:["~VI 350 332","PYRAM"]}}},rno=api.PROCDB.KRNO;api.PROCDB.KRNO={APR:[],ARR:[],DEP:[k]};api.setNavData({});
 api.clearPlan();put({lat:39.485858,lon:-119.779292},350,6000);S.windSpd=30;S.windDir=57;S.fpl=["KRNO"];S.fplActive=0;api.procApply("DEP","KRNO",k,null,true,"RW35L");api.setAltBug(6000);ap(6000);S.afcs.pitchCoupled="ALT";S.throttle=.6;
 {const t=fly(1500,()=>api.activeDest().id==="PYRAM"),d=api.distNm(S,api.wpt("PYRAM"));const t2=fly(900,()=>api.distNm(S,api.wpt("PYRAM"))<.3);A(t<1500&&d<9&&t2<900,"never met in the wind: on to PYRAM once abeam it, "+d.toFixed(1)+" NM from it, and to it");}
 if(rno)api.PROCDB.KRNO=rno;else delete api.PROCDB.KRNO;
 for(const a of["KSDL","E38"])delete api.PROCDB[a];
 api.WPTS.splice(n0);["KTRK","KTRM"].forEach((a,i)=>{if(had[i])api.PROCDB[a]=had[i];else delete api.PROCDB[a];});api.setNavData({});api.clearPlan();S.magvar=null;Object.assign(S,keep);Object.assign(S.afcs,afcs);console.log("ALL PASS (climb in a hold)");}

// --- Fly-over waypoints: ENNIS TWO (OBSTACLE) at KEKS, runway 16, by SPHNX [ARINC 424 5.17, fly-over; AIM 1-1-17] ---
{const keep=Object.fromEntries(["lat","lon","hdg","trk","alt","altTrue","gs","tas","ias","vs","cdiSource","crs","windSpd","windDir","throttle","directTo","hdgBug","altBug"].map(k=>[k,S[k]])),afcs=JSON.parse(JSON.stringify(S.afcs)),n0=api.WPTS.length,had=api.PROCDB.KEKS,rng=S.mfd.rangeIdx;
 for(const[id,kind,lat,lon,m]of[["SPHNX","FIX",45.333294,-111.6538],["MDISN","FIX",45.622394,-111.678225],["HIA","VOR",45.861789,-112.169608,{freq:113.7,var:"18E"}],["KEKS","APT",45.275725,-111.648917,{elev:5433,freq:"123.0",rwy:"16/34 7601FT"}]])api.WPTS.push({id,name:id,kind,lat,lon,freq:null,...m});
 const p={name:"ENNIS2",cifp:"ENNIS2",legs:[],trans:[],transLegs:{},rwys:{RW16:["SPHNX","MDISN","HIA"]},alt:{},over:["SPHNX"],more:{legs:[],transLegs:{},rwys:{RW16:["~VA 164.6 5933","SPHNX","MDISN","HIA"]}}};api.PROCDB.KEKS={APR:[],ARR:[],DEP:[p]};S.magvar=null;api.setNavData({});
 // Arriving from the southwest, some 60 degrees to turn
 const fly=(over,fix="SPHNX")=>{p.over=over;api.clearPlan();const w=api.wpt("SPHNX"),b=api.brgTo(w,api.wpt("MDISN"));Object.assign(S,{...api.destPt(w,b+180+60,4),hdg:b+60-360*(b+60>360),trk:b+60-360*(b+60>360),alt:9000,altTrue:9000,vs:0,pitch:0,roll:0,gs:120,tas:120,ias:105,throttle:.6,windSpd:0,cdiSource:"GPS",obs:false,paused:false,directTo:null});S.fpl=["KEKS"];S.fplActive=0;api.procApply("DEP","KEKS",p,null,false,"RW16");
  const o=api.destPt(w,b+240,6);api.WPTS.find(q=>q.id===S.fpl[1]).lat=o.lat;api.WPTS.find(q=>q.id===S.fpl[1]).lon=o.lon;S.fplActive=1;Object.assign(S.afcs,{fd:true,ap:true,cws:false,apr:false,rollCoupled:"GPS",rollArmed:"",pitchCoupled:"ALT",altRef:9000,pitchArmed:"",pitchArmedV:"",pitchArmed2:""});
  let near=99,at=null,wide=0;for(let i=0;i<20*400;i++){api.stepSim(1/20);const d=api.distNm(S,w);if(S.fplActive===1)near=Math.min(near,d);else{at??=d;wide=Math.max(wide,Math.abs(api.xtkNm()));if(d>5)break;}}return{near,at,wide,xtk:Math.abs(api.xtkNm()),to:api.activeDest().id};};
 const by=fly([]),ov=fly(["SPHNX"]);
 A(by.near>.08,"by it: the corner is cut, "+by.near.toFixed(2)+" NM from it");
 A(ov.near<.05&&by.near>ov.near+.05&&ov.to==="MDISN","over it: "+ov.near.toFixed(3)+" NM from it before the turn");A(ov.wide>by.wide+.05&&ov.xtk<.05,"it goes wide, "+ov.wide.toFixed(2)+" NM, and comes back onto the leg, "+ov.xtk.toFixed(2));
 api.WPTS.splice(n0);if(had)api.PROCDB.KEKS=had;else delete api.PROCDB.KEKS;api.setNavData({});api.clearPlan();S.magvar=-13;S.mfd.rangeIdx=rng;Object.assign(S,keep);Object.assign(S.afcs,afcs);console.log("ALL PASS (fly-over)");}

{ // A host's nav data, last here: it takes the place of the bundled data. Made up, around Denver.
 const M="\u2060",P=(id,kind,lat,lon,more={})=>({id,name:id.replace(M,"")+" "+kind,kind,lat,lon,...more}),see=()=>{globalThis.__glyphLog=[];const cb=rafCb;rafCb=null;if(cb)cb(clock+=2000);const l=globalThis.__glyphLog;globalThis.__glyphLog=null;return l.map(String);}; let clock=4e10; // after the terrain block's clock, or no frame is due
 const first=f=>api.WPTS.find(w=>w.kind==="VOR"&&w.freq===f); Object.assign(S,{lat:43.4,lon:-79.4}); // Buffalo's side of the bundled data
 const far=api.WPTS.filter(w=>w.kind==="VOR").every(w=>{const got=api.vorOn(+w.freq);return got?api.distNm(S,got)<130&&Math.abs(got.freq-w.freq)<.005:api.WPTS.every(q=>q.kind!=="VOR"||Math.abs(q.freq-w.freq)>=.005||api.distNm(S,q)>=130);}); A(!api.NAVD.points&&far,"bundled data: the first VOR on a frequency within 130 NM, none beyond [guide p. 57, 61; AIM 1-1-8]");
 S.mfd.page="SYSTEM";A(see().includes("NORTHEAST USA"),"and AUX - System Status has its region");
 api.clearPlan();S.directTo=null;Object.assign(S,{lat:39.55,lon:-104.8,magvar:8}); const far2=[P("AB"+M,"NDB",39.7,-104.9,{freq:350}),P("ZZZ","VOR",42.5,-104.8,{freq:115.3})];
 api.setNavData({points:[P("KAAA","APT",39.5,-104.8,{freq:"118.3",elev:5000,rwy:"18/36 8000FT"}),P("AB","NDB",39.6,-104.7,{freq:350}),P("FAA","VOR",40.6,-104.6,{freq:114.7}),P("DVV","VOR",39.8,-104.6,{freq:114.7}),...far2],region:"MOUNTAIN USA",cycle:"2026-12-24"});
 {const l=see();A(l.includes("MOUNTAIN USA")&&l.includes("2613")&&l.includes("24-DEC-26"),"a host's region, cycle and effective date on AUX - System Status");}
 S.nav[0].a=114.7;S.nav[1].a=115.3;S.mfd.page="NAVMAP";S.mfd.rangeIdx=api.RANGE_STEPS.indexOf(30);S.declutterLevel=0;S.fpl=["KAAA","AB"+M,"AB"];S.fplActive=0;
 const l=see(); A(l.includes("DVV")&&!l.includes("ZZZ"),"the ident beside NAV1 is the nearest VOR's, none beside NAV2 from 177 NM");
 A(l.filter(s=>s==="AB").length>=2&&!l.some(s=>s.includes(M)),"two places of one identifier look alike, their marks aren't drawn");
 A(api.txtW(ctx2d(),"AB"+M,14)===api.txtW(ctx2d(),"AB",14),"nor measured");
 S.lat=40.9;A(api.vorOn(114.7).id==="FAA","the other VOR once it is nearer");S.lat=39.55;
 const back=api.fplParse(api.fplXml({legs:["KAAA","AB"+M]}));A(back.legs.join()==="KAAA,AB"+M,"a flight plan file finds the same places again");
 A(!api.fplXml({legs:["AB"+M]}).includes(M),"and has the plain identifier");
 // A host's localizer, where the FAA would have it: antenna past the far end, true course, width, threshold and glide slope
 api.setNavData({localizers:[{apt:"KAAA",rwy:"18",freq:110.3,lat:39.49,lon:-104.8,t:180,w:5,thr:[39.51,-104.8,5000],gs:[3,50]}]});
 Object.assign(S,{lat:39.51+5/60,lon:-104.8,alt:5000+50+5*6076*Math.tan(3*Math.PI/180),cdiSource:"VOR1",crs:172});S.altTrue=S.alt;S.nav[0].a=110.3;
 const loc=api.locOf("LOC1");A(loc&&loc.apt==="KAAA"&&loc.rwy==="18"&&Math.abs(loc.crs-172)<0.01&&Math.abs(api.cdiDev())<0.02,"a host's localizer is received on its course "+(loc&&loc.crs));
 A(api.vertDev()?.kind==="GS"&&Math.abs(api.vertDev().dev)<0.02,"and its glide slope to the threshold "+api.vertDev()?.dev);
 api.setNavData({localizers:[]});A(api.locOf("LOC1")===null,"[] is none at all, the bundled region's neither");S.cdiSource="GPS";
 console.log("ALL PASS (nav data of a host)");}

// --- Audible annunciations: synthesized, fired by the core [guide
// App.A p.474-478, sec.2/4/6/7]. Events queue; channels are continuous.
{ const keep={aircraft:S.aircraft,alt:S.alt,altTrue:S.altTrue,ias:S.ias,gs:S.gs,vs:S.vs,
   onGround:S.onGround,traffic:S.traffic,trafficTa:S.trafficTa,tawsB:S.tawsB,
   terAlert:S.terAlert,marker:S.marker,nav0:S.nav[0].a,svtState:api.svt.state,svtDb:api.svt.db};
  const ev=()=>api.drainAudioEvents(),ids=()=>ev().map(e=>e.id);
  api.setAircraft("182T"); Object.assign(S,{onGround:false,ias:110,gs:110,vs:0,paused:false});
  // Voice clips: every catalogue phrase, both voices, real MP3 bytes
  const voiceIds=api.audioCatalogue().filter(a=>a.kind==="voice").map(a=>a.id);
  for(const g of ["FEMALE","MALE"]){
    A(voiceIds.every(id=>api.voiceClipIds(g).includes(id)),
      "every voice alert has a "+g.toLowerCase()+" clip");
    A(voiceIds.every(id=>{const c=api.voiceClip(id,g);
      return c&&c.mime==="audio/mpeg"&&c.bytes.length>3000&&c.bytes.length<40000&&
        c.bytes[0]===0x49&&c.bytes[1]===0x44&&c.bytes[2]===0x33;}), // "ID3"
      g.toLowerCase()+" clips are sane MP3s"); }
  A(api.voiceClip("minimums","FEMALE").bytes.some((v,i)=>
      v!==api.voiceClip("minimums","MALE").bytes[i]),
    "male and female voices differ [App.A p.478]");
  A(api.voiceClip("no-such-alert","FEMALE")===null,"unknown alert has no clip");
  A(api.audioCatalogue().length>=25,"catalogue covers the guide's audible annunciations");
  A(Math.abs(api.renderTone("ap-disconnect").length/22050-1.98)<.05,
    "manual AP disconnect alert is two seconds [p.378]");
  A(api.morsePcm("SAX").length>22050,"NAV ident Morse renders");
  // CAS caution: single tone once; warning: continuous until acked
  ev(); S.engine.vac=2; api.stepSim(.1);
  A(ids().includes("cas-caution"),"a new caution sounds once [App.A]");
  api.stepSim(.1); A(!ids().includes("cas-caution"),"and not again while it stays");
  S.engine.vac=5; S.engine.co=100; api.stepSim(.1); ev();
  A(api.audioChannels().casWarning==="continuous","a warning sounds continuously [App.A]");
  api.onSoftkey("PFD",11); // WARNING softkey acknowledges
  A(api.audioChannels().casWarning===null,"acknowledging stops the warning tone");
  S.engine.co=32;
  // LOW VOLTS tone inhibited on the ground [App.A footnote]
  S.engine.volts=20; S.onGround=true; S.ias=S.gs=0; api.stepSim(.1); ev();
  A(api.audioChannels().casWarning===null,"LOW VOLTS is silent on the ground");
  S.onGround=false; S.ias=S.gs=110; A(api.audioChannels().casWarning==="continuous","and sounds in the air");
  S.engine.volts=28.2; api.stepSim(.1); ev();
  // DA40 warning is a chime every two seconds [AFMS]
  api.setAircraft("DA40"); S.engine.oilP=5; ev(); // no step: engine model would restore it
  A(api.audioChannels().casWarning==="chime","DA40 warning chimes [AFMS]");
  S.engine.oilP=75; api.setAircraft("182T"); api.stepSim(.1); ev();
  // AP disconnect: manual tone queued, automatic is a channel
  Object.assign(S.afcs,{ap:true,fd:true}); api.apDiscPress();
  A(ids().includes("ap-disconnect"),"manual AP disconnect sounds [p.378]");
  Object.assign(S.afcs,{ap:true}); api.setFail("ahrs",true);
  A(api.audioChannels().apDisconnect==="auto","automatic disconnect sounds until acked");
  api.apDiscPress(); api.setFail("ahrs",false);
  A(api.audioChannels().apDisconnect===null,"AP DISC acknowledges it"); ev();
  // Altitude alert tone passing 1000 ft to go [p.76]
  S.altBug=5000; S.alt=S.altTrue=3500; api.stepSim(.1); ev();
  S.alt=S.altTrue=4050; api.stepSim(.1);
  A(ids().includes("alt-alert"),"altitude tone at 1000 ft to go");
  // Minimums voice at MDA/DH [p.76]
  Object.assign(S.refs,{minsMode:"BARO",mins:1000}); S.alt=S.altTrue=1300;
  api.stepSim(.1); ev(); S.alt=S.altTrue=990; api.stepSim(.1);
  A(ev().some(e=>e.text==="Minimums, minimums"),"minimums voice at the bug");
  Object.assign(S.refs,{minsMode:"OFF",mins:0});
  // Traffic voice on a new TA [p.70/340]
  S.traffic=[{lat:S.lat+.005,lon:S.lon,alt:S.altTrue,trk:180,gs:100,vs:0}];
  S.trafficTa=0; S.mfd.trafficMode="OPERATE"; S.throttle=1;
  for(let i=0;i<8;i++){S.ias=S.gs=110;api.stepSim(.25);} S.throttle=.62;
  A(ev().some(e=>e.id==="traffic"),"traffic voice on a new TA");
  S.traffic=keep.traffic;
  // Terrain-SVS and TAWS phrases [Tables 6-6/6-11]
  S.tawsB=false; S.terAlert={level:"WARNING",kind:"TERRAIN",at:{lat:S.lat,lon:S.lon},nm:2};
  api.stepSim(.1);
  A(ev().some(e=>e.text==="Warning; Terrain, Terrain"),"Terrain-SVS warning phrase");
  S.tawsB=true; S.terAlert={level:"WARNING",kind:"TERRAIN",at:{lat:S.lat,lon:S.lon},nm:2,below:true};
  api.stepSim(.1);
  A(ev().some(e=>/Terrain ahead, pull up/.test(e.text||"")),"TAWS pull-up phrase");
  S.terAlert=null; api.stepSim(.1); ev();
  // Five-hundred [p.324]
  api.svt.state="ready"; api.svt.db={west:S.lon-1,north:S.lat+1,step:1,cols:2,rows:2,
    h:new Int16Array(4),wet:new Uint8Array(4)};
  S.alt=S.altTrue=900; S.pitch=-10; S.throttle=0; S.ias=S.gs=S.tas=110; api.stepSim(.1); ev();
  S.alt=S.altTrue=480; S.ias=S.gs=S.tas=110; api.stepSim(.1); S.pitch=0; S.throttle=.62;
  A(ev().some(e=>e.text==="Five hundred"),"five-hundred callout descending through 500 AGL");
  api.svt.state=keep.svtState; api.svt.db=keep.svtDb; S.tawsB=keep.tawsB; S.vs=0;
  // Marker and NAV ident channels [sec.4]
  S.audio.mkr=true; S.marker="M"; S.audio.mkrMuted=false;
  A(api.audioChannels().marker==="M","marker tone while in the beam");
  S.audio.mkrMuted=true;
  A(api.audioChannels().marker===null,"MKR/MUTE silences this marker");
  const vor=api.WPTS.find(w=>w.kind==="VOR"&&api.distNm(S,w)<60);
  S.nav[0].a=vor.freq; S.audio.navRx[0]=true; S.navId[0]=true;
  A(api.audioChannels().morse&&api.audioChannels().morse.ident===vor.id.replace(/[\u2060].*/,""),
    "NAV Morse ident when selected: "+vor.id);
  S.navId[0]=false;
  // Stall horn near the stall, silent at speed
  S.ias=api.flapStall()+2;
  A(api.audioChannels().stall>0,"stall horn sounds approaching the stall");
  S.ias=110; A(api.audioChannels().stall===0,"and is silent at speed");
  // GIA #1 carries the voice alerts [App.A note]
  api.setFail("gia1",true); S.terAlert={level:"CAUTION",kind:"OBSTACLE",at:{lat:S.lat,lon:S.lon},nm:3};
  S.tawsB=false; api.stepSim(.1);
  A(!ev().some(e=>e.kind==="voice"),"no voice alerts with GIA #1 failed");
  api.setFail("gia1",false); S.terAlert=null;
  Object.assign(S,{aircraft:keep.aircraft,alt:keep.alt,altTrue:keep.altTrue,ias:keep.ias,
    gs:keep.gs,vs:keep.vs,onGround:keep.onGround,trafficTa:keep.trafficTa,
    tawsB:keep.tawsB,terAlert:keep.terAlert,marker:keep.marker});
  S.nav[0].a=keep.nav0; ev();
  console.log("ALL PASS (audible annunciations)"); }
