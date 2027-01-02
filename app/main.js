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
// constant-speed propeller is fitted, red mixture, cowl flaps on the
// 182, and the wing-flap selector as the type has it -- Cessna slotted
// lever with stops and a scale-and-pointer indicator, DA40 3-position
// switch with position lights (two lit while travelling). Drag,
// wheel, or focus + arrows/Home/End; engine levers full forward is
// up, the flap selector is up at the top and extends downward.
// Values are S.throttle / S.prop / S.mixture / S.cowlFlaps (0-1) and
// S.flaps (selector detent, degrees), so keyboard, GA and host pokes
// all agree.
const LEVER_META={throttle:{name:"THROTTLE",get:()=>S.throttle,set:v=>S.throttle=v},
 prop:{name:"PROP",get:()=>S.prop??1,set:v=>S.prop=v},
 mixture:{name:"MIXTURE",get:()=>S.mixture??1,set:v=>S.mixture=v},
 cowlFlaps:{name:"COWL FLAPS",get:()=>S.cowlFlaps??0,set:v=>S.cowlFlaps=v},
 flaps:{name:"FLAPS",get:()=>flapFullDeg()?flapSnap(S.flaps??0)/flapFullDeg():0,
  set:v=>setFlaps(v*flapFullDeg())}};
const leverFitted=l=>l==="cowlFlaps"?!!acft().cowlFlaps:l==="flaps"?!!flapCfg():hasLever(l);
// Extension-limit bands beside the detents, as the Cessna selector
// placard has them (182T reference: 140 UP-10, 120 10-20, 100
// 20-FULL): the band between two detents carries the Vfe of the
// detent it extends to. Equal limits merge into one band (172S:
// 110 to 10, then 85 all the way to FULL), so no number repeats.
function flapLimitBands(){ const pos=flapPositions(),bands=[];
 for(let i=1;i<pos.length;i++){ const q=pos[i]; if(q.vfe==null)continue;
  const last=bands.at(-1);
  if(last&&last.vfe===q.vfe)last.toDeg=q.deg;
  else bands.push({vfe:q.vfe,fromDeg:pos[i-1].deg,toDeg:q.deg}); }
 return bands; }
let leverEls={};
function leverValueText(l){ const v=LEVER_META[l].get();
 if(l==="flaps"){ const f=flapState(),q=flapPositions().find(q=>q.deg===f.sel);
  // No G1000 annunciation for flap overspeed in the guides' CAS
  // lists, so none is invented on the displays: the selector itself
  // (web chrome) carries the Vfe warning, in the value line.
  return (q?q.label:Math.round(f.sel)+"°")+(f.travelling?" · "+Math.round(f.deg)+"°":"")
   +(f.overspeed?" · VFE "+f.vfe:""); }
 if(l==="cowlFlaps")return v<0.02?"CLOSED":v>0.98?"OPEN":Math.round(v*100)+"% OPEN";
 return l==="prop"&&propRpmSel()!=null?Math.round(propRpmSel())+" RPM":Math.round(v*100)+"%"; }
function setLever(l,v){ if(!leverFitted(l))return false;
 v=clamp(v,0,1);
 if(l==="cowlFlaps")v=Math.round(v*8)/8; // detent ticks in the slot
 if(l==="flaps"){ // the selector snaps to the type's detents
  const deg=flapSnap(v*flapFullDeg()); setFlaps(deg);
  syncQuadrant(); renderDirty=true; return true; }
 LEVER_META[l].set(v); syncQuadrant(); renderDirty=true; return true; }
// Discrete steps (keys, wheel) on the cowl lever move one detent:
// a 0.02/0.05 step snapped straight back to the current eighth, so
// ;/' , the wheel and the arrow keys could never move it at all
// and the CHTs never answered. Dragging still sets an absolute
// position, snapped to the nearest detent by setLever.
function stepLever(l,d){ if(l==="cowlFlaps")d=Math.sign(d)/8;
 if(l==="flaps"){ const ok=stepFlaps(d); syncQuadrant(); renderDirty=true; return ok; }
 return setLever(l,LEVER_META[l].get()+d); }
function syncQuadrant(){ for(const l in leverEls){ const e=leverEls[l],v=LEVER_META[l].get();
  if(l==="flaps"){ const f=flapState(),frac=deg=>deg/flapFullDeg();
   e.knob.style.bottom=(8+(1-frac(f.sel))*116)+"px"; // selector: UP top, extends down
   e.knob.style.transform="translate(-50%,50%)";
   if(e.pointer)e.pointer.style.bottom=(8+(1-frac(f.deg))*116)+"px"; // scale pointer: where they are
   if(e.lights)for(const[deg,el]of e.lights){ // DA40: lit at the position, two while travelling between
    const near=flapPositions().reduce((a,q)=>Math.abs(q.deg-f.deg)<Math.abs(a.deg-f.deg)?q:a);
    const on=f.travelling?(deg===near.deg||deg===f.sel):deg===near.deg;
    el.className="flap-light"+(deg===0?" green":"")+(on?" on":""); }
   if(e.root.classList)e.root.classList.toggle("flap-overspeed",!!f.overspeed);
   e.val.textContent=leverValueText(l);
   if(e.root.setAttribute){e.root.setAttribute("aria-valuenow",String(Math.round(f.sel)));
    e.root.setAttribute("aria-valuetext",leverValueText(l));}
   continue; }
  e.knob.style.bottom=(8+v*116)+"px";
  // Push/pull knobs: pushed in (full forward) reads smaller/flatter,
  // pulled out toward the pilot reads larger.
  e.knob.style.transform="translate(-50%,50%) scale("+(1.08-0.16*v).toFixed(3)+")";
  e.val.textContent=leverValueText(l);
  if(e.root.setAttribute){e.root.setAttribute("aria-valuenow",String(Math.round(v*100)));
   e.root.setAttribute("aria-valuetext",leverValueText(l));} } }
function buildQuadrant(){ const host=document.getElementById("quadrant"); if(!host)return;
 host.innerHTML=""; if(Array.isArray(host.children))host.children.length=0; leverEls={};
 for(const l of [...leverList(),...(acft().cowlFlaps?["cowlFlaps"]:[]),...(flapCfg()?["flaps"]:[])]){ const meta=LEVER_META[l];
  const root=document.createElement("div"); root.className="lever lever-"+l;
  root.tabIndex=0; root.title=l==="flaps"
   ?"Wing flap selector — drag, wheel, F / Shift+F, or arrow keys (UP at the top, extends downward; bands beside the detents are the extension limits, KIAS)"
   :meta.name+" push/pull knob — drag, wheel, or arrow keys (full forward up / pushed in)";
  if(root.setAttribute){root.setAttribute("role","slider");
   root.setAttribute("aria-label",meta.name+" lever");
   root.setAttribute("aria-valuemin","0");
   root.setAttribute("aria-valuemax",l==="flaps"?String(flapFullDeg()):"100");}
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
  let pointer=null; const lights=[];
  if(l==="flaps"){ const cfg=flapCfg();
   root.className+=" flap-"+cfg.kind;
   for(const q of flapPositions()){ const y=8+(1-q.deg/flapFullDeg())*116;
    const lab=document.createElement("div"); lab.className="flap-detent";
    lab.textContent=q.label; lab.style.bottom=y+"px"; track.appendChild(lab);
    const tick=document.createElement("div"); tick.className="flap-tick";
    tick.style.bottom=y+"px"; track.appendChild(tick);
    if(cfg.kind==="diamond"){ const li=document.createElement("div");
     li.className="flap-light"+(q.deg===0?" green":"");
     li.style.bottom=y+"px"; track.appendChild(li); lights.push([q.deg,li]); } }
   flapLimitBands().forEach((b,i)=>{ const band=document.createElement("div");
    band.className="flap-limit flap-limit-"+i; band.textContent=String(b.vfe);
    band.title="Extend to "+b.toDeg+"° at or below "+b.vfe+" KIAS";
    band.style.bottom=(8+(1-b.toDeg/flapFullDeg())*116)+"px";
    band.style.height=((b.toDeg-b.fromDeg)/flapFullDeg()*116)+"px";
    track.appendChild(band); });
   if(cfg.kind==="cessna"){ pointer=document.createElement("div");
    pointer.className="flap-pointer"; track.appendChild(pointer); } }
  const name=document.createElement("div"); name.className="lever-name"; name.textContent=meta.name;
  const val=document.createElement("div"); val.className="lever-val";
  root.appendChild(track);root.appendChild(name);root.appendChild(val);
  const fromEvent=e=>{ const r=track.getBoundingClientRect?track.getBoundingClientRect():null;
   if(!r||!r.height)return; const up=1-(e.clientY-r.top-8)/(r.height-16);
   setLever(l,l==="flaps"?1-up:up); };
  let drag=false;
  root.addEventListener("pointerdown",e=>{drag=true;
   if(root.setPointerCapture&&e.pointerId!==undefined)root.setPointerCapture(e.pointerId);
   fromEvent(e); if(e.preventDefault)e.preventDefault();});
  root.addEventListener("pointermove",e=>{if(drag)fromEvent(e);});
  const end=()=>drag=false;
  root.addEventListener("pointerup",end);root.addEventListener("pointercancel",end);
  root.addEventListener("wheel",e=>{stepLever(l,(e.deltaY<0?0.02:-0.02)*(l==="flaps"?-1:1));
   if(e.preventDefault)e.preventDefault();});
  root.addEventListener("keydown",e=>{ const step=e.shiftKey?0.1:0.02;
   const d={ArrowUp:step,ArrowRight:step,ArrowDown:-step,ArrowLeft:-step,
    PageUp:0.1,PageDown:-0.1}[e.key];
   if(d!==undefined)stepLever(l,l==="flaps"?-d:d);
   else if(e.key==="Home")setLever(l,l==="flaps"?0:1);
   else if(e.key==="End")setLever(l,l==="flaps"?1:0);
   else return;
   if(e.preventDefault)e.preventDefault();
   if(e.stopPropagation)e.stopPropagation(); });
  host.appendChild(root); leverEls[l]={root,knob,val,pointer,lights}; }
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
const chkTaws=document.getElementById("chkTaws"); // optional equipment: takes the place of Terrain-SVS [guide p. 380]
if(chkTaws)chkTaws.onchange=()=>{Object.assign(S,{tawsB:!!chkTaws.checked,terAlert:null});S.mfd.terPop=false;renderDirty=true;};
const selRate=document.getElementById("selRate");
if(selRate)selRate.onchange=()=>setSimRate(parseInt(selRate.value,10));
const btnWx=document.getElementById("btnWx");
if(btnWx)btnWx.onclick=()=>{btnWx.textContent="WX …";
 wxFetchLive().then(ok=>{btnWx.textContent=ok?"WX LIVE":"WX sample";});};
document.getElementById("btnPause").onclick=()=>{S.paused=!S.paused;};
document.getElementById("btnAP").onclick=()=>afcsPress("AP");
document.getElementById("btnReset").onclick=()=>{setBaro(29.92);
 startTrainerApproach();syncQuadrant();renderDirty=true;}; // back to the opening scene

// Instructor slew controls (web chrome): named place, lat/lon,
// runway lineup and presets. Core placement is slewTo/slewNamed/
// slewPreset/slewRunway in state.js so the harness can test it.
(function(){ const $=id=>document.getElementById(id),msg=$("slewMsg");
 const num=id=>{const e=$(id),v=e&&e.value.trim();return v===""||v==null?undefined:+v;};
 const show=r=>{ if(msg)msg.textContent=r?
   "Slewed to "+(r.label||r.lat.toFixed(3)+", "+r.lon.toFixed(3))+" · "+Math.round(r.alt)+" ft · "+String(Math.round(r.hdg)).padStart(3,"0")+"° · "+Math.round(r.ias)+" kt"+(r.onGround?" · on ground — throttle to taxi, ,/. steer, hold B brake":"")
   :"Not found — check the identifier / coordinates.";
  syncQuadrant();renderDirty=true; };
 const on=(id,fn)=>{const e=$(id);if(e)e.onclick=()=>show(fn());};
 // The Airport field's selected identifier, marks and all, while the
 // field still shows it: duplicate identifiers stay the chosen one.
 const aptValue=()=>{const e=$("slewApt");
  return e&&e.dataset.slewId&&e.dataset.slewIdent===e.value.trim().toUpperCase()?
   e.dataset.slewId:e?e.value:"";};
 // Typeahead on Place (airports, intersections, VORs...) and Airport
 // (airports only), from slewMatches: bundled points plus the host
 // source, which on the web trainer is the global point index.
 // Arrows highlight, Enter or a click picks; picking a Place slews
 // there, picking an Airport fills the field for runway/ground use.
 const KIND_LABEL={APT:"Airport",FIX:"Intersection",VOR:"VOR",NDB:"NDB",USER:"User"};
 function typeahead(input,kind,onPick){ if(!input||!input.parentNode||
   !input.setAttribute||!document.createElement)return;
  const probe=document.createElement("div");
  if(!probe.setAttribute||!probe.classList)return; // harness DOM stub
  const list=document.createElement("div");
  list.className="slew-suggest";list.id=input.id+"Suggest";list.hidden=true;
  list.setAttribute("role","listbox");
  input.parentNode.classList.add("slew-typeahead");
  input.parentNode.appendChild(list);
  input.setAttribute("role","combobox");input.setAttribute("aria-autocomplete","list");
  input.setAttribute("aria-expanded","false");input.setAttribute("aria-controls",list.id);
  let items=[],active=-1;
  const close=()=>{items=[];active=-1;list.hidden=true;list.textContent="";
   input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");};
  const paint=()=>{ [...list.children].forEach((el,i)=>{
    el.classList.toggle("active",i===active);
    el.setAttribute("aria-selected",i===active?"true":"false"); });
   if(active>=0)input.setAttribute("aria-activedescendant",list.id+"-"+active);
   else input.removeAttribute("aria-activedescendant"); };
  const pick=w=>{ input.value=w.ident;input.dataset.slewId=w.id;
   input.dataset.slewIdent=w.ident;close();onPick(w); };
  const update=()=>{ items=slewMatches(input.value,kind);active=-1;
   list.textContent="";
   if(!items.length){close();return;}
   items.forEach((w,i)=>{ const el=document.createElement("div");
    el.className="slew-option";el.id=list.id+"-"+i;
    el.setAttribute("role","option");el.setAttribute("aria-selected","false");
    const head=document.createElement("b");head.textContent=w.ident;
    const kindEl=document.createElement("span");kindEl.className="slew-kind";
    kindEl.textContent=KIND_LABEL[w.kind]||w.kind;
    const name=document.createElement("span");name.className="slew-name";
    name.textContent=[w.name&&w.name!==w.ident&&w.name!==w.ident+" fix"?w.name:"",w.city||""]
     .filter(Boolean).join(" · ");
    const dist=document.createElement("span");dist.className="slew-dist";
    dist.textContent=Math.round(w.dist)+" NM";
    el.append(head,kindEl,name,dist);
    el.addEventListener("mousedown",ev=>{ev.preventDefault();pick(w);});
    el.addEventListener("mouseenter",()=>{active=i;paint();});
    list.appendChild(el); });
   list.hidden=false;input.setAttribute("aria-expanded","true");paint(); };
  input.addEventListener("input",()=>{delete input.dataset.slewId;
   delete input.dataset.slewIdent;update();});
  input.addEventListener("focus",update);
  input.addEventListener("blur",close);
  input.addEventListener("keydown",ev=>{
   if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ ev.preventDefault();
    if(list.hidden)update();
    if(items.length){active=(active+(ev.key==="ArrowDown"?1:-1)+items.length)%items.length;
     paint();} }
   else if(ev.key==="Enter"&&active>=0&&items[active]){
    ev.preventDefault();ev.stopImmediatePropagation();pick(items[active]); }
   else if(ev.key==="Escape"&&!list.hidden){
    ev.preventDefault();ev.stopImmediatePropagation();close(); } }); }
 typeahead($("slewPlace"),null,w=>show(slewNamed(w,
   {alt:num("slewAlt"),hdg:num("slewHdg"),ias:num("slewIas")})));
 typeahead($("slewApt"),"APT",()=>{const r=$("slewRwy");if(r)r.focus();});
 on("btnSlewPlace",()=>slewNamed($("slewPlace").value,
   {alt:num("slewAlt"),hdg:num("slewHdg"),ias:num("slewIas")}));
 on("btnSlewLatLon",()=>{const p=parseLatLon($("slewLatLon").value);
   return p&&slewTo({...p,alt:num("slewAlt"),hdg:num("slewHdg"),
     ias:num("slewIas")??105});});
 on("btnSlewRwy",()=>slewRunway(aptValue(),$("slewRwy").value));
 if(document.querySelectorAll)
  document.querySelectorAll("[data-slew]").forEach(b=>
   b.onclick=()=>show(slewPreset(b.getAttribute("data-slew"),aptValue())));
 for(const id of["slewPlace","slewLatLon","slewApt","slewRwy"]){
  const e=$(id);if(e)e.addEventListener("keydown",ev=>{
   if(ev.key==="Enter"){ev.preventDefault();
    show(id==="slewPlace"?slewNamed(e.value,{alt:num("slewAlt"),hdg:num("slewHdg"),ias:num("slewIas")}):
     id==="slewLatLon"?(()=>{const p=parseLatLon(e.value);return p&&slewTo({...p,alt:num("slewAlt"),hdg:num("slewHdg"),ias:num("slewIas")??105});})():
     slewRunway(aptValue(),$("slewRwy").value));}}); }
})();
// ForeFlight sender (web chrome, opt-in): a browser cannot send
// UDP, so the page POSTs state at 5 Hz to a localhost bridge the
// user runs (examples/foreflight-bridge), which emits ForeFlight
// XGPS/XATT/XTRAFFIC datagrams to port 49002. Nothing is sent
// until the Instructor-panel box is ticked AND the sim is running
// in this (the newest) instance; unticking, closing the tab or
// superseding this instance stops it, and the bridge goes silent
// 3 s after the last POST. The bridge URL is typed by the user
// (never a query parameter) and only the URL is remembered.
function foreflightState(){ return {
 lat:S.lat,lon:S.lon,altFt:S.altTrue,gsKt:S.gs,
 trkTrue:S.trk+S.magvar,hdgTrue:S.hdg+S.magvar,
 pitch:S.pitch,roll:S.roll,
 traffic:(S.traffic||[]).map(t=>({lat:t.lat,lon:t.lon,altFt:t.alt,
  vsFpm:t.vs,airborne:t.airborne??1,hdgTrue:t.trk+S.magvar,
  velKt:t.gs,callsign:t.id}))}; }
const ff={on:false,url:"http://localhost:8788/state",sent:0,posts:0,
 lastError:"",inFlight:false,timer:null};
function ffNormalizeUrl(u){ try{ const x=new URL(String(u||"").trim());
  if(x.protocol!=="http:"&&x.protocol!=="https:")return null;
  if(x.pathname==="/"||x.pathname==="")x.pathname="/state";
  return x.href; }catch(_){ return null; } }
function ffStatus(){ const el=document.getElementById("ffMsg"); if(!el)return;
 el.textContent=!ff.on?
  "Off. Run node examples/foreflight-bridge/bridge.mjs on this computer, tick the box, and enable the G1000Trainer simulator source in ForeFlight (More \u2192 Devices) on an iPad on the same Wi-Fi.":
  ff.lastError?"Bridge unreachable ("+ff.lastError+") \u2014 is bridge.mjs running? Retrying\u2026":
  ff.posts?"Sending to "+ff.url+" \u00b7 "+ff.posts+" posts, bridge has sent "+ff.sent+" UDP packets. In ForeFlight: More \u2192 Devices \u2192 G1000Trainer.":
  "On \u2014 starts sending when the sim is running in this tab."; }
function ffPost(){ if(!ff.on||ff.inFlight||typeof fetch==="undefined")return;
 if(!simStarted||instancePaused())return;
 const url=ffNormalizeUrl(ff.url); if(!url){ff.lastError="bad bridge URL";ffStatus();return;}
 ff.inFlight=true;
 const ctl=typeof AbortController!=="undefined"?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),1500):null;
 fetch(url,{method:"POST",headers:{"content-type":"application/json"},
  body:JSON.stringify(foreflightState()),keepalive:true,
  ...(ctl?{signal:ctl.signal}:{})})
  .then(r=>{ if(!r.ok)throw new Error("HTTP "+r.status); return r.json(); })
  .then(j=>{ ff.posts++; if(j&&Number.isFinite(j.sent))ff.sent=j.sent;
   if(ff.lastError){ff.lastError="";} ffStatus(); })
  .catch(e=>{ ff.lastError=(e&&e.name==="AbortError")?"timed out":
    String((e&&e.message)||e); ffStatus(); })
  .finally(()=>{ ff.inFlight=false; if(to)clearTimeout(to); }); }
function setForeFlight(on,url){ if(url!==undefined){ const u=ffNormalizeUrl(url);
   if(!u)return false; ff.url=u;
   const inp=document.getElementById("ffBridgeUrl"); if(inp)inp.value=u;
   try{ if(typeof localStorage!=="undefined")
     localStorage.setItem("g1000-foreflight-bridge",u); }catch(_){} }
 ff.on=!!on; ff.lastError="";
 const chk=document.getElementById("chkForeFlight"); if(chk)chk.checked=ff.on;
 if(ff.on&&!ff.timer)ff.timer=setInterval(ffPost,200);
 if(!ff.on&&ff.timer){clearInterval(ff.timer);ff.timer=null;}
 ffStatus(); if(ff.on)ffPost(); return true; }
(function(){ const chk=document.getElementById("chkForeFlight"),
  inp=document.getElementById("ffBridgeUrl");
 try{ const saved=typeof localStorage!=="undefined"&&
   localStorage.getItem("g1000-foreflight-bridge");
  if(saved&&ffNormalizeUrl(saved)){ ff.url=ffNormalizeUrl(saved);
   if(inp)inp.value=ff.url; } }catch(_){}
 if(chk)chk.onchange=()=>setForeFlight(chk.checked,inp?inp.value:undefined);
 if(inp)inp.onchange=()=>{ if(ff.on)setForeFlight(true,inp.value);
   else if(ffNormalizeUrl(inp.value))setForeFlight(false,inp.value); };
 ffStatus(); })();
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
 "Shift+Up/Dn throttle\n"+"Shift+L/R   mixture lean / enrich\n"+"[ / ]       prop RPM down / up\n"+"; / '       cowl flaps close / open (182)\n"+"F / Shift+F flaps extend / retract one detent\n"+
 "Q / A       HDG bug -/+\n"+
 "W / S       ALT bug +100 / -100\n"+
 ", / .       nosewheel / rudder left / right (ground)\n"+
 "B (hold)    brakes (ground)\n"+
  "G           GA go-around switch (throttle)\n"+
 "C (hold)    CWS: hand-fly, release re-engages\n"+
 "X           AP DISC: disconnect autopilot\n"+
 "AP off: trimmed, wings level; throttle climbs/descends\n"+ "I J K L     pan map cursor (NAVMAP cursor on)\n"+
 "Enter/ENT   Esc/CLR   Del delete FPL leg\n"+
 "0-7         squawk digits on CODE page\n"+
 "Knobs: wheel/drag, outer ring vs inner disc,\n"+
 "Shift+wheel flips ring / pans Y on RANGE"; }
const arrowsDown=new Set();
function syncArrows(){ S.ail=(arrowsDown.has("ArrowRight")?1:0)-(arrowsDown.has("ArrowLeft")?1:0);
 S.ele=(arrowsDown.has("ArrowUp")?1:0)-(arrowsDown.has("ArrowDown")?1:0); }
// Ground keys, held like the arrows: ,/. nosewheel steering (the
// rudder input; Q/A is the HDG bug, arrows are pitch/roll) and
// B for the brakes. Both feed S.rud / S.brake for the taxi model
// in state.js, and do nothing in the air.
const groundDown=new Set();
function syncGroundKeys(){ S.rud=(groundDown.has(".")?1:0)-(groundDown.has(",")?1:0);
 S.brake=groundDown.has("b")?1:0; }
window.addEventListener("keydown",e=>{
 if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName||""))return; // instructor text fields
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
 if(S.mfd.page==="PROC"&&/^[a-zA-Z0-9]$/.test(e.key))return; // no text entry on PROC page; don't fall through to help keys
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
 else if(k==="f")stepLever("flaps",e.shiftKey?-1:1);
 else if(k==="q")hdgBugBy(-1);
 else if(k==="a")hdgBugBy(1);
 else if(k==="w")altKnob(1,false);
 else if(k==="s")altKnob(-1,false);
  else if(k==="g"){ gaPress(); if(centreRefresh)centreRefresh(); }
 else if(k==="c"){ if(!e.repeat){ cwsPress(true); if(centreRefresh)centreRefresh(); } }
 else if(k==="x"){ apDiscPress(); if(centreRefresh)centreRefresh(); }
 else if(k==="h"){ const show=helpEl.style.display==="none";
  helpEl.style.display=show?"block":"none"; if(show)renderHelp(); }
 else if(k===","||k==="."||k==="b"){ groundDown.add(k);syncGroundKeys(); }
 else if(S.mfd.chart&&"ijkl".includes(k)){const m=mfdSoftInit();
  if(k==="i")m.chartPanY+=40; else if(k==="k")m.chartPanY-=40;
  else if(k==="j")m.chartPanX+=40; else m.chartPanX-=40; }
 else if(ptrOn()&&"ijkl".includes(k)){
  ptrMove(k==="j"?-14:k==="l"?14:0,k==="i"?-14:k==="k"?14:0); }
});
window.addEventListener("keyup",e=>{ if(e.key.startsWith("Arrow")){arrowsDown.delete(e.key);syncArrows();}
 const k=e.key.toLowerCase();
 if(k===","||k==="."||k==="b"){ groundDown.delete(k);syncGroundKeys(); }
 if(k==="c"){ cwsPress(false); if(centreRefresh)centreRefresh(); } });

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
function startSim(){ const first=!simStarted; simStarted=true; audioUnlock();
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
function statusText(){ return `IAS ${Math.round(S.ias)} ALT ${Math.round(S.alt)} HDG ${Math.round(S.hdg)} TRK ${Math.round(S.trk)}${S.onGround?" GND "+Math.round(S.gs)+"kt":""} AP ${S.afcs.ap?S.afcs.rollCoupled+"/"+S.afcs.pitchCoupled:"off"} THR ${Math.round(S.throttle*100)}%${hasLever("prop")?" PROP "+Math.round(propRpmSel()):""} FLAPS ${Math.round(S.flapPos??0)}°${flapState().overspeed?" VFE!":""} MIX ${Math.round((S.mixture??1)*100)}% XPDR ${S.xpdr.mode} ${String(S.xpdr.code).padStart(4,"0")}${simRate>1?" RATE "+simRate+"x":""}`; }

// --- Audible annunciations player. Core queues one-shot voice/tone
// events and reports continuous channels (state.js audioChannels);
// voice clips are voice-clips.js, tones audio-synth.js. Browsers need a gesture: the click/key
// that starts the sim creates the context. A warning voice preempts
// whatever is playing; lesser sounds queue behind it, stale ones drop.
let audioCtx=null,audioMaster=null,audioMuted=false,audioPlaying=null;
const audioLoops={},audioCache=new Map();
function audioUnlock(){ if(audioCtx){ if(audioCtx.resume)audioCtx.resume(); return; }
 const AC=typeof AudioContext!=="undefined"?AudioContext:
   typeof webkitAudioContext!=="undefined"?webkitAudioContext:null;
 if(!AC)return;
 audioCtx=new AC(); audioMaster=audioCtx.createGain();
 audioMaster.gain.value=audioMuted?0:.9; audioMaster.connect(audioCtx.destination); }
function audioBuffer(pcm,sr){ const b=audioCtx.createBuffer(1,pcm.length,sr);
 b.getChannelData(0).set(pcm); return b; }
function audioPlayPcm(pcm,sr,gain=1){ const src=audioCtx.createBufferSource();
 src.buffer=audioBuffer(pcm,sr); const g=audioCtx.createGain(); g.gain.value=gain;
 src.connect(g); g.connect(audioMaster); src.start(); return src; }
function audioEventBuffer(ev){ const key=ev.kind+"|"+ev.id+"|"+S.setup.voice;
 if(!audioCache.has(key)){
   if(ev.kind==="voice"){ const clip=voiceClip(ev.id,S.setup.voice);
     // decodeAudioData detaches its input: hand it a copy.
     audioCache.set(key,clip?audioCtx.decodeAudioData(clip.bytes.slice().buffer)
       .catch(()=>null):Promise.resolve(null)); }
   else audioCache.set(key,Promise.resolve(audioBuffer(
     renderAudioEvent(ev,{sampleRate:22050}),22050))); }
 return audioCache.get(key); }
function audioPlayEvent(ev,gain){ const token={}; audioPlaying=token;
 audioEventBuffer(ev).then(buf=>{ if(audioPlaying!==token||!buf||audioMuted)return;
   const src=audioCtx.createBufferSource(); src.buffer=buf;
   const g=audioCtx.createGain(); g.gain.value=gain;
   src.connect(g); g.connect(audioMaster); src.start(); audioPlaying=src;
   src.onended=()=>{ if(audioPlaying===src)audioPlaying=null; }; }); }
function audioPlayerStep(){ if(!audioCtx||audioMuted){ drainAudioEvents(); }
 else { for(const ev of drainAudioEvents()){
   if(audioPlaying&&ev.prio<3){ (audioPlayerStep.q??=[]).push(ev); continue; }
   if(audioPlaying&&ev.prio>=3){ try{audioPlaying.stop&&audioPlaying.stop();}catch(_){} audioPlaying=null;
     audioPlayerStep.q=[]; }
   audioPlayEvent(ev,ev.kind==="voice"?.95:.7); }
  if(!audioPlaying&&audioPlayerStep.q&&audioPlayerStep.q.length){
   const ev=audioPlayerStep.q.shift();
   if(S.time-(ev.at??S.time)<20){ const src=audioPlayPcm(audioEventPcm(ev),22050,.8);
     audioPlaying=src; src.onended=()=>{ if(audioPlaying===src)audioPlaying=null; }; } } }
 // Continuous channels: start/stop loops to match the airplane.
 const ch=audioCtx&&!audioMuted?audioChannels():{};
 const want={};
 if(ch.casWarning)want[ch.casWarning==="chime"?"cas-warning-chime":"cas-warning"]=.55;
 if(ch.apDisconnect)want["ap-disconnect-auto"]=.6;
 if(ch.marker)want["marker-"+ch.marker]=.5;
 if(ch.morse)want["morse:"+ch.morse.ident]=.12+.05*ch.morse.vol;
 if(ch.stall)want.stall=.25+.55*ch.stall;
 for(const k in audioLoops)if(!(k in want)){ try{audioLoops[k].src.stop();}catch(_){}
   delete audioLoops[k]; }
 if(audioCtx)for(const k in want){ if(audioLoops[k]){ audioLoops[k].gain.gain.value=want[k]; continue; }
   const pcm=k.startsWith("morse:")?morsePcm(k.slice(6)):renderChannelLoop(k);
   const src=audioCtx.createBufferSource(); src.buffer=audioBuffer(pcm,22050);
   src.loop=true; const g=audioCtx.createGain(); g.gain.value=want[k];
   src.connect(g); g.connect(audioMaster); src.start();
   audioLoops[k]={src,gain:g}; } }
const btnSound=document.getElementById("btnSound");
if(btnSound)btnSound.onclick=()=>{ audioMuted=!audioMuted;
 btnSound.textContent=audioMuted?"Sound off":"Sound on";
 btnSound.setAttribute("aria-pressed",String(!audioMuted));
 if(audioMaster)audioMaster.gain.value=audioMuted?0:.9;
 if(!audioMuted)audioUnlock(); };
let last=null;
function frame(now){ rafRunning=false;
 if(instancePaused()){ last=null; return; } // chain stops; resume via claim/focus/visibility
 // dt from rAF timestamps only: mixing performance.now() (set in
 // startFrame) with rAF time can go negative when rAF lags (headless /
 // throttled panels) and the sim then never steps.
 const dt=last==null?0:Math.min(0.1,Math.max(0,(now-last)/1000)); last=now;
 stepSimRate(dt); syncQuadrant(); audioPlayerStep(); // rate-scaled; 40 Hz sim substeps inside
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
startTrainerApproach(); // AP engaged, direct to the IAF (state.js)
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
window.__G1000={magVariation,vorBrg,centerCrs,legLeft,legPts,legArc,invertPlan,tawsCheck,terStatus,terSays,terSys,terShown,edrCheck,lineAt,PDA_LIMIT:PDA,acft,wptPush,wptWxRead,wptSt,wxInfoLines,dbRows,dbDates,metarFor,ptrMetar,proj,ptrWpt,rotForOrient,mapScale,mapFrame,nrstFreqName,enterHold,catExport,fmsWinTurn,vnvFrom,fmsAnswer,gpsCrs,obsCourse,navParts,lowAlt,stepLowAlt,hdgBugBy,wxActiveProducts,windAloft,mapRangeText,navTest,joyMove,mfdSoftInit,mapData:typeof MAP_DATA==="undefined"?null:MAP_DATA,ringCenter,setNavData,NAVD,vorOn,topoColor,terrainColor,topoGrid,topoPaint,topoExtent,topoScaleY,unprojLL,projLL,topoScaleOn,mapSetupFields,nrstRows,nrstFreqs,wptFreqs,nrstWx,chartHas,airspaceMessages,airspaceAlerts,setAlerts,auxField,auxStep,tripEte,raimText,sbasOk,posText,xmList,checkAlerts,stdBaro,svt,svtSet,svtLoad,svtWhy,svtGround,svtCam,svtAt,svtXY,svtBoxes,svtRoute,svtGl,fltaNeed,fltaCheck,fltaInhibited,svtStep,terPopKey,alertsTurn,drawRoadShield,svtProject,svtOn,chanEnt,facMatch,wpeBack,setMfdPage,compOn,planPt,ptkOn,ptkWhy,ptkPt,ptkStep,closestPoint,fplWinOpen,turnArc,aprShort,catUsed,catPut,fplXml,fplParse,catTake,planView,planEdit,planName,fplTitle,catTurn,catClear,catProc,nameOpen,atkAdd,atkOpen,atkRoom,idParts,ptrToggle,ptrMove,ptrSpot,ptrOn,loadWpt,fplSeg,catEdit,holdsAt,procTitle,vnvShown,alongPlan,vnvPrompt,vnvPath,vnvStep,vnvAlt,numOpen,numTurn,numType,numEnt,tempAlt,minsAlt,procNextField,procKind,procLegs,drawMapSymbols,holdEntryPath,procChoices,transOf,iafOf,procTrans,fplMenu,fplDo,catDo,planSave,planLoad,awyOpen,awyTurn,awyEnt,airwaysAt,airwayEntry,procRemove,routeLegs,wpeTabs,dtoTurn,holdTurn,wpeOpen,wpeTurn,wpeType,wpeMatch,fplClear,fmsWin,fplTurn,fplAt,legShown,turnPrompt,locOf,obsPress,obsLabel,turnAhead,flightPhase,legTo,angDiff,clearPlan,fafIdx,procService,procApply,loadHold,holdExpired,holdInbound,holdEntry,holdAtPresentPosition,removeHold,fplSplice,fplAddAirway,airwayFixes,pubAlt,legRole,legAltAt,txtW,EIS_DUAL,EIS_KINDS,drawEIS,drawEisFull,LEAN_DY,setFail,eisReadings,leanEgts,leanChts,leanReset,leanStep,FAIL_NAMES,navSignal,failAlerts,brgTo,destPt,distNm,AIRCRAFT,startAircraft,checklistText,placeMapLabels,mapWpts,drawMapSymbol,fsScale,fsEnter,fsExit,fsLayout,get fsMode(){return fsMode;},S,MAP_DATA:(typeof MAP_DATA!=="undefined"?MAP_DATA:null),ringContains,airspaceVisible,aptSizeClass,aptRangeNm,aptRunwayFt,obstacleColor,obstacleVisible,drawObstacles,OBSTACLE_META:(typeof OBSTACLE_META!=="undefined"?OBSTACLE_META:null),OBSTACLES:(typeof OBSTACLES!=="undefined"?OBSTACLES:null),wpt,WPTS,PROCDB,SETUP_FIELDS,afcsPress,swapFreq,stepFreq,stepSim,cdiDev,activeDest,onSoftkey,fplAdd,fplDelete,activateLeg,dtoActivate,procLoad,setupCycle,nearest,dtoMatches,legStats,rightKey,entPress,clrPress,fmsTurn,RANGE_STEPS,drumOffset,altDrum,iasDrum,dtoCancel,procCycleAirport,procOpen,procEnt,procTurn,procChooseOption,procActivateApproach,procVectorToFinal,procMissed,procRemoveApproach,suspPress,fplRows,aprLoaded,finalCourse,procOptionDisabled,procList,procSel,wptSearch,nrstSelect,setAircraft,vnvCalc,vnvAdjust,vnvCancel,U,dispAngle,nearestApt,clockStrings,cdiFullScale,dataBarValue,stepFreq,openDtoWindow,openPageMenu,menuChoose,wptRows,nearestOfKind,chkToggle,checklistCats,checklistLines,checklistFieldSize,checklistTail,chkEmergIdx,chkIsDone,mfdSoftLabels,pfdSoftLabels,PFD_SOFT,PROC_OPTIONS,cdiLabel,cdiCycle,vertDev,dtkLeg,toFrom,noseAdjust,afcsCapture,setBaro,setAltBug,fdCommands,xtkNm,sequenceCheck,handCommands,startTrainerApproach,baroOffset,WX,wxFetchLive,wxCsv,wxFrzContours,wxBlitzDecode:(typeof wxBlitzDecode!=="undefined"?wxBlitzDecode:undefined),wxParseSfc,wxParseGairmet,wxMarkLive,wxIsLive,windAloft,legWind,parseMetar,metarCat,wxAgeMin,wxExpired,chartOpen,chartList,tripCalc,tripInputs,lruRows,mfdSoftState,sunTimes,audioPress,audioIcsMode,audioKnob,audioKnobPush,gaPress,cwsPress,apDiscPress,mapCfg,mapSetupFields,mapSetupOpen,mapSetupClose,mapSetupTurn,mapSetupEnt,mapSymbolItem,mapItemVisible,autoZoomStep,autoZoomRangeIdx,autoZoomEnabled,turnRange,MAP_GROUPS,MAP_AVIATION_ITEMS,MAP_LAND_ITEMS,vnvEnable,vnvConstraint,altTarget,vnvArmable,vnvIndications,vnvDirectTo,dtoEnt,dtoClr,instanceHeard,instanceClaim,instancePaused,startSim,SIM_RATES,setSimRate,stepSimRate,setInstructor,foreflightState,setForeFlight,get foreflight(){return{on:ff.on,url:ff.url,posts:ff.posts,sent:ff.sent,lastError:ff.lastError};},slewTo,slewNamed,slewMatches,slewPreset,slewRunway,parseLatLon,leverList,hasLever,setLever,stepLever,buildQuadrant,syncQuadrant,flapCfg,flapPositions,flapLimitBands,flapSnap,setFlaps,stepFlaps,flapState,flapStall,flapVfe,propRpmSel,mixModel,engineState,ambientPressure,manifoldPressure,densityRatio,powerAvailable,audioChannels,drainAudioEvents,peekAudioEvents,voiceClip,voiceClipIds,renderTone,renderChannelLoop,morsePcm,audioCatalogue,get instructorOpen(){return instrOpen;},get simRate(){return simRate;},get simStarted(){return simStarted;},get instanceSuperseded(){return instSuperseded;}};
