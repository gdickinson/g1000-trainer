"use strict";
// PFD renderer — ported from approved prototype (g1000-prototype.html) drawing
// code/geometry, Dec 20 2026 fidelity gate. Embedded extracted textures in the
// prototype are REDRAWN here as original canvas paths at equivalent metrics
// (spec/textures-catalogue, layout-audit, geometry, palette, tape-config,
// hsi-scoreboard); no Garmin bitmaps/glyphs ship. Field coords below are
// field-relative (1024x686 at y56) exactly as in the prototype; drawPFD
// translates +56. Club aircraft wins where trainer/club differ (DECISIONS.md):
// heading-tag white outline, lower-left inset map.
const C={skyHi:"#004CFF",skyLo:"#4C66E5",gnd:"#54360A",w:"#FFFFFF",blk:"#000000",
 mag:"#FF00FF",cyn:"#00FFFF",grn:"#00FF00",yel:"#FFFF00",red:"#FF0000",panel:"#202020",
 wing:"#FCFC03",tapeBg:"rgba(64,64,64,0.431)",boxBg:"rgba(0,0,0,0.8)"};
// txt: y = centre of cap ink, size = prototype pix height (cap ~0.9*size).
// Bitmap glyph renderer (font.js, own-drawn atlas, extracted metrics).
function txt(c,s,x,y,size,col,align,bold){ glyphText(c,s,x,y,size,col,align,bold); }
function txtW(c,s,size){ return glyphTextWidth(s,size); }
function rect(c,x,y,w,h,fill,stroke){if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
function LN(c,x1,y1,x2,y2,col,w){c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function poly(c,pts,fill,stroke,lw){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
 c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||1.5;c.stroke();}}
function fadeStrip(c,x1,x2,y,half){ // gradient tick: alpha 0->1->0, no solid core
 half=half||2.62; // pitch +-2.62px [E]; tape/VSI ticks 4px strip = +-2 [E]
 const g=c.createLinearGradient(0,y-half,0,y+half);
 g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.5,"#FFFFFF");g.addColorStop(1,"rgba(255,255,255,0)");
 c.fillStyle=g;c.fillRect(x1,y-half,x2-x1,half*2);}
const _pitchLineCache={};
function pitchLine(c,x1,x2,y){ // pitch line: vertical fade +-2.62 + end fade 2.6px [E]
 const w=Math.max(1,Math.ceil(x2-x1));let cv=_pitchLineCache[w];
 if(!cv){cv=document.createElement("canvas");cv.width=w;cv.height=6;
  const g2=cv.getContext("2d"),gr=g2.createLinearGradient(0,0.38,0,5.62);
  gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.5,"#FFFFFF");
  gr.addColorStop(1,"rgba(255,255,255,0)");g2.fillStyle=gr;g2.fillRect(0,0,w,6);
  g2.globalCompositeOperation="destination-out";
  for(const[ex,dir]of[[0,1],[w,-1]]){const eg=g2.createLinearGradient(ex,0,ex+dir*2.6,0);
   eg.addColorStop(0,"rgba(0,0,0,1)");eg.addColorStop(1,"rgba(0,0,0,0)");
   g2.fillStyle=eg;g2.fillRect(Math.min(ex,ex+dir*2.6),0,2.6,6);}
  _pitchLineCache[w]=cv;}
 c.drawImage(cv,x1,y-3);}
//==TOPBAR==
function drawTopBar(c,unit,title){
 // Radio geometry extracted: NAV standby left (boxed, right-anchor x116),
 // active right (x217); COM active left (x853), standby right (boxed, x977);
 // labels pix14 centres y18/42, freq pix20 centres y15/39.
 rect(c,0,0,1024,56,C.panel);
 const f=(v,d)=>v.toFixed(d);
 // Standby white (boxed), swap glyph pix14, active white / green when the
 // CDI's NAV receiver (audit topbar #11); ident cap12 at x220 in active
 // colour when the active freq matches a known VOR (#12, handler x [U]).
 // NAV and COM each keep their own tuning-focus box (prototype shows both).
 const navSel=S.navSel||(S.cdiSource==="GPS"?0:navIdx(S.cdiSource)+1), // CDI source, none on GPS [guide p113]
       tuneNav=S.tuneNav||(S.tune.startsWith("NAV")?S.tune:"NAV1"),
       tuneCom=S.tuneCom||(S.tune.startsWith("COM")?S.tune:"COM1");
 for(let i=0;i<2;i++){const y=i?39:15,ly=i?42:18,acol=navSel===i+1?C.grn:C.w;
  txt(c,"NAV"+(i+1),5,ly,14,C.w);txt(c,f(S.nav[i].s,2),116,y,20,C.w,"r");
  txt(c,"↔",132,i?42:14,14,C.cyn,"c");txt(c,f(S.nav[i].a,2),217,y,20,acol,"r");
  const idn=WPTS.find(w=>w.kind==="VOR"&&Math.abs(w.freq-S.nav[i].a)<0.005);
  if(idn)txt(c,idn.id,220,ly,14,acol);}
 rect(c,42,tuneNav==="NAV1"?4:28,76,24,null,C.cyn);
 for(let i=0;i<2;i++){const y=i?39:15,ly=i?42:18;
  txt(c,f(S.com[i].a,3),853,y,20,C.w,"r");txt(c,"↔",868,i?42:14,14,C.cyn,"c");
  txt(c,f(S.com[i].s,3),977,y,20,C.w,"r");txt(c,"COM"+(i+1),1019,ly,14,C.w,"r");}
 rect(c,889,tuneCom==="COM1"?4:28,90,24,null,C.cyn);
 const d=activeDest(),dis=d?distNm({lat:S.lat,lon:S.lon},d):0,brg=d?brgTo({lat:S.lat,lon:S.lon},d):0;
 if(unit==="MFD"){
  // MFD data bar: labels x268+123i [E], values magenta, title centred.
  // Value anchor x310+123i (extracted x299 left a 3-char label like DTK
  // touching its value at our glyph advances; +11 clears the label ink
  // and still leaves >35px before the next field).
  [S.setup.db1,S.setup.db2,S.setup.db3,S.setup.db4].forEach((k,i)=>{
   txt(c,k,268+123*i,17,14,C.w);txt(c,dataBarValue(k).replace(/KT|NM|°/g,""),310+123*i,14,20,C.mag);});
  txt(c,title||"NAVIGATION MAP",512,40.5,17,C.cyn,"c");
 }else{
  // STS nav row: ETE pair, DTO centred x403, DIS/BRG white label+magenta value
  LN(c,542.5,0,542.5,27,C.w,1);
  const eteMin=S.gs>5&&d?Math.round(dis/S.gs*60):0;
  txt(c,"ETE",271,17,14,C.w);txt(c,Math.floor(eteMin/60)+":"+String(eteMin%60).padStart(2,"0"),305,14,20,C.mag);
  if(d){ // DTO glyph (175): magenta D with arrow through it L->R,
   // shaft entering left of stem, head protruding right of bowl
   const id=d.id,w=txtW(c,id,20)+24,x0=403-w/2;
   c.save();c.strokeStyle=C.mag;c.lineWidth=2;c.beginPath();
   c.moveTo(x0+4,5);c.lineTo(x0+9,5);c.quadraticCurveTo(x0+17,14,x0+9,23);
   c.lineTo(x0+4,23);c.closePath();c.stroke();c.restore();
   LN(c,x0,14,x0+18,14,C.mag,2);
   poly(c,[[x0+15,9.5],[x0+21,14],[x0+15,18.5]],C.mag);
   txt(c,id,x0+24,14,20,C.mag);
   txt(c,"DIS",552,17,14,C.w);txt(c,U.dis(dis).replace(/NM|KM/,""),586,14,20,C.mag);txt(c,S.setup.disSpd==="KM/KPH"?"KM":"NM",633,17,14,C.mag);
   txt(c,"BRG",662,17,14,C.w);txt(c,dispAngle(brg)+"°",696,14,20,C.mag);}
  if(S.hold&&d&&d.id===S.hold.fix)
   txt(c,"HOLD "+holdEntry(S.hold,S.hdg),403,41,14,C.mag,"c");
  // Scoreboard: separators x389.5/480.5; roll armed x270 white, coupled
  // centred x358 green, AP x395, YD x451, pitch coupled centred x511,
  // pitch ref right x626 + small unit, armed x640/x703 white. Centre y41.
  LN(c,389.5,27,389.5,56,C.w,1);LN(c,480.5,27,480.5,56,C.w,1);
  const a=S.afcs;
  if(a.rollArmed)txt(c,a.rollArmed,270,41,20,C.w);
  // Lost mode: black on yellow in its field, flashing [guide Fig 7-4]
  const lost=(m,x)=>{if(Math.floor(S.time*2)%2)return;const w=txtW(c,m,20)+6;rect(c,x-w/2,31,w,21,C.yel);txt(c,m,x,41,20,C.blk,"c");};
  if(a.rollLost)lost(a.rollLost,358);else if(a.rollCoupled)txt(c,a.rollCoupled,358,41,20,C.grn,"c");
  if(a.ap)txt(c,"AP",395,41,20,C.grn);else if(a.apDiscUntil&&S.time<a.apDiscUntil&&Math.floor(S.time*2)%2===0)txt(c,"AP",395,41,20,C.yel);else if(a.fd)txt(c,"FD",395,41,20,C.grn); // AP disconnect yellow flash [oracle]
  if(a.yd)txt(c,"YD",451,41,20,C.grn);
  if(a.pitchLost)lost(a.pitchLost,511);else if(a.pitchCoupled)txt(c,a.pitchCoupled,511,41,20,C.grn,"c");
  let ref=null,unit2="";
  if(a.pitchCoupled==="VS"){ref=(a.vsRef>0?"+":"")+a.vsRef;unit2="FPM";}
  else if(a.pitchCoupled==="FLC"){ref=S.iasBug;unit2="KT";} // FLC ref = IAS bug
  else if(a.pitchCoupled==="ALT"){ref=a.altRef;unit2="FT";} // ALT/VS/FLC only [guide p444]
  if(ref!=null){txt(c,ref,604,41,20,C.grn,"r");txt(c,unit2,608,44,14,C.grn);}
  if(a.pitchArmed)txt(c,a.pitchArmed,640,41,20,C.w);
  if(a.pitchArmed2)txt(c,a.pitchArmed2,703,41,20,C.w);
 }
 LN(c,263.5,0,263.5,56,C.w,1);LN(c,760.5,0,760.5,56,C.w,1);
 LN(c,264,28.5,760,28.5,C.w,1);LN(c,0,55.5,1024,55.5,C.w,1);
}
//==ATTITUDE==
function drawAttitude(c){
 const cx=460,hor=228;
 c.save();c.beginPath();c.rect(0,0,1024,686);c.clip();
 // Sky/ground + ladder rotate with roll; pitch offset 389.24*tan(pitch).
 c.save();c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 // Sky [E]: flat #004CFF above hor-157, gradient to #4C66E5 at hor-2.5,
 // white peak at horizon, #54360A at hor+2.5, flat below.
 const g=c.createLinearGradient(0,-157,0,2.5);
 g.addColorStop(0,"#004CFF");g.addColorStop(154.5/159.5,"#4C66E5");
 g.addColorStop(157/159.5,"#FFFFFF");g.addColorStop(1,C.gnd);
 c.fillStyle="#004CFF";c.fillRect(-900,-900,1800,743);
 c.fillStyle=g;c.fillRect(-900,-157,1800,159.5);
 rect(c,-900,2.5,1800,900,C.gnd);
 c.restore();
 // Pitch ladder [E]: y=-389.24*tan(d), half=52.3*factor/cos(d), gradient
 // strips, labels at x+-68/cos(d); scissor clip 260x260 at (330,78) FIELD
 // coords (screen-fixed, does not pitch/roll with the ladder).
 c.save();c.beginPath();c.rect(330,78,260,260);c.clip();
 c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 // Full ladder table: labelled 10s to +-80, 5s, 2.5 offsets (extreme-pitch
 // chevrons id23 sign [U] — not drawn, as prototype).
 for(let d=-80;d<=80;d+=2.5){if(!d)continue;
  const rad=d*Math.PI/180,y=-389.24*Math.tan(rad);
  if(y<-320||y>320)continue;
  const factor=(Math.abs(d)%10===0)?1:(Math.abs(d)%5===0)?0.5:0.25;
  const half=52.3*factor/Math.cos(rad);
  pitchLine(c,-half,half,y);
  if(Math.abs(d)%10===0&&Math.abs(d)<=80){const off=68/Math.cos(rad),w=20.9/Math.cos(rad);
   const V={10:1.0,20:.8867,30:.7734,40:.6602,50:.5469,60:.4336,70:.3203,80:.2070};
   const sy=(1-V[Math.abs(d)])*256;
   for(const sg of[-1,1])texQuad(c,IM.hrznLabels,sg*off-w/2,y-13.1,w,26.2,{sx:0,sy:sy,sw:32,sh:29});}}
 c.restore();
 // Horizon line: full-width gradient band +-5.23, alpha 0->1->0, unclipped.
 c.save();c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 const hg=c.createLinearGradient(0,-5.23,0,5.23);
 hg.addColorStop(0,"rgba(255,255,255,0)");hg.addColorStop(.5,"#FFFFFF");hg.addColorStop(1,"rgba(255,255,255,0)");
 c.fillStyle=hg;c.fillRect(-900,-5.23,1800,10.46);
 c.restore();
 // Roll indicator: arc r188.4 gradient strip r185.3-191.5, ticks +-10/20/45
 // len13.5, +-30/60 len26.9 outward, no 0 tick, gradient +-3.14 tangential.
 // Arc/ticks/outer caret rotate with roll; pointer/slip fixed.
 c.save();c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 const rg=c.createRadialGradient?c.createRadialGradient(0,0,185.3,0,0,191.5):null;
 if(rg&&rg.addColorStop){rg.addColorStop(0,"rgba(255,255,255,0)");
  rg.addColorStop(.5,"#FFFFFF");rg.addColorStop(1,"rgba(255,255,255,0)");
  c.strokeStyle=rg;}else c.strokeStyle=C.w;
 c.lineWidth=6.2;c.beginPath();
 c.arc(0,0,188.4,Math.PI*(-150/180),Math.PI*(-30/180));c.stroke();
 for(const[a,L]of[[-60,26.9],[-45,13.5],[-30,26.9],[-20,13.5],[-10,13.5],[10,13.5],[20,13.5],[30,26.9],[45,13.5],[60,26.9]]){
  const t=(a-90)*Math.PI/180,ux=Math.cos(t),uy=Math.sin(t),px=-uy,py=ux;
  const mx=ux*(188.4+L/2),my=uy*(188.4+L/2);
  const gr=c.createLinearGradient(mx-px*3.14,my-py*3.14,mx+px*3.14,my+py*3.14);
  gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.5,"#FFFFFF");
  gr.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=gr;c.beginPath();
  c.moveTo(ux*188.4-px*3.14,uy*188.4-py*3.14);
  c.lineTo(ux*(188.4+L)-px*3.14,uy*(188.4+L)-py*3.14);
  c.lineTo(ux*(188.4+L)+px*3.14,uy*(188.4+L)+py*3.14);
  c.lineTo(ux*188.4+px*3.14,uy*188.4+py*3.14);c.closePath();c.fill();}
 // Outer caret (id6 triangle redrawn): 22.4 quad centre hor-199.6, apex down
 texQuad(c,IM.triangle,-11.2,-210.8,22.4,22.4,{flipY:true});
 c.restore();
 // Inner pointer fixed: centre hor-177.2 apex up; slip bar 33.2x7.6 hor-159.9
 texQuad(c,IM.triangle,cx-11.2,hor-188.4,22.4,22.4);
 texQuad(c,IM.slipBar,cx-16.6+clamp(S.slip,-1,1)*40,hor-163.7,33.2,7.6);
 // Outboard/FD/fixed raster textures: a texture may say where it goes
 // (quad), else the prototype quads
 const at=(im,def)=>(im&&im.quad)||def,sq=at(IM.side,[-200.9,-6.15,80.4,12.3]),
  fq=at(IM.fd,[-100.44,0,200.88,43.95]),wq=at(IM.center,[-100.44,0,200.88,43.95]);
 if(IM.side&&IM.side.naturalWidth){c.save();c.imageSmoothingEnabled=true;
  c.drawImage(IM.side,cx+sq[0],hor+sq[1],sq[2],sq[3]);
  c.save();c.translate(cx-sq[0],0);c.scale(-1,1);c.drawImage(IM.side,0,hor+sq[1],sq[2],sq[3]);c.restore();
  const fd=fdCommands();
  // Single-cue motion [E fd_geometry s3.2]: pitch error (clamp +-15) moves
  // cue UP 389.24*tan(Perr), roll error (clamp +-20) rotates cue about the
  // apex midpoint (460,228). No horizontal translation.
  if(S.afcs.fd){const perr=clamp(fd.pitchCmd-S.pitch,-15,15),
    rerr=clamp(fd.rollCmd-S.roll,-20,20),
    fdy=-389.24*Math.tan(perr*Math.PI/180);
   if(S.pfd.fdFormat==="XPOINTR"){ // cross-pointer: vertical+horizontal bars [guide]
    c.save();c.translate(cx,hor);LN(c,rerr*4,-70,rerr*4,70,C.mag,4);LN(c,-90,fdy,90,fdy,C.mag,4);c.restore();}
   else{c.save();c.translate(cx,hor+fdy);c.rotate(rerr*Math.PI/180);
    c.drawImage(IM.fd,...fq);c.restore();}}
  c.drawImage(IM.center,cx+wq[0],hor+wq[1],wq[2],wq[3]);c.restore();}
 c.restore();
}

// Rolling digits in the two readout windows [guide Fig 2-1, 2-3, 2-11]. Each
// column is a list of [text, lines above the middle].
function drumOffset(v){return v-Math.floor(v);}
// Altimeter: the last two digits roll together, 20 ft to a line. Hundreds
// roll only with the last 20 ft, thousands with them. Below zero the
// numbers grow downwards.
function altDrum(alt){
 const ft=Math.abs(alt),up=alt<0?-1:1,line=Math.floor(ft/20),part=drumOffset(ft/20);
 const h=Math.floor(ft/100),k=Math.floor(ft/1000),roll=clamp((ft%100-80)/20,0,1);
 const col=(now,next,rolls)=>(rolls&&roll>0?[[now,-roll*up],[next,(1-roll)*up]]:[[now,0]]).filter(d=>d[0]);
 return{thousands:col(k?String(k):"",String(k+1),h%10===9),hundreds:col(h?String(h%10):"",String((h+1)%10),true),
  feet:[-1,0,1,2].map(i=>[String((((line+i)*20)%100+100)%100).padStart(2,"0"),(i-part)*up]).filter(d=>line||d[1]*up>-1)};}
// Airspeed: the knots roll, tens and hundreds with the last of them.
function iasDrum(ias){
 const v=Math.max(0,ias),n=Math.floor(v),part=v-n;
 const col=one=>{const[now,next]=[n,n+1].map(q=>q>=one?String(Math.floor(q/one)%10):"");
  return(part>0&&now!==next?[[now,-part],[next,1-part]]:[[now,0]]).filter(d=>d[0]);};
 return{hundreds:col(100),tens:col(10),ones:[-1,0,1,2].map(i=>[String((n+i+10)%10),i-part])};}
function rollDigits(c,digits,size,right,y,lineH,x,top,w,h){
 c.save();c.beginPath();c.rect(x,top,w,h);c.clip();
 for(const[t,at]of digits)txt(c,t,right,y-at*lineH,size,C.w,"r");c.restore();}
//==TAPES==
function bugTex(c,cx,cy,w,h,deg){ // id5 desired_bug raster, cyan tint, rotated
 const im=tinted("desiredBug","#00FFFF");
 c.save();c.translate(cx,cy);c.rotate(deg*Math.PI/180);
 c.imageSmoothingEnabled=true;c.drawImage(im,-w/2,-h/2,w,h);c.restore();}
let _prevIas=null,_prevT=0,_iasAccel=0; // ASI trend accel estimate (kt/s)
function drawTapes(c){
 const cyT=228.5;
 // ASI x153-240 y57-400 span60kt/343px; bands x229 w9 (thresholds are
 // spec placeholders [U] 50/60/75/85/129/163, kept from prototype).
 (function(){const yv=v=>cyT-(v-S.ias)*5.7167;
  rect(c,153,57,87,343,C.tapeBg,C.w);
  c.save();c.beginPath();c.rect(155,59,90,338);c.clip();
  const band=(lo,hi,x,w,col)=>{const y1=yv(hi),y2=yv(lo);rect(c,x,y1,w,y2-y1,col);};
  // barber-pole above 163 redrawn: red/white diagonal tiles x229 w9
  if(yv(163)>57){c.save();c.beginPath();c.rect(229,57,9,yv(163)-57);c.clip();
   rect(c,229,57,9,yv(163)-57,C.w);c.fillStyle=C.red;
   for(let y=57-18;y<yv(163);y+=18){c.beginPath();c.moveTo(229,y+9);
    c.lineTo(238,y);c.lineTo(238,y+9);c.lineTo(229,y+18);c.closePath();c.fill();}
   c.restore();}
  band(129,163,229,9,C.yel);band(85,129,229,9,"#008000");band(60,85,229,9,C.w);
  band(75,85,233.5,4.5,"#008000");band(50,60,229,9,C.yel);band(0,50,229,9,C.red);
  for(let v=Math.ceil((S.ias-32)/5)*5;v<=S.ias+32;v+=5){const y=yv(v);if(y<52||y>405)continue;
   if(v%10===0){fadeStrip(c,221,238,y,2);txt(c,v,213,y,20,"rgba(229,229,229,0.898)","r");}
   else fadeStrip(c,229,238,y,2);}
  c.restore();
  // Speed trend [E audit tapes #32]: magenta x240-245 outside right border,
  // white outline, centre -> y(ias+6*accel), gated ias>20.
  {const now=(typeof performance!=="undefined"?performance.now():0)/1000;
   if(_prevIas!=null&&now-_prevT>0.1&&now-_prevT<2){
    const inst=(S.ias-_prevIas)/(now-_prevT);
    _iasAccel+=(inst-_iasAccel)*Math.min(1,(now-_prevT)*2);
    _prevIas=S.ias;_prevT=now;}
   else if(_prevIas==null){_prevIas=S.ias;_prevT=now;}
   if(S.ias>20&&Math.abs(_iasAccel)>0.15){
    const ty=clamp(yv(S.ias+6*_iasAccel),59,398);
    rect(c,240,Math.min(cyT,ty),5,Math.abs(ty-cyT),C.mag,C.w);}}
  // Readout window: x158-227 y208-249, taller (y195-262) over the ones,
  // tip (237,228.5) [guide Fig 2-1, 2-3].
  poly(c,[[158,208],[205,208],[205,195],[227,195],[227,cyT-7],[237,cyT],[227,cyT+7],[227,262],[205,262],[205,249],[158,249]],C.blk);
  {const d=iasDrum(S.ias);
   rollDigits(c,d.hundreds,25,189,cyT,30,159,209,30,39);
   rollDigits(c,d.tens,25,206,cyT,30,189,209,16,39);
   rollDigits(c,d.ones,25,223,cyT,30,205,199,22,58);}
  bugTex(c,232.5,clamp(yv(S.iasBug),59,395),23,15,90);
  [["R",S.refs.vr,"vr"],["X",S.refs.vx,"vx"],["Y",S.refs.vy,"vy"],["G",S.refs.vglide,"vglide"]]
   .filter(([l,v,k])=>!S.refs.on||S.refs.on[k]).forEach(([l,v])=>{ // flags ON only [guide]
   const y=clamp(yv(v),59,395); // tag pointing at the tape [guide Fig 2-3]
   poly(c,[[243,y],[249,y-8.5],[265,y-8.5],[265,y+8.5],[249,y+8.5]],C.blk);txt(c,l,256.5,y,14,C.cyn,"c");});
  // Selected-speed box (153,30) 87x27 + cyan tag fans + value
  rect(c,153,30,87,27,C.boxBg,C.w);
  poly(c,[[167,36.5],[167,46.5],[160,39.5],[160,36.5]],C.cyn);
  poly(c,[[167,50.5],[167,40.5],[160,47.5],[160,50.5]],C.cyn);
  txt(c,S.iasBug+"KT",202.5,43.5,17,C.cyn,"c");
  rect(c,153,400,87,27,C.boxBg,C.w);
  txt(c,"TAS",155,413.5,14,C.w);txt(c,Math.round(S.tas)+"KT",238,413.5,17,C.w,"r"); // label cap12=pix14, value cap15=pix17
 })();
 // ALT x703-809 span600ft/343px + VSI hexagon + GS scale
 (function(){const yv=v=>cyT-(v-S.alt)*0.57167;
  rect(c,703,57,106,343,C.tapeBg,C.w);
  c.save();c.beginPath();c.rect(704,59,102,338);c.clip();
  for(let v=Math.ceil((S.alt-320)/20)*20;v<=S.alt+320;v+=20){ // minor ticks every 20 ft [guide p. 53]
   const y=yv(v);if(y<52||y>405)continue;
   if(v%100===0){fadeStrip(c,705,720,y,2);
    // thousands and hundreds large, last two digits small, right-aligned [guide Fig 2-1]
    const big=Math.trunc(v/100);txt(c,"00",801,y+1,17,"rgba(229,229,229,0.898)","r");
    if(big)txt(c,big,801-txtW(c,"00",17)-1,y,20,"rgba(229,229,229,0.898)","r");}
   else fadeStrip(c,705,713,y,2);}
  // Altitude trend [E audit tapes #33]: magenta x704-709, white outline,
  // centre -> y(alt+6s VS).
  if(Math.abs(S.vs)>40){const ty=clamp(yv(S.alt+S.vs/10),59,398);
   rect(c,704,Math.min(cyT,ty),5,Math.abs(ty-cyT),C.mag,C.w);}
  c.restore();
  // Readout window: x717-804 y208-249, taller (y195-262) over the last two
  // digits, which are smaller; tip (708,228.5) [guide Fig 2-1, 2-11].
  poly(c,[[717,208],[771,208],[771,195],[804,195],[804,262],[771,262],[771,249],[717,249],[717,cyT+7],[708,cyT],[717,cyT-7]],C.blk);
  {const d=altDrum(S.alt);
   rollDigits(c,d.thousands,25,754,cyT,30,718,209,36,39);
   rollDigits(c,d.hundreds,25,771,cyT,30,754,209,17,39);
   rollDigits(c,d.feet,20,802,cyT,28,771,199,33,58);}
  bugTex(c,710.5,clamp(yv(S.altBug),59,397),30,15,-90);
  {const my=clamp(yv(S.refs.mins),59,397);LN(c,703,my,720,my,C.w,3);txt(c,"M",712,my-12,10,C.w,"c");} // minimums bug
  rect(c,703,30,106,26,C.boxBg,C.w); // selected alt (field y30 per frames)
  txt(c,(S.pfd.meters??S.pfd.altUnit==="METERS")?Math.round(S.altBug*0.3048)+"M":S.altBug,756,43,17,C.cyn,"c");
  rect(c,703,400,106,27,C.boxBg,C.w);
  txt(c,(S.pfd.baroUnit??(S.pfd.altUnit==="HPA"?"HPA":"IN"))==="HPA"?Math.round(S.baro*33.8639)+"HPA":S.baro.toFixed(2),756,413,17,C.cyn,"c"); // ALT UNIT: METERS (alt) independent of IN/HPA (baro) [guide]
  // VSI notched hexagon x809.5-854.5 y70.5-385.5, notch apex (809.5,228)
  const vsiBg=[[809.5,70.5],[854.5,70.5],[854.5,202.7],[809.5,228],[854.5,253.3],[854.5,385.5],[809.5,385.5]];
  poly(c,vsiBg,C.tapeBg,C.w,1);
  for(const[v,y,len]of[[2000,89,15],[1500,123.7,10],[1000,158.5,15],[500,193.2,10],[-500,262.8,10],[-1000,297.5,15],[-1500,332.3,10],[-2000,367,15]]){
   fadeStrip(c,811,811+len,y,2);
   if(Math.abs(v)%1000===0)txt(c,Math.abs(v)/1000,834,y,17,C.w);}
  // VSI pointer tag (id30 redrawn) x811 w67 h24, pointed left.
  // One long tag out to x878 with or without digits in it [guide Fig 2-1
  // and 2-11 show it empty].
  const py=clamp(228-S.vs*0.06952,82,374);
  poly(c,[[811,py],[822,py-12],[878,py-12],[878,py+12],[822,py+12]],C.blk,C.w,1);
  // Digital readout [E audit tapes #60]: cap15 (pix17), right-aligned
  // x875, 50fpm quantised, suppressed |VS|<100. Drawn AFTER the pointer
  // tag on a black knockout box: at x875 a 3-4 digit value reaches back
  // over the tag's right edge and the hexagon border, which otherwise
  // slice through the leading digit.
  if(Math.abs(S.vs)>=100){const vsTxt=String(Math.round(S.vs/50)*50),vw=txtW(c,vsTxt,17);
   rect(c,875-vw-4,py-10,vw+7,20,C.blk);
   txt(c,vsTxt,875,py,17,C.w,"r");}
  // GS/GP scale x680-703 y120-337, dots +-86.8, diamond 17.25x21.7
  rect(c,680,120,23,217,"rgba(64,64,64,0.43)",C.w);
  LN(c,680,228.5,703,228.5,C.w,1);
  for(const dy of[-86.8,86.8]){ // gradient dot r4.5 white core/black halo [E]
   const gr=c.createRadialGradient?c.createRadialGradient(691.5,228.5+dy,0,691.5,228.5+dy,4.5):null;
   if(gr&&gr.addColorStop){gr.addColorStop(0,"#FFFFFF");gr.addColorStop(.55,"#FFFFFF");
    gr.addColorStop(.8,"#000000");gr.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=gr;}
   else c.fillStyle=C.w;
   c.beginPath();c.arc(691.5,228.5+dy,4.5,0,7);c.fill();}
  const vd=vertDev(); // vertical deviation only - never lateral CDI
  if(vd){const gy=228.5+clamp(vd.dev,-1,1)*86.8; // dev + = above the path: diamond below centre [guide p. 56]
   texQuad(c,tinted("diamond",vd.kind==="GP"?"#FF00FF":"#00FF00"),691.5-8.625,gy-10.85,17.25,21.7);
   rect(c,679,97,24,24,C.boxBg,C.w);txt(c,vd.kind,691,109,14,C.w,"c");}
 })();
}
//==HSI==
function drawHSI(c){
 const cx=460,cy=S.pfd.hsiFormat==="ARC"?610:531,r=S.pfd.hsiFormat==="ARC"?210:146.427,dest=activeDest(); // ARC HSI format [guide], geometry approx [U]
 const col=S.cdiSource==="GPS"?C.mag:C.grn;
 // Compass card raster id13 dark, quad +-1.00r, rotates -heading
 c.save();c.translate(cx,cy);c.rotate(-S.hdg*Math.PI/180);
 hsiQuad(c,IM.compassDark,-r,-r,2*r,2*r,1,1,254,254);c.restore();
 // Inner ring id3 +-0.55r
 hsiQuad(c,IM.largeRing,cx-0.55*r,cy-0.55*r,1.10*r,1.10*r,0,0,256,256);
 // Bearing pointers id1/id2 raster, cyan
 const brgPtr=(bearing,which)=>{const im=tinted(which===2?"adf2Arrow":"adf1Arrow","#00FFFF");
  c.save();c.translate(cx,cy);c.rotate((bearing-S.hdg)*Math.PI/180);
  hsiQuad(c,im,-0.15*r,-0.85*r,0.30*r,0.30*r,0,0,64,92.16);
  hsiQuad(c,im,-0.15*r,0.55*r,0.30*r,0.30*r,0,419.84,64,92.16);c.restore();};
 const brgTarget=src=>src==="GPS"?dest:src==="NAV1"?navStation(0):src==="NAV2"?navStation(1):src==="ADF"?wpt("GW"):null;
 [0,1].forEach(i=>{const t=brgTarget(S.brgSrc[i]); if(t)brgPtr(brgTo({lat:S.lat,lon:S.lon},t),i+1);}); // BRG1/2 source cycle incl OFF
 // Turn-rate arc vector (source vector) + ticks + rate bar
 c.fillStyle="rgba(64,64,64,0.43)";c.beginPath();
 c.arc(cx,cy,1.15*r,(-90-24)*Math.PI/180,(-90+24)*Math.PI/180);
 c.arc(cx,cy,0.98*r,(-90+24)*Math.PI/180,(-90-24)*Math.PI/180,true);c.closePath();c.fill();
 const rate=S.tas>10?Math.tan(S.roll*Math.PI/180)*9.81/(S.tas*0.51444)*180/Math.PI:0;
 if(Math.abs(rate)>0.2){c.strokeStyle="rgba(255,0,255,0.85)";c.lineWidth=3;c.beginPath();
  c.arc(cx,cy,1.04*r,-Math.PI/2,(-90+clamp(rate*6,-24,24))*Math.PI/180,rate<0);c.stroke();}
 for(const a of[-18,-9,9,18]){const t=(a-90)*Math.PI/180;
  LN(c,cx+Math.cos(t)*r,cy+Math.sin(t)*r,cx+Math.cos(t)*1.10*r,cy+Math.sin(t)*1.10*r,C.w,3);}
 // Track diamond id7 magenta raster
 c.save();c.translate(cx,cy);c.rotate((S.trk-S.hdg)*Math.PI/180);
 hsiQuad(c,tinted("diamond","#FF00FF"),-0.036*r,-1.07*r,0.072*r,0.16*r,0,0,32,32);c.restore();
 // Lubber white triangle apex 0.92r base 1.10r +-9.8, fade sides 0.02r [E]
 for(const sgn of[-1,1]){const gr=c.createLinearGradient(cx,0,cx+sgn*12.7,0);
  gr.addColorStop(0,"rgba(255,255,255,0.9)");gr.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=gr;c.beginPath();
  c.moveTo(cx+sgn*2.9,cy-0.92*r);c.lineTo(cx+sgn*12.7,cy-1.10*r+0.3);
  c.lineTo(cx+sgn*9.8,cy-1.10*r+0.3);c.lineTo(cx,cy-0.92*r);c.fill();}
 poly(c,[[cx,cy-0.92*r],[cx+9.8,cy-1.10*r+0.3],[cx-9.8,cy-1.10*r+0.3]],C.w);
 // Heading bug id5 cyan raster
 c.save();c.translate(cx,cy);c.rotate((S.hdgBug-S.hdg)*Math.PI/180);
 hsiQuad(c,tinted("desiredBug","#00FFFF"),-0.09*r,-0.99*r,0.18*r,0.10*r,0,0,32,16);c.restore();
 // Deviation dots id17 + course/CDI id19 solid / id18 outline + TO triangle id6
 c.save();c.translate(cx,cy);c.rotate((S.crs-S.hdg)*Math.PI/180);
 for(const sd of[-0.44,-0.22,0.22,0.44])
  hsiQuad(c,IM.ringDot,(sd-0.04)*r,-0.04*r,0.08*r,0.08*r,0,0,16,16);
 const im=tinted(navIdx(S.cdiSource)?"arrowOutline":"arrowSolid",col==="#FF00FF"?"#FF00FF":"#00FF00");
 const off=clamp(cdiDev()*0.44,-0.55,0.55)*r;
 hsiQuad(c,im,-0.20*r,-0.90*r,0.40*r,0.50*r,0,0,64,153.6);
 const sig=navSignal(); // no bar, no TO/FROM without valid data [guide p57, p62]
 if(sig)hsiQuad(c,im,off-0.20*r,-0.40*r,0.40*r,0.80*r,0,153.6,64,204.8);
 hsiQuad(c,im,-0.20*r,0.40*r,0.40*r,0.50*r,0,358.4,64,153.6);
 const tf=toFrom(); if(sig)hsiQuad(c,tinted("triangle",col==="#FF00FF"?"#FF00FF":"#00FF00"),-0.07*r,tf==="TO"?-0.50*r:0.40*r,0.14*r,0.10*r,0,0,32,32,tf!=="TO",tf!=="TO");
 c.restore();
 // In-rose labels
 const labBox=(x,y,tx,col2,size)=>{const w=txtW(c,tx,size||17)+10;rect(c,x-w/2,y-10,w,20,"#404040");txt(c,tx,x,y,size||17,col2,"c");};
 labBox(423,cy-37,cdiLabel(),col); if(S.phase)labBox(497,cy-37,S.phase,C.mag); // phase GPS-only
 if(S.proc.susp)labBox(460,cy+32,"SUSP",C.mag); // sequencing suspended at MAP [guide]
 else if(S.obs)labBox(460,cy+32,"OBS",C.mag);
 // Only once the CDI is past full scale, two dots [guide Fig 2-19].
 if(cdiLabel()==="GPS"&&Math.abs(cdiDev())>1){
  // Single opaque knockout box under XTK label+value, drawn after the
  // CDI needle: the course line passes through this row (centred or
  // offset) and must not strike through the label.
  rect(c,407,cy+26,99,22,"#202020");txt(c,"XTK",429,cy+37,14,C.mag,"c");txt(c,Math.abs(xtkNm()).toFixed(2),475,cy+35,17,C.mag,"c");}
 // Heading tag id15 raster + white outline (club)
 hsiQuad(c,IM.hdgTag,423.39,343.57,73.22,43.93,0,0,64,32,false,true);
 rect(c,424.5,344.9,71,33,null,C.w);
 {const hd=String(Math.round(wrap360(S.hdg))||360).padStart(3,"0");
  txt(c,hd,cx,361.1,25,C.w,"c");
  // degree from a smaller font (pix25 atlas has no degree glyph; prototype
  // falls back cap-top aligned) — superscript at digit right edge
  txt(c,"°",cx+txtW(c,hd,25)/2+1,361.1-7,14,C.w);}
 // Ownship id16 raster +-0.14r
 hsiQuad(c,IM.plane,cx-0.14*r,cy-0.14*r,0.28*r,0.28*r,2,0,60,64);
 for(const[ux,uy]of[[1,0],[-1,0],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]])
  LN(c,cx+ux*r,cy+uy*r,cx+ux*1.10*r,cy+uy*1.10*r,C.w,3);
 rect(c,273,371,85,27,C.blk,C.w);txt(c,"HDG",278,385,17,C.w);
 txt(c,Math.round(wrap360(S.hdgBug)||360)+"°",357,385,17,C.cyn,"r");
 const dtk=S.cdiSource==="GPS"&&!S.obs; // one box: DTK with GPS, CRS with VOR/LOC/OBS [guide p58]
 rect(c,558,371,85,27,C.blk,C.w);txt(c,dtk?"DTK":"CRS",563,385,17,C.w);
 txt(c,dtk&&!dest?"---":(dtk?dispAngle(S.crs):Math.round(wrap360(S.crs)||360))+"°",642,385,17,col,"r");
 if(S.pfd.windMode>0)drawWindBox(c); // WIND OPTN1/2/3, OFF hides [guide]
 // BRG plates id0 adf_tag raster: CONCAVE inner curve clearing HSI disc
 // (arc centre ~(461,520.9) r169.7), mirrored; legend arrow top strip cyan.
 const brgTag=(side)=>{const x=side<0?235.8:515.6;
  hsiQuad(c,IM.adfTag,x,619.1,168.6,62.1,99.84,65.28,156.16,62.72,side<0,false);
  const tim=tinted("adfTag","#00FFFF");
  if(side<0)hsiQuad(c,tim,304.1,661.6,44.5,18.6,211.2,5.63,44.8,21.38,true,false);
  else hsiQuad(c,tim,571.4,661.6,44.5,18.6,0,5.63,44.8,21.38,true,false);};
 // Window shown with its pointer; NO DATA without a station or waypoint, NAV
 // keeps its frequency [guide p61; row of NO DATA not pictured, U]
 [0,1].forEach(i=>{const src=S.brgSrc[i],t=brgTarget(src); if(src==="OFF")return; brgTag(i?1:-1);
  const x=i?681.1:238.9,al=i?"r":undefined;
  if(!t){txt(c,"NO DATA",x,630.6,17,C.w,al);txt(c,src,x,670.3,17,C.w,al);
   if(src.startsWith("NAV"))txt(c,S.nav[+src[3]-1].a.toFixed(2),x,650.1,17,C.cyn,al);return;}
  txt(c,distNm({lat:S.lat,lon:S.lon},t).toFixed(1),x,630.6,17,C.w,al);
  txt(c,t.id,x,650.1,17,C.cyn,al);txt(c,src,x,670.3,17,C.w,al);});
 // ADF/DME readout + DME1/DME2 distance boxes [guide]. Two pix14 rows in
 // h44 box: txt() y is cap-centre, so centres at box+11/+33 (quarter /
 // three-quarter) — +16/+38 put value ink on the bottom border (Guy
 // screenshot Dec 20). Same audit: wind/TAS/BRG/XPDR/TMR centres already
 // symmetric in their boxes, no change.
 if(S.adfDme){const t=S.adfDme==="ADF"?wpt("GW"):navStation(0);
  rect(c,8,356,110,44,C.blk,C.w);txt(c,S.adfDme,14,367,14,C.w);
  txt(c,t?t.id+" "+distNm({lat:S.lat,lon:S.lon},t).toFixed(1):"---",14,389,14,C.cyn);}
 [0,1].forEach(i=>{if(!S.dmeShow[i])return;const t=navStation(i);
  rect(c,860,470+i*50,120,44,C.blk,C.w);txt(c,"DME"+(i+1),866,481+i*50,14,C.w);
  txt(c,t?distNm({lat:S.lat,lon:S.lon},t).toFixed(1)+"NM":"---",866,503+i*50,14,C.cyn);});
}

// Wind components vs heading [guide OPTN 1]: rel = wind FROM direction
// relative to nose; head>0 headwind (H), head<0 tailwind (T); cross>0
// wind from the right, cross<0 from the left (X, side shown by arrow).
function windComponents(dir,spd,hdg){
 if(!isFinite(dir)||!isFinite(spd))return null;
 const rel=(dir-hdg)*Math.PI/180;
 return {head:spd*Math.cos(rel),cross:spd*Math.sin(rel)}; }
function windArrow(c,x,y,deg,len){ // shaft+head, deg = direction wind blows TOWARD, rel. nose (0=up/ahead)
 c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);const L=len||13;
 poly(c,[[0,-L],[4.5,-L+8],[1.8,-L+8],[1.8,L-2],[-1.8,L-2],[-1.8,-L+8],[-4.5,-L+8]],C.w);
 c.restore(); }
// Wind box type36 (244,404) 78x56, black fill + white loop [E layout-audit
// #26]; H/T/X formats cap15 (txt17), NO WIND/DATA cap12 (txt14) centred.
function drawWindBox(c){
 rect(c,244,404,78,56,C.blk,C.w);
 const wc=S.windValid===false?null:windComponents(S.windDir,S.windSpd,S.hdg);
 if(!wc){txt(c,"NO WIND",283,424,14,C.w,"c");txt(c,"DATA",283,442,14,C.w,"c");return;}
 const spd=Math.round(S.windSpd);
 if(S.pfd.windMode===1){ // OPTN 1: component arrows + H/T and X values
  const h=Math.round(Math.abs(wc.head)),x=Math.round(Math.abs(wc.cross));
  // vertical arrow: headwind blows toward tail (down), tailwind ahead (up)
  if(h>0)windArrow(c,259,419,wc.head>0?180:0,11);
  txt(c,(wc.head>=0?"H":"T")+h,272,419,17,C.w);
  // horizontal arrow: wind from right (cross>0) blows toward left
  if(x>0)windArrow(c,259,445,wc.cross>0?-90:90,11);
  txt(c,"X"+x,272,445,17,C.w);
 }else if(S.pfd.windMode===2){ // OPTN 2: direction arrow + speed
  windArrow(c,266,432,S.windDir+180-S.hdg,14);
  txt(c,spd+"KT",301,432,17,C.w,"c");
 }else{ // OPTN 3: direction arrow + true direction + speed
  windArrow(c,261,432,S.windDir+180-S.hdg,14);
  txt(c,String(Math.round(((S.windDir%360)+360)%360)||360).padStart(3,"0")+"°",318,420,17,C.w,"r");
  txt(c,spd+"KT",318,444,17,C.w,"r");
 } }
if(typeof globalThis!=="undefined"){globalThis.windComponents=windComponents;}
//==BOTTOM==
// PFD softkey tree [E softkeys.json trees 0/1 + guide]: ALERTS pos12 every
// page; BACK pos11. Pages: 0 top [E p0 pos5-11; INSET2/PFD4/ALERTS12
// guide/frame, absent from scan],1 INSET [E p11],2 PFD config [E p12],
// 3 XPDR [E p9],4 CODE [E p10 pos9-11 + guide digits pos1-8],5 FD FRMT
// [E p19],6 WIND [E p16],7 ALT UNIT [E p17],8 HSI FRMT [E p18].
// TMR/REF is NOT a subpage: extracted next_page=255 (stay), guide operates
// the window with FMS knob + ENT. Extracted p13 ADC/AHRS has no entry key
// in either tree or the guide - flagged, not invented.
const PFD_SOFT=[ // oracle-verified Dec 20 2026
["","INSET","","PFD","OBS","CDI","DME","XPDR","IDENT","TMR/REF","NRST","ADVISORY"],
["OFF","DCLTR","","TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","","BACK","ADVISORY"],
["","DFLTS","WIND","DME","BRG1","HSI FRMT","BRG2","","ALT UNIT","STD BARO","BACK","ADVISORY"],
["","","STBY","ON","ALT","GND","VFR","CODE","IDENT","","BACK","ADVISORY"],
["0","1","2","3","4","5","6","7","IDENT","BKSP","BACK","ADVISORY"],
["","SNGL CUE","X POINTR","","","","","","","","BACK","ADVISORY"],
["","","OPTN 1","OPTN 2","OPTN 3","","OFF","","","","BACK","ADVISORY"],
["","","","","","METERS","","IN","HPA","","BACK","ADVISORY"],
["","","","","","360 HSI","ARC HSI","","","","BACK","ADVISORY"]];
function pfdSoftLabels(){ let labs=[...(PFD_SOFT[S.pfdSoft]||PFD_SOFT[0])];
 if(S.pfdSoft===0&&S.proc.susp)labs=labs.map(l=>l==="OBS"?"SUSP":l);
 if(S.alerts&&S.alerts.length)labs[11]="ALERTS"; // ADVISORY->ALERTS [oracle]
 if(S.pfdSoft===1)labs[1]=S.declutterLevel===0?"DCLTR":"DCLTR-"+S.declutterLevel;
 return labs; }
if(typeof globalThis!=="undefined")globalThis.PFD_SOFT=PFD_SOFT;
// Selected (highlight) / dimmed (unavailable or unselected) softkey state
function softState(unit,lb){
 if(unit==="PFD"){
  if(lb==="SUSP")return "sel";
  if(lb==="OBS")return (cdiLabel()!=="GPS"||!activeDest())?"dim":S.obs?"sel":"";
  if(lb==="INSET")return S.pfd.inset?"sel":"";
  if(S.pfdFlash&&S.pfdFlash.lb===lb&&S.time<S.pfdFlash.until)return "sel"; // momentary CDI/IDENT/TMR/REF/NRST/ALERTS [guide]
  if(lb==="DME")return S.pfd.dmeWin&&S.pfd.dmeWin.open?"sel":"dim";
  if(lb==="BRG1"||lb==="BRG2")return S.brgSrc[lb==="BRG1"?0:1]!=="OFF"?"sel":"dim";
  if(["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG"].includes(lb))return S.pfd.insetLayers[lb]?"sel":"dim";
      if(["STBY","ON","ALT","GND"].includes(lb))return S.xpdr.mode===lb?"sel":"dim";
  if(lb==="SNGL CUE")return S.pfd.fdFormat==="SNGL"?"sel":"dim";
  if(lb==="X POINTR")return S.pfd.fdFormat==="XPOINTR"?"sel":"dim";
  if(lb.startsWith("OPTN"))return S.pfd.windMode===+lb.slice(5)?"sel":"dim";
  if(lb==="OFF"&&S.pfdSoft===6)return S.pfd.windMode===0?"sel":"dim";
  if(lb==="METERS")return (S.pfd.meters??S.pfd.altUnit==="METERS")?"sel":"dim";
  if(lb==="IN"||lb==="HPA")return (S.pfd.baroUnit??(S.pfd.altUnit==="HPA"?"HPA":"IN"))===lb?"sel":"dim";
  if(lb==="360 HSI")return S.pfd.hsiFormat==="360"?"sel":"dim";
  if(lb==="ARC HSI")return S.pfd.hsiFormat==="ARC"?"sel":"dim";
  if(lb==="ALERTS"||lb==="ADVISORY")return S.alerts.length?"":"dim"; // momentary highlight via pfdFlash [guide]
 }
 if(typeof mfdSoftState==="function")return mfdSoftState(lb);
 return ""; }
function drawSoftkeys(c,labels,unit){
 // Strip h27 y741-768 [E], cells pitch85 x=2+85i, label centre y754.5
 rect(c,0,741,1024,27,C.panel);LN(c,0,741.5,1024,741.5,"#808080",1);
 labels.forEach((lb,i)=>{const x=2+85*i,st=lb?softState(unit,lb):"";
  if(st==="sel")rect(c,x+1,742,83,25,"#C0C0C0");
  if(i<11)LN(c,86+85*i+.5,741,86+85*i+.5,768,"#808080",1);
  if(lb)txt(c,lb,x+42.5,754.5,14,st==="sel"?C.blk:st==="dim"?"#707070":C.w,"c");});
}
function drawPFD(c){
 if((S.pfdSoft===3||S.pfdSoft===4)&&S.xpdrSoftAt!=null&&S.time-S.xpdrSoftAt>45){
  S.pfdSoft=0;S.xpdr.entry=null;S.xpdrSoftAt=null;} // 45s XPDR softkey inactivity -> top [guide]
 c.clearRect(0,0,1024,768);rect(c,0,0,1024,768,C.blk);
 c.save();c.translate(0,56);
 drawAttitude(c);
 drawTapes(c);
 drawHSI(c);
 if(S.pfd.inset)drawInsetMap(c,8,432,232,132);
 // Discrete bottom boxes field y662 h24 — no full-width strip
 rect(c,0,662,87,24,C.blk,C.w);txt(c,"OAT "+U.temp(S.oat),3,674,14,C.w);
 rect(c,86,662,87,24,C.blk,C.w);txt(c,S.declutterLevel===0?"DCLTR":"DCLTR-"+S.declutterLevel,89,674,14,C.cyn); // declutter annunciation [guide]
 rect(c,720,662,176,24,C.blk);txt(c,"XPDR",723,674,17,C.w);
 // CODE entry shown in the XPDR box itself [guide]
 txt(c,S.xpdr.entry!=null?(S.xpdr.entry+"____").slice(0,4):String(S.xpdr.code).padStart(4,"0")+" "+S.xpdr.mode+(S.xpdr.ident>0?" IDENT":S.xpdr.reply>0?" R":""),800,674,17,C.grn);
 rect(c,901,662,123,24,C.blk,C.w);
 txt(c,clockStrings().time,904,674,14,C.w);
 // Alert window: right field x876-1024, bottom anchor y410, grows up [E audit-pfd]
 if(S.pfdPanel==="ALERTS"||S.alerts.length){
  const rows=(S.alerts.length?S.alerts:["NO ALERTS"]).slice(0,14);
  const h=Math.max(rows.length,1)*19+8,y=410-h;
  rect(c,876,y,148,h,"rgba(0,0,0,0.88)",C.w);
  rows.forEach((m,i)=>txt(c,m,880,y+14+i*19,12,m==="NO ALERTS"?C.w:C.yel));}
 // TMR/REF: REFERENCES window lower-right slot x706-1014, abs y492-711 (field y436)
 // (69-99% x 64.1-92.6% [M VISUAL-SPEC]; guide Fig 2-5 content/order:
 // TIMER hh:mm:ss UP START?, GLIDE/VR/VX/VY value + ON/OFF, MINIMUMS
 // BARO/OFF + value). Labels pix14, values pix14/17 — no invented title.
 if(S.pfdPanel==="TMR"){const e=S.timer.elapsed,x=706,y=436,w=308;
  rect(c,x,y,w,219,C.blk,C.w);
  const tw=txtW(c,"REFERENCES",14);rect(c,x+w/2-tw/2-5,y-9,tw+10,18,C.blk);
  txt(c,"REFERENCES",x+w/2,y,14,C.w,"c");
  const row=(i,yy)=>{if(S.refs.field===i)rect(c,x+6,yy-14,w-12,28,"rgba(0,255,255,0.18)");};
  row(0,y+34);txt(c,"TIMER",x+14,y+34,14,C.w);
  txt(c,String(Math.floor(e/3600)).padStart(2,"0")+":"+
    String(Math.floor(e/60)%60).padStart(2,"0")+":"+
    String(Math.floor(e%60)).padStart(2,"0"),x+92,y+34,17,C.w);
  txt(c,"UP",x+196,y+34,14,C.w);
  txt(c,S.timer.running?"STOP?":e>0?"RESET?":"START?",x+292,y+34,14,C.cyn,"r");
  [["GLIDE","vglide"],["VR","vr"],["VX","vx"],["VY","vy"]].forEach(([l,k],i)=>{
   const yy=y+72+i*32;row(i+1,yy);
   txt(c,l,x+14,yy,14,C.w);
   txt(c,S.refs[k]+"KT",x+150,yy,14,C.cyn,"r");
   txt(c,"< "+((S.refs.on&&S.refs.on[k])?"ON":"OFF")+" >",x+292,yy,14,
     (S.refs.on&&S.refs.on[k])?C.w:"#808080","r");});
  const yy=y+72+4*32;row(5,yy);
  txt(c,"MINIMUMS",x+14,yy,14,C.w);
  txt(c,"< "+(S.refs.minsMode||"BARO")+" >",x+196,yy,14,C.cyn,"c");
  txt(c,S.refs.mins+"FT",x+292,yy,14,C.cyn,"r");}
 // NRST PFD: Nearest Airports Window, same lower-right slot [guide
 // Fig 4-8]: title, 2-line rows ID/BRG/DIS/type + freq-type/RWY length,
 // 25-airport list scrolled with FMS, ENT loads COM standby.
 if(S.pfd.nrstWindow){const x=706,y=436,w=308,rows=nearestApt().slice(0,25);
  const idx=clamp(S.pfd.nrstIdx||0,0,Math.max(rows.length-1,0));
  rect(c,x,y,w,219,C.blk,C.w);
  const tw=txtW(c,"NEAREST AIRPORTS",14);rect(c,x+w/2-tw/2-5,y-9,tw+10,18,C.blk);
  txt(c,"NEAREST AIRPORTS",x+w/2,y,14,C.w,"c");
  const start=clamp(idx-1,0,Math.max(rows.length-4,0));
  rows.slice(start,start+4).forEach((a,i)=>{const yy=y+32+i*46;
   if(start+i===idx)rect(c,x+6,yy-15,w-12,44,"rgba(0,255,255,0.18)");
   txt(c,a.id,x+14,yy,17,C.w);
   txt(c,dispAngle(a.brg)+"°",x+150,yy,14,C.cyn,"r");
   txt(c,U.dis(a.dist),x+232,yy,14,C.cyn,"r");
   txt(c,a.towered?"TWR":"VFR",x+292,yy,14,C.w,"r");
   txt(c,(a.towered?"TWR ":"CTAF ")+(a.freq||"---"),x+14,yy+22,14,"#C0C0C0");
   txt(c,"RWY "+((a.rwy||"").match(/(\d+)FT/)?.[1]||"----")+"FT",x+292,yy+22,14,"#C0C0C0","r");});}

 // Flight Plan Window (PFD) [guide Fig 5-57]: lower-right slot, title,
 // active leg magenta bracket, waypoint list DTK/DIS, approach region
 // header + indented legs, cursor highlight. MENU = Activate Leg etc.
 if(S.pfd.fplWindow){const x=706,y=436,w=308,L=aprLoaded(),rows=fplRows(),vis=6;
  rect(c,x,y,w,219,C.blk,C.w);
  const tw=txtW(c,"ACTIVE FLIGHT PLAN",14);rect(c,x+w/2-tw/2-5,y-9,tw+10,18,C.blk);
  txt(c,"ACTIVE FLIGHT PLAN",x+w/2,y,14,C.w,"c");
  txt(c,(S.fpl[0]||"")+"/ "+(L?L.apt:(S.fpl[S.fpl.length-1]||"")),x+14,y+24,14,C.cyn);
  txt(c,"DTK",x+196,y+24,14,C.w,"c");txt(c,"DIS",x+262,y+24,14,C.w,"c");
  LN(c,x+8,y+34,x+w-8,y+34,C.w,1);
  let off=0;const focus=rows.findIndex(r=>r.idx===S.fplCursor);
  if(rows.length>vis&&focus>=vis)off=Math.min(focus-vis+2,rows.length-vis);
  rows.slice(off,off+vis).forEach((r,ri)=>{const yy=y+56+ri*26;
   if(r.type!=="wpt"){txt(c,r.label.slice(0,26),x+26,yy,14,r.type==="missed"?"#C0C0C0":C.mag);
    if(r.type==="header"&&S.proc.active)txt(c,S.proc.susp?"SUSP":"ACTIVE",x+w-14,yy,14,C.mag,"r");return;}
   const i=r.idx,st=i>0?legStats(i-1):null,ind=r.region==="enroute"?0:18;
   if(S.pfd.fplCursorOn&&i===S.fplCursor)rect(c,x+8,yy-16,w-16,24,"rgba(0,255,255,0.18)");
   if(i===S.fplActive){c.strokeStyle=C.mag;c.lineWidth=3;c.beginPath();
    c.moveTo(x+19,yy-13);c.lineTo(x+12,yy-13);c.lineTo(x+12,yy+13);c.lineTo(x+19,yy+13);c.stroke();}
   txt(c,r.id,x+26+ind,yy,17,C.w);
   if(st){txt(c,dispAngle(st.dtk)+"°",x+196,yy,14,C.cyn,"c");
    txt(c,U.dis(st.dis),x+262,yy,14,C.cyn,"c");}});
  if(off>0)txt(c,"^",x+w-14,y+48,12,C.w,"r");
  if(off+vis<rows.length)txt(c,"v",x+w-14,y+56+vis*26-8,12,C.w,"r");
  if(S.pfd.actConfirm){rect(c,x+64,y+150,180,44,"#404040",C.w);
   txt(c,"ACTIVATE LEG?",x+w/2,y+166,14,C.w,"c");
   rect(c,x+84,y+176,64,14,C.cyn);txt(c,"ACTIVATE",x+116,y+183,12,C.blk,"c");
   txt(c,"CANCEL",x+196,y+183,12,C.w,"c");}}
 // Procedures Window (PFD) [guide]: options, then loading fields compact
 if(S.pfd.procWindow){const x=706,y=436,w=308,P=S.proc;
  rect(c,x,y,w,219,C.blk,C.w);
  const ttl=P.view==="load"?"PROC - "+({APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[P.kind])+" LOADING":"PROCEDURES";
  const tw=txtW(c,ttl,14);rect(c,x+w/2-tw/2-5,y-9,tw+10,18,C.blk);
  txt(c,ttl,x+w/2,y,14,C.w,"c");
  if(P.view==="window"){
   txt(c,"OPTIONS",x+14,y+26,14,C.w);
   PROC_OPTIONS.forEach((o,i)=>{const yy=y+52+i*26,sel=i===P.option,dis=procOptionDisabled(i);
    if(sel)rect(c,x+8,yy-16,w-16,24,C.cyn);
    txt(c,o,x+16,yy,14,sel?C.blk:dis?"#808080":C.w);});
   if(P.confirmMissed)txt(c,"ENT AGAIN TO CONFIRM",x+w/2,y+212,12,C.yel,"c");
  } else {const p=procSel(),st=P.stage;
   const fld=(lab,v,yy,sel)=>{txt(c,lab,x+14,yy,14,C.w);
    if(sel)rect(c,x+118,yy-16,w-132,24,"rgba(0,255,255,0.18)");
    txt(c,String(v).slice(0,18),x+124,yy,14,C.cyn);};
   fld("AIRPORT",S.procAirport,y+40,st===0);
   fld(P.kind==="APR"?"APPROACH":P.kind==="ARR"?"ARRIVAL":"DEPARTURE",p?p.name:"----",y+72,st===1);
   fld("TRANSITION",p&&p.trans?(p.trans[P.trans]||"----"):"----",y+104,st===2);
   fld("MINIMUMS",P.kind==="APR"?(P.mins==null?"_____":P.mins+"FT"):"----",y+136,st===3);
   if(st===4){const act=P.kind==="APR"&&S.procCursor===1;
    rect(c,x+34,y+164,110,28,act?null:C.cyn,C.w);txt(c,"LOAD?",x+89,y+178,14,act?C.w:C.blk,"c");
    if(P.kind==="APR"){rect(c,x+164,y+164,110,28,act?C.cyn:null,C.w);
     txt(c,"ACTIVATE?",x+219,y+178,14,act?C.blk:C.w,"c");}}
   else txt(c,"ENT = NEXT FIELD",x+w/2,y+178,12,"#C0C0C0","c");}}
 // DIRECT TO window (PFD) [guide Fig 5-50]: lower-right slot, ident
 // highlighted cyan while editing, ACTIVATE? boxed bottom-right and
 // highlighted after first ENT; second ENT activates.
 if(S.dtoWin&&S.dtoWin.unit==="PFD"){const w=wpt(S.dtoWin.id);
  if(w){const x=706,y=436,wd=308,dis=distNm({lat:S.lat,lon:S.lon},w),
   brg=brgTo({lat:S.lat,lon:S.lon},w),act=S.dtoWin.stage==="activate";
  rect(c,x,y,wd,219,C.blk,C.w);
  txt(c,"DIRECT TO",x+wd/2,y+16,17,C.cyn,"c");
  rect(c,x+8,y+28,wd-16,60,null,C.w);
  if(!act)rect(c,x+12,y+34,86,24,C.cyn);
  txt(c,(S.dtoTyped||w.id).slice(0,5),x+16,y+46,17,act?C.cyn:C.blk);
  drawMapSymbol(c,w,x+122,y+46,0.8);
  txt(c,(w.name||"").toUpperCase().slice(0,13),x+142,y+46,14,C.cyn);
  txt(c,(w.name||"").toUpperCase().slice(0,26),x+14,y+74,14,C.cyn);
  rect(c,x+8,y+94,wd-16,30,null,C.w);
  txt(c,"ALT",x+14,y+109,14,C.w);txt(c,"_____FT",x+62,y+109,14,C.cyn);
  txt(c,"OFFSET",x+176,y+109,14,C.w);txt(c,"+0NM",x+292,y+109,14,C.cyn,"r");
  rect(c,x+8,y+130,wd-16,52,null,C.w);
  txt(c,"BRG",x+14,y+146,14,C.w);txt(c,dispAngle(brg)+"\u00b0",x+62,y+146,17,C.cyn);
  txt(c,"DIS",x+176,y+146,14,C.w);txt(c,U.dis(dis),x+292,y+146,17,C.cyn,"r");
  txt(c,"CRS",x+14,y+170,14,C.w);txt(c,dispAngle(brg)+"\u00b0",x+62,y+170,17,C.cyn);
  rect(c,x+wd-128,y+188,120,24,act?C.cyn:null,C.w);
  txt(c,"ACTIVATE?",x+wd-68,y+200,14,act?C.blk:C.w,"c");}}
 // ENGINE/LEAN/SYSTEM softkeys control MFD EIS strip only; no EIS on PFD [Guy Dec 21]
 if(S.pfd.dmeWin&&S.pfd.dmeWin.open){const dw=S.pfd.dmeWin,x=706,y=500,w=308;
  rect(c,x,y,w,155,C.blk,C.w);
  txt(c,"DME TUNING",x+w/2,y+24,17,C.w,"c");
  txt(c,"DME MODE",x+14,y+58,14,C.w);
  ["NAV1","NAV2","HOLD"].forEach((m,i)=>{const yy=y+86+i*28;
   if(dw.src===m)rect(c,x+8,yy-18,w-16,26,C.cyn);
   txt(c,m,x+16,yy,14,dw.src===m?C.blk:C.w);
   const st=m==="HOLD"?null:navStation(i);
   txt(c,m==="HOLD"?(dw.heldDist!=null?dw.heldDist.toFixed(1)+"NM":"-.--NM"):
    st?st.id+" "+S.nav[i].a.toFixed(2)+" "+distNm({lat:S.lat,lon:S.lon},st).toFixed(1)+"NM":"-.--NM",
    x+w-14,yy,14,dw.src===m?C.blk:C.cyn,"r");});}
 if(S.demoOverlayUntil&&S.time<S.demoOverlayUntil){const x=640,y=80,w=360;
  rect(c,x,y,w,300,"rgba(0,0,0,0.92)",C.w);
  txt(c,"DEMO MODE",x+w/2,y+28,17,C.cyn,"c");
  const rows=[["GROUP","POS / VEL / SETUP"],["TRK MODE",S.demoMode],
   ["HEADING",Math.round(S.hdg)+"  TRACK "+Math.round(S.trk)],
   ["AIRSPEED",Math.round(S.ias)+"KT  GRND SPD "+Math.round(S.gs)+"KT"],
   ["POSITION",S.lat.toFixed(4)+" "+S.lon.toFixed(4)],
   ["WAYPOINT",(activeDest()||{}).id||"----"],
   ["ALT",Math.round(S.alt)+"FT  VERT SPD "+Math.round(S.vs)+"FPM"],
   ["WIND",S.windDir+"/"+S.windSpd]];
  rows.forEach((r,i)=>{txt(c,r[0],x+14,y+62+i*30,14,C.w);
   txt(c,r[1],x+w-14,y+62+i*30,14,C.cyn,"r");});}
 if(S.pfdMenu){const items=S.pfdMenu.items,bh=14+30*items.length,h=47+bh+84;
  rect(c,728,0,296,h,"#404040",C.w);txt(c,"PAGE MENU",876,28,17,C.w,"c");
  rect(c,747,47,256,bh,C.blk,C.w);txt(c,"OPTIONS",757,47,14,C.w);
  items.forEach((it,i)=>{const y=77+i*30,sel=i===S.pfdMenu.idx;
   if(sel)rect(c,751,y-20,248,26,C.cyn);
   txt(c,it,754,y-8,14,sel?C.blk:C.w);});
  txt(c,"Press the FMS CRSR knob to",876,47+bh+36,14,C.w,"c");
  txt(c,"return to base page",876,47+bh+59,14,C.w,"c");}
 c.restore();
 drawTopBar(c,"PFD");
 drawSoftkeys(c,pfdSoftLabels(),"PFD");
}
function drawMiniMap(c,x,y,w,h){drawInsetMap(c,x,y,w,h);}
function drawInsetMap(c,x,y,w,h){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 const rangeNm=RANGE_STEPS[S.pfd.insetRangeIdx]||5,sc=(h/3)/Math.max(rangeNm,0.5); // separate PFD inset range
 const cx=x+w/2+(S.pfd.insetPanX||0),cy=y+h*2/3+(S.pfd.insetPanY||0),rot=0; // inset NORTH UP; PAN cursor offsets centre
 if(typeof drawBasemap==="function")drawBasemap(c,x,y,w,h,cx,cy,sc,rot,
  {rangeNm:rangeNm/4,topo:S.pfd.insetLayers.TOPO,terrain:S.pfd.insetLayers.TERRAIN,panX:S.pfd.insetPanX||0,panY:S.pfd.insetPanY||0,labels:false});
 else rect(c,x,y,w,h,"#202020");
 if(typeof drawAirspace==="function")drawAirspace(c,cx,cy,sc,rot,[x,y,w,h],rangeNm/4,S.pfd.insetPanX||0,S.pfd.insetPanY||0);
 const P=p=>{const dx=(p.lon-S.lon)*54.6,dy=(p.lat-S.lat)*60;let px=dx,py=-dy;
  if(rot){const a=-rot*Math.PI/180,rx=px*Math.cos(a)-py*Math.sin(a),ry=px*Math.sin(a)+py*Math.cos(a);px=rx;py=ry;}
  return[cx+px*sc,cy+py*sc];};
 c.strokeStyle=C.mag;c.lineWidth=2;c.beginPath();let st=false;
 S.fpl.forEach(id=>{const p=wpt(id);if(!p)return;const[sx,sy]=P(p);st?c.lineTo(sx,sy):c.moveTo(sx,sy);st=true;});c.stroke();
 const insetSyms=[],insetLabs=[];
 WPTS.forEach(p=>{if(!declutterVisible(p))return;const[sx,sy]=P(p);
  if(sx<x||sx>x+w||sy<y||sy>y+h)return;drawMapSymbol(c,p,sx,sy,0.55);
  insetSyms.push({x:sx,y:sy,r:6,p});
  if(p.kind==="APT")insetLabs.push({p,x:sx,y:sy});});
 // Airport labels decluttered (alternate sides / skip when boxed in) —
 // the KCDW-area cluster otherwise stacks into an unreadable pile.
 placeMapLabels(c,insetLabs,insetSyms,[[cx-9,cy-11,cx+9,cy+11]],
  [x,y,x+w,y+h],8,{APT:7});
 c.save();c.translate(cx,cy);c.rotate((S.hdg-rot)*Math.PI/180);
 poly(c,[[0,-11],[7,8],[0,3],[-7,8]],C.w,C.blk,1);c.restore();
 // synthetic layer overlays, labelled as such in PROGRESS
 if(S.pfd.insetLayers.TRAFFIC){c.strokeStyle=C.cyn;c.beginPath();c.arc(x+w*0.7,y+h*0.35,7,0,7);c.stroke();txt(c,"TRFC-"+(S.pfd.insetLayers.TRAFFIC===2?2:1),x+w*0.7,y+h*0.35,8,C.cyn,"c");}
 if(S.pfd.insetLayers.STRMSCP)for(let i=0;i<3;i++){c.strokeStyle=C.yel;c.beginPath();c.arc(x+w/2,y+h*2/3,18+i*14,Math.PI*1.1,Math.PI*1.5);c.stroke();}
 if(S.pfd.insetLayers.NEXRAD&&typeof drawWxOverlay==="function")
  drawWxOverlay(c,cx,cy,sc,0,[x,y,w,h],["NEXRAD"]); // Table 6-2 inset
 if(S.pfd.insetLayers["XM LTNG"]&&typeof drawWxOverlay==="function")
  drawWxOverlay(c,cx,cy,sc,0,[x,y,w,h],["LTNG"]);
 if(S.pfd.insetLayers.NEXRAD&&typeof wxAgeLabel==="function")
  txt(c,wxAgeLabel("NEXRAD"),x+w-4,y+12,10,wxAgeMin("NEXRAD")>15?C.yel:C.w,"r");
 txt(c,"NORTH UP",x+w-4,y+h-22,10,C.cyn,"r"); // orientation + range tags cyan bottom-right [guide]
 txt(c,RANGE_LABELS[S.pfd.insetRangeIdx]||"",x+w-4,y+h-8,10,C.cyn,"r");
 c.restore();rect(c,x,y,w,h,null,C.w);
}
// Shared map symbol (sys_resource strips redrawn, spec/map-symbols):
// airport disc 19px blue #3080FF towered / purple #A03080 non-towered
// [guide: towered blue, non-towered purple],
// white runway, black outline; VOR cyan hexagon 15x13, VOR/DME in
// square frame, VORTAC tabbed hexagon, DME frame+cross; NDB magenta
// double-ellipse 21x11; FIX/intersection cyan filled triangle
// 12x7 black outline [extracted idx154; guide App F]. scale 1.
function drawMapSymbol(c,p,x,y,scale,mapUp){
 const s=scale||1;c.save();c.translate(x,y);c.scale(s,s);
 if(p.kind==="APT"){
  const col=p.towered?"#3080FF":"#A03080";
  // Serviced: protruding tick marks at screen top/bottom/left/right
  // [guide]. svc = fuel on field in NASR (proxy for serviced [U]).
  if(p.svc){c.strokeStyle=col;c.lineWidth=3;c.beginPath();
   c.moveTo(0,-13.5);c.lineTo(0,-9);c.moveTo(0,9);c.lineTo(0,13.5);
   c.moveTo(-13.5,0);c.lineTo(-9,0);c.moveTo(9,0);c.lineTo(13.5,0);c.stroke();}
  c.beginPath();c.arc(0,0,9.5,0,7);
  c.fillStyle=col;c.fill();
  c.strokeStyle=C.blk;c.lineWidth=1.5;c.stroke();
  if(p.rstr){ // Restricted (private) [guide App F]: R centred, no runway
   txt(c,"R",0,5,14,C.w,"c");}
  else if(p.soft){ // soft-surface public [guide]: hollow circle centre
   c.beginPath();c.arc(0,0,4,0,7);c.strokeStyle=C.w;c.lineWidth=2;c.stroke();}
  else{c.save();c.beginPath();c.arc(0,0,9.5,0,7);c.clip();
   // Runway bar aligned to longest-runway orientation [guide]. Data
   // rwy is longest runway; rwyTrue is its NASR true alignment where
   // known, else runway number magnetic +MAGVAR. Minus map-up heading
   // for track/hdg-up maps.
   const rm=/^(\d{1,2})/.exec(p.rwy||"");
   const trueHdg=p.rwyTrue!=null?p.rwyTrue:rm?+rm[1]*10+MAGVAR:null;
   c.rotate(trueHdg!=null?(trueHdg-(mapUp||0)-90)*Math.PI/180:-0.6);
   rect(c,-6.5,-0.5,13,1,C.w);c.restore();} // 1px runway bar [extracted]
  c.beginPath();c.arc(0,0,9.5,0,7);c.strokeStyle=C.blk;c.stroke();}
 else if(p.kind==="VOR"){ // extracted idx158-161, cyan/black
  const hex=(rx,ry)=>{c.beginPath();
   for(let k=0;k<6;k++){const a=k*Math.PI/3,px=Math.cos(a)*rx,py=Math.sin(a)*ry;
    k?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();};
  c.strokeStyle=C.cyn;c.lineWidth=1.8;
  if(p.sub==="VOR/DME"){rect(c,-6.5,-5.5,13,11,null,C.cyn,1.8);hex(5,4.2);c.stroke();}
  else if(p.sub==="DME"){rect(c,-6.5,-5.5,13,11,null,C.cyn,1.8);
   LN(c,-3,0,3,0,C.cyn,1.6);LN(c,0,-3,0,3,C.cyn,1.6);}
  else if(p.sub==="VORTAC"||p.sub==="TACAN"){hex(6.5,5.5);c.stroke();
   for(const a of[-Math.PI/2,Math.PI/6,5*Math.PI/6]){ // filled tabs
    c.save();c.translate(Math.cos(a)*6.5,Math.sin(a)*5.5);c.rotate(a+Math.PI/2);
    rect(c,-2.4,-1.6,4.8,3.2,C.cyn);c.restore();}}
  else{hex(7.5,6.5);c.stroke();}
  if(p.sub!=="DME"){c.beginPath();c.arc(0,0,1.7,0,7);c.fillStyle=C.cyn;c.fill();}}
 else if(p.kind==="NDB"){c.strokeStyle=C.mag;c.lineWidth=1.6;
  c.beginPath();c.ellipse(0,0,10.5,5.5,0,0,7);c.stroke();
  c.beginPath();c.ellipse(0,0,5.5,2.8,0,0,7);c.stroke();
  c.beginPath();c.arc(0,0,1.6,0,7);c.fillStyle=C.mag;c.fill();}
 else if(p.kind==="USER"){ // extracted idx5: orange 9x9
  poly(c,[[0,-4.5],[4.5,0],[0,4.5],[-4.5,0]],"#FF8000",C.blk,1);}
 else{poly(c,[[0,-5],[-6,2.5],[6,2.5]],C.cyn,C.blk,1.2);}
 c.restore();
}

// Map label declutter (inset + MFD NAV MAP/FPL/WPT): labels are placed
// in priority order (active dest, FPL, towered APT, APT, VOR, NDB, FIX;
// nearer ownship first within a rank — guide Table 5-3: flight-plan
// waypoints and large airports are always displayed), trying right/
// left/above/below/diagonal and vertically stacked offsets, and skipped
// if every side collides with an already placed label, another symbol
// (including a coincident one — only the label's own symbol is exempt),
// an obstacle box (ownship, compass-rose labels, heading box, basemap
// city/airspace labels) or the clip edge. Active/FPL labels are never
// dropped: if every candidate collides they take the least-overlapping
// one. Symbols always draw; only lower-priority labels are dropped.
// Black 1px halo keeps labels legible over the FPL line / terrain.
// Exact label placement is not in the guide/oracle extraction [U].
function placeMapLabels(c,items,syms,obstacles,clip,size,offByKind){
 const dest=activeDest();
 const rank=p=>dest&&p.id===dest.id?0:S.fpl.includes(p.id)?1:
  p.kind==="APT"?(p.towered?2:3):p.kind==="VOR"?4:p.kind==="NDB"?5:6;
 const sorted=[...items].sort((a,b)=>rank(a.p)-rank(b.p)||
  Math.hypot(a.x-(clip[0]+clip[2])/2,a.y-(clip[1]+clip[3])/2)-
  Math.hypot(b.x-(clip[0]+clip[2])/2,b.y-(clip[1]+clip[3])/2));
 const placed=[...(obstacles||[])],drawn=[];
 const overlap=(b,o)=>Math.max(0,Math.min(b[2],o[2])-Math.max(b[0],o[0]))*
  Math.max(0,Math.min(b[3],o[3])-Math.max(b[1],o[1]));
 const hit=(b,pad)=>placed.some(o=>b[0]-pad<o[2]&&b[2]+pad>o[0]&&b[1]-pad<o[3]&&b[3]+pad>o[1]);
 for(const it of sorted){
  const off=(offByKind&&offByKind[it.p.kind])||12,w=txtW(c,it.p.id,size),h=size;
  const dyV=h/2+9,stack=h+3;
  const cands=[[off,0,"l"],[-off,0,"r"],[0,-dyV,"c"],[0,dyV,"c"],
   [off,-dyV+2,"l"],[off,dyV-2,"l"],[-off,-dyV+2,"r"],[-off,dyV-2,"r"],
   [off,-stack,"l"],[off,stack,"l"],[-off,-stack,"r"],[-off,stack,"r"],
   [off,-2*stack,"l"],[off,2*stack,"l"],[-off,-2*stack,"r"],[-off,2*stack,"r"],
   [0,-dyV-stack,"c"],[0,dyV+stack,"c"]];
  let fallback=null;
  for(const[dx,dy,al]of cands){
   const tx=it.x+dx,ty=it.y+dy;
   const x0=al==="l"?tx:al==="r"?tx-w:tx-w/2;
   const b=[x0,ty-h/2,x0+w,ty+h/2];
   if(b[0]<clip[0]+1||b[2]>clip[2]-1||b[1]<clip[1]+1||b[3]>clip[3]-1)continue;
   const symHit=syms.some(s=>s.p!==it.p&&
     b[0]<s.x+s.r&&b[2]>s.x-s.r&&b[1]<s.y+s.r&&b[3]>s.y-s.r);
   if(hit(b,2)||symHit){
    if(rank(it.p)<=1){
     const area=placed.reduce((a,o)=>a+overlap(b,o),0)+
      syms.reduce((a,s)=>s.p===it.p?a:a+overlap(b,[s.x-s.r,s.y-s.r,s.x+s.r,s.y+s.r]),0);
     if(!fallback||area<fallback.area)fallback={tx,ty,al,b,area};
    }
    continue;
   }
   fallback={tx,ty,al,b,area:0};break;
  }
  if(!fallback)continue;
  const{tx,ty,al,b}=fallback;
  // Halo: 4-way outline at map size (knocks out FPL line / rose ring
  // crossing the glyphs), single shadow at inset size (8px muddies).
  if(size>=12)for(const[hx,hy]of[[-1,0],[1,0],[0,-1],[0,1]])
   txt(c,it.p.id,tx+hx,ty+hy,size,C.blk,al);
  else txt(c,it.p.id,tx+1,ty+1,size,C.blk,al);
  txt(c,it.p.id,tx,ty,size,C.w,al);
  placed.push(b);drawn.push({id:it.p.id,box:b});
 }
 return drawn;
}
