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
 m.wxProd??={}; m.wxSfc??="OFF"; m.wxWind??="OFF"; m.wxWindPage??=0;
 m.strmView??="360"; m.strmCleared??=false; m.airwy??=0;
 m.chartTab??="APR"; m.chartOpt??="ALL"; m.chartFit??="FIT WDTH";
 m.chartApt??=null; m.chartIdx??=0; m.chartPdf??=null; m.chartZoom??=1;
 m.chartPanX??=0; m.chartPanY??=0; m.wxInfo??=null;
 if(!m.wxInit){m.wxInit=true;m.wxProd.NEXRAD=true;m.wxProd.METAR=true;} // guide Fig 6-2 default demo state
 m.trafficTis??=true; m.trafficMute??=false; m.chkEmerg??=false; return m; }
function mfdSoftLabels(){ const p=S.mfd.page,m=mfdSoftInit();
 const L=o=>{const a=Array(12).fill("");for(const k in o)a[k-1]=o[k];return a;};
 if(m.eis){ // EIS level replaces page keys; CHKLIST12 retained
  if(S.mfdSoft===3){const tab=S.aircraft==="172S"?35:64,full=S.aircraft==="172S"?53:87;
   return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",4:"-10 GAL",5:"-1 GAL",6:"+1 GAL",
    7:"+10 GAL",8:tab+" GAL",9:full+" GAL",11:"BACK",12:"CHKLIST"});}
  if(m.eis==="LEAN")return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",5:"CYL SLCT",6:"ASSIST",11:"BACK",12:"CHKLIST"});
  if(m.eis==="SYSTEM")return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",7:"RST FUEL",8:"GAL REM",11:"BACK",12:"CHKLIST"});
  return L({1:"ENGINE",2:"LEAN",3:"SYSTEM",11:"BACK",12:"CHKLIST"}); }
 if(m.chart){ // ChartView levels [tree24 + guide Fig 8-20]
  if(S.mfdSoft===21)return L({3:"ALL",4:"HEADER",5:"PLAN",6:"PROFILE",7:"MINIMUMS",
   8:"FIT WDTH",9:"FULL SCN",11:"BACK",12:"CHKLIST"});
  return L({1:"ENGINE",3:"CHRT OPT",4:"CHRT",5:"INFO",6:"DP",7:"STAR",8:"APR",
   9:"WX",10:"NOTAM",11:"GO BACK",12:"CHKLIST"}); }
 if(S.mfdSoft===1) // MAP layer submenu [tree2], any page with a MAP key
  return L({1:"TRAFFIC",3:"TOPO",4:"TERRAIN",
   5:["AIRWAYS","AIRWY ON","AIRWY LO","AIRWY HI"][m.airwy],
   6:"STRMSCP",7:"NEXRAD",8:"XM LTNG",11:"BACK",12:"CHKLIST"});
 if(p==="FPL"&&S.mfdSoft===4) // VIEW [tree14]
  return L({5:"WIDE",6:"NARROW",8:"LEG-LEG",9:"CUM",11:"BACK",12:"CHKLIST"});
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
 if(p==="WX"&&S.mfdSoft===13) // MORE WX [tree19]; SFC/WIND labels reflect selection [guide]
  return L({4:"SFC "+m.wxSfc,5:"FRZ LVL",6:"WIND "+m.wxWind,7:"COUNTY",8:"CYCLONE",
   10:"LEGEND",11:"BACK",12:"CHKLIST"});
 if(p==="WX"&&S.mfdSoft===14) // SFC forecast [tree19]
  return L({3:"OFF",4:"CURRENT",5:"12 HR",6:"24 HR",7:"36 HR",8:"48 HR",
   10:"LEGEND",11:"BACK",12:"CHKLIST"});
 if(p==="WX"&&S.mfdSoft===15){ // WIND altitudes [trees19-21 + guide Fig 6-3]
  const alts=[["SFC","3000","6000","9000","12000","15000"],
   ["18000","21000","24000","27000","30000","33000"],["36000","39000","42000"]][m.wxWindPage];
  const o={1:"PREV",2:"OFF",9:"NEXT",10:"LEGEND",11:"BACK",12:"CHKLIST"};
  alts.forEach((a,i)=>o[3+i]=a); return L(o); }
 // Page top levels: base ENGINE1/MAP3/CHKLIST12 + page fragment
 if(p==="NAVMAP")return L({1:"ENGINE",3:"MAP",10:"DCLTR",11:"SHW CHRT",12:"CHKLIST"});
 if(p==="TRAFFIC"&&S.mfdSoft===16)return L({1:"ENGINE",3:"MAP",5:"BELOW",6:"NORMAL",7:"ABOVE",8:"UNREST",11:"BACK",12:"CHKLIST"});
 if(p==="TRAFFIC")return L({1:"ENGINE",3:"MAP",5:"STANDBY",6:"OPERATE",7:"TEST",8:"ALT MODE",12:"CHKLIST"}); // oracle TAS
 if(p==="STRMSCP")return L({1:"ENGINE",3:"MAP",5:"MODE",6:"VIEW",8:"CLEAR",12:"CHKLIST"});
 if(p==="WX")return L({1:"ENGINE",3:"NEXRAD",4:"ECHO TOP",5:"CLD TOP",6:"LTNG",
  7:"CELL MOV",8:"SIG/AIR",9:"METAR",10:"LEGEND",11:"MORE WX",12:"CHKLIST"}); // guide Fig 6-3
 if(p==="FPL")return L({1:"ENGINE",3:"MAP",4:"LD WPT",5:"VIEW",6:"VNV PROF",7:"CNCL VNV",
  8:"VNV \u2192",9:"ATK OFST",10:"ACT LEG",11:"SHW CHRT",12:"CHKLIST"}); // oracle FPL
 if(p==="FPLCAT")return L({1:"ENGINE",3:"MAP",5:"NEW",6:"ACTIVE",7:"INVERT",8:"EDIT",
  9:"COPY",10:"DELETE",12:"CHKLIST"});
 if(p==="WPTAPT")return L({1:"ENGINE",3:"MAP",4:"CHRT",5:"INFO",6:"DP",7:"STAR",8:"APR",
  9:"WX",10:"NOTAM",12:"CHKLIST"}); // oracle WPT APT
 if(p==="NRSTAPT")return L({1:"ENGINE",3:"MAP",5:"APT",6:"RNWY",7:"FREQ",
  8:"APR",10:"LD APR",11:"SHW CHRT",12:"CHKLIST"}); // oracle NRST APT
 if(p==="WPTUSR")return L({1:"ENGINE",3:"MAP",5:"NEW",8:"DELETE",9:"RENAME",11:"GO BACK",12:"CHKLIST"}); // tree25
 if(p.startsWith("WPT")||p.startsWith("NRST"))
  return L({1:"ENGINE",3:"MAP",11:"SHW CHRT",12:"CHKLIST"});
 if(p==="XM")return L({1:"ENGINE",3:"RADIO",4:"INFO",5:"LOCK",6:"CHNL",7:"CATGRY",8:"VOL",
  10:"PRESETS",12:"CHKLIST"}); // tree7: RADIO3 replaces MAP3
 if(p==="CHKLIST") // guide Fig 8-79; DONE/UNDO dynamic, positions inferred
  return L({1:"ENGINE",6:S.mfd.chkDone[S.mfd.chkCat+":"+S.mfd.chkItem]?"UNDO":"DONE",
   11:"EXIT",12:"EMERGCY"});
 if(p==="PROC"){ if(S.proc.view==="load")return L({1:"ENGINE",6:"DP",7:"STAR",8:"APR",11:"GO BACK",12:"CHKLIST"});
  return L({}); } // oracle: PROC window softkeys blank
 return L({1:"ENGINE",3:"MAP",12:"CHKLIST"}); }
function mfdSoftState(lb){ const p=S.mfd.page,m=mfdSoftInit();
 if(S.mfdSoft===1&&["TRAFFIC","TOPO","TERRAIN","STRMSCP","NEXRAD","XM LTNG","RADAR"].includes(lb))
  return m.layers[lb]?"sel":"dim";
 if(S.mfdSoft===1&&(lb==="AIRWAYS"||lb.startsWith("AIRWY")))return m.airwy?"sel":"dim";
 if(lb==="ENGINE"||lb==="LEAN"||lb==="SYSTEM")return m.eis===lb?"sel":"";
 if(m.chart&&["CHRT","INFO","DP","STAR","APR","WX","NOTAM"].includes(lb))
  return m.chartTab===lb?"sel":"dim";
 if(m.chart&&["ALL","HEADER","PLAN","PROFILE","MINIMUMS"].includes(lb))
  return m.chartOpt===lb?"sel":"dim";
 if(m.chart&&["FIT WDTH","FULL SCN"].includes(lb))return m.chartFit===lb?"sel":"dim";
 if(lb==="WIDE"||lb==="NARROW")return m.fplView===lb?"sel":"dim";
 if(lb==="LEG-LEG"||lb==="CUM")return m.fplCols===lb?"sel":"dim";
 if(lb==="VNV PROF")return S.vnv.edit?"sel":S.vnv.active?"":"dim";
 if(lb==="VNV \u2192")return S.vnv.active?"":"dim";
 if(lb==="LD WPT")return S.mfd.cursorOn?"":"dim";
 if(lb==="ACT LEG")return S.mfd.cursorOn&&S.fplCursor>0?"":"dim";
 if(lb==="NOTAM")return "dim";
 if((lb==="APR"||lb==="LD APR")&&p==="NRSTAPT"){const r=wptRows(p),t=r[S.wptCursor%Math.max(r.length,1)];return t&&procList(t.id,"APR").length?"":"dim";}
 if(["BELOW","NORMAL","ABOVE","UNREST"].includes(lb))return (m.trafficAlt||"UNREST")===lb?"sel":"dim";
 if(lb==="DONE")return S.mfd.cursorOn?"":"dim";
 if(lb==="CNCL VNV")return ""; // oracle not grey
 if(lb==="ATK OFST")return m.atkEdit?"sel":m.atkOfst?"":"dim";
 if(lb==="SHW CHRT")return m.chart?"sel":"";
 if(["APT","RNWY","FREQ","APR"].includes(lb))return m.wptTab===lb?"sel":"dim";
 if(lb==="TIS")return m.trafficTis?"sel":"dim";
 if(lb==="MUTE"&&p==="TRAFFIC")return m.trafficMute?"sel":"dim";
 if(["STANDBY","OPERATE","TEST"].includes(lb))return m.trafficMode===lb?"sel":"dim";
 if(lb==="CELL"||lb==="STRIKE")return m.strmMode===lb?"sel":"dim";
 if(lb==="360"||lb==="ARC")return m.strmView===lb?"sel":"dim";
 if(p==="WX"&&["NEXRAD","ECHO TOP","CLD TOP","LTNG","CELL MOV","SIG/AIR","METAR",
   "LEGEND","FRZ LVL","COUNTY","CYCLONE"].includes(lb))return m.wxProd[lb]?"sel":"dim";
 if(p==="WX"&&S.mfdSoft===14&&["OFF","CURRENT","12 HR","24 HR","36 HR","48 HR"].includes(lb))
  return m.wxSfc===lb?"sel":"dim";
 if(p==="WX"&&S.mfdSoft===15&&lb!=="PREV"&&lb!=="NEXT"&&lb!=="LEGEND"&&lb!=="BACK"&&lb!=="CHKLIST")
  return m.wxWind===lb?"sel":"dim";
 if(lb==="RADIO"||lb==="INFO"||lb==="LOCK")return m.xm.mode===lb?"sel":"dim";
 if(lb==="MUTE"&&p==="XM")return m.xmMute?"sel":"dim";
 if(/^PS\d+$/.test(lb))return m.xmPresetSel===+lb.slice(2)?"sel":"dim";
 return ""; }
const MFD_TITLES={NAVMAP:"MAP - NAVIGATION MAP",TRAFFIC:"MAP - TRAFFIC MAP",STRMSCP:"MAP - STORMSCOPE",
 WX:"MAP - WEATHER DATA LINK",TERRAIN:"MAP - TERRAIN",WPTAPT:"WPT - AIRPORT INFORMATION",WPTINT:"WPT - INTERSECTION INFORMATION",
 WPTNDB:"WPT - NDB INFORMATION",WPTVOR:"WPT - VOR INFORMATION",WPTUSR:"WPT - USER WAYPOINT INFORMATION",
 TRIP:"AUX - TRIP PLANNING",UTILITY:"AUX - UTILITY",GPS:"AUX - GPS STATUS",XM:"AUX - XM INFORMATION",
 SETUP:"AUX - SYSTEM SETUP",SYSTEM:"AUX - SYSTEM STATUS",NRSTAPT:"NRST - NEAREST AIRPORTS",
 NRSTINT:"NRST - NEAREST INT",NRSTNDB:"NRST - NEAREST NDB",NRSTVOR:"NRST - NEAREST VOR",
 NRSTUSR:"NRST - NEAREST USR",NRSTFREQ:"NRST - NEAREST FREQ",NRSTAIRSPACE:"NRST - NEAREST AIRSPACE",
 FPL:"FPL - ACTIVE FLIGHT PLAN",FPLCAT:"FPL - FLIGHT PLAN CATALOG",PROC:"PROCEDURES",CHKLIST:"\u2713LST - CHECKLIST"};
// EIS strip — ported from prototype eis()/eisArc()/eisBar() (layout-audit-eis):
// panel 151x686 field coords, type41 arcs 127x127 centres (73,69)/(73,192)
// r63 sweep225 stroke3, needle to r-16 + diamond head, label (73,ay+78),
// digital (73,ay+99) pix25, end labels; type44 bars x10 w127 h13 at
// y273/328/374/420/466, bands bottom half, marker triangle w23 black outline;
// fuel double bar y510 h28 markers w25 L/R. Club electrical six-line block
// below fuel (club wins over trainer v8 two-line volts/amps).
function eisArc(c,ay,frac,label,bands,ticks,digital,ends){
 const cx=73,cy=ay+63,r=63;
 const pt=f=>{const t=(210-225*f)*Math.PI/180;return[cx+r*Math.cos(t),cy-r*Math.sin(t)];};
 const tick=(f,col)=>{const t=(210-225*f)*Math.PI/180;
  LN(c,cx+r*Math.cos(t),cy-r*Math.sin(t),cx+(r-7)*Math.cos(t),cy-(r-7)*Math.sin(t),col,3);};
 c.lineWidth=3;c.strokeStyle=C.w;c.beginPath();
 for(let i=0;i<=60;i++){const[x,y]=pt(i/60);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 for(let i=0;i<ticks;i++)tick(i/(ticks-1),C.w);
 for(const[f0,f1,col]of bands){c.strokeStyle=col;c.lineWidth=3;c.beginPath();
  for(let i=0;i<=40;i++){const[x,y]=pt(f0+(f1-f0)*i/40);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  for(let i=0;i<ticks;i++){const f=i/(ticks-1);if(f>=f0&&f<=f1)tick(f,col);}}
 const f=clamp(frac,0,1),t=(210-225*f)*Math.PI/180,ux=Math.cos(t),uy=-Math.sin(t);
 LN(c,cx,cy,cx+ux*(r-16),cy+uy*(r-16),C.w,3);
 poly(c,[[cx+ux*r,cy+uy*r],[cx+ux*(r-8)-uy*4,cy+uy*(r-8)+ux*4],
         [cx+ux*(r-16),cy+uy*(r-16)],[cx+ux*(r-8)+uy*4,cy+uy*(r-8)-ux*4]],C.w);
 txt(c,label,cx,ay+78,14,C.w,"c");
 if(digital)txt(c,digital,cx,ay+99,25,C.w,"c");
 if(ends){txt(c,ends[0],3,ay+99,10,C.w);txt(c,ends[1],148,ay+99,10,C.w,"r");}
}
function eisBar(c,y,frac,label,bands,tickCount,minMax){
 const x=10,w=127,h=13;
 LN(c,x,y+h,x+w,y+h,C.w,1);LN(c,x,y,x,y+h,C.w,1);LN(c,x+w,y,x+w,y+h,C.w,1);
 for(let i=1;i<=tickCount;i++){const tx=x+w*i/(tickCount+1);LN(c,tx,y+h,tx,y+h-12,C.w,1);}
 for(const[f0,f1,col]of bands){const bx=Math.round(x+w*f0);
  rect(c,bx,y+6,Math.round(x+w*f1)-bx,7,col);}
 if(minMax){txt(c,minMax[0],x,y+h+14,10,C.w);txt(c,minMax[1],138,y+h+14,10,C.w);} // anchor (138,y+h+14) [E]; align [U], prototype left
 txt(c,label,73,y-16,14,C.w,"c");
 const mx=Math.round(x+w*clamp(frac,0,1));
 poly(c,[[mx,y+h],[mx-11,y-4],[mx+11,y-4]],C.w,C.blk,1);
}
function drawEIS(c){
 c.save();c.translate(0,56);
 rect(c,0,0,151,686,"#202020");rect(c,0,0,151,3,C.blk);
 const G="#008000",e=S.engine,is172=S.aircraft==="172S",ncyl=is172?4:6;
 const arcs=()=>{ if(!is172)eisArc(c,6,(e.man-10)/25,"MAN IN",[[0,0.2,C.w],[0.2,0.52,G],[0.52,1,C.w]],11,e.man.toFixed(1),["10","35"]);
  const rpmMax=is172?3000:2700,rpmG=is172?[2100,2700]:[2000,2400];
  eisArc(c,is172?6:129,e.rpm/rpmMax,"RPM",
   [[0,rpmG[0]/rpmMax,C.w],[rpmG[0]/rpmMax,rpmG[1]/rpmMax,G],[rpmG[1]/rpmMax,1,C.red]],
   10,String(Math.round(e.rpm/10)*10),["0",String(rpmMax)]); };
 const fuelBar=y=>{const x=10,w=127,h=28,fmax=is172?30:40,px=v=>x+w*v/fmax;
  LN(c,x,y+h,x+w,y+h,C.w,1);LN(c,x,y,x,y+h,C.w,1);LN(c,x+w,y,x+w,y+h,C.w,1);
  for(const f of[0.25,0.5,0.75])LN(c,x+w*f,y+h,x+w*f,y+h-25,C.w,1);
  const g=is172?[5,24]:[8,35];
  rect(c,Math.round(px(0)),y+14,Math.round(px(1))-Math.round(px(0)),14,C.red);
  rect(c,Math.round(px(1)),y+14,Math.round(px(g[0]))-Math.round(px(1)),14,C.yel);
  rect(c,Math.round(px(g[0])),y+14,Math.round(px(g[1]))-Math.round(px(g[0])),14,G);
  txt(c,"FUEL QTY "+(S.setup.fuelU==="L"?"L":"GAL"),73,y-16,14,C.w,"c");
  const tri=(v,above,letter)=>{const cx=Math.round(px(v));
   poly(c,above?[[cx,y+14],[cx-12,y-4],[cx+12,y-4]]:[[cx,y+14],[cx-12,y+32],[cx+12,y+32]],C.w,C.blk,1);
   txt(c,letter,cx+1,above?y+2:y+26,10,C.blk,"c");};
  tri(Math.min(e.fuelL,fmax),true,"L");tri(Math.min(e.fuelR,fmax),false,"R");
  for(let v=0;v<fmax;v+=10)txt(c,String(v),px(v),y+45,10,C.w,"c");
  txt(c,"F",px(fmax),y+45,10,C.w,"c");};
 // Club electrical six-line block (club wins; guide M/E BUS, M/S BATT)
 const electrical=()=>{ txt(c,"- ELECTRICAL -",73,568,14,C.w,"c");
  const colLab=(a,b,d,y)=>{txt(c,a,14,y,14,C.w,"c");txt(c,b,73,y,14,C.w,"c");txt(c,d,137,y,14,C.w,"c");};
  colLab("M","BUS","E",595);
  txt(c,e.volts.toFixed(1),24,622,17,C.w,"c");txt(c,"VOLTS",74,622,14,C.w,"c");
  txt(c,e.essVolts.toFixed(1),124,622,17,C.w,"c");
  colLab("M","BATT","S",649);
  const amps=(e.amps>=0?"+":"")+e.amps.toFixed(1);
  if(e.amps<0)rect(c,0,663,151,26,C.yel);
  const acol=e.amps<0?C.blk:C.w;
  txt(c,amps,24,676,17,acol,"c");txt(c,"AMPS",74,676,14,acol,"c");
  txt(c,(e.sbyAmps>=0?"+":"")+e.sbyAmps.toFixed(1),124,676,17,acol,"c");};
 const row=(l,v,y)=>{txt(c,l,10,y,14,C.w);txt(c,v,141,y,17,C.w,"r");};
 if(S.mfd.eis==="LEAN"){
  // Stream layout [E]: 182T 0x720d0 / 172 0x71ad0. Arcs remain; FFLOW
  // numeric (182 y252 above EGT graph / 172 y550 below CHT); type43 EGT
  // column graph, EGT text, DPEAK label/value, type43 CHT graph, CHT
  // text, fuel bar. No page title (none in stream). Per-cyl offsets
  // synthetic state; selected cyan, others white, CHT warn red [guide].
  arcs();
  const cylVal=(base,i,step)=>base+(i-(ncyl-1)/2)*step+((i*37)%5-2)*step*0.4;
  const graph=(yTop,yBot,vals,lo,hi,warnHi)=>{
   const x0=10,w=127,pitch=w/ncyl,bw=pitch*0.72;
   for(let i=0;i<ncyl;i++){const f=clamp((vals[i]-lo)/(hi-lo),0,1),bh=(yBot-yTop)*f;
    const col=i===e.cyl?C.cyn:(warnHi&&vals[i]>=warnHi?C.red:C.w);
    for(let yy=yBot-4;yy>yBot-bh;yy-=6)rect(c,x0+i*pitch+(pitch-bw)/2,yy-3,bw,3,col);
    txt(c,String(i+1),x0+i*pitch+pitch/2,yBot+16,12,i===e.cyl?C.cyn:C.w,"c");}
   if(e.assist&&warnHi===null&&e.leanPeak!=null){ // hollow peak block [guide]
    const f=clamp((e.leanPeak-lo)/(hi-lo),0,1),py=yBot-(yBot-yTop)*f;
    c.strokeStyle=C.w;c.lineWidth=3;c.strokeRect(x0+e.cyl*pitch+(pitch-bw)/2,py-5,bw,6);}};
  const egts=[...Array(ncyl)].map((_,i)=>cylVal(e.egt,i,22));
  const chts=[...Array(ncyl)].map((_,i)=>cylVal(e.cht,i,9));
  const selE=egts[e.cyl],selC=chts[e.cyl];
  if(is172){
   graph(172,272,egts,1000,1600,null); row("EGT °F",String(Math.round(selE)),321);
   row("ΔPEAK",e.assist&&e.leanPeak!=null?String(Math.round(selE-e.leanPeak)):"___",345);
   graph(400,470,chts,100,500,400); row("CHT °F",String(Math.round(selC)),519);
   row("FFLOW GPH",e.ff.toFixed(1),569); fuelBar(625);
  }else{
   row("FFLOW GPH",e.ff.toFixed(1),271);
   graph(290,395,egts,1100,1500,null); row("EGT °F",String(Math.round(selE)),439);
   row("ΔPEAK",e.assist&&e.leanPeak!=null?String(Math.round(selE-e.leanPeak)):"___",463);
   graph(485,570,chts,100,500,400); row("CHT °F",String(Math.round(selC)),604);
   fuelBar(640);
  }
  c.restore();return;}
 if(S.mfd.eis==="SYSTEM"){
  // Stream layout [E]: 182T 0x72178 / 172 0x71b78 + guide Fig 3-9 order:
  // arcs, OIL PSI, OIL °F, ENG HRS (182 only; 172 on ENGINE), VAC bar
  // (182 only), FFLOW GPH, GAL USED, GAL REM, fuel bar, electrical.
  // No title, no FUEL L/R or CO rows (not in stream; CO RST key only).
  arcs();
  if(is172){
   row("OIL PSI",String(Math.round(e.oilP)),212);
   row("OIL °F",String(Math.round(e.oilT)),252);
   row("FFLOW GPH",e.ff.toFixed(1),323);
   row("GAL USED",e.fuelUsed.toFixed(1),365);
   row("GAL REM",(e.galRem??e.fuelL+e.fuelR).toFixed(1),411);
   fuelBar(461);
  }else{
   row("OIL PSI",String(Math.round(e.oilP)),271);
   row("OIL °F",String(Math.round(e.oilT)),301);
   row("ENG HRS",e.engHrs.toFixed(1),331);
   eisBar(c,361,e.vac/7,"",[[4.5/7,5.5/7,G]],3); txt(c,"VAC",10,352,14,C.w);
   txt(c,e.vac.toFixed(1),141,352,17,C.w,"r");
   row("FFLOW GPH",e.ff.toFixed(1),423);
   row("GAL USED",e.fuelUsed.toFixed(1),450);
   row("GAL REM",(e.galRem??e.fuelL+e.fuelR).toFixed(1),480);
   fuelBar(510);
  }
  electrical(); c.restore();return;}
 arcs();
 const by=is172?168:273,bstep=is172?52:46;
 const ffMax=is172?18:22; eisBar(c,by,e.ff/ffMax,"FFLOW GPH "+e.ff.toFixed(1),[[0,15/ffMax,G]],10,["0",String(ffMax)]);
 eisBar(c,by+bstep+9,e.oilP/120,"OIL PRES",[[0,20/120,C.red],[50/120,90/120,G],[115/120,1,C.red]],0);
 eisBar(c,by+2*bstep+9,(e.oilT-75)/175,"OIL TEMP",[[25/175,170/175,G],[170/175,1,C.red]],0);
 eisBar(c,by+3*bstep+9,(e.cht-100)/405,"CHT",[[100/405,400/405,G],[400/405,1,C.red]],0);
 const egtLo=is172?1000:1100,egtHi=is172?1600:1500; eisBar(c,by+4*bstep+9,(e.egt-egtLo)/(egtHi-egtLo),"EGT",[],7);
 fuelBar(is172?452:510);
 if(is172){txt(c,"ENG HRS",8,541,14,C.w);txt(c,e.engHrs.toFixed(1),148,541,17,C.w,"r");}
 electrical();
 c.restore();
}
function proj(p,cx,cy,scale,rotDeg){
 const dx=(p.lon-S.lon)*54.6,dy=(p.lat-S.lat)*60;
 let x=dx,y=-dy;if(rotDeg){const a=-rotDeg*Math.PI/180,rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);x=rx;y=ry;}
 return[cx+x*scale+S.mfd.panX,cy+y*scale+S.mfd.panY];}
function rotForOrient(){return S.mfd.orient==="N-UP"?0:S.mfd.orient==="TRK-UP"?S.trk:S.mfd.orient==="DTK-UP"?dtkLeg():S.hdg;} // NORTH/TRACK/DTK/HDG UP
// Real geography + airspace (app/data-map.js, tools/fetch_map_data.py):
// Natural Earth 10m land/lakes/rivers/urban/roads/states/cities and FAA
// CIFP UC/UR airspace polygons. Depiction per Pilot's Guide 190-00498-04
// Tables 5-1/5-2 (default range gates), Table 5-3 (declutter levels) and
// Appendix F line symbols: Class B solid blue, Class C solid magenta,
// Class D dashed blue, MOA dotted magenta, Restricted/Prohibited/Warning/
// Alert/other dotted blue, state border dashed white. Shelf labels are
// ceiling over floor in hundreds (D: ceiling only); exact label placement
// is not in the guide [U] — centroid of each shelf area, declutter-gated.
// Basemap land/water fills are runtime style records in the trainer [U]
// (spec/audit-mfd s1-2); dark land/water follows guide Fig 5-46.
const _ringBox=new WeakMap();
function ringBox(r){ let b=_ringBox.get(r); if(b)return b;
 b=[1e9,1e9,-1e9,-1e9];
 for(let i=0;i<r.length;i+=2){b[0]=Math.min(b[0],r[i]);b[2]=Math.max(b[2],r[i]);
  b[1]=Math.min(b[1],r[i+1]);b[3]=Math.max(b[3],r[i+1]);}
 _ringBox.set(r,b); return b; }
function projLL(lon,lat,cx,cy,scale,rot,panX,panY){
 let x=(lon-S.lon)*54.6,y=-(lat-S.lat)*60;
 if(rot){const a=-rot*Math.PI/180,rx=x*Math.cos(a)-y*Math.sin(a),ry=x*Math.sin(a)+y*Math.cos(a);x=rx;y=ry;}
 return[cx+x*scale+(panX||0),cy+y*scale+(panY||0)]; }
// Visible lat/lon window (generous, rotation-safe) for spatial culling.
function viewBox(cx,cy,scale,mx,my,mw,mh,panX,panY){
 const rNm=Math.hypot(mw,mh)/2/Math.max(scale,0.001)+5;
 const cLat=S.lat-(panY||0)/scale/60,cLon=S.lon-(panX||0)/scale/54.6;
 return[cLon-rNm/54.6,cLat-rNm/60,cLon+rNm/54.6,cLat+rNm/60]; }
function traceRing(c,r,cx,cy,scale,rot,panX,panY,close){
 let started=false,lx=0,ly=0;
 for(let i=0;i<r.length;i+=2){
  const[x,y]=projLL(r[i],r[i+1],cx,cy,scale,rot,panX,panY);
  if(started&&Math.abs(x-lx)<1.2&&Math.abs(y-ly)<1.2&&i<r.length-2)continue;
  started?c.lineTo(x,y):c.moveTo(x,y);started=true;lx=x;ly=y;}
 if(close)c.closePath(); }
function drawBasemap(c,mx,my,mw,mh,cx,cy,scale,rot,opts){
 mapLabelObstacles=[];
 opts=opts||{};
 const rangeNm=opts.rangeNm||mh/Math.max(scale,0.01),decl=S.declutterLevel;
 const topo=opts.topo!==false,terrain=!!opts.terrain;
 const panX=opts.panX??S.mfd.panX,panY=opts.panY??S.mfd.panY;
 rect(c,mx,my,mw,mh,topo||terrain?"#0B2440":"#000000"); // water / topo-off black [guide]
 if(typeof MAP_DATA==="undefined")return;
 const G=MAP_DATA.geo,vb=viewBox(cx,cy,scale,mx,my,mw,mh,panX,panY);
 const vis=r=>{const b=ringBox(r);return b[2]>=vb[0]&&b[0]<=vb[2]&&b[3]>=vb[1]&&b[1]<=vb[3];};
 // land (TOPO/TERRAIN shading; black when topo removed [guide p.148])
 c.fillStyle=terrain?"#3E6B1E":topo?"#1E4028":"#101010";c.beginPath();
 for(const r of G.land)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,true);
 c.fill();
 if(decl===0&&rangeNm<=300){ // urban areas: land data, declutter-1 removes [Table 5-3 roads/cities]
  c.fillStyle="rgba(150,140,110,0.35)";c.beginPath();
  for(const r of G.urban)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,true);
  c.fill(); }
 // lakes + rivers: shown at every declutter level, default range 200 [Table 5-1/5-3]
 if(rangeNm<=200){
  c.fillStyle=topo||terrain?"#14507E":"#0B2440";c.beginPath();
  for(const r of G.lakes)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,true);
  c.fill();
  c.strokeStyle="#2E7FC2";c.lineWidth=rangeNm<=50?2:1;c.beginPath();
  for(const rv of G.rivers)if(vis(rv.p))traceRing(c,rv.p,cx,cy,scale,rot,panX,panY,false);
  c.stroke(); }
 if(S.mfd.latLon!==false&&decl<=1){ // lat/lon grid [Table 5-1]
  const step=rangeNm>200?5:rangeNm>80?2:rangeNm>30?1:rangeNm>12?0.5:0.25;
  c.strokeStyle="rgba(160,180,200,0.35)";c.lineWidth=1;c.beginPath();
  for(let lon=Math.ceil(vb[0]/step)*step;lon<=vb[2];lon+=step){
   const[x1,y1]=projLL(lon,vb[1],cx,cy,scale,rot,panX,panY);
   const[x2,y2]=projLL(lon,vb[3],cx,cy,scale,rot,panX,panY);
   c.moveTo(x1,y1);c.lineTo(x2,y2);}
  for(let lat=Math.ceil(vb[1]/step)*step;lat<=vb[3];lat+=step){
   const[x1,y1]=projLL(vb[0],lat,cx,cy,scale,rot,panX,panY);
   const[x2,y2]=projLL(vb[2],lat,cx,cy,scale,rot,panX,panY);
   c.moveTo(x1,y1);c.lineTo(x2,y2);}
  c.stroke();
  if(opts.labels!==false)for(let lon=Math.ceil(vb[0]/step)*step;lon<=vb[2];lon+=step){
   const[x]=projLL(lon,S.lat,cx,cy,scale,rot,panX,panY);
   if(x>mx+24&&x<mx+mw-24)txt(c,Math.abs(lon).toFixed(step<1?2:0)+"W",x,my+mh-8,10,"rgba(200,215,230,0.8)","c");}
  if(opts.labels!==false)for(let lat=Math.ceil(vb[1]/step)*step;lat<=vb[3];lat+=step){
   const[,y]=projLL(S.lon,lat,cx,cy,scale,rot,panX,panY);
   if(y>my+14&&y<my+mh-14)txt(c,lat.toFixed(step<1?2:0)+"N",mx+26,y,10,"rgba(200,215,230,0.8)","c");}}
 if(decl===0){ // roads/cities/state borders: No Declutter only [Table 5-3]
  if(rangeNm<=300){ // freeway default 300, national/local hwy 30/15 [Table 5-1]
   for(const t of[2,1]){ if(t===2&&rangeNm>30)continue;
    c.strokeStyle=t===1?"rgba(230,225,205,0.85)":"rgba(170,170,170,0.6)";
    c.lineWidth=t===1?1.6:1;c.beginPath();
    for(const rd of G.roads)if(rd.t===t&&vis(rd.p))traceRing(c,rd.p,cx,cy,scale,rot,panX,panY,false);
    c.stroke(); } }
  if(opts.labels!==false&&rangeNm<=50){ // highway shields [App F]
   const seen=new Set();
   for(const rd of G.roads){ if(!rd.n||seen.has(rd.n)||!vis(rd.p))continue;
    const mid=rd.p.length>>2<<1;
    const[x,y]=projLL(rd.p[mid],rd.p[mid+1],cx,cy,scale,rot,panX,panY);
    if(x<mx+20||x>mx+mw-20||y<my+14||y>my+mh-14)continue;
    seen.add(rd.n);
    const w=Math.max(19,txtW(c,rd.n,10)+8);
    rect(c,x-w/2,y-8,w,16,"#C0C0C0",C.blk);
    rect(c,x-w/2,y-8,w,5,"#0000BF");
    txt(c,rd.n,x,y+3,10,C.blk,"c");
    mapLabelObstacles.push([x-w/2,y-8,x+w/2,y+8]); } }
  // state/province border dashed white [Appendix F], default range 800
  c.strokeStyle="rgba(255,255,255,0.55)";c.lineWidth=1;c.setLineDash([6,5]);c.beginPath();
  for(const r of G.states)if(vis(r))traceRing(c,r,cx,cy,scale,rot,panX,panY,false);
  c.stroke();c.setLineDash([]);
  if(opts.labels!==false&&rangeNm<=300){ // cities: large 800 / medium 100 / small 20 [Table 5-1]
   for(const city of G.cities){
    const lim=city.pop>200000?800:city.pop>50000?100:20;
    if(rangeNm>lim)continue;
    const[x,y]=projLL(city.lon,city.lat,cx,cy,scale,rot,panX,panY);
    if(x<mx+4||x>mx+mw-4||y<my+4||y>my+mh-4)continue;
    c.fillStyle="#B0B0B0";c.beginPath();
    c.arc(x,y,city.pop>200000?4:city.pop>50000?3:2,0,7);c.fill();
    if(rangeNm<=100){txt(c,city.n,x+7,y+1,11,C.blk);txt(c,city.n,x+6,y,11,"#D8D8D8");
     mapLabelObstacles.push([x+6,y-6,x+6+txtW(c,city.n,11),y+6]);} } }
  if(opts.labels!==false&&rangeNm<=75){ // river/lake names: No Declutter only [Table 5-3]
   const seen=new Set();
   for(const rv of G.rivers){ if(!rv.n||seen.has(rv.n)||!vis(rv.p))continue;
    const mid=rv.p.length>>2<<1;
    const[x,y]=projLL(rv.p[mid],rv.p[mid+1],cx,cy,scale,rot,panX,panY);
    if(x<mx+30||x>mx+mw-30||y<my+10||y>my+mh-10)continue;
    seen.add(rv.n);
    txt(c,rv.n.toUpperCase(),x+1,y+1,11,C.blk,"c");
    txt(c,rv.n.toUpperCase(),x,y,11,"#7FC4EE","c");
    const rw=txtW(c,rv.n.toUpperCase(),11);
    mapLabelObstacles.push([x-rw/2,y-6,x+rw/2,y+6]); } } }
}
function drawTerrain(c,mx,my,mw,mh,cx,cy,scale,rot){ // compat wrapper
 drawBasemap(c,mx,my,mw,mh,cx,cy,scale,rot,
  {rangeNm:mh/Math.max(scale,0.01)/4,topo:S.mfd.layers.TOPO,terrain:S.mfd.layers.TERRAIN}); }
const AIRSPACE_STYLE={ // Appendix F line symbols
 B:{col:"#3080FF",w:2,dash:[]},C:{col:"#C000C0",w:2,dash:[]},
 D:{col:"#3080FF",w:1.6,dash:[7,5]},M:{col:"#C000C0",w:3,dash:[1,5]},
 R:{col:"#3080FF",w:3,dash:[1,5]},P:{col:"#3080FF",w:3,dash:[1,5]},
 W:{col:"#3080FF",w:3,dash:[1,5]},A:{col:"#3080FF",w:3,dash:[1,5]},
 U:{col:"#3080FF",w:3,dash:[1,5]}};
function airspaceVisible(cls,rangeNm){ // Tables 5-2 default ranges + 5-3 declutter
 const decl=S.declutterLevel;
 if(cls==="B"||cls==="C")return decl<=1&&rangeNm<=200;
 if(cls==="D")return decl<=1&&rangeNm<=150;
 if(cls==="M"||cls==="R")return decl<=2&&rangeNm<=200;
 return decl<=1&&rangeNm<=200; }
function drawAirspace(c,cx,cy,scale,rot,clip,rangeNm,panX,panY){
 if(typeof MAP_DATA==="undefined")return;
 rangeNm=rangeNm||clip[3]/Math.max(scale,0.01)/4; // labelled range
 panX=panX??S.mfd.panX;panY=panY??S.mfd.panY;
 const vb=viewBox(cx,cy,scale,clip[0],clip[1],clip[2],clip[3],panX,panY);
 const labels=[];
 for(const a of MAP_DATA.airspace){
  if(!airspaceVisible(a.cls,rangeNm))continue;
  const st=AIRSPACE_STYLE[a.cls]||AIRSPACE_STYLE.U;
  for(const ar of a.areas){
   const b=ringBox(ar.r);
   if(b[2]<vb[0]||b[0]>vb[2]||b[3]<vb[1]||b[1]>vb[3])continue;
   c.strokeStyle=st.col;c.lineWidth=st.w;c.setLineDash(st.dash);c.beginPath();
   traceRing(c,ar.r,cx,cy,scale,rot,panX,panY,true);c.stroke();c.setLineDash([]);
   if(rangeNm<=100&&S.declutterLevel<=1)labels.push({a,ar,b}); } }
 // shelf labels: ceiling/floor hundreds (B/C), ceiling (D), name (SUA)
 const placed=[];
 for(const{a,ar,b}of labels){
  let lon=0,lat=0;for(let i=0;i<ar.r.length;i+=2){lon+=ar.r[i];lat+=ar.r[i+1];}
  lon/=ar.r.length/2;lat/=ar.r.length/2;
  if(typeof ringContains==="function"&&!ringContains(ar.r,lat,lon)){lon=(b[0]+b[2])/2;lat=(b[1]+b[3])/2;}
  const[x,y]=projLL(lon,lat,cx,cy,scale,rot,panX,panY);
  if(x<clip[0]+26||x>clip[0]+clip[2]-26||y<clip[1]+14||y>clip[1]+clip[3]-14)continue;
  if(placed.some(p=>Math.abs(p[0]-x)<54&&Math.abs(p[1]-y)<26))continue;
  const col=(AIRSPACE_STYLE[a.cls]||AIRSPACE_STYLE.U).col;
  const hund=v=>v==null?"":v===0?"SFC":String(Math.round(v/100));
  if(a.cls==="B"||a.cls==="C"){
   txt(c,hund(ar.c),x+1,y-6,12,C.blk,"c");txt(c,hund(ar.c),x,y-7,12,col,"c");
   LN(c,x-11,y+1,x+11,y+1,col,1);
   txt(c,hund(ar.f),x+1,y+10,12,C.blk,"c");txt(c,hund(ar.f),x,y+9,12,col,"c");
  }else if(a.cls==="D"){
   const s="["+hund(ar.c)+"]";
   txt(c,s,x+1,y+1,12,C.blk,"c");txt(c,s,x,y,12,col,"c");
  }else{
   const s=a.id.toUpperCase();
   txt(c,s,x+1,y+1,11,C.blk,"c");txt(c,s,x,y,11,col,"c"); }
  placed.push([x,y]);
  mapLabelObstacles.push([x-26,y-14,x+26,y+14]); }
}
function drawMapSymbols(c,cx,cy,scale,clip,extraObstacles){
 const rot=rotForOrient(),mx=clip?clip[0]:151,my=clip?clip[1]:56,mw=clip?clip[2]:873,mh=clip?clip[3]:686;
 // FPL polyline magenta w3 + cyan arrowhead barbs at active dest (proto)
 // inactive legs white, active leg magenta [guide]
 for(let i=0;i<S.fpl.length-1;i++){const a=wpt(S.fpl[i]),b=wpt(S.fpl[i+1]);if(!a||!b)continue;
  const[x1,y1]=proj(a,cx,cy,scale,rot),[x2,y2]=proj(b,cx,cy,scale,rot);
  LN(c,x1,y1,x2,y2,i===S.fplActive&&!S.directTo?C.mag:C.w,3);}
 const dest=activeDest();
 if(dest){const[x2,y2]=proj(dest,cx,cy,scale,rot);
  // Arrowhead barbs 10px cyan [E], along leg direction (prev FPL point ->
  // dest; ownship if dest is first leg), not ownship->dest bearing.
  const prev=wpt(S.fpl[S.fplActive])&&!S.directTo?wpt(S.fpl[S.fplActive]):null;
  const[x1,y1]=prev?proj(prev,cx,cy,scale,rot):[cx,cy],ang=Math.atan2(y2-y1,x2-x1);
  LN(c,x2,y2,x2-Math.cos(ang-0.42)*10,y2-Math.sin(ang-0.42)*10,C.cyn,2);
  LN(c,x2,y2,x2-Math.cos(ang+0.42)*10,y2-Math.sin(ang+0.42)*10,C.cyn,2);}
 if(S.directTo&&dest){const[x,y]=proj(dest,cx,cy,scale,rot);
  LN(c,cx,cy,x,y,C.mag,3);} // DTO leg solid magenta
 const syms=[],labs=[],pts=mapWpts();
 // Coincident-point suppression: a non-FPL intersection sitting on an
 // airport (or FPL waypoint) symbol is not drawn — guide declutter
 // removes intersections within the airport plan view, and stacked
 // symbol+label pairs are unreadable. FPL/active points always draw.
 const aptPts=pts.filter(p=>p.kind==="APT"||S.fpl.includes(p.id)||p.id===S.directTo)
  .map(p=>proj(p,cx,cy,scale,rot));
 // Supplementary points are range/declutter gated so wide ranges stay
 // readable (base WPTS keep declutterVisible() behaviour untouched):
 // extra non-towered APT hidden >50NM (and >20NM at declutter 0),
 // extra FIX/NDB hidden >50NM, extra VOR hidden >125NM.
 const rangeNm=mh/Math.max(scale,0.01);
 pts.forEach(p=>{if(!declutterVisible(p)&&!S.fpl.includes(p.id)&&p.id!==S.directTo)return;
  if(p.kind==="APT"&&!S.fpl.includes(p.id)&&p.id!==S.directTo){
   const labRange=rangeNm/4;
   if(!p.towered&&labRange>50)return;
   if(p.towered&&labRange>150)return;}
  if(p.extra){
   if(p.kind==="APT"&&!p.towered&&(rangeNm>50||(S.declutterLevel>=2&&rangeNm>20)))return;
   if((p.kind==="FIX"||p.kind==="NDB")&&rangeNm>50)return;
   if(p.kind==="VOR"&&rangeNm>125)return;}
  const[x,y]=proj(p,cx,cy,scale,rot);
  if(p.kind==="VOR"&&p.sub!=="DME"&&rangeNm>=2&&rangeNm<=80&&
     x>mx-160&&x<mx+mw+160&&y>my-160&&y<my+mh+160){
   // VOR compass rose [extracted: range idx>=10, ids 158/159/161;
   // 36 ticks, numeric labels every 30, magnetic orientation].
   // Radius from feature record [U]: 150px screen approx.
   const rr=150;
   c.save();c.strokeStyle="rgba(255,255,255,0.75)";c.lineWidth=1;
   c.beginPath();c.arc(x,y,rr,0,7);c.stroke();
   for(let d=0;d<360;d+=10){const a=(d+MAGVAR-rot-90)*Math.PI/180;
    LN(c,x+Math.cos(a)*0.95*rr,y+Math.sin(a)*0.95*rr,
       x+Math.cos(a)*rr,y+Math.sin(a)*rr,"rgba(255,255,255,0.75)",1);}
   for(let d=0;d<360;d+=30){const a=(d+MAGVAR-rot-90)*Math.PI/180;
    txt(c,String(d/10),x+Math.cos(a)*0.90*rr,y+Math.sin(a)*0.90*rr,11,C.w,"c");}
   {const a=(MAGVAR-rot-90)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a);
    // Magnetic-north arrow at radial 0, pointing outward.
    poly(c,[[x+ux*(rr+11),y+uy*(rr+11)],
            [x+ux*(rr-1)-uy*5,y+uy*(rr-1)+ux*5],
            [x+ux*(rr-1)+uy*5,y+uy*(rr-1)-ux*5]],C.w);}
   c.restore();}
  if(x<mx-14||x>mx+mw+14||y<my-14||y>my+mh+14)return;
  if(p.kind==="FIX"&&!S.fpl.includes(p.id)&&p.id!==S.directTo&&
     aptPts.some(([ax,ay])=>Math.hypot(ax-x,ay-y)<14))return;
  if(p.kind==="APT"&&p.rwyTrue!=null&&rangeNm<=40&&S.fpl.includes(p.id)){
   // Runway extension, FPL airports only: centreline dashes
   // beyond both thresholds of longest runway, 1.5 NM each end.
   const a=(p.rwyTrue-rot-90)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a);
   c.save();c.strokeStyle="rgba(255,255,255,0.55)";c.lineWidth=1.4;
   c.setLineDash([7,6]);c.beginPath();
   c.moveTo(x+ux*11,y+uy*11);c.lineTo(x+ux*(11+1.5*scale),y+uy*(11+1.5*scale));
   c.moveTo(x-ux*11,y-uy*11);c.lineTo(x-ux*(11+1.5*scale),y-uy*(11+1.5*scale));
   c.stroke();c.restore();}
  if(S.hold&&p.id===S.hold.fix){
   // Racetrack: two straights + two 180deg std-rate turns. Inbound
   // leg ends at fix; outbound offset to holding side (right of
   // inbound course for right turns). Turn radius from groundspeed
   // at 3deg/s: R(nm)=GS/(20*pi)... GS kt -> nm/s / omega.
   const h=S.hold,inb=(holdInbound(h)-rot-90)*Math.PI/180;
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
   txt(c,holdEntry(h,S.hdg)+" ENTRY",x,y+24,11,h.active?C.mag:C.w,"c");
   c.restore();}
  drawMapSymbol(c,p,x,y,1,rot);
  syms.push({x,y,r:p.kind==="NDB"?11:p.svc?14:10,p});
  labs.push({p,x,y});});
 // Labels decluttered around the map centre (ownship obstacle) and any
 // caller obstacles (compass-rose labels, range/heading boxes): alternate
 // sides first, skip the label if boxed in. Default right offset by
 // symbol info[2] [E]: airport plain 12, VOR/NDB 10, FIX 13.
 const baseObstacles=mapLabelObstacles;mapLabelObstacles=[];
 placeMapLabels(c,labs,syms,
  [[cx-12,cy-16,cx+12,cy+16],...baseObstacles,...(extraObstacles||[])],
  [mx,my,mx+mw,my+mh],14,{APT:12,VOR:10,NDB:13,FIX:13,USER:8}); // NDB 13: redrawn ellipse half-width 10.5 would touch label at 10
}
function dataBarValue(k){const d=activeDest(),dis=d?distNm({lat:S.lat,lon:S.lon},d):0,
 brg=d?brgTo({lat:S.lat,lon:S.lon},d):0,ete=S.gs>5&&d?dis/S.gs:0;
 const eta=new Date(Date.now()+ete*3600e3);
 const m={GS:U.spd(S.gs),DTK:d?dispAngle(dtkLeg())+"°":"---", // DTK = leg course
 TRK:dispAngle(S.trk)+"°",ETE:Math.floor(ete)+":"+String(Math.round((ete%1)*60)).padStart(2,"0"),
 DIS:U.dis(dis),BRG:dispAngle(brg)+"°",XTK:xtkNm().toFixed(2),TAS:U.spd(S.tas),
 ESA:U.alt(3200),MSA:U.alt(2700), // synthetic enroute/min safe alt [labelled]
 TKE:Math.round(angDiff(S.trk,dtkLeg()))+"°",
 VSR:(ete>0?Math.round((S.alt-(d?(d.elev||0)+1000:0))/(ete*60)):0)+"FPM",
 ETA:String(eta.getUTCHours()).padStart(2,"0")+":"+String(eta.getUTCMinutes()).padStart(2,"0")};
 return m[k]||"---";}
function drawOwnshipMap(c,x,y,deg){
 c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.scale(1.15,1.15);
 poly(c,[[0,-15],[3,-4],[15,5],[15,9],[3,5],[3,12],[6,15],[6,17],[0,15],[-6,17],[-6,15],[-3,12],[-3,5],[-15,9],[-15,5],[-3,-4]],"#E8E8E8",C.blk,1);
 c.restore();}
function drawNavMap(c){
 const mx=151,my=56,mw=873,mh=686,cx=mx+mw/2;
 const cy=S.mfd.orient==="N-UP"?my+mh/2:my+mh*2/3; // ownship anchor by orientation
 const rangeNm=RANGE_STEPS[S.mfd.rangeIdx]||20;S.mfd.range=rangeNm;
 const scale=mh/Math.max(rangeNm,0.1),rot=rotForOrient(); // scale fix: mh/range (was mh/4/range, 4x bug)
 c.save();c.beginPath();c.rect(mx,my,mw,mh);c.clip();
 drawTerrain(c,mx,my,mw,mh,cx,cy,scale,rot);
 drawAirspace(c,cx,cy,scale,rot,[mx,my,mw,mh]);
 // Compass rose r171: black w3 under, white w1; major ticks 0.95r every
 // 10deg, minor 0.98r offset 5deg, labels 0.90r every 30deg halo.
 // Rose/range/heading label boxes are declutter obstacles so waypoint
 // labels near the ring (HUO, KLDJ, ...) move aside instead of stacking.
 const r=171,mapObstacles=[[845,56,926,84],[838,98,928,114]];
 for(let d=0;d<360;d+=30){const a=(d-rot-90)*Math.PI/180,
  lx=cx+Math.cos(a)*0.90*r,ly=cy+Math.sin(a)*0.90*r;
  const s=d===0?"N":d===90?"E":d===180?"S":d===270?"W":String(d/10),lw=txtW(c,s,14);
  mapObstacles.push([lx-lw/2-2,ly-9,lx+lw/2+2,ly+9]);}
 {const qx0=cx+0.7071*r,qy0=cy-0.7071*r,qw0=txtW(c,RANGE_LABELS[S.mfd.rangeIdx]||"",14)+6;
  mapObstacles.push([qx0-qw0/2-2,qy0-13,qx0+qw0/2+2,qy0+13]);}
 drawMapSymbols(c,cx,cy,scale,null,mapObstacles);
 for(const[col,w]of[[C.blk,3],[C.w,1]]){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(cx,cy,r,0,7);c.stroke();
  for(let d=0;d<360;d+=5){const major=d%10===0,ri=major?0.95*r:0.98*r,a=(d-rot-90)*Math.PI/180;
   LN(c,cx+Math.cos(a)*ri,cy+Math.sin(a)*ri,cx+Math.cos(a)*r,cy+Math.sin(a)*r,col,w);}}
 for(let d=0;d<360;d+=30){const a=(d-rot-90)*Math.PI/180,
  lx=cx+Math.cos(a)*0.90*r,ly=cy+Math.sin(a)*0.90*r;
  const s=d===0?"N":d===90?"E":d===180?"S":d===270?"W":String(d/10);
  txt(c,s,lx+1,ly+1,14,C.blk,"c");txt(c,s,lx,ly,14,C.w,"c");}
 // Quarter-range label at NE 45deg ring point: box w=text+6 h22, inner
 // (x+1,y+1,w-3,h-3), corner lines [E frame 0x1000fe60, as prototype]
 const qx=cx+0.7071*r,qy=cy-0.7071*r,qs=RANGE_LABELS[S.mfd.rangeIdx]||"",qw=txtW(c,qs,14)+6;
 rect(c,qx-qw/2,qy-11,qw,22,"#808080");rect(c,qx-qw/2+1,qy-10,qw-3,19,"#404040");
 for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]])
  LN(c,qx+sx*qw/2,qy+sy*11,qx+sx*(qw/2-3),qy+sy*8,"#404040",1);
 txt(c,qs,qx,qy,14,C.w,"c");
 drawOwnshipMap(c,cx,cy,S.hdg-rot);
 // Heading box 81x28 field x845 (abs y56), same frame + corner lines,
 // arrow 24x24 quad at (846,58) redrawn, text centred x898 pix17
 rect(c,845,56,81,28,"#808080");rect(c,846,57,78,25,"#404040");
 for(const[sx,sy]of[[845,56],[926,56],[845,84],[926,84]])
  LN(c,sx,sy,sx+(sx===845?3:-3),sy+(sy===56?3:-3),"#404040",1);
 c.save();c.translate(858,70);c.rotate((S.hdg-rot)*Math.PI/180);
 poly(c,[[0,-9],[5,7],[0,3],[-5,7]],C.w);c.restore();
 txt(c,String(Math.round(wrap360(S.hdg))||360).padStart(3,"0")+"°",898,70,17,C.w,"c");
 // Orientation label strings [E enum]: NORTH UP/TRACK UP/DTK UP/HDG UP
 txt(c,{"N-UP":"NORTH UP","TRK-UP":"TRACK UP","DTK-UP":"DTK UP","HDG-UP":"HDG UP"}[S.mfd.orient]||S.mfd.orient,926,106,14,C.w,"r");
 // Cursor crosshair: segments centre +-10 to +-25 both axes [E 0x1001d960];
 // colour pair [U], white assumed. No CURSOR text in extracted overlays.
 if(S.mfd.cursorOn){const px=cx+S.mfd.panX,py=cy+S.mfd.panY;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])
   LN(c,px+dx*10,py+dy*10,px+dx*25,py+dy*25,C.w,1);
  const near=nearest(null)[0];
  if(near){rect(c,px+28,py-14,170,28,C.blk,C.w);
   txt(c,near.id+" "+U.dis(near.dist),px+34,py,14,C.cyn);}} // cursor info box
 // synthetic layer overlays (values labelled synthetic in PROGRESS)
 if(S.mfd.layers.TRAFFIC){c.strokeStyle=C.cyn;c.beginPath();c.arc(cx+120,cy-90,10,0,7);c.stroke();txt(c,"TFC +02",cx+120,cy-112,12,C.cyn,"c");}
 if(S.mfd.layers.STRMSCP)for(let i=0;i<4;i++){c.strokeStyle=C.yel;c.beginPath();c.arc(cx,cy,60+i*35,Math.PI*1.05,Math.PI*1.55);c.stroke();}
 {const prods=[];if(S.mfd.layers.NEXRAD)prods.push("NEXRAD");
  if(S.mfd.layers["XM LTNG"])prods.push("LTNG");
  if(S.mfd.page==="WX"){for(const k in mfdSoftInit().wxProd)
    if(mfdSoftInit().wxProd[k]&&k!=="LEGEND"&&!prods.includes(k))prods.push(k);
   if(mfdSoftInit().wxWind!=="OFF")prods.push("WIND");
   if(mfdSoftInit().wxSfc!=="OFF")prods.push("SFC");}
  if(prods.length)drawWxOverlay(c,cx,cy,scale,rot,[mx,my,mw,mh],prods);}
 if(S.mfd.layers.AIRWAYS&&typeof FAA_AIRWAYS!=="undefined"){
  // Real airways from FAA CIFP ER records [public domain]; softkey
  // cycle ON(all)/LO(V,T)/HI(J,Q).
  const mode=mfdSoftInit().airwy||1;
  // Guide: low airways gray, high green, high drawn on top; no labels.
  for(const cls of["L","H"])for(const aw of FAA_AIRWAYS){
   if(aw.cls!==cls)continue;
   if(mode===2&&cls!=="L")continue; if(mode===3&&cls!=="H")continue;
   c.strokeStyle=cls==="H"?"rgba(0,200,80,0.75)":"rgba(170,170,170,0.65)";
   c.lineWidth=1.2;c.beginPath();
   for(let i=0;i<aw.p.length;i+=2){
    const[x,y]=projLL(aw.p[i],aw.p[i+1],cx,cy,scale,rot,S.mfd.panX,S.mfd.panY);
    i?c.lineTo(x,y):c.moveTo(x,y);}
   c.stroke();}}
 if(S.mfd.layers.RADAR)txt(c,"RADAR (synthetic)",mx+10,my+mh-12,12,C.cyn);
 c.restore();
 {const prods=wxActiveProducts();
  if(prods.length&&(S.mfd.page==="WX"||S.mfd.page==="NAVMAP"))
   drawWxAges(c,prods,926,92);
  if(S.mfd.page==="WX"){if(!mfdSoftInit().wxProd.LEGEND)
    txt(c,wxSourceShort(),mx+8,my+mh-10,11,"#A0A0A0");
   if(mfdSoftInit().wxProd.LEGEND)drawWxLegend(c,prods);}}
}

/* ---- Weather data link presentation (guide ch.6) ---- */
function wxActiveProducts(){const m=mfdSoftInit(),out=[];
 if(S.mfd.page==="WX"){for(const k in m.wxProd)if(m.wxProd[k]&&k!=="LEGEND")out.push(k);
  if(m.wxWind!=="OFF")out.push("WIND"); if(m.wxSfc!=="OFF")out.push("SFC");}
 else{if(S.mfd.layers.NEXRAD)out.push("NEXRAD");
  if(S.mfd.layers["XM LTNG"])out.push("LTNG");}
 return out.filter(k=>!wxExpired(k));}
function drawWxAges(c,prods,x,y){ // age box upper right [guide Fig 6-2]:
 // PRODUCT-MM rows, yellow past half expiry, removed at expiry (Table 6-1)
 const rows=prods.slice(0,6); if(!rows.length)return;
 const w=118,h=rows.length*20+8;
 rect(c,x-w,y,w,h,C.blk,C.w);
 rows.forEach((k,i)=>{const half=wxAgeMin(k)>(WX_EXPIRY[k]||60)/2;
  txt(c,wxAgeLabel(k),x-8,y+14+i*20,14,half?C.yel:C.w,"r");});}
const _radarImgs={};
function drawRadarTiles(c,cx,cy,scale,rot,clip){
 if(!WX.radar||typeof Image==="undefined")return false;
 const z=clamp(Math.round(Math.log2(360*54.6*scale/256)),3,7),n=2**z;
 const lon2x=lo=>(lo+180)/360*n, lat2y=la=>{const r=la*Math.PI/180;
  return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;};
 const x2lon=x=>x/n*360-180, y2lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
 const halfLon=(clip[2]/2)/(54.6*scale),halfLat=(clip[3]/2)/(60*scale);
 const x0=Math.floor(lon2x(S.lon-halfLon*1.5)),x1=Math.floor(lon2x(S.lon+halfLon*1.5));
 const y0=Math.floor(lat2y(S.lat+halfLat*1.5)),y1=Math.floor(lat2y(S.lat-halfLat*1.5));
 c.save();c.translate(cx,cy);c.rotate(-rot*Math.PI/180);c.translate(-cx,-cy);
 c.globalAlpha=0.82;
 for(let tx=x0;tx<=x1;tx++)for(let ty=y0;ty<=y1;ty++){
  if(ty<0||ty>=n)continue;
  const key=WX.radar.path+"/"+z+"/"+tx+"/"+ty;
  let im=_radarImgs[key];
  if(!im){im=new Image();im.crossOrigin="anonymous";
   im.src=WX.radar.host+WX.radar.path+"/256/"+z+"/"+tx+"/"+ty+"/6/1_1.png";
   _radarImgs[key]=im;}
  if(!im.complete||!im.naturalWidth)continue;
  const lo0=x2lon(tx),lo1=x2lon(tx+1),la0=y2lat(ty),la1=y2lat(ty+1);
  const sx=cx+(lo0-S.lon)*54.6*scale+S.mfd.panX, sy=cy-(la0-S.lat)*60*scale+S.mfd.panY;
  c.drawImage(im,sx,sy,(lo1-lo0)*54.6*scale,(la0-la1)*60*scale);}
 c.globalAlpha=1;c.restore();return true;}
function drawWxCells(c,cx,cy,scale,rot,clip,mode){ // sample NEXRAD blocks /
 // ECHO TOP / CLD TOP tinted cells [guide: blocky, colour = severity/alt]
 const bs=Math.max(6,2.2*scale); // ~4km2 blocks at 30nm [guide]
 for(const p of WX.nexradCells){const[x,y]=proj(p,cx,cy,scale,rot);
  if(x<clip[0]-bs||x>clip[0]+clip[2]+bs||y<clip[1]-bs||y>clip[1]+clip[3]+bs)continue;
  let col;
  if(mode==="NEXRAD")col=wxDbzCol(p.dbz);
  else{const top=18000+(p.dbz-18)*700; // synthetic echo/cloud top ft
   col=top>38000?"#F800FD":top>32000?"#FD0000":top>26000?"#FDF802":
       top>20000?"#02FD02":"#019FF4";}
  c.globalAlpha=0.78;rect(c,x-bs/2,y-bs/2,bs,bs,col);c.globalAlpha=1;}}
function drawMetarFlag(c,x,y,cat){ // coloured flag at airport [guide Fig 6-25/27]
 const col=WX_CAT_COL[cat]||WX_CAT_COL.UNKNOWN;
 LN(c,x,y,x,y-13,C.w,1);
 poly(c,[[x,y-13],[x+11,y-9.5],[x,y-6]],col,C.blk,1);}
function drawWindBarb(c,x,y,dir,kt){ // shaft toward FROM direction, feathers
 const a=(dir-90)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),L=26;
 LN(c,x,y,x+ux*L,y+uy*L,C.w,2);
 let rem=Math.round(kt/5)*5,px=x+ux*L,py=y+uy*L;
 const feather=(len)=>{LN(c,px,py,px-ux*4-uy*len,py-uy*4+ux*len,C.w,2);
  px-=ux*5;py-=uy*5;};
 if(rem>=50){poly(c,[[px,py],[px-ux*9-uy*9,py-uy*9+ux*9],[px-ux*9,py-uy*9]],C.w);
  px-=ux*11;py-=uy*11;rem-=50;}
 while(rem>=10){feather(10);rem-=10;}
 if(rem>=5)feather(6);
 if(kt<3){c.strokeStyle=C.w;c.lineWidth=3;c.beginPath();c.arc(x,y,5,0,7);c.stroke();}}
function drawWxOverlay(c,cx,cy,scale,rot,clip,prods){
 const has=k=>prods.includes(k)&&!wxExpired(k);
 const P=(la,lo)=>proj({lat:la,lon:lo},cx,cy,scale,rot);
 const polyLL=(pts,fill,stroke,lw,dash)=>{c.beginPath();
  pts.forEach((q,i)=>{const[x,y]=P(q[0],q[1]);i?c.lineTo(x,y):c.moveTo(x,y);});
  c.closePath();if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.setLineDash(dash||[]);
   c.stroke();c.setLineDash([]);}};
 if(has("NEXRAD")){ // live tiles if fetched, else sample blocks
  if(!(WX.live.NEXRAD&&drawRadarTiles(c,cx,cy,scale,rot,clip)))
   drawWxCells(c,cx,cy,scale,rot,clip,"NEXRAD");}
 if(has("ECHO TOP")){if(WX.live["ECHO TOP"]){ // storm-attr tops (kft)
   for(const p of WX.echoTops){const[x,y]=P(p.lat,p.lon);
    if(x<clip[0]||x>clip[0]+clip[2]||y<clip[1]||y>clip[1]+clip[3])continue;
    const col=p.topFt>38000?"#F800FD":p.topFt>32000?"#FD0000":
      p.topFt>26000?"#FDF802":p.topFt>20000?"#02FD02":"#019FF4";
    c.globalAlpha=0.78;rect(c,x-11,y-11,22,22,col);c.globalAlpha=1;
    txt(c,String(Math.round(p.topFt/1000)),x,y,12,C.blk,"c");}}
  else drawWxCells(c,cx,cy,scale,rot,clip,"ECHO");}
 if(has("CLD TOP"))drawWxCells(c,cx,cy,scale,rot,clip,"CLD");
 if(has("SIG/AIR"))for(const s of WX.sigair){ // SIGMET red, AIRMET yellow
  const col=s.kind==="SIGMET"?"#FF2020":"#FFFF00";
  polyLL(s.poly,null,col,2.5,s.kind==="AIRMET"?[9,6]:[]);
  const[x,y]=P(s.poly[0][0],s.poly[0][1]);
  txt(c,s.kind,x+4,y+14,12,col);}
 if(has("COUNTY"))for(const s of WX.county){
  polyLL(s.poly,"rgba(255,128,0,0.13)","#FF8000",2);
  const[x,y]=P(s.poly[0][0],s.poly[0][1]);txt(c,(s.event||"COUNTY").toUpperCase().slice(0,22),x+4,y+14,11,"#FF8000");}
 if(has("FRZ LVL"))for(const f of WX.frz){c.strokeStyle="#00FFFF";c.lineWidth=2;
  c.beginPath();f.pts.forEach((q,i)=>{const[x,y]=P(q[0],q[1]);i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
  const q=f.pts[Math.floor(f.pts.length/2)];const[x,y]=P(q[0],q[1]);
  txt(c,(f.ft/1000)+"K",x+3,y-6,12,C.cyn);}
 if(has("SFC")){const sel=mfdSoftInit().wxSfc;
  const fronts=sel==="CURRENT"||!WX.sfcFcst[sel]?WX.sfc:WX.sfcFcst[sel];
  for(const f of fronts||[]){
   if(f.kind==="H"||f.kind==="L"){const[x,y]=P(f.pts[0][0],f.pts[0][1]);
    txt(c,f.kind,x,y,20,f.kind==="H"?"#3060FF":"#FF2020","c");
    if(f.mb)txt(c,String(f.mb),x,y+18,11,C.w,"c");continue;}
   const col={COLD:"#3060FF",WARM:"#FF2020",STNRY:"#FF00FF",
     OCFNT:"#B060FF",TROF:"#C08040"}[f.kind]||C.w;
   c.strokeStyle=col;c.lineWidth=f.kind==="TROF"?2:3;
   c.setLineDash(f.kind==="TROF"?[8,6]:[]);c.beginPath();
   f.pts.forEach((q,i)=>{const[x,y]=P(q[0],q[1]);i?c.lineTo(x,y):c.moveTo(x,y);});
   c.stroke();c.setLineDash([]);
   f.pts.slice(1,-1).forEach((q,i)=>{const[x,y]=P(q[0],q[1]);
    const kind=f.kind==="STNRY"?(i%2?"WARM":"COLD"):f.kind;
    if(kind==="COLD"||kind==="OCFNT")poly(c,[[x,y],[x-12,y-7],[x-12,y+7]],col);
    else if(kind==="WARM"){c.beginPath();c.arc(x,y,8,Math.PI/2,Math.PI*1.5);
     c.fillStyle=col;c.fill();}});}}
 if(has("CYCLONE"))for(const cy2 of WX.cyclones||[]){
  if(cy2.track&&cy2.track.length>1){c.strokeStyle="#FF00FF";c.lineWidth=2;
   c.setLineDash([6,5]);c.beginPath();
   cy2.track.forEach((q,i)=>{const[x,y]=P(q[0],q[1]);i?c.lineTo(x,y):c.moveTo(x,y);});
   c.stroke();c.setLineDash([]);}
  if(cy2.lat!=null){const[x,y]=P(cy2.lat,cy2.lon);
   txt(c,"@ "+cy2.name+(cy2.maxwind?" "+cy2.maxwind+"KT":"")+
     (cy2.mslp?" "+cy2.mslp+"MB":""),x,y,14,C.mag,"c");}}
 if(has("WIND")){const alt=mfdSoftInit().wxWind==="SFC"?0:parseInt(mfdSoftInit().wxWind)||3000;
  for(const p of WX.windGrid){const[x,y]=P(p.lat,p.lon);
   if(x<clip[0]+16||x>clip[0]+clip[2]-16||y<clip[1]+16||y>clip[1]+clip[3]-16)continue;
   const w=windAloft(p.lat,p.lon,alt);if(w)drawWindBarb(c,x,y,w.dir-rot,w.kt);}}
 if(has("LTNG"))for(const p of WX.ltng){const[x,y]=P(p.lat,p.lon);
  poly(c,[[x+2,y-9],[x-4,y+1],[x,y+1],[x-2,y+9],[x+5,y-2],[x+1,y-2]],C.yel,C.blk,1);}
 if(has("CELL MOV"))for(const s of WX.cells){const[x,y]=P(s.lat,s.lon);
  rect(c,x-7,y-7,14,14,null,C.yel); // yellow square + orange arrow [guide]
  const a=(s.dir-rot-90)*Math.PI/180;
  LN(c,x,y,x+Math.cos(a)*30,y+Math.sin(a)*30,"#FF8000",3);
  poly(c,[[x+Math.cos(a)*38,y+Math.sin(a)*38],
   [x+Math.cos(a+2.6)*10,y+Math.sin(a+2.6)*10],
   [x+Math.cos(a-2.6)*10,y+Math.sin(a-2.6)*10]],"#FF8000");}
 if(has("METAR"))for(const id in WX.metars){const w=wpt(id);if(!w)continue;
  const[x,y]=P(w.lat,w.lon);
  if(x<clip[0]+8||x>clip[0]+clip[2]-16||y<clip[1]+16||y>clip[1]+clip[3]-8)continue;
  drawMetarFlag(c,x+9,y-6,WX.metars[id].cat);}}
function drawWxLegend(c,prods){ // LEGEND window [guide Fig 6-11/27]: right panel
 c.save();c.translate(151+577,56);
 rect(c,0,0,296,686,"#404040",C.w);
 txt(c,"WEATHER LEGENDS",148,28,17,C.w,"c");
 let y=60;const head=t=>{txt(c,t,19,y,14,C.cyn);y+=20;};
 if(prods.includes("NEXRAD")||!prods.length){head("NEXRAD REFLECTIVITY (dBZ)");
  for(let i=WX_DBZ.length-1;i>=0;i--){rect(c,26,y-10,34,13,WX_DBZ[i][1]);
   txt(c,">"+WX_DBZ[i][0],70,y,12,C.w);y+=15;}
  txt(c,"NO COVERAGE: GREY-PURPLE",19,y,12,"#C0A0C0");y+=24;}
 if(prods.includes("METAR")){head("METAR FLAGS");
  for(const k of["VFR","MVFR","IFR","LIFR","UNKNOWN"]){
   drawMetarFlag(c,30,y+4,k);txt(c,k,52,y,13,C.w);y+=17;} y+=2;}
 if(prods.includes("SIG/AIR")){head("SIGMET / AIRMET");
  LN(c,19,y-5,55,y-5,"#FF2020",3);txt(c,"SIGMET",64,y,13,C.w);y+=20;
  c.strokeStyle=C.yel;c.setLineDash([7,5]);c.beginPath();c.moveTo(19,y-5);
  c.lineTo(55,y-5);c.stroke();c.setLineDash([]);
  txt(c,"AIRMET",64,y,13,C.w);y+=24;}
 if(prods.includes("WIND")){head("WINDS ALOFT "+mfdSoftInit().wxWind);
  drawWindBarb(c,44,y+4,270,25);txt(c,"25KT (BARB)",84,y,13,C.w);y+=26;}
 if(prods.includes("SIG/AIR")&&WX.pireps.length){head("PIREPS (NEAREST)");
  for(const pr of WX.pireps.slice(0,3)){
   txt(c,(pr.urgent?"UUA ":"UA ")+(pr.aircraft||"")+" FL"+
     String(Math.round((pr.fl||0)/100)).padStart(3,"0")+
     (pr.turb?" TB "+pr.turb:"")+(pr.icing?" IC "+pr.icing:""),
     19,y,12,pr.urgent?"#FF2020":C.w);y+=20;} y+=6;}
 txt(c,wxSourceShort(),148,640,11,"#C0C0C0","c");
 txt(c,"LEGEND / CLR TO CLOSE",148,664,12,"#C0C0C0","c");
 c.restore();}
function drawWxInfo(c,id){ // Weather Information page panel: AIRPORT / METAR
 // decoded then raw / TAF raw [guide Fig 6-26; stream 0xfee50 boxes]
 const m=WX.metars[id],w=wpt(id); if(!w)return;
 c.save();c.translate(151+577,56);
 rect(c,0,0,296,686,"#404040",C.w);
 txt(c,"WEATHER INFORMATION",148,28,15,C.w,"c");
 gbox(c,19,47,256,64,"AIRPORT");val(c,id+"  "+w.name.slice(0,18),26,84);
 if(m){txt(c,m.cat,268,84,17,WX_CAT_COL[m.cat]||C.w,"r");
  gbox(c,19,127,256,250,"METAR");
  const dec=[["WIND",m.wspd==null?"---":(m.wdir==null?"VRB":String(m.wdir).padStart(3,"0")+"°")+
     " AT "+m.wspd+"KT"+(m.wgust?" G"+m.wgust:"")],
    ["VISIBILITY",m.vis==null?"---":m.vis+"SM"],
    ["WEATHER",m.wx.length?m.wx.join(" "):"NONE"],
    ["SKY",m.clouds.length?m.clouds.map(x=>x.cover+(x.base<99999?" "+x.base:"")).join(" "):"---"],
    ["TEMP/DEWPT",(m.temp??"--")+"°C / "+(m.dewp??"--")+"°C"],
    ["ALTIMETER",m.altim?m.altim.toFixed(2)+" IN":"---"]];
  dec.forEach((r,i)=>{lab(c,r[0],26,161+i*30);val(c,r[1],268,161+i*30,"r");});
  // raw wrapped
  let line="",ly=161+dec.length*30+6;
  for(const word of m.raw.split(/\s+/)){if((line+" "+word).length>30){
    txt(c,line,26,ly,12,C.w);ly+=20;line=word;}else line=line?line+" "+word:word;}
  if(line)txt(c,line,26,ly,12,C.w);
 } else {gbox(c,19,127,256,80,"METAR");lab(c,"NO METAR AVAILABLE",26,170);}
 gbox(c,19,397,256,190,"TAF");
 const taf=WX.tafs[id];
 if(taf){let line="",ly=433;
  for(const word of taf.split(/\s+/)){if((line+" "+word).length>30){
    txt(c,line,26,ly,12,C.w);ly+=20;line=word;}else line=line?line+" "+word:word;}
  if(line)txt(c,line,26,ly,12,C.w);}
 else lab(c,WX.live.TAF?"NO TAF FOR THIS AIRPORT":"NO TAF AVAILABLE (SAMPLE)",26,440);
 txt(c,((WX.live.METAR?"LIVE METAR - IEM":"SAMPLE METAR")+
   (WX.live.TAF?" / LIVE TAF - IEM":""))+"  CLR: CLOSE",148,640,11,"#C0C0C0","c");
 c.restore();}

// Group box type88: black fill, white border, title straddling top edge
function gbox(c,x,y,w,h,title){rect(c,x,y,w,h,C.blk,C.w);
 if(title){const tw=txtW(c,title,14);rect(c,x+6,y-9,tw+10,18,C.blk);txt(c,title,x+10,y,14,C.w);}}
// Prototype lab/val anchors are baselines: cap-ink centres y-6 (cap12) /
// y-7.5 (cap15) — measured ink rows proto vs app (+8px app error before).
function lab(c,s,x,y){txt(c,s,x,y-6,14,C.w);}
function val(c,s,x,y,align){txt(c,s,x,y-8,17,C.cyn,align);}
function drawFPL(c){
 // VIEW stateful: WIDE = full-width table (wide view stream f9de0 approx),
 // NARROW = map + table; columns LEG-LEG or CUM [E softkey positions]
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 const wide=S.mfd.fplView==="WIDE",bx=wide?26:447,bw=wide?820:420;
 if(!wide){c.save();c.beginPath();c.rect(0,0,447,686);c.clip();
  const cx=180,cy=470,scale=686/Math.max(RANGE_STEPS[S.mfd.rangeIdx]||20,0.1);
  drawTerrain(c,0,0,447,686,cx,cy,scale,rotForOrient());
  drawMapSymbols(c,cx,cy,scale,[0,0,447,686]);
  if(S.mfd.layers.NEXRAD)drawWxOverlay(c,cx,cy,scale,rotForOrient(),[0,0,447,686],["NEXRAD"]);
  drawOwnshipMap(c,cx,cy,S.hdg-rotForOrient());c.restore();
  if(S.mfd.layers.NEXRAD)drawWxAges(c,["NEXRAD"],439,8);}
 gbox(c,bx,24,bw,423,"ACTIVE FLIGHT PLAN");
 {const L=aprLoaded();val(c,(S.fpl[0]||"")+"/ "+(L?L.apt:(S.fpl[S.fpl.length-1]||"")),bx+14,56);
  if(L&&S.proc.notGps)txt(c,"NOT APPROVED FOR GPS",bx+bw-14,56,14,C.yel,"r");}
 const cxD=bx+bw*(wide?0.30:0.54),cxDis=bx+bw*(wide?0.40:0.72),
       cxAlt=wide?bx+bw*0.50:bx+bw-14,cxFuel=bx+bw*0.62,cxEte=bx+bw*0.72,
       cxEta=bx+bw*0.82,cxBrg=bx+bw*0.90,cxWnd=bx+bw-14;
 txt(c,"DTK",cxD,97,14,C.w,"c");
 txt(c,S.mfd.fplCols==="CUM"?"CUM":"DIS",cxDis,97,14,C.w,"c");
 txt(c,"ALT",cxAlt,97,14,C.w,wide?"c":"r");
 if(wide){txt(c,"FUEL REM",cxFuel,97,14,C.w,"c");txt(c,"ETE",cxEte,97,14,C.w,"c");
  txt(c,"ETA",cxEta,97,14,C.w,"c");txt(c,"BRG",cxBrg,97,14,C.w,"c");
  txt(c,"WIND*",cxWnd,97,14,C.w,"r");} // oracle WIDE cols; WIND* Guy extension, legacy absent
 LN(c,bx,106,bx+bw,106,C.w,1);
 {const rows=fplRows(),vis=11; // scroll window keeps cursor/active visible
  let off=0; const focus=S.mfd.cursorOn?rows.findIndex(r=>r.idx===S.fplCursor)
    :rows.findIndex(r=>r.idx===S.fplActive+1);
  if(rows.length>vis&&focus>=vis)off=Math.min(focus-vis+2,rows.length-vis);
  rows.slice(off,off+vis).forEach((r,ri)=>{const y=129+30*ri;
   if(r.type!=="wpt"){ // approach / missed header line [guide]
    LN(c,bx+8,y-14,bx+bw-8,y-14,"#808080",1);
    txt(c,r.label,bx+26,y-2,14,r.type==="missed"?"#C0C0C0":C.mag);
    if(r.type==="header"&&S.proc.active)
     txt(c,S.proc.susp?"SUSP":S.proc.missedActive?"MISSED ACTIVE":"ACTIVE",bx+bw-14,y-2,14,C.mag,"r");
    return; }
   const id=r.id,i=r.idx,st=i>0?legStats(i-1):null;
   if(S.mfd.cursorOn&&i===S.fplCursor)rect(c,bx+8,y-20,bw-16,24,"rgba(0,255,255,0.16)");
   if(i===S.fplActive){c.strokeStyle=C.mag;c.lineWidth=3;c.beginPath();
    c.moveTo(bx+19,y-15);c.lineTo(bx+12,y-15);c.lineTo(bx+12,y+15);c.lineTo(bx+19,y+15);c.stroke();}
   const ind=r.region==="enroute"?0:18; // approach/missed legs indented under header
   val(c,id,bx+26+ind,y);
   if(st){val(c,dispAngle(st.dtk)+"°",cxD,y,"c");
    val(c,U.dis(S.mfd.fplCols==="CUM"?st.cum:st.dis),cxDis,y,"c");
    if(wide){const lw=legWind(i-1),ete=S.gs>5?st.dis/S.gs:0;
     val(c,U.fuel(Math.max(0,(S.engine.galRem??60)-ete*S.engine.ff)),cxFuel,y,"c");
     val(c,Math.floor(ete)+":"+String(Math.round((ete%1)*60)).padStart(2,"0"),cxEte,y,"c");
     const eta=new Date(Date.now()+ete*3600000);
     val(c,String(eta.getUTCHours()).padStart(2,"0")+":"+String(eta.getUTCMinutes()).padStart(2,"0"),cxEta,y,"c");
     val(c,dispAngle(brgTo({lat:S.lat,lon:S.lon},wpt(id)))+"°",cxBrg,y,"c");
     if(lw)val(c,String(lw.dir).padStart(3,"0")+"°/"+lw.kt+
       (lw.head>0?" H"+lw.head:lw.head<0?" T"+(-lw.head):""),cxWnd,y,"r");}}
   const la=S.mfd.legAlt[i];
   val(c,la!=null?U.alt(la):"_____",cxAlt,y,wide?"c":"r");});
  if(off>0)txt(c,"▲",bx+bw-14,120,12,C.w,"r");
  if(off+vis<rows.length)txt(c,"▼",bx+bw-14,129+30*vis-6,12,C.w,"r");}
 if(wide)txt(c,"*WIND extension - live winds aloft, not legacy G1000",bx+14,440,12,"#C0C0C0");
 if(S.fplEdit)val(c,"EDIT: "+S.fplEdit+"▮",bx+26,129+30*(S.fpl.length+1));
 if(S.mfd.atkEdit||S.mfd.atkOfst)lab(c,"ATK OFST "+S.mfd.atkOfst.toFixed(1)+"NM",bx+14,430);
 gbox(c,bx,471,bw,134,"CURRENT VNV PROFILE"+(S.vnv.edit?" - EDIT":""));
 const vc=vnvCalc(),vf=S.vnv.edit?S.vnv.field:-1;
 const hl=(f,x,y,w)=>{if(vf===f)rect(c,x,y-20,w,26,"rgba(0,255,255,0.18)");};
 lab(c,"ACTIVE VNV WPT",bx+7,501);hl(0,bx+193,501,bw-200);
 val(c,vc?vc.wpt:"_____",bx+bw-160,501,"r");
 txt(c,"at",bx+bw-148,493,17,C.cyn);hl(1,bx+bw-130,501,130);val(c,U.alt(S.vnv.alt),bx+bw-7,501,"r");
 lab(c,"VS TGT",bx+7,531);val(c,vc?U.vs(vc.vsTgt):"_____",bx+193,531,"r");
 lab(c,"FPA",bx+210,531);hl(3,bx+bw-107,531,107);val(c,S.vnv.fpa.toFixed(1)+"°",bx+bw-7,531,"r");
 lab(c,"VS REQ",bx+7,561);val(c,vc?U.vs(vc.vsReq):"_____",bx+193,561,"r");
 lab(c,"TIME TO TOD",bx+210,561);
 val(c,vc?(vc.timeToTod<=0?"TOD":Math.floor(vc.timeToTod*60)+":"+String(Math.round((vc.timeToTod*3600)%60)).padStart(2,"0")):"--:--",bx+bw-7,561,"r");
 lab(c,"V DEV",bx+7,591);val(c,vc?U.alt(vc.vdev):"_____",bx+193,591,"r");
 lab(c,"OFFSET",bx+210,591);hl(2,bx+bw-107,591,107);val(c,U.dis(S.vnv.offset),bx+bw-7,591,"r");
 c.restore();
}
function drawFPLCat(c){ // FLIGHT PLAN CATALOG stream fa520 approx
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 gbox(c,26,24,820,560,"FLIGHT PLAN CATALOG");
 S.mfd.catalog.forEach((cat,i)=>{const y=80+i*44;
  if(S.mfd.cursorOn&&i===S.mfd.catCursor)rect(c,40,y-22,790,34,"rgba(0,255,255,0.16)");
  val(c,cat.name,60,y);lab(c,cat.legs.join(" - "),320,y);});
 if(!S.mfd.catalog.length)lab(c,"NO STORED FLIGHT PLANS",60,90);
 c.restore();}
// DTO left-panel window [ML f71f8]: boxes IDENT/FACILITY/CITY/VNV/
// LOCATION/COURSE, ACTIVATE? two-step, MENU cancels. No ACTIVATE softkey.
function drawDtoWindow(c){ const w=wpt(S.dtoWin.id); if(!w)return;
 // Right-side panel canvas abs x728 w296 [E navmap-geometry s6 panel
 // canvas 0x100a6e70(page,728,0,296,686); guide Fig 5-49 DTO window
 // right, full height]. Stream coords are window-local, NOT left panel.
 c.save();c.translate(151+577,56);
 rect(c,0,0,296,686,"#404040",C.w);
 txt(c,"DIRECT TO",148,28,17,C.w,"c");
 const box=(title,y,h,lines)=>{gbox(c,19,y,256,h,title);
  lines.forEach((l,i)=>val(c,l,26,y+30+i*28));};
 box("IDENT",47,74,[w.id+(S.dtoTyped?"  "+S.dtoTyped:"")]);
 box("FACILITY",135,74,[w.name.slice(0,24),w.kind]);
 box("CITY",223,44,[(w.name.split(" ")[0]||"")]); // synthetic city stand-in
 const vc=vnvCalc(); box("VNV",281,60,["____FT  +0NM","FPA "+S.vnv.fpa.toFixed(1)+"°"]);
 box("MAP",345,40,["NORTH UP 15NM"]);
 box("LOCATION",395,64,[w.lat.toFixed(4),w.lon.toFixed(4)]);
 const dis=distNm({lat:S.lat,lon:S.lon},w),brg=brgTo({lat:S.lat,lon:S.lon},w);
 box("COURSE",469,92,[dispAngle(brg)+"°  "+U.dis(dis),"ETE "+(S.gs>5?Math.round(dis/S.gs*60):0)+" MIN"]);
 if(S.dtoWin.stage==="activate"){rect(c,19,575,256,44,"rgba(0,255,255,0.22)",C.w);
  txt(c,S.dtoWin.hold?"HOLD?":"ACTIVATE?",148,597,17,C.cyn,"c");
  txt(c,"FMS knob: ACTIVATE? / HOLD?",148,632,12,C.w,"c");}
 else txt(c,"ENT: ACTIVATE?",148,597,14,C.w,"c");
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
function procMapPreview(c,x,y,w,h,legs){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 const cx=x+w/2,cy=y+h*2/3,scale=(h/4)/20;
 drawTerrain(c,x,y,w,h,cx,cy,scale,rotForOrient());
 // procedure legs magenta over FPL (preview)
 if(legs&&legs.length>1){c.strokeStyle=C.mag;c.lineWidth=3;c.beginPath();let st=false;
  legs.forEach(id=>{const q=wpt(id);if(!q)return;const[px,py]=proj(q,cx,cy,scale,rotForOrient());
   st?c.lineTo(px,py):c.moveTo(px,py);st=true;});c.stroke();}
 drawMapSymbols(c,cx,cy,scale,[x,y,w,h]);
 drawOwnshipMap(c,cx,cy,S.hdg-rotForOrient());
 c.restore();rect(c,x,y,w,h,null,C.w); }
function drawPROC(c){
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 const P=S.proc,L=P.loaded;
 if(P.view==="window"){
  // right panel 296 over previous page (guide Fig 5-88)
  c.restore();
  const prev=(S.mfd.prevPage&&S.mfd.prevPage!=="PROC")?S.mfd.prevPage:"NAVMAP";
  drawMfdContent(c,prev);
  c.save();c.translate(151+577,56);
  rect(c,0,0,296,686,"#404040",C.w);
  txt(c,"PROCEDURES",148,28,17,C.w,"c");
  gbox(c,19,47,256,194,"OPTIONS");
  PROC_OPTIONS.forEach((o,i)=>{const y=77+30*i,dis=procOptionDisabled(i);
   if(i===P.option)rect(c,23,y-20,248,26,"rgba(0,255,255,0.22)");
   txt(c,o,26,y-8,14,dis?"#808080":C.cyn);});
  gbox(c,19,265,256,194,"LOADED");
  const row=(lab,v,y)=>{lab2(c,lab,26,y);val(c,v||"____",268,y,"r");}; // oracle LOADED ____
  function lab2(c2,t,x,y){txt(c2,t,x,y-6,14,C.w);}
  row("APPROACH:",L.APR?L.APR.name:null,295);
  if(L.APR&&L.APR.trans)val(c,L.APR.trans,268,325,"r");
  row("ARRIVAL:",L.ARR?L.ARR.name:null,355);
  row("DEPARTURE:",L.DEP?L.DEP.name:null,415);
  if(P.confirmMissed){rect(c,19,470,256,64,C.blk,C.w);
   txt(c,"ACTIVATE MISSED",148,496,14,C.w,"c");
   txt(c,"APPROACH?  ENT=ACTIVATE",148,520,14,C.cyn,"c");}
  else if(P.active)txt(c,P.susp?"SUSP - AT MAP":P.missedActive?"MISSED APPROACH ACTIVE":
   P.vtf?"VECTOR-TO-FINAL ACTIVE":"APPROACH ACTIVE",148,475,14,C.mag,"c");
  if(L.APR&&P.notGps)txt(c,"NOT APPROVED FOR GPS",148,505,12,C.yel,"c");
  txt(c,'Press the "PROC" key to',148,629,14,C.w,"c");
  txt(c,"view the previous page",148,652,14,C.w,"c");
 } else {
  const kindName={APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[P.kind];
  const p=procSel(),trans=p&&p.trans?p.trans[P.trans]:null;
  const legs=procLegs(p,trans,P.kind);
  procMapPreview(c,0,0,588,686,legs);
  const hl=(stage,x,y,w)=>{if(P.stage===stage)rect(c,x,y-20,w,26,"rgba(0,255,255,0.22)");};
  gbox(c,597,24,270,104,"AIRPORT");hl(0,601,54,262);
  val(c,S.procAirport,604,54);
  lab(c,(wpt(S.procAirport)||{}).name||"",604,84);
  lab(c,"CHANNEL ____",604,104); if(p&&p.freq)lab(c,"PRIMARY FREQ "+p.freq,604,122);
  gbox(c,597,152,270,44,kindName);hl(1,601,182,262);
  val(c,p?p.name:"NONE",604,182);
  gbox(c,597,220,270,44,P.kind==="DEP"?"RUNWAY":"TRANSITION");hl(2,601,250,262);
  val(c,P.kind==="DEP"?(p?"RWY "+p.rwy:"—"):(trans||"—"),604,250);
  gbox(c,597,288,270,44,P.kind==="APR"?"MINIMUMS":P.kind==="ARR"?"RUNWAY":"TRANSITION");
  hl(3,601,318,262);
  val(c,P.kind==="APR"?(P.mins==null?"BARO ____":"BARO "+P.mins+"FT"):
        P.kind==="ARR"?(p?"RWY "+p.rwy:"—"):(trans||"—"),604,318);
  gbox(c,597,356,270,194,"SEQUENCE");
  legs.forEach((id,i)=>{const y=386+30*i;if(y>540)return;
   val(c,id,604,y);const q=wpt(id);
   if(q)lab(c,q.kind,700,y);});
  if(p&&p.missed)lab(c,"MISSED: "+p.missed.join(" "),604,386+30*legs.length);
  rect(c,599,555,261,126,C.blk,C.w);
  const choice=(t,i,y)=>{if(P.stage===4&&S.procCursor===i)rect(c,603,y-20,253,26,"rgba(0,255,255,0.22)");
   txt(c,t,610,y-8,17,C.cyn);};
  choice("LOAD?",0,595);
  if(P.kind==="APR")choice("ACTIVATE",1,625);
  lab(c,"FMS select - ENT confirm",604,665);
 }
 c.restore();
}
// WPT/NRST template 2: map 588 + panel x597 w270, ML box titles [E geometry]
function drawWPTNRST(c,page){
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 const rows=wptRows(page),sel=rows[S.wptCursor%Math.max(rows.length,1)];
 if(page==="NRSTAPT"){ // stream 0xfc5e8 boxes [E]: NEAREST AIRPORTS
  // (597,24) INFORMATION (597,212) RUNWAYS (597,310) FREQUENCIES
  // (597,408) APPROACHES (597,536), panel w270; labels pix14 values pix17
  procMapPreview(c,0,0,588,686,sel?[sel.id]:null);
  gbox(c,597,24,270,164,"NEAREST AIRPORTS");
  rows.slice(0,5).forEach((w,i)=>{const y=56+i*28;
   if(S.mfd.cursorOn&&sel&&w.id===sel.id)rect(c,601,y-19,262,26,"rgba(0,255,255,0.18)");
   val(c,w.id,604,y);
   if(WX.metars[w.id])drawMetarFlag(c,688,y+2,WX.metars[w.id].cat);
   val(c,dispAngle(w.brg)+"°",782,y,"r");val(c,U.dis(w.dist),860,y,"r");});
  if(sel){
   gbox(c,597,212,270,74,"INFORMATION");
   val(c,sel.id+"  "+sel.name.slice(0,20),604,244);
   lab(c,"ELEV "+(sel.elev??"----")+"FT  "+(sel.towered?"TOWERED":"NON-TOWERED"),604,272);
   gbox(c,597,310,270,74,"RUNWAYS");
   lab(c,sel.rwy||"NO RUNWAY DATA",604,342);
   const mm=WX.metars[sel.id];
   if(mm)txt(c,"METAR "+mm.cat+" "+mm.vis+"SM",604,370,13,WX_CAT_COL[mm.cat]||C.w);
   gbox(c,597,408,270,104,"FREQUENCIES");
   val(c,(sel.towered?"TWR ":"CTAF ")+(sel.freq||"---"),604,440);
   lab(c,"BRG "+dispAngle(brgTo({lat:S.lat,lon:S.lon},sel))+"°  DIS "+
     U.dis(distNm({lat:S.lat,lon:S.lon},sel)),604,470);
   gbox(c,597,536,270,126,"APPROACHES");
   const aprs=procList(sel.id,"APR");
   if(aprs.length)aprs.slice(0,3).forEach((a,i)=>lab(c,a.name.slice(0,30),604,568+i*28));
   else lab(c,"NO APPROACH DATA",604,568);}
  c.restore();return;}
 if(page==="NRSTFREQ"){ // stream 0xfc8f8: NEAREST ARTCC/FSS/WX boxes
  procMapPreview(c,0,0,588,686,sel?[sel.id]:null);
  [["NEAREST ARTCC",24,"NEW YORK CENTER 125.7"],["NEAREST FSS",204,"NEW YORK RADIO 122.2"],
   ["NEAREST WX",384,"KCDW ASOS 132.85"]].forEach(([t,y,v])=>{
   gbox(c,597,y,270,164,t);val(c,v,604,y+36);});
  c.restore();return;}
 procMapPreview(c,0,0,588,686,sel?[sel.id]:null);
 const title=(MFD_TITLES[page]||page).replace(/^(WPT|NRST) - /,"");
 gbox(c,597,24,270,44,title.slice(0,26));
 if(sel)val(c,sel.id+"  "+sel.kind,604,54);
 gbox(c,597,82,270,300,page.startsWith("NRST")?"NEAREST":"WAYPOINTS");
 rows.slice(0,9).forEach((w,i)=>{const y=112+i*30;
  if(S.mfd.cursorOn&&sel&&w.id===sel.id)rect(c,601,y-20,262,26,"rgba(0,255,255,0.18)");
  val(c,w.id,604,y);
  if(WX.metars[w.id])drawMetarFlag(c,688,y+2,WX.metars[w.id].cat);
  if(page==="NRSTFREQ")val(c,String(w.freq||"—"),720,y);
  else if(w.dist!=null){val(c,dispAngle(w.brg)+"°",790,y,"r");val(c,U.dis(w.dist),860,y,"r");}
  else lab(c,w.name.slice(0,16),680,y);});
 if(page==="NRSTAIRSPACE"){gbox(c,597,396,270,180,"AIRSPACE");
  airspaceNear(S.lat,S.lon,S.alt,1e9).filter((a,i,arr)=>arr.findIndex(x=>x.cls+x.id===a.cls+a.id)===i)
   .slice(0,5).forEach((a,i)=>{const y=426+i*30;
   lab(c,(a.cls.length===1&&"BCD".includes(a.cls)?"CLASS "+a.cls+" ":"")+a.id,604,y);
   val(c,(a.floor??0)+"-"+(a.ceil??"---"),860,y,"r");});}
 else if(sel){gbox(c,597,396,270,220,S.mfd.wptTab||"INFO");
  const tab=S.mfd.wptTab;
  if(tab==="RNWY")lab(c,sel.rwy||"NO RUNWAY DATA",604,440);
  else if(tab==="FREQ")val(c,"FREQ "+(sel.freq||"—"),604,440);
  else if(tab==="APR")lab(c,(procList(sel.id,"APR")[0]||{}).name||"NO APPROACH DATA",604,440);
  else {lab(c,sel.name.slice(0,26),604,430);
   lab(c,"LAT "+sel.lat.toFixed(4),604,460);lab(c,"LON "+sel.lon.toFixed(4),604,490);
   if(sel.freq)val(c,"FREQ "+sel.freq,604,520);
   if(sel.rwy)lab(c,sel.rwy+" ELEV "+sel.elev,604,550);
   const mm=WX.metars[sel.id];
   if(mm)txt(c,"METAR "+mm.cat+" "+(mm.wdir==null?"VRB":String(mm.wdir).padStart(3,"0"))+
     "/"+mm.wspd+"KT "+mm.vis+"SM",604,578,13,WX_CAT_COL[mm.cat]||C.w);}
  txt(c,"DIST "+U.dis(distNm({lat:S.lat,lon:S.lon},sel))+" BRG "+dispAngle(brgTo({lat:S.lat,lon:S.lon},sel))+"°",604,590,14,C.mag);}
 c.restore();
}
function drawSETUP(c){
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 gbox(c,26,24,820,104,"PILOT PROFILE");
 lab(c,"ACTIVE",34,54);lab(c,"USED",34,84);lab(c,"AVAILABLE",34,114);
 val(c,S.profile.active,428,54,"r");
 txt(c,String(S.profile.used),641,46,17,C.cyn,"c");txt(c,String(10-S.profile.used),641,76,17,C.cyn,"c");
 LN(c,436,36,436,116,C.w,1);LN(c,26,152,846,152,C.w,1);
 const boxes=[["DATE / TIME",26,176,256],["DISPLAY UNITS",26,334,256],
  ["AIRSPACE ALERTS",308,176,256],["MFD DATA BAR FIELDS",590,176,256],
  ["GPS CDI",590,334,256],["FLIGHT DIRECTOR",590,432,256],
  ["COM CONFIG",590,500,256],["NEAREST APT",590,568,256]];
 const row=(f,x,y,w,label)=>{const gi=SETUP_FIELDS.indexOf(f);
  if(S.mfd.cursorOn&&gi===S.setupCursor)rect(c,x+4,y-20,w-8,26,S.mfd.editing?"rgba(255,255,0,0.25)":"rgba(0,255,255,0.18)");
  if(label)lab(c,label,x+8,y);const ck=clockStrings();
  val(c,f.key==="date"?ck.date:f.key==="time"?ck.time:S.setup[f.key],x+w-8,y,"r");};
 for(const[bn,x,y,w]of boxes){
  const rows=SETUP_FIELDS.filter(f=>f.box===bn);
  gbox(c,x,y,w,14+rows.length*30,bn);
  rows.forEach((f,i)=>row(f,x,y+30+30*i,w,f.label));}
 const arv=SETUP_FIELDS.find(f=>f.key==="arvAlert"),voi=SETUP_FIELDS.find(f=>f.key==="voice");
 gbox(c,308,500,256,44,"ARRIVAL ALERT");if(arv)row(arv,308,530,256,null);
 gbox(c,308,558,256,44,"AUDIO ALERT");if(voi)row(voi,308,588,256,"VOICE");
 c.restore();
}
// AUX / MAP-group pages from streams, synthetic values labelled in PROGRESS
function auxPage(c,boxes){c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 boxes.forEach(([title,x,y,w,rows])=>{gbox(c,x,y,w,14+rows.length*30,title);
  rows.forEach((r,i)=>{lab(c,r[0],x+8,y+30+i*30);val(c,String(r[1]),x+w-8,y+30+i*30,"r");});});
 c.restore();}
function drawAux(c,page){const d=activeDest(),dis=d?distNm({lat:S.lat,lon:S.lon},d):0,e=S.engine;
 if(page==="TRIP")auxPage(c,[["TRIP STATISTICS",26,24,397,[
   ["TRIP ODOMETER",U.dis(S.mfd.trip.odo)],["TRIP AVERAGE GS",U.spd(S.gs)],
   ["FUEL USED",U.fuel(e.fuelUsed)],["FUEL ONBOARD",U.fuel(e.fuelL+e.fuelR)]]],
  ["TRIP PLANNING",449,24,397,[["DESTINATION",d?d.id:"---"],["DISTANCE",U.dis(dis)],
   ["ETE",S.gs>5?Math.round(dis/S.gs*60)+" MIN":"---"],["FUEL REQ",U.fuel(dis/Math.max(S.gs,1)*e.ff)],
   ["WIND ALOFT",(()=>{const w=windAloft(S.lat,S.lon,S.altBug);
     return w?String(w.dir).padStart(3,"0")+"°/"+w.kt+"KT @"+S.altBug:"---";})()],
   ["WX SOURCE",wxLiveProducts().length?wxLiveProducts().join(" "):"SAMPLE"]]]]);
 else if(page==="UTILITY")auxPage(c,[["UTILITY",26,24,397,[
   ["TIMER",Math.floor(S.mfd.util.timer/60)+":"+String(Math.floor(S.mfd.util.timer%60)).padStart(2,"0")],
   ["LOCAL TIME",clockStrings().time],["DATE",clockStrings().date]]],
  ["CALCULATOR (SYNTHETIC)",449,24,397,[["DENSITY ALT",U.alt(S.alt+800)],["TAS",U.spd(S.tas)],["WIND",S.windDir+"°/"+S.windSpd+"KT"]]]]);
 else if(page==="GPS")auxPage(c,[["SATELLITE STATUS",26,24,256,[
   ["EPU","12FT"],["HDOP","0.8"],["HFOM","15FT"],["VFOM","22FT"]]],
  ["POSITION",308,24,256,[["LAT",S.lat.toFixed(4)],["LON",S.lon.toFixed(4)],
   ["ALTITUDE",U.alt(S.alt)],["GROUND SPEED",U.spd(S.gs)],["TRACK",dispAngle(S.trk)+"°"]]],
  ["GPS STATUS",590,24,256,[["ACTIVE GPS","GPS1"],["GPS SOLUTION","3D"],["SBAS","WAAS"],
   ["RAIM PREDICTION","AVAILABLE"],["WAYPOINT",d?d.id:"---"]]],
  ["GPS SIGNAL STRENGTH",26,220,538,[["SAT 1","▮▮▮▮▮"],["SAT 2","▮▮▮▮"],["SAT 3","▮▮▮▮▮"],["SAT 4","▮▮▮"]]]]);
 else if(page==="XM")auxPage(c,[["XM INFORMATION",26,24,397,[
   ["CHANNEL",S.mfd.xm.ch],["CATEGORY",S.mfd.xm.cat],["VOLUME",S.mfd.xm.vol],["MODE",S.mfd.xm.mode||"RADIO"]]],
  ["WEATHER PRODUCTS",449,24,397,
   ["NEXRAD","METAR","TAF","SIG/AIR","PIREP","WIND","FRZ LVL","LTNG",
    "CELL MOV","ECHO TOP","COUNTY"].map(k=>
     [k,(WX.live[k]?"LIVE ":"SAMPLE ")+
       (wxExpired(k)?"EXPIRED":wxAgeLabel(k).slice(k.length+1)+" MIN")])]]);
 else if(page==="SYSTEM")auxPage(c,[["SYSTEM STATUS",26,24,397,[
   ["M BUS",e.volts.toFixed(1)+"V"],["E BUS",e.essVolts.toFixed(1)+"V"],["VACUUM",e.vac.toFixed(1)+" IN HG"],["CO",e.co+" PPM"]]],
  ["LRU STATUS (SYNTHETIC)",449,24,397,[["GPS1","OK"],["AHRS1","OK"],["ADC1","OK"],["XPDR"+S.xpdrSel,S.xpdr.mode]]]]);
 else if(page==="WX"){drawNavMap(c);} // Weather Data Link page [guide ch.6]
 else if(page==="TRAFFIC"||page==="STRMSCP"||page==="TERRAIN"){
  drawNavMap(c);c.save();c.translate(151,56);
  const label={TRAFFIC:"TRAFFIC "+S.mfd.trafficMode+" (SYNTHETIC)",STRMSCP:"STORMSCOPE "+S.mfd.strmMode+" (SYNTHETIC)",
   TERRAIN:"TERRAIN (SYNTHETIC)"}[page];
  rect(c,10,10,340,30,C.blk,C.w);txt(c,label,18,25,14,C.cyn);c.restore();}
}
function drawChecklist(c){ // extracted panel hierarchy, check-off persisted
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 gbox(c,72,35,730,600,"GROUP - "+(S.mfd.chkEmerg?"EMERGENCY PROCEDURES":CHECKLIST[S.mfd.chkCat][0])+" "+S.aircraft);
 let y=82;
 CHECKLIST.forEach(([cat,items],ci)=>{txt(c,cat,100,y,17,C.cyn);y+=28;
  items.forEach((it,ii)=>{const done=S.mfd.chkDone[ci+":"+ii];
   if(S.mfd.cursorOn&&ci===S.mfd.chkCat&&ii===S.mfd.chkItem)rect(c,96,y-20,680,28,"rgba(0,255,255,0.18)");
   txt(c,(done?"[X] ":"[ ] ")+it,110,y,17,done?"#808080":C.w);y+=28;});
  y+=8;});
 c.restore();}
const _chartImgs={};
function chartList(){const m=mfdSoftInit();
 if(typeof CHARTS==="undefined"||!m.chartApt||!CHARTS[m.chartApt])return[];
 const tab=m.chartTab;
 if(tab==="WX"||tab==="NOTAM")return[];
 return CHARTS[m.chartApt].filter(ch=>tab==="CHRT"||ch.tab===tab);}
function chartNormApt(id){ // CDW -> KCDW, case/space tolerant
 if(!id)return null; id=String(id).trim().toUpperCase();
 if(typeof CHARTS!=="undefined"&&CHARTS[id])return id;
 if(id.length===3&&typeof CHARTS!=="undefined"&&CHARTS["K"+id])return "K"+id;
 const w=wpt(id)||wpt("K"+id); return w?w.id:id;}
function chartHas(id){return typeof CHARTS!=="undefined"&&!!CHARTS[chartNormApt(id)];}
function chartAptIds(){return typeof CHARTS!=="undefined"?Object.keys(CHARTS):[];}
function chartDefaultApt(){ // generic SHW CHRT: an AIRPORT, never the
 // active leg fix (default plan KCDW-DOWDY-KTEB made DOWDY the
 // "destination" -> permanent CHART NOT AVAILABLE)
 const fplApts=S.fpl.filter(id=>{const w=wpt(id);return w&&w.kind==="APT";});
 const cand=[S.mfd.info, // selected/info airport if it has plates
   aprLoaded()&&aprLoaded().apt, // loaded approach airport
   S.mfd.page==="PROC"?S.procAirport:null,
   fplApts[fplApts.length-1], // FPL destination airport
   activeDest()&&activeDest().kind==="APT"?activeDest().id:null,
   fplApts[0],S.procAirport]; // origin, then PROC airport
 for(const c of cand)if(c&&chartHas(c))return chartNormApt(c);
 const near=nearest("APT").find(w=>chartHas(w.id));
 return near?near.id:(chartAptIds()[0]||"KCDW");}
function chartOpen(apt){const m=mfdSoftInit();
 // Explicit airport (WPT/NRST selected row, chooser): honour it even
 // if no plates -> CHART NOT AVAILABLE + embedded-airport chooser.
 // Generic SHW CHRT (no arg): destination/FPL airport with plates.
 m.chartApt=apt?chartNormApt(apt):chartDefaultApt();
 m.chart=true;S.mfdSoft=20;m.chartIdx=0;m.chartZoom=1;m.chartPanX=0;m.chartPanY=0;
 S.mfd.cursorOn=true; // selection list visible, FMS inner scrolls
 if(!chartList().length&&chartHas(m.chartApt)){
  // stale tab with no plates here (WX/NOTAM/DP at KCDW): land on APR
  for(const t of["APR","INFO","STAR","DP","CHRT"]){m.chartTab=t;
   if(chartList().length)break;}}
 const list=chartList();
 const info=list.find(ch=>ch.tab==="INFO")||list[0];
 m.chartPdf=info?info.pdf:null; return m.chartApt;}
function chartCycleApt(d){const m=mfdSoftInit(),ids=chartAptIds();
 if(!ids.length)return; const i=ids.indexOf(m.chartApt);
 chartOpen(ids[(i+d+ids.length)%ids.length]);}
function drawChart(c){const m=mfdSoftInit();
 c.save();c.translate(151,56);rect(c,0,0,873,686,"#202020");
 const list=chartList();
 const sel=list.find(ch=>ch.pdf===m.chartPdf)||list[0];
 // header: airport box + chart name + cycle [guide Fig 8-24]
 rect(c,0,0,873,40,C.blk,C.w);
 txt(c,m.chartApt||"----",14,20,20,C.cyn);
 txt(c,sel?sel.name:(m.chartTab==="WX"?"WEATHER":m.chartTab==="NOTAM"?"NOTAM":""),150,20,17,C.w);
 if(typeof CHART_META!=="undefined")
  txt(c,"FAA d-TPP "+CHART_META.cycle,859,20,13,"#C0C0C0","r");
 if(!sel){ // CHART NOT AVAILABLE banner [guide Fig 8-22] + chooser
  rect(c,186,240,500,54,C.blk,C.yel);
  txt(c,"CHART NOT AVAILABLE",436,267,22,C.yel,"c");
  txt(c,"No plates embedded for "+(m.chartApt||"----")+" "+m.chartTab,
    436,322,14,"#C0C0C0","c");
  const ids=chartAptIds();
  txt(c,"SELECT AIRPORT (FMS + ENT):",436,362,14,C.cyn,"c");
  ids.forEach((id,i)=>{const y=398+i*34;
   if(i===m.chartIdx)rect(c,336,y-20,200,28,"rgba(0,255,255,0.20)");
   txt(c,id,436,y-6,17,i===m.chartIdx?C.cyn:C.w,"c");});
  c.restore();return;}
 let im=_chartImgs[sel.pdf];
 if(!im&&typeof Image!=="undefined"&&typeof CHART_IMGS!=="undefined"){
  im=new Image();im.src=CHART_IMGS[sel.pdf];_chartImgs[sel.pdf]=im;}
 // view crops [CHRT OPT]: ALL/HEADER/PLAN/PROFILE/MINIMUMS fractions
 const crop={ALL:[0,1],HEADER:[0,0.22],PLAN:[0.18,0.68],PROFILE:[0.62,0.86],
   MINIMUMS:[0.82,1]}[m.chartOpt]||[0,1];
 const viewH=686-40,fullW=m.chartFit==="FULL SCN"?873:560;
 if(im&&im.complete&&im.naturalWidth){
  const iw=im.naturalWidth,ih=im.naturalHeight;
  const srcY=crop[0]*ih,srcH=(crop[1]-crop[0])*ih;
  let dw=fullW*m.chartZoom,dh=dw*srcH/iw;
  if(dh>viewH*m.chartZoom&&m.chartOpt==="ALL"){dh=viewH*m.chartZoom;dw=dh*iw/srcH;}
  const dx=clamp((873-dw)/2+m.chartPanX,Math.min(0,873-dw),Math.max(0,873-dw));
  const dy=40+clamp((viewH-dh)/2+m.chartPanY,Math.min(0,viewH-dh),Math.max(0,viewH-dh));
  c.save();c.beginPath();c.rect(0,40,873,viewH);c.clip();
  rect(c,0,40,873,viewH,"#FFFFFF");
  c.drawImage(im,0,srcY,iw,srcH,dx,dy,dw,dh);c.restore();
 } else txt(c,"LOADING CHART...",436,360,17,C.cyn,"c");
 // scale box: FAA plates embedded un-georeferenced -> NOT TO SCALE,
 // aircraft-not-shown [guide Fig 8-28]
 rect(c,8,646,190,32,C.blk,C.w);
 txt(c,"NOT TO SCALE",16,662,14,C.yel);
 drawOwnshipMap(c,168,662,0);
 LN(c,156,650,180,674,"#FF2020",3);
 // selection list when cursor on (FMS scroll + ENT) [guide Fig 8-24]
 if(S.mfd.cursorOn&&list.length){
  const lw=330,lh=Math.min(560,44+list.length*30);
  rect(c,873-lw-8,48,lw,lh,"rgba(32,32,32,0.95)",C.w);
  txt(c,m.chartApt+" "+m.chartTab,873-lw+6,68,14,C.cyn);
  list.forEach((ch,i)=>{const y=98+i*30;if(y>48+lh-16)return;
   if(i===m.chartIdx)rect(c,873-lw-2,y-19,lw-12,26,"rgba(0,255,255,0.20)");
   txt(c,ch.name.slice(0,34),873-lw+6,y-6,14,ch.pdf===m.chartPdf?C.cyn:C.w);});}
 txt(c,"RANGE: ZOOM  FMS: SELECT  FMS OUTER: AIRPORT  PAN: I/J/K/L",859,662,11,"#A0A0A0","r");
 c.restore();}
function drawOverlays(c){
 if(S.mfd.chart)drawChart(c);
 if(mfdSoftInit().wxInfo)drawWxInfo(c,mfdSoftInit().wxInfo);
 if(S.mfd.info){const w=wpt(S.mfd.info);if(w){c.save();c.translate(151+577,56);
  rect(c,0,0,296,686,"#404040",C.w);txt(c,"INFORMATION",148,28,17,C.w,"c");
  gbox(c,19,47,256,194,w.id+" - "+w.kind);
  lab(c,w.name.slice(0,24),26,77);lab(c,"LAT "+w.lat.toFixed(4),26,107);
  lab(c,"LON "+w.lon.toFixed(4),26,137);
  if(w.freq)val(c,"FREQ "+w.freq,26,167);if(w.rwy)lab(c,w.rwy,26,197);
  c.restore();}}
 if(S.mfd.mapSetup){ // right panel canvas x728 w296 [E navmap s6], guide Fig 5-5
  c.save();c.translate(151+577,56);
  rect(c,0,0,296,686,"#404040",C.w);txt(c,"MAP SETUP",148,28,17,C.w,"c");
  gbox(c,19,47,256,254,"MAP");
  [["ORIENTATION",S.mfd.orient],["DECLUTTER",S.declutterLevel===0?"NONE":S.declutterLevel],["AUTO ZOOM",S.mfd.autoZoom?"ON":"OFF"],
   ["TOPO",S.mfd.layers.TOPO?"ON":"OFF"],["TERRAIN",S.mfd.layers.TERRAIN?"ON":"OFF"],
   ["TRAFFIC",S.mfd.layers.TRAFFIC?"ON":"OFF"]].forEach((r,i)=>{
   lab(c,r[0],26,77+i*30);val(c,String(r[1]),268,77+i*30,"r");});
  txt(c,"Press the FMS CRSR knob to",148,629,14,C.w,"c");
  txt(c,"return to base page",148,652,14,C.w,"c");
  c.restore();}
 if(S.mfd.menu){ // Page Menu: right panel, guide Fig 1-20/5-4 (upper
  // right, OPTIONS box, footer); panel canvas x728 w296 [E navmap s6]
  c.save();c.translate(151+577,56);
  const items=S.mfd.menu.items,vis=Math.min(items.length,14),bh=14+30*vis,h=47+bh+84;
  rect(c,0,0,296,h,"#404040",C.w);txt(c,"PAGE MENU",148,28,17,C.w,"c");
  gbox(c,19,47,257,bh,"OPTIONS"); // renderer x747 w257 rows30 [repo audit]
  let off=0; if(S.mfd.menu.idx>=vis)off=Math.min(S.mfd.menu.idx-vis+1,items.length-vis);
  items.slice(off,off+vis).forEach((it0,ri)=>{const i=off+ri,y=77+ri*30,sel=i===S.mfd.menu.idx;
   const dis=S.mfd.menu.disabled&&S.mfd.menu.disabled.includes(it0);
   if(sel)rect(c,23,y-20,249,26,C.cyn);
   txt(c,it0.slice(0,30),26,y-8,14,sel?C.blk:dis?"#808080":C.w);});
  if(off>0)txt(c,"▲",268,66,12,C.w,"r");
  if(off+vis<items.length)txt(c,"▼",268,47+bh-8,12,C.w,"r");
  txt(c,"Press the FMS CRSR knob to",148,47+bh+36,14,C.w,"c");
  txt(c,"return to the previous page.",148,47+bh+59,14,C.w,"c");
  c.restore();}
 if(S.holdEdit){ // HOLD AT window [guide]: course/dir/mode/len/turn/EFC
  const h=S.holdEdit;c.save();c.translate(151+577,56);
  rect(c,0,0,296,330,"#404040",C.w);txt(c,"HOLD AT "+h.fix,148,28,17,C.w,"c");
  gbox(c,19,47,257,224,"HOLDING PATTERN");
  const rows=[["COURSE",String(h.course).padStart(3,"0")+"\u00b0"],["DIRECTION",h.dir],
   ["LEG MODE",h.mode],["LEG LENGTH",h.mode==="TIME"?h.len.toFixed(2)+" MIN":h.len.toFixed(1)+" NM"],
   ["TURN",h.turn],["EFC TIME",h.efc||"----"],["LOAD?","ENT"]];
  rows.forEach((r,i)=>{const y=77+i*30;
   if(i===h.field)rect(c,23,y-20,249,26,C.cyn);
   txt(c,r[0],26,y-8,14,i===h.field?C.blk:C.w);
   txt(c,r[1],268,y-8,14,i===h.field?C.blk:C.cyn,"r");});
  txt(c,"FMS knob edits, ENT next",148,300,14,C.w,"c");
  c.restore();}
 if(S.dtoWin&&S.dtoWin.unit!=="PFD")drawDtoWindow(c);
}
function drawMfdContent(c,page){
 if(page==="NAVMAP")drawNavMap(c);
 else if(page==="FPL")drawFPL(c);
 else if(page==="FPLCAT")drawFPLCat(c);
 else if(page==="PROC")drawPROC(c);
 else if(page.startsWith("WPT")||page.startsWith("NRST"))drawWPTNRST(c,page);
 else if(page==="SETUP")drawSETUP(c);
 else if(page==="CHKLIST")drawChecklist(c);
 else drawAux(c,page);
}
function drawMFD(c){
 c.clearRect(0,0,1024,768);rect(c,0,0,1024,768,C.blk);
 const page=S.mfd.page;
 drawMfdContent(c,page);
 drawOverlays(c);
 drawEIS(c);
 // Page title box upper centre below nav status box [guide Fig 1-21;
 // E STS stream title centred x512 y48]. PROC window overlays the
 // previous page, whose title stays (Fig 5-88 FPL title); loading
 // page title PROC - <kind> LOADING (Fig 5-88/5-89).
 let title=MFD_TITLES[page]||"MAP - NAVIGATION MAP";
 if(page==="PROC")title=S.proc.view==="window"?
  (MFD_TITLES[S.mfd.prevPage]||"MAP - NAVIGATION MAP"):
  "PROC - "+{APR:"APPROACH",ARR:"ARRIVAL",DEP:"DEPARTURE"}[S.proc.kind]+" LOADING";
 drawTopBar(c,"MFD",title);
 // Page group icons bottom right [guide Fig 1-22: MAP WPT AUX NRST +
 // page squares, selected filled; NOT dots next to title - invented,
 // removed]. Strip above softkeys, right-aligned.
 const eff=FMS_GROUPS.some(([,p])=>p.includes(page))?page:S.mfd.prevPage;
 const g=FMS_GROUPS.find(([,pages])=>pages.includes(eff));
 if(g){const gw=FMS_GROUPS.reduce((a,[n])=>a+txtW(c,n,14)+12,0);
  const sw=g[1].length*16,w=gw+sw+16,x=1024-4-w,y=741-24;
  rect(c,x,y,w,24,C.blk);
  let px=x+8;
  for(const[n]of FMS_GROUPS){txt(c,n,px,y+12,14,n===g[0]?C.cyn:"#808080");px+=txtW(c,n,14)+12;}
  g[1].forEach((pg,i)=>{const sx=px+i*16;
   if(pg===page)rect(c,sx,y+6,11,11,C.cyn);
   else rect(c,sx,y+6,11,11,null,"#808080");});}
 drawSoftkeys(c,mfdSoftLabels(),"MFD");
}
