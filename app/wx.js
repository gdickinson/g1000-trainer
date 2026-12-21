"use strict";
/* Weather data link (XM presentation, guide ch.6) + live public data.
   Presentation follows the Pilot's Guide / trainer streams; data sources:
   - METAR live: Iowa State IEM currents (raw METAR, CORS *), NJ/NY/CT/PA ASOS
   - Winds aloft live: Open-Meteo pressure levels (CORS *, no key). AWC FB
     windtemp was discontinued 2026 (NAM retirement) and AWC has no CORS.
   - NEXRAD live: RainViewer tiles scheme 6 (NEXRAD L3 colours, CORS *),
     frame timestamp = product age. IEM ridge tiles also CORS (fallback note).
   - County warnings live: api.weather.gov alerts (CORS *).
   - TAF live: IEM taf_overview GeoJSON + nwstext (CORS *).
   - SIG/AIR live composite: IEM convective SIGMET + NWS aviation
     SIGMETs (non-convective) + IEM G-AIRMET KML (AIRMET successor).
   - SFC live: WPC coded frontal positions via IEM (current + 12-48HR).
   - CYCLONE live: NHC MapServer forecast points/track (no cone).
   - PIREP live: IEM pireps CSV, spatial filter (CORS *).
   - CELL MOV + ECHO TOP live: IEM NEXRAD storm attrs CSV (CORS *),
     OKX/DIX/ENX/BGM; DRCT is motion FROM, TOP is kft.
   - FRZ LVL live: Open-Meteo freezing_level_height grid -> contours.
   - LTNG: synthetic SAMPLE in public build; private overlay may inject a live feed.
     public build synthetic SAMPLE only (stripped at build).
   - CLD TOP: sample fixture only. GOES/GIBS satellite has no legacy
     slot and no cloud-top-height layer, so wiring it in would invent
     or mislabel a product; CLD TOP stays SAMPLE.
   Per-product live/sample state in WX.live; one product failing leaves
   the others (and its own sample fallback) untouched. A live product
   with zero items clears its sample data (empty is honest).
   Offline / fetch failure: fixture dataset, labelled SAMPLE DATA.
   Training only, not for navigation. */
const WX_EXPIRY={NEXRAD:30,"ECHO TOP":30,"CLD TOP":60,LTNG:30,"CELL MOV":30,
 "SIG/AIR":60,METAR:90,TAF:360,PIREP:180,SFC:60,"FRZ LVL":60,WIND:60,COUNTY:60,CYCLONE:60}; // guide Table 6-1
const WX_CAT_COL={VFR:"#00C000",MVFR:"#3060FF",IFR:"#FF2020",LIFR:"#FF00FF",UNKNOWN:"#808080"};
const WX_DBZ=[[15,"#04E9E7"],[20,"#019FF4"],[25,"#0300F4"],[30,"#02FD02"],[35,"#01C501"],
 [40,"#008E00"],[45,"#FDF802"],[50,"#E5BC00"],[55,"#FD9500"],[60,"#FD0000"],[65,"#D40000"],[70,"#BC0000"],[75,"#F800FD"]]; // NEXRAD L3 scale
function wxDbzCol(dbz){let c=WX_DBZ[0][1];for(const[v,col]of WX_DBZ)if(dbz>=v)c=col;return c;}
function metarCat(m){ if(!m)return "UNKNOWN";
 const ceil=m.clouds&&m.clouds.length?Math.min(...m.clouds.filter(x=>["BKN","OVC","VV"].includes(x.cover)).map(x=>x.base).concat([99999])):99999;
 const vis=m.vis==null?99:m.vis;
 if(ceil<500||vis<1)return "LIFR"; if(ceil<1000||vis<3)return "IFR";
 if(ceil<=3000||vis<=5)return "MVFR"; return "VFR"; }
function parseMetar(raw,id){ // raw METAR -> decoded fields (presentation decode)
 const m={id,raw,clouds:[],wx:[]}; if(!raw)return m;
 const t=raw.split(/\s+/); let i=t[0]==="METAR"||t[0]==="SPECI"?1:0;
 m.id=t[i++]||id; const tm=t[i++]; if(tm&&/^\d{6}Z$/.test(tm))m.time=tm;
 if(t[i]==="AUTO"||t[i]==="COR")i++;
 let w=/^(VRB|\d{3})(\d{2,3})(?:G(\d{2,3}))?KT$/.exec(t[i]||"");
 if(w){m.wdir=w[1]==="VRB"?null:+w[1];m.wspd=+w[2];m.wgust=w[3]?+w[3]:null;i++;}
 if(/^\d{3}V\d{3}$/.test(t[i]||""))i++;
 let v=/^(\d+(?:\/\d+)?)SM$/.exec(t[i]||"");
 if(v){m.vis=v[1].includes("/")?eval(v[1]):+v[1];i++;}
 else if(t[i]==="M1/4SM"){m.vis=0.25;i++;}
 for(;i<t.length;i++){const s=t[i];
  const cl=/^(FEW|SCT|BKN|OVC|VV)(\d{3})/.exec(s);
  if(cl){m.clouds.push({cover:cl[1],base:+cl[2]*100});continue;}
  if(s==="SKC"||s==="CLR"||s==="NSC"){m.clouds.push({cover:s,base:99999});continue;}
  const td=/^(M?\d{2})\/(M?\d{2})$/.exec(s);
  if(td){m.temp=+td[1].replace("M","-");m.dewp=+td[2].replace("M","-");continue;}
  const a=/^A(\d{4})$/.exec(s); if(a){m.altim=+a[1]/100;continue;}
  if(s==="RMK")break;
  if(/^[+-]?[A-Z]{2,}$/.test(s)&&s!=="NOSIG")m.wx.push(s); }
 m.cat=metarCat(m); return m; }
/* Sample fixture: a plausible frontal day so every product demonstrates.
   Ages are minutes-before-load so the age box behaves like the real thing. */
const _wxNow=Date.now();
const WX={
 source:"SAMPLE",fetchedAt:null,error:null,
 ages:{NEXRAD:7,"ECHO TOP":12,"CLD TOP":22,LTNG:4,"CELL MOV":9,"SIG/AIR":18,
       METAR:24,SFC:31,"FRZ LVL":26,WIND:15,COUNTY:11,CYCLONE:40},
 metars:{},tafs:{},windStns:[],windGrid:[],nexradCells:[],ltng:[],cells:[],
 sigair:[],county:[],frz:[],sfc:[],cyclone:null,radar:null,alerts:[],
 pireps:[],echoTops:[],cyclones:[],sfcFcst:{},live:{}, // live[PROD]={src,at,fetchedAt,note?}
};
function wxSample(){
 const raw={
  KCDW:"METAR KCDW 201853Z 27012G20KT 10SM SCT045 BKN090 08/M02 A2987 RMK AO2",
  KTEB:"METAR KTEB 201851Z 26010KT 10SM FEW050 SCT110 09/M01 A2988 RMK AO2",
  KMMU:"METAR KMMU 201853Z 28008KT 10SM SCT050 07/M03 A2987 RMK AO2",
  KEWR:"METAR KEWR 201851Z 25014G22KT 10SM SCT060 BKN120 10/00 A2986 RMK AO2",
  KJFK:"METAR KJFK 201851Z 24016KT 10SM FEW055 11/01 A2985 RMK AO2",
  KLGA:"METAR KLGA 201851Z 25013KT 10SM SCT055 10/00 A2986 RMK AO2",
  KHPN:"METAR KHPN 201853Z 27009KT 10SM SCT048 BKN100 07/M02 A2988 RMK AO2",
  KSWF:"METAR KSWF 201853Z 29010KT 10SM BKN045 OVC080 05/M03 A2990 RMK AO2",
  KFRG:"METAR KFRG 201853Z 24011KT 10SM FEW060 10/00 A2985 RMK AO2",
  KISP:"METAR KISP 201853Z 25012KT 9SM SCT050 BKN090 09/00 A2985 RMK AO2",
  KBDR:"METAR KBDR 201852Z 26010KT 10SM SCT055 08/-01 A2987 RMK AO2",
  KHVN:"METAR KHVN 201853Z 27008KT 10SM FEW050 08/-02 A2988 RMK AO2",
  KDXR:"METAR KDXR 201853Z 28007KT 10SM SCT060 06/M03 A2989 RMK AO2",
  KPOU:"METAR KPOU 201853Z 29009KT 10SM BKN050 06/M03 A2990 RMK AO2",
  KBLM:"METAR KBLM 201853Z 26013KT 10SM SCT060 10/01 A2985 RMK AO2",
  KTTN:"METAR KTTN 201853Z 27011KT 10SM FEW055 10/-01 A2986 RMK AO2",
  KABE:"METAR KABE 201851Z 28012G18KT 8SM -RA BKN035 OVC060 07/02 A2984 RMK AO2",
  KAVP:"METAR KAVP 201853Z 29010KT 6SM BR BKN025 OVC045 04/01 A2988 RMK AO2",
  KALB:"METAR KALB 201851Z 30012KT 10SM SCT050 BKN090 04/M04 A2992 RMK AO2",
  KPHL:"METAR KPHL 201854Z 26012KT 10SM SCT065 11/00 A2984 RMK AO2",
  KMGJ:"METAR KMGJ 201853Z 29008KT 10SM BKN055 05/M03 A2990 RMK AO2",
  KLDJ:"METAR KLDJ 201853Z 25010KT 10SM FEW060 10/00 A2986 RMK AO2",
  // a couple of worse ones so flag colours demonstrate
  KMSV:"METAR KMSV 201853Z 30008KT 2SM -SN BR OVC008 M01/M03 A2991 RMK AO2",
  KFWN:"METAR KFWN 201853Z 29006KT 4SM BR BKN018 03/01 A2990 RMK AO2",
 };
 for(const id in raw)WX.metars[id]=parseMetar(raw[id],id);
 WX.tafs={KCDW:"TAF KCDW 201730Z 2018/2124 27012G22KT P6SM SCT050 BKN100 FM210200 30008KT P6SM SKC",
  KTEB:"TAF KTEB 201730Z 2018/2124 26012KT P6SM SCT060 FM210300 31009KT P6SM FEW120",
  KEWR:"TAF KEWR 201730Z 2018/2124 25014G24KT P6SM SCT060 BKN120 FM210200 30010KT P6SM SCT100"};
 // Winds aloft sample stations (FB-style): levels ft -> [dir,kt,tempC]
 const LV=[0,3000,6000,9000,12000];
 const stn=(id,lat,lon,base)=>({id,lat,lon,levels:LV.map((ft,i)=>({ft,
   dir:(base[0]+i*8)%360,kt:base[1]+i*7,temp:base[2]-i*6}))});
 WX.windStns=[stn("JFK",40.64,-73.78,[260,14,9]),stn("ALB",42.75,-73.80,[290,12,3]),
  stn("BDL",41.94,-72.68,[275,11,5]),stn("ABE",40.65,-75.44,[280,13,7]),
  stn("AVP",41.34,-75.72,[295,12,3]),stn("ACY",39.46,-74.58,[255,13,10]),
  stn("SWF",41.50,-74.10,[285,11,4]),stn("BDR",41.16,-73.13,[265,11,7])];
 WX.windGrid=WX.windStns;
 // NEXRAD sample cells: lat/lon/dBZ blobs NW of KCDW (frontal band)
 WX.nexradCells=[];
 const blob=(la,lo,r,peak)=>{ // tiled 1.1NM grid, dBZ falloff + texture
  for(let dy=-r;dy<=r;dy+=1.1)for(let dx=-r;dx<=r;dx+=1.1){
   const d=Math.hypot(dx,dy*1.4); if(d>r)continue;
   const dbz=peak-d/r*26+(((dx*7+dy*13)%5+5)%5)-2;
   if(dbz<18)continue;
   WX.nexradCells.push({lat:la+dy/60,lon:lo+dx/54.6,dbz});}};
 blob(41.25,-74.75,16,48);blob(41.05,-74.55,11,42);blob(40.85,-75.05,13,38);
 blob(41.45,-74.35,9,35);blob(40.55,-74.85,8,30);
 WX.ltng=WX.nexradCells.filter((_,i)=>i%9===0).map(p=>({lat:p.lat+0.02,lon:p.lon-0.02}));
 WX.cells=[{lat:41.25,lon:-74.75,dir:65,kt:28},{lat:40.85,lon:-75.05,dir:60,kt:22}];
 WX.sigair=[
  {kind:"SIGMET",id:"CONVECTIVE SIGMET 12E",poly:[[41.45,-75.05],[41.45,-74.35],[40.95,-74.35],[40.95,-75.15]],
   text:"CONVECTIVE SIGMET 12E VALID UNTIL 2155Z NJ NY FROM 30WNW SAX-20NNE SAX-10SE SAX-20SW SAX-30WNW SAX AREA TS MOV FROM 24025KT. TOPS TO FL380. HAIL TO 1 IN...WIND GUSTS TO 50KT POSS."},
  {kind:"AIRMET",id:"AIRMET SIERRA UPDT 3",poly:[[42.1,-74.9],[42.1,-73.4],[41.2,-73.4],[41.2,-74.9]],
   text:"AIRMET SIERRA FOR IFR AND MTN OBSCN VALID UNTIL 2200Z. CEILINGS BELOW 010/VIS BELOW 3SM BR. CONDS CONTG BYD 2200Z THRU 0400Z."},
  {kind:"AIRMET",id:"AIRMET TANGO UPDT 2",poly:[[41.0,-75.3],[41.0,-73.9],[40.2,-73.9],[40.2,-75.3]],
   text:"AIRMET TANGO FOR TURB VALID UNTIL 2200Z. MOD TURB BLW 120. CONDS CONTG BYD 2200Z."}];
 WX.county=[{event:"Wind Advisory",poly:[[40.98,-74.55],[40.98,-74.05],[40.65,-74.05],[40.65,-74.55]],
   text:"WIND ADVISORY IN EFFECT UNTIL 10 PM EST. WEST WINDS 20 TO 30 MPH WITH GUSTS UP TO 45 MPH EXPECTED."}];
 WX.frz=[{ft:6000,pts:[[42.3,-75.2],[41.8,-74.6],[41.3,-74.1],[40.9,-73.7],[40.5,-73.4]]},
         {ft:9000,pts:[[42.3,-74.4],[41.8,-73.9],[41.3,-73.5],[40.9,-73.1]]},
         {ft:3000,pts:[[42.3,-75.9],[41.8,-75.3],[41.3,-74.9],[40.9,-74.5],[40.5,-74.2]]}];
 WX.sfc=[{kind:"COLD",pts:[[42.4,-74.2],[41.9,-74.45],[41.4,-74.6],[40.9,-74.85],[40.4,-75.1],[39.9,-75.3]]},
         {kind:"WARM",pts:[[40.4,-75.1],[40.25,-74.5],[40.15,-73.9],[40.1,-73.3]]}];
 WX.cyclone={lat:38.6,lon:-71.8,name:"LOW 998",track:[[38.6,-71.8],[39.4,-71.2],[40.3,-70.4],[41.2,-69.5]]};
 WX.cyclones=[WX.cyclone];
}
wxSample();
function wxMarkLive(prod,src,at,note){WX.live[prod]={src,at:at||Date.now(),
 fetchedAt:Date.now(),note:note||null};WX.source="LIVE";WX.fetchedAt=Date.now();}
function wxIsLive(prod){return !!WX.live[prod];}
function wxLiveProducts(){return Object.keys(WX.live);}
const WX_ALL_PRODS=["NEXRAD","ECHO TOP","CLD TOP","LTNG","CELL MOV","SIG/AIR",
 "METAR","TAF","PIREP","SFC","FRZ LVL","WIND","COUNTY","CYCLONE"];
function wxSourceLabel(){const live=wxLiveProducts();
 if(!live.length)return "SAMPLE DATA";
 const sample=WX_ALL_PRODS.filter(k=>!WX.live[k]);
 return "LIVE: "+live.join(" ")+(sample.length?"  SAMPLE: "+sample.join(" "):"");}
function wxSourceShort(){const live=wxLiveProducts();
 if(!live.length)return "SAMPLE DATA";
 const sample=WX_ALL_PRODS.filter(k=>!WX.live[k]);
 const abbr={"CLD TOP":"CLD","ECHO TOP":"ECHO","CELL MOV":"CELL",
  "FRZ LVL":"FRZ","SIG/AIR":"SIG"};
 return "LIVE "+live.length+"/"+WX_ALL_PRODS.length+
  (sample.length?"  SAMPLE: "+sample.map(k=>abbr[k]||k).join(" "):"  ALL LIVE");}
function wxAgeMin(prod){ // guide: age = now - assembled; yellow >half expiry, gone at expiry
 const lv=WX.live[prod];
 if(lv)return Math.max(0,(Date.now()-lv.at)/60000);
 if(prod==="NEXRAD"&&WX.radar)return Math.max(0,(Date.now()-WX.radar.time*1000)/60000);
 return (WX.ages[prod]??0)+(Date.now()-_wxNow)/60000; }
function wxExpired(prod){return wxAgeMin(prod)>=(WX_EXPIRY[prod]||60);}
function wxAgeLabel(prod){const a=Math.floor(wxAgeMin(prod));
 return prod+"-"+String(a).padStart(2,"0");}
/* Winds aloft at a point/altitude: inverse-distance over stations/grid,
   linear in altitude between levels. Returns {dir,kt,temp,src}. */
function windAloft(lat,lon,altFt){
 const pts=WX.windGrid.length?WX.windGrid:WX.windStns; if(!pts.length)return null;
 let sx=0,sy=0,sw=0,temp=0;
 for(const p of pts){const d=Math.max(4,distNm({lat,lon},p)),w=1/(d*d);
  const lv=p.levels; let a=lv[0],b=lv[lv.length-1];
  for(let i=0;i<lv.length-1;i++)if(altFt>=lv[i].ft&&altFt<=lv[i+1].ft){a=lv[i];b=lv[i+1];break;}
  if(altFt>lv[lv.length-1].ft){a=b=lv[lv.length-1];}
  const f=b.ft>a.ft?clamp((altFt-a.ft)/(b.ft-a.ft),0,1):0;
  const vx=(x,s)=>s*Math.sin((x+180)*Math.PI/180),vy=(x,s)=>s*Math.cos((x+180)*Math.PI/180);
  sx+=(vx(a.dir,a.kt)+(vx(b.dir,b.kt)-vx(a.dir,a.kt))*f)*w;
  sy+=(vy(a.dir,a.kt)+(vy(b.dir,b.kt)-vy(a.dir,a.kt))*f)*w;
  temp+=(a.temp+(b.temp-a.temp)*f)*w; sw+=w;}
 const kt=Math.hypot(sx/sw,sy/sw);
 const dir=wrap360(Math.atan2(sx/sw,sy/sw)*180/Math.PI+180);
 return{dir:Math.round(dir)||360,kt:Math.round(kt),temp:Math.round(temp/sw),
        src:WX.live.WIND?"OPEN-METEO":"SAMPLE"}; }
/* Per-leg wind: component along DTK, GS from TAS, ETE. Planned altitude =
   leg ALT constraint else ALT bug. */
function legWind(i){const a=wpt(S.fpl[i]),b=wpt(S.fpl[i+1]);if(!a||!b)return null;
 const alt=(S.mfd.legAlt&&S.mfd.legAlt[i+1]!=null)?S.mfd.legAlt[i+1]:S.altBug;
 const w=windAloft((a.lat+b.lat)/2,(a.lon+b.lon)/2,alt);if(!w)return null;
 const dtk=brgTo(a,b),dis=distNm(a,b);
 const head=w.kt*Math.cos((w.dir-dtk)*Math.PI/180); // + headwind
 const cross=w.kt*Math.sin((w.dir-dtk)*Math.PI/180);
 const gs=Math.max(30,S.tas-head);
 return{...w,alt,dtk:Math.round(dtk),dis,head:Math.round(head),cross:Math.round(cross),
        gs:Math.round(gs),ete:dis/gs}; }
/* ---- live fetch (browser only; harness injects fixtures instead) ----
   Each product fetches independently (allSettled): a failure leaves that
   product on its sample fallback and does not affect the others. */
async function wxGet(url,ms){ // fetch with timeout; throws on !ok
 const ctl=typeof AbortController!=="undefined"?new AbortController():null;
 const to=ctl?setTimeout(()=>ctl.abort(),ms||12000):null;
 try{const r=await fetch(url,ctl?{signal:ctl.signal}:undefined);
  if(!r.ok)throw new Error("HTTP "+r.status); return r;}
 finally{if(to)clearTimeout(to);} }
function wxCsv(text){ // minimal RFC4180 parser (quoted fields, commas)
 const rows=[];let row=[],f="",q=false;
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}
  else if(ch==='"')q=true;
  else if(ch===","){row.push(f);f="";}
  else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;
   row.push(f);f="";if(row.length>1||row[0])rows.push(row);row=[];}
  else f+=ch;}
 if(f||row.length){row.push(f);rows.push(row);}
 if(!rows.length)return[];
 const head=rows[0].map(h=>h.trim());
 return rows.slice(1).map(r=>{const o={};head.forEach((h,i)=>o[h]=r[i]);return o;}); }
const wxNear=(lat,lon,dLat,dLon)=>Math.abs(lat-S.lat)<(dLat||2.4)&&Math.abs(lon-S.lon)<(dLon||3.0);
async function wxFetchMetar(){ // IEM currents raw METAR (CORS *)
 const nets=["NJ_ASOS","NY_ASOS","CT_ASOS","PA_ASOS"],out={};let latest=0;
 for(const net of nets){
  const r=await wxGet(`https://mesonet.agron.iastate.edu/api/1/currents.json?network=${net}`);
  const d=await r.json();
  for(const row of d.data||[]){ if(!row.raw||row.lat==null)continue;
   if(!wxNear(row.lat,row.lon,2.2,2.8))continue;
   const id=row.raw.split(/\s+/)[0];
   out[id]=parseMetar("METAR "+row.raw,id);
   const t=Date.parse(row.utc_valid); if(t>latest)latest=t; } }
 if(!Object.keys(out).length)throw new Error("no METARs");
 WX.metars=out; wxMarkLive("METAR","IEM",latest||Date.now()); }
async function wxFetchTaf(){ // IEM taf_overview GeoJSON + nwstext (CORS *)
 const at=new Date().toISOString().replace(/\.\d+Z$/,"Z");
 const r=await wxGet(`https://mesonet.agron.iastate.edu/api/1/nws/taf_overview.geojson?at=${at}`,20000);
 const d=await r.json();
 const near=(d.features||[]).filter(f=>{const p=f.properties;
   return p&&p.lat!=null&&wxNear(p.lat,p.lon,1.9,2.4)&&p.text_href;})
  .sort((a,b)=>distNm({lat:S.lat,lon:S.lon},a.properties)-
                distNm({lat:S.lat,lon:S.lon},b.properties)).slice(0,14);
 const out={};let latest=0;
 await Promise.allSettled(near.map(async f=>{const p=f.properties;
  const rr=await wxGet("https://mesonet.agron.iastate.edu"+p.text_href);
  const text=await rr.text();
  const lines=text.split(/\n/).map(x=>x.trim()).filter(Boolean);
  const i=lines.findIndex(x=>/^TAF( AMD| COR)?$/.test(x)||x.startsWith("TAF "+p.station)||x===p.station);
  let taf=lines.slice(Math.max(0,i)).join(" ").replace(/=$/,"").trim();
  if(!taf.startsWith("TAF"))taf="TAF "+taf;
  if(taf.length>20){out[p.station]=taf;
   const t=Date.parse(p.utc_issued); if(t>latest)latest=t;} }));
 if(!Object.keys(out).length)throw new Error("no TAFs");
 WX.tafs=out; wxMarkLive("TAF","IEM",latest||Date.now()); }
/* SIG/AIR composite: IEM convective SIGMET + NWS aviation SIGMETs
   (non-convective; coords are [lat,lon] swapped vs GeoJSON) + IEM
   G-AIRMET KML (CONUS text AIRMETs discontinued Jan 2025; G-AIRMET is
   the successor). All CORS *, no key. AWC direct sends no ACAO. */
function wxParseGairmet(kml,nowMs){
 const marks=[...kml.matchAll(/<Placemark[\s\S]*?<\/Placemark>/g)].map(m=>m[0]);
 const field=(blk,name)=>{const m=new RegExp(
  `<SimpleData name="${name}">([^<]*)</SimpleData>`).exec(blk);return m?m[1]:null;};
 let items=marks.map(blk=>{const cm=/<coordinates>([^<]+)<\/coordinates>/.exec(blk);
  if(!cm)return null;
  const poly=cm[1].trim().split(/\s+/).map(pair=>{const[lo,la]=pair.split(",").map(Number);
   return[la,lo];}).filter(([la,lo])=>isFinite(la)&&isFinite(lo));
  return{kind:"AIRMET",hz:field(blk,"HZTYPE"),label:field(blk,"LABEL"),
   gml:field(blk,"GML_ID"),validAt:Date.parse(field(blk,"VALID_AT")),
   issued:Date.parse(field(blk,"ISSUTIME")),wx:field(blk,"WXCOND"),poly};})
  .filter(x=>x&&x.poly.length>2);
 if(!items.length)return[];
 const snaps=[...new Set(items.map(x=>x.validAt))].sort((a,b)=>a-b);
 const past=snaps.filter(t=>t<=nowMs);
 const snap=past.length?past[past.length-1]:snaps[0];
 items=items.filter(x=>x.validAt===snap);
 const byGml={};
 for(const x of items)if(!byGml[x.gml]||x.issued>byGml[x.gml].issued)byGml[x.gml]=x;
 return Object.values(byGml)
  .filter(x=>x.poly.some(([la,lo])=>wxNear(la,lo,3.2,4.0)))
  .map(x=>({kind:"AIRMET",id:"G-AIRMET "+(x.hz||"")+" "+(x.label||""),
   poly:x.poly,text:"G-AIRMET "+(x.hz||"")+" "+(x.wx||"")+
    " VALID "+new Date(x.validAt).toISOString()})); }
async function wxFetchSigmet(){
 const now=Date.now(),iso=d=>new Date(d).toISOString().replace(/\.\d+Z$/,"Z");
 const jobs=[
  (async()=>{const r=await wxGet(
    "https://mesonet.agron.iastate.edu/geojson/convective_sigmet.py");
   const d=await r.json();const out=[];
   for(const f of d.features||[]){const p=f.properties||{},g=f.geometry;
    if(!g||g.type!=="Polygon"||!g.coordinates||!g.coordinates[0])continue;
    const poly=g.coordinates[0].map(([lo,la])=>[la,lo]);
    if(!poly.some(([la,lo])=>wxNear(la,lo,3.2,4.0)))continue;
    out.push({kind:"SIGMET",id:"CONVECTIVE SIGMET "+(p.label||""),
     seq:(p.label||"").trim(),poly,
     text:(p.narrative||"").replace(/\s+/g," ").trim()});}
   return out;})(),
  (async()=>{const r=await wxGet(
    `https://api.weather.gov/aviation/sigmets?start=${iso(now-12*3600e3)}`,20000);
   const d=await r.json();const out=[];
   for(const f of d.features||[]){const p=f.properties||{},g=f.geometry;
    if(!g||g.type!=="Polygon"||!g.coordinates||!g.coordinates[0])continue;
    if(Date.parse(p.start)>now||Date.parse(p.end)<now)continue;
    const poly=g.coordinates[0].map(([la,lo])=>[la,lo]); // NWS swaps lat/lon
    if(!poly.some(([la,lo])=>wxNear(la,lo,3.2,4.0)))continue;
    const phen=(p.phenomenon||"").split("/").pop()||"SIGMET";
    out.push({kind:"SIGMET",id:"SIGMET "+(p.sequence||"")+" "+phen,
     seq:(p.sequence||"").trim(),poly,
     text:"SIGMET "+(p.sequence||"")+" "+phen+" "+(p.fir||"")+
      " VALID UNTIL "+p.end});}
   return out;})(),
  (async()=>{const r=await wxGet(
    "https://mesonet.agron.iastate.edu/cgi-bin/request/gis/awc_gairmets.py"+
    `?sts=${iso(now-3*3600e3)}&ets=${iso(now+3*3600e3)}&format=kml`,20000);
   return wxParseGairmet(await r.text(),now);})()];
 const res=await Promise.allSettled(jobs);
 const ok=res.filter(r=>r.status==="fulfilled");
 if(!ok.length)throw new Error("SIG/AIR all sources failed");
 let out=ok.flatMap(r=>r.value);
 // dedupe convective duplicates (IEM narrative wins over NWS)
 const seen=new Set();out=out.filter(x=>{if(!x.seq)return true;
  if(seen.has(x.seq))return false;seen.add(x.seq);return true;});
 WX.sigair=out;
 wxMarkLive("SIG/AIR","IEM+NWS+G-AIRMET",Date.now(),
  ok.length<3?"PARTIAL "+ok.length+"/3":null); }
/* SFC: WPC coded frontal positions via IEM nwstext mirror (CORS *).
   Current ASUS02 tenths of degrees; forecast CODSRP whole degrees,
   12/24 HR in latest issuance, 36/48 HR in previous. */
function wxParseSfc(text,tenths){
 const coord=tok=>{if(!/^\d+$/.test(tok))return null;
  if(tenths){if(tok.length!==7)return null;
   return[+tok.slice(0,3)/10,-(+tok.slice(3))/10];}
  if(tok.length<4||tok.length>5)return null;
  return[+tok.slice(0,2),-(+tok.slice(2))];};
 const out=[];let cur=null;
 for(const rawLine of text.split(/\n/)){
  const line=rawLine.trim();if(!line)continue;
  const m=/^(HIGHS|LOWS|COLD|WARM|STNRY|OCFNT|TROF)\b\s*(.*)$/.exec(line);
  if(m){cur=m[1];}
  else if(!cur||!/^[\d\s]+$/.test(line))continue;
  const toks=(m?m[2]:line).split(/\s+/).filter(Boolean);
  if(cur==="HIGHS"||cur==="LOWS"){
   for(let i=0;i+1<toks.length;i+=2){const p=coord(toks[i+1]);
    if(p)out.push({kind:cur==="HIGHS"?"H":"L",mb:+toks[i],pts:[p]});}}
  else{const pts=toks.map(coord).filter(Boolean);
   if(pts.length>1)out.push({kind:cur,pts});} }
 return out; }
async function wxFetchSfc(){
 const base="https://mesonet.agron.iastate.edu/cgi-bin/afos/retrieve.py?fmt=text";
 const jobs=[
  (async()=>{const r=await wxGet(base+"&pil=CODSUS&ttaaii=ASUS02&limit=1");
   return wxParseSfc(await r.text(),true);})(),
  (async()=>{const r=await wxGet(base+"&pil=CODSRP&limit=2");
   const text=await r.text();const fcst={};
   // sections labelled e.g. "12HR PROG VALID ..." across two issuances;
   // first occurrence of each prog hour wins (latest issuance first)
   const parts=text.split(/(?=\b(?:12|24|36|48)HR PROG\b)/);
   for(const part of parts){const m=/^(12|24|36|48)HR PROG/.exec(part.trim());
    if(!m)continue;const key=m[1]+" HR";
    if(!fcst[key])fcst[key]=wxParseSfc(part,false);}
   return fcst;})()];
 const res=await Promise.allSettled(jobs);
 if(res.every(r=>r.status!=="fulfilled"))throw new Error("SFC failed");
 if(res[0].status==="fulfilled")WX.sfc=res[0].value;
 if(res[1].status==="fulfilled")WX.sfcFcst=res[1].value;
 wxMarkLive("SFC","WPC VIA IEM",Date.now()); }
/* CYCLONE: NHC tropical summary MapServer forecast points (5) + track
   (6). Cone (7) is not a legacy product, omitted. Empty = blank. */
async function wxFetchCyclone(){
 const base="https://mapservices.weather.noaa.gov/tropical/rest/services/"+
  "tropical/NHC_tropical_weather_summary/MapServer/";
 const q="/query?where=1%3D1&outFields=*&f=geojson";
 const[pts,trk]=await Promise.all([
  wxGet(base+"5"+q).then(r=>r.json()),
  wxGet(base+"6"+q).then(r=>r.json())]);
 const storms={};
 for(const f of trk.features||[]){const p=f.properties||{},g=f.geometry;
  const name=p.stormname||p.STORMNAME||"CYCLONE";
  const line=g&&g.coordinates?(g.type==="MultiLineString"?g.coordinates[0]:g.coordinates):[];
  storms[name]={name,track:line.map(([lo,la])=>[la,lo]),
   lat:line.length?line[0][1]:null,lon:line.length?line[0][0]:null,
   maxwind:p.maxwind||p.MAXWIND,mslp:p.mslp||p.MSLP};}
 for(const f of pts.features||[]){const p=f.properties||{},g=f.geometry;
  const name=p.stormname||p.STORMNAME||"CYCLONE";
  if(!storms[name])storms[name]={name,track:[]};
  const s=storms[name];
  if((p.tau==null||+p.tau===0)&&g&&g.coordinates){
   s.lon=g.coordinates[0];s.lat=g.coordinates[1];
   s.maxwind=p.maxwind||p.MAXWIND;s.mslp=p.mslp||p.MSLP;
   s.type=p.stormtype||p.STORMTYPE;}}
 WX.cyclones=Object.values(storms).filter(s=>s.lat!=null);
 WX.cyclone=WX.cyclones[0]||null;
 wxMarkLive("CYCLONE","NHC",Date.now()); }
async function wxFetchPirep(){ // IEM pireps CSV, spatial filter (CORS *)
 const now=new Date(),sts=new Date(now-3*3600e3);
 const iso=d=>d.toISOString().replace(/\.\d+Z$/,"Z");
 const url="https://mesonet.agron.iastate.edu/cgi-bin/request/gis/pireps.py?fmt=csv"+
  `&sts=${iso(sts)}&ets=${iso(now)}&filter=1&lat=${S.lat.toFixed(3)}&lon=${S.lon.toFixed(3)}&degrees=2`;
 const r=await wxGet(url,20000);const rows=wxCsv(await r.text());
 const out=[];let latest=0;
 for(const row of rows){const lat=parseFloat(row.LAT),lon=parseFloat(row.LON);
  if(!isFinite(lat)||!isFinite(lon)||!wxNear(lat,lon))continue;
  const v=row.VALID||""; // YYYYMMDDHHMM UTC
  const t=Date.UTC(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8),+v.slice(8,10),+v.slice(10,12));
  out.push({lat,lon,at:t,urgent:row.URGENT==="T"||row.URGENT==="TRUE",
   aircraft:row.AIRCRAFT||"",fl:parseInt(row.FL)||null,
   icing:row.ICING&&row.ICING!=="None"?row.ICING:null,
   turb:row.TURBULENCE&&row.TURBULENCE!=="None"?row.TURBULENCE:null,
   report:(row.REPORT||"").trim()});
  if(t>latest)latest=t; }
 out.sort((a,b)=>b.at-a.at); WX.pireps=out.slice(0,60);
 wxMarkLive("PIREP","IEM",latest||Date.now()); }
async function wxFetchCells(){ // IEM NEXRAD storm attrs: CELL MOV + ECHO TOP
 const now=new Date(),sts=new Date(now-20*60e3);
 const iso=d=>d.toISOString().replace(/\.\d+Z$/,"Z");
 const url="https://mesonet.agron.iastate.edu/cgi-bin/request/gis/nexrad_storm_attrs.py"+
  `?radar=OKX,DIX,ENX,BGM&sts=${iso(sts)}&ets=${iso(now)}&fmt=csv`;
 const r=await wxGet(url,20000);const text=await r.text();
 let rows=[];
 if(!/ERROR: no results/.test(text))rows=wxCsv(text);
 // latest scan per radar+storm, region filter, dedupe across radars
 const byKey={};
 for(const row of rows){const lat=parseFloat(row.LAT),lon=parseFloat(row.LON);
  if(!isFinite(lat)||!wxNear(lat,lon,2.6,3.2))continue;
  const k=row.NEXRAD+":"+row.STORM_ID;
  if(!byKey[k]||row.VALID>byKey[k].VALID)byKey[k]={...row,lat,lon}; }
 let cells=Object.values(byKey).map(row=>({lat:row.lat,lon:row.lon,
   dir:((parseFloat(row.DRCT)||0)+180)%360,kt:parseFloat(row.SKNT)||0,
   topFt:(parseFloat(row.TOP)||0)*1000,dbz:parseFloat(row.MAX_DBZ)||0,
   valid:row.VALID}));
 cells.sort((a,b)=>b.dbz-a.dbz);
 const kept=[];
 for(const c of cells)if(!kept.some(k=>distNm(k,c)<5))kept.push(c);
 WX.cells=kept.filter(c=>c.kt>0).map(({lat,lon,dir,kt})=>({lat,lon,dir,kt}));
 WX.echoTops=kept.filter(c=>c.topFt>0)
  .map(({lat,lon,topFt,dbz})=>({lat,lon,topFt,dbz}));
 let latest=0;
 for(const c of kept){const v=c.valid||"";
  const t=Date.UTC(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8),+v.slice(8,10),+v.slice(10,12));
  if(t>latest)latest=t;}
 wxMarkLive("CELL MOV","IEM STORM ATTRS",latest||Date.now());
 wxMarkLive("ECHO TOP","IEM STORM ATTRS",latest||Date.now()); }
function wxFrzContours(grid){ // marching-squares segments -> polylines per level
 // grid: [{lat,lon,ft}] on a regular lat/lon lattice (row-major)
 const lats=[...new Set(grid.map(p=>p.lat))].sort((a,b)=>a-b);
 const lons=[...new Set(grid.map(p=>p.lon))].sort((a,b)=>a-b);
 const at=(la,lo)=>{const p=grid.find(q=>q.lat===la&&q.lon===lo);return p?p.ft:null;};
 const out=[];
 for(const level of[0,3000,6000,9000,12000]){
  const segs=[];
  for(let i=0;i<lats.length-1;i++)for(let j=0;j<lons.length-1;j++){
   const c=[[lats[i],lons[j]],[lats[i],lons[j+1]],[lats[i+1],lons[j+1]],[lats[i+1],lons[j]]];
   const v=c.map(([la,lo])=>at(la,lo)); if(v.some(x=>x==null))continue;
   const cross=[];
   for(let e=0;e<4;e++){const a=c[e],b=c[(e+1)%4],va=v[e],vb=v[(e+1)%4];
    if((va<level)!==(vb<level)){const f=(level-va)/(vb-va);
     cross.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}
   if(cross.length>=2)segs.push([cross[0],cross[1]]);
   if(cross.length===4)segs.push([cross[2],cross[3]]); }
  // stitch segments sharing endpoints into polylines (approx, coarse grid)
  const lines=[];
  for(const seg of segs){let placed=false;
   for(const line of lines){
    const near=(a,b)=>Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;
    if(near(line[line.length-1],seg[0])){line.push(seg[1]);placed=true;break;}
    if(near(line[line.length-1],seg[1])){line.push(seg[0]);placed=true;break;}
    if(near(line[0],seg[1])){line.unshift(seg[0]);placed=true;break;}
    if(near(line[0],seg[0])){line.unshift(seg[1]);placed=true;break;} }
   if(!placed)lines.push([...seg]); }
  for(const pts of lines)if(pts.length>1)out.push({ft:level,pts}); }
 return out; }
async function wxFetchWindFrz(){ // Open-Meteo winds aloft + freezing level (CORS *)
 const pts=[]; for(const dla of[-0.9,-0.3,0.3,0.9])for(const dlo of[-1.2,-0.4,0.4,1.2])
   pts.push([+(S.lat+dla).toFixed(3),+(S.lon+dlo).toFixed(3)]);
 const lv=[[1000,360],[925,2500],[850,5000],[700,10000],[600,14000],[500,18000]];
 const vars=lv.flatMap(([h])=>[`wind_speed_${h}hPa`,`wind_direction_${h}hPa`,`temperature_${h}hPa`])
   .concat(["freezing_level_height"]).join(",");
 const url="https://api.open-meteo.com/v1/forecast?latitude="+pts.map(p=>p[0]).join(",")+
  "&longitude="+pts.map(p=>p[1]).join(",")+"&hourly="+vars+
  "&wind_speed_unit=kn&forecast_days=1&timeformat=unixtime";
 const r=await wxGet(url);const arr=await r.json();const now=Date.now()/1000;
 const grid=arr.map((g,i)=>{const t=g.hourly.time;let hi=t.findIndex(x=>x>now);hi=Math.max(0,hi-1);
   return{lat:pts[i][0],lon:pts[i][1],hi,time:t[hi],
    frzFt:(g.hourly.freezing_level_height[hi]||0)*3.28084,
    levels:lv.map(([h,ft])=>({ft,
     dir:g.hourly[`wind_direction_${h}hPa`][hi],kt:g.hourly[`wind_speed_${h}hPa`][hi],
     temp:g.hourly[`temperature_${h}hPa`][hi]}))};});
 WX.windGrid=grid; WX.windStns=grid;
 const at=(grid[0].time||now)*1000;
 wxMarkLive("WIND","OPEN-METEO",at);
 const contours=wxFrzContours(grid.map(p=>({lat:p.lat,lon:p.lon,ft:p.frzFt})));
 WX.frz=contours; wxMarkLive("FRZ LVL","OPEN-METEO",at); }
async function wxFetchRadar(){ // RainViewer frame (CORS *); tiles drawn by mfd.js
 const r=await wxGet("https://api.rainviewer.com/public/weather-maps.json");
 const d=await r.json();const past=d.radar&&d.radar.past;
 if(!past||!past.length)throw new Error("no radar frame");
 const f=past[past.length-1];
 WX.radar={host:d.host,path:f.path,time:f.time};
 wxMarkLive("NEXRAD","RAINVIEWER",f.time*1000); }
async function wxFetchCounty(){ // api.weather.gov alerts at ownship (CORS *)
 const r=await wxGet(`https://api.weather.gov/alerts/active?point=${S.lat.toFixed(3)},${S.lon.toFixed(3)}`);
 const d=await r.json();
 WX.county=(d.features||[]).filter(f=>f.geometry&&f.geometry.type==="Polygon")
  .map(f=>({event:f.properties.event,
    poly:f.geometry.coordinates[0].map(([lo,la])=>[la,lo]),
    text:(f.properties.headline||f.properties.event||"").toUpperCase()}));
 wxMarkLive("COUNTY","NWS",Date.now()); }
async function wxFetchLive(){
 if(typeof fetch==="undefined")return false;
 const jobs=[["METAR",wxFetchMetar],["TAF",wxFetchTaf],["SIG/AIR",wxFetchSigmet],
  ["PIREP",wxFetchPirep],["CELL MOV",wxFetchCells],["WIND",wxFetchWindFrz],
  ["NEXRAD",wxFetchRadar],["COUNTY",wxFetchCounty],["SFC",wxFetchSfc],
  ["CYCLONE",wxFetchCyclone]];
 const res=await Promise.allSettled(jobs.map(([,fn])=>fn()));
 let ok=0;
 res.forEach((r,i)=>{if(r.status==="fulfilled")ok++;
  else WX.error=jobs[i][0]+" "+(r.reason&&r.reason.message||r.reason);});
 return ok>0;
}

/*@overlay-ltng*/
// Live WX starts only when the sim is explicitly started (click-to-start):
// a demo panel sitting in chat must not fetch on load. Idempotent.
let wxLiveStarted=false;
function wxStartLive(){ if(wxLiveStarted)return; wxLiveStarted=true;
 if(typeof window==="undefined"||typeof location==="undefined"||
    typeof fetch==="undefined"||typeof navigator==="undefined"||
    navigator.onLine===false)return; // browser only; harness has no location
 setTimeout(()=>{wxFetchLive().catch(()=>{});if(typeof wxOverlayLtngStart==="function")wxOverlayLtngStart();},600);
 setInterval(()=>{if(typeof document!=="undefined"&&document.hidden)return;
  wxFetchLive().catch(()=>{}); if(typeof wxOverlayLtngTick==="function")wxOverlayLtngTick();
  },10*60*1000); // 10-min cache/refresh
  }
