"use strict";
/* Mobile/touch slice 1 (Guy Dec 20 2026): mobile ONLY. Desktop mouse
   behaviour/visuals unchanged; this file no-ops unless coarse pointer
   (or ?mobile=1 preview). Single faithful unit + PFD|MFD toggle,
   knob scrub sheet, canvas pinch/pan, iOS shell. Portrait control
   deck deferred: portrait gets scaled single unit + toggle + sheet. */
(function(){
 const UNIT_W=1446,UNIT_H=946;
 // Pure helpers (harness-asserted): pinch ratio -> discrete range steps,
 // scrub distance -> detents. Pinch out (ratio>1) zooms in = range idx-.
 function pinchRangeSteps(ratio){ if(!(ratio>0))return 0;
  const v=Math.log(ratio)/Math.log(1.25); return Math.trunc(v+Math.sign(v)*1e-9); }
 function scrubDetents(px,per){ return Math.trunc(px/(per||24)); }
 if(typeof globalThis!=="undefined")globalThis.__mobileHelpers={pinchRangeSteps,scrubDetents};
 const coarse=typeof window!=="undefined"&&window.matchMedia&&
   window.matchMedia("(pointer:coarse)").matches;
 const forced=typeof location!=="undefined"&&/[?&]mobile=1/.test(location.search||"");
 if(!coarse&&!forced)return;
 if(!document.body||!document.getElementById)return;
 document.body.classList.add("mobile-mode");
 let shown="pfd",scale=1;
 const units=document.getElementById("units");
 const pfdU=document.getElementById("pfdUnit"),mfdU=document.getElementById("mfdUnit");
 // --- PFD|MFD toggle + hint (mobile chrome, not G1000) ---
 const bar=document.createElement("div"); bar.id="mobileBar";
 bar.innerHTML='<div class="seg" role="tablist">'+
  '<button id="mbPfd" class="on">PFD</button><button id="mbMfd">MFD</button></div>'+
  '<span class="hint">Hold a knob for scrub controls · tap knob sides −/+ · pinch map/chart</span>';
 // Public chrome wraps #units in main#trainer, so header and #units are
 // no longer siblings: insert before #trainer (falling back to #units)
 // via the anchor's own parent. Inserting via header.parentNode threw
 // NotFoundError on mobile, killing layout and blanking the panel.
 const trainer=document.getElementById("trainer");
 const anchor=trainer&&trainer.parentNode?trainer:units;
 if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(bar,anchor);
 const btnP=bar.querySelector("#mbPfd"),btnM=bar.querySelector("#mbMfd");
 function showUnit(which){ shown=which;
  if(pfdU)pfdU.style.display=which==="pfd"?"block":"none";
  if(mfdU)mfdU.style.display=which==="mfd"?"block":"none";
  btnP.classList.toggle("on",which==="pfd"); btnM.classList.toggle("on",which==="mfd");
  layout(); }
 btnP.onclick=()=>showUnit("pfd"); btnM.onclick=()=>showUnit("mfd");
 function layout(){ if(document.fullscreenElement)return; // FS snap owns layout
  const vw=window.innerWidth||UNIT_W;
  const top=units.getBoundingClientRect?units.getBoundingClientRect().top+window.scrollY:0;
  const availH=Math.max(200,(window.innerHeight||UNIT_H)-top);
  scale=Math.min(vw/UNIT_W,availH/UNIT_H);
  units.style.height=Math.round(UNIT_H*scale)+"px";
  for(const u of[pfdU,mfdU]){ if(!u)continue;
   u.style.transform=`translateX(${Math.max(0,(vw-UNIT_W*scale)/2)}px) scale(${scale})`; } }
 window.addEventListener("resize",layout);
 window.addEventListener("orientationchange",()=>setTimeout(layout,60));
 // --- Knob scrub sheet ---
 const sheet=document.createElement("div"); sheet.id="knobSheet";
 sheet.innerHTML='<div class="ks-head"><span class="ks-title"></span>'+
  '<span class="ks-value"></span><button class="ks-close" aria-label="Close">✕</button></div>'+
  '<div class="ks-seg"><button data-ring="outer">Outer</button>'+
  '<button data-ring="inner">Inner</button></div>'+
  '<div class="ks-row"><button class="ks-step" data-dir="-1">−</button>'+
  '<div class="ks-scrub"><span>◀ scrub ▶</span></div>'+
  '<button class="ks-step" data-dir="1">+</button>'+
  '<button class="ks-push">PUSH</button></div>';
 document.body.appendChild(sheet);
 const ksTitle=sheet.querySelector(".ks-title"),ksValue=sheet.querySelector(".ks-value"),
  ksSeg=sheet.querySelector(".ks-seg"),ksScrub=sheet.querySelector(".ks-scrub"),
  ksPush=sheet.querySelector(".ks-push");
 let cur=null,ring="inner",idleT=null,valT=null;
 function knobName(k){ return k.label.split(" — ")[0]; }
 function ringLabels(k){ const n=knobName(k);
  if(/NAV tuning|COM tuning/.test(n))return["Outer · MHz","Inner · kHz"];
  if(/CRS\/BARO/.test(n))return["Outer · CRS","Inner · BARO"];
  if(/^FMS/.test(n))return["Outer · group","Inner · page/cursor"];
  return["Outer","Inner"]; }
 function fmtFreq(v){ return v.toFixed(3).replace(/0+$/,"").replace(/\.$/,".0"); }
 function readback(k){ const n=knobName(k);
  try{
   if(/NAV tuning/.test(n)){const i=(S.tuneNav||"NAV1")==="NAV2"?1:0;
    return `NAV${i+1} ${fmtFreq(S.nav[i].a)} / ${fmtFreq(S.nav[i].s)}`;}
   if(/COM tuning/.test(n)){const i=(S.tuneCom||"COM1")==="COM2"?1:0;
    return `COM${i+1} ${fmtFreq(S.com[i].a)} / ${fmtFreq(S.com[i].s)}`;}
   if(/NAV VOL/.test(n))return "NAV ID "+(S.navId[0]?"on":"off");
   if(/COM VOL/.test(n))return "COM SQ "+(S.comSq[0]?"on":"off");
   if(/^HDG/.test(n))return "HDG bug "+String(Math.round(S.hdgBug)).padStart(3,"0")+"°";
   if(/^ALT/.test(n))return "ALT bug "+S.altBug+" ft";
   if(/CRS\/BARO/.test(n))return `CRS ${String(Math.round(S.crs)).padStart(3,"0")}° · ${S.baro.toFixed(2)} inHg`;
   if(/^RANGE/.test(n)){ if(k.unit==="pfdUnit")return "Inset "+RANGE_STEPS[S.pfd.insetRangeIdx]+" NM";
    if(S.mfd.chart)return "Chart zoom "+(mfdSoftInit().chartZoom||1).toFixed(2)+"×";
    return "Range "+RANGE_STEPS[S.mfd.rangeIdx]+" NM"; }
   if(/^FMS/.test(n))return k.unit==="pfdUnit"?"PFD window":"Page "+S.mfd.page;
  }catch(_){}
  return ""; }
 function refresh(){ if(cur)ksValue.textContent=readback(cur); }
 function armIdle(){ if(idleT)clearTimeout(idleT);
  idleT=setTimeout(closeSheet,8000); }
 function closeSheet(){ sheet.classList.remove("open"); cur=null;
  if(idleT)clearTimeout(idleT); if(valT)clearInterval(valT); valT=null; }
 function openSheet(k,initialRing){ cur=k;
  ring=k.dual?(initialRing||k.lastRing||"inner"):"inner";
  ksTitle.textContent=knobName(k)+(k.unit==="pfdUnit"?" · PFD":" · MFD");
  ksSeg.style.display=k.dual?"flex":"none";
  const labs=ringLabels(k);
  ksSeg.querySelectorAll("button").forEach((b,i)=>{ b.textContent=labs[i];
   b.classList.toggle("on",b.dataset.ring===ring); });
  ksPush.style.display=k.pushFn?"block":"none";
  ksPush.textContent=k.dblFn?"PUSH · hold=STD":"PUSH";
  sheet.classList.add("open"); refresh(); armIdle();
  if(valT)clearInterval(valT); valT=setInterval(refresh,400); }
 if(typeof globalThis!=="undefined")globalThis.openKnobSheet=openSheet;
 ksSeg.querySelectorAll("button").forEach(b=>{ b.onclick=()=>{
  ring=b.dataset.ring; if(cur)cur.lastRing=ring;
  ksSeg.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
  armIdle(); }; });
 sheet.querySelector(".ks-close").onclick=closeSheet;
 sheet.querySelectorAll(".ks-step").forEach(b=>{ b.onclick=()=>{
  if(cur){cur.turn(+b.dataset.dir,ring,false); refresh(); armIdle();} }; });
 // PUSH: tap = pushFn, long-press = dblFn (BARO STD), no push on release after hold
 let pushHold=null,pushHeld=false;
 ksPush.addEventListener("pointerdown",()=>{ pushHeld=false;
  if(cur&&cur.dblFn)pushHold=setTimeout(()=>{pushHeld=true;cur.dblFn();refresh();},500); });
 ksPush.addEventListener("pointerup",()=>{ if(pushHold)clearTimeout(pushHold);
  if(cur&&!pushHeld&&cur.pushFn)cur.pushFn(); refresh(); armIdle(); });
 ksPush.addEventListener("pointercancel",()=>{ if(pushHold)clearTimeout(pushHold); });
 // Scrub strip: horizontal drag, 24 screen px/detent, flick momentum decay
 let scrub=null,momentum=null;
 ksScrub.addEventListener("pointerdown",e=>{ e.preventDefault();
  if(momentum){clearInterval(momentum);momentum=null;}
  scrub={x:e.clientX,acc:0,lastT:performance.now(),vel:0};
  try{ksScrub.setPointerCapture(e.pointerId);}catch(_){} armIdle(); });
 ksScrub.addEventListener("pointermove",e=>{ if(!scrub||!cur)return;
  const dx=e.clientX-scrub.x; scrub.x=e.clientX; scrub.acc+=dx;
  const now=performance.now(),dt=Math.max(1,now-scrub.lastT); scrub.lastT=now;
  scrub.vel=0.7*scrub.vel+0.3*(dx/dt*1000); // px/s
  const steps=scrubDetents(scrub.acc,24);
  if(steps){ scrub.acc-=steps*24;
   const dir=steps>0?1:-1;
   for(let i=0;i<Math.abs(steps);i++)cur.turn(dir,ring,false);
   if(navigator.vibrate)try{navigator.vibrate(3);}catch(_){}
   refresh(); }
  armIdle(); });
 const endScrub=()=>{ if(!scrub)return; const vel=scrub.vel; scrub=null;
  if(!cur||Math.abs(vel)<350)return;
  let v=vel; // flick: detents decay ~12%/tick
  momentum=setInterval(()=>{ if(!cur){clearInterval(momentum);momentum=null;return;}
   const steps=scrubDetents(v*0.05,24);
   if(!steps||Math.abs(v)<120){clearInterval(momentum);momentum=null;return;}
   const dir=steps>0?1:-1;
   for(let i=0;i<Math.min(6,Math.abs(steps));i++)cur.turn(dir,ring,false);
   v*=0.82; refresh(); },50); };
 ksScrub.addEventListener("pointerup",endScrub);
 ksScrub.addEventListener("pointercancel",endScrub);
 // --- Canvas gestures: drag pan, pinch range/chart, double-tap ---
 function canvasGestures(cv,isPFD){ if(!cv)return;
  const pts=new Map(); let pinch0=0,range0=0,zoom0=1,lastTap=0,moved=0,downAt=0;
  const dist=()=>{ const[a,b]=[...pts.values()];
   return Math.hypot(a.x-b.x,a.y-b.y); };
  cv.addEventListener("pointerdown",e=>{ if(e.pointerType==="mouse")return;
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); moved=0; downAt=Date.now();
   try{cv.setPointerCapture(e.pointerId);}catch(_){}
   if(pts.size===2){ pinch0=dist(); range0=isPFD?S.pfd.insetRangeIdx:S.mfd.rangeIdx;
    zoom0=S.mfd.chart?(mfdSoftInit().chartZoom||1):1; } });
  cv.addEventListener("pointermove",e=>{ const p=pts.get(e.pointerId);
   if(!p)return;
   const dx=(e.clientX-p.x)/scale,dy=(e.clientY-p.y)/scale;
   moved+=Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y);
   p.x=e.clientX; p.y=e.clientY;
   if(pts.size===2&&pinch0>0){ const ratio=dist()/pinch0;
    if(!isPFD&&S.mfd.chart){ mfdSoftInit().chartZoom=clamp(zoom0*ratio,0.6,4); }
    else { const steps=pinchRangeSteps(ratio);
     if(isPFD)S.pfd.insetRangeIdx=clamp(range0-steps,0,RANGE_STEPS.length-1);
     else { S.mfd.rangeIdx=clamp(range0-steps,0,RANGE_STEPS.length-1);
      S.mfd.range=RANGE_STEPS[S.mfd.rangeIdx]; } }
    return; }
   if(pts.size!==1||moved<4)return;
   if(isPFD){ if(S.pfd.insetPan){S.pfd.insetPanX+=dx;S.pfd.insetPanY+=dy;} }
   else if(S.mfd.chart){ const m=mfdSoftInit();
    m.chartPanX+=dx;m.chartPanY+=dy; }
   else if(S.mfd.page==="NAVMAP"||S.mfd.page==="WX"){
    S.mfd.cursorOn=true; S.mfd.panX+=dx; S.mfd.panY+=dy; } });
  const up=e=>{ const wasTwo=pts.size===2; pts.delete(e.pointerId);
   if(pts.size<2)pinch0=0;
   if(wasTwo&&moved<10&&Date.now()-downAt<350){ // two-finger tap = range out
    if(isPFD)S.pfd.insetRangeIdx=clamp(S.pfd.insetRangeIdx+1,0,RANGE_STEPS.length-1);
    else if(!S.mfd.chart){S.mfd.rangeIdx=clamp(S.mfd.rangeIdx+1,0,RANGE_STEPS.length-1);
     S.mfd.range=RANGE_STEPS[S.mfd.rangeIdx];} return; }
   if(pts.size===0&&moved<10&&Date.now()-downAt<350){
    const now=Date.now();
    if(now-lastTap<350){ lastTap=0; // double-tap: range in / chart fit toggle
     if(isPFD)S.pfd.insetRangeIdx=clamp(S.pfd.insetRangeIdx-1,0,RANGE_STEPS.length-1);
     else if(S.mfd.chart){const m=mfdSoftInit();
      m.chartZoom=m.chartZoom>1.4?1:2; m.chartPanX=0;m.chartPanY=0;}
     else {S.mfd.rangeIdx=clamp(S.mfd.rangeIdx-1,0,RANGE_STEPS.length-1);
      S.mfd.range=RANGE_STEPS[S.mfd.rangeIdx];} }
    else lastTap=now; } };
  cv.addEventListener("pointerup",up);
  cv.addEventListener("pointercancel",e=>{pts.delete(e.pointerId);pinch0=0;});
 }
 canvasGestures(document.getElementById("pfdUnitcv"),true);
 canvasGestures(document.getElementById("mfdUnitcv"),false);
 // Wake lock for training sessions (iOS 16.4+), best-effort on first tap
 document.addEventListener("pointerdown",function wl(){
  document.removeEventListener("pointerdown",wl);
  try{ if(navigator.wakeLock)navigator.wakeLock.request("screen").catch(()=>{}); }catch(_){}
 },{once:false});
 showUnit("pfd");
 if(typeof globalThis!=="undefined")globalThis.__mobile={showUnit,openSheet,closeSheet,
  get shown(){return shown;},get scale(){return scale;}};
})();
