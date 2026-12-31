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
const unmarked=s=>typeof s==="string"&&s.includes(MARK)?s.replaceAll(MARK,""):s; // places of one identifier look alike (MARK in state.js)
function txt(c,s,x,y,size,col,align,bold){ s=unmarked(s); // the harness reads the page
 if(typeof globalThis!=="undefined"&&globalThis.__glyphLog)globalThis.__glyphLog.push(String(s));
 if(typeof globalThis!=="undefined"&&globalThis.__glyphColorLog)globalThis.__glyphColorLog.push([String(s),col,size,x,y]);
 glyphText(c,s,x,y,size,col,align,bold); }
function txtW(c,s,size){ return glyphTextWidth(unmarked(s),size); }
function rect(c,x,y,w,h,fill,stroke){if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
function LN(c,x1,y1,x2,y2,col,w){c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function poly(c,pts,fill,stroke,lw){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
 c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||1.5;c.stroke();}}
// Invalid-data red X across a field [App A]: corner to corner.
function redX(c,x,y,w,h){LN(c,x,y,x+w,y+h,C.red,3);LN(c,x+w,y,x,y+h,C.red,3);}
const FAIL_BG="#361B1B"; // the dark red under a large X [guide p. 592-593]
// The words down a failed tape, side by side: [word, x] about the line y
function failWords(c,y,words){for(const[w,x]of words)[...w].forEach((ch,i)=>{if(ch!==" ")txt(c,ch,x,y+(i-(w.length-1)/2)*22,17,C.yel,"c");});}
// What GPS gives is yellow while it is reckoned [guide p. 78, 284]
const gpsCol=col=>drOn()?C.yel:col;
// Heading data invalid: AHRS (magnetometer loses power with it) or GMU 44.
function hdgFail(){return failOn("ahrs")||failOn("magnetometer");}
// GPS track still available for HSI Track Mode [guide Heading Failure Modes]
function trkAvail(){return !gpsLost()&&S.gs>0;}
// A tick or a pitch line: solid, 2 px [guide Fig 2-3, 2-4].
function tick(c,x1,x2,y){rect(c,x1,y-1,x2-x1,2,C.w);}
//==SVT==
// Without WebGL or the terrain data (app/svt.js) the DA40 has SVT-lite.
// Synthetic Vision, SVT-lite [DA40 Cockpit Ref p.51; Pilot's Guide
// 190-00592 sec.8.1]: flat ground plane (no DEM in this trainer - the
// real SVS drapes a 9 arc-second terrain database), 1 arc-minute
// true-north lat/lon gridlines on the ground, zero pitch line, horizon
// heading marks, green flight path marker, runway highlighting and
// airport signs. DA40 only (aircraft.js svt flag); PATHWAYS not built.
// Camera basis in ENU (nm): forward/right/up from heading, pitch, roll.
// Focal length 389.24 px = the pitch ladder's, so SVT and ladder agree.
function svtBasis(){const h=trueHdg()*Math.PI/180,p=S.pitch*Math.PI/180,r=S.roll*Math.PI/180;
 const f0=[Math.sin(h),Math.cos(h),0],r0=[Math.cos(h),-Math.sin(h),0];
 const f=[f0[0]*Math.cos(p),f0[1]*Math.cos(p),Math.sin(p)];
 const u1=[-f0[0]*Math.sin(p),-f0[1]*Math.sin(p),Math.cos(p)];
 const rt=[r0[0]*Math.cos(r)-u1[0]*Math.sin(r),r0[1]*Math.cos(r)-u1[1]*Math.sin(r),-u1[2]*Math.sin(r)];
 const up=[r0[0]*Math.sin(r)+u1[0]*Math.cos(r),r0[1]*Math.sin(r)+u1[1]*Math.cos(r),u1[2]*Math.cos(r)];
 return{f,rt,up};}
// Project an ENU point (nm, relative aircraft, z up) -> [x,y] field px,
// or null behind the camera.
function svtProject(pt,B){B=B||svtBasis();const z=dot3(pt,B.f);if(z<0.02)return null;
 return[460+389.24*dot3(pt,B.rt)/z,228-389.24*dot3(pt,B.up)/z];}
// Ground-plane point at lat/lon: z = -(height above flat ground plane).
function svtGroundPt(lat,lon,aglFt){const k=Math.cos(S.lat*Math.PI/180);
 return[(lon-S.lon)*60*k,(lat-S.lat)*60,-Math.max(aglFt,30)/6076];}
function svtAgl(){const d=activeDest(),g=(d&&d.kind==="APT"&&d.elev)||200;
 return Math.max(S.altTrue-g,30);}
function drawSvt(c){
 const B=svtBasis(),agl=svtAgl(),R=16; // grid extent nm
 // Ground: flat plane below the horizon line (drawn over brown ground).
 c.save();c.beginPath();c.rect(0,0,1024,686);c.clip();
 c.translate(460,228);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 const gg=c.createLinearGradient(0,0,0,420);
 gg.addColorStop(0,"#3E5A2A");gg.addColorStop(1,"#22331A"); // topo greens [U]
 c.fillStyle=gg;c.fillRect(-900,0,1800,900);
 c.restore();
 // Gridlines: lat every 1' (=1 nm), lon every 1' true-north oriented.
 c.save();c.beginPath();c.rect(0,0,1024,686);c.clip();
 c.strokeStyle="rgba(255,255,255,0.35)";c.lineWidth=1;
 const lat0=Math.ceil((S.lat-R/60)*60)/60,lon0=Math.ceil((S.lon-R/40)*60)/60;
 const seg=(a,b)=>{const p=svtProject(a,B),q=svtProject(b,B);
  if(p&&q){c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();}};
 for(let la=lat0;la<S.lat+R/60;la+=1/60)
  for(let lo=S.lon-R/40;lo<S.lon+R/40;lo+=2/60)
   seg(svtGroundPt(la,lo,agl),svtGroundPt(la,lo+2/60,agl));
 for(let lo=lon0;lo<S.lon+R/40;lo+=1/60)
  for(let la=S.lat-R/60;la<S.lat+R/60;la+=2/60)
   seg(svtGroundPt(la,lo,agl),svtGroundPt(la+2/60,lo,agl));
 // Runway highlight: destination/approach airport, longest runway [NASR].
 const d=activeDest();
 if(d&&d.kind==="APT"&&d.rwy){const m=/(\d{2})[LCR]?\/\d{2}[LCR]?\s+(\d+)FT/.exec(d.rwy);
  if(m){const hd=(+m[1]*10+S.magvar)*Math.PI/180,len=+m[2]/6076,wid=100/6076;
   const ctr=svtGroundPt(d.lat,d.lon,S.altTrue-(d.elev||0));
   const ax=[Math.sin(hd),Math.cos(hd)],px=[Math.cos(hd),-Math.sin(hd)];
   const corner=(a,b)=>[ctr[0]+ax[0]*a+px[0]*b,ctr[1]+ax[1]*a+px[1]*b,ctr[2]];
   const pts=[corner(-len/2,-wid/2),corner(len/2,-wid/2),corner(len/2,wid/2),corner(-len/2,wid/2)]
    .map(p=>svtProject(p,B));
   if(pts.every(Boolean)){poly(c,pts,"rgba(200,200,200,0.85)",C.w,2);
    const mid=svtProject(ctr,B);
    if(mid)txt(c,d.id+" "+m[1],mid[0],mid[1]-14,17,C.w,"c",true);}}}
 // Airport signs: nearest airports ahead, signpost + ident.
 if(S.pfd.svt.signs&&typeof WPTS!=="undefined"){
  const near=WPTS.filter(w=>w.kind==="APT")
   .map(w=>({w,dis:distNm({lat:S.lat,lon:S.lon},w)}))
   .filter(o=>o.dis>0.5&&o.dis<12).sort((a,b)=>a.dis-b.dis).slice(0,5);
  for(const{w}of near){const base=svtProject(svtGroundPt(w.lat,w.lon,S.altTrue-(w.elev||0)),B);
   if(!base||base[0]<0||base[0]>1024||base[1]<0||base[1]>686)continue;
   LN(c,base[0],base[1],base[0],base[1]-26,C.w,2);
   const tw=txtW(c,w.id,14)+8;rect(c,base[0]-tw/2,base[1]-46,tw,20,"#00573F",C.w);
   txt(c,w.id,base[0],base[1]-36,14,C.w,"c");}}
 c.restore();
 // Zero pitch line: white, full width, always with SVS [guide 8.1].
 c.save();c.translate(460,228);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));tick(c,-900,900,0);c.restore();
 // Horizon heading marks just above the zero pitch line [HRZN HDG].
 if(S.pfd.svt.hrzn)for(let a=0;a<360;a+=10){
  const m=a-navTrue(),rel=((m-S.hdg+900)%360)-180;if(Math.abs(rel)>55)continue;
  const t=(m+S.magvar)*Math.PI/180,dir=[Math.sin(t),Math.cos(t),0];
  const z=dot3(dir,B.f);if(z<0.2)continue;
  const x=460+389.24*dot3(dir,B.rt)/z,y=228-389.24*dot3(dir,B.up)/z;
  LN(c,x,y,x,y-12,C.w,2);
  if(a%30===0)txt(c,String(a===0?36:a/10).padStart(2,"0"),x,y-22,14,C.w,"c");}
 // Flight path marker: green circle + fins, velocity vector [guide 8.1].
 if(S.gs>20){const gam=Math.atan2(S.vs,S.gs*101.27),tr=trueTrk()*Math.PI/180;
  const dir=[Math.sin(tr)*Math.cos(gam),Math.cos(tr)*Math.cos(gam),Math.sin(gam)];
  const z=dot3(dir,B.f);
  if(z>0.2){const x=460+389.24*dot3(dir,B.rt)/z,y=228-389.24*dot3(dir,B.up)/z;
   c.strokeStyle=C.grn;c.lineWidth=3;c.beginPath();c.arc(x,y,11,0,7);c.stroke();
   LN(c,x-11,y,x-26,y,C.grn,3);LN(c,x+11,y,x+26,y,C.grn,3);LN(c,x,y-11,x,y-24,C.grn,3);}}
}
//==TOPBAR==
/* Navigation status box [guide p. 138-139, Fig 2-2, 5-1]: the active leg or
   the Direct-To, then distance and bearing to the next waypoint. */
// Direct-to: a thin D, a thick shaft through it and a solid head, 23 by 15
// px [guide p. 139]. y is its middle.
function directTo(c,x,y,col){
 c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x+5,y-6.5);c.lineTo(x+8,y-6.5);
 c.quadraticCurveTo(x+12,y-6,x+12,y);c.quadraticCurveTo(x+12,y+6,x+8,y+6.5);c.lineTo(x+5,y+6.5);c.closePath();c.stroke();
 rect(c,x,y-2,16,4,col);poly(c,[[x+16,y-7.5],[x+23,y],[x+16,y+7.5]],col);}
// The leg in the Navigation Status Box: names, their size, and the symbol between them
function navParts(d){ const L=aprLoaded(),i=S.fplActive,hold=S.hold&&S.hold.active,vtf=S.proc.vtf&&L,o=obsCourse(),from=!o&&!S.directTo&&!vtf&&!hold&&i+1<S.fpl.length?i:-1,to=S.fpl.indexOf(d.par||d.id,from<0?0:from+1),parts=[];
 const name=(id,k)=>{parts.push([id+(ptkAt(k)&&!/-p$/.test(id)?"-p":""),20]);if(legRole(k))parts.push([legRole(k),14]);};
 if(from>=0)name(S.fpl[from],from); if(o&&o.on)parts.push(["obs",20],[navAng((o.crs)),20]); // and a Direct-to after it [guide Fig 2-26]
 parts.push([hold?S.hold.pt!=null?"PT":"HOLD":o&&o.on?"ARROW":o?"DTO":vtf?"vtf":from>=0?arcNow()?arcNow().s<0?"ARCL":"ARCR":"ARROW":"DTO",0]);name(d.id,to); return parts; }
function drawNavStatus(c,d,dis,brg){
 LN(c,542.5,0,542.5,27,C.w,1);
 const km=S.setup.disSpd==="KM/KPH";
 const turn=turnPrompt();
 if(turn){const tw=txtW(c,turn,17);rect(c,403-Math.min(136,tw/2+6),3,Math.min(272,tw+12),22,C.w);txt(c,turn,403,14.5,17,C.blk,"c");} // [guide Fig 5-122]
 else if(d){const parts=navParts(d);
  const wide=([t,p])=>p?txtW(c,t,p):t==="vtf"?txtW(c,t,17):t==="HOLD"||t==="PT"?34:t==="DTO"?23:25;
  let x=Math.round(403-(parts.reduce((s,p)=>s+wide(p)+7,0)-7)/2);
  for(const p of parts){const[t,pix]=p,w=wide(p);
   if(pix)txt(c,t,x,pix===20?14:17,pix,C.mag);
   else if(t==="vtf")txt(c,t,x,15,17,C.mag);
   else if(t==="HOLD"){const s=S.hold.turn==="LEFT"?-1:1,y=14-6*s; // the inbound line with its fix, the turns below it to the right, above it to the left [guide p. 139]
    LN(c,x,y,x+34,y,C.mag,2);c.beginPath();c.moveTo(x+8,y);c.quadraticCurveTo(x+1,y+6*s,x+8,y+12*s);c.lineTo(x+26,y+12*s);c.quadraticCurveTo(x+33,y+6*s,x+26,y);c.stroke();c.fillStyle=C.blk;c.beginPath();c.arc(x+25,y,2.5,0,7);c.fill();c.stroke();}
   else if(t==="PT"){const s=S.hold.turn==="LEFT"?-1:1,y=14+6*s; // out from the fix, up and around to the right, down and around to the left [guide p. 139]
    LN(c,x,y,x+34,y,C.mag,2);c.beginPath();c.moveTo(x+17,y);c.lineTo(x+24,y-9*s);c.quadraticCurveTo(x+29,y-14*s,x+31,y-8*s);c.quadraticCurveTo(x+32,y-3*s,x+28,y);c.stroke();c.fillStyle=C.blk;c.beginPath();c.arc(x+5,y,2.5,0,7);c.fill();c.stroke();}
   else if(t==="ARCR"||t==="ARCL"){const s=t==="ARCL"?-1:1,y=14.5; // up and over to the right, down and under to the left [guide p. 139]
    c.strokeStyle=C.mag;c.lineWidth=4;c.beginPath();c.moveTo(x+1,y+3*s);c.quadraticCurveTo(x+4,y-6*s,x+11,y-5*s);c.quadraticCurveTo(x+17,y-5*s,x+18.5,y+1*s);c.stroke();poly(c,[[x+12,y],[x+25,y],[x+18.5,y+8*s]],C.mag);}
   else if(t==="DTO")directTo(c,x,14.5,C.mag);
   else{rect(c,x,12,18,5,C.mag);poly(c,[[x+18,8],[x+25,14.5],[x+18,21]],C.mag);}
   x+=Math.ceil(w)+7;}}
 // "TOD within 1 minute" annunciates here, in place of DIS/BRG [guide 5.1]
 {const m=vnvPrompt();if(m){rect(c,546,4,211,20,C.w);txt(c,m,651.5,14.5,17,C.blk,"c");return;}} // and "BOD within 1 minute" [guide Fig 5-139]
 const no=noPos(),mag=gpsCol(C.mag);if(no)d=null;
 const v=d&&d.kind!=="MAN"?U.dis(dis).replace(/NM|KM/,""):"__._",u=km?"KM":"NM",w=txtW(c,v,20);
 txt(c,"DIS",549,17,14,C.w);txt(c,v,586,14,20,mag);txt(c,u,586+Math.ceil(w)+1,17,14,mag);
 txt(c,"BRG",669,17,14,C.w);txt(c,d?navAng((brg)):"___°",702,14,20,mag);}
// Frequency Transfer Arrow: one per side, beside the tuning box [guide p101, Fig 4-1]
function transferArrow(c,x,y){rect(c,x-7,y-1,14,2,C.cyn);
 for(const d of[-1,1])poly(c,[[x+d*9,y],[x+d*4,y-5],[x+d*4,y+5]],C.cyn);}
// VPTH flashes for the last minute before the path, until the descent is acknowledged [guide p. 451]
function vpthFlashing(){const a=S.afcs,c=vnvCalc();return a.pitchArmed==="VPTH"&&!vnvAcked()&&["ALT","ALTS"].includes(a.pitchCoupled)&&!!c&&c.timeToTod>0&&c.timeToTod<=1/60;}
// The armed pitch modes: the altitude to be captured, then VPTH, or /V behind GP or GS. In
// altitude hold there is none to capture yet [guide Fig 7-10, 7-13, 7-14, p. 475-476]
function pitchArmedShown(){const a=S.afcs,m=a.pitchCoupled,on=S.vnv.on,next=m==="ALTV"&&on&&S.vnv.active&&vnvPath().some(r=>r.set!=null&&r.i>on.i),v=a.pitchArmed==="VPTH"||next;
 return[a.pitchArmed!=="VPTH"?a.pitchArmed||a.pitchArmedV:m==="ALTS"||m==="ALTV"?"ALT":m==="ALT"?"":a.pitchArmedV,v?a.pitchArmed2?a.pitchArmed2+"/V":"VPTH":a.pitchArmed2].filter(Boolean);}
const fdBarsShown=()=>S.pitch<=30&&S.pitch>=-20&&Math.abs(S.roll)<=65; // [guide p. 443]
if(typeof globalThis!=="undefined")Object.assign(globalThis,{fdBarsShown,rollModeText,vpthFlashing,pitchArmedShown});
function drawTopBar(c,unit,title){
 // Radio geometry extracted: NAV standby left (boxed, right-anchor x116),
 // active right (x217); COM active left (x853), standby right (boxed, x977);
 // labels pix14 centres y18/42, freq pix20 centres y15/39.
 rect(c,0,0,1024,56,C.panel);
 const f=(v,d)=>v==null?"":v.toFixed(d),known=r=>r.some(x=>x.s!=null);
 // Standby white (boxed), swap glyph pix14, active white / green when the
 // CDI's NAV receiver (audit topbar #11); ident cap12 at x220 in active
 // colour when the active freq matches a known VOR (#12, handler x [U]).
 // NAV and COM each keep their own tuning-focus box (prototype shows both).
 const navSel=S.navSel||(S.cdiSource==="GPS"?0:navIdx(S.cdiSource)+1), // CDI source, none on GPS [guide p113]
       tuneNav=S.tuneNav||(S.tune.startsWith("NAV")?S.tune:"NAV1"),
       tuneCom=S.tuneCom||(S.tune.startsWith("COM")?S.tune:"COM1");
 const dead=k=>[1,2].map(i=>failOn("gia"+i)||failOn(k+i)||unitLost(i)),nd=dead("nav"),cd=dead("com"); // no frequencies either [guide p. 592]
 for(let i=0;i<2;i++){const y=i?39:15,ly=i?42:18,acol=navSel===i+1?C.grn:C.w;
  txt(c,"NAV"+(i+1),5,ly,14,C.w);if(nd[i])continue;txt(c,f(S.nav[i].s,2),116,y,20,C.w,"r");
  txt(c,f(S.nav[i].a,2),217,y,20,acol,"r");
  const idn=vorOn(S.nav[i].a,130); // no VOR is received farther [AIM 1-1-8]
  if(idn)txt(c,idn.id,220,ly,14,acol);}
 if(known(S.nav)&&!nd[tuneNav==="NAV1"?0:1]){rect(c,42,tuneNav==="NAV1"?4:28,76,24,null,C.cyn);transferArrow(c,128,tuneNav==="NAV1"?16:40);}
 nd.forEach((x,i)=>x&&redX(c,3,i?30:3,257,23));
 for(let i=0;i<2;i++){const y=i?39:15,ly=i?42:18;
  txt(c,"COM"+(i+1),1019,ly,14,C.w,"r");if(cd[i])continue;
  txt(c,f(S.com[i].a,3),853,y,20,S.audio&&S.audio.mic===i+1?C.grn:C.w,"r"); // green = COM selected for transmit on the audio panel [guide sec.4]
  txt(c,f(S.com[i].s,3),977,y,20,C.w,"r");}
 if(known(S.com)&&!cd[tuneCom==="COM1"?0:1]){rect(c,889,tuneCom==="COM1"?4:28,90,24,null,C.cyn);transferArrow(c,868,tuneCom==="COM1"?16:40);}
 cd.forEach((x,i)=>x&&redX(c,764,i?30:3,257,23));
 const d=activeDest(),to=measured("to"),dis=to?to.dis:legLeft(),brg=to?to.brg:d?brgTo({lat:S.lat,lon:S.lon},d):0;
 if(unit==="MFD"){
  // MFD data bar [guide p. 139]: a white label, the value beside it, its unit in small letters.
  // Labels x268+123i [E]; a long value is pressed together, short of the next label.
  [S.setup.db1,S.setup.db2,S.setup.db3,S.setup.db4].forEach((k,i)=>{const x=302+123*i;
   txt(c,k,268+123*i,17,14,C.w);const[,v,u]=/^(.*?)([A-Z][A-Z/ ]*)?$/.exec(dataBarValue(k)),wv=txtW(c,v,20),w=u?wv+1+txtW(c,u,14):wv;
   c.save();c.translate(x,0);if(w>85)c.scale(85/w,1);const mag=["DTK","TAS"].includes(k)?C.mag:gpsCol(C.mag);txt(c,v,0,14,20,mag);if(u)txt(c,u,wv+1,17,14,mag);c.restore();});
  txt(c,title||"NAVIGATION MAP",512,40.5,17,C.cyn,"c");
 }else{
  drawNavStatus(c,d,dis,brg);
  // Scoreboard: separators x389.5/480.5; roll armed x270 white, coupled
  // centred x358 green, AP x395, YD x451, pitch coupled centred x511,
  // pitch ref right x626 + small unit, armed x640/x703 white. Centre y41.
  LN(c,389.5,27,389.5,56,C.w,1);LN(c,480.5,27,480.5,56,C.w,1);
  const a=S.afcs;
  const ann=rollModeText;
  if(a.rollArmed)txt(c,ann(a.rollArmed),270,41,20,C.w);
  // Lost mode: black on yellow in its field, flashing [guide Fig 7-4]
  const lost=(m,x)=>{if(Math.floor(S.time*2)%2)return;const w=txtW(c,m,20)+6;rect(c,x-w/2,31,w,21,C.yel);txt(c,m,x,41,20,C.blk,"c");};
  // Active mode: green, and black on green flashing after an automatic change [guide p443, Fig 7-6]
  const active=(m,x,auto)=>{const on=m===auto&&Math.floor(S.time*2)%2===0,w=txtW(c,m,20)+4;
   if(on)rect(c,x-w/2,31,w,21,C.grn);txt(c,m,x,41,20,on?C.blk:C.grn,"c");};
  if(a.rollLost)lost(ann(a.rollLost),358);else if(a.rollCoupled)active(ann(a.rollCoupled),358,a.rollAuto);
  if(a.cws&&a.ap)txt(c,"CWS",395,41,20,C.w); // white CWS replaces AP while held [guide sec.7]
  else if(a.ap)txt(c,"AP",395,41,20,C.grn);
  else if(apAlert()&&Math.floor(S.time*2)%2===0){const auto=apAlert()==="auto"; // black on yellow, or white on red [guide Fig 7-28, 7-29]; empty with the flight director alone [Fig 7-40]
   rect(c,393,31,txtW(c,"AP",20)+4,21,auto?C.red:C.yel);txt(c,"AP",395,41,20,auto?C.w:C.blk);}
  if(a.yd)txt(c,"YD",451,41,20,C.grn);
  if(a.pitchLost)lost(a.pitchLost,511);else if(a.pitchCoupled)active(a.pitchCoupled,511,a.pitchAuto);
  let ref=null,unit2="";
  if(a.pitchCoupled==="VS"&&a.vsRef!=null){ref=Math.abs(a.vsRef);unit2="FPM";}
  else if(a.pitchCoupled==="FLC"){ref=S.iasBug;unit2="KT";} // FLC ref = IAS bug
  else if(["ALT","ALTS","ALTV"].includes(a.pitchCoupled)){ref=a.altRef;unit2="FT";} // altitude reference beside ALT/ALTS/ALTV [guide p444, 446, ALTV]
  if(ref!=null){txt(c,ref,603,41,20,C.grn,"r");txt(c,unit2,602,44,14,C.grn);
   if(unit2==="FPM"&&a.vsRef){const x=594-txtW(c,ref,20),d=Math.sign(a.vsRef); // up or down arrow, 11 by 18 [guide Fig 7-8]
    poly(c,[[x,41-9*d],[x+5.5,41-3.5*d],[x+1.5,41-3.5*d],[x+1.5,41+9*d],[x-1.5,41+9*d],[x-1.5,41-3.5*d],[x-5.5,41-3.5*d]],C.grn);}}
  // Armed pitch modes, white: VPTH ("/V" when GP/GS is concurrently
  // armed), the ALTV/ALTS capture under it, then GP/GS [guide 7.3].
  {const ackFlash=vpthFlashing();
   const armed=pitchArmedShown();
   let x=640; armed.forEach((m,i)=>{
    const inv=ackFlash&&/V$|^VPTH$/.test(m)&&Math.floor(S.time*2)%2===0; // black on white [guide Fig 7-11]
    if(inv)rect(c,x-2,31,txtW(c,m,20)+4,21,C.w);txt(c,m,x,41,20,inv?C.blk:C.w);
    x+=txtW(c,m,20)+10;});}
  // AFCS status, above the airspeed and the attitude: one at a time, white on red [guide p. 483, Fig 7-40, Table 7-5]
  {const p=failOn("afcsPitch"),r=failOn("afcsRoll"),m=p&&r?"AFCS":p?"PTCH":r?"ROLL":"";
   if(m){const w=txtW(c,m,20)+8;rect(c,250,67,w,22,C.red);rect(c,250,67,w,22,null,C.w);txt(c,m,250+w/2,78,20,C.w,"c");}}
  if(S.afcs.pft)txt(c,"PFT",270,41,17,C.yel,"c");
  if(S.afcs.maxspd)txt(c,"MAXSPD",640,41,17,C.yel,"c");
 }
 LN(c,263.5,0,263.5,56,C.w,1);LN(c,760.5,0,760.5,56,C.w,1);
 LN(c,264,28.5,760,28.5,C.w,1);LN(c,0,55.5,1024,55.5,C.w,1);
}
//==ATTITUDE==
// The roll scale and its pointer, turned by the bank
function drawRollScale(c,cx,hor,roll){
 // Roll indicator: arc r188.4, ticks +-10/20/45 len13.5, +-30/60 len26.9
 // outward, no 0 tick, all 2 px [guide Fig 2-4]. Arc/ticks/outer caret
 // rotate with roll; pointer/slip fixed.
 c.save();c.translate(cx,hor);c.rotate(-roll*Math.PI/180);
 c.strokeStyle=C.w;c.lineWidth=2;c.lineJoin="round";c.beginPath();
 const end=[-60,60].map(a=>[Math.sin(a*Math.PI/180)*215.3,-Math.cos(a*Math.PI/180)*215.3]);
 c.moveTo(...end[0]);c.arc(0,0,188.4,Math.PI*(-150/180),Math.PI*(-30/180));c.lineTo(...end[1]);c.stroke();
 for(const[a,L]of[[-45,13.5],[-30,26.9],[-20,13.5],[-10,13.5],[10,13.5],[20,13.5],[30,26.9],[45,13.5]]){
  const ux=Math.sin(a*Math.PI/180),uy=-Math.cos(a*Math.PI/180);
  LN(c,ux*188.4,uy*188.4,ux*(188.4+L),uy*(188.4+L),C.w,2);}
 // Roll pointers and slip bar: plain white, no outline [guide Fig 2-4]
 poly(c,[[-10.4,-210.8],[10.4,-210.8],[0,-190.4]],C.w);
 c.restore();
}
// The airplane: marks at the wing tips, then the wings over the command bars.
// A texture may say where it goes (quad), else the prototype's place.
const quadAt=(im,def)=>(im&&im.quad)||def,SYMBOL_QUAD=[-100.44,0,200.88,43.95];
function drawWings(c,cx,hor){ if(!(IM.side&&IM.side.naturalWidth))return false; const q=quadAt(IM.side,[-200.9,-6.15,80.4,12.3]);
 c.save();c.imageSmoothingEnabled=true;c.drawImage(IM.side,cx+q[0],hor+q[1],q[2],q[3]);
 c.translate(cx-q[0],0);c.scale(-1,1);c.drawImage(IM.side,0,hor+q[1],q[2],q[3]);c.restore();return true; }
function drawSymbol(c,cx,hor){ const q=quadAt(IM.center,SYMBOL_QUAD);
 c.save();c.imageSmoothingEnabled=true;if(IM.center&&IM.center.naturalWidth!==0)c.drawImage(IM.center,cx+q[0],hor+q[1],q[2],q[3]);c.restore(); }
function drawAttitude(c){
 const cx=460,hor=228;
 if(failOn("ahrs")){ // no sky nor ground: the roll scale and the airplane on dark red, crossed out [guide p. 592-593]
  rect(c,285,0,350,337,FAIL_BG);drawRollScale(c,cx,hor,0);redX(c,285,0,350,337);
  txt(c,"ATTITUDE FAIL",cx,179,20,C.yel,"c");drawWings(c,cx,hor);drawSymbol(c,cx,hor);return;}
 c.save();c.beginPath();c.rect(0,0,1024,686);c.clip();
 // Sky/ground + ladder rotate with roll; pitch offset 389.24*tan(pitch).
 c.save();c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 const sv=svtFull(); // with SVT terrain is drawn over this, on a larger scale
 c.translate(0,(sv?SVT_F:389.24)*Math.tan(S.pitch*Math.PI/180));
 // Sky [E]: flat #004CFF above hor-157, gradient to #4C66E5 at the horizon.
 const g=c.createLinearGradient(0,-157,0,0);
 g.addColorStop(0,"#004CFF");g.addColorStop(1,"#4C66E5");
 c.fillStyle="#004CFF";c.fillRect(-900,-900,1800,900); // under the gradient: no seam
 c.fillStyle=g;c.fillRect(-900,-157,1800,157);
 rect(c,-900,0,1800,900,sv?"#4C66E5":C.gnd);
 c.restore();
 if(sv)svtDraw(c);else if(svtLite())drawSvt(c);
 // Pitch ladder [E]: y=-389.24*tan(d), half=52.3*factor/cos(d), gradient
 // strips, labels at x+-68/cos(d); scissor clip 260x260 at (330,78) FIELD
 // coords (screen-fixed, does not pitch/roll with the ladder).
 c.save();c.beginPath();c.rect(330,78,260,260);c.clip();
 c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 if(!sv)c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 // Declutter at pitch +30/-20 or bank 65 [guide]: ladder 10s only.
 const declutter=S.pitch>=30||S.pitch<=-20||Math.abs(S.roll)>=65;
 for(let d=-80;d<=80;d+=2.5){if(!d)continue;if(declutter&&Math.abs(d)%10!==0)continue;
  if(sv&&Math.abs(d-S.pitch)>40)continue;
  const rad=d*Math.PI/180,y=sv?-SVT_F*Math.tan((d-S.pitch)*Math.PI/180):-389.24*Math.tan(rad); // SVT: 10 degrees up, 7.5 down in view [guide p. 489]
  if(y<-320||y>320)continue;
  const factor=(Math.abs(d)%10===0)?1:(Math.abs(d)%5===0)?0.5:0.25;
  const half=52.3*factor/(sv?1:Math.cos(rad));
  tick(c,-half,half,y);
  if(Math.abs(d)%10===0&&Math.abs(d)<=80){const off=68/(sv?1:Math.cos(rad)),w=20.9/(sv?1:Math.cos(rad));
   const V={10:1.0,20:.8867,30:.7734,40:.6602,50:.5469,60:.4336,70:.3203,80:.2070};
   const sy=(1-V[Math.abs(d)])*256;
   for(const sg of[-1,1])texQuad(c,IM.hrznLabels,sg*off-w/2,y-13.1,w,26.2,{sx:0,sy:sy,sw:32,sh:29});}
  if(sv&&Math.abs(d)===5)for(const sg of[-1,1])texQuad(c,IM.hrznLabels,sg*42-5.2,y-13.1,10.4,26.2,{sx:0,sy:(1-.5469)*256,sw:16,sh:29});} // and the 5s [guide Fig 8-3]
 c.restore();
 // Unusual-attitude chevrons [guide]: nose-high 50 / nose-low -30,
 // pointing toward the horizon.
 if(S.pitch>=50||S.pitch<=-30){const dir=S.pitch>=50?1:-1;
  for(const dy of[-46,46]){const y=hor+dy;
   poly(c,[[cx-34,y-14*dir],[cx,y+14*dir],[cx+34,y-14*dir],[cx+34,y-2*dir],[cx,y+26*dir],[cx-34,y-2*dir]],C.w);}}
 // Horizon line: full width, 2 px [guide Fig 2-4], unclipped.
 if(!sv){c.save();c.translate(cx,hor);c.rotate(-S.roll*Math.PI/180);
 c.translate(0,389.24*Math.tan(S.pitch*Math.PI/180));
 tick(c,-900,900,0);
 c.restore();}
 drawRollScale(c,cx,hor,S.roll);
 // Inner pointer and slip bar don't turn with roll
 const sx=cx+clamp(S.slip,-1,1)*40;
 poly(c,[[cx,hor-187.6],[cx+10.4,hor-167.2],[cx-10.4,hor-167.2]],C.w);
 poly(c,[[sx-12.5,hor-163.2],[sx+12.5,hor-163.2],[sx+15.3,hor-157.4],[sx-15.3,hor-157.4]],C.w);
 // Single-cue motion [E fd_geometry s3.2]: pitch error (clamp +-15) moves
 // cue UP 389.24*tan(Perr), roll error (clamp +-20) rotates cue about the
 // apex midpoint (460,228). No horizontal translation.
 if(drawWings(c,cx,hor)){
  const fd=fdCommands(),fq=quadAt(IM.fd,SYMBOL_QUAD);
  if(S.afcs.fd&&fdBarsShown()){const perr=clamp(fd.pitchCmd-S.pitch,-15,15),
    rerr=clamp(fd.rollCmd-S.roll,-20,20),
    fdy=-389.24*Math.tan(perr*Math.PI/180);
   if(S.pfd.fdFormat==="XPOINTR"){ // cross-pointer: vertical+horizontal bars [guide]
    c.save();c.translate(cx,hor);LN(c,rerr*4,-70,rerr*4,70,C.mag,4);LN(c,-90,fdy,90,fdy,C.mag,4);c.restore();}
   else{c.save();c.imageSmoothingEnabled=true;c.translate(cx,hor+fdy);c.rotate(rerr*Math.PI/180);
    c.drawImage(IM.fd,...fq);c.restore();}}
  drawSymbol(c,cx,hor);}
 if(sv)svtFpm(c);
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
function rollDigits(c,digits,size,right,y,lineH,x,top,w,h,col=C.w){
 c.save();c.beginPath();c.rect(x,top,w,h);c.clip();
 for(const[t,at]of digits)txt(c,t,right,y-at*lineH,size,col,"r");c.restore();}
//==TAPES==
// VNV chevron: open, its point at x on the left [guide Fig 2-11, 5-137, 7-11]
function chevron(c,x,y,w){c.save();c.lineJoin="miter";for(const[col,lw]of[[C.blk,6],[C.mag,3.5]]){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(x+w,y-11.5);c.lineTo(x,y);c.lineTo(x+w,y+11.5);c.stroke();}c.restore();}
// Tape bug: a cyan block from x to x+w, notched on the side the pointer comes
// from (d=1 left, -1 right), so the pointer's tip sits in it [guide Fig 2-1, 7-8, 7-9].
function tapeBug(c,x,y,w,h,d,n,tip){const a=d>0?x:x+w,b=d>0?x+w:x;
 poly(c,[[a,y-h],[b,y-h],[b,y+h],[a,y+h],[a,y+n],[tip,y],[a,y-n]],C.cyn);}
// A speed with its unit on a smaller letter, same baseline, right edge at x.
function valKt(c,v,x,y,col){txt(c,"KT",x,y+1.5,14,col,"r");txt(c,v,x-txtW(c,"KT",14)-1,y,17,col,"r");}
let _prevIas=null,_prevT=0,_iasAccel=0; // ASI trend accel estimate (kt/s)
// The color of the trend vector's arrowhead, and where it is for the harness
const TURN_TIP=e=>{if(typeof globalThis!=="undefined"&&"__turnTip"in globalThis)globalThis.__turnTip=e;return"rgba(255,0,255,0.85)";};
function drawTapes(c){
 const cyT=228.5;
 // ASI x153-240 y57-400 span60kt/343px; bands x229 w9 (acft().asi).
 (function(){const slow=S.ias<20,ias=slow?20:S.ias,yv=v=>cyT-(v-ias)*5.7167,tas=()=>{rect(c,153,400,87,27,C.blk,C.w);txt(c,"TAS",196.5,413.5,14,C.yel,"c");redX(c,153,400,87,27);};
  if(failOn("adc")){rect(c,153,57,87,343,FAIL_BG,C.w);for(let y=cyT-5.5*28.6;y<400;y+=28.6)tick(c,229,238,y); // its marks alone [guide p. 592-593]
   redX(c,153,57,87,343);failWords(c,cyT,[["AIRSPEED",181],["FAIL",210]]);tas();return;}
  rect(c,153,57,87,343,C.tapeBg,C.w);
  c.save();c.beginPath();c.rect(155,59,90,338);c.clip();
  const band=(lo,hi,x,w,col)=>{const y1=yv(hi),y2=yv(lo);rect(c,x,y1,w,y2-y1,col);};
  const{red,low,white,green,yellow}=acft().asi,top=yv(yellow[1]);
  // barber-pole above yellow redrawn: red/white diagonal tiles x229 w9
  if(top>57){c.save();c.beginPath();c.rect(229,57,9,top-57);c.clip();
   rect(c,229,57,9,top-57,C.w);c.fillStyle=C.red;
   for(let y=57-18;y<top;y+=18){c.beginPath();c.moveTo(229,y+9);
    c.lineTo(238,y);c.lineTo(238,y+9);c.lineTo(229,y+18);c.closePath();c.fill();}
   c.restore();}
  band(...yellow,229,9,C.yel);band(white[1],green[1],229,9,"#008000");band(...white,229,9,C.w);
  band(green[0],white[1],233.5,4.5,"#008000");if(low)band(...low,229,9,C.yel);band(...red,229,9,C.red);
  for(let v=Math.max(20,Math.ceil((ias-32)/5)*5);v<=ias+32;v+=5){ // from 20 knots [guide p. 50]
   const y=yv(v);if(y<52||y>405)continue;
   if(v%10===0){tick(c,221,238,y);txt(c,v,213,y,20,"rgba(229,229,229,0.898)","r");}
   else tick(c,229,238,y);}
  const flc=S.afcs.pitchCoupled==="FLC"&&S.iasBug!=null; // Airspeed Reference: with FLC only [guide p. 449]
  if(flc)tapeBug(c,229,clamp(yv(S.iasBug),59,397),11,10,1,6,236);
  c.restore();
  // Speed trend [E audit tapes #32]: magenta x240-245 outside right border,
  // white outline, centre -> y(ias+6*accel), gated ias>20.
  let accel=_iasAccel;
  {const now=(typeof performance!=="undefined"?performance.now():0)/1000;
   if(_prevIas!=null&&now-_prevT>0.1&&now-_prevT<2){
    const inst=(S.ias-_prevIas)/(now-_prevT);
    _iasAccel+=(inst-_iasAccel)*Math.min(1,(now-_prevT)*2);
    _prevIas=S.ias;_prevT=now;}
   else if(_prevIas==null){_prevIas=S.ias;_prevT=now;}
   accel=measured("iasTrend")??_iasAccel;
   if(S.ias>20&&Math.abs(accel)>0.15){
    const ty=clamp(yv(S.ias+6*accel),59,398);
    rect(c,240,Math.min(cyT,ty),5,Math.abs(ty-cyT),C.mag,C.w);}}
  // Readout window: x158-227 y208-249, taller (y195-262) over the ones,
  // tip (237,228.5) [guide Fig 2-1, 2-3].
  // Digit colour from the same accel the trend bar draws: host-measured
  // trend and the wall-clock estimator can diverge (yellow digits under a
  // trend that visibly doesn't cross Vne).
  const vne=yellow[1],iasCol=S.ias>=vne?C.red:(S.ias+6*accel>=vne?"#FFBF00":C.w); // red at Vne, amber trend crossing [guide]
  poly(c,[[158,208],[205,208],[205,195],[227,195],[227,cyT-7],[237,cyT],[227,cyT+7],[227,262],[205,262],[205,249],[158,249]],S.ias>=vne?C.red:C.blk);
  if(slow)for(const x of[189,206,223])txt(c,"-",x,cyT,25,C.w,"r"); // under them it has none: the dashes are [U]
  else{const d=iasDrum(S.ias);
   rollDigits(c,d.hundreds,25,189,cyT,30,159,209,30,39,iasCol===C.red?C.w:iasCol);
   rollDigits(c,d.tens,25,206,cyT,30,189,209,16,39,iasCol===C.red?C.w:iasCol);
   rollDigits(c,d.ones,25,223,cyT,30,205,199,22,58,iasCol===C.red?C.w:iasCol);}
  [["R",S.refs.vr,"vr"],["X",S.refs.vx,"vx"],["Y",S.refs.vy,"vy"],["G",S.refs.vglide,"vglide"]]
   .filter(([l,v,k])=>!S.refs.on||S.refs.on[k]).forEach(([l,v])=>{ // flags ON only [guide]
   const y=clamp(yv(v),59,395); // tag pointing at the tape [guide Fig 2-3]
   poly(c,[[243,y],[249,y-8.5],[265,y-8.5],[265,y+8.5],[249,y+8.5]],C.blk);txt(c,l,256.5,y,14,C.cyn,"c");});
  // Airspeed Reference (153,30) 87x27: bug, value, small KT [guide Fig 7-9]
  if(flc){rect(c,153,30,87,27,C.boxBg,C.w);
   tapeBug(c,160,43,7,7,1,4,164);valKt(c,S.iasBug,227,43.5,C.cyn);}
  rect(c,153,400,87,27,C.boxBg,C.w);
  txt(c,"TAS",155,413.5,14,C.w);valKt(c,Math.round(S.tas),239,413.5,C.w); // label cap12=pix14, value cap15=pix17
  if(failOn("oat"))tas(); // true airspeed takes the temperature
 })();
 // ALT x703-809 span600ft/343px + VSI hexagon + GS scale
 (function(){const yv=v=>cyT-(v-S.alt)*0.57167;
  const air=!failOn("adc");
  if(!air){rect(c,703,57,106,343,FAIL_BG,C.w);for(let y=cyT-14*11.43;y<400;y+=11.43)tick(c,705,713,y); // the setting and the selected altitude stay
   redX(c,703,57,106,343);failWords(c,cyT,[["ALTITUDE",738],["FAIL",774]]);}
  else{rect(c,703,57,106,343,C.tapeBg,C.w);
  c.save();c.beginPath();c.rect(704,59,102,338);c.clip();
  for(let v=Math.ceil((S.alt-320)/20)*20;v<=S.alt+320;v+=20){ // minor ticks every 20 ft [guide p. 53]
   const y=yv(v);if(y<52||y>405)continue;
   if(v%100===0){tick(c,705,720,y);
    // thousands and hundreds large, last two digits small, right-aligned [guide Fig 2-1]
    const big=Math.trunc(v/100);txt(c,"00",801,y+1,17,"rgba(229,229,229,0.898)","r");
    if(big)txt(c,big,801-txtW(c,"00",17)-1,y,20,"rgba(229,229,229,0.898)","r");}
   else tick(c,705,713,y);}
  // Altitude trend [E audit tapes #33]: magenta x704-709, white outline,
  // centre -> y(alt+6s VS).
  if(Math.abs(S.vs)>40){const ty=clamp(yv(S.alt+S.vs/10),59,398);
   rect(c,704,Math.min(cyT,ty),5,Math.abs(ty-cyT),C.mag,C.w);}
  if(S.altBug!=null)tapeBug(c,704,clamp(yv(S.altBug),59,397),12.5,14,-1,7,708);
  c.restore();
  // Readout window: x717-804 y208-249, taller (y195-262) over the last two
  // digits, which are smaller; tip (708,228.5) [guide Fig 2-1, 2-11].
  poly(c,[[717,208],[771,208],[771,195],[804,195],[804,262],[771,262],[771,249],[717,249],[717,cyT+7],[708,cyT],[717,cyT-7]],C.blk);
  {const d=altDrum(S.alt);
   rollDigits(c,d.thousands,25,754,cyT,30,718,209,36,39);
   rollDigits(c,d.hundreds,25,771,cyT,30,754,209,17,39);
   rollDigits(c,d.feet,20,802,cyT,28,771,199,33,58);}
  }
  if(S.marker){const[bg,x,y]=[{O:"#87CEEB",M:C.yel,I:C.w}[S.marker],677,63];rect(c,x,y,25,25,bg,C.blk);rect(c,x+1,y+1,23,23,null,C.w);txt(c,S.marker,x+12.5,y+13,17,C.blk,"c");} // left of the altimeter [guide Fig 2-33]
  // METERS: the same altitudes in meters, in boxes of their own; the tape stays in feet [guide p. 53, Fig 2-8]
  {const m=altMeters();if(m){const mt=(v,x,y)=>{txt(c,"MT",x,y+1,14,C.cyn,"r");txt(c,v,x-txtW(c,"MT",14)-1,y,17,C.cyn,"r");};
   if(air){rect(c,716,169,90,27,C.blk,C.w);mt(m.ind,800,182);}
   if(m.sel!=null){rect(c,703,1,106,26,C.boxBg,C.w);mt(m.sel,756+Math.round((txtW(c,String(m.sel),17)+1+txtW(c,"MT",14))/2),14);}}}
  if(air&&S.refs.alert){const y=yv(minsAlt()),col={SHOWN:S.refs.minsMode==="TEMP COMP"?C.mag:C.cyn,NEAR:C.w,REACHED:C.yel}[S.refs.alert]; // minimums [guide p. 77, Fig 2-38]
   rect(c,614,404,84,42,C.boxBg,C.w);txt(c,S.refs.minsMode==="TEMP COMP"?"COMP MIN":"BARO MIN",656,416,14,C.w,"c");txt(c,minsAlt()+"FT",656,435,14,col,"c");
   if(y>59&&y<398){c.save();c.beginPath();c.rect(704,59,104,339);c.clip();
    for(const[k,w]of[[C.blk,4],[col,2]]){LN(c,722,y-20,722,y-5,k,w);LN(c,722,y-5,713,y,k,w);LN(c,713,y,722,y+5,k,w);LN(c,722,y+5,722,y+20,k,w);}
    c.restore();}}
  // Selected Altitude: the bug beside it, last two digits small [guide p. 53, Fig 2-1]
  {const v=S.altBug==null?"---":String(S.altBug),n=S.altBug==null?3:v.length>2?v.length-2:v.length,big=v.slice(0,n),small=v.slice(n),x=Math.round(763.5-(txtW(c,big,20)+txtW(c,small,17))/2);
   // Black on cyan within 1000 ft, yellow once left, flashing 5 s as each begins [guide Fig 2-36]
   const al=S.altAlert,near=al.phase==="NEAR",col=near?C.blk:al.phase==="LEFT"?C.yel:C.cyn;
   rect(c,703,26,106,30,near?C.cyn:C.blk,C.w);
   if(S.time-al.at>=5||Math.floor(S.time*2)%2===0){
    poly(c,[[710,32],[718,32],[718,36],[714,40],[718,44],[718,48],[710,48]],col);
    txt(c,big,x,41,20,col);txt(c,small,x+txtW(c,big,20),42.5,17,col);}}
  rect(c,703,400,106,27,C.boxBg,C.w);
  {const hpa=(S.pfd.baroUnit??(S.pfd.altUnit==="HPA"?"HPA":"IN"))==="HPA"; // the unit is smaller [guide Fig 2-8, 2-9]
   const lit=S.baroAlert&&Math.floor(S.time*2)%2,ink=lit?C.blk:C.cyn;if(lit)rect(c,704,401,104,25,C.cyn); // flashes in light blue [guide p. 54-55, Fig 2-10]
   if(S.baroStd&&Math.abs(S.baro-29.92)<0.005)txt(c,"STD BARO",756,413,17,ink,"c");
   else{const v=hpa?String(Math.round(S.baro*33.8639)):S.baro.toFixed(2),u=hpa?"HPA":"IN",vw=txtW(c,v,17),x=Math.round(756-(vw+1+txtW(c,u,14))/2);
    txt(c,v,x,413,17,ink);txt(c,u,x+Math.round(vw)+1,414,14,ink);}} // ALT UNIT: METERS (alt) independent of IN/HPA (baro) [guide]
  // VSI notched hexagon x809.5-854.5 y70.5-385.5, notch apex (809.5,228)
  const vsiBg=[[809.5,70.5],[854.5,70.5],[854.5,202.7],[809.5,228],[854.5,253.3],[854.5,385.5],[809.5,385.5]];
  poly(c,vsiBg,air?C.tapeBg:FAIL_BG,C.w,1);
  for(const[v,y,len]of[[2000,89,15],[1500,123.7,10],[1000,158.5,15],[500,193.2,10],[-500,262.8,10],[-1000,297.5,15],[-1500,332.3,10],[-2000,367,15]]){
   tick(c,811,811+len,y);
   if(air&&Math.abs(v)%1000===0)txt(c,Math.abs(v)/1000,834,y,17,C.w);}
  if(!air){redX(c,809.5,70.5,45,315);failWords(c,228,[["VERT SPEED",824.5],["FAIL",842]]);}
  // Vertical Speed Reference: with VS only. Bug on the scale, value above it,
  // or below it for a descent [guide p. 448, Fig 7-8].
  if(S.afcs.pitchCoupled==="VS"&&S.afcs.vsRef!=null){const v=S.afcs.vsRef,by=v<0?385.5:44.5;
   tapeBug(c,811.5,clamp(228-v*0.06952,82,374),7,9,-1,5,812.5);
   rect(c,809.5,by,55,26,C.boxBg,C.w);txt(c,String(v),837.5,by+13,17,C.cyn,"c");}
  // VNV [guide 2.2, Fig 2-11, 2-31, 5-137]: the target altitude beside the selected one, and the
  // required vertical speed on the scale, under the pointer. From "TOD within 1 minute" until the
  // Table 2-2 removal criteria.
  const vi=vnvIndications();
  if(vi.target){rect(c,809.5,15,55,27,C.boxBg,C.w);txt(c,String(vi.alt),837,28.5,17,C.mag,"c");}
  if(vi.rvsi)chevron(c,813,clamp(228-vi.vc.vsReq*0.06952,82,374),12.5);
  // VSI pointer tag (id30 redrawn) x811 w67 h24, pointed left.
  // One long tag out to x878 with or without digits in it [guide Fig 2-1
  // and 2-11 show it empty].
  const py=clamp(228-S.vs*0.06952,82,374);
  if(air)poly(c,[[811,py],[822,py-12],[878,py-12],[878,py+12],[822,py+12]],C.blk,C.w,1);
  // Digital readout [E audit tapes #60]: cap15 (pix17), right-aligned
  // x875, 50fpm quantised, suppressed |VS|<100. Drawn AFTER the pointer
  // tag on a black knockout box: at x875 a 3-4 digit value reaches back
  // over the tag's right edge and the hexagon border, which otherwise
  // slice through the leading digit.
  if(air&&Math.abs(S.vs)>=100){const vsTxt=String(Math.round(S.vs/50)*50),vw=txtW(c,vsTxt,17);
   rect(c,875-vw-4,py-10,vw+7,20,C.blk);
   txt(c,vsTxt,875,py,17,C.w,"r");}
  // GS/GP/VDI scale only when a vertical regime applies [guide 2-9]:
  // GS = localizer received, heading within 107 degrees of the course
  // [guide p. 56]; GP = GPS approach w/ vertical guidance loaded;
  // V = VNV, two dots 1000 ft [guide p. 56].
  const vd=vertDev(),lab=cdiLabel(),loc=lab.startsWith("LOC");
  const showVdi=vi.vdi&&!vd,none=!vd&&noGp();
  if(loc&&measured("vertical")===undefined?navSignal(lab)&&Math.abs(angDiff(S.crs,S.hdg))<=107:vd||showVdi||none){
   rect(c,680,120,23,217,"rgba(64,64,64,0.43)",C.w);
   if(vd||showVdi)LN(c,680,228.5,703,228.5,C.w,1);
   for(const dy of vd||showVdi?[-86.8,-43.4,43.4,86.8]:[-86.8,86.8]){ // hollow dots, two is full scale [guide Fig 2-11]
    c.beginPath();c.arc(691.5,228.5+dy,3,0,7);c.lineWidth=1.5;c.strokeStyle=C.w;c.stroke();}
   if(showVdi){ // full scale 1000 ft [guide Fig 2-11]
    rect(c,679,97,24,24,C.boxBg,C.w);txt(c,"V",691,109,17,C.mag,"c");
    const gy=228.5+clamp(vi.vc.vdev/1000,-1,1)*86.8;
    chevron(c,683,gy,17.5);}
   else{ // NO GS takes the place of the diamond and the inner dots; the G stays [photo of a unit].
    rect(c,679,97,24,24,C.boxBg,C.w);txt(c,"G",691,109,17,loc?"#00FF00":C.mag,"c");
    if(vd){const gy=228.5+clamp(vd.dev,-1,1)*86.8; // dev + = above the path: diamond below centre [guide p. 56]
     texQuad(c,tinted("diamond",vd.kind==="GP"?"#FF00FF":"#00FF00"),691.5-8.625,gy-10.85,17.25,21.7);}
    else for(const[l,dy]of[["N",-46],["O",-22],["G",22],[loc?"S":"P",46]])txt(c,l,691.5,228.5+dy,17,C.w,"c");}
  }
 })();
}
//==HSI==
// Selected heading and course, upper left and right of the HSI [guide p58].
function hdgCrsBoxes(c,x1,x2,y){
 if(S.hdgBug!=null){rect(c,x1,y,85,27,C.blk,C.w);txt(c,"HDG",x1+5,y+14,17,C.w);
 txt(c,navAng(S.hdgBug),x1+84,y+14,17,C.cyn,"r");}
 const dtk=S.cdiSource==="GPS"&&!S.obs; // one box: DTK with GPS, CRS with VOR/LOC/OBS [guide p58]
 rect(c,x2,y,85,27,C.blk,C.w);txt(c,dtk?"DTK":"CRS",x2+5,y+14,17,C.w);
 txt(c,dtk&&!activeDest()?"---":navAng(S.crs),x2+84,y+14,17,S.cdiSource==="GPS"?C.mag:C.grn,"r");
}
/* Arc HSI [guide p58, Fig 2-13, 2-19]: the compass card leaned back, its top
   140 deg above the softkeys. arcPt puts a point of the flat card, deg from the
   nose and rad from the centre (1 = the ticks' outer end), on the screen;
   fitted to 13 ticks of Fig 2-13, within 1 px. */
const ARC={x:460,y:753.2,a:263,b:261.6,k:0.451};
function arcPt(deg,rad){
 const t=deg*Math.PI/180,v=rad*Math.cos(t),d=1+ARC.k*v;
 return [ARC.x+ARC.a*rad*Math.sin(t)/d,ARC.y-ARC.b*v/d]; }
// The course's side of the scale and its TO/FROM flip together, once the
// heading is more than 105 deg off the course [guide p62 note].
function arcCdi(){
 const back=Math.abs(angDiff(S.crs,S.hdg))>105;
 return {dev:cdiDev()*(back?-1:1),up:(toFrom()==="TO")!==back}; }
// Card letters, one picture each: leaned pixel by pixel, their rows show.
const _arcGlyphs={};
function arcGlyph(c,ch,size,w,h){
 let cv=_arcGlyphs[ch+size];
 if(!cv&&typeof document!=="undefined"&&document.createElement){cv=_arcGlyphs[ch+size]=document.createElement("canvas");
  cv.width=128;cv.height=128;const g=cv.getContext("2d");g.scale(4,4);txt(g,ch,16,16,size,C.w,"c");}
 if(cv)c.drawImage(cv,-w/2,-h/2,w,h);else txt(c,ch,0,0,size,C.w,"c"); }
function drawArcHSI(c){
 const col=S.cdiSource==="GPS"?C.mag:C.grn,bar=S.cdiSource==="GPS"?gpsCol(col):col;
 const hf=hdgFail(),trackMode=hf&&!failOn("ahrs")&&trkAvail();
 const ref=trackMode?S.trk:S.hdg,noCard=hf&&!trackMode; // digits removed [AFMS]
 const at=(o,pts)=>pts.map(([x,y])=>arcPt(o+Math.atan2(x,y)*180/Math.PI,Math.hypot(x,y))); // flat x right, y out
 const band=(o1,o2,rad)=>{const p=[];for(let i=0;i<=24;i++)p.push(arcPt(o1+(o2-o1)*i/24,rad));return p;};
 c.save();c.beginPath();c.rect(0,0,1024,685);c.clip();
 poly(c,[...band(-90,90,1),[ARC.x+ARC.a,ARC.y],[ARC.x-ARC.a,ARC.y]],"rgba(32,32,32,0.43)");
 poly(c,[...band(-24,24,1.168),...band(24,-24,1)],"rgba(64,64,64,0.43)");
 const card=ref+navTrue();
 for(let d=0;d<360;d+=5){const o=angDiff(d,card);if(Math.abs(o)>85)continue;
  LN(c,...arcPt(o,d%10?0.95:0.9),...arcPt(o,1),C.w,2);}
 if(!noCard)["N","3","6","E","12","15","S","21","24","W","30","33"].forEach((s,i)=>{
  const o=angDiff(i*30,card),t=o*Math.PI/180;if(Math.abs(o)>90)return;
  const v=0.8*Math.cos(t),d=1+ARC.k*v,u=0.8*Math.sin(t),q=1/(125*d*d); // the card is flat over one letter
  const dir=(x,y)=>[ARC.a*(x*d-u*ARC.k*y)*q,-ARC.b*y*q],[x,y]=arcPt(o,0.8);
  c.save();c.transform(...dir(Math.cos(t),-Math.sin(t)),...dir(-Math.sin(t),-Math.cos(t)),x,y);
  const w=txtW(c,s,20)/s.length;
  [...s].forEach((ch,j)=>{c.save();c.translate((j-(s.length-1)/2)*w,0);arcGlyph(c,ch,20,32,32);c.restore();});
  c.restore();});
 // Turn-rate ticks and trend vector
 for(const a of[-18,-9,9,18])LN(c,...arcPt(a,1.02),...arcPt(a,1.12),C.w,2);
 const rate=S.tas>10?Math.tan(S.roll*Math.PI/180)*9.81/(S.tas*0.51444)*180/Math.PI:0;
 if(Math.abs(rate)>0.2&&!failOn("ahrs")){const e=clamp(rate*6,-24,24);
  poly(c,[...band(0,e,1.067),...band(e,0,1.045)],"rgba(255,0,255,0.85)");
  if(Math.abs(rate)>4)poly(c,[arcPt(e+Math.sign(e)*3,1.056),arcPt(e-Math.sign(e)*.5,1.085),arcPt(e-Math.sign(e)*.5,1.027)],TURN_TIP(e));} // over 4 degrees a second [guide p. 60]
 // Course pointer, one line or two, down to the deviation box
 {const two=navIdx(S.cdiSource),o=noCard?0:angDiff(S.crs,ref),w=two?0.026:0.012; // course ptr straight up, heading failed [AFMS]
  const p=at(o,[[0,0.909],[0.08,0.76],[w,0.76],[w,0.01],[-w,0.01],[-w,0.76],[-0.08,0.76]]);
  const q=at(o+180,[[w,0.01],[w,0.9],[-w,0.9],[-w,0.01]]);
  for(const s of[p,q])poly(c,s,two?"rgba(0,0,0,0.35)":col,two?col:null,2);}
 // Track, heading bug, lubber line
 if(!noCard&&!noPos())poly(c,at(S.trk-ref,[[0,1.087],[0.035,1.006],[0,0.925],[-0.035,1.006]]),gpsCol(C.mag),C.blk,1);
 if(!hf&&S.hdgBug!=null)poly(c,at(S.hdgBug-ref,[[-0.077,0.907],[-0.077,1.007],[-0.045,1.007],[0,0.937],[0.045,1.007],[0.077,1.007],[0.077,0.907]]),C.cyn);
 if(!hf)poly(c,at(0,[[0,0.94],[0.072,1.1],[-0.072,1.1]]),C.w);
 // Current heading, on the same slope: wide, low digits
 poly(c,[[417.5,538],[503.5,538],[505.5,565],[415.5,565]],C.blk,"#808080",1);
 {const hd=String(dispAngle(trackMode?S.trk:S.hdg)).padStart(3,"0");
  if(trackMode){trackTags(c,383,565);txt(c,hd,455,551,25,C.mag,"c");txt(c,"°",457+txtW(c,hd,25)/2,545,14,C.mag);}
  else if(hf){txt(c,"HDG",460,551,20,C.yel,"c");redX(c,417.5,538,86,27);}
  else{[...hd].forEach((ch,i)=>{c.save();c.translate(436.5+i*21.5,551);arcGlyph(c,ch,25,45,26);c.restore();});
  c.save();c.translate(496,546);arcGlyph(c,"°",14,40,28);c.restore();if(navTrue())txt(c,"T",497,557,12,C.w,"c");}}
 // Source, phase; OBS or SUSP under the phase
 txt(c,cdiLabel(),428.5,629,17,col,"c");{const p=phaseLabel(),w=gpsWarning();if(p)txt(c,p[0],507,629,17,p[1],"c");if(S.cdiSource==="GPS"&&hdgLeg())txt(c,"HDG LEG",468,671,17,C.mag,"c");if(w)txt(c,w[0],428.5,650,17,w[1],"c");}
 if(obsLabel())txt(c,obsLabel(),494,650,17,C.mag,"c");
 // Deviation box: an arrowhead for GPS and VOR, a diamond for LOC
 rect(c,353,660,216,25,"#202828",C.w);LN(c,460.5,661,460.5,684,C.w,1);
 for(const x of[-87,-43.5,43.5,87]){c.beginPath();c.arc(460.5+x,673,3,0,7);c.strokeStyle=C.w;c.lineWidth=1.5;c.stroke();}
 if(navSignal()){const {dev,up}=arcCdi(),x=460.5+clamp(dev,-1.12,1.12)*87,s=up?1:-1;
  poly(c,cdiLabel().startsWith("LOC")?[[x,664],[x+7,673],[x,682],[x-7,673]]
   :[[x,668.5-5.5*s],[x+9.5,668.5+5.5*s],[x-9.5,668.5+5.5*s]],bar,C.blk,1);}
 c.restore();
 hdgCrsBoxes(c,245,590,565);
}
if(typeof globalThis!=="undefined"){globalThis.arcPt=arcPt;globalThis.arcCdi=arcCdi;}
// Heading lost, track left: HDG crossed out over TRK, at the left of the box the
// track is in instead [Pilot's Guide, "Heading Failure Displays on the HSI"]
function trackTags(c,x,bottom){for(const[s,y,col]of[["HDG",bottom-56,C.yel],["TRK",bottom-27,C.mag]]){rect(c,x,y,32,27,C.blk,"#808080");txt(c,s,x+16,y+14,14,col,"c");}
 LN(c,x+1,bottom-55,x+31,bottom-30,C.red,2);LN(c,x+31,bottom-55,x+1,bottom-30,C.red,2);}
// The phase of flight, or DR in its place; and what is wrong with GPS under the source [guide Table 2-3, Fig 2-40]
const phaseLabel=()=>S.cdiSource!=="GPS"?null:drOn()?["DR",C.yel]:S.phase?[cdiSelected()?S.setup.cdiSel:S.phase,C.mag]:null;
const gpsWarning=()=>S.cdiSource!=="GPS"?null:noPos()?["LOI",C.yel]:integOk()?["INTEG OK",C.w]:null;
function drawHSI(c){
 if(S.pfd.hsiFormat==="ARC"){drawArcHSI(c);if(S.pfd.windMode>0)drawWindBox(c);if(S.pfd.dme)drawDmeWindow(c);return;}
 const cx=460,cy=531,r=146.427,dest=activeDest();
 const col=S.cdiSource==="GPS"?C.mag:C.grn,bar=S.cdiSource==="GPS"?gpsCol(col):col;
 const hf=hdgFail(),trackMode=hf&&!failOn("ahrs")&&trkAvail();
 const ref=trackMode?S.trk:S.hdg,noCard=hf&&!trackMode;
 // Compass card raster id13 dark, quad +-1.00r, rotates -heading (or -track
 // in HSI Track Mode). Heading+track gone: card digits/letters removed,
 // ticks only [AFMS/guide Heading Failure Modes].
 if(noCard){c.fillStyle="#202020";c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
  for(let d=0;d<360;d+=5){const t=(d-90)*Math.PI/180,L=d%30?10:18;
   LN(c,cx+Math.cos(t)*(r-L),cy+Math.sin(t)*(r-L),cx+Math.cos(t)*r,cy+Math.sin(t)*r,C.w,2);}}
 else{c.save();c.translate(cx,cy);c.rotate(-(ref+navTrue())*Math.PI/180);
  hsiQuad(c,IM.compassDark,-r,-r,2*r,2*r,1,1,254,254);c.restore();}
 // Inner ring id3 +-0.55r
 hsiQuad(c,IM.largeRing,cx-0.55*r,cy-0.55*r,1.10*r,1.10*r,0,0,256,256);
 // Bearing pointers id1/id2 raster, cyan
 const brgPtr=(bearing,which,ptr=C.cyn)=>{const im=tinted(which===2?"adf2Arrow":"adf1Arrow",ptr);
  c.save();c.translate(cx,cy);c.rotate((bearing-S.hdg)*Math.PI/180);
  hsiQuad(c,im,-0.15*r,-0.85*r,0.30*r,0.30*r,0,0,64,92.16);
  hsiQuad(c,im,-0.15*r,0.55*r,0.30*r,0.30*r,0,419.84,64,92.16);c.restore();};
 const brgTarget=src=>src==="GPS"?noPos()?null:dest:src==="NAV1"?navLost(1)?null:navStation(0):src==="NAV2"?navLost(2)?null:navStation(1):src==="ADF"?wpt("GW"):null;
 if(!hf)[0,1].forEach(i=>{const t=brgTarget(S.brgSrc[i]); if(t)brgPtr(/^NAV/.test(S.brgSrc[i])?vorBrg(t):brgTo({lat:S.lat,lon:S.lon},t),i+1,S.brgSrc[i]==="GPS"?gpsCol(C.cyn):C.cyn);}); // bearing ptrs removed, heading invalid [guide]
 // Turn-rate arc vector (source vector) + ticks + rate bar
 c.fillStyle="rgba(64,64,64,0.43)";c.beginPath();
 c.arc(cx,cy,1.15*r,(-90-24)*Math.PI/180,(-90+24)*Math.PI/180);
 c.arc(cx,cy,0.98*r,(-90+24)*Math.PI/180,(-90-24)*Math.PI/180,true);c.closePath();c.fill();
 const rate=S.tas>10?Math.tan(S.roll*Math.PI/180)*9.81/(S.tas*0.51444)*180/Math.PI:0;
 if(Math.abs(rate)>0.2&&!failOn("ahrs")){c.strokeStyle="rgba(255,0,255,0.85)";c.lineWidth=3;c.beginPath();
  const e=clamp(rate*6,-24,24);c.arc(cx,cy,1.04*r,-Math.PI/2,(-90+e)*Math.PI/180,rate<0);c.stroke();
  if(Math.abs(rate)>4){const at=(a,k)=>[cx+Math.sin(a*Math.PI/180)*k*r,cy-Math.cos(a*Math.PI/180)*k*r],s=Math.sign(e);poly(c,[at(e+s*4,1.04),at(e-s*.5,1.085),at(e-s*.5,.995)],TURN_TIP(e));}} // an arrowhead over 4 degrees a second [guide Fig 2-17]
 for(const a of[-18,-9,9,18]){const t=(a-90)*Math.PI/180;
  LN(c,cx+Math.cos(t)*r,cy+Math.sin(t)*r,cx+Math.cos(t)*1.10*r,cy+Math.sin(t)*1.10*r,C.w,3);}
 // Track diamond id7 magenta raster
 if(!noCard&&!noPos()){c.save();c.translate(cx,cy);c.rotate((S.trk-ref)*Math.PI/180);
 hsiQuad(c,tinted("diamond",gpsCol("#FF00FF")),-0.036*r,-1.07*r,0.072*r,0.16*r,0,0,32,32);c.restore();}
 // Lubber white triangle apex 0.92r base 1.10r +-9.8, fade sides 0.02r [E]
 if(!hf){for(const sgn of[-1,1]){const gr=c.createLinearGradient(cx,0,cx+sgn*12.7,0);
  gr.addColorStop(0,"rgba(255,255,255,0.9)");gr.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=gr;c.beginPath();
  c.moveTo(cx+sgn*2.9,cy-0.92*r);c.lineTo(cx+sgn*12.7,cy-1.10*r+0.3);
  c.lineTo(cx+sgn*9.8,cy-1.10*r+0.3);c.lineTo(cx,cy-0.92*r);c.fill();}
 poly(c,[[cx,cy-0.92*r],[cx+9.8,cy-1.10*r+0.3],[cx-9.8,cy-1.10*r+0.3]],C.w);} // none without a heading
 // Heading bug id5 cyan raster
 if(!hf&&S.hdgBug!=null){c.save();c.translate(cx,cy);c.rotate((S.hdgBug-ref)*Math.PI/180);
  hsiQuad(c,tinted("desiredBug","#00FFFF"),-0.09*r,-0.99*r,0.18*r,0.10*r,0,0,32,16);c.restore();}
 // Deviation dots id17 + course/CDI id19 solid / id18 outline + TO triangle id6
 c.save();c.translate(cx,cy);c.rotate((noCard?0:S.crs-ref)*Math.PI/180); // course ptr up [AFMS]
 for(const sd of[-0.44,-0.22,0.22,0.44])
  hsiQuad(c,IM.ringDot,(sd-0.04)*r,-0.04*r,0.08*r,0.08*r,0,0,16,16);
 const im=tinted(navIdx(S.cdiSource)?"arrowOutline":"arrowSolid",col==="#FF00FF"?"#FF00FF":"#00FF00");
 const off=clamp(cdiDev()*0.44,-0.55,0.55)*r;
 hsiQuad(c,im,-0.20*r,-0.90*r,0.40*r,0.50*r,0,0,64,153.6);
 const sig=navSignal()&&!(S.cdiSource==="GPS"&&hdgLeg()); // nor on a heading leg [DA62 guide p. 175]; no bar, no TO/FROM without valid data [guide p57, p62]
 if(sig)hsiQuad(c,tinted(navIdx(S.cdiSource)?"arrowOutline":"arrowSolid",bar),off-0.20*r,-0.40*r,0.40*r,0.80*r,0,153.6,64,204.8);
 hsiQuad(c,im,-0.20*r,0.40*r,0.40*r,0.50*r,0,358.4,64,153.6);
 const tf=toFrom(); if(sig&&tf)hsiQuad(c,tinted("triangle",col==="#FF00FF"?"#FF00FF":"#00FF00"),-0.07*r,tf==="TO"?-0.50*r:0.40*r,0.14*r,0.10*r,0,0,32,32,tf!=="TO",tf!=="TO");
 c.restore();
 // In-rose labels
 const labBox=(x,y,tx,col2,size)=>{const w=txtW(c,tx,size||17)+10;rect(c,x-w/2,y-10,w,20,"#404040");txt(c,tx,x,y,size||17,col2,"c");};
 labBox(423,cy-37,cdiLabel(),col);{const p=phaseLabel(),w=gpsWarning();if(p)labBox(497,cy-37,...p);if(S.cdiSource==="GPS"&&hdgLeg())labBox(460,cy+61,"HDG LEG",C.mag);if(w)labBox(423,cy+(hdgLeg()?84:62),...w);} // [guide p. 64]
 // Lower right of the aircraft, under the phase [guide p57, p67-68].
 const mode=obsLabel();if(mode)labBox(497,cy+37,mode,C.mag);
 // Only once the CDI is past full scale, two dots [guide Fig 2-19].
 // A measured deviation comes without a distance.
 if(cdiLabel()==="GPS"&&!noPos()&&Math.abs(cdiDev())>1&&measured("cdi")===undefined){
  // Single opaque knockout box under XTK label+value, drawn after the
  // CDI needle: the course line passes through this row (centred or
  // offset) and must not strike through the label.
  // One row lower with OBS or SUSP on: the guide doesn't show both [U].
  const y=cy+(mode?49:26);
  rect(c,407,y,99,22,"#202020");const x=Math.abs(xtkNm()),km=S.setup.disSpd==="KM/KPH",v=(km?x*1.852:x).toFixed(2),wv=txtW(c,v,17),x0=457-(wv+50)/2;const mag=gpsCol(C.mag);txt(c,"XTK",x0,y+11,14,mag);txt(c,v,x0+32,y+9,17,mag);txt(c,km?"KM":"NM",x0+33+wv,y+11,14,mag);} // [guide Fig 5-110]
 // Heading tag id15 raster + white outline (club)
 hsiQuad(c,IM.hdgTag,423.39,343.57,73.22,43.93,0,0,64,32,false,true);
 rect(c,424.5,344.9,71,33,null,C.w);
 {const hd=String(dispAngle(trackMode?S.trk:S.hdg)).padStart(3,"0");
  if(trackMode){trackTags(c,391.5,378);txt(c,hd,cx,361.1,25,C.mag,"c");}
  else if(hf){txt(c,"HDG",cx,361.1,20,C.yel,"c");redX(c,424.5,344.9,71,33);}
  else txt(c,hd,cx,361.1,25,C.w,"c");
  if(navTrue()&&!hf)txt(c,"T",487,366,12,C.w,"c"); // [guide Fig 2-15]
  // degree from a smaller font (pix25 atlas has no degree glyph; prototype
  // falls back cap-top aligned) — superscript at digit right edge
  if(!noCard)txt(c,"°",cx+txtW(c,hd,25)/2+1,361.1-7,14,trackMode?C.mag:C.w);}
 // Ownship id16 raster +-0.14r
 hsiQuad(c,IM.plane,cx-0.14*r,cy-0.14*r,0.28*r,0.28*r,2,0,60,64);
 for(const[ux,uy]of[[1,0],[-1,0],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]])
  LN(c,cx+ux*r,cy+uy*r,cx+ux*1.10*r,cy+uy*1.10*r,C.w,3);
 hdgCrsBoxes(c,273,558,371);
 if(S.pfd.windMode>0)drawWindBox(c); // WIND OPTN1/2/3, OFF hides [guide]
 // BRG plates id0 adf_tag raster: CONCAVE inner curve clearing HSI disc
 // (arc centre ~(461,520.9) r169.7), mirrored.
 const brgTag=(side)=>{const x=side<0?235.8:515.6;
  hsiQuad(c,IM.adfTag,x,619.1,168.6,62.1,99.84,65.28,156.16,62.72,side<0,false);
  brgLegend(c,side);};
 // Window shown with its pointer; NO DATA without a station or waypoint, NAV
 // keeps its frequency [guide p61; row of NO DATA not pictured, U]
 [0,1].forEach(i=>{const src=S.brgSrc[i],t=brgTarget(src); if(src==="OFF")return; brgTag(i?1:-1);
  const x=i?681.1:238.9,al=i?"r":undefined;
  if(src==="ADF"&&t){txt(c,t.freq.toFixed(1),x,650.1,17,C.cyn,al);txt(c,src,x,670.3,17,C.w,al);return;} // frequency only [guide Fig 2-18]
  if(src.startsWith("NAV")&&!navLost(+src[3])&&isLocFreq(S.nav[+src[3]-1].a)){txt(c,"ILS",x,650.1,17,C.cyn,al);txt(c,src,x,670.3,17,C.w,al);return;} // [guide Fig 2-2]
  if(!t){txt(c,"NO DATA",x,630.6,17,C.w,al);txt(c,src,x,670.3,17,C.w,al);
   if(src.startsWith("NAV")&&!navLost(+src[3]))txt(c,S.nav[+src[3]-1].a.toFixed(2),x,650.1,17,C.cyn,al);return;}
  {const v=distNm({lat:S.lat,lon:S.lon},t).toFixed(1),n=Math.ceil(txtW(c,"NM",12)),k=src==="GPS"?gpsCol(C.w):C.w;txt(c,v,i?x-n-1:x,630.6,17,k,al);txt(c,"NM",i?x:x+Math.ceil(txtW(c,v,17))+1,633,12,k,al);}
  txt(c,t.id,x,650.1,17,C.cyn,al);txt(c,src,x,670.3,17,C.w,al);});
 if(S.pfd.dme)drawDmeWindow(c);
}
/* The pointer beside its source [guide Fig 2-1]: the line runs on past an open
   head. BRG2's body is two lines, closed and rounded at the tail. */
function brgLegend(c,side){
 const y=671,line=(pts,w)=>{c.lineWidth=w;c.beginPath();pts.forEach(([x,v],i)=>i?c.lineTo(x,v):c.moveTo(x,v));c.stroke();};
 c.save();c.strokeStyle=C.cyn;c.lineCap="butt";c.lineJoin="round";
 if(side<0){line([[304,y],[345,y]],2);line([[316.7,y-7.7],[309,y],[316.7,y+7.7]],1.5);}
 else{line([[574,y],[581,y]],2);line([[611,y],[616,y]],2);
  line([[607.5,y-3.5],[582,y-3.5],[581,y-2.5],[581,y+2.5],[582,y+3.5],[607.5,y+3.5]],1.7);
  line([[603.3,y-7.7],[611,y],[603.3,y+7.7]],1.5);}
 c.restore();}
/* DME Information Window [guide p. 61, Fig 2-18]: above the BRG1 window, or a
   box beside the Arc HSI (not pictured: its place is U). Mode, frequency and
   distance, dashes without a station. */
function drawDmeWindow(c){
 const dw=S.pfd.dmeWin||{src:"NAV1"},hold=dw.src==="HOLD",f=hold?dw.held??S.nav[0].a:S.nav[dw.src==="NAV2"?1:0].a;
 const t=vorOn(f),nm=t?distNm({lat:S.lat,lon:S.lon},t):null;
 const d=nm==null?"-.--":nm.toFixed(nm<100?1:0),arc=S.pfd.hsiFormat==="ARC",[x,y,p,dy]=arc?[613,494,14,16]:[236,534,17,19.5];
 if(arc)rect(c,x,y,62,68,C.blk,C.w);
 else{c.beginPath();c.moveTo(x,y);c.lineTo(291.5,y);c.arc(461,521,170,Math.atan2(13,-169.5),Math.atan2(92.5,-142.6),true);c.lineTo(x,613.5);c.closePath();
  c.fillStyle=C.blk;c.fill();c.strokeStyle=C.w;c.lineWidth=1.5;c.stroke();}
 [["DME",C.w],[dw.src,C.cyn],[f.toFixed(2),C.cyn],[d,C.w]].forEach(([s,col],i)=>txt(c,s,x+3,Math.round(y+dy*(i+.55)),p,col));
 txt(c,"NM",x+4+Math.ceil(txtW(c,d,p)),Math.round(y+dy*3.55)+(arc?1:2),12,C.w);}

// Wind components vs heading [guide OPTN 1]: rel = wind FROM direction
// relative to nose; head>0 headwind (H), head<0 tailwind (T); cross>0
// wind from the right, cross<0 from the left (X, side shown by arrow).
function windComponents(dir,spd,hdg){
 if(!isFinite(dir)||!isFinite(spd))return null;
 const rel=(dir-hdg)*Math.PI/180;
 return {head:spd*Math.cos(rel),cross:spd*Math.sin(rel)}; }
function windArrow(c,x,y,deg,len){const col=gpsCol(C.w);  // shaft+head, deg = direction wind blows TOWARD, rel. nose (0=up/ahead)
 c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);const L=len||13;
 poly(c,[[0,-L],[6.5,-L+9],[1.5,-L+8],[1.5,L],[-1.5,L],[-1.5,-L+8],[-6.5,-L+9]],col);
 c.restore(); }
// What the wind window says [guide p. 71, Fig 2-30]: head/tailwind and
// crosswind, speed, or true direction and speed. windDir is in the heading's
// frame (magnetic), so option 3 takes the variation in.
function windText(mode,dir,spd,hdg){
 if(mode===2)return [""+Math.round(spd)];
 if(mode===3&&!acft().windParts)return [String(Math.round(wrap360(dir+S.magvar))||360).padStart(3,"0"),""+Math.round(spd)];
 const w=windComponents(dir,spd,hdg);
 const h=""+Math.round(Math.abs(w.head)),x=""+Math.round(Math.abs(w.cross)); return mode===3?[(Math.round(w.head)<0?"T":"H")+h,"X"+x]:[h,x]; }
// The wind window, 82 by 56, 68 without data; arrows and text as measured in guide Fig 2-30.
function drawWindBox(c){const col=gpsCol(C.w);
 const wc=(S.windValid===false||hdgFail()||failOn("adc")||noPos())?null:windComponents(S.windDir,S.windSpd,S.hdg); // wind removed [guide]
 rect(c,243,404,wc?82:68,56,C.blk,C.w);if(!wc){txt(c,"NO WIND",277,422,12,C.w,"c");txt(c,"DATA",277,437,12,C.w,"c");return;}
 const [a,b]=windText(S.pfd.windMode,S.windDir,S.windSpd,S.hdg),to=S.windDir+180-S.hdg;
 if(S.pfd.windMode===1){ // OPTN 1: the two arrows cross, their numbers bare
  if(a!=="0")windArrow(c,263,423,wc.head>0?180:0,11.5); // headwind blows toward the tail
  if(b!=="0")windArrow(c,263,423,wc.cross>0?-90:90,11.5); // from the right blows toward the left
  txt(c,a,263,447,17,col,"c");txt(c,b,279,423,17,col);
 }else if(S.pfd.windMode===2){ // OPTN 2: arrow, speed
  windArrow(c,262,432,to,12);txt(c,a,291,432,17,col,"c");
 }else if(acft().windParts){ // OPTN 3 of the DA40 [DA40 guide Fig 2-33]
  windArrow(c,262,432,to,12);txt(c,a,279,422,17,col);txt(c,b,279,442,17,col);
 }else{ // OPTN 3: arrow, true direction, speed
  windArrow(c,263,432,to,12.5);
  txt(c,a+"°",278,421,14,col);txt(c,"T",278+txtW(c,a+"°",14),422,12,col);
  txt(c,b,278,441,14,col);txt(c,"KT",278+txtW(c,b,14),442,12,col);
 } }
if(typeof globalThis!=="undefined"){globalThis.windComponents=windComponents;globalThis.windText=windText;}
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
["","INSET","","PFD","OBS","CDI","DME","XPDR","IDENT","TMR/REF","NRST","ALERTS"],
["OFF","DCLTR","WX LGND","TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR","BACK","ALERTS"],
["","DFLTS","WIND","DME","BRG1","HSI FRMT","BRG2","","ALT UNIT","STD BARO","BACK","ALERTS"],
["","","STBY","ON","ALT","GND","VFR","CODE","IDENT","","BACK","ALERTS"],
["0","1","2","3","4","5","6","7","IDENT","BKSP","BACK","ALERTS"],
["","SNGL CUE","X POINTR","","","","","","","","BACK","ALERTS"],
["","","OPTN 1","OPTN 2","OPTN 3","OFF","","","","","BACK","ALERTS"],
["","","","","","METERS","","IN","HPA","","BACK","ALERTS"],
["","","","","","360 HSI","ARC HSI","","","","BACK","ALERTS"],
["PATHWAY","SYN TERR","HRZN HDG","APTSIGNS","","","","","","","BACK","ALERTS"]]; // [guide Fig 8-2]
// With one display left softkey 1 is ENGINE, and its level the MFD's [guide Fig 3-2, 8-112]
const eisKeys=()=>reversion()&&!!S.pfd.eisKeys&&!!S.mfd.eis&&!acft().eisFull;
function pfdSoftLabels(){ if(eisKeys())return[...mfdSoftLabels().slice(0,11),alertKey()];
 let labs=[...(PFD_SOFT[S.pfdSoft]||PFD_SOFT[0])]; if(S.pfdSoft===0&&reversion()&&!acft().eisFull)labs[0]="ENGINE";
 if(S.pfdSoft===0&&(obsLabel()==="SUSP"||S.hold&&S.hold.active&&S.hold.pt==null))labs=labs.map(l=>l==="OBS"?"SUSP":l);
 labs[11]=alertKey(); // until acknowledged, then ALERTS again [guide p. 73, 575, 590]
 if(S.pfdSoft===1&&S.pfd.insetLayers.TRAFFIC)labs[3]="TRFC-"+S.pfd.insetLayers.TRAFFIC; // [guide Fig 1-16]
 if(S.pfdSoft===1)labs[1]=declutterLabel();
 if(S.pfdSoft===2&&svtFitted())labs[0]="SYN VIS"; // an option [guide Fig 8-2]
 return labs; }
if(typeof globalThis!=="undefined")Object.assign(globalThis,{PFD_SOFT,drawTapes,drawTopBar,softState});
// Selected = black on gray, not selected = white, dim = not available only [guide p. 17, 515]
function softState(unit,lb){
 if(unit==="PFD"&&eisKeys()&&lb!==alertKey())return mfdSoftState(lb);
 if(unit==="PFD"){
  if(lb==="SUSP")return "sel";
  if(lb==="OBS")return S.obs?"sel":obsOk()?"":"dim";
  if(lb==="INSET")return S.pfd.inset?"sel":"";
  if(S.pfdFlash&&S.pfdFlash.lb===lb&&S.time<S.pfdFlash.until)return "sel"; // momentary CDI/IDENT/TMR/REF/NRST/ALERTS [guide]
  if(lb.startsWith("TRFC-"))return "sel";
  if(lb==="DME")return (S.pfdSoft===2?S.pfd.dme:S.pfd.dmeWin&&S.pfd.dmeWin.open)?"sel":""; // its own window [guide Fig 1-14, 2-18]
  if(lb==="BRG1"||lb==="BRG2")return S.brgSrc[lb==="BRG1"?0:1]!=="OFF"?"sel":"";
  if(S.pfdSoft===1&&S.pfd.insetLayers.TRAFFIC===2&&(lb.startsWith("DCLTR")||["WX LGND","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR"].includes(lb)))return "dim"; // traffic only [DA40 guide p. 20-21]
  if(lb==="WX LGND")return S.pfd.wxLgnd?"sel":"";
  if(["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR"].includes(lb))return S.pfd.insetLayers[lb]?"sel":"";
      if(["STBY","ON","ALT","GND"].includes(lb))return S.xpdr.mode===lb?"sel":"";
  if(lb==="SNGL CUE")return S.pfd.fdFormat==="SNGL"?"sel":"";
  if(lb==="X POINTR")return S.pfd.fdFormat==="XPOINTR"?"sel":"";
  if(lb.startsWith("OPTN"))return S.pfd.windMode===+lb.slice(5)?"sel":"";
  if(lb==="OFF"&&S.pfdSoft===6)return S.pfd.windMode===0?"sel":"";
  if(lb==="SYN TERR")return S.pfd.svt.terr?"sel":"";
  if(SVT_KEYS[lb])return !S.pfd.svt.terr||lb==="PATHWAY"&&svt.state==="none"?"dim":S.pfd.svt[SVT_KEYS[lb]]?"sel":""; // only with SYN TERR [guide p. 489]
  if(lb==="METERS")return metersOn()?"sel":"";
  if(lb==="IN"||lb==="HPA")return (S.pfd.baroUnit??(S.pfd.altUnit==="HPA"?"HPA":"IN"))===lb?"sel":"";
  if(lb==="360 HSI")return S.pfd.hsiFormat==="360"?"sel":"";
  if(lb==="ARC HSI")return S.pfd.hsiFormat==="ARC"?"sel":"";
  if(lb==="ALERTS")return S.pfdPanel==="ALERTS"||S.alerts.length||(S.alertsOver||[]).length||casRows().length?"sel":""; // black on white while there are any [guide p. 589]
  if(["WARNING","CAUTION","ADVISORY"].includes(lb))return Math.floor(S.time*2)%2?"":{WARNING:"warn",CAUTION:"caut",ADVISORY:"sel"}[lb]; // flashes [guide Fig A-2 to A-4]
 }
 if(typeof mfdSoftState==="function")return mfdSoftState(lb);
 return ""; }
function drawSoftkeys(c,labels,unit){
 if(S.softkeys===false)labels=[]; // a host without the keys
 // Strip h27 y741-768 [E], cells pitch85 x=2+85i, label centre y754.5
 rect(c,0,741,1024,27,C.panel);LN(c,0,741.5,1024,741.5,"#808080",1);
 labels.forEach((lb,i)=>{const x=2+85*i,st=lb?softState(unit,lb):"";
  const box={sel:"#C0C0C0",warn:C.red,caut:C.yel}[st];if(box)rect(c,x+1,742,83,25,box);
  if(i<11)LN(c,86+85*i+.5,741,86+85*i+.5,768,"#808080",1);
  if(lb)txt(c,lb,x+42.5,754.5,14,st==="sel"||st==="caut"?C.blk:st==="dim"?"#707070":C.w,"c");});
}
// PFD windows, lower right corner [guide Fig 2-5, 4-8, 4-29, 5-52, 5-57]: a small cyan
// title over a rule, white labels, cyan values with small units, and the field the
// cursor is on in black on cyan. Rows and columns are the figures' own.
const WIN={x:708,w:306,h:221,bottom:655};
function pfdWin(c,title,h){const{x,w}=WIN,y=WIN.bottom-(h||WIN.h);
 rect(c,x,y,w,WIN.bottom-y,C.blk,C.w);rect(c,x+1,y+1,w-2,WIN.bottom-y-2,null,C.w);
 txt(c,title,x+w/2,y+9.5,14,C.cyn,"c");winRule(c,y+18);return y;}
function winRule(c,y,col){rect(c,WIN.x+3,y,WIN.w-6,1,col||C.w);}
function winLab(c,s,x,y,align){txt(c,s,WIN.x+x,y+1.5,14,C.w,align);} // on the values' baseline
// A value; its unit is set small. on = the cursor is on it, w = the cursor's width.
// A number as it is entered, the place the cursor is on highlighted; false when it isn't this one
function numDraw(c,key,x,y,align){const n=S.num;if(!n||n.key!==key)return false;let px=align==="r"?x-txtW(c,n.ch.join(""),17):align==="c"?x-txtW(c,n.ch.join(""),17)/2:x;
 n.ch.forEach((s,i)=>{const w=txtW(c,s,17),on=i===n.pos||n.tpl[n.pos]==="*"&&i<2;if(on)rect(c,px-.5,y-10,w,20,C.cyn);txt(c,s,px,y,17,on?C.blk:C.cyn);px+=w;});return true;}
// Slanted: compensated for temperature [guide p. 246]
function slant(c,s,x,y,pix,col,align){c.save();c.translate(x,y);c.transform(1,0,-.22,1,0,0);txt(c,s,0,0,pix,col,align);c.restore();}
function winVal(c,s,x,y,o){o=o||{};s=String(s);if(o.num&&numDraw(c,o.num,WIN.x+x,y,o.align))return;
 const m=/^(.*[\d_])(KT|KPH|NM|KM|FT|M)(\*?)$/.exec(s),a=m?m[1]:s,u=m?m[2]:"",z=m?m[3]:"";
 const wa=txtW(c,a,17),wu=u?txtW(c,u,14):0,w=wa+wu+(z?txtW(c,z,17):0);
 const x0=WIN.x+x-(o.align==="r"?w:0),col=o.on?C.blk:o.col||C.cyn;
 if(o.on)rect(c,x0-2,y-9,(o.w||w+2)+1,19,C.cyn);
 txt(c,a,x0,y,17,col);if(u)txt(c,u,x0+wa,y+1.5,14,col);if(z)txt(c,z,x0+wa+wu,y,17,col);}
// Arrowheads beside a choice: green on the side that still has another one
function winArrow(c,x,y,dir,more){x+=WIN.x;
 poly(c,[[x+dir*3.5,y],[x-dir*3.5,y-6.5],[x-dir*3.5,y+6.5]],more?C.grn:"#505050");}
function winButton(c,s,x,y,w,on){x+=WIN.x;rect(c,x,y,w,33,C.blk,"#808080");
 rect(c,x,y,w-1,2,C.w);rect(c,x,y,2,32,C.w);
 if(on)rect(c,x+w/2-txtW(c,s,17)/2-2,y+7,txtW(c,s,17)+4,19,C.cyn);
 txt(c,s,x+w/2,y+16,17,on?C.blk:C.w,"c");}
function winScroll(c,y0,y1,first,shown,all,x=WIN.x+293){if(all<=shown)return;const h=y1-y0;
 poly(c,[[x+2.5,y0-5],[x+5,y0-1],[x,y0-1]],"#808080");poly(c,[[x+2.5,y1+5],[x+5,y1+1],[x,y1+1]],"#808080");
 rect(c,x,y0,5,h,"#A0A0A0");
 const t=Math.max(12,h*shown/all);rect(c,x,y0+(h-t)*first/(all-shown),5,t,C.blk,C.w);}
// The choices for a field, in a small raised window under it [guide Fig 5-94, 5-130, 5-131].
// `items` are [text, small letters after it]; taller than `vis` lines, it scrolls [guide p. 8].
function pickList(c,x,y,{items,at},vis,ymax){const n=Math.min(items.length,vis),off=clamp(at-(n>>1),0,items.length-n),bar=items.length>n?12:0,
  tw=([s,small])=>textGps(c,s,0,0,null)+(small?txtW(c," ",17)*.6+txtW(c,small,14):0),w=Math.max(...items.map(tw))+34+bar,h=26+20*n;y=Math.min(y,ymax-h);
 raised(c,x,y,w,h);rect(c,x+7,y+7,w-14,h-14,C.blk);rect(c,x+10,y+10,w-20,h-20,null,C.w);
 items.slice(off,off+n).forEach((it,i)=>{const on=off+i===at,yy=y+23+20*i,col=on?C.blk:C.cyn;if(on)rect(c,x+14,yy-9,w-28-bar,19,C.cyn);
  const e=textGps(c,it[0],x+17,yy,col);if(it[1])txt(c,it[1],e+(it[2]?0:txtW(c," ",17)*.6),yy+1.5,14,on?C.blk:it[2]||C.w);});
 winScroll(c,y+20,y+h-20,off,n,items.length,x+w-22);}
// An approach's name, its GPS in small letters; gives back where it ends
function textGps(c,s,x,y,col){titleParts(s).forEach((t,i)=>{const small=t==="GPS",pix=small?14:17;if(i===2)x+=txtW(c," ",17);
 if(col)txt(c,t,x,y+(small?1.5:0),pix,col);x+=txtW(c,t,pix);});return x;}
// Raised gray panel: page menus and lists of choices [guide Fig 2-5, 4-29]
function raised(c,x,y,w,h){rect(c,x,y,w,h,"#404040");
 poly(c,[[x,y],[x+w,y],[x+w-6,y+6],[x+6,y+6],[x+6,y+h-6],[x,y+h]],"#808080");
 poly(c,[[x+w,y+h],[x+w,y],[x+w-6,y+6],[x+w-6,y+h-6],[x+6,y+h-6],[x,y+h]],"#202020");}
function winList(c,x,y,items,on,w=69){x+=WIN.x;raised(c,x,y,w,26+20*items.length);
 rect(c,x+7,y+7,w-14,12+20*items.length,C.blk);rect(c,x+10,y+10,w-20,6+20*items.length,null,C.w);
 items.forEach((s,i)=>winVal(c,s,x-WIN.x+16,y+23+20*i,{on:s===on,w:w-29}));}

function drawSetup(c){const y=pfdWin(c,"PFD SETUP MENU"),w=S.pfd.setup;
 [0,1].forEach(r=>{const yy=y+34+28*r,l=setupLight(r),at=k=>w.row===r&&w.col===k&&!w.pick,key=w.kind[r]==="KEY",n=(r?"MFD ":"PFD ")+w.kind[r];
  if(at(0))rect(c,WIN.x+13,yy-8,txtW(c,n,14)+5,18,C.cyn);txt(c,n,WIN.x+15,yy+1.5,14,at(0)?C.blk:C.w);
  winArrow(c,8,yy,-1,key);winArrow(c,105,yy,1,!key);
  if(at(1))rect(c,WIN.x+121,yy-9,82,19,C.cyn);txt(c,l.mode,WIN.x+162,yy,17,at(1)?C.blk:C.cyn,"c");
  winVal(c,l.pct.toFixed(2)+"%",293,yy,{align:"r",on:at(2)});});
 if(w.pick)winList(c,115,y+24+28*w.row,["AUTO","MANUAL"],w.pick,95);}
// Manual display backlight. AUTO follows the cockpit's light, which isn't simulated.
function dimScreen(c,l){if(l.mode==="MANUAL"&&l.pct<100){c.save();c.globalAlpha=.9*(1-l.pct/100);rect(c,0,0,1024,768,C.blk);c.restore();}}

function drawReferences(c){const y=pfdWin(c,"REFERENCES",S.refs.minsMode==="TEMP COMP"?217:195),R=S.refs,at=k=>R.field===k,e=Math.abs(S.timer.elapsed),two=n=>String(Math.floor(n)).padStart(2,"0");
 winLab(c,"TIMER",7,y+33);winVal(c,two(e/3600)+":"+two(e/60%60)+":"+two(e%60),70,y+33,{on:at("time"),num:"tmr"});winVal(c,S.timer.mode==="DOWN"?"DN":"UP",172,y+33,{on:at("dir")});
 winVal(c,timerPrompt(),222,y+33,{on:at("start")});winRule(c,y+47);
 [["GLIDE","vglide"],["Vr","vr"],["Vx","vx"],["Vy","vy"]].forEach(([l,k],i)=>{const yy=y+61+22*i,on=!!(R.on&&R.on[k]);
  winLab(c,l,7,yy);winVal(c,R[k]+"KT"+(R[k]!==acft().speeds[k]?"*":""),117,yy,{on:at(k)}); // * = not the default [guide p. 51]
  winArrow(c,234,yy,-1,on);winVal(c,on?"ON":"OFF",261-txtW(c,on?"ON":"OFF",17)/2,yy,{on:at(k+".on")});winArrow(c,288,yy,1,!on);});
 winRule(c,y+163);
 winLab(c,"MINIMUMS",7,y+178);minsRow(c,99,y+178,288,R.field==="minsMode"?0:R.field==="mins"?1:R.field==="minsTemp"?2:-1,7,y+200);}
// OFF, BARO or TEMP COMP and the altitude, then the temperature with the altitude it gives [guide Fig 2-41]
function minsRow(c,x,y,right,at,tx,ty,apt){const R=S.refs,m=R.minsMode;
 winArrow(c,x,y,-1,m!=="OFF");winVal(c,m,x+10,y,{on:at===0});winArrow(c,x+17+txtW(c,m,17)+4,y,1,m!=="TEMP COMP");
 if(m!=="OFF"||at===1)winVal(c,R.mins+"FT",right,y,{align:"r",on:at===1,num:"mins"});
 if(m!=="TEMP COMP")return;const l="TEMP AT "+(apt||minsApt());winLab(c,l,tx,ty);
 winVal(c,(R.minsTemp??"__")+"\u00b0C",tx+txtW(c,l,14)+10,ty,{on:at===2,num:"minsTemp"});if(R.minsTemp!=null)slant(c,minsAlt(apt)+"FT",WIN.x+right,ty,14,C.w,"r");}

// The best approach at an airport, VFR without one [guide Fig 5-35]
function approachAt(id){const l=((PROCDB[id]||{}).APR||[]).map(p=>p.name);
 for(const[t,re]of[["ILS",/ILS/],["LOC",/LOC/],["GPS",/RNAV|RNP|GPS/],["VOR",/VOR/],["NDB",/NDB/]])if(l.some(n=>re.test(n)))return t;
 return "VFR";}
// City, use, time zone and region aren't in the data [U]
function drawAirportInfo(c,a){const y=pfdWin(c,"AIRPORT INFORMATION"),dm=(v,p,n,w)=>{const m=Math.round(Math.abs(v)*6000);
  return (v<0?n:p)+String(Math.floor(m/6000)).padStart(w,w>2?"0":" ")+"°"+(m%6000/100).toFixed(2).padStart(5,"0")+"'";};
 rect(c,WIN.x+7,y+22,292,58,null,C.w);winVal(c,a.id,12,y+34);drawMapSymbol(c,a,WIN.x+88,y+34,.85);winVal(c,a.city||"",106,y+34);winVal(c,(a.name||"").toUpperCase().slice(0,28),12,y+64);
 rect(c,WIN.x+7,y+83,292,58,null,C.w);winVal(c,a.rstr?"PRIVATE":"PUBLIC",12,y+95);winVal(c,wptUtc(a),124,y+95);winVal(c,wptRegion(a),12,y+125);if(a.elev!=null)winVal(c,Math.round(a.elev)+"FT",295,y+95,{align:"r"});
 rect(c,WIN.x+7,y+144,292,58,null,C.w);winVal(c,dm(a.lat,"N ","S ",2),12,y+156);winVal(c,dm(a.lon,"E","W",3),12,y+177);
 winVal(c,"BACK",292,y+188,{align:"r",on:true});}
// As on the MFD: the unit has no CTAF [guide p. 170, Fig 5-35, Table 5-5]
const nrstFreqName=a=>a.towered?"TOWER":(wptFreqs(a).find(([,f])=>Math.abs(f-a.freq)<.003)||["OTHER"])[0];
function drawNearest(c){const rows=nearestApt().slice(0,25),info=S.pfd.nrstInfo&&rows[clamp(S.pfd.nrstIdx||0,0,rows.length-1)];
 if(info)return drawAirportInfo(c,info);
 const y=pfdWin(c,"NEAREST AIRPORTS");
 if(!rows.length)return winVal(c,"NONE WITHIN 200NM",7,y+33);
 const idx=clamp(S.pfd.nrstIdx||0,0,rows.length-1),first=clamp(idx-1,0,Math.max(rows.length-3,0));
 rows.slice(first,first+3).forEach((a,i)=>{const yy=y+33+63*i;
  const cur=first+i===idx&&S.pfd.nrstCur;winVal(c,a.id,7,yy,{on:cur&&!S.pfd.nrstFreq});drawMapSymbol(c,a,WIN.x+70,yy,.85);
  winVal(c,navAng((a.brg)),126,yy,{align:"r"});winVal(c,U.dis(a.dist),209,yy,{align:"r"});
  winVal(c,approachAt(a.id),287,yy,{align:"r"});
  winLab(c,nrstFreqName(a),8,yy+24);winVal(c,a.freq?(+a.freq).toFixed(3):"_______",153,yy+24,{align:"r",on:cur&&!!S.pfd.nrstFreq});
  winLab(c,"RNWY",166,yy+24);winVal(c,((a.rwy||"").match(/(\d+)FT/)?.[1]||"____")+"FT",287,yy+24,{align:"r"});
  rect(c,WIN.x+8,yy+41,282,1,"#808080");});
 winScroll(c,y+26,y+206,first,3,rows.length);}

function drawFlightPlan(c){onUnit("PFD",()=>drawPlanWindow(c));}
function drawPlanWindow(c){const y=pfdWin(c,"FLIGHT PLAN"),L=aprLoaded(),rows=fplRows(),n=5,at=i=>y+75+29*i,to=legTo();
 winVal(c,(S.fpl[0]||"_____")+" / "+(L?L.apt:S.fpl.length>1?S.fpl[S.fpl.length-1]:"_____"),47,y+33);winRule(c,y+44);
 txt(c,"DTK",WIN.x+204,y+56.5,14,C.w,"r");txt(c,"DIS",WIN.x+284,y+56.5,14,C.w,"r");
 const cur=fplAt(),first=clamp(cur-n+2,0,Math.max(rows.length-n,0));
 rows.slice(first,first+n).forEach((r,i)=>{const yy=at(i),on=S.pfd.fplCursorOn&&first+i===cur,x=27+8*(r.ind||0);
  if(r.type==="hold"){winVal(c,r.label,37,yy,{on});winVal(c,navAng((r.course)),205,yy,{align:"r"});return winVal(c,S.hold&&S.hold.active&&S.hold.idx===r.of?U.dis(distNm(S,wpt(S.hold.fix)||S)):r.mode==="DIST"?U.dis(r.len):holdTime(r.len),284,yy,{align:"r"});}
  if(r.type==="header"){let x0=17;titleParts(r.label).forEach((s,k)=>{const pix=k===1?12:17,w=txtW(c,s,pix);if(on)rect(c,WIN.x+x0-2,yy-9,w+4,19,C.cyn);txt(c,s,WIN.x+x0,yy+(k===1?2:0),pix,on?C.blk:C.w);x0+=w+(k?3:0);});return;} // section titles white
  if(r.type==="blank")return winVal(c,"_____",x,yy,{on,w:120});
  const st=legShown(r),[id0,ofs]=idParts(r.id);winVal(c,id0+(ptkAt(r.idx)?"-p":""),x,yy,{on:on&&!(S.num&&S.num.key==="atk"),w:120});if(ofs)txt(c,ofs,WIN.x+x+5+txtW(c,id0,17),yy+1.5,14,on?C.blk:C.cyn);
  if(on&&numDraw(c,"atk",WIN.x+x+12+txtW(c,r.id,17),yy))return;
  if(legRole(r.idx))txt(c,legRole(r.idx),WIN.x+x+7+txtW(c,r.id,17),yy+1.5,14,on?C.blk:C.w);
  if(!r.idx)return;
  const w=wpt(r.id)||{};if(w.hdg)txt(c,"hdg",WIN.x+163,yy+1.5,14,C.w,"r"); // a heading [DA62 guide p. 210]
  winVal(c,st&&st.dtk!=null?navAng((st.dtk)):"___°",205,yy,{align:"r"});winVal(c,st&&w.kind!=="MAN"?U.dis(st.dis):"____NM",284,yy,{align:"r"});});
 // Active leg: an arrow from the last waypoint to the next; direct-to and vectors to final have no start
 const row=id=>rows.findIndex(r=>S.hold&&S.hold.active&&id===to?r.type==="hold"&&r.of===id:r.idx===id)-first,x=WIN.x+5;
 if(to>=0){const lone=S.directTo||S.proc.vtf||S.hold&&S.hold.active,a=lone?row(to):row(to-1),b=row(to);
  c.save();c.beginPath();c.rect(WIN.x+3,y+62,24,146);c.clip();
  if(!S.directTo){rect(c,x,at(a)-2,16,5,C.mag);rect(c,x,at(a)-2,5,at(b)-at(a)+5,C.mag);}
  rect(c,x,at(b)-2,10,5,C.mag);poly(c,[[x+16,at(b)+.5],[x+9,at(b)-6],[x+9,at(b)+7]],C.mag);c.restore();}
 winScroll(c,y+72,y+192,first,n,rows.length);}
// The FMS windows on the PFD, over the flight plan's place
function drawPfdWptEntry(c){const e=S.wpe,q=wpeMatch(),own={lat:S.lat,lon:S.lon},y=pfdWin(c,e.dup?"DUPLICATE WAYPOINTS":"WAYPOINT INFORMATION");
 if(e.dup){winVal(c,e.text||q.id,7,y+33);winRule(c,y+48);const n=4,o=Math.max(0,e.dup.at-n+1);e.dup.l.slice(o,o+n).forEach((w,i)=>{const yy=y+70+26*i;winVal(c,WPT_KIND_NAME[w.kind]||w.kind,7,yy);drawMapSymbol(c,w,WIN.x+88,yy,.85);winVal(c,navAng((brgTo(own,w))),120,yy,{on:o+i===e.dup.at});winVal(c,U.dis(distNm(own,w)),292,yy,{align:"r"});});
  return txt(c,'Press "ENT" to select or "CLR" to cancel',WIN.x+WIN.w/2,y+196,14,C.w,"c");} // the guide shows only the MFD's [U]
 if(e.use==="DTO"){drawDirectTo(c,q||{id:"",name:"",none:true});if(e.tab!=null)wpeList(c,e,WIN.x+7,y+50);return;}
 wpeText(c,e,q,WIN.x+7,y+33,17);cityText(c,e,q,WIN.x+104,y+33,20);facText(c,e,q,WIN.x+7,y+62,28);if(q)drawMapSymbol(c,q,WIN.x+88,y+33,.85);winRule(c,y+76);
 winLab(c,"BRG",7,y+100);winVal(c,q?navAng((brgTo(own,q))):"___\u00b0",43,y+100);winLab(c,"DIS",173,y+100);winVal(c,q?U.dis(distNm(own,q)):NO_DIS(),217,y+100);
 txt(c,wpeDups(q).length>1?'Press "ENT" for dups':'Press "ENT" to accept',WIN.x+WIN.w/2,y+196,14,C.w,"c");if(e.tab!=null)wpeList(c,e,WIN.x+7,y+50);}
function drawPfdFplWin(c){const w=S.fplWin,L=aprLoaded(),v=(f,s,x,yy,o)=>winVal(c,s,x,yy,{on:w.field===f,...o});
 if(w.kind==="PTK"){const y=pfdWin(c,"PARALLEL TRACK"),on=ptkOn(),why=on?"":ptkWhy(ptkNm(w)),col=on?"#008080":C.cyn;
  winLab(c,"DIRECTION",7,y+33);v(0,w.right?"RIGHT":"LEFT",292,y+33,{align:"r",col});winLab(c,"DISTANCE",7,y+59);v(1,U.dis(w.nm).replace(/\.0/,""),292,y+59,{align:"r",col});winRule(c,y+73);
  winLab(c,"STATUS",7,y+92);if(on||why){txt(c,on?"Parallel Track Active":"Parallel Track Unavailable",WIN.x+WIN.w/2,y+116,17,C.w,"c");if(why)txt(c,why,WIN.x+WIN.w/2,y+138,17,C.w,"c");}
  return winButton(c,on?"CANCEL PARALLEL TRACK?":"ACTIVATE PARALLEL TRACK?",18,y+180,264,w.field===2);}
 if(w.kind==="COMP"&&L&&L.p){const y=pfdWin(c,"TEMPERATURE COMPENSATION"),alt=altTarget(L.p.alt[L.faf]),s=U.alt(Math.round(tempAlt(alt,(wpt(L.apt)||{}).elev||0,w.temp)/10)*10),m=/^(.*?)(FT|M)$/.exec(s),u=txtW(c,m[2],14);
  winLab(c,"TEMP AT "+L.apt,7,y+33);v(0,w.temp+"\u00b0C",292,y+33,{align:"r"});winVal(c,L.faf,7,y+66);winLab(c,"faf",14+txtW(c,L.faf,17),y+66);winVal(c,U.alt(alt),292,y+66,{align:"r"});
  winLab(c,"COMPENSATED ALT",7,y+99);txt(c,m[2],WIN.x+292-u,y+100.5,14,C.cyn);slant(c,m[1],WIN.x+292-u-txtW(c,m[1],17),y+99,17,C.cyn);
  return winButton(c,compOn()?"CANCEL COMPENSATION?":"ACTIVATE COMPENSATION?",18,y+180,264,w.field===1);}
 const y=pfdWin(c,"CLOSEST POINT OF FPL"),p=w.to;winLab(c,"REFERENCE WAYPOINT",7,y+33);winVal(c,w.id||"______",292,y+33,{align:"r",on:!p});winRule(c,y+50);
 winVal(c,p?p.id:"______",7,y+72);winLab(c,"BRG",7,y+102);winVal(c,p?navAng((p.brg)):"___\u00b0",50,y+102);winLab(c,"DIS",160,y+102);winVal(c,p?U.dis(p.dis):"____NM",292,y+102,{align:"r"});}
function drawPfdHold(c){const h=S.holdEdit,y=pfdWin(c,"HOLD AT"),v=(f,s,x,yy,o)=>winVal(c,s,x,yy,{on:h.field===f,...o});
 winLab(c,"HOLD "+holdSide(h)+" OF",7,y+33);winVal(c,h.fix,292,y+33,{align:"r"});
 winLab(c,"COURSE",7,y+59);v(0,String(h.course).padStart(3,"0")+"°",82,y+59,{num:"hcrs"});v(1,h.dir,292,y+59,{align:"r"});winRule(c,y+73);
 winLab(c,"LEG",7,y+90);v(2,h.mode,82,y+90);v(3,h.mode==="TIME"?holdTime(h.len):U.dis(h.len),292,y+90,{align:"r",num:"hlen"});
 winLab(c,"TURN",7,y+117);v(4,h.turn,82,y+117);winRule(c,y+131);
 winLab(c,"EXPECT FURTHER CLEARANCE",7,y+148);v(5,(h.efc?h.efc.slice(0,2)+":"+h.efc.slice(2):"__:__")+"UTC",292,y+148,{align:"r",num:"hefc"});
 winButton(c,h.here||h.dto?"ACTIVATE?":"LOAD?",189,y+180,113,h.field===6);}
function drawPfdAirway(c){const w=S.awy,y=pfdWin(c,"SELECT AIRWAY"),row=(l,s,i,f)=>{winLab(c,l,7,y+36+32*i);winVal(c,s,118,y+36+32*i,{on:w.field===f});};
 row("ENTRY",w.entry,0,-1);row("AIRWAY",w.list[w.ai],1,0);row("EXIT",w.exits[w.ei],2,1);
 const n=(airwayFixes(w.list[w.ai],w.entry,w.exits[w.ei])||[]).length-1;winLab(c,"WAYPOINTS",7,y+132);winVal(c,n,118,y+132);
 winButton(c,"LOAD?",4,y+183,113,w.field===2);}

function drawProcedures(c){const P=S.proc;
 if(P.view==="window"){const y=pfdWin(c,"PROCEDURES");
  PROC_OPTIONS.forEach((o,i)=>winVal(c,o,7,y+36+29*i,{on:i===P.option,col:procOptionDisabled(i)?"#606060":C.cyn}));
  return;}
 const kind={APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[P.kind],y=pfdWin(c,kind+" LOADING"),p=procSel(),act=P.kind==="APR"&&S.procCursor===1;
 const on3=P.stage===3;
 [["AIRPORT",S.procAirport],[kind,p?p.name:procList(S.procAirport,P.kind).length?"____":"NONE"],
  ...P.kind==="DEP"?[["RUNWAY",p?procRwy():"____"]]:[],["TRANSITION",procTrans()||"____"],...P.kind==="ARR"?[["RUNWAY",p?procRwy():"____"]]:[],
  ...P.kind==="APR"?[["MINIMUMS",null]]:[]]
  .forEach(([l,v],i)=>{winLab(c,l,7,y+36+32*i);if(v===null)return minsRow(c,112,y+36+32*i,292,on3?P.mf:-1,7,y+59+32*i,S.procAirport);const iaf=l==="TRANSITION"&&P.kind==="APR"&&p&&iafOf(p,procTrans())===procTrans(),on=P.stage===i;
   if(i===1&&p){if(on)rect(c,WIN.x+116,y+59,textGps(c,procShort(p),0,0,null)+5,19,C.cyn);textGps(c,procShort(p),WIN.x+118,y+68,on?C.blk:C.cyn);}
   else{winVal(c,v,118,y+36+32*i,{on});if(iaf)txt(c,"iaf",WIN.x+124+txtW(c,v,17),y+37.5+32*i,14,C.w);}});
 winButton(c,"LOAD?",4,y+183,113,P.stage===4&&!act);if(P.kind==="APR")winButton(c,"ACTIVATE?",189,y+183,113,P.stage===4&&act);
 const L=procChoices();if(L)pickList(c,WIN.x+114,y+47+32*P.stage,L,6,WIN.bottom-2);}

function drawDirectTo(c,q){const D=S.dtoWin,own=S.wpe&&S.wpe.use==="DTO"&&S.wpe.unit==="PFD",w=q?q.none?null:q:wpt(D.id),act=D.stage==="activate",f=s=>({on:D.stage===s});
 const y=pfdWin(c,"DIRECT TO"),me={lat:S.lat,lon:S.lon},b=w?brgTo(me,w):0,brg=w?navAng((b)):"___°";
 if(own)wpeText(c,S.wpe,w,WIN.x+7,y+33,17);else winVal(c,w?w.id:"_____",7,y+33,{...f("edit"),w:60});if(w){drawMapSymbol(c,w,WIN.x+88,y+33,.85);}
 cityText(c,own?S.wpe:null,w,WIN.x+104,y+33,20,D.stage==="city");facText(c,own?S.wpe:null,w,WIN.x+7,y+62,28,D.stage==="fac");winRule(c,y+76); // [guide Fig 5-52]
 winLab(c,"ALT",7,y+90);winVal(c,D.alt!=null?U.alt(D.alt):"_____FT",43,y+90,{...f("alt"),num:"dalt"});winLab(c,"OFFSET",173,y+90);winVal(c,(D.ofs||"+0")+"NM",287,y+90,{align:"r",...f("ofs"),num:"dofs"});winRule(c,y+105);
 winLab(c,"BRG",7,y+120);winVal(c,brg,43,y+120);winLab(c,"DIS",173,y+120);winVal(c,w?U.dis(distNm(me,w)):"____NM",217,y+120);
 winLab(c,"CRS",7,y+149);winVal(c,D.crs!=null?navAng((D.crs)):brg,43,y+149,{...f("crs"),num:"dcrs"});
 winButton(c,"ACTIVATE?",4,y+185,110,act);winButton(c,"HOLD?",217,y+185,75,D.stage==="hold");} // [guide Fig 5-52]

function drawDmeTuning(c){const y=pfdWin(c,"DME TUNING"),dw=S.pfd.dmeWin;
 winLab(c,"DME",7,y+31);winLab(c,"MODE",67,y+31);winVal(c,dw.src,118,y+31,{on:true});
 if(dw.pick)winList(c,119,y+48,DME_MODES,dw.pick);}

// Alerts Window, lower right, only while the softkey asks for it: three messages of two
// lines, a rule under each, the FMS knob scrolls [guide p. 73, Fig 2-32]
function drawAlerts(c){const y=pfdWin(c,"ALERTS",193),x=WIN.x,over=S.alertsOver||[],msgs=S.alerts.length||over.length?[...S.alerts,...over]:["NO ALERTS"],n=3; // gray when it is over [guide p. 592]
 const first=clamp(S.pfd.alertIdx||0,0,Math.max(msgs.length-n,0));
 msgs.slice(first,first+n).forEach((m,i)=>{const yy=y+33+55*i,l=[""];
  for(const word of m.split(" ")){const s=(l[l.length-1]+" "+word).trim();if(l[l.length-1]&&txtW(c,s,17)>281)l.push(word);else l[l.length-1]=s;}
  l.slice(0,2).forEach((s,k)=>txt(c,s,x+6,yy+24*k,17,first+i>=S.alerts.length&&over.length?"#909090":C.w));
  if(yy+38<y+190)rect(c,x+6,yy+38,284,1,"#808080");});
 winScroll(c,y+27,y+183,first,n,msgs.length);}
const PFD_WINDOWS={ALERTS:drawAlerts,TMR:drawReferences,NRST:drawNearest,FPL:drawFlightPlan,PROC:drawProcedures,DTO:drawDirectTo,DME:drawDmeTuning};
function drawPageMenu(c,x,y,all,at,off=[],foot){const n=Math.min(all.length,14),first=clamp(at-n+2,0,all.length-n),items=all.slice(first,first+n),on=at-first,h=9+31*n; // scrolls past 14
 raised(c,x,y,296,h+(foot?130:63)); if(foot){txt(c,"Press the FMS CRSR knob to",x+148,y+h+79,14,C.w,"c");txt(c,"return to base page",x+148,y+h+104,14,C.w,"c");}
 txt(c,"PAGE MENU",x+148,y+19.5,14,C.w,"c");
 rect(c,x+19,y+43,257,h,C.blk,C.w);rect(c,x+36,y+35,74,17,C.blk,C.w);rect(c,x+36,y+34,74,3,"#404040");
 txt(c,"OPTIONS",x+73,y+43.5,14,C.w,"c");
 items.forEach((s,i)=>winVal(c,s,x-WIN.x+26,y+70+31*i,{on:i===on,w:240,col:off.includes(s)?"#606060":C.cyn}));
 if(all.length>n){const t=(h-12)*n/all.length;rect(c,x+270,y+49+(h-12-t)*first/(all.length-n),4,t,"#C0C0C0");}}
// Transponder Data Box [guide Fig 4-32 to 4-38]: code, mode (IDNT for 18 s), R at each
// reply. A code being entered: black digits on green, in a frame.
function drawXpdrBox(c){if(!S.xpdr)return;const X=S.xpdr,mode=X.mode,col=X.mode==="STBY"?C.w:C.grn,y=674;
 rect(c,720,661,171,25,C.blk,C.w);
 if(failOn("xpdr")){txt(c,"XPDR FAIL",805.5,y,17,C.yel,"c");redX(c,720,661,171,25);return;} // [guide p. 592]
 txt(c,"XPDR",724,y,14,C.w);
 if(X.entry!=null){rect(c,772,664,44,19,null,C.grn);
  const w=txtW(c,X.entry,17);if(w)rect(c,772,664,w+3,19,C.grn);txt(c,X.entry,774,y,17,C.blk);}
 else txt(c,String(X.code).padStart(4,"0"),774,y,17,col);
 txt(c,X.ident>0?"IDNT":mode,830,y,17,X.ident>0?C.grn:col);
 if(X.reply>0&&X.mode!=="STBY")txt(c,"R",885,y,14,C.w,"r");}
// System Time Box [guide Fig 4-32]
function drawTimeBox(c){const k=measured("clock")||clockStrings();
 rect(c,890,661,134,25,C.blk,C.w);txt(c,k.zone,895,674,14,C.w);txt(c,k.hms,1021,674,17,C.w,"r");}
function drawPFD(c){
 if(failOn("pfdDisplay")&&!S._reversion){c.clearRect(0,0,1024,768);
  rect(c,0,0,1024,768,C.blk);txt(c,"PFD FAILURE",512,368,25,C.yel,"c");
  redX(c,312,184,400,400);return;}
 if((S.pfdSoft===3||S.pfdSoft===4)&&S.xpdrSoftAt!=null&&S.time-S.xpdrSoftAt>45){
  S.pfdSoft=0;S.xpdr.entry=null;S.xpdrSoftAt=null;} // 45s XPDR softkey inactivity -> top [guide]
 codeClock();
 c.clearRect(0,0,1024,768);rect(c,0,0,1024,768,C.blk);
 c.save();c.translate(0,56);
 drawAttitude(c);
 drawTapes(c);
 drawHSI(c);
 drawTerAnn(c,604,S.lowAltAt!=null?64:39); // under LOW ALT, which has its place [I]
 if(S.lowAltAt!=null&&(S.time-S.lowAltAt>5||Math.floor(S.time*2)%2===0)){ // flashes for some seconds [guide p. 76, Fig 2-37]
  rect(c,604,39,92,21,C.yel,C.w);txt(c,"LOW ALT",650,49.5,17,C.blk,"c");}
 if(S.trafficTa&&(S.time-S.trafficTaAt>5||Math.floor(S.time*2)%2===0)){ // flashes for 5 s [guide p. 413, Fig 6-159]
  rect(c,248,34,76,22,C.yel);txt(c,"TRAFFIC",286,45,17,C.blk,"c");}
 {const b=S.pfd.inset&&insetBox();if(b)atLastPos(()=>drawInsetMap(c,...b));}
 // Discrete bottom boxes field y662 h24 — no full-width strip
 {const[x,y]=reversion()?[153,446]:[0,662];rect(c,x,y,87,24,C.blk,C.w); // under the true airspeed with one display left [guide p. 69]
  if(failOn("adc")||failOn("oat")){txt(c,"OAT",x+43.5,y+12,14,C.yel,"c");redX(c,x,y,87,24);}
  else{txt(c,"OAT",x+3,y+12,14,C.w);txt(c,U.temp(S.oat),x+84,y+12,14,C.w,"r");}
  // How far from the standard temperature at this altitude; beside it with two displays [guide Fig 2-1, 2-30]
  if(acft().isa&&!reversion()){rect(c,x+86,y,87,24,C.blk,C.w);if(failOn("adc")||failOn("oat")){txt(c,"ISA",x+129.5,y+12,14,C.yel,"c");redX(c,x+86,y,87,24);}
   else{const d=S.oat-(15-1.98*S.alt/1000),v=Math.round(Math.abs(S.setup.temp==="°F"?d*9/5:d));txt(c,"ISA",x+89,y+12,14,C.w);txt(c,(d<0?"-":"+")+v+S.setup.temp,x+170,y+12,14,C.w,"r");}}}
 drawXpdrBox(c);drawTimeBox(c);
 // Annunciation Window, right of the vertical speed: warnings red, cautions yellow, a
 // white line under the ones not acknowledged [guide p. 589, Fig A-1]. Grows up from y410 [E audit-pfd]
 {const rows=casRows(),fresh=rows.filter(r=>!r.ack).length,h=rows.length*20+6,y=410-h;
  if(rows.length){rect(c,876,y,148,h,"rgba(0,0,0,0.88)",C.w);
   if(fresh&&fresh<rows.length)rect(c,877,y+3+fresh*20,146,1,C.w);
   rows.forEach((r,i)=>txt(c,r.msg,880,y+13+i*20,17,r.level==="WARNING"?C.red:C.yel));}}
 // Lower-right window, one at a time
 {const f=fmsWin("PFD"),w={WPE:drawPfdWptEntry,HOLD:drawPfdHold,FPLWIN:drawPfdFplWin,AWY:drawPfdAirway}[f]||PFD_WINDOWS[pfdWindow()];if(w)w(c);if(f==="ASK")drawFmsAsk(c,WIN.x+12,WIN.bottom-WIN.h/2,WIN.w-24);}
 // ENGINE/LEAN/SYSTEM softkeys control MFD EIS strip only; no EIS on PFD [Guy Dec 21]
 if(S.pfd.setup)drawSetup(c);
 if(S.pfdMenu)drawPageMenu(c,728,0,S.pfdMenu.items,S.pfdMenu.idx,S.pfdMenu.disabled);
 c.restore();
 drawTopBar(c,"PFD");
 drawSoftkeys(c,pfdSoftLabels(),"PFD");
 if((failOn("mfdDisplay")||S.displayBackup)&&typeof drawEIS==="function")drawEIS(c); // composite [App A; DISPLAY BACKUP manual reversionary]
 dimScreen(c,S.backlight["PFD DSPL"]);}
// The Inset Map: at the lower left; with one display left at the lower right, where the engine strip does not
// cover it, unless a window is open there [guide p. 137, Fig 2-28, 8-112; under a window I]
function insetBox(){ return!reversion()?[11,435,220,220]:pfdWindow()||fmsWin("PFD")?null:[714,440,303,219]; }
if(typeof globalThis!=="undefined")globalThis.insetBox=insetBox;
function drawMiniMap(c,x,y,w,h){drawInsetMap(c,x,y,w,h);}
// Map range: the distance from top to bottom [guide p. 142], in feet below 1 NM.
function mapRangeText(nm){return nm<1?[Math.round(nm*6076/100)*100,"FT"]:[nm,"NM"];}
// Map box: gray frame, white inner edge right and bottom [guide Fig 2-34].
function mapBox(c,x,y,w,h){rect(c,x,y,w,h,"#808080");rect(c,x+1,y+1,w-2,h-2,C.w);rect(c,x+1,y+1,w-3,h-3,"#343939");}
// PFD Inset Map [guide Fig 2-34, 5-1]: square, over the OAT. The symbols and
// the orientation are the Navigation Map's [guide p. 141].
function drawInsetMap(c,x,y,w,h){
 if(S.pfd.insetLayers.TRAFFIC===2){drawTrafficMap(c,x,y,w,h,88,S.pfd.rings??1);insetFrame(c,x,y,w,h);return;}
 const idx=S.pfd.insetRangeIdx,rangeNm=RANGE_STEPS[idx]||10,sc=h/rangeNm;
 const cx=x+w/2,cy=y+h*(S.mfd.orient==="N-UP"?1/2:2/3),L=S.pfd.insetLayers;
 const itemNm=RANGE_STEPS[Math.min(idx+2,RANGE_STEPS.length-1)],clip=[x,y,w,h];
 const[num,unit]=mapRangeText(rangeNm),rw=txtW(c,num,20)+txtW(c,unit,14)+18,rx=x+w-rw-1,ry=y+h-28;
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 mapPan={panX:S.pfd.insetPanX||0,panY:S.pfd.insetPanY||0};const rot=rotForOrient(); // its own: the pointer on the MFD does not hold it
 const[ox,oy]=proj(S,cx,cy,sc,rot);
 drawBasemap(c,x,y,w,h,cx,cy,sc,rot,{rangeNm:itemNm,topo:L.TOPO,terrain:L.TERRAIN,...mapPan,grid:false,wx:wxInsetProducts()}); // no grid: LAT/LON is Off [guide Fig 5-19]
 drawAirspace(c,cx,cy,sc,rot,clip,itemNm,mapPan.panX,mapPan.panY);
 const names=drawAirways(c,cx,cy,sc,rot,clip,rangeNm);
 drawMapSymbols(c,cx,cy,sc,clip,[...names,[x+w-89,y,x+w,y+27],[rx-2,ry-2,x+w,y+h]],itemNm);
 drawAirspaceLabels(c); // shelf labels above airport markers
 drawImpact(c,cx,cy,sc,rot);
 drawOwnMarks(c,ox,oy,sc,{ring:h/4,k:idx,arc:true});
 drawOwnshipMap(c,ox,oy,S.hdg+S.magvar-rot);
 // synthetic layer overlays, labelled as such in PROGRESS
 if(L.STRMSCP)drawStrikes(c,cx,cy,sc,rot,clip,rangeNm);
 const wx=wxInsetProducts();if(wx.length)drawWxOverlay(c,cx,cy,sc,rot,clip,wx);
 if(L.TRAFFIC)drawTraffic(c,cx,cy,sc,rot,clip);
 mapPan=null;
 if(L.TRAFFIC)drawTrafficIcon(c,x+w-33,ry-28);
 if(S.pfd.wxLgnd)drawWxAges(c,wx,x+w-1,y+27); // [guide p. 295]
 mapBox(c,x+w-88,y+1,87,25);
 txt(c,{"N-UP":"NORTH UP","TRK-UP":"TRK UP","DTK-UP":"DTK UP","HDG-UP":"HDG UP"}[S.mfd.orient],x+w-44,y+14,14,C.w,"c");
 if(windShown())drawWindVector(c,x+w-90,y+1);
 mapBox(c,rx,ry,rw,27);
 txt(c,unit,x+w-7,ry+17,14,C.cyn,"r");txt(c,num,x+w-8-txtW(c,unit,14),ry+14,20,C.cyn,"r");
 drawNoGps(c,x+w/2,y+h/2,17);
 c.restore();insetFrame(c,x,y,w,h);
}
// On a map without a position to be drawn from [guide p. 284, App. A figure]
function drawNoGps(c,x,y,size){if(!noPos())return;const w=txtW(c,"NO GPS POSITION",size)+8;rect(c,x-w/2,y-size*.65,w,size*1.3,C.blk);txt(c,"NO GPS POSITION",x,y,size,C.yel,"c");}
function insetFrame(c,x,y,w,h){rect(c,x-1,y-1,w+2,h+2,null,C.w);rect(c,x-2,y-2,w+4,h+4,null,C.w);}
// Shared map symbol (sys_resource strips redrawn, spec/map-symbols):
// airport disc blue #3080FF towered / purple #A03080 non-towered
// [guide: towered blue, non-towered purple]; disc diameter by size
// class [Table 5-2 classes; px sizes redrawn [U]]: Large 23, Medium
// 19 (extracted), Small 15,
// white runway, black outline; VOR cyan hexagon 15x13, VOR/DME in
// square frame, VORTAC tabbed hexagon, DME frame+cross; NDB magenta
// double-ellipse 21x11; FIX/intersection cyan filled triangle
// 12x7 black outline [extracted idx154; guide App F]. scale 1.
// What an airport's symbol has in place of the runway: a heliport, a private one, one whose runways are not known [guide p. 633]
const aptMark=p=>p.heli?"H":p.rstr?"R":p.rwy||p.rwyTrue!=null||p.rwyLen||p.soft||(p.rwys||[]).length?"":"?";
if(typeof globalThis!=="undefined")globalThis.aptMark=aptMark;
function drawMapSymbol(c,p,x,y,scale,mapUp){
 const s=scale||1;c.save();c.translate(x,y);c.scale(s,s);
 if(p.kind==="APT"){
  const col=p.towered?"#3080FF":"#A03080";
  const r={LARGE:11.5,MEDIUM:9.5,SMALL:7.5}[aptSizeClass(p)];
  // Serviced: protruding tick marks at screen top/bottom/left/right
  // [guide]. svc = fuel on field in NASR (proxy for serviced [U]).
  const tabs=(n,w,color)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(0,-n);c.lineTo(0,n);c.moveTo(-n,0);c.lineTo(n,0);c.stroke();};
  const svc=p.svc&&!aptMark(p);if(svc)tabs(r+4.5,7.5,C.blk);
  c.beginPath();c.arc(0,0,r,0,7);
  c.fillStyle=col;c.fill();
  c.strokeStyle=C.blk;c.lineWidth=1.5;c.stroke();
  if(svc)tabs(r+3.5,5,col);
  const mark=aptMark(p); if(mark){ // no runway in it [guide App F]
   // txt y is the centre of the cap ink: the mark sits on the disc
   // centre, sized to sit inside it (was offset below centre and
   // spilling out of the bottom of the disc).
   txt(c,mark,0,0,r*1.1,C.w,"c");}
  else if(p.soft){ // soft-surface public [guide]: hollow circle centre
   c.beginPath();c.arc(0,0,r*0.42,0,7);c.strokeStyle=C.w;c.lineWidth=2;c.stroke();}
  else{c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip();
   // Runway bar aligned to longest-runway orientation [guide]. Data
   // rwy is longest runway; rwyTrue is its NASR true alignment where
   // known, else runway number magnetic + variation. Minus map-up heading
   // for track/hdg-up maps.
   const rm=/^(\d{1,2})/.exec(p.rwy||"");
   const trueHdg=p.rwyTrue!=null?p.rwyTrue:rm?+rm[1]*10+S.magvar:null;
   c.rotate(trueHdg!=null?(trueHdg-(mapUp||0)-90)*Math.PI/180:-0.6);
   rect(c,-(r-3),-0.5,2*(r-3),1,C.w);c.restore();}} // 1px runway bar [extracted]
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
 else if(p.kind==="NDB"&&p.cls&&!/LOM|LMM/.test(p.cls)){ // round and dotted; a compass locator is flat [guide p. 153, Fig 5-42]
  c.strokeStyle=C.mag;c.lineWidth=1.6;c.setLineDash([1.6,1.6]);for(const r of[7.5,4.6]){c.beginPath();c.arc(0,0,r,0,7);c.stroke();}c.setLineDash([]);
  c.beginPath();c.arc(0,0,1.8,0,7);c.fillStyle=C.mag;c.fill();}
 else if(p.kind==="NDB"){c.strokeStyle=C.mag;c.lineWidth=1.6;
  c.beginPath();c.ellipse(0,0,10.5,5.5,0,0,7);c.stroke();
  c.beginPath();c.ellipse(0,0,5.5,2.8,0,0,7);c.stroke();
  c.beginPath();c.arc(0,0,1.6,0,7);c.fillStyle=C.mag;c.fill();}
 else if(p.kind==="USER"){ // a small orange square [guide Fig 5-45]
  rect(c,-4.5,-4.5,9,9,"#FF8000",C.blk,1);}
 else{poly(c,[[0,-5],[-6,2.5],[6,2.5]],C.cyn,C.blk,1.2);}
 c.restore();
}

// Map label declutter (inset + MFD NAV MAP/FPL/WPT): labels are placed
// in priority order (active dest, FPL, towered APT, APT, VOR, NDB, FIX;
// nearer ownship first within a rank — guide Table 5-3: flight-plan
// waypoints and large airports are always displayed), above and centered first
// [guide Fig 5-22, 5-56], then beside, below and stacked offsets, and skipped
// if every side collides with an already placed label, another symbol
// (including a coincident one — only the label's own symbol is exempt),
// an obstacle box (ownship, compass-rose labels, heading box, basemap
// city/airspace labels) or the clip edge. Active/FPL labels are never
// dropped: if every candidate collides they take the least-overlapping
// one. Symbols always draw; only lower-priority labels are dropped.
// Black 1px halo keeps labels legible over the FPL line / terrain.
function placeMapLabels(c,items,syms,obstacles,clip,size,offByKind){
 const dest=mapRoute?null:activeDest();
 const rank=p=>mapFocus&&p.id===mapFocus.id?.5:dest&&p.id===dest.id?0:(mapRoute?mapRoute.pts.some(q=>q.id===p.id):p.par||S.fpl.includes(p.id))?1:
  p.kind==="APT"?{LARGE:2,MEDIUM:3,SMALL:4}[aptSizeClass(p)]:
  p.kind==="VOR"?5:p.kind==="NDB"?6:7;
 const sorted=[...items].sort((a,b)=>rank(a.p)-rank(b.p)||
  Math.hypot(a.x-(clip[0]+clip[2])/2,a.y-(clip[1]+clip[3])/2)-
  Math.hypot(b.x-(clip[0]+clip[2])/2,b.y-(clip[1]+clip[3])/2));
 const placed=[...(obstacles||[])],drawn=[];
 const overlap=(b,o)=>Math.max(0,Math.min(b[2],o[2])-Math.max(b[0],o[0]))*
  Math.max(0,Math.min(b[3],o[3])-Math.max(b[1],o[1]));
 const hit=(b,pad)=>placed.some(o=>b[0]-pad<o[2]&&b[2]+pad>o[0]&&b[1]-pad<o[3]&&b[3]+pad>o[1]);
 for(const it of sorted){
  const sz=it.size||size; // Map Setup TEXT size per symbol item [guide]
  const off=(offByKind&&offByKind[it.p.kind])||12,w=txtW(c,it.p.id,sz),h=sz;
  const dyV=h/2+9,stack=h+3;
  const over=h/2+Math.max(off-(it.p.kind==="FIX"?6:0),6)+(rank(it.p)<=1?2:0);
  const cands=[[0,-over,"c"],[off,0,"l"],[-off,0,"r"],[0,-dyV,"c"],[0,dyV,"c"],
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
  // The plan's waypoints: black on a white box, the one flown to magenta in a frame [guide Fig 5-61, 5-87]
  const rk=rank(it.p);if(rk<=1){rect(c,b[0]-3,b[1]-2,b[2]-b[0]+6,b[3]-b[1]+4,rk?C.w:C.blk,rk?C.blk:"#B0B0B0");txt(c,it.p.id,tx,ty,size,rk?C.blk:C.mag,al);placed.push([b[0]-3,b[1]-2,b[2]+3,b[3]+2]);drawn.push({id:it.p.id,box:b});continue;}
  if(sz>=12)for(const[hx,hy]of[[-1,0],[1,0],[0,-1],[0,1]])
   txt(c,it.p.id,tx+hx,ty+hy,sz,C.blk,al);
  else txt(c,it.p.id,tx+1,ty+1,sz,C.blk,al);
  txt(c,it.p.id,tx,ty,sz,C.w,al);
  placed.push(b);drawn.push({id:it.p.id,box:b});
 }
 return drawn;
}
