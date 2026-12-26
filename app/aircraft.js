"use strict";
// Airplanes. Everything that differs between types is here, and nothing in
// the drawing code or the simulator asks which airplane it is. To add one,
// add an entry with numbers from its own handbook and pilot's guide.
//
// speeds  KIAS at maximum weight, for the flags on the airspeed tape.
// asi     colored ranges of the airspeed tape. Where white and green
//         overlap they share its width; above yellow is the barber pole.
// fuel    usable gallons in both tanks: filled to the tabs, and full.
// gauges  EIS scales [min,max], and their colors [from,to,color].
// eis     what each EIS page shows and where: [name, y] or, for the
//         cylinder graphs, [name, top, bottom]. Names are in drawEIS.
// performance
//   power  level flight: [power 0-1, KTAS, RPM, GPH, manifold inHg]. The
//          throttle picks the power and the rest is interpolated.
//   climb  best rate of climb at sea level with full power, FPM at Vy.
//          With the top speed it gives what a climb costs in speed.
//   stall  KIAS, flaps up.
const AIRCRAFT={
 "182T":{ // handbook 182TPHBUS-03
  speeds:{vr:59,vx:65,vy:80,vglide:76}, // sec. 3 and 4; vr within its 50-60
  asi:{red:[0,50],low:[50,60],white:[60,85],green:[75,129],yellow:[129,163]}, // placeholders [U]
  cylinders:6,
  fuel:{tabs:64,full:87},
  gauges:{
   man:{scale:[10,35],bands:[[10,15,"white"],[15,23,"green"],[23,35,"white"]]},
   rpm:{scale:[0,2700],bands:[[0,2000,"white"],[2000,2400,"green"],[2400,2700,"red"]]},
   ff:{scale:[0,22],bands:[[0,15,"green"]]},
   oilP:{scale:[0,120],bands:[[0,20,"red"],[50,90,"green"],[115,120,"red"]]},
   oilT:{scale:[75,250],bands:[[100,245,"green"],[245,250,"red"]]},
   cht:{scale:[100,505],bands:[[200,500,"green"],[500,505,"red"]]},
   egt:{scale:[1100,1500],bands:[]},
   vac:{scale:[0,7],bands:[[4.5,5.5,"green"]]},
   fuel:{scale:[0,40],bands:[[0,1,"red"],[1,8,"yellow"],[8,35,"green"]]}},
  eis:{ // stream layout [E]
   ENGINE:[["man",6],["rpm",129],["ff",273],["oilP",328],["oilT",374],["cht",420],["egt",466],["fuel",510],["electrical"]],
   LEAN:[["man",6],["rpm",129],["ffRow",271],["egtGraph",290,395],["egtRow",439],["peakRow",463],["chtGraph",485,570],["chtRow",604],["fuel",640]],
   SYSTEM:[["man",6],["rpm",129],["oilPRow",271],["oilTRow",301],["hoursRow",331],["vac",361],["ffRow",423],["usedRow",450],["remRow",480],["fuel",510],["electrical"]]},
  performance:{ // fig. 5-9 sheet 3: 2000 ft, 2400 RPM, standard temperature
   power:[[0,9,1000,2,10], // idle [U]: comes down about 9:1 at best glide
    [0.60,122,2400,10.7,20],[0.65,126,2400,11.4,21],[0.69,131,2400,12.1,22],
    [0.74,134,2400,12.8,23],[0.79,138,2400,13.6,24],[0.83,140,2400,14.4,25],
    [1,150,2400,20.5,28]], // top speed: specifications; GPH: placard, sec. 4; inHg [U]
   climb:924,stall:51}},
 "172S":{ // handbook 172SPHBUS-00
  speeds:{vr:55,vx:62,vy:74,vglide:68}, // sec. 3 and 4
  asi:{red:[0,50],low:[50,60],white:[60,85],green:[75,129],yellow:[129,163]}, // placeholders [U]
  cylinders:4,
  fuel:{tabs:35,full:53},
  gauges:{
   rpm:{scale:[0,3000],bands:[[0,2100,"white"],[2100,2700,"green"],[2700,3000,"red"]]},
   ff:{scale:[0,18],bands:[[0,15,"green"]]},
   oilP:{scale:[0,120],bands:[[0,20,"red"],[50,90,"green"],[115,120,"red"]]},
   oilT:{scale:[75,250],bands:[[100,245,"green"],[245,250,"red"]]},
   cht:{scale:[100,505],bands:[[200,500,"green"],[500,505,"red"]]},
   egt:{scale:[1000,1600],bands:[]},
   fuel:{scale:[0,30],bands:[[0,1,"red"],[1,5,"yellow"],[5,24,"green"]]}},
  eis:{ // stream layout [E]
   ENGINE:[["rpm",6],["ff",168],["oilP",229],["oilT",281],["cht",333],["egt",385],["fuel",452],["hours",541],["electrical"]],
   LEAN:[["rpm",6],["egtGraph",172,272],["egtRow",321],["peakRow",345],["chtGraph",400,470],["chtRow",519],["ffRow",569],["fuel",625]],
   SYSTEM:[["rpm",6],["oilPRow",212],["oilTRow",252],["ffRow",323],["usedRow",365],["remRow",411],["fuel",461],["electrical"]]},
  performance:{ // fig. 5-8 sheet 1: 2000 ft, standard temperature
   power:[[0,9,1000,1.5], // idle [U]: comes down about 9:1 at best glide
    [0.44,90,2100,6.6],[0.50,97,2200,7.3],[0.57,104,2300,8.1],[0.64,110,2400,9.0],
    [0.73,115,2500,9.9],[0.77,118,2550,10.5],
    [1,126,2700,14]], // top speed: specifications; RPM: red line; GPH [U]
   climb:730,stall:48}},
};
const acft=()=>AIRCRAFT[S.aircraft];

// What drawEIS can show, and the gauge each one takes its scale from.
const EIS_PARTS={man:"man",rpm:"rpm",ff:"ff",oilP:"oilP",oilT:"oilT",cht:"cht",egt:"egt",vac:"vac",fuel:"fuel",
 egtGraph:"egt",chtGraph:null,egtRow:null,chtRow:null,peakRow:null,ffRow:null,oilPRow:null,oilTRow:null,
 hours:null,hoursRow:null,usedRow:null,remRow:null,electrical:null};
// Adds an airplane, or says what is missing from it.
function addAircraft(a){
 const need=(ok,what)=>{if(!ok)throw new TypeError(`aircraft ${a?.id||"config"}: ${what}`);};
 const num=Number.isFinite,range=r=>Array.isArray(r)&&num(r[0])&&num(r[1])&&r[0]<r[1];
 need(typeof a?.id==="string"&&a.id,"id must be a name");
 for(const k of["vr","vx","vy","vglide"])need(num(a.speeds?.[k]),"speeds."+k+" must be a number");
 for(const k of["red","white","green","yellow"])need(range(a.asi?.[k]),"asi."+k+" must be [from, to]");
 need(a.cylinders>0,"cylinders must be a number");
 need(num(a.fuel?.tabs)&&num(a.fuel?.full),"fuel.tabs and fuel.full must be numbers");
 need(range(a.gauges?.fuel?.scale),"gauges.fuel.scale must be [min, max]");
 need(Array.isArray(a.eis?.ENGINE),"eis.ENGINE must list what the page shows");
 for(const page of Object.values(a.eis))for(const[name]of page){
  need(Object.hasOwn(EIS_PARTS,name),"eis: nothing is called "+name);
  const g=EIS_PARTS[name];
  need(!g||range(a.gauges[g]?.scale)&&Array.isArray(a.gauges[g].bands),`gauges.${g} needs a scale and bands`); }
 const p=a.performance?.power;
 need(Array.isArray(p)&&p.length>1&&p[0][0]===0&&p[p.length-1][0]===1&&p.every((r,i)=>r.slice(0,4).every(num)&&r.length>3&&(!i||r[0]>p[i-1][0])),
  "performance.power must run from 0 to 1, each row [power, KTAS, RPM, GPH]");
 need(num(a.performance.climb)&&num(a.performance.stall),"performance.climb and performance.stall must be numbers");
 AIRCRAFT[a.id]=a; }

// Level flight at a throttle setting: the airplane's own table, interpolated.
function levelFlight(throttle){ const t=acft().performance.power,p=clamp(throttle,0,1);
 const i=Math.max(1,t.findIndex(r=>r[0]>=p)),a=t[i-1],b=t[i],f=(p-a[0])/(b[0]-a[0]);
 const[,tas,rpm,ff,man]=a.map((v,k)=>v+(b[k]-v)*f);
 return{tas,rpm,ff,man}; }
// Knots of level speed a climb costs per unit of sin(pitch): full power
// gives the top speed level, and the handbook's rate of climb at Vy.
function climbCost(){ const{speeds:{vy},performance:{power,climb}}=acft();
 return(power[power.length-1][1]-vy)/(climb/101.27/vy); }
