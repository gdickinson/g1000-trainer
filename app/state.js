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
// Nav data from a host, in place of the bundled region (setNavData), and where to ask for what isn't in it (setNavSource)
const NAVD={points:false,airways:null,mora:null,map:null,obstacles:null,localizers:null,markers:null,airportMaps:null,region:null,cycle:null,source:null};
const hostNav=()=>NAVD.points||!!NAVD.source;
const navAirways=()=>NAVD.airways||(typeof FAA_AIRWAYS==="undefined"?[]:FAA_AIRWAYS),navMora=()=>NAVD.mora||(typeof FAA_MORA==="undefined"?null:FAA_MORA),
 navMap=()=>NAVD.map||(typeof MAP_DATA==="undefined"?null:MAP_DATA),navObstacles=()=>NAVD.obstacles||(typeof OBSTACLES==="undefined"?[]:OBSTACLES);
// Several places can share an identifier. Each has an id of its own: one the plain letters, the others with marks after
// them that are never drawn, so a flight plan or a procedure means one place
const MARK="\u2060",identOf=id=>typeof id==="string"&&id.includes(MARK)?id.slice(0,id.indexOf(MARK)):id;
const navPoint=p=>({name:identOf(p.id),kind:"FIX",freq:null,...p});
// Where each was found last: every step of the simulation asks many times
const _wptAt=new Map();
const wpt=id=>{ if(!id)return undefined; // unset fields ask every substep; a rescan of ~1800 FAA points each was a third of stepSim's cost
 const w=WPTS[_wptAt.get(id)]; if(w&&w.id===id)return w;
 let i=WPTS.findIndex(x=>x.id===id); if(i<0&&NAVD.source){const far=NAVD.source.point(id);if(far)i=WPTS.push(navPoint(far))-1;} _wptAt.set(id,i); return WPTS[i]||airwayFix(id); };
let _airwayFixes=null; // the airways' fixes that are not among the waypoints
function airwayFix(id){
 if(!_airwayFixes){_airwayFixes=new Map();for(const a of navAirways())a.f.forEach((f,i)=>_airwayFixes.set(f,{id:f,name:f+" fix",lat:a.p[2*i+1],lon:a.p[2*i],kind:"FIX",freq:null}));}
 return _airwayFixes.get(id); }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lonNm=()=>60*Math.cos(S.lat*Math.PI/180); // NM in a degree of longitude, where the airplane is
const wrap360=v=>((v%360)+360)%360;
const angDiff=(a,b)=>{let d=wrap360(a-b);if(d>180)d-=360;return d;};
function distNm(a,b){const R=3440,dLa=(b.lat-a.lat)*Math.PI/180,dLo=(b.lon-a.lon)*Math.PI/180;const h=Math.sin(dLa/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
// Bearings and courses are magnetic, like the headings; positions and the map are true.
function brgTo(a,b){const dLo=(b.lon-a.lon)*Math.PI/180,l1=a.lat*Math.PI/180,l2=b.lat*Math.PI/180;return wrap360(Math.atan2(Math.sin(dLo)*Math.cos(l2),Math.cos(l1)*Math.sin(l2)-Math.sin(l1)*Math.cos(l2)*Math.cos(dLo))*180/Math.PI-S.magvar);}
function destPt(a,brg,nm){const d=nm/3440,br=(brg+S.magvar)*Math.PI/180,l1=a.lat*Math.PI/180,o1=a.lon*Math.PI/180;const l2=Math.asin(Math.sin(l1)*Math.cos(d)+Math.cos(l1)*Math.sin(d)*Math.cos(br));const lon=(o1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(l1),Math.cos(d)-Math.sin(l1)*Math.sin(l2)))*180/Math.PI;
 return{lat:l2*180/Math.PI,lon:((lon+540)%360)-180};} // longitude wraps at the antimeridian, like the position readouts
// Magnetic variation in degrees, east positive, at a place and a height in km: the World Magnetic Model 2025 of NOAA and
// the British Geological Survey (public domain, good until 2030). Always for the middle of its five years, so a flight is
// the same whatever the day: 0.4 degrees out at most in the lower 48, 1.2 in Alaska. n,m,g,h and their changes a year, in nanotesla.
let _wmm=null;
const WMM="1,0,-29351.8,0,12,0 1,1,-1410.8,4545.4,9.7,-21.5 2,0,-2556.6,0,-11.6,0 2,1,2951.1,-3133.6,-5.2,-27.7 2,2,1649.3,-815.1,-8,-12.1 3,0,1361,0,-1.3,0 3,1,-2404.1,-56.6,-4.2,4 3,2,1243.8,237.5,0.4,-0.3 3,3,453.6,-549.5,-15.6,-4.1 "+
 "4,0,895,0,-1.6,0 4,1,799.5,278.6,-2.4,-1.1 4,2,55.7,-133.9,-6,4.1 4,3,-281.1,212,5.6,1.6 4,4,12.1,-375.6,-7,-4.4 5,0,-233.2,0,0.6,0 5,1,368.9,45.4,1.4,-0.5 5,2,187.2,220.2,0,2.2 5,3,-138.7,-122.9,0.6,0.4 "+
 "5,4,-142,43,2.2,1.7 5,5,20.9,106.1,0.9,1.9 6,0,64.4,0,-0.2,0 6,1,63.8,-18.4,-0.4,0.3 6,2,76.9,16.8,0.9,-1.6 6,3,-115.7,48.8,1.2,-0.4 6,4,-40.9,-59.8,-0.9,0.9 6,5,14.9,10.9,0.3,0.7 6,6,-60.7,72.7,0.9,0.9 "+
 "7,0,79.5,0,-0,0 7,1,-77,-48.9,-0.1,0.6 7,2,-8.8,-14.4,-0.1,0.5 7,3,59.3,-1,0.5,-0.8 7,4,15.8,23.4,-0.1,0 7,5,2.5,-7.4,-0.8,-1 7,6,-11.1,-25.1,-0.8,0.6 7,7,14.2,-2.3,0.8,-0.2 8,0,23.2,0,-0.1,0 "+
 "8,1,10.8,7.1,0.2,-0.2 8,2,-17.5,-12.6,0,0.5 8,3,2,11.4,0.5,-0.4 8,4,-21.7,-9.7,-0.1,0.4 8,5,16.9,12.7,0.3,-0.5 8,6,15,0.7,0.2,-0.6 8,7,-16.8,-5.2,-0,0.3 8,8,0.9,3.9,0.2,0.2 9,0,4.6,0,-0,0 "+
 "9,1,7.8,-24.8,-0.1,-0.3 9,2,3,12.2,0.1,0.3 9,3,-0.2,8.3,0.3,-0.3 9,4,-2.5,-3.3,-0.3,0.3 9,5,-13.1,-5.2,0,0.2 9,6,2.4,7.2,0.3,-0.1 9,7,8.6,-0.6,-0.1,-0.2 9,8,-8.7,0.8,0.1,0.4 9,9,-12.9,10,-0.1,0.1 "+
 "10,0,-1.3,0,0.1,0 10,1,-6.4,3.3,0,0 10,2,0.2,0,0.1,-0 10,3,2,2.4,0.1,-0.2 10,4,-1,5.3,-0,0.1 10,5,-0.6,-9.1,-0.3,-0.1 10,6,-0.9,0.4,0,0.1 10,7,1.5,-4.2,-0.1,0 10,8,0.9,-3.8,-0.1,-0.1 "+
 "10,9,-2.7,0.9,-0,0.2 10,10,-3.9,-9.1,-0,-0 11,0,2.9,0,0,0 11,1,-1.5,0,-0,-0 11,2,-2.5,2.9,0,0.1 11,3,2.4,-0.6,0,-0 11,4,-0.6,0.2,0,0.1 11,5,-0.1,0.5,-0.1,-0 11,6,-0.6,-0.3,0,-0 "+
 "11,7,-0.1,-1.2,-0,0.1 11,8,1.1,-1.7,-0.1,-0 11,9,-1,-2.9,-0.1,0 11,10,-0.2,-1.8,-0.1,0 11,11,2.6,-2.3,-0.1,0 12,0,-2,0,0,0 12,1,-0.2,-1.3,0,-0 12,2,0.3,0.7,-0,0 12,3,1.2,1,-0,-0.1 "+
 "12,4,-1.3,-1.4,-0,0.1 12,5,0.6,-0,-0,-0 12,6,0.6,0.6,0.1,-0 12,7,0.5,-0.1,-0,-0 12,8,-0.1,0.8,0,0 12,9,-0.4,0.1,0,-0 12,10,-0.2,-1,-0.1,-0 12,11,-1.3,0.1,-0,0 12,12,-0.7,0.2,-0.1,-0.1";
function magVariation(lat,lon,km=0){ const RAD=Math.PI/180,N=12,A=6378.137,B=6356.7523142,RE=6371.2,dt=2.5; _wmm||=WMM.split(" ").map(r=>r.split(",").map(Number));
 // To the sphere the model is on
 const f=clamp(lat,-89.999,89.999)*RAD,l=lon*RAD,sf=Math.sin(f),cf=Math.cos(f),R=A*A/Math.hypot(A*cf,B*sf),p=(R+km)*cf,z=(B*B/(A*A)*R+km)*sf,r=Math.hypot(p,z),s=z/r,c=p/r;
 // Schmidt's associated Legendre functions, and their slopes by latitude
 const P=[[1]],D=[[0]];
 for(let n=1;n<=N;n++){P[n]=[];D[n]=[];for(let m=0;m<=n;m++){
  if(m===n){const k=n===1?1:Math.sqrt(1-1/(2*n));P[n][m]=k*c*P[n-1][m-1];D[n][m]=k*(c*D[n-1][m-1]-s*P[n-1][m-1]);}
  else{const k=Math.sqrt(n*n-m*m),a=(2*n-1)/k,b=n-1>m?Math.sqrt((n-1)**2-m*m)/k:0;P[n][m]=a*s*P[n-1][m]-(b?b*P[n-2][m]:0);D[n][m]=a*(s*D[n-1][m]+c*P[n-1][m])-(b?b*D[n-2][m]:0);}}}
 let x=0,y=0,up=0; // north, east and up on the sphere
 for(const[n,m,g0,h0,gd,hd]of _wmm){const g=g0+dt*gd,h=h0+dt*hd,q=(RE/r)**(n+2),cos=Math.cos(m*l),sin=Math.sin(m*l),v=g*cos+h*sin;x-=q*v*D[n][m];y+=q*m*(g*sin-h*cos)*P[n][m]/c;up+=(n+1)*q*v*P[n][m];}
 const turn=Math.asin(s)-f; return Math.atan2(y,x*Math.cos(turn)+up*Math.sin(turn))/RAD; } // and back to the ellipsoid
const _mv={set:null,lat:NaN,lon:NaN,v:0};
function magvarHere({lat,lon}){ const m=_mv; if(m.set!=null)return m.set;
 if(!(Math.abs(lat-m.lat)<.008&&Math.abs(lon-m.lon)<.01)&&Number.isFinite(lat+lon)){m.v=magVariation(lat,lon);m.lat=lat;m.lon=lon;} return m.v; }
const RANGE_STEPS=[0.082,0.082,0.132,0.165,0.247,0.329,0.494,0.823,1,1.5,2,3,5,8,10,15,20,30,50,80,100,150,200,300,500,800,1000,1500,2000]; // 29-step [E] navmap §2
const RANGE_LABELS=["Off","125ft","200ft","250ft","375ft","500ft","750ft","1250ft",".25nm",".375nm",".5nm",".75nm","1.25nm","2nm","2.5nm","3.75nm","5nm","7.5nm","12.5nm","20nm","25nm","37.5nm","50nm","75nm","125nm","200nm","250nm","375nm","500nm"];
const DATABAR_OPTS=["BRG","DIS","DTK","END","ESA","ETA","ETE","FOB","FOD","GS","MSA","TAS","TKE","TRK","VSR","XTK"]; // [guide p. 139]
// In the order the cursor goes, down the columns [guide Fig 1-29]
const ONOFF=["ON","OFF"],SETUP_FIELDS=[...[
 ["timeFmt",["UTC","LOCAL 12H","LOCAL 24H"]],["timeOff",["-05:00","-04:00","+00:00"]],
 ["navAngle",["MAGNETIC","TRUE"]],["disSpd",["NM/KT","KM/KPH"]],["altVs",["FT/FPM","M/M MIN"]],["temp",["°C","°F"]],["fuelU",["GAL","L"]],["weight",["LB","KG"]],["posFmt",["DM","DMS","MGRS"]],
 ["baroTrans",ONOFF],["baroAlt",["18000FT"]],["altBuf",["200FT","500FT","1000FT"]],
 ["clsB",ONOFF],["clsC",ONOFF],["clsD",ONOFF],["restr",ONOFF],["moa",ONOFF],["other",ONOFF],["arvAlert",ONOFF],["arvDist",["1.0NM","2.0NM","5.0NM","10.0NM"]],["voice",["FEMALE","MALE"]],
 ["pageNav",ONOFF],["pageNavTimeout",["2","3","4","5","6","7","8","9","10"]],["db1",DATABAR_OPTS],["db2",DATABAR_OPTS],["db3",DATABAR_OPTS],["db4",DATABAR_OPTS],
 ["cdiSel",["AUTO","2.00NM","1.00NM","0.30NM"]],["comSpace",["25.0 kHz","8.33 kHz"]],["rwySurf",["ANY","HARD ONLY","HARD/SOFT","WATER"]],["minLen",["0FT","2000FT","3000FT","4000FT"]]]].map(([key,opts])=>({key,opts}));
const SETUP_DEFAULTS={timeFmt:"UTC",timeOff:"-05:00",navAngle:"MAGNETIC",disSpd:"NM/KT",altVs:"FT/FPM",temp:"°C",fuelU:"GAL",weight:"LB",posFmt:"DM",altBuf:"200FT",clsB:"OFF",clsC:"OFF",clsD:"OFF",moa:"OFF",restr:"OFF",other:"OFF",arvAlert:"ON",arvDist:"1.0NM",voice:"FEMALE",db1:"GS",db2:"DTK",db3:"TRK",db4:"ETE",cdiSel:"AUTO",comSpace:"25.0 kHz",rwySurf:"HARD/SOFT",minLen:"0FT",pageNav:"OFF",pageNavTimeout:"5",baroTrans:"OFF",baroAlt:"18000FT"};
const S={ // flaps = selector detent (deg), flapPos = where the surfaces are (deg, travelling)
 lat:40.895,lon:-74.30,hdg:360,trk:360,alt:2500,altTrue:2500,ias:105,tas:108,gs:108,vs:0,pitch:2,roll:0,slip:0, // S.alt = INDICATED alt (baro-driven, drawn by PFD/MFD); altTrue = pressure/geometric alt integrated by the flight model
 // Variation, east positive: the model's where the airplane is [guide p. 59: "the computed magnetic variation"], worked out
 // again every half a mile. A number that is set stays; null hands it back.
 // On the prototype: a getter of its own would make every use of the state slow
 __proto__:{get magvar(){ return magvarHere(this); },set magvar(x){ _mv.set=Number.isFinite(x)?x:null; }},
 hdgBug:360,altBug:3000,crs:360,crsKept:360,baro:29.92,vsBug:0,iasBug:100,windDir:270,windSpd:8,oat:12,
 throttle:0.62,prop:1,mixture:1,mixEff:1,egtMix:1,cowlFlaps:0,flaps:0,flapPos:0,ail:0,ele:0,rud:0,brake:0,
 onGround:false,groundElev:null, // ground/taxi model: set by a ground slew or a touchdown, cleared at liftoff; groundElev = surface altitude on the altTrue datum, so the baro knob still moves the tape
 paused:false,time:0,aircraft:"182T",
 com:[{a:118.1,s:124.85},{a:121.9,s:118.0}],nav:[{a:115.7,s:110.3},{a:112.9,s:108.4}],
 tune:"COM1",xpdr:{mode:"ALT",code:1200,ident:0,entry:null,reply:0},marker:null,
 cdiSource:"GPS",obs:false,phase:"TERM",brgSrc:["NAV1","GPS"],xpdrSel:1,
 fpl:["KCDW","DOWDY","KTEB"],fplActive:0,fplCur:{PFD:{fplCursor:1,fplHead:null,fplAlt:false},MFD:{fplCursor:1,fplHead:null,fplAlt:false}},directTo:null,dtoInput:"",dtoSearch:"",procAirport:"KCDW",procCursor:0,proc:{view:"window",kind:"APR",option:3,stage:0,idx:0,trans:0,mf:0,loaded:{APR:null,ARR:null,DEP:null},active:false,susp:false,vtf:false,missedActive:false},wptCursor:0,wptKind:"APT",setupCursor:0,
 wpe:null,awy:null,recent:[],fmsUnit:"MFD",dtoWin:null,fmsAsk:null,airways:[],hold:null,holds:[],obsLeg:null,fmsChapter:0, // FMS outer=chapter inner=cursor
 nrstTab:"APT", // APT VOR NDB FIX FREQ
 declutterLevel:1, // default DCLTR-1: wide-range map readable (Guy video). declutter: 0=No,1,2,3 [guide Table 5-3], DCLTR softkey cycles
 afcs:{fd:true,ap:false,yd:false,rollCoupled:"ROL",rollRef:0,rollWas:"",pitWas:"",hdgWay:null,hdgSeen:360,rollLost:"",rollLostAt:0,pitchLost:"",pitchLostAt:0,rollAuto:"",rollAutoAt:0,pitchAuto:"",pitchAutoAt:0,rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmedV:"",pitchArmed2:"",vsRef:0,altRef:3000,apDiscUntil:0,apAuto:false,cws:false}, // GFC700 kept per Guy; no WINGS mode exists
 pfdSoft:0,mfdSoft:0,pfd:{windMode:1,inset:true,fdFormat:"SNGL",hsiFormat:"360",altUnit:"IN",insetRangeIdx:14,insetLayers:{TRAFFIC:false,TOPO:true,TERRAIN:false,STRMSCP:false,NEXRAD:false,"XM LTNG":false},nrstWindow:false,fplWindow:false,procWindow:false,fplCursorOn:true,insetPan:false,insetPanX:0,insetPanY:0,svt:{terr:false,path:false,hrzn:true,signs:true}},
 mfd:{page:"NAVMAP",prevPage:"NAVMAP",range:20,rangeIdx:16,orient:"TRK-UP",panX:0,panY:0,ptr:[0,0],fplPtr:false,cursorOn:false,menu:null,info:null,chart:false,
  layers:{TRAFFIC:false,TOPO:true,TERRAIN:false,AIRWAYS:false,STRMSCP:false,NEXRAD:false,"XM LTNG":false,RADAR:false},
  autoZoom:false,eis:null,mapSetup:false,fplView:"NARROW",fplCols:"LEG-LEG",atkOfst:0,atkEdit:false,
  catalog:[{legs:["KCDW","DOWDY","KTEB"]},{legs:["KCDW","GREKI","KHPN"]}],catCursor:0,
  legAlt:{},chkCat:0,chkItem:0,chkDone:{},trip:{odo:0,tripOdo:0,tripTime:0,maxGs:0},util:{timer:0,flightCrit:"PWR-ON",depCrit:"PWR-ON",depTime:null},xm:{ch:1,vol:40,cat:"All Categories"},
  trafficMode:"OPERATE",strmMode:"CELL",wxMode:"METAR"},
 setup:{...SETUP_DEFAULTS},
 vnv:{wpt:null,alt:null,offset:0,fpa:2.5,now:null,at:null,down:null,seen:[],edit:false,field:0,active:true,set:false,plan:false,on:null,done:null,held:null,ack:false,coupled:false,immediate:false,nonPathAt:0,nonPathDev:0,prevVdev:null}, // coupled = a descent has been flown on the path: the next ones are not asked about; active = VNV guidance enabled (ENBL VNV); on until canceled [guide p. 231]; set = waypoint chosen by hand, plan = at the altitude it has in the plan; on = being descended to; done = the last one leveled off at
 altAlert:{bug:null,phase:"",at:-9},alerts:[],timer:{running:false,elapsed:0,mode:"UP",preset:0},refs:{...AIRCRAFT["182T"].speeds,mins:0,field:"start",on:{vglide:true,vr:true,vx:true,vy:true},minsMode:"OFF",minsTemp:null},backlight:Object.fromEntries(["PFD DSPL","PFD KEY","MFD DSPL","MFD KEY"].map(k=>[k,{mode:"AUTO",pct:100}])),pfdPanel:null,pfdMenu:null,alertMsg:"",
 trimIas:105,seqSuspended:false,dtoFrom:null,dtoTurn:null,dtoIndex:null,dtoCourse:null, // trimIas: hand-flown trim speed, AP off
 vol:{nav:[5,5],com:[5,5]},navId:[false,false],comSq:[false,false], // audio state only, no numeric display on GDU [scale U]
 // GMA 1347 audio panel [guide sec.4, Fig 4-2]: mic = transmitter
 // selected (0 = PA, 1/2 = COM1/COM2); comRx/navRx = receiver audio
 // heard; the rest are the panel keys of the same names.
 audio:{mic:1,comRx:[true,false],navRx:[false,false],pa:false,spkr:false,
  mkr:false,mkrMuted:false,hiSens:false,dme:false,adf:false,manSq:false,
  playBlock:0,pilotIso:false,copltIso:false,knobMode:"VOL",
  icsVol:{pilot:5,pass:5},icsSq:{pilot:5,pass:5}},
 displayBackup:false, // red DISPLAY BACKUP button: manual reversionary
 fail:{},gps:{lost:false,dr:false,at:0,okAt:-9,lat:0,lon:0,rot:347},cas:{id:"",on:{}},keys:{},engine:{rpm:1750,man:20.4,ff:8.7,oilP:75,oilT:180,cht:360,egt:1350,fuelL:30,fuelR:30,volts:28.2,amps:14,vac:5.0,engHrs:1245.6,cyl:0,assist:false,leanPeak:null,peaks:[],peakOrder:[],leanMax:[],leanMaxMix:[],fuelUsed:0,galRem:60,co:32,fuelPres:25,essVolts:28.0,sbyAmps:0.0}, // synthetic values
};
// Each display has its own cursor in the flight plan: S.fplCursor, fplHead and fplAlt are those of the one in use, S.fmsUnit
for(const k of ["fplCursor","fplHead","fplAlt"])Object.defineProperty(S,k,{get:()=>S.fplCur[S.fmsUnit][k],set:v=>{S.fplCur[S.fmsUnit][k]=v;}});
function onUnit(unit,f){ const was=S.fmsUnit; S.fmsUnit=unit; try{return f();}finally{S.fmsUnit=was;} }
const fplCursors=f=>{for(const u in S.fplCur)f(S.fplCur[u]);}; // the plan changed: both

// --- Failure modes [Pilot's Guide 190-00498-08 App A; DA40 AFMS wording].
// S.fail is a boolean map; setFail() is the only entry point so side
// effects (AP disconnect, alerts) stay in one place. What has failed is
// crossed out where it is shown; the Alerts Window has the guide's message
// for it, if the guide has one. Neither is an annunciation: see casRows().
const SERVICE=u=>[u+" SERVICE - "+u+" needs service. Return unit for repair."],INOP=(u,k=u)=>[k+" FAIL - "+k+" is inoperative."];
const FAIL_DEFS={ahrs:SERVICE("AHRS1"),magnetometer:[],adc:[],oat:[],
 gia1:["GIA1 SERVICE - GIA1 needs service. Return the unit for repair."],gia2:["GIA2 SERVICE - GIA2 needs service. Return the unit for repair."],
 com1:SERVICE("COM1"),com2:SERVICE("COM2"),nav1:SERVICE("NAV1"),nav2:SERVICE("NAV2"),
 gs1:INOP("G/S1"),gs2:INOP("G/S2"),gps1:INOP("GPS1"),gps2:INOP("GPS2"),sbas:[],xpdr:INOP("XPDR1"),
 gea:[],oilP:[],oilT:[],cht:[],egt:[],ff:[],rpm:[],man:[],fuelL:[],fuelR:[],vac:[],volts:[],amps:[],
 afcsPitch:[],afcsRoll:[],pfdDisplay:[],mfdDisplay:[]}; // GPS1 FAIL: DA40 guide p. 553
for(let i=1;i<=6;i++)FAIL_DEFS["cht"+i]=FAIL_DEFS["egt"+i]=[]; // per-cylinder probes [guide sec.3]
const FAIL_NAMES=Object.keys(FAIL_DEFS);
function failOn(n){return !!(S.fail&&S.fail[n]);}
// What an AHRS that still works says about what it no longer gets, and the loss of GPS
const FAIL_MSG={hdg:"HDG FAULT - AHRS1 magnetometer fault has occurred.",tas:"AHRS1 TAS - AHRS1 not receiving airspeed.",
 backup:"AHRS1 GPS - AHRS1 using backup GPS source.",noGps:"AHRS1 GPS - AHRS1 not receiving any GPS information.",
 lost:"GPS NAV LOST - Loss of GPS navigation. GPS fail.",abort:"ABORT APR - Loss of GPS navigation. Abort approach.",loi:"LOI - GPS integrity lost. Crosscheck with other NAVS."};
const FAIL_MSGS=new Set([...Object.values(FAIL_DEFS).flat(),...Object.values(FAIL_MSG)]);
function failAlerts(){ const out=FAIL_NAMES.filter(failOn).flatMap(n=>FAIL_DEFS[n]),lost=gpsLost();
 if(lost)out.push(S.cdiSource==="GPS"&&onApproach()?FAIL_MSG.abort:FAIL_MSG.lost); if(noPos())out.push(FAIL_MSG.loi);
 if(!failOn("ahrs")){ if(failOn("magnetometer"))out.push(FAIL_MSG.hdg); if(failOn("adc"))out.push(FAIL_MSG.tas);
  if(!gpsOk(1))out.push(lost?FAIL_MSG.noGps:FAIL_MSG.backup); }
 return out; }
// --- Loss of GPS [guide p. 78, 284]. Each GIA has its own receiver, and one is
// enough. Without either the G1000 reckons on from the last position when enroute,
// for 20 minutes as far as the CDI and the autopilot go; anywhere else, and with
// neither airspeed nor heading [App. A figure], there is no position.
// The reckoned position is the airplane's own: the wind here does not change [I].
const DR_CDI=1200; // s
// One display left, or the red button: it is the PFD, with the engine strip [guide p. 14-15]. What the lost
// display's own unit gives goes with it: NAV1 and COM1 with the PFD, NAV2 and COM2 with the MFD [p. 15, Fig 3-2]
const reversion=()=>!!(S.displayBackup||failOn("pfdDisplay")||failOn("mfdDisplay")),unitLost=i=>failOn(i===1?"pfdDisplay":"mfdDisplay"),
 navLost=i=>failOn("gia"+i)||failOn("nav"+i)||unitLost(i);
const gpsOk=i=>!failOn("gps"+i)&&!failOn("gia"+i),gpsLost=()=>!gpsOk(1)&&!gpsOk(2);
const drOn=()=>gpsLost()&&S.gps.dr,noPos=()=>gpsLost()&&!S.gps.dr;
const gpsNav=()=>!gpsLost()||S.gps.dr&&S.time-S.gps.at<DR_CDI;
const integOk=()=>!gpsLost()&&S.time>=S.gps.okAt&&S.time-S.gps.okAt<5; // [guide Table 2-3]
function gpsStep(){ {const L=aprLoaded();if(L&&!L.down&&!sbasUp()&&onApproach()&&legTo()>fafIdx())L.down=true;}
 const g=S.gps,lost=gpsLost(),here=()=>{g.lat=S.lat;g.lon=S.lon;g.rot=S.trk+S.magvar;};
 const can=()=>flightPhase(aprLoaded())==="ENR"&&!(failOn("adc")&&(failOn("ahrs")||failOn("magnetometer")));
 if(lost&&!g.lost){Object.assign(g,{lost:true,at:S.time,dr:can()});here();}
 else if(lost&&g.dr&&!can()){g.dr=false;here();}
 else if(!lost&&g.lost)Object.assign(g,{lost:false,dr:false,okAt:S.time}); }
// The maps stay where the position was lost. Only they: a VOR is still where it is
function atLastPos(f){ if(!noPos())return f(); const{lat,lon}=S; S.lat=S.gps.lat;S.lon=S.gps.lon; try{return f();}finally{S.lat=lat;S.lon=lon;} }

// --- Annunciation Window [guide p. 589-591]: the airplane's own alerts, `cas` in its
// config, from what is measured. A gauge that has failed says nothing, unless
// the alert has a switch of its own. Those not acknowledged yet come first.
const CAS_SENSOR={essVolts:"volts",sbyAmps:"amps"};
function casTrue(d){ return [].concat(d.value).some(k=>{ const v=S.engine[k];
 if(!Number.isFinite(v)||failOn("gea")||!d.switch&&failOn(CAS_SENSOR[k]||k))return false;
 return v<d.below||v>d.above||v>=d.from; }); }
function casRows(){ if(S.cas.id!==S.aircraft)S.cas={id:S.aircraft,on:{}}; const on=S.cas.on,out=[];
 for(const d of acft().cas||[]){ if(!casTrue(d)){delete on[d.msg];continue;}
  const q=on[d.msg]||={at:S.time,ack:false}; if(q.at>S.time)q.at=S.time;
  if(S.time-q.at>=(d.for||0))out.push({msg:d.msg,level:d.level,ack:q.ack}); }
 return out.sort((a,b)=>a.ack-b.ack); }
function casAck(){ for(const r of casRows())S.cas.on[r.msg].ack=true; }
// The ALERTS softkey says the highest level not acknowledged yet [guide p. 589-590]
function alertKey(){ const l=casRows().filter(r=>!r.ack).map(r=>r.level);
 return l.includes("WARNING")?"WARNING":l.includes("CAUTION")?"CAUTION":S.alertsNew?"ADVISORY":"ALERTS"; }

// --- Audible annunciations [guide App.A p.474-478, sec.2/4/6/7].
// Synthesis and the catalogue live in audio-synth.js; here is when each
// fires. Voice alerts come from GIA #1: lose it and they stop [App.A
// note]. One-shot sounds queue for the shell/host to play; continuous
// ones are reported by audioChannels() and gated there.
const _aud={cas:new Set(),tod:"",ter:"",terAt:-9,terStatus:"",terTestWas:false,
 five:true,trafficNa:false,tasTestAt:null};
const voiceOk=()=>!failOn("gia1");
function say(id,text,prio=1){ if(voiceOk())audioSay(id,text,{prio,at:S.time}); }
function tone(id,prio=1){ if(voiceOk())audioTone(id,{prio,at:S.time}); }
// Terrain phrase as the guide words it [Tables 6-6, 6-11 default config]
function terPhrase(a){ if(!a)return "";
 if(!S.tawsB)return (a.level==="WARNING"?"Warning; ":"Caution; ")+
   (a.kind==="OBSTACLE"?"Obstacle, Obstacle":"Terrain, Terrain");
 const t=a.kind==="OBSTACLE"?"Obstacle":"Terrain";
 if(a.kind==="EDR")return a.level==="WARNING"?"Pull up":"Sink rate";
 if(a.kind==="PDA")return "Too low, terrain";
 if(a.kind==="NCR")return "Don't sink";
 if(a.level==="WARNING")return a.below?t+" ahead, pull up; "+t+" ahead, pull up"
   :t+", "+t+"; pull up, pull up";
 return a.below===(a.kind==="TERRAIN")?t+" ahead; "+t+" ahead":"Caution, "+t+"; Caution, "+t; }
function audioStep(){
 // CAS: a caution sounds once when it appears [App.A]; a warning sounds
 // continuously (Cessna) / chimes every 2 s (DA40 AFMS) until acked --
 // that part is a channel, below.
 const rows=casRows(),now=new Set(rows.map(r=>r.msg));
 for(const r of rows)if(r.level==="CAUTION"&&!r.ack&&!_aud.cas.has(r.msg))
  tone("cas-caution",2);
 _aud.cas=now;
 // Vertical track, one minute to TOD [App.A]
 const vc=S.vnv.active&&vnvCalc(),tod=vc&&vc.timeToTod>0&&vc.timeToTod<=1/60&&vc.altDiff>0
   ?vc.wpt+"@"+vc.alt:"";
 if(tod&&tod!==_aud.tod)say("vertical-track","Vertical track");
 _aud.tod=tod;
 // Terrain/TAWS: on entry, and a warning repeats while it persists
 // [Tables 6-6/6-11; repeat interval I]. Inhibited alerts never reach
 // S.terAlert, so they stay silent as the guide has it.
 const phrase=terPhrase(S.terAlert);
 if(phrase&&(phrase!==_aud.ter||S.terAlert.level==="WARNING"&&S.time-_aud.terAt>=4)){
  say(S.terAlert.level==="WARNING"?"terrain-warning":"terrain-caution",
      phrase,S.terAlert.level==="WARNING"?3:2);
  _aud.terAt=S.time; }
 _aud.ter=phrase;
 // Terrain system status and its test [Tables 6-8/6-9, 6-13]
 const sys=S.tawsB?"TAWS":"Terrain system",testing=typeof terTesting==="function"&&terTesting();
 if(_aud.terTestWas&&!testing)
  say(S.tawsB?"taws-test-ok":"terrain-test-ok",sys+" test OK");
 _aud.terTestWas=testing;
 const st=typeof terStatus==="function"?terStatus():null,
       stKey=st?st[0]:"";
 if(stKey!==_aud.terStatus){
  if(/FAIL$/.test(stKey))say(S.tawsB?"taws-failure":"terrain-failure",sys+" failure",2);
  else if(/N\/A$/.test(stKey))say(S.tawsB?"taws-na":"terrain-na",sys+" not available");
  else if(/N\/A$/.test(_aud.terStatus)&&!testing)
   say(S.tawsB?"taws-available":"terrain-available",sys+" available");
  _aud.terStatus=stKey; }
 // Five-hundred: TAWS only, descending through 500 ft AGL [p.324]
 if(S.tawsB&&typeof svtGround==="function"&&svt.state==="ready"&&svtIn(S)){
  const agl=S.altTrue-svtGround(S);
  if(agl>600)_aud.five=true;
  else if(_aud.five&&agl<=500&&S.vs<0&&!S.onGround&&S.gs>30){
   say("five-hundred","Five hundred"); _aud.five=false; } }
 // Traffic not available: no GPS position, no traffic picture [App.A];
 // the MUTE softkey silences it [p.330]
 const tna=gpsLost()&&S.mfd.trafficMode==="OPERATE";
 if(tna&&!_aud.trafficNa&&!S.mfd.trafficMute)
  say("traffic-na","Traffic not available");
 _aud.trafficNa=tna;
 // TAS self-test, about eight seconds [sec.6]
 if(_aud.tasTestAt!=null&&S.time-_aud.tasTestAt>=8){
  _aud.tasTestAt=null;
  if(failOn("gia1")){ S.mfd.trafficMode="STANDBY"; }
  else { S.mfd.trafficMode="OPERATE"; say("tas-test-passed","TAS system test passed"); } }
}
// What should be sounding continuously right now. The player gates
// loops on this; package hosts can do the same.
function audioChannels(){
 const warn=casRows().filter(r=>r.level==="WARNING"&&!r.ack&&
   !(r.msg==="LOW VOLTS"&&S.onGround)); // ground-inhibited [App.A]
 let morse=null;
 for(let i=0;i<2;i++){ if(!S.audio.navRx[i]||!S.navId[i]||navLost(i+1))continue;
   const st=isLocFreq(S.nav[i].a)?null:navStation(i);
   if(st){ morse={ident:identOf(st.id),vol:S.vol.nav[i]}; break; } }
 const stallMargin=S.onGround?99:S.ias-flapStall();
 return {
  casWarning:voiceOk()&&warn.length?(S.aircraft==="DA40"?"chime":"continuous"):null,
  apDisconnect:apAlert()==="auto"?"auto":null,
  marker:S.audio.mkr&&S.marker&&!S.audio.mkrMuted?S.marker:null,
  morse,
  // Aircraft stall horn, 5-10 kt above the stall, louder as it nears
  // [DA40 POH 7.13; Cessna POH likewise]. Not a G1000 sound.
  stall:stallMargin<8&&S.ias>30?clamp(1-stallMargin/8,.25,1):0,
 };
}
// AFCS loss matrix [guide sec.7.1: primary GIA failure loses the FD, any
// GIA failure loses AP/MET; GFC 700 AFMS: AHRS/ADC/PFD loss disconnects
// the AP, AHRS/PFD loss also makes the FD inoperative, ADC loss leaves
// the FD except air-data modes ALT/VS/FLC, MFD loss leaves the AP
// engaged but it cannot be re-engaged after a disconnect].
const AP_INOP=["ahrs","adc","gia1","gia2","pfdDisplay","afcsPitch","afcsRoll"];
const FD_INOP=["ahrs","gia1","pfdDisplay","afcsPitch","afcsRoll"];
const apInop=()=>AP_INOP.some(failOn), fdInop=()=>FD_INOP.some(failOn);
function setFail(name,on){
 if(!FAIL_DEFS[name])throw new TypeError("setFail: unknown failure "+name+
  " ("+FAIL_NAMES.join(" ")+")");
 S.fail=S.fail||{}; S.fail[name]=!!on;
 const a=S.afcs;
 if(on&&AP_INOP.includes(name)&&a.ap)apOff(true);
 if(on&&["ahrs","gia1","gia2","afcsPitch","afcsRoll"].includes(name))a.yd=false;
 if(on&&FD_INOP.includes(name)){ // no FD: mode annunciations go with it,
  a.fd=false;a.rollCoupled=a.pitchCoupled="";a.rollArmed=a.pitchArmed2="";
  a.pitchArmed=a.pitchArmedV="";a.rollLost=a.pitchLost="";a.apr=false;}
 if(on&&name==="adc"){ // air-data pitch modes revert to PIT, lost mode
  // flashes yellow [guide p.443]; GS/GP are not air-data modes and the
  // FD keeps them. ALTS/ALTV capture is air data too: never re-arms.
  if(["ALT","ALTS","ALTV","VS","FLC"].includes(a.pitchCoupled)){
   a.pitchLost=a.pitchCoupled;a.pitchLostAt=S.time;
   a.pitchCoupled="PIT";a.pitRef=S.pitch;}
  if(["ALTS","ALTV"].includes(a.pitchArmed))a.pitchArmed="";
  if(["ALTS","ALTV"].includes(a.pitchArmedV))a.pitchArmedV="";}
 if(on&&name==="magnetometer"&&a.rollCoupled==="HDG"){
  a.rollLost="HDG";a.rollLostAt=S.time;a.rollCoupled="ROL";}
  // heading mode has no heading to steer by [AFMS heading-function loss]
 gpsStep(); refreshFailAlerts(); return S.fail[name];}
function refreshFailAlerts(){
 setAlerts([...failAlerts(),...(S.alerts||[]).filter(m=>!FAIL_MSGS.has(m))]);}
// The softkey flashes for a new message until it is pressed [guide p. 73]. One that is over turns gray, the softkey flashes
// again, and pressing it takes the gray ones away [p. 592]; `read`: those the pilot has dealt with just go
function setAlerts(msgs,read){
 msgs=[...new Set(msgs)]; const over=read?[]:S.alerts.filter(m=>!msgs.includes(m)); S.alertsOver=[...new Set([...S.alertsOver||[],...over])].filter(m=>!msgs.includes(m)).slice(-12);
 if(over.length||msgs.some(m=>!S.alerts.includes(m)))S.alertsNew=true;
 if(!msgs.length&&!S.alertsOver.length)S.alertsNew=false;
 S.alerts=msgs;S.alertMsg=msgs[0]||"";}
// Baro/indicated altitude: ~1000 ft per inHg. S.alt is indicated (what the
// tape, ALT bug capture and scoreboard use); altTrue only integrates VS and
// feeds density/GS geometry. Direct S.baro/S.alt assignment is re-synced in
// stepSim so harness/scenario pokes behave like knob turns.
let _baroSeen=29.92,_altIndSeen=2500;
const baroOffset=()=>(S.baro-29.92)*1000,airGiven=()=>{_baroSeen=S.baro;_altIndSeen=NaN;}; // the altitude and the setting it is shown with were given, even if one is as it was
function setBaro(v){ v=clamp(+v.toFixed(2),28.1,31); S.alt+=(v-S.baro)*1000; S.baro=v;
 _baroSeen=v; _altIndSeen=S.alt; S.baroStd=S.baroAlert=false; return S.baro; }
function stdBaro(){setBaro(29.92);S.baroStd=true;} // the box reads STD BARO until it is set again [guide Fig 2-9]
function setAltBug(v){ S.altBug=clamp(Math.round(v),0,15000); S.afcs.altLeft=S.afcs.wasAlt=false;
 if(S.afcs.pitchCoupled==="ALTS"){S.afcs.pitchCoupled="PIT";S.afcs.pitchAuto="";armAlts();} // back to PIT, ALTS armed [guide p446]
 // Adjusting the Selected Altitude within 5 min of the descent path
 // acknowledges the VPTH descent from Altitude Hold [guide 7.3 VPTH].
 if(S.afcs.pitchArmed==="VPTH"){const vc=vnvCalc(); if(vc&&vc.timeToTod<=5/60)S.vnv.ack=true;}
 return S.altBug; } // Selected Altitude only: the ALT reference stays [guide p447]
// Metric altitude readouts, with those in feet [guide p. 53]; null when METERS is off
const metersOn=()=>S.pfd.meters??S.pfd.altUnit==="METERS";
const altMeters=()=>metersOn()?{sel:S.altBug==null?null:Math.round(S.altBug*0.3048),ind:Math.round(S.alt*0.3048)}:null;
// ALT knob: thousands and hundreds of feet, or 500 and 50 m [guide p. 9]. From an
// altitude that isn't a multiple of the small step, the next one that is [I].
function altKnob(d,outer){ const ft=metersOn()?1/0.3048:1,step=metersOn()?50:100,n=S.altBug/ft/step;
 const from=d>0?Math.floor(n+.01):Math.ceil(n-.01),to=(from+d*(outer?10:1))*step*ft;
 // The minimums set are a click of the small knob too, when they are no full hundred [guide p. 53; how: a pilot of the airplane]
 const m=!outer&&S.refs.minsMode!=="OFF"?minsAlt():null;
 return setAltBug(m!=null&&(m-S.altBug)*d>0.5&&(to-m)*d>0.5?m:to); }
if(typeof globalThis!=="undefined")globalThis.altMeters=altMeters;globalThis.altKnob=altKnob;
function aprLoaded(){ return S.proc.loaded.APR; }
function fafIdx(){ const L=aprLoaded(); return L?S.fpl.lastIndexOf(L.faf,L.mapIdx):-1; }
function legRole(k){ const L=aprLoaded(); if(!L||k<L.start)return ""; // [guide Fig 5-102]
 return k===L.mapIdx?"map":k===fafIdx()?"faf":k<fafIdx()&&L.legs===L.all&&S.fpl[k]===iafOf(L.p,L.trans)?"iaf":k===L.missedStart+L.missed.length-1&&k>L.mapIdx?"mahp":""; }
// The altitude in the database [alt fields of the CIFP], and how it is to be crossed:
// "+" at or above, "-" at or below, "@" at, or between two [ARINC 424 5.29]
function pubAlt(k){ const L=aprLoaded(),id=S.fpl[k],is=r=>r?{v:altTarget(r),how:"+HJVC".includes(r[0]||"@")?"+":"-Y".includes(r[0]||"@")?"-":"@"}:null;
 if(L&&k>=L.start){ if(!L.p)return null; const up=k>L.mapIdx&&(wpt(id)||{}).alt;
  const a=is(up?["+",up]:k>L.mapIdx?(L.p.missedAlt||{})[id]:(L.p.alt||{})[id]||((L.p.transAlt||{})[L.trans]||{})[id]);
  return a&&compOn()?{...a,v:Math.round(tempAlt(a.v,(wpt(L.apt)||{}).elev||0,S.comp.temp)),comp:true}:a; }
 for(const kind of ["DEP","ARR"]){const R=S.proc.loaded[kind],p=R&&k>=R.start-1&&k<R.start+R.len&&((PROCDB[R.apt]||{})[kind]||[]).find(p=>p.cifp===R.cifp),r=p&&(p.alt||{})[id];if(r&&id!==R.apt)return is(r);}
 return null; }
const pubAltAt=k=>(pubAlt(k)||{}).v;
// Temperature compensation of the loaded approach [guide p. 246-247]
const compOn=()=>{const L=aprLoaded(),c=S.comp;return!!(c&&L&&L.p&&c.apt===L.apt&&c.cifp===L.p.cifp);};
// The altitude of a flight plan waypoint: the one set there, else the published one
// (false: not to be used for guidance, only shown)
const legAltAt=k=>{const set=S.mfd.legAlt[k]; return typeof set==="number"?set:pubAltAt(k);};
function finalCourse(){ const L=aprLoaded(); if(!L)return S.crs;
 const f=wpt(L.faf),m=wpt(S.fpl[L.mapIdx]); return (f&&m)?brgTo(f,m):S.crs; }
function activeDest(){ if(S.hold&&S.hold.active)return wpt(S.hold.fix);
 if(S.directTo)return wpt(S.directTo);
 if(S.proc.vtf&&aprLoaded())return wpt(aprLoaded().faf); // VTF: FAF is active-to, guidance is final course line
 return S.fpl[S.fplActive+1]?planPt(S.fplActive+1):undefined; } // one waypoint is no leg
// Where in the flight plan the airplane is going; -1 outside it
// Parallel track [guide p. 219-221]: S.ptk={nm,key}, miles right of the plan (left negative), from
// the leg being flown to the end or the approach. Another plan, a direct-to or a hold ends it.
const ptkKey=()=>[S.fpl.join(),S.directTo,S.proc.vtf,S.holds.length,S.hold&&S.hold.fix].join("|");
const ptkEnd=()=>{const L=aprLoaded();return L?L.start-1:S.fpl.length-1;};
const ptkOn=()=>!!S.ptk&&S.ptk.key===ptkKey();
const ptkAt=i=>ptkOn()&&i>=S.fplActive&&i<=ptkEnd();
function ptkPt(i,nm=S.ptk.nm){ const w=wpt(S.fpl[i]),a=i>S.fplActive&&wpt(S.fpl[i-1]),b=i<ptkEnd()&&wpt(S.fpl[i+1]);
 const inb=a?brgTo(w,a)+180:null,out=b?brgTo(w,b):null,t=inb!=null&&out!=null?angDiff(out,inb):0;
 return{...w,id:w.id+"-p",par:w.id,...destPt(w,(inb??out??0)+t/2+(nm<0?-90:90),Math.abs(nm)/Math.max(Math.cos(t/2*Math.PI/180),.3))}; }
// Places a procedure has without a fix: "ALT" ends at an altitude, "INT" on the course to the next fix, "MAN" when the pilot
// says so. `hdg` is a heading, not a course: no deviation is worked out for it [guide p. 64, 194; DA62 guide p. 210]
const noFix=w=>!!w&&["ALT","INT","MAN"].includes(w.kind);
const hdgLeg=()=>{const d=!S.directTo&&!S.proc.vtf&&!(S.hold&&S.hold.active)&&activeDest();return !!(d&&d.hdg);},manLeg=()=>{const d=!S.directTo&&!S.proc.vtf&&!(S.hold&&S.hold.active)&&activeDest();return !!d&&d.kind==="MAN";};
globalThis.hdgLeg=hdgLeg;
const planPt=i=>ptkAt(i)?ptkPt(i):wpt(S.fpl[i]);
// Why it can't be flown, as the window's status says it [guide p. 220-221; the words for a leg type are U]
function ptkWhy(nm){ const to=legTo(),L=aprLoaded(),{DEP}=S.proc.loaded,a=wpt(S.fpl[to-1]),w=wpt(S.fpl[to]),b=to<ptkEnd()&&wpt(S.fpl[to+1]);
 if(L&&to>=L.start)return"Approach Leg Active";
 if(S.hold&&S.hold.active||S.obs||noFix(w))return"Invalid Leg Type";
 if(S.directTo||S.proc.vtf||!a||!w||DEP&&to===DEP.start)return"Invalid Route Geometry";
 const crs=brgTo(a,w),p=ptkPt(to-1,nm),q=ptkPt(to,nm);
 return b&&Math.abs(angDiff(brgTo(w,b),brgTo(w,a)+180))>120||distNm(p,q)<.1||Math.abs(angDiff(brgTo(p,q),crs))>90?"Invalid Route Geometry":""; }
function ptkStep(){ if(!S.ptk)return; const L=aprLoaded(),past=L&&legTo()>=L.start,bad=ptkOn()&&!past&&ptkWhy(S.ptk.nm);
 if(!ptkOn()||past||bad){ if(past||bad)S.ptkFail={at:S.time,msg:"PTK FAIL - Parallel track unavailable: "+(past?"past IAF.":"bad geometry.")}; S.ptk=null; gpsCrs(); } } // [guide p. 603]
function legTo(){ if(S.hold&&S.hold.active)return S.hold.idx??-1;
 return S.directTo?S.dtoIndex??-1:S.proc.vtf?fafIdx():S.fpl.length>1?S.fplActive+1:-1; }
const onApproach=()=>{const L=aprLoaded(),i=legTo();return !!L&&S.proc.active&&!S.proc.missedActive&&i>=fafIdx()&&i<=L.mapIdx;}; // from the leg to the FAF until the MAP
// A leg around a station, or a turn of a set radius: its center, its radius, and 1 to the right or -1 to the left [ARINC 424
// AF, RF]. arcs of a procedure are [from, to, lat, lon, NM, "R" or "L"], the last three of the arc's center and radius
function legArc(i){ if(!(i>0))return null; const{APR,ARR,DEP}=S.proc.loaded;
 for(const L of[APR,ARR,DEP]){const a=L&&((L.p||L).arcs||[]).find(a=>a[0]===S.fpl[i-1]&&a[1]===S.fpl[i]);if(a)return{at:{lat:a[2],lon:a[3]},nm:a[4],s:a[5]==="L"?-1:1};} return null; }
const arcNow=()=>S.directTo||S.proc.vtf||S.obs||S.obsLeg||S.hold&&S.hold.active||ptkOn()?null:legArc(legTo());
const arcCrs=(A,p)=>wrap360(brgTo(A.at,p)+90*A.s),arcOff=(A,p)=>(A.nm-distNm(A.at,p))*A.s; // the course at a place, square to the radius, and how far right of it
const arcAngle=(A,a,b)=>wrap360(A.s*(brgTo(A.at,b)-brgTo(A.at,a))); // from one place to another the way it goes
// The courses into and out of waypoint i, and the length and the points of the leg to waypoint i+1
const crsInto=i=>{const A=legArc(i),w=planPt(i);return A?arcCrs(A,w):brgTo(w,planPt(i-1))+180;},crsOut=i=>{const A=legArc(i+1),w=planPt(i);return A?arcCrs(A,w):brgTo(w,planPt(i+1));};
const legNm=i=>{const A=legArc(i+1),a=planPt(i),b=planPt(i+1);return A?arcAngle(A,a,b)*Math.PI/180*A.nm:distNm(a,b);};
function arcPts(A,a,b){ const t=arcAngle(A,a,b),n=Math.max(1,Math.ceil(t/4)),r=brgTo(A.at,a),out=[a]; for(let k=1;k<n;k++)out.push(destPt(A.at,r+A.s*t*k/n,A.nm)); return[...out,b]; }
const legPts=i=>{const A=legArc(i+1),a=planPt(i),b=planPt(i+1);return A?arcPts(A,a,b):[a,b];};
// What is left of the leg flown
function legLeft(){ const d=activeDest(),A=d&&arcNow(),own={lat:S.lat,lon:S.lon}; if(!d)return 0; if(!A)return distNm(own,d); const t=arcAngle(A,own,d); return t>300?distNm(own,d):t*Math.PI/180*A.nm; }
function xtkNm(){ if(hdgLeg())return 0; const T=dtoOnTurn(); if(T)return T.off; const A=arcNow(); if(A)return arcOff(A,S); const from=legFrom()||{lat:S.lat,lon:S.lon}; const to=activeDest(); return to?xtkFrom(from,to):0; }
function xtkFrom(from,to){ // DTO leg origin is position at activation, else XTK is identically 0
 const d13=distNm(from,{lat:S.lat,lon:S.lon})/3440, th13=brgTo(from,{lat:S.lat,lon:S.lon})*Math.PI/180, th12=brgTo(from,to)*Math.PI/180;
 return Math.asin(Math.sin(d13)*Math.sin(th13-th12))*3440; }
// A setting smaller than the automatic scale counts, enroute and terminal only [guide p. 64]
function cdiSelected(){ const auto=cdiAuto(),sel=parseFloat(S.setup.cdiSel); return auto&&sel<auto?sel:null; }
// Enroute 2.0 NM, terminal 1.0, and from one to the other over a mile: from 30 to 31 NM of the departure airport, from
// 31 to 30 of the destination, from the last waypoint of a departure or the first of an arrival farther out [guide p. 39, 65]
function cdiAuto(){ if(S.phase!=="ENR"&&S.phase!=="TERM")return undefined; const own={lat:S.lat,lon:S.lon},i=legTo(),L=aprLoaded(),{DEP,ARR}=S.proc.loaded;
 const past=w=>w?clamp(distNm(own,w),0,1):1,out=id=>{const w=wpt(id);return w?clamp(distNm(own,w)-30,0,1):1;},far=Math.min(out(S.fpl[0]),out(L?L.apt:S.fpl[S.fpl.length-1])),leg=!S.directTo&&i>0&&wpt(S.fpl[i-1]);
 if(S.phase==="ENR")return far>0?1+(leg&&DEP&&i===DEP.start+DEP.len?Math.min(far,past(leg)):far):2; // a phase a host gives counts, wherever the airplane is
 if(S.proc.missedActive||DEP&&i>0&&i<DEP.start+DEP.len)return 1;
 if(ARR&&i>=ARR.start+(S.directTo?0:1)&&i<ARR.start+ARR.len)return 1+(leg&&i===ARR.start+1?Math.min(far,1-past(leg)):0);
 return far<1?1+far:1; }
function cdiFullScale(){ const auto=cdiAuto(); if(auto)return cdiSelected()??auto;
 if(["LNAV","LNAV+V","L/VNAV","LP","LPV"].includes(S.phase)){ const L=aprLoaded();
  const m=L?wpt(S.fpl[L.mapIdx]):activeDest();
  const d=m?distNm({lat:S.lat,lon:S.lon},m):0;
  const v=clamp((d+3048.037/1852)*Math.tan(2*Math.PI/180),0.0576,0.3),f=L&&legTo()===fafIdx()&&wpt(S.fpl[fafIdx()]),sel=parseFloat(S.setup.cdiSel); // angular final [E]
  const w=f?v+(1-v)*clamp(distNm(S,f)/2,0,1):v; return sel<w?sel:w; } // from 1.0 over the 2 NM before the FAF [guide p. 65-66, Fig 2-24, 2-25]; no wider than selected [p. 39]
 return 0.3; } // DPRT, MAPR [guide Table 2-1]
// CDI sources GPS/VOR1/VOR2/LOC1/LOC2 [guide]. LOC annunciation follows the
// tuned NAV1/NAV2 frequency being in the LOC band (108.10-111.95 odd tenths);
// VOR1/VOR2 use the station matching NAV1/NAV2 active freq (synthetic DB).
function navStation(i){ return vorOn(S.nav[i].a); }
// The bearing to a VOR, off the radial received. Radials are from the station's own north, set when it was last aligned: a
// degree or two from today's variation, or more [AIM 1-1-3; ARINC 424-18 5.66 Station Declination]
function vorBrg(w){ const v=/^(\d+)([EW])$/.exec(w.var||""); return v?wrap360(brgTo(w,S)+S.magvar-(v[2]==="E"?1:-1)*v[1]+180):brgTo({lat:S.lat,lon:S.lon},w); }
// The VOR on a frequency. None is received past 130 NM [guide p. 57, 61; AIM 1-1-8]; in a host's data it is the nearest
function vorOn(f,far=130){ let best=null; for(const w of WPTS)if(w.kind==="VOR"&&Math.abs(w.freq-f)<0.005){const d=distNm(S,w);if(d>=far)continue;best=w;far=d;if(!hostNav())break;} return best; }
function isLocFreq(f){ return f>=108.1&&f<=111.95&&Math.floor(f*10+0.001)%2===1; } // odd tenths (109.35 = 109.3 channel)
const navIdx=lab=>lab.endsWith("2")?1:0; // VORn/LOCn share the NAVn receiver
function cdiLabel(){ if(S.cdiSource==="GPS")return "GPS";
 const i=navIdx(S.cdiSource); return (isLocFreq(S.nav[i].a)?"LOC":"VOR")+(i+1); }
// Every localizer in the data by its frequency: where the FAA has it [CIFP, ARINC 424-18 4.1.11], or without
// a record of its own worked out from an approach that ends at its runway. The loaded approach's, else the
// nearest whose approach side the airplane is on (two ends of a runway may share one).
let _locs=null;
function locOf(lab){ const f=S.nav[navIdx(lab)].a,L=aprLoaded(),own={lat:S.lat,lon:S.lon},key=x=>(+x).toFixed(2);
 if(!_locs){_locs={};const has=new Set(),add=(f,x)=>(_locs[key(f)]||=[]).push(x);
  const locs=NAVD.localizers||(typeof FAA_LOCS==="undefined"?[]:FAA_LOCS); // a host's, in place of the bundled region's
  for(const x of locs){has.add(x.apt+x.rwy);const[lat,lon,elev]=x.thr||[];
   add(x.freq,{apt:x.apt,rwy:x.rwy,at:{lat:x.lat,lon:x.lon},thr:x.thr&&{lat,lon,elev},p:x.gs?{gp:[elev+x.gs[1],x.gs[0]]}:{},ils:!!x.gs,t:x.t,half:x.w/2});}
  for(const[apt,e]of Object.entries(PROCDB))for(const p of e.APR||[])if(p.freq&&p.rw&&/^[IL]/.test(p.cifp)&&!has.has(apt+p.rwy)){
   const at={lat:p.rw[0],lon:p.rw[1],elev:p.rw[2]},faf=wpt(p.faf);add(p.freq,{apt,rwy:p.rwy,p,at,ils:/^I/.test(p.cifp),t:(faf?brgTo(faf,at):p.crs||0)+S.magvar});}}
 if(L&&!L.p)return S.proc.active&&wpt(S.fpl[L.mapIdx])?{apt:L.apt,p:L,at:wpt(S.fpl[L.mapIdx]),ils:/ILS/.test(L.name),crs:finalCourse()}:null; // an approach given from outside, without FAA data
 const all=_locs[key(f)]||[],crs=x=>wrap360(x.t-S.magvar),mine=L&&L.freq&&Math.abs(+L.freq-f)<0.005&&all.find(x=>x.apt===L.apt&&x.rwy===L.p.rwy&&(!x.p.cifp||x.p.cifp===L.p.cifp));
 if(mine)return{...mine,crs:crs(mine),ils:mine.ils&&!/^L/.test(L.p.cifp)}; // no glideslope for an approach that is to the localizer alone
 const near=all.map(x=>({...x,crs:crs(x),nm:distNm(own,x.thr||x.at),off:Math.abs(angDiff(brgTo(own,x.at),crs(x)))})).filter(x=>x.nm<=18).sort((a,b)=>(a.off>90)-(b.off>90)||a.nm-b.nm||b.ils-a.ils);
 return near[0]?{...near[0],ils:near[0].ils&&near[0].off<=90&&!isBc(L),back:near[0].off>90}:null; } // behind the antenna: the back course, without a glideslope
function cdiCycle(){ const o=["GPS","VOR1","VOR2"],a=S.afcs; // LOC1 is not a cycle stop: it annunciates on VOR1 when ILS freq tuned
 if(/^(GPS|VOR|LOC|BC)/.test(a.rollCoupled)){a.rollCoupled="ROL";a.rollLevel=true;if(["GS","GP"].includes(a.pitchCoupled))a.pitchCoupled="PIT";} // changed by hand: roll hold, wings level [guide p. 460, 462, 465]
 a.rollArmed=a.pitchArmed2="";
 setCdi(o[(o.indexOf(S.cdiSource==="LOC1"?"VOR1":S.cdiSource)+1)%3]); return cdiLabel(); }
// S.crs is what the course pointer shows: the DTK with GPS, the Selected
// Course with VOR/LOC/OBS [guide p58, p463]. crsKept holds the other one.
// Whether VOR1 and VOR2 have a course each is not in the guide: shared here.
function setCdi(src){ if((src==="GPS")!==(S.cdiSource==="GPS"))[S.crs,S.crsKept]=[S.crsKept,S.crs];
 S.cdiSource=src; gpsCrs(); }
function gpsCrs(){ if(S.cdiSource==="GPS"&&!S.obs)
 S.crs=Math.round(dtkLeg()); }
function turnCrs(d){ if(S.cdiSource!=="GPS"||S.obs)S.crs=wrap360(S.crs+d); }
function centerCrs(){ // CRS push: bearing to the station, or the waypoint with OBS [guide p58]
 const t=S.cdiSource!=="GPS"?navStation(S.cdiSource==="VOR2"?1:0):S.obs?activeDest():null;
 if(t)S.crs=Math.round(S.cdiSource!=="GPS"?vorBrg(t):brgTo({lat:S.lat,lon:S.lon},t)); }
function legFrom(){ const h=S.hold,d=activeDest();
 if(h&&h.active&&d)return destPt(d,holdInbound(h)+180,30);
 const o=obsCourse(); if(o)return destPt(d,o.crs+180,30);
 if(S.directTo)return S.dtoFrom||null;
 if(d&&d.kind==="ALT"&&d.by&&wpt(d.by))return destPt(wpt(d.by),d.crs+180,60);
 if(S.proc.vtf&&aprLoaded()){ const f=wpt(aprLoaded().faf); // extended final course, 30 NM back [guide VTF]
  return f?destPt(f,finalCourse()+180,30):null; }
 return planPt(S.fplActive)||null; }
// The course through the active waypoint in OBS mode, and what is left of it after [guide p. 67]
function obsCourse(){ const d=activeDest(),l=S.obsLeg; return !d||S.hold&&S.hold.active?null:S.obs?{at:d,crs:S.crs,on:true}:l&&l.id===d.id?{at:d,crs:l.crs,on:false}:null; }
// GPS and an active leg only [guide p. 67], not the final approach course [p. 629]: of an approach GPS flies, for Fig 2-26 has OBS to the MAP in TERM [I]
const obsOk=()=>{const L=aprLoaded();return cdiLabel()==="GPS"&&!!activeDest()&&!hdgLeg()&&!(S.hold&&S.hold.active)&&!(L&&L.service&&onApproach()&&legTo()>fafIdx());};
function obsPress(){ const d=activeDest(); if(!S.obs&&!obsOk())return false;
 S.obs=!S.obs; if(!S.obs){S.obsLeg=d?{id:d.id,crs:S.crs}:null;_seq={key:legKey(),ahead:true};} // beyond the waypoint already: on to the next leg
 return true; }
function obsLabel(){ return S.proc.susp||S.hold&&S.hold.active&&!S.hold.leaving&&S.hold.pt==null||manLeg()?"SUSP":S.obs?"OBS":""; }
function dtkLeg(){ const o=obsCourse(); if(o)return o.crs; if(S.directTo&&S.dtoCourse!=null)return S.dtoCourse; // manual DTO course [guide 5.5]
 if(hdgLeg())return activeDest().crs;
 {const A=arcNow();if(A)return arcCrs(A,S);}
 const a=legFrom(),b=activeDest(); if(!b)return S.crs;
 return a?brgTo(a,b):brgTo({lat:S.lat,lon:S.lon},b); } // DTK is leg course, not bearing-to
// What a host measured, for a flight it replays: it takes the place of what is
// worked out from the position. undefined where it says nothing.
const measured=k=>S.measured?S.measured[k]:undefined;
function toFrom(){ const m=measured("toFrom"); if(m!==undefined)return m; const lab=cdiLabel();
 if(lab==="GPS"){ const d=activeDest(); if(!d)return "TO";
  return Math.abs(angDiff(brgTo({lat:S.lat,lon:S.lon},d),dtkLeg()))<90?"TO":"FROM"; }
 const t=navStation(navIdx(lab)); if(!t)return "TO";
 return Math.abs(angDiff(vorBrg(t),S.crs))<90?"TO":"FROM"; }
function cdiDev(){ const m=measured("cdi"); if(m!==undefined)return m??0; const lab=cdiLabel();
 if(lab==="GPS"){
  // xtkNm + = right of course; needle deflects toward the course (left),
  // so GPS dev sign is -xtk (VOR dev below is already needle-side).
  return clamp(-xtkNm()/cdiFullScale(),-1.25,1.25); }
 const loc=lab.startsWith("LOC")&&locOf(lab);
 if(loc){ const m=loc.at,xtk=xtkFrom(destPt(m,loc.crs+180,30),m); // the final approach course, whatever leg is active
  const d=Math.max(distNm({lat:S.lat,lon:S.lon},m),0.2);
  return clamp(-xtk/(d*Math.tan((loc.half||2.5)*Math.PI/180)),-1.25,1.25); } // half its own course width, else 2.5 degrees [E/I]
 const t=navStation(navIdx(lab)); if(!t)return 0;
 const b=vorBrg(t);
 const fs=lab.startsWith("LOC")?2.5:10,to=angDiff(b,S.crs); // degrees full-scale [guide approx]
 return clamp((Math.abs(to)<=90?to:-angDiff(b+180,S.crs))/fs,-1.25,1.25); } // beyond the station: off the radial flown out
// Valid deviation data for a source [guide p62, p462]: a tuned VOR or localizer,
// or a GPS waypoint.
function navSignal(lab=cdiLabel()){
 const m=measured("cdi"); if(m!==undefined)return m!==null;
 if(lab==="GPS")return !!activeDest()&&gpsNav();
 if(lab==="BC")lab=cdiLabel();
 const i=navIdx(lab);
 if(navLost(i+1))return false;
 return lab.startsWith("LOC")?!!locOf(lab):!!navStation(i); }
// Vertical deviation is NOT lateral CDI: GS from an ILS, GP from a GPS approach
// with vertical guidance, once the final approach course is active [guide p. 280].
// Both are an angle: 0.7 degrees full scale [U], so they narrow toward the runway.
function pathDev(p,m){ const[alt,angle]=p.gp||[(m.elev||(p.rw||[])[2]||0)+50,3],dis=distNm({lat:S.lat,lon:S.lon},m)*6076,t=a=>Math.tan(a*Math.PI/180);
 return clamp((S.altTrue-alt-dis*t(angle))/clamp(dis*t(0.7),60,500),-1,1); }
function vertDev(){ const m=measured("vertical"); if(m!==undefined)return m&&m.kind!=="V"?m:null;
 const lab=cdiLabel(),L=aprLoaded();
 if(!navSignal(lab))return null;
 const loc=lab.startsWith("LOC")&&locOf(lab);
 if(loc)return loc.ils&&!failOn("gs"+(navIdx(lab)+1))&&distNm(S,loc.thr||loc.at)<=15&&Math.abs(angDiff(brgTo(S,loc.thr||loc.at),loc.crs))<90?{kind:"GS",dev:pathDev(loc.p,loc.thr||loc.at)}:null; // a localizer alone has none; nor is there one behind the threshold
 if(lab==="GPS"&&L&&["LPV","L/VNAV","LNAV+V"].includes(aprService(L))&&onApproach()&&!S.proc.susp)return {kind:"GP",dev:pathDev(L.p||{},wpt(S.fpl[L.mapIdx]))};
 return null; }
// The angle of that path, down through the air as it moves: with the wind [I]
function pathPitch(){ const lab=cdiLabel(),p=lab.startsWith("LOC")?(locOf(lab)||{}).p:(aprLoaded()||{}).p,ang=((p||{}).gp||[0,3])[1]; return -Math.atan2(Math.max(S.gs,40)*Math.tan(ang*Math.PI/180),Math.max(S.tas,40))*180/Math.PI; }
// VOR, LOC and back course: toward the needle, at 45 degrees to the course at most
const navSteer=bc=>clamp(angDiff(S.crs+(bc?180:0)+clamp((bc?-1:1)*cdiDev()*(S.afcs.apr&&/^VOR/.test(S.afcs.rollCoupled)?90:45),-45,45),S.trk)*0.8,-25,25); // VAPP is closer than VOR [guide p. 464]; twice, as flown [I]
const rollModeText=m=>m.replace(/^(LOC)[12]$/,"$1").replace(/^VOR[12]$/,S.afcs.apr?"VAPP":"VOR"); // no suffix [guide Table 7-3]
// 22 degrees at most, 10 once tracking a VOR or localizer, and no more than a standard rate turn takes [guide Table 7-3];
// tracking: under one dot and within 10 degrees of the course [I]
const stdBank=()=>Math.atan(Math.max(S.tas,60)*0.51444*3*Math.PI/180/9.81)*180/Math.PI;
const turnBank=()=>Math.min(15,stdBank()*0.9); // turns at a waypoint [guide p. 629], with some to spare
function bankLimit(){ const m=S.afcs.rollCoupled,nav=/^(VOR|LOC|BC)/.test(m);
 if(nav&&Math.abs(cdiDev())<0.5&&Math.abs(angDiff(S.crs+(m==="BC"?180:0),S.trk))<10)return Math.min(10,stdBank());
 return nav||m==="HDG"||m==="GPS"?Math.min(22,stdBank()):25; }
// HDG: how far still to turn, the way the bug was moved, past 180 too; more than 340 reverses [guide p. 461].
// A bug moved before HDG was pressed: the short way [U]
function hdgToGo(){ const short=angDiff(S.hdgBug,S.hdg),w=S.afcs.hdgWay; if(w==null)return short;
 const t=short+360*Math.round((w-short)/360); return Math.abs(t)>340?short:t; }
function hdgBugBy(d){ const a=S.afcs; hdgWayStep(); const way=a.hdgWay==null?null:a.hdgWay+d; S.hdgBug=wrap360(S.hdgBug+d); a.hdgWay=way; a.hdgSeen=S.hdgBug; }
function hdgWayStep(){ const a=S.afcs;
 if(a.rollCoupled!=="HDG")a.hdgWay=null;
 else{ if(a.hdgWay==null)a.hdgWay=angDiff(S.hdgBug,S.hdg); else if(S.hdgBug!==a.hdgSeen)a.hdgWay+=angDiff(S.hdgBug,a.hdgSeen); a.hdgWay=hdgToGo(); }
 a.hdgSeen=S.hdgBug; }
// ROL and PIT: the attitude there was when the mode began; ROL wings level under 6 degrees, 22 at most [guide p. 445, Table 7-4]
function fdRefs(){ const a=S.afcs,roll=a.fd?a.rollCoupled:"",pit=a.fd?a.pitchCoupled:"";
 if(roll==="ROL"&&(a.rollWas!=="ROL"||a.cws))a.rollRef=a.rollLost||a.rollLevel||Math.abs(S.roll)<6?0:clamp(S.roll,-22,22);
 a.rollLevel=false;
 if(pit==="PIT"&&a.pitWas!=="PIT")a.pitRef=clamp(S.pitch,-15,20); // [guide Table 7-2]
 a.rollWas=roll; a.pitWas=pit; }
// FLC: the pitch that holds the reference at this power, corrected by what is missing. Level until power or
// reference ask for more, and never away from the Selected Altitude [guide p. 449; gain I]
function flcPitch(){ const want=S.iasBug*(1+S.altTrue/45000),hold=Math.asin(clamp((engineState().tas-want)/climbCost(),-0.2,0.25))*180/Math.PI,p=hold+(S.ias-S.iasBug)*0.4,up=S.altBug>=S.alt;
 return clamp(p,up?0:-11.5,up?12.5:0); }
function fdCommands(){ const m=measured("fd"); if(m)return m; let rollCmd=0,pitchCmd=S.pitch; const a=S.afcs;
 if(a.rollCoupled==="HDG") rollCmd=hdgToGo()*0.8;
 else if(["GPS","VOR1","VOR2","LOC1","LOC2","BC"].includes(a.rollCoupled))
  // steer toward the needle: dev + (course right) => right bank
  rollCmd=a.rollCoupled==="GPS"?gpsSteerRoll():
   navSteer(a.rollCoupled==="BC");
 else if(a.rollCoupled==="ROL") rollCmd=a.rollRef??0;
 else if(a.rollCoupled==="GA") rollCmd=0; // GA: wings level [guide sec.7]
 {const m=bankLimit();rollCmd=clamp(rollCmd,-m,m);}
 // ALTV rounds out from the path, 12 seconds of it: 50 ft and level at the waypoint [guide p. 475; the 12 s I]
 // ALTS the same, from the rate it was captured at, and ALT what is left of it
 const toAlt=(down,up)=>{const v=clamp(5*(a.altRef-S.alt),-down,up);return clamp(Math.atan2(v/101.27,Math.max(S.tas,30))*180/Math.PI+(v-S.vs)*0.002,-11.5,12.5);};
 if(a.pitchCoupled==="ALTV")pitchCmd=toAlt(3000,500);
 else if(a.pitchCoupled==="ALTS")pitchCmd=toAlt(a.altRate||500,a.altRate||500);
 else if(a.pitchCoupled==="ALT")pitchCmd=toAlt(500,500);
 else if(a.pitchCoupled==="VS") pitchCmd=clamp(Math.atan2(a.vsRef/101.27,Math.max(S.tas,30))*180/Math.PI+(a.vsRef-S.vs)*0.002,-11.5,12.5);
 else if(a.pitchCoupled==="FLC") pitchCmd=flcPitch();
 else if(a.pitchCoupled==="VPTH"){const vc=vnvCalc();
  // Track the path: FPA vertical speed plus a deviation correction,
  // capped at the 500 fpm re-establish rate the guide quotes for a
  // baro change moving the path [guide 7.3; correction gain I].
  const vsCmd=vc?Math.min(vc.vsTgt-clamp(vc.vdev,-1000,1000)*0.5,0):0; // without commanding a climb
  pitchCmd=vc?clamp(Math.atan2(vsCmd/101.27,Math.max(S.tas,30))*180/Math.PI+(vsCmd-S.vs)*0.002,-11.5,vsCmd<0||S.vs<0?12.5:0):S.pitch;}
 else if(a.pitchCoupled==="GS"||a.pitchCoupled==="GP"){const v=vertDev();
  pitchCmd=v?clamp(pathPitch()-v.dev*6,-11.5,12.5):S.pitch;} // VS=sin(pitch)*TAS in this model, dev+ = above => pitch down
 else if(a.pitchCoupled==="PIT") pitchCmd=a.pitRef??S.pitch;
 else if(a.pitchCoupled==="GA") pitchCmd=7; // GA: 7-degree pitch-up [guide sec.7]
 if(["ALT","ALTS","ALTV","VS","FLC","VPTH","GS","GP"].includes(a.pitchCoupled))
  pitchCmd-=flapPitchOffset(); // same flight path, flap attitude
 if(a.cws){ // CWS held: bars sync to the hand-flown attitude, pitch
  // except in GS/GP/VPTH, roll only in Roll Hold [guide sec.7]
  if(!["GS","GP","VPTH"].includes(a.pitchCoupled))pitchCmd=S.pitch;
  if(a.rollCoupled==="ROL")rollCmd=S.roll; }
 if(a.rollLost)rollCmd=0; // signal lost: wings level [guide p443]
 return{pitchCmd:clamp(pitchCmd,-15,20),rollCmd:clamp(rollCmd,-25,25)}; }
// GFC700 AFCS [guide]. No WINGS mode. HDG toggles HDG/ROL. NAV/APR arm
// without disturbing the coupled roll mode; capture is continuous in
// stepSim (deviation + intercept criteria), not on keypress.
function afcsPress(k){ fdRefs(); afcsKey(k); fdRefs(); hdgWayStep(); }
function afcsKey(k){ const a=S.afcs;
 // Inoperative FD/AP cannot be resurrected from the bezel [sec.7.1/AFMS];
 // air-data pitch keys are dead with the ADC, HDG with heading invalid.
 if(fdInop()&&["FD","HDG","NAV","APR","BC","ALT","VS","FLC","VNV","UP","DN"].includes(k))return;
 if(failOn("adc")&&["ALT","VS","FLC"].includes(k))return;
 if((failOn("magnetometer")||failOn("ahrs"))&&k==="HDG")return;
 // The key turns the flight director on, if there is something for it to fly [guide Table 7-1]
 if(!a.fd&&(["NAV","APR"].includes(k)&&!navSignal(cdiLabel())||k==="BC"&&!(cdiLabel().startsWith("LOC")&&navSignal(cdiLabel()))||k==="VNV"&&!(S.vnv.active&&vnvConstraint())))return;
 if(["HDG","NAV","APR","BC","ALT","VS","FLC","VNV"].includes(k)&&!a.fd){a.fd=true;
  if(!a.rollCoupled)a.rollCoupled="ROL"; if(!a.pitchCoupled)a.pitchCoupled="PIT";} // mode key activates FD [guide]
 if(["HDG","NAV","APR","BC","FD"].includes(k))a.rollAuto="";
 if(["ALT","VS","FLC","VNV","FD"].includes(k))a.pitchAuto="";
 if(["HDG","NAV","APR","BC","FD"].includes(k))a.rollLost=""; // a mode key stops the flashing [guide p443]
 if(["ALT","VS","FLC","VNV","APR","FD"].includes(k))a.pitchLost="";
 if(k==="FD"){ if(!a.fd){a.fd=true;if(!a.pitchCoupled)a.pitchCoupled="PIT";if(!a.rollCoupled)a.rollCoupled="ROL";}
  else if(!a.ap){a.fd=false;a.pitchCoupled="";a.rollCoupled="";a.pitchArmed="";a.pitchArmedV="";a.pitchArmed2="";a.rollArmed="";} }
 else if(k==="AP"){ // engage refused while AP inoperative, and after an
  // MFD loss it cannot be re-engaged [AFMS]; disconnect always works
  if(!a.ap&&(apInop()||failOn("mfdDisplay")))return;
  if(a.ap)apOff(false); else{a.ap=a.fd=true;a.apDiscUntil=0;a.apAuto=false; // defaults ROL/PIT when no mode selected [guide]
   if(!a.rollCoupled)a.rollCoupled="ROL"; if(!a.pitchCoupled)a.pitchCoupled="PIT";} }
 // YD: manual only, never auto-engaged with AP [flagged: club 182T has no
 // YD/KAP140 per DECISIONS, but Guy kept GFC700 scope, so YD stays manual]
 else if(k==="YD"){ if(!a.yd&&["ahrs","gia1","gia2","afcsPitch","afcsRoll"].some(failOn))return; a.yd=!a.yd; }
 else if(k==="GA"){ gaPress(); }
 else if(k==="AP DISC"){ apDiscPress(); }
 else if(k==="HDG"){ a.rollCoupled=a.rollCoupled==="HDG"?"ROL":"HDG"; a.rollArmed=""; } // from GA roll, HDG replaces wings-level; GA pitch stays [guide]
 else if(k==="NAV"){ if(["GPS","VOR1","VOR2","LOC1","LOC2","BC"].includes(a.rollCoupled)&&!a.rollArmed){a.rollCoupled="ROL";a.apr=false;}
  else {a.rollArmed=a.rollArmed?"":cdiLabel();a.apr=false;if(a.rollCoupled==="GA")a.rollCoupled="ROL";} } // NAV may arm; capture needs signal
 else if(k==="APR"){ const L=aprLoaded(),src=cdiLabel();
  const loc=src==="GPS"&&L&&L.freq&&isLocFreq(+L.freq)?S.nav.findIndex(n=>Math.abs(n.a-L.freq)<0.005):-1,lab=loc>=0?"LOC"+(loc+1):src; // a loaded ILS or LOC, tuned: armed ahead of the CDI [guide p. 465]
  if(a.pitchArmed2||a.rollArmed&&a.apr){a.rollArmed=a.pitchArmed2="";a.apr=false;
   if(["GS","GP"].includes(a.pitchCoupled))a.pitchCoupled="PIT";} // second press disarms [guide p. 465]
  else if(lab==="GPS"){ if(L&&L.service&&navSignal("GPS")){a.apr=true;
   if(a.rollCoupled!=="GPS")a.rollArmed="GPS"; if(["LPV","L/VNAV","LNAV+V"].includes(aprService(L)))a.pitchArmed2="GP";} // GP only with vertical guidance and valid GPS
   else if(navSignal(lab)){a.apr=true; if(a.rollCoupled!==lab)a.rollArmed=lab;} }
  else if(navSignal(lab)){a.apr=true; if(a.rollCoupled!==lab)a.rollArmed=lab;
   const o=lab.startsWith("LOC")&&locOf(lab);
   if(o&&o.ils&&!failOn("gs"+(navIdx(lab)+1)))a.pitchArmed2="GS";} } // GS only ILS, and only with that GS receiver alive
 else if(k==="BC"){ if(a.rollCoupled==="BC"){a.rollCoupled="ROL";a.rollArmed="";}
  else if(cdiLabel().startsWith("LOC")&&navSignal(cdiLabel()))a.rollArmed=a.rollArmed==="BC"?"":"BC"; } // BC needs valid LOC
 else if(k==="ALT"||k==="VS"||k==="FLC"){
  // Another pitch mode key while VPTH is active: VPTH reverts to armed
  // for profile re-capture (non-path descent) [guide 7.3].
  if(a.pitchCoupled==="VPTH"){a.pitchArmed="VPTH";S.vnv.ack=false;S.vnv.immediate=false;
   S.vnv.nonPathAt=S.time;const vc=vnvCalc();S.vnv.nonPathDev=vc?Math.abs(vc.vdev):0;}
  if(k==="ALT"){ if(a.pitchCoupled==="ALT")a.pitchCoupled="PIT";
   else {a.pitchCoupled="ALT"; a.altRef=Math.round(S.alt/10)*10;} } // holds the present altitude, nearest 10 ft [guide p447]
  else if(k==="VS"){ if(a.pitchCoupled==="VS")a.pitchCoupled="PIT";
   else {a.pitchCoupled="VS"; a.vsRef=clamp(Math.round(S.vs/100)*100,-2000,1500);} } // ALT/VPTH stays armed for capture
  else { if(a.pitchCoupled==="FLC")a.pitchCoupled="PIT";
   else {a.pitchCoupled="FLC"; S.iasBug=clamp(Math.round(S.ias),80,200);} } } // FLC syncs current IAS [guide]
 else if(k==="VNV"){
  if(a.pitchCoupled==="VPTH"){a.pitchCoupled="PIT";a.pitRef=S.pitch;a.pitchArmed="";a.pitchArmedV="";S.vnv.ack=S.vnv.coupled=false;}
  else if(a.pitchArmed==="VPTH"){
   const vc=vnvCalc(),ackWindow=vc&&vc.timeToTod<=5/60;
   // Pressing VNV within 5 min of interception acknowledges the descent;
   // a second press after a non-path descent re-arms for immediate
   // re-capture. Otherwise the press deselects VPTH [guide 7.3].
   if(S.vnv.nonPathAt&&S.vnv.ack&&!S.vnv.immediate)S.vnv.immediate=true;
   else if(!S.vnv.ack&&ackWindow)S.vnv.ack=true; // on a step too, where it is not needed: pressed out of habit it doesn't turn VPTH off
   else {a.pitchArmed="";a.pitchArmedV="";S.vnv.ack=S.vnv.coupled=false;S.vnv.immediate=false;} }
  else if(vnvArmable()){vnvArm();S.vnv.immediate=false;}
  // No valid VNV flight plan / GPS source / enabled guidance: the key
  // does not arm VPTH [guide Table 7-2 note, 7.3 conditions].
 }
 else if(k==="UP"||k==="DN"){ noseAdjust(k==="UP"?1:-1); } // NOSE UP/DN bezel labels
 if(["HDG","NAV","BC"].includes(k))pathAlone();
 armAlts();
}
// The glideslope is flown with the localizer and the glidepath with GPS: without them it goes, armed or active, as when
// the source is changed [guide p. 465; for the other roll modes I]
function pathAlone(){ const a=S.afcs,on=k=>k==="GS"?/^LOC/:/^GPS/;
 if(["GS","GP"].includes(a.pitchCoupled)&&!on(a.pitchCoupled).test(a.rollCoupled))a.pitchCoupled="PIT";
 if(a.pitchArmed2&&![a.rollCoupled,a.rollArmed].some(m=>on(a.pitchArmed2).test(m)&&(a.apr||m!==a.rollCoupled)))a.pitchArmed2="";
 if(a.apr&&!/^(GPS|VOR|LOC)/.test(a.rollArmed||a.rollCoupled))a.apr=false; }
// ALTS is armed whenever PIT/VS/FLC is active [guide Table 7-2]. Under
// VPTH the capture armed is ALTV, or ALTS when the Selected Altitude is
// to be captured instead (it lies between the aircraft and the VNV
// Target Altitude; the Selected Altitude takes precedence) [guide 7.3].
// altLeft: just left the Selected Altitude, no recapture until 50 ft away.
function vnvCaptureArmed(){
 if(!S.vnv.active||!vnvConstraint())return "";
 return S.altBug>S.vnv.alt&&S.altBug<S.alt-25?"ALTS":"ALTV"; } // 25 ft of hysteresis: turbulence must not flicker the annunciation
function armAlts(){ const a=S.afcs,on=["PIT","VS","FLC","GA"].includes(a.pitchCoupled)&&!failOn("adc");
 if(failOn("adc")){ // no air data: no ALTS/ALTV capture to arm [AFMS]
  if(["ALTS","ALTV"].includes(a.pitchArmed))a.pitchArmed="";
  if(["ALTS","ALTV"].includes(a.pitchArmedV))a.pitchArmedV="";}
 if(a.pitchCoupled==="VPTH"||a.pitchArmed==="VPTH"){
  a.pitchArmedV=failOn("adc")?"":vnvCaptureArmed();
  if(a.pitchCoupled==="VPTH"&&a.pitchArmed!=="VPTH")a.pitchArmed="";
  return on&&a.pitchArmedV==="ALTS"; } // non-path descent may still capture ALTS
 a.pitchArmedV="";
 if(on){if(a.pitchArmed!=="VPTH")a.pitchArmed="ALTS";}
 else if(["ALTS","ALTV"].includes(a.pitchCoupled))a.pitchArmed="ALT"; // capturing arms ALT [guide p446]
 else if(["ALT","ALTS"].includes(a.pitchArmed))a.pitchArmed="";
 return on; }
// NOSE UP/DN adjusts the active pitch reference, clamped [guide increments
// VS 100 fpm / FLC 1 kt / PIT 0.5deg approx - flagged U exact steps]
function noseAdjust(d){ const a=S.afcs;
 if(a.pitchCoupled==="GA"){ // modifying GA pitch reverts to Pitch/Roll Hold [guide sec.7]
  a.pitchCoupled="PIT"; a.pitRef=S.pitch; if(a.rollCoupled==="GA")a.rollCoupled="ROL"; }
 else if(a.pitchCoupled==="VS")a.vsRef=clamp(a.vsRef+d*100,-2000,1500);
 else if(a.pitchCoupled==="FLC")S.iasBug=clamp(S.iasBug-d,80,200); // NOSE UP = slower ref, NOSE DN = faster [guide]
 else if(a.pitchCoupled==="PIT"){a.pitRef=clamp((a.pitRef??S.pitch)+d*0.5,-15,20);} } // other modes: NOSE does nothing [guide]
// --- Yoke / throttle AFCS switches [guide sec.7, Additional AFCS
// Controls]: GA switch (panel above throttle), CWS button and red
// AP DISC switch (pilot control wheel). Not GDU bezel keys.
function gaPress(){ const a=S.afcs,wasAp=a.ap;
 if(wasAp)apOff(false); // [guide p481]
 S.trimIas=Math.min(S.trimIas??99,acft().speeds.vy); // trimmed for the climb, not the descent speed it ballooned to
 a.fd=true; a.cws=false;
 a.rollCoupled="GA"; a.pitchCoupled="GA"; // wings level, 7-degree pitch-up, both fields annunciate GA
 // No autothrottle, and no invisible pilot: climb power and the flap
 // retraction are the pilot's, as on the real unit.
 a.rollArmed=""; a.pitchArmed2=""; a.apr=false; // armed modes cancelled; ALTS re-arms below
 a.rollLost=""; a.pitchLost=""; a.rollAuto=""; a.pitchAuto="";
 const L=aprLoaded(),lab=cdiLabel();
 // Missed approach activates with an approach loaded and GPS selected,
 // or VOR/LOC selected with a valid frequency tuned [guide sec.7].
 const locTuned=lab.startsWith("LOC")&&L&&(!L.freq||
  Math.abs(+L.freq-S.nav[lab.endsWith("2")?1:0].a)<0.005);
 if(L&&L.missed.length&&(lab==="GPS"||locTuned||navSignal(lab))){
  if(lab.startsWith("LOC"))setCdi("GPS"); // ILS/LOC: CDI switches to GPS [guide p481]
  procMissed(); }
 if(fdInop()){a.fd=false;a.rollCoupled=a.pitchCoupled="";} // missed still
  // activates, but there is no FD to annunciate GA/GA [sec.7.1/AFMS]
 armAlts(); return true; }
function apDiscPress(){ const a=S.afcs;
 if(a.ap){ apOff(false); return true; }
 if(apAlert()){ a.apDiscUntil=0; a.apAuto=false; return true; } // acknowledged [guide p. 468]
 return false; }
// The autopilot goes off, by hand or by itself: AP flashes yellow for 5 seconds,
// or red until AP DISC is pressed [guide p. 468; AFMS 190-00492-10 p. 7-5]. The
// flight director is left as it is.
function apOff(auto){ const a=S.afcs; a.ap=a.cws=false; a.apAuto=auto; a.apDiscUntil=S.time+5;
 if(!auto)tone("ap-disconnect",2); // two seconds [guide p.378]; automatic sounds until acked (channel)
 if(S.ias>40)S.trimIas=S.ias; } // trimmed at the speed it was flying
const apAlert=()=>{const a=S.afcs;return a.ap?"":a.apAuto?"auto":a.apDiscUntil&&S.time<a.apDiscUntil?"manual":"";};
// CWS is momentary: hold to hand-fly with the AP still engaged
// (servos released, white CWS replaces AP), release to re-engage.
// New references on release in PIT/ROL/ALT/VS/FLC; HDG/NAV/APR/BC
// and VPTH/GS/GP return to the previous reference [guide sec.7].
function cwsPress(held){ const a=S.afcs;
 // By hand too: it turns the flight director on, and the bars follow the airplane while it is held [guide p. 440, Table 7-1]
 if(held){ if(a.cws||fdInop())return false; if(!a.fd)Object.assign(a,{fd:true,rollCoupled:"ROL",pitchCoupled:"PIT"}); a.cws=true; fdRefs(); return true; }
 if(!a.cws)return false; a.cws=false;
 if(a.pitchCoupled==="GA"){ a.pitchCoupled="PIT"; a.pitRef=S.pitch;
  if(a.rollCoupled==="GA")a.rollCoupled="ROL"; } // modifying GA attitude reverts to Pitch/Roll Hold
 else if(a.pitchCoupled==="PIT")a.pitRef=clamp(S.pitch,-15,20);
 else if(a.pitchCoupled==="ALT")a.altRef=Math.round(S.alt/10)*10;
 else if(a.pitchCoupled==="VS")a.vsRef=clamp(Math.round(S.vs/100)*100,-2000,1500);
 else if(a.pitchCoupled==="FLC")S.iasBug=clamp(Math.round(S.ias),80,200);
 fdRefs(); armAlts(); return true; }
// --- Marker beacons [guide p. 74, 121]. How far each is received along the glide path: 600, 300 and 150 m in all
// for outer, middle and inner [ICAO Annex 10 vol. I, 3.1.7.3.2], wider with height as its beam does, and twice that
// across. HI SENS doubles it, so it comes earlier [the figure is I].
const MKR={O:[600,1400],M:[300,200],I:[150,100]}; // meters along the glide path, and how high that is there in feet
const navMarkers=()=>NAVD.markers||(typeof FAA_MARKERS==="undefined"?[]:FAA_MARKERS);
const markerCrs=id=>{const l=(NAVD.localizers||(typeof FAA_LOCS==="undefined"?[]:FAA_LOCS)).find(l=>l.apt+" "+l.rwy===id.replace(/ 0/," "));return l?l.t:wrap360(S.trk+S.magvar);}; // that of its localizer
function markerAt(at,alt,sens){ for(const[k,lat,lon,elev,id]of navMarkers()){ const d=distNm(at,{lat,lon})*1852; if(d>3000)continue;
  const[wide,href]=MKR[k],h=alt-elev; if(h<0||h>(sens?10000:5000))continue; const a=(brgTo({lat,lon},at)+S.magvar-markerCrs(id))*Math.PI/180,R=wide/2*clamp(h/href,.4,2)*(sens?2:1);
  if(Math.hypot(d*Math.cos(a)/R,d*Math.sin(a)/(2*R))<=1)return k; } return null; }
function markerCheck(){ const was=S.marker; S.marker=markerAt(S,S.altTrue,S.audio.hiSens); if(S.marker&&S.marker!==was)S.audio.mkrMuted=false; } // each new one is heard
if(typeof globalThis!=="undefined")Object.assign(globalThis,{navMarkers,markerAt,markerCheck});
// --- GMA 1347 audio panel [guide sec.4]. Keys are the panel labels.
// COM3 MIC/COM3/COM 1/2/TEL/AUX are fitted but not used in Cessna
// Nav III aircraft, and PA only on 182T/(T)182T/(J)182T/206H/(T)206H
// [guide p103]: those presses do nothing and return false.
const AUDIO_UNUSED=["COM3 MIC","COM3","COM 1/2","TEL","AUX"];
function audioIcsMode(){ const a=S.audio; // PILOT/COPLT isolation keys [guide sec.4]
 return a.pilotIso&&a.copltIso?"CREW":a.pilotIso?"PILOT":a.copltIso?"COPILOT":"ALL"; }
function audioPress(key){ const a=S.audio;
 if(AUDIO_UNUSED.includes(key))return false;
 if(key==="COM1 MIC"||key==="COM2 MIC"){ const i=key==="COM2 MIC"?1:0;
  a.mic=i+1; a.pa=false; a.comRx=[!i,!!i]; return true; } // transmitter + its receiver alone; the other one is added with its own key [guide p. 102]
 if(key==="COM1"||key==="COM2"){ const i=key==="COM2"?1:0;
  a.comRx[i]=!a.comRx[i]; return true; } // monitor a COM receiver without changing the transmitter
 if(key==="PA"){ if(S.aircraft!=="182T")return false;
  a.pa=!a.pa; if(a.pa)a.mic=0; else if(!a.mic)a.mic=1; return true; } // PA deselects the COM transmitter [guide p103]
 if(key==="SPKR"){ a.spkr=!a.spkr; return true; } // cabin speaker: COM/NAV receiver audio
 if(key==="MKR/MUTE"){ if(a.playBlock){ a.playBlock=0; return true; } // stops clearance playback [guide p103]
  if(a.mkr&&S.marker&&!a.mkrMuted){ a.mkrMuted=true; return true; } // while one is heard: silent till the next one, still lit; pressed again, off [guide p. 121]
  a.mkr=!a.mkr; a.mkrMuted=false; return true; }
 if(key==="HI SENS"){ a.hiSens=!a.hiSens; return true; } // marker receiver sensitivity
 if(key==="DME"){ a.dme=!a.dme; return true; } // optional DME audio
 if(key==="ADF"){ a.adf=!a.adf; return true; } // optional ADF audio
 if(key==="NAV1"||key==="NAV2"){ const i=key==="NAV2"?1:0;
  a.navRx[i]=!a.navRx[i]; return true; } // NAV receiver audio (ident)
 if(key==="MAN SQ"){ a.manSq=!a.manSq; if(!a.manSq)a.knobMode="VOL"; return true; } // manual intercom squelch
 if(key==="PLAY"){ a.playBlock++; return true; } // last recorded COM audio, then each previous block [guide p103]
 if(key==="PILOT"){ a.pilotIso=!a.pilotIso; return true; }
 if(key==="COPLT"){ a.copltIso=!a.copltIso; return true; }
 if(key==="DISPLAY BACKUP"){ S.displayBackup=!S.displayBackup; return true; } // manual reversionary; press again to deactivate
 throw new TypeError("audioPress: unknown audio panel key "+key); }
// Concentric PILOT (small/inner) / PASS (large/outer) knob: intercom
// volume, or squelch threshold when MAN SQ is selected and the knob
// has been pushed to SQ. Push switches VOL/SQ [guide p103].
function audioKnob(dir,outer){ const a=S.audio,who=outer?"pass":"pilot";
 const bag=a.knobMode==="SQ"&&a.manSq?a.icsSq:a.icsVol;
 bag[who]=clamp(bag[who]+dir,0,10); return bag[who]; }
function audioKnobPush(){ const a=S.audio;
 if(!a.manSq){ a.knobMode="VOL"; return false; } // squelch adjustment needs MAN SQ [guide p103]
 a.knobMode=a.knobMode==="VOL"?"SQ":"VOL"; return true; }
// Armed to active by itself: the new mode flashes for 10 s [guide p443]
function autoRoll(m){ const a=S.afcs; a.rollCoupled=a.rollAuto=m; a.rollAutoAt=S.time; }
function autoPitch(m){ const a=S.afcs; a.pitchCoupled=a.pitchAuto=m; a.pitchAutoAt=S.time; }
// Altitude alerting [guide p. 76, Fig 2-36]: NEAR within 1000 ft of the
// Selected Altitude, HELD within 200, LEFT once outside 200 again. Each
// flashes for 5 s as it is passed. A new Selected Altitude starts over: its
// color is right at once, without flashing [U]. Tone passing 1000 ft and
// on leaving +/-200 ft [guide p.76]; the DA40 guide has it at 200 ft [U].
function altitudeAlert(){ const al=S.altAlert,off=Math.abs(S.altBug-S.alt);
 const now=off<=200?"HELD":off<=1000?"NEAR":"";
 if(al.bug!==S.altBug){al.bug=S.altBug;al.phase=now;al.at=-9;return;}
 const next=now==="HELD"?"HELD":["HELD","LEFT"].includes(al.phase)?"LEFT":now;
 if(next!==al.phase){ const was=al.phase; al.phase=next;al.at=next?S.time:-9;
  if(S.aircraft==="DA40"?next==="HELD"&&was==="NEAR":next==="NEAR"&&!was||next==="LEFT")
   tone("alt-alert"); } }
function afcsCapture(){ const a=S.afcs;
 // CDI source changed away from coupled/armed source: revert ROL, drop vertical [guide]
 const lab=cdiLabel();
 // GPS coupled with LOC armed (APR pressed before the auto-switch, or NAV
 // at the switch): GPS keeps steering until LOC capture, GS stays armed
 // [guide pp. 372, 375, 462]. Any other source change reverts as below.
 const gpsToLoc=a.rollCoupled==="GPS"&&(a.rollArmed===lab||a.rollArmed==="BC")&&lab.startsWith("LOC"); // in the backcourse direction on such an approach [I]
 // Another VOR tuned while tracking one: wings level, VOR armed for the new one [guide p. 462]
 {const f=/^VOR/.test(a.rollCoupled)?S.nav[navIdx(a.rollCoupled)].a:null;
  if(f!=null&&a.vorOn!=null&&f!==a.vorOn&&a.rollCoupled===lab&&navSignal(lab)){a.rollArmed=a.rollCoupled;a.rollCoupled="ROL";a.rollLevel=true;a.vorOn=null;}
  else a.vorOn=f;}
 if(/^(GPS|VOR|LOC)/.test(a.rollCoupled)&&a.rollCoupled!==lab&&!gpsToLoc){
  a.rollLost=a.rollCoupled;a.rollLostAt=S.time;a.rollCoupled="ROL";
  if(["GS","GP"].includes(a.pitchCoupled))a.pitchCoupled="PIT"; a.pitchArmed2="";}
 if(a.rollArmed&&a.rollArmed!=="BC"&&a.rollArmed!==lab&&!(a.rollArmed.startsWith("LOC")&&aprLoaded())){a.rollArmed="";a.pitchArmed2="";} // LOC+GS may arm while GPS CDI [guide]
 if(a.rollCoupled!==a.rollAuto||S.time-a.rollAutoAt>=10)a.rollAuto="";
 if(a.pitchCoupled!==a.pitchAuto||S.time-a.pitchAutoAt>=10)a.pitchAuto="";
 // Data lost: back to ROL (wings level) / PIT, lost mode flashes up to 10 s [guide p443]
 if(/^(GPS|VOR|LOC|BC)/.test(a.rollCoupled)&&!navSignal(a.rollCoupled)){
  a.rollLost=a.rollCoupled;a.rollLostAt=S.time;a.rollCoupled="ROL";}
 if(["GS","GP"].includes(a.pitchCoupled)&&vertDev()?.kind!==a.pitchCoupled){
  a.pitchLost=a.pitchCoupled;a.pitchLostAt=S.time;a.pitchCoupled="PIT";}
 if(a.rollCoupled!=="ROL"||S.time-a.rollLostAt>=10)a.rollLost="";
 if(a.pitchCoupled!=="PIT"||S.time-a.pitchLostAt>=10)a.pitchLost="";
 // Armed modes whose data has failed do not stay annunciated white
 // forever [guide p443 loss of data, applied to the armed field I]:
 // LOC/VOR/GPS arm with an invalid source, GS arm with that receiver's
 // GS failed, GP arm with GPS invalid.
 const armedDead=a.rollArmed==="GPS"?!gpsNav():/^(LOC|VOR)[12]$/.test(a.rollArmed)&&
   navLost(+a.rollArmed[3]);
  // (a NAV arm merely awaiting a signal stays armed [guide p443])
 if(armedDead){
  a.rollArmed="";if(a.pitchArmed2==="GS")a.pitchArmed2="";a.apr=false;}
 if(a.pitchArmed2==="GS"){const m=/^LOC([12])$/.exec(a.rollCoupled)||
   /^LOC([12])$/.exec(a.rollArmed)||/^LOC([12])$/.exec(lab);
  if(m&&failOn("gs"+m[1]))a.pitchArmed2="";}
 if(a.pitchArmed2==="GP"&&(!gpsNav()||aprDown(aprLoaded())))a.pitchArmed2="";
 // Roll capture gates [guide behaviour; LOC factor E gains-afcs]:
 // GPS roll-steering captures on XTK (DTO leg origin = aircraft, XTK~0,
 // so NAV after DTO captures immediately and turns to DTK — Guy bug was
 // intercept<60 gate leaving GPS armed/grey with fix behind the nose).
 const src=cdiLabel(),live=a.rollArmed===src||a.rollArmed==="BC"&&src.startsWith("LOC"); // armed ahead of the switch to LOC: waits for it
 if(a.rollArmed&&live&&navSignal(a.rollArmed)){ const dev=Math.abs(cdiDev()),bc=a.rollArmed==="BC";
  const off=Math.abs(angDiff(src==="GPS"?dtkLeg():S.crs+(bc?180:0),S.trk));
  // Less than one dot, half the scale [guide p. 462]; no localizer beyond 105 degrees [p. 465]
  if(src==="GPS"?dev<0.5:dev<0.5&&off<(src.startsWith("LOC")?105:120)){ autoRoll(a.rollArmed); a.rollArmed=""; } }
 // Upon reaching the path [guide p. 455, 457]: from below it is all but centered, from above within half the scale [I]
 if(a.pitchArmed2){ const v=vertDev();
  if(v&&v.kind===a.pitchArmed2&&v.dev>-0.08&&v.dev<0.5&&Math.abs(cdiDev())<1&&a.rollCoupled===cdiLabel()){
   autoPitch(a.pitchArmed2); a.pitchArmed2=""; } }
 // VNV [guide 7.3]: VPTH capture at the descent path, ALTV/ALTS capture
 // under it, reversion to PIT on invalid/discontinuous deviation.
 {const vc=vnvCalc(),nearV=Math.max(100,Math.abs(S.vs)/5),altvNear=()=>a.pitchArmedV==="ALTV"&&S.vs<0&&S.alt-S.vnv.alt<=nearV&&S.alt>S.vnv.alt-50;
  const altvCapture=()=>{if(a.pitchCoupled!=="VPTH")Object.assign(S.vnv,{on:{...vnvTarget(),own:S.vnv.set&&!S.vnv.plan},coupled:true,nonPathAt:0});autoPitch("ALTV");a.altRef=S.vnv.alt;a.pitchArmed="ALT";a.pitchArmedV="";};
  if(S.vnv.nonPathAt&&vc)S.vnv.nonPathDev=Math.max(S.vnv.nonPathDev,Math.abs(vc.vdev));
  if(a.pitchCoupled==="VPTH"){
   const disc=vc&&S.vnv.prevVdev!=null&&Math.abs(vc.vdev-S.vnv.prevVdev)>200&&Math.abs(vc.vdev)>200;
   const over=vc&&Math.abs(vc.vdev)>200&&S.ias>acft().asi.yellow[1]; // overspeed [Vne]
   if(!vnvArmable()||!vc||!vc.valid||disc||over){ // revert PIT, VPTH + capture re-arm
    a.pitchCoupled="PIT";a.pitRef=S.pitch;S.vnv.ack=false;S.vnv.immediate=false;
    S.vnv.nonPathAt=S.time;S.vnv.nonPathDev=vc?Math.abs(vc.vdev):0; // re-capture gated as non-path [I]
    if(S.vnv.active)a.pitchArmed="VPTH"; } }
  if(vc)S.vnv.prevVdev=vc.vdev;
  // At the path, from level flight or a descent under it, or down to it from above:
  // within 100 ft [U]. Farther above it stays armed: the path is not intercepted yet [guide p. 451].
  const past=a.pitchCoupled==="ALTV"&&a.altRef!==S.vnv.alt; // leveling at an altitude whose waypoint is behind: the next path comes first
  if((a.pitchArmed==="VPTH"||past)&&vc&&vc.valid&&vnvArmable()&&S.vnv.alt<=S.alt+250&&vc.distToTod<=0&&(S.vnv.immediate||vc.vdev<=100)
     &&!["VPTH","GS","GP"].includes(a.pitchCoupled)&&(a.pitchCoupled!=="ALTV"||past)&&(a.pitchCoupled!=="ALTS"||S.vnv.immediate)){ // not out of a level-off at the Selected Altitude: that comes first
   // From Altitude Hold a descent armed more than 5 minutes ahead has to be
   // acknowledged [p. 475], and the Selected Altitude is at least 75 ft below the
   // aircraft, or VPTH stays armed and the descent is not captured [guide 7.3].
   const fromAlt=["ALT","ALTS","ALTV"].includes(a.pitchCoupled);
   const ackOk=!fromAlt||(vnvAcked()&&S.altBug<=S.alt-75);
   // Non-path re-capture: 10 s elapsed, deviation exceeded 250 ft and
   // is now under 200 ft (or VNV pressed twice for immediate) [guide].
   const reOk=S.vnv.immediate||!S.vnv.nonPathAt||
    (S.time-S.vnv.nonPathAt>=10&&S.vnv.nonPathDev>250&&Math.abs(vc.vdev)<200);
   if(ackOk&&reOk&&vc.altDiff>0){S.vnv.on={...vnvTarget(),own:S.vnv.set&&!S.vnv.plan};autoPitch("VPTH");a.pitchArmed="";S.vnv.coupled=true;
    S.vnv.nonPathAt=0;S.vnv.immediate=false;} }
  if(a.pitchCoupled==="VPTH"&&vc){
   if(a.pitchArmedV==="ALTS"&&S.vs<0&&S.alt>S.altBug&&S.alt-S.altBug<=nearV){
    autoPitch("ALTS");a.altRef=S.altBug;a.altFrom=-1;a.altRate=Math.max(Math.abs(S.vs),100);
    vnvArm();a.pitchArmedV=""; } // selected altitude first
   else if(altvNear())altvCapture(); }
  // Also in a descent off the path, ahead of it [guide p. 453, 454, 474]
  else if(["VS","FLC","PIT"].includes(a.pitchCoupled)&&a.pitchArmed==="VPTH"&&vc&&!vc.lost&&vnvArmable()&&altvNear())altvCapture();
  if(a.pitchCoupled==="ALTV"&&Math.abs(S.alt-a.altRef)<=50){
   autoPitch("ALT");vnvAdvance(); } } // ALT at 50 ft [guide]
 // Selected Altitude, INDICATED: ALTS as it comes near, ALT at 50 ft [guide
 // p446, Fig 7-6]. How near is not in the guide: here a fifth of the
 // vertical speed, 100 ft at least [U].
 const off=S.altBug-S.alt,near=Math.max(100,Math.abs(S.vs)/5);
 if(a.wasAlt&&a.altRef===S.altBug)a.altLeft=true;
 if(Math.abs(off)>=near)a.altLeft=false;
 if(armAlts()&&Math.abs(off)<near&&off*S.vs>0&&!a.altLeft
    &&a.pitchCoupled!=="VPTH"){autoPitch("ALTS");a.altRef=S.altBug;a.altFrom=Math.sign(off);a.altRate=Math.max(Math.abs(S.vs),100);
    if(a.pitchArmed==="VPTH")vnvArm();}
 if(a.pitchCoupled==="ALTS"&&(a.altRef-S.alt)*a.altFrom<=50)autoPitch("ALT");
 armAlts();
 a.wasAlt=["ALT","ALTS"].includes(a.pitchCoupled);
}
// Hand flight, AP off: a trimmed airplane, not a pilot. Wings level
// and the pitch that holds the trim speed at this power, so the
// throttle climbs and descends it and the bugs and the flight plan
// steer nothing until a mode is coupled and the AP engaged. The
// trim speed is the speed it was trimmed at: set by a slew, by
// disconnecting, and by letting go of the elevator.
function handCommands(){
 const trimTas=(S.trimIas??105)/Math.sqrt(Math.max(densityRatio(),0.2));
 const pitchCmd=clamp(Math.asin(clamp((engineState().tas-trimTas)/climbCost(),-0.2,0.5))*180/Math.PI
  +(S.ias-(S.trimIas??105))*0.4-flapPitchOffset(),-15,15);
 return{pitchCmd,rollCmd:0,pitchLag:0.8,rollLag:1.4}; }
// Toward the course at 45 degrees at most [guide p. 462], and onto it as quickly as this speed can without weaving:
// three times slower than the airplane takes up a new track [I]
const onCourse=()=>clamp(1.05e6/Math.max(S.gs,60)**2,40,120); // degrees a mile
const steerTo=(crs,off,bank=25,k=onCourse())=>clamp(angDiff(crs-clamp(off*k,-45,45),S.trk)*0.8,-bank,bank);
function gpsSteerRoll(){ const d=activeDest(); if(!d)return 0;
 if(S.hold&&S.hold.active)return holdSteer(d);
 if(S.obs)return steerTo(S.crs,-cdiDev()*cdiFullScale());
 if(hdgLeg()){ let t=angDiff(d.crs,S.hdg); // the way the procedure turns, until the heading is near
  if(Math.abs(t)<5)d.near=true; else if(d.turn&&!d.near)t+=d.turn==="R"&&t<0?360:d.turn==="L"&&t>0?-360:0; return clamp(t*0.8,-25,25); }
 const T=dtoOnTurn(); if(T)return clamp((T.turning?T.way*stdBank():0)+angDiff(T.dir-clamp(T.off*onCourse(),-45,45),S.trk)*0.8,-25,25);
 const t=turnAhead(); if(t&&t.left<=0)return steerTo(t.arc?arcCrs(t.arc,S):t.crs,t.arc?arcOff(t.arc,S):xtkFrom(d,t.next),20,40); // rounds the corner
 const A=arcNow(); return A?clamp(steerTo(dtkLeg(),xtkNm())+A.s*Math.atan(S.gs*S.gs/(11.26*A.nm*6076))*180/Math.PI,-25,25):steerTo(dtkLeg(),xtkNm()); } // with the bank that the arc takes
// The turn at the next waypoint, flown at some 15 degrees of bank [guide p. 629]:
// its course, and how far (NM) and how long (s) until it begins.
// The turn at w from a to b, by the airplane's speed: where it begins and its points [guide Table 5-7]
function turnArc(a,w,b){ const inb=brgTo(w,a)+180,t=angDiff(brgTo(w,b),inb),k=Math.tan(Math.min(Math.abs(t),120)/2*Math.PI/180); if(Math.abs(t)<3||Math.abs(t)>150)return null;
 const v=Math.max(S.gs,60),lead=Math.min(v*v/(11.26*Math.tan(turnBank()*Math.PI/180))/6076*k,distNm(a,w)*.45,distNm(w,b)*.45),r=lead/Math.tan(Math.abs(t)/2*Math.PI/180),s=t>0?1:-1;
 const mid=destPt(destPt(w,inb+180,lead),inb+90*s,r),n=2*Math.max(1,Math.ceil(Math.abs(t)/16)),pts=[]; for(let i=0;i<=n;i++)pts.push(destPt(mid,inb-90*s+t*i/n,r));
 return{lead,pts}; }
// A fly-over waypoint of a procedure: over it first, then the turn [ARINC 424 5.17; AIM 1-1-17]
const flyOver=i=>Object.values(S.proc.loaded).some(L=>L&&((L.p||L).over||[]).includes(S.fpl[i]));
function turnAhead(){ const i=legTo(),a=activeDest(),b=i>=0&&planPt(i+1),L=aprLoaded();
 if(!a||!b||noFix(a)||b.hdg||S.obs||S.proc.susp||holdFor(i)||L&&i>=L.mapIdx&&(i===L.mapIdx||a.kind==="ALT")||distNm(a,b)<0.1)return null;
 const own={lat:S.lat,lon:S.lon},A=arcNow(),arc=legArc(i+1),inb=A?arcCrs(A,a):dtkLeg(),crs=arc?arcCrs(arc,a):brgTo(a,b),turn=angDiff(crs,inb);
 const r=S.gs*S.gs/(11.26*Math.tan(turnBank()*Math.PI/180))/6076,lead=Math.abs(turn)>150||flyOver(i)?0:Math.min(r*Math.tan(Math.min(Math.abs(turn),120)/2*Math.PI/180),distNm(a,b)/2); // back the way it came: over the waypoint first [I], as the map has it
 const dis=distNm(own,a),left=(A&&dis>2?legLeft():dis*Math.cos(angDiff(brgTo(own,a),inb)*Math.PI/180))-lead;
 return{next:b,arc,crs,turn,left,secs:S.gs>20?left/S.gs*3600:Infinity}; }
// Waypoint sequencing: on to the next leg as the airplane crosses the bisector
// of the turn, however far beside the waypoint [guide p. 629]. A direct-to
// outside the plan stays until it is replaced or cancelled [p. 189], and so
// does the last waypoint. OBS and SUSP stop it.
let _seq={};
const legKey=()=>[legTo(),(activeDest()||{}).id,S.directTo,S.proc.vtf].join();
function wptPassed(d,i){ const own={lat:S.lat,lon:S.lon},dis=distNm(own,d),b=i>=0&&planPt(i+1),L=aprLoaded(),A=arcNow(),inb=A?arcCrs(A,d):dtkLeg();
 const half=b&&!(L&&i===L.mapIdx)&&!flyOver(i)&&!noFix(b)&&distNm(d,b)>0.1?clamp(angDiff(crsOut(i),inb)/2,-60,60):0;
 const past=A&&dis>2?arcAngle(A,own,d)>180:dis*Math.cos(angDiff(brgTo(own,d),inb+half)*Math.PI/180)<=0,key=legKey(),was=_seq.key===key&&_seq.ahead;
 _seq={key,ahead:!past}; return dis<0.03||was&&past; }
function sequenceCheck(){ if(noPos())return; if(S.hold&&S.hold.active){holdStep();return;}
 if(S.obs||S.proc.susp)return; const d=activeDest(),i=legTo(),L=aprLoaded(); if(!d)return;
 if(d.kind==="ALT"&&!S.directTo){ // straight ahead until the altitude, then direct to the next fix [guide p. 248]
  if(S.alt>=d.alt){d.lat=S.lat;d.lon=S.lon;if(S.fplActive<S.fpl.length-2)S.fplActive++;gpsCrs();}
  else if(d.hdg)Object.assign(d,destPt(S,d.crs,clamp((d.alt-S.alt)/360,0.5,5)));
  else if(d.by&&wpt(d.by))Object.assign(d,destPt(wpt(d.by),d.crs,alongBy(wpt(d.by),d.crs)+3));
  else if(distNm(S,d)<0.5)Object.assign(d,destPt(d,d.crs,1));
  return; }
 if(d.kind==="INT"&&!S.directTo){ // the heading until the course to the next fix, a turn before it
  const n=wpt(d.by)||planPt(i+1); if(!n)return; const off=xtkFrom(destPt(n,d.to+180,60),n),t=Math.abs(angDiff(d.to,S.trk)),r=S.gs*S.gs/(11.26*Math.tan(15*Math.PI/180))/6076,on=Math.abs(off)<=r*Math.tan(Math.min(t,120)/2*Math.PI/180)+0.03||d.side!=null&&Math.sign(off)!==d.side,along=Math.abs(angDiff(d.to,d.crs))<5||Math.abs(angDiff(S.hdg,d.crs))<10&&(off*Math.sin(angDiff(S.trk,d.to)*Math.PI/180)>0||!d.by&&alongBy(n,d.to)>0); // a heading along the course never meets it, nor a track away from it, nor one that is abeam the fix already: on from here [I]
  d.side=Math.sign(off); if(on||along){Object.assign(d,along?{lat:S.lat,lon:S.lon}:destPt(n,d.to,alongBy(n,d.to)-0.5));nextLeg(i);_seq={key:legKey(),ahead:true};} else if(d.hdg)Object.assign(d,destPt(S,d.crs,clamp(Math.abs(off),1,5)));
  return; }
 if(d.kind==="MAN"&&!S.directTo){ if(d.hdg)Object.assign(d,destPt(S,d.crs,4)); else if(distNm(S,d)<1)Object.assign(d,destPt(d,d.crs,3)); return; } // flown until the pilot ends it
 if(!wptPassed(d,i))return;
 if(i<0){const h=S.hold;if(h&&!h.active&&!h.leaving&&h.idx==null&&h.fix===d.id)enterHold(h);return;} // direct to a waypoint outside the plan, to hold there
 const h=holdFor(i); if(h){enterHold(h);return;}
 if(L&&i===L.mapIdx&&S.proc.active&&!S.proc.missedActive){ // the missed approach waits for the pilot [guide p. 68]
  S.proc.susp=true; S.seqSuspended=true; return; }
 nextLeg(i); }
function nextLeg(i){ const L=aprLoaded();
 if(i>=S.fpl.length-1){S.seqSuspended=true;return;}
 S.fplActive=i; S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; S.proc.vtf=false; S.seqSuspended=false;
 if(L&&i+1>=L.start)S.proc.active=true; // the plan has come to the approach [guide p. 278]
 gpsCrs(); }
// Flight phase [guide p. 65-66]
function flightPhase(L){ const own={lat:S.lat,lon:S.lon},i=legTo(),{DEP,ARR}=S.proc.loaded,d=activeDest();
 const final=L&&finalCourse(),along=a=>Math.abs(angDiff(a,final));
 if(L&&S.proc.missedActive){ if(along(dtkLeg())>5)S.proc.turned=true; return S.proc.turned?"TERM":"MAPR"; } // until it leaves the final approach course
 if(L&&L.service&&onApproach()&&(i>fafIdx()||distNm(own,d)<=2&&along(S.trk)<45&&along(brgTo(own,d))<45))return aprService(L);
 if(DEP&&i===1&&DEP.len>1)return "DPRT";
 const near=(id,nm)=>{const w=wpt(id);return !!w&&distNm(own,w)<=nm;};
 return near(L?L.apt:S.fpl[S.fpl.length-1],31)||near(S.fpl[0],30)||DEP&&i>0&&i<DEP.start+DEP.len||ARR&&i>=ARR.start+(S.directTo?0:1)?"TERM":"ENR"; } // direct to an arrival's first fix too [guide p. 267]

// --- Wing flaps. S.flaps is the selector, snapped to a detent of the
// type (Cessna UP/10/20/FULL, DA40 UP/T/O/LDG); S.flapPos is where the
// surfaces actually are, travelling toward it at the type's transit
// rate [U]. Everything aerodynamic reads flapPos, so drag, lift and
// the stall arrive over the transit, not with the click. A host
// replaying a flight sets both (setState {flaps, flapPos}).
const flapCfg=()=>acft().flaps||null;
const flapPositions=()=>flapCfg()?.positions||[{deg:0,label:"UP",vfe:null,stall:acft().performance.stall}];
const flapFullDeg=()=>flapPositions()[flapPositions().length-1].deg||1;
function flapSnap(deg){ let best=flapPositions()[0];
 for(const q of flapPositions())if(Math.abs(q.deg-deg)<Math.abs(best.deg-deg))best=q;
 return best.deg; }
function setFlaps(deg){ if(!flapCfg()||!Number.isFinite(deg))return false;
 S.flaps=flapSnap(deg); return true; }
function stepFlaps(d){ const pos=flapPositions(),i=pos.findIndex(q=>q.deg===flapSnap(S.flaps??0)),
 j=clamp(i+Math.sign(d),0,pos.length-1); return setFlaps(pos[j].deg); }
// Stall speed (KIAS) at a deflection: between the detents' handbook
// (or [U] intermediate) values, straight-line in degrees.
function flapStall(deg=S.flapPos??0){ const pos=flapPositions();
 if(deg<=0)return pos[0].stall;
 for(let i=1;i<pos.length;i++)if(deg<=pos[i].deg){const a=pos[i-1],b=pos[i];
  return a.stall+(b.stall-a.stall)*(deg-a.deg)/(b.deg-a.deg);}
 return pos[pos.length-1].stall; }
// The Vfe (KIAS) for the deflection there is now: the first detent at
// or beyond it carries the limit (10-20 deg is the 20-deg limit).
function flapVfe(deg=S.flapPos??0){ if(deg<=0.01)return null;
 const q=flapPositions().find(q=>q.deg>=deg-0.01); return q?q.vfe:null; }
// What the flaps are doing to the airplane now. frac is deflection
// over full. Drag: the first notch is mostly lift, the last mostly
// drag, so the flight-path penalty grows as frac^1.6 and with the
// square of speed (parasite drag): cfg.drag of sin at full flap and
// 100 KTAS [U, calibrated so extending full flap at cruise power
// costs a dozen knots or so, an approach needs a handful of
// throttle points more than clean at the same speed, and a
// full-flap climb is a few hundred fpm poorer than clean]. It is
// priced in sin, not power, because the power table's slope at
// cruise speed would make flap drag nearly free at climb speed.
// Lift: a steady vertical-speed offset at the same pitch attitude,
// liftFpm at full flap and 65 KIAS, growing with dynamic pressure
// [U] -- the degree or so lower nose a flap approach is flown at --
// plus, while the surfaces travel, a transient balloon extending
// and sink retracting (in stepSim), the part the pilot feels.
function flapState(){ const cfg=flapCfg(),deg=clamp(S.flapPos??0,0,flapFullDeg()),
  frac=deg/flapFullDeg(),sel=flapSnap(S.flaps??0);
 return{deg,sel,frac,stall:flapStall(deg),vfe:flapVfe(deg),
  travelling:Math.abs(sel-deg)>0.01,overspeed:flapVfe(deg)!=null&&S.ias>flapVfe(deg),
  dragSin:cfg?cfg.drag*Math.pow(frac,1.6)*Math.pow(clamp(S.tas??0,0,170)/100,2):0,
  liftFpm:cfg?cfg.liftFpm*Math.pow(frac,0.8)*Math.pow(clamp(S.ias??0,0,110)/65,2):0}; }
// Degrees of pitch attitude the flap lift is worth at this speed:
// flight-path modes (ALT/VS/GS/FLC) pitch this much
// lower dirty to fly the same path, which is the nose-down attitude
// of a flap approach. Attitude modes (PIT, GA) do not: they hold the
// attitude and the airplane balloons/sinks, as it should.
const flapPitchOffset=()=>Math.asin(clamp(flapState().liftFpm/(Math.max(S.tas,30)*101.27),-0.2,0.2))*180/Math.PI;
function flapStep(h){ const cfg=flapCfg(); if(!cfg)return 0;
 S.flaps=flapSnap(S.flaps??0); S.flapPos=clamp(S.flapPos??0,0,flapFullDeg());
 const d=S.flaps-S.flapPos,move=clamp(d,-cfg.transit*h,cfg.transit*h);
 S.flapPos+=move; return h?move/h:0; } // deg/s, + extending

// --- Propeller lever (blue): selects governed RPM on constant-speed
// types. The governor holds the selected RPM while the throttle can
// reach it; below that RPM follows the throttle [synthetic available-
// RPM curve U]. TAS/FF shift a little with selected RPM about the
// type's default setting, where the handbook table was taken.
function propRpmSel(){ if(!hasLever("prop"))return null;
 const[lo,hi]=acft().propRpm; return lo+clamp(S.prop??1,0,1)*(hi-lo); }
function propRpm(lvl){ const sel=propRpmSel(); if(sel==null)return lvl.rpm;
 const hi=acft().propRpm[1],avail=Math.min(hi,1000+S.throttle*3200);
 return Math.min(sel,avail); }
function propFactor(k){ if(!hasLever("prop"))return 1;
 const[lo,hi]=acft().propRpm,def=lo+(acft().propDefault??1)*(hi-lo);
 return 1+k*(propRpmSel()-def)/hi; }
// --- Lean assist [DA40 Pilot's Guide 190-00592-07 sec.3.3; Cessna
// 190-00498-08 sec.3.2]. S.mixture is the mixture lever, 1 = full
// rich; Shift+Left/Right in the web chrome. Each cylinder peaks at
// its own mixture setting, so a sweep peaks them in turn: EGT rises
// to that cylinder's peak then falls lean of it, fuel flow falls
// throughout, power falls lean of peak. The spread/curvature are
// synthetic demo values [U] -- the guides give the display and the
// detection, not this engine's numbers. At full rich the EGT/CHT
// read exactly what they read before the lever existed.
const LEAN_PEAK_MIX={4:[0.70,0.66,0.73,0.63],6:[0.71,0.67,0.74,0.64,0.69,0.62]};
const cylSpread=(base,step)=>{const n=acft().cylinders;
 return [...Array(n)].map((_,i)=>base+(i-(n-1)/2)*step+((i*37)%5-2)*step*0.4);};
function leanEgts(){ const m=clamp(S.egtMix??S.mixture??1,0,1),mp=LEAN_PEAK_MIX[acft().cylinders];
 return cylSpread(S.engine.egt,22).map((base,i)=>{
  const d=m-mp[i];return base+1100*(1-mp[i])**2-(d>0?1100:3400)*d*d;}); }
function leanChts(){ const m=clamp(S.egtMix??S.mixture??1,0,1),mp=LEAN_PEAK_MIX[acft().cylinders];
 const g=x=>Math.exp(-(((x)/0.13)**2));
 return cylSpread(S.engine.cht,9).map((base,i)=>
  base+30*(g(m-mp[i]-0.05)-g(1-mp[i]-0.05))-90*Math.max(0,mp[i]-0.08-m)); }
// Mixture response, per type (engineModel in aircraft.js). The
// handbooks agree on the shape: best power rich of peak EGT (DA40
// AFM 4A.3.10: enrich ~100F below peak), best economy at peak,
// roughness lean of peak (AFM best-economy procedure: lean until
// rough, enrich to smooth), and idle cutoff stops the engine --
// well before the lever reaches 0, at mixCutoff. Lever fractions
// for peak/rough/cutoff are synthetic [U]; no handbook gives them.
// At altitude the same lever position is richer (less air), so
// peak/rough/cutoff all arrive at leaner lever positions: the
// POHs' lean-above-5000-ft class of instruction.
const engModel=()=>acft().engineModel||{hp:180,cht:[240,200],mixPeak:0.68,mixRough:0.42,mixCutoff:0.22,mixLag:[1.2,2]};
// Ambient pressure (inHg) at the airplane: the baro setting is the
// sea-level pressure, lapsed to the indicated altitude at the ISA
// rate (1.98 C/1000 ft), with the actual OAT setting the scale
// height -- warm air lapses slower (more pressure left at altitude),
// cold air faster. Hydrostatic ISA: p = baro*(T/T0)^(g/RL), T the
// OAT in kelvin, T0 that temperature lapsed back down to sea level.
// At 29.92 and ISA OAT this is the standard atmosphere (20.6 inHg
// at 10000 ft); a low baro setting lowers it everywhere.
function ambientPressure(altFt=S.alt,baro=S.baro,oatC=S.oat){
 const alt=clamp(altFt??0,-1000,20000),L=0.0019812,
  oat=oatC==null?15-L*alt:clamp(oatC,-60,50),T=oat+273.15;
 return clamp(baro??29.92,28,31)*Math.pow(T/(T+L*alt),5.25588); }
// Manifold pressure from the handbook table value (taken at
// engineModel.mpRefAlt, standard day): at a fixed throttle the
// pressure ratio across the throttle plate is roughly constant, so
// MP scales with ambient -- about 1 inHg/1000 ft at wide-open
// throttle, less at part throttle, and a low baro setting or cold
// air takes it down further. Capped at ambient minus the induction
// loss (mpLoss [U]), plus a trace of ram rise with airspeed: a
// normally-aspirated engine never makes sea-level MP at altitude,
// however far the lever is pushed.
function manifoldPressure(tableMan){
 const c=engModel(),amb=ambientPressure(),
  ref=ambientPressure(c.mpRefAlt??0,29.92,null),
  ram=Math.min(0.3,Math.max(0,S.ias||0)/500)*clamp(S.throttle??0,0,1);
 return Math.min(tableMan*amb/ref,amb-(c.mpLoss??1)+ram); }
// Density ratio sigma: ambient pressure over standard, corrected
// for the actual OAT (warm air is thinner at the same pressure).
// This is what the engine breathes and what the wing feels, so
// power, TAS and IAS all lapse/gain with it together. A low baro
// setting or a warm day lowers sigma at the same indicated
// altitude; cold air raises it.
function densityRatio(altFt=S.alt,baro=S.baro,oatC=S.oat){
 const alt=clamp(altFt??0,-1000,20000),L=0.0019812,
  oat=oatC==null?15-L*alt:clamp(oatC,-60,50);
 return ambientPressure(alt,baro,oat)/29.92*288.15/(oat+273.15); }
// Wide-open-throttle power available, as a fraction of rated: a
// normally-aspirated engine lapses roughly with density ratio,
// less steeply than sigma itself because exhaust back-pressure
// and friction fall too (Gagg-Ferrar form (sigma-k)/(1-k)).
// lapseK is calibrated per type [U] to the handbook cruise rows
// at altitude: 172S fig. 5-8 (77% at 8000 ft, 72% at 10000 ft,
// 2700 RPM), 182T fig. 5-9 (72% at 8000 ft / 21 inHg, 69% at
// 10000 ft / 20 inHg, 2400 RPM), DA40 AFM/spec cruise (75% at
// 6000 ft). No throttle position makes more than this.
function powerAvailable(sigma=densityRatio()){
 const k=engModel().lapseK??0.117;
 return clamp((sigma-k)/(1-k),0,1); }
// Mixture lag: the lever does not act at once. Fuel metering /
// combustion follows it with a first-order lag (mixLag[0] s), and
// the EGT probes lag that again (mixLag[1] s), so a quick pull
// produces a slow exponential EGT/FF/power change, fast at first
// then tailing off -- never a step, never straight-line. S.mixEff
// is the mixture the engine is actually burning; S.egtMix is the
// mixture the EGT indication has caught up with. Time constants
// synthetic [U] per type (engineModel.mixLag): larger engines /
// longer exhausts lag more. Leaning guidance in the handbooks is
// to lean slowly and wait for EGT to stabilise [DA40 AFM 4A.3.10
// best-economy procedure; Cessna POH leaning], which is this lag.
const mixLagStep=h=>{ const[tf,te]=engModel().mixLag||[1.2,4],lever=clamp(S.mixture??1,0,1);
 if(S.mixEff==null)S.mixEff=lever; if(S.egtMix==null)S.egtMix=S.mixEff;
 S.mixEff+=(lever-S.mixEff)*(1-Math.exp(-h/tf));
 S.egtMix+=(S.mixEff-S.egtMix)*(1-Math.exp(-h/te)); };
const mixRichness=()=>clamp(S.mixEff??S.mixture??1,0,1)*(1+Math.max(0,S.altTrue||0)/40000);
const curveAt=(pts,x)=>{ if(x<=pts[0][0])return pts[0][1];
 for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const[a,av]=pts[i-1],[b,bv]=pts[i];
  return av+(bv-av)*(x-a)/(b-a);} return pts[pts.length-1][1]; };
function mixModel(){ const c=engModel(),r=mixRichness(),pk=c.mixPeak;
 const power=curveAt([[c.mixCutoff,0],[c.mixRough,0.55],[pk-0.08,0.88],
  [pk,0.96],[pk+0.07,1],[1.15,1],[1.45,0.88]],r);
 const ff=curveAt([[c.mixCutoff,0],[c.mixRough,0.52],[pk,0.80],
  [pk+0.07,0.88],[1,1],[1.4,1.04]],r);
 return{r,power,ff,rough:r>c.mixCutoff&&r<c.mixRough&&S.throttle>0.15,
  stopped:r<=c.mixCutoff,
  // CHT hottest just rich of peak, cooler rich or lean of it [I]
  chtDelta:28*Math.exp(-(((r-pk-0.03)/0.16)**2))-14}; }
// Propeller: at the same manifold pressure power follows selected
// RPM about the handbook-table setting (propDefault); TAS then
// comes from the POH table at the effective power, so pulling the
// blue lever back costs speed and fuel flow, not just RPM.
const propPowerFactor=()=>{ if(!hasLever("prop"))return 1;
 const[lo,hi]=acft().propRpm,def=lo+(acft().propDefault??1)*(hi-lo);
 return clamp(propRpmSel()/def,0.6,1.1); };
// Effective fraction of rated power and the level TAS for it.
// S.throttle is the lever, not the power: at the table's reference
// altitude (engineModel.perfRefAlt) lever fraction and power
// fraction agree, and above it the same lever makes less power --
// part-throttle power scales with density ratio from the
// reference, so opening the lever further holds MP/power until
// the wide-open-throttle cap (powerAvailable) is reached, past
// which no lever position helps. TAS comes from the POH table at
// the achieved power, corrected for the thinner air above the
// reference altitude: the same power goes faster true, which is
// why WOT TAS is roughly flat to ~8000 ft in the handbooks while
// power and fuel flow fall (182T fig. 5-9: 139 KTAS at both 8000
// and 10000 ft; 172S fig. 5-8: 124 at 8000, 123 at 10000). The
// 0.28 exponent is synthetic [U], between the parasite-drag cube
// root and the induced-drag pull the other way. Cowl flaps: small
// drag penalty [U].
function engineState(){ const mix=mixModel(),c=engModel(),
 sigma=densityRatio(),avail=powerAvailable(sigma),
 sigmaRef=densityRatio(c.perfRefAlt??c.mpRefAlt??0,29.92,null),
 ratio=clamp(sigma/sigmaRef,0,1),
 base=Math.min(clamp(S.throttle??0,0,1)*ratio,avail),
 power=clamp(base*propPowerFactor()*mix.power,0,1),
 tasCorr=sigma<sigmaRef?Math.pow(sigmaRef/sigma,0.28):1,
 // Wing-flap drag, as a level-speed cost at this speed: FLC, the
 // hand climb and the speed slew all see the same drag, and
 // holding an approach speed dirty takes visibly more throttle.
 tas=Math.max(0,levelFlight(power).tas*tasCorr*
  (acft().cowlFlaps?1-0.02*clamp(S.cowlFlaps??0,0,1):1)
  -climbCost()*flapState().dragSin);
 return{mix,power,tas,hp:power*c.hp,avail,sigma,base}; }
// Entering assist (DA40: the LEAN softkey itself [sec.3.3]; Cessna:
// ASSIST on the LEAN strip [sec.3.2]) seeks the hottest cylinder and
// clears any peaks; leaving it removes the markers and delta-peak.
function leanReset(on){ const e=S.engine;e.assist=!!on;
 e.peaks=Array(acft().cylinders).fill(null);e.peakOrder=[];
 e.leanMax=leanEgts();e.leanMaxMix=e.leanMax.map(()=>clamp(S.egtMix??S.mixture??1,0,1));e.leanPeak=null;
 e.cylOwn=false; if(on)hottestCyl(); }
// The cylinder selected: the hottest one, sought all the time, until the pilot takes another with CYL SLCT; again after
// ASSIST and when the page is left [guide p. 88-89]. By its EGT [I]
function hottestCyl(){ const v=(S.engine.egts||leanEgts()).map((x,i)=>x==null||failOn("egt")||failOn("egt"+(i+1))?-1e9:x); S.engine.cyl=Math.max(0,v.indexOf(Math.max(...v))); }
// No other one while a cylinder is in its caution or warning range, or with ASSIST [guide p. 88]
const cylHot=()=>{const g=acft().gauges.cht;return !!g&&!failOn("cht")&&(S.engine.chts||leanChts()).some((v,i)=>!failOn("cht"+(i+1))&&eisLevel(g,"chts",v)>0);};
// Peak detection: a cylinder has peaked when, the mixture having
// been leaned past where its EGT was highest, its EGT has fallen
// clear of that maximum [I: the 3 F / lever-travel gates keep the
// gauge wobble from inventing a peak; larger gates made delta-peak
// really slow to appear -- leaning just past peak, the indicated
// mixture approaches its setting on the lag's exponential tail, so
// an 8 F fall took 18-23 s to register and a smaller pull never
// registered at all]. The recorded peak is not
// updated if the temperature later exceeds it [Cessna sec.3.2], so
// enriching back through peak reads delta-peak through zero. DA40
// marks every cylinder and tags 1st/Last [sec.3.3]; the Cessna
// strip identifies the first cylinder to peak only [sec.3.2].
function leanStep(){ const e=S.engine;if(!e.assist){if(!acft().eisFull&&S.mfd.eis!=="LEAN")e.cylOwn=false;if(!acft().eisFull&&!e.cylOwn)hottestCyl();return;}
 const m=clamp(S.egtMix??S.mixture??1,0,1),egts=leanEgts(); // peak when the indication peaks, not the lever
 egts.forEach((v,i)=>{ if(e.peaks[i]!=null||failOn("gea")||failOn("egt")||failOn("egt"+(i+1)))return;
  if(!acft().eisFull&&e.peakOrder.length)return; // Cessna: first peak only
  if(v>(e.leanMax[i]??-1e9)){e.leanMax[i]=v;e.leanMaxMix[i]=m;}
  else if(m<(e.leanMaxMix[i]??1)-0.01&&v<=e.leanMax[i]-3){
   e.peaks[i]=e.leanMax[i];e.peakOrder.push(i);e.cyl=i;e.leanPeak=e.peaks[i];} }); }

// --- Instructor slew (web chrome; not a G1000 function): place the
// airplane at a named point / lat-lon / runway / preset, level, at a
// chosen altitude, heading and IAS, with the throttle set to hold
// roughly that speed so it does not immediately surge or decay.
// A ground slew (ramp / hold-short / runway lineup) also sets
// S.onGround, which switches stepSim to the taxi model below until
// liftoff; every other slew clears it.
function slewThrottleFor(tas){ let best=S.throttle,bd=1e9;const keep=S.throttle;
 for(let t=0;t<=1.001;t+=0.02){S.throttle=t;const d=Math.abs(engineState().tas-tas);
  if(d<bd){bd=d;best=t;}} S.throttle=keep;return best; }
function slewTo(o){ if(!o||!isFinite(o.lat)||!isFinite(o.lon))return null;
 const alt=o.alt!=null?clamp(o.alt,-1000,20000):S.alt,
  hdg=o.hdg!=null?wrap360(o.hdg)||360:S.hdg,ias=o.ias!=null?clamp(o.ias,0,200):S.ias;
 Object.assign(S,{lat:clamp(o.lat,-89,89),lon:((o.lon+540)%360)-180,
  alt,altTrue:alt-baroOffset(),hdg,trk:hdg,hdgBug:hdg,
  altBug:Math.round((alt+(o.ground?1000:0))/100)*100,pitch:ias>40?2:0,roll:0,vs:0,ail:0,ele:0,rud:0,brake:0,
  onGround:!!o.ground,groundElev:o.ground?alt-baroOffset():null,slip:0});
 _altIndSeen=S.alt;
 if(ias>40)S.trimIas=ias;
 if(o.ground){ const a=S.afcs; a.ap=a.cws=false; a.fd=true; // no autopilot on the ground
  Object.assign(a,{rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmed2:"",apr:false}); }
 else if(["ALT","ALTS"].includes(S.afcs.pitchCoupled))S.afcs.altRef=alt; // slewed there: hold there
 const sigma=Math.max(densityRatio(),0.2);S.tas=ias/Math.sqrt(sigma);S.ias=ias;S.gs=o.ground?0:S.tas;
 if(o.throttle!=null)S.throttle=clamp(o.throttle,0,1);
 else if(o.ias!=null)S.throttle=slewThrottleFor(S.tas);
 S.gps.lat=S.lat;S.gps.lon=S.lon;_seq={};
 if(S.mfd){S.mfd.panX=0;S.mfd.panY=0;}
 if(S.pfd){S.pfd.insetPanX=0;S.pfd.insetPanY=0;}
 return{lat:S.lat,lon:S.lon,alt:S.alt,hdg:S.hdg,ias:S.ias,label:o.label||"",onGround:S.onGround}; }
// Airport-map geometry for the ground presets, in the maps' own
// encoding (navmap.js draws them): outlines are whole metres
// [east, north, ...] from the map origin, each point from the last.
const slewMaps=()=>NAVD.airportMaps||(typeof AIRPORT_MAPS==="undefined"?{}:AIRPORT_MAPS);
function ringAbs(r){ const p=[];let x=0,y=0;
 for(let i=0;i+1<r.length;i+=2)p.push([x+=r[i],y+=r[i+1]]);return p; }
function ringCentroid(p){ let a=0,cx=0,cy=0; // shoelace area and centroid
 for(let i=0,j=p.length-1;i<p.length;j=i++){ const cr=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  a+=cr;cx+=(p[j][0]+p[i][0])*cr;cy+=(p[j][1]+p[i][1])*cr; }
 if(Math.abs(a)<2)return{x:p.reduce((s,q)=>s+q[0],0)/p.length,
  y:p.reduce((s,q)=>s+q[1],0)/p.length,area:0};
 return{x:cx/(3*a),y:cy/(3*a),area:Math.abs(a/2)}; }
const mapPt=(a,x,y)=>({lat:a.at[0]+y/111120,
 lon:a.at[1]+x/(111120*Math.cos(a.at[0]*Math.PI/180))}); // metres east/north of the origin
// The middle of the largest apron on the airport's map, or null
function apronCentre(apt){ const a=slewMaps()[identOf(apt.id)];if(!a||!a.apron)return null;
 let best=null; for(const[, ...rings]of a.apron)for(const r of rings){
  const c=ringCentroid(ringAbs(r)); if(!best||c.area>best.area)best=c; }
 return best&&best.area>0?mapPt(a,best.x,best.y):null; }
// A runway end of the airport: the loaded approach's runway if there
// is one, else the into-wind end of the longest runway.
function slewRunwayEnd(apt){ const ends=(apt.rwys||[]).flatMap(r=>{
  const[x,y]=r[0].split("/");return[{id:x,pt:r[5],len:r[1]||0},{id:y,pt:r[6],len:r[1]||0}];})
  .filter(e=>e.pt&&parseInt(e.id,10));
 if(!ends.length)return null;
 const L=aprLoaded(),want=L&&L.apt===apt.id&&L.rwy,longest=Math.max(...ends.map(e=>e.len));
 return ends.find(e=>e.id===want)||ends.filter(e=>e.len===longest)
  .sort((p,q)=>Math.abs(angDiff(parseInt(p.id,10)*10,S.windDir))-
   Math.abs(angDiff(parseInt(q.id,10)*10,S.windDir)))[0]; }
const aptCourse=apt=>apt.rwyTrue!=null?wrap360(apt.rwyTrue-S.magvar):360;
// Where to hold short of a runway end: a mapped holding line if the
// map has one, else the middle of the taxiway outline nearest the
// threshold but clear of the runway, else a spot offset back from
// the threshold. Heading faces the threshold / down the runway.
function holdShortSpot(apt,end){ const thr={lat:end.pt[0],lon:end.pt[1]},
  course=parseInt(end.id,10)*10,a=slewMaps()[identOf(apt.id)];
 if(a&&a.hold&&a.hold.length){ let best=null;
  for(const line of a.hold){ const p=ringAbs(line);if(!p.length)continue;
   const at=mapPt(a,p.reduce((s,q)=>s+q[0],0)/p.length,
    p.reduce((s,q)=>s+q[1],0)/p.length),d=distNm(at,thr);
   if(!best||d<best.d)best={at,d}; }
  if(best)return{...best.at,hdg:brgTo(best.at,thr)}; }
 if(a&&a.twy){ let best=null;
  for(const[, ...rings]of a.twy)for(const r of rings){
   const c=ringCentroid(ringAbs(r));if(!c.area)continue;
   const at=mapPt(a,c.x,c.y),d=distNm(at,thr);
   // Near the threshold, but not on the runway centreline itself
   const off=Math.abs(distNm(at,thr)*Math.sin(
    angDiff(brgTo(thr,at),course)*Math.PI/180));
   if(d<0.4&&off>0.02&&(!best||d<best.d))best={at,d}; }
  if(best)return{...best.at,hdg:brgTo(best.at,thr)}; }
 const back=destPt(thr,course+180,0.06); // ~365 ft before the threshold,
 return{...destPt(back,course+90,0.03),hdg:course}; } // offset to the side
function slewNamed(id,o={}){ const w=id&&typeof id==="object"?id:wpt(String(id||"").trim().toUpperCase());
 if(!w||!isFinite(w.lat)||!isFinite(w.lon))return null;
 return slewTo({lat:w.lat,lon:w.lon,label:identOf(w.id),
  alt:o.alt!=null?o.alt:(w.kind==="APT"&&w.elev!=null?w.elev+1000:undefined),
  hdg:o.hdg,ias:o.ias!=null?o.ias:105}); }
// Typeahead for the instructor Place/Airport fields: identifier
// prefixes first (exact, then nearest), then facility-name and city
// matches. Bundled points and the host source alike -- on the web
// trainer the source is the global point index, so an airport or
// intersection anywhere in the US is offered before its tile loads.
// kind limits the kinds offered ("APT" for the Airport field).
function slewMatches(q,kind,limit=8){ q=String(q||"").trim().toUpperCase();
 if(q.length<2)return[];
 const ident=q.replace(/[^A-Z0-9]/g,""),found=new Map();
 const add=(w,rank)=>{ if(!w||!isFinite(w.lat)||!isFinite(w.lon)||kind&&w.kind!==kind||
   noFix(w)||["ATK","RWY"].includes(w.kind))return;
  const k=w.id+"|"+w.lat+"|"+w.lon,old=found.get(k);
  if(!old||rank<old.rank)found.set(k,{w,rank}); };
 if(ident)for(const w of wptsFrom(ident,kind))add(w,identOf(w.id)===ident?0:1);
 if(q.length>=3){ const named=w=>{ const name=(w.name||"").toUpperCase(),
    city=(w.city||"").toUpperCase();
   if(name.startsWith(q)||city.startsWith(q))add(w,2);
   else if(name.includes(q)||city.includes(q))add(w,3); };
  WPTS.forEach(named);
  if(NAVD.source&&NAVD.source.named)for(const p of
   [...(NAVD.source.named(q,{city:false,airport:kind==="APT"})||[]),
    ...(NAVD.source.named(q,{city:true,airport:kind==="APT"})||[])])
   named(navPoint(p)); }
 const kindRank={APT:0,FIX:1,VOR:2,NDB:3,USER:4};
 return[...found.values()].map(({w,rank})=>({...w,ident:identOf(w.id),
   dist:distNm(S,w),_rank:rank}))
  .sort((a,b)=>a._rank-b._rank||a.dist-b.dist||
   (kindRank[a.kind]??9)-(kindRank[b.kind]??9)||
   a.ident.length-b.ident.length||a.ident.localeCompare(b.ident))
  .slice(0,limit).map(({_rank,...w})=>w); }
function parseLatLon(txt){ const m=String(txt||"").trim().toUpperCase()
  .match(/^(-?\d+(?:\.\d+)?)\s*([NS])?[,\s]+(-?\d+(?:\.\d+)?)\s*([EW])?$/);
 if(!m)return null;let lat=+m[1],lon=+m[3];
 if(m[2]==="S")lat=-Math.abs(lat);if(m[4]==="W")lon=-Math.abs(lon);
 if(Math.abs(lat)>90||Math.abs(lon)>180)return null;return{lat,lon}; }
// Runway lineup: threshold end from the airport's runway endpoints
// (NASR rwys: [name,length,width,surface,lights,endA,endB]); heading
// from the runway number, altitude field elevation, stopped.
function slewRunway(aptId,rwyId){ const w=wpt(String(aptId||"").trim().toUpperCase());
 if(!w||w.kind!=="APT")return null;const want=String(rwyId||"").trim().toUpperCase();
 const ends=(w.rwys||[]).flatMap(r=>{const[a,b]=r[0].split("/");
  return[{id:a,pt:r[5]},{id:b,pt:r[6]}];});
 const e=ends.find(x=>x.id===want)||ends[0];if(!e||!e.pt)return null;
 const num=parseInt(e.id,10);if(!num)return null;
 return slewTo({lat:e.pt[0],lon:e.pt[1],alt:w.elev??0,hdg:num*10,ias:0,
  throttle:0,ground:true,label:identOf(w.id)+" RWY "+e.id}); }
// Which airport a preset is at: the instructor's Airport field when
// one is given, else the nearest airport to the airplane -- not the
// flight plan's destination, which made every ground preset land at
// the plan's last airport (KTEB in the default plan) wherever the
// airplane was. FAF/missed are the exception: with nothing selected
// they belong to the loaded approach's airport.
function slewPreset(name,aptId){ const sel=aptId&&wpt(String(aptId).trim().toUpperCase());
 if(aptId&&String(aptId).trim()&&(!sel||sel.kind!=="APT"))return null; // selected, but no such airport
 const selected=sel&&sel.kind==="APT"?sel:null;let L=aprLoaded();
 const apt=selected||((name==="faf"||name==="missed")&&L&&wpt(L.apt))||nearest("APT")[0];
 if(L&&(!apt||identOf(L.apt)!==identOf(apt.id)))L=null;
 if(name==="cruise")return slewTo({lat:S.lat,lon:S.lon,alt:6500,ias:120,label:"Cruise"});
 if(!apt)return null;const elev=apt.elev??0;
 // Ground presets, stopped at field elevation with the taxi model
 // engaged: ramp (largest apron's centre, else the airport point),
 // hold-short of the runway, and the runway lineup itself.
 if(name==="ramp"){ const at=apronCentre(apt)||apt;
  return slewTo({lat:at.lat,lon:at.lon,alt:elev,hdg:aptCourse(apt),ias:0,
   throttle:0,ground:true,label:"Ramp "+identOf(apt.id)}); }
 if(name==="runway"){ const e=slewRunwayEnd(apt);
  return e?slewRunway(identOf(apt.id),e.id)
   :slewTo({lat:apt.lat,lon:apt.lon,alt:elev,hdg:aptCourse(apt),ias:0,
    throttle:0,ground:true,label:"Runway "+identOf(apt.id)}); }
 if(name==="holdshort"){ const e=slewRunwayEnd(apt);
  if(!e)return slewPreset("ramp");
  const at=holdShortSpot(apt,e);
  return slewTo({lat:at.lat,lon:at.lon,alt:elev,hdg:at.hdg,ias:0,
   throttle:0,ground:true,label:"Hold short "+identOf(apt.id)+" RWY "+e.id}); }
 if(name==="faf"||name==="missed"){
  const course=L?finalCourse():(apt.rwyTrue!=null?wrap360(apt.rwyTrue-S.magvar):360);
  const faf=L&&wpt(L.faf),map=L&&(wpt(S.fpl[L.mapIdx])||wpt(L.apt));
  if(name==="missed"){const at=map||apt;
   const r=slewTo({lat:at.lat,lon:at.lon,alt:elev+500,hdg:course,ias:90,label:"Missed"});
   if(L&&L.missed&&L.missed.length)procMissed();return r;}
  const at=faf?destPt(faf,course+180,1):destPt(apt,course+180,5);
  const alt=(L&&pubAlt(fafIdx())&&pubAlt(fafIdx()).v)||elev+1500;
  return slewTo({lat:at.lat,lon:at.lon,alt,hdg:course,ias:90,label:"FAF"}); }
 if(name==="downwind"){ const course=apt.rwyTrue!=null?wrap360(apt.rwyTrue-S.magvar):360;
  const abeam=destPt(apt,course+90,1);
  return slewTo({lat:abeam.lat,lon:abeam.lon,alt:elev+1000,hdg:course+180,ias:90,label:"Downwind "+identOf(apt.id)}); }
 if(name==="hold"){ const d=activeDest()||apt;
  return slewTo({lat:d.lat,lon:d.lon,alt:Math.round(S.alt/500)*500,ias:100,label:"Hold "+identOf(d.id||apt.id)}); }
 return null; }
// --- Ground / taxi model (web chrome; not a G1000 function): while
// S.onGround the airplane rolls on the surface at field elevation,
// pitch and roll level, instead of flying. Throttle asks for a
// ground speed: up to ~20 kt of taxi at part throttle, and past
// ~55% the takeoff roll takes over toward the level-flight speed,
// so full throttle accelerates through rotation. The brake (hold
// B) overrides the throttle and stops the airplane. Nosewheel
// steering is the rudder input (,/. keys): the turn rate grows
// with ground speed and is nothing at a standstill. Liftoff at
// rotation speed with the nose raised (ArrowUp), or a little past
// it hands-off; the airborne model then resumes untouched.
function groundStep(h,eng,lvl){
 S.pitch=0;S.roll=0;S.slip=0;S.vs=0;
 S.altTrue=S.groundElev??S.altTrue;S.alt=S.altTrue+baroOffset();_altIndSeen=S.alt;
 const thr=clamp(S.throttle,0,1),brake=clamp(S.brake||0,0,1);
 const taxi=20*clamp((thr-0.08)/0.42,0,1), // idle to ~50%: 0-20 kt
  roll=lvl.tas*clamp((thr-0.55)/0.45,0,1), // past ~55%: the takeoff roll
  target=brake>0?0:Math.max(taxi,roll),d=target-S.gs;
 const accel=d>0?clamp(d*0.4,0,3.2) // kt/s: brisk taxi, ~16 s to rotation
  :d===0?0:brake>0?-clamp(-d*1.2,2,7) // brakes stop it, no long creeping tail
  :clamp(d*0.4,-2.5,-0.5); // idle coasts down, rolling friction finishes
 S.gs=clamp(S.gs+accel*h,0,240); if(Math.abs(target-S.gs)<0.02)S.gs=target;
 const steer=clamp(S.rud||0,-1,1)*Math.min(S.gs*1.5,20)*
  (S.gs>25?Math.max(0.25,25/S.gs):1); // deg/s, tapering on the roll
 S.hdg=wrap360(S.hdg+steer*h);S.trk=S.hdg;
 if(S.gs>0.05){ const np=destPt({lat:S.lat,lon:S.lon},S.hdg,S.gs*h/3600);
  S.lat=np.lat;S.lon=np.lon; }
 // Airspeed is ground speed less the wind, as in the air
 const wx=S.windSpd*Math.sin((S.windDir+180)*Math.PI/180),
  wy=S.windSpd*Math.cos((S.windDir+180)*Math.PI/180),
  vx=S.gs*Math.sin(S.hdg*Math.PI/180)-wx,vy=S.gs*Math.cos(S.hdg*Math.PI/180)-wy;
 S.tas=clamp(Math.hypot(vx,vy),0,240);
 S.ias=clamp(S.tas*Math.sqrt(Math.max(eng.sigma,0.2)),0,220);
 const vr=acft().speeds.vr;
 if(S.ias>=vr&&(S.ele>0||S.ias>=vr+15)){ // rotation, or flown off
  S.onGround=false;S.groundElev=null;S.pitch=Math.max(S.pitch,S.ele>0?5:3);
  S.trimIas=Math.max(S.ias,acft().speeds.vy); // trimmed for the climb
  S.vs=Math.sin(S.pitch*Math.PI/180)*S.tas*101.27; } }
// A descent onto a field: within a few feet of a nearby airport's
// elevation, slow and going down, the airplane is on the ground
// and rolls out under the taxi model. Cheap gates first: the
// nearest-airport scan only runs low, slow and descending.
let _tdApt={at:-9,apt:null};
function touchdownCheck(){
 if(S.vs>=-50||S.tas>100)return;
 if(S.time-_tdApt.at>1)_tdApt={at:S.time,apt:nearest("APT")[0]};
 const apt=_tdApt.apt;
 if(!apt||apt.elev==null||S.alt>apt.elev+10||S.alt<apt.elev-30||distNm(S,apt)>3)return;
 S.onGround=true;S.groundElev=S.altTrue;S.pitch=0;S.roll=0;S.vs=0;
 S.gs*=Math.max(0,Math.cos(angDiff(S.trk,S.hdg)*Math.PI/180));S.trk=S.hdg;
 if(S.afcs.ap)apOff(true); } // touchdown disconnects it
let _acc=0,_wob=0;
function stepSim(dt){ _acc+=dt; const h=1/40; let n=0;
 while(_acc>=h&&n<10){ _acc-=h; n++;
  // re-sync external pokes even while paused (baro knob moves the tape)
  if(S.baro!==_baroSeen){if(S.alt===_altIndSeen)_altIndSeen=S.alt+=(S.baro-_baroSeen)*1000;_baroSeen=S.baro;} // an altitude given with it is the one to show
  if(S.alt!==_altIndSeen){S.altTrue=S.alt-baroOffset();_altIndSeen=S.alt;}
  if(S.paused)continue; S.time+=h; markerCheck();
  hdgWayStep(); fdRefs(); const fd=fdCommands(); const a=S.afcs;
  mixLagStep(h);
  const flapRate=flapStep(h); // surfaces travel; the moment below is theirs
  if(flapRate&&S.tas>30&&!S.onGround)S.pitch=clamp(S.pitch+0.09*flapRate*clamp(S.ias/70,0,1.4)*h,-25,25); // nose-up extending, down retracting [U]
  const lvl0=levelFlight(S.throttle),eng=engineState(),lvl={...lvl0,tas:eng.tas};
  // Below the stall the nose drops, whatever holds it up. [rate U]
  const stall=flapStall(); if(!S.onGround&&S.ias<stall&&S.pitch>-10)S.pitch-=(stall-S.ias)*3*h; // stall speeds are KIAS, and flaps lower them
  // clamp AFTER gravity: clamping thrust first locked TAS at 0 in a held
  // nose-up stall (frozen tapes, reset-only recovery — Guy). Light
  // deterministic turbulence keeps IAS/ALT tapes alive in level cruise;
  // engine gauges deliberately excluded (stable MP/RPM).
  const turb=0.25*Math.sin(S.time*0.9)+0.15*Math.sin(S.time*2.3);
  // Drag such that a climb costs this airplane the speed its handbook says.
  // Energy and vertical speed follow the flight path, which flap
  // lift puts above the pitch attitude by flapPitchOffset: holding
  // attitude balloons and bleeds speed, lowering the nose by the
  // offset flies the same path at the drag cost alone.
  const balloon=flapRate*30*Math.pow(clamp(S.ias/65,0,1.4),2), // fpm, + extending [U]
   fpa=S.pitch+flapPitchOffset()+Math.asin(clamp(balloon/(Math.max(S.tas,30)*101.27),-0.15,0.15))*180/Math.PI;
  const tasAccel=clamp(19.07*((lvl.tas-S.tas)/climbCost()-Math.sin(fpa*Math.PI/180))+turb,-20,5);
  S.tas=clamp(S.tas+tasAccel*h,0,240);
  S.ias=clamp(S.tas*Math.sqrt(Math.max(eng.sigma,0.2)),0,220); // IAS = TAS x sqrt(sigma)
  S.vs=Math.sin(fpa*Math.PI/180)*S.tas*101.27
    +(S.tas>40?90*Math.sin(S.time*0.8)+40*Math.sin(S.time*2.1):0) // turbulence wander
    -Math.max(0,stall-S.ias)*30; // stall sink: never frozen mid-air at TAS 0
  S.altTrue=clamp(S.altTrue+S.vs/60*h,-1000,20000); S.alt=S.altTrue+baroOffset(); _altIndSeen=S.alt;
  const held=ptrHold();
  if(S.onGround)groundStep(h,eng,lvl); // taxi / takeoff roll, above
  else {
   if(S.ias>=30||S.gs>=30){ if(a.ap&&!a.cws){ S.pitch+=(clamp(fd.pitchCmd,-40,40)-S.pitch)*Math.min(1,3*h); S.roll+=(clamp(fd.rollCmd,-60,60)-S.roll)*Math.min(1,3*h); }
    else if(S.ail||S.ele){ // manual body rates 30deg/s [E]; ail+ = right bank, ele+ = nose up
     S.roll=clamp(S.roll+S.ail*30*h,-60,60); S.pitch=clamp(S.pitch+S.ele*30*h,-25,25);
     if(S.ele&&S.ias>40)S.trimIas=S.ias; } // let go trimmed at the speed reached
    else if(a.cws){} // CWS held, no input: the attitude stays where it was left
    else { const dc=handCommands();
     S.pitch+=(clamp(dc.pitchCmd,-40,40)-S.pitch)*Math.min(1,dc.pitchLag*h);
     S.roll+=(clamp(dc.rollCmd,-60,60)-S.roll)*Math.min(1,dc.rollLag*h); } }
   // TAS/VS/altitude: computed above (flap balloon included)
   const hdgRate=S.tas>10? Math.tan(S.roll*Math.PI/180)*9.81/(S.tas*0.51444)*180/Math.PI:0;
   S.hdg=wrap360(S.hdg+hdgRate*h);
   // Wind triangle: air vector along HEADING at TAS + wind vector (windDir =
   // FROM); ground track/GS from the sum, position moves along track.
   const wx=S.windSpd*Math.sin((S.windDir+180)*Math.PI/180), wy=S.windSpd*Math.cos((S.windDir+180)*Math.PI/180);
   const vx=S.tas*Math.sin(S.hdg*Math.PI/180)+wx, vy=S.tas*Math.cos(S.hdg*Math.PI/180)+wy; S.gs=Math.hypot(vx,vy);
   if(S.gs>1){ S.trk=wrap360(Math.atan2(vx,vy)*180/Math.PI);
    const np=destPt({lat:S.lat,lon:S.lon},S.trk,S.gs*h/3600); S.lat=np.lat; S.lon=np.lon; }
   touchdownCheck(); }
  ptrKeep(held); ptkStep(); sequenceCheck(); autoZoomStep(); ptrIdle();
  // EIS wobble: trainer table is +-5% [E] but rendered as a slow 5 s swing
  // it reads as MP/RPM wandering on their own (Guy) — keep only a trace:
  // +-0.4% RPM/MP, +-1% FF, +-0.5% temps/pressures, stable at fixed throttle.
  _wob+=h; const wave=1-2*Math.abs(((_wob*0.4)%2)-1); // -1..1 triangle
  const tri=1+0.004*wave, triF=1+0.01*wave, triT=1+0.005*wave;
  // Engine response: RPM governed (constant-speed) or following
  // power (fixed-pitch, 172S); a stopped engine windmills with
  // airspeed and manifold pressure rises toward ambient. Rough
  // running shakes RPM/MP. Oil pressure follows RPM.
  const windmill=S.ias>35?Math.min(900,S.ias*7):0;
  const roughJit=eng.mix.rough?1+0.03*wave:1;
  // Fixed-pitch RPM: the prop load thins with density, so RPM
  // holds up at altitude for the same power (172S fig. 5-8 still
  // turns 2700 at 8000 ft WOT) -- table RPM at base/sigma [U].
  S.engine.rpm=(eng.mix.stopped?windmill:
   hasLever("prop")?Math.min(propRpmSel(),1000+eng.power*3200)
    :levelFlight(clamp(eng.base/Math.max(eng.sigma,0.2),0,1)).rpm*
     Math.sqrt(Math.max(eng.mix.power,0.02)))*tri*roughJit;
  if(lvl.man!=null){ // stopped/windmilling: manifold fills to ambient
   S.engine.man=(eng.mix.stopped?ambientPressure():manifoldPressure(lvl.man))*tri*roughJit; }
  // Fuel flow follows the achieved (pre-mixture) power, so it
  // lapses with altitude at a fixed lever and comes back when
  // the lever is opened to compensate; leaning then cuts it
  // further through mix.ff, as before.
  S.engine.ff=eng.mix.stopped?0:levelFlight(eng.base).ff*triF*eng.mix.ff*Math.sqrt(propPowerFactor());
  S.engine.power=eng.power; S.engine.rough=eng.mix.rough;
  S.engine.oilP=clamp(75*clamp(S.engine.rpm/2200,0,1)*triT,0,120);
  S.engine.oilT+=( (eng.mix.stopped?110:150+65*eng.power)-S.engine.oilT)*Math.min(1,h/60);
  // CHT: rises with power, cooled by airflow and (182) cowl flaps,
  // hottest near peak mixture; lagged, and a stopped engine cools
  // toward ambient. Per-type base/rise in engineModel.
  const c=engModel(),chtTgt=eng.mix.stopped?110:
   c.cht[0]+c.cht[1]*eng.power-0.30*Math.max(0,S.ias-75)
   -(acft().cowlFlaps?(c.cowlCool||45)*clamp(S.cowlFlaps??0,0,1):0)
   +eng.mix.chtDelta;
  S.engine.cht+=(chtTgt-S.engine.cht)*Math.min(1,h/25);
  const egtTgt=eng.mix.stopped?250:950+550*eng.power;
  S.engine.egt+=(egtTgt-S.engine.egt)*Math.min(1,h/8);
  leanStep();eisGuard();
  if(S.xpdr.ident>0)S.xpdr.ident-=h;
  if(S.timer.running){S.timer.elapsed+=S.timer.mode==="DOWN"?-h:h;
   if(S.timer.mode==="DOWN"&&S.timer.elapsed<0){S.timer.expired=true;S.timer.mode="UP";S.timer.elapsed=-S.timer.elapsed;}} // countdown through zero counts up [guide p.41]
  {const t=S.mfd.trip,u=S.mfd.util,d=S.gs*h/3600;t.odo+=d;t.tripOdo+=d;t.tripTime+=h;
   if(S.gs>t.maxGs)t.maxGs=S.gs; // Utility trip statistics [guide p.42]
   if(u.flightCrit==="PWR-ON"||S.gs>30)u.timer+=h; // IN-AIR: from lift-off (GS>30 proxy)
   if(u.depTime==null&&(u.depCrit==="PWR-ON"||S.gs>30))u.depTime=Date.now();}
  const dd=activeDest(),ddis=dd?distNm({lat:S.lat,lon:S.lon},dd):99;
  {const L=aprLoaded(); // flight-phase annunciation [guide Table 2-1 / E scaling]
   if(cdiLabel()!=="GPS")S.phase="";
   else S.phase=flightPhase(L);
   gpsStep();
   // Auto GPS->LOC CDI switch [guide p. 63, E 15 NM]: LOC/ILS approach active,
   // FAF active-to (or VTF) and ahead, valid LOC freq tuned in NAV1, <15 NM to
   // FAF, GPS CDI under 1.2 times full scale. Once: GPS can be selected again.
   // A hold in lieu of a procedure turn at the FAF is flown first: not before it is inbound in it [I].
   const own={lat:S.lat,lon:S.lon},faf=L&&wpt(L.faf),h=S.hold&&S.hold.active?S.hold:null;
   const onLoc=!!(L&&(h?h.once&&h.part==="IN"&&Math.abs(angDiff(S.trk,holdInbound(h)))<45:!holdFor(legTo()))&&S.proc.active&&L.freq&&isLocFreq(+L.freq)&&faf&&
      Math.abs(S.nav[0].a-(+L.freq))<0.005&&
      legTo()===fafIdx()&&!arcNow()&& // no approach mode on a DME arc [guide p. 465]
      distNm(own,faf)<15&&Math.abs(angDiff(brgTo(own,faf),S.trk))<90&&
      Math.abs(xtkNm())<1.2*cdiFullScale());
   if(onLoc&&!S.proc.onLoc&&S.cdiSource==="GPS"){cdiToLoc();
    if(S.afcs.rollCoupled==="GPS")S.afcs.rollArmed=isBc(L)?"BC":cdiLabel(); } // GPS steers until the localizer is captured [guide p. 462]
   if(L&&S.afcs.rollCoupled==="GPS"&&S.cdiSource!=="GPS"&&onApproach()&&legTo()>fafIdx()){S.afcs.rollCoupled="ROL";S.afcs.rollLost="GPS";S.afcs.rollLostAt=S.time;}
   S.proc.onLoc=onLoc;
   gpsCrs();}
  afcsCapture();altitudeAlert();stepMinimums();stepLowAlt();
  {const burn=S.engine.ff*h/3600; S.engine.fuelUsed+=burn; S.engine.galRem=Math.max(0,(S.engine.galRem??60)-burn); const side=S.engine.fuelL>=S.engine.fuelR?"fuelL":"fuelR"; S.engine[side]=Math.max(0,S.engine[side]-burn);
   if(S.engine.rpm>0)S.engine.engHrs+=h/3600;} // ENG HRS is a running-time meter [guide sec.3]
  if(S.xpdr.reply>0)S.xpdr.reply-=h;
  stepTraffic(h);checkTraffic(h);svtStep();auxStep(h);
  casRows(); vnvStep(); checkAlerts(ddis); audioStep(); // VNV capture/reversion lives in afcsCapture [guide 7.3]
 }
}
// Minimums alerting [guide p. 76-77]: armed from 150 ft above; the box within
// 2500 ft, white within 100 ft, yellow once reached, off after a climb of 50 ft
// from there. A new altitude or an approach activated starts it again.
let _min={};
// LOW ALT: 164 ft under the altitude at the FAF on the way to it, with vertical guidance; not when terrain alerts work [guide p. 76, 387]
function lowAlt(){ const L=aprLoaded(),i=fafIdx();
 if(!L||!S.proc.active||S.proc.missedActive||legTo()!==i||S.gs<30||failOn("adc")||noPos()||!["LPV","L/VNAV","LNAV+V"].includes(aprService(L)))return false; // in flight [I]
 if(svt.state==="ready"&&svtIn(S)&&!S.terInh)return false; const at=pubAltAt(i); return at!=null&&S.alt<=at-164; }
function stepLowAlt(){ if(!lowAlt())S.lowAltAt=null; else S.lowAltAt??=S.time; }
function stepMinimums(){const r=S.refs,mins=minsAlt(),key=[r.minsMode,mins,S.proc.active].join();
 if(_min.key!==key)_min={key};
 const up=S.alt-mins;
 if(up>=150&&!_min.done)_min.armed=true;
 if(_min.armed&&up<=0&&!_min.reached){_min.reached=true;
  say("minimums","Minimums, minimums",2);} // [guide p.76]
 if(_min.reached&&up>=50){_min.armed=_min.reached=false;_min.done=true;}
 r.alert=r.minsMode==="OFF"||!_min.armed||up>2500?"":_min.reached?"REACHED":up<=100?"NEAR":"SHOWN";}
function swapFreq(kind){ const o=kind.startsWith("COM")?S.com[+kind.slice(3)-1]:S.nav[+kind.slice(3)-1]; [o.a,o.s]=[o.s,o.a]; }
function stepFreq(kind,outer,dir){ const o=kind.startsWith("COM")?S.com[+kind.slice(3)-1]:S.nav[+kind.slice(3)-1]; const com=kind.startsWith("COM");
 if(outer){const mhz=Math.floor(o.s);o.s=+(o.s-mhz+clamp(mhz+dir,com?118:108,com?136:117)).toFixed(5);} // the kHz stay as they are
 else o.s=+(o.s+dir*(com?(S.setup.comSpace==="8.33 kHz"?0.00833:0.025):0.05)).toFixed(com&&S.setup.comSpace==="8.33 kHz"?5:3);
 if(com)o.s=clamp(o.s,118,136.975); else o.s=clamp(+o.s.toFixed(2),108,117.95); }
// --- Phase 2 FMS operations (pure state, harness-testable) ---
let _apts=null; // a host can give many airports, and a picture asks for them several times
function nearest(kind){ const o={lat:S.lat,lon:S.lon},k=NAVD.points&&kind==="APT"&&[S.lat,S.lon,WPTS.length].join(); if(k&&_apts&&_apts.k===k)return _apts.l.slice();
 const l=WPTS.filter(w=>kind?w.kind===kind:!["RWY","ATK"].includes(w.kind)&&!noFix(w)).map(w=>({...w,dist:distNm(o,w),brg:Math.round(brgTo(o,w))})).sort((a,b)=>a.dist-b.dist); if(k)_apts={k,l:l.slice()}; return l; }
// fplSplice is the one place that changes the flight plan: what points into it
// (active leg, direct-to, altitudes, hold, airways, procedures) moves along.
function fplSplice(at,del,...ids){
 const L=aprLoaded(),{DEP,ARR}=S.proc.loaded,whole=L&&L.legs===L.all;
 const step=d=>{ const to=i=>i==null?i:d>0?(i>=at?i+d:i):i>=at-d?i+d:i>=at?null:i,was=S.fplActive,first=d<0&&at===0&&was===0&&!S.directTo;
  S.fplActive=to(was)??Math.max(at-1,0); S.dtoIndex=to(S.dtoIndex); fplCursors(c=>{c.fplCursor=to(c.fplCursor)??at;});
  S.mfd.legAlt=Object.fromEntries(Object.entries(S.mfd.legAlt).map(([k,v])=>[to(+k),v]).filter(([k])=>k!=null));
  if(S.hold&&S.hold.idx!=null){S.hold.idx=to(S.hold.idx);if(S.hold.idx==null)S.hold=null;}
  S.holds=S.holds.filter(h=>(h.idx=to(h.idx))!=null);
  for(const o of [...S.airways,DEP,ARR])if(o){
   if(d>0){if(at<=o.start)o.start+=d;else if(at<o.start+o.len)o.len+=d;}
   else{const end=o.start+o.len,cutTo=at-d;o.len-=Math.max(0,Math.min(cutTo,end)-Math.max(at,o.start));o.start-=clamp(o.start-at,0,-d);}}
  if(L){const edge=(i,k)=>d>0?(at<=i-k?i+d:i):i-clamp(i-at,0,-d); // a waypoint put in front of its first fix is not the approach's
   L.start=edge(L.start,0);L.mapIdx=edge(L.mapIdx,0);L.missedStart=edge(L.missedStart,at>L.start?0:0);}
  return first; };
 if(del){const first=step(-del);S.fpl.splice(at,del);
  if(first&&!ids.length&&S.fpl.length>1){S.directTo=S.fpl[0];S.dtoIndex=0;S.dtoCourse=null;S.dtoFrom={lat:S.lat,lon:S.lon};}} // the leg's start is gone, its end is still ahead
 if(ids.length){step(ids.length);S.fpl.splice(at,0,...ids);}
 S.airways=S.airways.filter(a=>a.len>0);
 if(L){L.legs=S.fpl.slice(L.start,L.missedStart);if(whole)L.all=L.legs;L.missed=S.fpl.slice(L.missedStart);if(L.hold&&!L.missed.includes(L.hold.fix))L.hold=null;} // no hold without its fix
 dropAtk();
 S.fplActive=clamp(S.fplActive,0,Math.max(S.fpl.length-2,0)); fplCursors(c=>{c.fplCursor=clamp(c.fplCursor,0,S.fpl.length);c.fplHead=null;});
 for(const k of ["DEP","ARR"])if(S.proc.loaded[k]&&!S.proc.loaded[k].len)S.proc.loaded[k]=null;
 gpsCrs(); }
let mapFocus=null; // on a WPT page, the waypoint in the middle of the map
let mapRoute=null; // on a small map, the plan or procedure to be looked at, in place of the active one
function fmsNote(text){ S.fmsAsk={text,note:true,unit:S.fmsUnit}; return false; }
// A window with two answers, "OK or CANCEL", the first one highlighted [guide p. 213-216]
function fmsConfirm(text,act,ok="OK",other){ S.fmsAsk={text,act,ok,no:false,unit:S.fmsUnit,other}; return true; } // other: [its name, what it does], in place of CANCEL
// A number is entered place by place: the small knob turns the place the cursor is on, the large one goes
// to the next, ENT takes it, CLR leaves the old one [guide p. 226, 234, 266]. In `tpl`, 0 is a digit, + a
// sign, * the FL of a flight level and . is fixed; `set` gets the number and the text
const numPlaces=()=>[...S.num.tpl].flatMap((t,i)=>t==="."?[]:[i]);
// The plan's comment, letter by letter [guide p. 217]; how many it takes [U]
const NAME_CHARS=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-";
function nameOpen(unit,text,set){ return numOpen(unit,"name","A".repeat(20),text.toUpperCase().padEnd(20).slice(0,20),(v,s)=>set(s.trim())); }
const fplTitle=()=>{const L=aprLoaded(),last=L?L.apt:S.fpl.length>1&&S.fpl[S.fpl.length-1];return S.fplName||(S.fpl[0]||"_____")+" / "+(last||"_____");};
function numOpen(unit,key,tpl,text,set,alt){ S.num={unit,key,tpl,ch:[...text],set,alt:!!alt,pos:0}; S.num.pos=numPlaces()[0]; return true; }
function numTurn(d,outer){ const n=S.num,at=numPlaces(),t=n.tpl[n.pos],s=Math.sign(d);
 if(outer){n.pos=at[clamp(at.indexOf(n.pos)+s,0,at.length-1)];return;}
 if(t==="~"){n.ch[n.pos]=n.ch[n.pos]==="MSL"?"AGL":"MSL";return;}
 if(t==="A"){const k=NAME_CHARS.indexOf(n.ch[n.pos]);n.ch[n.pos]=NAME_CHARS[(k+s+NAME_CHARS.length)%NAME_CHARS.length];return;}
 if(t==="H"){n.ch[n.pos]={N:"S",S:"N",E:"W",W:"E"}[n.ch[n.pos]];return;} // a hemisphere
 if(t==="+"){n.ch[n.pos]=n.ch[n.pos]==="-"?"+":"-";return;}
 const v=n.ch.filter(c=>/\d/.test(c)).join("");
 if(t==="*"){Object.assign(n,{tpl:"00000..",ch:[...(s>0?"0":"9")+v.slice(1)+"00FT"]});return;}
 const k=+n.ch[n.pos]+s;
 if(n.alt&&n.pos===0&&(k<0||k>9)){Object.assign(n,{tpl:"*.000",ch:[..."FL"+v.slice(0,3)]});return;} // past 0 or 9: flight levels [guide p. 234]
 if(t==="6"){n.ch[n.pos]=String((k+6)%6);return;}
 n.ch[n.pos]=String((k+10)%10); }
function numType(ch){ const n=S.num,at=numPlaces(); if(n.tpl[n.pos]==="H"&&/^\d$/.test(ch))n.pos=at[1]; if(n.tpl[n.pos]==="A"){if(NAME_CHARS.includes(ch)){n.ch[n.pos]=ch;n.pos=Math.min(n.pos+1,n.tpl.length-1);}return;} if(!/^\d$/.test(ch)||n.tpl[n.pos]!=="0"&&!(n.tpl[n.pos]==="6"&&ch<"6"))return; n.ch[n.pos]=ch; n.pos=at[Math.min(at.indexOf(n.pos)+1,at.length-1)]; }
function numEnt(){ const n=S.num,s=n.ch.join(""),v=parseFloat(s.replace(/[^\d.]/g,""))*(s.includes("-")?-1:1)*(s.startsWith("FL")?100:1); S.num=null; n.set(v,s); }
const altText=v=>String(clamp(Math.round(v||0),0,99999)).padStart(5,"0")+"FT",signed=(v,n)=>(v<0?"-":"+")+String(Math.abs(Math.round(v||0))).padStart(n,"0");
function fmsAnswer(yes){ const q=S.fmsAsk; S.fmsAsk=null; if(yes&&q&&!q.note){if(!q.no)q.act(); else if(q.other)q.other[1]();} }
const recall=id=>{S.recent=[id,...S.recent.filter(x=>x!==id)].slice(0,20);}; // the RECENT list
const fplEnd=()=>aprLoaded()?aprLoaded().start:S.fpl.length; // new waypoints go here unless a place is given
function fplAdd(id,at=fplEnd()){ if(!wpt(id))return false; const L=aprLoaded(); // duplicate waypoints allowed [guide]
 if(S.fpl.length>=99)return fmsNote("Flight plan is full. Remove unnecessary waypoints."); // [guide p. 200]
 if(L&&at>fafIdx())return fmsNote("Invalid flight plan modification."); // the final and missed approach stay as published
 fplSplice(at,0,id); recall(id); return true; }
// Nothing left of the old plan: navigation stops [guide p. 214]
function clearPlan(){ const L=aprLoaded(); if(L&&L.p)aprWpts(L.apt,L.p,false); for(const k of["DEP","ARR","APR"])dropOwn(S.proc.loaded[k]);
 Object.assign(S,{fpl:[],fplActive:0,directTo:null,dtoFrom:null,dtoIndex:null,obsLeg:null,obs:false,hold:null,holds:[],airways:[],seqSuspended:false}); S.mfd.legAlt={}; dropAtk();
 fplCursors(c=>{c.fplCursor=0;c.fplHead=null;}); S.fplName=""; S.ptk=S.comp=null; S.proc.loaded={APR:null,ARR:null,DEP:null}; Object.assign(S.proc,{active:false,susp:false,vtf:false,missedActive:false}); vnvCancel(); Object.assign(S.vnv,{active:true,wpt:null,alt:null,offset:0,set:false,plan:false,at:null,seen:[]}); } // on until canceled [guide p. 230]
// Airways from FAA CIFP ER records (data-faa.js FAA_AIRWAYS, fix-id
// sequences). Expand route between two fixes for FPL entry.
function airwayFixes(route,from,to){
 for(const aw of navAirways()){ if(aw.id!==route)continue;
  const i=aw.f.indexOf(from),j=aw.f.indexOf(to);
  if(i<0||j<0)continue;
  const seg=aw.f.slice(Math.min(i,j),Math.max(i,j)+1);
  return i<j?seg:seg.reverse(); }
 return null; }
// The airway's fixes go in after its entry; at: where the exit goes, or the exit
// itself if it is in the plan already.
function fplAddAirway(route,from,to,at=fplEnd()){ const seg=airwayFixes(route,from,to); if(!seg)return false;
 const ids=seg.slice(1),there=S.fpl[at]===to; if(there)ids.pop();
 if(S.fpl.length+ids.length>99)return fmsNote("Flight plan is full. Remove unnecessary waypoints.");
 if(ids.length)fplSplice(at,0,...ids);
 S.airways.forEach(a=>{a.collapsed=false;}); S.airways.push({id:route,exit:to,start:at,len:seg.length-1,collapsed:false}); // all open, to look the plan over [guide p. 225]
 S.airways.sort((a,b)=>a.start-b.start); return true; }
// Holding patterns [guide p. 226-228]: user-defined at a flight plan waypoint or
// at the present position, and the published ones: the missed approach's, and
// the one flown once in place of a procedure turn (HF).
function holdInbound(h){return h.dir==="OUTBOUND"?wrap360(h.course+180):h.course;}
const makeHold=(fix,o,idx)=>({fix,idx,course:o.course??(Math.round(dtkLeg())||360),dir:o.dir||"INBOUND",mode:o.mode||"TIME",len:o.len??1,turn:o.turn||"RIGHT",efc:o.efc||"",published:!!o.published,once:!!o.once,active:false,...o.to!=null?{to:o.to}:{},...o.pt!=null?{pt:o.pt,max:o.max}:{}});
// Closest point of the plan to a waypoint, kept as a user waypoint named after it [guide p. 226; its name U]
function closestPoint(id){ const w=wpt(id); let best=null; if(!w)return null;
 for(let i=1;i<S.fpl.length;i++){const a=wpt(S.fpl[i-1]),b=wpt(S.fpl[i]);if(!a||!b)continue;const len=distNm(a,b),crs=brgTo(a,b),along=clamp(distNm(a,w)*Math.cos(angDiff(brgTo(a,w),crs)*Math.PI/180),0,len),p=along<.01?a:len-along<.01?b:destPt(a,brgTo(a,b),along),d=distNm(w,p);if(!best||d<best.dis)best={lat:p.lat,lon:p.lon,dis:d};}
 if(!best)return null; best.brg=brgTo(w,best); let n=1; while(wpt(best.id=identOf(id).slice(0,4)+String(n).padStart(2,"0")))n++;
 WPTS.push({id:best.id,name:"Closest point to "+id,kind:"USER",freq:null,lat:best.lat,lon:best.lon}); return best; }
function loadHold(fix,opts,idx=S.fpl.indexOf(fix)){ if(!wpt(fix))return false;
 const h=makeHold(fix,opts,idx<0?null:idx),was=S.hold; S.holds=S.holds.filter(x=>x.idx!==h.idx);
 if(was&&was.idx!=null&&was.idx!==h.idx){ if(was.active){S.holds.push(h);return true;} S.holds.push(was); } // one at each waypoint
 S.hold=h; return true; }
function holdAtPresentPosition(opts){ const id="PPOS-H",own={lat:S.lat,lon:S.lon}; leaveHold(); if(wpt(id))dropPpos();
 WPTS.push({id,name:"Hold present position",...own,kind:"USER",freq:null});
 const at=Math.max(legTo(),0)||S.fpl.length; fplSplice(at,0,id); S.fplActive=Math.max(at-1,0); S.directTo=S.dtoFrom=S.dtoIndex=null;
 loadHold(id,{course:Math.round(S.trk)||360,...opts},at); enterHold(S.hold); return true; }
// A climb in a hold ends at its altitude [ARINC 424 5.21 HA]: within the 50 ft of Altitude Hold [I]
const holdDone=h=>h.to!=null&&S.alt>=h.to-50;
// The hold to fly at this place in the plan, if any
function holdFor(i){ const L=aprLoaded(); if(i<0)return null;
 const mine=holdsAt(i).find(h=>!h.active); if(mine)return mine.leaving||holdDone(mine)?null:mine; // high enough already: on without it [I]
 if(!L)return null;
 if(L.hold&&S.proc.missedActive&&i===S.fpl.length-1&&S.fpl[i]===L.hold.fix)return makeHold(L.hold.fix,{...L.hold,dir:"INBOUND",published:true},i);
 return !L.reversed&&i===reversalIdx()?makeHold(L.reversal.fix,{...L.reversal,dir:"INBOUND",published:true,once:true},i):null; }
function reversalIdx(){ const L=aprLoaded(); return L&&L.reversal&&L.legs===L.all?S.fpl.indexOf(L.reversal.fix,L.start):-1; }
function enterHold(h){ S.holds=S.holds.filter(x=>x!==h); if(S.hold&&S.hold!==h&&S.hold.idx!==h.idx)S.holds.push(S.hold); S.hold=h; Object.assign(h,{active:true,part:"OUT",since:null,entry:holdEntry(h,S.trk),entryFrom:S.trk,turning:true,out:null,in0:null});
 if(h.once)aprLoaded().reversed=true;
 S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; if(h.idx>0)S.fplActive=h.idx-1;
 S.seqSuspended=true; gpsCrs(); }
// Where the airplane is: NM beyond the fix along the inbound course, and right of it
function holdSpot(h,d){ const own={lat:S.lat,lon:S.lon},n=distNm(d,own),a=angDiff(brgTo(d,own),holdInbound(h))*Math.PI/180; return[n*Math.cos(a),n*Math.sin(a)]; }
// Outbound for the time or the distance, inbound to the fix, and around again [AIM 5-3-8]
function holdStep(){ const h=S.hold,d=wpt(h.fix),inb=holdInbound(h); if(!d)return;
 if(!h.leaving&&holdDone(h))exitHold(); // on at the next pass over the fix
 const[past,off]=holdSpot(h,d),before=h.past; h.past=past;
 // A procedure turn: outbound as far as a minute goes without wind, a minute at 45 degrees to it, around and back to the course, inside its distance [AIM 5-4-9]
 if(h.pt!=null&&h.part!=="IN"){ const to=h.part==="OUT"?inb+180:h.pt;
  if(h.since==null&&past<=0.05&&Math.abs(angDiff(S.trk,to))<(h.part==="OUT"?45:15))h.since=S.time;
  if(h.part==="OUT"?h.since!=null&&-past>=Math.min(Math.max(S.tas,60)/60,h.max*.4):h.since!=null&&(S.time-h.since>=60||distNm(S,d)>=h.max*.68))Object.assign(h,h.part==="OUT"?{part:"45",since:null}:{part:"IN",turning:true}); }
 else if(h.part==="OUT"){ const out=inb+180;
  if(h.since==null&&past<=0.05&&Math.abs(angDiff(S.trk,out))<45)h.since=S.time; // abeam the fix
  if(h.since!=null&&(h.mode==="DIST"?-past>=h.len:S.time-h.since>=(h.out??h.len*60)))Object.assign(h,{part:"IN",turning:true,in0:null,gsOut:S.gs}); }
 else if(before<0&&past>=0&&Math.abs(angDiff(S.trk,inb))<90){ // back over the fix
  if(h.mode!=="DIST"&&h.entry==="DIRECT")nextOut(h); // the way back of a teardrop or parallel entry is no lap to go by [I]
  if(h.once||h.leaving){ const i=h.idx??-1; S.hold=null; if(h.fix==="PPOS-H")dropPpos(); if(i>=0)nextLeg(i); return; }
  Object.assign(h,{part:"OUT",since:null,entry:"DIRECT",turning:true}); }
 else if(h.in0==null&&Math.abs(off)<.1&&Math.abs(angDiff(S.trk,inb))<10)h.in0=S.time; } // on the course inbound
// The first outbound leg is a minute; each after it is as much longer or shorter as makes the inbound leg the minute, at the speeds
// flown each way [AIM 5-3-8 timing]. Within 5 s is left alone, and no leg is under 10 s or over 5 times the time set [I].
function nextOut(h){ const want=h.len*60,late=want-(h.in0==null?0:S.time-h.in0);
 if(Math.abs(late)>5)h.out=clamp((h.out??want)+late*S.gs/Math.max(h.gsOut||S.gs,30),10,want*5); }
function holdSteer(d){ const h=S.hold,inb=holdInbound(h),side=h.turn==="LEFT"?-1:1,[,off]=holdSpot(h,d);
 let want,way=side;
 if(h.pt!=null&&h.part!=="IN")return clamp(angDiff(h.part==="OUT"?inb+180+clamp(off*onCourse(),-45,45):h.pt,S.trk)*0.8,-25,25);
 if(h.part==="OUT"){want=inb+180-(h.entry==="TEARDROP"?30*side:0);
  // Established outbound, track the depicted outbound line (offset a turn
  // diameter to the holding side), not just its direction: direction-only
  // steering lets a crosswind walk the whole pattern downwind, off the
  // depicted racetrack and across the inbound course on the non-holding
  // side. The turn is one of the airspeed: a diameter of the slow speed over
  // the ground into a wind is too near, and the turn back passes the course.
  // Entry legs keep their AIM headings [AIM 5-3-8].
  if(h.entry==="DIRECT")want+=clamp((off-side*2*Math.max(S.tas||110,60)/3600/(3*Math.PI/180))*80,-45,45);
  if(h.entry!=="DIRECT")way=0;}
 else{want=inb-clamp(off*onCourse(),-45,45);if(h.entry==="PARALLEL"&&h.pt==null)way=-side;} // a procedure turn has no entry: around the published way, however it was come to [ARINC 424 5.21 PI]
 let turn=angDiff(want,S.trk); if(Math.abs(turn)<100)h.turning=false;
 if(h.turning&&way&&turn*way<0)turn+=360*way; // the way round the hold goes, not the short one
 return clamp(turn*0.8,-25,25); }
function dropPpos(){ const i=S.fpl.indexOf("PPOS-H"),k=WPTS.findIndex(w=>w.id==="PPOS-H"); if(i>=0)fplSplice(i,1); if(k>=0)WPTS.splice(k,1); }
function exitHold(){ const h=S.hold; if(!h||!h.active)return false; h.leaving=true; S.seqSuspended=false; return true; } // SUSP: on from the fix
const holdsAt=i=>[S.hold,...S.holds].filter(h=>h&&!h.once&&h.idx===i);
function removeHold(at){ const h=S.hold; if(at!=null&&(!h||h.idx!==at)){S.holds=S.holds.filter(x=>x.idx!==at);return true;} S.hold=null;S.seqSuspended=false; if(h&&h.fix==="PPOS-H")dropPpos(); gpsCrs(); return !!h; }
function publishedHold(apt,cifp){ const e=PROCDB[apt]; if(!e)return null;
 const p=e.APR.find(x=>x.cifp===cifp); return p&&p.hold?p.hold:null; }
function fplDelete(i){ const L=aprLoaded(); if(S.fpl.length<=1||i<0||i>=S.fpl.length)return false;
 if(L&&(i>=fafIdx()&&i<=L.mapIdx||noFix(wpt(S.fpl[i]))))return fmsNote("Invalid flight plan modification."); // [guide p. 214]
 if(S.fpl[i]==="PPOS-H")return removeHold(i);
 fplSplice(i,1); fplCursors(c=>{c.fplCursor=clamp(c.fplCursor,0,Math.max(S.fpl.length-1,0));}); return true; }
function activateLeg(i){ if(i<0||i>=S.fpl.length-1)return false; S.ptk=null;
 S.fplActive=i; S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; S.seqSuspended=false; leaveHold();
 const L=aprLoaded();
 S.proc.vtf=false;
 if(L&&i>=L.start-1){ S.proc.active=true; if(i<reversalIdx())L.reversed=false;
  if(i>=L.mapIdx){S.proc.missedActive=true;S.proc.susp=false;} // ACT LEG into missed pre-MAP [guide]
  else if(i<L.mapIdx-1||S.proc.missedActive){S.proc.missedActive=false;S.proc.susp=false;} }
 else if(L){Object.assign(S.proc,{active:false,missedActive:false,susp:false});L.reversed=false;} // before the approach: it is not flown, and nothing waits at its missed approach point
 gpsCrs(); return true; }
const leaveHold=()=>{const h=S.hold;if(h&&h.active){S.hold=null;if(h.fix==="PPOS-H")dropPpos();}};
// A direct-to begins with the turn to it: a standard rate turn from here, the short way, until the fix is straight ahead
// [CFII]. In the air as it moves, a second to roll in [I]; one path, drawn and flown. None when it is ahead already, on the
// ground, or when the fix is inside the turn
function dtoTurnTo(w){ const step=1,rate=3; if(S.gs<30||S.tas<30||noPos())return null; let p={lat:S.lat,lon:S.lon},hdg=S.hdg,trk=S.trk; const first=angDiff(brgTo(p,w),trk),s=first<0?-1:1,pts=[p]; if(Math.abs(first)<10)return null;
 const wind=[S.windSpd*Math.sin((S.windDir+180)*Math.PI/180),S.windSpd*Math.cos((S.windDir+180)*Math.PI/180)],go=dt=>{const x=S.tas*Math.sin(hdg*Math.PI/180)+wind[0],y=S.tas*Math.cos(hdg*Math.PI/180)+wind[1];trk=wrap360(Math.atan2(x,y)*180/Math.PI);p=destPt(p,trk,Math.hypot(x,y)*dt/3600);};
 go(step); pts.push(p); let was=Math.abs(first);
 for(let i=0;i<360/rate/step;i++){ hdg+=s*rate*step/2; go(step); hdg+=s*rate*step/2; pts.push(p);
  const left=angDiff(brgTo(p,w),trk); if(left*s<=rate*step/2&&Math.abs(left)<90&&was<=180){return distNm(p,w)>0.1?{id:w.id,from:p,pts,step,way:s,at:0}:null;} was=Math.abs(left); }
 return null; }
// Where the airplane is along that turn: how far right of it, and its direction there; null once it is flown or left
function dtoOnTurn(){ const T=S.dtoTurn; if(!T||T.done||S.directTo!==T.id||S.dtoFrom!==T.from||S.obs||S.hold&&S.hold.active)return null; const P=T.pts;
 while(T.at<P.length-2&&Math.cos(angDiff(brgTo(P[T.at+1],S),brgTo(P[T.at],P[T.at+1]))*Math.PI/180)>0&&distNm(P[T.at+1],S)>1e-5)T.at++;
 const a=P[T.at],b=P[T.at+1],dir=brgTo(a,b),q=angDiff(brgTo(b,S),dir)*Math.PI/180,n=distNm(b,S),off=n*Math.sin(q);
 if(Math.abs(off)>0.5||T.at>=P.length-2&&n*Math.cos(q)>=0){T.done=true;return null;}
 return{off,dir,turning:T.at>0,way:T.way}; }
// Direct-to activation [guide 5.5]: point-to-point from present
// position, or along a manually selected COURSE through the
// destination. opts.vnvAlt/offset designates a VNV constraint at the
// destination (guidance enabled; earlier FPL constraints removed,
// later ones retained). Re-activating without a course reselects the
// direct course from the current position.
function dtoActivate(id,idx,opts={}){ const w=wpt(id); if(!w)return false; leaveHold(); if(S.hold&&S.hold.idx==null&&S.hold.fix!==id)S.hold=null;
 if(S.fpl[idx]!==id){idx=S.fpl.indexOf(id,S.fplActive+1);if(idx<0)idx=S.fpl.indexOf(id);} // in the plan more than once: the first one ahead
 S.directTo=id; S.dtoIndex=idx<0?null:idx;
 S.dtoTurn=null;
 if(opts.course!=null){S.dtoCourse=wrap360(opts.course);
  S.dtoFrom=destPt(w,S.dtoCourse+180,Math.max(distNm({lat:S.lat,lon:S.lon},w),10));}
 else{S.dtoCourse=null;S.dtoTurn=dtoTurnTo(w);S.dtoFrom=S.dtoTurn?S.dtoTurn.from:{lat:S.lat,lon:S.lon};}
 S.obsLeg=null; S.seqSuspended=false; S.proc.vtf=false; S.proc.susp=false; S.obs=false; setCdi("GPS"); recall(id);
 const L=aprLoaded(); if(L&&idx>=L.start){S.proc.active=true;S.proc.missedActive=idx>L.mapIdx;if(idx<=reversalIdx())L.reversed=false;}
 else S.proc.active=S.proc.missedActive=false;
 for(const k in S.mfd.legAlt)if(+k<idx)delete S.mfd.legAlt[k]; // altitudes before it go [guide p. 193]
 gpsCrs(); return true; } // no AFCS auto-arm [guide]
// By kind, then runway [guide Fig 5-98; where the VOR ones go is I]. RNP AR approaches need more
// than this system has, and those to a point in space (R027) are for helicopters [I].
const APR_KINDS=["ILS","LOC","LDA","SDF","RNAV","GPS","VOR","NDB"],_procs=new WeakMap();
function procList(apt,kind){ const l=(PROCDB[apt]||{})[kind||"APR"]; if(!l)return []; if((kind||"APR")!=="APR")return l;
 if(!_procs.has(l)){const key=p=>{const[k,r]=aprParts(p);return String(APR_KINDS.indexOf(k)+1).padStart(2,"0")+r;};_procs.set(l,l.filter(p=>!/^H|^R\d{3}$/.test(p.cifp)).sort((a,b)=>key(a)<key(b)?-1:1));}
 return _procs.get(l); }
// ["RNAV","06 Y"] from the approach's code: its kind, its runway and its letter [ARINC 424 5.10]
function aprParts(p){ const m=/^([A-Z])(\d\d[LRC]?)-?([A-Z])?$/.exec(p.cifp||""),c=/^(\w+)-([A-Z])$/.exec(p.cifp||"");
 if(m)return[{I:"ILS",L:"LOC",B:"LOC",X:"LDA",U:"SDF",R:"RNAV",P:"GPS",V:"VOR",D:"VOR",S:"VOR",N:"NDB",Q:"NDB"}[m[1]]||m[1],m[2]+(m[3]?" "+m[3]:"")];
 if(c)return[c[1]==="RNV"?"RNAV":c[1],c[2]];
 const n=p.name||"",r=/RWY (\w+)/.exec(n),v=/^[^(]*?\b([A-Z]) (?:OR|RWY)|\) ([A-Z]) RWY/.exec(n); return[n.split(/[ /-]/)[0],(r?r[1]:"")+(v?" "+(v[1]||v[2]):"")]; }
function procSel(){ return procList(S.procAirport,S.proc.kind)[S.proc.idx]||null; }
// Vectors to final: the final approach fix and what follows it.
function onFinal(legs,faf){ return legs.slice(Math.max(legs.indexOf(faf),0)); }
// What an approach adds to the waypoints: the runway it ends at, and where the
// climb straight ahead before the first turn may end. That place is ours, as
// in Fig 5-102 (some 360 ft a mile): the leg ends at the altitude [guide p. 248].
function aprWpts(apt,p,on){ const put=(id,w)=>{const k=WPTS.findIndex(x=>x.id===id);if(k>=0)WPTS.splice(k,1);if(on)WPTS.push({id,...w});},r=p.rw;
 if(r)put(p.map,{name:apt+" runway",lat:r[0],lon:r[1],elev:r[2],kind:"RWY",freq:null});
 const m=wpt(p.map); if(p.climb&&(m||!on))put(p.climb[0]+"FT",{name:"Climb to "+p.climb[0]+" FT",kind:"ALT",freq:null,alt:p.climb[0],crs:p.climb[1],...on?climbEnd(apt,p,m):{}}); }
function climbEnd(apt,p,m){ const[alt,crs]=p.climb,up=alt-(p.rw?p.rw[2]:(wpt(apt)||{}).elev||0); return destPt(m,crs,clamp(up/360,0.5,5)); }
// The whole of an approach that is only looked at: the runway and the altitude after it, which are not
// waypoints yet, the missed approach and its hold [guide Fig 5-74, 5-98]
function aprPreview(apt,p,trans){ const end=p.climb&&p.climb[0]+"FT",rw=p.rw?{id:p.map,lat:p.rw[0],lon:p.rw[1],kind:"RWY"}:wpt(p.map);
 const up=end&&rw?{id:end,kind:"ALT",crs:p.climb[1],own:true,...climbEnd(apt,p,rw)}:null,tail=Array.isArray(p.more)?legPlaces(p.more,up||rw||wpt(apt)):(p.missed||[]).map(wpt);
 const pts=[...procLegs(p,trans,"APR").map(id=>id===p.map&&rw?rw:wpt(id)),up,...tail].filter(Boolean),at=id=>pts.find(q=>q.id===id)||wpt(id);
 return{at,pts,hold:p.hold&&wpt(p.hold.fix)?{...p.hold,dir:"INBOUND"}:null}; }
globalThis.aprPreview=aprPreview;
// Published altitude restriction [desc,alt1,alt2?] -> VNV target:
// 'B' between targets the lower bound (alt2); all other descriptions
// ('+' at-or-above, '-' at-or-below, blank at, 'V'/'G' GS-intercept)
// target alt1.
function altTarget(r){ return r?(r[0]==="B"&&r[2]!=null?r[2]:r[1]):null; }
// Shows these legs of the loaded approach; their altitudes stay with their fixes.
function setAprLegs(legs){ const L=aprLoaded(),alt=S.mfd.legAlt,d=legs.length-L.legs.length,next={}; if(!d)return;
 for(const k in alt){const i=+k; if(i>=L.start&&i<L.missedStart)L.alt[S.fpl[i]]=alt[k]; else next[i<L.start?i:i+d]=alt[k];}
 S.fpl.splice(L.start,L.legs.length,...legs);
 legs.forEach((id,i)=>{if(L.alt[id]!=null)next[L.start+i]=L.alt[id];}); S.mfd.legAlt=next;
 L.legs=legs; L.mapIdx+=d; L.missedStart+=d; fplCursors(c=>{c.fplCursor=clamp(c.fplCursor,0,S.fpl.length-1);}); }
function procLegs(p,trans,kind){ if(!p)return[]; let legs=[...p.legs];
 if(trans==="VECTORS")return onFinal(legs,p.faf||legs[legs.length-2]);
 const tl=p.transLegs&&p.transLegs[trans];
 if(tl&&tl.length){ // real CIFP transition sequence
   legs=kind==="DEP"?[...legs,...tl.filter(id=>!legs.includes(id))]
                    :[...tl,...legs.slice(legs.lastIndexOf(tl[tl.length-1])+1)]; // on from where the transition ends
 } else if(trans&&wpt(trans)&&!legs.includes(trans))legs=[trans,...legs];
 return legs; }
// The GPS service level of the FAA's file [guide Table 2-1]; an LNAV approach with a
// published descent angle is an LNAV+V [I]. None: not approved for GPS.
const procLevel=p=>p.level==="LNAV"&&p.gp?"LNAV+V":p.level||(/^(RNAV|GPS)/.test(p.name)?"LNAV":null);
// Without SBAS there is LNAV only, whatever is published [guide p. 56, 599, 627]. An approach downgraded past
// its FAF stays so until it is loaded again [I]
const sbasUp=()=>!failOn("sbas")&&!(S.mfd.sbas&&!S.mfd.sbas[2]),needsSbas=v=>["LPV","LP","L/VNAV","LNAV+V"].includes(v);
const procService=p=>{const v=procLevel(p);return needsSbas(v)&&!sbasUp()?"LNAV":v;};
const aprDown=L=>!!L&&needsSbas(L.service)&&(!!L.down||!sbasUp()),aprService=L=>L&&(aprDown(L)?"LNAV":L.service);
// NO GP in place of the glidepath, once past the FAF [guide p. 56]
const noGp=()=>{const L=aprLoaded();return cdiLabel()==="GPS"&&aprDown(L)&&L.service!=="LP"&&onApproach()&&!S.proc.susp&&legTo()>fafIdx();};
Object.assign(globalThis,{noGp,timerEnt});
// Approach = separate region BELOW destination in the FPL [guide]: enroute
// portion stays, header + transition/approach legs + missed legs appended.
// Loading a new approach replaces the old region. LOAD does not navigate it;
// ACTIVATE goes direct to the first approach fix (IAF/transition).
function procRemoveApproach(){ const L=aprLoaded(); if(!L)return false;
 for(const k in S.mfd.legAlt)if(+k>=L.start)delete S.mfd.legAlt[k];
 S.fpl.splice(L.start); if(S.fpl[S.fpl.length-1]!==L.apt)S.fpl.push(L.apt); aprWpts(L.apt,L.p,false); dropOwn(L); fplCursors(c=>{c.fplHead=null;}); if(S.hold&&S.hold.idx>=S.fpl.length)S.hold=null; S.holds=S.holds.filter(h=>h.idx<S.fpl.length); S.proc.loaded.APR=null; S.proc.active=false;
 S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=false;
 if(S.directTo&&S.dtoIndex!=null&&S.dtoIndex>=L.start){S.directTo=null;S.dtoFrom=null;S.dtoIndex=null;S.dtoCourse=null;}
 S.fplActive=clamp(S.fplActive,0,Math.max(S.fpl.length-2,0));
 fplCursors(c=>{c.fplCursor=clamp(c.fplCursor,0,Math.max(S.fpl.length-1,0));}); return true; }
const rwysOf=p=>{const r=Object.keys(p&&p.rwys||{});return r.length?r:["ALL"];};
// Two parts of a route put end to end: a fix they share is there once
function joinLegs(...parts){ return parts.reduce((a,b)=>{const i=b.lastIndexOf(a[a.length-1]);return [...a,...i>=0?b.slice(i+1):b];}); }
// All the fixes of a departure or an arrival [guide p. 206-209, 236-240]
function routeLegs(kind,p,trans,rwy){ const own=(p.rwys||{})[rwy]||[],tl=(p.transLegs||{})[trans]||[];
 return joinLegs(...(kind==="DEP"?[own,p.legs,tl]:[tl,p.legs,own]).filter(x=>x.length),[]).filter(id=>PROCDB[id]===undefined); } // some end on the airport itself, which is listed anyway
// The legs without a fix, from tools/fetch_faa_data.py: "~VA 162.9 800" and the like, among the fixes
function addLegs(all){ for(const[apt,e]of Object.entries(all))for(const[kind,of]of Object.entries(e))for(const[cifp,x]of Object.entries(of)){
 const list=(PROCDB[apt]||={APR:[],ARR:[],DEP:[]})[kind]||=[]; let p=list.find(q=>q.cifp===cifp);
  if(kind!=="APR"){ const none=o=>Object.fromEntries(Object.keys(o).map(k=>[k,[]])); if(!p)list.push(p={name:cifp,cifp,legs:[],trans:[]});
   p.rwys={...none(x.rwys),...p.rwys};p.transLegs={...none(x.transLegs),...p.transLegs};p.trans=[...new Set([...p.trans||[],...Object.keys(x.transLegs)])]; } // the runways and transitions that have no fix too
 if(p)p.more=x; } }
// A course of a leg without a fix may be one through a fix, that the airplane need not come to: "~CA 321 4000 PXR", on the
// 321 course from PXR to 4,000 ft [ARINC 424 FA]. How far along it from the fix the airplane, or another place, is
const alongBy=(n,crs,p=S)=>distNm(n,p)*Math.cos(angDiff(brgTo(n,p),crs)*Math.PI/180);
// Their places: a climb at 360 ft a mile, a heading to the course it meets, or 4 NM for the pilot to end. The names are
// Garmin's, "800FT" and "MANSEQ" [DA62 guide p. 210]; INTRCPT is ours [U]. Two of a name differ by a space that is not drawn.
function legPlaces(tokens,from){ const out=[]; let at=from,alt=from.elev??from.alt??0;
 // A hold at the fix before it, for the pilot to end or until an altitude: "~HAL 2 T1 11500", 1 minute, or D7 for 7 NM [ARINC 424 HA, HM]
 tokens.forEach((t,k)=>{ const o=/^~H[AM]([LR]) ([\d.]+) ([TD])([\d.]+)(?: (\d+))?$/.exec(t); if(o){if(out.length)(out.holds||=[]).push({at:out.length-1,course:+o[2],turn:o[1]==="L"?"LEFT":"RIGHT",mode:o[3]==="T"?"TIME":"DIST",len:+o[4],...o[5]?{to:+o[5]}:{}});return;}
  const m=/^~([A-Z]{2})([LR]?) ([\d.]+)(?: ([\d.]+))?(?: (\S+))?$/.exec(t); if(!m){const w=wpt(t);if(w){out.push(w);at=w;}return;}
  const[,path,turn,c,end,by]=m,crs=+c,kind={A:"ALT",I:"INT",M:"MAN"}[path[1]],q={kind,crs,hdg:path[0]==="V",turn,freq:null,own:true}; let id=kind==="ALT"?end+"FT":kind==="MAN"?"MANSEQ":"INTRCPT",far=4;
  if(by&&wpt(by))q.by=by; if(kind==="ALT"){q.alt=+end;if(q.by)at=destPt(wpt(by),crs,alongBy(wpt(by),crs,at));far=clamp((q.alt-alt)/360,0.5,5);alt=q.alt;}
  else if(kind==="INT"){q.to=+end;const n=wpt(by||tokens[k+1]);far=2;if(n){const o=destPt(n,q.to+180,60);let was=null;for(let d=0;d<30;d+=.1){const p=destPt(at,crs,d),x=Math.sin(angDiff(brgTo(o,p),brgTo(o,n))*Math.PI/180);if(was!=null&&Math.sign(x)!==Math.sign(was)){far=Math.max(d,.5);break;}was=x;}}}
  while(wpt(id)||out.some(w=>w.id===id))id+=MARK;
  Object.assign(q,{id,name:kind==="ALT"?"Climb to "+end+" FT":"Heading "+Math.round(crs)},destPt(at,crs,far)); out.push(q); at=q; });
 return out; }
const dropOwn=o=>{for(const w of o&&o.own||[]){const k=WPTS.findIndex(x=>x.id===w.id&&x.own);if(k>=0)WPTS.splice(k,1);}};
// All of a departure or an arrival, each place of it
function routeWay(kind,p,trans,rwy,apt){ const x=p.more; if(!x||x.rwys===undefined)return routeLegs(kind,p,trans,rwy).map(wpt).filter(Boolean);
 const own=x.rwys[rwy]||[],tl=x.transLegs[trans]||[],t=joinLegs(...(kind==="DEP"?[own,x.legs,tl]:[tl,x.legs,own]).filter(q=>q.length),[]).filter(id=>PROCDB[id]===undefined||id[0]==="~");
 return legPlaces(t,wpt(apt)||{lat:S.lat,lon:S.lon}); }
// The destination airport ends an arrival; with an approach loaded after it, the approach does [guide Fig 5-94, 5-102]
function syncDest(){ const L=aprLoaded(),A=S.proc.loaded.ARR; if(!L)return; const i=L.start-1,there=S.fpl[i]===L.apt;
 if(A&&there&&i===A.start+A.len)fplSplice(i,1);
 else if(!A&&!there)fplSplice(L.start,0,L.apt); }
function procRemove(kind){ if(kind==="APR")return procRemoveApproach();
 const R=S.proc.loaded[kind]; if(!R)return false; fplSplice(R.start,R.len); dropOwn(R); S.proc.loaded[kind]=null; if(kind==="ARR")syncDest(); return true; }
// Room for it in the 99 waypoints of a plan, in place of the one of its kind there is [guide p. 200]
function procFits(kind,apt,p,trans,rwy){ const was=S.proc.loaded[kind],L=aprLoaded(),old=!was?0:kind==="APR"?S.fpl.length-was.start:was.len,n=kind!=="APR"?routeWay(kind,p,trans,rwy,apt).length
  :procLegs(p,trans,kind).length+(p.climb?1:0)+(Array.isArray(p.more)?p.more.filter(t=>!/^~H/.test(t)):p.missed||[]).length;
 return S.fpl.length-old+n+(kind==="DEP"?S.fpl[0]!==apt:!L&&S.fpl[S.fpl.length-1]!==apt)<=99; }
function procApply(kind,apt,p,trans,activate,rwy){
 if(!p)return false;
 if(!procFits(kind,apt,p,trans,rwy||rwysOf(p)[0]))return fmsNote("Flight plan is full. Remove unnecessary waypoints."); // before the old one goes
 if(kind!=="APR"){ procRemove(kind); rwy=rwy||rwysOf(p)[0]; const way=routeWay(kind,p,trans,rwy,apt),own=way.filter(w=>w.own),all=way.map(w=>w.id),legs=way.filter(w=>!w.own).map(w=>w.id),L=aprLoaded(); let start,fixes=all;
  WPTS.push(...own);
  if(kind==="DEP"){ if(S.fpl[0]!==apt)fplSplice(0,0,apt); start=1;
   if(S.fpl[1]===all[all.length-1]&&!(S.airways.length&&S.airways[0].start===1))fplSplice(1,1); }
  else{ const end=L?L.start:S.fpl.length; if(S.fpl[end-1]===apt&&end>1)start=end-1; else{start=end;if(!L){fplSplice(end,0,apt);}}
   if(S.fpl[start-1]===all[0])fixes=all.slice(1); }
  const none=S.fpl.length<=1; if(fixes.length)fplSplice(start,0,...fixes);
  if(none)S.fplActive=0; // it begins a plan that had no leg
  S.proc.loaded[kind]={apt,name:p.name,cifp:p.cifp,arcs:p.arcs,over:p.over,trans:trans||null,rwy,legs,start,len:fixes.length,own}; syncDest();
  for(const{at,...h}of way.holds||[]){const i=start+at-(all.length-fixes.length);loadHold(S.fpl[i],{...h,published:true},i);}
  if(activate)activateLeg(Math.max(start-1,0));
  return true; }
 procRemoveApproach(); // replace previous approach region
 if(S.fpl[S.fpl.length-1]!==apt)S.fpl.push(apt); // approach hangs below destination
 const legs=procLegs(p,trans,kind);
 aprWpts(apt,p,true);
 const tail=Array.isArray(p.more)?legPlaces(p.more,p.climb&&wpt(p.climb[0]+"FT")||wpt(p.map)||wpt(apt)):null,own=(tail||[]).filter(w=>w.own); WPTS.push(...own);
 const missed=[...p.climb?[p.climb[0]+"FT"]:[],...tail?tail.map(w=>w.id):(p.missed||[]).filter(id=>wpt(id))];
 {const A=S.proc.loaded.ARR;if(A&&A.start+A.len===S.fpl.length-1)fplSplice(S.fpl.length-1,1);}
 const start=S.fpl.length;
 S.fpl.push(...legs,...missed);
 S.proc.loaded.APR={apt,own,name:p.name,trans:trans||null,legs,all:legs,alt:{},missed,p,rwy:p.rwy||null,
  freq:/^[HPR]/.test(p.cifp||"")?null:p.freq||null, // RNAV rows of a runway with an ILS carry its frequency
  start,mapIdx:start+legs.length-1,missedStart:start+legs.length,
  faf:p.faf||legs[legs.length-2],service:procLevel(p),hold:p.hold||null,
  reversal:(p.reversal||[]).includes(trans)?p.holds.find(h=>["HF","PI"].includes(h.type)&&legs.includes(h.fix))||null:null,reversed:false};
 S.proc.active=!S.directTo&&legTo()>=start; S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=false; // active once a leg of it is [guide p. 278]
 procTune();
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
 if(i===2)return !L||!L.missed.length||!S.proc.active; // [guide Fig 5-144]
 return false; }
// Departure, Arrival and Approach Information Pages, from the Airport Information Page: to look at, not to load [guide p. 238, 240, 244]
function procInfo(kind,apt){ procKind(kind); Object.assign(S.proc,{info:true,seq:0}); if(apt&&apt!==S.procAirport){S.procAirport=apt;Object.assign(S.proc,{idx:0,trans:0,rwy:0});} S.proc.stage=procList(S.procAirport,kind).length?1:0; }
// The approach of a channel number: its airport and the approach at once [guide p. 242]
function chanEnt(){ const t=S.proc.chan.text; for(const apt of Object.keys(PROCDB)){const i=procList(apt,"APR").findIndex(p=>p.ch&&String(p.ch[0])===t);if(i>=0){S.procAirport=apt;Object.assign(S.proc,{chan:null,idx:i,trans:0,stage:2,shut:false});return "stage";}} return false; }
function chanTurn(d,outer){ const c=S.proc.chan; d=Math.sign(d);
 if(!outer){const n=((+(c.text[c.pos]??(d>0?9:0))+d)%10+10)%10;c.text=c.text.slice(0,c.pos)+n;return;}
 if(d<0&&!c.pos){S.proc.chan=null;S.proc.stage=0;} else if(d>0&&(c.pos===4||c.pos>=c.text.length)){S.proc.chan=null;S.proc.stage=1;S.proc.shut=false;} else c.pos+=d; }
function procOpen(){ S.proc.view="window"; S.proc.into=S.proc.chan=null;
 // guide: with approach loaded, ACTIVATE APPROACH highlighted
 S.proc.option=aprLoaded()&&!S.proc.active?1:3; } // oracle default SELECT APPROACH
function procChooseOption(){ const o=PROC_OPTIONS[S.proc.option];
 if(procOptionDisabled(S.proc.option))return false;
 if(o.startsWith("SELECT")){ procKind(o.includes("APPROACH")?"APR":o.includes("ARRIVAL")?"ARR":"DEP"); return "load"; }
 if(o==="ACTIVATE APPROACH"){ const L=aprLoaded(),go=()=>{ if(!procActivateApproach())return; if(S.fmsUnit==="PFD"){pfdShow("FPL");S.fplCursor=clamp(S.fplActive+1,0,S.fpl.length-1);}else setMfdPage("FPL"); };
  if(L&&S.proc.active&&!S.proc.missedActive&&!S.proc.susp&&legTo()>=L.start)return !fmsConfirm("Are you sure you want to discontinue the current approach?",go,"YES",["NO",()=>{}]); // before the MAP [guide p. 630]
  return procActivateApproach()?"active":false; }
 if(o==="ACTIVATE VECTOR-TO-FINAL")return procVectorToFinal()?"vtf":false;
 if(o==="ACTIVATE MISSED APPROACH")return procMissed()?"missed":false; // [guide p. 246]
 return false; }
// Loading or activating a VOR or ILS/LOC approach tunes it [guide p. 120]:
// GPS on the CDI = NAV1 active, the old frequency to standby (or the two
// swapped); NAV1 or NAV2 on the CDI = standby of that radio.
// A published altitude at a temperature: ICAO Doc 8168's correction, both ways, as in guide Fig 5-100 and 2-41
function tempAlt(alt,elev,temp){ const h=alt-elev; return alt+h*(15-temp-.00198*elev)/(273+temp-.00099*h); } // gives the five altitudes of guide Fig 5-102 to the foot
const MINS=["OFF","BARO","TEMP COMP"],minsApt=()=>aprLoaded()?aprLoaded().apt:S.procAirport;
const minsLast=()=>MINS.indexOf(S.refs.minsMode); // the fields after it: the altitude, and the temperature
const minsAlt=apt=>S.refs.minsMode==="TEMP COMP"&&S.refs.minsTemp!=null?Math.round(tempAlt(S.refs.mins,(wpt(apt||minsApt())||{}).elev||0,S.refs.minsTemp)):S.refs.mins;
function minsMode(d){ S.refs.minsMode=MINS[clamp(minsLast()+d,0,2)]; }
function minsTurn(k,d){ const R=S.refs; // the small knob selects: 0 to 16,000 ft, -59 to 59 degrees [guide p. 77, 242]; by 10 ft [CFII]
 if(k===1)R.mins=clamp(R.mins+10*d,0,16000); else R.minsTemp=clamp((R.minsTemp??15)+d,-59,59); }
// The Selected Course of an approach to a localizer: on a back course the front course, the other way [guide p. 466]
const isBc=L=>/^(B\d|LBC)/.test((L&&L.p||{}).cifp||""),aprCrs=L=>Math.round(wrap360((L.p.crs??finalCourse())+(isBc(L)?180:0)));
function procTune(){ const L=aprLoaded(),f=L&&+L.freq; if(!f)return;
 // and sets the Selected Course; with GPS on the CDI it shows with the next NAV source
 S[S.cdiSource==="GPS"?"crsKept":"crs"]=aprCrs(L);
 const gps=S.cdiSource==="GPS",n=S.nav[gps?0:navIdx(S.cdiSource)];
 if(Math.abs(n.a-f)<0.005)return;
 if(gps)[n.s,n.a]=[n.a,f]; else n.s=f; }
function procActivateApproach(){ const L=aprLoaded(); if(!L)return false;
 if(L.trans==="VECTORS")return procVectorToFinal();
 setAprLegs(L.all);
 procTune();
 // Activating overrides enroute portion: direct to first approach fix
 // (transition/IAF), then sequences through approach [guide/Guy check: yes]
 S.proc.active=true; S.proc.susp=false; S.proc.missedActive=false; S.proc.vtf=false; if(S.hold&&S.hold.published)S.hold=null; L.reversed=false;
 S.fplActive=Math.max(L.start-1,0);
 return dtoActivate(S.fpl[L.start],L.start); }
function procVectorToFinal(){ const L=aprLoaded(); if(!L||!L.faf)return false;
 procTune();
 // Inbound course to FAF becomes active leg: guidance relative to final
 // course line (extended), NOT direct-to FAF [guide]
 S.proc.active=true; S.proc.vtf=true; S.proc.susp=false; S.proc.missedActive=false;
 S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; S.seqSuspended=false; S.obs=false; leaveHold(); if(S.hold&&S.hold.published)S.hold=null;
 {const a=S.afcs;if(a.pitchArmed2||["GS","GP"].includes(a.pitchCoupled)){a.rollCoupled="ROL";a.rollArmed=a.pitchArmed2="";if(a.pitchCoupled!=="ALT")a.pitchCoupled="PIT";}} // [guide p. 465]
 setAprLegs(onFinal(L.all,L.faf)); S.fplActive=fafIdx()-1;
 if(L.freq&&isLocFreq(+L.freq)){ // VTF puts LOC on the CDI [guide p. 63], so its frequency is made active
  const i=S.cdiSource==="VOR2"?1:0,n=S.nav[i],f=+L.freq; if(Math.abs(n.a-f)>=0.005)[n.s,n.a]=[n.a,f];
  cdiToLoc(i); }
 else setCdi("GPS");
 return true; }
function cdiToLoc(i=0){ setCdi("VOR"+(i+1)); S.crs=aprCrs(aprLoaded()); }
function procMissed(){ const L=aprLoaded(); if(!L||!L.missed.length)return false;
 if(cdiLabel().startsWith("LOC"))setCdi("GPS"); // missed activation sequences CDI LOC->GPS, GA/SUSP/PROC alike [guide p481]
 // Sequence to missed approach holding point; legs already in FPL region
 S.proc.active=true; S.proc.susp=false; S.proc.vtf=false; S.proc.missedActive=true; S.proc.turned=false;
 S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; S.seqSuspended=false; leaveHold();
 S.fplActive=L.mapIdx; // leg MAP -> first missed fix
 aprWpts(L.apt,L.p,true); sequenceCheck(); // above the first altitude already: direct to the fix after it
 gpsCrs();
 if(L.hold)loadHold(L.hold.fix,{...L.hold,dir:"INBOUND",published:true},S.fpl.length-1);
 return true; }
function suspPress(){ // OBS softkey reads SUSP: exit hold / resume to missed [guide]
 if(S.hold&&S.hold.active)return exitHold();
 if(manLeg()){const i=legTo(),d=activeDest(); if(i>=S.fpl.length-1)return false; d.lat=S.lat;d.lon=S.lon; nextLeg(i); return true; } // on to the next leg, from here [U]
 if(!S.proc.susp)return false; return procMissed(); }
// The trainer's opening scene: on the way to Caldwell, the RNAV (GPS)
// RWY 22 loaded by the APART transition and activated, so the
// airplane is direct to the IAF with the autopilot engaged in GPS
// and ALT and the approach armed. The pilot owns power, flaps and
// the bugs from there. (The package does not do this: a host gets
// the plain state and sets its own scene.)
function startTrainerApproach(){
 const p=procList("KCDW","APR").find(q=>q.cifp==="R22"),iaf=wpt("APART");
 if(!p||!iaf)return false;
 clearPlan(); S.fpl=["KTEB","KCDW"]; S.fplActive=0; S.procAirport="KCDW";
 Object.assign(S,destPt(iaf,315,8),{alt:3000,altTrue:3000,hdg:135,trk:135,
  hdgBug:135,altBug:3000,ias:105,tas:108,gs:108,vs:0,pitch:0,roll:0,
  throttle:0.62,prop:acft().propDefault??1,mixture:1,cowlFlaps:0,
  flaps:0,flapPos:0,trimIas:105,onGround:false,groundElev:null,paused:false,
  obs:false,hold:null,holds:[],cdiSource:"GPS",ail:0,ele:0,rud:0,brake:0});
 Object.assign(S.afcs,{ap:false,fd:true,cws:false,apr:false,rollCoupled:"ROL",
  rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmedV:"",pitchArmed2:"",
  rollLost:"",pitchLost:"",rollAuto:"",pitchAuto:""});
 _altIndSeen=S.alt;
 if(!procApply("APR","KCDW",p,"APART",true))return false;
 afcsPress("AP"); afcsPress("ALT"); afcsPress("NAV"); afcsCapture();
 afcsPress("APR"); // armed for the final approach course and path
 return S.directTo==="APART"&&S.afcs.ap; }
// Hold entry sector from arrival heading vs inbound course [AIM]:
// direct / teardrop / parallel, mirrored for left turns.
function holdEntry(h,hdg){ const inb=holdInbound(h);
 // Whole degrees, as the track is displayed: a boundary arrival (110/180/
 // 290) must not flip sector on floating-point dust either side of it.
 let rel=((Math.round(hdg)-inb)%360+360)%360; if(h.turn==="LEFT")rel=(360-rel)%360;
 // AIM 5-3-8 (right): direct 180 (70L..110R), teardrop 70, parallel 110
 if(rel<=110||rel>=290)return "DIRECT";
 if(rel<=180)return "TEARDROP";
 return "PARALLEL"; }
// EFC passed: the guide's HOLD EXPIRED message, for a user-defined hold
// [guide app. A]. The EFC is a UTC time of day, so the nearest such time
// is meant [U across midnight, and for an EFC over 12 h out].
function holdExpired(h,now=new Date()){ if(!h||h.published||!/^\d{4}$/.test(h.efc||""))return false;
 const H=+h.efc.slice(0,2),M=+h.efc.slice(2); if(H>23||M>59)return false;
 const diff=(((H*60+M-(now.getUTCHours()*60+now.getUTCMinutes())+720)%1440)+1440)%1440-720;
 return diff<=0; }
// FPL display rows: enroute, approach header, approach legs, missed header,
// missed legs [guide header line]. idx = S.fpl index or null for headers.
const holdTime=m=>String(Math.floor(m)).padStart(2,"0")+":"+String(Math.round(m%1*60)).padStart(2,"0"); // a timed leg
// The rows of the flight plan as the unit lists them: white titles over the
// departure, the enroute part, each airway, the arrival and the approach
// [guide Fig 5-66 to 5-73, 5-88, 5-102], and an empty row to add to at the end.
// The names the unit lists: "RNAV 22GPS LPV", "TIFTO2" [guide Fig 5-94, 5-98]
const procShort=p=>S.proc.kind==="APR"?aprShort(p,procService(p)):p.cifp||p.name;
const procTitle=(kind,L)=>kind==="APR"?L.apt+"-"+aprShort(L.p||L,aprService(L)):kind==="DEP"?[L.apt+"-"+L.rwy,L.cifp,L.trans||L.legs[L.legs.length-1]].filter(Boolean).join("."):[L.apt+"-"+(L.trans||L.legs[0]||""),L.cifp,L.rwy].join(".");
const aprTitle=L=>"Approach - "+procTitle("APR",L);
// "RNAV 35RGPS LPV" [guide Fig 5-98]; a letter goes before the runway, as in the chart's title [I]
const aprShort=(p,service)=>{const[k,r]=aprParts(p),[rwy,v]=r.split(" ");return k+" "+(v?v+" ":"")+rwy+(k==="RNAV"?"GPS":"")+(service?" "+service:"");};
function airwayShown(a){ const to=legTo(),i=to>=0?to:S.fplActive+1; // the To and the Next waypoint always show [guide p. 225]
 return !a.collapsed||[i,i+1].some(k=>k>=a.start&&k<a.start+a.len); }
function fplRows(){ const L=aprLoaded(),{DEP,ARR}=S.proc.loaded,rows=[],title=(kind,label,key)=>rows.push({type:"header",kind,label,idx:null,key:key||kind,sel:kind!=="ENR"});
 const hold=(h,i,o)=>rows.push({type:"hold",idx:null,label:h.pt!=null?"PROC TURN":"HOLD",...h.pt!=null?{pt:h.pt}:{},course:holdInbound(h),mode:h.mode,len:h.len,turn:h.turn,key:"HOLD"+i,of:i,sel:true,...o});
 let titled=false;
 S.fpl.forEach((id,i)=>{ const a=S.airways.find(a=>i>=a.start&&i<a.start+a.len),inApr=L&&i>=L.start;
  if(DEP&&i===DEP.start-1){title("DEP","Departure - "+procTitle("DEP",DEP));titled=true;}
  else if(L&&i===L.start)title("APR",aprTitle(L));
  else if(ARR&&i===ARR.start)title("ARR","Arrival - "+procTitle("ARR",ARR));
  else if(a&&i===a.start){const open=airwayShown(a);title("AWY","Airway - "+a.id+"."+S.fpl[a.start+a.len-1]+(open?"":" (collapsed)"),"AWY"+a.start);rows[rows.length-1].awy=a;titled=true;}
  else if(titled&&!a&&!inApr&&!(ARR&&i>ARR.start)&&(DEP&&i===DEP.start+DEP.len||S.airways.some(a=>i===a.start+a.len)))title("ENR","Enroute");
  if(a&&i<a.start+a.len-1&&!airwayShown(a))return;
  rows.push({type:"wpt",idx:i,id,key:i,sel:true,ind:a?2:inApr?1:0,from:a&&!airwayShown(a)?a.start:null,region:L?(i>=L.missedStart?"missed":i>=L.start?"approach":"enroute"):"enroute"});
  const mine=holdsAt(i)[0]; if(mine)hold(mine,i,{});
  else if(i===reversalIdx())hold({...L.reversal,dir:"INBOUND"},i,{});
  else if(L&&L.hold&&L.missed.length&&i===S.fpl.length-1)hold({...L.hold,dir:"INBOUND"},i,{}); });
 rows.push({type:"blank",idx:S.fpl.length,key:S.fpl.length,sel:true}); return rows; }
const fplAt=()=>{const r=fplRows();return Math.max(0,r.findIndex(x=>S.fplHead!=null?x.key===S.fplHead:x.idx===S.fplCursor));};
// Large knob: the next row; on the MFD each waypoint's altitude comes after its name [I]
function fplTurn(d,alt){ const rows=fplRows(); let i=fplAt();
 if(S.fplHead==="NAME"){if(d>0){const r=rows.find(x=>x.sel);S.fplHead=r.idx==null?r.key:null;if(r.idx!=null)S.fplCursor=r.idx;}return;}
 if(alt&&d<0&&i===rows.findIndex(x=>x.sel)&&!S.fplAlt){S.fplHead="NAME";return;} // above the first row: the plan's comment [guide p. 217]
 if(S.vnv.edit){ S.vnv.field+=Math.sign(d); if(S.vnv.field<0)S.vnv.edit=false; S.vnv.field=clamp(S.vnv.field,0,1); return; } // past the last row: the VNV profile box [guide p. 232]
 for(let n=Math.abs(d);n--;){
  if(alt&&rows[i].type==="wpt"&&S.fplAlt===(d<0)){S.fplAlt=!S.fplAlt;continue;}
  let k=i;do k+=Math.sign(d);while(rows[k]&&!rows[k].sel);
  if(!rows[k]){if(alt&&d>0){S.vnv.edit=true;S.vnv.field=0;}break;} i=k; S.fplAlt=!!alt&&d<0&&rows[i].type==="wpt"; }
 const r=rows[i]; S.fplHead=r.idx==null?r.key:null; if(r.idx!=null)S.fplCursor=r.idx; }
// DTK and DIS as listed: dashes behind the airplane, what is left on the active
// leg, the whole of a collapsed airway [guide p. 225, Fig 5-85]
const holdingAt=i=>!!(S.hold&&S.hold.active&&S.hold.idx===i); // its fix has dashes, the hold has the numbers [guide Fig 5-149]
function legShown(r){ const i=r.idx,to=vnvFrom(); if(!(i>0)||i>=S.fpl.length||holdingAt(i))return null;
 if(to>=0&&i<to||to>=0&&i<=S.fplActive&&!S.directTo&&!S.proc.vtf)return null;
 const leg=k=>{const w=wpt(S.fpl[k]),q=k===to?{dis:arcNow()?legLeft():distNm({lat:S.lat,lon:S.lon},w),dtk:Math.round(dtkLeg())}:legStats(k-1)||{dis:0,dtk:0};return w&&(w.hdg||w.kind==="MAN")?{...q,dtk:Math.round(w.crs),dis:w.kind==="MAN"?0:q.dis}:q;};
 let dis=0,cum=0; for(let k=r.from??i;k<=i;k++)dis+=leg(k).dis; for(let k=to>=0?to:1;k<=i;k++)cum+=leg(k).dis;
 return{dtk:r.from!=null&&r.from<i?null:leg(i).dtk,dis,cum,ete:S.gs>5?dis/S.gs:0,eteAll:S.gs>5?cum/S.gs:0}; }
// CLR on a row [guide p. 214-215, 228]
function fplClear(){ if(S.fplHead==="NAME"){S.fplName="";return true;}
 const r=fplRows()[fplAt()]; if(!r||r.type==="blank")return false;
 if(S.fplAlt&&r.type==="wpt")return altClear(r.idx);
 if(r.type==="wpt")return fmsConfirm(r.id==="PPOS-H"?"Remove Holding Pattern?":"Remove "+r.id+"?",()=>fplDelete(r.idx));
 if(r.kind==="AWY")return fmsConfirm("Remove "+r.label.slice(9).replace(" (collapsed)","")+"?",()=>fplSplice(r.awy.start,r.awy.len));
 if(r.type==="hold")return fmsConfirm(r.pt!=null?"Remove Procedure Turn?":"Remove Holding Pattern?",()=>{const L=aprLoaded(); if(holdsAt(r.of).length)removeHold(r.of); else if(L&&r.of===reversalIdx())L.reversal=null; else if(L)L.hold=null;});
 return fmsConfirm("Remove "+r.label.replace(/^\w+ - /,"")+" from flight plan?",()=>procRemove(r.kind)); }
// ENT on a waypoint, or ACT LEG: the leg TO it [guide p. 222]
function askLeg(i){ if(!(i>0)||i>=S.fpl.length)return false; return fmsConfirm(S.fpl[i-1]+" \u2192 "+S.fpl[i],()=>activateLeg(i-1),"ACTIVATE"); }
function invertPlan(){ if(aprLoaded())procRemoveApproach(); if(S.fpl.length<2)return false; // the airways' titles go [guide p. 204]; an arrival's and a departure's too [I]
 const legs=[...S.fpl].reverse().filter(id=>!(wpt(id)||{}).own&&id!=="PPOS-H"); if(S.fpl.includes("PPOS-H"))dropPpos(); clearPlan(); S.fpl=legs.filter(id=>wpt(id)); // the climbs and headings of a procedure have no place without it
 fplCursors(c=>{c.fplCursor=1;}); gpsCrs(); return true; }
// Stored flight plans keep their airways and procedures, not their altitudes [guide p. 230]
function planSave(){ const L=aprLoaded(),{DEP,ARR}=S.proc.loaded,copy=o=>o&&{...o};
 return{...S.fplName?{name:S.fplName}:{},atk:S.fpl.map(atkAt).filter(Boolean).map(copy),holds:[...S.hold&&S.hold.idx!=null&&!S.hold.once?[S.hold]:[],...S.holds].map(h=>({...h,active:false})),legs:L?[...S.fpl.slice(0,L.start),...ARR?[L.apt]:[]]:[...S.fpl],airways:S.airways.map(copy),DEP:copy(DEP),ARR:copy(ARR),APR:L&&{apt:L.apt,cifp:L.p.cifp,trans:L.trans}}; }
function planLoad(p){ clearPlan(); S.fplName=p.name||""; for(const w of[...p.atk||[],...(p.DEP||{}).own||[],...(p.ARR||{}).own||[]])if(!wpt(w.id))WPTS.push({...w}); S.fpl=[...p.legs]; S.airways=(p.airways||[]).map(a=>({...a})); for(const k of ["DEP","ARR"])S.proc.loaded[k]=p[k]?{...p[k]}:null; fplCursors(c=>{c.fplCursor=Math.min(1,S.fpl.length);});
 if(p.APR)procApply("APR",p.APR.apt,procList(p.APR.apt,"APR").find(x=>x.cifp===p.APR.cifp),p.APR.trans); S.mfd.legAlt={}; S.holds=(p.holds||[]).filter(h=>h.idx<S.fpl.length).map(h=>({...h})); gpsCrs(); return true; }
const planName=p=>p&&p.name||[p&&p.legs[0],p&&p.legs.length>1&&p.legs[p.legs.length-1]].map(id=>id||"_____").join(" / ");
// The Flight Plan Catalog: 99 places, a deleted plan leaves its own empty [guide p. 194, 212]
const catUsed=()=>S.mfd.catalog.filter(Boolean).length;
function catPut(p){ const l=S.mfd.catalog; let i=0; while(l[i])i++; l[i]=p; catKeep(); return i; } // in the first empty one [guide p. 212]
function catDrop(i){ const l=S.mfd.catalog; l[i]=null; while(l.length&&!l[l.length-1])l.pop(); catKeep(); }
function catKeep(){ try{ if(typeof localStorage!=="undefined")localStorage.setItem("g1000fpl",JSON.stringify(S.mfd.catalog)); }catch(e){} }
try{ if(typeof localStorage!=="undefined"){const v=JSON.parse(localStorage.getItem("g1000fpl")||"null"); if(Array.isArray(v))S.mfd.catalog=v.map(p=>p&&Array.isArray(p.legs)?p:null);} }catch(e){}
// Garmin's published flight plan file (FlightPlan v1): waypoints and their order, no
// procedures and no airways [guide p. 199]
const FPL_TYPES={APT:"AIRPORT",VOR:"VOR",NDB:"NDB",FIX:"INT"};
function fplXml(p){ const V=planView(p).pts.filter(w=>!noFix(w)&&w.kind!=="ATK"&&w.kind!=="RWY"),esc=s=>unmarked(String(s)).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"),type=w=>FPL_TYPES[w.kind]||"USER WAYPOINT",seen=new Set();
 return `<?xml version="1.0" encoding="utf-8"?>\n<flight-plan xmlns="http://www8.garmin.com/xmlschemas/FlightPlan/v1">\n  <created>${new Date().toISOString().slice(0,19)}Z</created>\n  <waypoint-table>\n${V.filter(w=>!seen.has(w.id)&&seen.add(w.id)).map(w=>`    <waypoint><identifier>${esc(w.id)}</identifier><type>${type(w)}</type><country-code></country-code><lat>${w.lat.toFixed(6)}</lat><lon>${w.lon.toFixed(6)}</lon><comment></comment></waypoint>`).join("\n")}\n  </waypoint-table>\n  <route>\n    <route-name>${esc(planName(p).replace(/ \/ /g," ").replace(/_/g,"").slice(0,25))}</route-name>\n    <flight-plan-index>1</flight-plan-index>\n${V.map(w=>`    <route-point><waypoint-identifier>${esc(w.id)}</waypoint-identifier><waypoint-type>${type(w)}</waypoint-type><waypoint-country-code></waypoint-country-code></route-point>`).join("\n")}\n  </route>\n</flight-plan>\n`; }
// A waypoint this data doesn't have comes in with its own place; one of the same name
// somewhere else is renamed [guide p. 199]
function fplParse(xml,said={}){ const un=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").trim(),tag=(s,t)=>{const m=new RegExp("<"+t+"[^>]*>([^<]*)</"+t+">").exec(s);return m?un(m[1]):"";},map={};
 if(!/<flight-plan[\s>]/.test(xml))return null;
 for(const s of xml.match(/<waypoint>[\s\S]*?<\/waypoint>/g)||[]){ const id=tag(s,"identifier").toUpperCase(),lat=parseFloat(tag(s,"lat")),lon=parseFloat(tag(s,"lon")),at={lat,lon},own=hostNav()&&wptsFrom(id).find(w=>identOf(w.id)===id&&distNm(w,at)<=1)||wpt(id);
  if(!/^[A-Z0-9]{1,12}$/.test(id)||!(Math.abs(lat)<=90&&Math.abs(lon)<=180))continue; let to=own&&distNm(own,at)<=1?own.id:id;
  if(own&&distNm(own,at)>1){let n=1;while(wpt(to=id.slice(0,5)+n)&&distNm(wpt(to),at)>1)n++;said.renamed=true;}
  if(!wpt(to))WPTS.push({id:to,name:tag(s,"comment").slice(0,25),lat,lon,kind:"USER",freq:null}); map[id]=to; }
 const pts=xml.match(/<route-point>[\s\S]*?<\/route-point>/g)||[],all=pts.map(s=>map[tag(s,"waypoint-identifier").toUpperCase()]).filter(Boolean),legs=all.slice(0,99);
 if(said)Object.assign(said,{lost:all.length<pts.length,cut:all.length>99,only:!pts.length&&!!Object.keys(map).length}); return legs.length?{legs}:null; }
// Work on a plan that is not the one being flown: it takes that one's place for the time
// of `fn`, so everything that edits or reads the active plan does for a stored one too
function inPlan(p,fn){ const keep={},mfd={},was={proc:{...S.proc},vnv:{...S.vnv},refs:{...S.refs},com:JSON.stringify(S.nav||null)},w=[...WPTS];
 for(const k of Object.keys(S))if(!["fmsAsk","mfd","proc","vnv","refs","nav"].includes(k))keep[k]=S[k]; for(const k of ["legAlt","page","cursorOn","menu","prevPage"])mfd[k]=S.mfd[k];
 S.recent=[...S.recent]; keep.fplCur=JSON.parse(JSON.stringify(S.fplCur));
 try{ planLoad(p); return fn(); }
 finally{ const recent=S.recent; Object.assign(S,keep); S.recent=recent; Object.assign(S.mfd,mfd); Object.assign(S.proc,was.proc); Object.assign(S.vnv,was.vnv); Object.assign(S.refs,was.refs); if(S.nav)Object.assign(S.nav,JSON.parse(was.com)); WPTS.length=0; for(const x of w)WPTS.push(x); } }
// What the catalog and the Stored Flight Plan page show of one
const planViews=new WeakMap();
function planView(p){ if(!p)return{rows:[],pts:[],dis:0}; let v=planViews.get(p); if(v)return v;
 v=inPlan(p,()=>{ const at=S.fpl.map(id=>{const w=wpt(id);return w&&{...w};}); let dis=0;
  const rows=fplRows().map(r=>{ if(r.type!=="wpt")return r; const i=r.idx,a=at[i-1],b=at[i]; let d=0; for(let k=r.from??i;k<=i;k++)if(k>0&&at[k-1]&&at[k])d+=distNm(at[k-1],at[k]);
   const set=S.mfd.legAlt[i],pub=pubAltAt(i); return{...r,role:legRole(i),how:(pubAlt(i)||{}).how,dtk:a&&b&&!(r.from!=null&&r.from<i)?Math.round(brgTo(a,b)):null,dis:i?d:null,alt:typeof set==="number"?set:pub??null,own:typeof set==="number"}; });
  for(let k=1;k<at.length;k++)if(at[k-1]&&at[k])dis+=distNm(at[k-1],at[k]);
  return{rows,pts:at.filter(Boolean),dis,airways:S.airways.map(a=>({id:a.id,pts:at.slice(Math.max(a.start-1,0),a.start+a.len).filter(Boolean)}))}; });
 planViews.set(p,v); return v; }
// Change stored plan `i`; a question asked on the way is answered in that plan too
function planEdit(i,fn){ const p=S.mfd.catalog[i],ask0=S.fmsAsk; if(!p)return false; let out;
 S.mfd.catalog[i]=inPlan(p,()=>{out=fn();return planSave();}); const q=S.fmsAsk;
 if(q&&q!==ask0&&q.act){const act=q.act;q.act=()=>planEdit(i,act);} catKeep(); return out; }
// --- Select Airway [guide p. 202-204, 259] ---
const AWY_ORDER=id=>/^[VT]/.test(id)?0:/^[JQ]/.test(id)?2:1; // low, all altitudes, high
function airwaysAt(id){ if(!id)return[];
 return[...new Set(navAirways().filter(a=>a.f.includes(id)).map(a=>a.id))].sort((a,b)=>AWY_ORDER(a)-AWY_ORDER(b)||(a<b?-1:1)); }
const airwayWith=(id,...fixes)=>navAirways().find(a=>a.id===id&&fixes.every(f=>a.f.includes(f)));
// The airway starts at the waypoint ahead of the cursor, not one of an arrival or an approach
function airwayEntry(){ const i=S.fplHead!=null?-1:S.fplCursor-1,L=aprLoaded(),{ARR}=S.proc.loaded,id=S.fpl[i];
 return id&&airwaysAt(id).length&&!(L&&i>=L.start)&&!(ARR&&i>=ARR.start)?id:null; }
function awyOpen(unit,into=null){ const r=into!=null&&catRowAt(); if(into!=null&&!(r&&r.idx!=null))return false;
 const at=r?r.idx:S.fplCursor,look=()=>({entry:airwayEntry(),next:S.fpl[at]}),{entry,next}=r?inPlan(S.mfd.catalog[into],()=>{S.fplHead=null;S.fplCursor=at;return look();}):look(); if(!entry)return false; const list=airwaysAt(entry);
 const i=list.findIndex(a=>next&&airwayWith(a,entry,next)); // the plan's own next waypoint tells which
 S.wpe=null; S.awy={unit,into,at,entry,list,ai:Math.max(i,0),field:0,next}; awyExits(); return true; }
function awyExits(){ const w=S.awy,a=airwayWith(w.list[w.ai],w.entry); w.exits=a.f; const e=a.f.indexOf(w.entry),n=a.f.indexOf(w.next); w.ei=n>=0&&n!==e?n:e+1<a.f.length?e+1:e-1; }
function awyTurn(d){ const w=S.awy,e=w.exits.indexOf(w.entry);
 if(w.field===0){w.ai=clamp(w.ai+d,0,w.list.length-1);awyExits();}
 else if(w.field===1){let i=w.ei+d;if(i===e)i+=Math.sign(d);if(w.exits[i])w.ei=i;} }
function awyEnt(){ const w=S.awy; if(w.field<2){w.field++;return true;}
 const add=()=>fplAddAirway(w.list[w.ai],w.entry,w.exits[w.ei],w.at); S.awy=null; if(w.into!=null)return planEdit(w.into,add);
 const ok=add(); if(ok){S.fplCursor=clamp(w.at,0,S.fpl.length);if(w.unit==="MFD")S.mfd.cursorOn=false;} return ok; } // the cursor is off again [guide p. 261]
// --- Entering an identifier with the knobs [guide p. 190-191, 202] ---
// Small knob clockwise: letters, large knob: the next place; counter-clockwise
// first: the FPL, NRST, RECENT, USER and AIRWAY lists.
const WPE_CHARS="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
function wpeTabs(){ const a=S.airways.find(a=>{const t=legTo();return t>=a.start&&t<a.start+a.len;});
 const l=[...a?[["AIRWAY",S.fpl.slice(a.start,a.start+a.len)]]:[],["FPL",[...new Set(S.fpl)].filter(id=>!noFix(wpt(id)))],["NRST",nearestApt().slice(0,15).map(a=>a.id)],["RECENT",S.recent],["USER",WPTS.filter(w=>w.kind==="USER").map(w=>w.id)]].filter(([t,x])=>t!=="USER"||x.length);
 if(S.wpe&&S.wpe.use==="WPT")return l.map(([t,ids])=>[t,ids.filter(id=>(wpt(id)||{}).kind===WPT_KIND[S.mfd.page])]);
 return S.wpe&&S.wpe.use==="PROC"?l.map(([t,ids])=>[t,ids.filter(id=>PROCDB[id])]).filter(([t])=>t!=="USER"&&t!=="AIRWAY"):l; }
// The cursor is on the list's name (row -1) until the large knob takes it into the list
function wpeOpen(unit,d,use){ S.wpe={unit,use,text:"",pos:0,tab:null,row:-1}; if(d<0)S.wpe.tab=wpeTabs().findIndex(([t])=>t==="FPL"); }
function wpeTurn(d,outer){ const e=S.wpe; if(e.dup){e.dup.at=clamp(e.dup.at+Math.sign(d),0,e.dup.l.length-1);return;} const step=(s,at,set)=>{const i=set.indexOf(s[at]),n=set.length;return s.slice(0,at)+set[i<0?(d>0?0:n-1):(i+d+n)%n];};
 if(e.fac!=null){ const w=wpeMatch(),full=w?facOf(w,e.city):""; // the facility's name, then the city [guide p. 166, 190]
  if(outer&&d>0&&!e.city&&w&&e.fac===full&&e.fpos>=Math.min(full.length,21)){Object.assign(e,{city:true,fac:"",fpos:0,was:w.id});return;}
  if(outer&&d<0&&!e.fpos&&e.city){Object.assign(e,{city:false,fac:"",was:w?w.id:e.was});return;}
  if(!outer)e.fac=step(e.fac,e.fpos,WPE_CHARS+" "); else if(d<0&&!e.fpos)e.fac=null; else{if(d>0&&e.fpos>=e.fac.length&&w)e.fac=full.slice(0,e.fpos+1);e.fpos=clamp(e.fpos+Math.sign(d),0,Math.min(e.fac.length,21));} return; }
 if(e.tab!=null){ const tabs=wpeTabs(); if(outer)e.row=clamp(e.row+d,-1,tabs[e.tab][1].length-1); else{e.tab=clamp(e.tab+d,0,tabs.length-1);e.row=-1;} return; }
 if(outer){ e.fresh=false; if(d>0&&!e.only&&e.pos>=Math.min(e.text.length,5)&&(e.pos===5||!wpeMatch()||identOf(wpeMatch().id).length<=e.pos)){const w=wpeMatch();Object.assign(e,{fac:"",fpos:0,was:w&&w.id});return;} // past the identifier
  if(d>0&&e.pos>=e.text.length){const w=wpeMatch();if(w)e.text=identOf(w.id).slice(0,e.pos+1);} e.pos=clamp(e.pos+Math.sign(d),0,Math.min(e.text.length,5)); return; }
 if(e.fresh)Object.assign(e,{fresh:false,text:"",pos:0});
 const i=WPE_CHARS.indexOf(e.text[e.pos]),n=WPE_CHARS.length,k=i<0?(d>0?0:n-1):(i+d+n)%n; e.text=e.text.slice(0,e.pos)+WPE_CHARS[k]; }
function wpeType(ch){ const e=S.wpe; if(e.dup)return; if(e.fresh)Object.assign(e,{fresh:false,text:"",pos:0}); if(e.fac!=null){if(e.fac.length<22){e.fac=e.fac.slice(0,e.fpos)+ch;e.fpos=Math.min(e.fac.length,21);}return;} if(e.tab!=null)Object.assign(e,{tab:null,text:"",pos:0}); if(e.text.length<6){e.text+=ch;e.pos=Math.min(e.text.length,5);} }
function wpeBack(){ const e=S.wpe; if(e.dup){e.dup=null;return;} if(e.fac!=null){if(e.fac){e.fac=e.fac.slice(0,-1);e.fpos=e.fac.length;}else if(e.city)e.city=false;else e.fac=null;return;} e.fresh=false; e.text=e.text.slice(0,-1); e.pos=e.text.length; if(!e.text)S.wpe=null; }
// All that begin that way, the source's too
const wptsFrom=(q,kind)=>{ const l=WPTS.filter(w=>w.id.startsWith(q)&&(!kind||w.kind===kind)&&!noFix(w)&&!["ATK","RWY"].includes(w.kind)); if(!NAVD.source)return l;
 const has=new Set(l.map(w=>w.id)); return[...l,...(NAVD.source.starting?.(q,kind)||[]).filter(p=>!has.has(p.id)).map(navPoint)]; };
// The waypoint entered so far: its own, else the nearest that begins that way
// All of the same identifier, nearest first [guide p. 166]
function wpeDups(w){ const p=S.wpe.use; return !w||w.kind==="USER"&&p==="WPT"?[]:wptsFrom(identOf(w.id)).filter(x=>identOf(x.id)===identOf(w.id)&&(p==="PROC"||p==="WPT"?x.kind===w.kind:true)).sort((a,b)=>distNm(S,a)-distNm(S,b)); }
function wpeMatch(){ const e=S.wpe; if(!e||/^WPT(NEW|REN)$/.test(e.use))return null; if(e.dup)return e.dup.l[e.dup.at]; if(e.tab!=null)return wpt((wpeTabs()[e.tab]||[0,[]])[1][e.row])||null;
 const own={lat:S.lat,lon:S.lon},kind=e.use==="WPT"?WPT_KIND[S.mfd.page]:e.use==="PROC"&&!e.fac?"APT":null;
 if(e.fac)return facMatch(e.fac,e.use==="PROC",kind,e.city); if(e.fac===""&&e.was)return wpt(e.was);
 if(kind&&e.text){return wptsFrom(e.text,kind).sort((a,b)=>(identOf(b.id)===e.text)-(identOf(a.id)===e.text)||distNm(own,a)-distNm(own,b))[0]||null;}
 return e.text?wpt(e.text)||dtoMatches(e.text)[0]||null:null; }
// The first facility name in the alphabet that begins that way, or the first city, the nearest of two alike
const facOf=(w,city)=>((city?w.city:w.name)||"").toUpperCase();
function facMatch(s,apt,kind,city){ const own={lat:S.lat,lon:S.lon},up=w=>facOf(w,city); let best=null;
 for(const w of NAVD.source?.named?[...WPTS,...(NAVD.source.named(s,{city:!!city,airport:!!apt})||[]).map(navPoint)]:WPTS){if(!up(w)||kind&&w.kind!==kind||!["APT","VOR","NDB","USER"].includes(w.kind)||apt&&!PROCDB[w.id]||!up(w).startsWith(s))continue;if(!best||up(w)<up(best)||up(w)===up(best)&&distNm(own,w)<distNm(own,best))best=w;} return best; }
function wpeEnt(){ if(S.wpe.tab!=null&&S.wpe.row<0){wpeTurn(1,true);return true;} // from the list's name into the list [I]
 const w=wpeMatch(),u=S.wpe.use,D=S.wpe.dup?[]:wpeDups(w); if(D.length>1){S.wpe.dup={l:D,at:0};return true;}
 if(w&&NAVD.source)wpt(w.id); // it is one of the waypoints from now on
 if(S.wpe.dup&&WPTS.includes(w))_wptAt.set(w.id,WPTS.indexOf(w)); // that one, from now on wherever the identifier is used [I]
 if(/^WPT/.test(u))return wptGot(w,S.wpe);
 if(!w||u==="PROC"&&!PROCDB[w.id])return false; S.wpe=null;
 if(u==="RAIM"){recall(w.id);return raimSet("wpt",w.id);}
 if(u==="TRIP")return tripGot(w.id);
 if(u==="CPF"){Object.assign(S.fplWin,{id:w.id,to:closestPoint(w.id)});recall(w.id);return true;}
 if(u==="PROC"){Object.assign(S.proc,{idx:0,trans:0,rwy:0,shut:false});S.procAirport=w.id;recall(w.id);if(procList(w.id,S.proc.kind).length)S.proc.stage=1;return true;}
 if(u==="DTO"){const same=S.dtoWin.id===w.id;Object.assign(S.dtoWin,{id:w.id,stage:"activate",hold:false,...same?{}:{idx:null,crs:null}});if(!same)dtoOwnAlt();return true;}
 if(u==="CAT"){recall(w.id);const r=catRowAt();if(planEdit(S.mfd.catCursor,()=>r&&r.idx!=null&&fplAdd(w.id,r.idx)))S.mfd.catRow=planView(catPlan()).rows.findIndex(x=>x.idx===r.idx+1&&x.sel);return true;}
 if(u==="DTO"){const same=S.dtoWin.id===w.id;Object.assign(S.dtoWin,{id:w.id,stage:"activate",...same?{}:{idx:null,crs:null}});return true;}
 return fplAdd(w.id,S.fplCursor); } // in front of the highlighted one, which stays highlighted [guide p. 201]
// "Turn right to 262\u00b0 in 7 seconds" from 10 s before the turn, "Next DTK" for a small one [guide p. 263, 595]
// What is not set for the loaded approach [guide p. 603-604]. When each comes is not in the guide: from 15 NM of the FAF, as
// the switch from GPS to the localizer; which NAV is on the CDI matters once the FAF is ahead [U]
function aprSetup(){ const L=aprLoaded(),faf=L&&wpt(L.faf); if(!faf||noPos()||S.proc.missedActive||S.proc.susp||S.hold&&S.hold.active||distNm(S,faf)>15)return[];
 if(!S.proc.active)return["APR INACTV - Approach is not active."]; const need=+L.freq,lab=cdiLabel(); if(!need||legTo()>L.mapIdx)return[];
 const on=S.nav.findIndex(n=>Math.abs(n.a-need)<0.005); if(on<0)return["SLCT FREQ - Select appropriate frequency for approach."];
 if(lab==="GPS"||navIdx(lab)!==on&&Math.abs(S.nav[navIdx(lab)].a-need)>0.005)return legTo()>=fafIdx()?["SLCT NAV - Select NAV on CDI for approach."]:[];
 const crs=L.p&&L.p.crs||finalCourse(),loc=lab.startsWith("LOC")&&(locOf(lab)||{});
 return loc&&Math.abs(angDiff(S.crs,crs))>10?["CHECK CRS - Database course for "+lab+" / "+(loc.ident||L.apt)+" is "+ang3(crs)+"."]:[]; }
// Status box, "Arriving at waypoint": at the distance set, for 10 seconds [I]; with the alert off some 10 seconds before the last one [guide p. 37]
function arriving(){ if(S.setup.arvAlert==="ON")return S.arvAt!=null&&S.time-S.arvAt<10;
 const w=wayAhead(),d=activeDest(); return w.length>1&&d&&!noPos()&&w[w.length-1].id===d.id&&d.kind!=="ALT"&&S.gs>20&&distNm(S,d)/S.gs*3600<=10; }
// A turn that takes more than 25 degrees of bank to stay on the course, 15 seconds ahead [guide p. 603; the 25 I]
function steepAhead(){ const i=legTo(),w=i>0&&!S.proc.vtf&&planPt(i),b=w&&planPt(i+1),L=aprLoaded(); if(!w||!b||S.gs<30||noPos()||S.cdiSource!=="GPS"||S.obs||L&&i===L.mapIdx||[w,b].some(noFix)||holdFor(i)||S.hold&&S.hold.active)return false;
 const inb=S.directTo?brgTo(S,w):crsInto(i),t=Math.abs(angDiff(crsOut(i),inb)),r=S.gs*S.gs/(11.26*Math.tan(25*Math.PI/180))/6076,lead=r*Math.tan(Math.min(t,170)/2*Math.PI/180);
 if(t<150&&lead<=distNm(w,b)*.5)return false; const arc=turnAhead(),left=arc?arc.left:legLeft(); return left>=0&&left/S.gs*3600<=15; }
function turnPrompt(){ if(arriving())return "Arriving at waypoint"; const h=holdFor(legTo());
 // The entry the unit recommends, in the Navigation Status Box before the
 // fix is crossed [G1000 Pilot's Training Guide, Procedures]; how long
 // before is not stated [U: a minute out, by groundspeed].
 if(h&&h.pt==null&&!(S.hold&&S.hold.active)&&S.cdiSource==="GPS"){const d=wpt(h.fix),dis=d?distNm(S,d):null;
  if(dis!=null&&S.gs>20&&dis/S.gs*3600<=60)return "HOLD "+holdEntry(h,S.trk);}
 const t=!(h&&h.pt==null)&&S.cdiSource==="GPS"&&turnAhead(); if(!t||t.secs>10||S.hold&&S.hold.active)return "";
 const crs=navAng((t.crs)),n=Math.max(0,Math.ceil(t.secs)),big=Math.abs(t.turn)>=10;
 return (big?"Turn "+(t.turn>0?"right":"left")+" to "+crs:"Next DTK "+crs)+(n<1?" now":" in "+n+" seconds"); }
// Loading page: 0 airport, 1 procedure, then transition and minimums (approach),
// transition and runway (arrival) or runway and transition (departure)
// [guide p. 237-243], 4 LOAD? or ACTIVATE?
const procField=(kind,stage)=>stage===2?(kind==="DEP"?"rwy":"trans"):stage===3?{APR:"mins",ARR:"rwy",DEP:"trans"}[kind]:"";
// VECTORS first, then the transitions that begin at an IAF [guide Fig 5-131]
const iafOf=(p,t)=>!p||!t||t==="VECTORS"?null:p.iaf&&t in p.iaf?p.iaf[t]:t;
const transOf=p=>{const l=p&&p.trans||[],rank=t=>t==="VECTORS"?0:iafOf(p,t)===t?1:2;return S.proc.kind==="APR"?[...l].sort((a,b)=>rank(a)-rank(b)):l;};
// The list open under the field the cursor is on: [text, small letters after it]. CLR or
// pushing the knob closes it, the small knob opens it again [guide p. 242, 244]
function procChoices(){ const P=S.proc,p=procSel(),f=P.stage===1?"proc":procField(P.kind,P.stage); if(P.view!=="load"||P.shut)return null;
 const l=f==="proc"?procList(S.procAirport,P.kind).map(q=>[procShort(q),""]):f==="trans"?transOf(p).map(t=>[t,P.kind==="APR"&&iafOf(p,t)===t?"iaf":""]):f==="rwy"&&p?rwysOf(p).map(r=>[r,""]):[];
 return l.length?{items:l,at:f==="proc"?P.idx:f==="trans"?P.trans:P.rwy||0}:null; }
const procRwy=()=>rwysOf(procSel())[S.proc.rwy||0]||"ALL",procTrans=()=>transOf(procSel())[S.proc.trans]??null;
function procKind(kind){ const look=()=>{const L=aprLoaded(),{ARR}=S.proc.loaded,to=PROCDB[S.directTo]?S.directTo:null; // the airport flown direct to, else the destination [guide p. 167, 236]
  return{now:S.proc.loaded[kind],apt:kind==="DEP"?S.fpl[0]||to:to||(L?L.apt:ARR?ARR.apt:S.fpl[S.fpl.length-1])};},{apt,now}=S.proc.into!=null?inPlan(S.mfd.catalog[S.proc.into],look):look();
 Object.assign(S.proc,{kind,chan:null,view:"load",stage:0,idx:0,trans:0,rwy:0,mf:0,shut:false}); if(apt&&PROCDB[apt]){S.procAirport=apt;if(procList(apt,kind).length)S.proc.stage=1;} // its list at once [guide p. 268]
 // What is loaded there is still chosen, its transition too, so going through the fields again doesn't turn it into VECTORS [I]
 const i=now&&now.apt===S.procAirport?procList(now.apt,kind).findIndex(p=>p.cifp===(now.p||now).cifp):-1;
 if(i>=0){ S.proc.idx=i; Object.assign(S.proc,{trans:Math.max(transOf(procSel()).indexOf(now.trans),0),rwy:Math.max(rwysOf(procSel()).indexOf(now.rwy),0)}); } }
function procTurn(d){ const P=S.proc;
 if(P.view==="window"){ let i=P.option; // skip greyed options [guide]
  do{i=clamp(i+d,0,PROC_OPTIONS.length-1);}
  while(procOptionDisabled(i)&&i>0&&i<PROC_OPTIONS.length-1);
  if(!procOptionDisabled(i))P.option=i; return; }
 if(P.stage===0){ procCycleAirport(d); P.idx=P.trans=P.rwy=0; }
 else if(P.stage===1){ const n=procList(S.procAirport,P.kind).length;
  P.idx=clamp(P.idx+d,0,Math.max(n-1,0)); P.trans=P.rwy=0; }
 else if(procField(P.kind,P.stage)==="rwy")P.rwy=clamp((P.rwy||0)+d,0,rwysOf(procSel()).length-1);
 else if(procField(P.kind,P.stage)==="trans"){ const p=procSel(),n=p?(p.trans||[]).length:0;
  P.trans=clamp(P.trans+d,0,Math.max(n-1,0)); }
 else if(P.stage===3&&P.kind==="APR"){ if(P.mf)minsTurn(P.mf,d); else minsMode(d); }
 else if(P.stage===4){ S.procCursor=clamp(S.procCursor+d,0,P.kind==="APR"?1:0); } }
// The next or the last field that has something to choose
function procNextField(d){ const P=S.proc,p=procSel(); d=Math.sign(d);
 if(P.kind==="APR"&&P.stage===4&&[0,1].includes(S.procCursor+d)){S.procCursor+=d;return;} // LOAD? or ACTIVATE? [guide p. 243]
 if(P.kind==="APR"&&P.stage===3&&P.mf+d>=0&&P.mf+d<=minsLast()){P.mf+=d;return;}
 const skip=i=>procField(P.kind,i)==="trans"&&p&&!(p.trans||[]).length||i===3&&!procField(P.kind,3);
 let i=P.stage+Math.sign(d); while(i>0&&i<4&&skip(i))i+=Math.sign(d); if(i>=0&&i<=4&&(i===0||procList(S.procAirport,P.kind).length)){P.stage=i;P.mf=d>0?0:minsLast();S.procCursor=0;} }
function procEnt(){ const P=S.proc; if(P.chan&&P.view==="load")return chanEnt();
 if(P.view==="window")return procChooseOption();
 if(P.stage===0&&!procList(S.procAirport,P.kind).length)return "stage"; // none here
 if(P.stage===3&&P.kind==="APR"&&P.mf<minsLast()){P.mf++;return "stage";}
 if(P.stage<4){ const p=procSel(); P.mf=0; do P.stage++; while(procField(P.kind,P.stage)==="trans"&&p&&!(p.trans||[]).length); // nothing to choose
  P.shut=false; if(P.stage===4)S.procCursor=0; return "stage"; }
 const p=procSel(); if(!p)return false;
 const trans=procTrans();
 const rwy=procRwy(),apt=S.procAirport,kind=P.kind,into=P.into; if(into!=null){const ok=planEdit(into,()=>procApply(kind,apt,p,trans,false,rwy));if(ok&&kind==="APR"&&!procService(p))fmsNote("NOT APPROVED FOR GPS");return ok?"stored":false;}
 const ok=procApply(P.kind,S.procAirport,p,trans,P.kind==="APR"&&S.procCursor===1,procRwy());
 P.view="window"; if(ok&&P.kind==="APR"&&!procService(p))fmsNote("NOT APPROVED FOR GPS"); // a message as it is loaded, not a label [guide p. 243]
 return ok?"loaded":false; }
const setupNext=(f,v,dir)=>f.opts[(f.opts.indexOf(v)+dir+f.opts.length)%f.opts.length];
function setupCycle(i,dir){ const f=SETUP_FIELDS[i]; return f?setupSet(f,setupNext(f,S.setup[f.key],dir)):false; }
// The small knob on the System Setup page: a value from the list waits for ENT in S.mfd.editing, {key,value} [guide p. 35-40],
// a number is entered place by place, an alert and Page Navigation change at once, clockwise ON [guide p. 37-38]
const SETUP_NUMS={timeOff:["+00...",(v,s)=>{const h=parseInt(s);return signed(Math.sign(h)*Math.min(Math.abs(h),14),2)+":00";}], // hours [guide p. 35]; how many [U]
 altBuf:["0000..",v=>v+"FT"],arvDist:["00.0..",v=>v.toFixed(1)+"NM"],minLen:["00000..",v=>v+"FT"],baroAlt:["00000..",v=>v+"FT"]}; // up to 99.9 NM and 99,999 FT [guide p. 37, 40]
function setupPick(d){ const f=SETUP_FIELDS[S.setupCursor],v=S.setup[f.key],num=SETUP_NUMS[f.key];
 if(num)numOpen("MFD",f.key,num[0],f.key==="timeOff"?v:v.padStart(num[0].length,"0"),(n,s)=>setupSet(f,num[1](n,s)));
 else if(f.opts===ONOFF)setupSet(f,d>0?"ON":"OFF");
 else if(f.key==="pageNavTimeout")setupSet(f,f.opts[clamp(f.opts.indexOf(v)+d,0,f.opts.length-1)]);
 else if(f.opts.length>1)S.mfd.editing={key:f.key,value:setupNext(f,S.mfd.editing?S.mfd.editing.value:v,d)}; }
function setupSet(f,v){ S.setup[f.key]=v; return true; } // units, CDI and data bar take effect at once
// Identifiers first, the nearest first; then facility names
// Along track offset waypoints [guide p. 218]: some miles before (-) or after (+) one of the plan,
// less than the leg there, never at the final approach fix or past it
const atkAt=id=>{const w=wpt(id);return w&&w.kind==="ATK"?w:null;};
const idParts=id=>{const w=atkAt(id);return w?[w.of,(w.nm>0?"+":"")+w.nm+"NM"]:[id];};
function atkRoom(i,before){ const w=wpt(S.fpl[i]),L=aprLoaded(); if(!w||noFix(w)||atkAt(w.id)||L&&(i>fafIdx()||i===fafIdx()&&!before)||!before&&L&&i+1>=L.start+L.legs.length)return null;
 const a=before?i===legTo()?{lat:S.lat,lon:S.lon}:wpt(S.fpl[i-1]):wpt(S.fpl[i+1]); return a&&!noFix(a)?{w,a,most:Math.ceil(distNm(a,w))-1}:null; }
function atkAdd(i,nm){ const r=nm&&atkRoom(i,nm<0); if(!r||Math.abs(nm)>r.most||S.fpl.length>=99)return fmsNote(S.fpl.length>=99?"Flight plan is full. Remove unnecessary waypoints.":"Invalid flight plan modification.");
 const id=r.w.id+(nm>0?"+":"")+nm+"NM",at=nm<0?i:i+1; if(S.fpl.includes(id))return false;
 WPTS.push({id,name:"Along track offset",kind:"ATK",freq:null,of:r.w.id,nm,...destPt(r.w,brgTo(r.w,r.a),Math.abs(nm))}); fplSplice(at,0,id); return at; }
function dropAtk(){ for(let k=WPTS.length;k--;)if(WPTS[k].kind==="ATK"&&!S.fpl.includes(WPTS[k].id))WPTS.splice(k,1); }
const atkOpen=(unit,i)=>(atkRoom(i,true)||atkRoom(i,false))?numOpen(unit,"atk","+000..","-000NM",nm=>nm&&atkAdd(i,nm)):fmsNote("Invalid flight plan modification.");
// The segment of the plan a leg to waypoint i belongs to [guide Table 5-7]
function fplSeg(i){ const L=aprLoaded(),{DEP,ARR}=S.proc.loaded; return L&&i>=L.missedStart?4:L&&i>=L.start?3:ARR&&i>=ARR.start&&i<=ARR.start+ARR.len?2:DEP&&i<DEP.start+DEP.len?0:1; }
// The map pointer: moves over the map, which follows once it is near the edge [guide p. 144, 191; I]
function mapFrame(){ const fpl=S.mfd.page==="FPL",up=S.mfd.orient==="N-UP"; if(ownMap())return S.mfd.ownMap; if(fpl)return S.mfd.fplView==="WIDE"?{cx:220,cy:505,h:371,box:[20,335,420,666]}:{cx:180,cy:470,h:686,box:[20,20,427,666]};
 const[x,y,w,h]=navMapBox(); return{cx:x+w/2,cy:y+h*(up?1/2:2/3),h,box:[x+30,y+PTR_BOX_H+12,x+w-30,y+h-30]}; }
// The nearest and waypoint pages have a map of their own: procMapPreview says where it has the airplane, and its scale
const ownMap=()=>/^(NRST|WPT)/.test(S.mfd.page)&&S.mfd.ownMap&&S.mfd.ownMap.page===S.mfd.page;
const ptrOn=()=>/^(NRST|WPT)/.test(S.mfd.page)?!!S.mfd.pagePtr&&!!ownMap():S.mfd.page==="FPL"?S.mfd.fplPtr&&S.mfd.fplView!=="WIDE":S.mfd.cursorOn&&["NAVMAP","WX"].includes(S.mfd.page);
function ptrMove(dx,dy){ const m=S.mfd,{cx,cy,box}=mapFrame(),x=cx+m.ptr[0]+dx,y=cy+m.ptr[1]+dy,x1=clamp(x,box[0],box[2]),y1=clamp(y,box[1],box[3]); m.ptr=[x1-cx,y1-cy]; m.panX-=x-x1; m.panY-=y-y1; m.ptrAt=S.time; }
const mapScale=()=>ownMap()?S.mfd.ownMap.scale:mapFrame().h/Math.max(RANGE_STEPS[S.mfd.rangeIdx]||20,.05);
// The range is changed with the pointer on: what it is at goes to the middle of the map [guide p. 297, 333, 375]
function ptrCenter(at){ const m=S.mfd,{cx,cy,box}=mapFrame(),y=(box[1]+box[3])/2-cy; m.panX=m.panY=0; const[px,py]=projLL(at.lon,at.lat,0,0,mapScale(),rotForOrient(),0,0);
 m.ptr=[(box[0]+box[2])/2-cx,y]; m.panX=m.ptr[0]-px; m.panY=y-py; m.ptrAt=S.time; }
// About 60 seconds after its last move the map goes back to the airplane, the pointer away [guide p. 144]
function ptrIdle(){ const m=S.mfd; if(ptrOn()&&(m.panX||m.panY)&&S.time-(m.ptrAt??S.time)>=60)ptrToggle(); }
// With the pointer on, the map stands still, its orientation too, and the airplane moves over it [guide p. 144: a push
// centers the map on the airplane again; I: Garmin's Axis guide says it of its own pan mode, "map motion stops"]
function ptrHold(){ const m=S.mfd; if(!ptrOn()){m.ptrRot=null;return null;} if(!m.ptrRot||m.ptrRot.o!==m.orient){m.ptrRot=null;m.ptrRot={o:m.orient,r:rotForOrient()};} return ptrGround(); }
function ptrKeep(at){ if(!at)return; const m=S.mfd,[x,y]=projLL(at.lon,at.lat,0,0,mapScale(),rotForOrient(),0,0); m.panX=m.ptr[0]-x; m.panY=m.ptr[1]-y; }
// The place under the pointer
function ptrGround(){ const m=S.mfd,scale=mapScale(),a=rotForOrient()*Math.PI/180,px=(m.ptr[0]-m.panX)/scale,py=(m.ptr[1]-m.panY)/scale,x=px*Math.cos(a)-py*Math.sin(a),y=px*Math.sin(a)+py*Math.cos(a);
 return{lat:S.lat-y/60,lon:S.lon+x/lonNm()}; }
function ptrSpot(){ const m=S.mfd,scale=mapScale(),at=ptrGround(),nm=ownMap()?m.ownMap.h/scale:RANGE_STEPS[m.rangeIdx],mine=w=>S.fpl.includes(w.id)||S.directTo===w.id||mapFocus&&mapFocus.id===w.id;
 const seen=w=>mine(w)||["APT","VOR","NDB","USER","FIX"].includes(w.kind)&&declutterVisible(w)&&mapItemVisible(mapSymbolItem(w),nm); // only what the map shows [guide p. 145]
 const near=l=>l.filter(w=>distNm(at,w)*scale<14).sort((a,b)=>distNm(at,a)-distNm(at,b))[0],on=near(WPTS.filter(w=>Math.abs(w.lat-at.lat)*60*scale<14&&seen(w)));
 if(on||typeof MAP_DATA==="undefined"||mapDecl()||!mapCfg().landData)return{at,on:on||null};
 const L=mapCfg().land,city=near(MAP_DATA.geo.cities.filter(q=>mapItemVisible(q.pop>200000?L.largeCity:q.pop>50000?L.mediumCity:L.smallCity,nm))); return{at,on:city?{id:city.n.toUpperCase(),kind:"CITY",lat:city.lat,lon:city.lon}:null}; }
function userWpt(id,name,at){ const k=WPTS.findIndex(w=>w.id===id); if(k>=0)WPTS.splice(k,1); WPTS.push({id,name,kind:"USER",freq:null,lat:at.lat,lon:at.lon}); return id; }
function ptrWpt(){ const{at,on}=ptrSpot(); return on&&on.kind!=="CITY"?on.id:userWpt("MAPWPT","Map waypoint",at); }
function loadWpt(){ if(!ptrOn())return false; let n=1; const id=()=>"USR"+String(n).padStart(3,"0"); while(wpt(id()))n++; const at=S.fplCursor,ok=fplAdd(userWpt(id(),"User waypoint "+n,ptrSpot().at)); S.fplCursor=at; return ok; } // at the plan's end [guide p. 202]
function dtoMatches(q){ q=(q||"").toUpperCase(); if(!q)return WPTS.slice(0,8); const own={lat:S.lat,lon:S.lon},near=l=>l.map(w=>[distNm(own,w),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const id=wptsFrom(q); return[...near(id.filter(w=>identOf(w.id)===q)),...near(id.filter(w=>identOf(w.id)!==q))].slice(0,8); }
function legStats(i){ const a=planPt(i),b=planPt(i+1); if(!a||!b)return null; const dis=legNm(i),dtk=Math.round(wrap360(crsOut(i))); let cum=0; for(let k=0;k<=i;k++)if(planPt(k)&&planPt(k+1))cum+=legNm(k); return{dtk,dis,cum,ete:S.gs>5?dis/S.gs:0}; }
// The declutter level as the DCLTR softkey and the page menu show it [guide Fig 5-4, 5-21]
const declutterLabel=()=>S.declutterLevel?"DCLTR-"+S.declutterLevel:"DCLTR";
const menuText=it=>it==="Declutter"&&S.declutterLevel?`Declutter (Current ${declutterLabel()})`:it;
if(typeof globalThis!=="undefined")globalThis.menuText=menuText;
function declutterVisible(w){ const L=mapDecl(); // guide Table 5-3: airports shown No/1/2, NAVAIDs No/1
 if(w.kind==="APT")return L<=2; return L<=1; }
// Airport size class [guide 190-00498-08 Table 5-2]: Large = longest
// runway >=8100 ft (default range 250), Medium = 5000-8099 ft or a
// shorter runway with a tower frequency (150), Small = <5000 ft
// non-towered (50). Longest-runway length is in the NASR-derived rwy
// string ("04/22 4552FT"); host waypoints may carry rwyLen instead.
// Unknown length falls back to towered=Medium / non-towered=Small [U].
function aptRunwayFt(p){ if(p.rwyLen)return p.rwyLen;
 const m=/(\d+)FT/.exec(p.rwy||""); return m?+m[1]:null; }
function aptSizeClass(p){ const ft=aptRunwayFt(p);
 if(ft!=null&&ft>=8100)return "LARGE";
 if((ft!=null&&ft>=5000)||p.towered)return "MEDIUM";
 return "SMALL"; }
const APT_CLASS_RANGE={LARGE:250,MEDIUM:150,SMALL:50}; // Table 5-2 defaults
function aptRangeNm(p){return APT_CLASS_RANGE[aptSizeClass(p)];}
/* ---- Map Setup + Auto Zoom [guide p. 140-168, Tables 5-1 to 5-4; Fig 6-34, 6-107, 6-154] ----
   Seven groups. An Aviation or Land item has a text size and the largest range it is shown at;
   the ones the guide shows without a size have none here. Items with no data in the bundle are
   left out, not faked: LOCAL ROAD, RAILROAD, and TFR without a weather server. Airport size class is aptSizeClass()
   above (Table 5-2). The TEXT sizes in pixels are not in the guide [U]: relative only. */
const MAP_GROUPS=["MAP","WEATHER","TRAFFIC","AVIATION","AIRWAYS","LAND","PROFILE"];
const MAP_TEXT_SIZES=["NONE","SMALL","MED","LRG"];
const MAP_RNG_STEPS=[0,...[...new Set([...RANGE_STEPS,250])].sort((a,b)=>a-b)];
// [label, key, default, largest range, text size]
const MAP_AVIATION_ITEMS=[
 ["ACTIVE FPL","activeFpl",2000,2000],["ACTIVE FPL WPT","activeFplWpt",2000,2000,"MED"],
 ["LARGE APT","largeApt",250,500,"LRG"],["MEDIUM APT","mediumApt",150,300,"MED"],["SMALL APT","smallApt",50,100,"MED"],["SAFETAXI","safeTaxi",3,20],
 ["RWY EXTENSION","rwyExt",0,100],["INT WAYPOINT","intWpt",15,30,"MED"],
 ["NDB WAYPOINT","ndbWpt",15,30,"MED"],["VOR WAYPOINT","vorWpt",150,300,"MED"],
 ["CLASS B/TMA","classB",200,500],["CLASS C/TCA","classC",200,500],
 ["CLASS D","classD",150,300],["RESTRICTED","restricted",200,500],
 ["MOA (MILITARY)","moa",200,500],["OTHER/ADIZ","otherAirspace",200,500],["TFR","tfr",500,2000]];
const MAP_LAND_ITEMS=[
 ["LAT/LON","latLon",0,2000,"SMALL"],["FREEWAY","freeway",300,800],["NATIONAL HWY","nationalHwy",30,80],
 ["LOCAL HWY","localHwy",15,30],["LARGE CITY","largeCity",800,1500,"MED"],
 ["MEDIUM CITY","mediumCity",100,200,"MED"],["SMALL CITY","smallCity",20,50,"MED"],
 ["STATE/PROV","stateProv",800,1500,"LRG"],["RIVER/LAKE","riverLake",200,500,"SMALL"],
 ["USER WAYPOINT","userWpt",150,300,"MED"]];
const MAP_ORIENTS=[["North up","N-UP"],["Track up","TRK-UP"],["DTK up","DTK-UP"],["HDG up","HDG-UP"]];
const MAP_AUTOZOOM_MODES=["OFF","MFD ONLY","PFD ONLY","ALL ON"];
const TRK_VECTOR=[30,60,120,300,600,1200]; // seconds [guide p. 160]
function mapCfgDefaults(){ const item=([,k,rng,,text])=>[k,{text:text||"MED",rng}];
 return{group:"MAP",cursor:0,pick:null,
  autoZoom:"OFF",maxLookFwd:30,minLookFwd:5,timeOut:0, // 0 = 2000 NM / 1.5 NM / never [guide p. 142-143]
  landData:true,trkVector:{on:true,sec:60},windVector:false,navRing:false,topoData:true,topoRng:1500,topoScale:false,
  terrainRng:2000,obstacle:{on:false,rng:20},fuelRng:{on:false,rsv:45},fov:false,altArc:true,
  strmRng:300,nexradRng:500,xmRng:2000,trafficShow:"ALL",trafficRng:150,trafficLbl:50,
  airways:{low:200,high:300},profPath:{on:true,rng:150},profWinds:true,
  aviation:Object.fromEntries(MAP_AVIATION_ITEMS.map(item)),
  land:Object.fromEntries(MAP_LAND_ITEMS.map(item)),
  override:{MFD:null,PFD:null},prevGs:0}; }
function mapCfg(){ const m=S.mfd;
 if(!m.mapCfg)m.mapCfg=mapCfgDefaults();
 const c=m.mapCfg;
 // legacy flags other code reads, kept in sync
 m.autoZoom=c.autoZoom!=="OFF";
 m.latLon=c.land.latLon.rng>0;
 m.rwyExt=c.aviation.rwyExt.rng>0;
 return c; }
function mapTextPx(text,base){ return text==="NONE"?0:text==="SMALL"?Math.max(9,(base||14)-3):
 text==="LRG"?(base||14)+3:(base||14); }
function mapItemVisible(item,rangeNm){ return !!item&&item.rng>0&&rangeNm<=item.rng; }
const rngText=nm=>nm?mapRangeText(nm).join(""):"Off";
// The rows of the group shown, each with one or two fields. A field is turned On or Off, chosen from a
// list, or entered figure by figure. The softkeys and these fields are the same settings [guide p. 149, 159].
function mapSetupRows(){ const c=mapCfg(),m=mfdSoftInit(),L=m.layers,R=[];
 const onOff=(get,set)=>({kind:"onoff",get,value:()=>get()?"On":"Off",cycle:d=>{if(!!get()!==d>0){set(d>0);mapCfg();}}});
 const list=(opts,text,get,set)=>({kind:"list",opts,text,get,set:v=>{set(v);mapCfg();},value:()=>text(get())});
 const sel=(names,vals,get,set)=>list(vals,v=>names[Math.max(vals.indexOf(v),0)],get,set);
 const rng=(o,k,max,off)=>({...list(MAP_RNG_STEPS.filter(r=>r<=max&&(r||off)),rngText,()=>o[k],v=>{o[k]=v;}),sub:"RNG"});
 const text=o=>({...sel(["None","Small","Med","Lrg"],MAP_TEXT_SIZES,()=>o.text,v=>{o.text=v;}),sub:"TEXT"});
 const num=(tpl,show,set)=>({kind:"num",value:show,open:()=>numOpen("MFD","mapsetup",tpl,show(true),(v,s)=>{set(v,s);mapCfg();c.cursor++;})});
 const row=(label,...cells)=>R.push({label,cells}),flag=(o,k)=>onOff(()=>o[k],v=>{o[k]=v;});
 const mins=(label,key,n)=>row("  "+label,num("0".repeat(n)+"...",full=>(full?String(c[key]).padStart(n,"0"):c[key])+"min",v=>{c[key]=v;autoZoomStep();}));
 if(c.group==="MAP"){
  row("ORIENTATION",sel(MAP_ORIENTS.map(o=>o[0]),MAP_ORIENTS.map(o=>o[1]),()=>m.orient,v=>{m.orient=v;}));
  row("AUTO ZOOM",sel(["Off","MFD Only","PFD Only","All On"],MAP_AUTOZOOM_MODES,()=>c.autoZoom,v=>{c.autoZoom=v;c.override={MFD:null,PFD:null};mapCfg();autoZoomStep();}));
  mins("MAX LOOK FWD","maxLookFwd",3); mins("MIN LOOK FWD","minLookFwd",2); mins("TIME OUT","timeOut",2);
  row("LAND DATA",flag(c,"landData"));
  row("TRACK VECTOR",flag(c.trkVector,"on"),sel(["30 sec","60 sec","2 min","5 min","10 min","20 min"],TRK_VECTOR,()=>c.trkVector.sec,v=>{c.trkVector.sec=v;}));
  row("WIND VECTOR",flag(c,"windVector")); row("NAV RANGE RING",flag(c,"navRing"));
  row("TOPO DATA",onOff(()=>L.TOPO,v=>{L.TOPO=c.topoData=v;}),rng(c,"topoRng",2000));
  if(svt.state!=="none")row("TOPO SCALE",flag(c,"topoScale")); // needs the terrain data [guide p. 151]
  row("TERRAIN DATA",onOff(()=>L.TERRAIN,v=>layerSet(L,"TERRAIN",v)),rng(c,"terrainRng",2000));
  row("OBSTACLE DATA",flag(c.obstacle,"on"),rng(c.obstacle,"rng",50));
  row("FUEL RNG (RSV)",flag(c.fuelRng,"on"),num("00.60",()=>hhmm(c.fuelRng.rsv),(v,s)=>{const[h,n]=s.split(":").map(Number);if(h<24)c.fuelRng.rsv=h*60+n;}));
  if(svt.state!=="none")row("FIELD OF VIEW",flag(c,"fov")); // only with SVT [guide p. 499-500]
  row("SEL ALT ARC",flag(c,"altArc"));
 } else if(c.group==="WEATHER"){
  const one=k=>onOff(()=>L[k],v=>layerSet(L,k,v));
  row("STRMSCP LTNG",one("STRMSCP")); row("STRMSCP MODE",sel(["Cell","Strike"],["CELL","STRIKE"],()=>m.strmMode,v=>{m.strmMode=v;}));
  row("STRMSCP SMBL",rng(c,"strmRng",300));
  row("NEXRAD DATA",one("NEXRAD"),rng(c,"nexradRng",2000)); row("NEXRD CELL MOV",flag(L,"CELL MOV"));
  row("XM LTNG",one("XM LTNG"),rng(c,"xmRng",2000)); row("METAR DATA",flag(L,"METAR"));
 } else if(WX_GROUPS.includes(c.group))wxSetupRows(row,list,rng,c.group);
 else if(c.group==="TRAFFIC"){
  row("TRAFFIC",flag(L,"TRAFFIC")); row("TRAFFIC MODE",sel(["All Traffic","TA/PA","TA ONLY"],["ALL","TA/PA","TA"],()=>c.trafficShow,v=>{c.trafficShow=v;}));
  row("TRAFFIC SMBL",rng(c,"trafficRng",300)); row("TRAFFIC LBL",rng(c,"trafficLbl",300,true)); // their largest ranges are not in the guide [U]
 } else if(c.group==="AIRWAYS"){
  row("AIRWAYS",sel(["Off","All","LO Only","HI Only"],[0,1,2,3],()=>m.airwy,v=>{m.airwy=v;L.AIRWAYS=v>0;}));
  row("LOW ALT AIRWAY",rng(c.airways,"low",500,true)); row("HI ALT AIRWAY",rng(c.airways,"high",500,true));
 } else if(c.group==="PROFILE"){ R.head=true;
  row("PROFILE PATH",flag(c.profPath,"on"),rng(c.profPath,"rng",2000)); row("PROFILE WINDS",flag(c,"profWinds"));
 } else { const av=c.group==="AVIATION",bag=av?c.aviation:c.land; R.head=true;
  for(const[label,key,,max,txt]of av?MAP_AVIATION_ITEMS:MAP_LAND_ITEMS){ const o=bag[key]; if(key==="tfr"&&!wxServer)continue; // no source, nothing to set
   row(label,...txt?[text(o)]:[],rng(o,"rng",max,true)); for(const f of R[R.length-1].cells)f.item=key; } }
 return R; }
const hhmm=min=>two(Math.floor(min/60))+":"+two(Math.floor(min%60));
// Every field in the order the large knob goes, the group first
function mapSetupFields(){ const c=mapCfg();
 const F=[{label:"GROUP",kind:"list",opts:WX_GROUPS.includes(c.group)?WX_GROUPS:MAP_GROUPS,text:g=>WX_GROUPS.includes(g)?g:g[0]+g.slice(1).toLowerCase(),get:()=>c.group,set:v=>{c.group=v;},value(){return this.text(c.group);}}];
 for(const r of mapSetupRows())for(const f of r.cells)F.push(Object.assign(f,{label:r.label.trim()}));
 return F; }
function mapSetupOpen(){ const c=mapCfg(); S.mfd.mapSetup=true;
 Object.assign(c,{group:S.mfd.page==="WX"?WX_GROUPS[0]:"MAP",cursor:0,pick:null}); return true; }
function mapSetupClose(){ S.mfd.mapSetup=false; mapCfg().pick=null; return false; }
// The large knob moves the cursor. The small one turns a field On or Off, opens its list and goes through it, or starts a number
function mapSetupTurn(d,outer){ const c=mapCfg(),F=mapSetupFields(),s=Math.sign(d),f=F[c.cursor=clamp(c.cursor,0,F.length-1)];
 if(outer){c.pick=null;c.cursor=clamp(c.cursor+s,0,F.length-1);}
 else if(f.kind==="onoff")f.cycle(s);
 else if(f.kind==="num")f.open();
 else c.pick=c.pick==null?Math.max(f.opts.indexOf(f.get()),0):clamp(c.pick+s,0,f.opts.length-1);
 return c.cursor; }
// ENT takes what the list is on, and goes to the next field
function mapSetupEnt(){ const c=mapCfg(),F=mapSetupFields(),f=F[c.cursor]; if(!f)return c.cursor=0;
 if(c.pick!=null){f.set(f.opts[c.pick]);c.pick=null;}
 return c.cursor=clamp(c.cursor+1,0,mapSetupFields().length-1); }
/* Auto Zoom [guide p.135-136]: smallest range clearly showing the
   active waypoint, clamped by min/max look-forward distance
   (groundspeed x time; 0 max = 2000 nm, 0 min = 1.5 nm floor).
   Manual range adjustment overrides until the active waypoint
   changes, a traffic alert occurs, takeoff, or TIME OUT expires
   (0 = never). Independently MFD / PFD inset / both. */
function autoZoomEnabled(unit){ const m=mapCfg().autoZoom;
 return m==="ALL ON"||(unit==="MFD"&&m==="MFD ONLY")||(unit==="PFD"&&m==="PFD ONLY"); }
function autoZoomRangeIdx(unit,target){ const c=mapCfg();
 const dest=target||activeDest(); if(!dest)return null;
 const rot=S.mfd.orient==="N-UP"?0:(S.mfd.orient==="TRK-UP"?S.trk:
  S.mfd.orient==="DTK-UP"?dtkLeg():S.hdg)+S.magvar;
 let sx=(dest.lon-S.lon)*lonNm(),sy=-(dest.lat-S.lat)*60; // nm, screen axes pre-rotation
 if(rot){ const a=-rot*Math.PI/180,rx=sx*Math.cos(a)-sy*Math.sin(a),
  ry=sx*Math.sin(a)+sy*Math.cos(a); sx=rx;sy=ry; }
 // display geometry: MFD map 873x686, PFD inset 220x220; ownship
 // centred N-UP, 2/3 down otherwise. 28px margin = "clearly" [U].
 const W=unit==="PFD"?220:873,H=unit==="PFD"?220:navMapBox()[3],margin=28;
 const fwd=H*(S.mfd.orient==="N-UP"?1/2:2/3),aft=H-fwd;
 let req=Math.max(H*Math.abs(sx)/Math.max(W/2-margin,1),
  sy>0?H*sy/Math.max(aft-margin,1):H*(-sy)/Math.max(fwd-margin,1));
 const minNm=Math.max(1.5,c.minLookFwd?S.gs*c.minLookFwd/60:1.5);
 const maxNm=c.maxLookFwd?Math.max(minNm,S.gs*c.maxLookFwd/60):2000;
 req=clamp(req,minNm,Math.min(maxNm,2000));
 let idx=RANGE_STEPS.findIndex(r=>r>=req);
 if(idx<0)idx=RANGE_STEPS.length-1;
 if(RANGE_STEPS[idx]>maxNm&&idx>0&&RANGE_STEPS[idx-1]>=minNm)idx--; // cap by max look-fwd
 return idx; }
function autoZoomStep(){ const c=mapCfg();
 const dest=activeDest(),destId=dest?dest.id:null;
 if(c.prevGs<30&&S.gs>=30)c.override={MFD:null,PFD:null}; // takeoff ends override
 c.prevGs=S.gs;
 if(c.autoZoom==="OFF")return false;
 // Traffic advisory: adjust to smallest range showing the TA [guide]
 let ta=null;
 if(typeof trafficTargets==="function")
  ta=trafficTargets().find(t=>t.kind==="TA")||null;
 // A terrain or obstacle caution or warning does the same on the maps that show terrain [guide p. 143]
 const ter=u=>S.terAlert&&S.terAlert.at&&(u==="MFD"?S.mfd.layers.TERRAIN:S.pfd.insetLayers.TERRAIN)?S.terAlert.at:null;
 for(const unit of["MFD","PFD"]){
  if(!autoZoomEnabled(unit))continue;
  const ov=c.override[unit],alert=ter(unit)||ta;
  if(ov&&!alert){
   if(ov.destId!==destId||(ov.until!=null&&S.time>=ov.until))c.override[unit]=null;
   else continue; } // manual override still in force
  if(alert)c.override[unit]=null;
  const idx=autoZoomRangeIdx(unit,alert||dest); if(idx==null)continue;
  if(unit==="MFD"){ S.mfd.rangeIdx=idx; S.mfd.range=RANGE_STEPS[idx]; }
  else S.pfd.insetRangeIdx=idx;
 }
 return true; }
function autoZoomManualOverride(unit){ const c=mapCfg();
 if(!autoZoomEnabled(unit))return false;
 const dest=activeDest();
 c.override[unit]={destId:dest?dest.id:null,
  until:c.timeOut?S.time+c.timeOut*60:null}; // 0 = never times out [guide]
 return true; }
// --- Phase 3 MFD editing depth ---
// Cancel Direct-To NAV [guide 5.5]: resume the flight plan along the
// closest leg.
function dtoCancel(){ if(!S.directTo)return false;
 let best=-1,bestD=1e9;const own={lat:S.lat,lon:S.lon},kx=Math.cos(S.lat*Math.PI/180);
 for(let i=0;i<S.fpl.length-1;i++){const a=wpt(S.fpl[i]),b=wpt(S.fpl[i+1]);if(!a||!b)continue;
  const ax=(a.lon-own.lon)*kx,ay=a.lat-own.lat,bx=(b.lon-own.lon)*kx,by=b.lat-own.lat;
  const t=Math.max(0,Math.min(1,-(ax*(bx-ax)+ay*(by-ay))/((bx-ax)**2+(by-ay)**2||1)));
  const d=Math.hypot(ax+t*(bx-ax),ay+t*(by-ay));
  if(d<bestD){bestD=d;best=i;}}
 if(best<0)best=0; S.directTo=S.dtoFrom=S.dtoIndex=S.obsLeg=null; S.seqSuspended=false;
 if(!activateLeg(best))gpsCrs(); return true; }
function procCycleAirport(dir){ const a=Object.keys(PROCDB); const i=a.indexOf(S.procAirport);
 S.procAirport=a[(i+dir+a.length)%a.length]; S.procCursor=0; return S.procAirport; }
function wptSearch(q){ q=(q||"").toUpperCase(); if(!q)return WPTS.slice();
 return WPTS.filter(w=>w.id.startsWith(q)||w.name.toUpperCase().includes(q)); }
function nrstSelect(i){ const kind=S.nrstTab==="FREQ"?"APT":S.nrstTab;
 const rows=nearest(kind); const t=rows[i]; if(!t)return false; return dtoActivate(t.id); }
function setAircraft(id){ if(!Object.hasOwn(AIRCRAFT,id))return false;
 const changed=id!==S.aircraft;
 if(changed)S.engine.fuelUsed=0; // what the last airplane used isn't this one's
 S.aircraft=id; if(changed){S.prop=acft().propDefault??1;S.mixEff=S.egtMix=clamp(S.mixture??1,0,1);S.flaps=0;S.flapPos=0;} // no lag carry-over between types
 const{fuel,gauges,speeds}=acft(),b=gauges.fuel.bands,side=b&&b.length?b[b.length-1][1]:gauges.fuel.scale[1],e=S.engine; // what a full tank reads
 e.fuelL=Math.min(e.fuelL,side); e.fuelR=Math.min(e.fuelR,side); e.galRem=Math.min(e.galRem??fuel.full,fuel.full);
 e.cyl=Math.min(e.cyl,acft().cylinders-1); leanReset(false);
 Object.assign(S.refs,speeds); Object.assign(S.mfd,{chkCat:0,chkItem:0,chkEmerg:false,editing:false}); return true; }
// The airplane to start with: ?aircraft=172S in the page's address.
function startAircraft(query){ setAircraft((new URLSearchParams(query).get("aircraft")||"").toUpperCase()); return S.aircraft; }

// --- MFD depth 2: VNV, units, setup effects, profiles, alerts ---
// The generic timer's prompt, and ENT on it [guide p. 41-42]. A countdown not
// yet at zero is reset to its starting time, a timer counting up to zero.
function timerPrompt(){const T=S.timer;return T.running?"STOP?":T.elapsed!==(T.preset||0)?"RESET?":"START?";}
// The direction, by the small knob on UP/DN. From DN to UP it goes to zero, not on from the
// countdown's time [I]; a starting time can then be entered for UP as well [guide p. 41-42].
function timerDir(mode){const T=S.timer;if(T.running||mode===T.mode)return;
 T.mode=mode;if(mode==="UP")T.elapsed=T.preset=0;}
function timerEnt(){const T=S.timer,p=timerPrompt();T.expired=false;T.running=p==="START?";
 if(p==="RESET?"){if(T.mode!=="DOWN")T.preset=0;T.elapsed=T.preset||0;}}
// True angles have a T beside them [guide p. 35, 59]
const navTrue=()=>S.setup.navAngle==="TRUE"?S.magvar:0,navAng=a=>ang3(dispAngle(a))+(S.setup.navAngle==="TRUE"?"T":"");
function dispAngle(a){return Math.round(wrap360(a+(S.setup.navAngle==="TRUE"?S.magvar:0)))||360;}
// Headings, courses and bearings always have three digits [DA42NG guide 190-00962-04 p. 239: "hdg 008°"]
function ang3(a){return String(Math.round(wrap360(a))||360).padStart(3,"0")+"°";}
const tenths=v=>v>=99.95?String(Math.round(v)):v.toFixed(1);
const U={
 dis:nm=>(S.setup.disSpd==="KM/KPH"?tenths(nm*1.852):tenths(nm))+(S.setup.disSpd==="KM/KPH"?"KM":"NM"), // tenths to 99.9, then whole [guide p. 250]
 spd:kt=>S.setup.disSpd==="KM/KPH"?Math.round(kt*1.852)+"KPH":Math.round(kt)+"KT",
 alt:ft=>S.setup.altVs==="M/M MIN"?Math.round(ft*0.3048)+"M":Math.round(ft)+"FT",
 vs:fpm=>S.setup.altVs==="M/M MIN"?Math.round(fpm*0.3048)+"M/MIN":Math.round(fpm)+"FPM",
 temp:c=>S.setup.temp==="°F"?Math.round(c*9/5+32)+"°F":Math.round(c)+"°C",
 fuel:g=>S.setup.fuelU==="L"?(g*3.785).toFixed(0)+"L":g.toFixed(0)+"GAL",
 press:inhg=>S.setup.pressure==="HPA"?Math.round(inhg*33.8639)+"HPA":inhg.toFixed(2)+"IN",
};
// --- Vertical navigation [guide p. 230-235, 271-280] ---
const vertGuided=L=>["LPV","L/VNAV","LNAV+V"].includes(aprService(L))||/^ILS/.test((L.p||{}).name||L.name||"");
// The altitude designated for guidance at a waypoint: the one entered, else the one published
// on the approach before its FAF; the FAF's only by hand, without vertical guidance [guide p. 233]
function vnvAlt(i){ const L=aprLoaded(),set=S.mfd.legAlt[i]; if(typeof set==="number")return set;
 return set!==false&&L&&i>=L.start&&i<fafIdx()?legAltAt(i)??null:null; }
const steep=(drop,nm)=>Math.atan2(drop,Math.max(nm,0.01)*6076)*180/Math.PI;
const vnvFpa=()=>S.vnv.now??S.vnv.fpa,vnvKey=r=>r.id+":"+r.set;
// The waypoints ahead: how far along the plan, the altitude designated, whether it can
// be used, and the altitude worked out for the others [guide Table 5-8, p. 234]
// Direct to a waypoint with an offset point before it: the plan is flown to the waypoint, its altitude is for the point, while that is ahead [guide p. 193, 267]
function vnvFrom(){ const to=legTo(),w=to>0&&S.directTo&&!(S.hold&&S.hold.active)&&atkAt(S.fpl[to-1]); return w&&w.nm<0&&w.of===S.fpl[to]&&distNm(S,wpt(w.of))>-w.nm?to-1:to; }
const ptAt=i=>{const h=holdFor(i);return !!h&&h.pt!=null;};
function vnvPath(){ const to=vnvFrom(),own={lat:S.lat,lon:S.lon},d=activeDest(),L=aprLoaded(),v=S.vnv,out=[];
 if(!d||S.hold&&S.hold.active||ptkOn()||gpsLost()||failOn("adc"))return out; // none on a parallel track [guide p. 219], in dead reckoning [p. 450] or without an altitude
 let dis=(to===legTo()?legLeft():distNm(own,d))+(to<legTo()?atkAt(S.fpl[to]).nm:0); const last=L?fafIdx()-(vertGuided(L)?1:0):Infinity;
 if(to<0)out.push({i:-1,id:d.id,dis});
 else for(let i=to,p;i<S.fpl.length&&(!L||i<=L.mapIdx);i++){const w=wpt(S.fpl[i]);if(!w||noFix(w))break;if(p)dis+=legNm(i-1);out.push({i,id:w.id,dis});p=w;if(ptAt(i))break;} // no way through a procedure turn [guide p. 603]
 const at=v.set?out.findIndex(r=>r.id===v.wpt):0,tan=Math.tan(vnvFpa()*Math.PI/180)*6076; let a0=S.alt,d0=0,from=0;
 out.forEach((r,k)=>{ const own=v.set&&k===at; r.at=r.dis-(own?v.offset:0); r.set=own&&!v.plan?v.alt:r.i<0?null:vnvAlt(r.i);
  if(r.set==null||at<0||k<at||v.done===r.id+r.set)return; // done: leveled off there
  const drop=a0-r.set,run=r.at-d0,first=!d0,deg=steep(drop,run),far=deg>6||S.gs>5&&drop/(Math.max(run,.01)/S.gs*60)>6000,seen=own||v.seen.includes(vnvKey(r));
  // No climb, nothing past where it can be used, no top of descent behind the airplane unless it was flying to it
  r.ok=r.i<=last&&run>0&&drop>=(first?-250:0)&&(first?seen||!far&&drop<=run*tan+50:!far); r.far=r.ok&&far; if(!r.ok)return;
  for(;from<k;from++){const q=out[from];if(q.set==null||!q.ok)q.calc=Math.min(a0,r.set+Math.max(0,r.at-q.dis)*Math.max(tan,drop/run));}
  from=k+1;a0=r.set;d0=r.at; });
 return out; }
// The point that far ahead on the course to fly
function alongPlan(nm){ let a={lat:S.lat,lon:S.lon},d=0; for(const r of vnvPath()){const b=wpt(r.id);if(r.dis>=nm){const A=r.i===legTo()?arcNow():legArc(r.i);return A?destPt(A.at,brgTo(A.at,a)+A.s*(nm-d)/A.nm*180/Math.PI,A.nm):destPt(a,brgTo(a,b),nm-d);}a=b;d=r.dis;} return null; }
// The one that gives the descent: chosen, or the next that can be used. While descending to
// one, that one until near its altitude, though its waypoint is behind; leveling off there, the next one if any [I]
// With one display left only a direct-to has vertical guidance [guide p. 231, 453]
const oneDisplay=reversion;
function vnvTarget(P=vnvPath()){ const on=S.vnv.on; if(oneDisplay()&&!S.directTo&&!S.vnv.set)return null;
 const next=P.find(r=>r.ok)||null;
 if(on&&on.i>=0&&on.i<vnvFrom()&&S.fpl[on.i]===on.id&&["VPTH","ALTV"].includes(S.afcs.pitchCoupled)&&on.set<S.alt+250&&!(S.afcs.pitchCoupled==="ALTV"&&next))return{...on,behind:true};
 return next; }
// An altitude to come down to, behind a leg that has no path: a climb or a heading [guide p. 230, 603]
function vnvBlocked(){ const L=aprLoaded(); if(S.cdiSource!=="GPS"||obsLabel()||S.hold&&S.hold.active||ptkOn()||noPos())return false;
 for(let i=legTo(),no=false;i>=0&&i<S.fpl.length&&(!L||i<=L.mapIdx);i++){ if(/^(ALT|INT|MAN)$/.test((wpt(S.fpl[i])||{}).kind))no=true; const at=vnvAlt(i); if(at!=null&&S.alt>at)return no; if(ptAt(i))no=true; } return false; }
function vnvConstraint(){ const v=S.vnv,t=vnvTarget(); return t&&{id:t.id,alt:t.set,offset:v.set&&v.wpt===t.id?v.offset:0,idx:t.i}; }
// VNV flight control availability [guide 7.3]: GPS source, enabled VNV
// profile with a constraint, sequencing not suspended (VNV is inhibited
// while suspended), no parallel track (ATK offset). Crosstrack/track
// angle limits are not quantified in the guide, so none is invented.
function vnvArmable(){return !!(S.vnv.active&&vnvConstraint()&&cdiLabel()==="GPS"
 &&navSignal("GPS")&&!S.obs&&!S.seqSuspended&&!S.proc.susp&&!S.mfd.atkOfst);}
// VPTH armed. Within 5 minutes of the descent there is nothing to acknowledge [guide p. 475]
// nor on the steps of a descent once it has been coupled: so the airplane does it, where
// the guide only says that the next one may require it [p. 476]
const vnvAcked=()=>S.vnv.ack||S.vnv.coupled;
function vnvArm(){ const c=vnvCalc(); S.afcs.pitchArmed="VPTH"; S.vnv.ack=!S.vnv.coupled&&!!c&&S.gs>5&&c.timeToTod<=5/60; }
function vnvEnable(){ // ENBL VNV softkey / Enable VNV menu [guide 5.7]
 Object.assign(S.vnv,{done:null,active:true,ack:false}); vnvCalc(); return true; }
function vnvCalc(){ if(obsLabel())return null; const v=S.vnv,t=vnvTarget(); if(!t)return null; // none in OBS mode or suspended [guide p. 230]
 const alt=t.set,fpa=vnvFpa(),tan=Math.tan(fpa*Math.PI/180)*6076;
 if(v.set)v.alt=alt; else Object.assign(v,{wpt:t.id,alt,offset:0}); // on to the next one
 if(t.behind)t.at=Math.max(S.alt-alt,0)/tan; // on down at the same angle
 const left=Math.max(t.at,0.01);
 const altDiff=S.alt-alt,todDist=altDiff>0?altDiff/tan:0,distToTod=t.at-todDist,h=x=>S.gs>5?x/S.gs:0;
 const why=S.cdiSource!=="GPS"?"":Math.abs(xtkNm())>cdiFullScale()?"crosstrack error":Math.abs(angDiff(dtkLeg(),S.trk))>90?"track angle error":"",lost=altDiff<-250||!!why; // [guide Table 2-2; which limits is U]
 // Down at the most there is, 6 degrees and 6000 fpm, it would still be crossed high [guide p. 234, Table 2-2]. By how
 // much is U: 100 ft, or the last feet of any descent would be too steep for the little way left.
 // Leveling off there already (ALTV), it is not asked
 const reach=!!t.behind||S.afcs.pitchCoupled==="ALTV"&&S.afcs.altRef===alt||altDiff-Math.min(left*6076*Math.tan(6*Math.PI/180),S.gs>5?left/S.gs*60*6000:Infinity)<=100;
 return{wpt:t.id,i:t.i,alt,dis:t.dis,altDiff,todDist,distToTod,timeToTod:h(distToTod),timeToBod:h(left),
  vsReq:S.gs>5?-Math.round(altDiff/(left/S.gs*60)):0, // from here to the waypoint
  vsTgt:-Math.round(S.gs*101.27*Math.tan(fpa*Math.PI/180)),vdev:Math.round(S.alt-alt-Math.max(0,t.at)*tan),fpa,
  far:!!t.far,behind:!!t.behind,lost,why,reach,valid:!lost&&reach,down:distToTod<=0||S.vnv.down===t.id,on:S.gs>5&&!lost&&altDiff>0&&distToTod/S.gs<=1/60}; } // on: from a minute before the top of descent [guide p. 72]
// PFD VNV indications (target altitude, VDI, RVSI) appear with the
// "TOD within 1 minute" message and are removed per Table 2-2:
// cancelled, >1 min before TOD, >250 ft below the target. VDI/RVSI
// also go when the constraint needs more than the maximum 6 deg FPA
// or -6000 fpm; the target altitude stays [guide Table 2-2].
// The target altitude leveled off at stays while it is held on level legs [Table 2-2: the note to its
// asterisk is only in the Perspective+ guide, p. 73]; past the last descent too [I]
function vnvHeld(){const h=S.vnv.held,a=S.afcs;
 return h&&a.fd&&a.pitchCoupled==="ALT"&&a.altRef===h.alt?h.alt:null;}
function vnvIndications(){const vc=vnvCalc(),none={show:false,vdi:false,rvsi:false,target:false,todSoon:false,vc},m=measured("vertical");
 if(m!==undefined)return m&&m.kind==="V"?{...none,show:true,vdi:true,vc:{vdev:m.dev*1000}}:none;
 if(!S.vnv.active||cdiLabel()!=="GPS"||!navSignal("GPS")||obsLabel())return none;
 const at=vnvHeld(),held=at==null?none:{...none,show:true,target:true,alt:at};
 if(!vc||!vnvConstraint())return held;
 if(vc.lost)return none; // off course, off track, or more than 250 ft below it
 const todSoon=vc.timeToTod>0&&vc.timeToTod<=1/60;
 const onPath=["VPTH","ALTV"].includes(S.afcs.pitchCoupled)||vc.distToTod<=0;
 if(!todSoon&&!onPath)return held;
 const past=S.afcs.pitchCoupled==="ALTV"&&S.afcs.altRef!==S.vnv.alt; // still leveling at the one behind
 if(past&&!todSoon&&vc.distToTod>0)return{...none,show:true,target:true,alt:S.afcs.altRef};
 const dev=vc.reach&&vc.timeToTod<=1/60; // leveling off well before the path there is no deviation yet
 return{show:true,vdi:dev,rvsi:dev&&(past||S.afcs.pitchCoupled!=="ALTV"),
  target:true,alt:S.vnv.alt,todSoon,vc}; }
// Once a waypoint is behind, the next one gives the guidance, down the angle set for all;
// steeper when the way from there needs it
function vnvStep(){ const v=S.vnv,P=vnvPath();
 if(v.held&&(S.afcs.pitchCoupled!=="ALT"||S.afcs.altRef!==v.held.alt))v.held=null;
 const a=S.afcs,on=v.on,setAhead=v.set&&S.fpl.indexOf(v.wpt)>=Math.max(vnvFrom(),0);
 // The altitude changed while leveling off there: to pitch hold, the descent armed again [guide 7.3]
 if(on&&a.pitchCoupled==="ALTV"&&(on.i<0||on.i>=vnvFrom())){const at=on.own?v.alt:vnvAlt(on.i); if(at!=null&&at!==a.altRef){Object.assign(a,{pitchCoupled:"PIT",pitRef:S.pitch,pitchArmed:v.active?"VPTH":""});v.ack=false;}}
 if(v.set&&!["VPTH","ALTV"].includes(a.pitchCoupled)){const r=P.find(r=>r.id===v.wpt);if(!r||r.at<=0.05||r.set==null)Object.assign(v,{set:false,plan:false,offset:0});}
 const t=vnvTarget(P),key=t&&t.id; if(key!==v.at){if(v.at!=null)v.now=null;if(t&&v.at!=null&&v.seen.includes(vnvKey(t))&&t.at>0.5){const deg=steep(S.alt-t.set,t.at);if(deg>v.fpa)v.now=Math.min(deg,6);}v.at=key;}
 // The turn onto its leg cuts the corner: less way left, and the path drops away before a coupled descent has caught it. Down from here, then [I]
 const leg=legTo(); if(leg!==v.leg){if(v.leg!=null&&t&&t.i===leg&&v.coupled&&a.pitchArmed==="VPTH"&&t.at>0.5){const deg=steep(S.alt-t.set,t.at);if(deg>vnvFpa())v.now=Math.min(deg,6);}v.leg=leg;}
 v.seen=P.filter(r=>r.ok).map(vnvKey);
 const c=t&&vnvCalc(); v.down=c&&c.on&&(c.down||v.down===t.id)?t.id:null; // the top of descent is behind, though the airplane sinks a little below the path
 // Upon reaching the last waypoint in the VNV flight plan the armed VNV
 // modes are canceled [guide 7.3] -- also when it is reached level (a
 // constraint at the altitude already held, e.g. PANZE/FALON both
 // 5000 FT on WAALK2), so no ALTV capture ever runs vnvAdvance. A
 // constraint still ahead, usable or not (a climb for now), keeps it;
 // so does a non-path reversion to PIT, which re-arms for re-capture.
 if(a.pitchArmed==="VPTH"&&!t&&!setAhead&&["ALT","ALTS"].includes(a.pitchCoupled)){ let ahead=false;
  for(let i=Math.max(vnvFrom(),0);i<S.fpl.length;i++)if(vnvAlt(i)!=null){ahead=true;break;}
  if(!ahead){a.pitchArmed="";a.pitchArmedV="";v.ack=false;} } }
// What the PFD says about it [guide Fig 5-137, 5-139]
function vnvPrompt(){ const c=S.vnv.active&&S.cdiSource==="GPS"&&vnvCalc(); if(!c||!c.on||c.altDiff<100)return "";
 return !c.down?"TOD within 1 minute":c.timeToBod<=1/60?"BOD within 1 minute":""; }
// The two values of the profile box [guide p. 232]; they last until its waypoint is behind [I]
function vnvAdjust(){ const v=S.vnv,c=v.active&&vnvCalc(); if(!c)return false; const fpa=x=>{v.now=clamp(Math.abs(x),0.1,6);};
 return v.field?numOpen("MFD","fpa",".0.0.","-"+c.fpa.toFixed(1)+"°",fpa):
  S.gs>5&&numOpen("MFD","vs",".0000...",signed(c.vsTgt,4)+"FPM",x=>fpa(Math.atan(Math.abs(x)/(S.gs*101.27))*180/Math.PI)); }
// A waypoint's altitude, digit by digit; an airport's is asked MSL or above it [guide p. 234]
// MSL or above the ground there [guide p. 193, 234]
function askAgl(unit,key,w,v,set){ if(!w||w.kind!=="APT")return set(v);
 numOpen(unit,key,".~",["",""],(_,s)=>set(s.includes("AGL")?Math.round((v+(w.elev||0))/100)*100:v)); S.num.ch=[v+"FT ","MSL"]; return true; }
const altShown=v=>v>=18000?"FL"+Math.round(v/100):U.alt(v);
const altSet=(i,v)=>askAgl("MFD","alt",wpt(S.fpl[i]),v,x=>{S.mfd.legAlt[i]=x;});
const altEdit=i=>numOpen("MFD","alt","00000..",altText(legAltAt(i)??vnvShown(i)?.v??Math.round(S.alt/100)*100),v=>altSet(i,v),true);
// ENT on a published altitude designates it [guide 5.7]: arrival (and
// departure) altitudes are reference-only until then, approach ones are
// auto-designated up to the FAF. The FAF guard applies only with an
// approach loaded -- without one fafIdx() is -1 and every STAR altitude
// was refused.
function altEnt(i){ const p=pubAltAt(i); if(p==null||vnvAlt(i)!=null||aprLoaded()&&i>=fafIdx()&&(i>fafIdx()||vertGuided(aprLoaded())))return false; S.mfd.legAlt[i]=p; return true; }
function altClear(i){ const set=S.mfd.legAlt[i],p=pubAltAt(i),used=vnvAlt(i),drop=()=>{if(p==null)delete S.mfd.legAlt[i];else S.mfd.legAlt[i]=false;},back=()=>{delete S.mfd.legAlt[i];};
 if(used==null)return p!=null&&(vnvShown(i)||{}).calc?fmsConfirm("Edit or Revert to published VNV altitude of "+p+"FT?",()=>altEdit(i),"EDIT",["REVERT",back]):false;
 if(p==null||p===used)return fmsConfirm("Remove VNV altitude constraint?",drop);
 return fmsConfirm("Remove or Revert to published VNV altitude of "+p+"FT?",drop,"REMOVE",["REVERT",back]); }
// How a waypoint's altitude is shown [guide Table 5-8]: large white worked out, small white for
// reference, blue for guidance and small as published, dim when it can't be used
function vnvShown(i,P=S.vnv.active?vnvPath():[]){ const to=vnvFrom(); if(to>=0&&i<to||i<1&&to!==0)return null;
 const r=P.find(x=>x.i===i)||{},used=r.set??vnvAlt(i),p=pubAltAt(i);
 if(used!=null)return{v:used,small:used===p,used:true,comp:used===p&&!!(pubAlt(i)||{}).comp,dim:S.vnv.active&&!r.ok&&(!S.vnv.set||P.findIndex(x=>x.i===i)>P.findIndex(x=>x.id===S.vnv.wpt))};
 if(r.calc!=null&&(S.mfd.legAlt[i]===false||p==null))return{v:Math.round(r.calc/100)*100,calc:true};
 return p!=null?{v:p,small:true,...pubAlt(i)}:null; } // a reference has its bars [guide Fig 5-102]
// CNCL VNV: guidance disabled until manually re-enabled; V DEV, VS REQ
// and TIME TO TOD go invalid (dashed), VDI/RVSI are removed [guide 5.7].
function vnvCancel(){S.vnv.active=false;S.vnv.edit=false;S.vnv.ack=S.vnv.coupled=false;
 S.vnv.immediate=false;S.vnv.nonPathAt=0;S.vnv.done=S.vnv.on=S.vnv.now=S.vnv.held=null;
 if(S.afcs.pitchArmed==="VPTH")S.afcs.pitchArmed="";
 S.afcs.pitchArmedV="";
 if(["VPTH","ALTV"].includes(S.afcs.pitchCoupled)){S.afcs.pitchCoupled="PIT";S.afcs.pitRef=S.pitch;}
 return true;}
// VNV Direct-To softkey/menu: vertical guidance to the highlighted
// waypoint's designated constraint while the flight plan is still
// flown laterally; confirmation window first [guide 5.7]. A waypoint
// without a designated constraint selects the first one that has one.
function vnvDirectTo(){ const v=S.vnv,i=S.fplCursor,at=vnvAlt(i),here=at!=null&&i>=Math.max(legTo(),1);
 const c=here?{id:S.fpl[i],alt:at,offset:0}:vnvConstraint(); if(!c)return false;
 return fmsConfirm("Activate vertical Direct-to to: "+c.alt+"FT at "+c.id+"?",()=>{ // down from here, spread along the plan [guide p. 231]
  Object.assign(v,{wpt:c.id,alt:c.alt,offset:c.offset,plan:here||!v.set||!!v.plan,set:true,active:true,done:null,ack:false,now:null});
  const t=vnvCalc(); if(t&&t.altDiff>0)v.now=clamp(steep(t.altDiff,t.dis-c.offset),.1,6); v.at=c.id; }); }
// After ALTV capture: arm VPTH for the next designated constraint in
// the plan, or, at the last VNV waypoint, hold altitude and cancel
// armed VNV modes [guide 7.3].
function vnvAdvance(){const a=S.afcs,v=S.vnv,past=v.alt!==a.altRef; // leveled at one already behind: nothing of the next is done
 Object.assign(v,{held:{alt:a.altRef},ack:false,...past?{}:{done:v.wpt+v.alt,set:false}});
 if(vnvConstraint()){vnvArm();return;}
 if(a.pitchArmed==="VPTH")a.pitchArmed=""; a.pitchArmedV=""; }
const nearestApt=()=>nearest("APT").filter(nrstFits).slice(0,25); // 25 nearest [guide pp.170-171]
// Real airspace (FAA CIFP UC/UR, app/data-map.js): polygon areas with
// floor/ceiling.
function ringContains(ring,lat,lon){ let inside=false;
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
  const xi=ring[i],yi=ring[i+1],xj=ring[j],yj=ring[j+1];
  if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)inside=!inside;}
 return inside; }
function ringDistNm(ring,lat,lon){ // min distance to boundary, NM (local plane)
 const kx=lonNm(); let best=1e9;
 for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
  const ax=(ring[j]-lon)*kx,ay=(ring[j+1]-lat)*60,bx=(ring[i]-lon)*kx,by=(ring[i+1]-lat)*60;
  const dx=bx-ax,dy=by-ay,t=dx||dy?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy))):0;
  best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));}
 return best; }
// Traffic Advisory System [guide p. 410-418]. There is no traffic feed: these
// are sample airplanes that fly straight and come back once out of range.
// brg and trk from our heading, dh ft above us.
const SAMPLE_TRAFFIC=[{id:"N4450C",brg:40,nm:3,dh:1100,trk:-80,gs:110,vs:600},{id:"N215DP",brg:-70,nm:4,dh:-900,trk:15,gs:125,vs:0},
 {brg:165,nm:5,dh:2500,trk:25,gs:140,vs:-600,adsb:false},{id:"SIM418",brg:-25,nm:8,dh:-2000,trk:170,gs:120,vs:0}];
function placeTraffic(t,nm,trk){const at=destPt(S,S.hdg+t.brg,nm);
 return{...at,alt:Math.max(600,S.altTrue+t.dh),trk:wrap360(S.hdg+trk),gs:t.gs,vs:t.vs,adsb:t.adsb,id:t.id};}
function stepTraffic(h){
 S.traffic??=SAMPLE_TRAFFIC.map(t=>placeTraffic(t,t.nm,t.trk));
 S.traffic.forEach((t,i)=>{Object.assign(t,destPt(t,t.trk,t.gs*h/3600));t.alt+=t.vs*h/60;
  const again=SAMPLE_TRAFFIC[i%SAMPLE_TRAFFIC.length];
  if(distNm(S,t)>13||Math.abs(t.alt-S.altTrue)>4500||t.alt<400) // a descending sample airplane comes back rather than fly underground on a long run
   S.traffic[i]=placeTraffic(again,12,again.brg+165);}); }
// TA by closing time or distance [guide Table 6-29], 8 s at least; PA inside
// 6 NM and 1200 ft [p. 411]. Others within the ALT MODE band [p. 417].
function trafficThreat(t,e,n,nm,dh){
 const[sec,ft,near]=S.gs<120?[20,600,0.2]:[30,800,0.55],rad=Math.PI/180;
 const ve=t.gs*Math.sin(t.trk*rad)-S.gs*Math.sin(S.trk*rad),vn=t.gs*Math.cos(t.trk*rad)-S.gs*Math.cos(S.trk*rad);
 const closing=-(e*ve+n*vn)/Math.max(nm,0.01),side=closing>0?nm/closing*3600:Infinity;
 const dv=t.vs-S.vs,up=dh*dv<0?Math.abs(dh/dv)*60:Infinity,level=Math.abs(dh)<=ft;
 return side<sec&&(level||up<sec)||nm<=near&&level; }
function trafficTargets(){
 if(S.mfd.trafficMode!=="OPERATE")return[];
 const[lo,hi]={ABOVE:[-2700,9000],NORMAL:[-2700,2700],BELOW:[-9000,2700]}[S.mfd.trafficAlt]||[-9900,9900];
 return(S.traffic||[]).map(t=>{const nm=distNm(S,t),b=brgTo(S,t)*Math.PI/180,e=nm*Math.sin(b),n=nm*Math.cos(b),dh=t.alt-S.altTrue;
  if(trafficThreat(t,e,n,nm,dh))t.taUntil=S.time+8;
  return{...t,e,n,nm,dh,kind:t.taUntil>S.time?"TA":nm<=6&&Math.abs(dh)<=1200?"PA":"OTHER"};})
  .filter(t=>t.kind==="TA"||t.dh>=lo&&t.dh<=hi); }
let _trafficT=0;
function checkTraffic(h){_trafficT+=h;if(_trafficT<1)return;_trafficT=0;
 const n=trafficTargets().filter(t=>t.kind==="TA").length;
 if(n>(S.trafficTa||0)){S.trafficTaAt=S.time; // new TA: the inset comes up with traffic [guide p. 413]
  say("traffic",(S.trafficTa||0)===0?"Traffic, Traffic":"Traffic",2);
  S.pfd.inset=true;S.pfd.insetLayers.TRAFFIC||=1;}
 S.trafficTa=n;}
const TRAFFIC_RINGS=[[2],[2,6],[6,12]]; // NM [guide p. 419]
function turnRange(pfd,d){ // the map's range, or the rings of a Traffic Map
 const o=pfd?S.pfd:S.mfd;
 if(pfd?S.pfd.inset&&S.pfd.insetLayers.TRAFFIC===2:S.mfd.page==="TRAFFIC")o.rings=clamp((o.rings??1)+d,0,2);
 else if(!pfd&&WPT_KIND[o.page])wptZoom(d); // these maps have their own [I]
 else if(!pfd&&nrstMine(o.page))nrstZoom(d);
 else if(!pfd&&o.page==="TERRAIN")terZoom(d); // 1 to 200 NM [guide p. 383]
 else if(pfd){S.pfd.insetRangeIdx=clamp(S.pfd.insetRangeIdx+d,1,RANGE_STEPS.length-1);
  autoZoomManualOverride("PFD");} // joystick override [guide Auto Zoom]
 else{const at=ptrOn()&&ptrSpot().at;S.mfd.rangeIdx=clamp(S.mfd.rangeIdx+d,1,RANGE_STEPS.length-1);S.mfd.range=RANGE_STEPS[S.mfd.rangeIdx];
  if(at)ptrCenter(at); autoZoomManualOverride("MFD");} }
// Airspace messages [guide Table 5-6]. Ahead: entered within 10 minutes on this
// track. The altitude buffer widens the airspace up and down.
const ARSPC_MSG=["INSIDE ARSPC - Inside airspace.","ARSPC AHEAD - Airspace ahead - less than 10 minutes.",
 "ARSPC NEAR - Airspace near and ahead.","ARSPC NEAR - Airspace near - less than 2 nm."];
const ARSPC_KEY={B:"clsB",C:"clsC",D:"clsD",M:"moa",R:"restr"};
// Every part of an airspace inside, ahead or near, the inside ones first, then as they come: `st` is the message, `hrs` the time to it
let _arspc=null;
function airspaceAlerts(){ const{lat,lon,alt,trk,gs,time}=S,b=parseInt(S.setup.altBuf)||200,o=_arspc; // once a second, or after a jump
 if(o&&o.b===b&&Math.abs(time-o.time)<1&&Math.abs(lat-o.lat)+Math.abs(lon-o.lon)<.01&&Math.abs(alt-o.alt)<50&&Math.abs(trk-o.trk)<2&&Math.abs(gs-o.gs)<5)return o.out;
 const out=[],far=gs/6,kx=60*Math.cos(lat*Math.PI/180),at=d=>destPt(S,trk,d),path=[]; for(let d=0.5;d<=far;d+=0.5)path.push([d,at(d)]);
 if(navMap())for(const a of navMap().airspace)a.areas.forEach((ar,i)=>{ const lo=ar.f??0,hi=ar.c??99999; if(alt<lo-b||alt>hi+b)return;
  const B=ringBox(ar.r),ex=Math.max(B[0]-lon,lon-B[2],0)*kx,ny=Math.max(B[1]-lat,lat-B[3],0)*60; if(Math.max(ex,ny)>Math.max(far,2)+1)return;
  let st=null,hrs=null;
  if(ringContains(ar.r,lat,lon))st=alt>=lo&&alt<=hi?0:3;
  else{ const near=ringDistNm(ar.r,lat,lon)<2,hit=path.find(([,p])=>ringContains(ar.r,p.lat,p.lon)); st=near?hit?2:3:hit?1:null;
   if(hit){let x=hit[0]-0.5,y=hit[0];for(let n=0;n<6;n++){const m=(x+y)/2,p=at(m);if(ringContains(ar.r,p.lat,p.lon))y=m;else x=m;}hrs=y/gs;} }
  if(st!=null)out.push({key:a.cls+a.id+"/"+i,id:a.id,name:a.name,cls:a.cls,floor:ar.f,ceil:ar.c,st,hrs}); });
 out.sort((p,q)=>p.st-q.st||(p.hrs||0)-(q.hrs||0)); _arspc={lat,lon,alt,trk,gs,time,b,out}; return out; }
const airspaceMessages=()=>[...new Set(airspaceAlerts().filter(a=>S.setup[ARSPC_KEY[a.cls]||"other"]==="ON").map(a=>a.st))].sort().map(i=>ARSPC_MSG[i]);
let _alertT=0;
function checkAlerts(ddis){_alertT+=1/40;if(_alertT<1)return;_alertT=0;
 const msgs=noPos()?[]:airspaceMessages();
 if(S.ptkFail&&S.time-S.ptkFail.at<60)msgs.push(S.ptkFail.msg);
 if(S.pfd.svt.terr&&svt.state==="ready"&&!svtIn(S))msgs.push("SVT - SVT DISABLED: Out of available terrain region."); // [guide app. A]
 {const L=aprLoaded(),w=wayAhead(),to=w.length>1&&(L&&wpt(L.apt)||w[w.length-1]); // the direct-to waypoint or the last of the plan, within the distance set [guide p. 37]
  const near=S.setup.arvAlert==="ON"&&to&&!noPos()&&distNm(S,to)<=parseFloat(S.setup.arvDist)/(S.setup.disSpd==="KM/KPH"?1.852:1);
  if(near)msgs.push("WPT ARRIVAL - Arriving at waypoint - ["+to.id+"]"); S.arvAt=near?S.arvAt??S.time:null;}
 if(S.timer.expired)msgs.push("TIMER EXPIRD - Timer has expired."); if(steepAhead())msgs.push("STEEP TURN - Steep turn ahead."); if(aprDown(aprLoaded()))msgs.push("APR DWNGRADE - Approach downgraded."); msgs.push(...aprSetup());
 if([S.hold,...S.holds].some(h=>holdExpired(h)))msgs.push("HOLD EXPIRED - Holding EFC time expired."); // [guide app. A]
 {const v=S.vnv.active&&vnvCalc(),w=v&&v.why;if(w)msgs.push("VNV - Unavailable. Excessive "+w+".");
  else if(v&&!v.lost&&!v.reach&&S.cdiSource==="GPS")msgs.push("UNABLE V WPT - Can't reach current vertical waypoint."); // [guide p. 603]
  else if(S.vnv.active&&!v&&vnvBlocked())msgs.push("VNV - Unavailable. Unsupported leg type in flight plan.");
  else if(S.vnv.active&&ptkOn()&&S.fpl.some((id,i)=>i>=legTo()&&vnvAlt(i)!=null))msgs.push("VNV - Unavailable. Parallel course selected.");} // [guide p. 603-604]
 msgs.push(...S.schedDue);
 // "TOD within 1 minute" is a Navigation Status Box annunciation, not
 // an alerts-window message [guide 5.1, 7.3]; see drawNavStatus.
 setAlerts([...failAlerts(),...msgs]);}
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
 const sec=String(utc.getUTCSeconds()).padStart(2,"0");
 const dd=S.setup.timeFmt==="UTC"?utc:loc; // the date of the time shown: a LOCAL evening is not tomorrow
 const date=String(dd.getUTCDate()).padStart(2,"0")+"-"+mon[dd.getUTCMonth()]+"-"+String(dd.getUTCFullYear()).slice(2);
 // PFD System Time Box: with seconds, and which time it is [guide Fig 4-32]
 return{date,time,zone:S.setup.timeFmt==="UTC"?"UTC":"LCL",hms:time.replace(/^\d+:\d+/,m=>m+":"+sec).replace("UTC","")};}

// Checklist hierarchy [guide p.576-578]: GROUP -> CHECKLIST -> items,
// check-off persisted to localStorage where available. Per-aircraft club
// checklists (app/checklists.js, generated from gdickinson/ac_checklists:
// N6189Q/N21200/N949KC normal/abnormal/emergency) when that data file is
// loaded (web trainer); the npm package build does not bundle it and
// falls back to a short synthetic list, labelled as such.
const CHECKLIST_FALLBACK=[["NORMAL","PREFLIGHT (SYNTHETIC)",["Fuel quantity - CHECK","Oil - CHECK","Flight controls - FREE"]],
["NORMAL","BEFORE START (SYNTHETIC)",["Seats/belts - SECURE","Avionics - OFF","Mixture - RICH"]],
["NORMAL","BEFORE TAKEOFF (SYNTHETIC)",["Runup - COMPLETE","Flaps - SET","Trim - SET"]],
["NORMAL","CRUISE (SYNTHETIC)",["Power - SET","Mixture - LEAN","Fuel - MONITOR"]],
["NORMAL","BEFORE LANDING (SYNTHETIC)",["Seat belts - SECURE","Mixture - RICH","Flaps - AS REQUIRED"]],
["EMERGENCY","EMERGENCY PROCEDURES (SYNTHETIC)",["Engine failure - GLIDE {vglide}KT","Best field - SELECT","Mixture - IDLE CUT-OFF"]]];
function checklistCats(){ const d=typeof AIRCRAFT_CHECKLISTS!=="undefined"&&AIRCRAFT_CHECKLISTS[S.aircraft];
 return d?d.cats:CHECKLIST_FALLBACK; }
function checklistTail(){ const d=typeof AIRCRAFT_CHECKLISTS!=="undefined"&&AIRCRAFT_CHECKLISTS[S.aircraft];
 return d?d.tail:null; }
const chkEmergIdx=()=>checklistCats().findIndex(c=>c[0].startsWith("EMERGENCY"));
const checklistText=it=>it.replace("{vglide}",acft().speeds.vglide);
// Its lines on the page [guide Fig 8-104, 8-105]: a title without a box, or a number, what, dots, and what to do at the
// right, broken into lines where it is too long. Numbers begin again after a title.
const CHK_W=706,chkEmergency=c=>c[0].startsWith("EMERGENCY"),chkNote=it=>/^(WARNING|CAUTION|NOTE)\b/.test(it),chkTitle=it=>!!it&&!it.includes(" - ")&&!chkNote(it)&&it.length<=48;
function chkWrap(t,max){ const out=[];let cur="";for(const w of t.split(" ")){const n=cur?cur+" "+w:w;if(cur&&txtW(null,n,17)>max){out.push(cur);cur=w;}else cur=n;}if(cur)out.push(cur);return out.length?out:[""]; }
function checklistLines(it,room=CHK_W){ const t=checklistText(it),k=chkNote(it)?-1:t.indexOf(" - "); if(k<0)return chkWrap(t,room).map(l=>[l,""]);
 const what=chkWrap(t.slice(0,k),room*.62),act=t.slice(k+3),last=what.pop(),w=txtW(null,last,17),left=room-w-24; // at least a few dots
 const a=txtW(null,act,17)<=left?[act]:chkWrap(act,Math.max(left,room*.38)); return[...what.map(l=>[l,""]),...a.map((l,i)=>[i?"":last,l])]; }
function checklistRows(cat){ let n=0; const out=[];checklistCats()[cat][2].forEach((it,ii)=>{const title=chkTitle(it);if(title)n=0;else if(!chkNote(it))n++;checklistLines(it).forEach(([what,act],li)=>out.push({ii,li,what,act,title,note:chkNote(it),num:li||title||chkNote(it)?"":n+"."}));});return out; }
const chkFinished=cat=>checklistCats()[cat][2].every((it,ii)=>chkTitle(it)||chkIsDone(cat,ii));
// GROUP/CHECKLIST field values shrink to fit their field (560px).
const checklistFieldSize=s=>[17,14,11,9].find(z=>txtW(null,s,z)<=560)||9;
const chkKey=(cat,item)=>S.aircraft+":"+cat+":"+item;
const chkIsDone=(cat,item)=>!!S.mfd.chkDone[chkKey(cat,item)];
function chkToggle(cat,item){ const k=chkKey(cat,item); S.mfd.chkDone[k]=!S.mfd.chkDone[k];
 try{ if(typeof localStorage!=="undefined")localStorage.setItem("g1000chk",JSON.stringify(S.mfd.chkDone)); }catch(e){}
 return S.mfd.chkDone[k]; }
try{ if(typeof localStorage!=="undefined"){const v=localStorage.getItem("g1000chk"); if(v)S.mfd.chkDone=JSON.parse(v);} }catch(e){}
// A host's nav data, at any time: what is given takes the place of what was there. The points the pilot made stay, and
// so do those in use that aren't known any more
function setNavData(d){ const page=WPT_KIND[S.mfd.page]&&wptSel();
 const used=[...S.fpl,S.directTo,S.dtoWin&&S.dtoWin.id,...[S.hold,...S.holds].map(h=>h&&h.fix),...Object.values(S.proc.loaded).map(p=>p&&p.apt),page&&page.id].map(wpt).filter(Boolean);
 if(d.points){ const has=new Set(d.points.map(p=>p.id)),own=WPTS.filter(w=>["USER","ALT","ATK","RWY"].includes(w.kind)&&!has.has(w.id));
  WPTS.length=0;for(const l of [d.points.map(navPoint),own])for(const w of l)WPTS.push(w); _wptAt.clear();MAP_ONLY.length=0;
  Object.assign(NAVD,{points:true,region:d.region||null,cycle:d.cycle||null}); }
 if(d.procedures){for(const k of Object.keys(PROCDB))delete PROCDB[k];Object.assign(PROCDB,d.procedures);}
 for(const k of ["airways","mora","map","obstacles","markers","airportMaps"])if(d[k])NAVD[k]=d[k];
 if(d.map){const has=new Set();NAVD.map={...d.map,airspace:d.map.airspace.filter(x=>{const k=JSON.stringify(x);return !has.has(k)&&has.add(k);})};} // tiles joined have the same airspace several times
 if(d.localizers)NAVD.localizers=d.localizers; // [] too: none of the host's, and none of the bundled region's either
 _locs=_airwayFixes=_arspc=_apts=svt.aptKey=null; for(const w of used)if(!wpt(w.id))WPTS.push(w);
 if(page)S.wptCursor=Math.max(wptRows(S.mfd.page).findIndex(w=>w.id===page.id),0); }
