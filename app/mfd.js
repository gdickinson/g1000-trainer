"use strict";
// Supplementary MAP-ONLY nav dataset (synthetic): real public-knowledge
// identifiers with APPROXIMATE coords/freq/runways for the NYC/NJ/Hudson/
// Long Island region, hand-compiled for training. NOT a Garmin database,
// NOT for navigation. Lives here (not navdata.js) because index.html's
// script list is owned by another agent. state.js WPTS stays the source
// for NRST/WPT/DTO/FPL (nearest()/wpt() unchanged), so supplementary
// points appear on NAV MAP / FPL / PROC map previews only and are NOT
// selectable via NRST/DTO until state.js adopts them — documented gap.
const _apt=(id,name,lat,lon,freq,towered,elev,rwy)=>({id,name,lat,lon,kind:"APT",freq:String(freq),towered,elev,rwy,extra:1});
const _vor=(id,name,lat,lon,freq)=>({id,name,lat,lon,kind:"VOR",freq,extra:1});
const _ndb=(id,name,lat,lon,freq)=>({id,name,lat,lon,kind:"NDB",freq,extra:1});
const _fix=(id,lat,lon)=>({id,name:id+" intersection (approx)",lat,lon,kind:"FIX",freq:null,extra:1});
const MAP_EXTRA=[
 // NJ / Hudson Valley / Catskills airports
 _apt("KSMQ","Somerset",40.626,-74.670,"123.0",false,106,"12/30 2739FT"),
 _apt("N51","Solberg-Hunterdon",40.578,-74.737,"122.8",false,194,"04/22 3735FT"),
 _apt("47N","Central Jersey Regional",40.527,-74.600,"122.7",false,85,"07/25 3495FT"),
 _apt("K39N","Princeton",40.399,-74.659,"122.8",false,128,"10/28 3500FT"),
 _apt("N40","Sky Manor",40.506,-74.868,"122.8",false,560,"07/25 2904FT"),
 _apt("KFWN","Sussex",41.200,-74.623,"122.8",false,421,"03/21 3506FT"),
 _apt("12N","Aeroflex-Andover",41.011,-74.736,"122.8",false,583,"03/21 1981FT"),
 _apt("KMGJ","Orange County",41.510,-74.265,"122.8",false,368,"03/21 4700FT"),
 _apt("KMSV","Sullivan County Intl",41.701,-74.795,"122.8",false,1404,"15/33 6298FT"),
 _apt("KPOU","Hudson Valley Regional",41.626,-73.884,"124.85",true,165,"06/24 5001FT"),
 _apt("KBLM","Monmouth Executive",40.190,-74.125,"118.375",true,153,"14/32 7371FT"),
 _apt("KMJX","Ocean County",39.927,-74.292,"122.8",false,86,"06/24 5950FT"),
 _apt("KVAY","South Jersey Regional",39.943,-74.845,"122.8",false,53,"08/26 3911FT"),
 _apt("KACY","Atlantic City Intl",39.458,-74.577,"120.3",true,75,"13/31 10000FT"),
 _apt("KTTN","Trenton-Mercer",40.276,-74.813,"120.7",true,213,"06/24 6006FT"),
 // PA east
 _apt("KABE","Lehigh Valley Intl",40.652,-75.440,"120.5",true,393,"06/24 7599FT"),
 _apt("KXLL","Allentown Queen City",40.571,-75.490,"122.8",false,342,"07/25 3951FT"),
 _apt("KUKT","Quakertown",40.435,-75.382,"122.8",false,526,"11/29 3201FT"),
 _apt("KLOM","Wings Field",40.138,-75.265,"123.05",false,302,"06/24 3700FT"),
 _apt("KPNE","Northeast Philadelphia",40.082,-75.011,"125.35",true,120,"06/24 7000FT"),
 _apt("KPHL","Philadelphia Intl",39.874,-75.242,"118.5",true,36,"09L/27R 12000FT"),
 _apt("KRDG","Reading Regional",40.378,-75.965,"119.9",true,344,"13/31 6350FT"),
 _apt("KN53","Stroudsburg-Pocono",41.035,-75.378,"122.8",false,480,"08/26 3087FT"),
 _apt("KMPO","Pocono Mountains Regional",41.137,-75.379,"122.8",false,1915,"13/31 5001FT"),
 _apt("KHZL","Hazleton Regional",40.990,-75.989,"122.8",false,1603,"10/28 4901FT"),
 _apt("KAVP","Wilkes-Barre/Scranton Intl",41.338,-75.723,"120.1",true,962,"04/22 7502FT"),
 // Long Island / CT coast
 _apt("KISP","Long Island MacArthur",40.795,-73.100,"119.3",true,99,"06/24 7006FT"),
 _apt("KHWV","Brookhaven",40.822,-72.864,"122.8",false,84,"06/24 4200FT"),
 _apt("KFOK","Francis S Gabreski",40.844,-72.632,"118.65",true,67,"06/24 9000FT"),
 _apt("KHTO","East Hampton",40.960,-71.920,"122.8",false,55,"10/28 4242FT"),
 _apt("KMTP","Montauk",41.076,-71.920,"122.8",false,7,"06/24 3246FT"),
 _apt("KBID","Block Island State",41.168,-71.578,"122.8",false,108,"10/28 2502FT"),
 _apt("KBDR","Sikorsky Memorial",41.163,-73.126,"120.9",true,9,"06/24 4677FT"),
 _apt("KHVN","Tweed-New Haven",41.264,-72.887,"124.8",true,12,"02/20 5600FT"),
 _apt("KMMK","Meriden Markham",41.509,-72.829,"122.8",false,104,"18/36 3100FT"),
 _apt("KSNC","Chester",41.384,-72.507,"122.8",false,416,"17/35 2726FT"),
 _apt("KGON","Groton-New London",41.330,-72.045,"125.6",true,9,"05/23 5000FT"),
 _apt("KWST","Westerly State",41.349,-71.803,"123.0",false,81,"07/25 4010FT"),
 _apt("KHFD","Hartford-Brainard",41.737,-72.650,"119.6",true,18,"02/20 4417FT"),
 _apt("KBDL","Bradley Intl",41.939,-72.683,"120.3",true,173,"06/24 9510FT"),
 _apt("KDXR","Danbury Municipal",41.371,-73.482,"119.4",true,458,"08/26 4422FT"),
 _apt("KOXC","Waterbury-Oxford",41.478,-73.135,"118.0",true,726,"18/36 5800FT"),
 // Hudson / Berkshires / Capital district
 _apt("KALB","Albany Intl",42.748,-73.802,"119.5",true,285,"01/19 8500FT"),
 _apt("KSCH","Schenectady County",42.852,-73.928,"121.3",true,378,"04/22 7004FT"),
 _apt("KPSF","Pittsfield Municipal",42.427,-73.293,"122.8",false,1194,"08/26 5690FT"),
 _apt("KGBR","Great Barrington",42.184,-73.403,"122.8",false,739,"11/29 2575FT"),
 // VOR/VORTAC (approx positions; freqs public knowledge)
 _vor("ETX","East Texas VOR/DME",40.612,-75.681,110.2),
 _vor("FJC","Allentown VORTAC",40.731,-75.387,117.5),
 _vor("HUO","Huguenot VOR/DME",41.383,-74.677,116.1), // state.js also has a synthetic HUO FIX; both draw (dedupe is id+kind)
 _vor("PWL","Pawling VOR/DME",41.566,-73.653,114.3),
 _vor("JFK","Kennedy VOR/DME",40.633,-73.783,115.9),
 _vor("LGA","LaGuardia VOR/DME",40.783,-73.867,113.1),
 _vor("DPK","Deer Park VOR/DME",40.822,-73.303,117.7),
 _vor("CCC","Calverton VOR/DME",40.917,-72.803,117.2),
 _vor("ARD","Yardley VOR/DME",40.220,-74.867,108.2),
 _vor("RBV","Robbinsville VORTAC",40.203,-74.497,113.8),
 _vor("CYN","Coyle VORTAC",39.838,-74.303,113.4),
 _vor("PTW","Pottstown VORTAC",40.308,-75.573,116.5),
 _vor("GXU","McGuire VORTAC",40.033,-74.600,110.6),
 _vor("STW","Stillwater VOR/DME",41.037,-74.872,109.6),
 _vor("BDR","Bridgeport VOR/DME",41.158,-73.142,108.8),
 _vor("MAD","Madison VOR/DME",41.325,-72.482,110.4),
 _vor("HFD","Hartford VOR/DME",41.712,-72.658,114.9),
 _vor("ORW","Norwich VOR/DME",41.550,-72.038,110.0),
 _vor("ALB","Albany VORTAC",42.743,-73.807,115.3),
 _vor("PNE","North Philadelphia VOR",40.100,-75.028,112.0),
 // NDBs (approx; many decommissioned in reality — synthetic set)
 _ndb("LQX","Carbon NDB",40.838,-75.595,339),
 _ndb("FJC","Allentown NDB (synthetic)",40.640,-75.450,391),
 // Fixes (approx public-knowledge positions, synthetic dataset)
 _fix("ELIOT",41.10,-73.90),_fix("HAARP",40.95,-73.75),_fix("JUTES",40.85,-74.45),
 _fix("LENDY",40.68,-74.55),_fix("ROBER",40.55,-74.35),_fix("WAVEY",40.48,-73.85),
 _fix("CAMRN",40.35,-73.85),_fix("KORRY",40.30,-74.05),_fix("BIGGY",40.45,-74.65),
 _fix("DIXIE",40.90,-74.75),_fix("PENNS",40.15,-74.75),_fix("TRESA",41.35,-74.05),
 _fix("JERES",41.45,-73.65),_fix("BAYYS",40.75,-73.55),_fix("BETTE",41.20,-73.55)];
if(typeof FAA_WPTS!=="undefined"&&FAA_WPTS.length>50)MAP_EXTRA.length=0; // FAA data replaces synthetic extras
// Map-only supplementary points (id also in WPTS under another kind,
 // e.g. HUO VOR/FIX). The live map list is WPTS + these, computed per
 // draw so host/FPL coordinate waypoints added after load (package
 // addWaypoints/setFlightPlan) get a symbol and label on the map.
const MAP_ONLY=(()=>{const seen=new Set(WPTS.map(w=>w.id+"|"+w.kind));
 return MAP_EXTRA.filter(w=>!seen.has(w.id+"|"+w.kind));})();
function mapWpts(){return MAP_ONLY.length?[...WPTS,...MAP_ONLY]:WPTS;}
// Basemap/airspace label boxes from the current frame, consumed by
// drawMapSymbols so waypoint labels never stack on city/shelf labels.
let mapLabelObstacles=[];
// Adopt supplementary points into the shared DB (unique ids only, so the
// HUO VOR/FIX pair stays map-only) — NRST/WPT/DTO/FPL/PFD-inset then see
// the same dataset as the NAV MAP.
for(const p of MAP_EXTRA)if(!WPTS.some(w=>w.id===p.id))WPTS.push(p);
// MFD pages live — Phase 2 (consolidated from mfd.js.new). Canvas x151 873x686 at y56; EIS strip x0-151.
// MFD softkeys per page [E softkeys.json positions + guide]. ENGINE pos1,
// MAP pos3, CHKLIST pos12 on main pages; EIS subpages replace strip keys.
// MFD softkey states (S.mfdSoft): 0 page top level, 1 MAP layer submenu,
// 2 EIS level (ENGINE/LEAN/SYSTEM via S.mfd.eis), 3 EIS GAL REM submenu,
// 4 FPL VIEW, 5 XM CHNL, 6 XM CATGRY, 7 XM VOL, 8 XM PRESETS, 10 XM DIR CH
// digit entry, 11 STRMSCP MODE, 12 STRMSCP VIEW, 13 WX MORE WX, 14 WX SFC
// forecast, 15 WX WIND altitudes, 20 chart selection, 21 chart options.
// Positions 1-12 [E softkeys.json trees 2-25 fragments merged over
// ENGINE1/MAP3/CHKLIST12 base; fragment wins on conflict, e.g. XM RADIO3
// and WX NEXRAD3 replace MAP3] + Pilot Guide MFD softkeys (Fig 1-6/6-3/8-20).
function mfdSoftInit(){ const m=S.mfd; // lazy state (state.js untouched)
 m.xm.mode??="RADIO"; m.xmMute??=false; m.xmPresets??={}; m.xmPresetPage??=0;
 m.xmPresetSel??=null; m.xmDir??="";
 m.wxProd??={}; for(const k of["wxSfc","wxWind","wxIcng","wxTurb"])m[k]??="OFF"; m.wxLast??={...WX_FIRST}; m.wxRng??={}; m.wxAltPage??=0; m.wxLegend??=false; m.wxLegAt??=0;
 m.strmView??="360"; m.strmCleared??=false; m.airwy??=0;
 m.chartFit??=false; m.chartFull??=false; m.chartScheme??="Day"; m.chartPct??=14.4; m.chartZoom??=1;
 m.chartPanX??=0; m.chartPanY??=0; m.wxInfo??=null;
 if(!m.wxInit){m.wxInit=true;m.wxProd.NEXRAD=true;m.wxProd.METAR=true;} // guide Fig 6-2 default demo state
 m.trafficTis??=true; m.trafficMute??=false; m.chkEmerg??=false;
 m.nrstField??="APT"; m.nrstApr??=0;
 m.tripMode??="AUTO"; m.tripSel??="FPL"; m.tripManual??=null; m.tripCursor??=0;
 m.utilCursor??=0; m.gpsRx??=1; m.gpsView??="RAIM"; m.raimState??="COMPUTE RAIM?"; m.raim??={}; m.raimCur??=0; m.sbasCur??=0;
 m.sysWindow??="LRU"; m.sysDb??="MFD1 DB"; m.sysCursor??=0; m.annTestAt??=-9;
 m.chartOptAt??=0; return m; }
function mfdSoftLabels(){ const p=S.mfd.page,m=mfdSoftInit();
 const L=o=>{if(o[12]==="CHKLIST"&&!o[11]&&WPT_KIND[p]&&wptSt().back)o[11]="GO BACK"; // [guide Fig 5-11]
  const a=Array(12).fill("");for(const k in o)a[k-1]=o[k];return a;};
 if(/^FPL/.test(p)&&S.awy&&S.awy.unit==="MFD")return L({}); // all blank [guide Fig 5-64]
 if(m.eis&&acft().eisFull&&(m.eis==="ENGINE"||m.eis==="LEAN"))
  // DA40 EIS-ENGINE page [Cockpit Reference p.6]: ENGINE returns to
  // default operation, LEAN centre, fuel totalizer keys at right.
  return L({1:"ENGINE",6:"LEAN",10:"DEC FUEL",11:"INC FUEL",12:"RST FUEL"});
 if(m.eis){ // EIS level replaces page keys; CHKLIST12 retained
  if(S.mfdSoft===3){const{tabs,full}=acft().fuel;
   if(tabs===undefined) // DA40 guide: DEC/INC FUEL +-1, RST FUEL to capacity
    return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",4:"DEC FUEL",5:"INC FUEL",7:"RST FUEL",11:"BACK",12:"CHKLIST"});
   return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",4:"-10 GAL",5:"-1 GAL",6:"+1 GAL",
    7:"+10 GAL",8:tabs+" GAL",9:full+" GAL",11:"BACK",12:"CHKLIST"});}
  if(m.eis==="LEAN")return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",5:"CYL SLCT",6:"ASSIST",11:"BACK",12:"CHKLIST"});
  if(m.eis==="SYSTEM")return acft().fuel.tabs===undefined?L({1:"ENGINE",2:"LEAN",3:"SYSTEM",4:"DEC FUEL",5:"INC FUEL",7:"RST FUEL",11:"BACK",12:"CHKLIST"}):L({1:"ENGINE",2:"LEAN",3:"SYSTEM",7:"RST FUEL",8:"GAL REM",11:"BACK",12:"CHKLIST"});
  return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",11:"BACK",12:"CHKLIST"}); }
 if(chartBoxed())return L({}); // the chart's box or its setup selected [guide p. 532, 533, 541]
 if(m.chart){ // FliteCharts levels [guide Fig 8-50]; HEADER to MINIMUMS are ChartView's, subdued here [guide Fig 8-62].
  // CHRT OPT reverts after 45 s [p.529].
  if(S.mfdSoft===21&&S.time-m.chartOptAt>45)S.mfdSoft=20;
  if(S.mfdSoft===21)return L({3:"ALL",4:"HEADER",5:"PLAN",6:"PROFILE",7:"MINIMUMS",8:"FIT WDTH",9:"FULL SCN",11:"BACK",12:"CHKLIST"});
  return L({1:"ENGINE",3:"CHRT OPT",4:"CHRT",5:"INFO-1",6:"DP",7:"STAR",8:"APR",
   9:"WX",10:"NOTAM",11:"GO BACK",12:"CHKLIST"}); }
 if(S.mfdSoft===1) // MAP layer submenu [tree2], any page with a MAP key
  return L({1:"TRAFFIC",2:"PROFILE",3:"TOPO",4:"TERRAIN",
   5:["AIRWAYS","AIRWY ON","AIRWY LO","AIRWY HI"][m.airwy],
   6:"STRMSCP",7:"NEXRAD",8:"XM LTNG",9:"METAR",10:"LEGEND",11:"BACK",12:"CHKLIST"});
 if(p==="FPL"&&S.mfdSoft===4) // VIEW [tree14]
  return L({5:"WIDE",6:"NARROW",8:"LEG-LEG",9:"CUM",11:"BACK",12:"CHKLIST"});
 if(p==="XM"&&S.mfdSoft>=5&&S.mfdSoft<=10&&S.time-(m.xmSoftAt??S.time)>45)S.mfdSoft=0; // [guide p. 570-572]
 if(p==="XM"&&S.mfdSoft===5)return L({5:"CH -",6:"CH +",7:"DIR CH",11:"BACK",12:"CHKLIST"});
 if(p==="XM"&&S.mfdSoft===10) // DIR CH digit entry [guide]; BACK->CHNL [tree8]
  return L({1:"1",2:"2",3:"3",4:"4",5:"5",6:"6",7:"7",8:"8",9:"9",10:"0",11:"BACK",12:"CHKLIST"});
 if(p==="XM"&&S.mfdSoft===6)return L({6:"CAT -",7:"CAT +",11:"BACK",12:"CHKLIST"});
 if(p==="XM"&&S.mfdSoft===7)return L({7:"MUTE",8:"VOL -",9:"VOL +",11:"BACK",12:"CHKLIST"});
 if(p==="XM"&&S.mfdSoft===8){const b=m.xmPresetPage*5; // PRESETS [tree8]
  return L({2:"SET",4:"PS"+(b+1),5:"PS"+(b+2),6:"PS"+(b+3),7:"PS"+(b+4),8:"PS"+(b+5),
   9:"MORE",11:"BACK",12:"CHKLIST"});}
 if(p==="STRMSCP"&&S.mfdSoft===11)return L({5:"CELL",6:"STRIKE",11:"BACK",12:"CHKLIST"});
 if(p==="STRMSCP"&&S.mfdSoft===12)return L({5:"360",6:"ARC",11:"BACK",12:"CHKLIST"}); // pos inferred, cf MODE
 if(p==="WX"&&S.mfdSoft===13) // MORE WX: the keys say what is selected [guide Fig 6-3]
  return L({1:"ENGINE",2:"CYCLONE",3:"SFC "+m.wxSfc,4:"FRZ LVL",5:"WIND "+m.wxWind,6:"ICNG "+m.wxIcng,7:"TURB "+m.wxTurb,8:"AIREPS",9:"PIREPS",10:"COUNTY",11:"BACK",12:"CHKLIST"});
 if(p==="WX"&&S.mfdSoft===14) // SFC forecast [tree19]
  return L({3:"OFF",4:"CURRENT",5:"12 HR",6:"24 HR",7:"36 HR",8:"48 HR",
   10:"LEGEND",11:"BACK",12:"CHKLIST"});
 if(p==="WX"&&WX_ALT_KEYS[S.mfdSoft]){ // altitudes, six at a time [guide Fig 6-3]
  const o={1:"PREV",2:"OFF",9:"NEXT",10:"LEGEND",11:"BACK",12:"CHKLIST"},A=WX_ALTS[WX_ALT_KEYS[S.mfdSoft]];
  A.slice(6*m.wxAltPage,6*m.wxAltPage+6).forEach((a,i)=>o[3+i]=a); return L(o); }
 // Page top levels: base ENGINE1/MAP3/CHKLIST12 + page fragment
 if(p==="NAVMAP")return L({1:"ENGINE",3:"MAP",10:declutterLabel(),11:"SHW CHRT",12:"CHKLIST"});
 if(p==="TRAFFIC"&&S.mfdSoft===16)return L({1:"ENGINE",3:"MAP",5:"BELOW",6:"NORMAL",7:"ABOVE",8:"UNREST",11:"BACK",12:"CHKLIST"});
 if(p==="TRAFFIC")return L({1:"ENGINE",3:"MAP",6:"STANDBY",7:"OPERATE",8:"TEST",9:"FLT ID",10:"ALT MODE",12:"CHKLIST"}); // [guide Fig 6-165]
 if(p==="STRMSCP")return L({1:"ENGINE",3:"MAP",5:"MODE",6:"VIEW",8:"CLEAR",12:"CHKLIST"});
 if(p==="WX")return L({1:"ENGINE",3:"NEXRAD",4:"ECHO TOP",5:"CLD TOP",6:"XM LTNG",
  7:"CELL MOV",8:"SIG/AIR",9:"METAR",10:"LEGEND",11:"MORE WX",12:"CHKLIST"}); // guide Fig 6-3
 if(p==="FPL"&&S.wpe&&S.wpe.unit==="MFD"&&S.wpe.use==="FPL")return L({1:"ENGINE",3:"MAP",5:"LD AIRWY",12:"CHKLIST"}); // with the Waypoint Information window [guide p. 259]; which key [U]
 if(p==="FPL")return L({1:"ENGINE",3:"MAP",4:"LD WPT",5:"VIEW",6:"VNV PROF",
  7:S.vnv.active?"CNCL VNV":"ENBL VNV", // same slot, by state [guide Fig 5-85]
  8:"VNV \u2192",9:"ATK OFST",10:"ACT LEG",11:"SHW CHRT",12:"CHKLIST"}); // oracle FPL
 if(p==="FPLCAT"&&S.mfd.catEdit)return S.wpe?L({1:"ENGINE",3:"MAP",5:"LD AIRWY",12:"CHKLIST"}):L({1:"ENGINE",3:"MAP",6:"LD DP",7:"LD STAR",8:"LD APR",10:"ACTIVE",12:"CHKLIST"}); // [guide Fig 5-61]
 if(p==="FPLCAT")return L({1:"ENGINE",3:"MAP",4:"NEW",5:"ACTIVE",6:"INVERT",7:"EDIT",
  8:"COPY",9:"DELETE",10:"IMPORT",11:"EXPORT",12:"CHKLIST"}); // [guide Fig 5-58, 5-77]
 if(p==="WPTAPT")return L({1:"ENGINE",3:"MAP",4:"CHRT",5:wptSt().info,6:"DP",7:"STAR",8:"APR",
  9:"WX",10:"NOTAM",12:"CHKLIST"}); // [guide Fig 5-33, 5-34]
 if(nrstMine(p))return L({1:"ENGINE",3:"MAP",...NRST_SOFT[p],12:"CHKLIST"});
 if(p==="WPTUSR")return L({1:"ENGINE",3:"MAP",5:"NEW",8:"DELETE",9:"RENAME",10:wptSt().hide?"SHW LST":"HIDE LST",12:"CHKLIST"}); // [guide Fig 5-45]; the label once hidden [U]
 if(p.startsWith("WPT"))return L({1:"ENGINE",3:"MAP",12:"CHKLIST"}); // [guide Fig 5-39 to 5-43]
 if(p==="TERRAIN")return S.mfdSoft===30?L({1:"ENGINE",3:"360",4:"ARC",11:"BACK",12:"CHKLIST"}):L({1:"ENGINE",3:"VIEW",5:terSys().key===null?"":"INHIBIT",12:"CHKLIST"}); // [guide Fig 6-131, 6-141]
 if(auxSoft(p))return L(auxSoft(p));
 if(p==="CHKLIST"){ // SYSTEM/CHECK/EXIT/EMERGCY [guide Fig 8-103];
  // CHECK<->UNCHECK dynamic; RETURN from emergency [p.578]
  const o={1:"SYSTEM",6:chkIsDone(S.mfd.chkCat,S.mfd.chkItem)?"UNCHECK":"CHECK",
   11:"EXIT",12:"EMERGCY"};
  o[7]="RETURN"; return L(o); } // dim but from an emergency checklist [guide Fig 8-104, 8-105]
 if(p==="PROC"){ if(S.proc.view==="load")return L({1:"ENGINE",6:"DP",7:"STAR",8:"APR",11:"GO BACK",12:"CHKLIST"});
  return L({}); } // oracle: PROC window softkeys blank
 return L({1:"ENGINE",3:"MAP",12:"CHKLIST"}); }
const mfdSoftState=lb=>onUnit("MFD",()=>mfdSoftStateOf(lb)); // of the MFD's cursor
function mfdSoftStateOf(lb){ const p=S.mfd.page,m=mfdSoftInit();
 if(lb==="INHIBIT")return S.terInh?"sel":"";
 if(p==="TERRAIN"&&(lb==="360"||lb==="ARC"))return (S.mfd.terView||"360")===lb?"sel":"";
 if(lb==="CYL SLCT")return S.engine.assist||cylHot()?"dim":"";
 if(lb==="ASSIST")return S.engine.assist?"sel":"";
 if(S.mfdSoft===1&&["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","METAR","RADAR"].includes(lb))
  return m.layers[lb]?"sel":"";
 if(lb==="LEGEND")return !wxLegendOf().length?"dim":m.wxLegend?"sel":""; // it needs a product [guide p. 295]
 if(S.mfdSoft===1&&lb==="PROFILE")return p!=="NAVMAP"?"dim":m.profile?"sel":"";
 if(S.mfdSoft===1&&(lb==="AIRWAYS"||lb.startsWith("AIRWY")))return m.airwy?"sel":"";
 if(lb==="ENGINE"||lb==="LEAN"||lb==="SYSTEM")return m.eis===lb?"sel":"";
 if(m.chart&&["HEADER","PLAN","PROFILE","MINIMUMS","NOTAM"].includes(lb))return "dim";
 if(m.chart&&lb==="CHRT")return "sel";
 if(m.chart&&["INFO-1","DP","STAR","APR","WX"].includes(lb))
  return wptSt().v===lb?"sel":!WPT_PROC[lb]||chartList(lb).length||wptSel()&&procList(wptSel().id,WPT_PROC[lb]).length?"":"dim";
 if(m.chart&&lb==="ALL")return "sel"; // the view, with or without FIT WDTH [guide Fig 8-63]
 if(m.chart&&lb==="FIT WDTH")return m.chartFit?"sel":"";
 if(m.chart&&lb==="FULL SCN")return m.chartFull?"sel":"";
 if(lb==="WIDE"||lb==="NARROW")return m.fplView===lb?"sel":"";
 if(lb==="LEG-LEG"||lb==="CUM")return m.fplCols===lb?"sel":"";
 if(lb==="VNV PROF")return S.vnv.edit?"sel":""; // opens profile window, never dim
 if(lb==="VNV \u2192")return vnvConstraint()?"":"dim"; // VNV direct-to needs one too
 if(lb==="LD WPT")return ptrOn()?"":"dim";
 if(lb==="ATK OFST")return S.mfd.cursorOn&&S.fplHead==null&&(atkRoom(S.fplCursor,true)||atkRoom(S.fplCursor,false))?"":"dim";
 if(lb==="ACT LEG")return S.mfd.cursorOn&&S.fplHead==null&&S.fplCursor>0&&S.fplCursor<S.fpl.length?"":"dim";
 if(lb==="LD AIRWY"){if(p!=="FPLCAT")return airwayEntry()?"":"dim";const r=catRowAt();return r&&r.idx>0&&airwaysAt(catPlan().legs[r.idx-1]).length?"":"dim";}
 if(p==="FPLCAT"&&["ACTIVE","INVERT","EDIT","COPY","DELETE","EXPORT"].includes(lb))return catPlan()?"":"dim";
 if(lb==="NOTAM")return "dim";
 if(p==="WPTUSR"&&(lb==="DELETE"||lb==="RENAME"))return usrTarget()?"":"dim";
 if(p==="WPTAPT"&&["INFO-1","INFO-2","DP","STAR","APR","WX"].includes(lb)){
  if(lb===wptSt().v)return "sel";
  if(["DP","STAR","APR"].includes(lb)){const r=wptRows(p),t=r[clamp(S.wptCursor,0,Math.max(r.length-1,0))];
   return t&&procList(t.id,{DP:"DEP",STAR:"ARR",APR:"APR"}[lb]).length?"":"dim";}
  return "";}
 if(nrstMine(p)&&nrstSoft(lb)!=null)return nrstSoft(lb);
 if(["BELOW","NORMAL","ABOVE","UNREST"].includes(lb))return (m.trafficAlt||"UNREST")===lb?"sel":"";
 if(lb==="RETURN"&&S.mfd.page==="CHKLIST")return S.mfd.chkEmerg?"":"dim";
 if(lb==="CHECK"||lb==="UNCHECK")
  {const it=checklistCats()[S.mfd.chkCat][2][S.mfd.chkItem];return it&&!chkTitle(it)?"":"dim";} // the fields, a title [guide Fig 8-104], GO TO NEXT CHECKLIST?
 if(p==="TRIP"&&["AUTO","MANUAL"].includes(lb))return m.tripMode===lb?"sel":"";
 if(p==="TRIP"&&["FPL","WPTS"].includes(lb))return m.tripSel===lb?"sel":"";
 if(p==="GPS"&&["GPS1","GPS2"].includes(lb))return m.gpsRx===+lb[3]?"sel":"";
 if(p==="GPS"&&["RAIM","SBAS"].includes(lb))return m.gpsView===lb?"sel":"";
 if(p==="SYSTEM"&&["LRU","ARFRM"].includes(lb))return m.sysWindow===lb?"sel":"";
 if(p==="SYSTEM"&&/DB$/.test(lb))return m.sysWindow==="DB"?"sel":"";
 if(lb==="ANN TEST")return S.time-m.annTestAt<0.4?"sel":""; // momentary, with its test tone
 if(lb==="CNCL VNV")return ""; // oracle not grey
 if(lb==="ATK OFST")return m.atkEdit?"sel":m.atkOfst?"":"dim";
 if(lb==="SHW CHRT")return m.chart?"sel":"";
 if(lb==="TIS")return m.trafficTis?"sel":"";
 if(lb==="MUTE"&&p==="TRAFFIC")return m.trafficMute?"sel":"";
 if(lb==="TEST"&&m.trafficMode==="OPERATE")return "dim"; // tested from standby [guide p. 415, Fig 6-165]
 if(["STANDBY","OPERATE","TEST"].includes(lb))return m.trafficMode===lb?"sel":"";
 if(lb==="FLT ID")return m.trafficId?"sel":"";
 if(lb==="CELL"||lb==="STRIKE")return m.strmMode===lb?"sel":"";
 if(lb==="360"||lb==="ARC")return m.strmView===lb?"sel":"";
 if(p==="WX"&&wxKeyProd(lb))return wxOn(wxKeyProd(lb))?"sel":"";
 if(p==="WX"&&S.mfdSoft===14&&(lb==="OFF"||WX_TIMES.includes(lb)))return m.wxSfc===lb?"sel":"";
 if(p==="WX"&&WX_ALT_KEYS[S.mfdSoft]&&/^(OFF|SFC|\d+)$/.test(lb))return m[WX_SEL[WX_ALT_KEYS[S.mfdSoft]]]===lb?"sel":"";
 if(lb==="RADIO"||lb==="INFO"||lb==="LOCK")return m.xm.mode===lb?"sel":"";
 if(p==="XM"&&/^(MUTE|VOL [-+])$/.test(lb)&&xmHeld())return "dim";
 if(lb==="MUTE"&&p==="XM")return m.xmMute?"sel":"";
 if(/^PS\d+$/.test(lb))return m.xmPresetSel===+lb.slice(2)?"sel":"";
 return ""; }
const MFD_TITLES={NAVMAP:"MAP - NAVIGATION MAP",TRAFFIC:"MAP - TRAFFIC MAP",STRMSCP:"MAP - STORMSCOPE",
 WX:"MAP - WEATHER DATA LINK (XM)",get TERRAIN(){return "MAP - "+terSys().page;},WPTAPT:"WPT - AIRPORT INFORMATION",WPTINT:"WPT - INTERSECTION INFORMATION",
 WPTNDB:"WPT - NDB INFORMATION",WPTVOR:"WPT - VOR INFORMATION",WPTUSR:"WPT - USER WPT INFORMATION",
 TRIP:"AUX - TRIP PLANNING",UTILITY:"AUX - UTILITY",GPS:"AUX - GPS STATUS",XM:"AUX - XM RADIO",
 SETUP:"AUX - SYSTEM SETUP",SYSTEM:"AUX - SYSTEM STATUS",NRSTAPT:"NRST - NEAREST AIRPORTS",
 NRSTINT:"NRST - NEAREST INTERSECTIONS",NRSTNDB:"NRST - NEAREST NDB",NRSTVOR:"NRST - NEAREST VOR",
 NRSTUSR:"NRST - NEAREST USER WPTS",NRSTFREQ:"NRST - NEAREST FREQUENCIES",NRSTAIRSPACE:"NRST - NEAREST AIRSPACES",
 FPL:"FPL - ACTIVE FLIGHT PLAN",FPLCAT:"FPL - FLIGHT PLAN CATALOG",PROC:"PROCEDURES",CHKLIST:"\u2713LST - CHECKLIST"};
// EIS strip: gauges are drawn by app/eis.js, what each page shows is in
// app/aircraft.js.
// panel 151x686 field coords, type41 arcs 127x127 centres (73,69)/(73,192)
// r63 sweep225 stroke3, needle to r-16 + diamond head, label (73,ay+78),
// digital (73,ay+99) pix25, end labels; type44 bars x10 w127 h13 at
// y273/328/374/420/466, bands bottom half, marker triangle w23 black outline;
// fuel double bar y510 h28 markers w25 L/R. Club electrical six-line block
// below fuel (club wins over trainer v8 two-line volts/amps).
// What the engine pages read. LEAN: per-cyl offsets synthetic state.
function eisReadings(){ const e=S.engine,n=acft().cylinders;
 const cyls=(base,step)=>[...Array(n)].map((_,i)=>base+(i-(n-1)/2)*step+((i*37)%5-2)*step*0.4);
 // Invalid sensor: readout removed, pointer gone, red X [guide sec.3:
 // "red X across the gauge and the readout is removed"]. Null readings
 // draw no pointer and "___"; per-cylinder probes fail individually.
 const dead=k=>failOn("gea")||failOn(k);
 const per=(vals,k)=>vals.map((v,i)=>dead(k)||failOn(k+(i+1))?null:v);
 const egts=per(e.egts||leanEgts(),"egt"),chts=per(e.chts||leanChts(),"cht"); // measured for each, or the mixture model
 const peaks=e.assist?egts.map((v,i)=>v==null?null:(e.peaks||[])[i]??null):egts.map(()=>null);
 const leanPeak=peaks[e.cyl]??null;
 const galRem=failOn("gea")?null:(e.galRem??e.fuelL+e.fuelR); // totalizer, not qty sensors
 const hrs=!dead("ff")&&e.ff>0.1&&galRem!=null?galRem/e.ff:null;
 const r={...e,egts,chts,peaks,peakOrder:e.assist?(e.peakOrder||[]):[],leanPeak,belowPeak:leanPeak==null||egts[e.cyl]==null?null:egts[e.cyl]-leanPeak,
  galRem,alt:S.alt,fuelUnit:S.setup.fuelU==="L"?"L":"GAL",
  endur:hrs==null?"___":Math.floor(hrs)+":"+String(Math.floor(hrs%1*60)).padStart(2,"0"),
  rangeNm:hrs==null?null:Math.round(hrs*(S.gs||0))};
 for(const k of["rpm","man","ff","oilP","oilT","vac","fuelL","fuelR"])if(dead(k))r[k]=null;
 r.rpm100=r.rpm==null?null:r.rpm/100;
 if(failOn("gea"))r.fuelPres=r.co=null;
 if(dead("volts"))r.volts=r.essVolts=null;
 if(dead("amps"))r.amps=r.sbyAmps=null;
 if(failOn("gea"))r.engHrs=r.fuelUsed=null;
 if(dead("ff"))r.fuelUsed=null;
 return r; }
function drawEIS(c){
 c.save();c.translate(0,56);
 rect(c,0,0,151,686,"#202020");rect(c,0,0,151,3,C.blk);
 const{gauges,eis}=acft(),r=eisReadings();
 for(const[name,...at]of eis[S.mfd.eis]||eis.ENGINE){const g=gauges[name];
  EIS_KINDS[g.kind](c,g,r,...at);
  // Sensor invalid: red X across the gauge; GEA = all [App A]
  const vname={chts:"cht",egts:"egt"}[g.value]||g.value;
  const vals=g.values||(vname?[vname]:[]);
  const bad=!["title","line"].includes(g.kind)&&(failOn("gea")||vals.some(v=>failOn(v)));
  const cross=bad&&eisCross(g,at[0],vals.map((v,i)=>i).filter(i=>failOn("gea")||failOn(vals[i])));
  if(cross)redX(c,...cross);
  else if(bad){const y=at[0],h=g.kind==="arc"?120:g.kind==="columns"?at[1]-at[0]:
    g.kind==="tank"?64:g.kind==="bar"?52:28;
   // Fuel QTY fails per wing: X covers only that tank's half (L above
   // the line, R below); both/GEA = full X. Other pointer remains.
   if(g.kind==="tank"&&!failOn("gea")&&failOn("fuelL")!==failOn("fuelR"))
    redX(c,4,failOn("fuelL")?y-22:y-2,143,failOn("fuelL")?24:30);
   else redX(c,4,(g.kind==="arc"?y-58:g.kind==="bar"||g.kind==="tank"?y-34:y-14),143,h);}}
 c.restore();
}
// Full-page EIS-ENGINE display [DA40 guide Fig 3-4; Cockpit Reference
// p.6-9]: six dials 2x3 at left, EGT over CHT columns centre, electrical /
// CO (lean) / fuel calculator / total time at right, all where the figure has
// them. LEAN adds the peak's marker and delta-peak [guide Fig 3-7].
function eisFullActive(){return !!acft().eisFull&&(S.mfd.eis==="ENGINE"||S.mfd.eis==="LEAN");}
const LEAN_DY=392; // delta-peak row: below the "1st" tag (369), above the CHT readings (442)
// A group's box, its title set into the top line [DA40 guide Fig 3-4, 3-7].
function eisBox(c,x,y,w,h,title){const r=x+w-.5,b=y+h-.5,tw=txtW(c,title,14),tx=x+Math.min(22,Math.round((w-tw)/2));
 c.strokeStyle=C.w;c.lineWidth=1;c.beginPath();c.moveTo(x+15,y+.5);
 for(const[x1,y1,x2,y2]of[[r,y+.5,r,b],[r,b,x+.5,b],[x+.5,b,x+.5,y+.5],[x+.5,y+.5,r,y+.5]])c.arcTo(x1,y1,x2,y2,14.5);
 c.closePath();c.stroke();rect(c,tx-4,y-1,tw+7,4,C.blk);txt(c,title,tx,y,14,C.w);}
function drawEisFull(c){
 const{gauges}=acft(),r=eisReadings(),lean=S.mfd.eis==="LEAN";
 rect(c,0,56,1024,686,C.blk);
 const dial=(name,cx,cy,rad,fails)=>{const g=gauges[name];
  EIS_KINDS[g.kind](c,g,r,cx,cy,rad);
  if(failOn("gea"))redX(c,cx-rad,cy-rad,2*rad,2*rad);
  else if(g.kind==="dual")fails.forEach((f,i)=>{if(failOn(f))
   redX(c,i?cx+8:cx-rad+8,cy-rad+14,rad-16,2*rad-28);}); // failed needle's half
  else if(fails.some(f=>failOn(f)))redX(c,cx-rad,cy-rad,2*rad,2*rad);};
 dial("manDial",123,178.5,96,["man"]);dial("rpmDial",367,178.5,96,["rpm"]);
 dial("oilDial",123,422.5,96,["oilT","oilP"]);dial("fuelDial",367,422.5,96,["ff","gea"]);
 dial("fuelLDial",122.5,645.5,76.5,["fuelL"]);dial("fuelRDial",367,645.5,76.5,["fuelR"]);
 // LEAN marks the hottest EGT, then the cylinder that peaked, with
 // a light-blue marker at each cylinder's peak and 1st/Last tags
 // [DA40 guide sec.3.3 Fig 3-7].
 eisBox(c,508,75,253,652,"TEMPERATURE");
 const ok=r.egts.filter(v=>v!=null);
 EIS_KINDS.graph(c,gauges.egtPage,r,136,349,569,!lean||!ok.length?-1:r.peakOrder.length?r.cyl:r.egts.indexOf(Math.max(...ok)),lean?r.peaks:null,lean?r.peakOrder:[]);
 if(lean){txt(c,"Δ PEAK",604,LEAN_DY,14,C.w);
  txt(c,r.belowPeak==null?"___":String(Math.round(r.belowPeak)),708,LEAN_DY,17,C.w,"r");}
 EIS_KINDS.graph(c,gauges.chtPage,r,490,703,569,-1,null,[]);
 eisBox(c,793,75,224,203,"ELECTRICAL");
 EIS_KINDS.meter(c,gauges.ampsPage,r,160,815,180);
 EIS_KINDS.meter(c,gauges.voltsPage,r,265,815,180);
 if(failOn("gea")||failOn("amps"))redX(c,809,98,192,78);
 if(failOn("gea")||failOn("volts"))redX(c,809,204,192,66);
 if(lean){eisBox(c,793,292,224,52,"CARBON MONOXIDE");
  txt(c,r.co==null?"___ PPM":Math.round(r.co)+" PPM",905,320,17,C.w,"c");}
 eisBox(c,793,510,224,132,"FUEL CALCULATOR");
 const rows=[["GALLONS REMAIN",r.galRem==null?"___":r.galRem.toFixed(1)],
  ["GALLONS USED",r.fuelUsed==null?"___":r.fuelUsed.toFixed(1)],
  ["ENDURANCE",r.endur],["RANGE NM",r.rangeNm==null?"___":String(r.rangeNm)]];
 rows.forEach(([k,v],i)=>{txt(c,k,806,534+i*30,14,C.w);
  txt(c,v,1005,533.5+i*30,17,C.w,"r");});
 eisBox(c,793,675,224,52,"TOTAL TIME IN SERVICE");
 txt(c,r.engHrs==null?"___ HRS":r.engHrs.toFixed(1)+" HRS",905,703.5,17,C.w,"c");
}
let mapPan=null; // the PFD inset pans apart from the MFD: set while it draws
function proj(p,cx,cy,scale,rotDeg){
 const dx=(p.lon-S.lon)*lonNm(),dy=(p.lat-S.lat)*60;
 let x=dx,y=-dy;if(rotDeg){const a=-rotDeg*Math.PI/180,rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);x=rx;y=ry;}
 const pan=mapPan||S.mfd;return[cx+x*scale+pan.panX,cy+y*scale+pan.panY];}
// The map's angle over true north. Track up with no position: the last track, so the map stands still where it was lost
function rotForOrient(){if(S.mfd.page==="WPTAPT"&&!mapPan)return 0; // its map never turns [guide p. 167]
 const k=S.mfd.ptrRot;if(k&&!mapPan&&k.o===S.mfd.orient&&ptrOn())return k.r;if(S.mfd.orient==="TRK-UP"&&noPos())return S.gps.rot;return S.mfd.orient==="N-UP"?0:(S.mfd.orient==="TRK-UP"?S.trk:S.mfd.orient==="DTK-UP"?dtkLeg():S.hdg)+S.magvar;} // NORTH/TRACK/DTK/HDG UP
// Real geography + airspace (app/data-map.js, tools/fetch_map_data.py):
// Natural Earth 10m land/lakes/rivers/urban/roads/states/cities and FAA
// CIFP UC/UR airspace polygons. Depiction per Pilot's Guide 190-00498-04
// Tables 5-1/5-2 (default range gates), Table 5-3 (declutter levels) and
// Appendix F line symbols: Class B solid blue, Class C solid magenta,
// Class D dashed blue, MOA dotted magenta, Restricted/Prohibited/Warning/
// Alert/other dotted blue, state border dashed white. Shelf labels are
// ceiling over floor in hundreds (B/C); Class D is the ceiling only, a
// plain bold number with no brackets [oracle]; exact label placement is
// not in the guide [U] — centroid of each shelf area, declutter-gated,
// offset above-left when that centroid sits on an airport marker [oracle].
// Basemap land/water fills are runtime style records in the trainer [U]
// (spec/audit-mfd s1-2); dark land/water follows guide Fig 5-46.
const _ringBox=new WeakMap();
function ringBox(r){ let b=_ringBox.get(r); if(b)return b;
 b=[1e9,1e9,-1e9,-1e9];
 for(let i=0;i<r.length;i+=2){b[0]=Math.min(b[0],r[i]);b[2]=Math.max(b[2],r[i]);
  b[1]=Math.min(b[1],r[i+1]);b[3]=Math.max(b[3],r[i+1]);}
 _ringBox.set(r,b); return b; }
// A big circle, or an arc of one, as chords: iPadOS Safari draws the outline of a path that is one arc() outside the clip too, over what is around the map
function circlePath(c,x,y,r,from=0,to=2*Math.PI){ const n=Math.max(2,Math.ceil((to-from)*90/Math.PI)); for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;i?c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);} }
function projLL(lon,lat,cx,cy,scale,rot,panX,panY){
 let x=(lon-S.lon)*lonNm(),y=-(lat-S.lat)*60;
 if(rot){const a=-rot*Math.PI/180,rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);x=rx;y=ry;}
 return[cx+x*scale+(panX||0),cy+y*scale+(panY||0)]; }
// Visible lat/lon window (generous, rotation-safe) for spatial culling.
function viewBox(cx,cy,scale,mx,my,mw,mh,panX,panY){
 const rNm=Math.hypot(mw,mh)/2/Math.max(scale,0.001)+5;
 const cLat=S.lat-(panY||0)/scale/60,cLon=S.lon-(panX||0)/scale/lonNm();
 return[cLon-rNm/lonNm(),cLat-rNm/60,cLon+rNm/lonNm(),cLat+rNm/60]; }
function traceRing(c,r,cx,cy,scale,rot,panX,panY,close){
 let started=false,lx=0,ly=0;
 for(let i=0;i<r.length;i+=2){
  const[x,y]=projLL(r[i],r[i+1],cx,cy,scale,rot,panX,panY);
  if(started&&Math.abs(x-lx)<1.2&&Math.abs(y-ly)<1.2&&i<r.length-2)continue;
  started?c.lineTo(x,y):c.moveTo(x,y);started=true;lx=x;ly=y;}
 if(close)c.closePath(); }
// Road shields by route class [guide App F basemap symbols; MUTCD M1-1]:
// Interstate = red crown / blue body / white border+number shield;
// US (Federal) = white oval, black number; State/other = white circle,
// black number. Class from Natural Earth level in data (rd.c).
function drawRoadShield(c,x,y,n,cls){
 const w=Math.max(19,txtW(c,n,10)+(cls==="I"?9:6)),h=cls==="I"?20:cls==="S"?Math.min(w,20):16,hw=w/2,hh=h/2;
 if(cls==="I"){
  const path=()=>{c.beginPath();
   c.moveTo(x-hw,y-hh+2);c.quadraticCurveTo(x-hw,y-hh,x-hw+3,y-hh);
   c.quadraticCurveTo(x,y-hh+3,x+hw-3,y-hh);
   c.quadraticCurveTo(x+hw,y-hh,x+hw,y-hh+2);
   c.quadraticCurveTo(x+hw,y+hh-3,x,y+hh);
   c.quadraticCurveTo(x-hw,y+hh-3,x-hw,y-hh+2);c.closePath();};
  path();c.fillStyle="#003DA5";c.fill();
  c.save();path();c.clip();rect(c,x-hw,y-hh,w,6,"#BF0A30");c.restore();
  path();c.strokeStyle=C.w;c.lineWidth=1.2;c.stroke();
  txt(c,n,x,y+3,10,C.w,"c",true);
 }else{ // a gray shield, a gray rounded box [guide p. 152]
  c.beginPath();
  if(cls==="U"){c.moveTo(x-hw+2,y-hh);c.quadraticCurveTo(x-hw/2,y-hh+2,x,y-hh);c.quadraticCurveTo(x+hw/2,y-hh+2,x+hw-2,y-hh);c.quadraticCurveTo(x+hw+1,y-hh/3,x+hw-1,y+hh/3);c.quadraticCurveTo(x+hw/2,y+hh-1,x,y+hh);c.quadraticCurveTo(x-hw/2,y+hh-1,x-hw+1,y+hh/3);c.quadraticCurveTo(x-hw-1,y-hh/3,x-hw+2,y-hh);c.closePath();}
  else{const r=5,a=x-hw,b=x+hw,t=y-hh+1,u=y+hh-1;c.moveTo(a+r,t);c.lineTo(b-r,t);c.quadraticCurveTo(b,t,b,t+r);c.lineTo(b,u-r);c.quadraticCurveTo(b,u,b-r,u);c.lineTo(a+r,u);c.quadraticCurveTo(a,u,a,u-r);c.lineTo(a,t+r);c.quadraticCurveTo(a,t,a+r,t);c.closePath();}
  c.fillStyle="#C3C7CA";c.fill();c.strokeStyle=C.blk;c.lineWidth=1;c.stroke();
  txt(c,n,x,y,10,C.blk,"c",true); }
 return[w,h]; }
function drawBasemap(c,mx,my,mw,mh,cx,cy,scale,rot,opts){
 mapLabelObstacles=[];
 opts=opts||{};
 const rangeNm=opts.rangeNm||mh/Math.max(scale,0.01),decl=mapDecl();
 const cfg=mapCfg(),land=cfg.land;
 const sea=opts.sea,topo=!sea&&opts.topo!==false&&rangeNm<=cfg.topoRng,terrain=!sea&&!!opts.terrain&&!gpsLost()&&(rangeNm<=cfg.terrainRng||!opts.rangeNm); // TOPO DATA + range [guide]
 const panX=opts.panX??S.mfd.panX,panY=opts.panY??S.mfd.panY;
 const v=[cx,cy,scale,rot,panX,panY],ground=(topo||terrain)&&topoReady(),lakes=cfg.landData&&mapItemVisible(land.riverLake,rangeNm);
 const vb=viewBox(cx,cy,scale,mx,my,mw,mh,panX,panY),far=navMap()&&wideOutlines(vb);
 rect(c,mx,my,mw,mh,sea||topo||terrain||(lakes&&topoReady()||far)&&cfg.landData?WATER:"#000000");
 if(!navMap())return;
 const G=navMap().geo;
 const vis=r=>{const b=ringBox(r);return b[2]>=vb[0]&&b[0]<=vb[2]&&b[3]>=vb[1]&&b[1]<=vb[3];};
 // land (TOPO/TERRAIN shading; black when topo removed [guide p.148])
 // Where there is no terrain data, land is taken to be at sea level [U].
 // Without TOPO everything is on black, water and roads too [guide p. 149, Fig 5-14].
 const m=[mx,my,mw,mh],shores=!!(svt.shores&&svt.shores.length);
 // Host terrain with shore outlines (the US water tiles): the outlines
 // draw lakes and wide rivers sharp, and the wet mask still paints the
 // sea under them — the open coast is no waterbody polygon. Without
 // outlines the mask paints all the water; the bundled outlines, whose
 // sea is complete, still do it alone.
 const how={alt:terrain?Math.round(S.altTrue/20)*20:null,...topoWater(shores,svt.host,lakes),bare:!topo&&!terrain};
 c.save();c.fillStyle=topo||terrain?`rgb(${terrain?terrainColor(0,S.altTrue):topoColor(0)})`:"#000000";
 if(far)beyondMap(c,m,v,()=>{c.beginPath();for(const r of far.land)if(vis(r))traceRing(c,r,...v,true);c.fill();});
 c.beginPath();
 for(const r of G.land)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,true);
 c.fill();if(ground&&svt.wide&&!topoCovers(m,v)){c.clip();drawTopo(c,m,v,how,svt.wide);}c.restore();
 // The picture paints the water the outlines do not (above), then the
 // outlines over it, sharp at small ranges as the basemap's are
 if(topoReady()&&(topo||terrain||lakes)){ drawTopo(c,m,v,how); drawShores(c,m,v,lakes); }
 // lakes + rivers: shown at every declutter level, RIVER/LAKE range [Table 5-1/5-3]
 c.fillStyle=WATER;
 if(far&&cfg.landData)beyondMap(c,m,v,()=>{c.beginPath();for(const r of far.lakes)if(vis(r)&&wideLake(r,rangeNm))traceRing(c,r,...v,true);c.fill();});
 if(cfg.landData&&navMap().wide){c.beginPath();for(const r of navMap().wide.lakes)if(greatLake(r)&&vis(r)&&wideLake(r,rangeNm))traceRing(c,r,...v,true);c.fill();} // the detailed map lacks them
 if(lakes||far&&cfg.landData){c.beginPath();
  for(const r of G.lakes)if(vis(r)&&wideLake(r,rangeNm)&&!(svt.shores&&svt.shores.length&&topoReady()&&svtIn({lon:r[0],lat:r[1]})))traceRing(c,r,cx,cy,scale,rot,panX,panY,true); // shore outlines have their own; the wet mask misses narrow lakes
  c.fill();}
 if(lakes){
  c.strokeStyle=WATER;c.lineWidth=rangeNm<=50?2:1;c.beginPath();
  for(const rv of G.rivers)if(vis(rv.p))traceRing(c,rv.p,cx,cy,scale,rot,panX,panY,false);
  c.stroke(); }
 if(rangeNm>=100)wxNoData(c,mx,my,mw,mh,v);
 if(opts.wx)drawWxCoverage(c,m,v,opts.wx);
 if(cfg.landData&&mapItemVisible(land.latLon,rangeNm)&&opts.grid!==false&&decl<=1){ // LAT/LON grid, default Off [Table 5-1]
  const llPx=mapTextPx(land.latLon.text,11);
  const step=rangeNm>200?5:rangeNm>80?2:rangeNm>30?1:rangeNm>12?0.5:0.25;
  c.strokeStyle="#1F4F9A";c.lineWidth=1.4;c.setLineDash([6,5]);c.beginPath(); // dashed, dark blue [guide p. 152, 635]
  for(let lon=Math.ceil(vb[0]/step)*step;lon<=vb[2];lon+=step){
   const[x1,y1]=projLL(lon,vb[1],cx,cy,scale,rot,panX,panY);
   const[x2,y2]=projLL(lon,vb[3],cx,cy,scale,rot,panX,panY);
   c.moveTo(x1,y1);c.lineTo(x2,y2);}
  for(let lat=Math.ceil(vb[1]/step)*step;lat<=vb[3];lat+=step){
   const[x1,y1]=projLL(vb[0],lat,cx,cy,scale,rot,panX,panY);
   const[x2,y2]=projLL(vb[2],lat,cx,cy,scale,rot,panX,panY);
   c.moveTo(x1,y1);c.lineTo(x2,y2);}
  c.stroke();c.setLineDash([]);
  if(opts.labels!==false)for(let lon=Math.ceil(vb[0]/step)*step;lon<=vb[2];lon+=step){
   const[x]=projLL(lon,S.lat,cx,cy,scale,rot,panX,panY);
   if(llPx&&x>mx+24&&x<mx+mw-24)txt(c,Math.abs(lon).toFixed(step<1?2:0)+"W",x,my+mh-8,llPx,"rgba(200,215,230,0.8)","c");}
  if(opts.labels!==false)for(let lat=Math.ceil(vb[1]/step)*step;lat<=vb[3];lat+=step){
   const[,y]=projLL(S.lon,lat,cx,cy,scale,rot,panX,panY);
   if(llPx&&y>my+14&&y<my+mh-14)txt(c,lat.toFixed(step<1?2:0)+"N",mx+26,y,llPx,"rgba(200,215,230,0.8)","c");}}
 if(cfg.landData&&decl===0){ // roads/cities/state borders: No Declutter only [Table 5-3]
  // Interstates are the freeways, U.S. routes the national highways, the rest the local ones [Table 5-1, I]
  const roadItem=rd=>rd.c==="I"?land.freeway:rd.c==="U"?land.nationalHwy:land.localHwy,roads=G.roads.filter(rd=>mapItemVisible(roadItem(rd),rangeNm)&&vis(rd.p));
  c.strokeStyle="#4E5254"; // dark gray, on topo and on black [guide Fig 5-14, 5-43]
  for(const big of[false,true]){c.lineWidth=big?1.6:1;c.beginPath();for(const rd of roads)if((rd.c==="I")===big)traceRing(c,rd.p,cx,cy,scale,rot,panX,panY,false);c.stroke();}
  if(opts.labels!==false&&rangeNm<=200){ // highway shields [App F]; to 200 NM in guide Fig 5-48
   const seen=new Set();
   for(const rd of roads){ const key=(rd.c||"S")+rd.n;
    if(!rd.n||seen.has(key))continue;
    const mid=rd.p.length>>2<<1;
    const[x,y]=projLL(rd.p[mid],rd.p[mid+1],cx,cy,scale,rot,panX,panY);
    if(x<mx+20||x>mx+mw-20||y<my+14||y>my+mh-14)continue;
    seen.add(key);
    const[w,h]=drawRoadShield(c,x,y,rd.n,rd.c||"S");
    mapLabelObstacles.push([x-w/2,y-h/2,x+w/2,y+h/2]); } }
  // state/province border dashed white [Appendix F], STATE/PROV range
  if(mapItemVisible(land.stateProv,rangeNm)){
   c.strokeStyle="#E8E8E8";c.lineWidth=1;c.setLineDash([6,5]);c.beginPath();
   for(const r of G.states)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,false);
   c.stroke();if(far)beyondMap(c,m,v,()=>{c.beginPath();for(const r of[...far.states,...far.borders])if(vis(r))traceRing(c,r,...v,false);c.stroke();});c.setLineDash([]);
   const px=mapTextPx(land.stateProv.text,12);if(px&&opts.labels!==false&&rangeNm>=100)drawStateNames(c,m,v,px); }
  if(opts.labels!==false){ // cities by class range/text [Table 5-1]
   for(const city of G.cities){
    const item=city.pop>200000?land.largeCity:city.pop>50000?land.mediumCity:land.smallCity;
    if(!mapItemVisible(item,rangeNm))continue;
    const[x,y]=projLL(city.lon,city.lat,cx,cy,scale,rot,panX,panY);
    if(x<mx+4||x>mx+mw-4||y<my+4||y>my+mh-4)continue;
    c.fillStyle="#8E9496";c.strokeStyle="#1D2020";c.lineWidth=1;c.beginPath();
    c.arc(x,y,city.pop>200000?4:city.pop>50000?3:2.5,0,7);c.fill();c.stroke();
    const px=mapTextPx(item.text,14),name=city.n.toUpperCase();
    if(px&&rangeNm<=200){halo(c,name,x+7,y,px,"l","#B4B7BB");
     mapLabelObstacles.push([x+7,y-8,x+7+txtW(c,name,px),y+8]);} } }
  if(opts.labels!==false&&rangeNm<=200&&land.riverLake.text!=="NONE"){ // river/lake names: No Declutter only [Table 5-3]
   const rlPx=mapTextPx(land.riverLake.text,14);
   const seen=new Set();
   for(const rv of G.rivers){ if(!rv.n||seen.has(rv.n)||!vis(rv.p))continue;
    const mid=rv.p.length>>2<<1;
    const[x,y]=projLL(rv.p[mid],rv.p[mid+1],cx,cy,scale,rot,panX,panY);
    if(x<mx+30||x>mx+mw-30||y<my+10||y>my+mh-10)continue;
    seen.add(rv.n);
    halo(c,rv.n.toUpperCase(),x,y,rlPx,"c","#0093D6");
    const rw=txtW(c,rv.n.toUpperCase(),rlPx);
    mapLabelObstacles.push([x-rw/2,y-6,x+rw/2,y+6]); } } }
}
function drawTerrain(c,mx,my,mw,mh,cx,cy,scale,rot){ // compat wrapper
 // Terrain Proximity page always shows terrain shading [guide]; other
 // maps only with the TERRAIN layer on.
 drawBasemap(c,mx,my,mw,mh,cx,cy,scale,rot,
  {rangeNm:mh/Math.max(scale,0.01),topo:S.mfd.layers.TOPO,
   terrain:S.mfd.layers.TERRAIN||S.mfd.page==="TERRAIN",
   sea:S.mfd.page==="WX",wx:wxProducts()}); }
const AIR_BLUE="#1E90FF",AIR_MAG="#8B008B",AIR_SUA={col:AIR_BLUE,w:8,dash:[1.5,1.5],sua:true};
const AIRSPACE_STYLE={ // Appendix F line symbols; special use areas are rows of ticks, a MOA's thinner
 B:{col:AIR_BLUE,w:2.4,dash:[],edge:"#0F48A1"},C:{col:AIR_MAG,w:2,dash:[],edge:"#450045"},
 D:{col:AIR_BLUE,w:2.8,dash:[5.5,3]},M:{col:AIR_MAG,w:6,dash:[1.5,3],sua:true},
 R:AIR_SUA,P:AIR_SUA,W:AIR_SUA,A:AIR_SUA,U:AIR_SUA};
// The middle of an area; its corners' mean would lean to the side with the arcs
function ringCenter(r){ let a=0,x=0,y=0;const n=r.length,x0=r[0],y0=r[1];
 for(let i=0;i<n;i+=2){const p=r[i]-x0,q=r[i+1]-y0,u=r[(i+2)%n]-x0,v=r[(i+3)%n]-y0,k=p*v-u*q;a+=k;x+=(p+u)*k;y+=(q+v)*k;}
 return a?[x0+x/3/a,y0+y/3/a]:[x0,y0]; }
function airspaceVisible(cls,rangeNm){ // Aviation-group range [Table 5-2] + declutter [Table 5-3]
 const decl=mapDecl(),av=mapCfg().aviation;
 const item={B:av.classB,C:av.classC,D:av.classD,M:av.moa,R:av.restricted}[cls]||av.otherAirspace;
 const declMax=(cls==="M"||cls==="R")?2:1;
 return decl<=declMax&&mapItemVisible(item,rangeNm); }
function airspaceTextPx(cls){ const av=mapCfg().aviation;
 const item={B:av.classB,C:av.classC,D:av.classD,M:av.moa,R:av.restricted}[cls]||av.otherAirspace;
 return mapTextPx(item.text,12); }
let pendingAirspaceLabels=[];
function drawAirspace(c,cx,cy,scale,rot,clip,rangeNm,panX,panY){
 if(!navMap())return;
 rangeNm=rangeNm||clip[3]/Math.max(scale,0.01); // range = top-to-bottom [guide Table 5-1/5-2]
 panX=panX??S.mfd.panX;panY=panY??S.mfd.panY;
 const vb=viewBox(cx,cy,scale,clip[0],clip[1],clip[2],clip[3],panX,panY);
 const labels=[];
 for(const a of navMap().airspace){
  if(!airspaceVisible(a.cls,rangeNm))continue;
  const st=AIRSPACE_STYLE[a.cls]||AIRSPACE_STYLE.U;
  for(const ar of a.areas){
   const b=ringBox(ar.r);
   if(b[2]<vb[0]||b[0]>vb[2]||b[3]<vb[1]||b[1]>vb[3])continue;
   c.setLineDash(st.dash);c.beginPath();traceRing(c,ar.r,cx,cy,scale,rot,panX,panY,true);
   if(st.edge){c.strokeStyle=st.edge;c.lineWidth=st.w+1.6;c.stroke();}
   if(st.sua){ // a line with ticks inside it [guide p. 153, Fig 5-48]
    c.save();c.clip();c.strokeStyle=st.col;c.lineWidth=2*st.w;c.stroke();c.restore();c.setLineDash([]);c.strokeStyle=st.col;c.lineWidth=1.6;c.stroke();}
   else{c.strokeStyle=st.col;c.lineWidth=st.w;c.stroke();c.setLineDash([]);}
   if(!"BCD".includes(a.cls)&&rangeNm<=100&&airspaceTextPx(a.cls))labels.push({a,ar,b}); } }
 drawTfrs(c,cx,cy,scale,rot,rangeNm,panX,panY);
 // The name of a special use area. The unit prints no altitudes of class B, C and D [CFII; no figure of the guide has them]:
 // they are under the pointer and on the nearest airspaces page
 const placed=[];
 for(const{a,ar,b}of labels){
  let[lon,lat]=ringCenter(ar.r);
  if(typeof ringContains==="function"&&!ringContains(ar.r,lat,lon)){lon=(b[0]+b[2])/2;lat=(b[1]+b[3])/2;}
  let[x,y]=projLL(lon,lat,cx,cy,scale,rot,panX,panY);
  // Offset the label clear of any airport marker it would sit on, preferring above-left
  // of the marker [oracle].
  const aptXY=mapWpts().filter(p=>p.kind==="APT").map(p=>proj(p,cx,cy,scale,rot));
  if(aptXY.some(([ax,ay])=>Math.hypot(ax-x,ay-y)<24)){
   for(const[dx,dy]of[[-22,-18],[22,-18],[-22,18],[34,0],[-34,0],[0,-26],[0,26],[34,-20],[-34,20]]){
    const nx=x+dx,ny=y+dy;
    if(!aptXY.some(([ax,ay])=>Math.hypot(ax-nx,ay-ny)<24)){x=nx;y=ny;break;} } }
  if(x<clip[0]+26||x>clip[0]+clip[2]-26||y<clip[1]+14||y>clip[1]+clip[3]-14)continue;
  if(placed.some(p=>Math.abs(p[0]-x)<54&&Math.abs(p[1]-y)<26))continue;
  // Drawn after map symbols (drawAirspaceLabels), so airport markers never cover them. Obstacle registered
  // now so waypoint labels still declutter around them.
  pendingAirspaceLabels.push({x,y,cls:a.cls,id:a.id,px:airspaceTextPx(a.cls)});
  placed.push([x,y]);
  mapLabelObstacles.push([x-26,y-14,x+26,y+14]); }
}
function drawAirspaceLabels(c){
 for(const{x,y,cls,id,px}of pendingAirspaceLabels){ const col=(AIRSPACE_STYLE[cls]||AIRSPACE_STYLE.U).col===AIR_MAG?"#EBB4F7":"#B4D3FA",s=id.toUpperCase(); // light, to read on topo [U]: no figure has them
  txt(c,s,x+1,y+1,px,C.blk,"c");txt(c,s,x,y,px,col,"c"); }
 pendingAirspaceLabels=[]; }
// Obstacles (app/data-obstacles.js, FAA DOF public domain, >=200 ft
// AGL [guide App. B]): caret symbol, larger at >=1000 ft AGL, rays when
// lighted [guide App. F Table F-1; px sizes redrawn [U]]. Colour by
// obstacle top (MSL) vs aircraft altitude: red within 100 ft or above,
// yellow 100-1000 ft below, gray more than 1000 ft below [App. F].
// Display conditions [guide, Navigation Map Display Conditions]:
// TERRAIN on + OBSTACLE map-setup feature off shows caution+warning
// only; the Terrain Proximity Page always shows only caution+warning.
// OBSTACLE DATA on adds the gray, safe ones on the Navigation Map. Range gates: Navigation Map
// as set (20, up to 50), Inset 10, FPL 15 [guide p. 374, Table 6-7]; the Terrain page
// shares the Navigation Map's here [U]. Declutter: No/-1 only [Table 5-3].
function obstacleColor(amslFt){ const d=S.altTrue-amslFt;
 return d<=100?"#FF2020":d<=1000?"#FFD020":"#A0A0A0"; }
function obstacleVisible(rangeNm,itemNm){
 if(!navObstacles().length||gpsLost())return false; // none without a GPS position [guide p. 372]
 if(S.mfd.page!=="TERRAIN"&&mapDecl()>1||itemNm&&mapDecl()>1)return false; // the Terrain page has no declutter
 const o=mapCfg().obstacle,k=Math.min(o.rng/20,1); // set below 20 NM, the other maps' go down with it
 if(itemNm)return !!S.pfd.insetLayers.TERRAIN&&rangeNm<=10*k;
 if(S.mfd.page==="FPL")return !!S.mfd.layers.TERRAIN&&rangeNm<=15*k;
 return S.mfd.page==="TERRAIN"?rangeNm<=20:(!!S.mfd.layers.TERRAIN||o.on)&&rangeNm<=o.rng; } // on the Terrain page [U]
function drawObstacles(c,cx,cy,scale,rot,clip,rangeNm,itemNm){
 if(!obstacleVisible(rangeNm,itemNm))return 0;
 const[mx,my,mw,mh]=clip,pan=mapPan||S.mfd;
 const vb=viewBox(cx,cy,scale,mx,my,mw,mh,pan.panX,pan.panY);
 const gray=!itemNm&&S.mfd.page==="NAVMAP"&&mapCfg().obstacle.on; let n=0;
 for(let O=navObstacles(),i=0;i<O.length;i+=5){
  const lat=O[i]/10000,lon=O[i+1]/10000;
  if(lon<vb[0]||lon>vb[2]||lat<vb[1]||lat>vb[3])continue;
  const agl=O[i+2],amsl=O[i+3],lit=O[i+4];
  const col=obstacleColor(amsl);
  if(col==="#A0A0A0"&&!gray)continue;
  const[x,y]=projLL(lon,lat,cx,cy,scale,rot,pan.panX,pan.panY);
  if(x<mx-14||x>mx+mw+14||y<my-14||y>my+mh+14)continue;
  const tall=agl>=1000,h=tall?16:9,w=5.85; // from 1000 ft a tower with a stem [guide p. 381, 635]
  for(const[cc,lw]of[[C.blk,3.5],[col,2]]){
   c.strokeStyle=cc;c.lineWidth=lw;c.beginPath();
   if(tall){c.moveTo(x-w,y+h/2);c.lineTo(x,y);c.lineTo(x+w,y+h/2);c.moveTo(x,y);c.lineTo(x,y-h/2);}else{c.moveTo(x-w,y+h/2);c.lineTo(x,y-h/2);c.lineTo(x+w,y+h/2);}c.stroke();
   if(lit)for(const dx of[-0.7,0,0.7]){c.beginPath();
    c.moveTo(x+dx*4,y-h/2-1.5);c.lineTo(x+dx*6,y-h/2-4.5);c.stroke();}}
  n++; }
 return n; }
// The entry course to be flown [AIM 5-3-8]: a teardrop goes outbound
// 30 degrees into the holding side, a parallel outbound on the
// non-holding side, each for the leg time or distance, then turns
// back to intercept the inbound course and the fix. Points are NM
// from the fix, [along the inbound course, toward the holding side],
// flown here with the same steering the sim flies (holdSteer) at a
// standard-rate turn, no wind, from the arrival track at the fix:
// the parallel offset is the turn onto the outbound heading, so it
// depends on where the airplane came from. Null for a direct entry:
// the racetrack itself is the course. The guide's magenta line runs
// through the hold [Fig 5-141]; the exact entry depiction is [I].
function holdEntryPath(h,entry,from){
 if(!entry||entry==="DIRECT"||h.pt!=null)return null;
 const side=h.turn==="LEFT"?-1:1,gs=Math.max(S.gs||110,60),v=gs/3600,
  k=clamp(1.05e6/gs**2,40,120); // intercept gain, as onCourse()
 let th=side*angDiff(from??S.trk,holdInbound(h)),a=0,b=0,part="OUT",
  since=null,turning=true;const pts=[[0,0]];
 for(let t=0;t<900;t++){
  const want=part==="OUT"?(entry==="TEARDROP"?150:180):-clamp(b*k,-45,45);
  let turn=angDiff(want,th);
  const way=part==="OUT"?0:entry==="TEARDROP"?1:-1; // around the holding way, or back toward it
  if(Math.abs(turn)<100)turning=false;
  if(turning&&way&&turn*way<0)turn+=360*way;
  th+=clamp(turn*0.24,-3,3); // bank in proportion, standard rate at most
  a+=v*Math.cos(th*Math.PI/180);b+=v*Math.sin(th*Math.PI/180);pts.push([a,b]);
  if(part==="OUT"){if(since==null&&a<=0.05&&Math.abs(angDiff(th,180))<45)since=t;
   if(since!=null&&(h.mode==="DIST"?-a>=h.len:t-since>=h.len*60)){part="IN";turning=true;}}
  else if(a>=0&&Math.abs(angDiff(th,0))<90)break; }
 pts.push([0,0]);return pts; }
function drawHoldTrack(c,h,x,y,scale,rot,entry,from){
 if(h.pt!=null){ // procedure turn: out a minute, 45 degrees to it for another, around and back to the line
  const nm=Math.max(S.gs||110,60)/60,r=nm/Math.PI,s=h.turn==="RIGHT"?1:-1,at=(p,b,d)=>{const a=(b+S.magvar-rot-90)*Math.PI/180;return[p[0]+Math.cos(a)*d*scale,p[1]+Math.sin(a)*d*scale];},out=holdInbound(h)+180;
  const p=at([x,y],out,nm),q=at(p,h.pt,nm),mid=at(q,h.pt+90*s,r);c.save();c.strokeStyle=h.active?C.mag:C.w;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(...p);c.lineTo(...q);
  for(let i=1;i<=12;i++)c.lineTo(...at(mid,h.pt+90*s+180+15*i*s,r)); c.lineTo(...at(at(mid,h.pt+90*s,r),h.pt+180,Math.max(nm-2*r,0)));c.lineTo(...p);c.stroke();c.restore();return; }
 // Racetrack: two straights + two 180deg std-rate turns. Inbound
 // leg ends at fix; outbound offset to holding side (right of
 // inbound course for right turns). Turn radius from groundspeed
 // at 3deg/s: R(nm)=GS/(20*pi)... GS kt -> nm/s / omega.
 const inb=(holdInbound(h)+S.magvar-rot-90)*Math.PI/180;
 const gs=Math.max(S.gs||110,60);
 const rNm=gs/3600/(3*Math.PI/180);
 const legNm=h.mode==="DIST"?h.len:h.len*gs/60;
 const L=Math.max(10,legNm*scale),R=Math.max(6,rNm*scale);
 const sgn=h.turn==="RIGHT"?1:-1;
 const ux=Math.cos(inb),uy=Math.sin(inb);
 const px=-uy*sgn,py=ux*sgn; // holding-side normal (screen)
 // inbound straight: A -> fix; outbound: B -> C offset 2R
 const Ax=x-ux*L,Ay=y-uy*L;
 const Bx=x+px*2*R,By=y+py*2*R;
 const Cx=Ax+px*2*R,Cy=Ay+py*2*R;
 c.save();c.strokeStyle=h.active?C.mag:C.w;c.lineWidth=2;c.beginPath();
 c.moveTo(Ax,Ay);c.lineTo(x,y);
 // 180 turn at fix end: centre fix+px*R, from fix around to B
 for(let i=1;i<=24;i++){const a=i/24*Math.PI;
  const vx=-px*Math.cos(a)+ux*Math.sin(a),vy=-py*Math.cos(a)+uy*Math.sin(a);
  c.lineTo(x+px*R+vx*R,y+py*R+vy*R);}
 c.lineTo(Cx,Cy);
 for(let i=1;i<=24;i++){const a=i/24*Math.PI;
  const vx=px*Math.cos(a)-ux*Math.sin(a),vy=py*Math.cos(a)-uy*Math.sin(a);
  c.lineTo(Ax+px*R+vx*R,Ay+py*R+vy*R);}
 c.closePath();c.stroke();
 const ep=holdEntryPath(h,entry,from); // the entry course, over the racetrack it joins
 if(ep){c.beginPath();ep.forEach(([a,b],i)=>{const X=x+(ux*a+px*b)*scale,Y=y+(uy*a+py*b)*scale;
   if(i)c.lineTo(X,Y);else c.moveTo(X,Y);});c.stroke();}
 c.restore();}
// itemNm: the PFD inset, where an item goes above its default maximum range
// [guide Fig 5-20], two range levels sooner than on the MFD [guide p. 155].
// Aviation/Land symbol item for a map point [Tables 5-1/5-2].
// Airport class from aptSizeClass() [Table 5-2]; its RNG defaults
// (250/150/50) are the class range gates, user-editable in Map Setup.
function mapSymbolItem(p){ const cfg=mapCfg(),av=cfg.aviation;
 if(p.kind==="APT")return {LARGE:av.largeApt,MEDIUM:av.mediumApt,SMALL:av.smallApt}[aptSizeClass(p)];
 return {FIX:av.intWpt,NDB:av.ndbWpt,VOR:av.vorWpt,USER:cfg.land.userWpt}[p.kind]||av.intWpt; }
function drawMapSymbols(c,cx,cy,scale,clip,extraObstacles,itemNm){
 const rot=rotForOrient(),mx=clip?clip[0]:151,my=clip?clip[1]:56,mw=clip?clip[2]:873,mh=clip?clip[3]:686;
 const cfg=mapCfg(),effNm=itemNm||mh/Math.max(scale,0.01); // inset: two levels sooner [guide]
 const signs=mapItemVisible(cfg.aviation.safeTaxi,effNm)?drawAirportMaps(c,cx,cy,scale,rot,[mx,my,mw,mh]):[]; // under the plan
 // The plan: 3 wide, white with gray edges, the leg flown magenta with black ones [guide Table 5-7, Fig 5-14]
 // inactive legs white, active leg magenta [guide]
 // Vectors to final: one line, the final approach course extended to the FAF
 const route=mapRoute,mine=p=>mapFocus&&p.id===mapFocus.id||(route?route.pts.some(q=>q.id===p.id):S.fpl.includes(p.id)||p.id===S.directTo);
 if(route){let was=null;for(const q of route.pts){const at=proj(q,cx,cy,scale,rot);if(was){if(q.hdg)c.setLineDash?.([10,7]);LN(c,...was,...at,C.w,3);if(q.hdg)c.setLineDash?.([]);}was=at;}} // white: it is not being flown [guide Fig 5-58, 5-65]
 const vtf=S.proc.vtf&&aprLoaded(),active=[],seg=fplSeg(Math.max(legTo(),1)),LA=aprLoaded(); // the active leg goes on top of any leg it lies along
 const way=(l,col,w,dash)=>{const at=l.map(q=>proj(q,cx,cy,scale,rot));for(const[k,v]of[[col===C.mag?C.blk:"#8E9496",w+1.5],[col,w]]){if(dash)c.setLineDash?.([10,7]);for(let i=1;i<at.length;i++)LN(c,...at[i-1],...at[i],k,v);if(dash)c.setLineDash?.([]);}}; // a heading is dashed [guide Table 5-7]
 const hdgTo=i=>!!(wpt(S.fpl[i])||{}).hdg;
 // The turn at a waypoint, its first half with the leg into it: none where it is flown over
 const oc=route?null:obsCourse(); // it takes the place of the leg flown [guide p. 67]
 const arcAt=i=>{if(oc&&i===legTo())return null;const w=planPt(i),b=planPt(i+1),a=S.directTo&&S.dtoIndex===i?legFrom():i>0&&planPt(i-1);if(!w||!a||!b||noFix(w)||noFix(b)||noFix(a)||LA&&i===LA.mapIdx||flyOver(i)||holdFor(i))return null;const A=legArc(i),B=legArc(i+1),t=turnArc(A&&!S.directTo?destPt(w,arcCrs(A,w)+180,distNm(a,w)):a,w,B?destPt(w,arcCrs(B,w),distNm(w,b)):b);return t&&t.lead*scale>2?t.pts:null;};
 const half=(i,second)=>{const t=arcAt(i),m=t&&(t.length-1)/2;return t?second?t.slice(m):t.slice(0,m+1):[planPt(i)];};
 // Around an arc, between the turns at its ends
 const bend=i=>{const l=legArc(i+1)?legPts(i).slice(1,-1):[],a=arcAt(i),b=arcAt(i+1),lead=(t,w)=>t?distNm(t[0],w):0,u=lead(a,planPt(i)),v=lead(b,planPt(i+1));return l.filter(q=>distNm(q,planPt(i))>u&&distNm(q,planPt(i+1))>v);};
 if(!route){ if(vtf&&!oc&&mapItemVisible(cfg.aviation.activeFpl,effNm))active.push([legFrom(),activeDest()]);
 if(ptkOn())for(let i=S.fplActive;i<ptkEnd();i++)way([wpt(S.fpl[i]),wpt(S.fpl[i+1])],C.w,1.5); // the original track [guide Fig 5-81]
 for(let i=0;i<S.fpl.length-1;i++){if(!planPt(i)||!planPt(i+1)||vtf&&i>=vtf.start-1&&i<fafIdx())continue; // the final approach course is in place of the legs to the FAF
  const l=[...i>0?half(i,true):[planPt(i)],...bend(i),...S.directTo&&S.dtoIndex===i+1?[planPt(i+1)]:half(i+1,false)];
  if(i===S.fplActive&&!S.directTo&&!(S.hold&&S.hold.active)){if(!oc&&mapItemVisible(cfg.aviation.activeFpl,effNm))active.push(Object.assign(l,{dash:hdgTo(i+1)}));}else if(mapItemVisible(cfg.aviation.activeFpl,effNm))way(l,C.w,i<S.fplActive||fplSeg(i+1)!==seg?1.5:3,hdgTo(i+1));} // thin once flown, and outside the part being flown [guide Table 5-7; previously-flown wording in the G5000 guide Table 5-7, I]
 for(const l of active)way(l,C.mag,3,l.dash);
 if(ptkOn())for(let i=S.fplActive+1;i<=ptkEnd();i++){const[x,y]=proj(planPt(i),cx,cy,scale,rot);c.beginPath();c.arc(x,y,3,0,7);c.lineWidth=2;c.strokeStyle="#FF9000";c.stroke();} }
 const dest=route?null:activeDest();
 if(oc&&mapItemVisible(cfg.aviation.activeFpl,effNm)){if(oc.on)way([oc.at,destPt(oc.at,oc.crs,100)],C.w,3);way([destPt(oc.at,oc.crs+180,100),oc.at],C.mag,3);} // through the waypoint, white beyond it [guide Fig 2-26]
 else if(S.directTo&&dest&&mapItemVisible(cfg.aviation.activeFpl,effNm))
  way([...S.dtoTurn&&S.dtoFrom===S.dtoTurn.from?S.dtoTurn.pts:[legFrom()||S],...S.dtoIndex!=null?half(S.dtoIndex,false):[dest]],C.mag,3); // DTO leg solid magenta, along selected course
 // Top of descent: a gray circle on the course [guide p. 272]
 {const v=!route&&S.vnv.active&&vnvCalc(),p=v&&v.altDiff>100&&v.distToTod>0&&alongPlan(v.distToTod);
  if(p){const[x,y]=proj(p,cx,cy,scale,rot);c.beginPath();c.arc(x,y,4.5,0,7);c.lineWidth=2;c.strokeStyle="#B0B0B0";c.stroke();txt(c,"TOD",x+8,y,14,C.w);}
  const q=v&&v.altDiff>100&&!v.behind&&alongPlan(v.distToTod+v.todDist);if(q){const[x,y]=proj(q,cx,cy,scale,rot);for(const[r,k]of[[4.5,C.w],[2.2,C.blk]]){c.beginPath();c.arc(x,y,r,0,7);c.lineWidth=1.8;c.strokeStyle=k;c.stroke();}}} // and its bottom [guide p. 636]
 if(!route){const own=S.hold&&!S.hold.once?S.hold.idx:-1,
  // The entry course is drawn for the hold being flown, and for the
  // next one on the leg into its fix, by the course of that leg
  at=(h,id,of)=>{const q=wpt(id);if(!q)return;const[x,y]=proj(q,cx,cy,scale,rot),
   next=!h.active&&of!=null&&of===legTo()&&holdFor(of),
   from=h.active?h.entryFrom:next?dtkLeg():null,
   entry=h.active?h.entry:next?holdEntry(h,from):null;
   drawHoldTrack(c,h,x,y,scale,rot,entry,from);};
  for(const r of fplRows())if(r.type==="hold"&&r.of!==own)at({...r,dir:"INBOUND"},S.fpl[r.of],r.of);
  if(S.hold)at(S.hold,S.hold.fix,S.hold.idx);}
 const syms=[],labs=[],pts=mapWpts().filter(p=>p.kind!=="ATK");
 if(!route&&ptkOn())for(let i=S.fplActive+1;i<=ptkEnd();i++){const p=planPt(i),[x,y]=proj(p,cx,cy,scale,rot);if(x>mx&&x<mx+mw&&y>my&&y<my+mh)labs.push({p,x,y});}
 if(mapFocus&&mapFocus.id&&!pts.some(p=>p.id===mapFocus.id))pts.push(mapFocus);
 if(route)for(const q of route.pts)if(q.kind!=="ATK"&&!pts.some(p=>p.id===q.id))pts.push(q);
 for(const id of route?[]:S.fpl){const w=atkAt(id);if(w){const[x,y]=proj(w,cx,cy,scale,rot);rect(c,x-5,y-5,10,10,null,"#FF9000",2);txt(c,String(w.nm),x,y+14,14,C.w,"c");}} // along track offset: an orange box [guide Fig 5-78]
 // Coincident-point suppression: a non-FPL intersection sitting on an
 // airport (or FPL waypoint) symbol is not drawn — guide declutter
 // removes intersections within the airport plan view, and stacked
 // symbol+label pairs are unreadable. FPL/active points always draw.
 const aptPts=pts.filter(p=>p.kind==="APT"||mine(p))
  .map(p=>proj(p,cx,cy,scale,rot));
 // Symbols are declutter + Map Setup RNG gated so wide ranges stay
 // readable: Table 5-1/5-2 defaults (airport classes 250/150/50,
 // INT/NDB 15, VOR 150), full top-to-bottom range basis.
 const rangeNm=mh/Math.max(scale,0.01);
 if(S.mfd.page!=="TERRAIN"||itemNm)drawObstacles(c,cx,cy,scale,rot,[mx,my,mw,mh],rangeNm,itemNm); // that page draws its own
 pts.forEach(p=>{const inFpl=mine(p);
  if(!declutterVisible(p)&&!inFpl)return;
  // Symbol range [Tables 5-1/5-2]: FPL waypoints use ACTIVE FPL WPT,
  // everything else its Aviation/Land item. Inset basis is itemNm.
  if(!mapItemVisible(inFpl?cfg.aviation.activeFplWpt:mapSymbolItem(p),effNm))return;
  const[x,y]=proj(p,cx,cy,scale,rot);
  // The rose is thin, blue-green and 10 NM around the VOR, a mark every 5
  // degrees [guide Fig 5-43; the same on the Navigation Map, Fig 5-14, 5-26].
  const rr=10*scale,ink="#007392";
  if(!itemNm&&p.kind==="VOR"&&p.sub!=="DME"&&rangeNm>=2&&rangeNm<=150&&
     x>mx-rr-10&&x<mx+mw+rr+10&&y>my-rr-10&&y<my+mh+rr+10){
   c.save();c.strokeStyle=ink;c.lineWidth=1;
   c.beginPath();circlePath(c,x,y,rr);c.stroke();
   for(let d=0;d<360;d+=5){const a=(d+S.magvar-rot-90)*Math.PI/180;
    LN(c,x+Math.cos(a)*0.95*rr,y+Math.sin(a)*0.95*rr,
       x+Math.cos(a)*rr,y+Math.sin(a)*rr,ink,1);}
   if(rr>=60)for(let d=0;d<360;d+=30){const a=(d+S.magvar-rot-90)*Math.PI/180; // too small for numbers farther out [guide Fig 5-48]
    txt(c,String(d/10),x+Math.cos(a)*0.90*rr,y+Math.sin(a)*0.90*rr,14,ink,"c");}
   {const a=(S.magvar-rot-90)*Math.PI/180;LN(c,x,y,x+Math.cos(a)*rr,y+Math.sin(a)*rr,ink,1);}
   c.restore();}
  if(x<mx-14||x>mx+mw+14||y<my-14||y>my+mh+14)return;
  if(p.kind==="FIX"&&!mine(p)&&
     aptPts.some(([ax,ay])=>Math.hypot(ax-x,ay-y)<14))return;
  if(!itemNm&&mapItemVisible(cfg.aviation.rwyExt,rangeNm)&&p.kind==="APT"&&p.rwyTrue!=null&&mine(p)){ // RWY EXTENSION, default Off [Table 5-2]
   // Runway extension, FPL airports only: centreline dashes
   // beyond both thresholds of longest runway, 1.5 NM each end.
   const a=(p.rwyTrue-rot-90)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a);
   c.save();c.strokeStyle="rgba(255,255,255,0.55)";c.lineWidth=1.4;
   c.setLineDash([7,6]);c.beginPath();
   c.moveTo(x+ux*11,y+uy*11);c.lineTo(x+ux*(11+1.5*scale),y+uy*(11+1.5*scale));
   c.moveTo(x-ux*11,y-uy*11);c.lineTo(x-ux*(11+1.5*scale),y-uy*(11+1.5*scale));
   c.stroke();c.restore();}
  drawMapSymbol(c,p,x,y,1,rot);
  syms.push({x,y,r:p.kind==="APT"?{LARGE:11.5,MEDIUM:9.5,SMALL:7.5}[aptSizeClass(p)]+(p.svc?4:0):
   p.kind==="NDB"?11:10,p});
  const labPx=mapTextPx((inFpl?cfg.aviation.activeFplWpt:mapSymbolItem(p)).text,14);
  if(labPx&&(route||!S.fpl.some((id,i)=>id===p.id&&i>S.fplActive&&ptkAt(i))))labs.push({p,x,y,size:labPx});}); // TEXT None: symbol only [guide]
 // Labels decluttered around the map centre (ownship obstacle) and any
 // caller obstacles (compass-rose labels, range/heading boxes): alternate
 // sides first, skip the label if boxed in. Default right offset by
 // symbol info[2] [E]: airport plain 12, VOR/NDB 10, FIX 13.
 const baseObstacles=mapLabelObstacles;mapLabelObstacles=[];
 const[ox,oy]=proj(S,cx,cy,scale,rot);
 placeMapLabels(c,labs,syms,
  [[ox-12,oy-16,ox+12,oy+16],...baseObstacles,...signs,...(extraObstacles||[])],
  [mx,my,mx+mw,my+mh],14,{APT:13,VOR:10,NDB:13,FIX:13,USER:8}); // NDB 13: redrawn ellipse half-width 10.5 would touch label at 10; APT 13 clears the Large disc
 // The name of an airway that is part of the plan, on its longest leg [guide Fig 5-61, 5-65]
 for(const a of route?route.airways||[]:S.airways.map(a=>({id:a.id,pts:S.fpl.slice(Math.max(a.start-1,0),a.start+a.len).map(wpt).filter(Boolean)}))){
  let best=null;for(let k=1;k<a.pts.length;k++){const p=proj(a.pts[k-1],cx,cy,scale,rot),q=proj(a.pts[k],cx,cy,scale,rot),d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!best||d>best[2])best=[(p[0]+q[0])/2,(p[1]+q[1])/2,d];}
  const w=txtW(c,a.id,14)+6;if(best&&best[2]>w+34&&best[0]>mx+w&&best[0]<mx+mw-w&&best[1]>my+12&&best[1]<my+mh-12){rect(c,best[0]-w/2,best[1]-9,w,18,C.w,C.blk);txt(c,a.id,best[0],best[1],14,C.blk,"c");}}
}
// Highest Grid MORA within 10 NM of these places, ft; null where there is no data
function moraFt(pts){let top=null;const M=navMora();if(!M)return null;
 const near=(v,lo)=>clamp(v,lo,lo+1);
 for(const p of pts)for(let i=Math.floor(p.lat)-1;i<=p.lat+1;i++)for(let j=Math.floor(p.lon)-1;j<=p.lon+1;j++){
  if(distNm(p,{lat:near(p.lat,i),lon:near(p.lon,j)})>10)continue;
  const h=(M.rows[i-M.lat]||[])[j-M.lon];if(h==null)return null;top=Math.max(top??0,h*100);}
 return top;}
// From here to the end of the flight plan, or to the direct-to
function wayAhead(){const at=[{lat:S.lat,lon:S.lon}],d=activeDest();if(!d)return at;at.push(d);
 if(!S.directTo||S.dtoIndex>=0)for(let i=Math.max(legTo(),0)+1;i<S.fpl.length;i++){const w=planPt(i);if(w)at.push(w);}
 return at;}
const wayNm=w=>w.slice(1).reduce((s,p,i)=>s+distNm(w[i],p),0);
// The course sampled every 5 NM
const alongWay=w=>w.slice(1).flatMap((p,i)=>{const q=w[i],n=Math.ceil(distNm(q,p)/5)||1;
 return Array.from({length:n+1},(_,k)=>({lat:q.lat+(p.lat-q.lat)*k/n,lon:q.lon+(p.lon-q.lon)*k/n}));});
// Navigation Status Box fields [guide p. 38, 139; Trip Planning p. 250-251]. Dashes without
// a waypoint, a fuel flow or an altitude to go down to. MSA is the Grid MORA around here,
// ESA the highest along the rest of the plan [glossary; MORA for ESA is inferred, I].
function dataBarValue(k){const d=activeDest(),to=measured("to"),dis=to?to.dis:legLeft(),m=S.setup.disSpd==="KM/KPH"?1.852:1,nm=m>1?"KM":"NM";
 const ete=d&&S.gs>5?dis/S.gs:null,gea=failOn("gea"),ff=gea||failOn("ff")||!(S.engine.ff>.1)?null:S.engine.ff,fob=gea?null:S.engine.galRem??S.engine.fuelL+S.engine.fuelR;
 const two=n=>String(n).padStart(2,"0"),alt=f=>f==null?U.alt(0).replace("0","_____"):U.alt(f),gal=g=>(g==null?U.fuel(0).replace("0","___"):U.fuel(Math.max(0,g))).replace("GAL","GL");
 if(noPos()){const no={GS:U.spd(0).replace("0","___"),BRG:"___°",TRK:"___°",TKE:"___°",DIS:"__._"+nm,XTK:"_.__"+nm,ETE:"__:__",ETA:"__:__",FOD:gal(null),MSA:alt(null),ESA:alt(null),VSR:U.vs(0).replace("0","____")}[k];if(no)return no;} // [guide p. 592]
 switch(k){
  case"GS":return U.spd(S.gs);
  case"TAS":return failOn("adc")?U.spd(0).replace("0","___"):U.spd(S.tas);
  case"DTK":return d?navAng((dtkLeg())):"___°"; // the leg's course
  case"BRG":return d||to?navAng((to?to.brg:brgTo({lat:S.lat,lon:S.lon},d))):"___°";
  case"TRK":return navAng((S.trk));
  case"TKE":return d?Math.round(angDiff(S.trk,dtkLeg()))+"°":"___°";
  case"DIS":return d||to?(dis*m<99.95?(dis*m).toFixed(1):Math.round(dis*m))+nm:"__._"+nm; // tenths up to 99.9
  case"XTK":return d?Math.abs(xtkNm()*m).toFixed(2)+nm:"_.__"+nm;
  case"ETE":{if(ete==null)return "__:__";const s=Math.round(ete*3600);return s>=3600?Math.floor(s/3600)+":"+two(Math.floor(s%3600/60)):two(Math.floor(s/60))+":"+two(s%60);}
  case"ETA":return ete==null?"__:__":clockStrings(new Date(Date.now()+ete*3600e3)).time.replace(/UTC$/,"");
  case"END":return ff==null?"_:__":(t=>Math.floor(t/60)+":"+two(t%60))(Math.floor(fob/ff*60));
  case"FOB":return gal(fob);
  case"FOD":return gal(ff!=null&&ete!=null?fob-ff*wayNm(wayAhead())/S.gs:null);
  case"MSA":return alt(moraFt([{lat:S.lat,lon:S.lon}]));
  case"ESA":return alt(d?moraFt(alongWay(wayAhead())):null);
  case"VSR":{const v=S.vnv.active?vnvCalc():null,on=v&&v.on&&!v.far;return on?U.vs(v.vsReq):U.vs(0).replace("0","____");}}
 return "___";}
// Ownship on the maps, x,y at its nose: right halves, nose up, at the
// unit's own size [Nav III guide p. 384; DA42 NG guide Fig 6-173].
const OWNSHIP={
 high:[[0,1],[2,1],[2,5],[9,5],[9,6],[16,6],[16,10],[15,11],[8,11],[8,12],[1.5,12],[1.5,20],[5,20],[5,22],[4,23],[1.5,23],[0,24]],
 low:[[0,1.5],[1.5,5],[2.5,8.5],[4.5,10.8],[11,13.3],[16,15.5],[16.5,16.8],[16.5,17.6],[16,18.2],[4,18.2],[3.2,23],[2,27],[6.5,27.6],[7.7,29],[6.5,30.2],[1.2,30.5],[0.8,33],[0,33]]};
function drawOwnshipMap(c,x,y,deg,always){if(noPos()&&!always)return;const dr=drOn()&&!always,low=acft().symbol==="low",half=OWNSHIP[low?"low":"high"];
 const pts=[...half,...half.slice(1,-1).reverse().map(([a,b])=>[-a,b])];
 c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);if(dr)c.globalAlpha=.5; // subdued, and DR over it [guide Fig 5-151]
 if(!low)LN(c,-4.5,0.5,4.5,0.5,C.blk,2); // propeller
 poly(c,pts,null,C.blk,2);poly(c,pts,low?"#D5DCEB":C.w);
 if(low){LN(c,-2.5,11.5,-1.5,9.5,C.blk,1);LN(c,-1.5,9.5,1.5,9.5,C.blk,1);LN(c,1.5,9.5,2.5,11.5,C.blk,1);} // canopy
 c.restore();if(dr)halo(c,"DR",x,y,17,"c",C.yel);}
/* ---- Traffic [guide p. 410-420, Table 6-28]: TA yellow, PA solid white,
   other traffic hollow. An arrowhead with a line along the track when it
   sends one (ADS-B), else a circle or a diamond. Hundreds of feet above or
   below, and an arrow past 500 fpm. ---- */
// The flight IDs of other airplanes: on the Traffic Map Page only, when asked for [guide p. 418]
const flightIds=()=>S.mfd.page==="TRAFFIC"&&!!S.mfd.trafficId;
if(typeof globalThis!=="undefined"){globalThis.flightIds=flightIds;globalThis.mfdSoftState=mfdSoftState;}
function drawTarget(c,x,y,t,rot,onMap,half,ids,bare){
 const ta=t.kind==="TA",col=ta?C.yel:C.w,s=(t.dh<0?"-":"+")+String(Math.min(99,Math.round(Math.abs(t.dh)/100))).padStart(2,"0");
 if(t.adsb!==false&&half==null){const tip=(q,k)=>[[0,-15+k],[10-k*0.8,11-k*0.5],[0,5-k*0.3],[-10+k*0.8,11-k*0.5]].map(([u,v])=>[u*q,v*q]);
  c.save();c.translate(x,y);c.rotate((t.trk-rot)*Math.PI/180);LN(c,0,-10,0,-62,col,2);
  if(onMap)poly(c,tip(1.2,0),C.blk);poly(c,tip(1,0),col);if(t.kind==="OTHER")poly(c,tip(1,4.5),C.blk);c.restore();}
 else if(ta){c.beginPath();c.arc(x,y,12,0,7);c.fillStyle=col;c.fill();if(onMap){c.strokeStyle=C.blk;c.lineWidth=1.5;c.stroke();}
  if(half!=null){c.beginPath();c.arc(x,y,12.5,half-Math.PI/2,half+Math.PI/2);c.fillStyle=C.blk;c.fill();}} // off scale: the outer half is cut
 else{const d=r=>[[x,y-r],[x+r,y],[x,y+r],[x-r,y]];
  if(onMap)poly(c,d(15),C.blk);poly(c,d(12),col);if(t.kind!=="PA")poly(c,d(8),C.blk);}
 if(bare)return; // its label has a range of its own [guide p. 420]
 const ly=t.dh<0?y+22:y-22,w=txtW(c,s,17);
 rect(c,x-w/2-1,ly-8,w+2,16,C.blk);txt(c,s,x,ly,17,col,"c");
 if(ids&&t.id)txt(c,t.id,x,t.dh<0?ly+20:ly-20,14,col,"c"); // beyond its altitude [guide Fig 6-165, 6-166]
 if(Math.abs(t.vs)>500){const u=t.vs>0?-1:1,ax=x+20;
  if(onMap)rect(c,ax-3,y-8,6,16,C.blk);
  LN(c,ax,y-7*u,ax,y+6*u,col,2);LN(c,ax-4,y+3*u,ax,y+7*u,col,2);LN(c,ax+4,y+3*u,ax,y+7*u,col,2);} }
function drawTraffic(c,cx,cy,scale,rot,clip){ // on a map
 const[x,y,w,h]=clip,show=mapPan?"ALL":mapCfg().trafficShow;let off=false;
 for(const t of trafficTargets().reverse()){if(show==="TA"&&t.kind!=="TA"||show==="TA/PA"&&t.kind==="OTHER")continue;const[px,py]=proj(t,cx,cy,scale,rot);
  if(px>x-12&&px<x+w+12&&py>y-12&&py<y+h+12)drawTarget(c,px,py,t,rot,true,null,false,!mapPan&&S.mfd.page==="NAVMAP"&&RANGE_STEPS[S.mfd.rangeIdx]>mapCfg().trafficLbl);else if(t.kind==="TA")off=true;}
 if(off){mapBox(c,x+1,y+h-25,116,24);txt(c,"TA OFF SCALE",x+58,y+h-12,14,C.yel,"c");} }
function drawTrafficIcon(c,x,y){mapBox(c,x,y,32,27); // traffic is on; crossed out in standby [guide Table 6-26]
 c.beginPath();c.arc(x+13,y+13,7,0,7);c.fillStyle=C.yel;c.fill();LN(c,x+25,y+8,x+25,y+18,C.yel,1);poly(c,[[x+22,y+11],[x+25,y+7],[x+28,y+11]],C.yel);
 if(S.mfd.trafficMode!=="OPERATE"||gpsLost())drawLostX(c,x,y+1.5); }
// Over the icon of what is not there: traffic in standby, or without a GPS position [guide p. 637]
function drawLostX(c,x,y){ for(const[k,w]of[[C.blk,5],[C.w,2.4]]){LN(c,x+6,y+3,x+26,y+21,k,w);LN(c,x+26,y+3,x+6,y+21,k,w);} }
function drawTrafficMap(c,x,y,w,h,r,ringIdx){ // heading up, r px to the outer ring [guide Fig 6-158, 6-165]
 const rings=TRAFFIC_RINGS[ringIdx],far=rings[rings.length-1],cx=x+w/2,cy=y+h-r-(w>400?0:3);
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();rect(c,x,y,w,h,"#282C2C");
 for(const nm of rings){const q=r*nm/far;
  c.strokeStyle="#A0A0A0";c.lineWidth=1;c.setLineDash([4,3]);c.beginPath();c.arc(cx,cy,q,0,7);c.stroke();c.setLineDash([]);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,s=i%3?4:7;rect(c,cx+Math.sin(a)*q-s/2,cy-Math.cos(a)*q-s/2,s,s,C.w);}
  const s=nm+"NM",bw=txtW(c,s,14)+6,bx=cx+q*0.707-bw/2,by=cy-q*0.707-9;mapBox(c,bx,by,bw,18);txt(c,s,bx+bw/2,by+9,14,C.w,"c");}
 drawOwnshipMap(c,cx,cy,0,true);
 for(const t of trafficTargets().reverse()){const b=(brgTo(S,t)-S.hdg-90)*Math.PI/180,q=Math.min(t.nm/far,1)*r;
  if(t.nm<=far||t.kind==="TA")drawTarget(c,cx+Math.cos(b)*q,cy+Math.sin(b)*q,t,S.hdg,false,t.nm>far?b:null,w>400&&flightIds());}
 const mode={OPERATE:"OPERATING"}[S.mfd.trafficMode]||S.mfd.trafficMode,m=S.mfd.trafficAlt||"UNREST";
 const bw=w>400?138:112,bh=w>400?30:19;
 [mode,m==="UNREST"?"UNRESTRICTED":m].forEach((s,i)=>{mapBox(c,x+1,y+1+i*bh,bw,bh);txt(c,s,x+1+bw/2,y+1+(i+.5)*bh,w>400?14:12,C.cyn,"c");});
 mapBox(c,x+w-88,y+1,87,25);txt(c,"HDG UP",x+w-44,y+14,14,C.w,"c");
 if(S.mfd.trafficMode!=="OPERATE")txt(c,mode,cx,cy+34,17,C.w,"c");
 const ny=y+2*bh+(w>400?36:22);c.save();c.translate(x+22,ny);c.rotate(-S.hdg*Math.PI/180);poly(c,[[0,-16],[12,14],[0,7],[-12,14]],"#A0A0A0",C.w,1);c.restore();
 txt(c,"N",x+22,ny+1,12,C.blk,"c");
 c.restore();}
/* ---- Stormscope strikes, by age [guide Table 6-13]: bolt, small bolt, cross,
   small cross, gone after 3 minutes. Not below a 25 NM range, nor past 200 NM
   [p. 370]. Sample strikes, at the sample lightning's places. ---- */
function drawStrikes(c,cx,cy,scale,rot,clip,rangeNm){
 if(rangeNm<25||S.mfd.strmCleared||S.declutterLevel===3)return;
 WX.ltng.forEach((p,i)=>{if(distNm(S,p)>200)return;const[x,y]=proj(p,cx,cy,scale,rot),age=(S.time+i*37)%180;
  if(x<clip[0]||x>clip[0]+clip[2]||y<clip[1]||y>clip[1]+clip[3])return;
  if(age<60){const k=age<6?1.3:0.9;poly(c,[[2,-9],[-6,2],[-1,2],[-3,9],[6,-2],[1,-2],[5,-9]].map(([u,v])=>[x+u*k,y+v*k]),C.yel,C.blk,1);}
  else{const r=age<120?6:3;rect(c,x-r-1,y-2,2*r+2,4,C.blk);rect(c,x-2,y-r-1,4,2*r+2,C.blk);rect(c,x-r,y-1,2*r,2,C.yel);rect(c,x-1,y-r,2,2*r,C.yel);}});}
// Group box type88: black fill, white border, title straddling top edge
function gbox(c,x,y,w,h,title){rect(c,x,y,w,h,C.blk,C.w);
 if(title){const tw=txtW(c,title,14);rect(c,x+6,y-9,tw+10,18,C.blk);txt(c,title,x+10,y,14,C.w);}}
// Prototype lab/val anchors are baselines: cap-ink centres y-6 (cap12) /
// y-7.5 (cap15) — measured ink rows proto vs app (+8px app error before).
function lab(c,s,x,y){txt(c,s,x,y-6,14,C.w);}
function val(c,s,x,y,align){txt(c,s,x,y-8,17,C.cyn,align);}
// A published altitude, small: a line above "at or below", below "at or above", both "at"; slanted when compensated [guide Fig 5-102]
function altRef(c,a,x,y,col){ const s=altShown(a.v),m=/^(.*?)(FT|M)?$/.exec(s),w1=txtW(c,m[1],14),w=w1+(m[2]?txtW(c,m[2],12)+1:0),x0=x-w;
 if(a.comp)slant(c,m[1],x0,y,14,col);else txt(c,m[1],x0,y,14,col); if(m[2])txt(c,m[2],x0+w1+1,y+1,12,col);
 if(a.how&&a.how!=="+")rect(c,x0-2,y-10,w+4,1.2,col); if(a.how&&a.how!=="-")rect(c,x0-2,y+9,w+4,1.2,col); }
// The report for a waypoint: its own, or the nearest within 50 NM [how near is U], with where it is from [guide p. 308]
function metarFor(id){ const w=wpt(id); if(!w||w.lat==null||["ALT","INT","MAN"].includes(w.kind))return null; const own=wxMetar(id); if(own)return{m:own}; let b=null,d=50;
 for(const k in WX.metars){const a=wpt(k);if(!a||a.kind!=="APT")continue;const n=distNm(w,a);if(n<d&&wxMetar(k)){d=n;b=a;}} if(!b)return null;
 const dir=["N","NE","E","SE","S","SW","W","NW"][Math.round(wrap360(brgTo(w,b)+S.magvar)/45)%8]; return{m:wxMetar(b.id),from:b.id+" "+Math.round(d)+"NM "+dir+" of "+identOf(id)}; }
function drawFPL(c){ if(S.awy&&S.awy.unit==="MFD")return drawAirwayPage(c);
 // VIEW stateful: WIDE = full-width table (wide view stream f9de0 approx),
 // NARROW = map + table; columns LEG-LEG or CUM [E softkey positions]
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 const wide=S.mfd.fplView==="WIDE",bx=wide?9:447,bw=wide?855:420,mb=wide?[0,315,440,371]:[0,0,440,686];
 {c.save();c.beginPath();c.rect(...mb);c.clip(); // the map goes under the list in the wide view [guide Fig 5-87]
  const cx=wide?220:180,cy=wide?505:470,scale=mb[3]/Math.max(RANGE_STEPS[S.mfd.rangeIdx]||20,0.1);
  drawTerrain(c,...mb,cx,cy,scale,rotForOrient());drawAirspace(c,cx,cy,scale,rotForOrient(),mb);
  const names=drawAirways(c,cx,cy,scale,rotForOrient(),mb,RANGE_STEPS[S.mfd.rangeIdx]||20);
  drawMapSymbols(c,cx,cy,scale,mb,[...names,[mb[2]-98,mb[1],mb[2],mb[1]+28],[mb[2]-80,658,mb[2],686]]);drawAirspaceLabels(c);
  drawWxOverlay(c,cx,cy,scale,rotForOrient(),mb,wxProducts());
  drawOwnMarks(c,cx+S.mfd.panX,cy+S.mfd.panY,scale,{ring:686/4,k:S.mfd.rangeIdx,arc:true});if(windShown())drawWindVector(c,mb[2]-96,mb[1]+1);
  drawOwnshipMap(c,cx+S.mfd.panX,cy+S.mfd.panY,S.hdg+S.magvar-rotForOrient());
  if(ptrOn()){const x=cx+S.mfd.ptr[0],y=cy+S.mfd.ptr[1],{on}=ptrSpot();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])LN(c,x+a*10,y+b*10,x+a*25,y+b*25,C.w,1);if(on){rect(c,x+14,y-34,txtW(c,on.id,17)+8,22,C.cyn);txt(c,on.id,x+18,y-23,17,C.blk);}}
  drawNoGps(c,mb[0]+mb[2]/2,mb[1]+mb[3]/2,20);mapTags(c,...mb,S.mfd.rangeIdx,mb[3]/(RANGE_STEPS[S.mfd.rangeIdx]||20));c.restore();rect(c,...mb,null,C.w);
  drawWxAges(c,wxProducts(),mb[2]-1,mb[1]+28);drawTfrBox(c,mb[0],mb[1]);}
 const bh=wide?276:401,vis=wide?6:10;gbox(c,bx,24,bw,bh,"ACTIVE FLIGHT PLAN");
 {const L=aprLoaded();const s=fplTitle(),on=S.mfd.cursorOn&&S.fplHead==="NAME"&&!S.vnv.edit;if(!numDraw(c,"name",bx+39,48)){if(on)rect(c,bx+36,38,txtW(c,s,17)+6,20,C.cyn);txt(c,s,bx+39,48,17,on?C.blk:C.cyn);}}
 const cxD=wide?250:bx+bw*0.54,cxDis=wide?330:bx+bw*0.72,
       cxAlt=wide?450:bx+bw-12,cxFuel=602,cxEte=682,cxEta=785,cxBrg=852;
 txt(c,"DTK",cxD,97,14,C.w,"c");
 const cum=S.mfd.fplCols==="CUM";if(cum)txt(c,"CUM",cxDis,82,14,C.w,"c");txt(c,"DIS",cxDis,97,14,C.w,"c"); // [guide Fig 5-86]
 txt(c,"ALT",wide?419:cxAlt-14,97,14,C.w,"c");
 if(wide){txt(c,"FUEL",560,82,14,C.w,"c");txt(c,"REM",560,97,14,C.w,"c");txt(c,"ETE",661,97,14,C.w,"c");txt(c,"ETA",755,97,14,C.w,"c");txt(c,"BRG",835,97,14,C.w,"c");} // [guide Fig 5-87]
 LN(c,bx,106,bx+bw,106,C.w,1);
 {const rows=fplRows(),to=legTo(); // scroll window keeps cursor/active visible
  const cur=S.mfd.cursorOn&&S.fplHead!=="NAME"?fplAt():Math.max(0,rows.findIndex(r=>r.idx===to)),off=clamp(cur-vis+3,0,Math.max(rows.length-vis,0)),path=S.vnv.active?vnvPath():[],at=ri=>120+30*ri;
  c.save();c.beginPath();c.rect(bx,107,bw,bh-85);c.clip();
  // One field of a row: cyan, or black on cyan under the cursor
  const cell=(s,x,y,o)=>{o=o||{};const pix=o.pix||17,tw=txtW(c,s,pix),x0=o.align==="r"?x-tw:o.align==="c"?x-tw/2:x;
   if(o.on)rect(c,x0-3,y-10,Math.max(o.w||0,tw+6),20,C.cyn);txt(c,s,x0,y,pix,o.on?C.blk:o.col||C.cyn);return tw;};
  const row=(r,ri)=>{const y=at(ri),on=S.mfd.cursorOn&&!S.vnv.edit&&S.fplHead!=="NAME"&&off+ri===cur;
   if(r.type==="header"){{let x=bx+30;titleParts(r.label).forEach((s,k)=>{x+=cell(s,x,y+(k===1?1.5:0),{on,col:C.w,pix:k===1?14:17})+(k?8:0);});}return;}
   if(r.type==="hold"){const pt=r.pt!=null,now=S.hold&&S.hold.active&&S.hold.idx===r.of;cell(pt?r.label:"HOLD",bx+48,y,{on});cell(navAng((r.course)),cxD,y,{align:"c"});cell(now?U.dis(distNm(S,wpt(S.hold.fix)||S)):r.mode==="DIST"?U.dis(r.len):holdTime(r.len),cxDis,y,{align:"c"});return;}
   const x=bx+38+9*(r.ind||0);
   if(r.type==="blank"){cell("_____",x,y,{on,w:100});return;}
   const i=r.idx,st=legShown(r),[id0,ofs]=idParts(r.id),dial=k=>on&&S.num&&S.num.key===k,lit=on&&!S.fplAlt&&!dial("atk");let tw=cell(id0+(ptkAt(i)?"-p":""),x,y,{on:lit,w:100});if(ofs)tw+=5+cell(ofs,x+tw+5,y+1.5,{pix:14,on:lit});
   if(on&&numDraw(c,"atk",x+tw+12,y));
   if(legRole(i))txt(c,legRole(i),x+7+tw,y+1.5,14,on&&!S.fplAlt?C.blk:C.w);
   {const q=metarFor(r.id);if(q){const X=bx+(wide?170:158),col=WX_CAT_COL[q.m.cat]||WX_CAT_COL.UNKNOWN;LN(c,X-1,y-7,X+13,y-7,"#A0A4A6",1);poly(c,[[X,y-7],[X+11,y-7],[X+5.5,y+8]],q.from?"#101414":col,q.from?col:C.blk,q.from?2:1);}} // solid its own report, hollow one near [guide p. 308]
   if(i>0){const w=wpt(r.id)||{};if(w.hdg)txt(c,"hdg",cxD-32,y+1.5,14,C.w,"r"); // a heading [DA62 guide p. 210]
    cell(st&&st.dtk!=null?navAng((st.dtk)):"___°",cxD,y,{align:"c"});
    if(!(dial("alt")&&S.num.tpl===".~"))cell(st&&w.kind!=="MAN"?U.dis(S.mfd.fplCols==="CUM"?st.cum:st.dis):"____NM",cxDis,y,{align:"c"});} // MSL or AGL is asked there
   if(wide&&i>0){const ete=st?st.eteAll:0,ff=S.engine.ff,gal=st?Math.max(0,(S.engine.galRem??60)-ete*ff):0,go=st&&S.gs>5,mm=h=>{const s=Math.round(h*3600),p=n=>String(n).padStart(2,"0");return s>=3600?Math.floor(s/3600)+":"+p(Math.floor(s%3600/60)):p(Math.floor(s/60))+":"+p(s%60);}; // fuel and arrival are at the waypoint, the time is the leg's
    cell((go?U.fuel(gal)+"/"+(ff>.5?Math.floor(gal/ff)+":"+String(Math.floor(gal/ff%1*60)).padStart(2,"0"):"__:__"):"____GAL/__:__").replace("GAL","GL"),cxFuel,y,{align:"r"}); // gallons and hours left [guide Fig 5-87]
    cell(go?mm(cum?ete:st.ete):"__:__",cxEte,y,{align:"r"});
    const k=clockStrings(new Date(Date.now()+ete*3600000));cell(go?k.time:"__:__"+k.time.replace(/^[\d:]+/,""),cxEta,y,{align:"r"});
    cell(st?navAng((brgTo({lat:S.lat,lon:S.lon},wpt(r.id)))):"___°",cxBrg,y,{align:"r"});}
   // Altitudes: cyan gives vertical guidance, small as published, white is for reference [guide Table 5-8]
   const la=holdingAt(i)?null:vnvShown(i,path),al="r";if(i===0&&!la&&!(on&&S.fplAlt))return; // none where it starts [guide Fig 5-56]
   if(on&&S.fplAlt&&numDraw(c,"alt",cxAlt,y,al));else if(la&&la.small&&!(on&&S.fplAlt))altRef(c,la,cxAlt,y,la.dim?"#008080":la.used?C.cyn:C.w);else if(la||on&&S.fplAlt||legRole(i)!=="map")cell(la?altShown(la.v):"_____FT",cxAlt,y,{align:al,on:on&&S.fplAlt,pix:la&&la.small?14:17,col:la&&la.dim?"#008080":la&&!la.used?C.w:C.cyn});};
  rows.slice(off,off+vis+1).forEach(row);
  // Active leg: an arrow from the last waypoint to the next; direct-to and vectors to final have no start
  const inHold=S.hold&&S.hold.active,y=i=>{const k=rows.findIndex(r=>inHold&&i===to?r.type==="hold"&&r.of===i:r.idx===i);return k<0?null:at(k-off);},b=y(to),lone=S.directTo||S.proc.vtf||S.hold&&S.hold.active,a=lone?null:y(to-1),ax=bx+10;
  if(to>=0&&b!=null){if(a!=null){rect(c,ax,a-2,14,4,C.mag);rect(c,ax,a-2,4,b-a+4,C.mag);}
   rect(c,ax,b-2,9,4,C.mag);poly(c,[[ax+16,b],[ax+8,b-6],[ax+8,b+6]],C.mag);}
  c.restore();
  if(rows.length>vis){const h=bh-103,t=Math.max(20,h*vis/rows.length);rect(c,bx+bw-7,114,4,h,"#606060");rect(c,bx+bw-7,114+(h-t)*off/Math.max(rows.length-vis,1),4,t,"#C0C0C0");}}
 // [guide Fig 5-92, 5-136]: dashes until there is an altitude to go down to
 const vy=wide?324:449;
 {const bx=447,bw=420;gbox(c,bx,vy,bw,104,"CURRENT VNV PROFILE");const v=S.vnv,vc=v.active?vnvCalc():null,on=vc&&vc.on&&!vc.far,mm=h=>{const s=Math.round(h*3600),p=n=>String(n).padStart(2,"0");return s>=3600?Math.floor(s/3600)+":"+p(Math.floor(s%3600/60)):p(Math.floor(s/60))+":"+p(s%60);};
  const y1=vy+28,y2=vy+56,y3=vy+84,put=(s,x,y,o)=>{const m=/^(.*?)(FPM|FT|NM)$/.exec(s),a=m?m[1]:s,u=m?m[2]:"",wa=txtW(c,a,17);if(o)rect(c,x-3,y-10,wa+txtW(c,u,14)+6,20,C.cyn);txt(c,a,x,y,17,o?C.blk:C.cyn);if(u)txt(c,u,x+wa+1,y+1.5,14,o?C.blk:C.cyn);return x+wa+txtW(c,u,14);};
  const lab=(s,x,y)=>txt(c,s,x,y,17,C.w),x2=bx+150,x3=bx+292;
  lab("ACT VNV WPT",bx+10,y1);let x=put(vc?altShown(vc.alt):"_____FT",bx+130,y1);txt(c,"at",x+9,y1+1.5,14,C.w);x=put(vc?vc.wpt:"__________",x+32,y1);if(vc&&v.wpt===vc.wpt&&v.offset)put("-"+v.offset+"NM",x+5,y1);
  lab("VS TGT",bx+10,y2);if(!numDraw(c,"vs",bx+82,y2))put(vc?U.vs(vc.vsTgt):"_____FPM",bx+82,y2,v.edit&&v.field===0);
  lab("FPA",x2+40,y2);if(!numDraw(c,"fpa",x2+80,y2))put(vc?"-"+vc.fpa.toFixed(1)+"°":"____°",x2+80,y2,v.edit&&v.field===1);
  lab("VS REQ",bx+10,y3);put(on?U.vs(vc.vsReq):"_____FPM",bx+82,y3);
  lab("V DEV",x2+22,y3);put(on?U.alt(vc.vdev):"_____FT",x2+80,y3);
  const down=vc&&vc.on&&vc.down;lab(down?"BOD":"TOD",x3+18,y3);put(vc&&vc.altDiff>50?mm(down?vc.timeToBod:Math.max(0,vc.timeToTod)):"__:__",x3+60,y3);
  // Its METAR, for the airport the cursor is on [guide Fig 5-62]
  gbox(c,bx,vy+118,bw,91,"SELECTED WAYPOINT WEATHER");const sel=S.mfd.cursorOn&&S.fplHead==null&&metarFor(S.fpl[S.fplCursor]);
  if(sel&&sel.m.raw){let l="",yy=vy+144;for(const t of (sel.m.raw.replace(/^(METAR|SPECI) /,"")+(sel.from?" Reporting from: "+sel.from:"")+" ").split(" ")){if(!t||txtW(c,l+" "+t,14)>bw-22){if(yy<vy+205)txt(c,l,bx+10,yy,14,C.cyn);l=t;yy+=18;}else l=l?l+" "+t:t;}}
  fplFoot(c);}
 c.restore();
}
const fplFoot=c=>txt(c,'Press the "FPL" key to view the previous page',657,675,14,C.w,"c");
// Flight Plan Catalog and Stored Flight Plan pages [guide Fig 5-58, 5-61, 5-77]
function drawFPLCat(c){ if(S.awy&&S.awy.unit==="MFD")return drawAirwayPage(c); const m=S.mfd,p=catPlan(),V=planView(p);
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 procMapPreview(c,0,0,440,686,V.pts,null,{airways:V.airways});
 if(m.catEdit&&p){ const rows=V.rows,vis=10,off=clamp(m.catRow-vis+2,0,Math.max(rows.length-vis,0)),bx=447;gbox(c,bx,24,420,401,"STORED FLIGHT PLAN");
  txt(c,String(m.catCursor+1).padStart(2,"0"),bx+12,48,17,C.cyn);{const s=planName(p),on=m.cursorOn&&m.catRow<0;if(!numDraw(c,"name",bx+53,48)){if(on)rect(c,bx+50,38,txtW(c,s,17)+6,20,C.cyn);txt(c,s,bx+53,48,17,on?C.blk:C.cyn);}}
  txt(c,"DTK",674,97,14,C.w,"c");txt(c,"DIS",749,97,14,C.w,"c");txt(c,"ALT",841,97,14,C.w,"c");LN(c,bx,106,867,106,C.w,1);
  rows.slice(off,off+vis).forEach((r,k)=>{const y=122+30*k,on=m.cursorOn&&off+k===m.catRow,x=bx+(r.type==="header"?30:r.type==="hold"?48:38+9*(r.ind||0));
   if(r.type==="header"){let w=0;const parts=titleParts(r.label);for(const[i,t]of parts.entries())w+=txtW(c,t,i===1?14:17)+(i===1?8:0);if(on)rect(c,x-3,y-10,w+4,20,C.w);let px=x;parts.forEach((t,i)=>{txt(c,t,px,y+(i===1?1.5:0),i===1?14:17,on?C.blk:C.w);px+=txtW(c,t,i===1?14:17)+(i===1?8:0);});return;}
   const id=r.type==="hold"?"HOLD":r.type==="blank"?"_____":r.id;if(on)rect(c,x-3,y-10,100,20,C.cyn);txt(c,id,x,y,17,on?C.blk:C.cyn);
   if(r.role)txt(c,r.role,x+7+txtW(c,id,17),y+1.5,14,on?C.blk:C.w);if(r.type!=="wpt")return;
   if(r.idx){txt(c,r.dtk!=null?navAng((r.dtk)):"___°",674,y,17,C.cyn,"c");txt(c,U.dis(r.dis),783,y,17,C.cyn,"r");}
   if(r.alt!=null&&!r.own)altRef(c,{v:r.alt,how:r.how},855,y,C.w);else if(r.alt!=null)txt(c,altShown(r.alt),855,y,17,C.cyn,"r");else if(r.idx)txt(c,"_____FT",855,y,17,C.cyn,"r");});
  winScroll(c,118,412,off,vis,rows.length,860); }
 else{ gbox(c,447,24,420,44,"FLIGHT PLAN CATALOG");lab(c,"USED",459,54);txt(c,String(catUsed()),524,48,17,C.cyn);lab(c,"EMPTY",656,54);txt(c,String(99-catUsed()),728,48,17,C.cyn);
  gbox(c,447,92,420,376,"FLIGHT PLAN LIST");
  const n=12,off=clamp(m.catCursor-n+2,0,99-n);
  for(let k=0;k<n;k++){const i=off+k,x=m.catalog[i],y=116+30*k,on=m.cursorOn&&i===m.catCursor;
   if(on)rect(c,497,y-10,200,20,C.cyn);txt(c,String(i+1),460,y,17,C.cyn);txt(c,x?planName(x):"_____ / _____",500,y,17,on?C.blk:C.cyn);}
  winScroll(c,106,454,off,n,99,859);
  gbox(c,447,492,420,136,"FLIGHT PLAN INFO");const esa=V.pts.length>1?moraFt(alongWay(V.pts)):null;
  [["DEPARTURE",p&&p.legs[0]||"_____"],["DESTINATION",p&&(p.APR?p.APR.apt:p.legs.length>1&&p.legs[p.legs.length-1])||"_____"],["TOTAL DISTANCE",V.pts.length>1?U.dis(V.dis):"____NM"],["ENROUTE SAFE ALT",esa==null?"_____FT":U.alt(esa)]] // [guide Fig 5-77], as on the Trip Planning page
   .forEach(([l,v],i)=>{lab(c,l,460,520+30*i);txt(c,v,648,514+30*i,17,C.cyn);}); }
 fplFoot(c);c.restore();}
// Select Airway Page [guide Fig 5-64, 5-65, 5-115]
// A framed prompt: LOAD?, ACTIVATE?, HOLD? [guide Fig 5-51, 5-89]
function fmsBtn(c,s,x,y,on,align="c"){ const tw=txtW(c,s,17),x0=align==="l"?x:align==="r"?x-tw:x-tw/2;rect(c,x0-9,y-16,tw+18,32,C.blk,"#A0A0A0");if(on)rect(c,x0-2,y-10,tw+4,20,C.cyn);txt(c,s,x0,y,17,on?C.blk:C.cyn); }
const titleParts=s=>s.split(/(?<=RNAV .*\w)(GPS)(?: |$)/).filter(Boolean); // "RNAV 35R", "GPS", "LPV" [guide Fig 5-98]
function drawAirwayPage(c){ const w=S.awy,seq=airwayFixes(w.list[w.ai],w.entry,w.exits[w.ei])||[],pts=seq.map(id=>wpt(id));
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");procMapPreview(c,0,0,588,686,pts,null,{airways:[{id:w.list[w.ai],pts}]});
 const box=(t,y,s,f)=>{gbox(c,597,y,270,44,t);if(w.field===f)rect(c,601,y+13,262,20,C.cyn);txt(c,s,604,y+23,17,w.field===f?C.blk:C.cyn);};
 box("ENTRY",24,w.entry,-1);box("AIRWAY",92,w.list[w.ai],0);box("EXIT",160,w.exits[w.ei],1);
 gbox(c,597,228,270,380,"SEQUENCE");
 const n=12,s=Math.max(0,seq.length-n); // from the entry [guide Fig 5-117]
 seq.slice(s).forEach((id,k)=>{const i=s+k,y=258+29*k;val(c,id,604,y+8);if(!i)return;
  val(c,navAng((brgTo(pts[i-1],pts[i]))),775,y+8,"r");val(c,U.dis(distNm(pts[i-1],pts[i])),860,y+8,"r");});
 fmsBtn(c,"LOAD?",732,643,w.field===2);
 if(w.field<2){const l=w.field?w.exits:w.list,i=w.field?w.ei:w.ai,vis=Math.min(l.length,12),o=clamp(i-6,0,l.length-vis),y=w.field?204:136,h=22*vis+22;
  raised(c,606,y,112,h);rect(c,614,y+7,96,h-14,C.blk,C.w);
  l.slice(o,o+vis).forEach((id,k)=>{const on=o+k===i,yy=y+22+22*k;if(on)rect(c,618,yy-10,88,20,C.cyn);
   txt(c,id,621,yy,17,on?C.blk:id===w.entry&&w.field?"#808080":C.cyn);});}
 c.restore();}
// Waypoint Information window [guide Fig 5-31, 5-113], its lists [Fig 5-53] and the duplicates [Fig 5-32]
const WPT_KIND_NAME={APT:"AIRPORT",FIX:"INT",USER:"USER"};
function drawWptEntry(c){ const e=S.wpe,q=wpeMatch(),own={lat:S.lat,lon:S.lon}; if(e.dup)return drawWptDups(c,e,q);
 if(e.use==="DTO"){drawDtoWindow(c,q||{id:"",name:"",none:true});if(e.tab!=null){c.save();c.translate(151+577,56);wpeList(c,e,26,86);c.restore();}return;} // its identifier is entered in the window itself [guide p. 190]
 c.save();c.translate(151+577,56);raised(c,0,0,296,686);txt(c,"WAYPOINT INFORMATION",148,20,17,C.w,"c");
 gbox(c,19,44,256,104,"IDENT, FACILITY, CITY");wpeText(c,e,q,26,68,17);if(q)drawMapSymbol(c,q,233,71,1);if(q||e.fac!=null&&!e.city)facText(c,e,q,26,98,22);else txt(c,wptNone(20),26,98,17,C.cyn);if(q&&q.city||e.city)cityText(c,e,q,26,128,22);else txt(c,wptNone(20),26,128,17,C.cyn);
 wptMap(c,q,{x:19,y:172,w:256,h:321,k:RANGE_STEPS.indexOf(15)});rect(c,37,163,42,18,C.blk);txt(c,"MAP",41,172,14,C.w);
 gbox(c,19,517,256,93,"LOCATION");txt(c,"BRG",26,552,14,C.w);txt(c,q?navAng((brgTo(own,q))):"___\u00b0",67,551,17,C.cyn);txt(c,"DIS",26,582,14,C.w);txt(c,q?U.dis(distNm(own,q)):"___._NM",67,581,17,C.cyn);
 txt(c,wptRegion(q),146,541,17,C.cyn);if(q){txt(c,wptLL(q.lat,"N","S",1),146,569,17,C.cyn);txt(c,wptLL(q.lon,"E","W"),146,589,17,C.cyn);}else{txt(c,"_ __\u00b0__.__'",146,569,17,C.cyn);txt(c,"____\u00b0__.__'",146,589,17,C.cyn);}
 txt(c,wpeDups(q).length>1?'Press "ENT" for dups':'Press "ENT" to accept',148,640,14,C.w,"c");
 if(e.tab!=null)wpeList(c,e,26,86);
 c.restore();}
// Where on the display it is shown isn't in the guide [U]
function drawWptDups(c,e,q){ const own={lat:S.lat,lon:S.lon},n=4,o=Math.max(0,e.dup.at-n+1); c.save();c.translate(151+201,56+44);raised(c,0,0,470,598);txt(c,"DUPLICATE WAYPOINTS",235,17,14,C.w,"c");
 gbox(c,8,40,452,44,"WAYPOINT");txt(c,q.id,20,63,17,C.cyn);gbox(c,8,105,452,158,"DUPLICATES");
 e.dup.l.slice(o,o+n).forEach((w,i)=>{const y=134+29*i,on=o+i===e.dup.at;txt(c,WPT_KIND_NAME[w.kind]||w.kind,20,y,17,C.cyn);drawMapSymbol(c,w,133,y,.85);wptVal(c,wptRegion(w),184,y,{on});});winScroll(c,130,240,o,n,e.dup.l.length,450);
 gbox(c,8,284,452,129,"INFORMATION");txt(c,q.city||wptNone(20),20,308,17,C.cyn);txt(c,wptName(q).toUpperCase(),20,337,17,C.cyn);txt(c,wptLL(q.lat,"N","S",1),20,366,17,C.cyn);txt(c,wptLL(q.lon,"E","W"),20,385,17,C.cyn);
 txt(c,navAng((brgTo(own,q))),306,366,17,C.cyn);txt(c,U.dis(distNm(own,q)),306,395,17,C.cyn);txt(c,'Press "ENT" to select duplicate or "CLR" to cancel',235,441,14,C.w,"c");c.restore(); }
const dm=(v,p,n,w)=>{const m=Math.round(Math.abs(v)*6000);return (v<0?n:p)+String(Math.floor(m/6000)).padStart(w,"0")+"°"+(m%6000/100).toFixed(2).padStart(5,"0")+"'";};
const holdSide=h=>["NORTH","NORTHEAST","EAST","SOUTHEAST","SOUTH","SOUTHWEST","WEST","NORTHWEST"][Math.round(wrap360(holdInbound(h)+180)/45)%8];
// Parallel Track and Temperature Compensation windows [guide Fig 5-80 to 5-83, 5-100, 5-101]; Closest Point of FPL has no picture [U]
function drawFplWin(c){ const w=S.fplWin,ptk=w.kind==="PTK",h=ptk?300:266,L=aprLoaded(); c.save();c.translate(151+577,56);raised(c,0,0,296,h);
 const mid=(s,y,pix=17,col=C.w)=>txt(c,s,148,y,pix,col,"c"),val=(f,s,x,y,col=C.cyn)=>{const m=/^(.*?\d)(NM|KM|FT|M)$/.exec(s)||[s,s],a=txtW(c,m[1],17),t=a+(m[2]?txtW(c,m[2],14):0),on=w.field===f;if(on)rect(c,x-t-2,y-10,t+4,20,C.cyn);txt(c,m[1],x-t,y,17,on?C.blk:col);if(m[2])txt(c,m[2],x-t+a,y+1.5,14,on?C.blk:col);return t;};
 const act=(s,y,on,off)=>{rect(c,24,y-16,248,32,C.blk,"#A0A0A0");LN(c,24,y-16,272,y-16,C.w,2);const tw=txtW(c,s,17);if(on)rect(c,148-tw/2-3,y-10,tw+6,20,off?"#008080":C.cyn);txt(c,s,148,y,17,on?C.blk:off?"#008080":C.cyn,"c");};
 if(ptk){ const on=ptkOn(),why=on?"":ptkWhy(ptkNm(w)),dim="#008080",y=68,s=w.right?"RIGHT":"LEFT";mid("PARALLEL TRACK",20);gbox(c,20,44,256,106,"OFFSET");
  txt(c,"DIRECTION",26,y,17,C.w);const t=val(0,s,256,y,on?dim:C.cyn),tri=(px,d,lit)=>poly(c,[[px,y-5],[px+7*d,y],[px,y+5]],lit?C.grn:"#505050");tri(256-t-7,-1,w.right);tri(262,1,!w.right&&!on);
  txt(c,"DISTANCE",26,98,17,C.w);val(1,U.dis(w.nm).replace(/\.0/,""),260,98,on?dim:C.cyn);act(on?"CANCEL PARALLEL TRACK?":"ACTIVATE PARALLEL TRACK?",128,w.field===2,!!why);
  gbox(c,20,174,256,76,"STATUS");if(on)mid("Parallel Track Active",198);else if(why){mid("Parallel Track Unavailable",198);mid(why,220);} }
 else if(w.kind==="COMP"&&L&&L.p){ const alt=altTarget(L.p.alt[L.faf]);mid("TEMPERATURE COMPENSATION",20);gbox(c,20,44,256,166,"TEMPERATURE");txt(c,"TEMP AT "+L.apt,26,68,17,C.w);val(0,w.temp+"\u00b0C",266,68);
  txt(c,L.faf,26,99,17,C.cyn);txt(c,"faf",33+txtW(c,L.faf,17),100.5,14,C.w);val(-1,U.alt(alt),266,99);txt(c,"COMPENSATED ALT",26,130,17,C.w);
  {const s=U.alt(Math.round(tempAlt(alt,(wpt(L.apt)||{}).elev||0,w.temp)/10)*10),m=/^(.*?)(FT|M)$/.exec(s),u=txtW(c,m[2],14);txt(c,m[2],266-u,131.5,14,C.cyn);slant(c,m[1],266-u-txtW(c,m[1],17),130,17,C.cyn);}
  act(compOn()?"CANCEL COMPENSATION?":"ACTIVATE COMPENSATION?",174,w.field===1); }
 else if(w.kind==="CPF"){ mid("CLOSEST POINT OF FPL",20);gbox(c,20,44,256,44,"REFERENCE WAYPOINT");const s=w.id||"______";if(!w.to)rect(c,24,58,txtW(c,s,17)+4,20,C.cyn);txt(c,s,26,68,17,w.to?C.cyn:C.blk);
  gbox(c,20,112,256,98,"CLOSEST POINT");const p=w.to;txt(c,p?p.id:"______",26,136,17,C.cyn);txt(c,"BRG",26,164,17,C.w);txt(c,p?navAng((p.brg)):"___\u00b0",80,164,17,C.cyn);txt(c,"DIS",150,164,17,C.w);txt(c,p?U.dis(p.dis):"____NM",266,164,17,C.cyn,"r"); }
 mid('Press "CLR" to cancel',h-28);c.restore(); }
function drawHoldAt(c){ // HOLD AT window [guide Fig 5-89, 5-90]
 const h=S.holdEdit,fix=h.here?{lat:S.lat,lon:S.lon}:wpt(h.fix);c.save();c.translate(151+577,56);rect(c,0,0,296,686,"#404040",C.w);txt(c,"HOLD AT",148,18,14,C.w,"c");
 const field=(f,s,x,y,align)=>{const tw=txtW(c,s,17),x0=align==="r"?x-tw:x,on=h.field===f;if(on)rect(c,x0-2,y-10,tw+4,20,C.cyn);txt(c,s,x0,y,17,on?C.blk:C.cyn);};
 // One of two: the small arrow points to the other [guide Fig 5-89]
 const pick=(f,s,first,x,y)=>{field(f,s,x,y,"r");const w=txtW(c,s,17),tri=(px,d,on)=>poly(c,[[px,y-5],[px+7*d,y],[px,y+5]],on?C.grn:"#606060");tri(x-w-6,-1,!first);tri(x+6,1,first);};
 gbox(c,19,47,256,72,"DIRECTION, COURSE");txt(c,"HOLD "+holdSide(h)+" OF",26,70,14,C.w);txt(c,h.fix,264,70,17,C.w,"r");
 txt(c,"COURSE",26,101,14,C.w);if(!numDraw(c,"hcrs",96,101))field(0,String(h.course).padStart(3,"0")+"\u00b0",96,101);pick(1,h.dir,h.dir==="INBOUND",256,101);
 gbox(c,19,143,256,40,"LEG TIME, DISTANCE");txt(c,"LEG",26,166,14,C.w);pick(2,h.mode,h.mode==="TIME",150,166);if(!numDraw(c,"hlen",264,166,"r"))field(3,h.mode==="TIME"?holdTime(h.len).replace(/^0/,""):U.dis(h.len),264,166,"r");
 gbox(c,19,207,256,40,"TURNS");txt(c,"TURN DIRECTION",26,230,14,C.w);pick(4,h.turn,h.turn==="RIGHT",256,230);
 gbox(c,19,271,256,246,"MAP");
 if(fix){const gs=Math.max(S.gs||110,60),r=gs/3600/(3*Math.PI/180),len=h.mode==="DIST"?h.len:h.len*gs/60,inb=holdInbound(h),mid=destPt(destPt(fix,inb+180,len/2),inb+(h.turn==="RIGHT"?90:-90),r);let k=RANGE_STEPS.findIndex(R=>R>=228*(len+2*r)/170); // the whole hold, in the middle of its map
  procMapPreview(c,24,283,246,228,[fix],mid,{k:k<0?RANGE_STEPS.length-1:Math.max(k,8),over:(cx,cy,sc)=>drawHoldTrack(c,h,...proj(fix,cx,cy,sc,rotForOrient()),sc,rotForOrient())});}
 gbox(c,19,541,256,40,"EXPECT FURTHER CLEARANCE");txt(c,"EFC TIME",26,564,14,C.w);if(!numDraw(c,"hefc",264,564,"r"))field(5,(h.efc?h.efc.slice(0,2)+":"+h.efc.slice(2):"__:__")+"UTC",264,564,"r");
 fmsBtn(c,h.here||h.dto?"ACTIVATE?":"LOAD?",260,620,h.field===6,"r");
 c.restore();}
// The identifier as entered so far: the place being changed highlighted, the rest filled in by the unit
function wpeText(c,e,q,x,y,pix){ const s=identOf((q&&q.id)||e.text).padEnd(6,"_").slice(0,6);let px=x;
 [...s].forEach((ch,i)=>{const cw=txtW(c,"0",pix),on=e.tab==null&&e.fac==null&&(i===e.pos||!e.text&&!q);if(on)rect(c,px-1,y-10,cw+1,20,C.cyn);txt(c,ch,px,y,pix,on?C.blk:C.cyn);px+=cw;});}
const NO_DIS=()=>"____"+U.dis(0).replace(/[\d.]/g,"");
// The city likewise
function cityText(c,e,q,x,y,n,on){ const typed=e&&e.city; facText(c,typed?{...e,city:false}:null,{id:"-",name:q&&q.city||""},x,y,n,on&&!e); }
// The facility's name, or what is entered of it so far; blank, a line of dashes [guide Fig 5-31]
function facText(c,e,q,x,y,n,on){ const typed=e&&e.fac!=null&&!e.city,s=((q&&q.name||"").toUpperCase()||(typed?e.fac:"")||(q&&q.id?"":"_".repeat(21))).slice(0,n); if(typed)rect(c,x+txtW(c,s.slice(0,e.fpos),17)-1,y-10,txtW(c,"0",17)+1,20,C.cyn);
 if(on&&!e)rect(c,x-2,y-10,txtW(c,s,17)+4,20,C.cyn); txt(c,s,x,y,17,on&&!e?C.blk:C.cyn); if(typed)txt(c,s[e.fpos]||"_",x+txtW(c,s.slice(0,e.fpos),17),y,17,C.blk); }
function wpeList(c,e,x,y){ const tabs=wpeTabs(),[name,l]=tabs[e.tab],vis=4,off=clamp(e.row-vis+1,0,Math.max(l.length-vis,0)),wd=133,h=167,m=x+wd/2;
 raised(c,x,y,wd,h);rect(c,x+8,y+8,wd-16,h-16,C.blk);rect(c,x+11,y+11,wd-22,h-22,null,C.w);
 for(const d of [-1,1])poly(c,[[m+d*46,y+31],[m+d*38,y+23],[m+d*38,y+39]],tabs[e.tab+d]?C.grn:"#505050");
 if(e.row<0)rect(c,m-34,y+21,68,20,C.cyn);txt(c,name,m,y+31,17,e.row<0?C.blk:C.cyn,"c");rect(c,x+16,y+49,wd-32,1.5,C.w);
 l.slice(off,off+vis).forEach((id,k)=>{const on=off+k===e.row,yy=y+70+22*k;if(on)rect(c,x+15,yy-10,txtW(c,id,17)+4,20,C.cyn);txt(c,id,x+17,yy,17,on?C.blk:C.cyn);});
 winScroll(c,y+66,y+140,off,vis,l.length,x+wd-24);}
// A question or a notice over the page [guide p. 214-216, 222]
function drawFmsAsk(c,x,y,w){ const q=S.fmsAsk,lines=[];let l="";
 for(const t of q.text.split(" ")){if(l&&txtW(c,l+" "+t,17)>w-36){lines.push(l);l="";}l=l?l+" "+t:t;} lines.push(l); if(q.name!=null)lines.push("");
 const h=70+22*lines.length;y-=h/2;raised(c,x,y,w,h);rect(c,x+8,y+8,w-16,h-16,C.blk,C.w);
 lines.forEach((s,i)=>{const[a,b]=s.split("\u2192");if(b==null)return txt(c,s,x+w/2,y+30+22*i,17,C.w,"c"); // the leg to be flown, its arrow magenta [guide Fig 5-85]
  const ar=txtW(c,"\u2192",17);let px=x+w/2-txtW(c,s,17)/2;for(const[t,col]of[[a,C.w],["\u2192",C.mag],[b,C.w]]){txt(c,t,px,y+30+22*i,17,col);px+=txtW(c,t,17);}});
 if(q.name!=null){const s=q.name+".fpl",yy=y+30+22*(lines.length-1);if(!numDraw(c,"name",x+w/2,yy,"c")){const tw=txtW(c,s,17);if(q.onName)rect(c,x+w/2-tw/2-3,yy-10,tw+6,20,C.cyn);txt(c,s,x+w/2,yy,17,q.onName?C.blk:C.cyn,"c");}} // [guide Fig 5-60]
 const by=y+h-28;LN(c,x+16,by-17,x+w-16,by-17,"#808080",1);
 if(q.note){const tw=txtW(c,"OK",17);rect(c,x+w/2-tw/2-3,by-10,tw+6,20,C.cyn);return txt(c,"OK",x+w/2,by,17,C.blk,"c");} // [guide Fig 5-62]
 [[q.ok,.27,!q.no&&!q.onName],[q.other?q.other[0]:"CANCEL",.75,q.no]].forEach(([s,f,on])=>{const cx=x+w*f,tw=txtW(c,s,17);if(on)rect(c,cx-tw/2-3,by-10,tw+6,20,C.cyn);txt(c,s,cx,by,17,on?C.blk:C.w,"c");});
 txt(c,"or",x+w*.51,by,14,C.w,"c");}
function drawDtoWindow(c,q){ const w=q||wpt(S.dtoWin.id)||{id:"_____",name:"",none:true},D=S.dtoWin;
 // Right-side panel canvas abs x728 w296 [E navmap-geometry s6 panel
 // canvas 0x100a6e70(page,728,0,296,686); guide Fig 5-49 DTO window
 // right, full height]. Stream coords are window-local, NOT left panel.
 c.save();c.translate(151+577,56);
 rect(c,0,0,296,686,"#404040",C.w);
 txt(c,"DIRECT TO",148,19,14,C.w,"c");
 const own={lat:S.lat,lon:S.lon},dis=w.none?0:distNm(own,w),brg=w.none?0:brgTo(own,w);
 const field=(s,x,y,on,align)=>{const tw=txtW(c,s,17),x0=align==="r"?x-tw:x;if(on)rect(c,x0-3,y-18,tw+6,20,C.cyn);txt(c,s,x0,y-8,17,on?C.blk:C.cyn);};
 // The fields of guide Fig 5-51, top to bottom
 gbox(c,19,47,256,100,"IDENT, FACILITY, CITY");if(S.wpe&&S.wpe.use==="DTO"&&S.wpe.unit==="MFD")wpeText(c,S.wpe,q&&!q.none?q:null,26,69,17);else field(w.id,26,77,D.stage==="edit");if(!w.none)drawMapSymbol(c,w,112,69,.85);facText(c,S.wpe&&S.wpe.use==="DTO"&&S.wpe.unit==="MFD"?S.wpe:null,w,26,100,22,D.stage==="fac");cityText(c,S.wpe&&S.wpe.use==="DTO"&&S.wpe.unit==="MFD"?S.wpe:null,w.none?null:w,26,131,22,D.stage==="city");if(!w.none)txt(c,wptRegion(w).replace(/_/g,""),132,69,17,C.cyn); // the region beside the symbol
 gbox(c,19,172,256,44,"VNV");if(!numDraw(c,"dalt",26,196))field(D.alt!=null?U.alt(D.alt):"_____FT",26,204,D.stage==="alt");if(!numDraw(c,"dofs",268,196,"r"))field((D.ofs||"+0")+"NM",268,204,D.stage==="ofs","r");
 gbox(c,19,241,256,232,"MAP");if(!w.none)procMapPreview(c,24,253,246,214,[w,w],w);
 gbox(c,19,498,256,44,"LOCATION");if(!w.none){lab(c,"BRG",26,530);val(c,navAng((brg)),62,530);lab(c,"DIS",132,530);val(c,U.dis(dis),169,530);}
 gbox(c,19,567,128,44,"COURSE");if(!numDraw(c,"dcrs",62,589))field(w.none?"___°":navAng((D.crs??brg)),62,597,D.stage==="crs");
 fmsBtn(c,"ACTIVATE?",164,589,D.stage==="activate","l");fmsBtn(c,"HOLD?",268,640,D.stage==="hold","r"); // [guide Fig 5-51]
 c.restore();}
// PROC — trainer layout, not invented:
// Window: stream 0xfd088 panel 296 wide placed RIGHT (field x577,
// abs x728; panel canvas 728,0,296,686 [E navmap s6]; guide Fig 5-88
// Procedures Window overlays right of FPL page). Stream x148/19 are
// window-local. Title PROCEDURES centred
// (148,28), OPTIONS box (19,47), LOADED box (19,265) w256, labels
// APPROACH:(26,295) ARRIVAL:(26,355) DEPARTURE:(26,415), footer
// 'Press the "PROC" key to view the previous page' (148,629/652).
// Options per Pilot's Guide Procedures Window. Map preview right.
// Loading: template 2 map 588x686 + panel x597 w270 boxes AIRPORT
// (597,24,270x104) / proc (597,152,270x44) / TRANSITION (597,220) /
// RUNWAY|MINIMUMS (597,288) / SEQUENCE (597,356,270x194), bottom strip
// (599,555,261x126) LOAD?/ACTIVATE [streams fe118/fe660/ff2e8, guide].
// Which way is up and the range, in boxes in the map's corners [guide Fig 5-51, 5-58, 5-61]
function mapTags(c,x,y,w,h,k,scale){ if(globalThis.__mapScales)globalThis.__mapScales.push({h,scale,nm:RANGE_STEPS[k]}); // for the harness
 const up={"N-UP":"NORTH UP","TRK-UP":"TRK UP","DTK-UP":"DTK UP","HDG-UP":"HDG UP"}[S.mfd.orient]||"",m=["",...mapRangeText(RANGE_STEPS[k]).map(String)],glass=RANGE_STEPS[k]<=3?20:0, // from top to bottom, on any map [guide p. 142]
 a=txtW(c,m[1],17),b=txtW(c,m[2].toUpperCase(),14);
 const box=(x0,y0,bw,bh)=>{rect(c,x0,y0,bw,bh,"#202020","#A0A0A0");};
 box(x+w-94,y+1,93,25);txt(c,up,x+w-47,y+14,17,C.w,"c");
 if(!m[2])return;const bw=Math.max(a+b+14+glass,68+glass);box(x+w-bw,y+h-25,bw-1,24);
 if(glass){const gx=x+w-bw+12,gy=y+h-15;LN(c,gx+3,gy+3,gx+8,gy+8,"#C08040",3);c.beginPath();c.arc(gx,gy,5,0,7);c.fillStyle="#80C0FF";c.fill();c.strokeStyle=C.w;c.lineWidth=1.5;c.stroke();} // closer than the map data is exact [guide p. 142]; from which range [I]
 txt(c,m[1],x+w-6-b,y+h-12.5,17,C.cyn,"r");txt(c,m[2].toUpperCase(),x+w-6,y+h-11,14,C.cyn,"r"); }
function procMapPreview(c,x,y,w,h,legs,at,o={}){
 // A page's own map moves with its own pointer only, not with where the Navigation Map was left
 const own1=/^(NRST|WPT)/.test(S.mfd.page)&&w>400&&!S.dtoWin&&!S.wpe,pan0=mapPan; mapPan=own1&&ptrOn()?null:{panX:0,panY:0}; try{return procMapDraw(c,x,y,w,h,legs,at,o,own1);}finally{mapPan=pan0;} }
function procMapDraw(c,x,y,w,h,legs,at,o,own1){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 // The route in the middle, in the first range that holds all of it [I]; a single waypoint in 15 NM [guide Fig 5-51]
 const way=(legs||[]).map(id=>typeof id==="string"?wpt(id):id).filter(Boolean),q0=[...way,...o.also||[]],own={lat:S.lat,lon:S.lon},mid=at||(q0.length?{lat:(Math.min(...q0.map(q=>q.lat))+Math.max(...q0.map(q=>q.lat)))/2,lon:(Math.min(...q0.map(q=>q.lon))+Math.max(...q0.map(q=>q.lon)))/2}:own);
 const tall=o.tall||h,far=Math.max(3,...q0.map(q=>distNm(mid,q))),fit=RANGE_STEPS.findIndex(r=>r>=tall*2.3*far/Math.min(w,h)),k=o.k??(at||q0.length<2?RANGE_STEPS.indexOf(15):fit<0?RANGE_STEPS.length-1:fit),scale=tall/RANGE_STEPS[k];
 let cx,cy; const still=own1&&ptrOn(); // with the pointer on the map stands still, and the airplane moves over it
 if(still){const f=S.mfd.ownMap;if(f.scale!==scale){const g=ptrGround();f.scale=scale;f.h=tall;ptrKeep(g);}cx=f.cx;cy=f.cy;}
 else{const[ox,oy]=proj(mid,0,0,scale,rotForOrient()),p=mapPan||S.mfd;cx=x+w/2-ox+p.panX;cy=y+h/2-oy+p.panY;}
 if(own1&&!still)S.mfd.ownMap={page:S.mfd.page,cx,cy,h:tall,scale,mid:[x+w/2,y+h/2],box:[x+20,y+PTR_BOX_H+12,x+w-20,y+h-30]};
 drawTerrain(c,x,y,w,h,cx,cy,scale,rotForOrient());const pan=mapPan||S.mfd;if(o.under)o.under(cx,cy,scale);else drawAirspace(c,cx,cy,scale,rotForOrient(),[x,y,w,h],0,pan.panX,pan.panY); // as every map has it [guide p. 140]
 mapRoute=at||way.length<2?null:{pts:way,airways:o.airways};
 const names=drawAirways(c,cx,cy,scale,rotForOrient(),[x,y,w,h],RANGE_STEPS[k]);
 drawMapSymbols(c,cx,cy,scale,[x,y,w,h],[...names,[x+w-98,y,x+w,y+28],[x+w-80,y+h-26,x+w,y+h]]);mapRoute=null;if(!o.under)drawAirspaceLabels(c);
 {const wp=/^WPT/.test(S.mfd.page),small=w<400;drawOwnMarks(c,...proj(S,cx,cy,scale,rotForOrient()),scale,{ring:wp||small||/^NRST/.test(S.mfd.page)?0:tall/4,k});if(!wp&&!small&&windShown())drawWindVector(c,x+w-96,y+1);}
 drawOwnshipMap(c,cx,cy,S.hdg+S.magvar-rotForOrient());
 if(o.over)o.over(cx,cy,scale);
 if(own1&&ptrOn()){drawPtrAirspace(c,cx,cy,scale,rotForOrient());drawPointer(c,cx,cy,scale,rotForOrient());}
 mapTags(c,x,y+(own1&&ptrOn()?PTR_BOX_H:0),w,h-(own1&&ptrOn()?PTR_BOX_H:0),k,scale); if(own1&&ptrOn())drawPtrBox(c,x,y,w);
 c.restore();rect(c,x,y,w,h,null,C.w);return k; }
// `look`: on the Airport Information Page, to look at only [guide p. 237-243]
function drawPROC(c,look){
 c.save();if(!look){c.translate(151,56);rect(c,0,0,873,686,"#202020");}
 const P=S.proc,L=P.loaded;
 if(P.view==="window"){
  // right panel 296 over previous page (guide Fig 5-88)
  c.restore();
  const prev=(S.mfd.prevPage&&S.mfd.prevPage!=="PROC")?S.mfd.prevPage:"NAVMAP";
  { const m=S.mfd,{page,cursorOn}=m; Object.assign(m,{page:prev,cursorOn:false}); try{drawMfdContent(c,prev);}finally{Object.assign(m,{page,cursorOn});} } // as it was, without its cursor
  c.save();c.translate(151+577,56);
  rect(c,0,0,296,686,"#404040",C.w);
  txt(c,"PROCEDURES",148,28,17,C.w,"c");
  gbox(c,19,47,256,194,"OPTIONS");
  PROC_OPTIONS.forEach((o,i)=>{const y=77+30*i,dis=procOptionDisabled(i);
   if(i===P.option)rect(c,24,y-17,txtW(c,o,14)+5,18,C.cyn);
   txt(c,o,26,y-8,14,dis?"#606060":i===P.option?C.blk:C.cyn);});
  gbox(c,19,265,256,194,"LOADED");
  // The name under its label, the airport first; nothing else is in this window [guide Fig 5-98]
  [["APPROACH:","APR"],["ARRIVAL:","ARR"],["DEPARTURE:","DEP"]].forEach(([s,k],i)=>{txt(c,s,26,289+60*i,14,C.w);if(L[k])textGps(c,procTitle(k,L[k]),26,317+60*i,C.cyn);else txt(c,"____-",26,317+60*i,17,C.cyn);});
  txt(c,'Press the "PROC" key to',148,629,14,C.w,"c");
  txt(c,"view the previous page",148,652,14,C.w,"c");
 } else {
  const kindName={APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[P.kind];
  const p=procSel(),trans=procTrans(),rwy=procRwy();
  const route=p&&P.kind!=="APR"?routeWay(P.kind,p,trans,rwy,S.procAirport):[],legs=p?P.kind==="APR"?procLegs(p,trans,P.kind):route.map(w=>w.id):[];
  const all=p&&P.kind==="APR"&&aprPreview(S.procAirport,p,trans),at=all?all.at:id=>route.find(w=>w.id===id)||wpt(id),pts=all?all.pts:route.length?P.kind==="DEP"?[wpt(S.procAirport),...route]:[...route,wpt(S.procAirport)]:legs.map(at),h=all&&all.hold,hf=h&&wpt(h.fix),hl=h&&(h.mode==="DIST"?h.len:2*h.len); // a departure from its airport, an arrival to it [guide Fig 5-68, 5-71]; a minute is some 2 NM
  const more=h?{also:[destPt(hf,holdInbound(h)+180,hl+1),destPt(hf,holdInbound(h),1)],over:(cx,cy,sc)=>drawHoldTrack(c,h,...proj(hf,cx,cy,sc,rotForOrient()),sc,rotForOrient())}:{};
  if(look)wptMap(c,null,pts.length>1?{legs:pts,...more}:{legs:[look.s]});else procMapPreview(c,0,0,588,686,pts,null,more);
  // The boxes of guide Fig 5-95 and 5-131, top to bottom; the field the cursor is on is a cyan bar
  const apr=P.kind==="APR",a0=wpt(S.procAirport)||{},on=st=>P.stage===st&&(!look||look.on),X=604,up=apr&&look?63:0; // no channel to enter there
  const field=(st,title,y,s,small)=>{gbox(c,597,y,270,44,title);if(on(st)&&!P.chan)rect(c,601,y+14,250,20,C.cyn);
   const lit=on(st)&&!P.chan,e=textGps(c,s,X,y+24,lit?C.blk:C.cyn);if(small)txt(c,small,e+6,y+25.5,14,lit?C.blk:C.w);};
  if(look)wptAptBox(c,look.s,597,25,270,101);else{gbox(c,597,25,270,101,"AIRPORT");const a=on(0)&&!P.chan;if(a)rect(c,601,39,60,20,C.cyn);txt(c,S.procAirport,X,49,17,a?C.blk:C.cyn);}
  if(a0.id&&!look){drawMapSymbol(c,a0,730,49,.85);txt(c,a0.rstr?"PRIVATE":"PUBLIC",761,49,17,C.cyn);txt(c,(a0.name||"").toUpperCase().slice(0,25),X,78,17,C.cyn);}
  const name=p?procShort(p):procList(S.procAirport,P.kind).length?"____":"NONE",iaf=apr&&trans&&iafOf(p,trans)===trans?"iaf":"";let list=210-up,seqY=336;
  if(apr){const ch=p&&p.ch||[],f=p&&p.freq&&!/^[HPR]/.test(p.cifp||"")?(+p.freq).toFixed(2):"___.__";
   if(!look){gbox(c,597,147,270,44,"APPROACH CHANNEL");txt(c,"CHANNEL",X,172.5,14,C.w);if(P.chan)[...P.chan.text.padEnd(5,"_")].forEach((t,i)=>{const w=txtW(c,"0",17),lit=i===P.chan.pos;if(lit)rect(c,675+w*i,161,w+1,20,C.cyn);txt(c,t,676+w*i,171,17,lit?C.blk:C.cyn);});else txt(c,ch[0]||"_____",676,171,17,C.cyn);txt(c,"ID",778,172.5,14,C.w);txt(c,P.chan?"____":ch[1]||"____",860,171,17,C.cyn,"r");}
   field(1,"APPROACH",210-up,name);field(2,"TRANSITION",273-up,trans||"____",iaf);
   c.translate(0,-up);const comp=S.refs.minsMode==="TEMP COMP",mode=S.refs.minsMode;gbox(c,597,336,270,comp?66:44,"MINIMUMS"); // [guide p. 242]
   {const mw=txtW(c,mode,17),at=on(3)?P.mf:-1,R=S.refs,cell=(k,s,x,y,al)=>{if(numDraw(c,k,x,y,al))return;const tw=txtW(c,s,17),x0=al==="r"?x-tw:x;if(at===(k==="mins"?1:2))rect(c,x0-2,y-10,tw+4,20,C.cyn);txt(c,s,x0,y,17,at===(k==="mins"?1:2)?C.blk:C.cyn);};
    poly(c,[[X,360],[X+7,353.5],[X+7,366.5]],mode==="OFF"?"#505050":C.grn);if(at===0)rect(c,X+9,350,mw+6,20,C.cyn);txt(c,mode,X+12,360,17,at===0?C.blk:C.cyn);
    poly(c,[[X+25+mw,360],[X+18+mw,353.5],[X+18+mw,366.5]],comp?"#505050":C.grn);if(mode!=="OFF")cell("mins",R.mins+"FT",860,360,"r");
    if(comp){const l="TEMP AT "+S.procAirport;txt(c,l,X,384,14,C.w);cell("minsTemp",(R.minsTemp??"__")+"\u00b0C",X+txtW(c,l,14)+10,383);if(R.minsTemp!=null)slant(c,minsAlt(S.procAirport)+"FT",860,383,14,C.w,"r");}}
   const fy=comp?421:399;gbox(c,597,fy,270,44,"PRIMARY FREQUENCY");txt(c,p&&p.freq&&f!=="___.__"?name.split(" ")[0]:"____",X,fy+24,17,C.cyn);txt(c,f,860,fy+24,17,C.cyn,"r");seqY=fy+63-up;c.translate(0,up);}
  else{field(1,kindName,147,name);const rw=p?rwy:"____",tr=trans||"____";list=147;
   field(2,P.kind==="DEP"?"RUNWAY":"TRANSITION",210,P.kind==="DEP"?rw:tr);field(3,P.kind==="DEP"?"TRANSITION":"RUNWAY",273,P.kind==="DEP"?tr:rw);}
  const seqH=look?647-seqY:apr?592-seqY:196;gbox(c,597,seqY,270,seqH,"SEQUENCE");
  const seq=apr&&p||route.length?pts.map(w=>w.id):legs,sh=30,vis=apr||look?Math.floor((seqH-10)/sh):6,off=look?clamp(wptSt().at,0,Math.max(seq.length-vis,0)):0;
  if(look){wptSt().at=off;wptSt().seq=seq.length;if(on(4)&&seq[off])rect(c,X-2,seqY+13,txtW(c,seq[off],17)+4,20,C.cyn);}
  seq.forEach((id,i)=>{if(i<off||i>=off+vis)return;const y=seqY+23+sh*(i-off),a=i&&at(seq[i-1]),q=at(id); // course and distance [guide Fig 5-102]
   txt(c,id,X,y,17,look&&on(4)&&i===off?C.blk:C.cyn);const role=!apr?"":p.faf===id?"faf":p.map===id?"map":i<legs.indexOf(p.faf)&&id===iafOf(p,trans)?"iaf":"";if(role)txt(c,role,X+6+txtW(c,id,17),y+1.5,14,C.w);
   if(q&&q.own){if(q.hdg)txt(c,"hdg",738,y+1.5,14,C.w,"r");txt(c,navAng((q.crs)),775,y,17,C.cyn,"r");}
   else if(a&&q&&a.lat!=null&&q.lat!=null){txt(c,navAng((brgTo(a,q))),775,y,17,C.cyn,"r");const d=U.dis(distNm(a,q)),n=d.replace(/[A-Z]+$/,""),u=d.slice(n.length);txt(c,u,853,y+1.5,14,C.cyn,"r");txt(c,n,853-txtW(c,u,14),y,17,C.cyn,"r");}});
  winScroll(c,seqY+20,seqY+seqH-18,off,vis,seq.length,858);
  const choice=(t,i,x)=>{const sel=P.stage===4&&S.procCursor===i;if(sel)rect(c,x-3,603,txtW(c,t,17)+6,20,C.cyn);txt(c,t,x,613,17,sel?C.blk:C.cyn);};
  if(look){}
  else if(apr&&P.into==null){choice("LOAD?",0,653);txt(c,"OR",714,614.5,14,C.w);choice("ACTIVATE?",1,746);}
  else{const x=732-txtW(c,"LOAD?",17)/2;rect(c,x-8,597,txtW(c,"LOAD?",17)+16,32,C.blk,"#A0A0A0");choice("LOAD?",0,x);}
  const L=(!look||look.on)&&procChoices();if(L)pickList(c,603,list+38+63*(P.stage-1),L,12,600);
 }
 c.restore();
}
function wrapLines(text,max){const out=[];let line="";
 for(const word of String(text||"").split(/\s+/).filter(Boolean)){
  if(line&&(line+" "+word).length>max){out.push(line);line=word;}
  else line=line?line+" "+word:word;}
 if(line)out.push(line);return out;}
function nearestOfKind(from,kind){let best=null;
 for(const w of WPTS){if(w.kind!==kind||w.id===from.id)continue;
  const d=distNm(from,w);if(!best||d<best.dist)best={...w,dist:d,
   brg:brgTo(from,w)};}
 return best;}
// WPT/NRST template 2: map 588 + panel x597 w270, ML box titles [E geometry]
function listWindow(rows,idx,vis){const start=clamp(idx-vis+1,0,
  Math.max(rows.length-vis,0));return rows.slice(start,start+vis)
  .map((w,i)=>[w,start+i]);}
function drawWPTNRST(c,page){ c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020"); WPT_KIND[page]?drawWpt(c):drawNrst(c); c.restore(); }
// Sunrise/sunset: NOAA solar algorithm (public-domain formulas),
// zenith 90.833 deg. Returns local HH:MM at lat/lon for date.
function sunTimes(lat,lon,date,tzOffH){const start=Date.UTC(date.getUTCFullYear(),0,0);
 const doy=Math.floor((Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-start)/864e5);
 const g=2*Math.PI/365*(doy-1+0.5);
 const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
 const decl=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
 const latR=lat*Math.PI/180;
 const cosHa=Math.cos(90.833*Math.PI/180)/(Math.cos(latR)*Math.cos(decl))-Math.tan(latR)*Math.tan(decl);
 if(cosHa>1)return{sunrise:"---",sunset:"---"}; // polar night
 if(cosHa<-1)return{sunrise:"24H",sunset:"24H"}; // polar day
 const ha=Math.acos(cosHa)*180/Math.PI;
 const fmt=min=>{min=((min+tzOffH*60)%1440+1440)%1440;
  return String(Math.floor(min/60)).padStart(2,"0")+":"+String(Math.round(min%60)).padStart(2,"0");};
 return{sunrise:fmt(720-4*(lon+ha)-eq),sunset:fmt(720-4*(lon-ha)-eq)};}
const fmtHMS=sec=>{sec=Math.max(0,Math.floor(sec));
 return String(Math.floor(sec/3600)).padStart(2,"0")+":"+
  String(Math.floor(sec/60)%60).padStart(2,"0")+":"+
  String(sec%60).padStart(2,"0");};
function drawAux(c,page){
 if(drawAuxPage(c,page)){}
 else if(page==="WX"){drawNavMap(c);} // Weather Data Link page [guide ch.6]
 else if(page==="TRAFFIC")drawTrafficMap(c,151,56,873,686,343,S.mfd.rings??1);
 else if(page==="TERRAIN")drawTerrainPage(c);
 else if(page==="STRMSCP"){
  drawNavMap(c);c.save();c.translate(151,56);
  const label="STORMSCOPE "+S.mfd.strmMode+" (SYNTHETIC)";
  rect(c,10,10,340,30,C.blk,C.w);txt(c,label,18,25,14,C.cyn);c.restore();}
}
// One checklist on the page, as measured in guide Fig 8-104 and 8-105: the two fields after their labels, a line every
// 30, the one selected in a white box, GO TO NEXT CHECKLIST? in a box of its own
function drawChecklist(c){ const m=S.mfd,cats=checklistCats(),k=Math.min(m.chkCat,cats.length-1),cat=cats[k],items=cat[2],at=m.cursorOn?m.chkItem:null,e=m.editing&&m.editing.list?m.editing:null;
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");rect(c,65,23,801,607,"#1A1C1C",C.w);
 [["GROUP",cat[0],46,-2],["CHECKLIST",cat[1],76,-1]].forEach(([l,v,y,f])=>{txt(c,l,71,y,14,C.w);const x=75+txtW(c,l,14),z=checklistFieldSize(v);if(at===f)rect(c,x-2,y-11,txtW(c,v,z)+4,21,C.cyn);txt(c,v,x,y,z,at===f?C.blk:C.cyn);});
 LN(c,71,91,860,91,"#808080",1);LN(c,71,600,860,600,"#808080",1);
 const rows=checklistRows(k),vis=16,first=rows.findIndex(r=>r.ii===Math.min(Math.max(m.chkItem,0),items.length-1)),n=rows.filter(r=>r.ii===rows[first]?.ii).length,off=clamp(first-(vis>>1)+(n>>1),0,Math.max(rows.length-vis,0));
 rows.slice(off,off+vis).forEach((r,q)=>{ const y=109+30*q,on=r.ii===at,done=chkIsDone(k,r.ii)&&!r.title,col=done?"#00C000":r.note?C.yel:r.title||on?C.w:C.cyn;
  if(on&&(!r.li||!q)){const h=30*Math.min(n-(r.li||0),vis-q)-3;rect(c,74,y-14,769,h,null,C.w);}
  if(r.title){txt(c,r.what,81,y,20,col);return;}
  if(!r.li){rect(c,81,y-6,12,12,null,done?"#00C000":C.w);if(done){c.strokeStyle="#00C000";c.lineWidth=2.5;c.beginPath();c.moveTo(83,y-1);c.lineTo(87,y+4);c.lineTo(96,y-8);c.stroke();}txt(c,r.num,101,y,17,col);}
  const x=r.num.length>2?140:130;txt(c,r.what,x,y,17,col); if(!r.act)return;
  const X=r.li&&!r.what?Math.max(...rows.filter(z=>z.ii===r.ii&&z.act).map(z=>txtW(c,z.act,17))):txtW(c,r.act,17),ax=836-(r.li&&!r.what?X:txtW(c,r.act,17)); txt(c,r.act,ax,y,17,col);
  if(r.what){const from=x+txtW(c,r.what,17)+3,dot=txtW(c,". ",17),N=Math.floor((ax-from-2)/dot);if(N>0)txt(c,". ".repeat(N).trim(),ax-N*dot,y,17,col);} });
 winScroll(c,112,582,off,vis,rows.length,857);
 const fin=chkFinished(k);txt(c,fin?"*Checklist Finished*":"*CHECKLIST NOT FINISHED*",71,615,17,fin?"#00C000":C.yel); // [guide p. 577]
 const go=at===items.length;rect(c,637,600,229,30,go?C.cyn:"#1A1C1C",C.w);rect(c,638,601,227,28,null,"#909090");txt(c,"GO TO NEXT CHECKLIST?",751,615,17,go?C.blk:C.cyn,"c");
 if(e)pickList(c,75+txtW(c,e.key==="group"?"GROUP":"CHECKLIST",14),e.key==="group"?58:88,{items:e.list.map(i=>[(e.key==="group"?cats[i][0]:cats[i][1]).slice(0,52)]),at:e.at},14,680);
 c.restore(); }
// Terminal charts [guide 8.4, p. 528-543]: they take the place of the Airport page's map, and follow its views
const _chartImgs={};
const chartTab=()=>WPT_PROC[wptSt().v]?wptSt().v:"INFO"; // the weather is beside the airport diagram [guide Fig 8-61]
function chartList(tab=chartTab()){const a=wptSel("WPTAPT"),l=a&&typeof CHARTS!=="undefined"&&CHARTS[a.id];
 return l?l.filter(ch=>ch.tab===(/INFO|WX/.test(tab)?"INFO":tab)):[];}
const chartSel=()=>{const l=chartList(),n=(wptSt().ch||{})[chartTab()];return l.find(ch=>ch.name===n)||l[0]||null;};
function chartPut(name){(wptSt().ch??={})[chartTab()]=name;chartFresh();}
function chartFresh(){Object.assign(S.mfd,{chartZoom:1,chartPanX:0,chartPanY:S.mfd.chartFit?1e6:0});} // a chart as wide as the window starts at its top
const chartStrip=()=>S.mfd.chartFull||!!WPT_PROC[wptSt().v]; // the data in one line above the chart, else in the windows beside it [guide Fig 8-55, 8-60, 8-64]
const chartBoxed=()=>S.mfd.page==="WPTAPT"&&!!(wptSt().setup||S.mfd.chart&&S.mfd.cursorOn&&!S.wpe&&wptF()==="ch");
const chartArea=()=>chartStrip()?{x:0,y:35,w:859,h:623,b:673}:{x:0,y:0,w:575,h:672,b:673};
// Where the chart goes in its area: all of it, or as wide as it; panned no further than its edges
function chartBox(im){const m=mfdSoftInit(),a=chartArea(),iw=im.naturalWidth,ih=im.naturalHeight,k=(m.chartFit?a.w/iw:Math.min(a.w/iw,a.h/ih))*m.chartZoom,dw=iw*k,dh=ih*k;
 const at=(room,size,pan)=>{const o=(room-size)/2,most=Math.max(-o,0);return[o+clamp(pan,-most,most),clamp(pan,-most,most)];};
 const[dx,px]=at(a.w,dw,m.chartPanX),[dy,py]=at(a.h,dh,m.chartPanY);m.chartPanX=px;m.chartPanY=py;m.chartK=k;return{dx,dy,dw,dh};}
// Auto: by night once the display is darker than the percentage [guide p. 541]
function chartNight(){const m=mfdSoftInit(),l=S.backlight["MFD DSPL"];return m.chartScheme==="Night"||m.chartScheme==="Auto"&&l.mode==="MANUAL"&&l.pct<=m.chartPct;}
function chartNormApt(id){ // CDW -> KCDW, case/space tolerant
 if(!id)return null; id=String(id).trim().toUpperCase();
 if(typeof CHARTS!=="undefined"&&CHARTS[id])return id;
 if(id.length===3&&typeof CHARTS!=="undefined"&&CHARTS["K"+id])return "K"+id;
 const w=wpt(id)||wpt("K"+id); return w?w.id:id;}
function chartHas(id){return typeof CHARTS!=="undefined"&&!!CHARTS[chartNormApt(id)];}
function chartAptIds(){return typeof CHARTS!=="undefined"?Object.keys(CHARTS):[];}
function chartDefaultApt(){ // an airport, never the fix of the active leg
 const apt=id=>{const w=id&&wpt(id);return w&&w.kind==="APT"?w.id:null;},plan=S.fpl.map(apt).filter(Boolean),L=aprLoaded();
 // Where it is going, or the airport selected in the plan, whether it has a chart or not: CHART NOT AVAILABLE says so
 const to=apt(S.mfd.info)||S.mfd.page==="FPL"&&S.mfd.cursorOn&&apt(S.fpl[S.fplCursor])||S.mfd.page==="PROC"&&apt(S.procAirport)||apt(S.directTo)||L&&apt(L.apt)||plan[plan.length-1]; if(to)return chartNormApt(to);
 const near=nearest("APT").find(w=>chartHas(w.id)); // with no plan the nearest one, of those that have charts here [guide p. 531]
 return near?near.id:(chartAptIds()[0]||"KCDW");}
// The airport's page, with the chart that belongs to it: its diagram, else an approach [guide p. 531]
function chartOpen(apt){const m=mfdSoftInit(),id=apt?chartNormApt(apt):chartDefaultApt();fmsDrop("MFD");
 if(m.page!=="WPTAPT"){const back={page:m.page,set:{ptr:[...m.ptr],panX:m.panX,panY:m.panY,cursorOn:m.cursorOn,fplPtr:m.fplPtr,catEdit:m.catEdit}};setMfdPage("WPTAPT");wptSt().back=back;}
 const w=wptSt();if((wptSel()||{}).id!==id)wptGo(id);Object.assign(w,{v:"INFO-1",info:"INFO-1",f:"id",at:0,ch:null});
 if(!chartList("INFO").length&&chartList("APR").length)w.v="APR";
 chartShow(true);return id;}
function chartShow(on){const m=mfdSoftInit(),w=wptSt();m.chart=on;S.mfdSoft=on?20:0;m.cursorOn=false;m.menu=null;w.pick=w.setup=null;w.at=0;if(on){if(/INFO/.test(w.v))w.v=w.info="INFO-1";chartFresh();}}
// Its setup: large knob the field, small one its value [guide p. 540-541]
function chartFitKey(on){const m=mfdSoftInit(),k=m.chartK,close=m.chartZoom>1,im=(chartSel()&&chartImage(chartSel()))||{};m.chartFit=on;if(!on||!close||!k)return chartFresh();
 const a=chartArea(),q=im.naturalWidth?a.w/im.naturalWidth/k:1/m.chartZoom;m.chartZoom=1;m.chartPanX*=q;m.chartPanY*=q;} // what was looked at close up stays there [guide Fig 8-63]
function chartSetupTurn(d,outer){const m=mfdSoftInit(),w=wptSt().setup,s=Math.sign(d),l=["Day","Auto","Night"];
 if(outer)w.f=clamp(w.f+s,0,m.chartScheme==="Auto"?2:1);
 else if(w.f===0){m.chartFull=d>0;chartFresh();}
 else if(w.f===1)m.chartScheme=l[clamp(l.indexOf(m.chartScheme)+d,0,2)];
 else m.chartPct=clamp(+(m.chartPct+d*.5).toFixed(2),0,100);} // the step is [I]
function drawChartSetup(c){const m=mfdSoftInit(),w=wptSt().setup,x=608,y=0;raised(c,x,y,265,231);txt(c,"CHART SETUP",x+132,y+17,14,C.w,"c");
 rect(c,x+130,y+37,125,51,C.blk,C.w);
 [["FULL SCREEN",m.chartFull?"On":"Off",m.chartFull,!m.chartFull],["COLOR SCHEME",m.chartScheme,m.chartScheme!=="Day",m.chartScheme!=="Night"]].forEach(([n,v,less,more],i)=>{const yy=y+49+23*i,on=w.f===i;
  txt(c,n,x+10,yy,14,C.w);poly(c,[[x+133,yy],[x+140,yy-6],[x+140,yy+6]],less?C.grn:"#505050");poly(c,[[x+193,yy],[x+186,yy-6],[x+186,yy+6]],more?C.grn:"#505050");
  if(on)rect(c,x+142,yy-9,42,18,C.cyn);txt(c,v,x+144,yy,14,on?C.blk:C.cyn);});
 if(m.chartScheme==="Auto"){const t=m.chartPct.toFixed(2)+"%",tw=txtW(c,t,14);if(w.f===2)rect(c,x+251-tw,y+63,tw+2,18,C.cyn);txt(c,t,x+252,y+72,14,w.f===2?C.blk:C.cyn,"r");}
 txt(c,"Press the FMS CRSR knob to",x+132,y+163,14,C.w,"c");txt(c,"return to base page",x+132,y+184,14,C.w,"c");}
// A scroll bar the way the guide draws it: an arrow at each end, and what is seen of the whole [guide Fig 8-55, 8-64]
function chartBar(c,x,y,len,down,off,seen,all){const w=14,n=len-16,t=Math.max(n*Math.min(seen/all,1),16),a=8+(all>seen?(n-t)*off/(all-seen):0);
 const R=(p,q,b,h,col)=>down?rect(c,x+q,y+p,h,b,col):rect(c,x+p,y+q,b,h,col),T=l=>poly(c,l.map(([p,q])=>down?[x+q,y+p]:[x+p,y+q]),"#464A4A");
 R(0,0,len,w,C.blk);R(8,1,n,w-2,"#BDBFC1");T([[1,w/2],[7,1],[7,w-1]]);T([[len-1,w/2],[len-7,1],[len-7,w-1]]);
 R(a,1,t,w-2,"#2E3233");R(a,1,t-1,w-3,C.w);R(a+1,2,t-2,w-4,"#7B7F82");}
// The airplane isn't on a chart that isn't to scale [guide p. 535]
function drawNotShown(c,x,y){rect(c,x,y,31,29,"#7B7F82");rect(c,x+1.5,y+1.5,28,26,C.w);rect(c,x+1.5,y+1.5,26.5,24.5,"#2E3233");
 const cx=x+14.5,cy=y+13;for(const[a,b,w,h]of[[-9,-1.5,18,3],[-1.5,-4,3,13],[-3,6,6,2]])rect(c,cx+a,cy+b,w,h,"#A070B0");
 LN(c,cx-9.5,cy-9.5,cx+9.5,cy+9.5,C.w,2.5);LN(c,cx-9.5,cy+9.5,cx+9.5,cy-9.5,C.w,2.5);}
// From a host's own, asked for each time it is drawn (package/wrapper.mjs): null while it is on its way, false if it can't be had
function chartImage(ch){if(typeof CHART_IMAGE==="function"){const v=CHART_IMAGE(ch.pdf);return v?{el:v,complete:true,naturalWidth:v.naturalWidth||v.width,naturalHeight:v.naturalHeight||v.height}:v===false?{bad:true}:null;}
 let im=_chartImgs[ch.pdf];
 if(!im&&typeof Image!=="undefined"&&typeof CHART_IMGS!=="undefined"){im=new Image();im.onerror=()=>{im.bad=true;};im.src=CHART_IMGS[ch.pdf];_chartImgs[ch.pdf]=im;}
 return im;}
const CHART_BOXES={INFO:"INFO",DP:"DEPARTURE",STAR:"ARRIVAL",APR:"APPROACH"};
function drawChart(c,s){const w=wptSt(),a=chartArea(),sel=chartSel(),strip=chartStrip(),on=wptAt("ch"),im=sel&&chartImage(sel);
 rect(c,0,a.y,a.w+14,686-a.y,C.blk);let b=null;
 if(im&&im.complete&&im.naturalWidth){b=chartBox(im);c.save();c.beginPath();c.rect(a.x,a.y,a.w,a.h);c.clip();
  c.drawImage(im.el||im,a.x+b.dx,a.y+b.dy,b.dw,b.dh);
  if(chartNight()){c.globalCompositeOperation="difference";rect(c,a.x+b.dx,a.y+b.dy,b.dw,b.dh,"#FFFFFF");} // black for white [guide Fig 8-68]
  c.restore();}
 else if(!sel||im&&im.bad){const t=sel?"UNABLE TO DISPLAY CHART":"CHART NOT AVAILABLE",tw=txtW(c,t,17)+8; // [guide Fig 8-52, 8-53]; where on the page is [I]
  rect(c,a.x+(a.w-tw)/2,a.y+a.h/2-12,tw,24,C.w);txt(c,t,a.x+a.w/2,a.y+a.h/2,17,C.blk,"c");}
 chartBar(c,a.w,a.y,a.b-a.y,true,b?Math.max(-b.dy,0):0,a.h,b?b.dh:1);chartBar(c,0,a.b,a.w,false,b?Math.max(-b.dx,0):0,a.w,b?b.dw:1);
 if(sel)drawNotShown(c,a.w-31,a.y+a.h-29);
 const name=sel?sel.name:"";let list;
 if(strip){rect(c,0,0,873,35,"#2E3233");for(const x of[481,561])LN(c,x,0,x,34,"#AAB0B4",1);LN(c,0,34.5,873,34.5,"#AAB0B4",1);
  txt(c,"AIRPORT",7,17,14,C.w);wptIdent(c,s,17,null,81);txt(c,CHART_BOXES[chartTab()],139,17,14,C.w);
  if(on)rect(c,226,7,250,20,C.cyn);txt(c,name,228,17,17,on?C.blk:C.cyn);if(sel)txt(c,"NOT TO SCALE",575,17,17,C.cyn);list=[231,34];}
 else{wptAptBox(c,s,WX0,24,270,105);gbox(c,WX0,154,270,43,"INFO");if(on)rect(c,WXT-2,167,252,20,C.cyn);txt(c,name,WXT,177,17,on?C.blk:C.cyn);
  if(w.v==="WX")drawWptWx(c,s);else{drawWptRwy(c,s,221);drawWptFreqs(c,s,379,134);}
  gbox(c,WX0,537,270,75,"SCALE");if(sel)txt(c,"NOT TO SCALE",611,577,17,C.cyn);list=[WXT+4,192];}
 if(w.pick&&w.pick.field==="ch")pickList(c,...list,w.pick,10,686);}
if(typeof globalThis!=="undefined")Object.assign(globalThis,{chartSel,chartList,chartBox,chartNight});
function drawOverlays(c){
 if(S.mfd.wxInfo)drawWxInfo(c);else if(wxLegendOn())drawWxLegend(c);
 if(S.mfd.info){const w=wpt(S.mfd.info);if(w){c.save();c.translate(151+577,56);
  rect(c,0,0,296,686,"#404040",C.w);txt(c,"INFORMATION",148,28,17,C.w,"c");
  gbox(c,19,47,256,194,w.id+" - "+w.kind);
  lab(c,w.name.slice(0,24),26,77);lab(c,"LAT "+w.lat.toFixed(4),26,107);
  lab(c,"LON "+w.lon.toFixed(4),26,137);
  if(w.freq)val(c,"FREQ "+w.freq,26,167);if(w.rwy)lab(c,w.rwy,26,197);
  c.restore();}}
 if(S.mfd.mapSetup)drawMapSetup(c);
 if(S.mfd.arspc)drawAirspaceInfo(c);
 if(S.mfd.menu)drawPageMenu(c,728,56,S.mfd.menu.items.map(menuText),S.mfd.menu.idx,(S.mfd.menu.disabled||[]).map(menuText),true); // [guide Fig 4-10, 4-24]
 if(S.holdEdit&&S.holdEdit.unit!=="PFD")drawHoldAt(c);
 if(S.fplWin&&S.fplWin.unit!=="PFD")drawFplWin(c);
 if(S.dtoWin&&S.dtoWin.unit!=="PFD"&&!S.mfd.menu&&fmsWin("MFD")!=="WPE")drawDtoWindow(c);
 if(S.wpe&&S.wpe.unit==="MFD"&&(S.wpe.dup||!/^WPT/.test(S.wpe.use)))drawWptEntry(c); // on a WPT page it is entered in the page's own box
 if(S.fmsAsk&&S.fmsAsk.unit!=="PFD")drawFmsAsk(c,630,330,330);
}
function drawMfdContent(c,page){
 if(page==="NAVMAP")drawNavMap(c);
 else if(page==="FPL")onUnit("MFD",()=>drawFPL(c));
 else if(page==="FPLCAT")drawFPLCat(c);
 else if(page==="PROC")drawPROC(c);
 else if(page.startsWith("WPT")||page.startsWith("NRST"))drawWPTNRST(c,page);
 else if(page==="CHKLIST")drawChecklist(c);
 else drawAux(c,page);
}
// The page selection window, up for a few seconds once the FMS knob turns: the pages of the group over the page group tabs [guide Fig 1-22, p. 38]
const pageTabs=()=>S.mfd.tabsUntil>Date.now()&&!S.mfd.cursorOn&&!S.mfd.menu&&!fmsWin("MFD")&&!(S.dtoWin&&S.dtoWin.unit!=="PFD");
// The page list over the page group tabs, as large as the guide's picture of it [guide Fig 1-22]
const tabName=n=>n==="LST"?"\u2713LST":n;
function pageTabsBox(n){ const w=Math.max(256,FMS_GROUPS.reduce((a,[g])=>a+txtW(null,tabName(g),14)+7,25)),h=35+20*n; return{x:1024-w,y:742-h,w,h,tabs:742-28}; }
if(typeof globalThis!=="undefined")globalThis.pageTabsBox=pageTabsBox;
function drawPageTabs(c,page){ const g=FMS_GROUPS.find(([,l])=>l.includes(page)),l=g?g[1]:[],{x,y,w,h,tabs}=pageTabsBox(l.length);
 rect(c,x,y,w,h,"#202020",C.w); l.forEach((p,i)=>txt(c,MFD_TITLES[p].split(" - ")[1],x+10,y+15+i*20,14,p===page?C.cyn:"#808080"));
 let px=x+16; const at=[x]; for(const[n]of FMS_GROUPS){const on=g&&n===g[0],tw=txtW(c,tabName(n),14);txt(c,tabName(n),px,tabs+14,14,on?C.cyn:"#808080");
  if(on){LN(c,px-7,tabs,px-1,741,C.w,1);LN(c,px+tw,741,px+tw+6,tabs,C.w,1);at.push(px-7,px+tw+6);} px+=tw+7;}
 at.push(x+w); for(let i=0;i<at.length;i+=2)LN(c,at[i],tabs,at[i+1],tabs,C.w,1); }
function drawMFD(c){
 if((failOn("pfdDisplay")||S.displayBackup)&&!failOn("mfdDisplay")){ // reversionary composite: PFD + EIS on MFD [App A; DISPLAY BACKUP manual reversionary]
  S._reversion=true;drawPFD(c);S._reversion=false;drawEIS(c);return;}
 if(failOn("mfdDisplay")){c.clearRect(0,0,1024,768);rect(c,0,0,1024,768,C.blk);
  txt(c,"MFD FAILURE",512,368,25,C.yel,"c");redX(c,312,184,400,400);return;}
 c.clearRect(0,0,1024,768);rect(c,0,0,1024,768,C.blk);
 const page=S.mfd.page;
 if(eisFullActive()){drawEisFull(c);drawOverlays(c);}
 else{atLastPos(()=>drawMfdContent(c,page));drawOverlays(c);drawEIS(c);}
 // Page title box upper centre below nav status box [guide Fig 1-21;
 // E STS stream title centred x512 y48]. PROC window overlays the
 // previous page, whose title stays (Fig 5-88 FPL title); loading
 // page title PROC - <kind> LOADING (Fig 5-88/5-89).
 let title=eisFullActive()?"EIS - ENGINE":MFD_TITLES[page]||"MAP - NAVIGATION MAP";
 if(page==="PROC")title=S.proc.view==="window"?
  (MFD_TITLES[S.mfd.prevPage]||"MAP - NAVIGATION MAP"):
  "PROC - "+{APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[S.proc.kind]+" LOADING";
 if(page==="WPTAPT"&&wptSt().v!=="INFO-1")title="WPT - "+{"INFO-2":"AIRPORT DIRECTORY",DP:"DEPARTURE INFORMATION",STAR:"ARRIVAL INFORMATION",APR:"APPROACH INFORMATION",WX:"WEATHER INFORMATION"}[wptSt().v]; // [guide Fig 5-34, 6-80, p. 237-243]
 title=page==="XM"&&auxTitle()||title;
 if(page==="FPLCAT"&&S.mfd.catEdit)title="FPL - STORED FLIGHT PLAN";
 if(/^FPL/.test(page)&&S.awy&&S.awy.unit==="MFD")title="FPL - SELECT AIRWAY";
 drawTopBar(c,"MFD",title);
 if(S.softkeys!==false&&pageTabs())drawPageTabs(c,page);
 drawTerPop(c);
 drawSoftkeys(c,mfdSoftLabels(),"MFD");
 dimScreen(c,S.backlight["MFD DSPL"]);
}
