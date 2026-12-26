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
// FMS page groups [guide]: outer knob ALWAYS cycles group, inner cycles
// page within group; FMS push toggles cursor, which gates editing (inner
// then moves cursor / edits). FPL/DTO/PROC are key-opened windows/pages.
const FMS_GROUPS=[["MAP",["NAVMAP","TRAFFIC","STRMSCP","WX","TERRAIN"]],
 ["WPT",["WPTAPT","WPTINT","WPTNDB","WPTVOR","WPTUSR"]],
 ["AUX",["TRIP","UTILITY","GPS","XM","SETUP","SYSTEM"]],
 ["NRST",["NRSTAPT","NRSTINT","NRSTNDB","NRSTVOR","NRSTUSR","NRSTFREQ","NRSTAIRSPACE"]]];
function fmsPageGroup(page){ const g=FMS_GROUPS.find(([,pages])=>pages.includes(page)); return g?g[0]:null; }
function setMfdPage(page){ if(S.mfd.page!==page)S.mfd.prevPage=S.mfd.page;
 S.mfd.page=page; S.mfdSoft=0; S.mfd.cursorOn=false; S.mfd.menu=null; S.mfd.info=null; S.mfd.chart=false; }
// Circular knob drag helpers (harness-asserted): wrapped angular delta
// in radians; clockwise on screen (atan2 y-down) is positive = turn +1.
function knobAngleDelta(a0,a1){ let d=a1-a0;
 while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return d; }
const KNOB_DETENT_RAD=Math.PI/5; // 36deg of finger travel = 1 detent
const KNOBS=[]; // registry for mobile scrub sheet (label/unit/dual/turn/push)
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
function makeKnob(unit,x,y,d,label,fn,pushFn,dual,opts){ const host=document.getElementById(unit); const k=el("div","knob");k.style.cssText=`left:${x-d/2}px;top:${y-d/2}px;width:${d}px;height:${d}px`;k.innerHTML="<span class=\"inner\"></span><span class=\"ptr\"></span>";
 k.title=label+(dual?" — wheel/drag outer ring vs inner disc by radius, Shift flips ring, click centre pushes, click ring steps +1, right-click steps −1":" — wheel/drag rotates, click pushes, right-click steps −1");
 if(d>=24&&!(opts&&opts.arrows===false))knobArrows(host,x,y,d,dual);
 const innerEl=k.children&&k.children[0],ptr=k.children&&k.children[1];
 if(dual&&innerEl&&innerEl.style){ const p=dual/d*100,o=(100-p)/2;
  innerEl.style.cssText=`left:${o}%;top:${o}%;width:${p}%;height:${p}%`; }
 const ang={outer:0,inner:0};
 const turn=(dir,ring,sh)=>{ if(drag)drag.turned=(drag.turned||0)+1;
  ang[ring]=(ang[ring]+dir*(ring==="outer"?7.5:15))%360;
  if(ptr&&ptr.style){ // pointer tick sits in the ring that turned
   if(dual&&ring==="outer"){ptr.style.top="1%";ptr.style.height="13%";ptr.style.transformOrigin="50% 377%";}
   else if(dual){ptr.style.top="17%";ptr.style.height="20%";ptr.style.transformOrigin="50% 165%";}
   ptr.style.transform=`rotate(${ang[ring]}deg)`; }
  fn(dir,ring==="outer",!!sh); };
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
   '<text x="15" y="14.5" font-size="15" font-weight="600" fill="#f0f0f0" text-anchor="middle" font-family="Verdana,sans-serif">D</text>'+
   '<path d="M1 9 H31 M25 3.5 L32 9 L25 14.5" fill="none" stroke="#f0f0f0" stroke-width="2.2"/></svg>';
  b.style.lineHeight="0"; }
 b.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;b.onclick=fn;host.appendChild(b);return b; }
function buildUnit(unit,isPFD){
 const host=document.getElementById(unit); host.className="unit";
 const cv=el("canvas"); cv.width=1024;cv.height=768; cv.id=unit+"cv"; host.appendChild(cv);
 // Label boxes stay inside the 121px columns (104px control field):
 // centred labels 104 wide, so right-column boxes end at x1265 not 1273.
 const lbl=(t,x,y)=>{const s=el("div","lbl",t);s.style.cssText=`left:${x-80}px;top:${y}px;width:160px`;host.appendChild(s);};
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
 makeKey(unit,1271,136,"⇄",()=>swapFreq(S.tuneCom||"COM1"),47,27,"swap");
 // Left knob is HDG on BOTH units (identical GDU bezels, guide Fig 1-3;
 // CRS is the right CRS/BARO outer ring). Guy Dec 20: MFD was mislabelled CRS.
 makeKnob(unit,102,366,86,"HDG — click pushes HDG SYNC",d=>{S.hdgBug=wrap360(S.hdgBug+d);},()=>{S.hdgBug=Math.round(S.hdg);});
 // ALT knob (55,678) is in the shared frame artwork on both units
 makeKnob(unit,102,848,86,"ALT",d=>setAltBug(S.altBug+d*100),()=>{});
 // AFCS grid 158: cols centres 34/78 -> x19/63, rows centres 449+34k
 AFCS158.forEach((row,r)=>row.forEach((lab,ci)=>{ const b=makeKey(unit,ci?106:32,452+r*53,lab,()=>afcsPress(lab==="NOSE UP"?"UP":lab==="NOSE DN"?"DN":lab)); if(lab.startsWith("NOSE")&&b.style)b.style.fontSize="11px";b.style.lineHeight="1.05"; }));
 // right CRS/BARO + RANGE + keys + FMS (both units, per bezel inventory)
 // CRS/BARO: outer ring CRS, inner disc BARO; push = CRS CTR (baked label),
 // double-click centre = BARO STD.
 makeKnob(unit,1338,366,78,"CRS/BARO — outer ring CRS, inner disc BARO, double-click centre BARO STD",
  (d,outer)=>{ if(outer)S.crs=wrap360(S.crs+d); else setBaro(S.baro+d*0.01); },
  ()=>{ const d=activeDest(); if(d)S.crs=Math.round(brgTo({lat:S.lat,lon:S.lon},d)); },53,
  {dblFn:()=>setBaro(29.92)});
 // RANGE/PAN: pan-arrow ring (r≈32) is the artwork around this knob, so no
 // extra rotation arrows on top of it.
 makeKnob(unit,1338,516,66,"RANGE — push toggles PAN cursor; pan wheel=X, Shift+wheel=Y, I/J/K/L also pan",
  (d,outer,shift)=>{ if(isPFD){ if(S.pfd.insetPan){ if(shift)S.pfd.insetPanY+=d*10; else S.pfd.insetPanX+=d*10; }
   else S.pfd.insetRangeIdx=clamp(S.pfd.insetRangeIdx+d,0,RANGE_STEPS.length-1);} // PFD RANGE = inset range; push PAN cursor pans inset
   else if(S.mfd.chart){const m=mfdSoftInit();
    m.chartZoom=clamp(m.chartZoom*(d>0?1.25:0.8),0.6,4);}
   else if(S.mfd.cursorOn&&(S.mfd.page==="NAVMAP"||S.mfd.page==="WX")){ if(shift)S.mfd.panY+=d*14; else S.mfd.panX+=d*14; }
   else { S.mfd.rangeIdx=clamp(S.mfd.rangeIdx+d,0,RANGE_STEPS.length-1); S.mfd.range=RANGE_STEPS[S.mfd.rangeIdx]; } },
  ()=>{ if(isPFD){S.pfd.insetPan=!S.pfd.insetPan; // PUSH PAN on PFD inset [guide]
    if(!S.pfd.insetPan){S.pfd.insetPanX=0;S.pfd.insetPanY=0;} return;}
   if(S.mfd.page!=="NAVMAP"&&S.mfd.page!=="WX")return;
   S.mfd.cursorOn=!S.mfd.cursorOn;
   if(!S.mfd.cursorOn){S.mfd.panX=0;S.mfd.panY=0;} },0,{arrows:false}); // push = pan cursor on/off [guide]; centre on exit [I]
 {const pan=el("div");pan.style.cssText="position:absolute;left:1283px;top:461px;width:110px;height:110px;pointer-events:none;color:#eee;font-size:18px";
  pan.innerHTML='<span style="position:absolute;left:46px;top:2px">▲</span><span style="position:absolute;left:46px;bottom:-6px">▼</span><span style="position:absolute;left:-4px;top:44px">◀</span><span style="position:absolute;right:-4px;top:44px">▶</span>';
  host.appendChild(pan);}
 RKEYS.forEach((row,r)=>row.forEach((lab,ci)=>{ const b=makeKey(unit,ci?1342:1268,616+r*53,lab,()=>rightKey(lab,isPFD));
  if(lab==="CLR"&&b.addEventListener){let t=null,held=false;
   b.addEventListener("pointerdown",()=>{held=false;t=setTimeout(()=>{held=true;clrPress(true,isPFD);},700);});
   b.addEventListener("pointerup",()=>{if(t)clearTimeout(t);});
   b.onclick=()=>{if(!held)rightKey("CLR",isPFD);};} })); // CLR tap back-out, hold NAV MAP [guide]
 // FMS: outer ring page group, inner disc page-within-group / cursor
 makeKnob(unit,1338,848,86,"FMS — outer ring page group, inner disc page/cursor, push cursor", (d,outer)=>{ if(isPFD){
   if(S.pfdMenu)S.pfdMenu.idx=clamp(S.pfdMenu.idx+d,0,S.pfdMenu.items.length-1);
   else if(S.pfd.procWindow)procTurn(d); // large FMS highlights option/field [guide]
   else if(S.pfd.fplWindow){ // cursor not required on PFD; large knob highlights wpt [guide]
    S.fplCursor=clamp(S.fplCursor+d,0,S.fpl.length-1); S.pfd.actConfirm=false; }
   else if(S.pfd.nrstWindow){ // FMS scrolls 25-airport list [guide Fig 4-8]
    S.pfd.nrstIdx=clamp((S.pfd.nrstIdx||0)+d,0,24); }
   else if(S.pfdPanel==="TMR"){ // large/outer highlights, small/inner enters [guide]
    if(outer)S.refs.field=clamp(S.refs.field+d,0,5); // 0 timer,1 GLIDE,2 VR,3 VX,4 VY,5 MINIMUMS
    else if(S.refs.field>0){const f=["vglide","vr","vx","vy","mins"][S.refs.field-1];
     S.refs[f]=clamp(S.refs[f]+d*(f==="mins"?50:1),0,f==="mins"?16000:250);} }
   else S.pfd.insetRangeIdx=clamp(S.pfd.insetRangeIdx+d,0,RANGE_STEPS.length-1); } else fmsTurn(d,outer); },
  ()=>{ if(isPFD){ if(S.pfdPanel==="TMR")S.refs.cursor=true;
    else if(S.pfd.fplWindow)S.pfd.fplCursorOn=!S.pfd.fplCursorOn; } // push toggles flashing cursor [guide]
   else S.mfd.cursorOn=!S.mfd.cursorOn; },58);
 // softkeys: face 48x33 y825-858, pitch 85.45 centres 161.1+85.45k,
 // ▲ bbox ≈24x11 centred y842 (face styling in style.css .skey/.tri)
 for(let i=0;i<12;i++){ const b=el("button","skey"); b.innerHTML='<span class="tri">▲</span>';
  b.style.cssText=`left:${253.7+85.45*i-35}px;top:855px`;
  b.onclick=()=>{b.classList.add("pressed");setTimeout(()=>b.classList.remove("pressed"),220);onSoftkey(isPFD?"PFD":"MFD",i);}; document.getElementById(unit).appendChild(b); }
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
 lbl("CRS \u25b3 BARO",1338,292);sub("PUSH CRS",1338,412);sub("CTR",1338,426);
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
function rightKey(lab,isPFD){
 if(isPFD){ // cross-unit keys act on own unit [guide]
  if(lab==="MENU"){ // PFD Page Menu window [guide Fig 1-20/2-5], not softkey page
   if(S.dtoWin&&S.dtoWin.unit==="PFD")S.dtoWin=null; // MENU cancels DTO [guide]
   else if(S.pfdMenu)S.pfdMenu=null;
   else if(S.pfd.fplWindow){const items=["Activate Leg","Direct-To","Hold At Waypoint","Hold At Present Position"];
    if(aprLoaded())items.push("Remove Approach"); else items.push("Invert Flight Plan");
    S.pfdMenu={items,idx:0};} // FPL window page menu [guide options subset]
   else S.pfdMenu={items:S.pfdPanel==="TMR"?["All References On","All References Off","Restore Defaults"]:["No Options"],idx:0}; }
  else if(lab==="CLR")clrPress(false,true);
  else if(lab==="ENT"){ if(S.dtoWin&&S.dtoWin.unit==="PFD"){ // ENT -> ACTIVATE? highlighted, ENT again activates [guide Fig 5-50]
     if(S.dtoWin.stage==="edit")S.dtoWin.stage="activate";
     else if(S.dtoWin.hold){const id=S.dtoWin.id;dtoActivate(id);S.dtoWin=null;S.dtoTyped="";
      S.holdEdit={fix:id,field:0,course:360,dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT",efc:""};
      setMfdPage("FPL");}
     else{dtoActivate(S.dtoWin.id);S.dtoWin=null;S.dtoTyped="";} }
    else if(S.pfdMenu){const it=S.pfdMenu.items[S.pfdMenu.idx];S.pfdMenu=null;
     if(it==="Activate Leg"){if(S.fplCursor>0)S.pfd.actConfirm=true;}
     else if(it==="Direct-To"){const id=S.fpl[S.fplCursor];S.pfd.fplWindow=false;openDtoWindow(true,id);}
     else if(it==="Hold At Waypoint"||it==="Hold At Present Position"){
      S.holdEdit={fix:it==="Hold At Present Position"?"HOLD":S.fpl[S.fplCursor],
       field:0,course:Math.round(dtkLeg())||360,dir:"INBOUND",mode:"TIME",
       len:1,turn:"RIGHT",efc:""}; setMfdPage("FPL"); }
     else if(it==="Remove Approach")procRemoveApproach();
     else if(it==="Invert Flight Plan"&&!aprLoaded()){S.fpl.reverse();S.fplActive=0;S.fplCursor=1;}
     if(it==="Restore Defaults")S.refs={...S.refs,vr:59,vx:65,vy:80,vglide:76};
     else if(it==="All References On"&&S.refs.on)for(const k in S.refs.on)S.refs.on[k]=true;
     else if(it==="All References Off"&&S.refs.on)for(const k in S.refs.on)S.refs.on[k]=false; }
    else if(S.pfd.procWindow){const r=procEnt();
     if(r==="loaded"||r==="active"||r==="vtf"||r==="missed"){
      S.pfd.procWindow=false;S.pfd.fplWindow=true; // show approach region in FPL window
      S.fplCursor=clamp(S.fplActive+1,0,S.fpl.length-1);} }
    else if(S.pfd.fplWindow){ // ENT: Activate confirmation, ENT again activates leg
     if(S.pfd.actConfirm){activateLeg(Math.min(S.fplCursor-1,S.fpl.length-2));S.pfd.actConfirm=false;}
     else if(S.fplCursor>0)S.pfd.actConfirm=true; }
    else if(S.pfd.nrstWindow){const a=nearestApt()[clamp(S.pfd.nrstIdx||0,0,24)];
     if(a&&a.freq)S.com[0].s=parseFloat(a.freq);} // ENT loads COM standby [guide]
    else if(S.pfdPanel==="TMR"){const f=S.refs.field;
     if(f===0){if(S.timer.running)S.timer.running=false;
      else if(S.timer.elapsed>0)S.timer.elapsed=0; else S.timer.running=true;}
     else if(f>=1&&f<=4){const k=["vglide","vr","vx","vy"][f-1];
      S.refs.on=S.refs.on||{};S.refs.on[k]=!S.refs.on[k];} // ON/OFF field [guide]
     else if(f===5)S.refs.minsMode=S.refs.minsMode==="BARO"?"OFF":"BARO"; }
    else if(S.pfdSoft===4&&S.xpdr.entry&&S.xpdr.entry.length===4){S.xpdr.code=parseInt(S.xpdr.entry,10);S.xpdr.entry=null;S.pfdSoft=3;} }
  else if(lab==="D→"){ // PFD Direct-To Window [guide Fig 5-50]; from NRST window
   // the highlighted nearest airport is the destination [guide]
   if(S.pfd.fplWindow){const id=S.fpl[S.fplCursor]; // D-> from highlighted FPL wpt [guide]
    S.pfd.fplWindow=false;S.pfd.actConfirm=false;openDtoWindow(true,id);}
   else if(S.pfd.nrstWindow){const a=nearestApt()[clamp(S.pfd.nrstIdx||0,0,24)];
    S.pfd.nrstWindow=false;openDtoWindow(true,a?a.id:null);}
   else openDtoWindow(true); }
  else if(lab==="FPL"){ // Flight Plan Window on PFD, toggles [guide Fig 5-57]
   S.pfd.fplWindow=!S.pfd.fplWindow; S.pfd.actConfirm=false;
   if(S.pfd.fplWindow){S.pfd.procWindow=false;S.pfd.nrstWindow=false;S.pfdPanel=null;
    S.fplCursor=clamp(S.fplActive+1,0,Math.max(S.fpl.length-1,0));S.pfd.fplCursorOn=true;} }
  else if(lab==="PROC"){ // Procedures Window on PFD [guide]
   S.pfd.procWindow=!S.pfd.procWindow;
   if(S.pfd.procWindow){S.pfd.fplWindow=false;S.pfd.nrstWindow=false;S.pfdPanel=null;procOpen();} }
  return; }
 if(lab==="D→"){ openDtoWindow(); }
 else if(lab==="MENU"){ openPageMenu(); } // context Page Menu, never SETUP jump
 else if(lab==="FPL"){ // toggle Active <-> Catalog, remembers previous page
  if(S.mfd.page==="FPL")setMfdPage("FPLCAT");
  else if(S.mfd.page==="FPLCAT")setMfdPage(S.mfd.prevPage&&S.mfd.prevPage!=="FPL"&&S.mfd.prevPage!=="FPLCAT"?S.mfd.prevPage:"NAVMAP");
  else setMfdPage("FPL"); }
 else if(lab==="PROC"){ // toggle previous page [guide footer]
  if(S.mfd.page==="PROC"){ if(S.proc.view==="load")S.proc.view="window";
   else setMfdPage(S.mfd.prevPage&&S.mfd.prevPage!=="PROC"?S.mfd.prevPage:"NAVMAP"); }
  else {setMfdPage("PROC"); procOpen(); S.mfd.cursorOn=true;} }
 else if(lab==="CLR")clrPress(false,false);
 else if(lab==="ENT")entPress();
}
function openDtoWindow(isPFD,presetId){ // DTO window on the unit whose D-> key
 // was pressed [guide: either MFD or PFD]; default = active FPL waypoint
 const sel=presetId?wpt(presetId):S.dtoTyped?dtoMatches(S.dtoTyped)[0]:activeDest();
 S.dtoWin={stage:"edit",id:sel?sel.id:"KTEB",unit:isPFD?"PFD":"MFD"};
 if(!isPFD)S.mfd.cursorOn=true; }
function openPageMenu(){ if(S.mfd.menu){S.mfd.menu=null;return;}
 if(S.dtoWin){S.dtoWin=null;return;}
 const p=S.mfd.page; let items,disabled=[];
 if(p==="NAVMAP")items=["Map Setup","Declutter","Measure Bearing/Distance",
  "Clear Stormscope\u00ae Lightning","Show Chart"]; // oracle exact
 else if(p==="FPL"){ // 22-item PAGE MENU [repo audit behavioural]
  items=["Activate Leg","Activate Flight Plan","SAR","Show Chart",
   "Store Flight Plan","Invert Flight Plan","Delete Flight Plan",
   "Load Airway","Collapse Airways","Remove Departure","Remove Arrival",
   "Remove Approach","Closest Point of FPL","Parallel Track",
   "Load Waypoint","VNV Profile","Cancel VNV","Direct-To VNV",
   "ATK Offset","Load Approach","Load Arrival","Load Departure",
   "Hold At Waypoint","Hold At Present Position","Remove Hold"];
  disabled=["SAR","Load Airway","Closest Point of FPL","Parallel Track","Load Waypoint"];
  if(!S.mfd.cursorOn||S.fplCursor<=0)disabled.push("Activate Leg");
  if(aprLoaded())disabled.push("Invert Flight Plan"); else disabled.push("Remove Approach");
  if(!S.proc.loaded.DEP)disabled.push("Remove Departure");
  if(!S.proc.loaded.ARR)disabled.push("Remove Arrival");
  if(!S.vnv.active&&!S.vnv.edit)disabled.push("Cancel VNV","Direct-To VNV");
  if(!S.hold)disabled.push("Remove Hold");}
 else if(p==="FPLCAT"){items=["Activate Flight Plan","Store Flight Plan",
   "Invert Flight Plan","Delete Flight Plan","Copy Flight Plan",
   "Edit Flight Plan","New Flight Plan","Show Chart"];} // catalog menu 8 [audit]
 else if(p.startsWith("WPT")||p.startsWith("NRST"))items=["Direct-To","Show Chart","Load Approach"];
 else if(p==="SETUP")items=["Save Profile","Load Profile","Next Profile"];
 else if(p==="CHKLIST")items=["Reset Checklist"];
 else items=["No Options"];
 S.mfd.menu={items,idx:Math.max(0,items.findIndex(it=>!disabled.includes(it))),disabled};
 S.mfd.cursorOn=true; }
function menuChoose(){ const m=S.mfd.menu; if(!m)return; const it=m.items[m.idx];
 if(m.disabled&&m.disabled.includes(it))return; S.mfd.menu=null;
 if(it==="Map Setup")S.mfd.mapSetup=!S.mfd.mapSetup;
 else if(it==="Declutter")S.declutterLevel=(S.declutterLevel+1)%4;
 else if(it==="Measure Bearing/Distance"){S.mfd.cursorOn=true;}
 else if(it.startsWith("Clear Stormscope")){mfdSoftInit().strmCleared=true;}
 else if(it==="Show Chart")chartOpen(chartContextApt());
 else if(it==="Activate Leg")activateLeg(Math.min(S.fplCursor-1,S.fpl.length-2));
 else if(it==="Activate Flight Plan"){S.fplActive=0;}
 else if(it==="Store Flight Plan"){S.mfd.catalog.push({name:S.fpl[0]+"-"+S.fpl[S.fpl.length-1],legs:[...S.fpl]});}
 else if(it==="Invert Flight Plan"&&!aprLoaded()){S.fpl.reverse();S.fplActive=0;S.fplCursor=1;}
 else if(it==="Delete Flight Plan"){S.fpl=[S.fpl[0]];S.fplActive=0;S.fplCursor=0;}
 else if(it==="Collapse Airways"){}
 else if(it==="Remove Departure"){S.proc.loaded.DEP=null;}
 else if(it==="Remove Arrival"){S.proc.loaded.ARR=null;}
 else if(it==="Remove Approach")procRemoveApproach();
 else if(it==="VNV Profile"){S.vnv.edit=true;S.vnv.active=true;if(!S.vnv.wpt)S.vnv.wpt=activeDest()?.id;}
 else if(it==="Cancel VNV")vnvCancel();
 else if(it==="Direct-To VNV"){if(S.vnv.wpt)openDtoWindow(false,S.vnv.wpt);}
 else if(it==="ATK Offset")S.mfd.atkEdit=!S.mfd.atkEdit;
 else if(it==="Hold At Waypoint"||it==="Hold At Present Position"){
  const fix=it==="Hold At Present Position"?"HOLD":(S.fpl[S.fplCursor]||activeDest()?.id);
  S.holdEdit={fix,field:0,course:Math.round(dtkLeg())||360,dir:"INBOUND",
   mode:"TIME",len:1,turn:"RIGHT",efc:""}; }
 else if(it==="Remove Hold")removeHold();
 else if(it==="Load Approach"||it==="Load Arrival"||it==="Load Departure"){
  setMfdPage("PROC");procOpen();
  S.proc.option=it==="Load Approach"?3:it==="Load Arrival"?4:5;procChooseOption();}
 else if(it==="Copy Flight Plan"){const c=S.mfd.catalog[S.mfd.catCursor];if(c)S.mfd.catalog.push({name:c.name+" COPY",legs:[...c.legs]});}
 else if(it==="Edit Flight Plan"){const c=S.mfd.catalog[S.mfd.catCursor];if(c){S.fpl=[...c.legs];setMfdPage("FPL");S.mfd.cursorOn=true;}}
 else if(it==="New Flight Plan"){S.mfd.catalog.push({name:"NEW PLAN",legs:[...S.fpl]});}
 else if(it==="Direct-To")openDtoWindow();
 else if(it==="Load Approach"){}
 else if(it==="Save Profile")profileSave();
 else if(it==="Load Profile")profileLoad();
 else if(it==="Next Profile")profileNext();
 else if(it==="Reset Checklist")S.mfd.chkDone={};
 if(it==="MAP SETUP")S.mfd.mapSetup=!S.mfd.mapSetup;
 else if(it.startsWith("ORIENTATION")){const o=["N-UP","TRK-UP","DTK-UP","HDG-UP"];S.mfd.orient=o[(o.indexOf(S.mfd.orient)+1)%4];}
 else if(it.startsWith("DECLUTTER"))S.declutterLevel=(S.declutterLevel+1)%4;
 else if(it.startsWith("AUTO ZOOM"))S.mfd.autoZoom=!S.mfd.autoZoom;
 else if(it==="REMOVE APPROACH")procRemoveApproach();
 else if(it==="CANCEL VNV")vnvCancel();
 else if(it==="ATK OFFSET")S.mfd.atkEdit=!S.mfd.atkEdit;
 else if(it==="LEG ALT CONSTRAINT"){S.mfd.legAltEdit=!S.mfd.legAltEdit;S.mfd.cursorOn=true;}
 else if(it.startsWith("VIEW"))S.mfd.fplView=S.mfd.fplView==="WIDE"?"NARROW":"WIDE";
 else if(it.startsWith("COLUMNS"))S.mfd.fplCols=S.mfd.fplCols==="CUM"?"LEG-LEG":"CUM";
 else if(it==="DIRECT-TO")openDtoWindow();
 else if(it==="SHOW CHART")chartOpen(chartContextApt());
 else if(it==="LOAD APPROACH"){setMfdPage("PROC");procOpen();S.mfd.cursorOn=true;}
 else if(it==="SAVE PROFILE")profileSave();
 else if(it==="LOAD PROFILE")profileLoad();
 else if(it==="NEXT PROFILE")profileNext();
 else if(it==="RESET CHECKLIST")S.mfd.chkDone={};
}
function clrPress(hold,isPFD){
 if(isPFD){ if(hold){S.pfdSoft=0;S.pfdPanel=null;S.pfdMenu=null;S.pfd.nrstWindow=false;
   S.pfd.fplWindow=false;S.pfd.procWindow=false;S.pfd.actConfirm=false;
   if(S.dtoWin&&S.dtoWin.unit==="PFD")S.dtoWin=null;}
  else if(S.dtoWin&&S.dtoWin.unit==="PFD"){
   if(S.dtoWin.stage==="activate")S.dtoWin.stage="edit"; else S.dtoWin=null; }
  else if(S.pfdMenu)S.pfdMenu=null;
  else if(S.pfd.actConfirm)S.pfd.actConfirm=false; // CLR cancels Activate [guide]
  else if(S.pfd.procWindow){ if(S.proc.view==="load")S.proc.view="window";
   else S.pfd.procWindow=false; }
  else if(S.pfd.fplWindow)S.pfd.fplWindow=false;
  else if(S.pfd.nrstWindow)S.pfd.nrstWindow=false;
  else if(S.pfdPanel)S.pfdPanel=null;
  else if(S.pfdSoft){if(S.pfdSoft===4)S.xpdr.entry=null;S.pfdSoft=S.pfdSoft===4?3:[5,6,7,8].includes(S.pfdSoft)?2:0;}
  return; }
 if(hold){S.dtoWin=null;S.mfd.menu=null;setMfdPage("NAVMAP");return;} // hold -> NAV MAP
 const p=S.mfd.page;
 if(mfdSoftInit().wxInfo){mfdSoftInit().wxInfo=null;return;}
 if(S.mfd.menu){S.mfd.menu=null;return;}
 if(S.dtoWin){ if(S.dtoWin.stage==="activate")S.dtoWin.stage="edit"; else S.dtoWin=null; return; }
 if(S.mfdSoft===3){S.mfdSoft=2;return;} // GAL REM -> SYSTEM level
 if(S.mfdSoft===21){S.mfdSoft=20;return;}
 if(S.mfdSoft===16){S.mfdSoft=0;return;}
 if(S.mfdSoft===10){S.mfdSoft=5;return;}
 if(S.mfdSoft===14||S.mfdSoft===15){S.mfdSoft=13;return;}
 if(S.mfd.chart){S.mfd.chart=false;S.mfdSoft=0;return;}
 if(S.mfd.info){S.mfd.info=null;return;}
 if(S.mfd.mapSetup){S.mfd.mapSetup=false;return;}
 if(S.mfd.eis){S.mfd.eis=null;S.mfdSoft=0;return;}
 if(S.mfdSoft){S.mfdSoft=0;return;} // submenu -> page top level
 if(p==="FPL"&&S.fplEdit){S.fplEdit="";return;}
 if(p==="PROC"&&S.proc.view==="load"){S.proc.view="window";return;}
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
function entPress(){ const p=S.mfd.page;
 if(S.mfd.chart){const m=mfdSoftInit(),l=chartList();
  if(l[m.chartIdx]){m.chartPdf=l[m.chartIdx].pdf;m.chartZoom=1;m.chartPanX=0;m.chartPanY=0;}
  else{const ids=chartAptIds(); // NOT AVAILABLE chooser
   if(ids[m.chartIdx])chartOpen(ids[m.chartIdx]);}
  return;}
 if(p==="WX"&&!mfdSoftInit().wxInfo){ // pan + ENT -> Weather Info [guide 6.1]
  const ids=Object.keys(WX.metars).map(id=>wpt(id)).filter(Boolean)
   .sort((a,b)=>distNm({lat:S.lat,lon:S.lon},a)-distNm({lat:S.lat,lon:S.lon},b));
  if(ids.length)mfdSoftInit().wxInfo=ids[0].id; return;}
 if(S.mfdSoft===10){const m=mfdSoftInit(); // DIR CH: ENT activates channel [guide]
  if(m.xmDir)m.xm.ch=clamp(parseInt(m.xmDir,10),1,200); S.mfdSoft=5; return;}
 if(S.holdEdit){const h=S.holdEdit;
  if(h.field<6)h.field++;
  else{ if(h.fix==="HOLD")holdAtPresentPosition(h); else loadHold(h.fix,h);
   S.holdEdit=null; } return;}
 if(S.mfd.menu){menuChoose();return;}
 if(S.dtoWin){ // two-step ACTIVATE? confirm [guide]
  if(S.dtoWin.stage==="edit")S.dtoWin.stage="activate";
  else if(S.dtoWin.hold){const id=S.dtoWin.id;dtoActivate(id);S.dtoWin=null;
   S.holdEdit={fix:id,field:0,course:Math.round(brgTo({lat:S.lat,lon:S.lon},wpt(id)))||360,
    dir:"INBOUND",mode:"TIME",len:1,turn:"RIGHT",efc:""};setMfdPage("FPL");}
  else {dtoActivate(S.dtoWin.id);S.dtoWin=null;setMfdPage("NAVMAP");}
  return; }
 if(p==="FPL"){ if(S.fplEdit)fplInsertTyped(); else if(S.mfd.cursorOn)activateLeg(Math.min(S.fplCursor,S.fpl.length-2)); }
 else if(p==="FPLCAT"){ const c=S.mfd.catalog[S.mfd.catCursor]; if(c){S.fpl=[...c.legs];S.fplActive=0;setMfdPage("FPL");} }
 else if(p==="PROC"){ const r=procEnt(); if(r==="loaded"||r==="active"||r==="vtf"||r==="missed")setMfdPage("FPL"); }
 else if(p.startsWith("WPT")||p.startsWith("NRST")){ const rows=wptRows(p); const t=rows[S.wptCursor%Math.max(rows.length,1)];
  if(t)S.mfd.info=t.id; } // ENT = info window, not DTO [guide]
 else if(p==="SETUP"){ S.mfd.editing=!S.mfd.editing; } // ENT toggles field edit; inner adjusts
 else if(p==="CHKLIST"){ chkToggle(S.mfd.chkCat,S.mfd.chkItem); }
}
function wptRows(p){ const kind={WPTAPT:"APT",WPTINT:"FIX",WPTNDB:"NDB",WPTVOR:"VOR",WPTUSR:"USER",
  NRSTAPT:"APT",NRSTINT:"FIX",NRSTNDB:"NDB",NRSTVOR:"VOR",NRSTUSR:"USER"}[p];
 if(p==="NRSTFREQ"||p==="NRSTAIRSPACE")return nearestApt();
 if(p.startsWith("NRST"))return kind==="APT"?nearestApt():nearest(kind);
 return WPTS.filter(w=>w.kind===kind); }
function fmsTurn(d,outer){ const p=S.mfd.page;
 if(S.mfd.chart){ // ChartView: outer cycles embedded airports,
  // inner scrolls plate list / NOT AVAILABLE chooser
  if(outer)chartCycleApt(d);
  else{const m=mfdSoftInit(),l=chartList();
   const n=l.length||chartAptIds().length;
   m.chartIdx=clamp(m.chartIdx+d,0,Math.max(n-1,0));}
  return;}
 if(S.holdEdit){const h=S.holdEdit;
  if(outer)h.field=clamp(h.field+d,0,6);
  else if(h.field===0)h.course=wrap360(h.course+d)||360;
  else if(h.field===1)h.dir=h.dir==="INBOUND"?"OUTBOUND":"INBOUND";
  else if(h.field===2){h.mode=h.mode==="TIME"?"DIST":"TIME";h.len=h.mode==="TIME"?1:4;}
  else if(h.field===3)h.len=clamp(+(h.len+d*(h.mode==="TIME"?0.25:0.5)).toFixed(2),0.25,20);
  else if(h.field===4)h.turn=h.turn==="RIGHT"?"LEFT":"RIGHT";
  else if(h.field===5){const m=(parseInt(h.efc||"0",10)+d*5+1440)%1440;
   h.efc=String(Math.floor(m/60)).padStart(2,"0")+String(m%60).padStart(2,"0");}
  return;}
 if(outer){ // outer ALWAYS page group [guide]
  const gi=FMS_GROUPS.findIndex(([,pages])=>pages.includes(p));
  if(gi>=0){const next=FMS_GROUPS[(gi+d+FMS_GROUPS.length)%FMS_GROUPS.length];setMfdPage(next[1][0]);}
  else setMfdPage(d>0?"NAVMAP":"NRSTAPT"); // from FPL/PROC/CHKLIST enter group ring
  return; }
 // inner: cursor/edit when cursor on, else page within group
 if(S.mfd.menu){ // scrolling skips greyed-out options [oracle behaviour]
  const m=S.mfd.menu,dis=m.disabled||[];let i=m.idx;
  do{i=clamp(i+d,0,m.items.length-1);}while(dis.includes(m.items[i])&&i>0&&i<m.items.length-1);
  if(!dis.includes(m.items[i]))m.idx=i; return;}
 if(S.dtoWin&&S.dtoWin.stage==="activate"){S.dtoWin.hold=!S.dtoWin.hold;return;}
 if(S.dtoWin){const ms=dtoMatches(S.dtoTyped);const ids=ms.map(w=>w.id);
  let i=ids.indexOf(S.dtoWin.id);i=(i+d+ids.length)%ids.length;S.dtoWin.id=ids[i];S.dtoWin.stage="edit";return;}
 if(!S.mfd.cursorOn){
  const g=FMS_GROUPS.find(([,pages])=>pages.includes(p));
  if(g){const i=g[1].indexOf(p);setMfdPage(g[1][(i+d+g[1].length)%g[1].length]);}
  else if(p==="FPL"||p==="FPLCAT")setMfdPage(p==="FPL"?"FPLCAT":"FPL");
  return; }
 // cursor editing per page
 if(S.mfd.chart){const m=mfdSoftInit(),l=chartList();
  m.chartIdx=clamp(m.chartIdx+d,0,Math.max(l.length-1,0));}
 else if(p==="NAVMAP"||p==="WX"){S.mfd.panX+=d*14;} // cursor pointer moves; info in draw
 else if(p==="FPL"){ if(S.mfd.legAltEdit){const i=S.fplCursor;S.mfd.legAlt[i]=clamp((S.mfd.legAlt[i]??S.altBug)+d*100,0,15000);}
  else if(S.vnv.edit)vnvAdjust(d); else if(S.mfd.atkEdit)S.mfd.atkOfst=clamp(+(S.mfd.atkOfst+d*0.5).toFixed(1),-10,10);
  else S.fplCursor=clamp(S.fplCursor+d,0,S.fpl.length-1); }
 else if(p==="FPLCAT")S.mfd.catCursor=clamp(S.mfd.catCursor+d,0,Math.max(S.mfd.catalog.length-1,0));
 else if(p==="PROC")procTurn(d);
 else if(p==="SETUP"){ if(S.mfd.editing)setupCycle(S.setupCursor,d);
  else S.setupCursor=clamp(S.setupCursor+d,0,SETUP_FIELDS.length-1); }
 else if(p.startsWith("WPT")||p.startsWith("NRST"))S.wptCursor=Math.max(0,S.wptCursor+d);
 else if(p==="CHKLIST"){ const items=CHECKLIST[S.mfd.chkCat][1];
  S.mfd.chkItem+=d; if(S.mfd.chkItem>=items.length){S.mfd.chkCat=Math.min(S.mfd.chkCat+1,CHECKLIST.length-1);S.mfd.chkItem=0;}
  if(S.mfd.chkItem<0){S.mfd.chkCat=Math.max(S.mfd.chkCat-1,0);S.mfd.chkItem=CHECKLIST[S.mfd.chkCat][1].length-1;} }
 else if(p==="XM")S.mfd.xm.ch=clamp(S.mfd.xm.ch+d,1,200);
}
function onSoftkey(unit,i){
 if(unit==="PFD"){
  if((S.pfdSoft===3||S.pfdSoft===4)&&S.xpdrSoftAt!=null&&S.time-S.xpdrSoftAt>45){
   S.pfdSoft=0;S.xpdr.entry=null;S.xpdrSoftAt=null;} // 45s inactivity -> top [guide]
  let labels=pfdSoftLabels();
  const lb=labels[i]; if(!lb)return;
  if(S.pfdSoft===3||S.pfdSoft===4||lb==="XPDR")S.xpdrSoftAt=S.time;
  if(["CDI","IDENT","TMR/REF","NRST","ALERTS","ADVISORY"].includes(lb))
   S.pfdFlash={lb,until:S.time+0.4}; // momentary black-on-grey [guide]
  if(lb==="ALERTS"||lb==="ADVISORY"){S.pfdPanel=S.pfdPanel==="ALERTS"?null:"ALERTS";return;} // pos12 every page, stays
  else if(lb==="DME"){S.pfd.dmeWin=S.pfd.dmeWin||{open:false,src:"NAV1",heldDist:null};
   if(S.pfd.dmeWin.open){const o=["NAV1","NAV2","HOLD"],dw=S.pfd.dmeWin;
    if(dw.src==="HOLD"&&S.pfdSoft!==2){dw.open=false;dw.src="NAV1";}
    else dw.src=o[(o.indexOf(dw.src)+1)%3];
    if(dw.src==="HOLD"){const st=navStation(0);dw.heldDist=st?distNm({lat:S.lat,lon:S.lon},st):null;}}
   else S.pfd.dmeWin.open=true;}
  else if(lb==="INSET"){S.pfd.inset=true;S.pfdSoft=1;}
  else if(lb==="PFD")S.pfdSoft=2;
  else if(lb==="XPDR")S.pfdSoft=3;
  else if(lb==="BACK"){if(S.pfdSoft===4)S.xpdr.entry=null;
   S.pfdSoft=S.pfdSoft===4?3:[5,6,7,8].includes(S.pfdSoft)?2:0; if(S.pfdSoft===0)S.pfdPanel=null;}
  else if(lb==="OFF"&&S.pfdSoft===1){S.pfd.inset=false;S.pfdSoft=0;}
  else if(lb.startsWith("DCLTR")&&S.pfdSoft===1){S.declutterLevel=(S.declutterLevel+1)%4;} // 3 levels
  else if(lb==="TRAFFIC"&&S.pfdSoft===1) // cycles off -> TRFC-1 -> TRFC-2 -> off [guide]
   S.pfd.insetLayers.TRAFFIC=S.pfd.insetLayers.TRAFFIC===2?false:S.pfd.insetLayers.TRAFFIC?2:1;
  else if(["TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG"].includes(lb)&&S.pfdSoft===1)
   S.pfd.insetLayers[lb]=!S.pfd.insetLayers[lb];
  else if(lb==="CDI"){ cdiCycle(); // GPS->VOR1->VOR2 (LOC1/LOC2 annunciate on ILS freq)
   if(S.cdiSource!=="GPS")S.tuneNav=S.tune="NAV"+(navIdx(S.cdiSource)+1); } // tuning box follows [guide p63]
  else if(lb==="SUSP"){ suspPress(); } // resume sequencing into missed [guide]
  else if(lb==="OBS"){ if(cdiLabel()==="GPS"&&activeDest())S.obs=!S.obs; } // GPS + active leg only [guide]
    else if(lb==="IDENT"){S.xpdr.ident=18;S.xpdr.reply=2;S.xpdr.entry=null;S.pfdSoft=0;} // IDENT -> top [E next_page 0]
    else if(["STBY","ON","ALT","GND"].includes(lb))S.xpdr.mode=lb;
  else if(lb==="VFR"){S.xpdr.code=1200;S.xpdr.entry=null;S.pfdSoft=0;} // VFR -> top [E next_page 0]
  else if(lb==="CODE"){S.xpdr.entry="";S.pfdSoft=4;}
  else if(/^[0-7]$/.test(lb)&&S.pfdSoft===4){ S.xpdr.entry=(S.xpdr.entry||"")+lb;
   if(S.xpdr.entry.length===4){S.xpdr.code=parseInt(S.xpdr.entry,10);S.xpdr.entry=null;S.pfdSoft=0;} } // oracle auto-return top
  else if(lb==="BKSP")S.xpdr.entry=(S.xpdr.entry||"").slice(0,-1);
  else if(lb==="NRST"){S.pfd.nrstWindow=!S.pfd.nrstWindow;if(S.pfd.nrstWindow){S.pfd.fplWindow=false;S.pfd.procWindow=false;}} // PFD window, no MFD jump
  else if(lb==="TMR/REF"){S.pfdPanel=S.pfdPanel==="TMR"?null:"TMR";if(S.pfdPanel){S.pfd.fplWindow=false;S.pfd.procWindow=false;}} // stay on page [E 255]; FMS+ENT operate window [guide]
  else if(lb==="FD FRMT")S.pfdSoft=5;
  else if(lb==="SNGL CUE")S.pfd.fdFormat="SNGL";
  else if(lb==="X POINTR")S.pfd.fdFormat="XPOINTR";
  else if(lb==="WIND")S.pfdSoft=6;
  else if(lb.startsWith("OPTN"))S.pfd.windMode=+lb.slice(5);
  else if(lb==="OFF"&&S.pfdSoft===6)S.pfd.windMode=0; // OFF stays on WIND page [E 255]
  else if(lb==="ALT UNIT")S.pfdSoft=7;
  else if(lb==="METERS"){S.pfd.meters=!(S.pfd.meters??S.pfd.altUnit==="METERS"); // metric altimeter toggle, independent of baro unit [guide]
   S.pfd.altUnit=S.pfd.meters?"METERS":(S.pfd.baroUnit||"IN");}
  else if(lb==="IN"||lb==="HPA"){S.pfd.baroUnit=lb;if(!S.pfd.meters)S.pfd.altUnit=lb;}
  else if(lb==="HSI FRMT")S.pfdSoft=8;
  else if(lb==="360 HSI")S.pfd.hsiFormat="360";
  else if(lb==="ARC HSI")S.pfd.hsiFormat="ARC";
  else if(lb==="BRG1"||lb==="BRG2"){const j=lb==="BRG1"?0:1, // NAV -> GPS -> ADF -> OFF [guide]
   o=[j?"NAV2":"NAV1","GPS","ADF","OFF"];
   S.brgSrc[j]=o[(o.indexOf(S.brgSrc[j])+1)%o.length];}
    else if(lb==="DFLTS"){S.pfd.fdFormat="SNGL";S.pfd.windMode=0;S.pfd.inset=false; // DFLTS: wind+inset+metric OFF [guide]
   S.pfd.hsiFormat="360";S.pfd.meters=false;S.pfd.baroUnit="IN";S.pfd.altUnit="IN";}
  else if(lb==="STD BARO")setBaro(29.92);
 } else { const labels=mfdSoftLabels(); const lb=labels[i]; if(!lb)return;
  const page=S.mfd.page,m=mfdSoftInit();
  // --- level navigation (BACK returns one level [guide]) ---
  if(lb==="ENGINE"||lb==="LEAN"||lb==="SYSTEM"){m.eis=lb;S.mfdSoft=2;}
  else if(lb==="MAP"){ if(m.eis){m.eis=null;S.mfdSoft=0;} else S.mfdSoft=1; }
  else if(lb==="BACK"){
   if(S.mfdSoft===3)S.mfdSoft=2; // GAL REM -> SYSTEM level
   else if(m.eis){m.eis=null;S.mfdSoft=0;}
   else if(S.mfdSoft===21)S.mfdSoft=20; // chart options -> selection
   else if(S.mfdSoft===10)S.mfdSoft=5; // DIR CH -> CHNL
   else if(S.mfdSoft===14||S.mfdSoft===15)S.mfdSoft=13; // SFC/WIND -> MORE WX
   else S.mfdSoft=0; }
  else if(lb==="CHKLIST"){setMfdPage("CHKLIST");S.mfd.cursorOn=true;}
  else if(lb==="DCLTR")S.declutterLevel=(S.declutterLevel+1)%4;
  else if(lb==="SHW CHRT")chartOpen(chartContextApt());
  else if(lb==="GO BACK"){
   if(m.chart){m.chart=false;S.mfdSoft=0;}
   else setMfdPage(m.prevPage&&m.prevPage!==page?m.prevPage:"NAVMAP"); }
  // --- MAP layer submenu ---
  else if(S.mfdSoft===1&&(lb==="AIRWAYS"||lb.startsWith("AIRWY"))){
   m.airwy=(m.airwy+1)%4; m.layers.AIRWAYS=m.airwy>0; }
  else if(S.mfdSoft===1&&["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","RADAR"].includes(lb))
   m.layers[lb]=!m.layers[lb];
  // --- EIS level ---
  else if(lb==="CYL SLCT"){if(!S.engine.assist)S.engine.cyl=(S.engine.cyl+1)%(S.aircraft==="172S"?4:6);}
  else if(lb==="ASSIST"){S.engine.assist=!S.engine.assist;if(S.engine.assist)S.engine.leanPeak=S.engine.egt;}
  else if(lb==="RST FUEL"){S.engine.fuelUsed=0;S.engine.galRem=0;} // resets GAL USED+REM [guide]
  else if(lb==="GAL REM")S.mfdSoft=3;
  else if(/^[+-]?\d+ GAL$/.test(lb)){ const full=S.aircraft==="172S"?53:87,v=parseInt(lb,10);
   S.engine.galRem=clamp(lb[0]==="+"||lb[0]==="-"?(S.engine.galRem??0)+v:v,0,full); }
  // --- FPL ---
  else if(lb==="VIEW"&&page==="FPL")S.mfdSoft=4;
  else if(lb==="WIDE"||lb==="NARROW")m.fplView=lb;
  else if(lb==="LEG-LEG"||lb==="CUM")m.fplCols=lb;
  else if(lb==="VNV PROF"){ if(S.vnv.edit)vnvCycleField(1);
   else {S.vnv.edit=true;S.vnv.active=true;m.cursorOn=true;if(!S.vnv.wpt)S.vnv.wpt=activeDest()?.id;} }
  else if(lb==="CNCL VNV")vnvCancel();
  else if(lb==="ATK OFST")m.atkEdit=!m.atkEdit;
  else if(lb==="ACT LEG")activateLeg(Math.min(S.fplCursor,S.fpl.length-2));
  else if(lb==="LD WPT"){const id=S.fpl[S.fplCursor];const w=wpt(id);
   if(w){setMfdPage({APT:"WPTAPT",FIX:"WPTINT",NDB:"WPTNDB",VOR:"WPTVOR",USER:"WPTUSR"}[w.kind]||"WPTAPT");m.info=id;}}
  // --- FPL catalog ---
  else if(lb==="NEW"&&page==="FPLCAT"){m.catalog.push({name:"NEW PLAN",legs:[...S.fpl]});}
  else if(lb==="ACTIVE"){const c=m.catalog[m.catCursor];if(c){S.fpl=[...c.legs];setMfdPage("FPL");}}
  else if(lb==="INVERT"){const c=m.catalog[m.catCursor];if(c)c.legs.reverse();}
  else if(lb==="EDIT"){const c=m.catalog[m.catCursor];if(c){S.fpl=[...c.legs];setMfdPage("FPL");m.cursorOn=true;}}
  else if(lb==="COPY"){const c=m.catalog[m.catCursor];if(c)m.catalog.push({name:c.name+" COPY",legs:[...c.legs]});}
  else if(lb==="DELETE"&&page==="FPLCAT"){m.catalog.splice(m.catCursor,1);m.catCursor=0;}
  // --- WPT/NRST ---
  else if(lb==="APT"||lb==="RNWY"||lb==="FREQ"||(lb==="APR"&&!m.chart)){m.wptTab=lb;}
  else if(lb==="LD APR"){setMfdPage("PROC");procOpen();m.cursorOn=true;}
  else if(lb==="NEW"&&page==="WPTUSR"){ let n=1; while(wpt("USR"+n))n++;
   WPTS.push({id:"USR"+n,name:"USER WAYPOINT "+n,kind:"USER",lat:S.lat,lon:S.lon}); }
  else if(lb==="DELETE"&&page==="WPTUSR"){const rows=wptRows(page);
   const t=rows[S.wptCursor%Math.max(rows.length,1)];
   if(t&&t.kind==="USER"){const j=WPTS.indexOf(t);if(j>=0)WPTS.splice(j,1);} }
  else if(lb==="RENAME"&&page==="WPTUSR"){const rows=wptRows(page);
   const t=rows[S.wptCursor%Math.max(rows.length,1)];
   if(t&&!t.name.endsWith("(RENAMED)"))t.name+=" (RENAMED)"; } // synthetic rename mark
  // --- chart levels ---
  else if(lb==="CHRT OPT")S.mfdSoft=21;
  else if(m.chart&&["CHRT","INFO","DP","STAR","APR","WX","NOTAM"].includes(lb)){
   m.chartTab=lb;m.chartIdx=0;m.chartZoom=1;m.chartPanX=0;m.chartPanY=0;
   const l=chartList();m.chartPdf=l.length?l[0].pdf:null;}
  else if(m.chart&&["ALL","HEADER","PLAN","PROFILE","MINIMUMS"].includes(lb))m.chartOpt=lb;
  else if(m.chart&&["FIT WDTH","FULL SCN"].includes(lb))m.chartFit=lb;
  // --- TRAFFIC page ---
  else if(lb==="TIS")m.trafficTis=!m.trafficTis;
  else if(lb==="MUTE"&&page==="TRAFFIC")m.trafficMute=!m.trafficMute;
  else if(["STANDBY","OPERATE","TEST"].includes(lb))m.trafficMode=lb;
  else if(lb==="ALT MODE")S.mfdSoft=16;
  else if(["BELOW","NORMAL","ABOVE","UNREST"].includes(lb)){m.trafficAlt=lb;S.mfdSoft=0;}
  else if(lb==="EXIT"&&page==="CHKLIST")setMfdPage("NAVMAP"); // oracle EXIT->MAP
  else if(page==="WPTAPT"&&["CHRT","INFO","DP","STAR","APR","WX"].includes(lb)){
   m.chartTab=lb;m.wptTab=lb; if(lb==="CHRT")chartOpen(chartContextApt());}
  // --- STRMSCP page ---
  else if(lb==="MODE")S.mfdSoft=11;
  else if(lb==="VIEW"&&page==="STRMSCP")S.mfdSoft=12;
  else if(lb==="CELL"||lb==="STRIKE"){m.strmMode=lb;m.strmCleared=false;}
  else if(lb==="360"||lb==="ARC")m.strmView=lb;
  else if(lb==="CLEAR")m.strmCleared=true; // clears strikes, mode kept [guide]
  // --- WX page ---
  else if(lb==="MORE WX"){S.mfdSoft=13;m.wxMode=lb;}
  else if(page==="WX"&&lb.startsWith("SFC "))S.mfdSoft=14;
  else if(page==="WX"&&lb.startsWith("WIND "))S.mfdSoft=15;
  else if(page==="WX"&&S.mfdSoft===14&&["OFF","CURRENT","12 HR","24 HR","36 HR","48 HR"].includes(lb)){
   m.wxSfc=lb;if(lb!=="OFF")m.wxProd.SFC=true;else delete m.wxProd.SFC;}
  else if(page==="WX"&&S.mfdSoft===15&&(lb==="PREV"||lb==="NEXT"))
   m.wxWindPage=(m.wxWindPage+(lb==="NEXT"?1:2))%3;
  else if(page==="WX"&&S.mfdSoft===15&&lb!=="LEGEND"){m.wxWind=lb;
   if(lb!=="OFF")m.wxProd.WIND=true;else delete m.wxProd.WIND;}
  else if(page==="WX"&&["NEXRAD","ECHO TOP","CLD TOP","LTNG","CELL MOV","SIG/AIR",
    "METAR","LEGEND","FRZ LVL","COUNTY","CYCLONE"].includes(lb)){
   m.wxProd[lb]=!m.wxProd[lb]; m.wxMode=lb;
   // mutual exclusivity [guide]: NEXRAD vs ECHO TOP vs CLD TOP
   if(m.wxProd[lb]&&["NEXRAD","ECHO TOP","CLD TOP"].includes(lb))
    for(const k of["NEXRAD","ECHO TOP","CLD TOP"])if(k!==lb)m.wxProd[k]=false; }
  // --- XM page ---
  else if(lb==="RADIO"||lb==="INFO"||lb==="LOCK")m.xm.mode=lb;
  else if(lb==="CHNL")S.mfdSoft=5;
  else if(lb==="CATGRY")S.mfdSoft=6;
  else if(lb==="VOL")S.mfdSoft=7;
  else if(lb==="PRESETS"){S.mfdSoft=8;m.xmPresetPage=0;}
  else if(lb==="CH -"||lb==="CH +")m.xm.ch=clamp(m.xm.ch+(lb==="CH +"?1:-1),1,200);
  else if(lb==="DIR CH"){S.mfdSoft=10;m.xmDir="";}
  else if(S.mfdSoft===10&&/^[0-9]$/.test(lb)){if(m.xmDir.length<3)m.xmDir+=lb;}
  else if(lb==="CAT -"||lb==="CAT +"){const cats=["ALL","MUSIC","NEWS","SPORTS","TALK","PRESETS"];
   let j=cats.indexOf(m.xm.cat); if(j<0)j=1;
   m.xm.cat=cats[(j+(lb==="CAT +"?1:cats.length-1))%cats.length]; }
  else if(lb==="MUTE"&&page==="XM")m.xmMute=!m.xmMute;
  else if(lb==="VOL -"||lb==="VOL +")m.xm.vol=clamp(m.xm.vol+(lb==="VOL +"?(m.xmMute?0:1):-1),0,10);
  else if(lb==="MORE"&&S.mfdSoft===8)m.xmPresetPage=(m.xmPresetPage+1)%3;
  else if(/^PS\d+$/.test(lb)){m.xmPresetSel=+lb.slice(2);
   if(m.xmPresets[m.xmPresetSel]!=null)m.xm.ch=m.xmPresets[m.xmPresetSel]; }
  else if(lb==="SET"&&S.mfdSoft===8){if(m.xmPresetSel!=null)m.xmPresets[m.xmPresetSel]=m.xm.ch;}
  // --- checklist page ---
  else if(lb==="DONE"){chkToggle(m.chkCat,m.chkItem); // check + advance [guide]
   const items=CHECKLIST[m.chkCat][1];
   if(m.chkItem<items.length-1)m.chkItem++;
   else if(m.chkCat<CHECKLIST.length-1){m.chkCat++;m.chkItem=0;} }
  else if(lb==="UNDO")chkToggle(m.chkCat,m.chkItem);
  else if(lb==="EXIT"){m.chkEmerg=false;
   setMfdPage(m.prevPage&&m.prevPage!=="CHKLIST"?m.prevPage:"NAVMAP"); }
  else if(lb==="EMERGCY"){m.chkEmerg=true;m.chkCat=CHECKLIST.length-1;m.chkItem=0;m.cursorOn=true;}
 }
}
