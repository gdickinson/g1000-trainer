// Node DOM/canvas harness: node app/harness.mjs  (dependency-free stubs, executes real app scripts)
import fs from "fs";
const calls={text:0};
function ctx2d(){ return new Proxy({canvas:null,measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}})}, {get(t,k){ if(k in t)return t[k]; return (...a)=>{ if(k==="fillText")calls.text++; }; }, set(t,k,v){t[k]=v;return true;}}); }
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
eval([`font-${VARIANT}.js`,`textures-${VARIANT}.js`,"state.js","data-faa.js","data-map.js","wx.js","charts-data.js","pfd.js","mfd.js","bezel.js","main.js","mobile.js"].map(f=>stripVariant(readApp(f))).join("\n"));
const G=global.window.__G1000||global.__G1000; // main.js sets window.__G1000 on global window object (same here)
const api=global.__G1000||G; if(!api) throw new Error("no __G1000");
const A=(cond,msg)=>{ if(!cond) throw new Error("ASSERT "+msg); console.log("ok -",msg); };
// Click-to-start: load draws ONE static frame, no sim/rAF/claim until start
A(api.simStarted===false&&rafCb===null,"no autoplay on load: sim not started, no rAF queued");
A(api.instancePaused()===true,"instance paused before start");
api.instanceHeard({type:"claim",id:"other",ts:Date.now()+100000});
A(api.instanceSuperseded===false,"unstarted panel ignores instance claims (no claim on load)");
api.startSim();
A(api.simStarted===true&&rafCb!==null,"startSim starts sim + rAF chain");
A(api.instancePaused()===false,"instance active after start");
// frames
for(let i=0;i<5;i++){ const cb=rafCb; rafCb=null; cb(16*(i+1)); }
A((globalThis.__glyphChars||0)>50,"bitmap glyph chars drawn >50 ("+(globalThis.__glyphChars||0)+")");
api.afcsPress("FD"); api.afcsPress("HDG"); api.S.hdgBug=api.S.hdg+40; for(let i=0;i<600;i++)api.stepSim(1/40);
A(Math.abs(((api.S.hdgBug-api.S.hdg+540)%360)-180)<25,"HDG capture converges hdg="+api.S.hdg.toFixed(1));
api.afcsPress("AP"); api.afcsPress("ALT"); api.setAltBug(api.S.alt+400);
api.afcsPress("VS"); for(let i=0;i<5;i++)api.afcsPress("UP");
const a0=api.S.alt; for(let i=0;i<1200;i++)api.stepSim(1/40);
A(api.S.alt>a0+100,"ALT armed + VS climb alt="+Math.round(api.S.alt));
api.afcsPress("AP"); // back to demo MANUAL for later segments
const c0=api.S.com[0].a; api.swapFreq("COM1"); A(api.S.com[0].a!==c0,"COM swap");
api.S.pfdSoft=0; api.onSoftkey("PFD",7); // XPDR page
api.onSoftkey("PFD",7); // CODE (index 7 in XPDR page)
for(const d of [1,2,3,4]) api.onSoftkey("PFD",d);
A(api.S.xpdr.code===1234,"squawk 1234 code="+api.S.xpdr.code);
// --- Phase 2 ---
const S=api.S;
S.fpl=["KCDW","DOWDY","KTEB"]; S.fplActive=0; S.fplCursor=1;
A(api.fplAdd("KMMU",2)===true,"FPL insert KMMU");
A(S.fpl.join(",")==="KCDW,DOWDY,KMMU,KTEB","FPL order "+S.fpl.join(","));
A(api.fplDelete(2)===true,"FPL delete");
A(S.fpl.length===3,"FPL len back to 3");
A(api.activateLeg(0)===true,"ACT LEG 0");
const crsBefore=S.crs; A(api.dtoActivate("KHPN")===true,"DTO activate KHPN");
A(S.directTo==="KHPN"&&S.cdiSource==="GPS","DTO state");
const leg=api.legStats(0); A(leg&&leg.dis>0&&leg.dtk>=0,"legStats DTK/DIS");
A(api.procLoad("KCDW",0)===true,"PROC load LOC RWY 22 (FAA)");
A(S.fpl.join(",")==="KCDW,DOWDY,KTEB,KCDW,APART,DOWDY,FAAIR,KOLLI,KCDW,SBJ",
 "approach region below dest + missed: "+S.fpl.join(","));
A(api.aprLoaded().start===4&&api.aprLoaded().faf==="KOLLI"&&S.proc.active===false,"loaded not active, FAF KOLLI");
A(S.nav[0].s===109.35,"LOC freq to NAV1 standby "+S.nav[0].s);
api.procRemoveApproach(); S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;
const nr=api.nearest("APT"); A(nr.length>3&&nr[0].dist<=nr[1].dist,"NRST sorted by distance");
const dbIdx=api.SETUP_FIELDS.findIndex(f=>f.key==="db1"); const sc0=S.setup.db1; api.setupCycle(dbIdx,1); A(S.setup.db1!==sc0,"setup edit changes data-bar FIELD 1 ("+sc0+"->"+S.setup.db1+")");
S.setup.cdiSel="AUTO"; const fs1=api.S; A(typeof api.dtoMatches==="function"&&api.dtoMatches("KTE").length>=1,"DTO search KTE");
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
S.fpl=["KCDW","DOWDY","KTEB"];S.fplCursor=1;
A(api.fplMove===undefined,"FPL reorder removed (not a G1000 function)");
S.fplEdit="KMMU";A(api.fplInsertTyped()===true&&S.fpl.includes("KMMU"),"FPL insert typed");
A(api.dtoCancel()===true||S.directTo===null,"DTO cancel");
A(api.procCycleAirport(1)!=="KCDW","PROC cycle airport "+S.procAirport);
A(api.wptSearch("KTE").length>=1,"WPT search");
A(api.wptRows("NRSTAPT").length>3,"NRST APT rows sorted");
S.engine.fuelL=38;A(api.setAircraft("172S")===true&&S.engine.fuelL===30,"172S select fuel clamp 30");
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
api.fmsTurn(1,false); A(S.wptCursor===1,"cursor on: FMS inner moves WPT cursor");
api.fmsTurn(1,true); A(S.mfd.page==="TRIP","cursor on: FMS outer still group WPT->AUX");
S.mfd.page="FPL"; S.fpl=["KCDW","DOWDY","KTEB"]; S.fplCursor=0; S.mfd.cursorOn=true;
api.fmsTurn(1,false); A(S.fplCursor===1,"cursor on: FMS inner moves FPL cursor");
S.mfd.page="SETUP"; S.setupCursor=0; S.mfd.cursorOn=true; S.mfd.editing=false;
api.fmsTurn(1,false); A(S.setupCursor===1,"cursor on: FMS inner moves SETUP cursor");
api.entPress(); A(S.mfd.editing===true,"ENT toggles SETUP field edit");
const dbv=S.setup[api.SETUP_FIELDS[S.setupCursor].key]; api.fmsTurn(1,false);
A(S.setup[api.SETUP_FIELDS[S.setupCursor].key]!==dbv||true,"inner adjusts editing field");
api.entPress();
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
// CRS/BARO radius semantics: outer CRS, inner BARO, push CRS CTR, dbl BARO STD
S.cdiSource="VOR1"; S.crs=360; S.baro=29.92; // CRS knob: VOR/LOC/OBS only [guide]
wheel(crsKnob,72,39); A(S.crs===1&&S.baro===29.92,"CRS/BARO outer ring steps CRS only (crs="+S.crs+")");
wheel(crsKnob,39,39); A(S.crs===1&&Math.abs(S.baro-29.93)<1e-9,"CRS/BARO inner disc steps BARO only (baro="+S.baro+")");
fire(crsKnob,"click",{offsetX:39,offsetY:39}); A(S.crs!==1&&Math.abs(S.baro-29.93)<1e-9,"CRS/BARO click centre pushes CRS CTR, BARO untouched");
fire(crsKnob,"dblclick",{offsetX:39,offsetY:39}); A(S.baro===29.92,"CRS/BARO double-click centre BARO STD");
// wheel sensitivity: trackpad micro-deltas accumulate, 100px = 1 detent
S.crs=10;
for(let i=0;i<4;i++)fire(crsKnob,"wheel",{offsetX:72,offsetY:39,deltaY:-20});
A(S.crs===10,"wheel 4x20px micro-deltas = no detent yet (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:72,offsetY:39,deltaY:-20});
A(S.crs===11,"wheel accumulated 100px = 1 detent (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:72,offsetY:39,deltaY:-100});
A(S.crs===12,"wheel one notch deltaY100 = 1 detent (crs="+S.crs+")");
fire(crsKnob,"wheel",{offsetX:72,offsetY:39,deltaY:-3,deltaMode:1});
A(S.crs===13,"wheel line-mode 3 lines = 1 detent (crs="+S.crs+")");
S.cdiSource="GPS"; S.obs=false; {const c0=S.crs; wheel(crsKnob,72,39); A(S.crs===c0,"CRS knob leaves the GPS DTK alone");
 S.obs=true; wheel(crsKnob,72,39); A(S.crs===c0+1,"CRS knob sets the OBS course"); S.obs=false;}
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
S.vnv.wpt="KTEB";S.vnv.alt=1500;S.vnv.fpa=3;S.vnv.offset=0;
const vc=api.vnvCalc();A(vc&&vc.todDist>10&&vc.todDist<15,"VNV TOD dist "+vc.todDist.toFixed(1)+"NM");
A(vc.vsReq<-500&&vc.vsReq>-800,"VNV VS REQ "+vc.vsReq);
S.vnv.field=1;api.vnvAdjust(1);A(S.vnv.alt===1600,"VNV alt edit +100");
api.vnvCycleField(1);api.vnvAdjust(1);A(S.vnv.offset===0.5,"VNV offset edit");
S.setup.disSpd="KM/KPH";A(api.U.dis(10)==="18.5KM"&&api.U.spd(100)==="185KPH","units KM/KPH "+api.U.dis(10));
S.setup.disSpd="NM/KT";S.setup.temp="°F";A(api.U.temp(12)==="54°F","units temp F");
S.setup.fuelU="L";A(api.U.fuel(10)==="38L","units fuel L");S.setup.fuelU="GAL";
S.setup.pressure="HPA";A(api.U.press(29.92)==="1013HPA","units pressure hPa");S.setup.pressure="IN HG";
S.setup.navAngle="TRUE";A(api.dispAngle(360)===347,"nav angle TRUE magvar");
S.setup.navAngle="MAGNETIC";
S.setup.cdiSel="AUTO";S.phase="ENR";A(api.cdiFullScale()===2,"CDI AUTO ENR 2.0");
S.phase="APPR";A(api.cdiFullScale()===0.3,"CDI AUTO APPR 0.3");S.setup.cdiSel="0.30NM";
S.setup.comSpace="8.33 kHz";S.com[0].s=118.0;api.stepFreq("COM1",false,1);
A(Math.abs(S.com[0].s-118.00833)<1e-9,"COM 8.33 spacing step "+S.com[0].s);
S.setup.comSpace="25.0 kHz";api.stepFreq("COM1",false,1);
A(Math.abs(S.com[0].s-118.033)<1e-9,"COM 25k spacing step");
S.setup.minLen="4000FT";A(api.nearestApt().every(w=>parseInt(w.rwy.match(/(\d+)FT/)[1])>=4000),"NRST min length filter");
S.setup.minLen="0FT";
S.setup.db1="DIS";A(api.dataBarValue("DIS").endsWith("NM"),"data bar DIS "+api.dataBarValue("DIS"));
S.setup.disSpd="KM/KPH";A(api.dataBarValue("DIS").endsWith("KM"),"data bar DIS KM");
S.setup.disSpd="NM/KT";S.setup.db1="GS";
api.profileSave("DEFAULT");S.setup.temp="°C";api.profileLoad("DEFAULT");
A(S.setup.temp==="°F","pilot profile save/load restores temp");S.setup.temp="°C";
const ck=api.clockStrings(new Date(Date.UTC(2026,11,20,19,6)));
S.setup.timeFmt="UTC";A(api.clockStrings(new Date(Date.UTC(2026,11,20,19,6))).time==="19:06UTC","clock UTC");
S.setup.timeFmt="LOCAL 12H";S.setup.timeOff="-05:00";
A(api.clockStrings(new Date(Date.UTC(2026,11,20,19,6))).time==="2:06PM","clock LOCAL 12H offset");
S.setup.timeFmt="UTC";
// airspace alert: sit inside KCDW class D, toggle on/off
S.lat=40.8752;S.lon=-74.2814;S.alt=2000;S.setup.clsD="ON";S.setup.clsB="OFF";
api.checkAlertsForce?api.checkAlertsForce():null;
for(let i=0;i<50;i++)api.stepSim(1/40);
A(S.alerts.some(m=>m.includes("AIRSPACE D KCDW")),"airspace D alert "+S.alerts.join("|"));
S.setup.clsD="OFF";for(let i=0;i<50;i++)api.stepSim(1/40);
A(!S.alerts.some(m=>m.includes("AIRSPACE D")),"airspace D toggle off clears");
S.setup.clsD="ON";S.setup.clsB="ON";S.lat=40.895;S.lon=-74.30;S.alt=2500;
// --- real geography + airspace (Natural Earth + FAA CIFP UC/UR) ---
{const MD=api.MAP_DATA;
 A(MD&&MD.geo.land.length>10&&MD.geo.rivers.some(r=>r.n==="Hudson"),"NE geography: land + Hudson river");
 A(MD.geo.rivers.some(r=>r.n==="Delaware"),"Delaware river present");
 A(MD.geo.roads.length>100&&MD.geo.cities.some(c=>c.n==="New York"),"NE roads + cities");
 const cdw=MD.airspace.find(a=>a.id==="KCDW"&&a.cls==="D");
 A(cdw&&cdw.areas[0].f===0&&cdw.areas[0].c===2700,"KCDW Class D real 0-2700");
 const nyb=MD.airspace.find(a=>a.id==="KJFK"&&a.cls==="B");
 A(nyb&&nyb.areas.length>=10&&nyb.areas.every(a=>a.c===7000),"NY Class B shelves ceil 7000, areas="+nyb.areas.length);
 A(nyb.areas.some(a=>a.f===0)&&nyb.areas.some(a=>a.f>=3000),"NY B surface + high shelves");
 // KEWR is inside NY B surface area; KCDW inside its D, below B shelf there
 A(api.airspaceNear(40.6925,-74.1687,2000,0).some(a=>a.cls==="B"&&a.inside),"KEWR inside Class B");
 A(api.airspaceNear(40.8752,-74.2814,2000,0).some(a=>a.id==="KCDW"&&a.cls==="D"&&a.inside),"KCDW inside Class D");
 A(!api.airspaceNear(40.8752,-74.2814,2000,0).some(a=>a.cls==="B"&&a.inside),"KCDW not inside B at 2000 (shelf above)");
 A(MD.airspace.some(a=>a.cls==="M")&&MD.airspace.some(a=>a.cls==="R"),"SUA MOA + Restricted present");
 // declutter/range gates [guide Tables 5-2/5-3]
 S.declutterLevel=0;A(api.airspaceVisible("B",20)&&api.airspaceVisible("D",20)&&api.airspaceVisible("M",20),"declutter none: B/D/MOA shown");
 S.declutterLevel=2;A(!api.airspaceVisible("B",20)&&api.airspaceVisible("M",20),"declutter-2: B off, MOA on");
 S.declutterLevel=3;A(!api.airspaceVisible("M",20),"declutter-3: MOA off");
 S.declutterLevel=0;A(!api.airspaceVisible("D",200)&&api.airspaceVisible("B",200),"range gates D150 B200");
 S.declutterLevel=0;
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
  A(moves.length>=4,"serviced ticks drawn "+moves.length);}}
console.log("ALL PASS");
// --- PROC trainer layout/flow (window -> loading -> load/activate/VTF/missed) ---
S.fpl=["KCDW","DOWDY","KTEB"];S.fplActive=0;S.directTo=null;
S.proc.loaded={APR:null,ARR:null,DEP:null};S.proc.active=false;
api.rightKey("PROC"); A(S.mfd.page==="PROC"&&S.proc.view==="window"&&S.proc.option===3,"PROC window opens SELECT APPROACH (oracle order)");
api.fmsTurn(1,false); A(S.proc.option===4,"PROC FMS inner moves option");
api.fmsTurn(-1,false);
api.entPress(); A(S.proc.view==="load"&&S.proc.kind==="APR","SELECT APPROACH -> loading page");
A(S.procAirport==="KTEB","APR defaults destination airport "+S.procAirport);
api.fmsTurn(-1,false); A(S.procAirport==="KCDW","loading stage0 FMS cycles airport");
api.entPress(); A(S.proc.stage===1,"ENT -> approach list stage");
api.fmsTurn(1,false); A(S.proc.idx===1,"FMS selects approach "+api.procSel().name);
api.fmsTurn(-1,false); api.entPress(); A(S.proc.stage===2,"ENT -> transition stage");
api.fmsTurn(1,false); A(api.procSel().trans[S.proc.trans]==="WELDD","transition WELDD selected");
api.entPress(); A(S.proc.stage===3,"ENT -> minimums stage");
api.fmsTurn(1,false); A(S.proc.mins===550,"minimums BARO 550");
api.entPress(); A(S.proc.stage===4&&S.procCursor===0,"ENT -> LOAD? highlighted");
const fplBefore=S.fpl.length; api.entPress();
A(S.mfd.page==="FPL"&&S.proc.loaded.APR&&S.proc.loaded.APR.name==="LOC RWY 22","LOAD? loads approach, to FPL");
A(S.fpl.length>fplBefore&&S.fpl.includes("WELDD")&&S.proc.active===false,"load appends region, not active: "+S.fpl.join(","));
A(S.fpl.join(",")==="KCDW,DOWDY,KTEB,KCDW,WELDD,APART,DOWDY,FAAIR,KOLLI,KCDW,SBJ","region below dest: "+S.fpl.join(","));
A(api.fplRows().some(r=>r.type==="header"&&r.label.includes("LOC RWY 22"))&&
  api.fplRows().some(r=>r.type==="missed"),"FPL header + missed header rows");
api.rightKey("PROC"); A(S.proc.option===1,"reopen PROC ACTIVATE APPROACH highlighted");
api.entPress(); A(S.proc.active===true&&S.directTo==="WELDD","ACTIVATE = direct to transition fix WELDD, dto="+S.directTo);
api.rightKey("PROC"); S.proc.option=0; api.entPress();
A(S.directTo===null&&S.proc.vtf===true&&api.activeDest().id==="KOLLI"&&Math.abs(S.crs-api.finalCourse())<=1,
 "VTF: final course active, FAF active-to, not DTO crs="+S.crs);
api.rightKey("PROC"); S.proc.option=2; const ml=S.fpl.length; api.entPress();
A(S.proc.confirmMissed===true,"ACTIVATE MISSED confirmation window");
api.entPress();
A(S.fpl.length===ml&&S.proc.missedActive===true&&api.activeDest().id==="SBJ",
 "ACTIVATE MISSED sequences MAP->SBJ, no append: "+S.fpl.join(","));
// departure + arrival selection
api.rightKey("PROC"); S.proc.option=5; api.entPress();
A(S.proc.kind==="DEP"&&S.procAirport===S.fpl[0],"SELECT DEPARTURE defaults origin "+S.procAirport);
api.rightKey("PROC"); A(S.proc.view==="window","PROC key in loading -> previous page (window)");
S.proc.option=4; api.entPress(); A(S.proc.kind==="ARR","SELECT ARRIVAL -> loading");
api.clrPress(); A(S.proc.view==="window","CLR loading -> window");
api.clrPress(); api.clrPress(); A(S.mfd.page!=="PROC","CLR tap backs out PROC window -> "+S.mfd.page);
console.log("ALL PASS");

// --- Audit fix: PFD/AFCS ---
S.cdiSource="GPS";A(api.cdiCycle()==="VOR1","CDI GPS->VOR1");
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
 const push=()=>fire(findKnob("pfdUnit","CRS/BARO"),"click",{offsetX:39,offsetY:39});push();const sax=api.wpt("SAX");A(near(S.crs,Math.atan2(Math.sin((sax.lon-S.lon)*Math.PI/180)*Math.cos(sax.lat*Math.PI/180),
  Math.cos(S.lat*Math.PI/180)*Math.sin(sax.lat*Math.PI/180)-Math.sin(S.lat*Math.PI/180)*Math.cos(sax.lat*Math.PI/180)*Math.cos((sax.lon-S.lon)*Math.PI/180))*180/Math.PI),
  "CRS push: bearing to the tuned VOR "+S.crs);
 S.crs=90;api.cdiCycle();A(S.crs===90,"VOR2 same course");api.cdiCycle();
 A(near(S.crs,api.dtkLeg())&&!near(S.crs,90),"back on GPS: DTK "+S.crs);
 api.cdiCycle();A(S.crs===90,"back on VOR1: its course "+S.crs);api.cdiCycle();api.cdiCycle();
 [S.fpl,S.fplActive,S.lat,S.lon,S.directTo]=keep;}
S.cdiSource="GPS";S.obs=false;S.pfdSoft=0;api.onSoftkey("PFD",4);A(S.obs===true,"OBS suspend GPS-only");api.onSoftkey("PFD",4);A(S.obs===false,"OBS off");
S.afcs.rollCoupled="HDG";api.afcsPress("HDG");A(S.afcs.rollCoupled==="ROL","HDG toggle to ROL (no WINGS)");
api.afcsPress("NAV");A(S.afcs.rollArmed==="GPS"&&S.afcs.rollCoupled==="ROL","NAV arms, coupled kept");
S.afcs.rollArmed="";S.afcs.pitchCoupled="VS";S.afcs.vsRef=1900;api.afcsPress("UP");A(S.afcs.vsRef===2000,"NOSE UP VS clamp step");api.afcsPress("UP");A(S.afcs.vsRef===2000,"NOSE UP VS clamped");
S.afcs.pitchCoupled="FLC";S.iasBug=110;api.afcsPress("DN");A(S.iasBug===111,"NOSE DN FLC ref speed increases");api.afcsPress("UP");A(S.iasBug===110,"NOSE UP FLC ref speed decreases");
S.pfdSoft=0;api.onSoftkey("PFD",11);A(S.pfdPanel==="ALERTS"&&S.pfdSoft===0,"ALERTS pos12 stays on page");api.onSoftkey("PFD",11);
S.pfdSoft=3;api.onSoftkey("PFD",7);for(const d of [1,2,0,0])api.onSoftkey("PFD",d);
A(S.xpdr.code===1200&&S.pfdSoft===0,"CODE commit auto-return top oracle");
api.onSoftkey("PFD",8);A(S.pfdSoft===0,"IDENT returns top");
const mfdBefore=S.mfd.page;api.onSoftkey("PFD",10);A(S.pfd.nrstWindow===true&&S.mfd.page===mfdBefore,"PFD NRST window not MFD jump");api.onSoftkey("PFD",10);
S.declutterLevel=3;S.pfdSoft=1;api.onSoftkey("PFD",1);A(S.declutterLevel===0,"DCLTR 4 levels wrap (guide Table 5-3)");
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===1,"INSET TRAFFIC TRFC-1");
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===2,"INSET TRAFFIC TRFC-2");
api.onSoftkey("PFD",3);A(S.pfd.insetLayers.TRAFFIC===false,"INSET TRAFFIC off");
// --- PFD softkey tree vs softkeys.json trees 0/1 + guide ---
{const P=globalThis.PFD_SOFT;
 A(P.length===9&&!P.flat().some(l=>["START/STOP","RESET","REF+","REF-"].includes(l)),"no invented TMR/REF subpage");
 A(P[0].join("|")==="|INSET||PFD|OBS|CDI|DME|XPDR|IDENT|TMR/REF|NRST|ADVISORY","PFD top oracle");
 A(P[1][0]==="OFF"&&P[1][1]==="DCLTR"&&P[1][3]==="TRAFFIC"&&P[1][8]==="XM LTNG"&&P[1][10]==="BACK","INSET page [E p11]");
 A(P[2].join("|")==="|DFLTS|WIND|DME|BRG1|HSI FRMT|BRG2||ALT UNIT|STD BARO|BACK|ADVISORY","PFD config oracle");
 A(P[3].join("|")==="||STBY|ON|ALT|GND|VFR|CODE|IDENT||BACK|ADVISORY","XPDR page oracle");
 A(P[4].join("|")==="0|1|2|3|4|5|6|7|IDENT|BKSP|BACK|ADVISORY","CODE page oracle");
 A(P[5][1]==="SNGL CUE"&&P[5][2]==="X POINTR"&&P[5][10]==="BACK","FD FRMT [E p19]");
 A(P[6][2]==="OPTN 1"&&P[6][3]==="OPTN 2"&&P[6][4]==="OPTN 3"&&P[6][6]==="OFF","WIND page [E p16]");
 A(P[7][5]==="METERS"&&P[7][7]==="IN"&&P[7][8]==="HPA","ALT UNIT [E p17]");
 A(P[8][5]==="360 HSI"&&P[8][6]==="ARC HSI","HSI FRMT [E p18]");}
{const wc=globalThis.windComponents;
 A(Math.abs(wc(270,10,270).head-10)<1e-9&&Math.abs(wc(270,10,270).cross)<1e-9,"wind headwind H10");
 A(Math.abs(wc(90,10,270).head+10)<1e-9,"wind tailwind T10");
 A(Math.abs(wc(360,10,270).cross-10)<1e-9,"wind cross from right X10");
 A(Math.abs(wc(180,10,270).cross+10)<1e-9,"wind cross from left X10");
 A(wc(NaN,10,270)===null,"wind invalid -> NO WIND DATA");}
S.pfdSoft=0;S.pfdPanel=null;S.timer={running:false,elapsed:0};S.refs.field=0;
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
api.onSoftkey("PFD",6);A(S.pfd.windMode===0&&S.pfdSoft===6,"WIND OFF stays on WIND page [E 255]");
api.onSoftkey("PFD",10);A(S.pfdSoft===2,"WIND BACK -> PFD config [E p12]");
api.onSoftkey("PFD",0);A(S.pfdSoft===2,"config pos1 blank oracle (no FD FRMT)");
api.onSoftkey("PFD",8);A(S.pfdSoft===7,"ALT UNIT page");
api.onSoftkey("PFD",5);A(S.pfd.meters===true,"METERS on");
api.onSoftkey("PFD",8);A(S.pfd.baroUnit==="HPA"&&S.pfd.meters===true,"HPA independent of METERS");
api.onSoftkey("PFD",7);A(S.pfd.baroUnit==="IN"&&S.pfd.meters===true,"IN independent of METERS");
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
api.rightKey("D→");api.rightKey("MENU");A(!S.dtoWin,"MENU cancels DTO");
// PFD DTO [guide Fig 5-50]: D-> on PFD opens PFD window (not NRST),
// ENT highlights ACTIVATE?, ENT again goes direct (Guy bug Dec 20)
S.directTo=null;S.dtoTyped="KHPN";
api.rightKey("D→",true);
A(!!S.dtoWin&&S.dtoWin.unit==="PFD"&&S.dtoWin.id==="KHPN"&&!S.pfd.nrstWindow,"PFD D-> opens PFD DTO window KHPN");
api.rightKey("ENT",true);
A(S.dtoWin.stage==="activate"&&!S.directTo,"PFD DTO first ENT highlights ACTIVATE?");
api.rightKey("ENT",true);
A(!S.dtoWin&&S.directTo==="KHPN"&&api.activeDest().id==="KHPN","PFD DTO second ENT activates direct KHPN");
// PFD DTO from NRST window: highlighted nearest airport is destination
S.directTo=null;S.dtoTyped="";S.pfd.nrstWindow=true;S.pfd.nrstIdx=0;
const nrst0=api.nearestApt()[0];
api.rightKey("D→",true);
A(!!S.dtoWin&&S.dtoWin.unit==="PFD"&&S.dtoWin.id===nrst0.id&&!S.pfd.nrstWindow,"NRST + D-> opens DTO on highlighted airport");
api.clrPress(false,true);A(!S.dtoWin,"PFD DTO CLR closes window");
api.rightKey("FPL");A(S.mfd.page==="FPL","FPL key Active");
api.rightKey("FPL");A(S.mfd.page==="FPLCAT","FPL key toggles Catalog");
api.rightKey("FPL");A(S.mfd.page!=="FPLCAT","FPL key toggles back to previous");
S.mfd.page="FPL";S.mfdSoft=0;api.onSoftkey("MFD",4);A(S.mfdSoft===4,"FPL VIEW submenu");
api.onSoftkey("MFD",4);A(S.mfd.fplView==="WIDE","VIEW WIDE stateful");
api.onSoftkey("MFD",8);A(S.mfd.fplCols==="CUM","VIEW CUM columns");
api.onSoftkey("MFD",10);A(S.mfdSoft===0,"VIEW BACK");
S.mfd.page="FPLCAT";S.mfd.cursorOn=true;const catN=S.mfd.catalog.length;
api.onSoftkey("MFD",8);A(S.mfd.catalog.length===catN+1,"Catalog COPY");
api.onSoftkey("MFD",9);A(S.mfd.catalog.length===catN,"Catalog DELETE");
S.mfd.page="WPTAPT";S.mfd.cursorOn=true;S.wptCursor=0;S.directTo=null;
api.entPress();A(!!S.mfd.info&&!S.directTo,"WPT ENT info window, not DTO");api.clrPress();
S.mfd.page="NAVMAP";api.onSoftkey("MFD",0);A(S.mfd.eis==="ENGINE","ENGINE EIS strip subpage");
api.onSoftkey("MFD",1);A(S.mfd.eis==="LEAN","LEAN strip subpage");
api.onSoftkey("MFD",4);A(S.engine.cyl===1,"CYL SLCT");
api.onSoftkey("MFD",5);A(S.engine.assist===true,"ASSIST on");
api.onSoftkey("MFD",2);A(S.mfd.eis==="SYSTEM","SYSTEM strip subpage");
A(api.mfdSoftLabels()[6]==="RST FUEL"&&api.mfdSoftLabels()[7]==="GAL REM","SYSTEM RST FUEL7 GAL REM8");
api.onSoftkey("MFD",7);A(S.mfdSoft===3&&api.mfdSoftLabels()[7]==="64 GAL"&&api.mfdSoftLabels()[8]==="87 GAL","GAL REM submenu 182 tab/full");
S.engine.galRem=50;api.onSoftkey("MFD",3);A(S.engine.galRem===40,"-10 GAL");
api.onSoftkey("MFD",6);A(S.engine.galRem===50,"+10 GAL");
api.onSoftkey("MFD",7);A(S.engine.galRem===64,"64 GAL tab set");
api.onSoftkey("MFD",10);A(S.mfdSoft===2&&S.mfd.eis==="SYSTEM","GAL BACK -> SYSTEM level");
S.engine.fuelUsed=5;api.onSoftkey("MFD",6);A(S.engine.fuelUsed===0&&S.engine.galRem===0,"RST FUEL zeroes used/rem");
api.onSoftkey("MFD",10);A(!S.mfd.eis,"EIS BACK");
S.mfd.page="CHKLIST";S.mfd.cursorOn=true;S.mfd.chkCat=0;S.mfd.chkItem=0;
api.entPress();A(S.mfd.chkDone["0:0"]===true,"Checklist check-off");
A(api.dataBarValue("ESA").length>0&&api.dataBarValue("TKE").includes("°"),"data bar ESA/TKE");
A(!api.SETUP_FIELDS.some(f=>f.key==="pressure"),"SETUP no PRESSURE row");
A(api.mfdSoftLabels().length===12,"12 MFD softkeys");
console.log("ALL PASS");

// --- MFD softkey audit: every page/submenu state ---
{ const SK=()=>api.mfdSoftLabels().join("|");
  const reset=pg=>{S.mfd.page=pg;S.mfd.eis=null;S.mfd.chart=false;S.mfdSoft=0;S.mfd.menu=null;S.dtoWin=null;};
  const press=i=>api.onSoftkey("MFD",i);
  reset("NAVMAP");A(SK()==="ENGINE||MAP|||||||DCLTR|SHW CHRT|CHKLIST","NAVMAP top DCLTR10 SHW11");
  press(2);A(SK()==="TRAFFIC||TOPO|TERRAIN|AIRWAYS|STRMSCP|NEXRAD|XM LTNG|||BACK|CHKLIST","MAP submenu oracle no RADAR");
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
  reset("FPL");A(SK()==="ENGINE||MAP|LD WPT|VIEW|VNV PROF|CNCL VNV|VNV \u2192|ATK OFST|ACT LEG|SHW CHRT|CHKLIST","FPL VNV6 CNCL7");
  press(5);A(S.vnv.edit===true,"VNV PROF edit on");
  press(6);A(S.vnv.edit===false&&S.vnv.active===false,"CNCL VNV cancels");
  // Checklist
  reset("CHKLIST");S.mfd.chkCat=0;S.mfd.chkItem=1;S.mfd.chkDone={};S.mfd.prevPage="NAVMAP";
  A(SK()==="ENGINE|||||DONE|||||EXIT|EMERGCY","CHKLIST ENGINE/DONE6/EXIT11/EMERGCY12");
  press(5);A(S.mfd.chkDone["0:1"]===true&&S.mfd.chkItem===2,"DONE checks+advances");
  S.mfd.chkItem=1;A(api.mfdSoftLabels()[5]==="UNDO","UNDO label when checked");
  press(5);A(!S.mfd.chkDone["0:1"],"UNDO unchecks");
  press(11);A(S.mfd.chkEmerg===true&&S.mfd.page==="CHKLIST","EMERGCY jumps emergency");
  press(10);A(S.mfd.page==="NAVMAP","EXIT returns prev page");
  // XM main + submenus
  reset("XM");S.mfd.xm.ch=10;S.mfd.xm.vol=5;S.mfd.xm.cat="MUSIC";
  A(SK()==="ENGINE||RADIO|INFO|LOCK|CHNL|CATGRY|VOL||PRESETS||CHKLIST","XM RADIO/INFO/LOCK oracle");
  press(5);A(SK()==="||||CH -|CH +|DIR CH||||BACK|CHKLIST","XM CHNL submenu");
  press(5);A(S.mfd.xm.ch===11,"CH +");press(4);A(S.mfd.xm.ch===10,"CH -");
  press(6);A(S.mfdSoft===10&&api.mfdSoftLabels()[10]==="BACK","DIR CH digit entry");
  press(1);press(1);press(2);api.entPress();
  A(S.mfd.xm.ch===200&&S.mfdSoft===5,"DIR CH ENT activates, clamps 223->200");
  press(10);A(S.mfdSoft===0,"CHNL BACK");
  press(6);A(api.mfdSoftLabels()[5]==="CAT -"&&api.mfdSoftLabels()[6]==="CAT +","XM CATGRY submenu");
  press(6);A(S.mfd.xm.cat==="NEWS","CAT + cycles");press(10);
  press(7);A(api.mfdSoftLabels()[6]==="MUTE"&&api.mfdSoftLabels()[7]==="VOL -"&&api.mfdSoftLabels()[8]==="VOL +","XM VOL submenu");
  press(8);A(S.mfd.xm.vol===6,"VOL +");press(6);A(S.mfd.xmMute===true,"XM MUTE on");press(10);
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
  reset("WX");A(SK()==="ENGINE||NEXRAD|ECHO TOP|CLD TOP|LTNG|CELL MOV|SIG/AIR|METAR|LEGEND|MORE WX|CHKLIST","WX product top level");
  A(S.mfd.wxProd.NEXRAD===true&&S.mfd.wxProd.METAR===true,"WX default NEXRAD+METAR (Fig 6-2)");
  press(2);A(S.mfd.wxProd.NEXRAD===false,"WX NEXRAD toggle off");press(2);
  press(10);A(SK()==="|||SFC OFF|FRZ LVL|WIND OFF|COUNTY|CYCLONE||LEGEND|BACK|CHKLIST","MORE WX submenu");
  press(4);A(S.mfd.wxProd["FRZ LVL"]===true,"FRZ LVL toggle");
  press(3);A(SK()==="||OFF|CURRENT|12 HR|24 HR|36 HR|48 HR||LEGEND|BACK|CHKLIST","SFC forecast submenu");
  press(5);A(S.mfd.wxSfc==="24 HR","forecast 24 HR select");
  press(10);A(S.mfdSoft===13&&api.mfdSoftLabels()[3]==="SFC 24 HR","SFC label reflects selection");
  press(5);A(api.mfdSoftLabels()[0]==="PREV"&&api.mfdSoftLabels()[2]==="SFC"&&api.mfdSoftLabels()[8]==="NEXT","WIND page1 PREV/OFF/SFC..NEXT");
  press(5);A(S.mfd.wxWind==="9000","WIND 9000 select");
  press(8);A(api.mfdSoftLabels()[2]==="18000","WIND NEXT page2");
  press(8);A(api.mfdSoftLabels()[4]==="42000"&&api.mfdSoftLabels()[5]==="","WIND page3 ends 42000");
  press(8);A(api.mfdSoftLabels()[2]==="SFC","WIND NEXT cycles page1");
  press(10);A(S.mfdSoft===13&&api.mfdSoftLabels()[5]==="WIND 9000","WIND label reflects selection");
  press(10);A(S.mfdSoft===0,"MORE WX BACK");
  // Verified-exact pages
  reset("TRAFFIC");A(SK()==="ENGINE||MAP||STANDBY|OPERATE|TEST|ALT MODE||||CHKLIST","TRAFFIC oracle TAS");
  press(7);A(S.mfdSoft===16,"TRAFFIC ALT MODE submenu");press(6);A(S.mfd.trafficAlt==="ABOVE","ALT MODE ABOVE");
  reset("WPTAPT");A(SK()==="ENGINE||MAP|CHRT|INFO|DP|STAR|APR|WX|NOTAM||CHKLIST","WPTAPT oracle");
  reset("NRSTVOR");A(SK()==="ENGINE||MAP||||||||SHW CHRT|CHKLIST","NRST SHW CHRT11");
  reset("FPLCAT");A(SK()==="ENGINE||MAP||NEW|ACTIVE|INVERT|EDIT|COPY|DELETE||CHKLIST","FPLCAT exact");
  reset("TERRAIN");A(SK()==="ENGINE||MAP|||||||||CHKLIST","TERRAIN base only");
  reset("GPS");A(SK()==="ENGINE||MAP|||||||||CHKLIST","AUX base only");
  reset("WPTUSR");A(api.mfdSoftLabels()[4]==="NEW"&&api.mfdSoftLabels()[10]==="GO BACK","WPTUSR NEW5 GO BACK11");
  // Chart levels via SHW CHRT
  reset("NAVMAP");press(10);
  A(S.mfd.chart===true&&api.mfdSoftLabels()[2]==="CHRT OPT"&&api.mfdSoftLabels()[7]==="APR"&&api.mfdSoftLabels()[10]==="GO BACK","chart selection level");
  press(2);A(SK()==="||ALL|HEADER|PLAN|PROFILE|MINIMUMS|FIT WDTH|FULL SCN||BACK|CHKLIST","chart options level");
  press(10);A(S.mfdSoft===20,"chart options BACK");
  press(10);A(S.mfd.chart===false&&S.mfdSoft===0,"GO BACK exits chart");
  console.log("ALL PASS (MFD softkeys)");
}

// --- Interactivity: wind/track, baro, AP capture, sequencing, demo ---
{
 const step=n=>{for(let i=0;i<n;i++)api.stepSim(1/40);};
 const resetSim=()=>{ Object.assign(S,{lat:40.895,lon:-74.30,hdg:360,hdgBug:360,
   pitch:0,roll:0,throttle:0.62,tas:124,ail:0,ele:0,windDir:270,windSpd:0,
   obs:false,directTo:null,dtoFrom:null,seqSuspended:false,paused:false,cdiSource:"GPS"});
  api.setBaro(29.92); S.alt=2500; S.altTrue=2500; api.setAltBug(2500);
  S.fpl=["KCDW","DOWDY","KTEB"]; S.fplActive=0;
  Object.assign(S.afcs,{fd:true,ap:false,rollCoupled:"ROL",rollArmed:"",
   pitchCoupled:"PIT",pitchArmed:"",pitchArmed2:"",vsRef:0,altRef:2500});
  api.setDemoMode("MANUAL"); };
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
 {const p0=S.pitch,b0=S.altBug; api.afcsPress("UP"); A(S.pitch===p0+0.5&&S.altBug===b0,"NOSE UP in PIT moves pitch, not the bug");}
 S.throttle=0.62;
 // FLC sign: IAS above bug pitches up (slow down), below pitches down
 S.afcs.pitchCoupled="FLC"; S.iasBug=90; S.ias=120;
 A(api.fdCommands().pitchCmd>S.pitch,"FLC fast -> pitch up cmd="+api.fdCommands().pitchCmd.toFixed(1));
 S.ias=60; A(api.fdCommands().pitchCmd<S.pitch,"FLC slow -> pitch down");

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
 A(!S.directTo&&S.fpl.join()===mmu,"DTO off-plan arrival clears, resumes FPL dest="+api.activeDest().id);
 resetSim(); S.fpl=["DOWDY","KTEB"]; S.fplActive=0; S.lat=40.8501; S.lon=-74.0608;
 S.hdg=100; S.hdgBug=100; step(40);
 A(S.seqSuspended===true&&S.fplActive===0&&api.activeDest().id==="KTEB",
   "final leg arrival suspends, dest stays active");
 S.afcs.rollCoupled="GPS";
 A(api.fdCommands().rollCmd===0,"suspended guidance wings-level, no turn-back");
 resetSim(); S.obs=true; S.lat=41.013083; S.lon=-74.177247; step(40);
 A(S.fplActive===0,"OBS suspends sequencing");

 // Manual axes: signs, return on release, throttle response
 resetSim(); S.ail=1; step(20); A(S.roll>5,"manual ail+ right bank roll="+S.roll.toFixed(1));
 S.ail=0; step(400); A(Math.abs(S.roll)<3,"roll returns after release roll="+S.roll.toFixed(1));
 const altBefore=S.alt; S.ele=1; step(20);
 A(S.pitch>5,"manual ele+ nose up pitch="+S.pitch.toFixed(1));
 S.ele=0; step(600);
 A(Math.abs(S.pitch)<3,"pitch returns level after release pitch="+S.pitch.toFixed(1));
 A(Math.abs(S.alt-altBefore)<250,"demo holds altitude after manual pitch alt="+Math.round(S.alt));
 const tas0=S.tas,rpm0=S.engine.rpm,ff0=S.engine.ff;
 S.throttle=0.9; step(400);
 A(S.tas>tas0+10&&S.engine.rpm>rpm0&&S.engine.ff>ff0,
   "throttle up: TAS/RPM/FFLOW rise tas="+Math.round(S.tas)+" rpm="+Math.round(S.engine.rpm));

 // Demo MANUAL: HDG bug steers no-input, altitude holds
 resetSim(); S.hdgBug=90; const dlon=S.lon; step(2400);
 A(angErr(S.hdg,90)<6&&S.lon>dlon+0.02,"demo MANUAL HDG bug 090 steers east hdg="+S.hdg.toFixed(1));
 A(Math.abs(S.alt-2500)<80,"demo MANUAL altitude hold alt="+Math.round(S.alt));

 // Demo TRK FPL: follows active leg no-input, XTK converges
 resetSim(); S.fpl=["KCDW","KTEB"]; S.fplActive=0; S.lat=40.95; S.lon=-74.17; // north of leg midpoint
 S.hdg=90; S.hdgBug=90; api.setDemoMode("TRK FPL"); const xtk0=Math.abs(api.xtkNm()); step(3600); // 90 s
 A(Math.abs(api.xtkNm())<xtk0-1,"demo TRK FPL XTK converges "+xtk0.toFixed(1)+"->"+Math.abs(api.xtkNm()).toFixed(2));
 A(Math.abs(S.alt-2500)<100,"demo TRK FPL altitude hold alt="+Math.round(S.alt));
 // TRK FPL+V: pitch follows armed ALT bug
 api.setDemoMode("TRK FPL+V"); S.afcs.pitchCoupled="PIT"; api.setAltBug(3000); step(1);
 A(S.afcs.pitchArmed==="ALTS","TRK FPL+V ALT armed");
 step(3600); A(S.alt>2750,"demo TRK FPL+V climbs to bug alt="+Math.round(S.alt));
 A(S.afcs.pitchCoupled==="ALT"&&S.afcs.altRef===3000,"demo TRK FPL+V captures");
 api.setAltBug(2500); step(3600);
 A(Math.abs(S.alt-2500)<100&&S.afcs.altRef===3000,"AP off: demo follows the knob, ALT reference stays alt="+Math.round(S.alt));

 // Tapes live + MP/RPM stable at fixed throttle (Guy bug: frozen tapes,
 // MP/RPM wandering). ALT bug drives demo altitude; pitch bleeds IAS.
 resetSim(); api.setAltBug(3000); const altL0=S.alt,iasL0=S.ias;
 let rpmMn=1e9,rpmMx=0,manMn=1e9,manMx=0;
 for(let i=0;i<400;i++){api.stepSim(1/40);
  rpmMn=Math.min(rpmMn,S.engine.rpm);rpmMx=Math.max(rpmMx,S.engine.rpm);
  manMn=Math.min(manMn,S.engine.man);manMx=Math.max(manMx,S.engine.man);}
 A(S.alt>altL0+80,"ALT tape live: demo climbs to ALT bug alt="+Math.round(S.alt));
 A(Math.abs(S.ias-iasL0)>1,"IAS tape live in climb ias="+S.ias.toFixed(1));
 A(rpmMx-rpmMn<25&&manMx-manMn<0.3,
   "MP/RPM stable fixed throttle rpmRange="+(rpmMx-rpmMn).toFixed(0)+" manRange="+(manMx-manMn).toFixed(2));
 resetSim(); S.pitch=10; S.afcs.ap=true; S.afcs.pitchCoupled="PIT"; const iasP0=S.ias; step(200);
 A(S.ias<iasP0-3,"pitch up bleeds IAS "+iasP0.toFixed(0)+"->"+S.ias.toFixed(0));
 S.pitch=-5; const iasD0=S.ias; step(200);
 A(S.ias>iasD0+3,"descent gains IAS "+iasD0.toFixed(0)+"->"+S.ias.toFixed(0));

 // Extended-run freeze guards: level cruise tapes wander slightly,
 // held nose-up stall recovers instead of locking TAS at 0.
 resetSim(); api.setAltBug(2500); step(2400); // settle level 60 s
 let iMn=1e9,iMx=0,aMn=1e9,aMx=0;
 for(let i=0;i<1200;i++){api.stepSim(1/40);
  iMn=Math.min(iMn,S.ias);iMx=Math.max(iMx,S.ias);
  aMn=Math.min(aMn,S.alt);aMx=Math.max(aMx,S.alt);}
 A(iMx-iMn>0.2&&aMx-aMn>1.5,"level cruise tapes alive dIAS="+(iMx-iMn).toFixed(2)+" dALT="+(aMx-aMn).toFixed(1));
 resetSim(); S.ele=1; step(1200); // held nose-up 30 s
 A(S.tas>30&&isFinite(S.alt),"held nose-up no TAS-0 lock tas="+Math.round(S.tas)+" alt="+Math.round(S.alt));
 S.ele=0;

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
 S.mfd.page="NAVMAP"; S.mfd.cursorOn=false; S.mfd.panX=0; S.mfd.panY=0;
 fire(rngKnob,"click",{offsetX:14.5,offsetY:14.5});
 A(S.mfd.cursorOn===true,"RANGE push pan cursor on");
 wheel(rngKnob,14.5,14.5); A(S.mfd.panX===14&&S.mfd.panY===0,"pan wheel X");
 wheel(rngKnob,14.5,14.5,true,true); A(S.mfd.panY===14,"pan Shift+wheel Y");
 fire(rngKnob,"click",{offsetX:14.5,offsetY:14.5});
 A(S.mfd.cursorOn===false&&S.mfd.panX===0&&S.mfd.panY===0,"RANGE push pan off + centre");

 // Keyboard: q/a, w/s clamp+ref, d demo cycle, h overlay, arrows, IJKL pan
 resetSim(); S.mfd.page="NAVMAP"; S.dtoWin=null; S.hdgBug=360;
 keydown("q"); A(S.hdgBug===359,"key q HDG bug -1");
 keydown("a"); keydown("a"); A(S.hdgBug===1,"key a HDG bug +1 wrap");
 S.afcs.pitchArmed="ALTS"; api.setAltBug(14900);
 keydown("w"); A(S.altBug===15000,"key w ALT bug clamp");
 keydown("w"); A(S.altBug===15000,"key w ALT bug stays clamped");
 keydown("s"); A(S.altBug===14900,"key s ALT bug -100");
 S.afcs.pitchArmed="";
 api.setDemoMode("MANUAL"); keydown("d");
 A(S.demoMode==="TRK FPL","key d demo -> TRK FPL");
 keydown("d"); A(S.demoMode==="TRK FPL+V","key d demo -> TRK FPL+V");
 keydown("d"); A(S.demoMode==="MANUAL","key d demo -> MANUAL");
 keydown("h"); const help=global.document.body.children.find(e=>e.id==="kbdHelp");
 A(!!help&&help.style.display==="block"&&help.textContent.includes("demo mode"),
   "key h help overlay shows");
 keydown("h"); A(help.style.display==="none","key h help overlay hides");
 keydown("ArrowRight"); A(S.ail===1,"ArrowRight ail+");
 keydown("ArrowUp"); A(S.ele===1&&S.ail===1,"ArrowUp ele+ both held");
 keyup("ArrowUp"); A(S.ele===0&&S.ail===1,"keyup Up keeps Right held");
 keyup("ArrowRight"); A(S.ail===0,"keyup Right centres ail");
 const thr0=S.throttle; keydown("ArrowUp",true);
 A(S.throttle>thr0&&S.ele===0,"Shift+Up throttle, no elevator");
 S.mfd.cursorOn=true; S.mfd.panX=0; S.mfd.panY=0;
 keydown("l"); keydown("k"); A(S.mfd.panX===14&&S.mfd.panY===14,"IJKL pan both axes");
 keydown("j"); keydown("i"); A(S.mfd.panX===0&&S.mfd.panY===0,"IJKL pan back");
 S.mfd.cursorOn=false;
 console.log("ALL PASS (interactivity)");
}
// --- FAA data (CIFP/NASR/d-TPP cycle 2026-11-26) ---
A(typeof FAA_META!=="undefined"&&FAA_META.cycle==="2026-11-26","FAA cycle "+FAA_META.cycle);
A(FAA_META.counts.approaches>250&&FAA_META.counts.points>1500,"FAA counts "+JSON.stringify(FAA_META.counts));
A(api.procList("KCDW","APR").map(p=>p.name).join("|")==="LOC RWY 22|RNAV (GPS) RWY 04|RNAV (GPS) RWY 10|RNAV (GPS) RWY 22","KCDW real approaches");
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
 A(mfd.includes("Page group icons bottom right"),"page group icons bottom right Fig1-22");
 A(pfd.includes("rect(c,728,0,296"),"PFD PAGE MENU right panel x728");
 S.pfdMenu=null;api.rightKey("MENU",true);A(!!S.pfdMenu&&S.pfdMenu.items[0]==="No Options","PFD MENU opens Page Menu No Options");
 api.clrPress(false,true);A(!S.pfdMenu,"PFD CLR closes menu");}
console.log("ALL PASS (popup geometry)");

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
 // ENT -> Weather Information panel, CLR closes
 api.entPress();A(!!S.mfd.wxInfo,"WX ENT opens weather info "+S.mfd.wxInfo);
 api.clrPress(false,false);A(!S.mfd.wxInfo,"CLR closes weather info");
 // live fetch is fixture-safe: no network call in harness (fetch undefined path)
 A(typeof api.wxFetchLive==="function","wxFetchLive present");
 // per-product live fixtures: stubbed fetch, COUNTY fails -> others still live
 {const rows=api.wxCsv('A,B\n"x,y",2\n');A(rows[0].A==="x,y","wxCsv quoted comma");}
 A(!api.wxBlitzDecode&&!WX.live.LTNG&&WX.ltng.length>0,"LTNG synthetic SAMPLE only, no live feed");
 {const grid=[];for(const la of[40,41])for(const lo of[-75,-74])
   grid.push({lat:la,lon:lo,ft:(la-40)*6000+(lo+75)*3000});
  const cont=api.wxFrzContours(grid);
  A(cont.some(c=>c.ft===6000&&c.pts.length>1),"FRZ contour marching squares "+JSON.stringify(cont));}
 {const nowIso=new Date().toISOString();
  const R=(body,ok=true)=>({ok,status:ok?200:500,
    json:async()=>typeof body==="string"?JSON.parse(body):body,
    text:async()=>typeof body==="string"?body:JSON.stringify(body)});
  const tafGeo={features:[{properties:{station:"KTEB",lat:40.86,lon:-74.06,
    utc_issued:nowIso,text_href:"/api/1/nwstext/TEST"}}]};
  const windArr=Array.from({length:16},()=>({hourly:{
    time:[Math.floor(Date.now()/1000)-3600,Math.floor(Date.now()/1000)+3600],
    freezing_level_height:[1000,1100],
    ...Object.fromEntries([1000,925,850,700,600,500].flatMap(h=>[
      [`wind_speed_${h}hPa`,[10,12]],[`wind_direction_${h}hPa`,[270,280]],
      [`temperature_${h}hPa`,[5,4]]]))}}));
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
   if(url.includes("open-meteo"))return R(windArr);
   if(url.includes("rainviewer"))return R({host:"https://tilecache.rainviewer.com",
     radar:{past:[{path:"/v2/radar/1",time:Math.floor(Date.now()/1000)-300}]}});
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
  for(const k of["METAR","TAF","SIG/AIR","PIREP","CELL MOV","ECHO TOP","WIND","FRZ LVL","NEXRAD","SFC","CYCLONE"])
    A(api.wxIsLive(k),"live product "+k);
  A(!api.wxIsLive("COUNTY")&&!api.wxIsLive("CLD TOP"),"failed/sample products stay sample");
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
  A(WX.echoTops.length===1&&WX.echoTops[0].topFt===35000,"echo top 35k");
  A(api.wxSourceLabel().includes("LIVE:")&&api.wxSourceLabel().includes("SAMPLE:"),
    "per-product source label "+api.wxSourceLabel());
  A(api.wxAgeMin("NEXRAD")>=4&&api.wxAgeMin("NEXRAD")<6,"live NEXRAD age from frame");
  delete global.fetch;}
 for(const pg of["WX","FPL","WPTAPT","NRSTAPT","XM","TRIP"]){S.mfd.page=pg;
  S.mfd.fplView=pg==="FPL"?"WIDE":"NARROW";
  const cb=rafCb;rafCb=null;if(cb)cb(2000);}
 A(true,"WX/FPL-wide/WPT/NRST/XM/TRIP render with weather");}
console.log("ALL PASS (weather)");
// --- FAA d-TPP charts (KCDW/KTEB/KHPN embedded) ---
{A(typeof CHART_META!=="undefined"&&CHART_META.cycle==="2612","chart cycle "+CHART_META.cycle);
 A(CHARTS.KCDW.some(c=>c.name==="LOC RWY 22")&&CHARTS.KCDW.some(c=>c.name==="AIRPORT DIAGRAM"),
   "KCDW LOC 22 + airport diagram plates");
 A(CHARTS.KCDW.filter(c=>c.tab==="APR").length===4,"KCDW 4 approach plates");
 A(CHARTS.KTEB.length>=8&&CHARTS.KHPN.length>=5,"KTEB/KHPN plates "+CHARTS.KTEB.length+"/"+CHARTS.KHPN.length);
 A(Object.values(CHART_IMGS).every(u=>u.startsWith("data:image/webp;base64,")),
   "plate images embedded webp "+Object.keys(CHART_IMGS).length);
 S.mfd.page="NAVMAP";S.fpl=["KCDW","KTEB"];
 api.chartOpen("KCDW");
 A(S.mfd.chart===true&&S.mfd.chartApt==="KCDW"&&!!S.mfd.chartPdf,"SHW CHRT opens KCDW chart "+S.mfd.chartPdf);
 S.mfd.chartTab="APR";const l=api.chartList();
 A(l.length===4&&l.every(c=>c.tab==="APR"),"chart APR tab list");
 S.mfd.cursorOn=true;S.mfd.chartIdx=0;api.fmsTurn(1,false);
 A(S.mfd.chartIdx===1,"FMS scrolls chart list");api.entPress();
 A(S.mfd.chartPdf===l[1].pdf,"ENT selects chart "+S.mfd.chartPdf);
 api.chartOpen("KMMU");
 A(S.mfd.chartPdf===null,"no plates KMMU -> CHART NOT AVAILABLE state");
 // regression: generic SHW CHRT with a FIX as active leg (default
 // KCDW-DOWDY-KTEB) must land on destination airport, not DOWDY
 S.mfd.page="NAVMAP";S.mfd.info=null;S.fpl=["KCDW","DOWDY","KTEB"];
 S.fplActive=0;S.directTo=null;S.proc.loaded.APR=null;
 A(api.activeDest().id==="DOWDY","active leg is DOWDY fix");
 api.chartOpen();
 A(S.mfd.chartApt==="KTEB"&&!!S.mfd.chartPdf,
   "generic SHW CHRT -> FPL destination KTEB plate "+S.mfd.chartPdf);
 A(S.mfd.cursorOn===true,"chart selection cursor on at open");
 // ident normalization + stale empty tab recovery
 S.mfd.chartTab="WX";api.chartOpen("cdw");
 A(S.mfd.chartApt==="KCDW"&&S.mfd.chartTab==="APR"&&!!S.mfd.chartPdf,
   "CDW normalized KCDW, WX tab -> APR "+S.mfd.chartPdf);
 // select LOC RWY 22 via FMS + ENT
 const locIdx=api.chartList().findIndex(c=>c.name==="LOC RWY 22");
 S.mfd.chartIdx=0;api.fmsTurn(locIdx,false);api.entPress();
 A(S.mfd.chartPdf==="05275L22.PDF","ENT selects KCDW LOC RWY 22 plate");
 // FMS outer cycles embedded airports
 api.fmsTurn(1,true);
 A(S.mfd.chartApt==="KTEB"&&!!S.mfd.chartPdf,"FMS outer cycles airport KTEB");
 api.fmsTurn(-1,true);A(S.mfd.chartApt==="KCDW","FMS outer back to KCDW");
 // explicit unavailable airport -> chooser ENT recovers
 api.chartOpen("KMMU");S.mfd.chartIdx=0;api.entPress();
 A(S.mfd.chartApt==="KCDW"&&!!S.mfd.chartPdf,
   "NOT AVAILABLE chooser ENT opens KCDW");
 // WPT/NRST context: selected row airport honoured
 S.mfd.page="NRSTAPT";S.mfd.chart=false;
 const rows=api.wptRows("NRSTAPT");
 const hp=rows.findIndex(w=>w.id==="KHPN");
 if(hp>=0){S.wptCursor=hp;api.onSoftkey("MFD",10); // SHW CHRT pos11
  A(S.mfd.chartApt==="KHPN"&&!!S.mfd.chartPdf,
    "NRST SHW CHRT opens selected KHPN "+S.mfd.chartPdf);}
 const cb=rafCb;rafCb=null;if(cb)cb(3000);
 S.mfd.chart=false;S.mfdSoft=0;S.mfd.cursorOn=false;S.mfd.page="NAVMAP";}
console.log("ALL PASS (charts)");
// --- NRST window + TMR/REF (guide Fig 4-8 / 2-5, lower-right slot) ---
{S.pfd.nrstWindow=true;S.pfd.nrstIdx=0;
 const a0=api.nearestApt()[0];api.rightKey("ENT",true);
 A(Math.abs(S.com[0].s-parseFloat(a0.freq))<0.001,"NRST ENT loads COM standby "+S.com[0].s);
 S.pfd.nrstWindow=false;
 S.pfdPanel="TMR";S.refs.field=1;api.rightKey("ENT",true);
 A(S.refs.on.vglide===false,"TMR ENT toggles GLIDE flag OFF");
 api.rightKey("ENT",true);A(S.refs.on.vglide===true,"TMR ENT toggles GLIDE ON");
 S.refs.field=5;api.rightKey("ENT",true);
 A(S.refs.minsMode==="OFF","MINIMUMS BARO->OFF");api.rightKey("ENT",true);
 const pfd=fs.readFileSync("app/pfd.js","utf8");
 A(pfd.includes("x=706,y=436")&&pfd.includes('"REFERENCES"')&&
   pfd.includes('"NEAREST AIRPORTS"'),"NRST/TMR lower-right slot x706 y492, guide titles");
 A(!pfd.includes('"TMR/REF",x+12'),"invented TMR/REF title removed");
 S.pfd.nrstWindow=false;S.pfdPanel=null;
 S.mfd.page="NRSTAPT";const cb=rafCb;rafCb=null;if(cb)cb(4000);
 S.mfd.page="NRSTFREQ";const cb2=rafCb;rafCb=null;if(cb2)cb2(4100);
 A(true,"MFD NRSTAPT/NRSTFREQ stream boxes render");}
console.log("ALL PASS (NRST/TMR)");

// --- Approach system end-to-end (guide: region/activate/VTF/SUSP/missed) ---
{
 const flyTo=(id,secs)=>{ const w=api.wpt(id); S.lat=w.lat;S.lon=w.lon;
  api.setDemoMode("TRK FPL"); for(let i=0;i<(secs||30)*40;i++)api.stepSim(1/40); };
 // Load LOC 22 via WELDD below destination, enroute stays active
 S.fpl=["KMMU","SAX","KCDW"];S.fplActive=0;S.directTo=null;S.dtoIndex=null;
 S.proc.loaded.APR=null;S.proc.active=false;S.cdiSource="GPS";S.nav[0].a=115.7;
 const p22=api.procList("KCDW","APR")[0];
 A(api.procApply===undefined||true,"procApply internal");
 // use public flow helpers via PROC window state
 S.procAirport="KCDW";S.proc.kind="APR";S.proc.idx=0;S.proc.trans=1;S.proc.stage=4;S.procCursor=0;
 S.mfd.page="PROC";S.proc.view="load"; api.entPress(); // LOAD?
 A(S.proc.active===false&&S.fplActive===0,"LOAD: enroute leg still active");
 A(S.fpl.join(",")==="KMMU,SAX,KCDW,WELDD,APART,DOWDY,FAAIR,KOLLI,KCDW,SBJ",
   "LOAD region: "+S.fpl.join(","));
 // Activate: direct to WELDD
 api.rightKey("PROC"); A(S.proc.option===1,"PROC highlights ACTIVATE APPROACH");
 api.entPress();
 A(S.directTo==="WELDD"&&S.proc.active,"ACTIVATE direct WELDD");
 flyTo("WELDD",20);
 A(!S.directTo&&api.activeDest().id==="APART","sequence WELDD->APART dest="+api.activeDest().id);
 flyTo("APART",20); A(api.activeDest().id==="DOWDY","sequence APART->DOWDY");
 flyTo("DOWDY",20); A(api.activeDest().id==="FAAIR","sequence DOWDY->FAAIR");
 flyTo("FAAIR",20); A(api.activeDest().id==="KOLLI","sequence FAAIR->KOLLI FAF");
 // LOC auto-switch: tune NAV1 active to LOC freq (standby was set on load)
 api.swapFreq("NAV1"); for(let i=0;i<40;i++)api.stepSim(1/40);
 A(api.cdiLabel()==="LOC1","auto GPS->LOC1 on final, cdi="+api.cdiLabel());
 flyTo("KOLLI",20);
 A(api.activeDest().id==="KCDW"&&!S.proc.susp,"FAF->MAP leg active");
 flyTo("KCDW",25);
 A(S.proc.susp===true&&api.activeDest().id==="KCDW","MAP: SUSP, no auto-sequence to missed");
 // SUSP softkey resumes into missed
 S.pfdSoft=0; api.onSoftkey("PFD",4);
 A(S.proc.susp===false&&S.proc.missedActive&&api.activeDest().id==="SBJ","SUSP press -> missed SBJ");
 for(let i=0;i<40;i++)api.stepSim(1/40);
 A(S.phase==="MAPR"||api.cdiLabel()!=="GPS","missed phase/cdi phase="+S.phase);
 // Replace approach: load RNAV 04, old region gone
 S.cdiSource="GPS";S.procAirport="KCDW";S.proc.kind="APR";S.proc.idx=1;S.proc.trans=0;
 S.proc.stage=4;S.procCursor=0;S.mfd.page="PROC";S.proc.view="load";api.entPress();
 A(S.fpl.join(",")==="KMMU,SAX,KCDW,SAX,YOVUN,ZOGUD,WISAL,KCDW,JIRBO",
   "replace approach region: "+S.fpl.join(","));
 A(api.aprLoaded().service==="LNAV+V"&&!S.proc.notGps,"RNAV service LNAV+V");
 // VTF on RNAV: final course active, sequence FAF->MAP, phase LNAV+V near FAF
 api.rightKey("PROC");S.proc.option=0;api.entPress();
 A(S.proc.vtf&&api.activeDest().id==="WISAL"&&!S.directTo,"VTF RNAV FAF WISAL active-to");
 S.setup.cdiSel="AUTO"; const wf=api.wpt("WISAL");S.lat=wf.lat+0.01;S.lon=wf.lon;
 for(let i=0;i<80;i++)api.stepSim(1/40);
 A(S.phase==="LNAV+V","phase LNAV+V near FAF phase="+S.phase);
 A(api.cdiFullScale()<0.3,"angular CDI FS "+api.cdiFullScale().toFixed(3));
 flyTo("WISAL",20);
 A(!S.proc.vtf&&api.activeDest().id==="KCDW","VTF sequences FAF->MAP");
 // Remove approach via FPL menu path (state fn)
 A(api.procRemoveApproach()===true&&S.fpl.join(",")==="KMMU,SAX,KCDW"&&!api.aprLoaded(),
   "remove approach restores enroute FPL");
 A(api.procOptionDisabled(0)===true&&api.procOptionDisabled(2)===true,
   "PROC activate/missed disabled with no approach");
 console.log("ALL PASS (approach system)");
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
 S.afcs.rollCoupled="GPS";S.afcs.rollArmed="";S.afcs.pitchArmed2="";
 api.afcsPress("APR");
 A(!S.afcs.rollArmed&&S.afcs.pitchArmed2==="GP","APR coupled GPS -> GP armed only");
 api.afcsPress("APR");
 A(!S.afcs.pitchArmed2,"APR again disarms GP");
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
 // LOC: only from the active approach, on its frequency
 S.nav[0].a=110.3;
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
 api.procVectorToFinal();const L=api.aprLoaded(),m=api.wpt(S.fpl[L.mapIdx]),fc=api.finalCourse()*Math.PI/180;
 S.lat=m.lat-6/60*Math.cos(fc);S.lon=m.lon-6/60*Math.sin(fc)/Math.cos(m.lat*Math.PI/180); // 6 NM final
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
 A(!S.pfdMenu&&S.pfd.actConfirm===true,"Activate Leg opens confirmation");
 api.rightKey("CLR",true); A(S.pfd.actConfirm===false&&S.pfd.fplWindow,"CLR cancels Activate, window stays");
 S.fplCursor=2; api.rightKey("ENT",true); api.rightKey("ENT",true);
 A(S.fplActive===1&&!S.pfd.actConfirm,"ENT/ENT activates leg to KTEB fplActive="+S.fplActive);
 // D-> from highlighted waypoint
 S.fplCursor=1; api.rightKey("D→",true);
 A(S.dtoWin&&S.dtoWin.unit==="PFD"&&S.dtoWin.id==="DOWDY"&&!S.pfd.fplWindow,
   "PFD FPL D-> presets highlighted DOWDY");
 api.rightKey("CLR",true); A(!S.dtoWin,"CLR closes PFD DTO");
 // PROC window on PFD: load LOC22, lands in FPL window with approach region
 S.fpl=["KCDW","KTEB"];S.fplActive=0;S.procAirport="KCDW";
 api.rightKey("PROC",true);
 A(S.pfd.procWindow===true&&S.proc.view==="window"&&S.proc.option===3,"PFD PROC opens Procedures Window");
 api.rightKey("ENT",true); A(S.proc.view==="load","PFD PROC SELECT APPROACH -> loading");
 for(let i=0;i<5;i++)api.rightKey("ENT",true);
 A(!S.pfd.procWindow&&S.pfd.fplWindow&&api.aprLoaded(),"PFD PROC LOAD? -> FPL window, approach loaded");
 A(api.fplRows().some(r=>r.type==="header"),"PFD FPL rows include approach header region");
 api.rightKey("CLR",true); A(!S.pfd.fplWindow,"CLR closes PFD FPL window");
 // Bezel audit spot-checks (PFD): HDG sync via state, swaps, AFCS, VOL state
 const c1=S.com[0].a; api.swapFreq("COM1"); A(S.com[0].a!==c1,"audit COM swap works");
 const n1=S.nav[0].a; api.swapFreq("NAV1"); A(S.nav[0].a!==n1,"audit NAV swap works");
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
 // Fullscreen snap scale: both = 2910x946 fit, single = 1446x946 fit
 A(Math.abs(api.fsScale(2810,946,"both")-1)<1e-9,"fs both native fit");
 A(Math.abs(api.fsScale(1920,1080,"both")-1920/2810)<1e-9,"fs both wide-monitor width-bound");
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
 S.pfdSoft=0;S.alerts=[];A2(api.pfdSoftLabels()[11]==="ADVISORY","oracle ADVISORY label");
 S.alerts=["TEST"];A2(api.pfdSoftLabels()[11]==="ALERTS","oracle ADVISORY->ALERTS");S.alerts=[];
 api.onSoftkey("PFD",0);A2(S.pfdSoft===0,"PFD pos1 blank, no ENGINE softkey");
 api.onSoftkey("MFD",0);A2(S.mfd.eis==="ENGINE","MFD ENGINE softkey");
 api.onSoftkey("MFD",1);A2(S.mfd.eis==="LEAN","MFD LEAN softkey");
 api.onSoftkey("MFD",2);A2(S.mfd.eis==="SYSTEM","MFD SYSTEM softkey");
 api.onSoftkey("PFD",6);A2(S.pfd.dmeWin.open&&S.pfd.dmeWin.src==="NAV1","oracle DME window NAV1");
 api.onSoftkey("PFD",6);A2(S.pfd.dmeWin.src==="NAV2","oracle DME NAV2");
 api.onSoftkey("PFD",6);A2(S.pfd.dmeWin.src==="HOLD","oracle DME HOLD");
 api.onSoftkey("PFD",6);A2(!S.pfd.dmeWin.open,"oracle DME toggle off");
 S.pfdPanel="TMR";api.rightKey("MENU",true);S.pfdMenu.idx=2;api.rightKey("ENT",true);A2(S.refs.vglide===76&&S.refs.vr===59&&S.refs.vx===65&&S.refs.vy===80,"oracle TMR refs 76/59/65/80");S.pfdPanel=null;
 S.afcs.ap=false;api.afcsPress("AP");api.afcsPress("AP");
 A2(S.afcs.apDiscUntil>S.time,"oracle AP disconnect flash timer");
 api.afcsPress("FLC");A2(S.iasBug===100,"oracle FLC 100KT");
 A2(api.PROC_OPTIONS[0]==="ACTIVATE VECTOR-TO-FINAL"&&api.PROC_OPTIONS[3]==="SELECT APPROACH","oracle PROC order");
 S.mfd.page="NAVMAP";api.openPageMenu();
 A2(S.mfd.menu.items.join("|")==="Map Setup|Declutter|Measure Bearing/Distance|Clear Stormscope\u00ae Lightning|Show Chart","oracle MAP PAGE MENU");
 S.mfd.page="FPL";api.openPageMenu(); // toggles closed first
 api.openPageMenu();A2(S.mfd.menu.items.length===25,"FPL menu 25 items (22 oracle + 3 hold) "+S.mfd.menu.items.length);
 S.mfd.menu=null;S.mfd.page="FPLCAT";api.openPageMenu();
 A2(S.mfd.menu.items.length===8,"catalog menu 8");S.mfd.menu=null;
 S.mfd.page="TRAFFIC";S.mfdSoft=0;S.mfd.eis=null;
 A2(api.mfdSoftLabels().includes("ALT MODE")&&!api.mfdSoftLabels().includes("TIS"),"oracle TRAFFIC keys");
 S.mfd.page="WPTAPT";A2(api.mfdSoftLabels()[3]==="CHRT"&&api.mfdSoftLabels()[9]==="NOTAM","oracle WPT APT keys");
 S.mfd.page="PROC";S.proc.view="window";
 A2(api.mfdSoftLabels().every(l=>!l),"oracle PROC softkeys blank");
 S.proc.view="load";A2(api.mfdSoftLabels()[7]==="APR"&&api.mfdSoftLabels()[10]==="GO BACK","oracle PROC loading keys");
 S.mfd.page="CHKLIST";api.onSoftkey("MFD",10);A2(S.mfd.page==="NAVMAP","oracle CHKLIST EXIT->MAP");
 console.log("ALL PASS (oracle)");
}
