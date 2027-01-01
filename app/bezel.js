"use strict";
const AFCS158=[["AP","FD"],["HDG","ALT"],["NAV","VNV"],["APR","BC"],["VS","NOSE UP"],["FLC","NOSE DN"]]; // GFC700 labels [guide]
const RKEYS=[["D→","MENU"],["FPL","PROC"],["CLR","ENT"]];
// Concentric dual knobs (bezel-inventory §3): outer ring ⌀40 (CRS/BARO 39),
// inner knob ⌀28-29. Hit-test by radius from knob centre: r<=inner/2 is the
// inner disc, inner/2<r<=d/2 the outer annulus, beyond d/2 (square corners)
// is not the knob at all. Single knobs report "inner" (their only ring).
function knobRing(dx,dy,d,innerD){ const r=Math.hypot(dx,dy);
 if(r>d/2)return null;
 if(innerD&&r>innerD/2)return "outer";
 return "inner"; }
// FMS page groups [guide 1.6]: cursor off, outer cycles group and inner
// cycles page within group. Cursor/menu/window active: LARGE (outer)
// knob moves cursor/highlights field, SMALL (inner) enters characters
// and values. FMS push toggles cursor.
const FMS_GROUPS=[["MAP",["NAVMAP","TRAFFIC","STRMSCP","WX","TERRAIN"]],
 ["WPT",["WPTAPT","WPTINT","WPTNDB","WPTVOR","WPTUSR"]],
 ["AUX",["TRIP","UTILITY","GPS","SETUP","XM","SYSTEM"]],
 ["FPL",["FPL","FPLCAT"]],["LST",["CHKLIST"]], // [guide Fig 1-22, 1-25, 1-26]
 ["NRST",["NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR","NRSTUSR","NRSTFREQ","NRSTAIRSPACE"]]];
function fmsPageGroup(page){ const g=FMS_GROUPS.find(([,pages])=>pages.includes(page)); return g?g[0]:null; }
function setMfdPage(page){ S.mfd.pagePtr=false;S.mfd.ownMap=null; if(page!=="PROC")S.proc.into=S.proc.chan=null; fmsDrop("MFD",true); if(S.dtoWin&&S.dtoWin.unit!=="PFD")dtoClose(); S.mfd.catEdit=S.mfd.mapSetup=false; S.mfd.wxInfo=null; S.mfd.wxLegend=false; // per-page WPT/NRST cursor: switching pages
 // must not carry a list index into a different list
 const m0=mfdSoftInit();m0.wptCursors??={};
 if(WPT_KIND[S.mfd.page])wptLeave();else if(S.mfd.page.startsWith("WPT")||S.mfd.page.startsWith("NRST"))
  m0.wptCursors[S.mfd.page]=S.wptCursor;
 if(WPT_KIND[page])wptOpen(page);else if(page.startsWith("WPT")||page.startsWith("NRST"))
  S.wptCursor=m0.wptCursors[page]||0;
 if(S.mfd.page!==page)S.mfd.prevPage=S.mfd.page; if(!["FPL","FPLCAT","PROC"].includes(S.mfd.page))S.mfd.basePage=S.mfd.page;
 S.mfd.page=page; S.mfd.tabsUntil=0; S.mfd.fplPtr=false; S.mfd.ptr=[0,0]; S.mfd.panX=S.mfd.panY=0; S.mfdSoft=0; S.mfd.cursorOn=false; S.mfd.menu=null; S.mfd.info=S.mfd.measure=S.mfd.arspc=null; S.mfd.chart=false; S.mfd.nrstKept=null; S.mfd.nrstK=S.mfd.nrstWx=0; nrstTop(); }
// Circular knob drag helpers (harness-asserted): wrapped angular delta
// in radians; clockwise on screen (atan2 y-down) is positive = turn +1.
function knobAngleDelta(a0,a1){ let d=a1-a0;
 while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return d; }
const KNOB_DETENT_RAD=Math.PI/5; // 36deg of finger travel = 1 detent
const KNOBS=[]; // registry for mobile scrub sheet (label/unit/dual/turn/push)
// Semantic bezel-control events for hosts driving an external sim
// (package mountUnit onControlEvent): every knob detent/push, key and
// softkey reports {type, control, ring?, dir?, index?} with the host
// unit id. Null in the trainer, so behaviour there is unchanged.
let bezelControlHook=null;
function bezelEmit(unit,ev){ if(bezelControlHook){ try{bezelControlHook(unit,ev);}catch(_){} } }
if(typeof globalThis!=="undefined"){ globalThis.KNOBS=KNOBS; globalThis.knobRing=knobRing; globalThis.knobAngleDelta=knobAngleDelta; globalThis.KNOB_DETENT_RAD=KNOB_DETENT_RAD; globalThis.fmsPageGroup=fmsPageGroup; globalThis.FMS_GROUPS=FMS_GROUPS; }
function el(tag,cls,txtv){const e=document.createElement(tag);if(cls)e.className=cls;if(txtv!=null)e.textContent=txtv;return e;}
function knobArrows(host,x,y,d,dual){ // white rotation arrows baked around knobs in bezel art
 if(!document.createElementNS)return;
 const R=d/2+7,svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox",`0 0 ${2*R+8} ${2*R+8}`);
 svg.style.cssText=`position:absolute;left:${x-R-4}px;top:${y-R-4}px;width:${2*R+8}px;height:${2*R+8}px;pointer-events:none`;
 const arc=(r,a0,a1)=>{const p0=[R+4+r*Math.cos(a0),R+4+r*Math.sin(a0)],p1=[R+4+r*Math.cos(a1),R+4+r*Math.sin(a1)];
  return `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${r},${r} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;};
 const head=(r,a,dir)=>{const px=R+4+r*Math.cos(a),py=R+4+r*Math.sin(a);
  const tx=-Math.sin(a)*dir,ty=Math.cos(a)*dir,nx=Math.cos(a),ny=Math.sin(a);
  return `M${(px+tx*6).toFixed(1)},${(py+ty*6).toFixed(1)} L${(px-tx*2+nx*3.4).toFixed(1)},${(py-ty*2+ny*3.4).toFixed(1)} L${(px-tx*2-nx*3.4).toFixed(1)},${(py-ty*2-ny*3.4).toFixed(1)} Z`;};
 let paths="";
 for(const sgn of[-1,1]){const a0=-Math.PI/2+sgn*0.55,a1=-Math.PI/2+sgn*1.25;
  paths+=`<path d="${arc(R,Math.min(a0,a1),Math.max(a0,a1))}" fill="none" stroke="#eee" stroke-width="2"/>`;
  paths+=`<path d="${head(R,a1,sgn)}" fill="#eee"/>`;
  if(dual){const r2=d*0.34+5,b0=-Math.PI/2+sgn*0.7,b1=-Math.PI/2+sgn*1.45;
   paths+=`<path d="${arc(r2,Math.min(b0,b1),Math.max(b0,b1))}" fill="none" stroke="#ddd" stroke-width="1.6"/>`;
   paths+=`<path d="${head(r2,b1,sgn)}" fill="#ddd"/>`;}}
 svg.innerHTML=paths;host.appendChild(svg);}
// dual = inner-knob diameter in px (28/29 per inventory §3) or falsy for a
// single knob. fn(dir,outer,shift): outer=true for the outer ring.
// Wheel/drag/right-click act on the ring under the pointer (radius from
// centre); Shift flips to the other ring as an override. Clicking the
// centre disc pushes (the physical inner knob pushes); clicking the outer
// annulus steps the outer ring +1. Vertical drag rotates the ring grabbed
// at pointerdown, one detent per 20 screen px, and suppresses the
// trailing click. Wheel: deltas accumulate, 100px = 1 detent, so one
// mouse notch (deltaY 100, or 3 lines) = one detent and trackpad
// micro-deltas no longer step per event (Guy Dec 20: way too sensitive).
// Two knobs are told apart by touch [guide Fig 1-3]: HDG has three finger
// notches in its face, and the CRS one is a triangle inside the BARO ring.
// The shape turns with the knob, so it needs no pointer.
const KNOB_FACE={
 notches:[90,210,330].map(a=>`<circle cx="${(50*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(50*Math.sin(a*Math.PI/180)).toFixed(1)}" r="21"/>`).join(""),
 triangle:'<path d="M0,-31 L26.8,15.5 L-26.8,15.5 Z"/>'};
function makeKnob(unit,x,y,d,label,fn,pushFn,dual,opts){ const host=document.getElementById(unit);
 const control=label.split(" —")[0];
 if(pushFn){ const pf=pushFn; pushFn=()=>{ pf(); bezelEmit(unit,{type:"push",control}); }; }
 if(opts&&opts.dblFn){ const df=opts.dblFn; opts={...opts,dblFn:()=>{ df(); bezelEmit(unit,{type:"dblpush",control}); }}; } const k=el("div","knob");k.style.cssText=`left:${x-d/2}px;top:${y-d/2}px;width:${d}px;height:${d}px`;k.innerHTML="<span class=\"inner\"></span><span class=\"ptr\"></span>";
 k.title=label+(dual?" — wheel/drag outer ring vs inner disc by radius, Shift flips ring, click centre pushes, click ring steps +1, right-click steps −1":" — wheel/drag rotates, click pushes, right-click steps −1");
 if(d>=24&&!(opts&&opts.arrows===false))knobArrows(host,x,y,d,dual);
 const innerEl=k.children&&k.children[0],ptr=k.children&&k.children[1];
 if(dual&&innerEl&&innerEl.style){ const p=dual/d*100,o=(100-p)/2;
  innerEl.style.cssText=`left:${o}%;top:${o}%;width:${p}%;height:${p}%`; }
 const shape=opts&&opts.shape;let face=null;
 if(shape&&innerEl){ k.className+=" "+shape;
  innerEl.innerHTML=`<svg viewBox="-50 -50 100 100">${KNOB_FACE[shape]}</svg>`;
  face=innerEl.firstElementChild; }
 const ang={outer:0,inner:0};
 const turn=(dir,ring,sh)=>{ if(drag)drag.turned=(drag.turned||0)+1;
  ang[ring]=(ang[ring]+dir*(ring==="outer"?7.5:15))%360;
  if(face&&ring==="inner")face.style.transform=`rotate(${ang.inner}deg)`;
  else if(ptr&&ptr.style){ // pointer tick sits in the ring that turned
   if(dual&&ring==="outer"){ptr.style.top="1%";ptr.style.height="13%";ptr.style.transformOrigin="50% 377%";}
   else if(dual){ptr.style.top="17%";ptr.style.height="20%";ptr.style.transformOrigin="50% 165%";}
   ptr.style.transform=`rotate(${ang[ring]}deg)`; }
  fn(dir,ring==="outer",!!sh); bezelEmit(unit,{type:"knob",control,ring,dir}); };
 // Ring under the pointer; null outside the knob disc. Coordinate-less
 // synthetic events default to outer for wheel/right-click (coarse ring)
 // and inner for click (push), matching the pre-radius behaviour.
 const ringAt=(e,fallback)=>{ let dx,dy;
  if(e&&typeof e.offsetX==="number"&&typeof e.offsetY==="number"){dx=e.offsetX-d/2;dy=e.offsetY-d/2;}
  else if(e&&typeof e.clientX==="number"&&k.getBoundingClientRect){const r=k.getBoundingClientRect();dx=e.clientX-r.left-d/2;dy=e.clientY-r.top-d/2;}
  else return fallback;
  return knobRing(dx,dy,d,dual||0); };
 const effRing=(e,fallback)=>{ const r=ringAt(e,fallback);
  if(!r)return null;
  return (dual&&e&&e.shiftKey)?(r==="outer"?"inner":"outer"):r; };
 let wheelAcc=0,wheelAt=0;
 k.addEventListener("wheel",e=>{e.preventDefault();const r=effRing(e,dual?"outer":"inner");if(!r)return;
  const now=Date.now(); if(now-wheelAt>300)wheelAcc=0; wheelAt=now;
  const px=e.deltaMode===1?e.deltaY*40:e.deltaMode===2?e.deltaY*400:e.deltaY;
  if(Math.sign(px)!==Math.sign(wheelAcc))wheelAcc=0;
  wheelAcc+=px;
  const steps=Math.trunc(wheelAcc/100);
  if(steps){wheelAcc-=steps*100;
   const dir=steps<0?1:-1;
   for(let i=0;i<Math.min(3,Math.abs(steps));i++)turn(dir,r,e.shiftKey);} },{passive:false});
 let drag=null,suppressClick=false;
 // Mobile/touch (pointerType touch/pen only; desktop mouse unchanged):
 // vertical scrub detents are 20 SCREEN px (clientY, scale-independent),
 // tap left/right third = -/+, tap centre = push, double-tap centre =
 // dblFn (BARO STD), hold 380ms = knob scrub sheet (mobile.js).
 const reg={el:k,unit,label,dual:!!dual,turn,pushFn:pushFn||null,
  dblFn:(opts&&opts.dblFn)||null,lastRing:dual?"inner":"inner"};
 KNOBS.push(reg);
 let downInfo=null,holdTimer=null,lastCentreTap=0;
 const fracX=e=>{ if(e&&typeof e.clientX==="number"&&k.getBoundingClientRect){
    const r=k.getBoundingClientRect(); if(r.width)return (e.clientX-r.left)/r.width; }
   if(e&&typeof e.offsetX==="number")return e.offsetX/d; return 0.5; };
 // Touch tap = push/step, decided on pointerUP, not the trailing click:
 // real finger taps jitter, and cumulative |dy| movement used to trip
 // click-suppression so the push never fired (Guy Dec 21 touchscreen).
 // A tap is short (<380ms, before hold-sheet), stays within 14 screen
 // px displacement from touchdown, and turned no detents. Dual inner
 // disc anywhere pushes (physical inner knob); single-knob centre
 // half pushes, outer quarters step -/+; dual outer annulus steps.
 const handleTouchTap=info=>{ const f=info.frac,r=info.ring; reg.lastRing=r;
  const rad=Math.hypot(f-0.5,(info.fracY??0.5)-0.5);
  const push=()=>{ const now=Date.now();
   if(reg.dblFn&&now-lastCentreTap<400){lastCentreTap=0;reg.dblFn();return;}
   lastCentreTap=now;
   if(pushFn)pushFn(); else turn(1,r,false); };
  if(dual&&r==="inner"){push();return;}
  if(!dual&&rad<=0.38){push();return;} // generous centre push disc (HDG SYNC)
  if(f<0.18){turn(-1,r,false);return;}
  if(f>0.82){turn(1,r,false);return;}
  if(dual){turn(1,r,false);return;} // outer annulus top/bottom
  push(); };
 k.addEventListener("pointerdown",e=>{ let r=effRing(e,"inner");
  const touch=e.pointerType==="touch"||e.pointerType==="pen";
  if(!r&&touch)r=dual?"outer":"inner"; // enlarged mobile hit corners
  if(!r)return;
  const sx=typeof e.clientX==="number"?e.clientX:e.offsetX,
        sy=typeof e.clientY==="number"?e.clientY:e.offsetY;
  drag={touch,ring:r,shift:!!e.shiftKey,y:sy||0,acc:0,moved:0,ang:null,angAcc:0,
        sx,sy,maxDist:0,turned:0};
  downInfo={touch,frac:fracX(e),fracY:(()=>{ if(typeof e.clientY==="number"&&k.getBoundingClientRect){const rr=k.getBoundingClientRect(); if(rr.height)return (e.clientY-rr.top)/rr.height;} return typeof e.offsetY==="number"?e.offsetY/d:0.5; })(),ring:r,at:Date.now()};
  if(touch&&typeof globalThis!=="undefined"&&globalThis.openKnobSheet){
   if(holdTimer)clearTimeout(holdTimer);
   holdTimer=setTimeout(()=>{ if(drag&&drag.maxDist<=14&&!drag.turned){
     suppressClick=true; drag=null; downInfo=null;
     globalThis.openKnobSheet(reg,r); } },380); }
  if(k.setPointerCapture&&e.pointerId!=null){try{k.setPointerCapture(e.pointerId);}catch(_){}} });
 k.addEventListener("pointermove",e=>{ if(!drag){ // hover: show which ring the wheel would turn
    const r=effRing(e,null); if(k.dataset){if(r)k.dataset.ring=r;else delete k.dataset.ring;} return; }
  const y=(typeof e.clientY==="number"?e.clientY:e.offsetY)||0,dy=y-drag.y; drag.y=y;
  drag.moved+=Math.abs(dy);
  {const mx=typeof e.clientX==="number"?e.clientX:e.offsetX;
   if(typeof mx==="number"&&typeof drag.sx==="number")
    drag.maxDist=Math.max(drag.maxDist,Math.hypot(mx-drag.sx,y-drag.sy));
   else if(typeof drag.sy==="number")
    drag.maxDist=Math.max(drag.maxDist,Math.abs(y-drag.sy));}
  if(drag.maxDist>14&&holdTimer){clearTimeout(holdTimer);holdTimer=null;}
  // Circular drag (dogfood Dec 21): finger circling the dial turns it.
  // Angle about knob centre (screen coords, scale-proof); centre
  // deadzone avoids angle noise near the hub. Tangential travel must
  // dominate vertical travel for the angular path, else the legacy
  // vertical scrub below handles it -- never both for one event.
  let circled=false;
  if(typeof e.clientX==="number"&&typeof e.clientY==="number"&&k.getBoundingClientRect){
   const r=k.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   const dx=e.clientX-cx,dyy=e.clientY-cy,rad=Math.hypot(dx,dyy);
   const dead=Math.max(18,r.width*0.30); // hub angle noise -> erratic HDG
   if(rad>dead){ const ang=Math.atan2(dyy,dx);
    if(drag.ang!=null){ const da=knobAngleDelta(drag.ang,ang);
     if(Math.abs(da)*rad>0.6*Math.abs(dy)&&Math.abs(da)<1.2){ circled=true;
      drag.angAcc+=da; drag.moved+=Math.abs(da)*rad;
      let n=0; while(drag.angAcc>=KNOB_DETENT_RAD&&n<2){turn(1,drag.ring,drag.shift);drag.angAcc-=KNOB_DETENT_RAD;n++;}
      n=0; while(drag.angAcc<=-KNOB_DETENT_RAD&&n<2){turn(-1,drag.ring,drag.shift);drag.angAcc+=KNOB_DETENT_RAD;n++;}
      if(Math.abs(drag.angAcc)>KNOB_DETENT_RAD)drag.angAcc=Math.sign(drag.angAcc)*KNOB_DETENT_RAD; } }
    drag.ang=ang; }
   else drag.ang=null; } // re-entering from hub: no angle jump
  if(!circled){ drag.acc+=dy;
   const px=drag.touch?26:20; let n=0;
   while(drag.acc<=-px&&n<2){turn(1,drag.ring,drag.shift);drag.acc+=px;n++;}
   n=0; while(drag.acc>=px&&n<2){turn(-1,drag.ring,drag.shift);drag.acc-=px;n++;}
   drag.acc=Math.max(-px,Math.min(px,drag.acc)); } });
 const endDrag=(e,cancelled)=>{ if(holdTimer){clearTimeout(holdTimer);holdTimer=null;}
  const info=downInfo,wasDrag=drag; drag=null;
  if(!cancelled&&info&&info.touch&&wasDrag&&
     Date.now()-info.at<380&&wasDrag.maxDist<=14&&!wasDrag.turned){
   suppressClick=true; downInfo=null; handleTouchTap(info); return; }
  if(wasDrag&&(wasDrag.turned||wasDrag.maxDist>4||wasDrag.moved>4))
   suppressClick=true; };
 k.addEventListener("pointerup",e=>endDrag(e,false));
 k.addEventListener("pointercancel",e=>endDrag(e,true));
 k.addEventListener("pointerleave",()=>{ if(k.dataset)delete k.dataset.ring; });
 k.addEventListener("click",e=>{ if(suppressClick){suppressClick=false;return;}
  if(downInfo&&downInfo.touch){ // click-only touch (no pointerup seen)
   const info=downInfo; downInfo=null; handleTouchTap(info); return; }
  const raw=ringAt(e,"inner"); if(!raw)return;
  if(pushFn&&raw==="inner"&&!(dual&&e&&e.shiftKey))pushFn();
  else { const r=effRing(e,"inner"); if(r)turn(1,r,e&&e.shiftKey); } });
 if(opts&&opts.dblFn)k.addEventListener("dblclick",e=>{
  if(downInfo&&downInfo.touch)return; // touch double-tap handled in click
  if(ringAt(e,"inner")==="inner")opts.dblFn(); });
 k.addEventListener("contextmenu",e=>{e.preventDefault();
  if(downInfo&&downInfo.touch)return; // iOS long-press callout, not -1
  const r=effRing(e,dual?"outer":"inner");if(r)turn(-1,r,e.shiftKey);});
 host.appendChild(k); return k; }
function makeKey(unit,x,y,label,fn,w=66,h=35,cls){ const host=document.getElementById(unit); const b=el("button","key"+(cls?" "+cls:""),label);
 if(label==="D\u2192"){ // Direct-To key: arrow shaft crosses THROUGH the D
  b.innerHTML='<svg width="38" height="18" viewBox="0 0 38 18" aria-label="Direct-To">'+
   '<path d="M12 2.8V15.2H15.5A6.2 6.2 0 0 0 15.5 2.8Z" fill="none" stroke="#f0f0f0" stroke-width="2"/>'+
   '<path d="M5.5 9H26" stroke="#f0f0f0" stroke-width="1.1"/><path d="M25 4.4L33.5 9L25 13.6Z" fill="#f0f0f0"/></svg>';
  b.style.lineHeight="0"; }
 b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
 const control=label==="⇄"?(x<600?"NAV SWAP":"COM SWAP"):label;
 b.onclick=()=>{ fn(); bezelEmit(unit,{type:"key",control}); };
 host.appendChild(b);return b; }
// A canvas of the display's 1024 by 768 is stretched on a high-density
// screen, and everything on it is blurred. This gives it 1 to 3 times the
// pixels, as many as it takes up on the screen; drawing stays in display px.
function fitCanvas(ctx){ const cv=ctx.canvas;
 const r=cv&&cv.getBoundingClientRect?cv.getBoundingClientRect():null;
 if(!r||!r.width)return;
 const k=clamp(Math.ceil(r.width*((typeof window!=="undefined"&&window.devicePixelRatio)||1)/1024-0.05),1,3);
 if(cv.width!==1024*k){cv.width=1024*k;cv.height=768*k;} }
function buildUnit(unit,isPFD){
 const host=document.getElementById(unit); host.className="unit";
 const cv=el("canvas"); cv.width=1024;cv.height=768; cv.id=unit+"cv"; host.appendChild(cv);
 // Label boxes stay inside the 121px columns (104px control field):
 // centred labels 104 wide, so right-column boxes end at x1265 not 1273.
 const lbl=(t,x,y)=>{const s=el("div","lbl",t);s.style.cssText=`left:${x-80}px;top:${y}px;width:160px`;host.appendChild(s);return s;};
 // left column centres x55, right x1213 (frame coords, inventory §3)
 makeKnob(unit,102,86,59,"NAV VOL — push toggles NAV ID audio",
  d=>{const i=(S.tuneNav||"NAV1")==="NAV2"?1:0; S.vol.nav[i]=clamp(S.vol.nav[i]+d,0,10);},
  ()=>{const i=(S.tuneNav||"NAV1")==="NAV2"?1:0; S.navId[i]=!S.navId[i];});
 // swap keys: NAV rect x63-95, COM x1169-1203, both y206-228
 makeKey(unit,128,136,"⇄",()=>swapFreq(S.tuneNav||"NAV1"),47,27,"swap");
 // dual tuning knobs: outer ring MHz, inner disc kHz; push cycles 1-2
 makeKnob(unit,102,214,74,"NAV tuning — outer ring MHz, inner disc kHz", (d,outer)=>stepFreq(S.tuneNav||"NAV1",outer,d),()=>{S.tune=(S.tuneNav||"NAV1")==="NAV1"?"NAV2":"NAV1"; S.tuneNav=S.tune;},50);
 makeKnob(unit,1338,214,74,"COM tuning — outer ring MHz, inner disc kHz",(d,outer)=>stepFreq(S.tuneCom||"COM1",outer,d),()=>{S.tune=(S.tuneCom||"COM1")==="COM1"?"COM2":"COM1"; S.tuneCom=S.tune;},50);
 makeKnob(unit,1332,86,59,"COM VOL — push toggles squelch",
  d=>{const i=(S.tuneCom||"COM1")==="COM2"?1:0; S.vol.com[i]=clamp(S.vol.com[i]+d,0,10);},
  ()=>{const i=(S.tuneCom||"COM1")==="COM2"?1:0; S.comSq[i]=!S.comSq[i];});
 {const ck=makeKey(unit,1271,136,"⇄",()=>swapFreq(S.tuneCom||"COM1"),47,27,"swap");
  if(ck.addEventListener){let t=null,held=false; // hold ~2s = EMERG 121.500 [guide]
   ck.addEventListener("pointerdown",()=>{held=false;
    t=setTimeout(()=>{held=true;const i=(S.tuneCom||"COM1")==="COM2"?1:0;
     S.com[i].a=121.5;},2000);});
   ck.addEventListener("pointerup",()=>{if(t)clearTimeout(t);});
   ck.onclick=()=>{if(!held){swapFreq(S.tuneCom||"COM1");bezelEmit(unit,{type:"key",control:"COM SWAP"});}};}}
 // Left knob is HDG on BOTH units (identical GDU bezels, guide Fig 1-3;
 // CRS is the right CRS/BARO inner disc). Guy Dec 20: MFD was mislabelled CRS.
 makeKnob(unit,102,366,86,"HDG — click pushes HDG SYNC",hdgBugBy,()=>{S.hdgBug=Math.round(S.hdg);},0,{shape:"notches"});
 // ALT knob (55,678) is in the shared frame artwork on both units
 makeKnob(unit,102,848,86,"ALT — outer ring thousands, inner disc hundreds [guide]",
  (d,outer)=>altKnob(d,outer),()=>{},58);
 // AFCS grid 158: cols centres 34/78 -> x19/63, rows centres 449+34k
 AFCS158.forEach((row,r)=>row.forEach((lab,ci)=>{ const b=makeKey(unit,ci?106:32,452+r*53,lab,()=>afcsPress(lab==="NOSE UP"?"UP":lab==="NOSE DN"?"DN":lab)); if(lab.startsWith("NOSE")&&b.style)b.style.fontSize="11px";b.style.lineHeight="1.05"; }));
 // right CRS/BARO + RANGE + keys + FMS (both units, per bezel inventory)
 // CRS/BARO: outer ring BARO, inner disc CRS [guide p. 8]; push = CRS CTR (baked label),
 // double-click centre = BARO STD.
 makeKnob(unit,1338,366,78,"CRS/BARO — outer ring BARO, inner disc CRS, double-click centre BARO STD",
  (d,outer)=>{ if(outer)setBaro(S.baro+d*0.01); else turnCrs(d); },
  ()=>centerCrs(),53,
  {dblFn:stdBaro,shape:"triangle"});
 // RANGE/PAN: pan-arrow ring (r≈32) is the artwork around this knob, so no
 // extra rotation arrows on top of it.
 makeKnob(unit,1338,516,66,"RANGE — turn: range; push: pointer on and off, the arrows or I/J/K/L move it",
  (d)=>{ const isPFD=onPfd(unit); if(isPFD)turnRange(true,d); // PFD RANGE = inset range
   else if(S.mfd.chart){const m=mfdSoftInit();
    m.chartZoom=clamp(m.chartZoom*(d>0?0.8:1.25),0.6,4);} // clockwise shows more, as on a map [CFII]
   else turnRange(false,d); },
  ()=>{ const isPFD=onPfd(unit); if(isPFD){S.pfd.insetPan=!S.pfd.insetPan; // PUSH PAN on PFD inset [guide]
    if(!S.pfd.insetPan){S.pfd.insetPanX=0;S.pfd.insetPanY=0;} return;}
   ptrToggle(); },0,{arrows:false}); // push = pan cursor on/off [guide]; centre on exit [I]
 // The Joystick pushed to a side: moves the pointer, the inset or the chart, again while it is held
 for(const[s,x,y,dx,dy]of[["\u25b2",1338,471,0,-1],["\u25bc",1338,561,0,1],["\u25c0",1293,516,-1,0],["\u25b6",1383,516,1,0]]){const b=el("button","joy");b.textContent=s;b.title="Joystick: move the pointer";b.style.cssText=`position:absolute;left:${x-12}px;top:${y-12}px;width:24px;height:24px`;
  let t=null;const go=()=>{joyMove(onPfd(unit),dx*14,dy*14);bezelEmit(unit,{type:"key",control:"PAN "+s});},off=()=>{if(t)clearInterval(t);t=null;};
  if(b.addEventListener){b.addEventListener("pointerdown",()=>{go();off();t=setInterval(go,70);});for(const e of["pointerup","pointerleave","pointercancel"])b.addEventListener(e,off);b.addEventListener("click",e=>{if(e&&e.detail===0)go();});} // by keyboard too
  host.appendChild(b);}
 RKEYS.forEach((row,r)=>row.forEach((lab,ci)=>{ const b=makeKey(unit,ci?1342:1268,616+r*53,lab,()=>rightKey(lab,isPFD));
  if(lab==="CLR"&&b.addEventListener){let t=null,held=false;
   b.addEventListener("pointerdown",()=>{held=false;t=setTimeout(()=>{held=true;clrPress(true,onPfd(unit));},700);});
   b.addEventListener("pointerup",()=>{if(t)clearTimeout(t);});
   b.onclick=()=>{if(!held){rightKey("CLR",isPFD);bezelEmit(unit,{type:"key",control:"CLR"});}};} })); // CLR tap back-out, hold NAV MAP [guide]
 // FMS: outer ring page group, inner disc page-within-group / cursor
 makeKnob(unit,1338,848,86,"FMS — outer ring page group, inner disc page/cursor, push cursor", (d,outer)=>{ const isPFD=onPfd(unit); S.fmsUnit=unitName(isPFD); if(isPFD){
   if(fmsWinTurn("PFD",d,outer));
   else if(S.pfdMenu){const m=S.pfdMenu,off=m.disabled||[];let i=m.idx+Math.sign(d);while(off.includes(m.items[i]))i+=Math.sign(d);if(m.items[i])m.idx=i;}
   else if(codeOn())codeTurn(d,outer);
   else if(pfdWindow()==="DTO")dtoTurn(d,outer);
   else if(S.pfd.setup)setupTurn(d,outer);   else if(pfdWindow()==="DME"){const dw=S.pfd.dmeWin; // opens the list; ENT selects, CLR or push cancels [guide p. 122]
    dw.pick=DME_MODES[clamp(DME_MODES.indexOf(dw.pick||dw.src)+(dw.pick?d:0),0,2)];}
   else if(S.pfd.procWindow)procKnob("PFD",d,outer); // large FMS highlights option/field [guide]
   else if(S.pfd.fplWindow){ // cursor not required on PFD; large knob highlights wpt [guide]
    if(outer)fplTurn(d,false); else if(S.fplHead==null)wpeOpen("PFD",d,"FPL"); }
   else if(S.pfd.nrstWindow)nrstTurn(d);
   else if(S.pfdPanel==="ALERTS")alertsTurn(d);
   else if(S.pfdPanel==="TMR"){ // large/outer highlights, small/inner enters [guide]
    refsTurn(d,outer); }
   else if(S.pfdPanel!=="ALERTS")turnRange(true,d); } else fmsTurn(d,outer); },
  ()=>{ const isPFD=onPfd(unit); S.fmsUnit=unitName(isPFD); const w=fmsWin(S.fmsUnit);
   if(w)S[FMS_WINS[w]]=null; // cancels what is being entered, and nothing else [guide p. 122, 219; I for the others]
   else if(isPFD?S.pfdMenu:S.mfd.menu){if(isPFD)S.pfdMenu=null;else S.mfd.menu=null;} // removes the menu [guide p. 29]
   else if(isPFD&&codeOn())codeDrop();
   else if(S.dtoWin&&S.dtoWin.unit===unitName(isPFD))dtoClose(); // [I]
   else if(!isPFD&&S.mfd.page==="PROC"&&S.proc.chan)Object.assign(S.proc,{chan:null,stage:0}); // as CLR does [I]
   else if(!isPFD&&wptMine()&&!S.mfd.mapSetup)wptPush();
   else if((isPFD?S.pfd.procWindow:S.mfd.page==="PROC")&&procChoices())S.proc.shut=true; // leaves the list [guide p. 242]
   else if(isPFD){ if(S.pfdPanel==="TMR")S.refs.cursor=true;
    else if(pfdWindow()==="DME")S.pfd.dmeWin.pick=null;
    else if(S.pfd.nrstInfo)S.pfd.nrstInfo=false; // back to the list [I]
    else if(S.pfd.nrstWindow)Object.assign(S.pfd,{nrstCur:!S.pfd.nrstCur,nrstFreq:false});
    else if(S.pfd.fplWindow)S.pfd.fplCursorOn=!S.pfd.fplCursorOn; } // push toggles flashing cursor [guide]
   else if(S.mfd.editing)S.mfd.editing=false; // the old value stays
   else if(wxWin()&&!S.mfd.mapSetup)wxShut();
   else if(S.mfd.mapSetup)mapSetupClose(); // FMS push returns to base page [guide]
   else if(S.mfd.catEdit&&S.mfd.cursorOn&&S.mfd.page==="FPLCAT")S.mfd.catEdit=S.mfd.cursorOn=false; // leaves the Stored Flight Plan Page [guide p. 212]
   else if(S.mfd.arspc)S.mfd.arspc=null;
   else if(["NAVMAP","WX"].includes(S.mfd.page))ptrToggle();
   else{S.mfd.cursorOn=!S.mfd.cursorOn;S.mfd.tabsUntil=0;S.vnv.edit=false;if(S.mfd.cursorOn&&NRST_BOXES[S.mfd.page])nrstBox(NRST_BOXES[S.mfd.page][0]);if(S.mfd.cursorOn&&S.mfd.page==="FPL"){S.fplCursor=clamp(S.fplActive+1,0,S.fpl.length);S.fplHead=null;S.fplAlt=false;}} },58);
 // softkeys: face 48x33 y825-858, pitch 85.45 centres 161.1+85.45k,
 // ▲ bbox ≈24x11 centred y842 (face styling in style.css .skey/.tri)
 for(let i=0;i<12;i++){ const b=el("button","skey"); b.innerHTML='<span class="tri">▲</span>';
  b.style.cssText=`left:${253.7+85.45*i-35}px;top:855px`;
  b.onclick=()=>{b.classList.add("pressed");setTimeout(()=>b.classList.remove("pressed"),220);onSoftkey(isPFD?"PFD":"MFD",i);bezelEmit(unit,{type:"softkey",control:"SOFTKEY",index:i+1});}; document.getElementById(unit).appendChild(b); }
 // Baked-label redraw at measured positions (bezel-inventory s3)
 const sub=(t,x,y)=>{const e=el("div","lbl sub",t);e.style.cssText=`left:${x-80}px;top:${y}px;width:160px`;host.appendChild(e);};
 const lab2=(t,x,y,size,align)=>{const e=el("div","lbl",t);
  e.style.cssText=`left:${x}px;top:${y}px;width:56px;font-size:${size||8}px;text-align:${align||"left"}`;host.appendChild(e);};
 // Photo labels (Guy RealSimGear photo): PUSH VOL ID/SQ, NAV/COM PUSH
 // 1-2, HDG PUSH HDG SYNC, ALT, EMERG, CRS-BARO PUSH CRS CTR, RANGE
 // PUSH PAN, DFLT NAV + FMS PUSH CRSR. No logo.
 // Tidy pass (Guy Dec 20): every label clear of knob discs, rotation
 // arrows (top arcs, extent ~d/2+11 above centre), pan triangles and
 // neighbouring keys; mirrored left/right where the photo mirrors.
 lab2("PUSH",8,78,12);lab2("VOL",8,93,12);lab2("ID",8,108,12);
 lbl("NAV",76,138);sub("PUSH",102,256);lbl("1-2",102,270);
 lbl("HDG",102,290);sub("PUSH HDG",102,414);sub("SYNC",102,428); // both units
 lbl("ALT",102,768);
 lab2("EMERG",1248,168,11);
 lab2("PUSH",1398,78,12);lab2("VOL",1398,93,12);lab2("SQ",1398,108,12);
 lbl("COM",1370,138);sub("PUSH",1338,256);lbl("1-2",1338,270);
 const cb=lbl("",1338,292); // CRS is the triangle, BARO the ring around it
 cb.innerHTML='CRS<svg class="ring" viewBox="0 0 30 20"><path d="M0 10H9.5M25 10H30M8.2 5A8.4 8.4 0 1 1 8.2 15M15 5L19.8 13.2H10.2Z"/></svg>BARO';sub("PUSH CRS",1338,412);sub("CTR",1338,426);
 lbl("RANGE",1338,444);sub("PUSH",1338,580);lbl("PAN",1338,593);
 lab2("DFLT",1252,768,12);lab2("NAV",1252,783,12);
 lbl("FMS",1370,768);sub("PUSH",1338,894);sub("CRSR",1338,908);
 // HDG triangle marker right of HDG knob (photo)
 {const t=el("div");t.style.cssText="position:absolute;left:166px;top:344px;width:0;height:0;border-top:22px solid transparent;border-bottom:22px solid transparent;border-left:30px solid #2c2c2c;filter:drop-shadow(1px 1px 1px rgba(255,255,255,.25))";host.appendChild(t);}
 // screws (20,175)/(20,687)/(1246,175)/(1246,687), tan photocell dots,
 // softkey tick marks y808-824 at key centres
 for(const[x,y]of[[35,53],[1411,53],[35,893],[1411,893]]){const e=el("div","screw");e.style.cssText=`left:${x-12}px;top:${y-12}px`;host.appendChild(e);}
 for(const[x,y,d]of[[1378,53,17],[102,925,18]]){const e=el("div","dot");e.style.cssText=`left:${x-d/2}px;top:${y-d/2}px;width:${d}px;height:${d}px`;host.appendChild(e);}
 for(let i=0;i<12;i++){const e=el("div","tick");e.style.cssText=`left:${253.7+85.45*i-1}px;top:838px`;host.appendChild(e);}
 // no POWER button in photo: top corners are screws + VOL knobs
 return cv.getContext("2d");
}

// --- Centre stack: GMA 1347 audio panel (between the GDUs [guide
// sec.1]) plus the yoke/throttle AFCS switches, which live off the
// GDUs in the aircraft. Key grid is the panel's own: two columns,
// COM MIC keys left of their COM receiver keys, red DISPLAY BACKUP
// at the bottom. A lit white triangle above a key = selected.
const AUDIO_ROWS=[
 ["COM1 MIC","COM1"],["COM2 MIC","COM2"],["COM3 MIC","COM3"],
 ["COM 1/2","TEL"],["PA","SPKR"],["MKR/MUTE","HI SENS"],
 ["DME","NAV1"],["ADF","NAV2"],["AUX",null],["MAN SQ","PLAY"],
 ["PILOT","COPLT"]];
const AUDIO_TITLES={
 "COM1 MIC":"COM1 MIC — transmit on COM1 (also selects COM1 receive audio)",
 "COM2 MIC":"COM2 MIC — transmit on COM2 (also selects COM2 receive audio)",
 "COM1":"COM1 — hear COM1 receiver audio",
 "COM2":"COM2 — hear COM2 receiver audio",
 "COM3 MIC":"COM3 MIC — not used in Cessna Nav III aircraft",
 "COM3":"COM3 — not used in Cessna Nav III aircraft",
 "COM 1/2":"COM 1/2 split COM — not used in Cessna Nav III aircraft",
 "TEL":"TEL telephone — not used in Cessna Nav III aircraft",
 "PA":"PA passenger address — 182T only; deselects the COM transmitter",
 "SPKR":"SPKR — cabin speaker for COM/NAV receiver audio",
 "MKR/MUTE":"MKR/MUTE — marker beacon audio on/off; stops clearance playback",
 "HI SENS":"HI SENS — marker beacon receiver high sensitivity",
 "DME":"DME — DME audio on/off",
 "NAV1":"NAV1 — hear NAV1 receiver audio (ident)",
 "ADF":"ADF — ADF receiver audio on/off",
 "NAV2":"NAV2 — hear NAV2 receiver audio (ident)",
 "AUX":"AUX — not used in Cessna Nav III aircraft",
 "MAN SQ":"MAN SQ — manual intercom squelch (then push the PILOT/PASS knob for SQ)",
 "PLAY":"PLAY — play back recorded COM audio; press again for the previous recording, MKR/MUTE stops",
 "PILOT":"PILOT — pilot intercom isolation (with COPLT = CREW)",
 "COPLT":"COPLT — copilot intercom isolation (with PILOT = CREW)"};
function audioKeyLit(lab){ const a=S.audio;
 return {"COM1 MIC":a.mic===1,"COM2 MIC":a.mic===2,
  "COM1":a.comRx[0],"COM2":a.comRx[1],"PA":a.pa,"SPKR":a.spkr,
  "MKR/MUTE":a.mkr,"HI SENS":a.hiSens,"DME":a.dme,"ADF":a.adf,
  "NAV1":a.navRx[0],"NAV2":a.navRx[1],"MAN SQ":a.manSq,
  "PLAY":a.playBlock>0,"PILOT":a.pilotIso,"COPLT":a.copltIso}[lab]||false; }
let centreRefresh=null;
function buildCentrePanel(unit){
 const host=document.getElementById(unit); host.className="centre-unit";
 const head=el("div","centre-head","Audio panel · GMA 1347"); host.appendChild(head);
 const panel=el("div","audio-panel"); panel.id="audioPanel"; host.appendChild(panel);
 // makeKnob looks its host up by id: the panel is in the document
 // by the time the knob is made below.
 const keys={};
 for(const row of AUDIO_ROWS){
  if(row[0]==="PILOT"){ const t=el("div","ics-crew","CREW"); panel.appendChild(t); }
  const r=el("div","audio-row"); panel.appendChild(r);
  for(const lab of row){
   if(!lab){ const dot=el("div","audio-dot"); r.appendChild(dot); continue; }
   const b=el("button","audio-key");
   b.innerHTML='<span class="audio-tri">▲</span><span>'+lab.replace(" ","<br>")+"</span>";
   b.title=AUDIO_TITLES[lab]||lab;
   if(b.dataset)b.dataset.key=lab;
   b.onclick=()=>{ audioPress(lab); if(centreRefresh)centreRefresh(); };
   r.appendChild(b); keys[lab]=b; }
  if(row[0]==="PILOT"){ const t=el("div","ics-label","ICS ISOLATION"); panel.appendChild(t); } }
 const knobLab=el("div","audio-knob-labels");
 knobLab.innerHTML="<span>PILOT</span><span class=\"volsq\"><b data-vs=\"VOL\">VOL</b> <b data-vs=\"SQ\">SQ</b></span><span>PASS</span>";
 panel.appendChild(knobLab);
 const spacer=el("div","audio-knob-space"); panel.appendChild(spacer);
 makeKnob("audioPanel",116,586,76,
  "PILOT/PASS intercom — inner disc PILOT, outer ring PASS, push switches VOL/SQ (MAN SQ first)",
  (d,outer)=>{ audioKnob(d,outer); if(centreRefresh)centreRefresh(); },
  ()=>{ audioKnobPush(); if(centreRefresh)centreRefresh(); },44);
 const backup=el("button","display-backup","");
 backup.title="DISPLAY BACKUP — manual reversionary mode (PFD + engine on both displays); press again to return to normal";
 if(backup.dataset)backup.dataset.key="DISPLAY BACKUP";
 backup.onclick=()=>{ audioPress("DISPLAY BACKUP"); if(centreRefresh)centreRefresh(); };
 panel.appendChild(backup);
 const backupLab=el("div","display-backup-label","DISPLAY BACKUP"); panel.appendChild(backupLab);
 const status=el("div","audio-status"); host.appendChild(status);
 const yokeHead=el("div","centre-head","Yoke & throttle switches"); host.appendChild(yokeHead);
 const yoke=el("div","yoke-box"); host.appendChild(yoke);
 const yokeBtn=(lab,sub,title,fn)=>{
  const b=el("button","yoke-key");
  b.innerHTML="<b>"+lab+"</b><span>"+sub+"</span>"; b.title=title;
  if(b.dataset)b.dataset.key=lab;
  if(fn)b.onclick=fn; yoke.appendChild(b); return b; };
 const gaBtn=yokeBtn("GA","go-around · throttle switch",
  "GA go-around switch (above the throttle) — flight director wings-level 7° pitch-up, autopilot disconnects, missed approach activates",
  ()=>{ gaPress(); if(centreRefresh)centreRefresh(); });
 const cwsBtn=yokeBtn("CWS","hold to hand-fly · yoke button",
  "CWS control wheel steering (yoke) — hold to hand-fly with the autopilot engaged; release to re-engage at the new reference",
  null);
 if(cwsBtn.addEventListener){
  const on=e=>{ if(e&&e.preventDefault)e.preventDefault();
   cwsPress(true); if(centreRefresh)centreRefresh(); };
  const off=()=>{ cwsPress(false); if(centreRefresh)centreRefresh(); };
  cwsBtn.addEventListener("pointerdown",on);
  cwsBtn.addEventListener("pointerup",off);
  cwsBtn.addEventListener("pointerleave",off);
  cwsBtn.addEventListener("pointercancel",off); }
 const discBtn=yokeBtn("AP DISC","disconnect autopilot · red yoke switch",
  "AP DISC autopilot disconnect (red yoke switch) — disconnects the autopilot; press again to silence the disconnect alert",
  ()=>{ apDiscPress(); if(centreRefresh)centreRefresh(); });
 centreRefresh=()=>{
  for(const lab in keys){ const b=keys[lab];
   const dim=AUDIO_UNUSED.includes(lab)||(lab==="PA"&&S.aircraft!=="182T");
   b.className="audio-key"+(audioKeyLit(lab)?" lit":"")+(dim?" dim":""); }
  backup.className="display-backup"+(S.displayBackup?" lit":"");
  if(knobLab.querySelectorAll)knobLab.querySelectorAll("[data-vs]").forEach(e=>{
   e.className=e.dataset&&e.dataset.vs===S.audio.knobMode?"on":""; });
  const mode=audioIcsMode();
  status.textContent="Intercom: "+({ALL:"ALL — everyone hears the radios and each other",
   PILOT:"PILOT isolated — pilot hears the radios, cabin talks among themselves",
   COPILOT:"COPLT isolated — pilot and passengers hear the radios and each other",
   CREW:"CREW — pilot and copilot hear the radios, passengers isolated"}[mode])+
   (S.audio.playBlock?" · Playback: "+(S.audio.playBlock===1?"last recording":"recording "+S.audio.playBlock+" back")+" (MKR/MUTE stops)":"")+
   (S.displayBackup?" · DISPLAY BACKUP reversionary":"");
  gaBtn.className="yoke-key"+(S.afcs.pitchCoupled==="GA"||S.afcs.rollCoupled==="GA"?" lit":"");
  cwsBtn.className="yoke-key"+(S.afcs.cws?" lit":"");
  discBtn.className="yoke-key disc"+(apAlert()?" lit":""); };
 centreRefresh();
 return centreRefresh; }

// A window for the FMS on this unit takes the keys first: questions, identifier entry, holds, airways
function fmsWin(unit){ return S.num&&S.num.unit===unit&&S.fmsAsk&&S.fmsAsk.onName?"NUM":S.fmsAsk&&S.fmsAsk.unit===unit?"ASK":S.num&&S.num.unit===unit?"NUM":S.wpe&&S.wpe.unit===unit?"WPE":S.fplWin&&S.fplWin.unit===unit?"FPLWIN":S.holdEdit&&(S.holdEdit.unit||"MFD")===unit?"HOLD":S.awy&&S.awy.unit===unit?"AWY":""; }
const FMS_WINS={ASK:"fmsAsk",NUM:"num",WPE:"wpe",FPLWIN:"fplWin",HOLD:"holdEdit",AWY:"awy"},unitName=isPFD=>isPFD?"PFD":"MFD";
// Another page or window was asked for: nothing half entered stays, for a later ENT to carry out. `told`: a message stays
function fmsDrop(unit,told){ for(const k of Object.values(FMS_WINS))if(S[k]&&(S[k].unit||"MFD")===unit&&!(told&&S[k].note))S[k]=null; if(unit==="MFD")S.mfd.editing=false; else codeDrop(); }
// The DTO window and its identifier entry are one thing on one unit:
// closing the window must take the entry with it, or the PFD draws a
// Direct-To entry whose window is gone (fuzz seed 3).
function dtoClose(){ const u=S.dtoWin&&S.dtoWin.unit; S.dtoWin=null;
 if(S.wpe&&S.wpe.use==="DTO"&&(!u||S.wpe.unit===u))S.wpe=null; }
// The transponder code by knob: the small one enters two digits, the large one goes to the other two, ENT completes it.
// CLR, a push or another window: the code stays as it was [guide p. 127]
const codeOn=()=>S.pfdSoft===4&&S.xpdr.entry!=null;
function codeDrop(){ if(codeOn()){S.xpdr.entry=null;S.pfdSoft=3;} }
// By softkey: active 5 seconds after the fourth digit, given up 10 seconds after the last one before it. By knob: active
// 10 seconds after the last turn, or with ENT [guide p. 127]
function codeClock(){ const X=S.xpdr; if(!codeOn()||X.at==null)return; const dt=S.time-X.at,all=X.entry.length===4; if(X.keys===false){if(all&&dt>10)codeEnt();}else if(all&&dt>=5){codeEnt();S.pfdSoft=0;}else if(!all&&dt>10)codeDrop(); }
if(typeof globalThis!=="undefined")globalThis.codeClock=codeClock;
function codeTurn(d,outer){ const X=S.xpdr; X.keys=false; const now=String(X.code).padStart(4,"0"),e=X.entry,k=e.length>2?2:0,two=e.slice(k,k+2).padEnd(2,"0"); S.xpdrSoftAt=X.at=S.time;
 if(outer)X.entry=d<0?e.slice(0,2):e.length>2?e:(e.length===2?e:now.slice(0,2))+now.slice(2);
 else X.entry=e.slice(0,k)+((parseInt(e.length?two:now.slice(0,2),8)+d+64)%64).toString(8).padStart(2,"0"); }
function codeEnt(){ const X=S.xpdr; if(X.entry.length===4){X.code=parseInt(X.entry,10);X.entry=null;S.pfdSoft=3;} }
function fmsWinKey(unit,key){ const w=fmsWin(unit),yes=key==="ENT"; if(!w)return false;
 if(w==="ASK"){if(yes&&S.fmsAsk.onName)S.fmsAsk.onName=false;else fmsAnswer(yes);}
 else if(w==="NUM"){ if(yes)numEnt(); else S.num=null; }
 else if(w==="WPE"){ if(yes)wpeEnt(); else if(S.wpe.dup)S.wpe.dup=null; else{const made=S.wpe.use==="WPTNEW";S.wpe=null;if(made&&!wptBack())S.mfd.cursorOn=false;} } // no new waypoint
 else if(w==="AWY"){ if(yes)awyEnt(); else if(S.awy.field)S.awy.field--; else S.awy=null; }
 else if(w==="FPLWIN"){ if(yes)fplWinEnt(); else S.fplWin=null; }
 else if(!yes)S.holdEdit=null;
 else holdEnt();
 return true; }
function fmsWinTurn(unit,d,outer){ const w=fmsWin(unit); if(!w)return false;
 if(w==="ASK"){const q=S.fmsAsk;if(q.name!=null&&outer&&(d<0&&!q.no||d>0&&q.onName))q.onName=d<0;else if(q.onName)nameOpen(unit,q.name,q.rename);else if(!q.note)q.no=d>0;}
 else if(w==="NUM")numTurn(d,outer);
 else if(w==="WPE")wpeTurn(d,outer);
 else if(w==="AWY")awyTurn(d);
 else if(w==="FPLWIN")fplWinTurn(d,outer);
 else holdTurn(d,outer);
 return true; }
// Parallel track, temperature compensation, closest point of the plan [guide p. 219-221, 226, 246-247]
function fplWinOpen(kind,unit){ const L=aprLoaded(); S.fplWin={kind,unit,field:kind==="PTK"&&ptkOn()?2:0,...kind==="PTK"?{right:ptkOn()?S.ptk.nm>0:false,nm:ptkOn()?Math.abs(S.ptk.nm):1}:kind==="COMP"?{temp:compOn()?S.comp.temp:compTemp(L.apt)}:{}}; }
const compTemp=apt=>{const m=WX.metars[apt],t=m&&/ (M?\d\d)\/(M?\d\d)? /.exec((m.raw||"")+" ");return t?+t[1].replace("M","-"):15;}; // starts at the airport's own, if there is a report [I]
const ptkNm=w=>w.right?w.nm:-w.nm;
function fplWinTurn(d,outer){ const w=S.fplWin; d=Math.sign(d);
 if(w.kind==="PTK"){ if(ptkOn())return; if(outer)w.field=clamp(w.field+d,0,2); else if(w.field===0)w.right=!w.right; else if(w.field===1)w.nm=clamp(w.nm+d,1,50); } // 1 to 50 [guide p. 219]
 else if(w.kind==="COMP"){ if(outer)w.field=clamp(w.field+d,0,1); else if(!w.field)w.temp=clamp(w.temp+d,-60,60); }
 else if(!outer)wpeOpen(w.unit,d,"CPF"); }
function fplWinEnt(){ const w=S.fplWin,L=aprLoaded();
 if(w.kind==="PTK"){ if(w.field<2){w.field++;return;} if(ptkOn())S.ptk=null; else{if(ptkWhy(ptkNm(w)))return;S.ptk={nm:ptkNm(w),key:ptkKey()};} S.ptkFail=null; gpsCrs(); S.fplWin=null; }
 else if(w.kind==="COMP"){ if(!w.field){w.field=1;return;} S.comp=compOn()?null:{apt:L.apt,cifp:L.p.cifp,temp:w.temp}; S.fplWin=null; }
 else if(w.to)S.fplWin=null; }
// Hold At window [guide p. 226-227]: the course defaults to the leg into the waypoint
const HOLD_FIELDS=["course","dir","mode","len","turn","efc","act"];
function holdOpen(unit,fix,idx){ const st=idx>0?legStats(idx-1):null,here=!fix;
 S.holdEdit={unit,fix:fix||"P.POS",here,idx,field:here?2:0,course:here?Math.round(S.trk)||360:st?st.dtk||360:Math.round(brgTo({lat:S.lat,lon:S.lon},wpt(fix)))||360,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT",efc:""}; }
function holdEnt(){ const h=S.holdEdit; if(h.field<6){h.field++;return;} S.holdEdit=null;
 if(h.here)return holdAtPresentPosition(h); if(!h.dto)return loadHold(h.fix,h,h.idx);
 const d=h.dto; dtoActivate(d.id,d.idx,{course:d.crs}); dtoVnv(d); loadHold(h.fix,h,S.dtoIndex??-1); if(d.unit==="MFD"&&S.mfd.page!=="FPL")setMfdPage("NAVMAP"); }
function holdTurn(d,outer){ const h=S.holdEdit;
 if(outer)h.field=clamp(h.field+d,h.here?2:0,6);
 else if(h.field===0)numOpen(h.unit||"MFD","hcrs","000.",String(h.course).padStart(3,"0")+"\u00b0",v=>{h.course=v%360||360;h.field=1;});
 else if(h.field===1)h.dir=h.dir==="INBOUND"?"OUTBOUND":"INBOUND";
 else if(h.field===2){h.mode=h.mode==="TIME"?"DIST":"TIME";h.len=h.mode==="TIME"?1:4;}
 else if(h.field===3){const t=h.mode==="TIME"; // minutes and seconds, or miles and tenths
  if(t)numOpen(h.unit||"MFD","hlen","00.60",holdTime(h.len),(v,s)=>{const[m,x]=s.split(":").map(Number);h.len=clamp(m+x/60,.25,20);h.field=4;});
  else numOpen(h.unit||"MFD","hlen","00.0..",h.len.toFixed(1).padStart(4,"0")+"NM",v=>{h.len=clamp(v,.5,99);h.field=4;});}
 else if(h.field===4)h.turn=h.turn==="RIGHT"?"LEFT":"RIGHT";
 else if(h.field===5){const n=new Date(),e=h.efc||String(n.getUTCHours()).padStart(2,"0")+String(n.getUTCMinutes()).padStart(2,"0");
  numOpen(h.unit||"MFD","hefc","00.60...",e.slice(0,2)+":"+e.slice(2)+"UTC",(v,s)=>{const[H,M]=s.slice(0,5).split(":").map(Number);h.efc=String(H%24).padStart(2,"0")+String(M).padStart(2,"0");h.field=6;});} }
// Direct-to window: identifier, altitude, offset, course, ACTIVATE? [guide p. 189-192]
const DTO_STAGES=["edit","fac","city","alt","ofs","crs","activate","hold"];
function dtoTurn(d,outer=false){ const w=S.dtoWin;
 if(outer){w.stage=DTO_STAGES[clamp(DTO_STAGES.indexOf(w.stage)+d,0,7)];return;} if(["activate","hold"].includes(w.stage))return;
 if(w.stage==="edit")wpeOpen(w.unit,d,"DTO");
 else if(w.stage==="fac"||w.stage==="city"){wpeOpen(w.unit,1,"DTO");Object.assign(S.wpe,{fac:"",fpos:0,city:w.stage==="city",was:w.id});wpeTurn(d,false);} // [guide p. 190]
 else if(!wpt(w.id));
 else if(w.stage==="alt")numOpen(w.unit,"dalt","00000..",altText(w.alt??Math.round(S.alt/100)*100),v=>askAgl(w.unit,"dalt",wpt(w.id),v,x=>{w.alt=x;w.stage="ofs";}),true);
 else if(w.stage==="ofs")numOpen(w.unit,"dofs",".00..","-"+String(-w.ofs||0).padStart(2,"0")+"NM",v=>{w.ofs=-Math.abs(v)||0;w.stage="activate";}); // miles before the waypoint
 else numOpen(w.unit,"dcrs","000.",String(Math.round(w.crs??brgTo({lat:S.lat,lon:S.lon},wpt(w.id)))||360).padStart(3,"0")+"\u00b0",v=>{w.crs=v%360||360;w.stage="activate";}); }
function dtoEnt(){ const w=S.dtoWin; if(!wpt(w.id))return; if(w.stage==="alt"&&w.alt!=null){w.stage="ofs";return;}
 if(w.stage==="hold"){dtoClose();holdOpen(w.unit,w.id,w.idx);Object.assign(S.holdEdit,{course:Math.round(w.crs??brgTo({lat:S.lat,lon:S.lon},wpt(w.id)))||360,dto:w});return;} // HOLD? [guide Fig 5-51, 5-52]: the hold is set, and ACTIVATE? goes direct to it, to hold there [DA62 guide p. 242]
 if(w.stage!=="activate"){w.stage="activate";return;}
 dtoClose(); dtoActivate(w.id,w.idx,{course:w.crs}); dtoVnv(w);
 if(w.unit==="MFD"&&S.mfd.page!=="FPL")setMfdPage("NAVMAP"); }
// Down to that altitude at the waypoint, or some miles before it: a waypoint of its own in the plan [guide p. 193, 267]
function dtoVnv(w){ if(w.alt==null)return; let i=S.dtoIndex; const n=Math.max(0,-(w.ofs||0)),v=S.vnv;
 if(i!=null&&!n&&S.mfd.legAlt[i]==null&&vnvAlt(i)===w.alt)return; // as published: the plan has it
 if(i>0&&n&&(atkAt(S.fpl[i-1])||{}).of===S.fpl[i]){fplSplice(i-1,1);dropAtk();i=S.dtoIndex;} // another offset before
 if(i!=null&&n){const at=atkAdd(i,-n);if(at===false)return;i=at;}
 if(i!=null)S.mfd.legAlt[i]=w.alt; Object.assign(v,{wpt:i!=null?S.fpl[i]:w.id,alt:w.alt,offset:i!=null?0:n,set:true,plan:i!=null,active:true,ack:false,done:null,now:null}); v.at=v.wpt;
 const c=vnvCalc();if(c&&c.distToTod<0)v.now=clamp(steep(c.altDiff,c.dis-v.offset),0.1,6); }
const dtoHold=()=>{const w=S.dtoWin,i=w.idx??S.fpl.indexOf(w.id);return [S.hold,...S.holds].find(h=>h&&h.fix===w.id&&(h.idx==null||h.idx===i));};
const DTO_MENU=()=>({items:["Cancel Direct-To NAV","Clear Vertical Constraints","Edit Hold","Hold At Present Position"],disabled:[...S.directTo?[]:["Cancel Direct-To NAV"],...S.dtoWin.alt!=null||S.vnv.set?[]:["Clear Vertical Constraints"],...dtoHold()?[]:["Edit Hold"]]}); // [guide p. 192-193]
function dtoMenuDo(it){ const w=S.dtoWin; if(it==="Cancel Direct-To NAV"){dtoClose();dtoCancel();return true;}
 if(it==="Hold At Present Position"){dtoClose();holdOpen(w.unit,null,null);return true;}
 if(it==="Edit Hold"){const h=dtoHold();dtoClose();holdOpen(w.unit,h.fix,h.idx);const{course,dir,mode,len,turn,efc}=h;Object.assign(S.holdEdit,{course,dir,mode,len,turn,efc});return true;}
 if(it!=="Clear Vertical Constraints")return false; if(w)Object.assign(w,{alt:null,ofs:0}); const v=S.vnv,i=v.set?S.fpl.indexOf(v.wpt):S.dtoIndex??-1; if(i>=0)delete S.mfd.legAlt[i]; Object.assign(v,{set:false,plan:false,offset:0,now:null}); return true; }
// Flight plan page menu, the same on both units
function fplMenu(unit){ const r=fplRows()[fplAt()]||{},{DEP,ARR}=S.proc.loaded,on=unit==="PFD"||S.mfd.cursorOn;
 const items=["Activate Leg",...unit==="MFD"?["Activate Flight Plan","SAR","Show Chart"]:[],
  "Store Flight Plan","Invert Flight Plan","Delete Flight Plan",
  "Load Airway",S.airways.some(a=>a.collapsed)?"Expand Airways":"Collapse Airways","Remove Departure","Remove Arrival","Remove Approach","Temperature Compensation","Closest Point Of FPL","Parallel Track", // [guide Fig 5-100]
  ...unit==="MFD"?["Load Waypoint","Select VNV Profile Window",S.vnv.active?"Cancel VNV":"Enable VNV","VNV Direct-To"]:[],"Create ATK Offset Waypoint",
  "Load Approach","Load Arrival","Load Departure","Hold At Wpt","Hold At Present Position"];
 const L=aprLoaded(),disabled=["SAR",...[[!L||!L.p||!(L.p.alt||{})[L.faf],"Temperature Compensation"],[S.fpl.length<2,"Closest Point Of FPL"],[S.fpl.length<2,"Parallel Track"],[!ptrOn(),"Load Waypoint"],[!on||!(r.idx>=0)||r.type!=="wpt"||!(atkRoom(r.idx,true)||atkRoom(r.idx,false)),"Create ATK Offset Waypoint"],
  [!on||!(r.idx>0)||r.type!=="wpt","Activate Leg"],[S.fpl.length<2,"Invert Flight Plan"],[!on||!airwayEntry(),"Load Airway"],[!S.airways.length,"Collapse Airways"],
  [!DEP,"Remove Departure"],[!ARR,"Remove Arrival"],[!aprLoaded(),"Remove Approach"],[!vnvConstraint(),"VNV Direct-To"],
  [!on||r.type!=="wpt","Hold At Wpt"]].filter(x=>x[0]).map(x=>x[1])];
 return{items,idx:Math.max(0,items.findIndex(it=>!disabled.includes(it))),disabled}; }
// Large knob: the next field; small knob: its value, an airport by its identifier or from the lists [guide p. 237]
function procKnob(unit,d,outer){ const P=S.proc; S.fmsUnit=unit;
 if(P.view!=="load")procTurn(d);
 else if(P.chan)chanTurn(d,outer);
 else if(outer&&unit==="MFD"&&P.kind==="APR"&&(P.stage===0&&d>0||P.stage===1&&d<0&&!procChoices()))P.chan={text:"",pos:0}; // between the airport and the approach [guide p. 242]
 else if(procChoices())procTurn(d); // either knob [guide p. 268]
 else if(outer)procNextField(d);
 else if((P.shut=false,procChoices()));
 else if(P.stage===0)wpeOpen(unit,d,"PROC");
 else procTurn(d); }
const catFull=()=>catUsed()>=99&&(fmsNote("All 99 flight plans are used. Delete one first."),true); // [guide p. 194; words U]
const catPlan=()=>S.mfd.catalog[S.mfd.catCursor];
function fplDo(it,unit){ const r=fplRows()[fplAt()]||{},ask=(k,what)=>{const R=S.proc.loaded[k];fmsConfirm("Remove "+fplRows().find(x=>x.kind===k).label.replace(/^\w+ - /,"")+" from flight plan?",()=>procRemove(k));};
 S.fmsUnit=unit;
 if(it==="Activate Leg")askLeg(r.idx);
 else if(it==="Activate Flight Plan")activateLeg(0);
 else if(it==="Store Flight Plan")catFull()||fmsConfirm("Store flight plan?",()=>catPut(planSave()));
 else if(it==="Invert Flight Plan")fmsConfirm("Invert Active Flight Plan?",invertPlan);
 else if(it==="Delete Flight Plan")fmsConfirm("Delete all waypoints in flight plan?",clearPlan);
 else if(it==="Load Airway")awyOpen(unit);
 else if(it==="Load Waypoint")loadWpt();
 else if(it==="Create ATK Offset Waypoint")atkOpen(unit,r.idx);
 else if(it==="Collapse Airways")S.airways.forEach(a=>{a.collapsed=true;});
 else if(it==="Expand Airways")S.airways.forEach(a=>{a.collapsed=false;});
 else if(it==="Temperature Compensation")fplWinOpen("COMP",unit);
 else if(it==="Closest Point Of FPL")fplWinOpen("CPF",unit);
 else if(it==="Parallel Track")fplWinOpen("PTK",unit);
 else if(it==="Remove Departure")ask("DEP");
 else if(it==="Remove Arrival")ask("ARR");
 else if(it==="Remove Approach")ask("APR");
 else if(it==="Select VNV Profile Window")vnvProfile();
 else if(it==="Cancel VNV")vnvCancel();
 else if(it==="Enable VNV")vnvEnable();
 else if(it==="VNV Direct-To")vnvDirectTo();
 else if(it==="Hold At Wpt")holdOpen(unit,r.id,r.idx);
 else if(it==="Hold At Present Position")holdOpen(unit,null,null);
 else if(/^Load (Approach|Arrival|Departure)$/.test(it)){ if(unit==="PFD")pfdShow("PROC"); else setMfdPage("PROC"); procOpen(); procKind({Approach:"APR",Arrival:"ARR",Departure:"DEP"}[it.slice(5)]); if(unit==="MFD")S.mfd.cursorOn=true; }
 else return false;
 return true; }
function vnvProfile(){ S.vnv.edit=true; S.vnv.field=0; S.mfd.cursorOn=true; }
// REFERENCES window: the large FMS knob goes from field to field, the small one
// changes the field, ENT goes to the next one [guide p. 41-42, 51, 77].
const REF_FIELDS=()=>["time","dir","start","vglide","vglide.on","vr","vr.on","vx","vx.on","vy","vy.on","minsMode","mins",...S.refs.minsMode==="TEMP COMP"?["minsTemp"]:[]];
function refsTurn(d,outer){ const R=S.refs,T=S.timer,[k,on]=R.field.split(".");
 if(outer){const F=REF_FIELDS();R.field=F[clamp(F.indexOf(R.field)+d,0,F.length-1)];}
 else if(k==="time"){if(!T.running)numOpen("PFD","tmr","00.60.60",fmtHMS(T.elapsed),(v,s)=>{const[h,m,x]=s.split(":").map(Number);
  T.elapsed=T.preset=h*3600+m*60+x;R.field="dir";});} // HH:MM:SS, place by place like other times [guide p. 42; I]
 else if(k==="dir")timerDir(d>0?"DOWN":"UP");
 else if(on)(R.on=R.on||{})[k]=d>0; // clockwise ON
 else if(k==="minsMode"){const M=["OFF","BARO","TEMP COMP"];R.minsMode=M[clamp(M.indexOf(R.minsMode)+d,0,2)];}
 else if(k==="mins"||k==="minsTemp")minsTurn(k==="mins"?1:2,d);
 else if(k!=="start")R[k]=clamp(R[k]+d,0,250); }
function refsEnt(){ if(S.refs.field==="start")timerEnt(); else refsTurn(1,true); }
function rightKey(lab,isPFD){ isPFD=onPfd(isPFD?"PFD":"MFD"); const unit=isPFD?"PFD":"MFD"; S.fmsUnit=unit;
 if(lab!=="ENT"&&lab!=="CLR"){fmsDrop(unit);if(lab!=="MENU"&&S.dtoWin&&S.dtoWin.unit===unit)dtoClose();}
 if(!isPFD&&terPopKey(lab))return;
 if((lab==="ENT"||lab==="CLR")&&fmsWinKey(unit,lab))return;
 if(isPFD){ // cross-unit keys act on own unit [guide]
  if(lab==="MENU"){ // PFD Page Menu window [guide Fig 1-20/2-5], not softkey page
   if(S.pfdMenu)S.pfdMenu=null;
   else if(S.dtoWin&&S.dtoWin.unit==="PFD"){const m=DTO_MENU();S.pfdMenu={...m,idx:Math.max(0,m.items.findIndex(x=>!m.disabled.includes(x)))};} // [guide p. 192]
   else if(S.pfd.fplWindow)S.pfdMenu=fplMenu("PFD");
   else if(S.pfd.setup)S.pfd.setup=null;
   else if(!pfdWindow())pfdShow("SETUP"); // PFD Setup Menu [guide p. 44]
   else S.pfdMenu={items:S.pfdPanel==="TMR"?["All References On","All References Off","Restore Defaults"]:["No Options"],idx:0}; }
  else if(lab==="CLR")clrPress(false,true);
  else if(lab==="ENT"){ if(S.pfdMenu){const it=S.pfdMenu.items[S.pfdMenu.idx];if((S.pfdMenu.disabled||[]).includes(it))return;S.pfdMenu=null;
     if(dtoMenuDo(it)){}
     else if(S.pfd.fplWindow)fplDo(it,"PFD");
     if(it==="Restore Defaults")Object.assign(S.refs,acft().speeds);
     else if(it==="All References On"&&S.refs.on)for(const k in S.refs.on)S.refs.on[k]=true;
     else if(it==="All References Off"&&S.refs.on)for(const k in S.refs.on)S.refs.on[k]=false; }
    else if(codeOn())codeEnt();
    else if(S.dtoWin&&S.dtoWin.unit==="PFD")dtoEnt(); // ACTIVATE? first, ENT again activates [guide p. 190]
    else if(S.pfd.setup)setupEnt();
    else if(pfdWindow()==="DME"){if(S.pfd.dmeWin.pick)dmeTune(S.pfd.dmeWin.pick);}
    else if(S.pfd.procWindow){const r=procEnt();
     if(r==="loaded"||r==="active"||r==="vtf"||r==="missed"){
      pfdShow("FPL"); // show approach region in FPL window
      S.fplCursor=clamp(S.fplActive+1,0,S.fpl.length-1);} }
    else if(S.pfd.fplWindow)askLeg(S.fplHead==null?S.fplCursor:0);
    else if(S.pfd.nrstWindow)nrstEnt();
    else if(S.pfdPanel==="TMR")refsEnt();
    }
  else if(lab==="D→"){ // PFD Direct-To Window [guide Fig 5-50]; from NRST window
   // the highlighted nearest airport is the destination [guide]
   if(S.pfd.fplWindow)openDtoWindow(true,S.fplHead==null&&S.fpl[S.fplCursor],S.fplCursor); // D-> from highlighted FPL wpt [guide]
   else if(S.pfd.nrstWindow){const a=nearestApt()[clamp(S.pfd.nrstIdx||0,0,24)];
    openDtoWindow(true,a?a.id:null);} // the nearest one is already selected [guide p. 191]
   else openDtoWindow(true); }
  else if(lab==="FPL"){ // Flight Plan Window on PFD, toggles [guide Fig 5-57]
   if(pfdToggle("FPL")){
    S.fplCursor=clamp(S.fplActive+1,0,Math.max(S.fpl.length-1,0));S.fplHead=null;S.fplAlt=false;S.pfd.fplCursorOn=true;} }
  else if(lab==="PROC"){ // Procedures Window on PFD [guide]
   if(pfdToggle("PROC"))procOpen(); }
  return; }
 if(lab==="D→"){ openDtoWindow(); }
 else if(lab==="MENU"){ openPageMenu(); } // context Page Menu, never SETUP jump
 else if(lab==="FPL"){ // second press returns to previous page [guide];
  // catalog is small-FMS-knob toggle from FPL, not the key
  if(S.mfd.page==="FPL"||S.mfd.page==="FPLCAT")
   setMfdPage(S.mfd.basePage||"NAVMAP"); // not to PROC, whose key would only lead back here
  else setMfdPage("FPL"); }
 else if(lab==="PROC"){ // toggle previous page [guide footer]
  if(S.mfd.page==="PROC"){ if(S.proc.view==="load")Object.assign(S.proc,{view:"window",chan:null});
   else setMfdPage(S.mfd.prevPage&&S.mfd.prevPage!=="PROC"?S.mfd.prevPage:"NAVMAP"); }
  else {setMfdPage("PROC"); procOpen(); S.mfd.cursorOn=true;} }
 else if(lab==="CLR")clrPress(false,false);
 else if(lab==="ENT")entPress();
}
// The PFD's window corner holds one window: the next one replaces it [guide p. 122].
// A window's own key or softkey also closes it.
function pfdWindow(){ const P=S.pfd;
 return S.dtoWin&&S.dtoWin.unit==="PFD"?"DTO":P.procWindow?"PROC":P.fplWindow?"FPL":P.nrstWindow?"NRST":P.setup?"SETUP":
  S.pfdPanel||(P.dmeWin&&P.dmeWin.open?"DME":null); }
function pfdShow(name){ const P=S.pfd; fmsDrop("PFD");
 if(S.dtoWin&&S.dtoWin.unit==="PFD")dtoClose();
 P.procWindow=name==="PROC";P.fplWindow=name==="FPL";P.nrstWindow=name==="NRST";
 P.setup=name==="SETUP"?{row:0,col:1,kind:["DSPL","DSPL"],pick:null}:null;
 S.pfdPanel=name==="TMR"||name==="ALERTS"?name:null;
 if(P.dmeWin){P.dmeWin.open=name==="DME";P.dmeWin.pick=null;}
 P.nrstInfo=P.nrstFreq=P.nrstCur=false;S.pfdMenu=null; }
function pfdToggle(name){ pfdShow(pfdWindow()===name?null:name); return pfdWindow()===name; }
// NEAREST AIRPORTS: the cursor goes from an airport to its frequency and on to the
// next airport. ENT on a frequency makes it the COM standby [guide p. 107]; on an
// airport it shows its information, and again returns, on the next one [guide pp. 171-172].
// FMS knob in the Alerts Window: scrolls the messages [guide p. 73]
function alertsTurn(d){S.pfd.alertIdx=clamp((S.pfd.alertIdx||0)+d,0,Math.max(S.alerts.length+(S.alertsOver||[]).length-3,0));}
// The push shows and removes the cursor [guide p. 172]; the first click shows it too, on the airport it was on [guide p. 107, I].
function nrstTurn(d){ const P=S.pfd,L=nearestApt().slice(0,25); if(P.nrstInfo)return; if(!P.nrstCur){P.nrstCur=true;return;}
 for(;d;d-=Math.sign(d)){ const i=clamp(P.nrstIdx||0,0,L.length-1);
  if(d>0){if(!P.nrstFreq&&L[i]?.freq)P.nrstFreq=true;else if(i<L.length-1){P.nrstIdx=i+1;P.nrstFreq=false;}}
  else if(P.nrstFreq)P.nrstFreq=false;else if(i>0){P.nrstIdx=i-1;P.nrstFreq=!!L[i-1].freq;} } }
const tuneStby=f=>{ f=parseFloat(f); if(f<118)S.nav[(S.tuneNav||"NAV1")==="NAV2"?1:0].s=f; else if(f)S.com[(S.tuneCom||"COM1")==="COM2"?1:0].s=f; }; // the radio with the tuning box
function nrstEnt(){ const P=S.pfd,L=nearestApt().slice(0,25),i=clamp(P.nrstIdx||0,0,L.length-1); if(!L[i]||!P.nrstCur)return;
 if(P.nrstFreq)tuneStby(L[i].freq);
 else if(P.nrstInfo){P.nrstInfo=false;P.nrstIdx=Math.min(i+1,L.length-1);}
 else P.nrstInfo=true; }
// PFD Setup Menu [guide pp. 44-45]. A row is DSPL or KEY, AUTO or MANUAL, and
// its intensity, which the cursor reaches in MANUAL only.
const setupLight=r=>S.backlight[(r?"MFD ":"PFD ")+S.pfd.setup.kind[r]];
function setupTurn(d,outer){ const w=S.pfd.setup,l=setupLight(w.row);
 if(w.pick){w.pick=d>0?"MANUAL":"AUTO";return;}
 if(outer){const at=[0,1].flatMap(r=>[0,1].concat(setupLight(r).mode==="MANUAL"?[2]:[]).map(c=>[r,c])),
   i=at.findIndex(([r,c])=>r===w.row&&c===w.col); [w.row,w.col]=at[clamp(i+d,0,at.length-1)];}
 else if(w.col===0)w.kind[w.row]=d>0?"KEY":"DSPL";
 else if(w.col===1)w.pick=l.mode; // the selection box
 else l.pct=clamp(l.pct+5*d,0,100); } // step [U]
function setupEnt(){ const w=S.pfd.setup,l=setupLight(w.row);
 if(w.pick){l.mode=w.pick;w.pick=null;if(l.mode==="MANUAL")w.col=2;else l.pct=100;}
 else if(w.col===2&&w.row===0){w.row=1;w.col=1;} }const DME_MODES=["NAV1","NAV2","HOLD"];
// HOLD keeps the last frequency [guide p. 122]
function dmeTune(mode){ const dw=S.pfd.dmeWin;if(mode==="HOLD"&&dw.src!=="HOLD")dw.held=S.nav[dw.src==="NAV2"?1:0].a;dw.src=mode;dw.pick=null;
 if(mode==="HOLD"){const st=navStation(0);dw.heldDist=st?distNm({lat:S.lat,lon:S.lon},st):null;} }
function joyMove(isPFD,dx,dy){ const m=S.mfd; if(isPFD){if(S.pfd.insetPan){S.pfd.insetPanX-=dx;S.pfd.insetPanY-=dy;}} else if(m.chart){m.chartPanX-=dx*3;m.chartPanY-=dy*3;} else if(ptrOn())ptrMove(dx,dy); }
// The Joystick pushed: the map pointer comes, or goes and the map is on the airplane again
function ptrToggle(){ const m=S.mfd; if(m.chart){m.chartPanX=m.chartPanY=0;return;} // centers the chart [guide p. 532]
 if(m.page==="FPL")m.fplPtr=!m.fplPtr; else if(m.page==="NAVMAP"||m.page==="WX")m.cursorOn=!m.cursorOn; else if(ownMap())m.pagePtr=!m.pagePtr; else return; m.ptr=ownMap()?[m.ownMap.mid[0]-m.ownMap.cx,m.ownMap.mid[1]-m.ownMap.cy]:[0,0]; m.panX=m.panY=0; m.measure=null; m.ptrAt=S.time; }
function openDtoWindow(isPFD,presetId,idx){ // DTO window on the unit whose D-> key
 // was pressed [guide: either MFD or PFD]; default = active FPL waypoint, else a blank field
 if(isPFD)pfdShow(null); const p=S.mfd.page,rows=!isPFD&&/^(WPT|NRST)/.test(p)&&!presetId?wptRows(p):[];
 if(!isPFD&&!presetId&&p==="FPL"&&S.mfd.cursorOn&&S.fplHead==null){presetId=S.fpl[S.fplCursor];idx=S.fplCursor;}
 if(rows.length)presetId=S.mfd.info||rows[S.wptCursor%rows.length].id;
 if(!isPFD&&!presetId&&ptrOn())presetId=ptrWpt(); // what the map pointer is on [guide p. 191]
 const d0=activeDest(),sel=presetId?wpt(presetId):S.fpl.length>1||S.directTo?d0&&d0.par?wpt(d0.par):d0:null; fmsDrop(unitName(isPFD)); if(!presetId&&!S.directTo)idx=legTo();
 if(S.wpe&&S.wpe.use==="DTO"&&S.wpe.unit!==unitName(isPFD))S.wpe=null; // the shared window moves units; its old entry does not
 S.dtoWin={stage:"edit",id:sel&&!noFix(sel)?sel.id:"",idx:idx>=0?idx:null,unit:isPFD?"PFD":"MFD",alt:null,ofs:0,crs:null};
 dtoOwnAlt(); }
// The altitude and offset already designated for the waypoint in the window, or none [guide p. 193]
function dtoOwnAlt(){ const w=S.dtoWin; Object.assign(w,{alt:null,ofs:0}); if(!w.id)return;
 if(S.vnv.set&&S.vnv.wpt===w.id)Object.assign(w,{alt:S.vnv.alt,ofs:-S.vnv.offset}); else{const i=w.idx??S.fpl.indexOf(w.id),at=i>0&&atkAt(S.fpl[i-1]),o=at&&at.nm<0&&at.of===w.id?vnvAlt(i-1):null;if(o!=null)Object.assign(w,{alt:o,ofs:at.nm});else w.alt=vnvAlt(i)??null;} }
function dtoClr(){ if(S.dtoWin.stage==="activate")S.dtoWin.stage="edit"; else dtoClose(); }
function chkAdvance(){const m=S.mfd,items=checklistCats()[m.chkCat][2];
 if(m.chkItem<items.length)m.chkItem++; // onto GO TO NEXT CHECKLIST? row
 else if(m.chkCat<checklistCats().length-1){m.chkCat++;m.chkItem=0;m.chkEmerg=chkEmergency(checklistCats()[m.chkCat]);}}
// The weather text or the legends on the Weather Data Link page: a push, CLR, and for the legends ENT, remove them [guide p. 297, 308]
const wxWin=()=>S.mfd.page==="WX"&&S.mfd.wxInfo||wxLegendOn();
function wxShut(){ if(S.mfd.wxInfo)S.mfd.wxInfo=null; else S.mfd.wxLegend=false; }
// The large knob goes through the fields and the items, GROUP (-2), CHECKLIST (-1), and to GO TO NEXT CHECKLIST?; the
// small one the items too, and on a field the list of its choices, which ENT takes [guide p. 576-577]
function chkTurn(d,small){ const m=S.mfd,L=checklistCats(),e=m.editing; if(e&&e.list){e.at=clamp(e.at+d,0,e.list.length-1);return;}
 if(small&&m.chkItem<0){chkPick(m.chkItem===-2?"group":"checklist",d);return;}
 m.chkItem=clamp(m.chkItem+d,-2,L[m.chkCat][2].length); }
function chkPick(key,d=0){ const m=S.mfd,L=checklistCats(),now=L[m.chkCat],all=L.map((_,i)=>i),list=key==="group"?all.filter(i=>L.findIndex(c=>c[0]===L[i][0])===i):all.filter(i=>chkEmergency(now)?chkEmergency(L[i]):L[i][0]===now[0]); // all of the emergency ones together [guide p. 577]
 const at=list.findIndex(i=>key==="group"?L[i][0]===now[0]:i===m.chkCat); m.editing={key,list,at:clamp(at+d,0,list.length-1)}; }
// Checked, and on to the next one; the last one stays selected, and ENT again goes to GO TO NEXT CHECKLIST? [guide p. 577, steps 6 to 8]
function chkMark(){ const m=S.mfd,I=checklistCats()[m.chkCat][2],i=m.chkItem; if(chkTitle(I[i])||chkIsDone(m.chkCat,i)){m.chkItem++;return;} chkToggle(m.chkCat,i); if(i<I.length-1)m.chkItem++; }
function chkTake(){ const m=S.mfd,e=m.editing; m.editing=false; chkOpen(e.list[e.at]); if(e.key==="group")m.chkItem=-1; } // its first checklist, and on to the CHECKLIST field
function chkOpen(i){ const m=S.mfd,em=chkEmergIdx(); if(i>=em&&!m.chkEmerg)m.chkPrev=[m.chkCat,0]; m.chkEmerg=i>=em; m.chkCat=i; m.chkItem=0; }
// A menu, like a Direct-To window or a chart, leaves the page's cursor as it was
function openPageMenu(){ if(S.mfd.menu){S.mfd.menu=null;return;}
 if(S.mfd.mapSetup&&S.mfd.page==="WX"){S.mfd.menu={items:["Restore Selection Default","Restore All Defaults"],idx:0,disabled:mapSetupFields()[mapCfg().cursor].def===undefined?["Restore Selection Default"]:[]};if(S.mfd.menu.disabled.length)S.mfd.menu.idx=1;return;} // [guide p. 295]
 if(S.mfd.mapSetup)mapSetupClose();
 if(S.dtoWin&&S.dtoWin.unit!=="PFD"){const m=DTO_MENU();S.mfd.menu={...m,idx:Math.max(0,m.items.findIndex(x=>!m.disabled.includes(x)))};return;} // [guide p. 192]
 if(S.mfd.page==="FPL"){S.mfd.menu=fplMenu("MFD");return;}
 const p=S.mfd.page; let items,disabled=[];
 if(p==="NAVMAP"){items=["Map Setup","Declutter",S.mfd.measure?"Stop Measuring":"Measure Bearing/Distance",
  "Clear Stormscope\u00ae Lightning","Show Chart",S.mfd.profile?"Hide Profile View":"Show Profile View"];if(!chartHas(chartContextApt()||chartDefaultApt()))disabled=["Show Chart"];} // [guide p. 141, 380]
 else if(p==="WX"){items=["Connext Data Request","Display Connext Weather","Display XM Weather","Weather Setup","Weather Legend","Register With Connext"];disabled=[...items.filter(i=>/Connext|XM/.test(i)),...wxProducts().length?[]:["Weather Legend"]];} // [guide Fig 6-5]; XM is the only source here
 else if(p==="FPLCAT"&&S.mfd.catEdit){const v=catPlan()||{},r=catRowAt();items=["Activate Flight Plan","Load Airway","Load Departure","Load Arrival","Load Approach","Remove Departure","Remove Arrival","Remove Approach"]; // [guide p. 204-216]; their order [I]
  disabled=[[!(r&&r.idx>0&&airwaysAt(v.legs[r.idx-1]).length),"Load Airway"],[!v.DEP,"Remove Departure"],[!v.ARR,"Remove Arrival"],[!v.APR,"Remove Approach"]].filter(x=>x[0]).map(x=>x[1]);}
 else if(p==="FPLCAT"){items=["Activate Flight Plan","Invert & Activate FPL?","Create New Flight Plan","Edit Flight Plan",
   "Copy Flight Plan","Delete Flight Plan","Delete All","Import Flight Plan","Export Flight Plan","Show Chart"]; // [guide p. 201, 213-214]
  disabled=[...catPlan()?[]:items.filter(i=>!/Create|Chart|Import|All/.test(i)),...S.gs>30||!catUsed()?["Delete All"]:[]];} // not in flight [guide p. 213]
 else if(nrstMine(p))[items,disabled]=nrstMenu(p);
 else if(p==="WPTAPT"){items=wptMenu();disabled=wptMenuDim();}
 else if(p==="WPTUSR"){items=USR_MENU;disabled=usrMenuDim();}
 else if(WPT_KIND[p])items=["No Options"]; // the guide shows no menu for these [U]
 else if(p==="PROC"&&S.proc.view==="load"&&S.proc.kind==="APR"&&S.proc.into==null&&procSel())items=["Load & Activate Approach"]; // [guide p. 245]
 else if(p==="TERRAIN"){const n=terSys();items=[...n.ann?[(S.terInh?"Enable ":"Inhibit ")+n.name]:[],S.mfd.terView==="ARC"?"View 360\u00B0":"View Arc",(S.mfd.terAv?"Hide":"Show")+" Aviation Data",...S.tawsB&&n.ann?["Test TAWS System"]:[]];disabled=S.gs>30?["Test TAWS System"]:[];} // [guide p. 383-387, 393, 400]
 else if(auxMenu(p)){const[l,off]=auxMenu(p);items=l;disabled=off||[];}
 else if(p==="TRAFFIC"){const m=mfdSoftInit(),alt={BELOW:"Below",NORMAL:"Normal",ABOVE:"Above"}[m.trafficAlt]||"Unrestricted"; // [guide Fig 6-167]
  items=[m.trafficMode==="OPERATE"?"Standby Mode":"Operate Mode",m.trafficId?"Hide Flight IDs":"Show Flight IDs","Test Mode","Below","Normal","Above","Unrestricted"];
  disabled=[...m.trafficMode==="STANDBY"?[]:["Test Mode"],alt];}
 else if(p==="CHKLIST")items=["Reset Checklist"];
 else items=["No Options"];
 S.mfd.menu={items,idx:Math.max(0,items.findIndex(it=>!disabled.includes(it))),disabled}; }
// Flight Plan Catalog [guide p. 211-214, 223]
function catDo(k){ const list=S.mfd.catalog,i=S.mfd.catCursor,p=list[i],n=String(i+1).padStart(2,"0"),go=q=>()=>{planLoad(q);setMfdPage("FPL");}; S.fmsUnit="MFD";
 if(k==="NEW"){if(catFull())return;S.mfd.catCursor=catPut({legs:[]});catEdit();return;}
 if(k==="IMPORT")return catImport();
 if(k==="ALL")return void fmsConfirm("Delete all flight plans?",()=>{list.length=0;catKeep();S.mfd.catCursor=0;}); // on an empty place too [guide p. 214]
 if(!p)return;
 if(k==="ACTIVE")fmsConfirm("Activate Stored Flight Plan?",go(p));
 else if(k==="INVERT")fmsConfirm("Invert and activate stored flight plan?",()=>{planLoad({...p,APR:null,alt:{},holds:[]});invertPlan();setMfdPage("FPL");});
 else if(k==="COPY")catFull()||fmsConfirm("Copy to Flight Plan "+String([...list,null].findIndex(x=>!x)+1).padStart(2,"0")+"?",()=>catPut(JSON.parse(JSON.stringify(p))));
 else if(k==="DELETE")fmsConfirm("Delete Flight Plan "+n+"?",()=>catDrop(i));
 else if(k==="EXPORT")catExport();
 else if(k==="EDIT")catEdit(); }
// A stored plan changed by hand loses the titles it can no longer keep
const catRowAt=()=>planView(catPlan()).rows[S.mfd.catRow];
function catTurn(d){ const m=S.mfd; if(!m.catEdit){m.catCursor=clamp(m.catCursor+d,0,98);return;}
 const r=planView(catPlan()).rows; if(d<0&&S.mfd.catRow===r.findIndex(x=>x.sel)){S.mfd.catRow=-1;return;} let k=S.mfd.catRow; // above the first row: its comment [guide p. 217]
 do k+=Math.sign(d);while(r[k]&&!r[k].sel); if(r[k])S.mfd.catRow=k; }
function catClear(){ const r=catRowAt(); if(!r||r.type==="blank")return false; S.fmsUnit="MFD"; // the same questions as in the active plan [guide p. 215-216]
 const done=planEdit(S.mfd.catCursor,()=>{S.fplHead=r.idx==null?r.key:null;if(r.idx!=null)S.fplCursor=r.idx;S.fplAlt=false;return fplClear();}),q=S.fmsAsk;
 if(q&&q.act){const act=q.act;q.act=()=>{act();S.mfd.catRow=clamp(S.mfd.catRow,0,planView(catPlan()).rows.length-1);};} return done; }
// Load a procedure into the stored plan: its loading page, and back here [guide p. 206-211]
function catProc(kind){ const i=S.mfd.catCursor; if(!catPlan())return; setMfdPage("PROC"); procOpen(); S.proc.into=i; procKind(kind); S.mfd.cursorOn=true; }
function catBack(){ setMfdPage("FPLCAT"); S.mfd.catEdit=true; S.mfd.catRow=Math.max(0,planView(catPlan()).rows.findIndex(r=>r.sel)); S.mfd.cursorOn=true; S.proc.into=null; S.proc.view="window"; }
// The SD card is a file on this computer [guide p. 198-199]
function catExport(){ const p=catPlan(); if(!p||!p.legs.length)return; const text=fplXml(p),tidy=s=>s.replace(/[^A-Z0-9]+/gi,"-").replace(/^-|-$/g,"");
 fmsConfirm("Export stored flight plan "+(S.mfd.catCursor+1)+" to file name:",()=>{ const name=ask.name+".fpl"; if(typeof document==="undefined"||typeof Blob==="undefined")return; const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:"application/xml"})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); fmsNote("Flight plan successfully exported."); },"EXPORT"); const ask=S.fmsAsk; Object.assign(ask,{name:tidy(planName(p)),onName:false,rename:s=>{ask.name=tidy(s)||ask.name;ask.onName=false;}}); } // large knob left: its name [guide p. 199]
function catTake(i,xml){ const how={},p=fplParse(xml,how),also=how.renamed?" One or more user waypoints renamed.":""; S.fmsUnit="MFD"; // [guide p. 605]
 if(!p)return fmsNote(how.only?"File contained user waypoints only. User waypoints imported successfully. No stored flight plan data was modified."+also:"Flight plan import failed.");
 const l=S.mfd.catalog; while(l.length<=i)l.push(null); l[i]=p; catKeep(); fmsNote((how.cut?"Too many points. Flight plan truncated.":how.lost?"Flight plan partially imported.":"Flight plan successfully imported.")+also); return true; }
function catImport(){ const i=S.mfd.catCursor,pick=()=>{ if(typeof document==="undefined")return; const f=document.createElement("input"); f.type="file"; f.accept=".fpl"; f.onchange=()=>{const x=f.files&&f.files[0]; if(x)x.text().then(t=>catTake(i,t));}; f.click(); };
 if(catPlan())fmsConfirm("Overwrite existing flight plan?",pick); else pick(); }
function catEdit(){ S.mfd.catEdit=true; S.mfd.catRow=Math.max(0,planView(catPlan()).rows.findIndex(r=>r.sel)); S.mfd.cursorOn=true; } // Stored Flight Plan Page
// From the Nearest Airports Page: the approach the cursor was on, with its transitions to choose from [guide p. 244]
function loadAprAt(id,k){ // on the approach highlighted on the page before, its transition next [guide p. 244]
 setMfdPage("PROC"); procOpen(); procKind("APR"); if(id&&PROCDB[id]){S.procAirport=id;S.proc.stage=procList(id,"APR").length?1:0;}
 if(k!=null&&procList(S.procAirport,"APR").length)Object.assign(S.proc,{stage:2,idx:clamp(k,0,procList(S.procAirport,"APR").length-1),trans:0});
 S.mfd.cursorOn=true; }
function menuChoose(){ const m=S.mfd.menu; if(!m)return; const it=m.items[m.idx];
 if(m.disabled&&m.disabled.includes(it))return; S.mfd.menu=null;
 if(it==="Map Setup"||it==="Weather Setup")mapSetupOpen(); // MENU -> Map Setup window [guide Fig 5-4]
 else if(it==="Weather Legend")wxLegendKey();
 else if(it.startsWith("Restore "))wxRestore(it==="Restore All Defaults");
 else if(it==="Declutter")S.declutterLevel=(S.declutterLevel+1)%4;
 else if(it==="Measure Bearing/Distance")measureStart();
 else if(it==="Stop Measuring"){if(ptrOn())ptrToggle();S.mfd.measure=null;}
 else if(it.endsWith("Profile View"))S.mfd.profile=it[0]==="S";
 else if(it==="Review Airspaces")S.mfd.arspc={list:S.mfd.arspcAt,at:0};
 else if(it==="Create User Waypoint")wptFromMap(true);
 else if(it.startsWith("Clear Stormscope")){mfdSoftInit().strmCleared=true;}
 else if(it!=="Direct-To"&&auxMenuDo(S.mfd.page,it)){}
 else if(S.mfd.page==="WPTAPT"&&wptMenuDo(it)||S.mfd.page==="WPTUSR"&&usrMenuDo(it)){}
 else if(it==="Show Chart")chartOpen(chartContextApt());
 else if(S.mfd.page==="TRAFFIC"){const m=S.mfd,mode=/^(Standby|Operate|Test) Mode$/.exec(it); if(mode)m.trafficMode=mode[1].toUpperCase();
  else if(/Flight IDs$/.test(it))m.trafficId=it[0]==="S"; else if(it!=="No Options")m.trafficAlt=it==="Unrestricted"?"UNREST":it.toUpperCase();}
 else if(dtoMenuDo(it)){}
 else if(S.mfd.page==="FPL"&&fplDo(it,"MFD")){}
 else if(S.mfd.page==="FPLCAT"&&S.mfd.catEdit&&it[0]!=="A"){const k={D:"DEP",A:"ARR"}[(it.split(" ")[1]||"")[0]],kind=/Approach/.test(it)?"APR":k;
  if(it==="Load Airway")awyOpen("MFD",S.mfd.catCursor);else if(it[0]==="L")catProc(kind);else{const r=planView(catPlan()).rows.findIndex(r=>r.type==="header"&&r.kind===kind);S.mfd.catRow=r;catClear();}}
 else if(S.mfd.page==="FPLCAT"&&/port F/.test(it))catDo(it[0]==="I"?"IMPORT":"EXPORT");
 else if(S.mfd.page==="FPLCAT")catDo({A:"ACTIVE",I:"INVERT",E:"EDIT",C:it[1]==="r"?"NEW":"COPY",D:it==="Delete All"?"ALL":"DELETE"}[it[0]]);
 else if(it==="Load & Activate Approach"){S.mfd.menu=null;Object.assign(S.proc,{stage:4,shut:true});S.procCursor=1;rightKey("ENT");}
 else if(/^(Enable|Inhibit) T/.test(it)){S.terInh=!S.terInh;S.terAlert=null;}
 else if(/^View (Arc|360)/.test(it))S.mfd.terView=it==="View Arc"?"ARC":"360";
 else if(it.endsWith("Aviation Data"))S.mfd.terAv=!S.mfd.terAv;
 else if(it==="Test TAWS System")S.terTest=S.time;
 else if(it==="Direct-To")openDtoWindow();
 else if(it==="Load Approach"){const r=wptRows(S.mfd.page),t=r[S.wptCursor%Math.max(r.length,1)];loadAprAt(t&&t.id,S.mfd.nrstApr);}
 else if(nrstMenuDo(it)){}
 else if(it==="Reset Checklist")S.mfd.chkDone={};
 if(it==="MAP SETUP")mapSetupOpen();
 else if(it.startsWith("ORIENTATION")){const o=["N-UP","TRK-UP","DTK-UP","HDG-UP"];S.mfd.orient=o[(o.indexOf(S.mfd.orient)+1)%4];}
 else if(it.startsWith("DECLUTTER"))S.declutterLevel=(S.declutterLevel+1)%4;
 else if(it.startsWith("AUTO ZOOM")){const c=mapCfg();
  c.autoZoom=MAP_AUTOZOOM_MODES[(MAP_AUTOZOOM_MODES.indexOf(c.autoZoom)+1)%4];mapCfg();autoZoomStep();}
 else if(it==="REMOVE APPROACH")procRemoveApproach();
 else if(it==="CANCEL VNV")vnvCancel();
 else if(it==="ATK OFFSET")S.mfd.atkEdit=!S.mfd.atkEdit;
 else if(it==="LEG ALT CONSTRAINT"){S.mfd.legAltEdit=!S.mfd.legAltEdit;S.mfd.cursorOn=true;}
 else if(it.startsWith("VIEW"))S.mfd.fplView=S.mfd.fplView==="WIDE"?"NARROW":"WIDE";
 else if(it.startsWith("COLUMNS"))S.mfd.fplCols=S.mfd.fplCols==="CUM"?"LEG-LEG":"CUM";
 else if(it==="DIRECT-TO")openDtoWindow();
 else if(it==="SHOW CHART")chartOpen(chartContextApt());
 else if(it==="LOAD APPROACH"){setMfdPage("PROC");procOpen();S.mfd.cursorOn=true;}
 else if(it==="RESET CHECKLIST")S.mfd.chkDone={};
}
function clrPress(hold,isPFD){
 if(isPFD){ if(hold){pfdShow(null);S.pfdSoft=0;}
  else if(fmsWinKey("PFD","CLR"));
  else if(S.pfdMenu)S.pfdMenu=null;
  else if(codeOn())codeDrop();
  else if(S.dtoWin&&S.dtoWin.unit==="PFD")dtoClr();
  else if(S.pfd.procWindow){ if(procChoices())S.proc.shut=true; else if(S.proc.view==="load")S.proc.view="window";
   else S.pfd.procWindow=false; }
  else if(S.pfd.fplWindow){if(!S.pfd.fplCursorOn||!fplClear())S.pfd.fplWindow=false;} // removes what is highlighted [guide p. 214]
  else if(S.pfd.nrstWindow){if(S.pfd.nrstInfo)nrstEnt();else S.pfd.nrstWindow=false;}
  else if(S.pfdPanel)S.pfdPanel=null;
  else if(S.pfd.setup){if(S.pfd.setup.pick)S.pfd.setup.pick=null;else S.pfd.setup=null;}
  else if(pfdWindow()==="DME"){if(S.pfd.dmeWin.pick)S.pfd.dmeWin.pick=null;else S.pfd.dmeWin.open=false;}
  else if(S.pfdSoft){if(S.pfdSoft===4)S.xpdr.entry=null;S.pfdSoft=S.pfdSoft===4?3:[5,6,7,8,9].includes(S.pfdSoft)?2:0;}
  return; }
 S.fmsUnit="MFD"; if(hold){fmsDrop("MFD");setMfdPage("NAVMAP");return;} // hold -> NAV MAP
 const p=S.mfd.page; if(fmsWinKey("MFD","CLR"))return;
 if(S.mfd.editing){S.mfd.editing=false;return;} // cancels without changing it [guide p. 36]
 if(S.mfd.menu){S.mfd.menu=null;return;}
 if(S.mfd.arspc){S.mfd.arspc=null;return;}
 if(wxWin()&&!S.mfd.mapSetup){wxShut();return;}
 if(p==="CHKLIST"&&chkIsDone(S.mfd.chkCat,S.mfd.chkItem)){
  chkToggle(S.mfd.chkCat,S.mfd.chkItem);return;} // CLR removes check [p.576]
 if(S.dtoWin&&S.dtoWin.unit!=="PFD"){dtoClr();return;}
 if(S.mfdSoft===3){S.mfdSoft=2;return;} // GAL REM -> SYSTEM level
 if(S.mfdSoft===21){S.mfdSoft=20;return;}
 if(S.mfdSoft===16){S.mfdSoft=0;return;}
 if(S.mfdSoft===10){S.mfdSoft=5;return;}
 if(p==="WX"&&S.mfdSoft>13){S.mfdSoft=13;return;}
 if(S.mfd.chart){if(wptClr())return;if(S.mfd.cursorOn)S.mfd.cursorOn=false;else chartShow(false);return;}
 if(S.mfd.info){S.mfd.info=null;return;}
 if(S.mfd.mapSetup){if(mapCfg().pick!=null)mapCfg().pick=null;else mapSetupClose();return;} // CLR returns to base page [guide]
 if(S.mfd.eis){S.mfd.eis=null;S.mfdSoft=0;return;}
 if(S.mfdSoft){S.mfdSoft=0;return;} // submenu -> page top level
 if(p==="FPL"&&S.mfd.cursorOn&&fplClear())return;
 if(p==="FPLCAT"&&S.mfd.catEdit){if(!(S.mfd.cursorOn&&catClear()))S.mfd.catEdit=false;return;}
 if(p==="FPLCAT"&&S.mfd.cursorOn&&catPlan()){catDo("DELETE");return;}
 if(p==="PROC"&&S.proc.view==="load"){if(S.proc.chan){S.proc.chan=null;S.proc.stage=0;}else if(procChoices())S.proc.shut=true;else if(S.proc.into!=null)catBack();else S.proc.view="window";return;}
 if(ownMap()&&ptrOn()){ptrToggle();return;}
 if(wptMine()&&wptClr()||p==="UTILITY"&&utilClr())return;
 if(ptrOn()){ptrToggle();return;}
 if(S.mfd.cursorOn){S.mfd.cursorOn=false;return;} // tap backs out one level
 if(p!=="NAVMAP")setMfdPage(S.mfd.prevPage&&S.mfd.prevPage!==p?S.mfd.prevPage:"NAVMAP");
}
function chartContextApt(){ const p=S.mfd.page;
 if(p.startsWith("WPT")||p.startsWith("NRST")){const rows=wptRows(p);
  const t=rows[S.wptCursor%Math.max(rows.length,1)];
  if(t&&t.kind==="APT")return t.id; if(S.mfd.info)return S.mfd.info;}
 if(p==="PROC")return S.procAirport;
 if(p==="FPL"){const w=wpt(S.fpl[S.fplCursor]);
  if(w&&w.kind==="APT")return w.id;}
 return null;} // generic: chartDefaultApt() destination/FPL airport
function entPress(){ const p=S.mfd.page; S.fmsUnit="MFD"; if(fmsWinKey("MFD","ENT"))return;
 if(S.mfd.mapSetup&&!S.mfd.menu){mapSetupEnt();return;} // ENT accepts field, highlights next [guide]
 if(!S.mfd.menu&&wxWin()){wxShut();return;}
 if(p==="WX"&&!S.mfd.menu&&(!ptrSpot().on||/^(PI|AI)REP$/.test((wxPicked()||{}).kind))&&wxInfoOpen())return;
 if(S.mfd.arspc){S.mfd.arspc=null;return;}
 if(!S.mfd.menu&&S.mfd.measure&&ptrOn()){S.mfd.measure=ptrSpot().at;S.mfd.ptrAt=S.time;return;} // measured from here on
 if(!S.mfd.menu&&(p==="NAVMAP"||ownMap())&&ptrOn()&&ptrAsk())return;
 if(wptFromMap())return;
 if(S.mfdSoft===10){const m=mfdSoftInit(); // DIR CH: ENT activates channel [guide]
  if(m.xmDir)xmTune(parseInt(m.xmDir,10)); S.mfdSoft=5; return;}
 if(S.mfd.menu){menuChoose();return;}
 if(S.dtoWin&&S.dtoWin.unit!=="PFD"){dtoEnt();return;} // DTO field ENT flow [guide 5.5]
 if(p==="FPL"){ // ENT never activates a leg [guide]
  if(S.mfd.cursorOn&&S.fplHead==null&&!S.vnv.edit&&S.fplAlt)altEnt(S.fplCursor); } // cyan: used for vertical guidance [guide p. 233]
 else if(p==="FPLCAT"){ if(!S.mfd.catEdit&&catPlan())fmsConfirm("Activate or edit stored flight plan?",()=>catDo("ACTIVE"),"ACTIVATE",["EDIT",catEdit]); } // [guide p. 201, 213]
 else if(p==="PROC"){ const r=procEnt(); if(r==="stored")catBack(); if(r==="loaded"||r==="active"||r==="vtf"||r==="missed")setMfdPage("FPL"); }
 else if(nrstMine(p))nrstEntMfd();
 else if(wptMine())wptEnt();
 else if(auxEnt(p)){}
 else if(p==="CHKLIST"){ const items=checklistCats()[S.mfd.chkCat][2];
  if(S.mfd.editing&&S.mfd.editing.list)chkTake();
  else if(S.mfd.chkItem<0)S.mfd.chkItem++;
  else if(S.mfd.chkItem>=items.length)chkAdvance(); // GO TO NEXT CHECKLIST? [p.577]
  else chkMark(); }
}
function wptRows(p){ const kind={WPTAPT:"APT",WPTINT:"FIX",WPTNDB:"NDB",WPTVOR:"VOR",WPTUSR:"USER",
  NRSTAPT:"APT",NRSTINT:"FIX",NRSTNDB:"NDB",NRSTVOR:"VOR",NRSTUSR:"USER"}[p];
 if(p.startsWith("NRST"))return kind?nrstWpts(p,kind):[];
 return WPTS.filter(w=>w.kind===kind); }
function fmsTurn(d,outer){ const p=S.mfd.page; S.fmsUnit="MFD";
 if(fmsWinTurn("MFD",d,outer))return;
 if(S.mfd.mapSetup&&!S.mfd.menu){mapSetupTurn(d,outer);return;} // large=field, small=value [guide]
 if(S.dtoWin&&S.dtoWin.unit!=="PFD"&&!S.mfd.menu){dtoTurn(d,outer);return;}
 if(p==="XM"&&!S.mfd.menu&&xmTurn(d,outer))return;
 if(wxWin()&&!S.mfd.menu){wxTurn(d);return;} // [guide p. 295, 305]
 if(S.mfd.arspc&&!S.mfd.menu){const a=S.mfd.arspc;a.at=clamp(a.at+Math.sign(d),0,a.list.length-1);return;}
 if(wptWxRead()&&!S.mfd.menu){wptScroll(Math.sign(d));return;} // the text, from the weather map [guide p. 308]
 const cursorActive=S.mfd.cursorOn||S.mfd.menu;
 if(!cursorActive){ const m=S.mfd,up=pageTabs(),until=Date.now()+1000*S.setup.pageNavTimeout; m.tabsUntil=until;
  if(!up&&S.setup.pageNav!=="ON")return; // the first click only shows the page group tabs [guide p. 30, 38]
  if(outer){ const gi=FMS_GROUPS.findIndex(([,pages])=>pages.includes(p));
   if(gi>=0){const next=FMS_GROUPS[(gi+d+FMS_GROUPS.length)%FMS_GROUPS.length];setMfdPage(next[1][0]);}
   else setMfdPage(d>0?"NAVMAP":"NRSTAPT");
   m.tabsUntil=until;return; }
  const g=FMS_GROUPS.find(([,pages])=>pages.includes(p));
  if(g){const i=g[1].indexOf(p);setMfdPage(g[1][(i+d+g[1].length)%g[1].length]);}
  m.tabsUntil=until;return; }
 // Cursor/menu/window active [guide 1.6]: large knob highlights, small edits.
 if(S.mfd.menu){ // either knob [guide p. 29]; scrolling skips greyed-out options
  const m=S.mfd.menu,dis=m.disabled||[];let i=m.idx;
  do{i=clamp(i+d,0,m.items.length-1);}while(dis.includes(m.items[i])&&i>0&&i<m.items.length-1);
  if(!dis.includes(m.items[i]))m.idx=i; return;}
 if(wptMine()){wptTurn(d,outer);return;}
 if(outer){ if(!(S.mfd.editing&&S.mfd.editing.list))S.mfd.editing=false; // either knob goes through a checklist's choices; large knob: move cursor / highlight field; a value not entered is not kept [I]
  if(p==="NAVMAP"||p==="WX")ptrMove(d*14,0);
  else if(p==="FPL")fplTurn(d,true);
  else if(p==="FPLCAT")catTurn(d);
  else if(p==="PROC")procKnob("MFD",d,true);
  else if(auxTurn(p,d,true)){}
  else if(nrstMine(p))nrstTurnMfd(d);
  else if(p==="CHKLIST")chkTurn(d);
  return; }
 // small knob: enter value in highlighted field
 if(p==="FPL"){ if(S.vnv.edit)vnvAdjust();
  else if(S.fplHead==="NAME")nameOpen("MFD",fplTitle().replace(/_/g,""),s=>{S.fplName="";if(s!==fplTitle())S.fplName=s;});
  else if(S.fplHead!=null){}
  else if(S.fplAlt)altEdit(S.fplCursor);
  else wpeOpen("MFD",d,"FPL"); }
 else if(p==="FPLCAT"){ if(!S.mfd.catEdit)catTurn(d);
  else if(S.mfd.catRow<0){const i=S.mfd.catCursor;nameOpen("MFD",planName(catPlan()).replace(/_/g,""),s=>{const{name,...p}=S.mfd.catalog[i];S.mfd.catalog[i]=s&&s!==planName(p)?{...p,name:s}:p;catKeep();});} else if((catRowAt()||{}).idx!=null)wpeOpen("MFD",d,"CAT"); }
 else if(p==="PROC")procKnob("MFD",d,false);
 else if(nrstMine(p))nrstTurnMfd(d);
 else if(auxTurn(p,d,false)){}
 else if(p==="CHKLIST")chkTurn(d,true);
 else if(p==="NAVMAP"||p==="WX")ptrMove(0,d*14);
}
// One lightning source at a time, and NEXRAD or terrain [guide p. 300, 367]
const LAYER_AGAINST={STRMSCP:"XM LTNG","XM LTNG":"STRMSCP",NEXRAD:"TERRAIN",TERRAIN:"NEXRAD"};
function layerSet(L,k,on){ L[k]=on; if(on&&LAYER_AGAINST[k])L[LAYER_AGAINST[k]]=false; }
// The display that is left works as the PFD, its own keys and knobs included [guide p. 14]
const onPfd=unit=>unit==="PFD"||unit==="pfdUnit"||reversion();
function onSoftkey(unit,i){ if(onPfd(unit)){unit="PFD";
  if(i<11&&(eisKeys()||S.pfdSoft===0&&pfdSoftLabels()[i]==="ENGINE")){S.pfd.eisKeys=true;S.mfd.eis??="ENGINE";mfdSoftkey(i);if(!S.mfd.eis)S.pfd.eisKeys=false;return;}}
 S.fmsUnit=unit; if(unit!=="PFD"){mfdSoftkey(i);return;}
 {
  if((S.pfdSoft===3||S.pfdSoft===4)&&S.xpdrSoftAt!=null&&S.time-S.xpdrSoftAt>45){
   S.pfdSoft=0;S.xpdr.entry=null;S.xpdrSoftAt=null;} // 45s inactivity -> top [guide]
  let labels=pfdSoftLabels();
  const lb=labels[i]; if(!lb||softState("PFD",lb)==="dim")return; // dim = not available [guide]
  if(S.pfdSoft===3||S.pfdSoft===4||lb==="XPDR")S.xpdrSoftAt=S.time;
  if(["CDI","IDENT","TMR/REF","NRST","ALERTS","ADVISORY"].includes(lb))
   S.pfdFlash={lb,until:S.time+0.4}; // momentary black-on-grey [guide]
  if(lb==="WARNING"||lb==="CAUTION"){casAck();return;} // acknowledged; a second press opens the window [guide p. 589]
  if(lb==="ALERTS"||lb==="ADVISORY"){
   if(S.pfdPanel!=="ALERTS"){pfdShow("ALERTS");S.pfd.alertIdx=0;} // what was over before it was seen is there once [I]
   else if(!S.alertsNew){pfdShow(null);S.alertsOver=[];schedSeen();}
   else S.alertsOver=[]; // open with a new message: the press acknowledges it [guide p. 73]
   S.alertsNew=false;return;} // pos12 every page, stays
  else if(lb==="DME"&&S.pfdSoft===2)S.pfd.dme=!S.pfd.dme; // information window [guide p. 61]
  else if(lb==="DME"){S.pfd.dmeWin=S.pfd.dmeWin||{open:false,src:"NAV1",held:null};
   if(S.pfd.dmeWin.open)Object.assign(S.pfd.dmeWin,{open:false,pick:null});else pfdShow("DME");} // on and off; what it is paired with stays [guide p. 122]
  else if(lb==="INSET"){S.pfd.inset=true;S.pfdSoft=1;}
  else if(lb==="PFD")S.pfdSoft=2;
  else if(lb==="SYN VIS")S.pfdSoft=9;
  else if(SVT_KEYS[lb]){if(softState("PFD",lb)==="dim")return;S.pfd.svt[SVT_KEYS[lb]]=!S.pfd.svt[SVT_KEYS[lb]];svtKeep();}
  else if(lb==="XPDR")S.pfdSoft=3;
  else if(lb==="BACK"){if(S.pfdSoft===4)S.xpdr.entry=null;
   S.pfdSoft=S.pfdSoft===4?3:[5,6,7,8,9].includes(S.pfdSoft)?2:0; if(S.pfdSoft===0)S.pfdPanel=null;}
  else if(lb==="OFF"&&S.pfdSoft===1){S.pfd.inset=false;S.pfdSoft=0;}
  else if(S.pfdSoft===1&&softState("PFD",lb)==="dim"){} // subdued: not available
  else if(lb.startsWith("DCLTR")&&S.pfdSoft===1){S.declutterLevel=(S.declutterLevel+1)%4;} // 3 levels
  else if(/^TR(AF)?FI?C/.test(lb)&&S.pfdSoft===1) // cycles off -> TRFC-1 -> TRFC-2 -> off [guide]
   S.pfd.insetLayers.TRAFFIC=S.pfd.insetLayers.TRAFFIC===2?false:S.pfd.insetLayers.TRAFFIC?2:1;
  else if(lb==="WX LGND")S.pfd.wxLgnd=!S.pfd.wxLgnd;
  else if(S.pfdSoft===1&&["TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR"].includes(lb))layerSet(S.pfd.insetLayers,lb,!S.pfd.insetLayers[lb]);
  else if(lb==="CDI"){ cdiCycle(); // GPS->VOR1->VOR2 (LOC1/LOC2 annunciate on ILS freq)
   if(S.cdiSource!=="GPS")S.tuneNav=S.tune="NAV"+(navIdx(S.cdiSource)+1); } // tuning box follows [guide p63]
  else if(lb==="SUSP"){ suspPress(); } // resume sequencing into missed [guide]
  else if(lb==="OBS")obsPress();
    else if(lb==="IDENT"&&S.xpdr.mode==="STBY"){} // inoperative in standby [guide p. 125]
    else if(lb==="IDENT"){S.xpdr.ident=18;S.xpdr.reply=2;S.xpdr.entry=null;S.pfdSoft=0;} // IDENT -> top [E next_page 0]
    else if(["STBY","ON","ALT","GND"].includes(lb))S.xpdr.mode=lb;
  else if(lb==="VFR"){if(S.xpdr.code!==1200){S.xpdr.prev=S.xpdr.code;S.xpdr.code=1200;}else S.xpdr.code=S.xpdr.prev??1200; // again: the previous code [guide p. 128]
   S.xpdr.entry=null;S.pfdSoft=0;} // VFR -> top [E next_page 0]
  else if(lb==="CODE"){Object.assign(S.xpdr,{entry:"",at:S.time,keys:true});S.pfdSoft=4;}
  else if(/^[0-7]$/.test(lb)&&S.pfdSoft===4){ const X=S.xpdr,e=X.keys===false?(X.entry||"").replace(/^(..)..$/,"$1"):X.entry||""; if(e.length<4)Object.assign(X,{entry:e+lb,at:S.time,keys:true}); }
  else if(lb==="BKSP")Object.assign(S.xpdr,{entry:(S.xpdr.entry||"").slice(0,-1),at:S.time,keys:true});
  else if(lb==="NRST")pfdToggle("NRST"); // PFD window, no MFD jump
  else if(lb==="TMR/REF")pfdToggle("TMR"); // stay on page [E 255]; FMS+ENT operate window [guide]
  else if(lb==="FD FRMT")S.pfdSoft=5;
  else if(lb==="SNGL CUE")S.pfd.fdFormat="SNGL";
  else if(lb==="X POINTR")S.pfd.fdFormat="XPOINTR";
  else if(lb==="WIND")S.pfdSoft=6;
  else if(lb.startsWith("OPTN"))S.pfd.windMode=+lb.slice(5);
  else if(lb==="OFF"&&S.pfdSoft===6)S.pfd.windMode=0; // OFF stays on WIND page [E 255]
  else if(lb==="ALT UNIT")S.pfdSoft=7;
  else if(lb==="METERS"){S.pfd.meters=!metersOn(); // metric altimeter toggle, independent of baro unit [guide]
   S.pfd.altUnit=S.pfd.meters?"METERS":(S.pfd.baroUnit||"IN");}
  else if(lb==="IN"||lb==="HPA"){S.pfd.baroUnit=lb;if(!S.pfd.meters)S.pfd.altUnit=lb;}
  else if(lb==="HSI FRMT")S.pfdSoft=8;
  else if(lb==="360 HSI")S.pfd.hsiFormat="360";
  else if(lb==="ARC HSI")S.pfd.hsiFormat="ARC";
  else if(lb==="BRG1"||lb==="BRG2"){const j=lb==="BRG1"?0:1, // NAV -> GPS -> ADF -> OFF [guide]
   o=[j?"NAV2":"NAV1","GPS","ADF","OFF"];
   S.brgSrc[j]=o[(o.indexOf(S.brgSrc[j])+1)%o.length];}
    else if(lb==="DFLTS"){S.pfd.fdFormat="SNGL";S.pfd.windMode=0;S.pfd.inset=false;S.pfd.dme=false; // DFLTS: wind+inset+metric OFF [guide]
   S.pfd.hsiFormat="360";S.pfd.meters=false;S.pfd.baroUnit="IN";S.pfd.altUnit="IN";}
  else if(lb==="STD BARO")stdBaro();
 }}
function mfdSoftkey(i){ { const labels=mfdSoftLabels(); const lb=labels[i]; if(!lb||mfdSoftState(lb)==="dim")return; S.mfd.xmSoftAt=S.time; // dim = not available [guide]
  const page=S.mfd.page,m=mfdSoftInit();
  // --- level navigation (BACK returns one level [guide]) ---
  if(lb==="ENGINE"&&acft().eisFull&&(m.eis==="ENGINE"||m.eis==="LEAN")){m.eis=null;S.mfdSoft=0;leanReset(false);} // DA40: ENGINE returns to default [Cockpit Ref p.9]
  else if(lb==="LEAN"&&acft().eisFull&&m.eis==="LEAN"){m.eis="ENGINE";S.mfdSoft=2;leanReset(false);} // LEAN again exits lean assist [DA40 guide sec.3.3]
  else if(lb==="ENGINE"||lb==="LEAN"||lb==="SYSTEM"){m.eis=lb;S.mfdSoft=2;
   if(lb==="LEAN"&&acft().eisFull)leanReset(true); // the LEAN key identifies peaks [sec.3.3]
   else if(acft().eisFull)leanReset(false);}
  else if(lb==="MAP"){ if(m.eis){m.eis=null;S.mfdSoft=0;if(acft().eisFull)leanReset(false);} else S.mfdSoft=1; }
  else if(lb==="BACK"){
   if(S.mfdSoft===3)S.mfdSoft=2; // GAL REM -> SYSTEM level
   else if(m.eis){m.eis=null;S.mfdSoft=0;if(acft().eisFull)leanReset(false);}
   else if(S.mfdSoft===21)S.mfdSoft=20; // chart options -> selection
   else if(S.mfdSoft===10)S.mfdSoft=5; // DIR CH -> CHNL
   else if(page==="WX"&&S.mfdSoft>13)S.mfdSoft=13; // SFC/WIND -> MORE WX
   else S.mfdSoft=0; }
  else if(lb==="CHKLIST"){setMfdPage("CHKLIST");S.mfd.cursorOn=true;}
  else if(lb.startsWith("DCLTR"))S.declutterLevel=(S.declutterLevel+1)%4; // label shows level [guide]
  else if(lb==="SHW CHRT")chartOpen(chartContextApt());
  else if(lb==="GO BACK"){
   if(!wptBack())setMfdPage(m.prevPage&&m.prevPage!==page?m.prevPage:"NAVMAP"); }
  // --- MAP layer submenu ---
  else if(S.mfdSoft===1&&lb==="PROFILE")m.profile=!m.profile;
  else if(S.mfdSoft===1&&(lb==="AIRWAYS"||lb.startsWith("AIRWY"))){
   m.airwy=(m.airwy+1)%4; m.layers.AIRWAYS=m.airwy>0; }
  else if(lb==="INHIBIT"){S.terInh=!S.terInh;S.terAlert=null;}
  else if(page==="TERRAIN"&&lb==="VIEW")S.mfdSoft=30;
  else if(page==="TERRAIN"&&(lb==="360"||lb==="ARC"))m.terView=lb;
  else if(S.mfdSoft===1&&["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR","RADAR"].includes(lb)){
   layerSet(m.layers,lb,!m.layers[lb]);
   if(lb==="TOPO")mapCfg().topoData=m.layers.TOPO; } // same setting as Map Setup TOPO DATA [guide]
  // --- EIS level ---
  else if(lb==="CYL SLCT"){const e=S.engine;e.cyl=(e.cyl+1)%acft().cylinders;e.cylOwn=true;}
  else if(lb==="ASSIST")leanReset(!S.engine.assist); // ASSIST off removes peak + delta-peak [Cessna guide sec.3.2]
  else if(lb==="RST FUEL"){S.engine.fuelUsed=0; // Cessna: USED+REM zero; DA40: REM to capacity [guides]
   S.engine.galRem=acft().fuel.tabs===undefined?acft().fuel.full:0;}
  else if(lb==="DEC FUEL"||lb==="INC FUEL")
   S.engine.galRem=clamp((S.engine.galRem??0)+(lb==="INC FUEL"?1:-1),0,acft().fuel.full);
  else if(lb==="GAL REM")S.mfdSoft=3;
  else if(/^[+-]?\d+ GAL$/.test(lb)){ const full=acft().fuel.full,v=parseInt(lb,10);
   S.engine.galRem=clamp(lb[0]==="+"||lb[0]==="-"?(S.engine.galRem??0)+v:v,0,full); }
  // --- FPL ---
  else if(lb==="VIEW"&&page==="FPL")S.mfdSoft=4;
  else if(lb==="WIDE"||lb==="NARROW")m.fplView=lb;
  else if(lb==="LEG-LEG"||lb==="CUM")m.fplCols=lb;
  else if(lb==="LD AIRWY")awyOpen("MFD",page==="FPLCAT"?S.mfd.catCursor:null);
  else if(lb==="VNV PROF")vnvProfile();
  else if(lb==="ENBL VNV")vnvEnable();
  else if(lb==="CNCL VNV")vnvCancel();
  else if(lb==="VNV \u2192"){S.fmsUnit="MFD";vnvDirectTo();}
  else if(lb==="ACT LEG"){S.fmsUnit="MFD";if(S.fplHead==null)askLeg(S.fplCursor);}
  else if(lb==="LD WPT"){S.fmsUnit="MFD";loadWpt();}
  else if(lb==="ATK OFST"){S.fmsUnit="MFD";if(S.fplHead==null&&S.fpl[S.fplCursor])atkOpen("MFD",S.fplCursor);}
  // --- FPL catalog ---
  else if(page==="FPLCAT"&&["NEW","ACTIVE","INVERT","EDIT","COPY","DELETE","IMPORT","EXPORT"].includes(lb))catDo(lb);
  else if(page==="FPLCAT"&&/^LD (DP|STAR|APR)$/.test(lb))catProc({DP:"DEP",STAR:"ARR",APR:"APR"}[lb.slice(3)]);
  else if(page==="PROC"&&["DP","STAR","APR"].includes(lb))procKind({DP:"DEP",STAR:"ARR",APR:"APR"}[lb]); // [guide Fig 5-95]
  // --- WPT/NRST ---
  else if(page==="WPTAPT"&&!m.chart&&["INFO-1","INFO-2","DP","STAR","APR","WX"].includes(lb)){
   wptView(lb); }
  else if(nrstMine(page)&&NRST_BOXES[page].includes(lb))nrstBox(lb); // cursor into box [p.172]
  else if(lb==="LD APR"){const r=wptRows(page),t=r[clamp(S.wptCursor,0,Math.max(r.length-1,0))];
   loadAprAt(t&&t.id,m.nrstApr);}
  else if(page==="WPTUSR"&&["NEW","DELETE","RENAME","HIDE LST","SHW LST"].includes(lb))usrDo(/LST/.test(lb)?"HIDE":lb);
  // --- chart levels ---
  else if(lb==="CHRT OPT"){S.mfdSoft=21;m.chartOptAt=S.time;}
  else if(page==="WPTAPT"&&lb==="CHRT")chartShow(!m.chart); // the chart or the map [guide p. 532]
  else if(m.chart&&["INFO-1","DP","STAR","APR","WX"].includes(lb)){ const w=wptSt(),d=chartList("INFO")[0];
   if(lb==="INFO-1"&&w.v==="INFO-1"){if(d&&w.ch&&w.ch.INFO&&w.ch.INFO!==d.name){w.ch.INFO=null;chartFresh();}} // no effect on the airport diagram, back to it from another [guide p. 533]
   else{wptView(lb);if(lb==="INFO-1"&&w.ch)w.ch.INFO=null;chartFresh();} }
  else if(m.chart&&(lb==="ALL"||lb==="FIT WDTH")){chartFitKey(lb!=="ALL");m.chartOptAt=S.time;}
  else if(m.chart&&lb==="FULL SCN"){m.chartFull=!m.chartFull;chartFresh();m.chartOptAt=S.time;} // [guide p. 539]
  // --- TRAFFIC page ---
  else if(lb==="TIS")m.trafficTis=!m.trafficTis;
  else if(lb==="MUTE"&&page==="TRAFFIC")m.trafficMute=!m.trafficMute;
  else if(["STANDBY","OPERATE","TEST"].includes(lb)){m.trafficMode=lb;if(lb==="TEST")_aud.tasTestAt=S.time;} // self-test, voice at the end [guide sec.6]
  else if(lb==="FLT ID")m.trafficId=!m.trafficId;
  else if(lb==="ALT MODE")S.mfdSoft=16;
  else if(["BELOW","NORMAL","ABOVE","UNREST"].includes(lb)){m.trafficAlt=lb;S.mfdSoft=0;}
  // --- STRMSCP page ---
  else if(lb==="MODE")S.mfdSoft=11;
  else if(lb==="VIEW"&&page==="STRMSCP")S.mfdSoft=12;
  else if(lb==="CELL"||lb==="STRIKE"){m.strmMode=lb;m.strmCleared=false;}
  else if(lb==="360"||lb==="ARC")m.strmView=lb;
  else if(lb==="CLEAR")m.strmCleared=true; // clears strikes, mode kept [guide]
  // --- WX page ---
  else if(lb==="MORE WX")S.mfdSoft=13;
  else if(lb==="LEGEND")wxLegendKey();
  else if(page==="WX"&&/^(SFC|WIND|ICNG|TURB) /.test(lb)){S.mfdSoft={SFC:14,WIND:15,ICNG:17,TURB:18}[lb.split(" ")[0]];m.wxAltPage=0;}
  else if(page==="WX"&&S.mfdSoft===14)wxSet("SFC",lb!=="OFF",lb);
  else if(page==="WX"&&WX_ALT_KEYS[S.mfdSoft]&&/^(PREV|NEXT)$/.test(lb)){const n=Math.ceil(WX_ALTS[WX_ALT_KEYS[S.mfdSoft]].length/6);m.wxAltPage=(m.wxAltPage+(lb==="NEXT"?1:n-1))%n;}
  else if(page==="WX"&&WX_ALT_KEYS[S.mfdSoft])wxSet(WX_ALT_KEYS[S.mfdSoft],lb!=="OFF",lb);
  else if(page==="WX"&&wxKeyProd(lb))wxSet(wxKeyProd(lb),!wxOn(wxKeyProd(lb)));
  // --- XM page ---
  else if(auxSoftkey(page,lb)){}
  else if(lb==="CHNL")S.mfdSoft=5;
  else if(lb==="CATGRY")S.mfdSoft=6;
  else if(lb==="VOL")S.mfdSoft=7;
  else if(lb==="PRESETS"){S.mfdSoft=8;m.xmPresetPage=0;}
  else if(lb==="DIR CH"){S.mfdSoft=10;m.xmDir="";}
  else if(S.mfdSoft===10&&/^[0-9]$/.test(lb)){if(m.xmDir.length<3)m.xmDir+=lb;}
  else if(lb==="MORE"&&S.mfdSoft===8)m.xmPresetPage=(m.xmPresetPage+1)%3;
  else if(/^PS\d+$/.test(lb)){m.xmPresetSel=+lb.slice(2);
   if(m.xmPresets[m.xmPresetSel]!=null)m.xm.ch=m.xmPresets[m.xmPresetSel]; }
  else if(lb==="SET"&&S.mfdSoft===8){if(m.xmPresetSel!=null)m.xmPresets[m.xmPresetSel]=m.xm.ch;}
  else if(lb==="ANN TEST"){m.annTestAt=S.time;tone("ann-test");} // annunciation test tone [guide sec.3]
  // --- checklist page [guide Fig 8-103] ---
  else if(lb==="CHECK")chkMark();
  else if(lb==="UNCHECK")chkToggle(m.chkCat,m.chkItem);
  else if(lb==="RETURN"){m.chkEmerg=false;m.editing=false;const pv=m.chkPrev||[0,0];
   m.chkCat=pv[0];m.chkItem=pv[1];} // back to prior checklist [p.578]
  else if(lb==="EXIT"){m.chkEmerg=false;m.editing=false;
   setMfdPage(m.prevPage&&m.prevPage!=="CHKLIST"?m.prevPage:"NAVMAP"); }
  else if(lb==="EMERGCY"){if(!m.chkEmerg)m.chkPrev=[m.chkCat,m.chkItem];
   m.chkEmerg=true;m.chkCat=chkEmergIdx();m.chkItem=-1;m.cursorOn=true;chkPick("checklist");} // which one is the pilot's to choose [guide p. 577]
 }
}
