"use strict";
const unitsHost=document.getElementById("units");
// Belt-and-braces with the CSS user-select:none on #stage/#units:
// some browsers still start a selection/drag from bezel labels or
// keys, which then hijacks knob drag/scrolling. Kill both events
// in the bezel region only (page prose stays selectable).
if(unitsHost&&unitsHost.addEventListener)
 for(const ev of ["selectstart","dragstart"])
  unitsHost.addEventListener(ev,e=>{ if(e&&e.preventDefault)e.preventDefault(); });
["pfdUnit","mfdUnit"].forEach(id=>{const s=document.createElement("section");s.id=id;unitsHost.appendChild(s);});
const pctx=buildUnit("pfdUnit",true), mctx=buildUnit("mfdUnit",false);
const selAcft=document.getElementById("selAcft"); if(selAcft){
 for(const id in AIRCRAFT){const o=document.createElement("option");o.value=o.textContent=id;selAcft.appendChild(o);}
 selAcft.value=startAircraft(typeof location!=="undefined"?location.search:"");
 selAcft.onchange=()=>{setAircraft(selAcft.value);};}
const btnWx=document.getElementById("btnWx");
if(btnWx)btnWx.onclick=()=>{btnWx.textContent="WX …";
 wxFetchLive().then(ok=>{btnWx.textContent=ok?"WX LIVE":"WX sample";});};
document.getElementById("btnPause").onclick=()=>{S.paused=!S.paused;};
document.getElementById("btnAP").onclick=()=>afcsPress("AP");
document.getElementById("btnReset").onclick=()=>{setBaro(29.92);
 Object.assign(S,{lat:40.895,lon:-74.30,hdg:360,hdgBug:360,alt:2500,altTrue:2500,
  pitch:2,roll:0,throttle:0.62,altBug:3000,demoHdg:360,demoAlt:3000,seqSuspended:false});};
// Keyboard help overlay (web chrome, not a G1000 display): H toggles.
const helpEl=document.createElement("div"); helpEl.id="kbdHelp";
helpEl.style.cssText="display:none;position:fixed;right:12px;top:48px;z-index:50;"+
 "background:rgba(16,16,16,.92);color:#eee;border:1px solid #666;border-radius:6px;"+
 "padding:10px 14px;font:12px/1.7 monospace;white-space:pre";
helpEl.style.display="none";
if(document.body)document.body.appendChild(helpEl);
function renderHelp(){ helpEl.textContent=
 "KEYBOARD (H closes)\n"+
 "Arrows      pitch / roll (manual, AP off)\n"+
 "Shift+Up/Dn throttle\n"+
 "Q / A       HDG bug -/+  (steers demo in MANUAL)\n"+
 "W / S       ALT bug +100 / -100\n"+
 "D           demo mode: MANUAL / TRK FPL / TRK FPL+V\n"+
 "            now: "+S.demoMode+"\n"+
 "I J K L     pan map cursor (NAVMAP cursor on)\n"+
 "Enter/ENT   Esc/CLR   Del delete FPL leg\n"+
 "0-7         squawk digits on CODE page\n"+
 "Knobs: wheel/drag, outer ring vs inner disc,\n"+
 "Shift+wheel flips ring / pans Y on RANGE"; }
const arrowsDown=new Set();
function syncArrows(){ S.ail=(arrowsDown.has("ArrowRight")?1:0)-(arrowsDown.has("ArrowLeft")?1:0);
 S.ele=(arrowsDown.has("ArrowUp")?1:0)-(arrowsDown.has("ArrowDown")?1:0); }
window.addEventListener("keydown",e=>{
 if(!simStarted){ startSim(); return; } // first key starts; swallowed, no accidental input
 if(S.pfdSoft===4&&/^[0-7]$/.test(e.key)){onSoftkey("PFD",parseInt(e.key));return;}
 // FMS text entry: FPL edit buffer + DTO search (letters/digits), Enter=ENT, Escape/Backspace handling
 if(S.mfd.page==="FPL"&&/^[a-zA-Z0-9]$/.test(e.key)&&e.key.length===1){ S.fplEdit=(S.fplEdit+e.key.toUpperCase()).slice(0,5); return; }
 if(S.dtoWin&&/^[a-zA-Z0-9]$/.test(e.key)&&e.key.length===1){ S.dtoTyped=(S.dtoTyped+e.key.toUpperCase()).slice(0,5); const m=dtoMatches(S.dtoTyped)[0]; if(m)S.dtoWin.id=m.id; S.dtoWin.stage="edit"; return; }
 if(e.key==="Enter"){ if((S.dtoWin&&S.dtoWin.unit==="PFD")||S.pfd.fplWindow||S.pfd.procWindow)rightKey("ENT",true); else entPress(); return; }
 if(e.key==="Backspace"){ if(S.mfd.page==="FPL")S.fplEdit=S.fplEdit.slice(0,-1); if(S.dtoWin)S.dtoTyped=S.dtoTyped.slice(0,-1); return; }
 if(e.key==="Escape"){ clrPress(false,!!((S.dtoWin&&S.dtoWin.unit==="PFD")||S.pfd.fplWindow||S.pfd.procWindow)); return; }
 if(e.key==="Delete"&&S.mfd.page==="FPL"){ fplDelete(S.fplCursor); return; }
 if(S.mfd.page==="PROC"&&/^[a-zA-Z0-9]$/.test(e.key))return; // no text entry on PROC page; don't fall through to demo/help keys
 if(e.key.startsWith("Arrow")){
  if(e.shiftKey&&(e.key==="ArrowUp"||e.key==="ArrowDown"))
   S.throttle=clamp(S.throttle+(e.key==="ArrowUp"?0.02:-0.02),0,1);
  else { arrowsDown.add(e.key); syncArrows(); }
  if(e.preventDefault)e.preventDefault(); return; }
 const k=e.key.toLowerCase();
 if(k==="q")S.hdgBug=wrap360(S.hdgBug-1);
 else if(k==="a")S.hdgBug=wrap360(S.hdgBug+1);
 else if(k==="w")setAltBug(S.altBug+100);
 else if(k==="s")setAltBug(S.altBug-100);
 else if(k==="d"){ cycleDemoMode(); S.demoOverlayUntil=S.time+6; renderHelp(); }
 else if(k==="h"){ const show=helpEl.style.display==="none";
  helpEl.style.display=show?"block":"none"; if(show)renderHelp(); }
 else if(S.mfd.chart&&"ijkl".includes(k)){const m=mfdSoftInit();
  if(k==="i")m.chartPanY+=40; else if(k==="k")m.chartPanY-=40;
  else if(k==="j")m.chartPanX+=40; else m.chartPanX-=40; }
 else if(S.mfd.cursorOn&&(S.mfd.page==="NAVMAP"||S.mfd.page==="WX")&&"ijkl".includes(k)){
  if(k==="i")S.mfd.panY-=14; else if(k==="k")S.mfd.panY+=14;
  else if(k==="j")S.mfd.panX-=14; else S.mfd.panX+=14; }
});
window.addEventListener("keyup",e=>{ if(e.key.startsWith("Arrow")){arrowsDown.delete(e.key);syncArrows();} });

// --- Click-to-start + single-instance + visibility guard ---
// Old demo versions keep rendering in chat and burn CPU, so a fresh panel
// must do NO work on load: one static frame behind a "Click to start"
// overlay, no sim, no rAF chain, no instance claim, no live-WX fetch.
// Sim/render/claim/WX start only on explicit click or keypress. After
// that: newest started instance claims via BroadcastChannel (+localStorage
// heartbeat fallback); older instances stop sim+render and show a
// click-to-resume overlay. Hidden tabs and long-blurred windows also stop
// the rAF chain entirely. (Already-delivered old demo files predate this
// and cannot be retroactively stopped.)
const instId=Math.random().toString(36).slice(2)+Date.now().toString(36);
let instClaim=0,instSuperseded=false,instBlurredAt=0,rafRunning=false;
let simStarted=false,renderDirty=true,lastDrawAt=0,lastStatus="";
const instOverlay=document.createElement("div");
// Overlay covers the trainer panel only, NOT the whole page: a fixed
// full-page overlay intercepted the hero CTA click (button appeared
// dead — sim started behind it, no scroll). Hero/nav stay clickable.
instOverlay.style.cssText="display:block;position:absolute;inset:0;z-index:99;background:rgba(10,10,10,.55);"+
 "color:#eee;font:20px/1.6 sans-serif;text-align:center;padding-top:22vh;cursor:pointer;white-space:pre-line";
instOverlay.textContent="G1000 Trainer\nClick to start";
const trainerHost=document.getElementById("trainer");
const stageHost=document.getElementById("stage");
if(stageHost&&stageHost.appendChild)stageHost.appendChild(instOverlay);
else if(trainerHost&&trainerHost.appendChild)trainerHost.appendChild(instOverlay);
else if(document.body)document.body.appendChild(instOverlay);
let instBC=null;
try{ if(typeof BroadcastChannel!=="undefined"){ instBC=new BroadcastChannel("g1000-demo-instance");
 instBC.onmessage=e=>instanceHeard(e.data); if(instBC.unref)instBC.unref(); } }catch(_){ instBC=null; }
function instanceHeard(m){ if(!simStarted||!m||m.type!=="claim"||m.id===instId)return;
 if(m.ts>=instClaim){ instSuperseded=true;
  instOverlay.textContent="Paused \u2014 a newer G1000 instance is active. Click to resume here.";
  instOverlay.style.display="block"; } }
function instanceClaim(){ if(!simStarted){ startSim(); return; }
 instClaim=Date.now(); instSuperseded=false;
 instOverlay.style.display="none";
 const m={type:"claim",id:instId,ts:instClaim};
 try{ if(instBC)instBC.postMessage(m); }catch(_){}
 try{ if(typeof localStorage!=="undefined")localStorage.setItem("g1000-demo-instance",JSON.stringify(m)); }catch(_){}
 renderDirty=true; startFrame(); }
function startSim(){ const first=!simStarted; simStarted=true;
 instanceClaim();
 if(first&&typeof wxStartLive==="function")wxStartLive(); }
instOverlay.onclick=()=>startSim();
// Hero CTA (public chrome): start the sim AND scroll to the panel.
// Without this it was a bare #trainer anchor under the overlay.
const btnStart=document.getElementById("btnStart");
if(btnStart)btnStart.onclick=e=>{ if(e&&e.preventDefault)e.preventDefault();
 startSim();
 if(trainerHost&&trainerHost.scrollIntoView)trainerHost.scrollIntoView({behavior:"smooth",block:"start"}); };
if(typeof window!=="undefined"&&window.addEventListener){
 window.addEventListener("storage",e=>{ if(e.key==="g1000-demo-instance"&&e.newValue)
  try{instanceHeard(JSON.parse(e.newValue));}catch(_){} });
 window.addEventListener("blur",()=>{instBlurredAt=Date.now();});
 window.addEventListener("focus",()=>{instBlurredAt=0;startFrame();}); }
if(document.addEventListener){ document.addEventListener("visibilitychange",()=>{
  if(!document.hidden)startFrame(); });
 // Any interaction marks the displays dirty so a paused sim still redraws
 // on knob/button/key input (see frame()).
 for(const ev of ["pointerdown","pointerup","wheel","keydown","click","input","change"])
  document.addEventListener(ev,()=>{renderDirty=true;},true); }
function instancePaused(){ return !!(!simStarted||instSuperseded||document.hidden||
 (instBlurredAt&&Date.now()-instBlurredAt>60000)); }
function statusText(){ return `IAS ${Math.round(S.ias)} ALT ${Math.round(S.alt)} HDG ${Math.round(S.hdg)} TRK ${Math.round(S.trk)} AP ${S.afcs.ap?S.afcs.rollCoupled+"/"+S.afcs.pitchCoupled:"off"} DEMO ${S.demoMode} THR ${Math.round(S.throttle*100)}% XPDR ${S.xpdr.mode} ${String(S.xpdr.code).padStart(4,"0")}`; }
let last=null;
function frame(now){ rafRunning=false;
 if(instancePaused()){ last=null; return; } // chain stops; resume via claim/focus/visibility
 // dt from rAF timestamps only: mixing performance.now() (set in
 // startFrame) with rAF time can go negative when rAF lags (headless /
 // throttled panels) and the sim then never steps.
 const dt=last==null?0:Math.min(0.1,Math.max(0,(now-last)/1000)); last=now;
 stepSim(dt); // 40 Hz sim substeps inside
 // Idle-render reduction: cap redraws at ~30 fps while running; while
 // paused (state static) redraw only on interaction or 1 s clock tick.
 const due=S.paused?(renderDirty||now-lastDrawAt>=1000):(renderDirty||now-lastDrawAt>=33);
 if(due){ drawPFD(pctx); drawMFD(mctx); lastDrawAt=now; renderDirty=false;
  const st=statusText();
  if(st!==lastStatus){ lastStatus=st; document.getElementById("status").textContent=st; } }
 startFrame(); }
function startFrame(){ if(rafRunning||instancePaused())return;
 rafRunning=true; requestAnimationFrame(frame); }
// Static first frame only \u2014 no sim step, no rAF, no claim until start.
drawPFD(pctx); drawMFD(mctx);
document.getElementById("status").textContent=lastStatus=statusText();

// --- Fullscreen snap (dogfood Dec 21) ---
// Stage goes fullscreen; units scale to fill screen, no scroll.
// Modes: both (PFD+MFD adjacent, wide monitor), pfd, mfd single snap.
const FS_UNIT_W=1446,FS_UNIT_H=946,FS_GAP=18;
const FS_TRIM=50; // dual: clip empty outer bezel margins, scale up
function fsScale(vw,vh,mode){ const w=mode==="both"?FS_UNIT_W*2+FS_GAP-FS_TRIM*2:FS_UNIT_W;
 return Math.min(vw/w,vh/FS_UNIT_H); }
let fsMode="both";
function fsActive(){ return !!(document.fullscreenElement===stageHost||
 (stageHost&&stageHost.classList&&stageHost.classList.contains("fs-fallback"))); }
function fsLayout(){ if(!stageHost||!fsActive())return;
 const vw=window.innerWidth||FS_UNIT_W,vh=window.innerHeight||FS_UNIT_H;
 const sc=fsScale(vw,vh,fsMode);
 const w=(fsMode==="both"?FS_UNIT_W*2+FS_GAP-FS_TRIM*2:FS_UNIT_W)*sc,h=FS_UNIT_H*sc;
 const pfdU=document.getElementById("pfdUnit"),mfdU=document.getElementById("mfdUnit");
 if(pfdU)pfdU.style.display=fsMode==="mfd"?"none":"block";
 if(mfdU)mfdU.style.display=fsMode==="pfd"?"none":"block";
 for(const u of[pfdU,mfdU])if(u)u.style.transform=""; // mobile transform off in FS
 unitsHost.style.width=(fsMode==="both"?FS_UNIT_W*2+FS_GAP:FS_UNIT_W)+"px";
 unitsHost.style.height=FS_UNIT_H+"px";
 for(const u of[pfdU,mfdU])if(u)u.style.clipPath=fsMode==="both"?`inset(0 ${FS_TRIM}px 0 ${FS_TRIM}px)`:"";
 unitsHost.style.transform=`translate(${(vw-w)/2-(fsMode==="both"?FS_TRIM*sc:0)}px,${(vh-h)/2}px) scale(${sc})`;
 const bar=document.getElementById("fsBar");
 if(bar&&bar.querySelectorAll)bar.querySelectorAll("button[data-fs]").forEach(b=>
  b.classList.toggle("on",b.dataset.fs===fsMode)); }
function fsRestore(){ const pfdU=document.getElementById("pfdUnit"),mfdU=document.getElementById("mfdUnit");
 for(const u of[pfdU,mfdU])if(u){u.style.display="";u.style.transform="";u.style.clipPath="";}
 unitsHost.style.width="";unitsHost.style.height="";unitsHost.style.transform="";
 if(document.body&&document.body.classList)document.body.classList.remove("fs-active");
 if(window.dispatchEvent&&typeof Event!=="undefined")
  window.dispatchEvent(new Event("resize")); } // mobile layout re-runs
function fsEnter(mode){ if(mode)fsMode=mode; startSim();
 if(!stageHost)return;
 if(document.body&&document.body.classList)document.body.classList.add("fs-active");
 const done=()=>fsLayout();
 if(stageHost.requestFullscreen){ const pr=stageHost.requestFullscreen();
  if(pr&&pr.then)pr.then(done).catch(()=>{stageHost.classList.add("fs-fallback");done();});
  else done(); }
 else { stageHost.classList.add("fs-fallback"); done(); } }
function fsExit(){ if(stageHost&&stageHost.classList)stageHost.classList.remove("fs-fallback");
 if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen();
 else fsRestore(); }
const btnFull=document.getElementById("btnFull");
if(btnFull)btnFull.onclick=()=>fsActive()?fsExit():fsEnter("both");
const fsBar=document.getElementById("fsBar");
if(fsBar&&fsBar.querySelectorAll)fsBar.querySelectorAll("button[data-fs]").forEach(b=>{
 b.onclick=()=>{ if(b.dataset.fs==="exit")fsExit();
  else { fsMode=b.dataset.fs; fsLayout(); } }; });
if(document.addEventListener)document.addEventListener("fullscreenchange",()=>{
 if(fsActive()){ if(document.body&&document.body.classList)
   document.body.classList.add("fs-active"); fsLayout(); }
 else fsRestore(); });
if(window.addEventListener)window.addEventListener("resize",()=>{ if(fsActive())fsLayout(); });
window.__G1000={AIRCRAFT,startAircraft,checklistText,placeMapLabels,mapWpts,drawMapSymbol,fsScale,fsEnter,fsExit,fsLayout,get fsMode(){return fsMode;},S,MAP_DATA:(typeof MAP_DATA!=="undefined"?MAP_DATA:null),airspaceNear,ringContains,airspaceVisible,wpt,WPTS,PROCDB,SETUP_FIELDS,afcsPress,swapFreq,stepFreq,stepSim,cdiDev,activeDest,onSoftkey,fplAdd,fplDelete,activateLeg,dtoActivate,procLoad,setupCycle,nearest,dtoMatches,legStats,rightKey,entPress,clrPress,fmsTurn,RANGE_STEPS,drumOffset,dtoCancel,procCycleAirport,procOpen,procEnt,procTurn,procChooseOption,procActivateApproach,procVectorToFinal,procMissed,procRemoveApproach,suspPress,fplRows,aprLoaded,finalCourse,procOptionDisabled,procList,procSel,wptSearch,nrstSelect,fplInsertTyped,setAircraft,vnvCalc,vnvAdjust,vnvCycleField,vnvCancel,U,dispAngle,nearestApt,profileSave,profileLoad,profileNext,clockStrings,cdiFullScale,dataBarValue,stepFreq,openDtoWindow,openPageMenu,menuChoose,wptRows,chkToggle,CHECKLIST,mfdSoftLabels,pfdSoftLabels,PFD_SOFT,PROC_OPTIONS,cdiLabel,cdiCycle,vertDev,dtkLeg,toFrom,noseAdjust,afcsCapture,setBaro,setAltBug,setDemoMode,cycleDemoMode,DEMO_MODES,fdCommands,xtkNm,sequenceCheck,demoCommands,baroOffset,WX,wxFetchLive,wxCsv,wxFrzContours,wxBlitzDecode:(typeof wxBlitzDecode!=="undefined"?wxBlitzDecode:undefined),wxParseSfc,wxParseGairmet,wxMarkLive,wxIsLive,wxSourceLabel,wxLiveProducts,windAloft,legWind,parseMetar,metarCat,wxAgeMin,wxExpired,chartOpen,chartList,instanceHeard,instanceClaim,instancePaused,startSim,get simStarted(){return simStarted;},get instanceSuperseded(){return instSuperseded;}};
