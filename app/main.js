"use strict";
const unitsHost=document.getElementById("units");
// Belt-and-braces with the CSS user-select:none on #stage/#units:
// some browsers still start a selection/drag from bezel labels or
// keys, which then hijacks knob drag/scrolling. Kill both events
// in the bezel region only (page prose stays selectable).
if(unitsHost&&unitsHost.addEventListener)
 for(const ev of ["selectstart","dragstart"])
  unitsHost.addEventListener(ev,e=>{ if(e&&e.preventDefault)e.preventDefault(); });
["pfdUnit","centreUnit","mfdUnit"].forEach(id=>{const s=document.createElement("section");s.id=id;unitsHost.appendChild(s);}); // audio panel between the GDUs [guide sec.1]
function drawUnit(c,draw){ fitCanvas(c); const k=c.canvas&&c.canvas.width?c.canvas.width/1024:1;
 c.save();c.scale(k,k);draw(c);c.restore(); }
const pctx=buildUnit("pfdUnit",true); buildCentrePanel("centreUnit"); const mctx=buildUnit("mfdUnit",false);
const selAcft=document.getElementById("selAcft"); if(selAcft){
 for(const id in AIRCRAFT){const o=document.createElement("option");o.value=o.textContent=id;selAcft.appendChild(o);}
 selAcft.value=startAircraft(typeof location!=="undefined"?location.search:"");
 selAcft.onchange=()=>{setAircraft(selAcft.value);buildFailPanel();buildQuadrant();};}

// Instructor Failures panel: checkboxes grouped; engine sensors from
// the selected type's gauges, rebuilt on aircraft change.
const FAIL_LABELS={ahrs:"AHRS (attitude)",magnetometer:"Magnetometer",
 adc:"ADC (air data)",oat:"OAT probe",gia1:"GIA 1 (COM/NAV/GPS 1)",
 gia2:"GIA 2 (COM/NAV/GPS 2)",com1:"COM 1",com2:"COM 2",nav1:"NAV 1",
 nav2:"NAV 2",gs1:"Glideslope 1",gs2:"Glideslope 2",gps1:"GPS 1",gps2:"GPS 2",sbas:"SBAS (WAAS)",
 xpdr:"Transponder",gea:"GEA (all engine)",oilP:"Oil pressure",
 oilT:"Oil temperature",cht:"CHT (all cylinders)",egt:"EGT (all cylinders)",
 ff:"Fuel flow",rpm:"Tachometer (RPM)",man:"Manifold pressure",
 fuelL:"Fuel quantity L",fuelR:"Fuel quantity R",vac:"Vacuum",
 volts:"Volts",amps:"Amps",afcsPitch:"AFCS pitch axis",
 afcsRoll:"AFCS roll axis",pfdDisplay:"PFD display",mfdDisplay:"MFD display"};
const failLabel=n=>FAIL_LABELS[n]||n.replace(/^(cht|egt)(\d)$/,
 (m,k,i)=>(k==="cht"?"CHT":"EGT")+" cylinder "+i);
const FAIL_GROUPS=[["Air data / attitude",["ahrs","magnetometer","adc","oat"]],
 ["Radios / GPS",["gia1","gia2","com1","com2","nav1","nav2","gs1","gs2","gps1","gps2","sbas","xpdr"]],
 ["Engine / electrical",["gea","oilP","oilT","cht","egt","ff","rpm","man","fuelL","fuelR","vac","volts","amps"]],
 ["AFCS / displays",["afcsPitch","afcsRoll","pfdDisplay","mfdDisplay"]]];
function buildFailPanel(){
 const host=document.getElementById("failGroups");if(!host)return;
 host.innerHTML="";
 const vals=new Set();for(const g of Object.values(acft().gauges)){
  if(g.value)vals.add({chts:"cht",egts:"egt"}[g.value]||g.value);
  for(const v of g.values||[])vals.add(v);}
 for(const[title,names]of FAIL_GROUPS){
  let names2=title.startsWith("Engine")?names.filter(n=>n==="gea"||vals.has(n)):names;
  if(title.startsWith("Engine")){ // per-cylinder probes, fitted count only
   for(const k of["cht","egt"])if(vals.has(k))
    for(let i=1;i<=acft().cylinders;i++)names2.push(k+i);}
  if(!names2.length)continue;
  const fs=document.createElement("fieldset"),lg=document.createElement("legend");
  lg.textContent=title;fs.appendChild(lg);
  for(const n of names2){const lab=document.createElement("label");
   const cb=document.createElement("input");cb.type="checkbox";cb.checked=!!S.fail[n];
   cb.onchange=()=>{setFail(n,cb.checked);renderDirty=true;};
   lab.appendChild(cb);lab.appendChild(document.createTextNode?document.createTextNode(" "+failLabel(n)):cb);fs.appendChild(lab);}
  host.appendChild(fs);}}
buildFailPanel();
// Instructor panel: floating window toggled from the header, so
// instructor controls sit off the panel until wanted (and remain
// reachable in fullscreen, being inside #stage).
let instrOpen=false;
function setInstructor(open){ instrOpen=!!open;
 const p=document.getElementById("instrPanel");
 if(p)p.hidden=!instrOpen;
 const b=document.getElementById("btnInstr");
 if(b&&b.setAttribute)b.setAttribute("aria-expanded",instrOpen?"true":"false");
 return instrOpen; }
const btnInstr=document.getElementById("btnInstr");
if(btnInstr)btnInstr.onclick=()=>setInstructor(!instrOpen);
const btnInstrClose=document.getElementById("btnInstrClose");
if(btnInstrClose)btnInstrClose.onclick=()=>setInstructor(false);

// Engine quadrant (web chrome): black throttle, blue prop where a
// constant-speed propeller is fitted, red mixture. Drag, wheel, or
// focus + arrows/Home/End; full forward is up. Values are S.throttle /
// S.prop / S.mixture (0-1), so keyboard, GA and host pokes all agree.
const LEVER_META={throttle:{name:"THROTTLE",get:()=>S.throttle,set:v=>S.throttle=v},
 prop:{name:"PROP",get:()=>S.prop??1,set:v=>S.prop=v},
 mixture:{name:"MIXTURE",get:()=>S.mixture??1,set:v=>S.mixture=v},
 cowlFlaps:{name:"COWL FLAPS",get:()=>S.cowlFlaps??0,set:v=>S.cowlFlaps=v}};
const leverFitted=l=>l==="cowlFlaps"?!!acft().cowlFlaps:hasLever(l);
let leverEls={};
function leverValueText(l){ const v=LEVER_META[l].get();
 if(l==="cowlFlaps")return v<0.02?"CLOSED":v>0.98?"OPEN":Math.round(v*100)+"% OPEN";
 return l==="prop"&&propRpmSel()!=null?Math.round(propRpmSel())+" RPM":Math.round(v*100)+"%"; }
function setLever(l,v){ if(!leverFitted(l))return false;
 v=clamp(v,0,1);
 if(l==="cowlFlaps")v=Math.round(v*8)/8; // detent ticks in the slot
 LEVER_META[l].set(v); syncQuadrant(); renderDirty=true; return true; }
// Discrete steps (keys, wheel) on the cowl lever move one detent:
// a 0.02/0.05 step snapped straight back to the current eighth, so
// ;/' , the wheel and the arrow keys could never move it at all
// and the CHTs never answered. Dragging still sets an absolute
// position, snapped to the nearest detent by setLever.
function stepLever(l,d){ if(l==="cowlFlaps")d=Math.sign(d)/8;
 return setLever(l,LEVER_META[l].get()+d); }
function syncQuadrant(){ for(const l in leverEls){ const e=leverEls[l],v=LEVER_META[l].get();
  e.knob.style.bottom=(8+v*116)+"px";
  // Push/pull knobs: pushed in (full forward) reads smaller/flatter,
  // pulled out toward the pilot reads larger.
  e.knob.style.transform="translate(-50%,50%) scale("+(1.08-0.16*v).toFixed(3)+")";
  e.val.textContent=leverValueText(l);
  if(e.root.setAttribute){e.root.setAttribute("aria-valuenow",String(Math.round(v*100)));
   e.root.setAttribute("aria-valuetext",leverValueText(l));} } }
function buildQuadrant(){ const host=document.getElementById("quadrant"); if(!host)return;
 host.innerHTML=""; if(Array.isArray(host.children))host.children.length=0; leverEls={};
 for(const l of [...leverList(),...(acft().cowlFlaps?["cowlFlaps"]:[])]){ const meta=LEVER_META[l];
  const root=document.createElement("div"); root.className="lever lever-"+l;
  root.tabIndex=0; root.title=meta.name+" push/pull knob — drag, wheel, or arrow keys (full forward up / pushed in)";
  if(root.setAttribute){root.setAttribute("role","slider");
   root.setAttribute("aria-label",meta.name+" lever");
   root.setAttribute("aria-valuemin","0");root.setAttribute("aria-valuemax","100");}
  const track=document.createElement("div"); track.className="lever-track";
  const knob=document.createElement("div"); knob.className="lever-knob";
  track.appendChild(knob);
  if(l==="cowlFlaps"){ // reference: OPEN top, CLOSED bottom, detent ticks
   for(let i=0;i<=8;i++){const t=document.createElement("div");
    t.className="cowl-tick"+(i%4===0?" long":"");
    t.style.bottom=(8+i*116/8)+"px";track.appendChild(t);}
   for(const[txt,cls]of[["OPEN","cowl-open"],["CLOSED","cowl-closed"]]){
    const lab=document.createElement("div");lab.className=cls;
    lab.textContent=txt;track.appendChild(lab);} }
  const name=document.createElement("div"); name.className="lever-name"; name.textContent=meta.name;
  const val=document.createElement("div"); val.className="lever-val";
  root.appendChild(track);root.appendChild(name);root.appendChild(val);
  const fromEvent=e=>{ const r=track.getBoundingClientRect?track.getBoundingClientRect():null;
   if(!r||!r.height)return; setLever(l,1-(e.clientY-r.top-8)/(r.height-16)); };
  let drag=false;
  root.addEventListener("pointerdown",e=>{drag=true;
   if(root.setPointerCapture&&e.pointerId!==undefined)root.setPointerCapture(e.pointerId);
   fromEvent(e); if(e.preventDefault)e.preventDefault();});
  root.addEventListener("pointermove",e=>{if(drag)fromEvent(e);});
  const end=()=>drag=false;
  root.addEventListener("pointerup",end);root.addEventListener("pointercancel",end);
  root.addEventListener("wheel",e=>{stepLever(l,e.deltaY<0?0.02:-0.02);
   if(e.preventDefault)e.preventDefault();});
  root.addEventListener("keydown",e=>{ const step=e.shiftKey?0.1:0.02;
   const d={ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step,
    PageUp:0.1,PageDown:-0.1}[e.key];
   if(d!==undefined)stepLever(l,d);
   else if(e.key==="Home")setLever(l,1);
   else if(e.key==="End")setLever(l,0);
   else return;
   if(e.preventDefault)e.preventDefault();
   if(e.stopPropagation)e.stopPropagation(); });
  host.appendChild(root); leverEls[l]={root,knob,val}; }
 syncQuadrant(); }
buildQuadrant();
// Instructor sim rate: web chrome only (package step() is host-clocked
// and unaffected). Rate scales wall-clock dt before stepSim; the sim
// itself always integrates at fixed 40 Hz substeps, so physics/AP
// behaviour at 8x is the 1x trajectory replayed faster, not a coarser
// integration. Chunked at 0.25 s so stepSim's 10-substep cap can never
// silently truncate a fast frame (0.1 s wall x 8 = 0.8 s sim).
const SIM_RATES=[1,2,4,8]; let simRate=1;
function setSimRate(r){ if(!SIM_RATES.includes(r))return false;
 simRate=r; const sel=document.getElementById("selRate");
 if(sel)sel.value=String(r); renderDirty=true; return true; }
function stepSimRate(dt){ let rem=dt*simRate;
 while(rem>1e-9){ const chunk=Math.min(rem,0.25); stepSim(chunk); rem-=chunk; } }
const selRate=document.getElementById("selRate");
if(selRate)selRate.onchange=()=>setSimRate(parseInt(selRate.value,10));
const btnWx=document.getElementById("btnWx");
if(btnWx)btnWx.onclick=()=>{btnWx.textContent="WX …";
 wxFetchLive().then(ok=>{btnWx.textContent=ok?"WX LIVE":"WX sample";});};
document.getElementById("btnPause").onclick=()=>{S.paused=!S.paused;};
document.getElementById("btnAP").onclick=()=>afcsPress("AP");
document.getElementById("btnReset").onclick=()=>{setBaro(29.92);
 Object.assign(S,{lat:40.895,lon:-74.30,hdg:360,hdgBug:360,alt:2500,altTrue:2500,
  pitch:2,roll:0,throttle:0.62,prop:acft().propDefault??1,mixture:1,cowlFlaps:0,altBug:3000,demoHdg:360,demoAlt:3000,seqSuspended:false});syncQuadrant();};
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
 "Shift+Up/Dn throttle\n"+"Shift+L/R   mixture lean / enrich\n"+"[ / ]       prop RPM down / up\n"+"; / '       cowl flaps close / open (182)\n"+
 "Q / A       HDG bug -/+  (steers demo in MANUAL)\n"+
 "W / S       ALT bug +100 / -100\n"+
 "D           demo mode: MANUAL / TRK FPL / TRK FPL+V\n"+
 "G           GA go-around switch (throttle)\n"+
 "C (hold)    CWS: hand-fly, release re-engages\n"+
 "X           AP DISC: disconnect autopilot\n"+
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
 const procAptField=()=>S.proc.view==="load"&&S.proc.stage===0?S.pfd.procWindow?"PFD":S.mfd.page==="PROC"&&!S.pfd.fplWindow?"MFD":"":"";
 if(S.proc.chan&&/^[0-9]$/.test(e.key)){const ch=S.proc.chan;ch.text=ch.text.slice(0,ch.pos)+e.key;ch.pos=Math.min(ch.text.length,4);return;}
 if(S.num&&(/^[0-9]$/.test(e.key)||S.num.key==="name"&&/^[a-zA-Z /-]$/.test(e.key))){numType(e.key.toUpperCase());return;}
 const onPfd=!!(S.dtoWin&&S.dtoWin.unit==="PFD"||S.pfd.fplWindow||S.pfd.procWindow||fmsWin("PFD"));
 if(/^[a-zA-Z0-9]$/.test(e.key)&&!S.wpe&&!S.dtoWin)wptKey();
 if((/^[a-zA-Z0-9]$/.test(e.key)||e.key===" "&&S.wpe&&S.wpe.fac)&&(S.wpe||S.dtoWin||S.pfd.fplWindow||S.mfd.page==="FPL"||S.mfd.page==="FPLCAT"&&S.mfd.catEdit||procAptField())){
  if(!S.wpe&&!S.dtoWin&&procAptField())wpeOpen(procAptField(),1,"PROC");
  if(!S.wpe){const pfd=S.dtoWin?S.dtoWin.unit==="PFD":S.pfd.fplWindow; S.fmsUnit=pfd?"PFD":"MFD"; if(!S.dtoWin&&S.fplHead!=null)return; wpeOpen(pfd?"PFD":"MFD",1,S.dtoWin?"DTO":!pfd&&S.mfd.page==="FPLCAT"?"CAT":"FPL");}
  wpeType(e.key.toUpperCase()); return; }
 if(e.key==="Enter"){ if(onPfd)rightKey("ENT",true); else entPress(); return; }
 if(e.key==="Backspace"){ if(S.wpe)wpeBack(); return; }
 if(e.key==="Escape"){ clrPress(false,onPfd); return; }
 if(e.key==="Delete"&&(S.mfd.page==="FPL"||S.pfd.fplWindow)){ S.fmsUnit=S.pfd.fplWindow?"PFD":"MFD"; fplClear(); return; }
 if(S.mfd.page==="PROC"&&/^[a-zA-Z0-9]$/.test(e.key))return; // no text entry on PROC page; don't fall through to demo/help keys
 if(e.key.startsWith("Arrow")){
  if(e.shiftKey&&(e.key==="ArrowUp"||e.key==="ArrowDown"))
   setLever("throttle",S.throttle+(e.key==="ArrowUp"?0.02:-0.02));
  else if(e.shiftKey&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))
   setLever("mixture",(S.mixture??1)+(e.key==="ArrowRight"?0.01:-0.01));
  else { arrowsDown.add(e.key); syncArrows(); }
  if(e.preventDefault)e.preventDefault(); return; }
 const k=e.key.toLowerCase();
 if(k==="["||k==="]")setLever("prop",(S.prop??1)+(k==="]"?0.02:-0.02));
 else if(k===";"||k==="'")stepLever("cowlFlaps",k==="'"?1:-1);
 else if(k==="q")hdgBugBy(-1);
 else if(k==="a")hdgBugBy(1);
 else if(k==="w")altKnob(1,false);
 else if(k==="s")altKnob(-1,false);
 else if(k==="d"){ cycleDemoMode(); S.demoOverlayUntil=S.time+6; renderHelp(); }
 else if(k==="g"){ gaPress(); if(centreRefresh)centreRefresh(); }
 else if(k==="c"){ if(!e.repeat){ cwsPress(true); if(centreRefresh)centreRefresh(); } }
 else if(k==="x"){ apDiscPress(); if(centreRefresh)centreRefresh(); }
 else if(k==="h"){ const show=helpEl.style.display==="none";
  helpEl.style.display=show?"block":"none"; if(show)renderHelp(); }
 else if(S.mfd.chart&&"ijkl".includes(k)){const m=mfdSoftInit();
  if(k==="i")m.chartPanY+=40; else if(k==="k")m.chartPanY-=40;
  else if(k==="j")m.chartPanX+=40; else m.chartPanX-=40; }
 else if(ptrOn()&&"ijkl".includes(k)){
  ptrMove(k==="j"?-14:k==="l"?14:0,k==="i"?-14:k==="k"?14:0); }
});
window.addEventListener("keyup",e=>{ if(e.key.startsWith("Arrow")){arrowsDown.delete(e.key);syncArrows();}
 if(e.key.toLowerCase()==="c"){ cwsPress(false); if(centreRefresh)centreRefresh(); } });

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
function statusText(){ return `IAS ${Math.round(S.ias)} ALT ${Math.round(S.alt)} HDG ${Math.round(S.hdg)} TRK ${Math.round(S.trk)} AP ${S.afcs.ap?S.afcs.rollCoupled+"/"+S.afcs.pitchCoupled:"off"} DEMO ${S.demoMode} THR ${Math.round(S.throttle*100)}%${hasLever("prop")?" PROP "+Math.round(propRpmSel()):""} MIX ${Math.round((S.mixture??1)*100)}% XPDR ${S.xpdr.mode} ${String(S.xpdr.code).padStart(4,"0")}${simRate>1?" RATE "+simRate+"x":""}`; }
let last=null;
function frame(now){ rafRunning=false;
 if(instancePaused()){ last=null; return; } // chain stops; resume via claim/focus/visibility
 // dt from rAF timestamps only: mixing performance.now() (set in
 // startFrame) with rAF time can go negative when rAF lags (headless /
 // throttled panels) and the sim then never steps.
 const dt=last==null?0:Math.min(0.1,Math.max(0,(now-last)/1000)); last=now;
 stepSimRate(dt); syncQuadrant(); // rate-scaled; 40 Hz sim substeps inside
 // Idle-render reduction: cap redraws at ~30 fps while running; while
 // paused (state static) redraw only on interaction or 1 s clock tick.
 const due=S.paused?(renderDirty||now-lastDrawAt>=1000):(renderDirty||now-lastDrawAt>=33);
 if(due){ drawUnit(pctx,drawPFD); drawUnit(mctx,drawMFD); if(centreRefresh)centreRefresh(); lastDrawAt=now; renderDirty=false;
  const st=statusText();
  if(st!==lastStatus){ lastStatus=st; document.getElementById("status").textContent=st; } }
 startFrame(); }
function startFrame(){ if(rafRunning||instancePaused())return;
 rafRunning=true; requestAnimationFrame(frame); }
// Static first frame only \u2014 no sim step, no rAF, no claim until start.
gpsCrs(); drawUnit(pctx,drawPFD); drawUnit(mctx,drawMFD);
document.getElementById("status").textContent=lastStatus=statusText();

// --- Fullscreen snap (dogfood Dec 21) ---
// Stage goes fullscreen; units scale to fill screen, no scroll.
// Modes: both (PFD+MFD adjacent, wide monitor), pfd, mfd single snap.
const FS_UNIT_W=1446,FS_UNIT_H=946,FS_GAP=18,FS_CENTRE_W=264; // audio/yoke centre stack
const FS_TRIM=50; // dual: clip empty outer bezel margins, scale up
function fsScale(vw,vh,mode){ const w=mode==="both"?FS_UNIT_W*2+FS_CENTRE_W+FS_GAP*2-FS_TRIM*2:FS_UNIT_W;
 return Math.min(vw/w,vh/FS_UNIT_H); }
let fsMode="both";
function fsActive(){ return !!(document.fullscreenElement===stageHost||
 (stageHost&&stageHost.classList&&stageHost.classList.contains("fs-fallback"))); }
function fsLayout(){ if(!stageHost||!fsActive())return;
 const vw=window.innerWidth||FS_UNIT_W,vh=window.innerHeight||FS_UNIT_H;
 const sc=fsScale(vw,vh,fsMode);
 const w=(fsMode==="both"?FS_UNIT_W*2+FS_CENTRE_W+FS_GAP*2-FS_TRIM*2:FS_UNIT_W)*sc,h=FS_UNIT_H*sc;
 const pfdU=document.getElementById("pfdUnit"),mfdU=document.getElementById("mfdUnit"),
       centreU=document.getElementById("centreUnit");
 if(pfdU)pfdU.style.display=fsMode==="mfd"?"none":"block";
 if(mfdU)mfdU.style.display=fsMode==="pfd"?"none":"block";
 if(centreU)centreU.style.display=fsMode==="both"?"flex":"none"; // centre stack only in both
 for(const u of[pfdU,mfdU,centreU])if(u)u.style.transform=""; // mobile transform off in FS
 unitsHost.style.width=(fsMode==="both"?FS_UNIT_W*2+FS_CENTRE_W+FS_GAP*2:FS_UNIT_W)+"px";
 unitsHost.style.height=FS_UNIT_H+"px";
 for(const u of[pfdU,mfdU])if(u)u.style.clipPath=fsMode==="both"?`inset(0 ${FS_TRIM}px 0 ${FS_TRIM}px)`:"";
 unitsHost.style.transform=`translate(${(vw-w)/2-(fsMode==="both"?FS_TRIM*sc:0)}px,${(vh-h)/2}px) scale(${sc})`;
 const bar=document.getElementById("fsBar");
 if(bar&&bar.querySelectorAll)bar.querySelectorAll("button[data-fs]").forEach(b=>
  b.classList.toggle("on",b.dataset.fs===fsMode)); }
function fsRestore(){ const pfdU=document.getElementById("pfdUnit"),mfdU=document.getElementById("mfdUnit"),
       centreU=document.getElementById("centreUnit");
 for(const u of[pfdU,mfdU,centreU])if(u){u.style.display="";u.style.transform="";u.style.clipPath="";}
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
window.__G1000={hdgBugBy,wxActiveProducts,windAloft,mapRangeText,navTest,joyMove,mfdSoftInit,mapData:typeof MAP_DATA==="undefined"?null:MAP_DATA,ringCenter,setNavData,NAVD,vorOn,topoColor,terrainColor,topoGrid,topoPaint,topoExtent,topoScaleY,unprojLL,projLL,topoScaleOn,mapSetupFields,nrstRows,nrstFreqs,wptFreqs,nrstWx,chartHas,airspaceMessages,airspaceAlerts,setAlerts,auxField,auxStep,tripEte,raimText,sbasOk,posText,xmList,checkAlerts,stdBaro,svt,svtSet,svtLoad,svtWhy,svtGround,svtCam,svtAt,svtXY,svtBoxes,svtRoute,svtGl,fltaNeed,fltaCheck,fltaInhibited,svtStep,terPopKey,alertsTurn,drawRoadShield,svtProject,svtOn,chanEnt,facMatch,wpeBack,setMfdPage,compOn,planPt,ptkOn,ptkWhy,ptkPt,ptkStep,closestPoint,fplWinOpen,turnArc,aprShort,catUsed,catPut,fplXml,fplParse,catTake,planView,planEdit,planName,fplTitle,catTurn,catClear,catProc,nameOpen,atkAdd,atkOpen,atkRoom,idParts,ptrToggle,ptrMove,ptrSpot,ptrOn,loadWpt,fplSeg,catEdit,holdsAt,procTitle,vnvShown,alongPlan,vnvPrompt,vnvPath,vnvStep,vnvAlt,numOpen,numTurn,numType,numEnt,tempAlt,minsAlt,procNextField,procKind,procLegs,drawMapSymbols,procChoices,transOf,iafOf,procTrans,fplMenu,fplDo,catDo,planSave,planLoad,awyOpen,awyTurn,awyEnt,airwaysAt,airwayEntry,procRemove,routeLegs,wpeTabs,dtoTurn,holdTurn,wpeOpen,wpeTurn,wpeType,wpeMatch,fplClear,fmsWin,fplTurn,fplAt,legShown,turnPrompt,locOf,obsPress,obsLabel,turnAhead,flightPhase,legTo,angDiff,clearPlan,fafIdx,procService,procApply,loadHold,holdExpired,holdInbound,holdEntry,holdAtPresentPosition,removeHold,fplSplice,fplAddAirway,airwayFixes,pubAlt,legRole,legAltAt,txtW,EIS_DUAL,EIS_KINDS,drawEIS,drawEisFull,LEAN_DY,setFail,eisReadings,leanEgts,leanChts,leanReset,leanStep,FAIL_NAMES,navSignal,failAlerts,brgTo,destPt,distNm,AIRCRAFT,startAircraft,checklistText,placeMapLabels,mapWpts,drawMapSymbol,fsScale,fsEnter,fsExit,fsLayout,get fsMode(){return fsMode;},S,MAP_DATA:(typeof MAP_DATA!=="undefined"?MAP_DATA:null),ringContains,airspaceVisible,aptSizeClass,aptRangeNm,aptRunwayFt,obstacleColor,obstacleVisible,drawObstacles,OBSTACLE_META:(typeof OBSTACLE_META!=="undefined"?OBSTACLE_META:null),OBSTACLES:(typeof OBSTACLES!=="undefined"?OBSTACLES:null),wpt,WPTS,PROCDB,SETUP_FIELDS,afcsPress,swapFreq,stepFreq,stepSim,cdiDev,activeDest,onSoftkey,fplAdd,fplDelete,activateLeg,dtoActivate,procLoad,setupCycle,nearest,dtoMatches,legStats,rightKey,entPress,clrPress,fmsTurn,RANGE_STEPS,drumOffset,altDrum,iasDrum,dtoCancel,procCycleAirport,procOpen,procEnt,procTurn,procChooseOption,procActivateApproach,procVectorToFinal,procMissed,procRemoveApproach,suspPress,fplRows,aprLoaded,finalCourse,procOptionDisabled,procList,procSel,wptSearch,nrstSelect,setAircraft,vnvCalc,vnvAdjust,vnvCancel,U,dispAngle,nearestApt,clockStrings,cdiFullScale,dataBarValue,stepFreq,openDtoWindow,openPageMenu,menuChoose,wptRows,nearestOfKind,chkToggle,checklistCats,checklistLines,checklistFieldSize,checklistTail,chkEmergIdx,chkIsDone,mfdSoftLabels,pfdSoftLabels,PFD_SOFT,PROC_OPTIONS,cdiLabel,cdiCycle,vertDev,dtkLeg,toFrom,noseAdjust,afcsCapture,setBaro,setAltBug,setDemoMode,cycleDemoMode,DEMO_MODES,fdCommands,xtkNm,sequenceCheck,demoCommands,baroOffset,WX,wxFetchLive,wxCsv,wxFrzContours,wxBlitzDecode:(typeof wxBlitzDecode!=="undefined"?wxBlitzDecode:undefined),wxParseSfc,wxParseGairmet,wxMarkLive,wxIsLive,windAloft,legWind,parseMetar,metarCat,wxAgeMin,wxExpired,chartOpen,chartList,tripCalc,tripInputs,lruRows,mfdSoftState,sunTimes,audioPress,audioIcsMode,audioKnob,audioKnobPush,gaPress,cwsPress,apDiscPress,mapCfg,mapSetupFields,mapSetupOpen,mapSetupClose,mapSetupTurn,mapSetupEnt,mapSymbolItem,mapItemVisible,autoZoomStep,autoZoomRangeIdx,autoZoomEnabled,turnRange,MAP_GROUPS,MAP_AVIATION_ITEMS,MAP_LAND_ITEMS,vnvEnable,vnvConstraint,altTarget,vnvArmable,vnvIndications,vnvDirectTo,dtoEnt,dtoClr,instanceHeard,instanceClaim,instancePaused,startSim,SIM_RATES,setSimRate,stepSimRate,setInstructor,leverList,hasLever,setLever,stepLever,buildQuadrant,syncQuadrant,propRpmSel,mixModel,engineState,ambientPressure,manifoldPressure,densityRatio,powerAvailable,get instructorOpen(){return instrOpen;},get simRate(){return simRate;},get simStarted(){return simStarted;},get instanceSuperseded(){return instSuperseded;}};
