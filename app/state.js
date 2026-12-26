"use strict";
// Synthetic KCDW-area dataset — clearly synthetic in code: factual identifiers/frequencies/coords are
// approximate public facts for training only; NOT Garmin/Cessna data, NOT for navigation.
const WPTS=[
{id:"KCDW",name:"Essex County",lat:40.8752,lon:-74.2814,kind:"APT",freq:"119.275",towered:true,elev:173,rwy:"04/22 4552FT",svc:1},
{id:"KTEB",name:"Teterboro",lat:40.8501,lon:-74.0608,kind:"APT",freq:"119.5",towered:true,elev:9,rwy:"06/24 7000FT",svc:1},
{id:"KHPN",name:"Westchester County",lat:41.0670,lon:-73.7076,kind:"APT",freq:"120.8",towered:true,elev:396,rwy:"16/34 6549FT",svc:1},
{id:"KMMU",name:"Morristown Muni",lat:40.7993,lon:-74.4149,kind:"APT",freq:"118.1",towered:true,elev:187,rwy:"05/23 5998FT",svc:1},
{id:"KEWR",name:"Newark Liberty Intl",lat:40.6925,lon:-74.1687,kind:"APT",freq:"118.3",towered:true,elev:18,rwy:"04L/22R 11000FT",svc:1},
{id:"KJFK",name:"John F Kennedy Intl",lat:40.6413,lon:-73.7781,kind:"APT",freq:"119.1",towered:true,elev:13,rwy:"04L/22R 12079FT",svc:1},
{id:"KLGA",name:"LaGuardia",lat:40.7769,lon:-73.8740,kind:"APT",freq:"118.7",towered:true,elev:21,rwy:"04/22 7003FT",svc:1},
{id:"KSWF",name:"New York Stewart Intl",lat:41.5042,lon:-74.1048,kind:"APT",freq:"124.9",towered:true,elev:491,rwy:"09/27 11817FT"},
{id:"KFRG",name:"Republic",lat:40.7288,lon:-73.4134,kind:"APT",freq:"118.8",towered:true,elev:82,rwy:"01/19 6827FT"},
{id:"KLDJ",name:"Linden",lat:40.6174,lon:-74.2446,kind:"APT",freq:"123.0",towered:false,elev:23,rwy:"09/27 4131FT"},
{id:"N07",name:"Lincoln Park",lat:40.9474,lon:-74.3122,kind:"APT",freq:"122.8",towered:false,elev:182,rwy:"01/19 2950FT"},
{id:"SAX",name:"Sparta VORTAC",lat:41.0675,lon:-74.5381,kind:"VOR",freq:115.7},
{id:"CMK",name:"Carmel VOR/DME",lat:41.2799,lon:-73.5786,kind:"VOR",freq:116.6},
{id:"IGN",name:"Kingston VOR",lat:41.6535,lon:-73.8223,kind:"VOR",freq:117.6},
{id:"BWZ",name:"Broadway VOR/DME",lat:40.7980,lon:-75.0640,kind:"VOR",freq:114.2},
{id:"SBJ",name:"Solberg VOR/DME",lat:40.5830,lon:-74.7430,kind:"VOR",freq:112.9},
{id:"TEB",name:"Teterboro VOR/DME",lat:40.8280,lon:-74.0620,kind:"VOR",freq:108.4},
{id:"COL",name:"Colts Neck VOR/DME",lat:40.3110,lon:-74.1630,kind:"VOR",freq:115.4},
{id:"MSN",name:"Madison NDB",lat:40.7300,lon:-74.4200,kind:"NDB",freq:373},
{id:"GW",name:"Caldwell NDB",lat:40.8950,lon:-74.3300,kind:"NDB",freq:224},
{id:"GREKI",name:"GREKI intersection",lat:41.02,lon:-73.95,kind:"FIX",freq:null},
{id:"CALDW",name:"CALDW fix",lat:40.90,lon:-74.30,kind:"FIX",freq:null},
{id:"HOMER",name:"HOMER fix",lat:40.95,lon:-74.15,kind:"FIX",freq:null},
{id:"JIMMI",name:"JIMMI fix",lat:40.78,lon:-74.20,kind:"FIX",freq:null},
{id:"HUO",name:"HUO fix",lat:41.12,lon:-74.60,kind:"FIX",freq:null},
{id:"NEION",name:"NEION intersection",lat:41.10,lon:-73.80,kind:"FIX",freq:null},
{id:"VALRE",name:"VALRE intersection",lat:40.70,lon:-73.90,kind:"FIX",freq:null},
{id:"USR01",name:"User waypoint (synthetic)",lat:40.92,lon:-74.20,kind:"USER",freq:null},
{id:"USR02",name:"User waypoint 2 (synthetic)",lat:40.80,lon:-74.10,kind:"USER",freq:null}];
// Synthetic procedures (dataset only, NOT Garmin data / not for navigation).
// Structure mirrors trainer/real G1000: APR/ARR/DEP per airport, transitions,
// runway, missed-approach legs (MAHP), prim freq/channel for ILS.
const PROCDB={
 KCDW:{APR:[{name:"ILS RWY 22",legs:["GREKI","CALDW","KCDW"],trans:["GREKI","SAX","VECTORS"],rwy:"22",freq:"110.30",missed:["CALDW","SAX"]},
            {name:"RNAV (GPS) RWY 04",legs:["HUO","GREKI","KCDW"],trans:["HUO","GREKI","VECTORS"],rwy:"04",missed:["CALDW","HUO"]},
            {name:"VOR RWY 22",legs:["SAX","CALDW","KCDW"],trans:["SAX","VECTORS"],rwy:"22",freq:"115.70",missed:["SAX"]},
            {name:"RNAV (GPS) RWY 22",legs:["NEION","GREKI","KCDW"],trans:["NEION","GREKI","VECTORS"],rwy:"22",missed:["CALDW","SAX"]}],
       ARR:[{name:"GREKI ARRIVAL",legs:["NEION","GREKI","KCDW"],trans:["NEION","GREKI"],rwy:"22"}],
       DEP:[{name:"CALDW DEPARTURE",legs:["KCDW","CALDW","GREKI"],trans:["GREKI","SAX"],rwy:"22"}]},
 KTEB:{APR:[{name:"ILS RWY 06",legs:["HOMER","JIMMI","KTEB"],trans:["HOMER","VECTORS"],rwy:"06",freq:"108.90",missed:["HOMER"]},
            {name:"RNAV (GPS) RWY 19",legs:["GREKI","HOMER","KTEB"],trans:["GREKI","HOMER","VECTORS"],rwy:"19",missed:["GREKI"]}],
       ARR:[{name:"HOMER ARRIVAL",legs:["GREKI","HOMER","KTEB"],trans:["GREKI","HOMER"],rwy:"06"}],
       DEP:[{name:"TEB DEPARTURE",legs:["KTEB","JIMMI","VALRE"],trans:["VALRE","SBJ"],rwy:"24"}]},
 KHPN:{APR:[{name:"ILS RWY 16",legs:["CMK","NEION","KHPN"],trans:["CMK","NEION","VECTORS"],rwy:"16",freq:"110.70",missed:["CMK"]},
            {name:"RNAV (GPS) RWY 34",legs:["IGN","NEION","KHPN"],trans:["IGN","NEION","VECTORS"],rwy:"34",missed:["IGN"]}],
       ARR:[{name:"NEION ARRIVAL",legs:["CMK","NEION","KHPN"],trans:["CMK","NEION"],rwy:"16"}],
       DEP:[{name:"HPN DEPARTURE",legs:["KHPN","NEION","GREKI"],trans:["GREKI","CMK"],rwy:"34"}]},
 KMMU:{APR:[{name:"RNAV (GPS) RWY 23",legs:["SAX","CALDW","KMMU"],trans:["SAX","CALDW","VECTORS"],rwy:"23",missed:["SAX"]},
            {name:"VOR RWY 05",legs:["BWZ","KMMU"],trans:["BWZ","VECTORS"],rwy:"05",freq:"114.20",missed:["BWZ"]}],
       ARR:[],DEP:[{name:"MMU DEPARTURE",legs:["KMMU","CALDW","SAX"],trans:["SAX","BWZ"],rwy:"23"}]},
 KEWR:{APR:[{name:"ILS RWY 04L",legs:["VALRE","HOMER","KEWR"],trans:["VALRE","VECTORS"],rwy:"04L",freq:"108.70",missed:["SBJ"]},
            {name:"RNAV (GPS) RWY 22R",legs:["SBJ","JIMMI","KEWR"],trans:["SBJ","VECTORS"],rwy:"22R",missed:["SBJ"]}],
       ARR:[{name:"VALRE ARRIVAL",legs:["SBJ","VALRE","KEWR"],trans:["SBJ","VALRE"],rwy:"04L"}],
       DEP:[{name:"EWR DEPARTURE",legs:["KEWR","VALRE","SBJ"],trans:["SBJ","COL"],rwy:"22R"}]}};
const wpt=id=>WPTS.find(w=>w.id===id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap360=v=>((v%360)+360)%360;
const angDiff=(a,b)=>{let d=wrap360(a-b);if(d>180)d-=360;return d;};
function distNm(a,b){const R=3440,dLa=(b.lat-a.lat)*Math.PI/180,dLo=(b.lon-a.lon)*Math.PI/180;const h=Math.sin(dLa/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function brgTo(a,b){const dLo=(b.lon-a.lon)*Math.PI/180,l1=a.lat*Math.PI/180,l2=b.lat*Math.PI/180;return wrap360(Math.atan2(Math.sin(dLo)*Math.cos(l2),Math.cos(l1)*Math.sin(l2)-Math.sin(l1)*Math.cos(l2)*Math.cos(dLo))*180/Math.PI);}
function destPt(a,brg,nm){const d=nm/3440,br=brg*Math.PI/180,l1=a.lat*Math.PI/180,o1=a.lon*Math.PI/180;const l2=Math.asin(Math.sin(l1)*Math.cos(d)+Math.cos(l1)*Math.sin(d)*Math.cos(br));return{lat:l2*180/Math.PI,lon:(o1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(l1),Math.cos(d)-Math.sin(l1)*Math.sin(l2)))*180/Math.PI};}
const RANGE_STEPS=[0.082,0.082,0.132,0.165,0.247,0.329,0.494,0.823,1,1.5,2,3,5,8,10,15,20,30,50,80,100,150,200,300,500,800,1000,1500,2000]; // 29-step [E] navmap §2
const RANGE_LABELS=["Off","125ft","200ft","250ft","375ft","500ft","750ft","1250ft",".25nm",".375nm",".5nm",".75nm","1.25nm","2nm","2.5nm","3.75nm","5nm","7.5nm","12.5nm","20nm","25nm","37.5nm","50nm","75nm","125nm","200nm","250nm","375nm","500nm"];
const DATABAR_OPTS=["GS","DTK","TRK","ETE","DIS","BRG","XTK","TAS","ESA","MSA","TKE","VSR","ETA"]; // 13 extracted options
const SETUP_FIELDS=[
 {box:"DATE / TIME",label:"DATE",key:"date",opts:["20-DEC-26"]},{box:"DATE / TIME",label:"TIME",key:"time",opts:["19:06UTC"]},
 {box:"DATE / TIME",label:"TIME FORMAT",key:"timeFmt",opts:["UTC","LOCAL 12H","LOCAL 24H"]},{box:"DATE / TIME",label:"TIME OFFSET",key:"timeOff",opts:["-05:00","-04:00","+00:00"]},
 {box:"DISPLAY UNITS",label:"NAV ANGLE",key:"navAngle",opts:["MAGNETIC","TRUE"]},{box:"DISPLAY UNITS",label:"MAG VAR",key:"magVar",opts:["AUTO","MANUAL"]},
 {box:"DISPLAY UNITS",label:"DIS, SPD",key:"disSpd",opts:["NM/KT","KM/KPH"]},{box:"DISPLAY UNITS",label:"ALT, VS",key:"altVs",opts:["FT/FPM","M/M MIN"]},
 {box:"DISPLAY UNITS",label:"TEMP",key:"temp",opts:["°C","°F"]},{box:"DISPLAY UNITS",label:"FUEL",key:"fuelU",opts:["GAL","L"]},
 {box:"DISPLAY UNITS",label:"WEIGHT",key:"weight",opts:["LB","KG"]},{box:"DISPLAY UNITS",label:"POSITION",key:"posFmt",opts:["LAT/LON","MGRS"]},
 // AIRSPACE ALERTS full guide row set [U exact order]
 {box:"AIRSPACE ALERTS",label:"ALTITUDE BUFFER",key:"altBuf",opts:["200FT","500FT","1000FT"]},
 {box:"AIRSPACE ALERTS",label:"CLASS B",key:"clsB",opts:["ON","OFF"]},{box:"AIRSPACE ALERTS",label:"CLASS C",key:"clsC",opts:["ON","OFF"]},
 {box:"AIRSPACE ALERTS",label:"CLASS D",key:"clsD",opts:["ON","OFF"]},{box:"AIRSPACE ALERTS",label:"MOA",key:"moa",opts:["ON","OFF"]},
 {box:"AIRSPACE ALERTS",label:"RESTRICTED",key:"restr",opts:["ON","OFF"]},{box:"AIRSPACE ALERTS",label:"PROHIBITED",key:"prohib",opts:["ON","OFF"]},
 {box:"AIRSPACE ALERTS",label:"WARNING",key:"warn",opts:["ON","OFF"]},{box:"AIRSPACE ALERTS",label:"ALERT",key:"alertAs",opts:["ON","OFF"]},
 {box:"AIRSPACE ALERTS",label:"TRAINING",key:"train",opts:["ON","OFF"]},
 {box:"ARRIVAL / AUDIO",label:"ARRIVAL ALERT",key:"arvAlert",opts:["ON","OFF"]},{box:"ARRIVAL / AUDIO",label:"VOICE",key:"voice",opts:["ON","OFF"]},
 {box:"MFD DATA BAR FIELDS",label:"FIELD 1",key:"db1",opts:DATABAR_OPTS},{box:"MFD DATA BAR FIELDS",label:"FIELD 2",key:"db2",opts:DATABAR_OPTS},
 {box:"MFD DATA BAR FIELDS",label:"FIELD 3",key:"db3",opts:DATABAR_OPTS},{box:"MFD DATA BAR FIELDS",label:"FIELD 4",key:"db4",opts:DATABAR_OPTS},
 {box:"GPS CDI",label:"SELECTED",key:"cdiSel",opts:["0.30NM","1.00NM","2.00NM","AUTO"]},{box:"GPS CDI",label:"SYSTEM CDI",key:"cdiSys",opts:["AUTO","MANUAL"]},
 {box:"FLIGHT DIRECTOR",label:"FD FORMAT",key:"fdFmt",opts:["SINGLE CUE","CROSS POINTER"]},
 {box:"COM CONFIG",label:"CHANNEL SPACING",key:"comSpace",opts:["25.0 kHz","8.33 kHz"]},
 {box:"NEAREST APT",label:"RNWY SURFACE",key:"rwySurf",opts:["HARD","ANY"]},{box:"NEAREST APT",label:"MIN LENGTH",key:"minLen",opts:["0FT","2000FT","3000FT","4000FT"]}];
const S={
 lat:40.895,lon:-74.30,hdg:360,trk:360,alt:2500,altTrue:2500,ias:105,tas:108,gs:108,vs:0,pitch:2,roll:0,slip:0, // S.alt = INDICATED alt (baro-driven, drawn by PFD/MFD); altTrue = pressure/geometric alt integrated by the flight model
 hdgBug:360,altBug:3000,crs:360,crsKept:360,baro:29.92,vsBug:0,iasBug:100,windDir:270,windSpd:8,oat:12,
 throttle:0.62,ail:0,ele:0,rud:0,paused:false,time:0,aircraft:"182T",
 com:[{a:118.1,s:124.85},{a:121.9,s:118.0}],nav:[{a:115.7,s:110.3},{a:112.9,s:108.4}],
 tune:"COM1",xpdr:{mode:"ALT",code:1200,ident:0,entry:null,reply:0},
 cdiSource:"GPS",obs:false,phase:"TERM",adfDme:"ADF",brgSrc:["NAV1","GPS"],dmeShow:[true,true],xpdrSel:1,
 fpl:["KCDW","DOWDY","KTEB"],fplActive:0,fplCursor:1,directTo:null,dtoInput:"",dtoSearch:"",procAirport:"KCDW",procCursor:0,proc:{view:"window",kind:"APR",option:3,stage:0,idx:0,trans:0,mins:null,loaded:{APR:null,ARR:null,DEP:null},active:false,susp:false,vtf:false,missedActive:false,confirmMissed:false,notGps:false},wptCursor:0,wptKind:"APT",setupCursor:0,
 fplEdit:"",fmsChapter:0, // FMS outer=chapter inner=cursor
 nrstTab:"APT", // APT VOR NDB FIX FREQ
 declutterLevel:1, // default DCLTR-1: wide-range map readable (Guy video) dtoTyped:"",dtoWin:null, // declutter: 0=No,1,2,3 [guide Table 5-3], DCLTR softkey cycles
 afcs:{fd:true,ap:false,yd:false,rollCoupled:"ROL",rollLost:"",rollLostAt:0,pitchLost:"",pitchLostAt:0,rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmed2:"",vsRef:0,altRef:3000,apDiscUntil:0}, // GFC700 kept per Guy; no WINGS mode exists
 pfdSoft:0,mfdSoft:0,pfd:{windMode:1,inset:true,fdFormat:"SNGL",hsiFormat:"360",altUnit:"IN",insetRangeIdx:14,insetLayers:{TRAFFIC:false,TOPO:true,TERRAIN:false,STRMSCP:false,NEXRAD:false,"XM LTNG":false},nrstWindow:false,fplWindow:false,procWindow:false,fplCursorOn:true,actConfirm:false,insetPan:false,insetPanX:0,insetPanY:0},
 mfd:{page:"NAVMAP",prevPage:"NAVMAP",range:20,rangeIdx:16,orient:"N-UP",panX:0,panY:0,cursorOn:false,menu:null,info:null,chart:false,
  layers:{TRAFFIC:false,TOPO:true,TERRAIN:false,AIRWAYS:false,STRMSCP:false,NEXRAD:false,"XM LTNG":false,RADAR:false},
  autoZoom:false,eis:null,mapSetup:false,fplView:"NARROW",fplCols:"LEG-LEG",atkOfst:0,atkEdit:false,
  catalog:[{name:"KCDW-KTEB",legs:["KCDW","DOWDY","KTEB"]},{name:"KCDW-KHPN",legs:["KCDW","GREKI","KHPN"]}],catCursor:0,
  legAlt:{},wptTab:"APT",chkCat:0,chkItem:0,chkDone:{},trip:{odo:0},util:{timer:0},xm:{ch:1,vol:5,cat:"MUSIC"},
  trafficMode:"OPERATE",strmMode:"CELL",wxMode:"METAR"},
 setup:{date:"20-DEC-26",time:"19:06UTC",timeFmt:"UTC",timeOff:"-05:00",navAngle:"MAGNETIC",magVar:"AUTO",disSpd:"NM/KT",altVs:"FT/FPM",temp:"°C",fuelU:"GAL",weight:"LB",posFmt:"LAT/LON",altBuf:"200FT",clsB:"ON",clsC:"ON",clsD:"ON",moa:"ON",restr:"ON",prohib:"ON",warn:"ON",alertAs:"ON",train:"ON",fdFmt:"SINGLE CUE",arvAlert:"ON",voice:"ON",db1:"GS",db2:"DTK",db3:"TRK",db4:"ETE",cdiSel:"0.30NM",cdiSys:"AUTO",comSpace:"25.0 kHz",rwySurf:"HARD",minLen:"0FT"},
 vnv:{wpt:null,alt:1500,offset:0,fpa:3,edit:false,field:0,active:false},
 profile:{active:"DEFAULT",used:1,slots:{DEFAULT:null}},
 alerts:[],arrivalAnnounced:false,timer:{running:false,elapsed:0},refs:{vr:59,vx:65,vy:80,vglide:76,mins:500,field:0,on:{vglide:true,vr:true,vx:true,vy:true},minsMode:"BARO"},pfdPanel:null,pfdMenu:null,alertMsg:"",
 demoMode:"TRK FPL+V",demoOverlayUntil:0,demoHdg:360,demoAlt:3000,seqSuspended:false,dtoFrom:null,dtoIndex:null, // demo setup [E enum MANUAL/TRK FPL/TRK FPL+V gains §6; default MANUAL here so HDG bug steers no-input, trainer param default is TRK FPL+V - flagged]
 vol:{nav:[5,5],com:[5,5]},navId:[false,false],comSq:[false,false], // audio state only, no numeric display on GDU [scale U]
 keys:{},engine:{rpm:1750,man:20.4,ff:8.7,oilP:75,oilT:180,cht:360,egt:1350,fuelL:30,fuelR:30,volts:28.2,amps:14,vac:5.0,engHrs:1245.6,cyl:0,assist:false,leanPeak:null,fuelUsed:0,galRem:60,co:0,essVolts:28.0,sbyAmps:0.0}, // synthetic values
};
// Baro/indicated altitude: ~1000 ft per inHg. S.alt is indicated (what the
// tape, ALT bug capture and scoreboard use); altTrue only integrates VS and
// feeds density/GS geometry. Direct S.baro/S.alt assignment is re-synced in
// stepSim so harness/scenario pokes behave like knob turns.
let _baroSeen=29.92,_altIndSeen=2500,_hdgBugSeen=360,_altBugSeen=3000;
const baroOffset=()=>(S.baro-29.92)*1000;
function setBaro(v){ v=clamp(+v.toFixed(2),28.1,31); S.alt+=(v-S.baro)*1000; S.baro=v;
 _baroSeen=v; _altIndSeen=S.alt; return S.baro; }
function setAltBug(v){ S.altBug=clamp(Math.round(v),0,15000); S.demoAlt=S.altBug; _altBugSeen=S.altBug; S.afcs.altLeft=false;
 return S.altBug; } // Selected Altitude only: the ALT reference stays [guide p447]
const DEMO_MODES=["MANUAL","TRK FPL","TRK FPL+V"];
function setDemoMode(m){ if(!DEMO_MODES.includes(m))return false;
 S.demoMode=m; S.demoAlt=S.altBug; S.demoHdg=S.hdgBug; return true; } // capture current alt/bug on switch [I]
function cycleDemoMode(){ const i=DEMO_MODES.indexOf(S.demoMode);
 return setDemoMode(DEMO_MODES[(i+1)%DEMO_MODES.length])?S.demoMode:false; }
function aprLoaded(){ return S.proc.loaded.APR; }
function finalCourse(){ const L=aprLoaded(); if(!L)return S.crs;
 const f=wpt(L.faf),m=wpt(S.fpl[L.mapIdx]); return (f&&m)?brgTo(f,m):S.crs; }
function activeDest(){ if(S.directTo)return wpt(S.directTo);
 if(S.proc.vtf&&aprLoaded())return wpt(aprLoaded().faf); // VTF: FAF is active-to, guidance is final course line
 const id=S.fpl[S.fplActive+1]||S.fpl[S.fplActive]; return wpt(id); }
function xtkNm(){ const from=S.directTo?(S.dtoFrom||{lat:S.lat,lon:S.lon}):(wpt(S.fpl[S.fplActive])||{lat:S.lat,lon:S.lon}); const to=activeDest(); if(!to)return 0; // DTO leg origin is position at activation, else XTK is identically 0
 const d13=distNm(from,{lat:S.lat,lon:S.lon})/3440, th13=brgTo(from,{lat:S.lat,lon:S.lon})*Math.PI/180, th12=brgTo(from,to)*Math.PI/180;
 return Math.asin(Math.sin(d13)*Math.sin(th13-th12))*3440; }
function cdiFullScale(){ if(S.setup.cdiSel==="0.30NM")return 0.3; if(S.setup.cdiSel==="1.00NM")return 1.0; if(S.setup.cdiSel==="2.00NM")return 2.0;
 if(S.phase==="ENR"||S.phase==="OCN")return 2.0;
 if(S.phase==="TERM"||S.phase==="MAPR")return 1.0; // missed 1.0 [E trainer mode 2; newer guides 0.3]
 if(S.phase==="LNAV"||S.phase==="LNAV+V"||S.phase==="LPV"){ const L=aprLoaded();
  const m=L?wpt(S.fpl[L.mapIdx]):activeDest();
  const d=m?distNm({lat:S.lat,lon:S.lon},m):0;
  return clamp((d+3048.037/1852)*Math.tan(2*Math.PI/180),0.0576,0.3); } // angular final [E]
 return 0.3; } // DPRT/APPR
// CDI sources GPS/VOR1/VOR2/LOC1/LOC2 [guide]. LOC annunciation follows the
// tuned NAV1/NAV2 frequency being in the LOC band (108.10-111.95 odd tenths);
// VOR1/VOR2 use the station matching NAV1/NAV2 active freq (synthetic DB).
function navStation(i){ const f=S.nav[i].a; return WPTS.find(w=>w.kind==="VOR"&&Math.abs(w.freq-f)<0.005)||null; }
function isLocFreq(f){ return f>=108.1&&f<=111.95&&Math.floor(f*10+0.001)%2===1; } // odd tenths (109.35 = 109.3 channel)
const navIdx=lab=>lab.endsWith("2")?1:0; // VORn/LOCn share the NAVn receiver
function cdiLabel(){ if(S.cdiSource==="GPS")return "GPS";
 const i=navIdx(S.cdiSource); return (isLocFreq(S.nav[i].a)?"LOC":"VOR")+(i+1); }
// The approach whose localizer NAVn receives. FAA data lacks some
// frequencies: those take any LOC frequency.
function locApr(lab){ const L=aprLoaded(); return lab.startsWith("LOC")&&L&&S.proc.active&&
 (!L.freq||Math.abs(+L.freq-S.nav[navIdx(lab)].a)<0.005)?L:null; }
function cdiCycle(){ const o=["GPS","VOR1","VOR2"]; // LOC1 is not a cycle stop: it annunciates on VOR1 when ILS freq tuned
 setCdi(o[(o.indexOf(S.cdiSource==="LOC1"?"VOR1":S.cdiSource)+1)%3]); return cdiLabel(); }
// S.crs is what the course pointer shows: the DTK with GPS, the Selected
// Course with VOR/LOC/OBS [guide p58, p463]. crsKept holds the other one.
// Whether VOR1 and VOR2 have a course each is not in the guide: shared here.
function setCdi(src){ if((src==="GPS")!==(S.cdiSource==="GPS"))[S.crs,S.crsKept]=[S.crsKept,S.crs];
 S.cdiSource=src; gpsCrs(); }
function gpsCrs(){ if(S.cdiSource==="GPS"&&!S.obs)
 S.crs=Math.round(S.hold&&S.hold.active?holdInbound(S.hold):dtkLeg()); }
function turnCrs(d){ if(S.cdiSource!=="GPS"||S.obs)S.crs=wrap360(S.crs+d); }
function centerCrs(){ // CRS push: bearing to the station, or the waypoint with OBS [guide p58]
 const t=S.cdiSource!=="GPS"?navStation(S.cdiSource==="VOR2"?1:0):S.obs?activeDest():null;
 if(t)S.crs=Math.round(brgTo({lat:S.lat,lon:S.lon},t)); }
function legFrom(){ if(S.directTo)return S.dtoFrom||null;
 if(S.proc.vtf&&aprLoaded()){ const f=wpt(aprLoaded().faf); // extended final course, 30 NM back [guide VTF]
  return f?destPt(f,finalCourse()+180,30):null; }
 return wpt(S.fpl[S.fplActive])||null; }
function dtkLeg(){ const a=legFrom(),b=activeDest(); if(!b)return S.crs;
 return a?brgTo(a,b):brgTo({lat:S.lat,lon:S.lon},b); } // DTK is leg course, not bearing-to
function toFrom(){ const lab=cdiLabel();
 if(lab==="GPS"){ const d=activeDest(); if(!d)return "TO";
  return Math.abs(angDiff(brgTo({lat:S.lat,lon:S.lon},d),dtkLeg()))<90?"TO":"FROM"; }
 const t=navStation(navIdx(lab)); if(!t)return "TO";
 return Math.abs(angDiff(brgTo({lat:S.lat,lon:S.lon},t),S.crs))<90?"TO":"FROM"; }
function cdiDev(){ const lab=cdiLabel();
 if(lab==="GPS"){ if(S.obs){ const d=activeDest(); if(!d)return 0;
   // OBS: suspend sequencing, CRS knob selects course through active wpt
   const dist=distNm({lat:S.lat,lon:S.lon},d),b=brgTo({lat:S.lat,lon:S.lon},d);
   return clamp(-dist*Math.sin(angDiff(b,S.crs+180)*Math.PI/180)/cdiFullScale(),-1.25,1.25); }
  // xtkNm + = right of course; needle deflects toward the course (left),
  // so GPS dev sign is -xtk (VOR dev below is already needle-side).
  return clamp(-xtkNm()/cdiFullScale(),-1.25,1.25); }
 if(locApr(lab)){ const L=locApr(lab),m=wpt(S.fpl[L.mapIdx]);
  if(m){ const xtk=xtkNm(); // leg is final course (VTF ext / FAF->MAP)
   const d=Math.max(distNm({lat:S.lat,lon:S.lon},m),0.2);
   return clamp(-xtk/(d*Math.tan(2.5*Math.PI/180)),-1.25,1.25); } } // LOC 2.5deg FS [E/I]
 const t=navStation(navIdx(lab)); if(!t)return 0;
 const b=brgTo({lat:S.lat,lon:S.lon},t);
 const fs=lab.startsWith("LOC")?2.5:10; // degrees full-scale [guide approx]
 let dev=angDiff(b,S.crs)/fs; if(S.afcs.rollCoupled==="BC"||S.afcs.rollArmed==="BC")dev=-dev; // BC reverse sensing
 return clamp(dev,-1.25,1.25); }
// Valid deviation data for a source [guide p62, p462]: a tuned VOR, the
// active approach's localizer (the only ones known here), or a GPS waypoint.
function navSignal(lab=cdiLabel()){ if(lab==="GPS")return !!activeDest();
 if(lab==="BC")lab=cdiLabel();
 const i=lab.endsWith("2")?1:0,L=aprLoaded();
 if(lab.startsWith("LOC"))return !!L&&S.proc.active&&(!L.freq||Math.abs(+L.freq-S.nav[i].a)<0.005);
 return !!navStation(i); }
// Vertical deviation is NOT lateral CDI: GS (LOC) / GP (GPS LPV-style,
// synthetic profile to destination elev+50) computed separately.
function vertDev(){ const lab=cdiLabel(),L=aprLoaded();
 if(!navSignal(lab))return null;
 const d=(L&&S.proc.active)?wpt(S.fpl[L.mapIdx]):activeDest(); if(!d)return null;
 const dis=distNm({lat:S.lat,lon:S.lon},d);
 if(locApr(lab)&&/ILS/.test(L.name)){ if(dis>15)return null;
  const gsAlt=(d.elev||0)+50+dis*6076*Math.tan(3*Math.PI/180);
  return {kind:"GS",dev:clamp((S.altTrue-gsAlt)/500,-1,1)}; } // ILS only; LOC = no GS
 if(lab==="GPS"&&S.proc.active&&L&&L.service){ const gpAlt=(d.elev||0)+50+dis*6076*Math.tan(3*Math.PI/180);
  return {kind:"GP",dev:clamp((S.altTrue-gpAlt)/500,-1,1)}; } // LNAV+V advisory GP [WAAS assumed, flagged]
 return null; }
function fdCommands(){ let rollCmd=0,pitchCmd=S.pitch; const a=S.afcs;
 if(a.rollCoupled==="HDG") rollCmd=clamp(angDiff(S.hdgBug,S.hdg)*0.8,-25,25);
 else if(["GPS","VOR1","VOR2","LOC1","LOC2","BC"].includes(a.rollCoupled))
  // steer toward the needle: dev + (course right) => right bank
  rollCmd=a.rollCoupled==="GPS"?gpsSteerRoll():
   clamp(cdiDev()*18+angDiff(a.rollCoupled==="BC"?S.crs+180:S.crs,S.hdg)*0.3,-25,25);
 else if(a.rollCoupled==="ROL") rollCmd=S.roll; // ROL holds current bank [guide]
 if(a.pitchCoupled==="ALT") pitchCmd=clamp(altHoldPitch(a.altRef),-11.5,12.5); // PD on indicated, no steady-state offset
 else if(a.pitchCoupled==="VS") pitchCmd=clamp(Math.atan2(a.vsRef/101.27,Math.max(S.tas,30))*180/Math.PI+(a.vsRef-S.vs)*0.002,-11.5,12.5);
 else if(a.pitchCoupled==="FLC") pitchCmd=clamp(2+(S.ias-S.iasBug)*0.15,-11.5,12.5); // FLC ref = IAS bug
 else if(a.pitchCoupled==="VPTH"){const vc=vnvCalc();
  pitchCmd=vc?clamp(Math.atan2(vc.vsReq/101.27,Math.max(S.tas,30))*180/Math.PI+(vc.vsReq-S.vs)*0.002,-11.5,12.5):S.pitch;}
 else if(a.pitchCoupled==="GS"||a.pitchCoupled==="GP"){const v=vertDev();
  pitchCmd=v?clamp(-3-v.dev*6,-11.5,12.5):S.pitch;} // 3deg path in this model (VS=sin(pitch)*TAS), dev+ = above => pitch down
 else if(a.pitchCoupled==="PIT") pitchCmd=S.pitch;
 if(a.rollLost)rollCmd=0; // signal lost: wings level [guide p443]
 return{pitchCmd:clamp(pitchCmd,-20,20),rollCmd:clamp(rollCmd,-25,25)}; }
// GFC700 AFCS [guide]. No WINGS mode. HDG toggles HDG/ROL. NAV/APR arm
// without disturbing the coupled roll mode; capture is continuous in
// stepSim (deviation + intercept criteria), not on keypress.
function afcsPress(k){ const a=S.afcs;
 if(["HDG","NAV","APR","BC","FD"].includes(k))a.rollLost=""; // a mode key stops the flashing [guide p443]
 if(["ALT","VS","FLC","VNV","APR","FD"].includes(k))a.pitchLost="";
 if(k==="FD"){ if(!a.fd){a.fd=true;if(!a.pitchCoupled)a.pitchCoupled="PIT";if(!a.rollCoupled)a.rollCoupled="ROL";}
  else if(!a.ap){a.fd=false;a.pitchCoupled="";a.rollCoupled="";a.pitchArmed="";a.pitchArmed2="";a.rollArmed="";} }
 else if(k==="AP"){ const was=a.ap; a.ap=!a.ap; if(was&&!a.ap)a.apDiscUntil=S.time+5; if(a.ap){a.fd=true;a.apDiscUntil=0; // defaults ROL/PIT when no mode selected [guide]
   if(!a.rollCoupled)a.rollCoupled="ROL"; if(!a.pitchCoupled)a.pitchCoupled="PIT";} }
 // YD: manual only, never auto-engaged with AP [flagged: club 182T has no
 // YD/KAP140 per DECISIONS, but Guy kept GFC700 scope, so YD stays manual]
 else if(k==="YD"){ a.yd=!a.yd; }
 else if(k==="HDG"){ a.rollCoupled=a.rollCoupled==="HDG"?"ROL":"HDG"; a.rollArmed=""; }
 else if(k==="NAV"){ if(["GPS","VOR1","VOR2","LOC1","LOC2","BC"].includes(a.rollCoupled)){a.rollCoupled="ROL";a.rollArmed="";}
  else a.rollArmed=a.rollArmed?"":cdiLabel(); } // coupled (HDG/ROL) kept while armed; capture continuous
 else if(k==="APR"){ if(a.rollArmed||a.pitchArmed2){a.rollArmed="";a.pitchArmed2="";}
  else { // already coupled to source (NAV GPS/LOC): APR only arms vertical
   if(a.rollCoupled!==cdiLabel())a.rollArmed=cdiLabel();
   a.pitchArmed2=cdiLabel()==="GPS"?"GP":cdiLabel().startsWith("LOC")?"GS":"";} }
 else if(k==="BC"){ a.rollArmed=a.rollArmed==="BC"?"":"BC"; } // LOC backcourse, reverse sensing in cdiDev
 else if(k==="ALT"){ if(a.pitchCoupled==="ALT")a.pitchCoupled="PIT";
  else {a.pitchCoupled="ALT"; a.altRef=S.demoAlt=Math.round(S.alt/10)*10;} } // holds the present altitude, nearest 10 ft [guide p447]
 else if(k==="VS"){ if(a.pitchCoupled==="VS")a.pitchCoupled="PIT";
  else {a.pitchCoupled="VS"; a.vsRef=clamp(Math.round(S.vs/100)*100,-2000,2000);} } // ALT/VPTH stays armed for capture
 else if(k==="FLC"){ if(a.pitchCoupled==="FLC")a.pitchCoupled="PIT";
  else {a.pitchCoupled="FLC"; S.iasBug=100;} } // oracle FLC ref 100KT // ALT/VPTH stays armed
 else if(k==="VNV"){ a.pitchArmed=a.pitchArmed==="VPTH"?"":"VPTH"; }
 else if(k==="UP"||k==="DN"){ noseAdjust(k==="UP"?1:-1); } // NOSE UP/DN bezel labels
 armAlts();
}
// ALTS is armed whenever PIT/VS/FLC is active [guide Table 7-2]. altLeft:
// just left the Selected Altitude, no recapture until 50 ft away.
function armAlts(){ const a=S.afcs,on=["PIT","VS","FLC"].includes(a.pitchCoupled);
 if(on&&!a.pitchArmed)a.pitchArmed="ALTS"; else if(!on&&a.pitchArmed==="ALTS")a.pitchArmed="";
 return on; }
// NOSE UP/DN adjusts the active pitch reference, clamped [guide increments
// VS 100 fpm / FLC 1 kt / PIT 0.5deg approx - flagged U exact steps]
function noseAdjust(d){ const a=S.afcs;
 if(a.pitchCoupled==="VS")a.vsRef=clamp(a.vsRef+d*100,-2000,2000);
 else if(a.pitchCoupled==="FLC")S.iasBug=clamp(S.iasBug-d,40,200); // NOSE UP = slower ref, NOSE DN = faster [guide]
 else if(a.pitchCoupled!=="ALT"){a.pitchCoupled="PIT"; S.pitch=clamp(S.pitch+d*0.5,-15,20);} }
function afcsCapture(){ const a=S.afcs;
 // Data lost: back to ROL (wings level) / PIT, lost mode flashes up to 10 s [guide p443]
 if(/^(GPS|VOR|LOC|BC)/.test(a.rollCoupled)&&!navSignal(a.rollCoupled)){
  a.rollLost=a.rollCoupled;a.rollLostAt=S.time;a.rollCoupled="ROL";}
 if(["GS","GP"].includes(a.pitchCoupled)&&vertDev()?.kind!==a.pitchCoupled){
  a.pitchLost=a.pitchCoupled;a.pitchLostAt=S.time;a.pitchCoupled="PIT";}
 if(a.rollCoupled!=="ROL"||S.time-a.rollLostAt>=10)a.rollLost="";
 if(a.pitchCoupled!=="PIT"||S.time-a.pitchLostAt>=10)a.pitchLost="";
 // Roll capture gates [guide behaviour; LOC factor E gains-afcs]:
 // GPS roll-steering captures on XTK (DTO leg origin = aircraft, XTK~0,
 // so NAV after DTO captures immediately and turns to DTK — Guy bug was
 // intercept<60 gate leaving GPS armed/grey with fix behind the nose).
 // VOR/LOC/BC capture on deviation + intercept (closing) criteria.
 if(a.rollArmed&&navSignal(a.rollArmed)){ const dev=Math.abs(cdiDev());
  const intercept=Math.abs(angDiff(cdiLabel()==="GPS"?dtkLeg():S.crs,S.hdg));
  let cap=false;
  if(a.rollArmed==="GPS")cap=Math.abs(xtkNm())<=Math.max(1.0,cdiFullScale())||dev<0.5;
  else if(a.rollArmed.startsWith("LOC")||a.rollArmed==="BC")cap=dev<0.4&&intercept<45;
  else cap=dev<0.5&&intercept<60; // VOR1/VOR2
  if(cap){ a.rollCoupled=a.rollArmed; a.rollArmed=""; } }
 if(a.pitchArmed2){ const v=vertDev();
  if(v&&Math.abs(v.dev)<0.5&&(a.rollCoupled===cdiLabel()||a.rollCoupled==="BC")){
   a.pitchCoupled=a.pitchArmed2; a.pitchArmed2=""; } }
 const off=S.altBug-S.alt; // INDICATED alt; hold at 50 ft [guide p446]
 if(a.wasAlt&&a.altRef===S.altBug)a.altLeft=true;
 if(Math.abs(off)>=50)a.altLeft=false;
 if(armAlts()&&Math.abs(off)<50&&off*S.vs>0&&!a.altLeft){a.pitchCoupled="ALT";a.altRef=S.altBug;armAlts();}
 a.wasAlt=a.pitchCoupled==="ALT";
}
// Demo flight drivers (afd-demo-logic §3 / gains §6): priority AP servo >
// manual axes > demo. MANUAL holds demo heading (HDG bug polled into it)
// + demo altitude; TRK FPL steers the active leg/DTO, altitude hold;
// TRK FPL+V same lateral, pitch follows FD vertical mode / armed ALT,
// altitude-hold fallback. No AFCS annunciation is changed by demo steering.
function altHoldPitch(target){ const vsCmd=clamp(2.0*(target-S.alt)-0.2*S.vs,-3000,3000); // PD + maxVS fallback [E form, gains adapted: extracted 0.3/-0.1 tail is minutes-long]
 return clamp(Math.atan2(vsCmd/101.27,Math.max(S.tas,30))*180/Math.PI,-15,15); }
function gpsSteerRoll(){ if(S.obs&&activeDest()) // OBS: steer to CRS line through active wpt
  return clamp(angDiff(S.crs+clamp(cdiDev()*30,-40,40),S.hdg)*0.8,-25,25);
 if(S.proc.susp&&aprLoaded()) // SUSP at MAP: course guidance continues on final course [guide]
  return clamp(angDiff(finalCourse()-clamp(xtkNm()*15,-40,40),S.hdg)*0.8,-25,25);
 if(S.seqSuspended||!activeDest())return 0;
 // intercept-angle steering: desired track offset from DTK by XTK
 // (right of course => intercept from the left), bank toward it
 const desired=dtkLeg()-clamp(xtkNm()*15,-40,40);
 return clamp(angDiff(desired,S.hdg)*0.8,-25,25); }
function legSteerRoll(){ return gpsSteerRoll(); }
function demoCommands(fd){ const a=S.afcs;
 if(S.demoMode==="TRK FPL")return{pitchCmd:altHoldPitch(S.demoAlt),rollCmd:clamp(legSteerRoll(),-20,20),pitchLag:0.8,rollLag:1.4};
 if(S.demoMode==="TRK FPL+V"){ let pitchCmd;
  if(["VS","FLC","VPTH","GS","GP"].includes(a.pitchCoupled))pitchCmd=fd.pitchCmd;
  else if(a.pitchArmed==="ALTS")pitchCmd=clamp(altHoldPitch(S.altBug),-11.5,12.5);
  else pitchCmd=altHoldPitch(S.demoAlt);
  return{pitchCmd,rollCmd:clamp(legSteerRoll(),-20,20),pitchLag:0.8,rollLag:1.4}; }
 return{pitchCmd:altHoldPitch(S.demoAlt), // MANUAL
  rollCmd:clamp(angDiff(S.demoHdg,S.hdg)*0.55,-20,20),pitchLag:0.8,rollLag:1.4}; }
// Waypoint sequencing: arrival = within 0.5 NM or abeam-passed within 2 NM.
// OBS suspends. DTO in FPL sequences to the leg departing it (incl. VTF
// FAF -> final); DTO final/off-plan clears and resumes the FPL leg; final
// FPL leg arrival suspends guidance (dest stays active, wings level)
// instead of steering back. [arrival semantics I, flagged]
function sequenceCheck(){ if(S.obs||S.proc.susp)return; const d=activeDest(); if(!d)return;
 const dis=distNm({lat:S.lat,lon:S.lon},d);
 const abeam=dis<2&&Math.abs(angDiff(brgTo({lat:S.lat,lon:S.lon},d),dtkLeg()))>100;
 if(dis>=0.5&&!abeam)return;
 const L=aprLoaded();
 if(S.proc.vtf&&L){ S.proc.vtf=false; S.fplActive=L.mapIdx-1; // FAF crossed -> final leg FAF->MAP
  S.seqSuspended=false; gpsCrs(); return; }
 if(S.directTo){ const id=S.directTo;
  const i=(S.dtoIndex!=null&&S.fpl[S.dtoIndex]===id)?S.dtoIndex:S.fpl.indexOf(id);
  S.directTo=null; S.dtoFrom=null; S.dtoIndex=null; S.seqSuspended=false;
  if(i>=0&&i<S.fpl.length-1)S.fplActive=i; // sequence past DTO waypoint (incl. IAF -> approach legs)
  if(L&&i>=L.start)S.proc.active=true;
  gpsCrs(); return; }
 if(L&&S.proc.active&&!S.proc.missedActive&&S.fplActive===L.mapIdx-1){
  // MAP crossed: sequencing SUSPENDS, does not auto-sequence to missed [guide/TSO]
  S.proc.susp=true; S.seqSuspended=true; return; }
 if(S.fplActive<S.fpl.length-2){ S.fplActive++; S.seqSuspended=false;
  gpsCrs(); } // CRS arrow follows new leg DTK
 else S.seqSuspended=true; } // final leg / MAHP hold: arrived, do not turn back
 if(S.hold&&activeDest()&&activeDest().id===S.hold.fix){
  S.hold.active=true;S.seqSuspended=true;gpsCrs();}
let _acc=0,_wob=0;
function stepSim(dt){ _acc+=dt; const h=1/40; let n=0;
 while(_acc>=h&&n<10){ _acc-=h; n++;
  // re-sync external pokes even while paused (baro knob moves the tape)
  if(S.baro!==_baroSeen){S.alt+=(S.baro-_baroSeen)*1000;_baroSeen=S.baro;_altIndSeen=S.alt;}
  if(S.alt!==_altIndSeen)S.altTrue=S.alt-baroOffset();
  if(S.hdgBug!==_hdgBugSeen){S.demoHdg=S.hdgBug;_hdgBugSeen=S.hdgBug;} // HDG bug -> demo heading [E]
  if(S.altBug!==_altBugSeen){S.demoAlt=S.altBug;_altBugSeen=S.altBug;} // ALT bug -> demo altitude, like HDG bug: knob climbs/descends no-input demo (tapes live)
  if(S.paused)continue; S.time+=h;
  const fd=fdCommands(); const a=S.afcs;
  if(S.ias>=30||S.gs>=30){ if(a.ap){ S.pitch+=(clamp(fd.pitchCmd,-40,40)-S.pitch)*Math.min(1,3*h); S.roll+=(clamp(fd.rollCmd,-60,60)-S.roll)*Math.min(1,3*h); }
   else if(S.ail||S.ele){ // manual body rates 30deg/s [E]; ail+ = right bank, ele+ = nose up
    S.roll=clamp(S.roll+S.ail*30*h,-60,60); S.pitch=clamp(S.pitch+S.ele*30*h,-25,25);
    S.demoAlt=S.alt; S.demoHdg=S.hdg; } // release: demo holds alt/heading where left [I]
   else { const dc=demoCommands(fd);
    S.pitch+=(clamp(dc.pitchCmd,-40,40)-S.pitch)*Math.min(1,dc.pitchLag*h);
    S.roll+=(clamp(dc.rollCmd,-60,60)-S.roll)*Math.min(1,dc.rollLag*h); } }
  // TAS: throttle target [E slew +5/-20 kt/s] with pitch energy coupling
  // (trainer has none; Guy: tapes must respond — climb bleeds, descent gains)
  const tasT=S.throttle*200;
  // clamp AFTER gravity: clamping thrust first locked TAS at 0 in a held
  // nose-up stall (frozen tapes, reset-only recovery — Guy). Light
  // deterministic turbulence keeps IAS/ALT tapes alive in level cruise;
  // engine gauges deliberately excluded (stable MP/RPM).
  const turb=0.25*Math.sin(S.time*0.9)+0.15*Math.sin(S.time*2.3);
  const tasAccel=clamp((tasT-S.tas)*0.25-19.07*Math.sin(S.pitch*Math.PI/180)+turb,-20,5);
  S.tas=clamp(S.tas+tasAccel*h,0,240);
  S.ias=clamp(S.tas/(1+S.altTrue/45000),0,220);
  S.vs=Math.sin(S.pitch*Math.PI/180)*S.tas*101.27
    +(S.tas>40?90*Math.sin(S.time*0.8)+40*Math.sin(S.time*2.1):0) // turbulence wander
    -Math.max(0,45-S.tas)*30; // stall sink: never frozen mid-air at TAS 0
  S.altTrue=clamp(S.altTrue+S.vs/60*h,-1000,20000); S.alt=S.altTrue+baroOffset(); _altIndSeen=S.alt;
  const hdgRate=S.tas>10? Math.tan(S.roll*Math.PI/180)*9.81/(S.tas*0.51444)*180/Math.PI:0;
  S.hdg=wrap360(S.hdg+hdgRate*h);
  // Wind triangle: air vector along HEADING at TAS + wind vector (windDir =
  // FROM); ground track/GS from the sum, position moves along track.
  const wx=S.windSpd*Math.sin((S.windDir+180)*Math.PI/180), wy=S.windSpd*Math.cos((S.windDir+180)*Math.PI/180);
  const vx=S.tas*Math.sin(S.hdg*Math.PI/180)+wx, vy=S.tas*Math.cos(S.hdg*Math.PI/180)+wy; S.gs=Math.hypot(vx,vy);
  if(S.gs>1){ S.trk=wrap360(Math.atan2(vx,vy)*180/Math.PI);
   const np=destPt({lat:S.lat,lon:S.lon},S.trk,S.gs*h/3600); S.lat=np.lat; S.lon=np.lon; }
  sequenceCheck();
  // EIS wobble: trainer table is +-5% [E] but rendered as a slow 5 s swing
  // it reads as MP/RPM wandering on their own (Guy) — keep only a trace:
  // +-0.4% RPM/MP, +-1% FF, +-0.5% temps/pressures, stable at fixed throttle.
  _wob+=h; const wave=1-2*Math.abs(((_wob*0.4)%2)-1); // -1..1 triangle
  const tri=1+0.004*wave, triF=1+0.01*wave, triT=1+0.005*wave;
  S.engine.rpm=(200+2500*S.throttle)*tri; S.engine.man=clamp((8+S.throttle*20)*tri,0,40);
  S.engine.ff=clamp(S.throttle*14*triF,0,22); S.engine.oilP=clamp(75*triT,0,120); S.engine.cht=clamp(360*triT,100,505); S.engine.egt=clamp(1350*triT,1100,1500);
  if(S.xpdr.ident>0)S.xpdr.ident-=h;
  if(S.timer.running)S.timer.elapsed+=h; S.mfd.trip.odo+=S.gs*h/3600; S.mfd.util.timer+=h;
  const dd=activeDest(),ddis=dd?distNm({lat:S.lat,lon:S.lon},dd):99;
  {const L=aprLoaded(); // flight-phase annunciation [guide Table 2-1 / E scaling]
   if(cdiLabel()!=="GPS")S.phase="";
   else if(S.proc.missedActive)S.phase="MAPR";
   else if(L&&S.proc.active&&L.service&&(S.proc.vtf||S.fplActive>=L.mapIdx-2)&&
     distNm({lat:S.lat,lon:S.lon},wpt(L.faf))<=2.5)S.phase=L.service; // LNAV+V inside ~2 NM of FAF
   else {const dest=L?wpt(L.apt):wpt(S.fpl[S.fpl.length-1]);
    const dd2=dest?distNm({lat:S.lat,lon:S.lon},dest):ddis;
    S.phase=dd2<=30?"TERM":"ENR";} // TERM within 30 NM of destination [guide]
   // Auto GPS->LOC CDI switch [guide/E 15 NM]: LOC/ILS approach active,
   // FAF active-to (or VTF), valid LOC freq tuned in NAV1, <15 NM to FAF.
   if(L&&S.proc.active&&L.freq&&isLocFreq(+L.freq)&&S.cdiSource==="GPS"&&
      Math.abs(S.nav[0].a-(+L.freq))<0.005&&
      (S.proc.vtf||(activeDest()&&activeDest().id===L.faf))&&
      distNm({lat:S.lat,lon:S.lon},wpt(L.faf))<15)cdiToLoc();
   gpsCrs();}
  afcsCapture();
  {const burn=S.engine.ff*h/3600; S.engine.fuelUsed+=burn; S.engine.galRem=Math.max(0,(S.engine.galRem??60)-burn); const side=S.engine.fuelL>=S.engine.fuelR?"fuelL":"fuelR"; S.engine[side]=Math.max(0,S.engine[side]-burn);} // fuel burn synthetic
  if(S.xpdr.reply>0)S.xpdr.reply-=h;
  const vc=vnvCalc();
  if(S.afcs.pitchArmed==="VPTH"&&vc&&vc.timeToTod<=0){S.afcs.pitchCoupled="VPTH";S.afcs.pitchArmed="";S.vnv.active=true;}
  if(S.vnv.active&&S.alt<=S.vnv.alt+20){S.vnv.active=false;
   if(S.afcs.pitchCoupled==="VPTH"){S.afcs.pitchCoupled="ALT";S.afcs.altRef=S.demoAlt=S.vnv.alt;}} // capture at VNV target [I]
  checkAlerts(ddis);
 }
}
function swapFreq(kind){ const o=kind.startsWith("COM")?S.com[+kind.slice(3)-1]:S.nav[+kind.slice(3)-1]; [o.a,o.s]=[o.s,o.a]; }
function stepFreq(kind,outer,dir){ const o=kind.startsWith("COM")?S.com[+kind.slice(3)-1]:S.nav[+kind.slice(3)-1]; const com=kind.startsWith("COM");
 if(outer)o.s=clamp(+(o.s+dir).toFixed(3),com?118:108,com?136:117); else o.s=+(o.s+dir*(com?(S.setup.comSpace==="8.33 kHz"?0.00833:0.025):0.05)).toFixed(com&&S.setup.comSpace==="8.33 kHz"?5:3);
 if(com)o.s=clamp(o.s,118,136.975); else o.s=clamp(+o.s.toFixed(2),108,117.95); }
// --- Phase 2 FMS operations (pure state, harness-testable) ---
function nearest(kind){ const o={lat:S.lat,lon:S.lon}; return WPTS.filter(w=>!kind||w.kind===kind).map(w=>({...w,dist:distNm(o,w),brg:Math.round(brgTo(o,w))})).sort((a,b)=>a.dist-b.dist); }
function fplAdd(id,at){ if(!wpt(id))return false; // duplicate waypoints allowed [guide]
 if(at==null)S.fpl.push(id); else S.fpl.splice(at,0,id); return true; }
// Airways from FAA CIFP ER records (data-faa.js FAA_AIRWAYS, fix-id
// sequences). Expand route between two fixes for FPL entry.
function airwayFixes(route,from,to){
 if(typeof FAA_AIRWAYS==="undefined")return null;
 for(const aw of FAA_AIRWAYS){ if(aw.id!==route)continue;
  const i=aw.f.indexOf(from),j=aw.f.indexOf(to);
  if(i<0||j<0)continue;
  const seg=aw.f.slice(Math.min(i,j),Math.max(i,j)+1);
  return i<j?seg:seg.reverse(); }
 return null; }
function fplAddAirway(route,from,to,at){
 const seg=airwayFixes(route,from,to);
 if(!seg||seg.some(id=>!wpt(id)))return false;
 const ids=seg.slice(1); // entry fix already in plan
 if(at==null)S.fpl.push(...ids); else S.fpl.splice(at,0,...ids);
 return true; }
// Holding patterns [guide]: user-defined at FPL waypoint / present
// position / direct-to, plus published procedure holds (CIFP HM/HF).
// Options: entry course, INBOUND/OUTBOUND, TIME/DIST leg, RIGHT/LEFT
// turn, EFC time. S.hold = loaded hold; sequencing suspends in hold.
function holdInbound(h){return h.dir==="OUTBOUND"?wrap360(h.course+180):h.course;}
function loadHold(fix,opts){
 const w=wpt(fix); if(!w)return false;
 S.hold={fix,course:opts.course??Math.round(dtkLeg()),dir:opts.dir||"INBOUND",
  mode:opts.mode||"TIME",len:opts.len??1,turn:opts.turn||"RIGHT",
  efc:opts.efc||"",published:!!opts.published,active:false};
 return true; }
function holdAtPresentPosition(opts){
 const id="HOLD"; let w=wpt(id);
 if(!w){w={id,name:"Hold present position",lat:S.lat,lon:S.lon,kind:"USER",freq:null};WPTS.push(w);}
 w.lat=S.lat;w.lon=S.lon;
 if(!S.fpl.includes(id))S.fpl.splice(S.fplActive+1,0,id);
 const ok=loadHold(id,opts);
 if(ok){ // ACTIVATE: offroute DTO hold, sequencing suspends [guide]
  S.hold.active=true;S.seqSuspended=true;S.directTo=id;
  S.dtoFrom={lat:S.lat,lon:S.lon};gpsCrs();}
 return ok; }
function exitHold(){ if(!S.hold)return false; S.hold.active=false;
 S.seqSuspended=false; return true; } // SUSP: resume sequencing [guide]
function removeHold(){ const had=!!S.hold; S.hold=null;S.seqSuspended=false;return had; }
function publishedHold(apt,cifp){ const e=PROCDB[apt]; if(!e)return null;
 const p=e.APR.find(x=>x.cifp===cifp); return p&&p.hold?p.hold:null; }
function fplDelete(i){ if(S.fpl.length<=1||i<0||i>=S.fpl.length)return false; S.fpl.splice(i,1); if(S.fplActive>=S.fpl.length-1)S.fplActive=Math.max(0,S.fpl.length-2); S.fplCursor=clamp(S.fplCursor,0,S.fpl.length-1); return true; }
function activateLeg(i){ if(i<0||i>=S.fpl.length-1)return false;
 S.fplActive=i; S.directTo=null; S.dtoFrom=null; S.dtoIndex=null; S.seqSuspended=false;
 const L=aprLoaded();
 if(L&&i>=L.start-1){ S.proc.active=true; S.proc.vtf=false;
  if(i>=L.mapIdx){S.proc.missedActive=true;S.proc.susp=false;} // ACT LEG into missed pre-MAP [guide]
  else if(i<L.mapIdx-1){S.proc.missedActive=false;S.proc.susp=false;} }
 gpsCrs(); return true; }
function dtoActivate(id,idx){ if(!wpt(id))return false; S.directTo=id; S.dtoFrom={lat:S.lat,lon:S.lon};
 S.dtoIndex=(idx!=null&&S.fpl[idx]===id)?idx:null;
 S.seqSuspended=false; S.proc.vtf=false; setCdi("GPS"); S.obs=false;
 const L=aprLoaded(); if(L&&S.dtoIndex!=null&&S.dtoIndex>=L.start)S.proc.active=true;
 gpsCrs(); return true; } // no AFCS auto-arm [guide]
function procList(apt,kind){ const d=PROCDB[apt]; return d?(d[kind||"APR"]||[]):[]; }
function procSel(){ return procList(S.procAirport,S.proc.kind)[S.proc.idx]||null; }
function procLegs(p,trans,kind){ if(!p)return[]; let legs=[...p.legs];
 if(trans==="VECTORS")return legs.slice(-2); // FAF + MAP only; guidance = final course
 const tl=p.transLegs&&p.transLegs[trans];
 if(tl&&tl.length){ // real CIFP transition sequence
   legs=kind==="DEP"?[...legs,...tl.filter(id=>!legs.includes(id))]
                    :[...tl,...legs.filter(id=>!tl.includes(id))];
 } else if(trans&&wpt(trans)&&!legs.includes(trans))legs=[trans,...legs];
 return legs; }
function procService(p){ // GPS service level; club non-WAAS would be LNAV only [flagged]
 return /RNAV|RNP/.test(p.name)?"LNAV+V":null; }
// Approach = separate region BELOW destination in the FPL [guide]: enroute
// portion stays, header + transition/approach legs + missed legs appended.
// Loading a new approach replaces the old region. LOAD does not navigate it;
// ACTIVATE goes direct to the first approach fix (IAF/transition).
function procRemoveApproach(){ const L=aprLoaded(); if(!L)return false;
 S.fpl.splice(L.start); S.proc.loaded.APR=null; S.proc.active=false;
 S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=false; S.proc.notGps=false;
 if(S.directTo&&S.dtoIndex!=null&&S.dtoIndex>=L.start){S.directTo=null;S.dtoFrom=null;S.dtoIndex=null;}
 S.fplActive=clamp(S.fplActive,0,Math.max(S.fpl.length-2,0));
 S.fplCursor=clamp(S.fplCursor,0,Math.max(S.fpl.length-1,0)); return true; }
function procApply(kind,apt,p,trans,activate){
 if(!p)return false;
 if(kind!=="APR"){ const legs=procLegs(p,trans,kind); // ARR/DEP: append (existing behaviour)
  const start=S.fpl.length&&S.fpl[S.fpl.length-1]===legs[0]?S.fpl.length-1:S.fpl.length;
  legs.forEach((id,i)=>{ if(!(i===0&&start<S.fpl.length))S.fpl.push(id); });
  S.proc.loaded[kind]={apt,name:p.name,trans:trans||null,legs,missed:p.missed||null,rwy:p.rwy||null,start};
  if(activate){ S.fplActive=Math.min(start,S.fpl.length-2); S.directTo=null;S.dtoFrom=null;S.dtoIndex=null;
   S.seqSuspended=false; gpsCrs(); }
  return true; }
 procRemoveApproach(); // replace previous approach region
 if(S.fpl[S.fpl.length-1]!==apt)S.fpl.push(apt); // approach hangs below destination
 const legs=procLegs(p,trans,kind);
 const missed=(p.missed||[]).filter(id=>wpt(id));
 const start=S.fpl.length;
 S.fpl.push(...legs,...missed);
 S.proc.loaded.APR={apt,name:p.name,trans:trans||null,legs,missed,rwy:p.rwy||null,
  freq:p.freq||null,start,mapIdx:start+legs.length-1,missedStart:start+legs.length,
  faf:legs[legs.length-2],service:procService(p),hold:p.hold||null};
 S.proc.active=false; S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=false;
 S.proc.notGps=!procService(p); // LOC/ILS/VOR final: NOT APPROVED FOR GPS [guide]
 if(p.freq&&isLocFreq(+p.freq))S.nav[0].s=+p.freq; // ILS/LOC freq to NAV1 standby
 if(S.proc.mins!=null)S.refs.mins=S.proc.mins;
 if(activate)return trans==="VECTORS"?procVectorToFinal():procActivateApproach();
 return true; }
function procLoad(apt,idx){ const p=procList(apt,"APR")[idx]; if(!p)return false;
 // load into plan below destination (destination = apt), not active [guide LOAD?]
 if(S.fpl[S.fpl.length-1]!==apt&&!aprLoaded())S.fpl.push(apt);
 return procApply("APR",apt,p,p.trans&&p.trans[0],false); }
const PROC_OPTIONS=["ACTIVATE VECTOR-TO-FINAL","ACTIVATE APPROACH","ACTIVATE MISSED APPROACH","SELECT APPROACH","SELECT ARRIVAL","SELECT DEPARTURE"]; // oracle order
function procOptionDisabled(i){ const L=aprLoaded();
 if(i===0)return !L;
 if(i===1)return !L;
 if(i===2)return !L||!L.missed.length;
 return false; }
function procOpen(){ S.proc.view="window"; S.proc.confirmMissed=false;
 // guide: with approach loaded, ACTIVATE APPROACH highlighted
 S.proc.option=aprLoaded()&&!S.proc.active?1:3; } // oracle default SELECT APPROACH
function procChooseOption(){ const o=PROC_OPTIONS[S.proc.option];
 if(procOptionDisabled(S.proc.option))return false;
 if(o.startsWith("SELECT")){ S.proc.kind=o.includes("APPROACH")?"APR":o.includes("ARRIVAL")?"ARR":"DEP";
  // default airport: destination for APR/ARR (enroute dest, above approach
  // region), departure (FPL origin) for DEP
  const L=aprLoaded();
  const apt=S.proc.kind==="DEP"?S.fpl[0]:(L?L.apt:S.fpl[S.fpl.length-1]);
  if(apt&&PROCDB[apt])S.procAirport=apt;
  S.proc.view="load"; S.proc.stage=0; S.proc.idx=0; S.proc.trans=0; return "load"; }
 if(o==="ACTIVATE APPROACH")return procActivateApproach()?"active":false;
 if(o==="ACTIVATE VECTOR-TO-FINAL")return procVectorToFinal()?"vtf":false;
 if(o==="ACTIVATE MISSED APPROACH"){ // confirmation window [guide]
  if(!S.proc.confirmMissed){S.proc.confirmMissed=true;return "confirm";}
  S.proc.confirmMissed=false; return procMissed()?"missed":false; }
 return false; }
function procActivateApproach(){ const L=aprLoaded(); if(!L)return false;
 // Activating overrides enroute portion: direct to first approach fix
 // (transition/IAF), then sequences through approach [guide/Guy check: yes]
 S.proc.active=true; S.proc.susp=false; S.proc.missedActive=false; S.proc.vtf=false;
 S.fplActive=Math.max(L.start-1,0);
 return dtoActivate(S.fpl[L.start],L.start); }
function procVectorToFinal(){ const L=aprLoaded(); if(!L||!L.faf)return false;
 // Inbound course to FAF becomes active leg: guidance relative to final
 // course line (extended), NOT direct-to FAF [guide]
 S.proc.active=true; S.proc.vtf=true; S.proc.susp=false; S.proc.missedActive=false;
 S.directTo=null; S.dtoFrom=null; S.dtoIndex=null; S.seqSuspended=false; S.obs=false;
 S.fplActive=L.mapIdx-1;
 if(L.freq&&isLocFreq(+L.freq)&&Math.abs(S.nav[0].a-(+L.freq))<0.005)
  cdiToLoc(); // VTF forces GPS->LOC switch when LOC tuned [guide]
 else setCdi("GPS");
 return true; }
function cdiToLoc(){ setCdi("VOR1"); S.crs=Math.round(finalCourse()); }
function procMissed(){ const L=aprLoaded(); if(!L||!L.missed.length)return false;
 // Sequence to missed approach holding point; legs already in FPL region
 S.proc.active=true; S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=true;
 S.directTo=null; S.dtoFrom=null; S.dtoIndex=null; S.seqSuspended=false;
 S.fplActive=L.mapIdx; // leg MAP -> first missed fix
 gpsCrs();
 if(L.hold)loadHold(L.hold.fix,{course:L.hold.course,dir:"INBOUND",
  mode:L.hold.mode,len:L.hold.len,turn:L.hold.turn,published:true});
 return true; }
function suspPress(){ // OBS softkey reads SUSP: exit hold / resume to missed [guide]
 if(S.hold&&S.hold.active)return exitHold();
 if(!S.proc.susp)return false; return procMissed(); }
// Hold entry sector from arrival heading vs inbound course [AIM]:
// direct / teardrop / parallel, mirrored for left turns.
function holdEntry(h,hdg){ const inb=holdInbound(h);
 let rel=((hdg-inb)%360+360)%360; if(h.turn==="LEFT")rel=(360-rel)%360;
 // AIM 5-3-8 (right): direct 180 (70L..110R), teardrop 70, parallel 110
 if(rel<=110||rel>=290)return "DIRECT";
 if(rel<=180)return "TEARDROP";
 return "PARALLEL"; }
// FPL display rows: enroute, approach header, approach legs, missed header,
// missed legs [guide header line]. idx = S.fpl index or null for headers.
function fplRows(){ const L=aprLoaded(),rows=[];
 S.fpl.forEach((id,i)=>{
  if(L&&i===L.start)rows.push({type:"header",idx:null,
   label:L.name+(L.trans?" ("+L.trans+")":"")});
  if(L&&i===L.missedStart&&L.missed.length)rows.push({type:"missed",idx:null,label:"MISSED APPROACH"});
  rows.push({type:"wpt",idx:i,id,
   region:L?(i>=L.missedStart?"missed":i>=L.start?"approach":"enroute"):"enroute"}); });
 return rows; }
// Loading-page stage machine: 0 airport,1 procedure,2 transition/runway,
// 3 minimums (APR) / runway, 4 LOAD?/ACTIVATE choice (procCursor 0/1)
function procStageCount(){ return 5; }
function procTurn(d){ const P=S.proc;
 if(P.view==="window"){ P.option=clamp(P.option+d,0,PROC_OPTIONS.length-1); return; }
 if(P.stage===0){ procCycleAirport(d); P.idx=0; P.trans=0; }
 else if(P.stage===1){ const n=procList(S.procAirport,P.kind).length;
  P.idx=clamp(P.idx+d,0,Math.max(n-1,0)); P.trans=0; }
 else if(P.stage===2){ const p=procSel(),n=p?(p.trans||[]).length:0;
  P.trans=clamp(P.trans+d,0,Math.max(n-1,0)); }
 else if(P.stage===3&&P.kind==="APR"){ P.mins=clamp((P.mins==null?500:P.mins)+d*50,0,5000); }
 else if(P.stage===4){ S.procCursor=clamp(S.procCursor+d,0,P.kind==="APR"?1:0); } }
function procEnt(){ const P=S.proc;
 if(P.view==="window")return procChooseOption();
 if(P.stage<4){ P.stage++; if(P.stage===4)S.procCursor=0; return "stage"; }
 const p=procSel(); if(!p)return false;
 const trans=p.trans?p.trans[P.trans]:null;
 const ok=procApply(P.kind,S.procAirport,p,trans,P.kind==="APR"&&S.procCursor===1);
 P.view="window"; return ok?"loaded":false; }
function setupCycle(i,dir){ const f=SETUP_FIELDS[i]; if(!f)return false; const cur=f.opts.indexOf(S.setup[f.key]); S.setup[f.key]=f.opts[(cur+dir+f.opts.length)%f.opts.length]; // effects: units / CDI / data-bar take effect immediately where feasible
 if(f.key==="fdFmt")S.pfd.fdFormat=S.setup.fdFmt==="CROSS POINTER"?"XPOINTR":"SNGL"; return true; }
function dtoMatches(q){ q=(q||"").toUpperCase(); if(!q)return WPTS.slice(0,8); return WPTS.filter(w=>w.id.startsWith(q)||w.name.toUpperCase().includes(q)).slice(0,8); }
function legStats(i){ const a=wpt(S.fpl[i]),b=wpt(S.fpl[i+1]); if(!a||!b)return null; const dis=distNm(a,b),dtk=Math.round(brgTo(a,b)); let cum=0; for(let k=0;k<=i;k++){const x=wpt(S.fpl[k]),y=wpt(S.fpl[k+1]); if(x&&y)cum+=distNm(x,y);} return{dtk,dis,cum,ete:S.gs>5?dis/S.gs:0}; }
function declutterVisible(w){ const L=S.declutterLevel; // guide Table 5-3: airports shown No/1/2, NAVAIDs No/1
 if(w.kind==="APT")return L<=2; return L<=1; }
const AIRFRAMES={"182T":{label:"182T (club, KAP140 note Phase3)",rotary:[["MAN IN HG",10,35,[15,23]]],rpm:[0,2700,[2000,2400],[2400,2700]],fuelMax:40,fuelGreen:[8,35]},"172S":{label:"172S (club GFC700) diff: no MAN gauge, RPM 0-3000 green2100-2700, fuel 0-30 green5-24",rotary:[],rpm:[0,3000,[2100,2700],[2700,3000]],fuelMax:30,fuelGreen:[5,24]}};
// --- Phase 3 MFD editing depth ---
function fplMove(i,dir){ const j=i+dir; if(i<0||j<0||i>=S.fpl.length||j>=S.fpl.length)return false;
 [S.fpl[i],S.fpl[j]]=[S.fpl[j],S.fpl[i]]; S.fplCursor=j;
 if(S.fplActive===i)S.fplActive=j; else if(S.fplActive===j)S.fplActive=i; return true; }
function dtoCancel(){ if(!S.directTo)return false; S.directTo=null; S.dtoFrom=null; return true; }
function procCycleAirport(dir){ const a=Object.keys(PROCDB); const i=a.indexOf(S.procAirport);
 S.procAirport=a[(i+dir+a.length)%a.length]; S.procCursor=0; return S.procAirport; }
function wptSearch(q){ q=(q||"").toUpperCase(); if(!q)return WPTS.slice();
 return WPTS.filter(w=>w.id.startsWith(q)||w.name.toUpperCase().includes(q)); }
function nrstSelect(i){ const kind=S.nrstTab==="FREQ"?"APT":S.nrstTab;
 const rows=nearest(kind); const t=rows[i]; if(!t)return false; return dtoActivate(t.id); }
function fplInsertTyped(){ const id=(S.fplEdit||"").toUpperCase();
 if(!id||!wpt(id))return false; const ok=fplAdd(id,S.fplCursor+1);
 if(ok){S.fplEdit="";S.fplCursor++;} return ok; }

const REF_DEFAULTS={"182T":{vr:55,vx:62,vy:74,vglide:68,mins:500},"172S":{vr:55,vx:62,vy:74,vglide:65,mins:500}}; // synthetic approx, flagged [U] exact club values
function setAircraft(ac){ if(!AIRFRAMES[ac])return false; S.aircraft=ac;
 const fm=AIRFRAMES[ac].fuelMax;
 S.engine.fuelL=Math.min(S.engine.fuelL,fm); S.engine.fuelR=Math.min(S.engine.fuelR,fm);
 Object.assign(S.refs,REF_DEFAULTS[ac]); return true; }

// --- MFD depth 2: VNV, units, setup effects, profiles, alerts ---
const MAGVAR=-13; // synthetic NY-area variation (west), training only
function dispAngle(a){return Math.round(wrap360(a+(S.setup.navAngle==="TRUE"?MAGVAR:0)))||360;}
const U={
 dis:nm=>S.setup.disSpd==="KM/KPH"?(nm*1.852).toFixed(1)+"KM":nm.toFixed(1)+"NM",
 spd:kt=>S.setup.disSpd==="KM/KPH"?Math.round(kt*1.852)+"KPH":Math.round(kt)+"KT",
 alt:ft=>S.setup.altVs==="M/M MIN"?Math.round(ft*0.3048)+"M":Math.round(ft)+"FT",
 vs:fpm=>S.setup.altVs==="M/M MIN"?Math.round(fpm*0.3048)+"M/MIN":Math.round(fpm)+"FPM",
 temp:c=>S.setup.temp==="°F"?Math.round(c*9/5+32)+"°F":Math.round(c)+"°C",
 fuel:g=>S.setup.fuelU==="L"?(g*3.785).toFixed(0)+"L":g.toFixed(0)+"GAL",
 press:inhg=>S.setup.pressure==="HPA"?Math.round(inhg*33.8639)+"HPA":inhg.toFixed(2)+"IN",
};
function vnvWpt(){return wpt(S.vnv.wpt)||activeDest();}
function vnvCalc(){const w=vnvWpt();if(!w)return null;
 const dis=distNm({lat:S.lat,lon:S.lon},w),altDiff=S.alt-S.vnv.alt;
 const todDist=altDiff>0?altDiff/(Math.tan(S.vnv.fpa*Math.PI/180)*6076):0;
 const distToTod=dis-S.vnv.offset-todDist;
 const vsReq=-Math.round(S.gs*101.27*Math.tan(S.vnv.fpa*Math.PI/180));
 const profileAlt=S.vnv.alt+Math.max(0,dis-S.vnv.offset)*Math.tan(S.vnv.fpa*Math.PI/180)*6076;
 return{wpt:w.id,dis,altDiff,todDist,distToTod,
  timeToTod:S.gs>5?distToTod/S.gs:0,vsReq,vsTgt:vsReq,
  vdev:Math.round(S.alt-profileAlt),fpa:S.vnv.fpa};}
function vnvCycleField(d){S.vnv.field=(S.vnv.field+d+4)%4;return S.vnv.field;}
function vnvAdjust(d){const v=S.vnv;
 if(v.field===0){const ids=S.fpl.length?S.fpl:WPTS.map(w=>w.id);
  let i=ids.indexOf(v.wpt);i=(i+d+ids.length)%ids.length;v.wpt=ids[i];}
 else if(v.field===1)v.alt=clamp(v.alt+d*100,0,20000);
 else if(v.field===2)v.offset=clamp(+(v.offset+d*0.5).toFixed(1),0,10);
 else v.fpa=clamp(+(v.fpa+d*0.5).toFixed(1),1,6);
 return v;}
function vnvCancel(){S.vnv.active=false;S.vnv.edit=false;
 if(S.afcs.pitchArmed==="VPTH")S.afcs.pitchArmed="";
 if(S.afcs.pitchCoupled==="VPTH")S.afcs.pitchCoupled="PIT";return true;}
function nearestApt(){let rows=nearest("APT");
 const minL=parseInt(S.setup.minLen)||0;
 rows=rows.filter(w=>{const len=parseInt((w.rwy||"").match(/(\d+)FT/)?.[1]||"0");
  return len>=minL;}); // surface: synthetic dataset all HARD
 return rows;}
// Real airspace (FAA CIFP UC/UR, app/data-map.js): polygon areas with
// floor/ceiling. Alerts: inside or within 2 NM laterally, altitude within
// buffer of an area whose class alert is ON [guide 5.4/Table 5-6 wording
// simplified to existing message format].
function ringContains(ring,lat,lon){ let inside=false;
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
  const xi=ring[i],yi=ring[i+1],xj=ring[j],yj=ring[j+1];
  if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)inside=!inside;}
 return inside; }
function ringDistNm(ring,lat,lon){ // min distance to boundary, NM (local plane)
 const kx=54.6; let best=1e9;
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
  const ax=(ring[j]-lon)*kx,ay=(ring[j+1]-lat)*60,bx=(ring[i]-lon)*kx,by=(ring[i+1]-lat)*60;
  const dx=bx-ax,dy=by-ay,t=dx||dy?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy))):0;
  best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));}
 return best; }
function airspaceNear(lat,lon,alt,buf){
 const out=[];
 if(typeof MAP_DATA==="undefined")return out;
 for(const a of MAP_DATA.airspace)for(const ar of a.areas){
  if(alt<(ar.f??0)-buf||alt>(ar.c??99999)+buf)continue;
  const inside=ringContains(ar.r,lat,lon);
  const d=inside?0:ringDistNm(ar.r,lat,lon);
  if(inside||d<2)out.push({id:a.id,name:a.name,cls:a.cls,floor:ar.f,ceil:ar.c,inside,dist:d});}
 return out.sort((x,y)=>x.dist-y.dist); }
let _alertT=0;
function checkAlerts(ddis){_alertT+=1/40;if(_alertT<1)return;_alertT=0;
 const buf=parseInt(S.setup.altBuf)||200,msgs=[],seen=new Set();
 const key={B:"clsB",C:"clsC",D:"clsD",M:"moa",R:"restr",P:"prohib",W:"warn",A:"alertAs"};
 for(const a of airspaceNear(S.lat,S.lon,S.alt,buf)){
  if(S.setup[key[a.cls]]!=="ON")continue;
  const tag=a.cls+" "+a.id; if(seen.has(tag))continue; seen.add(tag);
  msgs.push("AIRSPACE "+tag+(a.inside?" INSIDE":" "+a.dist.toFixed(1)+"NM"));}
 if(S.setup.arvAlert==="ON"&&ddis<1&&!S.arrivalAnnounced){
  S.arrivalAnnounced=true;msgs.push("ARRIVAL "+(activeDest()?.id||""));}
 if(ddis>2)S.arrivalAnnounced=false;
 const vc=vnvCalc();
 if(S.afcs.pitchArmed==="VPTH"&&vc&&vc.timeToTod>0&&vc.timeToTod<1/60)
  msgs.push("VNV TOD 1 MIN");
 S.alerts=msgs;S.alertMsg=msgs[0]||"";}
function profileSave(name){name=name||S.profile.active;
 S.profile.slots[name]=JSON.parse(JSON.stringify(S.setup));
 S.profile.used=Object.values(S.profile.slots).filter(Boolean).length||1;
 return name;}
function profileLoad(name){name=name||S.profile.active;
 const s=S.profile.slots[name];if(!s)return false;
 Object.assign(S.setup,JSON.parse(JSON.stringify(s)));return true;}
function profileNext(){const names=["DEFAULT","PILOT 1","PILOT 2","PILOT 3"];
 const i=names.indexOf(S.profile.active);
 S.profile.active=names[(i+1)%names.length];profileLoad();return S.profile.active;}
function clockStrings(now){now=now||new Date();
 const off=parseInt(S.setup.timeOff)||0;
 const mon=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
 const utc=new Date(now.getTime());
 const loc=new Date(now.getTime()+off*3600e3);
 const fmt=(d,suffix)=>String(d.getUTCHours()).padStart(2,"0")+":"+
  String(d.getUTCMinutes()).padStart(2,"0")+suffix;
 let time;
 if(S.setup.timeFmt==="UTC")time=fmt(utc,"UTC");
 else if(S.setup.timeFmt==="LOCAL 24H")time=fmt(loc,"");
 else{let h=loc.getUTCHours(),ap=h>=12?"PM":"AM";h=h%12||12;
  time=h+":"+String(loc.getUTCMinutes()).padStart(2,"0")+ap;}
 const date=String(utc.getUTCDate()).padStart(2,"0")+"-"+mon[utc.getUTCMonth()]+"-"+String(utc.getUTCFullYear()).slice(2);
 return{date,time};}

// Checklist hierarchy [extracted panel]: categories -> items, check-off
// persisted to localStorage where available (synthetic item text labelled)
const CHECKLIST=[["PREFLIGHT",["Fuel quantity - CHECK","Oil - CHECK","Flight controls - FREE"]],
["BEFORE START",["Seats/belts - SECURE","Avionics - OFF","Mixture - RICH"]],
["BEFORE TAKEOFF",["Runup - COMPLETE","Flaps - SET","Trim - SET"]],
["CRUISE",["Power - SET","Mixture - LEAN","Fuel - MONITOR"]],
["BEFORE LANDING",["Seat belts - SECURE","Mixture - RICH","Flaps - AS REQUIRED"]],
["EMERGENCY PROCEDURES",["Engine failure - GLIDE 76KT","Best field - SELECT","Mixture - IDLE CUT-OFF"]]];
function chkToggle(cat,item){ const k=cat+":"+item; S.mfd.chkDone[k]=!S.mfd.chkDone[k];
 try{ if(typeof localStorage!=="undefined")localStorage.setItem("g1000chk",JSON.stringify(S.mfd.chkDone)); }catch(e){}
 return S.mfd.chkDone[k]; }
try{ if(typeof localStorage!=="undefined"){const v=localStorage.getItem("g1000chk"); if(v)S.mfd.chkDone=JSON.parse(v);} }catch(e){}
